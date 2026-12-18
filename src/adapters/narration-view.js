/**
 * Adaptador · Botão "Ouvir apresentação"
 * Só aparece se o navegador tiver leitor de voz. Trocar de idioma para a leitura.
 */

import { introductionText } from "../application/narration.js";
import { byId, setIcon } from "./dom.js";

export class NarrationView {
  #narrator;
  #localizer;
  #profile;

  constructor({ narrator, localizer, profile }) {
    this.#narrator = narrator;
    this.#localizer = localizer;
    this.#profile = profile;
  }

  bind() {
    if (!this.#narrator.isSupported()) return;
    const button = byId("listen");
    button.hidden = false;
    button.addEventListener("click", () => this.#toggle());
  }

  /** Chamado antes de trocar o idioma: para a leitura e volta o botão ao estado inicial. */
  resetIfSpeaking() {
    const button = byId("listen");
    if (!button || !button.classList.contains("on")) return;
    this.#narrator.stop();
    button.classList.remove("on");
    button.setAttribute("aria-pressed", "false");
    setIcon(button, "volume-high");
  }

  #toggle() {
    if (this.#narrator.isSpeaking()) {
      this.#narrator.stop();
      return this.#show(false);
    }
    const dictionary = this.#localizer.dictionary();
    this.#narrator.speak(introductionText(this.#profile, dictionary), dictionary.html, () => this.#show(false));
    this.#show(true);
  }

  #show(speaking) {
    const button = byId("listen");
    button.classList.toggle("on", speaking);
    button.setAttribute("aria-pressed", speaking);
    setIcon(button, speaking ? "stop" : "volume-high");
    button.querySelector("span").textContent = this.#localizer.text(speaking ? "listenStop" : "listen");
  }
}
