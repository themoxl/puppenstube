// Tiere (02 §4.11): S.pets, Tierarten, die Katze als Pack, Grenzen, Antippen, Körbchen, Tragen. Spur E.
// Offline-Tests:  npm test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const PS = H.loadGlobal();
const { W, Sim } = PS;
const plain = (x) => JSON.parse(JSON.stringify(x));

function run(S, seconds) {
  for (let t = 0; t < seconds; t += 0.1) Sim.update(S, 0.1);
}
// Weitere Orte für Grenz-Tests: Kopien von zuhause (bis Spur D echte Orte bringt)
function withPlaces(g, ids) {
  const Loc = g.PS.Loc, base = Loc.get, home = base('zuhause'), fake = {};
  for (const id of ids) fake[id] = Object.assign({}, home, { id });
  Loc.get = (id) => fake[id] || base(id);
}

test('Katze bleibt in 30 Minuten Simulation an einem gültigen Ort', () => {
  const S = Sim.newState();
  run(S, 30 * 60);
  assert.ok(Number.isFinite(S.pets[0].x));
});

test('Katze im Fall wieder aufgehoben: Körbchen-Ziel wird vergessen (QA #2)', () => {
  const S = Sim.newState();
  // wie bei den Figuren (test/core/sim.test.js)
  const korb = Sim.findObj(S, 'katzenkorb');
  const kr = W.objRect(korb);
  Sim.Cmd.pickUp(S, S.pets[0]);
  Sim.Cmd.hold(S, S.pets[0], kr.x + 8, kr.y - 20);
  Sim.Cmd.drop(S, S.pets[0], kr.x + 8, kr.y + 2);
  Sim.Cmd.pickUp(S, S.pets[0]);
  Sim.Cmd.hold(S, S.pets[0], 300, 150);
  Sim.Cmd.drop(S, S.pets[0], 300, 150);
  run(S, 1.5);
  assert.notStrictEqual(S.pets[0].mode, 'sleep');
  assert.strictEqual(S.pets[0].y, W.FLOOR_Y[S.pets[0].level]);
});

test('Tiere stehen in S.pets: die Katze kommt aus newGame, beim Laden stellt PS.Pets.blank sie her', () => {
  const g = H.game({ seed: 2 });
  const { Pets } = g.PS;
  const k = Pets.find(g.S, 'katze');
  assert.ok(Array.isArray(g.S.pets) && g.S.pets.length === 1 && g.S.pets[0] === k);
  assert.deepStrictEqual(plain([k.id, k.species, k.home, k.loc, k.look, k.ext, k.mode, k.x, 'color' in k]),
    ['katze', 'katze', 'zuhause', 'zuhause', { color: '#f29b4a' }, {}, 'sleep', 176, false]);
  assert.ok(!('cat' in g.S), 'kein S.pets[0] mehr');
  assert.ok(Pets.isPet(g.S, k) && !Pets.isPet(g.S, g.S.chars[0]));
  g.run(120).check();
  g.roundtrip();
  // Grundzustand zum Laden: ohne Tiere; der Spielstand stellt sie still her (ohne petSpawned)
  const L = g.PS.Sim.newState({ load: true });
  assert.deepStrictEqual(plain(L.pets), []);
  const b = Pets.blank(g.S, { id: 'katze', species: 'katze' });
  assert.ok(b && b !== k && !g.S.pets.includes(b));
  assert.deepStrictEqual(plain([b.id, b.species, b.loc, b.mode, b.look]), ['katze', 'katze', 'zuhause', 'sit', { color: '#f29b4a' }]);
  assert.strictEqual(Pets.blank(g.S, { id: 'x', species: 'gibtsnicht' }), null);
});

test('Die Katze ist die Tierart katze im Kernpack katze (Maße, Töne, Körbchen, newGame)', () => {
  const g = H.game();
  const sp = g.PS.R.species.katze;
  assert.strictEqual(g.PS.Packs.owner('species', 'katze'), 'katze');
  assert.deepStrictEqual([sp.w, sp.h, sp.speed, sp.bed, sp.holdH], [12, 10, 26, 'tierbett', 8]);
  assert.ok(g.PS.Sim.findObj(g.S, 'katzenkorb') && g.PS.World.hasTag(g.PS.Sim.findObj(g.S, 'katzenkorb'), sp.bed), 'Körbchen mit dem Tag gibt es');
  for (const k of ['tap', 'pickup', 'land', 'happy']) assert.ok(g.PS.audio.has(sp.sounds[k]), sp.sounds[k]);
  // newGame: legt die Katze an, ein zweites Mal nicht noch einmal
  const S1 = g.PS.Sim.newState(), k1 = S1.pets[0];
  g.PS.Packs.call('katze', 'newGame', S1);
  assert.ok(S1.pets.length === 1 && S1.pets[0] === k1);
  const S2 = { chars: [], objects: [] };
  g.PS.Packs.call('katze', 'newGame', S2);
  assert.deepStrictEqual(plain([S2.pets.length, S2.pets[0].id, S2.pets[0].mode, S2.pets[0].x, S2.pets[0].loc]), [1, 'katze', 'sleep', 176, 'zuhause']);
});

test('Katze antippen: miaut, Herzchen, hüpft und landet; petTapped', () => {
  const g = H.game({ seed: 3 });
  g.run(0.1);
  const heard = [];
  g.PS.hooks.sfx = (n) => heard.push(n);
  const taps = [];
  g.PS.on('petTapped', (e) => taps.push(e.pet.id));
  const k = g.S.pets[0];
  const n0 = g.S.particles.length;
  g.PS.Sim.Cmd.tapCat(g.S);                  // wie die Bedienung: ohne Tier die Katze
  assert.deepStrictEqual([k.mode, k.vy], ['hop', -70]);
  assert.deepStrictEqual(plain(g.S.particles.slice(n0).map((p) => p.kind)), ['heart', 'heart', 'heart']);
  assert.deepStrictEqual(heard, ['meow']);
  assert.deepStrictEqual(taps, ['katze']);
  g.run(1);
  assert.deepStrictEqual([k.mode, k.y], ['sit', W.FLOOR_Y[k.level]]);
  g.PS.Pets.tap(g.S, k);
  assert.deepStrictEqual(taps, ['katze', 'katze']);
  g.check();
});

test('Katze aufs Körbchen fallen lassen → schläft dort (mit dem Finger über Cmd und über PS.Pets.drop)', () => {
  for (const how of ['Cmd', 'Pets']) {
    const g = H.game({ seed: 4 });
    g.run(0.1);
    const { Sim: S_, Pets } = g.PS;
    const k = Pets.find(g.S, 'katze'), korb = S_.findObj(g.S, 'katzenkorb');
    const r = W.objRect(korb);
    Object.assign(k, { mode: 'sit', wait: 99, x: 300, y: W.FLOOR_Y[0], level: 0 });
    const api = how === 'Cmd' ? S_.Cmd : { pickUp: Pets.pickUp, hold: Pets.hold, drop: Pets.drop };
    api.pickUp(g.S, k);
    assert.strictEqual(k.mode, 'held');
    api.hold(g.S, k, r.x + 8, r.y - 30);
    api.drop(g.S, k, r.x + 8, r.y + 2);
    assert.deepStrictEqual([k.mode, k.dropBed], ['fall', true], how);
    g.run(1);
    assert.deepStrictEqual([k.mode, k.x, k.y], ['sleep', korb.x + 8, W.FLOOR_Y[korb.level] - 3], how);
    assert.ok(k.wait >= 14 && k.wait <= 30);
    let woke = false;
    for (let t = 0; t < 32 && !woke; t += 0.5) { g.run(0.5); woke = k.mode !== 'sleep'; }
    assert.ok(woke, how + ': ausgeschlafen');
    // daneben fallen lassen: landet wach auf dem Boden
    api.pickUp(g.S, k);
    api.hold(g.S, k, 450, 100);
    api.drop(g.S, k, 450, 100);
    g.run(1.5);
    assert.deepStrictEqual([k.mode === 'sleep', k.dropBed, k.level], [false, false, 0], how);
    g.check();
  }
});

test('Tiere erzeugen: Grenzen 6 je Ort und 12 insgesamt, ids <art>~n, petSpawned; remove', () => {
  const g = H.game();
  withPlaces(g, ['ort1', 'ort2']);
  const { Pets } = g.PS;
  const seen = [];
  g.PS.on('petSpawned', (e) => seen.push(e.pet.id));
  for (let i = 0; i < 5; i++) assert.ok(Pets.spawn(g.S, 'katze', { x: 50 + i * 40 }), 'zuhause ' + i);
  assert.strictEqual(Pets.spawn(g.S, 'katze'), null, '7. Tier im Ort');
  for (let i = 0; i < 6; i++) assert.ok(Pets.spawn(g.S, 'katze', { loc: 'ort1' }), 'ort1 ' + i);
  assert.strictEqual(Pets.list(g.S).length, 12);
  assert.strictEqual(Pets.spawn(g.S, 'katze', { loc: 'ort2' }), null, '13. Tier');
  assert.deepStrictEqual(seen.slice(0, 3), ['katze~1', 'katze~2', 'katze~3']);
  assert.strictEqual(Pets.list(g.S, 'ort1').length, 6);
  const p = Pets.find(g.S, 'katze~1');
  assert.deepStrictEqual(plain([p.species, p.home, p.loc, p.level, p.x, p.mode, p.look, p.ext]),
    ['katze', 'zuhause', 'zuhause', 0, 50, 'sit', { color: '#f29b4a' }, {}]);
  assert.ok(Pets.remove(g.S, 'katze~2'));
  assert.strictEqual(Pets.remove(g.S, 'katze~2'), false);
  assert.strictEqual(Pets.list(g.S).length, 11);
  assert.strictEqual(Pets.spawn(g.S, 'katze', { loc: 'ort2', look: { color: '#4a3d3d' } }).id, 'katze~2', 'kleinste freie Nummer');
  for (const [sp, at] of [['gibtsnicht', {}], ['katze', { loc: 'nirgends' }], ['katze', { id: 'katze' }]]) {
    assert.strictEqual(Pets.spawn(g.S, sp, at), null, sp + ' ' + JSON.stringify(at));
  }
});

test('Weitere Tierart aus einem Pack: generische Tiermaschine (folgen, zeichnen, antippen, Trefferfläche)', () => {
  const P = H.load({ activate: false });
  let drawn = 0;
  P.Packs.register({ id: 'probe', version: 1, coreApi: 1,
    species: { 'probe:hund': { w: 14, h: 11, holdH: 9, speed: 32, sounds: { tap: 'pop' },
      draw(S, pet) { drawn++; P.Art.R(pet.x - 7, pet.y - 11, 14, 11, P.C.brown); },
      decide(S, pet, ctx) { return ctx.chars.some((c) => c.id === 'kind') ? { kind: 'follow', id: 'kind', dur: 30 } : null; } } } });
  P.Packs.activate({ strict: true });
  P.U.seed(5);
  const S = P.Sim.newState();
  const hund = P.Pets.spawn(S, 'probe:hund', { level: 1, x: 100 });
  const kind = P.Sim.findChar(S, 'kind');
  assert.ok(hund && hund.id === 'probe:hund~1');
  let near = 0;
  for (let i = 0; i < 300; i++) {
    P.Sim.update(S, 0.1);
    if (hund.level === kind.level && Math.abs(hund.x - kind.x) <= 16) near++;
  }
  assert.ok(near > 100, 'folgt dem Kind (' + near + ' von 300 Schritten nah)');
  const cc = P.Debug.countingContext();
  P.Render.frame(cc, S, { camX: 0, viewW: 504, H: 216, extra: 0 }, { maxZ: P.Z.UI - 1 });
  assert.ok(drawn > 0 && cc.counts.nan === 0);
  assert.deepStrictEqual(plain(P.Pets.box(hund)), { x0: hund.x - 11, x1: hund.x + 11, y0: hund.y - 15, y1: hund.y + 3 });
  const heard = [];
  P.hooks.sfx = (n) => heard.push(n);
  P.Pets.tap(S, hund);
  assert.deepStrictEqual([hund.mode, heard[0]], ['hop', 'pop']);
  for (let i = 0; i < 20; i++) P.Sim.update(S, 0.1);
  assert.deepStrictEqual(plain(P.Debug.check(S).filter((m) => !m.startsWith('hängt'))), []);
});

test('Ort ohne Zuschauer: schlafende Katze macht keine Zzz-Partikel; im angezeigten Ort schon', () => {
  const g = H.game({ seed: 6 });
  g.S._viewLoc = 'anderswo';
  g.run(7);
  assert.strictEqual(g.S.pets[0].mode, 'sleep');
  assert.ok(!g.S.particles.some((p) => p.kind === 'zzz'));
  delete g.S._viewLoc;
  g.S.pets[0].wait = 10;
  let zzz = 0;
  for (let i = 0; i < 40; i++) {
    g.run(0.1);
    zzz += g.S.particles.filter((p) => p.kind === 'zzz' && p.t < 0.15).length;   // in diesem Schritt entstanden
  }
  assert.ok(zzz >= 1, 'Zzz im angezeigten Ort');
});

test('Spielzeit und Echtzeit: in der Pause fällt ein Tier weiter (Echtzeit), ein sitzendes wartet (Spielzeit)', () => {
  const g = H.game({ seed: 7 });
  g.run(0.1);
  const { Pets } = g.PS;
  const k = g.S.pets[0];
  Object.assign(k, { mode: 'sit', wait: 0.5, x: 300, level: 0, y: W.FLOOR_Y[0] });
  for (let i = 0; i < 20; i++) Pets.update(g.S, 0, 0.1);
  assert.deepStrictEqual([k.mode, k.wait], ['sit', 0.5]);
  Pets.pickUp(g.S, k);
  Pets.hold(g.S, k, 300, 100);
  Pets.drop(g.S, k, 300, 100);
  for (let i = 0; i < 20; i++) Pets.update(g.S, 0, 0.1);
  assert.deepStrictEqual([k.mode, k.y], ['sit', W.FLOOR_Y[k.level]]);
  const w = k.wait;
  for (let i = 0; i < 20; i++) Pets.update(g.S, 0, 0.1);
  assert.strictEqual(k.wait, w, 'wartet in der Pause');
});

test('Getragenes Tier: das Kind trägt die Katze; sie hüpft dabei nicht; Aufheben beendet das Tragen', () => {
  const g = H.game({ seed: 8 });
  g.run(0.1);
  const { Pets, Sim: S_ } = g.PS;
  const kind = S_.findChar(g.S, 'kind'), k = g.S.pets[0];
  assert.ok(S_.attach(g.S, k, kind));
  g.run(1);
  assert.deepStrictEqual([k.mode, k.level, k.y], ['carried', kind.level, kind.y - 5]);   // dy −h/4 (Kind 18 px)
  assert.strictEqual(Math.abs(k.x - kind.x), 6);
  Pets.tap(g.S, k);
  assert.strictEqual(k.mode, 'carried');
  assert.strictEqual(S_.attach(g.S, S_.findChar(g.S, 'mama'), k), false, 'nichts auf getragene Tiere');
  Pets.pickUp(g.S, k);
  assert.deepStrictEqual([k.mode, 'carrier' in k], ['held', false]);
  Pets.hold(g.S, k, 200, 170);
  Pets.drop(g.S, k, 200, 170);
  g.run(2).check();
  // ein Tier kann eine Figur tragen (z. B. Pony): Figur folgt dem Tier
  assert.ok(S_.attach(g.S, kind, k));
  assert.deepStrictEqual([kind.mode, kind.carrier.kind, kind.y], ['carried', 'pet', k.y - 8]);
  assert.ok(Pets.remove(g.S, 'katze') && kind.mode === 'fall', 'Tier weg: Figur fällt herunter');
});

test('Zeichnen: Katze unverändert (Trefferfläche wie bisher), mehrere Tiere ohne Zufall und NaN', () => {
  const g = H.game({ seed: 9 });
  g.run(0.1);
  const { Pets } = g.PS;
  Pets.spawn(g.S, 'katze', { x: 60, look: { color: '#4a3d3d' } });
  Pets.spawn(g.S, 'katze', { level: 1, x: 300, look: { color: '#fffaf2' } });
  g.run(30);
  const r = g.draw('state');
  assert.deepStrictEqual([r.rngCalls, r.nan], [0, 0]);
  const k = g.S.pets[0];
  assert.deepStrictEqual(plain(Pets.box(k)), { x0: k.x - 10, x1: k.x + 10, y0: k.y - 14, y1: k.y + 3 });
  g.check();
});
