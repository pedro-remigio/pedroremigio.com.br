"""
Evals de qualidade (Eval-Driven Development): mede o site gerado contra evals/quality.json
e grava um placar em evals/results.json. Sai com erro se algum critério falhar.

    python3 build.py && python3 evals/run_evals.py

Precisa de Node (npx lighthouse) e de um Chromium (CHROME_PATH ou o do Playwright).
"""
import gzip
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests/e2e"))
import server as site_server  # noqa: E402

CRITERIA = json.loads((ROOT / "evals/quality.json").read_text(encoding="utf-8"))
LIGHTHOUSE = os.environ.get("LIGHTHOUSE", "npx --yes lighthouse@12")


def chrome_path():
    if os.environ.get("CHROME_PATH"):
        return os.environ["CHROME_PATH"]
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        return p.chromium.executable_path


def run_lighthouse(url, form_factor, chrome):
    with tempfile.TemporaryDirectory() as tmp:
        report = Path(tmp) / "report.json"
        preset = ["--preset=desktop"] if form_factor == "desktop" else ["--form-factor=mobile"]
        # Sem a captura da página inteira: ela estica a janela, o player do Spotify (terceiro) entra na tela e carrega,
        # e aí a medição passa a depender do Spotify. O site com o player é medido pelo PageSpeed do site no ar.
        command = f'{LIGHTHOUSE} {url} --quiet --output=json --output-path={report} --disable-full-page-screenshot --chrome-flags="--headless=new --no-sandbox" ' + " ".join(preset)
        for attempt in (1, 2):
            # O Lighthouse às vezes falha ao gravar o trace (NO_NAVSTART) e pede para rodar de novo: uma nova tentativa.
            result = subprocess.run(command, shell=True, env={**os.environ, "CHROME_PATH": chrome})
            if result.returncode == 0:
                return json.loads(report.read_text())
            print(f"Lighthouse falhou ({form_factor}, tentativa {attempt})")
        raise RuntimeError(f"Lighthouse falhou duas vezes seguidas ({form_factor})")


def describe(audit):
    """Título da auditoria + o motivo que o Lighthouse registrou (ex.: o que impediu o bfcache)."""
    items = (audit.get("details") or {}).get("items")
    items = items if isinstance(items, list) else []
    reasons = [str(item.get("reason") or item.get("label") or item.get("url") or "") for item in items[:3]]
    reasons = [reason for reason in reasons if reason]
    return audit.get("title", "") + (f" ({'; '.join(reasons)})" if reasons else "")


def evaluate_lighthouse(url, chrome):
    rules = CRITERIA["lighthouse"]
    budgets = CRITERIA["budgets"]
    results = {}
    for form_factor in rules["formFactors"]:
        lhr = run_lighthouse(url, form_factor, chrome)
        scores = {name: lhr["categories"][name]["score"] for name in rules["minimumScores"]}
        titles = {audit_id: describe(audit) for audit_id, audit in lhr["audits"].items()}
        failed = sorted(audit_id for audit_id, audit in lhr["audits"].items()
                        if audit.get("scoreDisplayMode") in ("binary", "metricSavings") and audit.get("score") is not None and audit["score"] < 0.9)
        # Métricas de tempo (numeric) ficam de fora desta contagem: variam com a CPU do CI e já têm orçamento abaixo.
        metrics = {
            "largestContentfulPaintMs": lhr["audits"]["largest-contentful-paint"]["numericValue"],
            "cumulativeLayoutShift": lhr["audits"]["cumulative-layout-shift"]["numericValue"],
            "totalBlockingTimeMs": lhr["audits"]["total-blocking-time"]["numericValue"],
        }
        warnings = [audit_id for audit_id in failed if audit_id in rules.get("warnOnlyAudits", {})]
        failed = [audit_id for audit_id in failed if audit_id not in warnings]
        checks = {f"{name} ≥ {minimum}": scores[name] >= minimum for name, minimum in rules["minimumScores"].items()}
        checks[f"auditorias reprovadas ≤ {rules['maxFailedAudits']}"] = len(failed) <= rules["maxFailedAudits"]
        for metric, value in metrics.items():
            checks[f"{metric} ≤ {budgets[metric]}"] = value <= budgets[metric]
        results[form_factor] = {"scores": scores, "metrics": metrics, "failedAudits": failed, "warnings": warnings, "checks": checks,
                                "titles": {audit_id: titles[audit_id] for audit_id in failed + warnings}}
    return results


def main():
    dist = ROOT / "dist"
    assert (dist / "index.html").exists(), "rode python3 build.py antes"
    html_kb = len(gzip.compress((dist / "index.html").read_bytes(), 9)) / 1024
    server, url = site_server.start(dist)
    try:
        lighthouse = evaluate_lighthouse(url + "/", chrome_path())
    finally:
        server.shutdown()
        server.server_close()
    scorecard = {
        "htmlGzipKB": round(html_kb, 1),
        "checks": {f"htmlGzipKB ≤ {CRITERIA['budgets']['htmlGzipKB']}": html_kb <= CRITERIA["budgets"]["htmlGzipKB"]},
        "lighthouse": lighthouse,
    }
    (ROOT / "evals/results.json").write_text(json.dumps(scorecard, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    all_checks = dict(scorecard["checks"])
    for form_factor, result in lighthouse.items():
        all_checks.update({f"{form_factor}: {name}": ok for name, ok in result["checks"].items()})
    for name, ok in all_checks.items():
        print(("✔" if ok else "✘"), name)
    for form_factor, result in lighthouse.items():
        for audit_id in result["failedAudits"]:
            print(f"  ✘ {form_factor}: auditoria reprovada {audit_id}: {result['titles'][audit_id]}")
        for audit_id in result["warnings"]:
            print(f"⚠ {form_factor}: {audit_id} (aviso, não reprova: {CRITERIA['lighthouse']['warnOnlyAudits'][audit_id]})")
    failed = [name for name, ok in all_checks.items() if not ok]
    if failed:
        sys.exit(f"{len(failed)} critério(s) reprovado(s). Detalhes em evals/results.json")
    print("Todos os evals passaram.")


if __name__ == "__main__":
    main()
