/**
 * Aplicação · Apresentação em voz alta
 * Monta o texto que o leitor de voz fala, no idioma atual.
 */

export const introductionText = (profile, dictionary) => [
  `${profile.name}.`,
  `${dictionary.topSub}.`,
  `${dictionary.bioB} ${dictionary.bioR}`,
  `${profile.location.replace(" / ", ", ")}, ${dictionary.loc}.`,
  dictionary.listenEnd,
].join(" ");
