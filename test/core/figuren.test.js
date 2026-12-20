// Figuren-Pipeline und Posen (Spur A, Teilschritt A2, 02 §4.5/§4.10, 03 §2): c.stage statt c.kind, Maße der
// Lebensphase, Posen aus der Registry (Grundposen im Kern, Möbel-Posen im Grundhaus), Rahmen F, Haken der Packs
// (charLayers, faces, items, looks), Trefferfläche, Schlafposen, Kleider, Zeichnen nur im angezeigten Ort.
// Offline:  npm test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const H = require('../helpers/kern');

const plain = (x) => JSON.parse(JSON.stringify(x));
const quiet = { log() {}, warn() {}, error: console.error };
const chr = (g, id) => g.PS.Sim.findChar(g.S, id);
const Z = ['unter', 'beine', 'koerper', 'arme', 'kopf', 'ueber'];

// Die Tests bis „Gezeichnet wird nur …“ prüfen den bisherigen Zeichenweg aus Rechtecken. Er bleibt im Mischbetrieb
// der Rückfall, solange ein Frame fehlt (plan/04 §5.4, §6), und läuft darum ohne Bilddaten (art: false). Den
// Sprite-Weg prüfen die HD-Tests weiter unten und Vertragspunkt 12.
const LEGACY = { art: false };

// Spiel mit einem zusätzlichen Probe-Pack (registriert vor dem Aktivieren)
function probeGame(def, opts) {
  opts = opts || {};
  const PS = H.load({ activate: false, console: opts.console, art: opts.art === undefined ? false : opts.art });
  PS.Packs.register(Object.assign({ id: 'probe', version: 1, coreApi: 1 }, def));
  PS.Packs.activate({ strict: opts.strict !== false });
  PS.U.seed(opts.seed || 1);
  const S = PS.Sim.newState();
  PS.state = S;
  return { PS, S };
}

// Eine Figur allein in einen Zähl-Kontext zeichnen
function drawOne(PS, S, c, view) {
  const cc = PS.Debug.countingContext({ log: true });
  const r0 = PS.U.rngCalls();
  PS.Art.begin(cc, view || H.VIEW);
  PS.Art.drawChar(S, c);
  return { fillRect: cc.counts.fillRect, nan: cc.counts.nan, rng: PS.U.rngCalls() - r0, log: cc.log, alpha: cc.globalAlpha };
}
// Figur in eine Pose setzen (wie beim Benutzen; Objekt nur, wenn ein Typ die Pose benutzt)
function pose(c, name, objId) {
  c.mode = 'use';
  c.use = { objId: objId || null, slot: 0, t: 0, dur: 1, pose: name, fxT: 9, wakeDl: 0.6 };
  return c;
}

test('Figuren haben c.stage statt c.kind; Maße der Phase kommen aus PS.R.stages', () => {
  const g = H.game();
  const PS = g.PS;
  assert.deepStrictEqual(plain(g.S.chars.map((c) => [c.id, c.stage])), [['mama', 'erwachsen'], ['papa', 'erwachsen'], ['kind', 'kind']]);
  for (const c of g.S.chars) assert.ok(!('kind' in c), c.id + ' hat noch c.kind');
  assert.deepStrictEqual(Object.keys(PS.R.stages), ['baby', 'kleinkind', 'kind', 'teen', 'erwachsen', 'senior']);
  for (const [n, m] of Object.entries(PS.R.stages)) {
    for (const k of ['h', 'hw', 'hh', 'bw', 'bh', 'lh', 'speed', 'voice', 'pantsH']) assert.strictEqual(typeof m[k], 'number', n + '.' + k);
    assert.strictEqual(PS.Packs.owner('stages', n), 'kern');
  }
  assert.strictEqual(PS.R.stages.kind.legacy, 'kid');
  assert.strictEqual(PS.R.stages.erwachsen.legacy, 'adult');
  const kind = chr(g, 'kind');
  assert.strictEqual(PS.Sim.metricsOf(kind), PS.R.stages.kind);
  assert.strictEqual(PS.Life.metrics(kind).h, 18);
  kind.stage = 'wachsen:gibtsnicht';
  assert.strictEqual(PS.Sim.metricsOf(kind), PS.R.stages.erwachsen, 'unbekannte Phase → erwachsen');
});

// A2 prüfte hier „nur umbenannt“ (c.stage → c.kind ergab den Hash der v0.1). Seit A3 rechnet die Autonomie
// anders (Nutzwert-Auswahl); R-Ende hat golden.json neu geschrieben.

test('Tempo und Tragehöhe nach Lebensphase', () => {
  const g = H.game({ seed: 3 });
  const PS = g.PS, papa = chr(g, 'papa'), kind = chr(g, 'kind');
  const walked = (c) => {
    const x0 = c.x;
    PS.Sim.Cmd.goto(g.S, c, c.level, c.x + 120);
    for (let i = 0; i < 10; i++) PS.Sim.tickOnce(g.S, 0.1, 0.1);
    return Math.round(c.x - x0);
  };
  assert.strictEqual(walked(kind), 34);
  assert.strictEqual(walked(papa), 30);
  papa.stage = 'teen';
  assert.strictEqual(walked(papa), 32);
  PS.Sim.Cmd.pickUp(g.S, kind);
  PS.Sim.Cmd.hold(g.S, kind, 200, 100);
  assert.strictEqual(kind.y, 100 + 18 - 3);
  PS.Sim.Cmd.pickUp(g.S, papa);
  PS.Sim.Cmd.hold(g.S, papa, 200, 100);
  assert.strictEqual(papa.y, 100 + 22 - 3);
});

test('Lebensphase ohne walk/autonomy (Baby): läuft nicht los, plant nichts selbst, lässt sich tragen', () => {
  const g = H.game({ seed: 9 });
  const PS = g.PS, S = g.S, kind = chr(g, 'kind');
  kind.stage = 'baby';
  assert.strictEqual(kind.mode, 'idle');
  PS.Sim.Cmd.goto(S, kind, kind.level, kind.x + 60);
  assert.strictEqual(kind.mode, 'idle', 'goto');
  assert.strictEqual(PS.Sim.Cmd.use(S, kind, PS.Sim.findObj(S, 'kinderbett')), false, 'use');
  // eine Minute: kein eigener Weg und kein eigenes Ziel (andere dürfen mit ihm reden)
  const x0 = kind.x;
  kind.cmdT = 99;
  for (let i = 0; i < 600; i++) {
    PS.Sim.tickOnce(S, 0.1, 0.1);
    assert.ok(['idle', 'chat'].includes(kind.mode) && kind.x === x0 && kind.goal === null && !kind.route.length,
      't=' + i / 10 + ': ' + kind.mode + ' ' + JSON.stringify(kind.goal));
  }
  PS.Sim.Cmd.pickUp(S, kind);
  PS.Sim.Cmd.hold(S, kind, 300, 80);
  assert.strictEqual(kind.y, 80 + 10 - 3, 'Tragehöhe des Babys');
  PS.Sim.Cmd.drop(S, kind, 300, 80);
  assert.strictEqual(kind.mode, 'fall');
});

test('Trefferfläche: Höhe der Phase, box der Pose (getragen, Bett, Wanne), unsichtbare Pose trifft nicht', () => {
  const g = H.game({ seed: 4 });
  const PS = g.PS, A = PS.Art, papa = chr(g, 'papa'), kind = chr(g, 'kind'), mama = chr(g, 'mama');
  assert.deepStrictEqual(plain(A.charBox(papa)), { x0: papa.x - 8, x1: papa.x + 8, y0: papa.y - 28, y1: papa.y + 3 });
  assert.deepStrictEqual(plain(A.charBox(kind)), { x0: kind.x - 8, x1: kind.x + 8, y0: kind.y - 22, y1: kind.y + 3 });
  PS.Sim.Cmd.pickUp(g.S, kind);
  assert.deepStrictEqual(plain(A.charBox(kind)), { x0: kind.x - 9, x1: kind.x + 9, y0: kind.y - 24, y1: kind.y + 3 });
  PS.Sim._internal.beginUse(g.S, papa, 'doppelbett', 0);
  assert.deepStrictEqual(plain(A.charBox(papa)), { x0: papa.x - 10, x1: papa.x + 8, y0: papa.y - 14, y1: papa.y + 4 });
  PS.Sim._internal.beginUse(g.S, mama, 'badewanne', 0);
  assert.deepStrictEqual(plain(A.charBox(mama)), { x0: mama.x - 8, x1: mama.x + 8, y0: mama.y - 24, y1: mama.y - 6 });
  PS.Sim._internal.finishUse(g.S, mama, true);
  PS.Sim._internal.beginUse(g.S, mama, 'kleiderschrank', 0);
  const b = A.charBox(mama);
  assert.ok(b.x1 < b.x0 && b.y1 < b.y0, 'im Schrank: leere Fläche');
  assert.notStrictEqual(PS.UI.hitWorld(mama.x, mama.y - 10).e, mama);
});

test('Jede Pose zeichnet in jeder erlaubten Phase: keine Ausnahme, kein NaN, kein Zufall, ≤ 60 Rechtecke (Vertragstest 6, Posen)', () => {
  const g = H.game(Object.assign({ seed: 5 }, LEGACY));
  const PS = g.PS, base = plain(chr(g, 'mama'));
  const byPose = {};
  for (const o of g.S.objects) { const u = PS.R.types[o.type].use; if (u && !byPose[u.pose]) byPose[u.pose] = o.id; }
  const stages = Object.keys(PS.R.stages);
  let n = 0;
  for (const name of Object.keys(PS.R.poses)) {
    const def = PS.R.poses[name];
    for (const st of def.stages || stages) {
      for (const variant of [{}, { emote: { kind: 'happy', t: 0.2, dur: 1 }, talkT: 1, anim: 0.12 }, { bounce: 0.7, dir: -1, anim: 2.9 }]) {
        const c = pose(Object.assign(plain(base), { stage: st, anim: 0.37 }, plain(variant)), name, byPose[name]);
        const r = drawOne(PS, g.S, c);
        const what = name + ' / ' + st + ' / ' + JSON.stringify(variant);
        assert.strictEqual(r.nan, 0, what + ': NaN');
        assert.strictEqual(r.rng, 0, what + ': Zufall beim Zeichnen');
        assert.ok(r.fillRect <= PS.LIMITS.rectsPerChar, what + ': ' + r.fillRect + ' Rechtecke');
        assert.ok(r.fillRect > 0 || def.hidden, what + ': nichts gezeichnet');
        n++;
      }
    }
  }
  assert.ok(n >= 25 * 6 * 3, 'Posen × Phasen × Varianten: ' + n);
  // Grundposen gehören dem Kern, Möbel-Posen dem Grundhaus; jede benutzte Pose gibt es
  for (const p of ['idle', 'walk', 'held', 'fall', 'chat', 'pet', 'busy', 'carried', 'travel']) assert.strictEqual(PS.Packs.owner('poses', p), 'kern', p);
  for (const t of Object.values(PS.R.types)) if (t.use) assert.ok(PS.R.poses[t.use.pose], 'Pose ' + t.use.pose + ' fehlt');
});

test('Haken der Packs: charLayers je z in fester Reihenfolge, Gesicht, Frisur, Zubehör, Hand-Ding an F.handR, Rahmen F', () => {
  const calls = [], seen = {};
  const snap = (F) => ({ x: F.x, y: F.y, sitting: F.sitting, armL: F.armL, armR: F.armR, bob: F.bob, legTop: F.legTop,
    bodyTop: F.bodyTop, headTop: F.headTop, bx: F.bx, bw: F.bw, bh: F.bh, hw: F.hw, hh: F.hh, lh: F.lh, h: F.m.h,
    handL: plain(F.handL), handR: plain(F.handR), face: F.face, pose: F.pose, shirt: F.out.shirt });
  const p = probeGame({
    poses: {
      'probe:winken': { sitting: true, arms: () => [1, 0], bob: () => -2, face: 'probe:staunen',
        overlay(S, c, F) { calls.push('overlay'); seen.F = snap(F); } },
      'probe:liegen': { draw(S, c, F) { calls.push('draw'); }, overlay() { calls.push('overlay'); } },
      'probe:anker': { anchor: (S, c, o) => ({ x: 77.4, y: 120.6 }), overlay(S, c, F) { seen.anker = [F.x, F.y]; } },
    },
    faces: { 'probe:staunen'(hx, hy, hw, hh, c) { calls.push('face'); seen.face = [hx, hy, hw, hh, c.id]; } },
    charLayers: Z.map((z) => ({ id: 'probe:' + z, z, draw(S, c, F) { calls.push(z); } }))
      .concat([{ id: 'probe:nie', z: 'kopf', when: (c) => false, draw() { calls.push('nie'); } }]),
    items: { 'probe:ball': { draw(x, y, dir) { calls.push('item'); seen.item = [x, y, dir]; } } },
    looks: {
      hairStyle: { 'probe:igel'(hx, hy, hw, col, hh) { calls.push('hair'); seen.hair = [hx, hy, hw, col, hh]; } },
      accessory: { 'probe:brille'(F, c) { calls.push('accessory'); } },
    },
  });
  const PS = p.PS, mama = PS.Sim.findChar(p.S, 'mama');
  mama.item = 'probe:ball';
  mama.look.hairStyle = 'probe:igel';
  mama.look.accessories = ['probe:brille'];
  pose(mama, 'probe:winken');
  const r = drawOne(PS, p.S, mama);
  // Hand-Ding vor dem Kopf gezeichnet, liegt also hinter ihm (QA hd-1: Stäbe und erhobene Dinge verdecken kein Gesicht)
  assert.deepStrictEqual(calls, ['unter', 'beine', 'koerper', 'arme', 'item', 'hair', 'face', 'accessory', 'kopf', 'overlay', 'ueber']);
  assert.ok(r.fillRect > 10 && r.alpha === 1);
  const F = seen.F, x = Math.round(mama.x), y = Math.round(mama.y);
  assert.deepStrictEqual(F, {
    x, y, sitting: true, armL: 1, armR: 0, bob: -2, legTop: y - 6 + 2 - 2, bodyTop: y - 6 + 2 - 2 - 8, headTop: y - 6 - 8 - 9 + 1,
    bx: x - 4, bw: 8, bh: 8, hw: 10, hh: 9, lh: 6, h: 24, handL: { x: x - 8, y: y - 14 - 6 }, handR: { x: x + 4, y: y - 14 + 7 },
    face: 'probe:staunen', pose: 'probe:winken', shirt: PS.OUTFITS[0].shirt,
  });
  assert.deepStrictEqual(seen.item, [F.handR.x, F.handR.y, mama.dir], 'Hand-Ding an F.handR');
  assert.deepStrictEqual(seen.face, [x - 5, F.headTop, 10, 9, 'mama']);
  assert.deepStrictEqual(seen.hair, [x - 5, F.headTop, 10, mama.look.hair, 9]);

  // Pose mit draw ersetzt den Körper: unter, draw, overlay, ueber (kein Hand-Ding)
  calls.length = 0;
  pose(mama, 'probe:liegen');
  drawOne(PS, p.S, mama);
  assert.deepStrictEqual(calls, ['unter', 'draw', 'overlay', 'ueber']);
  // anchor setzt den Fußpunkt (gerundet)
  pose(mama, 'probe:anker');
  drawOne(PS, p.S, mama);
  assert.deepStrictEqual(seen.anker, [77, 121]);
});

test('Gesicht: face-Funktion vor Reden und Freuen, face-Name danach, sonst Stimmung; Kern-Gesichter und Ersatz', () => {
  const p = probeGame({ poses: { 'probe:staunt': { face: () => 'wow' }, 'probe:froh': { face: 'happy' }, 'probe:egal': { face: () => null } } });
  const PS = p.PS, A = PS.Art, c = PS.Sim.findChar(p.S, 'papa');
  c.needs = { hunger: 10, energy: 10, fun: 10, hygiene: 10 };
  const face = (pose, talk, emote) => { c.talkT = talk ? 1 : 0; c.anim = 0.12; c.emote = emote ? { kind: 'happy', t: 0, dur: 1 } : null; return A.faceFor(c, pose, p.S); };
  assert.strictEqual(face('probe:staunt', true, true), 'wow');
  assert.strictEqual(face('probe:froh', true, false), 'open');
  assert.strictEqual(face('probe:froh', false, true), 'happy');
  assert.strictEqual(face('probe:froh', false, false), 'happy');
  assert.strictEqual(face('probe:egal', false, false), 'sad', 'null → Stimmung');
  assert.strictEqual(face('idle', false, false), 'sad');
  assert.strictEqual(face('held', true, true), 'wow', 'Kern: getragen staunt');
  assert.strictEqual(face('lie', true, true), 'sleep', 'Grundhaus: im Bett schläft');
  assert.strictEqual(face('bath', true, false), 'open');

  for (const n of ['neutral', 'happy', 'sad', 'sleep', 'wow', 'open']) assert.strictEqual(PS.Packs.owner('faces', n), 'kern', n);
  // Unbekanntes Gesicht = neutral; Augen schauen in Laufrichtung; schmale Köpfe (hw 8) mit Augen weiter außen
  const head = (faceName, hw, hh, dir) => {
    const cc = PS.Debug.countingContext({ log: true });
    A.begin(cc, H.VIEW);
    c.dir = dir || 1;
    A.drawHead(c, 100, 50, hw || 10, hh || 9, faceName, c.look);
    return cc.log;
  };
  assert.deepStrictEqual(head('gibtsnicht'), head('neutral'));
  assert.notDeepStrictEqual(head('neutral', 10, 9, 1), head('neutral', 10, 9, -1));
  // erstes 1×2-Rechteck = linkes Auge (Frisur und Bart haben andere Maße)
  const leftEye = (hw, hh) => head('neutral', hw, hh, -1).find((l) => /^\d+,\d+,1,2,/.test(l));
  assert.ok(leftEye(8, 7).startsWith('101,'), 'hw 8: linkes Auge bei hx + 1: ' + leftEye(8, 7));
  assert.ok(leftEye(10, 9).startsWith('102,'), 'hw 10: hx + 2: ' + leftEye(10, 9));
});

test('Fehler im Pack-Code beim Zeichnen: strikt wirft; sonst Standardpose, Alpha zurück, Quarantäne nach 3 Fehlern', () => {
  const def = { poses: { 'probe:kaputt': { arms() { throw new Error('kaputt'); }, sitting: true } },
    charLayers: [{ id: 'probe:fleck', z: 'ueber', draw() { throw new Error('fleck'); } }] };
  const s = probeGame(def);
  const mama = pose(s.PS.Sim.findChar(s.S, 'mama'), 'probe:kaputt');
  assert.throws(() => drawOne(s.PS, s.S, mama), /\[probe\] figur: kaputt/);

  const p = probeGame(def, { strict: false, console: quiet });
  const PS = p.PS, c = pose(PS.Sim.findChar(p.S, 'mama'), 'probe:kaputt');
  const r = drawOne(PS, p.S, c);
  assert.ok(r.fillRect > 20 && r.alpha === 1 && r.nan === 0);
  drawOne(PS, p.S, c);
  assert.ok(PS.Packs.blocked('probe'), 'nach 3 Fehlern in Quarantäne');
  assert.deepStrictEqual(plain(PS.Sim.poseDef('probe:kaputt')), {}, 'Pose eines Packs in Quarantäne ist leer');
  const n = PS.Packs.errors().length;
  drawOne(PS, p.S, c);
  assert.strictEqual(PS.Packs.errors().length, n, 'keine weiteren Fehler');

  // Frisur ohne Besitzer: nur einmal gemeldet, danach übersprungen
  const q = probeGame({ looks: { hairStyle: { 'probe:wirr'() { throw new Error('wirr'); } } } }, { strict: false, console: quiet });
  const k = q.PS.Sim.findChar(q.S, 'kind');
  k.look.hairStyle = 'probe:wirr';
  for (let i = 0; i < 3; i++) drawOne(q.PS, q.S, k);
  assert.strictEqual(q.PS.Packs.errors().filter((e) => /wirr/.test(e.msg)).length, 1);
});

test('Schlafposen (pose.sleep): Blick nach rechts, Antippen weckt, toggleDay beendet – auch für Pack-Posen', () => {
  const p = probeGame({
    poses: { 'probe:doesen': { sleep: true, sitting: true } },
    types: { 'probe:sessel': { w: 12, h: 10, draw() {}, use: { need: 'energy', rate: 5, dur: 0, pose: 'probe:doesen', slots: [6] } } },
  });
  const PS = p.PS, S = p.S, mama = PS.Sim.findChar(S, 'mama');
  S.objects.push({ id: 'se', type: 'probe:sessel', level: 0, x: 420, state: { on: false, t: 0, open: 0, wiggle: 0, v: 0 } });
  mama.dir = -1;
  PS.Sim._internal.beginUse(S, mama, 'se', 0);
  assert.ok(PS.Sim.isSleeping(mama) && mama.dir === 1);
  PS.Sim.Cmd.select(S, mama);
  assert.strictEqual(mama.mode, 'idle', 'Antippen weckt');
  PS.Sim._internal.beginUse(S, mama, 'se', 0);
  S.clock = 0.85;
  PS.Sim.Cmd.toggleDay(S);
  assert.ok(mama.mode === 'idle' && mama.needs.energy >= 85, 'morgens wach');
  assert.ok(PS.R.poses.lie.sleep && !PS.R.poses.sit.sleep);
});

test('Kleider: Packs hängen hinten an, der Kleiderschrank wechselt nur Alltagskleider (alltag: false nicht)', () => {
  const p = probeGame({ looks: { outfits: [
    { shirt: '#123456', pants: '#654321', style: 'shirt', alltag: false },
    { shirt: '#abcdef', pants: '#fedcba', style: 'dress' },
  ] } });
  const PS = p.PS, S = p.S, kind = PS.Sim.findChar(S, 'kind');
  assert.strictEqual(PS.Sim.outfits(), PS.R.looks.outfits);
  assert.strictEqual(PS.R.looks.outfits.length, 12);
  assert.deepStrictEqual(plain(PS.R.looks.outfits.slice(0, 10)), plain(PS.OUTFITS), 'Kernliste vorn, unverändert');
  const umziehen = () => { PS.Sim._internal.beginUse(S, kind, 'kleiderschrank', 0); PS.Sim._internal.finishUse(S, kind); return kind.look.outfit; };
  kind.look.outfit = 9;
  assert.strictEqual(umziehen(), 11, 'Index 10 (alltag: false) übersprungen');
  assert.strictEqual(umziehen(), 0);
  kind.look.outfit = 11;
  const r = drawOne(PS, S, kind);
  assert.ok(r.log.some((l) => l.includes('#abcdef')), 'Pack-Kleid wird gezeichnet');
});

test('Gezeichnet wird nur, was im angezeigten Ort ist (PS.Loc.visibleIn, Spur D; Feature-Abfrage)', () => {
  const g = H.game(Object.assign({ seed: 8 }, LEGACY));
  const PS = g.PS, S = g.S, mama = chr(g, 'mama');
  assert.strictEqual(typeof PS.Loc.visibleIn === 'function' || PS.Loc.visibleIn === undefined, true);
  const drawn = [], pets = [], args = [];
  const drawChar = PS.Art.drawChar, petDraw = PS.Pets.draw;
  PS.Art.drawChar = (S2, c) => { drawn.push(c.id); return drawChar(S2, c); };
  PS.Pets.draw = (S2, e) => { pets.push(e.id); return petDraw(S2, e); };
  const view = Object.assign({}, H.VIEW, { loc: 'zuhause' });
  S.selectedId = 'mama';
  mama.bubble = { icon: 'hunger', t: 1 };
  const all = g.draw('state', { view });
  assert.deepStrictEqual(drawn.slice().sort(), ['kind', 'mama', 'papa']);
  assert.deepStrictEqual(pets, ['katze']);

  PS.Loc.visibleIn = (e, loc, S2) => { args.push([loc, S2 === S]); return e.id !== 'mama' && e.id !== 'katze' && e.id !== 'sofa'; };
  drawn.length = pets.length = 0;
  const some = g.draw('state', { view });
  assert.deepStrictEqual(drawn.slice().sort(), ['kind', 'papa']);
  assert.deepStrictEqual(pets, []);
  assert.ok(some.fillRect < all.fillRect - 40, all.fillRect + ' → ' + some.fillRect);
  assert.ok(args.length && args.every(([loc, same]) => loc === 'zuhause' && same));
  // Blase und Auswahlherz der unsichtbaren Figur fehlen
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, view);
  PS.Art.drawBubble(S, mama);
  PS.Art.drawSelect(S, mama);
  assert.strictEqual(cc.counts.fillRect, 0);
});

test('Kerndateien von Spur A kennen keine Möbel-Posen und keine Figurenarten mehr (A2)', () => {
  const PS = H.load();
  const grundhaus = Object.keys(PS.R.poses).filter((n) => PS.Packs.owner('poses', n) === 'grundhaus');
  assert.ok(grundhaus.length >= 16);
  for (const f of ['20-sim', '21-autonomie', '24-welt', '25-dinge', '27-zustaende', '40-art', '41-figuren']) {
    const src = fs.readFileSync(path.join(H.ROOT, 'src', 'core', f + '.js'), 'utf8').replace(/\/\/.*$/gm, '');
    // Pose über ihren Namen abgefragt (pose === 'lie', c.use.pose === 'bath' …); Modi der Tiere ('sit') zählen nicht
    assert.ok(!/pose\s*[!=]==\s*'/.test(src), f + ".js fragt eine Pose über ihren Namen ab");
    for (const n of grundhaus) {
      const hit = src.split('\n').find((l) => l.includes("'" + n + "'") && !/\b(cat|pet)\./.test(l));
      assert.ok(!hit, f + ".js nennt die Pose '" + n + "': " + (hit || '').trim());
    }
    assert.ok(!/\.kind === '(kid|adult)'|'kid'|'adult'/.test(src), f + '.js kennt noch kid/adult');
    assert.ok(!src.includes("type === '"), f + '.js enthält "type === \'"');
  }
});

// ---------------------------------------------------------------------------
// HD-Figuren (plan/04 §6, Paket H1-C): Teil-Frames in src/core-art/art/figuren.*, Zusammensetzen aus F über
// PS.Sprites, Umfärbe-Sätze je Figur, Tierarten mit sprite. Bis 44-sprites.js (H1-B) da ist, steht hier ein
// kleiner Ersatz mit der API aus §5.1, der nur figuren.json liest und die Aufrufe protokolliert.
const { pathToFileURL } = require('url');
const ART = path.join(H.ROOT, 'src', 'core-art', 'art', 'figuren.json');
const importMjs = (...p) => import(pathToFileURL(path.join(H.ROOT, ...p)).href);

function spriteStub(files, extra) {
  const frames = new Map();
  for (const file of files) {
    const j = JSON.parse(fs.readFileSync(file, 'utf8'));
    const names = Object.keys(j.frames), piv = {};
    for (const s of j.meta.slices || []) for (const k of s.keys) piv[names[k.frame]] = k.pivot;
    for (const n of names) {
      const f = j.frames[n], sw = f.sourceSize.w, sh = f.sourceSize.h;
      frames.set(n, { sw, sh, px: piv[n] ? piv[n].x : 0, py: piv[n] ? piv[n].y : sh });
    }
  }
  for (const [n, f] of Object.entries(extra || {})) frames.set(n, f);
  const st = { frames, log: [], missing: [], recolors: [] };
  return Object.assign(st, {
    ready: () => true,
    has: (n) => frames.has(n),
    drawable: (n) => frames.has(n),                 // Packs (z. B. grundhaus-Posen) fragen drawable
    frame: (n) => frames.get(n) || null,
    size: (n) => (frames.has(n) ? { w: frames.get(n).sw, h: frames.get(n).sh } : null),
    draw(g, name, x, y, o) {
      if (!frames.has(name)) { st.missing.push(name); return; }
      assert.ok(Number.isFinite(x) && Number.isFinite(y), name + ': ' + x + ',' + y);
      st.log.push({ name, x, y, flip: !!(o && o.flip), pal: (o && o.pal) || null, alpha: o && o.alpha != null ? o.alpha : 1 });
    },
    recolor(group, map) { st.recolors.push([group, map]); return group + '|' + st.recolors.length; },
  });
}
function withSprites(PS, extra) {
  const SP = spriteStub([ART], extra);
  PS.Sprites = SP;
  return SP;
}
const classes = (m) => ({ k: 'k' + m.hw, b: 'b' + m.bw + 'x' + m.bh });
const CORE_FACES = ['neutral', 'happy', 'sad', 'sleep', 'wow', 'open'];
const CORE_STYLES = ['shirt', 'overall', 'dress', 'stripes', 'pyjama', 'swim', 'rain', 'winter'];

test('HD-Figuren: figuren.json hat jedes Teil für jede Lebensphase, mit Pivot, innerhalb des Blatts', () => {
  const PS = H.load();
  const j = JSON.parse(fs.readFileSync(ART, 'utf8'));
  const names = Object.keys(j.frames), has = new Set(names);
  const pivots = new Set(j.meta.slices.map((s) => names[s.keys[0].frame]));
  const need = [];
  for (const m of Object.values(PS.R.stages)) {
    const { k, b } = classes(m);
    need.push('fig.kopf.' + k, 'fig.bart.' + k, 'fig.schatten.' + b);
    for (const f of CORE_FACES) need.push('fig.gesicht.' + k + '.' + f);
    for (const h of ['short', 'long', 'pigtails']) need.push('fig.haar.' + k + '.' + h + '.vorn');
    need.push('fig.haar.' + k + '.long.hinten', 'fig.haar.' + k + '.pigtails.hinten');
    for (const st of CORE_STYLES) need.push('fig.rumpf.' + b + '.' + st);
    for (const pre of ['fig.arm.' + b, 'fig.arm.' + b + '.swim', 'fig.arm.' + b + '.winter']) {
      for (let n = 0; n < 4; n++) need.push(pre + '.' + n + '.l', pre + '.' + n + '.r');
      need.push(pre + '.2.l.vorn', pre + '.2.r.vorn');
    }
  }
  for (let len = 1; len <= 8; len++) for (const s of ['hose', 'haut', 'stiefel']) need.push('fig.bein.' + len + '.' + s);
  for (const n of new Set(need)) assert.ok(has.has(n), 'Frame fehlt: ' + n);
  for (const n of names) {
    const f = j.frames[n].frame;
    assert.ok(/^fig\.[a-z]+(\.[a-z0-9]+)+$/.test(n), 'Name ' + n);
    assert.ok(pivots.has(n), n + ' ohne Pivot');
    assert.ok(f.x >= 0 && f.y >= 0 && f.x + f.w <= j.meta.size.w && f.y + f.h <= j.meta.size.h, n + ' außerhalb');
  }
  assert.strictEqual(j.meta.image, 'figuren.png');
});

test('HD-Figuren: Schlüsselrampen gleich in Generator, 41-figuren.js und 23-tiere.js; Rampen wie tools/pixel', async () => {
  const PS = H.load();
  const gen = await importMjs('src', 'core-art', 'art-src', 'figuren.mjs');
  const lib = await importMjs('tools', 'pixel', 'lib.mjs');
  const { fur, fur2, gras, laub, boden, dach, himmel, ...fig } = gen.KEY;
  assert.strictEqual(gen.KEY, lib.KEY, 'figuren.mjs reicht KEY aus tools/pixel/lib.mjs durch');
  // Themenflächen der Ortsbilder: Schlüssel = PS.Sprites.ramp der Kernfarbe (42-render.js themePal)
  for (const [k, c] of [[gras, 'grass'], [laub, 'green'], [boden, 'soil'], [dach, 'roof'], [himmel, 'skyDayBot']]) {
    assert.deepStrictEqual(plain(k), plain(PS.Sprites.ramp(PS.C[c])), c);
  }
  // rampFrom (plan/04 §3.1) gleich in Werkzeug und Laufzeit
  for (const c of ['#c040b8', '#40b8c0', '#f6d0b1', '#8a4b2a', '#c8a040', '#123456', '#ffd6e0', '#7cc95a']) {
    assert.deepStrictEqual(plain(PS.Sprites.rampFrom(c)), plain(lib.rampFrom(c)), 'rampFrom ' + c);
  }
  assert.deepStrictEqual(plain(PS.Art.FIG_KEY), plain(fig));
  assert.deepStrictEqual(plain(PS.Pets.FUR_KEY), plain({ fur, fur2 }));
  for (const name of ['skinPale', 'skin', 'skinTan', 'skinBrown', 'skinDeep', 'skinDark', 'hairBlond', 'hairBrown', 'hairBlack', 'red', 'pink', 'teal', 'cream']) {
    assert.deepStrictEqual(plain(PS.Art.figRamp(lib.RAMPS[name][2])), plain(lib.RAMPS[name]), name);
  }
  for (const c of ['#123456', '#ffd6e0', '#3b4a6b', '#8d5a3b']) assert.deepStrictEqual(plain(PS.Art.figRamp(c)), plain(lib.makeRamp(c)), c);
  const all = [].concat(fig.skin, fig.hair, fig.cloth1, fig.cloth2, fig.cheek, [fig.eye, fig.mouth], fur, fur2);
  assert.strictEqual(new Set(all).size, all.length, 'Schlüsselfarben eindeutig');
});

test('HD-Figuren: figuren.png nur deckend oder durchsichtig, nur Palette und Schlüsselfarben, klein', async () => {
  const lib = await importMjs('tools', 'pixel', 'lib.mjs');
  const gen = await importMjs('src', 'core-art', 'art-src', 'figuren.mjs');
  const file = ART.replace(/\.json$/, '.png');
  const png = lib.readPNG(file);
  const j = JSON.parse(fs.readFileSync(ART, 'utf8'));
  assert.deepStrictEqual([png.w, png.h], [j.meta.size.w, j.meta.size.h]);
  const allowed = new Set(Object.values(lib.PAL));
  for (const v of Object.values(gen.KEY)) for (const c of [].concat(v)) allowed.add(c);
  const foreign = new Set();
  for (const p of png.px) {
    if (p === null) continue;
    assert.ok(p.length === 7, 'Alpha nur 0 oder 255: ' + p);
    if (!allowed.has(p)) foreign.add(p);
  }
  assert.deepStrictEqual([...foreign], [], 'fremde Farben');
  assert.ok(fs.statSync(file).size < 60 * 1024, 'figuren.png ≤ 60 KB (Kern-Grafik gesamt ≤ 350 KB)');
});

test('HD-Figuren: jede Phase × Pose × Kleid × Richtung aus Frames, nichts fehlt, ≤ 24 Bilder, Pose-draw bleibt Rückfall', () => {
  const g = H.game({ seed: 5 });
  const PS = g.PS, SP = withSprites(PS), base = plain(chr(g, 'mama'));
  const byPose = {};
  for (const o of g.S.objects) { const u = PS.R.types[o.type].use; if (u && !byPose[u.pose]) byPose[u.pose] = o.id; }
  let n = 0;
  for (const name of Object.keys(PS.R.poses)) {
    const def = PS.R.poses[name];
    for (const st of def.stages || Object.keys(PS.R.stages)) {
      for (const outfit of [0, 2, 3, 6, 9]) {
        for (const dir of [1, -1]) {
          for (const variant of [{}, { emote: { kind: 'happy', t: 0.2, dur: 1 }, talkT: 1, anim: 0.12 }]) {
            const c = pose(Object.assign(plain(base), { stage: st, anim: 0.37, dir }, plain(variant)), name, byPose[name]);
            c.look.outfit = outfit;
            c.look.beard = outfit === 2;
            c.look.hairStyle = ['short', 'long', 'pigtails'][outfit % 3];
            SP.log.length = 0;
            const r = drawOne(PS, g.S, c);
            const what = name + ' / ' + st + ' / ' + outfit + ' / ' + dir;
            assert.deepStrictEqual(SP.missing, [], what);
            assert.ok(SP.log.length <= 24, what + ': ' + SP.log.length + ' Bilder');
            assert.strictEqual(r.rng, 0, what + ': Zufall');
            if (def.hidden) assert.strictEqual(SP.log.length, 0, what);
            else if (!def.draw) {
              if (!def.overlay) assert.strictEqual(r.fillRect, 0, what + ': ohne Pose-draw und overlay keine Rechtecke mehr');
              const parts = SP.log.map((l) => l.name.split('.')[1]);
              for (const p of ['bein', 'rumpf', 'arm', 'kopf', 'gesicht', 'haar']) assert.ok(parts.includes(p), what + ': ' + p);
            } else assert.ok(r.fillRect > 0, what + ': Pose zeichnet selbst (Mischbetrieb)');
            n++;
          }
        }
      }
    }
  }
  assert.ok(n > 1000, 'Kombinationen: ' + n);
  // Arme 0–3 je Seite für jede Rumpfklasse
  for (const st of Object.keys(PS.R.stages)) {
    const c = Object.assign(plain(base), { stage: st });
    const b = classes(PS.R.stages[st]).b;
    for (const a of [0, 1, 2, 3]) {
      PS.R.poses['probe:arme' + a] = { arms: () => [a, a] };
      SP.log.length = 0;
      drawOne(PS, g.S, pose(c, 'probe:arme' + a));
      assert.deepStrictEqual(SP.log.filter((l) => l.name.startsWith('fig.arm.')).map((l) => l.name), ['fig.arm.' + b + '.' + a + '.l', 'fig.arm.' + b + '.' + a + '.r'], st + ' ' + a);
    }
  }
});

test('HD-Figuren: Bezugspunkte aus F, Spiegeln nur für Gesicht und Bart, Schatten halbdurchsichtig, Stil-Ärmel', () => {
  const g = H.game({ seed: 2 });
  const PS = g.PS, SP = withSprites(PS), papa = chr(g, 'papa');
  papa.look.outfit = 0;
  papa.x = 100.4; papa.y = 150;
  const at = (name) => SP.log.find((l) => l.name === name);
  for (const dir of [1, -1]) {
    papa.dir = dir;
    SP.log.length = 0;
    drawOne(PS, g.S, papa);
    const x = 100, y = 150, bx = x - 4, legTop = y - 6, bodyTop = legTop - 8, headTop = bodyTop - 9 + 1;
    const names = SP.log.map((l) => l.name);
    assert.deepStrictEqual(names.slice(0, 7).concat(names.slice(8)), ['fig.schatten.b8x8', 'fig.bein.6.hose', 'fig.bein.6.hose', 'fig.rumpf.b8x8.shirt',
      'fig.arm.b8x8.0.l', 'fig.arm.b8x8.0.r', 'fig.kopf.k10', 'fig.bart.k10', 'fig.haar.k10.short.vorn']);
    assert.ok(names[7].startsWith('fig.gesicht.k10.'), names[7]);
    assert.deepStrictEqual([at('fig.schatten.b8x8').x, at('fig.schatten.b8x8').y, at('fig.schatten.b8x8').alpha], [x, y, 0.2]);
    assert.deepStrictEqual(SP.log.slice(1, 3).map((l) => [l.x, l.y, l.flip]), [[bx + 2, legTop, true], [bx + 8 - 2, legTop, false]]);
    assert.deepStrictEqual([at('fig.rumpf.b8x8.shirt').x, at('fig.rumpf.b8x8.shirt').y], [bx, bodyTop]);
    assert.deepStrictEqual([at('fig.kopf.k10').x, at('fig.kopf.k10').y, at('fig.kopf.k10').flip], [x, headTop, false]);
    assert.strictEqual(SP.log[7].flip, dir < 0, 'Gesicht schaut mit');
    assert.strictEqual(at('fig.bart.k10').flip, dir < 0);
    assert.strictEqual(at('fig.haar.k10.short.vorn').flip, false);
  }
  // Kind: Kopf 9 breit → Mitte auf dem Halbpixel; Kleid → Beine in Haut; Badeanzug → eigene Ärmel
  const kind = chr(g, 'kind');
  kind.x = 60; kind.look.outfit = 3;
  SP.log.length = 0;
  drawOne(PS, g.S, kind);
  assert.strictEqual(at('fig.kopf.k9').x, 60 - 4 + 4.5);
  assert.ok(at('fig.bein.4.haut') && at('fig.rumpf.b7x5.dress') && at('fig.haar.k9.pigtails.hinten'));
  const swim = PS.Sim.outfits().length;
  PS.R.looks.outfits.push({ shirt: '#4fc0b5', pants: '#4fc0b5', style: 'swim' }, { shirt: '#f7d354', pants: '#4a6fa5', style: 'rain' }, { shirt: '#ffffff', pants: '#000000', style: 'probe:unbekannt' });
  kind.look.outfit = swim;
  SP.log.length = 0;
  drawOne(PS, g.S, kind);
  assert.ok(at('fig.arm.b7x5.swim.0.l') && at('fig.bein.4.haut') && at('fig.rumpf.b7x5.swim'));
  kind.look.outfit = swim + 1;
  SP.log.length = 0;
  drawOne(PS, g.S, kind);
  assert.ok(at('fig.arm.b7x5.0.l') && at('fig.bein.4.stiefel') && at('fig.rumpf.b7x5.rain'));
  kind.look.outfit = swim + 2;
  SP.log.length = 0;
  drawOne(PS, g.S, kind);
  assert.ok(at('fig.rumpf.b7x5.shirt'), 'unbekannter Stil → shirt');
  // getragen: kein Schatten; Tragen: Unterarme vorn noch einmal
  PS.Sim.Cmd.pickUp(g.S, kind);
  SP.log.length = 0;
  drawOne(PS, g.S, kind);
  assert.ok(!SP.log.some((l) => l.name.startsWith('fig.schatten')));
  const mama = chr(g, 'mama');
  PS.R.poses['probe:tragen'] = { arms: () => [2, 2] };
  pose(mama, 'probe:tragen');
  SP.log.length = 0;
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, H.VIEW);
  PS.Art.drawCarryArms(g.S, mama);
  assert.deepStrictEqual(SP.log.map((l) => l.name), ['fig.arm.b8x8.2.l.vorn', 'fig.arm.b8x8.2.r.vorn']);
});

test('HD-Figuren: Umfärbe-Satz je Figur (Haut, Haare, Kleid, Hose, Wange, Augen, Mund), einmal je Gruppe', () => {
  const g = H.game({ seed: 3 });
  const PS = g.PS, A = PS.Art, K = A.FIG_KEY;
  const look = { skin: '#6e4430', hair: '#f2c14e', hairStyle: 'short', outfit: 0 };
  const map = A.figMap(look, { shirt: '#e5534b', pants: '#123456', style: 'shirt' });
  assert.strictEqual(map[K.skin[2]], '#6e4430');
  assert.strictEqual(map[K.skin[0]], A.figRamp('#6e4430')[0]);
  assert.strictEqual(map[K.hair[2]], '#f2c14e');
  assert.strictEqual(map[K.cloth1[2]], '#e5534b');
  assert.strictEqual(map[K.cloth2[2]], '#123456');
  assert.deepStrictEqual([map[K.cheek[0]], map[K.eye], map[K.mouth]], ['#c8705e', '#0f090b', '#e08a7c'], 'dunkle Haut: dieselben kontrastreichen Gesichtsfarben wie im Familieneditor');
  const own = A.figMap(Object.assign({}, look, { cheek: '#ff0000', faceInk: '#010203', mouthOpen: '#040506' }), { shirt: '#e5534b', pants: '#123456' });
  assert.deepStrictEqual([own[K.cheek[0]], own[K.eye], own[K.mouth]], ['#ff0000', '#010203', '#040506'], 'look geht vor');
  // dazu je Rampe die 4 rampFrom-Töne (Schlüssel nach plan/04 §3.1 in Pack-Blättern), gleiches Ziel
  assert.strictEqual(Object.keys(map).length, 5 * 4 + 2 + 2 + 4 * 4);
  const alt = PS.Sprites.rampFrom(K.cloth1[2]);
  assert.deepStrictEqual([0, 1, 3, 4].map((i) => map[alt[i]]), [0, 1, 3, 4].map((i) => map[K.cloth1[i]]), 'rampFrom-Schlüssel');

  const SP = withSprites(PS), mama = chr(g, 'mama');
  drawOne(PS, g.S, mama);
  const groups = SP.recolors.map((r) => r[0]);
  for (const gr of ['fig.bein', 'fig.rumpf.b8x8.shirt', 'fig.arm.b8x8', 'fig.kopf.k10', 'fig.gesicht.k10', 'fig.haar.k10.long']) assert.ok(groups.includes(gr), gr);
  assert.ok(SP.log.filter((l) => !l.name.startsWith('fig.schatten')).every((l) => l.pal), 'alle Teile umgefärbt');
  assert.strictEqual(SP.recolors[0][1][K.skin[2]], mama.look.skin);
  const n = SP.recolors.length;
  drawOne(PS, g.S, mama);
  drawOne(PS, g.S, mama);
  assert.strictEqual(SP.recolors.length, n, 'Satz kommt aus dem Cache');
  mama.look.outfit = 1;
  drawOne(PS, g.S, mama);
  assert.ok(SP.recolors.length > n, 'neues Kleid → neuer Satz');
  // Bildchen der Bedienung (drawHead) nehmen auch die Frames
  SP.log.length = 0;
  const cc = PS.Debug.countingContext();
  A.begin(cc, H.VIEW);
  A.drawHead(mama, 10, 10, 10, 9, 'happy', mama.look);
  // Mama ist 'w' (plan/08): Wimpern direkt nach dem Gesicht (geschlecht.test.js prüft sie genauer)
  assert.deepStrictEqual(SP.log.map((l) => l.name), ['fig.haar.k10.long.hinten', 'fig.kopf.k10', 'fig.gesicht.k10.happy', 'fig.wimpern.k10.happy', 'fig.haar.k10.long.vorn']);
  assert.strictEqual(cc.counts.fillRect, 0);
});

test('HD-Figuren: Pack-Haken im Sprite-Pfad (Frisur, Gesicht, Zubehör, charLayer, Pose, Hand-Ding: Frame oder Funktion)', () => {
  const calls = [];
  const p = probeGame({
    poses: {
      'probe:bett': { draw() { calls.push('draw'); }, sprite: () => 'pose.probe:bett.k10', head: (c, F) => ({ x: F.x - 5, y: F.y - 4 }) },
      'probe:alt': { draw() { calls.push('alt'); }, sprite: () => 'pose.probe:fehlt' },
      'probe:staunt': { face: 'probe:frame' },
      'probe:fn': { face: 'probe:fn' },
    },
    faces: { 'probe:frame'() { calls.push('frame-fn'); }, 'probe:fn'() { calls.push('face'); } },
    charLayers: [{ id: 'probe:krone', z: 'kopf', draw() { calls.push('krone-draw'); }, sprite: () => 'fig.kopf.k10.probe:krone' }],
    items: { 'probe:ball': { draw() { calls.push('ball'); }, sprite: 'item.probe:ball' } },
    looks: { hairStyle: { 'probe:igel'() { calls.push('igel'); } }, accessory: { 'probe:brille'() { calls.push('brille'); } } },
  });
  const PS = p.PS, f = { sw: 20, sh: 20, px: 10, py: 0 };
  const SP = withSprites(PS, { 'pose.probe:bett.k10': f, 'fig.gesicht.k10.probe:frame': f, 'fig.kopf.k10.probe:krone': f, 'item.probe:ball': f, 'fig.zub.k10.probe:brille': f });
  const mama = PS.Sim.findChar(p.S, 'mama');
  mama.look.hairStyle = 'probe:igel';
  mama.look.accessories = ['probe:brille'];
  mama.item = 'probe:ball';
  pose(mama, 'probe:staunt');
  drawOne(PS, p.S, mama);
  assert.deepStrictEqual(calls, ['igel'], 'Frisur ohne Frames: Funktion (Mischbetrieb); Gesicht, Zubehör, Krone, Ball als Frames');
  const names = SP.log.map((l) => l.name);
  for (const n of ['fig.gesicht.k10.probe:frame', 'fig.zub.k10.probe:brille', 'fig.kopf.k10.probe:krone', 'item.probe:ball']) assert.ok(names.includes(n), n);
  assert.ok(!names.some((n) => n.startsWith('fig.haar.')), 'keine Kern-Haare über der Pack-Frisur');
  assert.strictEqual(SP.log.find((l) => l.name === 'fig.kopf.k10.probe:krone').y, SP.log.find((l) => l.name === 'fig.kopf.k10').y, 'charLayer fig.kopf.* am Kopf');
  calls.length = 0;
  pose(mama, 'probe:fn');
  drawOne(PS, p.S, mama);
  assert.ok(calls.includes('face'), 'Gesicht ohne Frame: Funktion');
  // Pose mit sprite: Frame + Kopf, keine draw; fehlender Frame → draw
  calls.length = 0; SP.log.length = 0;
  pose(mama, 'probe:bett');
  drawOne(PS, p.S, mama);
  assert.deepStrictEqual(calls.filter((c) => c !== 'igel'), []);
  assert.strictEqual(SP.log[0].name, 'pose.probe:bett.k10');
  assert.ok(SP.log.some((l) => l.name === 'fig.kopf.k10'));
  calls.length = 0;
  pose(mama, 'probe:alt');
  drawOne(PS, p.S, mama);
  assert.deepStrictEqual(calls, ['alt']);
});

test('HD-Tiere: species.sprite → Frame (gespiegelt bei dir < 0, Fell umgefärbt), sonst species.draw', () => {
  const calls = [];
  const p = probeGame({
    species: { 'probe:hase': { w: 10, h: 8, draw() { calls.push('draw'); }, sprite: (pet) => 'tier.probe:hase.' + (pet.mode === 'sleep' ? 'schlaf' : 'steh') } },
  });
  const PS = p.PS;
  const SP = withSprites(PS, { 'tier.probe:hase.steh': { sw: 20, sh: 16, px: 0, py: 16 } });
  const pet = PS.Pets.spawn(p.S, 'probe:hase', { loc: 'zuhause', x: 100, look: { color: '#e5534b' } });
  pet.dir = 1;
  pet.mode = 'sit';
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, H.VIEW);
  PS.Pets.draw(p.S, pet);
  assert.deepStrictEqual(calls, []);
  assert.deepStrictEqual([SP.log[0].name, SP.log[0].x, SP.log[0].y, SP.log[0].flip], ['tier.probe:hase.steh', 100 - 5, pet.y, false]);
  const [group, map] = SP.recolors[0];
  assert.strictEqual(group, 'tier.probe:hase');
  assert.strictEqual(map[PS.Pets.FUR_KEY.fur[2]], '#e5534b');
  pet.dir = -1;
  PS.Pets.draw(p.S, pet);
  assert.deepStrictEqual([SP.log[1].x, SP.log[1].flip], [100 + 5, true]);
  assert.strictEqual(SP.recolors.length, 1, 'Fell-Satz aus dem Cache');
  pet.mode = 'sleep';
  PS.Pets.draw(p.S, pet);
  assert.deepStrictEqual(calls, ['draw'], 'Frame fehlt → draw');
  // Katze ohne sprite zeichnet wie bisher
  const katze = PS.Pets.find(p.S, 'katze');
  const n = SP.log.length;
  PS.Pets.draw(p.S, katze);
  assert.strictEqual(SP.log.length, n);
  assert.ok(cc.counts.fillRect > 0);
});

test('HD-Figuren sitzen (QA hd-1): auf einem Sitz Knie und hängende Beine fig.bein.sitz, am Boden kurz', () => {
  const g = H.game({ seed: 2 });
  const PS = g.PS, SP = withSprites(PS), papa = chr(g, 'papa');
  papa.look.outfit = 0;
  const sofa = g.S.objects.find((o) => o.type === 'sofa');
  PS.Sim._internal.beginUse(g.S, papa, sofa.id, 0, true);
  const fy = PS.Loc.of(sofa).floorY(sofa.level), y = Math.round(papa.y), legTop = y - 6 + 2;
  assert.ok(fy - y >= 3, 'Sofa hat eine Sitzhöhe');
  SP.log.length = 0;
  drawOne(PS, g.S, papa);
  const legs = SP.log.filter((l) => l.name.startsWith('fig.bein.'));
  const n = Math.min(6 + 2, fy - 1 - legTop);
  assert.deepStrictEqual(legs.map((l) => [l.name, l.y, l.flip]), [['fig.bein.sitz.' + n + '.hose', legTop, true], ['fig.bein.sitz.' + n + '.hose', legTop, false]]);
  assert.ok(legTop + n > y && legTop + n < fy, 'Füße hängen unter der Sitzfläche, aber über dem Boden');
  assert.ok(!SP.log.some((l) => l.name.startsWith('fig.schatten')));
  // am Boden sitzen (floor): kurze Sitzbeine bis zum Fußpunkt
  pose(papa, 'floor');
  papa.y = fy;
  SP.log.length = 0;
  drawOne(PS, g.S, papa);
  assert.deepStrictEqual(SP.log.filter((l) => l.name.startsWith('fig.bein.')).map((l) => l.name), ['fig.bein.sitz.4.hose', 'fig.bein.sitz.4.hose']);
});

test('Getragenes über der Ortsleiste (PS.UI.carried, A.drawCarried) und weicher Schein A.glowSoft', () => {
  const g = H.game({ seed: 2 });
  const PS = g.PS, mama = chr(g, 'mama');
  assert.strictEqual(PS.UI.carried(), null);
  PS.Sim.Cmd.pickUp(g.S, mama);
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, H.VIEW);
  cc.reset();
  PS.Art.drawCarried(g.S, H.VIEW, { kind: 'char', e: mama });
  assert.ok(cc.counts.fillRect + (cc.counts.drawImage || 0) > 0, 'gehaltene Figur wird gezeichnet');
  cc.reset();
  PS.Art.glowSoft(50, 50, 12, 8, '#ffe9a8', 0.5);
  assert.ok(cc.counts.fillRect > 0 && cc.counts.nan === 0 && cc._alpha === 1);
});
