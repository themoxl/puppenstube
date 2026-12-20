// Ortsbild „Märchenschloss“ (plan/04 §7): HD-Nachbau von L.backdrop aus 20-ort.js, 2× (1200×528 HD-px).
// Start: node src/packs/66-schloss/art-src/ort-schloss.mjs [--vorschau]   → art/ort-schloss.png + .json
//
// Bestand (Frame-Name → Herkunft in src/packs/66-schloss/20-ort.js):
//   ort.schloss                     backdrop(): garten() Hügel, ferne Hecken mit Blumen, Boden mit Gras,
//                                   Kiesweg, Steinchen; schloss() zwei Türme (rundes Fenster, Kegeldach,
//                                   Spitze mit Wimpelchen), Zinnen, Mauerband, Wappen (Krone + Herz),
//                                   zwei Fahnenmasten, Geschossband, Sockel; tapete() je Zimmer (Küche Fliesen,
//                                   Halle/Galerie Rauten, Ballsaal Streifen, Turmzimmer Sterne, Thronsaal Lilien)
//                                   mit Sockelleiste; fussboden() (Fliesen, Marmor, Parkett, Holz); deko()
//                                   Küchenfenster, Tellerbord, Bogenfenster mit Vorhängen, Pony-Bild,
//                                   Rundfenster, Schloss-Bild, Baldachin, Wandbehänge, roter Läufer;
//                                   treppe() Marmortreppe mit Goldgeländer; waende() Außen- und Innenwände mit
//                                   Bogentüren (Goldkapitell, Goldpfosten), Deckenleisten.
//                                   Himmel durchsichtig (L.sky = true). Bildzeile 0 = logisch y −48 (TOP),
//                                   Unterkante = y 216. Kein Pivot (Standard unten links = (0, 216)).
//   ort.schloss.wimpel.blau.0/1     backdropDyn(): Wimpel am Mast FAHNEN[0] (Farbe DACH), 2 Frames (f = 0/1),
//   ort.schloss.wimpel.rosa.0/1     Wimpel am Mast FAHNEN[1] (Farbe ROSA). Tag je Farbe. Pivot = Befestigung
//                                   oben am Mast, fällt auf logisch (FAHNEN[i] + 1, ZINNE_Y − 16).
//   ort.schloss.falter.rosa.0/1     backdropDyn(): zwei Falter (FALTER = pink, gelb), Flügel oben/unten (w = 0/1).
//   ort.schloss.falter.gelb.0/1     Pivot = Körpermitte, fällt auf den logischen Punkt (x, y) aus backdropDyn.
//   ort.schloss.kuechenfenster.nacht        backdropDyn() nachts (Tageslicht < 0,5): nur die Scheiben des
//   ort.schloss.bogenfenster.links.nacht    Küchenfensters bzw. der Bogenfenster 342/462 mit Nachtglas und
//   ort.schloss.bogenfenster.rechts.nacht   Sternen, Küche dazu dunkle Hügel (Rahmen, Sprossen, Vorhänge
//                                   bleiben aus dem Ortsbild). Kein Pivot, Anker unten links auf ganzen logischen
//                                   Punkten (223, 149), (341, 167), (461, 167).
// Nicht als Bild: Bewegung der Wimpel/Falter (bleibt Code), Nachtglanz (Render-Hook z 75, Code), Nacht
// (drawNight, L.night = null → kein ganzseitiges .nacht-Bild). Themenflächen (Gras, Erde des Bodenstreifens) nutzen genau die
// Rampen grass/soil (Mitte = C.grass/C.soil, Schatten = C.grassDark/C.soilDark) zum späteren Umfärben.
import { Sprite, PAL, RAMPS } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// ------------------------------------------------------------------ Maße (logisch, wie 20-ort.js)
const BREITE = 600, MAX_H = 264, TOP = 48;
const BODEN = 190, FLOOR_Y = [190, 116], CEIL_Y = [122, 52];
const CL = 176, CR = 504;
const COLS = [[180, 264], [268, 320], [324, 500]];
const WALLS = [[176, 180], [264, 268], [320, 324], [500, 504]];
const DOOR_H = 32;
const STAIR = { bottomX: 274, topX: 314 };
const ZINNE_Y = 36;
const FAHNEN = [300, 440];
const drinnen = (x) => x >= CL && x <= CR;

// logisch → HD
const X = (x) => Math.round(2 * x);
const Y = (y) => Math.round(2 * (y + TOP));

// ------------------------------------------------------------------ Farben (nur PAL/RAMPS)
const P = PAL;
const STEIN = { o: P.ink, d: P.lavender1, s: P.lavender2, m: P.lavender3, b: P.pink4, l: P.cream3 };
const DACH = RAMPS.blue, GOLD = RAMPS.gold, ROT = RAMPS.red, ROSA = RAMPS.pink, GLAS = RAMPS.glass;
const MARMOR = { d: P.porcelain0, s: P.porcelain1, b: P.porcelain2, l: P.porcelain3, g: P.porcelain4, ader: P.lavender3 };
const GRAS = RAMPS.grass, ERDE = RAMPS.soil, HECKE = RAMPS.green, HOLZ = RAMPS.wood, BIRKE = RAMPS.birch;

const ZIMMER = [
  { level: 0, col: 0, pattern: 'tiles', floor: 'fliesen', paper: P.lamp3, paper2: P.lamp2, leiste: [P.birch3, P.birch2, P.birch1] },
  { level: 0, col: 1, pattern: 'diamonds', floor: 'marmor', paper: P.lavender4, paper2: P.lavender3, leiste: [P.porcelain3, P.porcelain1, P.lavender2] },
  { level: 0, col: 2, pattern: 'stripes', floor: 'parkett', paper: P.lilac4, paper2: P.lavender3, leiste: [P.porcelain3, P.lavender2, P.lavender1] },
  { level: 1, col: 0, pattern: 'stars', floor: 'wood', paper: P.glass3, paper2: P.blue4, leiste: [P.porcelain3, P.porcelain1, P.lavender2] },
  { level: 1, col: 1, pattern: 'diamonds', floor: 'marmor', paper: P.lavender4, paper2: P.lavender3, leiste: [P.porcelain3, P.porcelain1, P.lavender2] },
  { level: 1, col: 2, pattern: 'lilien', floor: 'marmor', paper: P.pink4, paper2: P.pink3, leiste: [P.pink4, P.pink3, P.pink2] },
];
for (const r of ZIMMER) {
  r.x0 = COLS[r.col][0]; r.x1 = COLS[r.col][1];
  r.y0 = CEIL_Y[r.level]; r.y1 = FLOOR_Y[r.level];
}

// kleiner, fester Zufall (wiederholbar)
const rnd = (i) => {
  let h = (i * 2654435761) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
};

// ------------------------------------------------------------------ Zeichenfläche
const img = new Sprite(2 * BREITE, 2 * MAX_H);
const H = (x, y, w, h, c) => img.rect(x, y, w, h, c);                                    // HD-Rechteck
const R = (x, y, w, h, c) => img.rect(X(x), Y(y), X(x + w) - X(x), Y(y + h) - Y(y), c);  // logisches Rechteck

/** Teil auf eigener kleiner Ebene (Ursprung ox, oy), farbig umrandet, aufkleben. fn(p) zeichnet lokal. */
function piece(ox, oy, w, h, fn, oc = 'auto', clip = null) {
  const p = new Sprite(w, h);
  fn(p);
  if (oc) p.outline(oc);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = p.get(x, y);
    if (c === null) continue;
    if (clip && !clip(ox + x, oy + y)) continue;
    img.set(ox + x, oy + y, c);
  }
}

// ================================================================== Garten
function huegel(cx, hw, top, col, rim) {
  const yTop = Y(top), yBase = Y(BODEN), cap = 30;
  const p = new Sprite(img.w, img.h);
  for (let y = yTop; y < yBase; y++) {
    const t = Math.min(1, (y - yTop + 0.5) / cap);
    const half = 2 * hw * (0.42 + 0.78 * Math.sqrt(1 - (1 - t) * (1 - t)));
    const x0 = Math.max(0, Math.round(X(cx) - half)), x1 = Math.min(img.w, Math.round(X(cx) + half));
    p.rect(x0, y, x1 - x0, 1, col);
  }
  // Lichtkante oben links entlang der Kontur
  if (rim) for (let x = 0; x < img.w && x < X(cx) + hw * 0.6; x++) for (let y = yTop; y < yBase; y++) {
    if (p.get(x, y) === null) continue;
    if (p.get(x, y - 1) === null) p.set(x, y, rim);
    break;
  }
  img.blit(p, 0, 0);
}

function busch(cx, cy, r) {
  // kleiner ferner Busch auf dem Hügel (ohne Umriss)
  img.ellipse(cx, cy, r + 1, r, P.green3);
  img.ellipse(cx - 1, cy - 1, r - 1, r - 2, P.green4);
  H(cx - r, cy + r - 1, 2 * r + 1, 1, P.green2);
}

function hecke(a, b) {
  const ox = X(a) - 2, oy = Y(166), w = X(b) - X(a) + 4, h = Y(BODEN) - oy;
  const p = new Sprite(w, h);
  const base = HECKE[3];
  p.rect(2, Y(174) - oy, w - 4, h, base);
  for (let x = a + 2; x < b - 6; x += 10) {
    const cy = Y(171 + ((x >> 2) % 2)) - oy + 5;
    p.ellipse(X(x) - ox + 8, cy, 9, 6, base);
  }
  p.shadeShape(base, [HECKE[1], HECKE[2], HECKE[3], HECKE[4], HECKE[4]], { depth: 2, highlight: 1 });
  // Laub: kleine Blätterbüschel (Bogen hell oben, dunkle Kerbe unten), versetzt
  for (let y = Y(175) - oy, k = 0; y < h - 6; y += 6, k++) {
    for (let x = 5 + (k % 2) * 6; x < w - 6; x += 12) {
      const r1 = rnd(x * 3 + y * 7 + a), r2 = rnd(x * 5 + y * 11 + b);
      if (r1 < 0.3) continue;
      const jx = x + Math.floor(r2 * 7) - 3, jy = y + Math.floor(r1 * 3) - 1;
      if (p.get(jx, jy) !== base || p.get(jx + 2, jy + 3) !== base) continue;
      const lang = r2 > 0.5;
      p.set(jx, jy, HECKE[4]).set(jx + 1, jy - 1, HECKE[4]);
      if (lang) p.set(jx + 2, jy - 1, HECKE[4]);
      p.set(jx, jy + 2, HECKE[2]).set(jx + 1, jy + 3, HECKE[2]).set(jx + 2, jy + 3, HECKE[2]);
      if (lang) p.set(jx + 3, jy + 2, HECKE[2]);
    }
  }
  p.rect(2, h - 2, w - 4, 2, HECKE[1]);
  p.dither(2, h - 4, w - 4, 2, HECKE[1], { only: HECKE[2] });
  img.blit(p, ox, oy);
  // Blumen wie heute: alle 13 px, Höhe 176/179/182
  const BL = [[P.pink2, P.yellow2], [P.yellow2, P.orange2], [P.cream3, P.yellow2], [P.lilac3, P.yellow3]];
  for (let x = a + 5, i = 0; x < b - 3; x += 13, i++) {
    const [blatt, mitte] = BL[i % BL.length];
    const cx = X(x) + 1, cy = Y(176 + (i % 3) * 3) + 1;
    img.set(cx, cy - 1, blatt).set(cx - 1, cy, blatt).set(cx + 1, cy, blatt).set(cx, cy + 1, blatt).set(cx, cy, mitte);
  }
}

function garten() {
  // ferne Hügel (Kulisse, hell, ohne Umriss)
  huegel(60, 80, 132, P.green4, null);
  huegel(560, 70, 136, P.green4, null);
  busch(X(30), Y(140), 5); busch(X(96), Y(137), 4); busch(X(584), Y(143), 5);
  huegel(140, 60, 146, P.grass4, P.green4);
  busch(X(124), Y(152), 4);
  hecke(34, CL - 4);
  hecke(CR + 4, BREITE);

  // Boden: Gras (Thema gras), Erde (Thema boden)
  const yB = Y(BODEN);
  H(0, yB, img.w, img.h - yB, ERDE[2]);
  H(0, yB, img.w, 1, GRAS[3]);
  H(0, yB + 1, img.w, 6, GRAS[2]);
  img.dither(0, yB + 5, img.w, 2, GRAS[1], { phase: 1 });
  H(0, yB + 7, img.w, 3, GRAS[1]);
  H(0, yB + 10, img.w, 1, ERDE[1]);
  for (let x = 0; x < img.w; x += 3) { const r = rnd(x + 5); if (r < 0.45) H(x, yB + 10, 2, r < 0.15 ? 2 : 1, GRAS[1]); }   // Graskante
  // Halme über der Kante (heute alle 9 px)
  for (let x = 2; x < BREITE; x += 9) {
    const hx = X(x);
    img.set(hx, yB - 1, GRAS[2]).set(hx, yB - 2, GRAS[2]).set(hx + 1, yB - 1, GRAS[3]).set(hx - 1, yB - 1, GRAS[2]);
    if (x % 4 === 3) img.set(X(x + 3), yB - 1, GRAS[1]).set(X(x + 3) + 1, yB - 2, GRAS[1]);
  }
  // Kiesweg außerhalb des Schlosses
  for (const [a, b] of [[0, CL], [CR, BREITE]]) {
    const x0 = X(a), w = X(b) - X(a), y0 = Y(195);
    H(x0, y0, w, 1, P.cream3); H(x0, y0 + 1, w, 4, P.cream2); H(x0, y0 + 5, w, 1, P.cream1);
  }
  for (let x = 4; x < BREITE; x += 11) if (!drinnen(x)) {
    img.set(X(x), Y(196), P.stone3).set(X(x) + 1, Y(196), P.stone2).set(X(x), Y(196) + 1, P.stone2).set(X(x) + 1, Y(196) + 1, P.stone1);
    if (rnd(x) < 0.5) img.set(X(x) + 6, Y(195) + 2, P.cream1);
  }
  // Steinchen in der Erde
  for (let x = 7; x < BREITE; x += 23) if (!drinnen(x)) {
    const sx = X(x), sy = Y(BODEN + 12 + (x % 5));
    img.rrect(sx, sy, 6, 4, ERDE[1], 1);
    img.set(sx + 1, sy, ERDE[3]).set(sx + 2, sy, ERDE[3]).set(sx + 1, sy + 1, ERDE[2]);
  }
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rnd(i * 31 + 3) * img.w), y = Y(201) + Math.floor(rnd(i * 17 + 9) * (img.h - Y(201) - 2));
    if (x >= X(CL) - 2 && x <= X(CR) + 2 && y < Y(198)) continue;
    img.set(x, y, rnd(i) < 0.5 ? ERDE[3] : ERDE[1]);
  }
}

// ================================================================== Schloss außen
/** Steinquader: Fugen waagerecht alle 12 px ab y0, senkrecht alle step px versetzt, nur auf Steintönen. */
function quader(s, x0, y0, w, h, { step = 16, phase = 0, off = 10 } = {}) {
  const darker = { [STEIN.l]: STEIN.m, [STEIN.b]: STEIN.m, [STEIN.m]: STEIN.s, [STEIN.s]: STEIN.d };
  for (let y = y0; y < y0 + h; y++) {
    const row = y - y0 - off;
    const fugeH = ((row % 12) + 12) % 12 === 0;
    const course = Math.floor(row / 12);
    for (let x = x0; x < x0 + w; x++) {
      const c = s.get(x, y);
      if (!darker[c]) continue;
      const fugeV = (x - x0 + (course & 1 ? step / 2 : 0) + phase) % step === 0;
      if (fugeH || fugeV) s.set(x, y, darker[c]);
    }
  }
}

function turmKoerper(s, x0, x1, oben) {
  const hx0 = X(x0), w = X(x1) - X(x0), y0 = Y(oben), h = Y(ZINNE_Y + 4) - y0;
  for (let c = 0; c < w; c++) {
    const rel = c / w;
    const col = rel < 0.07 ? STEIN.l : rel < 0.62 ? STEIN.b : rel < 0.86 ? STEIN.m : STEIN.s;
    s.rect(hx0 + c, y0, 1, h, col);
  }
  quader(s, hx0, y0, w, h, { step: 16, off: 10 });
}

function rundfenster(cx, cy, r, glas, sterne) {
  // cx, cy HD-Mitte; Goldring, Glas, Sprosse waagerecht (heute 'kkkkkkk' in der Mitte)
  const d = 2 * r + 4;
  piece(Math.round(cx - r - 2), Math.round(cy - r - 2), d, d, (p) => {
    const c = r + 2;
    p.circle(c - 0.5, c - 0.5, r, GOLD[2]);
    p.circle(c - 0.5, c - 0.5, r - 2, glas[2]);
    p.shadeEllipse(c - 0.5, c - 0.5, r - 2, r - 2, [glas[1], glas[1], glas[2], glas[3], glas[4]], { bands: 1.3 });
    // Ring schattieren: oben links hell, unten rechts dunkel
    for (let y = 0; y < d; y++) for (let x = 0; x < d; x++) {
      if (p.get(x, y) !== GOLD[2]) continue;
      const dx = x - c + 0.5, dy = y - c + 0.5;
      if (dx + dy < -r * 0.6) p.set(x, y, GOLD[3]);
      else if (dx + dy > r * 0.7) p.set(x, y, GOLD[1]);
    }
    if (sterne) {
      p.sparkle(c - 3, c - 2, P.white, 2, P.yellow3);
      p.sparkle(c + 4, c + 3, P.white, 1, P.yellow3);
      p.set(c + 3, c - 4, P.yellow4).set(c - 4, c + 4, P.yellow4).set(c + 1, c + 6, P.yellow4);
    } else {
      p.rect(2, c - 1, d - 4, 2, GOLD[1]);
      p.rect(3, c - 1, d - 6, 1, GOLD[2]);
      p.set(c - 3, c - 4, P.white).set(c - 4, c - 3, P.white);
    }
  }, GOLD[0]);
}

function kegeldach(cx, unten, oben, halb) {
  const ax = X(cx), yT = Y(oben), yB = Y(unten), hTop = 3, hBot = 2 * halb;
  const ox = ax - hBot - 3, oy = yT - 1, w = 2 * hBot + 6, h = yB - yT + 5;
  piece(ox, oy, w, h, (p) => {
    for (let y = yT; y < yB; y++) {
      const t = (y - yT) / (yB - yT - 1);
      const hw = Math.round(hTop + (hBot - hTop) * t);
      const course = Math.floor((y - yT) / 6), yin = (y - yT) % 6;
      for (let x = ax - hw; x < ax + hw; x++) {
        const rel = (x - (ax - hw)) / (2 * hw);
        let i = rel < 0.24 ? 4 : rel > 0.72 ? 2 : 3;               // Licht oben links, Schatten rechts
        const kante = yin === 5;
        const fuge = (x - ax + 400 + (course & 1) * 5) % 10 === 0 && yin < 5;
        if (kante || fuge) i = Math.max(1, i - 1);
        p.set(x - ox, y - oy, DACH[i]);
      }
    }
    // Traufe (heute 2 px ink): Holzleiste in Blau
    const ty = yB - oy;
    p.rect(ax - hBot - 2 - ox, ty - 1, 2 * hBot + 4, 4, DACH[2]);
    p.rect(ax - hBot - 2 - ox, ty - 1, 2 * hBot + 4, 1, DACH[3]);
    p.rect(ax - hBot - 2 - ox, ty + 2, 2 * hBot + 4, 1, DACH[1]);
  }, 'ink');
  // Spitze: Mast und Wimpelchen
  const my = Y(oben - 4);
  H(ax, my, 1, yT - my, P.steel2); H(ax + 1, my, 1, yT - my, P.steel1);
  img.set(ax, my - 1, GOLD[3]).set(ax + 1, my - 1, GOLD[2]);
  piece(ax + 1, my - 1, 9, 7, (p) => {
    p.rect(1, 1, 6, 2, ROSA[2]).rect(1, 3, 4, 1, ROSA[1]).set(7, 1, ROSA[2]);
    p.rect(1, 1, 5, 1, ROSA[3]);
  }, ROSA[0]);
}

function wappen(x, y) {
  piece(X(x) - 1, Y(y) - 1, 14, 16, (p) => {
    // Krone
    p.rect(1, 3, 10, 3, GOLD[2]);
    for (const k of [1, 5, 9]) p.rect(k, 1, 2, 2, GOLD[2]);
    p.rect(1, 3, 10, 1, GOLD[3]).set(5, 1, GOLD[4]).set(1, 1, GOLD[3]);
    p.set(6, 4, ROT[2]);
    // Herz
    p.rect(1, 7, 4, 2, ROT[2]).rect(7, 7, 4, 2, ROT[2]);
    p.rect(1, 8, 10, 3, ROT[2]).rect(2, 11, 8, 1, ROT[2]).rect(3, 12, 6, 1, ROT[2]).rect(5, 13, 2, 1, ROT[2]);
    p.set(2, 7, ROT[4]).set(2, 8, ROT[3]).set(3, 8, ROT[3]);
    p.rect(9, 9, 1, 2, ROT[1]).set(8, 11, ROT[1]).set(7, 12, ROT[1]);
  }, 'auto');
}

function schloss() {
  // Außenhülle auf eigener Ebene: Türme, Zinnen, Mauerband, Außenwände, Geschossband, Sockel → Umriss ink
  const s = new Sprite(img.w, img.h);
  turmKoerper(s, 190, 254, 18);
  turmKoerper(s, 466, 496, 22);
  // Mauerband 40..52 (2 px Überstand), Außenwände, Sockel
  const bx0 = X(CL - 2), bw = X(CR + 2) - bx0;
  s.rect(bx0, Y(ZINNE_Y + 4), bw, Y(CEIL_Y[1]) - Y(ZINNE_Y + 4), STEIN.b);
  s.rect(bx0, Y(ZINNE_Y + 4), bw, 1, STEIN.l);
  quader(s, bx0, Y(ZINNE_Y + 4) + 1, bw, Y(CEIL_Y[1] - 3) - Y(ZINNE_Y + 4) - 1, { step: 24, off: 9 });
  s.rect(X(CL), Y(CEIL_Y[1]), X(CR) - X(CL), Y(BODEN) - Y(CEIL_Y[1]), STEIN.b);
  // Sockel (heute STEIN_D + inkSoft-Linie)
  const sy = Y(BODEN), sh = Y(BODEN + 7) - sy;
  s.rect(bx0, sy, bw, sh, STEIN.s);
  s.rect(bx0, sy + 2, bw, 1, STEIN.m);
  s.rect(bx0, sy + sh - 2, bw, 2, STEIN.d);
  for (let x = CL + 4; x < CR; x += 12) s.rect(X(x), sy + 3, 1, sh - 5, STEIN.d);
  for (let x = CL + 10; x < CR; x += 12) s.rect(X(x), sy + 3, 1, 1, STEIN.d);
  // Zinnen 36..40, alle 10 px (über dem großen Turm keine)
  for (let x = CL - 2; x < CR; x += 10) {
    if (x > 186 && x < 256) continue;
    const zx = X(x), zy = Y(ZINNE_Y);
    s.rect(zx, zy, 12, 8, STEIN.b);
    s.rect(zx, zy, 12, 1, STEIN.l).rect(zx, zy, 1, 8, STEIN.l);
    s.rect(zx + 10, zy + 1, 2, 7, STEIN.s);
    s.set(zx + 1, zy + 1, P.white);
  }
  s.outline('ink');
  img.blit(s, 0, 0);
  // Zinnen vor dem kleinen Turm brauchen eine eigene Kante
  for (let x = CL - 2; x < CR; x += 10) {
    if (x < 462) continue;
    const zx = X(x), zy = Y(ZINNE_Y);
    piece(zx - 1, zy - 1, 14, 10, (p) => {
      p.rect(1, 1, 12, 8, STEIN.b).rect(1, 1, 12, 1, STEIN.l).rect(1, 1, 1, 8, STEIN.l).rect(11, 2, 2, 7, STEIN.s);
    }, STEIN.d, (gx, gy) => gy < Y(ZINNE_Y + 4) && gy >= zy - 1);
  }
  // Rundfenster der Türme (map 7×7 bei cx−3, oben+4 → Mitte cx, oben+7)
  rundfenster(X(222) + 1, Y(25) + 1, 7, GLAS, false);
  rundfenster(X(481) + 1, Y(29) + 1, 7, GLAS, false);
  // Dächer
  kegeldach(222, 18, -10, 36);
  kegeldach(481, 22, 2, 19);
  // Wappen in der Mitte
  wappen(406, ZINNE_Y + 6);
  // Fahnenmasten (Wimpel kommen aus backdropDyn)
  for (const fx of FAHNEN) {
    const mx = X(fx), y0 = Y(ZINNE_Y - 16);
    H(mx, y0, 1, Y(ZINNE_Y) - y0, P.steel3); H(mx + 1, y0, 1, Y(ZINNE_Y) - y0, P.steel1);
    piece(mx - 2, y0 - 5, 6, 6, (p) => { p.rect(1, 1, 4, 4, GOLD[2]).rect(2, 0, 2, 1, GOLD[2]).set(1, 1, null).set(4, 1, null); p.set(2, 1, GOLD[4]).set(2, 2, GOLD[3]).rect(3, 3, 2, 2, GOLD[1]); }, GOLD[0]);
  }
  // Geschossband zwischen EG-Decke und OG-Boden (füllt auch die heutige Lücke unter den Wänden)
  H(X(CL), Y(FLOOR_Y[1]), X(CR) - X(CL), Y(CEIL_Y[0]) - Y(FLOOR_Y[1]), STEIN.b);
  H(X(CL), Y(FLOOR_Y[1] + 3), X(CR) - X(CL), 1, STEIN.m);
  H(X(CL), Y(FLOOR_Y[1] + 3) + 1, X(CR) - X(CL), 1, GOLD[2]);
}

// ================================================================== Zimmer
function lilie(cx, y, c, hi) {
  const rows = ['...a...', '..aaa..', 'a.aaa.a', 'aa.a.aa', '.aaaaa.', '...a...', '..aaa..'];
  img.ascii(rows, { a: c }, cx - 3, y);
  if (hi) img.set(cx, y + 1, hi);
}

function tapete(r) {
  const x0 = X(r.x0), y0 = Y(r.y0), w = X(r.x1) - x0, h = Y(r.y1) - y0, p2 = r.paper2;
  H(x0, y0, w, h, r.paper);
  const yEnd = Y(r.y1 - 3);
  switch (r.pattern) {
    case 'stripes':
      for (let x = r.x0 + 4; x < r.x1; x += 12) {
        const sx = X(x), sw = Math.min(8, x0 + w - sx);
        H(sx, y0, sw, yEnd - y0, p2);
        if (sw === 8) { H(sx, y0, 1, yEnd - y0, P.lavender4); H(sx + 7, y0, 1, yEnd - y0, P.lavender4); }
        for (let y = y0 + 10; y < yEnd - 6; y += 20) if (sw === 8) {     // kleine Rauten im Streifen
          img.set(sx + 4, y, P.lavender2).set(sx + 3, y + 1, P.lavender2).set(sx + 5, y + 1, P.lavender2).set(sx + 4, y + 2, P.lavender2);
          img.set(sx + 4, y + 1, P.lavender4);
        }
      }
      break;
    case 'stars':
      for (let y = r.y0 + 6, k = 0; y < r.y0 + (r.y1 - r.y0) - 8; y += 15, k++) {
        for (let x = r.x0 + (k % 2 ? 6 : 13); x < r.x1 - 3; x += 15) {
          const cx = X(x) + 3, cy = Y(y) + 3;
          img.sparkle(cx, cy, P.cream3, 2, p2);
          img.set(cx - 1, cy - 1, p2).set(cx + 1, cy + 1, p2).set(cx + 1, cy - 1, p2).set(cx - 1, cy + 1, p2);
          img.set(cx + 7, cy + 7, p2);                                  // Pünktchen dazwischen
        }
      }
      break;
    case 'diamonds':
      for (let y = r.y0 + 6, k = 0; y < r.y0 + (r.y1 - r.y0) - 8; y += 12, k++) {
        for (let x = r.x0 + (k % 2 ? 4 : 10); x < r.x1 - 3; x += 12) {
          const cx = X(x) + 3, cy = Y(y) + 3;
          for (let d = -2; d <= 2; d++) { const hw = 2 - Math.abs(d); H(cx - hw, cy + d, 2 * hw + 1, 1, p2); }
          img.set(cx, cy, r.paper);
        }
      }
      break;
    case 'lilien':
      for (let y = r.y0 + 7, k = 0; y < r.y0 + (r.y1 - r.y0) - 8; y += 13, k++) {
        for (let x = r.x0 + (k % 2 ? 5 : 12); x < r.x1 - 3; x += 14) lilie(X(x) + 3, Y(y), p2, P.cream3);
      }
      break;
    case 'tiles': {
      const ty = r.y0 + Math.floor((r.y1 - r.y0) * 0.5);
      const t0 = Y(ty), t1 = yEnd;
      H(x0, t0, w, t1 - t0, P.cream3);
      for (let y = Y(ty + 5); y < t1; y += 12) H(x0, y, w, 1, p2);
      for (let x = r.x0 + 5; x < r.x1; x += 10) H(X(x), t0, 1, t1 - t0, p2);
      // Glanz je Fliese oben links, Schatten unten rechts
      for (let y = Y(ty + 5) - 12; y < t1; y += 12) for (let x = X(r.x0 + 5) - 20; x < x0 + w; x += 20) {
        img.set(x + 2, y + 2, P.porcelain4).set(x + 3, y + 2, P.porcelain4).set(x + 2, y + 3, P.porcelain4);
        if (x + 19 < x0 + w && y + 11 < t1 && y + 11 >= t0) H(Math.max(x0, x + 2), y + 11, Math.min(17, x0 + w - x - 2), 1, P.cream2);
      }
      for (let x = X(r.x0 + 5); x < x0 + w; x += 20) H(x - 1, t0, 1, t1 - t0, P.cream2);
      // Holzleiste über den Fliesen (heute PAPER_D)
      H(x0, t0 - 3, w, 1, BIRKE[3]); H(x0, t0 - 2, w, 1, BIRKE[2]); H(x0, t0 - 1, w, 1, BIRKE[1]);
      break;
    }
    default:
      break;
  }
  // Sockelleiste (heute 3 px PAPER_D)
  const [l, b, d] = r.leiste;
  H(x0, yEnd, w, 1, l); H(x0, yEnd + 1, w, 4, b); H(x0, yEnd + 5, w, 1, d);
  H(x0, yEnd + 2, w, 1, l === P.pink4 ? P.pink4 : P.porcelain2);
}

function fussboden(r) {
  const x0 = X(r.x0), y = Y(r.y1), w = X(r.x1) - x0, h = 6;
  if (r.floor === 'fliesen') {
    for (let x = x0, i = 0; x < x0 + w; x += 8, i++) {
      const rosa = i % 2 === 0;
      const tw = Math.min(8, x0 + w - x);
      H(x, y, tw, h, rosa ? P.pink3 : P.cream3);
      H(x, y, tw, 1, rosa ? P.pink4 : P.porcelain4);
      H(x, y + h - 1, tw, 1, rosa ? P.pink2 : P.cream1);
    }
  } else if (r.floor === 'marmor') {
    H(x0, y, w, h, MARMOR.b);
    H(x0, y, w, 1, MARMOR.g); H(x0, y + 1, w, 1, MARMOR.l);
    for (let x = r.x0 + 2; x < r.x1; x += 12) {
      const ax = X(x);
      H(ax, y + 3, Math.min(8, x0 + w - ax), 1, MARMOR.ader);
      img.set(ax + 8, y + 2, MARMOR.ader).set(ax - 1, y + 4, MARMOR.ader);
    }
    H(x0, y + h - 1, w, 1, MARMOR.s);
  } else if (r.floor === 'parkett') {
    H(x0, y, w, h, BIRKE[3]);
    H(x0, y, w, 1, BIRKE[4]);
    for (let x = r.x0 + 3, i = 0; x < r.x1; x += 6, i++) {
      const ax = X(x);
      H(ax, y + 2, Math.min(6, x0 + w - ax), 2, i % 2 ? BIRKE[2] : BIRKE[3]);
      H(ax, y + 1, 1, 4, BIRKE[1]);
    }
    H(x0, y + h - 1, w, 1, BIRKE[1]);
  } else {
    H(x0, y, w, h, HOLZ[2]);
    H(x0, y, w, 1, HOLZ[3]); H(x0, y + 1, w, 1, HOLZ[4]);
    for (let x = r.x0 + 5; x < r.x1; x += 12) H(X(x), y + 1, 1, h - 1, HOLZ[1]);
    for (let x = r.x0 + 9; x < r.x1; x += 12) H(X(x), y + 3, 4, 1, HOLZ[1]);
    H(x0, y + h - 1, w, 1, HOLZ[1]);
  }
}

// ================================================================== Deko
function rahmen(p, w, h) {
  // Goldrahmen (lokal, 1 px Platz für den Umriss)
  p.rect(1, 1, w - 2, h - 2, GOLD[2]);
  p.rect(1, 1, w - 2, 1, GOLD[3]).rect(1, 1, 1, h - 2, GOLD[3]);
  p.rect(1, h - 2, w - 2, 1, GOLD[1]).rect(w - 2, 1, 1, h - 2, GOLD[1]);
  p.set(2, 2, GOLD[4]);
}

// ------------------------------------------------------------------ Fenster (Tag im Ortsbild, Nacht als Teil)
// Die Fenster zeichnen sich in ein eigenes Teil (lokal, 1 px Platz für den Umriss). nacht = true malt dasselbe
// Fenster mit Nachtglas: nachtblau mit Sternen, die Hügel vor dem Küchenfenster als dunkle Kuppen.
const KUECHENFENSTER = { x: X(224) - 1, y: Y(132) - 1 };
const BOGENFENSTER = [342, 462];
// Nachtglas wie im Schwimmbad und zu Hause (glassNight, oben night1, Glanz night3), Sterne fire4/lamp1 und weiß
const NG = { glas: P.glassNight, oben: P.night1, rand: P.night0, glanz: P.night3, huegel: P.night1, huegel2: P.night2 };
function stern(p, x, y, gross) {
  if (gross) p.rect(x, y, 2, 2, P.fire4).set(x, y - 1, P.lamp1).set(x + 1, y + 2, P.lamp1).set(x - 1, y + 1, P.lamp1).set(x + 2, y, P.lamp1);
  else p.rect(x, y, 2, 2, P.white).set(x, y, P.glint);
}

function kuechenfenster(p, nacht) {
  p.rect(1, 1, 32, 28, HOLZ[2]);
  p.rect(1, 1, 32, 1, HOLZ[3]).rect(1, 1, 1, 28, HOLZ[3]).rect(32, 1, 1, 28, HOLZ[1]).rect(1, 28, 32, 1, HOLZ[1]);
  if (!nacht) {
    p.rect(3, 3, 28, 24, GLAS[2]);
    p.ellipse(10, 27, 12, 6, P.green4); p.ellipse(26, 28, 9, 4, P.green3);
    p.rect(3, 3, 28, 1, GLAS[3]);
    for (let k = 0; k < 6; k++) p.set(6 + k, 12 - k, GLAS[4]).set(8 + k, 13 - k, GLAS[3]);
  } else {
    p.rect(3, 3, 28, 24, NG.glas);
    p.rect(3, 3, 28, 3, NG.oben);
    p.dither(3, 6, 28, 2, NG.oben, { only: NG.glas });
    p.ellipse(10, 27, 12, 6, NG.huegel2); p.ellipse(26, 28, 9, 4, NG.huegel);
    p.rect(3, 3, 28, 1, NG.rand);
    for (let k = 0; k < 5; k++) p.set(6 + k, 12 - k, NG.glanz);
    stern(p, 8, 6, true); stern(p, 24, 8, false); stern(p, 27, 4, false); stern(p, 21, 18, true);
  }
  p.rect(16, 3, 2, 24, HOLZ[2]).rect(16, 3, 1, 24, HOLZ[3]);
  p.rect(3, 14, 28, 2, HOLZ[2]).rect(3, 14, 28, 1, HOLZ[3]);
  p.rect(0, 29, 34, 3, HOLZ[3]).rect(0, 31, 34, 1, HOLZ[1]).rect(0, 29, 34, 1, HOLZ[4]);
}

/** Bogenfenster (lokal 34×70). i = welches Fenster (nachts Sterne je Fenster anders verteilt). */
function bogenfenster(p, nacht, i) {
  const G = nacht ? [null, null, NG.glas, NG.oben, NG.glanz] : GLAS;
  // Rahmen mit Rundbogen
  p.ellipse(16.5, 12, 15.5, 11, GOLD[2]); p.rect(1, 12, 32, 56, GOLD[2]);
  p.ellipse(16.5, 12, 12.5, 8.5, G[2]); p.rect(4, 12, 26, 53, G[2]);
  // Licht/Schatten am Rahmen
  for (let y = 0; y < 70; y++) for (let x = 0; x < 34; x++) {
    if (p.get(x, y) !== GOLD[2]) continue;
    if (p.get(x - 1, y) === null || p.get(x, y - 1) === null) p.set(x, y, GOLD[3]);
    else if (p.get(x + 1, y) === null || p.get(x, y + 1) === null) p.set(x, y, GOLD[1]);
  }
  // Glas: obere Zone (Tag heller, Nacht dunkler), Glanzstreifen
  for (let y = 0; y < 70; y++) for (let x = 0; x < 34; x++) if (p.get(x, y) === G[2] && y < 14) p.set(x, y, G[3]);
  if (!nacht) {
    for (let k = 0; k < 10; k++) { p.set(8 + k, 34 - k, GLAS[4]); p.set(9 + k, 34 - k, GLAS[3]); }
    p.set(9, 44, GLAS[4]).set(10, 43, GLAS[3]);
  } else {
    p.dither(4, 14, 26, 2, NG.oben, { only: NG.glas });
    for (let k = 0; k < 8; k++) p.set(8 + k, 33 - k, NG.glanz);
    // Sterne: je Fenster anders, nie auf den Sprossen (x 16/17, y 35/36)
    const STERNE = [[[8, 8, true], [23, 20, false], [7, 26, false], [24, 44, true], [10, 55, false]],
      [[23, 8, true], [8, 18, false], [25, 28, false], [8, 44, true], [23, 56, false]]][i % 2];
    for (const [sx, sy, gross] of STERNE) stern(p, sx, sy, gross);
  }
  // Sprossen
  p.rect(16, 4, 2, 62, GOLD[2]).rect(16, 4, 1, 62, GOLD[3]);
  p.rect(4, 35, 26, 2, GOLD[2]).rect(4, 35, 26, 1, GOLD[3]);
  p.rect(4, 14, 26, 1, GOLD[1]);
}

/**
 * Nachtglas als eigenes Teil: Pixel der Nachtfassung nur dort, wo die Tagfassung Glas zeigt (Rahmen, Sprossen,
 * Vorhänge und alles davor bleiben aus dem Ortsbild), innen(x, y) begrenzt lokal auf die Scheiben (die Tag-Hügel
 * des Küchenfensters reichen unter die Fensterbank). (ox, oy) = HD-Ecke des Teils im Ortsbild; das Teil liegt
 * auf geraden HD-px, damit sein Anker (unten links) auf einen ganzen logischen Punkt fällt.
 */
function nachtglas(ox, oy, w, h, zeichne, glas, innen = () => true) {
  const tag = new Sprite(w, h), nacht = new Sprite(w, h);
  zeichne(tag, false); zeichne(nacht, true);
  const x0 = ox - (ox & 1), y0 = oy - (oy & 1);
  const W = w + (ox - x0) + ((w + ox - x0) & 1), Hh = h + (oy - y0) + ((h + oy - y0) & 1);
  const s = new Sprite(W, Hh);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (glas.has(tag.get(x, y)) && innen(x, y)) s.set(ox - x0 + x, oy - y0 + y, nacht.get(x, y));
  }
  return { sprite: s, lx: x0 / 2, ly: (y0 + Hh) / 2 - TOP };
}

function deko() {
  // --- Küche: Fenster mit Holzrahmen (box 224,132,16,14), Fensterbank
  piece(KUECHENFENSTER.x, KUECHENFENSTER.y, 34, 34, (p) => kuechenfenster(p, false), HOLZ[0]);
  // Tellerbord (186,140,28,2) mit Konsolen, Teller (box 188+i*7, 134, 5, 6) mit rosa Blümchen
  piece(X(186) - 1, Y(134) - 1, 60, 22, (p) => {
    for (let i = 0; i < 4; i++) {
      const R0 = i % 2 ? RAMPS.porcelain : GLAS;
      const cx = 2 * 7 * i + 5.5, cy = 6.5;
      p.ellipse(cx, cy, 4.5, 5.5, R0[3]);
      p.ellipse(cx, cy, 2.5, 3.5, R0[2]);
      p.set(Math.round(cx) - 3, 3, P.white);
      p.rect(Math.round(cx) - 1, 6, 2, 2, ROSA[2]).set(Math.round(cx) - 1, 6, ROSA[3]);
    }
    p.rect(1, 13, 56, 4, HOLZ[2]).rect(1, 13, 56, 1, HOLZ[3]).rect(1, 16, 56, 1, HOLZ[1]);
    for (const k of [4, 50]) p.rect(k, 17, 3, 3, HOLZ[1]).rect(k, 17, 1, 3, HOLZ[2]);
  }, 'auto');

  // --- Ballsaal: zwei hohe Bogenfenster mit Vorhängen und Goldstange
  for (const fx of BOGENFENSTER) {
    piece(X(fx) - 1, Y(132) - 1, 34, 70, (p) => bogenfenster(p, false, 0), GOLD[0]);
    // Vorhänge links und rechts (vorhang fx−4 / fx+16, y 130, h 30), Raffhalter Gold
    for (const [vx, links] of [[fx - 4, true], [fx + 16, false]]) {
      const ox = X(vx), oy = Y(130);
      piece(ox - 2, oy - 1, 12, 63, (p) => {
        const tie = 48;
        for (let y = 1; y < 61; y++) for (let x = 2; x < 10; x++) {
          const k = (x - 2) % 4;
          p.set(x, y, k === 0 ? ROSA[3] : k === 3 ? ROSA[1] : ROSA[2]);
        }
        p.rect(links ? 2 : 9, 1, 1, 60, links ? ROSA[3] : ROSA[1]);
        p.rect(2, 1, 8, 1, ROSA[3]);
        p.rect(2, tie, 8, 2, GOLD[2]).rect(2, tie, 8, 1, GOLD[3]);
        p.set(links ? 9 : 2, tie + 2, GOLD[1]).set(links ? 9 : 2, tie + 3, GOLD[2]);
      }, ROSA[0]);
    }
    // Vorhangstange (R(fx−5, 128, 26, 2))
    piece(X(fx - 5) - 2, Y(128) - 2, 56, 8, (p) => {
      p.rect(2, 2, 52, 3, GOLD[2]).rect(2, 2, 52, 1, GOLD[3]).rect(2, 4, 52, 1, GOLD[1]);
      p.circle(2.5, 3.5, 2, GOLD[2]); p.circle(53.5, 3.5, 2, GOLD[2]);
      p.set(2, 2, GOLD[4]).set(53, 2, GOLD[4]);
    }, GOLD[0]);
  }

  // --- Halle: Bild mit Pony und Hügel (box 282,136,14,11)
  piece(X(282) - 1, Y(136) - 1, 30, 24, (p) => {
    rahmen(p, 30, 24);
    p.rect(3, 3, 24, 18, GLAS[3]);
    p.ellipse(9, 22, 14, 9, P.green4); p.ellipse(24, 23, 10, 8, P.grass4);
    p.rect(3, 19, 24, 2, P.grass4);
    // Pony (weiß) mit rosa Mähne, Blick nach rechts
    p.rect(9, 11, 10, 5, P.cream3).rect(9, 15, 10, 1, P.cream1);
    p.rect(17, 7, 4, 5, P.cream3).rect(19, 9, 3, 3, P.cream3);
    p.rect(16, 7, 2, 4, ROSA[2]).set(17, 6, ROSA[2]).rect(7, 11, 2, 3, ROSA[2]).set(6, 13, ROSA[2]);
    for (const lx of [10, 12, 15, 17]) p.rect(lx, 16, 1, 3, P.cream1);
    p.set(19, 8, P.eye).set(21, 11, P.cheek);
    p.set(5, 5, P.yellow3).set(6, 5, P.yellow2).set(5, 6, P.yellow2).set(6, 6, P.yellow2);   // Sonne
  }, GOLD[0]);

  // --- Turmzimmer: rundes Fenster mit Sternen (map 11×10 bei 240,66)
  rundfenster(X(240) + 11, Y(66) + 10, 10, [P.blue1, P.blue1, P.blue2, P.blue3, P.blue4], true);

  // --- Galerie: Bild mit Schloss (box 296,64,14,12)
  piece(X(296) - 1, Y(64) - 1, 30, 26, (p) => {
    rahmen(p, 30, 26);
    p.rect(3, 3, 24, 20, GLAS[3]);
    p.rect(3, 19, 24, 4, P.green4); p.rect(3, 19, 24, 1, P.green3);
    // Schlösschen
    p.rect(8, 11, 14, 9, STEIN.b).rect(8, 11, 1, 9, STEIN.l).rect(21, 11, 1, 9, STEIN.s);
    for (const zx of [8, 12, 16, 20]) p.rect(zx, 10, 2, 1, STEIN.b);
    p.rect(14, 15, 2, 5, P.walnut2).set(14, 15, P.walnut3);
    p.rect(6, 9, 4, 11, STEIN.b).rect(20, 9, 4, 11, STEIN.b).rect(23, 9, 1, 11, STEIN.s);
    for (const [tx, sp] of [[8, 0], [22, 0]]) {
      p.set(tx, 4 + sp, DACH[2]).rect(tx - 1, 5, 2, 2, DACH[2]).rect(tx - 2, 7, 4, 2, DACH[2]).set(tx - 2, 7, DACH[3]);
      p.set(tx - 1, 5, DACH[3]);
    }
    p.set(9, 13, GLAS[2]).set(21, 13, GLAS[2]);
  }, GOLD[0]);

  // --- Thronsaal: Baldachin (376,68,68,4) mit Bogenkante und Seitenvorhängen bis 97
  piece(X(376) - 1, Y(68) - 1, 138, 62, (p) => {
    // Seitenbahnen (ROSA_D) mit Falten und Goldquaste
    for (const sx of [1, 129]) {
      for (let y = 9; y < 57; y++) for (let x = sx; x < sx + 8; x++) {
        const k = (x - sx) % 4;
        p.set(x, y, k === 0 ? ROSA[2] : k === 3 ? ROSA[0] : ROSA[1]);
      }
      p.rect(sx, 56, 8, 2, GOLD[2]).rect(sx, 56, 8, 1, GOLD[3]);
      p.rect(sx + 2, 58, 4, 2, GOLD[1]).rect(sx + 3, 58, 1, 2, GOLD[2]);
    }
    // Volant: Bogenkante (8 Bögen)
    for (let i = 0; i < 8; i++) {
      const cx = 1 + (X(378 + i * 8) - X(376)) + 5.5;
      p.ellipse(cx, 9, 6, 3.5, ROSA[2]);
      p.rect(Math.round(cx) - 1, 11, 2, 1, ROSA[3]);
      p.set(Math.round(cx), 13, GOLD[2]);
    }
    // Querbehang
    p.rect(1, 1, 136, 8, ROSA[2]);
    p.rect(1, 1, 136, 2, GOLD[2]).rect(1, 1, 136, 1, GOLD[3]);
    p.rect(1, 3, 136, 1, ROSA[3]);
    p.rect(1, 8, 136, 1, ROSA[1]);
    for (let x = 6; x < 134; x += 16) p.set(x, 5, GOLD[2]).set(x + 1, 5, GOLD[3]);
  }, ROSA[0]);

  // Wandbehänge (bx 346/466: 12×30 bei y 64, Schwalbenschwanz unten, Krone)
  for (const bx of [346, 466]) {
    piece(X(bx) - 3, Y(64) - 3, 30, 66, (p) => {
      const o = 3;
      p.rect(o, o, 24, 56, ROT[2]);
      p.rect(o, o + 56, 8, 6, ROT[2]).rect(o + 16, o + 56, 8, 6, ROT[2]);
      p.rect(o + 8, o + 56, 8, 1, ROT[2]).rect(o + 9, o + 57, 6, 1, ROT[2]).rect(o + 10, o + 58, 4, 1, ROT[2]);
      p.rect(o, o, 2, 62, ROT[3]).rect(o + 22, o, 2, 62, ROT[1]);
      p.rect(o + 2, o + 2, 1, 54, GOLD[2]).rect(o + 21, o + 2, 1, 54, GOLD[1]);   // Goldborte
      p.rect(o + 2, o + 55, 20, 1, GOLD[2]);
      // Stange oben
      p.rect(1, 1, 28, 3, GOLD[2]).rect(1, 1, 28, 1, GOLD[3]).rect(1, 3, 28, 1, GOLD[1]);
      // Krone (map 5×3 bei bx+3, 72)
      const kx = o + 6, ky = o + 16;
      p.rect(kx, ky + 2, 10, 4, GOLD[2]).rect(kx, ky + 2, 10, 1, GOLD[3]);
      for (const k of [0, 4, 8]) p.rect(kx + k, ky, 2, 2, GOLD[2]);
      p.set(kx, ky, GOLD[3]).set(kx + 4, ky, GOLD[4]);
      p.rect(kx, ky + 5, 10, 1, GOLD[1]);
      p.set(kx + 4, ky + 3, P.blue2).set(kx + 5, ky + 3, P.blue3).set(kx + 1, ky + 3, P.pink3).set(kx + 8, ky + 3, P.pink3);
      // Herz darunter
      const hx = o + 8, hy = o + 30;
      p.rect(hx, hy, 3, 2, P.pink3).rect(hx + 5, hy, 3, 2, P.pink3).rect(hx, hy + 1, 8, 2, P.pink3).rect(hx + 1, hy + 3, 6, 1, P.pink3).rect(hx + 3, hy + 4, 2, 1, P.pink3);
      p.set(hx + 1, hy, P.pink4);
    }, ROT[0]);
  }

  // roter Läufer im Thronsaal (372, FLOOR_Y[1], 76, 2)
  const lx = X(372), ly = Y(FLOOR_Y[1]);
  H(lx, ly, 152, 4, ROT[2]); H(lx, ly, 152, 1, ROT[3]); H(lx, ly + 3, 152, 1, ROT[1]);
  for (let x = lx + 6; x < lx + 150; x += 12) img.set(x, ly + 1, GOLD[3]).set(x + 1, ly + 2, GOLD[2]);
  H(lx, ly, 2, 4, GOLD[2]); H(lx + 150, ly, 2, 4, GOLD[1]);
}

// ================================================================== Treppe
function treppe() {
  const n = 8, x0 = STAIR.bottomX - 4, x1 = STAIR.topX + 2;
  const y0 = FLOOR_Y[0], y1 = FLOOR_Y[1];
  const sw = (x1 - x0) / n, st = (y0 - y1) / n;
  // Stufen wie heute (jede bis zum Boden gefüllt), danach Wange und Schatten unter der Treppe
  const mask = new Set();
  for (let i = 0; i < n; i++) {
    const sx = Math.round(x0 + i * sw), sy = Math.round(y0 - (i + 1) * st);
    const hx = X(sx), hy = Y(sy), w = X(sx + Math.ceil(sw) + 1) - hx, h = Y(y0) - hy;
    H(hx, hy, w, h, MARMOR.b);
    for (let y = hy; y < hy + h; y++) for (let x = hx; x < hx + w; x++) mask.add(y * img.w + x);
    H(hx, hy, w, 1, MARMOR.g); H(hx, hy + 1, w, 1, MARMOR.l);
    H(hx, hy + 2, w, 1, MARMOR.s);
    H(hx, hy + 3, 1, 12, MARMOR.l);                                   // Lichtkante an der Stufenstirn
  }
  const ax0 = X(x0), ay0 = Y(y0), slope = (Y(y1) - Y(y0)) / (X(x1) - X(x0));
  for (const k of mask) {
    const x = k % img.w, y = (k - x) / img.w;
    const d = y - (ay0 + (x - ax0) * slope);                           // Abstand unter der Stufenlinie
    if (d >= 6 && d < 7) img.set(x, y, MARMOR.l);
    else if (d >= 7 && d < 11) img.set(x, y, MARMOR.s);
    else if (d >= 11 && d < 12) img.set(x, y, P.lavender2);
    else if (d >= 12) img.set(x, y, (x + y) % 23 === 0 ? MARMOR.ader : P.lavender3);
  }
  // roter Läufer an der Unterkante
  H(X(x0), Y(y0 - 1), X(x1) - X(x0), 1, ROT[2]); H(X(x0), Y(y0 - 1) + 1, X(x1) - X(x0), 1, ROT[1]);
  // Handlauf: gerade von (x0+2, y0−14) nach (x1, y1−14)
  const ax = X(x0 + 2), ay = Y(y0 - 14), bx = X(x1), by = Y(y1 - 14);
  const railY = (x) => ay + ((x - ax) / (bx - ax)) * (by - ay);
  // Pfosten alle 2 Stufen (heute 14 hoch) vom Handlauf bis zur Stufe
  for (let i = 0; i <= n; i += 2) {
    const px = X(Math.round(x0 + i * sw) + 2), top = Math.round(railY(px)), bot = Y(Math.round(y0 - i * st));
    const dick = i === 0 ? 4 : 2;
    H(px, top, dick, bot - top, GOLD[2]); H(px, top, 1, bot - top, GOLD[3]); H(px + dick - 1, top, 1, bot - top, GOLD[1]);
    if (i === 0) { img.rect(px - 1, top - 3, 6, 3, GOLD[2]); img.rect(px - 1, top - 3, 6, 1, GOLD[3]).set(px, top - 3, GOLD[4]); }
  }
  for (let x = ax; x <= bx; x++) {
    const y = Math.round(railY(x));
    img.set(x, y - 1, GOLD[3]).set(x, y, GOLD[2]).set(x, y + 1, GOLD[2]).set(x, y + 2, GOLD[1]);
  }
}

// ================================================================== Wände und Türen
function waende() {
  for (let i = 0; i < WALLS.length; i++) {
    const x0 = WALLS[i][0], x1 = WALLS[i][1], aussen = i === 0 || i === WALLS.length - 1;
    const hx0 = X(x0), hw = X(x1) - hx0;
    // ganze Säule (inklusive Geschossband) in Stein bzw. Marmor
    const top = Y(CEIL_Y[1]), bot = Y(FLOOR_Y[0]);
    for (let c = 0; c < hw; c++) {
      let col;
      if (aussen) {
        const innen = i === 0 ? c === hw - 1 : c === 0;
        const licht = i === 0 ? c === 0 : c === 1;
        col = innen ? STEIN.d : licht ? STEIN.l : (i === 0 ? c >= hw - 3 : c >= hw - 2) ? STEIN.m : STEIN.b;
      } else {
        col = c === 0 || c === hw - 1 ? MARMOR.s : c === 1 ? MARMOR.l : c === hw - 2 ? P.porcelain1 : MARMOR.b;
      }
      H(hx0 + c, top, 1, bot - top, col);
    }
    if (aussen) for (let y = top + 6; y < bot; y += 12) H(hx0 + (i === 0 ? 1 : 1), y, hw - 2, 1, STEIN.m);
    else for (let y = top + 9; y < bot; y += 23) { img.set(hx0 + 3, y, MARMOR.ader).set(hx0 + 4, y + 1, MARMOR.ader).set(hx0 + 4, y + 2, MARMOR.ader).set(hx0 + 5, y + 3, MARMOR.ader); }
    for (let lvl = 0; lvl < 2; lvl++) {
      if (aussen && lvl === 1) continue;
      const tb = FLOOR_Y[lvl], tt = tb - DOOR_H;
      const ty = Y(tt), by = Y(tb);
      // Laibung im Durchgang
      H(hx0, ty, hw, by - ty, aussen ? STEIN.s : MARMOR.s);
      H(hx0, ty, hw, 3, aussen ? STEIN.d : P.lavender2);
      H(hx0, ty + 3, 1, by - ty - 3, aussen ? STEIN.m : MARMOR.b);
      H(hx0 + hw - 1, ty + 3, 1, by - ty - 3, aussen ? STEIN.d : P.lavender2);
      // Goldpfosten links und rechts
      for (const [px, links] of [[hx0 - 2, true], [X(x1), false]]) {
        H(px, ty, 2, by - ty, GOLD[2]);
        H(links ? px : px + 1, ty, 1, by - ty, links ? GOLD[3] : GOLD[1]);
        H(px, by - 3, 2, 3, GOLD[1]); H(px, by - 3, 1, 1, GOLD[3]);
      }
      // Kapitell über der Tür (R(x0−2, tuer−2, x1−x0+4, 2) + Punkte)
      piece(hx0 - 5, ty - 5, hw + 10, 9, (p) => {
        p.rect(1, 1, hw + 8, 4, GOLD[2]);
        p.rect(1, 1, hw + 8, 1, GOLD[3]).set(2, 1, GOLD[4]);
        p.rect(1, 4, hw + 8, 1, GOLD[1]);
        p.rect(1, 5, 2, 2, GOLD[2]).rect(hw + 7, 5, 2, 2, GOLD[2]).set(2, 6, GOLD[1]).set(hw + 8, 6, GOLD[1]);
      }, GOLD[0]);
    }
  }
  // Deckenleisten: OG unter dem Mauerband, EG unter dem Geschossband
  const lx = X(CL), lw = X(CR) - lx, oy = Y(CEIL_Y[1] - 3);
  H(lx, oy, lw, 1, STEIN.m); H(lx, oy + 1, lw, 4, STEIN.s); H(lx, oy + 5, lw, 1, STEIN.d);
  for (let x = lx + 3; x < lx + lw - 2; x += 6) H(x, oy + 2, 2, 2, STEIN.m);
  const ex = X(CL + 4), ew = X(CR - 4) - ex, ey = Y(CEIL_Y[0] - 2);
  H(ex, ey, ew, 1, MARMOR.l); H(ex, ey + 1, ew, 2, MARMOR.s); H(ex, ey + 3, ew, 1, P.lavender2);
}

// ================================================================== Ortsbild
garten();
schloss();
for (const r of ZIMMER) { tapete(r); fussboden(r); }
deko();
treppe();
waende();

// ================================================================== bewegte Teile (backdropDyn)
/** Wimpel 9×3 logisch, flatternd: f = 0/1 wie heute (Stück 1 hebt/senkt sich). */
function wimpel(ramp, f) {
  const s = new Sprite(22, 10);
  s.part((p) => {
    const y0 = 2;
    p.rect(1, y0 + 2 * f, 10, 4, ramp[2]);
    p.rect(11, y0 + 2 - 2 * f, 6, 4, ramp[2]);
    p.rect(17, y0 + 2, 2, 2, ramp[2]).set(19, y0 + 2, ramp[2]);
    p.rect(1, y0 + 2 * f, 10, 1, ramp[3]);
    p.rect(11, y0 + 2 - 2 * f, 6, 1, ramp[3]);
    p.rect(1, y0 + 2 * f + 3, 10, 1, ramp[1]);
    p.rect(11, y0 + 5 - 2 * f, 6, 1, ramp[1]);
    p.set(3, y0 + 2 * f + 1, ramp[4]);
  }, ramp[0]);
  return s;
}

/** Falter: Körper inkSoft, zwei Flügel; w = 0 Flügel unten, 1 Flügel oben. */
function falter(ramp, w) {
  const s = new Sprite(12, 10);
  s.part((p) => {
    if (w) {
      p.rect(1, 1, 4, 4, ramp[2]).rect(7, 1, 4, 4, ramp[2]);
      p.set(2, 2, ramp[4]).set(8, 2, ramp[4]);
      p.rect(2, 5, 2, 2, ramp[3]).rect(8, 5, 2, 2, ramp[3]);
    } else {
      p.rect(1, 3, 4, 3, ramp[2]).rect(7, 3, 4, 3, ramp[2]);
      p.set(2, 3, ramp[4]).set(8, 3, ramp[4]);
      p.rect(2, 6, 2, 1, ramp[3]).rect(8, 6, 2, 1, ramp[3]);
    }
    p.rect(5, 2, 2, 6, P.inkSoft);
    p.set(5, 1, P.inkSoft).set(6, 1, P.inkSoft);
  }, ramp[0]);
  return s;
}

const sheet = new SheetBuilder('ort-schloss');
sheet.add('ort.schloss', img);
for (const [farbe, ramp] of [['blau', [DACH[1], DACH[2], DACH[3], DACH[4], P.white]], ['rosa', ROSA]]) {
  for (let f = 0; f < 2; f++) {
    sheet.add(`ort.schloss.wimpel.${farbe}.${f}`, wimpel(ramp, f), { tag: `ort.schloss.wimpel.${farbe}`, duration: 600, pivot: { x: 1, y: 2 } });
  }
}
for (const [farbe, ramp] of [['rosa', ROSA], ['gelb', RAMPS.yellow]]) {
  for (let w = 0; w < 2; w++) {
    sheet.add(`ort.schloss.falter.${farbe}.${w}`, falter(ramp, w), { tag: `ort.schloss.falter.${farbe}`, duration: 250, pivot: { x: 5, y: 4 } });
  }
}
// Nachtglas der Fenster (backdropDyn nachts): Küchenfenster und die zwei Bogenfenster im Ballsaal
const GLAS_TAG = new Set([GLAS[2], GLAS[3], GLAS[4], P.green3, P.green4]);
const nachtTeile = [
  ['ort.schloss.kuechenfenster.nacht', nachtglas(KUECHENFENSTER.x, KUECHENFENSTER.y, 34, 34, kuechenfenster, GLAS_TAG,
    (x, y) => x >= 3 && x < 31 && y >= 3 && y < 27)],
  ...BOGENFENSTER.map((fx, i) => [`ort.schloss.bogenfenster.${i ? 'rechts' : 'links'}.nacht`,
    nachtglas(X(fx) - 1, Y(132) - 1, 34, 70, (p, nacht) => bogenfenster(p, nacht, i), GLAS_TAG)]),
];
for (const [name, t] of nachtTeile) {
  sheet.add(name, t.sprite);
  console.log(`${name}: ${t.sprite.w}×${t.sprite.h}, Anker unten links = logisch (${t.lx}, ${t.ly})`);
}
sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) {
  const { contactSheet } = await import('../../../../tools/pixel/lib.mjs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = join(tmpdir(), 'puppenstube-pixel');
  // Ortsbild in 1× auf Himmel, Tag und Nacht übereinander, dazu die Teile vergrößert
  const himmel = new Sprite(img.w, img.h);
  for (let y = 0; y < img.h; y++) himmel.rect(0, y, img.w, 1, y < img.h * 0.5 ? P.sky1 : P.sky3);
  himmel.blit(img, 0, 0);
  himmel.toPNG(join(dir, 'ort-schloss-tag.png'));
  himmel.night().toPNG(join(dir, 'ort-schloss-nacht.png'));
  console.log('Vorschau:', join(dir, 'ort-schloss-tag.png'));
  sheet.items.length > 1 && contactSheet(join(dir, 'ort-schloss-teile.png'), sheet.items.slice(1).map((i) => i.sprite), { scale: 6, cols: 8, night: true });
}
