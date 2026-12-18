import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { validate } from "./json-schema.mjs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const json = path => JSON.parse(read(path));
const schema = json("../../contracts/content.schema.json");
const profile = json("../../src/content/profile.json");
const languages = ["pt", "es", "en"];
const dictionaries = Object.fromEntries(languages.map(lang => [lang, json(`../../src/content/${lang}.json`)]));

test("profile.json cumpre o contrato", () => {
  assert.deepEqual(validate(schema, profile), []);
});

test("o validador recusa conteúdo fora do contrato", () => {
  const broken = { ...profile, phone: "82 9999", site: "http://inseguro.com", extra: 1 };
  const errors = validate(schema, broken);
  assert.ok(errors.some(error => error.includes("$.phone")));
  assert.ok(errors.some(error => error.includes("$.site")));
  assert.ok(errors.some(error => error.includes('"extra"')));
});

test("os três idiomas têm exatamente as mesmas chaves, todas preenchidas", () => {
  const reference = Object.keys(dictionaries.pt).sort();
  for (const lang of languages) {
    assert.deepEqual(Object.keys(dictionaries[lang]).sort(), reference, `${lang}.json tem chaves diferentes de pt.json`);
    for (const [key, text] of Object.entries(dictionaries[lang])) {
      const empty = Array.isArray(text) ? text.length === 0 : !String(text).trim();
      assert.ok(!empty, `${lang}.${key} está vazio`);
    }
  }
});

test("toda chave de tradução é usada em algum lugar (sem texto morto)", () => {
  const sources = [read("../../src/index.html"), read("../../src/content/profile.json")];
  for (const folder of ["../../src/adapters/", "../../src/application/", "../../src/"]) {
    for (const file of readdirSync(new URL(folder, import.meta.url))) if (file.endsWith(".js")) sources.push(read(folder + file));
  }
  const corpus = sources.join("\n");
  const unused = Object.keys(dictionaries.pt).filter(key => !new RegExp(`["'.\\s]${key}["'\\s,;:)}\\]]`).test(corpus));
  assert.deepEqual(unused, []);
});

test("todo post de projeto aponta para um projeto que existe", () => {
  const ids = profile.projects.map(project => project.id);
  for (const post of profile.feed.filter(item => item.kind === "project")) assert.ok(ids.includes(post.project), post.project);
});

test("todo ícone usado no conteúdo existe no sprite", () => {
  const sprite = read("../../src/icons.svg");
  const icons = [...profile.social.map(network => network.icon), ...profile.projects.flatMap(project => project.icons)];
  for (const name of icons) assert.ok(sprite.includes(`id="i-${name}"`), `ícone i-${name} não existe em src/icons.svg`);
});
