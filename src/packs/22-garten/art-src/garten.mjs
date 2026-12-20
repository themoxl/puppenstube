// HD-Sprites für das Pack „Gemüsebeet“ (src/packs/22-garten.js), Blatt garten.png + garten.json.
// Start: node src/packs/22-garten/art-src/garten.mjs [--vorschau]
// Erste Fassung = HD-Nachbau der heutigen draw-Funktionen (gleiche Umrisse, Farben in Rampenmitte),
// mit Material-Rampen, farbigen Umrissen, Licht von oben links. Nur Grafik, kein Einbau (plan/04 H2 Teil 1).
//
// Frame-Name → Herkunft im Code (logische Maße; Sprite = 2×). „Pivot“ = Sprite-Pixel, das auf den genannten
// logischen Punkt fällt. Ohne Pivot gilt unten links = (x, y+h).
//
// Typen
//   garten:beet                    drawBeet, trocken (30×10)
//   garten:beet.nass               drawBeet mit nass (S.time − s.nass < 6): dunkle, feuchte Erde
//   garten:hochbeet                drawHochbeet, trocken (30×14)
//   garten:hochbeet.nass           drawHochbeet mit nass
//   garten:beet.vorschau           thumb (vorschau(drawBeet)): Beet mit Möhre reif, Sonnenblume groß, Tomate reif;
//                                  60×48, Pivot (0,48) = (x, y+h) des Beets, ragt 14 log. px nach oben
//   garten:hochbeet.vorschau       dasselbe für das Hochbeet, 60×56, Pivot (0,56)
//   garten:mulde                   leere Mulde (R(x+MX[i]−2, …, 5, 1, ERDE_D)); Teil für overlay.
//                                  Pivot (4,0) = logischer Punkt (x+MX[i], Muldenzeile):
//                                  Beet: Zeile gy+1 = y+6, Hochbeet: Zeile gy = y+5
//   garten:pflanze.saat            pflanze() Stufe 0 (g < 0.05), alle Sorten gleich
//   garten:pflanze.keim            Stufe 1 (g < 0.35), alle Sorten gleich
//   garten:pflanze.<sorte>.jung    Stufe 2 (g < 0.7)   sorte ∈ moehre, tomate, erdbeere, salat, kuerbis, sonnenblume
//   garten:pflanze.<sorte>.gross   Stufe 3 (g < 1)
//   garten:pflanze.<sorte>.reif    Stufe 4 (g ≥ 1)
//   garten:pflanze.<sorte>.riesig  Stufe 4 mit r<i> (Riesengemüse; nur Stufe 4 unterscheidet riesig)
//                                  Alle Pflanzen: Pivot = logischer Punkt (px, gy) = (x+MX[i], Erdoberkante),
//                                  die Pflanze wächst darüber. Wackeln (sw), Ruck beim Gießen (up), Sonnenblumen-
//                                  Nicken und das Reif-Funkeln (P(px+3, top)) bleiben Code (Versatz bzw. P2).
//   garten:samenkiste.<sorte>      drawKiste je s.sorte (0–5 = moehre … sonnenblume): vorn die Tüte der Sorte,
//                                  hinten vorige und nächste Sorte (10×10)
//   garten:samenkiste.<sorte>.offen  s.open > 0: Tüte 2 log. px angehoben; 20×24, Pivot (0,24)
//   garten:vogelscheuche           drawScheuche, Vogel sitzt auf dem linken Arm (Standbild, Katalog);
//                                  36×64, Pivot (2,64) (Ärmel-Stroh ragt 1 log. px links und rechts über)
//   garten:vogelscheuche.leer      Vogel ist weg (12 s nach dem Auffliegen), Arm unten
//   garten:vogelscheuche.winkt.0/.1  s.open > 0, rechter Arm winkt (f = floor(t·4) % 2), Tag garten:vogelscheuche.winkt
//   garten:vogel                   der Vogel allein (sitzend) für overlay; Pivot = logischer Punkt (x+1, y+12)
//   garten:vogel.flug.0/.1         auffliegender Vogel (fl = floor(t·6) % 2), Tag garten:vogel.flug, gleicher Pivot,
//                                  Code versetzt um (−k, −2k) mit k = floor(seit·8)
//   garten:giesskanne              drawKanne (14×10)
//   garten:giesskanne.giesst.0–2   s.open > 0 oder gerade gegossen: Tülle geneigt, Wasser fällt;
//                                  Tag garten:giesskanne.giesst; 30×24, Pivot (0,20)
//   garten:moehre, garten:riesenmoehre, garten:tomate, garten:erdbeere, garten:salat, garten:kuerbis,
//   garten:riesenkuerbis, garten:sonnenblume
//                                  DRAW_ERNTE (Ernte-Dinge am Boden, ERNTE_MASS); s.gegessen → Objekt verschwindet
// Hand-Dinge (items, Pivot = Griff = F.handR; nach rechts gezeichnet, Spiegeln macht der Kern)
//   item.garten:giesskanne         drawKanneHand
//   item.garten:<ernte>            DRAW_HAND je Ernte-Name (8 Stück)
// Pose garten:gaertnern (overlay, Pivot = Handpunkt)
//   pose.garten:gaertnern.over.kanne      tut = giessen und keine Kanne in der Hand: Kanne an F.handR
//   pose.garten:gaertnern.over.wasser.0–2 tut = giessen: Wasserstrahl rechts der Hand (Tag …over.wasser)
//   pose.garten:gaertnern.over.tuete      tut = saeen: Samentüte an F.handL
//   (Pose garten:schnuppern hat kein draw/overlay → keine Frames)
// Partikel (particles)
//   p.garten:tropfen, p.garten:samen, p.garten:erde   Pivot = Partikelpunkt (x, y)
//   p.garten:knolle.moehre / .kuerbis / .tomate       KNOLLE mit p.color (OR / KUERBIS / ROT), Pivot (x, y)
// Symbole (icons, 14×14)
//   icon.garten:moehre, icon.garten:giesskanne
// Render-Hook garten:falter (Schmetterlinge, Marienkäfer)
//   garten:falter.<farbe>.0/.1     FALTER = gelb, rosa, weiss, lila; .0 Flügel offen, .1 zu (floor(t·5+hs) % 2),
//                                  Tag garten:falter.<farbe>; Pivot = Körperpunkt (bx, by)
//   garten:marienkaefer            nach rechts krabbelnd (links = gespiegelt), Pivot = (lx, ly+2)
// Nicht als Bild: Sorten-Wackeln, Gieß-Ruck, Reif-Funkeln, Sonnenblumen-Nicken (Code-Versätze), Sounds.
import { Sprite, RAMPS, hd } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const G = RAMPS.green, GR = RAMPS.grass, SO = RAMPS.soil, ST = RAMPS.stone, WD = RAMPS.wood, WN = RAMPS.walnut;
const BI = RAMPS.birch, OR = RAMPS.orange, RD = RAMPS.red, YE = RAMPS.yellow, TE = RAMPS.teal, BL = RAMPS.blue;
const CR = RAMPS.cream, PK = RAMPS.pink, WA = RAMPS.water, GO = RAMPS.gold, HB = RAMPS.hairBlond, LI = RAMPS.lilac;
const KU = RAMPS.orange;                       // Kürbis (KUERBIS ≈ C.orange)
const SORTEN = ['moehre', 'tomate', 'erdbeere', 'salat', 'kuerbis', 'sonnenblume'];
const TUETE = [OR, RD, PK, G, GO, YE];         // Tütenfarbe je Sorte
const MX = [5, 15, 25];

const sheet = new SheetBuilder('garten');
const frames = [];                             // für die Vorschau: [name, sprite]
// plan/04 §2.3: Frame-Namen tragen die Typ-Id samt Präfix ('garten:beet'), Doppelpunkte sind erlaubt.
// sheet.mjs (hd/basis) lässt ':' in NAME_RE noch nicht zu; deshalb hier dieselben Prüfungen mit ':' und
// die Frames direkt in die Liste des SheetBuilders (gleiches Format wie add()). Kern-Wunsch: NAME_RE um ':' erweitern.
const NAME_OK = /^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/;
function add(name, sprite, { tag = null, pivot = null, duration = 100, logical = null } = {}) {
  if (!NAME_OK.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
  if (sheet.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
  if (logical && (sprite.w !== 2 * logical[0] || sprite.h !== 2 * logical[1])) throw new Error(`Frame "${name}": falsche Größe`);
  if (tag && sheet.items.some((i) => i.tag === tag) && sheet.items[sheet.items.length - 1].tag !== tag) throw new Error(`Tag "${tag}" nicht am Stück`);
  if (sprite.w > 4096 || sprite.h > 4096 || !(sprite instanceof Sprite)) throw new Error(`Frame "${name}": kein Sprite`);
  sheet.items.push({ name, sprite, tag, pivot, duration });
  frames.push([name, sprite]);
}

// ------------------------------------------------------------------ Bausteine (HD-px)

/** Blattmasse: Ellipse in green2, schattiert. */
function blob(p, cx, cy, rx, ry, ramp = G) { p.ellipse(cx, cy, rx, ry, ramp[2]); }
function shadeLeaves(p, ramp = G) { p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 }); }

/** Stängel 2 px breit (links Licht, rechts Schatten) von y0 (oben) bis y1 (unten, exklusiv). */
function stem(p, x, y0, y1, ramp = G) {
  p.rect(x, y0, 1, y1 - y0, ramp[2]).rect(x + 1, y0, 1, y1 - y0, ramp[1]);
}

/** Kleines Blatt am Stängel: dir −1 links, +1 rechts; (x, y) = Ansatz. */
function leaf(p, x, y, dir, len = 4, ramp = G) {
  // Mandelblatt, zur Spitze hin leicht ansteigend: oben Licht, Mitte Grund, unten Schatten
  for (let i = 0; i < len; i++) {
    const xx = x + dir * i, lift = i >= len - 2 ? 1 : 0, end = i === 0 || i === len - 1;
    p.set(xx, y - lift, ramp[2]);
    if (!end) p.set(xx, y - lift - 1, ramp[3]).set(xx, y - lift + 1, ramp[1]);
  }
  p.set(x + dir * (len - 1), y - 1, ramp[3]);
}

/** Schräges, volleres Blatt (Tomate, Sonnenblume): Ansatz (x,y), Länge len, steigt um rise; weicher Rand green1. */
function bigLeaf(s, x, y, dir, len = 7, rise = 3) {
  s.part((p) => {
    p.poly([[x, y + 0.5], [x + dir * len * 0.35, y - rise * 0.35 - 1.8], [x + dir * len, y - rise], [x + dir * len * 0.6, y - rise * 0.6 + 1.8]], G[2]);
    p.shadeShape(G[2], G, { depth: 1, highlight: 1 });
    p.line(x + dir, y, x + dir * (len - 2), y - rise + 1, G[1]);
  }, G[1]);
}

/** Gefiedertes Möhrenkraut von (x0,y0) (Ansatz) nach (x1,y1) (Spitze). */
function frond(p, x0, y0, x1, y1) {
  p.line(x0, y0, x1, y1, G[1]);
  const n = Math.max(Math.abs(y1 - y0), Math.abs(x1 - x0));
  for (let i = 2; i <= n; i += 2) {
    const t = i / n, x = Math.round(x0 + (x1 - x0) * t), y = Math.round(y0 + (y1 - y0) * t);
    p.set(x - 1, y, G[2]).set(x + 1, y - 1, G[2]);
    if (i > n / 2) p.set(x - 1, y - 1, G[3]);
  }
  p.set(x1, y1, G[3]).set(x1, y1 - 1, G[4]);
}

/** Runde Frucht (Tomate) mit Kelch; Umriss in ramp[0]. */
function tomato(s, cx, cy, rx, ry, ramp = RD, calyx = true) {
  s.part((p) => {
    p.shadeEllipse(cx, cy, rx, ry, ramp);
    if (rx >= 2) p.set(Math.round(cx - rx * 0.45), Math.round(cy - ry * 0.45), ramp[4]);
  }, ramp);
  if (calyx) {
    const tx = Math.round(cx), ty = Math.round(cy - ry);
    s.set(tx, ty, G[1]).set(tx - 1, ty, G[2]).set(tx + 1, ty, G[2]).set(tx, ty - 1, G[1]);
    if (rx >= 3) s.set(tx - 2, ty + 1, G[2]).set(tx + 2, ty + 1, G[1]);
  }
}

/** Kürbis: breite Kugel mit Rippen, Stiel oben. (x, y, w, h) = Körper. */
function pumpkin(s, x, y, w, h, ribs) {
  const n = ribs.length + 1, cx = x + w / 2 - 0.5, cy = y + h / 2 - 0.5;
  s.part((p) => {
    p.ellipse(cx, cy, w / 2 - 0.3, h / 2 - 0.3, KU[2]);
    p.rect(Math.round(cx) - 1, y, 2, 1, null);                                  // Delle am Stiel
    p.shadeShape(KU[2], KU, { depth: 2, highlight: 1 });
    for (let k = 1; k < n; k++) {                                                // Rippen als Längengrade
      const xr = x + (w * k) / n - 0.5;
      for (let j = y + 1; j < y + h - 1; j++) {
        const dy = (j + 0.5 - (y + h / 2)) / (h / 2), xx = Math.round(cx + (xr - cx) * Math.sqrt(Math.max(0, 1 - dy * dy)));
        if (p.get(xx, j) !== null && Math.abs(dy) < 0.9) p.set(xx, j, KU[1]);
        if (xr < cx && p.get(xx + 1, j) !== null && Math.abs(dy) < 0.7 && p.get(xx + 1, j) === KU[2]) p.set(xx + 1, j, KU[3]);
      }
    }
    const hx = Math.round(x + w * 0.22), hy = Math.round(y + h * 0.25);
    p.rect(hx, hy, 1, Math.max(1, Math.round(h / 5)), KU[4]).set(hx + 1, hy - 1, KU[4]);
  }, KU);
}

/** Erdbeere: abgerundetes Dreieck, gelbe Samen, grüner Kelch. (x, y) = linke obere Ecke. */
function berry(s, x, y, w, h) {
  s.part((p) => {
    for (let j = 0; j < h; j++) {
      const t = j / Math.max(1, h - 1), inset = Math.round(t * t * (w / 2 - 1));
      p.rect(x + inset, y + j, w - 2 * inset, 1, RD[2]);
    }
    p.shadeShape(RD[2], RD, { depth: 1, highlight: 1 });
    for (let j = 1; j < h - 1; j += 2) for (let i = 1 + (j % 4 === 1 ? 0 : 1); i < w - 1; i += 2) {
      if (p.get(x + i, y + j) !== null) p.set(x + i, y + j, YE[3]);
    }
  }, RD);
  const cx = x + Math.floor(w / 2);
  s.rect(cx - 2, y - 1, 4, 1, G[2]).set(cx - 1, y - 2, G[1]).set(cx, y - 2, G[3]);
}

/** Sonnenblumenkopf: Blütenblätter (gelb) um braune Mitte. */
function sunHead(s, cx, cy, r) {
  s.part((p) => {
    const n = r >= 7 ? 12 : r >= 5 ? 10 : 8;          // Blütenblätter rundum, mit Lücken
    for (let k = 0; k < n; k++) {
      const a = k * 2 * Math.PI / n, pr = Math.max(1, r * 0.27);
      p.ellipse(cx + Math.cos(a) * (r - pr), cy + Math.sin(a) * (r - pr), pr, pr, YE[2]);
    }
    p.ellipse(cx, cy, r * 0.62, r * 0.62, YE[2]);
    p.shadeShape(YE[2], YE, { depth: 1, highlight: 1 });
  }, YE);
  const cr = Math.max(1.5, r * 0.55);
  s.part((p) => {
    p.shadeEllipse(cx, cy, cr, cr, WN, { bands: 0.8 });
    p.pattern(Math.floor(cx - cr), Math.floor(cy - cr), Math.ceil(cr * 2) + 1, Math.ceil(cr * 2) + 1, WN[1], { kind: 'dots', step: 2, only: WN[2] });
  }, null);
}

/** Salatkopf: äußere Blätter dunkler, innen hell. (cx, by) = Mitte unten. */
function lettuce(s, cx, by, rx, ry) {
  s.part((p) => {
    p.ellipse(cx, by - ry, rx, ry, G[2]);
    p.rect(Math.round(cx - rx), by - 1, Math.round(rx * 2) + 1, 1, G[2]);
    shadeLeaves(p);
    p.ellipse(cx - 0.5, by - ry - 1, rx * 0.6, ry * 0.65, GR[3]);
    p.set(Math.round(cx - rx * 0.4), Math.round(by - ry * 1.5), G[4]);
    // Blattadern (Kerben) nach außen
    p.set(Math.round(cx - rx * 0.7), Math.round(by - ry * 0.6), G[1]).set(Math.round(cx + rx * 0.6), Math.round(by - ry * 0.7), G[1]);
    p.set(Math.round(cx + rx * 0.2), Math.round(by - ry * 0.3), G[1]);
  }, G);
}

/** Möhre liegend/stehend als Rübe: poly von breit (oben/links) nach spitz. */
function carrotBody(p, pts, ridges = []) {
  p.poly(pts, OR[2]);
  p.shadeShape(OR[2], OR, { depth: 1, highlight: 1 });
  for (const [x, y, w] of ridges) p.rect(x, y, w, 1, OR[1]);
}

// ------------------------------------------------------------------ Beete

const BEET_W = 30, BEET_H = 10, HOCH_H = 14;

function beet(nass) {
  const s = hd(BEET_W, BEET_H);            // 60×20; Erdoberkante gy = y+5 → Zeile 10
  const E = nass ? [SO[0], SO[0], SO[1], SO[2], SO[3]] : SO;
  // Erdhügel: Zeilen 10–15, oben leicht gewölbt
  s.rect(2, 10, 56, 1, E[3]).rect(0, 11, 60, 5, E[2]);
  s.rect(1, 11, 58, 1, E[3]);
  s.rect(0, 14, 60, 2, E[1]);
  // Krümel (sparsam, fest verteilt)
  for (let i = 0; i < 9; i++) {
    const x = 3 + i * 6 + (i % 2) * 2, y = 12 + (i % 2);
    s.set(x, y, E[1]).set(x + 1, y, E[1]).set(x + 1, y - 1, E[3]);
  }
  if (nass) for (const [x, y] of [[9, 12], [27, 13], [46, 12]]) s.rect(x, y, 2, 1, WA[1]).set(x, y, WA[3]);
  // Steinkante vorn: Zeilen 16–19, Steine je 10 px (alte dunkle Tupfen alle 5 log. px)
  s.part((p) => {
    for (let k = 0; k < 6; k++) {
      const x = k * 10 + (k ? 0 : 0), w = k === 5 ? 10 : 10;
      p.rrect(x, 16, w, 4, ST[2], 1);
    }
  }, null);
  for (let k = 0; k < 6; k++) {
    const x = k * 10;
    s.rect(x + 1, 16, 7, 1, ST[3]).set(x + 2, 16, ST[4]);
    s.rect(x + 1, 19, 8, 1, ST[1]).rect(x + 9, 17, 1, 2, ST[1]);
    if (k) s.rect(x, 16, 1, 4, ST[0]);         // Fuge
    s.set(x + 1 + (k % 3) * 2, 18, ST[1]);
  }
  s.rect(0, 19, 60, 1, ST[0]).rect(0, 16, 1, 4, ST[0]).rect(59, 16, 1, 4, ST[0]);
  return s;
}

function hochbeet(nass) {
  const s = hd(BEET_W, HOCH_H);            // 60×28; Erdoberkante gy = y+5 → Zeile 10
  const E = nass ? [SO[0], SO[0], SO[1], SO[2], SO[3]] : SO;
  // Füße (log. x+2 und x+w−4, 2×2)
  s.part((p) => p.rect(4, 24, 4, 3, WD[1]).rect(52, 24, 4, 3, WD[1]).rect(4, 24, 1, 3, WD[2]).rect(52, 24, 1, 3, WD[2]), WD);
  // Kasten
  s.part((p) => {
    p.rect(0, 8, 60, 16, WD[2]);
  }, null);
  // Erde oben im Kasten (Zeilen 9–13)
  s.rect(2, 9, 56, 1, E[3]).rect(2, 10, 56, 4, E[2]).rect(2, 13, 56, 1, E[1]);
  for (let i = 0; i < 7; i++) { const x = 6 + i * 8, y = 11 + (i % 2); s.set(x, y, E[1]).set(x + 1, y, E[1]).set(x, y - 1, E[3]); }
  if (nass) for (const [x, y] of [[12, 11], [33, 12], [48, 11]]) s.rect(x, y, 2, 1, WA[1]).set(x, y, WA[3]);
  // Seitenpfosten (Rahmen)
  for (const x of [0, 58]) s.rect(x, 7, 2, 17, WD[2]).set(x, 7, WD[3]);
  s.rect(0, 7, 1, 17, WD[3]).rect(59, 7, 1, 17, WD[1]);
  // Bretter vorn: Lichtkante (log. y+7), Fuge (log. y+9)
  s.rect(2, 14, 56, 1, WD[0]);
  s.rect(2, 15, 56, 1, WD[3]).rect(2, 16, 56, 2, WD[2]).rect(2, 18, 56, 1, WD[1]);
  s.rect(2, 19, 56, 1, WD[0]);
  s.rect(2, 20, 56, 1, WD[3]).rect(2, 21, 56, 1, WD[2]).rect(2, 22, 56, 1, WD[1]);
  // Maserung
  for (const [x, y, w] of [[8, 16, 6], [30, 17, 8], [44, 21, 7], [16, 21, 5]]) s.rect(x, y, w, 1, WD[1]);
  // Nägel (log. (x+2, y+8) und (x+27, y+10))
  s.set(4, 16, ST[1]).set(5, 16, ST[3]).set(54, 20, ST[1]).set(55, 20, ST[3]);
  s.set(54, 16, ST[1]).set(55, 16, ST[3]).set(4, 20, ST[1]).set(5, 20, ST[3]);
  // Umriss
  s.rect(0, 23, 60, 1, WD[0]).rect(0, 7, 1, 17, WD[0]).rect(59, 7, 1, 17, WD[0]);
  s.rect(0, 6, 2, 1, WD[0]).rect(58, 6, 2, 1, WD[0]).set(1, 7, WD[3]).set(58, 7, WD[2]);
  return s;
}

function mulde() {
  const s = new Sprite(10, 2);
  s.rect(1, 0, 8, 1, SO[1]).rect(2, 1, 6, 1, SO[0]).set(0, 0, SO[2]).set(9, 0, SO[2]).set(1, 1, SO[1]).set(8, 1, SO[1]);
  return s;
}

// ------------------------------------------------------------------ Pflanzen (Pivot = (px, gy))

/**
 * Pflanzen-Sprite: hw = halbe Breite, hl = Höhe über gy (logisch). X(dx) = Sprite-x der log. Spalte px+dx,
 * Y(dy) = Sprite-y der log. Zeile gy+dy (dy < 0 = oben). Pivot (2hw, 2hl).
 */
function plant(hw, hl, fn) {
  const s = new Sprite(2 * (2 * hw + 1), 2 * hl);
  const X = (dx) => 2 * (dx + hw), Y = (dy) => 2 * hl + 2 * dy;
  fn(s, X, Y);
  return { s, pivot: { x: 2 * hw, y: 2 * hl } };
}

const PL = {};
PL.saat = plant(3, 2, (s, X, Y) => {
  s.rect(X(-2), Y(-1) + 1, 10, 1, SO[3]).rect(X(-2) + 1, Y(-1), 8, 1, SO[3]).set(X(-2) + 2, Y(-1), SO[4]);
  for (const dx of [-1, 1]) s.rect(X(dx), Y(-2) + 1, 2, 1, BI[3]).set(X(dx), Y(-2) + 1, BI[4]).set(X(dx) + 1, Y(-2) + 2, BI[1]);
});
PL.keim = plant(2, 4, (s, X, Y) => {
  stem(s, X(0), Y(-2), Y(0));
  s.part((p) => {
    p.rect(X(-1) - 1, Y(-3), 3, 2, G[2]).rect(X(1), Y(-3), 3, 2, G[2]);
    p.set(X(-1) - 1, Y(-3), G[3]).set(X(1) + 2, Y(-3), G[3]).set(X(1), Y(-3) + 1, G[1]).set(X(0) - 1, Y(-3) + 1, G[1]);
  }, null);
  s.set(X(0), Y(-3) + 1, G[2]);
});

// Möhre
PL['moehre.jung'] = plant(2, 6, (s, X, Y) => {
  frond(s, X(0), Y(0) - 1, X(-1) + 1, Y(-4));
  frond(s, X(0) + 1, Y(0) - 1, X(1), Y(-3));
  frond(s, X(0), Y(0) - 1, X(0) + 1, Y(-5) + 1);
});
function moehreKraut(s, X, Y, top = 7) {
  frond(s, X(0), Y(0) - 2, X(-2), Y(-5));
  frond(s, X(0) + 1, Y(0) - 2, X(2) + 1, Y(-5));
  frond(s, X(0), Y(0) - 2, X(0), Y(-top));
  frond(s, X(0) + 1, Y(0) - 2, X(1), Y(-top + 1));
}
PL['moehre.gross'] = plant(3, 8, (s, X, Y) => {
  moehreKraut(s, X, Y);
  s.part((p) => p.rect(X(-1), Y(-1), 6, 2, OR[2]).set(X(-1), Y(-1), OR[3]).rect(X(-1) + 1, Y(-1) + 1, 5, 1, OR[1]), OR);
});
PL['moehre.reif'] = plant(3, 8, (s, X, Y) => {
  moehreKraut(s, X, Y);
  s.part((p) => {
    p.rrect(X(-2), Y(-2), 10, 4, OR[2], 1);
    p.shadeShape(OR[2], OR, { depth: 1, highlight: 1 });
    p.rect(X(-2) + 2, Y(-2) + 2, 2, 1, OR[1]).rect(X(1), Y(-2) + 1, 2, 1, OR[1]);
    p.set(X(-2) + 1, Y(-2), OR[4]);
  }, OR);
});
PL['moehre.riesig'] = plant(5, 13, (s, X, Y) => {
  frond(s, X(0), Y(-4), X(-3), Y(-10));
  frond(s, X(0), Y(-4), X(-1), Y(-12));
  frond(s, X(0) + 1, Y(-4), X(1) + 1, Y(-11));
  frond(s, X(0) + 1, Y(-4), X(3) + 1, Y(-9));
  s.part((p) => {
    p.rrect(X(-4), Y(-4), 18, 8, OR[2], 2);
    p.shadeShape(OR[2], OR, { depth: 2, highlight: 1 });
    p.rect(X(-3), Y(-4) + 1, 7, 1, OR[3]).set(X(-3), Y(-4) + 1, OR[4]);
    p.rect(X(-2), Y(-2), 4, 1, OR[1]).rect(X(2), Y(-3), 3, 1, OR[1]).rect(X(0), Y(-1), 3, 1, OR[1]);
  }, OR);
});

// Tomate
function tomStab(s, X, Y, top) {
  s.part((p) => p.rect(X(2), Y(-top), 2, 2 * top, WD[2]).rect(X(2) + 1, Y(-top), 1, 2 * top, WD[1]), null);
}
PL['tomate.jung'] = plant(3, 7, (s, X, Y) => {
  stem(s, X(0), Y(-5), Y(0));
  leaf(s, X(0) - 1, Y(-4), -1, 4); leaf(s, X(0) + 2, Y(-3), 1, 4);
  s.set(X(0), Y(-6) + 1, G[3]).set(X(0) + 1, Y(-6) + 1, G[2]);
});
function tomBusch(s, X, Y, hell) {
  stem(s, X(0), Y(-9), Y(0));
  bigLeaf(s, X(0) - 1, Y(-6), -1, 6, 3);
  bigLeaf(s, X(0) + 2, Y(-4), 1, 6, 3);
  bigLeaf(s, X(0) - 1, Y(-2), -1, 5, 2);
  bigLeaf(s, X(0) + 2, Y(-8), 1, 4, 2);
  s.set(X(0), Y(-9) - 1, G[3]).set(X(0) + 1, Y(-9) - 1, G[2]).set(X(0), Y(-9) - 2, G[3]);
  if (hell) {                                          // kleine gelbe Blüten
    for (const [x, y] of [[X(-2), Y(-5)], [X(1) + 1, Y(-3)]]) s.rect(x, y, 2, 2, YE[2]).set(x, y, YE[3]).set(x + 1, y + 1, YE[1]);
  }
}
PL['tomate.gross'] = plant(3, 12, (s, X, Y) => { tomStab(s, X, Y, 11); tomBusch(s, X, Y, true); });
PL['tomate.reif'] = plant(4, 12, (s, X, Y) => {
  tomStab(s, X, Y, 11); tomBusch(s, X, Y, false);
  tomato(s, X(-3) + 1.5, Y(-6) + 1.5, 1.8, 1.7);
  tomato(s, X(1) + 1.5, Y(-9) + 1.5, 1.8, 1.7);
  tomato(s, X(-1) + 1.5, Y(-4) + 1.5, 1.8, 1.7);
});
PL['tomate.riesig'] = plant(4, 12, (s, X, Y) => {
  tomStab(s, X, Y, 11); tomBusch(s, X, Y, false);
  tomato(s, X(-3) + 4.5, Y(-8) + 4.5, 4.6, 4.3);
});

// Erdbeere
function erdBlaetter(s, X, Y, k) {
  s.part((p) => {
    if (k === 0) { p.ellipse(X(0) + 0.5, Y(-1), 4.5, 1.6, G[1]); p.ellipse(X(0) + 0.5, Y(-2) + 1, 2, 1.2, G[2]); }
    else {
      p.ellipse(X(0) + 0.5, Y(-2), 6.5, 2.2, G[1]);
      p.ellipse(X(-1), Y(-3), 3, 1.6, G[2]); p.ellipse(X(1) + 2, Y(-3), 3, 1.6, G[2]);
      p.set(X(-2), Y(-3), G[3]).set(X(1) + 1, Y(-4) + 1, G[3]);
      p.rect(X(-3), Y(0) - 1, 14, 1, G[1]);
    }
    p.shadeShape(G[1], [G[0], G[0], G[1], G[2], G[3]], { depth: 1, highlight: 0 });
  }, G);
}
PL['erdbeere.jung'] = plant(3, 3, (s, X, Y) => erdBlaetter(s, X, Y, 0));
PL['erdbeere.gross'] = plant(4, 6, (s, X, Y) => {
  erdBlaetter(s, X, Y, 1);
  s.part((p) => {                                    // weiße Blüte mit gelber Mitte
    const cx = X(1), cy = Y(-5) + 1;
    p.rect(cx - 1, cy, 4, 2, CR[3]).rect(cx, cy - 1, 2, 4, CR[3]).rect(cx, cy, 2, 2, YE[2]).set(cx, cy, YE[3]);
  }, CR[0]);
});
PL['erdbeere.reif'] = plant(4, 6, (s, X, Y) => {
  erdBlaetter(s, X, Y, 1);
  berry(s, X(-3), Y(-2) + 1, 5, 4);
  berry(s, X(2) - 1, Y(-2) + 1, 5, 4);
});
PL['erdbeere.riesig'] = plant(4, 7, (s, X, Y) => {
  erdBlaetter(s, X, Y, 1);
  berry(s, X(-2) - 1, Y(-5) + 1, 10, 9);
});

// Salat
PL['salat.jung'] = plant(2, 3, (s, X, Y) => lettuce(s, X(0) + 0.5, Y(0), 2.6, 1.6));
PL['salat.gross'] = plant(3, 5, (s, X, Y) => lettuce(s, X(0) + 0.5, Y(0), 4.4, 3));
PL['salat.reif'] = plant(4, 6, (s, X, Y) => lettuce(s, X(0) + 0.5, Y(0), 6.4, 4.2));
PL['salat.riesig'] = plant(5, 8, (s, X, Y) => lettuce(s, X(0) + 0.5, Y(0), 8.4, 6));

// Kürbis
function ranke(s, X, Y, hw) {
  s.part((p) => p.rect(X(-hw), Y(-1) + 1, 4 * hw + 2, 1, G[1]).rect(X(-hw) + 1, Y(-1), 4 * hw, 1, G[2]), null);
}
function kLeaf(s, cx, cy, r, ramp = G) {
  s.part((p) => { p.ellipse(cx, cy, r, r * 0.8, ramp[2]); shadeLeaves(p, ramp); p.set(Math.round(cx), Math.round(cy), ramp[1]); }, ramp);
}
PL['kuerbis.jung'] = plant(4, 4, (s, X, Y) => {
  ranke(s, X, Y, 2);
  kLeaf(s, X(-3) + 2, Y(-3) + 2, 2); kLeaf(s, X(2) + 2, Y(-3) + 2, 2);
});
PL['kuerbis.gross'] = plant(5, 5, (s, X, Y) => {
  ranke(s, X, Y, 4);
  kLeaf(s, X(-4) + 3, Y(-4) + 3, 2.8); kLeaf(s, X(2) + 3, Y(-4) + 3, 2.8, G);
  s.part((p) => p.ellipse(X(0) + 1, Y(-2) + 1.5, 2.6, 1.6, GR[3]).set(X(0), Y(-2) + 1, GR[4]), G);
});
PL['kuerbis.reif'] = plant(6, 9, (s, X, Y) => {
  ranke(s, X, Y, 5);
  kLeaf(s, X(-5) + 3, Y(-6) + 3, 3);
  pumpkin(s, X(-4), Y(-6), 18, 12, [1, 2]);
  s.part((p) => p.rect(X(0), Y(-8), 2, 4, WN[2]).set(X(0), Y(-8), WN[3]), WN);
});
PL['kuerbis.riesig'] = plant(8, 15, (s, X, Y) => {
  ranke(s, X, Y, 7);
  pumpkin(s, X(-7), Y(-11), 30, 22, [1, 2, 3, 4]);
  s.part((p) => p.rect(X(0), Y(-13), 4, 5, WN[2]).set(X(0), Y(-13), WN[3]).rect(X(0) + 3, Y(-13), 1, 5, WN[1]), WN);
  kLeaf(s, X(3) + 2, Y(-13) + 1, 3.2);
});

// Sonnenblume
PL['sonnenblume.jung'] = plant(3, 8, (s, X, Y) => {
  stem(s, X(0), Y(-7), Y(0));
  leaf(s, X(0) - 1, Y(-5), -1, 5); leaf(s, X(0) + 2, Y(-4), 1, 5);
  s.set(X(0), Y(-8) + 1, G[3]).set(X(0) + 1, Y(-8) + 1, G[2]);
});
PL['sonnenblume.gross'] = plant(4, 19, (s, X, Y) => {
  stem(s, X(0), Y(-16), Y(0));
  bigLeaf(s, X(0) - 1, Y(-7), -1, 6, 3); bigLeaf(s, X(0) + 2, Y(-11), 1, 6, 3); leaf(s, X(0) - 1, Y(-14), -1, 4);
  s.part((p) => {                                     // Knospe
    p.ellipse(X(0) + 0.5, Y(-18) + 1.5, 2.5, 2, G[2]); shadeLeaves(p);
    p.set(X(0), Y(-18) + 3, YE[2]).set(X(0) + 1, Y(-18) + 3, YE[2]).set(X(0) - 1, Y(-18) + 2, YE[3]);
  }, G);
});
function sonnenblume(H, riesig) {
  const hl = H + (riesig ? 9 : 8);
  return plant(riesig ? 6 : 5, hl, (s, X, Y) => {
    stem(s, X(0), Y(-H), Y(0));
    bigLeaf(s, X(0) - 1, Y(-9), -1, 7, 3); bigLeaf(s, X(0) + 2, Y(-14), 1, 7, 3); bigLeaf(s, X(0) - 1, Y(-20), -1, 6, 3);
    if (riesig) bigLeaf(s, X(0) + 2, Y(-27), 1, 6, 3);
    sunHead(s, X(0) + 1, Y(-H - 3) + 1, riesig ? 8.6 : 6.6);
  });
}
PL['sonnenblume.reif'] = sonnenblume(30, false);
PL['sonnenblume.riesig'] = sonnenblume(38, true);

// ------------------------------------------------------------------ Samenkiste

/** Mini-Bildchen der Sorte (6×6) auf der Tüte. */
function miniBild(s, x, y, n) {
  switch (SORTEN[n]) {
    case 'moehre': s.poly([[x + 1, y + 2], [x + 4, y + 2], [x + 3, y + 6]], OR[2]).rect(x + 1, y + 2, 1, 1, OR[3]).set(x + 3, y + 4, OR[1])
      .set(x + 2, y, G[2]).set(x + 3, y + 1, G[1]).set(x + 4, y, G[2]); break;
    case 'tomate': s.ellipse(x + 2.5, y + 3.5, 2, 2, RD[2]).set(x + 1, y + 2, RD[4]).set(x + 4, y + 5, RD[1]).set(x + 2, y + 1, G[1]).set(x + 3, y + 1, G[2]); break;
    case 'erdbeere': s.poly([[x, y + 2], [x + 5, y + 2], [x + 2.5, y + 6]], RD[2]).set(x + 1, y + 3, YE[3]).set(x + 3, y + 4, YE[3]).rect(x + 1, y + 1, 3, 1, G[2]); break;
    case 'salat': s.ellipse(x + 2.5, y + 3.5, 2.4, 2, G[1]).ellipse(x + 2.5, y + 3, 1.4, 1.2, GR[3]); break;
    case 'kuerbis': s.ellipse(x + 2.5, y + 3.8, 2.6, 1.8, KU[2]).set(x + 2, y + 3, KU[1]).set(x + 1, y + 3, KU[3]).rect(x + 2, y + 1, 1, 2, G[1]); break;
    default: s.ellipse(x + 2.5, y + 3, 2.4, 2.4, YE[2]).rect(x + 2, y + 2, 2, 2, WN[2]).set(x + 2, y + 2, WN[3]);
  }
}

function samenkiste(n, offen) {
  const H = offen ? 24 : 20, oy = offen ? 4 : 0;
  const s = new Sprite(20, H);
  const prev = TUETE[(n + 5) % 6], next = TUETE[(n + 1) % 6];
  // zwei Tüten hinten (log. (x+1, y+2) und (x+6, y+2), 3×3)
  for (const [x, r] of [[2, prev], [12, next]]) {
    s.part((p) => p.rect(x, oy + 4, 6, 7, r[2]).rect(x, oy + 4, 6, 2, CR[2]).set(x, oy + 6, r[3]).rect(x + 5, oy + 6, 1, 5, r[1]), r);
  }
  // Tüte vorn (log. box(x+2, ty, 6, 7)), angehoben bei offen
  const ty = offen ? 0 : 0;
  s.part((p) => {
    p.rect(5, ty + 1, 10, 12, CR[2]).rect(5, ty + 1, 10, 1, CR[3]).rect(14, ty + 2, 1, 11, CR[1]);
    p.rect(5, ty + 2, 9, 2, TUETE[n][2]).rect(5, ty + 3, 9, 1, TUETE[n][1]);     // Band oben
    p.rect(6, ty + 0, 8, 1, CR[3]);                                             // gefalzter Rand
  }, CR);
  miniBild(s, 7, ty + 5, n);
  // Holzkiste (log. box(x, y+5, w, h−5))
  s.part((p) => {
    p.rect(1, oy + 11, 18, 8, WD[2]);
    p.rect(1, oy + 11, 18, 1, WD[3]).set(2, oy + 11, WD[4]).rect(1, oy + 12, 1, 6, WD[3]);
    p.rect(1, oy + 14, 18, 1, WD[1]).rect(1, oy + 15, 18, 1, WD[3]);           // Fuge zwischen den Brettern
    p.rect(18, oy + 11, 1, 8, WD[1]).rect(1, oy + 18, 18, 1, WD[1]);
    p.set(3, oy + 13, ST[1]).set(16, oy + 13, ST[1]).set(3, oy + 17, ST[1]).set(16, oy + 17, ST[1]);
  }, WD);
  if (!offen) return s;
  // offen: die vordere Tüte steht 4 px höher (Code: hoch = 2 log. px). Kiste bleibt unten.
  return s;
}

function samenkisteOffen(n) {
  // Tüte 2 log. px (4 px) über der normalen Lage; Rahmen 20×24, unten bündig
  const s = new Sprite(20, 24);
  const base = samenkiste(n, false);
  // Kiste + hintere Tüten aus dem Grundbild (ohne vordere Tüte), dann Tüte 4 px höher
  const prev = TUETE[(n + 5) % 6], next = TUETE[(n + 1) % 6];
  for (const [x, r] of [[2, prev], [12, next]]) {
    s.part((p) => p.rect(x, 8, 6, 7, r[2]).rect(x, 8, 6, 2, CR[2]).set(x, 10, r[3]).rect(x + 5, 10, 1, 5, r[1]), r);
  }
  s.part((p) => {
    p.rect(5, 1, 10, 12, CR[2]).rect(5, 1, 10, 1, CR[3]).rect(14, 2, 1, 11, CR[1]);
    p.rect(5, 2, 9, 2, TUETE[n][2]).rect(5, 3, 9, 1, TUETE[n][1]);
    p.rect(6, 0, 8, 1, CR[3]);
  }, CR);
  miniBild(s, 7, 5, n);
  s.blit(base.crop(0, 10, 20, 10), 0, 14);
  // Samenkörner rieseln aus der Tüte
  s.set(9, 14, BI[3]).set(11, 13, BI[3]);
  return s;
}

// ------------------------------------------------------------------ Vogelscheuche

const VS_OX = 2;                               // Rahmen 36×64: 2 px Überstand links
function vogel(flug) {
  const s = new Sprite(12, 10);
  const L = { h: WN[2], w: WN[1], l: BI[3], e: 'eye', b: OR[2], f: OR[1], u: WN[3] };
  const rows = flug === 0
    ? ['....ww......', '...wuw......', '..hhwwh.....', '.hehhhhh..w.', 'bbhhhllww.ww', '..hllllwww..', '...lllww....', '..........', '..........', '..........']
    : flug === 1
      ? ['..........', '..........', '..hhh.......', '.hehhhh..w..', 'bbhhhllwwww.', '..hllllww...', '...lwwww....', '....www.....', '..........', '..........']
      : ['..........', '..........', '...hh.......', '..hehhhh..w.', '.bbhhhhwwww.', '...hllllww..', '....lllww...', '....f..f....', '..........', '..........'];
  s.ascii(rows, L, 0, 1);
  s.set(2, 3 + (flug === 2 ? 1 : 0), 'eyeHi');
  return s;
}
// sitzender Vogel neu, sauber: eigener Entwurf mit Füßen
function vogelSitzt() {
  const s = new Sprite(12, 10);
  s.part((p) => {
    p.ellipse(6, 5.5, 3.6, 2.6, WN[2]);              // Körper
    p.circle(3.5, 3.5, 2.2, WN[2]);                  // Kopf
    p.rect(8, 3, 2, 2, WN[2]).set(10, 2, WN[2]);     // Schwanz
    p.shadeShape(WN[2], WN, { depth: 1, highlight: 1 });
    p.ellipse(5.5, 6.5, 2.2, 1.2, BI[3]);            // Bauch
    p.rect(6, 4, 3, 1, WN[1]).rect(7, 5, 2, 1, WN[1]);   // Flügel
    p.rect(0, 3, 1, 2, OR[2]).set(0, 4, OR[1]);        // Schnabel
  }, WN);
  s.set(2, 3, 'eye').set(2, 2, 'eye').set(3, 2, 'eyeHi');
  s.set(4, 9, OR[1]).set(7, 9, OR[1]);
  return s;
}
function vogelFlug(n) {
  const s = new Sprite(12, 10);
  s.part((p) => {
    p.ellipse(6, 5.5, 3.4, 2.2, WN[2]);
    p.circle(3.5, 4, 2, WN[2]);
    p.rect(9, 4, 2, 2, WN[2]);
    p.shadeShape(WN[2], WN, { depth: 1, highlight: 1 });
    p.ellipse(5.5, 6.5, 2, 1, BI[3]);
    if (n === 0) p.poly([[5, 4], [9, 4], [8, 0], [6, 1]], WN[1]).set(7, 1, WN[3]);   // Flügel oben
    else p.poly([[5, 6], [9, 6], [8, 9.5], [6, 9]], WN[1]);                           // Flügel unten
    p.rect(0, 4, 1, 1, OR[2]).set(1, 5, OR[1]);
  }, WN);
  s.set(2, 3, 'eye').set(3, 3, 'eyeHi');
  return s;
}
// Lage des sitzenden Vogels im Scheuchen-Rahmen und sein Pivot (log. (x+1, y+12) → Rahmen (2+VS_OX, 24))
const VOGEL_AT = { x: 1, y: 15 };
const VOGEL_PIVOT = { x: 2 + VS_OX - VOGEL_AT.x, y: 24 - VOGEL_AT.y };

function scheuche({ arm = 'unten', f = 0, mitVogel = false } = {}) {
  const s = new Sprite(36, 64), X = (v) => 2 * v + VS_OX;
  // Pfahl (log. x+7, y+19, 2×13) und Fuß
  s.part((p) => {
    p.rect(X(7), 38, 4, 26, WD[1]).rect(X(7), 38, 1, 26, WD[2]).rect(X(8) + 1, 38, 1, 26, WN[1]);
    p.rect(X(5), 62, 12, 2, WD[1]).rect(X(5), 62, 12, 1, WD[2]);
  }, WD);
  s.set(X(7) + 1, 46, WD[0]).set(X(7) + 2, 52, WD[0]);       // Astlöcher
  // Stroh unter dem Hemd (log. (5,20) (7,20) (10,20))
  for (const sx of [5, 7, 10]) s.part((p) => p.rect(X(sx), 40, 2, 3, HB[2]).set(X(sx), 42, HB[3]).set(X(sx) + 1, 40, HB[1]), null);
  // Arme
  const sleeve = (p, x, y, w, h) => { p.rect(x, y, w, h, BL[2]); p.rect(x, y, w, 1, BL[3]); p.rect(x, y + h - 1, w, 1, BL[1]); };
  s.part((p) => sleeve(p, X(0), 24, 8, 6), BL);                       // linker Arm (log. x, y+12, 4×3)
  s.part((p) => p.rect(X(-1), 26, 2, 2, HB[2]).set(X(-1), 26, HB[3]).rect(X(0), 30, 2, 2, HB[2]), null);
  if (arm === 'unten') {
    s.part((p) => sleeve(p, X(12), 24, 8, 6), BL);
    s.part((p) => p.rect(X(16), 26, 2, 2, HB[2]).set(X(16) + 1, 26, HB[3]).rect(X(15), 30, 2, 2, HB[2]), null);
  } else {
    const y = 18 - 2 * f;                                                // log. y+9−f
    s.part((p) => { p.rect(X(12), y, 6, 8, BL[2]); p.rect(X(12), y, 1, 8, BL[3]); p.rect(X(12) + 5, y, 1, 8, BL[1]); }, BL);
    s.part((p) => p.rect(X(14), 14 - 2 * f, 2, 2, HB[2]).set(X(14), 14 - 2 * f, HB[3]).rect(X(15), 16 - 2 * f, 2, 2, HB[2]), null);
  }
  // Hemd (log. box(x+4, y+11, 8, 9)) mit Flicken und Knöpfen
  s.part((p) => {
    p.rect(X(4), 22, 16, 18, BL[2]);
    p.rect(X(4), 22, 16, 2, BL[3]).set(X(4) + 1, 22, BL[4]).rect(X(4), 24, 1, 14, BL[3]);
    p.rect(X(4), 36, 16, 2, BL[1]).rect(X(4) + 15, 24, 1, 12, BL[1]).rect(X(4), 38, 16, 2, BL[0]);
    p.rect(X(8), 30, 4, 4, RD[2]).set(X(8), 30, RD[3]).rect(X(8) + 3, 31, 1, 3, RD[1]);   // Flicken
    p.set(X(8) - 1, 30, CR[2]).set(X(8) + 4, 33, CR[2]);                               // Stiche
    p.set(X(5) + 1, 27, BL[0]).set(X(5) + 1, 32, BL[0]);                               // Knöpfe
  }, BL);
  // Kopf aus Sack (log. box(x+4, y+4, 8, 8))
  s.part((p) => {
    p.rrect(X(4), 8, 16, 14, BI[3], 2);
    p.shadeShape(BI[3], BI, { depth: 1, highlight: 1 });
    p.set(X(4) + 3, 9, BI[4]);
    p.pattern(X(4) + 2, 10, 12, 10, BI[2], { kind: 'dots', step: 4, only: BI[3] });
  }, BI);
  // Gesicht: Augen mit Glanz, rosa Wangen, Lächeln
  s.eye(X(6) - 1, 13, { w: 2, h: 3 }).eye(X(9) + 1, 13, { w: 2, h: 3 });
  s.rect(X(5), 18, 2, 1, 'cheek').rect(X(10) + 1, 18, 2, 1, 'cheek');
  s.set(X(6) + 1, 18, 'inkSoft').rect(X(7), 19, 4, 1, 'inkSoft').set(X(9), 18, 'inkSoft');
  // Strick am Hals
  s.part((p) => p.rect(X(5), 21, 12, 2, HB[2]).set(X(5) + 2, 21, HB[3]).set(X(5) + 7, 21, HB[3]).set(X(8), 22, HB[1]), HB);
  // Strohhut mit rotem Band (log. Krone (x+5, y, 6×3), Krempe (x+1, y+3, 14×1))
  s.part((p) => {
    p.rrect(X(5), 1, 12, 6, HB[2], 1);
    p.rect(X(5), 4, 12, 2, RD[2]).rect(X(5), 5, 12, 1, RD[1]);
    p.rect(X(6), 1, 4, 1, HB[3]).set(X(6), 2, HB[4]);
    p.rect(X(1), 6, 28, 2, HB[2]).rect(X(1), 6, 28, 1, HB[3]).rect(X(1), 7, 28, 1, HB[1]);
    p.set(X(8), 2, HB[1]).set(X(8) + 2, 3, HB[1]);
  }, HB);
  if (mitVogel) s.blit(vogelSitzt(), VOGEL_AT.x, VOGEL_AT.y);
  return s;
}

// ------------------------------------------------------------------ Gießkanne

/** Kanne im 30×24-Rahmen (Typ 28×20 oben links), giesst = Tülle geneigt. */
function kanne(giesst, n = -1) {
  const s = new Sprite(giesst ? 30 : 28, giesst ? 24 : 20);
  // Henkel oben (log. R(x+4, y+1, 5, 1), P(x+3, y+2), P(x+9, y+2))
  s.part((p) => { p.rect(8, 2, 10, 1, TE[2]).set(7, 3, TE[2]).set(18, 3, TE[1]).rect(6, 4, 1, 3, TE[2]).rect(19, 4, 1, 3, TE[1]); }, TE);
  // hinterer Griff (log. R(x, y+4, 1, 4))
  s.part((p) => p.rect(1, 8, 2, 8, TE[1]).rect(1, 8, 4, 2, TE[1]).rect(1, 14, 4, 2, TE[1]).set(1, 8, TE[2]), TE);
  // Tülle: schräg nach oben rechts, Brause am Ende
  const d = giesst ? 2 : 0;
  s.part((p) => {
    p.thickLine(21, 14, 25, 8 + d, 0.8, TE[1]);
    p.rect(25, 5 + d * 2, 3, 6, TE[2]).rect(27, 5 + d * 2, 1, 6, TE[1]).set(25, 5 + d * 2, TE[3]);
  }, TE);
  // Körper (log. box(x+2, y+3, 9, 7))
  s.part((p) => {
    p.rrect(4, 6, 18, 14, TE[2], 1);
    p.rect(5, 7, 16, 2, TE[3]).set(6, 7, TE[4]).set(7, 7, TE[4]);
    p.rect(4, 8, 1, 10, TE[3]);
    p.rect(5, 16, 16, 2, TE[1]).rect(21, 8, 1, 10, TE[1]);
    // kleine Blume als Aufkleber
    p.rect(11, 11, 3, 3, CR[3]).set(10, 12, CR[3]).set(14, 12, CR[3]).set(12, 10, CR[3]).set(12, 14, CR[3]).set(12, 12, YE[2]);
  }, TE);
  if (giesst) waterDrops(s, 26, 14, n, 10);
  return s;
}

/** Fallende Tropfen (Frame n von 3, Abstand 6 px, 2 px je Frame), x0/y0 = Oberkante, len = Fallhöhe. */
function waterDrops(s, x0, y0, n, len) {
  for (let k = 0; k < 3; k++) {
    const y = y0 + ((2 * n + 6 * k) % (len + 2));
    if (y + 2 >= s.h) continue;
    const x = x0 + (k % 2) * 2;
    s.set(x, y, WA[3]).set(x, y + 1, WA[2]).set(x + 1, y + 1, WA[1]).set(x, y + 2, WA[1]);
  }
}

// ------------------------------------------------------------------ Ernte-Dinge am Boden

function ernteMoehre(W, H, big) {
  const s = hd(W, H);
  const h = s.h, w = s.w;
  // Kraut links
  s.part((p) => {
    const k = big ? 2 : 1;
    p.ellipse(3 * k, h / 2 - 3 * k + 1, 3 * k, 1.4 * k, G[2]);
    p.ellipse(2.5 * k, h / 2 + 2 * k, 2.6 * k, 1.3 * k, G[2]);
    p.ellipse(5 * k, h / 2 - 0.5, 2 * k, 1.2 * k, GR[3]);
    shadeLeaves(p);
  }, G);
  // Rübe
  s.part((p) => {
    const x0 = big ? 12 : 7, top = big ? 3 : 3, bot = h - 3, mid = (top + bot) / 2;
    p.ellipse(x0 + (big ? 3 : 1.5), mid, big ? 3.5 : 2, (bot - top) / 2, OR[2]);
    carrotBody(p, [[x0 + 2, top], [x0 + (w - x0) * 0.55, top + (big ? 1 : 0.5)], [w - 1, mid - 0.5], [w - 1, mid + 0.5],
      [x0 + (w - x0) * 0.55, bot - (big ? 1 : 0.5)], [x0 + 2, bot]],
      big ? [[18, 7, 4], [26, 12, 3], [32, 8, 3], [38, 11, 2]] : [[11, 5, 2], [15, 7, 2]]);
    p.shadeShape(OR[2], OR, { depth: 1, highlight: 1 });
    p.rect(x0 + 2, top + 1, big ? 12 : 6, 1, OR[3]).set(x0 + 2, top + 1, OR[4]);
  }, OR);
  return s;
}

function ernteTomate() {
  const s = hd(10, 8);
  tomato(s, 9.5, 9, 7.2, 5.6);
  s.part((p) => { p.rect(7, 2, 6, 2, G[2]).rect(9, 0, 2, 2, G[1]).set(6, 3, G[2]).set(13, 3, G[2]).set(7, 2, G[3]); }, null);
  return s;
}

function ernteErdbeere() {
  const s = hd(10, 7);
  // Körbchen (log. box(x, y+3, 10, 4) woodLight)
  berry(s, 1, 2, 6, 5); berry(s, 13, 2, 6, 5); berry(s, 7, 1, 6, 6);
  s.part((p) => {
    p.rect(0, 6, 20, 8, BI[2]);
    p.rect(0, 6, 20, 1, BI[3]).set(1, 6, BI[4]);
    p.rect(1, 8, 18, 1, WD[2]).rect(1, 11, 18, 1, BI[1]);
    for (const x of [4, 9, 14]) p.rect(x, 9, 1, 2, BI[1]);
    p.rect(19, 7, 1, 7, BI[1]).rect(0, 13, 20, 1, BI[1]);
  }, BI);
  return s;
}

function ernteSalat() {
  const s = hd(10, 8);
  lettuce(s, 9.5, 15, 8.2, 5.4);
  return s;
}

function ernteKuerbis(big) {
  const W = big ? 22 : 14, H = big ? 16 : 11;
  const s = hd(W, H);
  if (big) {
    pumpkin(s, 1, 9, 42, 22, [1, 2, 3, 4, 5, 6]);
    s.part((p) => p.rect(20, 2, 4, 8, WN[2]).set(20, 2, WN[3]).rect(23, 2, 1, 8, WN[1]), WN);
    s.part((p) => { p.ellipse(28, 3, 4, 2.4, G[2]); shadeLeaves(p); p.set(27, 3, G[1]); }, G);
    s.part((p) => p.rect(24, 5, 4, 1, G[1]).set(28, 6, G[1]), null);
  } else {
    pumpkin(s, 1, 7, 26, 14, [1, 2, 3, 4]);
    s.part((p) => p.rect(12, 2, 4, 6, WN[2]).set(12, 2, WN[3]).rect(15, 2, 1, 6, WN[1]), WN);
    s.part((p) => { p.ellipse(19.5, 2.5, 3, 1.8, G[2]); shadeLeaves(p); }, G);
  }
  return s;
}

function ernteSonnenblume() {
  const s = hd(16, 8);
  // Stängel liegt am Boden, Blätter
  s.part((p) => {
    p.rect(0, 10, 20, 2, G[1]).rect(0, 10, 20, 1, G[2]);
    p.ellipse(8, 7, 3, 1.5, G[2]); p.ellipse(14, 13, 3, 1.2, G[2]);
    shadeLeaves(p);
  }, G);
  sunHead(s, 24.5, 7.5, 6.8);
  return s;
}

// ------------------------------------------------------------------ Hand-Dinge, Overlays, Partikel

/**
 * Kleines Bild um einen logischen Punkt (0,0): x0..x1, y0..y1 inklusive (logisch), 1 px Rand für den Umriss.
 * X(dx)/Y(dy) = Sprite-Koordinaten der log. Zelle, pivot = log. Punkt (0,0).
 */
function around(x0, y0, x1, y1, fn) {
  const s = new Sprite(2 * (x1 - x0 + 1) + 2, 2 * (y1 - y0 + 1) + 2);
  const X = (dx) => 2 * (dx - x0) + 1, Y = (dy) => 2 * (dy - y0) + 1;
  fn(s, X, Y);
  return { s, pivot: { x: X(0), y: Y(0) } };
}

const HAND = {
  giesskanne: around(-2, -2, 4, 3, (s, X, Y) => {
    s.part((p) => p.rect(X(0), Y(-1), 4, 1, TE[1]).rect(X(0) - 1, Y(-1) + 1, 1, 2, TE[1]).rect(X(2), Y(-1) + 1, 1, 2, TE[1]), TE);
    s.part((p) => { p.rect(X(-1), Y(0), 8, 6, TE[2]); p.rect(X(-1), Y(0), 8, 1, TE[3]).set(X(-1), Y(0), TE[4]); p.rect(X(-1), Y(2) + 1, 8, 1, TE[1]); p.set(X(1), Y(1), CR[3]); }, TE);
    s.part((p) => p.rect(X(3), Y(1), 2, 1, TE[1]).rect(X(3) + 2, Y(0) + 1, 1, 2, TE[2]), TE);
  }),
  moehre: around(-1, -3, 2, 4, (s, X, Y) => {
    s.part((p) => { frond(p, X(0) + 1, Y(-1), X(0), Y(-2)); frond(p, X(0) + 1, Y(-1), X(1) + 1, Y(-2) + 1); }, null);
    s.part((p) => carrotBody(p, [[X(0), Y(0)], [X(1) + 2, Y(0)], [X(0) + 1.5, Y(3) + 2]], [[X(0) + 1, Y(1), 2]]), OR);
  }),
  riesenmoehre: around(-2, -6, 3, 7, (s, X, Y) => {
    s.part((p) => { frond(p, X(0), Y(-1), X(-1), Y(-4)); frond(p, X(0) + 1, Y(-1), X(1), Y(-5)); frond(p, X(0) + 1, Y(-1), X(2), Y(-3)); }, null);
    s.part((p) => carrotBody(p, [[X(-1), Y(-1)], [X(2) + 2, Y(-1)], [X(1) + 1, Y(6) + 2]], [[X(0), Y(1), 3], [X(0) + 1, Y(3), 2]]), OR);
  }),
  tomate: around(-1, -2, 3, 3, (s, X, Y) => tomato(s, X(1) + 0.5, Y(1) + 0.5, 2.6, 2.4)),
  erdbeere: around(-1, -2, 2, 3, (s, X, Y) => berry(s, X(0) - 1, Y(0), 6, 6)),
  salat: around(-2, -2, 3, 3, (s, X, Y) => lettuce(s, X(0) + 1.5, Y(2) + 2, 3.8, 2.8)),
  kuerbis: around(-2, -3, 4, 3, (s, X, Y) => {
    pumpkin(s, X(-1), Y(-1), 10, 8, [1, 2]);
    s.part((p) => p.rect(X(1), Y(-2), 2, 2, WN[2]), WN);
  }),
  riesenkuerbis: around(-4, -7, 6, 3, (s, X, Y) => {
    pumpkin(s, X(-3), Y(-4), 16, 14, [1, 2, 3, 4]);
    s.part((p) => p.rect(X(0), Y(-6), 2, 4, WN[2]).set(X(0), Y(-6), WN[3]), WN);
  }),
  sonnenblume: around(-3, -7, 3, 4, (s, X, Y) => {
    stem(s, X(0), Y(-1), Y(4));
    sunHead(s, X(0) + 1, Y(-4) + 1, 4.6);
  }),
};

// Pose-Overlays (Pivot = Handpunkt)
const OVER_KANNE = HAND.giesskanne;
const OVER_TUETE = around(-2, -2, 1, 2, (s, X, Y) => {
  s.part((p) => { p.rect(X(-1), Y(-1), 4, 6, CR[2]).rect(X(-1), Y(-1), 4, 2, OR[2]).set(X(-1), Y(-1), OR[3]).rect(X(0) + 1, Y(0), 1, 4, CR[1]); }, CR);
});
function overWasser(n) {
  // Hand (0,0); Strahl ab log. (hx+4, hy+2), 6 log. Zeilen tief
  const r = around(0, 0, 6, 8, () => {});
  waterDrops(r.s, r.pivot.x + 8, r.pivot.y + 4, n, 10);
  return r;
}

function partikel(w, h, rows, legend) {
  const s = new Sprite(w, h);
  s.ascii(rows, legend);
  return s;
}

// ------------------------------------------------------------------ Symbole (14×14)

function iconMoehre() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.poly([[1.5, 12.5], [7, 4], [10, 7]], OR[2]);
    p.set(5, 7, OR[3]).set(4, 8, OR[3]).set(6, 6, OR[3]).set(6, 8, OR[1]).set(4, 10, OR[1]);
  }, OR);
  s.part((p) => {
    p.rect(9, 2, 2, 3, G[2]).rect(10, 1, 3, 2, G[2]).rect(11, 4, 2, 2, G[2]).set(12, 1, G[3]).set(9, 4, G[1]);
  }, G);
  return s;
}
function iconKanne() {
  const s = new Sprite(14, 14);
  s.part((p) => p.rect(4, 2, 5, 1, TE[1]).rect(3, 3, 1, 2, TE[1]).rect(9, 3, 1, 2, TE[1]), TE);
  s.part((p) => p.thickLine(9, 9, 12, 5, 0.6, TE[1]).set(12, 4, TE[2]), TE);
  s.part((p) => { p.rect(1, 6, 9, 7, TE[2]); p.rect(1, 6, 9, 1, TE[3]).rect(1, 11, 9, 2, TE[1]); }, TE);
  s.set(12, 8, WA[2]).set(12, 9, WA[2]).set(13, 11, WA[2]);
  return s;
}

// ------------------------------------------------------------------ Falter und Marienkäfer

function falter(ramp, n) {
  const s = new Sprite(12, 10);
  s.part((p) => {
    if (n === 0) {                                                  // Flügel offen
      p.rect(1, 2, 4, 3, ramp[2]).rect(7, 2, 4, 3, ramp[2]).rect(2, 5, 3, 2, ramp[2]).rect(7, 5, 3, 2, ramp[2]);
      p.set(1, 2, ramp[3]).set(10, 2, ramp[3]).set(3, 3, ramp[4]).set(8, 3, ramp[4]).set(3, 6, ramp[1]).set(8, 6, ramp[1]);
    } else {                                                        // Flügel hoch zusammen
      p.rect(3, 0, 2, 5, ramp[2]).rect(7, 0, 2, 5, ramp[2]).set(3, 0, ramp[3]).set(8, 4, ramp[1]).set(4, 4, ramp[1]);
    }
  }, ramp);
  s.rect(5, 2, 2, 5, WN[0]).set(5, 2, WN[1]);
  if (n === 0) s.set(4, 0, WN[0]).set(7, 0, WN[0]);
  return s;
}
const FALTER_PIVOT = { x: 5, y: 4 };            // Körper (bx, by) → obere linke Ecke der Körpermitte

function marienkaefer() {
  const s = new Sprite(8, 6);
  s.part((p) => {
    p.ellipse(3.5, 3, 2.6, 2, RD[2]);
    p.rect(6, 2, 1, 2, 'ink');
    p.shadeShape(RD[2], RD, { depth: 1, highlight: 1 });
    p.set(3, 1, RD[0]).set(3, 2, RD[0]).set(3, 3, RD[0]).set(2, 3, 'ink').set(4, 2, 'ink');
  }, RD);
  return s;
}

// ------------------------------------------------------------------ Blatt zusammenstellen

add('garten:beet', beet(false), { logical: [BEET_W, BEET_H] });
add('garten:beet.nass', beet(true), { logical: [BEET_W, BEET_H] });
add('garten:hochbeet', hochbeet(false), { logical: [BEET_W, HOCH_H] });
add('garten:hochbeet.nass', hochbeet(true), { logical: [BEET_W, HOCH_H] });
add('garten:mulde', mulde(), { pivot: { x: 4, y: 0 } });

const PFL_NAMES = ['saat', 'keim'];
for (const sorte of SORTEN) for (const st of ['jung', 'gross', 'reif', 'riesig']) PFL_NAMES.push(`${sorte}.${st}`);
for (const n of PFL_NAMES) add(`garten:pflanze.${n}`, PL[n].s, { pivot: PL[n].pivot });

/** Katalog-Bild: Beet + Möhre reif, Sonnenblume groß, Tomate reif (wie VORSCHAU im Code). */
function vorschau(bed, h) {
  const top = 14 * 2, s = new Sprite(60, 2 * h + top);
  s.blit(bed, 0, top);
  const gy = top + 10;
  for (const [i, n] of [[0, 'moehre.reif'], [1, 'sonnenblume.gross'], [2, 'tomate.reif']]) {
    const pl = PL[n];
    s.blit(pl.s, 2 * MX[i] - pl.pivot.x, gy - pl.pivot.y);
  }
  return s;
}
add('garten:beet.vorschau', vorschau(beet(false), BEET_H), { pivot: { x: 0, y: 2 * BEET_H + 28 } });
add('garten:hochbeet.vorschau', vorschau(hochbeet(false), HOCH_H), { pivot: { x: 0, y: 2 * HOCH_H + 28 } });

for (let n = 0; n < 6; n++) {
  add(`garten:samenkiste.${SORTEN[n]}`, samenkiste(n, false), { logical: [10, 10] });
  add(`garten:samenkiste.${SORTEN[n]}.offen`, samenkisteOffen(n), { pivot: { x: 0, y: 24 } });
}

add('garten:vogelscheuche', scheuche({ mitVogel: true }), { pivot: { x: VS_OX, y: 64 } });
add('garten:vogelscheuche.leer', scheuche(), { pivot: { x: VS_OX, y: 64 } });
for (const f of [0, 1]) add(`garten:vogelscheuche.winkt.${f}`, scheuche({ arm: 'winkt', f }), { pivot: { x: VS_OX, y: 64 }, tag: 'garten:vogelscheuche.winkt', duration: 250 });
add('garten:vogel', vogelSitzt(), { pivot: VOGEL_PIVOT });
for (const n of [0, 1]) add(`garten:vogel.flug.${n}`, vogelFlug(n), { pivot: VOGEL_PIVOT, tag: 'garten:vogel.flug', duration: 167 });

add('garten:giesskanne', kanne(false), { logical: [14, 10] });
for (const n of [0, 1, 2]) add(`garten:giesskanne.giesst.${n}`, kanne(true, n), { pivot: { x: 0, y: 20 }, tag: 'garten:giesskanne.giesst', duration: 125 });

add('garten:moehre', ernteMoehre(12, 6, false), { logical: [12, 6] });
add('garten:riesenmoehre', ernteMoehre(24, 10, true), { logical: [24, 10] });
add('garten:tomate', ernteTomate(), { logical: [10, 8] });
add('garten:erdbeere', ernteErdbeere(), { logical: [10, 7] });
add('garten:salat', ernteSalat(), { logical: [10, 8] });
add('garten:kuerbis', ernteKuerbis(false), { logical: [14, 11] });
add('garten:riesenkuerbis', ernteKuerbis(true), { logical: [22, 16] });
add('garten:sonnenblume', ernteSonnenblume(), { logical: [16, 8] });

for (const [n, r] of Object.entries(HAND)) add(`item.garten:${n}`, r.s, { pivot: r.pivot });

add('pose.garten:gaertnern.over.kanne', OVER_KANNE.s.clone(), { pivot: OVER_KANNE.pivot });
for (const n of [0, 1, 2]) {
  const r = overWasser(n);
  add(`pose.garten:gaertnern.over.wasser.${n}`, r.s, { pivot: r.pivot, tag: 'pose.garten:gaertnern.over.wasser', duration: 125 });
}
add('pose.garten:gaertnern.over.tuete', OVER_TUETE.s, { pivot: OVER_TUETE.pivot });

add('p.garten:tropfen', partikel(4, 5, ['.a..', '.ab.', 'abbc', 'bbcc', '.cc.'], { a: WA[4], b: WA[2], c: WA[1] }), { pivot: { x: 1, y: 0 } });
add('p.garten:samen', partikel(3, 3, ['.a.', 'abc', '.c.'], { a: BI[4], b: BI[3], c: BI[1] }), { pivot: { x: 0, y: 0 } });
add('p.garten:erde', partikel(4, 3, ['.ab.', 'abbc', '.cc.'], { a: SO[3], b: SO[2], c: SO[1] }), { pivot: { x: 0, y: 0 } });
for (const [n, r] of [['moehre', OR], ['kuerbis', GO], ['tomate', RD]]) {
  const s = new Sprite(8, 8);
  s.part((p) => { p.rect(1, 3, 6, 4, r[2]); p.rect(1, 3, 6, 1, r[3]).set(1, 3, r[4]).rect(1, 6, 6, 1, r[1]); }, r);
  s.rect(3, 1, 2, 2, G[2]).set(4, 1, G[1]);
  add(`p.garten:knolle.${n}`, s, { pivot: { x: 3, y: 5 } });
}

add('icon.garten:moehre', iconMoehre());
add('icon.garten:giesskanne', iconKanne());

for (const [farbe, r] of [['gelb', YE], ['rosa', PK], ['weiss', CR], ['lila', LI]]) {
  for (const n of [0, 1]) add(`garten:falter.${farbe}.${n}`, falter(r, n), { pivot: FALTER_PIVOT, tag: `garten:falter.${farbe}`, duration: 200 });
}
add('garten:marienkaefer', marienkaefer(), { pivot: { x: 1, y: 6 } });

sheet.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) {
  const { contactSheet } = await import('../../../../tools/pixel/lib.mjs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const groups = {
    beete: (n) => /beet|mulde/.test(n),
    pflanzen: (n) => n.includes('pflanze'),
    dinge: (n) => /samenkiste|giesskanne$|giesskanne\.|vogel|^garten:(moehre|riesen|tomate|erdbeere|salat|kuerbis|sonnenblume)/.test(n) && !n.startsWith('item'),
    klein: (n) => /^(item|pose|p\.|icon)|falter|marien/.test(n),
  };
  for (const [g, f] of Object.entries(groups)) {
    const list = frames.filter(([n]) => f(n)).map(([, s]) => s);
    console.log('Vorschau', contactSheet(join(dir, `garten-${g}.png`), list, { scale: 4, cols: g === 'pflanzen' ? 7 : 6, night: true }));
  }
}
