// Hand-Dinge und Zusammenbringen (Spur A, Teilschritt A4; 02 §4.20, KW1/KW2, 03 §2.1, §5.1/§5.2).
// Abnahme A4 (02 §5.2): Ding auf Figur → c.item; Geschenk geht weiter; Baby auf Erwachsenen → getragen;
// unübernommenes charDropped → Umarmung und Herzen, übernommenes → keine.
// Dazu: give/take/putDown/useItem, kern:handding, Tier auf Figur und Figur auf Tier, receive, Portal und Hotspot
// (Feature-Abfrage Spur D), Tiere über PS.Pets (Spur E), Tragen zeichnen, sanftes Fallen, PS.World.add/removeObject.
// Offline:  npm test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const plain = (x) => JSON.parse(JSON.stringify(x));
const quiet = { log() {}, warn() {}, error: console.error };

// Probe-Pack: zwei Dinge (Teddy ohne use, Kuchen mit use und consume), ein Ding ohne objType (Ball), eins nur
// für Erwachsene (Kaffee); eine Kiste mit receive
const ICON = { rows: ['..y..y.', '.yyyyyy', 'yyyyyyy', '.yyyyy.', '..yyy..', '...y...', '.......'], pal: { y: '#f7d354' } };
const ITEM_DRAWS = [];
function probeDef(extra) {
  const drawn = (tag) => (x, y, dir) => { ITEM_DRAWS.push([tag, x, y, dir]); };
  return Object.assign({
    types: {
      'probe:teddy': { w: 8, h: 8, movable: true, tags: ['ding', 'spielzeug'], item: 'probe:teddy',
        draw(x, y, w, h) { PS_R(x, y, w, h); } },
      'probe:kuchenteller': { w: 10, h: 5, movable: true, tags: ['ding'], item: 'probe:kuchen', persist: ['on', 'v', 'itemData'],
        draw(x, y, w, h) { PS_R(x, y, w, h); } },
      'probe:kiste': { w: 16, h: 12, movable: true, draw(x, y, w, h) { PS_R(x, y, w, h); },
        receive(S, o, c) { o.state.v = 1; c.emote = { kind: 'happy', t: 0, dur: 1 }; return true; } },
    },
    items: {
      'probe:teddy': { draw: drawn('teddy'), objType: 'probe:teddy' },
      'probe:kuchen': { draw: drawn('kuchen'), objType: 'probe:kuchenteller', skill: 'kochen',
        use: { ads: { hunger: 20 }, dur: 3, consume: true } },
      'probe:ball': { draw: drawn('ball') },
      'probe:kaffee': { draw: drawn('kaffee'), stages: ['teen', 'erwachsen', 'senior'], use: { ads: { energy: 5 }, dur: 2 } },
    },
    icons: { 'probe:stern': ICON },
  }, extra || {});
}
// Zeichnen der Probe-Typen über den Kontext des Spiels (wird je Spiel gesetzt)
let PS_R = () => {};

function spiel(extra, opts) {
  opts = opts || {};
  const PS = H.load({ activate: false, console: opts.console });
  PS.Packs.register(Object.assign({ id: 'probe', version: 1, coreApi: 1 }, probeDef(extra)));
  PS.Packs.activate({ strict: opts.strict !== false });
  PS.U.seed(opts.seed || 1);
  const S = PS.Sim.newState();
  PS.state = S;
  PS_R = (x, y, w, h) => PS.Art.R(x, y, w, h, '#888888');
  const w = PS.Debug.watch();
  w.update(S);
  const ev = {};
  const listen = (name) => PS.on(name, (e) => { (ev[name] || (ev[name] = [])).push(e); });
  ['itemGiven', 'itemTaken', 'itemUsed', 'charDropped', 'petDropped', 'objectAdded', 'objectRemoved', 'petPetted',
    'actionChosen', 'charPickedUp', 'charSelected', 'practice'].forEach(listen);
  const bumps = [];
  PS.Life.bump = (S2, a, b, d) => { bumps.push([a.id, b.id, d]); };
  const sounds = [];
  PS.hooks.sfx = (name) => { sounds.push(name); };
  // Alle warten erst einmal (wie nach einem Befehl des Kindes): keine eigenen Pläne in den ersten 8 s
  for (const c of S.chars) c.cmdT = 0;
  const g = {
    PS, S, ev, bumps, sounds,
    c: (id) => PS.Sim.findChar(S, id),
    o: (id) => PS.Sim.findObj(S, id),
    run(sec) { for (let i = 0, n = Math.round(sec / 0.1); i < n; i++) { PS.Sim.update(S, 0.1); w.update(S); } return g; },
    check() { const v = PS.Debug.check(S, w); assert.strictEqual(v.length, 0, 'Invarianten: ' + v.join('; ')); return g; },
    // Kinder-Geste: Figur/Tier aufheben, zu (x, y) tragen, loslassen
    drag(e, x, y) { PS.Sim.Cmd.pickUp(S, e); PS.Sim.Cmd.hold(S, e, x, y); PS.Sim.Cmd.drop(S, e, x, y); return g; },
    dragObj(o, x, y) { PS.Sim.Cmd.pickObj(S, o); PS.Sim.Cmd.holdObj(S, o, x, y); PS.Sim.Cmd.dropObj(S, o, x, y); return g; },
    hearts: () => S.particles.filter((p) => p.kind === 'heart').length,
    pose: (c) => PS.Sim.poseName(c),
  };
  return g;
}
// Punkt auf der Brust einer Figur (wo das Kind hinzielt)
const on = (c) => [c.x, c.y - 12];

// ---------------------------------------------------------------------------
// Abnahme A4
test('Abnahme A4: Ding auf Figur → c.item (Objekt verschwindet funkelnd, itemGiven); mit use benutzt sie es sofort', () => {
  const g = spiel();
  const { PS, S } = g, mama = g.c('mama');
  const teddy = PS.World.addObject(S, { type: 'probe:teddy', level: 0, x: 150 });
  assert.ok(teddy && g.o(teddy.id) === teddy);
  const n0 = S.objects.length, p0 = S.particles.length;
  g.dragObj(teddy, ...on(mama));
  assert.strictEqual(mama.item, 'probe:teddy');
  assert.strictEqual(mama.itemData, null);
  assert.strictEqual(S.objects.length, n0 - 1, 'das Objekt ist weg');
  assert.ok(!g.o(teddy.id));
  assert.ok(S.particles.length > p0 && S.particles.some((p) => p.kind === 'sparkle'), 'es funkelt');
  assert.deepStrictEqual(g.ev.itemGiven.map((e) => [e.to.id, e.item, e.by]), [['mama', 'probe:teddy', null]]);
  assert.deepStrictEqual(g.ev.objectRemoved.map((e) => [e.o.id, e.reason]), [[teddy.id, 'gegeben']]);
  assert.notStrictEqual(mama.mode, 'busy', 'Teddy hat kein use');

  // Kuchen (Ding mit use, consume): sofort essen, Hunger steigt, danach ist er weg (itemUsed, Übung)
  mama.needs.hunger = 30;
  const teller = PS.World.addObject(S, { type: 'probe:kuchenteller', level: 0, x: 60, state: { itemData: { q: 2 } } });
  g.dragObj(teller, ...on(mama));
  assert.ok(g.o('probe:teddy~1'), 'der Teddy wurde vor ihr abgestellt (objType)');
  assert.strictEqual(mama.item, 'probe:kuchen');
  assert.deepStrictEqual(plain(mama.itemData), { q: 2 }, 'Daten des Dings gehen mit');
  assert.strictEqual(mama.mode, 'busy');
  assert.strictEqual(mama.busy.action, 'kern:handding');
  assert.strictEqual(g.pose(mama), 'item');
  g.run(1.5);
  assert.ok(mama.needs.hunger > 50, 'Hunger füllt sich während des Benutzens: ' + mama.needs.hunger);
  assert.strictEqual(mama.item, 'probe:kuchen', 'noch in der Hand');
  g.run(2);
  assert.strictEqual(mama.item, null, 'aufgegessen');
  assert.strictEqual(mama.itemData, null);
  const used = g.ev.itemUsed.map((e) => [e.c.id, e.item, e.consumed, Math.round(e.t)]);
  assert.deepStrictEqual(used, [['mama', 'probe:kuchen', true, 3]]);
  assert.deepStrictEqual(g.ev.practice.map((e) => [e.c.id, e.skill, Math.round(e.seconds)]), [['mama', 'kochen', 3]]);
  g.check();
});

test('Abnahme A4: Geschenk geht weiter (itemGiven mit by, Freundschaft +3, danach Umarmung ohne weiteres Plus)', () => {
  const g = spiel();
  const { PS, S } = g, mama = g.c('mama'), papa = g.c('papa');
  assert.ok(PS.Sim.give(S, mama, 'probe:teddy', { data: { farbe: 2 } }));
  g.drag(mama, ...on(papa));
  assert.strictEqual(papa.item, 'probe:teddy');
  assert.deepStrictEqual(plain(papa.itemData), { farbe: 2 });
  assert.strictEqual(mama.item, null);
  const given = g.ev.itemGiven.map((e) => [e.to.id, e.item, e.by && e.by.id]);
  assert.deepStrictEqual(given, [['mama', 'probe:teddy', null], ['papa', 'probe:teddy', 'mama']]);
  assert.deepStrictEqual(g.ev.itemTaken.map((e) => [e.from.id, e.item]), [['mama', 'probe:teddy']]);
  assert.strictEqual(g.ev.charDropped, undefined, 'ein Geschenk ist nicht übernehmbar');
  assert.deepStrictEqual(g.bumps, [['mama', 'papa', 3]]);
  assert.strictEqual(mama.mode, 'fall');
  assert.ok(Math.abs(mama.x - papa.x) <= 10, 'landet neben papa');
  g.run(0.6);
  assert.strictEqual(g.pose(mama), 'hug');
  assert.strictEqual(g.pose(papa), 'hug');
  assert.deepStrictEqual(g.bumps, [['mama', 'papa', 3]], 'die Umarmung danach zählt nicht noch einmal');
  g.run(2.5).check();
  assert.notStrictEqual(g.pose(mama), 'hug');
});

test('Abnahme A4: Baby auf eine Figur, die tragen kann → getragen (PS.Sim.attach, nicht übernehmbar)', () => {
  const g = spiel();
  const { PS, S } = g, mama = g.c('mama'), kind = g.c('kind');
  kind.stage = 'baby';
  // PS.Sim.attach gehört Spur E; vor dem Merge ist es ein Stub (false). Dann springt hier ein Behelf in der Form
  // von Spur E ein (e.carrier = { id, kind, dx, dy, seat }, Modus carried), damit der Weg geprüft werden kann.
  const calls = [], real = PS.Sim.attach;
  PS.Sim.attach = function (S2, who, to, opts) {
    calls.push([who.id, to.id]);
    if (real.call(this, S2, who, to, opts)) return true;
    who.carrier = { id: to.id, kind: 'char', dx: 4, dy: -8, seat: null };
    who.mode = 'carried';
    who.x = to.x + 4; who.y = to.y - 8; who.level = to.level;
    return true;
  };
  g.drag(kind, ...on(mama));
  assert.deepStrictEqual(calls, [['kind', 'mama']]);
  assert.strictEqual(kind.mode, 'carried');
  assert.strictEqual(g.ev.charDropped, undefined, 'Tragen ist nicht übernehmbar');
  assert.ok(g.hearts() > 0);
  assert.deepStrictEqual(g.bumps, []);

  // Zeichnen: das Getragene direkt nach dem Halter, auch wenn es in S.chars vorher steht; Arme vor dem Bauch
  S.chars.splice(S.chars.indexOf(kind), 1);
  S.chars.unshift(kind);
  const order = [], arms = {};
  const draw = PS.Art.drawChar;
  PS.Art.drawChar = (S2, c) => { order.push(c.id); return draw(S2, c); };
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, H.VIEW);
  PS.Art.drawActors(S, H.VIEW, PS.Z.ACTORS);
  PS.Art.drawChar = draw;
  assert.deepStrictEqual(order, ['mama', 'kind', 'papa']);
  assert.strictEqual(cc.counts.nan, 0);
  // Arme vor dem Bauch: beide Hände vorn in der Mitte (F über einen charLayer gelesen)
  const g2 = spiel({ charLayers: [{ id: 'probe:arme', z: 'ueber', draw(S2, c, F) { arms[c.id] = [F.armL, F.armR, F.handL.x, F.handR.x, F.bx]; } }] });
  const m2 = g2.c('mama'), k2 = g2.c('kind');
  k2.stage = 'baby'; k2.mode = 'carried'; k2.carrier = { id: 'mama', kind: 'char', dx: 4, dy: -8, seat: null };
  g2.PS.Art.begin(g2.PS.Debug.countingContext(), H.VIEW);
  g2.PS.Art.drawChar(g2.S, m2);
  g2.PS.Art.drawChar(g2.S, g2.c('papa'));
  const bx = arms.mama[4];
  assert.deepStrictEqual(arms.mama, [2, 2, bx + 2, bx + 4, bx], 'Halterin: beide Arme vor dem Bauch');
  assert.deepStrictEqual(arms.papa.slice(0, 2), [0, 0], 'wer nichts trägt, wie bisher');
});

test('Abnahme A4: Kleinkind auf ein Kind und Kind auf Erwachsene → kein Tragen, sondern charDropped', () => {
  const g = spiel();
  const { PS } = g, papa = g.c('papa'), kind = g.c('kind');
  const calls = [];
  PS.Sim.attach = (S2, who, to) => { calls.push([who.id, to.id]); return false; };
  g.drag(kind, ...on(papa));
  assert.deepStrictEqual(calls, [], 'ein Kind wird nicht getragen');
  assert.strictEqual(g.ev.charDropped.length, 1);
  const g2 = spiel(), k2 = g2.c('kind'), p2 = g2.c('papa');
  k2.stage = 'kleinkind';
  p2.stage = 'kind';
  g2.PS.Sim.attach = (S2, who, to) => { calls.push([who.id, to.id]); return false; };
  g2.drag(k2, ...on(p2));
  assert.deepStrictEqual(calls, [], 'ein Kind trägt nicht');
  assert.strictEqual(g2.ev.charDropped[0].onChar, p2);
});

test('Abnahme A4: unübernommenes charDropped → Umarmung und Herzen; übernommenes → keine', () => {
  // unübernommen
  const g = spiel();
  const mama = g.c('mama'), kind = g.c('kind');
  const fun0 = mama.needs.fun;
  g.drag(kind, ...on(mama));
  assert.strictEqual(g.ev.charDropped.length, 1);
  const e = g.ev.charDropped[0];
  assert.strictEqual(e.c, kind);
  assert.strictEqual(e.onChar, mama);
  assert.strictEqual(e.handled, false);
  assert.strictEqual(kind.mode, 'fall', 'fällt neben mama');
  assert.strictEqual(kind.level, mama.level);
  assert.ok(Math.abs(kind.x - mama.x) >= 7 && Math.abs(kind.x - mama.x) <= 10);
  assert.strictEqual(mama.emote && mama.emote.kind, 'wave', 'mama winkt und wartet');
  g.run(0.8);
  assert.strictEqual(g.pose(kind), 'hug');
  assert.strictEqual(g.pose(mama), 'hug');
  assert.strictEqual(kind.busy.action, 'kern:umarmen');
  assert.strictEqual(Math.sign(mama.x - kind.x), kind.dir, 'sie schauen sich an');
  assert.strictEqual(Math.sign(kind.x - mama.x), mama.dir);
  assert.ok(g.hearts() >= 3, 'Herzen');
  assert.deepStrictEqual(g.bumps, [['kind', 'mama', 2]]);
  assert.ok(mama.needs.fun > fun0, 'Umarmen macht Spaß');
  assert.ok(g.ev.actionChosen.some((x) => x.c === kind && x.action === 'kern:umarmen'));
  g.run(2.5).check();
  assert.strictEqual(kind.mode, 'idle');
  assert.strictEqual(mama.mode, 'idle');

  // übernommen (z. B. das Miteinander-Rad): keine Umarmung, keine Herzen, kein Plus; landet trotzdem daneben
  const h = spiel({ on: { charDropped(ev) { if (!ev.handled) ev.handled = true; } } });
  const m2 = h.c('mama'), k2 = h.c('kind');
  h.drag(k2, ...on(m2));
  assert.strictEqual(h.ev.charDropped[0].handled, true);
  assert.strictEqual(k2.mode, 'fall');
  assert.ok(Math.abs(k2.x - m2.x) <= 10, 'landet neben mama (das Rad startet danach)');
  h.run(3);
  assert.notStrictEqual(h.pose(k2), 'hug');
  assert.notStrictEqual(h.pose(m2), 'hug');
  assert.strictEqual(h.hearts(), 0);
  assert.deepStrictEqual(h.bumps, []);
  h.check();

  // übernommen und selbst beschäftigt: der Kern tut gar nichts mehr
  const b = spiel({ on: { charDropped(ev) { ev.handled = true; ev.c.mode = 'idle'; ev.c.y = 190; } } });
  const k3 = b.c('kind');
  b.drag(k3, ...on(b.c('papa')));
  assert.strictEqual(k3.mode, 'idle');
  assert.strictEqual(k3.dropAct, undefined);
});

test('kern:umarmen autonom (selten): wer nichts braucht, tröstet eine traurige Figur, die steht; geht erst hin', () => {
  const g = spiel();
  const { PS, S } = g, mama = g.c('mama'), papa = g.c('papa');
  const plan = () => PS.Sim.Autonomy.rank(S, mama).find((p) => p.id === 'kern:umarmen');
  for (const n of PS.NEEDS) { mama.needs[n] = 95; papa.needs[n] = 90; }
  papa.cmdT = 20;
  g.run(0.1);
  assert.strictEqual(plan(), undefined, 'niemand ist traurig');
  for (const n of PS.NEEDS) papa.needs[n] = 30;          // Mittel unter 40: traurig, aber kein Notfall
  g.run(0.1);
  assert.strictEqual(PS.Sim.mood(papa), 'sad');
  const p = plan();
  assert.ok(p && p.target === 'papa' && p.band === 'wunsch', 'Plan: ' + JSON.stringify(p && plain(p)));
  papa.mode = 'idle';
  assert.ok(PS.Sim.Autonomy.runAction(S, mama, 'kern:umarmen', 'papa', {}));
  assert.strictEqual(mama.mode, 'walk', 'papa steht weit weg: erst hingehen');
  papa.cmdT = 0;                                          // papa wartet (keine eigenen Pläne)
  for (let i = 0; i < 100 && g.pose(mama) !== 'hug'; i++) g.run(0.1);
  assert.strictEqual(g.pose(mama), 'hug');
  assert.strictEqual(g.pose(papa), 'hug');
  assert.deepStrictEqual(g.bumps, [['mama', 'papa', 2]]);
  assert.ok(mama.goal === null && mama._cd['kern:umarmen'] > S.time, 'Abklingzeit');
  g.run(3).check();
});

// ---------------------------------------------------------------------------
// Hand-Dinge: give, take, putDown, useItem
test('give/take/putDown: Hand voll → altes Ding über objType abstellen, sonst freundlich ablehnen; Lebensphase', () => {
  const g = spiel();
  const { PS, S } = g, papa = g.c('papa'), kind = g.c('kind');
  assert.strictEqual(PS.Sim.give(S, papa, 'probe:gibtsnicht'), false);
  assert.strictEqual(PS.Sim.take(S, papa), null, 'leere Hand');
  assert.strictEqual(PS.Sim.putDown(S, papa), false);
  assert.strictEqual(PS.Sim.useItem(S, papa), false);
  assert.strictEqual(papa.item, undefined, 'nichts angelegt');

  assert.ok(PS.Sim.give(S, papa, 'probe:ball'));
  const p0 = S.particles.length;
  assert.strictEqual(PS.Sim.give(S, papa, 'probe:teddy'), false, 'Ball hat kein objType: ablehnen');
  assert.strictEqual(papa.item, 'probe:ball', 'nichts geht verloren');
  assert.ok(S.particles.length > p0, 'es funkelt freundlich');
  assert.deepStrictEqual(plain(PS.Sim.take(S, papa)), { id: 'probe:ball', data: null });
  assert.strictEqual(papa.item, null);

  assert.ok(PS.Sim.give(S, papa, 'probe:kuchen', { data: { q: 3 } }));
  const n0 = S.objects.length;
  assert.ok(PS.Sim.give(S, papa, 'probe:teddy'), 'Kuchen hat objType: wird abgestellt');
  assert.strictEqual(S.objects.length, n0 + 1);
  const o = S.objects[S.objects.length - 1];
  assert.strictEqual(o.type, 'probe:kuchenteller');
  assert.deepStrictEqual(plain(o.state.itemData), { q: 3 });
  assert.strictEqual(o.level, papa.level);
  assert.ok(Math.abs(o.x + 5 - papa.x) <= 14, 'vor papa: ' + o.x);
  assert.deepStrictEqual(g.ev.objectAdded.map((e) => [e.o.id, e.reason]), [[o.id, 'abgestellt']]);
  assert.strictEqual(papa.item, 'probe:teddy');

  // Lebensphase: Kaffee nur für Große; papa stellt dafür den Teddy ab
  assert.strictEqual(PS.Sim.give(S, kind, 'probe:kaffee'), false);
  assert.strictEqual(kind.item, undefined);
  assert.ok(PS.Sim.give(S, papa, 'probe:kaffee'));
  assert.strictEqual(papa.item, 'probe:kaffee');
  assert.strictEqual(S.objects[S.objects.length - 1].type, 'probe:teddy');
  g.check();
});

test('useItem und kern:handding: Hand-Ding benutzen, wenn es ein niedriges Bedürfnis füllt; unterbrochen kein itemUsed', () => {
  const g = spiel();
  const { PS, S } = g, papa = g.c('papa');
  PS.Sim.give(S, papa, 'probe:kuchen');
  const plan = () => g.PS.Sim.Autonomy.rank(S, papa).find((p) => p.id === 'kern:handding');
  papa.needs.hunger = 80;
  assert.strictEqual(plan(), undefined, 'satt: kein Plan');
  papa.needs.hunger = 30;
  assert.strictEqual(plan().band, 'routine');
  papa.needs.hunger = 15;
  assert.strictEqual(plan().band, 'notfall');
  assert.strictEqual(PS.Sim.Autonomy.rank(S, papa)[0].id, 'kern:handding', 'Ding in der Hand geht vor dem Weg zum Kühlschrank');
  papa.cmdT = 99;
  papa.idleT = 99;
  g.run(0.2);
  assert.strictEqual(papa.busy && papa.busy.action, 'kern:handding');
  // hochgehoben: unterbrochen, kein itemUsed, Ding bleibt, Übung zählt
  g.run(1);
  PS.Sim.Cmd.pickUp(S, papa);
  assert.strictEqual(papa.item, 'probe:kuchen');
  assert.strictEqual(g.ev.itemUsed, undefined);
  assert.ok(g.ev.practice.some((e) => e.skill === 'kochen' && e.seconds > 0.5));
  PS.Sim.Cmd.drop(S, papa, papa.x, 150);
  g.run(1);
  // Ding weggenommen während des Benutzens: endet sofort
  papa.needs.hunger = 15;
  assert.ok(PS.Sim.useItem(S, papa));
  g.run(0.5);
  PS.Sim.take(S, papa);
  g.run(0.2);
  assert.notStrictEqual(papa.mode, 'busy');
  assert.strictEqual(g.ev.itemUsed, undefined);
  // Lebensphase: das Kind darf keinen Kaffee benutzen
  const kind = g.c('kind');
  kind.item = 'probe:kaffee';
  assert.strictEqual(PS.Sim.useItem(S, kind), false);
  g.check();
});

test('Hand-Ding wird an F.handR gezeichnet, auch in der Pose item; Grundposen hug und item zeichnen sauber', () => {
  let F0 = null;
  const g = spiel({ charLayers: [{ id: 'probe:f', z: 'ueber', draw(S2, c, F) { F0 = [F.armL, F.armR, F.handR.x, F.handR.y, F.bx, F.bw, F.bodyTop]; } }] });
  const { PS, S } = g, mama = g.c('mama');
  PS.Sim.give(S, mama, 'probe:teddy');
  const draw = (pose, dir, anim) => {
    mama.mode = 'busy';
    mama.busy = { action: null, pose, dur: 2, t: 0, fxT: 1, data: null };
    mama.dir = dir;
    mama.anim = anim;
    ITEM_DRAWS.length = 0;
    const cc = PS.Debug.countingContext();
    const r0 = PS.U.rngCalls();
    PS.Art.begin(cc, H.VIEW);
    PS.Art.drawChar(S, mama);
    assert.strictEqual(cc.counts.nan, 0);
    assert.strictEqual(PS.U.rngCalls(), r0, 'kein Zufall beim Zeichnen');
    assert.ok(cc.counts.fillRect <= PS.LIMITS.rectsPerChar, pose + ': ' + cc.counts.fillRect);
    assert.deepStrictEqual(ITEM_DRAWS, [['teddy', F0[2], F0[3], dir]], 'Hand-Ding an F.handR');
    return F0;
  };
  // item: rechter Arm im Takt hoch und runter, das Ding folgt der Hand
  let F = draw('item', 1, 0);
  assert.deepStrictEqual(F.slice(0, 4), [0, 0, F[4] + F[5], F[6] + 7]);
  F = draw('item', 1, 0.5);
  assert.deepStrictEqual(F.slice(0, 4), [0, 1, F[4] + F[5] + 2, F[6] - 6]);
  // hug: der Arm zur anderen Figur liegt waagrecht zur Seite (rechts beim Blick nach rechts)
  F = draw('hug', 1, 0);
  assert.deepStrictEqual(F.slice(0, 4), [0, 3, F[4] + F[5] + 4, F[6] + 1]);
  F = draw('hug', -1, 0);
  assert.deepStrictEqual(F.slice(0, 2), [3, 0]);
});

test('Vorlage Vertragstest 6, Hand-Dinge: jedes Ding zeichnet in beide Richtungen ≤ 12 Rechtecke, ohne NaN und Zufall', () => {
  const g = spiel();
  const { PS } = g;
  const names = Object.keys(PS.R.items);
  assert.ok(names.length >= 4);
  for (const n of names) {
    for (const dir of [-1, 1]) {
      const cc = PS.Debug.countingContext();
      const r0 = PS.U.rngCalls();
      PS.Art.begin(cc, H.VIEW);
      PS.R.items[n].draw(100, 150, dir);
      assert.ok(cc.counts.fillRect <= 12, n + ': ' + cc.counts.fillRect);
      assert.strictEqual(cc.counts.nan, 0, n);
      assert.strictEqual(PS.U.rngCalls(), r0, n);
    }
  }
});

test('Cmd.drop/dropObj mit { plain: true }: nur landen, ohne Zusammenbringen (Ablageziel-Knöpfe, Spur C)', () => {
  const g = spiel();
  const { PS, S } = g, mama = g.c('mama'), kind = g.c('kind');
  PS.Sim.Cmd.pickUp(S, kind);
  PS.Sim.Cmd.hold(S, kind, ...on(mama));
  PS.Sim.Cmd.drop(S, kind, ...on(mama), { plain: true });
  assert.strictEqual(g.ev.charDropped, undefined);
  assert.strictEqual(kind.mode, 'fall');
  assert.ok(!kind.dropAct);
  const teddy = PS.World.addObject(S, { type: 'probe:teddy', level: 0, x: 150 });
  PS.Sim.Cmd.pickObj(S, teddy);
  PS.Sim.Cmd.holdObj(S, teddy, ...on(mama));
  PS.Sim.Cmd.dropObj(S, teddy, ...on(mama), { plain: true });
  assert.strictEqual(mama.item, undefined);
  assert.ok(g.o(teddy.id) && !teddy.held, 'das Ding liegt auf dem Boden');
  g.run(2).check();
});

// ---------------------------------------------------------------------------
// Zusammenbringen mit Tieren
test('Figur auf Tier: charDropped mit onPet; unübernommen streichelt sie das Tier (petPetted)', () => {
  const g = spiel();
  const { PS, S } = g, kind = g.c('kind'), cat = PS.Pets.list(S)[0];
  g.drag(kind, cat.x, cat.y - 4);
  assert.strictEqual(g.ev.charDropped[0].onPet, cat);
  assert.strictEqual(g.ev.charDropped[0].onChar, undefined);
  assert.ok(Math.abs(kind.x - cat.x) <= 11 && kind.level === cat.level);
  g.run(3);
  assert.deepStrictEqual(g.ev.petPetted.map((e) => [e.c.id, e.pet.id]), [['kind', cat.id]]);
  g.check();
});

test('Tier auf Figur: petDropped mit onChar; unübernommen setzt es sich daneben und wird gestreichelt', () => {
  const g = spiel();
  const { PS, S } = g, mama = g.c('mama'), cat = PS.Pets.list(S)[0];
  g.drag(cat, ...on(mama));
  assert.strictEqual(g.ev.petDropped.length, 1);
  assert.strictEqual(g.ev.petDropped[0].onChar, mama);
  assert.strictEqual(cat.mode, 'fall');
  assert.ok(Math.abs(cat.x - mama.x) <= 11 && cat.level === mama.level, 'landet neben mama');
  assert.strictEqual(mama.busy && mama.busy.action, 'kern:streicheln', 'mama wartet, bis die Katze unten ist');
  g.run(2);
  assert.deepStrictEqual(g.ev.petPetted.map((e) => e.c.id), ['mama']);
  g.check();

  // übernommen und Tier beschäftigt: nichts weiter; übernommen, aber noch in der Hand: landet normal
  const h = spiel({ on: { petDropped(ev) { ev.handled = true; } } });
  const c2 = h.PS.Pets.list(h.S)[0], m2 = h.c('mama');
  h.drag(c2, ...on(m2));
  assert.strictEqual(c2.mode, 'fall');
  assert.notStrictEqual(m2.mode, 'busy');
  h.run(3);
  assert.strictEqual(h.ev.petPetted, undefined);

  // Tier aufs Körbchen (Objekt): petDropped mit onObject, dann wie bisher schlafen
  const k = spiel();
  const c3 = k.PS.Pets.list(k.S)[0], bed = k.o('katzenkorb');
  const r = k.PS.Loc.of(bed).objRect(bed);
  k.drag(c3, r.x + 8, r.y + 2);
  assert.strictEqual(k.ev.petDropped[0].onObject, bed);
  k.run(1.5);
  assert.strictEqual(c3.mode, 'sleep');
});

test('Tiere über PS.Pets.pickUp/hold/drop (Spur E), wenn es sie gibt (Feature-Abfrage)', () => {
  const g = spiel();
  const { PS, S } = g, cat = PS.Pets.list(S)[0];
  const calls = [];
  PS.Pets.pickUp = (S2, p) => { calls.push('pickUp'); p.mode = 'held'; };
  PS.Pets.hold = (S2, p, x, y) => { calls.push('hold'); p.x = x; p.y = y + 5; };
  PS.Pets.drop = (S2, p, x, y) => { calls.push('drop'); p.mode = 'fall'; p.vy = 0; };
  PS.Pets.isPet = (S2, e) => e === cat;
  g.drag(cat, 300, 60);
  assert.deepStrictEqual(calls, ['pickUp', 'hold', 'drop']);
  assert.strictEqual(g.ev.petDropped.length, 1, 'Zusammenbringen fragt der Kern vorher');
});

// ---------------------------------------------------------------------------
// Objekte: receive, Portal (Spur D), Hotspot, Möbel benutzen
test('Figur auf ein Objekt: receive → erledigt (landet trotzdem); ohne use und Hotspot: charDropped mit onObject/onHotspot', () => {
  const g = spiel();
  const { PS, S } = g, papa = g.c('papa');
  const kiste = PS.World.addObject(S, { type: 'probe:kiste', level: 0, x: 420 });
  const r = PS.Loc.of(kiste).objRect(kiste);
  g.drag(papa, r.x + 8, r.y + 4);
  assert.strictEqual(kiste.state.v, 1, 'receive lief');
  assert.strictEqual(g.ev.charDropped, undefined, 'receive geht vor charDropped');
  assert.strictEqual(papa.mode, 'fall', 'noch in der Hand: der Kern lässt sie landen');
  g.run(1).check();

  // Bild (Wandobjekt ohne use): charDropped mit onObject; Hotspot (Spur D) funkelt
  const bild = g.o('bild_kinder');
  const rs = PS.Loc.of(bild).objRect(bild);
  const kind = g.c('kind');
  g.drag(kind, rs.x + 4, rs.y + 5);
  const e = g.ev.charDropped[0];
  assert.strictEqual(e.onObject, bild);
  assert.strictEqual(e.onHotspot, undefined);
  g.run(1);
  const hs = { id: 'haustuer', level: 0, x0: 370, x1: 384, y0: 158, y1: 190, tags: ['haustuer'] };
  PS.Loc.hotspotAt = (loc, x, y) => (loc === 'zuhause' && x >= 370 && x <= 384 && y >= 158 && y <= 190 ? hs : null);
  const p0 = S.particles.filter((p) => p.kind === 'sparkle').length;
  g.drag(kind, 377, 175);
  const e2 = g.ev.charDropped[1];
  assert.strictEqual(e2.onHotspot, hs);
  assert.ok(S.particles.filter((p) => p.kind === 'sparkle').length > p0, 'Hotspot: Funkeln');
  assert.strictEqual(kind.mode, 'fall');
  g.run(1).check();
});

test('Figur auf ein Portal (Spur D, Feature-Abfrage): reist; ohne Portal-API wie bisher', () => {
  const g = spiel();
  const { PS, S } = g, kind = g.c('kind');
  const kiste = PS.World.addObject(S, { type: 'probe:teddy', level: 0, x: 440 });
  const calls = [];
  PS.Loc.portalOf = (o) => (o === kiste ? { to: 'probe:ort', arriveAt: null, dur: 1 } : null);
  PS.Loc.usePortal = (S2, c, o, opts) => { calls.push([c.id, o.id, opts.fromUser, c.mode, c.level]); return true; };
  const r = PS.Loc.of(kiste).objRect(kiste);
  g.drag(kind, r.x + 4, r.y + 4);
  assert.deepStrictEqual(calls, [['kind', kiste.id, true, 'idle', 0]]);
  assert.strictEqual(g.ev.charDropped, undefined);
});

test('Möbel benutzen bleibt: Figur aufs Bett schläft; Lebensphase, die das Möbel nicht benutzen darf, landet daneben', () => {
  const g = spiel({ types: Object.assign(probeDef().types, {
    'probe:hochstuhl': { w: 12, h: 14, movable: true, draw(x, y, w, h) { PS_R(x, y, w, h); },
      use: { need: 'hunger', rate: 5, dur: 4, pose: 'sit', slots: [6], stages: ['baby', 'kleinkind'] } },
  }) });
  const { PS, S } = g, kind = g.c('kind');
  const stuhl = PS.World.addObject(S, { type: 'probe:hochstuhl', level: 0, x: 140 });
  const r = PS.Loc.of(stuhl).objRect(stuhl);
  g.drag(kind, r.x + 6, r.y + 4);
  assert.ok(!kind.dropUse, 'kein Platz reserviert');
  g.run(1);
  assert.notStrictEqual(kind.mode, 'use', 'das Kind setzt sich nicht in den Hochstuhl');
  assert.ok(g.ev.charDropped && g.ev.charDropped[0].onObject === stuhl, 'charDropped mit onObject');
  // Bett wie bisher
  const bett = g.o('kinderbett'), rb = PS.Loc.of(bett).objRect(bett);
  g.drag(kind, rb.x + 10, rb.y + 4);
  g.run(1);
  assert.strictEqual(kind.mode, 'use');
  assert.strictEqual(kind.use.objId, 'kinderbett');
  g.check();
});

// ---------------------------------------------------------------------------
// Fallen, Aufheben, Ereignisse
test('Baby fällt sanft (≤ 60 px/s, Funkeln, kein whee); Aufheben sendet charPickedUp, Antippen charSelected', () => {
  const g = spiel();
  const { PS, S } = g, kind = g.c('kind');
  kind.stage = 'baby';
  PS.Sim.Cmd.select(S, kind);
  assert.strictEqual(g.ev.charSelected[0].c, kind);
  PS.Sim.Cmd.pickUp(S, kind);
  assert.strictEqual(g.ev.charPickedUp[0].c, kind);
  PS.Sim.Cmd.hold(S, kind, 470, 60);
  g.sounds.length = 0;
  PS.Sim.Cmd.drop(S, kind, 470, 60);
  assert.ok(g.sounds.indexOf('whee') < 0, 'kein whee');
  let maxV = 0;
  for (let i = 0; i < 40 && kind.mode === 'fall'; i++) { g.run(0.1); maxV = Math.max(maxV, kind.vy); }
  assert.ok(maxV <= 60, 'höchstens 60 px/s: ' + maxV);
  assert.strictEqual(kind.mode, 'idle');
  assert.ok(g.sounds.indexOf('land') < 0 && g.sounds.indexOf('sparkle') >= 0, 'landet auf Funkeln: ' + g.sounds.join(','));
  // eine Erwachsene ruft whee wie bisher
  const papa = g.c('papa');
  g.sounds.length = 0;
  g.drag(papa, 470, 60);
  assert.ok(g.sounds.indexOf('whee') >= 0);
  g.run(1.5);
  assert.ok(g.sounds.indexOf('land') >= 0);
});

test('Aufheben einer getragenen Figur nimmt sie vom Arm (PS.Sim.detach); dropAct entfällt beim Aufheben', () => {
  const g = spiel();
  const { PS, S } = g, kind = g.c('kind'), mama = g.c('mama');
  const calls = [];
  PS.Sim.detach = (S2, who) => { calls.push(who.id); who.mode = 'fall'; delete who.carrier; return true; };
  kind.mode = 'carried';
  kind.carrier = { id: 'mama', kind: 'char', dx: 4, dy: -8, seat: null };
  PS.Sim.Cmd.pickUp(S, kind);
  assert.deepStrictEqual(calls, ['kind']);
  assert.strictEqual(kind.mode, 'held');
  // in der Luft wieder hochgehoben: die Umarmung danach entfällt
  PS.Sim.Cmd.hold(S, kind, ...on(mama));
  PS.Sim.Cmd.drop(S, kind, ...on(mama));
  assert.ok(kind.dropAct);
  PS.Sim.Cmd.pickUp(S, kind);
  assert.strictEqual(kind.dropAct, null);
  PS.Sim.Cmd.drop(S, kind, 470, 150);
  g.run(2);
  assert.notStrictEqual(g.pose(kind), 'hug');
  g.check();
});

// ---------------------------------------------------------------------------
// Welt
test('PS.World: addObject (Kern-Form, freie id, objectAdded, Grenze je Ort), removeObject (Plätze frei, objectRemoved)', () => {
  const g = spiel();
  const { PS, S } = g;
  assert.strictEqual(PS.World.addObject(S, { type: 'gibtsnicht', level: 0, x: 10 }), null);
  assert.strictEqual(PS.World.addObject(S, { type: 'plant', level: 7, x: 10 }), null);
  assert.strictEqual(PS.World.addObject(S, { type: 'plant', loc: 'nirgends', level: 0, x: 10 }), null);
  const a = PS.World.addObject(S, { type: 'plant', level: 0, x: 9999 });
  assert.deepStrictEqual(plain(a), { id: 'plant~1', type: 'plant', loc: 'zuhause', level: 0, x: PS.WORLD_W - 10,
    state: { on: false, t: 0, open: 0, wiggle: 0, v: 0 }, ext: {} });
  const b = PS.World.addObject(S, { type: 'plant', level: 0, x: 20, id: 'sofa' });
  assert.strictEqual(b.id, 'plant~2', 'vergebene id → neue');
  const c = PS.World.addObject(S, { type: 'plant', level: 0, x: 20, id: 'meine', state: { v: 0.5 } });
  assert.strictEqual(c.id, 'meine');
  assert.strictEqual(c.state.v, 0.5);
  assert.strictEqual(g.ev.objectAdded.length, 3);
  const m = PS.World.makeObject(S, { type: 'plant', level: 0, x: 5 });
  assert.ok(m && S.objects.indexOf(m) < 0 && g.ev.objectAdded.length === 3, 'makeObject trägt nicht ein');
  assert.strictEqual(m.id, 'plant~3');
  assert.strictEqual(PS.World.makeObject(S, { type: 'plant', level: 0, x: 5, id: 'sofa' }).id, 'sofa', 'makeObject lässt die id (Spielstand)');
  assert.strictEqual(PS.World.makeObject(S, { type: 'gibtsnicht', level: 0, x: 5 }), null);
  // Grenze PS.LIMITS.objectsPerLoc je Ort (120)
  while (S.objects.length < PS.LIMITS.objectsPerLoc) PS.World.addObject(S, { type: 'plant', level: 0, x: 5 });
  assert.strictEqual(PS.World.addObject(S, { type: 'plant', level: 0, x: 5 }), null);
  // Entfernen: wer darauf sitzt, steht auf; wer hingeht, lässt es
  const papa = g.c('papa'), mama = g.c('mama');
  PS.Sim.Cmd.use(S, papa, g.o('sofa'));
  PS.Sim._internal.beginUse(S, mama, 'sofa', 1);
  assert.ok(PS.World.removeObject(S, 'sofa', 'probe'));
  assert.ok(!g.o('sofa'));
  assert.strictEqual(papa.goal, null);
  assert.strictEqual(mama.mode, 'idle');
  assert.deepStrictEqual(g.ev.objectRemoved.map((e) => [e.o.id, e.reason]), [['sofa', 'probe']]);
  assert.strictEqual(PS.World.removeObject(S, 'sofa'), false);
  g.check();
});

// ---------------------------------------------------------------------------
// Fuzz: Kinder-Gesten mit Dingen, Figuren und Tieren durcheinander
test('Fuzz: 20 Minuten Zusammenbringen (Dinge auf Figuren, Figuren auf Figuren und Tiere, Tiere auf Figuren)', () => {
  for (const seed of [1, 2, 3]) {
    const g = spiel(null, { seed });
    const { PS, S } = g;
    const rnd = PS.U.mulberry32(seed * 77);
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    for (const t of ['probe:teddy', 'probe:kuchenteller', 'probe:teddy']) PS.World.addObject(S, { type: t, level: rnd() < 0.5 ? 0 : 1, x: 60 + rnd() * 300 });
    for (const c of S.chars) c.cmdT = 99;
    let gifts = 0, hugs = 0;
    PS.on('itemGiven', () => { gifts++; });
    PS.on('actionChosen', (e) => { if (e.action === 'kern:umarmen') hugs++; });
    for (let step = 0; step < 400; step++) {
      const r = rnd();
      const target = pick(S.chars);
      if (r < 0.35) {
        const dinge = S.objects.filter((o) => PS.World.hasTag(o, 'ding') && !o.held);
        if (dinge.length) g.dragObj(pick(dinge), ...on(target));
        else PS.World.addObject(S, { type: 'probe:kuchenteller', level: 0, x: 60 + rnd() * 300 });
      } else if (r < 0.75) {
        const a = pick(S.chars);
        if (a !== target && a.mode !== 'held') g.drag(a, ...on(target));
      } else if (r < 0.9) {
        const cat = PS.Pets.list(S)[0];
        if (cat.mode !== 'held') g.drag(cat, ...on(target));
      } else {
        const a = pick(S.chars), cat = PS.Pets.list(S)[0];
        if (a.mode !== 'held') g.drag(a, cat.x, cat.y - 4);
      }
      g.run(0.5 + rnd() * 3);
      g.check();
    }
    assert.ok(gifts > 10 && hugs > 10, `Startwert ${seed}: ${gifts} Geschenke, ${hugs} Umarmungen`);
    // gezeichnet wird ohne Zufall und ohne NaN
    const r0 = PS.U.rngCalls();
    const cc = PS.Debug.countingContext();
    PS.Render.frame(cc, S, H.VIEW, { maxZ: PS.Z.UI - 1 });
    assert.strictEqual(cc.counts.nan, 0);
    assert.strictEqual(PS.U.rngCalls(), r0);
  }
});

test('Prüfstand: Kinder-Fuzz mit Grundhaus und Katze bleibt gültig (Figuren fallen jetzt auch aufeinander)', () => {
  for (const seed of [1, 2, 3, 4]) {
    const g = H.game({ seed });
    const stats = g.fuzz(600, { renderEvery: 10 });
    assert.ok(stats.drags > 50, 'Startwert ' + seed);
    g.roundtrip();
  }
});
