// Bedienung (02 §4.16, 03 §5): Knopfplätze, HUD oben Mitte, Anzeige oben links, Bildtafel, Modus-Stapel,
// Ablageziele, Ortsleiste mit Gruppen, Kamera je Ort, UI-Hash (golden.json, „ui“). Spur C.
// Die Ortsleiste gibt es seit plan/09 nur mit der Eltern-Einstellung kern.ortsleiste (leisteAn); dieselben Wege über
// den Knopf Landkarte prüft test/core/landkarte.test.js.
// Die Finger kommen ohne DOM über PS.UI.input.down/move/up in logischen Bildschirmkoordinaten.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const H = require('../helpers/kern');

const VIEW = { viewW: 352, H: 216, extra: 0, scale: 1, offX: 0, offY: 0 };
const plain = (x) => JSON.parse(JSON.stringify(x));   // Objekte aus dem vm-Kontext vergleichbar machen

// Spiel mit zusätzlichen Pack-Definitionen (im Test registriert), Ansicht wie auf einem 4:3-Tablet
function spiel(defs, seed) {
  const PS = H.load({ activate: false });
  for (const d of defs || []) assert.ok(PS.Packs.register(d), 'register ' + d.id);
  PS.Packs.activate({ strict: true });
  PS.U.seed(seed || 1);
  PS.state = PS.Sim.newState();
  Object.assign(PS.view, VIEW);
  PS.UI.reset();
  return { PS, S: PS.state };
}
const pack = (id, extra) => Object.assign({ id, version: 1, coreApi: 1 }, extra);
const tap = (PS, x, y) => { PS.UI.input.down(x, y); PS.UI.input.up(x, y); };
function drag(PS, from, to, steps) {
  PS.UI.input.down(from[0], from[1]);
  const n = steps || 6;
  for (let i = 1; i <= n; i++) PS.UI.input.move(from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n);
  PS.UI.input.up(to[0], to[1]);
}

test('Knopfplätze: Ton und Tag oben rechts, Zahnrad unten rechts, Möbel-Schloss unten links, kein Vollbild-Knopf mehr', () => {
  const { PS } = spiel();
  const b = PS.UI.layout().buttons;
  assert.deepStrictEqual(plain(b.map((x) => [x.id, x.x, x.y])),
    [['kern:ton', 331, 4], ['kern:tag', 311, 4], ['kern:schloss', 10, 195], ['kern:zahnrad', 331, 195]]);
  assert.ok(!b.some((x) => /voll|full/.test(x.id)));
});

test('Pack-Knöpfe nur auf vergebenen Plätzen: album oben rechts, einrichten/familien-editor unten links', () => {
  const pressed = [];
  const btn = (id, slot, order) => ({ id, slot, order, icon: 'house', press() { pressed.push(id); } });
  const { PS, S } = spiel([
    pack('album', { ui: { buttons: [btn('album:kamera', 'oben-rechts')] } }),
    pack('einrichten', { ui: { buttons: [btn('einrichten:kiste', 'unten-links', 10)] } }),
    pack('familien-editor', { ui: { buttons: [btn('familien-editor:buch', 'unten-links', 20)] } }),
  ]);
  const b = PS.UI.layout().buttons;
  const at = (id) => b.find((x) => x.id === id);
  assert.deepStrictEqual([at('album:kamera').x, at('album:kamera').y], [291, 4]);
  assert.deepStrictEqual([at('einrichten:kiste').x, at('einrichten:kiste').y], [5, 195]);
  assert.deepStrictEqual([at('kern:schloss').x, at('kern:schloss').y], [30, 195], 'Möbel-Schloss nach der Möbelkiste (order ≤ 15)');
  assert.deepStrictEqual([at('familien-editor:buch').x, at('familien-editor:buch').y], [54, 195]);
  tap(PS, 12, 202);
  tap(PS, 299, 12);
  assert.deepStrictEqual(pressed, ['einrichten:kiste', 'album:kamera']);
  assert.strictEqual(S.selectedId, null, 'Knöpfe gehen nicht an die Welt');
});

test('Knopf an fremdem Platz und zweiter Knopf je Pack werden abgelehnt', () => {
  const PS = H.load({ activate: false });
  PS.Packs.register(pack('wetter', { ui: { buttons: [{ id: 'wetter:knopf', slot: 'unten-links', icon: 'sun', press() {} }] } }));
  PS.Packs.register(pack('album', { ui: { buttons: [
    { id: 'album:a', slot: 'oben-rechts', icon: 'sun', press() {} }, { id: 'album:b', slot: 'oben-rechts', icon: 'sun', press() {} }] } }));
  PS.Packs.activate({ strict: false });
  assert.ok(!PS.Packs.has('wetter') && !PS.Packs.has('album'));
  assert.ok(PS.Packs.errors().some((e) => e.id === 'wetter' && /vergeben/.test(e.msg)));
  assert.strictEqual(PS.R.ui.buttons.length, 0);
});

test('HUD oben Mitte: nach order, mittig um viewW/2; Summe über 60 px wird abgelehnt', () => {
  const taps = [];
  const hud = (id, w, order) => ({ id, w, order, draw(A, S, V, x, y) { A.R(x, y, w, 4, '#ff0000'); }, tap() { taps.push(id); } });
  const { PS } = spiel([pack('uhr', { ui: { hud: [hud('uhr:anzeige', 32, 10)] } }), pack('geld', { ui: { hud: [hud('geld:stapel', 28, 20)] } })]);
  const h = PS.UI.layout().hud;
  assert.deepStrictEqual(plain(h), [{ id: 'uhr:anzeige', x: 146, w: 32 }, { id: 'geld:stapel', x: 178, w: 28 }]);
  tap(PS, 150, 10);
  tap(PS, 200, 10);
  assert.deepStrictEqual(taps, ['uhr:anzeige', 'geld:stapel']);
  // ein drittes Pack mit 8 px mehr: 68 > 60 → abgelehnt
  const P2 = H.load({ activate: false });
  P2.Packs.register(pack('uhr', { ui: { hud: [hud('uhr:anzeige', 32, 10)] } }));
  P2.Packs.register(pack('geld', { ui: { hud: [hud('geld:stapel', 36, 20)] } }));
  P2.Packs.activate({ strict: false });
  assert.ok(P2.Packs.has('uhr') && !P2.Packs.has('geld'));
  assert.ok(P2.Packs.errors().some((e) => /zusammen 68 px/.test(e.msg)));
});

test('Anzeige oben links: Kopf, Bedürfnisse, selHud; Antippen dort winkt statt die Welt zu treffen', () => {
  const drawn = [];
  const { PS, S } = spiel([pack('charakter', { ui: { selHud: [{ id: 'charakter:sterne', w: 12, order: 20, draw(A, S2, c, x, y) { drawn.push([c.id, x, y]); } }] } })]);
  S.selectedId = 'kind';
  const cc = PS.Debug.countingContext();
  PS.UI.draw(cc, S, PS.view);
  assert.deepStrictEqual(plain(drawn), [['kind', 69, 6]]);
  const kind = PS.Sim.findChar(S, 'kind');
  kind.emote = null;
  tap(PS, 10, 10);
  assert.strictEqual(kind.emote.kind, 'wave');
});

// ---------------------------------------------------------------------------
// Bildtafel
function tafel(PS, n, log) {
  const items = [];
  for (let i = 0; i < n; i++) {
    items.push({ id: 't' + i, draw(A, x, y) { A.R(x + 10, y + 10, 4, 4, '#00aa00'); }, tap(S, at) { log.push(['t' + i, at.loc]); return i === 3 ? false : true; } });
  }
  return { id: 'probe:tafel', tabs: [{ icon: 'house', items }, { icon: 'gear', items: items.slice(0, 2) }] };
}

test('Bildtafel: öffnet, blättert mit Wischen, Reiter wechseln, Tippen wählt und schließt (zwei Reihen)', () => {
  const log = [];
  const { PS, S } = spiel();
  assert.strictEqual(PS.UI.panel.open({ id: 'leer', tabs: [] }), false, 'ohne Reiter nichts');
  assert.ok(PS.UI.panel.open(tafel(PS, 26, log)));
  const st = PS.UI.panel.state();
  assert.deepStrictEqual(plain(st), { id: 'probe:tafel', tab: 0, page: 0, pages: 3, cols: 6, rows: 2 }, 'mehr als eine Reihe: zwei Reihen');
  const p = PS.UI.layout().panel;
  assert.strictEqual(p.h, 100, 'Tafel für zwei Reihen');
  assert.strictEqual(p.y + p.h, 216 - 24, 'unten bleibt Platz für die Knöpfe');
  const tileY = p.tileY + 20;
  drag(PS, [200, tileY], [120, tileY]);               // nach links wischen: nächste Seite
  assert.strictEqual(PS.UI.panel.state().page, 1);
  drag(PS, [100, tileY], [300, tileY]);               // zurück
  assert.strictEqual(PS.UI.panel.state().page, 0);
  drag(PS, [200, tileY], [120, tileY]);
  // Seite 2, erste Kachel = Eintrag 12; zweite Reihe, zweite Spalte = Eintrag 12 + 6 + 1
  tap(PS, p.tilesX + 10, tileY);
  assert.deepStrictEqual(log, [['t12', 'zuhause']]);
  assert.ok(!PS.UI.panel.isOpen(), 'nach dem Wählen zu');
  assert.ok(S.particles.some((q) => q.kind === 'sparkle'), 'Funkeln in der Mitte');
  PS.UI.panel.open(tafel(PS, 26, log));
  drag(PS, [200, tileY], [120, tileY]);
  tap(PS, p.tilesX + 50 + 10, p.tileY + 46 + 20);
  assert.deepStrictEqual(log[1], ['t19', 'zuhause']);
  // Reiter wechseln: die Höhe bleibt (die Tafel springt nicht)
  PS.UI.panel.open(tafel(PS, 26, log));
  tap(PS, p.x + 2 + 20 + 8, p.tabY + 8);
  assert.deepStrictEqual(plain(PS.UI.panel.state()), { id: 'probe:tafel', tab: 1, page: 0, pages: 1, cols: 6, rows: 2 });
});

test('Bildtafel: eine Reihe, wenn alles hineinpasst oder spec.rows 1; Lücke zwischen den Reihen zählt nicht', () => {
  const log = [];
  const { PS } = spiel();
  PS.UI.panel.open({ id: 'klein', tabs: [{ icon: 'house', items: tafel(PS, 5, log).tabs[0].items }] });
  assert.deepStrictEqual(plain(PS.UI.panel.state()), { id: 'klein', tab: 0, page: 0, pages: 1, cols: 6, rows: 1 });
  assert.strictEqual(PS.UI.layout().panel.h, 54, 'eine Reihe wie bisher');
  PS.UI.panel.close();
  const spec = tafel(PS, 14, log);
  spec.rows = 1;
  PS.UI.panel.open(spec);
  assert.deepStrictEqual(plain(PS.UI.panel.state()), { id: 'probe:tafel', tab: 0, page: 0, pages: 3, cols: 6, rows: 1 });
  const p = PS.UI.layout().panel;
  drag(PS, [200, p.tileY + 20], [120, p.tileY + 20]);
  tap(PS, p.tilesX + 10, p.tileY + 20);
  assert.deepStrictEqual(log, [['t6', 'zuhause']], 'Seite 2 beginnt bei Eintrag 6');
  spec.rows = 2;
  PS.UI.panel.open(spec);
  const q = PS.UI.layout().panel;
  tap(PS, q.tilesX + 10, q.tileY + 44 + 1);           // in der Lücke zwischen den Reihen: nichts
  assert.ok(PS.UI.panel.isOpen());
  assert.strictEqual(log.length, 1);
});

test('Bildtafel: tap false lässt die Kachel wackeln (Tafel bleibt), Tippen außerhalb und derselbe Knopf schließen', () => {
  const log = [];
  const { PS } = spiel([pack('einrichten', { ui: { buttons: [{ id: 'einrichten:kiste', slot: 'unten-links', icon: 'house',
    press() { PS.UI.panel.open(tafel(PS, 8, log)); } }] } })]);
  tap(PS, 12, 202);
  assert.ok(PS.UI.panel.isOpen('probe:tafel'));
  const p = PS.UI.layout().panel;
  tap(PS, p.tilesX + 3 * 50 + 10, p.tileY + 20);     // gleich nach dem Öffnen per Finger: zählt nicht (Doppeltipp)
  assert.deepStrictEqual(log, [], 'in den ersten 0,4 s nach dem Öffnen per Finger zählt keine Kachel');
  PS.UI.update(0.45);
  tap(PS, p.tilesX + 3 * 50 + 10, p.tileY + 20);     // Eintrag 3 sagt false
  assert.deepStrictEqual(log, [['t3', 'zuhause']]);
  assert.ok(PS.UI.panel.isOpen(), 'bleibt offen');
  tap(PS, 12, 202);                                   // derselbe Knopf: zu
  assert.ok(!PS.UI.panel.isOpen());
  tap(PS, 12, 202);
  tap(PS, 200, 40);                                   // außerhalb: zu
  assert.ok(!PS.UI.panel.isOpen());
});

test('Bildtafel: aus der Tafel herausziehen geht nicht (nichts gewählt, nichts getragen)', () => {
  const log = [];
  const { PS, S } = spiel();
  PS.UI.panel.open(tafel(PS, 8, log));
  const p = PS.UI.layout().panel;
  const before = H.dump(S);
  drag(PS, [p.tilesX + 10, p.tileY + 20], [p.tilesX + 10, 40]);   // senkrecht in die Welt
  assert.deepStrictEqual(log, []);
  assert.ok(PS.UI.panel.isOpen());
  assert.strictEqual(PS.UI.panel.state().page, 0);
  assert.strictEqual(H.dump(S), before);
});

// ---------------------------------------------------------------------------
// Modus-Stapel
test('Modus-Stapel: push/pop mit Ereignissen, oberster Modus zuerst, blocksWorld, Zurück-Pfeil', () => {
  const seen = [];
  const mk = (id, consume, blocks) => ({ blocksWorld: blocks, enter() { seen.push('enter ' + id); }, exit() { seen.push('exit ' + id); },
    down(p) { seen.push('down ' + id); return consume; }, up() { seen.push('up ' + id); }, draw(g) { g.fillStyle = '#123456'; g.fillRect(0, 0, 1, 1); } });
  const { PS, S } = spiel([pack('miteinander', { ui: { modes: { 'miteinander:rad': mk('rad', true, false), 'miteinander:sperre': mk('sperre', false, true) } } })]);
  const ev = [];
  PS.on('uiModeEnter', (e) => ev.push('+' + e.id));
  PS.on('uiModeLeave', (e) => ev.push('-' + e.id));
  assert.strictEqual(PS.UI.pushMode('gibtsnicht'), false);
  assert.ok(PS.UI.pushMode('miteinander:sperre'));
  assert.ok(!PS.UI.pushMode('miteinander:sperre'), 'nicht doppelt');
  const mama = PS.Sim.findChar(S, 'mama');
  const b = PS.Art.charBox(mama);
  tap(PS, (b.x0 + b.x1) / 2 - PS.view.camX, (b.y0 + b.y1) / 2);
  assert.strictEqual(S.selectedId, null, 'blocksWorld: kein Antippen der Welt');
  assert.ok(PS.UI.pushMode('miteinander:rad'));
  assert.strictEqual(PS.UI.mode(), 'miteinander:rad');
  tap(PS, 150, 100);
  assert.deepStrictEqual(seen.slice(-2), ['down rad', 'up rad'], 'oberster Modus verbraucht den Finger');
  const back = PS.UI.layout().buttons.find((x) => x.id === 'kern:zurueck');
  assert.deepStrictEqual([back.x, back.y], [311, 195]);
  tap(PS, back.x + 8, back.y + 8);
  assert.strictEqual(PS.UI.mode(), 'miteinander:sperre');
  assert.ok(PS.UI.popMode());
  assert.strictEqual(PS.UI.popMode(), false);
  assert.deepStrictEqual(ev, ['+miteinander:sperre', '+miteinander:rad', '-miteinander:rad', '-miteinander:sperre']);
  assert.ok(seen.includes('exit rad') && seen.includes('exit sperre'));
  tap(PS, (b.x0 + b.x1) / 2 - PS.view.camX, (b.y0 + b.y1) / 2);
  assert.strictEqual(S.selectedId, 'mama', 'ohne Modus wieder Welt');
});

// ---------------------------------------------------------------------------
// Ablageziele
test('Ablageziel: Ding auf die Kiste ziehen ruft drop; true = erledigt, sonst landet es in der Welt', () => {
  const got = [];
  let accept = true;
  const { PS, S } = spiel([pack('einrichten', { ui: { buttons: [{ id: 'einrichten:kiste', slot: 'unten-links', icon: 'house', press() {},
    drop(S2, V, carried) { got.push([carried.kind, carried.e.id]); if (accept) { carried.e.held = false; carried.e.x = V.camX + 60; } return accept; } }] } })]);
  assert.ok(PS.UI.schloss(false), 'Möbel-Schloss auf: Möbel lassen sich ziehen (zu: test/core/moebelschloss.test.js)');
  const plant = PS.Sim.findObj(S, 'pflanze_unten') || S.objects.find((o) => PS.TYPES[o.type].movable && o.level === 0);
  const r = PS.Loc.of(plant).objRect(plant);
  const from = [r.x + r.w / 2 - PS.view.camX, r.y + r.h / 2];
  drag(PS, from, [12, 190]);                           // 12 px über dem Knopf zählt noch
  assert.deepStrictEqual(got, [['obj', plant.id]]);
  assert.strictEqual(plant.held, false);
  accept = false;
  const r2 = PS.Loc.of(plant).objRect(plant);
  drag(PS, [r2.x + r2.w / 2 - PS.view.camX, r2.y + r2.h / 2], [14, 203]);
  assert.strictEqual(got.length, 2);
  assert.strictEqual(plant.held, false, 'abgelehnt: landet in der Welt');
  // Figur auf die Kiste: drop sieht kind 'char'
  const kind = PS.Sim.findChar(S, 'kind');
  const kb = PS.Art.charBox(kind);
  drag(PS, [(kb.x0 + kb.x1) / 2 - PS.view.camX, (kb.y0 + kb.y1) / 2], [12, 200]);
  assert.deepStrictEqual(got[2], ['char', 'kind']);
  assert.notStrictEqual(kind.mode, 'held');
});

// ---------------------------------------------------------------------------
// Ortsleiste und Kamera je Ort (Orte im Test nachgebaut, bis Spur D PS.Loc füllt)
// Eltern-Einstellung „Ortsleiste links zeigen“ (plan/09, Standard aus)
const leisteAn = (PS) => assert.ok(PS.Settings.set('kern', 'ortsleiste', true));

function orte(PS) {
  const L0 = PS.Loc.get('zuhause');
  const ic = { rows: ['rrrrrrr', 'r.....r', 'r.....r', 'r.....r', 'r.....r', 'r.....r', 'rrrrrrr'], pal: { r: '#ff0000' } };
  const locs = {
    zuhause: L0,
    'probe:keller': Object.assign({}, L0, { id: 'probe:keller', group: 'zuhause', order: 5, width: 300, focusX: 150 }),
    'probe:park': Object.assign({}, L0, { id: 'probe:park', group: null, order: 20, width: 420, icon: ic, focusX: 210 }),
    'probe:dachboden': Object.assign({}, L0, { id: 'probe:dachboden', group: 'zuhause', order: 6, width: 300 }),
  };
  const ids = ['zuhause', 'probe:park', 'probe:keller', 'probe:dachboden'];
  PS.Loc.list = () => ids;
  PS.Loc.get = (id) => (id == null ? L0 : locs[id] || null);
  const trips = [];
  PS.Loc.travel = (S, e, to, opts) => { trips.push([e.id, to, !!(opts && opts.fromUser)]); return true; };
  return trips;
}

test('Ortsleiste: erst ab 2 Orten; Gruppen teilen sich einen Knopf; Antippen wechselt, erneut tippen wechselt durch', () => {
  const { PS, S } = spiel();
  leisteAn(PS);
  assert.deepStrictEqual(plain(PS.UI.layout().bar), [], 'mit einem Ort bleibt alles wie heute');
  orte(PS);
  const bar = PS.UI.layout().bar;
  assert.deepStrictEqual(plain(bar.map((b) => [b.key, b.main, b.locs, b.x, b.y])), [
    ['zuhause', 'zuhause', ['zuhause', 'probe:keller', 'probe:dachboden'], 4, 28],
    ['probe:park', 'probe:park', ['probe:park'], 4, 48],
  ]);
  const views = [];
  PS.on('viewChanged', (e) => views.push(e.loc));
  tap(PS, 12, 56);
  assert.strictEqual(PS.UI.loc(), 'probe:park');
  assert.strictEqual(S._viewLoc, 'probe:park');
  assert.strictEqual(PS.view.camX, 210 - (352 + 26) / 2, 'Kamera auf den Ort (focusX), mittig rechts der Ortsleiste');
  PS.view.camX = 50;
  tap(PS, 12, 36);
  assert.strictEqual(PS.UI.loc(), 'zuhause', 'Gruppe: zuerst der Hauptort');
  tap(PS, 12, 36);
  assert.strictEqual(PS.UI.loc(), 'probe:keller');
  tap(PS, 12, 36);
  assert.strictEqual(PS.UI.loc(), 'probe:dachboden');
  tap(PS, 12, 56);
  assert.strictEqual(PS.view.camX, 50, 'jeder Ort merkt sich seine Kamera');
  assert.deepStrictEqual(views, ['probe:park', 'zuhause', 'probe:keller', 'probe:dachboden', 'probe:park']);
  assert.strictEqual(PS.UI.showLocation('gibtsnicht'), false);
});

test('Ortsleiste: Figur auf einen Ortsknopf ziehen schickt sie dorthin; die Ansicht folgt bei der Ankunft', () => {
  const { PS, S } = spiel();
  leisteAn(PS);
  const trips = orte(PS);
  const papa = PS.Sim.findChar(S, 'papa');
  const pb = PS.Art.charBox(papa);
  drag(PS, [(pb.x0 + pb.x1) / 2 - PS.view.camX, (pb.y0 + pb.y1) / 2], [12, 56], 10);
  assert.deepStrictEqual(trips, [['papa', 'probe:park', true]]);
  assert.notStrictEqual(papa.mode, 'held');
  assert.strictEqual(PS.UI.loc(), 'zuhause');
  PS.emit('locationEnter', { S, e: papa, from: 'zuhause', to: 'probe:park' });
  assert.strictEqual(PS.UI.loc(), 'probe:park', 'vom Kind geschickt: Ansicht schwenkt mit');
  // im Park sieht man Papa, die anderen nicht
  papa.loc = 'probe:park';
  const mama = PS.Sim.findChar(S, 'mama');
  const mb = PS.Art.charBox(mama);
  const hm = PS.UI.hitWorld((mb.x0 + mb.x1) / 2, (mb.y0 + mb.y1) / 2);
  assert.ok(!(hm.kind === 'char' && hm.e === mama), 'Mama ist zu Hause, nicht im Park');
  const pb2 = PS.Art.charBox(papa);
  assert.strictEqual(PS.UI.hitWorld((pb2.x0 + pb2.x1) / 2, (pb2.y0 + pb2.y1) / 2).e, papa);
});

test('Ortsleiste: aus einem Unterort holt der Knopf der eigenen Gruppe heim; die Ansicht folgt erst am Ziel (QA)', () => {
  const { PS, S } = spiel();
  leisteAn(PS);
  const trips = orte(PS);
  const papa = PS.Sim.findChar(S, 'papa');
  papa.loc = 'probe:keller';
  PS.UI.showLocation('probe:keller', { instant: true });
  const grab = () => { const b = PS.Art.charBox(papa); return [(b.x0 + b.x1) / 2 - PS.view.camX, (b.y0 + b.y1) / 2]; };
  drag(PS, grab(), [12, 36], 10);                      // Haus-Knopf (Gruppe zuhause, Papa im Keller)
  assert.deepStrictEqual(trips, [['papa', 'zuhause', true]], 'Heimweg in den Hauptort statt Wackeln');
  // Reise über einen Zwischenort: die Ansicht wartet bis zur Ankunft am Ziel
  trips.length = 0;
  drag(PS, grab(), [12, 56], 10);                      // Park
  assert.deepStrictEqual(trips, [['papa', 'probe:park', true]]);
  papa.travel = { to: 'probe:park' };
  PS.emit('locationEnter', { S, e: papa, from: 'probe:keller', to: 'zuhause' });
  assert.strictEqual(PS.UI.loc(), 'probe:keller', 'Zwischenort: Ansicht bleibt');
  PS.emit('locationEnter', { S, e: papa, from: 'zuhause', to: 'probe:park' });
  assert.strictEqual(PS.UI.loc(), 'probe:park', 'am Ziel schwenkt die Ansicht mit');
  delete papa.travel;
  // schon im Hauptort: der eigene Knopf wackelt nur
  papa.loc = 'zuhause';
  PS.UI.showLocation('zuhause', { instant: true });
  trips.length = 0;
  drag(PS, grab(), [12, 36], 10);
  assert.deepStrictEqual(trips, []);
});

// Viele Ortsgruppen (Entscheidung 3): n Gruppen probe:o1 … mit order 10, 20 …, dazu zuhause
function vieleOrte(PS, n) {
  const L0 = PS.Loc.get('zuhause');
  const locs = { zuhause: L0 };
  const ids = ['zuhause'];
  for (let i = 1; i <= n; i++) {
    const id = 'probe:o' + i;
    locs[id] = Object.assign({}, L0, { id, group: null, order: i * 10, width: 400, focusX: 200, icon: i % 2 ? 'house' : null, sky: i % 3 ? undefined : false });
    ids.push(id);
  }
  PS.Loc.list = () => ids;
  PS.Loc.get = (id) => (id == null ? L0 : locs[id] || null);
  const trips = [];
  PS.Loc.travel = (S, e, to, opts) => { trips.push([e.id, to, !!(opts && opts.fromUser)]); return true; };
  return trips;
}
const barKeys = (PS) => plain(PS.UI.layout().bar.map((b) => b.key));

test('Ortsleiste: bis 7 Gruppen mit Abstand 20, 8 Gruppen eng mit Abstand 18, nie Blättern', () => {
  const { PS } = spiel();
  leisteAn(PS);
  vieleOrte(PS, 6);
  let bar = PS.UI.layout().bar;
  assert.strictEqual(bar.length, 7);
  assert.deepStrictEqual(plain(bar.map((b) => b.y)), [28, 48, 68, 88, 108, 128, 148]);
  assert.ok(!bar.some((b) => b.map), 'keine Landkarte nötig');
  vieleOrte(PS, 7);
  bar = PS.UI.layout().bar;
  assert.strictEqual(bar.length, 8, '8 Gruppen passen eng');
  assert.deepStrictEqual(plain(bar.map((b) => b.y)), [28, 46, 64, 82, 100, 118, 136, 154]);
  assert.ok(!bar.some((b) => b.map));
  // Wischen über die Leiste blättert nicht und wählt nichts
  drag(PS, [12, 150], [12, 40]);
  assert.deepStrictEqual(plain(PS.UI.layout().bar.map((b) => b.y)), [28, 46, 64, 82, 100, 118, 136, 154]);
  assert.strictEqual(PS.UI.loc(), 'zuhause');
  // eng: jeder Knopf hat seine eigene Trefferfläche
  tap(PS, 12, 46 + 16);
  assert.strictEqual(PS.UI.loc(), 'probe:o1');
  tap(PS, 12, 64 - 1);
  assert.strictEqual(PS.UI.loc(), 'probe:o2', 'gleich darunter: der nächste Knopf');
  tap(PS, 12, 64 + 8);
  assert.strictEqual(PS.UI.loc(), 'probe:o2', 'erneut: kein Wechsel (eine Ortsgruppe)');
  tap(PS, 12, 154 + 15);
  assert.strictEqual(PS.UI.loc(), 'probe:o7');
});

test('Ortsleiste: mehr als 8 Gruppen → 7 Knöpfe, zuhause zuerst, zuletzt besuchte, Landkarte zuletzt', () => {
  const { PS, S } = spiel();
  leisteAn(PS);
  vieleOrte(PS, 17);                                   // 18 Gruppen wie am Ende geplant
  const bar = PS.UI.layout().bar;
  assert.strictEqual(bar.length, 7, 'höchstens 7 Knöpfe');
  assert.strictEqual(bar[0].key, 'zuhause');
  assert.ok(bar[6].map && bar[6].key === 'kern:landkarte', 'letzter Knopf: Landkarte');
  assert.deepStrictEqual(plain(bar.map((b) => b.y)), [28, 48, 68, 88, 108, 128, 148]);
  assert.deepStrictEqual(barKeys(PS).slice(1, 6), ['probe:o1', 'probe:o2', 'probe:o3', 'probe:o4', 'probe:o5'], 'aufgefüllt nach order');
  // Landkarte antippen: Bildtafel mit allen 18 Gruppen in zwei Reihen
  tap(PS, 12, 148 + 8);
  PS.UI.update(0.45);                                 // Kacheln zählen 0,4 s nach dem Öffnen per Finger
  assert.ok(PS.UI.panel.isOpen('kern:landkarte'));
  const st = PS.UI.panel.state();
  assert.deepStrictEqual(plain(st), { id: 'kern:landkarte', tab: 0, page: 0, pages: 2, cols: 6, rows: 2 });
  assert.deepStrictEqual(plain(PS.UI.layout().bar), [], 'Leiste weg, solange die Karte offen ist');
  // zeichnen geht (große Bilder, Himmel oder fester Grund)
  const cc = PS.Debug.countingContext({ log: true });
  PS.Art.begin(cc, PS.view);
  PS.UI.draw(cc, S, PS.view);
  // HD: Ortssymbole als Bild (ui.ort.<locId>/icon.<name>) brauchen je Kachel einen Aufruf statt 4×4-Rechtecken
  assert.ok(cc.counts.fillRect + cc.counts.drawImage > 150, 'Kacheln mit großen Bildern: ' + cc.counts.fillRect + ' + ' + cc.counts.drawImage);
  // Seite 2, erste Kachel = Gruppe 13 (probe:o12): Ansicht wechselt dorthin, Karte zu
  const p = PS.UI.layout().panel;
  drag(PS, [200, p.tileY + 20], [120, p.tileY + 20]);
  PS.UI.update(0.25); // die gezeichnete Zielseite muss angekommen sein
  tap(PS, p.tilesX + 10, p.tileY + 20);
  assert.ok(!PS.UI.panel.isOpen());
  assert.strictEqual(PS.UI.loc(), 'probe:o12');
  // jetzt in der Leiste; die anderen Knöpfe bleiben an ihrem Platz, der am längsten nicht besuchte macht Platz
  let keys = barKeys(PS);
  assert.strictEqual(keys.length, 7);
  assert.ok(keys.indexOf('probe:o12') > 0 && keys.indexOf('probe:o12') < 6, keys.join());
  // o2 besuchen, dann o15 über die Karte: o15 ersetzt nicht o2 und nicht o12
  tap(PS, 12, 68 + 8);
  assert.strictEqual(PS.UI.loc(), keys[2]);
  const vorher = barKeys(PS);
  PS.UI.openMap();
  const q = PS.UI.layout().panel;
  drag(PS, [200, q.tileY + 20], [120, q.tileY + 20]);
  tap(PS, q.tilesX + 2 * 50 + 10, q.tileY + 20);     // Seite 2, dritte Kachel = probe:o14
  assert.strictEqual(PS.UI.loc(), 'probe:o14');
  keys = barKeys(PS);
  assert.ok(keys.indexOf('probe:o14') > 0);
  assert.ok(keys.indexOf('probe:o12') > 0 && keys.indexOf(vorher[2]) === 2, 'zuletzt besuchte bleiben auf ihrem Platz');
  let changed = 0;
  for (let i = 0; i < 7; i++) if (keys[i] !== vorher[i]) changed++;
  assert.strictEqual(changed, 1, 'nur ein Knopf hat gewechselt');
  // Figur auf die Landkarte ziehen: Karte geht auf, Antippen schickt sie hin (wie ein Ortsknopf)
  PS.UI.showLocation('zuhause', { instant: true });
  const trips = vieleOrte(PS, 17);
  const papa = PS.Sim.findChar(S, 'papa');
  const pb = PS.Art.charBox(papa);
  drag(PS, [(pb.x0 + pb.x1) / 2 - PS.view.camX, (pb.y0 + pb.y1) / 2], [12, 148 + 8], 10);
  assert.ok(PS.UI.panel.isOpen('kern:landkarte'), 'Karte offen zum Wählen');
  assert.notStrictEqual(papa.mode, 'held');
  PS.UI.update(0.45);                                 // per Finger geöffnet: Kacheln zählen nach 0,4 s
  const r = PS.UI.layout().panel;
  tap(PS, r.tilesX + 10, r.tileY + 20);               // zuhause: da ist Papa schon → wackelt, Karte bleibt
  assert.deepStrictEqual(trips, []);
  assert.ok(PS.UI.panel.isOpen());
  tap(PS, r.tilesX + 3 * 50 + 10, r.tileY + 20);      // vierte Kachel = probe:o3
  assert.deepStrictEqual(trips, [['papa', 'probe:o3', true]]);
  assert.strictEqual(PS.UI.loc(), 'zuhause', 'Ansicht folgt erst bei der Ankunft');
  PS.emit('locationEnter', { S, e: papa, from: 'zuhause', to: 'probe:o3' });
  assert.strictEqual(PS.UI.loc(), 'probe:o3');
});

// ---------------------------------------------------------------------------
// UI-Schicht als Zeichen-Hash (golden.json, „ui“; bis R-Ende golden-C.json): Startaufstellung mit ausgewählter Figur und eine Szene
// mit Pack-Knopf, HUD, Bildtafel und Modus
function uiHash(setup) {
  const { PS, S } = spiel(setup.packs ? setup.packs() : [], 7);
  S.clock = 0.3;
  S.time = 123.4;
  if (setup.run) setup.run(PS, S);
  const cc = PS.Debug.countingContext({ log: true });
  PS.Art.begin(cc, PS.view);
  PS.UI.draw(cc, S, PS.view);
  return { hash: H.sha1(cc.log.join('\n')), fillRect: cc.counts.fillRect, rng: 0 };
}
const UI_SCENES = {
  basis: { run(PS, S) { S.selectedId = 'kind'; } },
  tafel: {
    packs: () => [
      pack('einrichten', { ui: { buttons: [{ id: 'einrichten:kiste', slot: 'unten-links', icon: 'house', press() {} }] } }),
      pack('uhr', { ui: { hud: [{ id: 'uhr:anzeige', w: 31, draw(A, S, V, x, y) { A.box(x, y, 15, 15, '#fffaf2'); } }],
        modes: { 'uhr:probe': { draw() {} } } } }),
    ],
    run(PS, S) {
      S.selectedId = 'mama';
      PS.UI.pushMode('uhr:probe');
      const items = [];
      const badges = [undefined, (A, x, y, w, h) => A.R(x + w - 6, y + h - 6, 4, 3, PS.C.yellow), undefined, 3, 12, 150];
      for (let i = 0; i < 9; i++) items.push({ id: 'k' + i, draw(A, x, y) { A.box(x + 12, y + 10, 24, 24, PS.C.pink); }, tap() {}, dim: i === 2,
        badge: badges[i] });
      PS.UI.panel.open({ id: 'probe', tabs: [{ icon: 'house', items }, { icon: 'gear', items }] });
    },
  },
};

test('UI-Hash: Knöpfe, Anzeige, Bildtafel (golden.json)', (t) => {
  const file = path.join(H.ROOT, 'test', 'fixtures', 'golden.json');
  const ref = JSON.parse(fs.readFileSync(file, 'utf8')).ui || {};
  const cur = {};
  for (const name of Object.keys(UI_SCENES)) {
    const r = uiHash(UI_SCENES[name]);
    cur[name] = r.hash;
    t.diagnostic(name + ': ' + r.hash + ' (' + r.fillRect + ' fillRect)');
  }
  assert.deepStrictEqual(cur, ref, 'UI-Schicht geändert (absichtlich? golden.json „ui“ anpassen)');
});


test('Ortsknopf und Kartenkachel: Ortssymbol als Bild (ui.ort.<locId>, icon.<locId> oder icon.<name> des Ortssymbols)', () => {
  const HA = require('../helpers/harness');
  const g = HA.game({ packs: 'all', seed: 1 });
  const PS = g.PS, A = PS.Art;
  const zeichne = (fn) => { const cc = PS.Debug.countingContext({ sprites: true }); A.begin(cc, HA.VIEW); fn(); return cc; };
  const ohneBild = [];
  for (const id of PS.Loc.list().map((l) => (typeof l === 'string' ? l : l.id))) {
    const L = PS.Loc.get(id);
    const cc = zeichne(() => A.locButton(0, 0, L.icon, false, null, false, false, id));
    const bild = cc.sprites.filter((n) => n !== 'ui.knopf');
    if (!bild.length) ohneBild.push(id);
    else assert.ok(/^(ui\.ort\.|icon\.)/.test(bild[0]) && cc.counts.fillRect === 0, id + ': ' + cc.sprites.join(','));
  }
  assert.deepStrictEqual(ohneBild, []);
  assert.deepStrictEqual(plain(zeichne(() => A.locButton(0, 0, PS.Loc.get('wald').icon, true, null, false, false, 'wald')).sprites),
    ['ui.knopf.aktiv', 'ui.ort.wald']);
  // ohne locId wie bisher: das Symbol des Ortes (Mischbetrieb)
  const alt = zeichne(() => A.locButton(0, 0, { rows: ['k'], pal: { k: '#123456' } }, false));
  assert.deepStrictEqual(plain(alt.sprites), ['ui.knopf']);
  // Kartenkachel: großes Ortssymbol
  const k = zeichne(() => A.mapTile(0, 0, 48, 44, 'wald', PS.Loc.get('wald').icon, PS.Loc.get('wald'), false, []));
  assert.strictEqual(k.counts.nan, 0);
});

test('Tipp bei ausgewählter Figur im anderen Ort: ohne Personenleiste direkte Objektreaktion, mit ihr herreisen (hd-11)', () => {
  const { PS, S } = spiel();
  const reisen = orte(PS);
  const mama = PS.Sim.findChar(S, 'mama');
  const obj = S.objects.find((o) => PS.TYPES[o.type].use);
  obj.loc = 'probe:park'; S.selectedId = mama.id;
  PS.UI.showLocation('probe:park', { instant: true });
  let taps = 0;
  PS.on('objectTapped', (e) => { if (e.o === obj) taps++; });
  // hd-11: ohne Personenleiste (Eltern-Schalter aus) wie früher; mit ihr reist die Ausgewählte her und benutzt es
  PS.Settings.set('kern', 'personenleiste', false);
  PS.UI._tap({ kind: 'obj', e: obj }, { x: obj.x, y: 80 });
  assert.strictEqual(taps, 1);
  assert.strictEqual(mama.goal, null);
  PS.Settings.set('kern', 'personenleiste', true);
  PS.UI._tap({ kind: 'obj', e: obj }, { x: obj.x, y: 80 });
  assert.strictEqual(taps, 1, 'mit Leiste: Befehl statt Objektreaktion');
  assert.deepStrictEqual(reisen.slice(-1), [['mama', 'probe:park', true]], 'Mama reist zum Ding (vom Kind)');
});

test('Hochformat-Hinweis und schwarze Letterbox nehmen keinen Finger an', () => {
  const { PS } = spiel();
  PS.view.portrait = true;
  assert.ok(PS.UI.paused());
  assert.strictEqual(PS.UI.input.down(175, 70), false);
  PS.view.portrait = false;
  assert.strictEqual(PS.UI.input.down(-4, 70), false);
  assert.strictEqual(PS.UI.input.down(100, PS.view.H + 1), false);
  assert.strictEqual(PS.UI.input.down(170, 70), true);
  PS.UI.input.cancel();
});

test('Abbruch einer Ziehgeste oder Loslassen außerhalb: kein Drop, alte Position wiederhergestellt', () => {
  const { PS, S } = spiel();
  const mama = PS.Sim.findChar(S, 'mama'), papa = PS.Sim.findChar(S, 'papa');
  const a = PS.Art.charBox(mama), b = PS.Art.charBox(papa), at = [mama.x, mama.y, mama.level];
  let drops = 0;
  PS.on('charDropped', () => drops++);
  PS.UI.input.down((a.x0 + a.x1) / 2 - PS.view.camX, (a.y0 + a.y1) / 2);
  PS.UI.input.move((b.x0 + b.x1) / 2 - PS.view.camX, (b.y0 + b.y1) / 2);
  assert.strictEqual(mama.mode, 'held');
  PS.UI.input.cancel();
  assert.strictEqual(mama.mode, 'idle');
  assert.deepStrictEqual([mama.x, mama.y, mama.level], at);
  assert.strictEqual(drops, 0);
  const obj = PS.Sim.findObj(S, 'pflanze_unten') || S.objects.find((o) => PS.TYPES[o.type].movable && o.level === 0);
  const r = PS.Loc.of(obj).objRect(obj), old = [obj.x, obj.level];
  PS.UI.schloss(false);   // hd-7: Möbel nur mit offenem Möbel-Schloss (Standard zu)
  PS.UI.input.down(r.x + r.w / 2 - PS.view.camX, r.y + r.h / 2);
  PS.UI.input.move(200, 80);
  assert.ok(obj.held);
  PS.UI.input.up(-1, 150);
  assert.ok(!obj.held);
  assert.deepStrictEqual([obj.x, obj.level], old);
});

test('Bildtafel: wirkliche Blätterpfeile und keine falsche Kachel während sichtbarer Bewegung', () => {
  const { PS, S } = spiel(); const log = [];
  PS.UI.panel.open(tafel(PS, 26, log));
  PS.UI.draw(PS.Debug.countingContext(), S, PS.view);
  const p = PS.UI.layout().panel;
  tap(PS, p.pageNextX + 8, p.pageY + 8);
  assert.strictEqual(PS.UI.panel.state().page, 1);
  tap(PS, p.tilesX + 10, p.tileY + 10);
  assert.deepStrictEqual(log, []);
  PS.UI.update(0.25);
  tap(PS, p.tilesX + 10, p.tileY + 10);
  assert.deepStrictEqual(log, [['t12', 'zuhause']]);
});

test('Bildtafel: überzählige Reiter auf schmalem Raster bleiben erreichbar', () => {
  const { PS } = spiel(); PS.view.viewW = 288;
  const tabs = Array.from({ length: 20 }, () => ({ icon: 'house', items: [{ id: 'x', draw() {}, tap() {} }] }));
  PS.UI.panel.open({ id: 'probe:vieleTabs', tabs });
  const p = PS.UI.layout().panel;
  assert.ok(p.tabOverflow && p.tabNextX + 16 < p.closeX);
  tap(PS, p.tabNextX + 8, p.tabY + 8);
  tap(PS, p.tabsX + 8, p.tabY + 8);
  assert.ok(PS.UI.panel.state().tab > 0);
});

test('Überlappende Figuren: vorne gezeichnete gewinnt auch wenn hintere ausgewählt ist', () => {
  const { PS, S } = spiel();
  const a = S.chars[0], b = S.chars[1]; b.x = a.x; b.y = a.y; b.level = a.level;
  S.selectedId = a.id;
  assert.strictEqual(PS.UI.hitWorld(a.x, a.y - 8).e, b);
});

// hd-7: Der Familien-Kompass sind Reiter der Landkarte (0 Orte, 1 Familie, 2 Zusammen reisen); openCompass öffnet sie
// auf „Familie“
test('Familien-Reiter der Landkarte (Familien-Kompass): Porträt findet Figur und Auswahl startet Gruppenreise', () => {
  const { PS, S } = spiel(); orte(PS);
  const mama = S.chars[0]; mama.loc = 'probe:park';
  assert.ok(PS.UI.openCompass(S));
  assert.ok(PS.UI.panel.isOpen('kern:landkarte'));
  assert.strictEqual(PS.UI.panel.state().tab, 1, 'Reiter Familie');
  assert.ok(!PS.UI.layout().buttons.some((b) => b.id === 'kern:familienkompass'), 'kein eigener Knopf mehr');
  let p = PS.UI.layout().panel;
  tap(PS, p.tilesX + 8, p.tileY + 8);
  assert.strictEqual(PS.UI.loc(), 'probe:park');
  assert.strictEqual(S.selectedId, mama.id);
  assert.ok(!PS.UI.panel.isOpen());
  mama.loc = 'zuhause'; PS.UI.showLocation('zuhause', { instant: true });
  let trip = null;
  PS.Loc.travelGroup = (S2, ids, to, opts) => { trip = { ids: Array.from(ids), to, user: opts.fromUser }; return true; };
  assert.ok(PS.UI.openCompass(S)); p = PS.UI.layout().panel;
  tap(PS, p.tabsX + 48, p.tabY + 8);   // Reiter „Zusammen reisen“
  PS.UI.update(0.45);
  tap(PS, p.tilesX + 8, p.tileY + 8);
  assert.ok(PS.UI.panel.isOpen('kern:landkarte'));
  assert.ok(Array.isArray(PS.UI.karte().send), 'Orte im Schick-Modus für alle Gewählten');
  PS.UI.update(0.45); p = PS.UI.layout().panel;
  tap(PS, p.tilesX + 58, p.tileY + 8);
  assert.strictEqual(trip.to, 'probe:park');
  assert.ok(trip.ids.length >= 2 && trip.user);
});

test('Nahansicht: 2×-Projektion trifft Figur korrekt und erlaubt vertikales Schieben', () => {
  const { PS, S } = spiel();
  const mama = S.chars[0]; S.selectedId = mama.id;
  assert.ok(PS.UI.setZoom(true)); assert.strictEqual(PS.view.zoom, 2);
  const b = PS.Art.charBox(mama);
  const sx = ((b.x0 + b.x1) / 2 - Math.round(PS.view.camX)) * 2;
  const sy = ((b.y0 + b.y1) / 2 - Math.round(PS.view.zoomTop)) * 2;
  S.selectedId = null; tap(PS, sx, sy);
  assert.strictEqual(S.selectedId, mama.id);
  const oldTop = PS.view.zoomTop;
  let blank = null;
  for (let x = 30; x < PS.view.viewW - 20 && !blank; x += 8) for (let y = 35; y < 145; y += 8) {
    const h = PS.UI.hitWorld(x / 2 + Math.round(PS.view.camX), y / 2 + Math.round(PS.view.zoomTop));
    if (h.kind === 'bg') { blank = [x, y]; break; }
  }
  assert.ok(blank, 'freie Fläche zum Schieben');
  drag(PS, blank, [blank[0], blank[1] + 45]);
  assert.ok(PS.view.zoomTop < oldTop, 'Ansicht lässt sich nach oben schieben');
  orte(PS); PS.UI.showLocation('probe:park', { instant: true });
  assert.strictEqual(PS.view.zoom, 1, 'neuer Ort als Übersicht');
});

test('Lupe wechselt zwischen Übersicht, Spielansicht und Details, pro Ort mit eigenem Ausschnitt', () => {
  const { PS } = spiel(); orte(PS);
  const v = PS.view;
  const lupe = () => {
    const b = PS.UI.layout().buttons.find((e) => e.id === 'kern:nahansicht');
    tap(PS, b.x + 8, b.y + 8);
  };
  lupe(); assert.strictEqual(v.zoom, 1.5);
  PS.UI.centerWorld(322, 106);
  const saved = [v.camX, v.zoomTop];
  PS.UI.showLocation('probe:park'); assert.strictEqual(v.zoom, 1);
  PS.UI.showLocation('zuhause');
  assert.deepStrictEqual([v.zoom, v.camX, v.zoomTop], [1.5, ...saved]);
  lupe(); assert.strictEqual(v.zoom, 2);
  lupe(); assert.strictEqual(v.zoom, 1);
  assert.ok(PS.UI.setZoom(1.5));
  assert.ok(!PS.UI.setZoom(1.1));
  PS.UI.reset();
  assert.strictEqual(v.zoom, 1);
});

test('Flache Orte: Figur auswählen holt sie näher, 1,5× trifft, Schwenk und eigene Zoomwahl bleiben stehen', () => {
  const { PS, S } = spiel(); orte(PS);
  const park = PS.Loc.get('probe:park');
  park.levels = [park.levels[0]];
  const c = S.chars[0], v = PS.view;
  Object.assign(c, { loc: park.id, x: 180, y: 190 });
  PS.UI.showLocation(park.id);
  assert.strictEqual(v.zoom, 1);
  const touch = () => tap(PS, (c.x - Math.round(v.camX)) * v.zoom, (c.y - 10 - Math.round(v.zoomTop)) * v.zoom);
  touch(); assert.strictEqual(v.zoom, 1.5);
  S.selectedId = null; touch(); assert.strictEqual(S.selectedId, c.id);
  drag(PS, [280, 50], [70, 50]);
  const held = v.camX;
  for (let i = 0; i < 80; i++) PS.UI.update(0.1);
  assert.strictEqual(v.camX, held);
  PS.UI.setZoom(1);
  touch(); assert.strictEqual(v.zoom, 1);
  PS.UI.showLocation('zuhause');
  const child = S.chars[1];
  PS.UI._tap({ kind: 'char', e: child }, child);
  assert.strictEqual(v.zoom, 1, 'beide Etagen sichtbar');
});

test('Kamera zeigt die ganze Aktion und respektiert einen späteren eigenen Ausschnitt und Bedienmodi', () => {
  const { PS, S } = spiel([pack('miteinander', { ui: { modes: { 'miteinander:rad': { blocksWorld: true } } } })]);
  const v = PS.view, c = S.chars[0], o = S.objects.find((a) => a.id === 'radio');
  S.selectedId = c.id;
  PS.UI.setZoom(true);
  const r = PS.Loc.of(o).objRect(o);
  c.x = r.x + 5;
  v.camX = r.x + 3;
  PS.emit('objectUseStart', { S, c, o, fromUser: true });
  assert.ok(v.camX <= r.x && v.camX + v.viewW / 2 >= r.x + r.w);
  PS.UI.centerWorld(400, 90);
  const saved = [v.camX, v.zoomTop];
  assert.ok(PS.UI.pushMode('miteinander:rad'));
  assert.strictEqual(v.zoom, 1);
  PS.UI.popMode();
  assert.strictEqual(v.zoom, 2);
  PS.emit('objectUseStart', { S, c, o, fromUser: true });
  PS.UI.update(5);
  assert.deepStrictEqual([v.camX, v.zoomTop], saved);
});

test('Zwei Finger zoomen am Motiv, ohne Tipp oder versehentliches Ablegen', () => {
  const { PS, S } = spiel();
  const input = PS.UI.input, v = PS.view;
  const before = v.camX + 185;
  assert.ok(input.down(150, 90, 11)); assert.ok(input.down(220, 90, 12));
  input.move(260, 90, 12);
  assert.strictEqual(v.zoom, 1.5);
  assert.ok(Math.abs((before - v.camX) * 1.5 - 205) < 1);
  input.move(110, 90, 11);
  assert.strictEqual(v.zoom, 2);
  input.move(200, 90, 11);
  assert.strictEqual(v.zoom, 1);
  input.up(200, 90); input.up(260, 90);
  assert.strictEqual(S.selectedId, null);
  assert.strictEqual(PS.UI.carried(), null);
  const c = S.chars[0]; PS.UI.centerWorld(c.x, c.y);
  const x = c.x - v.camX, y = c.y - 10;
  input.down(x, y, 1); input.move(x + 24, y, 1);
  assert.strictEqual(PS.UI.carried().e, c);
  assert.strictEqual(input.down(x + 80, y, 2), false);
  input.cancel();
  assert.strictEqual(PS.UI.carried(), null);
});

test('Kachel-Ecke löst unabhängige Aktion aus: kein Kauf und Bildtafel bleibt offen', () => {
  const { PS } = spiel(); let corner = 0, normal = 0;
  PS.UI.panel.open({ id: 'probe:herz', tabs: [{ icon: 'house', items: [{ id: 'zeichen', draw() {}, cornerTap() { corner++; }, tap() { normal++; } }] }] });
  const p = PS.UI.layout().panel;
  tap(PS, p.tilesX + 40, p.tileY + 8);
  assert.strictEqual(corner, 1); assert.strictEqual(normal, 0); assert.ok(PS.UI.panel.isOpen());
  tap(PS, p.tilesX + 10, p.tileY + 20);
  assert.strictEqual(normal, 1); assert.ok(!PS.UI.panel.isOpen());
});

test('Bild-Einstieg pausiert die Welt, leitet keine Gesten durch und lässt sich überspringen', () => {
  const { PS, S } = spiel();
  let touched = 0; PS.on('worldTapped', () => touched++);
  assert.ok(PS.UI.startGuide()); assert.ok(PS.UI.paused());
  const g = PS.Debug.countingContext(); PS.UI.draw(g, S, PS.view);
  tap(PS, 150, 100); assert.strictEqual(touched, 0);
  // Guide liegt mittig bei 224×136; Weiter unten rechts, Schließen oben rechts.
  const gx = Math.round((PS.view.viewW - 224) / 2), gy = Math.round((PS.view.H - 136) / 2);
  tap(PS, gx + 204, gy + 114); assert.ok(PS.UI.paused());
  tap(PS, gx + 204, gy + 114); assert.ok(PS.UI.paused());
  tap(PS, gx + 204, gy + 20);
  assert.ok(!PS.UI.paused()); assert.strictEqual(PS.Settings.get('kern', 'einstieg'), false);
  assert.strictEqual(touched, 0);
});

test('Ein-Schritt-Rückgängig stellt nur den letzten echten Gegenstandsplatz wieder her', () => {
  const { PS, S } = spiel();
  PS.UI.schloss(false);   // hd-7: Möbel nur mit offenem Möbel-Schloss (Standard zu)
  const obj = PS.Sim.findObj(S, 'pflanze_unten') || S.objects.find((o) => PS.TYPES[o.type].movable && o.level === 0);
  const r = PS.Loc.of(obj).objRect(obj), old = [obj.loc || PS.Loc.home, obj.level, obj.x];
  drag(PS, [r.x + r.w / 2 - PS.view.camX, r.y + r.h / 2], [220, 95]);
  assert.notDeepStrictEqual([obj.loc || PS.Loc.home, obj.level, obj.x], old);
  const b = PS.UI.layout().buttons.find((it) => it.id === 'kern:zurueckstellen');
  assert.ok(b, 'Rückgängig nur nach Änderung sichtbar');
  const wasOn = obj.state.on; obj.state.on = !wasOn;
  tap(PS, b.x + 8, b.y + 8);
  assert.deepStrictEqual([obj.loc || PS.Loc.home, obj.level, obj.x], old);
  assert.strictEqual(obj.state.on, !wasOn, 'zwischenzeitliche Zustände nicht zurückdrehen');
  assert.ok(!PS.UI.layout().buttons.some((it) => it.id === 'kern:zurueckstellen'));
  assert.strictEqual(PS.UI.undoPlacement(), false);
});

test('Rückgängig erzeugt kein zuvor aus der Welt genommenes Objekt neu', () => {
  const { PS, S } = spiel();
  PS.UI.schloss(false);
  const obj = PS.Sim.findObj(S, 'pflanze_unten') || S.objects.find((o) => PS.TYPES[o.type].movable && o.level === 0);
  const r = PS.Loc.of(obj).objRect(obj);
  drag(PS, [r.x + r.w / 2 - PS.view.camX, r.y + r.h / 2], [220, 95]);
  assert.ok(PS.UI.layout().buttons.some((it) => it.id === 'kern:zurueckstellen'));
  PS.World.removeObject(S, obj.id, 'probe:kiste');
  const n = S.objects.length;
  assert.strictEqual(PS.UI.undoPlacement(), false);
  assert.strictEqual(S.objects.length, n);
  assert.ok(!S.objects.some((o) => o.id === obj.id));
});
