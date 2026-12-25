"""Jalankan dari folder utama: python -m unittest discover tests"""
import unittest

import app


class RecommendTest(unittest.TestCase):
    def test_semua_penyakit_model_punya_info(self):
        classes = app.lr_tfidf.classes_
        self.assertEqual(len(classes), 41)
        for disease in classes:
            with self.subTest(disease=disease):
                info = app.recommend(disease)
                self.assertTrue(info.description)
                self.assertTrue(info.precautions)

    def test_label_keparahan_berbeda_per_penyakit(self):
        self.assertEqual(app.recommend("Acne").severity_label, "Mild")
        self.assertEqual(app.recommend("Diabetes ").severity_label, "Moderate")
        self.assertEqual(app.recommend("Heart attack").severity_label, "Severe")


if __name__ == "__main__":
    unittest.main()
