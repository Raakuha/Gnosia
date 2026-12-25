"""Server halaman web Gnosia di http://127.0.0.1:5500.

Sama dengan `python -m http.server`, tetapi browser selalu menanyakan versi terbaru.
Tanpa itu, CSS dan JS lama bisa terpakai bersama HTML yang sudah baru.
"""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    folder = os.path.dirname(os.path.abspath(__file__))
    server = ThreadingHTTPServer(("127.0.0.1", 5500), partial(NoCacheHandler, directory=folder))
    print("Gnosia web di http://127.0.0.1:5500/index.html (Ctrl+C untuk berhenti)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
