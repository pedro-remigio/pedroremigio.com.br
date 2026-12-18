import { test } from "node:test";
import assert from "node:assert/strict";
import { escapeHtml } from "../../src/domain/text.js";
import { PhoneNumber } from "../../src/domain/phone.js";
import { initialLanguage, resolveLanguage } from "../../src/domain/language.js";
import { tabIndexForKey, slideDirection, postBelongsToTab } from "../../src/domain/tabs.js";
import { TourProgress } from "../../src/domain/tour.js";

test("escapeHtml neutraliza os cinco caracteres perigosos", () => {
  assert.equal(escapeHtml(`<img src=x onerror="a('b')">&`), "&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;");
  assert.equal(escapeHtml(42), "42");
});

test("telefone: dígitos, formato brasileiro e link do WhatsApp", () => {
  const phone = new PhoneNumber("+5582996558114");
  assert.equal(phone.digits(), "5582996558114");
  assert.equal(phone.display(), "+55 (82) 99655-8114");
  assert.equal(phone.whatsappUrl(), "https://wa.me/5582996558114");
  assert.equal(phone.whatsappUrl("Oi & tchau"), "https://wa.me/5582996558114?text=Oi%20%26%20tchau");
});

test("telefone fora do padrão E.164 é recusado", () => {
  assert.throws(() => new PhoneNumber("82 99655-8114"), TypeError);
});

test("idioma: salvo > navegador > português", () => {
  const dictionaries = { pt: {}, es: {}, en: {} };
  assert.equal(initialLanguage({ stored: "es", browserLanguage: "en-US", dictionaries }), "es");
  assert.equal(initialLanguage({ stored: null, browserLanguage: "en-US", dictionaries }), "en");
  assert.equal(initialLanguage({ stored: null, browserLanguage: "fr-FR", dictionaries }), "pt");
  assert.equal(initialLanguage({ stored: "<script>", browserLanguage: "en", dictionaries }), "pt");
  assert.equal(resolveLanguage(undefined, dictionaries), "pt");
});

test("abas: setas dão a volta, Home e End vão às pontas, outras teclas ignoram", () => {
  assert.equal(tabIndexForKey("ArrowRight", 3, 4), 0);
  assert.equal(tabIndexForKey("ArrowLeft", 0, 4), 3);
  assert.equal(tabIndexForKey("Home", 2, 4), 0);
  assert.equal(tabIndexForKey("End", 0, 4), 3);
  assert.equal(tabIndexForKey("Enter", 1, 4), null);
  assert.equal(slideDirection(0, 2), 1);
  assert.equal(slideDirection(2, 0), -1);
  assert.equal(postBelongsToTab({ tabs: ["posts", "social"] }, "social"), true);
  assert.equal(postBelongsToTab({ tabs: ["posts"] }, "social"), false);
});

test("tutorial: começa no passo 1, avança até o fim e termina", () => {
  const tour = new TourProgress(3);
  assert.equal(tour.isActive(), false);
  tour.start();
  assert.equal(tour.position(), 0);
  assert.equal(tour.advance(), true);
  assert.equal(tour.advance(), true);
  assert.equal(tour.isLastStep(), true);
  assert.equal(tour.advance(), false, "no último passo, avançar não anda");
  tour.finish();
  assert.equal(tour.isActive(), false);
});
