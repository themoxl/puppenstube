// Spielzeugkiste (plan/07 §1, Spur K): Kram-Regeln, Zusammenlegen, Grenze, Spielstand, Aufräumen morgens,
// Platz machen in addObject, Bildtafel und Ausräumen, Kind räumt ein, Elternmenü; dazu §5 (Ton-Entsperren, Umfärbe-
// Schlüssel). Probe-Packs statt echter Packs: Die Kerntests laufen nur mit den Kernpacks (test/helpers/kern.js).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const H = require('../helpers/kern');

const plain = (x) => JSON.parse(JSON.stringify(x));
const ding = (tags, extra) => Object.assign({ w: 8, h: 8, movable: true, tags: ['ding'].concat(tags || []),
  draw(x, y, w, h) { PS0().Art.R(x, y, w, h, '#e8604c'); } }, extra || {});
let cur = null;
const PS0 = () => cur;

// Probe: Kram aller Art, ein Park (Ort des Packs), ein Zimmer im Zuhause (Ortsgruppe zuhause), Filter aufraeumen
function probe(opts) {
  return {
    id: 'probe', version: 1, coreApi: 2, title: 'Probe',
    types: {
      'probe:ball': ding(['spielzeug'], { persist: ['on', 'v', 'itemData', 'farbe'], state: { farbe: 'rot' } }),
      'probe:apfel': ding(['essen']),
      'probe:paket': ding(['paket']),
      'probe:geschenk': ding(['geschenk']),
      'probe:fest': ding([], { kiste: false }),
      'probe:rahmen': { w: 10, h: 8, wall: 14, movable: true, kiste: true, tags: ['bild'], draw() {} },
      'probe:karte': ding(['karte']),
      'probe:krume': ding(['krume']),
      'probe:stuhl': { w: 6, h: 10, movable: true, tags: ['sitzen'], draw() {} },
      'probe:teddy': ding(['spielzeug'], { catalog: { price: 5 } }),          // gekauft (Katalogpreis)
      'probe:brotdose': ding(['essen'], { catalog: {} }),                     // Katalogding mit Tag essen
      'probe:riesenkuerbis': ding(['essen']),                                 // Ernte-Trophäe
    },
    items: { 'probe:ball': { objType: 'probe:ball', draw() {} } },
    placements: [{ id: 'probe:fester', type: 'probe:ball', loc: 'zuhause', level: 0, x: 500 }],
    locations: [
      { id: 'probe:park', width: 300, levels: [{ floorY: 190, walk: [6, 290] }] },
      { id: 'probe:zimmer', group: 'zuhause', width: 300, levels: [{ floorY: 190, walk: [6, 290] }] },
    ],
    filters: {
      aufraeumen(v, e) {
        if (opts && opts.seen) opts.seen.push(e.why);
        if (e.o.type === 'probe:karte') return false;
        if (e.o.type === 'probe:krume') return 'weg';
        return v;
      },
    },
  };
}
const FREMD = { id: 'fremd', version: 1, coreApi: 2, types: { 'fremd:ball': ding(['spielzeug']) } };

function spiel(opts) {
  opts = opts || {};
  const PS = H.load({ activate: false });
  cur = PS;
  for (const d of opts.defs || [probe(opts), FREMD]) PS.Packs.register(d);
  PS.Packs.activate({ strict: true });
  PS.U.seed(1);
  const S = opts.save ? PS.Save.apply(opts.save) : PS.Sim.newState();
  PS.state = S;
  return { PS, S };
}
const add = (PS, S, type, x, loc, extra) => PS.World.addObject(S, Object.assign({ type, loc: loc || 'zuhause', level: 0, x }, extra || {}));
const box = (S) => S.objects.find((o) => o.type === 'toybox');

test('Kerndaten: S.kiste im neuen Spiel, Grenze 60, Filter aufraeumen und Ereignisse kisteRein/kisteRaus', () => {
  const { PS, S } = spiel();
  assert.deepStrictEqual(plain(S.kiste), []);
  assert.strictEqual(PS.LIMITS.kiste, 60);
  assert.strictEqual(PS.LIMITS.kisteHart, 100);
  assert.strictEqual(PS.LIMITS.kisteN, 9);
  assert.ok(PS.Events.isFilter('aufraeumen'));
  assert.ok(PS.Events.isEvent('kisteRein') && PS.Events.isEvent('kisteRaus') && PS.Events.isEvent('kisteDrauf'));
  assert.strictEqual(PS.Events.TAKEOVER.kisteDrauf, true);
  for (const f of ['rein', 'raus', 'inhalt', 'anzahl', 'istKram', 'aufraeumen', 'platz']) assert.strictEqual(typeof PS.Kiste[f], 'function', f);
});

test('Kram-Regeln: ding oder kiste:true; Ausnahmen; Filter kiste/weg/false; Essen standardmäßig weg', () => {
  const seen = [];
  const { PS, S } = spiel({ seen });
  const K = PS.Kiste;
  const ball = add(PS, S, 'probe:ball', 40);
  assert.strictEqual(K.istKram(S, ball, 'morgen'), 'kiste');
  assert.strictEqual(K.istKram(S, add(PS, S, 'probe:apfel', 60)), 'weg', 'Essen: zurück in den Kühlschrank');
  assert.strictEqual(K.istKram(S, add(PS, S, 'probe:brotdose', 64)), 'kiste', 'Katalogding mit Tag essen: in die Kiste');
  assert.strictEqual(K.istKram(S, add(PS, S, 'probe:riesenkuerbis', 68)), 'kiste', 'Riesen-Ernte: in die Kiste');
  assert.strictEqual(K.istKram(S, add(PS, S, 'probe:rahmen', 80)), 'kiste', 'kiste: true ohne ding');
  for (const t of ['probe:paket', 'probe:geschenk', 'probe:fest', 'probe:stuhl']) assert.strictEqual(K.istKram(S, add(PS, S, t, 100)), false, t);
  assert.strictEqual(K.istKram(S, add(PS, S, 'probe:karte', 120)), false, 'Filter false: Pack kümmert sich');
  assert.strictEqual(K.istKram(S, add(PS, S, 'probe:krume', 140)), 'weg', 'Filter weg');
  assert.strictEqual(K.istKram(S, box(S)), false, 'Möbel sind kein Kram');
  assert.strictEqual(K.istKram(S, S.objects.find((o) => o.id === 'probe:fester')), false, 'feste Platzierung');
  // gehalten, im Fallen, benutzt, Ziel einer Figur, Mitfahrer
  ball.held = true; assert.strictEqual(K.istKram(S, ball), false); ball.held = false;
  ball.fallY = -4; assert.strictEqual(K.istKram(S, ball), false); ball.fallY = null;
  ball.occ = ['x']; assert.strictEqual(K.istKram(S, ball), false); ball.occ = null;
  const c = S.chars[0];
  c.goal = { type: 'use', objId: ball.id, slot: 0 }; assert.strictEqual(K.istKram(S, ball), false); c.goal = null;
  assert.strictEqual(K.istKram(S, ball), 'kiste');
  assert.ok(seen.includes('morgen') && seen.includes('kind'), 'why im Filter: ' + seen.join());
});

test('Zusammenlegen: gleicher Typ, gleiche Daten und gleicher Zustand → ein Eintrag mit n; neueste zuerst; n ≤ 9', () => {
  const { PS, S } = spiel();
  const K = PS.Kiste;
  const ev = [];
  PS.on('kisteRein', (e) => ev.push([e.eintrag.type, e.eintrag.n, e.von]));
  assert.ok(K.rein(S, add(PS, S, 'probe:ball', 40), 'kind'));
  assert.ok(K.rein(S, add(PS, S, 'probe:ball', 50), 'kind'));
  assert.ok(K.rein(S, add(PS, S, 'probe:ball', 60, null, { state: { farbe: 'blau' } }), 'kind'), 'anderer Zustand');
  assert.ok(K.rein(S, add(PS, S, 'probe:ball', 70, null, { state: { itemData: { name: 'Bello' } } }), 'kind'), 'andere Daten');
  assert.ok(K.rein(S, add(PS, S, 'probe:rahmen', 80), 'platz'));
  assert.strictEqual(K.rein(S, add(PS, S, 'probe:apfel', 90), 'kind'), false, 'Essen legt das Kind nicht in die Kiste');
  assert.strictEqual(K.rein(S, add(PS, S, 'probe:stuhl', 100), 'kind'), false, 'kein Kram');
  assert.deepStrictEqual(plain(S.kiste), [
    { type: 'probe:ball', n: 2, tag: 0 },
    { type: 'probe:ball', n: 1, tag: 0, state: { farbe: 'blau' } },
    { type: 'probe:ball', n: 1, tag: 0, data: { name: 'Bello' } },
    { type: 'probe:rahmen', n: 1, tag: 0 },
  ]);
  assert.deepStrictEqual(plain(K.inhalt(S).map((e) => [e.type, e.n])), [['probe:rahmen', 1], ['probe:ball', 1], ['probe:ball', 1], ['probe:ball', 2]]);
  assert.strictEqual(K.anzahl(S), 5);
  assert.deepStrictEqual(ev.map((x) => x[2]), ['kind', 'kind', 'kind', 'kind', 'platz']);
  assert.deepStrictEqual(ev[1], ['probe:ball', 2, 'kind']);
  // wieder hineinlegen: ans Ende (zuletzt), Tag aktualisiert
  S.day = 4;
  K.rein(S, add(PS, S, 'probe:ball', 40), 'kind');
  assert.deepStrictEqual(plain(S.kiste[S.kiste.length - 1]), { type: 'probe:ball', n: 3, tag: PS.Cal.day(S) });
  // höchstens 9 gleiche: der zehnte gleiche Ball geht still
  for (let i = 0; i < 8; i++) K.rein(S, add(PS, S, 'probe:ball', 40), 'kind');
  assert.strictEqual(S.kiste[S.kiste.length - 1].n, 9);
  assert.ok(K.rein(S, add(PS, S, 'probe:ball', 40), 'kind'), 'weggeräumt');
  assert.strictEqual(S.kiste[S.kiste.length - 1].n, 9, 'n bleibt 9');
  assert.ok(K.log().some((l) => /eins geht still/.test(l)), K.log().join(' | '));
});

test('Grenze: 60 verschiedene Einträge; zuerst fällt der älteste nicht gekaufte; nur Gekauftes bis 100', () => {
  const { PS, S } = spiel();
  const K = PS.Kiste;
  assert.strictEqual(K.gekauft(S, 'probe:teddy'), true, 'Katalogpreis > 0');
  assert.strictEqual(K.gekauft(S, 'probe:ball'), false);
  S.kiste = [{ type: 'probe:teddy', n: 1, tag: 0 }];
  for (let i = 0; i < 59; i++) S.kiste.push({ type: 'probe:ball', data: { i }, n: 3, tag: 0 });    // 60 Einträge, 178 Dinge
  K.rein(S, add(PS, S, 'probe:ball', 40, null, { state: { itemData: { i: 'neu' } } }), 'kind');
  assert.strictEqual(S.kiste.length, 60, 'Einträge zählen, nicht Dinge');
  assert.strictEqual(S.kiste[0].type, 'probe:teddy', 'Gekauftes bleibt');
  assert.ok(!S.kiste.some((e) => e.data && e.data.i === 0), 'der älteste nicht gekaufte fällt weg');
  assert.ok(S.kiste.every((e) => e.n <= 9));
  // nur Gekauftes: bis 100 Einträge, darüber fällt der älteste
  S.kiste = [];
  for (let i = 0; i < 99; i++) S.kiste.push({ type: 'probe:teddy', data: { i }, n: 1, tag: 0 });
  K.rein(S, add(PS, S, 'probe:teddy', 40, null, { state: { itemData: { i: 99 } } }), 'kind');
  assert.strictEqual(S.kiste.length, 100, 'gekauft: bis 100');
  K.rein(S, add(PS, S, 'probe:teddy', 40, null, { state: { itemData: { i: 100 } } }), 'kind');
  assert.strictEqual(S.kiste.length, 100);
  assert.deepStrictEqual(plain(S.kiste[0].data), { i: 1 }, 'über 100: der älteste fällt weg');
  // kommt ein nicht gekauftes dazu, fällt es (als ältestes nicht gekauftes) gleich wieder heraus, bis 60 erreicht sind
  K.rein(S, add(PS, S, 'probe:ball', 40), 'kind');
  assert.strictEqual(S.kiste.length, 100);
  assert.ok(!S.kiste.some((e) => e.type === 'probe:ball'));
  assert.ok(K.log().some((l) => /fällt weg/.test(l)), K.log().join(' | '));
});

test('Spielstand: Kiste hin und zurück gleich; unbekannter Typ bleibt unverändert und kommt mit dem Pack zurück', () => {
  const a = spiel();
  a.S.kiste = [{ type: 'probe:ball', n: 3, tag: 2 }, { type: 'fremd:ball', n: 2, tag: 5, data: { a: 1 }, state: { on: true } },
    { type: 'probe:rahmen', n: 1, tag: 7 }];
  const d1 = plain(a.PS.Save.serialize(a.S));
  assert.deepStrictEqual(d1.kiste, plain(a.S.kiste));
  // ohne das Pack fremd: Eintrag bleibt, wird nicht gezeigt
  const b = spiel({ defs: [probe()], save: d1 });
  assert.deepStrictEqual(plain(b.S.kiste), d1.kiste);
  assert.deepStrictEqual(plain(b.PS.Kiste.inhalt(b.S).map((e) => e.type)), ['probe:rahmen', 'probe:ball']);
  assert.strictEqual(b.PS.Kiste.anzahl(b.S), 4);
  // Kiste füllen bis zur Grenze: der fremde Eintrag bleibt liegen
  for (let i = 0; i < 70; i++) b.PS.Kiste.rein(b.S, add(b.PS, b.S, 'probe:ball', 40, null, { state: { itemData: { i } } }), 'kind');
  assert.ok(b.S.kiste.some((e) => e.type === 'fremd:ball' && e.n === 2), 'unbekannter Typ unangetastet');
  b.S.kiste = plain(d1.kiste);
  const d2 = plain(b.PS.Save.serialize(b.S));
  assert.deepStrictEqual(d2.kiste, d1.kiste, 'Speichern → Laden → Speichern gleich');
  // mit dem Pack wieder da
  const c = spiel({ save: d2 });
  assert.deepStrictEqual(plain(c.PS.Kiste.inhalt(c.S).map((e) => [e.type, e.n])), [['probe:rahmen', 1], ['fremd:ball', 2], ['probe:ball', 3]]);
  // alter Stand ohne kiste → []; Unsinn wird begrenzt
  const old = plain(d1); delete old.kiste;
  assert.deepStrictEqual(plain(spiel({ save: old }).S.kiste), []);
  const bad = plain(d1);
  bad.kiste = [{ type: 'probe:ball', n: 500, tag: -3 }, 'x', { n: 1 }, { type: '__proto__', n: 1 }, { type: 'probe:rahmen', n: 0.4, tag: 1.6, data: null }];
  assert.deepStrictEqual(plain(spiel({ save: bad }).S.kiste), [{ type: 'probe:ball', n: 9, tag: 0 }, { type: 'probe:rahmen', n: 1, tag: 2 }]);
  // mehr als 100 Einträge (nur Unsinn): die ältesten fallen weg; hin und zurück gleich
  const viel = plain(d1);
  viel.kiste = [];
  for (let i = 0; i < 130; i++) viel.kiste.push({ type: 'probe:teddy', data: { i }, n: 1, tag: 0 });
  const v = spiel({ save: viel });
  assert.strictEqual(v.S.kiste.length, 100);
  assert.deepStrictEqual(plain(v.S.kiste[0].data), { i: 30 });
  assert.deepStrictEqual(plain(v.PS.Save.serialize(v.S).kiste), plain(v.S.kiste));
});

test('Morgens: im Zuhause (mit Zimmern der Gruppe) bleiben die 8 neuesten, fremdes kommt von anderen Orten heim', () => {
  const { PS, S } = spiel();
  const ids = [];
  for (let i = 0; i < 7; i++) ids.push(add(PS, S, 'probe:ball', 30 + i * 12).id);
  for (let i = 0; i < 5; i++) ids.push(add(PS, S, i % 2 ? 'probe:rahmen' : 'probe:ball', 40 + i * 20, 'probe:zimmer').id);
  const apfel = add(PS, S, 'probe:apfel', 200);           // neuestes: bleibt
  const karte = add(PS, S, 'probe:karte', 210);           // Filter false: nie angefasst
  const eigen = add(PS, S, 'probe:ball', 50, 'probe:park');
  const fremd = add(PS, S, 'fremd:ball', 70, 'probe:park');
  const fremdApfel = add(PS, S, 'probe:apfel', 90, 'probe:park');    // eigenes Essen des Parks bleibt
  const raus = [];
  PS.on('kisteRein', (e) => raus.push(e.von));
  PS.emit('dayStart', { S, day: 1 });
  const left = S.objects.map((o) => o.id);
  const kept = ids.slice(-7).concat([apfel.id]);
  for (const id of kept) assert.ok(left.includes(id), 'bleibt: ' + id);
  for (const id of ids.slice(0, 5)) assert.ok(!left.includes(id), 'in der Kiste: ' + id);
  assert.ok(left.includes(karte.id) && left.includes(eigen.id) && left.includes(fremdApfel.id));
  assert.ok(!left.includes(fremd.id), 'fremdes vom Park kommt heim in die Kiste');
  assert.deepStrictEqual(plain(PS.Kiste.inhalt(S).map((e) => [e.type, e.n])), [['fremd:ball', 1], ['probe:ball', 5]]);
  assert.ok(raus.length === 6 && raus.every((v) => v === 'morgen'));
  // zweiter Morgen: nichts mehr zu tun
  assert.strictEqual(PS.Kiste.aufraeumen(S, 'morgen'), 0);
  // echter Tageswechsel über den Kalender
  for (let i = 0; i < 9; i++) add(PS, S, 'probe:ball', 30 + i * 8);
  S.clock = 0.97;
  PS.Time.sync(S);
  S.clock = 0.01;
  PS.Time.sync(S);
  assert.strictEqual(S.objects.filter((o) => PS.Loc.groupOf(o.loc || 'zuhause') === 'zuhause' && PS.Kiste.istKram(S, o)).length, 8);
});

test('Morgens: Kram vor oder auf der Kiste kommt zuerst hinein, auch wenn es zu den acht neuesten gehört', () => {
  const { PS, S } = spiel();
  const kiste = box(S);
  const weit = [];
  for (let i = 0; i < 10; i++) weit.push(add(PS, S, 'probe:ball', 30 + i * 9).id);
  const davor = add(PS, S, 'probe:ball', kiste.x + 4);                      // das neueste, direkt vor der Kiste
  const daneben = add(PS, S, 'probe:ball', kiste.x + 40);                   // daneben: bleibt
  const karte = add(PS, S, 'probe:karte', kiste.x + 2);                     // kein Kram: fasst der Kern nicht an
  PS.emit('dayStart', { S, day: 1 });
  const left = S.objects.map((o) => o.id);
  assert.ok(!left.includes(davor.id), 'vor der Kiste: in die Kiste');
  assert.ok(left.includes(daneben.id) && left.includes(karte.id));
  assert.deepStrictEqual(weit.filter((id) => left.includes(id)), weit.slice(-7), 'die übrigen 8 neuesten bleiben (7 + daneben)');
});

test('Bedienung: Ein Tipp auf die Kiste (samt Häufchen) gewinnt gegen ein kleines Ding davor; Doppeltipp holt nichts heraus', () => {
  const { PS, S } = spiel();
  const K = PS.Kiste, kiste = box(S), L = PS.Loc.get('zuhause');
  Object.assign(PS.view, { camX: 0, viewW: 352, H: 216, extra: 0 });
  PS.UI.reset();
  const scr = (x, y) => [x - PS.view.camX, y + (PS.view.extra || 0)];
  const tap = (x, y) => { const [sx, sy] = scr(x, y); PS.UI.input.down(sx, sy); PS.UI.input.up(sx, sy); };
  for (let i = 0; i < 3; i++) K.rein(S, add(PS, S, 'probe:ball', 40, null, { state: { itemData: { i } } }), 'kind');
  assert.ok(K.voll(S));
  const r = L.objRect(kiste);
  const ball = add(PS, S, 'probe:ball', kiste.x + 4);                      // liegt vor der Kiste, über ihr gezeichnet
  ball.state.farbe = 'rot';
  assert.strictEqual(PS.UI.hitWorld(r.x + 7, r.y + 6).e, ball, 'der Treffertest allein fände den Ball');
  tap(r.x + 7, r.y + 6);
  assert.ok(PS.UI.panel.isOpen('kern:kiste'), 'die Kiste geht auf');
  // Doppeltipp: der zweite Tipp an derselben Stelle (gleich danach) holt nichts heraus
  const n0 = K.anzahl(S), objs0 = S.objects.length;
  const geo = PS.UI.layout().panel;
  const [tx, ty] = [geo.tilesX + 20, geo.tileY + 20];
  PS.UI.input.down(tx, ty); PS.UI.input.up(tx, ty);
  assert.strictEqual(K.anzahl(S), n0, 'nichts herausgeholt');
  assert.strictEqual(S.objects.length, objs0);
  assert.ok(PS.UI.panel.isOpen('kern:kiste'), 'Tafel bleibt offen');
  PS.UI.update(0.45);
  PS.UI.input.down(tx, ty); PS.UI.input.up(tx, ty);
  assert.strictEqual(K.anzahl(S), n0 - 1, 'nach 0,4 s wirkt die Kachel');
  assert.ok(!PS.UI.panel.isOpen('kern:kiste'));
  // Häufchen oben: trifft die Kiste (8 px über dem Rechteck)
  PS.UI.update(1);
  ball.x = kiste.x + 60;
  tap(r.x + 8, r.y - 5);
  assert.ok(PS.UI.panel.isOpen('kern:kiste'), 'Tipp aufs Häufchen öffnet');
  PS.UI.panel.close();
  // Ziehen nimmt weiter das Ding vor der Kiste
  ball.x = kiste.x + 4;
  PS.UI.update(1);
  const [sx, sy] = scr(r.x + 7, r.y + 6);
  PS.UI.input.down(sx, sy);
  PS.UI.input.move(sx + 30, sy - 20);
  assert.strictEqual(PS.UI.carried() && PS.UI.carried().e, ball, 'Ziehen fasst den Ball');
  PS.UI.input.up(sx + 30, sy - 20);
});

test('addObject im vollen Zuhause macht Platz (ältestes Kram-Ding in die Kiste); ohne Kram und anderswo null', () => {
  const { PS, S } = spiel();
  const max = PS.LIMITS.objectsPerLoc;
  const n0 = S.objects.filter((o) => (o.loc || 'zuhause') === 'zuhause').length;
  const first = add(PS, S, 'probe:ball', 30);
  for (let i = n0 + 1; i < max; i++) add(PS, S, i % 3 ? 'probe:stuhl' : 'probe:ball', 30 + (i % 40) * 10);
  assert.strictEqual(S.objects.filter((o) => (o.loc || 'zuhause') === 'zuhause').length, max);
  const neu = add(PS, S, 'probe:stuhl', 300);
  assert.ok(neu, 'Kaufen bei vollem Haus klappt');
  assert.ok(!S.objects.includes(first), 'das älteste Kram-Ding ist in der Kiste');
  assert.deepStrictEqual(plain(S.kiste), [{ type: 'probe:ball', n: 1, tag: 0 }]);
  // nur noch Möbel: null
  for (const o of S.objects.slice()) if (PS.Kiste.istKram(S, o)) PS.World.removeObject(S, o.id);
  while (S.objects.filter((o) => (o.loc || 'zuhause') === 'zuhause').length < max) add(PS, S, 'probe:stuhl', 40);
  assert.strictEqual(add(PS, S, 'probe:stuhl', 300), null);
  // anderer Ort (Park) voll: wie bisher null, nichts kommt in die Kiste
  for (let i = 0; i < max; i++) add(PS, S, 'probe:ball', 10 + (i % 25) * 10, 'probe:park');
  const vorher = plain(S.kiste);
  assert.strictEqual(add(PS, S, 'probe:ball', 50, 'probe:park'), null);
  assert.deepStrictEqual(plain(S.kiste), vorher);
  // Zimmer der Zuhause-Gruppe: macht ebenfalls Platz
  for (let i = 0; i < max; i++) add(PS, S, 'probe:ball', 10 + (i % 25) * 10, 'probe:zimmer');
  assert.ok(add(PS, S, 'probe:stuhl', 50, 'probe:zimmer'));
});

test('Bildtafel: Kiste antippen öffnet kern:kiste (neueste zuerst, Perlen bei n > 1); Kachel → Ding hüpft neben die Kiste', () => {
  const { PS, S } = spiel();
  const K = PS.Kiste, kiste = box(S);
  PS.Sim.Cmd.tapObj(S, kiste);
  assert.ok(!PS.UI.panel.isOpen('kern:kiste'), 'leer: nur Deckel auf');
  assert.ok(kiste.state.open > 0);
  K.rein(S, add(PS, S, 'probe:ball', 40), 'kind');
  K.rein(S, add(PS, S, 'probe:ball', 50), 'kind');
  K.rein(S, add(PS, S, 'probe:rahmen', 60), 'kind');
  assert.ok(K.voll(S));
  PS.Sim.Cmd.tapObj(S, kiste);
  assert.ok(PS.UI.panel.isOpen('kern:kiste'));
  // Inhalt der Tafel (dieselbe Spezifikation, die zeigen öffnet)
  const spec = K._tafel(S, kiste);
  const items = spec.tabs[0].items;
  assert.strictEqual(items.length, 2);
  assert.ok(/probe:rahmen/.test(items[0].id) && /probe:ball/.test(items[1].id), 'neueste zuerst');
  assert.ok(!items[0].badge && typeof items[1].badge === 'function', 'Perlen nur bei n > 1');
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, { camX: 0, viewW: 320, H: 180 });
  items[1].draw(PS.Art, 10, 10, 48, 44);
  items[1].badge(PS.Art, 10, 10, 48, 44);
  assert.ok(cc.counts.fillRect + (cc.counts.drawImage || 0) > 0);
  // herausholen: Ball neben der Kiste, n − 1, kisteRaus
  const ev = [];
  PS.on('kisteRaus', (e) => ev.push(e.o.type));
  assert.strictEqual(items[1].tap(S), true);
  const ball = S.objects[S.objects.length - 1];
  assert.strictEqual(ball.type, 'probe:ball');
  assert.ok(Math.abs(ball.x - kiste.x) <= 16 + 8 + 44, 'neben der Kiste: ' + ball.x + ' / ' + kiste.x);
  assert.strictEqual(ball.level, kiste.level);
  assert.ok(ball.fallY != null, 'hüpft');
  assert.deepStrictEqual(ev, ['probe:ball']);
  assert.strictEqual(K.anzahl(S), 2);
  // Wandding: freie Wandstelle im selben Zimmer
  const rahmen = K.raus(S, 0, kiste);
  assert.ok(rahmen && rahmen.type === 'probe:rahmen' && rahmen.fallY == null);
  // Rest heraus über die Bedienung: Kachel antippen (Finger), die Tafel geht zu, das Ding hüpft
  PS.UI.panel.close();
  Object.assign(PS.view, { camX: 0, viewW: 352, H: 216, extra: 0 });
  PS.UI.reset();
  assert.ok(K.zeigen(S, kiste));
  const geo = PS.UI.layout().panel;
  assert.ok(geo, 'Tafel offen');
  const vorher = S.objects.length;
  PS.UI.input.down(geo.tilesX + 20, geo.tileY + 20);
  PS.UI.input.up(geo.tilesX + 20, geo.tileY + 20);
  assert.strictEqual(S.objects.length, vorher + 1, 'Kachel angetippt: ein Ding mehr');
  assert.ok(!PS.UI.panel.isOpen('kern:kiste'), 'Tafel zu');
  assert.ok(!K.voll(S));
  // überlebt Speichern und Laden
  const d = plain(PS.Save.serialize(S));
  const b = spiel({ save: d });
  assert.ok(b.S.objects.some((o) => o.id === ball.id && o.x === ball.x && o.type === 'probe:ball'));
  assert.deepStrictEqual(plain(b.S.kiste), []);
});

test('Ausräumen: Wandding ohne freie Wandstelle wackelt (Kachel liefert false), nichts geht verloren', () => {
  const { PS, S } = spiel();
  const K = PS.Kiste;
  S.kiste = [{ type: 'probe:rahmen', n: 1, tag: 0 }];
  const ort = { loc: 'probe:park', level: 0, x: 100 };
  for (let x = 0; x <= 290; x += 10) add(PS, S, 'probe:rahmen', x, 'probe:park');
  assert.strictEqual(K.raus(S, 0, ort), null);
  assert.deepStrictEqual(plain(S.kiste), [{ type: 'probe:rahmen', n: 1, tag: 0 }]);
});

test('Ausräumen: Wandding sucht erst im Zimmer der Kiste, dann in anderen Zimmern und auf anderen Ebenen', () => {
  const { PS, S } = spiel();
  const K = PS.Kiste, kiste = box(S), L = PS.Loc.get('zuhause');
  const room = L.roomAt(kiste.level, kiste.x + 8);
  assert.ok(room, 'die Kiste steht in einem Zimmer');
  for (let x = Math.ceil(room.x0); x <= room.x1 - 10; x += 10) {
    if (PS.World.isFree('zuhause', kiste.level, x, 10, S, null, 'probe:rahmen')) add(PS, S, 'probe:rahmen', x);
  }
  S.kiste = [{ type: 'probe:rahmen', n: 1, tag: 0 }];
  const o = K.raus(S, 0, kiste);
  assert.ok(o, 'ein freier Platz an einer anderen Wand');
  const r2 = L.roomAt(o.level, o.x + 5);
  assert.ok(!r2 || r2 !== room, 'nicht im vollen Zimmer: ' + o.level + '/' + o.x);
  assert.deepStrictEqual(plain(S.kiste), []);
});

test('Kind: Kram auf die Kiste ziehen legt ihn hinein (plopp, Kiste wackelt); Figur mit Kram in der Hand auch', () => {
  const { PS, S } = spiel();
  const kiste = box(S), L = PS.Loc.get('zuhause');
  const r = L.objRect(kiste);
  const ball = add(PS, S, 'probe:ball', kiste.x + 60);
  PS.Sim.Cmd.pickObj(S, ball);
  PS.Sim.Cmd.holdObj(S, ball, r.x + r.w / 2, r.y + 2);
  PS.Sim.Cmd.dropObj(S, ball, r.x + r.w / 2, r.y + 2);
  assert.ok(!S.objects.includes(ball), 'in der Kiste');
  assert.deepStrictEqual(plain(S.kiste), [{ type: 'probe:ball', n: 1, tag: 0 }]);
  assert.ok(kiste.state.wiggle > 0);
  // Möbel auf der Kiste: landet wie bisher
  const stuhl = add(PS, S, 'probe:stuhl', kiste.x + 60);
  PS.Sim.Cmd.pickObj(S, stuhl);
  PS.Sim.Cmd.holdObj(S, stuhl, r.x + r.w / 2, r.y + 2);
  PS.Sim.Cmd.dropObj(S, stuhl, r.x + r.w / 2, r.y + 2);
  assert.ok(S.objects.includes(stuhl));
  // kein Kistenkram (Filter false) auf der Kiste: hüpft daneben, die Kiste bleibt frei
  const karte = add(PS, S, 'probe:karte', kiste.x + 80);
  PS.Sim.Cmd.pickObj(S, karte);
  PS.Sim.Cmd.holdObj(S, karte, r.x + r.w / 2, r.y + 2);
  PS.Sim.Cmd.dropObj(S, karte, r.x + r.w / 2, r.y + 2);
  assert.ok(S.objects.includes(karte) && !karte.held);
  assert.ok(karte.x + 8 <= kiste.x || karte.x >= kiste.x + 16, 'neben der Kiste: ' + karte.x + ' / ' + kiste.x);
  // ein Pack übernimmt (kisteDrauf): das Ding ist weg, die Kiste macht plopp
  const drauf = [];
  PS.on('kisteDrauf', (e) => { drauf.push(e.o.type); if (e.o.type === 'probe:krume') { PS.World.removeObject(e.S, e.o.id); e.handled = true; } });
  const krume = add(PS, S, 'probe:krume', kiste.x + 80);
  kiste.state.wiggle = 0;
  PS.Sim.Cmd.pickObj(S, krume);
  PS.Sim.Cmd.holdObj(S, krume, r.x + r.w / 2, r.y + 2);
  PS.Sim.Cmd.dropObj(S, krume, r.x + r.w / 2, r.y + 2);
  assert.ok(!S.objects.includes(krume));
  assert.ok(kiste.state.wiggle > 0);
  assert.deepStrictEqual(drauf, ['probe:krume']);
  // Figur mit Ball in der Hand
  const c = S.chars.find((x) => PS.Sim.give(S, x, 'probe:ball', { data: { name: 'Hops' } }));
  assert.ok(c, 'eine Figur bekommt den Ball');
  PS.Sim.Cmd.pickUp(S, c);
  PS.Sim.Cmd.hold(S, c, r.x + r.w / 2, r.y + 2);
  PS.Sim.Cmd.drop(S, c, r.x + r.w / 2, r.y + 2);
  assert.strictEqual(c.item, null, 'Hand leer');
  assert.deepStrictEqual(plain(PS.Kiste.inhalt(S).map((e) => [e.type, e.data || null, e.n])), [['probe:ball', { name: 'Hops' }, 1], ['probe:ball', null, 1]]);
});

test('Elternmenü: „Kram in die Spielzeugkiste“ räumt alles Kram ein (auch die acht neuesten) und sagt, wie viel', () => {
  const { PS, S } = spiel();
  const it = PS.Eltern.model().items.find((i) => i.id === 'kern:kiste');
  assert.ok(it && it.label === 'Kram in die Spielzeugkiste');
  for (let i = 0; i < 11; i++) add(PS, S, 'probe:ball', 30 + i * 9, null, { state: { itemData: { i } } });
  assert.strictEqual(PS.Eltern.act('kern:kiste'), '11 Dinge in die Spielzeugkiste geräumt.');
  assert.deepStrictEqual(plain(S.objects.filter((o) => PS.Kiste.istKram(S, o, 'eltern')).map((o) => o.id)), [], 'nichts liegt mehr herum');
  add(PS, S, 'probe:ball', 30);
  assert.strictEqual(PS.Eltern.act('kern:kiste'), '1 Ding in die Spielzeugkiste geräumt.');
  assert.strictEqual(PS.Eltern.act('kern:kiste'), 'Es liegt nichts herum.');
  add(PS, S, 'probe:apfel', 30);
  assert.strictEqual(PS.Eltern.act('kern:kiste'), 'Jetzt liegt nichts mehr herum.', 'nur Essen weggeräumt');
});

test('Häufchen: toybox zeigt toybox.voll, solange etwas Zeigbares in der Kiste liegt', () => {
  const { PS, S } = spiel();
  const kiste = box(S), t = PS.R.types.toybox;
  assert.strictEqual(t.sprite(kiste, S), 'toybox.zu');
  S.kiste = [{ type: 'gibtsnicht:ding', n: 1, tag: 0 }];
  assert.strictEqual(t.sprite(kiste, S), 'toybox.zu', 'unbekannter Typ zählt nicht');
  S.kiste.push({ type: 'probe:ball', n: 1, tag: 0 });
  assert.strictEqual(t.sprite(kiste, S), 'toybox.voll');
  kiste.state.open = 1;
  assert.strictEqual(t.sprite(kiste, S), 'toybox.offen');
  assert.ok(t.spriteStates.includes('voll') && PS.Sprites.has('toybox.voll') && PS.Sprites.has('icon.kiste'));
});

test('Hin und zurück mit vollem Spiel (Harness): gleich, Invarianten ok', () => {
  const g = H.game({ seed: 2 });
  g.S.kiste = [{ type: 'toybox', n: 1, tag: 0 }];   // Unsinn, aber zeigbar: bleibt, wie es ist
  g.run(5).check();
  g.roundtrip();
});

// ---------------------------------------------------------------------------
// §5: Ton-Entsperren und Umfärbe-Schlüssel
test('Ton: unlock() legt höchstens ein wartendes stummes Entsperr-Sample an', () => {
  let made = 0, live = 0;
  const node = () => ({ connect() {}, disconnect() {}, gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} },
    frequency: { value: 0 }, Q: { value: 0 }, threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 }, attack: { value: 0 }, release: { value: 0 } });
  class FakeAC {
    constructor() { this.state = 'suspended'; this.currentTime = 0; this.sampleRate = 22050; this.destination = node(); }
    resume() { return { catch() {} }; }
    createGain() { return node(); }
    createBiquadFilter() { return node(); }
    createDynamicsCompressor() { return node(); }
    createBuffer() { return { getChannelData: () => new Float32Array(1) }; }
    createBufferSource() {
      made++;
      const s = node();
      s.start = () => { live++; s.started = true; };
      s.stop = () => { if (s.started && !s.stopped) { s.stopped = true; live--; } };
      return s;
    }
  }
  const ctx = vm.createContext({ AudioContext: FakeAC, console, setTimeout, clearTimeout, Float32Array, Math });
  vm.runInContext('var PS = globalThis.PS = {};', ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'core', '30-audio.js'), 'utf8'), ctx);
  const A = ctx.PS.audio;
  for (let i = 0; i < 50; i++) A.unlock();
  assert.strictEqual(made, 50);
  assert.strictEqual(live, 1, 'nur das letzte Sample wartet');
  assert.strictEqual(A._unlockPending(), 1);
});

test('Umfärbe-Schlüssel (defs) begrenzt (LRU 400); was gezeichnet wird, bleibt', () => {
  const PS = H.load();
  const Sp = PS.Sprites;
  const keep = Sp.recolor('fig.kopf.k10', { '#f6d0b1': '#8d5524' });
  const keys = [];
  for (let i = 0; i < 1000; i++) {
    const c = '#' + (0x100000 + i * 7919).toString(16).slice(-6);
    keys.push(Sp.recolor('probe.gruppe' + (i % 3), { '#ff0000': c }));
    if (i % 50 === 0) Sp.recolor('fig.kopf.k10', { '#f6d0b1': '#8d5524' });   // benutzt: bleibt frisch
  }
  const st = Sp.stats();
  assert.ok(st.recolorDefs <= 400, 'defs: ' + st.recolorDefs);
  assert.ok(st.recolor <= 160, 'Varianten: ' + st.recolor);
  assert.strictEqual(Sp.recolor('fig.kopf.k10', { '#f6d0b1': '#8d5524' }), keep);
  assert.strictEqual(new Set(keys).size, 1000);
});
