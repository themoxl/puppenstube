// Landkarte statt Ortsleiste (plan/09, Spur O): großer Knopf unten links (Tippziel ≥ 48 CSS-px in drei Ansichten), keine
// Ortsleiste ohne Eltern-Einstellung, Karte öffnen, Reisen über die Kachel (Gruppen: nach Hause, reihum in die
// Unterorte, Kamera je Ort), wer ist wo (Köpfe, Plus mit Perlen, Pfötchen, angezeigter Ort gelb), Haus-Abzeichen
// unterwegs, Figur oder Tier auf den Knopf ziehen (Schick-Modus), Wackeln, nicht auf dem Startbildschirm und nicht
// beim Gründen. Die Finger kommen ohne DOM über PS.UI.input.down/move/up in logischen Bildschirmkoordinaten.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');
const HA = require('../helpers/harness');

const plain = (x) => JSON.parse(JSON.stringify(x));
const VIEW = { viewW: 352, H: 216, extra: 0, scale: 1, offX: 0, offY: 0 };
const KARTE = 'kern:landkarte';
const pack = (id, extra) => Object.assign({ id, version: 1, coreApi: 1 }, extra);
const tap = (PS, x, y) => { PS.UI.input.down(x, y); PS.UI.input.up(x, y); };
function drag(PS, from, to, steps) {
  PS.UI.input.down(from[0], from[1]);
  const n = steps || 10;
  for (let i = 1; i <= n; i++) PS.UI.input.move(from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n);
  PS.UI.input.up(to[0], to[1]);
}
const mitte = (k) => [k.x + k.w / 2, k.y + k.h / 2];
const tapKarte = (PS) => tap(PS, ...mitte(PS.UI.layout().karte));
// Kachel der offenen Karte (Seite 0) antippen; per Finger geöffnet zählen Kacheln erst nach 0,4 s (Doppeltipp)
function tapKachel(PS, key) {
  PS.UI.update(0.45);
  const keys = PS.UI.karte().tiles.map((t) => t.key), i = keys.indexOf(key), p = PS.UI.layout().panel;
  assert.ok(i >= 0 && i < p.per, 'Kachel ' + key + ' auf Seite 0');
  tap(PS, p.tilesX + (i % p.cols) * 50 + 24, p.tileY + Math.floor(i / p.cols) * 46 + 22);
}
const greif = (PS, c) => { const b = PS.Art.charBox(c); return [(b.x0 + b.x1) / 2 - PS.view.camX, (b.y0 + b.y1) / 2 + (PS.view.extra || 0)]; };

// Spiel mit Test-Packs, Ansicht wie ein 4:3-Tablet (logisch, scale 1)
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
// Spiel mit allen Packs und ihren Bildern (Köpfe, Kartenknopf, Abzeichen als Frames)
function welt() {
  const g = HA.game({ packs: 'all', seed: 1 });
  g.PS.state = g.S;
  Object.assign(g.PS.view, VIEW);
  g.PS.UI.reset();
  return g;
}
function zeichne(PS, S) {
  const cc = PS.Debug.countingContext({ log: true, sprites: true });
  PS.Art.begin(cc, PS.view);
  PS.UI.draw(cc, S || PS.state, PS.view);
  return cc;
}

// Orte wie in ui.test.js: zuhause mit Keller und Dachboden (eine Gruppe), dazu ein Park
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

// Ansichten wie PS.Main.resize sie rechnet (samt Ortsleiste, falls an)
const SCREENS = { '1280x800': [1280, 800], '1024x768': [1024, 768], '844x390': [844, 390] };
function ansicht(PS, w, h) {
  const fit = PS.UI.fitW(PS.Loc.get(PS.UI.loc()) || PS.Loc.get()), aspect = w / h;
  let hh = PS.H;
  if (Math.round(hh * aspect) < fit) hh = Math.min(PS.MAX_H, Math.ceil(fit / aspect));
  const viewW = PS.U.clamp(Math.round(hh * aspect), PS.MIN_VIEW_W, PS.MAX_VIEW_W);
  Object.assign(PS.view, { viewW, H: hh, extra: hh - PS.H, scale: Math.min(w / viewW, h / hh), offX: 0, offY: 0 });
  PS.UI.focus();
  return PS.view;
}

test('Knopf Landkarte: ab 2 Orten ganz unten links, groß, Tippziel ≥ 48 CSS-px in drei Ansichten; keine Ortsleiste', () => {
  const kiste = { id: 'einrichten:kiste', slot: 'unten-links', icon: 'house', press() {} };
  const { PS } = spiel([pack('einrichten', { ui: { buttons: [kiste] } })]);
  assert.strictEqual(PS.UI.layout().karte, null, 'ein Ort: kein Knopf');
  assert.strictEqual(PS.UI.openMap(), false, 'ein Ort: keine Karte');
  assert.strictEqual(PS.UI.layout().buttons.find((b) => b.id === 'einrichten:kiste').x, 5, 'Pack-Knöpfe wie bisher');
  orte(PS);
  assert.strictEqual(PS.UI.fitW(PS.Loc.get('zuhause')), PS.FIT_W, 'ohne Leiste gewinnt die Ansicht die 26 px zurück');
  for (const [name, [w, h]] of Object.entries(SCREENS)) {
    const V = ansicht(PS, w, h);
    const L = PS.UI.layout(), k = L.karte;
    assert.ok(k, name + ': Knopf da');
    assert.deepStrictEqual(plain(L.bar), [], name + ': keine Ortsleiste');
    assert.ok(k.x <= 4 && k.y + k.h <= V.H - 1, name + ': ganz unten links');
    assert.ok(k.y > 190 + V.extra, name + ': unter dem Boden (y 190), über ihm liegt nichts unter dem Knopf');
    assert.ok(k.w > 16 && k.h > 17, 'größer als die anderen Knöpfe (16×17)');
    const hw = (k.hit.x1 - k.hit.x0) * V.scale, hh = (k.hit.y1 - k.hit.y0) * V.scale;
    assert.ok(hw >= 48 && hh >= 48, name + ': Tippziel ' + hw.toFixed(1) + '×' + hh.toFixed(1) + ' CSS-px');
    assert.ok(k.hit.x0 >= 0 && k.hit.y1 <= V.H, name + ': Trefferfläche im Bild');
    const b = L.buttons.find((x) => x.id === 'einrichten:kiste');
    assert.ok(b.x - 2 > k.hit.x1 && b.y === V.H - 21, name + ': Kiste rechts daneben, Trefferflächen getrennt');
    assert.deepStrictEqual(plain(L.buttons.filter((x) => x.id === KARTE).map((x) => [x.x, x.y])), [[k.x, k.y]]);
    // Ecken der Trefferfläche: auf, zu
    tap(PS, k.hit.x0, k.hit.y0);
    assert.ok(PS.UI.panel.isOpen(KARTE), name + ': obere linke Ecke öffnet');
    const p = PS.UI.layout().panel;
    assert.ok(p.y + p.h <= k.y, name + ': Bildtafel liegt über dem Knopf, nicht darauf');
    tap(PS, k.hit.x1, k.hit.y1);
    assert.ok(!PS.UI.panel.isOpen(), name + ': untere rechte Ecke schließt');
  }
});

test('Eltern: „Ortsleiste links zeigen“ (Standard aus) bringt die Leiste zurück, mit kleinen Köpfen statt Punkten', () => {
  const g = welt();
  const PS = g.PS;
  const def = PS.Eltern.model().settings.find((s) => s.pack === 'kern' && s.key === 'ortsleiste');
  assert.deepStrictEqual(plain([def.label, def.type, def.value]), ['Ortsleiste links zeigen', 'toggle', false]);
  assert.deepStrictEqual(plain(PS.UI.layout().bar), [], 'Standard: keine Leiste');
  assert.strictEqual(PS.UI.karte().bar, false);
  assert.strictEqual(PS.UI.fitW(PS.Loc.get('zuhause')), 352);
  assert.strictEqual(PS.Eltern.set('kern', 'ortsleiste', true), 'Ortsleiste links zeigen: an.');
  const bar = PS.UI.layout().bar;
  assert.ok(bar.length >= 3 && bar[0].key === 'zuhause', 'Leiste da, Zuhause zuerst');
  assert.strictEqual(PS.UI.fitW(PS.Loc.get('zuhause')), 352 + 26, 'Ansicht wieder um die Leiste breiter');
  assert.ok(PS.UI.layout().karte, 'der Knopf Landkarte bleibt');
  // neben dem Haus-Knopf die Köpfe von Mama, Papa und Kind, keine 2×2-Punkte mehr links
  const cc = zeichne(PS, g.S);
  const home = g.S.chars.filter((c) => (c.loc || 'zuhause') === 'zuhause').length;
  assert.ok(home >= 3);
  assert.ok(cc.sprites.filter((n) => /^fig\.kopf\./.test(n)).length >= home, 'Köpfe: ' + cc.sprites.join(','));
  const punkte = cc.log.filter((l) => { const a = l.split(','); return a.length === 6 && +a[0] < 30 && a[2] === '2' && a[3] === '2'; });
  assert.deepStrictEqual(plain(punkte), [], 'keine Hemdfarben-Punkte');
  assert.strictEqual(PS.Eltern.set('kern', 'ortsleiste', false), 'Ortsleiste links zeigen: aus.');
  assert.deepStrictEqual(plain(PS.UI.layout().bar), []);
});

test('Karte öffnen und schließen: Knopf antippen, gelb solange offen, Zuhause immer die erste Kachel, alle Gruppen', () => {
  const g = welt();
  const PS = g.PS;
  tapKarte(PS);
  assert.ok(PS.UI.panel.isOpen(KARTE));
  const st = PS.UI.karte();
  assert.ok(st.open && st.send === null);
  assert.strictEqual(st.tiles[0].key, 'zuhause', 'Zuhause zuerst');
  const gruppen = new Set(PS.Loc.list().map((l) => { const L = PS.Loc.get(typeof l === 'string' ? l : l.id); return L.group || L.id; }));
  assert.deepStrictEqual(plain(st.tiles.map((t) => t.key)).sort(), [...gruppen].sort(), 'je Ortsgruppe eine Kachel');
  assert.ok(zeichne(PS, g.S).sprites.indexOf('ui.knopf.gross.aktiv') >= 0, 'Knopf gelb, solange die Karte offen ist');
  tapKarte(PS);
  assert.ok(!PS.UI.panel.isOpen(), 'erneut tippen schließt');
  assert.ok(zeichne(PS, g.S).sprites.indexOf('ui.knopf.gross') >= 0, 'wieder creme');
  // auch mit einem Zuhause, das nach order weiter hinten stünde
  const L0 = PS.Loc.get('zuhause'), get = PS.Loc.get, list = PS.Loc.list;
  PS.Loc.get = (id) => (id === 'zuhause' || id == null ? Object.assign({}, L0, { order: 999 }) : get(id));
  PS.Loc.list = () => list().concat(['zuhause']).slice(1);   // andere Reihenfolge erzwingt neue Gruppen
  PS.UI.openMap();
  assert.strictEqual(PS.UI.karte().tiles[0].key, 'zuhause');
});

test('Reisen über die Kachel: Ort zeigen; Gruppe: aus dem Unterort nach Hause, vom Hauptort reihum; Kamera je Ort', () => {
  const { PS, S } = spiel();
  orte(PS);
  const views = [];
  PS.on('viewChanged', (e) => views.push(e.loc));
  tapKarte(PS);
  tapKachel(PS, 'probe:park');
  assert.ok(!PS.UI.panel.isOpen(), 'nach dem Antippen geht die Karte zu');
  assert.strictEqual(PS.UI.loc(), 'probe:park');
  assert.strictEqual(S._viewLoc, 'probe:park');
  assert.strictEqual(PS.view.camX, 210 - 352 / 2, 'Kamera mittig auf den Ort (focusX), ohne Leiste');
  PS.view.camX = 50;
  tapKarte(PS);
  tapKachel(PS, 'zuhause');
  assert.strictEqual(PS.UI.loc(), 'zuhause', 'Gruppe: zuerst der Hauptort');
  assert.strictEqual(PS.UI.karte().away, false);
  tapKarte(PS);
  tapKachel(PS, 'zuhause');
  assert.strictEqual(PS.UI.loc(), 'probe:keller', 'vom Hauptort in den ersten Unterort');
  tapKarte(PS);
  tapKachel(PS, 'zuhause');
  assert.strictEqual(PS.UI.loc(), 'zuhause', 'aus dem Unterort nach Hause');
  tapKarte(PS);
  tapKachel(PS, 'zuhause');
  assert.strictEqual(PS.UI.loc(), 'probe:dachboden', 'reihum: der nächste Unterort');
  tapKarte(PS);
  tapKachel(PS, 'probe:park');
  assert.strictEqual(PS.view.camX, 50, 'jeder Ort merkt sich seine Kamera');
  assert.deepStrictEqual(views, ['probe:park', 'zuhause', 'probe:keller', 'zuhause', 'probe:dachboden', 'probe:park']);
});

test('Wer ist wo: Köpfe je Ort (Bewohner, nicht unterwegs), mehr als 4 mit Plus und Perlen, Tiere als Pfötchen, hier gelb', () => {
  const g = welt();
  const { PS, S } = g;
  const kind = S.chars.find((c) => c.id === 'kind'), mama = S.chars.find((c) => c.id === 'mama');
  kind.loc = 'zoo';
  PS.UI.openMap();
  let t = PS.UI.karte().tiles;
  const at = (key) => t.find((x) => x.key === key);
  assert.deepStrictEqual(plain(at('zoo').heads), ['kind']);
  assert.ok(at('zuhause').heads.indexOf('mama') >= 0 && at('zuhause').heads.indexOf('kind') < 0);
  assert.strictEqual(at('zuhause').pets, 1, 'die Katze');
  assert.strictEqual(at('zoo').pets, 0);
  assert.ok(at('zuhause').here && !at('zoo').here, 'zu sehen ist das Zuhause');
  // unterwegs zählt nicht, Gäste (ohne Zuhause) auch nicht
  mama.mode = 'travel';
  const gast = PS.Life.spawn(S, { stage: 'kind', home: null }, { loc: 'zoo', level: 0, x: 100 });
  assert.ok(gast, 'Gast im Zoo');
  t = PS.UI.karte().tiles;
  assert.ok(at('zuhause').heads.indexOf('mama') < 0, 'Mama ist unterwegs');
  assert.deepStrictEqual(plain(at('zoo').heads), ['kind'], 'Gäste ohne Kopf');
  mama.mode = 'idle';
  // Zeichnen: im Zoo ein Kopf, zu Hause Köpfe und ein Pfötchen, gelber Rahmen nur um die erste Kachel (Zuhause)
  const cc = zeichne(PS, S);
  assert.ok(cc.sprites.indexOf('ui.landkarte.pfote') >= 0, 'Pfötchen');
  const p = PS.UI.layout().panel;
  const gelb = cc.log.filter((l) => /,#f7d354,/.test(l)).map((l) => l.split(',').map(Number));
  assert.ok(gelb.length >= 4, 'Rahmen gezeichnet');
  assert.ok(gelb.every((r) => r[0] >= p.tilesX - 1 && r[0] < p.tilesX + 48 && r[1] >= p.tileY - 1 && r[1] < p.tileY + 44),
    'gelb nur um die Kachel des angezeigten Ortes');
  const koepfe = cc.sprites.filter((n) => /^fig\.kopf\./.test(n)).length;
  const sollen = PS.UI.karte().tiles.slice(0, p.per).reduce((n, x) => n + Math.min(4, x.heads.length), 0);
  assert.strictEqual(koepfe, sollen, 'je Figur ein Kopf (höchstens 4 je Kachel)');
  // mehr als 4 an einem Ort: 4 Köpfe und Plus mit Perlen (keine Ziffer)
  for (let i = 0; i < 3; i++) assert.ok(PS.Life.spawn(S, { stage: 'erwachsen', home: 'zuhause' }, { loc: 'zoo', level: 0, x: 120 + i * 20 }));
  const zoo = PS.UI.karte().tiles.find((x) => x.key === 'zoo');
  assert.strictEqual(zoo.heads.length, 4);
  for (let i = 0; i < 2; i++) assert.ok(PS.Life.spawn(S, { stage: 'kind', home: 'zuhause' }, { loc: 'zoo', level: 0, x: 200 + i * 20 }));
  assert.strictEqual(PS.UI.karte().tiles.find((x) => x.key === 'zoo').heads.length, 6);
  const cc2 = zeichne(PS, S);
  const perlen = cc2.log.filter((l) => /,3,3,#(e8604c|f2b33d),/.test(l));
  assert.strictEqual(perlen.length, 2, 'zwei Perlen für die zwei, die nicht als Kopf passen');
});

test('Unterwegs: Haus-Abzeichen am Knopf, sobald ein Ort außerhalb von Zuhause zu sehen ist (nicht im Unterort), in der Hausfarbe', () => {
  const g = welt();
  const { PS, S } = g;
  const hatAbzeichen = () => zeichne(PS, S).sprites.indexOf('ui.landkarte.abzeichen') >= 0;
  assert.strictEqual(PS.UI.karte().away, false);
  assert.ok(!hatAbzeichen(), 'zu Hause kein Abzeichen');
  PS.UI.showLocation('ausbau:keller', { instant: true });
  assert.ok(!PS.UI.karte().away && !hatAbzeichen(), 'der Keller gehört zum Zuhause');
  PS.UI.showLocation('zoo', { instant: true });
  assert.strictEqual(PS.UI.karte().away, true);
  let cc = zeichne(PS, S);
  const i = cc.sprites.indexOf('ui.landkarte.abzeichen');
  assert.ok(i >= 0, 'unterwegs: Abzeichen');
  assert.strictEqual(cc.sprites[i + 1], 'ui.ort.zuhause', 'darauf das Haus des Spiels');
  // Hausfarbe: das Haus auf dem Abzeichen und auf der Kachel Zuhause umgefärbt
  assert.ok(PS.Packs.api('grundhaus').setzeHausfarbe(S, 1));
  cc = zeichne(PS, S);
  const zeile = cc.log.find((l) => / ui\.ort\.zuhause /.test(l));
  assert.match(zeile, /ui\.ort\.zuhause\|/, 'Umfärbe-Schlüssel am Haus: ' + zeile);
  PS.UI.openMap();
  const kachel = zeichne(PS, S);
  assert.strictEqual(kachel.counts.nan, 0);
  // Nach Hause = Landkarte → Zuhause
  PS.UI.panel.close();
  tapKarte(PS);
  tapKachel(PS, 'zuhause');
  assert.strictEqual(PS.UI.loc(), 'zuhause');
  assert.ok(!hatAbzeichen(), 'wieder zu Hause');
});

test('Figur auf den Knopf ziehen: Karte im Schick-Modus, Kachel → sie reist hin, Ansicht folgt bei der Ankunft', () => {
  const { PS, S } = spiel();
  const trips = orte(PS);
  const papa = PS.Sim.findChar(S, 'papa');
  const k = PS.UI.layout().karte;
  drag(PS, greif(PS, papa), mitte(k));
  assert.ok(PS.UI.panel.isOpen(KARTE), 'Karte offen zum Wählen');
  assert.strictEqual(PS.UI.karte().send, 'papa');
  assert.notStrictEqual(papa.mode, 'held', 'Papa hängt nicht mehr am Finger');
  // Papa steht schon zu Hause: die Kachel wackelt, die Karte bleibt offen
  tapKachel(PS, 'zuhause');
  assert.deepStrictEqual(trips, []);
  assert.ok(PS.UI.panel.isOpen(KARTE));
  tapKachel(PS, 'probe:park');
  assert.deepStrictEqual(trips, [['papa', 'probe:park', true]]);
  assert.ok(!PS.UI.panel.isOpen());
  assert.strictEqual(PS.UI.loc(), 'zuhause', 'Ansicht folgt erst bei der Ankunft');
  PS.emit('locationEnter', { S, e: papa, from: 'zuhause', to: 'probe:park' });
  assert.strictEqual(PS.UI.loc(), 'probe:park');
  // aus einem Unterort holt die Kachel der eigenen Gruppe heim
  trips.length = 0;
  papa.loc = 'probe:keller';
  PS.UI.showLocation('probe:keller', { instant: true });
  drag(PS, greif(PS, papa), mitte(PS.UI.layout().karte));
  tapKachel(PS, 'zuhause');
  assert.deepStrictEqual(trips, [['papa', 'zuhause', true]], 'Heimweg in den Hauptort');
  // knapp daneben (bis 6 px rechts, 12 px darüber) zählt noch; weiter weg landet die Figur nur
  PS.UI.panel.close();
  papa.loc = 'zuhause';
  PS.UI.showLocation('zuhause', { instant: true });
  papa.x = Math.round(PS.view.camX + 180);   // im Bild (hd-7: Finger außerhalb der Ansicht zählen nicht, plan/10)
  drag(PS, greif(PS, papa), [k.x + k.w + 5, k.y - 11]);
  assert.ok(PS.UI.panel.isOpen(KARTE), 'großzügige Ablage');
  PS.UI.panel.close();
  drag(PS, greif(PS, papa), [k.x + k.w + 40, k.y - 40]);
  assert.ok(!PS.UI.panel.isOpen(), 'daneben: keine Karte');
});

test('Schick-Modus: Kopf der Figur neben dem Reiter, Tier mit Pfötchen; der Knopf leuchtet, solange sie darüber hängt', () => {
  const g = welt();
  const { PS, S } = g;
  const mama = S.chars.find((c) => c.id === 'mama'), katze = PS.Pets.list(S)[0];
  const k = PS.UI.layout().karte;
  // über dem Knopf (noch nicht losgelassen): gelb
  PS.UI.input.down(...greif(PS, mama));
  for (let i = 1; i <= 8; i++) PS.UI.input.move(greif(PS, mama)[0] + ((mitte(k)[0] - greif(PS, mama)[0]) * i) / 8, 120 + ((mitte(k)[1] - 120) * i) / 8);
  assert.ok(zeichne(PS, S).sprites.indexOf('ui.knopf.gross.aktiv') >= 0, 'Knopf gelb unter der Figur');
  PS.UI.input.up(...mitte(k));
  assert.strictEqual(PS.UI.karte().send, 'mama');
  let cc = zeichne(PS, S);
  const p = PS.UI.layout().panel;
  const kopfOben = cc.log.filter((l) => /^I fig\.kopf\./.test(l) && +l.split(' ')[3] < p.y);
  assert.ok(kopfOben.length >= 1, 'Mamas Kopf über der Tafel neben dem Reiter');
  tapKachel(PS, 'zoo');
  assert.strictEqual(mama.mode, 'travel');
  assert.strictEqual(mama.travel.to, 'zoo');
  // Tier: ebenso, mit Pfötchen
  PS.UI.panel.close();
  const kb = PS.Pets.box(katze);
  drag(PS, [(kb.x0 + kb.x1) / 2 - PS.view.camX, (kb.y0 + kb.y1) / 2], mitte(k));
  assert.strictEqual(PS.UI.karte().send, katze.id);
  cc = zeichne(PS, S);
  assert.ok(cc.sprites.indexOf('ui.landkarte.pfote') >= 0);
  tapKachel(PS, 'spielplatz');
  assert.strictEqual(katze.mode, 'travel');
});

test('Wackeln: eine Reise, die das Kind nicht angestoßen hat, lässt den Knopf kurz wackeln', () => {
  const { PS, S } = spiel();
  orte(PS);
  const mama = PS.Sim.findChar(S, 'mama');
  assert.strictEqual(PS.UI.karte().wackelt, false);
  PS.emit('travelStart', { S, e: mama, from: 'zuhause', to: 'probe:park' });
  assert.strictEqual(PS.UI.karte().wackelt, true);
  PS.UI.update(0.6);
  assert.strictEqual(PS.UI.karte().wackelt, false, 'nach einer halben Sekunde ruhig');
});

test('Nicht auf dem Startbildschirm und nicht beim Gründen (Vollbild); danach wieder da', () => {
  const { PS } = spiel([pack('probe', { ui: { modes: { 'probe:gruenden': { vollbild: true, blocksWorld: true, draw() {} } } } })]);
  orte(PS);
  const ids = () => plain(PS.UI.layout().buttons.map((b) => b.id));
  assert.ok(ids().indexOf(KARTE) >= 0);
  assert.ok(PS.Titel.open(), 'Startbildschirm');
  assert.ok(ids().indexOf(KARTE) < 0 && PS.UI.layout().karte === null, 'Startbildschirm: kein Knopf');
  const cc = zeichne(PS);
  assert.ok(cc.sprites.indexOf('ui.knopf.gross') < 0 && cc.sprites.indexOf('ui.landkarte') < 0);
  PS.Titel.close();
  assert.ok(PS.UI.pushMode('probe:gruenden'));
  assert.deepStrictEqual(ids().sort(), ['kern:ton', 'kern:zahnrad'], 'Gründen: nur Ton und Zahnrad');
  assert.strictEqual(PS.UI.layout().karte, null);
  PS.UI.popMode();
  assert.ok(ids().indexOf(KARTE) >= 0, 'danach wieder da');
});

// ---------------------------------------------------------------------------
// hd-7: Familien-Kompass (plan/10) als Reiter der Landkarte; die acht Orte von freizeitorte sind Kacheln mit Köpfen.
test('hd-7: Landkarte mit Reitern Orte, Familie, Zusammen reisen; Schick-Modus nur Orte; nichts links', () => {
  const g = welt();
  const PS = g.PS, S = g.S;
  assert.deepStrictEqual(plain(PS.UI.layout().bar), [], 'keine Ortsleiste');
  assert.ok(!PS.UI.layout().buttons.some((b) => b.id === 'kern:familienkompass'), 'kein eigener Kompass-Knopf');
  assert.ok(!PS.UI.layout().buttons.some((b) => b.x < 30 && b.y < PS.view.H - 30), 'links oberhalb der Knopfreihe liegt nichts');
  assert.ok(PS.UI.openMap());
  const st = PS.UI.panel.state();
  assert.strictEqual(st.tab, 0, 'Orte zuerst');
  assert.ok(st.tabs >= 3 || PS.UI.layout().panel.tabSlots >= 3, 'weitere Reiter');
  PS.UI.panel.close();
  const mama = PS.Sim.findChar(S, 'mama');
  drag(PS, greif(PS, mama), mitte(PS.UI.layout().karte));
  assert.strictEqual(PS.UI.karte().send, 'mama');
  assert.strictEqual(PS.UI.panel.state().tab, 0);
  zeichne(PS, S);
  PS.UI.panel.close();
});

test('hd-7: die acht Freizeit-Orte stehen als Kacheln auf der Landkarte, mit Köpfen und Schick-Modus', () => {
  const g = welt();
  const PS = g.PS, S = g.S;
  const ids = ['camping', 'tierheim', 'hotel', 'atelier', 'markt', 'werkstatt', 'kino', 'flughafen'].map((x) => 'freizeitorte:' + x);
  const tiles = PS.UI.karte().tiles;
  for (const id of ids) assert.ok(tiles.some((t) => t.main === id), 'Kachel ' + id);
  assert.strictEqual(tiles[0].key, 'zuhause', 'Zuhause bleibt die erste Kachel');
  const papa = PS.Sim.findChar(S, 'papa');
  papa.loc = ids[1]; papa.level = 0; papa.x = 120; papa.y = PS.Loc.get(ids[1]).floorY(0);
  assert.ok(PS.UI.karte().tiles.find((t) => t.main === ids[1]).heads.includes('papa'), 'Kopf am Tierheim');
  // Bild der Kachel aus dem Pack-Atlas (ui.ort.freizeitorte:<ort>)
  assert.ok(PS.Sprites.has('ui.ort.' + ids[0]));
});
