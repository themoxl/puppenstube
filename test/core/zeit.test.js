// Zeittempo (KW8, 02 §4.13): PS.Time.set/speed/step, Teilschritte, Spielzeit und Echtzeit. Spur E.
// Offline-Tests:  npm test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const close = (a, b) => Math.abs(a - b) < 1e-9;

test('Teilschritte: Tempo 0/1/2/3 → 1/1/2/3 Schritte zu höchstens 0,1 s Spielzeit, Echtzeit geteilt', () => {
  const g = H.game();
  const { Time } = g.PS;
  for (const [speed, dt, n, game, real] of [
    [0, 0.1, 1, 0, 0.1], [1, 0.1, 1, 0.1, 0.1], [2, 0.1, 2, 0.1, 0.05], [3, 0.1, 3, 0.1, 0.1 / 3],
    [3, 0.05, 2, 0.075, 0.025], [1, 0.016, 1, 0.016, 0.016], [3, 0, 1, 0, 0],
  ]) {
    g.S.speed = speed;
    const calls = [];
    Time.step(g.S, dt, (S, gd, rd) => calls.push([gd, rd]));
    assert.strictEqual(calls.length, n, 'Tempo ' + speed + ', dt ' + dt);
    for (const [gd, rd] of calls) assert.ok(close(gd, game) && close(rd, real), 'Tempo ' + speed + ': ' + gd + '/' + rd);
  }
});

test('Tempo 0: clock, Spieltag, Spielzeit und Bedürfnisse stehen; danach läuft alles weiter', () => {
  const g = H.game({ seed: 5 });
  g.run(1);
  const { Time } = g.PS;
  assert.ok(Time.set(g.S, 0));
  const before = { clock: g.S.clock, day: g.S.day, gameTime: g.S.gameTime, needs: JSON.stringify(g.S.chars.map((c) => c.needs)) };
  g.run(60);
  assert.deepStrictEqual({ clock: g.S.clock, day: g.S.day, gameTime: g.S.gameTime, needs: JSON.stringify(g.S.chars.map((c) => c.needs)) }, before);
  assert.ok(Time.set(g.S, 1));
  g.run(10);
  assert.ok(g.S.clock > before.clock && close(g.S.gameTime, before.gameTime + 10));
  g.check();
});

test('Tempo 3: Uhr und Spielzeit dreimal so schnell; 480 s → 3 Spieltage, je einmal dayStart', () => {
  const g = H.game({ seed: 6 });
  g.PS.Time.set(g.S, 3);
  const days = [];
  g.PS.on('dayStart', (e) => days.push(e.day));
  const c0 = g.S.clock;
  g.run(10);
  assert.ok(Math.abs(g.S.gameTime - 30) < 1e-6, 'gameTime ' + g.S.gameTime);
  assert.ok(Math.abs(g.S.clock - (c0 + 30 / 480)) < 1e-6);
  g.run(480 - 10);
  assert.deepStrictEqual(days, [1, 2, 3]);
  g.check();
});

test('Time.set: nur ganze Zahlen 0..3, sendet speedChanged mit prev; gleicher Wert ändert nichts', () => {
  const g = H.game();
  const { Time } = g.PS;
  const seen = [];
  g.PS.on('speedChanged', (e) => seen.push([e.speed, e.prev]));
  assert.strictEqual(Time.speed(g.S), 1, 'ohne S.speed: normal');
  assert.strictEqual(Time.set(g.S, 1), false);
  for (const bad of [4, -1, 1.5, '3', null, NaN]) assert.strictEqual(Time.set(g.S, bad), false, String(bad));
  assert.deepStrictEqual(seen, []);
  assert.ok(Time.set(g.S, 3));
  assert.ok(Time.set(g.S, 0));
  assert.ok(Time.set(g.S, 1));
  assert.deepStrictEqual(seen, [[3, 1], [0, 3], [1, 0]]);
  assert.strictEqual(Time.speed({ speed: 9 }), 1, 'Unsinn gilt als normal');
});

test('Spielzeit: gameTime zählt nur Spielzeit; Tempo und Seed bleiben deterministisch', () => {
  const a = H.game({ seed: 8 }), b = H.game({ seed: 8 });
  for (const g of [a, b]) {
    g.run(5);
    g.PS.Time.set(g.S, 3);
    g.run(5);
    g.PS.Time.set(g.S, 0);
    g.run(5);
    g.PS.Time.set(g.S, 2);
    g.run(5);
  }
  assert.ok(Math.abs(a.S.gameTime - (5 + 15 + 0 + 10)) < 1e-6, String(a.S.gameTime));
  assert.strictEqual(a.dump(), b.dump());
  a.check();
});
