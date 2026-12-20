// HD-Grafik für das Pack „Münzen & Sparschwein“ (src/packs/55-geld.js), Plan 04 H2 Teil 1.
// Start: node src/packs/55-geld/art-src/geld.mjs [--vorschau]   -> art/geld.png + art/geld.json
//
// Bestand (Frame-Name -> Herkunft im Pack-Code). Alle Typ-Frames 2w×2h, Anker unten links, sofern
// kein pivot angegeben ist. Ziffern der Münzzahl bleiben Code (keine Schrift im Bild).
//
// Typ geld:sparschwein (12×10 -> 24×20), draw(): Zustand nach Münzstand n = stand(S)
//   geld:sparschwein.leer                 n < 5: Schwein ohne Münze im Schlitz
//   geld:sparschwein.halb                 5 <= n < 30: eine Münze steckt im Schlitz
//   geld:sparschwein.voll                 n >= 30: zwei Münzen im Schlitz
//   geld:sparschwein.voll.funkeln.0-2     n >= 30 und (S.time + o.x*0.37) % 4 < 0.35: Funkeln über dem
//                                         Schwein (Tag, 24×28, pivot {0,28}: ragt 4 logische px nach oben)
//   (Wackeln/Hüpfen = Kern-wiggle, kein eigenes Bild)
// Typ geld:verkaufsstand (24×22 -> 48×44), draw(): s.open > 0 -> Glocke schwingt (sw = round(sin(t*9)))
//   geld:verkaufsstand                    ruhig, ohne Ware
//   geld:verkaufsstand.klingeln.0-3       Glocke schwingt 0, +1, 0, -1 (Tag, je 175 ms ≈ eine Periode 0,7 s)
//   geld:verkaufsstand.paeckchen          Rückfall-Päckchen, wenn die Ware (s.ware) kein zeichenbares Item hat
//   geld:verkaufsstand.paeckchen.klingeln.0-3
//   Ware mit eigenem Item-Bild: Overlay im Code, Handpunkt bei logisch (x+11, y+10) = HD (22, 20);
//   Funkeln der Ware bei logisch (x+16, y+9): Overlay p.geld:glanz.
// Typ geld:wunschzettel (10×12 -> 20×24, Wand), draw(): Liste d.wuensche
//   geld:wunschzettel                     Zettel mit Magnet, ohne Bildchen (Grund für die Bildchen-Overlays)
//   geld:wunschzettel.leer                keine Wünsche: rosa Herz
//   geld:wunschzettel.bild.0-6            Bildchen 3×3 logisch (6×6) in BILD-Farben red, blue, green,
//                                         purple, orange, teal, pink (Index = hash(key) % 7), Plätze
//                                         logisch (2,3) (6,3) (4,7) = HD (4,6) (12,6) (8,14)
//   geld:wunschzettel.bild.7              unbekannter Wunsch (greyLight)
//   Glitzern (reicht, 1 Hz) bei logisch (x+9, y): Overlay p.geld:glanz.
// Typ geld:muenze (10×10 -> 20×20, Fundmünze), draw(): Funkeln, wenn floor(t*1.5 + o.x%7) % 3 === 0
//   geld:muenze                           liegende Münze
//   geld:muenze.funkeln.0-2               mit Funkeln oben rechts (Tag, je 220 ms)
// items geld:muenze (draw 3×3 an der Hand, Rechteck (x-1, y-2)):
//   item.geld:muenze                      6×6, pivot {2,4} = Handpunkt (Slice nach sheet.mjs-Art)
// particles geld:muenze (dreht sich, Form wechselt mit 2 Hz):
//   p.geld:muenze.0-3                     Vorderseite, schräg, Kante, schräg (Tag, je 125 ms), 8×8, pivot {4,4}
// eigenes Funkeln (für Overlays von Sparschwein, Zettel, Stand, Münze; Farbe GLANZ):
//   p.geld:glanz.0-2                      klein, groß, mittel (Tag, je 120 ms), 8×8, pivot {3,3}
// icons geld:muenze (7×7, auch Rad-Symbol „Münze schenken“):
//   icon.geld:muenze                      14×14
//   icon.geld:muenze.gross                28×28 (bigIcon, Plan §8)
// HUD-Anzeige oben Mitte (hudDraw) und Preis-Münzstapel (zeichnePreis, api für andere Packs):
//   ui.geld:muenze.stapel                 eine Stapelmünze 7×3 + Oberkante (14×8), Münzen je 2 HD-px versetzt
//                                         stapeln: Bild bei logisch (x, y-1), y = base-3-i
//   ui.geld:muenze.stapel.blass           blass (Preis höher als Guthaben)
//   ui.geld:saeckchen(.blass)             Säckchen 9×9 (18×18), ab 10
//   ui.geld:saecke.1-9                    Säckchen-Haufen der Anzeige (QA: 10, 20, 30 sahen gleich aus): so viele
//                                         kleine Säckchen (je 7×7) wie volle Zehner, unten bündig, 13 hoch,
//                                         7/11/11/15/15/15/16/16/16 breit (Reihen 1, 2, 2+1, 3+1, 3+2, 3+2+1, 4+2+1,
//                                         4+3+1, 4+3+2)
//   ui.geld:truhe(.blass)                 Truhe 13×10 (26×20), ab 100
//   ui.geld:schale                        leere Schale 9×3 (18×6), null Münzen (nie rot, nie traurig)
//   ui.geld:muenze.flug                   Flugmünze 3×3 (6×6) für Münzflüge zum Stapel
// Nicht im Pack: Posen mit draw/overlay, charLayers, species, looks, faces, Orte (keine).
import { Sprite, RAMPS, hd } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const GOLD = RAMPS.yellow;      // [a86e2a, dea23a, f7d354 = C.yellow, ffe98e, fff8cf]
const PINK = RAMPS.pink;        // C.pink in der Mitte
const RED = RAMPS.red;
const WOOD = RAMPS.wood;        // C.wood, woodDark, woodLight
const WALNUT = RAMPS.walnut;    // [2] = C.brown
const PAPER = RAMPS.cream;      // [3] = C.white
const TEAL = RAMPS.teal;
const LAMP = RAMPS.lamp;        // [2] = C.lightWarm
const STEEL = RAMPS.steel;
const WOODTOP = [WOOD[0], WOOD[2], WOOD[3], WOOD[4], RAMPS.birch[4]];   // Thekenbrett in woodLight
const GLANZ = 'fire4';          // #fff3b0, die GLANZ-Farbe des Packs

// ------------------------------------------------------------------ Helfer

/** Ring (Pixel von ellipse(r) ohne ellipse(r-1)) als Liste [x, y]. */
function ring(w, h, cx, cy, rx, ry) {
  const a = new Sprite(w, h).ellipse(cx, cy, rx, ry, '#000000');
  const b = new Sprite(w, h).ellipse(cx, cy, rx - 1, ry - 1, '#000000');
  const out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a.get(x, y) && !b.get(x, y)) out.push([x, y]);
  return out;
}

/**
 * Münze von vorn: Goldscheibe mit Rand (vertiefte Fläche), Glanzbogen oben links, optional
 * Herz-Prägung. Eigener Teil mit Umriss GOLD[0].
 */
function coinFace(s, cx, cy, r, { rim = true, heart = false, glint = true } = {}) {
  s.part((p) => {
    p.ellipse(cx, cy, r, r, GOLD[2]);
    p.shadeShape(GOLD[2], GOLD, { depth: r >= 6 ? 2 : 1, highlight: 1 });
    if (rim && r >= 4) {
      // Innenkante des Rands: oben links im Schatten, unten rechts im Licht (Fläche liegt tiefer)
      for (const [x, y] of ring(p.w, p.h, cx, cy, r - 2, r - 2)) {
        const up = (x - cx) + (y - cy) < 0;
        p.set(x, y, up ? GOLD[1] : GOLD[3]);
      }
    }
    if (heart) {
      const H = r >= 10 ? ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...']
        : ['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'];
      const hx = Math.round(cx - H[0].length / 2), hy = Math.round(cy - H.length / 2);
      // geprägt: Herz hell, darunter/rechts ein Schattenpixel
      H.forEach((row, j) => [...row].forEach((ch, i) => {
        if (ch !== 'x') return;
        p.set(hx + i + 1, hy + j + 1, GOLD[1]);
      }));
      H.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'x') p.set(hx + i, hy + j, GOLD[3]); }));
      p.set(hx, hy + 1, GOLD[4]);
    }
    if (glint) {
      // Glanzbogen oben links
      const gx = Math.round(cx - r * 0.55), gy = Math.round(cy - r * 0.55);
      p.set(gx, gy, GOLD[4]).set(gx + 1, gy - 1, GOLD[4]).set(gx, gy + 1, GOLD[4]);
      if (r >= 6) p.set(gx - 1, gy + 2, GOLD[3]).set(gx + 2, gy - 1, GOLD[3]);
    }
  }, GOLD);
  return s;
}

/** Funkelstern ohne Umriss: Mitte Glanzweiß, Strahlen GLANZ/gelb. size 1..3. */
function star(s, x, y, size) {
  const arms = [GLANZ, 'yellow3', 'yellow2'];
  for (let i = 1; i <= size; i++) {
    const c = arms[Math.min(arms.length - 1, i - 1 + (size === 1 ? 0 : 0))];
    s.set(x + i, y, c).set(x - i, y, c).set(x, y + i, c).set(x, y - i, c);
  }
  if (size >= 3) s.set(x + 1, y + 1, GLANZ).set(x - 1, y - 1, GLANZ).set(x + 1, y - 1, GLANZ).set(x - 1, y + 1, GLANZ);
  s.set(x, y, 'glint');
  return s;
}

/** Blasse Fassung (Preis höher als Guthaben): jeder Rampenton 1–2 Stufen heller, Umriss bleibt sichtbar. */
function blass(src) {
  const map = new Map();
  const shift = [1, 3, 3, 4, 4];
  for (const r of Object.values(RAMPS)) {
    r.forEach((c, i) => { if (!map.has(c)) map.set(c, r[shift[i]]); });
  }
  const s = src.clone();
  s.px = s.px.map((c) => (c === null ? null : map.get(c.slice(0, 7)) || c));
  return s;
}

// ------------------------------------------------------------------ Sparschwein

function schwein(stufe, funkel = -1) {
  const ex = funkel >= 0 ? 8 : 0;               // Platz über dem Schwein für das Funkeln
  const s = new Sprite(24, 20 + ex);
  const Y = ex;

  // Ringelschwänzchen links (dünn, ohne Umriss)
  s.ascii(['.pp', 'p..', '.pp', '..p'], { p: PINK[1] }, 0, 6 + Y);

  // Beinchen hinter dem Bauch
  for (const lx of [7, 15]) {
    s.part((p) => {
      p.rect(lx, 14 + Y, 2, 4, PINK[2]).rect(lx + 1, 14 + Y, 1, 4, PINK[1]);
      p.rect(lx, 18 + Y, 2, 2, PINK[0]);         // Klauen
    }, PINK);
  }

  // Körper
  s.part((p) => {
    p.ellipse(11.5, 10.5 + Y, 8.5, 5.5, PINK[2]);
    p.shadeShape(PINK[2], PINK, { depth: 2, highlight: 1 });
    p.rect(6, 6 + Y, 6, 1, PINK[4]).set(5, 7 + Y, PINK[4]);          // Glanzkante auf dem Rücken
    p.dither(5, 14 + Y, 13, 1, PINK[1], { only: PINK[2] });             // weicher Übergang zum Bauch
  }, PINK);

  // Ohr (vorn, oben rechts)
  s.part((p) => {
    p.poly([[14, 7 + Y], [15.5, 2 + Y], [19, 6 + Y], [18, 7 + Y]], PINK[2]);
    p.set(16, 5 + Y, PINK[1]).set(16, 6 + Y, PINK[1]).set(17, 6 + Y, PINK[1]);
  }, PINK);

  // Rüssel
  s.part((p) => {
    p.rrect(19, 8 + Y, 4, 6, PINK[3], 1);
    p.rect(22, 9 + Y, 1, 4, PINK[2]);
    p.set(21, 9 + Y, PINK[1]).set(21, 12 + Y, PINK[1]);                // Nasenlöcher
    p.set(20, 9 + Y, PINK[4]);
  }, PINK);

  // Auge mit Glanz (Blick nach rechts), Bäckchen
  s.rect(15, 8 + Y, 2, 3, 'eye').set(16, 8 + Y, 'eyeHi');
  s.rect(16, 12 + Y, 2, 1, 'cheek');

  // Münzen im Schlitz
  const slotCoin = (x0, y0) => s.part((p) => {
    p.rrect(x0, y0, 6, 6, GOLD[2], 2);
    p.rect(x0 + 1, y0 + 1, 1, 4, GOLD[3]).set(x0 + 2, y0, GOLD[3]);
    p.rect(x0 + 5, y0 + 2, 1, 4, GOLD[1]).rect(x0 + 4, y0 + 1, 1, 1, GOLD[1]);
    p.set(x0 + 1, y0 + 1, GOLD[4]).set(x0 + 2, y0 + 1, GOLD[4]);
  }, GOLD);
  if (stufe === 'voll') slotCoin(11, 0 + Y);
  if (stufe !== 'leer') slotCoin(7, 2 + Y);

  // Schlitz (über die Münzen, damit sie darin stecken)
  s.rect(7, 6 + Y, 7, 1, PINK[0]).rect(8, 7 + Y, 5, 1, PINK[1]);

  if (funkel >= 0) star(s, 11, 3, [1, 3, 2][funkel]);
  return s;
}

// ------------------------------------------------------------------ Verkaufsstand

function stand({ paeckchen = false, sw = 0 } = {}) {
  const s = hd(24, 22);                         // 48×44

  // Pfosten (woodDark)
  for (const px of [5, 41]) s.part((p) => { p.rect(px, 14, 2, 30, WOOD[1]); p.rect(px, 14, 1, 30, WOOD[2]); }, WOOD);

  // Markise mit Streifen und Bogenkante
  s.part((p) => {
    p.rect(1, 5, 46, 10, RED[2]);
    for (let i = 0; i < 5; i++) p.rect(6 + i * 8, 5, 4, 10, PAPER[3]);
    // Bogen unter jedem Streifen
    for (let x0 = 2; x0 < 46; x0 += 4) {
      const white = p.get(x0, 10) === PAPER[3] || p.get(x0 + 1, 10) === PAPER[3];
      p.rect(x0, 15, 4, 2, white ? PAPER[3] : RED[2]).rect(x0 + 1, 17, 2, 1, white ? PAPER[3] : RED[2]);
    }
    // Licht oben, Schatten unten
    for (let x = 1; x < 47; x++) {
      const w = p.get(x, 10) === PAPER[3];
      p.set(x, 5, w ? PAPER[4] : RED[3]).set(x, 6, w ? PAPER[3] : RED[3]);
      p.set(x, 13, w ? PAPER[2] : RED[1]).set(x, 14, w ? PAPER[1] : RED[1]);
      const by = p.get(x, 17) ? 17 : 16;
      p.set(x, by, w ? PAPER[1] : RED[1]);
    }
    p.set(2, 5, RED[4]).set(3, 5, RED[4]);
  }, RED);

  // Theke: Front und Brett
  s.part((p) => {
    p.box(4, 30, 40, 14, WOOD, { outline: false });
    for (const y of [35, 39]) p.rect(4, y, 39, 1, WOOD[1]).rect(5, y + 1, 37, 1, WOOD[3]);
    p.set(14, 33, WOOD[1]).set(30, 37, WOOD[1]).set(21, 41, WOOD[1]);     // Astlöcher
  }, WOOD);
  s.part((p) => p.box(3, 27, 42, 4, WOODTOP, { outline: false }), WOOD);

  // Glocke an der Markise (schwingt um sw logische px)
  const bx = 2 * sw;
  s.line(37, 16, 37 + bx, 18, WALNUT[1]);
  s.part((p) => {
    p.rect(36 + bx, 19, 2, 1, GOLD[2]).rect(35 + bx, 20, 4, 2, GOLD[2]).rect(34 + bx, 22, 6, 1, GOLD[2]);
    p.set(35 + bx, 20, GOLD[3]).set(35 + bx, 21, GOLD[3]).set(36 + bx, 19, GOLD[4]).set(36 + bx, 20, GOLD[4]);
    p.set(38 + bx, 21, GOLD[1]).rect(36 + bx, 22, 4, 1, GOLD[1]);
  }, GOLD);
  s.rect(36 + bx, 24, 2, 1, GOLD[0]);

  // Körbchen auf der Theke
  s.part((p) => {
    p.rrect(15, 22, 14, 5, WALNUT[2], 1);
    p.pattern(15, 23, 14, 4, WALNUT[1], { kind: 'check', step: 2, only: WALNUT[2] });
    p.rect(15, 22, 14, 1, WALNUT[3]).set(16, 22, WALNUT[4]);
  }, WALNUT);

  if (paeckchen) {
    s.part((p) => {
      p.rect(17, 15, 10, 9, LAMP[2]);
      p.rect(17, 15, 10, 1, LAMP[3]).rect(17, 15, 1, 9, LAMP[3]).rect(26, 16, 1, 8, LAMP[1]).rect(18, 23, 9, 1, LAMP[1]);
      p.rect(21, 15, 2, 9, RED[2]).set(21, 16, RED[3]);                    // Band
    }, LAMP);
    s.part((p) => {                                                        // Schleife
      p.rect(18, 12, 3, 2, RED[2]).rect(23, 12, 3, 2, RED[2]).rect(21, 13, 2, 2, RED[1]);
      p.set(18, 12, RED[3]).set(23, 12, RED[3]);
    }, RED);
  }
  return s;
}

// ------------------------------------------------------------------ Wunschzettel

function zettel({ herz = false } = {}) {
  const s = hd(10, 12);                         // 20×24
  s.part((p) => {
    p.poly([[1, 3], [19, 3], [19, 19], [15, 23], [1, 23]], PAPER[3]);
    p.rect(18, 4, 1, 15, PAPER[2]).rect(2, 22, 13, 1, PAPER[2]);
    p.rect(1, 3, 17, 1, PAPER[4]);
    for (const ly of [9, 13, 17]) p.rect(3, ly, 12, 1, PAPER[1]);       // zarte Linien
    // Eselsohr unten rechts (heute greyLight-Pixel)
    p.poly([[15, 19], [19, 19], [15, 23]], STEEL[3]);
    p.set(15, 19, PAPER[1]).set(15, 20, PAPER[1]).set(15, 21, PAPER[1]).set(16, 19, PAPER[1]).set(17, 19, PAPER[1]);
  }, PAPER);
  // Magnet (rot)
  s.part((p) => {
    p.ellipse(9.5, 2.5, 2.5, 2, RED[2]);
    p.shadeShape(RED[2], RED, { depth: 1, highlight: 1 });
    p.set(8, 1, RED[4]);
  }, RED);
  if (herz) {
    s.part((p) => {
      p.ascii(['.hh..hh.', 'hhhhhhhh', 'hhhhhhhh', '.hhhhhh.', '..hhhh..', '...hh...'], { h: PINK[2] }, 6, 9);
      p.shadeShape(PINK[2], PINK, { depth: 1, highlight: 1 });
      p.set(7, 10, PINK[4]);
    }, PINK);
  }
  return s;
}

/** Wunsch-Bildchen 3×3 logisch -> 6×6. */
function bildchen(ramp) {
  const s = new Sprite(6, 6);
  s.rect(0, 0, 6, 6, ramp[0]);
  s.rect(1, 1, 4, 4, ramp[2]);
  s.rect(1, 1, 3, 1, ramp[3]).rect(1, 2, 1, 2, ramp[3]).set(1, 1, ramp[4]);
  s.rect(4, 2, 1, 3, ramp[1]).rect(2, 4, 2, 1, ramp[1]);
  return s;
}

// ------------------------------------------------------------------ Münze

function muenze(funkel = -1) {
  const s = hd(10, 10);                         // 20×20
  coinFace(s, 9.5, 11.5, 7, { rim: true, heart: true });
  if (funkel >= 0) star(s, 16, 3, [1, 3, 2][funkel]);
  return s;
}

// kleine Münze 6×6 (Hand-Ding, Flugmünze): Pixelkarte
const KLEIN = ['.oooo.', 'oWLYYo', 'oLYYko', 'oYYYko', 'oYkkko', '.oooo.'];
const KL = { o: GOLD[0], W: GOLD[4], L: GOLD[3], Y: GOLD[2], k: GOLD[1] };
const klein = () => new Sprite(6, 6).ascii(KLEIN, KL);

/** Dreh-Partikel 8×8: 0 vorn, 1 schräg, 2 Kante, 3 schräg (gespiegelt). */
function drehMuenze(n) {
  const s = new Sprite(8, 8);
  if (n === 0) s.ascii(KLEIN, KL, 1, 1);
  else if (n === 2) s.ascii(['.o.', 'oLo', 'oYo', 'oYo', 'oko', '.o.'], KL, 3, 1);
  else {
    s.ascii(['.oo.', 'oLYo', 'oYko', 'oYko', 'okko', '.oo.'], KL, 2, 1);
    if (n === 3) s.flipX();
  }
  return s;
}

function glanz(n) {
  const s = new Sprite(8, 8);
  return star(s, 3, 3, [1, 3, 2][n]);
}

// ------------------------------------------------------------------ Symbole

function icon() {
  const s = new Sprite(14, 14);
  return coinFace(s, 6.5, 6.5, 5.5, { rim: true, heart: false });
}
function iconGross() {
  const s = new Sprite(28, 28);
  return coinFace(s, 13.5, 13.5, 12, { rim: true, heart: true });
}

// ------------------------------------------------------------------ HUD und Preis

function stapelMuenze() {
  const o = GOLD[0], Y = GOLD[2], L = GOLD[3], W = GOLD[4], k = GOLD[1];
  return new Sprite(14, 8).ascii([
    '...oooooooo...',
    '.ooLLWLLYYYoo.',
    'oLLkkkkkkkYYko',
    'oLkYYYYYYYYLko',
    'oYYLLLLLLLLYko',
    'ookYYYYYYYYkoo',
    'okLkkkkkkkkkko',
    '.oooooooooooo.',
  ], { o, Y, L, W, k });
}

function saeckchen() {
  const s = new Sprite(18, 18);
  coinFace(s, 9, 2.5, 2, { rim: false });                              // Münze schaut oben heraus
  s.part((p) => {                                                      // Bauch
    p.ellipse(9, 12.5, 7.5, 4, WALNUT[2]);
    p.shadeShape(WALNUT[2], WALNUT, { depth: 2, highlight: 1 });
    p.set(5, 10, WALNUT[4]).set(4, 11, WALNUT[4]);
  }, WALNUT);
  s.part((p) => p.rect(7, 7, 4, 2, WALNUT[1]), WALNUT);                // Hals (gerafft)
  s.part((p) => {                                                      // Stoff über dem Knoten, nach oben offen
    p.poly([[7.5, 7], [3.5, 3], [5.5, 2], [7.5, 4], [10.5, 4], [12.5, 2], [14.5, 3], [10.5, 7]], WALNUT[2]);
    p.shadeShape(WALNUT[2], WALNUT, { depth: 1, highlight: 1 });
    p.rect(8, 4, 2, 1, WALNUT[1]);                                     // Öffnung
  }, WALNUT);
  s.part((p) => p.rect(7, 7, 4, 1, GOLD[2]).set(7, 7, GOLD[3]).set(10, 7, GOLD[1]), GOLD);   // Goldschnur
  coinFace(s, 9, 12.5, 2.5, { rim: false });                           // Münzzeichen vorn
  return s;
}

// Kleines Säckchen 14×14 (7×7) für den Haufen: Rüschen oben, Goldschnur, Bauch mit Münzzeichen
function kleinerSack() {
  const o = WALNUT[0], D = WALNUT[1], M = WALNUT[2], L = WALNUT[3], H = WALNUT[4];
  return new Sprite(14, 14).ascii([
    '..ooo....ooo..',
    '.oHLMo..oMMDo.',
    '..oLMMooMMDo..',
    '...oMMMMMDo...',
    '....oGGGYo....',
    '...oMMMMMDo...',
    '..oMLMMMMMDo..',
    '.oMHLMMMMMMDo.',
    'oMHLMMMMMMMMDo',
    'oMLMMMYYkMMMDo',
    'oMMMMMYkkMMMDo',
    'oMMMMMMMMMMDDo',
    '.oDMMMMMMMDDo.',
    '..oooooooooo..',
  ], { o, D, M, L, H, G: GOLD[2], Y: GOLD[3], k: GOLD[1] });
}

// Haufen aus n kleinen Säckchen (1–9): Reihen von unten, jede mittig auf der untersten, obere liegen vorn auf.
// Abstand in der Reihe 8 (bis 3 Säckchen) bzw. 6 (4 unten), Reihen 6 höher; Bild 26 hoch, unten bündig.
// Breite und Höhe des Haufens wachsen nie zurück (7 = 4+2+1, nicht 4+3, sonst wäre er flacher als 6).
const HAUFEN = [null, [1], [2], [2, 1], [3, 1], [3, 2], [3, 2, 1], [4, 2, 1], [4, 3, 1], [4, 3, 2]];
function saeckeHaufen(n) {
  const rows = HAUFEN[n], sack = kleinerSack(), d = rows[0] > 3 ? 6 : 8;
  const w = 14 + d * (rows[0] - 1);
  const s = new Sprite(w, 26);
  rows.forEach((c, r) => {
    const x0 = (w - (14 + d * (c - 1))) / 2;
    for (let i = 0; i < c; i++) s.blit(sack, x0 + d * i, 12 - 6 * r);
  });
  return s;
}

function truhe() {
  const s = new Sprite(26, 20);
  s.part((p) => {
    p.rrect(1, 1, 24, 8, WOOD[3], 3);                                    // Deckel (woodLight)
    p.rect(1, 9, 24, 10, WOOD[2]);                                       // Kasten
    p.rect(4, 1, 18, 1, WOOD[4]).rect(1, 4, 1, 3, WOOD[4]).set(2, 3, WOOD[4]).set(3, 2, WOOD[4]);
    p.rect(2, 5, 22, 1, WOOD[2]);                                        // Deckelfuge
    p.rect(2, 13, 22, 1, WOOD[1]).rect(2, 14, 22, 1, WOOD[3]);           // Brettfuge
    p.rect(1, 17, 24, 2, WOOD[1]);                                       // Boden im Schatten
    p.rect(24, 9, 1, 8, WOOD[1]);
    // Goldbeschläge: Band zwischen Deckel und Kasten, zwei senkrechte Bänder
    p.rect(1, 7, 24, 2, GOLD[2]).rect(1, 8, 24, 1, GOLD[1]).set(2, 7, GOLD[4]);
    for (const bx of [5, 19]) p.rect(bx, 1, 2, 18, GOLD[2]).rect(bx, 1, 1, 18, GOLD[3]).rect(bx + 1, 9, 1, 10, GOLD[1]);
    // Schloss
    p.rect(11, 7, 4, 5, GOLD[2]).rect(11, 7, 1, 5, GOLD[3]).rect(14, 8, 1, 4, GOLD[1]).set(11, 7, GOLD[4]);
    p.rect(12, 9, 2, 1, WOOD[0]).set(12, 10, WOOD[0]);
  }, WOOD);
  return s;
}

function schale() {
  const o = TEAL[0], d = TEAL[1], m = TEAL[2], Y = TEAL[3], L = TEAL[4];
  return new Sprite(18, 6).ascii([
    '..oooooooooooooo..',
    '.oddddddddddddddo.',
    'oLLLLLLLLLLLLLLmmo',
    '.oLYYYYYYYYYYYYmo.',
    '..oYYYYYYYYYYmmo..',
    '...oooooooooooo...',
  ], { o, d, m, Y, L });
}

// ------------------------------------------------------------------ Blatt

// Plan 04 §2.3: Frame-Name = Typ-Id samt Präfix, Doppelpunkt erlaubt. sheet.mjs (hd/basis) lässt ':'
// noch nicht zu, darum hier eine eigene Namensprüfung; alles andere macht der SheetBuilder.
class Blatt extends SheetBuilder {
  add(name, sprite, opts) {
    if (!/^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '_'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}

const sheet = new Blatt('geld');
const S ='geld:sparschwein', ST = 'geld:verkaufsstand', Z = 'geld:wunschzettel', M = 'geld:muenze';

for (const st of ['leer', 'halb', 'voll']) sheet.add(`${S}.${st}`, schwein(st), { logical: [12, 10] });
for (let n = 0; n < 3; n++) sheet.add(`${S}.voll.funkeln.${n}`, schwein('voll', n), { tag: `${S}.voll.funkeln`, duration: 120, pivot: { x: 0, y: 28 } });

sheet.add(ST, stand(), { logical: [24, 22] });
const SW = [0, 1, 0, -1];
SW.forEach((sw, n) => sheet.add(`${ST}.klingeln.${n}`, stand({ sw }), { tag: `${ST}.klingeln`, duration: 175, logical: [24, 22] }));
sheet.add(`${ST}.paeckchen`, stand({ paeckchen: true }), { logical: [24, 22] });
SW.forEach((sw, n) => sheet.add(`${ST}.paeckchen.klingeln.${n}`, stand({ paeckchen: true, sw }), { tag: `${ST}.paeckchen.klingeln`, duration: 175, logical: [24, 22] }));

sheet.add(Z, zettel(), { logical: [10, 12] });
sheet.add(`${Z}.leer`, zettel({ herz: true }), { logical: [10, 12] });
const BILD = [RAMPS.red, RAMPS.blue, RAMPS.green, RAMPS.lilac, RAMPS.orange, RAMPS.teal, RAMPS.pink,
  [STEEL[1], STEEL[2], STEEL[3], STEEL[4], STEEL[4]]];
BILD.forEach((r, n) => sheet.add(`${Z}.bild.${n}`, bildchen(r)));

sheet.add(M, muenze(), { logical: [10, 10] });
for (let n = 0; n < 3; n++) sheet.add(`${M}.funkeln.${n}`, muenze(n), { tag: `${M}.funkeln`, duration: 220, logical: [10, 10] });

sheet.add(`item.${M}`, klein(), { pivot: { x: 2, y: 4 } });
for (let n = 0; n < 4; n++) sheet.add(`p.${M}.${n}`, drehMuenze(n), { tag: `p.${M}`, duration: 125, pivot: { x: 4, y: 4 } });
for (let n = 0; n < 3; n++) sheet.add(`p.geld:glanz.${n}`, glanz(n), { tag: 'p.geld:glanz', duration: 120, pivot: { x: 3, y: 3 } });

sheet.add(`icon.${M}`, icon());
sheet.add(`icon.${M}.gross`, iconGross());

sheet.add('ui.geld:muenze.stapel', stapelMuenze());
sheet.add('ui.geld:muenze.stapel.blass', blass(stapelMuenze()));
sheet.add('ui.geld:saeckchen', saeckchen());
sheet.add('ui.geld:saeckchen.blass', blass(saeckchen()));
for (let n = 1; n <= 9; n++) sheet.add(`ui.geld:saecke.${n}`, saeckeHaufen(n));
sheet.add('ui.geld:truhe', truhe());
sheet.add('ui.geld:truhe.blass', blass(truhe()));
sheet.add('ui.geld:schale', schale());
sheet.add('ui.geld:muenze.flug', klein());

sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 5, cols: 6 });
