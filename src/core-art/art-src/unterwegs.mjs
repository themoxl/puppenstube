// Unterwegs (plan/09 §1, Spur O): großer Knopf „Landkarte“ unten links, Abzeichen „nach Hause“, Pfötchen für die
// Haustiere in den Kacheln der Landkarte; dazu das Möbel-Schloss (Wunsch der Eltern, Knopf in derselben Reihe).
// Herkunft: src/core/60-ui.js (Knöpfe kern:landkarte, kern:schloss) und 62-ui-zeichnen.js (mapButton, mapTile,
// UI_ICONS schloss/schloss.auf). Eigenes Blatt ui_unterwegs (sortiert nach ui_titel: die Seiten davor bleiben).
// Start: node src/core-art/art-src/unterwegs.mjs [--vorschau]
//
// Frames (Sprite-px = 2× logisch)
//   ui.knopf.gross, ui.knopf.gross.aktiv   48×46  großer Knopf (24×23 logisch) creme bzw. gelb, Sockel wie ui.knopf
//   ui.landkarte                           40×34  aufgefaltete Karte (drei Felder mit Falz), Wiese, Fluss, Weg,
//                                                 kleines Haus mit rotem Dach und eine große rote Stecknadel
//   ui.landkarte.abzeichen                 22×22  runder Grund für das Haus-Abzeichen (unterwegs: nach Hause)
//   ui.landkarte.pfote                     14×14  Pfötchen (Haustiere in einer Kachel der Landkarte)
//   ui.schloss, ui.schloss.auf             14×14  Vorhängeschloss zu bzw. offen (Knopfsymbol 7×7 logisch: Möbel fest
//                                                 bzw. verschiebbar; das geschlossene funkelt auch über einem Möbel,
//                                                 das sich nicht ziehen lässt)
import { Sprite, RAMPS, PAL } from '../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../tools/pixel/sheet.mjs';

const INK = 'ink';
const CREAM = { face: 'cream3', light: 'cream4', low: 'cream2', base: 'cream1', baseLow: 'stone2' };
const GELB = { face: 'fire4', light: 'yellow4', low: 'yellow3', base: 'yellow2', baseLow: 'yellow1' };

// Knopf w×h wie ui.knopf (ui.mjs), nur größer: ink-Rand, Sockel unten, Deckfläche mit Licht oben links
function knopf(w, h, { face, light, low, base, baseLow }, sockel = 6) {
  const s = new Sprite(w, h);
  s.rrect(0, 0, w, h, INK, 5);
  s.rrect(1, 1, w - 2, h - 2, base, 4);
  s.rect(3, h - 3, w - 6, 1, baseLow);
  const fh = h - 2 - sockel;
  s.rrect(1, 1, w - 2, fh, face, 4);
  s.rect(5, 2, w - 12, 1, light).rect(2, 5, 1, fh - 9, light).set(3, 3, light).set(4, 2, light);
  s.rect(4, fh, w - 8, 1, low).rect(w - 3, 5, 1, fh - 8, low);
  return s;
}

// Aufgefaltete Karte: drei Felder (Zickzack oben und unten), das mittlere im Schatten des Falzes
const MW = 40, MH = 34;
const FOLD = [1, 14, 26, 38];                     // Falzlinien (x)
const TOP = [5, 2, 5, 2], BOT = [31, 28, 31, 28];  // Kante oben/unten an den Falzlinien
function edge(arr, x) {
  for (let i = 0; i < 3; i++) {
    if (x <= FOLD[i + 1]) { const t = (x - FOLD[i]) / (FOLD[i + 1] - FOLD[i]); return arr[i] + (arr[i + 1] - arr[i]) * t; }
  }
  return arr[3];
}
const inMap = (x, y) => x >= FOLD[0] && x <= FOLD[3] && y >= Math.round(edge(TOP, x)) && y <= Math.round(edge(BOT, x));
const panel = (x) => (x < FOLD[1] ? 0 : x < FOLD[2] ? 1 : 2);

function landkarte() {
  // Inhalt flach malen (Papier, Wiesen, Fluss, Weg), dann zuschneiden, Falz schattieren, Umriss
  const c = new Sprite(MW, MH);
  c.rect(0, 0, MW, MH, 'cream3');
  c.ellipse(8, 10, 8, 6, 'grass3').ellipse(31, 25, 9, 7, 'grass3').ellipse(22, 8, 5, 4, 'grass3');
  c.ellipse(5, 27, 6, 5, 'grass3').ellipse(34, 9, 4, 3, 'grass3');
  c.ellipse(9, 10, 3, 2, 'grass2').ellipse(30, 26, 3, 2, 'grass2');
  // Fluss von oben links nach unten rechts, geschwungen
  for (let x = 0; x < MW; x++) {
    const y = 14 + Math.round(4.5 * Math.sin(x / 5.5)) + Math.round(x * 0.16);
    c.rect(x, y, 1, 3, 'water2');
    c.set(x, y, 'water3');
  }
  // Weg (rote Striche) vom Haus unten links zur Stecknadel oben rechts
  for (let i = 0; i <= 16; i++) {
    if (i % 3 === 2) continue;
    const t = i / 16, x = 12 + 17 * t, y = 24 - 4 * t - 9 * t * t;
    c.rect(Math.round(x), Math.round(y), 1, 1, 'red2');
  }
  const s = new Sprite(MW, MH);
  const dunkler = (col) => {
    if (col === PAL.cream3) return PAL.sand3;
    for (const r of [RAMPS.grass, RAMPS.water, RAMPS.red]) { const i = r.indexOf(col); if (i > 0) return r[i - 1]; }
    return col;
  };
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (!inMap(x, y)) continue;
    const col = c.get(x, y);
    s.set(x, y, panel(x) === 1 ? dunkler(col) : col);   // Falz im Schatten
  }
  s.outline(RAMPS.walnut[0]);
  // kleines Haus unten links (über dem Rand der Karte)
  s.part((p) => {
    p.rect(4, 25, 9, 6, 'cream3').rect(4, 25, 9, 1, 'birch1');
    p.rect(7, 27, 3, 4, 'wood2');
  }, RAMPS.walnut[0]);
  s.part((p) => {
    p.poly([[8.5, 18], [14, 24], [3, 24]], 'roof2');
    p.rect(3, 24, 12, 2, 'roof2');
    p.shadeShape('roof2', RAMPS.roof, { depth: 1, highlight: 1 });
  }, RAMPS.roof[0]);
  // rote Stecknadel oben rechts: Nadel, Kopf mit Glanz
  s.part((p) => p.rect(29, 9, 1, 7, 'steel2').set(29, 16, 'steel1'), null);
  s.part((p) => {
    p.circle(29, 6, 5, 'red2');
    p.shadeEllipse(29, 6, 5, 5, RAMPS.red);
    p.set(27, 4, 'white').set(28, 3, 'white').set(27, 3, 'red4');
  }, RAMPS.red[0]);
  // Schatten der Nadel rechts unten auf der Karte (Töne aus der Palette, eine Stufe dunkler)
  const tiefer = { [PAL.cream3]: PAL.sand3, [PAL.grass3]: PAL.grass2, [PAL.grass2]: PAL.grass1, [PAL.sand3]: PAL.sand2, [PAL.water2]: PAL.water1 };
  for (const [x, y] of [[35, 6], [35, 7], [34, 9], [33, 10], [32, 11], [30, 12], [31, 12], [30, 16], [30, 17]]) {
    const c = s.get(x, y);
    if (c && tiefer[c]) s.set(x, y, tiefer[c]);
  }
  return s;
}

// runder Grund für das Haus-Abzeichen: weiß mit dunklem Rand (das Haus zeichnet die Laufzeit darauf)
function abzeichen() {
  const s = new Sprite(22, 22);
  s.part((p) => {
    p.circle(10.5, 10.5, 10, 'cream3');
    p.shadeEllipse(10.5, 10.5, 10, 10, RAMPS.cream, { bands: 1 });
  }, INK);
  return s;
}

// Pfötchen: Ballen und drei Zehen, dunkles Braun mit hellem Rand (liest sich auf Himmel und Wiese)
function pfote() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.ellipse(7, 9.5, 3.5, 2.6, 'walnut2');
    p.circle(3, 5, 1.6, 'walnut2').circle(7, 3, 1.6, 'walnut2').circle(11, 5, 1.6, 'walnut2');
    p.set(6, 8, 'walnut3').set(2, 4, 'walnut3').set(6, 2, 'walnut3').set(10, 4, 'walnut3');
  }, 'cream4');
  return s;
}

// Vorhängeschloss: goldener Körper mit Schlüsselloch, Bügel aus Stahl; offen ist der Bügel hochgezogen und rechts frei
const SCHLOSS_LEGENDE = { k: INK, l: 'steel3', m: 'steel2', Y: 'gold3', y: 'gold2', G: 'gold1', o: 'walnut0' };
const KOERPER = [
  '.kkkkkkkkkkkk.',
  '.kYYYYYYYYYYk.',
  '.kYyyyooyyyGk.',
  '.kYyyyooyyyGk.',
  '.kYyyyooyyyGk.',
  '.kYyyyyyyyyGk.',
  '.kGGGGGGGGGGk.',
  '..kkkkkkkkkk..',
];
function schloss(offen) {
  const buegel = offen
    ? ['...kkkkkk.....', '..kllllllk....', '.klk....klk...', '.kmk....kmk...', '.kmk....kkk...', '.kmk..........']
    : ['..............', '....kkkkkk....', '...kllllllk...', '..klk....klk..', '..kmk....kmk..', '..kmk....kmk..'];
  return new Sprite(14, 14).ascii(buegel.concat(KOERPER), SCHLOSS_LEGENDE);
}

export function build() {
  const sheet = new SheetBuilder('ui_unterwegs');
  sheet.add('ui.knopf.gross', knopf(48, 46, CREAM));
  sheet.add('ui.knopf.gross.aktiv', knopf(48, 46, GELB));
  sheet.add('ui.landkarte', landkarte());
  sheet.add('ui.landkarte.abzeichen', abzeichen());
  sheet.add('ui.landkarte.pfote', pfote());
  sheet.add('ui.schloss', schloss(false));
  sheet.add('ui.schloss.auf', schloss(true));
  return sheet;
}

const sheet = build();
sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) {
  sheet.preview(undefined, { scale: 8, cols: 3, night: false });
  // Knopf mit Karte zusammen, wie im Spiel (Karte bei +2/+1 logisch = +4/+2 Sprite-px)
  const k = knopf(48, 46, CREAM), m = landkarte();
  k.blit(m, 4, 2);
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const f = join(tmpdir(), 'puppenstube-pixel', 'ui_unterwegs_knopf.png');
  k.toPNG(f, 8, PAL.sky2);
  console.log('Knopf', '→', f);
}
