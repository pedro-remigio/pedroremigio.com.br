/**
 * Domínio · Texto
 * Escapa qualquer valor antes de entrar em HTML montado por template.
 * É a defesa contra injeção (OWASP A05:2025): todo dado vai por aqui.
 */

const HTML_ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export const escapeHtml = value => String(value).replace(/[&<>"']/g, character => HTML_ENTITIES[character]);
