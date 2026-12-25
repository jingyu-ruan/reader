"""Serve a disposable example-only copy. Never serve the working directory."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from pathlib import Path
from tempfile import TemporaryDirectory
from shutil import copyfile

ROOT = Path(__file__).resolve().parents[1] / "dist"

def sample(target):
    for source in ROOT.iterdir():
        if source.is_symlink() or not source.is_file():
            continue
        if source.suffix in (".js", ".css", ".woff2") or source.name in ("index.html", "example.json"):
            copyfile(source, target / source.name)
    copyfile(target / "example.json", target / "articles.json")

if __name__ == "__main__":
    with TemporaryDirectory() as tmp:
        sample(Path(tmp))
        handler = partial(SimpleHTTPRequestHandler, directory=tmp)
        with ThreadingHTTPServer(("127.0.0.1", 8000), handler) as server:
            print("Reader example at http://127.0.0.1:8000", flush=True)
            server.serve_forever()
