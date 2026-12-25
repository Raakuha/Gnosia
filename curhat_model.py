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
LOW_CONFIDENCE_MESSAGE = (
    "Model kurang yakin dengan hasil ini, jadi jangan terpaku pada urutannya. "
    "Coba tambahkan gejala lain, bagian tubuh yang terasa, dan sejak kapan."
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
    # Akhiran -e- lisan ke bentuk baku
    "gatel": "gatal", "gatelnya": "gatalnya", "pegel": "pegal", "lemes": "lemas", "sesek": "sesak",
    "seger": "segar", "anget": "hangat", "angetnya": "hangatnya", "item": "hitam", "laper": "lapar",
    "malem": "malam", "pucet": "pucat", "burem": "buram", "tebel": "tebal", "cepet": "cepat",
    "mules": "mulas", "mateng": "matang", "keringet": "keringat", "kringet": "keringat",
    "keringetan": "berkeringat", "kringetan": "berkeringat", "gemeter": "gemetar",
    "gemeteran": "gemetar", "nyebar": "menyebar", "njalar": "menjalar", "nular": "menular",
    "ngelupas": "mengelupas", "nonjol": "menonjol", "nongol": "menonjol", "ijo": "hijau",
    # Sinonim lisan untuk gejala
    "puyeng": "pusing", "keliyengan": "kliyengan", "kleyengan": "kliyengan", "eneg": "mual",
    "enek": "mual", "engap": "sesak", "cape": "capek", "linu": "ngilu",
    "idung": "hidung", "aer": "air", "pala": "kepala", "ati": "hati", "dengkul": "lutut",
    "eek": "buang air besar", "pup": "buang air besar", "mencret": "diare", "pipis": "kencing",
    "separo": "separuh", "pait": "pahit", "asem": "asam", "bunder": "bundar", "jatoh": "jatuh",
    "kabur": "buram", "rabun": "buram", "kuatir": "khawatir", "naek": "naik",
    # Singkatan umum
    "bb": "berat badan", "dr": "dari", "dl": "dulu", "pd": "pada", "lg": "lagi", "tgl": "tanggal",
    "jd": "jadi", "sampe": "sampai", "ampe": "sampai", "abis": "habis",
    "kyk": "seperti", "kayak": "seperti", "kaya": "seperti", "kek": "seperti", "skrg": "sekarang",
    "pdhl": "padahal", "blm": "belum", "belom": "belum", "sblm": "sebelum", "kmrn": "kemarin",
    "kemaren": "kemarin", "liat": "lihat", "ngelihat": "melihat", "ngeliat": "melihat",
    "keliatan": "kelihatan", "ama": "sama", "ilang": "hilang", "lgsg": "langsung",
    "org": "orang", "kt": "kata", "gmn": "gimana", "knp": "kenapa",
    "pake": "pakai", "tu": "itu", "gt": "gitu",
    "bs": "bisa", "jg": "juga", "sm": "sama", "tp": "tapi", "tpi": "tapi",
    "bab": "buang air besar", "bak": "buang air kecil",
}


def normalize(text: str) -> str:
    text = text.lower().replace("_", " ")
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    text = re.sub(r"\b([a-z]{2,})2(?=[a-z]*\b)", r"\1 \1 ", text)  # "gatel2" -> "gatel gatel"
    text = re.sub(r"([a-z])\1{2,}", r"\1", text)  # "sakiiiit" -> "sakit"
    return " ".join(SLANG.get(word, word) for word in text.split())


class CurhatModel:
    def __init__(self, path: str = MODEL_PATH):
        bundle = joblib.load(path)
        self.classifier = bundle["classifier"]
        self.gate = bundle["gate"]
        self.gate_threshold = bundle["gate_threshold"]
        self.low_threshold = bundle["low_threshold"] * 100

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
