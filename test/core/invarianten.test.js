// Invarianten (02 §8): der Prüfer selbst, lange Läufe, Fuzz und die Fehler, die der Fuzz gefunden hat.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const has = (list, part) => list.some((m) => m.includes(part));

test('Prüfer meldet Verstöße: NaN, Bedürfnis, Weg, Leiche, Typ, Partikel, Funktion', () => {
  const g = H.game();
  assert.deepStrictEqual(g.violations().length, 0);
  const [mama, papa] = g.S.chars;
  mama.needs.fun = NaN;
  papa.needs.hunger = 2;
  papa.x = -30;
  g.PS.Sim.findObj(g.S, 'sofa').occ = ['kind', null];
  g.S.objects.push({ id: 'quatsch', type: 'gibtsnicht', level: 0, x: 1, state: {} });
  for (let i = 0; i < 201; i++) g.S.particles.push({ kind: 'heart', x: 0, y: 0, t: 0, life: 1 });
  g.S.chars[2].look.f = function () {};
  const v = g.violations();
  for (const part of ['S.chars[0].needs.fun = NaN', 'papa.hunger = 2', 'außerhalb des Wegs: papa', 'Leiche in sofa.occ[0]: kind',
    'unbekannter Typ: quatsch', 'zu viele Partikel', 'Funktion in S.chars[2].look.f']) {
    assert.ok(has(v, part), part + ' fehlt in ' + JSON.stringify(v));
  }
  assert.throws(() => g.check(), /Invarianten verletzt/);
});

test('Prüfer meldet Figuren, die festhängen, aber nicht Schlafende', () => {
  const g = H.game();
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  g.PS.Sim._internal.beginUse(g.S, kind, 'kinderbett', 0);
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  mama.mode = 'chat';                // tut nichts, ohne Partner
  g.S.time += 121;                   // ohne Simulation: niemand hat sich bewegt
  const v = g.violations();
  assert.ok(has(v, 'hängt fest: mama'), JSON.stringify(v));
  assert.ok(has(v, 'hängt fest: papa'));
  assert.ok(!has(v, 'hängt fest: kind'), 'Schlafen ist erlaubt');
});

test('Prüfer: kurze busy-Aktionen nacheinander am selben Fleck hängen nicht fest, eine stehende busy-Uhr schon (Dauertest)', () => {
  const g = H.game();
  const papa = g.PS.Sim.findChar(g.S, 'papa');
  const w = g.PS.Debug.watch();
  const sekunde = () => { g.S.time += 1; if (typeof g.S.gameTime === 'number') g.S.gameTime += 1; w.update(g.S); };
  papa.mode = 'busy';
  for (let i = 0; i < 300; i++) {                  // wie das Baby: sitzen 12 s, dösen 25 s, … immer am selben x
    if (!papa.busy || papa.busy.t >= papa.busy.dur) papa.busy = { action: 'probe', dur: i % 3 ? 25 : 12, t: 0 };
    papa.busy.t += 1;
    sekunde();
  }
  assert.ok(!has(w.stuck(g.S), 'hängt fest: papa'), JSON.stringify(w.stuck(g.S)));
  for (let i = 0; i < 130; i++) sekunde();          // Uhr der Aktion steht: das ist festhängen
  assert.ok(has(w.stuck(g.S), 'hängt fest: papa'));
});

test('Wer ein Möbel benutzt, steht in dessen Platzliste', () => {
  const g = H.game();
  const papa = g.PS.Sim.findChar(g.S, 'papa');
  g.PS.Sim._internal.beginUse(g.S, papa, 'sofa', 0);
  g.check();
  g.PS.Sim.findObj(g.S, 'sofa').occ[0] = null;
  assert.ok(has(g.violations(), 'papa benutzt sofa[0], steht dort aber nicht'));
});

for (const seed of [1, 2, 3]) {
  test(`60 Minuten von selbst (Startwert ${seed}): alle Invarianten jede Minute`, () => {
    const g = H.game({ seed });
    for (let m = 0; m < 60; m++) g.run(60).check();
  });
}

for (const seed of [1, 2, 3, 4, 5]) {
  test(`10 Minuten Kinder-Eingaben (Fuzz, Startwert ${seed}) mit Zeichnen`, () => {
    const stats = H.game({ seed }).fuzz(600, { renderEvery: 20, dayToggle: 45 });
    assert.ok(stats.taps > 100 && stats.drags > 50, JSON.stringify(stats));
  });
}

test('20 Minuten nur Tragen mit häufigem Tag/Nacht-Wechsel', () => {
  const stats = H.game({ seed: 9 }).fuzz(1200, { taps: false, dayToggle: 7 });
  assert.ok(stats.drags > 300 && stats.taps === 0);
});

test('PS.Debug.run unter Node: läuft fehlerfrei und deterministisch', () => {
  const a = H.load().Debug.run({ seconds: 300, fuzz: true, renderEvery: 25, seed: 4 });
  const b = H.load().Debug.run({ seconds: 300, fuzz: true, renderEvery: 25, seed: 4 });
  assert.ok(a.ok, JSON.stringify(a.errors.concat(a.invariants)));
  assert.strictEqual(a.hash, b.hash);
  assert.strictEqual(a.counts.rngInDraw, 0);
  // HD: Möbel, Ort und Figuren sind Bilder; gezählt wird je Bild fillRect + drawImage (Himmel, Nacht, Effekte als Rechtecke)
  assert.ok(a.frames === 120 && a.counts.fillRectMax + a.counts.drawImageMax > 150 && a.counts.drawImageMax > 20,
    JSON.stringify(a.counts));
});

// ---------------------------------------------------------------------------
// Vom Fuzz gefunden und behoben

test('Wunsch des Kindes: wer zum besetzten Möbel läuft, gibt den Platz ab (keine Doppelbelegung)', () => {
  const g = H.game();
  const { Sim } = g.PS;
  const [mama, papa] = g.S.chars;
  const wanne = Sim.findObj(g.S, 'badewanne');
  assert.ok(Sim._internal.goUse(g.S, mama, wanne, false));   // Mama läuft hin
  assert.ok(Sim.Cmd.use(g.S, papa, wanne));                  // Kind schickt Papa
  assert.strictEqual(mama.goal, null);
  assert.strictEqual(mama.mode, 'idle');
  assert.strictEqual(wanne.occ[0], 'papa');
  g.check();
  g.run(40);
  g.check();
});

test('Fallen lassen auf ein Möbel, auf das schon jemand fällt: der Erste landet daneben', () => {
  const g = H.game();
  const { Sim } = g.PS;
  const kind = Sim.findChar(g.S, 'kind'), papa = Sim.findChar(g.S, 'papa');
  const bett = Sim.findObj(g.S, 'kinderbett');
  const r = g.PS.W.objRect(bett);
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  for (const c of [kind, papa]) {
    Sim.Cmd.pickUp(g.S, c);
    Sim.Cmd.hold(g.S, c, cx, cy - 40);
    Sim.Cmd.drop(g.S, c, cx, cy);
    g.check();
  }
  assert.strictEqual(kind.dropUse, null);
  assert.strictEqual(kind.mode, 'fall');
  g.run(1.5).check();
  assert.strictEqual(papa.mode, 'use');
  assert.strictEqual(papa.use.objId, 'kinderbett');
  assert.notStrictEqual(kind.mode, 'use');
});

test('Gespräch, das die Figur mit der größeren id beginnt, zählt richtig (kein NaN)', () => {
  const g = H.game();
  const { Sim, W } = g.PS;
  const mama = Sim.findChar(g.S, 'mama'), papa = Sim.findChar(g.S, 'papa');
  Object.assign(mama, { level: 0, x: 200, y: W.FLOOR_Y[0], mode: 'idle', cmdT: 99, route: [] });
  Object.assign(papa, { level: 0, x: 212, y: W.FLOOR_Y[0], mode: 'walk', goal: { type: 'chat', withId: 'mama' },
    route: [{ kind: 'walk', level: 0, x: 212 }] });
  const fun = [mama.needs.fun, papa.needs.fun];
  g.run(0.1);
  assert.strictEqual(mama.mode, 'chat');
  g.run(6);
  assert.ok(Number.isFinite(mama.chatTurn) && mama.chatTurn >= 4, 'mama führt: ' + mama.chatTurn);
  assert.ok(mama.needs.fun > fun[0] && papa.needs.fun > fun[1] - 5);
  g.check();
});

test('Fernseher ganz links im Garten, Staffelei an der Zimmerwand: Figur steht auf dem Weg', () => {
  const g = H.game();
  const { Sim, W } = g.PS;
  const papa = Sim.findChar(g.S, 'papa'), kind = Sim.findChar(g.S, 'kind');
  const tv = Sim.findObj(g.S, 'fernseher'), easel = Sim.findObj(g.S, 'staffelei');
  Sim.Cmd.pickObj(g.S, tv);
  Sim.Cmd.holdObj(g.S, tv, 2, 180);
  Sim.Cmd.dropObj(g.S, tv, 2, 180);
  assert.strictEqual(tv.x, 0);
  // das Doppelbett steht an dieser Wand; große Möbel stellen sich nicht mehr deckungsgleich davor (QA) → Bett weg
  const bett = Sim.findObj(g.S, 'doppelbett');
  Object.assign(bett, { level: 0, x: 440 });
  Sim.Cmd.pickObj(g.S, easel);
  Sim.Cmd.holdObj(g.S, easel, 46, 100);
  Sim.Cmd.dropObj(g.S, easel, 46, 100);
  assert.deepStrictEqual([easel.level, easel.x], [1, 44]);
  assert.ok(Sim.Cmd.use(g.S, papa, tv));
  assert.ok(Sim.Cmd.use(g.S, kind, easel));
  for (let i = 0; i < 40 && !(papa.mode === 'use' && kind.mode === 'use'); i++) g.run(1).check();
  assert.strictEqual(papa.use.pose, 'floor');
  assert.strictEqual(kind.use.pose, 'paint');
  assert.strictEqual(papa.x, W.WALK[0][0]);
  assert.strictEqual(kind.x, W.WALK[1][0]);
  g.check();
});

test('Partikel: nie mehr als 200 gleichzeitig', () => {
  const g = H.game();
  const baum = g.PS.Sim.findObj(g.S, 'baum');
  for (let i = 0; i < 60; i++) g.PS.Sim.Cmd.tapObj(g.S, baum);
  assert.strictEqual(g.S.particles.length, 200);
  g.check();
});
