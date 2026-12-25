

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Literal, Optional
import joblib
import re
import numpy as np
import os
import warnings
warnings.filterwarnings("ignore")
import pandas as pd

from auth import router as auth_router
from curhat_model import DISCLAIMER, LOW_CONFIDENCE_MESSAGE, NEED_DETAIL_MESSAGE, CurhatModel

# ─────────────────────────────────────────────
# App init
# ─────────────────────────────────────────────
app = FastAPI(
    title="Gnosia API",
    description="AI Symptom Checker — Disease Prediction from Symptoms",
    version="1.0.0"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5500", "http://127.0.0.1:5500"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_router)

# ─────────────────────────────────────────────
# Load Models
# ─────────────────────────────────────────────
MODEL_DIR = "models"

def load_model(filename):
    path = os.path.join(MODEL_DIR, filename)
    if not os.path.exists(path):
        raise FileNotFoundError(f"Model tidak ditemukan: {path}")
    return joblib.load(path)

print("Loading models...")
try:
    tfidf_vectorizer = load_model("tfidf_vectorizer.pkl")
    lr_tfidf         = load_model("lr_tfidf.pkl")
    label_encoder    = load_model("label_encoder.pkl")
    print("LR TF-IDF model loaded!")
except Exception as e:
    print(f"Gagal load LR model: {e}")
    tfidf_vectorizer = lr_tfidf = label_encoder = None

# Model curhat (teks bebas bahasa Indonesia)
try:
    curhat_model = CurhatModel(os.path.join(MODEL_DIR, "curhat_model.pkl"))
    print("Model curhat loaded!")
except Exception as e:
    print(f"Gagal load model curhat: {e}")
    curhat_model = None

# Load BERT (opsional)
try:
    from transformers import AutoTokenizer, AutoModelForSequenceClassification
    import torch

    BERT_DIR = os.path.join(MODEL_DIR, "bert_model")
    if os.path.exists(BERT_DIR):
        bert_tokenizer = AutoTokenizer.from_pretrained(BERT_DIR)
        bert_model     = AutoModelForSequenceClassification.from_pretrained(BERT_DIR)
        bert_model.eval()
        BERT_AVAILABLE = True
        print("BERT model loaded!")
    else:
        BERT_AVAILABLE = False
        print("BERT model folder tidak ditemukan, BERT dinonaktifkan.")
except Exception as e:
    BERT_AVAILABLE = False
    print(f"BERT tidak bisa diload: {e}")


# ─────────────────────────────────────────────
# Text Preprocessing
# ─────────────────────────────────────────────
def preprocess(symptoms: List[str]) -> str:
    """Sama persis dengan pipeline training di notebook."""
    text = " ".join(symptoms)
    text = text.replace("_", " ").lower()
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"[^a-z\s]", "", text)
    return text.strip()

def format_for_bert(symptoms: List[str]) -> str:
    """Format natural untuk input BERT."""
    joined = ", ".join([s.replace("_", " ") for s in symptoms])
    return f"Patient presents with the following symptoms: {joined}."


# ─────────────────────────────────────────────
# Schema
# ─────────────────────────────────────────────
class PredictRequest(BaseModel):
    symptoms: List[str]
    model: Optional[str] = "lr_tfidf"  # "lr_tfidf" | "bert"
    top_n: Optional[int] = 3

class Prediction(BaseModel):
    disease: str
    confidence: float

class PredictResponse(BaseModel):
    model_used: str
    input_symptoms: List[str]
    cleaned_text: str
    top_predictions: List[Prediction]


# ─────────────────────────────────────────────
# Endpoints
# ─────────────────────────────────────────────
@app.get("/")
def root():
    return {
        "app": "Gnosia API",
        "status": "running",
        "models_available": {
            "curhat": curhat_model is not None,
            "lr_tfidf": lr_tfidf is not None,
            "bert": BERT_AVAILABLE
        }
    }

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/predict", response_model=PredictResponse)
def predict(req: PredictRequest):
    if not req.symptoms:
        raise HTTPException(status_code=400, detail="symptoms tidak boleh kosong")

    model_choice = req.model.lower()

    # ── LR TF-IDF ──────────────────────────────
    if model_choice == "lr_tfidf":
        if lr_tfidf is None or tfidf_vectorizer is None:
            raise HTTPException(status_code=503, detail="LR model belum terload")

        cleaned     = preprocess(req.symptoms)
        X_input     = tfidf_vectorizer.transform([cleaned])
        probas      = lr_tfidf.predict_proba(X_input)[0]
        top_indices = probas.argsort()[::-1][: req.top_n]

        top_preds = [
            Prediction(
                disease=lr_tfidf.classes_[i],
                confidence=round(float(probas[i]) * 100, 2)
            )
            for i in top_indices
        ]

        return PredictResponse(
            model_used="Logistic Regression + TF-IDF",
            input_symptoms=req.symptoms,
            cleaned_text=cleaned,
            top_predictions=top_preds
        )

    # ── BERT ───────────────────────────────────
    elif model_choice == "bert":
        if not BERT_AVAILABLE:
            raise HTTPException(status_code=503, detail="BERT model tidak tersedia")

        import torch
        text   = format_for_bert(req.symptoms)
        inputs = bert_tokenizer(
            text,
            return_tensors="pt",
            truncation=True,
            max_length=128,
            padding=True
        )

        with torch.no_grad():
            outputs = bert_model(**inputs)
            probas  = torch.softmax(outputs.logits, dim=1)[0].numpy()

        top_indices = probas.argsort()[::-1][: req.top_n]
        classes     = label_encoder.classes_ if label_encoder else [str(i) for i in range(len(probas))]

        top_preds = [
            Prediction(
                disease=classes[i],
                confidence=round(float(probas[i]) * 100, 2)
            )
            for i in top_indices
        ]

        return PredictResponse(
            model_used="BERT (fine-tuned)",
            input_symptoms=req.symptoms,
            cleaned_text=text,
            top_predictions=top_preds
        )

    else:
        raise HTTPException(
            status_code=400,
            detail=f"Model '{model_choice}' tidak dikenal. Pilih: 'lr_tfidf' atau 'bert'"
        )

class PredictTextRequest(BaseModel):
    text: str = Field(max_length=5000)
    top_n: int = Field(default=5, ge=1, le=10)

class PredictTextResponse(BaseModel):
    status: Literal["ok", "need_more_detail"]
    message: str
    low_confidence: bool
    predictions: List[Prediction]
    disclaimer: str
    model_used: str

@app.post("/predict-text", response_model=PredictTextResponse)
def predict_text(req: PredictTextRequest):
    """Curhat bebas -> kemungkinan penyakit. Persentase apa adanya, tidak dinormalisasi."""
    if curhat_model is None:
        raise HTTPException(status_code=503, detail="Model curhat belum terload")

    ranked = curhat_model.predict(req.text, req.top_n)
    low_confidence = ranked is not None and ranked[0][1] < curhat_model.low_threshold
    if ranked is None:
        message = NEED_DETAIL_MESSAGE
    elif low_confidence:
        message = LOW_CONFIDENCE_MESSAGE
    else:
        message = "Ini kemungkinan yang paling cocok dengan ceritamu."
    return PredictTextResponse(
        status="need_more_detail" if ranked is None else "ok",
        message=message,
        low_confidence=low_confidence,
        predictions=[Prediction(disease=d.strip(), confidence=c) for d, c in ranked or []],
        disclaimer=DISCLAIMER,
        model_used="Curhat TF-IDF + Logistic Regression",
    )

@app.get("/symptoms")
def list_symptoms():
    """Daftar semua gejala yang dikenali model (dari vocabulary TF-IDF)."""
    if tfidf_vectorizer is None:
        raise HTTPException(status_code=503, detail="Vectorizer belum terload")
    vocab = sorted(tfidf_vectorizer.vocabulary_.keys())
    return {"total": len(vocab), "symptoms": vocab}

@app.get("/diseases")
def list_diseases():
    """Daftar semua penyakit yang bisa diprediksi."""
    if lr_tfidf is None:
        raise HTTPException(status_code=503, detail="Model belum terload")
    diseases = sorted(lr_tfidf.classes_.tolist())
    return {"total": len(diseases), "diseases": diseases}

# Label model yang ejaannya berbeda dari tabel data.
DISEASE_ALIASES = {
    "dimorphic hemmorhoids(piles)": "dimorphic hemorrhoids(piles)",
}

def disease_key(name: str) -> str:
    """Samakan spasi, huruf besar/kecil, dan ejaan agar label model cocok dengan tabel."""
    key = " ".join(name.split()).lower()
    return DISEASE_ALIASES.get(key, key)

def load_disease_table(path: str) -> pd.DataFrame:
    df = pd.read_csv(path)
    df["Disease"] = df["Disease"].str.strip()
    return df.set_index(df["Disease"].map(disease_key))

try:
    df_desc = load_disease_table("data/symptom_Description.csv")
    df_prec = load_disease_table("data/symptom_precaution.csv")
    df_sev  = load_disease_table("data/disease_severity.csv")
    RECOMMEND_AVAILABLE = True
    print("Recommendation tables loaded!")
except Exception as e:
    RECOMMEND_AVAILABLE = False
    print(f"Recommendation tables gagal load: {e}")


# ── Schema ──
class RecommendResponse(BaseModel):
    disease: str
    description: str
    precautions: List[str]
    severity_score: int
    severity_label: str


# ── Endpoint ──
@app.get("/recommend/{disease}", response_model=RecommendResponse)
def recommend(disease: str):
    if not RECOMMEND_AVAILABLE:
        raise HTTPException(status_code=503, detail="Recommendation data tidak tersedia")

    key = disease_key(disease)
    if any(key not in df.index for df in (df_desc, df_prec, df_sev)):
        raise HTTPException(status_code=404, detail=f"Penyakit '{disease}' tidak ditemukan")

    prec_cols = ["Precaution_1", "Precaution_2", "Precaution_3", "Precaution_4"]
    precautions = [str(df_prec.loc[key, c]) for c in prec_cols if pd.notna(df_prec.loc[key, c])]

    # Keparahan umum penyakit pada skala 1-7
    severity = int(df_sev.loc[key, "Severity"])
    label = "Mild" if severity <= 3 else "Moderate" if severity <= 5 else "Severe"

    return RecommendResponse(
        disease=df_desc.loc[key, "Disease"],
        description=df_desc.loc[key, "Description"],
        precautions=precautions,
        severity_score=severity,
        severity_label=label
    )