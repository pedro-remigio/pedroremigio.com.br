/**
 * Adaptador · Preferências (porta PreferenceStore: read, write)
 * Usa localStorage, mas nunca quebra a página: em modo privado ou bloqueado, só não lembra.
 */

export const PREFERENCE_KEYS = { language: "pr-lang", theme: "pr-theme", tourSeen: "pr-tour" };

export const createPreferenceStore = getStorage => ({
  read(key) {
    try { return getStorage().getItem(key); } catch (error) { return null; }
  },
  write(key, value) {
    try { getStorage().setItem(key, value); } catch (error) { /* sem armazenamento: segue sem lembrar */ }
  },
});
