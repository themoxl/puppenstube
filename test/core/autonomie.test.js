// Bedürfnisse, Stimmungen, Autonomie, walkTo und busy (02 §4.6, §4.7, §4.9; Spur A, Teilschritt A3).
// Abnahme A3 (02 §5.2): „Niemand bleibt hungrig“ (Startwerte 1–5) und Aktivitätsmix (Laufen ≤ 45 %,
// Leerlauf ≤ 30 %, ≥ 5 Objekte, Katze ≥ 1× gestreichelt). Die Mix-Prüfung hier ist auch die Vorlage für
// Vertragstest 8 (mit allen Packs, R-Ende): keine Aktion über 30 % der Entscheidungen einer Figur, wobei
// kern:objekt je Objekttyp zählt (es steht für alle Möbel).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const chr = (g, id) => g.PS.Sim.findChar(g.S, id);
const obj = (g, id) => g.PS.Sim.findObj(g.S, id);
const plain = (v) => JSON.parse(JSON.stringify(v));
const ICON = { rows: ['..y..y.', '.yyyyyy', 'yyyyyyy', '.yyyyy.', '..yyy..', '...y...', '.......'], pal: { y: '#f7d354' } };

// Spiel mit einem Probe-Pack (vor dem Aktivieren registriert), sonst wie H.game
function spielMit(def, seed) {
  const PS = H.load({ activate: false });
  PS.Packs.register(Object.assign({ id: 'probe', version: 1, coreApi: 1 }, def));
  PS.Packs.activate({ strict: true });
  PS.U.seed(seed || 1);
  const S = PS.Sim.newState();
  PS.state = S;
  const g = {
    PS, S,
    run(sec) { for (let i = 0, n = Math.round(sec / 0.1); i < n; i++) PS.Sim.update(S, 0.1); return g; },
    check() { const v = PS.Debug.check(S); assert.strictEqual(v.length, 0, 'Invarianten: ' + v.join('; ')); return g; },
  };
  return g;
}

function allNeeds(c, v) { for (const n of Object.keys(c.needs)) c.needs[n] = v; }

// ---------------------------------------------------------------------------
// Abnahme A3: je Startwert eine Stunde (7,5 Spieltage) ohne Eingaben
const RUNS = {};
function lauf(seed) {
  if (RUNS[seed]) return RUNS[seed];
  const g = H.game({ seed });
  const { PS, S } = g;
  const r = { ticks: 0, modes: {}, objects: new Set(), pets: 0, minHunger: 100, awakeLow: 0, dec: {} };
  const lowRun = {};
  PS.on('petPetted', () => { r.pets++; });
  PS.on('actionChosen', (e) => {
    let id = e.action;
    if (id === 'kern:objekt' && e.c.goal && e.c.goal.objId) id += '/' + PS.Sim.findObj(e.S, e.c.goal.objId).type;
    const d = r.dec[e.c.id] || (r.dec[e.c.id] = { n: 0, by: {} });
    d.n++;
    d.by[id] = (d.by[id] || 0) + 1;
  });
  for (let i = 0; i < 36000; i++) {
    g.run(0.1);
    for (const c of S.chars) {
      r.ticks++;
      r.modes[c.mode] = (r.modes[c.mode] || 0) + 1;
      if (c.mode === 'use') r.objects.add(c.use.objId);
      const h = c.needs.hunger;
      if (h < r.minHunger) r.minHunger = h;
      // wach und hungrig (unter low = 35): wie lange am Stück?
      lowRun[c.id] = h < 35 && !PS.Sim.isSleeping(c) ? (lowRun[c.id] || 0) + 0.1 : 0;
      if (lowRun[c.id] > r.awakeLow) r.awakeLow = lowRun[c.id];
    }
  }
  g.check();
  r.share = (m) => (r.modes[m] || 0) / r.ticks;
  RUNS[seed] = r;
  return r;
}

test('Abnahme A3: Niemand bleibt hungrig (Startwerte 1–5, je 60 Minuten)', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const r = lauf(seed);
    assert.ok(r.minHunger >= 20, `Startwert ${seed}: Hunger fiel auf ${r.minHunger.toFixed(1)} (Notfall unter 20)`);
    assert.ok(r.awakeLow <= 45, `Startwert ${seed}: ${r.awakeLow.toFixed(0)} s wach und hungrig am Stück`);
  }
});

test('Abnahme A3: Aktivitätsmix (Laufen ≤ 45 %, Leerlauf ≤ 30 %, ≥ 5 Objekte, Katze gestreichelt, keine Aktion > 30 %)', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const r = lauf(seed);
    const pct = (m) => (r.share(m) * 100).toFixed(1) + ' %';
    assert.ok(r.share('walk') <= 0.45, `Startwert ${seed}: Laufen ${pct('walk')}`);
    assert.ok(r.share('idle') <= 0.30, `Startwert ${seed}: Leerlauf ${pct('idle')}`);
    assert.ok(r.objects.size >= 5, `Startwert ${seed}: nur ${r.objects.size} Objekte benutzt`);
    assert.ok(r.pets >= 1, `Startwert ${seed}: Katze nie gestreichelt`);
    for (const id of Object.keys(r.dec)) {
      const d = r.dec[id];
      assert.ok(d.n >= 50, `${id}: nur ${d.n} Entscheidungen`);
      for (const a of Object.keys(d.by)) assert.ok(d.by[a] / d.n <= 0.3, `Startwert ${seed}, ${id}: ${a} ${(d.by[a] / d.n * 100).toFixed(0)} %`);
    }
  }
});

// ---------------------------------------------------------------------------
// Bewerten und Wählen

test('rank: Hunger unter 20 → kern:objekt im Band notfall zu etwas Essbarem; rank ändert den Zustand nicht', () => {
  const g = H.game({ seed: 2 });
  const { PS, S } = g;
  S.clock = 0.3;
  const mama = chr(g, 'mama');
  allNeeds(mama, 90);
  mama.needs.hunger = 15;
  const before = g.dump();
  const list = g.rank(mama);
  assert.strictEqual(g.dump(), before, 'rank ändert nichts');
  assert.strictEqual(list[0].id, 'kern:objekt');
  assert.strictEqual(list[0].band, 'notfall');
  assert.ok(PS.Sim.adsOf(PS.R.types[obj(g, list[0].target).type].use).names.includes('hunger'), list[0].target);
  // Reihenfolge: Band (notfall, routine, wunsch), darin score absteigend
  const B = ['notfall', 'routine', 'wunsch'];
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1], b = list[i];
    assert.ok(B.indexOf(a.band) < B.indexOf(b.band) || (a.band === b.band && a.score >= b.score), a.id + ' vor ' + b.id);
  }
  assert.strictEqual(PS.Sim.Autonomy.decide(S, mama), 'kern:objekt');
  assert.strictEqual(mama.goal.type, 'use');
  assert.ok(PS.Sim.adsOf(PS.R.types[obj(g, mama.goal.objId).type].use).names.includes('hunger'), mama.goal.objId);
  g.check();
});

test('Nachts: kern:schlafen (Band routine); das Kind nimmt das Kinderbett, Papa das Doppelbett; hungrig erst essen', () => {
  const g = H.game({ seed: 4 });
  const { S } = g;
  S.clock = 0.8;
  const kind = chr(g, 'kind'), papa = chr(g, 'papa');
  for (const c of [kind, papa]) { allNeeds(c, 90); c.needs.energy = 50; }
  const k = g.rank(kind)[0], p = g.rank(papa)[0];
  assert.deepStrictEqual([k.id, k.band, k.target], ['kern:schlafen', 'routine', 'kinderbett']);
  assert.deepStrictEqual([p.id, p.band, p.target], ['kern:schlafen', 'routine', 'doppelbett']);
  // hungrig (unter low): Essen steht im selben Band wie Schlafen
  papa.needs.hunger = 30;
  const essen = g.rank(papa).find((x) => x.id === 'kern:objekt');
  assert.strictEqual(essen.band, 'routine');
  // tagsüber kein Schlafplan
  S.clock = 0.3;
  assert.ok(!g.rank(papa).some((x) => x.id === 'kern:schlafen'));
});

test('Bettenvergabe: Gast nimmt nicht das Kinderbett, neue Figur nicht Papas Hälfte des Doppelbetts (QA)', () => {
  const g = H.game({ seed: 4 });
  const { S } = g;
  S.clock = 0.8;
  const kind = chr(g, 'kind'), papa = chr(g, 'papa'), mama = chr(g, 'mama');
  for (const c of S.chars) { allNeeds(c, 90); c.needs.energy = 50; }
  // Übernachtungsgast: ein Kind ohne Zuhause hier (Mama spielt ihn)
  const stage = mama.stage, home = mama.home;
  mama.stage = 'kind';
  mama.home = null;
  const gast = g.rank(mama).find((x) => x.id === 'kern:schlafen');
  assert.ok(!gast || gast.target !== 'kinderbett', 'Kinderbett bleibt für das Kind');
  assert.strictEqual(g.rank(kind)[0].target, 'kinderbett');
  // liegt das Kind schon, darf der Gast das Bett nehmen, das noch frei ist (hier keins für Kinder übrig: egal)
  mama.stage = stage;
  if (home === undefined) delete mama.home; else mama.home = home;
  // neue Figur (Teen, wohnt hier): Mama liegt schon im Doppelbett, die zweite Hälfte bleibt für Papa
  const bett = obj(g, 'doppelbett');
  g.PS.Sim._internal.occ(bett)[0] = 'mama';
  mama.goal = { type: 'use', objId: 'doppelbett', slot: 0 };
  kind.stage = 'teen';
  const teen = g.rank(kind).find((x) => x.id === 'kern:schlafen');
  assert.ok(!teen || teen.target !== 'doppelbett', 'Papas Platz bleibt frei');
  assert.strictEqual(g.rank(papa).find((x) => x.id === 'kern:schlafen').target, 'doppelbett');
});

test('Auswahl: höchstes Band gewinnt; im Band gewichtet zufällig unter allen ≥ 0,6 · bester (Gewicht score²)', () => {
  const g = H.game({ seed: 5 });
  const { choose } = g.PS.Sim.Autonomy;
  const P = (id, band, score) => ({ id, band, score });
  for (let i = 0; i < 20; i++) {
    assert.strictEqual(choose([P('a', 'notfall', 30), P('b', 'notfall', 20), P('c', 'routine', 99)]).id, 'a');
    assert.strictEqual(choose([P('a', 'routine', 50), P('b', 'routine', 29), P('c', 'wunsch', 99)]).id, 'a');
  }
  const n = { a: 0, b: 0 };
  for (let i = 0; i < 4000; i++) n[choose([P('a', 'wunsch', 50), P('b', 'wunsch', 40)]).id]++;
  const share = n.a / 4000;                 // erwartet 2500 / (2500 + 1600) ≈ 0,61
  assert.ok(share > 0.57 && share < 0.65, 'Anteil a ' + share);
  assert.strictEqual(choose([]), null);
});

test('Pack-Aktion: Deckel 100, PS.Tuning, Filter actionScore, Lebensphasen, Abklingzeit, actionChosen, busy mit done', () => {
  const log = [], ref = {};
  const g = spielMit({
    actions: {
      'probe:winken': {
        band: 'routine', stages: ['erwachsen'], cooldown: 30,
        plan() { return { score: 150, target: 'hallo' }; },
        run(S, c, plan) { return ref.PS.Sim.busy(S, c, { dur: 2, pose: 'probe:winkt', action: 'probe:winken', data: { t: plan.target } }); },
        done(S, c, data, interrupted) { log.push([c.id, data.t, interrupted]); },
      },
    },
    poses: { 'probe:winkt': { arms: () => [1, 1] } },
    filters: { actionScore(v, e) { return e.action === 'probe:winken' ? v / 2 : v; } },
  });
  const PS = (ref.PS = g.PS), S = g.S;
  const mama = PS.Sim.findChar(S, 'mama'), kind = PS.Sim.findChar(S, 'kind');
  S.clock = 0.3;
  const top = PS.Sim.Autonomy.rank(S, mama)[0];
  assert.deepStrictEqual([top.id, top.band, top.score, top.target], ['probe:winken', 'routine', 50, 'hallo']);
  PS.Tuning.actions['probe:winken'] = 0.5;
  assert.strictEqual(PS.Sim.Autonomy.rank(S, mama)[0].score, 25);
  assert.ok(!PS.Sim.Autonomy.rank(S, kind).some((p) => p.id === 'probe:winken'), 'Kind darf nicht');
  const chosen = [];
  PS.on('actionChosen', (e) => chosen.push([e.c.id, e.action, e.score]));
  assert.strictEqual(PS.Sim.Autonomy.decide(S, mama), 'probe:winken');
  assert.deepStrictEqual(plain(chosen), [['mama', 'probe:winken', 25]]);
  assert.strictEqual(mama.mode, 'busy');
  assert.strictEqual(PS.Sim.poseName(mama), 'probe:winkt');
  assert.ok(!PS.Sim.Autonomy.rank(S, mama).some((p) => p.id === 'probe:winken'), 'Abklingzeit');
  mama.cmdT = -999;                                               // keine eigenen Entscheidungen dazwischen
  g.run(2.1);
  assert.deepStrictEqual(plain(log), [['mama', 'hallo', false]]);
  assert.strictEqual(mama.mode, 'idle');
  g.run(30);
  assert.ok(PS.Sim.Autonomy.rank(S, mama).some((p) => p.id === 'probe:winken'), 'Abklingzeit vorbei');
  g.check();
});

test('runAction: Wunsch des Kindes startet sofort (ohne Abklingzeit), Figur wartet danach; unbekannt oder falsche Phase → false', () => {
  const g = H.game({ seed: 6 });
  const { PS, S } = g;
  const mama = chr(g, 'mama');
  const events = [];
  PS.on('actionChosen', (e) => events.push([e.action, e.score]));
  mama.cmdT = 99;
  assert.strictEqual(PS.Sim.Autonomy.runAction(S, mama, 'kern:objekt', 'sofa', { fromUser: true }), true);
  assert.deepStrictEqual(plain(mama.goal), { type: 'use', objId: 'sofa', slot: 0, action: 'kern:objekt', fromUser: true });
  assert.strictEqual(mama.cmdT, 0);
  assert.deepStrictEqual(plain(events), [['kern:objekt', 0]]);
  assert.strictEqual(PS.Sim.Autonomy.runAction(S, mama, 'probe:gibtsnicht', 'sofa', {}), false);
  assert.strictEqual(PS.Sim.Autonomy.runAction(S, mama, 'kern:objekt', 'gibtsnicht', {}), false);
  g.check();
});

// ---------------------------------------------------------------------------
// walkTo und busy

test('walkTo: zu einem Objekt oder Punkt, bei Ankunft arrive(S, c, goal); unbekannte Aktion oder getragen → false', () => {
  const arrived = [];
  const g = spielMit({
    actions: {
      'probe:hin': { plan: () => null, run: () => true, arrive(S, c, goal) { arrived.push(JSON.parse(JSON.stringify(goal))); } },
    },
  });
  const PS = g.PS, S = g.S;
  const mama = PS.Sim.findChar(S, 'mama'), papa = PS.Sim.findChar(S, 'papa');
  const sofa = PS.Sim.findObj(S, 'sofa');
  mama.cmdT = papa.cmdT = -999;                                  // keine eigenen Entscheidungen dazwischen
  assert.strictEqual(PS.Sim.walkTo(S, mama, sofa, { action: 'probe:hin', obj: 'sofa' }), true);
  assert.deepStrictEqual(plain(mama.goal), { action: 'probe:hin', obj: 'sofa', type: 'action' });
  assert.ok(!sofa.occ || !sofa.occ.includes('mama'), 'walkTo reserviert keinen Platz');
  for (let i = 0; i < 200 && !arrived.length; i++) g.run(0.1);
  assert.deepStrictEqual(arrived, [{ action: 'probe:hin', obj: 'sofa', type: 'action' }]);
  assert.strictEqual(mama.x, PS.Loc.of(sofa).clampX(sofa.level, sofa.x + PS.R.types.sofa.use.slots[0]));
  assert.strictEqual(mama.mode, 'idle');
  // Punkt ohne Ort: im Ort der Figur, auch über die Treppe
  assert.strictEqual(PS.Sim.walkTo(S, papa, { level: 1, x: 300 }, { action: 'probe:hin', n: 2 }), true);
  for (let i = 0; i < 300 && arrived.length < 2; i++) g.run(0.1);
  assert.deepStrictEqual([papa.level, papa.x, arrived[1].n], [1, 300, 2]);
  // abgelehnt, ohne etwas zu ändern
  const before = H.dump(S);
  assert.strictEqual(PS.Sim.walkTo(S, mama, sofa, { action: 'probe:gibtsnicht' }), false);
  assert.strictEqual(PS.Sim.walkTo(S, mama, { loc: 'nirgends', level: 0, x: 10 }, { action: 'probe:hin' }), false);
  assert.strictEqual(PS.Sim.walkTo(S, mama, { level: 7, x: 10 }, { action: 'probe:hin' }), false);
  assert.strictEqual(H.dump(S), before);
  PS.Sim.Cmd.pickUp(S, mama);
  assert.strictEqual(PS.Sim.walkTo(S, mama, sofa, { action: 'probe:hin' }), false);
  g.check();
});

test('walkTo in einen anderen Ort: Reise über PS.Loc.travel mit then { level, x, goal } (Naht zu Spur D)', () => {
  const g = H.game({ seed: 7 });
  const { PS, S } = g;
  const kind = chr(g, 'kind');
  const park = { id: 'park', levels: [{ floorY: 190, walk: [6, 300] }], entry: { level: 0, x: 8 }, clampX: (l, x) => Math.max(6, Math.min(300, x)) };
  const get = PS.Loc.get, calls = [];
  PS.Loc.get = (id) => (id === 'park' ? park : get(id));
  PS.Loc.travel = (S2, e, to, opts) => { calls.push([e.id, to, plain(opts)]); return true; };
  assert.strictEqual(PS.Sim.walkTo(S, kind, { loc: 'park', level: 0, x: 400 }, { action: 'kern:schlendern', fromUser: true }), true);
  assert.deepStrictEqual(calls, [['kind', 'park', { then: { level: 0, x: 300, goal: { action: 'kern:schlendern', fromUser: true, type: 'action' } }, fromUser: true }]]);
});

test('busy: Pose, done nach dur, unterbrochen beim Hochheben, Übung über action.skill, fx nur an einem Objekt', () => {
  const log = [], fx = [];
  const g = spielMit({
    actions: {
      'probe:tun': { plan: () => null, run: () => true, skill: 'basteln', done(S, c, data, interrupted) { log.push([data, interrupted]); } },
    },
    poses: { 'probe:hammer': { arms: (t) => [0, Math.floor(t * 4) % 2], fx: { every: 0.5, run(S, c, o) { fx.push(o.id); } } } },
  });
  const PS = g.PS, S = g.S;
  const papa = PS.Sim.findChar(S, 'papa');
  const practice = [];
  PS.on('practice', (e) => practice.push([e.c.id, e.skill, Math.round(e.seconds * 10) / 10]));
  papa.cmdT = -999;
  assert.strictEqual(PS.Sim.busy(S, papa, { dur: 1.5, pose: 'probe:hammer', action: 'probe:tun', data: { obj: 'regal' } }), true);
  assert.strictEqual(papa.mode, 'busy');
  assert.strictEqual(PS.Sim.poseName(papa), 'probe:hammer');
  g.run(1.6);
  assert.deepStrictEqual(plain(log), [[{ obj: 'regal' }, false]]);
  assert.deepStrictEqual(plain(practice), [['papa', 'basteln', 1.5]]);
  assert.ok(fx.length >= 2 && fx.every((id) => id === 'regal'), 'fx am Regal: ' + fx);
  assert.strictEqual(papa.mode, 'idle');
  // ohne Objekt kein fx; Hochheben unterbricht
  fx.length = 0;
  assert.strictEqual(PS.Sim.busy(S, papa, { dur: 5, pose: 'probe:hammer', action: 'probe:tun' }), true);
  g.run(1);
  assert.deepStrictEqual(fx, []);
  PS.Sim.Cmd.pickUp(S, papa);
  assert.deepStrictEqual(plain(log[1]), [null, true]);
  assert.strictEqual(papa.busy, null);
  // abgelehnt
  assert.strictEqual(PS.Sim.busy(S, papa, { dur: 1, action: 'probe:tun' }), false, 'getragen');
  const mama = PS.Sim.findChar(S, 'mama');
  assert.strictEqual(PS.Sim.busy(S, mama, { dur: 0, action: 'probe:tun' }), false, 'dur 0');
  assert.strictEqual(PS.Sim.busy(S, mama, { dur: 1, action: 'probe:gibtsnicht' }), false, 'unbekannte Aktion');
  assert.strictEqual(PS.Sim.busy(S, mama, { dur: 1 }), true, 'ohne Aktion: nur stehen');
  assert.strictEqual(PS.Sim.poseName(mama), 'busy');
  g.check();
});

test('Kern-Rest: fx.noObj läuft im busy auch ohne Objekt (o = null), endBusy, PS.Sim.use ohne Kind-Befehl, isSleeping', () => {
  const fx = [], log = [];
  const g = spielMit({
    actions: { 'probe:tun': { plan: () => null, run: () => true, done(S, c, data, interrupted) { log.push(interrupted); } } },
    poses: {
      'probe:pusten': { fx: { every: 0.5, noObj: true, run(S, c, o) { fx.push(['pusten', o ? o.id : null]); } } },
      'probe:alt': { fx: { every: 0.5, run(S, c, o) { fx.push(['alt', o.id]); } } },
    },
  });
  const PS = g.PS, S = g.S;
  const papa = PS.Sim.findChar(S, 'papa'), mama = PS.Sim.findChar(S, 'mama');
  papa.cmdT = mama.cmdT = -999;
  assert.strictEqual(PS.Sim.busy(S, papa, { dur: 2, pose: 'probe:pusten', action: 'probe:tun' }), true);
  assert.strictEqual(PS.Sim.busy(S, mama, { dur: 2, pose: 'probe:alt', action: 'probe:tun' }), true);
  g.run(1.5);
  assert.ok(fx.length >= 2 && fx.every((e) => e[0] === 'pusten' && e[1] === null), 'nur fx mit noObj, o = null: ' + JSON.stringify(fx));
  // mit Objekt wie bisher
  fx.length = 0;
  assert.strictEqual(PS.Sim.busy(S, papa, { dur: 2, pose: 'probe:pusten', action: 'probe:tun', data: { obj: 'regal' } }), true);
  g.run(0.7);
  assert.deepStrictEqual(plain(fx), [['pusten', 'regal']]);
  // endBusy: beendet regulär (done ohne interrupted), sonst false
  log.length = 0;
  assert.strictEqual(PS.Sim.endBusy(S, papa), true);
  assert.deepStrictEqual(log, [false]);
  assert.strictEqual(papa.mode, 'idle');
  assert.strictEqual(PS.Sim.endBusy(S, papa), false, 'nicht busy');
  PS.Sim.endBusy(S, mama);
  // PS.Sim.use: hingehen und benutzen ohne Kind-Befehl (kein cmdT, kein fromUser, niemand wird verdrängt)
  const T = PS.R.types;
  const frei = S.objects.filter((o) => T[o.type] && T[o.type].use && (o.loc || 'zuhause') === 'zuhause' && !o.held &&
    T[o.type].use.slots.length === 1 && !(T[o.type].use.stages) && !PS.Sim.occupied(o));
  assert.ok(frei.length > 0, 'ein freies Möbel mit einem Platz');
  const o = frei[0];
  assert.strictEqual(PS.Sim.use(S, papa, o), true);
  assert.strictEqual(papa.goal.type, 'use');
  assert.ok(!papa.goal.fromUser, 'kein Kind-Befehl');
  assert.ok(papa.cmdT < 0, 'cmdT bleibt');
  assert.strictEqual(PS.Sim.use(S, mama, o), false, 'besetzt: niemand wird verdrängt');
  assert.strictEqual(papa.goal.objId, o.id);
  assert.strictEqual(PS.Sim.use(S, mama, null), false);
  assert.strictEqual(PS.Sim.use(S, mama, { id: 'x', type: o.type }), false, 'nur Objekte des Spielstands');
  assert.strictEqual(PS.Sim.use(S, mama, o, { action: 'probe:tun' }), false);
  // isSleeping: Schlafpose (pose.sleep) erkennen
  assert.strictEqual(typeof PS.Sim.isSleeping, 'function');
  assert.strictEqual(PS.Sim.isSleeping(papa), false);
  g.check();
});

test('Kern-Rest: charSpawned nimmt den Grund aus at.reason, sonst spec.reason, sonst editor', () => {
  const g = spielMit({});
  const PS = g.PS, S = g.S;
  const why = [];
  PS.on('charSpawned', (e) => why.push(e.reason));
  const look = { skin: '#f6d0b1', hair: '#000000' };
  PS.Life.spawn(S, { stage: 'kind', look, reason: 'besuch' });
  PS.Life.spawn(S, { stage: 'kind', look, reason: 'besuch' }, { reason: 'party' });
  PS.Life.spawn(S, { stage: 'kind', look });
  assert.deepStrictEqual(why, ['besuch', 'party', 'editor']);
});

// ---------------------------------------------------------------------------
// Bedürfnisse

test('Bedürfnisse aus der Registry: Reihenfolge, Startwert, nur für ihre Phasen, nie unter min, needLow/needFull', () => {
  const g = spielMit({
    needs: { 'probe:kuscheln': { icon: ICON, decay: 1, low: 40, min: 10, order: 5, stages: ['kind'], start: [50, 50] } },
  });
  const PS = g.PS, S = g.S;
  assert.deepStrictEqual(Array.from(PS.NEEDS), ['probe:kuscheln', 'hunger', 'energy', 'fun', 'hygiene']);
  const kind = PS.Sim.findChar(S, 'kind'), mama = PS.Sim.findChar(S, 'mama');
  assert.deepStrictEqual([kind.needs['probe:kuscheln'], mama.needs['probe:kuscheln']], [50, 100]);
  const low = [], full = [];
  PS.on('needLow', (e) => { if (e.need === 'probe:kuscheln') low.push(e.c.id); });
  PS.on('needFull', (e) => full.push(e.c.id + '.' + e.need));
  g.run(60);
  assert.strictEqual(kind.needs['probe:kuscheln'], 10, 'nie unter min');
  assert.strictEqual(mama.needs['probe:kuscheln'], 100, 'gilt nicht für Erwachsene');
  assert.deepStrictEqual(low, ['kind']);
  g.check();
  // Bild im Bedürfnis-Symbol: PS.Art.icon findet { rows, pal } über den Namen des Bedürfnisses
  assert.strictEqual(PS.Art.iconDef('probe:kuscheln'), PS.R.needs['probe:kuscheln'].icon);
  // needFull: bis 100 auffüllen
  PS.Sim.setNeed(S, mama, 'hunger', 99.5);
  PS.Sim.setNeed(S, mama, 'hunger', 120);
  assert.strictEqual(mama.needs.hunger, 100);
  assert.ok(full.includes('mama.hunger'));
});

test('Verfall: decayMod (nachts müder, im Schlaf langsamer hungrig) und Filter needDecay', () => {
  const g = spielMit({ filters: { needDecay(v, e) { return e.need === 'hygiene' ? v * 2 : v; } } });
  const PS = g.PS, S = g.S;
  const [mama, papa] = S.chars;
  S.clock = 0.3;
  allNeeds(mama, 80);
  allNeeds(papa, 80);
  mama.cmdT = papa.cmdT = -999;
  PS.Sim._internal.beginUse(S, papa, 'doppelbett', 0);          // Papa schläft
  g.run(8);
  const d = (c, n) => Math.round((80 - c.needs[n]) * 1000) / 1000;
  assert.deepStrictEqual([d(mama, 'hunger'), d(mama, 'energy'), d(mama, 'fun'), d(mama, 'hygiene')], [2.4, 1.28, 2.88, 3.2]);
  assert.deepStrictEqual([d(papa, 'hunger'), d(papa, 'fun'), d(papa, 'hygiene')], [1.2, 1.44, 1.6]);
  S.clock = 0.8;                                                 // Nacht: Energie ×1,8
  allNeeds(mama, 80);
  g.run(8);
  assert.strictEqual(d(mama, 'energy'), 2.304);
});

test('Benutzen: use.ads füllt mehrere Bedürfnisse, Filter useRate, use.stages', () => {
  const g = spielMit({
    types: {
      'probe:pfuetze': {
        w: 20, h: 6, draw() {}, place: 'aussen',
        use: { ads: { hygiene: 4, fun: 10 }, dur: 3, pose: 'idle', slots: [10], stages: ['kind', 'kleinkind'] },
      },
    },
    filters: { useRate(v, e) { return e.o.type === 'probe:pfuetze' && e.need === 'fun' ? v * 2 : v; } },
  });
  const PS = g.PS, S = g.S;
  const o = { id: 'probe:p1', type: 'probe:pfuetze', level: 0, x: 410, state: { on: false, t: 0, open: 0, wiggle: 0, v: 0 } };
  S.objects.push(o);
  const kind = PS.Sim.findChar(S, 'kind'), mama = PS.Sim.findChar(S, 'mama');
  assert.strictEqual(PS.Sim.Cmd.use(S, mama, o), false, 'nur Kinder');
  allNeeds(kind, 40);
  assert.strictEqual(PS.Sim.Cmd.use(S, kind, o), true);
  for (let i = 0; i < 400 && kind.mode !== 'use'; i++) g.run(0.1);
  assert.strictEqual(kind.mode, 'use');
  const h0 = kind.needs.hygiene, f0 = kind.needs.fun;
  g.run(1);
  assert.ok(Math.abs(kind.needs.hygiene - h0 - 4) < 1e-6, 'Sauberkeit +4/s: ' + (kind.needs.hygiene - h0));
  assert.ok(Math.abs(kind.needs.fun - f0 - 20) < 1e-6, 'Spaß +10/s × 2 (Filter): ' + (kind.needs.fun - f0));
  g.check();
});

// ---------------------------------------------------------------------------
// Stimmungen

test('Grundstimmung wie v0.1: gewichtetes Mittel und Minimum (happy > 62, sad bei Minimum < 20 oder Mittel < 40)', () => {
  const g = H.game();
  const { Sim } = g.PS;
  const c = chr(g, 'mama');
  const at = (h, e, f, y) => { Object.assign(c.needs, { hunger: h, energy: e, fun: f, hygiene: y }); delete c._mood; return Sim.mood(c); };
  assert.strictEqual(at(90, 90, 90, 90), 'happy');
  assert.strictEqual(at(60, 60, 60, 60), 'neutral');
  assert.strictEqual(at(90, 90, 90, 15), 'sad');
  assert.strictEqual(at(39, 39, 39, 39), 'sad');
  assert.strictEqual(Sim.moodFace(c), 'sad');
  assert.strictEqual(Sim.moodIcon(c), null);
});

test('Pack-Stimmung: höchste priority gewinnt, moodChanged, Gesicht und Symbol (2,6 s über dem Kopf, bei Auswahl dauerhaft)', () => {
  const on = { stolz: false, muede: false };
  const g = spielMit({
    icons: { 'probe:stern': ICON },
    moods: {
      'probe:stolz': { priority: 30, face: 'wow', icon: 'probe:stern', babble: 'excited', test: (S, c) => on.stolz && c.id === 'kind' },
      'probe:muede': { priority: 10, face: 'sleep', test: (S, c) => on.muede && c.id === 'kind' },
    },
  });
  const PS = g.PS, S = g.S;
  const kind = PS.Sim.findChar(S, 'kind');
  allNeeds(kind, 90);
  kind.cmdT = -999;
  const changes = [];
  PS.on('moodChanged', (e) => changes.push([e.c.id, e.from, e.to]));
  g.run(0.1);
  assert.strictEqual(PS.Sim.mood(kind), 'happy');
  on.muede = true;
  g.run(0.1);
  on.stolz = true;
  g.run(0.1);
  assert.deepStrictEqual(plain(changes), [['kind', 'happy', 'probe:muede'], ['kind', 'probe:muede', 'probe:stolz']]);
  assert.strictEqual(PS.Sim.mood(kind), 'probe:stolz');
  assert.strictEqual(PS.Art.faceFor(kind, 'idle', S), 'wow');
  assert.strictEqual(PS.Sim.moodBabble(kind), 'excited');
  assert.strictEqual(PS.Feelings.current(S, kind).art, 'probe:stolz', 'Dienst ohne Anbieter: Kern-Stimmung');
  assert.deepStrictEqual(plain(kind.bubble), { icon: 'probe:stern', t: 0, mood: true });
  // Blase: erst gezeichnet, nach 2,6 s weg; ausgewählt bleibt das Symbol stehen
  const rects = () => {
    const cc = PS.Debug.countingContext({ log: true });
    PS.Art.begin(cc, { camX: 0, viewW: 504, H: 216, extra: 0 });
    PS.Art.drawBubble(S, kind);
    return cc.log.filter((l) => l.includes('#f7d354')).length;
  };
  g.run(0.2);
  assert.ok(rects() > 10, 'Symbol in der Blase');
  g.run(2.6);
  assert.strictEqual(kind.bubble, null);
  assert.strictEqual(rects(), 0);
  S.selectedId = 'kind';
  assert.ok(rects() > 10, 'ausgewählt: Symbol bleibt');
  on.stolz = false;
  g.run(0.1);
  assert.strictEqual(PS.Sim.mood(kind), 'probe:muede');
  assert.strictEqual(rects(), 0, 'Stimmung ohne Symbol');
});

// ---------------------------------------------------------------------------
// Grundaktionen

test('Plaudern und Streicheln: chatStart/chatEnd, petPetted; wer dringend etwas braucht, wird nicht angesprochen', () => {
  const g = H.game({ seed: 8 });
  const { PS, S } = g;
  const mama = chr(g, 'mama'), papa = chr(g, 'papa'), kind = chr(g, 'kind');
  S.clock = 0.3;
  for (const c of S.chars) { allNeeds(c, 80); c.cmdT = -999; c.mode = 'idle'; c.route = []; c.goal = null; }
  Object.assign(papa, { level: 0, x: 140, y: PS.W.FLOOR_Y[0] });
  Object.assign(mama, { level: 0, x: 100, y: PS.W.FLOOR_Y[0] });
  const ev = [];
  for (const n of ['chatStart', 'chatEnd']) PS.on(n, (e) => ev.push([n, e.a.id, e.b.id]));
  PS.on('petPetted', (e) => ev.push(['petPetted', e.c.id, e.pet.id]));
  assert.strictEqual(PS.Sim.Autonomy.runAction(S, mama, 'kern:plaudern', 'papa', {}), true);
  for (let i = 0; i < 100 && mama.mode !== 'chat'; i++) g.run(0.1);
  assert.strictEqual(papa.mode, 'chat');
  g.run(6);
  assert.deepStrictEqual(ev, [['chatStart', 'mama', 'papa'], ['chatEnd', 'mama', 'papa']]);
  assert.ok(mama.needs.fun > 80 && papa.needs.fun > 80, 'beide haben Spaß');
  // dringend hungrig: niemand plaudert mit Papa (Kind ist gerade hochgehoben)
  PS.Sim.Cmd.pickUp(S, kind);
  papa.cmdT = 99;
  delete mama._cd;                                               // Abklingzeit des Gesprächs vergessen
  assert.ok(g.rank(mama).some((p) => p.id === 'kern:plaudern' && p.target === 'papa'));
  papa.needs.hunger = 10;
  assert.ok(!g.rank(mama).some((p) => p.id === 'kern:plaudern'));
  // Streicheln
  const cat = PS.Pets.list(S)[0];
  cat.mode = 'sit';
  cat.wait = 99;
  mama.cmdT = -999;
  assert.strictEqual(PS.Sim.Autonomy.runAction(S, mama, 'kern:streicheln', cat.id, {}), true);
  for (let i = 0; i < 200 && mama.mode !== 'pet'; i++) g.run(0.1);
  assert.strictEqual(mama.mode, 'pet');
  assert.deepStrictEqual(ev[2], ['petPetted', 'mama', cat.id]);
  g.check();
});

test('kern:heimweg: wer ein Zuhause woanders hat (c.home, Spur E), will nachts heim; ohne c.home nie', () => {
  // B5: das Zuhause muss es als Ort geben (setHome prüft das auch); nachts und ab 19 Uhr dringend (score 90)
  const g = spielMit({ locations: [{ id: 'probe:oma', width: 300, levels: [{ floorY: 190, walk: [6, 294] }] }] }, 9);
  const { S, PS } = g;
  const rank = (c) => PS.Sim.Autonomy.rank(S, c);
  const mama = PS.Sim.findChar(S, 'mama');
  S.clock = 0.8;
  assert.ok(!rank(mama).some((p) => p.id === 'kern:heimweg'));
  mama.home = 'zuhause';
  assert.ok(!rank(mama).some((p) => p.id === 'kern:heimweg'));
  mama.home = 'probe:oma';
  const p = rank(mama).find((x) => x.id === 'kern:heimweg');
  assert.deepStrictEqual([p.band, p.score, p.target], ['routine', 90, 'probe:oma']);
  S.clock = 0.3;
  allNeeds(mama, 90);
  assert.ok(!rank(mama).some((x) => x.id === 'kern:heimweg'), 'tagsüber, alles gut: bleibt');
});

test('kern:heimweg mit Familie: Kinder gehen nie allein voraus, Große nehmen die Kleinen mit (03 §6.1)', () => {
  const g = spielMit({ locations: [{ id: 'probe:ort', width: 300, levels: [{ floorY: 190, walk: [6, 294] }] }] }, 4);
  const { PS, S } = g;
  const ids = S.chars.map((c) => c.id);
  assert.ok(PS.Loc.travelGroup(S, ids, 'probe:ort', { fromUser: true }));
  g.run(40);
  assert.ok(S.chars.every((c) => c.loc === 'probe:ort'), 'alle am Probeort');
  const kind = PS.Sim.findChar(S, 'kind');
  S.clock = 0.8;                                             // nachts: alle wollen heim
  const ctx = PS.Sim.Autonomy.context(S, kind);
  const pk = PS.R.actions['kern:heimweg'].plan(S, kind, ctx);
  assert.strictEqual(pk.target, 'zuhause');
  assert.strictEqual(pk.ids[0], 'kind');
  assert.ok(pk.ids.some((id) => PS.Sim.findChar(S, id).stage !== 'kind'), 'das Kind nimmt eine Große mit');
  const mama = PS.Sim.findChar(S, 'mama');
  const pm = PS.R.actions['kern:heimweg'].plan(S, mama, PS.Sim.Autonomy.context(S, mama));
  assert.ok(pm.ids.indexOf('kind') >= 0, 'Mama nimmt das Kind mit');
  for (let i = 0; i < 400; i++) {
    g.run(0.5);
    const da = S.chars.filter((c) => c.loc === 'zuhause' && c.mode !== 'travel');
    if (da.length && da.every((c) => c.stage === 'kind')) assert.fail('Kind allein zu Hause nach ' + i / 2 + ' s');
  }
  assert.ok(S.chars.every((c) => c.loc === 'zuhause'), 'alle wieder zu Hause');
  g.check();
});

test('Ticks der Packs: tick je Spielschritt (dt, realDt), tickSlow einmal je Spielsekunde', () => {
  const n = { tick: 0, slow: 0, dt: 0 };
  const g = spielMit({ tick(S, dt, realDt) { n.tick++; n.dt += realDt; }, tickSlow() { n.slow++; } });
  g.run(3.2);
  assert.deepStrictEqual([n.tick, n.slow, Math.round(n.dt * 10) / 10], [32, 3, 3.2]);
});

test('Babys entscheiden nicht selbst; Ziele aus walkTo tragen type action, Möbelziele type use (Invarianten)', () => {
  const g = H.game({ seed: 10 });
  const { PS, S } = g;
  const kind = chr(g, 'kind');
  kind.stage = 'baby';
  kind.cmdT = 99;
  kind.idleT = 99;
  g.run(0.1);
  assert.strictEqual(kind.goal, null);
  assert.strictEqual(PS.Sim.walkTo(S, kind, { level: 1, x: 200 }, { action: 'kern:schlendern' }), false, 'kann nicht laufen');
  g.fuzz(120);
  for (const c of S.chars) if (c.goal) assert.ok(['use', 'goto', 'chat', 'pet', 'action'].includes(c.goal.type), JSON.stringify(c.goal));
});

test('Kernpflege K5: Filter actionScore zusammen höchstens ×3, Ergebnis höchstens 100; e.target ist das Ziel des Plans', () => {
  const PS = H.load({ activate: false });
  const seen = [];
  PS.Packs.register({ id: 'k5', version: 1, coreApi: 1,
    actions: {
      'k5:klein': { band: 'routine', plan() { return { score: 10, target: 'sofa' }; }, run() { return true; } },
      'k5:gross': { band: 'routine', plan() { return { score: 60 }; }, run() { return true; } },
    },
    filters: { actionScore(v, e) { if (e.action.indexOf('k5:') === 0) seen.push([e.action, e.target]); return v * 10; } } });
  PS.Packs.activate({ strict: true });
  PS.U.seed(1);
  const S = PS.Sim.newState();
  const mama = PS.Sim.findChar(S, 'mama');
  const by = {};
  for (const p of PS.Sim.Autonomy.rank(S, mama)) by[p.id] = p.score;
  assert.strictEqual(by['k5:klein'], 30, '×10 wird ×3');
  assert.strictEqual(by['k5:gross'], 100, 'höchstens 100');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(seen.filter((x) => x[0] === 'k5:klein')[0])), ['k5:klein', 'sofa']);
});

test('Kernpflege: use.tick(S, c, o, dt) läuft je Schritt beim Benutzen; tapObj gibt den Tipp-Punkt als r.px/r.py', () => {
  const PS = H.load({ activate: false });
  const ticks = [], taps = [];
  PS.Packs.register({ id: 'ut', version: 1, coreApi: 1,
    types: { 'ut:stuhl': { w: 12, h: 12, draw() {}, tap(S, o, r) { taps.push([r.px, r.py, r.tx, r.ty]); },
      use: { need: 'energy', rate: 1, dur: 5, pose: 'sit', slots: [6], tick(S, c, o, dt) { ticks.push(dt); } } } },
    placements: [{ id: 'ut:stuhl', type: 'ut:stuhl', loc: 'zuhause', level: 0, x: 400 }] });
  PS.Packs.activate({ strict: true });
  PS.U.seed(1);
  const S = PS.Sim.newState();
  const mama = PS.Sim.findChar(S, 'mama');
  PS.Sim._internal.beginUse(S, mama, 'ut:stuhl', 0);
  for (let i = 0; i < 5; i++) PS.Sim.update(S, 0.1);
  assert.ok(ticks.length >= 4 && ticks.every((d) => d > 0), 'use.tick: ' + ticks.length);
  PS.Sim.Cmd.tapObj(S, PS.Sim.findObj(S, 'ut:stuhl'), 405, 180);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(taps)), [[405, 180, 405, 180]]);
});
