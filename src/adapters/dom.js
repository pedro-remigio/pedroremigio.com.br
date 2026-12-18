/**
 * Adaptador · Utilidades de DOM compartilhadas pelas telas
 */

export const byId = id => document.getElementById(id);

export const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const setIcon = (element, name) => element.querySelector("use").setAttribute("href", `#i-${name}`);
