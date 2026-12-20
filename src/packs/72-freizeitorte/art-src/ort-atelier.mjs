// Atelier (Pack 72-freizeitorte, Ort 'freizeitorte:atelier') in HD: Blatt art/ort-atelier.png + .json.
// Start: node src/packs/72-freizeitorte/art-src/ort-atelier.mjs
// Danach node src/packs/72-freizeitorte/art-src/freizeitorte.mjs (lässt das Ortssymbol weg, das hier steht).
//
// Bestand (Frame → Herkunft in 72-freizeitorte.js). Alle Frames außer dem Ortssymbol beginnen mit
// 'ort.freizeitorte:atelier', damit der Bau sie auf die Ortsseite legt (lädt mit dem Ort, nicht in Phase 1).
//   ort.freizeitorte:atelier        700×528  indoorBackdrop('atelier'): Decke mit Balken, drei breite Atelierfenster
//                                   (Blick über Dächer und Baumkronen), Regal mit Farbtöpfen, Pinselbecher und
//                                   Pflanze, Bilder an der Wäscheleine, Pinnwand mit Postkarten, Holzdielen mit
//                                   Farbklecksen, Malerplane, Leinwände an der Wand, Hängelampen. Zusatz: Sheddach mit
//                                   Oberlichtern, Schornstein und Wetterfahne über der Schnittkante. Himmel
//                                   durchsichtig (L.sky). Pixel (0, 0) = logisch (0, −48). Themenfarbe nur die
//                                   Baumkronen im Fensterblick (RAMPS.leaf: färben sich mit der Jahreszeit).
//   ….fenster1..3.nacht   140×70    backdropDyn nachts (PS.Cal.daylight < 0,5): Fensterglas mit Nachtblick (Mond,
//                                   Sterne, erleuchtete Fenster in den Dächern). Anker oben links = (36+109i, 68).
//   ….eingang             40×64     station 'eingang' (door): türkise Ateliertür mit Bullauge, Farbtupfern, Schild.
//   ….staffelei.<farbe>   124×112   station 'staffelei' (phase 0–4 = palette): Staffelei mit Bild (Haus, Boot,
//                                   Sonnenblumen, Ballon, Schloss) in der Farbe des Zustands.
//   ….malkasten           34×32     station 'malkasten': offener Malkasten mit sechs Farben und Pinsel.
//   ….toepfern.<stufe>    120×80    station 'toepfern' (phase 0–2): Werkbank, Töpferscheibe, Vase roh / gelb
//                                   glasiert / blau mit weißen Streifen; Schwamm, Wassereimer.
//   ….ausstellung         232×136   station 'ausstellung': Ausstellungswand mit drei leeren Rahmen, Strahlern und
//                                   Rosetten (Herz, Stern, Herz). Die Bilder legt der Code darüber (overlay).
//   ….bild.<motiv>        48×40     overlay der Ausstellung ohne eigene Bilder: haus, boot, sonne, ballon, schloss
//                                   (dieselben Motive wie die Staffelei), Anker oben links.
//   ui.ort.freizeitorte:atelier 14×14 Ortssymbol: Malpalette mit Farben und Pinsel.
// Bleibt Code: eigene Bilder aus dem Basteln-Pack in der Ausstellung (Läufe, zwischengespeichert), Nacht-Abdunkeln.
import { Sprite, RAMPS } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const ORT = 'ort.freizeitorte:atelier';
const W = 350, FLOOR = 186, TOP = 48, MAX_H = 264;
const SW = 2 * W, SH = 2 * MAX_H;
const X = (lx) => Math.round(2 * lx);
const Y = (ly) => Math.round(2 * (ly + TOP));
const L = (s, x, y, w, h, c) => s.rect(X(x), Y(y), Math.round(2 * w), Math.round(2 * h), c);

const BIRCH = RAMPS.birch, WOOD = RAMPS.wood, WAL = RAMPS.walnut, GOLD = RAMPS.gold, CREAM = RAMPS.cream;
const STONE = RAMPS.stone, GLAS = RAMPS.glass, SAND = RAMPS.sand, TEAL = RAMPS.teal, LAMP = RAMPS.lamp;
const NIGHT = RAMPS.night, YEL = RAMPS.yellow, ORANGE = RAMPS.orange, BLUE = RAMPS.blue, RED = RAMPS.red;
const PINK = RAMPS.pink, LIL = RAMPS.lilac, BRICK = RAMPS.brick, STEEL = RAMPS.steel, CHAR = RAMPS.charcoal;
const LEAF = RAMPS.leaf, GREEN = RAMPS.green, SKY = RAMPS.sky, WATER = RAMPS.water, POR = RAMPS.porcelain;
const SOIL = RAMPS.soil;
const FARBEN = [PINK, TEAL, YEL, BLUE, LIL];
const FNAME = ['rosa', 'tuerkis', 'gelb', 'blau', 'lila'];
const MOTIVE = ['haus', 'boot', 'sonne', 'ballon', 'schloss'];

const hash = (n) => {
  let h = (n * 374761393 + 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// Fenster (72-freizeitorte.js): x = 34 + 109i, y 66, 72×37; Glas innen x+2 … x+70, y 68 … 101
const FENSTER = [0, 1, 2].map((i) => 34 + i * 109);
const GLAS_Y = 68, GLAS_H = 33, GLAS_W = 68;

// ------------------------------------------------------------------------------------------- Fensterblick
function blick(s, x0, nacht) {
  const w = s.w, h = s.h;
  const gx = (lx) => Math.round(2 * (lx - x0));
  const sky = nacht ? [NIGHT[1], NIGHT[2]] : [GLAS[2], GLAS[3]];
  s.rect(0, 0, w, h, sky[0]);
  s.rect(0, 26, w, h - 26, sky[1]);
  s.dither(0, 25, w, 2, sky[1], { only: sky[0] });
  if (nacht) {
    for (let i = 0; i < 40; i++) {
      const x = gx(hash(i + 21) * W), y = Math.floor(hash(i + 55) * 34);
      if (x < 1 || x >= w - 1) continue;
      if (i % 6 === 0) s.sparkle(x, y, YEL[4], 1, NIGHT[4]); else s.set(x, y, i % 2 ? CREAM[3] : YEL[4]);
    }
    const mx = gx(170), my = 13;
    if (mx > -10 && mx < w + 10) { s.circle(mx, my, 7, YEL[4]); s.circle(mx + 4, my - 3, 6, NIGHT[1]); }
  } else {
    for (const [cx, cy, cw] of [[50, 8, 20], [120, 16, 14], [200, 6, 22], [300, 14, 16]]) {
      const x = gx(cx);
      s.rect(x, cy + 3, 2 * cw, 5, CREAM[4]).rect(x + 5, cy, 2 * cw - 14, 3, CREAM[4]).rect(x + 2, cy + 8, 2 * cw - 4, 1, CREAM[1]);
    }
    for (const [vx, vy] of [[80, 20], [86, 24], [262, 18]]) {
      const x = gx(vx);
      s.set(x, vy, STEEL[1]).set(x + 1, vy + 1, STEEL[1]).set(x + 2, vy, STEEL[1]).set(x + 3, vy + 1, STEEL[1]).set(x + 4, vy, STEEL[1]);
    }
  }
  // Dächer der Stadt (Giebel, Ziegel in Ziegelrot, Wände creme); nachts mit warmen Fenstern
  const roofs = [[10, 30], [42, 24], [78, 34], [110, 26], [150, 32], [186, 22], [222, 30], [262, 26], [296, 34], [330, 28]];
  for (let i = 0; i < roofs.length; i++) {
    const [rx, rh] = roofs[i];
    const x = gx(rx), bw = 44 + (i % 3) * 8, top = h - rh;
    const wall = nacht ? NIGHT[2] : (i % 2 ? CREAM[2] : SAND[4]);
    const roof = nacht ? NIGHT[1] : (i % 3 === 1 ? ORANGE[3] : BRICK[3]);
    s.rect(x, top + 12, bw, h - top - 12, wall);
    s.poly([[x - 3, top + 13], [x + bw / 2, top], [x + bw + 3, top + 13]], roof);
    s.line(x - 3, top + 13, x + bw / 2, top, nacht ? NIGHT[0] : BRICK[2]);
    for (let k = 0; k < 2; k++) {
      const wx = x + 8 + k * (bw - 22), wy = top + 18;
      s.rect(wx, wy, 6, 7, nacht ? (hash(i * 3 + k) < 0.6 ? LAMP[2] : NIGHT[1]) : GLAS[1]);
    }
    if (i % 4 === 2) s.rect(x + bw - 12, top - 2, 5, 8, nacht ? NIGHT[0] : BRICK[2]);
  }
  // Baumkronen vorn (Themenfarbe Laub; nachts dunkel)
  for (let i = 0; i < 12; i++) {
    const cx = gx(i * 31 + 8), cy = h - 6 - (i % 3) * 3, r = 9 + (i % 2) * 3;
    if (nacht) { s.ellipse(cx, cy, r, r - 2, NIGHT[0]); continue; }
    s.ellipse(cx, cy, r, r - 2, LEAF[2]);
    s.ellipse(cx - 2, cy - 3, r - 4, r - 5, LEAF[3]);
    s.set(cx - 4, cy - 5, LEAF[4]).set(cx + 3, cy + 2, LEAF[1]);
  }
}

// ------------------------------------------------------------------------------------------- Dach
function dach(s) {
  // Niedriges Sheddach (y 18–38), damit darüber Himmel mit Sonne und Mond bleibt: vier Zähne, senkrechte
  // Oberlichter (Glas, links) und schräge Ziegelflächen
  const y0 = Y(18), y1 = Y(38), n = 4, tw = SW / n;
  for (let i = 0; i < n; i++) {
    const x0 = Math.round(i * tw), x1 = Math.round((i + 1) * tw);
    const gw = 22;
    for (let y = y0; y < y1; y++) {
      const t = (y - y0) / (y1 - y0);
      const xl = x0 + gw + 1, xr = Math.round(x0 + gw + 1 + (x1 - x0 - gw - 1) * t);
      if (xr > xl) s.rect(xl, y, xr - xl, 1, BRICK[3]);
    }
    for (let y = y0 + 3; y < y1; y += 5) {
      const t = (y - y0) / (y1 - y0), xr = Math.round(x0 + gw + 1 + (x1 - x0 - gw - 1) * t);
      s.rect(x0 + gw + 1, y, Math.max(0, xr - x0 - gw - 3), 1, BRICK[2]);
      for (let x = x0 + gw + 4 + ((y / 5) % 2) * 4; x < xr - 3; x += 9) s.set(x, y - 1, BRICK[2]).set(x + 1, y - 3, BRICK[4]);
    }
    s.line(x0 + gw + 1, y0, x1, y1 - 1, BRICK[1]);
    s.line(x0 + gw + 1, y0 + 1, x1 - 1, y1 - 1, BRICK[4]);
    // Oberlicht: Stahlrahmen, Glas mit Sprossen
    s.rect(x0, y0 - 2, gw + 2, y1 - y0 + 2, STEEL[1]);
    s.rect(x0 + 2, y0, gw - 2, y1 - y0, GLAS[2]);
    s.rect(x0 + 2, y0 + 19, gw - 2, 2, STEEL[2]);
    s.rect(x0 + 11, y0, 2, y1 - y0, STEEL[2]);
    s.rect(x0 + 3, y0 + 2, 2, 8, 'white').set(x0 + 5, y0 + 2, 'white');
    s.rect(x0, y0 - 4, gw + 4, 3, STEEL[0]);
  }
  // Schornstein rechts und Wetterfahne (Pinsel mit roter Fahne) auf dem zweiten Oberlicht
  const cx = X(318);
  s.part((p) => { p.rect(cx, Y(6), 18, Y(30) - Y(6), BRICK[2]); p.rect(cx - 2, Y(4), 22, 6, BRICK[1]); }, BRICK[0]);
  for (let y = Y(6) + 4; y < Y(30); y += 6) { s.rect(cx + 1, y, 16, 1, BRICK[1]); s.set(cx + 6 + (y % 12 ? 0 : 5), y - 3, BRICK[1]); }
  s.rect(cx + 1, Y(6), 2, Y(30) - Y(6), BRICK[3]);
  const vx = X(93);
  s.rect(vx, Y(5), 2, Y(18) - Y(5) - 4, STEEL[2]);
  s.circle(vx + 0.5, Y(5) - 1, 2, GOLD[2]);
  s.part((p) => {
    p.rect(vx - 14, Y(9), 12, 3, WOOD[2]);
    p.rect(vx - 2, Y(9) - 1, 6, 5, STEEL[2]);
    p.poly([[vx + 4, Y(9) - 2], [vx + 16, Y(9) + 1], [vx + 4, Y(9) + 5]], RED[2]);
    p.set(vx + 14, Y(9) + 1, RED[3]);
  }, WAL[0]);
  // Traufe und Gesims über der Schnittkante
  s.rect(0, Y(38), SW, Y(43) - Y(38), WOOD[2]);
  s.rect(0, Y(38), SW, 2, WOOD[3]);
  s.rect(0, Y(43) - 2, SW, 2, WOOD[1]);
  for (let x = 6; x < SW; x += 20) s.rect(x, Y(38) + 3, 6, 4, WOOD[1]).rect(x, Y(38) + 3, 6, 1, WOOD[3]);
}

// ------------------------------------------------------------------------------------------- Innen
function decke(s) {
  L(s, 0, 43, W, 3, STONE[3]);
  s.rect(0, Y(43), SW, 1, STONE[2]);
  s.rect(0, Y(46) - 1, SW, 1, STONE[2]);
  L(s, 0, 46, W, 8, BIRCH[4]);
  s.rect(0, Y(46), SW, 2, BIRCH[3]);
  // Balkenköpfe
  for (let x = 10; x < SW; x += 56) {
    s.rect(x, Y(46), 14, Y(55) - Y(46), WOOD[2]);
    s.rect(x, Y(46), 2, Y(55) - Y(46), WOOD[3]);
    s.rect(x + 12, Y(46), 2, Y(55) - Y(46), WOOD[1]);
    s.rect(x, Y(55) - 2, 14, 2, WOOD[1]);
  }
  L(s, 0, 54, W, 2, WOOD[2]);
  s.rect(0, Y(54), SW, 1, WOOD[3]);
  s.rect(0, Y(56) - 1, SW, 1, WOOD[1]);
}

function wand(s) {
  const y0 = Y(56), y1 = Y(181);
  s.rect(0, y0, SW, y1 - y0, SAND[4]);
  // Putz: zarte Flecken
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(hash(i + 7) * SW), y = y0 + Math.floor(hash(i + 3001) * (y1 - y0));
    s.rect(x, y, 2 + (i % 3), 1, i % 4 ? CREAM[2] : BIRCH[4]);
  }
  // Sockelleiste
  L(s, 0, 181, W, 5, WOOD[2]);
  s.rect(0, Y(181), SW, 1, WOOD[3]);
  s.rect(0, Y(186) - 1, SW, 1, WOOD[1]);
}

function fenster(s, wx) {
  const x = X(wx), y = Y(66), w = X(72), h = Y(103) - Y(66);
  s.rect(x - 2, y - 2, w + 4, h + 4, WOOD[0]);
  s.rect(x, y, w, h, WOOD[2]);
  s.rect(x, y, w, 2, WOOD[3]).rect(x, y, 2, h, WOOD[3]);
  const g = new Sprite(2 * GLAS_W, 2 * GLAS_H);
  blick(g, wx + 2, false);
  s.blit(g, X(wx + 2), Y(GLAS_Y));
  sprossen(s, X(wx + 2), Y(GLAS_Y));
  s.rect(X(wx + 2) + 3, Y(GLAS_Y) + 3, 8, 1, 'white').rect(X(wx + 2) + 3, Y(GLAS_Y) + 4, 1, 5, 'white');
  // Fensterbank
  L(s, wx - 3, 103, 78, 3, WOOD[3]);
  s.rect(X(wx - 3), Y(103), X(78), 1, WOOD[4]);
  s.rect(X(wx - 3), Y(106) - 1, X(78), 1, WOOD[1]);
}

function sprossen(s, gx0, gy0, R = WOOD) {
  // 4 × 2 Scheiben
  for (let k = 1; k < 4; k++) s.rect(gx0 + Math.round(k * 2 * GLAS_W / 4) - 1, gy0, 3, 2 * GLAS_H, R[2]);
  s.rect(gx0, gy0 + GLAS_H - 1, 2 * GLAS_W, 3, R[2]);
  for (let k = 1; k < 4; k++) s.set(gx0 + Math.round(k * 2 * GLAS_W / 4) + 1, gy0, R[1]).rect(gx0 + Math.round(k * 2 * GLAS_W / 4) + 1, gy0, 1, 2 * GLAS_H, R[1]);
  s.rect(gx0, gy0 + GLAS_H + 1, 2 * GLAS_W, 1, R[1]);
}

function regal(s) {
  // Brett y 112 von x 16 bis 334, Konsolen
  const y = Y(112);
  s.rect(X(16), y, X(318), 6, WOOD[2]);
  s.rect(X(16), y, X(318), 1, WOOD[3]);
  s.rect(X(16), y + 5, X(318), 1, WOOD[1]);
  s.rect(X(16), y + 6, X(318), 2, CREAM[1]);
  for (const kx of [24, 120, 230, 326]) {
    s.poly([[X(kx), y + 6], [X(kx) + 8, y + 6], [X(kx), y + 16]], WOOD[1]);
    s.rect(X(kx), y + 6, 2, 10, WOOD[0]);
  }
  // Farbtöpfe (neun, Farben der Palette), dazwischen Pinselbecher, Pflanze, Bücher
  const cols = [PINK, TEAL, YEL, BLUE, LIL, ORANGE, RED, PINK, TEAL];
  for (let i = 0; i < 9; i++) {
    const px = X(29 + i * 34), R = cols[i];
    if (i === 4) { pinselbecher(s, px - 2, y); continue; }
    if (i === 6) { pflanze(s, px + 6, y); continue; }
    s.part((p) => {
      p.rect(px, y - 14, 18, 14, R[2]);
      p.rect(px, y - 14, 18, 2, R[3]);
      p.rect(px + 14, y - 12, 4, 12, R[1]);
      p.rect(px - 1, y - 17, 20, 4, STEEL[2]);
      p.rect(px - 1, y - 17, 20, 1, STEEL[3]);
      p.rect(px + 4, y - 9, 8, 5, CREAM[3]);
      p.rect(px + 6, y - 8, 4, 3, R[2]);
    }, R[0]);
    // Farbnase am Topf
    s.rect(px + 3, y - 13, 2, 4, R[2]).set(px + 3, y - 10, R[1]);
  }
  // Bücherstapel am rechten Ende
  const bx = X(312);
  for (const [k, R] of [[0, BLUE], [1, ORANGE], [2, TEAL]]) {
    s.part((p) => { p.rect(bx + k * 2, y - 6 - k * 6, 30 - k * 4, 6, R[2]); p.rect(bx + k * 2, y - 6 - k * 6, 30 - k * 4, 1, R[3]); p.rect(bx + 26 - k * 2, y - 5 - k * 6, 2, 4, CREAM[3]); }, R[0]);
  }
}

function pinselbecher(s, x, y) {
  s.part((p) => {
    p.rect(x + 4, y - 28, 2, 18, WOOD[2]).rect(x + 4, y - 30, 2, 3, RED[2]);
    p.rect(x + 9, y - 32, 2, 22, BIRCH[2]).rect(x + 9, y - 34, 2, 3, BLUE[2]);
    p.rect(x + 14, y - 26, 2, 16, WOOD[3]).rect(x + 14, y - 28, 2, 3, YEL[2]);
  }, WAL[0]);
  s.part((p) => { p.rect(x, y - 14, 20, 14, POR[2]); p.rect(x, y - 14, 20, 2, POR[3]); p.rect(x + 16, y - 12, 4, 12, POR[1]); p.rect(x + 4, y - 9, 12, 3, PINK[3]); }, POR[0]);
}

function pflanze(s, x, y) {
  s.part((p) => { p.poly([[x - 10, y - 14], [x + 10, y - 14], [x + 8, y], [x - 8, y]], ORANGE[2]); p.rect(x - 11, y - 16, 22, 3, ORANGE[3]); }, ORANGE[0]);
  s.part((p) => {
    for (const [dx, dy, l] of [[-14, -14, 14], [-6, -22, 18], [4, -24, 20], [12, -16, 14], [-12, -4, 10], [14, -6, 12]]) {
      for (let i = 0; i <= l; i++) p.rect(x + Math.round(dx * i / l), y - 16 + Math.round(dy * i / l), 3, 3, TEAL[2]);
      p.ellipse(x + dx, y - 16 + dy, 3, 2, TEAL[3]);
    }
  }, TEAL[0]);
}

// Kinderbilder an der Wäscheleine (x 102–198, y 118)
function waescheleine(s) {
  const x0 = X(102), x1 = X(198), y = Y(119);
  for (let x = x0; x <= x1; x++) {
    const t = (x - x0) / (x1 - x0), d = Math.round(Math.sin(t * Math.PI) * 5);
    s.set(x, y + d, WAL[1]);
  }
  s.rect(x0 - 2, y - 2, 4, 4, GOLD[1]).rect(x1 - 2, y - 2, 4, 4, GOLD[1]);
  const bilder = [[118, 'sonne'], [146, 'blume'], [172, 'katze']];
  for (const [bx, motiv] of bilder) {
    const px = X(bx), t = (px - x0) / (x1 - x0), d = Math.round(Math.sin(t * Math.PI) * 5);
    const top = y + d + 1;
    s.part((p) => { p.rect(px - 12, top + 2, 24, 22, CREAM[3]); p.rect(px - 12, top + 22, 24, 2, CREAM[1]); }, CREAM[0]);
    kinderbild(s, motiv, px, top + 13);
    s.rect(px - 2, top - 2, 3, 6, WOOD[2]).set(px - 2, top - 2, WOOD[3]);
  }
}

function kinderbild(s, motiv, cx, cy) {
  if (motiv === 'sonne') {
    s.circle(cx, cy, 5, YEL[2]);
    for (const [dx, dy] of [[0, -8], [0, 8], [-8, 0], [8, 0], [-6, -6], [6, -6], [-6, 6], [6, 6]]) s.rect(cx + dx, cy + dy, 1, 1, ORANGE[2]).set(cx + Math.round(dx * 0.8), cy + Math.round(dy * 0.8), ORANGE[2]);
    s.set(cx - 2, cy - 1, WAL[0]).set(cx + 2, cy - 1, WAL[0]).rect(cx - 1, cy + 2, 3, 1, RED[2]);
  } else if (motiv === 'blume') {
    s.rect(cx, cy - 1, 1, 9, TEAL[1]).rect(cx + 1, cy + 3, 3, 1, TEAL[1]);
    for (const [dx, dy] of [[0, -4], [-3, -1], [3, -1], [-2, 2], [2, 2]]) s.circle(cx + dx, cy - 3 + dy, 1.6, PINK[2]);
    s.circle(cx, cy - 3, 1.2, YEL[2]);
  } else {
    s.ellipse(cx, cy + 2, 6, 4, ORANGE[3]);
    s.circle(cx, cy - 3, 4, ORANGE[3]);
    s.set(cx - 3, cy - 8, ORANGE[3]).set(cx - 2, cy - 7, ORANGE[3]).set(cx + 3, cy - 8, ORANGE[3]).set(cx + 2, cy - 7, ORANGE[3]);
    s.set(cx - 2, cy - 4, WAL[0]).set(cx + 1, cy - 4, WAL[0]).set(cx, cy - 2, PINK[2]);
    s.rect(cx + 6, cy, 1, 4, ORANGE[3]).set(cx + 7, cy - 1, ORANGE[3]);
  }
}

function pinnwand(s) {
  // Korkwand links (x 4–34, y 118–150), drei Postkarten
  const x = X(4), y = Y(118), w = X(30), h = Y(150) - Y(118);
  s.part((p) => {
    p.rect(x, y, w, h, WOOD[3]);
    p.rect(x, y, w, 3, WOOD[2]).rect(x, y + h - 3, w, 3, WOOD[2]).rect(x, y, 3, h, WOOD[2]).rect(x + w - 3, y, 3, h, WOOD[2]);
  }, WAL[0]);
  for (let i = 0; i < 40; i++) s.set(x + 4 + Math.floor(hash(i + 500) * (w - 8)), y + 4 + Math.floor(hash(i + 600) * (h - 8)), WOOD[2]);
  const karten = [[8, 8, 18, 14, SKY], [32, 6, 20, 16, YEL], [14, 30, 22, 16, PINK]];
  for (const [kx, ky, kw, kh, R] of karten) {
    s.part((p) => {
      p.rect(x + kx, y + ky, kw, kh, CREAM[3]);
      p.rect(x + kx + 2, y + ky + 2, kw - 4, kh - 6, R[3]);
      p.rect(x + kx + 2, y + ky + kh - 8, kw - 4, 4, R[1]);
    }, CREAM[0]);
    s.rect(x + kx + kw / 2 - 1, y + ky - 1, 3, 3, RED[2]).set(x + kx + kw / 2 - 1, y + ky - 1, RED[4]);
  }
}

function leinwaende(s) {
  // Leinwände rechts an die Wand gelehnt (x 318–348)
  const base = Y(186);
  s.part((p) => {
    p.poly([[X(322), base], [X(330), base - 80], [X(350), base - 80], [X(344), base]], BIRCH[2]);
    p.poly([[X(324), base - 2], [X(331), base - 76], [X(348), base - 76], [X(342), base - 2]], BIRCH[3]);
  }, WAL[0]);
  s.part((p) => {
    p.rect(X(318), base - 60, X(20), 60, CREAM[3]);
    p.rect(X(318) + 4, base - 56, X(20) - 8, 52, CREAM[4]);
    p.circle(X(318) + 20, base - 36, 9, BLUE[3]);
    p.rect(X(318) + 6, base - 20, X(20) - 12, 10, TEAL[3]);
    p.circle(X(318) + 28, base - 46, 4, YEL[3]);
  }, WAL[0]);
  s.rect(X(318), base - 60, X(20), 1, BIRCH[2]);
}

function lampe(s, cx) {
  const x = X(cx), y = Y(56);
  s.rect(x, y, 1, 16, CHAR[2]);
  s.part((p) => {
    p.poly([[x - 2, y + 15], [x + 3, y + 15], [x + 11, y + 25], [x - 10, y + 25]], ORANGE[2]);
    p.rect(x - 4, y + 16, 4, 2, ORANGE[3]);
    p.rect(x - 10, y + 24, 22, 2, ORANGE[1]);
  }, ORANGE[0]);
  s.rect(x - 5, y + 27, 12, 3, LAMP[2]).rect(x - 3, y + 30, 8, 1, LAMP[3]);
}

function boden(s) {
  const y0 = Y(FLOOR);
  s.rect(0, y0, SW, SH - y0, BIRCH[3]);
  s.rect(0, y0, SW, 2, BIRCH[1]);
  s.rect(0, y0 + 2, SW, 1, BIRCH[4]);
  for (let r = 0, y = y0 + 3; y < SH; r++, y += 12) {
    s.rect(0, y + 11, SW, 1, BIRCH[2]);
    for (let x = ((r * 37) % 70); x < SW; x += 70) s.rect(x, y, 1, 11, BIRCH[2]);
    for (let i = 0; i < 8; i++) {
      const gx = Math.floor(hash(r * 17 + i) * SW), gy = y + 2 + (i % 4) * 2;
      s.rect(gx, gy, 6 + (i % 3) * 4, 1, i % 2 ? BIRCH[4] : BIRCH[2]);
    }
    for (let i = 0; i < 3; i++) s.set(Math.floor(hash(r * 7 + i + 90) * SW), y + 5, WOOD[1]);
  }
  // Malerplane unter der Staffelei
  const px = X(28), py = Y(189), pw = X(84), ph = Y(204) - Y(189);
  s.rect(px, py, pw, ph, CREAM[2]);
  s.rect(px, py, pw, 1, CREAM[3]);
  s.rect(px, py + ph - 1, pw, 1, CREAM[1]);
  for (let i = 0; i < 6; i++) s.rect(px + 10 + i * 26, py + 2, 1, ph - 3, CREAM[1]);
  // Farbkleckse auf Plane und Dielen
  const kleckse = [[40, 194, PINK], [62, 198, YEL], [88, 193, TEAL], [104, 200, BLUE], [150, 196, LIL], [214, 204, ORANGE],
    [252, 192, PINK], [300, 200, YEL], [20, 208, BLUE], [176, 210, TEAL], [330, 194, RED]];
  for (const [kx, ky, R] of kleckse) {
    const x = X(kx), y = Y(ky);
    s.ellipse(x, y, 3, 2, R[2]);
    s.set(x + 4, y - 1, R[2]).set(x - 4, y + 2, R[2]).set(x - 1, y - 1, R[3]);
  }
}

function ortsbild() {
  const s = new Sprite(SW, SH);
  dach(s);
  decke(s);
  wand(s);
  for (const wx of FENSTER) fenster(s, wx);
  regal(s);
  waescheleine(s);
  pinnwand(s);
  for (const cx of [18, 124, 233, 337]) lampe(s, cx);
  boden(s);
  leinwaende(s);
  return s;
}

function fensterNacht(i) {
  const wx = FENSTER[i];
  const s = new Sprite(2 * GLAS_W, 2 * GLAS_H);
  blick(s, wx + 2, true);
  sprossen(s, 0, 0);
  return s;
}

// ------------------------------------------------------------------------------------------- Bilder (Motive)
// Gemaltes Bild in w×h (Sprite-px), Kinder-Malstil: kräftige Flächen, Himmel, Wiese.
function motiv(name, w, h) {
  const s = new Sprite(w, h);
  const hill = Math.round(h * 0.66);
  const sky = (c) => s.rect(0, 0, w, h, c);
  const wiese = (y = hill) => {
    s.rect(0, y, w, h - y, GREEN[2]);
    s.ellipse(w * 0.25, y + 1, w * 0.35, 5, GREEN[2]);
    s.ellipse(w * 0.8, y + 2, w * 0.3, 4, GREEN[3]);
    s.rect(0, y + 4, w, 1, GREEN[3]);
  };
  const sonne = (x, y, r) => { s.circle(x, y, r, YEL[2]); s.circle(x - 1, y - 1, r - 2, YEL[3]); };
  const k = w / 100;
  if (name === 'haus') {
    sky(SKY[2]); sonne(w * 0.78, h * 0.2, 7 * k + 1); wiese();
    const hx = Math.round(w * 0.22), hw = Math.round(w * 0.36), hy = Math.round(h * 0.38);
    s.rect(hx, hy, hw, hill - hy + 2, PINK[2]);
    s.rect(hx, hy, 2, hill - hy + 2, PINK[3]);
    s.poly([[hx - 3, hy + 1], [hx + hw / 2, hy - hw * 0.45], [hx + hw + 3, hy + 1]], RED[2]);
    s.rect(hx + hw * 0.4, hill - Math.round(h * 0.16), Math.max(3, hw * 0.22), Math.round(h * 0.16) + 2, WAL[2]);
    s.rect(hx + 3, hy + 4, Math.max(3, hw * 0.22), Math.max(3, hw * 0.2), GLAS[3]);
    s.rect(Math.round(w * 0.72), hill - 10 * k - 4, 2 + k, 10 * k + 6, WAL[2]);
    s.circle(Math.round(w * 0.72) + 1, hill - 12 * k - 6, 6 * k + 2, GREEN[1]);
    for (let i = 0; i < 4; i++) s.set(Math.round(w * (0.12 + i * 0.2)), hill + Math.round(h * 0.2), [RED[3], YEL[2], PINK[2], 'white'][i]);
  } else if (name === 'boot') {
    sky(SKY[2]); sonne(w * 0.2, h * 0.22, 7 * k + 1);
    const sea = Math.round(h * 0.6);
    s.rect(0, sea, w, h - sea, TEAL[2]);
    for (let i = 0; i < 6; i++) s.rect(Math.round(w * (0.05 + i * 0.17)), sea + 4 + (i % 2) * 5, Math.round(6 * k + 2), 1, TEAL[4]);
    const bx = Math.round(w * 0.45), by = sea + 1;
    s.poly([[bx - 18 * k, by - 2], [bx + 22 * k, by - 2], [bx + 14 * k, by + 6 * k], [bx - 12 * k, by + 6 * k]], TEAL[0]);
    s.rect(bx, by - 30 * k, 2, 28 * k, WAL[2]);
    s.poly([[bx + 2, by - 30 * k], [bx + 2, by - 5], [bx + 18 * k, by - 5]], 'white');
    s.poly([[bx - 1, by - 24 * k], [bx - 1, by - 5], [bx - 14 * k, by - 5]], PINK[3]);
    s.rect(bx, by - 32 * k, 6 * k, 3 * k, RED[2]);
  } else if (name === 'sonne') {
    sky(SKY[3]); wiese(Math.round(h * 0.72));
    const sx = w * 0.5, sy = h * 0.38, r = 14 * k + 2;
    for (let a = 0; a < 12; a++) {
      const an = (a / 12) * Math.PI * 2;
      s.thickLine(sx + Math.cos(an) * (r + 2), sy + Math.sin(an) * (r + 2), sx + Math.cos(an) * (r + 8 * k + 2), sy + Math.sin(an) * (r + 8 * k + 2), 0.6 + k * 0.5, ORANGE[2]);
    }
    s.circle(sx, sy, r, YEL[2]); s.circle(sx - 2, sy - 2, r - 4, YEL[3]);
    s.rect(sx - r * 0.4, sy - 2, 2 + k, 2 + k, WAL[0]).rect(sx + r * 0.3, sy - 2, 2 + k, 2 + k, WAL[0]);
    s.rect(sx - r * 0.35, sy + r * 0.35, r * 0.75, 1 + k, RED[2]);
    for (let i = 0; i < 5; i++) {
      const fx = Math.round(w * (0.1 + i * 0.2)), fy = Math.round(h * 0.8);
      s.rect(fx, fy, 1 + Math.round(k), Math.round(h * 0.15), GREEN[1]);
      s.circle(fx, fy, 2 + 2 * k, YEL[2]); s.circle(fx, fy, 1 + k, WAL[2]);
    }
  } else if (name === 'ballon') {
    sky(SKY[2]); wiese(Math.round(h * 0.78));
    for (const [cx, cy, cw] of [[0.15, 0.2, 14], [0.75, 0.12, 18]]) s.ellipse(w * cx, h * cy, cw * k + 2, 4 * k + 1, 'white');
    const bx = w * 0.5, by = h * 0.38, r = 15 * k + 2;
    s.circle(bx, by, r, BLUE[2]);
    s.ellipse(bx, by, r * 0.45, r, BLUE[3]);
    s.rect(bx - 1, by - r, 2, 2 * r, BLUE[1]);
    s.circle(bx - r * 0.5, by - r * 0.45, 2 + k, BLUE[4]);
    const ky = by + r + 6 * k;
    s.line(bx - r * 0.6, by + r * 0.7, bx - 4 * k, ky, WAL[1]);
    s.line(bx + r * 0.6, by + r * 0.7, bx + 4 * k, ky, WAL[1]);
    s.rect(bx - 5 * k - 1, ky, 10 * k + 2, 6 * k + 2, WOOD[2]);
  } else {
    sky(SKY[2]); wiese(Math.round(h * 0.76));
    const cx = w * 0.5, base = Math.round(h * 0.8), cw = 44 * k + 4;
    s.rect(cx - cw / 2, base - 24 * k - 4, cw, 24 * k + 4, LIL[3]);
    for (const tx of [cx - cw / 2 - 4 * k, cx + cw / 2 - 6 * k]) {
      s.rect(tx, base - 40 * k - 4, 10 * k + 1, 40 * k + 4, LIL[2]);
      s.poly([[tx - 2 * k, base - 40 * k - 4], [tx + 5 * k + 0.5, base - 56 * k - 6], [tx + 12 * k + 1, base - 40 * k - 4]], PINK[2]);
      s.rect(tx + 4 * k, base - 58 * k - 8, 1, 4, WAL[1]).rect(tx + 4 * k + 1, base - 58 * k - 8, 4 * k + 1, 2 + k, YEL[2]);
    }
    s.rect(cx - 5 * k, base - 12 * k - 2, 10 * k + 1, 12 * k + 2, WAL[2]);
    s.ellipse(cx, base - 12 * k - 2, 5 * k + 0.5, 4 * k, WAL[2]);
    for (let i = 0; i < 4; i++) s.rect(cx - cw / 2 + i * cw / 3.4, base - 30 * k - 4, 5 * k + 1, 6 * k + 1, LIL[3]);
  }
  return s;
}

// ------------------------------------------------------------------------------------------- Dinge
function eingang() {
  const s = new Sprite(40, 64);
  s.part((p) => p.rect(2, 8, 36, 56, WOOD[2]).rect(2, 8, 2, 56, WOOD[3]), WOOD[0]);
  s.part((p) => {
    p.rect(6, 12, 28, 51, TEAL[2]);
    p.rect(6, 12, 2, 51, TEAL[3]).rect(32, 12, 2, 51, TEAL[1]);
    for (const [px, py] of [[10, 36], [10, 50]]) { p.rect(px, py, 20, 11, TEAL[1]); p.rect(px + 1, py + 1, 18, 9, TEAL[3]); p.rect(px + 2, py + 2, 16, 7, TEAL[2]); }
  }, TEAL[0]);
  // Bullauge
  s.part((p) => { p.circle(19.5, 23, 7, GLAS[2]); p.rect(16, 19, 3, 1, 'white').set(16, 20, 'white'); }, WOOD[1]);
  // Farbtupfer
  for (const [x, y, R] of [[9, 15, PINK], [28, 18, YEL], [27, 33, LIL], [12, 31, ORANGE]]) s.rect(x, y, 2, 2, R[2]).set(x, y, R[3]);
  s.part((p) => p.rect(28, 40, 3, 6, GOLD[2]).set(28, 40, GOLD[4]), GOLD[0]);
  s.rect(2, 62, 36, 2, STONE[2]);
  // Schild mit Palette über der Tür
  s.part((p) => { p.rrect(6, 0, 28, 9, BIRCH[3], 2); p.rect(7, 1, 26, 1, BIRCH[4]); }, WAL[0]);
  s.part((p) => { p.ellipse(19.5, 4.5, 7, 3, WOOD[3]); }, WOOD[1]);
  for (const [x, R] of [[15, RED], [18, YEL], [21, BLUE], [24, PINK]]) s.set(x, 4, R[2]).set(x, 3, R[2]);
  return s;
}

function staffelei(k) {
  const s = new Sprite(124, 112);
  // hinteres Bein
  s.part((p) => p.thickLine(62, 12, 64, 108, 1, WAL[2]), WAL[0]);
  // vordere Beine (gespreizt)
  s.part((p) => {
    p.thickLine(50, 2, 26, 110, 1.6, WOOD[2]);
    p.thickLine(74, 2, 98, 110, 1.6, WOOD[2]);
    p.line(49, 4, 26, 106, WOOD[3]);
    p.line(73, 4, 96, 106, WOOD[3]);
  }, WOOD[0]);
  // Leinwand mit Bild
  s.part((p) => {
    p.rect(8, 4, 108, 76, CREAM[3]);
    p.rect(114, 6, 2, 74, CREAM[1]);
    p.rect(8, 78, 108, 2, CREAM[1]);
  }, WAL[0]);
  const bild = motiv(MOTIVE[k], 100, 68);
  s.blit(bild, 12, 7);
  // obere Klemme
  s.part((p) => { p.rect(52, 0, 20, 5, WOOD[2]); p.rect(52, 0, 20, 1, WOOD[3]); }, WOOD[0]);
  // Ablage mit Pinseln und Tuben
  s.part((p) => {
    p.rect(2, 80, 120, 7, WOOD[2]);
    p.rect(2, 80, 120, 2, WOOD[3]);
    p.rect(2, 86, 120, 1, WOOD[1]);
  }, WOOD[0]);
  s.part((p) => {
    p.rect(14, 77, 14, 3, FARBEN[k][2]).rect(28, 78, 3, 2, STEEL[2]);
    p.rect(88, 76, 22, 2, BIRCH[2]).rect(108, 75, 4, 4, FARBEN[(k + 2) % 5][2]);
  }, WAL[0]);
  return s;
}

function malkasten() {
  const s = new Sprite(34, 32);
  // Deckel hochgeklappt
  s.part((p) => {
    p.rect(2, 0, 30, 14, BLUE[2]);
    p.rect(4, 2, 26, 10, POR[2]);
    p.rect(2, 0, 30, 1, BLUE[3]);
    p.rect(6, 4, 8, 2, BLUE[3]);
  }, BLUE[0]);
  // Kasten mit sechs Farbnäpfen
  s.part((p) => {
    p.rect(0, 14, 34, 18, BLUE[2]);
    p.rect(2, 16, 30, 13, POR[3]);
    p.rect(0, 30, 34, 2, BLUE[1]);
  }, BLUE[0]);
  const cols = [RED, YEL, BLUE, GREEN, PINK, ORANGE];
  for (let i = 0; i < 6; i++) {
    const x = 4 + (i % 3) * 10, y = 17 + Math.floor(i / 3) * 6;
    s.rect(x, y, 7, 5, cols[i][1]).rect(x + 1, y + 1, 5, 3, cols[i][2]).set(x + 1, y + 1, cols[i][3]);
  }
  // Pinsel quer darüber
  s.part((p) => { p.line(6, 13, 30, 8, WOOD[2]); p.line(6, 12, 30, 7, WOOD[3]); p.rect(3, 13, 4, 2, RED[2]); }, WAL[0]);
  return s;
}

function toepfern(stufe) {
  const s = new Sprite(120, 80);
  // Werkbank
  s.part((p) => {
    p.rect(0, 50, 120, 9, WOOD[2]);
    p.rect(0, 50, 120, 2, WOOD[3]);
    p.rect(0, 58, 120, 1, WOOD[1]);
    p.rect(6, 59, 8, 21, WOOD[1]).rect(106, 59, 8, 21, WOOD[1]);
    p.rect(6, 70, 108, 3, WOOD[1]);
  }, WOOD[0]);
  // Töpferscheibe: Teller auf Fuß
  s.part((p) => {
    p.rect(52, 42, 16, 8, CHAR[3]);
    p.ellipse(60, 41, 26, 4, STEEL[2]);
    p.rect(34, 41, 52, 3, STEEL[1]);
    p.ellipse(60, 40, 24, 3, STEEL[3]);
  }, STEEL[0]);
  // Vase
  const R = stufe === 0 ? SOIL : stufe === 1 ? YEL : BLUE;
  s.part((p) => {
    p.ellipse(60, 28, 14, 11, R[2]);
    p.rect(52, 12, 16, 14, R[2]);
    p.rect(49, 9, 22, 5, R[2]);
    p.rect(54, 36, 12, 3, R[2]);
    p.shadeShape(R[2], R, { depth: 2, highlight: 1 });
  }, R[0]);
  s.rect(52, 10, 16, 2, R[1]);
  if (stufe === 2) {
    s.rect(47, 24, 26, 2, 'white').rect(48, 30, 24, 2, 'white');
    for (const dx of [-8, 0, 8]) s.rect(60 + dx, 18, 2, 2, 'white');
  }
  if (stufe === 0) s.set(56, 22, R[3]).set(64, 30, R[1]).set(58, 33, R[1]);
  else s.sparkle(53, 21, 'white', 1, R[4]);
  // Schwamm, Tonklumpen, Wassereimer
  s.part((p) => { p.rrect(12, 44, 12, 7, YEL[3], 2); p.rect(13, 45, 10, 1, YEL[4]); p.set(16, 47, YEL[2]).set(20, 48, YEL[2]); }, YEL[0]);
  s.part((p) => { p.ellipse(32, 47, 6, 4, SOIL[2]); p.set(30, 45, SOIL[3]); }, SOIL[0]);
  s.part((p) => {
    p.poly([[92, 34], [110, 34], [108, 51], [94, 51]], STEEL[2]);
    p.rect(92, 34, 18, 3, STEEL[3]);
    p.rect(94, 35, 14, 2, WATER[3]);
  }, STEEL[0]);
  s.line(92, 34, 101, 27, STEEL[1]); s.line(101, 27, 110, 34, STEEL[1]);
  return s;
}

// Ausstellungswand: Rahmen bei fx = 6 + 36i (logisch), außen 32×28 ab y 8, Bild 24×20 bei (fx + 4, y 12)
function ausstellung() {
  const s = new Sprite(232, 136);
  s.part((p) => {
    p.rect(0, 6, 232, 124, CREAM[3]);
    p.rect(0, 6, 232, 6, WOOD[2]);
    p.rect(0, 6, 232, 1, WOOD[3]);
    p.rect(0, 124, 232, 6, WOOD[2]);
    p.rect(0, 6, 4, 124, WOOD[2]).rect(228, 6, 4, 124, WOOD[1]);
    p.rect(8, 130, 10, 6, WOOD[1]).rect(214, 130, 10, 6, WOOD[1]);
  }, WAL[0]);
  for (let i = 0; i < 3; i++) {
    const fx = 2 * (6 + 36 * i), cx = fx + 32;
    // Strahler oben mit hellem Lichtfeld
    s.rect(cx - 16, 14, 32, 4, CREAM[4]).rect(cx - 12, 18, 24, 2, CREAM[4]);
    s.part((p) => { p.rect(cx - 1, 6, 3, 4, CHAR[3]); p.rect(cx - 5, 9, 11, 5, CHAR[3]); p.rect(cx - 4, 10, 3, 1, CHAR[4]); }, CHAR[0]);
    s.rect(cx - 4, 14, 9, 1, LAMP[3]);
    // Goldrahmen mit Passepartout
    s.part((p) => {
      p.rect(fx, 16, 64, 56, GOLD[2]);
      p.rect(fx, 16, 64, 2, GOLD[3]).rect(fx, 16, 2, 56, GOLD[3]);
      p.rect(fx + 62, 16, 2, 56, GOLD[1]).rect(fx, 70, 64, 2, GOLD[1]);
      p.rect(fx + 5, 21, 54, 46, GOLD[1]);
      p.rect(fx + 6, 22, 52, 44, CREAM[4]);
    }, GOLD[0]);
    s.set(fx + 1, 17, 'white').set(fx + 2, 17, GOLD[4]);
    s.rect(fx + 8, 24, 48, 40, CREAM[3]);
    // Rosette (Herz, Stern, Herz)
    const ry = 104, R = i === 1 ? YEL : PINK;
    s.part((p) => {
      p.poly([[cx - 8, ry + 4], [cx - 2, ry + 4], [cx - 6, ry + 20], [cx - 9, ry + 16], [cx - 12, ry + 19]], i === 1 ? BLUE[2] : LIL[2]);
      p.poly([[cx + 2, ry + 4], [cx + 8, ry + 4], [cx + 12, ry + 19], [cx + 9, ry + 16], [cx + 6, ry + 20]], i === 1 ? BLUE[2] : LIL[2]);
    }, WAL[0]);
    s.part((p) => {
      for (let a = 0; a < 16; a++) {
        const an = (a / 16) * Math.PI * 2;
        p.circle(cx + Math.cos(an) * 9, ry + Math.sin(an) * 9, 2.5, R[3]);
      }
      p.circle(cx, ry, 8, R[2]);
      p.circle(cx, ry, 6, CREAM[4]);
    }, R[0]);
    if (i === 1) {
      s.rect(cx - 1, ry - 4, 2, 2, YEL[2]).rect(cx - 4, ry - 2, 8, 2, YEL[2]).rect(cx - 2, ry, 4, 2, YEL[2]).set(cx - 3, ry + 2, YEL[2]).set(cx + 2, ry + 2, YEL[2]);
    } else {
      s.rect(cx - 4, ry - 3, 3, 3, PINK[2]).rect(cx + 1, ry - 3, 3, 3, PINK[2]).rect(cx - 4, ry - 1, 8, 2, PINK[2]).rect(cx - 3, ry + 1, 6, 1, PINK[2]).rect(cx - 2, ry + 2, 4, 1, PINK[2]).rect(cx - 1, ry + 3, 2, 1, PINK[2]);
    }
  }
  // Leiste unter den Bildern
  s.part((p) => { p.rect(6, 86, 220, 4, WOOD[2]); p.rect(6, 86, 220, 1, WOOD[3]); }, WAL[0]);
  return s;
}

// Ortssymbol 14×14: Malpalette mit Farbklecksen und Pinsel
function symbol() {
  const s = new Sprite(14, 14);
  s.ascii([
    '..............',
    '...ooooooo....',
    '..owwwwwwwo...',
    '.owrrwyywwwo..',
    '.owrrwyywbbo..',
    'owwwwwwwwbbo..',
    'owppww..wwwo..',
    'owppww..wwo.k.',
    'owwwwwwwwo.kk.',
    '.owwwwwwo.kk..',
    '..oooooo.kk...',
    '........kk....',
    '.......ss.....',
    '..............',
  ], { o: WOOD[0], w: WOOD[3], r: RED[2], y: YEL[2], b: BLUE[2], p: PINK[2], k: WOOD[1], s: STEEL[2] });
  return s;
}

// ------------------------------------------------------------------------------------------- Blatt
const sheet = new SheetBuilder('ort-atelier');
sheet.add(ORT, ortsbild());
for (let i = 0; i < 3; i++) sheet.add(ORT + '.fenster' + (i + 1) + '.nacht', fensterNacht(i), { pivot: { x: 0, y: 0 } });
sheet.add(ORT + '.eingang', eingang(), { logical: [20, 32] });
for (let k = 0; k < 5; k++) sheet.add(ORT + '.staffelei.' + FNAME[k], staffelei(k), { logical: [62, 56] });
sheet.add(ORT + '.malkasten', malkasten(), { logical: [17, 16] });
for (let p = 0; p < 3; p++) sheet.add(ORT + '.toepfern.' + ['roh', 'gelb', 'blau'][p], toepfern(p), { logical: [60, 40] });
sheet.add(ORT + '.ausstellung', ausstellung(), { logical: [116, 68] });
for (const m of MOTIVE) sheet.add(ORT + '.bild.' + m, motiv(m, 48, 40), { pivot: { x: 0, y: 0 } });
sheet.add('ui.ort.freizeitorte:atelier', symbol(), { logical: [7, 7] });
const out = sheet.write(artDir(import.meta.url));
console.log('ort-atelier:', out.png);
