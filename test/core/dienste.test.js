// Dienste (02 §4.22, Fundament R3): ohne Anbieter neutral, ein Anbieter übernimmt, ein zweiter wird
// abgelehnt, Fehler des Anbieters fallen auf neutral zurück, „Geld aus“ ist neutral.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const quiet = { log() {}, warn() {}, error: console.error };
const pack = (id, more) => Object.assign({ id, version: 1, coreApi: 1 }, more || {});
const draw = function () {};
function spiel(defs, strict) {
  const PS = H.load({ activate: false, console: quiet });
  for (const d of defs || []) PS.Packs.register(d);
  PS.Packs.activate({ strict: !!strict });
  PS.U.seed(1);
  const S = PS.Sim.newState();
  return { PS, S, mama: PS.Sim.findChar(S, 'mama') };
}

test('Ohne Anbieter: alles gratis, keine Gefühle außer der Kern-Stimmung, kein Können', () => {
  const { PS, S, mama } = spiel([pack('laden', {
    types: { 'laden:ball': { w: 6, h: 6, draw, catalog: { price: 6 } }, 'laden:gratis': { w: 6, h: 6, draw, catalog: {} } },
    items: { 'laden:kuchen': { draw, wert: 3 } },
  })], true);
  const W = PS.Wallet;
  assert.strictEqual(W.enabled(S), false);
  assert.strictEqual(W.balance(S), 0);
  assert.strictEqual(W.canPay(S, 1000), true);
  assert.strictEqual(W.pay(S, 1000, { why: 'test' }), true);
  W.earn(S, 5);
  W.wish(S, { type: 'laden:ball' });
  assert.strictEqual(W.price('laden:ball'), 6);
  assert.strictEqual(W.price('laden:gratis'), 0);
  assert.strictEqual(W.price('fridge'), 0, 'Grundhaus-Möbel haben keinen Preis');
  assert.strictEqual(W.price('gibtsnicht'), 0);
  assert.strictEqual(W.value(S, 'laden:kuchen', mama), 3);
  assert.strictEqual(W.value(S, 'gibtsnicht', mama), 0);

  const f = PS.Feelings.current(S, mama);
  assert.strictEqual(f.art, PS.Sim.mood(mama));
  assert.strictEqual(f.icon, null);
  PS.Feelings.cause(S, mama, 'verspielt', { staerke: 2 });

  const heard = [];
  PS.on('practice', (e) => heard.push([e.c.id, e.skill, e.seconds, e.S === S]));
  assert.strictEqual(PS.Skills.level(S, mama, 'sport'), 0);
  assert.strictEqual(PS.Skills.has(S, mama, 'mutig'), false);
  PS.Skills.practice(S, mama, 'sport', 4);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(heard)), [['mama', 'sport', 4, true]]);
  assert.strictEqual(PS.Packs.errors().length, 0);
});

test('Filter itemValue wirkt auf den Wert auch ohne Geld-Pack', () => {
  const { PS, S, mama } = spiel([pack('koennen', {
    items: { 'koennen:bild': { draw, wert: 2 } },
    filters: { itemValue(v, e) { return e.item === 'koennen:bild' ? v * 2 : v; } },
  })], true);
  assert.strictEqual(PS.Wallet.value(S, 'koennen:bild', mama), 4);
});

test('Anbieter übernimmt; „Geld aus“ (enabled false) ist neutral; fehlende Funktionen sind neutral', () => {
  const S0 = { muenzen: 10, an: true };
  const geld = {
    enabled: (S) => S.an,
    balance: (S) => S.muenzen,
    canPay: (S, n) => S.muenzen >= n,
    pay(S, n) { if (S.muenzen < n) return false; S.muenzen -= n; return true; },
    earn(S, n) { S.muenzen += n; },
  };
  const { PS } = spiel([pack('geld', { provides: { wallet: geld } })], true);
  const W = PS.Wallet;
  assert.strictEqual(PS.Packs.provider('wallet').id, 'geld');
  assert.ok(W.enabled(S0));
  assert.strictEqual(W.pay(S0, 4), true);
  assert.strictEqual(W.canPay(S0, 7), false);
  assert.strictEqual(W.pay(S0, 7), false);
  W.earn(S0, 1);
  assert.strictEqual(W.balance(S0), 7);
  W.wish(S0, { item: 'x' });   // fehlt beim Anbieter: neutral
  S0.an = false;
  assert.ok(!W.enabled(S0));
  assert.strictEqual(W.canPay(S0, 100), true);
  assert.strictEqual(W.pay(S0, 100), true);
  W.earn(S0, 50);
  assert.strictEqual(S0.muenzen, 7, 'Geld aus: nichts ab- oder zugebucht');
  assert.strictEqual(W.balance(S0), 0);
});

test('Wallet.sanft: zahlen, wenn es reicht, sonst geschenkt; Geld aus oder Preis 0 gratis; nie negativ', () => {
  const S0 = { muenzen: 5, an: true, why: [] };
  const geld = {
    enabled: (S) => S.an,
    balance: (S) => S.muenzen,
    canPay: (S, n) => S.muenzen >= n,
    pay(S, n, o) { if (S.muenzen < n) return false; S.muenzen -= n; S.why.push(o && o.why); return true; },
  };
  const { PS, S } = spiel([pack('geld', { provides: { wallet: geld } })], true);
  const W = PS.Wallet;
  assert.strictEqual(W.sanft(S0, 3, { why: 'eis' }), 'bezahlt');
  assert.strictEqual(S0.muenzen, 2);
  assert.deepStrictEqual(S0.why, ['eis']);
  assert.strictEqual(W.sanft(S0, 4), 'geschenkt', 'reicht nicht: geschenkt, nichts abgebucht');
  assert.strictEqual(S0.muenzen, 2);
  assert.strictEqual(W.sanft(S0, 0), 'gratis');
  assert.strictEqual(W.sanft(S0, -3), 'gratis');
  assert.strictEqual(W.sanft(S0, NaN), 'gratis');
  assert.strictEqual(W.sanft(S0, 1.6), 'bezahlt', 'gerundet: 2');
  assert.strictEqual(S0.muenzen, 0);
  S0.an = false;
  assert.strictEqual(W.sanft(S0, 3), 'gratis', 'Geld aus');
  // ohne Anbieter: gratis
  const P2 = spiel([], true);
  assert.strictEqual(P2.PS.Wallet.sanft(P2.S, 7), 'gratis');
  assert.ok(S);
});

test('Gefühle und Können mit Anbieter; practice ruft den Anbieter und sendet trotzdem das Ereignis', () => {
  const geuebt = [];
  const { PS, S, mama } = spiel([
    pack('gefuehle', { provides: { feelings: { current: (S, c) => ({ art: 'gefuehle:stolz', icon: 'gefuehle:stern' }) } } }),
    pack('charakter', { provides: { skills: { level: () => 3, has: (S, c, t) => t === 'mutig', practice: (S, c, s, sek) => geuebt.push(sek) } } }),
  ], true);
  let events = 0;
  PS.on('practice', () => events++);
  assert.strictEqual(PS.Feelings.current(S, mama).art, 'gefuehle:stolz');
  assert.strictEqual(PS.Skills.level(S, mama, 'sport'), 3);
  assert.strictEqual(PS.Skills.has(S, mama, 'mutig'), true);
  PS.Skills.practice(S, mama, 'sport', 2);
  assert.deepStrictEqual(geuebt, [2]);
  assert.strictEqual(events, 1);
});

test('Zweiter Anbieter für denselben Dienst wird abgelehnt; unbekannter Dienst auch', () => {
  const { PS } = spiel([
    pack('geld', { provides: { wallet: {} } }),
    pack('reich', { provides: { wallet: {} } }),
    pack('komisch', { provides: { zauber: {} } }),
  ]);
  assert.ok(PS.Packs.has('geld'));
  assert.ok(!PS.Packs.has('reich'));
  assert.match(PS.Packs.list().find((p) => p.id === 'reich').error, /zweiter Anbieter \(schon geld\)/);
  assert.match(PS.Packs.list().find((p) => p.id === 'komisch').error, /Dienste sind wallet, feelings, skills/);
  assert.strictEqual(PS.Packs.provider('wallet').id, 'geld');
});

test('Anbieter wirft: neutraler Wert, Fehler zählt; nach 3 Fehlern Quarantäne, Dienst wieder neutral', () => {
  let calls = 0;
  const { PS, S } = spiel([pack('geld', { provides: { wallet: { balance() { calls++; throw new Error('Sparschwein klemmt'); } } } })]);
  for (let i = 0; i < 5; i++) assert.strictEqual(PS.Wallet.balance(S), 0);
  assert.strictEqual(calls, 3);
  assert.ok(PS.Packs.blocked('geld'));
  assert.strictEqual(PS.Packs.provider('wallet'), null);
  assert.strictEqual(PS.Wallet.enabled(S), false);
  assert.strictEqual(PS.Wallet.pay(S, 3), true);
});
