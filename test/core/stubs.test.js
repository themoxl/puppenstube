// Stub-Tabelle (02 §5.1, R3). Fundament: während der Spuren eingefroren.
//
// Maßgeblich für die Spuren: Jeder Einstiegspunkt aus 02 §4 steht in der Datei seines künftigen Besitzers.
// Gemeinsame Namensräume (z. B. PS.Sim in 20-sim.js, 22-leben.js, 25-dinge.js) sind erlaubt, aber jede
// Datei legt nur die Einträge an, die ihr hier zugewiesen sind. Geprüft wird:
//   1. jeder Eintrag entsteht beim Laden genau in seiner Datei (Dateien einzeln nacheinander geladen),
//   2. jeder Stub ist aufrufbar und wirft nicht,
//   3. neutrale Stubs (ohne effect) lassen den Zustand unverändert (H.dump vorher = nachher).
// Fundament-Dienste (01-ereignisse, 02-packs, 04-dienste) haben eigene Tests.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const H = require('../helpers/kern');

const fn = function () {};
// Zeichnen darf den Zustand eigentlich nicht ändern. Bekannte Ausnahme bis Spur A (A1, 02 §1 Befund 4):
// die Schaukel schreibt seatX/seatY in o.state. Danach (als _seatX) zählt es nicht mehr zum Zustand.
const DRAWS = { effect: 'Befund 4' };
// Datei → [Eintrag, Argumente(k) | null, { effect?: true, returns?: Wert }]
// k = { PS, S, c, kind, o, pet, cc, view }
const TABLE = {
  'src/core/10-orte.js': [
    ['PS.Loc.get', () => ['zuhause']],
    ['PS.Loc.of', (k) => [k.c]],
    ['PS.Loc.list', () => []],
    ['PS.Loc.travel', (k) => [k.S, k.c, 'park', {}], { returns: false }],
    ['PS.Loc.tickTravel', (k) => [k.S, k.c, 0.1]],
    ['PS.Loc.travelGroup', (k) => [k.S, ['mama', 'kind'], 'park', { moveVia: true }], { returns: false }],
    ['PS.Loc.path', () => ['zuhause', 'park'], { returns: null }],
  ],
  'src/core/11-kalender.js': [
    ['PS.Cal.daylight', (k) => [k.S]], ['PS.Cal.phase', (k) => [k.S]], ['PS.Cal.time', (k) => [k.S]],
    ['PS.Cal.at', (k) => [k.S, 12, 30]], ['PS.Cal.weekday', (k) => [k.S], { returns: 0 }],
    ['PS.Cal.isWorkday', (k) => [k.S], { returns: true }], ['PS.Cal.season', (k) => [k.S], { returns: 'fruehling' }],
    ['PS.Time.set', (k) => [k.S, 1], { returns: false }], ['PS.Time.speed', (k) => [k.S], { returns: 1 }],
    ['PS.Time.step', (k) => [k.S, 0.1, fn], { effect: true }],   // zählt S.gameTime
    ['PS.Env.weather', (k) => [k.S], { returns: 'klar' }], ['PS.Env.intensity', (k) => [k.S], { returns: 0 }],
    ['PS.Env.temp', (k) => [k.S], { returns: 18 }], ['PS.Env.setWeather', (k) => [k.S, 'regen', 1], { returns: false }],
  ],
  'src/core/20-sim.js': [
    ['PS.Sim.walkTo', (k) => [k.S, k.c, k.o, { action: 'probe:x' }], { returns: false }],
    ['PS.Sim.busy', (k) => [k.S, k.c, { dur: 2, pose: 'idle', action: 'probe:x' }], { returns: false }],
    ['PS.Sim.isVisible', (k) => [k.S, 'zuhause'], { returns: true }],
    ['PS.Sim.sfx', () => ['tap']],
    ['PS.Sim.loop', () => ['probe:gibtsnicht', true], { returns: false }],
    ['PS.Sim.say', (k) => [k.c, 'happy', 2], { effect: true }],
    ['PS.Sim.tickOnce', (k) => [k.S, 0.1, 0.1], { effect: true }],
    ['PS.Sim.travelGroup', (k) => [k.S, ['mama'], 'park', {}], { returns: false }],
    ['PS.Sim.Cmd.travel', (k) => [k.S, k.c, 'park', {}], { returns: false }],
  ],
  'src/core/21-autonomie.js': [
    ['PS.Sim.Autonomy.rank', (k) => [k.S, k.c]],
    ['PS.Sim.Autonomy.decide', (k) => [k.S, k.c], { effect: true }],
    ['PS.Sim.Autonomy.runAction', (k) => [k.S, k.c, 'probe:x', 'sofa', { fromUser: true }], { returns: false }],
  ],
  'src/core/22-leben.js': [
    ['PS.Life.stage', (k) => [k.c], { returns: 'erwachsen' }], ['PS.Life.metrics', (k) => [k.kind]],
    ['PS.Life.spawn', (k) => [k.S, { stage: 'kind', look: {} }, { loc: 'nirgends' }], { returns: null }],
    ['PS.Life.remove', (k) => [k.S, 'niemand', 'auszug'], { returns: false }],
    ['PS.Life.setStage', (k) => [k.S, k.c, 'erwachsen'], { returns: false }],   // Mama ist schon erwachsen
    ['PS.Life.rel', (k) => [k.S, k.c, k.kind], { returns: 0 }], ['PS.Life.bump', (k) => [k.S, k.c, k.kind, -3]],   // Freundschaft sinkt nie
    ['PS.Life.hearts', (k) => [k.S, k.c, k.kind], { returns: 0 }], ['PS.Life.family', (k) => [k.S, k.c]],
    ['PS.Life.setHome', (k) => [k.S, k.c, 'zuhause'], { returns: false }],   // unverändert
    ['PS.Life.leave', (k) => [k.S, { id: 'niemand' }, 'heimweg', {}], { returns: false }],
    ['PS.Life.recall', (k) => [k.S, 'mama', {}], { returns: null }],
    ['PS.Life.sendAway', (k) => [k.S, k.c, { reason: 'arbeit' }], { returns: false }],   // until fehlt
    ['PS.Life.away', (k) => [k.S]], ['PS.Life.tickCarried', (k) => [k.S, k.kind]],
    ['PS.Sim.attach', (k) => [k.S, k.kind, k.kind, { dx: 4, dy: -6 }], { returns: false }],   // an sich selbst
    ['PS.Sim.detach', (k) => [k.S, k.kind], { returns: false }],
  ],
  'src/core/23-tiere.js': [
    ['PS.Pets.list', (k) => [k.S]], ['PS.Pets.find', (k) => [k.S, 'katze']],
    ['PS.Pets.spawn', (k) => [k.S, 'gibtsnicht', {}], { returns: null }], ['PS.Pets.remove', (k) => [k.S, 'gibtsnicht'], { returns: false }],
    ['PS.Pets.box', (k) => [k.pet]], ['PS.Pets.draw', (k) => [k.S, k.pet], DRAWS],
  ],
  'src/core/24-welt.js': [
    ['PS.World.addObject', (k) => [k.S, { type: 'probe:gibtsnicht', loc: 'zuhause', level: 0, x: 100 }], { returns: null }],
    ['PS.World.removeObject', (k) => [k.S, 'probe:gibtsnicht'], { returns: false }],
    ['PS.World.isFree', (k) => ['zuhause', 1, 168, 12, k.S], { returns: true }],   // Treppenabsatz oben ist frei
  ],
  'src/core/25-dinge.js': [
    ['PS.Sim.give', (k) => [k.S, k.c, 'probe:ding', {}], { returns: false }], ['PS.Sim.take', (k) => [k.S, k.c], { returns: null }],
    ['PS.Sim.putDown', (k) => [k.S, k.c], { returns: false }], ['PS.Sim.useItem', (k) => [k.S, k.c], { returns: false }],
    ['PS.Sim.dropAt', (k) => [k.S, k.c, 100, 150], { returns: false }],
  ],
  'src/core/26-partikel.js': [
    ['PS.Sim.puff', (k) => [k.S, 'zuhause', 'heart', 100, 100, 2, { vy: -10 }], { effect: true }],
  ],
  'src/core/27-zustaende.js': [
    ['PS.Life.addCondition', (k) => [k.S, k.c, 'probe:schniefig', { dauer: 60 }], { returns: false }],
    ['PS.Life.cureCondition', (k) => [k.S, k.c, 'probe:schniefig'], { returns: false }],
    ['PS.Life.hasCondition', (k) => [k.S, k.c, 'probe:schniefig'], { returns: false }],
    ['PS.Life.conditions', (k) => [k.S, k.c]],
  ],
  'src/core/30-audio.js': [
    ['PS.audio.define', () => ['probe:ton', fn], { returns: true }], ['PS.audio.has', () => ['tap'], { returns: true }],
    ['PS.audio.defineLoop', () => ['probe:schleife', { start: fn }], { returns: true }],
    ['PS.audio.defineAmbient', () => ['probe:umgebung', { day: [], night: [] }], { returns: true }],
    ['PS.audio.loop', () => ['probe:schleife', true], { returns: false }],
  ],
  'src/core/40-art.js': [
    ['PS.Art.theme', () => ['laub', '#00ff00'], { returns: '#00ff00' }],
    ['PS.Art.sprite', () => ['probe', 4, 4, fn]],
    ['PS.Art.drawObjects', (k) => [k.S, k.view, k.PS.Z.OBJECTS], DRAWS],
    ['PS.Art.drawActors', (k) => [k.S, k.view, k.PS.Z.ACTORS], DRAWS],
  ],
  'src/core/42-render.js': [
    ['PS.Render.frame', (k) => [k.cc, k.S, k.view, { maxZ: k.PS.Z.UI - 1 }], DRAWS],
  ],
  'src/core/43-himmel.js': [
    ['PS.Theme.set', () => ['wetter', { laub: '#e8a33c' }], { returns: false }],
    ['PS.Theme.clear', () => ['wetter'], { returns: false }],
    ['PS.Theme.get', () => ['laub', '#123456'], { returns: '#123456' }],
  ],
  'src/core/50-save.js': [
    ['PS.Settings.get', () => ['kern', 'gibtsnicht'], { returns: undefined }],
    ['PS.Settings.set', () => ['probe', 'an', true], { returns: true }],
  ],
  'src/core/60-ui.js': [
    ['PS.UI.panel.open', () => [{ id: 'probe:tafel', tabs: [] }], { returns: false }], ['PS.UI.panel.close', () => []],
    ['PS.UI.panel.isOpen', () => [], { returns: false }], ['PS.UI.pushMode', () => ['probe:modus'], { returns: false }],
    ['PS.UI.popMode', () => [], { returns: false }], ['PS.UI.mode', () => [], { returns: null }],
    ['PS.UI.showLocation', () => ['zuhause'], { returns: true }],
  ],
};

function sameState(a, b, name) {
  if (a === b) return;
  let i = 0;
  while (a[i] === b[i]) i++;
  assert.fail(name + ' verändert den Zustand ab Zeichen ' + i + ':\n  vorher:  …' + a.slice(Math.max(0, i - 80), i + 40) +
    '\n  nachher: …' + b.slice(Math.max(0, i - 80), i + 40));
}
const resolve = (PS, name) => name.split('.').slice(1).reduce((o, k) => (o == null ? undefined : o[k]), PS);
const ALL = [];
for (const file of Object.keys(TABLE)) for (const [name, args, opts] of TABLE[file]) ALL.push({ file, name, args, opts: opts || {} });

test('Stub-Tabelle: jeder Eintrag entsteht genau in der Datei seines Besitzers', () => {
  const ctx = vm.createContext({ console });
  const firstSeen = {};
  for (const f of H.files()) {
    new vm.Script(fs.readFileSync(path.join(H.ROOT, f), 'utf8'), { filename: f }).runInContext(ctx);
    for (const e of ALL) if (!firstSeen[e.name] && typeof resolve(ctx.PS, e.name) === 'function') firstSeen[e.name] = f;
  }
  const wrong = ALL.filter((e) => firstSeen[e.name] !== e.file).map((e) => `${e.name}: erwartet ${e.file}, gefunden ${firstSeen[e.name] || 'nirgends'}`);
  assert.deepStrictEqual(wrong, []);
  for (const file of Object.keys(TABLE)) assert.ok(H.files().includes(file), file + ' fehlt im Manifest');
});

test('Jeder Stub ist aufrufbar und wirft nicht; neutrale Stubs ändern den Zustand nicht', () => {
  for (const e of ALL) {
    const g = H.game({ seed: 3 });
    const PS = g.PS, S = g.S;
    const cc = PS.Debug.countingContext();
    const view = { camX: 0, viewW: 504, H: 216, extra: 0 };
    PS.Art.begin(cc, view);
    const k = { PS, S, c: PS.Sim.findChar(S, 'mama'), kind: PS.Sim.findChar(S, 'kind'), o: PS.Sim.findObj(S, 'sofa'), pet: PS.Pets.list(S)[0], cc, view };
    const before = g.dump();
    const f = resolve(PS, e.name);
    assert.strictEqual(typeof f, 'function', e.name);
    const parent = resolve(PS, e.name.split('.').slice(0, -1).join('.'));
    let r;
    assert.doesNotThrow(() => { r = f.apply(parent, e.args(k)); }, e.name);
    if ('returns' in e.opts) assert.strictEqual(r, e.opts.returns, e.name + ' liefert ' + r);
    if (!e.opts.effect) sameState(before, g.dump(), e.name);
    g.check();
  }
});

test('Ortsobjekt L von zuhause hat alle Methoden aus 02 §4.12 und umhüllt die heutige Geometrie', () => {
  const PS = H.load();
  const L = PS.Loc.get('zuhause');
  for (const m of ['route', 'distance', 'clampX', 'floorY', 'stairPos', 'objRect', 'roomAt', 'isFree', 'landing',
    'tapTarget', 'dropRange', 'isOutdoor', 'ground', 'backdrop']) assert.strictEqual(typeof L[m], 'function', m);
  assert.strictEqual(PS.Loc.get(), L);
  assert.strictEqual(PS.Loc.get('nirgends'), null);
  assert.strictEqual(L.width, PS.WORLD_W);
  assert.strictEqual(L.floorY(1), PS.W.FLOOR_Y[1]);
  assert.strictEqual(L.route, PS.W.route);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(L.tapTarget(250, 100))), { level: 1, x: 250 });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(L.tapTarget(450, 185))), { level: 0, x: 450 });
  assert.strictEqual(L.tapTarget(450, 20), null, 'Himmel');
  assert.ok(L.isOutdoor(10, 180) && !L.isOutdoor(250, 150));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(PS.Loc.list())), ['zuhause']);
});

test('Nähte: Tiere über PS.Pets, Kalender und Leben über PS.Cal/PS.Life, Ton-Helfer offen', () => {
  const g = H.game({ seed: 4 });
  const PS = g.PS, S = g.S;
  const cat = PS.Pets.list(S)[0];
  assert.strictEqual(cat, S.pets[0]);
  assert.strictEqual(PS.Pets.find(S, 'katze'), cat);
  const b = PS.Pets.box(cat);
  assert.strictEqual(PS.UI.hitWorld(cat.x, cat.y - 4).kind, 'cat');
  assert.ok(b.x0 < cat.x && b.x1 > cat.x && b.y0 < cat.y && b.y1 > cat.y);
  assert.strictEqual(PS.Life.metrics(PS.Sim.findChar(S, 'kind')).h, 18);
  assert.strictEqual(PS.Life.metrics(PS.Sim.findChar(S, 'papa')).h, 24);
  for (const [clock, h, m] of [[0, 7, 0], [0.35, 13, 0], [0.725, 19, 30], [0.85, 1, 0], [0.975, 6, 30]]) {
    const t = PS.Cal.time({ clock });
    assert.deepStrictEqual([t.h, t.m], [h, m], 'clock ' + clock);
    assert.ok(Math.abs(PS.Cal.at({}, h, m) - clock) < 1e-9, 'at ' + h + ':' + m);
  }
  assert.strictEqual(PS.Cal.season({ day: 8 }), 'sommer');
  assert.strictEqual(PS.Cal.isWorkday({ day: 5 }), false);
  assert.strictEqual(PS.Cal.daylight(S), PS.Sim.daylight(S.clock));
  for (const h of ['T', 'N', 'VO', 'filt', 'noiseBuf', 'curve', 'env', 'rnd']) assert.strictEqual(typeof PS.audio.synth[h], 'function', h);
  assert.ok(!PS.audio.has('probe:ton') && PS.audio.define('probe:ton', () => 0) && PS.audio.has('probe:ton'));
  assert.strictEqual(PS.Art.sprite('k', 2, 2, () => {}), PS.Art.sprite('k', 2, 2, () => {}), 'je Schlüssel einmal');
  PS.Settings.set('probe', 'an', 7);
  assert.strictEqual(PS.Settings.get('probe', 'an'), 7);
});

test('puff: neue Form mit Ort und alte Form ohne Ort erzeugen dieselben Partikel', () => {
  const a = H.game({ seed: 9 }), b = H.game({ seed: 9 });
  a.PS.Sim.puff(a.S, 'heart', 50, 60, 3, { vy: -10 });
  b.PS.Sim.puff(b.S, 'zuhause', 'heart', 50, 60, 3, { vy: -10 });
  const strip = (ps) => JSON.stringify(ps.map((p) => Object.assign({}, p, { loc: undefined })));
  assert.strictEqual(strip(a.S.particles), strip(b.S.particles));
  assert.ok(b.S.particles.every((p) => p.loc === 'zuhause') && a.S.particles.every((p) => !('loc' in p)));
});
