/**
 * Adaptador · Player do Spotify (implementa a porta MusicPlayer da MusicSession)
 *
 * Usa a iFrame API oficial. Se ela não carregar em 8 s (ou der erro), cai para o
 * player embutido simples, que toca mas não aceita comandos do botão de fone.
 * Decisões registradas em docs/ARCHITECTURE.md (ADR-004 e ADR-005).
 */

import { escapeHtml } from "../domain/text.js";

const IFRAME_API_URL = "https://open.spotify.com/embed/iframe-api/v1";
const API_TIMEOUT_MS = 8000;

export class SpotifyPlayer {
  #playlist;
  #findSlot;
  #telemetry;
  #controller = null;
  #fellBack = false;

  constructor({ playlist, findSlot, telemetry }) {
    this.#playlist = playlist;
    this.#findSlot = findSlot;
    this.#telemetry = telemetry;
  }

  load({ onReady, onState, onFail }) {
    const slot = this.#findSlot();
    if (!slot || !this.#playlist.id) return this.#fallBack(onFail);
    const frameHost = slot.parentElement;
    const endSpan = this.#telemetry.span("music:api-ready");
    window.onSpotifyIframeApiReady = api => {
      if (this.#fellBack) return;
      api.createController(slot, { uri: `spotify:playlist:${this.#playlist.id}`, width: "100%", height: 352 }, controller => {
        this.#controller = controller;
        endSpan();
        // O Spotify cria o player com loading="lazy": longe da tela ele não carrega e o play fica esperando.
        const frame = frameHost.querySelector("iframe");
        if (frame) frame.loading = "eager";
        controller.addListener("playback_update", event => onState(Boolean(event && event.data && !event.data.isPaused)));
        onReady();
      });
    };
    const script = document.createElement("script");
    script.src = IFRAME_API_URL;
    script.async = true;
    script.onerror = () => this.#fallBack(onFail);
    document.body.appendChild(script);
    setTimeout(() => { if (!this.#controller) this.#fallBack(onFail); }, API_TIMEOUT_MS);
  }

  play() { this.#controller.play(); }

  resume() { this.#controller.resume(); }

  pause() { this.#controller.pause(); }

  #fallBack(onFail) {
    if (this.#controller || this.#fellBack) return;
    this.#fellBack = true;
    this.#telemetry.log("warn", "music:fallback-embed");
    onFail();
    const slot = this.#findSlot();
    if (slot) slot.outerHTML = `<iframe src="${escapeHtml(this.#playlist.embedUrl)}" title="Spotify" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>`;
  }
}
