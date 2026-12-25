"""Membuat data curhat latih dan uji dari bahan di data/sumber/.

Jalankan dari mana saja:  python data/buat_data_curhat.py

Data latih  = curhat utuh yang ditulis langsung + curhat rakitan dari frasa gejala.
Data uji    = curhat yang ditulis satu per satu di data/sumber/uji.txt, tidak dirakit.
Semua teks sintetis. Penjelasan lengkap ada di data/README.md.
"""

import csv
import random
import re
from pathlib import Path

DATA = Path(__file__).resolve().parent
SUMBER = DATA / "sumber"

SEED = 20261225
RAKITAN_PER_PENYAKIT = 60
KOLOM_CURHAT = ["id", "text", "disease", "asal", "metode", "sebut_nama"]
KOLOM_BUKAN_GEJALA = ["id", "text", "jenis", "asal", "metode"]

# Kata yang sudah (hampir) menyebut nama penyakitnya. Dipakai untuk kolom
# sebut_nama, supaya akurasi bisa dihitung juga tanpa curhat yang "membocorkan" jawaban.
NAMA_PENYAKIT = {
    "(vertigo) Paroymsal  Positional Vertigo": r"vertigo",
    "AIDS": r"hiv|aids",
    "Acne": r"jerawat\w*",
    "Alcoholic hepatitis": r"hepatitis alkohol\w*",
    "Allergy": r"alergi",
    "Arthritis": r"artritis|radang sendi|rematik\w*",
    "Bronchial Asthma": r"asma\w*|bengek",
    "Cervical spondylosis": r"pengapuran|spondilosis|saraf \w+ kejepit",
    "Chicken pox": r"cacar|varisela",
    "Chronic cholestasis": r"kolestasis|empedu\w*",
    "Common Cold": r"pilek|flu|masuk angin",
    "Dengue": r"dbd|demam berdarah|dengue",
    "Diabetes ": r"diabetes|kencing manis|sakit gula",
    "Dimorphic hemmorhoids(piles)": r"wasir\w*|ambeien",
    "Drug Reaction": r"alergi obat",
    "Fungal infection": r"jamur|panu|kurap|kutu air",
    "GERD": r"gerd|asam lambung\w*",
    "Gastroenteritis": r"muntaber",
    "Heart attack": r"serangan jantung",
    "Hepatitis B": r"hepatitis b|hbsag",
    "Hepatitis C": r"hepatitis c|hcv",
    "Hepatitis D": r"hepatitis d|virus d|delta|hdv",
    "Hepatitis E": r"hepatitis e",
    "Hypertension ": r"hipertensi|darah tinggi\w*|tekanan darah tinggi",
    "Hyperthyroidism": r"hipertiroid|tiroid\w*",
    "Hypoglycemia": r"hipoglikemi\w*|gula darah (?:rendah|drop)|gula drop",
    "Hypothyroidism": r"hipotiroid|tiroid\w*",
    "Impetigo": r"impetigo",
    "Jaundice": r"sakit kuning|jaundice",
    "Malaria": r"malaria",
    "Migraine": r"migrain\w*",
    "Osteoarthristis": r"osteoartritis|pengapuran",
    "Paralysis (brain hemorrhage)": r"stroke",
    "Peptic ulcer diseae": r"tukak",
    "Pneumonia": r"pneumonia|paru-paru basah",
    "Psoriasis": r"psoriasis\w*",
    "Tuberculosis": r"tbc?|tuberkulosis",
    "Typhoid": r"tipes|tifus",
    "Urinary tract infection": r"infeksi saluran ke(?:mih|ncing)|isk",
    "Varicose veins": r"varises\w*",
    "hepatitis A": r"hepatitis a",
}

PEMBUKA = [
    "", "", "", "", "", "dok, ", "halo dok, ", "permisi, ", "mau curhat, ",
    "jadi gini, ", "min, ", "mau tanya dong, ", "tolong bantu, ", "duh, ",
    "saya mau cerita, ", "aku bingung nih, ",
]
WAKTU = [
    "", "", "", "sejak kemarin ", "dari tadi pagi ", "beberapa hari ini ",
    "akhir-akhir ini ", "sudah agak lama ", "belakangan ini ", "minggu ini ",
]
PENGHUBUNG = [", ", ", ", " dan ", ", terus ", ", juga ", ", ditambah ", ". ", " sama "]
PENUTUP = [
    "", "", "", "", ".", ", kenapa ya?", ", ini sakit apa ya?", ", harus gimana?",
    ", bahaya nggak ya?", ", mohon sarannya.", ", takut kenapa-kenapa.",
    ", ganggu aktivitas banget.",
]
GAUL = {
    "tidak": ["nggak", "gak", "ga", "enggak"], "sudah": ["udah", "udh"],
    "sekali": ["banget", "bgt"], "saya": ["aku", "gue"], "seperti": ["kayak", "kyk"],
    "sakit": ["sakit", "nyeri"], "dan": ["sama", "dan"], "terus": ["trs", "terus"],
    "habis": ["abis"], "waktu": ["pas"], "kalau": ["kalo", "klo"],
    "setelah": ["abis", "setelah"], "sering": ["sering", "suka"],
    "buang air kecil": ["pipis"], "kencing": ["pipis", "kencing"], "sampai": ["sampe"],
}


def baca_bagian(path):
    """Kembalikan {judul: [baris, ...]} dengan urutan seperti di berkas."""
    bagian, judul = {}, None
    for baris in path.read_text(encoding="utf-8").splitlines():
        if baris.startswith("## "):
            judul = baris[3:]
            if judul in bagian:
                raise ValueError(f"{path.name}: judul ganda {judul!r}")
            bagian[judul] = []
        elif baris.strip() and not baris.startswith("# "):
            if judul is None:
                raise ValueError(f"{path.name}: baris sebelum judul: {baris!r}")
            bagian[judul].append(baris.strip())
    return bagian


def baca_bahan_latih(path):
    bahan = {}
    for penyakit, baris_baris in baca_bagian(path).items():
        isi = {"!": [], "-": [], "k": [], "=": []}
        for baris in baris_baris:
            tanda, teks = baris[0], baris[2:].strip()
            if tanda == "=":
                isi["="].append(teks)
            elif tanda == "k":
                isi["k"] += teks.split(" | ")
            else:
                isi[tanda].append(teks.split(" | "))
        bahan[penyakit] = isi
    return bahan


def jadi_gaul(teks, rng, peluang):
    for baku, ganti in GAUL.items():
        if rng.random() < peluang:
            teks = re.sub(rf"\b{baku}\b", rng.choice(ganti), teks)
    return teks


def salah_ketik(teks, rng):
    """Satu salah ketik ringan: dua huruf tertukar atau satu huruf hilang."""
    kata = teks.split(" ")
    calon = [i for i, k in enumerate(kata) if len(k) > 5 and k.isalpha()]
    if not calon:
        return teks
    i = rng.choice(calon)
    p = rng.randrange(1, len(kata[i]) - 2)
    k = kata[i]
    kata[i] = k[:p] + k[p + 1] + k[p] + k[p + 2:] if rng.random() < 0.5 else k[:p] + k[p + 1:]
    return " ".join(kata)


def rakit(isi, rng):
    khas = rng.sample(isi["!"], k=min(len(isi["!"]), rng.choice([1, 1, 2])))
    dukung = rng.sample(isi["-"], k=min(len(isi["-"]), rng.choice([1, 2, 2, 3])))
    frasa = [rng.choice(varian) for varian in khas + dukung]
    rng.shuffle(frasa)
    if isi["k"] and rng.random() < 0.6:
        frasa.insert(rng.choice([0, len(frasa)]), rng.choice(isi["k"]))

    teks = frasa[0]
    for f in frasa[1:]:
        teks += rng.choice(PENGHUBUNG) + f
    teks = rng.choice(PEMBUKA) + rng.choice(WAKTU) + teks + rng.choice(PENUTUP)

    teks = jadi_gaul(teks, rng, rng.choice([0, 0.4, 0.9]))
    if rng.random() < 0.15:
        teks = salah_ketik(teks, rng)
    if rng.random() < 0.25:
        teks = re.sub(r"[.,?]", "", teks)
    elif rng.random() < 0.6:
        teks = re.sub(r"(^|[.?] )([a-z])", lambda m: m[1] + m[2].upper(), teks)
    return re.sub(r"\s+", " ", teks).strip()


def sebut_nama(teks, penyakit):
    return int(bool(re.search(rf"\b(?:{NAMA_PENYAKIT[penyakit]})\b", teks.lower())))


def baris_curhat(awalan, nomor, teks, penyakit, metode):
    return {
        "id": f"{awalan}-{nomor:04d}", "text": teks, "disease": penyakit,
        "asal": "sintetis", "metode": metode, "sebut_nama": sebut_nama(teks, penyakit),
    }


def buat_latih(bahan):
    baris = []
    for penyakit, isi in bahan.items():
        # Seed per penyakit: mengubah satu penyakit tidak mengacak penyakit lain.
        rng = random.Random(f"{SEED}:{penyakit}")
        teks_langsung = isi["="]
        rakitan = {}
        for _ in range(RAKITAN_PER_PENYAKIT * 50):
            if len(rakitan) == RAKITAN_PER_PENYAKIT:
                break
            teks = rakit(isi, rng)
            rakitan.setdefault(" ".join(re.findall(r"\w+", teks.lower())), teks)
        else:
            raise ValueError(f"Frasa untuk {penyakit!r} terlalu sedikit")
        for metode, kumpulan in (("tulisan_langsung", teks_langsung), ("rakitan", rakitan.values())):
            for teks in kumpulan:
                baris.append(baris_curhat("latih", len(baris) + 1, teks, penyakit, metode))
    return baris


def buat_uji(bagian, awalan="uji"):
    baris = []
    for penyakit, kumpulan in bagian.items():
        for teks in kumpulan:
            baris.append(baris_curhat(awalan, len(baris) + 1, teks, penyakit, "tulisan_langsung"))
    return baris


def buat_bukan_gejala(bagian, awalan):
    baris = []
    for jenis, kumpulan in bagian.items():
        for teks in kumpulan:
            baris.append({
                "id": f"{awalan}-{len(baris) + 1:04d}", "text": teks, "jenis": jenis,
                "asal": "sintetis", "metode": "tulisan_langsung",
            })
    return baris


def tulis(path, kolom, baris):
    with path.open("w", encoding="utf-8", newline="") as f:
        penulis = csv.DictWriter(f, fieldnames=kolom, lineterminator="\n")
        penulis.writeheader()
        penulis.writerows(baris)
    print(f"{path.name}: {len(baris)} baris")


def main():
    latih = buat_latih(baca_bahan_latih(SUMBER / "latih.txt"))
    latih += buat_uji(baca_bagian(SUMBER / "latih_santai.txt"), "latih-santai")
    uji = buat_uji(baca_bagian(SUMBER / "uji.txt"))
    uji_santai = buat_uji(baca_bagian(SUMBER / "uji_santai.txt"), "uji-santai")
    bg_latih = buat_bukan_gejala(baca_bagian(SUMBER / "bukan_gejala_latih.txt"), "bg-latih")
    bg_latih += buat_bukan_gejala(baca_bagian(SUMBER / "bukan_gejala_latih_santai.txt"), "bg-latih-santai")
    bg_uji = buat_bukan_gejala(baca_bagian(SUMBER / "bukan_gejala_uji.txt"), "bg-uji")

    tulis(DATA / "curhat_train.csv", KOLOM_CURHAT, latih)
    tulis(DATA / "curhat_test.csv", KOLOM_CURHAT, uji)
    tulis(DATA / "curhat_test_santai.csv", KOLOM_CURHAT, uji_santai)
    tulis(DATA / "bukan_gejala_train.csv", KOLOM_BUKAN_GEJALA, bg_latih)
    tulis(DATA / "bukan_gejala_test.csv", KOLOM_BUKAN_GEJALA, bg_uji)


if __name__ == "__main__":
    main()
