import { test } from "node:test";
import assert from "node:assert/strict";
import { MusicSession } from "../../src/application/music-session.js";

/** Player falso (porta MusicPlayer): registra chamadas e deixa o teste disparar eventos. */
const fakePlayer = () => {
  const player = { calls: [], loads: 0, callbacks: null };
  player.load = callbacks => { player.loads += 1; player.callbacks = callbacks; };
  for (const name of ["play", "resume", "pause"]) player[name] = () => player.calls.push(name);
  return player;
};
const fakeIndicator = () => ({ states: [], show(on) { this.states.push(on); } });
const fakeNotifier = () => ({ messages: [], notify(key) { this.messages.push(key); } });
const manualTimer = () => {
  const queue = [];
  const timer = (fn, ms) => queue.push({ fn, ms });
  timer.runAll = () => queue.splice(0).forEach(({ fn }) => fn());
  return timer;
};
const setup = () => {
  const player = fakePlayer(), indicator = fakeIndicator(), notifier = fakeNotifier(), timer = manualTimer();
  const session = new MusicSession({ player, indicator, notifier, timer });
  return { session, player, indicator, notifier, timer };
};

test("primeiro toque carrega o player e só toca quando ele fica pronto", () => {
  const { session, player, indicator } = setup();
  session.toggle();
  assert.equal(player.loads, 1);
  assert.deepEqual(player.calls, []);
  assert.deepEqual(indicator.states, [true]);
  player.callbacks.onReady();
  assert.deepEqual(player.calls, ["play"]);
});

test("o botão só fica aceso de verdade quando o player confirma que tocou", () => {
  const { session, player, indicator, notifier, timer } = setup();
  session.toggle();
  player.callbacks.onReady();
  timer.runAll();
  assert.deepEqual(indicator.states, [true, false], "sem confirmação, o botão apaga");
  assert.deepEqual(notifier.messages, ["musicTap"]);
});

test("com confirmação do player, não há aviso de falha", () => {
  const { session, player, notifier, timer } = setup();
  session.toggle();
  player.callbacks.onReady();
  player.callbacks.onState(true);
  timer.runAll();
  assert.deepEqual(notifier.messages, []);
});

test("tocar de novo enquanto toca pausa", () => {
  const { session, player, indicator } = setup();
  session.toggle();
  player.callbacks.onReady();
  player.callbacks.onState(true);
  session.toggle();
  assert.deepEqual(player.calls, ["play", "pause"]);
  assert.equal(indicator.states.at(-1), false);
});

test("depois da primeira vez, retoma em vez de recomeçar a playlist", () => {
  const { session, player } = setup();
  session.toggle();
  player.callbacks.onReady();
  player.callbacks.onState(true);
  session.toggle();
  player.callbacks.onState(false);
  session.toggle();
  assert.deepEqual(player.calls, ["play", "pause", "resume"]);
});

test("se o player falhou, o toque só mostra o aviso", () => {
  const { session, player, notifier } = setup();
  session.preload();
  player.callbacks.onFail();
  session.toggle();
  assert.equal(player.loads, 1);
  assert.deepEqual(notifier.messages, ["musicTap"]);
});

test("pré-carregar duas vezes não carrega o player duas vezes", () => {
  const { session, player } = setup();
  session.preload();
  session.preload();
  session.toggle();
  assert.equal(player.loads, 1);
});

test("se o player falha depois do toque, o aviso vem na hora, sem esperar o tempo limite", () => {
  const { session, player, indicator, notifier } = setup();
  session.toggle();
  player.callbacks.onFail();
  assert.deepEqual(indicator.states, [true, false]);
  assert.deepEqual(notifier.messages, ["musicTap"]);
});

test("falha avisada na hora não é avisada de novo quando o tempo limite chega", () => {
  const { session, player, notifier, timer } = setup();
  session.toggle();
  player.callbacks.onFail();
  timer.runAll();
  assert.deepEqual(notifier.messages, ["musicTap"]);
});
