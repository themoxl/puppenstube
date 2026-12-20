// Leben (02 §4.10): Figuren erzeugen, Grenzen, Ablage (leave/remove/recall/sendAway), Phasen, Freundschaft,
// Zuhause und Familie, Tragen (attach/detach). Spur E. Offline-Tests:  npm test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const plain = (x) => JSON.parse(JSON.stringify(x));
const ADULT = { stage: 'erwachsen', look: {} };
const KID = { stage: 'kind', look: {} };

// Weitere Orte für Grenz-Tests: Kopien von zuhause (bis Spur D echte Orte bringt)
function withPlaces(g, ids) {
  const Loc = g.PS.Loc, base = Loc.get, home = base('zuhause'), fake = {};
  for (const id of ids) fake[id] = Object.assign({}, home, { id });
  Loc.get = (id) => fake[id] || base(id);
}
function runUntil(g, done, max) {
  let t = 0;
  while (!done() && t < max) { g.run(0.5); t += 0.5; }
  return t;
}

test('spawn: Figur mit allen Kernfeldern am entry, Maße der Phase, charSpawned; Unsinn → null', () => {
  const g = H.game({ seed: 3 });
  const { Life, Loc } = g.PS;
  const seen = [];
  g.PS.on('charSpawned', (e) => seen.push([e.c.id, e.reason]));
  const c = Life.spawn(g.S, { stage: 'kind', look: { hair: '#f2c14e', hairStyle: 'pigtails', outfit: 2 }, name: 'Lina' });
  assert.ok(c && g.S.chars.includes(c));
  const entry = Loc.get('zuhause').entry;
  assert.deepStrictEqual([c.id, c.name, c.stage, 'kind' in c, c.home, c.loc, c.level, c.x], ['c1', 'Lina', 'kind', false, 'zuhause', 'zuhause', entry.level, entry.x]);
  assert.deepStrictEqual(plain(c.look), { skin: '#f6d0b1', hair: '#f2c14e', hairStyle: 'pigtails', outfit: 2, accessories: [] });
  assert.deepStrictEqual(plain([c.voice, c.fam, c.item, c.itemData, c.cond, c.ext, c.born]),
    [{ pitch: 330 }, { partner: null, parents: [] }, null, null, {}, {}, 0]);
  for (const n of g.PS.NEEDS) assert.ok(c.needs[n] >= 70 && c.needs[n] <= 95, n);
  assert.strictEqual(Life.metrics(c).h, 18);
  const baby = Life.spawn(g.S, { stage: 'baby', look: {} }, { level: 1, x: 250, reason: 'geburt' });
  assert.deepStrictEqual([baby.id, baby.level, baby.x, baby.voice.pitch, Life.metrics(baby).h], ['c2', 1, 250, 528, 10]);
  assert.deepStrictEqual(seen, [['c1', 'editor'], ['c2', 'geburt']]);
  for (const [spec, at] of [[{ stage: 'riese', look: {} }], [KID, { loc: 'nirgends' }], [{ stage: 'kind', look: {}, id: 'mama' }],
    [{ stage: 'kind', look: {}, home: 'nirgends' }]]) {
    assert.strictEqual(Life.spawn(g.S, spec, at), null, JSON.stringify([spec, at]));
  }
  assert.strictEqual(g.S.chars.length, 5);
  g.run(30).check();
});

test('Grenzen: 9. Figur im Ort → null, 25. Figur insgesamt → null (auch beim Zurückholen)', () => {
  const g = H.game();
  withPlaces(g, ['ort1', 'ort2', 'ort3']);
  const { Life } = g.PS;
  for (let i = 0; i < 5; i++) assert.ok(Life.spawn(g.S, ADULT), 'zuhause ' + i);
  assert.strictEqual(g.S.chars.length, 8);
  assert.strictEqual(Life.spawn(g.S, KID), null, '9. im Ort');
  assert.ok(Life.spawn(g.S, KID, { loc: 'ort1' }), 'anderer Ort geht');
  for (let i = 0; i < 7; i++) assert.ok(Life.spawn(g.S, KID, { loc: 'ort1' }));
  for (let i = 0; i < 8; i++) assert.ok(Life.spawn(g.S, KID, { loc: 'ort2' }));
  assert.strictEqual(g.S.chars.length, 24);
  assert.strictEqual(Life.spawn(g.S, KID, { loc: 'ort3' }), null, '25. Figur');
  assert.ok(Life.remove(g.S, 'kind', 'ausflug'));
  assert.ok(Life.spawn(g.S, KID, { loc: 'ort3' }), 'wieder Platz');
  assert.strictEqual(Life.recall(g.S, 'kind', { loc: 'ort3' }), null, 'recall: 25. Figur');
  assert.strictEqual(Life.away(g.S).length, 1, 'bleibt in der Ablage');
});

test('remove: sofort in die Ablage (Aussehen, Ding, ext, Bedürfnisse), Platz frei; recall durch die Tür', () => {
  const g = H.game({ seed: 4 });
  const { Life, Sim, Loc } = g.PS;
  const papa = Sim.findChar(g.S, 'papa');
  Sim._internal.beginUse(g.S, papa, 'sofa', 0);
  papa.item = 'probe:teddy';
  papa.ext = { probe: { n: 3 } };
  g.S.selectedId = 'papa';
  Life.bump(g.S, papa, 'mama', 50);
  const ev = [];
  g.PS.on('charRemoved', (e) => ev.push(['removed', e.c.id, e.reason]));
  g.PS.on('charAway', (e) => ev.push(['away', e.rec.id, e.reason]));
  g.run(1);
  assert.ok(Life.remove(g.S, 'papa', 'auszug'));
  assert.deepStrictEqual(ev, [['removed', 'papa', 'auszug'], ['away', 'papa', 'auszug']]);
  assert.strictEqual(Sim.findChar(g.S, 'papa'), undefined);
  assert.strictEqual(g.S.selectedId, null);
  assert.deepStrictEqual(plain(Sim.findObj(g.S, 'sofa').occ), [null, null]);
  const a = Life.away(g.S);
  assert.strictEqual(a.length, 1);
  assert.strictEqual(a[0].reason, 'auszug');
  assert.ok(Math.abs(a[0].since - g.S.gameTime) < 1e-9);
  const rec = a[0].rec;
  assert.deepStrictEqual([rec.id, rec.look.beard, rec.item, rec.ext.probe.n], ['papa', 'voll', 'probe:teddy', 3]);   // Bart-Stil (altes true = 'voll')
  assert.ok(rec.needs && !('mode' in rec) && !('route' in rec) && !('use' in rec), 'nur der Datensatz');
  assert.strictEqual(Life.rel(g.S, 'papa', 'mama'), 50, 'Herzen bleiben stehen');
  g.run(5).check();
  const c = Life.recall(g.S, 'papa');
  assert.ok(c && Sim.findChar(g.S, 'papa') === c);
  assert.strictEqual(Life.away(g.S).length, 0);
  // Hand-Ding eines fehlenden Packs wirkt nicht (wie beim Laden, PS.Save.restoreChar), bleibt aber im Datensatz
  assert.deepStrictEqual([c.x, c.level, c.mode, c.look.beard, c.item, c.ext.probe.n], [Loc.get().entry.x, 0, 'walk', 'voll', null, 3]);
  assert.strictEqual(g.PS.Save.charRecord(g.S, c).item, 'probe:teddy');
  g.run(5).check();
  assert.ok(c.x < Loc.get().entry.x, 'herein gelaufen');
  assert.strictEqual(Life.recall(g.S, 'papa'), null, 'nicht doppelt');
  assert.strictEqual(Life.remove(g.S, 'niemand', 'auszug'), false);
  assert.strictEqual(Life.remove(g.S, 'mama', ''), false);
});

test('leave → zur Haustür gehen, winken, Ablage → recall', () => {
  const g = H.game({ seed: 5 });
  const { Life, Sim, Loc } = g.PS;
  const entry = Loc.get().entry;
  const mama = Sim.findChar(g.S, 'mama');
  let atLeave = null, waved = 0;
  g.PS.on('charRemoved', (e) => { atLeave = { x: e.c.x, level: e.c.level }; });
  g.run(0.1);
  assert.ok(Life.leave(g.S, mama, 'ausflug'));
  assert.deepStrictEqual([mama.mode, mama.goal.type], ['walk', 'leave']);
  let t = 0;
  while (Sim.findChar(g.S, 'mama') && t < 60) {
    g.run(0.1);
    t += 0.1;
    if (mama.emote && mama.emote.kind === 'wave' && mama.x === entry.x) waved++;
  }
  assert.ok(!Sim.findChar(g.S, 'mama'), 'nach ' + t + ' s noch da');
  assert.deepStrictEqual(atLeave, { x: entry.x, level: entry.level });
  assert.ok(waved >= 8, 'winkt an der Tür (' + waved + ' Schritte)');
  assert.deepStrictEqual(plain(Life.away(g.S).map((e) => [e.rec.id, e.reason, 'returnAt' in e])), [['mama', 'ausflug', false]]);
  g.check();
  assert.ok(Life.recall(g.S, 'mama'));
  g.run(10).check();
});

test('leave bricht ab, wenn das Kind die Figur aufhebt oder woandershin schickt; in der Hand: false', () => {
  const g = H.game({ seed: 6 });
  const { Life, Sim } = g.PS;
  const papa = Sim.findChar(g.S, 'papa'), kind = Sim.findChar(g.S, 'kind');
  g.run(0.1);
  assert.ok(Life.leave(g.S, papa, 'arbeit'));
  g.run(1);
  Sim.Cmd.goto(g.S, papa, 1, 250);
  assert.ok(Life.leave(g.S, kind, 'kita'));
  g.run(1);
  Sim.Cmd.pickUp(g.S, kind);
  assert.strictEqual(Life.leave(g.S, kind, 'kita'), false, 'in der Hand');
  Sim.Cmd.hold(g.S, kind, 200, 150);
  Sim.Cmd.drop(g.S, kind, 200, 150);
  g.run(30).check();
  assert.ok(Sim.findChar(g.S, 'papa') && Sim.findChar(g.S, 'kind'), 'beide bleiben');
  assert.strictEqual(Life.away(g.S).length, 0);
  assert.ok(!papa._leave && !kind._leave);
  assert.strictEqual(Life.leave(g.S, { id: 'niemand' }, 'heimweg'), false);
});

test('sendAway kehrt zur Zeit zurück (Spieltag + Uhrzeit oder Spielzeit) und sendet charReturned', () => {
  const g = H.game({ seed: 7 });
  const { Life, Sim, Cal } = g.PS;
  g.run(0.1);
  const ret = [];
  g.PS.on('charReturned', (e) => ret.push([e.rec.id, e.reason, g.S.day, Cal.time(g.S).h, Sim.findChar(g.S, e.rec.id) === e.c]));
  const papa = Sim.findChar(g.S, 'papa'), mama = Sim.findChar(g.S, 'mama');
  assert.strictEqual(Life.sendAway(g.S, papa, { reason: 'arbeit' }), false, 'ohne until');
  assert.strictEqual(Life.sendAway(g.S, papa, { reason: 'arbeit', until: { day: 'morgen', h: 9 } }), false);
  assert.ok(Life.sendAway(g.S, papa, { reason: 'arbeit', until: { day: 1, h: 9 } }));
  assert.ok(Life.sendAway(g.S, mama, { reason: 'ausflug', until: g.S.gameTime + 60 }));
  runUntil(g, () => Life.away(g.S).length === 2, 40);
  assert.strictEqual(Life.away(g.S).length, 2);
  assert.ok(Life.away(g.S).every((e) => e.returnAt != null));
  assert.deepStrictEqual(ret, []);
  runUntil(g, () => ret.length, 60);
  assert.deepStrictEqual(ret, [['mama', 'ausflug', 0, ret[0][3], true]]);
  // Tag 1 beginnt um 7 Uhr; Papa kommt um 9 Uhr
  Sim.Cmd.toggleDay(g.S);
  Sim.Cmd.toggleDay(g.S);
  g.run(0.1);
  assert.strictEqual(g.S.day, 1);
  g.run(40);                                   // 7:00 + 40 s ≈ 8:00
  assert.strictEqual(ret.length, 1, 'noch nicht um ' + Cal.time(g.S).h + ' Uhr');
  runUntil(g, () => ret.length === 2, 60);
  assert.deepStrictEqual(ret[1], ['papa', 'arbeit', 1, 9, true]);
  assert.strictEqual(Life.away(g.S).length, 0);
  g.run(10).check();
});

test('Volle Ablage (24) verdrängt nur Gäste; besteht sie nur aus Auszügen, bleibt die Figur', () => {
  const g = H.game({ seed: 8 });
  const { Life, Sim } = g.PS;
  const gast = Life.spawn(g.S, { stage: 'erwachsen', look: {}, home: null });
  assert.ok(Life.remove(g.S, gast.id, 'heimweg'));
  const heim = Life.spawn(g.S, ADULT);                       // wohnt hier, geht aber „heim“: kein Gast
  assert.ok(Life.remove(g.S, heim.id, 'heimweg'));
  for (let i = 0; i < 22; i++) { const c = Life.spawn(g.S, KID); assert.ok(Life.remove(g.S, c.id, 'auszug')); }
  assert.strictEqual(Life.away(g.S).length, 24);
  assert.strictEqual(Life.awayFull(g.S), false, 'ein Gast ist verdrängbar');
  const c = Life.spawn(g.S, KID);
  assert.ok(Life.remove(g.S, c.id, 'auszug'));
  const ids = Life.away(g.S).map((e) => e.rec.id);
  assert.strictEqual(ids.length, 24);
  assert.ok(!ids.includes(gast.id) && ids.includes(heim.id) && ids.includes(c.id), 'nur der Gast fällt weg');
  assert.strictEqual(Life.awayFull(g.S), true);
  assert.strictEqual(Life.remove(g.S, 'mama', 'auszug'), false);
  assert.strictEqual(Life.leave(g.S, Sim.findChar(g.S, 'papa'), 'auszug'), false);
  assert.ok(Sim.findChar(g.S, 'mama') && Sim.findChar(g.S, 'papa'), 'bleiben');
  assert.ok(Life.recall(g.S, heim.id));
  assert.strictEqual(Life.awayFull(g.S), false);
  g.check();
});

test('Ablage füllt sich, während eine Figur zur Tür geht: sie bleibt da (kein Dauer-Türklang)', () => {
  const g = H.game({ seed: 11 });
  const { Life, Sim } = g.PS;
  g.run(0.1);
  for (let i = 0; i < 23; i++) { const c = Life.spawn(g.S, KID); assert.ok(Life.remove(g.S, c.id, 'auszug')); }
  const mama = Sim.findChar(g.S, 'mama');
  assert.ok(Life.leave(g.S, mama, 'auszug'), 'noch ein Platz frei');
  const c = Life.spawn(g.S, KID);
  assert.ok(Life.remove(g.S, c.id, 'auszug'), 'jetzt 24 Auszüge');
  const heard = [];
  g.PS.hooks.sfx = (n) => heard.push(n);
  g.run(30);
  assert.ok(Sim.findChar(g.S, 'mama') && !mama._leave, 'Mama bleibt');
  assert.strictEqual(heard.filter((n) => n === 'door').length, 0);
  g.check();
});

test('Freundschaft: rel/bump/hearts, sinkt nie, höchstens 100, symmetrisch, relChanged', () => {
  const g = H.game();
  const { Life, Sim } = g.PS;
  const mama = Sim.findChar(g.S, 'mama'), kind = Sim.findChar(g.S, 'kind');
  const seen = [];
  g.PS.on('relChanged', (e) => seen.push([idOf(e.a), idOf(e.b), e.f, e.prev]));
  function idOf(x) { return typeof x === 'string' ? x : x.id; }
  assert.strictEqual(Life.rel(g.S, mama, kind), 0);
  assert.strictEqual(Life.bump(g.S, kind, mama, 30), 30);
  assert.deepStrictEqual([Life.rel(g.S, mama, kind), Life.rel(g.S, 'kind', 'mama'), Life.hearts(g.S, mama, kind)], [30, 30, 1]);
  assert.strictEqual(Life.bump(g.S, mama, kind, -20), 30, 'sinkt nie');
  Life.bump(g.S, mama, kind, 0);
  Life.bump(g.S, mama, kind, NaN);
  Life.bump(g.S, mama, mama, 10);
  Life.bump(g.S, mama, 'kind', 95);
  assert.deepStrictEqual([Life.rel(g.S, mama, kind), Life.hearts(g.S, mama, kind)], [100, 5]);
  Life.bump(g.S, mama, kind, 5);
  assert.deepStrictEqual(seen, [['kind', 'mama', 30, 0], ['mama', 'kind', 100, 30]]);
  assert.deepStrictEqual(plain(g.S.rel), { 'kind|mama': { f: 100 } });
  assert.strictEqual(Life.rel(g.S, mama, mama), 0);
});

test('setStage: Phase, Stimme und Maße wechseln; charStageChanged; ungültig oder gleich → false', () => {
  const g = H.game({ seed: 9 });
  const { Life, Sim } = g.PS;
  const kind = Sim.findChar(g.S, 'kind'), mama = Sim.findChar(g.S, 'mama');
  const seen = [];
  g.PS.on('charStageChanged', (e) => seen.push([e.c.id, e.from, e.to]));
  assert.strictEqual(Life.stage(kind), 'kind');
  assert.ok(Life.setStage(g.S, kind, 'teen'));
  assert.deepStrictEqual([kind.stage, 'kind' in kind, kind.voice.pitch, Life.metrics(kind).h], ['teen', false, 209, 22]);
  assert.strictEqual(Life.setStage(g.S, kind, 'teen'), false);
  assert.strictEqual(Life.setStage(g.S, kind, 'riese'), false);
  assert.ok(Life.setStage(g.S, mama, 'senior'));
  assert.strictEqual(mama.voice.pitch, 223);
  assert.deepStrictEqual(seen, [['kind', 'kind', 'teen'], ['mama', 'erwachsen', 'senior']]);
  g.run(20).check();
});

test('Zuhause und Familie: setHome (null = Gast) sendet homeChanged; family nach Zuhause und fam', () => {
  const g = H.game();
  const { Life, Sim } = g.PS;
  const [mama, papa] = ['mama', 'papa'].map((id) => Sim.findChar(g.S, id));
  const ids = (list) => plain(list.map((c) => c.id).sort());
  assert.deepStrictEqual(ids(Life.family(g.S, mama)), ['kind', 'papa']);
  const gast = Life.spawn(g.S, { stage: 'erwachsen', look: {}, home: null });
  assert.deepStrictEqual([gast.home, Life.atHome(g.S, gast), Life.atHome(g.S, mama)], [null, false, true]);
  assert.deepStrictEqual(ids(Life.family(g.S, mama)), ['kind', 'papa']);
  assert.deepStrictEqual(ids(Life.family(g.S, gast)), []);
  const seen = [];
  g.PS.on('homeChanged', (e) => seen.push([e.c.id, e.from, e.to]));
  assert.ok(Life.setHome(g.S, gast, 'zuhause'));
  assert.strictEqual(Life.setHome(g.S, gast, 'zuhause'), false);
  assert.strictEqual(Life.setHome(g.S, gast, 'nirgends'), false);
  assert.deepStrictEqual(ids(Life.family(g.S, mama)), [gast.id, 'kind', 'papa'].sort());
  assert.ok(Life.setHome(g.S, papa, null));
  assert.deepStrictEqual(ids(Life.family(g.S, mama)), [gast.id, 'kind'].sort());
  mama.fam = { partner: 'papa', parents: [] };
  assert.deepStrictEqual(ids(Life.family(g.S, mama)), [gast.id, 'kind', 'papa'].sort());
  assert.deepStrictEqual(ids(Life.family(g.S, papa)), ['mama'], 'über fam, auch als Gast');
  assert.deepStrictEqual(seen, [[gast.id, null, 'zuhause'], ['papa', 'zuhause', null]]);
});

test('Tragen: Kind auf Papas Arm folgt ihm; detach → fällt auf den Boden; Halter weg → fällt herunter', () => {
  const g = H.game({ seed: 10 });
  const { Sim, Life, W } = g.PS;
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => Sim.findChar(g.S, id));
  g.run(0.1);
  assert.ok(Sim.attach(g.S, kind, papa));
  assert.deepStrictEqual([kind.mode, kind.carrier.id, kind.carrier.kind, kind.level], ['carried', 'papa', 'char', papa.level]);
  assert.deepStrictEqual([kind.x, kind.y], [papa.x + 6 * (papa.dir >= 0 ? 1 : -1), papa.y - 6]);   // dx 6, dy −h/4
  assert.strictEqual(Sim.attach(g.S, mama, papa), false, 'Papa trägt schon');
  assert.strictEqual(Sim.attach(g.S, papa, kind), false, 'wer getragen wird, trägt nicht');
  assert.strictEqual(Sim.attach(g.S, mama, kind), false);
  assert.strictEqual(Sim.attach(g.S, kind, kind), false);
  Sim.Cmd.goto(g.S, papa, 0, 60);
  g.run(3);
  assert.strictEqual(kind.mode, 'carried');
  assert.ok(Math.abs(kind.x - papa.x) === 6 && kind.level === 0 && kind.y === papa.y - 6, kind.x + ' ' + papa.x);
  g.check();
  assert.ok(Sim.detach(g.S, kind));
  assert.strictEqual(Sim.detach(g.S, kind), false);
  assert.strictEqual(kind.mode, 'fall');
  g.run(1);
  assert.deepStrictEqual([kind.mode === 'fall', kind.y, 'carrier' in kind], [false, W.FLOOR_Y[kind.level], false]);
  // Halter geht in die Ablage: das Kind fällt herunter
  assert.ok(Sim.attach(g.S, kind, mama));
  assert.ok(Life.remove(g.S, 'mama', 'ausflug'));
  assert.deepStrictEqual([kind.mode, 'carrier' in kind], ['fall', false]);
  g.run(1).check();
  // Kind hebt die getragene Figur ab: Tragen endet
  assert.ok(Sim.attach(g.S, kind, papa));
  Sim.Cmd.pickUp(g.S, kind);
  g.run(0.1);
  assert.ok(!('carrier' in kind));
  Sim.Cmd.hold(g.S, kind, 300, 150);
  Sim.Cmd.drop(g.S, kind, 300, 150);
  g.run(2).check();
});

test('Tragen an Objekten mit seats: Plätze der Reihe nach, voll → false, Insassen fahren mit', () => {
  const PS = H.load({ activate: false });
  const draw = () => {};
  PS.Packs.register({ id: 'probe', version: 1, coreApi: 1,
    types: { 'probe:bank': { w: 30, h: 10, draw, movable: true, seats: [{ dx: 8, dy: -6 }, { dx: 22, dy: -6 }] } } });
  PS.Packs.activate({ strict: true });
  PS.U.seed(3);
  const S = PS.Sim.newState();
  const { Sim, W } = PS;
  S.objects.push({ id: 'bank', type: 'probe:bank', level: 0, x: 420, state: { on: false, t: 0, open: 0, wiggle: 0, v: 0 }, ext: {} });
  const bank = Sim.findObj(S, 'bank');
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => Sim.findChar(S, id));
  assert.ok(Sim.attach(S, mama, bank));
  assert.ok(Sim.attach(S, kind, bank));
  assert.deepStrictEqual([mama.carrier.seat, kind.carrier.seat], [0, 1]);
  assert.deepStrictEqual([mama.x, mama.y, kind.x, kind.y, kind.level], [428, W.FLOOR_Y[0] - 6, 442, W.FLOOR_Y[0] - 6, 0]);
  assert.strictEqual(Sim.attach(S, papa, bank), false, 'voll');
  // Bank wegtragen: die Insassen fahren mit
  Sim.Cmd.pickObj(S, bank);
  Sim.Cmd.holdObj(S, bank, 300, 150);
  Sim.update(S, 0.1);
  assert.deepStrictEqual([mama.x, mama.y], [bank.x + 8, bank.heldY - 6]);
  Sim.Cmd.dropObj(S, bank, 300, 185);
  for (let i = 0; i < 20; i++) Sim.update(S, 0.1);
  assert.deepStrictEqual([kind.x, kind.y], [bank.x + 22, W.FLOOR_Y[bank.level] - 6]);
  assert.ok(Sim.detach(S, mama));
  assert.strictEqual(Sim.attach(S, papa, bank, { seat: 1 }), false, 'Platz 1 besetzt');
  assert.ok(Sim.attach(S, papa, bank));
  assert.strictEqual(papa.carrier.seat, 0);
  for (let i = 0; i < 20; i++) Sim.update(S, 0.1);
  assert.deepStrictEqual(plain(PS.Debug.check(S).filter((m) => !m.startsWith('hängt'))), []);
  // Objekt ohne seats trägt niemanden
  assert.strictEqual(Sim.attach(S, mama, Sim.findObj(S, 'sofa')), false);
});

test('Gast geht, während das Kind ihn am Finger hält: Loslassen auf ein Möbel lässt keine Leiche in occ (Dauertest)', () => {
  const g = H.game({ seed: 21 });
  const { Life, Sim } = g.PS;
  g.run(0.1);
  const gast = Life.spawn(g.S, KID, { reason: 'besuch' });
  assert.ok(gast);
  const bett = Sim.findObj(g.S, 'kinderbett');
  Sim.Cmd.pickUp(g.S, gast);
  Life.remove(g.S, gast, 'heimweg');                 // z. B. freunde: Abschied, während es getragen wird
  assert.strictEqual(g.S.chars.indexOf(gast), -1);
  const r = g.PS.Loc.of(bett).objRect(bett);
  Sim.Cmd.hold(g.S, gast, r.x + r.w / 2, r.y + 2);
  Sim.Cmd.drop(g.S, gast, r.x + r.w / 2, r.y + 2);   // Finger los über dem Bett
  assert.ok(!(bett.occ || []).includes(gast.id), 'occ: ' + JSON.stringify(bett.occ));
  g.run(5).check();
});
