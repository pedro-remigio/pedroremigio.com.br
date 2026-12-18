/**
 * Domínio · Mini tutorial
 * Máquina de estados do tutorial da primeira visita: inativo → passo 1..N → inativo.
 */

const INACTIVE = -1;

export class TourProgress {
  #step = INACTIVE;
  #stepCount;

  constructor(stepCount) {
    this.#stepCount = stepCount;
  }

  isActive() {
    return this.#step !== INACTIVE;
  }

  position() {
    return this.#step;
  }

  stepCount() {
    return this.#stepCount;
  }

  isLastStep() {
    return this.#step === this.#stepCount - 1;
  }

  start() {
    this.#step = 0;
  }

  advance() {
    if (this.isLastStep()) return false;
    this.#step += 1;
    return true;
  }

  finish() {
    this.#step = INACTIVE;
  }
}
