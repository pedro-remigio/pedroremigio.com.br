"""
Testes de integração do build: roda o build.py de verdade e confere o dist/ gerado.
    python3 -m unittest discover -s tests/integration
"""
import base64
import gzip
import hashlib
import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
import build  # noqa: E402

HTML_GZIP_BUDGET_KB = 32  # orçamento de peso da página (ver evals/quality.json)


class BuildOutputTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.out = Path(cls.tmp.name) / "dist"
        subprocess.run([sys.executable, str(ROOT / "build.py"), str(cls.out)], check=True, capture_output=True)
        cls.html = (cls.out / "index.html").read_text(encoding="utf-8")
        cls.headers = (cls.out / "_headers").read_text(encoding="utf-8")

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_public_files_are_copied(self):
        for name in ["404.html", "robots.txt", "sitemap.xml", "llms.txt", "ard.json", "_redirects", "archivo.woff2", "avatar.webp"]:
            self.assertTrue((self.out / name).is_file(), name)

    def test_nothing_left_unfilled(self):
        self.assertNotRegex(self.html, r"<!-- @\w+ -->|__[A-Z]+__|<!-- /?flag:")

    def test_page_fits_weight_budget(self):
        size_kb = len(gzip.compress(self.html.encode(), 9)) / 1024
        self.assertLessEqual(size_kb, HTML_GZIP_BUDGET_KB, f"index.html comprimido tem {size_kb:.1f} KB")

    def test_every_inline_script_hash_is_in_csp(self):
        scripts = re.findall(r"<script>(.*?)</script>", self.html, re.S)
        self.assertEqual(len(scripts), 2, "esperado: script do tema no <head> + app")
        for script in scripts:
            digest = base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()
            self.assertIn(f"'sha256-{digest}'", self.headers)

    def test_security_headers_present(self):
        for header in ["Content-Security-Policy:", "Strict-Transport-Security:", "X-Frame-Options: DENY",
                       "Cross-Origin-Opener-Policy: same-origin", "Permissions-Policy:", "Reporting-Endpoints:",
                       "X-Content-Type-Options: nosniff", "Referrer-Policy:"]:
            self.assertIn(header, self.headers)
        for directive in ["object-src 'none'", "base-uri 'none'", "frame-ancestors 'none'", "form-action 'none'", "report-uri /api/report"]:
            self.assertIn(directive, self.headers)

    def test_no_inline_event_handlers(self):
        self.assertNotRegex(self.html, r"<[^>]+\son[a-z]+=\"", "handlers inline (onclick=...) quebram a CSP")

    def test_local_references_exist(self):
        rewrites = dict(line.split()[:2] for line in (self.out / "_redirects").read_text().splitlines() if line.strip())
        for ref in re.findall(r'(?:src|href)="([^"#:]+)"', self.html):
            if not ref or ref.startswith("${"):
                continue
            target = rewrites.get("/" + ref.lstrip("/"), ref).lstrip("/")
            self.assertTrue((self.out / target).exists(), f"referência quebrada: {ref}")

    def test_external_links_are_https(self):
        for url in re.findall(r'href="(http[^"]*)"', self.html):
            self.assertTrue(url.startswith("https://"), url)

    def test_every_i18n_attribute_has_a_translation(self):
        keys = set(re.findall(r'data-i18n(?:-aria)?="(\w+)"', self.html))
        dictionary = json.loads((ROOT / "src/content/pt.json").read_text(encoding="utf-8"))
        self.assertEqual(sorted(keys - dictionary.keys()), [])

    def test_bundle_has_content_and_flags(self):
        self.assertIn("const CONTENT = {", self.html)
        self.assertIn("const FLAGS = {", self.html)
        app = re.findall(r"<script>(.*?)</script>", self.html, re.S)[1]
        self.assertNotRegex(app, r"(?m)^(import|export)\s", "sobrou import/export de módulo no bundle")


class TestSuiteGuardTest(unittest.TestCase):
    def test_unit_tests_exist(self):
        """Sem arquivos, o node --test roda zero testes e dá aprovado: o build não pode passar assim."""
        files = sorted((ROOT / "tests/unit").glob("*.test.mjs"))
        self.assertGreaterEqual(len(files), 7, f"só {len(files)} arquivos de teste unitário")


class BuildUnitsTest(unittest.TestCase):
    def test_markup_flags_remove_disabled_blocks(self):
        html = "a<!-- flag:curtain -->CORTINA<!-- /flag:curtain -->b"
        self.assertEqual(build.apply_markup_flags(html, {"curtain": False}), "ab")
        self.assertEqual(build.apply_markup_flags(html, {"curtain": True}), "aCORTINAb")

    def test_modules_come_after_their_dependencies(self):
        order = [path.relative_to(ROOT / "src").as_posix() for path in build.module_order(ROOT / "src/main.js")]
        self.assertEqual(order[-1], "main.js")
        self.assertLess(order.index("domain/text.js"), order.index("adapters/feed-templates.js"))
        self.assertLess(order.index("domain/tour.js"), order.index("adapters/tour-view.js"))

    def test_lighten_keeps_code_and_drops_comment_lines(self):
        code = "/**\n * doc\n */\nconst a = 1; // fica\n    // sai\n  const b = `x\n  y`;\n"
        self.assertEqual(build.lighten(code), "const a = 1; // fica\nconst b = `x\ny`;")


if __name__ == "__main__":
    unittest.main()
