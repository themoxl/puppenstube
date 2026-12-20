// Orte: Wege, Treppe, Landen, Möbel nie in einer Wand; Orte aus Definitionen (02 §4.12), Treppen-Graph,
// Liste und Gruppen, Ortsgraph, Grenze der Orte. Spur D. Offline-Tests:  npm test
// (Die ersten drei Tests stammen aus test/sim.test.js, in R2 nach Spuren aufgeteilt.)
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const PS = H.loadGlobal();
const { W, Sim } = PS;
const TESTORT = 'test/fixtures/testort.js';
const plain = (x) => JSON.parse(JSON.stringify(x));     // Werte aus einem vm-Kontext für deepStrictEqual
const quiet = { log() {}, warn() {}, error: console.error };

test('Wege: gleiche Ebene direkt, andere Ebene über die Treppe', () => {
  assert.deepStrictEqual(W.route(0, 100, 0, 200), [{ kind: 'walk', level: 0, x: 200 }]);
  const up = W.route(0, 300, 1, 60);
  assert.deepStrictEqual(up.map((s) => s.kind), ['walk', 'stairs', 'walk']);
  assert.strictEqual(up[0].x, W.STAIR.bottomX);
  const down = W.route(1, 300, 0, 450);
  assert.strictEqual(down[0].x, W.STAIR.topX);
  assert.strictEqual(down[1].to, 0);
});

test('Landen: im Obergeschoss oben, im Garten unten, Ränder begrenzt', () => {
  assert.strictEqual(W.landing(200, 100).level, 1);
  assert.strictEqual(W.landing(200, 160).level, 0);
  assert.strictEqual(W.landing(450, 60).level, 0);         // Garten: immer Boden
  assert.strictEqual(W.landing(-50, 150).x, W.WALK[0][0]);
  assert.strictEqual(W.landing(380, 100).level, 0);        // knapp außerhalb des Hauses
});

test('Möbel stehen nie in einer Wand (QA #6)', () => {
  const S = Sim.newState();
  for (const id of ['kuehlschrank', 'kleiderschrank', 'herd', 'doppelbett', 'spielkiste']) {
    const o = Sim.findObj(S, id);
    const w = PS.TYPES[o.type].w;
    for (let x = 0; x < PS.WORLD_W; x += 3) {
      for (const y of [100, 160]) {
        Sim.Cmd.pickObj(S, o, true);
        Sim.Cmd.holdObj(S, o, x, y);
        Sim.Cmd.dropObj(S, o, x, y);
        for (const [a, b] of W.WALLS) {
          const ueber = o.x < b && o.x + w > a;
          assert.ok(!ueber, `${id} bei x=${o.x} (Ebene ${o.level}) steckt in der Wand ${a}–${b}`);
        }
      }
    }
  }
});

// ---------------------------------------------------------------------------
// Spur D: Orte aus Definitionen

// Wege und Weglängen des Hauses vor Spur D (world.js), zum Vergleich: der Treppen-Graph muss genau so rechnen
function altRoute(l0, x0, l1, x1) {
  x1 = Math.min(Math.max(x1, W.WALK[l1][0]), W.WALK[l1][1]);
  if (l0 === l1) return [{ kind: 'walk', level: l1, x: x1 }];
  const steps = [];
  if (l0 === 0) {
    steps.push({ kind: 'walk', level: 0, x: 142 });
    steps.push({ kind: 'stairs', from: 0, to: 1 });
  } else {
    steps.push({ kind: 'walk', level: 1, x: 186 });
    steps.push({ kind: 'stairs', from: 1, to: 0 });
  }
  steps.push({ kind: 'walk', level: l1, x: x1 });
  return steps;
}
function altDistance(l0, x0, l1, x1) {
  if (l0 === l1) return Math.abs(x1 - x0);
  const a = l0 === 0 ? 142 : 186, b = l1 === 0 ? 142 : 186;
  return Math.abs(a - x0) + 90 + Math.abs(x1 - b);
}

test('zuhause: Wege, Weglängen, Treppe und Landen rechnen wie vor Spur D (PS.W = Ortsobjekt)', () => {
  const L = PS.Loc.get('zuhause');
  assert.strictEqual(W.route, L.route);
  assert.strictEqual(W.distance, L.distance);
  assert.strictEqual(W.landing, L.landing);
  for (let l0 = 0; l0 < 2; l0++) for (let l1 = 0; l1 < 2; l1++) {
    for (let x0 = -10; x0 <= 520; x0 += 13.5) for (let x1 = -10; x1 <= 520; x1 += 17.25) {
      assert.deepStrictEqual(L.route(l0, x0, l1, x1), altRoute(l0, x0, l1, x1));
      assert.strictEqual(L.distance(l0, x0, l1, x1), altDistance(l0, x0, l1, x1));
    }
  }
  for (const t of [0, 0.25, 0.5, 1]) {
    assert.deepStrictEqual(W.stairPos(t), { x: 142 + 44 * t, y: 190 - 70 * t });
    assert.deepStrictEqual(L.stairPos('treppe', t), W.stairPos(t));
  }
  assert.strictEqual(L.stairs[0].len, 82);
  assert.strictEqual(L.floorY(0), 190);
  assert.strictEqual(L.ceilY(1), 56);
  assert.strictEqual(L.roomAt(1, 250).id, 'kinder');
  assert.strictEqual(L.roomAt(0, 20), null, 'Garten');
});

test('Testort: Standardmethoden für einen Ort ohne eigene Funktionen', () => {
  const g = H.game({ extra: [TESTORT] });
  const P = g.PS;
  P.Testort.place(g.S);
  const L = P.Loc.get('testort');
  assert.deepStrictEqual([L.id, L.width, L.fitW, L.group, L.outdoor, L.sky], ['testort', 420, 320, null, true, true]);
  assert.deepStrictEqual(plain(L.entry), { level: 0, x: 8 });
  assert.strictEqual(L.clampX(0, 999), 414);
  assert.deepStrictEqual(plain(L.landing(100, 20)), { level: 0, x: 100 });
  assert.deepStrictEqual(plain(L.landing(-40, 150)), { level: 0, x: 6 });
  assert.deepStrictEqual(plain(L.tapTarget(100, 170)), { level: 0, x: 100 });
  assert.strictEqual(L.tapTarget(100, 60), null, 'Himmel');
  assert.ok(L.isOutdoor(10, 10));
  assert.strictEqual(L.ground(50), 190);
  assert.strictEqual(L.roofLine(50), null);
  assert.strictEqual(L.dropRange(0, 20), null);
  assert.strictEqual(L.placeX(0, 500, 20), 400, 'Möbel bleiben im Ort');
  assert.strictEqual(L.hotspotAt(215, 180).id, 'testort:bank');
  assert.strictEqual(L.hotspotAt(215, 100), null);
  const r = L.objRect(P.Sim.findObj(g.S, 'testort:leiter1'));
  assert.deepStrictEqual(plain(r), { x: 300, y: 160, w: 12, h: 30 });
  assert.ok(!L.isFree(0, 290, 20, g.S) && L.isFree(0, 100, 20, g.S));

  const T = P.Loc.get('testort:turm');
  assert.ok(!T.isOutdoor(10, 10) && !T.sky);
  assert.deepStrictEqual(plain(T.landing(100, 60)), { level: 2, x: 100 }, 'oberster Boden unter dem Finger');
  assert.deepStrictEqual(plain(T.landing(250, 60)), { level: 1, x: 250 }, 'neben dem Turmzimmer: darunter');
  assert.deepStrictEqual(plain(T.landing(100, 160)), { level: 0, x: 100 });
  assert.deepStrictEqual(plain(T.tapTarget(100, 100)), { level: 1, x: 100 });
  assert.strictEqual(T.roomAt(1, 100).id, 'testort:stube');
  assert.deepStrictEqual([T.rooms[0].y0, T.rooms[0].y1], [80, 130], 'Zimmerhöhe aus der Ebene');
  // Deckengegenstand hängt an der Decke seiner Ebene
  P.TYPES['testort:lampe'] = { w: 6, h: 8, ceiling: true };
  assert.strictEqual(T.objRect({ type: 'testort:lampe', level: 1, x: 50 }).y, 80);
});

test('Treppen-Graph: drei Ebenen, zwei Treppen; route, distance, stairPos und PS.Loc.walk über beide Treppen', () => {
  const P = H.load({ extra: [TESTORT] });
  const T = P.Loc.get('testort:turm');
  assert.deepStrictEqual(plain(T.route(0, 20, 2, 300)), [
    { kind: 'walk', level: 0, x: 250 }, { kind: 'stairs', from: 0, to: 1, stair: 'testort:t1' },
    { kind: 'walk', level: 1, x: 60 }, { kind: 'stairs', from: 1, to: 2, stair: 'testort:t2' },
    { kind: 'walk', level: 2, x: 200 },
  ]);
  assert.strictEqual(T.distance(0, 20, 2, 100), 230 + 70 + 220 + 70 + 10);
  assert.deepStrictEqual(plain(T.route(2, 100, 0, 20)).map((s) => s.kind + (s.stair || s.x)),
    ['walk90', 'stairstestort:t2', 'walk280', 'stairstestort:t1', 'walk20']);
  assert.deepStrictEqual(plain(T.stairPos('testort:t2', 0.5)), { x: 75, y: 100 });
  assert.strictEqual(T.stairFor({ kind: 'stairs', from: 2, to: 1 }).id, 'testort:t2');
  assert.ok(T.distance(0, 0, 5, 0) >= 10000, 'unerreichbar: groß, aber endlich');

  const e = { loc: 'testort:turm', level: 0, x: 20, y: 190, dir: 1, route: T.route(0, 20, 2, 100), stairT: 0 };
  const ys = [];
  for (let i = 0; i < 1000 && !P.Loc.walk(e, 0.1, 30); i++) ys.push(e.y);
  assert.deepStrictEqual([e.level, e.x, e.y, e.route.length], [2, 100, 70, 0]);
  assert.ok(Math.min.apply(null, ys) >= 70 && Math.max.apply(null, ys) <= 190);
  assert.ok(ys.some((y) => y > 130 && y < 190) && ys.some((y) => y > 70 && y < 130), 'auf beiden Treppen gewesen');
});

test('Liste, Gruppen und Ortsgraph: Unterräume erscheinen als ein Ort; Wege über Straße, Portale, Eingang', () => {
  const g = H.game({ extra: [TESTORT] });
  const P = g.PS;
  assert.deepStrictEqual(plain(P.Loc.list()), ['zuhause', 'testort', 'testort:turm', 'testort:keller']);
  assert.deepStrictEqual(plain(P.Loc.list({ groups: true })), ['zuhause', 'testort']);
  assert.deepStrictEqual(plain(P.Loc.groups()), [
    { id: 'zuhause', members: ['zuhause'] },
    { id: 'testort', members: ['testort', 'testort:turm', 'testort:keller'] },
  ]);
  assert.strictEqual(P.Loc.groupOf('testort:keller'), 'testort');
  assert.ok(P.Loc.isMain('testort') && !P.Loc.isMain('testort:turm'));
  assert.strictEqual(P.Loc.owner('zuhause'), 'grundhaus');
  assert.strictEqual(P.Loc.owner('testort:turm'), 'testort');
  // ohne Spielstand: Portale aus den Platzierungen; mit: aus den Objekten
  assert.deepStrictEqual(plain(P.Loc.path('zuhause', 'testort:turm')), ['zuhause', 'testort', 'testort:turm']);
  assert.deepStrictEqual(plain(P.Loc.path('testort:keller', 'zuhause', g.S)), ['testort:keller', 'testort', 'zuhause']);
  assert.deepStrictEqual(plain(P.Loc.path('testort', 'testort')), ['testort']);
  assert.strictEqual(P.Loc.path('zuhause', 'nirgends'), null);
  assert.strictEqual(P.Loc.get('nirgends'), null);
  // Figur in einem unbekannten Ort (Pack fehlt): steht im Zuhause, ihr loc bleibt
  const c = P.Sim.findChar(g.S, 'mama');
  c.loc = 'weg:ort';
  assert.strictEqual(P.Loc.locId(c), 'zuhause');
  assert.strictEqual(P.Loc.of(c).id, 'zuhause');
  assert.strictEqual(c.loc, 'weg:ort');
  // Kurzform use.travel ist auch ein Portal
  assert.deepStrictEqual(plain(P.Loc.portalOf('testort:tor')), { to: 'zuhause', arriveAt: null, dur: null, pick: false });
  assert.strictEqual(P.Loc.portalOf('testort:auto').pick, true);
  assert.strictEqual(P.Loc.portalOf('fridge'), null);
});

test('Grenzen: PS.LIMITS.locs Orte aus Packs gehen (dazu zuhause), einer mehr wird abgelehnt; jeder ist erreichbar', () => {
  const P = H.load({ activate: false, console: quiet });
  const N = P.LIMITS.locs;
  const ort = (id) => ({ id, width: 300, levels: [{ floorY: 190, walk: [6, 290] }] });
  const viele = [];
  for (let i = 1; i <= N - 1; i++) viele.push(ort('viele:o' + i));
  P.Packs.register({ id: 'viele', version: 1, coreApi: 1, locations: viele });
  P.Packs.register({ id: 'eins', version: 1, coreApi: 1, locations: [ort('eins')] });
  P.Packs.register({ id: 'zuviel', version: 1, coreApi: 1, locations: [ort('zuviel')] });
  assert.strictEqual(P.Loc.list().length, N + 2, 'vor der Aktivierung: alle registrierten');
  P.Packs.activate({ strict: false });
  assert.ok(P.Packs.has('viele') && P.Packs.has('eins'));
  assert.ok(!P.Packs.has('zuviel'));
  assert.match(P.Packs.errors().filter((e) => e.id === 'zuviel').map((e) => e.msg).join(), new RegExp('mehr als ' + N + ' Orte'));
  const ids = P.Loc.list();
  assert.strictEqual(ids.length, N + 1);
  assert.strictEqual(ids[0], 'zuhause');
  assert.strictEqual(P.Loc.get('zuviel'), null);
  for (const id of ids.slice(1)) assert.deepStrictEqual(plain(P.Loc.path('zuhause', id)), ['zuhause', id]);
  // Reise in den 16. Pack-Ort
  P.U.seed(1);
  const S = P.Sim.newState();
  const kind = P.Sim.findChar(S, 'kind');
  assert.ok(P.Loc.travel(S, kind, 'eins', { fromUser: true }));   // allein nur auf Befehl des Kindes (B5)
  for (let i = 0; i < 1200 && kind.mode === 'travel'; i++) P.Sim.update(S, 0.1);
  assert.strictEqual(kind.loc, 'eins');
});
