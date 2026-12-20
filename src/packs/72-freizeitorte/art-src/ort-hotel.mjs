// Ferienhotel (Pack 72-freizeitorte, Ort 'freizeitorte:hotel') in HD: Blatt art/ort-hotel.png + .json.
// Start: node src/packs/72-freizeitorte/art-src/ort-hotel.mjs [--vorschau]
// Danach node src/packs/72-freizeitorte/art-src/freizeitorte.mjs (lässt das Ortssymbol weg, das hier steht).
//
// Bestand (Frame → Herkunft in 72-freizeitorte.js). Alle Frames außer dem Ortssymbol beginnen mit
// 'ort.freizeitorte:hotel', damit der Bau sie auf die Ortsseite legt (lädt mit dem Ort, nicht in Phase 1).
//   ort.freizeitorte:hotel           1240×528  indoorBackdrop('hotel'): Decke, Fries, Streifentapete, sieben hohe
//                                     Fenster (Blick aufs Meer mit Palmen, Segelboot, Leuchtturm), Vorhänge mit
//                                     Raffhaltern, Stuhlleiste, Vertäfelung, Parkett, Läufer, Leuchter. Zusatz: Hoteldach
//                                     (Mansarde mit Gauben, Giebel mit Bett-und-Sterne-Medaillon, Wimpel) über der
//                                     Schnittkante, Drei-Sterne-Schild über der Rezeption, Palme im Topf rechts.
//                                     Himmel durchsichtig (L.sky). Pixel (0, 0) = logisch (0, −48). Keine Themenrampen
//                                     (gras, laub, boden, dach): Hotel und Meerblick färben sich nicht nach Jahreszeit.
//   ….fenster1..4.nacht   78×110      backdropDyn nachts (PS.Cal.daylight < 0,5): Glas der Fenster mit Nachtblick
//                                     (Sterne, Mond, Leuchtturm leuchtet). Anker oben links = logisch (34+81i+2, 75).
//   ….gaube.nacht         24×32       backdropDyn nachts: warm erleuchtetes Gaubenfenster (Anker oben links).
//   ….eingang             40×64       station 'eingang' (door): Hoteltür mit Glas, Messinggriff, Markise.
//   ….koffer.<farbe>      46×46       station 'koffer' (suitcase, phase 0–2): rosa schlicht, blau mit Aufkleber,
//                                     türkis mit Kofferanhänger.
//   ….rezeption.<farbe>   130×72      station 'rezeption' (phase 0–2): Theke, Schlüsselbrett mit drei Schlüsseln
//                                     (rosa, türkis, gelb), der gewählte leuchtet gelb; Glocke, Blume.
//   ….zimmer.<farbe>      120×106     station 'zimmer' (phase 0–4 = palette): Zimmertür mit Wandstück, Schild mit
//                                     Zeichen (Herz, Welle, Stern, Mond, Blume), Wandlampen, Türanhänger, Fußmatte.
//   ….bett.<farbe>        144×60      station 'bett' (Farbe des Zimmers): Kopfteil gepolstert, Kissen mit
//                                     Betthupferl, gesteppte Decke.
//   ….fruehstueck.<n>     176×60      Vier Plätze mit wechselnden Frühstücksgedecken.
//   ….pool, ….ball        202×68      Becken mit Leiter, der 16×16 große Ball wippt im Wasser.
//   ui.ort.freizeitorte:hotel  14×14  Ortssymbol (Landkarte, Familien-Reiter): Hotel mit Sternen.
// Bleibt Code: Nacht-Abdunkeln (drawNight), Leuchten der Räume (Kern).
import { Sprite, RAMPS } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const ORT = 'ort.freizeitorte:hotel';
const W = 620, FLOOR = 186, TOP = 48, MAX_H = 264;
const SW = 2 * W, SH = 2 * MAX_H;
const X = (lx) => Math.round(2 * lx);
const Y = (ly) => Math.round(2 * (ly + TOP));
const L = (s, x, y, w, h, c) => s.rect(X(x), Y(y), Math.round(2 * w), Math.round(2 * h), c);

const LAV = RAMPS.lavender, LIL = RAMPS.lilac, PINK = RAMPS.pink, BIRCH = RAMPS.birch, WOOD = RAMPS.wood;
const WAL = RAMPS.walnut, GOLD = RAMPS.gold, CREAM = RAMPS.cream, STONE = RAMPS.stone, GLAS = RAMPS.glass;
const WATER = RAMPS.water, SAND = RAMPS.sand, TEAL = RAMPS.teal, LAMP = RAMPS.lamp, NIGHT = RAMPS.night;
const YEL = RAMPS.yellow, ORANGE = RAMPS.orange, BLUE = RAMPS.blue, RED = RAMPS.red, POR = RAMPS.porcelain;
const STEEL = RAMPS.steel;
// palette des Packs [pink, teal, yellow, blue, purple] → Rampen und Zustandsnamen
const FARBEN = [RAMPS.pink, RAMPS.teal, RAMPS.yellow, RAMPS.blue, RAMPS.lilac];
const FNAME = ['rosa', 'tuerkis', 'gelb', 'blau', 'lila'];

const hash = (n) => {
  let h = (n * 374761393 + 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// Fenster (aus 72-freizeitorte.js): x = 34 + 81i, y 73, 41×57; Glas innen x+2 … x+39, y 75 … 128
const FENSTER = [34, 115, 196, 277, 352, 433, 538];
const GLAS_Y = 75, GLAS_H = 53, GLAS_W = 37;
// Gauben (Dach)
const GAUBEN = [150, 222, 294, 366, 438, 510, 582];

// ------------------------------------------------------------------------------------------- Meerblick
// Durchgehendes Bild hinter allen Fenstern (logische x). Tag oder Nacht.
function blick(s, x0, nacht) {
  // s: Sprite in Glasgröße (2·37 × 2·53), x0 = logische x der linken Glaskante
  const w = s.w, h = s.h;
  const hor = 2 * (108 - GLAS_Y);             // Horizont (Sprite-Zeile im Glas)
  const strand = 2 * (121 - GLAS_Y);
  const sky = nacht ? [NIGHT[1], NIGHT[2], NIGHT[3]] : [GLAS[2], GLAS[3], CREAM[3]];
  for (let y = 0; y < hor; y++) {
    const t = y / hor;
    s.rect(0, y, w, 1, t < 0.45 ? sky[0] : t < 0.8 ? sky[1] : sky[2]);
  }
  s.dither(0, Math.round(hor * 0.45) - 1, w, 2, sky[1], { only: sky[0] });
  s.dither(0, Math.round(hor * 0.8) - 1, w, 2, sky[2], { only: sky[1] });
  const gx = (lx) => Math.round(2 * (lx - x0));   // logische x → Sprite-Spalte im Glas
  if (nacht) {
    for (let i = 0; i < 46; i++) {
      const lx = hash(i + 11) * W, ly = hash(i + 77) * 30;
      const x = gx(lx), y = Math.round(ly * 2);
      if (x < 1 || x >= w - 1 || y >= hor - 6) continue;
      if (i % 7 === 0) s.sparkle(x, y, YEL[4], 1, NIGHT[4]);
      else s.set(x, y, i % 3 ? CREAM[3] : YEL[4]);
    }
    // Mond über dem dritten Fenster
    const mx = gx(214), my = 16;
    s.circle(mx, my, 7, YEL[4]);
    s.circle(mx + 4, my - 3, 6, NIGHT[1]);
    s.set(mx - 3, my - 2, 'white');
  } else {
    // Sonne und Wolken
    const sx = gx(226), sy = 22;
    s.circle(sx, sy, 7, YEL[3]);
    s.circle(sx - 1, sy - 1, 5, YEL[4]);
    for (const [cx, cy, cw] of [[70, 14, 18], [150, 22, 14], [262, 10, 20], [318, 26, 12]]) {
      const x = gx(cx), y = cy;
      s.rect(x, y + 3, 2 * cw, 4, CREAM[4]).rect(x + 4, y, 2 * cw - 12, 3, CREAM[4]).rect(x + 2, y + 7, 2 * cw - 4, 1, CREAM[1]);
    }
    // Möwen
    for (const [mx, my] of [[48, 36], [120, 30], [300, 40]]) {
      const x = gx(mx);
      s.set(x, my, LAV[0]).set(x + 1, my + 1, LAV[0]).set(x + 2, my, LAV[0]).set(x + 3, my + 1, LAV[0]).set(x + 4, my, LAV[0]);
    }
  }
  // Meer
  const sea = nacht ? [NIGHT[2], NIGHT[3], NIGHT[4]] : [WATER[2], WATER[3], WATER[4]];
  s.rect(0, hor, w, strand - hor, sea[1]);
  s.rect(0, hor, w, 2, sea[0]);
  for (let i = 0; i < 40; i++) {
    const x = gx(hash(i + 300) * W), y = hor + 4 + Math.floor(hash(i + 400) * (strand - hor - 7));
    if (x < 0 || x >= w) continue;
    s.rect(x, y, 3 + (i % 3) * 2, 1, i % 2 ? sea[2] : sea[0]);
  }
  // Insel mit Leuchtturm (rechts von der Mitte)
  const ix = gx(196 + 22);
  s.ellipse(ix, hor + 1, 14, 3, nacht ? NIGHT[1] : SAND[1]);
  s.rect(ix - 14, hor + 1, 29, 3, sea[1]);
  if (!nacht) {
    s.rect(ix - 2, hor - 14, 5, 14, CREAM[3]).rect(ix - 2, hor - 10, 5, 2, RED[3]).rect(ix - 2, hor - 5, 5, 2, RED[3]);
    s.rect(ix - 3, hor - 17, 7, 3, RED[2]).set(ix, hor - 18, RED[1]);
  } else {
    s.rect(ix - 2, hor - 14, 5, 14, NIGHT[3]).rect(ix - 3, hor - 17, 7, 3, NIGHT[4]);
    s.rect(ix - 1, hor - 16, 3, 2, LAMP[3]).sparkle(ix, hor - 15, LAMP[4], 2, LAMP[2]);
  }
  // Segelboot
  const bx = gx(128), by = hor + 7;
  if (bx > -20 && bx < w + 20) {
    const hull = nacht ? NIGHT[1] : RED[2], sail = nacht ? NIGHT[4] : CREAM[4], sail2 = nacht ? NIGHT[3] : CREAM[2];
    s.rect(bx + 7, by - 15, 1, 13, nacht ? NIGHT[1] : WAL[2]);
    s.poly([[bx + 8, by - 15], [bx + 8, by - 3], [bx + 16, by - 3]], sail);
    s.poly([[bx + 6, by - 12], [bx + 6, by - 3], [bx + 1, by - 3]], sail2);
    s.rect(bx, by - 2, 18, 2, hull).rect(bx + 2, by, 14, 1, hull);
    if (nacht) s.set(bx + 7, by - 4, LAMP[3]);
  }
  // Strand
  const sd = nacht ? [NIGHT[2], NIGHT[3]] : [SAND[3], SAND[4]];
  for (let y = strand; y < h; y++) {
    s.rect(0, y, w, 1, sd[0]);
    if (y === strand) s.rect(0, y, w, 1, nacht ? NIGHT[4] : 'white');
  }
  for (let i = 0; i < 30; i++) {
    const x = gx(hash(i + 900) * W), y = strand + 2 + Math.floor(hash(i + 950) * (h - strand - 2));
    if (x >= 0 && x < w) s.set(x, y, sd[1]);
  }
  // Palmen (links und rechts)
  for (const [px, ph, lean] of [[44, 40, 1], [66, 30, -1], [300, 44, -1], [276, 28, 1]]) palme(s, gx(px), h, ph, lean, nacht);
}

function palme(s, x, base, ph, lean, nacht) {
  const trunk = nacht ? [NIGHT[0], NIGHT[1]] : [WAL[2], WAL[3]];
  const leaf = nacht ? [NIGHT[0], NIGHT[1], NIGHT[2]] : [TEAL[1], TEAL[2], TEAL[3]];
  let tx = x, ty = base;
  for (let i = 0; i < ph; i++) {
    tx = x + Math.round(lean * (i * i) / (ph * 2.2));
    ty = base - i;
    s.rect(tx, ty, 3, 1, trunk[0]).set(tx + 1, ty, trunk[1]);
    if (i % 4 === 0) s.set(tx + 2, ty, trunk[1]);
  }
  const cx = tx + 1, cy = ty - 1;
  const fronds = [[-12, 3], [-9, -4], [-3, -8], [4, -7], [10, -3], [13, 4], [-6, 6], [7, 7]];
  for (const [dx, dy] of fronds) {
    const n = Math.max(Math.abs(dx), Math.abs(dy));
    for (let k = 0; k <= n; k++) {
      const fx = cx + Math.round(dx * k / n), fy = cy + Math.round(dy * k / n + (k * k) / (n * 3));
      s.set(fx, fy, k < n * 0.4 ? leaf[0] : leaf[1]);
      s.set(fx, fy + 1, leaf[0]);
      if (k % 2 === 0) s.set(fx, fy - 1, leaf[2]);
    }
  }
  s.rect(cx - 1, cy, 3, 3, trunk[0]);
}

// ------------------------------------------------------------------------------------------- Dach
// Niedrige Mansarde (y 16–38), damit über dem Dach Himmel mit Sonne und Mond bleibt. Der Giebel mit dem Medaillon
// steht links (x 66): In der Mitte liegt oben die Uhr der Oberfläche darüber.
function dach(s) {
  const y0 = Y(16), y1 = Y(38), ins = X(12);
  for (let y = y0; y < y1; y++) {
    const t = (y - y0) / (y1 - y0);
    const inset = Math.round(ins * (1 - t));
    s.rect(inset, y, SW - 2 * inset, 1, LAV[1]);
    s.set(inset, y, LAV[0]).set(SW - 1 - inset, y, LAV[0]);
  }
  for (let r = 0, y = y0 + 4; y < y1; r++, y += 6) {
    const t = (y - y0) / (y1 - y0), inset = Math.round(ins * (1 - t)) + 2;
    for (let x = inset + (r % 2) * 5; x < SW - inset - 6; x += 10) {
      s.rect(x + 1, y + 2, 7, 1, LAV[0]).set(x, y + 1, LAV[0]).set(x + 8, y + 1, LAV[0]);
      s.rect(x + 2, y - 2, 5, 1, LAV[2]).set(x + 2, y - 1, LAV[2]);
      if (hash(x * 13 + y) < 0.18) s.set(x + 4, y - 1, LAV[3]);
    }
  }
  // First mit goldenen Spitzen
  s.rect(ins, Y(13), SW - 2 * ins, Y(16) - Y(13), LAV[0]);
  s.rect(ins, Y(13), SW - 2 * ins, 2, LAV[2]);
  for (let x = ins + 4; x < SW - ins - 2; x += 16) {
    s.rect(x, Y(13) - 6, 1, 6, GOLD[1]).set(x, Y(13) - 7, GOLD[3]).set(x - 1, Y(13) - 5, GOLD[2]).set(x + 1, Y(13) - 5, GOLD[2]);
  }
  s.rect(ins + 2, Y(13) - 2, SW - 2 * ins - 4, 1, GOLD[1]);
  for (const gx of GAUBEN) gaube(s, X(gx), Y(15));
  giebel(s, X(66), Y(4));
  wimpel(s, X(124), Y(13), PINK);
  wimpel(s, X(266), Y(13), TEAL);
  // Gesims über der Schnittkante
  s.rect(0, Y(37), SW, Y(43) - Y(37), CREAM[2]);
  s.rect(0, Y(37), SW, 2, CREAM[3]);
  s.rect(0, Y(37) + 2, SW, 1, CREAM[4]);
  for (let x = 2; x < SW; x += 8) s.rect(x, Y(37) + 5, 4, 3, CREAM[1]);
  s.rect(0, Y(43) - 2, SW, 2, STONE[3]);
}

// Gaube 20 logisch breit (40×44 px ab (x, y)): Rundbogenfenster mit Sprossen, Blumenkasten, kleines Dach.
// Glas: Spalten x+10 … x+29, Zeilen y+16 … y+35 (gaubeNacht deckt genau das ab).
function gaube(s, x, y) {
  const w = 40, h = 44;
  s.part((p) => {
    p.rect(x, y + 10, w, h - 10, CREAM[2]);
    p.rect(x, y + 10, 2, h - 10, CREAM[3]);
    p.rect(x + w - 3, y + 10, 3, h - 10, CREAM[1]);
  }, CREAM[0]);
  s.part((p) => {
    p.poly([[x - 5, y + 12], [x + w / 2, y - 1], [x + w + 5, y + 12]], LAV[1]);
    p.rect(x - 5, y + 10, w + 10, 3, LAV[0]);
    p.line(x - 2, y + 9, x + w / 2, y + 1, LAV[2]);
  }, LAV[0]);
  s.rect(x + 9, y + 18, 22, 19, CREAM[0]);
  s.rect(x + 10, y + 19, 20, 17, GLAS[2]);
  s.ellipse(x + 19.5, y + 19, 10, 4, CREAM[0]);
  s.ellipse(x + 19.5, y + 19, 9, 3, GLAS[2]);
  s.rect(x + 11, y + 19, 3, 1, 'white').rect(x + 11, y + 20, 1, 3, 'white');
  s.rect(x + 19, y + 15, 2, 21, CREAM[2]).rect(x + 10, y + 27, 20, 2, CREAM[2]);
  s.rect(x + 5, y + 37, 30, 5, WOOD[2]).rect(x + 5, y + 37, 30, 1, WOOD[3]).rect(x + 5, y + 41, 30, 1, WOOD[1]);
  for (let i = 0; i < 5; i++) {
    const fx = x + 7 + i * 6;
    s.rect(fx, y + 34, 3, 3, TEAL[2]).set(fx + 1, y + 33, TEAL[3]);
    s.rect(fx + 1, y + 31, 3, 3, i % 2 ? PINK[2] : RED[3]).set(fx + 2, y + 32, YEL[3]);
  }
}

function giebel(s, cx, y) {
  // Bogengiebel 44 logisch breit, bis zum Gesims; Medaillon mit Bett und drei Sternen (Hotelzeichen, ohne Text)
  const w = 88, x = cx - w / 2, yb = Y(38), ay = y + 22;
  s.part((p) => {
    p.rect(x, ay, w, yb - ay, CREAM[2]);
    p.ellipse(cx - 0.5, ay, w / 2, 22, CREAM[2]);
    p.rect(x, ay, w, 2, CREAM[3]);
  }, CREAM[0]);
  s.ellipse(cx - 0.5, ay, w / 2 - 4, 18, CREAM[3]);
  s.ellipse(cx - 0.5, ay, w / 2 - 6, 16, CREAM[2]);
  s.rect(x + 2, ay + 1, w - 4, yb - ay - 3, CREAM[2]);
  for (let i = 0; i < 4; i++) s.rect(x + 8 + i * 22, yb - 7, 8, 5, CREAM[1]);
  const my = y + 38;
  s.circle(cx - 0.5, my, 20, GOLD[0]);
  s.shadeEllipse(cx - 0.5, my, 19, 19, GOLD);
  s.circle(cx - 0.5, my, 15, GOLD[0]);
  s.circle(cx - 0.5, my, 14, LAV[3]);
  s.circle(cx - 3, my - 3, 9, LAV[4]);
  const bx = cx - 11, by = my + 3;
  s.rect(bx, by - 6, 2, 11, WAL[2]);
  s.rect(bx + 2, by - 1, 19, 5, PINK[2]).rect(bx + 2, by - 1, 19, 1, PINK[3]).rect(bx + 2, by + 3, 19, 1, PINK[1]);
  s.rect(bx + 3, by - 4, 7, 3, CREAM[3]);
  s.rect(bx + 1, by + 4, 21, 2, WAL[2]).rect(bx + 1, by + 6, 2, 2, WAL[1]).rect(bx + 20, by + 6, 2, 2, WAL[1]);
  for (const [sx, sy] of [[cx - 8, my - 7], [cx, my - 10], [cx + 8, my - 7]]) sternchen(s, sx, sy, GOLD);
}

function sternchen(s, x, y, R) {
  s.set(x, y - 2, R[2]).rect(x - 2, y - 1, 5, 1, R[2]).rect(x - 1, y, 3, 1, R[2]).set(x - 1, y + 1, R[2]).set(x + 1, y + 1, R[2]);
  s.set(x, y - 1, R[3]);
}

function stern(s, x, y, R) {
  s.rect(x - 1, y - 3, 2, 2, R[2]).rect(x - 4, y - 1, 8, 2, R[2]).rect(x - 2, y + 1, 4, 2, R[2]);
  s.set(x - 3, y + 3, R[2]).set(x + 2, y + 3, R[2]).set(x - 1, y - 3, R[3]).set(x - 3, y - 1, R[4]);
}

function wimpel(s, x, y, R) {
  s.rect(x, y - 30, 2, 30, STEEL[2]).rect(x, y - 30, 1, 30, STEEL[3]);
  s.circle(x + 0.5, y - 31, 2, GOLD[2]);
  s.set(x, y - 32, GOLD[4]);
  s.poly([[x + 2, y - 28], [x + 24, y - 23], [x + 2, y - 18]], R[2]);
  s.line(x + 2, y - 28, x + 22, y - 23, R[3]);
  s.line(x + 2, y - 18, x + 22, y - 23, R[1]);
  s.set(x + 8, y - 23, CREAM[4]).set(x + 9, y - 23, CREAM[4]);
}

// ------------------------------------------------------------------------------------------- Innen
function decke(s) {
  // Schnittkante (Deckenplatte) und Stuckleiste
  L(s, 0, 43, W, 3, STONE[3]);
  s.rect(0, Y(43), SW, 1, STONE[2]);
  s.rect(0, Y(46) - 1, SW, 1, STONE[2]);
  L(s, 0, 46, W, 7, LAV[4]);
  s.rect(0, Y(46), SW, 2, LAV[3]);
  // Stuck: Zahnfries und Goldlinie
  L(s, 0, 53, W, 4, CREAM[3]);
  for (let x = 0; x < SW; x += 6) s.rect(x, Y(53) + 2, 3, 3, CREAM[1]);
  s.rect(0, Y(53), SW, 1, CREAM[4]);
  s.rect(0, Y(57) - 2, SW, 1, GOLD[3]);
  s.rect(0, Y(57) - 1, SW, 1, BIRCH[2]);
}

function wand(s) {
  // Fries (y 57–66): Girlanden
  L(s, 0, 57, W, 9, BIRCH[4]);
  s.rect(0, Y(66) - 1, SW, 1, BIRCH[3]);
  for (let x = 0; x < SW; x += 24) {
    for (let k = 0; k <= 20; k++) {
      const yy = Y(59) + Math.round(Math.sin((k / 20) * Math.PI) * 6);
      s.set(x + 2 + k, yy, PINK[3]);
      if (k % 5 === 0) s.set(x + 2 + k, yy + 1, PINK[2]);
    }
    s.rect(x + 1, Y(59) - 1, 2, 2, LAV[2]).set(x + 1, Y(59) - 1, LAV[3]);
  }
  // Streifentapete (y 66–148)
  const y0 = Y(66), y1 = Y(148);
  s.rect(0, y0, SW, y1 - y0, LAV[4]);
  for (let x = 0; x < SW; x += 28) {
    s.rect(x + 14, y0, 10, y1 - y0, LAV[3]);
    s.rect(x + 13, y0, 1, y1 - y0, PINK[4]);
    for (let y = y0 + 10; y < y1; y += 20) {
      // kleine Rauten im hellen Streifen
      const dx = x + 6;
      s.set(dx, y - 2, LAV[3]).set(dx - 1, y - 1, LAV[3]).set(dx + 1, y - 1, LAV[3]).set(dx, y, LAV[3]);
    }
  }
  // Stuhlleiste und Vertäfelung (y 148–181), Sockel (181–186)
  L(s, 0, 148, W, 3, BIRCH[3]);
  s.rect(0, Y(148), SW, 1, BIRCH[4]);
  s.rect(0, Y(151) - 1, SW, 1, BIRCH[1]);
  s.rect(0, Y(151), SW, 2, LAV[2]);
  L(s, 0, 152, W, 29, BIRCH[4]);
  for (let px = 4; px < SW; px += 52) {
    const x = px, y = Y(155), w = 44, h = Y(178) - Y(155);
    s.rect(x, y, w, h, BIRCH[3]);
    s.rect(x, y, w, 1, BIRCH[2]).rect(x, y, 1, h, BIRCH[2]);
    s.rect(x, y + h - 1, w, 1, CREAM[3]).rect(x + w - 1, y, 1, h, CREAM[3]);
    s.rect(x + 4, y + 4, w - 8, h - 8, BIRCH[4]);
  }
  L(s, 0, 181, W, 5, WOOD[2]);
  s.rect(0, Y(181), SW, 1, WOOD[3]);
  s.rect(0, Y(181) + 1, SW, 1, WOOD[4]);
  s.rect(0, Y(186) - 1, SW, 1, WOOD[1]);
}

function fenster(s, wx) {
  const x = X(wx), y = Y(73), w = X(41), h = Y(130) - Y(73);
  // Rahmen (weiß lackiert) mit Rundbogen-Oberlicht
  s.rect(x - 2, y - 2, w + 4, h + 4, CREAM[0]);
  s.rect(x, y, w, h, CREAM[3]);
  s.rect(x, y, w, 2, CREAM[4]).rect(x, y, 2, h, CREAM[4]);
  s.rect(x + w - 2, y, 2, h, CREAM[1]).rect(x, y + h - 2, w, 2, CREAM[1]);
  // Glas mit Blick
  const g = new Sprite(2 * GLAS_W, 2 * GLAS_H);
  blick(g, wx + 2, false);
  s.blit(g, X(wx + 2), Y(GLAS_Y));
  sprossen(s, wx, CREAM);
  // Glanz
  s.rect(X(wx + 2) + 3, Y(GLAS_Y) + 3, 6, 1, 'white').rect(X(wx + 2) + 3, Y(GLAS_Y) + 4, 1, 4, 'white');
  // Fensterbank
  L(s, wx - 3, 130, 47, 3, CREAM[3]);
  s.rect(X(wx - 3), Y(130), X(47), 1, CREAM[4]);
  s.rect(X(wx - 3), Y(133) - 1, X(47), 1, CREAM[1]);
  s.rect(X(wx - 2), Y(133), X(45), 2, LAV[2]);
  // Vorhänge, Stange, Schabracke
  vorhang(s, wx - 7, false);
  vorhang(s, wx + 39, true);
  s.rect(X(wx - 9), Y(70), X(59), 3, GOLD[1]);
  s.rect(X(wx - 9), Y(70), X(59), 1, GOLD[3]);
  for (const ex of [wx - 10, wx + 49]) { s.circle(X(ex) + 1, Y(70) + 1, 3, GOLD[2]); s.set(X(ex), Y(70) - 1, GOLD[4]); }
  // Schabracke: drei Bögen in Lavendel mit Goldquasten
  const sx = X(wx - 6), sw = X(53);
  s.rect(sx, Y(71), sw, 5, LIL[3]);
  s.rect(sx, Y(71), sw, 1, LIL[4]);
  for (let k = 0; k < 3; k++) {
    const bx = sx + Math.round(k * sw / 3), bw = Math.round(sw / 3);
    for (let i = 0; i <= bw; i++) {
      const d = Math.round(Math.sin((i / bw) * Math.PI) * 7);
      s.rect(bx + i, Y(71) + 5, 1, d, LIL[3]);
      s.set(bx + i, Y(71) + 5 + d, LIL[1]);
      if (d > 2) s.set(bx + i, Y(71) + 4 + d, LIL[2]);
    }
    s.rect(bx, Y(71) + 5, 1, 6, GOLD[2]).set(bx, Y(71) + 11, GOLD[1]);
  }
}

function sprossen(s, wx, R) {
  s.rect(X(wx + 2) + 35, Y(GLAS_Y), 4, X(GLAS_H), R[3]);
  s.rect(X(wx + 2) + 38, Y(GLAS_Y), 1, X(GLAS_H), R[1]);
  s.rect(X(wx + 2), Y(100), X(GLAS_W), 4, R[3]);
  s.rect(X(wx + 2), Y(100) + 3, X(GLAS_W), 1, R[1]);
}

function vorhang(s, vx, rechts) {
  // 8 logisch breit, Raffhalter bei y 107; oben voll, in der Mitte schmal, unten ausgestellt
  const x = X(vx), top = Y(72), bot = Y(132), tie = Y(107), full = 16;
  for (let y = top; y < bot; y++) {
    let wpx;
    if (y < tie) wpx = Math.round(full - (full - 9) * Math.pow((y - top) / (tie - top), 1.6));
    else wpx = Math.round(9 + (full + 2 - 9) * Math.pow((y - tie) / (bot - tie), 0.8));
    const x0 = rechts ? x + 16 - wpx : x;
    s.rect(x0, y, wpx, 1, PINK[3]);
    // Falten
    for (let f = 3; f < wpx - 1; f += 4) s.set(rechts ? x0 + wpx - 1 - f : x0 + f, y, PINK[2]);
    s.set(rechts ? x0 : x0 + wpx - 1, y, PINK[1]);
    s.set(rechts ? x0 + wpx - 1 : x0, y, PINK[4]);
  }
  // Raffhalter (Goldkordel mit Quaste)
  const tx = rechts ? x + 6 : x + 2;
  s.rect(tx, tie - 1, 9, 3, GOLD[2]).rect(tx, tie - 1, 9, 1, GOLD[3]);
  const qx = rechts ? tx + 8 : tx;
  s.rect(qx, tie + 2, 2, 6, GOLD[1]).set(qx, tie + 2, GOLD[3]);
}

function leuchter(s, cx) {
  // Kronleuchter an der Decke: Kette, Goldkörper, drei Arme mit Kerzenlampen
  const x = X(cx), y = Y(57);
  for (let i = 0; i < 12; i += 3) s.rect(x, y + i, 1, 2, GOLD[1]).set(x + 1, y + i + 1, GOLD[2]);
  s.part((p) => {
    p.rect(x - 3, y + 12, 7, 3, GOLD[2]);
    p.ellipse(x + 0.5, y + 19, 4, 4, GOLD[2]);
    p.rect(x - 14, y + 20, 29, 2, GOLD[2]);
    p.rect(x - 15, y + 16, 2, 5, GOLD[2]).rect(x + 14, y + 16, 2, 5, GOLD[2]);
    p.rect(x - 1, y + 23, 3, 4, GOLD[2]);
  }, GOLD[0]);
  s.set(x - 1, y + 17, GOLD[4]).rect(x - 13, y + 20, 26, 1, GOLD[3]);
  for (const lx of [x - 15, x, x + 14]) {
    const ly = lx === x ? y + 8 : y + 11;
    s.rect(lx - 1, ly, 4, 5, LAMP[2]).rect(lx, ly - 1, 2, 1, LAMP[3]).set(lx, ly, LAMP[4]).set(lx + 2, ly + 4, LAMP[1]);
  }
  s.set(x, y + 27, PINK[3]).set(x + 1, y + 28, PINK[2]);
}

function sterneSchild(s, cx, cy) {
  // Goldschild mit drei Sternen über der Rezeption (kein Text)
  const x = X(cx) - 26, y = Y(cy);
  s.part((p) => { p.rrect(x, y, 52, 18, GOLD[2], 3); p.rect(x + 3, y + 1, 46, 1, GOLD[3]); p.rect(x + 2, y + 15, 48, 2, GOLD[1]); }, GOLD[0]);
  s.rrect(x + 3, y + 3, 46, 11, LAV[1], 2);
  for (const sx of [x + 12, x + 26, x + 40]) stern(s, sx, y + 8, YEL);
}

function wandlampe(s, cx, cy) {
  const x = X(cx), y = Y(cy);
  s.part((p) => {
    p.rect(x - 2, y + 10, 5, 8, GOLD[2]);
    p.rect(x - 1, y + 6, 3, 4, GOLD[1]);
  }, GOLD[0]);
  s.part((p) => {
    p.poly([[x - 4, y - 2], [x + 5, y - 2], [x + 7, y + 7], [x - 6, y + 7]], LAMP[2]);
    p.rect(x - 3, y - 1, 2, 7, LAMP[3]);
  }, LAMP[0]);
  s.set(x - 2, y, LAMP[4]);
}

function palmeTopf(s, cx) {
  // Topfpalme rechts im Raum (Türkis, keine Themenfarbe)
  const x = X(cx), base = Y(186);
  s.part((p) => {
    p.poly([[x - 12, base - 22], [x + 12, base - 22], [x + 9, base], [x - 9, base]], ORANGE[2]);
    p.rect(x - 13, base - 24, 26, 4, ORANGE[2]);
  }, ORANGE[0]);
  s.rect(x - 12, base - 23, 24, 1, ORANGE[3]).rect(x - 10, base - 18, 2, 14, ORANGE[3]);
  s.rect(x + 6, base - 19, 2, 16, ORANGE[1]);
  s.rect(x - 7, base - 13, 14, 2, ORANGE[1]);
  // Stamm
  for (let i = 0; i < 40; i++) {
    const tx = x - 1 + Math.round(Math.sin(i * 0.12) * 2);
    s.rect(tx, base - 24 - i, 4, 1, WAL[2]).set(tx + 1, base - 24 - i, WAL[3]);
    if (i % 5 === 0) s.rect(tx, base - 24 - i, 4, 1, WAL[1]);
  }
  const cy = base - 66;
  const fronds = [[-26, 10], [-22, -4], [-12, -14], [0, -18], [12, -14], [22, -5], [26, 10], [-14, 14], [14, 16]];
  s.part((p) => {
    for (const [dx, dy] of fronds) {
      const n = Math.max(Math.abs(dx), Math.abs(dy));
      for (let k = 0; k <= n; k++) {
        const fx = x + 1 + Math.round(dx * k / n), fy = cy + Math.round(dy * k / n + (k * k) / (n * 2.4));
        p.rect(fx, fy, 2, 3, TEAL[2]);
        if (k > 3 && k % 3 === 0) p.set(fx + (dx > 0 ? 1 : -1), fy + 3, TEAL[2]);
      }
    }
    for (const [dx, dy] of fronds) {
      const n = Math.max(Math.abs(dx), Math.abs(dy));
      for (let k = 2; k < n; k += 2) {
        const fx = x + 1 + Math.round(dx * k / n), fy = cy + Math.round(dy * k / n + (k * k) / (n * 2.4));
        p.set(fx, fy, TEAL[3]);
      }
    }
  }, TEAL[0]);
}

function boden(s) {
  const y0 = Y(FLOOR);
  s.rect(0, y0, SW, SH - y0, BIRCH[3]);
  s.rect(0, y0, SW, 2, BIRCH[1]);
  s.rect(0, y0 + 2, SW, 1, BIRCH[4]);
  // Parkett: versetzte Stäbe
  for (let r = 0, y = y0 + 3; y < SH; r++, y += 9) {
    s.rect(0, y + 8, SW, 1, BIRCH[2]);
    for (let x = (r % 2) * 26; x < SW; x += 52) s.rect(x, y, 1, 8, BIRCH[2]);
    for (let i = 0; i < 6; i++) {
      const gx = Math.floor(hash(r * 31 + i) * SW), gy = y + 2 + (i % 3) * 2;
      s.rect(gx, gy, 5 + (i % 3) * 3, 1, i % 2 ? BIRCH[4] : BIRCH[2]);
    }
  }
  // Läufer x 22–328, y 191–214
  const lx = X(22), ly = Y(191), lw = X(306), lh = Y(214) - Y(191);
  s.rect(lx, ly, lw, lh, LIL[1]);
  s.rect(lx + 2, ly + 2, lw - 4, lh - 4, LIL[3]);
  s.rect(lx + 2, ly + 2, lw - 4, 1, LIL[4]);
  s.rect(lx + 6, ly + 6, lw - 12, 2, CREAM[3]);
  s.rect(lx + 6, ly + lh - 8, lw - 12, 2, CREAM[3]);
  s.rect(lx + 2, ly + lh - 3, lw - 4, 1, LIL[2]);
  for (let x = lx + 26; x < lx + lw - 20; x += 46) {
    const cy = ly + Math.floor(lh / 2);
    s.rect(x - 1, cy - 6, 2, 12, PINK[3]).rect(x - 6, cy - 1, 12, 2, PINK[3]);
    s.rect(x - 3, cy - 3, 6, 6, PINK[3]).rect(x - 1, cy - 1, 2, 2, YEL[3]);
    s.set(x - 9, cy, LIL[4]).set(x + 8, cy, LIL[4]);
  }
  // Fransen
  for (let y = ly + 1; y < ly + lh - 1; y += 2) {
    s.rect(lx - 4, y, 4, 1, CREAM[3]);
    s.rect(lx + lw, y, 4, 1, CREAM[3]);
  }
}

// Breite Durchgänge unter den Trägern, Kacheln mit Fischmosaik am flachen Hotelpool.
function fluegel(s) {
  for (const [a, b, farbe] of [[404, 505, SAND], [505, W, TEAL]]) {
    L(s, a, 66, b - a, 115, farbe[4]);
    for (let x = X(a); x < X(b); x += 16) {
      for (let y = Y(66); y < Y(181); y += 16) {
        s.rect(x, y, 15, 15, hash(x + 97 * y) < 0.1 ? farbe[3] : POR[3]);
        s.rect(x, y, 14, 1, POR[4]);
      }
    }
    L(s, a, 139, b - a, 4, farbe[2]);
    L(s, a, 140, b - a, 1, farbe[3]);
    L(s, a, 181, b - a, 5, farbe[1]);
  }
  for (const [a, b, n] of [[511, 85, 0], [580, 97, 1], [514, 111, 2]]) {
    const r = [ORANGE, PINK, TEAL][n], x = X(a), y = Y(b);
    s.ellipse(x + 14, y, 10, 7, r[2]);
    s.rect(x + 12, y - 6, 3, 12, r[4]).rect(x + 6, y - 3, 2, 2, r[0]);
    for (let i = 0; i < 7; i++) s.rect(x + 23 + i, y - i, 1, 2 * i + 1, r[2]);
    s.circle(x + 3, y - 8, 2, WATER[2]).circle(x, y - 14, 1, WATER[2]);
  }
}

function ortsbild() {
  const s = new Sprite(SW, SH);
  dach(s);
  decke(s);
  wand(s);
  fluegel(s);
  for (const wx of FENSTER) fenster(s, wx);
  for (const cx of [95, 176, 257, 336, 420, 487, 592]) leuchter(s, cx);
  wandlampe(s, 12, 82);
  sterneSchild(s, 118, 134);
  boden(s);
  for (const x of [159, 403, 505]) {
    L(s, x - 3, 52, 6, 93, BIRCH[2]);
    L(s, x - 2, 53, 4, 92, CREAM[3]); L(s, x - 2, 53, 1, 92, CREAM[4]);
    L(s, x - 5, 144, 10, 4, GOLD[1]); L(s, x - 5, 144, 10, 1, GOLD[3]);
    L(s, x - 5, 53, 10, 5, BIRCH[3]); L(s, x - 5, 57, 10, 1, GOLD[1]);
  }
  palmeTopf(s, 235);
  return s;
}

// Nachtglas je Fenster (78×110: Glas 74×106 plus Sprossen; Anker oben links bei (wx + 2, 75))
function fensterNacht(i) {
  const wx = FENSTER[i];
  const s = new Sprite(2 * GLAS_W, 2 * GLAS_H);
  blick(s, wx + 2, true);
  const o = new Sprite(2 * GLAS_W, 2 * GLAS_H);
  o.blit(s, 0, 0);
  // Sprossen wie am Tag (relativ zum Glas)
  o.rect(35, 0, 4, o.h, CREAM[3]).rect(38, 0, 1, o.h, CREAM[1]);
  o.rect(0, 2 * (100 - GLAS_Y), o.w, 4, CREAM[3]).rect(0, 2 * (100 - GLAS_Y) + 3, o.w, 1, CREAM[1]);
  return o;
}

// Glas der Gaube deckungsgleich mit gaube(): Spalte 0 = Gauben-x + 10, Zeile 0 = Gauben-y + 16 (Bogenscheitel);
// gezeichnet bei logisch (gx + 5, 23)
function gaubeNacht() {
  const s = new Sprite(20, 20);
  s.rect(0, 3, 20, 17, LAMP[2]);
  s.ellipse(9.5, 3, 9, 3, LAMP[2]);
  s.rect(1, 4, 7, 6, LAMP[3]).rect(1, 4, 2, 2, LAMP[4]);
  s.rect(12, 14, 7, 6, LAMP[1]).rect(13, 15, 5, 2, PINK[3]);
  s.rect(9, 0, 2, 20, CREAM[2]).rect(0, 11, 20, 2, CREAM[2]);
  return s;
}

// ------------------------------------------------------------------------------------------- Dinge
function eingang() {
  const s = new Sprite(40, 64);
  // Zarge
  s.part((p) => p.rect(2, 10, 36, 54, WAL[2]).rect(2, 10, 2, 54, WAL[3]), WAL[0]);
  // Tür: Glas oben (Rundbogen), Kassette unten
  s.part((p) => {
    p.rect(6, 14, 28, 49, WAL[3]);
    p.rect(6, 14, 1, 49, WAL[4]).rect(33, 14, 1, 49, WAL[2]);
  }, null);
  s.rect(9, 20, 22, 20, WAL[1]);
  s.rect(10, 21, 20, 19, GLAS[2]);
  s.ellipse(19.5, 21, 10, 4, WAL[1]);
  s.ellipse(19.5, 21, 9, 3, GLAS[2]);
  s.rect(11, 20, 4, 1, 'white').rect(11, 21, 1, 5, 'white');
  s.rect(19, 18, 2, 22, WAL[2]);
  stern(s, 25, 31, GOLD);
  s.rect(9, 44, 22, 15, WAL[2]);
  s.rect(10, 45, 20, 13, WAL[3]).rect(10, 45, 20, 1, WAL[4]).rect(10, 57, 20, 1, WAL[1]);
  // Messing-Türgriff
  s.part((p) => p.rect(28, 38, 3, 10, GOLD[2]).set(28, 38, GOLD[4]), GOLD[0]);
  // Schwelle
  s.rect(2, 62, 36, 2, STONE[2]);
  // Markise mit Bogenkante
  s.part((p) => {
    p.rect(0, 2, 40, 8, LIL[2]);
    for (let x = 0; x < 40; x += 8) p.rect(x, 2, 4, 8, CREAM[3]);
    for (let x = 0; x < 40; x += 8) { p.ellipse(x + 3.5, 10, 4, 2, x % 16 ? CREAM[3] : LIL[2]); }
    p.rect(0, 2, 40, 1, LIL[3]);
  }, LIL[0]);
  return s;
}

function koffer(p) {
  const R = [PINK, BLUE, TEAL][p];
  const s = new Sprite(64, 66);
  // Griff
  s.part((q) => {
    q.rrect(22, 1, 20, 9, WAL[2], 3);
    q.rect(26, 4, 12, 6, null);
    q.rect(23, 2, 18, 1, WAL[3]);
  }, WAL[0]);
  // Korpus (Hartschale)
  s.part((q) => {
    q.rrect(4, 10, 56, 52, R[2], 5);
    q.shadeShape(R[2], R, { depth: 2, highlight: 1 });
    for (let y = 18; y < 58; y += 8) q.rect(8, y, 48, 1, R[3]);
    q.rect(4, 34, 56, 2, R[1]);
  }, R[0]);
  // Riemen mit Schnallen
  for (const sx of [14, 44]) {
    s.part((q) => {
      q.rect(sx, 10, 6, 52, WAL[2]);
      q.rect(sx, 10, 1, 52, WAL[3]);
      q.rect(sx - 1, 28, 8, 6, GOLD[2]).rect(sx + 1, 30, 4, 2, WAL[1]).set(sx - 1, 28, GOLD[4]);
    }, WAL[0]);
  }
  // Ecken und Rollen
  for (const [cx, cy] of [[5, 11], [54, 11], [5, 56], [54, 56]]) s.rect(cx, cy, 5, 5, GOLD[2]).set(cx, cy, GOLD[4]);
  for (const wx of [9, 49]) { s.circle(wx + 2.5, 63, 2.5, RAMPS.charcoal[2]); s.set(wx + 1, 62, RAMPS.charcoal[4]); }
  if (p === 0) {
    // kleines Herz
    s.rect(27, 44, 4, 3, PINK[4]).rect(33, 44, 4, 3, PINK[4]).rect(27, 46, 10, 3, PINK[4]).rect(29, 49, 6, 2, PINK[4]).rect(31, 51, 2, 1, PINK[4]);
  } else if (p === 1) {
    // Reiseaufkleber: Etikett mit Herz und eine Sonne
    s.part((q) => { q.rrect(23, 14, 18, 14, LAMP[2], 2); q.rect(24, 15, 16, 1, LAMP[3]); }, YEL[0]);
    s.rect(28, 18, 3, 2, RED[2]).rect(33, 18, 3, 2, RED[2]).rect(28, 20, 8, 2, RED[2]).rect(30, 22, 4, 2, RED[2]);
    s.part((q) => { q.circle(31.5, 47, 6, YEL[2]); q.circle(30.5, 46, 3, YEL[3]); }, YEL[0]);
  } else {
    // Kofferanhänger am Griff
    s.line(38, 9, 46, 16, CREAM[0]);
    s.part((q) => { q.rrect(42, 15, 12, 16, CREAM[3], 2); q.rect(44, 22, 8, 2, RAMPS.green[2]); q.rect(44, 26, 6, 1, RAMPS.green[1]); }, CREAM[0]);
    s.circle(48, 18, 1, CREAM[0]);
    s.part((q) => { q.rect(24, 44, 14, 9, ORANGE[3]); q.rect(26, 46, 10, 2, ORANGE[1]); }, ORANGE[0]);
  }
  return s;
}

function rezeption(sel) {
  const s = new Sprite(130, 72);
  // Schlüsselbrett auf der Theke
  s.part((q) => {
    q.rect(18, 4, 58, 36, WAL[2]);
    q.rect(18, 4, 58, 2, WAL[3]);
    q.rect(22, 8, 50, 30, BIRCH[4]);
    q.rect(22, 8, 50, 1, BIRCH[3]);
  }, WAL[0]);
  s.rect(22, 36, 50, 2, BIRCH[2]);
  const keyCols = [FARBEN[0], FARBEN[1], FARBEN[2]];
  for (let i = 0; i < 3; i++) {
    const x0 = 23 + i * 16, bg = i === sel ? LAMP[4] : BIRCH[4];
    if (i === sel) {
      s.rect(x0, 9, 16, 27, LAMP[3]);
      s.rect(x0 + 1, 10, 14, 25, LAMP[4]);
    }
    s.rect(x0 + 5, 10, 2, 3, GOLD[0]);                       // Haken
    // Schlüssel: Ring oben, Schaft, Bart rechts
    s.part((q) => {
      q.circle(x0 + 5.5, 15.5, 3.2, GOLD[2]);
      q.rect(x0 + 5, 18, 2, 12, GOLD[2]);
      q.rect(x0 + 7, 24, 3, 2, GOLD[2]).rect(x0 + 7, 27, 2, 2, GOLD[2]);
      q.set(x0 + 4, 13, GOLD[4]).rect(x0 + 5, 19, 1, 9, GOLD[3]);
    }, GOLD[0]);
    s.rect(x0 + 5, 15, 2, 2, bg);
    // Anhänger in der Zimmerfarbe, am Ring eingehängt
    const R = keyCols[i];
    s.set(x0 + 9, 15, GOLD[0]);
    s.part((q) => { q.rrect(x0 + 9, 16, 6, 11, R[2], 2); q.rect(x0 + 10, 17, 4, 1, R[3]); q.rect(x0 + 10, 25, 4, 1, R[1]); q.set(x0 + 11, 19, 'white'); }, R[0]);
    if (i === sel) { s.rect(x0 + 2, 36, 12, 2, YEL[2]); s.sparkle(x0 + 13, 12, 'white', 1, LAMP[2]); }
  }
  // Theke
  s.part((q) => {
    q.rect(2, 44, 126, 22, LIL[2]);
    q.rect(2, 44, 126, 2, LIL[3]);
    for (let px = 8; px < 120; px += 30) {
      q.rect(px, 49, 24, 13, LIL[1]);
      q.rect(px + 1, 50, 22, 11, LIL[3]);
      q.rect(px + 2, 51, 20, 9, LIL[2]);
    }
  }, LIL[0]);
  s.rect(2, 47, 126, 1, GOLD[3]);
  stern(s, 65, 55, GOLD);
  s.part((q) => { q.rect(2, 64, 126, 7, WAL[2]); q.rect(2, 64, 126, 1, WAL[3]); }, WAL[0]);
  // Platte
  s.part((q) => {
    q.rect(0, 38, 130, 7, WOOD[2]);
    q.rect(0, 38, 130, 2, WOOD[3]);
    q.rect(0, 44, 130, 1, WOOD[1]);
    q.set(2, 38, WOOD[4]).set(3, 38, WOOD[4]);
  }, WOOD[0]);
  // Glocke
  s.part((q) => {
    q.rect(90, 34, 22, 3, GOLD[1]);
    q.shadeEllipse(101, 33, 9, 8, GOLD);
    q.rect(91, 33, 20, 3, GOLD[1]);
    q.rect(100, 22, 3, 4, GOLD[2]);
    q.rect(99, 21, 5, 2, GOLD[3]);
  }, GOLD[0]);
  s.rect(90, 36, 22, 1, GOLD[0]);
  s.sparkle(97, 28, 'white', 1, GOLD[4]);
  // Blume in der Vase
  s.part((q) => { q.rrect(116, 28, 9, 10, GLAS[3], 2); q.rect(117, 33, 7, 4, GLAS[2]); }, GLAS[0]);
  s.part((q) => { q.rect(119, 16, 2, 13, TEAL[2]); q.rect(121, 20, 3, 2, TEAL[3]); q.rect(116, 22, 3, 2, TEAL[3]); }, TEAL[0]);
  s.part((q) => { q.circle(120, 13, 4, PINK[2]); q.circle(120, 13, 1.5, YEL[3]); q.set(118, 11, PINK[4]); }, PINK[0]);
  return s;
}

// Zeichen auf dem Zimmerschild je Farbe: Herz, Welle, Stern, Mond, Blume
function zeichen(s, k, x, y, c, c2) {
  if (k === 0) s.rect(x - 4, y - 3, 3, 3, c).rect(x + 1, y - 3, 3, 3, c).rect(x - 4, y - 1, 8, 2, c).rect(x - 3, y + 1, 6, 1, c).rect(x - 2, y + 2, 4, 1, c).rect(x - 1, y + 3, 2, 1, c);
  else if (k === 1) { for (let i = 0; i < 10; i++) { const yy = y + Math.round(Math.sin(i * 0.9) * 1.5); s.set(x - 5 + i, yy - 1, c).set(x - 5 + i, yy + 2, c2); } }
  else if (k === 2) stern(s, x, y, [c, c, c, c, c]);
  else if (k === 3) { s.circle(x, y, 4, c); s.circle(x + 2, y - 2, 3.5, c2); }
  else { for (const [dx, dy] of [[0, -3], [3, 0], [0, 3], [-3, 0]]) s.circle(x + dx, y + dy, 1.8, c); s.circle(x, y, 1.5, c2); }
}

function zimmer(k) {
  const R = FARBEN[k];
  const s = new Sprite(120, 106);
  // Wandstück mit Streifen
  s.part((q) => {
    q.rect(0, 2, 120, 104, R[4]);
    for (let x = 6; x < 120; x += 12) q.rect(x, 8, 4, 90, R[3]);
    q.rect(0, 2, 120, 6, CREAM[3]);
    q.rect(0, 6, 120, 2, GOLD[2]);
    q.rect(0, 96, 120, 10, R[1]);
    q.rect(0, 96, 120, 2, R[2]);
  }, 'ink');
  // Türzarge und Tür
  s.part((q) => {
    q.rect(32, 12, 62, 94, CREAM[3]);
    q.rect(32, 12, 62, 2, CREAM[4]);
    q.rect(92, 14, 2, 92, CREAM[1]);
  }, CREAM[0]);
  s.part((q) => {
    q.rect(37, 17, 52, 89, R[2]);
    q.rect(37, 17, 52, 2, R[3]).rect(37, 17, 2, 89, R[3]);
    q.rect(87, 17, 2, 89, R[1]);
    // Fenster mit Gardine
    q.rect(46, 26, 34, 26, R[1]);
    q.rect(48, 28, 30, 22, GLAS[2]);
    q.rect(48, 28, 30, 6, CREAM[3]).rect(48, 34, 4, 16, CREAM[3]).rect(74, 34, 4, 16, CREAM[3]);
    q.rect(52, 29, 22, 1, CREAM[4]);
    q.set(54, 38, 'white').rect(54, 39, 1, 3, 'white');
    // Kassetten
    for (const [px, py] of [[44, 60], [66, 60], [44, 84], [66, 84]]) {
      q.rect(px, py, 16, 18, R[1]); q.rect(px + 1, py + 1, 14, 16, R[3]); q.rect(px + 2, py + 2, 12, 14, R[2]);
    }
  }, R[0]);
  // Schild mit Zeichen
  s.part((q) => { q.ellipse(63, 7, 11, 6, GOLD[2]); q.ellipse(62, 6, 8, 4, GOLD[3]); }, GOLD[0]);
  s.ellipse(63, 7, 7, 3.5, CREAM[4]);
  zeichen(s, k, 63, 7, R[1], k === 3 ? CREAM[4] : R[3]);
  // Knauf und Türanhänger mit Mond
  s.part((q) => q.circle(80, 71, 2.5, GOLD[2]).set(79, 70, GOLD[4]), GOLD[0]);
  s.line(80, 73, 77, 77, CREAM[0]);
  s.line(80, 73, 83, 77, CREAM[0]);
  s.part((q) => {
    q.rrect(73, 77, 14, 16, CREAM[3], 2);
    q.circle(80, 85, 4, YEL[2]);
    q.circle(82, 83, 3.5, CREAM[3]);
  }, CREAM[0]);
  // Wandlampen links und rechts
  for (const lx of [16, 106]) {
    s.part((q) => { q.rect(lx - 1, 46, 3, 8, GOLD[2]); q.rect(lx - 3, 52, 7, 2, GOLD[1]); }, GOLD[0]);
    s.part((q) => { q.poly([[lx - 4, 32], [lx + 5, 32], [lx + 6, 44], [lx - 5, 44]], LAMP[2]); q.rect(lx - 3, 33, 2, 10, LAMP[3]); }, LAMP[0]);
    s.set(lx - 2, 34, LAMP[4]);
  }
  // Pflanze links unten
  s.part((q) => { q.poly([[6, 84], [24, 84], [22, 96], [8, 96]], ORANGE[2]); q.rect(6, 84, 18, 2, ORANGE[3]); }, ORANGE[0]);
  s.part((q) => {
    for (const [dx, dy, l] of [[-6, -10, 10], [0, -14, 13], [6, -10, 10], [-9, -4, 7], [9, -4, 7]]) {
      for (let i = 0; i <= l; i++) q.rect(15 + Math.round(dx * i / l), 83 + Math.round(dy * i / l), 2, 2, TEAL[2]);
    }
  }, TEAL[0]);
  // Fußmatte
  s.part((q) => { q.rect(40, 101, 46, 4, R[1]); q.rect(42, 102, 42, 1, R[3]); }, R[0]);
  return s;
}

function bett(k) {
  const R = FARBEN[k];
  const s = new Sprite(144, 60);
  // Bettgestell
  s.part((q) => {
    q.rect(20, 50, 124, 6, WOOD[2]);
    q.rect(20, 50, 124, 1, WOOD[3]);
    q.rect(24, 56, 6, 4, WOOD[1]).rect(136, 56, 6, 4, WOOD[1]);
  }, WOOD[0]);
  // Matratze mit Laken (Seitenansicht)
  s.part((q) => { q.rrect(22, 36, 121, 15, CREAM[3], 2); q.rect(23, 36, 118, 1, CREAM[4]); q.rect(22, 47, 121, 3, CREAM[1]); }, CREAM[0]);
  // Zwei Kissen direkt an den beiden Schlafplätzen (x = 21 und 49).
  for (const x of [42, 98]) s.part((q) => {
    q.ellipse(x, 27, 16, 9, POR[3]);
    q.rect(x - 14, 27, 29, 10, POR[3]);
    q.rect(x - 12, 36, 25, 2, POR[1]);
    q.ellipse(x, 33, 13, 4, POR[2]);
    q.rect(x - 9, 20, 6, 1, 'white').rect(x - 11, 21, 3, 1, 'white');
    q.set(x, 18, POR[1]).set(x + 1, 19, POR[1]);
  }, POR[0]);
  // Decke (gesteppt) bis über das Fußende, Laken oben umgeschlagen
  s.part((q) => {
    q.rect(58, 30, 82, 20, R[2]);
    q.rrect(134, 30, 10, 26, R[2], 2);
    q.rect(58, 30, 86, 2, R[3]);
    q.rect(58, 47, 82, 3, R[1]);
    q.rect(140, 32, 3, 22, R[1]);
    for (let i = 0; i < 8; i++) {
      for (let t = 0; t < 7; t++) {
        q.set(62 + i * 10 + t, 36 + t, R[3]);
        q.set(62 + i * 10 + t, 42 - t, R[3]);
      }
    }
  }, R[0]);
  s.part((q) => { q.rect(54, 30, 10, 18, CREAM[3]); q.rect(54, 30, 10, 2, CREAM[4]); q.rect(62, 32, 2, 16, CREAM[1]); }, CREAM[0]);
  // Betthupferl: kleines Herz in Goldpapier auf der Decke
  s.part((q) => { q.rect(96, 32, 3, 2, RED[2]).rect(100, 32, 3, 2, RED[2]).rect(96, 34, 7, 2, RED[2]).rect(97, 36, 5, 1, RED[2]).rect(98, 37, 3, 1, RED[2]); q.set(97, 32, RED[4]); }, RED[0]);
  // Kopfteil gepolstert
  s.part((q) => {
    q.rrect(0, 0, 26, 56, WAL[2], 4);
    q.rect(1, 2, 2, 52, WAL[3]);
  }, WAL[0]);
  s.part((q) => {
    q.rrect(4, 6, 18, 40, R[2], 3);
    q.shadeShape(R[2], R, { depth: 1, highlight: 1 });
    for (const [bx, by] of [[9, 14], [16, 14], [12, 24], [9, 34], [16, 34]]) q.set(bx, by, R[0]).set(bx + 1, by, R[1]).set(bx, by + 1, R[4]);
  }, R[0]);
  s.rect(2, 56, 6, 4, WAL[1]);
  return s;
}

// Familienfrühstück mit vier Gedecken. Das Speisenangebot wechselt beim Antippen.
function fruehstueck(n) {
  const s = new Sprite(176, 60), fruit = [RED, ORANGE, TEAL][n];
  for (let i = 0; i < 4; i++) {
    const x = 4 + 44 * i;
    s.part((p) => {
      p.rrect(x, 6, 35, 38, WOOD[2], 4).rrect(x + 3, 9, 29, 27, PINK[3], 3);
      p.rect(x + 4, 43, 4, 16, WOOD[1]).rect(x + 27, 43, 4, 16, WOOD[1]);
    }, WOOD[0]);
    s.rect(x + 3, 10, 28, 1, PINK[4]);
    s.rect(x + 16, 14, 3, 3, PINK[1]);
  }
  s.part((p) => {
    p.rect(9, 33, 6, 26, WAL[2]).rect(160, 33, 6, 26, WAL[2]);
    p.rrect(1, 27, 174, 13, CREAM[3], 2).rect(2, 27, 172, 2, CREAM[4]);
    for (let x = 4; x < 171; x += 10) p.rect(x, 30, 5, 10, PINK[3]);
    p.rect(2, 35, 172, 4, PINK[3]);
    for (let x = 4; x < 171; x += 10) p.rect(x, 35, 5, 4, PINK[2]);
  }, WAL[0]);
  for (let i = 0; i < 4; i++) {
    const x = 4 + 44 * i;
    s.part((p) => {
      p.ellipse(x + 11, 25, 10, 2, POR[3]);
      if (n === 0) p.ellipse(x + 11, 22, 7, 3, SAND[2]).rect(x + 10, 19, 2, 6, SAND[4]);
      else if (n === 1) p.ellipse(x + 11, 23, 7, 3, POR[4]).circle(x + 11, 22, 3, YEL[2]);
      else p.circle(x + 10, 21, 4, RED[2]).rect(x + 10, 16, 4, 2, TEAL[2]);
    }, WAL[0]);
    s.part((p) => {
      p.rrect(x + 25, 16, 9, 11, GLAS[3], 1).rect(x + 26, 19, 7, 7, fruit[2]);
      p.rect(x + 26, 19, 1, 6, fruit[4]).rect(x + 30, 11, 2, 9, fruit[1]);
    }, GLAS[0]);
  }
  return s;
}

function pool() {
  const s = new Sprite(202, 68);
  s.part((p) => {
    p.rrect(1, 40, 200, 26, WATER[2], 4).rect(3, 42, 196, 3, WATER[4]);
    p.rect(4, 45, 193, 6, WATER[3]).rect(4, 53, 193, 11, WATER[1]);
    for (let x = 6; x < 194; x += 10) p.rect(x, 54, 9, 10, x % 20 < 10 ? TEAL[3] : POR[3]);
    p.rrect(1, 50, 200, 5, POR[3], 2).rect(3, 50, 195, 1, POR[4]);
    p.rect(5, 64, 190, 2, STEEL[2]);
  }, WATER[0]);
  for (const x of [7, 25]) {
    s.part((p) => {
      p.rrect(x, 16, 5, 51, STEEL[2], 2).rect(x + 1, 18, 1, 47, STEEL[4]);
      p.rrect(x, 15, 10, 5, STEEL[2], 2).rect(x + 2, 16, 6, 1, STEEL[4]);
      p.rect(x + 6, 19, 4, 21, STEEL[2]);
    }, STEEL[0]);
  }
  for (const y of [42, 51, 60]) s.rect(12, y, 13, 4, STEEL[1]).rect(12, y, 13, 2, STEEL[4]);
  return s;
}

function strandball() {
  const s = new Sprite(16, 16);
  s.part((p) => {
    p.circle(7.5, 7.5, 6.5, YEL[2]);
    p.ellipse(7.5, 7.5, 3.5, 6.5, PINK[2]);
    p.rect(5, 3, 3, 2, POR[4]);
  }, ORANGE[0]);
  return s;
}

// Ortssymbol 14×14: Hotel mit Lavendeldach, Stern, Fenstern und Tür
function symbol() {
  const s = new Sprite(14, 14);
  s.ascii([
    '......yy......',
    '.....yyyy.....',
    '..oooooooooo..',
    '.oLlLlLlLlLlo.',
    'oLlLlLlLlLlLlo',
    'occcccccccccco',
    'occbbcbbcbbcco',
    'occggcggcggcco',
    'occcccccccccco',
    'occbbcwwcbbcco',
    'occggcwwcggcco',
    'occcccwwccccco',
    'oooooooooooooo',
    '..............',
  ], { y: GOLD[2], o: LIL[0], L: LIL[3], l: LIL[2], c: CREAM[2], b: GLAS[2], g: BLUE[2], w: WAL[2] });
  return s;
}

// ------------------------------------------------------------------------------------------- Blatt
const sheet = new SheetBuilder('ort-hotel');
sheet.add(ORT, ortsbild());
sheet.add(ORT + '.anbau.nacht', fensterNacht(4), { pivot: { x: 0, y: 0 } });
sheet.add(ORT + '.pool', pool(), { logical: [101, 34] });
sheet.add(ORT + '.ball', strandball());
for (let i = 0; i < 3; i++) sheet.add(ORT + '.fruehstueck.' + i, fruehstueck(i), { logical: [88, 30] });
for (let i = 0; i < 4; i++) sheet.add(ORT + '.fenster' + (i + 1) + '.nacht', fensterNacht(i), { pivot: { x: 0, y: 0 } });
sheet.add(ORT + '.gaube.nacht', gaubeNacht(), { pivot: { x: 0, y: 0 } });
sheet.add(ORT + '.eingang', eingang(), { logical: [20, 32] });
for (let p = 0; p < 3; p++) {
  const gross = koffer(p), klein = new Sprite(46, 46);
  for (let y = 0; y < 46; y++) for (let x = 0; x < 46; x++)
    klein.set(x, y, gross.get(Math.round(x * 63 / 45), Math.round(y * 65 / 45)));
  sheet.add(ORT + '.koffer.' + ['rosa', 'blau', 'tuerkis'][p], klein, { logical: [23, 23] });
}
for (let p = 0; p < 3; p++) sheet.add(ORT + '.rezeption.' + FNAME[p], rezeption(p), { logical: [65, 36] });
for (let k = 0; k < 5; k++) sheet.add(ORT + '.zimmer.' + FNAME[k], zimmer(k), { logical: [60, 53] });
for (let k = 0; k < 5; k++) sheet.add(ORT + '.bett.' + FNAME[k], bett(k), { logical: [72, 30] });
sheet.add('ui.ort.freizeitorte:hotel', symbol(), { logical: [7, 7] });
const out = sheet.write(artDir(import.meta.url));
console.log('ort-hotel:', out.png, out.size ? out.size.w + '×' + out.size.h : '');
if (process.argv.includes('--vorschau')) console.log(sheet.preview());
