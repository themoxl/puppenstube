// Zustände von Figuren (Spur A, Teilschritt A5; 02 §4.21, Elternentscheid „etwas realistischer“, 03 §3.3).
// Abnahme A5 (02 §5.2): Zustand heilt mit Tee und Bett, endet nach dauerMax, nie unter min.
// Dazu: addCondition/cureCondition/hasCondition/conditions, Grenze 2, Stimmung und Symbol, needMods, walkMul,
// fx nur mit Zuschauer, Heilmittel über objectUseEnd/itemUsed/busy, das Kind heilt sofort (Bett, Tee),
// kern:zustand sucht Heilmittel, chancePerDay bei dayStart, unbekannte Zustände bleiben und wirken nicht.
// Offline:  npm test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const plain = (x) => JSON.parse(JSON.stringify(x));
const ICON = { rows: ['.......', '.wwwww.', '.wbbbw.', '.wwwww.', '..w.w..', '.......', '.......'], pal: { w: '#fffaf2', b: '#5b9bd5' } };
const ID = 'probe:schniefig';

// Probe-Pack wie „schnupfen“: Zustand mit Tee (Hand-Ding mit Tag tee) und Bett als Heilmittel
function probeDef(cond, extra) {
  return Object.assign({
    conditions: {
      [ID]: Object.assign({
        icon: 'probe:tuch', mood: { priority: 25, face: 'sad', babble: 'sleepy' }, dauerMax: 480,
        needMods: { energy: 1.4, fun: 1.2 }, walkMul: 0.85,
        fx: { every: 5, run(S, c) { FX.push(c.id); PS_.Sim.sfx('probe:sniff', { at: c }); } },
        cures: [{ itemTag: 'tee', punkte: 1 }, { objTag: 'bett', minSek: 20, punkte: 1 }, { action: 'probe:abhoeren', minSek: 2, punkte: 2 }],
        heiltBei: 2, seek: true, stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
      }, cond || {}),
      'probe:pflaster': { icon: 'probe:tuch', dauerMax: 60 },
      'probe:dritter': { icon: 'probe:tuch', dauerMax: 60 },
    },
    icons: { 'probe:tuch': ICON },
    types: {
      'probe:teetasse': { w: 6, h: 5, movable: true, tags: ['ding'], item: 'probe:tee', draw() {} },
    },
    items: {
      'probe:tee': { draw() {}, tags: ['tee'], objType: 'probe:teetasse', use: { dur: 2 } },
    },
    actions: {
      'probe:abhoeren': { band: 'wunsch', plan() { return null; }, run() { return true; } },
    },
  }, extra || {});
}
let FX = [];
let PS_ = null;

function spiel(cond, opts) {
  opts = opts || {};
  const PS = H.load({ activate: false });
  PS_ = PS;
  FX = [];
  PS.Packs.register(Object.assign({ id: 'probe', version: 1, coreApi: 1 }, probeDef(cond, opts.extra)));
  PS.Packs.activate({ strict: true });
  PS.U.seed(opts.seed || 1);
  const S = PS.Sim.newState();
  PS.state = S;
  const ev = {};
  for (const n of ['conditionStart', 'conditionEnd', 'moodChanged', 'itemUsed', 'objectUseEnd']) {
    PS.on(n, (e) => { (ev[n] || (ev[n] = [])).push(e); });
  }
  const sounds = [];
  PS.hooks.sfx = (name) => { sounds.push(name); };
  const w = PS.Debug.watch();
  w.update(S);
  // erst einmal entscheidet niemand selbst (wie nach einem Befehl des Kindes)
  for (const c of S.chars) c.cmdT = 0;
  const g = {
    PS, S, ev, sounds,
    c: (id) => PS.Sim.findChar(S, id),
    o: (id) => PS.Sim.findObj(S, id),
    run(sec) { for (let i = 0, n = Math.round(sec / 0.1); i < n; i++) { PS.Sim.update(S, 0.1); w.update(S); } return g; },
    check() { const v = PS.Debug.check(S, w); assert.strictEqual(v.length, 0, 'Invarianten: ' + v.join('; ')); return g; },
    drag(e, x, y) { PS.Sim.Cmd.pickUp(S, e); PS.Sim.Cmd.hold(S, e, x, y); PS.Sim.Cmd.drop(S, e, x, y); return g; },
    dragObj(o, x, y) { PS.Sim.Cmd.pickObj(S, o); PS.Sim.Cmd.holdObj(S, o, x, y); PS.Sim.Cmd.dropObj(S, o, x, y); return g; },
    ends: (reason) => (ev.conditionEnd || []).filter((e) => !reason || e.reason === reason).map((e) => [e.c.id, e.id]),
  };
  return g;
}
const objRect = (PS, o) => PS.Loc.of(o).objRect(o);

// ---------------------------------------------------------------------------
// Abnahme A5
test('Abnahme A5: Zustand heilt mit Tee und Bett (Punkte bis heiltBei, Funkeln, conditionEnd geheilt)', () => {
  const g = spiel();
  const { PS, S } = g, mama = g.c('mama');
  assert.ok(PS.Life.addCondition(S, mama, ID));
  // Tee aus der Hand (nicht vom Kind gegeben): 1 Punkt
  assert.ok(PS.Sim.give(S, mama, 'probe:tee'));
  assert.ok(PS.Sim.useItem(S, mama));
  g.run(2.5);
  assert.deepStrictEqual(g.ev.itemUsed.map((e) => [e.item, e.fromUser]), [['probe:tee', false]]);
  assert.strictEqual(mama.cond[ID].punkte, 1);
  assert.ok(PS.Life.hasCondition(S, mama, ID), 'ein Punkt reicht noch nicht');
  // Bett: bleibt mindestens minSek (20 s), auch tagsüber und ausgeruht; danach 2. Punkt → geheilt
  for (const n of PS.NEEDS) mama.needs[n] = 99;
  const bett = g.o('doppelbett');
  assert.ok(PS.Sim._internal.goUse(S, mama, bett, false, 'kern:zustand'));
  g.run(12);
  assert.strictEqual(mama.mode, 'use', 'liegt im Bett');
  g.run(28);
  assert.deepStrictEqual(g.ends(), [['mama', ID]]);
  assert.strictEqual(g.ev.conditionEnd[0].reason, 'geheilt');
  const used = g.ev.objectUseEnd.find((e) => e.o.id === 'doppelbett');
  assert.ok(used && used.t >= 20, 'mindestens 20 s im Bett: ' + (used && used.t));
  assert.ok(!PS.Life.hasCondition(S, mama, ID) && !(ID in mama.cond));
  assert.ok(g.sounds.includes('sparkle'), 'es funkelt');
  g.check();
});

test('Abnahme A5: Zustand endet nach dauerMax von selbst (conditionEnd vorbei), in der Pause nicht', () => {
  const g = spiel({ seek: false, cures: [] });  // sonst heilt das Kind vorher im Bett (nachts schläft es dort)
  const { PS, S } = g, kind = g.c('kind');
  assert.ok(PS.Life.addCondition(S, kind, ID, { dauer: 9999 }));
  assert.ok(Math.abs(kind.cond[ID].bis - (PS.Sim.gameNow(S) + 480)) < 1e-9, 'höchstens dauerMax');
  // Pause: Spielzeit steht, der Zustand auch
  for (let i = 0; i < 6000; i++) PS.Sim.tickOnce(S, 0, 0.1);
  assert.ok(PS.Life.hasCondition(S, kind, ID), 'in der Pause läuft er nicht ab');
  g.run(470);
  assert.ok(PS.Life.hasCondition(S, kind, ID));
  g.run(15);
  assert.deepStrictEqual(g.ends('vorbei'), [['kind', ID]]);
  assert.ok(!PS.Life.hasCondition(S, kind, ID));
  // mit S.gameTime (Spur E) zählt nur die
  S.gameTime = 1000;
  assert.ok(PS.Life.addCondition(S, kind, ID, { dauer: 30 }));
  assert.strictEqual(kind.cond[ID].bis, 1030);
  S.gameTime = 1031;
  PS.Sim.tickOnce(S, 0.1, 0.1);
  assert.deepStrictEqual(g.ends('vorbei'), [['kind', ID], ['kind', ID]]);
});

test('Abnahme A5: nie unter min (needMods, auch riesige Faktoren), Stimmung bleibt freundlich', () => {
  const g = spiel({ needMods: { energy: 40, fun: 40, hunger: 40, hygiene: 40 } });
  const { PS, S } = g, papa = g.c('papa');
  for (const n of PS.NEEDS) papa.needs[n] = 9;
  assert.ok(PS.Life.addCondition(S, papa, ID));
  g.run(60);
  for (const n of PS.NEEDS) assert.ok(papa.needs[n] >= PS.R.needs[n].min, n + ' = ' + papa.needs[n]);
  g.check();
});

// ---------------------------------------------------------------------------
test('Das Kind heilt sofort: Figur ins Bett ziehen, oder ihr Tee geben', () => {
  const g = spiel();
  const { PS, S } = g, kind = g.c('kind'), mama = g.c('mama');
  assert.ok(PS.Life.addCondition(S, kind, ID));
  assert.ok(PS.Life.addCondition(S, mama, ID));
  // Kind ins Kinderbett fallen lassen
  const bett = g.o('kinderbett'), r = objRect(PS, bett);
  g.drag(kind, r.x + r.w / 2, r.y + 2);
  g.run(1.5);
  assert.strictEqual(kind.mode, 'use');
  assert.deepStrictEqual(g.ends('geheilt'), [['kind', ID]], 'gleich beim Hinlegen geheilt');
  // Tee-Tasse auf Mama ziehen: sie trinkt sofort, danach ist sie gesund
  const tasse = PS.World.addObject(S, { type: 'probe:teetasse', level: 0, x: 60 });
  g.dragObj(tasse, mama.x, mama.y - 12);
  assert.strictEqual(mama.item, 'probe:tee');
  g.run(2.5);
  assert.deepStrictEqual(g.ev.itemUsed.map((e) => [e.c.id, e.fromUser]), [['mama', true]]);
  assert.deepStrictEqual(g.ends('geheilt'), [['kind', ID], ['mama', ID]]);
  g.check();
});

test('Heilmittel über das Ende von busy ({ action, minSek }), unterbrochen zählt nicht', () => {
  const g = spiel();
  const { PS, S } = g, papa = g.c('papa');
  PS.Life.addCondition(S, papa, ID);
  assert.ok(PS.Sim.busy(S, papa, { dur: 1, action: 'probe:abhoeren' }));
  g.run(1.5);
  assert.strictEqual(papa.cond[ID].punkte, 0, 'kürzer als minSek');
  assert.ok(PS.Sim.busy(S, papa, { dur: 5, action: 'probe:abhoeren' }));
  g.run(1);
  PS.Sim.cancel(S, papa);
  assert.strictEqual(papa.cond[ID].punkte, 0, 'unterbrochen');
  assert.ok(PS.Sim.busy(S, papa, { dur: 3, action: 'probe:abhoeren' }));
  g.run(3.5);
  assert.deepStrictEqual(g.ends('geheilt'), [['papa', ID]], '2 Punkte auf einmal');
});

test('addCondition: Symbol über dem Kopf, conditionStart, Grenze 2, Lebensphase, doppelt, unbekannt', () => {
  const g = spiel({ stages: ['kind'] });
  const { PS, S } = g, kind = g.c('kind'), mama = g.c('mama');
  assert.strictEqual(PS.Life.addCondition(S, mama, ID), false, 'Lebensphase passt nicht');
  assert.ok(PS.Life.addCondition(S, kind, ID, { dauer: 100 }));
  assert.deepStrictEqual(plain(kind.cond[ID]), { bis: PS.Sim.gameNow(S) + 100, punkte: 0 });
  assert.deepStrictEqual([kind.bubble.icon, kind.bubble.mood], ['probe:tuch', true]);
  assert.deepStrictEqual(g.ev.conditionStart.map((e) => [e.c.id, e.id]), [['kind', ID]]);
  assert.strictEqual(PS.Life.addCondition(S, kind, ID), false, 'schon da');
  assert.ok(PS.Life.addCondition(S, kind, 'probe:pflaster'));
  assert.strictEqual(PS.Life.addCondition(S, kind, 'probe:dritter'), false, 'höchstens 2 je Figur');
  assert.strictEqual(PS.Life.addCondition(S, kind, 'probe:gibtsnicht'), false);
  assert.deepStrictEqual(plain(PS.Life.conditions(S, kind)), [ID, 'probe:pflaster']);
  assert.ok(PS.Life.cureCondition(S, kind, 'probe:pflaster'));
  assert.strictEqual(PS.Life.cureCondition(S, kind, 'probe:pflaster'), false);
  assert.ok(PS.Life.addCondition(S, kind, 'probe:dritter'), 'wieder Platz');
});

test('Zustand wirkt wie eine Stimmung (Gesicht, Symbol, moodChanged), dazu walkMul und needMods', () => {
  const g = spiel();
  const { PS, S } = g, papa = g.c('papa'), mama = g.c('mama');
  for (const n of PS.NEEDS) { papa.needs[n] = 90; mama.needs[n] = 90; }
  g.run(0.2);
  assert.strictEqual(PS.Sim.mood(papa), 'happy');
  PS.Life.addCondition(S, papa, ID);
  g.run(0.1);
  assert.strictEqual(PS.Sim.mood(papa), ID);
  assert.strictEqual(PS.Sim.moodFace(papa), 'sad');
  assert.strictEqual(PS.Sim.moodIcon(papa), 'probe:tuch');
  assert.strictEqual(PS.Sim.moodBabble(papa), 'sleepy');
  assert.ok(g.ev.moodChanged.some((e) => e.c === papa && e.to === ID));
  assert.ok(Math.abs(PS.Sim.walkSpeed(S, papa) - 30 * 0.85) < 1e-9);
  // Verfall: Energie ×1,4, Spaß ×1,2 gegenüber Mama (gleiche Ausgangswerte, beide stehen)
  for (const c of [papa, mama]) { PS.Sim.cancel(S, c); c.cmdT = 0; c.x = c === papa ? 300 : 320; c.level = 0; }
  const e0 = [papa.needs.energy, mama.needs.energy], f0 = [papa.needs.fun, mama.needs.fun], h0 = [papa.needs.hunger, mama.needs.hunger];
  g.run(5);
  const de = [e0[0] - papa.needs.energy, e0[1] - mama.needs.energy];
  const df = [f0[0] - papa.needs.fun, f0[1] - mama.needs.fun];
  assert.ok(Math.abs(de[0] / de[1] - 1.4) < 1e-6, 'Energie ×1,4: ' + de);
  assert.ok(Math.abs(df[0] / df[1] - 1.2) < 1e-6, 'Spaß ×1,2: ' + df);
  assert.ok(Math.abs((h0[0] - papa.needs.hunger) - (h0[1] - mama.needs.hunger)) < 1e-9, 'Hunger unverändert');
  PS.Life.cureCondition(S, papa, ID);
  g.run(0.1);
  assert.strictEqual(PS.Sim.mood(papa), 'happy');
});

test('fx des Zustands nur im angezeigten Ort, im Takt der Spielzeit', () => {
  const g = spiel();
  const { PS, S } = g, kind = g.c('kind');
  PS.Life.addCondition(S, kind, ID);
  g.run(11);
  assert.strictEqual(FX.length, 2, 'alle 5 s: ' + FX.length);
  assert.ok(g.sounds.includes('probe:sniff'));
  S._viewLoc = 'woanders';
  const n = FX.length;
  g.run(30);
  assert.strictEqual(FX.length, n, 'kein fx ohne Zuschauer');
  S._viewLoc = 'zuhause';
  for (let i = 0; i < 100; i++) PS.Sim.tickOnce(S, 0, 0.1);
  assert.strictEqual(FX.length, n, 'kein fx in der Pause');
});

test('kern:zustand sucht ein Heilmittel: Tee in der Hand, sonst das nächste freie Bett', () => {
  const g = spiel();
  const { PS, S } = g, mama = g.c('mama');
  assert.ok(!g.PS.Sim.Autonomy.rank(S, mama).some((p) => p.id === 'kern:zustand'), 'ohne Zustand nicht');
  PS.Life.addCondition(S, mama, ID);
  let p = PS.Sim.Autonomy.rank(S, mama).find((x) => x.id === 'kern:zustand');
  assert.ok(p && p.band === 'routine');
  assert.ok(PS.World.hasTag(PS.Sim.findObj(S, p.target), 'bett'), 'Ziel ist ein Bett: ' + p.target);
  PS.Sim.give(S, mama, 'probe:tee');
  p = PS.Sim.Autonomy.rank(S, mama).find((x) => x.id === 'kern:zustand');
  assert.strictEqual(p.target, '@hand');
  assert.ok(PS.Sim.Autonomy.runAction(S, mama, 'kern:zustand', '@hand', {}));
  assert.strictEqual(mama.busy.action, 'kern:handding');
  // ohne seek sucht niemand
  const g2 = spiel({ seek: false });
  g2.PS.Life.addCondition(g2.S, g2.c('mama'), ID);
  assert.ok(!g2.PS.Sim.Autonomy.rank(g2.S, g2.c('mama')).some((x) => x.id === 'kern:zustand'));
});

test('Eine Figur mit Zustand wird in einer Stunde Simulation von selbst gesund (Tee und Bett, ohne Kind)', () => {
  const g = spiel();
  const { PS, S } = g;
  for (const c of S.chars) { PS.Life.addCondition(S, c, ID); c.cmdT = 99; }
  g.run(3600);
  assert.deepStrictEqual(plain(S.chars.filter((c) => PS.Life.hasCondition(S, c, ID)).map((c) => c.id)), []);
  assert.ok(g.ends('geheilt').length + g.ends('vorbei').length === 3);
  assert.ok(g.ends('geheilt').length >= 1, 'mindestens eine Figur heilt sich selbst im Bett: ' + JSON.stringify(g.ends()));
  g.check();
});

test('chancePerDay: bei dayStart gewürfelt, when(S, c) = false (Elternschalter aus) verhindert es', () => {
  let erlaubt = true;
  const g = spiel({ chancePerDay: 1, when(S, c) { return erlaubt && c.id !== 'papa'; } });
  const { PS, S } = g;
  PS.emit('dayStart', { S, day: 1, weekday: 1, workday: true });
  assert.deepStrictEqual(plain(S.chars.filter((c) => PS.Life.hasCondition(S, c, ID)).map((c) => c.id)), ['mama', 'kind']);
  for (const c of S.chars) PS.Life.cureCondition(S, c, ID);
  erlaubt = false;
  PS.emit('dayStart', { S, day: 2, weekday: 2, workday: true });
  assert.deepStrictEqual(plain(PS.Life.conditions(S, g.c('mama'))), []);
});

test('Unbekannte Zustände (Pack fehlt) bleiben unverändert im Datensatz und wirken nicht', () => {
  const g = spiel();
  const { PS, S } = g, mama = g.c('mama');
  mama.cond = { 'weg:husten': { bis: 1, punkte: 0 } };
  g.run(10);
  assert.deepStrictEqual(plain(mama.cond), { 'weg:husten': { bis: 1, punkte: 0 } });
  assert.deepStrictEqual(plain(PS.Life.conditions(S, mama)), []);
  assert.strictEqual(PS.Life.hasCondition(S, mama, 'weg:husten'), false);
  assert.strictEqual(PS.Life.cureCondition(S, mama, 'weg:husten'), false);
  assert.ok(PS.Life.addCondition(S, mama, ID) && PS.Life.addCondition(S, mama, 'probe:pflaster'), 'zählt nicht zur Grenze');
});

// Vorlage für den Vertragstest 10 (R-Ende): jeder Zustand eines Packs hat dauerMax ≤ 480 und lässt sich vom Kind
// sofort heilen, indem es die Figur ins Bett zieht oder ihr Tee gibt (02 §4.21). Für den Vertragstest nur die
// Zustände des Packs nehmen (PS.Packs.owner('conditions', id) === p.id); Tee: ein Ding-Objekt, dessen Hand-Ding das
// Tag 'tee' hat, aus irgendeinem aktiven Pack (sonst nur das Bett).
test('Vorlage Vertragstest 10, Zustände: dauerMax ≤ 480, Heilung über Bett oder Tee durch das Kind', () => {
  const g = spiel();
  const { PS } = g;
  for (const id of Object.keys(PS.R.conditions)) {
    const d = PS.R.conditions[id];
    assert.ok(d.dauerMax > 0 && d.dauerMax <= 480, id + ': dauerMax');
    const cures = d.cures || [];
    const viaBett = cures.some((cu) => cu.objTag === 'bett'), viaTee = cures.some((cu) => cu.itemTag === 'tee');
    if (!viaBett && !viaTee) continue;            // hier nur Probe-Zustände ohne Heilmittel; im Vertragstest: Fehler
    for (const weg of [viaBett && 'bett', viaTee && 'tee'].filter(Boolean)) {
      const h = spiel();
      const kind = h.c('kind');
      assert.ok(h.PS.Life.addCondition(h.S, kind, id), id);
      if (weg === 'bett') {
        const b = h.o('kinderbett'), r = objRect(h.PS, b);
        h.drag(kind, r.x + r.w / 2, r.y + 2);
      } else {
        const typ = Object.keys(h.PS.R.types).find((t) => {
          const it = h.PS.R.items[h.PS.R.types[t].item];
          return h.PS.World.hasTag(t, 'ding') && it && (it.tags || []).indexOf('tee') >= 0;
        });
        const tasse = h.PS.World.addObject(h.S, { type: typ, level: kind.level, x: 60 });
        h.dragObj(tasse, kind.x, kind.y - 10);
      }
      h.run(5);
      assert.ok(!h.PS.Life.hasCondition(h.S, kind, id), id + ' heilt über ' + weg);
    }
  }
});
