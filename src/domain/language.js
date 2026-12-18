/**
 * Domínio · Idioma
 * Decide o idioma da página: o salvo pela pessoa, senão o do navegador, senão português.
 */

export const DEFAULT_LANGUAGE = "pt";

export const resolveLanguage = (candidate, dictionaries) => (dictionaries[candidate] ? candidate : DEFAULT_LANGUAGE);

export const initialLanguage = ({ stored, browserLanguage, dictionaries }) => {
  const browser = String(browserLanguage || DEFAULT_LANGUAGE).slice(0, 2).toLowerCase();
  return resolveLanguage(stored || browser, dictionaries);
};
