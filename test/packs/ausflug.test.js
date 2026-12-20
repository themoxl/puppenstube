// Tests für das Pack „Ausflug“ (src/packs/23-ausflug/). Schlank nach Elternwunsch „Gas geben“.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'ausflug';
const TAGE = { fruehling: 0, sommer: 8, herbst: 16, winter: 24 };
// Werte aus dem vm-Kontext haben eigene Prototypen: über JSON vergleichen
const gleich = (a, b, msg) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), msg);

function spiel(opts) {
  return H.game(Object.assign({ packs: [ID], seed: 3 }, opts || {}));
}
const api = (g) => g.PS.Packs.def(ID).api;
function jahreszeit(g, s) {
  g.S.day = TAGE[s];
  g.S.seasonOffset = 0;
  api(g).saisonPruefen(g.S);
}

// Ding am Hügel: das aufgestellte (Platzierung) oder ein neues
function stelle(g, type, x, state) {
  const S = g.S;
  let o = S.objects.find((e) => e.type === type && e.loc === ID);
  if (!o) o = g.PS.World.addObject(S, { type, loc: ID, level: 0, x });
  Object.assign(o.state, state || {});
  return o;
}
// Figuren an den Hügel stellen (ohne Reise)
function hin(g, wer, x) {
  const c = g.PS.Sim.findChar(g.S, wer);
  Object.assign(c, { loc: ID, level: 0, x, y: 190, mode: 'idle', route: [], goal: null });
  return c;
}
const tippen = (g, o) => g.PS.Sim.Cmd.tapObj(g.S, o);
// Typ-Tick in festen Schritten (genauer als g.run, ohne Autonomie)
function ticken(g, o, sek) {
  const t = g.PS.R.types[o.type];
  for (let i = 0; i < Math.round(sek / 0.1); i++) t.tick(g.S, o, 0.1);
}
function abhoeren(g, name) {
  const got = [];
  g.PS.on(name, (e) => got.push(e));
  return got;
}

test('Pack aktiviert: Ort, Platzierungen, Heimweg, Töne, Posen, Symbole, kein eigener Ausflugsschalter', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  gleich(PS.Packs.errors(), []);
  const L = PS.R.locations[ID];
  assert.strictEqual(L.width, 540);
  gleich(L.levels[0].walk, [6, 430], 'der Weg endet am Ufer');
  gleich(L.landing(500, 150), { level: 0, x: 430 }, 'niemand landet im Wasser');
  assert.strictEqual(PS.R.placements.filter((p) => p.loc === ID).length, 10);
  assert.strictEqual(g.S.objects.filter((o) => o.loc === ID).length, 10, 'alles steht nach newGame');
  assert.strictEqual(PS.Loc.portalOf(stelle(g, 'ausflug:heimweg')).to, 'zuhause', 'Heimweg führt nach Hause');
  for (const n of ['sled_whoosh', 'snow_pat', 'snow_crunch', 'ice_slide', 'ice_ting', 'kite_flap', 'leaves_jump', 'fish_reel',
    'fish_happy', 'fish_splash', 'pond_plop', 'duck_quack', 'frog_ribbit', 'cheer', 'squirrel_chirp', 'flower_chime', 'ball_roll']) {
    assert.ok(PS.audio.has('ausflug:' + n), n);
  }
  for (const name of Object.keys(PS.R.types)) {
    const u = PS.R.types[name].use;
    if (name.indexOf('ausflug:') === 0 && u) assert.ok(PS.R.poses[u.pose], name + ': Pose ' + u.pose);
  }
  for (const it of ['ausflug:drachen', 'ausflug:strauss']) assert.ok(PS.R.poses[PS.R.items[it].use.pose], it);
  for (const ic of [L.icon].concat(Object.keys(PS.R.icons).filter((n) => n.indexOf('ausflug:') === 0).map((n) => PS.R.icons[n]))) {
    assert.ok(ic.rows.length === 7 && ic.rows.every((r) => r.length === 7));
  }
  assert.ok(PS.R.actions['ausflug:schneeball'].ring, 'Schneeball steht im Miteinander-Rad');
  assert.ok(!(PS.Packs.def(ID).ui && PS.Packs.def(ID).ui.settings), 'Ausflugsschalter gehört dem Kern');
  for (const n of ['drachen_ding', 'bank', 'laterne']) assert.strictEqual(PS.R.types['ausflug:' + n].catalog.hidden, true, n);
});

test('Winter: Schneemann wächst mit jedem Tippen, fertig gibt es Ereignis und Zähler, dann hüpft der Hut', () => {
  const g = spiel();
  jahreszeit(g, 'winter');
  const fertig = abhoeren(g, 'ausflug:schneemann');
  const o = stelle(g, 'ausflug:spielwiese', 240);
  for (let i = 0; i < 6; i++) tippen(g, o);
  assert.strictEqual(o.state.stufe, 4);
  assert.strictEqual(fertig.length, 1, 'nur einmal fertig');
  assert.strictEqual(api(g).daten(g.S).schneemaenner, 1);
  assert.ok(o.state.wirbel > 0, 'Antippen danach: der Hut hüpft');
  assert.strictEqual(api(g).gefroren(g.S), true);
  g.check();
});

test('Herbst und Frühling: Laub wirbelt und wird zusammengerecht, Blumen wechseln Farbe, Schmetterlinge kommen', () => {
  const g = spiel();
  jahreszeit(g, 'herbst');
  const o = stelle(g, 'ausflug:spielwiese', 240);
  api(g).saisonPruefen(g.S);
  g.S.day = 0; api(g).saisonPruefen(g.S); g.S.day = 16; api(g).saisonPruefen(g.S);   // Wechsel füllt den Haufen
  assert.strictEqual(o.state.laub, 3);
  tippen(g, o);
  assert.ok(o.state.wirbel > 0);
  o.state.laub = 0;
  tippen(g, o);
  assert.strictEqual(o.state.laub, 3, 'flacher Haufen wird wieder zusammengerecht');
  assert.strictEqual(api(g).windig(g.S), true, 'im Herbst fliegen Drachen hoch');
  jahreszeit(g, 'sommer');
  const f0 = o.state.farbe;
  tippen(g, o);
  assert.strictEqual(o.state.farbe, (f0 + 1) % 4, 'Durchwechseln');
  assert.ok(o.state.falter > 0);
  assert.strictEqual(o.state.stufe, 0, 'kein Schneemann im Sommer');
  g.check();
});

test('Antippen: Hang, Picknick, Drachenkiste, Drachen, Bank und Laterne reagieren', () => {
  const g = spiel();
  const hang = stelle(g, 'ausflug:hang', 104), pick = stelle(g, 'ausflug:picknick', 276);
  const kiste = stelle(g, 'ausflug:drachenkiste', 326), ding = stelle(g, 'ausflug:drachen_ding', 300);
  const bank = stelle(g, 'ausflug:bank', 350), lat = stelle(g, 'ausflug:laterne', 224);
  tippen(g, hang); assert.ok(hang.state.ball > 0, 'etwas rollt den Hang hinunter');
  const snacks = [];
  for (let i = 0; i < 4; i++) { tippen(g, pick); snacks.push(pick.state.snack); }
  assert.deepStrictEqual(snacks, [1, 2, 3, 0], 'Durchwechseln: Brot, Beeren, Kuchen, Apfel');
  tippen(g, kiste); assert.ok(kiste.state.flieg > 0 && kiste.state.farbe === 1);
  tippen(g, ding); assert.strictEqual(ding.state.farbe, 1);
  tippen(g, bank); assert.ok(bank.state.hoernchen > 0, 'Eichhörnchen schaut heraus');
  tippen(g, lat); assert.strictEqual(lat.state.on, true);
  ticken(g, hang, 2); ticken(g, kiste, 3); ticken(g, bank, 3);
  assert.strictEqual(hang.state.ball + kiste.state.flieg + bank.state.hoernchen, 0, 'Animationen enden');
  g.run(10).check();
});

test('Teich: Fisch springt, Ente quakt, Frosch hüpft von Seerose zu Seerose; im Winter klingt nur das Eis', () => {
  const g = spiel();
  jahreszeit(g, 'sommer');
  const teich = stelle(g, 'ausflug:teich', 432), steg = stelle(g, 'ausflug:steg', 396), rosen = stelle(g, 'ausflug:seerosen', 484);
  tippen(g, teich);
  assert.ok(teich.state.welle > 0 && teich.state.sprung > 0);
  tippen(g, steg);
  assert.ok(steg.state.sprung > 0);
  assert.strictEqual(rosen.state.frosch, 0);
  tippen(g, rosen);
  ticken(g, rosen, 1);
  assert.strictEqual(rosen.state.frosch, 1, 'der Frosch sitzt jetzt auf der anderen Seerose');
  ticken(g, teich, 2);
  assert.strictEqual(teich.state.sprung, 0, 'der Fisch ist wieder im Wasser');
  // Tippen aufs Wasser unter der Uferlinie trifft Teich bzw. Seerosen (type.hit im Kern, keine Hotspots)
  const UI = g.PS.UI;
  UI.showLocation(ID, { instant: true });
  g.S.selectedId = null;
  const wasser = (x, y) => { const h = UI.hitWorld(x, y); UI._tap(h, { x, y }); return h.e && h.e.type; };
  assert.strictEqual(wasser(450, 205), 'ausflug:teich');
  assert.ok(teich.state.sprung > 0, 'Wasser antippen: ein Fisch springt');
  assert.strictEqual(wasser(536, 215), 'ausflug:teich', 'bis zum Bildrand');
  assert.strictEqual(wasser(500, 194), 'ausflug:seerosen');
  assert.ok(rosen.state.sprung > 0, 'Seerose antippen: der Frosch hüpft');
  ticken(g, rosen, 1);
  assert.strictEqual(rosen.state.frosch, 0, 'und wieder zurück');
  jahreszeit(g, 'winter');
  tippen(g, teich);
  assert.ok(teich.state.rutsch > 0, 'eine Ente rutscht übers Eis');
  tippen(g, rosen);
  ticken(g, rosen, 1);
  assert.strictEqual(rosen.state.frosch, 0, 'im Winter hüpft niemand');
  g.check();
});

test('Rodeln: hinaufstapfen, hinuntersausen, jubeln; die Pose folgt dem Hang', () => {
  const g = spiel();
  jahreszeit(g, 'winter');
  const o = stelle(g, 'ausflug:hang', 104);
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  const t = g.PS.R.types['ausflug:hang'], pose = g.PS.R.poses['ausflug:hang'];
  const gerodelt = abhoeren(g, 'ausflug:gerodelt');
  t.use.start(g.S, kind, o);
  kind.mode = 'use';
  assert.strictEqual(kind._ausflug.m, 'rodeln');
  const phasen = [], ys = [];
  for (let i = 0; i < 60; i++) {
    t.tick(g.S, o, 0.1);
    if (phasen[phasen.length - 1] !== kind._ausflug.p) phasen.push(kind._ausflug.p);
    ys.push(pose.anchor(g.S, kind, o).y);
  }
  assert.deepStrictEqual(phasen, [1, 2, 3, 4, 5]);
  const oben = Math.min.apply(null, ys), unten = ys[ys.length - 1];
  assert.ok(unten - oben >= 55, 'von oben bis zum Fuß des Hügels');
  t.use.end(g.S, kind, o, false);
  assert.strictEqual(gerodelt.length, 1);
  assert.strictEqual(api(g).daten(g.S).rodeln, 1);
  assert.strictEqual(o.state.nutzer, '');
  jahreszeit(g, 'sommer');
  t.use.start(g.S, kind, o);
  assert.strictEqual(kind._ausflug.m, 'kullern', 'im Sommer kullert man hinunter');
});

test('Angeln: fangen und freilassen, jede Fischart wird gezählt; im Winter nur sitzen', () => {
  const g = spiel();
  jahreszeit(g, 'sommer');
  const o = stelle(g, 'ausflug:steg', 396);
  const papa = g.PS.Sim.findChar(g.S, 'papa');
  const t = g.PS.R.types['ausflug:steg'];
  const faenge = abhoeren(g, 'ausflug:fang');
  for (let n = 0; n < 4; n++) {
    t.use.start(g.S, papa, o);
    papa.mode = 'use';
    const phasen = [];
    for (let i = 0; i < 90; i++) {
      t.tick(g.S, o, 0.1);
      if (phasen[phasen.length - 1] !== papa._ausflug.p) phasen.push(papa._ausflug.p);
    }
    if (n === 0) assert.deepStrictEqual(phasen, [1, 2, 3, 4, 5, 6], 'auswerfen, warten, Schwimmer taucht, zeigen, freilassen, winken');
    t.use.end(g.S, papa, o, false);
  }
  const d = api(g).daten(g.S);
  assert.strictEqual(d.fische, 4);
  assert.deepStrictEqual(Array.from(api(g).fische(g.S)), [true, true, true, true], 'vier verschiedene Fische');
  assert.strictEqual(faenge.length, 4);
  jahreszeit(g, 'winter');
  t.use.start(g.S, papa, o);
  assert.strictEqual(papa._ausflug.m, 'sitzen');
  t.use.end(g.S, papa, o, false);
  assert.strictEqual(api(g).daten(g.S).fische, 4, 'durchs Eis wird nicht geangelt');
});

test('Benutzen über Cmd.use: jede Figur kommt hin und wieder los', () => {
  const typen = [['ausflug:hang', 'kind', 104], ['ausflug:spielwiese', 'kind', 240], ['ausflug:picknick', 'mama', 276],
    ['ausflug:drachenkiste', 'papa', 326], ['ausflug:bank', 'mama', 350], ['ausflug:steg', 'papa', 396], ['ausflug:teich', 'kind', 432]];
  for (const [type, wer, x] of typen) {
    const g = spiel();
    const o = stelle(g, type, x);
    const c = hin(g, wer, 200);
    assert.ok(g.PS.Sim.Cmd.use(g.S, c, o), type + ': ' + wer + ' geht hin');
    g.run(45);
    g.check();
  }
});

test('Benutzen mit Wirkung: Spaß steigt, Drachen kommt in die Hand, Blumenstrauß nach dem Pflücken', () => {
  const g = spiel();
  jahreszeit(g, 'sommer');
  const kiste = stelle(g, 'ausflug:drachenkiste', 326), wiese = stelle(g, 'ausflug:spielwiese', 240);
  const papa = hin(g, 'papa', 300), mama = hin(g, 'mama', 260);
  papa.needs.fun = 30; mama.needs.fun = 30;
  g.PS.Sim.Cmd.use(g.S, papa, kiste);
  g.PS.Sim.Cmd.use(g.S, mama, wiese);
  g.run(40);
  assert.ok(papa.needs.fun > 30);
  assert.strictEqual(papa.item, 'ausflug:drachen');
  assert.strictEqual(mama.item, 'ausflug:strauss');
  g.check();
});

test('Autonomie: Ausflug nur, wenn der Kern ihn erlaubt; Schneeball im Winter; nachts heim mit dem Kind', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  S.clock = 0.3;
  const [mama, kind] = ['mama', 'kind'].map((id) => PS.Sim.findChar(S, id));
  for (const c of S.chars) for (const n in c.needs) c.needs[n] = 90;
  const geht = (c) => g.rank(c).some((p) => p.id === 'ausflug:hingehen');
  assert.ok(geht(mama));
  PS.Settings.set('kern', 'ausfluege', false);
  assert.ok(!geht(mama), 'Eltern-Schalter „allein Ausflüge“ aus');
  PS.Settings.set('kern', 'ausfluege', true);
  // Ausflugs-Takt des Kerns: eben ist jemand aufgebrochen. Früher plante das Pack trotzdem, die Reise wurde
  // abgelehnt und die Figur winkte umsonst.
  S._kernAusflugT = PS.Sim.gameNow(S);
  assert.ok(!PS.Loc.excursionOk(S, [mama], ID) && !geht(mama), 'Takt: erst später wieder');
  delete S._kernAusflugT;
  assert.ok(!geht(kind), 'ein Kind geht nicht allein los');
  hin(g, 'papa', 200);
  assert.ok(!geht(mama), 'sonst bliebe das Kind allein zu Hause');
  assert.ok(geht(kind), 'zu Papa auf den Hügel darf es');
  jahreszeit(g, 'winter');
  for (const c of S.chars) hin(g, c.id, 200);
  assert.ok(g.rank(mama).some((p) => p.id === 'ausflug:schneeball'));
  // nachts heim: kern:heimweg nimmt das Kind mit; einen eigenen Heimweg (früher ausflug:heim, allein) gibt es
  // nicht mehr. Auch ohne Feld home, sonst ging Mama allein und das Kind blieb am Hügel.
  S.clock = 0.9;
  for (const c of S.chars) delete c.home;
  const plaene = g.rank(mama);
  assert.ok(plaene.every((p) => p.id === 'kern:heimweg' || p.id.indexOf('heim') < 0), 'kein eigener Heimweg des Packs');
  const heim = plaene.find((p) => p.id === 'kern:heimweg');
  assert.ok(heim && heim.plan.ids.indexOf('kind') >= 0, 'das Kind geht mit');
});

test('Spielstand: Unsinn wird gesäubert, hin und zurück bleibt alles gleich', () => {
  const g = spiel();
  const s = api(g).sanitize;
  const leer = s(undefined);
  gleich(s({ saison: 'monsun', besuche: 'viel', fische: -3, arten: 99, rodeln: Infinity, drachen: '4' }),
    Object.assign({}, leer, { arten: 15, drachen: 4 }));
  gleich(s(null), leer);
  gleich(s([1, 2]), leer);
  gleich(s({ saison: 'winter', fische: 7.9 }), Object.assign({}, leer, { saison: 'winter', fische: 7 }));
  const d = api(g).daten(g.S);
  d.fische = 3; d.arten = 5;
  g.roundtrip();
  stelle(g, 'ausflug:spielwiese', 240, { stufe: 2, farbe: 1 });
  g.roundtrip();
  const wieder = g.reload();
  assert.strictEqual(api(wieder).daten(wieder.S).fische, 3);
});

test('Ohne optionale Packs und mit Geld „aus“: alles gratis, nichts negativ, Picknick ohne Küche', () => {
  const g = spiel();
  const PS = g.PS;
  for (const p of ['wetter', 'kochen', 'album', 'charakter', 'gefuehle', 'geld']) assert.strictEqual(PS.Packs.api(p), null);
  assert.strictEqual(PS.Wallet.enabled(g.S), false);
  assert.strictEqual(PS.Wallet.price('ausflug:drachen_ding'), 3);
  assert.ok(PS.Wallet.canPay(g.S, 3));
  assert.strictEqual(PS.Wallet.value(g.S, 'ausflug:drachen'), 2);
  const pick = stelle(g, 'ausflug:picknick', 276);
  const kind = PS.Sim.findChar(g.S, 'kind');
  kind.item = 'kochen:kuchen';
  assert.strictEqual(PS.R.types['ausflug:picknick'].receive(g.S, pick, kind), false, 'ohne kochen: normal picknicken');
  kind.item = null;
  for (const name of Object.keys(PS.R.types).filter((n) => n.indexOf('ausflug:') === 0)) tippen(g, stelle(g, name, 120));
  assert.strictEqual(PS.Wallet.balance(g.S), 0);
  g.run(20).check();
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §9): Bilder aus art/ausflug.* und art/ort-ausflug.* über das drawImage-Protokoll
const SEITEN = {
  'ausflug:heimweg': [{}],
  'ausflug:hang': [{}, { ball: 1.4, ballArt: 0 }, { ball: 0.2, ballArt: 0 }, { ball: 0.8, ballArt: 1 }, { ball: 0.8, ballArt: 2 },
    { nutzer: 'x', zeit: 1 }, { nutzer: 'x', zeit: 3 }],
  'ausflug:spielwiese': [0, 1, 2, 3, 4].map((stufe) => ({ stufe })).concat([{ stufe: 4, wirbel: 0.5 }, { laub: 0 }, { laub: 3 },
    { laub: 2, wirbel: 0.3 }, { farbe: 2, falter: 2 }, { farbe: 3 }]),
  'ausflug:picknick': [0, 1, 2, 3].map((snack) => ({ snack })),
  'ausflug:drachenkiste': [0, 1, 2, 3].map((farbe) => ({ farbe })).concat([{ farbe: 2, flieg: 1.1 }]),
  'ausflug:drachen_ding': [0, 1, 2, 3].map((farbe) => ({ farbe })).concat([{ itemData: { farbe: 3 } }]),
  'ausflug:bank': [{}, { hoernchen: 0.1 }, { hoernchen: 0.6 }, { hoernchen: 1.2 }],
  'ausflug:laterne': [{ on: true }, { on: false }],
  'ausflug:steg': [{}, { sprung: 0.5, fisch: 2 }],
  'ausflug:teich': [{}, { welle: 0.6, sprung: 0.5, fisch: 1 }, { futter: 2 }, { rutsch: 1 }],
  'ausflug:seerosen': [{ frosch: 0 }, { frosch: 1 }, { sprung: 0.3 }],
};

test('HD: jeder Typ zeichnet sein Bild (Jahreszeiten, Tag und Nacht, Zustände), keine fehlenden Frames, ≤ 12 Aufrufe', () => {
  const g = spiel();
  const typen = Object.keys(g.PS.R.types).filter((n) => n.indexOf('ausflug:') === 0).sort();
  gleich(typen, Object.keys(SEITEN).sort(), 'jeder Typ hat Prüfzustände');
  const gesehen = new Set();
  for (const z of Object.keys(TAGE)) {
    jahreszeit(g, z);
    for (const type of typen) {
      assert.ok(g.PS.R.types[type].sprite, type + ': sprite fehlt');
      for (const state of SEITEN[type]) {
        for (const night of [false, true]) {
          const r = g.draw(type, { state, night });
          const was = z + ' ' + type + ' ' + JSON.stringify(state) + (night ? ' Nacht' : '');
          gleich(r.missing, [], was + ': fehlende Frames');
          assert.ok(r.drawImage >= 1 && r.sprites[0].indexOf(type) === 0, was + ': Bild des Typs zuerst (' + r.sprites.join(', ') + ')');
          assert.ok(r.fillRect + r.drawImage <= 12, was + ': ' + (r.fillRect + r.drawImage) + ' Aufrufe');
          for (const n of r.sprites) gesehen.add(n);
        }
      }
    }
  }
  // Teile an ihren Stellen: Schlitten fährt mit, Ball rollt, Drachen fliegt, Enten schwimmen, Frosch springt
  for (const n of ['ausflug:hang.winter.leer', 'ausflug:hang.schlitten', 'ausflug:hang.schneeball.3', 'ausflug:hang.schneeball.0',
    'ausflug:hang.ball.0', 'ausflug:hang.blaetter.0', 'ausflug:spielwiese.schneemann.huepfen.0', 'ausflug:spielwiese.wirbel.3',
    'ausflug:spielwiese.falter.rosa.0', 'ausflug:drachenkiste.gelb.leer.winter', 'ausflug:drache.gelb', 'ausflug:drachen_ding.lila',
    'ausflug:bank.winter.hoernchen.2', 'ausflug:laterne.aus.nacht.winter', 'ausflug:steg.winter', 'ausflug:fisch.2',
    'ausflug:teich.winter', 'ausflug:teich.welle.2', 'ausflug:ente', 'ausflug:ente.eis', 'ausflug:kueken', 'ausflug:seerosen.rechts',
    'ausflug:seerosen.winter', 'ausflug:frosch.sprung', 'ausflug:picknick.winter.0', 'ausflug:picknick.kuchen']) {
    assert.ok(gesehen.has(n), n + ' wird gezeichnet');
  }
  gleich(Object.keys(g.PS.Sprites.stats().missing), [], 'nichts fehlt');
  g.check();
});

test('HD: Ortsbild je Jahreszeit (1080×528), backdropDyn zeichnet dann nur noch das Glitzern', () => {
  const g = spiel();
  const PS = g.PS, L = PS.Loc.get(ID);
  const bilder = { fruehling: 'ort.ausflug.fruehling', sommer: 'ort.ausflug', herbst: 'ort.ausflug.herbst', winter: 'ort.ausflug.winter' };
  const view = { loc: ID, camX: 100 };
  for (const z of Object.keys(TAGE)) {
    jahreszeit(g, z);
    const name = L.backdropSprite(g.S, L);
    assert.strictEqual(name, bilder[z], z);
    gleich(PS.Sprites.size(name), { w: 2 * L.width, h: 2 * PS.MAX_H }, name + ': 2·Breite × 528');
    const r = g.draw('state', { view, log: true });
    assert.ok(r.log.some((l) => l.indexOf('I ' + name + ' ') === 0), z + ': Ortsbild im Protokoll');
    // backdropDyn allein: ohne Bild rund 100 Bänder, mit Bild höchstens das Schnee-Glitzern
    const cc = PS.Debug.countingContext();
    PS.Art.begin(cc, Object.assign({ L }, H.VIEW, view));
    for (const t of [0, 1.3, 2.6]) { g.S.time = t; L.backdropDyn(PS.Art, g.S, view); }
    assert.ok(cc.counts.fillRect <= (z === 'winter' ? 3 * 4 : 0), z + ': backdropDyn ' + cc.counts.fillRect + ' Rechtecke');
  }
});

test('HD: Posen-Teile, Hand-Dinge, Partikel, Symbole und Render-Hooks aus dem Blatt', () => {
  const g = spiel();
  const PS = g.PS, A = PS.Art;
  const zeichne = (fn) => {
    const cc = PS.Debug.countingContext({ sprites: true });
    A.begin(cc, Object.assign({ loc: ID, L: PS.Loc.get(ID) }, H.VIEW));
    fn();
    return cc;
  };
  const F = { handR: { x: 100, y: 160 }, handL: { x: 92, y: 160 }, x: 96, y: 188, headTop: 150, dir: 1 };
  // Angeln: Rute (auswerfen, Schnur), Schwimmer, Fisch je Phase; nur die Schnur ist Code
  const papa = PS.Sim.findChar(g.S, 'papa');
  const angel = PS.R.poses['ausflug:angeln'].overlay;
  const erwartet = { 1: ['pose.ausflug:angeln.over.0'], 2: ['pose.ausflug:angeln.over.1', 'ausflug:schwimmer'],
    3: ['pose.ausflug:angeln.over.1', 'ausflug:schwimmer'], 4: ['ausflug:fisch.3'], 5: ['ausflug:fisch.3'] };
  for (const p of [1, 2, 3, 4, 5]) {
    papa._ausflug = { m: 'angeln', p, t: 8, f: 3, k: 0 };
    const cc = zeichne(() => angel(g.S, papa, F));
    gleich(cc.sprites, erwartet[p], 'angeln Phase ' + p);
    assert.ok(cc.counts.fillRect <= 1, 'angeln Phase ' + p + ': ' + cc.counts.fillRect + ' Rechtecke');
  }
  // Drachen steigen lassen: Farbe aus dem Hand-Ding, Schnur auf Halbpixeln
  papa.item = 'ausflug:drachen'; papa.itemData = { farbe: 3 };
  gleich(zeichne(() => PS.R.poses['ausflug:drachen'].overlay(g.S, papa, F)).sprites, ['pose.ausflug:drachen.over.3']);
  // Hand-Dinge: sprite (für den Figuren-Kern) und draw nehmen das Bild
  assert.strictEqual(PS.R.items['ausflug:drachen'].sprite(papa), 'item.ausflug:drachen.lila');
  assert.strictEqual(PS.R.items['ausflug:drachen'].sprite({ itemData: null }), 'item.ausflug:drachen');
  assert.strictEqual(PS.R.items['ausflug:strauss'].sprite, 'item.ausflug:strauss');
  for (const it of ['ausflug:drachen', 'ausflug:strauss']) {
    for (const dir of [1, -1]) {
      const cc = zeichne(() => PS.R.items[it].draw(100, 150, dir));
      // gespiegelt nennt das Protokoll die Spiegelseite statt des Namens (Harness), gezählt wird es trotzdem
      if (dir > 0) gleich(cc.sprites, ['item.' + it], it);
      assert.ok(cc.counts.drawImage === 1 && cc.counts.fillRect === 0, it + ' dir ' + dir);
    }
  }
  // Partikel des Packs: je ein Bild, Blatt nach seed, Blüte nach Farbe
  const fall = [['ausflug:schnee', 0.5, null, 'p.ausflug:schnee'], ['ausflug:blatt', 0.9, null, 'p.ausflug:blatt.2'],
    ['ausflug:tropfen', 0.5, null, 'p.ausflug:tropfen'], ['ausflug:krume', 0.5, null, 'p.ausflug:krume'],
    ['ausflug:bluete', 0.5, PS.C.purple, 'p.ausflug:bluete.2'], ['ausflug:bluete', 0.5, null, 'p.ausflug:bluete.0']];
  for (const [kind, seed, color, frame] of fall) {
    const one = { particles: [{ kind, x: 100, y: 100, vx: 0, vy: 0, t: 0.1, life: 1, color, g: 0, floor: null, seed, loc: ID }] };
    const cc = zeichne(() => A.drawParticles(one, { loc: ID }));
    gleich(cc.sprites, [frame], kind);
    assert.strictEqual(cc.counts.fillRect, 0, kind);
  }
  // Symbole: icon.ausflug:<name>
  for (const ic of ['huegel', 'schneeball', 'schlitten', 'drachen', 'fisch']) {
    gleich(zeichne(() => A.icon('ausflug:' + ic, 10, 10)).sprites, ['icon.ausflug:' + ic]);
  }
  // Render-Hooks: Schmetterlinge (Frühling), fallendes Laub (Herbst), Glühwürmchen (Sommernacht)
  const hook = (id) => PS.R.render.find((h) => h.id === id).draw;
  const hv = (night) => Object.assign({ loc: ID, L: PS.Loc.get(ID), night, dl: night ? 0 : 1 }, H.VIEW);
  jahreszeit(g, 'fruehling'); g.S.clock = 0.3;
  assert.ok(zeichne(() => hook('ausflug:natur')(A, g.S, hv(false))).sprites.some((n) => n.indexOf('ausflug:spielwiese.falter.') === 0));
  jahreszeit(g, 'herbst');
  const cn = zeichne(() => hook('ausflug:natur')(A, g.S, hv(false)));
  assert.ok(cn.sprites.length > 0 && cn.sprites.every((n) => n.indexOf('p.ausflug:blatt.') === 0), 'fallendes Laub');
  jahreszeit(g, 'sommer'); g.S.clock = 0.9;
  const cl = zeichne(() => hook('ausflug:leuchten')(A, g.S, hv(true)));
  assert.ok(cl.sprites.length > 0 && cl.sprites.every((n) => n === 'p.ausflug:gluehwurm'), 'Glühwürmchen');
  gleich(Object.keys(PS.Sprites.stats().missing), [], 'nichts fehlt');
});

// HD-Fix glow (QA: Laternenschein als Kreuz aus zwei blassen Kästen)
test('HD: Laternenschein ist rund und weich (fünf Scheiben um das Glas, Glas aus dem an-Bild, keine Kästen)', () => {
  const g = spiel();
  const PS = g.PS, A = PS.Art, S = g.S, L = PS.Loc.get(ID);
  jahreszeit(g, 'herbst'); S.clock = 0.9;                           // Herbst: keine Glühwürmchen
  for (const o of S.objects) if (o.type === 'ausflug:laterne') o.state.on = false;
  const o = stelle(g, 'ausflug:laterne', 224, { on: true });
  const x = Math.round(o.x), y = L.floorY(o.level || 0) - 30;
  const cc = PS.Debug.countingContext({ log: true });
  const view = Object.assign({ loc: ID, L, night: true, dl: 0 }, H.VIEW);
  A.begin(cc, view);
  PS.R.render.find((h) => h.id === 'ausflug:leuchten').draw(A, S, view);
  const bilder = cc.log.filter((e) => e.startsWith('I ')).map((e) => {
    const p = e.split(' ');
    return { name: p[1], x: +p[2], y: +p[3], w: +p[4], h: +p[5], a: +p[6] };
  });
  const SCHEIBEN = ['aussen', 'weit', 'mitte', 'nah', 'kern'].map((k) => 'ausflug:schein.laterne.' + k);
  gleich(bilder.map((b) => b.name), SCHEIBEN.concat(['ausflug:laterne.an']), 'fünf Scheiben außen → Kern, dann das Glas');
  for (let i = 0; i < 5; i++) {
    const b = bilder[i];
    assert.ok(Math.abs(b.x + b.w / 2 - (x + 5)) < 0.01 && Math.abs(b.y + b.h / 2 - (y + 6.5)) < 0.01, b.name + ': Mitte am Glas');
    assert.ok(b.a > 0 && b.a < 0.2 && (i === 0 || b.a >= bilder[i - 1].a), b.name + ': halbdurchsichtig, zur Mitte heller');
    assert.ok(i === 0 || b.w < bilder[i - 1].w, b.name + ': kleiner als die Scheibe davor');
  }
  const glas = bilder[5];
  gleich([glas.x, glas.y, glas.w, glas.h, glas.a], [x + 2, y + 4, 6, 5, 1], 'Glas deckend aus dem an-Bild');
  assert.strictEqual(cc.counts.fillRect, 0, 'kein Kasten-Schein, keine flache Glasfläche');
  assert.strictEqual(cc._alpha, 1, 'globalAlpha zurück');
});

test('HD: Picknick im Schneidersitz – der Schoß deckt die Sitzbeine zu und liegt bei jeder Stufe auf der Decke', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  jahreszeit(g, 'sommer');
  const o = stelle(g, 'ausflug:picknick', 276);
  const papa = hin(g, 'papa', 280);
  const pose = PS.R.poses['ausflug:picknick'];
  const STIL = { dress: 'rock', swim: 'haut', rain: 'stiefel', shirt: 'hose', winter: 'hose' };
  const outfits = PS.Sim.outfits();
  for (const stage of ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior']) {
    papa.stage = stage;
    PS.Sim._internal.finishUse(S, papa, true);
    PS.Sim._internal.beginUse(S, papa, o.id, 0, false);
    assert.strictEqual(PS.Sim.poseName(papa), 'ausflug:picknick', stage);
    // Rumpf 4 px über dem Sitz: F.legTop = anchor.y − lh + 2 (sitting) = c.y − 4, der Schoß (4 px) endet auf c.y
    const m = PS.Sim.metricsOf(papa), a = pose.anchor(S, papa, o);
    assert.strictEqual(a.y - m.lh + 2, papa.y - 4, stage + ': Rumpfunterkante');
    for (const [stil, art] of Object.entries(STIL)) {
      const k = outfits.findIndex((f) => f.style === stil);
      if (k < 0) continue;
      papa.look.outfit = k;
      const cc = PS.Debug.countingContext({ sprites: true });
      PS.Art.begin(cc, Object.assign({ loc: ID, L: PS.Loc.get(ID) }, H.VIEW));
      PS.Art.drawChar(S, papa);
      const n = cc.sprites, b = 'b' + m.bw + 'x' + m.bh;
      const schoss = n.indexOf('fig.beine.' + b + '.ausflug:sitz.' + art);
      assert.ok(schoss >= 0, stage + '/' + stil + ': Schoß fehlt (' + n.join(', ') + ')');
      // Kern (hdfix/kern): am Boden sitzend kurze Sitzbeine fig.bein.sitz.4 (Knie, Schuh), sonst fig.bein.4
      assert.ok(n.slice(0, schoss).some((x) => x.indexOf('fig.bein.sitz.4.') === 0 || x.indexOf('fig.bein.4.') === 0), stage + '/' + stil + ': nach den Sitzbeinen');
      assert.ok(n.slice(schoss).some((x) => x.indexOf('fig.rumpf.') === 0), stage + '/' + stil + ': vor dem Rumpf');
    }
  }
  // Andere Posen (Bank: Beine hängen herab) bekommen keinen Schoß
  PS.Sim._internal.finishUse(S, papa, true);
  papa.stage = 'erwachsen';
  const bank = stelle(g, 'ausflug:bank', 330);
  PS.Sim._internal.beginUse(S, papa, bank.id, 0, false);
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, Object.assign({ loc: ID, L: PS.Loc.get(ID) }, H.VIEW));
  PS.Art.drawChar(S, papa);
  assert.ok(!cc.sprites.some((x) => x.indexOf('ausflug:sitz') >= 0), 'Bank: ' + cc.sprites.join(', '));
  gleich(Object.keys(PS.Sprites.stats().missing), [], 'nichts fehlt');
});

test('HD-Rückfall: ohne Bilddaten zeichnen alle Typen wie bisher mit Rechtecken', () => {
  const g = spiel({ art: false });
  for (const type of Object.keys(SEITEN)) {
    const r = g.draw(type);
    assert.ok(r.fillRect > 0 && r.drawImage === 0, type);
  }
});
