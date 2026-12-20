// Pack „Fahrzeuge“ (01 Block 16, Welle 2): Garage, Familienauto mit Fahrt, Kinderfahrzeuge, Bus.
// Tut: Garage mit Rolltor (Antippen auf/zu). Auto: Figuren hineinziehen (Köpfe in den Fenstern), Tiere
//   hineinziehen (petDropped → attach); Antippen hupt; mit Insassen Bildtafel mit Ort-Bildern → travelGroup mit
//   moveVia (Auto parkt am Ziel) und 3 s Fahrt-Zwischenspiel (UI-Modus); ohne Ziel Spritztour. Autowäsche:
//   wird schmutzig (Elternschalter), Waschzeug aufs Auto oder Figur mit Schwamm schäumt ein, Antippen spült,
//   es glänzt und hupt; Farbeimer (Antippen wechselt die Farbe) färbt um. Kinderfahrzeuge (Fahrrad, Dreirad,
//   Roller, Bobbycar) fahren mit Figur hin und her. Haltestelle: Bus kommt; Figur draufziehen → steigt ein,
//   fährt in Stadt/Kita oder zum gewählten Ort. Luftpumpe zischt und pumpt Reifen.
// Platz: Garage mit Familienauto fest im Garagenstreifen rechts vom Gartenbaum (zuhause x 506, Entscheidung 4),
//   nur wenn das Grundstück breit genug ist (PS.WORLD_W ≥ 550); sonst kommt beides aus der Kiste.
// Bietet: api.ziele, fahren, bus, spritztour, waschen, autos, insassen; Ereignisse 'fahrzeuge:losgefahren'
//   {S, o, to, ids} und 'fahrzeuge:gewaschen' {S, o}.
//   fahren(S, autoIdOderFigurenIds, ziel, opts): Auto-id → fährt mit seinen Insassen; Liste von Figuren-ids →
//   das nächste freie Auto im Ort der ersten Figur, alle steigen ein (mindestens ein Erwachsener, kein Kind am
//   Steuer). Kein Auto: false (Aufrufer gehen dann selbst). opts.fromUser zeigt das Zwischenspiel.
// Nutzt: PS.Sim.travelGroup/attach/detach/walkTo/busy/take/later, PS.UI.panel/pushMode/popMode, PS.Loc,
//   PS.World.moveObject (Feature-Abfrage, Heimfahrt), PS.Feelings, PS.Wallet (Preise); objectMoved, petDropped.
// Kern-Wünsche: Portal mit pick (Rückfrage ans Pack), Fahrziel-Tafel auch mit ausgewählter Figur.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'fahrzeuge';

  // Typen
  const T_GARAGE = ID + ':garage', T_AUTO = ID + ':auto', T_RAD = ID + ':fahrrad', T_DREIRAD = ID + ':dreirad';
  const T_ROLLER = ID + ':roller', T_BOBBY = ID + ':bobbycar', T_HALT = ID + ':haltestelle';
  const T_PUMPE = ID + ':luftpumpe', T_WASCH = ID + ':waschzeug', T_FARBE = ID + ':farbeimer';
  const KINDERFAHRZEUGE = [T_RAD, T_DREIRAD, T_ROLLER, T_BOBBY];
  // Hand-Dinge
  const I_SCHWAMM = ID + ':schwamm', I_FARBE = ID + ':farbeimer';
  // Posen
  const P_AUTO = ID + ':im_auto', P_RAD = ID + ':radeln', P_ROLLER = ID + ':rollern';
  const P_PUMPE = ID + ':pumpen', P_WASCHEN = ID + ':waschen', P_WARTEN = ID + ':warten';
  // Töne (englisch, thema_ding, 03 §4.3)
  const S_MOTOR = ID + ':car_engine', S_HUPE = ID + ':car_honk', S_TOR = ID + ':garage_door';
  const S_KLINGEL = ID + ':bike_bell', S_GONG = ID + ':bus_chime', S_WASCH = ID + ':car_wash';
  const S_ZISCH = ID + ':pump_hiss', S_TUER = ID + ':car_door', S_TROETE = ID + ':toy_honk';
  // Partikel, Symbole, Aktion, Modus
  const PT_ABGAS = ID + ':abgas', PT_SCHAUM = ID + ':schaum', PT_TROPFEN = ID + ':tropfen', PT_LUFT = ID + ':luft';
  const PT_FARBE = ID + ':farbklecks';
  const IC_AUTO = ID + ':auto', IC_BUS = ID + ':bus', IC_TOUR = ID + ':spritztour';
  const AK_WASCHEN = ID + ':auto_waschen';
  const MODUS = ID + ':fahrt';

  const FAHRZEIT = 3;
  const TOUR = 3;
  const TUNE = { tempoRad: 40 };
  const RAD_WEG = 56;
  const SCHMUTZ_SEK = 960;
  const BUS_DA = 1.6, BUS_EIN = 2.4, BUS_AB = 5.6, BUS_WEG = 7.2;
  const BUS_STRECKE = 140;
  const BUSZIELE = ['stadt', 'kita', 'kita:schule'];
  const GARAGE_X = 506;                     // Garagenstreifen x 504–550 (Entscheidung 4)
  const ERWACHSEN = { erwachsen: true, senior: true };

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt, nie pro Bild)
  const FARBEN = [C.red, C.blue, C.yellow, C.teal, C.purple, C.pink, C.green, C.orange];
  const HELL = FARBEN.map((f) => U.mix(f, C.white, 0.35));
  const DUNKEL = FARBEN.map((f) => U.mix(f, C.ink, 0.3));
  const REIFEN = C.greyDark, NABE = C.grey, NABE_H = C.greyLight;
  const SCHMUTZ = U.mix(C.soil, C.white, 0.15);
  const INNEN = U.mix(C.woodDark, C.ink, 0.45), INNEN_H = U.mix(C.woodDark, C.ink, 0.25);
  const TOR = C.greyLight, TOR_D = U.mix(C.greyLight, C.ink, 0.2), TOR_H = U.mix(C.greyLight, C.white, 0.6);
  const DACH = U.mix(C.roof, C.grey, 0.35), DACH_H = U.mix(DACH, C.white, 0.35), DACH_D = U.mix(DACH, C.ink, 0.3);
  const BUS = C.yellow, BUS_D = U.mix(C.yellow, C.ink, 0.25), BUS_H = U.mix(C.yellow, C.white, 0.45);
  const STRASSE = U.mix(C.grey, C.stone, 0.5), STRASSE_H = U.mix(STRASSE, C.white, 0.3);
  const HUEGEL = U.mix(C.grass, C.skyDayBot, 0.55), HUEGEL_N = U.mix(C.grassDark, C.skyNightBot, 0.6);
  const ABGAS = '#ece8f0', SCHAUM_B = '#d4f1ff';
  const SCHILD = U.mix(C.green, C.white, 0.15);

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5): Blatt art/fahrzeuge.*, Frame-Liste mit Herkunft im Kopf von art-src/fahrzeuge.mjs.
  // Alle Bilder schauen nach rechts; Farbe = Index in FARBEN (FNAME). Namen einmal gebaut, nie je Bild.
  // Ohne Bild (Seite lädt noch, Frame fehlt, kein PS.Sprites) zeichnet der alte Code wie bisher (Mischbetrieb).
  const FNAME = ['rot', 'blau', 'gelb', 'tuerkis', 'lila', 'rosa', 'gruen', 'orange'];
  const fIdx = (fi, def) => (FNAME[fi | 0] ? fi | 0 : def);
  const namen = (pre, post) => FNAME.map((f) => ID + ':' + pre + f + (post || ''));
  const N_AUTO = namen('auto.'), N_AUTO_F = namen('auto.', '.fahrt');
  const N_RAD = namen('fahrrad.'), N_RAD_F = namen('fahrrad.', '.fahrt');
  const N_DREI = namen('dreirad.'), N_DREI_F = namen('dreirad.', '.fahrt');
  const N_ROLLER = namen('roller.'), N_BOBBY = namen('bobbycar.'), N_EIMER = namen('farbeimer.');
  const N_KLECKS = FNAME.map((f) => 'p.' + ID + ':farbklecks.' + f);
  const N_GARAGE = [0, 1, 2, 3].map((n) => ID + ':garage.tor.' + n);
  const N_GARAGE_AUTO = [0, 1, 2, 3].map((n) => ID + ':garage.mitauto.' + n);
  const N_SCHMUTZ = [null, 1, 2, 3, 4].map((n) => (n ? ID + ':auto.schmutz.' + n : null));
  const N = {
    garageLicht: ID + ':garage.licht', autoNacht: ID + ':auto.nacht', schaum: ID + ':auto.schaum',
    glanz: ID + ':auto.glanz', lichtAus: ID + ':auto.licht.aus', kopfGross: ID + ':auto.kopf.gross', kopfKlein: ID + ':auto.kopf.klein',
    halt: ID + ':haltestelle', bus: ID + ':haltestelle.bus', busOffen: ID + ':haltestelle.bus.offen',
    busFahrt: ID + ':haltestelle.bus.fahrt', busNacht: ID + ':haltestelle.bus.nacht', busOffenNacht: ID + ':haltestelle.bus.offen.nacht',
    pumpe: ID + ':luftpumpe', pumpeUnten: ID + ':luftpumpe.gedrueckt', wasch: ID + ':waschzeug',
    huegel: ID + ':szene.huegel', huegelNacht: ID + ':szene.huegel.nacht', baum: ID + ':szene.baum', schild: ID + ':szene.schild',
    abgas: 'p.' + ID + ':abgas',
  };
  const hat = (name) => !!name && !!PS.Sprites && PS.Sprites.drawable(name);
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t || 0) : tag);
  const spr = (name, x, y, flip) => A.spr(name, x, y, flip);
  // Wippen der Fahrt-Bilder: Frame k hat bob = k % 2 (Generator), also letzte Ziffer des Namens
  const bobVon = (name) => (name.charCodeAt(name.length - 1) - 48) & 1;

  // ---------------------------------------------------------------------------
  // Kleine Helfer (ohne Allokation, wo sie im Zeichnen oder Tick laufen)
  const typeOf = (o) => (o && PS.R.types[o.type]) || null;
  const locOf = (e) => PS.Loc.locId(e);
  const ton = (name, opts) => PS.Sim.sfx(name, opts);
  const findObj = (S, id) => PS.Sim.findObj(S, id) || null;
  const findChar = (S, id) => PS.Sim.findChar(S, id) || null;
  // Partikel nur im angezeigten Ort (PS.Sim.puff prüft das selbst)
  function puff(S, e, kind, x, y, n, opts) { PS.Sim.puff(S, locOf(e), kind, x, y, n, opts); }
  function rect(o) { return PS.Loc.of(o).objRect(o); }
  const stageOf = (c) => PS.Life.stage(c);
  const KLEIN = { baby: true, kleinkind: true, kind: true };
  const gruppe = (id) => PS.Loc.groupOf(id) || id;
  const ext = (S) => S.ext[ID];
  const later = (S, delay, name, opts) => PS.Sim.later(S, delay, name, opts);
  function freude(S, c, art, staerke) { if (c && c.needs) PS.Feelings.cause(S, c, art, { staerke: staerke || 2, quelle: ID }); }
  function winken(c) { c.emote = { kind: 'wave', t: 0, dur: 1 }; PS.Sim.say(c, 'happy', 2); }
  function spass(c, n) { if (c && c.needs && typeof c.needs.fun === 'number') c.needs.fun = Math.min(100, c.needs.fun + n); }
  // Figur, die gerade gehalten wurde, neben dem Ding absetzen (fällt sanft auf den Boden)
  function absetzen(S, c, o, dx) {
    if (!c || (c.mode !== 'held' && c.mode !== 'fall')) return;
    const L = PS.Loc.of(o);
    c.level = o.level;
    c.x = L.clampX(o.level, o.x + dx);
    c.vy = 0;
    c.mode = 'fall';
  }

  // ---------------------------------------------------------------------------
  // Räder (7×7, zwei Nabenbilder; 03 §2.8) und kleine Räder (4×4)
  function rad(x, y, hub) {
    R(x + 1, y, 5, 7, C.ink); R(x, y + 1, 7, 5, C.ink);
    R(x + 1, y + 1, 5, 5, REIFEN);
    if (hub) R(x + 2, y + 3, 3, 1, NABE); else R(x + 3, y + 2, 1, 3, NABE);
    P(x + 3, y + 3, NABE_H);
    P(x + 2, y + 1, NABE);
  }
  function radKlein(x, y, hub) {
    R(x + 1, y, 2, 4, C.ink); R(x, y + 1, 4, 2, C.ink);
    P(x + 1 + hub, y + 1, NABE);
  }
  // Spiegeln über Koordinaten: dx/ww im Bild nach rechts; dir < 0 dreht um (03 §1.1)
  function fx(x, w, dx, ww, dir) { return dir < 0 ? x + w - dx - ww : x + dx; }

  // ---------------------------------------------------------------------------
  // Köpfe in den Fenstern: Laufzeit-Puffer (keine Allokation je Bild)
  const KOPF_X = [23, 14, 20, 11];
  const KOEPFE = [0, 1, 2, 3].map(() => ({ an: false, skin: '#f6d0b1', hair: '#8a4b2a', klein: false }));
  function kopfVon(k, c) {
    const look = c.look || {};
    k.an = true;
    k.skin = typeof look.skin === 'string' ? look.skin : '#f6d0b1';
    k.hair = typeof look.hair === 'string' ? look.hair : '#8a4b2a';
    k.klein = !!KLEIN[stageOf(c)];
  }
  function sammleKoepfe(S, o) {
    for (let i = 0; i < 4; i++) KOEPFE[i].an = false;
    const occ = o.occ;
    if (!occ) return KOEPFE;
    for (let i = 0; i < occ.length && i < 4; i++) {
      if (!occ[i]) continue;
      const c = findChar(S, occ[i]);
      if (c && c.mode === 'use' && c.use && c.use.objId === o.id) kopfVon(KOEPFE[i], c);
    }
    return KOEPFE;
  }
  function kopf(hx, wy, k) {
    if (k.klein) {
      R(hx - 2, wy + 1, 4, 1, k.hair); R(hx - 2, wy + 2, 4, 3, k.skin); P(hx, wy + 3, C.ink);
    } else {
      R(hx - 2, wy, 5, 2, k.hair); R(hx - 2, wy + 2, 5, 3, k.skin); P(hx + 1, wy + 3, C.ink);
    }
  }
  // HD-Kopf (auto.kopf.gross|klein, 5×5 logisch, linke obere Ecke = (hx − 2, wy)), umgefärbt nach Haut und Haar.
  // Die Bilder tragen die Schlüsselrampen der Figuren (Haut, Haar braun, gleiche Werte wie FIG_KEY in 41-figuren.js).
  const KEY_HAUT = ['#a8604f', '#e3a98d', '#f6d0b1', '#fde3cc', '#fff4e8'];
  const KEY_HAAR = ['#4e2828', '#6e3a2c', '#8a4b2a', '#ad6838', '#cf8b52'];
  const PALS = new Map();
  const LOOK = { skin: '', hair: '' }, OHNE_KLEID = {};
  function kopfPal(k) {
    if (k.pSkin === k.skin && k.pHair === k.hair) return k.pal;
    const Sp = PS.Sprites, sig = k.skin + '|' + k.hair;
    let pal = PALS.get(sig);
    if (pal === undefined) {
      let map;
      if (typeof A.figMap === 'function') {          // hd/figuren: gleiche Rampen und Wangen wie die Figuren
        LOOK.skin = k.skin; LOOK.hair = k.hair;
        map = A.figMap(LOOK, OHNE_KLEID);
      } else {
        map = Sp.rampMap(KEY_HAUT, Sp.ramp(k.skin));
        Sp.rampMap(KEY_HAAR, Sp.ramp(k.hair), map);
      }
      pal = Sp.recolor(ID + ':auto.kopf', map) || null;
      if (PALS.size >= 64) PALS.clear();
      PALS.set(sig, pal);
    }
    k.pSkin = k.skin; k.pHair = k.hair; k.pal = pal;
    return pal;
  }
  const OPT_KOPF = { flip: false, anchor: 'oben', pal: null, alpha: null };
  function kopfBild(k, x, y, flip) {
    OPT_KOPF.flip = !!flip;
    OPT_KOPF.pal = kopfPal(k);
    PS.Sprites.draw(A.g(), k.klein ? N.kopfKlein : N.kopfGross, x, y, OPT_KOPF);
  }

  // ---------------------------------------------------------------------------
  // Familienauto 40×20 (fährt nach rechts). bob: Karosserie 1 px hoch, hub: Nabenbild.
  function zeichneAuto(x, y, fi, schmutz, schaum, glanz, koepfe, bob, hub, night, lichtAus, t) {
    const col = FARBEN[fi] || C.red, hell = HELL[fi] || col, dunkel = DUNKEL[fi] || col;
    const by = y - bob;
    // Kabine (Dach und Fenster)
    R(x + 11, by, 15, 1, C.ink);
    P(x + 10, by + 1, C.ink); P(x + 26, by + 1, C.ink);
    R(x + 11, by + 1, 15, 1, hell);
    R(x + 9, by + 2, 1, 7, C.ink); R(x + 27, by + 2, 1, 2, C.ink); R(x + 28, by + 4, 1, 2, C.ink); R(x + 29, by + 6, 1, 3, C.ink);
    R(x + 10, by + 2, 17, 7, col); R(x + 27, by + 4, 1, 5, col); R(x + 28, by + 6, 1, 3, col);
    const glas = night ? C.glassNight : C.glass;
    R(x + 11, by + 3, 7, 5, glas); R(x + 19, by + 3, 8, 5, glas);
    if (night) { P(x + 13, by + 4, C.lightWarm); P(x + 24, by + 5, C.white); } else { P(x + 12, by + 3, C.white); P(x + 20, by + 3, C.white); }
    if (koepfe) for (let i = 0; i < 4; i++) if (koepfe[i].an) kopf(x + KOPF_X[i], by + 3, koepfe[i]);
    R(x + 18, by + 2, 1, 7, col);
    // Karosserie
    R(x + 1, by + 8, 38, 9, C.ink); R(x, by + 9, 40, 7, C.ink);
    R(x + 1, by + 9, 38, 7, col);
    R(x + 10, by + 8, 17, 1, col);
    R(x + 1, by + 9, 9, 1, hell); R(x + 28, by + 9, 11, 1, hell);
    R(x + 1, by + 15, 38, 1, dunkel);
    R(x + 18, by + 9, 1, 6, dunkel); R(x + 20, by + 11, 2, 1, dunkel);
    R(x + 36, by + 10, 3, 2, lichtAus ? C.greyLight : C.lightWarm);
    R(x + 1, by + 10, 1, 2, C.red);
    R(x, by + 14, 3, 2, C.greyDark); R(x + 37, by + 14, 3, 2, C.greyDark);
    // Schmutz, Schaum, Glanz
    if (schmutz > 0.25) {
      const n = Math.min(5, Math.ceil(schmutz * 5));
      for (let i = 0; i < n; i++) R(x + DRECK[i * 2], by + DRECK[i * 2 + 1], 2, 1, SCHMUTZ);
    }
    if (schaum > 0) {
      const n = Math.min(4, Math.ceil(schaum * 4));
      for (let i = 0; i < n; i++) {
        const sx = x + SCHAUM[i * 2], sy = by + SCHAUM[i * 2 + 1];
        R(sx, sy, 5, 3, C.white); P(sx + 1, sy - 1, C.white); P(sx + 3, sy + 1, SCHAUM_B);
      }
    }
    if (glanz > 0) {
      const g = Math.floor(t * 2) % 2;
      P(x + (g ? 6 : 31), by + 10, C.white); P(x + (g ? 22 : 14), by + 2, C.white);
    }
    // Räder
    rad(x + 5, y + 13, hub); rad(x + 28, y + 13, hub);
  }
  const DRECK = [4, 13, 12, 12, 30, 14, 34, 11, 24, 13];
  const SCHAUM = [3, 10, 12, 9, 22, 10, 31, 11];

  // Bus 64×32, Kopf je Fenster; dir > 0 fährt nach rechts
  function zeichneBus(x, y, dir, koepfe, tuerAuf, hub, night) {
    R(x + 2, y, 60, 1, C.ink); R(x + 1, y + 1, 62, 1, C.ink); R(x, y + 2, 64, 24, C.ink);
    R(x + 2, y + 1, 60, 1, BUS); R(x + 1, y + 2, 62, 23, BUS);
    R(x + 2, y + 2, 60, 1, BUS_H);
    R(x + 1, y + 18, 62, 2, C.orange);
    R(x + 1, y + 24, 62, 1, BUS_D);
    const glas = night ? C.glassNight : C.glass;
    for (let i = 0; i < 4; i++) {
      const wx = fx(x, 64, 4 + i * 10, 8, dir);
      R(wx, y + 5, 8, 7, glas);
      if (koepfe && koepfe[i] && koepfe[i].an) kopf(wx + 4, y + 6, koepfe[i]);
    }
    const fx0 = fx(x, 64, 57, 6, dir);
    R(fx0, y + 4, 6, 9, glas);
    R(fx0 + 1, y + 6, 4, 2, C.blue); R(fx0 + 1, y + 8, 4, 3, '#e2a982');
    const tx = fx(x, 64, 46, 8, dir);
    R(tx, y + 5, 8, 20, C.ink);
    R(tx + 1, y + 6, 6, 18, tuerAuf ? INNEN : BUS_D);
    if (!tuerAuf) R(tx + 2, y + 7, 4, 6, glas);
    R(fx(x, 64, 61, 2, dir), y + 19, 2, 3, C.lightWarm);
    R(fx(x, 64, 1, 1, dir), y + 19, 1, 3, C.red);
    rad(fx(x, 64, 9, 7, dir), y + 25, hub); rad(fx(x, 64, 47, 7, dir), y + 25, hub);
  }

  // HD: Überlagen des Familienautos über seinem Bild; (x, yb) = unten links der Karosserie (schon um bob versetzt).
  // Reihenfolge wie zeichneAuto: Nacht-Scheiben, Köpfe, Licht aus (Hupen), Schmutz, Schaum, Glanz.
  function autoTeile(x, yb, schmutz, schaum, glanz, koepfe, night, lichtAus, t) {
    if (night) spr(N.autoNacht, x, yb);
    if (koepfe) for (let i = 0; i < 4; i++) if (koepfe[i] && koepfe[i].an) kopfBild(koepfe[i], x + KOPF_X[i] - 2, yb - 17, false);
    if (lichtAus) spr(N.lichtAus, x, yb);
    if (schmutz > 0.25) spr(N_SCHMUTZ[Math.min(5, Math.ceil(schmutz * 5)) - 1], x, yb);
    if (schaum > 0) spr(N.schaum, x, yb);
    if (glanz > 0) spr(anim(N.glanz, t), x, yb);
  }
  // HD-Bus 64×32 (links oben x, y wie zeichneBus); false = kein Bild da (dann zeichneBus)
  const OPT_BUS = { flip: false, anchor: null, pal: null, alpha: null };
  function busBild(x, y, dir, koepfe, tuerAuf, faehrt, night, t) {
    const name = faehrt ? anim(N.busFahrt, t) : tuerAuf ? N.busOffen : N.bus;
    if (!hat(name)) return false;
    const g = A.g(), flip = dir < 0;
    OPT_BUS.flip = flip;
    PS.Sprites.draw(g, name, x, y + 32, OPT_BUS);
    if (night) PS.Sprites.draw(g, tuerAuf ? N.busOffenNacht : N.busNacht, x, y + 32, OPT_BUS);
    if (koepfe) for (let i = 0; i < 4; i++) if (koepfe[i] && koepfe[i].an) kopfBild(koepfe[i], fx(x, 64, 4 + i * 10, 8, dir) + 2, y + 6, flip);
    return true;
  }

  // ---------------------------------------------------------------------------
  // Zeichnen der Typen: draw(x, y, w, h, s, S, o, night)
  function drawAuto(x, y, w, h, s, S, o, night) {
    const t = S.time || 0;
    const fahrt = s.tour > 0;
    const blink = typeof s.hupT === 'number' && t - s.hupT >= 0 && t - s.hupT < 0.2;
    zeichneAuto(x, y, s.farbe | 0, s.schmutz || 0, s.schaum || 0, s.glanz || 0, o ? sammleKoepfe(S, o) : null,
      fahrt ? Math.floor(t * 6) % 2 : 0, fahrt ? Math.floor(t * 8) % 2 : 0, night, blink, t);
  }

  function drawGarage(x, y, w, h, s, S, o, night) {
    const tor = typeof s.tor === 'number' ? s.tor : (s.on ? 1 : 0);
    const dh = Math.round(24 * (1 - U.clamp(tor, 0, 1)));
    // Dach, Pfosten, Sturz mit Lampe
    R(x, y, 44, 6, C.ink);
    R(x + 1, y + 1, 42, 4, DACH); R(x + 1, y + 1, 42, 1, DACH_H); R(x + 1, y + 4, 42, 1, DACH_D);
    R(x, y + 6, 2, 30, C.ink); R(x + 42, y + 6, 2, 30, C.ink);
    R(x + 1, y + 6, 1, 30, C.woodLight); R(x + 42, y + 6, 1, 30, C.woodDark);
    R(x + 2, y + 6, 40, 5, C.wood); R(x + 2, y + 6, 40, 1, C.woodLight); R(x + 2, y + 8, 40, 1, C.woodDark);
    R(x + 19, y + 7, 6, 2, night ? C.lightWarm : C.greyLight);
    R(x + 2, y + 11, 40, 1, C.ink);
    // Innenraum (steht ein Auto darin, nur der Streifen über seinem Dach), dann das Rolltor
    if (dh < 24) {
      const iy = y + 12 + dh;
      if (!(o && o._auto)) {
        R(x + 2, iy, 40, y + 36 - iy, INNEN);
        if (iy <= y + 19) R(x + 6, y + 19, 10, 1, INNEN_H);
        if (iy <= y + 15) { R(x + 31, y + 15, 5, 5, C.greyDark); R(x + 32, y + 16, 3, 3, INNEN); }
        R(x + 2, y + 35, 40, 1, INNEN_H);
      } else if (iy < y + 16) R(x + 2, iy, 40, y + 16 - iy, INNEN);
    }
    if (dh > 0) {
      R(x + 2, y + 12, 40, dh, TOR);
      for (let j = y + 14; j < y + 11 + dh; j += 3) R(x + 2, j, 40, 1, TOR_D);
      R(x + 2, y + 12, 40, 1, TOR_H);
      if (dh > 6) R(x + 19, y + 9 + dh, 6, 1, C.greyDark);
      R(x + 2, y + 11 + dh, 40, 1, C.ink);
    } else R(x + 2, y + 12, 40, 1, C.greyDark);
  }

  function drawRad(x, y, w, h, s, S, o) {
    const fi = s.farbe | 0, col = FARBEN[fi] || C.red, d = s.dir < 0 ? -1 : 1;
    const hub = s.fahrt ? Math.floor((S.time || 0) * 8) % 2 : 0;
    rad(fx(x, w, 0, 7, d), y + 5, hub); rad(fx(x, w, 9, 7, d), y + 5, hub);
    R(fx(x, w, 5, 1, d), y + 2, 1, 7, col);
    R(fx(x, w, 5, 7, d), y + 4, 7, 1, col);
    R(fx(x, w, 3, 9, d), y + 8, 9, 1, DUNKEL[fi] || col);
    R(fx(x, w, 11, 1, d), y + 1, 1, 8, col);
    R(fx(x, w, 3, 4, d), y + 1, 4, 1, C.ink);
    R(fx(x, w, 10, 4, d), y, 4, 1, C.ink);
    P(fx(x, w, 13, 1, d), y + 1, C.yellow);
    P(fx(x, w, 7, 1, d), y + 9, C.ink);
  }

  function drawDreirad(x, y, w, h, s, S) {
    const fi = s.farbe | 0, col = FARBEN[fi] || C.yellow, d = s.dir < 0 ? -1 : 1;
    const hub = s.fahrt ? Math.floor((S.time || 0) * 8) % 2 : 0;
    rad(fx(x, w, 5, 7, d), y + 3, hub);
    radKlein(fx(x, w, 0, 4, d), y + 6, hub);
    R(fx(x, w, 2, 6, d), y + 6, 6, 2, col); R(fx(x, w, 2, 6, d), y + 6, 6, 1, HELL[fi] || col);
    R(fx(x, w, 3, 1, d), y + 4, 1, 2, col);
    R(fx(x, w, 1, 4, d), y + 3, 4, 1, C.ink);
    R(fx(x, w, 8, 1, d), y + 1, 1, 3, col);
    R(fx(x, w, 7, 4, d), y, 4, 1, C.ink);
    P(fx(x, w, 10, 1, d), y + 1, C.yellow);
  }

  function drawRoller(x, y, w, h, s) {
    const fi = s.farbe | 0, col = FARBEN[fi] || C.teal, d = s.dir < 0 ? -1 : 1;
    R(fx(x, w, 0, 9, d), y + 10, 9, 2, C.ink); R(fx(x, w, 1, 7, d), y + 10, 7, 1, col);
    radKlein(fx(x, w, 0, 4, d), y + 10, 0); radKlein(fx(x, w, 6, 4, d), y + 10, 1);
    R(fx(x, w, 8, 1, d), y + 1, 1, 9, C.greyDark);
    R(fx(x, w, 6, 4, d), y, 4, 1, C.ink);
    P(fx(x, w, 6, 1, d), y + 1, col); P(fx(x, w, 9, 1, d), y + 1, col);
  }

  function drawBobby(x, y, w, h, s) {
    const fi = s.farbe | 0, col = FARBEN[fi] || C.red, d = s.dir < 0 ? -1 : 1;
    R(fx(x, w, 0, 12, d), y + 3, 12, 5, C.ink); R(fx(x, w, 1, 10, d), y + 2, 10, 1, C.ink);
    R(fx(x, w, 1, 10, d), y + 3, 10, 4, col);
    R(fx(x, w, 2, 4, d), y + 3, 4, 1, DUNKEL[fi] || col);
    R(fx(x, w, 7, 4, d), y + 3, 4, 1, HELL[fi] || col);
    R(fx(x, w, 8, 1, d), y, 1, 3, C.greyDark); R(fx(x, w, 7, 3, d), y, 3, 1, C.ink);
    P(fx(x, w, 10, 1, d), y + 4, C.lightWarm);
    radKlein(fx(x, w, 1, 4, d), y + 6, 0); radKlein(fx(x, w, 7, 4, d), y + 6, 0);
  }

  function drawHalt(x, y, w, h, s, S, o, night) {
    const t = S.time || 0;
    if (s.bus > 0) {
      const b = busLage(s.bus, s.busDir || -1);
      const hub = b.faehrt ? Math.floor(t * 8) % 2 : 0;
      zeichneBus(x - 27 + b.off, y - 2, b.dir, o && o._koepfe, b.tuer, hub, night);
    }
    R(x + 1, y + 21, 8, 2, C.ink); R(x + 2, y + 21, 6, 1, C.woodLight);
    R(x + 2, y + 23, 1, 7, C.woodDark); R(x + 7, y + 23, 1, 7, C.woodDark);
    R(x + 4, y + 7, 2, 23, C.greyDark); R(x + 4, y + 7, 1, 23, C.grey);
    box(x, y, 10, 8, SCHILD);
    R(x + 2, y + 2, 6, 3, BUS); P(x + 3, y + 3, C.glass); P(x + 5, y + 3, C.glass);
    P(x + 3, y + 5, C.ink); P(x + 6, y + 5, C.ink);
  }

  function drawPumpe(x, y, w, h, s) {
    const unten = s.open > 0 ? 3 : 0;
    R(x + 1, y + 11, 8, 1, C.ink);
    R(x + 4, y + 1 + unten, 2, 3, C.greyDark);
    R(x + 1, y + unten, 8, 2, C.ink); R(x + 2, y + unten, 6, 1, C.greyDark);
    box(x + 3, y + 4, 4, 8, C.red); P(x + 4, y + 5, HELL[0]);
    P(x + 4, y + 7, C.white);
    R(x + 7, y + 9, 3, 1, C.greyDark); P(x + 9, y + 8, C.ink);
  }

  function drawWasch(x, y, w, h, s, S) {
    box(x + 1, y + 3, 10, 7, C.blue);
    R(x + 2, y + 4, 8, 1, C.glass);
    R(x + 3, y + 1, 5, 3, C.ink); R(x + 4, y + 1, 3, 2, C.yellow); P(x + 4, y + 1, '#fff3b0');
    R(x + 2, y + 6, 8, 1, HELL[1]);
    const b = Math.floor((S.time || 0) * 2) % 2;
    P(x + (b ? 9 : 8), y + 1 + b, C.white);
    P(x, y + 6, C.green); R(x - 1, y + 7, 2, 2, C.green);
  }

  function drawFarbe(x, y, w, h, s) {
    const fi = s.farbe | 0, col = FARBEN[fi] || C.red;
    R(x + 2, y, 6, 1, C.greyDark); P(x + 1, y + 1, C.greyDark); P(x + 8, y + 1, C.greyDark);
    box(x + 1, y + 2, 8, 8, C.greyLight);
    R(x + 2, y + 3, 6, 1, col);
    R(x + 2, y + 5, 6, 3, col); R(x + 2, y + 5, 6, 1, HELL[fi] || col);
    P(x + 3, y + 4, col);
  }

  // ---------------------------------------------------------------------------
  // HD: Bild je Typ (sprite(o, S, night) → Frame-Name, plan/04 §5.4) und Überlagen (overlay, nach dem Bild).
  // Die draw-Funktionen oben bleiben bis H3 der Rückfall.
  function autoSprite(o, S) {
    const s = o.state, i = fIdx(s.farbe, 0);
    return s.tour > 0 ? anim(N_AUTO_F[i], S.time) : N_AUTO[i];
  }
  function autoOverlay(x, y, w, h, s, S, o, night) {
    const t = S.time || 0;
    const bob = s.tour > 0 ? bobVon(anim(N_AUTO_F[fIdx(s.farbe, 0)], t)) : 0;
    const blink = typeof s.hupT === 'number' && t - s.hupT >= 0 && t - s.hupT < 0.2;
    autoTeile(x, y + h - bob, s.schmutz || 0, s.schaum || 0, s.glanz || 0, o ? sammleKoepfe(S, o) : null, night, blink, t);
  }
  function garageSprite(o) {
    const s = o.state, tor = typeof s.tor === 'number' ? s.tor : (s.on ? 1 : 0);
    return (o._auto ? N_GARAGE_AUTO : N_GARAGE)[Math.round(U.clamp(tor, 0, 1) * 3)];
  }
  // Haltestelle: steht der Bus da, liegt er hinter dem Schild (wie drawHalt) → Bus, dann das Schild noch einmal
  function haltOverlay(x, y, w, h, s, S, o, night) {
    if (!(s.bus > 0)) return;
    const b = busLage(s.bus, s.busDir || -1), t = S.time || 0;
    const kp = o && o._koepfe, bx = x - 27 + b.off;
    if (!busBild(bx, y - 2, b.dir, kp, b.tuer, b.faehrt, night, t)) {
      zeichneBus(Math.round(bx), Math.round(y - 2), b.dir, kp, b.tuer, b.faehrt ? Math.floor(t * 8) % 2 : 0, night);
    }
    spr(N.halt, x, y + h);
  }
  // Kinderfahrzeuge: Farbe, Fahrt (Räder drehen). Blick nach links (s.dir < 0): dasselbe Bild, vom Kern im eigenen
  // Rechteck gespiegelt (type.spriteOpts → flip, hd-int). Die Bilder haben keinen Anker-Slice und sind genau
  // 2 × (w, h) groß, also liegt das gespiegelte Bild dort, wo die alte draw (fx) es hinlegte; der Sitz bleibt gleich.
  function kindSprite(stand, fahrt, def) {
    return function (o, S) {
      const s = o.state, i = fIdx(s.farbe, def);
      return fahrt && s.fahrt ? anim(fahrt[i], S.time) : stand[i];
    };
  }
  const nachLinks = (o) => !!o && !!o.state && o.state.dir < 0;
  const LINKS = Object.freeze({ flip: true });
  const kindLage = (o) => (nachLinks(o) ? LINKS : null);

  // ---------------------------------------------------------------------------
  // Auto: hupen, Insassen, Waschen, Farbe, Spritztour, Fahrt
  function hupen(S, o) {
    const s = o.state, t = S.time || 0;
    if (!(typeof s.hupT === 'number' && t - s.hupT < 0.5 && t >= s.hupT)) ton(S_HUPE, { at: o });
    s.hupT = t;
    s.wiggle = Math.max(s.wiggle || 0, 0.6);
  }

  function insassen(S, o) {
    const out = [];
    for (const c of S.chars) {
      if ((c.mode === 'use' && c.use && c.use.objId === o.id) || (c.mode === 'carried' && c.carrier && c.carrier.id === o.id)) out.push(c);
    }
    for (const p of PS.Pets.list(S)) if (p.mode === 'carried' && p.carrier && p.carrier.id === o.id) out.push(p);
    return out;
  }

  function einschaeumen(S, o, c) {
    const s = o.state, r = rect(o);
    s.schaum = 1;
    ton(S_WASCH, { at: o, volume: 0.7 });
    puff(S, o, PT_SCHAUM, r.x + r.w / 2, r.y + 8, 10, { spread: 16, vy: -12, life: 1.4 });
    if (c) { freude(S, c, 'verspielt', 2); spass(c, 5); }
  }

  function abspuelen(S, o, c) {
    const s = o.state, r = rect(o);
    const warSchmutzig = s.schaum > 0 || s.schmutz > 0.25;
    s.schaum = 0;
    s.schmutz = 0;
    s.glanz = 5;
    ton(S_WASCH, { at: o });
    puff(S, o, PT_TROPFEN, r.x + r.w / 2, r.y + 2, 10, { spread: 18, vy: -30, g: 160, life: 1, floor: r.y + r.h });
    puff(S, o, 'sparkle', r.x + r.w / 2, r.y + 4, 6, { spread: 16 });
    later(S, 0.7, S_HUPE, { at: o, pitch: 1.15 });
    later(S, 0.9, 'sparkle', { at: o });
    if (warSchmutzig) {
      ext(S).waeschen++;
      if (c) freude(S, c, 'stolz', 2);
      PS.emit(ID + ':gewaschen', { S, o });
    }
  }

  function umfaerben(S, o, fi) {
    const s = o.state, r = rect(o);
    s.farbe = ((fi | 0) % FARBEN.length + FARBEN.length) % FARBEN.length;
    ton('paint', { at: o });
    later(S, 0.35, 'sparkle', { at: o });
    puff(S, o, PT_FARBE, r.x + r.w / 2, r.y + 6, 8, { spread: 16, vy: -24, g: 120, life: 1, floor: r.y + r.h, color: FARBEN[s.farbe] });
    puff(S, o, 'sparkle', r.x + r.w / 2, r.y + 2, 5, { spread: 14, color: HELL[s.farbe] });
  }

  function spritztour(S, o, fromUser) {
    const s = o.state;
    if (s.tour > 0) return false;
    s.tour = TOUR;
    s.abgasT = 0;
    ton(S_MOTOR, { at: o });
    hupen(S, o);
    const mit = insassen(S, o);
    for (const c of mit) freude(S, c, 'aufgeregt', 2);
    if (fromUser && mit.length) zwischenspiel(S, { art: 'auto', farbe: s.farbe | 0, koepfe: koepfeAus(mit), ziel: null });
    return true;
  }

  // Wo parkt das Auto am Ziel? In einer eigenen Garage dort, sonst am entry (Kern).
  function parkplatz(S, to) {
    for (const g of S.objects) if (g.type === T_GARAGE && locOf(g) === to && !g.held) return g.id;
    return null;
  }

  /** Orte, in die man von `von` aus fahren kann: Hauptorte anderer Gruppen, nach order. */
  function ziele(S, von) {
    const g0 = gruppe(von || PS.Loc.home);
    return PS.Loc.list({ groups: true }).filter((id) => id !== g0);
  }

  // Köpfe fürs Zwischenspiel: Erwachsene vorne am Steuer, Kinder hinten (03 §2.8)
  function koepfeAus(list) {
    const out = [];
    for (let pass = 0; pass < 2; pass++) {
      for (const e of list) {
        if (out.length >= 4 || !e.look || !istFigur(e) || !!KLEIN[stageOf(e)] !== (pass === 1)) continue;
        const k = { an: false, skin: '', hair: '', klein: false };
        kopfVon(k, e);
        out.push(k);
      }
    }
    while (out.length < 4) out.push({ an: false, skin: '', hair: '', klein: false });
    return out;
  }
  const istFigur = (e) => !!e.voice;

  /**
   * Autofahrt: alle Insassen (und dazu, wer in `dazu` steht) reisen gemeinsam, das Auto fährt mit (moveVia)
   * und parkt am Ziel. @returns {boolean} losgefahren
   */
  function autoFahrt(S, o, to, opts, dazu) {
    opts = opts || {};
    if (!o || o.type !== T_AUTO || o.held || o.travel || typeof to !== 'string') return false;
    const mit = insassen(S, o);
    for (const e of dazu || []) if (mit.indexOf(e) < 0) mit.push(e);
    if (!mit.length || !PS.Loc.get(to) || gruppe(to) === gruppe(locOf(o))) return false;
    const ids = [], getragen = [];
    for (const e of mit) {
      if (e.mode === 'carried' && PS.Sim.detach(S, e)) getragen.push(e);
      ids.push(e.id);
    }
    const ok = PS.Sim.travelGroup(S, ids, to, {
      via: o.id, moveVia: true, arriveAt: parkplatz(S, to), dur: FAHRZEIT, fromUser: !!opts.fromUser,
    });
    if (!ok) {
      for (const e of getragen) PS.Sim.attach(S, e, o, {});
      return false;
    }
    const d = ext(S);
    d.fahrten++;
    d.letztesZiel = to;
    ton(S_MOTOR, { at: o });
    later(S, 0.4, S_HUPE, { at: o, volume: 0.7 });
    for (const e of mit) freude(S, e, 'aufgeregt', 3);
    if (opts.fromUser) zwischenspiel(S, { art: 'auto', farbe: o.state.farbe | 0, koepfe: koepfeAus(mit), ziel: to });
    PS.emit(ID + ':losgefahren', { S, o, to, ids });
    return true;
  }

  // Familienausflug für andere Packs (strand, grosseltern …): Figuren-ids → nächstes freies Auto im Ort der
  // ersten Figur. Mindestens ein Erwachsener fährt mit (03: kein Kind am Steuer); alle müssen dort sein.
  function familienFahrt(S, ids, to, opts) {
    const list = [];
    for (const id of ids) { const c = findChar(S, id); if (c && list.indexOf(c) < 0) list.push(c); }
    if (!list.length || !list.some((c) => ERWACHSEN[stageOf(c)])) return false;
    const loc = locOf(list[0]);
    if (list.some((c) => locOf(c) !== loc || c.mode === 'travel' || c.mode === 'held')) return false;
    let best = null, bd = Infinity;
    for (const o of S.objects) {
      if (o.type !== T_AUTO || o.held || o.travel || locOf(o) !== loc) continue;
      const frei = 4 - insassen(S, o).filter((e) => list.indexOf(e) < 0).length;
      const d = Math.abs(o.x - list[0].x) + (o.level === list[0].level ? 0 : 1000);
      if (frei >= list.length && d < bd) { bd = d; best = o; }
    }
    return !!best && autoFahrt(S, best, to, opts, list);
  }

  // ---------------------------------------------------------------------------
  // Bildtafel mit Fahrzielen (Kern-Widget, nur antippen)
  function zielTafel(S, o, art) {
    const list = ziele(S, locOf(o));
    if (!list.length) return false;
    const oid = o.id, items = [];
    if (art === 'auto') {
      items.push({ id: 'spritztour', draw: kachelTour, tap(S2) {
        PS.UI.panel.close();
        const ob = findObj(S2, oid);
        if (ob) spritztour(S2, ob, true);
      } });
    }
    for (const id of list) {
      items.push({ id, draw(A2, x, y, w, h) { kachelOrt(A2, x, y, w, h, id); }, tap(S2) {
        PS.UI.panel.close();
        const ob = findObj(S2, oid);
        if (!ob) return;
        if (art === 'bus') { ob.state.ziel = id; ton('pop'); return; }
        if (!autoFahrt(S2, ob, id, { fromUser: true })) spritztour(S2, ob, true);
      } });
    }
    return !!PS.UI.panel.open({ id: ID + ':ziele', pack: ID, tabs: [{ icon: art === 'bus' ? IC_BUS : IC_AUTO, items }] });
  }

  const HAUS = { rows: ['...r...', '..rrr..', '.rrrrr.', '.wwwww.', '.wbwbw.', '.wwbww.', '.wwbww.'],
    pal: { r: C.roof, w: C.wallOut, b: C.woodDark } };
  function ortsSymbol(id) {
    const L = PS.Loc.get(id);
    return (L && A.iconDef(L.icon)) || HAUS;   // Name oder { rows, pal }
  }
  function kachelRahmen(A2, x, y, w, h) {
    A2.R(x, y, w, h, C.ink);
    A2.R(x + 1, y + 1, w - 2, h - 2, A2.theme('himmelUnten', C.skyDayBot));
    A2.R(x + 1, y + h - 13, w - 2, 12, A2.theme('gras', C.grass));
    A2.R(x + 1, y + h - 9, w - 2, 5, STRASSE);
    A2.R(x + 4, y + h - 7, 6, 1, C.white); A2.R(x + 20, y + h - 7, 6, 1, C.white); A2.R(x + 36, y + h - 7, 6, 1, C.white);
  }
  // Ortssymbol: wie auf der Landkarte das HD-Bild ui.ort.<id> (hd-8: auch die Freizeit-Orte), sonst icon.<L.icon> über
  // A.icon, sonst die 7×7-Karte (Name, { rows, pal } oder Häuschen)
  function ortsIcon(A2, id, x, y) {
    const L = PS.Loc.get(id);
    if (id !== PS.Loc.home && A.uiIcon && hat('ui.ort.' + id)) { A.uiIcon('ui.ort.' + id, x, y); return; }
    if (L && typeof L.icon === 'string' && hat('icon.' + L.icon)) { A2.icon(L.icon, x, y); return; }
    const ic = ortsSymbol(id);
    A2.map(x, y, ic.rows, ic.pal);
  }
  function kachelOrt(A2, x, y, w, h, id) {
    kachelRahmen(A2, x, y, w, h);
    const cx = x + (w >> 1);
    A2.R(cx - 1, y + 16, 2, h - 26, C.greyDark);
    A2.box(cx - 7, y + 4, 15, 13, C.white);
    ortsIcon(A2, id, cx - 3, y + 7);
    // kleines Auto unterwegs
    A2.R(x + 6, y + h - 14, 12, 4, C.red); A2.R(x + 9, y + h - 16, 6, 2, C.red); A2.R(x + 10, y + h - 15, 4, 1, C.glass);
    A2.R(x + 7, y + h - 10, 2, 2, C.ink); A2.R(x + 15, y + h - 10, 2, 2, C.ink);
  }
  function kachelTour(A2, x, y, w, h) {
    kachelRahmen(A2, x, y, w, h);
    const cx = x + (w >> 1);
    A2.map(cx - 3, y + 10, HAUS.rows, HAUS.pal);
    // Kreis aus Punkten ums Haus (Spritztour)
    for (let i = 0; i < 12; i++) A2.P(cx + KREIS[i * 2], y + 13 + KREIS[i * 2 + 1], C.green);
  }
  const KREIS = [0, -9, 5, -8, 8, -4, 9, 1, 7, 6, 3, 9, -2, 9, -6, 7, -9, 2, -9, -3, -7, -7, -3, -9];

  // ---------------------------------------------------------------------------
  // Fahrt-Zwischenspiel (UI-Modus, 3 s, blocksWorld): Landschaft zieht vorbei, Fahrzeug hüpft
  let szene = null;
  function zwischenspiel(S, info) {
    if (szene) return true;
    szene = { t: 0, art: info.art, farbe: info.farbe | 0, koepfe: info.koepfe || null, ziel: info.ziel || null, hupe: false, tipp: -1 };
    if (!PS.UI.pushMode(MODUS)) { szene = null; return false; }
    return true;
  }
  function szeneEnde() {
    if (!szene) return;
    szene = null;
    if (PS.UI.mode() === MODUS) PS.UI.popMode();
  }
  function szeneTick(dt) {
    if (!szene) return;
    szene.t += dt;
    if (!szene.hupe && szene.t > 1.5) { szene.hupe = true; ton(szene.art === 'bus' ? S_GONG : S_HUPE, { volume: 0.6 }); }
    if (szene.t >= FAHRZEIT) szeneEnde();
  }

  function zeichneSzene(A2, S, V, sz) {
    const W = Math.round((V && (V.viewW || V.W)) || 352), H = Math.round((V && V.H) || 216);
    const t = sz.t, nacht = PS.Sim.daylight(S.clock) < 0.5;
    const hy = Math.round(H * 0.52), ry = Math.round(H * 0.7);
    A2.R(0, 0, W, hy, nacht ? C.skyNightTop : A2.theme('himmelOben', C.skyDayTop));
    A2.R(0, hy >> 1, W, hy - (hy >> 1), nacht ? C.skyNightBot : A2.theme('himmelUnten', C.skyDayBot));
    if (nacht) for (let i = 0; i < 6; i++) A2.P((i * 61 + 17) % W, 8 + ((i * 23) % (hy >> 1)), C.white);
    // ferne Hügel (20 px/s) und Wiese; HD: Bild szene.huegel(.nacht), 64×18 logisch, unten auf dem Horizont
    const huegel = nacht ? HUEGEL_N : HUEGEL, hName = nacht ? N.huegelNacht : N.huegel, hBild = hat(hName);
    const o1 = Math.floor(t * 20) % 90;
    for (let x0 = -o1 - 90; x0 < W + 90; x0 += 90) {
      if (hBild) { spr(hName, x0, hy); continue; }
      A2.R(x0, hy - 8, 64, 8, huegel); A2.R(x0 + 10, hy - 14, 44, 6, huegel); A2.R(x0 + 22, hy - 18, 20, 4, huegel);
    }
    A2.R(0, hy, W, ry - hy, A2.theme('gras', C.grass));
    // nahe Bäume (60 px/s); HD: szene.baum (10×21 logisch), Laub in der Themenfarbe umgefärbt
    const laub = A2.theme('laub', C.green), bBild = hat(N.baum);
    const o2 = Math.floor(t * 60) % 70;
    if (bBild) OPT_BAUM.pal = baumPal(laub);
    for (let x0 = -o2; x0 < W + 70; x0 += 70) {
      if (bBild) { PS.Sprites.draw(A2.g(), N.baum, x0, ry, OPT_BAUM); continue; }
      A2.R(x0 + 4, ry - 9, 2, 9, C.woodDark); A2.R(x0, ry - 19, 10, 10, laub); A2.R(x0 + 2, ry - 21, 6, 2, laub);
    }
    // Straße mit Mittelstreifen
    A2.R(0, ry, W, 14, STRASSE); A2.R(0, ry, W, 1, STRASSE_H);
    const o3 = Math.floor(t * 60) % 24;
    for (let x0 = -o3; x0 < W; x0 += 24) A2.R(x0, ry + 7, 10, 1, C.white);
    A2.R(0, ry + 14, W, H - ry - 14, A2.theme('grasDunkel', C.grassDark));
    // Ziel-Schild kommt in Sicht (HD: szene.schild, 15×29 logisch ab sx − 1)
    if (t > 1.2) {
      const sx = W - Math.round((t - 1.2) * 50);
      if (hat(N.schild)) spr(N.schild, sx - 1, ry);
      else {
        A2.R(sx + 5, ry - 14, 2, 14, C.greyDark);
        A2.box(sx - 1, ry - 29, 15, 15, C.white);
      }
      if (sz.ziel) ortsIcon(A2, sz.ziel, sx + 3, ry - 25);
      else if (hat('icon.' + IC_TOUR)) A2.icon(IC_TOUR, sx + 3, ry - 25);      // Spritztour: Haus im Kreis
      else A2.map(sx + 3, ry - 25, HAUS.rows, HAUS.pal);
    }
    // Fahrzeug mit Abgaswölkchen
    const bob = Math.floor(t * 6) % 2, hub = Math.floor(t * 8) % 2;
    if (sz.art === 'bus') {
      const bx = (W >> 1) - 32;
      if (!busBild(bx, ry + 10 - 32, 1, sz.koepfe, false, true, nacht, t)) zeichneBus(bx, ry + 10 - 32, 1, sz.koepfe, false, hub, nacht);
      wolken(A2, bx - 2, ry + 4, t);
    } else {
      const cx = (W >> 1) - 20, fi = fIdx(sz.farbe, 0), name = anim(N_AUTO_F[fi], t);
      if (hat(name)) {
        const yb = ry + 10, kb = bobVon(name);
        spr(name, cx, yb);
        autoTeile(cx, yb - kb, 0, 0, 0, sz.koepfe, nacht, false, t);
      } else zeichneAuto(cx, ry + 10 - 20, sz.farbe, 0, 0, 0, sz.koepfe, bob, hub, nacht, false, t);
      wolken(A2, cx - 2, ry + 4, t);
    }
  }
  // Abgaswölkchen (HD: p.fahrzeuge:abgas.0/.1, das breitere in der zweiten Hälfte)
  function wolken(A2, x, y, t) {
    const bild = hat(N_ABGAS0);
    for (let k = 0; k < 3; k++) {
      const a = (t * 1.6 + k / 3) % 1;
      const s = a > 0.5 ? 3 : 2;
      if (bild) spr(a > 0.5 ? N_ABGAS1 : N_ABGAS0, x - Math.round(a * 16), y - Math.round(a * 7));
      else A2.R(x - Math.round(a * 16), y - Math.round(a * 7), s, s, ABGAS);
    }
  }
  const N_ABGAS0 = N.abgas + '.0', N_ABGAS1 = N.abgas + '.1';
  // Baum der Fahrt-Szene in der Laubfarbe des Themas (Herbst, Winter): grüne Rampe des Bildes → Rampe von laub
  const OPT_BAUM = { flip: false, anchor: null, pal: null, alpha: null };
  const GRUEN = ['#2c6648', '#459458', '#6cc46a', '#9ee08a', '#d6f6b4'];
  let baumFuer = null, baumKey = null;
  function baumPal(laub) {
    if (laub === baumFuer) return baumKey;
    baumFuer = laub;
    const Sp = PS.Sprites;
    baumKey = laub && String(laub).toLowerCase() !== GRUEN[2] ? Sp.recolor(N.baum, Sp.rampMap(GRUEN, Sp.ramp(laub))) || null : null;
    return baumKey;
  }

  // ---------------------------------------------------------------------------
  // Garage: Tor, steht ein Auto darin?
  function garagenCheck(S) {
    const cars = [], gars = [];
    for (const o of S.objects) {
      if (o.type === T_AUTO) { o._inGarage = o._parkt = false; cars.push(o); } else if (o.type === T_GARAGE) { o._auto = false; gars.push(o); }
    }
    for (const g of gars) {
      if (g.held) continue;
      for (const car of cars) {
        if (car.held || car.travel || locOf(car) !== locOf(g) || car.level !== g.level) continue;
        const cx = car.x + 20;
        if (cx >= g.x + 2 && cx <= g.x + 42) {
          g._auto = car._parkt = true;
          if (!(g.state.on || g.state.tor > 0.5)) car._inGarage = true;
        }
      }
    }
  }

  // Treffer auf der Garage: Steht bei offenem Tor ein Auto darin, gehört seine Fläche dem Auto (Tippen hupt oder
  // öffnet die Zieltafel, Ziehen fasst die Insassen), statt das Tor zu schließen
  function garageHit(o, x, y, r) {
    if (x < r.x - 2 || x > r.x + r.w + 2 || y < r.y - 2 || y > r.y + r.h + 2) return false;
    const S = PS.state;
    if (!(o.state.on || o.state.tor > 0.5) || !S || !Array.isArray(S.objects)) return true;
    for (const car of S.objects) {
      if (car.type !== T_AUTO || car.held || car.travel || locOf(car) !== locOf(o) || car.level !== o.level) continue;
      if (car.x + 20 < o.x + 2 || car.x + 20 > o.x + 42) continue;
      const k = PS.Loc.of(car).objRect(car);
      if (x >= k.x - 2 && x <= k.x + k.w + 2 && y >= k.y - 2 && y <= k.y + k.h + 2) return false;
    }
    return true;
  }

  function torTippen(S, o) {
    const s = o.state;
    s.on = !s.on;
    ton(S_TOR, { at: o });
    garagenCheck(S);
    if (s.on && o._auto) later(S, 0.9, S_HUPE, { at: o, pitch: 1.1, volume: 0.8 });
  }

  // ---------------------------------------------------------------------------
  // Kinderfahrzeuge: hin und her fahren (use.tick), Startplatz merken
  function startFahrt(S, c, o) {
    const s = o.state;
    s.x0 = o.x;
    s.fahrt = true;
    if (s.dir !== -1 && s.dir !== 1) s.dir = 1;
    c.dir = s.dir;
  }
  function radTick(S, c, o, dt) {
    const s = o.state, t = typeOf(o), L = PS.Loc.of(o);
    if (!t || !(dt > 0)) return;
    if (typeof s.x0 !== 'number') startFahrt(S, c, o);
    const slot = t.use.slots[0];
    let d = s.dir < 0 ? -1 : 1;
    const nx = o.x + d * TUNE.tempoRad * dt;
    const r0 = L.roomAt(o.level, s.x0 + t.w / 2), r1 = L.roomAt(o.level, nx + (d > 0 ? t.w : 0));
    const frei = nx >= Math.max(0, s.x0 - RAD_WEG) && nx <= Math.min(L.width - t.w, s.x0 + RAD_WEG) &&
      L.clampX(o.level, nx + slot) === nx + slot && (r0 ? r0.id : null) === (r1 ? r1.id : null);
    if (frei) o.x = nx;
    else { d = -d; s.dir = d; }
    c.x = o.x + slot;
    c.dir = d;
    s.klingelT = (s.klingelT || 0) + dt;
    if (s.klingelT > 3.2) {
      s.klingelT = 0;
      if (o.type !== T_ROLLER && U.chance(0.35)) ton(o.type === T_BOBBY ? S_TROETE : S_KLINGEL, { at: o, volume: 0.6, pitch: U.rand(0.95, 1.05) });
    }
  }
  function stopFahrt(S, c, o, interrupted) {
    const s = o.state, t = typeOf(o), L = PS.Loc.of(o);
    // ganz im Zimmer abstellen wie beim Laden (L.placeX): sonst rückt Runden es über eine Wand, und Hin und zurück
    // des Spielstands verschiebt es um 1 px (Dauertest hd-7, Bobbycar 181 → 180)
    o.x = t && L && typeof L.placeX === 'function' ? L.placeX(o.level, Math.round(o.x), t.w) : Math.round(o.x);
    s.x0 = null;
    s.fahrt = false;
    s.klingelT = 0;
    if (!interrupted) freude(S, c, 'verspielt', 2);
  }
  // Wo sitzt die Figur (Posen-anchor, 02 §4.5)? Geteiltes Objekt, keine Allokation.
  const ANKER = { x: 0, y: 0 };
  function reitPunkt(S, c, o) {
    const t = typeOf(o);
    if (!t || !t.use) return null;
    ANKER.x = o.x + t.use.slots[0];
    ANKER.y = PS.Loc.of(o).floorY(o.level) - (t.use.sitY || 0);
    return ANKER;
  }
  function draussenLust(S) {
    const w = PS.Env.weather(S);
    if (PS.Sim.daylight(S.clock) < 0.5) return 0.15;
    if (w === 'regen' || w === 'schnee') return 0.3;
    return PS.Cal.season(S) === 'winter' ? 0.7 : 1.2;
  }

  // ---------------------------------------------------------------------------
  // Bus
  const LAGE = { off: 0, dir: -1, tuer: false, faehrt: false };
  function busLage(t, kommtVon) {
    const sd = kommtVon > 0 ? 1 : -1;
    LAGE.dir = -sd;
    LAGE.tuer = t >= BUS_DA + 0.2 && t < BUS_AB - 0.3;
    LAGE.faehrt = t < BUS_DA || t >= BUS_AB;
    if (t < BUS_DA) { const u = 1 - t / BUS_DA; LAGE.off = Math.round(sd * BUS_STRECKE * u * u); } else if (t < BUS_AB) LAGE.off = 0;
    else { const u = (t - BUS_AB) / (BUS_WEG - BUS_AB); LAGE.off = -Math.round(sd * BUS_STRECKE * u * u); }
    return LAGE;
  }
  function busRufen(S, o) {
    const s = o.state;
    if (s.bus > 0) return false;
    const L = PS.Loc.of(o), r = rect(o);
    s.busDir = L.isOutdoor(r.x + 90, r.y + 10) ? 1 : -1;
    s.bus = 0.001;
    s.eingestiegen = false;
    o._koepfe = null;
    ton(S_MOTOR, { at: o, volume: 0.8 });
    return true;
  }
  function busZiel(S, o) {
    const list = ziele(S, locOf(o));
    if (typeof o.state.ziel === 'string' && list.indexOf(o.state.ziel) >= 0) return o.state.ziel;
    for (const b of BUSZIELE) if (list.indexOf(b) >= 0) return b;
    return list.length ? list[0] : null;
  }
  function wartenAuf(S, o, c, vomKind) {
    const s = o.state;
    if (!Array.isArray(s.wartend)) s.wartend = [];
    if (s.wartend.indexOf(c.id) < 0 && s.wartend.length < 4) s.wartend.push(c.id);
    if (vomKind) s.vomKind = true;
    busRufen(S, o);
    if (vomKind && ziele(S, locOf(o)).length > 1) zielTafel(S, o, 'bus');
  }
  function einsteigen(S, o) {
    const s = o.state, ids = [], mit = [];
    const ziel = busZiel(S, o);
    for (const id of s.wartend || []) {
      const c = findChar(S, id);
      if (!c || locOf(c) !== locOf(o) || c.mode === 'held' || c.mode === 'travel' || Math.abs(c.x - (o.x + 5)) > 40) continue;
      ids.push(id);
      mit.push(c);
    }
    s.wartend = [];
    // alle, die sonst noch auf der Bank warten, winken dem Bus
    for (const c of S.chars) {
      if (c.mode === 'use' && c.use && c.use.objId === o.id && ids.indexOf(c.id) < 0) winken(c);
    }
    if (!ids.length || !ziel) { for (const c of mit) winken(c); return false; }
    const ok = PS.Sim.travelGroup(S, ids, ziel, { via: o.id, dur: FAHRZEIT + 1, fromUser: !!s.vomKind });
    if (!ok) { for (const c of mit) winken(c); return false; }
    o._koepfe = koepfeAus(mit);
    const d = ext(S);
    d.fahrten++;
    d.letztesZiel = ziel;
    for (const c of mit) freude(S, c, 'aufgeregt', 2);
    if (s.vomKind) zwischenspiel(S, { art: 'bus', farbe: 0, koepfe: o._koepfe, ziel });
    s.vomKind = false;
    PS.emit(ID + ':losgefahren', { S, o, to: ziel, ids });
    return true;
  }
  function busTick(S, o, dt) {
    const s = o.state;
    if (!(s.bus > 0)) return;
    const t0 = s.bus, t1 = t0 + dt;
    s.bus = t1;
    if (t0 < BUS_DA && t1 >= BUS_DA) { ton(S_GONG, { at: o }); later(S, 0.25, S_TUER, { at: o, pitch: 1.2, volume: 0.6 }); }
    if (!s.eingestiegen && t1 >= BUS_EIN) { s.eingestiegen = true; einsteigen(S, o); }
    if (t0 < BUS_AB && t1 >= BUS_AB) { ton(S_MOTOR, { at: o, volume: 0.8 }); later(S, 0.3, S_HUPE, { at: o, pitch: 0.85, volume: 0.6 }); }
    if (t1 >= BUS_WEG) { s.bus = 0; s.eingestiegen = false; o._koepfe = null; }
  }

  // ---------------------------------------------------------------------------
  // Heimfahrt: Ein Auto, das allein an einem fremden Ort steht (niemand da, nicht angezeigt), fährt heim.
  function autoHeim(S, o) {
    const heim = typeof o.state.heim === 'string' && PS.Loc.get(o.state.heim) ? o.state.heim : PS.Loc.home;
    const L = PS.Loc.get(heim);
    if (!L) return false;
    const from = locOf(o), t = typeOf(o);
    let x = null, level = L.entry ? L.entry.level : 0;
    for (const g of S.objects) if (g.type === T_GARAGE && locOf(g) === heim && !g.held) { x = g.x + 2; level = g.level; break; }
    if (x == null) x = (L.entry ? L.entry.x : 8) + 4;
    x = U.clamp(Math.round(x), 0, Math.max(0, L.width - t.w));
    o._allein = 0;
    if (typeof PS.World.moveObject === 'function') {
      PS.World.moveObject(S, o.id, { loc: heim, level, x, reason: ID + ':heim' });
      return locOf(o) === heim;
    }
    o.loc = heim;                                   // core-v2 ohne moveObject (kommt mit der Kernpflege, K7)
    o.level = level;
    o.x = x;
    PS.emit('objectMoved', { S, o, reason: ID + ':heim', from });
    return true;
  }
  function heimkehr(S, o) {
    const heim = typeof o.state.heim === 'string' ? o.state.heim : PS.Loc.home;
    const loc = locOf(o);
    if (o.held || o.travel || gruppe(loc) === gruppe(heim)) { o._allein = 0; return; }
    for (const c of S.chars) if (locOf(c) === loc && c.mode !== 'travel') { o._allein = 0; return; }
    if (S._viewLoc && PS.Sim.isVisible(S, loc)) return;
    o._allein = (o._allein || 0) + 1;
    if (o._allein >= 30) autoHeim(S, o);
  }

  // ---------------------------------------------------------------------------
  // Spielstand S.ext.fahrzeuge (auch Initialisierer)
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const n = (v) => { const x = Number(v); return isFinite(x) ? U.clamp(Math.floor(x), 0, 1e6) : 0; };
    const z = typeof d.letztesZiel === 'string' && /^[a-z][a-z0-9:-]{0,40}$/.test(d.letztesZiel) ? d.letztesZiel : null;
    return { fahrten: n(d.fahrten), waeschen: n(d.waeschen), letztesZiel: z };
  }

  // ---------------------------------------------------------------------------
  const ARME_HOCH = [1, 1], ARME_A = [1, 0], ARME_B = [0, 1], ARME_UNTEN = [0, 0];
  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const GROSS = ['kind', 'teen', 'erwachsen', 'senior'];

  // Kinderfahrzeug: Figur daraufziehen → fährt hin und her (use.tick)
  // HD: sprite = kindSprite(...) in beide Richtungen, spriteOpts spiegelt nach links; draw bleibt Rückfall (Bild lädt noch)
  function kinderfahrzeug(w, h, place, farbe, draw, sprite, tap, use, extra) {
    return Object.assign({ w, h, movable: true, layer: PS.LAYER.SMALL, place, state: { farbe, dir: 1 }, persist: ['farbe', 'dir'],
      resetOnLoad: { fahrt: false }, draw, sprite, spriteOpts: kindLage, tap,
      use: Object.assign({ ads: { fun: 12 }, dur: 8, pose: P_RAD, appeal: draussenLust,
        start: startFahrt, tick: radTick, end: stopFahrt }, use) }, extra);
  }

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Fahrzeuge', canDisable: true,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['fahrzeuge:szene'],
    requires: ['grundhaus'], optional: ['geld'],

    types: {
      [T_GARAGE]: {
        w: 44, h: 36, movable: true, layer: PS.LAYER.SMALL, place: 'aussen',
        state: { on: true, tor: 1 }, persist: ['on'], tags: ['fahrzeuge', 'garage'],
        catalog: { group: 'draussen', order: 70, price: 6 },
        draw: drawGarage, sprite: garageSprite, glowSprite: N.garageLicht,   // Lampe im Sturz leuchtet nachts
        hit: garageHit,
        tap(S, o) { torTippen(S, o); },
        tick(S, o, dt) {
          const s = o.state, ziel = s.on ? 1 : 0;
          if (typeof s.tor !== 'number') s.tor = ziel;
          if (s.tor !== ziel) s.tor = U.approach(s.tor, ziel, dt * 1.25);
        },
      },
      [T_AUTO]: {
        w: 40, h: 20, movable: true, layer: PS.LAYER.FURN, place: 'aussen',
        state: { farbe: 0, schmutz: 0, schaum: 0, glanz: 0, tour: 0, heim: 'zuhause' },
        persist: ['farbe', 'schmutz', 'schaum', 'heim'], resetOnLoad: { tour: 0, glanz: 0 },
        tags: ['fahrzeuge', 'fahrzeug', 'auto'],
        catalog: { group: 'draussen', order: 72, price: 8 },
        seats: [{ dx: 23, dy: -8 }, { dx: 14, dy: -8 }, { dx: 20, dy: -8 }, { dx: 11, dy: -8 }],
        draw: drawAuto, sprite: autoSprite, overlay: autoOverlay,
        tap(S, o) {
          if (o.state.schaum > 0) { abspuelen(S, o, null); return; }
          hupen(S, o);
          if (insassen(S, o).length && !zielTafel(S, o, 'auto')) spritztour(S, o, true);
        },
        receive(S, o, c) {
          if (c.item === I_SCHWAMM) { einschaeumen(S, o, c); absetzen(S, c, o, -4); return true; }
          if (c.item === I_FARBE) {
            umfaerben(S, o, (o.state.farbe | 0) + 1);
            PS.Sim.take(S, c);
            freude(S, c, 'stolz', 2);
            absetzen(S, c, o, -4);
            return true;
          }
          return false;
        },
        use: {
          ads: { fun: 5 }, dur: 20, pose: P_AUTO, slots: [23, 14, 20, 11], sitY: 4, stages: ALLE, sfx: S_TUER, endSfx: S_TUER,
          appeal(S) { return PS.Sim.daylight(S.clock) < 0.5 ? 0.1 : 0.3; },
        },
        tick(S, o, dt) {
          const s = o.state;
          if (s.glanz > 0) s.glanz = Math.max(0, s.glanz - dt);
          if (!(s.tour > 0)) return;
          s.tour -= dt;
          s.abgasT = (s.abgasT || 0) + dt;
          if (s.abgasT > 0.35) {
            s.abgasT = 0;
            puff(S, o, PT_ABGAS, o.x - 1, PS.Loc.of(o).floorY(o.level) - 5, 1, { vx: -10, vy: -8, life: 1.1 });
          }
          if (s.tour <= 0) {
            s.tour = 0;
            hupen(S, o);
            const r = rect(o);
            puff(S, o, 'sparkle', r.x + r.w / 2, r.y + 2, 6, { spread: 16 });
            for (const c of insassen(S, o)) spass(c, 8);
          }
        },
      },
      [T_RAD]: kinderfahrzeug(16, 12, 'aussen', 0, drawRad, kindSprite(N_RAD, N_RAD_F, 0), (S, o) => { o.state.wiggle = 0.5; ton(S_KLINGEL, { at: o }); },
        { slots: [8], sitY: 7, stages: GROSS, sfx: S_KLINGEL },
        { tags: ['fahrzeuge', 'fahrzeug', 'rad', 'spielzeug', 'skill:sport'], skill: 'sport', catalog: { group: 'spielen', order: 60 } }),
      [T_DREIRAD]: kinderfahrzeug(12, 10, 'beides', 2, drawDreirad, kindSprite(N_DREI, N_DREI_F, 2), (S, o) => { o.state.wiggle = 0.5; ton(S_KLINGEL, { at: o, pitch: 1.2 }); },
        { slots: [5], sitY: 5, stages: ['kleinkind', 'kind'], sfx: S_KLINGEL },
        { tags: ['fahrzeuge', 'fahrzeug', 'rad', 'spielzeug'], catalog: { group: 'spielen', order: 61 } }),
      [T_ROLLER]: kinderfahrzeug(10, 14, 'aussen', 3, drawRoller, kindSprite(N_ROLLER, null, 3), (S, o, r) => {
        o.state.dir = o.state.dir < 0 ? 1 : -1;
        o.state.wiggle = 0.8;
        ton('pop', { at: o });
        puff(S, o, 'star', r.cx, r.y, 1, { vy: -16 });
      }, { ads: { fun: 11 }, pose: P_ROLLER, slots: [5], sitY: 1, stages: ['kind', 'teen'] },
      { tags: ['fahrzeuge', 'fahrzeug', 'spielzeug', 'skill:sport'], skill: 'sport', catalog: { group: 'spielen', order: 62, price: 4 } }),
      [T_BOBBY]: kinderfahrzeug(12, 10, 'beides', 0, drawBobby, kindSprite(N_BOBBY, null, 0), (S, o) => { o.state.wiggle = 0.6; ton(S_TROETE, { at: o }); },
        { slots: [5], sitY: 4, stages: ['kleinkind', 'kind'], sfx: S_TROETE },
        { tags: ['fahrzeuge', 'fahrzeug', 'spielzeug'], catalog: { group: 'spielen', order: 63, price: 5 } }),
      [T_HALT]: {
        w: 10, h: 30, movable: true, layer: PS.LAYER.TALL, place: 'aussen',
        state: { bus: 0, busDir: -1, wartend: null, ziel: null, eingestiegen: false, vomKind: false },
        persist: ['ziel'], resetOnLoad: { bus: 0, wartend: null, eingestiegen: false, vomKind: false },
        tags: ['fahrzeuge', 'haltestelle', 'bus'],
        catalog: { group: 'draussen', order: 74 },
        draw: drawHalt, sprite: N.halt, overlay: haltOverlay,
        tap(S, o) {
          if (!busRufen(S, o)) ton(S_GONG, { at: o, volume: 0.6 });
          o.state.wiggle = 0.4;
          if (o.state.wartend && o.state.wartend.length && ziele(S, locOf(o)).length > 1) zielTafel(S, o, 'bus');
        },
        receive(S, o, c) {
          if (!c.voice) return false;
          absetzen(S, c, o, 5 + ((o.state.wartend && o.state.wartend.length) || 0) * 6);
          wartenAuf(S, o, c, true);
          ton('pop', { at: o });
          return true;
        },
        use: {
          ads: { fun: 2, energy: 2 }, dur: 6, pose: P_WARTEN, slots: [5], sitY: 7, stages: ALLE,
          appeal() { return 0.15; },
          start(S, c, o) {
            if (S.selectedId === c.id) wartenAuf(S, o, c, true);
            else busRufen(S, o);
          },
        },
        tick: busTick,
      },
      [T_PUMPE]: {
        w: 10, h: 12, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        state: {}, tags: ['fahrzeuge', 'werkzeug'],
        catalog: { group: 'draussen', order: 76, price: 3 },
        draw: drawPumpe, sprite(o) { return o.state.open > 0 ? N.pumpeUnten : N.pumpe; },
        tap(S, o, r) {
          o.state.open = 0.5;
          ton(S_ZISCH, { at: o });
          puff(S, o, PT_LUFT, r.x + r.w, r.y + 9, 5, { vx: 18, vy: -6, spread: 2, life: 0.8 });
        },
        use: {
          ads: { fun: 4 }, dur: 4, pose: P_PUMPE, slots: [-4], stages: GROSS, sfx: S_ZISCH,
          appeal() { return 0.3; },
          end(S, c, o, interrupted) {
            if (interrupted) return;
            const v = naechstesFahrzeug(S, o, 70);
            if (!v) return;
            const r = rect(v);
            v.state.wiggle = 0.6;
            ton('pop', { at: v });
            puff(S, v, 'sparkle', r.x + r.w / 2, r.y + r.h - 3, 6, { spread: r.w / 2 });
            freude(S, c, 'stolz', 1);
          },
        },
      },
      [T_WASCH]: {
        w: 12, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        state: {}, tags: ['fahrzeuge', 'ding', 'waschen'], item: I_SCHWAMM,
        catalog: { group: 'draussen', order: 77, price: 2 },
        draw: drawWasch, sprite(o, S) { return anim(N.wasch, S.time); }, tick: aufsAuto,
        tap(S, o, r) { o.state.wiggle = 0.5; ton('bubbles', { at: o }); puff(S, o, 'bubble', r.cx, r.y + 2, 5, { spread: 4, vy: -14 }); },
      },
      [T_FARBE]: {
        w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        state: { farbe: 1 }, persist: ['farbe'], tags: ['fahrzeuge', 'ding', 'farbe'], item: I_FARBE,
        catalog: { group: 'draussen', order: 78, price: 3 },
        draw: drawFarbe, sprite(o) { return N_EIMER[fIdx(o.state.farbe, 0)]; }, tick: aufsAuto,
        tap(S, o, r) {
          o.state.farbe = ((o.state.farbe | 0) + 1) % FARBEN.length;
          o.state.wiggle = 0.5;
          ton('paint', { at: o });
          puff(S, o, PT_FARBE, r.cx, r.y + 2, 4, { spread: 3, vy: -26, g: 120, life: 0.9, floor: r.y + r.h, color: FARBEN[o.state.farbe] });
        },
      },
    },

    // Garage fest im Garagenstreifen (Entscheidung 4), das Auto stellt newGame/added hinein. Ist das Grundstück
    // noch schmal (core-v2: 504), gibt es keine Platzierung; alles andere kommt aus der Kiste (01 §4).
    placements: PS.WORLD_W >= GARAGE_X + 44 ? [{ id: ID + ':garage', type: T_GARAGE, loc: 'zuhause', level: 0, x: GARAGE_X, ifFree: true }] : [],

    items: {
      [I_SCHWAMM]: {
        sprite: 'item.' + I_SCHWAMM,                          // HD (hd/figuren: an F.handR, Pivot = Handpunkt)
        draw(x, y) { R(x - 2, y - 2, 4, 3, C.yellow); P(x - 2, y - 2, '#fff3b0'); P(x + 1, y, C.orange); },
        objType: T_WASCH, stages: GROSS, wert: 1,
      },
      [I_FARBE]: {
        sprite: 'item.' + I_FARBE,
        draw(x, y) { R(x - 2, y - 1, 4, 4, C.greyLight); R(x - 2, y - 1, 4, 1, C.blue); P(x - 1, y - 2, C.greyDark); },
        objType: T_FARBE, stages: GROSS, wert: 1,
      },
    },

    poses: {
      [P_AUTO]: { sitting: true, hidden: true, face: 'happy' },
      [P_RAD]: {
        sitting: true, face: 'happy',
        arms() { return ARME_HOCH; },
        bob(t) { return Math.floor(t * 4) % 2; },
        anchor: reitPunkt,
      },
      [P_ROLLER]: {
        sitting: false, face: 'happy',
        arms() { return ARME_HOCH; },
        bob(t) { return Math.floor(t * 2) % 2; },
        anchor: reitPunkt,
      },
      [P_PUMPE]: {
        face: 'happy',
        arms(t) { return Math.floor(t * 3) % 2 ? ARME_HOCH : ARME_UNTEN; },
        bob(t) { return Math.floor(t * 3) % 2; },
        fx: { every: 0.7, run(S, c, o) { puff(S, c, PT_LUFT, c.x + 8, c.y - 4, 2, { vx: 14, vy: -6, spread: 2, life: 0.7 }); } },
      },
      [P_WASCHEN]: {
        face: 'happy',
        arms(t) { return Math.floor(t * 3) % 2 ? ARME_A : ARME_B; },
        fx: { every: 1, run(S, c) {
          puff(S, c, PT_SCHAUM, c.x + (c.dir < 0 ? -6 : 6), c.y - 12, 3, { spread: 4, vy: -10, life: 1.2 });
          if (U.chance(0.4)) ton(S_WASCH, { at: c, volume: 0.5, pitch: U.rand(0.9, 1.1) });
        } },
      },
      [P_WARTEN]: { sitting: true, face: 'happy', arms() { return ARME_UNTEN; } },
    },

    // HD (plan/04 §5.7): Frame-Namen bzw. frameTag (Abgas wird nach 0,4 s breiter); der Farbklecks wählt sein Bild
    // nach p.color (FARBEN), fremde Farben bleiben ein Rechteck
    particles: {
      [PT_ABGAS]: N.abgas,
      [PT_SCHAUM]: 'p.' + PT_SCHAUM,
      [PT_TROPFEN]: 'p.' + PT_TROPFEN,
      [PT_LUFT]: 'p.' + PT_LUFT,
      [PT_FARBE](A2, p, x, y) {
        const i = FARBEN.indexOf(p.color);
        if (i >= 0 && hat(N_KLECKS[i])) spr(N_KLECKS[i], x, y);
        else A2.R(x, y, 2, 2, p.color || C.red);
      },
    },

    icons: {
      [IC_AUTO]: { rows: ['.......', '..rrr..', '.rbrbr.', 'rrrrrrr', 'rrrrrrr', '.k...k.', '.......'], pal: { r: C.red, b: C.glass, k: C.ink } },
      [IC_BUS]: { rows: ['yyyyyyy', 'ybybyby', 'ybybyby', 'yyyyyyy', 'yyyyyyy', '.k...k.', '.......'], pal: { y: C.yellow, b: C.glass, k: C.ink } },
      [IC_TOUR]: { rows: ['ggrrrgg', 'grrrrrg', '.wwwww.', 'gwrwrwg', '.wwrww.', 'gwwrwwg', '.ggggg.'], pal: { r: C.roof, w: C.wallOut, g: C.green } },
    },

    sounds: {
      [S_MOTOR](A2, c, d, t, p, v) {
        A2.T(c, d, t, { w: 'triangle', f: 105 * p, f2: 150 * p, gl: 0.6, a: 0.08, h: 0.6, r: 0.5, v: 0.22 * v, trem: [13, 0.5], lp: 520 });
        return A2.N(c, d, t, { ft: 'lowpass', f: 380 * p, q: 0.7, a: 0.1, h: 0.5, r: 0.4, v: 0.18 * v, trem: [13, 0.4] });
      },
      [S_HUPE](A2, c, d, t, p, v) {
        for (let i = 0; i < 2; i++) {
          const s = t + i * 0.2;
          A2.T(c, d, s, { w: 'square', f: 415 * p, a: 0.006, h: 0.08, r: 0.04, v: 0.06 * v, lp: 1600 });
          A2.T(c, d, s, { w: 'triangle', f: 523 * p, a: 0.006, h: 0.08, r: 0.05, v: 0.22 * v });
        }
        return t + 0.35;
      },
      [S_TOR](A2, c, d, t, p, v) {
        return A2.N(c, d, t, { ft: 'lowpass', f: 520 * p, f2: 360 * p, gl: 0.8, q: 0.8, a: 0.08, h: 0.5, r: 0.3, v: 0.4 * v, trem: [11, 0.35] });
      },
      [S_KLINGEL](A2, c, d, t, p, v) {
        A2.T(c, d, t, { f: 2093 * p, a: 0.002, r: 0.3, v: 0.12 * v });
        A2.T(c, d, t, { f: 2637 * p, a: 0.002, r: 0.2, v: 0.05 * v });
        return A2.T(c, d, t + 0.14, { f: 2093 * p, a: 0.002, r: 0.45, v: 0.12 * v });
      },
      [S_GONG](A2, c, d, t, p, v) {
        A2.T(c, d, t, { f: 784 * p, a: 0.004, r: 0.6, v: 0.2 * v });
        return A2.T(c, d, t + 0.3, { f: 587 * p, a: 0.004, r: 0.8, v: 0.2 * v });
      },
      [S_WASCH](A2, c, d, t, p, v) {
        return A2.N(c, d, t, { ft: 'bandpass', f: 2000 * p, f2: 1300 * p, gl: 0.6, q: 0.6, a: 0.05, h: 0.35, r: 0.3, v: 0.55 * v });
      },
      [S_ZISCH](A2, c, d, t, p, v) {
        return A2.N(c, d, t, { ft: 'bandpass', f: 2800 * p, f2: 1900 * p, gl: 0.3, q: 0.9, a: 0.01, h: 0.1, r: 0.2, v: 0.5 * v });
      },
      [S_TUER](A2, c, d, t, p, v) {
        A2.N(c, d, t, { ft: 'lowpass', f: 700 * p, q: 0.7, a: 0.003, r: 0.12, v: 0.5 * v });
        return A2.T(c, d, t, { f: 170 * p, f2: 110 * p, gl: 0.08, a: 0.003, r: 0.1, v: 0.2 * v });
      },
      [S_TROETE](A2, c, d, t, p, v) {
        A2.T(c, d, t, { w: 'triangle', f: 660 * p, f2: 620 * p, gl: 0.12, a: 0.005, h: 0.07, r: 0.06, v: 0.25 * v, lp: 2400 });
        return A2.T(c, d, t + 0.16, { w: 'triangle', f: 700 * p, f2: 640 * p, gl: 0.12, a: 0.005, h: 0.07, r: 0.08, v: 0.25 * v, lp: 2400 });
      },
    },

    actions: {
      [AK_WASCHEN]: {
        band: 'routine', stages: ['teen', 'erwachsen', 'senior'], cooldown: 900,
        plan(S, c, ctx) {
          if (ctx.dl < 0.5) return null;
          const w = PS.Env.weather(S);
          if (w === 'regen' || w === 'schnee') return null;
          const o = ctx.nearest(c, (x) => x.type === T_AUTO && !x.held && !x.travel && x.state.schmutz >= 0.5, { free: false });
          return o ? { score: Math.round(25 + 30 * o.state.schmutz), target: o.id } : null;
        },
        run(S, c, plan) {
          const o = findObj(S, plan.target);
          return !!o && !!PS.Sim.walkTo(S, c, o, { action: AK_WASCHEN, obj: o.id });
        },
        arrive(S, c, goal) {
          const o = findObj(S, goal.obj);
          if (!o) return;
          einschaeumen(S, o, c);
          PS.Sim.busy(S, c, { dur: 6, pose: P_WASCHEN, action: AK_WASCHEN, data: { obj: o.id } });
        },
        done(S, c, data, interrupted) {
          const o = findObj(S, data && data.obj);
          if (o && !interrupted) abspuelen(S, o, c);
        },
      },
    },

    render: [{
      // Scheinwerfer leuchten nachts (Glanz-Durchgang zwischen NIGHT und HELD, 03 §1.8), nicht in der Garage
      id: ID + ':licht', z: 75, loc: null,
      draw(A2, S, view) {
        if (!view || !view.night) return;
        const loc = view.loc || PS.Loc.home, l = S.objects;
        const g = A2.g();
        for (let i = 0; i < l.length; i++) {
          const o = l[i];
          if (o.type !== T_AUTO || o.held || o.travel || o._parkt || locOf(o) !== loc) continue;
          const r = rect(o), y = r.y - (o.state.tour > 0 ? Math.floor(S.time * 6) % 2 : 0);
          A2.R(r.x + 36, y + 10, 3, 2, C.lightWarm);
          if (g) g.globalAlpha = 0.2;
          A2.R(r.x + 39, y + 9, 10, 4, C.lightWarm);
          if (g) g.globalAlpha = 1;
        }
      },
    }],

    on: {
      // Neues Auto (Kiste, Kauf): sein Zuhause ist der Ort, an dem es aufgestellt wird
      objectAdded(e) { if (e.o && e.o.type === T_AUTO) e.o.state.heim = gruppe(locOf(e.o)); },
      objectMoved(e) { if (e.S) garagenCheck(e.S); },
      // Tier ins Auto ziehen: es sitzt am Fenster
      petDropped(e) {
        if (e.handled || !e.onObject || e.onObject.type !== T_AUTO) return;
        if (PS.Sim.attach(e.S, e.pet, e.onObject, {})) {
          e.handled = true;
          ton(S_TUER, { at: e.onObject, pitch: 1.2, volume: 0.6 });
        }
      },
    },

    newGame: familienauto,
    added: familienauto,
    tick(S, dt, realDt) { szeneTick(realDt > 0 ? realDt : dt); },
    tickSlow(S) {
      garagenCheck(S);
      const schmutzAn = PS.Settings.get(ID, 'schmutz') !== false;
      const regen = PS.Env.weather(S) === 'regen' ? 3 : 1;
      for (const o of S.objects) {
        if (o.type !== T_AUTO) continue;
        const s = o.state;
        if (schmutzAn && !o._inGarage && !o.held && !o.travel && !(s.schaum > 0)) s.schmutz = Math.min(1, (s.schmutz || 0) + regen / SCHMUTZ_SEK);
        heimkehr(S, o);
      }
    },
    loaded(S) {
      for (const o of S.objects) if (o.type === T_GARAGE) o.state.tor = o.state.on ? 1 : 0;
      garagenCheck(S);
    },

    ui: {
      modes: {
        [MODUS]: {
          blocksWorld: true,
          enter() { ton(S_MOTOR, { volume: 0.8 }); },
          exit() { szene = null; },
          down() {
            if (szene && szene.t - szene.tipp >= 0.5) { szene.tipp = szene.t; ton(szene.art === 'bus' ? S_GONG : S_HUPE, { volume: 0.7 }); }
            return true;
          },
          move() {},
          up() {},
          draw(g, S, V) { if (szene) zeichneSzene(PS.Art, S, V, szene); },
        },
      },
      parentMenu: [{
        id: ID + ':heimholen', label: 'Alle Autos nach Hause holen', order: 60,
        run(S) {
          let n = 0;
          for (const o of S.objects) if (o.type === T_AUTO && !o.held && !o.travel && gruppe(locOf(o)) !== gruppe(o.state.heim || PS.Loc.home) && autoHeim(S, o)) n++;
          return n ? 'Erledigt.' : 'Alle Autos sind schon zu Hause.';
        },
      }],
      settings: { schmutz: { label: 'Auto wird mit der Zeit schmutzig', type: 'toggle', default: true } },
    },

    save: { sanitize },

    api: {
      ziele,
      /**
       * Autofahrt (Kopf der Datei): fahren(S, autoIdOderFigurenIds, ziel, opts). Auto-id: mit allen Insassen;
       * Liste von Figuren-ids: das nächste freie Auto im Ort der ersten Figur. @returns {boolean} losgefahren
       */
      fahren(S, wer, to, opts) {
        return Array.isArray(wer) ? familienFahrt(S, wer, to, opts) : autoFahrt(S, findObj(S, wer), to, opts);
      },
      /** Busfahrt: Figuren warten an der Haltestelle (oder fahren direkt, wenn es keine gibt). @returns {boolean} */
      bus(S, ids, to, opts) {
        opts = opts || {};
        const list = (ids || []).map((id) => findChar(S, id)).filter(Boolean);
        if (!list.length) return false;
        let halt = null;
        for (const o of S.objects) if (o.type === T_HALT && !o.held && locOf(o) === locOf(list[0])) { halt = o; break; }
        if (!halt) return !!PS.Sim.travelGroup(S, list.map((c) => c.id), to, { dur: FAHRZEIT + 1, fromUser: !!opts.fromUser });
        if (typeof to === 'string') halt.state.ziel = to;
        for (const c of list) wartenAuf(S, halt, c, false);
        if (opts.fromUser) halt.state.vomKind = true;
        return true;
      },
      spritztour(S, autoId) { const o = findObj(S, autoId); return !!o && o.type === T_AUTO && spritztour(S, o, false); },
      waschen(S, autoId) { const o = findObj(S, autoId); if (!o || o.type !== T_AUTO) return false; einschaeumen(S, o, null); abspuelen(S, o, null); return true; },
      autos(S) { return S.objects.filter((o) => o.type === T_AUTO); },
      insassen(S, autoId) { const o = findObj(S, autoId); return o ? insassen(S, o).map((e) => e.id) : []; },
    },

    tune: TUNE,
  });

  // Familienauto in die feste Garage stellen (neues Spiel, Pack neu im Spielstand), wenn es noch keins gibt
  function familienauto(S) {
    const g = findObj(S, ID + ':garage');
    if (!g || g.type !== T_GARAGE || S.objects.some((o) => o.type === T_AUTO)) return;
    PS.World.addObject(S, { id: ID + ':auto', type: T_AUTO, loc: locOf(g), level: g.level, x: g.x + 2, reason: 'platzierung' });
    garagenCheck(S);
  }
  // Waschzeug oder Farbeimer losgelassen (type.tick merkt das Ende von held): über einem Auto wirkt es
  function aufsAuto(S, o) {
    if (o.held) { o._h = true; return; }
    if (!o._h) return;
    o._h = false;
    const car = autoUnter(S, o);
    if (!car) return;
    if (o.type === T_WASCH) einschaeumen(S, car, null);
    else umfaerben(S, car, o.state.farbe | 0);
    const t = typeOf(o), L = PS.Loc.of(car);
    o.x = U.clamp(car.x + 41 + t.w <= L.width ? car.x + 41 : car.x - t.w - 1, 0, L.width - t.w);
    o.fallY = null;
  }
  // Auto unter einem abgestellten Ding (gleicher Ort, gleiche Ebene, Rechtecke überlappen)
  function autoUnter(S, o) {
    const t = typeOf(o);
    if (!t) return null;
    for (const car of S.objects) {
      if (car.type !== T_AUTO || car.held || car.travel || locOf(car) !== locOf(o) || car.level !== o.level) continue;
      if (o.x + t.w > car.x - 2 && o.x < car.x + 42) return car;
    }
    return null;
  }
  // nächstes Fahrzeug (Auto oder Kinderfahrzeug) im selben Ort
  function naechstesFahrzeug(S, o, maxD) {
    let best = null, bd = maxD;
    for (const v of S.objects) {
      if ((v.type !== T_AUTO && KINDERFAHRZEUGE.indexOf(v.type) < 0) || v.held || locOf(v) !== locOf(o) || v.level !== o.level) continue;
      const d = Math.abs(v.x - o.x);
      if (d <= bd) { bd = d; best = v; }
    }
    return best;
  }
})(globalThis.PS = globalThis.PS || {});
