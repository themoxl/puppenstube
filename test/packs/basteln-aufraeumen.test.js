// Aufräumen (plan/07 §4) im Pack basteln: Bilderrahmen sind Kistenkram (kiste: true); im Zuhause hängen höchstens 6,
// ein 7. neuer legt den ältesten über PS.Kiste.rein(S, o, 'platz') in die Spielzeugkiste (echter Kern, 52-kiste.js).
// Morgens und im Elternmenü bleiben Rahmen hängen (Filter aufraeumen), das Kind kann sie selbst einräumen.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'basteln';
const RAHMEN = 'basteln:bildrahmen';
const j = (v) => JSON.parse(JSON.stringify(v));

function spiel() {
  const g = H.game({ packs: [ID], seed: 6 });
  return { g, PS: g.PS, S: g.S, api: g.PS.Packs.api(ID) };
}
// Aufrufe von PS.Kiste.rein mitschreiben (die echte Kiste des Kerns macht die Arbeit)
function kiste(k) {
  const log = [], rein = k.PS.Kiste.rein;
  k.PS.Kiste.rein = function (S, o, von) {
    const ok = rein.call(this, S, o, von);
    if (ok) log.push([o.id, von]);
    return ok;
  };
  return log;
}
const rahmen = (k) => k.S.objects.filter((o) => o.type === RAHMEN);
function neuerRahmen(k, i) {
  const o = k.PS.World.addObject(k.S, { type: RAHMEN, loc: 'zuhause', level: i % 2, x: 20 + Math.floor(i / 2) * 60 });
  o.state.bild = k.api.neuesBild(k.S, { m: i % 8, f: 1, q: 0, von: 'kind' });
  k.PS.Packs.def(ID).tick(k.S);                           // geprüft wird im tick des Packs (nicht mitten in addObject)
  return o;
}

test('Kistenüberlauf bewahrt persönliche Rahmen vor automatisch gemalten Deko-Bildern', () => {
  const k = spiel(), { S, api, PS } = k;
  const z = new Uint8Array(768); z[20] = 4;
  const id = api.neuesBild(S, { px: api.enc(z) });
  const e = { type: RAHMEN, state: { bild: id } };
  assert.ok(PS.Kiste.rein(S, e, 'kind'));
  for (let i = 0; i < 80; i++) {
    PS.Kiste.rein(S, { type: RAHMEN, state: { bild: 100 + i } }, 'kind');
  }
  assert.ok(S.kiste.some((q) => q.type === RAHMEN && q.state.bild === id), 'das echte Original bleibt in der Kiste');
  assert.ok(api.bild(S, id));
  assert.ok(S.kiste.length <= PS.LIMITS.kisteHart);
});

test('Bilderrahmen ist Kistenkram (kiste: true)', () => {
  const k = spiel();
  assert.strictEqual(k.PS.R.types[RAHMEN].kiste, true);
});

test('Höchstens 6 Rahmen im Zuhause: der 7. legt den ältesten in die Kiste, sein Bild bleibt erhalten', () => {
  const k = spiel();
  const log = kiste(k);
  const fest = rahmen(k).map((o) => o.id);                 // Startrahmen (feste Platzierung) bleibt immer
  const neu = [];
  for (let i = 0; neu.length + fest.length < 6; i++) neu.push(neuerRahmen(k, i));
  assert.strictEqual(rahmen(k).length, 6);
  assert.deepStrictEqual(log, []);
  const siebter = neuerRahmen(k, 7);
  assert.strictEqual(rahmen(k).length, 6);
  assert.deepStrictEqual(j(log), [[neu[0].id, 'platz']], 'der älteste (nicht der Startrahmen) geht in die Kiste');
  for (const id of fest) assert.ok(k.PS.Sim.findObj(k.S, id), 'Startrahmen hängt noch');
  assert.ok(k.PS.Sim.findObj(k.S, siebter.id));
  const bild = k.S.kiste[0].state.bild;
  assert.ok(bild > 0);
  // Bildspeicher voll: das Bild des Rahmens in der Kiste fällt nicht weg (gilt als benutzt)
  for (let i = 0; i < 40; i++) k.api.neuesBild(k.S, { px: 'r' + 'a'.repeat(3) });
  assert.ok(k.api.bild(k.S, bild), 'Bild aus der Kiste bleibt gespeichert');
  k.g.check();
});

test('Morgens und im Elternmenü bleiben Rahmen hängen; das Kind räumt einen ein und holt ihn an die Wand zurück', () => {
  const k = spiel();
  const { S, PS } = k;
  const neu = [];
  for (let i = 0; i < 4; i++) neu.push(neuerRahmen(k, i));
  const vorher = rahmen(k).map((o) => o.id).sort();
  assert.strictEqual(PS.Kiste.istKram(S, neu[0], 'morgen'), false, 'morgens kein Kram');
  assert.strictEqual(PS.Kiste.istKram(S, neu[0], 'eltern'), false);
  assert.strictEqual(PS.Kiste.istKram(S, neu[0], 'platz'), 'kiste');
  assert.strictEqual(PS.Kiste.istKram(S, neu[0], 'kind'), 'kiste');
  PS.emit('dayStart', { S, day: S.day + 1, weekday: 1, workday: true });
  PS.Kiste.tidy(S, 'eltern');
  assert.deepStrictEqual(rahmen(k).map((o) => o.id).sort(), vorher, 'alle Rahmen hängen noch');
  // das Kind legt einen in die Kiste; heraus kommt er wieder an eine freie Wandstelle, mit seinem Bild
  const bild = neu[1].state.bild;
  assert.ok(PS.Kiste.rein(S, neu[1], 'kind'));
  assert.strictEqual(S.kiste.length, 1);
  assert.strictEqual(S.kiste[0].state.bild, bild);
  const box = PS.World.addObject(S, { type: 'toybox', loc: 'zuhause', level: 1, x: 300 });
  const o = PS.Kiste.raus(S, 0, box);
  assert.ok(o, 'Rahmen kommt heraus');
  assert.strictEqual(o.type, RAHMEN);
  assert.strictEqual(o.state.bild, bild);
  assert.ok(PS.World.isFree(o.loc, o.level, o.x, PS.R.types[RAHMEN].w, S, o.id, RAHMEN), 'an einer freien Wandstelle');
  assert.deepStrictEqual(j(S.kiste), []);
  k.PS.Packs.def(ID).tick(S);
  assert.ok(PS.Sim.findObj(S, o.id), 'bleibt hängen (höchstens 6)');
  assert.deepStrictEqual(j(PS.Packs.errors()), []);
  k.g.check();
  k.g.roundtrip();
});

test('Ohne PS.Kiste bleibt alles wie bisher (keine Grenze)', () => {
  const k = spiel();
  delete k.PS.Kiste;
  for (let i = 0; i < 8; i++) neuerRahmen(k, i);
  assert.ok(rahmen(k).length >= 8);
  assert.deepStrictEqual(j(k.PS.Packs.errors()), []);
});
