// Reisen zwischen Orten (02 §4.12, KW3/KW4): Testort hin und zurück, Portale mit arriveAt, mehrere Abschnitte,
// Gruppenreise mit moveVia, volle Orte, Umlenken, walkTo über Ortsgrenzen (then), Tiere. Spur D.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const TESTORT = 'test/fixtures/testort.js';
const plain = (x) => JSON.parse(JSON.stringify(x));

function world(opts) {
  const g = H.game(Object.assign({ extra: [TESTORT], seed: 5 }, opts || {}));
  g.PS.Testort.place(g.S, opts);
  const log = [];
  for (const name of ['travelStart', 'locationLeave', 'locationEnter', 'objectMoved']) {
    g.PS.on(name, (e) => log.push({ name, id: (e.e || e.o).id, from: e.from, to: e.to, via: e.via || null, t: Math.round(e.S.time * 10) / 10 }));
  }
  g.log = log;
  g.char = (id) => g.PS.Sim.findChar(g.S, id);
  g.obj = (id) => g.PS.Sim.findObj(g.S, id);
  // so lange simulieren, bis pred() gilt (höchstens max Sekunden); liefert die Dauer
  g.until = (pred, max) => {
    const t0 = g.S.time;
    for (let i = 0; i < (max || 120) * 10 && !pred(); i++) g.run(0.1);
    assert.ok(pred(), 'Bedingung nach ' + (max || 120) + ' s nicht erreicht');
    return g.S.time - t0;
  };
  return g;
}

// Figur ohne Umweg an eine Stelle setzen (ruhig, keine eigenen Pläne für ein paar Sekunden)
function put(g, c, loc, level, x) {
  const L = g.PS.Loc.get(loc);
  Object.assign(c, { loc, level, x, y: L.floorY(level), mode: 'idle', route: [], goal: null, use: null, cmdT: 0 });
}

test('Testort: Reise hin und zurück (Ausgang entry, unsichtbar unterwegs, Ereignisse, Ankunft am entry)', () => {
  const g = world();
  const { PS, S } = g;
  const mama = g.char('mama');
  assert.ok(PS.Sim.Cmd.travel(S, mama, 'testort', { fromUser: true }));
  assert.strictEqual(mama.mode, 'travel');
  assert.strictEqual(mama.travel.phase, 'walk');
  assert.deepStrictEqual(plain(g.log[0]), { name: 'travelStart', id: 'mama', from: 'zuhause', to: 'testort', via: null, t: 0 });
  assert.strictEqual(PS.Loc.count(S, 'testort'), 1, 'Reisende zählen schon fürs Ziel');
  assert.ok(PS.Loc.visibleIn(mama, 'zuhause'), 'auf dem Weg zur Tür sichtbar');

  g.until(() => mama.travel && mama.travel.phase === 'away', 60);
  assert.strictEqual(mama.x, PS.Loc.get().entry.x, 'zur Haustür (entry) gegangen');
  assert.ok(!PS.Loc.visibleIn(mama, 'zuhause') && !PS.Loc.visibleIn(mama, 'testort'), 'unterwegs unsichtbar');
  const left = g.S.time;
  const dur = g.until(() => mama.mode !== 'travel', 10);
  assert.ok(Math.abs(dur - PS.Loc.TRAVEL_TIME) < 0.21, 'unterwegs ' + dur + ' s');
  assert.deepStrictEqual([mama.loc, mama.level, mama.x, mama.y, mama.mode], ['testort', 0, 8, 190, 'idle']);
  assert.ok(!('travel' in mama), 'Reisezustand weg');
  assert.ok(PS.Loc.visibleIn(mama, 'testort') && !PS.Loc.visibleIn(mama, 'zuhause'));
  assert.deepStrictEqual(g.log.map((e) => e.name), ['travelStart', 'locationLeave', 'locationEnter']);
  assert.deepStrictEqual([g.log[1].from, g.log[1].to, g.log[2].from, g.log[2].to], ['zuhause', 'testort', 'zuhause', 'testort']);
  assert.ok(g.log[1].t >= left - 0.11);

  // und zurück: Ausgang entry des Testorts, Ankunft vor der Haustür
  g.log.length = 0;
  assert.ok(PS.Sim.Cmd.travel(S, mama, 'zuhause'));
  g.until(() => mama.mode !== 'travel', 30);
  assert.deepStrictEqual([mama.loc, mama.level, mama.x, mama.mode], ['zuhause', 0, PS.Loc.get().entry.x, 'idle']);
  assert.deepStrictEqual(g.log.map((e) => e.name + ':' + e.to), ['travelStart:zuhause', 'locationLeave:zuhause', 'locationEnter:zuhause']);
  g.run(30).check();
});

test('Portal mit arriveAt: Leiter in den Turm (Luke), Luke zurück an die Leiter (Gegen-Portal), Dauer aus dem Portal', () => {
  const g = world();
  const { PS, S } = g;
  const kind = g.char('kind');
  put(g, kind, 'testort', 0, 50);
  const leiter = g.obj('testort:leiter1'), luke = g.obj('testort:luke1');
  assert.deepStrictEqual(plain(PS.Loc.portalOf(leiter)), { to: 'testort:turm', arriveAt: 'testort:luke1', dur: 0.8, pick: false });
  assert.ok(PS.Loc.usePortal(S, kind, leiter, { fromUser: true }));
  assert.strictEqual(g.log[0].via, 'testort:leiter1');
  g.until(() => kind.travel && kind.travel.phase === 'away', 30);
  assert.strictEqual(kind.x, 306, 'zur Mitte der Leiter gegangen');
  const dur = g.until(() => kind.mode !== 'travel', 5);
  assert.ok(Math.abs(dur - 0.8) < 0.21, 'Portal-Dauer ' + dur);
  assert.deepStrictEqual([kind.loc, kind.level, kind.x], ['testort:turm', 0, 107], 'an der Luke angekommen');

  // ohne arriveAt: am Gegen-Portal (der Leiter, die in den Turm führt)
  assert.ok(PS.Loc.usePortal(S, kind, luke));
  g.until(() => kind.mode !== 'travel', 30);
  assert.deepStrictEqual([kind.loc, kind.level, kind.x], ['testort', 0, 306]);

  // Cmd.travel mit via und arriveAt (Hotspot im Ziel), ohne via sucht der Kern das Portal selbst
  put(g, kind, 'testort', 0, 380);
  assert.ok(PS.Sim.Cmd.travel(S, kind, 'testort:turm', {}));
  g.until(() => kind.travel && kind.travel.phase === 'away', 30);
  assert.strictEqual(kind.x, 306, 'Weg über die Leiter, nicht über den Eingang');
  g.until(() => kind.mode !== 'travel', 5);
  assert.strictEqual(kind.loc, 'testort:turm');
  put(g, kind, 'testort:turm', 0, 150);
  assert.ok(PS.Sim.Cmd.travel(S, kind, 'testort', { via: 'testort:luke1', arriveAt: 'testort:bank', dur: 0.5 }));
  g.until(() => kind.mode !== 'travel', 30);
  assert.deepStrictEqual([kind.loc, kind.x], ['testort', 215]);
  assert.ok(!PS.Sim.Cmd.travel(S, kind, 'testort:turm', { via: 'testort:luke1' }), 'via muss im eigenen Ort stehen');
});

test('Mehrere Abschnitte: zuhause → Testort (Straße) → Turm (Leiter); Unterort ohne Portal über den Eingang', () => {
  const g = world();
  const { PS, S } = g;
  const papa = g.char('papa');
  assert.ok(PS.Sim.Cmd.travel(S, papa, 'testort:turm'));
  g.until(() => papa.mode !== 'travel', 90);
  assert.deepStrictEqual([papa.loc, papa.x], ['testort:turm', 107]);
  assert.deepStrictEqual(g.log.filter((e) => e.name === 'locationEnter').map((e) => e.to), ['testort', 'testort:turm']);
  assert.strictEqual(g.log.filter((e) => e.name === 'travelStart').length, 1);

  // Keller hat kein Portal: Weg über den Hauptort, Eingang zu Eingang
  assert.deepStrictEqual(plain(PS.Loc.path('testort:turm', 'testort:keller', S)), ['testort:turm', 'testort', 'testort:keller']);
  assert.ok(PS.Sim.Cmd.travel(S, papa, 'testort:keller'));
  g.until(() => papa.mode !== 'travel', 90);
  assert.deepStrictEqual([papa.loc, papa.level, papa.x, papa.y], ['testort:keller', 0, 15, 180]);
});

test('travelGroup mit moveVia nimmt Insassen mit: Auto wechselt den Ort, Sitze aus type.seats', () => {
  const g = world({ auto: true });
  const { PS, S } = g;
  const mama = g.char('mama'), papa = g.char('papa');
  const auto = g.obj('testort:auto1');
  put(g, mama, 'zuhause', 0, 250);
  put(g, papa, 'zuhause', 1, 300);
  assert.ok(PS.Sim.travelGroup(S, ['mama', 'papa'], 'testort', { via: auto.id, moveVia: true, fromUser: true }));
  assert.strictEqual(g.log.filter((e) => e.name === 'travelStart' && e.via === auto.id).length, 2);
  // Mama ist schneller am Auto und wartet auf Papa
  g.until(() => mama.travel.phase === 'wait', 30);
  assert.strictEqual(papa.travel.phase, 'walk');
  assert.ok(PS.Loc.visibleIn(auto, 'zuhause'));
  g.until(() => mama.travel.phase === 'away', 60);
  assert.strictEqual(papa.travel.phase, 'away', 'beide fahren zusammen ab');
  const leaves = g.log.filter((e) => e.name === 'locationLeave');
  assert.strictEqual(leaves.length, 2);
  assert.strictEqual(leaves[0].t, leaves[1].t);
  assert.ok(!PS.Loc.visibleIn(auto, 'zuhause') && !PS.Loc.visibleIn(auto, 'testort'), 'Auto ist unterwegs');
  g.until(() => mama.mode !== 'travel' && papa.mode !== 'travel', 10);
  assert.strictEqual(auto.loc, 'testort');
  assert.strictEqual(auto.x, 0, 'am entry des Ziels (links, ganz im Ort)');
  assert.ok(PS.Loc.visibleIn(auto, 'testort'));
  assert.deepStrictEqual([mama.loc, mama.x, papa.loc, papa.x], ['testort', auto.x + 12, 'testort', auto.x + 26]);
  assert.ok(g.log.some((e) => e.name === 'objectMoved' && e.id === auto.id && e.to === undefined));
  const enter = g.log.filter((e) => e.name === 'locationEnter');
  assert.deepStrictEqual(enter.map((e) => e.id), ['mama', 'papa']);
  assert.strictEqual(enter[0].t, enter[1].t);

  // ohne moveVia bleibt das via-Objekt stehen; Insassen stehen nebeneinander am entry
  const g2 = world({ auto: true });
  assert.ok(g2.PS.Sim.travelGroup(g2.S, ['mama', 'kind'], 'testort', { via: 'testort:auto1' }));
  g2.until(() => g2.S.chars.every((c) => c.mode !== 'travel'), 90);
  assert.strictEqual(g2.obj('testort:auto1').loc, 'zuhause');
  const xs = ['mama', 'kind'].map((id) => g2.char(id).x).sort((a, b) => a - b);
  assert.deepStrictEqual(xs, [6, 11.5], 'je 7 px auseinander, am Rand des Wegs begrenzt');
});

test('Ein voller Ort lehnt freundlich ab: Figur winkt und bleibt, kein Fehlerton; Reisende zählen fürs Ziel', () => {
  const g = world();
  const { PS, S } = g;
  const sounds = [];
  PS.hooks.sfx = (n) => sounds.push(n);
  const mama = g.char('mama'), papa = g.char('papa');
  for (let i = 0; i < 7; i++) S.chars.push(Object.assign(JSON.parse(JSON.stringify(g.char('kind'))), { id: 'gast' + i, loc: 'testort', level: 0, x: 40 + i * 20 }));
  assert.strictEqual(PS.Loc.count(S, 'testort'), 7);
  assert.ok(PS.Loc.canEnter(S, mama, 'testort'));
  assert.ok(!PS.Sim.travelGroup(S, ['mama', 'papa'], 'testort'), 'zwei passen nicht mehr');
  assert.ok(PS.Sim.Cmd.travel(S, mama, 'testort'), 'die achte passt');
  assert.strictEqual(PS.Loc.count(S, 'testort'), 8);
  sounds.length = 0;
  const n = g.log.length;
  assert.ok(!PS.Sim.Cmd.travel(S, papa, 'testort', { fromUser: true }));
  assert.strictEqual(papa.emote.kind, 'wave');
  assert.notStrictEqual(papa.mode, 'travel');
  assert.ok(!papa.loc || papa.loc === 'zuhause');
  assert.strictEqual(g.log.length, n, 'kein travelStart');
  assert.deepStrictEqual(sounds, [], 'kein Fehlerton');
  // in einen anderen Ort geht es weiter: durch den vollen Testort unsichtbar hindurch (keine 9. Figur dort)
  assert.ok(PS.Sim.Cmd.travel(S, papa, 'testort:keller', { fromUser: true }));   // autonom bliebe das Kind allein (Kernpflege K13)
  let most = 0;
  for (let i = 0; i < 900 && papa.mode === 'travel'; i++) { g.run(0.1); most = Math.max(most, PS.Loc.present(S, 'testort')); }
  assert.strictEqual(papa.loc, 'testort:keller');
  assert.ok(most <= 8, 'im Testort höchstens 8 sichtbar, waren ' + most);
  assert.deepStrictEqual(g.log.filter((e) => e.id === 'papa' && e.name === 'locationEnter').map((e) => e.to), ['testort', 'testort:keller']);
});

test('Filter travelAllowed kann eine Reise ablehnen; Tiere haben eigene Grenzen', () => {
  const g = world();
  const { PS, S } = g;
  let ask = null;
  PS.Events.addFilter('travelAllowed', (v, e) => { ask = e.to; return e.to !== 'testort:keller' && v; });
  assert.ok(!PS.Sim.Cmd.travel(S, g.char('mama'), 'testort:keller'));
  assert.strictEqual(ask, 'testort:keller');
  assert.ok(PS.Sim.Cmd.travel(S, g.char('mama'), 'testort'));
  const cat = PS.Pets.list(S)[0];
  assert.strictEqual(PS.Loc.count(S, 'zuhause', 'pets'), 1);
  assert.ok(PS.Loc.canEnter(S, cat, 'testort'));
});

test('Tiere reisen auch (der Tier-Tick ruft tickTravel)', () => {
  const g = world();
  const { PS, S } = g;
  const cat = PS.Pets.list(S)[0];
  assert.ok(PS.Sim.Cmd.travel(S, cat, 'testort'));
  assert.strictEqual(cat.mode, 'travel');
  for (let i = 0; i < 400 && cat.mode === 'travel'; i++) PS.Pets.update(S, 0.1, 0.1);
  assert.deepStrictEqual([cat.loc, cat.x, cat.mode], ['testort', 8, 'sit']);
  assert.strictEqual(PS.Loc.speedOf(S, cat), 26);
  assert.strictEqual(PS.Loc.speedOf(S, g.char('kind')), 34);
  assert.strictEqual(PS.Loc.speedOf(S, g.char('mama')), 30);
});

test('Umlenken unterwegs; Aufheben bricht die Reise ab; aus der Hand losschicken', () => {
  const g = world();
  const { PS, S } = g;
  const mama = g.char('mama'), kind = g.char('kind');
  assert.ok(PS.Sim.Cmd.travel(S, mama, 'testort'));
  g.run(1);
  assert.ok(PS.Sim.Cmd.travel(S, mama, 'testort:keller'), 'neues Ziel im Gehen');
  g.until(() => mama.mode !== 'travel', 90);
  assert.strictEqual(mama.loc, 'testort:keller');

  assert.ok(PS.Sim.Cmd.travel(S, kind, 'testort', { fromUser: true }));   // autonom: Ausflugs-Takt (Kernpflege)
  g.run(0.5);
  PS.Sim.Cmd.pickUp(S, kind);
  assert.strictEqual(kind.mode, 'held');
  g.run(5);
  assert.strictEqual(kind.mode, 'held');
  assert.ok(!kind.loc || kind.loc === 'zuhause');
  // eine gehaltene Figur auf einen Ortsknopf ziehen: sie steht auf und geht los
  PS.Sim.Cmd.hold(S, kind, 250, 60);
  assert.ok(PS.Sim.Cmd.travel(S, kind, 'testort', { fromUser: true }));
  assert.strictEqual(kind.mode, 'travel');
  assert.deepStrictEqual([kind.level, kind.y], [1, 120], 'im Obergeschoss gelandet');
  g.until(() => kind.mode !== 'travel', 90);
  assert.strictEqual(kind.loc, 'testort');
  assert.ok(kind.cmdT < 1, 'nach einer Reise des Kindes wartet die Figur kurz');
});

test('walkTo über Ortsgrenzen: opts.then läuft nach der Ankunft mit dem Ziel weiter', () => {
  const g = world();
  const { PS, S } = g;
  const papa = g.char('papa');
  assert.ok(PS.Loc.travel(S, papa, 'testort:turm', { then: { level: 2, x: 150, goal: { type: 'goto' } } }));
  g.until(() => papa.mode !== 'travel', 90);
  assert.strictEqual(papa.mode, 'walk');
  assert.deepStrictEqual(plain(papa.goal), { type: 'goto' });
  assert.deepStrictEqual(plain(papa.route.filter((s) => s.kind === 'stairs').map((s) => s.stair)), ['testort:t1', 'testort:t2']);
  // Spur A geht heute mit PS.W (zuhause) – hier der Ort-Schrittmacher bis zum Ziel
  for (let i = 0; i < 400 && !PS.Loc.walk(papa, 0.1, 30); i++);
  assert.deepStrictEqual([papa.loc, papa.level, papa.x, papa.y], ['testort:turm', 2, 150, 70]);
});

test('Neutral: unbekannter Ort, gleicher Ort, Getragene, kein Weg; gleicher Startwert → gleicher Zustand', () => {
  const g = world();
  const { PS, S } = g;
  const mama = g.char('mama');
  const before = g.dump();
  assert.strictEqual(PS.Sim.Cmd.travel(S, mama, 'park'), false);
  assert.strictEqual(PS.Sim.Cmd.travel(S, mama, 'zuhause'), false);
  assert.strictEqual(PS.Sim.Cmd.travel(S, mama, undefined), false);
  assert.strictEqual(PS.Sim.travelGroup(S, ['niemand'], 'testort'), false);
  assert.strictEqual(PS.Sim.travelGroup(S, ['mama'], 'testort', { via: 'gibtsnicht' }), false);
  mama.mode = 'carried';
  assert.strictEqual(PS.Sim.Cmd.travel(S, mama, 'testort'), false);
  mama.mode = 'idle';
  assert.strictEqual(g.dump(), before);
  PS.Loc.tickTravel(S, mama, 0.1);
  assert.strictEqual(g.dump(), before);

  const run = () => {
    const w = world({ seed: 8 });
    w.PS.Sim.Cmd.travel(w.S, w.char('kind'), 'testort:turm');
    w.PS.Sim.travelGroup(w.S, ['mama', 'papa'], 'testort');
    w.run(120);
    return w.hash();
  };
  assert.strictEqual(run(), run());
});

test('Sichtbarkeit: Getragene sind dort zu sehen, wo ihr Halter ist (PS.Life.holderOf, Feature-Abfrage)', () => {
  const g = world({ auto: true });
  const { PS, S } = g;
  const mama = g.char('mama'), kind = g.char('kind');
  kind.mode = 'carried';
  assert.ok(PS.Loc.visibleIn(kind, 'zuhause'), 'ohne holderOf: nach eigenem Ort');
  PS.Life.holderOf = (S2, e) => (e === kind ? mama : null);
  assert.ok(PS.Sim.Cmd.travel(S, mama, 'testort'));
  assert.ok(PS.Loc.visibleIn(kind, 'zuhause', S));
  g.until(() => mama.travel && mama.travel.phase === 'away', 60);
  assert.ok(!PS.Loc.visibleIn(kind, 'zuhause', S) && !PS.Loc.visibleIn(kind, 'testort', S), 'Halter unterwegs');
  g.until(() => mama.mode !== 'travel', 10);
  assert.ok(PS.Loc.visibleIn(kind, 'testort', S), 'beim Halter');
  // ein Auto unterwegs ist nirgends zu sehen
  const auto = g.obj('testort:auto1');
  auto.travel = { to: 'testort', phase: 'away' };
  assert.ok(!PS.Loc.visibleIn(auto, 'zuhause') && !PS.Loc.visibleIn(auto, 'testort'));
});

test('Viele Reisen: 24 Figuren pendeln 20 min zwischen 12 Orten; nie mehr als 8 Fremde je Ort, Bewohner immer heim, schnell genug', () => {
  const P = H.load({ activate: false, extra: [TESTORT], console: { log() {}, warn() {}, error: console.error } });
  const orte = [];
  for (let i = 1; i <= 8; i++) orte.push({ id: 'stress:o' + i, width: 300, levels: [{ floorY: 190, walk: [6, 290] }], entry: { level: 0, x: 10 + i } });
  P.Packs.register({ id: 'stress', version: 1, coreApi: 1, locations: orte });
  P.Packs.activate({ strict: true });
  P.U.seed(3);
  const S = P.Sim.newState();
  P.Testort.place(S);
  const ids = P.Loc.list();
  assert.strictEqual(ids.length, 12);
  // Gäste (home null) pendeln; die drei aus der Familie wohnen zuhause (hd-8: Bewohner kommen immer heim)
  for (let i = 3; i < 24; i++) {
    const c = Object.assign(JSON.parse(JSON.stringify(S.chars[i % 3])), { id: 'f' + i, home: null, loc: ids[i % 12], level: 0, x: 60, route: [], mode: 'idle' });
    S.chars.push(c);
  }
  // Bewohner, die für ihr Zuhause zählen (dort oder dorthin unterwegs)
  const bewohner = (id) => S.chars.filter((c) => c.home === id && (P.Loc.locId(c) === id || (c.mode === 'travel' && c.travel.to === id))).length;
  const rnd = P.U.mulberry32(77);
  let started = 0, refused = 0, worst = 0, heimNein = 0;
  const t0 = process.hrtime.bigint();
  for (let tick = 0; tick < 12000; tick++) {
    if (tick % 5 === 0) {
      const c = S.chars[Math.floor(rnd() * S.chars.length)];
      if (c.mode !== 'travel') {
        const to = c.home && rnd() < 0.3 ? c.home : ids[Math.floor(rnd() * ids.length)];
        if (P.Sim.Cmd.travel(S, c, to, { fromUser: true })) started++;   // Befehle: ohne Ausflugs-Takt
        else { refused++; if (to === c.home && P.Loc.locId(c) !== to) heimNein++; }
      }
    }
    P.Sim.update(S, 0.1);
    if (tick % 10 === 0) for (const id of ids) worst = Math.max(worst, P.Loc.present(S, id) - bewohner(id), P.Loc.count(S, id) - bewohner(id));
  }
  const s = Number(process.hrtime.bigint() - t0) / 1e9;
  assert.ok(worst <= 8, 'höchstens 8 Fremde je Ort (sichtbar und mit Ankommenden), waren ' + worst);
  assert.ok(started > 500 && refused > 0, started + ' Reisen, ' + refused + ' abgelehnt oder unnötig');
  assert.strictEqual(heimNein, 0, 'Bewohner kommen immer heim');
  assert.ok(S.chars.every((c) => P.Loc.get(P.Loc.locId(c))), 'alle in bekannten Orten');
  // grobe Schranke (läuft parallel zu anderen Testdateien); das Tempo-Budget prüft Vertragstest 9
  assert.ok(s < 12, s.toFixed(2) + ' s');
});

// Kernpflege K4/K13 (Entscheidungen 6 und 15): Schalter, kein Kind allein zu Hause, Ausflugs-Takt
test('Ausflüge: Schalter kern.ausfluege, kein Kind allein zu Hause, Takt; Befehle des Kindes gehen immer', () => {
  const g = world();
  const { PS, S } = g;
  const mama = g.char('mama'), papa = g.char('papa'), kind = g.char('kind');
  // Schalter aus: autonom nicht in eine andere Gruppe, auf Befehl schon
  PS.Settings.set('kern', 'ausfluege', false);
  assert.ok(!PS.Loc.excursionOk(S, [mama], 'testort'));
  assert.ok(!PS.Sim.Cmd.travel(S, mama, 'testort'), 'Schalter aus');
  assert.ok(PS.Loc.excursionOk(S, [mama], 'testort', { fromUser: true }));
  PS.Settings.set('kern', 'ausfluege', true);
  // beide Großen zusammen weg: das Kind bliebe allein
  assert.ok(!PS.Sim.travelGroup(S, ['mama', 'papa'], 'testort'), 'Kind allein zu Hause');
  assert.ok(PS.Loc.excursionOk(S, [mama, papa, kind], 'testort'), 'mit dem Kind zusammen geht es');
  // eine geht, dann bleibt der zweite da (Kind allein) und es gilt der Takt
  assert.ok(PS.Sim.Cmd.travel(S, mama, 'testort'));
  assert.ok(!PS.Loc.excursionOk(S, [papa], 'testort'), 'Papa bleibt beim Kind');
  S.chars.push(Object.assign(JSON.parse(JSON.stringify(papa)), { id: 'opa', stage: 'senior', x: 300 }));
  const opa = g.char('opa');
  assert.ok(!PS.Loc.excursionOk(S, [opa], 'testort'), 'Takt: Mama ist gerade unterwegs');
  assert.ok(PS.Loc.excursionOk(S, [opa], 'testort', { fromUser: true }));
  // heim geht immer
  g.until(() => mama.mode !== 'travel', 90);
  assert.ok(PS.Loc.excursionOk(S, [mama], 'zuhause'));
  // Wunsch des Kindes über runAction: Reisen beim Start zählen als Befehl
  PS.Settings.set('kern', 'ausfluege', false);
  assert.ok(PS.Sim.Cmd.travel(S, mama, 'zuhause'), 'heim auch mit Schalter aus');
  PS.Settings.set('kern', 'ausfluege', true);
});

test('Möbel fährt mit einer Gruppe weg (moveVia): wer hinläuft oder darauf sitzt, bleibt ohne Platz zurück (Invariante occ)', () => {
  // wie fahrzeuge: Papa will ins Auto, Mama fährt damit allein los
  for (const sitzt of [false, true]) {
    const g = world();
    const { PS, S } = g;
    const papa = g.char('papa'), mama = g.char('mama');
    const sofa = g.obj('sofa');
    put(g, papa, 'zuhause', sofa.level, sitzt ? sofa.x : sofa.x - 150);
    put(g, mama, 'zuhause', sofa.level, sofa.x + 60);
    assert.ok(PS.Sim.Cmd.use(S, papa, sofa));
    if (sitzt) g.until(() => papa.mode === 'use', 20);
    assert.ok(PS.Sim.travelGroup(S, ['mama'], 'testort', { via: sofa.id, moveVia: true, fromUser: true }));
    for (let i = 0; i < 300 && mama.mode === 'travel'; i++) { g.run(0.1); g.check(); }
    assert.strictEqual(sofa.loc, 'testort');
    g.run(20);
    g.check();
    assert.ok(!(papa.mode === 'use' && papa.use.objId === sofa.id), (sitzt ? 'sitzt' : 'läuft') + ': benutzt kein Sofa im anderen Ort');
    assert.ok(!(sofa.occ || []).includes('papa'), 'Platz frei');
  }
});

test('Getragenes Kleinkind zählt beim Reisen schon fürs Ziel: kein Platz für eine neunte Figur (Grenze je Ort, Gäste)', () => {
  const g = world();
  const { PS, S } = g;
  const max = PS.LIMITS.charsPerLoc;
  const mama = g.char('mama'), papa = g.char('papa');
  // Gäste (home null): für sie gilt die Grenze je Ort auch zuhause
  const klein = PS.Life.spawn(S, { stage: 'kleinkind', home: null }, { loc: 'testort', level: 0, x: 60 });
  const tante = PS.Life.spawn(S, { stage: 'erwachsen', home: null }, { loc: 'testort', level: 0, x: 90 });
  const onkel = PS.Life.spawn(S, { stage: 'erwachsen', home: null }, { loc: 'testort', level: 0, x: 150 });
  put(g, papa, 'testort', 0, 120);
  assert.ok(klein && PS.Sim.attach(S, klein, tante, {}), 'die Tante trägt das Kleinkind');
  // zuhause bis auf zwei Plätze füllen
  while (PS.Loc.count(S, 'zuhause', 'chars') < max - 2) assert.ok(PS.Life.spawn(S, { stage: 'kind' }, { loc: 'zuhause', level: 0, x: 200 }));
  assert.ok(PS.Sim.Cmd.travel(S, tante, 'zuhause', { fromUser: true }), 'Tante mit Kleinkind passt genau');
  assert.strictEqual(PS.Loc.count(S, 'zuhause', 'chars'), max, 'das Kleinkind auf dem Arm zählt schon');
  assert.ok(!PS.Sim.Cmd.travel(S, onkel, 'zuhause', { fromUser: true }), 'der Onkel wartet: zuhause ist voll');
  // hd-8: Bewohner kommen immer heim, auch ins volle Haus (und mit einem Kleinen der Familie auf dem Arm)
  const eigenes = PS.Life.spawn(S, { stage: 'kleinkind' }, { loc: 'testort', level: 0, x: 130 });
  assert.ok(eigenes && PS.Sim.attach(S, eigenes, papa, {}));
  assert.ok(PS.Sim.Cmd.travel(S, papa, 'zuhause', { fromUser: true }), 'Papa kommt heim');
  assert.strictEqual(PS.Loc.count(S, 'zuhause', 'chars'), max + 2);
  assert.ok(!PS.Loc.canEnter(S, onkel, 'zuhause'), 'Gäste weiter nicht');
  g.until(() => tante.mode !== 'travel' && papa.mode !== 'travel', 60);
  assert.strictEqual(PS.Loc.locId(papa), 'zuhause');
  g.check();
  g.roundtrip();
});
