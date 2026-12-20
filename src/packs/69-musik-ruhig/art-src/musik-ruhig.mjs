// HD-Grafik für das Pack „musik-ruhig“ (Musik-Knopf und Bildtafel), plan/04 §2.3, §8. Nur Bilder, kein Text.
// Start: node src/packs/69-musik-ruhig/art-src/musik-ruhig.mjs [--vorschau]   -> ../art/musik-ruhig.png + .json
//
// Frames (Pivot oben links (0, 0), der Code zeichnet mit A.spr(name, x + 4, y + 4) in die Kachel 48×44):
//   icon.musik-ruhig:note                   Knopf- und Reitersymbol, zwei Achtelnoten (14×14 = 7×7 logisch)
//   ui.musik-ruhig:aus                      Musik aus: Note mit rotem Strich (80×72 = 40×36 logisch)
//   ui.musik-ruhig:weiter                   nächstes Stück: grüner Pfeil mit Noten
//   ui.musik-ruhig:stueck.<id>              je Stück ein Bild: morgen (Sonnenaufgang), mittag (Haus in der Sonne),
//                                           garten (Blume), regentag (Regenwolke), abend (Abendhimmel), titel (Spieluhr),
//                                           schlaflied (schlafender Teddy), mond (Mond über dem Wald), sternlein
//                                           (Sterne), gutenacht (Bett mit Nachtlicht)
//   ui.musik-ruhig:radio(.an)               Radio wie im Haus, .an mit Noten
//   ui.musik-ruhig:vogel(.aus)              singendes Rotkehlchen, .aus schläft (mit rotem Strich)
//   ui.musik-ruhig:laut.1|2|3               Lautstärke: Lautsprecher und 1–3 volle Balken
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Sprite, RAMPS, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const W = 80, H = 72;
const SKY = RAMPS.sky, NIGHT = RAMPS.night, Y = RAMPS.yellow, GOLD = RAMPS.gold, OR = RAMPS.orange, RED = RAMPS.red;
const GRASS = RAMPS.grass, LEAF = RAMPS.leaf, WOOD = RAMPS.wood, WAL = RAMPS.walnut, CREAM = RAMPS.cream, LIL = RAMPS.lilac;
const PINK = RAMPS.pink, BLUE = RAMPS.blue, STEEL = RAMPS.steel, LAV = RAMPS.lavender, LAMP = RAMPS.lamp, PORC = RAMPS.porcelain;

const sheet = new SheetBuilder('musik-ruhig');
const seen = new Set();
// SheetBuilder kennt ':' im Namen; doppelt ist ein Fehler
function put(name, sprite, opts = {}) {
  if (seen.has(name)) throw new Error('doppelt: ' + name);
  seen.add(name);
  sheet.add(name, sprite, opts);
}

// ------------------------------------------------------------ Bausteine

/** Karte 80×72: Himmel in Bändern [[bis y, Farbe], …] (letztes Band bis unten), mit weichem Übergang (Dither). */
function karte(baender) {
  const s = new Sprite(W, H);
  let y0 = 0;
  for (const [bis, c] of baender) { s.rect(0, y0, W, Math.min(H, bis) - y0, c); y0 = bis; }
  for (let i = 1; i < baender.length; i++) s.dither(0, baender[i - 1][0] - 1, W, 2, baender[i][1], { phase: i % 2 });
  return s;
}
/** Runde Ecken (r 4) ausschneiden und 1 px Rand in rand */
function rahmen(s, rand) {
  const m = new Sprite(W, H);
  m.rrect(0, 0, W, H, '#000000', 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (m.get(x, y) === null) { s.px[y * W + x] = null; continue; }
    const kante = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => m.get(x + dx, y + dy) === null);
    if (kante) s.set(x, y, rand);
  }
  return s;
}
/** Kleiner Stern (Funkeln) */
const stern = (s, x, y, c = Y[4], n = 1) => s.sparkle(x, y, c, n, n > 1 ? Y[2] : null);
/** Achtelnote (Hals oben rechts) mit Kopf um (x, y); k = Größe 1..3 */
function note(s, x, y, ramp, k = 1) {
  s.part((p) => {
    p.ellipse(x, y, 2 * k + 0.5, 1.5 * k + 0.5, ramp[2]);
    p.rect(Math.round(x + 2 * k), Math.round(y - 7 * k), Math.max(1, k), Math.round(7 * k), ramp[2]);
    p.rect(Math.round(x + 2 * k), Math.round(y - 7 * k), Math.round(3 * k), Math.max(1, k), ramp[2]);
    p.set(Math.round(x - k), Math.round(y - k), ramp[4]);
  }, ramp);
}
/** Zwei Achtelnoten mit Balken (♫), linke untere Kopfmitte (x, y), Abstand d, Größe k */
function noten2(s, x, y, ramp, k = 2, d = 14) {
  s.part((p) => {
    for (const dx of [0, d]) {
      p.ellipse(x + dx, y, 2.5 * k, 2 * k, ramp[2]);
      p.rect(Math.round(x + dx + 2 * k), Math.round(y - 9 * k), k, Math.round(9 * k), ramp[2]);
    }
    p.poly([[x + 2 * k, y - 9 * k], [x + d + 3 * k, y - 10 * k], [x + d + 3 * k, y - 7.5 * k], [x + 2 * k, y - 6.5 * k]], ramp[2]);
    p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });
    p.set(Math.round(x - k), Math.round(y - k), ramp[4]).set(Math.round(x + d - k), Math.round(y - k), ramp[4]);
  }, ramp);
}
/** Roter Strich von links unten nach rechts oben (aus), mit hellem Rand */
function strich(s) {
  s.part((p) => p.thickLine(14, 60, 66, 12, 3, RED[2]), RED);
  s.line(13, 57, 63, 11, RED[3]);
}
/** Geschlossenes, schlafendes Auge: kleiner Bogen nach unten bei (x, y) */
function schlafauge(s, x, y, c = 'ink') { s.set(x, y, c).set(x + 1, y + 1, c).set(x + 2, y + 1, c).set(x + 3, y, c); }

// ------------------------------------------------------------ Symbol (14×14)

function iconNote() {
  const s = new Sprite(14, 14);
  noten2(s, 3.5, 10.5, LIL, 1, 7);
  return s;
}

// ------------------------------------------------------------ Kacheln

function aus() {
  const s = karte([[72, CREAM[2]]]);
  noten2(s, 24, 50, LAV, 3, 26);
  strich(s);
  return rahmen(s, CREAM[1]);
}

function weiter() {
  const s = karte([[72, CREAM[2]]]);
  note(s, 14, 26, LIL, 1);
  note(s, 22, 52, LIL, 1);
  s.part((p) => {
    p.poly([[24, 28], [46, 28], [46, 16], [68, 36], [46, 56], [46, 44], [24, 44]], GRASS[2]);
    p.shadeShape(GRASS[2], GRASS, { depth: 2, highlight: 1 });
    p.rect(26, 29, 18, 1, GRASS[4]);
  }, GRASS);
  return rahmen(s, CREAM[1]);
}

function morgen() {
  const s = karte([[22, SKY[2]], [40, SKY[3]], [72, LAMP[3]]]);
  // Strahlen hinter der aufgehenden Sonne
  for (const [dx, dy] of [[-22, -6], [-16, -17], [-5, -23], [6, -23], [17, -17], [23, -6]]) s.thickLine(40 + dx * 0.62, 48 + dy * 0.62, 40 + dx, 48 + dy, 1, OR[3]);
  s.part((p) => p.shadeEllipse(40, 48, 14, 14, Y, { bands: 1.2 }), OR);
  // Hügel
  s.part((p) => {
    p.ellipse(18, 78, 34, 22, GRASS[2]);
    p.ellipse(64, 80, 30, 22, GRASS[2]);
    p.shadeShape(GRASS[2], GRASS, { depth: 1, highlight: 2 });
  }, GRASS);
  stern(s, 22, 62, 'white', 1); stern(s, 56, 64, 'white', 1);
  s.rect(10, 64, 2, 2, PINK[2]).rect(68, 66, 2, 2, Y[2]).rect(46, 68, 2, 2, PINK[3]);
  return rahmen(s, SKY[0]);
}

function mittag() {
  const s = karte([[30, SKY[1]], [56, SKY[2]], [72, GRASS[2]]]);
  s.rect(0, 58, W, 14, GRASS[2]).rect(0, 58, W, 1, GRASS[3]);
  // Sonne hoch oben
  for (let a = 0; a < 8; a++) { const w = (a * Math.PI) / 4; s.thickLine(62 + Math.cos(w) * 11, 16 + Math.sin(w) * 11, 62 + Math.cos(w) * 14, 16 + Math.sin(w) * 14, 1, Y[3]); }
  s.part((p) => p.shadeEllipse(62, 16, 8, 8, Y), GOLD);
  // Haus
  s.box(20, 34, 32, 26, RAMPS.sand, { r: 0 });
  s.part((p) => {
    p.poly([[15, 36], [36, 15], [57, 36]], RAMPS.roof[2]);
    p.shadeShape(RAMPS.roof[2], RAMPS.roof, { depth: 2, highlight: 1 });
  }, RAMPS.roof);
  s.box(26, 42, 9, 9, RAMPS.glass, { r: 0 }); s.rect(30, 42, 1, 9, RAMPS.glass[0]).rect(26, 46, 9, 1, RAMPS.glass[0]);
  s.rect(27, 43, 3, 3, LAMP[3]);
  s.box(39, 44, 9, 16, WOOD, { r: 1 }); s.set(46, 52, GOLD[3]);
  // Blümchen
  s.rect(10, 62, 2, 2, PINK[2]).rect(64, 64, 2, 2, Y[2]).rect(70, 61, 2, 2, PINK[3]);
  return rahmen(s, SKY[0]);
}

function garten() {
  const s = karte([[44, SKY[3]], [72, GRASS[2]]]);
  s.rect(0, 46, W, 26, GRASS[2]).rect(0, 46, W, 1, GRASS[3]);
  for (let x = 3; x < W; x += 7) s.rect(x, 50 + (x % 3) * 4, 1, 3, GRASS[1]);
  // Stängel und Blätter
  s.part((p) => {
    p.thickLine(40, 66, 40, 34, 1, LEAF[2]);
    p.ellipse(31, 54, 7, 3, LEAF[3]);
    p.ellipse(49, 48, 7, 3, LEAF[3]);
    p.shadeShape(LEAF[3], LEAF, { depth: 1, highlight: 1 });
  }, LEAF);
  // Blüte
  s.part((p) => {
    for (let a = 0; a < 6; a++) { const w = (a * Math.PI) / 3 - Math.PI / 2; p.ellipse(40 + Math.cos(w) * 9, 24 + Math.sin(w) * 9, 6, 6, PINK[2]); }
    p.shadeShape(PINK[2], PINK, { depth: 1, highlight: 1 });
  }, PINK);
  s.part((p) => p.shadeEllipse(40, 24, 5, 5, Y), OR);
  // kleine Blumen
  for (const [x, y, r] of [[12, 58, PINK], [66, 60, Y], [22, 66, LIL]]) { s.rect(x, y + 2, 1, 5, LEAF[1]); s.part((p) => p.circle(x, y, 2, r[2]), r); s.set(x, y, Y[3]); }
  // Schmetterling
  s.part((p) => { p.ellipse(63, 20, 3, 4, BLUE[3]); p.ellipse(70, 20, 3, 4, BLUE[3]); p.rect(66, 17, 1, 7, BLUE[0]); }, BLUE);
  return rahmen(s, SKY[0]);
}

function regentag() {
  const s = karte([[40, PORC[1]], [72, RAMPS.glass[3]]]);
  // Tropfen
  const drops = [[18, 48], [30, 58], [42, 50], [54, 60], [64, 48], [24, 68], [48, 68]];
  for (const [x, y] of drops) s.part((p) => { p.ellipse(x, y, 2, 2.5, BLUE[2]); p.poly([[x - 2, y - 1], [x, y - 6], [x + 2, y - 1]], BLUE[2]); p.set(x - 1, y - 1, BLUE[4]); }, BLUE);
  // Wolke mit freundlichem Gesicht
  s.part((p) => {
    p.ellipse(26, 30, 12, 10, PORC[3]);
    p.ellipse(42, 22, 15, 13, PORC[3]);
    p.ellipse(57, 30, 12, 10, PORC[3]);
    p.rect(18, 30, 44, 10, PORC[3]);
    p.shadeShape(PORC[3], PORC, { depth: 2, highlight: 1 });
  }, STEEL);
  schlafauge(s, 34, 28); schlafauge(s, 46, 28);
  s.rect(29, 31, 3, 2, RAMPS.coral[3]).rect(50, 31, 3, 2, RAMPS.coral[3]);
  s.rect(39, 33, 4, 1, 'ink');
  return rahmen(s, STEEL[1]);
}

function abend() {
  const s = karte([[18, LIL[3]], [34, PINK[3]], [72, OR[3]]]);
  stern(s, 12, 8, Y[4], 1); stern(s, 26, 14, 'white', 1); stern(s, 64, 10, Y[4], 1);
  // die Sonne geht hinter den Hügeln unter
  s.part((p) => p.shadeEllipse(32, 54, 15, 15, RED.slice(0, 2).concat([OR[2], OR[3], Y[3]]), { bands: 1.1 }), RED);
  s.part((p) => {
    p.ellipse(14, 80, 36, 22, LEAF[1]);
    p.ellipse(66, 78, 30, 24, LEAF[1]);
    p.shadeShape(LEAF[1], LEAF, { depth: 1, highlight: 1 });
  }, LEAF);
  // Häuschen mit Licht rechts auf dem Hügel
  s.box(58, 46, 13, 11, RAMPS.sand, { r: 0 });
  s.part((p) => p.poly([[55, 47], [64.5, 38], [74, 47]], RAMPS.roof[1]), RAMPS.roof);
  s.rect(61, 49, 4, 3, LAMP[2]).set(61, 49, LAMP[4]);
  return rahmen(s, LIL[1]);
}

function spieluhr() {
  const s = karte([[72, LAV[3]]]);
  // Deckel offen (hinten), mit Spiegel
  s.part((p) => {
    p.poly([[16, 40], [56, 40], [60, 18], [20, 18]], WOOD[1]);
    p.poly([[21, 37], [52, 37], [55, 21], [24, 21]], RAMPS.glass[3]);
    p.set(26, 23, 'white').set(27, 24, 'white');
  }, WOOD);
  // Kasten
  s.part((p) => {
    p.box(12, 40, 48, 22, WOOD, { r: 1 });
    p.rect(16, 46, 40, 2, GOLD[2]).rect(16, 46, 40, 1, GOLD[3]);
    p.rect(14, 60, 6, 3, WOOD[1]).rect(52, 60, 6, 3, WOOD[1]);
  }, WOOD);
  s.part((p) => p.shadeEllipse(36, 54, 4, 3, PINK), PINK);       // Herz-Knauf (rund)
  // Kurbel rechts
  s.part((p) => { p.rect(60, 50, 8, 2, GOLD[2]); p.rect(67, 44, 2, 8, GOLD[2]); p.ellipse(68, 43, 2.5, 2.5, GOLD[3]); }, GOLD);
  note(s, 62, 30, LIL, 1);
  note(s, 70, 20, PINK, 1);
  stern(s, 10, 12, 'white', 1); stern(s, 68, 8, Y[4], 1);
  return rahmen(s, LAV[1]);
}

/** Nachtkarte: Himmel dunkel → etwas heller, ein paar Sterne */
function nachtKarte(sterne = [[10, 10], [66, 8], [72, 26], [16, 30], [52, 14]]) {
  const s = karte([[30, NIGHT[1]], [72, NIGHT[2]]]);
  for (const [x, y] of sterne) stern(s, x, y, Y[4], 1);
  return s;
}

function schlaflied() {
  const s = nachtKarte([[10, 10], [68, 10], [72, 30], [8, 34]]);
  // Kissen
  s.part((p) => { p.rrect(10, 52, 60, 16, CREAM[3], 3); p.shadeShape(CREAM[3], CREAM, { depth: 2, highlight: 1 }); }, CREAM);
  // Teddy-Kopf
  s.part((p) => {
    p.circle(24, 24, 7, WOOD[2]); p.circle(56, 24, 7, WOOD[2]);
    p.ellipse(40, 40, 20, 17, WOOD[2]);
    p.shadeShape(WOOD[2], WOOD, { depth: 2, highlight: 1 });
    p.circle(24, 24, 3.5, WOOD[3]); p.circle(56, 24, 3.5, WOOD[3]);
  }, WOOD);
  s.part((p) => { p.ellipse(40, 47, 9, 6, RAMPS.birch[3]); p.ellipse(40, 44, 3, 2, WAL[0]); p.set(39, 43, WAL[3]); }, WOOD);
  schlafauge(s, 29, 36); schlafauge(s, 48, 36);
  s.rect(26, 41, 4, 2, RAMPS.coral[3]).rect(51, 41, 4, 2, RAMPS.coral[3]);
  s.rect(38, 50, 1, 1, 'ink').rect(39, 51, 3, 1, 'ink').rect(42, 50, 1, 1, 'ink');
  return rahmen(s, NIGHT[0]);
}

function mond() {
  const s = nachtKarte([[64, 8], [70, 22], [52, 6], [8, 52], [60, 34]]);
  // Mondsichel mit schlafendem Gesicht
  const m = new Sprite(W, H);
  m.circle(34, 30, 19, Y[2]);
  m.circle(45, 23, 16, null);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - 45, y - 23) <= 16.2) m.px[y * W + x] = null;
  m.shadeShape(Y[2], Y, { depth: 2, highlight: 1 });
  m.outline(GOLD[1]);
  s.blit(m);
  schlafauge(s, 22, 32, GOLD[0]);
  s.rect(20, 36, 3, 2, RAMPS.coral[3]);
  // Wald unten
  s.part((p) => {
    for (const [x, h] of [[8, 20], [20, 26], [33, 18], [46, 24], [58, 20], [71, 26]]) p.poly([[x - 7, 72], [x, 72 - h], [x + 7, 72]], LEAF[0]);
    p.rect(0, 68, W, 4, LEAF[0]);
    p.shadeShape(LEAF[0], [NIGHT[0], NIGHT[0], LEAF[0], LEAF[1], LEAF[2]], { depth: 0, highlight: 1 });
  }, NIGHT);
  return rahmen(s, NIGHT[0]);
}

function sternlein() {
  const s = nachtKarte([[8, 8], [70, 10], [12, 60], [70, 62], [30, 66], [58, 6], [6, 34], [74, 40]]);
  // großer Stern mit Gesicht
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const w = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 9 : 21;
    pts.push([40 + Math.cos(w) * r, 38 + Math.sin(w) * r]);
  }
  s.part((p) => { p.poly(pts, Y[2]); p.shadeShape(Y[2], Y, { depth: 2, highlight: 1 }); }, GOLD);
  s.eye(34, 36, { w: 2, h: 3 }); s.eye(44, 36, { w: 2, h: 3 });
  s.rect(38, 42, 4, 1, 'ink').set(37, 41, 'ink').set(42, 41, 'ink');
  s.rect(31, 41, 3, 2, RAMPS.coral[3]).rect(47, 41, 3, 2, RAMPS.coral[3]);
  // kleine Sterne
  for (const [x, y] of [[16, 18], [64, 20], [20, 50], [60, 54]]) s.part((p) => { p.rect(x - 1, y - 3, 3, 7, Y[3]); p.rect(x - 3, y - 1, 7, 3, Y[3]); }, GOLD);
  return rahmen(s, NIGHT[0]);
}

function gutenacht() {
  const s = nachtKarte([[14, 10], [44, 8], [30, 20]]);
  // Nachtlicht rechts: Fuß, Schirm, warmer Kranz
  for (const [x, y] of [[58, 26], [74, 26], [56, 34], [76, 34], [60, 20], [72, 20]]) s.set(x, y, LAMP[3]);
  s.part((p) => {
    p.rect(64, 40, 4, 22, WOOD[2]); p.rect(60, 60, 12, 3, WOOD[2]);
    p.poly([[59, 40], [73, 40], [70, 26], [62, 26]], LAMP[2]);
    p.shadeShape(LAMP[2], LAMP, { depth: 1, highlight: 2 });
  }, WOOD);
  // Bett: Kopfteil, Fußteil, Matratze, Kissen, Decke
  s.part((p) => { p.box(4, 30, 8, 36, WOOD, { r: 1 }); p.box(48, 46, 6, 20, WOOD, { r: 1 }); }, WOOD);
  s.part((p) => { p.rect(10, 52, 40, 8, CREAM[2]); p.rrect(12, 40, 16, 12, CREAM[3], 3); p.shadeShape(CREAM[3], CREAM, { depth: 1, highlight: 1 }); }, CREAM);
  s.part((p) => {
    p.rrect(24, 44, 26, 16, BLUE[2], 2);
    p.shadeShape(BLUE[2], BLUE, { depth: 2, highlight: 1 });
    p.rect(25, 45, 24, 2, BLUE[4]);
    for (let x = 28; x < 48; x += 6) p.rect(x, 50, 2, 2, Y[3]);
    for (let x = 31; x < 48; x += 6) p.rect(x, 55, 2, 2, PINK[3]);
  }, BLUE);
  s.rect(4, 64, 50, 2, WOOD[1]);
  return rahmen(s, NIGHT[0]);
}

function radio(an) {
  const s = karte([[52, CREAM[2]], [72, WOOD[3]]]);
  s.rect(0, 58, W, 14, WOOD[3]).rect(0, 58, W, 1, WOOD[4]).rect(0, 66, W, 1, WOOD[2]);
  // Antenne
  s.part((p) => { p.thickLine(52, 26, 62, 8, 0.6, STEEL[2]); p.circle(62, 8, 2, STEEL[3]); }, STEEL);
  // Gehäuse
  s.box(12, 24, 54, 36, OR, { r: 3, light: 2, dark: 2 });
  s.part((p) => {                                   // Lautsprecher
    p.circle(28, 42, 10, WAL[2]);
    for (let y = 35; y <= 49; y += 3) for (let x = 21 + ((y / 3) % 2); x <= 35; x += 3) if (Math.hypot(x - 28, y - 42) < 9) p.set(x, y, WAL[1]);
  }, WAL);
  s.box(42, 32, 18, 9, an ? LAMP : CREAM, { r: 1 });                     // Skala
  s.rect(50, 33, 1, 7, RED[2]);
  s.part((p) => { p.circle(46, 50, 3, WAL[2]); p.circle(56, 50, 3, WAL[2]); p.set(45, 49, WAL[3]).set(55, 49, WAL[3]); }, WAL);
  s.rect(16, 60, 6, 3, WAL[1]).rect(56, 60, 6, 3, WAL[1]);
  if (an) { note(s, 14, 16, LIL, 1); note(s, 30, 12, PINK, 1); note(s, 72, 28, BLUE, 1); }
  return rahmen(s, CREAM[1]);
}

function vogel(singt) {
  const s = karte([[40, SKY[3]], [72, SKY[4]]]);
  // Ast
  s.part((p) => { p.thickLine(2, 58, 78, 52, 2, WOOD[2]); p.ellipse(68, 48, 5, 2.5, LEAF[3]); p.ellipse(12, 54, 5, 2.5, LEAF[3]); }, WOOD);
  // Rotkehlchen (schaut nach rechts): Schwanz, Körper und Kopf braun, Gesicht und Brust orange, Flügel, Bauch
  s.part((p) => {
    p.poly([[24, 42], [8, 33], [11, 45]], WAL[2]);
    p.ellipse(33, 41, 13, 10, WAL[3]);
    p.circle(46, 28, 9, WAL[3]);
    p.shadeShape(WAL[3], WAL, { depth: 2, highlight: 1 });
  }, WAL);
  s.part((p) => { p.ellipse(48, 37, 7, 10, OR[2]); p.shadeShape(OR[2], OR, { depth: 1, highlight: 1 }); }, OR);
  s.part((p) => { p.ellipse(27, 40, 7, 4, WAL[1]); p.rect(21, 40, 8, 1, WAL[2]); }, WAL);
  s.rect(38, 47, 7, 2, CREAM[3]);                                   // heller Bauch
  s.rect(34, 51, 1, 5, OR[0]).rect(40, 51, 1, 5, OR[0]);            // Beine
  if (singt) {
    s.part((p) => { p.poly([[54, 26], [62, 22], [55, 29]], GOLD[2]); p.poly([[54, 30], [61, 32], [54, 32]], GOLD[2]); }, GOLD);
    s.eye(49, 24, { w: 2, h: 3 });
    note(s, 66, 14, LIL, 1); note(s, 73, 32, PINK, 1);
  } else {
    s.part((p) => p.poly([[54, 27], [61, 29], [54, 31]], GOLD[2]), GOLD);
    schlafauge(s, 47, 25);
  }
  if (!singt) strich(s);
  return rahmen(s, SKY[0]);
}

function laut(n) {
  const s = karte([[72, CREAM[2]]]);
  // Lautsprecher
  s.part((p) => { p.rect(8, 30, 8, 12, STEEL[2]); p.poly([[15, 30], [26, 20], [26, 52], [15, 42]], STEEL[2]); p.shadeShape(STEEL[2], STEEL, { depth: 1, highlight: 1 }); }, STEEL);
  // Balken
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 14, h = 16 + i * 14, y = 60 - h, voll = i < n;
    const r = voll ? [LIL, GRASS, OR][i] : CREAM;
    s.box(x, y, 11, h, voll ? r : [CREAM[1], CREAM[1], CREAM[3], CREAM[4], CREAM[4]], { r: 1 });
  }
  return rahmen(s, CREAM[1]);
}

// ------------------------------------------------------------ Blatt

const O = { pivot: { x: 0, y: 0 } };
put('icon.musik-ruhig:note', iconNote());
put('ui.musik-ruhig:aus', aus(), O);
put('ui.musik-ruhig:weiter', weiter(), O);
const STUECK = { morgen, mittag, garten, regentag, abend, titel: spieluhr, schlaflied, mond, sternlein, gutenacht };
for (const [id, fn] of Object.entries(STUECK)) put('ui.musik-ruhig:stueck.' + id, fn(), O);
put('ui.musik-ruhig:radio', radio(false), O);
put('ui.musik-ruhig:radio.an', radio(true), O);
put('ui.musik-ruhig:vogel', vogel(true), O);
put('ui.musik-ruhig:vogel.aus', vogel(false), O);
for (const n of [1, 2, 3]) put('ui.musik-ruhig:laut.' + n, laut(n), O);

sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) {   // Prüfbogen (nicht nach art/)
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const list = sheet.items.filter((i) => i.name.startsWith('ui.')).map((i) => i.sprite);
  console.log('Vorschau: ' + contactSheet(join(dir, 'musik-ruhig-kacheln.png'), list, { scale: 3, cols: 5, floor: false, bg: '#f6ecdf' }));
  console.log('Vorschau: ' + contactSheet(join(dir, 'musik-ruhig-symbol.png'), [sheet.items[0].sprite], { scale: 8, cols: 1, night: true }));
}
