// HD-Grafik des Packs „schnupfen“ (plan/04 §2.3, §6.4): Teekanne, Tasse, Tee in der Hand, Symbole, Schniefwölkchen,
// rote Nase und Taschentuch am Kopf, Kuscheldecke auf dem Sofa. Nur Bilder, kein Text.
// Start: node src/packs/71-schnupfen/art-src/schnupfen.mjs [--vorschau]   -> ../art/schnupfen.png + .json
//
// Frames (Größen in Sprite-px = 2× logisch):
//   schnupfen:teekanne                 Teekanne 10×9 auf dem Herd (Typ, unten links)
//   schnupfen:tasse                    eingegossene Tasse 7×6 mit Dampf (Typ, unten links)
//   item.schnupfen:tee                 Tasse in der Hand 20×20, Pivot = Handpunkt (8, 14) wie item.stadt:tee
//   icon.schnupfen:taschentuch         Symbol des Zustands (Taschentuchbox), 14×14
//   icon.schnupfen:tasse               Symbol im Miteinander-Rad (Tasse mit Dampf), 14×14
//   p.schnupfen:puff.0|1               Schniefwölkchen groß/klein (Partikel, mittig)
//   fig.zub.k8|k9|k10.schnupfen:nase   rote Nase über dem Gesicht, nach rechts schauend; Pivot = Kopfmitte oben
//                                      (hx + hw/2, headTop) wie alle Kopfteile des Kerns (plan/04 §6.2, hd-int).
//                                      Lage wie die Kern-Gesichter (core-art figuren.mjs faceGeo: Mund mx/my)
//   fig.zub.k8|k9|k10.schnupfen:tuch   Taschentuch vor Nase und Mund, darunter die Hand (Haut-Schlüsselrampe,
//                                      wird auf den Hautton der Figur umgefärbt)
//   fig.rumpf.b6x4|b7x5|b8x7|b8x8.schnupfen:decke   Kuscheldecke über Bauch und Beinen der sitzenden Figur;
//                                      Pivot = (F.bx, F.bodyTop), die Decke beginnt 2 logische px darunter
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Sprite, RAMPS, KEY, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const POR = RAMPS.porcelain, RED = RAMPS.red, CR = RAMPS.cream, GOLD = RAMPS.gold, BLUE = RAMPS.blue;
const PINK = RAMPS.pink, LAV = RAMPS.lavender, Y = RAMPS.yellow, GLA = RAMPS.glass, SKIN = KEY.skin;

const sheet = new SheetBuilder('schnupfen');
const vorschau = [];
function add(name, s, opts = {}) {
  sheet.add(name, s, opts);
  vorschau.push(s);
}

// ------------------------------------------------------------------ Bausteine
/** kleines Herz (5×4) mit Licht oben links */
function herz(s, x, y, ramp = RED) {
  s.rect(x, y, 2, 1, ramp[2]).rect(x + 3, y, 2, 1, ramp[2]);
  s.rect(x, y + 1, 5, 1, ramp[2]).rect(x + 1, y + 2, 3, 1, ramp[2]).set(x + 2, y + 3, ramp[1]);
  s.set(x, y, ramp[3]);
}
/** Dampf: zwei geschwungene Fäden ohne Umriss */
function dampf(s, x, y, h = 4) {
  for (let i = 0; i < h; i++) {
    s.set(x + (i % 2), y + i, CR[3]);
    s.set(x + 4 - (i % 2), y + i + 1, CR[3]);
  }
}
/** Tasse (Porzellan, Tee, Herz, Henkel rechts); (x, y) = linke obere Ecke des Bechers */
function becher(s, x, y, w, h) {
  s.part((p) => {
    p.rect(x + w - 1, y + 2, 3, 1, POR[2]).rect(x + w + 1, y + 2, 1, 4, POR[2]).rect(x + w - 1, y + 5, 3, 1, POR[2]);   // Henkel
    p.rrect(x, y, w, h, POR[2], 2);
    p.shadeShape(POR[2], POR, { depth: 1, highlight: 1 });
    p.rect(x + 1, y, w - 2, 2, GOLD[1]).rect(x + 1, y, 3, 1, GOLD[2]);                                          // Tee
  }, POR);
  herz(s, x + Math.floor(w / 2) - 2, y + Math.floor(h / 2), RED);
}

// ------------------------------------------------------------------ Teekanne 10×9
function teekanne() {
  const s = new Sprite(20, 18);
  // Henkel hinten (links)
  s.part((p) => {
    p.rect(0, 6, 2, 7, POR[1]).rect(1, 5, 3, 2, POR[1]).rect(1, 12, 3, 2, POR[1]);
  }, POR);
  // Tülle vorn (rechts), schräg nach oben
  s.part((p) => {
    p.poly([[13, 10], [17, 5], [19, 5], [19, 7], [15, 13], [13, 13]], POR[2]);
    p.shadeShape(POR[2], POR, { depth: 1, highlight: 1 });
  }, POR);
  // Bauch mit roten Tupfen und Herz
  s.part((p) => {
    p.ellipse(8.5, 11, 6.5, 5.5, POR[2]);
    p.shadeEllipse(8.5, 11, 6.5, 5.5, POR);
    p.rect(3, 15, 12, 2, POR[1]).rect(4, 15, 10, 1, POR[2]);                                                    // Fuß
    for (const [dx, dy] of [[4, 9], [13, 10], [6, 14], [12, 14]]) p.set(dx, dy, RED[2]);
  }, POR);
  herz(s, 7, 9, RED);
  // Deckel und Knopf
  s.part((p) => {
    p.rrect(4, 4, 10, 3, POR[2], 1);
    p.rect(5, 4, 8, 1, POR[3]);
    p.rect(8, 1, 3, 3, RED[2]).set(8, 1, RED[3]).set(10, 3, RED[1]);
  }, POR);
  s.sparkle(5, 8, 'white', 1);
  return s;
}

// ------------------------------------------------------------------ eingegossene Tasse 7×6 (mit Dampf)
function tasse() {
  const s = new Sprite(14, 12);
  dampf(s, 3, 0, 3);
  s.part((p) => p.rrect(0, 10, 12, 2, POR[2], 1), POR);                                       // Untertasse
  becher(s, 2, 4, 8, 7);
  return s;
}

// ------------------------------------------------------------------ Tee in der Hand 20×20, Pivot (8, 14)
function teeHand() {
  const s = new Sprite(20, 20);
  dampf(s, 6, 1, 4);
  becher(s, 4, 8, 8, 8);
  return s;
}

// ------------------------------------------------------------------ Symbole 14×14
function iconTuch() {
  const s = new Sprite(14, 14);
  s.part((p) => {                                                                             // Box
    p.rrect(1, 6, 12, 8, PINK[2], 1);
    p.shadeShape(PINK[2], PINK, { depth: 1, highlight: 1 });
    p.rect(4, 6, 6, 1, PINK[0]);
    p.rect(2, 10, 10, 1, BLUE[3]);
  }, PINK);
  s.part((p) => {                                                                             // Tuch schaut heraus
    p.poly([[4, 6], [6, 1], [8, 0], [10, 3], [9, 6]], CR[3]);
    p.set(7, 2, CR[1]).set(7, 3, CR[1]).set(8, 4, CR[1]);
  }, CR);
  return s;
}
function iconTasse() {
  const s = new Sprite(14, 14);
  dampf(s, 3, 0, 4);
  becher(s, 1, 6, 9, 7);
  return s;
}

// ------------------------------------------------------------------ Schniefwölkchen
function puff(r) {                     // beide Frames 6×6 (eine Animation), Mitte (3, 3)
  const s = new Sprite(6, 6);
  s.ellipse(2.5, 2.5, r, r, GLA[3]);
  s.set(3 - r, 3 - r, GLA[4]);
  if (r > 1) s.set(2 + r, 2 + r, GLA[2]);
  return s;
}

// ------------------------------------------------------------------ Kopfteile: Nase und Taschentuch
// Gesicht nach rechts (Kern faceGeo): Mundmitte mx, Mundzeile my in HD-px relativ zum Kopf oben links
const KOPF = { k8: { W: 16, mx: 9, my: 10, small: true }, k9: { W: 18, mx: 10, my: 11 }, k10: { W: 20, mx: 11, my: 12 } };
const RAND = 2;                        // Leinwand ragt links/rechts 2 px über den Kopf (Spiegeln um die Kopfmitte)
function kopfLeinwand(k) {
  const { W } = KOPF[k];
  return new Sprite(W + 2 * RAND, 2 * 9 + 4);
}
const kopfPivot = (k) => ({ x: RAND + KOPF[k].W / 2, y: 0 });

function nase(k) {
  const g = KOPF[k], s = kopfLeinwand(k), X = (x) => RAND + x;
  if (g.small) {                       // Kleinkind: 2×2 zwischen den Augen, über dem Lächeln
    const x = g.mx - 1, y = g.my - 3;
    s.set(X(x), y, RED[3]).set(X(x + 1), y, RED[2]).set(X(x), y + 1, RED[2]).set(X(x + 1), y + 1, RED[1]);
    return s;
  }
  const x = g.mx - 1, y = g.my - 3;    // 3×2 über der Kern-Nase (mx, my − 2)
  s.set(X(x), y, RED[3]).set(X(x + 1), y, RED[2]).set(X(x + 2), y, RED[2]);
  s.set(X(x), y + 1, RED[2]).set(X(x + 1), y + 1, RED[2]).set(X(x + 2), y + 1, RED[1]);
  s.set(X(x + 3), y + 1, RED[3]);      // rosiger Schimmer an der Nasenspitze
  return s;
}

function tuch(k) {
  const g = KOPF[k], s = kopfLeinwand(k), X = (x) => RAND + x;
  const w = g.small ? 6 : 7, h = g.small ? 5 : 6;
  const x0 = g.mx - 2, y0 = g.my - (g.small ? 3 : 4);
  // Hand darunter (Haut-Schlüsselrampe, im Spiel auf den Hautton der Figur umgefärbt)
  s.part((p) => {
    p.rrect(X(x0 + 2), y0 + h - 2, 4, 3, SKIN[2], 1);
    p.set(X(x0 + 5), y0 + h, SKIN[1]);
  }, SKIN);
  // zerknülltes Tuch vor Nase und Mund
  s.part((p) => {
    p.rrect(X(x0), y0, w, h, CR[3], 2);
    p.set(X(x0 + 1), y0 + 1, CR[4]).set(X(x0 + 2), y0 + 1, CR[4]);
    p.set(X(x0 + 3), y0 + 2, CR[1]).set(X(x0 + 2), y0 + 3, CR[1]).set(X(x0 + w - 2), y0 + h - 2, CR[2]);
  }, CR);
  return s;
}

// ------------------------------------------------------------------ Kuscheldecke (sitzend)
const RUMPF = { b6x4: [6, 4], b7x5: [7, 5], b8x7: [8, 7], b8x8: [8, 8] };
function decke(bw, bh) {
  const W = 2 * (bw + 4), top = 4, H = top + 2 * (bh + 2) + 1;
  const s = new Sprite(W, H);
  s.part((p) => {
    p.rrect(1, top, W - 2, H - top - 1, LAV[2], 2);
    p.shadeShape(LAV[2], LAV, { depth: 1, highlight: 0 });
    p.rect(2, top, W - 4, 2, LAV[3]).rect(3, top, W - 6, 1, LAV[4]);           // umgeschlagene Kante
    p.rect(2, top + 4, W - 4, 2, Y[2]).rect(2, top + 5, W - 4, 1, Y[1]);         // gelber Streifen
    for (let x = 4; x < W - 4; x += 4) p.set(x, top + 8, LAV[4]).set(x + 2, top + 10, LAV[1]);   // Strickpunkte
    for (let x = 3; x < W - 3; x += 3) p.set(x, H - 1, LAV[2]);                  // Fransen
  }, LAV);
  return s;
}

// ------------------------------------------------------------------ Blatt
add('schnupfen:teekanne', teekanne(), { logical: [10, 9] });
add('schnupfen:tasse', tasse(), { logical: [7, 6] });
add('item.schnupfen:tee', teeHand(), { pivot: { x: 8, y: 14 } });
add('icon.schnupfen:taschentuch', iconTuch());
add('icon.schnupfen:tasse', iconTasse());
add('p.schnupfen:puff.0', puff(2), { pivot: { x: 3, y: 3 }, tag: 'p.schnupfen:puff', duration: 450 });
add('p.schnupfen:puff.1', puff(1), { pivot: { x: 3, y: 3 }, tag: 'p.schnupfen:puff', duration: 450 });
for (const k of Object.keys(KOPF)) {
  add(`fig.zub.${k}.schnupfen:nase`, nase(k), { pivot: kopfPivot(k) });
  add(`fig.zub.${k}.schnupfen:tuch`, tuch(k), { pivot: kopfPivot(k) });
}
for (const [b, [bw, bh]] of Object.entries(RUMPF)) add(`fig.rumpf.${b}.schnupfen:decke`, decke(bw, bh), { pivot: { x: 4, y: 0 } });

sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) {
  console.log('Vorschau:', contactSheet(join(tmpdir(), 'puppenstube-pixel', 'schnupfen.png'), vorschau, { scale: 6, cols: 6, night: true }));
}
