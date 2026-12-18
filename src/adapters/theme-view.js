/**
 * Adaptador · Tema claro/escuro
 * O tema salvo já é aplicado no <head> antes da pintura (sem piscar). Aqui só a troca,
 * com a transição em círculo a partir do botão quando o navegador suporta.
 */

import { byId, prefersReducedMotion } from "./dom.js";
import { PREFERENCE_KEYS } from "./preference-store.js";

const THEME_COLORS = { light: "#ffffff", dark: "#0a0a0a" };

const syncThemeColor = () => {
  const theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
  document.querySelector('meta[name="theme-color"]').setAttribute("content", THEME_COLORS[theme]);
};

const circularReveal = (button, change) => {
  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(change).ready.then(() => document.documentElement.animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
    { duration: 650, easing: "cubic-bezier(.7,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
  )).catch(() => {});
};

export const bindThemeToggle = preferences => {
  syncThemeColor();
  const button = byId("theme");
  button.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    const change = () => {
      document.documentElement.dataset.theme = next;
      preferences.write(PREFERENCE_KEYS.theme, next);
      syncThemeColor();
    };
    if (!document.startViewTransition || prefersReducedMotion()) return change();
    circularReveal(button, change);
  });
};
