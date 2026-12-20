// Partikel (02 §4.17, §4.12): Grenzen je puff und gesamt, Orte, Zeichnen je Ort, Pack-Partikel aus der Registry,
// Aufräumen ohne neue Liste, Sparmodus. Spur C.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

function spiel(defs) {
  const PS = H.load({ activate: false });
  for (const d of defs || []) PS.Packs.register(d);
  PS.Packs.activate({ strict: true });
  PS.U.seed(1);
  PS.state = PS.Sim.newState();
  return { PS, S: PS.state };
}
const VIEW = { camX: 0, viewW: 504, H: 216, extra: 0 };
function count(PS, S, view) {
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, view || VIEW);
  PS.Art.drawParticles(S, view || VIEW);
  return cc.counts.fillRect + (cc.counts.drawImage || 0);   // Zeichenaufrufe (HD: Kernpartikel sind Bilder, plan/04 §5.7)
}

test('puff: höchstens 12 je Aufruf, höchstens 200 über alle Orte (älteste zuerst weg)', () => {
  const { PS, S } = spiel();
  PS.Sim.puff(S, 'zuhause', 'heart', 50, 50, 30);
  assert.strictEqual(S.particles.length, 12);
  for (let i = 0; i < 20; i++) PS.Sim.puff(S, i % 2 ? 'zuhause' : 'probe:park', 'star', i, 50, 12);
  assert.strictEqual(S.particles.length, PS.LIMITS.particles);
  assert.ok(S.particles[S.particles.length - 1].x > 15, 'die neuesten bleiben');
  assert.ok(!S.particles.some((p) => p.kind === 'heart'), 'die ältesten sind weg');
});

test('Ort: alte Form ohne Ort = zuhause; gezeichnet wird nur der angezeigte Ort; unsichtbarer Ort bekommt keine', () => {
  const { PS, S } = spiel();
  PS.Sim.puff(S, 'heart', 100, 100, 2, { vy: -10 });
  PS.Sim.puff(S, 'probe:park', 'heart', 100, 100, 3, { vy: -10 });
  assert.strictEqual(S.particles.length, 5);
  const home = count(PS, S, VIEW);
  const park = count(PS, S, Object.assign({}, VIEW, { loc: 'probe:park' }));
  assert.ok(home > 0 && park > 0);
  assert.strictEqual(home / 2, park / 3, 'je Ort nur seine Partikel');
  S._viewLoc = 'zuhause';
  const n0 = PS.U.rngCalls();
  PS.Sim.puff(S, 'probe:park', 'heart', 1, 1, 4);
  assert.strictEqual(S.particles.length, 5, 'Ort ohne Zuschauer: keine Partikel');
  assert.strictEqual(PS.U.rngCalls(), n0, 'und kein Zufall');
});

test('Bewegen ohne neue Liste; tote Partikel werden wiederverwendet', () => {
  const { PS, S } = spiel();
  const list = S.particles;
  PS.Sim.puff(S, 'zuhause', 'sparkle', 10, 10, 6, { life: 0.5 });
  const six = list.slice();
  PS.Sim.updateParticles(S, 0.3);
  assert.strictEqual(S.particles, list);
  assert.strictEqual(list.length, 6);
  PS.Sim.updateParticles(S, 0.3);
  assert.strictEqual(S.particles, list);
  assert.strictEqual(list.length, 0);
  PS.Sim.puff(S, 'heart', 10, 10, 1);
  assert.ok(list.length === 1 && ['heart'].includes(list[0].kind));
  assert.ok(!('loc' in list[0]), 'wiederverwendet ohne alten Ort');
  assert.ok(six.includes(list[0]), 'aus dem Vorrat');
  PS.Sim.puff(S, 'zuhause', 'heart', 10, 10, 1);
  assert.strictEqual(list[1].loc, 'zuhause');
});

test('Kernarten zeichnen höchstens 3 Rechtecke außer Symbolen; Zeichnen zieht keinen Zufall', () => {
  const { PS, S } = spiel();
  const icons = ['heart', 'note', 'star', 'flower', 'zzz'];
  for (const kind of PS.Sim.PARTICLE_KINDS) {
    S.particles.length = 0;
    S.particles.push({ kind, x: 100, y: 100, vx: 0, vy: 0, t: 0.1, life: 1, color: null, g: 0, floor: null, seed: 0.3 });
    const r0 = PS.U.rngCalls();
    const n = count(PS, S);
    assert.strictEqual(PS.U.rngCalls(), r0, kind);
    if (!icons.includes(kind)) assert.ok(n >= 1 && n <= 5, kind + ': ' + n);   // ohne Bild: sparkle ist ein Kreuz aus 5 Punkten
    else assert.ok(n >= 1 && n <= 3, kind + ': ' + n);                       // Symbol: ein Bild (plan/04 §5.7, ≤ 3 Aufrufe)
  }
});

test('Pack-Partikel aus PS.R.particles; ein Fehler kommt in die Quarantäne statt das Bild anzuhalten', () => {
  const { PS, S } = spiel([{ id: 'probe', version: 1, coreApi: 1, particles: {
    'probe:tropfen'(A, p, x, y) { A.R(x, y, 1, 2, '#88bdf0'); },
    'probe:kaputt'() { throw new Error('kaputt'); },
  } }]);
  PS.Sim.puff(S, 'zuhause', 'probe:tropfen', 50, 50, 2);
  assert.strictEqual(count(PS, S), 2);
  S.particles.length = 0;
  PS.Sim.puff(S, 'zuhause', 'probe:kaputt', 50, 50, 1);
  assert.throws(() => count(PS, S), /kaputt/, 'strikter Modus wirft');
  PS.Packs.setStrict(false);
  for (let i = 0; i < 3; i++) count(PS, S);
  assert.ok(PS.Packs.blocked('probe'), 'nach 3 Fehlern Quarantäne');
  assert.strictEqual(count(PS, S), 0);
  S.particles.push({ kind: 'gibtsnicht', x: 1, y: 1, vx: 0, vy: 0, t: 0, life: 1, g: 0, seed: 0 });
  assert.strictEqual(count(PS, S), 1, 'unbekannte Art: ein Punkt');
});

test('Sparmodus: jedes zweite Partikel entfällt, der Zufall läuft gleich weiter', () => {
  const a = spiel(), b = spiel();
  b.PS.Settings.set('kern', 'sparmodus', true);
  a.PS.Sim.puff(a.S, 'zuhause', 'heart', 10, 10, 7);
  b.PS.Sim.puff(b.S, 'zuhause', 'heart', 10, 10, 7);
  assert.strictEqual(a.S.particles.length, 7);
  assert.strictEqual(b.S.particles.length, 4);
  assert.strictEqual(a.PS.U.random(), b.PS.U.random());
});
