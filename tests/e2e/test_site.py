"""
Testes ponta a ponta no Chromium (Playwright), contra o dist/ com os cabeçalhos reais.
    python3 build.py && python3 -m unittest discover -s tests/e2e
Precisa de: pip install playwright && playwright install chromium
"""
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
import server as site_server  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
LAYOUT_CHECK = (Path(__file__).parent / "layout_check.js").read_text(encoding="utf-8")
SKIP_TOUR = "try{localStorage.setItem('pr-tour','1')}catch(e){}"


class SiteTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        dist = Path(cls.tmp.name) / "dist"
        subprocess.run([sys.executable, str(ROOT / "build.py"), str(dist)], check=True, capture_output=True)
        cls.server, cls.url = site_server.start(dist)
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()
        cls.server.shutdown()
        cls.server.server_close()
        cls.tmp.cleanup()

    def open(self, width=412, skip_tour=True, reduced_motion="reduce", text_scale=100, path="/"):
        mobile = width < 900
        context = self.browser.new_context(viewport={"width": width, "height": 820}, is_mobile=mobile, has_touch=mobile,
                                           locale="pt-BR", reduced_motion=reduced_motion)
        context.route("**/open.spotify.com/**", lambda route: route.abort())
        if skip_tour:
            context.add_init_script(SKIP_TOUR)
        if text_scale != 100:
            context.add_init_script(f"addEventListener('DOMContentLoaded',()=>{{const s=document.createElement('style');s.textContent='html{{-webkit-text-size-adjust:{text_scale}%!important}}';document.head.append(s)}})")
        page = context.new_page()
        page.problems = []
        page.on("pageerror", lambda error: page.problems.append(f"erro JS: {error}"))
        page.on("console", lambda message: page.problems.append(f"console: {message.text}") if message.type == "error" and "spotify" not in message.text.lower() else None)
        page.add_init_script("window.__violations=[];document.addEventListener('securitypolicyviolation',e=>window.__violations.push(e.violatedDirective+' '+e.blockedURI))")
        page.goto(self.url + path)
        page.wait_for_timeout(300)
        self.addCleanup(context.close)
        return page

    def test_loads_without_errors_or_csp_violations(self):
        page = self.open()
        page.wait_for_timeout(500)
        self.assertEqual(page.problems, [])
        self.assertEqual(page.evaluate("window.__violations"), [])
        self.assertEqual(page.locator(".post").count(), 7)

    def test_language_switch_translates_and_is_remembered(self):
        page = self.open()
        page.click("[data-lang=en]")
        self.assertEqual(page.evaluate("document.documentElement.lang"), "en")
        self.assertEqual(page.locator("#tab-social").inner_text(), "Social")
        self.assertEqual(page.evaluate("localStorage.getItem('pr-lang')"), "en")
        page.reload()
        self.assertEqual(page.locator("[data-lang=en]").get_attribute("aria-pressed"), "true")

    def test_tabs_follow_the_aria_pattern(self):
        page = self.open()
        page.focus("#tab-posts")
        page.keyboard.press("ArrowRight")
        self.assertEqual(page.locator("#tab-projects").get_attribute("aria-selected"), "true")
        self.assertEqual(page.evaluate("document.activeElement.id"), "tab-projects")
        self.assertEqual(page.locator("#feed").get_attribute("aria-labelledby"), "tab-projects")
        self.assertTrue(page.url.endswith("#projects"))
        self.assertEqual(page.locator(".post:not([hidden])").count(), 3)
        page.keyboard.press("End")
        self.assertEqual(page.locator("#tab-playlist").get_attribute("tabindex"), "0")

    def test_tab_from_link_opens_directly(self):
        page = self.open(path="/#social")
        self.assertEqual(page.locator("#tab-social").get_attribute("aria-selected"), "true")
        self.assertEqual(page.locator(".post:not([hidden])").count(), 1)

    def test_theme_toggle_switches_and_persists(self):
        page = self.open()
        page.click("#theme")
        self.assertEqual(page.evaluate("document.documentElement.dataset.theme"), "light")
        self.assertEqual(page.locator('meta[name="theme-color"]').get_attribute("content"), "#ffffff")
        page.reload()
        self.assertEqual(page.evaluate("document.documentElement.dataset.theme"), "light")

    def test_qr_dialog_opens_closes_with_escape_and_returns_focus(self):
        page = self.open()
        page.click("#qrb")
        page.wait_for_timeout(100)
        self.assertEqual(page.evaluate("document.activeElement.id"), "qrx")
        page.keyboard.press("Escape")
        self.assertNotIn("on", page.locator("#ov").get_attribute("class"))
        self.assertEqual(page.evaluate("document.activeElement.id"), "qrb")

    def test_first_visit_tour_runs_once(self):
        page = self.open(skip_tour=False)
        page.wait_for_selector(".coach-tip", timeout=4000)
        self.assertIn("1 de 3", page.locator(".coach-tip").inner_text())
        page.click(".coach-next")
        self.assertIn("2 de 3", page.locator(".coach-tip").inner_text())
        page.keyboard.press("Escape")
        self.assertEqual(page.locator(".coach-tip").count(), 0)
        self.assertEqual(page.evaluate("localStorage.getItem('pr-tour')"), "1")

    def test_whatsapp_links_point_to_the_number(self):
        page = self.open(width=390)
        self.assertEqual(page.locator("#fab").get_attribute("href"), "https://wa.me/5582996558114")
        self.assertTrue(page.locator("#fab").is_visible())
        self.assertFalse(page.locator("#waTop").is_visible())

    def test_music_without_spotify_warns_instead_of_pretending(self):
        page = self.open()
        page.click("#mus")
        page.wait_for_timeout(300)
        self.assertEqual(page.locator("#mus").get_attribute("aria-pressed"), "false", "sem Spotify o botão não pode ficar aceso")
        self.assertIn("Não deu para tocar", page.locator("#toast").inner_text())

    def test_javascript_errors_are_reported(self):
        page = self.open()
        page.evaluate("setTimeout(() => { throw new Error('erro de teste') }, 0)")
        page.wait_for_timeout(600)
        reports = [report for report in site_server.SiteHandler.reports if report.get("message", "").endswith("erro de teste")]
        self.assertEqual(len(reports), 1)
        self.assertEqual(set(reports[0]) - {"type", "message", "source", "line", "column", "page", "language"}, set())

    def test_layout_never_breaks(self):
        """Sem rolagem lateral, texto vazando ou botões sobrepostos, de 320 px a desktop, com letra normal e no dobro."""
        problems = {}
        for width in (320, 360, 412, 768, 1280):
            for scale in (100, 200):
                page = self.open(width=width, text_scale=scale)
                for tab in ("posts", "projects", "social", "playlist"):
                    page.click(f"[data-tab={tab}]")
                    page.wait_for_timeout(150)
                    issues = page.evaluate(LAYOUT_CHECK)
                    if issues:
                        problems[f"{width}px {scale}% {tab}"] = issues
                page.close()
        self.assertEqual(problems, {}, json.dumps(problems, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    unittest.main()
