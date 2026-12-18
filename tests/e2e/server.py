"""
Servidor local para os testes ponta a ponta: serve dist/ aplicando as regras do _headers
(como o Cloudflare Pages faz) e finge o /api/report, guardando o que chegou.
"""
import fnmatch
import gzip
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


def parse_headers_file(path):
    rules, current = [], None
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        if not line.startswith((" ", "\t")):
            current = (line.strip(), [])
            rules.append(current)
        elif current:
            name, value = line.strip().split(":", 1)
            current[1].append((name.strip(), value.strip()))
    return rules


class SiteHandler(SimpleHTTPRequestHandler):
    reports = []
    rules = []

    COMPRESSIBLE = (".html", ".css", ".js", ".json", ".txt", ".xml", ".svg")

    def do_GET(self):
        """Comprime texto com gzip, como o Cloudflare faz (senão o Lighthouse reclama do servidor de teste)."""
        local = self.translate_path(self.path)
        if os.path.isdir(local):
            local = os.path.join(local, "index.html")
        if not ("gzip" in self.headers.get("Accept-Encoding", "") and local.endswith(self.COMPRESSIBLE) and os.path.isfile(local)):
            return super().do_GET()
        with open(local, "rb") as handle:
            body = gzip.compress(handle.read(), 6)
        self.send_response(200)
        self.send_header("Content-Type", self.guess_type(local))
        self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        path = self.path.split("?")[0].split("#")[0]
        for pattern, headers in self.rules:
            if fnmatch.fnmatch(path, pattern.replace("/*", "/**").replace("**", "*")) or path == pattern:
                for name, value in headers:
                    self.send_header(name, value)
        super().end_headers()

    def do_POST(self):
        if self.path != "/api/report":
            self.send_error(404)
            return
        body = self.rfile.read(int(self.headers.get("content-length") or 0))
        try:
            SiteHandler.reports.append(json.loads(body))
        except ValueError:
            pass
        self.send_response(204)
        self.end_headers()

    def log_message(self, *args):
        pass


def start(dist, port=0, host="127.0.0.1"):
    SiteHandler.rules = parse_headers_file(Path(dist) / "_headers")
    SiteHandler.reports = []
    server = ThreadingHTTPServer((host, port), partial(SiteHandler, directory=str(dist)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_address[1]}"
