// Simulation: Figuren, Bedürfnisse, Möbel benutzen und tragen, Befehle. Spur A. Offline-Tests:  npm test
// (Aus test/sim.test.js in R2 nach Spuren aufgeteilt; Tests unverändert übernommen.)
'use strict';
const test = require('node:test');
const assert = require('node:assert');

const PS = require('../helpers/kern').loadGlobal();
const { W, Sim } = PS;

function run(S, seconds) {
  for (let t = 0; t < seconds; t += 0.1) Sim.update(S, 0.1);
}

test('30 Minuten Simulation bleiben stabil', () => {
  const S = Sim.newState();
  run(S, 30 * 60);
  for (const c of S.chars) {
    for (const n of PS.NEEDS) {
      assert.ok(c.needs[n] >= 5 && c.needs[n] <= 100, `${c.id}.${n} = ${c.needs[n]}`);
    }
    assert.ok(Number.isFinite(c.x) && Number.isFinite(c.y), `${c.id} Position`);
    assert.ok(c.level === 0 || c.level === 1);
    assert.ok(c.x >= W.WALK[0][0] - 1 && c.x <= W.WALK[0][1] + 1);
  }
  // Plätze sind nie doppelt belegt
  for (const o of S.objects) {
    if (!o.occ) continue;
    const ids = o.occ.filter(Boolean);
    assert.strictEqual(new Set(ids).size, ids.length, o.id);
  }
});

test('Niemand bleibt dauerhaft hungrig oder müde', () => {
  const S = Sim.newState();
  run(S, 20 * 60);
  for (const c of S.chars) {
    const avg = PS.NEEDS.reduce((a, n) => a + c.needs[n], 0) / 4;
    assert.ok(avg > 30, `${c.id} Durchschnitt ${avg.toFixed(0)}`);
  }
});

test('Auf das Bett fallen lassen: Figur schläft', () => {
  const S = Sim.newState();
  const papa = Sim.findChar(S, 'papa');
  const bett = Sim.findObj(S, 'doppelbett');
  const r = W.objRect(bett);
  Sim.Cmd.pickUp(S, papa);
  Sim.Cmd.hold(S, papa, r.x + r.w / 2, r.y + r.h / 2);
  Sim.Cmd.drop(S, papa, r.x + r.w / 2, r.y + r.h / 2);
  run(S, 1);
  assert.strictEqual(papa.mode, 'use');
  assert.strictEqual(papa.use.objId, 'doppelbett');
  assert.strictEqual(papa.use.pose, 'lie');
  assert.strictEqual(papa.level, 1);
});

test('Ins Leere fallen lassen: landet auf dem Boden der richtigen Ebene', () => {
  const S = Sim.newState();
  const mama = Sim.findChar(S, 'mama');
  Sim.Cmd.pickUp(S, mama);
  Sim.Cmd.hold(S, mama, 250, 90);
  Sim.Cmd.drop(S, mama, 250, 90);
  run(S, 1.5);
  assert.strictEqual(mama.level, 1);
  assert.strictEqual(mama.y, W.FLOOR_Y[1]);
  assert.notStrictEqual(mama.mode, 'fall');
});

test('Befehl des Kindes geht vor: besetzter Platz wird frei gemacht', () => {
  const S = Sim.newState();
  const [mama, papa] = S.chars;
  const wanne = Sim.findObj(S, 'badewanne');
  Sim._internal.beginUse(S, mama, wanne.id, 0);
  assert.strictEqual(mama.mode, 'use');
  assert.ok(Sim.Cmd.use(S, papa, wanne));
  assert.strictEqual(mama.mode, 'idle');
  assert.strictEqual(wanne.occ[0], 'papa');
});

test('Kleiderschrank wechselt das Outfit', () => {
  const S = Sim.newState();
  const kind = Sim.findChar(S, 'kind');
  const vorher = kind.look.outfit;
  Sim._internal.beginUse(S, kind, 'kleiderschrank', 0);
  run(S, 2.5);
  assert.strictEqual(kind.look.outfit, (vorher + 1) % PS.OUTFITS.length);
  assert.notStrictEqual(kind.mode, 'use');
});

test('Möbel tragen: landen im Haus oben, im Garten unten', () => {
  const S = Sim.newState();
  const kiste = Sim.findObj(S, 'spielkiste');
  Sim.Cmd.pickObj(S, kiste);
  Sim.Cmd.holdObj(S, kiste, 250, 100);
  Sim.Cmd.dropObj(S, kiste, 250, 100);
  assert.strictEqual(kiste.level, 1);
  Sim.Cmd.pickObj(S, kiste);
  Sim.Cmd.holdObj(S, kiste, 460, 120);
  Sim.Cmd.dropObj(S, kiste, 460, 120);
  assert.strictEqual(kiste.level, 0);
  run(S, 2);
  assert.strictEqual(kiste.fallY, null);
});

test('Möbel abstellen: nicht deckungsgleich auf ein anderes großes Möbel (QA: Sofa auf dem Esstisch)', () => {
  const S = Sim.newState();
  const sofa = Sim.findObj(S, 'sofa'), tisch = Sim.findObj(S, 'esstisch');
  const tw = PS.TYPES[tisch.type].w, sw = PS.TYPES[sofa.type].w;
  const y = PS.Loc.get().floorY(0) - 8;
  Sim.Cmd.pickObj(S, sofa);
  Sim.Cmd.holdObj(S, sofa, tisch.x + tw / 2, y);
  Sim.Cmd.dropObj(S, sofa, tisch.x + tw / 2, y);
  assert.strictEqual(sofa.level, 0);
  const ov = Math.min(sofa.x + sw, tisch.x + tw) - Math.max(sofa.x, tisch.x);
  assert.ok(ov <= Math.min(sw, tw) * 0.4, 'Tisch bleibt zu sehen und zu greifen, Überdeckung ' + ov);
  // kleine Dinge dürfen weiter überall hin
  const kiste = Sim.findObj(S, 'spielkiste');
  Sim.Cmd.pickObj(S, kiste);
  Sim.Cmd.dropObj(S, kiste, tisch.x + tw / 2, y);
  assert.ok(Math.abs(kiste.x + PS.TYPES[kiste.type].w / 2 - (tisch.x + tw / 2)) <= 1);
});

test('Nachts wird durchgeschlafen, morgens aufgestanden (QA #1)', () => {
  const S = Sim.newState();
  S.clock = 0.76;
  for (const c of S.chars) c.needs.energy = 60;
  run(S, 0.19 * PS.CYCLE - 8);            // bis kurz vor der Morgendämmerung
  const schlafend = S.chars.filter((c) => c.mode === 'use' && c.use.pose === 'lie');
  assert.strictEqual(schlafend.length, S.chars.length, 'alle liegen im Bett: ' + S.chars.map((c) => c.id + ':' + c.mode).join(' '));
  run(S, 0.08 * PS.CYCLE);                // Morgen
  assert.ok(S.chars.every((c) => !(c.mode === 'use' && c.use.pose === 'lie')), 'morgens alle wach');
});

test('Tagsüber ins Bett gelegt: mindestens 10 Sekunden Nickerchen (QA #4)', () => {
  const S = Sim.newState();
  const kind = Sim.findChar(S, 'kind');
  kind.needs.energy = 100;
  Sim._internal.beginUse(S, kind, 'kinderbett', 0);
  run(S, 8);
  assert.strictEqual(kind.mode, 'use');
  run(S, 4);
  assert.notStrictEqual(kind.mode, 'use');
});

test('Im Fall wieder aufgehoben: altes Ziel wird vergessen und freigegeben (QA #2)', () => {
  const S = Sim.newState();
  const mama = Sim.findChar(S, 'mama');
  const kuehl = Sim.findObj(S, 'kuehlschrank');
  const r = W.objRect(kuehl);
  Sim.Cmd.pickUp(S, mama);
  Sim.Cmd.hold(S, mama, r.x + 8, r.y - 30);
  Sim.Cmd.drop(S, mama, r.x + 8, r.y + 4);
  assert.ok(mama.dropUse);
  Sim.Cmd.pickUp(S, mama);                 // mitten im Fall wieder greifen
  assert.strictEqual(mama.dropUse, null);
  assert.ok(!kuehl.occ || !kuehl.occ.includes('mama'), 'Kühlschrank frei');
  Sim.Cmd.hold(S, mama, 250, 150);
  Sim.Cmd.drop(S, mama, 250, 150);
  run(S, 1.5);
  assert.ok(Math.abs(mama.x - 250) < 1, 'landet im Wohnzimmer, nicht am Kühlschrank');
  assert.notStrictEqual(mama.mode, 'use');
});

test('Fallende Figur nimmt keine Befehle an (QA #2)', () => {
  const S = Sim.newState();
  const papa = Sim.findChar(S, 'papa');
  Sim.Cmd.pickUp(S, papa);
  Sim.Cmd.hold(S, papa, 250, 60);
  Sim.Cmd.drop(S, papa, 250, 60);
  Sim.Cmd.goto(S, papa, 0, 450);
  assert.strictEqual(papa.mode, 'fall');
  assert.strictEqual(Sim.Cmd.use(S, papa, Sim.findObj(S, 'sofa')), false);
});
