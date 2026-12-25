"""Model curhat: teks bebas bahasa Indonesia -> 5 kemungkinan penyakit.

Dipakai bersama oleh app.py (prediksi) dan train_curhat.py (pelatihan), supaya
pembersihan teks saat latih dan saat dipakai selalu sama.
"""
import os
import re

import joblib

MODEL_PATH = os.path.join("models", "curhat_model.pkl")

DISCLAIMER = (
    "Hasil ini perkiraan AI, bukan diagnosis dokter. "
    "Periksakan diri ke dokter untuk kepastian, dan segera ke IGD kalau keluhannya berat."
)
NEED_DETAIL_MESSAGE = (
    "Aku belum menangkap gejala yang cukup jelas. Coba ceritakan lebih detail: "
    "apa yang terasa, di bagian tubuh mana, sejak kapan, dan apa yang membuatnya lebih parah."
)

# Ejaan chat yang sering muncul, disamakan ke satu bentuk.
SLANG = {
    "gak": "tidak", "ga": "tidak", "gk": "tidak", "nggak": "tidak", "ngga": "tidak",
    "enggak": "tidak", "engga": "tidak", "tak": "tidak", "tdk": "tidak",
    "udah": "sudah", "udh": "sudah", "dah": "sudah", "sdh": "sudah",
    "aku": "saya", "gue": "saya", "gua": "saya", "gw": "saya", "sy": "saya",
    "bgt": "banget", "bngt": "banget", "sakitt": "sakit", "skt": "sakit",
    "yg": "yang", "dgn": "dengan", "krn": "karena", "karna": "karena",
    "kalo": "kalau", "klo": "kalau", "kl": "kalau", "trus": "terus", "trs": "terus",
    "bs": "bisa", "jg": "juga", "sm": "sama", "tp": "tapi", "tpi": "tapi",
    "bab": "buang air besar", "bak": "buang air kecil",
}


def normalize(text: str) -> str:
    text = text.lower().replace("_", " ")
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    text = re.sub(r"([a-z])\1{2,}", r"\1", text)  # "sakiiiit" -> "sakit"
    return " ".join(SLANG.get(word, word) for word in text.split())


class CurhatModel:
    def __init__(self, path: str = MODEL_PATH):
        bundle = joblib.load(path)
        self.classifier = bundle["classifier"]
        self.gate = bundle["gate"]
        self.gate_threshold = bundle["gate_threshold"]

    def symptom_score(self, text: str) -> float:
        """Peluang bahwa teks memuat keluhan yang cukup jelas."""
        return float(self.gate.predict_proba([normalize(text)])[0, 1])

    def rank(self, text: str, top_n: int = 5):
        """Penyakit terurut beserta probabilitas apa adanya (total semua kelas = 100%)."""
        probas = self.classifier.predict_proba([normalize(text)])[0]
        order = probas.argsort()[::-1][:top_n]
        return [(str(self.classifier.classes_[i]), round(float(probas[i]) * 100, 2)) for i in order]

    def predict(self, text: str, top_n: int = 5):
        """None berarti teksnya bukan gejala atau terlalu samar."""
        if not normalize(text) or self.symptom_score(text) < self.gate_threshold:
            return None
        return self.rank(text, top_n)
