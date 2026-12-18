/**
 * Adaptador · Textos traduzidos da página e seletor de idioma (PT / ES / EN)
 * Elementos com data-i18n recebem o texto; com data-i18n-aria, o rótulo acessível.
 */

import { byId, prefersReducedMotion } from "./dom.js";

const FADE_MS = 180;

export const applyStaticTexts = localizer => {
  const dictionary = localizer.dictionary();
  document.documentElement.lang = dictionary.html;
  document.querySelectorAll("[data-i18n]").forEach(element => { element.textContent = dictionary[element.dataset.i18n]; });
  document.querySelectorAll("[data-i18n-aria]").forEach(element => element.setAttribute("aria-label", dictionary[element.dataset.i18nAria]));
  document.querySelectorAll("#langs button").forEach(button => button.setAttribute("aria-pressed", localizer.isCurrent(button.dataset.lang)));
};

export const bindLanguageButtons = localizer => {
  document.querySelectorAll("#langs button").forEach(button => button.addEventListener("click", () => {
    if (localizer.isCurrent(button.dataset.lang)) return;
    if (prefersReducedMotion()) return localizer.change(button.dataset.lang);
    const fading = [...document.querySelectorAll(".swap"), byId("feed")];
    fading.forEach(element => { element.style.transition = "opacity .18s"; element.style.opacity = 0; });
    setTimeout(() => {
      localizer.change(button.dataset.lang);
      requestAnimationFrame(() => fading.forEach(element => { element.style.opacity = ""; }));
    }, FADE_MS);
  }));
};
