/**
 * Raiz de composição (Composition Root)
 *
 * Único lugar que conhece todas as peças: cria os adaptadores, injeta nas regras
 * de aplicação e liga os eventos da página. CONTENT e FLAGS são injetados pelo
 * build (build.py) a partir de src/content/*.json e config/flags.json.
 *
 * Camadas (ver docs/ARCHITECTURE.md):
 *   domain/       regras puras, sem navegador
 *   application/  casos de uso que falam com portas (interfaces)
 *   adapters/     DOM, Spotify, voz, armazenamento, telemetria
 */

/* global CONTENT, FLAGS */

import { PhoneNumber } from "./domain/phone.js";
import { initialLanguage } from "./domain/language.js";
import { Localizer } from "./application/localizer.js";
import { MusicSession } from "./application/music-session.js";
import { createPreferenceStore, PREFERENCE_KEYS } from "./adapters/preference-store.js";
import { createTelemetry } from "./adapters/telemetry.js";
import { createToast } from "./adapters/toast-view.js";
import { FeedView } from "./adapters/feed-view.js";
import { trendsHtml } from "./adapters/feed-templates.js";
import { applyStaticTexts, bindLanguageButtons } from "./adapters/language-view.js";
import { TabsView } from "./adapters/tabs-view.js";
import { bindThemeToggle } from "./adapters/theme-view.js";
import { SpotifyPlayer } from "./adapters/spotify-player.js";
import { createMusicIndicator } from "./adapters/music-button-view.js";
import { createSpeechNarrator } from "./adapters/speech-narrator.js";
import { NarrationView } from "./adapters/narration-view.js";
import { TourView } from "./adapters/tour-view.js";
import { bindQrDialog } from "./adapters/qr-dialog-view.js";
import { byId } from "./adapters/dom.js";
import {
  dismissCurtain, loadCustomCover, trackHeaderHeight, trackScroll,
  createSharer, bindContactLinks, bindFeedActions,
} from "./adapters/page-chrome-view.js";

const profile = CONTENT.profile;
const phone = new PhoneNumber(profile.phone);
const preferences = createPreferenceStore(() => localStorage);
const localizer = new Localizer(CONTENT.dictionaries, initialLanguage({
  stored: preferences.read(PREFERENCE_KEYS.language),
  browserLanguage: navigator.language,
  dictionaries: CONTENT.dictionaries,
}));

const telemetry = createTelemetry({
  debug: FLAGS.debugLog || new URLSearchParams(location.search).has("debug"),
  reportErrors: FLAGS.telemetry,
  endpoint: "/api/report",
  language: () => localizer.language(),
});
telemetry.watchErrors();
const endBoot = telemetry.span("app:boot");

const toast = createToast(localizer);

/* ---------- Música: sessão (aplicação) + Spotify (adaptador) ---------- */
const music = new MusicSession({
  player: new SpotifyPlayer({ playlist: profile.playlist, findSlot: () => byId("spembed"), telemetry }),
  indicator: createMusicIndicator(localizer),
  notifier: toast,
});
const preloadMusicNearScreen = () => {
  const frame = byId("spframe");
  if (!("IntersectionObserver" in window) || !frame) return music.preload();
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    music.preload();
  }, { rootMargin: "300px" });
  observer.observe(frame);
};

/* ---------- Telas ---------- */
const feed = new FeedView({ profile, phone, localizer, onFirstRender: () => { if (FLAGS.music) preloadMusicNearScreen(); } });
const tabs = new TabsView(feed);
const narration = new NarrationView({ narrator: createSpeechNarrator(), localizer, profile });
const tour = new TourView({ localizer, preferences });

if (FLAGS.curtain) dismissCurtain();
loadCustomCover(profile.cover);
byId("nStack").textContent = profile.stack.length;

localizer.onChange(language => {
  narration.resetIfSpeaking();
  applyStaticTexts(localizer);
  feed.render(tabs.current());
  byId("trends").innerHTML = trendsHtml(profile.stack, localizer.dictionary());
  tour.render();
  preferences.write(PREFERENCE_KEYS.language, language);
  telemetry.count(`language:${language}`);
});
bindLanguageButtons(localizer);

tabs.bind();
tabs.restoreFromHash();
localizer.change(localizer.language());
byId("yr").textContent = new Date().getFullYear();

bindThemeToggle(preferences);
trackHeaderHeight();
trackScroll();

const share = createSharer({ profile, localizer, toast });
byId("share").addEventListener("click", share);
bindFeedActions({ phone, profile, localizer, toast, share });
bindContactLinks({ phone, localizer, toast });

if (FLAGS.music) byId("mus").addEventListener("click", () => music.toggle());
else byId("mus").hidden = true;

if (FLAGS.narration) narration.bind();
if (FLAGS.tour) tour.scheduleFirstVisit();
bindQrDialog();
endBoot();
