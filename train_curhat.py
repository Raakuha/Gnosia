"""Latih dan uji model curhat.

    python train_curhat.py

Semua pilihan (C, ambang gerbang) ditentukan lewat cross-validation di data latih, dan
validasinya hanya memakai baris tulisan_langsung: baris rakitan berbagi frasa, jadi
nilainya akan terlihat terlalu tinggi.
Data uji hanya dipakai sekali di akhir untuk angka yang dilaporkan.
Hasil: models/curhat_model.pkl dan models/curhat_metrics.json.
"""
import json
import os

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.base import clone
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import log_loss
from sklearn.model_selection import StratifiedKFold
from sklearn.pipeline import make_pipeline, make_union

from curhat_model import MODEL_PATH, normalize

SEED = 42
METRICS_PATH = os.path.join("models", "curhat_metrics.json")
CV = StratifiedKFold(4, shuffle=True, random_state=SEED)


def build(C: float, class_weight=None):
    features = make_union(
        TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True),
        TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), min_df=2, sublinear_tf=True),
    )
    return make_pipeline(features, LogisticRegression(C=C, max_iter=2000, class_weight=class_weight))


def validate(model, X, y, direct):
    """Prediksi out-of-fold untuk baris `direct`; baris lain selalu ikut melatih."""
    rows = np.flatnonzero(direct)
    probas = np.zeros((len(rows), len(np.unique(y))))

    def fold(held):
        keep = np.ones(len(X), bool)
        keep[rows[held]] = False
        return held, clone(model).fit(X[keep], y[keep]).predict_proba(X[rows[held]])

    folds = (held for _, held in CV.split(rows, y[rows]))
    for held, p in joblib.Parallel(n_jobs=-1)(joblib.delayed(fold)(held) for held in folds):
        probas[held] = p
    return probas


def topk(probas, y, classes, k):
    best = np.argsort(probas, axis=1)[:, ::-1][:, :k]
    return float(np.mean([label in classes[row] for label, row in zip(y, best)]))


def load(name):
    # Tanpa strip: nama kelas "Diabetes " dan "Hypertension " memang berakhir spasi.
    return pd.read_csv(os.path.join("data", name))


def main():
    train, test = load("curhat_train.csv"), load("curhat_test.csv")
    non_train, non_test = load("bukan_gejala_train.csv"), load("bukan_gejala_test.csv")
    X, y = train["text"].map(normalize).to_numpy(), train["disease"].to_numpy()
    X_test, y_test = test["text"].map(normalize).to_numpy(), test["disease"].to_numpy()
    N, N_test = non_train["text"].map(normalize).to_numpy(), non_test["text"].map(normalize).to_numpy()

    overlap = (set(X) | set(N)) & (set(X_test) | set(N_test)) - {""}  # "": teks berisi emoji atau tanda baca saja
    if overlap:
        raise SystemExit(f"{len(overlap)} teks uji juga ada di data latih, contoh: {sorted(overlap)[:3]}")
    if set(y) != set(y_test):
        raise SystemExit(f"Kelas latih dan uji berbeda: {set(y) ^ set(y_test)}")

    classes = np.unique(y)
    direct = (train["metode"] == "tulisan_langsung").to_numpy()
    results = []
    for C in (3, 10, 30, 100, 300, 1000):
        probas = validate(build(C), X, y, direct)
        results.append((log_loss(y[direct], probas, labels=classes), C, topk(probas, y[direct], classes, 5)))
        print(f"CV C={C}: log loss {results[-1][0]:.3f}, top 5 {results[-1][2]:.3f}")
    # Log loss dipilih supaya persentase yang tampil sejujur mungkin.
    _, best_C, cv_top5 = min(results)
    classifier = build(best_C).fit(X, y)

    # Gerbang: curhat bergejala (1) lawan teks lain (0).
    X_gate, y_gate = np.concatenate([X, N]), np.r_[np.ones(len(X)), np.zeros(len(N))]
    gate = build(10, "balanced")
    gate_direct = np.r_[direct, np.ones(len(N), bool)]
    score = validate(gate, X_gate, y_gate, gate_direct)[:, 1]
    y_val = y_gate[gate_direct]
    thresholds = np.linspace(0.05, 0.95, 91)
    balanced = [((score[y_val == 1] >= t).mean() + (score[y_val == 0] < t).mean()) / 2 for t in thresholds]
    best = np.flatnonzero(np.isclose(balanced, max(balanced)))
    threshold = float(thresholds[best[len(best) // 2]])
    gate.fit(X_gate, y_gate)

    joblib.dump({"classifier": classifier, "gate": gate, "gate_threshold": threshold}, MODEL_PATH, compress=3)

    # ── Data uji ──
    probas = classifier.predict_proba(X_test)
    passed = gate.predict_proba(X_test)[:, 1] >= threshold
    best5 = classes[np.argsort(probas, axis=1)[:, ::-1][:, :5]]
    hit = np.array([label in row for label, row in zip(y_test, best5)])
    unnamed = (test["sebut_nama"] == 0).to_numpy()
    rng = np.random.default_rng(SEED)
    boot = [rng.choice(hit & passed, len(hit)).mean() for _ in range(2000)]
    per_class = pd.Series(hit & passed).groupby(y_test).mean().sort_values()
    metrics = {
        "sklearn_version": sklearn.__version__,
        "C": best_C,
        "gate_threshold": round(threshold, 3),
        "n_train": len(X), "n_test": len(X_test),
        "n_bukan_gejala_train": len(N), "n_bukan_gejala_test": len(N_test),
        "cv_top5": round(cv_top5, 4),
        "test_top1": round(topk(probas, y_test, classes, 1), 4),
        "test_top3": round(topk(probas, y_test, classes, 3), 4),
        "test_top5": round(float(hit.mean()), 4),
        # Angka utama: curhat yang ditolak gerbang dihitung salah.
        "test_top5_end_to_end": round(float((hit & passed).mean()), 4),
        "test_top5_end_to_end_ci95": [round(float(q), 4) for q in np.quantile(boot, [0.025, 0.975])],
        # Tanpa curhat yang sudah menyebut nama penyakitnya sendiri.
        "test_top5_end_to_end_tanpa_nama": round(float((hit & passed)[unnamed].mean()), 4),
        "test_curhat_accepted": round(float(passed.mean()), 4),
        "test_bukan_gejala_rejected": round(float((gate.predict_proba(N_test)[:, 1] < threshold).mean()), 4),
        "test_mean_top1_confidence": round(float(probas.max(axis=1).mean()), 4),
        "test_top5_per_disease": {k: round(float(v), 3) for k, v in per_class.items()},
    }
    with open(METRICS_PATH, "w", encoding="utf-8") as f:
        json.dump(metrics, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(json.dumps(metrics, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
