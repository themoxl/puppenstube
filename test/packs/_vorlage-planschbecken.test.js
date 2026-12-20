// Test der Vorlage „Planschbecken“ (02 §10). Läuft immer mit, damit die Vorlage gültig bleibt, wenn sich die
// API weiterentwickelt. Ein neues Pack kopiert ihn nach test/packs/<id>.test.js (Pflicht-Tests: 02 §8).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');
const SRC = ['src/packs/_vorlage-planschbecken.js'];
const plain = (x) => JSON.parse(JSON.stringify(x));   // Werte aus dem vm-Kontext des Spiels vergleichbar machen

function spiel(seed) {
  const g = H.game({ packs: [], extra: SRC, seed: seed || 1 });
  const o = g.PS.World.addObject(g.S, { type: 'planschbecken:becken', loc: 'zuhause', level: 0, x: 420 });
  return { g, o };
}

test('Vorlage registriert ohne Fehler (Kern-API 2) und zeichnet ohne Zufall', () => {
  const { g } = spiel();
  assert.ok(g.PS.Packs.has('planschbecken'));
  assert.deepStrictEqual(Array.from(g.PS.Packs.errors(), (e) => e.id + ': ' + e.msg), []);
  assert.strictEqual(g.PS.API, 2);
  for (const night of [false, true]) {
    const r = g.draw('planschbecken:becken', { night });
    assert.ok(r.fillRect > 0 && r.fillRect <= g.PS.LIMITS.rectsPerObject && r.nan === 0 && r.rngCalls === 0);
  }
});

test('Kind planscht: Spaß steigt, Wasser sinkt', () => {
  const { g, o } = spiel();
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  kind.needs.fun = 30;
  assert.ok(g.PS.Sim.Cmd.use(g.S, kind, o));
  g.run(40);
  assert.ok(kind.needs.fun > 30);
  assert.ok(o.state.wasser < 1);
  assert.ok(g.S.ext.planschbecken.platscher >= 1);   // danach darf es autonom weiterplanschen
  g.check();
});

test('Antippen füllt ein leeres Becken', () => {
  const { g, o } = spiel();
  o.state.wasser = 0.1;
  g.PS.Sim.Cmd.tapObj(g.S, o);
  assert.strictEqual(o.state.wasser, 1);
});

test('Erwachsene füllen ein leeres Becken selbst auf', () => {
  const { g, o } = spiel();
  o.state.wasser = 0; g.S.clock = 0.3;
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  for (const n in mama.needs) mama.needs[n] = 90;   // kein Notfall
  assert.strictEqual(g.rank(mama)[0].id, 'planschbecken:auffuellen');
  g.PS.Sim.Autonomy.decide(g.S, mama);
  g.run(30);                                  // ≈ 12 s Weg + 2,5 s Auffüllen
  assert.ok(o.state.wasser > 0.8);            // > 0,8: ein Kind darf danach schon planschen
});

test('Spielstand: hin und zurück, ohne Pack, wieder mit Pack', () => {
  const { g, o } = spiel();
  g.S.ext.planschbecken.platscher = 7; o.state.wasser = 0.5;
  g.roundtrip();
  const ohne = g.reload({ exclude: ['planschbecken'] });
  assert.ok(ohne.S.orphans.objects.some((x) => x.type === 'planschbecken:becken'));
  const wieder = ohne.reload({ extra: SRC });
  assert.strictEqual(wieder.S.ext.planschbecken.platscher, 7);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, o.id).state.wasser, 0.5);
});

test('Unsinnsdaten werden gesäubert', () => {
  const { g } = spiel();
  const def = g.PS.Packs.def('planschbecken');
  assert.deepStrictEqual(plain(def.save.sanitize({ platscher: 'viel' })), { platscher: 0 });
  assert.deepStrictEqual(plain(def.save.sanitize(null)), { platscher: 0 });
  assert.deepStrictEqual(plain(def.save.sanitize({ platscher: 1e9 })), { platscher: 1e6 });
});

test('Im Winter leer (Elterneinstellung), ohne Wetter-Pack immer klar', () => {
  const { g, o } = spiel();
  assert.strictEqual(g.PS.Env.weather(g.S), 'klar');
  assert.strictEqual(g.PS.Settings.get('planschbecken', 'winterLeer'), true);
  g.S.day = 3 * 8 - 1;                        // Tag 23: der nächste Tag ist Wintertag 24
  g.S.clock = 0.995;                          // gleich Mitternacht: dayStart
  g.run(5);
  assert.strictEqual(g.PS.Cal.season(g.S), 'winter');
  assert.strictEqual(o.state.wasser, 0);
});
