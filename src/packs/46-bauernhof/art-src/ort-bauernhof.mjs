// HD-Hintergrund des Orts 'bauernhof' (plan/04 §7). Start: node src/packs/46-bauernhof/art-src/ort-bauernhof.mjs [--vorschau]
// Schreibt art/ort-bauernhof.png + .json. Die Objekte des Packs (Tiere, Stall, Laden …) zeichnet ein anderes Blatt.
//
// Geometrie aus 30-ort.js (logische px, 1 logisch = 2 HD-px). Das Ortsbild ist 2·600 × 2·264 = 1200 × 528 HD-px.
// Seine Zeile 0 liegt bei logisch y = −48 (TOP = MAX_H − H), also HD-y = 2·(y + 48). Himmel bleibt durchsichtig (L.sky).
//   Boden y 190 (HD 476), Heuboden y 140 (HD 376), Heuboden-Decke y 102, Scheune x 292–412 (HD 584–824),
//   Leiter x 298–305, Tor x 305–399 ab y 147, Torflügel x 400–409 ab y 150, Rundfenster-Glas x 349–355, y 78–84.
//
// Frame-Name → Herkunft
//   ort.bauernhof                  L.backdrop (statisch): Hügel huegel() fern/nah, Felder (6 Streifen y 160–178),
//                                  Bauernhaus in der Ferne (x 466–508), Wiese vorn (grasHell y 176–190, gras ab 190,
//                                  grasDunkel-Kante), Hofplatz und Weg (WEG/WEG_D), Gras und Blumen (x = 8 + 23n),
//                                  Zäune zaun(): Hühnerauslauf Draht 92–152, Ponykoppel Holz 172–248, Schafweide Holz
//                                  428–480, scheune(): Giebeldach (roofDark, Themenfarbe dach), Wetterhahn, Bretterwand,
//                                  Rundfenster, Heuboden mit drei Ballen und Bodenbalken, offenes Tor, rechter
//                                  Torflügel mit Andreaskreuz, Leiter; Büsche x 150 und 586. Zusätze im Stil: ferne
//                                  Bäumchen, Ackerfurchen, Hecke, Kiesel, Halme, Eckstreben, Balkenköpfe, Hufeisen,
//                                  Streu (alles ohne Logikbezug; Wege, Böden, Tor und Leiter liegen genau wie im Code).
//   ort.bauernhof.muehle.0/.1      L.backdropDyn: Windmühle in der Ferne, Flügel als X (.0) bzw. + (.1),
//                                  Tag 'ort.bauernhof.muehle', je 1250 ms (Math.floor(S.time·0,8) % 2).
//                                  Anker-Slice: Pivot = logisch (560, 104), das (x, y) aus backdropDyn.
//   ort.bauernhof.fenster.licht    Nachtschein des Rundfensters (render-Hook glanz, 6×6 bei x 349, y 78):
//                                  rundes, warm leuchtendes Glas 12×12, Anker unten links = logisch (349, 84).
// Nacht: Abdunkeln macht der Kern (drawNight); ein eigenes ort.bauernhof.nacht ist nicht nötig.
// Themenflächen: Wiese, Hügel und Büsche nutzen nur die Rampen grass/leaf/green, das Scheunendach nur roof
// (KEY-Rampen gibt es in tools/pixel noch nicht; das Umfärben je Jahreszeit kann diese Töne abbilden).
import { Sprite, RAMPS } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const BREITE = 600, MAX_H = 264, TOP = 48;
const BODEN = 190, BX0 = 292, BX1 = 412, LOFT = 140, LOFT_DECKE = 102, LEITER_X = 298;
const X = (x) => Math.round(2 * x);
const Y = (y) => Math.round(2 * (y + TOP));
const GY = Y(BODEN);                 // 476: erste Bodenzeile (Füße stehen darüber)

const { grass: GRASS, leaf: LEAF, green: GREEN, sand: SAND, red: RED, roof: ROOF, cream: CREAM, wood: WOOD,
  walnut: WALNUT, soil: SOIL, birch: BIRCH, steel: STEEL, yellow: YELLOW, gold: GOLD, glass: GLASS, pink: PINK,
  stone: STONE, lamp: LAMP, lavender: LAV } = RAMPS;

// Kulissenfarben (hell, ohne Umriss)
const FERN2 = GREEN[4];              // ferne Hügel (heller(heller(grasHell)))
const FERN = LEAF[4];                // nähere Hügel (heller(grasHell))
const FELD_A = SAND[2];              // Kornfeld (#e9d79a)
const FELD_B = GRASS[4];             // grünes Feld (#cfe3a8)
const WIESE = GRASS[3];              // grasHell
const GRAS = GRASS[2];               // gras
const GRAS_D = GRASS[1];             // grasDunkel

// Kleiner, fester Zufall für Streu, Halme, Furchen (gleiche Ausgabe bei jedem Lauf)
function rnd(i, j = 0) {
  let h = (i * 374761393 + j * 668265263) ^ 0x5bd1e995;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------------------------------------------------------------------------
// Kulisse

/** Runder Hügel wie huegel(): flache Kuppe (0,45·hw), unten 1,1·hw breit, reicht bis zum Boden. */
function huegel(s, cx, hw, top, col) {
  const y0 = Y(top);
  for (let y = y0; y < GY; y++) {
    const t = Math.min(1, (y - y0) / 32);
    const half = hw * (0.45 + 0.65 * (1 - (1 - t) ** 2));
    const a = X(cx - half), b = X(cx + half);
    s.rect(a, y, b - a, 1, col);
  }
}

/** Kante oben links einer Fläche der Farbe col aufhellen (sonnige Kuppe), nur wo darüber etwas anderes ist. */
function kuppe(s, col, light, x0, x1) {
  const out = [];
  for (let y = 1; y < s.h; y++) for (let x = x0; x < x1; x++) {
    if (s.get(x, y) === col && s.get(x, y - 1) !== col) out.push([x, y]);
  }
  for (const [x, y] of out) s.set(x, y, light);
}

/** Kleines fernes Bäumchen (ohne Umriss): Stamm und runde Krone, Licht oben links. */
function baeumchen(s, x, base, r) {
  const cx = X(x), by = Y(base);
  s.rect(cx - 1, by - 7, 2, 7, BIRCH[1]);
  s.ellipse(cx, by - 7 - r, r, r + 1, GRASS[3]);
  s.ellipse(cx - 1.5, by - 8.5 - r, r - 2.5, r - 2, GRASS[4]);
  s.set(cx + r - 1, by - 6 - r, GRASS[2]).set(cx + r - 2, by - 5 - r, GRASS[2]);
}

function felder(s) {
  for (let i = 0; i < 6; i++) {
    const col = i % 2 ? FELD_A : FELD_B;
    const y0 = Y(160 + i * 3);
    s.rect(0, y0, s.w, 6, col);
    // Furchen: kurze Striche, je Streifen versetzt
    const mark = i % 2 ? SAND[1] : GRASS[3];
    for (let x = (i * 5) % 9; x < s.w; x += 9) s.rect(x, y0 + 2 + (i % 2), 2, 1, mark);
  }
  // Hecke zwischen Hügeln und Feldern
  for (let x = 0; x < s.w; x += 5) {
    const h = 1 + Math.floor(rnd(x, 3) * 2);
    s.rect(x, Y(160) - h, 4, h + 1, GRASS[3]);
    s.set(x + 1, Y(160) - h, GRASS[4]);
  }
}

function bauernhaus(s) {
  // Wand
  s.rect(X(470), Y(136), X(504) - X(470), Y(156) - Y(136), CREAM[2]);
  s.rect(X(504) - 2, Y(136), 2, Y(156) - Y(136), CREAM[1]);
  // Fenster und Tür
  for (const wx of [476, 492]) {
    s.rect(X(wx), Y(142), 12, 12, GLASS[2]);
    s.rect(X(wx) + 5, Y(142), 2, 12, CREAM[3]).rect(X(wx), Y(142) + 5, 12, 2, CREAM[3]);
    s.set(X(wx) + 1, Y(142) + 1, GLASS[4]);
  }
  s.rect(X(485), Y(146), 10, Y(156) - Y(146), BIRCH[2]);
  s.rect(X(485) + 7, Y(146) + 10, 1, 2, BIRCH[1]);
  // Schornstein, Dach (Trapez wie die zwei Dachstufen)
  s.rect(X(498), Y(116), 8, 16, ROOF[3]);
  s.rect(X(498) - 1, Y(116), 10, 2, ROOF[4]);
  s.poly([[X(466), Y(136)], [X(472), Y(122)], [X(502), Y(122)], [X(508), Y(136)]], ROOF[4]);
  s.rect(X(466), Y(136) - 2, X(508) - X(466), 2, ROOF[3]);
  for (let k = 1; k < 4; k++) {
    const yy = Y(122) + k * 7;
    for (let x = X(466); x < X(508); x++) if (s.get(x, yy) === ROOF[4]) s.set(x, yy, RAMPS.coral[3]);
  }
  s.rect(X(472) + 1, Y(122), X(502) - X(472) - 2, 1, CREAM[3]);
}

function wiese(s) {
  // Wiese vorn (grasHell) mit Halmen, die in die Felder ragen
  s.rect(0, Y(176), s.w, GY - Y(176), WIESE);
  for (let x = 1; x < s.w; x += 4 + Math.floor(rnd(x, 1) * 4)) {
    const h = 1 + Math.floor(rnd(x, 2) * 3);
    s.rect(x, Y(176) - h, 1, h, WIESE);
    if (rnd(x, 5) < 0.3) s.set(x + 1, Y(176) + 2, GRASS[4]);
  }
  // ferne Blümchen in der Wiese
  for (let x = 7; x < s.w; x += 17 + Math.floor(rnd(x, 6) * 20)) {
    const y = Y(178) + Math.floor(rnd(x, 7) * 20);
    s.set(x, y, rnd(x, 8) < 0.5 ? CREAM[3] : YELLOW[3]);
  }
  // Boden (gras) mit dunkler Kante
  s.rect(0, GY, s.w, s.h - GY, GRAS);
  s.rect(0, GY, s.w, 3, GRAS_D);
  s.dither(0, GY + 3, s.w, 1, GRAS_D, { only: GRAS });
  // verstreute Halme (dunkel) und Lichtflecken (hell)
  for (let n = 0; n < 70; n++) {
    const x = Math.floor(rnd(n, 50) * s.w), y = GY + 14 + Math.floor(rnd(n, 51) * (s.h - GY - 16));
    if (n % 3) s.set(x, y, GRASS[1]).set(x + 1, y - 1, GRASS[1]).set(x + 2, y, GRASS[1]);
    else s.rect(x, y, 2, 1, GRASS[3]).set(x + 1, y - 1, GRASS[3]);
  }
}

function wege(s) {
  // Weg vom Eingang (links) und Hofplatz vor der Scheune
  const pfad = (x0, x1, y0, y1, top, body) => {
    s.rect(x0 + 1, y0, x1 - x0 - 2, y1 - y0, body);
    s.rect(x0, y0, x1 - x0, 1, top);
    s.set(x0, y1 - 1, null).set(x1 - 1, y1 - 1, null);
  };
  pfad(0, X(70), GY, GY + 6, BIRCH[2], BIRCH[1]);
  s.set(X(70) - 1, GY + 5, GRAS).set(X(70) - 2, GY + 5, GRAS);
  pfad(X(BX0 - 20), X(BX1 + 20), GY, GY + 8, BIRCH[2], BIRCH[1]);
  pfad(X(BX0 - 10), X(BX1 + 10), GY + 8, GY + 12, WALNUT[2], WALNUT[2]);
  s.rect(X(BX0 - 10) + 2, GY + 11, X(BX1 + 10) - X(BX0 - 10) - 4, 1, WALNUT[1]);
  // Kiesel
  for (let x = X(BX0 - 18); x < X(BX1 + 18); x += 7 + Math.floor(rnd(x, 9) * 9)) {
    const y = GY + 2 + Math.floor(rnd(x, 10) * 5);
    s.rect(x, y, 2, 1, STONE[3]).set(x + 1, y + 1, STONE[1]);
  }
  for (let x = 6; x < X(68); x += 11 + Math.floor(rnd(x, 11) * 8)) s.rect(x, GY + 2 + Math.floor(rnd(x, 12) * 3), 2, 1, STONE[3]);
}

/** Grasbüschel (3 Halme) und Blümchen wie im Original (x = 8 + 23n). */
function blumen(s) {
  const busy = (x, y) => s.get(x, y) !== GRAS && s.get(x, y) !== GRAS_D;
  for (let x = 8; x < BREITE; x += 23) {
    const tx = X(x), ty = Y(BODEN + 5 + (x % 3)) + 1;
    if (!busy(tx, ty) && !busy(tx + 2, ty)) {
      s.set(tx, ty, GRASS[1]).set(tx - 1, ty - 1, GRASS[1]).set(tx + 1, ty - 2, GRASS[1]).set(tx + 1, ty - 1, GRASS[1]);
      s.set(tx + 2, ty - 1, GRASS[1]).set(tx + 3, ty - 2, GRASS[3]).set(tx - 1, ty - 2, GRASS[3]);
    }
    const fx = X(x + 11), fy = Y(BODEN + 9 - (x % 4));
    if (busy(fx, fy) || busy(fx + 2, fy + 2)) continue;
    const petal = [PINK, PINK, CREAM, PINK, LAV][(x / 23) % 5 | 0];
    s.rect(fx, fy - 1, 2, 1, petal[2]).rect(fx, fy + 2, 2, 1, petal[1]);
    s.rect(fx - 1, fy, 1, 2, petal[3]).rect(fx + 2, fy, 1, 2, petal[2]);
    s.rect(fx, fy, 2, 2, YELLOW[2]).set(fx, fy, YELLOW[4]);
    s.set(fx + 1, fy + 3, GRASS[1]).set(fx + 1, fy + 4, GRASS[1]);
  }
}

// ---------------------------------------------------------------------------
// Zäune

/** Holzzaun wie zaun(…, true): Pfosten alle 12 px (2 breit), Latten bei y+2 und y+8. */
function holzzaun(s, x0, x1, y) {
  s.part((p) => {
    for (let x = x0; x <= x1; x += 12) {
      const px = X(x);
      p.rect(px, Y(y) - 1, 4, GY + 2 - Y(y) + 1, WOOD[1]);
      p.rect(px, Y(y) - 1, 1, GY + 2 - Y(y) + 1, WOOD[2]);
      p.rect(px + 1, Y(y) - 2, 2, 1, WOOD[1]);
      p.set(px + 1, Y(y) - 1, WOOD[3]);
    }
  }, WOOD);
  for (const ry of [y + 2, y + 8]) {
    s.part((p) => {
      const a = X(x0) - 1, b = X(x1 + 2) + 1;
      p.rect(a, Y(ry), b - a, 4, WOOD[2]);
      p.rect(a, Y(ry), b - a, 1, WOOD[3]);
      p.rect(a, Y(ry) + 3, b - a, 1, WOOD[1]);
      for (let x = a + 9; x < b - 4; x += 23) p.set(x, Y(ry) + 1, WOOD[4]).set(x + 1, Y(ry) + 1, WOOD[4]);
    }, WOOD);
  }
}

/** Drahtzaun des Hühnerauslaufs wie zaun(…, false): graue Pfosten, Oberholm, Maschendraht. */
function drahtzaun(s, x0, x1, y) {
  const a = X(x0), b = X(x1 + 2);
  s.pattern(a, Y(y) + 2, b - a, GY - Y(y) - 2, STEEL[3], { kind: 'diamonds', step: 6 });
  s.part((p) => {
    for (let x = x0; x <= x1; x += 12) {
      p.rect(X(x), Y(y), 3, GY + 2 - Y(y), STEEL[2]);
      p.rect(X(x), Y(y), 1, GY + 2 - Y(y), STEEL[3]);
    }
    p.rect(a, Y(y), b - a, 2, STEEL[2]);
    p.rect(a, Y(y), b - a, 1, STEEL[3]);
  }, STEEL);
}

// ---------------------------------------------------------------------------
// Scheune

function heuballen(s, x, y, w, h) {
  // logisches Rechteck wie box(x, y, w, h, HEU)
  const a = X(x), t = Y(y), W = 2 * w, H = 2 * h;
  s.part((p) => {
    p.rrect(a + 1, t + 1, W - 2, H - 2, YELLOW[2], 2);
    p.shadeShape(YELLOW[2], YELLOW, { depth: 2, highlight: 1 });
    // Halme
    for (let j = t + 4; j < t + H - 4; j += 3) {
      for (let i = a + 3 + ((j * 7) % 5); i < a + W - 5; i += 6 + Math.floor(rnd(i, j) * 4)) {
        p.rect(i, j, 3, 1, rnd(j, i) < 0.5 ? YELLOW[1] : YELLOW[3]);
      }
    }
    // Schnur (HEU_D-Linie 5 px unter der Oberkante)
    p.rect(a + 2, t + 10, W - 4, 1, YELLOW[1]);
    p.rect(a + 2, t + 11, W - 4, 1, YELLOW[3]);
  }, YELLOW);
}

function hahn(s, cx, by) {
  // Wetterhahn aus Gold, schaut nach links; (cx, by) = Unterkante, sitzt auf der Kugel der Stange
  const rows = [
    '..rr.......ll.',
    '.rrrr.....lgg.',
    '.lggg....lg.g.',
    'blegg...lgg...',
    'bgggg..lggg...',
    '.ggggllgggg...',
    '..gggggggdd...',
    '...ggggddd....',
    '....dddd......',
  ];
  s.part((p) => p.ascii(rows, { r: RED[2], l: GOLD[3], g: GOLD[2], d: GOLD[1], e: 'eye', b: RAMPS.orange[2] }, cx - 6, by - 10), GOLD);
}

function scheune(s) {
  const L = X(BX0), Rr = X(BX1);                 // 584, 824
  const wTop = Y(101), floorY = GY;              // Wand von HD 298 bis 475

  // --- Wand mit senkrechten Brettern
  s.part((p) => {
    p.rect(L + 1, wTop, Rr - L - 2, floorY - wTop, RED[2]);
    for (let x = X(BX0 + 8); x < Rr - 4; x += 16) {
      p.rect(x, wTop, 1, floorY - wTop, RED[1]);
      p.rect(x + 1, wTop, 1, floorY - wTop, RED[3]);
    }
    p.rect(L + 1, wTop, 3, floorY - wTop, RED[3]);              // Lichtkante links (SCHEUNE_L)
    p.rect(L + 1, wTop, 1, floorY - wTop, RED[4]);
    p.rect(Rr - 4, wTop, 3, floorY - wTop, RED[1]);             // Schatten rechts
    p.rect(L + 1, wTop, Rr - L - 2, 5, RED[1]);                 // Schatten unter der Traufe
    p.dither(L + 1, wTop + 5, Rr - L - 2, 2, RED[1]);
    p.rect(L + 1, floorY - 3, Rr - L - 2, 3, RED[1]);           // Spritzkante am Boden
    for (let x = L + 6; x < Rr - 4; x += 13) if (rnd(x, 20) < 0.6) p.rect(x, floorY - 9 - Math.floor(rnd(x, 21) * 60), 2, 1, RED[1]);
  }, RED);

  // --- Heuboden: weiße Einfassung, dunkler Raum, Bretter, Eckstreben
  const lx0 = X(BX0 + 7), lx1 = X(BX1 - 7), ly0 = Y(LOFT_DECKE - 1), ly1 = Y(LOFT);
  s.rect(lx0, ly0, lx1 - lx0, ly1 - ly0, CREAM[3]);
  s.rect(lx1 - 1, ly0, 1, ly1 - ly0, CREAM[1]);
  const ix0 = X(BX0 + 8), ix1 = X(BX1 - 8), iy0 = Y(LOFT_DECKE);
  innenraum(s, ix0, ix1, iy0, ly1, 6);
  for (const [x0, dir] of [[ix0, 1], [ix1 - 1, -1]]) {
    s.part((p) => p.thickLine(x0 + dir * 2, iy0 + 22, x0 + dir * 22, iy0 + 4, 1.6, WALNUT[2]), WALNUT);
  }
  heuballen(s, BX0 + 14, LOFT - 14, 20, 14);
  heuballen(s, BX0 + 86, LOFT - 14, 20, 14);
  heuballen(s, BX0 + 92, LOFT - 26, 14, 12);
  // Streu am Heuboden
  for (let x = ix0 + 6; x < ix1 - 6; x += 5 + Math.floor(rnd(x, 30) * 6)) {
    if (s.get(x, ly1 - 1) !== SOIL[2] && s.get(x, ly1 - 1) !== SOIL[1]) continue;
    s.rect(x, ly1 - 1, 3, 1, YELLOW[1]).set(x + 1, ly1 - 2, YELLOW[2]);
  }

  // --- Bodenbalken des Heubodens (woodDark mit woodLight-Kante)
  s.part((p) => {
    const a = X(BX0 + 6), b = X(BX1 - 6);
    p.rect(a, ly1, b - a, 6, WOOD[2]);
    p.rect(a, ly1, b - a, 1, WOOD[3]);
    p.rect(a, ly1 + 5, b - a, 1, WOOD[1]);
    for (let x = a + 30; x < b - 8; x += 44) p.rect(x, ly1 + 1, 1, 4, WOOD[1]);
    p.set(a + 3, ly1 + 2, WOOD[4]).set(a + 4, ly1 + 2, WOOD[4]);
  }, WOOD);
  // Balkenköpfe unter dem Boden
  for (let x = X(BX0 + 16); x < X(BX1 - 16); x += 40) {
    s.part((p) => p.rect(x, ly1 + 8, 4, 4, WALNUT[2]).set(x, ly1 + 8, WALNUT[3]), WALNUT);
  }

  // --- Großes Tor (offen) mit weißem Rahmen
  const tx0 = X(BX0 + 13), tx1 = X(BX1 - 13), ty0 = Y(147);
  s.rect(tx0, ty0, tx1 - tx0, floorY - ty0, CREAM[3]);
  s.rect(tx0, ty0, 1, floorY - ty0, CREAM[4]);
  s.rect(tx1 - 1, ty0, 1, floorY - ty0, CREAM[1]);
  const gx0 = X(BX0 + 15), gx1 = X(BX1 - 15), gy0 = Y(149);
  s.rect(gx0 - 1, gy0 - 1, gx1 - gx0 + 2, 1, CREAM[1]);
  innenraum(s, gx0, gx1, gy0, floorY, 8);
  // Hufeisen an der Rückwand (Öffnung nach oben)
  s.part((p) => {
    const hx = X(352) - 4, hy = gy0 + 14;
    p.rect(hx, hy, 2, 6, STEEL[2]).rect(hx + 6, hy, 2, 6, STEEL[1]).rect(hx + 2, hy + 6, 4, 2, STEEL[1]);
    p.set(hx + 1, hy + 6, STEEL[2]).set(hx + 6, hy + 6, STEEL[1]).set(hx, hy, STEEL[3]);
  }, STEEL);
  // Streu auf dem Stallboden
  for (let x = gx0 + 3; x < gx1 - 4; x += 4 + Math.floor(rnd(x, 40) * 5)) {
    const h = Math.floor(rnd(x, 41) * 3);
    s.rect(x, floorY - 1, 3, 1, YELLOW[1]);
    if (h) s.set(x + 1, floorY - 2, YELLOW[2]);
    if (h === 2) s.set(x + 2, floorY - 3, YELLOW[3]);
  }

  // --- Rechter Torflügel (weißer Rahmen, rotes Feld, Andreaskreuz)
  const fx = X(BX1 - 12), fy = Y(150);
  s.part((p) => {
    p.rect(fx, fy, 18, floorY - fy, CREAM[3]);
    p.rect(fx + 2, fy + 2, 14, floorY - fy - 2, RED[2]);
    p.rect(fx + 2, fy + 2, 1, floorY - fy - 2, RED[3]);
    p.rect(fx + 15, fy + 2, 1, floorY - fy - 2, RED[1]);
    p.rect(fx + 8, fy + 2, 1, floorY - fy - 2, RED[1]);
    p.thickLine(fx + 3, fy + 3, fx + 14, floorY - 2, 0.7, CREAM[3]);
    p.thickLine(fx + 14, fy + 3, fx + 3, floorY - 2, 0.7, CREAM[3]);
    p.rect(fx + 17, fy, 1, floorY - fy, CREAM[1]);
    p.rect(fx - 1, fy + 8, 4, 2, STEEL[1]).rect(fx - 1, floorY - 12, 4, 2, STEEL[1]);
  }, RED);

  // --- Leiter zum Heuboden (zwei Holme, Sprossen alle 6 px)
  s.part((p) => {
    const a = X(LEITER_X), b = X(LEITER_X + 7), t = Y(LOFT - 2);
    p.rect(a, t, 2, floorY - t, WOOD[2]).rect(a + 1, t, 1, floorY - t, WOOD[1]);
    p.rect(b, t, 2, floorY - t, WOOD[2]).rect(b + 1, t, 1, floorY - t, WOOD[1]);
    p.set(a, t, WOOD[3]).set(b, t, WOOD[3]);
    for (let y = LOFT + 2; y < BODEN; y += 6) {
      p.rect(a + 2, Y(y), b - a - 2, 1, WOOD[3]).rect(a + 2, Y(y) + 1, b - a - 2, 1, WOOD[2]);
    }
  }, WOOD);

  // --- Dach: Giebel mit flachem First, Schindeln, Traufbrett
  const eL = X(BX0 - 7), eR = X(BX0 + 127), apY = Y(59), apL = X(345), apR = X(359), eaveY = Y(101);
  s.part((p) => {
    p.poly([[eL, eaveY], [apL, apY], [apR, apY], [eR, eaveY]], ROOF[1]);
    // Schindelreihen von der Traufe nach oben
    for (let r = 0, y = eaveY - 7; y > apY + 2; y -= 7, r++) {
      for (let x = eL; x < eR; x++) {
        if (p.get(x, y) !== ROOF[1]) continue;
        p.set(x, y, ROOF[0]);
        if (p.get(x, y - 1) === ROOF[1]) p.set(x, y - 1, ROOF[2]);
      }
      for (let x = eL + (r % 2 ? 5 : 11); x < eR; x += 12) {
        for (let k = 1; k <= 3; k++) if (p.get(x, y + k) === ROOF[1]) p.set(x, y + k, ROOF[0]);
      }
    }
    // Ortgang: links im Licht, rechts im Schatten
    for (let y = apY; y < eaveY; y++) {
      let a = -1, b = -1;
      for (let x = eL; x <= eR; x++) if (p.get(x, y) !== null) { if (a < 0) a = x; b = x; }
      if (a < 0) continue;
      p.set(a, y, ROOF[3]).set(a + 1, y, ROOF[3]).set(a + 2, y, ROOF[2]);
      p.set(b, y, ROOF[0]).set(b - 1, y, ROOF[0]);
    }
    p.rect(apL, apY, apR - apL, 2, ROOF[3]);                    // First
    // Traufbrett (die dunkle Traufkante)
    p.rect(eL, eaveY - 4, eR - eL, 4, ROOF[0]);
    p.rect(eL + 1, eaveY - 3, eR - eL - 2, 2, ROOF[1]);
    p.rect(eL + 1, eaveY - 3, eR - eL - 2, 1, ROOF[2]);
  }, ROOF);

  // --- Rundfenster im Giebel (Glas 6×6 logisch bei 349, 78)
  const cx = X(352), cy = Y(81);
  s.part((p) => {
    p.circle(cx - 0.5, cy - 0.5, 9.5, CREAM[3]);
    p.shadeEllipse(cx - 0.5, cy - 0.5, 9.5, 9.5, CREAM, { min: 1 });
  }, ROOF);
  s.circle(cx - 0.5, cy - 0.5, 6, GLASS[2]);
  s.circle(cx - 0.5, cy - 0.5, 6, GLASS[2]);
  for (let y = cy - 7; y < cy + 7; y++) for (let x = cx - 7; x < cx + 7; x++) {
    if (s.get(x, y) !== GLASS[2]) continue;
    const dx = x - cx + 0.5, dy = y - cy + 0.5;
    if (dx + dy < -5) s.set(x, y, GLASS[3]);
    else if (dx + dy > 6) s.set(x, y, GLASS[1]);
  }
  s.rect(cx - 1, cy - 7, 2, 14, CREAM[3]).rect(cx - 7, cy - 1, 14, 2, CREAM[3]);
  s.rect(cx, cy - 6, 1, 12, CREAM[2]).rect(cx - 6, cy, 12, 1, CREAM[2]);
  s.set(cx - 4, cy - 4, 'eyeHi');

  // --- Wetterhahn auf dem First (Stange x 351, y 48–60)
  const vx = X(351) + 1;
  s.rect(vx - 1, Y(48), 2, apY - Y(48), STEEL[1]).set(vx - 1, Y(48), STEEL[2]);
  s.part((p) => {
    p.rect(vx - 10, Y(51), 20, 2, STEEL[2]);
    p.poly([[vx - 14, Y(51) + 1], [vx - 9, Y(51) - 3], [vx - 9, Y(51) + 5]], STEEL[2]);
    p.rect(vx + 8, Y(51) - 2, 2, 6, STEEL[2]).rect(vx + 10, Y(51) - 3, 2, 8, STEEL[3]);
  }, STEEL);
  s.part((p) => p.circle(vx - 0.5, Y(48) + 1.5, 2, GOLD[2]).set(vx - 1, Y(48), GOLD[4]), GOLD);
  hahn(s, vx, Y(48));
}

/** Dunkler Innenraum (INNEN) mit Schattenband oben (INNEN_D) und Brettfugen. */
function innenraum(s, x0, x1, y0, y1, band) {
  s.rect(x0, y0, x1 - x0, y1 - y0, SOIL[2]);
  for (let x = x0 + 12; x < x1 - 4; x += 20) {
    s.rect(x, y0, 1, y1 - y0, SOIL[1]);
    s.rect(x + 1, y0, 1, y1 - y0, SOIL[3]);
  }
  s.rect(x0, y0, x1 - x0, band, WALNUT[1]);
  s.dither(x0, y0 + band, x1 - x0, 2, WALNUT[1], { phase: 1 });
  s.rect(x0, y0, 2, y1 - y0, WALNUT[1]);
}

// ---------------------------------------------------------------------------
// Büsche (grasDunkel, Natur ohne Umriss)

function busch(s, lobes) {
  const tmp = new Sprite(s.w, s.h);
  for (const [cx, cy, rx, ry] of lobes) tmp.ellipse(cx, cy, rx, ry, LEAF[2]);
  // unten gerade auf dem Boden
  for (let x = 0; x < s.w; x++) for (let y = GY; y < GY + 4; y++) tmp.set(x, y, null);
  tmp.shadeShape(LEAF[2], LEAF, { depth: 2, highlight: 2 });
  for (const [cx, cy, rx] of lobes) {
    tmp.set(cx - rx / 2, cy - 1, LEAF[3]).set(cx - rx / 2 + 1, cy - 2, LEAF[3]);
    tmp.set(cx + 1, cy + 2, LEAF[1]);
  }
  s.blit(tmp);
}

// ---------------------------------------------------------------------------
// Ortsbild

function ortsbild() {
  const s = new Sprite(2 * BREITE, 2 * MAX_H);        // 1200 × 528
  // Hügel in der Ferne, dann die näheren
  huegel(s, 60, 70, 128, FERN2); huegel(s, 250, 90, 120, FERN2); huegel(s, 520, 80, 112, FERN2);
  huegel(s, 150, 80, 140, FERN); huegel(s, 430, 100, 136, FERN);
  kuppe(s, FERN2, CREAM[3], 0, s.w);
  kuppe(s, FERN, GRASS[4], 0, s.w);
  for (const [x, b, r] of [[22, 150, 6], [118, 146, 5], [214, 136, 6], [536, 132, 5], [452, 158, 7], [514, 158, 5]]) baeumchen(s, x, b, r);
  felder(s);
  bauernhaus(s);
  wiese(s);
  wege(s);
  blumen(s);
  drahtzaun(s, 92, 152, 178);
  holzzaun(s, 172, 248, 174);
  holzzaun(s, 428, 480, 176);
  scheune(s);
  busch(s, [[X(152), GY - 7, 6, 6], [X(157), GY - 13, 7, 7], [X(162), GY - 7, 6, 6]]);
  busch(s, [[X(588), GY - 8, 6, 7], [X(593), GY - 13, 7, 7], [X(597), GY - 7, 5, 6]]);
  return s;
}

// ---------------------------------------------------------------------------
// Windmühle (backdropDyn): Frame deckt logisch x 544–576, y 88–132 ab; Nabe bei (560, 103)

const M_X0 = 544, M_Y0 = 88;
function muehle(plus) {
  const s = new Sprite(64, 88);
  const mx = (x) => 2 * (x - M_X0), my = (y) => 2 * (y - M_Y0);
  // Turm (leicht verjüngt), Sockel, Kappe
  s.poly([[mx(557), my(104)], [mx(563), my(104)], [mx(564), my(126)], [mx(556), my(126)]], CREAM[2]);
  for (let y = my(104); y < my(126); y++) {
    let b = -1;
    for (let x = 0; x < s.w; x++) if (s.get(x, y) === CREAM[2]) b = x;
    if (b > 0) s.set(b, y, CREAM[1]).set(b - 1, y, CREAM[1]);
  }
  s.rect(mx(556) - 1, my(126), 18, 8, STONE[3]).rect(mx(556) - 1, my(126), 18, 1, CREAM[2]);
  s.rect(mx(559), my(120), 4, 6, STONE[2]);                      // Türchen
  s.rect(mx(559) + 1, my(110), 2, 3, GLASS[2]);                   // Fensterchen
  s.poly([[mx(558) - 1, my(104)], [mx(560), my(101) - 1], [mx(562) + 1, my(104)]], STONE[3]);
  // Flügel um die Nabe
  const hx = mx(560) - 0.5, hy = my(103) - 0.5;
  const arms = plus ? [[0, -1], [1, 0], [0, 1], [-1, 0]] : [[1, -1], [1, 1], [-1, 1], [-1, -1]];
  for (const [dx, dy] of arms) {
    const len = plus ? 26 : 18;
    const ex = hx + dx * len, ey = hy + dy * len;
    s.thickLine(hx, hy, ex, ey, 0.6, STONE[2]);
    // Segel: schmale Fläche neben dem Arm (im Uhrzeigersinn versetzt)
    const nx = -dy, ny = dx;
    const k0 = 0.35, k1 = 0.95;
    s.poly([
      [hx + dx * len * k0, hy + dy * len * k0], [hx + dx * len * k1, hy + dy * len * k1],
      [hx + dx * len * k1 + nx * 5, hy + dy * len * k1 + ny * 5], [hx + dx * len * k0 + nx * 5, hy + dy * len * k0 + ny * 5],
    ], CREAM[3]);
    // Gitter des Segels: Außenkante und Querlatten (MUEHLE_F, dunkler als der Turm)
    const w = 5;
    s.line(hx + dx * len * k0 + nx * w, hy + dy * len * k0 + ny * w, hx + dx * len * k1 + nx * w, hy + dy * len * k1 + ny * w, STONE[3]);
    for (let k = k0; k <= k1 + 0.01; k += (k1 - k0) / 4) {
      s.line(hx + dx * len * k, hy + dy * len * k, hx + dx * len * k + nx * w, hy + dy * len * k + ny * w, STONE[3]);
    }
  }
  s.rect(mx(560) - 2, my(103) - 2, 4, 4, STEEL[1]).set(mx(560) - 2, my(103) - 2, STEEL[2]);
  return s;
}

/** Nachtschein des Rundfensters: rundes Glas 12×12 in Lampenlicht. */
function fensterLicht() {
  const s = new Sprite(12, 12);
  s.circle(5.5, 5.5, 6, LAMP[2]);
  s.circle(4.5, 4.5, 3, LAMP[3]);
  s.rect(5, 0, 2, 12, LAMP[1]).rect(0, 5, 12, 2, LAMP[1]);
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (s.get(x, y) && Math.hypot(x - 5.5, y - 5.5) > 6.2) s.set(x, y, null);
  s.set(3, 3, LAMP[4]);
  return s;
}

const sheet = new SheetBuilder('ort-bauernhof');
sheet.add('ort.bauernhof', ortsbild(), { logical: [BREITE, MAX_H] });
const pivot = { x: 2 * (560 - M_X0), y: 2 * (104 - M_Y0) };
sheet.add('ort.bauernhof.muehle.0', muehle(false), { tag: 'ort.bauernhof.muehle', duration: 1250, pivot });
sheet.add('ort.bauernhof.muehle.1', muehle(true), { tag: 'ort.bauernhof.muehle', duration: 1250, pivot });
sheet.add('ort.bauernhof.fenster.licht', fensterLicht(), { logical: [6, 6] });
sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 2, cols: 1 });
