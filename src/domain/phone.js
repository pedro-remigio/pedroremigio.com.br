/**
 * Domínio · Telefone (objeto de valor)
 * Guarda o número em E.164 e sabe se mostrar e virar link do WhatsApp.
 */

const E164 = /^\+\d{10,15}$/;
const BRAZIL_MOBILE = /^\+55(\d{2})(\d{5})(\d{4})$/;

export class PhoneNumber {
  #e164;

  constructor(e164) {
    if (!E164.test(e164)) throw new TypeError(`Telefone fora do padrão E.164: ${e164}`);
    this.#e164 = e164;
  }

  digits() {
    return this.#e164.replace(/\D/g, "");
  }

  display() {
    return this.#e164.replace(BRAZIL_MOBILE, "+55 ($1) $2-$3");
  }

  whatsappUrl(message) {
    const base = `https://wa.me/${this.digits()}`;
    if (!message) return base;
    return `${base}?text=${encodeURIComponent(message)}`;
  }
}
