// Platzierungen, neuer Zustand und Startfamilie (Spur A, Teilschritt A5; 02 §4.1, §4.3, §4.10, §4.14).
// PS.World.placeAll/placePack/isFree, PS.Sim.newState(opts) mit newGame/loaded/stateNew bzw. { load: true }
// (Kern-Wunsch Spur B), Startaufstellung des Grundhauses als placements, Startfamilie aus 40-familie.js.
// Offline:  npm test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const plain = (x) => JSON.parse(JSON.stringify(x));

// Spiel mit Probe-Pack; log zählt die Lebenszyklus-Haken und Ereignisse in Reihenfolge
function spiel(def, opts) {
  opts = opts || {};
  const PS = H.load({ activate: false });
  const log = [];
  PS.Packs.register(Object.assign({ id: 'probe', version: 1, coreApi: 1,
    newGame(S) { log.push('newGame:' + S.chars.length + ':' + S.objects.length); },
    loaded() { log.push('loaded'); },
    on: {
      charSpawned(e) { log.push('charSpawned:' + e.c.id + ':' + e.reason); },
      stateNew() { log.push('stateNew'); },
      objectAdded(e) { log.push('objectAdded:' + e.o.id + ':' + e.reason); },
    },
  }, def || {}));
  PS.Packs.activate({ strict: true });
  PS.U.seed(opts.seed || 1);
  return { PS, log };
}
const drawBox = { w: 20, h: 10, movable: true, draw() {} };

test('Neuer Zustand: Startaufstellung des Grundhauses aus den placements, Kern-Form, gleiche Reihenfolge', () => {
  const { PS } = spiel();
  const S = PS.Sim.newState();
  // Reihenfolge = Platzierungen in Aktivierungsreihenfolge (grundhaus, dann katze mit dem Körbchen)
  const places = PS.R.placements.filter((p) => p.loc === 'zuhause');
  assert.deepStrictEqual(plain(S.objects.map((o) => [o.id, o.type, o.level, o.x])), plain(places.map((p) => [p.id, p.type, p.level, p.x])));
  assert.strictEqual(S.objects.length, 46);
  assert.deepStrictEqual(plain(S.objects[45]), plain({ id: 'katzenkorb', type: 'catbed', loc: 'zuhause', level: 0, x: 170,
    state: { on: false, t: 0, open: 0, wiggle: 0, v: 0 }, ext: {} }));
  for (const o of S.objects) {
    assert.strictEqual(o.loc, 'zuhause', o.id);
    assert.deepStrictEqual(plain(o.ext), {}, o.id);
    assert.deepStrictEqual(plain(o.state), { on: false, t: 0, open: 0, wiggle: 0, v: 0 }, o.id);
  }
  const lampen = S.objects.filter((o) => o.type === 'ceilinglamp');
  assert.deepStrictEqual(plain(lampen.map((o) => o.room)), plain(PS.W.ROOMS.map((r) => r.id)));
  for (const o of lampen) {
    const r = PS.W.ROOMS.find((x) => x.id === o.room);
    assert.strictEqual(o.x, Math.round((r.x0 + r.x1) / 2 - 5), 'Lampe mittig im Zimmer ' + r.id);
    assert.strictEqual(o.level, r.level);
  }
  // placements stehen in der Registry (für „Möbel zurück an ihren Platz“ und den Spielstand)
  assert.strictEqual(PS.R.placements.filter((p) => p.pack === 'grundhaus').length, 45);
  assert.strictEqual(PS.R.placements.filter((p) => p.pack === 'katze').length, 1);
});

test('Startfamilie Mama, Papa, Kind aus 40-familie.js (api.startFamily), auch vor dem Aktivieren', () => {
  const { PS } = spiel();
  const S = PS.Sim.newState();
  assert.deepStrictEqual(plain(S.chars.map((c) => [c.id, c.stage, c.level, c.x, c.voice.pitch])),
    [['mama', 'erwachsen', 0, 90, 235], ['papa', 'erwachsen', 0, 220, 150], ['kind', 'kind', 1, 240, 330]]);
  for (const c of S.chars) {
    assert.strictEqual(c.mode, 'idle');
    assert.strictEqual(c.y, PS.Loc.of(c).floorY(c.level));
    for (const n of PS.NEEDS) assert.ok(c.needs[n] >= 70 && c.needs[n] <= 95, c.id + '.' + n);
  }
  assert.notStrictEqual(S.chars[0].look, PS.Packs.api('grundhaus').FAMILIE[0].look, 'eigene Kopie des Aussehens');
  // vor dem Aktivieren (nur geladen): die Familie ist da, Objekte noch nicht (Typen unbekannt)
  const P2 = H.load({ activate: false });
  const S2 = P2.Sim.newState();
  assert.strictEqual(S2.objects.length, 0);
  assert.strictEqual(S2.chars.length, 3);
});

test('newState: neues Spiel mit charSpawned (start), newGame, loaded, stateNew; { load: true } ohne', () => {
  const { PS, log } = spiel();
  const S = PS.Sim.newState();
  assert.deepStrictEqual(log, ['charSpawned:mama:start', 'charSpawned:papa:start', 'charSpawned:kind:start',
    'newGame:3:46', 'loaded', 'stateNew']);
  log.length = 0;
  const L = PS.Sim.newState({ load: true });
  assert.deepStrictEqual(log, [], 'Laden: keine Haken, keine Ereignisse');
  assert.strictEqual(L.chars.length, 3, 'Startfamilie auch beim Laden (Spielstand legt die Werte darauf)');
  assert.strictEqual(L.objects.length, S.objects.length, 'Platzierungen auch beim Laden');
});

test('Platzierungen eines Packs: ifFree, unbekannter Ort, replace mit base, state-Startwerte, room', () => {
  const { PS } = spiel({
    types: {
      'probe:kiste': Object.assign({ state: { voll: 2 } }, drawBox),
      'probe:herd': Object.assign({ state: { topf: 1 } }, drawBox),
    },
    placements: [
      { id: 'probe:frei', type: 'probe:kiste', loc: 'zuhause', level: 1, x: 168, ifFree: true },
      { id: 'probe:belegt', type: 'probe:kiste', loc: 'zuhause', level: 0, x: 95, ifFree: true },
      { id: 'probe:ohne-pruefung', type: 'probe:kiste', loc: 'zuhause', level: 0, x: 95 },
      { id: 'probe:anderswo', type: 'probe:kiste', loc: 'probe:nirgends', level: 0, x: 10 },
      { replace: 'herd', type: 'probe:herd' },
    ],
  });
  const S = PS.Sim.newState();
  const ids = S.objects.map((o) => o.id);
  assert.ok(ids.includes('probe:frei'));
  assert.ok(!ids.includes('probe:belegt'), 'Esstisch steht dort (ifFree)');
  assert.ok(ids.includes('probe:ohne-pruefung'));
  assert.ok(!ids.includes('probe:anderswo'), 'unbekannter Ort: still übersprungen');
  const frei = PS.Sim.findObj(S, 'probe:frei');
  assert.deepStrictEqual(plain(frei), { id: 'probe:frei', type: 'probe:kiste', loc: 'zuhause', level: 1, x: 168,
    state: { on: false, t: 0, open: 0, wiggle: 0, v: 0, voll: 2 }, ext: {} });
  const herd = PS.Sim.findObj(S, 'herd');
  assert.deepStrictEqual([herd.type, herd.base, herd.x, herd.state.topf], ['probe:herd', 'stove', 64, 1]);
  assert.strictEqual(ids.indexOf('herd'), 2, 'ersetzt an seinem Platz in der Liste');
  PS.Sim.update(S, 0.1);
});

test('placePack: Pack neu in einem bestehenden Stand → seine Objekte einmal (objectAdded), ifFree gegen S', () => {
  const { PS, log } = spiel({
    types: { 'probe:kiste': drawBox },
    placements: [
      { id: 'probe:a', type: 'probe:kiste', loc: 'zuhause', level: 1, x: 168, ifFree: true },
      { id: 'probe:b', type: 'probe:kiste', loc: 'zuhause', level: 0, x: 395, ifFree: true },
      { type: 'probe:kiste', loc: 'zuhause', level: 0, x: 500 },
    ],
  });
  const S = PS.Sim.newState();
  // Stand „ohne das Pack“: seine Objekte sind weg, dafür steht etwas auf dem Platz von probe:b
  S.objects = S.objects.filter((o) => o.type !== 'probe:kiste');
  PS.Sim.findObj(S, 'schaukel').x = 380;
  log.length = 0;
  assert.strictEqual(PS.World.placePack(S, 'probe'), 2);
  // Kernpflege K3: erst Platzierungen ohne ifFree, dann ifFree
  assert.deepStrictEqual(log, ['objectAdded:probe:kiste~1:platzierung', 'objectAdded:probe:a:platzierung']);
  assert.ok(!PS.Sim.findObj(S, 'probe:b'), 'Platz belegt: entfällt');
  const n = S.objects.length;
  assert.strictEqual(PS.World.placePack(S, 'probe'), 1, 'ohne id: wieder eins (kein Spielstand ruft das zweimal)');
  S.objects.pop();
  assert.strictEqual(PS.World.placePack(S, 'grundhaus'), 0, 'vorhandene ids werden übersprungen');
  assert.strictEqual(S.objects.length, n);
});

test('isFree: Bodenobjekte desselben Ortes und derselben Ebene; Wand, Decke, Getragenes und exceptId zählen nicht', () => {
  const { PS } = spiel();
  const S = PS.Sim.newState();
  const W = PS.World;
  assert.strictEqual(W.isFree('zuhause', 0, 100, 10, S), false, 'Esstisch 88–128');
  assert.strictEqual(W.isFree('zuhause', 0, 100, 10, S, 'esstisch'), true, 'ohne den Esstisch');
  assert.strictEqual(W.isFree('zuhause', 1, 168, 20, S), true, 'Treppe oben ist frei (Fenster hängt an der Wand)');
  assert.strictEqual(W.isFree('zuhause', 0, 128, 1, S), true, 'Kante: [x, x + w) überschneidet sich nicht');
  assert.strictEqual(W.isFree('anderswo', 0, 100, 10, S), true, 'anderer Ort');
  PS.Sim.Cmd.pickObj(S, PS.Sim.findObj(S, 'esstisch'), true);
  assert.strictEqual(W.isFree('zuhause', 0, 100, 10, S), true, 'getragen zählt nicht');
  PS.state = S;
  assert.strictEqual(W.isFree('zuhause', 0, 50, 4), false, 'ohne S: PS.state (Kühlschrank 46–62)');
});

test('Platzierungen halten die Grenze je Ort ein (PS.LIMITS.objectsPerLoc)', () => {
  const many = [];
  for (let i = 0; i < 100; i++) many.push({ id: 'probe:k' + i, type: 'probe:kiste', loc: 'zuhause', level: 0, x: 0 });
  const { PS } = spiel({ types: { 'probe:kiste': drawBox }, placements: many });
  const S = PS.Sim.newState();
  assert.strictEqual(S.objects.length, PS.LIMITS.objectsPerLoc);
});

test('Grundhaus loaded: Radio-Musik nach dem Laden wieder an (PS.Sim.loop, sonst PS.hooks.radio)', () => {
  const { PS } = spiel();
  const calls = [];
  PS.hooks.radio = (on) => calls.push(['hooks', on]);
  const S = PS.Sim.newState();
  assert.deepStrictEqual(calls, [['hooks', false]]);
  PS.Sim.findObj(S, 'radio').state.on = true;
  PS.audio.loop = (n, on) => { calls.push(['loop', n, on]); return true; };
  PS.Packs.run('loaded', S);
  assert.deepStrictEqual(calls.slice(1), [['loop', 'radio', true]]);
});

// ---------------------------------------------------------------------------
// Kernpflege K3 (Entscheidung 5): Wand gegen Wand, Reihenfolge, Zimmergrenzen, Hotspots, entfallene Platzierungen
test('K3 isFree mit Typ: Wanddinge nur gegen Wanddinge gleicher Höhe, Bodendinge nur gegen Boden', () => {
  const { PS } = spiel({ types: {
    'probe:uhr': { w: 8, h: 8, wall: 44, draw() {} },          // über dem Herd (Herd 17 hoch), über dem Küchenfenster (24 + 18)
    'probe:bild': { w: 10, h: 10, wall: 26, draw() {} },       // gleiche Höhe wie das Küchenfenster (24 … 42)
    'probe:kiste': drawBox,
  } });
  const S = PS.Sim.newState();
  const W = PS.World;
  assert.ok(W.isFree('zuhause', 0, 64, 8, S, null, 'probe:uhr'), 'Uhr über dem Herd: Boden zählt nicht');
  assert.ok(!W.isFree('zuhause', 0, 64, 18, S), 'ohne Typ wie bisher: Boden belegt');
  assert.ok(!W.isFree('zuhause', 0, 94, 10, S, null, 'probe:bild'), 'Bild auf dem Küchenfenster: belegt');
  assert.ok(W.isFree('zuhause', 0, 94, 8, S, null, 'probe:uhr'), 'Uhr über dem Fenster: frei');
  assert.ok(!W.isFree('zuhause', 0, 64, 20, S, null, 'probe:kiste'), 'Kiste auf dem Herd: belegt');
});

test('K3 Platzierung: Portale zuerst, Orts-Besitzer vor fremden ifFree; Zimmergrenzen; Hotspots frei; dropped()', () => {
  const PS = H.load({ activate: false });
  const ort = { id: 'k3ort', width: 300, levels: [{ floorY: 190, walk: [6, 290] }] };
  const box = (more) => Object.assign({ w: 20, h: 10, draw() {} }, more || {});
  // fremdes Pack zuerst aktiviert: ohne Reihenfolge bekäme es den Platz des Besitzers
  PS.Packs.register({ id: 'k3fremd', version: 1, coreApi: 1, types: { 'k3fremd:kiste': box(), 'k3fremd:bank': box({ use: { need: 'energy', rate: 1, dur: 1, pose: 'sit', slots: [10] } }) },
    placements: [
      { id: 'k3fremd:a', type: 'k3fremd:kiste', loc: 'k3ort', level: 0, x: 100, ifFree: true },
      { id: 'k3fremd:wand', type: 'k3fremd:kiste', loc: 'zuhause', level: 0, x: 125, ifFree: true },     // ragt in die Wand 132–136
      { id: 'k3fremd:tuer', type: 'k3fremd:bank', loc: 'zuhause', level: 0, x: 370, ifFree: true },      // vor der Haustür
    ] });
  PS.Packs.register({ id: 'k3ort', version: 1, coreApi: 1, locations: [ort],
    types: { 'k3ort:tor': box({ portal: { to: 'zuhause' } }), 'k3ort:kiste': box() },
    placements: [
      { id: 'k3ort:b', type: 'k3ort:kiste', loc: 'k3ort', level: 0, x: 105, ifFree: true },
      { id: 'k3ort:tor', type: 'k3ort:tor', loc: 'k3ort', level: 0, x: 95 },
    ] });
  PS.Packs.activate({ strict: false });
  PS.U.seed(1);
  const S = PS.Sim.newState();
  const has = (id) => !!S.objects.find((o) => o.id === id);
  assert.ok(has('k3ort:tor'), 'Portal ohne ifFree steht');
  assert.ok(!has('k3ort:b') && !has('k3fremd:a'), 'neben dem Portal ist kein Platz für die Kisten');
  const dropped = PS.World.dropped();
  assert.deepStrictEqual(plain(dropped.filter((d) => d.loc === 'k3ort').map((d) => [d.id, d.why])), [['k3ort:b', 'belegt'], ['k3fremd:a', 'belegt']],
    'Besitzer vor fremden ifFree');
  const wand = S.objects.find((o) => o.id === 'k3fremd:wand');
  if (wand) assert.ok(wand.x + 20 <= 132 || wand.x >= 136, 'nie in der Wand: x ' + wand.x);
  else assert.ok(dropped.some((d) => d.id === 'k3fremd:wand'));
  assert.ok(!has('k3fremd:tuer'), 'Bank vor der Haustür entfällt');
  assert.ok(dropped.some((d) => d.id === 'k3fremd:tuer' && d.why === 'belegt'));
});

test('K7 PS.World.moveObject: Ort, Ebene, x; objectMoved mit from; wer es benutzt, hört auf', () => {
  const PS = H.load({ activate: false });
  const ev = [];
  PS.Packs.register({ id: 'k7', version: 1, coreApi: 1, locations: [{ id: 'k7', width: 300, levels: [{ floorY: 190, walk: [6, 290] }] }],
    on: { objectMoved(e) { ev.push([e.o.id, e.reason, e.from.loc, e.o.loc, e.o.x]); } } });
  PS.Packs.activate({ strict: true });
  PS.U.seed(1);
  const S = PS.Sim.newState();
  const papa = PS.Sim.findChar(S, 'papa');
  PS.Sim._internal.beginUse(S, papa, 'sofa', 0);
  assert.strictEqual(PS.World.moveObject(S, 'sofa', { x: 205 }), true, 'nur x');
  assert.strictEqual(papa.mode, 'use', 'im selben Ort und auf derselben Ebene bleibt sie sitzen');
  assert.strictEqual(PS.World.moveObject(S, 'sofa', { loc: 'k7', x: 900 }), true);
  assert.notStrictEqual(papa.mode, 'use');
  const sofa = PS.Sim.findObj(S, 'sofa');
  assert.deepStrictEqual(plain([sofa.loc, sofa.level, sofa.x]), ['k7', 0, 300 - PS.R.types.sofa.w]);
  assert.strictEqual(PS.World.moveObject(S, 'sofa', { loc: 'gibtsnicht' }), false);
  assert.strictEqual(PS.World.moveObject(S, 'sofa', { loc: 'k7', x: 900 }), false, 'nichts geändert');
  assert.deepStrictEqual(ev, [['sofa', 'move', 'zuhause', 'zuhause', 205], ['sofa', 'move', 'zuhause', 'k7', 300 - PS.R.types.sofa.w]]);
  PS.Sim.update(S, 0.1);
});
