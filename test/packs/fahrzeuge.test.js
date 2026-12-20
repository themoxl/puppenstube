// Tests für das Pack „Fahrzeuge“ (src/packs/18-fahrzeuge.js). Schlank nach Elternwunsch: je Bedienweg ein Test.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const H = require('../helpers/harness');

const ID = 'fahrzeuge';
const T = { garage: ID + ':garage', auto: ID + ':auto', rad: ID + ':fahrrad', halt: ID + ':haltestelle',
  wasch: ID + ':waschzeug', farbe: ID + ':farbeimer', bobby: ID + ':bobbycar' };

const plain = (v) => JSON.parse(JSON.stringify(v));   // Werte aus dem vm-Kontext vergleichbar machen
function spiel(opts) { return H.game(Object.assign({ packs: [ID] }, opts || {})); }

// Welt 554 (core/pflege): Garage und Familienauto stehen schon; für Tests ohne Auto wegräumen
function ohneAutos(g) {
  for (const o of g.S.objects.slice()) if (o.type === T.auto || o.type === T.garage) g.PS.World.removeObject(g.S, o.id, 'test');
  return g;
}
function neu(g, type, x, st) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level: 0, x });
  Object.assign(o.state, st || {});
  return o;
}
const typ = (g, o) => g.PS.R.types[o.type];
function tippen(g, o) {
  const q = g.PS.Loc.of(o).objRect(o);
  return typ(g, o).tap(g.S, o, { x: q.x, y: q.y, w: q.w, h: q.h, cx: q.x + q.w / 2 });
}
// Figur schicken und warten, bis sie das Ding benutzt (Cmd.use wie beim Antippen mit Auswahl)
function benutzen(g, c, o) {
  assert.ok(g.PS.Sim.Cmd.use(g.S, c, o), c.id + ' geht nicht zu ' + o.id);
  for (let i = 0; i < 400 && !(c.mode === 'use' && c.use && c.use.objId === o.id); i++) g.run(0.1);
  assert.strictEqual(c.mode, 'use', c.id + ' sitzt nicht');
}
// Ding ziehen und über x loslassen (wie die Bedienung: pickObj, dropObj, danach ein Schritt)
function ziehen(g, o, x) {
  const L = g.PS.Loc.of(o);
  g.PS.Sim.Cmd.pickObj(g.S, o, true);
  g.run(0.1);
  g.PS.Sim.Cmd.dropObj(g.S, o, x, L.floorY(0) - 4);
  g.run(0.1);
}

test('Pack aktiv, Preise mit und ohne Geld, Zwischenspiel zeichnet im Budget', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(plain(PS.Packs.errors()), []);
  assert.strictEqual(PS.Wallet.price(T.auto), 8);           // günstig: strand, grosseltern und Busfahrten hängen daran
  assert.strictEqual(PS.Wallet.price(T.garage), 6);
  assert.strictEqual(PS.Wallet.price(T.rad), 0);            // Fahrrad gratis
  assert.strictEqual(PS.Wallet.enabled(g.S), false);         // ohne Pack geld: alles gratis
  // Zwischenspiel: Auto mit Insassen antippen (ohne Ziele → Spritztour), Modus zeichnen und nach 3 s beenden
  const auto = neu(g, T.auto, 420);
  benutzen(g, PS.Sim.findChar(g.S, 'mama'), auto);
  tippen(g, auto);
  assert.strictEqual(PS.UI.mode(), ID + ':fahrt');
  // HD: Hügel, Bäume, Schild, Auto (mit Kopf), Abgas als Bilder; Himmel, Wiese und Straße bleiben Rechtecke
  PS.Packs.def(ID).tick(g.S, 0.1, 1.5);                     // Schild ist in Sicht
  const cc = PS.Debug.countingContext({ sprites: true });
  const m0 = H.missingNow(PS);
  PS.Art.begin(cc, {});
  PS.R.ui.modes[ID + ':fahrt'].draw(cc, g.S, { viewW: 400, H: 264 });
  assert.ok(cc.counts.fillRect > 10 && cc.counts.fillRect <= 60, 'Rechtecke ' + cc.counts.fillRect);
  assert.ok(cc.counts.drawImage >= 10 && cc.counts.drawImage + cc.counts.fillRect <= 120, 'Bilder ' + cc.counts.drawImage);
  for (const n of ['szene.huegel', 'szene.baum', 'szene.schild', 'auto.rot.fahrt.0']) assert.ok(cc.sprites.includes(ID + ':' + n), n);
  assert.ok(cc.sprites.includes('p.' + ID + ':abgas.0'));
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
  assert.strictEqual(cc.counts.nan, 0);
  PS.Packs.def(ID).tick(g.S, 0.1, 3.1);
  assert.strictEqual(PS.UI.mode(), null);
});

test('Auto: Antippen hupt und blinzelt; mit Insassen Spritztour, danach mehr Spaß', () => {
  const g = spiel();
  const auto = neu(g, T.auto, 420);
  g.S.time = 50;
  tippen(g, auto);
  assert.strictEqual(auto.state.hupT, 50);
  assert.ok(auto.state.wiggle > 0);
  assert.strictEqual(auto.state.tour, 0);                   // leer: nur hupen
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  benutzen(g, mama, auto);
  assert.deepStrictEqual(plain(g.PS.Packs.api(ID).insassen(g.S, auto.id)), ['mama']);
  mama.needs.fun = 40;
  tippen(g, auto);                                          // keine Ziele, keine Bildtafel → Spritztour
  assert.strictEqual(auto.state.tour, 3);
  for (let i = 0; i < 32; i++) typ(g, auto).tick(g.S, auto, 0.1);
  assert.strictEqual(auto.state.tour, 0);
  assert.ok(mama.needs.fun > 40);
  g.check();
});

test('Autowäsche: Waschzeug aufs Auto schäumt ein, Antippen spült, Farbeimer färbt um', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const auto = neu(g, T.auto, 420, { schmutz: 1 });
  const eimer = neu(g, T.wasch, 300);
  ziehen(g, eimer, 440);                                    // Kind zieht den Eimer aufs Auto
  assert.strictEqual(auto.state.schaum, 1);
  assert.ok(eimer.x >= auto.x + 40 || eimer.x + 12 <= auto.x, 'Eimer steht neben dem Auto');
  tippen(g, auto);                                          // Schlauch spritzt
  assert.strictEqual(auto.state.schaum, 0);
  assert.strictEqual(auto.state.schmutz, 0);
  assert.ok(auto.state.glanz > 0);
  assert.strictEqual(S.ext[ID].waeschen, 1);
  // Farbeimer: Antippen wechselt die Farbe, aufs Auto gezogen bekommt das Auto sie
  const farbe = neu(g, T.farbe, 300);
  const vorher = farbe.state.farbe;
  tippen(g, farbe);
  assert.notStrictEqual(farbe.state.farbe, vorher);
  ziehen(g, farbe, 432);
  assert.strictEqual(auto.state.farbe, farbe.state.farbe);
  // Figur mit Schwamm in der Hand aufs Auto ziehen (receive)
  const papa = PS.Sim.findChar(S, 'papa');
  papa.item = ID + ':schwamm';
  assert.strictEqual(typ(g, auto).receive(S, auto, papa), true);
  assert.strictEqual(auto.state.schaum, 1);
  papa.item = null;
  assert.strictEqual(typ(g, auto).receive(S, auto, papa), false);   // ohne Ding: einsteigen (use)
  g.check();
});

test('Fahrrad: Kind fährt hin und her, bleibt im Garten, Klingel beim Antippen', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const rad = neu(g, T.rad, 440);
  tippen(g, rad);
  assert.ok(rad.state.wiggle > 0);
  const kind = PS.Sim.findChar(S, 'kind');
  benutzen(g, kind, rad);
  const use = typ(g, rad).use, L = PS.Loc.of(rad);
  use.start(S, kind, rad);
  let lo = rad.x, hi = rad.x, wende = 0, dir = rad.state.dir;
  for (let i = 0; i < 80; i++) {
    use.tick(S, kind, rad, 0.1);
    lo = Math.min(lo, rad.x); hi = Math.max(hi, rad.x);
    if (rad.state.dir !== dir) { wende++; dir = rad.state.dir; }
    assert.strictEqual(kind.x, rad.x + use.slots[0]);
    assert.strictEqual(L.roomAt(0, rad.x + 8), null, 'fährt nicht ins Haus');
    assert.ok(rad.x >= 0 && rad.x <= L.width - 16);
  }
  assert.ok(hi - lo > 30, 'fährt ' + (hi - lo) + ' px');
  assert.ok(wende >= 1, 'dreht um');
  use.end(S, kind, rad, false);
  assert.strictEqual(rad.x, Math.round(rad.x));
  assert.strictEqual(rad.state.fahrt, false);
});

test('Garage: Tor zu und auf, Auto darin wird nicht schmutzig', () => {
  const g = spiel();
  const S = g.S, def = g.PS.Packs.def(ID);
  const garage = neu(g, T.garage, 380), auto = neu(g, T.auto, 382);
  tippen(g, garage);
  assert.strictEqual(garage.state.on, false);
  for (let i = 0; i < 10; i++) typ(g, garage).tick(S, garage, 0.1);
  assert.strictEqual(garage.state.tor, 0);
  for (let i = 0; i < 20; i++) def.tickSlow(S);
  assert.strictEqual(auto._inGarage, true);
  assert.strictEqual(auto.state.schmutz, 0);
  tippen(g, garage);
  assert.strictEqual(garage.state.on, true);
  for (let i = 0; i < 20; i++) def.tickSlow(S);
  assert.ok(auto.state.schmutz > 0, 'draußen wird es langsam schmutzig');
  g.PS.Settings.set(ID, 'schmutz', false);                   // Elternschalter
  const s0 = auto.state.schmutz;
  def.tickSlow(S);
  assert.strictEqual(auto.state.schmutz, s0);
});

test('Bus: kommt beim Antippen, hält, fährt ab; Figur an der Haltestelle wartet und steigt ein', () => {
  const g = spiel();
  const S = g.S, PS = g.PS;
  const halt = neu(g, T.halt, 440);
  tippen(g, halt);
  assert.ok(halt.state.bus > 0);
  const kind = PS.Sim.findChar(S, 'kind');
  kind.level = 0; kind.x = 446; kind.mode = 'held';
  assert.strictEqual(typ(g, halt).receive(S, halt, kind), true);   // aufs Schild gezogen
  assert.deepStrictEqual(plain(halt.state.wartend), ['kind']);
  assert.strictEqual(kind.mode, 'fall');
  let mitTuer = false;
  for (let i = 0; i < 80; i++) {
    typ(g, halt).tick(S, halt, 0.1);
    const r = g.draw(T.halt, { state: Object.assign({}, halt.state) });
    // HD: Schild, Bus (Fahrt, Tür offen), Schild davor; keine Rechtecke, kein fehlendes Bild
    assert.ok(r.fillRect === 0 && r.drawImage >= 1 && r.drawImage <= 12 && r.nan === 0, JSON.stringify(r));
    assert.deepStrictEqual(r.missing, []);
    if (halt.state.bus > 0) assert.strictEqual(r.drawImage, 3, 'Schild, Bus, Schild bei bus ' + halt.state.bus);
    if (halt.state.bus > 2 && halt.state.bus < 5) mitTuer = true;
  }
  assert.ok(mitTuer);
  assert.strictEqual(halt.state.bus, 0);                     // wieder weg
  assert.deepStrictEqual(plain(halt.state.wartend), []);            // eingestiegen (oder ohne Ziel gewinkt)
  g.check();
});

test('Aktion auto_waschen: Erwachsene planen nur bei schmutzigem Auto, tagsüber, ohne Regen', () => {
  const g = spiel();
  const S = g.S, a = g.PS.R.actions[ID + ':auto_waschen'];
  const auto = neu(g, T.auto, 420, { schmutz: 0.9 });
  const mama = g.PS.Sim.findChar(S, 'mama');
  const ctx = (dl) => ({ dl, nearest: (c, pred) => S.objects.find(pred) || null });
  const p = a.plan(S, mama, ctx(1));
  assert.ok(p && p.target === auto.id && p.score >= 25 && p.score <= 100);
  assert.strictEqual(a.plan(S, mama, ctx(0.2)), null);
  auto.state.schmutz = 0.1;
  assert.strictEqual(a.plan(S, mama, ctx(1)), null);
  a.done(S, mama, { obj: auto.id }, false);                  // fertig gewaschen
  assert.ok(auto.state.glanz > 0);
});

test('Aktion auto_waschen im Rang (Autonomie)', () => {
  const g = spiel();
  neu(g, T.auto, 420, { schmutz: 1 });
  g.S.clock = 0.3;
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  for (const n in mama.needs) mama.needs[n] = 90;
  assert.ok(g.rank(mama).some((p) => p.id === ID + ':auto_waschen'));
});

test('Spielstand: sanitize säubert Unsinn; Daten bleiben über Speichern und Laden', () => {
  const g = spiel();
  const san = g.PS.Packs.def(ID).save.sanitize;
  const leer = { fahrten: 0, waeschen: 0, letztesZiel: null };
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san(undefined))), leer);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san({ fahrten: 'viele', waeschen: -3, letztesZiel: '<script>' }))), leer);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san({ fahrten: 4.7, waeschen: 2, letztesZiel: 'stadt' }))), { fahrten: 4, waeschen: 2, letztesZiel: 'stadt' });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san([1, 2]))), leer);
});

test('Spielstand v2: Auto-Farbe und Zähler überstehen Laden ohne und mit Pack', () => {
  const g = spiel();
  const auto = neu(g, T.auto, 420, { farbe: 5 });
  g.S.ext[ID] = { fahrten: 3, waeschen: 1, letztesZiel: null };
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext[ID].fahrten, 3);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, auto.id).state.farbe, 5);
});

test('Ohne Ziele und ohne optionale Packs: Fahrten lehnen freundlich ab, api bleibt heil', () => {
  const g = ohneAutos(spiel());
  const api = g.PS.Packs.api(ID);
  const auto = neu(g, T.auto, 420);
  assert.deepStrictEqual(plain(api.ziele(g.S, 'zuhause')), []);
  assert.strictEqual(api.fahren(g.S, auto.id, 'stadt'), false);   // keine Insassen, kein Ort
  assert.strictEqual(api.fahren(g.S, ['mama', 'kind'], 'stadt'), false);   // Liste: kein Ort
  assert.strictEqual(api.spritztour(g.S, auto.id), true);
  assert.strictEqual(api.waschen(g.S, auto.id), true);
  assert.strictEqual(api.bus(g.S, ['kind'], 'stadt'), false);       // keine Haltestelle, kein Ort
  assert.deepStrictEqual(plain(api.autos(g.S).map((o) => o.id)), [auto.id]);
  g.run(20).check();
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §9): Bilder aus src/packs/18-fahrzeuge/art/fahrzeuge.json (Prüfstand: Schein-Bilder)
const FARBEN = ['rot', 'blau', 'gelb', 'tuerkis', 'lila', 'rosa', 'gruen', 'orange'];
const ALLE_FARBEN = FARBEN.map((f, i) => ({ farbe: i }));
const ZUSTAENDE = {
  garage: [{ tor: 0 }, { tor: 0.34 }, { tor: 0.67 }, { tor: 1 }, { on: false }],
  auto: ALLE_FARBEN.concat([{ tour: 2 }, { schmutz: 0.3 }, { schmutz: 1 }, { schaum: 1 }, { glanz: 3 }, { hupT: 0 }]),
  rad: ALLE_FARBEN.concat(ALLE_FARBEN.map((s) => Object.assign({ fahrt: true }, s))),
  dreirad: ALLE_FARBEN.concat(ALLE_FARBEN.map((s) => Object.assign({ fahrt: true }, s))),
  roller: ALLE_FARBEN, bobbycar: ALLE_FARBEN, farbeimer: ALLE_FARBEN,
  haltestelle: [{ bus: 0 }, { bus: 0.5 }, { bus: 3 }, { bus: 6.5, busDir: 1 }],
  luftpumpe: [{}, { open: 0.5 }], waschzeug: [{}],
};

test('HD: jeder Typ zeichnet sein Bild (Zustände, Farben, Fahrt, Tag und Nacht) ohne fehlende Frames', () => {
  const g = spiel();
  const PS = g.PS;
  const typen = Object.keys(PS.TYPES).filter((n) => n.startsWith(ID + ':'));
  assert.strictEqual(typen.length, 10);
  for (const type of typen) {
    const tp = PS.TYPES[type];
    assert.ok(tp.sprite, type + ' ohne sprite');
    assert.strictEqual(typeof tp.draw, 'function', type + ': draw bleibt bis H3 als Rückfall');
    const kurz = type.slice(ID.length + 1).replace('fahrrad', 'rad');
    for (const st of ZUSTAENDE[kurz]) {
      for (const night of [false, true]) {
        for (const time of [0, 0.37, 1.1]) {
          g.S.time = time;
          const r = g.draw(type, { state: st, night });
          const was = type + ' ' + JSON.stringify(st) + (night ? ' nachts' : '') + ' t ' + time;
          assert.deepStrictEqual(r.missing, [], was);
          assert.strictEqual(r.fillRect, 0, was + ': Rechtecke ' + r.fillRect);
          assert.ok(r.drawImage >= 1 && r.drawImage <= 12, was + ': drawImage ' + r.drawImage);
          assert.ok(r.sprites[0] === type || r.sprites[0].startsWith(type + '.'), was + ': ' + r.sprites[0]);
          assert.strictEqual(r.nan, 0, was);
          assert.strictEqual(r.rngCalls, 0, was);
        }
      }
    }
  }
});

test('HD: sprite wählt Farbe, Torstufe, Fahrt-Animation und gedrückte Pumpe', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const name = (type, st, extra) => {
    const o = Object.assign({ type, state: Object.assign({}, PS.TYPES[type].state, st) }, extra || {});
    return PS.TYPES[type].sprite(o, S, false);
  };
  S.time = 0;
  assert.strictEqual(name(T.auto, { farbe: 3 }), ID + ':auto.tuerkis');
  assert.strictEqual(name(T.auto, { farbe: 99 }), ID + ':auto.rot');            // wie draw: unbekannt → rot
  assert.strictEqual(name(T.auto, { farbe: 6, tour: 1 }), ID + ':auto.gruen.fahrt.0');
  S.time = 0.13;
  assert.strictEqual(name(T.auto, { farbe: 6, tour: 1 }), ID + ':auto.gruen.fahrt.1');
  assert.strictEqual(name(T.rad, { farbe: 1, fahrt: true }), ID + ':fahrrad.blau.fahrt.1');
  assert.strictEqual(name(T.rad, { farbe: 1, fahrt: false }), ID + ':fahrrad.blau');
  assert.strictEqual(name(ID + ':dreirad', {}), ID + ':dreirad.gelb');
  assert.strictEqual(name(ID + ':roller', {}), ID + ':roller.tuerkis');
  assert.strictEqual(name(T.garage, { tor: 0 }), ID + ':garage.tor.0');
  assert.strictEqual(name(T.garage, { tor: 1 }), ID + ':garage.tor.3');
  assert.strictEqual(name(T.garage, { tor: 0.5 }, { _auto: true }), ID + ':garage.mitauto.2');
  assert.strictEqual(name(T.garage, { tor: undefined, on: false }), ID + ':garage.tor.0');
  assert.strictEqual(name(ID + ':luftpumpe', { open: 0.5 }), ID + ':luftpumpe.gedrueckt');
  assert.strictEqual(name(T.farbe, {}), ID + ':farbeimer.blau');
  S.time = 0.6;
  assert.strictEqual(name(T.wasch, {}), ID + ':waschzeug.1');
  assert.strictEqual(PS.TYPES[T.garage].glowSprite, ID + ':garage.licht');
  for (const n of [ID + ':garage.licht', ID + ':auto.nacht', ID + ':auto.kopf.gross', ID + ':auto.kopf.klein']) assert.ok(PS.Sprites.has(n), n);
});

test('HD: Auto mit Insassen – Köpfe umgefärbt im Fenster, Überlagen wippen mit; Bus mit Köpfen gespiegelt', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const auto = neu(g, T.auto, 300, { farbe: 3, schmutz: 0.7, schaum: 1, glanz: 2, tour: 2, hupT: 0.95 });
  const mama = PS.Sim.findChar(S, 'mama'), kind = PS.Sim.findChar(S, 'kind');
  for (const c of [mama, kind]) { c.mode = 'use'; c.use = { objId: auto.id }; }
  auto.occ = [mama.id, kind.id];
  const zeichne = (o, night, time) => {
    const cc = PS.Debug.countingContext({ log: true, sprites: true });
    const m0 = H.missingNow(PS);
    S.time = time;
    PS.Art.begin(cc, H.VIEW);
    PS.Art.drawObject(S, o, night);
    assert.deepStrictEqual(H.missingSince(PS, m0), []);
    assert.strictEqual(cc.counts.fillRect, 0);
    assert.ok(cc.counts.drawImage <= 12, 'drawImage ' + cc.counts.drawImage);
    return cc.log.map((l) => l.split(' '));
  };
  const r = PS.Loc.of(auto).objRect(auto);
  // t 1,0: Fahrt-Frame 0 (bob 0); nachts Scheiben, zwei Köpfe, Licht aus (Hupen), Schmutz, Schaum, Glanz
  let log = zeichne(auto, true, 1.0);
  // Zähl-Kontext nennt den Frame (kopf.gross/kopf.klein) und den Umfärbe-Schlüssel (Spalte 8)
  assert.deepStrictEqual(plain(log.map((l) => l[1].replace(/^(fahrzeuge:auto\.kopf)\.(gross|klein)$/, '$1'))),
    [ID + ':auto.tuerkis.fahrt.0', ID + ':auto.nacht', ID + ':auto.kopf', ID + ':auto.kopf', ID + ':auto.licht.aus',
      ID + ':auto.schmutz.3', ID + ':auto.schaum', ID + ':auto.glanz.0']);
  assert.deepStrictEqual(plain(log[2].slice(2, 6).map(Number)), [r.x + 21, r.y + 3, 5, 5]);   // Kopf an (hx − 2, wy) wie kopf()
  assert.ok(/^fahrzeuge:auto\.kopf\|/.test(log[2][7]) && /^fahrzeuge:auto\.kopf\|/.test(log[3][7]), 'Köpfe umgefärbt');
  assert.notStrictEqual(log[2][7], log[3][7], 'Erwachsene und Kind haben eigene Farben');
  // t 1,13: Fahrt-Frame 1 (bob 1): Überlagen 1 px höher als das Bild selbst
  log = zeichne(auto, false, 1.13);
  assert.strictEqual(log[0][1], ID + ':auto.tuerkis.fahrt.1');
  for (const l of log.slice(1)) if (!l[1].includes('kopf')) assert.strictEqual(Number(l[3]), Number(log[0][3]) - 1, l.join(' '));
  // Bus von rechts (busDir 1): fährt nach links, Bild und Köpfe gespiegelt, Schild davor
  const halt = neu(g, T.halt, 400, { bus: 0.5, busDir: 1 });
  halt._koepfe = [{ an: true, skin: '#6e4430', hair: '#3b2a2a', klein: false }, { an: false }, { an: true, skin: '#f6d0b1', hair: '#f2c14e', klein: true }, { an: false }];
  const sd = PS.Sprites.draw, flips = [];
  PS.Sprites.draw = function (gg, n, x, y, o) { flips.push(!!(o && o.flip)); return sd.apply(this, arguments); };
  try { log = zeichne(halt, true, 1); } finally { PS.Sprites.draw = sd; }
  assert.strictEqual(log.length, 6);                          // Schild, Bus, Nacht-Scheiben, 2 Köpfe, Schild
  assert.strictEqual(log[0][1], ID + ':haltestelle');
  assert.strictEqual(log[5][1], ID + ':haltestelle');
  assert.ok(flips[1] && flips[3] && /^fahrzeuge:auto\.kopf\|/.test(log[3][7]), flips.join(',') + ' ' + log[3].join(' '));
});

test('HD: Kinderfahrzeug nach links ist dasselbe Bild, vom Kern im eigenen Rechteck gespiegelt (spriteOpts)', () => {
  const g = ohneAutos(spiel());
  const PS = g.PS, S = g.S;
  // Bild zeichnen (stehend oder fahrend) und mitschreiben, ob PS.Sprites.draw gespiegelt wurde
  const zeichne = (o) => {
    const cc = PS.Debug.countingContext({ log: true, sprites: true });
    const m0 = H.missingNow(PS);
    const sd = PS.Sprites.draw, flips = [];
    PS.Sprites.draw = function (gg, n, x, y, op) { flips.push(!!(op && op.flip)); return sd.apply(this, arguments); };
    try {
      PS.Art.begin(cc, H.VIEW);
      PS.Art.drawObject(S, o, false);
    } finally { PS.Sprites.draw = sd; }
    assert.deepStrictEqual(H.missingSince(PS, m0), []);
    assert.strictEqual(cc.counts.fillRect, 0, o.type + ': keine alte Zeichnung');
    assert.strictEqual(cc.counts.nan, 0);
    assert.strictEqual(cc.log.length, 1, o.type + ' ' + cc.log.join(' | '));
    return { flip: flips[0], l: cc.log[0].split(' ') };
  };
  S.time = 1.3;
  let x = 120;
  for (const type of [T.rad, ID + ':dreirad', ID + ':roller', T.bobby]) {
    const tp = PS.TYPES[type];
    assert.strictEqual(tp.spriteFlip, undefined, type + ': kein spriteFlip-Umweg mehr');
    for (const fahrt of [false, true]) {
      const o = neu(g, type, x, { dir: 1, fahrt });
      x += 30;
      const rechts = zeichne(o);
      assert.strictEqual(tp.spriteOpts(o, S, false), null);
      o.state.dir = -1;
      const n = tp.sprite(o, S, false);
      assert.strictEqual(typeof n, 'string', type);
      assert.strictEqual(tp.spriteOpts(o, S, false).flip, true, type);
      const links = zeichne(o);
      assert.strictEqual(rechts.flip, false, type);
      assert.strictEqual(links.flip, true, type + ' nach links gespiegelt');
      assert.strictEqual(links.l[1], rechts.l[1], type + ': gleicher Frame in beide Richtungen');
      assert.strictEqual(links.l[1], n);
      // im eigenen Rechteck: gleiche Ziel-Ecke und -Größe wie nach rechts (Sitzplatz bleibt gleich)
      assert.deepStrictEqual(links.l.slice(2, 6), rechts.l.slice(2, 6), type);
      const r = PS.Loc.of(o).objRect(o);
      assert.deepStrictEqual(links.l.slice(2, 6).map(Number), [r.x, r.y, tp.w, tp.h], type);
      if (fahrt && (type === T.rad || type === ID + ':dreirad')) assert.ok(/\.fahrt\.\d$/.test(n), n);
    }
  }
});

test('HD: Partikel, Hand-Dinge, Symbole, Garagenlicht nachts', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  // Partikel: Frame-Namen bzw. frameTag; Farbklecks nach p.color
  for (const k of ['abgas', 'schaum', 'tropfen', 'luft']) {
    const v = PS.R.particles[ID + ':' + k];
    assert.strictEqual(typeof v, 'string');
    assert.ok(PS.Sprites.has(v) || PS.Sprites.tag(v), v);
  }
  S.particles.length = 0;
  for (const k of ['abgas', 'schaum', 'tropfen', 'luft']) PS.Sim.puff(S, 'zuhause', ID + ':' + k, 150, 150, 1, {});
  PS.Sim.puff(S, 'zuhause', ID + ':farbklecks', 150, 150, 1, { color: PS.C.blue });
  const cc = PS.Debug.countingContext({ sprites: true });
  const m0 = H.missingNow(PS);
  PS.Art.begin(cc, H.VIEW);
  PS.Art.drawParticles(S, Object.assign({}, H.VIEW, { loc: 'zuhause' }));
  assert.deepStrictEqual(plain(cc.sprites), ['p.' + ID + ':abgas.0', 'p.' + ID + ':schaum', 'p.' + ID + ':tropfen', 'p.' + ID + ':luft',
    'p.' + ID + ':farbklecks.blau']);
  assert.strictEqual(cc.counts.fillRect, 0);
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
  // Hand-Dinge (gezeichnet von hd/figuren an F.handR) und Symbole (A.icon nimmt icon.<name>)
  for (const it of ['schwamm', 'farbeimer']) assert.ok(PS.Sprites.has(PS.R.items[ID + ':' + it].sprite), it);
  const c2 = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(c2, H.VIEW);
  for (const ic of ['auto', 'bus', 'spritztour']) PS.Art.icon(ID + ':' + ic, 10, 10);
  assert.deepStrictEqual(plain(c2.sprites), ['icon.' + ID + ':auto', 'icon.' + ID + ':bus', 'icon.' + ID + ':spritztour']);
  assert.strictEqual(c2.counts.fillRect, 0);
  // Glanz-Durchgang nachts: Lampe im Sturz der Garage
  const garage = neu(g, T.garage, 100);
  const c3 = PS.Debug.countingContext({ log: true });
  PS.Art.begin(c3, H.VIEW);
  PS.Render.glow(S, Object.assign({}, H.VIEW, { loc: 'zuhause', night: true }));
  const r = PS.Loc.of(garage).objRect(garage);
  assert.ok(c3.log.includes('I ' + ID + ':garage.licht ' + r.x + ' ' + r.y + ' 44 36 1 '), c3.log.join('\n'));
});

// Testort für die Reise (nur geladen, nie gebaut)
const ORT = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ps-fahrzeuge-')), 'fahrtest.js');
fs.writeFileSync(ORT, "(function (PS) { PS.Packs.register({ id: 'fahrtest', version: 1, coreApi: 2, locations: [{ id: 'fahrtest', order: 90, " +
  "width: 320, fitW: 320, levels: [{ floorY: 190, ceilY: null, walk: [6, 314] }], entry: { level: 0, x: 20 }, outdoor: true, sky: true, " +
  "isOutdoor() { return true; } }] }); })(globalThis.PS = globalThis.PS || {});\n");

test('Autofahrt mit Ziel: Insassen und Auto reisen gemeinsam', () => {
  const g = spiel({ extra: [ORT] });
  const S = g.S, PS = g.PS, api = PS.Packs.api(ID);
  const auto = neu(g, T.auto, 420);
  const mama = PS.Sim.findChar(S, 'mama'), kind = PS.Sim.findChar(S, 'kind');
  benutzen(g, mama, auto);
  benutzen(g, kind, auto);
  assert.deepStrictEqual(plain(api.ziele(S, 'zuhause')), ['fahrtest']);
  assert.ok(api.fahren(S, auto.id, 'fahrtest', {}));
  g.run(15);
  assert.strictEqual(mama.loc, 'fahrtest');
  assert.strictEqual(kind.loc, 'fahrtest');
  assert.strictEqual(auto.loc, 'fahrtest');
  assert.strictEqual(S.ext[ID].fahrten, 1);
  g.check();
});

test('fahren mit Figuren-ids (strand, grosseltern): nächstes Auto, Erwachsene fahren, sonst false', () => {
  const g = ohneAutos(spiel({ extra: [ORT] }));
  const S = g.S, PS = g.PS, api = PS.Packs.api(ID);
  assert.strictEqual(api.fahren(S, ['mama', 'kind'], 'fahrtest'), false);          // kein Auto: Aufrufer gehen selbst
  const auto = neu(g, T.auto, 420);
  assert.strictEqual(api.fahren(S, ['kind'], 'fahrtest'), false);                  // kein Kind am Steuer
  assert.ok(api.fahren(S, ['mama', 'kind'], 'fahrtest'));
  g.run(25);
  assert.strictEqual(PS.Sim.findChar(S, 'mama').loc, 'fahrtest');
  assert.strictEqual(PS.Sim.findChar(S, 'kind').loc, 'fahrtest');
  assert.strictEqual(auto.loc, 'fahrtest');
  // allein am fremden Ort (niemand da) fährt das Auto von selbst heim
  for (const c of S.chars) c.loc = 'zuhause';
  for (let i = 0; i < 31; i++) PS.Packs.def(ID).tickSlow(S);
  assert.strictEqual(auto.loc, 'zuhause');
  g.check();
});

test('Garagenstreifen: Garage mit Familienauto fest bei x 506, nur wenn das Grundstück breit genug ist', () => {
  const g = spiel();
  const L = g.PS.Loc.get('zuhause');
  const garage = g.PS.Sim.findObj(g.S, ID + ':garage'), auto = g.PS.Sim.findObj(g.S, ID + ':auto');
  if (L.width < 550) {                                     // core-v2 (504): nichts außerhalb, alles aus der Kiste
    assert.ok(!garage && !auto);
    return;
  }
  assert.strictEqual(garage.x, 506);
  assert.strictEqual(auto.x, 508);
  assert.ok(auto.x + 40 <= L.width);
  g.run(2);
  assert.strictEqual(auto._inGarage, false);                // Tor steht offen
  g.check();
});
