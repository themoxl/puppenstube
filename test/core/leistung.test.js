// Leistung und Prüfstand-Werkzeuge der Spur C (02 §5.2, §8): Zeichenreihenfolge zwischengespeichert,
// Treffertest ohne Kopie (vorderste sichtbare Figur zuerst), Fuzz mit Reisen, Invarianten je Ort, Smoke-Helfer.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

test('Zeichenreihenfolge: dieselbe Liste, solange sich nichts ändert; neu bei Tragen, Hinzufügen, Typwechsel', () => {
  const g = H.game();
  const { PS, S } = g;
  const a = PS.drawOrder(S);
  assert.strictEqual(PS.drawOrder(S), a, 'zwischengespeichert');
  const snapshot = a.map((o) => o.id).join();
  g.run(5);
  assert.strictEqual(PS.drawOrder(S).map((o) => o.id).join(), snapshot);
  const sofa = PS.Sim.findObj(S, 'sofa');
  PS.Sim.Cmd.pickObj(S, sofa);
  const b = PS.drawOrder(S);
  assert.strictEqual(b[b.length - 1], sofa, 'getragen: ganz vorne');
  PS.Sim.Cmd.dropObj(S, sofa, 200, 180);
  assert.notStrictEqual(PS.drawOrder(S)[PS.drawOrder(S).length - 1], sofa);
  S.objects.push({ id: 'neu', type: 'plant', level: 0, x: 10, state: { on: false, t: 0, open: 0, wiggle: 0, v: 0 } });
  assert.ok(PS.drawOrder(S).includes(S.objects[S.objects.length - 1]));
  const other = PS.Sim.newState();
  assert.ok(!PS.drawOrder(other).includes(sofa), 'anderer Zustand: neu gebaut');
  // gleiche Reihenfolge wie die v0.1 (Schicht, dann Platz in S.objects)
  const T = PS.TYPES, L = PS.LAYER;
  const want = other.objects.map((o, i) => ({ o, i, l: T[o.type].layer != null ? T[o.type].layer : L.SMALL }))
    .sort((x, y) => x.l - y.l || x.i - y.i).map((e) => e.o.id);
  assert.deepStrictEqual(PS.drawOrder(other).map((o) => o.id), want);
});

test('Treffertest: sichtbare Vorderfigur geht vor, ohne die Liste zu kopieren', () => {
  const g = H.game();
  const { PS, S } = g;
  const [mama, papa] = S.chars;
  papa.level = mama.level;
  papa.x = mama.x;
  papa.y = mama.y;
  assert.strictEqual(PS.UI.hitWorld(mama.x, mama.y - 8).e, papa);
  S.selectedId = 'mama';
  assert.strictEqual(PS.UI.hitWorld(mama.x, mama.y - 8).e, papa);
  assert.strictEqual(S.chars.map((c) => c.id).join(), 'mama,papa,kind', 'Reihenfolge unverändert');
});

test('Fuzz mit travel: ohne zweiten Ort dieselbe Folge wie ohne; Reisen gehen über Cmd.travel', () => {
  const a = H.game({ seed: 5 }), b = H.game({ seed: 5 });
  a.fuzz(120, { checkEvery: 10 });
  const st = b.fuzz(120, { checkEvery: 10, travel: true });
  assert.strictEqual(a.hash(), b.hash());
  assert.strictEqual(st.travels, 0);
  // mit zwei Orten (im Test nachgebaut) reist der Fuzz
  const c = H.game({ seed: 5 });
  const L0 = c.PS.Loc.get();
  c.PS.Loc.list = () => ['zuhause', 'probe:park'];
  const trips = [];
  c.PS.Loc.travel = (S, e, to) => { trips.push(to); return false; };
  const fz = c.PS.Debug.fuzzer(77, { travel: true });
  for (let i = 0; i < 3000; i++) { fz.step(c.S); c.PS.Sim.update(c.S, 0.1); }
  fz.finish(c.S);
  assert.ok(trips.length > 3, 'Reisen versucht: ' + trips.length);
  assert.ok(L0);
});

test('Invarianten je Ort: unbekannter Ort, zu viele Figuren in einem Ort (Bewohner daheim zählen nicht)', () => {
  const g = H.game();
  const { PS, S } = g;
  assert.strictEqual(g.violations().length, 0);
  S.chars[0].loc = 'gibtsnicht';
  assert.ok(g.violations().some((m) => m.includes('unbekannter Ort: mama')));
  delete S.chars[0].loc;
  // hd-8: Bewohner kommen immer heim, auch über 8 (Familie mit 3 + 6)
  for (let i = 0; i < 6; i++) S.chars.push(Object.assign(JSON.parse(JSON.stringify(S.chars[0])), { id: 'bew' + i }));
  assert.strictEqual(g.violations().length, 0, JSON.stringify(g.violations()));
  for (let i = 0; i < 9; i++) S.chars.push(Object.assign(JSON.parse(JSON.stringify(S.chars[0])), { id: 'gast' + i, home: null }));
  assert.ok(g.violations().some((m) => m.includes('zu viele Figuren in zuhause: 9 > 8')), JSON.stringify(g.violations()));
  assert.ok(PS.LIMITS.chars === 24);
});

test('Smoke-Helfer: show() zeigt Ort und Uhrzeit, katalog() zählt alle Typen, resume() gibt frei', () => {
  const PS = H.load();
  PS.U.seed(1);
  PS.state = PS.Sim.newState();
  Object.assign(PS.view, { viewW: 352, H: 216 });
  const r = PS.Debug.show('zuhause', { clock: 0.85, fresh: true });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(r)), { loc: 'zuhause', clock: 0.85 });
  assert.strictEqual(PS.view.camX, 32, 'Kamera aufs Haus');
  assert.ok(PS.Debug.paused);
  const k = PS.Debug.katalog();
  assert.strictEqual(k.types, Object.keys(PS.TYPES).length);
  const cc = PS.Debug.countingContext();
  PS.Debug.screen(cc, PS.state, { camX: 0, viewW: 352, H: 216, extra: 0 });
  // Katalog 2× (plan/04 §9.4): Typen als Bilder (drawImage), Rückfall-Typen als Rechtecke
  assert.ok(cc.counts.drawImage >= k.types - 1 && cc.counts.nan === 0, cc.counts.fillRect + ' + ' + cc.counts.drawImage + ' für ' + k.types);
  PS.Debug.resume();
  assert.ok(!PS.Debug.paused && PS.Debug.screen === null);
});
