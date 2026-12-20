// Ort „Wochenmarkt“ (Pack 72-freizeitorte, Ort 'freizeitorte:markt') in HD: Blatt art/ort-markt.png + .json.
// Start: node src/packs/72-freizeitorte/art-src/ort-markt.mjs [--vorschau <ordner>]
//
// Bestand (Frame → Herkunft im Code, 72-freizeitorte.js):
//   ort.freizeitorte:markt            700×528  outdoorBackdrop('markt'): Stadtplatz statt Wald. Himmel durchsichtig
//                                              (L.sky), Pixel (0, 0) = logisch (0, −48). Hinten ein heller Kirchturm mit
//                                              Rosette (rechts der Spieluhr), davor fünf Giebelhäuser (Fenster mit Läden und Blumenkästen,
//                                              Laden-Erdgeschoss), Wimpelkette, Linde im Steintrog (rechts), Laterne
//                                              zwischen Blumen- und Verkaufsstand, Gehweg, Kopfsteinpflaster mit
//                                              Schatten unter den drei Ständen. Steinrahmen um die Tür links.
//                                              Themenfarben: Laub der Linde, Blätter in Blumenkästen und Topf nur aus
//                                              RAMPS.leaf (folgen der Jahreszeit); keine anderen Themenrampen (grass,
//                                              green, soil, roof), damit Häuser, Dächer und Pflaster bleiben.
//   ort.freizeitorte:markt.eingang    40×64    door() des Eingangs (Typ freizeitorte:markt-eingang, 20×32): Haustür
//                                              mit Rundbogen, Oberlicht, Kassetten, Knauf und Stufe.
//   ort.freizeitorte:markt.obst.p0…p2 134×92   stall(…, [rot, gelb, grün]) des Obststands (67×46): Markise rot-weiß,
//                                              Tisch mit Karo-Decke, vier Kisten (Äpfel, Bananen, Birnen) wandern je
//                                              Phase eine Kiste weiter wie die Farben im Code ((i + p) % 3); Schild
//                                              mit Apfel.
//   ort.freizeitorte:markt.blumen.p0…p2 130×92 Blumenstand (65×46): Markise rosa-weiß, drei Eimer mit Sträußen in den
//                                              Farben palette[(p + i) % 5] wie im Code, Töpfchen davor.
//   ort.freizeitorte:markt.verkaufsstand.p0…p2 222×96 Verkaufsstand (111×48): Markise türkis-weiß, Flohmarkt-Tisch mit
//                                              drei Dingen je Phase (Teddy, Ball, Auto, Vase, Kreisel, Tasse …),
//                                              Kasse mit Schublade und Knöpfen, Münzschild (statt A.icon('coin')).
//   ui.ort.freizeitorte:markt         14×14    Kartenbild (Landkarte, Familien-Reiter, Ortsknopf): Marktstand mit
//                                              Markise und Obst. Liegt im Atlas (immer geladen), ersetzt das Bild aus
//                                              der 7×7-Vorlage in freizeitorte.mjs.
// Alle ort.freizeitorte:markt.*-Frames liegen auf der Ortsseite (lazy, kommt mit dem Ort); bis sie dekodiert ist,
// zeichnen die alten draw-Funktionen (Mischbetrieb). Nacht: kein eigenes Bild (Abdunkeln macht der Kern).
import { join } from 'node:path';
import { Sprite, RAMPS, rampOf } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const LOC = 'freizeitorte:markt', ORT = 'ort.' + LOC;
const BREITE = 350, BODEN = 186, TOP = 48, MAX_H = 264;
const SW = 2 * BREITE, SH = 2 * MAX_H;
const X = (lx) => Math.round(2 * lx);
const Y = (ly) => Math.round(2 * (ly + TOP));
const R = RAMPS;
const LAUB = R.leaf;                       // Themenfarbe laub (Jahreszeit)

// Fester Zufall (gleiches Bild bei jedem Lauf)
const hash = (n) => {
  let h = (n * 374761393 + 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Wie Sprite.part(), Schlagschatten aber in der Palette (ein Ton der eigenen Rampe dunkler). v = [dx, dy]. */
function teil(s, fn, umriss, v = [0, 0]) {
  const p = new Sprite(s.w, s.h);
  fn(p);
  if (umriss) p.outline(umriss);
  const [dx, dy] = v, done = new Set();
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    if (p.get(x, y) === null) continue;
    for (let k = 1; k <= Math.max(Math.abs(dx), Math.abs(dy)); k++) {
      const tx = x + Math.sign(dx) * Math.min(k, Math.abs(dx)), ty = y + Math.sign(dy) * Math.min(k, Math.abs(dy));
      const key = ty * s.w + tx, c = s.get(tx, ty);
      if (done.has(key) || c === null || p.get(tx, ty) !== null) continue;
      done.add(key);
      const r = rampOf(c), i = r ? r.indexOf(c) : -1;
      if (i >= 1) s.set(tx, ty, r[i - 1]);
    }
  }
  return s.blit(p);
}

/** Pixel im Rechteck um einen Ton ihrer Rampe abdunkeln (Schatten auf Pflaster und Wand). */
function dunkler(s, x, y, w, h, { dither = false } = {}) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (dither && (x + i + y + j) % 2) continue;
    const c = s.get(x + i, y + j);
    if (c === null) continue;
    const r = rampOf(c), k = r ? r.indexOf(c) : -1;
    if (k >= 1) s.set(x + i, y + j, r[k - 1]);
  }
}

// ======================================================================================== Kulisse
// --------------------------------------------------------------------------- Kirchturm (fern, hell, ohne Umriss)
function turm(s) {
  const cx = X(228), x0 = X(212), x1 = X(244), top = Y(26), base = Y(150);
  s.rect(x0, top, x1 - x0, base - top, 'stone4');
  s.rect(x1 - 6, top, 6, base - top, 'stone3');
  s.rect(x0, top, 2, base - top, 'cream3');
  for (let y = top + 14; y < base; y += 14) s.rect(x0 + 2, y, x1 - x0 - 8, 1, 'stone3');   // Steinlagen
  s.rect(x0 - 3, top, x1 - x0 + 6, 4, 'stone3').rect(x0 - 3, top, x1 - x0 + 6, 1, 'cream3');  // Gesims
  // Rosette (rundes Blütenfenster; keine Uhr, damit sie nicht mit der Spieluhr oben verwechselt wird)
  const uy = Y(42);
  s.circle(cx, uy, 11, 'stone3');
  s.circle(cx, uy, 9, 'lilac4');
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    s.circle(cx + Math.round(Math.cos(a) * 5), uy + Math.round(Math.sin(a) * 5), 2, 'lilac3');
  }
  s.circle(cx, uy, 2, 'gold2');
  s.set(cx - 5, uy - 6, 'white');
  // Schallfenster (Rundbögen)
  for (const fx of [cx - 10, cx + 4]) {
    s.rect(fx, Y(58), 6, 14, 'lavender1').rect(fx + 1, Y(58) - 1, 4, 1, 'lavender1');
    s.rect(fx + 1, Y(58) + 2, 1, 10, 'lavender2');
  }
  // spitzer Helm mit Kugel und Fähnchen
  const hy = Y(4);
  s.poly([[x0 - 2, top], [cx - 1, hy], [cx + 1, hy], [x1 + 2, top]], 'lavender2');
  for (let y = hy; y < top; y++) {                                   // Schattenseite rechts, Licht links
    const t = (y - hy) / (top - hy), hw = 1 + t * ((x1 - x0) / 2 + 2);
    s.rect(Math.round(cx + 1), y, Math.round(hw), 1, 'lavender1');
    s.set(Math.round(cx - hw), y, 'lavender3');
  }
  for (let y = hy + 10; y < top - 2; y += 9) {
    const t = (y - hy) / (top - hy), hw = 1 + t * ((x1 - x0) / 2 + 2);
    s.rect(Math.round(cx - hw) + 1, y, Math.round(hw * 2) - 2, 1, 'lavender1');
  }
  s.circle(cx, hy - 3, 2, 'gold2').set(cx - 1, hy - 4, 'gold4');
  s.rect(cx, hy - 14, 1, 10, 'gold1');
  s.poly([[cx + 1, hy - 14], [cx + 8, hy - 12], [cx + 1, hy - 10]], 'coral3');
}

// --------------------------------------------------------------------------- Häuser
// x, w (logisch), Traufe und First (logisch), Wand-Rampe (Ton 4 Fläche, 3 Schatten), Dach, Läden, Art
const HAEUSER = [
  { x: -6, w: 74, traufe: 82, first: 60, wand: R.coral, dach: R.brick, laden: R.teal, art: 'giebel', fenster: [10, 30, 50] },
  { x: 68, w: 62, traufe: 92, first: 72, wand: R.yellow, dach: R.lavender, laden: R.lavender, art: 'fachwerk', fenster: [9, 26, 43] },
  { x: 130, w: 92, traufe: 104, first: 92, wand: R.sand, dach: R.brick, laden: R.coral, art: 'rathaus', fenster: [8, 27, 47, 66] },
  { x: 222, w: 62, traufe: 86, first: 66, wand: R.teal, dach: R.lavender, laden: R.blue, art: 'giebel', fenster: [9, 26, 43] },
  { x: 284, w: 72, traufe: 78, first: 56, wand: R.pink, dach: R.brick, laden: R.teal, art: 'treppe', fenster: [9, 29, 49] },
];
const SOCKEL = 141;                         // Oberkante Erdgeschoss (logisch)
const GEHWEG = 163;                         // Hausfuß / Gehweg (logisch)

function fenster(s, x, y, w, h, laden, { kasten = true, seed = 0 } = {}) {
  // Läden
  if (laden) for (const lx of [x - 7, x + w + 1]) {
    s.rect(lx, y, 6, h, laden[3]);
    for (let yy = y + 2; yy < y + h - 1; yy += 3) s.rect(lx + 1, yy, 4, 1, laden[2]);
    s.rect(lx + (lx < x ? 0 : 5), y, 1, h, laden[2]);
  }
  s.rect(x - 1, y - 1, w + 2, h + 2, 'cream3');                   // Rahmen
  s.rect(x + 1, y + 1, w - 2, h - 2, 'glass2');
  s.rect(x + 1, y + 1, w - 2, 3, 'glass1');                      // Sturz-Schatten im Glas
  for (let k = 0; k < 4; k++) s.set(x + 3 + k, y + h - 4 - k * 2, 'glass3').set(x + 4 + k, y + h - 4 - k * 2, 'glass3');
  s.set(x + w - 4, y + 5, 'white').set(x + w - 5, y + 6, 'white');
  s.rect(x + Math.floor(w / 2) - 1, y + 1, 2, h - 2, 'cream2');   // Sprossen
  s.rect(x + 1, y + Math.floor(h / 2) - 1, w - 2, 2, 'cream2');
  s.rect(x - 2, y + h + 1, w + 4, 2, 'stone3');                  // Fensterbank
  if (!kasten) return;
  s.rect(x - 1, y + h + 3, w + 2, 4, 'wood3').rect(x - 1, y + h + 6, w + 2, 1, 'wood2');
  for (let i = 0; i < w; i += 2) {                               // Blätter (Themenfarbe laub) und Blüten
    const hh = 2 + Math.floor(hash(seed + i) * 3);
    s.rect(x + i, y + h + 3 - hh, 2, hh, i % 4 ? LAUB[3] : LAUB[2]);
  }
  const bl = ['pink2', 'red3', 'yellow2', 'lilac3', 'coral3'];
  for (let i = 1; i < w - 1; i += 4) {
    const c = bl[(seed + i) % bl.length], by = y + h - 1 - Math.floor(hash(seed * 3 + i) * 2);
    s.rect(x + i, by, 2, 2, c).set(x + i, by, 'cream3');
  }
}

/** Satteldach-Giebel zur Straße: Wand-Dreieck, Dachkanten mit Ziegeln, rundes Bodenfenster. */
function giebel(s, h, wand) {
  const x0 = X(h.x), x1 = X(h.x + h.w), cx = (x0 + x1) / 2, ty = Y(h.traufe), fy = Y(h.first);
  s.poly([[x0, ty], [cx, fy], [x1, ty]], wand[4]);
  // Dachband 7 px breit entlang beider Kanten, Überstand 4 px
  const D = h.dach;
  for (let y = fy - 6; y < ty + 2; y++) {
    const t = (y - (fy - 6)) / (ty + 2 - (fy - 6));
    const half = t * ((x1 - x0) / 2 + 5);
    const l = Math.round(cx - half), r = Math.round(cx + half);
    const band = 7;
    s.rect(l, y, band, 1, D[3]).rect(r - band, y, band, 1, D[2]);
    s.set(l, y, D[2]).set(r - 1, y, D[1]);
    if ((y - fy) % 4 === 0) { s.set(l + 3, y, D[2]); s.set(r - 4, y, D[1]); }
    s.set(l + band, y, D[1]);                                      // Schatten unter der Kante auf der Wand
    if (s.get(r - band - 1, y) === wand[4]) s.set(r - band - 1, y, wand[3]);
  }
  s.rect(Math.round(cx) - 2, fy - 9, 4, 4, D[4]).set(Math.round(cx) - 1, fy - 10, D[3]);   // Firstknauf
  // rundes Bodenfenster
  const oy = Math.round((fy + ty) / 2) + 4;
  s.circle(cx, oy, 5, 'cream3');
  s.circle(cx, oy, 3, 'glass2');
  s.set(Math.round(cx) - 1, oy - 1, 'white');
}

/** Treppengiebel (Stufen statt Schräge), Stufen mit Abdeckung. */
function treppengiebel(s, h, wand) {
  const x0 = X(h.x), x1 = X(h.x + h.w), ty = Y(h.traufe), fy = Y(h.first);
  const stufen = 5, sh = Math.round((ty - fy) / stufen), sw = Math.round((x1 - x0) / (2 * stufen + 1));
  for (let i = 0; i < stufen; i++) {
    const l = x0 + i * sw, r = x1 - i * sw, y = ty - (i + 1) * sh;
    s.rect(l, y, r - l, sh + 1, wand[4]);
    s.rect(l - 1, y - 2, sw + 2, 3, 'stone3').rect(l - 1, y - 2, sw + 2, 1, 'cream3');
    s.rect(r - sw - 1, y - 2, sw + 2, 3, 'stone3').rect(r - sw - 1, y - 2, sw + 2, 1, 'cream3');
  }
  const l = x0 + stufen * sw, r = x1 - stufen * sw;
  s.rect(l, fy - 4, r - l, 6, wand[4]).rect(l - 1, fy - 6, r - l + 2, 3, 'stone3').rect(l - 1, fy - 6, r - l + 2, 1, 'cream3');
  const cx = Math.round((x0 + x1) / 2), oy = ty - 2 * sh;
  s.rect(cx - 4, oy - 6, 8, 10, 'cream3').rect(cx - 3, oy - 5, 6, 8, 'glass2').set(cx - 2, oy - 4, 'white');
  s.rect(cx - 3, oy - 7, 6, 1, 'cream3');
}

/** Rathaus: Traufseite mit Ziegeldach, zwei Gauben, Gesims. */
function rathausDach(s, h, wand) {
  const x0 = X(h.x), x1 = X(h.x + h.w), ty = Y(h.traufe), fy = Y(h.first);
  const D = h.dach;
  s.poly([[x0 - 4, ty], [x0 + 14, fy], [x1 - 14, fy], [x1 + 4, ty]], D[3]);
  for (let y = fy + 3; y < ty; y += 4) s.rect(x0, y, x1 - x0, 1, D[2]);
  for (let y = fy; y < ty; y++) {
    const t = (y - fy) / (ty - fy), l = Math.round(x0 + 14 - t * 18), r = Math.round(x1 - 14 + t * 18);
    s.set(l, y, D[4]).set(r - 1, y, D[1]).set(r - 2, y, D[2]);
  }
  s.rect(x0 + 14, fy, x1 - x0 - 28, 2, D[4]);
  for (const gx of [x0 + 40, x1 - 54]) {                           // Gauben
    s.rect(gx, fy - 8, 14, 14, wand[4]).rect(gx + 10, fy - 8, 4, 14, wand[3]);
    s.poly([[gx - 3, fy - 7], [gx + 7, fy - 15], [gx + 17, fy - 7]], D[2]);
    s.rect(gx + 3, fy - 4, 8, 8, 'glass2').set(gx + 4, fy - 3, 'white').rect(gx + 6, fy - 4, 2, 8, 'cream2');
  }
  s.rect(x0 - 4, ty, x1 - x0 + 8, 3, 'stone3').rect(x0 - 4, ty, x1 - x0 + 8, 1, 'cream3');   // Gesims
}

function haus(s, h, i) {
  const W = h.wand, x0 = X(h.x), x1 = X(h.x + h.w), ty = Y(h.traufe), gy = Y(GEHWEG), sy = Y(SOCKEL);
  if (h.art === 'giebel' || h.art === 'fachwerk') giebel(s, h, W);
  else if (h.art === 'treppe') treppengiebel(s, h, W);
  else rathausDach(s, h, W);
  s.rect(x0, ty, x1 - x0, gy - ty, W[4]);
  s.rect(x1 - 3, ty, 3, gy - ty, W[3]);                           // Schattenkante rechts (Nachbarhaus dahinter)
  s.rect(x0, ty, x1 - x0, 2, W[3]);                              // Schatten unter der Traufe
  if (h.art === 'fachwerk') {                                    // Fachwerk: Balken in hellem Holz
    const B = 'birch2';
    for (const yy of [ty, Y(SOCKEL) - 4, Math.round((ty + sy) / 2) - 2]) s.rect(x0, yy, x1 - x0, 3, B);
    for (let k = 0; k <= 4; k++) s.rect(x0 + Math.round(k * (x1 - x0 - 3) / 4), ty, 3, sy - ty, B);
    const my = Math.round((ty + sy) / 2) - 2;
    for (let k = 0; k < 4; k += 3) {
      const bx = x0 + Math.round(k * (x1 - x0 - 3) / 4);
      s.line(bx + 3, my, bx + Math.round((x1 - x0) / 4), ty + 3, B);
      s.line(bx + 4, my, bx + Math.round((x1 - x0) / 4) + 1, ty + 3, B);
    }
  }
  // Fenster in zwei Reihen über dem Laden
  const reihen = h.art === 'rathaus' ? [Y(110)] : [Y(h.traufe + 8), Y(h.traufe + 8) + 52].filter((y) => y + 30 < sy);
  for (const fy of reihen) for (const fx of h.fenster) {
    fenster(s, x0 + X(fx), fy, 18, 26, h.laden, { seed: i * 31 + fx + fy, kasten: fy !== reihen[0] || h.art === 'rathaus' || i % 2 === 0 });
  }
  // Erdgeschoss: Sockel aus Stein, Ladenfenster, Markisenstreifen
  s.rect(x0, sy, x1 - x0, gy - sy, 'stone4');
  s.rect(x0, sy, x1 - x0, 2, 'stone3').rect(x1 - 3, sy, 3, gy - sy, 'stone3');
  s.rect(x0, gy - 4, x1 - x0, 4, 'stone3');
}

/** Laden im Erdgeschoss (Schaufenster + Tür), sichtbar zwischen den Ständen. */
function laden(s, x, w, farbe) {
  const sy = Y(SOCKEL) + 6, gy = Y(GEHWEG) - 4;
  s.rect(x, sy, w, gy - sy, 'cream2');
  s.rect(x + 2, sy + 8, w - 4, gy - sy - 10, 'glass2');
  s.rect(x + 2, sy + 8, w - 4, 2, 'glass1');
  s.set(x + 4, sy + 12, 'white').set(x + 5, sy + 11, 'white');
  // kleine Markise
  for (let k = 0; k < w; k += 6) s.rect(x + k, sy, 3, 6, farbe[3]).rect(x + k + 3, sy, 3, 6, 'cream3');
  for (let k = 0; k < w; k += 6) s.rect(x + k, sy + 6, 3, 1, farbe[2]);
}

function tuerHinten(s, x) {
  const gy = Y(GEHWEG) - 4, ty = Y(SOCKEL) + 8;
  s.rect(x - 2, ty - 2, 28, gy - ty + 2, 'stone3');
  s.rect(x, ty, 24, gy - ty, 'wood3');
  s.rect(x + 11, ty, 2, gy - ty, 'wood2');
  s.rect(x + 2, ty + 2, 8, 6, 'glass2').rect(x + 14, ty + 2, 8, 6, 'glass2');
  s.set(x + 9, ty + 22, 'gold2').set(x + 15, ty + 22, 'gold2');
}

function haeuser(s) {
  HAEUSER.forEach((h, i) => haus(s, h, i));
  laden(s, X(104), 30, R.teal);              // zwischen Obst- und Blumenstand
  laden(s, X(186), 32, R.coral);              // hinter der Laterne
  tuerHinten(s, X(323));                      // rechts hinter der Linde
  // Tauben auf dem Dach (Haus 4)
  for (const [bx, by] of [[X(236), Y(83)], [X(248), Y(83)]]) {
    s.rect(bx, by - 4, 6, 3, 'porcelain3').rect(bx + 4, by - 6, 3, 3, 'porcelain3').set(bx + 6, by - 5, 'orange2');
    s.rect(bx + 1, by - 2, 4, 1, 'lavender2').set(bx + 5, by - 5, 'ink');
  }
}

// --------------------------------------------------------------------------- Wimpelkette
function wimpel(s) {
  const fl = ['pink3', 'yellow3', 'teal3', 'lilac3', 'coral3', 'blue3'];
  const seil = (x) => {                                           // zwei Bögen 0–175–350 (logisch)
    const lx = x / 2, seg = lx < 175 ? lx : lx - 175, t = seg / 175;
    return Y(114 + 9 * 4 * t * (1 - t));
  };
  for (let x = 0; x < SW; x++) s.set(x, seil(x), 'stone2');
  let n = 0;
  for (let x = 8; x < SW - 8; x += 22) {
    const y = seil(x + 6) + 1, c = fl[n++ % fl.length], r = rampOf(c);
    s.poly([[x, y], [x + 13, y], [x + 6.5, y + 14]], c);
    s.rect(x, y, 13, 1, r[r.indexOf(c) + 1] || c);
    for (let k = 1; k < 13; k++) if (s.get(x + 12 - Math.floor(k / 2), y + k) === c) s.set(x + 12 - Math.floor(k / 2), y + k, r[r.indexOf(c) - 1]);
  }
}

// --------------------------------------------------------------------------- Linde, Topf, Laterne
function linde(s) {
  const cx = X(334), fy = Y(GEHWEG) + 8;
  // Stamm
  s.rect(cx - 4, Y(116), 8, fy - Y(116), 'walnut2').rect(cx + 2, Y(116), 2, fy - Y(116), 'walnut1');
  s.rect(cx - 4, Y(116), 2, fy - Y(116), 'walnut3');
  s.line(cx - 2, Y(126), cx - 14, Y(112), 'walnut2').line(cx + 2, Y(128), cx + 14, Y(114), 'walnut2');
  // Krone aus Ballen (Themenfarbe laub)
  const ballen = [[0, 96, 26, 22], [-22, 104, 16, 14], [22, 102, 18, 15], [-10, 84, 18, 14], [12, 86, 18, 13], [0, 112, 22, 10]];
  for (const [dx, ly, rx, ry] of ballen) s.ellipse(cx + dx, Y(ly), rx, ry, LAUB[2]);
  for (const [dx, ly, rx, ry] of ballen) {                         // Licht oben links, Schatten unten rechts
    for (let y = Y(ly) - ry; y <= Y(ly) + ry; y++) for (let x = cx + dx - rx; x <= cx + dx + rx; x++) {
      const ex = (x - cx - dx) / rx, ey = (y - Y(ly)) / ry;
      if (ex * ex + ey * ey > 1 || s.get(x, y) !== LAUB[2]) continue;
      const l = -ex * 0.6 - ey * 0.8;
      if (l > 0.8 || (l > 0.7 && (x + y) % 2)) s.set(x, y, LAUB[4]);
      else if (l > 0.4) s.set(x, y, LAUB[3]);
      else if (l < -0.45) s.set(x, y, LAUB[1]);
    }
  }
  for (let i = 0; i < 90; i++) {                                   // Blattbüschel: kleine Bögen
    const x = cx - 44 + Math.floor(hash(i + 7) * 88), y = Y(78) + Math.floor(hash(i + 70) * 74);
    const c = s.get(x, y);
    if (c !== LAUB[2] && c !== LAUB[3]) continue;
    const hell = c === LAUB[3];
    s.set(x - 1, y, hell ? LAUB[4] : LAUB[3]).set(x, y - 1, hell ? LAUB[4] : LAUB[3]).set(x + 1, y, hell ? LAUB[4] : LAUB[3]);
    s.set(x - 1, y + 1, LAUB[1]).set(x, y + 1, LAUB[1]).set(x + 1, y + 1, LAUB[1]);
  }
  // Pflanzkübel aus Holz mit Blumen um den Stamm
  const ty = Y(GEHWEG) - 2;
  s.rect(cx - 20, ty - 6, 40, 4, LAUB[2]);
  for (let k = 0; k < 8; k++) s.rect(cx - 19 + k * 5, ty - 8 - (k % 3), 3, 3, LAUB[k % 2 ? 3 : 2]);
  for (const [dx, c] of [[-16, 'pink2'], [-9, 'yellow2'], [8, 'coral3'], [15, 'pink3'], [-3, 'cream3']]) s.rect(cx + dx, ty - 9 + (dx % 3), 2, 2, c);
  s.rect(cx - 22, ty - 3, 44, 16, 'wood3');
  for (let x = cx - 22; x < cx + 22; x += 6) s.rect(x, ty - 1, 1, 14, 'wood2');
  s.rect(cx - 24, ty - 4, 48, 3, 'wood4').rect(cx - 24, ty - 2, 48, 1, 'wood2');
  s.rect(cx + 18, ty - 1, 4, 14, 'wood2').rect(cx - 22, ty + 11, 44, 2, 'wood1');
}

function topf(s, x) {                                             // Blumentopf neben der Tür
  const y = Y(GEHWEG) + 2;
  s.rect(x, y, 14, 10, 'brick3').rect(x - 1, y, 16, 3, 'brick4').rect(x + 11, y + 3, 3, 7, 'brick2');
  s.ellipse(x + 7, y - 5, 8, 6, LAUB[2]);
  s.ellipse(x + 5, y - 7, 4, 3, LAUB[3]);
  s.set(x + 11, y - 3, LAUB[1]).set(x + 10, y - 2, LAUB[1]);
  for (const [dx, dy, c] of [[3, -9, 'pink2'], [9, -8, 'yellow2'], [6, -4, 'pink3'], [12, -5, 'coral3']]) s.rect(x + dx, y + dy, 2, 2, c);
}

function laterne(s) {
  const cx = X(194), fy = Y(GEHWEG) + 6, ky = Y(106);
  s.rect(cx - 6, fy - 4, 12, 4, 'steel1').rect(cx - 4, fy - 8, 8, 4, 'steel2');
  s.rect(cx - 2, ky + 14, 4, fy - 8 - ky - 14, 'steel2').rect(cx + 1, ky + 14, 1, fy - 8 - ky - 14, 'steel1');
  s.rect(cx - 2, ky + 14, 1, fy - 8 - ky - 14, 'steel3');
  // Laternenkopf
  s.rect(cx - 7, ky + 12, 14, 3, 'steel1');
  s.poly([[cx - 6, ky + 12], [cx - 8, ky], [cx + 8, ky], [cx + 6, ky + 12]], 'lamp2');
  s.rect(cx - 5, ky + 2, 3, 8, 'lamp3').set(cx - 4, ky + 3, 'white');
  s.rect(cx - 1, ky, 2, 12, 'steel1');
  s.poly([[cx - 10, ky], [cx, ky - 7], [cx + 10, ky]], 'steel1');
  s.rect(cx - 10, ky - 1, 20, 2, 'steel2');
  s.circle(cx, ky - 9, 2, 'steel2');
}

// --------------------------------------------------------------------------- Tür links (Steinrahmen)
function tuerRahmen(s) {
  const x0 = X(1), x1 = X(25), ty = Y(150), gy = Y(BODEN);
  s.rect(x0, ty + 4, x1 - x0, gy - ty - 4, 'stone3');
  s.ellipse((x0 + x1) / 2, ty + 10, (x1 - x0) / 2, 10, 'stone3');
  s.rect(x0, ty + 4, 2, gy - ty - 4, 'stone4');
  s.set((x0 + x1) / 2, ty, 'stone4').rect((x0 + x1) / 2 - 2, ty - 1, 5, 3, 'stone2');   // Schlussstein
  s.rect(x0 - 2, gy - 6, x1 - x0 + 4, 6, 'stone2').rect(x0 - 2, gy - 6, x1 - x0 + 4, 1, 'stone4');  // Stufe
  // Hausnummer-Schild ohne Zahl: Blümchen
  s.rect(x1 + 2, ty + 14, 8, 8, 'cream3').rect(x1 + 2, ty + 21, 8, 1, 'stone2');
  s.rect(x1 + 5, ty + 16, 2, 2, 'pink2').set(x1 + 4, ty + 17, 'pink3').set(x1 + 7, ty + 17, 'pink3').set(x1 + 5, ty + 19, LAUB[2]);
}

// --------------------------------------------------------------------------- Boden
function gehweg(s) {
  const y0 = Y(GEHWEG), y1 = Y(176);
  s.rect(0, y0, SW, y1 - y0, 'stone4');
  s.rect(0, y0, SW, 1, 'cream3');
  for (let x = 0; x < SW; x += 24) s.rect(x, y0 + 1, 1, y1 - y0 - 1, 'stone3');
  s.rect(0, y0 + 13, SW, 1, 'stone3');
  for (let x = 12; x < SW; x += 24) s.rect(x, y0 + 14, 1, y1 - y0 - 14, 'stone3');
  s.rect(0, y1, SW, 3, 'stone3').rect(0, y1 + 3, SW, 1, 'stone2');     // Bordstein
  s.rect(0, y1, SW, 1, 'cream3');
}

/** Kopfsteinpflaster: Reihen versetzter, gerundeter Steine; hinten flach und klein, vorn größer. Hell und leise. */
function pflaster(s) {
  const y0 = Y(176) + 4;
  s.rect(0, y0, SW, SH - y0, 'stone3');                           // Fugen
  // [Fläche, Licht, Schatten]
  const toene = [['stone4', 'cream3', 'stone3'], ['cream2', 'cream3', 'stone3'], ['birch4', 'cream3', 'birch3'],
    ['sand4', 'cream3', 'sand3'], ['stone3', 'stone4', 'stone2']];
  let y = y0 + 1, row = 0;
  while (y < SH) {
    const h = Math.min(SH - y, y < Y(BODEN) ? 5 + Math.floor(row / 2) : 8 + Math.min(3, Math.floor((y - Y(BODEN)) / 18)));
    let x = -Math.floor(hash(row * 13 + 1) * 12);
    let k = 0;
    while (x < SW) {
      const w = Math.round(h * (1.25 + hash(row * 97 + k * 7) * 0.7));
      const r = hash(row * 31 + k * 17);
      const t = toene[r < 0.6 ? 0 : r < 0.78 ? 1 : r < 0.88 ? 2 : r < 0.95 ? 3 : 4];
      const sx = x + 1, sw = w - 1, sh = h - 1;
      s.rrect(sx, y, sw, sh, t[0], sh > 5 ? 2 : 1);
      s.rect(sx + 2, y, sw - 4, 1, t[1]).set(sx + 1, y + 1, t[1]);
      s.rect(sx + 2, y + sh - 1, sw - 3, 1, t[2]).set(sx + sw - 2, y + sh - 2, t[2]);
      if (sh > 6) s.rect(sx + sw - 1, y + 2, 1, sh - 4, t[2]);
      x += w;
      k++;
    }
    y += h;
    row++;
  }
}

function schatten(s) {
  // Kontaktschatten unter den drei Ständen (Stände stehen fest: Obst 35–102, Blumen 119–184, Verkauf 203–314)
  for (const [a, b] of [[35, 102], [119, 184], [203, 314]]) {
    dunkler(s, X(a) + 4, Y(BODEN) - 10, X(b) - X(a) - 8, 13);
    dunkler(s, X(a) + 8, Y(BODEN) + 3, X(b) - X(a) - 16, 2);
  }
}

function ortsbild() {
  const s = new Sprite(SW, SH);
  turm(s);
  haeuser(s);
  wimpel(s);
  gehweg(s);
  pflaster(s);
  tuerRahmen(s);
  topf(s, X(26));
  laterne(s);
  linde(s);
  schatten(s);
  return s;
}

// ======================================================================================== Dinge
// --------------------------------------------------------------------------- Eingang 20×32
function eingang() {
  const s = new Sprite(40, 64);
  teil(s, (p) => {                                                // Türblatt mit Rundbogen
    p.rect(4, 12, 32, 50, 'wood2');
    p.ellipse(19.5, 13, 16, 11, 'wood2');
    p.shadeShape('wood2', R.wood, { depth: 2, highlight: 1 });
  }, R.walnut);
  // Oberlicht (Fächer)
  teil(s, (p) => {
    p.ellipse(19.5, 13, 11, 7, 'glass2');
    p.rect(8, 13, 24, 6, null);
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) p.line(19.5, 13, 19.5 + Math.sin(a) * 11, 13 - Math.cos(a) * 7, 'wood3');
    p.set(13, 9, 'white').set(14, 8, 'white');
  }, R.wood);
  // Kassetten
  for (const [kx, ky, kw, kh] of [[8, 22, 10, 16], [22, 22, 10, 16], [8, 42, 10, 14], [22, 42, 10, 14]]) {
    s.rect(kx, ky, kw, kh, 'wood1').rect(kx + 1, ky + 1, kw - 2, kh - 2, 'wood3').rect(kx + 1, ky + kh - 2, kw - 2, 1, 'wood2');
    s.rect(kx + 1, ky + 1, kw - 2, 1, 'wood4');
  }
  s.rect(19, 20, 2, 40, 'wood1');
  // Knauf
  s.rect(26, 39, 3, 3, 'gold2').set(26, 39, 'gold4').set(28, 41, 'gold1');
  // Stufe
  s.part((p) => { p.rect(1, 60, 38, 4, 'stone3'); p.rect(1, 60, 38, 1, 'stone4'); }, R.stone);
  return s;
}

// --------------------------------------------------------------------------- Stand (gemeinsam)
/**
 * Marktstand w×h (Sprite-px). markise: Rampe der farbigen Streifen; tisch(p): zeichnet die Auslage.
 * Aufbau: Pfosten, Markise mit Bogenkante oben, Tisch unten (Tischtuch oder Bretter), Beine.
 */
function stand(w, h, markise, { tuch = null, ware = null, vorn = null, schild = null } = {}) {
  const s = new Sprite(w, h);
  const ty = h - 38;                                              // Tischplatte (logisch h − 19)
  // Pfosten
  for (const px of [8, w - 14]) teil(s, (p) => {
    p.rect(px, 20, 6, h - 22, 'wood2');
    p.rect(px, 20, 2, h - 22, 'wood3').rect(px + 4, 20, 2, h - 22, 'wood1');
  }, R.wood);
  // Beine des Tischs
  for (const bx of [12, w - 20]) s.part((p) => { p.rect(bx, h - 8, 8, 8, 'wood1'); p.rect(bx, h - 8, 2, 8, 'wood2'); }, R.wood);
  if (ware) ware(s, ty);                                          // Auslage (hinter der Tischkante)
  // Tisch
  teil(s, (p) => {
    p.rect(4, ty, w - 8, 4, 'wood3');
    p.rect(4, ty, w - 8, 1, 'wood4');
    p.rect(4, ty + 3, w - 8, 1, 'wood2');
  }, R.wood, [0, 1]);
  // Front: Tischtuch mit Bogenkante oder Bretter
  teil(s, (p) => {
    const y0 = ty + 4, y1 = h - 10;
    if (tuch) tuch(p, 6, y0, w - 12, y1 - y0);
    else {
      p.rect(6, y0, w - 12, y1 - y0, 'birch2');
      for (let yy = y0 + 6; yy < y1; yy += 7) p.rect(6, yy, w - 12, 1, 'birch1');
      p.rect(6, y0, w - 12, 1, 'birch3');
    }
  }, R.walnut, [0, 1]);
  if (vorn) vorn(s, ty);
  // Markise: Dachleiste, Streifen, Bogenkante
  teil(s, (p) => {
    p.rect(0, 2, w, 4, markise[1]);
    p.rect(1, 2, w - 2, 1, markise[2]);
    const n = Math.max(6, Math.round(w / 12)), sw = w / n;
    for (let i = 0; i < n; i++) {
      const x0 = Math.round(i * sw), x1 = Math.round((i + 1) * sw), farbig = i % 2 === 0;
      const c = farbig ? markise : R.cream;
      const base = farbig ? 2 : 3;
      p.rect(x0, 6, x1 - x0, 16, c[base]);
      p.rect(x0, 6, x1 - x0, 2, c[base + 1] || c[base]);
      p.rect(x0, 20, x1 - x0, 2, c[base - 1]);
      p.ellipse((x0 + x1 - 1) / 2, 22, (x1 - x0) / 2 - 0.5, 4, c[base]);   // Bogen
      p.rect(x0, 22, x1 - x0, 1, c[base]);
    }
  }, markise, [0, 2]);
  if (schild) schild(s);
  return s;
}

/** Karo-Tischtuch (Vichy) in einer Rampe mit Bogenkante unten. */
function karo(rampe) {
  return (p, x, y, w, h) => {
    p.rect(x, y, w, h - 2, 'cream3');
    for (let j = 0; j < h - 2; j++) for (let i = 0; i < w; i++) {
      const a = Math.floor(i / 4) % 2 === 0, b = Math.floor(j / 4) % 2 === 0;
      if (a && b) p.set(x + i, y + j, rampe[2]);
      else if (a || b) p.set(x + i, y + j, rampe[4]);
    }
    for (let i = 0; i + 8 <= w; i += 8) p.ellipse(x + i + 3.5, y + h - 2, 4, 2, rampe[2]);
    p.rect(x, y, w, 1, rampe[1]);
  };
}

// Obst
function apfel(p, x, y) {
  p.circle(x, y, 4, 'red2');
  p.shadeShape('red2', R.red, { depth: 1, highlight: 1 });
  p.set(x - 2, y - 2, 'red4').set(x - 1, y - 2, 'red4');
  p.set(x, y - 4, 'red1').rect(x, y - 6, 1, 2, 'walnut1').set(x + 1, y - 6, 'green2').set(x + 2, y - 6, 'green3');
}
function birne(p, x, y) {
  p.ellipse(x, y, 4, 4, 'green3'); p.ellipse(x, y - 4, 2.5, 3, 'green3');
  p.shadeShape('green3', R.green, { depth: 1, highlight: 1 });
  p.set(x - 2, y - 1, 'green4').set(x - 1, y - 5, 'green4');
  p.rect(x, y - 9, 1, 2, 'walnut1');
}
/** Bananenstaude: drei gebogene Finger übereinander, Stiel rechts oben. */
function banane(p, x, y) {
  for (let k = 0; k < 3; k++) {
    const f = new Sprite(p.w, p.h);
    for (let i = -9; i <= 8; i++) {
      const yy = y - 4 + k * 4 + Math.round(0.045 * i * i) - (i > 4 ? i - 4 : 0);
      f.rect(x + i, yy, 1, i < -7 || i > 6 ? 2 : 3, 'yellow2');
    }
    f.shadeShape('yellow2', R.yellow, { depth: 1, highlight: 1 });
    f.set(x - 9, y - 4 + k * 4 + 4, 'walnut1');
    f.outline('yellow0');
    p.blit(f);
  }
  p.rect(x + 6, y - 8, 3, 5, 'yellow1').rect(x + 7, y - 10, 2, 2, 'walnut1');
}
const OBST = [
  (p, x, y) => { for (const [dx, dy] of [[-9, 0], [0, 0], [9, 0], [-4.5, -6], [4.5, -6], [0, -12]]) apfel(p, x + dx, y + dy); },
  (p, x, y) => { banane(p, x - 1, y - 5); },
  (p, x, y) => { for (const [dx, dy] of [[-9, 0], [0, 0], [9, 0], [-4.5, -7], [4.5, -7]]) birne(p, x + dx, y + dy); },
];

function kiste(s, x, y, w, inhalt) {
  teil(s, (p) => inhalt(p, x + w / 2, y - 3), 'auto', [1, 1]);
  teil(s, (p) => {
    p.rect(x, y - 2, w, 12, 'birch2');
    p.rect(x, y - 2, w, 1, 'birch3').rect(x, y + 3, w, 1, 'birch1').rect(x, y + 8, w, 1, 'birch1');
    p.rect(x + 3, y, 4, 2, 'birch1').rect(x + w - 7, y, 4, 2, 'birch1');
    p.rect(x, y - 2, 1, 12, 'birch3');
  }, R.birch);
}

function obststand(phase) {
  return stand(134, 92, R.red, {
    tuch: karo(R.red),
    ware: (s, ty) => {
      for (let i = 0; i < 4; i++) kiste(s, 8 + i * 30, ty - 8, 28, OBST[(i + phase) % 3]);
    },
    schild: (s) => {                                              // rundes Schild mit Apfel auf der Markise
      teil(s, (p) => { p.circle(66.5, 13, 8, 'cream3'); p.circle(66.5, 13, 7, 'cream2'); p.circle(66.5, 12, 6, 'cream3'); }, R.red);
      teil(s, (p) => apfel(p, 66, 14), 'red0');
      s.set(68, 9, 'green2').set(69, 9, 'green3');
    },
  });
}

// Blumen
const STRAUSS = [R.pink, R.teal, R.yellow, R.blue, R.lilac];
function tulpe(p, x, y, r) {
  p.rect(x - 2, y - 2, 5, 6, r[2]);
  p.set(x - 2, y - 3, r[2]).set(x, y - 3, r[2]).set(x + 2, y - 3, r[2]);
  p.rect(x - 2, y - 2, 1, 5, r[3]).rect(x + 1, y + 3, 2, 1, r[1]).set(x + 2, y + 2, r[1]);
  p.set(x - 1, y - 1, r[4]);
}
function strauss(s, cx, y, r, seed) {
  teil(s, (p) => {                                                // Stiele und Blätter (keine Themenfarbe)
    for (const [dx, dy] of [[-7, -16], [0, -19], [7, -16], [-4, -10], [4, -10]]) p.line(cx + Math.round(dx / 3), y, cx + dx, y + dy + 3, 'green1');
    p.poly([[cx - 4, y - 2], [cx - 12, y - 9], [cx - 6, y - 4]], 'green2');
    p.poly([[cx + 4, y - 2], [cx + 12, y - 10], [cx + 6, y - 4]], 'green2');
    p.set(cx - 10, y - 8, 'green3').set(cx + 10, y - 9, 'green3');
  }, 'green0');
  for (const [dx, dy] of [[-7, -16], [0, -19], [7, -16], [-4, -10], [4, -10]]) teil(s, (p) => tulpe(p, cx + dx, y + dy, r), r[0]);
  if (seed % 2) s.set(cx - 1, y - 21, 'white');
}
function eimer(s, x, y) {
  teil(s, (p) => {
    p.poly([[x, y], [x + 20, y], [x + 17, y + 15], [x + 3, y + 15]], 'steel3');
    p.rect(x, y, 20, 2, 'steel4');
    p.rect(x + 2, y + 7, 16, 1, 'steel2');
    p.rect(x + 15, y + 2, 2, 12, 'steel2');
    p.set(x + 3, y + 3, 'white').set(x + 4, y + 3, 'white');
  }, R.steel);
}
function blumenstand(phase) {
  return stand(130, 92, R.pink, {
    ware: (s, ty) => {
      for (let i = 0; i < 3; i++) {
        const cx = 29 + i * 36;
        strauss(s, cx, ty - 12, STRAUSS[(phase + i) % 5], i + phase);
        eimer(s, cx - 10, ty - 14);
      }
    },
    vorn: (s, ty) => {                                            // Töpfchen vor dem Tisch
      for (let i = 0; i < 4; i++) {
        const x = 14 + i * 28, y = 76, r = STRAUSS[(phase + i + 2) % 5];
        teil(s, (p) => {
          p.rect(x, y, 10, 8, 'brick3').rect(x - 1, y, 12, 2, 'brick4').rect(x + 8, y + 2, 2, 6, 'brick2');
        }, R.brick);
        teil(s, (p) => {
          p.ellipse(x + 5, y - 3, 6, 3, 'green2');
          p.rect(x + 2, y - 6, 2, 2, r[2]).rect(x + 6, y - 7, 2, 2, r[2]).rect(x + 4, y - 4, 2, 2, r[3]);
        }, 'green0');
      }
    },
  });
}

// Verkaufsstand (Flohmarkt)
const DINGE = {
  teddy(p, x, y) {
    p.circle(x - 6, y - 21, 3, 'walnut3').circle(x + 6, y - 21, 3, 'walnut3');
    p.ellipse(x, y - 6, 8, 7, 'walnut3');
    p.circle(x, y - 16, 7, 'walnut3');
    p.ellipse(x - 8, y - 6, 3, 4, 'walnut3').ellipse(x + 8, y - 6, 3, 4, 'walnut3');
    p.shadeShape('walnut3', R.walnut, { depth: 1, highlight: 1 });
    p.circle(x - 6, y - 21, 1, 'birch4').circle(x + 6, y - 21, 1, 'birch4');
    p.ellipse(x, y - 13, 3, 2, 'birch4');
    p.rect(x - 1, y - 14, 3, 2, 'ink');
    p.rect(x - 4, y - 18, 2, 2, 'ink').rect(x + 3, y - 18, 2, 2, 'ink').set(x - 4, y - 18, 'white').set(x + 3, y - 18, 'white');
    p.ellipse(x, y - 5, 4, 4, 'birch4');
    p.rect(x - 4, y - 10, 9, 3, 'pink2').rect(x - 1, y - 10, 3, 3, 'pink1');
  },
  ball(p, x, y) {
    p.circle(x, y - 9, 9, 'red2');
    p.shadeShape('red2', R.red, { depth: 1, highlight: 1 });
    p.rect(x - 9, y - 11, 19, 4, 'cream3');
    p.rect(x - 8, y - 8, 17, 1, 'cream2');
    p.circle(x + 1, y - 9, 3, 'blue2');
    p.set(x, y - 10, 'blue3');
    p.rect(x - 5, y - 15, 2, 2, 'white').set(x - 3, y - 16, 'white');
  },
  auto(p, x, y) {
    p.rrect(x - 13, y - 11, 26, 8, 'blue2', 2);
    p.rrect(x - 7, y - 18, 14, 8, 'blue2', 2);
    p.shadeShape('blue2', R.blue, { depth: 1, highlight: 1 });
    p.rect(x - 5, y - 16, 4, 4, 'glass2').rect(x + 1, y - 16, 4, 4, 'glass2').set(x - 5, y - 16, 'white');
    p.rect(x + 9, y - 9, 3, 2, 'yellow3');
    for (const wx of [x - 7, x + 7]) { p.circle(wx, y - 3, 3, 'charcoal2'); p.rect(wx - 1, y - 4, 2, 2, 'steel3'); }
  },
  vase(p, x, y) {
    p.ellipse(x, y - 7, 7, 7, 'teal2'); p.rect(x - 3, y - 18, 7, 6, 'teal2'); p.rect(x - 5, y - 20, 11, 3, 'teal2');
    p.shadeShape('teal2', R.teal, { depth: 1, highlight: 1 });
    p.rect(x - 6, y - 8, 13, 2, 'cream3');
    p.rect(x, y - 27, 1, 7, 'green1').rect(x - 3, y - 23, 3, 2, 'green2');
    p.rect(x - 2, y - 31, 5, 4, 'yellow2').set(x, y - 30, 'orange2').set(x - 2, y - 31, 'yellow4');
  },
  kreisel(p, x, y) {
    p.poly([[x - 11, y - 12], [x + 11, y - 12], [x + 1, y], [x - 1, y]], 'lilac2');
    p.shadeShape('lilac2', R.lilac, { depth: 1, highlight: 1 });
    p.rect(x - 11, y - 15, 22, 4, 'yellow2').rect(x - 11, y - 15, 22, 1, 'yellow3');
    p.rect(x - 6, y - 9, 3, 2, 'pink3').rect(x + 3, y - 9, 3, 2, 'pink3');
    p.rect(x - 1, y - 21, 3, 6, 'wood2').set(x - 1, y - 21, 'wood3');
  },
  tasse(p, x, y) {
    p.rect(x - 7, y - 13, 12, 11, 'pink3').rect(x + 5, y - 11, 5, 7, 'pink3');
    p.rect(x + 5, y - 9, 3, 3, null);
    p.shadeShape('pink3', R.pink, { depth: 1, highlight: 1 });
    p.rect(x - 5, y - 9, 3, 3, 'cream3').rect(x, y - 9, 3, 3, 'cream3');
    p.ellipse(x - 1, y - 1, 10, 1.5, 'porcelain2');
    p.rect(x - 4, y - 19, 1, 3, 'porcelain3').rect(x, y - 20, 1, 3, 'porcelain3');
  },
  buch(p, x, y) {                                                 // Bilderbuch zu, ohne Schrift: Herz vorn
    p.rect(x - 11, y - 16, 22, 16, 'orange2');
    p.shadeShape('orange2', R.orange, { depth: 1, highlight: 1 });
    p.rect(x - 11, y - 16, 3, 16, 'orange1');
    p.rect(x + 10, y - 15, 2, 14, 'cream3');
    p.ascii(['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], { '#': 'pink3' }, x - 3, y - 12);
    p.set(x - 2, y - 11, 'pink4');
  },
  schiff(p, x, y) {
    p.poly([[x - 13, y - 8], [x + 13, y - 8], [x + 9, y], [x - 9, y]], 'coral2');
    p.shadeShape('coral2', R.coral, { depth: 1, highlight: 1 });
    p.rect(x - 9, y - 5, 18, 1, 'cream3');
    p.rect(x, y - 28, 1, 20, 'wood1');
    p.poly([[x + 2, y - 27], [x + 12, y - 10], [x + 2, y - 10]], 'cream3');
    p.poly([[x - 1, y - 24], [x - 10, y - 10], [x - 1, y - 10]], 'cream2');
    p.poly([[x + 1, y - 31], [x + 7, y - 29], [x + 1, y - 27]], 'teal2');
  },
};
const SATZ = [['teddy', 'ball', 'tasse'], ['auto', 'vase', 'buch'], ['kreisel', 'schiff', 'teddy']];
function verkaufsstand(phase) {
  return stand(222, 96, R.teal, {
    tuch: (p, x, y, w, h) => {                                     // blaues Tuch mit weißen Pünktchen
      p.rect(x, y, w, h - 2, 'blue3');
      for (let j = 2; j < h - 3; j += 5) for (let i = (j / 5) % 2 ? 2 : 5; i < w - 1; i += 7) p.set(x + i, y + j, 'cream3');
      for (let i = 0; i + 10 <= w; i += 10) p.ellipse(x + i + 4.5, y + h - 2, 5, 2, 'blue3');
      p.rect(x, y, w, 1, 'blue2');
    },
    ware: (s, ty) => {
      const satz = SATZ[phase];
      for (let i = 0; i < 3; i++) teil(s, (p) => DINGE[satz[i]](p, 30 + i * 38, ty), 'auto', [1, 0]);
      // Kasse
      teil(s, (p) => {
        p.poly([[150, ty], [196, ty], [192, ty - 20], [154, ty - 20]], 'lilac3');
        p.rect(156, ty - 34, 34, 15, 'lilac3');
        p.shadeShape('lilac3', R.lilac, { depth: 2, highlight: 1 });
      }, R.lilac);
      s.rect(160, ty - 31, 26, 9, 'teal4').rect(160, ty - 31, 26, 1, 'teal3').set(162, ty - 29, 'white');   // Anzeige
      s.rect(163, ty - 27, 3, 2, 'teal2').rect(168, ty - 27, 3, 2, 'teal2').rect(173, ty - 27, 3, 2, 'teal2');
      const knopf = ['pink2', 'yellow2', 'teal2', 'coral3', 'blue3', 'lilac1'];
      for (let k = 0; k < 6; k++) s.rect(158 + (k % 3) * 9 + Math.floor(k / 3) * 3, ty - 16 + Math.floor(k / 3) * 6, 5, 3, knopf[k]);
      s.rect(186, ty - 16, 6, 10, 'cream2').rect(186, ty - 16, 6, 1, 'cream3');   // Bon-Rolle
      s.rect(152, ty - 4, 42, 3, 'lilac2').rect(170, ty - 3, 6, 1, 'gold2');        // Schublade
      // Glöckchen
      teil(s, (p) => { p.rrect(200, ty - 9, 8, 7, 'gold2', 2); p.rect(199, ty - 3, 10, 2, 'gold1'); p.set(202, ty - 8, 'gold4'); }, R.gold);
    },
    schild: (s) => {                                               // rundes Holzschild mit Münze
      s.rect(132, 26, 1, 5, 'walnut1').rect(147, 26, 1, 5, 'walnut1');
      teil(s, (p) => { p.circle(139.5, 40, 10, 'wood3'); p.shadeShape('wood3', R.wood, { depth: 1, highlight: 1 }); }, R.wood);
      teil(s, (p) => {
        p.circle(139.5, 40, 6, 'gold2');
        p.shadeShape('gold2', R.gold, { depth: 1, highlight: 1 });
        p.rect(139, 37, 2, 6, 'gold1');
        p.set(137, 36, 'gold4');
      }, R.gold);
    },
  });
}

// --------------------------------------------------------------------------- Kartenbild 14×14
function kartenbild() {
  const s = new Sprite(14, 14);
  // Ein Teil, ein Umriss: Markise, darunter direkt das Obst (ohne Lücke), Tisch mit Karo-Tuch, Beine
  s.part((p) => {
    p.ascii([
      '..............',
      '.RRWWRRWWRRWW.',
      '.rrwwrrwwrrww.',
      '.rrwwrrwwrrww.',
      '.dddddddddddd.',
      '.aAa.yYy.gGg..',
      '.aaafyyyfgggf.',
      '.TTTTTTTTTTTT.',
      '.ckckckckckck.',
      '.kckckckckckc.',
      '.ckckckckckck.',
      '..b.......b...',
      '..............',
      '..............',
    ].map((r) => r.slice(0, 14)), {
      R: 'red3', r: 'red2', W: 'cream3', w: 'cream2', d: 'red1', a: 'red2', A: 'red4', y: 'yellow2', Y: 'yellow4',
      g: 'green3', G: 'green4', f: 'walnut1', T: 'wood3', c: 'red2', k: 'cream3', b: 'wood1',
    }, 0, 1);
  }, 'ink');
  return s;
}

// ======================================================================================== Blatt
const bild = ortsbild();
const sheet = new SheetBuilder('ort-markt');
sheet.add(ORT, bild, { logical: [BREITE, MAX_H] });
sheet.add(ORT + '.eingang', eingang(), { logical: [20, 32] });
for (let p = 0; p < 3; p++) sheet.add(ORT + '.obst.p' + p, obststand(p), { logical: [67, 46] });
for (let p = 0; p < 3; p++) sheet.add(ORT + '.blumen.p' + p, blumenstand(p), { logical: [65, 46] });
for (let p = 0; p < 3; p++) sheet.add(ORT + '.verkaufsstand.p' + p, verkaufsstand(p), { logical: [111, 48] });
sheet.add('ui.ort.' + LOC, kartenbild(), { logical: [7, 7] });
sheet.write(artDir(import.meta.url));

const vi = process.argv.indexOf('--vorschau');
if (vi >= 0) vorschau(process.argv[vi + 1] || '.');

/** Prüfbilder: Ort mit Taghimmel und den Dingen an ihren Plätzen, dazu Nacht und Ausschnitte (nicht nach art/). */
function vorschau(dir) {
  const szene = (phase) => {
    const z = new Sprite(SW, SH);
    for (let y = 0; y < SH; y++) z.rect(0, y, SW, 1, y < SH * 0.4 ? 'sky2' : 'sky3');
    z.blit(bild);
    const at = (spr, lx, lw, lh) => z.blit(spr, X(lx), Y(BODEN - lh));
    at(eingang(), 3, 20, 32);
    at(obststand(phase), 35, 67, 46);
    at(blumenstand(phase), 119, 65, 46);
    at(verkaufsstand(phase), 203, 111, 48);
    return z;
  };
  const a = szene(0);
  a.toPNG(join(dir, 'markt-szene.png'), 2);
  a.night().toPNG(join(dir, 'markt-nacht.png'), 1);
  a.crop(0, Y(90), 360, Y(216) - Y(90)).toPNG(join(dir, 'markt-links.png'), 3);
  a.crop(340, Y(90), 360, Y(216) - Y(90)).toPNG(join(dir, 'markt-rechts.png'), 3);
  const dinge = new Sprite(700, 320);
  dinge.rect(0, 0, 700, 320, '#c4e8cd');
  for (let p = 0; p < 3; p++) { dinge.blit(obststand(p), 4 + p * 140, 4); dinge.blit(blumenstand(p), 4 + p * 140, 104); }
  for (let p = 0; p < 2; p++) dinge.blit(verkaufsstand(p), 430, 4 + p * 100);
  dinge.blit(verkaufsstand(2), 430, 204);
  dinge.blit(eingang(), 4, 210);
  dinge.blit(kartenbild().scaled(4), 60, 220);
  dinge.toPNG(join(dir, 'markt-dinge.png'), 2);
}
