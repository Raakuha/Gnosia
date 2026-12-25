"""Jalankan dari folder utama: python -m unittest discover tests"""
import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from fastapi import BackgroundTasks, HTTPException, Response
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

    def request_code(self, email="budi@example.com"):
        """Minta kode reset; kembalikan kode yang akan dikirim, atau None."""
        tasks = BackgroundTasks()
        with mock.patch.object(auth.mailer, "load_config", return_value={}):
            auth.forgot(auth.ForgotRequest(email=email), tasks)
        return tasks.tasks[0].args[2] if tasks.tasks else None

    def reset(self, code, password="passwordbaru"):
        response = Response()
        auth.reset(auth.ResetRequest(email="budi@example.com", code=code, password=password), response)
        return session_token(response)

    def test_reset_password(self):
        old_session = session_token(self.response)
        code = self.request_code()
        new_session = self.reset(code)
        self.assertEqual(auth.me(new_session).name, "Budi")
        self.assertStatus(401, auth.me, old_session)
        self.assertStatus(401, self.login, "budi@example.com", "rahasia123")
        self.login("budi@example.com", "passwordbaru")
        self.assertStatus(400, self.reset, code)  # hanya sekali pakai

    def test_kode_hangus_setelah_lima_kali_salah(self):
        code = self.request_code()
        for _ in range(auth.RESET_MAX_ATTEMPTS):
            self.assertStatus(400, self.reset, "salah")
        self.assertStatus(400, self.reset, code)

    def test_kode_kedaluwarsa_ditolak(self):
        code = self.request_code()
        with auth.database() as db:
            db.execute("UPDATE password_resets SET created_at = created_at - ?", (auth.RESET_SECONDS,))
        self.assertStatus(400, self.reset, code)

    def test_kode_hanya_dikirim_ke_akun_terdaftar_dan_ada_jeda(self):
        self.assertIsNone(self.request_code("lain@example.com"))
        self.assertIsNotNone(self.request_code())
        self.assertIsNone(self.request_code())

    def test_forgot_tanpa_pengaturan_email(self):
        with mock.patch.object(auth.mailer, "load_config", return_value=None):
            self.assertStatus(503, auth.forgot, auth.ForgotRequest(email="budi@example.com"), BackgroundTasks())

    def test_password_dan_token_tidak_disimpan_mentah(self):
        with sqlite3.connect(auth.DB_PATH) as db:
            isi = "\n".join(db.iterdump())
        db.close()
        self.assertNotIn("rahasia123", isi)
        self.assertNotIn(session_token(self.response), isi)


if __name__ == "__main__":
    unittest.main()
