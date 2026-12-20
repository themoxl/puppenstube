// Pack „Märchenschloss“, Teil 3: Ort 'schloss' (02 §4.12), Kulisse, Wimpel und Falter (backdropDyn), Nachtglanz
// (Render-Hook z 75, 03 §1.8) und Aufstellung. Garten 0–176, Schloss 176–504 (zwei Geschosse), Terrasse.
// HD (plan/04 §7, art/ort-schloss.json): backdropSprite 'ort.schloss' (1200×528, Themenfarben färbt der Kern um);
// backdrop bleibt bis H3 als Rückfall. Wimpel und Falter zeichnet backdropDyn als Bilder (Bewegung bleibt Code),
// nachts dazu Nachtglas mit Sternen in Küchen- und Bogenfenstern (wie Schwimmbad und Zuhause); der Nachtglanz legt
// die leuchtenden Teile der an-Bilder (Glas, Lichtkugeln) über die Nacht.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'schloss', ORT = 'schloss';
  const N = (k) => ID + ':' + k;
  const mix = U.mix;

  // Maße (logische Pixel)
  const BREITE = 600, BODEN = 190;
  const FLOOR_Y = [190, 116], CEIL_Y = [122, 52];
  const CL = 176, CR = 504;                                  // Außenkanten
  const COLS = [[180, 264], [268, 320], [324, 500]];
  const WALLS = [[176, 180], [264, 268], [320, 324], [500, 504]];
  const DOOR_H = 32;
  const WALK = [[6, BREITE - 6], [184, 496]];
  const STAIR = { bottomX: 274, topX: 314 };
  const ZINNE_Y = 36;                                        // Oberkante der Zinnen
  const FAHNEN = [300, 440];

  // Farben (einmal gemischt)
  const STEIN = '#f5d6e4', STEIN_D = mix(STEIN, C.ink, 0.16), STEIN_L = mix(STEIN, C.white, 0.45);
  const DACH = '#8fb7e8', DACH_D = mix(DACH, C.ink, 0.2), DACH_L = mix(DACH, C.white, 0.35);
  const GOLD = '#f2c14e', GOLD_D = mix(GOLD, C.ink, 0.3);
  const ROT = '#d9555a', ROT_D = mix(ROT, C.ink, 0.25), ROSA = '#f4a8c8', ROSA_D = mix(ROSA, C.ink, 0.22);
  const MARMOR = '#f4eef6', MARMOR_D = mix(MARMOR, C.ink, 0.14), LILA_FUGE = '#e2d3ee';
  const KIES = '#efe3cf', KIES_D = mix(KIES, C.ink, 0.15);
  const HUEGEL = mix(C.grassLight, C.white, 0.55), HUEGEL2 = mix(C.grassLight, C.white, 0.4);
  const HECKE_FERN = mix(C.grassDark, C.white, 0.35), HECKE_FERN_L = mix(C.grass, C.white, 0.35);
  const GLAS = C.glass, GLAS_L = mix(C.glass, C.white, 0.5);
  const PARKETT = '#e8c49a', PARKETT_D = mix(PARKETT, C.ink, 0.2);
  const FLIESE = '#fdf6ee', FLIESE_2 = '#f6c8d8';
  const GLANZ = C.lightWarm, LAMPE_AN = '#fff3b0';
  const FALTER = [C.pink, C.yellow];
  const BLUMEN = [C.pink, C.yellow, C.white, C.purple];

  const ZIMMER = [
    { id: N('kueche'), level: 0, col: 0, paper: '#fff0c8', paper2: '#ffe2a0', pattern: 'tiles', floor: 'fliesen' },
    { id: N('halle'), level: 0, col: 1, paper: '#f3ecf6', paper2: '#e3d8ec', pattern: 'diamonds', floor: 'marmor' },
    { id: N('ballsaal'), level: 0, col: 2, paper: '#e9ddfa', paper2: '#dccdf4', pattern: 'stripes', floor: 'parkett' },
    { id: N('turmzimmer'), level: 1, col: 0, paper: '#dcecff', paper2: '#c4dbf6', pattern: 'stars', floor: 'wood' },
    { id: N('galerie'), level: 1, col: 1, paper: '#f3ecf6', paper2: '#e3d8ec', pattern: 'diamonds', floor: 'marmor' },
    { id: N('thronsaal'), level: 1, col: 2, paper: '#ffe2ea', paper2: '#f9cad8', pattern: 'lilien', floor: 'marmor' },
  ];
  for (const r of ZIMMER) {
    r.x0 = COLS[r.col][0]; r.x1 = COLS[r.col][1];
    r.y0 = CEIL_Y[r.level]; r.y1 = FLOOR_Y[r.level];
  }
  const PAPER_D = ZIMMER.map((r) => mix(r.paper, C.inkSoft, 0.3));

  // Geometrie (wie das Grundhaus)
  const drinnen = (x) => x >= CL && x <= CR;
  function landing(x, y) {
    const level = drinnen(x) && y <= FLOOR_Y[1] + 3 ? 1 : 0;
    return { level, x: U.clamp(x, WALK[level][0], WALK[level][1]) };
  }
  function tapTarget(x, y) {
    const inRow = (lvl) => y >= CEIL_Y[lvl] - 4 && y <= FLOOR_Y[lvl] + 6;
    if (drinnen(x) && inRow(1)) return { level: 1, x: U.clamp(x, WALK[1][0], WALK[1][1]) };
    if ((drinnen(x) && inRow(0)) || (!drinnen(x) && y >= FLOOR_Y[0] - 60)) return { level: 0, x: U.clamp(x, WALK[0][0], WALK[0][1]) };
    return null;
  }
  const dropRange = (level, w) => (level === 1 ? [COLS[0][0], COLS[2][1] - w] : [0, BREITE - w]);
  function placeX(level, x, w) {
    const cx = x + w / 2;
    if (level === 0 && !drinnen(cx)) {
      if (cx < CL && w <= CL) return U.clamp(Math.round(x), 0, CL - w);
      if (cx > CR && w <= BREITE - CR) return U.clamp(Math.round(x), CR, BREITE - w);
    }
    let best = COLS[0], bestD = 1e9;
    for (const col of COLS) {
      const d = cx < col[0] ? col[0] - cx : cx > col[1] ? cx - col[1] : 0;
      if (d < bestD) { bestD = d; best = col; }
    }
    return U.clamp(Math.round(x), best[0], Math.max(best[0], best[1] - w));
  }
  const roofLine = (x) => (x >= CL - 2 && x <= CR + 2 ? ZINNE_Y : null);

  // Hintergrund (zwischengespeichert)
  function huegel(A, cx, hw, top, col) {
    for (let k = 0; k < 4; k++) { const w = Math.round(hw * (0.5 + k * 0.17)) * 2; A.R(cx - w / 2, top + k * 3, w, 3, col); }
    A.R(cx - hw * 1.2, top + 12, hw * 2.4, BODEN - top - 12, col);
  }

  function garten(A) {
    const R = A.R, P = A.P;
    const gras = A.theme('gras', C.grass), grasD = A.theme('grasDunkel', C.grassDark), boden = A.theme('boden', C.soil);
    huegel(A, 60, 80, 132, HUEGEL); huegel(A, 560, 70, 136, HUEGEL); huegel(A, 140, 60, 146, HUEGEL2);
    for (const [a, b] of [[34, CL - 4], [CR + 4, BREITE]]) {
      R(a, 174, b - a, 16, HECKE_FERN);
      for (let x = a + 2; x < b - 6; x += 10) R(x, 171 + ((x >> 2) % 2), 8, 4, HECKE_FERN_L);
      for (let x = a + 5, i = 0; x < b - 3; x += 13, i++) P(x, 176 + (i % 3) * 3, BLUMEN[i % BLUMEN.length]);
    }
    // Boden mit Gras und Kiesweg
    R(0, BODEN, BREITE, 40, boden);
    R(0, BODEN, BREITE, 3, gras); R(0, BODEN + 3, BREITE, 2, grasD);
    for (let x = 2; x < BREITE; x += 9) { P(x, BODEN - 1, gras); if (x % 4 === 3) P(x + 3, BODEN - 1, grasD); }
    R(0, BODEN + 5, CL, 3, KIES); R(CR, BODEN + 5, BREITE - CR, 3, KIES);
    for (let x = 4; x < BREITE; x += 11) if (!drinnen(x)) P(x, BODEN + 6, KIES_D);
    for (let x = 7; x < BREITE; x += 23) if (!drinnen(x)) R(x, BODEN + 12 + (x % 5), 3, 2, C.soilDark);
  }

  // Türme, Zinnen, Geschossband, Sockel
  function kegel(A, cx, unten, oben, halb) {
    const R = A.R, n = Math.round((unten - oben) / 2);
    for (let k = 0; k < n; k++) {
      const hw = Math.max(1, Math.round(((k + 1) / n) * halb));
      const y = oben + k * 2;
      R(cx - hw, y, hw * 2, 2, k % 3 === 2 ? DACH_D : DACH);
      R(cx - hw, y, 1, 2, C.ink); R(cx + hw - 1, y, 1, 2, C.ink);
      if (k % 3 === 0 && hw > 3) R(cx - hw + 2, y, 1, 1, DACH_L);
    }
    R(cx - halb - 1, unten, halb * 2 + 2, 2, C.ink);
    R(cx, oben - 4, 1, 4, C.greyDark); R(cx + 1, oben - 4, 3, 2, ROSA);
  }
  function turm(A, x0, x1, oben, dachOben) {
    const R = A.R;
    R(x0, oben, x1 - x0, ZINNE_Y - oben + 4, STEIN);
    R(x0, oben, 1, ZINNE_Y - oben + 4, C.ink); R(x1 - 1, oben, 1, ZINNE_Y - oben + 4, C.ink);
    R(x0 + 1, oben, 2, ZINNE_Y - oben + 4, STEIN_L);
    for (let y = oben + 5; y < ZINNE_Y; y += 6) R(x0 + 4, y, x1 - x0 - 8, 1, STEIN_D);
    // rundes Fenster
    const cx = (x0 + x1) >> 1;
    A.map(cx - 3, oben + 4, ['..kkk..', '.kgggk.', 'kgglggk', 'kkkkkkk', 'kgggggk', '.kgggk.', '..kkk..'],
      { k: GOLD_D, g: GLAS, l: C.white });
    kegel(A, cx, oben, dachOben, ((x1 - x0) >> 1) + 4);
  }
  function schloss(A) {
    const R = A.R, P = A.P;
    turm(A, 190, 254, 18, -10);
    turm(A, 466, 496, 22, 2);
    R(CL - 2, ZINNE_Y + 4, CR - CL + 4, CEIL_Y[1] - ZINNE_Y - 4, STEIN);
    R(CL - 2, ZINNE_Y + 4, CR - CL + 4, 1, STEIN_L);
    for (let x = CL - 2; x < CR; x += 10) {
      if (x > 186 && x < 256) continue;
      R(x, ZINNE_Y, 6, 4, STEIN); R(x, ZINNE_Y, 6, 1, STEIN_L); R(x + 5, ZINNE_Y, 1, 4, STEIN_D);
    }
    R(CL - 2, CEIL_Y[1] - 2, CR - CL + 4, 2, GOLD_D);
    R(CL - 2, ZINNE_Y + 4, 1, CEIL_Y[1] - ZINNE_Y - 4, C.ink); R(CR + 1, ZINNE_Y + 4, 1, CEIL_Y[1] - ZINNE_Y - 4, C.ink);
    // Wappen in der Mitte: Herz mit Krone
    A.map(406, ZINNE_Y + 6, ['y.y.y', 'yyyyy', 'rr.rr', 'rrrrr', '.rrr.', '..r..'], { y: GOLD, r: ROT });
    for (const fx of FAHNEN) { R(fx, ZINNE_Y - 16, 1, 16, C.greyDark); P(fx, ZINNE_Y - 17, GOLD); }
    R(CL, FLOOR_Y[1] + 3, CR - CL, CEIL_Y[0] - FLOOR_Y[1] - 3, STEIN);
    R(CL, FLOOR_Y[1] + 4, CR - CL, 1, GOLD_D);
    R(CL - 2, BODEN, CR - CL + 4, 6, STEIN_D);
    R(CL - 2, BODEN + 6, CR - CL + 4, 1, C.inkSoft);
    for (let x = CL + 4; x < CR; x += 12) R(x, BODEN + 2, 1, 3, mix(STEIN_D, C.ink, 0.2));
  }

  // Tapeten mit Mustern
  function tapete(A, r, i) {
    const R = A.R, P = A.P;
    const x0 = r.x0, y0 = r.y0, w = r.x1 - r.x0, h = r.y1 - r.y0, p2 = r.paper2;
    R(x0, y0, w, h, r.paper);
    switch (r.pattern) {
      case 'stripes':
        for (let x = x0 + 4; x < x0 + w; x += 12) R(x, y0, 4, h - 3, p2);
        break;
      case 'stars':
        for (let y = y0 + 6, k = 0; y < y0 + h - 8; y += 15, k++) {
          for (let x = x0 + (k % 2 ? 6 : 13); x < x0 + w - 3; x += 15) { R(x, y + 1, 3, 1, p2); R(x + 1, y, 1, 3, p2); }
        }
        break;
      case 'diamonds':
        for (let y = y0 + 6, k = 0; y < y0 + h - 8; y += 12, k++) {
          for (let x = x0 + (k % 2 ? 4 : 10); x < x0 + w - 3; x += 12) { P(x + 1, y, p2); R(x, y + 1, 3, 1, p2); P(x + 1, y + 2, p2); }
        }
        break;
      case 'lilien':
        for (let y = y0 + 7, k = 0; y < y0 + h - 8; y += 13, k++) {
          for (let x = x0 + (k % 2 ? 5 : 12); x < x0 + w - 3; x += 14) { P(x + 1, y, p2); R(x, y + 1, 3, 2, p2); P(x + 1, y + 3, p2); }
        }
        break;
      case 'tiles': {
        const ty = y0 + Math.floor(h * 0.5);
        R(x0, ty, w, h - (ty - y0) - 3, FLIESE);
        for (let y = ty + 5; y < y0 + h - 3; y += 6) R(x0, y, w, 1, p2);
        for (let x = x0 + 5; x < x0 + w; x += 10) R(x, ty, 1, y0 + h - 3 - ty, p2);
        R(x0, ty - 1, w, 1, PAPER_D[i]);
        break;
      }
      default:
        break;
    }
    R(x0, y0 + h - 3, w, 3, PAPER_D[i]);
  }

  function fussboden(A, r) {
    const R = A.R, y = r.y1, x0 = r.x0, w = r.x1 - r.x0;
    if (r.floor === 'fliesen') {
      R(x0, y, w, 3, FLIESE);
      for (let x = x0; x < r.x1; x += 8) R(x, y, 4, 3, FLIESE_2);
    } else if (r.floor === 'marmor') {
      R(x0, y, w, 3, MARMOR);
      for (let x = x0 + 2; x < r.x1; x += 12) R(x, y + 1, 6, 1, LILA_FUGE);
      R(x0, y, w, 1, C.white);
    } else if (r.floor === 'parkett') {
      R(x0, y, w, 3, PARKETT);
      for (let x = x0 + 3; x < r.x1; x += 6) R(x, y + 1, 3, 1, PARKETT_D);
    } else {
      R(x0, y, w, 3, C.wood);
      for (let x = x0 + 5; x < r.x1; x += 12) R(x, y, 1, 3, C.woodDark);
      R(x0, y, w, 1, C.woodLight);
    }
  }

  // Wände mit Bogentüren (EG außen und alle Innenwände)
  function waende(A) {
    const R = A.R, P = A.P;
    for (let i = 0; i < WALLS.length; i++) {
      const x0 = WALLS[i][0], x1 = WALLS[i][1], aussen = i === 0 || i === WALLS.length - 1;
      for (let lvl = 0; lvl < 2; lvl++) {
        const top = CEIL_Y[lvl], bot = FLOOR_Y[lvl], tuer = bot - DOOR_H;
        const col = aussen ? STEIN : MARMOR;
        if (aussen && lvl === 1) {
          R(x0, top, x1 - x0, bot - top, col);
        } else {
          R(x0, top, x1 - x0, tuer - top, col);
          R(x0, tuer, x1 - x0, bot - tuer, aussen ? STEIN_D : MARMOR_D);   // Laibung im Durchgang
          R(x0 - 2, tuer - 2, x1 - x0 + 4, 2, GOLD);          // Bogen
          P(x0 - 2, tuer, GOLD); P(x1 + 1, tuer, GOLD);
          R(x0 - 1, tuer, 1, bot - tuer, GOLD_D); R(x1, tuer, 1, bot - tuer, GOLD_D);
        }
        R(x0, top, 1, bot - top, aussen ? C.ink : MARMOR_D);
        R(x1 - 1, top, 1, bot - top, aussen ? C.ink : MARMOR_D);
      }
    }
    R(CL, CEIL_Y[1] - 3, CR - CL, 3, STEIN_D);
    R(CL + 4, CEIL_Y[0] - 2, CR - CL - 8, 2, MARMOR_D);
  }

  // Marmortreppe mit Goldgeländer
  function treppe(A) {
    const R = A.R, n = 8;
    const x0 = STAIR.bottomX - 4, x1 = STAIR.topX + 2;
    const y0 = FLOOR_Y[0], y1 = FLOOR_Y[1];
    const sw = (x1 - x0) / n, st = (y0 - y1) / n;
    for (let i = 0; i < n; i++) {
      const sx = Math.round(x0 + i * sw), sy = Math.round(y0 - (i + 1) * st);
      R(sx, sy, Math.ceil(sw) + 1, y0 - sy, i % 2 ? MARMOR : '#ede4f2');
      R(sx, sy, Math.ceil(sw) + 1, 1, C.white);
      R(sx, sy + 1, Math.ceil(sw) + 1, 1, MARMOR_D);
    }
    R(x0, y0 - 1, x1 - x0, 1, ROT_D);   // roter Läufer an der Unterkante
    for (let i = 0; i <= n; i += 2) R(Math.round(x0 + i * sw) + 2, Math.round(y0 - i * st) - 14, 1, 14, GOLD_D);
    const len = x1 - x0 - 2;
    for (let k = 0; k < len; k += 3) R(x0 + 2 + k, Math.round(y0 - 14 - (k / len) * (y0 - y1)), 3, 1, GOLD);
  }

  // Fenster, Vorhänge, Wandbehänge, Baldachin, Bilder
  function bogenfenster(A, x, y, w, h) {
    const R = A.R;
    A.box(x, y + 2, w, h - 2, GLAS, GOLD_D);
    R(x + 2, y, w - 4, 2, GOLD_D); R(x + 2, y + 1, w - 4, 2, GLAS);
    R(x + 1, y + 3, w - 2, 1, GLAS_L);
    R(x + (w >> 1), y + 2, 1, h - 3, GOLD_D); R(x + 1, y + (h >> 1), w - 2, 1, GOLD_D);
  }
  function vorhang(A, x, y, h, col, colD) {
    A.R(x, y, 4, h, col); A.R(x + 3, y, 1, h, colD); A.R(x, y + h - 4, 4, 1, GOLD);
  }
  function deko(A) {
    const R = A.R, P = A.P;
    // Küche: Fenster und Tellerbord
    A.box(224, 132, 16, 14, GLAS, C.woodDark); R(231, 133, 1, 12, C.woodDark); R(225, 133, 14, 1, GLAS_L);
    R(186, 140, 28, 2, C.woodDark);
    for (let i = 0; i < 4; i++) { A.box(188 + i * 7, 134, 5, 6, i % 2 ? C.white : '#bfe8ff'); P(190 + i * 7, 136, ROSA); }
    // Ballsaal: zwei hohe Bogenfenster mit Vorhängen
    for (const fx of [342, 462]) {
      bogenfenster(A, fx, 132, 16, 34);
      vorhang(A, fx - 4, 130, 30, ROSA, ROSA_D); vorhang(A, fx + 16, 130, 30, ROSA, ROSA_D);
      R(fx - 5, 128, 26, 2, GOLD);
    }
    // Halle: Bild mit Pony und Hügel
    A.box(282, 136, 14, 11, C.white, GOLD_D);
    R(283, 141, 12, 5, HUEGEL2); R(286, 140, 5, 3, C.white); P(290, 139, C.white); P(287, 143, C.greyDark);
    // Turmzimmer: rundes Fenster mit Sternen
    A.map(240, 66, ['...kkkkk...', '..kgggggk..', '.kgggggggk.', 'kgggggggggk', 'kgglggggggk', 'kgggggglggk', 'kgggggggggk',
      '.kgggggggk.', '..kgggggk..', '...kkkkk...'], { k: GOLD_D, g: '#9fc8ee', l: C.white });
    // Galerie: Bild mit Schloss
    A.box(296, 64, 14, 12, C.white, GOLD_D);
    R(299, 69, 8, 5, STEIN); R(299, 67, 2, 2, DACH); R(305, 67, 2, 2, DACH);
    // Thronsaal: Baldachin über den Thronen, zwei Wandbehänge mit Krone
    R(376, 68, 68, 4, ROSA); R(376, 68, 68, 1, GOLD); R(376, 72, 68, 1, ROSA_D);
    for (let i = 0; i < 8; i++) R(378 + i * 8, 73, 6, 2, ROSA);
    R(376, 73, 4, 24, ROSA_D); R(440, 73, 4, 24, ROSA_D); R(376, 96, 4, 1, GOLD); R(440, 96, 4, 1, GOLD);
    for (const bx of [346, 466]) {
      R(bx, 64, 12, 30, ROT); R(bx, 64, 12, 1, GOLD); R(bx + 11, 65, 1, 29, ROT_D);
      R(bx, 93, 4, 3, ROT); R(bx + 8, 93, 4, 3, ROT);
      A.map(bx + 3, 72, ['y.y.y', 'yyyyy', 'yyyyy'], { y: GOLD });
    }
    // roter Läufer im Thronsaal
    R(372, FLOOR_Y[1], 76, 2, ROT); R(372, FLOOR_Y[1], 76, 1, mix(ROT, C.white, 0.25));
  }

  function backdrop(A, S, view) {
    garten(A);
    schloss(A);
    for (let i = 0; i < ZIMMER.length; i++) { tapete(A, ZIMMER[i], i); fussboden(A, ZIMMER[i]); }
    deko(A);
    treppe(A);
    waende(A);
  }

  // HD-Bild zeichnen, wenn es da und dekodiert ist; sonst false (dann der alte Code)
  const bild = (A, name, x, y) => !!PS.Sprites && PS.Sprites.drawable(name) && A.spr(name, x, y);
  const WIMPEL = ['ort.schloss.wimpel.blau.', 'ort.schloss.wimpel.rosa.'];
  const FALTER_BILD = ['ort.schloss.falter.rosa.', 'ort.schloss.falter.gelb.'];
  // Nachtglas (nur die Scheiben; Rahmen, Sprossen und Vorhänge bleiben aus dem Ortsbild), Anker unten links
  const NACHTGLAS = [['ort.schloss.kuechenfenster.nacht', 223, 149],
    ['ort.schloss.bogenfenster.links.nacht', 341, 167], ['ort.schloss.bogenfenster.rechts.nacht', 461, 167]];

  // Wimpel (nach dem Antippen schneller, ≤ 2 Hz) und zwei Falter. HD: Frame je Takt f bzw. Flügelschlag w, Pivot =
  // Befestigung am Mast bzw. Körpermitte; die Falter fliegen auf Halbpixeln. Nachts (wie die Kern-Fenster bei
  // Tageslicht < 0,5) Nachtglas in den Fenstern.
  function backdropDyn(A, S) {
    const t = S.time;
    if (PS.Cal.daylight(S) < 0.5) for (let i = 0; i < NACHTGLAS.length; i++) bild(A, NACHTGLAS[i][0], NACHTGLAS[i][1], NACHTGLAS[i][2]);
    const schnell = typeof S._schlossFahne === 'number' && t - S._schlossFahne < 2.5 && t >= S._schlossFahne;
    const f = Math.floor(t * (schnell ? 2 : 0.8)) % 2;
    for (let i = 0; i < FAHNEN.length; i++) {
      const fx = FAHNEN[i] + 1, fy = ZINNE_Y - 16, col = i ? ROSA : DACH;
      if (bild(A, WIMPEL[i] + f, fx, fy)) continue;
      A.R(fx, fy + f, 5, 2, col); A.R(fx + 5, fy + 1 - f, 3, 2, col); A.P(fx + 8, fy + 1, col);
    }
    for (let i = 0; i < 2; i++) {
      const fx = 70 + i * 470 + Math.sin(t * 0.5 + i * 2) * 40, fy = 160 + Math.sin(t * 0.9 + i) * 10;
      const w = Math.floor(t * 4 + i) % 2;
      if (bild(A, FALTER_BILD[i] + w, fx, fy)) continue;
      const x = Math.round(fx), y = Math.round(fy);
      A.R(x - 1, y - w, 1, 1 + w, FALTER[i]); A.R(x + 1, y - w, 1, 1 + w, FALTER[i]); A.P(x, y, C.inkSoft);
    }
  }

  // Nachtglanz: Laternen, Kronleuchter, Wandleuchten, Ofenfenster. HD: das Leuchtende (Glas, Lichtkugeln) kommt als
  // Ausschnitt aus dem an-Bild des Typs (Sprite-px im Frame → logisch halb so groß), sonst die Fläche wie bisher.
  // Der weiche Lichthof ist rund: fünf Scheiben je Leuchte (schloss:schein.<typ>.*, Pivot Mitte) mit steigendem Alpha
  // (HD-Fix glow); ohne Bild die alten Rechteck-Stufen. Das Ofenfenster bleibt Code (globalAlpha).
  function leuchtet(g, name, sx, sy, sw, sh, dx, dy) {
    const Sp = PS.Sprites;
    return !!Sp && Sp.drawable(name) && Sp.part(g, name, sx, sy, sw, sh, dx, dy, sw / 2, sh / 2);
  }
  const T_LATERNE = N('laterne'), T_LEUCHTER = N('kronleuchter'), T_WAND = N('wandleuchte'), T_OFEN = N('schlossofen');
  const STUFEN = ['aussen', 'weit', 'mitte', 'nah', 'kern'], SCHEIN_ALPHA = [0.06, 0.07, 0.09, 0.11, 0.13];
  const SCHEIN = {};
  for (const t of [T_LATERNE, T_LEUCHTER, T_WAND, T_OFEN]) SCHEIN[t] = STUFEN.map((k) => N('schein.' + t.slice(ID.length + 1) + '.' + k));
  // weicher Lichthof um (cx, cy): HD fünf runde Scheiben um (cx, cy + dy) (in der Mitte zusammen ≈ 0,4·dark), sonst
  // drei Rechteck-Stufen (außen schwächer); danach wieder deckend
  function hof(A, g, dark, t, cx, cy, rx, ry, dy) {
    const namen = SCHEIN[t];
    if (PS.Sprites && PS.Sprites.drawable(namen[0])) {
      for (let i = 0; i < namen.length; i++) { g.globalAlpha = SCHEIN_ALPHA[i] * dark; A.spr(namen[i], cx, cy + (dy || 0)); }
      g.globalAlpha = 1;
      return;
    }
    for (let k = 3; k >= 1; k--) {
      g.globalAlpha = 0.07 * dark;
      A.R(cx - Math.round(rx * k / 3), cy - Math.round(ry * k / 3), Math.round(rx * k / 3) * 2, Math.round(ry * k / 3) * 2, GLANZ);
    }
    g.globalAlpha = 1;
  }
  function glanz(A, S, view) {
    const dl = PS.Cal.daylight(S);
    if (dl >= 0.95) return;
    const L = PS.Loc.get(view.loc);
    if (!L) return;
    const g = A.g(), dark = 1 - dl, objs = S.objects;
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i];
      if (o.held || !o.state || !o.state.on || (o.loc || PS.Loc.home) !== L.id) continue;
      const t = o.type;
      if (t !== T_LATERNE && t !== T_LEUCHTER && t !== T_WAND && t !== T_OFEN) continue;
      const r = L.objRect(o), x = Math.round(r.x), y = Math.round(r.y);
      if (t === T_LATERNE) {
        hof(A, g, dark, t, x + 5, y + 5, 12, 8);
        if (!leuchtet(g, T_LATERNE + '.an', 4, 8, 12, 12, x + 2, y + 2)) A.R(x + 2, y + 2, 6, 6, LAMPE_AN);
      } else if (t === T_LEUCHTER) {
        hof(A, g, dark, t, x + 12, y + 8, 20, 10, 2);
        for (let k = 0; k < 5; k++) {   // Lichtkugeln im Bild bei 6 + 9k (Sprite-px), sonst alle 5 px
          if (!leuchtet(g, T_LEUCHTER + '.an', 3 + k * 9, 8, 6, 6, x + 1.5 + k * 4.5, y + 4)) A.R(x + 2 + k * 5, y + 4, 3, 3, LAMPE_AN);
        }
      } else if (t === T_WAND) {
        hof(A, g, dark, t, x + 5, y + 4, 10, 9);
        if (!leuchtet(g, T_WAND + '.an', 3, 5, 14, 14, x + 1.5, y + 0.5)) A.R(x + 2, y + 1, 6, 6, LAMPE_AN);
      } else {
        g.globalAlpha = 0.5 * dark; A.R(x + 5, y + 11, 10, 6, '#ffb27a');
        if (PS.Sprites && PS.Sprites.drawable(SCHEIN[t][0])) hof(A, g, dark, t, x + 10, y + 14, 12, 8);
        else { g.globalAlpha = 0.12 * dark; A.R(x - 2, y + 6, 24, 16, GLANZ); }
      }
    }
    g.globalAlpha = 1;
  }

  // Aufstellung (der Ort gehört nur diesem Pack)
  const at = (kurz, typ, level, x) => ({ id: N(kurz), type: N(typ), loc: ORT, level, x });
  const placements = [
    // Schlossgarten
    at('tor', 'tor', 0, 2), at('laterne1', 'laterne', 0, 34), at('springbrunnen', 'springbrunnen', 0, 48),
    at('kutsche', 'kutsche', 0, 92), at('hecke1', 'hecke', 0, 152),
    // Küche
    at('schlossofen', 'schlossofen', 0, 186), at('riesentorte', 'riesentorte', 0, 216),
    at('wandleuchte_kueche', 'wandleuchte', 0, 248),
    // Ballsaal
    at('spieluhr', 'spieluhr', 0, 332), at('tanzflaeche', 'tanzflaeche', 0, 362),
    at('kronleuchter_ball', 'kronleuchter', 0, 398), at('schlosskatze', 'schlosskatze', 0, 470),
    // Turmzimmer
    at('himmelbett', 'himmelbett', 1, 186), at('teleskop', 'teleskop', 1, 238), at('wandleuchte_turm', 'wandleuchte', 1, 228),
    // Halle und Galerie (Wandleuchten links neben Bild bzw. über der Truhe)
    at('wandleuchte_halle', 'wandleuchte', 0, 270), at('kleidertruhe', 'kleidertruhe', 1, 272),
    at('wandleuchte_galerie', 'wandleuchte', 1, 277),
    // Thronsaal
    at('kronkissen', 'kronkissen', 1, 336), at('thron1', 'thron', 1, 384), at('thron2', 'thron', 1, 418),
    at('kronleuchter_thron', 'kronleuchter', 1, 398),
    // Terrasse
    at('hecke2', 'hecke', 0, 512), at('laterne2', 'laterne', 0, 540), at('hecke3', 'hecke', 0, 566),
  ];   // im Zuhause nichts (Belegungsplan Teil 2)

  // Varianten und Heimplätze setzen (newGame / added)
  const VARIANTE = { [N('thron2')]: 1, [N('hecke1')]: 1, [N('hecke2')]: 0, [N('hecke3')]: 2 };
  function schlossStart(S) {
    for (const o of S.objects) {
      if (!o.id || o.id.indexOf(ID + ':') !== 0 || !o.state) continue;
      if (VARIANTE[o.id] != null) o.state.variant = VARIANTE[o.id];
      if (typeof o.state.hx === 'number' && o.state.hx < 0) o.state.hx = o.x;
    }
  }

  PS.Packs.addTo(ID, {
    // als Literal, damit build.py --budget den Ort erkennt
    locations: [{
      id: ORT, order: 66, group: null,
      icon: PS.Packs.def(ID).icons[N('schloss')],
      width: BREITE, fitW: 352, focusX: (CL + CR) / 2,   // das ganze Schloss im Bild
      levels: [{ floorY: FLOOR_Y[0], ceilY: CEIL_Y[0], walk: WALK[0] }, { floorY: FLOOR_Y[1], ceilY: CEIL_Y[1], walk: WALK[1] }],
      stairs: [{ id: 'treppe', a: { level: 0, x: STAIR.bottomX }, b: { level: 1, x: STAIR.topX }, len: 84, cost: 90 }],
      rooms: ZIMMER,
      entry: { level: 0, x: 14 },
      hotspots: [{ id: N('fahne'), level: 1, x0: FAHNEN[0] - 6, x1: FAHNEN[0] + 12, y0: ZINNE_Y - 20, y1: ZINNE_Y + 4, tags: ['schloss', 'fahne'] }],
      outdoor: true, sky: true,
      isOutdoor(x, y) { return x < CL || x > CR || y < ZINNE_Y; },
      landing, tapTarget, dropRange, placeX, roofLine,
      ground() { return BODEN; },
      backdrop, backdropDyn, backdropSprite: 'ort.schloss',
      night: null,
      ambient: N('garten'),
    }],
    placements,
    render: [{ id: N('glanz'), z: 75, loc: ORT, draw: glanz }],
    newGame: schlossStart, added: schlossStart,
    on: {
      // Wimpel antippen: Fanfare, Wimpel flattern, Funkeln
      hotspotTapped(e) {
        if (!e.hotspot || e.hotspot.id !== N('fahne')) return;
        e.S._schlossFahne = e.S.time;
        PS.Sim.sfx(N('royal_fanfare'), { at: ORT });
        if (PS.Sim.isVisible(e.S, ORT)) PS.Sim.puff(e.S, ORT, 'sparkle', FAHNEN[0] + 4, ZINNE_Y - 14, 5, { spread: 6 });
      },
    },
  });

  // für Tests
  Object.assign(PS.Packs.def(ID).api, { _ort: { backdrop, backdropDyn, glanz, landing, tapTarget, placeX, dropRange, ZIMMER, schlossStart } });
})(globalThis.PS = globalThis.PS || {});
