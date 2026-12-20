// Umwelt (02 §4.13): S.env lesen; schreiben nur über das Pack wetter (PS.Env.setWeather). Spur E.
// Offline-Tests:  npm test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

// Spiel mit einem Pack 'wetter' (Probe; gibt es das echte Pack schon, wird es benutzt)
function withWeather() {
  const PS = H.load({ activate: false });
  if (!PS.Packs.def('wetter')) PS.Packs.register({ id: 'wetter', version: 1, coreApi: 1, title: 'Wetter (Probe)' });
  PS.Packs.activate({ strict: true });
  PS.U.seed(1);
  const S = PS.Sim.newState();
  return { PS, S };
}

test('Ohne Wetter-Pack bleibt es klar: Standardwerte, setWeather lehnt ab', () => {
  const g = H.game();
  const { Env } = g.PS;
  assert.deepStrictEqual([Env.weather(g.S), Env.intensity(g.S), Env.temp(g.S)], ['klar', 0, 18]);
  const seen = [];
  g.PS.on('weatherChange', (e) => seen.push(e));
  assert.strictEqual(Env.setWeather(g.S, 'regen', 1), false);
  g.run(1);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(g.S.env)), { weather: 'klar', intensity: 0, temp: 18 });
  assert.deepStrictEqual(seen, []);
});

test('Mit Wetter-Pack: setWeather setzt S.env und sendet weatherChange; Unsinn wird abgelehnt oder begrenzt', () => {
  const { PS, S } = withWeather();
  const { Env } = PS;
  const seen = [];
  PS.on('weatherChange', (e) => seen.push([e.weather, e.prev, e.intensity, e.S === S]));
  assert.ok(Env.setWeather(S, 'regen', 0.7));
  assert.deepStrictEqual([Env.weather(S), Env.intensity(S), Env.temp(S)], ['regen', 0.7, 18]);
  assert.strictEqual(Env.setWeather(S, 'regen', 0.7), false, 'gleich: keine Änderung');
  assert.strictEqual(Env.setWeather(S, 'gewitter', 1), false, 'keine Gewitter');
  assert.ok(Env.setWeather(S, 'schnee', 5, -40));
  assert.deepStrictEqual([Env.intensity(S), Env.temp(S)], [1, -10]);
  assert.ok(Env.setWeather(S, 'klar', 0.9, 22));
  assert.deepStrictEqual([Env.weather(S), Env.intensity(S), Env.temp(S)], ['klar', 0, 22]);
  assert.deepStrictEqual(seen, [['regen', 'klar', 0.7, true], ['schnee', 'regen', 1, true], ['klar', 'schnee', 0, true]]);
  for (const k of Env.KINDS) assert.strictEqual(typeof k, 'string');
});
