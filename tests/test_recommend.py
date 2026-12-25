"""Jalankan dari folder utama: python -m unittest discover tests"""
import json
import unittest

import app


class RecommendTest(unittest.TestCase):
    def test_semua_penyakit_model_punya_info_lengkap(self):
        labels = {*app.lr_tfidf.classes_, *app.curhat_model.classifier.classes_}
        self.assertEqual(len({app.disease_key(label) for label in labels}), 41)
        for label in labels:
            with self.subTest(label=label):
                info = app.recommend(label)
                self.assertEqual(info.disease, label.strip())
                for isi in (info.name, info.description, info.first_aid,
                            info.emergency_signs, info.precautions, info.sources):
                    self.assertTrue(isi)

    def test_tidak_ada_info_tanpa_label_model(self):
        with open("data/info_penyakit.json", encoding="utf-8") as f:
            keys = {app.disease_key(label) for label in json.load(f)["penyakit"]}
        self.assertEqual(keys, {app.disease_key(label) for label in app.lr_tfidf.classes_})

    def test_label_keparahan_berbeda_per_penyakit(self):
        for disease, level, label in [("Acne", "mild", "Ringan"),
                                      ("Diabetes ", "moderate", "Sedang"),
                                      ("Heart attack", "severe", "Berat")]:
            info = app.recommend(disease)
            self.assertEqual((info.severity_level, info.severity_label), (level, label))

    def test_prediksi_membawa_nama_indonesia(self):
        text = app.predict_text(app.PredictTextRequest(
            text="Kepala sebelah kiri nyut-nyutan dari pagi, silau lihat lampu, terus mual"))
        self.assertIn("Migrain", [p.name for p in text.predictions])
        picked = app.predict(app.PredictRequest(symptoms=["chest_pain", "sweating", "vomiting", "breathlessness"]))
        self.assertEqual(picked.top_predictions[0].name, "Serangan jantung")


if __name__ == "__main__":
    unittest.main()
