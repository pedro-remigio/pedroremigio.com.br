/**
 * Adaptador · Mini tutorial da primeira visita (idioma, tema, música)
 * Esc ou clique fora fecha. Não volta depois de visto (preferência pr-tour).
 */

import { TourProgress } from "../domain/tour.js";
import { tourTipHtml } from "./feed-templates.js";
import { byId } from "./dom.js";
import { PREFERENCE_KEYS } from "./preference-store.js";

const TOUR_STEPS = [
  { targetId: "langs", position: "l", messageKey: "tour1" },
  { targetId: "theme", position: "c", messageKey: "tour2" },
  { targetId: "mus", position: "r", messageKey: "tour3" },
];
const START_DELAY_MS = 1400;
const MAX_SCROLL_TO_START = 80;

export class TourView {
  #progress = new TourProgress(TOUR_STEPS.length);
  #localizer;
  #preferences;
  #tip = null;
  #backdrop = null;
  #onKey = event => { if (event.key === "Escape" && this.#progress.isActive()) this.finish(); };

  constructor({ localizer, preferences }) {
    this.#localizer = localizer;
    this.#preferences = preferences;
  }

  scheduleFirstVisit() {
    if (this.#preferences.read(PREFERENCE_KEYS.tourSeen)) return;
    addEventListener("load", () => setTimeout(() => this.start(), START_DELAY_MS));
  }

  start() {
    if (this.#progress.isActive() || scrollY > MAX_SCROLL_TO_START) return;
    this.#backdrop = document.createElement("div");
    this.#backdrop.className = "coach-bg";
    this.#backdrop.addEventListener("click", () => this.finish());
    document.body.appendChild(this.#backdrop);
    addEventListener("keydown", this.#onKey);
    this.#progress.start();
    this.render();
  }

  /** Redesenha o passo atual (também chamado quando o idioma muda). */
  render() {
    if (!this.#progress.isActive()) return;
    if (this.#tip) this.#tip.remove();
    this.#clearHighlight();
    const step = TOUR_STEPS[this.#progress.position()];
    const dictionary = this.#localizer.dictionary();
    byId(step.targetId).classList.add("coach");
    this.#tip = this.#buildTip(step, dictionary);
    byId("top").firstElementChild.appendChild(this.#tip);
    this.#tip.querySelector(".coach-next").focus({ preventScroll: true });
  }

  finish() {
    this.#progress.finish();
    if (this.#tip) this.#tip.remove();
    if (this.#backdrop) this.#backdrop.remove();
    this.#tip = this.#backdrop = null;
    this.#clearHighlight();
    removeEventListener("keydown", this.#onKey);
    this.#preferences.write(PREFERENCE_KEYS.tourSeen, "1");
  }

  #buildTip(step, dictionary) {
    const tip = document.createElement("div");
    tip.className = `coach-tip ${step.position}`;
    tip.setAttribute("role", "dialog");
    tip.setAttribute("aria-label", dictionary.tourTitle);
    tip.innerHTML = tourTipHtml({
      dictionary,
      messageKey: step.messageKey,
      position: this.#progress.position(),
      stepCount: this.#progress.stepCount(),
      isLastStep: this.#progress.isLastStep(),
    });
    tip.querySelector(".coach-next").addEventListener("click", event => {
      event.stopPropagation();
      if (this.#progress.advance()) return this.render();
      this.finish();
    });
    const skip = tip.querySelector(".coach-skip");
    if (skip) skip.addEventListener("click", event => { event.stopPropagation(); this.finish(); });
    return tip;
  }

  #clearHighlight() {
    document.querySelectorAll(".coach").forEach(element => element.classList.remove("coach"));
  }
}
