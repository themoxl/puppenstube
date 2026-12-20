// Möbel-Schloss (Wunsch der Eltern, 19.12.2026, Spur O): „Möbel lassen sich zu schnell verschieben, wenn alles richtig
// hingestellt ist. Das Kind wollte den Opa verschieben, der sitzt im Auto und geht nicht raus.“
// Ein Knopf unten links (Schloss zu/offen, Tippziel ≥ 48 CSS-px): zu ist Standard für neue und alte Spiele, je Spiel
// gespeichert (S.ext.kern.moebelFrei). Zu: Möbel lassen sich nicht ziehen (wackeln, kleines Schloss funkelt), antippen
// geht; Figuren, Tiere und Dinge (Tag 'ding') immer; frisch aus der Möbelkiste Aufgestelltes lässt sich hinstellen.
// Immer (zu oder offen): Ziehen an einem Möbel, das jemand benutzt (Auto, Sofa, Bett …), fasst die Figur.
// Die Finger kommen ohne DOM über PS.UI.input.down/move/up in logischen Bildschirmkoordinaten.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const plain = (x) => JSON.parse(JSON.stringify(x));
const VIEW = { viewW: 352, H: 216, extra: 0, scale: 1, offX: 0, offY: 0 };
const SCHLOSS = 'kern:schloss';
const pack = (id, extra) => Object.assign({ id, version: 1, coreApi: 1 }, extra);
const tap = (PS, x, y) => { PS.UI.input.down(x, y); PS.UI.input.up(x, y); };
const mitte = (k) => [k.x + k.w / 2, k.y + k.h / 2];

// Spiel (Kernpacks, opts.packs dazu) mit Bedienung wie auf einem 4:3-Tablet; extra: Test-Packs vor dem Aktivieren
function spiel(opts) {
  opts = opts || {};
  let g;
  if (opts.extra) {
    const PS = H.load({ activate: false, packs: opts.packs || [] });
    for (const d of opts.extra) assert.ok(PS.Packs.register(d), 'register ' + d.id);
    PS.Packs.activate({ strict: true });
    PS.U.seed(1);
    g = { PS, S: PS.Save.initExt(PS.Sim.newState()) };
  } else g = H.game({ packs: opts.packs || [], seed: 1 });
  g.PS.state = g.S;
  Object.assign(g.PS.view, VIEW);
  g.PS.UI.reset();
  return g;
}
const finde = (S, type) => S.objects.find((o) => o.type === type && (o.loc || 'zuhause') === 'zuhause');
// Stelle auf o, an der der Treffertest o selbst findet (keine Figur, kein Tier, nichts davor); Ansicht dorthin
function aufMoebel(PS, o) {
  const r = PS.Loc.of(o).objRect(o);
  PS.view.camX = Math.round(r.x + r.w / 2 - PS.view.viewW / 2);
  PS.UI.clampCam();
  for (let dy = r.h - 2; dy >= 1; dy -= 2) {
    for (let dx = 1; dx < r.w; dx += 2) {
      const t = PS.UI.hitWorld(r.x + dx, r.y + dy);
      if (t.kind === 'obj' && t.e === o) return [r.x + dx, r.y + dy];
    }
  }
  assert.fail('keine freie Stelle auf ' + o.type);
}
// Ziehen ab Weltpunkt w um (dx, dy) Bildschirmpixel; liefert, was der Finger unterwegs trug ({ kind, e } oder null)
function ziehe(PS, w, dx, dy) {
  const V = PS.view, sx = w[0] - V.camX, sy = w[1] + (V.extra || 0);
  // hd-7 (plan/10): Loslassen außerhalb der Ansicht bricht ab (alte Stelle); darum im Bild bleiben, sonst andersherum
  if (sx + dx < 2 || sx + dx > V.viewW - 2) dx = -dx;
  PS.UI.input.down(sx, sy);
  PS.UI.input.move(sx + dx / 2, sy + dy / 2);
  PS.UI.input.move(sx + dx, sy + dy);
  const c = PS.UI.carried();
  const out = c ? { kind: c.kind, e: c.e } : null;
  PS.UI.input.up(sx + dx, sy + dy);
  return out;
}
function zeichne(PS) {
  const cc = PS.Debug.countingContext({ log: true, sprites: true });
  PS.Art.begin(cc, PS.view);
  PS.UI.draw(cc, PS.state, PS.view);
  return cc;
}
// Figur c benutzt o (Platz slot), wie nach dem Hinlaufen
function benutzt(PS, S, c, o, slot) {
  PS.Sim._internal.beginUse(S, c, o.id, slot || 0, true);
  assert.strictEqual(c.mode, 'use');
  assert.strictEqual(c.use.objId, o.id);
}

// Ansichten wie PS.Main.resize sie rechnet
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

test('Schloss zu ist Standard: neues Spiel ohne Eintrag in S.ext; Knopf unten links nach der Möbelkiste, Tippziel ≥ 48 CSS-px', () => {
  const btn = (id, order) => ({ id, slot: 'unten-links', order, icon: 'house', press() {} });
  const { PS, S } = spiel({ extra: [pack('einrichten', { ui: { buttons: [btn('einrichten:kiste', 10)] } }),
    pack('familien-editor', { ui: { buttons: [btn('familien-editor:buch', 20)] } })] });
  assert.strictEqual(PS.UI.schloss(), true, 'zu');
  assert.ok(!S.ext.kern, 'kein Eintrag im Spielstand, solange zu');
  for (const [name, [w, h]] of Object.entries(SCREENS)) {
    const V = ansicht(PS, w, h);
    const L = PS.UI.layout(), k = L.schloss, at = (id) => L.buttons.find((b) => b.id === id);
    assert.ok(k && k.zu, name + ': Knopf da, zu');
    assert.ok(k.y === V.H - 21 && k.hit.y1 <= V.H, name + ': unten in der Reihe');
    const hw = (k.hit.x1 - k.hit.x0) * V.scale, hh = (k.hit.y1 - k.hit.y0) * V.scale;
    assert.ok(hw >= 48 && hh >= 48, name + ': Tippziel ' + hw.toFixed(1) + '×' + hh.toFixed(1) + ' CSS-px');
    assert.ok(at('einrichten:kiste').x + 18 < k.hit.x0 && k.hit.x1 < at('familien-editor:buch').x - 2,
      name + ': zwischen Möbelkiste und Familienbuch, Trefferflächen getrennt');
  }
  const cc = zeichne(PS);
  assert.ok(cc.sprites.indexOf('ui.schloss') >= 0 && cc.sprites.indexOf('ui.schloss.auf') < 0, 'Bild: Schloss zu');
});

test('Knopf schaltet: offen speichert moebelFrei, zu entfernt den Eintrag; Bild wechselt; Ereignis moebelSchloss', () => {
  const { PS, S } = spiel();
  const ev = [];
  PS.on('moebelSchloss', (e) => ev.push(e.zu));
  const k = () => PS.UI.layout().schloss;
  tap(PS, ...mitte(k()));
  assert.strictEqual(PS.UI.schloss(), false, 'offen');
  assert.deepStrictEqual(plain(S.ext.kern), { moebelFrei: true });
  assert.strictEqual(k().zu, false);
  let cc = zeichne(PS);
  assert.ok(cc.sprites.indexOf('ui.schloss.auf') >= 0, 'Bild: Schloss offen');
  tap(PS, k().hit.x0, k().hit.y0);                    // Ecke der Trefferfläche
  assert.strictEqual(PS.UI.schloss(), true, 'wieder zu');
  assert.ok(!('kern' in S.ext), 'Eintrag weg');
  cc = zeichne(PS);
  assert.ok(cc.sprites.indexOf('ui.schloss') >= 0 && cc.sprites.indexOf('ui.schloss.auf') < 0);
  assert.deepStrictEqual(ev, [false, true]);
  // andere Kern-Daten bleiben beim Zuschließen
  S.ext.kern = { anderes: 1 };
  PS.UI.schloss(false);
  PS.UI.schloss(true);
  assert.deepStrictEqual(plain(S.ext.kern), { anderes: 1 });
});

test('Je Spiel gespeichert: offen und zu überstehen Speichern und Laden; alte und kaputte Stände → zu', () => {
  const g = spiel();
  const { PS } = g;
  const laden = (d) => PS.Save.apply(JSON.parse(JSON.stringify(d)));
  PS.UI.schloss(false, g.S);
  let d = PS.Save.serialize(g.S);
  assert.deepStrictEqual(plain(d.ext.kern), { moebelFrei: true });
  const S2 = laden(d);
  assert.strictEqual(PS.UI.schloss(undefined, S2), false, 'offen bleibt offen');
  assert.deepStrictEqual(plain(PS.Save.serialize(S2).ext.kern), { moebelFrei: true }, 'Rundreise gleich');
  PS.UI.schloss(true, S2);
  d = PS.Save.serialize(S2);
  assert.ok(!d.ext.kern, 'zu: nichts im Stand');
  assert.strictEqual(PS.UI.schloss(undefined, laden(d)), true);
  // alter Stand (vor dem Schloss): kein ext.kern → zu; Unsinn → zu
  const alt = PS.Save.serialize(g.S);
  delete alt.ext.kern;
  assert.strictEqual(PS.UI.schloss(undefined, laden(alt)), true, 'alter Stand: zu');
  alt.ext.kern = { moebelFrei: 'ja', x: [1] };
  const S3 = laden(alt);
  assert.strictEqual(PS.UI.schloss(undefined, S3), true, 'Unsinn: zu');
  assert.ok(!S3.ext.kern);
  // jedes Spiel hat sein eigenes Schloss
  const neu = PS.Save.initExt(PS.Sim.newState());
  assert.strictEqual(PS.UI.schloss(undefined, neu), true, 'neues Spiel: zu');
  assert.strictEqual(PS.UI.schloss(undefined, g.S), false, 'das erste bleibt offen');
});

test('Schloss zu: Möbel lassen sich nicht ziehen (wackeln, Schloss funkelt, Ansicht schiebt), antippen geht weiter', () => {
  const { PS, S } = spiel();
  const sofa = finde(S, 'sofa');
  const ev = [], taps = [];
  PS.on('moebelGesperrt', (e) => ev.push(e.o.id));
  PS.on('objectTapped', (e) => taps.push(e.o.id));
  const p = aufMoebel(PS, sofa);
  const x0 = sofa.x, cam0 = PS.view.camX;
  assert.strictEqual(PS.UI.gesperrt(sofa), true);
  const c = ziehe(PS, p, 60, -20);
  assert.strictEqual(c, null, 'nichts am Finger');
  assert.ok(!sofa.held && sofa.x === x0, 'Sofa bleibt stehen');
  assert.ok(sofa.state.wiggle > 0, 'wackelt');
  assert.deepStrictEqual(ev, [sofa.id]);
  assert.notStrictEqual(PS.view.camX, cam0, 'der Finger schiebt die Ansicht');
  let cc = zeichne(PS);
  assert.ok(cc.sprites.filter((n) => n === 'ui.schloss').length >= 2, 'kleines Schloss über dem Sofa (und am Knopf)');
  assert.strictEqual(cc.counts.nan, 0);
  PS.UI.update(1);
  cc = zeichne(PS);
  assert.strictEqual(cc.sprites.filter((n) => n === 'ui.schloss').length, 1, 'nach 0,9 s nur noch der Knopf');
  // antippen: wie bisher
  S.selectedId = null;
  const q = aufMoebel(PS, sofa);
  tap(PS, q[0] - PS.view.camX, q[1]);
  assert.deepStrictEqual(taps, [sofa.id], 'Antippen erreicht das Sofa');
  // offen: wie bisher
  PS.UI.schloss(false);
  const r = ziehe(PS, aufMoebel(PS, sofa), 60, -20);
  assert.ok(r && r.kind === 'obj' && r.e === sofa, 'offen: das Sofa hängt am Finger');
  assert.deepStrictEqual(ev, [sofa.id], 'offen kein Funkeln');
});

test('Schloss zu: Figuren, Tiere und Dinge (Tag ding) lassen sich weiter ziehen', () => {
  const ding = { w: 8, h: 8, movable: true, place: 'beides', tags: ['ding', 'spielzeug'], draw() {} };
  const { PS, S } = spiel({ extra: [pack('probe', { types: { 'probe:ball': ding } })] });
  assert.strictEqual(PS.UI.schloss(), true);
  const L = PS.Loc.get('zuhause');
  const ball = PS.World.addObject(S, { type: 'probe:ball', loc: 'zuhause', level: 0, x: 150 });
  assert.ok(ball);
  assert.strictEqual(PS.UI.gesperrt(ball), false);
  const rb = L.objRect(ball);
  PS.view.camX = 0;
  let r = ziehe(PS, [rb.x + 4, rb.y + 4], 40, -20);
  assert.ok(r && r.kind === 'obj' && r.e === ball, 'Ding');
  const mama = PS.Sim.findChar(S, 'mama');
  const b = PS.Art.charBox(mama);
  PS.view.camX = Math.round(mama.x - 176);
  PS.UI.clampCam();
  r = ziehe(PS, [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], 40, -20);
  assert.ok(r && r.kind === 'char' && r.e === mama, 'Figur');
  const cat = PS.Pets.list(S)[0];
  assert.ok(cat, 'Katze (Kernpack)');
  cat.loc = 'zuhause';
  const pb = PS.Pets.box(cat);
  PS.view.camX = Math.round(cat.x - 176);
  PS.UI.clampCam();
  r = ziehe(PS, [(pb.x0 + pb.x1) / 2, (pb.y0 + pb.y1) / 2], 40, -20);
  assert.ok(r && r.kind === 'cat' && r.e === cat, 'Tier');
});

test('Wer auf dem Sofa sitzt oder im Bett liegt, wird beim Ziehen am Möbel gefasst, nicht das Möbel (zu und offen)', () => {
  for (const zu of [true, false]) {
    const { PS, S } = spiel();
    PS.UI.schloss(zu);
    const ends = [];
    PS.on('objectUseEnd', (e) => ends.push([e.c.id, e.o.type, e.interrupted]));
    for (const [type, who] of [['sofa', 'papa'], ['bed_double', 'mama']]) {
      const o = finde(S, type), c = PS.Sim.findChar(S, who);
      assert.ok(o && c, type);
      benutzt(PS, S, c, o, 0);
      const x0 = o.x;
      const r = ziehe(PS, aufMoebel(PS, o), 40, -30);
      assert.ok(r && r.kind === 'char' && r.e === c, (zu ? 'zu' : 'offen') + ': ' + type + ' → ' + who);
      assert.ok(!o.held && o.x === x0, type + ' bleibt stehen');
      assert.notStrictEqual(c.mode, 'use', 'Benutzen endet');
      assert.ok(!(o.occ || []).includes(c.id), 'Platz frei');
      assert.ok(!o.state.wiggle, 'kein Wackeln: es ging ja um die Figur');
    }
    assert.deepStrictEqual(ends, [['papa', 'sofa', true], ['mama', 'bed_double', true]], 'sanft beendet (unterbrochen)');
  }
});

// Auf das Auto schauen: Ansicht dorthin, Mitte des Autos (Welt)
function aufsAuto(PS, auto) {
  const r = PS.Loc.of(auto).objRect(auto);
  PS.view.camX = Math.round(r.x + r.w / 2 - PS.view.viewW / 2);
  PS.UI.clampCam();
  return [r.x + r.w / 2, r.y + r.h / 2];
}

test('Opa im Auto (fahrzeuge): unsichtbare Pose, in der Garage traf der Finger die Garage; Ziehen holt die Figur heraus', () => {
  for (const zu of [true, false]) {
    const { PS, S } = spiel({ packs: ['fahrzeuge'] });
    PS.UI.schloss(zu);
    const auto = finde(S, 'fahrzeuge:auto'), garage = finde(S, 'fahrzeuge:garage'), papa = PS.Sim.findChar(S, 'papa');
    assert.ok(auto && garage, 'Familienauto in der Garage');
    benutzt(PS, S, papa, auto, 0);
    assert.ok(PS.Sim.poseDef(PS.Sim.poseName(papa)).hidden, 'im Auto unsichtbar (das Auto malt den Kopf)');
    const p = aufsAuto(PS, auto);
    // Früher traf der Finger über dem Auto die Garage (Schicht über dem Auto). Seit final-1 gehört die Autofläche bei
    // offenem Tor dem Auto (Garage-hit in fahrzeuge); die Figur findet der Treffertest weiter nicht (Pose hidden)
    assert.strictEqual(PS.UI.hitWorld(papa.x, p[1]).e, auto, 'Treffertest allein: Auto');
    const ax = auto.x, gx = garage.x;
    const r = ziehe(PS, p, 50, -40);
    assert.ok(r && r.kind === 'char' && r.e === papa, (zu ? 'zu' : 'offen') + ': Papa am Finger');
    assert.ok(!auto.held && auto.x === ax && !garage.held && garage.x === gx, 'Auto und Garage bleiben stehen');
    assert.notStrictEqual(papa.mode, 'use');
    assert.ok(!garage.state.wiggle && !auto.state.wiggle, 'kein Schloss-Wackeln: es ging um Papa');
    // leeres Auto in der Garage: zu → das Auto wackelt nur, offen → das Auto lässt sich ziehen
    const r2 = ziehe(PS, aufsAuto(PS, auto), 50, -40);
    if (zu) assert.ok(r2 === null && garage.x === gx && auto.x === ax && auto.state.wiggle > 0, 'zu: nichts bewegt sich');
    else assert.ok(r2 && r2.kind === 'obj' && r2.e === auto, 'offen: das Auto ist ziehbar');
  }
  // Auto draußen geparkt (ohne Garage darüber): dasselbe
  const { PS, S } = spiel({ packs: ['fahrzeuge'] });
  const auto = finde(S, 'fahrzeuge:auto'), mama = PS.Sim.findChar(S, 'mama');
  PS.World.removeObject(S, finde(S, 'fahrzeuge:garage').id);
  benutzt(PS, S, mama, auto, 1);
  const p = aufsAuto(PS, auto);
  assert.strictEqual(PS.UI.hitWorld(p[0], p[1]).e, auto);
  const r = ziehe(PS, p, 50, -40);
  assert.ok(r && r.kind === 'char' && r.e === mama && !auto.held);
});

test('Tier, das im Auto mitfährt (carried auf einem Sitz), wird beim Ziehen am Auto gefasst', () => {
  const { PS, S } = spiel({ packs: ['fahrzeuge'] });
  const auto = finde(S, 'fahrzeuge:auto'), cat = PS.Pets.list(S)[0];
  cat.loc = 'zuhause';
  assert.ok(PS.Sim.attach(S, cat, auto, {}), 'Katze sitzt im Auto');
  const p = aufsAuto(PS, auto), pb = PS.Pets.box(cat);
  if (pb && p[0] >= pb.x0 && p[0] <= pb.x1) p[0] = PS.Loc.of(auto).objRect(auto).x + 2;   // nicht auf der Katze selbst
  const r = ziehe(PS, p, 50, -40);
  assert.ok(r && r.kind === 'cat' && r.e === cat);
  assert.notStrictEqual(cat.mode, 'carried');
});

test('Möbelkiste (einrichten): Gekauftes fällt wie bisher in die Mitte und lässt sich trotz Schloss hinstellen; später fest', () => {
  const { PS, S } = spiel({ packs: ['einrichten'] });
  assert.strictEqual(PS.UI.schloss(), true);
  const api = PS.Packs.api('einrichten');
  let neu = null;
  PS.on('einrichten:aufgestellt', (e) => { neu = e.o; });
  const mid = PS.UI.center();
  assert.strictEqual(api.kaufen(S, 'einrichten:sessel'), 'ok');
  assert.ok(neu && neu.type === 'einrichten:sessel', 'aufgestellt');
  assert.ok(Math.abs(PS.Loc.of(neu).objRect(neu).x + PS.TYPES[neu.type].w / 2 - mid.x) < 60, 'in der Bildmitte');
  assert.strictEqual(PS.UI.gesperrt(neu), false, 'frisch: ziehbar');
  assert.strictEqual(PS.UI.gesperrt(finde(S, 'sofa')), true, 'das alte Sofa nicht');
  const x0 = neu.x;
  PS.UI.update(40);
  const r = ziehe(PS, aufMoebel(PS, neu), 60, 0);
  assert.ok(r && r.e === neu, 'hinstellen');
  assert.notStrictEqual(neu.x, x0);
  PS.UI.update(30);
  assert.strictEqual(PS.UI.gesperrt(neu), false, 'jedes Absetzen verlängert die Frist (70 s nach dem Kauf)');
  PS.UI.update(31);
  assert.strictEqual(PS.UI.gesperrt(neu), true, 'eine Minute nach dem letzten Absetzen steht es fest wie alle Möbel');
  assert.strictEqual(ziehe(PS, aufMoebel(PS, neu), 60, 0), null);
  // Eltern: „Möbel zurück an ihren Platz“ wirkt auch bei Schloss zu
  const sofa = finde(S, 'sofa'), sx = sofa.x;
  PS.Sim.Cmd.pickObj(S, sofa);
  PS.Sim.Cmd.dropObj(S, sofa, sx + 120, 100, { plain: true });
  assert.notStrictEqual(sofa.x, sx);
  assert.ok(PS.Eltern.act('kern:aufraeumen') != null);
  assert.strictEqual(sofa.x, sx, 'Sofa wieder an seinem Platz');
});

test('Nicht auf dem Startbildschirm und nicht im Vollbild (Gründen); danach wieder da', () => {
  const { PS } = spiel({ extra: [pack('probe', { ui: { modes: { 'probe:gruenden': { vollbild: true, blocksWorld: true, draw() {} } } } })] });
  const ids = () => plain(PS.UI.layout().buttons.map((b) => b.id));
  assert.ok(ids().indexOf(SCHLOSS) >= 0);
  assert.ok(PS.Titel.open(), 'Startbildschirm');
  assert.ok(ids().indexOf(SCHLOSS) < 0 && PS.UI.layout().schloss === null);
  PS.Titel.close();
  assert.ok(PS.UI.pushMode('probe:gruenden'));
  assert.ok(ids().indexOf(SCHLOSS) < 0, 'Gründen: kein Schloss');
  PS.UI.popMode();
  assert.ok(ids().indexOf(SCHLOSS) >= 0, 'danach wieder da');
});

test('Garage mit Auto: Tippen aufs Auto hupt (Tor bleibt offen), Tippen aufs Dach schließt das Tor, zu öffnet es wieder', () => {
  const { PS, S } = spiel({ packs: ['fahrzeuge'] });
  const auto = finde(S, 'fahrzeuge:auto'), garage = finde(S, 'fahrzeuge:garage');
  const toene = [];
  PS.on('sfx', (e) => { if (e && e.name) toene.push(e.name); });
  const p = aufsAuto(PS, auto), V = PS.view;
  assert.ok(garage.state.on, 'Tor offen');
  tap(PS, p[0] - V.camX, p[1] + (V.extra || 0));
  assert.ok(garage.state.on, 'Tippen aufs Auto lässt das Tor offen');
  const gr = PS.Loc.of(garage).objRect(garage);
  assert.strictEqual(PS.UI.hitWorld(gr.x + gr.w / 2, gr.y + 2).e, garage, 'Dach gehört der Garage');
  tap(PS, gr.x + gr.w / 2 - V.camX, gr.y + 2 + (V.extra || 0));
  assert.ok(!garage.state.on, 'Dach: Tor zu');
  garage.state.tor = 0;
  assert.strictEqual(PS.UI.hitWorld(p[0], p[1]).e, garage, 'Tor zu: die ganze Fläche ist Garage');
  tap(PS, p[0] - V.camX, p[1] + (V.extra || 0));
  assert.ok(garage.state.on, 'Tippen aufs geschlossene Tor öffnet es');
});

test('Fahrendes Auto (o.travel, unsichtbar) ist am alten Platz nicht mehr zu fassen (Geisterauto)', () => {
  const { PS, S } = spiel({ packs: ['fahrzeuge'] });
  const auto = finde(S, 'fahrzeuge:auto');
  PS.World.removeObject(S, finde(S, 'fahrzeuge:garage').id);
  const p = aufsAuto(PS, auto);
  assert.strictEqual(PS.UI.hitWorld(p[0], p[1]).e, auto);
  auto.travel = { to: 'zuhause', phase: 'away' };
  const h = PS.UI.hitWorld(p[0], p[1]);
  assert.ok(h.e !== auto, 'fahrendes Auto wird nicht getroffen');
  PS.UI.schloss(false);
  const r = ziehe(PS, p, 50, -40);
  assert.ok(!r || r.e !== auto, 'und nicht gezogen');
  assert.ok(!auto.held);
});

test('Versteckte Posen (Schrank, Standuhr, Puppentheater, Kleidertruhe, Wohnstil-Schränke): Ziehen holt die Figur heraus', () => {
  const fall = [['wardrobe', []], ['uhr:standuhr', ['uhr']], ['buehne:puppentheater', ['buehne']], ['schloss:kleidertruhe', ['schloss']],
    ['wohnstile:schlossschrank', ['wohnstile']], ['wohnstile:kapselschrank', ['wohnstile']], ['wohnstile:bauernschrank', ['wohnstile']]];
  for (const [typ, packs] of fall) {
    for (const zu of [true, false]) {
      const { PS, S } = spiel({ packs });
      PS.UI.schloss(zu);
      const o = finde(S, typ) || PS.World.addObject(S, { type: typ, loc: 'zuhause', level: 0, x: 150 });
      assert.ok(o, typ);
      const c = PS.Life.spawn(S, { stage: 'erwachsen', look: {}, home: 'zuhause' }, { loc: 'zuhause', level: o.level, x: o.x + 5 });
      benutzt(PS, S, c, o, 0);
      assert.ok(PS.Sim.poseDef(PS.Sim.poseName(c)).hidden, typ + ': Pose versteckt');
      const r = PS.Loc.of(o).objRect(o), ox = o.x;
      PS.view.camX = Math.round(r.x + r.w / 2 - PS.view.viewW / 2);
      PS.UI.clampCam();
      const res = ziehe(PS, [r.x + r.w / 2, r.y + r.h / 2], 50, -40);
      assert.ok(res && res.kind === 'char' && res.e === c, typ + (zu ? ' zu' : ' offen') + ': Figur am Finger');
      assert.ok(!o.held && o.x === ox, typ + ': Möbel bleibt stehen');
    }
  }
});

test('Ausgewählte Figur woanders: ohne Personenleiste reagiert ein Möbel mit use wie ohne Auswahl (nicht stumm)', () => {
  const { PS, S } = spiel({ packs: ['fahrzeuge', 'spielplatz'] });
  PS.Settings.set('kern', 'personenleiste', false);   // hd-11: mit Leiste reist die Ausgewählte her (personenleiste.test.js)
  const auto = finde(S, 'fahrzeuge:auto'), mama = PS.Sim.findChar(S, 'mama');
  PS.World.removeObject(S, finde(S, 'fahrzeuge:garage').id);
  PS.Sim.Cmd.select(S, mama);
  PS.Sim.cancel(S, mama);
  mama.loc = 'spielplatz'; mama.level = 0; mama.y = PS.Loc.get('spielplatz').floorY(0);
  assert.strictEqual(PS.Life.locOf(mama), 'spielplatz');
  let getippt = 0;
  PS.on('objectTapped', (e) => { if (e && e.o === auto) getippt++; });
  const orig = PS.R.types['fahrzeuge:auto'].tap;
  let hupe = 0;
  PS.R.types['fahrzeuge:auto'].tap = function (S2, o) { hupe++; return orig.apply(this, arguments); };
  const p = aufsAuto(PS, auto), V = PS.view;
  tap(PS, p[0] - V.camX, p[1] + (V.extra || 0));
  PS.R.types['fahrzeuge:auto'].tap = orig;
  assert.ok(hupe + getippt > 0, 'das Auto reagiert (hupt)');
  assert.notStrictEqual(mama.goal && mama.goal.objId, auto.id);
});

// ---------------------------------------------------------------------------
// hd-7: Der „einfache Möbel-Schutz“ der lebendigen Puppenstube (plan/10) ist das Möbel-Schloss: Der Eintrag im
// Elternmenü liest und setzt denselben Zustand je Spiel wie der Knopf (S.ext.kern.moebelFrei), kein Geräte-Wert.
test('hd-7: Eltern „Möbel-Schloss zu“ ist derselbe Zustand wie der Knopf (je Spiel, im Spielstand)', () => {
  const { PS, S } = spiel({ packs: ['einrichten'] });
  const E = PS.Eltern;
  const wert = () => E.model().settings.find((x) => x.pack === 'kern' && x.key === 'moebelSchloss');
  assert.ok(wert(), 'Eintrag im Elternmenü');
  assert.strictEqual(wert().value, true, 'Standard zu');
  assert.ok(!E.model().settings.some((x) => x.key === 'moebelSperre'), 'keine zweite Möbel-Sperre');
  assert.ok(/aus/.test(E.set('kern', 'moebelSchloss', false)));
  assert.strictEqual(PS.UI.schloss(), false, 'Knopf zeigt offen');
  assert.strictEqual(S.ext.kern.moebelFrei, true, 'im Spielstand');
  assert.strictEqual(PS.Settings.get('kern', 'moebelSchloss'), true, 'nichts im Gerätespeicher');
  const k = PS.UI.layout().schloss;
  PS.UI.input.down(k.x + 8, k.y + 8); PS.UI.input.up(k.x + 8, k.y + 8);
  assert.strictEqual(PS.UI.schloss(), true);
  assert.strictEqual(wert().value, true, 'Elternmenü folgt dem Knopf');
  // ein anderes Spiel hat sein eigenes Schloss
  const S2 = PS.Sim.newState();
  assert.strictEqual(PS.UI.schloss(undefined, S2), true);
});

test('hd-7: Ein Schritt zurück respektiert das Schloss (zu: kein Pfeil für Möbel; auf: Pfeil wieder da und wirkt)', () => {
  const { PS, S } = spiel();
  const obj = S.objects.find((o) => o.id === 'pflanze_unten') || S.objects.find((o) => PS.TYPES[o.type].movable && o.level === 0);
  PS.UI.schloss(false);
  const r = PS.Loc.of(obj).objRect(obj), old = [obj.level, obj.x];
  const V = PS.view, from = [r.x + r.w / 2 - V.camX, r.y + r.h / 2];
  PS.UI.input.down(from[0], from[1]);
  for (let i = 1; i <= 6; i++) PS.UI.input.move(from[0] + ((220 - from[0]) * i) / 6, from[1] + ((95 - from[1]) * i) / 6);
  PS.UI.input.up(220, 95);
  assert.notDeepStrictEqual([obj.level, obj.x], old, 'verschoben');
  const pfeil = () => PS.UI.layout().buttons.find((b) => b.id === 'kern:zurueckstellen');
  assert.ok(pfeil(), 'Pfeil da');
  PS.UI.schloss(true);
  assert.ok(!pfeil(), 'Schloss zu: kein Pfeil für ein Möbel');
  assert.strictEqual(PS.UI.undoPlacement(), false, 'und kein Zurückstellen');
  assert.notDeepStrictEqual([obj.level, obj.x], old);
  PS.UI.schloss(false);
  assert.ok(pfeil(), 'Schloss auf: der Pfeil ist wieder da');
  assert.strictEqual(PS.UI.undoPlacement(), true);
  assert.deepStrictEqual([obj.level, obj.x], old);
});
