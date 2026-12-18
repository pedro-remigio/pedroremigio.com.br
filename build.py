"""
Build do site: junta src/ em um único dist/index.html e copia public/.

    python3 build.py [pasta-de-saída]      (padrão: dist)

Passos:
  1. Template (src/index.html) com as feature flags de marcação (config/flags.json)
  2. Estilos (src/styles/*.css, em ordem de nome) e ícones (src/icons.svg + src/qr.svg)
  3. JavaScript: módulos ES de src/ juntados em ordem de dependência, com CONTENT e FLAGS
  4. Cabeçalhos (_headers) com CSP baseada em hash de cada <script> embutido
  5. Verificações: nada pode sobrar sem preencher, e a CSP precisa liberar o Spotify

Sem dependências: só a biblioteca padrão do Python (e o Node, se existir, para checar a sintaxe).
"""
import base64
import hashlib
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist").resolve()
IMPORT = re.compile(r'^import\s+(?:[\s\S]*?)\s+from\s+"(\.{1,2}/[^"]+)";\s*$', re.M)


def read(path):
    return Path(path).read_text(encoding="utf-8")


def load_flags():
    flags = json.loads(read(ROOT / "config/flags.json"))
    return {name: bool(entry["enabled"]) for name, entry in flags.items()}


def apply_markup_flags(html, flags):
    """<!-- flag:x -->...<!-- /flag:x --> some quando a flag x está desligada."""
    def replace(match):
        return match.group(2) if flags.get(match.group(1), False) else ""
    return re.sub(r"<!-- flag:(\w+) -->(.*?)<!-- /flag:\1 -->", replace, html, flags=re.S)


def module_order(entry):
    """Ordem topológica: cada módulo entra depois de tudo que ele importa."""
    ordered, visiting = [], set()

    def visit(path):
        if path in ordered:
            return
        assert path not in visiting, f"Importação circular em {path.relative_to(ROOT)}"
        visiting.add(path)
        for target in IMPORT.findall(read(path)):
            visit((path.parent / target).resolve())
        visiting.discard(path)
        ordered.append(path)

    visit(entry.resolve())
    return ordered


def lighten(code):
    """Tira comentários de linha inteira e a indentação. Não mexe no meio das linhas."""
    code = re.sub(r"^\s*/\*[\s\S]*?\*/\s*$", "", code, flags=re.M)
    lines = (line.strip() for line in code.splitlines())
    return "\n".join(line for line in lines if line and not line.startswith("//"))


def bundle(content, flags):
    parts = []
    for path in module_order(SRC / "main.js"):
        code = IMPORT.sub("", read(path))
        code = re.sub(r"^export\s+", "", code, flags=re.M)
        parts.append(lighten(code))
    header = f"const CONTENT = {json.dumps(content, ensure_ascii=False)};\nconst FLAGS = {json.dumps(flags)};"
    return "{\n" + header + "\n" + "\n".join(parts) + "\n}"


def load_content():
    profile = json.loads(read(SRC / "content/profile.json"))
    profile.pop("$schema", None)
    languages = ("pt", "es", "en")
    dictionaries = {lang: json.loads(read(SRC / f"content/{lang}.json")) for lang in languages}
    return {"profile": profile, "dictionaries": dictionaries}


def csp_hash(script):
    return "'sha256-" + base64.b64encode(hashlib.sha256(script.encode("utf-8")).digest()).decode() + "'"


def build_headers(html):
    hashes = " ".join(csp_hash(js) for js in re.findall(r"<script>(.*?)</script>", html, re.S))
    csp = ("default-src 'self'; "
           f"script-src 'self' 'unsafe-eval' {hashes} https://open.spotify.com https://*.spotifycdn.com; "
           "style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; "
           "connect-src 'self'; frame-src https://open.spotify.com; media-src 'self'; "
           "object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; "
           "upgrade-insecure-requests; report-uri /api/report; report-to csp")
    # O player do Spotify (iframe-api) só inicia com 'unsafe-eval' e o host spotifycdn (ADR-005).
    assert "'unsafe-eval'" in csp and "https://*.spotifycdn.com" in csp and "frame-src https://open.spotify.com" in csp
    return read(ROOT / "config/headers.tpl").replace("__CSP__", csp)


def check_syntax(app):
    if not shutil.which("node"):
        return
    result = subprocess.run(["node", "--check", "--input-type=commonjs"], input=app, text=True, capture_output=True)
    assert result.returncode == 0, "JavaScript do bundle não compila:\n" + result.stderr


def main():
    flags = load_flags()
    html = apply_markup_flags(read(SRC / "index.html"), flags)
    styles = "".join(read(path) for path in sorted((SRC / "styles").glob("*.css")))
    icons = read(SRC / "icons.svg").strip().replace("</defs>", read(SRC / "qr.svg").strip() + "</defs>", 1)
    app = bundle(load_content(), flags)
    check_syntax(app)
    qr = '<svg viewBox="-2 -2 33 33" shape-rendering="crispEdges" aria-hidden="true"><use href="#qr"/></svg>'
    html = (html.replace("<!-- @styles -->\n", styles)
                .replace("<!-- @icons -->", icons)
                .replace("<!-- @app -->", app)
                .replace("__QR__", qr))
    leftovers = re.findall(r"<!-- @\w+ -->|__[A-Z]+__|<!-- /?flag:\w+ -->", html)
    assert not leftovers, f"Marcadores sem preencher: {leftovers}"

    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(ROOT / "public", OUT)
    (OUT / "index.html").write_text(html, encoding="utf-8")
    (OUT / "_headers").write_text(build_headers(html), encoding="utf-8")
    print(f"dist pronto: index.html com {len(html.encode()) // 1024} KB em {OUT}")


if __name__ == "__main__":
    main()
