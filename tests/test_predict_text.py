"""Jalankan dari folder utama: python -m unittest discover tests"""
import json
import unittest

import app


def ask(text, **kwargs):
    return app.predict_text(app.PredictTextRequest(text=text, **kwargs))


class PredictTextTest(unittest.TestCase):
    def test_curhat_menghasilkan_lima_penyakit_terurut(self):
        res = ask("Kepala sebelah kiri nyut-nyutan dari pagi, silau lihat lampu, terus mual")
        self.assertEqual(res.status, "ok")
        self.assertEqual(len(res.predictions), 5)
        scores = [p.confidence for p in res.predictions]
        self.assertEqual(scores, sorted(scores, reverse=True))
        self.assertLessEqual(sum(scores), 100.1)
        self.assertIn("Migraine", [p.disease for p in res.predictions])
        self.assertIn("bukan diagnosis dokter", res.disclaimer)

    def test_bukan_gejala_diminta_cerita_lagi(self):
        for text in ["", "😀", "halo selamat pagi", "aku nggak enak badan", "harga hp berapa ya"]:
            with self.subTest(text=text):
                res = ask(text)
                self.assertEqual(res.status, "need_more_detail")
                self.assertEqual(res.predictions, [])
                self.assertIn("lebih detail", res.message)

    def test_semua_kelas_punya_info_penyakit(self):
        classes = app.curhat_model.classifier.classes_
        self.assertEqual(len(classes), 41)
        for disease in classes:
            with self.subTest(disease=disease):
                self.assertTrue(app.recommend(disease.strip()).description)

    def test_target_top5_tercatat(self):
        with open("models/curhat_metrics.json", encoding="utf-8") as f:
            self.assertGreater(json.load(f)["test_top5_end_to_end"], 0.89)


if __name__ == "__main__":
    unittest.main()
