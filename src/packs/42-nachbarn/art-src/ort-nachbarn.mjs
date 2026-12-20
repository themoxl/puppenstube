// Hintergrund des Ortes 'nachbarn' (Das Haus nebenan) in HD: 2 × 448 = 896 × 528 Sprite-px (plan/04 §7).
// Start: node src/packs/42-nachbarn/art-src/ort-nachbarn.mjs [--vorschau]   → art/ort-nachbarn.png + .json
//
// Bestand (Frame-Name → Herkunft in 10-ort.js, Geometrie aus 00-pack.js GEO):
//   ort.nachbarn                  backdrop() mit leerem Haus (S.ext.nachbarn.bunt = 0): boden(), kulisse()
//                                 (eigenes Haus links hinten, Büsche rechts), zaun() links mit Lücke für die
//                                 Pforte und rechts, haus() (dach(): Schornstein, Dach, Giebelfenster, Traufe;
//                                 bretter(), Fundament, Wände mit Türöffnungen, blaue Haustür, orange Gartentür,
//                                 Fußmatte), zimmer() mit weißen Tapeten, fussboden() und treppe().
//                                 Himmel durchsichtig (L.sky = true). Oberhalb y = 0 (TOP = 48) nur Himmel.
//   ort.nachbarn.tapete.<zimmer>  tapete(r, i, bunt) für die sechs Zimmer, wenn Bit i von S.ext.nachbarn.bunt
//                                 gesetzt ist: kueche (Karo), wohnen (Tupfen), spielen (Streifen), eltern (Rauten),
//                                 kinder (Sterne), bad (Fliesen). Größe = Zimmerfläche 96 × 64 logisch
//                                 (192 × 128 Sprite-px), Slice 'anchor' mit Pivot unten links = logischer Punkt
//                                 (r.x0, r.y1). Was im Zimmer vor der Tapete liegt (Treppe, Handlauf), ist im Teil
//                                 enthalten, damit das Aufkleben genau das bunte backdrop() ergibt (Selbstprüfung
//                                 unten: weißes Bild + alle sechs Teile = buntes Bild, Pixel für Pixel).
//   (kein ort.nachbarn.nacht)     night: null, nachts zeigt das Bild nichts anderes; Abdunkeln macht der Kern.
//   bleibt Code                   schein() (Laternenschein, halbdurchsichtig, Render-Hook). Das Ortssymbol ist kein
//                                 Hintergrund: Frame 'ui.ort.nachbarn' in nachbarn.json (nachbarn.mjs).
// Themenflächen: Gras nur aus RAMPS.grass, Erde nur aus RAMPS.soil (Mitte = C.grass / C.soil, wie theme('gras'),
// theme('boden')); sonst kommen diese beiden Rampen im Bild nicht vor, damit der Kern sie umfärben kann (§7).
import { readFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Sprite, RAMPS, PAL, NIGHT, NIGHT_ALPHA, mix } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// ---------------------------------------------------------------- Geometrie (Kopie aus 00-pack.js GEO)
const GEO = {
  WIDTH: 448, HOUSE_L: 76, HOUSE_R: 380,
  FLOOR_Y: [190, 120], CEIL_Y: [126, 56],
  ROOF_BASE: 50, ROOF_TOP: 10, GROUND_Y: 190,
  COLS: [[80, 176], [180, 276], [280, 376]],
  WALLS: [[76, 80], [176, 180], [276, 280], [376, 380]],
  STAIR: { bottomX: 186, topX: 230 },
  DOOR_H: 32, ZAUN: [0, 72], PFORTE_X: 26,
};
// Zimmer: Name, Ebene, Spalte, Muster, Boden (wie GEO.ROOMS); Tapetenfarben sind die nächsten Palettentöne
const ROOMS = [
  { name: 'kueche', level: 0, col: 0, pattern: 'karo', floor: 'tile', p: 'coral4', p2: 'orange4', p3: 'coral3' },
  { name: 'wohnen', level: 0, col: 1, pattern: 'dots', floor: 'wood', p: 'sand3', p2: 'sand2', p3: 'yellow3' },
  { name: 'spielen', level: 0, col: 2, pattern: 'stripes', floor: 'wood', p: 'blue4', p2: 'sky2', p3: 'glass3' },
  { name: 'eltern', level: 1, col: 0, pattern: 'diamonds', floor: 'wood', p: 'pink4', p2: 'pink3', p3: 'cream3' },
  { name: 'kinder', level: 1, col: 1, pattern: 'stars', floor: 'wood', p: 'lavender3', p2: 'lavender2', p3: 'lavender4' },
  { name: 'bad', level: 1, col: 2, pattern: 'tiles', floor: 'tile', p: 'teal4', p2: 'teal3', p3: 'glass3' },
];
for (const r of ROOMS) {
  [r.x0, r.x1] = GEO.COLS[r.col];
  r.y0 = GEO.CEIL_Y[r.level];
  r.y1 = GEO.FLOOR_Y[r.level];
}
checkGeo();

const TOP = 48;                                   // PS.MAX_H − PS.H
const W = 2 * GEO.WIDTH, H = 2 * 264;             // 896 × 528
const X = (x) => Math.round(2 * x);               // logisch → Sprite-px
const Y = (y) => Math.round(2 * (y + TOP));

const WOOD = RAMPS.wood, BIRCH = RAMPS.birch, BLUE = RAMPS.blue, ORANGE = RAMPS.orange, STONE = RAMPS.stone;
const GRASS = RAMPS.grass, SOIL = RAMPS.soil, CREAM = RAMPS.cream, BRICK = RAMPS.brick, STEEL = RAMPS.steel;
const GLASS = RAMPS.glass, GOLD = RAMPS.gold, RED = RAMPS.red, CORAL = RAMPS.coral;

/** Fester Zufall je Zahl (0..1), damit jeder Lauf dieselben Pixel ergibt. */
function rnd(n) {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// ---------------------------------------------------------------- Boden (Themenflächen Gras/Erde)
function boden(s) {
  const y = Y(GEO.GROUND_Y);                      // 476 = Laufkante Erdgeschoss
  s.rect(0, y, W, H - y, SOIL[2]);
  s.rect(0, y, W, 1, GRASS[3]);
  s.rect(0, y + 1, W, 7, GRASS[2]);
  s.rect(0, y + 8, W, 4, GRASS[1]);
  for (let x = 0; x < W; x++) {                    // ausgefranste Grasnarbe, Lichtpunkte im Gras
    const a = rnd(x * 3 + 1), b = rnd(x * 5 + 7);
    if (a < 0.45) s.set(x, y + 12, GRASS[1]);
    if (a < 0.12) s.set(x, y + 13, GRASS[1]);
    if (b < 0.07) s.set(x, y + 3 + Math.floor(rnd(x) * 3), GRASS[3]);
  }
  // Grasbüschel über der Kante (heute alle 8 logische px ein dunkler und ein heller Halm)
  for (let lx = 0; lx < GEO.WIDTH; lx += 8) {
    const hx = X(lx) + 1 + Math.floor(rnd(lx) * 3);
    s.set(hx, y - 1, GRASS[2]).set(hx + 1, y - 2, GRASS[2]).set(hx + 1, y - 1, GRASS[2]).set(hx + 2, y - 1, GRASS[2]);
    if (rnd(lx + 99) < 0.5) s.set(hx + 1, y - 3, GRASS[2]);
    const lh = X(lx + 4) + 1;
    s.set(lh, y - 1, GRASS[3]).set(lh + 1, y - 2, GRASS[3]).set(lh + 1, y - 1, GRASS[3]);
  }
  // Steinchen in der Erde (heute alle 56 px ein dunkler Brocken)
  for (let lx = 0; lx < GEO.WIDTH; lx += 8) {
    if ((lx * 13) % 7 !== 0) continue;
    const px = X(lx + 2), py = Y(GEO.GROUND_Y + 11 + ((lx * 3) % 7));
    s.rrect(px, py, 7, 4, SOIL[1], 1);
    s.rect(px + 1, py, 3, 1, SOIL[3]).rect(px + 1, py + 3, 5, 1, SOIL[0]);
  }
  for (let k = 0; k < 70; k++) {                   // feine Krümel, sparsam
    const px = Math.floor(rnd(k * 11 + 3) * W), py = y + 18 + Math.floor(rnd(k * 17 + 5) * (H - y - 22));
    s.rect(px, py, 2, 1, k % 3 ? SOIL[1] : SOIL[3]);
  }
}

// ---------------------------------------------------------------- Ferne Kulisse (hell, ohne Umriss)
const FERN = { wall: 'stone4', wallD: 'stone3', roof: 'coral4', roofD: 'coral3', glass: 'glass3', glassD: 'glass2' };
const BUSH = [null, PAL.green3, PAL.leaf4, PAL.green4, PAL.green4];

function kulisse(s) {
  // eigenes Haus links hinten, angeschnitten
  s.rect(0, Y(58), X(52), Y(190) - Y(58), FERN.wall);
  s.rect(X(52) - 3, Y(58), 3, Y(190) - Y(58), FERN.wallD);       // Schattenseite rechts
  for (let y = Y(58) + 14; y < Y(190); y += 14) s.rect(0, y, X(52) - 3, 1, 'porcelain2');   // leise Bretterfugen
  s.rect(0, Y(58), X(52), 3, FERN.wallD);                        // Schatten unter der Traufe
  // Dach: Pultdach-Anschnitt wie heute (Kante x = (y − 18) · 62 / 40), Ziegelreihen alle 4 px
  const roof = new Sprite(W, H);
  roof.poly([[0, Y(18)], [X(62) + 1, Y(58)], [0, Y(58)]], FERN.roof);
  for (let y = Y(18); y < Y(58); y++) {
    if ((y - Y(18)) % 4 !== 3) continue;
    for (let x = 0; x < X(64); x++) if (roof.get(x, y)) roof.set(x, y, FERN.roofD);
  }
  for (let y = Y(18); y < Y(58); y++) {                          // Kante unten rechts etwas dunkler
    for (let x = X(64); x >= 0; x--) if (roof.get(x, y)) { roof.set(x, y, FERN.roofD); break; }
  }
  s.blit(roof);
  // Schornstein (heute 30..38 × 22..44, vor dem Dach)
  s.rect(X(30), Y(22), X(8), Y(44) - Y(22), FERN.roofD);
  s.rect(X(30), Y(22), 3, Y(44) - Y(22), FERN.roof);
  s.rect(X(30) - 2, Y(22) - 3, X(8) + 4, 4, FERN.wallD);
  // Fenster: zwei Flügel mit Sprosse, Fensterbank
  for (const wy of [76, 140]) {
    const x = X(10), y = Y(wy), w = X(16), h = Y(wy + 14) - y;
    s.rect(x, y, w, h, FERN.glass);
    s.rect(x, y + h - 3, w, 3, FERN.glassD);
    s.rect(x + 3, y + 3, 2, 6, 'glass4').rect(x + 5, y + 3, 1, 3, 'glass4');
    s.rect(X(17), y, X(2), h, FERN.wall);
    s.rect(x - 2, y + h, w + 4, 2, FERN.wallD);
  }
  // Haustür des eigenen Hauses (heute 40..46 × 150..190)
  s.rect(X(40), Y(150), X(6), Y(190) - Y(150), FERN.roofD);
  s.rect(X(40), Y(150), 3, Y(190) - Y(150), FERN.roof);
  s.rect(X(44), Y(172), 2, 2, 'cream3');
  // Büsche hinter dem rechten Garten: runde Ballen statt Kästen, gleiche Fläche
  for (let i = 0; i < 4; i++) {
    const lx = GEO.HOUSE_R + 10 + i * 16, ly = 168 + (i % 2) * 3;
    const cx = X(lx + 9), top = Y(ly - 2);
    s.rect(X(lx), Y(ly + 10), X(18), Y(190) - Y(ly + 10), BUSH[2]);
    s.shadeEllipse(cx, top + 14, 19, 14, BUSH);
    s.shadeEllipse(cx - 9, Y(ly + 10), 10, 9, BUSH);
    s.shadeEllipse(cx + 10, Y(ly + 11), 10, 9, BUSH);
    s.rect(X(lx) + 1, Y(190) - 4, X(18) - 2, 4, BUSH[1]);
  }
}

// ---------------------------------------------------------------- Zaun (weiß, Latten alle 4 logische px)
function zaun(s, x0, x1, gapL, gapR) {
  const y = Y(GEO.GROUND_Y);
  const latten = [];
  for (let lx = x0; lx < x1; lx += 4) if (!(lx + 2 > gapL && lx < gapR) && X(lx) + 3 < W) latten.push(lx);
  s.part((p) => {
    const rail = (a, b) => {                                       // Riegel nur zwischen den Latten
      const in_ = latten.filter((lx) => lx >= a && lx < b);
      if (!in_.length) return;
      const ra = X(in_[0]), rb = X(in_[in_.length - 1]) + 3;
      for (const ry of [Y(GEO.GROUND_Y - 9), Y(GEO.GROUND_Y - 4)]) {
        p.rect(ra, ry, rb - ra, 2, CREAM[2]);
        p.rect(ra, ry + 1, rb - ra, 1, CREAM[1]);
      }
    };
    rail(x0, Math.min(x1, gapL));
    rail(Math.max(x0, gapR), x1);
    for (const lx of latten) {                                     // Latte 3 px + Umriss, spitzer Kopf
      const hx = X(lx), top = Y(GEO.GROUND_Y - 12);
      p.rect(hx, top, 3, y - top, CREAM[3]);
      p.rect(hx + 2, top, 1, y - top, CREAM[1]);
      p.rect(hx, top - 1, 3, 1, CREAM[3]).set(hx + 1, top - 2, CREAM[3]);
      p.rect(hx, y - 2, 3, 2, CREAM[1]);
    }
  }, CREAM, { shadow: null });
  // Umriss nicht auf das Gras malen: unterste Umrisszeile wieder zu Gras machen
  for (let x = 0; x < W; x++) if (s.get(x, y) === CREAM[0]) s.set(x, y, GRASS[3]);
}

// ---------------------------------------------------------------- Dach
function dach(s) {
  const mid = X((GEO.HOUSE_L + GEO.HOUSE_R) / 2);
  const top = Y(GEO.ROOF_TOP), eave = Y(GEO.ROOF_BASE);
  const full = X((GEO.HOUSE_R - GEO.HOUSE_L) / 2 + 10);
  // Schornstein (Klinker) mit Blechkappe
  s.part((p) => {
    const x = X(GEO.HOUSE_L + 40), y = Y(12), w = X(12), h = Y(38) - Y(12);
    p.rect(x, y, w, h, BRICK[2]);
    for (let yy = y + 5; yy < y + h; yy += 6) p.rect(x, yy, w, 1, BRICK[1]);
    for (let yy = y, k = 0; yy < y + h; yy += 6, k++) {
      for (let xx = x + (k % 2 ? 4 : 10); xx < x + w - 1; xx += 12) p.rect(xx, yy, 1, 5, BRICK[1]);
    }
    p.rect(x, y, 2, h, BRICK[3]);
    p.rect(x + w - 2, y, 2, h, BRICK[1]);
  }, BRICK);
  s.part((p) => {
    const x = X(GEO.HOUSE_L + 38), y = Y(10);
    p.rect(x, y, X(16), 6, STEEL[2]);
    p.rect(x, y, X(16), 1, STEEL[3]).rect(x, y + 5, X(16), 1, STEEL[1]);
    p.set(x + 2, y, STEEL[4]);
  }, STEEL);
  // Dachfläche: gerade Schrägen wie roofLine(), Schindelreihen alle 8 px (heute Bänder alle 4 logische px)
  s.part((p) => {
    p.poly([[mid - X(12), top], [mid + X(12), top], [mid + full, eave], [mid - full, eave]], BLUE[2]);
    for (let y = top; y < eave; y++) {
      const r = (y - top) % 8, k = Math.floor((y - top) / 8);
      for (let x = mid - full; x <= mid + full; x++) {
        if (!p.get(x, y)) continue;
        let c = BLUE[2];
        if (r === 0) c = BLUE[3];
        else if (r === 7) c = BLUE[1];
        else if ((x - mid + 4000 + (k % 2) * 8) % 16 === 0) c = BLUE[1];     // Stoßfugen versetzt
        else if ((x - mid + 4000 + (k % 2) * 8) % 16 === 1 && r < 3) c = BLUE[3];
        p.set(x, y, c);
      }
    }
    // Licht von oben links: linke Dachkante heller, rechte dunkler
    for (let y = top; y < eave; y++) {
      for (let x = mid - full; x <= mid; x++) if (p.get(x, y)) { p.set(x, y, BLUE[3]); p.set(x + 1, y, BLUE[3]); break; }
      for (let x = mid + full; x >= mid; x--) if (p.get(x, y)) { p.set(x, y, BLUE[1]); p.set(x - 1, y, BLUE[1]); break; }
    }
  }, BLUE);
  // First (heute dunkle Leiste über der Spitze)
  s.part((p) => {
    p.rect(mid - X(12), top - 3, X(24), 4, BLUE[1]);
    p.rect(mid - X(12), top - 3, X(24), 1, BLUE[3]);
  }, BLUE);
  // Giebelfenster: Holzrahmen mit Kreuz, zwei Glanzstriche
  s.part((p) => {
    const x = mid - X(7), y = Y(26), w = X(14), h = X(12);
    p.rect(x, y, w, h, WOOD[2]);
    p.rect(x, y, w, 1, WOOD[3]).rect(x, y, 1, h, WOOD[3]);
    p.rect(x, y + h - 1, w, 1, WOOD[1]).rect(x + w - 1, y, 1, h, WOOD[1]);
    const panes = [[x + 3, y + 3, 9, 7], [x + 16, y + 3, 9, 7], [x + 3, y + 14, 9, 7], [x + 16, y + 14, 9, 7]];
    for (const [px, py, pw, ph] of panes) {
      p.rect(px, py, pw, ph, GLASS[2]);
      p.rect(px, py, pw, 1, GLASS[1]).rect(px, py, 1, ph, GLASS[1]);   // Laibung oben links im Schatten
      p.set(px + 2, py + 2, GLASS[3]).set(px + 3, py + 2, GLASS[3]).set(px + 2, py + 3, GLASS[3]);
    }
    p.set(x + 5, y + 5, GLASS[4]);
    p.set(x + 18, y + 16, GLASS[4]);
    p.rect(x - 2, y + h, w + 4, 2, WOOD[2]).rect(x - 2, y + h, w + 4, 1, WOOD[3]);   // Fensterbank
  }, WOOD);
  // Traufe: Brett über die ganze Dachbreite
  s.part((p) => {
    p.rect(mid - full, eave, 2 * full, 6, BLUE[2]);
    p.rect(mid - full, eave, 2 * full, 1, BLUE[3]);
    p.rect(mid - full, eave + 4, 2 * full, 2, BLUE[1]);
  }, BLUE);
}

// ---------------------------------------------------------------- Hauskörper
function bretter(s, ly, lh) {
  const x0 = X(GEO.HOUSE_L), x1 = X(GEO.HOUSE_R), y = Y(ly), h = Y(ly + lh) - y;
  s.rect(x0, y, x1 - x0, h, WOOD[2]);
  s.rect(x0, y, x1 - x0, 1, WOOD[3]);
  s.rect(x0, y + h - 2, x1 - x0, 1, WOOD[1]);
  s.rect(x0, y + h - 1, x1 - x0, 1, WOOD[0]);
  for (let x = x0 + 40, k = 0; x < x1 - 8; x += 56, k++) {       // Brettstöße
    s.rect(x + (k % 2) * 12, y + 1, 1, h - 3, WOOD[1]).set(x + (k % 2) * 12 + 1, y + 1, WOOD[3]);
  }
}

function fundament(s) {
  const x0 = X(GEO.HOUSE_L - 2), x1 = X(GEO.HOUSE_R + 2), y = Y(GEO.FLOOR_Y[0]);
  s.rect(x0, y, x1 - x0, 12, STONE[2]);
  s.rect(x0, y, x1 - x0, 1, STONE[3]);
  s.rect(x0, y + 6, x1 - x0, 1, STONE[1]);
  s.rect(x0, y + 7, x1 - x0, 1, STONE[3]);
  s.rect(x0, y + 11, x1 - x0, 1, STONE[1]);
  s.rect(x0, y + 12, x1 - x0, 2, STONE[0]);                      // heute inkSoft-Linie
  for (let lx = GEO.HOUSE_L + 4, k = 0; lx < GEO.HOUSE_R; lx += 12, k++) {   // Fugen wie heute alle 12 px
    const fx = X(lx);
    s.rect(fx, y + 7, 1, 4, STONE[1]).set(fx + 1, y + 7, STONE[4]);
    s.rect(fx + 12, y + 1, 1, 5, STONE[1]).set(fx + 13, y + 1, STONE[4]);
  }
  s.rect(x0, y, 1, 12, STONE[0]).rect(x1 - 1, y, 1, 12, STONE[0]);
}

function waende(s) {
  for (let i = 0; i < GEO.WALLS.length; i++) {
    const [lx0, lx1] = GEO.WALLS[i];
    const x = X(lx0), w = X(lx1) - x, outer = i === 0 || i === GEO.WALLS.length - 1;
    for (let lvl = 0; lvl < 2; lvl++) {
      const top = Y(GEO.CEIL_Y[lvl]), bot = Y(GEO.FLOOR_Y[lvl]);
      const doorTop = Y(GEO.FLOOR_Y[lvl] - GEO.DOOR_H);
      const solid = outer && lvl === 1;
      const end = solid ? bot : doorTop - 4;
      if (outer) {                                                 // Holzbretter senkrecht
        s.rect(x, top, w, end - top, WOOD[2]);
        s.rect(x, top, 1, end - top, WOOD[0]).rect(x + w - 1, top, 1, end - top, WOOD[0]);
        s.rect(x + 1, top, 1, end - top, WOOD[3]);
        s.rect(x + 4, top, 1, end - top, WOOD[1]).rect(x + 5, top, 1, end - top, WOOD[3]);
        s.rect(x + w - 2, top, 1, end - top, WOOD[1]);
      } else {                                                     // Innenwand hell
        s.rect(x, top, w, end - top, BIRCH[3]);
        s.rect(x, top, 1, end - top, BIRCH[1]).rect(x + w - 1, top, 1, end - top, BIRCH[1]);
        s.rect(x + 1, top, 1, end - top, BIRCH[4]);
        s.rect(x + w - 2, top, 1, end - top, BIRCH[2]);
      }
      if (solid) continue;
      // Türsturz und Durchgang (heute ein Loch zum Himmel; jetzt eine schattige Öffnung)
      s.rect(x - 1, doorTop - 4, w + 2, 4, WOOD[1]);
      s.rect(x - 1, doorTop - 4, w + 2, 1, WOOD[3]);
      s.rect(x - 1, doorTop - 1, w + 2, 1, WOOD[0]);
      s.rect(x, doorTop, w, bot - doorTop, BIRCH[2]);
      s.rect(x, doorTop, w, 2, BIRCH[1]);
      s.dither(x, doorTop + 2, w, 2, BIRCH[1], { only: BIRCH[2] });
      s.rect(x, doorTop, 1, bot - doorTop, WOOD[1]).rect(x + w - 1, doorTop, 1, bot - doorTop, WOOD[1]);
    }
  }
}

/** Tür 4 × 32 logisch → 8 × 64 Sprite-px; knobX = Sprite-x des Knaufs. */
function tuer(s, lx, ramp, knobX) {
  const x = X(lx), y = Y(GEO.FLOOR_Y[0] - GEO.DOOR_H), h = 64;
  s.part((p) => {
    p.rect(x, y, 8, h, ramp[2]);
    p.rect(x, y, 1, h, ramp[3]).rect(x + 1, y, 1, h, ramp[3]);
    p.rect(x + 6, y, 2, h, ramp[1]);
    p.rect(x, y, 8, 1, ramp[0]);                                    // heute dunkle Oberkante
    p.rect(x + 2, y + 5, 4, 9, GLASS[2]).rect(x + 2, y + 5, 4, 1, GLASS[1]).set(x + 3, y + 7, GLASS[4]);
    for (const gy of [y + 22, y + 48]) p.rect(x + 1, gy, 6, 1, ramp[1]).rect(x + 1, gy + 1, 6, 1, ramp[3]);
    p.set(knobX, y + 34, GOLD[3]).set(knobX + 1, y + 34, GOLD[2]).set(knobX, y + 35, GOLD[2]).set(knobX + 1, y + 35, GOLD[1]);
  }, null);
}

function haus(s) {
  dach(s);
  bretter(s, GEO.ROOF_BASE + 3, GEO.CEIL_Y[1] - GEO.ROOF_BASE - 3);
  bretter(s, GEO.FLOOR_Y[1] + 3, GEO.CEIL_Y[0] - GEO.FLOOR_Y[1] - 3);
  // Deckenbalken unter dem Obergeschoss (auch unter den Wänden, heute kleine Löcher)
  s.rect(X(GEO.HOUSE_L), Y(GEO.FLOOR_Y[1]), X(GEO.HOUSE_R) - X(GEO.HOUSE_L), 6, WOOD[2]);
  s.rect(X(GEO.HOUSE_L), Y(GEO.FLOOR_Y[1]), X(GEO.HOUSE_R) - X(GEO.HOUSE_L), 1, WOOD[3]);
  fundament(s);
  waende(s);
  tuer(s, GEO.HOUSE_L, BLUE, X(GEO.HOUSE_L + 2));
  tuer(s, GEO.HOUSE_R - 4, ORANGE, X(GEO.HOUSE_R - 3));
  // Fußmatte vor der Haustür
  const mx = X(GEO.HOUSE_L - 10), my = Y(GEO.FLOOR_Y[0] - 1);
  s.rect(mx, my, X(9), 1, RED[2]).rect(mx, my + 1, X(9), 1, RED[1]);
  s.set(mx, my, RED[0]).set(mx + X(9) - 1, my, RED[0]).set(mx + 2, my, RED[3]).set(mx + 3, my, RED[3]);
}

// ---------------------------------------------------------------- Zimmer: Tapeten, Böden, Treppe
function tapete(s, r, bunt) {
  const x0 = X(r.x0), y0 = Y(r.y0), w = X(r.x1) - x0, h = Y(r.y1) - y0;
  if (!bunt) {
    s.rect(x0, y0, w, h, CREAM[3]);
    for (let lx = r.x0 + 6; lx < r.x1; lx += 16) s.rect(X(lx), y0 + 8, 2, h - 20, CREAM[2]);
    s.rect(x0, y0, w, 1, CREAM[2]);
    s.dither(x0, y0 + 1, w, 2, CREAM[2], { only: CREAM[3] });
    sockel(s, x0, y0 + h - 6, w, [STONE[4], STONE[3], STONE[2]]);
    return;
  }
  const p = PAL[r.p], p2 = PAL[r.p2], p3 = PAL[r.p3];
  s.rect(x0, y0, w, h, p);
  const L = (lx) => X(lx), T = (ly) => Y(ly);
  switch (r.pattern) {
    case 'stripes':
      for (let lx = r.x0 + 3; lx < r.x1; lx += 10) {
        s.rect(L(lx), y0, 6, h - 6, p2);
        s.rect(L(lx) + 2, y0, 1, h - 6, p3);
      }
      break;
    case 'dots':
      for (let ly = r.y0 + 6; ly < r.y1 - 6; ly += 14) {
        for (let lx = r.x0 + (((ly - r.y0) / 14) % 2 ? 4 : 11); lx < r.x1 - 1; lx += 14) {
          s.rrect(L(lx), T(ly), 4, 4, p2, 1);
          s.set(L(lx) + 1, T(ly) + 1, p3);
        }
      }
      break;
    case 'diamonds':
    case 'stars': {
      const st = r.pattern === 'stars' ? 18 : 16;
      for (let ly = r.y0 + 6; ly < r.y1 - 8; ly += st) {
        for (let lx = r.x0 + (((ly - r.y0 - 6) / st) % 2 ? 5 : 13); lx < r.x1 - 3; lx += st) {
          const cx = L(lx) + 3, cy = T(ly) + 3;
          if (r.pattern === 'stars') {
            s.rect(cx, cy - 3, 1, 7, p2).rect(cx - 3, cy, 7, 1, p2).rect(cx - 1, cy - 1, 3, 3, p2);
            s.set(cx, cy, p3);
          } else {
            for (let k = 0; k < 3; k++) s.rect(cx - k, cy - 3 + k, 2 * k + 1, 1, p2).rect(cx - k, cy + 3 - k, 2 * k + 1, 1, p2);
            s.set(cx, cy - 1, p3);
          }
        }
      }
      break;
    }
    case 'karo':
      for (let lx = r.x0 + 6; lx < r.x1; lx += 12) s.rect(L(lx), y0, 2, h - 6, p2);
      for (let ly = r.y0 + 6; ly < r.y1 - 3; ly += 12) s.rect(x0, T(ly), w, 2, p2);
      for (let lx = r.x0 + 6; lx < r.x1; lx += 12) for (let ly = r.y0 + 6; ly < r.y1 - 3; ly += 12) s.rect(L(lx), T(ly), 2, 2, p3);
      break;
    case 'tiles': {
      const ty = r.y0 + Math.floor((r.y1 - r.y0) * 0.45);
      for (let ly = ty; ly < r.y1 - 3; ly += 6) {
        s.rect(x0, T(ly), w, 1, p2);
        s.rect(x0, T(ly) + 1, w, 1, p3);
      }
      for (let lx = r.x0 + 5; lx < r.x1; lx += 12) {
        s.rect(L(lx), T(ty), 1, T(r.y1 - 3) - T(ty), p2);
      }
      s.rect(x0, T(ty) - 3, w, 1, STONE[3]).rect(x0, T(ty) - 2, w, 2, STONE[2]);
      break;
    }
    default:
      s.rect(x0, T(r.y1 - 6), w, 2, p2);
  }
  s.rect(x0, y0, w, 1, p2);
  s.dither(x0, y0 + 1, w, 2, p2, { only: p });
  sockel(s, x0, y0 + h - 6, w, [STONE[3], STONE[2], STONE[1]]);
}

/** Fußleiste 6 Sprite-px: Licht, Grund, Schatten. */
function sockel(s, x, y, w, [hi, base, lo]) {
  s.rect(x, y, w, 6, base);
  s.rect(x, y, w, 1, hi);
  s.rect(x, y + 5, w, 1, lo);
}

function fussboden(s, r) {
  const x0 = X(r.x0), x1 = X(r.x1), y = Y(r.y1);
  if (r.floor === 'tile') {
    s.rect(x0, y, x1 - x0, 6, 'tileDark');
    s.rect(x0, y, x1 - x0, 1, 'tile');
    s.rect(x0, y + 5, x1 - x0, 1, STEEL[3]);
    for (let lx = r.x0 + 3; lx < r.x1; lx += 12) s.rect(X(lx), y + 1, 2, 4, 'tile');
  } else {
    s.rect(x0, y, x1 - x0, 6, WOOD[2]);
    s.rect(x0, y, x1 - x0, 1, WOOD[3]);
    s.rect(x0, y + 5, x1 - x0, 1, WOOD[1]);
    for (let lx = r.x0 + (r.level ? 5 : 2); lx < r.x1; lx += 12) s.rect(X(lx), y + 1, 1, 4, WOOD[1]).rect(X(lx) + 1, y + 1, 1, 4, WOOD[3]);
  }
}

function treppe(s) {
  const n = 8, x0 = GEO.STAIR.bottomX - 4, x1 = GEO.STAIR.topX + 2;
  const y0 = GEO.FLOOR_Y[0], y1 = GEO.FLOOR_Y[1];
  const sw = (x1 - x0) / n, sh = (y0 - y1) / n;
  const p = new Sprite(W, H);
  for (let i = 0; i < n; i++) {                                     // Wange: Stufenprofil
    const sx = X(x0 + i * sw), sy = Y(y0 - (i + 1) * sh), ex = X(x0 + (i + 1) * sw) + 2;
    p.rect(sx, sy, ex - sx, Y(y0) - sy, BIRCH[2]);
  }
  for (let i = 0; i < n; i++) {                                     // Stufen: Tritt, Schattenkante, Setzstufe
    const sx = X(x0 + i * sw), sy = Y(y0 - (i + 1) * sh), nx = i + 1 < n ? X(x0 + (i + 1) * sw) : X(x0 + (i + 1) * sw) + 2;
    const tx = sx - (i > 0 ? 1 : 0), tw = nx - tx;                // Tritt mit 1 px Nase nach links
    p.rect(sx, sy + 6, 1, Y(y0) - sy - 6, BIRCH[3]);
    if (i > 0) p.rect(sx - 1, sy + 6, 1, Y(y0) - sy - 6, BIRCH[1]);
    p.rect(tx, sy, tw, 4, WOOD[2]).rect(tx, sy, tw, 1, WOOD[3]).set(tx + 1, sy + 1, WOOD[4]);
    p.rect(tx, sy + 4, tw, 1, WOOD[1]).rect(sx, sy + 5, nx - sx, 1, BIRCH[1]);
  }
  p.outline(WOOD[0]);
  for (let x = 0; x < W; x++) for (let y = Y(y0); y < H; y++) p.set(x, y, null);
  s.blit(p);
  // Pfosten (alle 2 Stufen) und Handlauf
  for (let i = 0; i <= n; i += 2) {
    const px = X(x0 + i * sw + 2), py = Y(y0 - i * sh - 16);
    s.rect(px, py, 2, 32, WOOD[1]).rect(px, py, 1, 32, WOOD[2]);
    s.rect(px - 1, py - 1, 4, 2, WOOD[1]).set(px - 1, py - 1, WOOD[3]);
  }
  const ax = X(x0 + 2), ay = Y(y0 - 16), bx = X(x1) + 4, by = Y(y1 - 16);
  s.line(ax, ay - 1, bx, by - 1, WOOD[3]);
  s.line(ax, ay, bx, by, WOOD[1]);
  s.line(ax + 1, ay, bx + 1, by, WOOD[0]);
}

function zimmer(s, bunt) {
  ROOMS.forEach((r, i) => {
    tapete(s, r, (bunt & (1 << i)) !== 0);
    fussboden(s, r);
  });
  treppe(s);
}

// ---------------------------------------------------------------- ganzes Bild
function szene(bunt) {
  const s = new Sprite(W, H);
  boden(s);
  kulisse(s);
  zaun(s, 0, GEO.ZAUN[1], GEO.PFORTE_X - 1, GEO.PFORTE_X + 13);
  zaun(s, GEO.HOUSE_R + 6, GEO.WIDTH, 0, 0);
  haus(s);
  zimmer(s, bunt);
  return s;
}

const ALLE = (1 << ROOMS.length) - 1;
const weiss = szene(0), bunt = szene(ALLE);
const teile = ROOMS.map((r) => {
  const x = X(r.x0), y = Y(r.y0);
  return { r, x, y, sprite: bunt.crop(x, y, X(r.x1) - x, Y(r.y1) - y) };
});

// Selbstprüfung: weiß + alle Teile = bunt; nur Palettenfarben, deckend
const probe = weiss.clone();
for (const t of teile) probe.blit(t.sprite, t.x, t.y);
for (let i = 0; i < probe.px.length; i++) {
  if (probe.px[i] !== bunt.px[i]) throw new Error(`Teile passen nicht: Pixel ${i % W},${Math.floor(i / W)}`);
}
const erlaubt = new Set(Object.values(PAL));
for (const c of new Set([...weiss.px, ...bunt.px])) {
  if (c !== null && (!erlaubt.has(c) || c.length !== 7)) throw new Error(`Farbe außerhalb der Palette: ${c}`);
}

const sheet = new SheetBuilder('ort-nachbarn');
sheet.add('ort.nachbarn', weiss, { logical: [GEO.WIDTH, 264] });
for (const t of teile) {
  sheet.add(`ort.nachbarn.tapete.${t.r.name}`, t.sprite, { pivot: { x: 0, y: t.sprite.h }, logical: [t.r.x1 - t.r.x0, t.r.y1 - t.r.y0] });
}
const out = sheet.write(artDir(import.meta.url));
console.log(`ort-nachbarn: ${1 + teile.length} Frames`, out);

if (process.argv.includes('--vorschau')) vorschau();

// ---------------------------------------------------------------- Vorschau (nur zum Ansehen, nie nach art/)
function vorschau() {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  mkdirSync(dir, { recursive: true });
  const himmel = (night) => {
    const bg = new Sprite(W, H);
    for (let y = 0; y < H; y++) {
      const t = y / H;
      bg.rect(0, y, W, 1, night ? mix('#141838', '#323a74', t) : mix('#8fd3ff', '#d4f1ff', t));
    }
    return bg;
  };
  const bild = (sp, night) => {
    const bg = himmel(night);
    bg.blit(night ? sp.night(NIGHT_ALPHA, NIGHT) : sp);
    return bg;
  };
  const files = [];
  for (const [name, sp] of [['weiss', weiss], ['bunt', bunt]]) {
    files.push(bild(sp, false).toPNG(join(dir, `ort-nachbarn-${name}.png`)));
  }
  files.push(bild(bunt, true).toPNG(join(dir, 'ort-nachbarn-nacht.png')));
  const b = bild(bunt, false);
  files.push(b.crop(0, 180, 460, 348).toPNG(join(dir, 'ort-nachbarn-links-x2.png'), 2));
  files.push(b.crop(436, 180, 460, 348).toPNG(join(dir, 'ort-nachbarn-rechts-x2.png'), 2));
  files.push(bild(weiss, false).crop(100, 96, 400, 200).toPNG(join(dir, 'ort-nachbarn-dach-x3.png'), 3));
  files.push(b.crop(340, 280, 200, 200).toPNG(join(dir, 'ort-nachbarn-treppe-x4.png'), 4));
  files.push(b.crop(0, 380, 200, 110).toPNG(join(dir, 'ort-nachbarn-zaun-x4.png'), 4));
  console.log(files.join('\n'));
}

// ---------------------------------------------------------------- Abgleich mit 00-pack.js
function checkGeo() {
  let src;
  try { src = readFileSync(new URL('../00-pack.js', import.meta.url), 'utf8'); } catch { return; }
  const num = (k) => { const m = new RegExp(`\\b${k}: (-?\\d+)`).exec(src); return m ? Number(m[1]) : null; };
  const arr = (k) => { const m = new RegExp(`\\b${k}: \\[([^\\]]*)\\]`).exec(src); return m ? m[1] : null; };
  const bad = [];
  for (const k of ['WIDTH', 'HOUSE_L', 'HOUSE_R', 'ROOF_BASE', 'ROOF_TOP', 'GROUND_Y', 'DOOR_H', 'PFORTE_X']) {
    if (num(k) !== GEO[k]) bad.push(`${k}: ${num(k)} ≠ ${GEO[k]}`);
  }
  for (const k of ['FLOOR_Y', 'CEIL_Y', 'ZAUN']) if (arr(k) !== GEO[k].join(', ')) bad.push(`${k}: [${arr(k)}] ≠ [${GEO[k]}]`);
  const st = /STAIR: \{ bottomX: (\d+), topX: (\d+) \}/.exec(src);
  if (!st || +st[1] !== GEO.STAIR.bottomX || +st[2] !== GEO.STAIR.topX) bad.push('STAIR');
  if (bad.length) throw new Error('Geometrie in 00-pack.js geändert, Generator anpassen: ' + bad.join('; '));
}
