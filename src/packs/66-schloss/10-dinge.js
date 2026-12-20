// Pack „Märchenschloss“, Teil 2: Dinge und Hand-Dinge. Nur R/P/box auf ganzen Pixeln, Licht oben links (03 §1).
// HD (plan/04 §5.4): jeder Typ bekommt sein Bild aus art/schloss.json über sprite; Kutsche und Katze schauen nach
// state.dir (spriteOpts flip, der Kern spiegelt im eigenen Rechteck). Die alten draw-Funktionen bleiben als
// Rückfall bis H3.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'schloss';
  const N = (k) => ID + ':' + k;
  const API = PS.Packs.def(ID).api, TUNE = API.TUNE;

  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const ortVon = (e) => (e && e.loc) || PS.Loc.home;
  const imSchloss = (c) => ortVon(c) === ID;
  function puff(S, o, kind, x, y, n, opts) { if (PS.Sim.isVisible(S, ortVon(o))) PS.Sim.puff(S, ortVon(o), kind, x, y, n, opts); }
  const rechteck = (o) => API.rechteck(o);

  const sh = (c, t) => U.mix(c, C.ink, t == null ? 0.3 : t);
  const li = (c, t) => U.mix(c, C.white, t == null ? 0.35 : t);
  const WEISS = C.white, INK = C.ink;
  const { GOLD, GOLD_D, GOLD_L, SILBER, SILBER_D, ROSA, ROSA_D, ROSA_L, BLAU, BLAU_D, ROT, ROT_D } = API.FARBE;
  const ROT_L = li(ROT), BLAU_L = li(BLAU);
  const LILA = '#b9a2e6', LILA_D = sh(LILA, 0.25), LILA_L = li(LILA, 0.4);
  const MARMOR = '#efe8f2', MARMOR_D = sh('#efe8f2', 0.16);
  const HOLZ = C.wood, HOLZ_D = C.woodDark;
  const WASSER = '#8fd0f2', WASSER_L = '#d4f0fb';
  const LICHT_AN = '#fff3b0', LICHT_AUS = '#e6ddef', KRISTALL = '#dff3ff';
  const HELLBLAU = '#bfe8ff', BLATT = C.green;
  const PONY = '#fbf6ee', PONY_D = sh(PONY, 0.18), MAEHNE = '#f2a7cd', MAEHNE_D = sh(MAEHNE, 0.2), HUF = '#9a8f9a';
  const KUTSCHE = LILA, KUTSCHE_D = LILA_D, KUTSCHE_L = LILA_L, RAD = C.greyDark;
  const FELL = '#fbf7f0', FELL_D = sh('#fbf7f0', 0.2);
  const MESSING = '#e0b45a', MESSING_D = sh('#e0b45a', 0.25);
  const KACHEL = '#f6f2fb', KACHEL_D = sh('#f6f2fb', 0.15), OFEN_AN = '#ffb27a', OFEN_AUS = '#7a6f86';
  const TUCH = '#fbeef4', TUCH_D = sh('#fbeef4', 0.15);
  const HECKE = '#5fae63', HECKE_D = sh('#5fae63', 0.22), HECKE_L = li('#5fae63', 0.3);
  const TOPF = '#e9a27c', TOPF_D = sh('#e9a27c', 0.25), TOPF_L = li('#e9a27c', 0.3);
  const PARKETT = '#e3b98a', PARKETT_D = sh('#e3b98a', 0.18), PARKETT_L = li('#e3b98a', 0.3);
  const STEIN = '#f5d6e4', STEIN_D = sh('#f5d6e4', 0.18), DACH = '#8fb7e8', DACH_D = sh('#8fb7e8', 0.2);
  const STERN = '#fff3b0';
  const BOGEN = [C.red, C.yellow, C.blue];
  const STREU = [C.pink, C.yellow, C.blue, C.green];
  // Tortensorten: Erdbeer, Schoko, Zitrone, Minze (Durchwechseln)
  const TEIG = ['#f7c6d9', '#b98560', '#f7e38a', '#b5ead0'];
  const TEIG_D = [], CREME = [WEISS, '#f6dfbf', WEISS, '#f7c6d9'];
  for (let i = 0; i < TEIG.length; i++) TEIG_D.push(sh(TEIG[i], 0.2));

  // Gespiegelt zeichnen (Pony, Katze): Versätze wie nach rechts schauend
  let mX = 0, mW = 0, mD = 1;
  function spiegel(x, w, dir) { mX = x; mW = w; mD = dir < 0 ? -1 : 1; }
  function MR(dx, y, w, h, col) { R(mD > 0 ? mX + dx : mX + mW - dx - w, y, w, h, col); }
  function MP(dx, y, col) { MR(dx, y, 1, 1, col); }
  function MB(dx, y, w, h, fill) { MR(dx, y, w, h, INK); MR(dx + 1, y + 1, w - 2, h - 2, fill); }
  const blink = (S, hz) => Math.floor(S.time * hz) % 2 === 1;

  // Thron 18×28 (variant 1: Silber/Blau)
  function drawThron(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const blau = s.variant === 1;
    const ra = blau ? SILBER : GOLD, raD = blau ? SILBER_D : GOLD_D, raL = blau ? WEISS : GOLD_L;
    const sa = blau ? BLAU : ROT, saL = blau ? BLAU_L : ROT_L, saD = blau ? BLAU_D : ROT_D;
    P(x + 6, y, ra); P(x + 9, y - 1, ra); P(x + 12, y, ra);
    R(x + 6, y + 1, 7, 2, ra);
    P(x + 9, y + 1, s.open > 0 && blink(S, 3) ? WEISS : (blau ? HELLBLAU : C.red));
    box(x + 2, y + 3, 14, 17, ra);
    R(x + 3, y + 4, 12, 1, raL);
    R(x + 4, y + 6, 10, 12, sa);
    R(x + 4, y + 6, 10, 1, saL);
    R(x + 13, y + 7, 1, 11, saD);
    P(x + 7, y + 10, saD); P(x + 11, y + 10, saD); P(x + 9, y + 13, saD);
    box(x, y + 15, 4, 6, ra); box(x + 14, y + 15, 4, 6, ra);
    P(x + 1, y + 16, raL); P(x + 15, y + 16, raL);
    box(x + 2, y + 18, 14, 4, sa);
    R(x + 3, y + 19, 12, 1, saL);
    R(x + 4, y + 22, 10, 2, ra);
    R(x + 2, y + 22, 2, 5, raD); R(x + 14, y + 22, 2, 5, raD);
    R(x + 1, y + 27, 4, 1, INK); R(x + 13, y + 27, 4, 1, INK);
  }

  // Kronkissen 12×18 (wahl: Krone, Diadem, Blumenkranz)
  function drawKronkissen(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    box(x + 1, y + 16, 10, 2, MARMOR);
    R(x + 4, y + 9, 4, 7, MARMOR); R(x + 4, y + 9, 1, 7, WEISS); R(x + 7, y + 9, 1, 7, MARMOR_D);
    box(x, y + 7, 12, 3, MARMOR);
    box(x + 1, y + 4, 10, 4, ROT); R(x + 2, y + 5, 8, 1, ROT_L);
    P(x, y + 7, GOLD); P(x + 11, y + 7, GOLD);
    const ky = y + 1 + (s.wiggle > 0.3 ? -1 : 0), k = (((s.wahl | 0) % 3) + 3) % 3;
    if (k === 0) {
      R(x + 3, ky + 1, 6, 2, GOLD); P(x + 3, ky, GOLD); P(x + 5, ky - 1, GOLD); P(x + 6, ky - 1, GOLD); P(x + 8, ky, GOLD);
      P(x + 5, ky + 1, C.red);
    } else if (k === 1) {
      R(x + 3, ky + 2, 6, 1, SILBER); R(x + 5, ky + 1, 2, 1, SILBER); R(x + 5, ky, 2, 1, HELLBLAU);
    } else {
      R(x + 3, ky + 2, 6, 1, BLATT); P(x + 3, ky + 1, C.pink); P(x + 6, ky + 1, C.yellow); P(x + 8, ky + 1, WEISS);
    }
    if (s.open > 0 && blink(S, 3)) P(x + 10, ky - 1, WEISS);
  }

  // Kronleuchter 24×14 (Decke): Lichtkugeln statt Kerzen
  function drawKronleuchter(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const an = !!s.on;
    R(x + 11, y, 2, 3, GOLD_D);
    R(x + 9, y + 3, 6, 2, GOLD); P(x + 9, y + 2, GOLD); P(x + 14, y + 2, GOLD);
    for (let i = 0; i < 5; i++) {
      const bx = x + 2 + i * 5;
      R(bx, y + 4, 3, 3, an ? LICHT_AN : LICHT_AUS);
      if (an) P(bx, y + 4, WEISS);
    }
    box(x + 1, y + 7, 22, 3, GOLD);
    R(x + 2, y + 8, 20, 1, GOLD_L);
    for (let i = 0; i < 6; i++) R(x + 3 + i * 4, y + 10, 1, 2 + (i % 2), KRISTALL);
    R(x + 11, y + 10, 2, 3, KRISTALL); P(x + 11, y + 13, an ? LICHT_AN : KRISTALL);
    if (s.wiggle > 0 || s.open > 0) { const k = Math.floor(S.time * 4) % 6; P(x + 3 + k * 4, y + 11, WEISS); }
  }

  // Wandleuchte 10×12
  function drawWandleuchte(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    box(x + 3, y + 8, 4, 4, GOLD);
    R(x + 4, y + 7, 2, 2, GOLD_D);
    box(x + 1, y, 8, 8, s.on ? LICHT_AN : LICHT_AUS);
    P(x + 2, y + 1, WEISS);
    P(x + 4, y - 1, GOLD); P(x + 5, y - 1, GOLD);
  }

  // Spieluhr 14×20: spielt sie, dreht sich die Tänzerin
  function drawSpieluhr(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    R(x + 6, y + 10, 2, 8, HOLZ_D);
    R(x + 3, y + 18, 8, 2, HOLZ_D);
    box(x, y + 8, 14, 3, HOLZ); R(x + 1, y + 9, 12, 1, C.woodLight);
    box(x + 1, y + 3, 12, 6, LILA);
    R(x + 2, y + 4, 10, 1, LILA_L);
    R(x + 2, y + 6, 10, 1, GOLD);
    const spielt = s.spielt > 0;
    if (spielt) {
      R(x + 1, y - 3, 2, 7, LILA_D);   // Deckel steht hinten auf
      const f = Math.floor(S.time * 3) % 2;
      P(x + 7, y - 3, '#f6d0b1');
      R(x + 6, y - 2, 3, 2, ROSA);
      R(x + 5 + f, y, 4, 1, ROSA_L);
      P(f ? x + 9 : x + 5, y - 2, '#f6d0b1');
      P(x + 7, y + 1, GOLD);
    } else {
      R(x + 1, y + 2, 12, 2, LILA_D);
      P(x + 7, y + 2, GOLD);
    }
    const k = spielt ? Math.floor(S.time * 2) % 2 : 0;
    P(x + 13, y + 5, GOLD); R(x + 14, y + 4 + k, 1, 2, GOLD_D);
  }

  // Tanzfläche 96×4 mit Rosette und Schimmer-Welle
  function drawTanzflaeche(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    R(x, y, w, 4, PARKETT);
    for (let i = 0; i < 12; i++) R(x + 2 + i * 8, y + 1, 4, 2, i % 2 ? PARKETT_D : PARKETT_L);
    R(x, y + 3, w, 1, PARKETT_D);
    R(x, y, w, 1, PARKETT_L);
    R(x + 42, y, 12, 3, GOLD); R(x + 46, y + 1, 4, 1, GOLD_L);
    R(x, y, 1, 4, GOLD_D); R(x + w - 1, y, 1, 4, GOLD_D);
    if (s.open > 0) {
      const k = Math.floor((1.6 - s.open) * 8) % 12;
      R(x + 1 + k * 8, y, 6, 1, WEISS);
      P(x + 3 + k * 8, y - 2, STERN);
    }
  }

  // Riesentorte 26×30 (stueck 0 ganz … 3 fast leer, Sorte v)
  function drawTorte(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    const v = (((s.wahl | 0) % 4) + 4) % 4, st = U.clamp(s.stueck | 0, 0, 3);
    const teig = TEIG[v], teigD = TEIG_D[v], creme = CREME[v];
    R(x + 4, y + 23, 2, 7, HOLZ_D); R(x + 20, y + 23, 2, 7, HOLZ_D);
    box(x, y + 20, 26, 4, TUCH);
    R(x + 1, y + 21, 24, 1, WEISS);
    for (let i = 0; i < 4; i++) P(x + 3 + i * 6, y + 24, TUCH_D);
    R(x + 6, y + 18, 14, 2, SILBER); R(x + 12, y + 19, 2, 1, SILBER_D);
    let top = y + 11;
    if (st < 3) {
      box(x + 4, y + 11, 18, 8, teig);
      R(x + 5, y + 11, 16, 2, creme);
      for (let i = 0; i < 4; i++) P(x + 6 + i * 4, y + 13, creme);
      R(x + 20, y + 13, 1, 5, teigD);
      for (let i = 0; i < 3; i++) P(x + 7 + i * 5, y + 15, STREU[i]);
    } else {
      box(x + 4, y + 11, 10, 8, teig);
      R(x + 5, y + 11, 8, 2, creme);
      R(x + 12, y + 13, 1, 5, teigD);
      P(x + 7, y + 15, STREU[0]);
    }
    if (st < 2) {
      box(x + 7, y + 5, 12, 7, teig);
      R(x + 8, y + 5, 10, 2, creme);
      P(x + 9, y + 7, creme); P(x + 14, y + 7, creme);
      R(x + 17, y + 7, 1, 4, teigD);
      P(x + 11, y + 9, STREU[1]); P(x + 15, y + 9, STREU[2]);
      top = y + 5;
    }
    if (st < 1) {
      box(x + 9, y, 8, 6, teig);
      R(x + 10, y, 6, 2, creme);
      P(x + 12, y + 3, STREU[3]);
      top = y;
    }
    if (st < 3) { R(x + 12, top - 2, 2, 2, C.red); P(x + 12, top - 2, '#ff9a9a'); P(x + 13, top - 3, C.green); }
  }

  // Schlossofen 20×22
  function drawOfen(x, y, w, h, s, S, o, night) {
    x = Math.round(x); y = Math.round(y);
    R(x + 6, y + 2, 8, 2, GOLD); P(x + 6, y + 1, GOLD); P(x + 9, y, GOLD); P(x + 10, y, GOLD); P(x + 13, y + 1, GOLD);
    box(x, y + 4, 20, 18, KACHEL);
    R(x + 1, y + 5, 18, 1, WEISS);
    R(x + 1, y + 9, 18, 1, KACHEL_D); R(x + 1, y + 19, 18, 1, KACHEL_D);
    for (let i = 0; i < 3; i++) P(x + 4 + i * 6, y + 7, BLAU);
    P(x + 3, y + 7, GOLD); P(x + 16, y + 7, GOLD);
    R(x + 6, y + 9, 8, 1, GOLD_D);
    box(x + 4, y + 10, 12, 8, s.on ? OFEN_AN : (night ? C.glassNight : OFEN_AUS));
    R(x + 6, y + 15, 3, 2, TUCH); R(x + 6, y + 14, 3, 1, s.on ? ROSA : ROSA_D);
    R(x + 11, y + 15, 3, 2, TUCH); R(x + 11, y + 14, 3, 1, s.on ? C.yellow : TEIG_D[2]);
    if (s.on) P(x + 5, y + 11, LICHT_AN);
    R(x + 1, y + 20, 18, 1, BLAU_L);
  }

  // Teleskop 16×22 (wahl: links oben, oben, rechts oben)
  function drawTeleskop(x, y, w, h, s, S, o, night) {
    x = Math.round(x); y = Math.round(y);
    const v = (((s.wahl | 0) % 3) + 3) % 3;
    for (let k = 0; k < 4; k++) { R(x + 6 - k, y + 14 + k * 2, 1, 2, HOLZ_D); R(x + 9 + k, y + 14 + k * 2, 1, 2, HOLZ_D); }
    R(x + 7, y + 14, 2, 8, HOLZ_D);
    R(x + 6, y + 11, 4, 3, MESSING_D);
    let lx, ly;
    if (v === 0) {
      box(x + 1, y + 1, 6, 5, MESSING); box(x + 4, y + 4, 6, 5, MESSING); box(x + 8, y + 8, 4, 4, MESSING_D);
      R(x + 5, y + 5, 1, 3, MESSING_D); lx = x + 2; ly = y + 2;
    } else if (v === 1) {
      box(x + 5, y, 6, 6, MESSING); box(x + 5, y + 5, 6, 5, MESSING); box(x + 6, y + 9, 4, 3, MESSING_D);
      R(x + 5, y + 5, 6, 1, MESSING_D); lx = x + 7; ly = y + 1;
    } else {
      box(x + 9, y + 1, 6, 5, MESSING); box(x + 6, y + 4, 6, 5, MESSING); box(x + 4, y + 8, 4, 4, MESSING_D);
      R(x + 10, y + 5, 1, 3, MESSING_D); lx = x + 13; ly = y + 2;
    }
    P(lx, ly, night ? C.glassNight : HELLBLAU);
    if ((night || s.open > 0) && blink(S, 2)) { P(lx, ly - 3, STERN); P(lx - 1, ly - 3, STERN); P(lx, ly - 4, STERN); }
  }

  // Himmelbett 40×30 (on: Vorhänge zu)
  function drawHimmelbett(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    R(x + 1, y + 2, 2, 28, GOLD_D); R(x + 37, y + 2, 2, 28, GOLD_D);
    R(x + 1, y + 2, 1, 28, GOLD);
    box(x, y, 40, 4, ROSA);
    R(x + 1, y + 1, 38, 1, ROSA_L);
    for (let i = 0; i < 7; i++) R(x + 3 + i * 5, y + 4, 4, 1, ROSA_D);
    for (let i = 0; i < 7; i++) P(x + 4 + i * 5, y + 5, ROSA_D);
    P(x + 19, y - 1, GOLD); P(x + 20, y - 1, GOLD); P(x + 19, y - 2, GOLD);
    box(x + 2, y + 9, 6, 14, GOLD);
    R(x + 3, y + 10, 4, 1, GOLD_L);
    P(x + 4, y + 13, C.red); P(x + 5, y + 13, C.red); P(x + 4, y + 14, C.red);
    box(x + 2, y + 19, 37, 7, MARMOR);
    R(x + 3, y + 20, 35, 1, WEISS);
    R(x + 8, y + 16, 30, 4, LILA);
    R(x + 8, y + 16, 30, 1, LILA_L);
    for (let i = 0; i < 4; i++) P(x + 12 + i * 7, y + 18, LILA_D);
    box(x + 5, y + 14, 8, 4, WEISS); box(x + 20, y + 14, 8, 4, WEISS);
    R(x + 3, y + 26, 2, 4, GOLD_D); R(x + 35, y + 26, 2, 4, GOLD_D);
    if (s.on) {
      R(x + 3, y + 5, 9, 15, ROSA_D); R(x + 28, y + 5, 9, 15, ROSA_D);
      for (let i = 0; i < 3; i++) { R(x + 5 + i * 3, y + 6, 1, 13, ROSA); R(x + 30 + i * 3, y + 6, 1, 13, ROSA); }
    } else {
      R(x + 3, y + 5, 3, 15, ROSA_D); R(x + 34, y + 5, 3, 15, ROSA_D);
      R(x + 3, y + 11, 3, 1, GOLD); R(x + 34, y + 11, 3, 1, GOLD);
    }
  }

  // Ankleideschrank 22×32
  function drawSchrank(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    R(x + 2, y + 2, 18, 2, GOLD); P(x + 11, y, GOLD); R(x + 9, y + 1, 5, 1, GOLD); P(x + 11, y + 1, C.red);
    box(x, y + 4, 22, 27, WEISS);
    R(x + 1, y + 5, 20, 1, GOLD);
    R(x + 1, y + 29, 20, 1, GOLD_D);
    R(x + 2, y + 31, 2, 1, INK); R(x + 18, y + 31, 2, 1, INK);
    if (s.open > 0) {
      R(x + 2, y + 6, 18, 23, LILA_D);
      R(x + 3, y + 7, 16, 1, GOLD_D);
      R(x + 4, y + 8, 4, 10, ROSA); R(x + 3, y + 16, 6, 5, ROSA); R(x + 3, y + 20, 6, 1, ROSA_D);
      R(x + 9, y + 8, 4, 9, BLAU); P(x + 10, y + 10, GOLD); P(x + 11, y + 12, ROT);
      R(x + 14, y + 8, 5, 14, ROT); R(x + 14, y + 8, 5, 2, WEISS);
      R(x - 3, y + 5, 3, 25, WEISS); R(x - 3, y + 5, 1, 25, INK);
      R(x + 22, y + 5, 3, 25, WEISS); R(x + 24, y + 5, 1, 25, INK);
    } else {
      R(x + 10, y + 6, 2, 23, GOLD_D);
      box(x + 3, y + 8, 6, 18, WEISS); box(x + 13, y + 8, 6, 18, WEISS);
      P(x + 9, y + 17, GOLD); P(x + 12, y + 17, GOLD);
      P(x + 5, y + 12, ROSA); P(x + 16, y + 12, BLAU);
    }
  }

  // Springbrunnen 30×26 (open: hohe Fontäne, bogen: Regenbogen)
  function drawBrunnen(x, y, w, h, s, S, o, night) {
    x = Math.round(x); y = Math.round(y);
    const t = S.time, ph = Math.floor(t * 4) % 3;
    if (s.bogen > 0 && !night) {
      for (let k = 0; k < 3; k++) {
        R(x + 5 + k, y - 9 + k, 20 - 2 * k, 1, BOGEN[k]);
        R(x + 3 + k, y - 8 + k, 2, 3, BOGEN[k]); R(x + 25 - k, y - 8 + k, 2, 3, BOGEN[k]);
      }
    }
    box(x, y + 18, 30, 8, MARMOR);
    R(x + 1, y + 19, 28, 1, WEISS);
    R(x + 2, y + 20, 26, 3, WASSER);
    const w1 = Math.floor(t * 1.5) % 4;
    P(x + 4 + w1 * 6, y + 20, WASSER_L); P(x + 23 - w1 * 5, y + 21, WASSER_L);
    R(x + 1, y + 24, 28, 1, MARMOR_D);
    R(x + 13, y + 9, 4, 10, MARMOR); R(x + 13, y + 9, 1, 10, WEISS); R(x + 16, y + 9, 1, 10, MARMOR_D);
    box(x + 7, y + 7, 16, 3, MARMOR); R(x + 8, y + 7, 14, 1, WASSER);
    P(x + 7, y + 11 + ph * 2, WASSER); P(x + 22, y + 11 + ((ph + 1) % 3) * 2, WASSER);
    P(x + 6, y + 14 + ((ph + 2) % 3) * 2, WASSER_L); P(x + 23, y + 14 + ph * 2, WASSER_L);
    const hoch = s.open > 0 ? 5 + Math.round(Math.min(1.6, s.open) * 4) : 0;
    R(x + 14, y + 2 - hoch, 2, 5 + hoch, WASSER);
    P(x + 14, y + 1 - hoch, WASSER_L);
    P(x + 13, y + 2 - hoch + ph, WASSER_L); P(x + 16, y + 3 - hoch + ph, WASSER_L);
    R(x + 14, y + 5, 2, 2, MARMOR);
  }

  // Pony-Kutsche 52×30, gespiegelt nach state.dir
  function rad(dx, wy, rollt, S) {
    MR(dx + 1, wy, 5, 7, INK); MR(dx, wy + 1, 7, 5, INK);
    MR(dx + 1, wy + 1, 5, 5, RAD);
    MP(dx + 3, wy + 3, GOLD);
    if (rollt && Math.floor(S.time * 8) % 2) MP(dx + 3, wy + 1, C.grey); else MP(dx + 1, wy + 3, C.grey);
  }
  function drawKutsche(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    spiegel(x, w, s.dir);
    const rollt = s.fahrt > 0, up = s.open > 0 ? 1 : 0;
    const lift = rollt ? Math.floor(S.time * 6) % 2 : 0;
    MB(0, y + 6, 5, 8, KUTSCHE_D); MP(2, y + 5, GOLD);
    MB(1, y + 12, 28, 11, KUTSCHE);
    MR(2, y + 13, 26, 1, KUTSCHE_L);
    MR(2, y + 20, 26, 1, GOLD);
    MP(13, y + 15, ROSA); MP(15, y + 15, ROSA); MR(13, y + 16, 3, 1, ROSA); MP(14, y + 17, ROSA);
    MB(26, y + 9, 4, 5, KUTSCHE_D);
    MR(29, y + 7, 2, 3, GOLD); MP(29, y + 7, LICHT_AN);
    rad(3, y + 23, rollt, S); rad(20, y + 23, rollt, S);
    MR(29, y + 17, 7, 1, GOLD_D);
    MR(31, y + 12, 2, 7, MAEHNE); MP(31, y + 19, MAEHNE_D);
    MR(34, y + 20, 2, 9 - lift, PONY_D); MR(37, y + 20, 2, 8 + lift, PONY_D);
    MR(42, y + 20, 2, 8 + lift, PONY_D); MR(45, y + 20, 2, 9 - lift, PONY_D);
    MR(34, y + 29 - lift, 2, 1, HUF); MR(37, y + 28 + lift, 2, 1, HUF);
    MR(42, y + 28 + lift, 2, 1, HUF); MR(45, y + 29 - lift, 2, 1, HUF);
    MB(33, y + 11, 15, 10, PONY);
    MR(34, y + 12, 13, 1, WEISS);
    MR(38, y + 12, 1, 8, ROSA_D); MR(34, y + 16, 13, 1, ROSA_D);
    MR(44, y + 5 - up, 4, 8, PONY);
    MB(45, y + 2 - up, 7, 6, PONY);
    MP(49, y + 4 - up, INK); MP(51, y + 6 - up, C.cheek); MP(48, y + 6 - up, ROSA_D);
    MP(46, y + 1 - up, PONY_D); MP(46, y - up, PONY);
    MR(43, y + 3 - up, 2, 9, MAEHNE); MP(44, y + 2 - up, MAEHNE_D);
    MR(47, y - 2 - up, 1, 2, ROSA); MP(48, y - 3 - up, ROSA_L);
  }

  // Schlosskatze 14×12, gespiegelt nach state.dir
  function drawKatze(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    spiegel(x, w, s.dir < 0 ? -1 : 1);
    if (s.schlaf && !(s.open > 0)) {
      MB(1, y + 6, 12, 6, FELL);
      MR(2, y + 9, 10, 1, FELL_D);
      MR(8, y + 4, 5, 4, FELL); MP(8, y + 3, FELL_D); MP(12, y + 3, FELL_D);
      MR(9, y + 6, 2, 1, INK);
      MR(9, y + 2, 3, 1, GOLD); MP(9, y + 1, GOLD); MP(11, y + 1, GOLD);
      MR(1, y + 10, 4, 1, FELL_D);
      return;
    }
    const geht = s.lauf > 0, ph = geht ? Math.floor(S.time * 8) % 2 : 0;
    const sitzt = s.open > 0 ? 1 : 0, tw = Math.round(Math.sin(S.time * 3));
    MR(3, y + 10, 1, 2 - ph, FELL_D); MR(5, y + 10, 1, 2 - (1 - ph), FELL_D);
    MR(8, y + 10, 1, 2 - (1 - ph), FELL_D); MR(10, y + 10, 1, 2 - ph, FELL_D);
    MB(2, y + 5 - sitzt, 10, 6 + sitzt, FELL);
    MR(3, y + 8, 8, 1, FELL_D);
    MR(1, y + 2 + tw - sitzt * 2, 1, 4, FELL); MP(0, y + 1 + tw - sitzt * 2, FELL);
    MB(8, y + 1 - sitzt, 6, 5, FELL);
    MP(8, y - sitzt, INK); MP(13, y - sitzt, INK);
    MP(11, y + 3 - sitzt, INK); MP(13, y + 4 - sitzt, C.cheek);
    MR(8, y + 6 - sitzt, 5, 1, LILA); MP(10, y + 7 - sitzt, GOLD);
    MR(9, y - 1 - sitzt, 4, 1, GOLD); MP(9, y - 2 - sitzt, GOLD); MP(12, y - 2 - sitzt, GOLD);
  }

  // Laterne 10×30
  function drawLaterne(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    R(x + 4, y + 9, 2, 20, C.greyDark); R(x + 4, y + 9, 1, 20, C.grey);
    R(x + 2, y + 29, 6, 1, INK);
    box(x + 1, y + 1, 8, 8, LILA_D);
    R(x + 2, y + 2, 6, 6, s.on ? LICHT_AN : LICHT_AUS);
    R(x + 2, y + 2, 2, 1, WEISS);
    R(x + 2, y, 6, 1, GOLD); P(x + 2, y - 1, GOLD); P(x + 5, y - 1, GOLD); P(x + 7, y - 1, GOLD);
  }

  // Formhecke 18×22 (variant: Kugel, Herz, Kegel)
  function drawHecke(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    const v = (((s.variant | 0) % 3) + 3) % 3;
    box(x + 5, y + 16, 8, 6, TOPF); R(x + 6, y + 17, 6, 1, TOPF_L); R(x + 6, y + 20, 6, 1, TOPF_D);
    R(x + 8, y + 12, 2, 4, HOLZ_D);
    if (v === 0) {
      R(x + 5, y + 1, 8, 12, HECKE); R(x + 3, y + 3, 12, 8, HECKE);
      R(x + 5, y + 2, 3, 2, HECKE_L); R(x + 11, y + 8, 3, 3, HECKE_D);
    } else if (v === 1) {
      R(x + 2, y + 2, 6, 5, HECKE); R(x + 10, y + 2, 6, 5, HECKE);
      R(x + 3, y + 6, 12, 3, HECKE); R(x + 5, y + 9, 8, 2, HECKE); R(x + 7, y + 11, 4, 1, HECKE);
      R(x + 3, y + 3, 2, 1, HECKE_L); R(x + 12, y + 7, 2, 2, HECKE_D);
    } else {
      for (let k = 0; k < 5; k++) R(x + 8 - k, y + k * 2 + 2, 2 + k * 2, 2, k % 2 ? HECKE_D : HECKE);
      P(x + 8, y + 1, HECKE_L);
    }
    if (s.open > 0) { P(x + 5, y + 4, C.pink); P(x + 12, y + 5, C.yellow); P(x + 8, y + 8, WEISS); P(x + 4, y + 9, C.pink); }
  }

  // Schlosstor 28×38
  function drawTor(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    for (let i = 0; i < 2; i++) {
      const px = x + i * 22;
      box(px, y + 9, 6, 29, STEIN);
      R(px + 1, y + 10, 1, 27, WEISS);
      R(px + 1, y + 20, 4, 1, STEIN_D); R(px + 1, y + 30, 4, 1, STEIN_D);
      R(px, y + 6, 6, 3, DACH); R(px + 1, y + 4, 4, 2, DACH); R(px + 2, y + 2, 2, 2, DACH_D);
      const f = s.open > 0 ? Math.floor(S.time * 4) % 2 : 0;
      R(px + 2, y - 2, 1, 4, C.greyDark);
      R(px + 3, y - 2 + (i ? f : 1 - f), 3, 2, i ? ROSA : BLAU);
    }
    R(x + 6, y + 13, 16, 1, GOLD_D);
    R(x + 7, y + 11, 3, 2, GOLD); R(x + 18, y + 11, 3, 2, GOLD);
    R(x + 10, y + 10, 8, 1, GOLD);
    P(x + 13, y + 9, GOLD); P(x + 14, y + 9, GOLD); P(x + 14, y + 8, C.red);
    R(x + 14, y + 14, 1, 2, C.greyDark);
    box(x + 12, y + 16, 4, 3, GOLD); P(x + 13, y + 19, GOLD_D);
    R(x + 6, y + 14, 1, 24, GOLD_D); R(x + 21, y + 14, 1, 24, GOLD_D);
    R(x + 7, y + 22, 2, 1, GOLD_D); R(x + 19, y + 22, 2, 1, GOLD_D);
  }

  // Wegweiser 14×28
  function drawWegweiser(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    R(x + 5, y + 10, 3, 18, HOLZ_D); R(x + 5, y + 10, 1, 18, C.woodLight);
    box(x, y + 1, 13, 10, LILA_L);
    R(x + 13, y + 3, 1, 6, LILA_D); P(x + 14, y + 5, LILA_D); P(x + 14, y + 6, LILA_D);
    R(x + 3, y + 5, 7, 4, STEIN);
    R(x + 3, y + 3, 2, 2, DACH); R(x + 8, y + 3, 2, 2, DACH); P(x + 6, y + 4, DACH);
    P(x + 6, y + 7, HOLZ_D); P(x + 6, y + 8, HOLZ_D);
    P(x + 4, y + 2, ROSA);
  }

  // Bewegliche Dinge (type.tick, ohne Allokation). benutzer: Wer benutzt dieses Objekt gerade?
  function benutzer(S, o) {
    let n = 0;
    for (let i = 0; i < S.chars.length; i++) {
      const c = S.chars[i];
      if (c.mode === 'use' && c.use && c.use.objId === o.id) n++;
    }
    return n;
  }
  function wegVon(o) {
    const L = PS.Loc.of(o), lv = L && L.levels ? L.levels[o.level | 0] : null;
    return lv && lv.walk ? lv.walk : [6, L.width - 6];
  }
  // Heimplatz hx, genaue Lage fx (nicht gespeichert). Hat das Kind das Ding verschoben, ist dort jetzt daheim.
  function heim(o, s) {
    if (!(s.hx >= 0)) s.hx = o.x;
    if (!(typeof s.fx === 'number' && isFinite(s.fx))) s.fx = o.x;
    else if (Math.abs(Math.round(s.fx) - o.x) > 1) { s.fx = s.hx = o.x; s.zx = -1; }
  }
  // Ein Stück weiter (Kernpflege K7: PS.World.moveObject, Ortsgrenzen, objectMoved). Lehnt der Kern ab, bleibt
  // das Ding stehen und fx folgt o.x, damit heim() es nicht für vom Kind verschoben hält. @returns {boolean} bewegt
  function schiebe(S, o, x) {
    x = Math.round(x);
    if (x === o.x) return true;
    if (PS.World.moveObject(S, o, { x, reason: N('unterwegs') }) && o.x === x) return true;
    o.state.fx = o.x;
    return false;
  }

  // Kutsche: mit Fahrgästen hin und her (hx −50 … +30), sonst heim
  function tickKutsche(S, o, dt) {
    const s = o.state;
    if (o.held) return;
    heim(o, s);
    const weg = wegVon(o), w = 52;
    const lo = Math.max(weg[0], Math.min(s.hx, s.hx - 50)), hi = Math.max(lo, Math.min(weg[1] - w, s.hx + 30));
    if (benutzer(S, o) > 0) {
      let dir = s.dir < 0 ? -1 : 1;
      let nx = s.fx + dir * TUNE.fahrtTempo * dt;
      if (nx >= hi) { nx = hi; dir = -1; } else if (nx <= lo) { nx = lo; dir = 1; }
      s.fx = nx;
      if (!schiebe(S, o, nx)) dir = -dir;   // kommt nicht weiter: umkehren
      s.dir = dir;
      s.fahrt = (s.fahrt || 0) + dt;
      for (let i = 0; i < S.chars.length; i++) {
        const c = S.chars[i];
        if (c.mode !== 'use' || !c.use || c.use.objId !== o.id) continue;
        c.x = U.clamp(o.x + API.kutschSitzX(o, c.use.slot ? 1 : 0), weg[0], weg[1]);
        c.dir = dir;
      }
      s.klapp = (s.klapp || 0) - dt;
      if (s.klapp <= 0) {
        s.klapp = 0.6;
        if (PS.Sim.isVisible(S, ortVon(o))) {
          sfx(N('hoof_clop'), { at: o, pitch: U.rand(0.92, 1.08), volume: 0.6 });
          PS.Sim.puff(S, ortVon(o), N('staub'), o.x + (dir > 0 ? 40 : 12), PS.Loc.of(o).floorY(o.level | 0) - 1, 2, { spread: 3, vy: -6, g: 20, life: 0.8 });
        }
      }
    } else {
      s.fahrt = 0;
      if (Math.abs(s.fx - s.hx) > 0.5) {
        s.dir = s.hx > s.fx ? 1 : -1;
        s.fx = U.approach(s.fx, s.hx, 12 * dt);
        if (!schiebe(S, o, s.fx)) s.fx = s.hx = o.x;   // Heimplatz unerreichbar: hier ist jetzt daheim
      } else {
        s.fx = s.hx; schiebe(S, o, s.hx); s.dir = 1;
      }
    }
  }

  // Katze: streift um hx ± 26 im Zimmer, schläft nachts, hält still beim Streicheln
  function tickKatze(S, o, dt) {
    const s = o.state;
    if (o.held) return;
    heim(o, s);
    s.schlaf = PS.Cal.daylight(S) < 0.4 ? 1 : 0;
    if (s.open > 0 || s.schlaf || benutzer(S, o) > 0) { s.lauf = 0; return; }
    if (!(s.zx >= 0)) {
      s.warte = (s.warte || 0) - dt;
      s.lauf = 0;
      if (s.warte > 0) return;
      const weg = wegVon(o), L = PS.Loc.of(o), lv = o.level | 0;   // im Zimmer bleiben (placeX), nie durch eine Wand
      s.zx = L.placeX(lv, U.clamp(Math.round(s.hx + U.rand(-26, 26)), weg[0], weg[1] - 14), 14);
      // Der Weg dorthin darf keine Wand kreuzen: sonst stünde die Katze beim Speichern in der Wand und käme nach dem
      // Laden woanders heraus (L.placeX beim Laden). Dann lieber zum Heimplatz.
      const a = Math.min(Math.round(s.fx), s.zx), b = Math.max(Math.round(s.fx), s.zx);
      for (let x = a; x <= b; x += 2) if (L.placeX(lv, x, 14) !== x) { s.zx = L.placeX(lv, Math.round(s.hx), 14); break; }
    }
    const d = s.zx - s.fx;
    if (Math.abs(d) <= 14 * dt) {
      s.fx = s.zx; s.zx = -1; s.warte = U.rand(3, 8); s.lauf = 0;
    } else {
      s.dir = d > 0 ? 1 : -1; s.fx += s.dir * 14 * dt; s.lauf = 1;
    }
    if (!schiebe(S, o, s.fx)) { s.zx = -1; s.lauf = 0; s.warte = 2; }   // kommt nicht weiter: stehen bleiben
  }

  function tickSpieluhr(S, o, dt) {
    const s = o.state;
    if (!(s.spielt > 0)) return;
    s.spielt = Math.max(0, s.spielt - dt);
    s.lied = (s.lied || 0) + dt;
    if (s.lied >= 2.4) {
      s.lied = 0;
      if (s.spielt > 1 && PS.Sim.isVisible(S, ortVon(o))) {
        sfx(N('musicbox_melody'), { at: o, volume: 0.8 });
        const r = rechteck(o);
        PS.Sim.puff(S, ortVon(o), 'note', r.cx, r.y - 4, 1, { vy: -16 });
      }
    }
  }

  function tickBrunnen(S, o, dt) { if (o.state.bogen > 0) o.state.bogen = Math.max(0, o.state.bogen - dt); }

  // Antippen (ohne Figur): Bild und Ton im selben Bild
  const weiter = (v, n) => (((Math.floor(v || 0) + 1) % n) + n) % n;
  function tapThron(S, o, r) {
    o.state.open = 1.5;
    o.state.wiggle = 0.6;
    sfx(N('royal_fanfare'), { at: o, volume: 0.8 });
    puff(S, o, 'sparkle', r.cx, r.y + 2, 6, { spread: 6, color: o.state.variant === 1 ? HELLBLAU : GOLD });
  }
  function tapKronkissen(S, o, r) {
    o.state.wahl = weiter(o.state.wahl, 3);
    o.state.wiggle = 1;
    o.state.open = 1.4;
    sfx(N('crown_ding'), { at: o, pitch: 1 + o.state.wahl * 0.08 });
    puff(S, o, 'sparkle', r.cx, r.y, 4, { spread: 4 });
  }
  function tapLicht(S, o, r) {
    o.state.on = !o.state.on;
    sfx('lamp', { at: o });
    if (o.state.on) puff(S, o, 'sparkle', r.cx, r.y + 4, 3, { spread: 4 });
  }
  function tapKronleuchter(S, o, r) {
    o.state.on = !o.state.on;
    o.state.wiggle = 1;
    o.state.open = 1.4;
    sfx(N('crystal_tinkle'), { at: o, pitch: o.state.on ? 1.05 : 0.95 });
    puff(S, o, N('kristall'), r.cx, r.y + r.h, 5, { spread: 9, vy: 6, g: 40, life: 1 });
  }
  function tapSpieluhr(S, o, r) {
    o.state.wiggle = 0.6;
    if (o.state.spielt > 0) {
      o.state.spielt = 0;
      sfx('tap', { at: o, pitch: 1.2 });
      puff(S, o, 'sparkle', r.cx, r.y + 4, 2, { spread: 3 });
    } else {
      API.spieluhrAn(S, o, null, 14);
    }
  }
  function tapTanzflaeche(S, o, r) {
    o.state.open = 1.6;
    sfx('sparkle', { at: o });
    puff(S, o, 'note', r.x + 20, r.y - 6, 1, { vy: -16 });
    puff(S, o, 'note', r.x + r.w - 20, r.y - 6, 1, { vy: -16 });
    puff(S, o, 'sparkle', r.cx, r.y - 2, 6, { spread: 40, vy: -10, color: ROSA });
  }
  function tapTorte(S, o, r) {
    const s = o.state;
    if ((s.stueck | 0) >= 3) {   // fast aufgegessen: aus der Schlossküche kommt eine neue Torte
      s.stueck = 0;
      sfx(N('oven_ding'), { at: o });
      PS.Sim.later(S, 0.2, 'sparkle', { at: o });
      puff(S, o, 'sparkle', r.cx, r.y + 6, 10, { spread: 9 });
    } else {
      s.wahl = weiter(s.wahl, 4);
      s.wiggle = 1;
      sfx('pop', { at: o, pitch: 1.1 });
      puff(S, o, N('streusel'), r.cx, r.y + 2, 8, { spread: 6, vy: -36, g: 140, life: 0.9, floor: r.y + 19 });
    }
  }
  function tapOfen(S, o, r) {
    o.state.on = !o.state.on;
    sfx(o.state.on ? 'stove' : 'tap', { at: o });
    if (o.state.on) puff(S, o, 'steam', r.cx, r.y + 2, 3, { vy: -14, life: 1.4 });
  }
  function tapTeleskop(S, o, r) {
    o.state.wahl = weiter(o.state.wahl, 3);
    o.state.open = 1.6;
    sfx(N('telescope_twinkle'), { at: o });
    puff(S, o, N('sternschnuppe'), r.cx + (o.state.wahl - 1) * 8, r.y - 10, 1, { vx: -24, vy: 8, life: 1.2 });
  }
  function tapBett(S, o, r) {
    o.state.on = !o.state.on;   // Vorhänge auf/zu
    sfx(N('curtain_swish'), { at: o });
    puff(S, o, 'sparkle', r.cx, r.y + 4, 3, { spread: 12, color: ROSA });
  }
  function tapSchrank(S, o, r) {
    o.state.open = 1.6;
    sfx('wardrobe', { at: o });
    puff(S, o, 'sparkle', r.cx, r.y + 10, 4, { spread: 8, color: ROSA });
  }
  function tapBrunnen(S, o, r) {
    const s = o.state;
    s.open = 1.6;
    s.wahl = weiter(s.wahl, 3);
    if (s.wahl === 0) s.bogen = 4;   // jedes dritte Mal ein Regenbogen
    sfx(N('fountain_splash'), { at: o });
    puff(S, o, N('tropfen'), r.cx, r.y + 2, 8, { spread: 8, vy: -40, g: 160, life: 0.9, floor: r.y + 22 });
  }
  function tapKutsche(S, o, r) {
    o.state.open = 1.4;
    sfx(N('pony_neigh'), { at: o });
    PS.Sim.later(S, 0.5, N('carriage_bells'), { at: o, volume: 0.7 });
    const kopf = o.state.dir < 0 ? r.x + 4 : r.x + r.w - 4;
    puff(S, o, 'heart', kopf, r.y - 2, 1, { vy: -14 });
  }
  function tapKatze(S, o, r) {
    o.state.open = 1.6;
    o.state.zx = -1;
    sfx('meow', { at: o, pitch: 1.3 });
    PS.Sim.later(S, 0.6, 'purr', { at: o, volume: 0.6 });
    puff(S, o, 'heart', r.cx, r.y - 2, 2, { vy: -14 });
  }
  function tapHecke(S, o, r) {
    o.state.open = 1.6;
    o.state.wiggle = 1;
    sfx('pop', { at: o });
    puff(S, o, 'flower', r.cx, r.y + 4, 3, { spread: 6, vy: -18 });
  }
  function tapTor(S, o, r) {
    o.state.open = 1.6;
    sfx(N('carriage_bells'), { at: o, pitch: 1.2, volume: 0.8 });
    puff(S, o, 'sparkle', r.cx, r.y + 12, 4, { spread: 8 });
  }
  function tapWegweiser(S, o, r) {
    o.state.wiggle = 1.2;
    sfx(N('crown_ding'), { at: o, volume: 0.7 });
    puff(S, o, 'sparkle', r.cx, r.y + 4, 3, { spread: 5 });
  }

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5.4, art/schloss.json): sprite(o, S, night) → Frame-Name, Zustände genau wie die alten
  // draw-Funktionen (die bis H3 als Rückfall bleiben: fehlt ein Bild oder lädt es noch, zeichnen sie wie bisher).
  // Animationen über die frameTags (PS.Sprites.anim), Funkeln im selben Takt wie bisher (blink).
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag);
  const funkeln = (s, S, hz) => (s.open > 0 && blink(S, hz) ? '.funkeln' : '');
  const drei = (v) => (((v | 0) % 3) + 3) % 3;
  const KISSEN = ['krone', 'diadem', 'kranz'];
  const SORTE = ['erdbeer', 'schoko', 'zitrone', 'minze'], STUECK = ['voll', 'angeschnitten', 'halb', 'rest'];
  const ROHR = ['links', 'oben', 'rechts'];
  const bildThron = (o, S) => N('thron') + (o.state.variant === 1 ? '.v1' : '') + funkeln(o.state, S, 3);
  const bildKronkissen = (o, S) => N('kronkissen.') + KISSEN[drei(o.state.wahl)] + funkeln(o.state, S, 3);
  function bildKronleuchter(o, S) {
    const s = o.state, name = N('kronleuchter.') + (s.on ? 'an' : 'aus');
    return s.wiggle > 0 || s.open > 0 ? anim(name + '.klingen', S.time) : name;
  }
  const anAus = (typ) => (o) => N(typ) + (o.state.on ? '.an' : '.aus');
  const bildSpieluhr = (o, S) => (o.state.spielt > 0 ? anim(N('spieluhr.an'), S.time) : N('spieluhr.aus'));
  function bildTanzflaeche(o) {   // Schimmer-Welle: k wie in drawTanzflaeche (läuft mit s.open ab)
    const s = o.state;
    if (!(s.open > 0)) return N('tanzflaeche');
    return N('tanzflaeche.schimmer.') + (((Math.floor((1.6 - s.open) * 8) % 12) + 12) % 12);
  }
  function bildTorte(o) {
    const s = o.state;
    return N('riesentorte.') + SORTE[(((s.wahl | 0) % 4) + 4) % 4] + '.' + STUECK[U.clamp(s.stueck | 0, 0, 3)];
  }
  const bildOfen = (o, S, night) => N('schlossofen.') + (o.state.on ? 'an' : night ? 'aus.nacht' : 'aus');
  function bildTeleskop(o, S, night) {
    const s = o.state;
    return N('teleskop.') + ROHR[drei(s.wahl)] + (night ? '.nacht' : '') + ((night || s.open > 0) && blink(S, 2) ? '.funkeln' : '');
  }
  const bildHimmelbett = (o) => N('himmelbett.') + (o.state.on ? 'zu' : 'offen');
  const bildTruhe = (o) => N('kleidertruhe.') + (o.state.open > 0 ? 'offen' : 'zu');
  function bildBrunnen(o, S, night) {   // Fontäne hoch (open), Regenbogen (bogen, nur am Tag), Wasser plätschert
    const s = o.state, hoch = s.open > 0, bogen = s.bogen > 0 && !night;
    return anim(N('springbrunnen.') + (bogen ? (hoch ? 'bogen.hoch' : 'bogen') : hoch ? 'hoch' : 'ruhig'), S.time);
  }
  function bildKutsche(o, S) {          // fährt (Beine, Speichen) vor wiehert (Kopf hoch)
    const s = o.state;
    if (s.fahrt > 0) return anim(N('kutsche.fahrt'), S.time);
    return s.open > 0 ? N('kutsche.wiehern') : N('kutsche');
  }
  function bildKatze(o, S) {
    const s = o.state;
    if (s.schlaf && !(s.open > 0)) return N('schlosskatze.schlaf');
    if (s.open > 0) return N('schlosskatze.sitzt');
    return anim(N(s.lauf > 0 ? 'schlosskatze.lauf' : 'schlosskatze.steht'), S.time);
  }
  function bildHecke(o) {
    const s = o.state, v = drei(s.variant);
    return N('hecke') + (v ? '.v' + v : '') + (s.open > 0 ? '.bluehen' : '');
  }
  const bildTor = (o, S) => (o.state.open > 0 ? anim(N('tor.wehen'), S.time) : N('tor'));

  // Pony-Kutsche und Schlosskatze schauen nach state.dir: der Kern spiegelt das Bild in seinem Rechteck (spriteOpts,
  // mit Anker-Slice um x + w). Fehlt das Bild oder lädt es noch, spiegelt der alte Code selbst.
  const GESPIEGELT = Object.freeze({ flip: true });
  const blick = (o) => (o.state.dir < 0 ? GESPIEGELT : null);

  // Typen (02 §4.2). Thron, Himmelbett, Spieluhr und Wegweiser sind in der Kiste ausgeblendet (Dubletten zu
  // wohnstile/sternenhimmel, die Landkarte ersetzt Wegweiser); bleiben für das Schloss und alte Spielstände.
  const types = {
    [N('thron')]: {
      w: 18, h: 28, movable: true, layer: PS.LAYER.FURN, place: 'innen', tags: ['schloss', 'thron', 'sitz'],
      catalog: { group: 'deko', order: 66, price: 8, hidden: true },
      state: { variant: 0 }, persist: ['variant'],
      sprite: bildThron, draw: drawThron, tap: tapThron,
      use: {
        ads: { fun: 8 }, dur: 8, pose: N('thronen'), slots: [9], sitY: 10, stages: ALLE,
        sfx: N('royal_fanfare'),
        start(S, c, o) { if (imSchloss(c) && !API.krone(S, c)) API.setzeKrone(S, c, o.state.variant === 1 ? 2 : 1); },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
          puff(S, o, 'star', c.x, c.y - 30, 2, { vy: -16 });
        },
      },
    },
    [N('kronkissen')]: {
      w: 12, h: 18, movable: true, layer: PS.LAYER.SMALL, place: 'innen', tags: ['schloss', 'krone'],
      catalog: { group: 'deko', order: 67, price: 3 },
      state: { wahl: 0 }, persist: ['wahl'],
      sprite: bildKronkissen, draw: drawKronkissen, tap: tapKronkissen,
      use: {
        dur: 1.5, pose: N('kroenen'), slots: [-4], stages: ALLE,
        end(S, c, o, interrupted) {
          if (interrupted) return;
          if (!imSchloss(c)) {   // Kronen gibt es nur im Schloss; zu Hause nur ein Funkeln über dem Kopf
            puff(S, c, 'sparkle', c.x, API.kopfY(c), 6, { spread: 5, vy: -18, color: GOLD });
            return sfx(N('crown_ding'), { at: c });
          }
          const k = ((o.state.wahl | 0) % 3) + 1;
          API.setzeKrone(S, c, API.krone(S, c) === k ? 0 : k);   // gleiche Krone noch einmal: wieder ab
        },
      },
    },
    [N('kronleuchter')]: {
      w: 24, h: 14, ceiling: true, movable: false, layer: PS.LAYER.WALL, place: 'innen', tags: ['schloss', 'licht', 'lampe'],
      light: 'room', sprite: bildKronleuchter, draw: drawKronleuchter, tap: tapKronleuchter,
    },
    [N('wandleuchte')]: {
      w: 10, h: 12, wall: 34, movable: true, layer: PS.LAYER.WALL, place: 'innen', tags: ['schloss', 'licht', 'lampe'],
      light: 'room', sprite: anAus('wandleuchte'), draw: drawWandleuchte, tap: tapLicht,
    },
    [N('spieluhr')]: {
      w: 14, h: 20, movable: true, layer: PS.LAYER.SMALL, place: 'innen', tags: ['schloss', 'musik', 'spielzeug'],
      catalog: { group: 'spielen', order: 66, price: 4, hidden: true }, skill: 'musik',
      state: { spielt: 0, lied: 0 }, persist: [],
      sprite: bildSpieluhr, draw: drawSpieluhr, tap: tapSpieluhr, tick: tickSpieluhr,
      use: {
        ads: { fun: 6 }, dur: 2, pose: N('aufziehen'), slots: [-4], stages: ALLE,
        end(S, c, o, interrupted) { if (!interrupted) API.spieluhrAn(S, o, c); },
      },
    },
    [N('tanzflaeche')]: {
      w: 96, h: 4, movable: false, layer: PS.LAYER.BACK, place: 'innen', tags: ['schloss', 'tanzen', 'musik'],
      skill: 'musik',
      sprite: bildTanzflaeche, draw: drawTanzflaeche, tap: tapTanzflaeche,
      hit(o, x, y, r) { return x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.y - 16 && y <= r.y + r.h + 4; },
      use: {
        ads: { fun: 12 }, dur: 8, pose: N('walzer'), slots: [12, 36, 60, 84], stages: ALLE,
        appeal(S, c, o) { return API.spielendeUhr(S, ortVon(o)) ? 3 : 0.6; },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          PS.Feelings.cause(S, c, 'gluecklich', { staerke: 1, quelle: ID });
        },
      },
    },
    [N('riesentorte')]: {
      w: 26, h: 30, movable: true, layer: PS.LAYER.FURN, place: 'innen', tags: ['schloss', 'essen', 'tisch', 'torte'],
      state: { wahl: 0, stueck: 0 }, persist: ['wahl', 'stueck'],
      sprite: bildTorte, draw: drawTorte, tap: tapTorte,
      use: {
        ads: { hunger: 12, fun: 3 }, dur: 5, pose: N('naschen'), slots: [-4, 30], stages: ALLE,
        rateMod(S, c, o) { return (o.state.stueck | 0) >= 3 ? 0.5 : 1; },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          o.state.stueck = Math.min(3, (o.state.stueck | 0) + 1);
          API.zaehle(S, 'torten');
          if (!c.item) PS.Sim.give(S, c, N('tortenstueck'), {});   // ein Stück zum Mitnehmen
          PS.Feelings.cause(S, c, 'zufrieden', { staerke: 1, quelle: ID });
          const r = rechteck(o);
          puff(S, o, N('streusel'), r.cx, r.y + 6, 5, { spread: 6, vy: -30, g: 140, life: 0.8, floor: r.y + 19 });
        },
      },
    },
    [N('schlossofen')]: {
      w: 20, h: 22, movable: true, layer: PS.LAYER.FURN, place: 'innen', tags: ['schloss', 'herd', 'kochen'],
      skill: 'kochen', resetOnLoad: { on: false },
      sprite: bildOfen, draw: drawOfen, tap: tapOfen,
      use: {
        ads: { hunger: 9 }, dur: 6, pose: 'cook', slots: [10], stages: ['teen', 'erwachsen', 'senior'],
        sfx: 'stove', turnOn: true,
        end(S, c, o, interrupted) {
          if (benutzer(S, o) <= 1) o.state.on = false;
          if (interrupted) return;
          sfx(N('oven_ding'), { at: o });
          if (!c.item) PS.Sim.give(S, c, N('toertchen'), {});
          const r = rechteck(o);
          puff(S, o, 'steam', r.cx, r.y + 6, 3, { vy: -14, life: 1.4 });
        },
      },
    },
    [N('teleskop')]: {
      w: 16, h: 22, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['schloss', 'sterne'], skill: 'lernen',
      state: { wahl: 0 }, persist: ['wahl'],
      sprite: bildTeleskop, draw: drawTeleskop, tap: tapTeleskop,
      use: {
        ads: { fun: 9 }, dur: 7, pose: N('gucken'), slots: [17], stages: ALLE,
        sfx: N('telescope_twinkle'),
        appeal(S) { return PS.Cal.daylight(S) < 0.5 ? 1.8 : 1; },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          PS.Feelings.cause(S, c, 'inspiriert', { staerke: 2, quelle: ID });
          if (PS.Cal.daylight(S) < 0.5) API.zaehle(S, 'sterne');
        },
      },
    },
    [N('himmelbett')]: {
      w: 40, h: 30, movable: true, layer: PS.LAYER.FURN, place: 'innen', tags: ['schloss', 'bett'],
      catalog: { group: 'schlafen', order: 66, price: 10, hidden: true },
      state: { on: false }, persist: ['on'],
      sprite: bildHimmelbett, draw: drawHimmelbett, tap: tapBett,
      use: { ads: { energy: 7 }, dur: 0, pose: 'lie', slots: [13, 28], sitY: 12, stages: ALLE },
    },
    [N('kleidertruhe')]: {
      w: 22, h: 32, movable: true, layer: PS.LAYER.TALL, place: 'innen', tags: ['schloss', 'kleider', 'schrank'],
      sprite: bildTruhe, draw: drawSchrank, tap: tapSchrank,
      use: {
        dur: 1.6, pose: N('umziehen'), slots: [11], stages: ALLE, sfx: 'wardrobe',
        start(S, c, o) { o.state.open = 1.6; },
        end(S, c, o, interrupted) { if (!interrupted) API.naechstesGewand(S, c); },
      },
    },
    [N('springbrunnen')]: {
      w: 30, h: 26, movable: false, layer: PS.LAYER.TALL, place: 'aussen', tags: ['schloss', 'wasser', 'brunnen'],
      state: { wahl: 0, bogen: 0 }, persist: ['wahl'],
      sprite: bildBrunnen, draw: drawBrunnen, tap: tapBrunnen, tick: tickBrunnen,
      use: {
        ads: { hygiene: 6, fun: 5 }, dur: 5, pose: N('planschen'), slots: [-3, 33], stages: ALLE,
        sfx: N('fountain_splash'),
        appeal(S) { return PS.Env.weather(S) === 'regen' || PS.Cal.season(S) === 'winter' ? 0.4 : 1.2; },
      },
    },
    [N('kutsche')]: {
      w: 52, h: 30, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['schloss', 'pony', 'fahrzeug'],
      state: { dir: 1, hx: -1, fahrt: 0 }, persist: ['hx'],
      sprite: bildKutsche, spriteOpts: blick, draw: drawKutsche, tap: tapKutsche, tick: tickKutsche,
      use: {
        ads: { fun: 13 }, dur: 12, pose: N('kutsche'), slots: [10, 21], sitY: 8, stages: ALLE,
        sfx: N('carriage_bells'),
        start(S, c, o) {
          const wie = API.bezahlen(S, TUNE.kutschPreis, N('kutsche'));
          API.zaehle(S, 'fahrten');
          sfx(N('pony_neigh'), { at: o, volume: 0.7 });
          if (wie === 'geschenkt') puff(S, o, 'heart', c.x, c.y - 26, 2, { vy: -14 });
          PS.Feelings.cause(S, c, 'aufgeregt', { staerke: 2, quelle: ID });
          PS.emit(N('kutschfahrt'), { S, o, c });
        },
      },
    },
    [N('schlosskatze')]: {
      w: 14, h: 12, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['schloss', 'tier'],
      state: { dir: -1, hx: -1, zx: -1, lauf: 0, schlaf: 0 }, persist: ['hx'],
      sprite: bildKatze, spriteOpts: blick, draw: drawKatze, tap: tapKatze, tick: tickKatze,
      use: {
        ads: { fun: 10 }, dur: 4, pose: N('streicheln'), slots: [-5, 19], stages: ALLE,
        sfx: 'purr',
        end(S, c, o, interrupted) { if (!interrupted) PS.Feelings.cause(S, c, 'gluecklich', { staerke: 1, quelle: ID }); },
      },
    },
    [N('laterne')]: {
      w: 10, h: 30, movable: false, layer: PS.LAYER.TALL, place: 'aussen', tags: ['schloss', 'licht'],
      sprite: anAus('laterne'), draw: drawLaterne, tap: tapLicht,
    },
    [N('hecke')]: {
      w: 18, h: 22, movable: true, layer: PS.LAYER.BACK, place: 'aussen', tags: ['schloss', 'pflanze'],
      state: { variant: 0 }, persist: ['variant'],
      sprite: bildHecke, draw: drawHecke, tap: tapHecke,
    },
    [N('tor')]: {
      w: 28, h: 38, movable: false, layer: PS.LAYER.BACK, place: 'aussen', tags: ['schloss', 'tor'],
      portal: { to: 'zuhause' },
      sprite: bildTor, draw: drawTor, tap: tapTor,
    },
    [N('wegweiser')]: {
      w: 14, h: 28, movable: true, layer: PS.LAYER.SMALL, place: 'aussen', tags: ['schloss', 'tor'],
      catalog: { group: 'draussen', order: 66, price: 3, hidden: true },
      portal: { to: 'schloss', arriveAt: N('tor') },
      sprite: N('wegweiser'), draw: drawWegweiser, tap: tapWegweiser,
    },
  };

  // Hand-Dinge (höchstens 12 Rechtecke, an F.handR); HD: item.<name> mit Pivot = Handpunkt (Figuren-Ebenen hd/figuren)
  const items = {
    [N('tortenstueck')]: {
      sprite: 'item.' + N('tortenstueck'),
      draw(x, y) {
        x = Math.round(x); y = Math.round(y);
        R(x - 2, y - 3, 5, 3, TEIG[0]); R(x - 2, y - 4, 5, 1, WEISS); P(x, y - 5, C.red); P(x + 2, y - 2, TEIG_D[0]);
      },
      use: { ads: { hunger: 12, fun: 2 }, dur: 3, pose: N('naschen'), consume: true },
      wert: 1, stages: ALLE,
    },
    [N('toertchen')]: {
      sprite: 'item.' + N('toertchen'),
      draw(x, y) {
        x = Math.round(x); y = Math.round(y);
        R(x - 1, y - 2, 3, 2, TUCH); P(x - 1, y - 1, TUCH_D); R(x - 2, y - 4, 5, 2, ROSA); P(x, y - 5, C.red);
      },
      use: { ads: { hunger: 10, fun: 3 }, dur: 3, pose: N('naschen'), consume: true },
      wert: 1, stages: ALLE,
    },
  };

  PS.Packs.addTo(ID, { types, items });
  Object.assign(API, { _dinge: { tickKutsche, tickKatze, tickSpieluhr, benutzer } });
})(globalThis.PS = globalThis.PS || {});
