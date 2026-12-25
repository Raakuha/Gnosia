"""Akun pengguna: daftar, login, logout. Data disimpan di SQLite."""
import hashlib
import hmac
import os
import re
import secrets
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Cookie, HTTPException, Response
from pydantic import BaseModel, Field, field_validator

# Sengaja di luar folder project: `python -m http.server` menyajikan seluruh isi
# folder project, sehingga database di sana bisa diunduh siapa saja.
DB_PATH = Path(os.environ.get("GNOSIA_DB") or Path.home() / ".gnosia" / "gnosia.db")

SESSION_COOKIE = "gnosia_session"
SESSION_SECONDS = 7 * 24 * 60 * 60

router = APIRouter(prefix="/auth", tags=["auth"])


# ─────────────────────────────────────────────
# Database
# ─────────────────────────────────────────────
@contextmanager
def database():
    """Buka koneksi, simpan perubahan kalau sukses, lalu tutup."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        with conn:
            yield conn
    finally:
        conn.close()

def init_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    with database() as db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id            INTEGER PRIMARY KEY,
                name          TEXT NOT NULL,
                email         TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at    INTEGER NOT NULL
            )""")
        db.execute("""
            CREATE TABLE IF NOT EXISTS sessions (
                token_hash TEXT PRIMARY KEY,
                user_id    INTEGER NOT NULL REFERENCES users(id),
                expires_at INTEGER NOT NULL
            )""")


# ─────────────────────────────────────────────
# Password & sesi
# ─────────────────────────────────────────────
def _scrypt(password: str, salt: bytes) -> bytes:
    return hashlib.scrypt(password.encode(), salt=salt, n=2**15, r=8, p=1, maxmem=64 * 1024 * 1024)

def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    return f"{salt.hex()}${_scrypt(password, salt).hex()}"

def verify_password(password: str, stored: str) -> bool:
    salt, expected = stored.split("$")
    return hmac.compare_digest(_scrypt(password, bytes.fromhex(salt)), bytes.fromhex(expected))

# Dipakai saat email tidak terdaftar, supaya waktu respons tidak membocorkannya.
_DUMMY_HASH = hash_password(secrets.token_hex(16))

def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()

def start_session(db: sqlite3.Connection, response: Response, user_id: int):
    now = int(time.time())
    token = secrets.token_urlsafe(32)
    db.execute("DELETE FROM sessions WHERE expires_at <= ?", (now,))
    db.execute("INSERT INTO sessions VALUES (?, ?, ?)",
               (_token_hash(token), user_id, now + SESSION_SECONDS))
    # Saat dipasang di HTTPS, tambahkan secure=True.
    response.set_cookie(SESSION_COOKIE, token, max_age=SESSION_SECONDS,
                        httponly=True, samesite="lax")


# ─────────────────────────────────────────────
# Schema
# ─────────────────────────────────────────────
class LoginRequest(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()

class RegisterRequest(LoginRequest):
    name: str = Field(max_length=100)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def check_email(cls, value: str) -> str:
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value):
            raise ValueError("Invalid email address")
        return value

    @field_validator("name")
    @classmethod
    def check_name(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Name is required")
        return value.strip()

class UserResponse(BaseModel):
    name: str
    email: str


# ─────────────────────────────────────────────
# Endpoints
# ─────────────────────────────────────────────
@router.post("/register", response_model=UserResponse, status_code=201)
def register(req: RegisterRequest, response: Response):
    password_hash = hash_password(req.password)
    with database() as db:
        try:
            user_id = db.execute(
                "INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
                (req.name, req.email, password_hash, int(time.time())),
            ).lastrowid
        except sqlite3.IntegrityError:
            raise HTTPException(status_code=409, detail="This email is already registered. Please sign in.")
        start_session(db, response, user_id)
    return UserResponse(name=req.name, email=req.email)

@router.post("/login", response_model=UserResponse)
def login(req: LoginRequest, response: Response):
    with database() as db:
        user = db.execute("SELECT * FROM users WHERE email = ?", (req.email,)).fetchone()
        valid = verify_password(req.password, user["password_hash"] if user else _DUMMY_HASH)
        if not user or not valid:
            raise HTTPException(status_code=401, detail="Incorrect email or password.")
        start_session(db, response, user["id"])
        return UserResponse(name=user["name"], email=user["email"])

@router.get("/me", response_model=UserResponse)
def me(gnosia_session: Optional[str] = Cookie(default=None)):
    with database() as db:
        user = db.execute(
            """SELECT users.name, users.email FROM sessions
               JOIN users ON users.id = sessions.user_id
               WHERE token_hash = ? AND expires_at > ?""",
            (_token_hash(gnosia_session or ""), int(time.time())),
        ).fetchone()
    if not user:
        raise HTTPException(status_code=401, detail="Not signed in.")
    return UserResponse(name=user["name"], email=user["email"])

@router.post("/logout", status_code=204)
def logout(response: Response, gnosia_session: Optional[str] = Cookie(default=None)):
    if gnosia_session:
        with database() as db:
            db.execute("DELETE FROM sessions WHERE token_hash = ?", (_token_hash(gnosia_session),))
    response.delete_cookie(SESSION_COOKIE, httponly=True, samesite="lax")


init_db()
