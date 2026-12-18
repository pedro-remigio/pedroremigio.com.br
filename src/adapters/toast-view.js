/**
 * Adaptador · Aviso flutuante (porta Notifier: notify(chave, destaque, duração))
 */

import { byId } from "./dom.js";

export const createToast = localizer => {
  let hideTimer;
  const show = (message, highlight, durationMs = 2600) => {
    const toast = byId("toast");
    toast.textContent = message;
    if (highlight) {
      const strong = document.createElement("b");
      strong.textContent = highlight;
      toast.append(" ", strong);
    }
    toast.classList.add("on");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => toast.classList.remove("on"), durationMs);
  };
  return {
    show,
    notify: (messageKey, highlight, durationMs) => show(localizer.text(messageKey), highlight, durationMs),
  };
};
