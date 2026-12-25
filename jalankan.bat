@echo off
rem Klik dua kali untuk memasang dan menjalankan Gnosia di Windows.
cd /d "%~dp0"

if exist .venv\Scripts\python.exe goto install
for %%v in (3.13 3.12 3.11 3.10) do (
    if not exist .venv\Scripts\python.exe py -%%v -m venv .venv 2>nul
)
if not exist .venv\Scripts\python.exe (
    echo Python 3.10 sampai 3.13 tidak ditemukan. Pasang dari https://www.python.org/downloads/
    pause
    exit /b 1
)

:install
echo Memasang paket, bisa beberapa menit saat pertama kali...
.venv\Scripts\python.exe -m pip install -q --disable-pip-version-check -r requirements.txt
if errorlevel 1 (
    echo Pemasangan gagal. Periksa koneksi internet, lalu coba lagi.
    pause
    exit /b 1
)

start "Gnosia backend" .venv\Scripts\python.exe -m uvicorn app:app --port 8000
start "Gnosia web" .venv\Scripts\python.exe -m http.server 5500 --bind 127.0.0.1
timeout /t 8 /nobreak >nul
start "" http://127.0.0.1:5500/index.html
echo Gnosia berjalan. Tutup dua jendela "Gnosia backend" dan "Gnosia web" untuk mematikannya.
pause
