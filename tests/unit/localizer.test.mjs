import { test } from "node:test";
import assert from "node:assert/strict";
import { Localizer } from "../../src/application/localizer.js";

const dictionaries = { pt: { hi: "oi" }, en: { hi: "hi" } };

test("troca de idioma avisa os ouvintes e muda os textos", () => {
  const localizer = new Localizer(dictionaries, "pt");
  const heard = [];
  localizer.onChange(language => heard.push(language));
  localizer.change("en");
  assert.equal(localizer.text("hi"), "hi");
  assert.deepEqual(heard, ["en"]);
});

test("idioma desconhecido cai para português", () => {
  const localizer = new Localizer(dictionaries, "xx");
  assert.equal(localizer.language(), "pt");
  localizer.change("zz");
  assert.equal(localizer.language(), "pt");
});
