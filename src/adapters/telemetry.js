/**
 * Adaptador · Observabilidade (logs estruturados, métricas e rastros)
 *
 * - Logs: objetos JSON com evento, nível e dados; aparecem no console só com ?debug
 *   ou com a flag debugLog. Na produção ficam calados.
 * - Métricas: contadores em memória (window.__metrics com ?debug).
 * - Rastros: performance.mark/measure, visíveis na aba Performance do DevTools.
 * - Erros: erros de JavaScript vão para /api/report (Pages Function), no máximo 5 por
 *   visita, sem dados pessoais. Contrato em contracts/openapi.yaml.
 */

const MAX_REPORTS_PER_PAGE = 5;

export const createTelemetry = ({ debug, reportErrors, endpoint, language }) => {
  const counters = {};
  let reportsSent = 0;

  const log = (level, event, data = {}) => {
    if (!debug) return;
    console[level === "error" ? "error" : level === "warn" ? "warn" : "log"](JSON.stringify({ level, event, at: Math.round(performance.now()), ...data }));
  };

  const count = name => {
    counters[name] = (counters[name] || 0) + 1;
  };

  const span = name => {
    const start = `${name}:start`;
    try { performance.mark(start); } catch (error) { return () => {}; }
    return () => {
      try {
        const measure = performance.measure(name, start);
        log("info", "span", { name, ms: Math.round(measure.duration) });
      } catch (error) { /* navegador sem User Timing: sem rastro */ }
    };
  };

  const report = detail => {
    count(`report:${detail.type}`);
    log("error", detail.type, detail);
    if (!reportErrors || reportsSent >= MAX_REPORTS_PER_PAGE || !navigator.sendBeacon) return;
    reportsSent += 1;
    const body = JSON.stringify({ ...detail, page: location.pathname, language: language() });
    navigator.sendBeacon(endpoint, new Blob([body], { type: "application/json" }));
  };

  const watchErrors = () => {
    addEventListener("error", event => report({
      type: "js-error",
      message: String(event.message || "").slice(0, 300),
      source: String(event.filename || "").split("?")[0].slice(0, 200),
      line: event.lineno || 0,
      column: event.colno || 0,
    }));
    addEventListener("unhandledrejection", event => report({
      type: "unhandled-rejection",
      message: String((event.reason && event.reason.message) || event.reason || "").slice(0, 300),
    }));
  };

  if (debug) window.__metrics = counters;
  return { log, count, span, report, watchErrors };
};
