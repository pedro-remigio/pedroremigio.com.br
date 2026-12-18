import { test } from "node:test";
import assert from "node:assert/strict";
import { onRequestPost, onRequest, normalizeReports } from "../../functions/api/report.js";

const post = (body, type = "application/json") => onRequestPost({
  request: new Request("https://pedroremigio.com.br/api/report", { method: "POST", headers: { "content-type": type }, body }),
});

const captureLogs = async action => {
  const lines = [];
  const original = console.log;
  console.log = line => lines.push(JSON.parse(line));
  try { return { response: await action(), lines }; } finally { console.log = original; }
};

test("erro de JavaScript válido vira uma linha de log e responde 204", async () => {
  const { response, lines } = await captureLogs(() => post(JSON.stringify({ type: "js-error", message: "x is undefined", line: 10, language: "pt" })));
  assert.equal(response.status, 204);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].kind, "js-error");
  assert.equal(lines[0].line, 10);
});

test("campos fora da lista branca são descartados e textos longos são cortados", () => {
  const [entry] = normalizeReports("application/json", { type: "js-error", message: "a".repeat(5000), cookie: "segredo", ip: "1.2.3.4", language: "<x>" });
  assert.equal(entry.message.length, 300);
  assert.ok(!("cookie" in entry) && !("ip" in entry));
  assert.equal(entry.language, "");
});

test("relatórios de CSP nos dois formatos são aceitos", () => {
  const legacy = normalizeReports("application/csp-report", { "csp-report": { "violated-directive": "script-src", "blocked-uri": "https://mal.example" } });
  const modern = normalizeReports("application/reports+json", [{ type: "csp-violation", body: { effectiveDirective: "img-src", blockedURL: "data:" } }, { type: "deprecation" }]);
  assert.equal(legacy[0].directive, "script-src");
  assert.equal(modern.length, 1);
  assert.equal(modern[0].directive, "img-src");
});

test("tipo de conteúdo desconhecido: 415; corpo grande: 413; JSON quebrado: 204 sem log", async () => {
  assert.equal((await post("{}", "text/html")).status, 415);
  assert.equal((await post("x".repeat(9000))).status, 413);
  const { response, lines } = await captureLogs(() => post("{quebrado"));
  assert.equal(response.status, 204);
  assert.equal(lines.length, 0);
});

test("outros métodos: 405", () => {
  assert.equal(onRequest().status, 405);
});
