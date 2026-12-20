// Pack „Baustelle“, Teil 3: Dinge mit Zeichnung, Antippen und Benutzen; Helm und Warnweste als charLayers.
// Kein Text im Bild. Umrisse über box(), Licht von oben links, höchstens 120 Rechtecke je Ding (meist unter 60).
// Bewegung nur über S.time und Laufzeitfelder (_t0/_dur aus maschineAn), nie über den Zufall.
// Stand HD (plan/04 H2 Teil 2): Jedes Ding hat sprite (Blatt art/baustelle.*), bewegliche Teile zeichnet overlay
// (Abschnitt „HD-Bilder“); die draw-Funktionen bleiben Rückfall, solange ein Bild fehlt oder noch lädt (bis H3).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'baustelle';
  const N = (k) => ID + ':' + k;
  const API = PS.Packs.def(ID).api;   // 00-pack.js lädt vorher
  const SND = API.SND, FARBEN = API.FARBEN, BEDARF = API.BEDARF, POSE = API.POSE;

  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const KINDER = ['kleinkind', 'kind', 'teen'];
  const GROSSE = ['teen', 'erwachsen', 'senior'];
  const HELFER = ['kind', 'teen', 'erwachsen', 'senior'];
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  function puff(S, o, kind, x, y, n, opts) { if (PS.Sim.isVisible(S, o.loc)) PS.Sim.puff(S, o.loc, kind, x, y, n, opts); }

  // Farben (einmal gemischt, nie pro Bild)
  const sh = (c, t) => U.mix(c, C.ink, t || 0.3);
  const li = (c, t) => U.mix(c, C.white, t || 0.35);
  const GELB = U.mix(C.yellow, C.orange, 0.3), GELB_D = sh(GELB), GELB_L = li(GELB);
  const ORANGE = C.orange, ORANGE_D = sh(C.orange), ORANGE_L = li(C.orange);
  const METALL = C.grey, METALL_D = C.greyDark, METALL_L = C.greyLight;
  const REIFEN = U.mix(C.greyDark, C.ink, 0.45);
  const BETON = '#c9c3bb', BETON_D = sh('#c9c3bb', 0.2), BETON_L = li('#c9c3bb', 0.4);
  const ZIEGEL = '#d9714f', ZIEGEL_D = sh('#d9714f', 0.25), ZIEGEL_L = li('#d9714f');
  const MOERTEL = '#ece2d2';
  const ERDE = C.soil, ERDE_D = C.soilDark, ERDE_L = li(C.soil, 0.3);
  const SAND = '#f5dc9b', SAND_D = sh('#f5dc9b', 0.18), SAND_L = li('#f5dc9b', 0.45);
  const KIES = '#bdb2a6', KIES_D = sh('#bdb2a6', 0.22), KIES_L = li('#bdb2a6', 0.4);
  const HOLZ = C.wood, HOLZ_D = C.woodDark, HOLZ_L = C.woodLight;
  const GLAS = C.glass, GLAS_N = C.glassNight, GLANZ = C.white;
  const LICHT_AN = '#fff3b0', REFLEX = '#fff3b0';
  const WAGEN = U.mix(C.green, C.teal, 0.4), WAGEN_D = sh(WAGEN), WAGEN_L = li(WAGEN);
  const KARRE = C.green, KARRE_D = sh(C.green), KARRE_L = li(C.green);
  const INNEN = U.mix(C.inkSoft, C.white, 0.3);
  const DACH = C.roof, DACH_D = C.roofDark, DACH_L = C.roofLight;
  const HAUT = ['#f6d0b1', '#d9a07a', '#a8714f'], HOSE = ['#4a6fa5', '#5b7a4a', '#6b4a3a'], HEMD = [C.blue, C.teal, C.purple];
  const FARBE_D = FARBEN.map((f) => sh(f, 0.22)), FARBE_L = FARBEN.map((f) => li(f, 0.4));

  // Zustand für das Zeichnen: läuft ein Arbeitsgang, und wie weit (0..1)? -1 = Ruhe
  function gang(S, s) {
    if (typeof s._t0 !== 'number') return -1;
    const p = (S.time - s._t0) / (s._dur || 2);
    return p >= 0 && p < 1 ? p : -1;
  }
  // Benutzt gerade eine Figur dieses Ding? (Schleife ohne Allokation)
  function benutzt(S, o) {
    if (!o) return false;
    const list = S.chars;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (c.mode === 'use' && c.use && c.use.objId === o.id) return true;
    }
    return false;
  }
  const blink = (S) => Math.floor(S.time * 3) % 2 === 0;   // 1,5 Hz (Lichtschutz: ≤ 2 Hz)

  // Rad 7×7 aus 5 Rechtecken (rund wirkend, ohne map)
  function rad(x, y, dreh) {
    R(x + 1, y, 5, 7, C.ink); R(x, y + 1, 7, 5, C.ink);
    R(x + 1, y + 1, 5, 5, REIFEN);
    R(x + 2, y + 2, 3, 3, METALL);
    P(x + 2 + (dreh ? 2 : 0), y + 2, METALL_L);
  }
  // Rundumlicht (3×2 px, blinkt mit 1,5 Hz), zeigt „wird gebraucht“
  function rundum(S, x, y) {
    R(x, y, 3, 2, blink(S) ? ORANGE : ORANGE_D);
    if (blink(S)) P(x + 1, y, LICHT_AN);
  }

  // ---------------------------------------------------------------------------
  // Haus 56×52: wächst über die Stufen. Wand x+4..x+52, Höhe 27 (y+20..y+47), Platte y+47..y+52, Dach y+2..y+20.
  function wandZiegel(x, y, rows) {
    for (let r = 0; r < rows; r++) {
      const yr = y + 44 - r * 3;
      R(x + 4, yr, 48, 3, ZIEGEL);
      R(x + 4, yr + 2, 48, 1, MOERTEL);
      const off = r % 2 ? 6 : 12;
      P(x + 4 + off, yr, MOERTEL); P(x + 28 + off, yr + 1, MOERTEL);
    }
  }
  function wandVoll(x, y) {
    R(x + 4, y + 20, 48, 27, ZIEGEL);
    R(x + 4, y + 20, 48, 1, ZIEGEL_L);
    for (let k = 0; k < 9; k++) R(x + 4, y + 22 + k * 3, 48, 1, ZIEGEL_D);
  }
  function oeffnungen(x, y, top) {
    // Tür (x+10..x+20) und Fenster (x+33..x+44): bis zur aktuellen Mauerhöhe frei
    if (top < y + 47) R(x + 10, Math.max(top, y + 30), 10, y + 47 - Math.max(top, y + 30), INNEN);
    if (top < y + 36) R(x + 33, Math.max(top, y + 26), 11, y + 36 - Math.max(top, y + 26), INNEN);
  }
  function dach(x, y, rows, ziegel) {
    for (let k = 0; k < 6; k++) {
      const yy = y + 17 - k * 3, xx = x + k * 4 + 1, ww = 54 - k * 8;
      if (k < rows) {
        R(xx, yy, ww, 3, ziegel ? DACH : HOLZ);
        R(xx, yy + 2, ww, 1, ziegel ? DACH_D : HOLZ_D);
        if (k === rows - 1) R(xx + 1, yy, ww - 2, 1, ziegel ? DACH_L : HOLZ_L);
      } else {
        R(xx + 2, yy + 1, ww - 4, 1, HOLZ_L);           // Lattung, noch ohne Ziegel
      }
    }
  }
  function geruest(x, y) {
    R(x + 53, y + 16, 1, 36, HOLZ_D); R(x + 55, y + 16, 1, 36, HOLZ_D);
    R(x + 52, y + 30, 5, 1, HOLZ); R(x + 52, y + 42, 5, 1, HOLZ);
  }
  function schild(x, y, f) {
    // Bauschild mit dem Bild des kommenden Hauses (in seiner Farbe)
    R(x + 27, y + 40, 2, 10, HOLZ_D);
    box(x + 20, y + 28, 16, 13, C.white);
    R(x + 24, y + 35, 8, 5, FARBEN[f]);
    R(x + 23, y + 34, 10, 1, DACH); R(x + 25, y + 33, 6, 1, DACH); R(x + 27, y + 32, 2, 1, DACH);
    P(x + 27, y + 37, C.wood);
  }
  function richtkranz(x, y) {
    R(x + 26, y, 4, 2, C.grassDark); P(x + 27, y, C.green);
    P(x + 25, y + 2, C.red); P(x + 30, y + 2, C.blue);
  }

  function drawHaus(x, y, w, h, s, S, o, night) {
    x = Math.round(x); y = Math.round(y);
    const st = U.clamp(Math.floor(s.stufe || 0), 0, 5);
    const f = U.clamp(Math.floor(s.farbe || 0), 0, FARBEN.length - 1);
    const pk = Math.max(0, Math.floor(s.punkte || 0));
    const gp = gang(S, s);
    if (st === 0) {
      // Baugrube: Pflöcke, rot-weiße Schnur, Grube wird tiefer, Erdhaufen daneben
      const d = 2 + Math.min(pk, BEDARF[0]) * 2;
      R(x + 4, y + 52 - d, 48, d, ERDE_D);
      R(x + 4, y + 52 - d, 48, 1, ERDE);
      R(x + 2, y + 40, 1, 12, HOLZ); R(x + 53, y + 40, 1, 12, HOLZ);
      R(x + 3, y + 41, 25, 1, C.red); R(x + 28, y + 41, 25, 1, C.white);
      if (pk > 0) { R(x + 46, y + 48 - pk * 2, 8, pk * 2, ERDE); R(x + 47, y + 48 - pk * 2, 4, 1, ERDE_L); }
      schild(x, y - 6, f);
    } else {
      // Bodenplatte (beim Fundament wachsend)
      const wP = st === 1 ? Math.max(8, Math.round((52 * (pk + 1)) / (BEDARF[1] + 1))) : 52;
      box(x + 2, y + 47, wP, 5, BETON);
      R(x + 3, y + 48, wP - 2, 1, BETON_L);
      if (st === 1) {
        R(x + 1, y + 45, 2, 7, HOLZ); R(x + 53, y + 45, 2, 7, HOLZ);   // Schalung
        for (let i = 0; i < 4; i++) P(x + 10 + i * 12, y + 46, METALL_D);   // Bewehrung schaut heraus
        schild(x, y - 6, f);
      }
    }
    if (st === 2) {
      const rows = Math.min(9, 1 + Math.floor((pk * 8) / (BEDARF[2] - 1)));
      wandZiegel(x, y, rows);
      oeffnungen(x, y, y + 47 - rows * 3);
      geruest(x, y);
    } else if (st >= 3) {
      if (st === 5) {
        R(x + 4, y + 20, 48, 27, FARBEN[f]);
        R(x + 4, y + 20, 48, 1, FARBE_L[f]);
        R(x + 4, y + 45, 48, 2, FARBE_D[f]);
      } else {
        wandVoll(x, y);
        if (st === 4) {
          const wp = Math.min(48, Math.round((48 * (pk + 1)) / (BEDARF[4] + 1)));
          R(x + 4, y + 20, wp, 27, FARBEN[f]);
          R(x + 4, y + 20, wp, 1, FARBE_L[f]);
          // Farbeimer und Rolle am Boden
          box(x + 44, y + 45, 6, 6, C.white); R(x + 45, y + 46, 4, 1, FARBEN[f]);
        }
      }
      if (st < 5) oeffnungen(x, y, y + 20);
      if (st < 5) geruest(x, y);
      const rows = st === 3 ? 1 + Math.floor((pk * 5) / BEDARF[3]) : 6;
      dach(x, y, Math.min(6, rows), true);
      if (st >= 4 || rows >= 6) richtkranz(x, y);
    }
    // Schornstein aus Extra-Ziegeln (nach den Mauern)
    if (st >= 3 && s.kamin > 0) {
      const k = Math.min(3, Math.floor(s.kamin));
      box(x + 40, y + 11 - k * 2, 5, 4 + k * 2, ZIEGEL);
    }
    // Ziegel-Vorrat neben der Grube (vor den Mauern)
    if (st < 2 && s.vorrat > 0) {
      const v = Math.min(12, Math.floor(s.vorrat)), hv = 1 + Math.ceil(v / 4) * 2;
      box(x + 46, y + 52 - hv, 9, hv, ZIEGEL);
      R(x + 47, y + 52 - hv + 1, 7, 1, ZIEGEL_L);
    }
    if (st === 5) {
      // Fertig: Tür, Fenster (nachts dunkelblau, mit Licht warm), Blumenkasten
      box(x + 10, y + 31, 10, 16, C.wood);
      R(x + 11, y + 32, 8, 1, HOLZ_L); P(x + 17, y + 39, C.yellow);
      const glas = s.on ? LICHT_AN : night ? GLAS_N : GLAS;
      box(x + 32, y + 25, 13, 11, glas, C.inkSoft);
      R(x + 38, y + 26, 1, 9, C.white); R(x + 33, y + 30, 11, 1, C.white);
      if (!s.on && !night) P(x + 34, y + 27, GLANZ);
      R(x + 31, y + 36, 15, 2, HOLZ_D);
      P(x + 33, y + 35, C.pink); P(x + 37, y + 35, C.yellow); P(x + 42, y + 35, C.red);
      // Antippen: jemand schaut aus dem Fenster und winkt
      if (gp >= 0) {
        R(x + 34, y + 29, 5, 5, HAUT[f % 3]);
        P(x + 35, y + 30, C.ink); P(x + 37, y + 30, C.ink); P(x + 36, y + 32, C.cheek);
        R(x + 40, y + 27 + (Math.floor(S.time * 4) % 2), 2, 3, HAUT[f % 3]);
      }
    } else if (gp >= 0 && st > 0) {
      // Staubwölkchen beim Klopfen (ohne Partikel, nur solange es läuft)
      R(x + 20 + Math.round(gp * 10), y + 44 - Math.round(gp * 6), 2, 2, MOERTEL);
    }
  }

  function tapHaus(S, o, r) {
    const s = API.hausState(o);
    if (s.stufe >= 5) {
      // fertiges Haus: Licht an/aus, jemand winkt, Türglocke
      s.on = !s.on;
      API.maschineAn(S, o, 1.6);
      sfx('ding', { volume: 0.6 });
      puff(S, o, 'heart', r.x + 38, r.y + 24, 1, { vy: -14 });
      return;
    }
    if (s.stufe === 4 && API.maschineAn(S, o, 0.8)) {
      // Farbe: ein Pinselstrich
      sfx('paint');
      puff(S, o, N('farbe'), r.x + 8 + Math.round(((s.punkte || 0) + 1) * 9), r.y + 24, 5, { spread: 6, vy: -16, g: 120, color: FARBEN[s.farbe % FARBEN.length], life: 0.9, floor: r.y + r.h });
      API.arbeit(S, o, 1, null);
      return;
    }
    o.state.wiggle = 0.8;
    API.maschineAn(S, o, 0.8);
    sfx(SND.hammer, { volume: 0.7, pitch: U.rand(0.95, 1.05) });
    puff(S, o, N('staub'), r.cx, r.y + r.h - 6, 4, { spread: 14, vy: -14, life: 1 });
  }

  // ---------------------------------------------------------------------------
  // Bagger 44×30: Arm links (Positionen aus einer Tabelle), Kabine rechts, Ketten
  const ARM = [[7, 14, 8, 0], [10, 22, 6, 0], [4, 10, 8, 1], [3, 8, 3, 2]];   // [Auslegerhöhe, Schaufelhöhe, Stiel-x, 0 leer/1 voll/2 kippt]
  function drawBagger(x, y, w, h, s, S, o, night) {
    x = Math.round(x); y = Math.round(y);
    const gp = gang(S, s), aktiv = gp >= 0 || benutzt(S, o);
    const ph = aktiv ? Math.floor((gp >= 0 ? gp * 2.6 : S.time * 1.5)) % 4 : 0;
    const a = ARM[ph], by = a[0], sy = a[1], sx = a[2];
    // Ketten
    box(x + 12, y + 23, 31, 7, REIFEN);
    R(x + 13, y + 24, 29, 1, METALL_D);
    const kt = aktiv ? Math.floor(S.time * 4) % 2 : 0;
    for (let i = 0; i < 3; i++) R(x + 15 + i * 10 + kt, y + 25, 3, 3, METALL);
    // Unterwagen und Oberwagen
    box(x + 16, y + 14, 26, 10, GELB);
    R(x + 17, y + 15, 24, 1, GELB_L);
    R(x + 17, y + 22, 24, 1, GELB_D);
    R(x + 39, y + 13, 3, 10, GELB_D);
    // Kabine
    box(x + 27, y + 2, 13, 13, GELB);
    R(x + 29, y + 4, 9, 7, night ? GLAS_N : GLAS);
    if (!night) P(x + 30, y + 5, GLANZ);
    if (s._noetig) rundum(S, x + 32, y);
    // Ausleger mit Hydraulik, Stiel, Schaufel
    box(x + 22, y + by, 6, 15 - by, GELB);
    box(x + sx, y + by, 24 - sx, 4, GELB);
    R(x + sx + 1, y + by + 1, 22 - sx, 1, GELB_L);
    R(x + sx + 4, y + by + 4, 12, 1, METALL_L);
    box(x + sx, y + by + 2, 4, sy - by, GELB_D);
    if (a[3] === 2) {
      box(x + sx - 3, y + sy - 1, 8, 5, METALL);          // Schaufel kippt: Öffnung nach unten
      R(x + sx - 2, y + sy + 4, 2, 3, SAND); P(x + sx + 1, y + sy + 6, SAND_D);
    } else {
      box(x + sx - 3, y + sy, 8, 6, METALL);
      P(x + sx - 3, y + sy + 6, METALL_D); P(x + sx + 1, y + sy + 6, METALL_D);
      if (a[3] === 1) R(x + sx - 2, y + sy - 1, 6, 2, SAND);
    }
  }
  function tapBagger(S, o, r) {
    if (!API.maschineAn(S, o, 2.6)) { o.state.wiggle = 0.6; sfx(SND.scoop, { volume: 0.6 }); return; }
    sfx(SND.rumble);
    PS.Sim.later(S, 0.5, SND.scoop);
    puff(S, o, 'sand', r.x + 6, r.y + r.h - 4, 6, { spread: 6, vy: -34, g: 130, life: 1, floor: r.y + r.h });
    const h = API.haus(S, o.loc || PS.Loc.home);
    if (h && API.hausState(h).stufe === 0) API.arbeit(S, h, 1, null);
  }

  // ---------------------------------------------------------------------------
  // Kran 110×100: Turm rechts (x+96..x+104), Ausleger nach links, Gegengewicht rechts, Laufkatze mit Haken
  const PICK = 21, DROP = 66, RUHE_X = 44, RUHE_Y = 20;
  function kranStand(p) {
    // [Laufkatze x, Seillänge, Last]
    if (p < 0) return [RUHE_X, RUHE_Y, 0];
    if (p < 0.15) return [Math.round(U.lerp(RUHE_X, PICK, p / 0.15)), RUHE_Y, 0];
    if (p < 0.3) return [PICK, Math.round(U.lerp(RUHE_Y, 66, (p - 0.15) / 0.15)), 0];
    if (p < 0.4) return [PICK, 66, 1];
    if (p < 0.55) return [PICK, Math.round(U.lerp(66, 28, (p - 0.4) / 0.15)), 1];
    if (p < 0.75) return [Math.round(U.lerp(PICK, DROP, (p - 0.55) / 0.2)), 28, 1];
    if (p < 0.9) return [DROP, Math.round(U.lerp(28, 44, (p - 0.75) / 0.15)), 1];
    return [Math.round(U.lerp(DROP, RUHE_X, (p - 0.9) / 0.1)), Math.round(U.lerp(44, RUHE_Y, (p - 0.9) / 0.1)), 0];
  }
  function drawKran(x, y, w, h, s, S, o, night) {
    x = Math.round(x); y = Math.round(y);
    const gp = gang(S, s);
    const p = gp >= 0 ? gp : benutzt(S, o) ? (S.time % 4.2) / 4.2 : -1;
    const k = kranStand(p), tx = k[0], ry = k[1];
    // Fundament und Turm (Gitter: Holme, Sprossen, Streben)
    box(x + 92, y + 94, 16, 6, BETON);
    R(x + 96, y + 14, 2, 80, GELB); R(x + 102, y + 14, 2, 80, GELB);
    for (let i = 0; i < 10; i++) {
      const yy = y + 18 + i * 8;
      R(x + 98, yy, 4, 1, GELB_D);
      P(x + 98 + (i % 2) * 3, yy + 4, GELB_D); P(x + 99 + (i % 2), yy + 3, GELB_D);
    }
    // Spitze und Abspannseile
    R(x + 98, y + 1, 4, 8, GELB_D);
    R(x + 70, y + 4, 28, 1, METALL_D); R(x + 38, y + 6, 32, 1, METALL_D); R(x + 6, y + 8, 32, 1, METALL_D);
    R(x + 102, y + 3, 4, 1, METALL_D); R(x + 106, y + 5, 3, 1, METALL_D);
    if (s._noetig) rundum(S, x + 99, y);
    // Ausleger (Gitter) und Gegenausleger mit Gewicht
    R(x + 2, y + 9, 96, 2, GELB); R(x + 2, y + 13, 96, 2, GELB);
    for (let i = 0; i < 12; i++) R(x + 3 + i * 8, y + 11, 1, 2, GELB_D);
    R(x + 104, y + 10, 6, 3, GELB);
    box(x + 103, y + 13, 7, 8, BETON); R(x + 104, y + 14, 5, 1, BETON_L);
    // Kabine unter dem Ausleger
    box(x + 88, y + 15, 9, 8, GELB);
    R(x + 89, y + 17, 5, 3, night ? GLAS_N : GLAS);
    // Laufkatze, Seil, Haken, Last
    box(x + tx - 3, y + 14, 7, 3, METALL_D);
    R(x + tx, y + 17, 1, ry, METALL_D);
    const hy = y + 17 + ry;
    R(x + tx - 1, hy, 3, 2, ORANGE); P(x + tx - 1, hy + 2, ORANGE_D);
    if (k[2]) {
      const ladung = s._ladung === 1 ? DACH : s._ladung === 2 ? C.white : ZIEGEL;
      P(x + tx - 3, hy + 2, METALL_D); P(x + tx + 3, hy + 2, METALL_D);
      box(x + tx - 5, hy + 3, 11, 6, ladung);
      R(x + tx - 4, hy + 5, 9, 1, s._ladung === 1 ? DACH_D : s._ladung === 2 ? C.blue : MOERTEL);
      R(x + tx - 6, hy + 9, 13, 2, HOLZ);
    }
    // Fernbedienungs-Pult am Fuß
    box(x + 84, y + 88, 8, 6, GELB_D);
    P(x + 86, y + 90, C.red); P(x + 89, y + 90, C.green);
    R(x + 87, y + 94, 2, 6, METALL_D);
  }
  function hitKran(o, x, y, r) {
    const lx = x - r.x, ly = y - r.y;
    return lx >= 80 || ly <= 22 || (Math.abs(lx - RUHE_X) < 10 && ly < 50);
  }
  function tapKran(S, o) {
    const h = API.haus(S, o.loc || PS.Loc.home);
    const st = h ? API.hausState(h).stufe : 2;
    if (!API.maschineAn(S, o, 4.2)) { o.state.wiggle = 0.5; sfx('tap', { pitch: 0.8 }); return; }
    o.state._lift = true;
    o.state._ladung = st === 3 ? 1 : st === 4 ? 2 : 0;
    sfx(SND.kran);
    PS.Sim.later(S, 2.4, SND.kran, { pitch: 1.1, volume: 0.8 });
  }

  // ---------------------------------------------------------------------------
  // Betonmischer 26×24: Trommel dreht (Streifen wandern), schneller beim Arbeiten
  function drawMischer(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const aktiv = gang(S, s) >= 0 || benutzt(S, o);
    const rot = Math.floor(S.time * (aktiv ? 10 : 3)) % 15;
    R(x + 4, y + 16, 2, 6, METALL_D); R(x + 19, y + 16, 2, 6, METALL_D);
    R(x + 3, y + 15, 20, 2, METALL);
    box(x + 16, y + 18, 6, 6, REIFEN); P(x + 18, y + 20, METALL);
    box(x + 5, y + 4, 16, 11, ORANGE);
    box(x + 8, y + 1, 10, 4, ORANGE);
    R(x + 10, y + 2, 6, 2, aktiv ? BETON : BETON_D);
    R(x + 6, y + 5, 14, 1, ORANGE_L);
    for (let i = 0; i < 3; i++) {
      const off = (i * 5 + rot) % 15;
      if (off > 12) continue;
      R(x + 6 + off, y + 7, 2, 2, ORANGE_D); R(x + 7 + off, y + 10, 2, 2, ORANGE_D);
    }
    box(x + 19, y + 9, 6, 6, GELB); P(x + 21, y + 11, METALL_D);
    if (s._noetig) rundum(S, x + 20, y + 7);
    if (aktiv && Math.floor(S.time * 2) % 2) P(x + 12, y, BETON);
  }
  function tapMischer(S, o, r) {
    if (!API.maschineAn(S, o, 2.2)) { o.state.wiggle = 0.5; sfx('tap', { pitch: 0.9 }); return; }
    sfx(SND.mischer);
    puff(S, o, N('staub'), r.x + 13, r.y + 1, 3, { spread: 4, vy: -16, life: 0.9 });
    const h = API.haus(S, o.loc || PS.Loc.home);
    const st = h ? API.hausState(h).stufe : -1;
    if (st === 1 || st === 2) API.arbeit(S, h, 1, null);
  }

  // ---------------------------------------------------------------------------
  // Kipplaster 48×26: Führerhaus rechts, Mulde kippt in drei Stufen (ohne Drehen)
  const KIPP = [[0, 0, 0], [0, -2, -4], [2, -3, -8]];   // Versatz der drei Muldenteile (hinten → vorne)
  const KIPP_FOLGE = [0, 1, 2, 1];
  function drawKipper(x, y, w, h, s, S, o, night) {
    x = Math.round(x); y = Math.round(y);
    const gp = gang(S, s), b = benutzt(S, o);
    let kipp = 0;
    if (gp >= 0) kipp = gp < 0.2 ? 1 : gp < 0.7 ? 2 : gp < 0.85 ? 1 : 0;
    else if (b) kipp = KIPP_FOLGE[Math.floor(S.time * 0.8) % 4];
    R(x + 2, y + 18, 44, 3, METALL_D);
    // Mulde
    const v = KIPP[kipp];
    for (let i = 0; i < 3; i++) {
      box(x + 2 + i * 10, y + 9 + v[i], 11, 10, GELB);
      R(x + 3 + i * 10, y + 10 + v[i], 9, 1, GELB_L);
    }
    if (kipp === 0) { R(x + 5, y + 7, 24, 2, KIES); R(x + 9, y + 5, 14, 2, KIES_L); P(x + 12, y + 7, KIES_D); P(x + 20, y + 8, KIES_D); }
    else R(x + 29, y + 12 + v[2], 2, 7 - v[2], METALL_L);   // Kippzylinder
    if (kipp === 2) { R(x, y + 13, 3, 6, KIES); P(x + 1, y + 19, KIES_D); }
    // Führerhaus
    box(x + 33, y + 5, 14, 14, ORANGE);
    R(x + 34, y + 6, 12, 1, ORANGE_L);
    R(x + 40, y + 7, 5, 5, night ? GLAS_N : GLAS);
    if (!night) P(x + 41, y + 8, GLANZ);
    P(x + 46, y + 15, C.lightWarm);
    if (s._noetig) rundum(S, x + 38, y + 3);
    // Räder
    const dr = (gp >= 0 || b) && Math.floor(S.time * 8) % 2 === 1;
    rad(x + 5, y + 19, dr); rad(x + 15, y + 19, dr); rad(x + 36, y + 19, dr);
  }
  function tapKipper(S, o, r) {
    if (!API.maschineAn(S, o, 2.6)) { o.state.wiggle = 0.5; sfx('tap', { pitch: 0.9 }); return; }
    sfx(SND.piep);
    PS.Sim.later(S, 0.7, SND.kies);
    puff(S, o, N('kies'), r.x + 1, r.y + 12, 8, { spread: 3, vx: -14, vy: -10, g: 160, life: 1.2, floor: r.y + r.h });
    const h = API.haus(S, o.loc || PS.Loc.home);
    if (h && API.hausState(h).stufe === 1) API.arbeit(S, h, 1, null);
  }

  // ---------------------------------------------------------------------------
  // Ziegelstapel 22×14 und einzelner Ziegel 10×6
  function drawStapel(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    R(x, y + 12, 22, 2, HOLZ); P(x + 2, y + 13, HOLZ_D); P(x + 10, y + 13, HOLZ_D); P(x + 19, y + 13, HOLZ_D);
    for (let r = 0; r < 3; r++) {
      const yr = y + 3 + r * 3;
      R(x + 1, yr, 20, 3, ZIEGEL);
      R(x + 1, yr + 2, 20, 1, MOERTEL);
      P(x + 1 + (r % 2 ? 4 : 7), yr, MOERTEL); P(x + 1 + (r % 2 ? 12 : 15), yr + 1, MOERTEL);
    }
    R(x + 1, y + 3, 20, 1, ZIEGEL_L);
    R(x + 10, y + 3, 1, 9, C.blue);                         // Spannband
    if (s._noetig) {
      const bob = Math.round(Math.abs(Math.sin(S.time * 3)) * 2);
      R(x + 8, y + 1 - bob, 6, 2, ZIEGEL_L);
    }
  }
  function tapStapel(S, o, r) {
    if (!API.maschineAn(S, o, 0.9)) { o.state.wiggle = 0.5; sfx(SND.ziegel, { volume: 0.5 }); return; }
    const h = API.haus(S, o.loc || PS.Loc.home);
    if (!h) {
      o.state.wiggle = 0.8;
      sfx(SND.ziegel);
      puff(S, o, N('ziegelchen'), r.cx, r.y, 1, { vx: 0, vy: -60, g: 200, life: 0.6, floor: r.y + 2 });
      return;
    }
    // Ein Ziegel fliegt im Bogen aufs Haus
    const hr = API.rechteck(h), dx = hr.cx - r.cx;
    puff(S, o, N('ziegelchen'), r.cx, r.y, 1, { vx: dx / 0.9, vy: -150, g: 300, life: 0.9 });
    sfx(SND.ziegel, { pitch: 1.1, volume: 0.6 });
    API.steinDazu(S, h, null);
  }
  function drawZiegel(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    box(x, y + 1, 10, 5, ZIEGEL);
    R(x + 1, y + 2, 8, 1, ZIEGEL_L);
    P(x + 3, y + 3, ZIEGEL_D); P(x + 6, y + 3, ZIEGEL_D);
  }
  function tapZiegel(S, o, r) {
    o.state.wiggle = 1;
    sfx(SND.ziegel, { pitch: 1.2, volume: 0.6 });
    puff(S, o, 'sparkle', r.cx, r.y, 2, { spread: 3 });
  }

  // ---------------------------------------------------------------------------
  // Helmkiste 20×14: Helme und Westen; offen: ein Helm hüpft heraus
  function drawHelmkiste(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    box(x, y + 5, 20, 9, HOLZ);
    R(x + 1, y + 6, 18, 1, HOLZ_L);
    R(x + 1, y + 10, 18, 1, HOLZ_D);
    R(x + 3, y + 2, 6, 3, GELB); R(x + 2, y + 4, 8, 1, GELB_D); P(x + 4, y + 2, GELB_L);
    R(x + 12, y + 3, 6, 2, ORANGE); R(x + 12, y + 4, 6, 1, REFLEX);
    if (s.open > 0) { R(x - 1, y - 1, 2, 6, HOLZ_D); R(x + 1, y - 3, 6, 2, GELB); P(x + 2, y - 3, GELB_L); }
  }
  function tapHelmkiste(S, o, r) {
    o.state.open = 1.5;
    sfx('pop', { pitch: 1.1 });
    puff(S, o, N('helmchen'), r.cx, r.y, 2, { spread: 4, vy: -50, g: 160, life: 1, floor: r.y + r.h });
  }

  // ---------------------------------------------------------------------------
  // Sand- und Kieshaufen, Sitzbagger, Schubkarre
  function haufen(x, y, w, f, fd, fl) {
    R(x, y + 8, w, 4, f); R(x + 4, y + 5, w - 8, 3, f); R(x + 9, y + 2, w - 18, 3, f);
    R(x + 1, y + 8, 4, 1, fl); R(x + 5, y + 5, 5, 1, fl); R(x + 10, y + 2, 4, 1, fl);
    R(x + w - 4, y + 9, 4, 3, fd); R(x + w - 8, y + 6, 4, 2, fd);
  }
  function drawSand(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    haufen(x, y, 30, SAND, SAND_D, SAND_L);
    R(x + 21, y, 1, 6, HOLZ); R(x + 20, y + 5, 3, 3, METALL); P(x + 20, y + 5, METALL_L);   // Schaufel steckt
  }
  function tapSand(S, o, r) {
    API.maschineAn(S, o, 1);
    o.state.wiggle = 0.6;
    sfx('dig');
    puff(S, o, 'sand', r.cx, r.y, 7, { vy: -40, g: 130, life: 1, floor: r.y + r.h, spread: 10 });
  }
  function drawKies(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    haufen(x, y, 28, KIES, KIES_D, KIES_L);
    for (let i = 0; i < 6; i++) P(x + 3 + i * 4, y + 9 + (i % 2) * 2 - (i > 1 && i < 4 ? 3 : 0), i % 2 ? KIES_D : C.white);
  }
  function tapKies(S, o, r) {
    o.state.wiggle = 0.8;
    sfx(SND.kies, { volume: 0.7 });
    puff(S, o, N('kies'), r.cx, r.y + 2, 6, { spread: 8, vy: -30, g: 160, life: 1, floor: r.y + r.h });
  }
  function drawSitzbagger(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const b = benutzt(S, o), ph = (b || gang(S, s) >= 0) ? Math.floor(S.time * 2) % 2 : 0;
    R(x + 2, y + 14, 14, 2, METALL_D);
    R(x + 7, y + 8, 2, 6, METALL);
    box(x + 2, y + 6, 8, 3, GELB); R(x + 3, y + 7, 6, 1, GELB_L);
    R(x + 9, y + 3 + ph, 7, 2, GELB);
    R(x + 14, y + 3 + ph, 2, 6, GELB_D);
    box(x + 12, y + 9 + ph, 6, 4, METALL); if (ph) P(x + 13, y + 9 + ph, SAND);
    R(x + 9, y + 5, 1, 3, C.red); R(x + 11, y + 5, 1, 3, C.blue);   // zwei Hebel
  }
  function tapSitzbagger(S, o, r) {
    API.maschineAn(S, o, 1.2);
    o.state.wiggle = 0.4;
    sfx('dig');
    puff(S, o, 'sand', r.x + 15, r.y + 12, 4, { spread: 3, vy: -30, g: 130, life: 0.8, floor: r.y + r.h });
  }
  function drawSchubkarre(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const b = benutzt(S, o) || gang(S, s) >= 0;
    R(x, y + 4, 4, 1, HOLZ); R(x + 4, y + 8, 1, 4, METALL_D);
    box(x + 2, y + 3, 14, 6, KARRE);
    R(x + 3, y + 4, 12, 1, KARRE_L); R(x + 3, y + 7, 12, 1, KARRE_D);
    R(x + 4, y + 2, 10, 2, SAND); P(x + 6, y + 2, SAND_L);
    box(x + 14, y + 7, 5, 5, REIFEN);
    P(x + 15 + (b && Math.floor(S.time * 6) % 2 ? 2 : 0), y + 8, METALL_L);
  }
  function tapSchubkarre(S, o, r) {
    API.maschineAn(S, o, 1);
    o.state.wiggle = 1;
    sfx(SND.kies, { volume: 0.4, pitch: 1.3 });
    puff(S, o, 'sand', r.x + 9, r.y + 2, 3, { spread: 4, vy: -24, g: 130, life: 0.8, floor: r.y + r.h });
  }

  // ---------------------------------------------------------------------------
  // Bauwagen 40×28: Tür, Fenster, Ofenrohr, Räder
  function drawBauwagen(x, y, w, h, s, S, o, night) {
    x = Math.round(x); y = Math.round(y);
    R(x + 3, y + 1, 34, 1, WAGEN_D); R(x + 1, y + 2, 38, 2, WAGEN_D);
    box(x, y + 4, 40, 18, WAGEN);
    R(x + 1, y + 5, 38, 1, WAGEN_L);
    R(x + 31, y - 3, 2, 5, METALL_D);                     // Ofenrohr
    box(x + 23, y + 8, 11, 8, night ? GLAS_N : GLAS);
    if (!night) P(x + 24, y + 9, GLANZ);
    if (s.open > 0) { R(x + 6, y + 8, 10, 14, INNEN); box(x + 3, y + 8, 4, 14, HOLZ); P(x + 10, y + 13, C.white); }
    else { box(x + 6, y + 8, 10, 14, HOLZ); R(x + 7, y + 9, 8, 1, HOLZ_L); P(x + 14, y + 15, C.yellow); }
    R(x + 5, y + 22, 12, 1, HOLZ_D);                      // Stufe
    rad(x + 4, y + 21, false); rad(x + 29, y + 21, false);
    R(x - 1, y + 18, 2, 1, METALL_D);
  }
  function tapBauwagen(S, o, r) {
    o.state.open = 1.6;
    sfx('door');
    puff(S, o, 'steam', r.x + 32, r.y - 4, 3, { spread: 1, vy: -12, life: 1.4 });
  }

  // ---------------------------------------------------------------------------
  // Bauarbeiter 14×26 (Spielzeugfigur), drei Varianten: Fahne, Hammer, Brett
  function drawArbeiter(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const v = typeof s.variant === 'number' && s.variant >= 0 ? s.variant % 3 : 0;
    const winkt = gang(S, s) >= 0 || benutzt(S, o);
    const t = S.time + (o ? o.x * 0.37 : 0);
    // Beine und Stiefel
    R(x + 4, y + 19, 2, 5, HOSE[v]); R(x + 8, y + 19, 2, 5, HOSE[v]);
    R(x + 3, y + 24, 3, 2, C.brown); R(x + 8, y + 24, 3, 2, C.brown);
    // Weste über dem Hemd
    box(x + 3, y + 11, 8, 9, ORANGE);
    R(x + 6, y + 12, 2, 7, HEMD[v]);
    R(x + 4, y + 16, 6, 1, REFLEX);
    // Kopf mit Gesicht und Helm
    box(x + 3, y + 3, 8, 8, HAUT[v]);
    P(x + 5, y + 6, C.ink); P(x + 8, y + 6, C.ink);
    P(x + 5, y + 8, C.ink); R(x + 6, y + 9, 2, 1, C.ink); P(x + 8, y + 8, C.ink);
    P(x + 4, y + 8, C.cheek); P(x + 9, y + 8, C.cheek);
    R(x + 3, y + 1, 8, 3, GELB); R(x + 2, y + 3, 10, 1, GELB_D); P(x + 4, y + 1, GELB_L);
    // linker Arm
    R(x + 1, y + 12, 2, 6, HEMD[v]); P(x + 1, y + 18, HAUT[v]);
    // rechter Arm: winken (Antippen/Abklatschen) oder Werkzeug je Variante
    if (winkt) {
      const auf = Math.floor(S.time * 4) % 2;
      R(x + 11, y + 6 + auf, 2, 6, HEMD[v]); R(x + 11, y + 4 + auf, 2, 2, HAUT[v]);
    } else if (v === 0) {
      const hoch = Math.floor(t * 0.8) % 3 === 0 ? 1 : 0;
      R(x + 11, y + 12 - hoch * 4, 2, 6, HEMD[v]);
      R(x + 12, y + 6 - hoch * 4, 1, 7, HOLZ); R(x + 13, y + 6 - hoch * 4, 3, 3, C.green);
    } else if (v === 1) {
      const hau = Math.floor(t * 2.5) % 4 < 2 ? Math.floor(t * 5) % 2 : 0;
      R(x + 11, y + 12 - hau * 2, 2, 6, HEMD[v]);
      R(x + 12, y + 9 - hau * 2, 1, 4, HOLZ); R(x + 11, y + 8 - hau * 2, 3, 2, METALL_D);
    } else {
      R(x + 11, y + 11, 2, 5, HEMD[v]);
      R(x, y + 10, 14, 2, HOLZ_L); R(x, y + 11, 14, 1, HOLZ);
    }
  }
  function tapArbeiter(S, o, r) {
    API.maschineAn(S, o, 1.6);
    sfx(SND.hallo, { pitch: U.rand(0.9, 1.15) });
    puff(S, o, 'heart', r.cx, r.y - 2, 1, { vy: -14 });
  }

  // ---------------------------------------------------------------------------
  // Baustellenleuchte 10×24 (rot-weißer Pfosten), Bauzauntor 30×34, Baustellenschild 14×28
  function drawLaterne(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    R(x + 4, y + 6, 2, 15, C.white);
    R(x + 4, y + 8, 2, 3, C.red); R(x + 4, y + 14, 2, 3, C.red);
    box(x + 1, y + 21, 8, 3, C.red);
    box(x + 2, y, 6, 6, s.on ? LICHT_AN : C.orange);
    P(x + 3, y + 1, s.on ? C.white : ORANGE_L);
  }
  function tapLaterne(S, o, r) {
    o.state.on = !o.state.on;
    sfx('lamp');
    if (o.state.on) puff(S, o, 'sparkle', r.cx, r.y + 3, 3, { spread: 4 });
  }
  function drawTor(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    const auf = s.open > 0 ? 3 : 0;
    box(x, y + 31, 6, 3, BETON); box(x + 24, y + 31, 6, 3, BETON);
    R(x + 2, y + 4, 2, 27, METALL); R(x + 26, y + 4, 2, 27, METALL);
    R(x + 4 + auf, y + 6, 22 - auf, 1, METALL_L); R(x + 4 + auf, y + 29, 22 - auf, 1, METALL_L);
    for (let i = 0; i < 4; i++) R(x + 7 + auf + i * 5, y + 7, 1, 22, METALL_L);
    R(x + 4, y + 9, 22, 4, C.white);
    for (let i = 0; i < 4; i++) R(x + 5 + i * 6, y + 9, 3, 4, C.red);
    // Gebotsschild: Helm tragen (Bild, kein Text)
    box(x + 10, y + 15, 10, 9, C.blue);
    R(x + 12, y + 17, 6, 3, C.white); R(x + 11, y + 20, 8, 1, C.white);
  }
  function tapTor(S, o, r) {
    o.state.open = 1.5;
    sfx(SND.tor);
    puff(S, o, 'sparkle', r.cx, r.y + 18, 4, { spread: 8 });
  }
  function drawWegweiser(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    R(x + 6, y + 9, 2, 17, HOLZ); R(x + 6, y + 9, 1, 17, HOLZ_L);
    box(x + 1, y + 2, 12, 8, GELB);
    R(x + 2, y + 3, 10, 1, GELB_L);
    R(x + 5, y + 4, 4, 2, ORANGE); R(x + 4, y + 6, 6, 1, ORANGE_D);
    box(x + 3, y + 25, 8, 3, C.red);
  }
  function tapWegweiser(S, o, r) {
    o.state.wiggle = 1.2;
    sfx(SND.rumble, { volume: 0.5, pitch: 1.2 });
    puff(S, o, 'sparkle', r.cx, r.y + 4, 3, { spread: 5 });
  }

  // ---------------------------------------------------------------------------
  // Helm und Warnweste (charLayers), solange c.ext.baustelle.helm
  const mitHelm = (c) => !!(c && c.ext && c.ext[ID] && c.ext[ID].helm === true);
  // HD (plan/04 §6.4): Weste fig.rumpf.<b>.baustelle:weste (Pivot = Rumpf oben links), Helm
  // fig.kopf.<k>.baustelle:helm (Pivot = Kopfmitte oben, wie die Kern-Köpfe). sprite(c, S, F) ist für das
  // Figuren-System (hd/figuren: Bezugspunkt nach dem Namen); bis dahin zeichnet draw dasselbe Bild selbst
  // und fällt ohne Bild (fremde Klasse, Bild nicht geladen) auf die Rechtecke zurück.
  const westeBild = (F) => 'fig.rumpf.b' + F.bw + 'x' + F.bh + '.' + N('weste');
  const helmBild = (F) => 'fig.kopf.k' + F.hw + '.' + N('helm');
  function figurBild(name, x, y) { return !!PS.Sprites && PS.Sprites.drawable(name) && A.spr(name, x, y); }
  const charLayers = [
    {
      id: N('weste'), z: 'koerper', when: mitHelm,
      sprite(c, S, F) { return F ? westeBild(F) : null; },
      draw(S, c, F) {
        if (!F) return;
        const bx = Math.round(F.bx), by = Math.round(F.bodyTop), bw = F.bw, bh = F.bh;
        if (figurBild(westeBild(F), bx, by)) return;
        R(bx, by, 2, bh, ORANGE); R(bx + bw - 2, by, 2, bh, ORANGE);
        R(bx, by + Math.floor(bh / 2), bw, 1, REFLEX);
      },
    },
    {
      id: N('helm'), z: 'ueber', when: mitHelm,
      sprite(c, S, F) { return F ? helmBild(F) : null; },
      draw(S, c, F) {
        if (!F) return;
        const hx = Math.round(F.x - Math.floor(F.hw / 2)), top = Math.round(F.headTop);
        if (figurBild(helmBild(F), hx + F.hw / 2, top)) return;
        R(hx + 1, top - 3, F.hw - 2, 1, GELB);
        R(hx, top - 2, F.hw, 2, GELB);
        R(hx - 1, top, F.hw + 2, 1, GELB_D);
        P(hx + 2, top - 2, GELB_L);
      },
    },
  ];

  // Haus-Benutzen: die Pose hängt von der Stufe ab (use.start stellt c.use.pose um, wie spielplatz)
  function hausStart(S, c, o) {
    if (c.use) c.use.pose = API.stufenPose(API.hausState(o).stufe);
  }
  function hausEnde(S, c, o, interrupted) {
    if (interrupted) return;
    const st = API.hausState(o).stufe;
    if (st === 2) API.steinDazu(S, o, c);
    else API.arbeit(S, o, 1, c);
  }
  // Maschinen mit Figur: am Ende ein Arbeitsgang mit Wirkung auf die passende Stufe
  function wirkt(stufen, n) {
    return function (S, c, o, interrupted) {
      if (interrupted) return;
      const h = API.haus(S, o.loc || PS.Loc.home);
      if (h && stufen.indexOf(API.hausState(h).stufe) >= 0) API.arbeit(S, h, n, c);
      PS.Feelings.cause(S, c, 'stolz', { staerke: 1, quelle: ID });
    };
  }

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5.4): sprite wählt den Frame (Namen und Teile-Punkte: Kopfkommentar von
  // art-src/baustelle.mjs), overlay legt die beweglichen Teile darüber (A.spr: untere linke Ecke des Teils auf
  // (x + dx, y + dy), Seil als R2). Gleiche Zustände und Takte wie die draw-Funktionen oben; die bleiben als
  // Rückfall stehen, bis H3 sie löscht. Je Ding höchstens 7 Zeichenaufrufe.
  const HAUS = N('haus'), BAGGER = N('bagger'), KRAN = N('kran'), MISCHER = N('mischer'), KIPPER = N('kipper');
  const KIPP_NAME = ['zu', 'halb', 'hoch'], LAST = ['ziegel', 'dach', 'farbe'];
  const SEIL = '#6f6f7c';                                  // RAMPS.steel[1] (tools/pixel), wie im Blatt
  // Rundumlicht 3×2 als Bild, hell im Takt von blink (1,5 Hz); (x, y) = untere linke Ecke
  function rundumBild(S, x, y) { A.spr(N('rundum') + '.' + (blink(S) ? 1 : 0), x, y); }
  function hausWerte(s) {
    return {
      st: U.clamp(Math.floor(s.stufe) || 0, 0, 5),
      f: U.clamp(Math.floor(s.farbe) || 0, 0, FARBEN.length - 1),
      pk: Math.max(0, Math.floor(s.punkte) || 0),
    };
  }
  function hausBild(o) {
    const v = hausWerte(o.state);
    switch (v.st) {
      case 0: return HAUS + '.grube.' + Math.min(2, v.pk);
      case 1: return HAUS + '.fundament.' + Math.min(2, v.pk);
      case 2: return HAUS + '.mauern.' + Math.min(3, Math.floor(v.pk / 3));
      case 3: return HAUS + '.dach.' + Math.min(3, v.pk);
      case 4: return HAUS + '.farbe';
      default: return HAUS + '.v' + v.f + '.fertig';
    }
  }
  function hausTeile(x, y, w, h, s, S, o, night) {
    const v = hausWerte(s), gp = gang(S, s);
    if (v.st < 2) {
      A.spr(HAUS + '.schild.v' + v.f, x + 20, y + 52);
      if (s.vorrat > 0) A.spr(HAUS + '.vorrat.' + U.clamp(Math.ceil(Math.min(12, Math.floor(s.vorrat)) / 4), 1, 3), x + 46, y + 52);
    }
    if (v.st === 4) {
      A.spr(HAUS + '.anstrich.v' + v.f + '.' + Math.min(3, v.pk), x + 4, y + 47);
      A.spr(HAUS + '.eimer.v' + v.f, x + 44, y + 51);
    }
    if (v.st >= 3 && s.kamin > 0) A.spr(HAUS + '.kamin.' + U.clamp(Math.floor(s.kamin), 1, 3), x + 40, y + 15);
    if (v.st === 5) {
      if (s.on || night) A.spr(HAUS + '.fenster.' + (s.on ? 'an' : 'nacht'), x + 32, y + 36);
      if (gp >= 0) A.spr(HAUS + '.winker.v' + (v.f % 3) + '.' + (Math.floor(S.time * 4) % 2), x + 32, y + 36);
    } else if (gp >= 0 && v.st > 0) {
      A.R2(x + 20 + Math.round(gp * 10), y + 44 - Math.round(gp * 6), 2, 2, MOERTEL);   // Staubwölkchen
    }
  }
  // Bagger: Armphase wie drawBagger (Arbeitsgang bzw. benutzt), sonst Ruhe
  function baggerBild(o, S) {
    const gp = gang(S, o.state);
    if (gp < 0 && !benutzt(S, o)) return BAGGER;
    return BAGGER + '.arbeit.' + (Math.floor(gp >= 0 ? gp * 2.6 : S.time * 1.5) % 4);
  }
  function baggerTeile(x, y, w, h, s, S, o, night) {
    if (night) A.spr(BAGGER + '.glas.nacht', x + 29, y + 11);
    if (s._noetig) rundumBild(S, x + 32, y + 2);
  }
  // Kran: Ruhe = ganzes Bild; im Hub leeres Bild + Laufkatze, Seil, Haken, Last nach kranStand
  function kranHub(S, o) {
    const gp = gang(S, o.state);
    return gp >= 0 ? gp : benutzt(S, o) ? (S.time % 4.2) / 4.2 : -1;
  }
  function kranBild(o, S) { return kranHub(S, o) < 0 ? KRAN : KRAN + '.leer'; }
  function kranTeile(x, y, w, h, s, S, o, night) {
    const p = kranHub(S, o);
    if (p >= 0) {
      const k = kranStand(p), tx = k[0], ry = k[1];
      A.spr(KRAN + '.katze', x + tx - 3, y + 17);
      A.R2(x + tx, y + 17, 0.5, ry, SEIL);
      A.spr(KRAN + '.haken', x + tx - 1, y + 17 + ry + 4);
      if (k[2]) A.spr(KRAN + '.last.' + LAST[s._ladung === 1 || s._ladung === 2 ? s._ladung : 0], x + tx - 6, y + 17 + ry + 11);
    }
    if (night) A.spr(KRAN + '.glas.nacht', x + 89, y + 20);
    if (s._noetig) rundumBild(S, x + 99, y + 2);
  }
  // Mischer: Trommelstreifen wandern (5 Bilder), 10 Bilder/s beim Arbeiten, sonst 3
  function mischerBild(o, S) {
    const aktiv = gang(S, o.state) >= 0 || benutzt(S, o);
    return aktiv ? MISCHER + '.an.' + (Math.floor(S.time * 10) % 5) : MISCHER + '.ruhe.' + (Math.floor(S.time * 3) % 5);
  }
  function mischerTeile(x, y, w, h, s, S) { if (s._noetig) rundumBild(S, x + 20, y + 9); }
  // Kipper: Mulde 0/1/2 wie drawKipper, Räder 8 Bilder/s; in Ruhe das ruhende Bild
  function kipperBild(o, S) {
    const gp = gang(S, o.state);
    let kipp = -1;
    if (gp >= 0) kipp = gp < 0.2 ? 1 : gp < 0.7 ? 2 : gp < 0.85 ? 1 : 0;
    else if (benutzt(S, o)) kipp = KIPP_FOLGE[Math.floor(S.time * 0.8) % 4];
    return kipp < 0 ? KIPPER : KIPPER + '.' + KIPP_NAME[kipp] + '.' + (Math.floor(S.time * 8) % 2);
  }
  function kipperTeile(x, y, w, h, s, S, o, night) {
    if (night) A.spr(KIPPER + '.glas.nacht', x + 40, y + 12);
    if (s._noetig) rundumBild(S, x + 38, y + 5);
  }
  function stapelTeile(x, y, w, h, s, S) {
    if (s._noetig) A.spr(N('ziegelstapel') + '.hinweis', x + 8, y + 3 - Math.round(Math.abs(Math.sin(S.time * 3)) * 2));
  }
  const offenBild = (typ) => function (o) { return o.state.open > 0 ? typ + '.offen' : typ; };
  const anBild = (typ, hz) => function (o, S) {
    return benutzt(S, o) || gang(S, o.state) >= 0 ? typ + '.an.' + (Math.floor(S.time * hz) % 2) : typ;
  };
  function wagenTeile(x, y, w, h, s, S, o, night) { if (night) A.spr(N('bauwagen') + '.glas.nacht', x + 23, y + 16); }
  // Bauarbeiter: Variante 0 Fahne, 1 Hammer, 2 Brett; winkt beim Antippen/Abklatschen (wie drawArbeiter)
  function arbeiterBild(o, S) {
    const s = o.state, v = typeof s.variant === 'number' && s.variant >= 0 ? Math.floor(s.variant) % 3 : 0;
    const base = N('bauarbeiter') + '.v' + v;
    if (gang(S, s) >= 0 || benutzt(S, o)) return base + '.winkt.' + (Math.floor(S.time * 4) % 2);
    const t = S.time + o.x * 0.37;
    if (v === 0) return Math.floor(t * 0.8) % 3 === 0 ? base + '.fahne' : base;
    if (v === 1) return Math.floor(t * 2.5) % 4 < 2 && Math.floor(t * 5) % 2 ? base + '.hau' : base;
    return base;
  }

  const L = PS.LAYER;
  const types = {
    [N('haus')]: {
      w: 56, h: 52, movable: false, layer: L.BACK, place: 'aussen', tags: ['baustelle', 'haus'], skill: 'basteln',
      state: { stufe: 0, punkte: 0, farbe: 0, vorrat: 0, kamin: 0, fertigAm: -1 },
      persist: ['on', 'stufe', 'punkte', 'farbe', 'vorrat', 'kamin', 'fertigAm'],
      sprite: hausBild, overlay: hausTeile, draw: drawHaus, tap: tapHaus,
      use: {
        need: 'fun', rate: 7, dur: 5, pose: POSE.mauern, slots: [-5, 61], stages: HELFER,
        sfx: SND.hammer, start: hausStart, end: hausEnde,
        appeal(S, c, o) { return o.state.stufe >= 5 ? 0.3 : 1.2; },
      },
    },
    [N('bagger')]: {
      w: 44, h: 30, movable: false, layer: L.FURN, place: 'aussen', tags: ['baustelle', 'maschine', 'fahrzeug'],
      sprite: baggerBild, overlay: baggerTeile, draw: drawBagger, tap: tapBagger,
      use: { need: 'fun', rate: 10, dur: 6, pose: POSE.baggern, slots: [34], sitY: 8, stages: GROSSE, sfx: SND.rumble, end: wirkt([0], 1) },
    },
    [N('kran')]: {
      w: 110, h: 100, movable: false, layer: L.BACK, place: 'aussen', tags: ['baustelle', 'maschine'],
      sprite: kranBild, overlay: kranTeile, draw: drawKran, tap: tapKran, hit: hitKran,
      tick(S, o) { if (o.state._lift && !API.laeuft(S, o)) API.kranAbladen(S, o); },
      use: {
        need: 'fun', rate: 8, dur: 6, pose: POSE.steuern, slots: [82], stages: HELFER, sfx: SND.kran,
        end(S, c, o, interrupted) { if (!interrupted) { o.state._ladung = 0; API.kranAbladen(S, o); } },
      },
    },
    [N('mischer')]: {
      w: 26, h: 24, movable: true, layer: L.FURN, place: 'aussen', tags: ['baustelle', 'maschine'],
      sprite: mischerBild, overlay: mischerTeile, draw: drawMischer, tap: tapMischer,
      use: { need: 'fun', rate: 8, dur: 6, pose: POSE.schaufeln, slots: [-4], stages: HELFER, sfx: SND.mischer, end: wirkt([1, 2], 1) },
    },
    [N('kipper')]: {
      w: 48, h: 26, movable: false, layer: L.FURN, place: 'aussen', tags: ['baustelle', 'maschine', 'fahrzeug'],
      sprite: kipperBild, overlay: kipperTeile, draw: drawKipper, tap: tapKipper,
      use: { need: 'fun', rate: 8, dur: 5, pose: POSE.steuern, slots: [-5], stages: GROSSE, sfx: SND.piep, end: wirkt([1], 1) },
    },
    [N('ziegelstapel')]: {
      w: 22, h: 14, movable: false, layer: L.SMALL, place: 'aussen', tags: ['baustelle', 'ziegel'], skill: 'basteln',
      sprite: N('ziegelstapel'), overlay: stapelTeile, draw: drawStapel, tap: tapStapel,
      use: {
        need: 'fun', rate: 5, dur: 2.5, pose: POSE.tragen, slots: [11], stages: HELFER, sfx: SND.ziegel,
        end(S, c, o, interrupted) {
          if (interrupted) return;
          const h = API.haus(S, o.loc || PS.Loc.home);
          if (h) API.steinDazu(S, h, c);
        },
      },
    },
    [N('ziegel')]: {
      w: 10, h: 6, movable: true, layer: L.SMALL, place: 'aussen', tags: ['baustelle', 'ziegel', 'ding'],
      item: N('ziegel'), state: { hx: -1 }, persist: ['hx'],
      sprite: N('ziegel'), draw: drawZiegel, tap: tapZiegel,
    },
    [N('helmkiste')]: {
      w: 20, h: 14, movable: true, layer: L.SMALL, place: 'beides', tags: ['baustelle', 'helm', 'arbeitsplatz:baustelle'],
      catalog: { group: 'draussen', order: 72, price: 2 },
      sprite: offenBild(N('helmkiste')), draw: drawHelmkiste, tap: tapHelmkiste,
      use: {
        need: null, dur: 1.4, pose: POSE.helm, slots: [10], stages: ALLE, sfx: 'pop',
        start(S, c, o) { o.state.open = 1.5; },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          // Auf der Baustelle bleibt der Helm auf (Sicherheit); anderswo: auf/ab im Wechsel
          if (API.imOrt(c)) API.helmAuf(S, c, true);
          else API.helmAuf(S, c, !API.hatHelm(c));
        },
      },
    },
    [N('sandhaufen')]: {
      w: 30, h: 12, movable: true, layer: L.SMALL, place: 'aussen', tags: ['baustelle', 'sand', 'spielzeug'],
      catalog: { group: 'draussen', order: 73, price: 2 },
      sprite: N('sandhaufen'), draw: drawSand, tap: tapSand,
      use: { need: 'fun', rate: 10, dur: 7, pose: 'dig', slots: [8, 22], stages: KINDER, sfx: 'dig' },
    },
    [N('kieshaufen')]: {
      w: 28, h: 12, movable: true, layer: L.SMALL, place: 'aussen', tags: ['baustelle', 'spielzeug'],
      sprite: N('kieshaufen'), draw: drawKies, tap: tapKies,
      use: { need: 'fun', rate: 8, dur: 6, pose: 'play', slots: [14], stages: KINDER, sfx: SND.kies },
    },
    [N('sitzbagger')]: {
      w: 18, h: 16, movable: true, layer: L.FURN, place: 'aussen', tags: ['baustelle', 'spielzeug'], skill: 'sport',
      catalog: { group: 'draussen', order: 74, price: 5 },
      sprite: anBild(N('sitzbagger'), 2), draw: drawSitzbagger, tap: tapSitzbagger,
      use: { need: 'fun', rate: 12, dur: 6, pose: POSE.sitzbaggern, slots: [6], sitY: 7, stages: KINDER, sfx: 'dig' },
    },
    [N('schubkarre')]: {
      w: 20, h: 12, movable: true, layer: L.SMALL, place: 'aussen', tags: ['baustelle', 'spielzeug'], skill: 'sport',
      catalog: { group: 'draussen', order: 75, price: 3 },
      sprite: anBild(N('schubkarre'), 6), draw: drawSchubkarre, tap: tapSchubkarre,
      use: { need: 'fun', rate: 9, dur: 5, pose: POSE.schieben, slots: [-4], stages: HELFER, end: wirkt([0, 1], 1) },
    },
    [N('bauwagen')]: {
      w: 40, h: 28, movable: false, layer: L.TALL, place: 'aussen', tags: ['baustelle', 'essen', 'arbeitsplatz:baustelle'],
      sprite: offenBild(N('bauwagen')), overlay: wagenTeile, draw: drawBauwagen, tap: tapBauwagen,
      use: { need: 'hunger', rate: 10, dur: 6, pose: 'eat', slots: [11, 28], stages: ALLE, sfx: 'door', start(S, c, o) { o.state.open = 1.6; } },
    },
    [N('bauarbeiter')]: {
      w: 14, h: 26, movable: true, layer: L.FURN, place: 'aussen', tags: ['baustelle', 'spielzeug'],
      state: { variant: -1 }, persist: ['variant'],
      sprite: arbeiterBild, draw: drawArbeiter, tap: tapArbeiter,
      use: {
        need: 'fun', rate: 8, dur: 3, pose: POSE.winken, slots: [-6], stages: ALLE, sfx: SND.hallo,
        end(S, c, o, interrupted) { if (!interrupted) PS.Feelings.cause(S, c, 'gluecklich', { staerke: 1, quelle: ID }); },
      },
    },
    [N('laterne')]: {
      w: 10, h: 24, movable: true, layer: L.TALL, place: 'aussen', tags: ['baustelle', 'licht'],
      sprite(o) { return o.state.on ? N('laterne') + '.an' : N('laterne'); },
      draw: drawLaterne, tap: tapLaterne,
    },
    [N('tor')]: {
      w: 30, h: 34, movable: false, layer: L.BACK, place: 'aussen', tags: ['baustelle', 'tor'],
      portal: { to: 'zuhause' },
      sprite: offenBild(N('tor')), draw: drawTor, tap: tapTor,
    },
    [N('wegweiser')]: {
      w: 14, h: 28, movable: true, layer: L.SMALL, place: 'aussen', tags: ['baustelle', 'tor'],
      catalog: { group: 'draussen', order: 71, price: 2, hidden: true },   // Landkarte ersetzt Wegweiser
      portal: { to: 'baustelle', arriveAt: N('tor') },
      sprite: N('wegweiser'), draw: drawWegweiser, tap: tapWegweiser,
    },
  };

  PS.Packs.addTo(ID, { types, charLayers });
})(globalThis.PS = globalThis.PS || {});
