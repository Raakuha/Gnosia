"""Server halaman web Gnosia di http://127.0.0.1:5500.

Sama dengan `python -m http.server`, dengan aturan cache:
- HTML dan file tanpa ?v= selalu ditanyakan ulang ke server, jadi perubahan langsung terlihat.
- CSS, JS, dan gambar yang ditautkan dengan ?v=..., serta file font, boleh disimpan browser.
  Setiap kali isinya berubah, angka ?v= di tautannya dinaikkan, jadi browser mengambil yang baru.
  Ini membuat pindah halaman tidak berkedip: font dan gambar Nara langsung ada dari cache.
"""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

AWET = "public, max-age=31536000, immutable"


class GnosiaHandler(SimpleHTTPRequestHandler):
    def send_response(self, code, message=None):
        self._kode = code
        super().send_response(code, message)

    def end_headers(self):
        bagian = urlsplit(self.path)
        boleh_simpan = "v=" in bagian.query or bagian.path.endswith(".woff2")
        # Hanya jawaban yang berhasil yang boleh disimpan lama. Kalau 404 ikut disimpan,
        # file yang sempat hilang (misalnya di tengah git pull) akan terus dianggap tidak ada.
        berhasil = getattr(self, "_kode", 200) in (200, 304)
        self.send_header("Cache-Control", AWET if boleh_simpan and berhasil else "no-cache")
        super().end_headers()


if __name__ == "__main__":
    folder = os.path.dirname(os.path.abspath(__file__))
    server = ThreadingHTTPServer(("127.0.0.1", 5500), partial(GnosiaHandler, directory=folder))
    print("Gnosia web di http://127.0.0.1:5500/index.html (Ctrl+C untuk berhenti)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
