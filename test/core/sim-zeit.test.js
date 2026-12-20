// Spielzeit und echte Zeit in tickOnce, grobe Simulation unsichtbarer Orte (Spur A, Teilschritt A5;
// 02 §4.9, §4.12 KW3, §4.13 KW8). Abnahme A5 (02 §5.2): tickOnce(S, 0, dt) lässt Bedürfnisse und clock stehen,
// c.anim läuft, ein Befehl des Kindes läuft weiter; ein Ort ohne Zuschauer erzeugt keine Partikel und keine Töne.
// Offline:  npm test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const plain = (x) => JSON.parse(JSON.stringify(x));

// Spiel mit Probe-Pack (zählt tick/tickSlow); hooks zählen Töne und Plappern
function spiel(def, seed) {
  const PS = H.load({ activate: false });
  const ticks = { tick: [], slow: 0 };
  PS.Packs.register(Object.assign({ id: 'probe', version: 1, coreApi: 1,
    tick(S, dt, rdt) { ticks.tick.push([dt, rdt]); },
    tickSlow() { ticks.slow++; } }, def || {}));
  PS.Packs.activate({ strict: true });
  PS.U.seed(seed || 1);
  const S = PS.Sim.newState();
  PS.state = S;
  const sounds = [], babble = [];
  PS.hooks.sfx = (name) => { sounds.push(name); };
  PS.hooks.babble = () => { babble.push(1); return 0.5; };
  return { PS, S, ticks, sounds, babble, c: (id) => PS.Sim.findChar(S, id), o: (id) => PS.Sim.findObj(S, id) };
}
// Pause: n Teilschritte mit Spielzeit 0 und echter Zeit dt
function pause(g, sec, dt) {
  dt = dt || 0.1;
  for (let i = 0, n = Math.round(sec / dt); i < n; i++) g.PS.Sim.tickOnce(g.S, 0, dt);
}
const needsOf = (S) => S.chars.map((c) => plain(c.needs));

test('Pause: tickOnce(S, 0, dt) lässt Bedürfnisse, clock und Benutzen stehen; c.anim und S.time laufen', () => {
  const g = spiel();
  g.PS.Sim.update(g.S, 0.1);
  const n0 = needsOf(g.S), clock = g.S.clock, anim = g.S.chars.map((c) => c.anim), t0 = g.S.time;
  const modes = g.S.chars.map((c) => c.mode), pos = g.S.chars.map((c) => [c.level, c.x]);
  pause(g, 60);
  assert.deepStrictEqual(needsOf(g.S), n0, 'Bedürfnisse stehen');
  assert.strictEqual(g.S.clock, clock, 'clock steht');
  assert.ok(Math.abs(g.S.time - t0 - 60) < 1e-6, 'S.time ist echte Zeit');
  g.S.chars.forEach((c, i) => assert.ok(Math.abs(c.anim - anim[i] - 60) < 1e-6, c.id + '.anim läuft'));
  assert.deepStrictEqual(g.S.chars.map((c) => c.mode), modes, 'niemand entscheidet in der Pause');
  assert.deepStrictEqual(g.S.chars.map((c) => [c.level, c.x]), pos, 'ohne Befehl läuft niemand');
  // tick der Packs mit Spielzeit 0 und echter Zeit; tickSlow steht
  const last = g.ticks.tick[g.ticks.tick.length - 1];
  assert.deepStrictEqual(last, [0, 0.1]);
  const slow = g.ticks.slow;
  pause(g, 5);
  assert.strictEqual(g.ticks.slow, slow, 'tickSlow steht in der Pause');
});

test('Pause: ein Befehl des Kindes läuft weiter (Hingehen und Benutzen), Benutzen beginnt, Fortschritt steht', () => {
  const g = spiel();
  const mama = g.c('mama'), sofa = g.o('sofa');
  for (const c of g.S.chars) g.PS.Sim.cancel(g.S, c);
  g.PS.Sim.Cmd.goto(g.S, mama, 0, 300);
  pause(g, 15);
  assert.strictEqual(mama.mode, 'idle');
  assert.ok(Math.abs(mama.x - 300) < 1e-6, 'angekommen: ' + mama.x);
  const starts = [];
  g.PS.on('objectUseStart', (e) => starts.push(e));
  assert.ok(g.PS.Sim.Cmd.use(g.S, mama, sofa));
  pause(g, 15);
  assert.strictEqual(mama.mode, 'use');
  assert.strictEqual(mama.use.objId, 'sofa');
  assert.strictEqual(mama.use.t, 0, 'Benutzen schreitet in der Pause nicht fort');
  assert.strictEqual(starts.length, 1);
  assert.strictEqual(starts[0].fromUser, true, 'objectUseStart.fromUser');
  // eigener Weg (nicht vom Kind) bleibt in der Pause stehen
  const papa = g.c('papa');
  g.PS.Sim._internal.go(g.S, papa, 0, papa.x > 200 ? 100 : 300, { type: 'goto' });
  const x0 = papa.x;
  pause(g, 3);
  assert.strictEqual(papa.x, x0);
  assert.strictEqual(papa.mode, 'walk');
});

test('Tempo 3: ein Weg des Kindes läuft so schnell wie die Spielzeit, ein eigener auch', () => {
  const g = spiel();
  const mama = g.c('mama');
  for (const c of g.S.chars) g.PS.Sim.cancel(g.S, c);
  mama.x = 100; mama.level = 0;
  g.PS.Sim.Cmd.goto(g.S, mama, 0, 300);
  g.PS.Sim.tickOnce(g.S, 0.3, 0.1);
  assert.ok(Math.abs(mama.x - (100 + 0.3 * g.PS.Sim.metricsOf(mama).speed)) < 1e-6, 'max(1, Tempo) × echte Zeit: ' + mama.x);
});

test('Pause: Antippen reagiert (Wackeln, Tür, Partikel in echter Zeit), die Schaukel schwingt aus', () => {
  const g = spiel();
  const kiste = g.o('spielkiste'), schaukel = g.o('schaukel');
  g.PS.Sim.Cmd.tapObj(g.S, kiste);
  assert.ok(kiste.state.open > 0 && g.S.particles.length > 0);
  g.PS.Sim.Cmd.tapObj(g.S, schaukel);
  assert.strictEqual(schaukel.state.v, 1);
  pause(g, 2);
  assert.strictEqual(kiste.state.open, 0, 'Tür geht in echter Zeit zu');
  assert.ok(schaukel.state.v < 1, 'Schaukel schwingt in echter Zeit aus');
  pause(g, 3);
  assert.strictEqual(g.S.particles.length, 0, 'Partikel vergehen in echter Zeit');
});

test('Abklingzeiten zählen Spielzeit (S.gameTime von Spur E, sonst eigene Spielzeit)', () => {
  const g = spiel();
  const mama = g.c('mama');
  assert.strictEqual(g.PS.Sim.gameNow(g.S), g.S.time, 'vor dem ersten Schritt: S.time');
  g.PS.Sim.update(g.S, 0.1);
  pause(g, 10);
  assert.ok(Math.abs(g.PS.Sim.gameNow(g.S) - 0.1) < 1e-9, 'Spielzeit steht in der Pause');
  // mit S.gameTime (Spur E zählt sie in PS.Time.step) gilt nur sie
  g.S.gameTime = 500;
  assert.strictEqual(g.PS.Sim.gameNow(g.S), 500);
  mama._cd = { 'kern:streicheln': 520 };
  assert.ok(!g.PS.Sim.Autonomy.rank(g.S, mama).some((p) => p.id === 'kern:streicheln'), 'Abklingzeit läuft noch');
  g.S.gameTime = 521;
  assert.ok(g.PS.Sim.Autonomy.rank(g.S, mama).some((p) => p.id === 'kern:streicheln'), 'Abklingzeit vorbei');
});

test('Filter walkSpeed ändert die Laufgeschwindigkeit (02 §4.9)', () => {
  const g = spiel({ filters: { walkSpeed(v, e) { return e.c.id === 'mama' ? v * 2 : v; } } });
  const mama = g.c('mama'), papa = g.c('papa');
  assert.strictEqual(g.PS.Sim.walkSpeed(g.S, mama), 60);
  assert.strictEqual(g.PS.Sim.walkSpeed(g.S, papa), 30);
});

test('Ohne Zuschauer: keine Partikel, keine Töne, kein Plappern, keine fx; gerechnet wird alle 0,5 s', () => {
  const g = spiel();
  g.PS.Sim.updateCat = () => {};          // Tiere gehören Spur E (PS.Pets.update fragt isVisible selbst)
  g.S._viewLoc = 'woanders';             // kein Ort mit Figuren wird angezeigt
  const uses = [], fx = [];
  g.PS.on('objectUseStart', (e) => uses.push(e.o.id));
  // jeder fx-Effekt einer Pose zählt mit
  for (const name of Object.keys(g.PS.R.poses)) {
    const p = g.PS.R.poses[name];
    if (!p.fx || !p.fx.run) continue;
    const run0 = p.fx.run;
    p.fx.run = function () { fx.push(name); return run0.apply(this, arguments); };
  }
  const mama = g.c('mama');
  const n0 = mama.needs.hunger + mama.needs.fun + mama.needs.hygiene + mama.needs.energy;
  // je 5 Teilschritte (0,5 s) genau ein Schritt der Figur mit der gesammelten Zeit
  const a0 = mama.anim;
  for (let i = 0; i < 4; i++) g.PS.Sim.update(g.S, 0.1);
  assert.strictEqual(mama.anim, a0, 'noch nicht gerechnet');
  g.PS.Sim.update(g.S, 0.1);
  assert.ok(Math.abs(mama.anim - a0 - 0.5) < 1e-9, 'nach 0,5 s mit gesammelter Zeit');
  for (let i = 0; i < 6000; i++) g.PS.Sim.update(g.S, 0.1);
  assert.deepStrictEqual(g.sounds, [], 'keine Töne');
  assert.strictEqual(g.babble.length, 0, 'kein Plappern');
  assert.strictEqual(g.S.particles.length, 0, 'keine Partikel');
  assert.strictEqual(fx.length, 0, 'keine fx');
  assert.ok(uses.length >= 5, 'die Figuren leben weiter: ' + uses.length + ' Möbel benutzt');
  const n1 = mama.needs.hunger + mama.needs.fun + mama.needs.hygiene + mama.needs.energy;
  assert.ok(n1 !== n0, 'Bedürfnisse ändern sich');
  // Gegenprobe: mit Zuschauer gibt es fx, Töne und Partikel
  g.S._viewLoc = 'zuhause';
  for (let i = 0; i < 3000; i++) g.PS.Sim.update(g.S, 0.1);
  assert.ok(fx.length > 0 && g.sounds.length > 0 && g.babble.length > 0, 'mit Zuschauer: fx, Töne, Plappern');
});

test('Grobe Simulation holt die gesammelte Zeit nach, sobald der Ort wieder angezeigt wird', () => {
  const g = spiel();
  g.S._viewLoc = 'woanders';
  const mama = g.c('mama'), a0 = mama.anim;
  for (let i = 0; i < 13; i++) g.PS.Sim.update(g.S, 0.1);          // 2 grobe Schritte, 0,3 s gesammelt
  assert.ok(Math.abs(mama.anim - a0 - 1.0) < 1e-9);
  g.S._viewLoc = 'zuhause';
  g.PS.Sim.update(g.S, 0.1);
  assert.ok(Math.abs(mama.anim - a0 - 1.4) < 1e-9, 'gesammelte 0,3 s plus dieser Schritt');
  assert.ok(!(mama._accR > 0));
  // angezeigter Ort: Partikel und Töne wie immer
  g.PS.Sim.Cmd.select(g.S, mama);
  assert.ok(g.babble.length > 0);
});

test('isVisible und sfx mit at: nur der angezeigte Ort; ohne S._viewLoc alles', () => {
  const g = spiel();
  const { Sim } = g.PS;
  assert.strictEqual(Sim.isVisible(g.S, 'zuhause'), true);
  assert.strictEqual(Sim.isVisible(g.S, 'irgendwo'), true, 'ohne S._viewLoc ist alles sichtbar');
  g.S._viewLoc = 'zuhause';
  assert.strictEqual(Sim.isVisible(g.S, 'zuhause'), true);
  assert.strictEqual(Sim.isVisible(g.S, 'spielplatz'), false);
  assert.strictEqual(Sim.isVisible(g.S, null), true, 'alte Form ohne Ort: angezeigter Ort');
  Sim.sfx('pop', { at: 'spielplatz' });
  Sim.sfx('pop', { at: g.c('mama') });
  Sim.sfx('tap');
  assert.deepStrictEqual(g.sounds, ['pop', 'tap']);
  g.S._viewLoc = 'spielplatz';
  Sim.say(g.c('kind'), 'happy', 2);
  assert.strictEqual(g.babble.length, 0, 'eine Figur in einem Ort ohne Zuschauer plappert nicht');
  assert.ok(g.c('kind').talkT > 0, 'der Mund bewegt sich trotzdem');
});

test('Schleifen: PS.Sim.loop fragt PS.audio.loop; ohne Schleifen false', () => {
  const g = spiel();
  g.PS.audio.loop = undefined;
  assert.strictEqual(g.PS.Sim.loop('radio', true), false);
  const calls = [];
  g.PS.audio.loop = (n, on) => { calls.push([n, on]); return true; };
  assert.strictEqual(g.PS.Sim.loop('radio', true), true);
  assert.deepStrictEqual(calls, [['radio', true]]);
});
