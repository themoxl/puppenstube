// Tests für das Pack charakter (Eigenschaften, Können & Wünsche) gegen den echten Kern (core-v2).
// Ereignisse und tickSlow rufen einige Tests direkt auf, damit sie nicht minutenlang laufen müssen.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const H = require('../helpers/harness');

// Probe-Pack: Geldanbieter (an/aus), ein Hand-Ding mit Fähigkeit kochen, Möbel ohne skill (Beet, Herd)
const PROBE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ps-charakter-')), '90-probegeld.js');
fs.writeFileSync(PROBE, `(function (PS) {
  const typ = (tag) => ({ w: 12, h: 8, place: 'beides', layer: PS.LAYER.SMALL, tags: [tag], draw() {}, use: { ads: { fun: 5 }, dur: 5, slots: [6] } });
  PS.Packs.register({ id: 'probegeld', version: 1, coreApi: 2,
    provides: { wallet: { enabled(S) { return !S._geldAus; }, earn(S, n) { S._verdient = (S._verdient || 0) + n; } } },
    types: { 'probegeld:beet': typ('beet'), 'probegeld:herd': typ('herd') },
    items: { 'probegeld:kuchen': { draw() {}, wert: 2, skill: 'kochen' } } });
})(globalThis.PS = globalThis.PS || {});`);

// vm-Kontext hat eigene Prototypen: vor deepStrictEqual in reine Daten wandeln
const plain = (x) => JSON.parse(JSON.stringify(x));

function spiel(opts) {
  const g = H.game(Object.assign({ packs: ['charakter'], seed: 3 }, opts || {}));
  const def = g.PS.Packs.def('charakter');
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => g.PS.Sim.findChar(g.S, id));
  return { g, PS: g.PS, S: g.S, def, api: g.PS.Packs.api('charakter'), mama, papa, kind };
}
function objekt(PS, S, type, level, x) {
  const o = PS.World.addObject(S, { type, loc: 'zuhause', level, x });
  assert.ok(o, type);
  return o;
}

test('aktiv ohne Fehler, Anbieter von PS.Skills, Startfamilie hat je 2 Eigenschaften', () => {
  const { PS, S, api, mama, papa, kind } = spiel();
  assert.deepStrictEqual(plain(PS.Packs.errors()), []);
  assert.strictEqual(PS.Packs.provider('skills').id, 'charakter');
  assert.deepStrictEqual(plain(api.eigenschaften(S, mama)), ['lieb', 'kreativ']);
  assert.ok(PS.Skills.has(S, papa, 'sportlich'));
  assert.ok(!PS.Skills.has(S, kind, 'schlau'));
  assert.ok(api.setzeEigenschaften(S, kind, ['schlau', 'frech']));
  assert.ok(!api.setzeEigenschaften(S, kind, ['schlau', 'schlau']));
  assert.ok(PS.Skills.has(S, kind, 'schlau'));
});

test('Üben: Stufe n braucht n·3 Minuten, Stern mit Hüpfer und Ereignissen, Sterne sinken nie', () => {
  const { PS, S, def, api, kind } = spiel();
  api.setzeEigenschaften(S, kind, ['lieb', 'frech']);   // ohne Lern-Bonus
  const ev = [];
  PS.on('practice', (e) => ev.push('practice:' + e.skill));
  PS.on('charakter:stern', (e) => ev.push('stern:' + e.stufe));
  PS.Skills.practice(S, kind, 'sport', 179);
  assert.strictEqual(PS.Skills.level(S, kind, 'sport'), 0);
  PS.Skills.practice(S, kind, 'sport', 1);
  assert.strictEqual(PS.Skills.level(S, kind, 'sport'), 1);
  assert.strictEqual(kind._charakterStern.f, 'sport');
  assert.strictEqual(api.ueben(S, kind, 'sport', 360), 2);
  // der Stern kommt beim Gutschreiben, das Ereignis practice sendet der Dienst danach
  assert.deepStrictEqual(ev, ['practice:sport', 'stern:1', 'practice:sport', 'stern:2', 'practice:sport']);
  assert.ok(S.particles.some((p) => p.kind === 'charakter:stern'));
  // weniger Übung im Spielstand (Unsinn) nimmt keinen Stern weg
  kind.ext.charakter.ueb.sport = 3;
  def.loaded(S);
  assert.strictEqual(PS.Skills.level(S, kind, 'sport'), 2);
  // schlau lernt schneller, unbekannte Fähigkeit und Babys üben nicht
  api.setzeEigenschaften(S, kind, ['schlau', 'frech']);
  api.ueben(S, kind, 'lernen', 120);
  assert.strictEqual(PS.Skills.level(S, kind, 'lernen'), 1);
  assert.strictEqual(api.ueben(S, kind, 'fliegen', 999), 0);
});

test('Möbel ohne skill üben über objectUseEnd (Tags), Typen mit skill übt nur der Kern', () => {
  const { PS, S, kind } = spiel({ extra: [PROBE] });
  PS.emit('objectUseEnd', { S, c: kind, o: objekt(PS, S, 'probegeld:beet', 0, 420), slot: 0, interrupted: false, t: 200 });
  assert.strictEqual(PS.Skills.level(S, kind, 'gaertnern'), 1);
  // Staffelei (skill malen) und Turnmatte (skill sport): nicht doppelt gutschreiben
  PS.emit('objectUseEnd', { S, c: kind, o: PS.Sim.findObj(S, 'staffelei'), slot: 0, interrupted: false, t: 600 });
  PS.emit('objectUseEnd', { S, c: kind, o: objekt(PS, S, 'charakter:turnmatte', 0, 440), slot: 0, interrupted: false, t: 600 });
  assert.strictEqual(PS.Skills.level(S, kind, 'malen'), 0);
  assert.strictEqual(PS.Skills.level(S, kind, 'sport'), 0);
  // Kind-Figuren lernen kochen nicht am heißen Herd
  PS.emit('objectUseEnd', { S, c: kind, o: objekt(PS, S, 'probegeld:herd', 0, 400), slot: 0, interrupted: false, t: 600 });
  assert.strictEqual(PS.Skills.level(S, kind, 'kochen'), 0);
  // echter Kern: Malen an der Staffelei schreibt Übung gut (type.skill)
  assert.ok(PS.Sim.Cmd.use(S, kind, PS.Sim.findObj(S, 'staffelei')));
  for (let i = 0; i < 600 && !(kind.ext.charakter.ueb.malen > 0); i++) PS.Sim.update(S, 0.1);
  assert.ok(kind.ext.charakter.ueb.malen > 0, 'Kern übt malen');
});

test('Wunsch: erscheint, wird egal wie erfüllt (Sternenregen, Glas, Münzen), Unerfülltes verschwindet still', () => {
  const { PS, S, def, api, kind } = spiel({ extra: [PROBE] });
  const d = kind.ext.charakter;
  d.wT = 0;
  S.time = 50;
  def.tickSlow(S);
  assert.ok(d.w && def.api.WUENSCHE.includes(d.w.id), 'Wunsch erscheint');
  // bestimmter Wunsch: malen, erfüllt über die Staffelei
  d.w = { id: 'malen', seit: 50, bis: 290 };
  const erfuellt = [];
  PS.on('charakter:wunschErfuellt', (e) => erfuellt.push(e.wunsch));
  PS.emit('objectUseEnd', { S, c: kind, o: PS.Sim.findObj(S, 'staffelei'), slot: 0, interrupted: false, t: 7 });
  assert.deepStrictEqual(erfuellt, ['malen']);
  assert.strictEqual(d.w, null);
  assert.strictEqual(S.ext.charakter.glas, 1);
  assert.ok(S._verdient >= 1 && S._verdient <= 3);
  assert.ok(S.particles.some((p) => p.kind === 'charakter:wunschstern'));
  // abgelaufen: verschwindet ohne Belohnung; Geld aus: keine Münzen, Wunsch klappt trotzdem
  d.w = { id: 'baden', seit: 0, bis: 10 };
  S.time = 300;
  def.tickSlow(S);
  assert.strictEqual(d.w, null);
  assert.strictEqual(S.ext.charakter.glas, 1);
  S._geldAus = true;
  const vorher = S._verdient;
  d.w = { id: 'freund', seit: 300, bis: 500 };
  PS.emit('chatEnd', { S, a: PS.Sim.findChar(S, 'papa'), b: kind });
  assert.strictEqual(S.ext.charakter.glas, 2);
  assert.strictEqual(S._verdient, vorher);
  assert.ok(api.aktuellerWunsch(S, kind) === null);
  // tune.wunschMuenzen (99-abstimmung setzt 1): genau 1 Münze je Wunsch
  S._geldAus = false;
  PS.Packs.tune('charakter', { wunschMuenzen: 1 });
  for (let i = 0; i < 5; i++) {
    const v = S._verdient;
    d.w = { id: 'malen', seit: 300, bis: 500 };
    PS.emit('objectUseEnd', { S, c: kind, o: PS.Sim.findObj(S, 'staffelei'), slot: 0, interrupted: false, t: 7 });
    assert.strictEqual(S._verdient - v, 1);
  }
});

test('eigener Wunsch eines anderen Packs (API wunsch mit doneOn) und Wunschblasen abschaltbar', () => {
  const { PS, S, def, api, kind, mama } = spiel();
  assert.ok(api.wunsch(S, kind, { icon: 'charakter:geschenk', doneOn: 'probe:fest' }));
  assert.strictEqual(api.aktuellerWunsch(S, kind).icon, 'charakter:geschenk');
  PS.emit('probe:fest', { S, c: mama });             // andere Figur: zählt nicht
  assert.ok(api.aktuellerWunsch(S, kind));
  PS.emit('probe:fest', { S, c: kind });
  assert.strictEqual(api.aktuellerWunsch(S, kind), null);
  assert.strictEqual(S.ext.charakter.glas, 1);
  PS.Settings.set('charakter', 'wuensche', false);
  mama.ext.charakter.wT = 0;
  def.tickSlow(S);
  assert.strictEqual(mama.ext.charakter.w, null);
});

test('Wunschplaetze gehoeren der sichtbaren eigenen Familie, nicht fernen NPCs', () => {
  const g = H.game({ seed: 3 });
  const { PS, S } = g;
  const def = PS.Packs.def('charakter');
  S._viewLoc = PS.Loc.home;
  S.selectedId = 'kind';
  for (const c of S.chars) if (c.ext && c.ext.charakter) c.ext.charakter.wT = 0;
  def.tickSlow(S);
  const aktive = S.chars.filter(c => c.ext && c.ext.charakter && c.ext.charakter.w);
  assert.deepStrictEqual(plain(aktive.map(c => c.id)), ['kind']);
});

test('Wunsch-Hinweis zeigt ein lokales Ziel ohne den Spielerbefehl vorherzunehmen', () => {
  const { PS, S, api, kind } = spiel();
  kind.ext.charakter.w = { id: 'malen', seit: 0, bis: 240 };
  S.selectedId = kind.id;
  const mode = kind.mode, obj = PS.Sim.findObj(S, 'staffelei');
  const z = api.wunschHinweis(S, kind);
  assert.equal(z.kind, 'obj');
  assert.equal(z.e, obj);
  assert.equal(kind.mode, mode);
  const bx = Math.round(kind.x + 8), by = Math.round(kind.y - PS.Sim.metricsOf(kind).h - 18);
  assert.equal(api.wunschTreffer(S, PS.Sim.locOf(kind), bx + 3, by + 3), kind);
  kind.ext.charakter.w = null;
  assert.ok(api.idee(S, kind), 'eine freiwillige Idee ohne Wartezeit');
});

test('Ideen-Reiter bietet Bildkarten zur freien Wahl, keine automatische Aufgabe', () => {
  const { PS, S, api, kind, mama } = spiel();
  kind.ext.charakter.w = null;
  mama.ext.charakter.w = { id: 'lesen', seit: 0, bis: 240 };
  PS.Packs.tune('charakter', { maxWuensche: 1 });
  const tab = api.ideenReiter(S, kind);
  assert.ok(tab && tab.items.length > 1);
  assert.equal(kind.ext.charakter.w, null, 'Tafel oeffnen hat noch nichts gewaehlt');
  const malen = tab.items.find(it => it.id === 'charakter:idee-malen');
  assert.ok(malen);
  assert.ok(malen.tap(S));
  assert.equal(api.aktuellerWunsch(S, kind).id, 'malen');
  assert.equal(api.aktuellerWunsch(S, mama), null, 'selbst gewaehlt statt zweite Blase');
  assert.equal(S.selectedId, kind.id);
  assert.equal(kind.mode, 'idle');
});

test('Freiwillige Geschichte Ausflug: Gruppenreise, wirklich picknicken und eigenes Foto, auch nach Neuladen', () => {
  let g = H.game({ packs: ['charakter', 'ausflug', 'album'], seed: 1 });
  let { PS, S } = g;
  let api = PS.Packs.api('charakter');
  PS.Regie.set(S, true);
  const tab = api.geschichtenReiter(S);
  assert.deepStrictEqual(plain(tab.items.map(it => it.id)), ['charakter:geschichte-picknick']);
  assert.equal(api.aktuelleGeschichte(S), null);
  assert.equal(api.geschichteStarten(S, 'picknick').schritt, 0);
  assert.equal(api.geschichteStarten(S, 'pfannkuchen'), null, 'fehlendes Pack');
  const mama = PS.Sim.findChar(S, 'mama'), kind = PS.Sim.findChar(S, 'kind');
  assert.ok(PS.Loc.travelGroup(S, [mama.id, kind.id], 'ausflug', { fromUser: true }));
  g.run(30);
  assert.equal(api.aktuelleGeschichte(S).schritt, 1);
  const picknick = S.objects.find(o => o.type === 'ausflug:picknick');
  assert.ok(PS.Sim.Cmd.use(S, kind, picknick));
  g.run(20);
  assert.equal(api.aktuelleGeschichte(S).schritt, 2);
  g = g.reload(); ({ PS, S } = g); api = PS.Packs.api('charakter');
  assert.equal(api.aktuelleGeschichte(S).schritt, 2);
  const album = PS.Packs.api('album');
  album.autoFoto(S, 'ausflug', { loc: 'ausflug', chars: [PS.Sim.findChar(S, 'kind')] });
  assert.equal(api.aktuelleGeschichte(S).schritt, 2, 'Autofoto ist kein eigenes Foto');
  assert.ok(album.foto(S, { loc: 'ausflug' }));
  assert.equal(api.aktuelleGeschichte(S).schritt, 3);
  const bilder = [];
  api.geschichtenReiter(S).items[0].draw({ R() {}, bigIcon(icon) { bilder.push(icon); } }, 0, 0, 48, 44);
  assert.deepStrictEqual(bilder, ['ausflug:huegel', 'hunger', 'album:kamera']);
  assert.ok(api.geschichteAbbrechen(S));
  assert.equal(api.aktuelleGeschichte(S), null);
});

test('Freiwillige Geschichte Pfannkuchen: wirklich kochen, Familie rufen und essen; jederzeit abbrechbar', () => {
  const { g, PS, S, api, mama, kind } = spiel({ packs: ['charakter', 'kochen'] });
  PS.Regie.set(S, true);
  assert.equal(api.geschichteStarten(S, 'pfannkuchen').schritt, 0);
  const kochen = PS.Packs.api('kochen'), herd = S.objects.find(o => PS.World.hasTag(o, 'herd'));
  const glocke = S.objects.find(o => PS.World.hasTag(o, 'essensglocke'));
  assert.equal(api.geschichteHinweis(S).kind, 'obj');
  kochen.laeuten(S, glocke, mama);
  assert.equal(api.aktuelleGeschichte(S).schritt, 0, 'Reihenfolge der Geschichte');
  assert.ok(kochen.kochen(S, herd, 'suppe', mama));
  assert.equal(api.aktuelleGeschichte(S).schritt, 0, 'kein beliebiges Essen');
  const essen = kochen.kochen(S, herd, 'pfannkuchen', mama);
  assert.ok(essen);
  assert.equal(api.aktuelleGeschichte(S).schritt, 1);
  kochen.laeuten(S, glocke, mama);
  assert.equal(api.aktuelleGeschichte(S).schritt, 2);
  assert.ok(PS.Sim.Cmd.use(S, kind, essen));
  g.run(30);
  assert.equal(api.aktuelleGeschichte(S).schritt, 3);
  assert.ok(api.geschichteAbbrechen(S));
  const glas = S.ext.charakter.glas;
  assert.equal(api.geschichteStarten(S, 'pfannkuchen').schritt, 0);
  assert.ok(api.geschichteAbbrechen(S));
  assert.equal(S.ext.charakter.glas, glas, 'keine Spielpunkte durch Geschichtenwahl');
});

test('Bild und Handlung stimmen: Pfannkuchen statt beliebigem Essen, konkreter Freund', () => {
  const { PS, S, api, kind, papa, mama } = spiel({ packs: ['charakter', 'kochen'] });
  kind.ext.charakter.w = { id: 'essen', seit: 0, bis: 240 };
  const brot = objekt(PS, S, 'kochen:toast', 0, 410);
  PS.emit('objectUseEnd', { S, c: kind, o: brot, interrupted: false, t: 4 });
  assert.ok(api.aktuellerWunsch(S, kind));
  const pfannkuchen = objekt(PS, S, 'kochen:pfannkuchen', 0, 415);
  PS.emit('objectUseEnd', { S, c: kind, o: pfannkuchen, interrupted: false, t: 4 });
  assert.equal(api.aktuellerWunsch(S, kind), null);
  kind.ext.charakter.w = { id: 'freund', seit: 0, bis: 240, ziel: papa.id };
  PS.emit('chatEnd', { S, a: kind, b: mama });
  assert.ok(api.aktuellerWunsch(S, kind));
  PS.emit('chatEnd', { S, a: kind, b: papa });
  assert.equal(api.aktuellerWunsch(S, kind), null);
});

test('Sternenglas und Turnmatte: antippen reagiert sofort, Figur benutzt sie (Cmd.use)', () => {
  const { PS, S, kind } = spiel();
  const glas = objekt(PS, S, 'charakter:sternenglas', 1, 150);
  const matte = objekt(PS, S, 'charakter:turnmatte', 0, 420);
  const n = S.particles.length;
  PS.Sim.Cmd.tapObj(S, glas);
  PS.Sim.Cmd.tapObj(S, matte);
  assert.ok(glas.state.wiggle > 0 && matte.state.wiggle > 0);
  assert.ok(S.particles.length > n);
  assert.ok(PS.Sim.Cmd.use(S, kind, glas));
  let benutzt = false;
  for (let i = 0; i < 300 && !benutzt; i++) {
    PS.Sim.update(S, 0.1);
    benutzt = kind.mode === 'use' && kind.use.objId === glas.id && kind.use.pose === 'charakter:staunen';
  }
  assert.ok(benutzt, 'Kind staunt am Sternenglas');
  const papa = PS.Sim.findChar(S, 'papa');
  assert.ok(PS.Sim.Cmd.use(S, papa, matte));
});

test('Filter: sportlich läuft schneller, lieb umarmt lieber, Können erhöht den Wert eines Dings', () => {
  const { PS, S, api, mama, papa, kind } = spiel({ extra: [PROBE] });
  assert.ok(PS.filter('walkSpeed', 30, { S, c: papa }) > 30);
  assert.strictEqual(PS.filter('walkSpeed', 30, { S, c: mama }), 30);
  assert.strictEqual(PS.filter('actionScore', 10, { S, c: mama, action: 'kern:umarmen' }), 20);
  assert.strictEqual(PS.filter('actionScore', 10, { S, c: kind, action: 'kern:streicheln' }), 20);
  assert.strictEqual(PS.filter('actionScore', 10, { S, c: kind, action: 'kern:schlendern' }), 10);
  // lieb × verschmust × Wunsch umarmen wäre ×6,4: gedeckelt auf tune.maxFaktor (2,5)
  api.setzeEigenschaften(S, kind, ['lieb', 'verschmust']);
  kind.ext.charakter.w = { id: 'umarmen', seit: 0, bis: 999 };
  assert.strictEqual(PS.filter('actionScore', 10, { S, c: kind, action: 'kern:umarmen' }), 25);
  assert.strictEqual(PS.filter('itemValue', 2, { S, c: papa, item: 'probegeld:kuchen' }), 2);
  api.ueben(S, papa, 'kochen', 600);              // höchstens 600 s je Aufruf
  api.ueben(S, papa, 'kochen', 480);
  assert.strictEqual(PS.Skills.level(S, papa, 'kochen'), 3);
  assert.strictEqual(PS.Wallet.value(S, 'probegeld:kuchen', papa), 3);
});

test('Unsinnsdaten werden gesäubert (packweit und je Figur)', () => {
  const { S, def, kind } = spiel();
  assert.deepStrictEqual(plain(def.save.sanitize({ glas: 'viel' })), { glas: 0 });
  assert.deepStrictEqual(plain(def.save.sanitize(undefined)), { glas: 0 });
  assert.deepStrictEqual(plain(def.save.sanitize({ glas: 1e9 })), { glas: 9999 });
  kind.ext.charakter = { eig: ['laut', 'laut', 7], ueb: { sport: 'x', malen: -5, kochen: 1e12 }, st: { sport: 9, lernen: NaN },
    w: { id: 'gibtsnicht' }, wT: Infinity };
  def.loaded(S);
  const d = plain(kind.ext.charakter);
  assert.deepStrictEqual(d.eig, ['verspielt', 'tierlieb']);
  assert.deepStrictEqual(d.st, { kochen: 5, sport: 5 });
  assert.strictEqual(d.w, null);
  assert.strictEqual(d.wT, null);
  assert.doesNotThrow(() => JSON.stringify(S));
  def.loaded(S);
  assert.deepStrictEqual(plain(kind.ext.charakter), d, 'zweimal säubern ändert nichts');
});

test('Zeichnen: Blasen, Glasschein, Anzeige oben links, Partikel, Familienbuch-Seite ohne Zufall, im Budget', () => {
  for (const art of [true, false]) {                  // mit HD-Bildern und ohne (Mischbetrieb: alter Code)
    const { PS, S, api, kind, mama } = spiel({ art });
    objekt(PS, S, 'charakter:sternenglas', 0, 300);
    S.ext.charakter.glas = 30;
    kind.ext.charakter.w = { id: 'tier', seit: 0, bis: 999 };
    mama.ext.charakter.w = { id: 'eigen', icon: 'charakter:herz', ev: [], seit: 0, bis: 999 };
    api.ueben(S, kind, 'malen', 300);
    S.clock = 0.85;
    S.selectedId = 'kind';
    const cc = PS.Debug.countingContext();
    const r0 = PS.U.rngCalls();
    PS.Art.begin(cc, H.VIEW);
    const view = { loc: 'zuhause', camX: 0, viewW: 504, H: 216, extra: 0, night: true };
    for (const h of PS.R.render.filter((x) => x.id.indexOf('charakter:') === 0)) {
      cc.reset();
      h.draw(PS.Art, S, view);
      assert.ok(cc.counts.fillRect + cc.counts.drawImage <= 300, h.id + ': ' + cc.counts.fillRect);
    }
    cc.reset();
    assert.strictEqual(PS.Render.glow(S, view), 1, 'Glanz-Durchgang des Kerns zeichnet das Glas');
    assert.ok(cc.counts.fillRect + cc.counts.drawImage <= 20, 'Glasschein ' + cc.counts.fillRect);
    cc.reset();
    PS.R.ui.selHud.find((x) => x.id === 'charakter:eigenschaften').draw(PS.Art, S, kind, 40, 4);
    api.zeichneSeite(S, kind, 10, 10);
    for (const name of ['charakter:stern', 'charakter:wunschstern']) {
      const c2 = PS.Debug.countingContext();
      PS.Art.begin(c2, H.VIEW);
      PS.R.particles[name](PS.Art, { seed: 0.7 }, 20.4, 30.6);
      assert.ok(c2.counts.fillRect + c2.counts.drawImage <= 3, name);
      assert.strictEqual(c2.counts.nan, 0, name);
    }
    assert.strictEqual(PS.U.rngCalls(), r0, 'Zeichnen ruft den Zufall nicht auf');
    assert.strictEqual(cc.counts.nan, 0);
  }
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §9): drawImage-Protokoll des Zähl-Kontexts, fehlende Frames über PS.Sprites.stats
const ART = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'packs', '37-charakter', 'art', 'charakter.json'), 'utf8'));
const FRAMES = Object.keys(ART.frames);
function zaehler(PS) {
  const cc = PS.Debug.countingContext({ log: true, sprites: true });
  PS.Art.begin(cc, H.VIEW);
  return cc;
}

test('HD: jeder Typ zeichnet über sprite (Füllstand, Tag/Nacht, Funkeln, eingedrückt), keine fehlenden Frames', () => {
  const { g, PS, S } = spiel();
  const typen = Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === 'charakter');
  assert.deepStrictEqual(typen.sort(), ['charakter:sternenglas', 'charakter:turnmatte']);
  const erreicht = new Set();
  for (const typ of typen) {
    assert.strictEqual(typeof PS.R.types[typ].sprite, 'function', typ + ': sprite');
    assert.strictEqual(typeof PS.R.types[typ].draw, 'function', typ + ': draw bleibt als Rückfall bis H3');
    for (const glas of [0, 1, 4, 5, 8, 9, 12, 40]) {
      S.ext.charakter.glas = glas;
      for (const night of [false, true]) {
        for (const time of [0, 0.37, 0.7, 1.1, 1.4, 2.9]) {
          S.time = time;
          for (const state of [{}, { wiggle: 0.2 }, { wiggle: 1 }]) {
            const r = g.draw(typ, { night, state });
            const was = typ + ' glas ' + glas + (night ? ' nachts' : '') + ' t ' + time + ' ' + JSON.stringify(state);
            assert.deepStrictEqual(r.missing, [], was + ': fehlende Frames');
            assert.strictEqual(r.fillRect, 0, was + ': zeichnet noch Rechtecke');
            assert.ok(r.drawImage >= 1 && r.drawImage <= 2, was + ': ' + r.drawImage + ' drawImage');
            assert.strictEqual(r.rngCalls + r.nan, 0, was);
            for (const n of r.sprites) { assert.ok(n.indexOf(typ) === 0, was + ': fremder Frame ' + n); erreicht.add(n); }
          }
        }
      }
    }
  }
  // Füllstand → Stufe: 0 leer, 1–4 wenig, 5–8 halb, 9–12 voll (mehr als 12 bleibt voll)
  const tp = PS.R.types['charakter:sternenglas'];
  const o = { state: { wiggle: 0 } };
  const stufe = (glas, night) => { S.ext.charakter.glas = glas; S.time = 0; return tp.sprite(o, S, night); };
  assert.deepStrictEqual([0, 1, 4, 5, 8, 9, 12, 99].map((n) => stufe(n, false)), ['charakter:sternenglas',
    'charakter:sternenglas.wenig.0', 'charakter:sternenglas.wenig.0', 'charakter:sternenglas.halb.0', 'charakter:sternenglas.halb.0',
    'charakter:sternenglas.voll.0', 'charakter:sternenglas.voll.0', 'charakter:sternenglas.voll.0']);
  assert.strictEqual(stufe(6, true), 'charakter:sternenglas.halb.nacht.0');
  // jeder Typ-Frame des Blatts ist erreichbar (Schein-Frames über glowSprite, Test unten)
  const typFrames = FRAMES.filter((n) => /^charakter:/.test(n) && n.indexOf('.schein.') < 0);
  assert.deepStrictEqual(typFrames.filter((n) => !erreicht.has(n)), []);
});

test('HD: Anker im drawImage-Protokoll (Glas unten links, Funkeln über Pivot, Matte 2w×2h)', () => {
  const { PS, S } = spiel();
  const glas = objekt(PS, S, 'charakter:sternenglas', 0, 300);
  const matte = objekt(PS, S, 'charakter:turnmatte', 0, 420);
  S.ext.charakter.glas = 0;
  S.time = 0;
  glas.state.wiggle = 0.0001;                          // Funkeln an, Wackeln (Versatz) praktisch 0
  let cc = zaehler(PS);
  PS.Art.drawObject(S, glas, false);
  const r = PS.Loc.of(glas).objRect(glas);
  assert.deepStrictEqual(plain(cc.log), ['I charakter:sternenglas ' + r.x + ' ' + r.y + ' 10 13 1 ',
    'I charakter:sternenglas.funkeln ' + (r.x - 1) + ' ' + (r.y - 4) + ' 12 17 1 ']);
  matte.state.wiggle = 0.5;
  cc = zaehler(PS);
  PS.Art.drawObject(S, matte, false);
  const rm = PS.Loc.of(matte).objRect(matte);
  const dx = Number(cc.log[0].split(' ')[2]);
  assert.ok(Math.abs(dx - rm.x) <= 1, 'Matte wackelt höchstens 1 px');
  assert.strictEqual(cc.log[0].replace(/^(I \S+) \S+/, '$1'), 'I charakter:turnmatte.gedrueckt ' + rm.y + ' 26 5 1 ');
});

test('HD: Nachtschein über glowSprite im Glanz-Durchgang des Kerns, ohne eigene Leucht-Schleife', () => {
  const { PS, S } = spiel();
  assert.ok(!PS.R.render.some((h) => h.id === 'charakter:glasschein'), 'kein eigener Render-Hook mehr');
  const glas = objekt(PS, S, 'charakter:sternenglas', 0, 300);
  const r = PS.Loc.of(glas).objRect(glas);
  const view = { loc: 'zuhause', camX: 0, viewW: 504, H: 216, extra: 0, night: true };
  const erreicht = new Set();
  for (const [n, stufe] of [[0, null], [2, 'wenig'], [7, 'halb'], [12, 'voll']]) {
    S.ext.charakter.glas = n;
    const cc = zaehler(PS);
    PS.Render.glow(S, view);
    if (!stufe) { assert.strictEqual(cc.counts.fillRect + cc.counts.drawImage, 0, 'leeres Glas leuchtet nicht'); continue; }
    assert.deepStrictEqual(plain(cc.sprites), ['charakter:sternenglas.schein.' + stufe]);
    assert.strictEqual(cc.log[0], 'I charakter:sternenglas.schein.' + stufe + ' ' + r.x + ' ' + r.y + ' 10 13 1 ');
    assert.strictEqual(cc.counts.fillRect, 2, 'weicher Schein bleibt Code');
    erreicht.add(cc.sprites[0]);
  }
  assert.deepStrictEqual(FRAMES.filter((f) => f.indexOf('.schein.') > 0).filter((f) => !erreicht.has(f)), []);
  // tagsüber kein Glanz-Durchgang
  const cc = zaehler(PS);
  assert.strictEqual(PS.Render.glow(S, Object.assign({}, view, { night: false })), 0);
  assert.strictEqual(cc.counts.drawImage, 0);
});

test('HD: Symbole, Plakette, Kachel, Sterne, Wunschblase und Partikel aus dem Blatt, ohne Rechtecke', () => {
  const { PS, S, api, kind } = spiel();
  const vorher = H.missingNow(PS);
  // jedes Symbol über A.icon (icon.charakter:<name>), kurzer und registrierter Name
  for (const n of Object.keys(PS.R.icons).filter((k) => k.indexOf('charakter:') === 0)) {
    const cc = zaehler(PS);
    api.symbol(n.slice('charakter:'.length), 10, 20);
    api.symbol(n, 10.4, 20);
    assert.deepStrictEqual(plain(cc.log), ['I icon.' + n + ' 10 20 7 7 1 ', 'I icon.' + n + ' 10 20 7 7 1 '], n);
  }
  // Kern-Symbol bleibt Kern-Symbol ('note' gehört dem Pack, 'heart' dem Kern)
  let cc = zaehler(PS);
  api.symbol('note', 0, 0);
  assert.deepStrictEqual(plain(cc.sprites), ['icon.charakter:note']);
  // Familienbuch-Seite: 2 Plaketten + 2 Symbole, 7 × (Kachel + Symbol + 5 Sterne)
  cc = zaehler(PS);
  api.zeichneSeite(S, kind, 10, 10);
  assert.strictEqual(cc.counts.fillRect, 0);
  assert.strictEqual(cc.counts.drawImage, 4 + 7 * 7);
  assert.strictEqual(cc.log[0], 'I ui.charakter:plakette 18 10 11 11 1 ');
  for (const n of ['ui.charakter:plakette', 'ui.charakter:kachel', 'ui.charakter:stern.leer']) assert.ok(cc.sprites.includes(n), n);
  cc = zaehler(PS);
  api.zeichneStern(3, 4, true);
  assert.deepStrictEqual(plain(cc.log), ['I ui.charakter:stern.voll 3 4 5 5 1 ']);
  // Wunschblase über dem Kopf: Blase (mit Funkeln im 1-Hz-Takt) + Wunschbild, Pivot = Innenecke
  for (const c of S.chars) { if (c.ext.charakter) c.ext.charakter.w = null; c._charakterStern = null; }
  kind.ext.charakter.w = { id: 'malen', seit: 0, bis: 999 };
  kind.bubble = null;
  S.selectedId = 'kind';
  const hook = PS.R.render.find((h) => h.id === 'charakter:blasen');
  const view = { loc: 'zuhause', camX: 0, viewW: 504, H: 216, extra: 0, night: false };
  const blasen = new Set();
  for (const t of [0, 0.6]) {
    S.time = t;
    cc = zaehler(PS);
    hook.draw(PS.Art, S, view);
    assert.strictEqual(cc.counts.fillRect, 0, 'Blase ohne Rechtecke');
    const blase = cc.log.find((l) => l.indexOf('I ui.charakter:wunschblase') === 0).split(' ');
    const sym = cc.log.find((l) => l.indexOf('I icon.') === 0).split(' ');
    assert.deepStrictEqual([Number(sym[2]) - Number(blase[2]), Number(sym[3]) - Number(blase[3])], [6, 3], 'Symbol bei Innenecke + 2, + 1');
    assert.deepStrictEqual([blase[4], blase[5]], ['17', '16']);
    blasen.add(blase[1]);
  }
  assert.deepStrictEqual([...blasen].sort(), ['ui.charakter:wunschblase', 'ui.charakter:wunschblase.funkeln']);
  // Partikel: mittig (Pivot {3, 3}) im Halbpixel-Raster, Wunschstern-Farbe nach seed
  const view2 = Object.assign({ loc: 'zuhause' }, H.VIEW);
  const teil = (kind2, seed) => ({ kind: kind2, x: 100.3, y: 50.8, vx: 0, vy: 0, t: 0.1, life: 1, color: null, g: 0, floor: null, seed, loc: 'zuhause' });
  cc = zaehler(PS);
  PS.Art.drawParticles({ particles: [teil('charakter:stern', 0.5)].concat([0, 0.3, 0.6, 0.9].map((s) => teil('charakter:wunschstern', s))) }, view2);
  assert.strictEqual(cc.counts.fillRect, 0);
  assert.deepStrictEqual(plain(cc.log).map((l) => l.split(' ').slice(1, 6).join(' ')), ['p.charakter:stern 99 49.5 3.5 3.5']
    .concat(['gelb', 'rosa', 'tuerkis', 'glanz'].map((f) => 'p.charakter:wunschstern.' + f + ' 99 49.5 3.5 3.5')));
  assert.deepStrictEqual(H.missingSince(PS, vorher), []);
});

test('HD-Rückfall: ohne Bilddaten zeichnet der alte Code (Rechtecke), ohne Fehler', () => {
  const { g, PS, S, api, kind } = spiel({ art: false });
  for (const typ of ['charakter:sternenglas', 'charakter:turnmatte']) {
    S.ext.charakter.glas = 7;
    const r = g.draw(typ, { state: { wiggle: 1 } });
    assert.ok(r.fillRect > 0 && r.drawImage === 0, typ);
  }
  const cc = zaehler(PS);
  api.zeichneSeite(S, kind, 10, 10);
  assert.ok(cc.counts.fillRect > 0 && cc.counts.drawImage === 0);
  assert.deepStrictEqual(plain(PS.Packs.errors()), []);
});

test('Spielstand: Eigenschaften, Sterne, Wunsch und Glas hin und zurück, ohne und wieder mit Pack', () => {
  const { g, S, api, kind } = spiel();
  api.setzeEigenschaften(S, kind, ['schlau', 'musikalisch']);
  api.ueben(S, kind, 'musik', 600);
  kind.ext.charakter.w = { id: 'musik', seit: 1, bis: 200 };
  S.ext.charakter.glas = 4;
  g.roundtrip();
  const ohne = g.reload({ exclude: ['charakter'] });
  const wieder = ohne.reload();
  const k2 = wieder.PS.Sim.findChar(wieder.S, 'kind');
  assert.deepStrictEqual(plain(k2.ext.charakter.eig), ['schlau', 'musikalisch']);
  assert.strictEqual(wieder.PS.Skills.level(wieder.S, k2, 'musik'), 2);
  assert.strictEqual(wieder.S.ext.charakter.glas, 4);
});

test('Autonomie: Figur mit Wunsch plant charakter:wunsch und geht zur Staffelei', () => {
  const { g, PS, S, kind } = spiel();
  S.clock = 0.3;
  for (const n in kind.needs) kind.needs[n] = 90;
  kind.ext.charakter.w = { id: 'malen', seit: 0, bis: 999 };
  const plan = g.rank(kind).find((p) => p.id === 'charakter:wunsch');
  assert.ok(plan && plan.target === 'staffelei', 'Wunsch-Plan zur Staffelei');
  assert.ok(PS.Sim.Autonomy.runAction(S, kind, 'charakter:wunsch', plan.target, {}));
  assert.ok(kind.goal && kind.goal.objId === 'staffelei');
});

test('Wunsch-Sticker im Familienbuch: groß, in der Kachel, grau bis gefunden, danach bunt', () => {
  const { PS, S, def } = spiel({ packs: ['charakter', 'album'] });
  const al = PS.Packs.api('album');
  const items = al.stickerReiter(S).items.filter((it) => it.id.indexOf('charakter-wunsch-') >= 0);
  assert.strictEqual(items.length, def.api.WUENSCHE.length);
  const cc = PS.Debug.countingContext({ log: true });
  PS.Art.begin(cc, H.VIEW);
  const kachel = { x: 100, y: 60, w: 48, h: 44 };
  // Rechtecke der Kachel ohne den Kachelgrund (der füllt die ganze Kachel); Farben gezählt
  function male(it) {
    cc.reset();
    it.draw(PS.Art, kachel.x, kachel.y, kachel.w, kachel.h);
    assert.strictEqual(cc.counts.nan, 0);
    const box = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }, farben = new Set();
    for (const z of cc.log.slice(1)) {
      const [x, y, w, h, col] = z.split(',');
      box.x0 = Math.min(box.x0, +x); box.y0 = Math.min(box.y0, +y);
      box.x1 = Math.max(box.x1, +x + +w); box.y1 = Math.max(box.y1, +y + +h);
      farben.add(col);
    }
    assert.ok(box.x0 >= kachel.x && box.y0 >= kachel.y && box.x1 <= kachel.x + kachel.w && box.y1 <= kachel.y + kachel.h,
      it.id + ' liegt in der Kachel: ' + JSON.stringify(box));
    assert.ok(box.x1 - box.x0 >= 14 && box.y1 - box.y0 >= 14, it.id + ' ist groß genug: ' + JSON.stringify(box));
    return farben;
  }
  const grau = new Set();
  for (const it of items) for (const f of male(it)) grau.add(f);
  assert.ok(grau.size <= 2, 'grau: Rand und Fläche');
  const kind = PS.Sim.findChar(S, 'kind');
  for (const w of def.api.WUENSCHE) al.gefunden(S, 'charakter:wunsch-' + w, { c: kind });
  for (const it of items) assert.ok([...male(it)].some((f) => !grau.has(f)), it.id + ' bunt');
});

test('HD-Blatt: Wunschstern-Farben heißen nach Farbe, nichts sieht nach Animation ohne frameTag aus', () => {
  const blaetter = H.artSheets({ packs: ['charakter'] }).filter((sh) => sh.pack === 'charakter');
  assert.ok(blaetter.length >= 1);
  for (const sh of blaetter) {
    const names = Object.keys(sh.json.frames), owned = new Set();
    for (const t of (sh.json.meta && sh.json.meta.frameTags) || []) for (let i = t.from; i <= t.to; i++) owned.add(i);
    const lose = names.filter((nm, i) => {
      const m = /^(.*)\.(\d+)$/.exec(nm);
      return m && !owned.has(i) && names.includes(m[1] + '.0') && names.includes(m[1] + '.1');
    });
    assert.deepStrictEqual(lose, [], sh.file);
  }
  const alle = blaetter.flatMap((sh) => Object.keys(sh.json.frames));
  for (const f of ['gelb', 'rosa', 'tuerkis', 'glanz']) assert.ok(alle.includes('p.charakter:wunschstern.' + f), f);
});
