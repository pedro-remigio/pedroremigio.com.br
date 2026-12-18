/**
 * Adaptador · Feed de posts
 * Desenha os posts do idioma atual e mostra só os da aba escolhida.
 * Posts "keepAlive" (o da playlist) nunca são redesenhados: só trocam os textos,
 * para o player do Spotify não reiniciar quando o idioma muda.
 */

import { postBelongsToTab } from "../domain/tabs.js";
import { postArticleHtml, postInnerHtml } from "./feed-templates.js";
import { byId } from "./dom.js";

export class FeedView {
  #profile;
  #phone;
  #localizer;
  #onFirstRender;

  constructor({ profile, phone, localizer, onFirstRender }) {
    this.#profile = profile;
    this.#phone = phone;
    this.#localizer = localizer;
    this.#onFirstRender = onFirstRender;
  }

  render(tab) {
    const feed = byId("feed");
    if (!feed.children.length) return this.#renderFirstTime(feed, tab);
    feed.querySelectorAll(".post").forEach(article => this.#refresh(article));
  }

  filter(tab) {
    byId("feed").querySelectorAll(".post").forEach(article => {
      article.hidden = !postBelongsToTab(this.#postAt(article), tab);
    });
  }

  #renderFirstTime(feed, tab) {
    feed.innerHTML = this.#profile.feed
      .map((post, index) => postArticleHtml(this.#context(post), index, postBelongsToTab(post, tab)))
      .join("");
    setTimeout(this.#onFirstRender, 0);
  }

  #refresh(article) {
    const post = this.#postAt(article);
    if (!post.keepAlive) {
      article.innerHTML = postInnerHtml(this.#context(post));
      return;
    }
    const dictionary = this.#localizer.dictionary();
    article.querySelectorAll("[data-k]").forEach(element => { element.textContent = dictionary[element.dataset.k]; });
    article.querySelectorAll("[data-ka]").forEach(element => element.setAttribute("aria-label", dictionary[element.dataset.ka]));
  }

  #postAt(article) {
    return this.#profile.feed[Number(article.dataset.i)];
  }

  #context(post) {
    return { post, profile: this.#profile, phone: this.#phone, dictionary: this.#localizer.dictionary() };
  }
}
