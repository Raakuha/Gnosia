@echo off
rem Klik dua kali untuk menyambungkan Gmail pengirim kode reset password.
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe (
    echo Jalankan jalankan.bat dulu.
    pause
    exit /b 1
)
.venv\Scripts\python.exe mailer.py
pause
