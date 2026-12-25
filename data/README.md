# Data curhat Gnosia

Data teks bahasa Indonesia untuk melatih dan menguji deteksi penyakit dari curhat bebas.

> **Semua teks curhat di folder ini sintetis.** Teksnya ditulis oleh Claude (AI), bukan berasal dari pasien,
> dan belum ditinjau tenaga medis. Jangan dipakai sebagai dasar diagnosis.

## Berkas

| Berkas | Isi | Jumlah |
|---|---|---|
| `curhat_train.csv` | Curhat latih, 68 per penyakit (4 di antaranya berbahasa santai) | 2.788 |
| `curhat_test.csv` | Curhat uji, 8 per penyakit | 328 |
| `curhat_test_santai.csv` | Curhat uji berbahasa santai, 3 per penyakit | 123 |
| `bukan_gejala_train.csv` | Sapaan, obrolan, dan keluhan yang terlalu samar, untuk latih | 165 |
| `bukan_gejala_test.csv` | Jenis yang sama, untuk uji | 55 |
| `sumber/` | Bahan yang ditulis tangan. Ubah di sini, bukan di CSV | |

Kolom di berkas curhat:

- `text`: isi curhat.
- `disease`: nama kelas, persis seperti di `models/label_encoder.pkl`. `"Diabetes "` dan `"Hypertension "` memang
  berakhir dengan spasi, jadi jangan di-`strip()`.
- `asal`: selalu `sintetis` untuk saat ini. Isi dengan nama sumber kalau nanti ada data asli.
- `metode`: `tulisan_langsung` (ditulis utuh) atau `rakitan` (dirakit skrip dari frasa gejala).
- `sebut_nama`: `1` kalau teksnya menyebut nama penyakitnya sendiri, misalnya "ambeien". Kolom ini berguna untuk
  menghitung akurasi tanpa curhat yang jawabannya sudah tertulis.

Berkas bukan gejala memakai kolom `jenis` (`sapaan`, `terlalu_samar`, dan lain-lain) sebagai ganti `disease`.

## Membuat ulang dan memeriksa

Kedua skrip hanya butuh Python 3, tanpa pustaka tambahan.

```bash
python data/buat_data_curhat.py   # membuat ulang kelima CSV, hasilnya selalu sama
python data/cek_data_curhat.py    # harus berakhir dengan LOLOS
```

## Pemisahan data latih dan uji

Data uji ditulis lebih dulu, satu per satu, dan tidak dirakit dari frasa latih. Pemeriksa menolak data kalau satu
baris uji:

- sama dengan baris latih setelah huruf besar dan tanda baca diabaikan,
- memakai 50% atau lebih kata yang sama dengan satu baris latih, atau
- berbagi potongan 6 kata berurutan atau lebih dengan data latih.

`curhat_test_santai.csv` ditulis sebelum bahan latih santai dan kamus ejaan di `curhat_model.py`, tetapi penulisnya sama.

Jangan menyetel model berdasarkan `curhat_test.csv` atau `curhat_test_santai.csv`. Untuk validasi, sisihkan sebagian data latih. Baris `rakitan`
dari penyakit yang sama berbagi frasa, jadi akurasi validasi dari baris itu akan terlihat terlalu tinggi.

## Keterbatasan

- Data latih dan uji ditulis oleh penulis yang sama. Akurasi di data uji ini kemungkinan lebih tinggi daripada
  akurasi pada curhat pengguna sungguhan.
- Satu penyakit hanya punya 8 curhat uji, jadi angka per penyakit masih kasar.
- Hepatitis A sampai E, hepatitis alkoholik, kolestasis, dan sakit kuning bergejala hampir sama. Curhatnya
  dibedakan terutama lewat faktor risiko, seperti makanan mentah, transfusi, atau alkohol. Di dunia nyata
  pembedanya adalah tes darah.
- Data rakitan kadang terdengar kaku atau memuat kombinasi yang janggal.

## Sumber data publik

**Tidak ada teks dari dataset publik yang disalin ke folder ini.** Yang sempat dipertimbangkan:

| Dataset | Lisensi yang tercantum | Alasan tidak dipakai |
|---|---|---|
| [gretelai/symptom_to_diagnosis](https://huggingface.co/datasets/gretelai/symptom_to_diagnosis) | Apache 2.0 | Bahasa Inggris, dan hanya 22 penyakit |
| [agufsamudra/alodokter-qna](https://huggingface.co/datasets/agufsamudra/alodokter-qna) | Apache 2.0 | Hasil scraping tanya jawab kesehatan orang sungguhan di Alodokter. Izin dari situs dan penulisnya tidak jelas |
| [Doctor's Answer Text Dataset in Indonesian](https://data.mendeley.com/datasets/p8d5bynh3m/1) | CC BY 4.0 | Isinya jawaban dokter, bukan curhat pasien |
| [Indonesian Telemedicine Sentiment](https://data.mendeley.com/datasets/rmmmf2dp8d/2) | CC BY 4.0 | Isinya ulasan aplikasi, tanpa label penyakit |

Berkas `Symptom-severity.csv`, `disease_medicine.csv`, `symptom_Description.csv`, dan `symptom_precaution.csv` sudah
ada sebelumnya. Sumber dan lisensinya tidak tercatat di repo ini.

`symptom_Description.csv` dan `symptom_precaution.csv` tidak dipakai lagi oleh backend. Info penyakit yang tampil di web ada di
`info_penyakit.json`, berbahasa Indonesia, dengan sumber (NHS, WHO, MedlinePlus, dan lainnya) di setiap penyakit. Belum ditinjau tenaga medis.
