import { test } from "node:test";
import assert from "node:assert/strict";
import { introductionText } from "../../src/application/narration.js";

test("a apresentação lida em voz alta junta nome, cargo, bio, cidade e convite", () => {
  const profile = { name: "Pedro Remigio", location: "Maceió / Alagoas" };
  const dictionary = { topSub: "Dev", bioB: "Oi,", bioR: "tudo bem.", loc: "Brasil", listenEnd: "Fale comigo." };
  assert.equal(introductionText(profile, dictionary), "Pedro Remigio. Dev. Oi, tudo bem. Maceió, Alagoas, Brasil. Fale comigo.");
});
