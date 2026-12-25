# Gnosia - AI Symptom Checker

## Deskripsi Project

Gnosia adalah aplikasi kesehatan berbasis kecerdasan buatan yang dirancang untuk membantu pengguna melakukan pengecekan gejala penyakit secara mandiri dan cepat. Fokus utama aplikasi ini adalah memberikan prediksi penyakit berdasarkan gejala yang diinputkan pengguna dengan memanfaatkan model Machine Learning yang telah dilatih pada data medis. Dengan Gnosia, pengguna dapat memperoleh gambaran awal mengenai kondisi kesehatan mereka sebelum berkonsultasi lebih lanjut dengan tenaga medis profesional.

Model utama yang digunakan adalah **Logistic Regression dengan vektorisasi TF-IDF**, yang dibandingkan performanya terhadap model **BERT fine-tuned dengan augmentasi data** sebagai pendekatan deep learning. Perbandingan ini bertujuan untuk mengevaluasi trade-off antara model klasik yang ringan dan efisien dengan model berbasis transformer yang lebih kompleks.

Project ini dikembangkan sebagai bagian dari tugas dua mata kuliah sekaligus, yaitu **Machine Learning** dan **Software Engineering**.

---

## Penjelasan Fitur

Aplikasi ini memiliki beberapa fitur utama yang mendukung fungsionalitasnya:

- **AI Symptom Analyzer**: Pengguna dapat menginputkan gejala yang dirasakan, lalu sistem akan memprediksi penyakit yang paling mungkin beserta tingkat kepercayaan (confidence score) dari model.
- **Symptom Picker**: Fitur pop-up interaktif yang menampilkan daftar 132 gejala yang dikenali model, dilengkapi fitur pencarian agar pengguna mudah memilih gejala yang sesuai.
- **Top 5 Predictions**: Sistem menampilkan 5 kemungkinan penyakit teratas beserta persentase keyakinan model untuk masing-masing prediksi.
- **User Authentication**: Fitur registrasi dan login untuk memastikan data kesehatan hanya dapat diakses oleh pemilik akun.
- **Dashboard Monitoring**: Tampilan antarmuka yang memudahkan pengguna memantau riwayat analisis kesehatan mereka.
- **Gfit**: Halaman panduan gaya hidup sehat, mencakup panduan olahraga, nutrisi, dan mindfulness.
- **Health Store**: Halaman produk kesehatan yang direkomendasikan berdasarkan kebutuhan pengguna.

---

## Tampilan

Gambar diambil dari web yang dijalankan di komputer, dengan akun contoh. Isi hasil cek gejala adalah keluaran asli model.

### Beranda

![Beranda Gnosia di PC, Nara menyapa di ruang medis kapal](docs/tampilan/beranda-pc.webp)

### Hasil cek gejala

Dari curhat: *"Kepala sebelah kiri nyut-nyutan dari pagi, silau lihat lampu, terus mual"*

![Lima kemungkinan penyakit beserta persentase, pertolongan pertama, dan tanda harus ke IGD](docs/tampilan/hasil-pc.webp)

> Hasilnya perkiraan AI, bukan diagnosis dokter. Info penyakitnya juga belum ditinjau tenaga medis.

### Halaman lain

| | |
|---|---|
| <img src="docs/tampilan/peta-pc.webp" alt="Peta kapal 3D di PC"><br>Peta kapal 3D | <img src="docs/tampilan/toko-sehat-pc.webp" alt="Toko sehat di PC"><br>Toko sehat |
| <img src="docs/tampilan/chat-pc.webp" alt="Contoh chat dokter di PC"><br>Contoh chat dokter | <img src="docs/tampilan/meditasi-pc.webp" alt="Meditasi 10 menit di PC"><br>Meditasi 10 menit |
| <img src="docs/tampilan/menu-makan-pc.webp" alt="Isi piring seimbang di PC"><br>Isi piring seimbang | <img src="docs/tampilan/profil-pc.webp" alt="Profil di PC"><br>Profil |

### Halaman masuk

![Halaman masuk](docs/tampilan/masuk-pc.webp)

### Di HP

| Beranda | Hasil cek gejala | Peta kapal | Toko sehat |
|---|---|---|---|
| <img src="docs/tampilan/beranda-hp.webp" alt="Beranda di HP" width="200"> | <img src="docs/tampilan/hasil-hp.webp" alt="Hasil cek gejala di HP" width="200"> | <img src="docs/tampilan/peta-hp.webp" alt="Peta kapal di HP" width="200"> | <img src="docs/tampilan/toko-sehat-hp.webp" alt="Toko sehat di HP" width="200"> |

---

## Teknologi yang Digunakan

| Layer | Teknologi |
|---|---|
| Frontend | HTML, CSS, JavaScript (Vanilla) |
| Backend | Python, FastAPI, Uvicorn |
| Machine Learning | Scikit-learn, NLTK, Joblib |
| Model Utama | Logistic Regression + TF-IDF |
| Model Perbandingan | BERT (fine-tuned + augmentasi data) |
| Deep Learning | Transformers (HuggingFace), PyTorch |

---

## Performa Model

### Model curhat (bahasa Indonesia)

TF-IDF kata dan potongan huruf + Logistic Regression, ditambah penyaring teks yang bukan gejala.

Target: penyakit yang benar masuk **top 3** pada lebih dari 89% curhat uji.

| Ukuran di data uji terpisah | Data uji utama (328 curhat) | Curhat berbahasa santai (123 curhat) |
|---|---|---|
| **Penyakit yang benar masuk top 3** | **94,2%** (95% CI 91,8–96,7%) | **96,7%** (95% CI 93,5–99,2%) |
| Masuk top 5 | 97,0% | 96,7% |
| Di urutan pertama | 80,8% | 92,7% |

Curhat yang salah ditolak penyaring dihitung gagal. Dari 55 teks bukan gejala, 94,5% berhasil ditolak.

> **Data latih dan data uji sama-sama sintetis**, ditulis AI yang sama, dan belum ditinjau tenaga medis. Angka curhat
> santai kemungkinan terlalu tinggi karena curhat latih santai ditulis setelahnya oleh penulis yang sama. Akurasi pada
> pengguna sungguhan kemungkinan lebih rendah. Rinciannya ada di `data/README.md` dan `models/curhat_metrics.json`.

Latih ulang dengan `python train_curhat.py`.

### Model nama gejala (bahasa Inggris)

Berikut perbandingan performa antara model utama (Logistic Regression + TF-IDF) dan model pembanding (BERT fine-tuned dengan augmentasi data):

| Model | Pendekatan | Test Accuracy | F1 Score | Precision | Recall |
|---|---|---|---|---|---|
| Logistic Regression + TF-IDF | Classical ML | 100.00% | 1.0000 | 1.0000 | 1.0000 |
| BERT fine-tuned + Augmentasi | Deep Learning (Transformer) | 95.08% | 0.9344 | 0.9262 | 0.9508 |

> Model klasik dilatih pada dataset 304 sampel unik (41 kelas penyakit) setelah deduplikasi dari dataset sintetis. Model BERT (`bert-base-uncased`) dilatih selama 5 epoch menggunakan data training yang telah diaugmentasi dengan teknik permutasi gejala (15x per sampel) untuk meningkatkan generalisasi. Meskipun BERT adalah model yang lebih kompleks, Logistic Regression + TF-IDF unggul pada dataset ini karena pola gejala yang terstruktur dan deterministik.

---

## Daftar Penyakit yang Dapat Diprediksi

Model Gnosia dilatih untuk mengenali **41 kelas penyakit** berdasarkan kombinasi gejala yang diinputkan. Berikut daftar lengkapnya:

### 🫀 Kardiovaskular & Pembuluh Darah
| No | Nama Penyakit |
|---|---|
| 1 | Heart attack |
| 2 | Hypertension |
| 3 | Varicose veins |

### 🫁 Pernapasan
| No | Nama Penyakit |
|---|---|
| 4 | Bronchial Asthma |
| 5 | Common Cold |
| 6 | Pneumonia |
| 7 | Tuberculosis |

### 🧠 Saraf & Otak
| No | Nama Penyakit |
|---|---|
| 8 | (vertigo) Paroxysmal Positional Vertigo |
| 9 | Cervical spondylosis |
| 10 | Migraine |
| 11 | Paralysis (brain hemorrhage) |

### 🦠 Infeksi & Virus
| No | Nama Penyakit |
|---|---|
| 12 | AIDS |
| 13 | Chicken pox |
| 14 | Dengue |
| 15 | Fungal infection |
| 16 | Impetigo |
| 17 | Malaria |
| 18 | Typhoid |

### 🍺 Hati & Saluran Empedu
| No | Nama Penyakit |
|---|---|
| 19 | Alcoholic hepatitis |
| 20 | Chronic cholestasis |
| 21 | Hepatitis A |
| 22 | Hepatitis B |
| 23 | Hepatitis C |
| 24 | Hepatitis D |
| 25 | Hepatitis E |
| 26 | Jaundice |

### 🍽️ Pencernaan & Lambung
| No | Nama Penyakit |
|---|---|
| 27 | GERD |
| 28 | Gastroenteritis |
| 29 | Peptic ulcer disease |
| 30 | Dimorphic hemorrhoids (piles) |

### 🦴 Sendi & Muskuloskeletal
| No | Nama Penyakit |
|---|---|
| 31 | Arthritis |
| 32 | Osteoarthritis |

### 🩺 Metabolik & Endokrin
| No | Nama Penyakit |
|---|---|
| 33 | Diabetes |
| 34 | Hyperthyroidism |
| 35 | Hypothyroidism |
| 36 | Hypoglycemia |

### 🌿 Alergi & Reaksi Imun
| No | Nama Penyakit |
|---|---|
| 37 | Allergy |
| 38 | Drug Reaction |

### 🧴 Kulit
| No | Nama Penyakit |
|---|---|
| 39 | Acne |
| 40 | Psoriasis |

### 🚽 Saluran Kemih
| No | Nama Penyakit |
|---|---|
| 41 | Urinary tract infection |

> **Catatan:** Nama penyakit pada tabel di atas disesuaikan ejaannya untuk keterbacaan. Nama yang disimpan dalam model mengikuti format asli dari dataset pelatihan.

---

## Cara Menjalankan

Ikuti langkah-langkah berikut untuk menjalankan project ini di perangkat lokal Anda:

### 1. Clone Repository
```bash
git clone https://github.com/Raakuha/Gnosia_project.git
cd Gnosia_project
```

> **Windows:** klik dua kali `jalankan.bat`. File itu mengerjakan langkah 2 sampai 5 sekaligus.

### 2. Install Dependencies Backend
Pastikan Python 3.10 sampai 3.13 sudah terinstall, lalu jalankan:
```bash
pip install -r requirements.txt
```
Model BERT bersifat opsional dan filenya tidak ada di repo ini. Kalau punya folder `models/bert_model`, pasang juga:
```bash
pip install -r requirements-bert.txt
```

### 3. Jalankan Backend (FastAPI)
Buka terminal pertama dan jalankan:
```bash
python -m uvicorn app:app --reload --port 8010
```
Backend akan berjalan di `http://127.0.0.1:8010`

> Cek status API di `http://127.0.0.1:8010/docs` untuk melihat dokumentasi endpoint secara interaktif.

### 4. Jalankan Frontend
Buka terminal kedua dan jalankan:
```bash
python web_server.py
```

`web_server.py` menyajikan halaman seperti `python -m http.server`. Halaman HTML selalu diambil versi terbarunya. CSS, JS, dan gambar yang ditautkan dengan `?v=`, serta font, disimpan browser supaya pindah halaman tidak berkedip.

> Kalau mengubah `Assets/gnosia.css`, `Assets/halaman.css`, `Assets/peta.css`, file di `script/`, atau gambar Nara, **wajib** naikkan angka `?v=` pada tautannya di semua halaman HTML. Kalau tidak, browser tetap memakai file lama yang sudah disimpan.

### 5. Akses Aplikasi
Buka browser dan arahkan ke:
```
http://localhost:5500/index.html
```

### 6. Aktifkan Email Reset Password (opsional)
Tanpa langkah ini semua fitur lain tetap jalan, hanya reset password yang belum bisa dipakai.

1. Nyalakan Verifikasi 2 Langkah di akun Gmail pengirim.
2. Buat App Password di https://myaccount.google.com/apppasswords.
3. Jalankan `python mailer.py` (Windows: klik dua kali `atur-email.bat`), lalu isi alamat Gmail dan App Password. Email percobaan akan dikirim ke alamat itu.

Pengaturan disimpan di `~/.gnosia/email.ini`, di luar folder project. Jangan pernah memasukkannya ke git.

---

## Struktur Project

```
GNOSIA_PROJECT/
├── Assets/
│   ├── gnosia.css              # Gaya Gnosia bersama dan Beranda
│   ├── halaman.css             # Gaya Gnosia untuk halaman lain
│   ├── peta.css                # Gaya peta kapal 3D
│   ├── fonts/                  # Huruf (lisensi OFL)
│   └── gnosia/                 # Nara, latar kapal, logo (sumber di SUMBER.md)
├── models/
│   ├── tfidf_vectorizer.pkl     # TF-IDF vectorizer
│   ├── lr_tfidf.pkl             # Model Logistic Regression + TF-IDF (model utama)
│   ├── label_encoder.pkl        # Label encoder
│   └── bert/                   # Folder model BERT fine-tuned
│       ├── config.json          # Konfigurasi model BERT
│       ├── pytorch_model.bin    # Bobot model BERT
│       └── tokenizer/           # Tokenizer BERT
├── script/
│   ├── script.js               # Frontend logic & API integration
│   ├── pindah.js               # Transisi antarhalaman (dipasang di <head>)
│   ├── peta.js                 # Peta kapal 3D
│   ├── pemandu.js              # Nara chibi di pojok halaman
│   └── nara.js, ruang.js, nav.js
├── app.py                      # FastAPI backend
├── auth.py                     # Akun: daftar, login, reset password (SQLite)
├── mailer.py                   # Pengiriman email lewat SMTP
├── jalankan.bat                # Pasang dan jalankan semuanya di Windows
├── atur-email.bat              # Sambungkan Gmail pengirim di Windows
├── requirements.txt            # Python dependencies
├── requirements-bert.txt       # Dependencies tambahan untuk BERT (opsional)
├── index.html                  # Halaman utama
├── peta.html                   # Peta kapal 3D ke semua ruangan
├── loqin.html                  # Halaman login
├── register.html               # Halaman registrasi
├── forgot-password.html        # Halaman lupa password
├── gfit.html                   # Halaman Gfit (gaya hidup sehat)
└── health-store.html           # Halaman Health Store
```

---

## Endpoint API

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/` | Status server & model |
| GET | `/health` | Health check |
| POST | `/predict-text` | Curhat bebas bahasa Indonesia, hasilnya 5 kemungkinan penyakit |
| POST | `/predict` | Prediksi penyakit dari nama gejala bahasa Inggris |
| GET | `/symptoms` | Daftar semua gejala yang dikenali |
| GET | `/diseases` | Daftar semua penyakit yang dapat diprediksi |
| POST | `/auth/register` | Buat akun (`name`, `email`, `password`) dan langsung login |
| POST | `/auth/login` | Login dengan `email` dan `password` |
| GET | `/auth/me` | Akun yang sedang login |
| POST | `/auth/logout` | Akhiri sesi login |
| POST | `/auth/forgot` | Kirim kode reset password ke `email` |
| POST | `/auth/reset` | Ganti password dengan `email`, `code`, dan `password` baru |

Akun disimpan di `~/.gnosia/gnosia.db`, di luar folder project supaya tidak ikut tersaji oleh `http.server`. Lokasinya bisa diganti lewat environment variable `GNOSIA_DB`. Menghapus file itu menghapus semua akun.

### Contoh Request `/predict-text`

```json
{ "text": "Kepala sebelah kiri nyut-nyutan dari pagi, silau lihat lampu, terus mual" }
```

Respons berisi `status`, `message`, `low_confidence`, `predictions` (5 penyakit), `disclaimer`, dan `model_used`. `confidence` adalah
probabilitas apa adanya dari 41 kelas, tidak dinormalisasi. Kalau teksnya bukan gejala atau terlalu samar, `status`
bernilai `need_more_detail` dan `predictions` kosong. Kalau `low_confidence` bernilai `true`, `message` berisi catatan
bahwa model kurang yakin.

`GET /recommend/{disease}` menerima label model (field `disease`) dan mengembalikan nama Indonesia, penjelasan, pertolongan pertama, tanda harus ke IGD, saran, keparahan, dan sumbernya. Isinya ada di `data/info_penyakit.json`. **Isi ini belum ditinjau tenaga medis.** Kunci di file itu harus tetap sama dengan label model; yang boleh diubah adalah isinya.

### Contoh Request `/predict`

Gunakan model Logistic Regression (default):
```json
{
  "symptoms": ["itching", "skin_rash", "nodal_skin_eruptions"],
  "model": "lr_tfidf",
  "top_n": 3
}
```

Atau gunakan model BERT untuk perbandingan:
```json
{
  "symptoms": ["itching", "skin_rash", "nodal_skin_eruptions"],
  "model": "bert",
  "top_n": 3
}
```

### Contoh Response
```json
{
  "model_used": "Logistic Regression + TF-IDF",
  "input_symptoms": ["itching", "skin_rash", "nodal_skin_eruptions"],
  "top_predictions": [
    { "disease": "Fungal infection", "name": "Infeksi jamur kulit (kurap, panu, kutu air)", "confidence": 92.5 },
    { "disease": "Chicken pox", "name": "Cacar air", "confidence": 4.3 },
    { "disease": "Impetigo", "name": "Impetigo (infeksi kulit menular)", "confidence": 3.2 }
  ]
}
```

---

## Disclaimer

> Gnosia adalah alat bantu berbasis AI dan **bukan pengganti diagnosis medis profesional**. Hasil prediksi bersifat indikatif dan hanya berdasarkan dataset sintetis. Selalu konsultasikan kondisi kesehatan Anda kepada dokter atau tenaga medis yang berkompeten.

---

## Tim Pengembang

Dikembangkan oleh mahasiswa untuk memenuhi tugas mata kuliah **Machine Learning** dan **Software Engineering**.
