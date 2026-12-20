// Zeichnen (02 §4.4): Schichten PS.Z mit Render-Hooks der Packs, Hooks je Ort, Fehler in Hooks, Orts-Zeichner
// (sky, backdropDyn, night), Hintergrund-Cache mit Prüfung „statisch?“, sprite(), Budget „Zuhause ≤ 900 fillRect“.
// Spur C. Die Zeichen-Hashes der Welt prüft golden.test.js (unverändert gegenüber golden.json).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

function spiel(defs, seed) {
  const PS = H.load({ activate: false, art: false });   // Cache und Budgets ohne Kern-Grafik (Bilder: sprites.test.js)
  for (const d of defs || []) PS.Packs.register(d);
  PS.Packs.activate({ strict: true });
  PS.U.seed(seed || 7);
  PS.state = PS.Sim.newState();
  return { PS, S: PS.state };
}
const VIEW = { camX: 0, viewW: 504, H: 216, extra: 0 };
const NO_UI = (PS) => ({ maxZ: PS.Z.UI - 1 });

test('Nahansicht vergrößert die Welt, nicht UI-Hooks oder Bedienoberfläche', () => {
  const seen = [];
  const { PS, S } = spiel([{ id: 'probe', version: 1, coreApi: 1, render: [
    { id: 'probe:welt', z: 15, loc: null, draw(A, S2, view) { seen.push(['welt', view.viewW, view.H, view.extra]); A.R(38, 42, 3, 3, '#ff00ff'); } },
    { id: 'probe:ui', z: 100, loc: null, draw(A, S2, view) { seen.push(['ui', view.viewW, view.H]); A.R(38, 42, 3, 3, '#00ff88'); } },
  ] }]);
  const k = PS.RES || 1, cc = PS.Debug.countingContext({ log: true });
  PS.Render.frame(cc, S, { camX: 10, extra: 0, viewW: 352, H: 216, zoom: 2, zoomTop: 32 });
  assert.deepStrictEqual(seen, [['welt', 176, 108, -32], ['ui', 352, 216]]);
  assert.ok(cc.log.some((v) => v.includes([56 * k, 20 * k, 6 * k, 6 * k, '#ff00ff'].join(','))));
  assert.ok(cc.log.some((v) => v.includes([38 * k, 42 * k, 3 * k, 3 * k, '#00ff88'].join(','))));
  seen.length = 0;
  PS.Render.frame(cc, S, { camX: 10, extra: 0, viewW: 352, H: 216, zoom: 1.5, zoomTop: 32 });
  assert.deepStrictEqual(seen, [['welt', 235, 144, -32], ['ui', 352, 216]]);
  assert.ok(cc.log.some((v) => v.includes([42 * k, 15 * k, 4.5 * k, 4.5 * k, '#ff00ff'].join(','))));
});

test('Standardnacht spart Innenräume aus dem Außenschleier aus', () => {
  const { PS, S } = spiel(), view = { ...VIEW, loc: 'zuhause' };
  S.clock = 0.95;
  const cc = PS.Debug.countingContext(), paths = [];
  let rects = [];
  const rect = cc.rect.bind(cc), clip = cc.clip.bind(cc), begin = cc.beginPath.bind(cc);
  cc.beginPath = () => { rects = []; begin(); };
  cc.rect = (...args) => { rects.push(args); rect(...args); };
  cc.clip = (mode) => { paths.push([mode, rects.slice()]); clip(mode); };
  PS.Art.begin(cc, view);
  PS.Art.drawNight(S, 0, 504);
  assert.ok(paths.some(([mode, rs]) => mode === 'evenodd' && rs.length === 1 + PS.Loc.get('zuhause').rooms.length));
  assert.strictEqual(cc.globalAlpha, 1);
});

// Offscreen-Flächen im Test: Zähl-Kontexte (drawImage zählt dann als ein Aufruf)
function fakeFactory(PS, made) {
  PS.Render.setFactory((w, h) => {
    const c = PS.Debug.countingContext();
    const cv = { width: w, height: h, getContext: () => c, ctx: c };
    if (made) made.push(cv);
    return cv;
  });
}

test('Render-Hooks: in z-Reihenfolge zwischen den Kernschichten, nur im eigenen Ort, loc null überall', () => {
  const order = [];
  const hook = (id, z, loc) => ({ id, z, loc, draw(A, S, view) { order.push(id + '@' + view.loc); A.R(view.camX, 0, 1, 1, '#ff00ff'); } });
  const { PS, S } = spiel([{ id: 'probe', version: 1, coreApi: 1, render: [
    hook('probe:wetter', 60, null), hook('probe:hinten', 20, 'zuhause'), hook('probe:park', 60, 'probe:park'),
    hook('probe:oben', 101, null), hook('probe:himmel', 10, null),
  ] }]);
  // Kernschichten mitschreiben: drawSky, backdrop, drawNight
  const A = PS.Art, L = PS.Loc.get();
  const wrap = (obj, name, tag) => { const f = obj[name]; obj[name] = function () { order.push(tag); return f.apply(this, arguments); }; };
  wrap(A, 'drawSky', 'SKY'); wrap(L, 'backdrop', 'BACKDROP'); wrap(A, 'drawNight', 'NIGHT'); wrap(A, 'drawParticles', 'PARTICLES');
  const cc = PS.Debug.countingContext();
  PS.Render.frame(cc, S, VIEW, NO_UI(PS));
  assert.deepStrictEqual(order, ['SKY', 'probe:himmel@zuhause', 'BACKDROP', 'probe:hinten@zuhause', 'probe:wetter@zuhause', 'NIGHT', 'PARTICLES']);
  order.length = 0;
  PS.Render.frame(cc, S, VIEW);
  assert.ok(order.indexOf('probe:oben@zuhause') > order.indexOf('PARTICLES'), 'UI-Hooks zuletzt (Bildschirm)');
});

test('Render-Hook mit Fehler: strikt geworfen, sonst Quarantäne; das Bild läuft weiter', () => {
  let calls = 0;
  const { PS, S } = spiel([{ id: 'probe', version: 1, coreApi: 1, render: [{ id: 'probe:kaputt', z: 60, draw(A) { calls++; A.g().globalAlpha = 0.3; throw new Error('kaputt'); } }] }]);
  const cc = PS.Debug.countingContext();
  assert.throws(() => PS.Render.frame(cc, S, VIEW, NO_UI(PS)), /kaputt/);
  PS.Packs.setStrict(false);
  for (let i = 0; i < 4; i++) PS.Render.frame(cc, S, VIEW, NO_UI(PS));
  assert.strictEqual(calls, 1 + 3, 'nach 3 Fehlern nicht mehr aufgerufen');
  assert.ok(PS.Packs.blocked('probe'));
  assert.strictEqual(cc.globalAlpha, 1, 'globalAlpha zurückgesetzt');
});

test('Nachtleuchten: Typ-Feld glow, ein Kern-Durchgang auf PS.Z.GLOW nur nachts und nur für sichtbare Objekte', () => {
  const seen = [];
  const draw = (x, y, w, h) => {};
  const { PS, S } = spiel([{ id: 'probe', version: 1, coreApi: 1,
    types: {
      'probe:lampe': { w: 6, h: 10, draw, glow(x, y, w, h, s, S2, o) { seen.push([o.id, x, w, h, this === PS.R.types['probe:lampe']]); PS.Art.g().globalAlpha = 0.4; } },
      'probe:kaputt': { w: 6, h: 10, draw, glow() { throw new Error('glanz kaputt'); } },
    },
    render: [{ id: 'probe:vor', z: 74, draw() { seen.push('vor'); } }, { id: 'probe:nach', z: 76, draw() { seen.push('nach'); } }],
  }]);
  assert.strictEqual(PS.Z.GLOW, 75);
  assert.strictEqual(typeof PS.Render.glow, 'function', 'Packs erkennen den Durchgang an PS.Render.glow');
  const add = (id, x, extra) => PS.World.addObject(S, Object.assign({ id, type: 'probe:lampe', loc: 'zuhause', level: 0, x }, extra || {}));
  assert.ok(add('l1', 60));
  assert.ok(add('l2', 480), 'außerhalb der Ansicht 0…320');
  const held = add('l3', 100);
  held.held = true;
  const cc = PS.Debug.countingContext();
  const view = { camX: 0, viewW: 320, H: 216, extra: 0 };
  S.clock = 0.5;                                     // Tag: nichts
  PS.Render.frame(cc, S, view, NO_UI(PS));
  assert.deepStrictEqual(seen.filter((e) => typeof e !== 'string'), []);
  seen.length = 0;
  S.clock = 0.95;                                    // Nacht
  PS.Render.frame(cc, S, view, NO_UI(PS));
  const l1 = PS.Sim.findObj(S, 'l1');
  const r = PS.Loc.of(l1).objRect(l1);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(seen)), ['vor', ['l1', Math.round(r.x), 6, 10, true], 'nach'], 'Reihenfolge: Hooks z < 75, Kern, z ≥ 75');
  assert.strictEqual(cc.globalAlpha, 1, 'globalAlpha zurückgesetzt');
  // anderer Ort: nichts aus zuhause
  assert.strictEqual(PS.Render.glow(S, { loc: 'woanders', camX: 0, viewW: 504, night: true }), 0);
  assert.strictEqual(PS.Render.glow(S, { loc: 'zuhause', camX: 0, viewW: 554, night: true }), 2, 'l1 und l2, nicht das getragene');
  // Fehler: strikt geworfen, sonst Quarantäne des Packs
  PS.World.addObject(S, { id: 'k1', type: 'probe:kaputt', loc: 'zuhause', level: 0, x: 140 });
  assert.throws(() => PS.Render.frame(cc, S, view, NO_UI(PS)), /glanz kaputt/);
});

test('Ort ohne Himmel, mit backdropDyn und eigener Nacht', () => {
  const { PS, S } = spiel();
  const L0 = PS.Loc.get();
  const seen = [];
  const keller = Object.assign({}, L0, { id: 'probe:keller', sky: false,
    backdrop(A) { seen.push('bd'); A.R(0, 0, 10, 10, '#334455'); }, backdropDyn(A) { seen.push('dyn'); },
    night(A, S2, view, dark) { seen.push('night ' + dark.toFixed(2)); } });
  PS.Loc.get = (id) => (id === 'probe:keller' ? keller : id == null || id === 'zuhause' ? L0 : null);
  let sky = 0;
  const f = PS.Art.drawSky;
  PS.Art.drawSky = function () { sky++; return f.apply(this, arguments); };
  S.clock = 0.85;
  PS.Render.frame(PS.Debug.countingContext(), S, Object.assign({}, VIEW, { loc: 'probe:keller' }), NO_UI(PS));
  assert.strictEqual(sky, 0);
  assert.deepStrictEqual(seen, ['bd', 'dyn', 'night ' + (1 - PS.Sim.daylight(0.85)).toFixed(2)]);
});

test('Hintergrund-Cache: nur statische Hintergründe; Zuhause ist statisch (Rauch in backdropDyn)', () => {
  const { PS, S } = spiel();
  const L = PS.Loc.get();
  const t0 = S.time;
  assert.strictEqual(PS.Render.backdropStatic(S, L), true, 'Schornsteinrauch steht in backdropDyn');
  assert.strictEqual(S.time, t0, 'Messung stellt S.time wieder her');
  const moving = { id: 'probe:bewegt', width: 300, backdrop(A, St) { A.R(Math.floor(St.time * 3) % 50, 0, 30, 20, '#00ff00'); } };
  assert.strictEqual(PS.Render.backdropStatic(S, moving), false);
  const made = [];
  fakeFactory(PS, made);
  const cc = PS.Debug.countingContext();
  PS.Render.frame(cc, S, VIEW, NO_UI(PS));
  assert.strictEqual(made.filter((c) => c.width === PS.RES * PS.WORLD_W && c.height === PS.RES * PS.MAX_H).length, 1, 'Zuhause einmal offscreen (RES-fach)');
  assert.strictEqual(cc.counts.drawImage, 1, 'dann drawImage für den Hintergrund');
});

test('Hintergrund-Cache (erzwungen): einmal zeichnen, dann drawImage; neues Spiel und invalidate zeichnen neu', () => {
  const { PS, S } = spiel();
  const made = [];
  fakeFactory(PS, made);
  PS.Render.cache.mode = 'force';
  const L = PS.Loc.get();
  let n = 0;
  const bd = L.backdrop;
  L.backdrop = function () { n++; return bd.apply(this, arguments); };
  const a = PS.Debug.countingContext(), b = PS.Debug.countingContext();
  PS.Render.frame(a, S, VIEW, NO_UI(PS));
  PS.Render.frame(b, S, VIEW, NO_UI(PS));
  assert.strictEqual(n, 1, 'nur beim ersten Bild');
  assert.strictEqual(b.counts.drawImage, 1);
  assert.ok(b.counts.fillRect < 1000, 'statt ≈ 2300 Rechtecken: ' + b.counts.fillRect);
  const back = made.find((c) => c.width === PS.RES * PS.WORLD_W);
  assert.ok(back && back.ctx.counts.fillRect > 1000, 'die Rechtecke stehen in der Offscreen-Fläche');
  PS.Render.invalidate('backdrop:zuhause');
  PS.Render.frame(b, S, VIEW, NO_UI(PS));
  assert.strictEqual(n, 2);
  PS.Render.frame(b, PS.Sim.newState(), VIEW, NO_UI(PS));
  assert.strictEqual(n, 3, 'neuer Spielstand: neu zeichnen');
});

test('Budget: Zuhause mit statischem Hintergrund ≤ 900 fillRect je Bild (Tablet-Ansicht, mit Oberfläche)', () => {
  const { PS, S } = spiel();
  fakeFactory(PS);
  // ohne cache.mode = 'force': der Hintergrund von zuhause ist statisch (Rauch in backdropDyn)
  Object.assign(PS.view, { viewW: 352, H: 216, extra: 0 });
  PS.UI.reset();
  S.clock = 0.3;
  S.selectedId = 'kind';
  PS.Render.frame(PS.Debug.countingContext(), S, PS.view);
  const cc = PS.Debug.countingContext();
  PS.Render.frame(cc, S, PS.view);
  assert.ok(cc.counts.fillRect <= 900, 'fillRect ' + cc.counts.fillRect);
  // ohne Cache deutlich mehr
  PS.Render.cache.mode = 'off';
  const raw = PS.Debug.countingContext();
  PS.Render.frame(raw, S, PS.view);
  assert.ok(raw.counts.fillRect > 1500, 'ohne Cache ' + raw.counts.fillRect);
});

test('sprite(): je Schlüssel ein Bild, einmal gezeichnet, danach drawImage; ohne Offscreen direkt', () => {
  const { PS } = spiel();
  let n = 0;
  const draw = (x, y) => { n++; PS.Art.R(x, y, 3, 3, '#ff0000'); };
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, VIEW);
  const s = PS.Render.sprite('probe:stern', 3, 3, draw);
  assert.strictEqual(PS.Render.sprite('probe:stern', 3, 3, draw), s);
  s.draw(5, 5);
  s.draw(9, 5);
  assert.strictEqual(n, 2, 'Node ohne Offscreen: direkt');
  assert.strictEqual(cc.counts.fillRect, 2);
  fakeFactory(PS);
  s.draw(5, 5);
  s.draw(9, 5);
  assert.strictEqual(n, 3, 'mit Offscreen: einmal');
  assert.strictEqual(cc.counts.drawImage, 2);
  assert.strictEqual(PS.Art.g(), cc, 'Zeichenkontext wiederhergestellt');
});

test('Debug.run zeichnet ohne Zufall; Zeichnen ändert den Zustand nicht (außer Befund 4)', () => {
  const PS = H.load();
  const r = PS.Debug.run({ seconds: 60, fuzz: true, renderEvery: 5, seed: 3 });
  assert.ok(r.ok, JSON.stringify(r.errors.concat(r.invariants)));
  assert.strictEqual(r.counts.rngInDraw, 0);
});
