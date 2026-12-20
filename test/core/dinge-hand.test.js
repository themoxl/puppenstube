// Hand-Dinge kleben nicht (Lücke dinge-2, 25-dinge.js): Dinge mit Wirkung ohne objType werden nach einer Weile
// einmal benutzt und danach funkelnd weggeräumt; give/Geschenke ersetzen sie. Dinge ohne Wirkung (Fahrkarte) bleiben.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

function spiel() {
  const PS = H.load({ activate: false });
  PS.Packs.register({
    id: 'probe', version: 1, coreApi: 1,
    items: {
      'probe:windrad': { draw() {}, use: { ads: { fun: 10 }, dur: 3 } },
      'probe:apfel': { draw() {}, use: { ads: { hunger: 8 }, dur: 2, consume: true } },
      'probe:karte': { draw() {}, use: { dur: 2 } },
    },
  });
  PS.Packs.activate({ strict: true });
  PS.U.seed(1);
  const S = PS.Sim.newState();
  PS.state = S;
  const ev = { itemUsed: [], itemTaken: [] };
  PS.on('itemUsed', (e) => ev.itemUsed.push([e.c.id, e.item]));
  PS.on('itemTaken', (e) => ev.itemTaken.push([e.from.id, e.item]));
  const g = {
    PS, S, ev,
    c: (id) => PS.Sim.findChar(S, id),
    run(sec) { for (let i = 0, n = Math.round(sec / 0.1); i < n; i++) PS.Sim.update(S, 0.1); return g; },
    bis(sec, f) { for (let t = 0; t < sec; t += 1) { if (f()) return t; g.run(1); } return f() ? sec : -1; },
  };
  return g;
}

test('dinge-2: ein Spielzeug ohne objType wird einmal benutzt und danach funkelnd weggeräumt', () => {
  const g = spiel();
  const { PS, S } = g, mama = g.c('mama');
  assert.ok(PS.Sim.give(S, mama, 'probe:windrad'));
  g.run(60);
  assert.strictEqual(mama.item, 'probe:windrad', 'erst einmal hält sie es');
  assert.ok(g.bis(700, () => mama.item == null) >= 0, 'nicht mehr tagelang in der Hand');
  assert.deepStrictEqual(g.ev.itemUsed.filter((e) => e[1] === 'probe:windrad').length, 1, 'vorher einmal gespielt');
  assert.ok(g.ev.itemTaken.some((e) => e[0] === 'mama' && e[1] === 'probe:windrad'));
  assert.ok(PS.Sim.give(S, mama, 'probe:karte'), 'jetzt kann sie wieder etwas bekommen');
});

test('dinge-2: Essen ohne objType wird aufgegessen; Dinge ohne Wirkung (Fahrkarte) bleiben in der Hand', () => {
  const g = spiel();
  const { PS, S } = g, papa = g.c('papa'), mama = g.c('mama');
  assert.ok(PS.Sim.give(S, papa, 'probe:apfel'));
  assert.ok(PS.Sim.give(S, mama, 'probe:karte'));
  assert.ok(g.bis(700, () => papa.item == null) >= 0);
  assert.ok(g.ev.itemUsed.some((e) => e[0] === 'papa' && e[1] === 'probe:apfel'), 'aufgegessen');
  assert.strictEqual(mama.item, 'probe:karte', 'die Fahrkarte braucht ihr Pack noch');
});

test('dinge-2: Hand voll mit Wirkung-Ding → give räumt es weg und gibt das neue; ohne Wirkung lehnt give ab', () => {
  const g = spiel();
  const { PS, S } = g, mama = g.c('mama'), papa = g.c('papa');
  assert.ok(PS.Sim.give(S, mama, 'probe:windrad'));
  assert.ok(PS.Sim._internal.canReceive(S, mama, 'probe:apfel'), 'Geschenk möglich');
  const p0 = S.particles.length;
  assert.ok(PS.Sim.give(S, mama, 'probe:apfel'));
  assert.strictEqual(mama.item, 'probe:apfel');
  assert.deepStrictEqual(g.ev.itemTaken, [['mama', 'probe:windrad']]);
  assert.ok(S.particles.length > p0, 'es funkelt');
  assert.ok(PS.Sim.give(S, papa, 'probe:karte'));
  assert.strictEqual(PS.Sim._internal.canReceive(S, papa, 'probe:apfel'), false);
  assert.strictEqual(PS.Sim.give(S, papa, 'probe:apfel'), false);
  assert.strictEqual(papa.item, 'probe:karte');
});

test('dinge-2: eine Große schenkt ein Spielzeug (Mitbringsel) nach dem Spielen dem Kind daneben', () => {
  const g = spiel();
  const { PS, S } = g, mama = g.c('mama'), kind = g.c('kind');
  const gaben = [];
  PS.on('itemGiven', (e) => gaben.push([e.to.id, e.item, e.by && e.by.id]));
  assert.ok(PS.Sim.give(S, mama, 'probe:windrad'));
  const t = g.bis(700, () => {
    PS.Sim.cancel(S, kind);                 // das Kind steht neben Mama und wartet
    kind.cmdT = 0;
    kind.loc = mama.loc;
    kind.level = mama.level;
    kind.x = mama.x + 10;
    return mama.item == null;
  });
  assert.ok(t >= 0);
  assert.strictEqual(kind.item, 'probe:windrad');
  assert.deepStrictEqual(gaben.slice(-1), [['kind', 'probe:windrad', 'mama']]);
});
