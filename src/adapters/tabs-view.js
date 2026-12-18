/**
 * Adaptador · Abas do perfil (Posts, Projetos, Redes, Playlist)
 * Acessível: roving tabindex, setas/Home/End, aria-selected, e a aba vai para a URL (#projetos...).
 */

import { tabIndexForKey, slideDirection } from "../domain/tabs.js";
import { byId, prefersReducedMotion } from "./dom.js";

const SLIDE_OUT_MS = 200;

export class TabsView {
  #buttons = [...document.querySelectorAll("#tabs button")];
  #current = "posts";
  #feedView;

  constructor(feedView) {
    this.#feedView = feedView;
  }

  current() {
    return this.#current;
  }

  restoreFromHash() {
    const fromHash = location.hash.slice(1);
    if (!this.#exists(fromHash)) return;
    this.#current = fromHash;
    this.#markSelected();
  }

  bind() {
    this.#buttons.forEach(button => button.addEventListener("click", () => this.select(button.dataset.tab)));
    byId("tabs").addEventListener("keydown", event => this.#handleKey(event));
    this.#syncAccessibility();
    addEventListener("hashchange", () => this.select(location.hash.slice(1) || "posts", true));
  }

  select(next, fromHash = false) {
    if (!this.#exists(next) || next === this.#current) return;
    const direction = slideDirection(this.#indexOf(this.#current), this.#indexOf(next));
    this.#current = next;
    this.#markSelected();
    this.#scrollActiveTabIntoView();
    if (!fromHash) this.#writeHash();
    this.#animateFeed(direction);
  }

  #handleKey(event) {
    const index = tabIndexForKey(event.key, this.#indexOf(this.#current), this.#buttons.length);
    if (index === null) return;
    event.preventDefault();
    const button = this.#buttons[index];
    this.select(button.dataset.tab);
    button.focus();
  }

  #animateFeed(direction) {
    const feed = byId("feed");
    const offset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--th")) || 58;
    const tabsTop = byId("tabs").getBoundingClientRect().top + scrollY - offset;
    if (prefersReducedMotion()) return this.#feedView.filter(this.#current);
    feed.style.setProperty("--dir", direction);
    feed.classList.remove("enter");
    feed.classList.add("leave");
    setTimeout(() => {
      this.#feedView.filter(this.#current);
      if (scrollY > tabsTop) scrollTo(0, tabsTop);
      feed.classList.remove("leave");
      void feed.offsetWidth; // reinicia a animação de entrada
      feed.classList.add("enter");
    }, SLIDE_OUT_MS);
  }

  #writeHash() {
    const url = this.#current === "posts" ? location.pathname + location.search : `#${this.#current}`;
    try { history.replaceState(null, "", url); } catch (error) { /* visualizadores que bloqueiam history */ }
  }

  #markSelected() {
    this.#buttons.forEach(button => button.setAttribute("aria-selected", button.dataset.tab === this.#current));
    this.#syncAccessibility();
  }

  #syncAccessibility() {
    this.#buttons.forEach(button => {
      const selected = button.dataset.tab === this.#current;
      button.tabIndex = selected ? 0 : -1;
      if (selected) byId("feed").setAttribute("aria-labelledby", button.id);
    });
  }

  #scrollActiveTabIntoView() {
    const button = this.#buttons[this.#indexOf(this.#current)];
    const strip = byId("tabs");
    if (button && button.scrollIntoView && strip.scrollWidth > strip.clientWidth) button.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  #exists(tab) {
    return this.#buttons.some(button => button.dataset.tab === tab);
  }

  #indexOf(tab) {
    return this.#buttons.findIndex(button => button.dataset.tab === tab);
  }
}
