"""Pengiriman email lewat SMTP.

Jalankan `python mailer.py` sekali untuk menyambungkan akun Gmail pengirim.
"""
import configparser
import getpass
import os
import smtplib
import ssl
from email.message import EmailMessage
from pathlib import Path

# Di luar folder project, supaya password email tidak ikut tersaji oleh
# `python -m http.server` atau masuk ke git.
CONFIG_PATH = Path(os.environ.get("GNOSIA_EMAIL_CONFIG") or Path.home() / ".gnosia" / "email.ini")


def load_config():
    """Pengaturan SMTP, atau None kalau belum diatur."""
    parser = configparser.ConfigParser(interpolation=None)
    parser.read(CONFIG_PATH, encoding="utf-8-sig")
    return parser["smtp"] if parser.has_section("smtp") else None

def send_email(to: str, subject: str, body: str):
    config = load_config()
    if config is None:
        raise RuntimeError("Email belum diatur. Jalankan: python mailer.py")
    message = EmailMessage()
    message["From"] = f"Gnosia <{config['user']}>"
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)
    with smtplib.SMTP(config["host"], config.getint("port"), timeout=20) as smtp:
        smtp.starttls(context=ssl.create_default_context())
        smtp.login(config["user"], config["password"])
        smtp.send_message(message)

def setup():
    print("Sambungkan akun Gmail yang akan mengirim kode reset password.")
    print("Buat App Password dulu di https://myaccount.google.com/apppasswords\n")
    parser = configparser.ConfigParser(interpolation=None)
    parser["smtp"] = {
        "host": "smtp.gmail.com",
        "port": "587",
        "user": input("Alamat Gmail: ").strip(),
        "password": getpass.getpass("App Password 16 huruf (tidak terlihat saat diketik): ").replace(" ", ""),
    }
    CONFIG_PATH.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    CONFIG_PATH.touch(mode=0o600)
    with CONFIG_PATH.open("w", encoding="utf-8") as file:
        parser.write(file)

    user = parser["smtp"]["user"]
    print(f"\nMengirim email percobaan ke {user} ...")
    try:
        send_email(user, "Email Gnosia sudah aktif", "Reset password Gnosia siap dipakai.")
    except (OSError, smtplib.SMTPException) as error:
        CONFIG_PATH.unlink()
        raise SystemExit(f"Gagal: {error}\nPeriksa alamat dan App Password, lalu coba lagi.")
    print("Berhasil. Periksa inbox kamu.")


if __name__ == "__main__":
    setup()
