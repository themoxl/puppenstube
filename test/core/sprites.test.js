// HD-Sprites zur Laufzeit (plan/04 §5, Paket H1-B): PS.ArtData (fromAseprite, add), PS.Sprites (Index, draw mit
// Anker/Halbpixel/Spiegeln, anim, nine, recolor, ramp = tools/pixel makeRamp, load unter Node), Objekt-Pfad
// type.sprite mit Rückfall auf draw, Ortsbild backdropSprite, Partikel- und Himmelsbilder, Validierung.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('url');
const H = require('../helpers/kern');

// Werte aus dem vm-Kontext haben eigene Prototypen: über JSON vergleichen
const J = (v) => JSON.parse(JSON.stringify(v));
const eq = (a, b, m) => assert.deepStrictEqual(J(a), J(b), m);

// Zeichen-Rekorder: drawImage/fillRect/setTransform mit Argumenten
function recorder() {
  const calls = [];
  return {
    calls, canvas: { width: 0, height: 0 }, fillStyle: '#000', globalAlpha: 1, imageSmoothingEnabled: false,
    globalCompositeOperation: 'source-over',
    drawImage(...a) { calls.push(['I', a[0] && a[0].name].concat(a.slice(1))); },
    fillRect(x, y, w, h) { calls.push(['R', x, y, w, h, this.fillStyle, this.globalAlpha]); },
    setTransform(...a) { calls.push(['T'].concat(a)); },
    clearRect() {}, save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, fill() {}, rect() {},
    moveTo() {}, lineTo() {}, arc() {}, closePath() {}, stroke() {},
  };
}
const images = (r) => r.calls.filter((c) => c[0] === 'I');

// kleines Blatt im Aseprite-Hash-Format (wie tools/pixel/sheet.mjs)
function sheet(frames, extra) {
  const f = {};
  let x = 0;
  const names = Object.keys(frames);
  for (const n of names) {
    const [w, h] = frames[n];
    f[n] = { frame: { x, y: 0, w, h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w, h }, sourceSize: { w, h }, duration: 100 };
    x += w + 1;
  }
  return { frames: f, meta: Object.assign({ app: 'test', image: 'probe.png', size: { w: x, h: 64 }, frameTags: [], slices: [] }, extra || {}) };
}

function spiel(defs, art) {
  const PS = H.load({ activate: false, art: false });
  for (const d of defs || []) PS.Packs.register(d);
  for (const [pack, json, opts] of art || []) PS.ArtData.add(pack, PS.ArtData.fromAseprite(json, opts));
  PS.Packs.activate({ strict: true });
  PS.U.seed(7);
  PS.state = PS.Sim.newState();
  return { PS, S: PS.state };
}

test('fromAseprite: Frame-Tupel, Tags (vorwärts, rückwärts, pingpong), Pivot aus Frame- und anchor-Slices, griff, 9-Teilung', () => {
  const { PS } = spiel();
  const beispiel = require(path.join(H.ROOT, 'test/fixtures/art/beispiel/art/beispiel.json'));
  const d = PS.ArtData.fromAseprite(beispiel);
  eq(d.f.sofa, [0, 0, 0, 72, 34, 0, 0, 72, 34, 0, 34, 100], 'ohne Slice: unten links (0, h)');
  eq(d.f['p.funkeln.1'].slice(9), [6, 6, 120], 'Slice mit Frame-Namen (sheet.mjs)');
  eq(d.tags['p.funkeln'], ['p.funkeln.0', 'p.funkeln.1', 'p.funkeln.2']);
  eq(d.pages[0], { width: 72, height: 47, name: 'beispiel.png', fake: true });
  eq(d.lazy, [0]);

  const j = sheet({ a: [8, 8], b: [8, 8], c: [8, 8], 'item.x:loeffel': [6, 10], 'ui.panel': [12, 12] }, {
    frameTags: [{ name: 'r', from: 0, to: 2, direction: 'reverse' }, { name: 'p', from: 0, to: 2, direction: 'pingpong' }],
    slices: [
      { name: 'anchor', keys: [{ frame: 1, bounds: { x: 0, y: 0, w: 8, h: 8 }, pivot: { x: 4, y: 7 } }] },
      { name: 'griff', keys: [{ frame: 3, bounds: { x: 1, y: 2, w: 4, h: 4 }, pivot: { x: 1, y: 1 } }] },
      { name: 'ui.panel', keys: [{ frame: 4, bounds: { x: 0, y: 0, w: 12, h: 12 }, center: { x: 4, y: 4, w: 4, h: 4 } }] },
    ],
  });
  const e = PS.ArtData.fromAseprite(j);
  eq(e.tags.r, ['c', 'b', 'a']);
  eq(e.tags.p, ['a', 'b', 'c', 'b']);
  eq(e.f.a.slice(9, 11), [0, 8], 'vor dem ersten anchor-Key: Standard');
  eq(e.f.b.slice(9, 11), [4, 7]);
  eq(e.f.c.slice(9, 11), [4, 7], 'anchor gilt weiter (wie Aseprite)');
  eq(e.grip['item.x:loeffel'], [2, 3], 'Pivot zählt ab bounds');
  eq(e.nine['ui.panel'], [4, 4, 4, 4]);
  const ort = PS.ArtData.fromAseprite(sheet({ 'ort.probe': [40, 20] }));
  eq(ort.lazy, [1], 'Ortsblatt wird erst bei Bedarf dekodiert');
});

test('Index: nur aktive Packs (kern immer), später gewinnt; has/size/frame; load unter Node sofort fertig', async () => {
  const defs = [{ id: 'probe', version: 1, coreApi: 1 }, { id: 'aus', version: 1, coreApi: 1 }];
  const PS = H.load({ activate: false, art: false });
  for (const d of defs) PS.Packs.register(d);
  PS.ArtData.add('kern', PS.ArtData.fromAseprite(sheet({ 'icon.probe': [14, 14], doppelt: [4, 4] })));
  PS.ArtData.add('probe', PS.ArtData.fromAseprite(sheet({ 'probe:x': [8, 6], doppelt: [6, 6] })));
  PS.ArtData.add('aus', PS.ArtData.fromAseprite(sheet({ 'aus:y': [8, 8] })));
  PS.Packs.activate({ strict: true, exclude: ['aus'] });
  const Sp = PS.Sprites;
  assert.strictEqual(PS.RES, 2);
  assert.ok(Sp.has('icon.probe') && Sp.has('probe:x'));
  assert.ok(!Sp.has('aus:y'), 'abgeschaltetes Pack trägt nichts bei');
  eq(Sp.size('doppelt'), { w: 6, h: 6 }, 'später gewinnt');
  assert.strictEqual(Sp.frame('probe:x').pack, 'probe');
  assert.strictEqual(Sp.frame('nix'), null);
  const st = await Sp.load({ loc: 'zuhause' });
  assert.ok(Sp.ready(1) && Sp.ready(2));
  assert.strictEqual(st.pages, 2, 'nur Seiten aktiver Packs');
  assert.strictEqual(st.decoded, 2);
  eq(Sp.names('icon.'), ['icon.probe']);
});

test('draw: ein drawImage, Anker unten links bzw. Pivot, Halbpixel, Spiegeln, alpha; fehlend → nichts + missing', () => {
  const j = sheet({ kiste: [20, 12], fig: [10, 20], 'p.x': [6, 6] }, {
    slices: [{ name: 'fig', keys: [{ frame: 1, bounds: { x: 0, y: 0, w: 10, h: 20 }, pivot: { x: 3, y: 19 } }] }],
  });
  const { PS } = spiel([], [['kern', j]]);
  const Sp = PS.Sprites, r = recorder();
  assert.ok(Sp.draw(r, 'kiste', 10, 30));
  eq(images(r)[0], ['I', 'probe.png', 0, 0, 20, 12, 10, 24, 10, 6], 'Pixel (0, 2h) auf (x, y), Ziel w/2 × h/2');
  r.calls.length = 0;
  Sp.draw(r, 'kiste', 10.3, 30.74);
  eq(images(r)[0].slice(6, 8), [10.5, 24.5], 'Halbpixel-Raster');
  r.calls.length = 0;
  Sp.draw(r, 'fig', 50, 100);
  eq(images(r)[0].slice(2), [21, 0, 10, 20, 48.5, 90.5, 5, 10], 'Pivot (3, 19) auf den Fußpunkt');
  r.calls.length = 0;
  Sp.draw(r, 'fig', 50, 100, { flip: true });
  const f = images(r)[0];
  assert.strictEqual(f[1], 'probe.png~flip', 'gespiegelte Seite');
  eq(f.slice(2), [Sp.frame('fig').page.width - 21 - 10, 0, 10, 20, 46.5, 90.5, 5, 10], 'px′ = sw − px');
  r.calls.length = 0;
  Sp.draw(r, 'kiste', 10, 30, { flip: true });
  eq(images(r)[0].slice(6, 8), [10, 24], 'ohne Anker bleibt das Bild in seinem Rechteck');
  r.calls.length = 0;
  Sp.draw(r, 'p.x', 20, 20, { anchor: 'mitte' });
  Sp.draw(r, 'p.x', 20, 20, { anchor: 'oben' });
  eq(images(r).map((c) => c.slice(6, 8)), [[18.5, 18.5], [20, 20]]);
  r.globalAlpha = 0.5;
  Sp.draw(r, 'p.x', 0, 0, { alpha: 0.5 });
  assert.strictEqual(r.globalAlpha, 0.5, 'alpha zurückgesetzt');
  Sp.resetStats();
  assert.strictEqual(Sp.draw(r, 'gibts:nicht', 0, 0), false);
  eq(Sp.stats().missing, { 'gibts:nicht': 1 });
});

test('anim: Frame eines frameTags nach Zeit (Summe der Dauern, Schleife); ohne Tag der Name', () => {
  const j = sheet({ 'herd.an.0': [4, 4], 'herd.an.1': [4, 4], 'herd.an.2': [4, 4] }, { frameTags: [{ name: 'herd.an', from: 0, to: 2 }] });
  j.frames['herd.an.1'].duration = 200;
  const { PS } = spiel([], [['kern', j]]);
  const at = (t) => PS.Sprites.anim('herd.an', t);
  eq([0, 0.09, 0.1, 0.29, 0.3, 0.39, 0.4, 0.45].map(at),
    ['herd.an.0', 'herd.an.0', 'herd.an.1', 'herd.an.1', 'herd.an.2', 'herd.an.2', 'herd.an.0', 'herd.an.0']);
  assert.strictEqual(PS.Sprites.anim('herd.aus', 3), 'herd.aus');
});

test('nine: 9 Teile, Ecken in Originalgröße, Mitte gedehnt', () => {
  const j = sheet({ 'ui.panel': [12, 12] }, { slices: [{ name: 'ui.panel', keys: [{ frame: 0, bounds: { x: 0, y: 0, w: 12, h: 12 }, center: { x: 4, y: 4, w: 4, h: 4 } }] }] });
  const { PS } = spiel([], [['kern', j]]);
  const r = recorder();
  assert.ok(PS.Sprites.nine(r, 'ui.panel', 10, 10, 30, 20));
  const im = images(r);
  assert.strictEqual(im.length, 9);
  eq(im[0].slice(2), [0, 0, 4, 4, 10, 10, 2, 2], 'Ecke oben links');
  eq(im[4].slice(2), [4, 4, 4, 4, 12, 12, 26, 16], 'Mitte');
  eq(im[8].slice(2), [8, 8, 4, 4, 38, 28, 2, 2], 'Ecke unten rechts');
});

test('recolor: Schlüssel je Gruppe und Tabelle; unter Node protokolliert draw name@schlüssel; identify', () => {
  const { PS } = spiel([], [['kern', sheet({ 'fig.kopf.k10': [20, 18], 'fig.kopf.k9': [18, 16], sofa: [10, 10] })]]);
  const Sp = PS.Sprites, r = recorder();
  const map = Sp.rampMap('#f6d0b1', '#8d5a3b');
  assert.strictEqual(Object.keys(map).length, 5);
  const k = Sp.recolor('fig.kopf.k10', map);
  assert.match(k, /^fig\.kopf\.k10\|/);
  assert.strictEqual(Sp.recolor('fig.kopf.k10', Object.assign({}, map)), k, 'gleiche Tabelle, gleicher Schlüssel');
  assert.strictEqual(Sp.recolor('fig.kopf.k10', {}), null, 'nichts zu tun');
  Sp.draw(r, 'fig.kopf.k10', 0, 20, { pal: k });
  Sp.draw(r, 'sofa', 0, 20, { pal: k });
  const im = images(r);
  assert.strictEqual(im[0][1], 'probe.png@' + k);
  assert.strictEqual(im[1][1], 'probe.png', 'Frames außerhalb der Gruppe: Original');
  assert.strictEqual(Sp.stats().recolor, 1);
  // identify: Bild + Quell-Ecke → Name (für den Zähl-Kontext, H1-D)
  const f = Sp.frame('fig.kopf.k9');
  eq(Sp.identify(f.page, f.ax, f.ay), { name: 'fig.kopf.k9', pal: null, flip: false });
  Sp.invalidate('fig.');
  assert.strictEqual(Sp.stats().recolor, 0);
  Sp.draw(r, 'fig.kopf.k10', 0, 20, { pal: k });
  assert.strictEqual(images(r)[2][1], 'probe.png@' + k, 'verdrängte Variante entsteht neu');
});

test('ramp: gleich tools/pixel makeRamp (20 Farben)', async () => {
  const lib = await import(pathToFileURL(path.join(H.ROOT, 'tools/pixel/lib.mjs')).href);
  const { PS } = spiel();
  const cols = ['#c98b55', '#e5534b', '#f49ac1', '#f29b4a', '#f7d354', '#6cc46a', '#4fc0b5', '#5b9bd5', '#4a6fa5', '#a27ad8',
    '#cdbfe8', '#f6ead8', '#a3a3ad', '#b4e3ff', '#a3e3e4', '#7cc95a', '#8b5a3c', '#d9544d', '#f1d9b5', '#f6d0b1'];
  for (const c of cols) eq(PS.Sprites.ramp(c), Array.from(lib.makeRamp(c)), c);
});

test('Objekt-Pfad: sprite (Name/Funktion) zeichnet ein Bild + overlay; fehlt der Frame, läuft draw; Fehler → Quarantäne', () => {
  let drawn = 0, over = null;
  const draw = (x, y, w, h) => { drawn++; PS.Art.R(x, y, w, h, '#123456'); };
  const def = { id: 'probe', version: 1, coreApi: 1, types: {
    'probe:kiste': { w: 10, h: 6, sprite: 'probe:kiste', draw, overlay(x, y, w, h, s) { over = [x, y, w, h]; PS.Art.R2(x, y, 1, 1, '#ff0000'); } },
    'probe:herd': { w: 10, h: 6, sprite: (o) => (o.state.on ? 'probe:herd.an' : 'probe:herd.aus'), draw },
    'probe:nurbild': { w: 10, h: 6, sprite: 'probe:fehlt' },
    'probe:kaputt': { w: 10, h: 6, sprite() { throw new Error('bild kaputt'); }, draw },
  } };
  const { PS, S } = spiel([def], [['probe', sheet({ 'probe:kiste': [20, 12], 'probe:herd.an': [20, 12] })]]);
  const obj = (type, state) => ({ id: 'p_' + type, type, loc: 'zuhause', level: 0, x: 100, ext: {}, state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0 }, state) });
  const r = recorder();
  PS.Art.begin(r, H.VIEW);
  const o = obj('probe:kiste');
  const rect = PS.Loc.of(o).objRect(o);
  PS.Art.drawObject(S, o, false);
  assert.strictEqual(drawn, 0, 'sprite statt draw');
  eq(images(r)[0].slice(6), [rect.x, rect.y, 10, 6], 'deckt objRect ab');
  eq(over, [rect.x, rect.y, 10, 6]);
  r.calls.length = 0;
  PS.Art.drawObject(S, obj('probe:herd', { on: true }), false);
  assert.strictEqual(images(r).length, 1);
  PS.Art.drawObject(S, obj('probe:herd'), false);
  assert.strictEqual(drawn, 1, 'Frame probe:herd.aus fehlt → draw (Mischbetrieb)');
  r.calls.length = 0;
  PS.Sprites.resetStats();
  PS.Art.drawObject(S, obj('probe:nurbild'), false);
  assert.strictEqual(images(r).length, 0);
  assert.ok(r.calls.some((c) => c[0] === 'R' && c[5] === PS.C.grey), 'ohne Bild und draw: graue Kiste');
  eq(PS.Sprites.stats().missing, { 'probe:fehlt': 1 });
  assert.throws(() => PS.Art.drawObject(S, obj('probe:kaputt'), false), /bild kaputt/, 'strikt: wirft');
  PS.Packs.setStrict(false);
  r.calls.length = 0;
  PS.Art.drawObject(S, obj('probe:kaputt'), false);
  assert.ok(r.calls.some((c) => c[0] === 'R' && c[5] === PS.C.grey), 'Fehler: graue Kiste');
});

test('Objekt-Pfad (hd-int): spriteOpts/Objekt-Rückgabe spiegeln im Rechteck und versetzen samt overlay; false zeichnet nichts', () => {
  let over = null, drawn = 0;
  const draw = () => { drawn++; };
  const def = { id: 'probe', version: 1, coreApi: 1, types: {
    'probe:wagen': { w: 10, h: 6, sprite: 'probe:wagen', draw, spriteOpts: (o) => ({ flip: o.state.dir < 0, dx: o.state.weg || 0, dy: -(o.state.hop || 0) }),
      overlay(x, y) { over = [x, y]; } },
    'probe:anker': { w: 10, h: 6, sprite: (o) => ({ name: 'probe:anker', flip: o.state.dir < 0 }), draw },
    'probe:weg': { w: 10, h: 6, sprite: (o) => (o.state.on ? false : 'probe:wagen'), draw },
    'probe:wiese': { w: 10, h: 6, sprite: 'probe:wagen', spriteTheme: true, draw },
  } };
  const slice = { name: 'anchor', color: '#0000ffff', keys: [{ frame: 1, bounds: { x: 0, y: 0, w: 24, h: 14 }, pivot: { x: 2, y: 12 } }] };
  const { PS, S } = spiel([def], [['probe', sheet({ 'probe:wagen': [20, 12], 'probe:anker': [24, 14] }, { slices: [slice] })]]);
  const obj = (type, state) => ({ id: 'p_' + type, type, loc: 'zuhause', level: 0, x: 100, ext: {}, state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0 }, state) });
  const r = recorder();
  PS.Art.begin(r, H.VIEW);
  const zeichne = (type, state) => { r.calls.length = 0; const o = obj(type, state); PS.Art.drawObject(S, o, false); return { im: images(r), rect: PS.Loc.of(o).objRect(o) }; };
  // ohne Optionen: unten links, wie bisher
  let z = zeichne('probe:wagen', {});
  eq(z.im[0].slice(6), [z.rect.x, z.rect.y, 10, 6]);
  // Versatz (Halbpixel) samt overlay
  z = zeichne('probe:wagen', { weg: 3.5, hop: 1 });
  eq(z.im[0].slice(6), [z.rect.x + 3.5, z.rect.y - 1, 10, 6]);
  eq(over, [z.rect.x + 3.5, z.rect.y - 1]);
  // gespiegelt ohne Anker: dieselbe Stelle, gespiegelte Quelle
  const vor = zeichne('probe:wagen', {}).im[0], gesp = zeichne('probe:wagen', { dir: -1 }).im[0];
  eq(gesp.slice(6), vor.slice(6), 'bleibt im eigenen Rechteck');
  assert.notStrictEqual(gesp[1], vor[1], 'gespiegelte Seite');
  // mit Anker-Slice (Überhang 1 px links und rechts): gespiegelt liegt das Bild wieder genau über dem Rechteck
  const a0 = zeichne('probe:anker', {}), a1 = zeichne('probe:anker', { dir: -1 });
  eq(a0.im[0].slice(6), [a0.rect.x - 1, a0.rect.y, 12, 7]);
  eq(a1.im[0].slice(6), [a1.rect.x - 1, a1.rect.y, 12, 7]);
  // false: bewusst nichts, auch nicht draw und keine graue Kiste
  zeichne('probe:weg', { on: true });
  assert.strictEqual(r.calls.length, 0);
  assert.strictEqual(drawn, 0);
  // spriteTheme: Herbstgras färbt auch das Typ-Bild um (Variante je Frame)
  assert.strictEqual(zeichne('probe:wiese', {}).im[0][1], 'probe.png', 'Grundfarben: wie gemalt');
  assert.strictEqual(PS.Theme.set('probe', { gras: '#e8a33c' }), true);
  assert.ok(zeichne('probe:wiese', {}).im[0][1].indexOf('probe.png@probe:wagen|') === 0, 'Herbstgras');
  // Validierung: spriteOpts muss eine Funktion sein
  const P2 = H.load({ activate: false, art: false });
  P2.Packs.register({ id: 'falsch', version: 1, coreApi: 1, types: { 'falsch:a': { w: 4, h: 4, sprite: 'falsch:a', spriteOpts: { flip: true } } } });
  P2.Packs.activate({ console: { log() {}, warn() {}, error() {} } });
  assert.ok(!P2.Packs.has('falsch'));
});

test('Themenfarben (hd-int): Rampen aus tools/pixel (Gras, Laub, Boden, Dach) folgen der Jahreszeit, Grundfarben bleiben wie gemalt', async () => {
  const lib = await import(pathToFileURL(path.join(H.ROOT, 'tools', 'pixel', 'lib.mjs')).href);
  const { PS } = spiel([{ id: 'probe', version: 1, coreApi: 1 }], [['probe', sheet({ 'ort.probe': [8, 8] })]]);
  for (const [k, v] of Object.entries(PS.Render.PIXEL_RAMPS)) eq(v, lib.RAMPS[k], 'RAMPS.' + k + ' wie tools/pixel');
  const maps = [];
  const rc = PS.Sprites.recolor;
  PS.Sprites.recolor = (group, map) => { maps.push(J(map)); return rc(group, map); };
  // Sommer wie wetter (gras = Kernfarben): Gras bleibt, Laub (#5fb24a) färbt um, geteilte Töne bleiben Gras
  PS.Theme.set('probe', { gras: PS.C.grass, grasDunkel: PS.C.grassDark, grasHell: PS.C.grassLight, laub: '#5fb24a', laubDunkel: '#468f38', laubHell: '#86cf62' });
  PS.Render.themePal('ort.probe');
  let m = maps.pop();
  for (const c of lib.RAMPS.grass) assert.ok(!(c in m) || m[c] === c, 'Gras ' + c + ' bleibt');
  for (const c of lib.RAMPS.green) assert.ok(c in m && m[c] !== c, 'Laub ' + c + ' färbt um');
  assert.ok(m['#24553e'] && m['#24553e'] !== '#24553e', 'RAMPS.leaf dunkel folgt dem Laub');
  // Herbst: alle fünf Gras-Töne folgen
  PS.Theme.set('probe', { gras: '#a9b95c', grasDunkel: '#879845', grasHell: '#c7cf7c', laub: '#e8a33c' });
  PS.Render.themePal('ort.probe');
  m = maps.pop();
  for (const c of lib.RAMPS.grass) assert.ok(m[c] && m[c] !== c, 'Herbstgras ' + c);
  assert.strictEqual(m[lib.RAMPS.grass[2]], '#a9b95c');
  assert.strictEqual(m[lib.RAMPS.grass[1]], '#879845');
  // ohne Themenfarben: keine Umfärbung
  PS.Theme.clear('probe');
  assert.strictEqual(PS.Render.themePal('ort.probe'), null);
});

test('Render: Welt-Transformation RES (2×), UI ebenfalls; Spiel ohne Bilder zeichnet wie bisher (keine drawImage)', () => {
  const { PS, S } = spiel();
  const r = recorder();
  PS.Render.frame(r, S, { camX: 30, viewW: 352, H: 230, extra: 14 });
  const T = r.calls.filter((c) => c[0] === 'T');
  eq(T[1], ['T', 2, 0, 0, 2, -60, 28], 'Welt: setTransform(RES, 0, 0, RES, −RES·camX, RES·extra)');
  eq(T[T.length - 1], ['T', 2, 0, 0, 2, 0, 0], 'UI: setTransform(RES, …, 0, 0)');
  assert.strictEqual(images(r).filter((c) => c[1] !== undefined).length, 0, 'ohne Bilddaten keine Sprites');
  assert.ok(r.calls.filter((c) => c[0] === 'R').length > 500);
});

test('Ortsbild: backdropSprite statt backdrop, Themenfarben als Umfärbe-Variante; ohne Bild die Funktion', () => {
  const { PS, S } = spiel([], [['kern', sheet({ 'ort.zuhause': [2 * 40, 2 * PS0().MAX_H] })]]);
  const L = PS.Loc.get('zuhause');
  let calls = 0;
  const bd = L.backdrop;
  L.backdrop = function () { calls++; return bd.apply(this, arguments); };
  L.backdropSprite = 'ort.zuhause';
  const r = recorder();
  PS.Render.frame(r, S, H.VIEW, { maxZ: PS.Z.BACKDROP });
  assert.strictEqual(calls, 0, 'Bild statt Funktion');
  const im = images(r).filter((c) => c[1] === 'probe.png');
  assert.strictEqual(im[0].slice(6).join(','), [0, -PS.Render.TOP, 40, PS.MAX_H].join(','));
  assert.strictEqual(PS.Theme.set('grundhaus', { gras: '#e8a33c' }), true);
  r.calls.length = 0;
  PS.Render.frame(r, S, H.VIEW, { maxZ: PS.Z.BACKDROP });
  assert.match(images(r)[0][1], /^probe\.png@ort\.zuhause\|/, 'Herbstgras: umgefärbte Variante');
  L.backdropSprite = 'ort.gibtsnicht';
  PS.Render.frame(recorder(), S, H.VIEW, { maxZ: PS.Z.BACKDROP });
  assert.strictEqual(calls, 1, 'Frame fehlt → backdrop wie bisher');
});
function PS0() { return { MAX_H: 264 }; }

test('Partikel: Kern- und Pack-Bilder (Frame oder Tag), sonst Code; Himmel mit sky.sonne', () => {
  const def = { id: 'probe', version: 1, coreApi: 1, particles: { 'probe:tropfen': 'p.probe:tropfen' } };
  const { PS, S } = spiel([def], [['kern', sheet({ 'p.sparkle.0': [4, 4], 'p.sparkle.1': [6, 6], 'p.sparkle.2': [8, 8], 'p.probe:tropfen.0': [4, 6], 'p.probe:tropfen.1': [4, 6], 'sky.sonne': [24, 24], 'sky.wolke.0': [40, 12] },
    { frameTags: [{ name: 'p.probe:tropfen', from: 3, to: 4 }] })]]);
  const p = (kind, t) => ({ kind, x: 50.3, y: 40, vx: 0, vy: 0, t, life: 1.5, color: null, g: 0, floor: null, seed: 0.5 });
  S.particles.push(p('sparkle', 1.2), p('probe:tropfen', 0.15), p('bubble', 0.1));
  const r = recorder();
  PS.Art.begin(r, H.VIEW);
  PS.Art.drawParticles(S, H.VIEW);
  const im = images(r);
  assert.strictEqual(im.length, 2, 'sparkle und tropfen als Bild');
  eq(im[0].slice(4, 6), [8, 8], 'sparkle spät: p.sparkle.2');
  eq(im[1].slice(2, 4), [PS.Sprites.frame('p.probe:tropfen.1').ax, 0], 'Tag nach p.t');
  eq(im[0].slice(6, 8), [48.5, 38], 'mittig, Halbpixel');
  assert.ok(r.calls.some((c) => c[0] === 'R' && c[1] === 50.5), 'bubble bleibt Code (R2)');
  r.calls.length = 0;
  S.clock = 0.3;
  PS.Art.drawSky(S, 0, 300);
  const sky = images(r).map((c) => c[4] + 'x' + c[5]);
  assert.ok(sky.includes('24x24') && sky.includes('40x12'), 'Sonne und Wolken als Bild: ' + sky.join(' '));
  assert.ok(r.calls.filter((c) => c[0] === 'R').length >= 28, '28 Halbpixel-Bänder');
});

test('Validierung: sprite statt draw erlaubt (Typen, Dinge, Arten, charLayers), Partikel als Bildname; leer/falsch abgelehnt', () => {
  const PS = H.load({ activate: false, art: false });
  PS.Packs.register({ id: 'gut', version: 1, coreApi: 1,
    types: { 'gut:a': { w: 4, h: 4, sprite: 'gut:a' }, 'gut:b': { w: 4, h: 4, sprite: () => 'gut:b', glowSprite: 'gut:b.schein' } },
    items: { 'gut:loeffel': { sprite: 'item.gut:loeffel' } }, species: { 'gut:igel': { w: 8, h: 5, sprite: () => 'tier.gut:igel.steh' } },
    particles: { 'gut:tropfen': 'p.gut:tropfen' }, charLayers: [{ id: 'gut:hut', z: 'kopf', sprite: () => 'fig.kopf.k10.gut:hut' }] });
  PS.Packs.register({ id: 'schlecht', version: 1, coreApi: 1, types: { 'schlecht:a': { w: 4, h: 4, sprite: '' }, 'schlecht:b': { w: 4, h: 4, draw() {}, sprite: 3 } } });
  PS.Packs.activate({ strict: false });
  assert.ok(PS.Packs.has('gut'), JSON.stringify(PS.Packs.errors()));
  assert.ok(!PS.Packs.has('schlecht'));
  const msgs = PS.Packs.errors().filter((e) => e.id === 'schlecht').map((e) => e.msg).join(' | ');
  assert.match(msgs, /schlecht:a: draw fehlt/);
  assert.match(msgs, /schlecht:b: sprite ist Name oder Funktion/);
});
