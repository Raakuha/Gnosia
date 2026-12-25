"""Memeriksa data curhat. Keluar dengan kode 1 kalau ada yang gagal.

Jalankan:  python data/cek_data_curhat.py

Yang diperiksa:
1. 41 penyakit ada di data latih dan data uji, dengan nama kelas yang benar.
2. Tidak ada teks kosong, dan tidak ada teks ganda di dalam satu set.
3. Tidak ada kebocoran antar set: teks sama, kata yang hampir sama, atau
   potongan kalimat panjang yang sama.
4. Semua baris bertanda asal.
"""

import csv
import re
import sys
from collections import Counter
from pathlib import Path

DATA = Path(__file__).resolve().parent

MIN_UJI_PER_PENYAKIT = 8
MIN_UJI_SANTAI_PER_PENYAKIT = 3
MAKS_KEMIRIPAN = 0.5      # Jaccard himpunan kata antara satu baris uji dan satu baris latih
MAKS_KATA_BERURUTAN = 5   # potongan kalimat sama terpanjang yang masih boleh

# Nama kelas persis seperti models/label_encoder.pkl, termasuk spasi dan ejaannya.
PENYAKIT = [
    "(vertigo) Paroymsal  Positional Vertigo", "AIDS", "Acne", "Alcoholic hepatitis",
    "Allergy", "Arthritis", "Bronchial Asthma", "Cervical spondylosis", "Chicken pox",
    "Chronic cholestasis", "Common Cold", "Dengue", "Diabetes ",
    "Dimorphic hemmorhoids(piles)", "Drug Reaction", "Fungal infection", "GERD",
    "Gastroenteritis", "Heart attack", "Hepatitis B", "Hepatitis C", "Hepatitis D",
    "Hepatitis E", "Hypertension ", "Hyperthyroidism", "Hypoglycemia", "Hypothyroidism",
    "Impetigo", "Jaundice", "Malaria", "Migraine", "Osteoarthristis",
    "Paralysis (brain hemorrhage)", "Peptic ulcer diseae", "Pneumonia", "Psoriasis",
    "Tuberculosis", "Typhoid", "Urinary tract infection", "Varicose veins", "hepatitis A",
]


def baca(nama):
    with (DATA / nama).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def kata(teks):
    return re.findall(r"\w+", teks.lower())


def kunci(teks):
    """Teks tanpa huruf besar, tanda baca, dan spasi berlebih; simbol dibiarkan apa adanya."""
    return " ".join(kata(teks)) or teks.strip()


def potongan(daftar_kata, n):
    return {tuple(daftar_kata[i:i + n]) for i in range(len(daftar_kata) - n + 1)}


def cek_isi(nama, baris):
    masalah = [f"{nama}: {b['id']} teks kosong" for b in baris if not b["text"].strip()]
    masalah += [f"{nama}: {b['id']} tanpa tanda asal" for b in baris if not b["asal"].strip()]
    ganda = [k for k, n in Counter(kunci(b["text"]) for b in baris).items() if n > 1]
    return masalah + [f"{nama}: teks ganda {k!r}" for k in ganda]


def cek_kelas(latih, uji, santai):
    masalah = []
    for nama, baris, minimal in (("latih", latih, 1), ("uji", uji, MIN_UJI_PER_PENYAKIT),
                                 ("uji santai", santai, MIN_UJI_SANTAI_PER_PENYAKIT)):
        jumlah = Counter(b["disease"] for b in baris)
        masalah += [f"{nama}: {p!r} hanya {jumlah[p]} baris" for p in PENYAKIT if jumlah[p] < minimal]
        masalah += [f"{nama}: kelas tidak dikenal {p!r}" for p in jumlah if p not in PENYAKIT]
    return masalah


def cek_kebocoran(latih, uji):
    """Kembalikan (masalah, kemiripan tertinggi)."""
    masalah, tertinggi = [], 0.0
    n = MAKS_KATA_BERURUTAN + 1
    kunci_latih = {kunci(b["text"]): b["id"] for b in latih}
    kata_latih = [(b["id"], set(kata(b["text"]))) for b in latih]
    potongan_latih = {p: b["id"] for b in latih for p in potongan(kata(b["text"]), n)}

    for u in uji:
        k = kata(u["text"])
        if kunci(u["text"]) in kunci_latih:
            masalah.append(f"{u['id']} sama dengan {kunci_latih[kunci(u['text'])]}: {u['text']!r}")
            continue
        for p in potongan(k, n) & potongan_latih.keys():
            masalah.append(f"{u['id']} berbagi {' '.join(p)!r} dengan {potongan_latih[p]}")
        himpunan = set(k)
        for id_latih, lain in kata_latih:
            gabungan = len(himpunan | lain)
            mirip = len(himpunan & lain) / gabungan if gabungan else 0.0
            tertinggi = max(tertinggi, mirip)
            if mirip >= MAKS_KEMIRIPAN:
                masalah.append(f"{u['id']} mirip {mirip:.2f} dengan {id_latih}: {u['text']!r}")
    return masalah, tertinggi


def main():
    latih, uji = baca("curhat_train.csv"), baca("curhat_test.csv")
    santai = baca("curhat_test_santai.csv")
    bg_latih, bg_uji = baca("bukan_gejala_train.csv"), baca("bukan_gejala_test.csv")

    masalah = cek_kelas(latih, uji, santai)
    masalah += cek_isi("curhat latih", latih) + cek_isi("curhat uji", uji)
    masalah += cek_isi("curhat uji santai", santai)
    masalah += cek_isi("bukan gejala latih", bg_latih) + cek_isi("bukan gejala uji", bg_uji)
    bocor, tertinggi = cek_kebocoran(latih + bg_latih, uji + santai + bg_uji)
    masalah += bocor

    print(f"Latih: {len(latih)} curhat, {len({b['disease'] for b in latih})} penyakit, "
          f"{len(bg_latih)} bukan gejala")
    print(f"Uji:   {len(uji)} curhat, {len({b['disease'] for b in uji})} penyakit, "
          f"{len(bg_uji)} bukan gejala")
    print(f"Uji santai: {len(santai)} curhat")
    print(f"Curhat uji yang menyebut nama penyakitnya: {sum(int(b['sebut_nama']) for b in uji)}")
    print(f"Kemiripan kata tertinggi antar set: {tertinggi:.2f} (batas {MAKS_KEMIRIPAN})")
    if masalah:
        print(f"\nGAGAL, {len(masalah)} masalah:")
        print("\n".join(f"- {m}" for m in masalah))
        return 1
    print("LOLOS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
