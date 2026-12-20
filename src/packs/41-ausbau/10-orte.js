// Pack ausbau – Orte (02 §4.12): Dachboden, Keller, Anbau (Wintergarten) und zweites Kinderzimmer als Unterräume
// der Gruppe 'zuhause', ihre Hintergründe (statisch, vom Kern zwischengespeichert), Ortssymbole und Platzierungen.
// Die Anbau-Orte zeigen bis zum Bau ein Gerüst (backdropDyn liest nur S.ext.ausbau, schreibt nie).
// Maße: Böden auf y = 190 wie im Haus; Zimmer 64 px hoch, der Dachboden ist unter dem First höher. Jeder Ort ist
// PS.FIT_W (352) breit wie die Ansicht am Tablet: rechts vom Raum geht es draußen weiter (sonst bliebe ein dunkler
// Streifen, und der Wechsel aus dem Haus würde die Ansicht neu skalieren).
// HD (plan/04 §7, H2 Teil 2): Jeder Ort hat backdropSprite 'ort.<id>' (art/ort-*.json, eine Fassung für alle
// Jahreszeiten; Gras, Laub, Boden und Dach färbt der Kern nach dem Thema um). backdrop bleibt bis H3 als Rückfall.
// Das Gerüst (backdropDyn) ist das Teilbild 'ort.<id>.geruest' (Pivot = logisch (16, 190)); ohne Bild wie früher.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const I = PS.Packs.def('ausbau').api._intern;
  const ID = I.ID, FY = 190, B = PS.FIT_W, NACHT = '#141838';

  // Farben (einmal gemischt)
  const BRETT = '#f1d9b4', BRETT_D = U.mix(BRETT, C.ink, 0.12), BRETT_L = U.mix(BRETT, C.white, 0.35);
  const DIELE = C.wood, DIELE_D = C.woodDark, DIELE_L = C.woodLight;
  const WAND = C.wallOut, WAND_D = C.wallOutDark;
  const WIMPEL = [C.red, C.yellow, C.blue, C.green, C.pink];
  const WASCH = '#dff0f2', WASCH_D = U.mix(WASCH, C.blue, 0.12);
  const WERK = '#f4e3c8', WERK_D = U.mix(WERK, C.wood, 0.22);
  const VORRAT = '#f6efc9', VORRAT_D = U.mix(VORRAT, C.orange, 0.18);
  const ROHR = C.greyLight, ROHR_D = U.mix(C.greyLight, C.ink, 0.2);
  const TERRA = '#e09a6b', TERRA_D = U.mix(TERRA, C.ink, 0.25);
  const RAHMEN = C.white, RAHMEN_D = C.greyLight;
  const HECKE = U.mix(C.grassLight, C.white, 0.35), HECKE_D = U.mix(C.grassLight, C.white, 0.1);
  const MINZE = '#d8f3e6', MINZE_D = '#bfe8d3';
  const GERUEST = C.greyDark, PLANKE = C.wood;

  const theme = (A, key, fb) => A.theme(key, fb);
  const icon = (rows, pal) => ({ rows, pal });

  // Busch mit Blüten und eine Tulpe (Garten rechts neben Anbau und Kinderzimmer)
  function busch(A, x) {
    const R = A.R, laub = theme(A, 'laub', C.green), d = theme(A, 'laubDunkel', C.grassDark);
    R(x + 3, FY - 14, 14, 14, d); R(x + 1, FY - 11, 18, 11, d);
    R(x + 4, FY - 13, 12, 11, laub); R(x + 2, FY - 10, 16, 8, laub);
    R(x + 5, FY - 12, 5, 2, theme(A, 'laubHell', C.grassLight));
    A.P(x + 6, FY - 7, C.pink); A.P(x + 13, FY - 9, C.yellow); A.P(x + 10, FY - 4, C.pink);
    R(x + 25, FY - 7, 1, 7, C.grassDark); R(x + 24, FY - 10, 3, 3, C.red); A.P(x + 25, FY - 11, C.red);
  }

  // Nacht wie im Kern (draußen 0,45; Zimmer ohne Licht +0,38, mit Licht warm), nur folgt das Zimmer der Dachform
  // statt eines Rechtecks (sonst läge ein dunkler Kasten auf dem Himmel neben dem Dach). halb(y): halbe Breite.
  function nacht(room, mid, top, halb) {
    return function (A, S, v, dark) {
      const g = A.g(), ex = v.extra || 0, lit = PS.Sim.roomLit(S, room);
      g.globalAlpha = dark * 0.45;
      A.R(v.camX, -ex, v.viewW, PS.H + ex, NACHT);
      g.globalAlpha = dark * (lit ? 0.16 : 0.38);
      for (let y = top; y < FY + 3; y += 2) { const h = Math.round(halb(y)); A.R(mid - h, y, h * 2, 2, lit ? C.lightWarm : NACHT); }
      g.globalAlpha = 1;
    };
  }

  // ---------------------------------------------------------------------------
  // Dachboden: langer Raum unter dem Dach, Balken, Dielen, Wimpelkette
  const D_RY = 58, D_EY = 154, D_MID = 160, D_K0 = 10, D_K1 = 310;
  const dHalb = (y) => 8 + ((y - D_RY) * (D_MID - D_K0 - 8)) / (D_EY - D_RY);   // halbe Innenbreite auf Höhe y
  function dachDach(x) {   // Oberkante des Dachs über x (Schnee, Regen), sonst null
    const d = Math.abs(x - D_MID);
    if (d > 171) return null;
    return Math.max(D_RY - 8, D_RY + ((d - 19) * (D_EY - D_RY)) / (D_MID - D_K0 - 8));
  }
  function dachbodenHintergrund(A, S) {
    const R = A.R, roof = theme(A, 'dach', C.roof), roofD = C.roofDark;
    // Haus unter der Traufe (außen), Dach im Schnitt, Sparren, Bretterwand innen
    R(-40, D_EY, 40 + D_K0 - 3, FY - D_EY, WAND);
    R(D_K1 + 3, D_EY, B + 40 - D_K1 - 3, FY - D_EY, WAND);
    for (let y = D_RY - 8; y < D_EY; y += 2) {
      const t = dHalb(y);
      const aussen = Math.max(12, Math.round(t + 11));
      R(D_MID - aussen, y, aussen * 2, 2, Math.floor((y - D_RY) / 4) % 2 ? roof : roofD);
      if (y < D_RY) continue;
      const sp = Math.round(t + 3), hw = Math.round(t);
      R(D_MID - sp, y, sp * 2, 2, DIELE_D);
      R(D_MID - hw, y, hw * 2, 2, BRETT);
    }
    R(D_K0 - 3, D_EY, 3, FY - D_EY, DIELE_D);
    R(D_K1, D_EY, 3, FY - D_EY, DIELE_D);
    R(D_K0, D_EY, D_K1 - D_K0, FY - D_EY, BRETT);
    // Fugen der Bretter
    for (let x = 16; x < D_K1; x += 12) {
      const d = Math.abs(x - D_MID);
      const top = Math.round(d <= 8 ? D_RY : Math.min(D_EY, D_RY + ((d - 8) * (D_EY - D_RY)) / (D_MID - D_K0 - 8)));
      R(x, top + 2, 1, FY - top - 2, BRETT_D);
      R(x + 1, top + 2, 1, 2, BRETT_L);
    }
    // Kehlbalken, Stützen
    const kb = Math.round(dHalb(112));
    R(D_MID - kb, 112, kb * 2, 6, DIELE);
    R(D_MID - kb, 112, kb * 2, 1, DIELE_L);
    R(D_MID - kb, 117, kb * 2, 1, DIELE_D);
    for (const px of [98, 222]) {
      R(px, 118, 4, FY - 118, DIELE);
      R(px, 118, 1, FY - 118, DIELE_L);
      R(px + 3, 118, 1, FY - 118, DIELE_D);
    }
    // Wimpelkette unter dem Balken
    let k = 0;
    for (let x = D_MID - kb + 10; x < D_MID + kb - 10; x += 18) {
      if (x > 146 && x < 172) continue;
      const col = WIMPEL[k++ % WIMPEL.length];
      R(x, 119, 5, 2, col);
      R(x + 1, 121, 3, 1, col);
      A.P(x + 2, 122, col);
    }
    // Dielenboden, darunter Deckenbalken und Hauswand
    R(-40, FY, B + 80, 5, DIELE);
    R(-40, FY, B + 80, 1, DIELE_L);
    R(-40, FY + 5, B + 80, 3, DIELE_D);
    R(-40, FY + 8, B + 80, 216 - FY - 8, WAND);
    for (let x = 6; x < B; x += 24) R(x + (Math.floor(x / 24) % 2 ? 12 : 0), FY + 1, 1, 4, DIELE_D);
    for (let x = 0; x < B; x += 40) R(x + 8, FY + 12, 14, 2, WAND_D);
  }

  // ---------------------------------------------------------------------------
  // Keller: drei Räume unter der Erde, oben Gras und Himmel, Steinboden
  const K_W = 330, K_CY = 126, K_GY = 80;
  const K_RAUM = [[8, 112, WASCH, WASCH_D], [116, 220, WERK, WERK_D], [224, 322, VORRAT, VORRAT_D]];
  function kellerHintergrund(A, S) {
    const R = A.R, P = A.P;
    const gras = theme(A, 'gras', C.grass), grasD = theme(A, 'grasDunkel', C.grassDark), boden = theme(A, 'boden', C.soil);
    R(-40, K_GY, B + 80, 216 - K_GY, boden);
    R(-40, K_GY - 2, B + 80, 4, gras);
    R(-40, K_GY + 2, B + 80, 2, grasD);
    for (let x = -36; x < B + 40; x += 7) P(x + 2, K_GY - 3 - ((x * 7) & 1), gras);
    for (let x = -30; x < B + 40; x += 23) R(x + ((x * 13) % 9), K_GY + 12 + ((x * 5) % 17), 3, 2, C.soilDark);
    for (let x = -20; x < B + 40; x += 31) R(x + ((x * 7) % 11), K_GY + 24 + ((x * 3) % 9), 2, 2, C.stone);
    // Decke, Außenwände
    R(0, K_CY - 6, K_W, 6, C.slab);
    R(0, K_CY - 1, K_W, 1, C.slabDark);
    R(2, K_CY, 6, FY - K_CY, C.slabDark);
    R(322, K_CY, 6, FY - K_CY, C.slabDark);
    // Räume mit Tapeten und Mustern
    for (let i = 0; i < K_RAUM.length; i++) {
      const r = K_RAUM[i], x0 = r[0], x1 = r[1];
      R(x0, K_CY, x1 - x0, FY - K_CY, r[2]);
      if (i === 0) {   // Fliesen
        for (let x = x0 + 8; x < x1; x += 8) R(x, K_CY, 1, FY - K_CY, r[3]);
        for (let y = K_CY + 8; y < FY; y += 8) R(x0, y, x1 - x0, 1, r[3]);
      } else if (i === 1) {   // Bretter
        for (let x = x0 + 10; x < x1; x += 10) R(x, K_CY, 1, FY - K_CY, r[3]);
      } else {   // Punkte
        for (let y = K_CY + 6; y < FY - 4; y += 10) for (let x = x0 + 6 + (Math.floor(y / 10) % 2) * 5; x < x1 - 2; x += 10) P(x, y, r[3]);
      }
    }
    // Innenwände mit Durchgang (32 px)
    R(112, K_CY, 4, FY - 32 - K_CY, C.slabDark);
    R(220, K_CY, 4, FY - 32 - K_CY, C.slabDark);
    R(112, FY - 32, 4, 32, WERK);
    R(220, FY - 32, 4, 32, VORRAT);
    // Rohre in der Waschküche (gemütlich, hell)
    R(8, K_CY + 2, 104, 2, ROHR);
    R(8, K_CY + 4, 104, 1, ROHR_D);
    R(100, K_CY + 4, 2, 18, ROHR);
    // Steinboden
    R(-40, FY, B + 80, 26, C.slab);
    R(-40, FY, B + 80, 1, C.slabDark);
    for (let x = 0; x < K_W; x += 16) R(x, FY + 1, 1, 6, C.slabDark);
    R(-40, FY + 7, B + 80, 1, C.slabDark);
  }

  // ---------------------------------------------------------------------------
  // Anbau (Wintergarten): Glashaus mit weißen Rahmen, Brüstung, Hecke dahinter; Himmel durch das Glas
  const A_W = 300, A_RID = 96, A_EAVE = 124, A_MID = 150, A_X0 = 6, A_X1 = 294;
  const aDach = (x) => A_RID + (Math.abs(x - A_MID) * (A_EAVE - A_RID)) / (A_MID - A_X0);
  function anbauHintergrund(A, S) {
    const R = A.R, P = A.P;
    const gras = theme(A, 'gras', C.grass), grasD = theme(A, 'grasDunkel', C.grassDark), boden = theme(A, 'boden', C.soil);
    R(-40, FY, B + 80, 216 - FY, boden);
    R(-40, FY, B + 80, 4, gras);
    R(-40, FY + 4, B + 80, 2, grasD);
    busch(A, A_X1 + 14);
    // Hecke hinter dem Glas, Brüstung
    R(A_X0, 156, A_X1 - A_X0, 18, HECKE);
    for (let x = A_X0 + 4; x < A_X1 - 4; x += 9) R(x, 153 + ((x * 3) % 3), 7, 4, HECKE_D);
    R(A_X0, 174, A_X1 - A_X0, FY - 174, WAND);
    R(A_X0, 174, A_X1 - A_X0, 1, WAND_D);
    for (let y = 178; y < FY; y += 5) for (let x = A_X0 + (Math.floor(y / 5) % 2) * 6; x < A_X1; x += 12) R(x, y, 1, 4, WAND_D);
    // Fliesenboden
    R(A_X0, FY, A_X1 - A_X0, 4, TERRA);
    for (let x = A_X0 + 8; x < A_X1; x += 10) R(x, FY, 1, 4, TERRA_D);
    // Rahmen: Pfosten, Traufe, Zugbalken, Dachsprossen
    for (let x = A_X0; x <= A_X1; x += 48) {
      const top = Math.round(aDach(x));
      R(x - 1, top, 3, FY - top, RAHMEN);
      R(x + 1, top, 1, FY - top, RAHMEN_D);
    }
    R(A_X0 - 1, A_EAVE - 3, A_X1 - A_X0 + 3, 3, RAHMEN);
    R(A_X0 - 1, 118, A_X1 - A_X0 + 3, 3, RAHMEN);
    R(A_X0 - 1, 120, A_X1 - A_X0 + 3, 1, RAHMEN_D);
    for (let x = A_X0 - 2; x < A_X1 + 2; x += 4) R(x, Math.round(aDach(x)) - 1, 4, 3, RAHMEN);
    R(A_MID - 2, A_RID - 3, 5, 3, RAHMEN_D);
    // Glanzpunkte im Glas
    for (let x = A_X0 + 12; x < A_X1; x += 48) { P(x, 132, C.white); P(x + 1, 131, C.white); P(x + 2, 130, C.white); }
  }

  // ---------------------------------------------------------------------------
  // Zweites Kinderzimmer: Flachdach, Minz-Tapete mit Sternchen, Holzboden; außen Garten
  const Z_W = 260, Z_CY = 126;
  function kinderHintergrund(A, S) {
    const R = A.R, P = A.P;
    const gras = theme(A, 'gras', C.grass), grasD = theme(A, 'grasDunkel', C.grassDark), boden = theme(A, 'boden', C.soil);
    const dach = theme(A, 'dach', C.roof);
    R(-40, FY, B + 80, 216 - FY, boden);
    R(-40, FY, B + 80, 4, gras);
    R(-40, FY + 4, B + 80, 2, grasD);
    busch(A, Z_W + 14);
    busch(A, Z_W + 56);
    R(0, Z_CY - 10, Z_W, 10, dach);
    R(0, Z_CY - 10, Z_W, 2, C.roofLight);
    R(0, Z_CY - 1, Z_W, 1, C.roofDark);
    R(2, Z_CY, 6, FY - Z_CY, WAND);
    R(252, Z_CY, 6, FY - Z_CY, WAND);
    R(8, Z_CY, 244, FY - Z_CY, MINZE);
    for (let y = Z_CY + 8; y < FY - 6; y += 14) {
      for (let x = 16 + (Math.floor(y / 14) % 2) * 9; x < 248; x += 18) {
        P(x, y - 1, MINZE_D); P(x - 1, y, MINZE_D); P(x, y, MINZE_D); P(x + 1, y, MINZE_D); P(x, y + 1, MINZE_D);
      }
    }
    R(8, FY - 4, 244, 4, MINZE_D);
    R(4, FY, 252, 4, DIELE);
    R(4, FY, 252, 1, DIELE_L);
    for (let x = 14; x < 252; x += 20) R(x, FY + 1, 1, 3, DIELE_D);
  }

  // Gerüst und Absperrband, solange ein Anbau noch nicht gebaut ist (bewegt sich nicht; je Bild ≤ 40 Rechtecke).
  // HD: ein Bild (ort-anbau.json / ort-kinderzimmer.json), linke untere Ecke auf (GERUEST_X0, FY).
  const GERUEST_X0 = 16;
  const GERUEST_BILD = { 1: 'ort.' + I.ANBAU + '.geruest', 2: 'ort.' + I.KINDER + '.geruest' };
  function geruest(A, S, n, w) {
    const d = S.ext && S.ext[ID];
    if (d && d.gebaut && d.gebaut[n - 1]) return;
    const bild = GERUEST_BILD[n];
    if (PS.Sprites && PS.Sprites.drawable(bild)) { A.spr(bild, GERUEST_X0, FY); return; }
    const R = A.R;
    for (let x = 30; x < w - 20; x += Math.round((w - 60) / 2)) R(x, 104, 2, FY - 104, GERUEST);
    R(24, 140, w - 44, 2, PLANKE);
    R(24, 166, w - 44, 2, PLANKE);
    for (let x = 20, k = 0; x < w - 20; x += 10, k++) R(x, 180, 10, 2, k % 2 ? C.white : C.red);
  }

  // ---------------------------------------------------------------------------
  const ORTE = { locations: [
    {
      id: I.DACH, group: 'zuhause', order: 2, width: B,
      icon: icon(['...r...', '..rrr..', '.rryrr.', 'rryyyrr', '.bbybb.', '.bbbbb.', '.bbbbb.'], { r: C.roof, y: C.yellow, b: C.woodLight }),
      levels: [{ floorY: FY, ceilY: 118, walk: [16, 304] }],
      rooms: [{ id: ID + ':dachkammer', level: 0, x0: D_K0, x1: D_K1, y0: D_RY - 4, y1: FY, paper: BRETT, paper2: BRETT_D }],
      entry: { level: 0, x: 40 }, outdoor: false, sky: true,
      isOutdoor(x, y) { const r = dachDach(x); return r == null || y < r; },
      roofLine: dachDach,
      backdropSprite: 'ort.' + I.DACH,
      backdrop: dachbodenHintergrund,
      night: nacht(ID + ':dachkammer', D_MID, D_RY, (y) => Math.min(D_MID - D_K0, dHalb(y))),
    },
    {
      id: I.KELLER, group: 'zuhause', order: 3, width: B,
      icon: icon(['...y...', '..yyy..', '...y...', 'ss.....', 'ssss...', 'ssssss.', 'sssssss'], { y: C.yellow, s: C.stone }),
      levels: [{ floorY: FY, ceilY: K_CY, walk: [14, 316] }],
      rooms: [
        { id: ID + ':waschkueche', level: 0, x0: 8, x1: 112, paper: WASCH, paper2: WASCH_D },
        { id: ID + ':werkstatt', level: 0, x0: 116, x1: 220, paper: WERK, paper2: WERK_D },
        { id: ID + ':vorrat', level: 0, x0: 224, x1: 322, paper: VORRAT, paper2: VORRAT_D },
      ],
      entry: { level: 0, x: 44 }, outdoor: false, sky: true,
      // Himmel und Grasnarbe oben bleiben draußen (Regen, Schnee); ground() bleibt der Kellerboden (Vorgabe floorY):
      // Glühwürmchen (sternenhimmel, ground() − 4 … − 37) flögen sonst nachts im Keller über der Erdschicht
      isOutdoor(x, y) { return y < K_GY; },
      backdropSprite: 'ort.' + I.KELLER,
      backdrop: kellerHintergrund,
    },
    {
      id: I.ANBAU, group: 'zuhause', order: 4, width: B,
      icon: icon(['...b...', '..bbb..', '.bgbgb.', 'bggbggb', 'bggbggb', 'bbbbbbb', '.......'], { b: C.blue, g: C.green }),
      levels: [{ floorY: FY, ceilY: 121, walk: [12, 288] }],
      rooms: [{ id: ID + ':wintergarten', level: 0, x0: A_X0, x1: A_X1, y0: A_RID, y1: FY }],
      entry: { level: 0, x: 30 }, outdoor: false, sky: true,
      isOutdoor(x, y) { return x < A_X0 || x > A_X1 || y < aDach(x) - 2; },
      roofLine(x) { return x < A_X0 || x > A_X1 ? null : aDach(x) - 1; },
      backdropSprite: 'ort.' + I.ANBAU,
      backdrop: anbauHintergrund,
      night: nacht(ID + ':wintergarten', A_MID, A_RID, (y) => Math.min(A_MID - A_X0, ((y - A_RID) * (A_MID - A_X0)) / (A_EAVE - A_RID))),
      backdropDyn(A, S) { geruest(A, S, 1, A_W); },
    },
    {
      id: I.KINDER, group: 'zuhause', order: 5, width: B,
      icon: icon(['b.....b', 'bpppppb', 'b.....b', 'b.....b', 'byyyyyb', 'b.....b', 'b.....b'], { b: C.wood, p: C.pink, y: C.yellow }),
      levels: [{ floorY: FY, ceilY: Z_CY, walk: [12, 248] }],
      rooms: [{ id: ID + ':kinderzimmer2', level: 0, x0: 8, x1: 252, paper: MINZE, paper2: MINZE_D }],
      entry: { level: 0, x: 28 }, outdoor: false, sky: true,
      isOutdoor(x, y) { return x < 4 || x > 256 || y < Z_CY - 10; },
      roofLine(x) { return x < 0 || x > Z_W ? null : Z_CY - 10; },
      backdropSprite: 'ort.' + I.KINDER,
      backdrop: kinderHintergrund,
      backdropDyn(A, S) { geruest(A, S, 2, Z_W); },
    },
  ] };

  // ---------------------------------------------------------------------------
  // Platzierungen. Im Haus nur mit ifFree (02 §4.3): Klappleiter an der Decke im Treppenhaus (x 174), Tür unter der
  // Treppe (x 155, Belegungsplan). Kein fester Gartenplatz (01 §4): das Baustellenschild kommt dort über die Kiste.
  // In den eigenen Orten fest; Waschküche ab x 56 frei für haushalt, Vorratsraum 224–296 für die Kegelbahn.
  const P = (id, type, loc, level, x, ifFree) => {
    const p = { id: ID + ':' + id, type: ID + ':' + type, loc, level, x };
    if (ifFree) p.ifFree = true;
    return p;
  };
  const placements = [
    P('dachleiter', 'dachleiter', 'zuhause', 1, 174, true),
    P('kellertuer', 'kellertuer', 'zuhause', 0, 155, true),
    // Dachboden
    P('dachluke', 'dachluke', I.DACH, 0, 22),
    P('rundfenster-links', 'rundfenster', I.DACH, 0, 64),
    P('rundfenster-rechts', 'rundfenster', I.DACH, 0, 242),
    P('birne-dach', 'gluehbirne', I.DACH, 0, 155),
    P('geruempelkiste', 'geruempelkiste', I.DACH, 0, 118),
    P('dach-sessel', 'haengesessel', I.DACH, 0, 194),
    P('dach-sack', 'sitzsack', I.DACH, 0, 262),
    // Keller
    P('kellertreppe', 'kellertreppe', I.KELLER, 0, 10),
    P('kfenster-wasch', 'kellerfenster', I.KELLER, 0, 40),
    P('kfenster-werk', 'kellerfenster', I.KELLER, 0, 190),
    P('kfenster-vorrat', 'kellerfenster', I.KELLER, 0, 238),
    P('birne-wasch', 'gluehbirne', I.KELLER, 0, 72),
    P('birne-werk', 'gluehbirne', I.KELLER, 0, 140),
    P('birne-vorrat', 'gluehbirne', I.KELLER, 0, 296),
    P('werkbank', 'werkbank', I.KELLER, 0, 150),
    P('vorratsregal', 'vorratsregal', I.KELLER, 0, 298),
    // Anbau 1 (Wintergarten), bis zum Bau mit Baustelle
    P('glastuer', 'glastuer', I.ANBAU, 0, 8),
    P('baustelle-anbau', 'baustelle', I.ANBAU, 0, 138),
    P('pflanze-links', 'kuebelpflanze', I.ANBAU, 0, 30),
    P('pflanze-rechts', 'kuebelpflanze', I.ANBAU, 0, 264),
    P('birne-anbau', 'gluehbirne', I.ANBAU, 0, 145),
    // Anbau 2 (zweites Kinderzimmer)
    P('glastuer2', 'glastuer2', I.KINDER, 0, 8),
    P('baustelle-kinder', 'baustelle', I.KINDER, 0, 118),
    P('rundfenster-kinder', 'rundfenster', I.KINDER, 0, 168),
    P('birne-kinder', 'gluehbirne', I.KINDER, 0, 96),
  ];

  // Ohne Kellertür und Klappleiter (keine Kiste) wären Keller und Dachboden unerreichbar. Hat ein anderes Pack
  // den Platz zuerst belegt (ifFree), stellen wir sie trotzdem hin; auch in alte Spielstände.
  const PORTALE = [['kellertuer', 0, 155], ['dachleiter', 1, 174]];
  function portale(S) {
    for (const p of PORTALE) {
      const type = ID + ':' + p[0];
      if (!S.objects.some((o) => o.type === type && o.loc === PS.Loc.home)) {
        PS.World.addObject(S, { id: type, type, loc: PS.Loc.home, level: p[1], x: p[2], reason: 'platzierung' });
      }
    }
  }

  PS.Packs.addTo(ID, {
    locations: ORTE.locations, placements,
    newGame: portale, added: portale, loaded: portale,
    tickSlow(S) {   // Schilder, die in einem fertigen Anbau wieder auftauchen (z. B. „Möbel zurück“), räumen
      const d = S.ext && S.ext[ID];
      if (!d || !d.gebaut || (!d.gebaut[0] && !d.gebaut[1])) return;
      for (let i = S.objects.length - 1; i >= 0; i--) {
        const o = S.objects[i];
        if (o.type !== I.BAUSTELLE || o.held) continue;
        const n = o.loc === I.ANBAU ? 1 : o.loc === I.KINDER ? 2 : 0;
        if (n && d.gebaut[n - 1] && !I.imBau(S, n)) PS.World.removeObject(S, o.id);
      }
    },
  });
})(globalThis.PS = globalThis.PS || {});
