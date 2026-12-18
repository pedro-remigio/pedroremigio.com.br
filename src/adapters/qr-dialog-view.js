/**
 * Adaptador · Janela do QR code
 * Abre pelo botão, fecha no X, clicando fora ou com Esc, e devolve o foco ao botão.
 */

import { byId } from "./dom.js";

export const bindQrDialog = () => {
  const overlay = byId("ov");
  const close = () => {
    overlay.classList.remove("on");
    byId("qrb").focus();
  };
  byId("qrb").addEventListener("click", () => {
    overlay.classList.add("on");
    setTimeout(() => byId("qrx").focus(), 50);
  });
  byId("qrx").addEventListener("click", close);
  overlay.addEventListener("click", event => { if (event.target === overlay) close(); });
  addEventListener("keydown", event => { if (event.key === "Escape" && overlay.classList.contains("on")) close(); });
};
