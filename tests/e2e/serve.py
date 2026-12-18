"""Abre o dist/ em http://localhost:8080 com os mesmos cabeçalhos do Cloudflare (útil para testar à mão)."""
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import server  # noqa: E402

DIST = Path(__file__).resolve().parents[2] / "dist"
httpd, url = server.start(DIST, port=int(sys.argv[1]) if len(sys.argv) > 1 else 8080, host="0.0.0.0")
print(f"Servindo {DIST} em {url.replace('0.0.0.0', 'localhost')} (Ctrl+C para sair)")
try:
    while True:
        time.sleep(3600)
except KeyboardInterrupt:
    httpd.shutdown()
