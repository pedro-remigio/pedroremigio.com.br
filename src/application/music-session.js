/**
 * Aplicação · Sessão de música (caso de uso "tocar e pausar a trilha sonora")
 *
 * Portas (interfaces) que ela usa, implementadas nos adaptadores:
 *   player    → load({ onReady, onState, onFail }), play(), resume(), pause()
 *   indicator → show(estáTocando)                 (o botão de fone)
 *   notifier  → notify(chaveDaMensagem, detalhe, duraçãoEmMs)
 *   timer     → igual a setTimeout (trocado por um relógio manual nos testes)
 *
 * Regra principal: só o player diz se está tocando. Acender o botão no toque é só
 * resposta visual; se o player não confirmar a tempo, o botão apaga e a pessoa é avisada.
 */

export const FIRST_PLAY_TIMEOUT_MS = 8000;
export const RESUME_TIMEOUT_MS = 2200;

export class MusicSession {
  #player;
  #indicator;
  #notifier;
  #timer;
  #loading = false;
  #ready = false;
  #failed = false;
  #failureAnnounced = false;
  #playing = false;
  #started = false;
  #wantsToPlay = false;

  constructor({ player, indicator, notifier, timer = setTimeout }) {
    this.#player = player;
    this.#indicator = indicator;
    this.#notifier = notifier;
    this.#timer = timer;
  }

  preload() {
    this.#load();
  }

  toggle() {
    if (this.#ready && this.#playing) return this.#pause();
    if (!this.#ready) return this.#requestFirstPlay();
    return this.#resume();
  }

  #pause() {
    this.#player.pause();
    this.#indicator.show(false);
  }

  #requestFirstPlay() {
    if (this.#failed) return this.#warnUnavailable();
    this.#wantsToPlay = true;
    this.#indicator.show(true);
    this.#load();
    this.#timer(() => this.#giveUpIfSilent(() => { this.#wantsToPlay = false; }), FIRST_PLAY_TIMEOUT_MS);
  }

  #resume() {
    this.#start();
    this.#indicator.show(true);
    this.#timer(() => this.#giveUpIfSilent(), RESUME_TIMEOUT_MS);
  }

  #giveUpIfSilent(beforeWarning = () => {}) {
    if (this.#playing || this.#failureAnnounced) return;
    beforeWarning();
    this.#indicator.show(false);
    this.#warnUnavailable();
  }

  #warnUnavailable() {
    this.#notifier.notify("musicTap", "", 4000);
  }

  #start() {
    if (this.#started) return this.#player.resume();
    return this.#player.play();
  }

  #load() {
    if (this.#loading) return;
    this.#loading = true;
    this.#player.load({
      onReady: () => this.#handleReady(),
      onState: playing => this.#handleState(playing),
      onFail: () => this.#handleFailure(),
    });
  }

  /** Falhou carregando: se a pessoa estava esperando a música, avisa agora (não espera o tempo limite). */
  #handleFailure() {
    this.#failed = true;
    if (!this.#wantsToPlay) return;
    this.#wantsToPlay = false;
    this.#failureAnnounced = true;
    this.#indicator.show(false);
    this.#warnUnavailable();
  }

  #handleReady() {
    this.#ready = true;
    if (!this.#wantsToPlay) return;
    this.#wantsToPlay = false;
    this.#start();
  }

  #handleState(playing) {
    if (playing) this.#started = true;
    this.#playing = playing;
    this.#indicator.show(playing);
  }
}
