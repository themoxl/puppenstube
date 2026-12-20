// Personenleiste (hd-11, Wunsch der Eltern): unten zwischen den Knopfgruppen die Köpfe aller, die da sind (Familie, Besuch,
// Großeltern und Freunde bei der Familie; keine Fremden anderswo), mit Tun und Ort; Antippen wählt aus, noch einmal zeigt
// die Person (auch an ihrem Ort); mit Auswahl ein Ding antippen oder den Kopf darauf ziehen = hingehen und benutzen, von
// einem anderen Ort aus erst herreisen; Kopf auf den Knopf Landkarte = Schick-Modus. Nicht auf dem Startbildschirm, nicht
// beim Gründen, nicht mit offener Bildtafel, Eltern-Schalter kern.personenleiste. Tippziele ≥ 48 CSS-px in drei Ansichten.
// Echte Reisen (spielplatz), Finger ohne DOM über PS.UI.input in logischen Bildschirmkoordinaten.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const H = require('../helpers/harness');
const HK = require('../helpers/kern');

const VIEW = { viewW: 352, H: 216, extra: 0, scale: 1, offX: 0, offY: 0 };
const PARK = 'spielplatz';
const plain = (x) => JSON.parse(JSON.stringify(x));
const tap = (P, x, y) => { P.UI.input.down(x, y); P.UI.input.up(x, y); };
function drag(P, from, to, steps) {
  P.UI.input.down(from[0], from[1]);
  const n = steps || 10;
  for (let i = 1; i <= n; i++) P.UI.input.move(from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n);
  P.UI.input.up(to[0], to[1]);
}
function spiel(packs) {
  const g = H.game({ packs: packs || [PARK], seed: 7 });
  g.PS.state = g.S;
  Object.assign(g.PS.view, VIEW);
  g.PS.UI.reset();
  for (const c of g.S.chars) c.autoWait = 1000;
  return g;
}
const wer = (g, id) => g.PS.Sim.findChar(g.S, id);
const finde = (S, type) => S.objects.find((o) => o.type === type && (o.loc || 'zuhause') === 'zuhause');
// Mitte eines Kopfes in der Leiste (blättert, bis er sichtbar ist)
function kopf(P, id) {
  for (let i = 0; i < 8; i++) {
    const k = P.UI.layout().leiste.find((x) => x.id === id);
    if (k) return [k.x + k.w / 2, k.y + k.h / 2];
    const a = P.UI.layout().leistePfeil;
    assert.ok(a, 'Kopf ' + id + ' in der Leiste');
    tap(P, a.x + a.w / 2, a.y + a.h / 2);
  }
  return assert.fail('Kopf ' + id + ' nicht gefunden');
}
// Bildschirmstelle auf Möbel o, an der der Treffertest o selbst findet; Ansicht dorthin
function aufMoebel(P, o) {
  const r = P.Loc.of(o).objRect(o), V = P.view;
  V.camX = Math.round(r.x + r.w / 2 - V.viewW / 2);
  P.UI.clampCam();
  for (let dy = 1; dy < r.h; dy += 2) {
    for (let dx = 1; dx < r.w; dx += 2) {
      const t = P.UI.hitWorld(r.x + dx, r.y + dy);
      if (t.kind === 'obj' && t.e === o) return [r.x + dx - V.camX, r.y + dy + (V.extra || 0)];
    }
  }
  return assert.fail('keine freie Stelle auf ' + o.type);
}
// Figur an einen anderen Ort stellen (ohne Reise)
function stelle(g, c, loc, x) {
  g.PS.Sim.cancel(g.S, c);
  c.loc = loc; c.level = 0; c.x = x || 120; c.y = g.PS.Loc.get(loc).floorY(0);
}
function laufe(g, sek, bis) {
  for (let t = 0; t < sek; t += 0.1) {
    g.PS.Sim.update(g.S, 0.1);
    g.PS.UI.update(0.1);
    if (bis && bis()) return true;
  }
  return !!(bis && bis());
}
const SCREENS = { '1280x800': [1280, 800], '1024x768': [1024, 768], '844x390': [844, 390] };
function ansicht(P, w, h) {
  const fit = P.UI.fitW(P.Loc.get(P.UI.loc()) || P.Loc.get()), aspect = w / h;
  let hh = P.H;
  if (Math.round(hh * aspect) < fit) hh = Math.min(P.MAX_H, Math.ceil(fit / aspect));
  const viewW = P.U.clamp(Math.round(hh * aspect), P.MIN_VIEW_W, P.MAX_VIEW_W);
  Object.assign(P.view, { viewW, H: hh, extra: hh - P.H, scale: Math.min(w / viewW, h / hh), offX: 0, offY: 0 });
  P.UI.focus();
  return P.view;
}

test('Wer steht drin: Familie, Besuch im Zuhause, Oma und Freunde bei der Familie; keine Fremden anderswo', () => {
  const g = spiel(), { PS, S } = g;
  const ids = () => PS.UI.leiste().people.map((p) => p.id);
  assert.deepEqual(plain(ids()), ['mama', 'papa', 'kind'], 'Familie, in ihrer Reihenfolge');
  const gast = PS.Life.spawn(S, { stage: 'kind', home: null }, { loc: 'zuhause', level: 0, x: 200 });
  const oma = PS.Life.spawn(S, { stage: 'senior', home: PARK }, { loc: PARK, level: 0, x: 140 });
  const fremd = PS.Life.spawn(S, { stage: 'erwachsen', home: PARK }, { loc: PARK, level: 0, x: 180 });
  const freundin = PS.Life.spawn(S, { stage: 'kind', home: null }, { loc: PARK, level: 0, x: 220 });   // z. B. Kita-Kind
  assert.ok(gast && oma && fremd && freundin);
  wer(g, 'mama').fam = Object.assign({}, wer(g, 'mama').fam, { parents: [oma.id] });
  assert.deepEqual(plain(ids()), ['mama', 'papa', 'kind', gast.id], 'Besuch im Zuhause ja; Oma, Fremde, Gäste anderswo nicht');
  stelle(g, wer(g, 'mama'), PARK);
  const mit = ids();
  assert.ok(mit.includes(oma.id), 'Oma, wenn Mama bei ihr ist');
  assert.ok(!mit.includes(fremd.id) && !mit.includes(freundin.id), 'Fremde und fremde Gäste nicht, auch nicht neben der Familie');
  const L = PS.UI.layout().leiste;
  assert.equal(L.length, mit.length, 'alle haben Platz (352 px breit)');
});

test('Abzeichen: Tun (isst, reist) und Ort, wenn woanders; ausgewählt mit Ring; Zeichnen ohne Text', () => {
  const g = spiel(), { PS, S } = g;
  const mama = wer(g, 'mama'), papa = wer(g, 'papa'), kind = wer(g, 'kind');
  const info = (id) => PS.UI.leiste().people.find((p) => p.id === id);
  assert.deepEqual(plain([info('mama').tun, info('mama').ort]), [null, null], 'steht herum, ist hier: keine Abzeichen');
  const fridge = finde(S, 'fridge');
  assert.ok(PS.Sim.Cmd.use(S, mama, fridge));
  assert.ok(laufe(g, 40, () => mama.mode === 'use'), 'Mama isst');
  assert.equal(info('mama').tun, 'hunger', 'isst: Apfel');
  stelle(g, papa, PARK);
  assert.deepEqual(plain([info('papa').tun, info('papa').ort]), [null, PARK], 'woanders: Ortsbild');
  assert.ok(PS.Sim.Cmd.travel(S, kind, PARK, { fromUser: true }));
  assert.deepEqual(plain([info('kind').tun, info('kind').ort]), ['journey', PARK], 'unterwegs: Koffer und Ziel');
  PS.Sim.Cmd.select(S, papa);
  assert.ok(info('papa').sel && !info('mama').sel, 'ausgewählt');
  const cc = PS.Debug.countingContext({ log: true, sprites: true });
  PS.Art.begin(cc, PS.view);
  PS.UI.draw(cc, S, PS.view);
  assert.ok(!cc.log.some((l) => /filltext/i.test(l)), 'kein Text');
  const L = PS.UI.layout().leiste;
  const x0 = L[0].x, x1 = L[L.length - 1].x + 28;
  const inBar = cc.log.filter((l) => { const a = l.split(','); return a.length >= 4 && +a[0] >= x0 - 1 && +a[0] < x1 && +a[1] >= 187; });
  assert.ok(inBar.length > 10, 'Köpfe und Abzeichen gezeichnet: ' + inBar.length);
});

test('Antippen wählt aus; noch einmal zeigt sie, auch an ihrem Ort', () => {
  const g = spiel(), { PS, S } = g;
  const papa = wer(g, 'papa');
  stelle(g, papa, PARK);
  tap(PS, ...kopf(PS, 'papa'));
  assert.equal(S.selectedId, 'papa', 'ausgewählt wie in der Welt');
  assert.equal(PS.UI.loc(), 'zuhause', 'erstes Antippen: Ansicht bleibt');
  tap(PS, ...kopf(PS, 'papa'));
  assert.equal(PS.UI.loc(), PARK, 'zweites Antippen: zu Papa auf den Spielplatz');
  assert.equal(S.selectedId, 'papa', 'bleibt ausgewählt');
  const V = PS.view, z = V.zoom || 1;
  assert.ok(papa.x > V.camX + 10 && papa.x < V.camX + V.viewW / z - 10, 'Kamera zeigt Papa');
  // Mama in der Leiste antippen wechselt die Auswahl; Tippen ins Leere ändert nichts an der Auswahl der Leiste
  tap(PS, ...kopf(PS, 'mama'));
  assert.equal(S.selectedId, 'mama');
});

test('Befehl am selben Ort: Kopf antippen, dann die Badewanne = hingehen und baden', () => {
  const g = spiel(), { PS, S } = g;
  const mama = wer(g, 'mama'), tub = finde(S, 'tub');
  assert.ok(tub, 'Badewanne');
  tap(PS, ...kopf(PS, 'mama'));
  tap(PS, ...aufMoebel(PS, tub));
  assert.equal(mama.goal && mama.goal.objId, tub.id, 'Mama geht zur Wanne');
  assert.ok(laufe(g, 60, () => mama.mode === 'use'), 'und badet');
  assert.equal(PS.UI.leiste().people.find((p) => p.id === 'mama').tun, 'hygiene');
});

test('Befehl über Orte: Papa auf dem Spielplatz reist heim und benutzt den Kühlschrank; Ding weg = sanftes Wackeln', () => {
  const g = spiel(), { PS, S } = g;
  const papa = wer(g, 'papa'), fridge = finde(S, 'fridge');
  stelle(g, papa, PARK);
  tap(PS, ...kopf(PS, 'papa'));
  tap(PS, ...aufMoebel(PS, fridge));
  assert.equal(papa.mode, 'travel', 'Papa macht sich auf den Weg');
  assert.equal(papa.travel.to, 'zuhause');
  assert.equal(papa.travel.then.goal.action, 'kern:leiste');
  assert.ok(laufe(g, 120, () => papa.mode === 'use'), 'nach der Ankunft: benutzt ihn');
  assert.equal(papa.use.objId, fridge.id);
  // noch einmal, aber der Kühlschrank verschwindet unterwegs
  stelle(g, papa, PARK);
  assert.ok(PS.UI.befehl(papa, fridge));
  PS.World.removeObject(S, fridge.id);
  let wackelt = false;
  assert.ok(laufe(g, 120, () => (wackelt = wackelt || PS.UI.leiste().people.find((p) => p.id === 'papa').wackelt) && papa.mode !== 'travel'));
  assert.ok(wackelt, 'Kopf wackelt');
  assert.notEqual(papa.mode, 'use');
  // Baby (läuft nicht): wird getragen, reist nicht allein
  const baby = PS.Life.spawn(S, { stage: 'baby' }, { loc: PARK, level: 0, x: 160 });
  const tub = finde(S, 'tub');
  assert.ok(baby && tub);
  assert.equal(PS.UI.befehl(baby, tub), false);
  assert.notEqual(baby.mode, 'travel');
});

test('Ziehen: Kopf auf ein Ding = Befehl; Kopf auf den Knopf Landkarte = Schick-Modus', () => {
  const g = spiel(), { PS, S } = g;
  const kind = wer(g, 'kind'), tub = finde(S, 'tub');
  const ziel = aufMoebel(PS, tub);
  drag(PS, kopf(PS, 'kind'), ziel);
  assert.equal(kind.goal && kind.goal.objId, tub.id, 'Kind geht zur Wanne');
  assert.equal(S.selectedId, 'kind', 'und ist ausgewählt');
  const k = PS.UI.layout().karte;
  assert.ok(k, 'Knopf Landkarte');
  drag(PS, kopf(PS, 'mama'), [k.x + k.w / 2, k.y + k.h / 2]);
  assert.ok(PS.UI.panel.isOpen('kern:landkarte'), 'Karte offen');
  assert.equal(PS.UI.karte().send, 'mama', 'Schick-Modus für Mama');
  assert.equal(PS.UI.leiste().shown, false, 'Bildtafel offen: Leiste weg');
});

test('Versteckt: Startbildschirm, Gründen (Vollbild), Eltern-Schalter aus', () => {
  const PS = HK.load({ activate: false });
  assert.ok(PS.Packs.register({ id: 'probe', version: 1, coreApi: 1,
    ui: { modes: { 'probe:gruenden': { vollbild: true, blocksWorld: true, draw() {} } } } }));
  PS.Packs.activate({ strict: true });
  PS.U.seed(1);
  PS.state = PS.Save.initExt(PS.Sim.newState());
  Object.assign(PS.view, VIEW);
  PS.UI.reset();
  assert.equal(PS.UI.leiste().shown, true, 'im Spiel da');
  assert.ok(PS.Titel.open());
  assert.equal(PS.UI.leiste().shown, false, 'Startbildschirm');
  PS.Titel.close();
  assert.ok(PS.UI.pushMode('probe:gruenden'));
  assert.equal(PS.UI.leiste().shown, false, 'Gründen');
  PS.UI.popMode();
  assert.equal(PS.UI.leiste().shown, true);
  const def = PS.Eltern.model().settings.find((s) => s.pack === 'kern' && s.key === 'personenleiste');
  assert.deepEqual(plain([def.type, def.value]), ['toggle', true], 'Eltern: Schalter, Standard an');
  PS.Eltern.set('kern', 'personenleiste', false);
  assert.equal(PS.UI.leiste().shown, false, 'aus');
  assert.deepEqual(plain(PS.UI.layout().leiste), []);
  PS.Eltern.set('kern', 'personenleiste', true);
  assert.equal(PS.UI.leiste().shown, true);
});

test('Tippziele ≥ 48 CSS-px in drei Ansichten, zwischen den Knopfgruppen, Blätterpfeil bei vielen', () => {
  const g = spiel([PARK, 'einrichten', 'familien-editor']), { PS, S } = g;
  // viele: Besuch zu Hause, Papa mit Verwandten auf dem Spielplatz (je Ort höchstens 8 Figuren)
  stelle(g, wer(g, 'papa'), PARK);
  for (let i = 0; i < 5; i++) assert.ok(PS.Life.spawn(S, { stage: 'kind', home: null }, { loc: 'zuhause', level: 0, x: 100 + i * 20 }));
  const papa = wer(g, 'papa'), verw = [];
  for (let i = 0; i < 5; i++) {
    const v = PS.Life.spawn(S, { stage: 'senior', home: PARK }, { loc: PARK, level: 0, x: 100 + i * 20 });
    assert.ok(v); verw.push(v.id);
  }
  papa.fam = Object.assign({}, papa.fam, { parents: verw });   // Verwandte auf dem Spielplatz
  let geblaettert = 0;
  for (const [name, [w, h]] of Object.entries(SCREENS)) {
    const V = ansicht(PS, w, h);
    const L = PS.UI.layout();
    assert.ok(L.leiste.length >= 3, name + ': Köpfe da');
    const k = L.karte.hit, s = L.schloss.hit;
    const rechts = L.buttons.filter((b) => b.y >= V.H - 30 && b.x > V.viewW / 2).map((b) => b.x - 2);
    for (const p of L.leiste.concat(L.leistePfeil ? [Object.assign({ id: 'pfeil' }, L.leistePfeil)] : [])) {
      assert.ok(p.w * V.scale >= 48 && p.h * V.scale >= 48, name + ' ' + p.id + ': ' + (p.w * V.scale).toFixed(1) + '×' + (p.h * V.scale).toFixed(1));
      assert.ok(p.x > Math.max(k.x1, s.x1) && p.x + p.w < Math.min(...rechts), name + ': zwischen den Knopfgruppen');
      assert.ok(p.y + p.h <= V.H, name + ': im Bild');
    }
    const total = PS.UI.leiste().people.length;
    if (L.leiste.length < total) {
      assert.ok(L.leistePfeil, name + ': Pfeil zum Blättern');
      const vorher = plain(L.leiste.map((x) => x.id));
      tap(PS, L.leistePfeil.x + 13, L.leistePfeil.y + 14);
      assert.notDeepEqual(plain(PS.UI.layout().leiste.map((x) => x.id)), vorher, name + ': nächste Seite');
      geblaettert++;
    }
    // Knöpfe bleiben bedienbar: Landkarte und Schloss treffen nicht die Leiste
    tap(PS, k.x0 + 2, k.y1 - 2);
    assert.ok(PS.UI.panel.isOpen('kern:landkarte'), name + ': Landkarte geht auf');
    PS.UI.panel.close();
  }
  assert.ok(geblaettert >= 1, 'mindestens eine Ansicht blättert');
});

test('Prüfstand: die Leiste zeichnet ohne fillText', () => {
  for (const f of ['60-ui.js', '62-ui-zeichnen.js']) {
    const src = fs.readFileSync(path.join(__dirname, '../../src/core', f), 'utf8');
    const a = src.indexOf('Personenleiste'), teil = src.slice(a);
    assert.ok(a >= 0, f);
    assert.ok(!/kopfRund[\s\S]{0,1500}fillText/.test(teil) && !/function drawLeiste[\s\S]{0,1500}fillText/.test(teil), f + ': kein Text');
  }
});
