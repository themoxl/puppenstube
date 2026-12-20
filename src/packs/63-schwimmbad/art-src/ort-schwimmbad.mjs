// Ortsbild „Schwimmbad“ (Pack 63-schwimmbad, plan/04 §7): HD-Nachbau von backdrop/backdropDyn aus 20-ort.js.
// Start: node src/packs/63-schwimmbad/art-src/ort-schwimmbad.mjs [--vorschau]
//
// Bestand (Frame-Name → Herkunft in 20-ort.js). Logisch: L.width 780, PS.MAX_H 264, TOP 48 (Bild-y 0 = Welt-y −48),
// Boden 190, Decke 64. Sprite-Pixel = 2 × logisch; Weltpunkt (x, y) liegt im Ortsbild bei (2x, 2(y + 48)).
//   ort.schwimmbad                      1560×528  backdrop: Decke mit Paneelen, Querbalken (40–44) mit Wimpelkette
//                                                  (Draht 47, Wimpel 48–52 alle 10 px), Balken 61–64, helle Wandfliesen
//                                                  (64–150, Raster x 4+8k / y 72+8k), Mosaikwelle (144–148), blaue Fliesen
//                                                  (150–190), warme Fliesen im Umkleidebereich (x 66–140, Raster 70+8k),
//                                                  Mosaikfische (HD-Fix: aus Mosaiksteinen, im blauen Wasserband
//                                                  170/158, 296/164, 346/156, 432/166, 484/158, 550/162), Topfpalmen
//                                                  (x 738, 764), Fliesenboden (158–216, Fugen x 6+12k).
//                                                  Dazu aus backdropDyn das Tagbild ohne Bewegung: 8 Oberlichter
//                                                  (x 12+80k, y 9–37) und 4 Fenster (FENSTER 150/286/430/566, y 70–114),
//                                                  plus Fensterbank. Wolken und Wasserlicht bewegen sich → Code/Teile.
//   ort.schwimmbad.fenster.nacht.<i>    104×88   backdropDyn nachts: Fenster i (0–3) mit Nachtglas und den Sternen von
//                                                  Fenster i (fx+7+3i/78, fx+36−2i/98 gelb, fx+30/80 weiß).
//                                                  Anker unten links = Welt (FENSTER[i] − 2, 114).
//   ort.schwimmbad.oberlicht.nacht      116×56   backdropDyn nachts: ein Oberlicht. Anker unten links = Welt (x − 1, 37),
//                                                  x = 12 + 80k (k 0–7).
//   ort.schwimmbad.fenster.sprossen     96×80    Fensterkreuz allein (Rest durchsichtig), über die wandernde Wolke zu
//                                                  legen wie heute (Wolke vor den Sprossen gezeichnet). Anker unten
//                                                  links = Welt (fx, 112).
//   ort.schwimmbad.wolke                18×8     backdropDyn tags: kleine Wolke im Fenster (9×4 logisch). Anker unten
//                                                  links = Welt (wx, 81 + (i % 2)·14).
// Nicht als Bild: Nacht-Abdunklung und Lampenschein (L.night, render 'glanz'), Wasserlicht-Flecken (R2-Code, < 2 Hz),
// Becken (zeichnen sich als Typen selbst unter die Bodenlinie), Lampen, Tür und alles Spielbare (Objektblatt).
import { Sprite, RAMPS } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const BREITE = 780, BODEN = 158, DECKE = 64, TOP = 48, MAX_H = 264;
const W = 2 * BREITE, H = 2 * MAX_H;
const X = (lx) => Math.round(lx * 2);
const Y = (ly) => Math.round((ly + TOP) * 2);
const FENSTER = [150, 286, 430, 566, 702];
const OBERLICHT = [12, 92, 172, 252, 332, 412, 492, 572, 652, 720];
const WIMPEL = [RAMPS.red, RAMPS.yellow, RAMPS.blue, RAMPS.green, RAMPS.pink, RAMPS.orange];
const WOOD = RAMPS.wood, WAVE = RAMPS.water;

// Fliesenfarben: [Fuge, Schatten unten/rechts, Grund, Licht oben/links, Glanz]
const WAND = { fuge: 'tileDark', schatten: 'teal4', grund: 'water4', licht: 'sky4', glanz: 'glint' };
const WAND2 = { fuge: 'water3', schatten: 'sky2', grund: 'glass', licht: 'glass3', glanz: 'sky4' };
const WARM = { fuge: 'cream1', schatten: 'birch4', grund: 'cream2', licht: 'cream3', glanz: 'glint' };
const BODEN_F = { fuge: 'tileDark', schatten: 'glass3', grund: 'tile', licht: 'white', glanz: 'glint' };

const mod = (a, n) => ((a % n) + n) % n;

/**
 * Fliesenfläche [x0, x1) × [y0, y1) in Sprite-px. Fugen in Spalten gx0 + k·sx und Zeilen gy0 + k·sy (1 px),
 * jede Fliese mit Lichtkante oben/links, Schattenkante unten/rechts, auf manchen ein kleiner Glanz.
 * rows: optional eigene Fugenzeilen (Array) statt des Rasters.
 */
function fliesen(s, x0, y0, x1, y1, f, { gx0 = 0, gy0 = 0, sx = 16, sy = 16, rows = null, glanz = 9 } = {}) {
  const rowOf = (y) => {
    if (!rows) return { iy: mod(y - gy0, sy), ty: Math.floor((y - gy0) / sy), h: sy };
    let top = -Infinity, next = Infinity, k = 0;
    for (let i = 0; i < rows.length; i++) { if (rows[i] <= y) { top = rows[i]; k = i; } else { next = Math.min(next, rows[i]); } }
    if (top === -Infinity) { top = y0 - 1; k = -1; }
    return { iy: y - top, ty: k, h: next === Infinity ? 999 : next - top };
  };
  for (let y = y0; y < y1; y++) {
    const { iy, ty, h } = rowOf(y);
    for (let x = x0; x < x1; x++) {
      const ix = mod(x - gx0, sx);
      let c = f.grund;
      if (ix === 0 || iy === 0) c = f.fuge;
      else if (iy === h - 1 || ix === sx - 1) c = f.schatten;
      else if (iy === 1 || ix === 1) c = f.licht;
      s.set(x, y, c);
    }
  }
  if (!glanz) return;
  // Glanz: kleiner Schrägstrich oben links auf jeder n-ten Fliese
  for (let y = y0; y < y1; y++) {
    const { iy, ty } = rowOf(y);
    if (iy !== 0) continue;
    for (let gx = x0 - mod(x0 - gx0, sx); gx < x1; gx += sx) {
      const tx = Math.floor((gx - gx0) / sx);
      if (mod(tx * 7 + ty * 3, glanz) !== 0) continue;
      for (const [dx, dy] of [[3, 4], [4, 3], [5, 3]]) {
        if (gx + dx >= x0 && gx + dx < x1 && y + dy < y1) s.set(gx + dx, y + dy, f.glanz);
      }
    }
  }
}

/** Holzbalken (Kulisse, ohne Umriss): Licht oben, Maserung, Schatten unten. */
function balken(s, y, h, hell) {
  const base = hell ? WOOD[3] : WOOD[2];
  s.rect(0, y, W, h, base);
  s.rect(0, y, W, 1, hell ? WOOD[4] : WOOD[3]);
  s.rect(0, y + h - 1, W, 1, WOOD[1]);
  if (hell) s.rect(0, y + h - 2, W, 1, WOOD[2]);
  // Maserung: kurze Striche, versetzt
  for (let x = 5; x < W; x += 23) {
    const yy = y + 2 + (x % 3);
    if (yy < y + h - 2) s.rect(x, yy, 6 + (x % 5), 1, hell ? WOOD[2] : WOOD[1]);
  }
  // Stoßfugen der Balkenstücke
  for (let x = 157; x < W; x += 320) s.rect(x, y + 1, 1, h - 2, WOOD[1]).rect(x + 1, y + 1, 1, h - 2, hell ? WOOD[4] : WOOD[3]);
}

/** Decke: helle Paneele mit leisen Stoßfugen. */
function decke(s) {
  s.rect(0, 0, W, Y(40), 'tile');
  for (let y = 14; y < Y(40); y += 24) {
    s.rect(0, y, W, 1, 'porcelain2');
    for (let x = mod(y * 5, 96); x < W; x += 96) s.rect(x, y + 1, 1, 23, 'porcelain2');
  }
  s.rect(0, Y(44), W, Y(61) - Y(44), 'tile');
}

/** Wimpelkette unter dem Querbalken: Draht (47), Wimpel (48–52) alle 10 px. */
function wimpel(s) {
  s.rect(0, Y(47), W, 1, 'steel3').rect(0, Y(47) + 1, W, 1, 'porcelain1');
  for (let lx = 3, i = 0; lx < BREITE; lx += 10, i++) {
    const r = WIMPEL[i % WIMPEL.length], x = X(lx), y = Y(48);
    const rows = [12, 12, 12, 12, 10, 8, 6, 4];
    rows.forEach((w, j) => {
      const o = (12 - w) / 2;
      s.rect(x + o, y + j, w, 1, r[2]);
      s.set(x + o, y + j, j < 4 ? r[3] : r[2]);
      s.set(x + o + w - 1, y + j, r[1]);
    });
    s.rect(x + 1, y, 10, 1, r[3]);                    // Saum am Draht
    s.set(x + 2, y + 1, r[4]).set(x + 3, y + 1, r[4]); // Glanz oben links
    s.rect(x + 5, y + 7, 2, 1, r[1]);                  // Spitze im Schatten
    s.set(x, y - 1, 'steel2').set(x + 11, y - 1, 'steel2'); // Klammern am Draht
  }
}

/** Oberlicht (Tag/Nacht): Rahmen, Schacht, Glas, Mittelsprosse. s = Ziel, (x, y) = oben links des Rahmens. */
function oberlicht(s, x, y, nacht) {
  const w = 116, h = 56;
  s.rect(x, y, w, h, 'tileDark');
  s.rect(x + 1, y + 1, w - 2, h - 2, 'white');
  s.rect(x + 1, y + h - 2, w - 2, 1, 'porcelain2').rect(x + w - 2, y + 1, 1, h - 2, 'porcelain2');
  const gx = x + 2, gy = y + 2, gw = w - 4, gh = h - 4;
  if (!nacht) {
    s.rect(gx, gy, gw, gh, 'sky3');
    s.rect(gx, gy, gw, 6, 'sky2');
    s.dither(gx, gy + 6, gw, 2, 'sky2', { only: 'sky3' });
    // Schacht: Schatten oben und links (Licht fällt schräg hinein)
    s.rect(gx, gy, gw, 2, 'porcelain1').rect(gx, gy, 2, gh, 'porcelain1');
    for (const px of [gx + 10, gx + 66]) {
      for (let k = 0; k < 8; k++) s.set(px + k, gy + 34 - k, 'sky4').set(px + k + 1, gy + 34 - k, 'sky4');
      for (let k = 0; k < 4; k++) s.set(px + 12 + k, gy + 34 - k, 'sky4');
    }
    s.set(gx + 9, gy + 37, 'glint');
  } else {
    s.rect(gx, gy, gw, gh, 'glassNight');
    s.rect(gx, gy, gw, 6, 'night1');
    s.dither(gx, gy + 6, gw, 2, 'night1', { only: 'glassNight' });
    s.rect(gx, gy, gw, 2, 'night0').rect(gx, gy, 2, gh, 'night0');
    for (const px of [gx + 10, gx + 66]) {
      for (let k = 0; k < 8; k++) s.set(px + k, gy + 34 - k, 'night3');
    }
  }
  // Mittelsprosse (logisch x+27, 2 breit)
  const mx = x + 2 + 54;
  s.rect(mx, gy, 4, gh, 'white').rect(mx + 3, gy, 1, gh, 'porcelain2').rect(mx, gy, 1, gh, 'glint');
}

/** Fensterglas mit Kreuz. (gx, gy) = oben links des Glases (96×80). */
function fensterGlas(s, gx, gy, nacht, i) {
  const gw = 96, gh = 80;
  if (!nacht) {
    s.rect(gx, gy, gw, gh, 'sky3');
    s.rect(gx, gy, gw, 10, 'sky2');
    s.dither(gx, gy + 10, gw, 2, 'sky2', { only: 'sky3' });
    s.rect(gx, gy + gh - 10, gw, 10, 'sky4');
    s.dither(gx, gy + gh - 12, gw, 2, 'sky4', { only: 'sky3' });
    // Glanzstriche je Scheibe (unten links)
    for (const [px, py] of [[gx + 6, gy + 34], [gx + 54, gy + 34], [gx + 6, gy + 74], [gx + 54, gy + 74]]) {
      for (let k = 0; k < 9; k++) s.set(px + k, py - k, 'sky4').set(px + k + 1, py - k, 'sky4');
      for (let k = 0; k < 5; k++) s.set(px + 6 + k, py - k, 'sky4');
    }
    s.set(gx + 3, gy + 3, 'glint').set(gx + 51, gy + 3, 'glint');
    s.rect(gx, gy, gw, 1, 'sky1').rect(gx, gy, 1, gh, 'sky1');  // Laibungsschatten
  } else {
    s.rect(gx, gy, gw, gh, 'glassNight');
    s.rect(gx, gy, gw, 10, 'night1');
    s.dither(gx, gy + 10, gw, 2, 'night1', { only: 'glassNight' });
    s.rect(gx, gy + gh - 8, gw, 8, 'night2');
    s.dither(gx, gy + gh - 10, gw, 2, 'night2', { only: 'glassNight' });
    for (const [px, py] of [[gx + 6, gy + 34], [gx + 54, gy + 74]]) {
      for (let k = 0; k < 7; k++) s.set(px + k, py - k, 'night3');
    }
    s.rect(gx, gy, gw, 1, 'night0').rect(gx, gy, 1, gh, 'night0');
    // Sterne wie heute: zwei gelbe (fx+7+3i/78, fx+36−2i/98), ein weißer (fx+30/80)
    const stern = (lx, ly, gross) => {
      const x = gx + 2 * lx, y = gy + 2 * (ly - 72);
      if (gross) { s.rect(x, y, 2, 2, 'fire4'); s.set(x, y - 1, 'lamp1').set(x + 1, y + 2, 'lamp1').set(x - 1, y + 1, 'lamp1').set(x + 2, y, 'lamp1'); }
      else s.rect(x, y, 2, 2, 'white').set(x, y, 'glint');
    };
    stern(7 + i * 3, 78, true);
    stern(36 - i * 2, 98, true);
    stern(30, 80, false);
  }
  sprossen(s, gx, gy);
}

/** Fensterkreuz (logisch: senkrecht fx+23, 2 breit; waagerecht y 91, 2 hoch). */
function sprossen(s, gx, gy) {
  const vx = gx + 46, hy = gy + 38;
  s.rect(gx, hy, 96, 4, 'white').rect(gx, hy, 96, 1, 'glint').rect(gx, hy + 3, 96, 1, 'porcelain2');
  s.rect(vx, gy, 4, 80, 'white').rect(vx, gy, 1, 80, 'glint').rect(vx + 3, gy, 1, 80, 'porcelain2');
  s.rect(vx + 3, hy + 1, 1, 2, 'white').rect(vx + 1, hy + 3, 2, 1, 'white');
}

/** Ganzes Fenster: Rahmen (52×44 logisch ab fx−2/70) und Glas. s, (x, y) = oben links des Rahmens. */
function fenster(s, x, y, nacht, i) {
  const w = 104, h = 88;
  s.rect(x, y, w, h, 'tileDark');
  s.rect(x + 1, y + 1, w - 2, h - 2, 'white');
  s.rect(x + 1, y + 1, w - 2, 1, 'glint').rect(x + 1, y + 1, 1, h - 2, 'glint');
  s.rect(x + 1, y + h - 2, w - 2, 1, 'porcelain2').rect(x + w - 2, y + 1, 1, h - 2, 'porcelain2');
  fensterGlas(s, x + 4, y + 4, nacht, i);
}

/**
 * Mosaikfisch im Wasserband unter der Mosaikwelle (QA: frei an der Wand wirkten die Fische wie echte in der Luft).
 * Aus kleinen Mosaiksteinen gelegt: je Stein 3×3 px, dazwischen 1 px Fuge in der Fugenfarbe der blauen Fliesen,
 * Raster bündig mit deren Fugen (lx, ly gerade). Helle Pastelltöne der Rampe, kein Umriss, freundliches Auge.
 * 10×5 Steine = 40×20 px (20×10 logisch). links: Kopf nach links.
 */
const FISCH = [
  '...aaa....',
  '.aabbbb..t',
  'bebbbbbbtt',
  '.cbbbbcc.t',
  '...ccc....',
];
function fisch(s, lx, ly, r, links) {
  const x = X(lx), y = Y(ly);
  const farbe = { a: r[4], b: r[3], c: r[2], t: r[2], e: 'water1' };
  const steine = [];
  FISCH.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch !== '.') steine.push([links ? i : FISCH[0].length - 1 - i, j, ch]);
  }));
  for (const [i, j] of steine) s.rect(x + 4 * i, y + 4 * j, 5, 5, WAND2.fuge);          // Fugen zuerst
  for (const [i, j, ch] of steine) {
    const sx = x + 4 * i + 1, sy = y + 4 * j + 1;
    s.rect(sx, sy, 3, 3, farbe[ch]);
    if (ch === 'b' && (i + j) % 3 === 0) s.set(sx, sy, r[4]);                            // Glasur-Glanz
    if (ch === 'e') s.set(sx, sy, 'glint');                                              // Lichtpunkt im Auge
  }
}

/** Topfpalme (ohne Umriss am Laub, Topf mit Umriss) mit Stamm bei Welt x. */
function palme(s, lx) {
  const cx = X(lx) + 2, fy = Y(BODEN);
  const G = RAMPS.green, O = RAMPS.orange;
  // Stamm (logisch x..x+2, BODEN−24..BODEN−8), geringelt
  const tx = X(lx), ty = Y(BODEN - 24);
  s.rect(tx, ty, 4, 32, WOOD[1]);
  s.rect(tx, ty, 1, 32, WOOD[2]).rect(tx + 3, ty, 1, 32, WOOD[0]);
  for (let y = ty + 3; y < ty + 32; y += 5) s.rect(tx, y, 4, 1, WOOD[0]).set(tx + 1, y + 1, WOOD[3]);
  // Wedel: Mittelrippe mit hängenden Fiederblättchen, hinten dunkel, vorn hell
  const wedel = (pts, dunkel) => {
    const c = dunkel ? G[1] : G[2], fieder = dunkel ? G[0] : G[1], hi = dunkel ? G[2] : G[3];
    const smp = [];
    for (let k = 0; k + 1 < pts.length; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
      for (let j = 0; j < n; j++) smp.push([Math.round(x0 + ((x1 - x0) * j) / n), Math.round(y0 + ((y1 - y0) * j) / n)]);
    }
    smp.push(pts[pts.length - 1]);
    const dir = Math.sign(pts[pts.length - 1][0] - pts[0][0]) || 1;
    smp.forEach(([x, y], j) => {
      const t = j / (smp.length - 1);
      if (j % 2 || t < 0.12) return;
      const len = Math.round(2 + 4 * Math.sin(Math.PI * Math.min(1, t * 1.1)));
      s.line(x, y, x + dir * Math.round(len * 0.6), y + len, c);
      s.line(x + dir, y, x + dir + dir * Math.round(len * 0.6), y + len, fieder);
    });
    smp.forEach(([x, y]) => s.rect(x - 1, y - 1, 2, 2, c));
    smp.forEach(([x, y], j) => { if (j % 3 === 0 && j < smp.length - 3) s.set(x - 1, y - 1, hi); });
  };
  const top = Y(BODEN - 28);
  wedel([[cx, top], [cx - 7, top - 5], [cx - 14, top - 5]], true);
  wedel([[cx, top], [cx + 7, top - 5], [cx + 14, top - 5]], true);
  wedel([[cx, top - 1], [cx - 2, top - 8], [cx - 6, top - 10]], true);
  wedel([[cx, top + 1], [cx - 10, top - 1], [cx - 18, top + 3], [cx - 22, top + 10]], false);
  wedel([[cx, top + 1], [cx + 10, top - 1], [cx + 18, top + 3], [cx + 22, top + 10]], false);
  wedel([[cx + 1, top], [cx + 4, top - 7], [cx + 10, top - 9]], false);
  s.rect(cx - 2, top - 2, 4, 4, G[2]).set(cx - 1, top - 2, G[3]);   // Herz der Krone
  // Topf (logisch x−4..x+5, BODEN−8..BODEN) mit Umriss
  const px = X(lx - 4), py = Y(BODEN - 8);
  s.part((p) => {
    p.poly([[px + 1, py + 3], [px + 17, py + 3], [px + 15, py + 16], [px + 3, py + 16]], O[2]);
    p.shadeShape(O[2], O, { depth: 2, highlight: 1 });
    p.rect(px, py, 18, 4, O[3]).rect(px, py, 18, 1, O[4]).rect(px, py + 3, 18, 1, O[1]);
    p.rect(px + 2, py, 14, 1, RAMPS.soil[1]);
    p.set(px + 4, py + 6, O[4]).rect(px + 4, py + 7, 1, 3, O[3]);
  }, O);
}

function ortsbild() {
  const s = new Sprite(W, H);
  decke(s);
  for (const x of OBERLICHT) oberlicht(s, X(x - 1), Y(9), false);
  balken(s, Y(40), Y(44) - Y(40), true);
  s.rect(0, Y(44), W, 1, 'tileDark');
  s.rect(0, Y(44) + 1, W, 1, 'porcelain2');
  wimpel(s);
  balken(s, Y(61), Y(64) - Y(61), false);

  // Wand oben: helle Fliesen (Raster x 4+8k, y 72+8k)
  fliesen(s, 0, Y(DECKE), W, Y(150), WAND, { gx0: X(4), gy0: Y(72) });
  // Wand unten: blaue Fliesen (y 158+8k)
  fliesen(s, 0, Y(150), W, Y(BODEN), WAND2, { gx0: X(4), gy0: Y(158), glanz: 7 });
  s.rect(0, Y(150), W, 1, 'water3');
  // Mosaikwelle (heute: Stufenwelle 144–148, Periode 16)
  for (let x = 0; x < W; x++) {
    const yc = Y(146) + Math.round(2.2 * Math.cos((2 * Math.PI * (x - 8)) / 32));
    s.set(x, yc - 3, WAVE[3]);
    s.rect(x, yc - 2, 1, 3, WAVE[2]);
    s.set(x, yc + 1, RAMPS.blue[2]);
  }
  for (let x = 2; x < W; x += 4) { const yc = Y(146) + Math.round(2.2 * Math.cos((2 * Math.PI * (x - 8)) / 32)); s.set(x, yc - 1, WAVE[3]); }
  // Schatten unter dem Balken
  s.rect(0, Y(DECKE), W, 1, 'tileDark');
  // Umkleidebereich: warme Fliesen (x 66–140, Raster 70+8k)
  fliesen(s, X(66), Y(DECKE), X(140), Y(BODEN), WARM, { gx0: X(70), gy0: Y(72) });
  s.rect(X(66), Y(DECKE), X(140) - X(66), 1, 'cream1');
  s.rect(X(66), Y(DECKE), 1, Y(BODEN) - Y(DECKE), 'birch3').rect(X(140) - 1, Y(DECKE), 1, Y(BODEN) - Y(DECKE), 'birch3');
  s.rect(X(140), Y(DECKE), 1, Y(BODEN) - Y(DECKE), 'tileDark');

  // Fenster (Tagbild) mit Fensterbank
  FENSTER.forEach((fx, i) => {
    fenster(s, X(fx - 2), Y(70), false, i);
    const bx = X(fx - 4), by = Y(114);
    s.rect(bx, by, 112, 5, 'white').rect(bx, by, 112, 1, 'glint').rect(bx, by + 3, 112, 1, 'porcelain2');
    s.rect(bx, by + 4, 112, 1, 'porcelain1').rect(bx + 2, by + 5, 108, 1, 'teal4');
  });

  // Mosaikfische im blauen Wasserband (unter der Welle, zwischen Rutsche, Hochstuhl und Palmen) und Palmen
  const F = [RAMPS.orange, RAMPS.yellow, RAMPS.pink];
  [[170, 158, 0, true], [296, 164, 1, false], [346, 156, 2, true], [432, 166, 0, true], [484, 158, 1, false], [550, 162, 2, true]]
    .forEach(([x, y, k, links]) => fisch(s, x, y, F[k], links));

  // Boden: Fliesen (Fugen x 6+12k, y 200/211), Kante zur Wand
  fliesen(s, 0, Y(BODEN) + 2, W, H, BODEN_F, { gx0: X(6), sx: 24, gy0: Y(BODEN + 10), sy: 22, glanz: 5 });
  s.rect(0, Y(BODEN), W, 1, 'water3').rect(0, Y(BODEN) + 1, W, 1, 'tileDark');
  s.rect(0, Y(BODEN) + 2, W, 1, 'glass3');                    // Kontaktschatten an der Wand

  for (const x of [738, 764]) {
    s.ellipse(X(x) + 2, Y(BODEN) + 3, 10, 2, 'tileDark');   // Bodenschatten
    palme(s, x);
  }
  return s;
}

function wolke() {
  const s = new Sprite(18, 8);
  s.rrect(0, 2, 18, 6, 'white', 2);
  s.rrect(4, 0, 10, 4, 'white', 1);
  s.rect(5, 0, 4, 1, 'glint').rect(2, 2, 3, 1, 'glint');
  s.rect(2, 7, 14, 1, 'glass3');
  return s;
}

const sheet = new SheetBuilder('ort-schwimmbad');
const bild = ortsbild();
sheet.add('ort.schwimmbad', bild, { logical: [BREITE, MAX_H] });
FENSTER.forEach((fx, i) => {
  const s = new Sprite(104, 88);
  fenster(s, 0, 0, true, i);
  sheet.add(`ort.schwimmbad.fenster.nacht.${i}`, s, { pivot: { x: 0, y: 88 } });
});
{
  const s = new Sprite(116, 56);
  oberlicht(s, 0, 0, true);
  sheet.add('ort.schwimmbad.oberlicht.nacht', s, { pivot: { x: 0, y: 56 } });
}
{
  const s = new Sprite(96, 80);
  sprossen(s, 0, 0);
  sheet.add('ort.schwimmbad.fenster.sprossen', s, { pivot: { x: 0, y: 80 } });
}
sheet.add('ort.schwimmbad.wolke', wolke(), { pivot: { x: 0, y: 8 } });
const res = sheet.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) {
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { mkdirSync, statSync } = await import('node:fs');
  const dir = join(tmpdir(), 'puppenstube-pixel');
  mkdirSync(dir, { recursive: true });
  // Ganzes Bild 1:1 und Nachtfassung, Ausschnitte 3× (mit Tagwolke und Nachtteilen eingesetzt)
  bild.toPNG(join(dir, 'ort-schwimmbad-ganz.png'));
  bild.night().toPNG(join(dir, 'ort-schwimmbad-ganz-nacht.png'));
  const mitNacht = bild.clone();
  FENSTER.forEach((fx, i) => { const s = new Sprite(104, 88); fenster(s, 0, 0, true, i); mitNacht.blit(s, X(fx - 2), Y(70)); });
  for (const x of OBERLICHT) { const s = new Sprite(116, 56); oberlicht(s, 0, 0, true); mitNacht.blit(s, X(x - 1), Y(9)); }
  const mitWolke = bild.clone();
  FENSTER.forEach((fx, i) => { mitWolke.blit(wolke(), X(fx + 10 + i * 6), Y(77 + (i % 2) * 14)); const sp = new Sprite(96, 80); sprossen(sp, 0, 0); mitWolke.blit(sp, X(fx), Y(72)); });
  const cuts = [[0, 0, 440, 528], [420, 0, 440, 528], [840, 0, 440, 528], [1120, 0, 440, 528]];
  cuts.forEach(([cx, cy, cw, ch], k) => {
    mitWolke.crop(cx, cy, cw, ch).toPNG(join(dir, `ort-schwimmbad-tag-${k}.png`), 2);
    mitNacht.night().crop(cx, cy, cw, ch).toPNG(join(dir, `ort-schwimmbad-nacht-${k}.png`), 2);
  });
  console.log(`Vorschau: ${dir}  (${Math.round(statSync(res.png).size / 1024)} KB PNG)`);
}
