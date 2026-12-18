/**
 * Domínio · Abas do perfil
 * Regras de navegação: qual aba vem com cada tecla e para que lado a transição anda.
 * Segue o padrão de abas da WAI-ARIA (setas, Home e End).
 */

const ARROW_STEPS = { ArrowRight: 1, ArrowLeft: -1 };

export const tabIndexForKey = (key, currentIndex, tabCount) => {
  if (key === "Home") return 0;
  if (key === "End") return tabCount - 1;
  const step = ARROW_STEPS[key];
  if (step === undefined) return null;
  return (currentIndex + step + tabCount) % tabCount;
};

export const slideDirection = (fromIndex, toIndex) => (toIndex > fromIndex ? 1 : -1);

export const postBelongsToTab = (post, tab) => post.tabs.includes(tab);
