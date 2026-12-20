// Das Haus als Ort 'zuhause' (02 §4.12, Grundhaus-Pack 30-haus.js): Eingang, Hotspots haustuer/gartentuer,
// Alias PS.W, Hintergrund mit Rauch-Protokoll für den Zwischenspeicher, Dachkante, Möbel abstellen. Spur D.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const plain = (x) => JSON.parse(JSON.stringify(x));
const VIEW = { camX: 0, viewW: 504, H: 216, extra: 0 };

test('Das Haus ist der Ort zuhause: Eingang vor der Haustür, Hotspots, Symbol 7×7, drinnen und draußen', () => {
  const g = H.game();
  const { PS } = g;
  const L = PS.Loc.get('zuhause');
  assert.strictEqual(PS.Loc.home, 'zuhause');
  assert.strictEqual(PS.Loc.get(), L);
  assert.strictEqual(PS.Loc.owner('zuhause'), 'grundhaus');
  assert.deepStrictEqual(plain(PS.Loc.list()), ['zuhause']);
  assert.deepStrictEqual(plain(L.entry), { level: 0, x: PS.W.HOUSE_R + 8 });
  assert.deepStrictEqual([L.width, L.fitW, L.order, L.group, L.sky, L.outdoor], [PS.WORLD_W, PS.FIT_W, 0, null, true, true]);
  assert.deepStrictEqual(plain(L.hotspots.map((h) => [h.id, h.level, h.tags])),
    [['haustuer', 0, ['haustuer', 'tuer']], ['gartentuer', 0, ['gartentuer', 'tuer']]]);
  assert.strictEqual(L.icon.rows.length, 7);
  assert.ok(L.icon.rows.every((r) => r.length === 7));
  for (const ch of L.icon.rows.join('').replace(/\./g, '')) assert.ok(L.icon.pal[ch], 'Farbe für ' + ch);
  assert.ok(L.isOutdoor(10, 180) && L.isOutdoor(450, 100) && L.isOutdoor(250, 20));
  assert.ok(!L.isOutdoor(250, 150) && !L.isOutdoor(100, 100));
  assert.strictEqual(L.ground(300), 190);
  assert.ok(L.rooms.length === 8 && L.rooms.every((r, i) => r === PS.W.ROOMS[i]), 'dieselben Zimmer wie PS.W.ROOMS');
  assert.strictEqual(L.levels.length, 2);
  assert.deepStrictEqual(plain(L.stairs), [{ id: 'treppe', a: { level: 0, x: 142 }, b: { level: 1, x: 186 }, len: 82, cost: 90 }]);
});

test('PS.W ist Übergangs-Alias auf zuhause: dieselben Funktionen, Maße wie bisher', () => {
  const PS = H.load();
  const W = PS.W, L = PS.Loc.get('zuhause');
  for (const m of ['route', 'distance', 'clampX', 'objRect', 'roomAt', 'landing', 'placeX']) assert.strictEqual(W[m], L[m], m);
  assert.deepStrictEqual(plain([W.HOUSE_L, W.HOUSE_R, W.FLOOR_Y, W.CEIL_Y, W.GROUND_Y, W.WALK, W.STAIR, W.DOOR_H]),
    [40, 376, [190, 120], [126, 56], 190, [[6, 548], [48, 368]], { bottomX: 142, topX: 186 }, 32]);   // Kernpflege: Garten bis 554
  assert.strictEqual(W.ROOMS.length, 8);
  assert.ok(W.insideHouse(200) && !W.insideHouse(20));
});

test('Hotspots: Haustür und Gartentür antippen sendet hotspotTapped; Garten und Zimmer nicht', () => {
  const g = H.game();
  const { PS, S } = g;
  const seen = [];
  PS.on('hotspotTapped', (e) => seen.push([e.loc, e.hotspot.id, e.S === S]));
  assert.strictEqual(PS.Loc.tapHotspot(S, 'zuhause', 374, 175).id, 'haustuer');
  assert.strictEqual(PS.Loc.tapHotspot(S, null, 41, 186).id, 'gartentuer');
  assert.strictEqual(PS.Loc.tapHotspot(S, 'zuhause', 250, 150), null);
  assert.strictEqual(PS.Loc.tapHotspot(S, 'zuhause', 374, 100), null, 'Obergeschoss');
  assert.strictEqual(PS.Loc.hotspotAt('zuhause', 386, 170).id, 'haustuer', 'großzügig für Kinderfinger');
  assert.strictEqual(PS.Loc.hotspotAt('nirgends', 374, 175), null);
  assert.deepStrictEqual(seen, [['zuhause', 'haustuer', true], ['zuhause', 'gartentuer', true]]);
});

test('Hintergrund: backdrop ist unbewegt (Zwischenspeicher), der Rauch steht in backdropDyn', () => {
  const g = H.game();
  const { PS, S } = g;
  S.time = 12.3;
  const L = PS.Loc.get('zuhause');
  const draw = (fn, view) => {
    const cc = PS.Debug.countingContext({ log: true });
    PS.Art.begin(cc, view);
    fn(PS.Art, S, view);
    return cc.log.slice();
  };
  const view = Object.assign({}, VIEW);
  const still = draw(L.backdrop, view);
  const smoke = draw(L.backdropDyn, view);
  assert.strictEqual(smoke.length, 3, 'drei Rauchwolken');
  assert.strictEqual(PS.Render.backdropStatic(S, L), true, 'der Hintergrund-Cache greift');
  assert.strictEqual(L.focusX, 208, 'Kamera schaut auf die Hausmitte');
  // der unbewegte Teil hängt nicht an der Zeit
  S.time = 99.9;
  assert.deepStrictEqual(draw(L.backdrop, view), still);
  assert.notDeepStrictEqual(draw(L.backdropDyn, view), smoke);
});

test('Dachkante: First oben, Traufe am Rand, außerhalb des Dachs null', () => {
  const L = H.load().Loc.get('zuhause');
  const mid = (40 + 376) / 2;
  assert.strictEqual(L.roofLine(mid), 6);
  assert.strictEqual(L.roofLine(mid + 10), 6);
  assert.strictEqual(L.roofLine(mid + 178), 50);
  assert.strictEqual(L.roofLine(mid - 178), 50);
  assert.ok(L.roofLine(mid + 96) > 6 && L.roofLine(mid + 96) < 50);
  assert.strictEqual(L.roofLine(0), null);
  assert.strictEqual(L.roofLine(500), null);
});

test('Möbel abstellen: placeX nie in einer Wand, dropRange je Ebene, isFree nur mit Bodenobjekten dieses Ortes', () => {
  const PS = H.load();
  const L = PS.Loc.get('zuhause');
  assert.deepStrictEqual(plain(L.dropRange(0, 20)), [0, PS.WORLD_W - 20]);
  assert.deepStrictEqual(plain(L.dropRange(1, 20)), [44, 352]);
  assert.strictEqual(L.placeX(0, 130, 16), 136, 'nicht in die Wand 132–136: ins Zimmer, in dem die Mitte liegt');
  assert.strictEqual(L.placeX(0, 120, 16), 116);
  assert.strictEqual(L.placeX(0, 470, 40), 470, 'Garten rechts (seit Kernpflege bis 554 breit)');
  assert.strictEqual(L.placeX(0, 530, 40), PS.WORLD_W - 40, 'nie über den Rand');
  const S = { objects: [
    { id: 'a', type: 'fridge', level: 0, x: 100 },
    { id: 'w', type: 'window', level: 0, x: 150 },
    { id: 'h', type: 'fridge', level: 0, x: 200, held: true },
    { id: 'o', type: 'fridge', level: 0, x: 250, loc: 'anderswo:ort' },
    { id: 'p', type: 'fridge', level: 0, x: 300, loc: 'zuhause' },
  ] };
  assert.ok(L.isFree(0, 90, 10, S), 'berührt nur die Kante');
  assert.ok(!L.isFree(0, 91, 10, S));
  assert.ok(L.isFree(1, 91, 10, S), 'andere Ebene');
  assert.ok(L.isFree(0, 150, 10, S), 'Wandgegenstände zählen nicht');
  assert.ok(L.isFree(0, 200, 10, S), 'Getragenes zählt nicht');
  assert.ok(!L.isFree(0, 300, 10, S), 'loc zuhause');
  assert.ok(!L.isFree(0, 91, 10, S) && L.isFree(0, 91, 10, S, 'a'), 'sich selbst ausnehmen');
  // Startaufstellung: der Kühlschrank steht in der Küche
  const g = H.game();
  assert.ok(!g.PS.Loc.get().isFree(0, 50, 4, g.S));
});
