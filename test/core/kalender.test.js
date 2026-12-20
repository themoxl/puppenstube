// Kalender: Tageslicht, Tag/Nacht umschalten, Spieltage, Wochentage, Jahreszeiten (02 §4.13). Spur E.
// Offline-Tests:  npm test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const PS = H.loadGlobal();
const { Sim } = PS;
// Objekte aus dem vm-Kontext eines H.game haben eigene Prototypen
const plain = (x) => JSON.parse(JSON.stringify(x));

// Spieltag weiterschalten wie das Kind: Tag → Nacht → Morgen (toggleDay), dann ein Schritt
// (Der Kalender vergleicht mit dem zuletzt gesehenen Stand; im Spiel läuft vor jedem Antippen ein Bild.)
function nextDay(g) {
  const { Cmd } = g.PS.Sim;
  if (!g.S._cal) g.run(0.1);
  if (g.PS.Sim.daylight(g.S.clock) >= 0.5) Cmd.toggleDay(g.S);
  Cmd.toggleDay(g.S);
  g.run(0.1);
}

test('Tag und Nacht: Umschalten weckt Schläfer am Morgen', () => {
  assert.strictEqual(Sim.daylight(0.3), 1);
  assert.strictEqual(Sim.daylight(0.85), 0);
  assert.ok(Sim.daylight(0.725) > 0 && Sim.daylight(0.725) < 1);
  const S = Sim.newState();
  S.clock = 0.8;
  const kind = Sim.findChar(S, 'kind');
  Sim._internal.beginUse(S, kind, 'kinderbett', 0);
  Sim.Cmd.toggleDay(S);
  assert.ok(Sim.daylight(S.clock) > 0.5);
  assert.strictEqual(kind.mode, 'idle');
});

test('3 Spieltage simuliert → genau 3× dayStart (mit Wochentag, Werktag) und 3× nightStart', () => {
  const g = H.game({ seed: 2 });
  const days = [], nights = [];
  g.PS.on('dayStart', (e) => days.push([e.day, e.weekday, e.workday, e.S === g.S]));
  g.PS.on('nightStart', (e) => nights.push(e.day));
  g.run(3 * g.PS.Cal.DAY_SECONDS);
  assert.deepStrictEqual(days, [[1, 1, true, true], [2, 2, true, true], [3, 3, true, true]]);
  assert.deepStrictEqual(nights, [0, 1, 2]);
  assert.strictEqual(g.S.day, 3);
  g.check();
});

test('toggleDay zählt richtig: Nacht → Morgen ist ein neuer Tag, Tag → Nacht nicht', () => {
  const g = H.game();
  const { Cmd } = g.PS.Sim;
  const days = [], nights = [];
  g.PS.on('dayStart', (e) => days.push(e.day));
  g.PS.on('nightStart', (e) => nights.push(e.day));
  g.run(0.1);
  Cmd.toggleDay(g.S);                     // Tag → Nacht (clock 0,76)
  g.PS.Time.sync(g.S);                    // sofort abgleichen
  assert.deepStrictEqual([days, nights, g.S.day], [[], [0], 0]);
  Cmd.toggleDay(g.S);                     // Nacht → Morgen (clock 0)
  assert.deepStrictEqual([days, g.S.day], [[1], 1], 'toggleDay gleicht sofort ab (PS.Time.sync)');
  g.run(0.1);
  assert.deepStrictEqual([days, nights, g.S.day], [[1], [0], 1]);
  Cmd.toggleDay(g.S);                     // wieder Nacht: kein neuer Tag
  g.run(0.1);
  assert.deepStrictEqual([days, nights, g.S.day], [[1], [0, 1], 1]);
  // Morgengrauen (0,98, schon hell) → Nacht (0,76): die Uhr springt zurück, aber nicht über 0
  Cmd.toggleDay(g.S);
  g.run(0.1);
  g.S.clock = 0.98;
  g.run(0.1);
  Cmd.toggleDay(g.S);
  assert.ok(g.S.clock > 0.75 && g.S.clock < 0.77);
  g.run(0.1);
  assert.deepStrictEqual([days, g.S.day], [[1, 2], 2]);
  // 20 Wechsel hin und her: 10 neue Tage
  for (let i = 0; i < 20; i++) { Cmd.toggleDay(g.S); g.run(0.1); }
  assert.strictEqual(g.S.day, 12);
  assert.strictEqual(days.length, 12);
  g.check();
});

test('Wochentag und Werktag über 14 Tage: Montag bis Freitag, Wochenende frei; weekOffset', () => {
  const { Cal } = PS;
  const want = [0, 1, 2, 3, 4, 5, 6, 0, 1, 2, 3, 4, 5, 6];
  assert.deepStrictEqual(want.map((w, d) => Cal.weekday({ day: d })), want);
  assert.deepStrictEqual(want.map((w, d) => Cal.isWorkday({ day: d })), want.map((w) => w < 5));
  assert.strictEqual(Cal.weekday({ day: 0, weekOffset: 5 }), 5);
  assert.strictEqual(Cal.isWorkday({ day: 1, weekOffset: 5 }), false);
  assert.strictEqual(Cal.isWorkday({ day: 2, weekOffset: 5 }), true);
  assert.strictEqual(Cal.weekday({}), 0, 'ohne S.day: Tag 0, Montag');
  // im Spiel: dayStart meldet dieselben Werte
  const g = H.game();
  const seen = [];
  g.PS.on('dayStart', (e) => seen.push([e.weekday, e.workday]));
  assert.strictEqual(g.PS.Cal.weekday(g.S), 0);
  for (let d = 1; d <= 14; d++) nextDay(g);
  assert.deepStrictEqual(seen, want.slice(1).concat([0]).map((w) => [w, w < 5]));
  assert.strictEqual(g.S.day, 14);
});

test('Jahreszeit wechselt an Tag 8 (alle 8 Tage), seasonChange genau einmal je Wechsel; seasonOffset', () => {
  const { Cal } = PS;
  const at = (day, seasonOffset) => Cal.season({ day, seasonOffset });
  assert.deepStrictEqual([0, 7, 8, 15, 16, 24, 31, 32].map((d) => at(d)),
    ['fruehling', 'fruehling', 'sommer', 'sommer', 'herbst', 'winter', 'winter', 'fruehling']);
  assert.strictEqual(at(0, 8), 'sommer');
  assert.strictEqual(at(0, 31), 'winter');
  const g = H.game();
  const seen = [];
  g.PS.on('seasonChange', (e) => seen.push([g.S.day, e.season, e.prev]));
  for (let d = 1; d <= 17; d++) nextDay(g);
  assert.deepStrictEqual(seen, [[8, 'sommer', 'fruehling'], [16, 'herbst', 'sommer']]);
  // Versatz ändern (Einstellung „wie draußen“): Wechsel wird beim nächsten Schritt gemeldet
  g.S.seasonOffset = g.PS.Cal.seasonOffsetFor(g.S, 0);      // Januar
  g.run(0.1);
  assert.strictEqual(g.PS.Cal.season(g.S), 'winter');
  assert.deepStrictEqual(seen[2], [17, 'winter', 'herbst']);
});

test('„Jahreszeiten wie draußen“: seasonOffsetFor passt zu jedem Monat und jedem Spieltag', () => {
  const { Cal } = PS;
  const want = ['winter', 'winter', 'fruehling', 'fruehling', 'fruehling', 'sommer', 'sommer', 'sommer',
    'herbst', 'herbst', 'herbst', 'winter'];
  for (const day of [0, 3, 8, 13, 40, 101]) {
    for (let m = 0; m < 12; m++) {
      const off = Cal.seasonOffsetFor({ day }, m);
      assert.ok(Number.isInteger(off) && off >= 0 && off < 32);
      assert.strictEqual(Cal.season({ day, seasonOffset: off }), want[m], 'Tag ' + day + ', Monat ' + m);
    }
  }
});

test('Uhrzeit und clock: time/at passen zueinander, phase nach Stunden', () => {
  const { Cal } = PS;
  for (let i = 0; i < 96; i++) {
    const h = Math.floor(i / 4), m = (i % 4) * 15;
    const t = Cal.time({ clock: Cal.at({}, h, m) });
    const got = t.h * 60 + t.m, exp = h * 60 + m;
    assert.strictEqual(got, exp, h + ':' + m + ' → ' + t.h + ':' + t.m + ' (genau, QA: 15:00 kam als 14:59)');
  }
  assert.deepStrictEqual(plain(Cal.time({ clock: 0 })), { h: 7, m: 0 });
  assert.deepStrictEqual([0, 0.2, 0.65, 0.8].map((clock) => Cal.phase({ clock })), ['morgen', 'tag', 'abend', 'nacht']);
  assert.strictEqual(Cal.day({ day: 4.7 }), 4);
  assert.strictEqual(Cal.day({ day: -2 }), 0);
});

test('Kalenderfelder entstehen beim ersten Schritt; Laufzeitfeld _cal nicht im Zustand', () => {
  const g = H.game();
  assert.ok(!('day' in g.S));
  g.run(0.1);
  assert.deepStrictEqual([g.S.day, g.S.weekOffset, g.S.seasonOffset, g.S.speed], [0, 0, 0, 1]);
  assert.ok(Math.abs(g.S.gameTime - 0.1) < 1e-9);
  assert.ok(g.S._cal && !g.dump().includes('_cal'));
});
