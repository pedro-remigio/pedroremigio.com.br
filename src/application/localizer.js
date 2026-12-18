/**
 * Aplicação · Localizador (idioma atual + dicionários)
 * Guarda o idioma em uso e avisa quem precisa redesenhar quando ele muda.
 */

import { resolveLanguage } from "../domain/language.js";

export class Localizer {
  #dictionaries;
  #language;
  #listeners = [];

  constructor(dictionaries, language) {
    this.#dictionaries = dictionaries;
    this.#language = resolveLanguage(language, dictionaries);
  }

  language() {
    return this.#language;
  }

  dictionary() {
    return this.#dictionaries[this.#language];
  }

  text(key) {
    return this.dictionary()[key];
  }

  isCurrent(language) {
    return language === this.#language;
  }

  onChange(listener) {
    this.#listeners.push(listener);
  }

  change(language) {
    this.#language = resolveLanguage(language, this.#dictionaries);
    this.#listeners.forEach(listener => listener(this.#language));
  }
}
