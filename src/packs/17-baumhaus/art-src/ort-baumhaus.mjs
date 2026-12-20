// Hintergrund des Ortes 'baumhaus' (Pack 17-baumhaus.js, Funktion hintergrund) in HD (2×).
// Start: node src/packs/17-baumhaus/art-src/ort-baumhaus.mjs [--vorschau]
//
// Bestand (Frame-Name → Herkunft im Pack-Code), nur Ortsbild; die Objekte (Luke, Seilbahn, Fernrohr, Kissenecke,
// Geheimkiste, Rutsche, Fahne, Lichterkette, Vogelhaus, Windspiel …) zeichnet das Objektblatt 'baumhaus'.
//   ort.baumhaus   800×528 (2·L.width 400 × 2·PS.MAX_H 264), Pixel (0,0) = logisch (0, −48 = −TOP).
//                  Inhalt = alles Statische aus hintergrund(Ar, S):
//                  - Garten weit unten (y 204–216, Gras hell)
//                  - Baumkrone hinten (fernL, ohne Umriss): Rechtecke (0,20,90,110) (20,0,120,40) (300,10,100,120)
//                    (260,−10,120,40) (0,130,46,40) (360,130,40,50) und das Band unter der Plattform (0,168,400,36)
//                  - Stamm (186–214, 174–214) mit Astloch, Äste links (0–100, y 118–124, Vogelhaus hängt bei x 35)
//                    und rechts (340–400, y 104–109), sechs Ast-Stufen unter der Plattform nach links und rechts
//                  - zehn Laubbüschel an den Rändern (busch(x, y, w, h), Theme laub/laubDunkel/laubHell)
//                  - Strickleiter unter der Luke (Seile x 97 und 108, Sprossen alle 6 px ab y 178)
//                  - Plattform (52–350, Oberkante BODEN 168 = Laufweg 64–336), Fugen alle 14 px, Schatten darunter
//                  - Geländer links (50–64) und rechts (338–352), 18 hoch
//                  - Hütte (Raum huette 150–270, DECKE 112 bis BODEN 168): Bretterwand (Tapete #f6e2c0/#ecd0a4),
//                    Seitenpfosten über den Türöffnungen (146–150 und 270–274, y 110–136), Fenster (203,124,16,13)
//                    mit Sprossen und Fensterbrett, gemalte Sonne (166,128,12,10)
//                  - Stufendach (8 Reihen à 2 px, dachY(x) = Oberkante, damit Schnee passt), Traufe y 111
//   ort.baumhaus.fenster.nacht  44×36 (logisch 22×18, linke obere Ecke bei (200, 122)): nur Fenster und Fensterbrett
//                  mit Nachthimmel und Sternen statt Taghimmel, Laub als dunkle Umrisse; backdropDyn (bewegt) legt es
//                  nachts über das Ortsbild (wie die Hausfenster: Dunkelblau mit Sternen), in der Dämmerung eingeblendet.
// Nicht im Bild (bleibt Code in backdropDyn bewegt): wiegende Blätter, Glühwürmchen nachts.
// Sonst keine Nachtfassung: nachts dunkelt der Kern ab, das Bild zeigt nichts anderes.
// Themenfarben: Laub/Gras/Dach stehen in den Standardrampen (green, grass, leaf, roof), deren Mitte die heutigen
// Rückfallfarben sind (laub = green2, laubDunkel = leaf2, laubHell = grass3, gras = grass2).
import { Sprite, RAMPS } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// Maße aus 17-baumhaus.js (logisch)
const BREITE = 400, TOP = 48, MAX_H = 264;
const BODEN = 168, DECKE = 112, HX0 = 150, HX1 = 270;
const W = 2 * BREITE, H = 2 * MAX_H;
const X = (x) => 2 * x;               // logisch → HD
const Y = (y) => 2 * (y + TOP);

// Rampen [Umriss, Schatten, Grund, Licht, Glanz]
const GR = RAMPS.grass, LB = RAMPS.green, LF = RAMPS.leaf, WD = RAMPS.wood, BI = RAMPS.birch, RF = RAMPS.roof;
const WN = RAMPS.walnut;
const BARK = [WD[0], RAMPS.soil[2], WD[1], WD[2], WD[3]];     // Stamm und Äste: Grund = woodDark
const ROPE = [BI[0], BI[1], RAMPS.sand[1], BI[3], BI[4]];      // Seil (#d2ad72 ≈ sand1)

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Sichel unten rechts eines Laubballens: im Kreis (cx,cy,r), nicht im nach oben links versetzten Kreis. */
function sichel(s, cx, cy, r, c, only, { dx = -1.5, dy = -2 } = {}) {
  for (let y = Math.floor(cy - r * 0.35); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r * 0.1); x <= Math.ceil(cx + r); x++) {
      const a = ((x - cx) ** 2 + (y - cy) ** 2) / (r + 0.25) ** 2;
      const b = ((x - cx - dx) ** 2 + (y - cy - dy) ** 2) / (r + 0.25) ** 2;
      if (a > 1 || b <= 1) continue;
      if (only && !only.includes(s.get(x, y))) continue;
      s.set(x, y, c);
    }
  }
}

/** Kleiner Lichtbogen oben links eines Ballens. */
function lichtbogen(s, cx, cy, r, c, only, d = 1) {
  for (let y = Math.floor(cy - r); y <= cy - r * 0.3; y++) {
    for (let x = Math.floor(cx - r * 0.85); x <= cx + r * 0.1; x++) {
      const a = ((x - cx) ** 2 + (y - cy) ** 2) / (r - 0.75) ** 2;
      const b = ((x - cx + d) ** 2 + (y - cy + d * 1.3) ** 2) / (r - 0.75) ** 2;
      if (a > 1 || b <= 1) continue;
      if (only && !only.includes(s.get(x, y))) continue;
      s.set(x, y, c);
    }
  }
}

// ---------------------------------------------------------------- Garten weit unten
function garten(s) {
  const r = rng(3);
  s.rect(0, Y(204), W, H - Y(204), GR[4]);
  s.rect(0, Y(204), W, 2, GR[3]);
  s.dither(0, Y(204) + 2, W, 2, GR[3]);
  for (let i = 0; i < 26; i++) {                                   // Grasbüschel und Blümchen, weit weg
    const x = Math.floor(r() * (W - 6)), y = Y(205) + 2 + Math.floor(r() * 16);
    s.set(x, y, GR[3]).set(x + 2, y, GR[3]).set(x + 1, y - 1, GR[3]);
    if (i % 4 === 0) s.set(x + 4, y - 2, i % 8 ? RAMPS.pink[3] : RAMPS.yellow[3]);
  }
}

// ---------------------------------------------------------------- Krone hinten (hell, ohne Umriss)
const KRONE = [[0, 20, 90, 110], [20, 0, 120, 40], [300, 10, 100, 120], [260, -10, 120, 40], [0, 130, 46, 40], [360, 130, 40, 50], [0, BODEN, BREITE, 204 - BODEN]];

function krone(s) {
  const r = rng(11);
  const base = GR[3], dark = GR[2], hi = GR[4];
  const k = new Sprite(W, H);
  const rand = (lo, n) => lo + Math.floor(r() * n);
  const rand2 = () => 17 + Math.floor(r() * 9);
  const rand3 = () => 15 + Math.floor(r() * 8);
  const kanten = [];
  for (const [x, y, w, h] of KRONE) {
    const x0 = X(x), y0 = Y(y), x1 = X(x + w), y1 = Y(y + h);
    k.rrect(x0, y0, x1 - x0, y1 - y0, base, 4);
    const unten = y + h >= 204;
    for (let bx = x0 + 8; bx < x1 - 4; bx += rand2()) {
      if (y !== BODEN) kanten.push([bx, y0 + 4, rand(8, 4), 'o']);   // unter der Plattform: Himmel endet am Boden
      kanten.push(unten ? [bx, y1 - 1, rand(5, 3), 'u'] : [bx, y1 - 5, rand(8, 4), 'u']);
    }
    for (let by = y0 + 12; by < y1 - 8; by += rand3()) {
      kanten.push([x0 + 4, by, rand(8, 4), 'l']);
      kanten.push([x1 - 4, by, rand(8, 4), 'r']);
    }
  }
  for (const [cx, cy, rr] of kanten) k.circle(cx, cy, rr, base);
  // Laubballen innen (groß, locker verteilt): Sicheln unten rechts
  const inner = [];
  for (let gy = 0, row = 0; gy < H; gy += 30, row++) {
    for (let gx = row % 2 ? 22 : 0; gx < W; gx += 44) {
      const cx = gx + rand(0, 10), cy = gy + rand(0, 8);
      if (k.get(cx, cy) === base && k.get(cx, cy + 14) === base) inner.push([cx, cy, rand(11, 5)]);
    }
  }
  inner.forEach(([cx, cy, rr], i) => { if (i % 3 === 0) sichel(k, cx, cy, rr, dark, [base], { dx: -1.5, dy: -1.5 }); });
  // Kanten unten/rechts mit Sichel, oben/links mit Lichtbogen (Licht von oben links)
  for (const [cx, cy, rr, side] of kanten) {
    if (side === 'u' || side === 'r') sichel(k, cx, cy, rr, dark, [base], { dx: -1, dy: -1.5 });
  }
  let n = 0;
  for (const [cx, cy, rr, side] of kanten) if ((side === 'o' || side === 'l') && n++ % 2 === 0) lichtbogen(k, cx, cy, rr, hi, [base], 1.5);
  n = 0;
  for (const [cx, cy, rr] of inner) if (n++ % 3 !== 0) lichtbogen(k, cx, cy, rr, hi, [base], 1.5);
  s.blit(k);
}

// ---------------------------------------------------------------- Stamm und Äste
function astPoly(p, pts, c) { p.poly(pts, c); }

function stamm(s) {
  s.part((p) => {
    const x0 = X(186), x1 = X(214), y0 = Y(BODEN + 6), y1 = Y(214);
    p.rect(x0, y0, x1 - x0, y1 - y0, BARK[2]);
    p.poly([[x0 - 7, y1], [x0, y1 - 12], [x0, y1]], BARK[2]);          // Wurzelansatz
    p.poly([[x1 + 7, y1], [x1, y1 - 12], [x1, y1]], BARK[2]);
    p.rect(X(190), y0, 8, y1 - y0, BARK[3]);                            // Lichtstreifen (HOLZ)
    p.rect(X(190), y0, 1, y1 - y0, BARK[4]);
    p.rect(x1 - 4, y0, 4, y1 - y0, BARK[1]);                            // Schatten rechts
    for (const [gx, gy, gl] of [[x0 + 16, y0 + 10, 26], [x0 + 24, y0 + 40, 22], [x0 + 32, y0 + 6, 18], [x0 + 40, y0 + 52, 20], [x0 + 18, y0 + 58, 16]]) {
      p.rect(gx, gy, 1, gl, BARK[1]);                                   // Rindenfurchen
      p.rect(gx + 1, gy + 2, 1, gl - 4, BARK[3]);
    }
    // Astloch (R(205, 182, 2, 10, DUNKEL))
    p.ellipse(X(206), Y(187), 3, 9, BARK[0]);
    p.ellipse(X(206) - 1, Y(187) - 1, 2, 7, WN[1]);
    p.rect(X(206) - 4, Y(187) - 10, 2, 4, BARK[3]);
  }, BARK[0]);
}

function aeste(s) {
  // Äste unter der Plattform (je sechs Stufen R(160 - i·14, 175 + i·4, 16, 3)): schräg nach außen unten
  for (const dir of [-1, 1]) {
    const ax = dir < 0 ? X(178) : X(222), ay = Y(176);
    const ex = dir < 0 ? X(90) : X(312), ey = Y(197);
    const tx = Math.round(ax + (ex - ax) * 0.55), ty = Math.round(ay + (ey - ay) * 0.55);
    s.part((p) => {
      p.thickLine(ax, ay + 2, ex + dir * -24, ey - 4, 3.2, BARK[2]);
      p.thickLine(ex + dir * -24, ey - 4, ex, ey, 2.4, BARK[2]);
      p.shadeShape(BARK[2], BARK, { depth: 1, highlight: 1 });
      // Zweiglein mit Blatt
      p.line(tx, ty - 3, tx + dir * 6, ty - 10, BARK[2]).line(tx + 1, ty - 3, tx + 1 + dir * 6, ty - 10, BARK[2]);
    }, BARK[0]);
    blatt(s, tx + dir * 6, ty - 10, dir);
  }
  // Ast links (Vogelhaus hängt bei x 35): R(0,118,80,5) + R(80,121,20,3)
  s.part((p) => {
    astPoly(p, [[0, Y(118)], [X(80), Y(118)], [X(100), Y(121)], [X(100), Y(124) - 1], [X(80), Y(123)], [0, Y(123)]], BARK[2]);
    p.rect(0, Y(118), X(80), 2, BARK[3]);                                // HOLZ oben
    p.rect(X(10), Y(118), 6, 1, BARK[4]);
    p.rect(0, Y(123) - 2, X(80), 2, BARK[1]);
    p.line(X(80), Y(118) + 1, X(100) - 1, Y(121) + 1, BARK[3]);
    for (const gx of [X(18), X(52), X(70)]) p.rect(gx, Y(119) + 2, 6, 1, BARK[1]);
    // kleiner Zweig nach oben
    p.thickLine(X(60), Y(118), X(66), Y(111), 1.2, BARK[2]);
  }, BARK[0]);
  // Ast rechts: R(340,104,60,5)
  s.part((p) => {
    astPoly(p, [[X(336), Y(105)], [X(340), Y(104)], [W, Y(104)], [W, Y(109)], [X(340), Y(109)], [X(336), Y(107)]], BARK[2]);
    p.rect(X(340), Y(104), W - X(340), 2, BARK[3]);
    p.rect(X(372), Y(104), 6, 1, BARK[4]);
    p.rect(X(340), Y(109) - 2, W - X(340), 2, BARK[1]);
    for (const gx of [X(352), X(384)]) p.rect(gx, Y(105) + 2, 6, 1, BARK[1]);
  }, BARK[0]);
  // Blättchen an den Zweigen
  blatt(s, X(66), Y(111), 1);
}

function blatt(s, x, y, d) {
  s.part((p) => {
    p.ellipse(x + d * 3, y - 1, 3, 2, LB[2]);
    p.set(x + d * 2, y - 2, LB[3]).set(x + d * 3, y - 2, LB[3]);
    p.set(x + d * 5, y, LB[1]);
  }, LF[1]);
}

// ---------------------------------------------------------------- Laubbüschel (vorne an den Rändern)
const BUESCHE = [[-6, 60, 50, 30], [24, 24, 56, 30], [-4, 132, 40, 24], [330, 50, 76, 32], [356, 132, 50, 26],
  [300, 6, 70, 26], [60, -4, 70, 22], [362, 92, 40, 20], [-8, 184, 56, 24], [354, 182, 54, 26]];

function busch(s, x, y, w, h, seed) {
  const r = rng(seed);
  const PAD = 24, t = new Sprite(W + 2 * PAD, H + 2 * PAD);          // Rand, damit am Bildrand kein Umriss entsteht
  const bx = X(x) + PAD, by = Y(y) + PAD, bw = 2 * w, bh = 2 * h;
  const base = LB[2];
  t.part((p) => {
    // Grundform: Kapsel aus großen Ballen (unten volle Breite), oben kleinere Ballen (R(x+5, y, w-10, h-6))
    const R0 = Math.round(bh * 0.4);
    const n = Math.max(1, Math.round((bw - 2 * R0) / (R0 * 0.9)));
    const unten = [];
    for (let i = 0; i <= n; i++) unten.push([bx + R0 + ((bw - 2 * R0) * i) / n, by + bh - R0 - 2 + (i % 2 ? -2 : 0), R0]);
    const m = Math.max(2, Math.round((bw - 24) / 16));
    const oben = [];
    for (let i = 0; i <= m; i++) {
      const rr = 8 + Math.floor(r() * 4);
      oben.push([bx + 12 + ((bw - 24) * i) / m + (r() - 0.5) * 5, by + rr + 1 + Math.floor(r() * 4), rr]);
    }
    for (const [cx, cy, rr] of [...unten, ...oben]) p.circle(cx, cy, rr, base);
    p.rect(bx + 10, by + 10, bw - 20, bh - 16, base);
    // hängende Blattspitzen unten (R(i, y+h-1, 4, 2) alle 9 px)
    for (let i = bx + 12; i < bx + bw - 12; i += 18) p.ellipse(i + 3.5, by + bh - 1, 3.5, 2.5, base);
    // Bauch im Schatten: Ballen von unten mit gewellter Oberkante (laubDunkel)
    const rb = Math.round(bh * 0.3), bauch = new Sprite(p.w, p.h);
    for (let cx = bx + rb * 0.6, i = 0; cx < bx + bw + rb; cx += rb * 1.25, i++) {
      bauch.ellipse(cx, by + bh + (i % 2 ? 2 : 0), rb, rb * 1.05, LB[1]);
    }
    for (let yy = by; yy < by + bh + 4; yy++) for (let xx = bx - 2; xx < bx + bw + 2; xx++) {
      if (bauch.get(xx, yy) && p.get(xx, yy) === base) p.set(xx, yy, LB[1]);
    }
    // Volumen: Rand unten rechts dunkler, oben links Licht
    p.shadeShape(base, LB, { depth: 2, highlight: 1 });
    // Ballen oben: Licht oben links (2 px), Schatten rechts unten an jedem zweiten
    oben.forEach(([cx, cy, rr], i) => { if (i % 2) sichel(p, cx, cy, rr, LB[1], [base], { dx: -2, dy: -2 }); });
    oben.forEach(([cx, cy, rr]) => lichtbogen(p, cx, cy, rr, LB[3], [base], 2));
    // ein paar Blattflecken
    for (let i = 0; i < bw * bh / 260; i++) {
      const fx = bx + 6 + Math.floor(r() * (bw - 12)), fy = by + 8 + Math.floor(r() * (bh - 14));
      const c = fy < by + bh * 0.5 ? LB[3] : LB[1];
      if (p.get(fx, fy) === base && p.get(fx + 1, fy) === base) p.set(fx, fy, c).set(fx + 1, fy, c).set(fx + (fy % 2 ? 2 : -1), fy - 1, c);
    }
    // ein heller Glanzfleck oben links (R(x+7, y+1, w-18, 3, laubH))
    const [gx, gy, gr] = oben[0];
    p.set(gx - gr + 4, gy - 4, LB[4]).set(gx - gr + 5, gy - 5, LB[4]).set(gx - gr + 6, gy - 6, LB[4]);
  }, LF[1]);
  s.blit(t, -PAD, -PAD);
}

// ---------------------------------------------------------------- Strickleiter unter der Luke
function strickleiter(s) {
  const y0 = Y(BODEN + 5), y1 = Y(BODEN + 5 + 42);
  for (const sx of [X(97), X(108)]) {
    for (let y = y0; y < y1; y++) {
      s.set(sx, y, (y % 4) < 2 ? ROPE[2] : ROPE[1]);
      s.set(sx + 1, y, (y % 4) < 2 ? ROPE[1] : ROPE[0]);
    }
  }
  for (let i = 0; i < 7; i++) {
    const ry = Y(BODEN + 10 + i * 6);
    s.part((p) => {
      p.rect(X(97), ry, 24, 1, WD[3]).rect(X(97), ry + 1, 24, 1, WD[2]);
      p.rect(X(97) + 22, ry, 2, 2, WD[1]);
    }, WD[0]);
    s.set(X(97), ry - 1, ROPE[1]).set(X(108) + 1, ry - 1, ROPE[1]);    // Knoten über der Sprosse
  }
}

// ---------------------------------------------------------------- Plattform und Geländer
function plattform(s) {
  // Schatten unter der Plattform (R(56, 174, 290, 2, DUNKEL))
  s.rect(X(56), Y(BODEN + 6), X(290), 4, WN[1]);
  s.dither(X(56) + 2, Y(BODEN + 6) + 4, X(290) - 4, 2, WN[1]);
  // Balken vorn: box(52, 168, 298, 6, HOLZ)
  s.box(X(52), Y(BODEN), X(298), 12, WD, { light: 2, dark: 2 });
  s.rect(X(52) + 1, Y(BODEN) + 1, X(298) - 2, 1, WD[4]);
  for (let x = 64; x < 348; x += 14) {                                 // Fugen der Bretter
    const fx = X(x);
    s.rect(fx, Y(BODEN) + 3, 1, 8, WD[0]).rect(fx + 1, Y(BODEN) + 3, 1, 8, WD[3]);
    s.set(fx - 3, Y(BODEN) + 6, WN[1]).set(fx + 4, Y(BODEN) + 6, WN[1]);     // Nagelköpfe
  }
  for (let x = 58; x < 346; x += 14) s.rect(X(x), Y(BODEN) + 7, 4, 1, WD[1]);  // Maserung
}

function gelaender(s, x0) {
  s.part((p) => {
    for (let x = x0 + 2; x <= x0 + 10; x += 4) {                       // Pfosten R(x, 150, 2, 18)
      p.rect(X(x), Y(BODEN - 18), 4, X(18), WD[1]);
      p.rect(X(x), Y(BODEN - 18), 1, X(18), WD[2]);
    }
  }, WD[0]);
  s.part((p) => {                                                      // Mittelholm R(x0, 158, 14, 1)
    p.rect(X(x0), Y(BODEN - 10), X(14), 2, WD[1]);
    p.rect(X(x0), Y(BODEN - 10), X(14), 1, WD[2]);
  }, WD[0]);
  s.part((p) => {                                                      // Handlauf R(x0, 149, 14, 2)
    p.rect(X(x0), Y(BODEN - 19), X(14), 4, WD[2]);
    p.rect(X(x0), Y(BODEN - 19), X(14), 1, WD[3]);
    p.rect(X(x0), Y(BODEN - 19) + 3, X(14), 1, WD[1]);
    p.set(X(x0) + 2, Y(BODEN - 19), WD[4]);
  }, WD[0]);
}

// ---------------------------------------------------------------- Hütte
function huette(s) {
  const x0 = X(HX0), x1 = X(HX1), y0 = Y(DECKE), y1 = Y(BODEN);
  const r = rng(5);
  // Bretterwand (Tapete #f6e2c0 ≈ birch4, Fugen #ecd0a4 ≈ birch3)
  s.rect(x0, y0, x1 - x0, y1 - y0, BI[4]);
  let row = 0;
  for (let y = DECKE + 6; y < BODEN - 2; y += 7, row++) s.rect(x0, Y(y), x1 - x0, 2, BI[3]);
  // senkrechte Stöße, versetzt je Brett (heute bei x = 173, 204, 235, 266)
  const rows = [DECKE - 1, ...Array.from({ length: 7 }, (_, i) => DECKE + 6 + i * 7)];
  rows.forEach((ry, i) => {
    const top = Math.max(y0, Y(ry) + 2), bot = Math.min(y1, Y(ry + 7));
    for (let x = HX0 + 23 + (i % 2 ? 15 : 0); x < HX1; x += 31) {
      s.rect(X(x), top, 1, bot - top, BI[2]).rect(X(x) + 1, top, 1, bot - top, BI[3]);
      if (bot - top > 6) s.set(X(x) - 2, top + 2, BI[2]).set(X(x) + 3, top + 2, BI[2]);   // Nägel
    }
    for (let k = 0; k < 3; k++) {                                       // Maserung
      const mx = x0 + 6 + Math.floor(r() * (x1 - x0 - 20)), my = top + 4 + Math.floor(r() * Math.max(1, bot - top - 8));
      s.rect(mx, my, 5 + Math.floor(r() * 6), 1, BI[3]);
    }
  });
  // Schatten unter der Traufe und Bodenkante
  s.rect(x0, y0, x1 - x0, 3, BI[2]);
  s.dither(x0, y0 + 3, x1 - x0, 2, BI[2]);
  s.dither(x0, y1 - 3, x1 - x0, 3, BI[3]);
  // Seitenpfosten über den Türöffnungen (BRETT_D ≈ birch1)
  for (const px of [X(HX0 - 4), X(HX1)]) {
    s.part((p) => {
      p.rect(px, Y(DECKE - 2), 8, X(BODEN - 32 - DECKE + 2), BI[1]);
      p.rect(px, Y(DECKE - 2), 2, X(BODEN - 32 - DECKE + 2), BI[2]);
      p.rect(px + 6, Y(DECKE - 2), 2, X(BODEN - 32 - DECKE + 2), WD[1]);
      p.rect(px, Y(BODEN - 33), 8, 2, WD[1]);                           // Abschluss unten
    }, BI[0]);
  }
  fenster(s);
  bild(s);
}

// Fenster der Hütte; nacht: Nachthimmel (RAMPS.night wie die Hausfenster) mit Sternen, Laub als dunkle Umrisse.
// Gleiche Umrisse wie am Tag, damit das Nachtbild (ort.baumhaus.fenster.nacht) das Tagfenster ganz deckt.
function fenster(s, nacht = false) {
  const fx = X(203), fy = Y(124), fw = X(16), fh = X(13);
  const NT = RAMPS.night, SG = RAMPS.yellow;
  s.part((p) => {
    p.rect(fx, fy, fw, fh, WD[2]);
    p.rect(fx, fy, fw, 1, WD[3]).rect(fx, fy, 1, fh, WD[3]);
    p.rect(fx, fy + fh - 1, fw, 1, WD[1]).rect(fx + fw - 1, fy, 1, fh, WD[1]);
    const gx = fx + 2, gy = fy + 2, gw = fw - 4, gh = fh - 4;
    p.rect(gx, gy, gw, gh, nacht ? NT[2] : RAMPS.glass[2]);
    if (nacht) {
      p.rect(gx, gy, gw, 2, NT[1]);                                    // oben dunkler (wie die Hausfenster)
      for (const [sx, sy] of [[gx + 3, gy + 4], [gx + gw - 7, gy + 3]]) p.rect(sx, sy, 2, 2, SG[4]);   // Sterne
      p.set(gx + gw - 11, gy + 7, SG[3]).set(gx + 8, gy + 13, SG[3]).set(gx + gw - 4, gy + 14, SG[3]);
    }
    // Blick nach draußen: Laub unten in den Scheiben (nachts dunkle Umrisse mit hellerer Kante)
    if (nacht) {
      p.ellipse(gx + 4, gy + gh - 1, 6, 4, LF[1]).ellipse(gx + gw - 5, gy + gh, 7, 4, LF[1]);
      p.ellipse(gx + 4, gy + gh, 6, 4, LF[0]).ellipse(gx + gw - 5, gy + gh + 1, 7, 4, LF[0]);
    } else p.ellipse(gx + 4, gy + gh - 1, 6, 4, GR[3]).ellipse(gx + gw - 5, gy + gh, 7, 4, GR[3]);
    p.rect(gx, gy + gh, gw, 2, WD[1]);
    p.rect(gx, gy, gw, 1, nacht ? NT[1] : RAMPS.glass[1]).rect(gx, gy, 1, gh, nacht ? NT[1] : RAMPS.glass[1]);
    // Glanz schräg (nur am Tag)
    if (!nacht) {
      p.line(gx + 3, gy + 6, gx + 7, gy + 2, RAMPS.glass[4]).line(gx + 4, gy + 6, gx + 8, gy + 2, RAMPS.glass[3]);
      p.line(gx + gw - 8, gy + 7, gx + gw - 4, gy + 3, RAMPS.glass[3]);
    }
    // Sprossen R(210,125,1,11) und R(204,130,14,1)
    p.rect(X(210), gy, 2, gh, WD[1]).rect(X(210), gy, 1, gh, WD[2]);
    p.rect(gx, Y(130), gw, 2, WD[1]).rect(gx, Y(130), gw, 1, WD[2]);
  }, WD[0]);
  s.part((p) => {                                                      // Fensterbrett R(201,137,20,2)
    p.rect(X(201), Y(137), X(20), 4, WD[2]);
    p.rect(X(201), Y(137), X(20), 1, WD[3]);
    p.rect(X(201), Y(137) + 3, X(20), 1, WD[1]);
    p.set(X(201) + 1, Y(137), WD[4]);
  }, WD[0]);
}

function bild(s) {
  const bx = X(166), by = Y(128), bw = X(12), bh = X(10);
  s.line(bx + bw / 2, by - 6, bx + 4, by, WD[0]).line(bx + bw / 2, by - 6, bx + bw - 5, by, WD[0]);   // Aufhänger
  s.set(bx + bw / 2, by - 7, RAMPS.steel[2]).set(bx + bw / 2, by - 6, RAMPS.steel[1]);
  s.part((p) => {
    p.rect(bx, by, bw, bh, WD[1]);
    p.rect(bx, by, bw, 1, WD[2]).rect(bx, by, 1, bh, WD[2]);
    p.rect(bx + 2, by + 2, bw - 4, bh - 4, RAMPS.cream[3]);
    // gemalte Sonne R(169,130,4,4) und Wiese R(168,135,8,2)
    p.circle(X(171), Y(132), 3.2, RAMPS.yellow[2]);
    p.set(X(171) - 1, Y(132) - 2, RAMPS.yellow[4]).set(X(171) - 2, Y(132) - 1, RAMPS.yellow[3]);
    p.set(X(171) + 5, Y(132), RAMPS.yellow[1]).set(X(171) - 5, Y(132), RAMPS.yellow[1]).set(X(171), Y(132) - 5, RAMPS.yellow[1]);
    p.set(X(171) + 4, Y(132) - 4, RAMPS.yellow[1]).set(X(171) - 4, Y(132) + 3, RAMPS.yellow[1]);
    p.rect(X(168), Y(135) + 1, X(8), 3, LB[2]);
    p.rect(X(168) + 2, Y(135), X(8) - 6, 1, LB[2]).rect(X(168), Y(135) + 1, 5, 1, LB[3]);
    p.set(X(173), Y(135) - 1, RAMPS.pink[2]).set(X(173), Y(135), LB[1]);
  }, WD[0]);
}

// ---------------------------------------------------------------- Stufendach (Oberkante = dachY)
function dach(s) {
  s.part((p) => {
    for (let k = 0; k < 8; k++) {
      const x = X(HX0 - 12 + k * 7), y = Y(DECKE - 3 - k * 2), w = X(HX1 - HX0 + 24 - k * 14);
      p.rect(x, y, w, 4, RF[2]);
    }
    p.rect(X(HX0 - 12), Y(DECKE - 1), X(HX1 - HX0 + 24), 2, RF[1]);   // Traufe
    for (let k = 0; k < 8; k++) {
      const x = X(HX0 - 12 + k * 7), y = Y(DECKE - 3 - k * 2), w = X(HX1 - HX0 + 24 - k * 14);
      p.rect(x, y, w, 1, RF[3]);                                        // Licht oben auf jeder Reihe
      p.rect(x, y, 2, 4, RF[3]);                                        // Stirn links im Licht
      p.rect(x + w - 2, y + 1, 2, 3, RF[1]);                            // Stirn rechts im Schatten
      for (let sx = x + 6 + (k % 2) * 5; sx < x + w - 4; sx += 10) p.rect(sx, y + 1, 1, 3, RF[1]);   // Ziegel
    }
    p.set(X(HX0 + 4), Y(DECKE - 6), RF[4]).set(X(HX0 + 4) + 1, Y(DECKE - 6), RF[4]);           // P(154, 106, DACH_L)
    p.set(X(HX0 + 40), Y(DECKE - 14), RF[4]);
  }, RF[0]);
}

// ---------------------------------------------------------------- zusammensetzen
export function ortBaumhaus() {
  const s = new Sprite(W, H);
  garten(s);
  krone(s);
  stamm(s);
  aeste(s);
  BUESCHE.forEach(([x, y, w, h], i) => busch(s, x, y, w, h, 100 + i));
  strickleiter(s);
  plattform(s);
  gelaender(s, 50);
  gelaender(s, 338);
  huette(s);
  dach(s);
  return s;
}

// Nachtfenster: Fenster und Fensterbrett allein (gleiche Lage wie im Ortsbild), Ausschnitt ab logisch (200, 122)
export const FENSTER_NACHT = { x: 200, y: 122, w: 22, h: 18 };
export function fensterNacht() {
  const s = new Sprite(W, H);
  fenster(s, true);
  const F = FENSTER_NACHT;
  return s.crop(X(F.x), Y(F.y), X(F.w), X(F.h));
}

const sheet = new SheetBuilder('ort-baumhaus');
const bildOrt = ortBaumhaus();
sheet.add('ort.baumhaus', bildOrt, { logical: [BREITE, MAX_H] });
sheet.add('ort.baumhaus.fenster.nacht', fensterNacht(), { logical: [FENSTER_NACHT.w, FENSTER_NACHT.h], pivot: { x: 0, y: 0 } });
sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) {
  const { join } = await import('node:path');
  const { tmpdir } = await import('node:os');
  const { writePNG, mix } = await import('../../../../tools/pixel/lib.mjs');
  // Vorschau: Tag (Himmel hell) und Nacht (38 % #141838) untereinander, 2× vergrößert
  const k = 2, out = new Sprite(W * k, H * k * 2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = bildOrt.get(x, y);
    const day = p || (y < H / 2 ? RAMPS.sky[1] : RAMPS.sky[3]);
    const night = mix(p || (y < H / 2 ? RAMPS.night[0] : RAMPS.night[2]), '#141838', p ? 0.38 : 0);
    out.rect(x * k, y * k, k, k, day);
    out.rect(x * k, (y + H) * k, k, k, night);
  }
  const f = join(tmpdir(), 'puppenstube-pixel', 'ort-baumhaus.png');
  writePNG(f, out.w, out.h, out.px);
  console.log('Vorschau: ' + f);
}
