// Grundhaus in der Registry (Spur A, Teilschritt A1, 02 §4.2/§4.5/§4.8): Möbel als Typen, Tags, Tipp-Bibliothek,
// Sonderregeln beim Benutzen, Effekte der Posen, Zimmerlicht, Schaukelsitz als Laufzeitfeld, Ereignisse,
// Quarantäne von Pack-Typen. Offline:  npm test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const H = require('../helpers/kern');

const plain = (x) => JSON.parse(JSON.stringify(x));
const quiet = { log() {}, warn() {}, error: console.error };
const near = (a, b, eps) => Math.abs(a - b) <= (eps || 1e-6);

// Klänge und Radio-Musik mitschreiben (unter Node sind die Ton-Haken still). Radio: seit A5 über die Schleife
// PS.Sim.loop('radio') → PS.audio.loop (Spur C), ohne Schleifen über PS.hooks.radio; beides zählt.
function listen(PS) {
  const log = { sfx: [], radio: [] };
  PS.hooks.sfx = (name) => { log.sfx.push(name); };
  PS.hooks.radio = (on) => { log.radio.push(!!on); };
  PS.audio.loop = (name, on) => { if (name === 'radio') log.radio.push(!!on); return name === 'radio'; };
  return log;
}
const obj = (g, id) => g.PS.Sim.findObj(g.S, id);
const chr = (g, id) => g.PS.Sim.findChar(g.S, id);
const count = (S, kind) => S.particles.filter((p) => p.kind === kind).length;
const newObj = (id, type, level, x) => ({ id, type, level, x, state: { on: false, t: 0, open: 0, wiggle: 0, v: 0 } });

// Spiel mit einem zusätzlichen Probe-Pack (registriert vor dem Aktivieren)
function probeGame(def, opts) {
  opts = opts || {};
  const PS = H.load({ activate: false, console: opts.console });
  PS.Packs.register(Object.assign({ id: 'probe', version: 1, coreApi: 1 }, def));
  PS.Packs.activate({ strict: opts.strict !== false });
  PS.U.seed(opts.seed || 1);
  const S = PS.Sim.newState();
  PS.state = S;
  return { PS, S };
}
const box = (more) => Object.assign({ w: 12, h: 10, draw(x, y, w, h) { this.drawn = (this.drawn || 0) + 1; } }, more || {});

const GRUNDHAUS_TYPEN = ['fridge', 'stove', 'table', 'sofa', 'tv', 'toybox', 'radio', 'bookshelf', 'lamp', 'plant',
  'coatrack', 'bed_double', 'bed_kid', 'wardrobe', 'easel', 'rockinghorse', 'minihouse', 'tub', 'toilet', 'sink',
  'swing', 'sandbox', 'tree', 'bush', 'flowers', 'mailbox', 'window', 'picture', 'mirror', 'ceilinglamp'];

test('Alle Möbel des Grundhauses stehen in PS.R.types und gehören dem Pack grundhaus; PS.TYPES ist derselbe Verweis', () => {
  const g = H.game();
  const PS = g.PS;
  assert.strictEqual(PS.TYPES, PS.R.types);
  const owned = Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === 'grundhaus');
  assert.deepStrictEqual(plain(owned), GRUNDHAUS_TYPEN);
  // das Körbchen gehört seit R-Ende zum Kernpack katze (02 §3)
  for (const o of g.S.objects) assert.strictEqual(PS.Packs.owner('types', o.type), o.type === 'catbed' ? 'katze' : 'grundhaus', o.id);
  for (const n of owned) {
    const t = PS.R.types[n];
    assert.strictEqual(typeof t.draw, 'function', n + ': draw');
    assert.ok(Array.isArray(t.tags) && t.tags.length, n + ': Tags');
    assert.ok(['innen', 'aussen', 'beides'].includes(t.place), n + ': place');
    assert.ok(typeof t.tap === 'function' || PS.R.taps[t.tap], n + ': tap ' + t.tap);
    if (t.skill != null) assert.match(t.skill, /^[a-z]+$/, n + ': skill (KW10)');
    if (t.catalog) assert.ok(t.catalog.price == null && t.movable, n + ': Katalog ohne Preis, nur Bewegliches');
  }
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.id + ': ' + e.msg), []);
});

test('Tags: andere Packs finden Grundhaus-Möbel ohne Typnamen (PS.World.hasTag), skill zählt als Tag', () => {
  const PS = H.game().PS;
  const W = PS.World;
  const typesWith = (tag) => Object.keys(PS.R.types).filter((n) => W.hasTag(n, tag));
  const want = {
    herd: ['stove'], tisch: ['table'], bett: ['bed_double', 'bed_kid'], sofa: ['sofa'], spiegel: ['mirror'],
    wanne: ['tub'], kuehlschrank: ['fridge'], fernseher: ['tv'], radio: ['radio'], tierbett: ['catbed'],
    kleiderschrank: ['wardrobe'], staffelei: ['easel'], schaukel: ['swing'],
    lampe: ['lamp', 'ceilinglamp'], toilette: ['toilet'], waschbecken: ['sink'], fenster: ['window'],
  };
  for (const tag of Object.keys(want)) assert.deepStrictEqual(plain(typesWith(tag)), want[tag], tag);
  assert.deepStrictEqual(plain(typesWith('skill:malen')), ['easel']);
  assert.deepStrictEqual(plain(typesWith('skill:kochen')), ['stove']);
  const sofa = { type: 'sofa' };
  assert.ok(W.hasTag(sofa, 'sitzen') && !W.hasTag(sofa, 'bett') && !W.hasTag({ type: 'gibtsnicht' }, 'sofa'));
  assert.ok(!W.hasTag('easel', 'skill:kochen'));
});

test('Tipp-Bibliothek: Kern liefert wiggle/open/toggle/light/sparkle, das Grundhaus die übrigen Arten aus 03 §5.1', () => {
  const PS = H.game().PS;
  for (const n of ['wiggle', 'open', 'toggle', 'light', 'sparkle']) assert.strictEqual(PS.Packs.owner('taps', n), 'kern', n);
  for (const n of ['paint', 'rock', 'lights', 'flush', 'water', 'push', 'dig', 'shake', 'bloom', 'letter', 'curtain']) {
    assert.strictEqual(PS.Packs.owner('taps', n), 'grundhaus', n);
  }
});

// Objekt → was nach dem Antippen gilt: Zustand, Klänge (in Reihenfolge), Partikel je Art
const TAPS = [
  ['kuehlschrank', { open: 1.6 }, ['fridge']],
  ['spielkiste', { open: 1.6 }, ['toys'], { toy: 4 }],
  ['fernseher', { on: true }, ['tv_on']],
  ['herd', { on: true }, ['stove']],
  ['badewanne', { on: true }, ['splash'], { bubble: 5 }],
  ['stehlampe', { on: true }, ['lamp']],
  ['deckenlampe_kueche', { on: true }, ['lamp']],
  ['kleiderschrank', { open: 1.6 }, ['door']],
  ['staffelei', {}, ['paint'], { paint: 4 }],
  ['schaukelpferd', { wiggle: 2 }, ['rock']],
  ['puppenhaus', { on: true }, ['sparkle'], { sparkle: 4 }],
  ['toilette', {}, ['flush'], { bubble: 4 }],
  ['waschbecken', { open: 1.5 }, ['wash']],
  ['schaukel', { v: 1 }, ['swing']],
  ['sandkasten', {}, ['dig'], { sand: 7 }],
  ['baum', { wiggle: 1.5 }, ['leaves'], { leaf: 6 }],
  ['blumen_links', { wiggle: 1.5 }, ['pop'], { flower: 3 }],
  ['briefkasten', { open: 1.6 }, ['letter'], { letter: 1 }],
  ['kuechenfenster', { on: true }, ['tap']],
  ['spiegel', {}, ['sparkle'], { sparkle: 5 }],
  ['sofa', { wiggle: 1 }, ['tap']],
  ['katzenkorb', { wiggle: 1 }, ['tap']],
];

test('Antippen: jede Reaktion wie vor A1 (Zustand, Klang, Partikel) und Ereignis objectTapped', () => {
  for (const [id, state, sounds, parts] of TAPS) {
    const g = H.game({ seed: 5 });
    const log = listen(g.PS);
    const tapped = [];
    g.PS.on('objectTapped', (e) => tapped.push(e.o.id));
    const o = obj(g, id);
    const v0 = o.state.v;
    g.PS.Sim.Cmd.tapObj(g.S, o);
    for (const k of Object.keys(state)) assert.strictEqual(o.state[k], state[k], id + '.' + k);
    assert.deepStrictEqual(log.sfx, sounds, id + ': Klänge');
    for (const kind of Object.keys(parts || {})) assert.strictEqual(count(g.S, kind), parts[kind], id + ': ' + kind);
    if (!parts) assert.strictEqual(g.S.particles.length, 0, id + ': keine Partikel');
    if (id === 'staffelei') assert.notStrictEqual(o.state.v, v0, 'neues Bild');
    assert.deepStrictEqual(tapped, [id]);
  }
});

test('Antippen: zweites Mal schaltet aus, mit eigenem Klang; das Radio schaltet die Musik', () => {
  const g = H.game();
  const log = listen(g.PS);
  for (const id of ['fernseher', 'herd', 'badewanne', 'radio']) for (let i = 0; i < 2; i++) g.PS.Sim.Cmd.tapObj(g.S, obj(g, id));
  assert.deepStrictEqual(log.sfx, ['tv_on', 'tv_off', 'stove', 'tap', 'splash', 'tap', 'tap', 'tap']);
  assert.strictEqual(count(g.S, 'bubble'), 5, 'Schaum nur beim Einschalten');
  assert.deepStrictEqual(log.radio, [true, false]);
  for (const id of ['fernseher', 'herd', 'badewanne', 'radio']) assert.strictEqual(obj(g, id).state.on, false, id);
});

test('Pack-Typen: eigene tap-Funktion bekommt (S, o, r) mit Mitte; Name aus der Bibliothek; Unbekanntes wackelt', () => {
  const calls = [];
  const { PS, S } = probeGame({
    types: {
      'probe:knopf': box({ tap(S2, o, r) { calls.push([S2 === S, o.id, r.x, r.w, r.cx]); } }),
      'probe:tuer': box({ tap: 'open' }),
      'probe:klick': box({ tap: 'probe:klack' }),
      'probe:quatsch': box({ tap: 'gibtsnicht' }),
      'probe:ohne': box(),
    },
    taps: { 'probe:klack'(S2, o) { o.state.v = 0.75; } },
  });
  const objs = ['knopf', 'tuer', 'klick', 'quatsch', 'ohne'].map((n, i) => newObj(n, 'probe:' + n, 0, 400 + i * 14));
  S.objects.push(...objs);
  for (const o of objs) PS.Sim.Cmd.tapObj(S, o);
  assert.deepStrictEqual(calls, [[true, 'knopf', 400, 12, 406]]);
  assert.strictEqual(objs[1].state.open, 1.6);
  assert.strictEqual(objs[2].state.v, 0.75);
  assert.strictEqual(objs[3].state.wiggle, 1);
  assert.strictEqual(objs[4].state.wiggle, 1);
});

test('Benutzen: Tür auf (Kühlschrank, Schrank), Radio-Musik an, Herd und Wanne gehen aus, sobald sie frei sind', () => {
  const g = H.game({ seed: 2 });
  const log = listen(g.PS);
  const I = g.PS.Sim._internal;
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => chr(g, id));
  I.beginUse(g.S, mama, 'kuehlschrank', 0);
  assert.strictEqual(obj(g, 'kuehlschrank').state.open, 1.4);
  I.beginUse(g.S, papa, 'kleiderschrank', 0);
  assert.strictEqual(obj(g, 'kleiderschrank').state.open, 1.4);
  I.beginUse(g.S, kind, 'radio', 0);
  assert.ok(obj(g, 'radio').state.on);
  assert.deepStrictEqual(log.radio, [true]);
  for (const id of ['herd', 'badewanne']) {
    const c = id === 'herd' ? mama : papa;
    I.beginUse(g.S, c, id, 0);
    assert.ok(obj(g, id).state.on, id + ' an');
    assert.ok(g.PS.Sim.occupied(obj(g, id)));
    I.finishUse(g.S, c, true);
    assert.strictEqual(obj(g, id).state.on, false, id + ' aus');
  }
  // Grundhaus: nach dem Laden aus (Spielstand liest resetOnLoad, Kern-Wunsch an Spur B)
  assert.deepStrictEqual(plain(g.PS.R.types.stove.resetOnLoad), { on: false });
  assert.deepStrictEqual(plain(g.PS.R.types.tub.resetOnLoad), { on: false });
});

test('Benutzen: Sofa mit laufendem Fernseher doppelt so lustig, Tanzen ohne Radio halb so lustig', () => {
  const gain = (setup) => {
    const g = H.game({ seed: 3 });
    const c = setup(g);
    const before = c.needs.fun;
    for (let i = 0; i < 10; i++) g.PS.Sim.tickOnce(g.S, 0.1, 0.1);
    assert.strictEqual(c.mode, 'use');
    return c.needs.fun - before;
  };
  const sofa = (tvOn) => (g) => {
    const papa = chr(g, 'papa');
    papa.needs.fun = 20;
    obj(g, 'fernseher').state.on = tvOn;
    g.PS.Sim._internal.beginUse(g.S, papa, 'sofa', 0);
    return papa;
  };
  assert.ok(near(gain(sofa(false)), 7), 'Sofa allein: 7/s');
  assert.ok(near(gain(sofa(true)), 14), 'Sofa mit Fernseher: 14/s');
  const radio = (off) => (g) => {
    const kind = chr(g, 'kind');
    kind.needs.fun = 20;
    g.PS.Sim._internal.beginUse(g.S, kind, 'radio', 0);
    if (off) g.PS.Sim.Cmd.tapObj(g.S, obj(g, 'radio'));
    return kind;
  };
  assert.ok(near(gain(radio(false)), 10), 'Radio an: 10/s');
  assert.ok(near(gain(radio(true)), 5), 'Radio aus: 5/s');
});

test('Effekte beim Benutzen: fx der Pose (Takt every), use.fx des Typs geht vor, ohne fx 2 s Pause', () => {
  const PS = H.game().PS;
  const every = {};
  for (const n of Object.keys(PS.R.poses)) if (PS.Packs.owner('poses', n) === 'grundhaus') every[n] = PS.R.poses[n].fx ? PS.R.poses[n].fx.every : null;
  assert.deepStrictEqual(every, { lie: 3.2, eat: 1.5, sit_eat: 1.5, cook: 1.8, bath: 1.6, swing: 1.4, dig: 1.2, paint: 1.6,
    ride: 1.2, play: 2.2, dance: 1, wash: 1.4, read: 3, sit: null, floor: null, hidden: null });
  assert.strictEqual(PS.R.types.tv.use.fx.every, 4);

  // Herd: Dampf über dem Topf (Mitte des Herds, 3 px über ihm), danach im Takt 1,8 s
  const g = H.game({ seed: 4 });
  const mama = chr(g, 'mama'), herd = obj(g, 'herd');
  g.PS.Sim._internal.beginUse(g.S, mama, 'herd', 0);
  for (let i = 0; i < 7; i++) g.PS.Sim.tickOnce(g.S, 0.1, 0.1);
  const steam = g.S.particles.filter((p) => p.kind === 'steam');
  assert.strictEqual(steam.length, 2);
  for (const p of steam) assert.ok(Math.abs(p.x - (herd.x + 9)) <= 3.5 && p.y < g.PS.W.FLOOR_Y[0] - 19, JSON.stringify(p));
  assert.ok(near(mama.use.fxT, 1.8, 0.11));

  // Pack-Pose und Typ-Effekt
  const runs = { pose: 0, typ: 0 };
  const use = { need: 'fun', rate: 5, dur: 30, pose: 'probe:huepfen', slots: [6] };
  const p = probeGame({
    poses: { 'probe:huepfen': { fx: { every: 0.5, run(S, c, o) { runs.pose++; assert.strictEqual(o.id, c.use.objId); } } } },
    types: {
      'probe:trampolin': box({ use }),
      'probe:wippe': box({ use: Object.assign({}, use, { fx: { every: 0.25, run() { runs.typ++; } } }) }),
      'probe:matte': box({ use: Object.assign({}, use, { pose: 'probe:gibtsnicht' }) }),
    },
  });
  p.S.objects.push(newObj('tr', 'probe:trampolin', 0, 420), newObj('wi', 'probe:wippe', 0, 450), newObj('ma', 'probe:matte', 0, 470));
  const [a, b, c] = p.S.chars;
  p.PS.Sim._internal.beginUse(p.S, a, 'tr', 0);
  p.PS.Sim._internal.beginUse(p.S, b, 'wi', 0);
  p.PS.Sim._internal.beginUse(p.S, c, 'ma', 0);
  // 3 s in Schritten zu 0,1 s; der Takt wird je Schritt geprüft (every 0,5 → alle 0,5–0,6 s, wie vor A1)
  for (let i = 0; i < 30; i++) p.PS.Sim.tickOnce(p.S, 0.1, 0.1);
  assert.ok(runs.pose >= 4 && runs.pose <= 6, 'Pose: ' + runs.pose);
  assert.ok(runs.typ >= 8 && runs.typ <= 11, 'Typ: ' + runs.typ);
  assert.ok(c.use.fxT > 0 && c.use.fxT <= 2, 'ohne fx: 2 s');
});

test('Zimmerlicht über type.light: Stehlampe, Deckenlampe und Pack-Lampe; getragen und ohne light nicht', () => {
  const g = H.game();
  const lit = (room) => g.PS.Sim.roomLit(g.S, room);
  assert.ok(!lit('wohnen') && !lit('kinder'));
  obj(g, 'stehlampe').state.on = true;
  assert.ok(lit('wohnen') && !lit('flur'));
  obj(g, 'stehlampe').held = true;
  assert.ok(!lit('wohnen'), 'getragen');
  obj(g, 'deckenlampe_kinder').state.on = true;
  assert.ok(lit('kinder') && !lit('eltern'));

  const p = probeGame({ types: { 'probe:laterne': box({ light: 'room' }), 'probe:kerze': box() } });
  const laterne = newObj('la', 'probe:laterne', 0, 60), kerze = newObj('ke', 'probe:kerze', 1, 60);
  p.S.objects.push(laterne, kerze);
  laterne.state.on = kerze.state.on = true;
  assert.ok(p.PS.Sim.roomLit(p.S, 'kueche'));
  assert.ok(!p.PS.Sim.roomLit(p.S, 'eltern'), 'ohne light kein Zimmerlicht');
});

test('Schaukel: schwingt, solange sie belegt ist, dann aus; ihr Sitz ist ein Laufzeitfeld, Zeichnen ändert den Zustand nicht', () => {
  const g = H.game({ seed: 6 });
  const kind = chr(g, 'kind'), schaukel = obj(g, 'schaukel');
  g.PS.Sim._internal.beginUse(g.S, kind, 'schaukel', 0);
  g.PS.Sim.tickOnce(g.S, 0.1, 0.1);
  assert.strictEqual(schaukel.state.v, 1);
  const before = g.dump();
  g.draw('state');
  assert.strictEqual(g.dump(), before, 'Zeichnen ändert den Zustand nicht');
  assert.ok(typeof schaukel._seatX === 'number' && typeof schaukel._seatY === 'number');
  assert.ok(!('seatX' in schaukel.state) && !before.includes('seatX'));
  g.PS.Sim._internal.finishUse(g.S, kind, true);
  for (let i = 0; i < 20; i++) g.PS.Sim.tickOnce(g.S, 0.1, 0.1);
  assert.ok(near(schaukel.state.v, 0.5, 0.01), 'nach 2 s halb ausgeschwungen: ' + schaukel.state.v);
});

test('Ereignisse beim Benutzen: objectUseStart, objectUseEnd mit t und interrupted, danach Übung (skill)', () => {
  const g = H.game({ seed: 7 });
  const seen = [];
  g.PS.on('objectUseStart', (e) => seen.push(['start', e.c.id, e.o.id, e.slot]));
  g.PS.on('objectUseEnd', (e) => seen.push(['end', e.c.id, e.o.id, e.slot, e.interrupted, Math.round(e.t * 10) / 10]));
  g.PS.on('practice', (e) => seen.push(['practice', e.c.id, e.skill, Math.round(e.seconds * 10) / 10]));
  const kind = chr(g, 'kind');
  g.PS.Sim._internal.beginUse(g.S, kind, 'staffelei', 0);
  for (let i = 0; i < 20; i++) g.PS.Sim.tickOnce(g.S, 0.1, 0.1);
  g.PS.Sim.Cmd.pickUp(g.S, kind);
  assert.deepStrictEqual(seen, [['start', 'kind', 'staffelei', 0], ['end', 'kind', 'staffelei', 0, true, 2], ['practice', 'kind', 'malen', 2]]);
});

test('Katze: Körbchen über das Tag tierbett, auch ein Pack-Körbchen', () => {
  const g = H.game();
  const cat = g.PS.Pets.find(g.S, 'katze'), korb = obj(g, 'katzenkorb');
  const r = g.PS.W.objRect(korb);
  g.PS.Sim.Cmd.pickUp(g.S, cat);
  g.PS.Sim.Cmd.hold(g.S, cat, r.x + 8, r.y);
  g.PS.Sim.Cmd.drop(g.S, cat, r.x + 8, r.y);
  assert.ok(cat.dropBed && cat.x === korb.x + 8 && cat.level === korb.level);

  const p = probeGame({ types: { 'probe:kissen': box({ w: 20, tags: ['tierbett'] }) } });
  const kissen = newObj('ki', 'probe:kissen', 1, 250);
  p.S.objects.push(kissen);
  const rk = p.PS.W.objRect(kissen);
  const pk = p.PS.Pets.find(p.S, 'katze');
  p.PS.Sim.Cmd.pickUp(p.S, pk);
  p.PS.Sim.Cmd.drop(p.S, pk, rk.x + 10, rk.y + 2);
  assert.ok(pk.dropBed && pk.x === 260 && pk.level === 1);
});

test('Quarantäne: kaputter Pack-Typ wird grau gezeichnet, wackelt beim Antippen und ist nicht benutzbar', () => {
  const broken = () => { throw new Error('kaputt'); };
  let cur = null;   // PS des Spiels, das gerade zeichnet
  const drawBroken = () => { cur.Art.g().globalAlpha = 0.25; throw new Error('kaputt'); };
  const def = { types: { 'probe:kiste': box({ tap: broken, draw: drawBroken, use: { need: 'fun', rate: 5, dur: 5, pose: 'sit', slots: [6] } }) } };
  const p = probeGame(def, { strict: false, console: quiet });
  cur = p.PS;
  const kiste = newObj('k', 'probe:kiste', 0, 420);
  p.S.objects.push(kiste);
  for (let i = 0; i < 3; i++) p.PS.Sim.Cmd.tapObj(p.S, kiste);
  assert.ok(p.PS.Packs.blocked('probe'), 'nach 3 Fehlern in Quarantäne');
  p.PS.Sim.Cmd.tapObj(p.S, kiste);
  assert.strictEqual(kiste.state.wiggle, 1, 'wackelt statt der kaputten Reaktion');
  const cc = p.PS.Debug.countingContext({ log: true });
  p.PS.Art.begin(cc, H.VIEW);
  p.PS.Art.drawObject(p.S, kiste, false);
  assert.strictEqual(cc.counts.fillRect, 2, 'graue Kiste');
  assert.ok(cc.log[1].includes(p.PS.C.grey));
  assert.strictEqual(p.PS.Sim.Cmd.use(p.S, p.S.chars[0], kiste), false, 'nicht benutzbar');

  // strikter Modus (Tests, #smoke): der erste Fehler wird geworfen, mit Pack-Namen
  const s = probeGame(def);
  const k2 = newObj('k', 'probe:kiste', 0, 420);
  s.S.objects.push(k2);
  assert.throws(() => s.PS.Sim.Cmd.tapObj(s.S, k2), /\[probe\] tap: kaputt/);
  cur = s.PS;
  const cc2 = s.PS.Debug.countingContext();
  s.PS.Art.begin(cc2, H.VIEW);
  assert.throws(() => s.PS.Art.drawObject(s.S, k2, false), /\[probe\] draw: kaputt/);
  assert.strictEqual(cc2.globalAlpha, 1, 'Alpha nach dem Fehler zurückgesetzt');
});

test('Kerndateien von Spur A nennen keine Typnamen mehr (Abnahme A1: grep "type === \'")', () => {
  const files = ['03-kern-inhalt', '20-sim', '21-autonomie', '24-welt', '25-dinge', '27-zustaende', '40-art', '41-figuren'];
  for (const f of files) {
    const src = fs.readFileSync(path.join(H.ROOT, 'src', 'core', f + '.js'), 'utf8');
    assert.ok(!src.includes("type === '"), f + '.js enthält "type === \'"');
    assert.ok(!/PS\.TYPES\[/.test(src), f + '.js liest PS.TYPES statt PS.R.types');
  }
});
