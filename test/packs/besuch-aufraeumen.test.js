// Aufräumen (plan/07 §4) im Pack besuch: Gäste-Schlafsäcke gehen weg, sobald kein Übernachtungsgast mehr da ist;
// gekaufte bleiben. Paket-Geschenke scheitern bei vollem Haus nie still (Hand, sonst bleibt das Paket zu).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'besuch';
const SACK = 'besuch:schlafsack', PAKET = 'besuch:paket';
const j = (v) => JSON.parse(JSON.stringify(v));

function spiel(seed) {
  const g = H.game({ packs: [ID], seed: seed || 4 });
  return { g, PS: g.PS, S: g.S, api: g.PS.Packs.api(ID), def: g.PS.Packs.def(ID) };
}
const uhr = (k, h) => { k.S.clock = k.PS.Cal.at(k.S, h, 0); };
const saecke = (k) => k.S.objects.filter((o) => o.type === SACK);
// Ort voll machen (PS.LIMITS.objectsPerLoc) mit Koffern: kein Kram (Schlafsäcke der Familie sind Kram, mit ihnen
// machte addObject immer wieder Platz über die Spielzeugkiste, die Schleife endete nie)
const KOFFER = 'besuch:koffer';
function voll(k) {
  let i = 0;
  while (k.PS.World.addObject(k.S, { type: KOFFER, loc: 'zuhause', level: 0, x: 10 + (i++ * 7) % 500 }) && i < 1000);
}

test('Gäste-Schlafsack: bleibt, solange der Gast übernachtet; danach funkelt er weg, gekaufte bleiben', () => {
  const k = spiel();
  const { S, PS, api, def } = k;
  uhr(k, 19);
  const gast = api.klingeln(S, {});
  assert.ok(gast, 'ein Gast kommt');
  gast.loc = 'zuhause'; gast.mode = 'idle'; gast.level = 1; gast.x = 175; gast.y = PS.Loc.get('zuhause').floorY(1);
  const wirt = S.chars.find((c) => c !== gast && !api.istGast(S, c));
  assert.ok(PS.R.actions['besuch:uebernachten'].run(S, wirt, { target: gast.id }));
  const sack = saecke(k).find((o) => o.state.leih === 1);
  assert.ok(sack, 'Gast hat seinen Schlafsack ausgerollt');
  assert.strictEqual(sack.state.gast, gast.id, 'der Schlafsack gehört ihm');
  // erst danach gekauft (ein freier Familien-Schlafsack wäre sonst sein freies Bett, Welle B2)
  const gekauft = PS.World.addObject(S, { type: SACK, loc: 'zuhause', level: 0, x: 60 });
  assert.strictEqual(gekauft.state.leih, 0);
  assert.ok(PS.R.types[SACK].persist.includes('leih'));
  // Nacht und Morgen: der Gast ist noch da (bleibt bis mittags), der Schlafsack auch
  def.tickSlow(S);
  PS.emit('dayStart', { S, day: S.day + 1, weekday: 1, workday: true });
  uhr(k, 9);
  def.tickSlow(S);
  assert.ok(!sack.state.weg, 'Übernachtungsgast noch da');
  k.g.roundtrip();
  // Gast geht heim: kein Übernachtungsgast mehr → Schlafsack funkelt weg, der gekaufte bleibt
  api.verabschieden(S, gast);
  def.tickSlow(S);
  assert.strictEqual(sack.state.weg, 1);
  k.g.run(2);
  assert.ok(!PS.Sim.findObj(S, sack.id), 'Gäste-Schlafsack ist weg');
  assert.ok(PS.Sim.findObj(S, gekauft.id), 'gekaufter Schlafsack bleibt');
  k.g.check();
});

test('Alter Spielstand: Schlafsack ohne leih gilt als Familienbesitz und bleibt', () => {
  const k = spiel();
  const o = k.PS.World.addObject(k.S, { type: SACK, loc: 'zuhause', level: 0, x: 90 });
  delete o.state.leih;
  const w = k.g.reload();
  const o2 = w.PS.Sim.findObj(w.S, o.id);
  assert.strictEqual(o2.state.leih, 0);
  w.PS.Packs.def(ID).tickSlow(w.S);
  w.run(2);
  assert.ok(w.PS.Sim.findObj(w.S, o.id));
});

test('Paket bei vollem Haus: Geschenk in eine freie Hand, sonst bleibt das Paket zu und wackelt (nichts weg)', () => {
  const k = spiel();
  const { S, PS, api } = k;
  const paket = PS.World.addObject(S, { type: PAKET, loc: 'zuhause', level: 0, x: 380 });
  voll(k);
  assert.strictEqual(PS.World.addObject(S, { type: SACK, loc: 'zuhause', level: 0, x: 10 }), null, 'Ort ist voll');
  const pick = PS.U.pick;
  try {
    // Teddy (Hand-Ding): eine Figur mit freien Händen bekommt ihn
    PS.U.pick = (a) => a[0];
    for (const c of S.chars) if (c.item) PS.Sim.take(S, c);
    const was = api.paketOeffnen(S, paket, null);
    assert.strictEqual(was, 'besuch:teddy');
    assert.ok(S.chars.some((c) => c.item === 'besuch:teddy'), 'Teddy ist in einer Hand');
    assert.strictEqual(paket.state.weg, 1, 'Paket geht auf');
    // Schlafsack (kein Hand-Ding) und kein Platz: Paket bleibt zu, wackelt
    const p2 = S.objects.find((o) => o.type === KOFFER);
    PS.World.removeObject(S, p2.id);
    const paket2 = PS.World.addObject(S, { type: PAKET, loc: 'zuhause', level: 0, x: 400 });
    PS.U.pick = (a) => a[a.length - 1];
    assert.strictEqual(api.paketOeffnen(S, paket2, null), null);
    assert.ok(!paket2.state.weg && !paket2.state.auf, 'Paket bleibt zu');
    assert.ok(paket2.state.wiggle > 0);
    // liegt Kram herum (ein Ball), macht addObject selbst Platz: der Ball kommt in die Spielzeugkiste des Kerns
    const p3 = S.objects.find((o) => o.type === KOFFER);
    PS.World.removeObject(S, p3.id);
    assert.ok(PS.World.addObject(S, { type: 'besuch:ball', loc: 'zuhause', level: 0, x: 60 }));
    assert.strictEqual(api.paketOeffnen(S, paket2, null), SACK);
    assert.strictEqual(paket2.state.weg, 1);
    assert.deepStrictEqual(j(S.kiste).map((e) => [e.type, e.n]), [['besuch:ball', 1]], 'Ball liegt in der Kiste');
  } finally { PS.U.pick = pick; }
  assert.deepStrictEqual(j(PS.Packs.errors()), []);
});
