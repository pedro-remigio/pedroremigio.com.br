/**
 * Adaptador · Botão de fone no topo (porta Indicator da MusicSession)
 */

import { byId } from "./dom.js";

export const createMusicIndicator = localizer => ({
  show(playing) {
    const button = byId("mus");
    const labelKey = playing ? "musicPause" : "musicPlay";
    button.classList.toggle("on", playing);
    button.setAttribute("aria-pressed", playing);
    button.setAttribute("aria-label", localizer.text(labelKey));
    button.dataset.i18nAria = labelKey;
  },
});
