/**
 * Cloudflare Pages Function · POST /api/report
 * Contrato: contracts/openapi.yaml (operationId createReport).
 *
 * Recebe erros de JavaScript da página e violações de CSP e escreve UMA linha de
 * log estruturado (JSON) nos logs do Cloudflare. Não guarda nada, não lê IP nem cookies.
 * Defesas: só POST, só tipos de conteúdo conhecidos, corpo até 8 KB, campos filtrados
 * por lista branca e cortados no tamanho (OWASP A05, A09 e A10).
 */

const MAX_BODY_BYTES = 8 * 1024;
const ACCEPTED_TYPES = ["application/json", "application/csp-report", "application/reports+json"];
const CLIENT_ERROR_TYPES = ["js-error", "unhandled-rejection"];
const LANGUAGES = ["pt", "es", "en"];

const clip = (value, max = 200) => String(value ?? "").slice(0, max);
const integer = value => (Number.isInteger(value) && value >= 0 ? value : 0);

const fromClientError = report => {
  if (!CLIENT_ERROR_TYPES.includes(report.type)) return null;
  return {
    kind: report.type,
    message: clip(report.message, 300),
    source: clip(report.source),
    line: integer(report.line),
    column: integer(report.column),
    page: clip(report.page),
    language: LANGUAGES.includes(report.language) ? report.language : "",
  };
};

const fromLegacyCsp = report => {
  const body = report["csp-report"];
  if (!body) return null;
  return {
    kind: "csp-violation",
    directive: clip(body["effective-directive"] || body["violated-directive"]),
    blocked: clip(body["blocked-uri"]),
    source: clip(body["source-file"]),
    line: integer(body["line-number"]),
  };
};

const fromReportingApi = report => {
  if (!report || report.type !== "csp-violation" || !report.body) return null;
  return {
    kind: "csp-violation",
    directive: clip(report.body.effectiveDirective),
    blocked: clip(report.body.blockedURL),
    source: clip(report.body.sourceFile),
    line: integer(report.body.lineNumber),
  };
};

/** Converte o corpo recebido em zero ou mais linhas de log, conforme o tipo de conteúdo. */
export const normalizeReports = (contentType, payload) => {
  if (contentType === "application/reports+json") return (Array.isArray(payload) ? payload.slice(0, 10) : []).map(fromReportingApi).filter(Boolean);
  if (contentType === "application/csp-report") return [fromLegacyCsp(payload)].filter(Boolean);
  return [fromClientError(payload || {})].filter(Boolean);
};

const empty = status => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export const onRequestPost = async ({ request }) => {
  const contentType = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!ACCEPTED_TYPES.includes(contentType)) return empty(415);
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BODY_BYTES) return empty(413);
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) return empty(413);
  let payload;
  try { payload = JSON.parse(text); } catch (error) { return empty(204); }
  for (const entry of normalizeReports(contentType, payload)) console.log(JSON.stringify({ event: "client-report", ...entry }));
  return empty(204);
};

export const onRequest = () => new Response(null, { status: 405, headers: { Allow: "POST" } });
