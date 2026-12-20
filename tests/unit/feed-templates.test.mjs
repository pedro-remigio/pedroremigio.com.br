import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { postInnerHtml, trendsHtml, tourTipHtml } from "../../src/adapters/feed-templates.js";
import { PhoneNumber } from "../../src/domain/phone.js";

const load = path => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const profile = load("../../src/content/profile.json");
const dictionary = load("../../src/content/pt.json");
const phone = new PhoneNumber(profile.phone);

test("todo tipo de post do feed tem template e gera HTML", () => {
  for (const post of profile.feed) {
    const html = postInnerHtml({ post, profile, phone, dictionary });
    assert.match(html, /^<(div class="pin"|img class="pa")/, post.kind);
  }
});

test("injeção: texto malicioso no conteúdo sai escapado, nunca como tag", () => {
  const hostile = '<img src=x onerror="alert(1)">';
  const evilDictionary = { ...dictionary, p1T: hostile, pSoc: hostile };
  const evilProfile = { ...profile, social: [{ ...profile.social[0], title: hostile, url: 'javascript:"x"' }] };
  for (const kind of ["contact", "social"]) {
    const post = profile.feed.find(candidate => candidate.kind === kind);
    const html = postInnerHtml({ post, profile: evilProfile, phone, dictionary: evilDictionary });
    assert.ok(!html.includes("<img src=x"), `${kind} deixou passar a tag`);
    assert.ok(html.includes("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;"), kind);
  }
});

test("links externos abrem em nova aba com rel=noopener", () => {
  const html = profile.feed.map(post => postInnerHtml({ post, profile, phone, dictionary })).join("");
  const blankTargets = html.match(/<a [^>]*target="_blank"[^>]*>/g);
  assert.ok(blankTargets.length >= 6);
  for (const tag of blankTargets) assert.match(tag, /rel="noopener"/);
});

test("em alta mostra as 5 primeiras tecnologias como hashtag", () => {
  const html = trendsHtml(["Node.js", "C#", "Go", "Rust", "Zig", "Lua"], dictionary);
  assert.equal((html.match(/class="tr"/g) || []).length, 5);
  assert.ok(html.includes("#Nodejs</strong>"), "pontos saem da hashtag");
  assert.ok(html.includes("#C</strong>"), "símbolos saem da hashtag");
  assert.ok(!html.includes("Lua"), "só as 5 primeiras");
});

test("dica do tutorial: último passo não tem 'Pular' e mostra 'Entendi'", () => {
  const last = tourTipHtml({ dictionary, messageKey: "tour3", position: 2, stepCount: 3, isLastStep: true });
  assert.ok(!last.includes("coach-skip"));
  assert.ok(last.includes(dictionary.tourDone));
  const first = tourTipHtml({ dictionary, messageKey: "tour1", position: 0, stepCount: 3, isLastStep: false });
  assert.ok(first.includes("coach-skip") && first.includes("1 de 3"));
});

test("credenciamento abre a demo ao vivo, não o WhatsApp", () => {
  const post = profile.feed.find(item => item.project === "credenciamento");
  const html = postInnerHtml({ post, profile, phone, dictionary });
  assert.match(html, /href="https:\/\/credenciamento\.pedroremigio\.com\.br\/"/);
  assert.ok(!html.includes("wa.me"), "o card não deve mais abrir o WhatsApp");
});

test("Remigio Eventos abre o site de eventos no ar", () => {
  const post = profile.feed.find(item => item.project === "eventos");
  assert.ok(post, "falta o post do projeto eventos no feed");
  const html = postInnerHtml({ post, profile, phone, dictionary });
  assert.match(html, /href="https:\/\/eventos\.pedroremigio\.com\.br\/"/);
});
