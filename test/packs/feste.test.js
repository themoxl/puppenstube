// Tests für das Pack „Festkalender“ (feste). Schlank: Registrierung und Zeichnen, Antippen, Eiersuche,
// Festtage über dayStart (auch verschoben wegen Geburtstag), Deko-Plätze, Benutzen über Cmd.use, Autonomie,
// sanitize, Spielstand, ohne optionale Packs / Geld aus.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'feste';
const T = {
  baum: 'feste:lichterbaum', kette: 'feste:lichterkette', geschenk: 'feste:geschenk', dose: 'feste:keksdose',
  kugeln: 'feste:kugelkiste', ei: 'feste:ei', korb: 'feste:koerbchen', mal: 'feste:eiermalen', drachen: 'feste:drachen',
  laterne: 'feste:laterne', lampions: 'feste:lampions', sack: 'feste:huepfsack', buehne: 'feste:medaillenbuehne',
  kiste: 'feste:festkiste',
};

const spiel = (seed) => H.game({ packs: [ID], seed: seed || 1 });
const api = (g) => g.PS.Packs.api(ID);
const same = (a, b, msg) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b, msg);

function add(g, type, level, x, st) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });
  Object.assign(o.state, st || {});
  return o;
}
const tippe = (g, o) => g.PS.Sim.Cmd.tapObj(g.S, o);
function tagBeginnt(g, day) {
  g.S.day = day;
  g.PS.emit('dayStart', { S: g.S, day, weekday: day % 7, workday: day % 7 < 5 });
}
// optionale Packs party und wetter als Attrappe (nur die Funktionen, die feste ruft)
function fremdePacks(g, apis) {
  const orig = g.PS.Packs.api;
  g.PS.Packs.api = (id) => apis[id] || orig(id);
}
// Deko steht ganz in einem Zimmer bzw. im Garten, nie vor einer Tür, nie im Garagenstreifen (x ≥ 504)
function dekoOk(g) {
  const L = g.PS.Loc.get('zuhause');
  const mine = g.S.objects.filter((o) => o.type.indexOf(ID + ':') === 0);
  assert.ok(mine.length > 0);
  for (const o of mine) {
    const w = g.PS.R.types[o.type].w;
    assert.strictEqual(L.placeX(o.level, o.x, w), o.x, o.id + ' steht in einer Wand');
    assert.ok(!L.hotspots.some((h) => h.level === o.level && o.x < h.x1 && o.x + w > h.x0), o.id + ' vor einer Tür');
    assert.ok(o.x + w <= 504, o.id + ' im Garagenstreifen');
  }
}

// -------------------------------------------------------------------------------------------------
test('Pack aktiviert: Typen, Hand-Dinge, Posen, Aktionen, Klänge, Symbole; Zeichnen ohne Zufall und NaN', () => {
  const g = spiel();
  const P = g.PS.Packs;
  assert.ok(P.has(ID), JSON.stringify(P.list().filter((p) => p.id === ID)));
  same(P.errors().map((e) => e.id + ': ' + e.msg), []);
  for (const t of Object.values(T)) {
    assert.strictEqual(typeof g.PS.R.types[t].draw, 'function', t + ': draw bleibt bis H3 (Rückfall)');
    assert.strictEqual(typeof g.PS.R.types[t].tap, 'function', t + ': tap');
    for (const night of [false, true]) {
      const r = g.draw(t, { night });
      assert.strictEqual(r.nan, 0, t);
      assert.strictEqual(r.rngCalls, 0, t);
      // HD: ein Bild statt Rechtecken (plan/04 §9.2: ≤ 12 Zeichenaufrufe mit sprite)
      assert.strictEqual(r.fillRect, 0, t + ': ' + r.fillRect + ' Rechtecke');
      assert.ok(r.drawImage >= 1 && r.drawImage <= 12, t + ': ' + r.drawImage + ' Bilder');
      same(r.missing, [], t + ': fehlende Frames');
    }
  }
  for (const it of ['ei', 'koerbchen', 'laterne', 'geschenk', 'kugel', 'medaille']) assert.ok(g.PS.R.items[ID + ':' + it], it);
  for (const s of ['fest_jingle', 'fest_egg_found', 'fest_lantern_song', 'gift_open', 'lights_tinkle', 'kite_whoosh',
    'sack_boing', 'medal_ding', 'paint_dab']) assert.ok(g.PS.audio.has(ID + ':' + s), s);
  for (const a of ['eiersuche', 'schmuecken', 'plaetzchen', 'laternenumzug', 'auspacken']) assert.ok(g.PS.R.actions[ID + ':' + a], a);
  for (const t of Object.values(T)) { const u = g.PS.R.types[t].use; if (u) assert.ok(g.PS.R.poses[u.pose], t + ': Pose ' + u.pose); }
  for (const i of ['baum', 'ei', 'drachen', 'lampion', 'medaille']) assert.strictEqual(g.PS.R.icons[ID + ':' + i].rows.length, 7);
  // ganze Szene mit allen Dingen bei Nacht: kein Zufall, kein NaN
  let x = 20;
  for (const t of Object.values(T)) { add(g, t, 0, x, { on: true }); x += 30; }
  g.S.clock = 0.85;
  const r = g.draw('state');
  assert.strictEqual(r.nan, 0);
  assert.strictEqual(r.rngCalls, 0);
});

test('Antippen: jedes Ding reagiert sofort (Farbwechsel, Durchwechseln, Fliegen, Nachfüllen …)', () => {
  const g = spiel();
  const baum = add(g, T.baum, 0, 140), kiste = add(g, T.kiste, 1, 160), dose = add(g, T.dose, 0, 100, { kekse: 0 });
  const drachen = add(g, T.drachen, 0, 420), lamp = add(g, T.lampions, 0, 380), lat = add(g, T.laterne, 0, 30);
  const sack = add(g, T.sack, 0, 10), mal = add(g, T.mal, 1, 254), kette = add(g, T.kette, 0, 200, { on: false });
  tippe(g, baum); assert.strictEqual(baum.state.farbe, 1);
  tippe(g, kiste); tippe(g, kiste); assert.strictEqual(kiste.state.zeig, 2); assert.ok(kiste.state.open > 0);
  tippe(g, dose); assert.strictEqual(dose.state.kekse, 6, 'leere Dose füllt sich: es gibt immer neues');
  tippe(g, drachen); assert.ok(drachen.state.flugBis > g.S.time);
  tippe(g, lamp); assert.strictEqual(lamp.state.on, true);
  tippe(g, lat); assert.strictEqual(lat.state.on, false);
  tippe(g, sack); assert.ok(sack.state.hopBis > g.S.time);
  tippe(g, mal); assert.strictEqual(mal.state.farbe, 1);
  tippe(g, kette); assert.strictEqual(kette.state.on, true);
  // Elternschalter: ein ausgeschaltetes Fest überspringt die Festkiste
  g.PS.Settings.set(ID, 'drachenfest', false);
  tippe(g, kiste);
  assert.strictEqual(kiste.state.zeig, 3);
  assert.ok(g.S.particles.length > 0);
  g.check();
});

test('Eiersuche: verstecktes Ei antippen → gefunden, ins Körbchen, Eierleiste zählt, Münze nur mit Geld', () => {
  const g = spiel();
  const gefunden = [];
  g.PS.on('feste:eiGefunden', (e) => gefunden.push(e.o.id));
  assert.ok(api(g).feiern(g.S, 'eierfest'));
  const d = g.S.ext.feste;
  d.eier.gesamt = 2; d.eier.gefunden = 0;            // feste Zahl, unabhängig davon, ob addObject schon Eier legt
  const a = add(g, T.ei, 0, 420, { versteckt: 1, fest: 1, farbe: 3, muenze: 1 });
  const b = add(g, T.ei, 1, 60, { versteckt: 1, fest: 1, farbe: 1 });
  const vorher = d.korb.length;
  tippe(g, a);
  assert.strictEqual(a.state.versteckt, 0);
  assert.strictEqual(d.eier.gefunden, 1);
  assert.strictEqual(d.korb.length, vorher + 1);
  assert.strictEqual(d.korb[d.korb.length - 1], 3);
  let alle = 0;
  g.PS.on('feste:alleEier', () => { alle++; });
  tippe(g, b);
  assert.strictEqual(d.eier.gefunden, 2);
  assert.strictEqual(alle, 1);
  same(gefunden, [a.id, b.id]);
  // ein offenes Ei: Antippen wechselt nur das Muster
  const c = add(g, T.ei, 0, 300, { versteckt: 0, muster: 0 });
  tippe(g, c);
  assert.strictEqual(c.state.muster, 1);
  assert.strictEqual(g.PS.Wallet.balance(g.S), 0, 'ohne geld bleibt alles neutral');
  g.check();
});

test('Festtage: am 4. Tag jeder Jahreszeit beginnt ihr Fest von selbst; Schalter und Ende', () => {
  const g = spiel();
  const feste = [];
  g.PS.on('feste:fest', (e) => feste.push(e.fest));
  tagBeginnt(g, 1);
  assert.strictEqual(api(g).aktiv(g.S), null);
  tagBeginnt(g, 3);
  assert.strictEqual(api(g).aktiv(g.S), 'eierfest');
  assert.ok(api(g).eierVersteckt(g.S) >= 5, 'Eier sind versteckt');
  dekoOk(g);
  tagBeginnt(g, 11);
  assert.strictEqual(api(g).aktiv(g.S), 'sommerfest');
  dekoOk(g);
  same(feste, ['eierfest', 'sommerfest']);
  assert.strictEqual(api(g).festAm(g.S, 19), 'drachenfest');
  assert.strictEqual(api(g).festAm(g.S, 27), 'lichterfest');
  assert.ok(api(g).beenden(g.S));
  assert.strictEqual(api(g).aktiv(g.S), null);
  // Elternschalter: Lichterfest aus, Feste nicht mehr von selbst
  g.PS.Settings.set(ID, 'lichterfest', false);
  assert.strictEqual(api(g).festAm(g.S, 27), null);
  g.PS.Settings.set(ID, 'automatisch', false);
  tagBeginnt(g, 19);
  assert.strictEqual(api(g).aktiv(g.S), null);
  // Elternmenü: Fest der Jahreszeit jetzt feiern
  const menu = g.PS.Packs.def(ID).ui.parentMenu.find((m) => m.id === 'feste:jetzt');
  assert.strictEqual(typeof menu.run(g.S), 'string');
  assert.strictEqual(api(g).aktiv(g.S), api(g).festFuer(g.PS.Cal.season(g.S)));   // Tag 19: Herbst
  g.check();
  // Geburtstagsfeier (party) geht vor: das Fest kommt einen Tag später, die Kalendermarke (wetter) zieht mit
  const h = spiel();
  let party = true;
  const marken = {};
  fremdePacks(h, {
    party: { istFest: () => party },
    wetter: { markiere(S, t, b) { if (b == null) delete marken[t]; else marken[t] = b; }, bildchen: (S, t) => marken[t] || null },
  });
  tagBeginnt(h, 2);
  same(marken, { 3: 'feste:ei' });
  tagBeginnt(h, 3);
  assert.strictEqual(api(h).aktiv(h.S), null);
  same(marken, { 4: 'feste:ei' });
  party = false;
  tagBeginnt(h, 4);
  assert.strictEqual(api(h).aktiv(h.S), 'eierfest');
});

test('Lichterfest: am Morgen danach liegen Geschenke unter dem Baum; Auspacken öffnet', () => {
  const g = spiel();
  add(g, T.baum, 0, 140);
  let n = 0;
  g.PS.on('feste:geschenke', (e) => { n = e.n; });
  tagBeginnt(g, 27);
  assert.strictEqual(api(g).aktiv(g.S), 'lichterfest');
  tagBeginnt(g, 28);
  assert.ok(n >= 1);
  const gs = g.S.objects.filter((o) => o.type === T.geschenk);
  assert.strictEqual(gs.length, n);
  tippe(g, gs[0]);
  assert.strictEqual(gs[0].state.offen, 1);
  g.run(10).check();
});

test('Benutzen über Cmd.use: Figur geht hin und nimmt die Fest-Pose ein; Medaille für alle', () => {
  const g = spiel();
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  const buehne = add(g, T.buehne, 1, 140);
  assert.ok(g.PS.Sim.Cmd.use(g.S, kind, buehne));
  let pose = null;
  for (let i = 0; i < 200 && !pose; i++) { g.run(0.1); if (kind.mode === 'use' && kind.use) pose = kind.use.pose; }
  assert.strictEqual(pose, 'feste:jubeln');
  g.run(10);
  assert.ok(kind.ext.feste && kind.ext.feste.medaille != null, 'Medaille um den Hals');
  assert.ok(g.S.ext.feste.medaillen >= 1);
  for (const t of [T.lampions, T.drachen, T.mal, T.sack, T.kiste]) {
    const o = add(g, t, 0, 400);
    assert.ok(g.PS.Sim.Cmd.use(g.S, g.PS.Sim.findChar(g.S, 'papa'), o), t);
    g.run(15);
  }
  g.check();
});

test('Autonomie: Kinder suchen versteckte Eier, Erwachsene backen Plätzchen zum Lichterfest', () => {
  const g = spiel();
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  for (const n in kind.needs) kind.needs[n] = 90;
  add(g, T.ei, kind.level, kind.x + 30, { versteckt: 1 });
  assert.ok(g.rank(kind).some((p) => p.id === 'feste:eiersuche'));
  api(g).feiern(g.S, 'lichterfest');
  for (const o of g.S.objects) if (o.type === T.dose) o.state.kekse = 0;   // leere Dose: es wird gebacken
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  for (const n in mama.needs) mama.needs[n] = 90;
  g.S.clock = 0.3;
  assert.ok(g.rank(mama).some((p) => p.id === 'feste:plaetzchen'));
  assert.ok(!g.rank(kind).some((p) => p.id === 'feste:plaetzchen'), 'Kind-Figuren nie am Herd');
});

test('Unsinnsdaten werden gesäubert', () => {
  const g = spiel();
  const san = g.PS.Packs.def(ID).save.sanitize;
  const leer = { aktiv: null, spaeter: null, seit: 0, bis: 0, tag: -1, geschenke: 0, eier: { gesamt: 0, gefunden: 0 }, korb: [], gefeiert: {}, bemalt: 0, medaillen: 0 };
  same(san(undefined), leer);
  same(san(null), leer);
  same(san('quatsch'), leer);
  const d = san({ aktiv: 'eierfest', bis: NaN, eier: { gesamt: 50, gefunden: 99 }, korb: [1, 'x', 99, -1, 2], gefeiert: { eierfest: 'a', lichterfest: 4 }, bemalt: -5 });
  same(d.eier, { gesamt: 12, gefunden: 12 });
  same(d.korb, [1, 2]);
  same(d.gefeiert, { lichterfest: 4 });
  assert.strictEqual(d.bemalt, 0);
  assert.strictEqual(d.bis, 0);
});

test('Spielstand: hin und zurück, ohne Pack, wieder mit Pack', () => {
  const g = spiel();
  api(g).feiern(g.S, 'sommerfest');
  g.S.ext.feste.korb = [1, 2, 3];
  const baum = add(g, T.baum, 0, 140, { farbe: 2, schmuck: 3 });
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload();
  same(wieder.S.ext.feste.korb, [1, 2, 3]);
  assert.strictEqual(wieder.S.ext.feste.aktiv, 'sommerfest');
  const b2 = wieder.PS.Sim.findObj(wieder.S, baum.id);
  assert.strictEqual(b2.state.schmuck, 3);
  assert.strictEqual(b2.state.farbe, 2);
});

test('Ohne optionale Packs und mit Geld aus: alles neutral, kein Fehler, nichts negativ', () => {
  const g = spiel(3);
  assert.strictEqual(g.PS.Wallet.enabled(g.S), false);
  for (const id of ['wetter', 'album', 'kochen', 'besuch']) assert.strictEqual(g.PS.Packs.api(id), null);
  for (const f of api(g).FESTE) {
    assert.ok(api(g).feiern(g.S, f), f);
    const ei = add(g, T.ei, 0, 410, { versteckt: 1, muenze: 1 });
    tippe(g, ei);
    const gs = add(g, T.geschenk, 0, 300);
    tippe(g, gs);
    g.run(20);
  }
  assert.strictEqual(g.PS.Wallet.balance(g.S), 0);
  same(g.PS.Packs.errors(), []);
  g.run(120).check();
});

// -------------------------------------------------------------------------------------------------
// HD-Bilder (plan/04 H2 Teil 2): jeder Typ zeichnet über sprite, Bewegtes über overlay, ohne fehlende Frames;
// Hand-Dinge, Posen-Overlays, Medaille, Partikel, Symbole, Sticker und Leuchten nehmen ihre Bilder.
const ZUSTAENDE = {
  baum: [{ on: false }, { on: true, farbe: 0 }, { on: true, farbe: 3, schmuck: 8 }, { on: true, farbe: 2, schmuck: 3 }],
  kette: [{ on: false }, { on: true, farbe: 1 }, { on: true, farbe: 3 }],
  geschenk: [{ offen: 0, farbe: 0 }, { offen: 1, farbe: 3 }, { offen: 4, farbe: 2 }],
  dose: [{ open: 0 }, { open: 1, kekse: 0 }, { open: 2, kekse: 9 }],
  kugeln: [{}],
  ei: [{ farbe: 5, muster: 3 }, { versteckt: 1, farbe: 2, muster: 1 }, { farbe: -1, muster: 7 }],
  korb: [{}],
  mal: [{ farbe: 0, muster: 0 }, { farbe: 5, muster: 3 }],
  drachen: [{ farbe: 1 }, { farbe: 0, flugBis: 99 }, { farbe: 1, flugBis: 99 }],
  laterne: [{ on: false, farbe: 5 }, { on: true, farbe: 2 }],
  lampions: [{ on: false }, { on: true }],
  sack: [{}, { hopBis: 99 }],
  buehne: [{}, { wiggle: 1 }],
  kiste: [{ zeig: 0 }, { zeig: 3, open: 1 }, { zeig: 2, open: 2 }, { zeig: 1, open: 0.5 }],
};
function zeichne(g, fn) {
  const PS = g.PS, m0 = H.missingNow(PS);
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, Object.assign({ loc: 'zuhause' }, H.VIEW));
  fn(cc);
  return { fillRect: cc.counts.fillRect, drawImage: cc.counts.drawImage || 0, nan: cc.counts.nan, sprites: cc.sprites.slice(),
    missing: H.missingSince(PS, m0) };
}
const probe = (g, type, st, x) => ({ id: 'probe_' + type, type, loc: 'zuhause', level: 0, x: x == null ? 100 : x, ext: {},
  state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0 }, g.PS.R.types[type].state || {}, st) });

test('HD: jeder Typ zeichnet über sein Bild (sprite + overlay), alle Zustände, ohne fehlende Frames', () => {
  const g = spiel();
  const { PS } = g;
  assert.ok(PS.Sprites && PS.Sprites.has(T.kugeln), 'Blatt art/feste.json geladen');
  // Eierfest mit Eierleiste und vollem Körbchen
  api(g).korb(g.S);
  Object.assign(g.S.ext.feste, { aktiv: 'eierfest', eier: { gesamt: 10, gefunden: 4 }, korb: [0, 1, 2, 3, 4, 5] });
  // eine Stelle im Garten (draußen) für das Grasbüschel am versteckten Ei
  const L = PS.Loc.get('zuhause');
  let aussen = null;
  for (let x = 0; x < L.width && aussen == null; x += 4) {
    const r = L.objRect(probe(g, T.ei, {}, x));
    if (L.isOutdoor(r.x + 4, r.y + 5)) aussen = x;
  }
  assert.ok(aussen != null, 'Garten gefunden');
  const male = (o, night) => zeichne(g, () => PS.Art.drawObject(g.S, o, !!night));
  let n = 0;
  for (const [k, type] of Object.entries(T)) {
    const tp = PS.R.types[type];
    assert.ok(tp.sprite, type + ': sprite');
    const xs = k === 'ei' ? [100, aussen] : [100];
    for (const st of ZUSTAENDE[k]) {
      for (const x of xs) {
        for (const night of [false, true]) {
          for (const time of [0, 0.37, 1.1, 2.9]) {
            g.S.time = time;
            const o = probe(g, type, st, x);
            const name = typeof tp.sprite === 'function' ? tp.sprite(o, g.S, night) : tp.sprite;
            assert.ok(PS.Sprites.has(name), type + ' ' + JSON.stringify(st) + ': Frame ' + name + ' fehlt');
            const r = male(o, night);
            const what = type + ' ' + JSON.stringify(st) + ' x' + x + ' t' + time;
            same(r.missing, [], what + ': fehlende Frames');
            assert.strictEqual(r.nan, 0, what);
            assert.strictEqual(r.sprites[0], name, what + ': erst das Bild des Typs');
            // Rechtecke nur für die Drachenschnur (Code), sonst nur Bilder
            const schnur = k === 'drachen' && st.flugBis;
            assert.strictEqual(r.fillRect, schnur ? 11 : 0, what + ': ' + r.fillRect + ' Rechtecke');
            assert.ok(r.drawImage <= (k === 'korb' ? 15 : 3), what + ': ' + r.drawImage + ' Bilder');
            n++;
          }
        }
      }
    }
  }
  // Stichproben: Zustände landen im richtigen Bild
  g.S.time = 0;
  const bild = (type, st, x) => male(probe(g, type, st, x)).sprites;
  same(bild(T.baum, { on: true, farbe: 2, schmuck: 3 }), ['feste:lichterbaum.an2.0', 'feste:lichterbaum.schmuck3']);
  same(bild(T.korb, {}).length, 1 + 4 + 10, 'Körbchen, 4 Eier oben, 10 Eier in der Leiste');
  assert.ok(bild(T.korb, {}).includes('feste:koerbchen.leiste.blass'), 'noch nicht gefundene Eier blass');
  same(bild(T.ei, { versteckt: 1, farbe: 1, muster: 2 }, aussen).slice(0, 2), ['feste:ei.v1.muster2', 'feste:ei.gras']);
  same(bild(T.geschenk, { offen: 1, farbe: 3 }), ['feste:geschenk.v3.offen.0']);
  same(bild(T.dose, { open: 1, kekse: 2 }), ['feste:keksdose.offen2']);
  same(bild(T.kiste, { zeig: 2, open: 1 }), ['feste:festkiste.v2.offen']);
  same(bild(T.drachen, { farbe: 1, flugBis: 99 }), ['feste:drachen.fliegt', 'feste:drachen.v1.flug.0']);
  same(bild(T.sack, { hopBis: 99 }), ['feste:huepfsack.benutzt', 'feste:huepfsack']);
  same(bild(T.mal, { farbe: 4, muster: 1 }), ['feste:eiermalen.v4.streifen']);
  g.S.time = 0.6;
  same(bild(T.baum, { on: true, farbe: 1 }), ['feste:lichterbaum.an1.1'], 'Blinkphase nach S.time');
  same(bild(T.buehne, { wiggle: 1 }), ['feste:medaillenbuehne.wackeln.3']);
  assert.ok(n > 300, n + ' Zeichnungen');
});

test('HD: Hand-Dinge, Posen-Overlays, Medaille, Partikel, Symbole, Sticker und Leuchten nehmen ihre Bilder', () => {
  const g = spiel();
  const { PS, S } = g;
  const nurBild = (r, name, what) => {
    same(r.sprites, [name], what);
    assert.strictEqual(r.fillRect, 0, what + ': Rechtecke');
    same(r.missing, [], what);
  };
  // Hand-Dinge: sprite = item.<name> (für hd/figuren), draw nimmt das Bild bis dahin selbst
  for (const it of ['ei', 'koerbchen', 'laterne', 'geschenk', 'kugel', 'medaille']) {
    const def = PS.R.items[ID + ':' + it];
    assert.strictEqual(def.sprite, 'item.' + ID + ':' + it);
    assert.ok(PS.Sprites.has(def.sprite), def.sprite);
    nurBild(zeichne(g, () => def.draw(50, 60, 1)), def.sprite, it);
    const li = zeichne(g, () => def.draw(50, 60, -1));  // nach links gespiegelt (unter Node: Name der gespiegelten Seite)
    assert.ok(li.drawImage === 1 && li.fillRect === 0 && !li.missing.length, it + ' gespiegelt: ' + JSON.stringify(li));
  }
  // Posen-Overlays an F (Hand, Beine)
  const F = { handR: { x: 50, y: 60 }, handL: { x: 44, y: 60 }, bx: 42, bw: 8, bh: 8, lh: 6, legTop: 64, bodyTop: 56, t: 3.2 };
  const pose = (n) => PS.R.poses[ID + ':' + n];
  nurBild(zeichne(g, () => pose('malen').overlay(S, { item: null }, F)), 'pose.feste:malen.over.3', 'malen');
  nurBild(zeichne(g, () => pose('laterne').overlay(S, { item: null }, F)), 'pose.feste:laterne.over', 'laterne');
  same(zeichne(g, () => pose('laterne').overlay(S, { item: ID + ':laterne' }, F)).drawImage, 0, 'mit Laterne in der Hand zeichnet der Kern');
  nurBild(zeichne(g, () => pose('naschen').overlay(S, { item: null }, F)), 'pose.feste:naschen.over', 'naschen');
  for (const [bw, lh] of [[6, 3], [7, 4], [8, 5], [8, 6]]) {
    nurBild(zeichne(g, () => pose('sackhuepfen').overlay(S, { item: null }, Object.assign({}, F, { bw, lh }))),
      'pose.feste:sackhuepfen.over.b' + bw + 'l' + lh, 'Sack ' + bw + '/' + lh);
  }
  const fremd = zeichne(g, () => pose('sackhuepfen').overlay(S, { item: null }, Object.assign({}, F, { bw: 9, lh: 7 })));
  assert.ok(fremd.fillRect > 0 && fremd.drawImage === 0, 'unbekannte Rumpfklasse: Code wie bisher');
  // Medaille (charLayer) je Rumpfklasse
  const med = PS.R.charLayers.find((l) => l.id === ID + ':medaille');
  for (const [bw, bh] of [[6, 3], [6, 4], [7, 5], [8, 7], [8, 8]]) {
    nurBild(zeichne(g, () => med.draw(S, {}, Object.assign({}, F, { bw, bh }))), 'fig.koerper.b' + bw + 'x' + bh + '.feste:medaille', 'Medaille b' + bw + 'x' + bh);
  }
  // Partikel
  const part = (k, p) => zeichne(g, () => PS.R.particles[ID + ':' + k](PS.Art, p, 30, 40));
  nurBild(part('konfetti', { seed: 0.5 }), 'p.feste:konfetti.3', 'Konfetti');
  nurBild(part('eihuepf', { seed: 0.99 }), 'p.feste:eihuepf.5', 'Ei');
  nurBild(part('kruemel', { seed: 0.7 }), 'p.feste:kruemel.0', 'Krümel');
  nurBild(part('kruemel', { seed: 0.2 }), 'p.feste:kruemel.1', 'Krümel dunkel');
  same(part('konfetti', { seed: 0.5, color: '#123456' }).fillRect, 1, 'eigene Farbe ohne Bild: Code');
  // Symbole über icon.<name>; Album-Sticker bunt und grau
  for (const i of ['baum', 'ei', 'drachen', 'lampion', 'medaille']) nurBild(zeichne(g, () => PS.Art.icon(ID + ':' + i, 10, 10)), 'icon.feste:' + i, 'Symbol ' + i);
  const sticker = [];
  const orig = PS.Packs.api;
  PS.Packs.api = (id) => (id === 'album' ? { registriere: (d) => sticker.push(d) } : orig(id));
  try { PS.Packs.def(ID).on.activated(); } finally { PS.Packs.api = orig; }
  same(sticker.length, 6);
  nurBild(zeichne(g, () => sticker[0].draw(0, 0, false)), 'icon.feste:ei', 'Sticker');
  nurBild(zeichne(g, () => sticker[3].draw(0, 0, true)), 'icon.feste:baum.grau', 'Sticker grau');
  // Leuchten nachts: glowSprite im Kern-Glanz, der Code-Schein des Packs ohne die alten Lämpchen
  const view = { loc: 'zuhause', L: PS.Loc.get('zuhause'), camX: 0, viewW: 554, night: true };
  const hook = PS.R.render.find((h) => h.id === ID + ':glanz');
  for (const t of [T.baum, T.kette, T.laterne, T.lampions]) {
    const o = add(g, t, 0, 140, { on: true });
    const tp = PS.R.types[t];
    const name = tp.glowSprite(o, S);
    assert.ok(PS.Sprites.has(name), t + ': ' + name);
    nurBild(zeichne(g, () => PS.Render.glow(S, view)), name, t + ' Glanz');
    // HD-Fix glow: der weiche Schein ist rund, fünf Scheiben außen → Kern statt zweier blasser Kästen
    const sch = zeichne(g, () => hook.draw(PS.Art, S, view));
    same(sch.sprites, ['aussen', 'weit', 'mitte', 'nah', 'kern'].map((k) => ID + ':schein.' + t.slice(ID.length + 1) + '.' + k), t + ': runder Schein');
    same([sch.fillRect, sch.missing], [0, []], t + ': keine Kästen');
    o.state.on = false;
    assert.strictEqual(tp.glowSprite(o, S), null, t + ' aus');
    S.objects.splice(S.objects.indexOf(o), 1);
  }
});

// HD-Fix glow (QA: Lichterkette und Lichterbaum mit blassem Kasten über Kalender und Wand)
test('HD: weicher Schein sitzt mittig auf den Lichtern und wird zur Mitte kleiner und heller', () => {
  const g = spiel();
  const { PS, S } = g;
  S.clock = 0.85;
  const view = { loc: 'zuhause', L: PS.Loc.get('zuhause'), camX: 0, viewW: 554, night: true };
  const hook = PS.R.render.find((h) => h.id === ID + ':glanz');
  const mitte = { [T.baum]: [10, 20], [T.kette]: [20, 4], [T.laterne]: [4, 5], [T.lampions]: [20, 9] };
  for (const t of Object.keys(mitte)) {
    const o = add(g, t, 0, 140, { on: true });
    const y = view.L.objRect(o).y;
    const cc = PS.Debug.countingContext({ log: true });
    PS.Art.begin(cc, Object.assign({}, H.VIEW, view));
    hook.draw(PS.Art, S, view);
    const b = cc.log.filter((e) => e.startsWith('I ')).map((e) => {
      const p = e.split(' ');
      return { name: p[1], cx: +p[2] + p[4] / 2, cy: +p[3] + p[5] / 2, w: +p[4], h: +p[5], a: +p[6] };
    });
    same(b.length, 5, t);
    for (let i = 0; i < 5; i++) {
      assert.ok(Math.abs(b[i].cx - (o.x + mitte[t][0])) < 0.01 && Math.abs(b[i].cy - (y + mitte[t][1])) < 0.01, b[i].name + ': Mitte');
      assert.ok(b[i].a > 0 && b[i].a < 0.2 && (i === 0 || (b[i].a >= b[i - 1].a && b[i].w < b[i - 1].w)), b[i].name + ': zur Mitte kleiner, heller');
    }
    assert.ok(b[0].w > PS.R.types[t].w, t + ': Schein breiter als das Ding');
    same([cc.counts.fillRect, cc._alpha], [0, 1], t + ': keine Kästen, globalAlpha zurück');
    S.objects.splice(S.objects.indexOf(o), 1);
  }
});

// hd-8: Kugel und Medaille (ohne Wirkung) bleiben nicht ewig in der Hand
test('hd-8: Kugel kommt an den Baum oder zurück in die Kugelkiste, Medaille wird umgehängt; Figur mit Kugel auf die Kiste', () => {
  const g = spiel(3);
  const { PS, S } = g;
  const kind = PS.Sim.findChar(S, 'kind'), mama = PS.Sim.findChar(S, 'mama'), papa = PS.Sim.findChar(S, 'papa');
  const kiste = add(g, T.kugeln, kind.level, 300);
  // Kugel ohne Baum: nach einer Weile zurück in die Kugelkiste
  assert.ok(PS.Sim.give(S, kind, 'feste:kugel'));
  assert.ok(PS.Sim.give(S, papa, 'feste:medaille'));
  g.run(60);
  assert.strictEqual(kind.item, 'feste:kugel', 'erst einmal behalten');
  let t = 0;
  for (; t < 400 && (kind.item === 'feste:kugel' || papa.item === 'feste:medaille'); t += 1) g.run(1);
  assert.notStrictEqual(kind.item, 'feste:kugel', 'Kugel weggeräumt');
  assert.notStrictEqual(papa.item, 'feste:medaille', 'Medaille nicht mehr in der Hand');
  assert.strictEqual(papa.ext.feste.medaille, S.day || 0, 'hängt sich die Medaille um (bis morgen)');
  g.check();
  // mit geschmücktem Lichterbaum hier: eine Große hängt die Kugel daran
  const baum = add(g, T.baum, mama.level, 120, { schmuck: 0 });
  S.ext.feste.aktiv = 'lichterfest';
  assert.ok(PS.Sim.give(S, mama, 'feste:kugel'));
  const vorher = baum.state.schmuck | 0;
  for (t = 0; t < 500 && mama.item === 'feste:kugel'; t += 1) g.run(1);
  assert.notStrictEqual(mama.item, 'feste:kugel');
  assert.ok((baum.state.schmuck | 0) > vorher, 'Kugel hängt am Baum');
  g.check();
  // das Kind zieht eine Figur mit Kugel auf die Kugelkiste: die Kugel kommt hinein
  assert.ok(PS.Sim.give(S, kind, 'feste:kugel'));
  const box = g.PS.Loc.of(kiste).objRect(kiste);
  PS.Sim.Cmd.pickUp(S, kind);
  PS.Sim.Cmd.hold(S, kind, box.x + box.w / 2, box.y + 2);
  PS.Sim.Cmd.drop(S, kind, box.x + box.w / 2, box.y + 2);
  assert.strictEqual(kind.item, null, 'Kugel zurück in der Kiste');
  g.run(5).check();
  g.roundtrip();
});
