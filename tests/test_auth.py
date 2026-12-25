"""Jalankan dari folder utama: python -m unittest discover tests"""
import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from fastapi import HTTPException, Response
from pydantic import ValidationError

import auth


def session_token(response: Response) -> str:
    return response.headers["set-cookie"].split(";")[0].split("=", 1)[1]


class AuthTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        patcher = mock.patch.object(auth, "DB_PATH", Path(folder.name) / "test.db")
        patcher.start()
        self.addCleanup(patcher.stop)
        auth.init_db()
        self.response = Response()
        auth.register(
            auth.RegisterRequest(name="Budi", email="Budi@Example.com", password="rahasia123"),
            self.response,
        )

    def login(self, email, password):
        response = Response()
        user = auth.login(auth.LoginRequest(email=email, password=password), response)
        return user, session_token(response)

    def assertStatus(self, status, func, *args):
        with self.assertRaises(HTTPException) as caught:
            func(*args)
        self.assertEqual(caught.exception.status_code, status)

    def test_login_benar(self):
        user, token = self.login("budi@example.com", "rahasia123")
        self.assertEqual(user.name, "Budi")
        self.assertEqual(auth.me(token).email, "budi@example.com")

    def test_password_salah_atau_email_tidak_terdaftar_ditolak(self):
        self.assertStatus(401, self.login, "budi@example.com", "passwordsalah")
        self.assertStatus(401, self.login, "lain@example.com", "rahasia123")

    def test_email_tidak_bisa_didaftarkan_dua_kali(self):
        again = auth.RegisterRequest(name="B", email="budi@example.com ", password="rahasia456")
        self.assertStatus(409, auth.register, again, Response())

    def test_data_daftar_tidak_valid(self):
        for name, email, password in [("B", "b@example.com", "pendek"),
                                      ("B", "bukan-email", "rahasia123"),
                                      (" ", "b@example.com", "rahasia123")]:
            with self.subTest(email=email, password=password), self.assertRaises(ValidationError):
                auth.RegisterRequest(name=name, email=email, password=password)

    def test_logout_mengakhiri_sesi(self):
        token = session_token(self.response)
        auth.logout(Response(), token)
        self.assertStatus(401, auth.me, token)

    def test_sesi_kedaluwarsa_ditolak(self):
        token = session_token(self.response)
        with auth.database() as db:
            db.execute("UPDATE sessions SET expires_at = 1")
        self.assertStatus(401, auth.me, token)
        self.assertStatus(401, auth.me, None)

    def test_password_dan_token_tidak_disimpan_mentah(self):
        with sqlite3.connect(auth.DB_PATH) as db:
            isi = "\n".join(db.iterdump())
        db.close()
        self.assertNotIn("rahasia123", isi)
        self.assertNotIn(session_token(self.response), isi)


if __name__ == "__main__":
    unittest.main()
