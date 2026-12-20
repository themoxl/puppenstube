// Oberfläche (plan/04 §8): Knöpfe, Reiter, Knopfsymbole, Ortssymbol, Landkarte, Anzeige, Bildtafel, Kacheln,
// Blase, Seitenpunkte, Preise. Herkunft: src/core/62-ui-zeichnen.js (uiButton 16×17, UI_ICONS 7×7, HOUSE_ICON,
// MAP_ICON, needMeter, panelBox, tileBox, tabButton, pageDots, priceBadge) und die Blase aus 40-art.js.
// Start: node src/core-art/art-src/ui.mjs [--vorschau]
//
// Frames → Herkunft (Größe in Sprite-px = 2× logisch)
//   ui.knopf, ui.knopf.aktiv, ui.knopf.gedrueckt   uiButton 16×17 → 32×34 (Symbol logisch bei +5/+4)
//   ui.reiter, ui.reiter.aktiv                     tabButton (flacher Sockel)
//   ui.sound … ui.down                             UI_ICONS (einfarbig ink) 14×14
//   ui.ort.haus(.gross), ui.karte(.gross)          HOUSE_ICON / MAP_ICON 14×14 bzw. 28×28 (Landkarte, bigIcon)
//   ui.meter, ui.meter.rahmen                      needMeter: Kasten 11×11 → 22×22, Balken 11×3 → 22×6 (9-Slice)
//   ui.panel, ui.kachel, ui.blase                  panelBox, tileBox, Gedankenblase: 9-Slices (Slice mit center)
//   ui.blase.zipfel                                Zipfel unter der Blase
//   ui.punkt, ui.punkt.aktiv                       pageDots 2×2 → 4×4
//   ui.preis.1 … ui.preis.5, ui.preis.sack, ui.preis.truhe   priceBadge (Münzen, Säckchen ab 10, Truhe ab 100)
import { writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Sprite, RAMPS } from '../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../tools/pixel/sheet.mjs';
import { epx, roles } from './symbole.mjs';

const INK = 'ink';

// Knopf 32×34: ink-Rand (abgerundet), Deckfläche mit Lichtkante oben links, darunter der Sockel (Tiefe)
function knopf({ face, light, low, base, baseLow }, { pressed = false, sockel = 5 } = {}) {
  const s = new Sprite(32, 34);
  s.rrect(0, 0, 32, 34, INK, 4);
  s.rrect(1, 1, 30, 32, base, 3);
  s.rect(2, 31, 28, 1, baseLow);
  const top = pressed ? 1 + sockel - 2 : 1, h = 32 - sockel - (pressed ? sockel - 2 : 0);
  if (pressed) s.rect(2, 1, 28, top - 1, baseLow);
  s.rrect(1, top, 30, h, face, 3);
  s.rect(4, top + 1, 23, 1, light).rect(2, top + 3, 1, h - 7, light).set(3, top + 2, light);
  s.rect(3, top + h - 1, 26, 1, low).rect(29, top + 3, 1, h - 6, low);
  return s;
}
const CREAM = { face: 'cream3', light: 'cream4', low: 'cream2', base: 'cream1', baseLow: 'stone2' };
const GELB = { face: 'fire4', light: 'yellow4', low: 'yellow3', base: 'yellow2', baseLow: 'yellow1' };

// Knopfsymbole aus 62-ui-zeichnen.js (UI_ICONS), mit EPX geglättet verdoppelt, einfarbig ink
const UI_ICONS = {
  sound: ['..k....', '.kk..k.', 'kkk.k..', 'kkk.k.k', 'kkk.k..', '.kk..k.', '..k....'],
  mute: ['..k....', '.kk....', 'kkk.k.k', 'kkk..k.', 'kkk.k.k', '.kk....', '..k....'],
  sun: ['k..k..k', '.k.k.k.', '..kkk..', 'kkkkkkk', '..kkk..', '.k.k.k.', 'k..k..k'],
  moon: ['..kkk..', '.kk....', 'kk.....', 'kk.....', 'kk.....', '.kk....', '..kkk..'],
  full: ['kkk.kkk', 'k.....k', 'k.....k', '.......', 'k.....k', 'k.....k', 'kkk.kkk'],
  gear: ['..k.k..', '.kkkkk.', 'kkk.kkk', 'kk...kk', 'kkk.kkk', '.kkkkk.', '..k.k..'],
  house: ['...k...', '..kkk..', '.kkkkk.', 'kkkkkkk', '.k...k.', '.k.k.k.', '.kkkkk.'],
  back: ['...k...', '..kk...', '.kkkkkk', 'kkkkkkk', '.kkkkkk', '..kk...', '...k...'],
  prev: ['....k..', '...kk..', '..kkk..', '.kkkk..', '..kkk..', '...kk..', '....k..'],
  next: ['..k....', '..kk...', '..kkk..', '..kkkk.', '..kkk..', '..kk...', '..k....'],
  family: ['.kk.kk.', 'kkkkkkk', 'kkkkkkk', '.kk.kk.', '..k.k..', '.kkkkk.', 'kk.k.kk'],
  eye: ['.......', '..kkk..', '.k...k.', 'k.kkk.k', '.k...k.', '..kkk..', '.......'],
  journey: ['.kkk...', 'kk.kk..', 'k...k..', '.kkk...', '..k.k..', '...kkk.', '..kkkkk'],
  director: ['kkkkkkk', 'k.k.k.k', 'kkkkkkk', 'k.....k', 'k..k..k', 'k.kkk.k', 'kkkkkkk'],
  check: ['......k', '.....kk', '....kk.', 'k..kk..', 'kkkk...', '.kk....', '.......'],
  zoomIn: ['.kkk...', 'k.k.k..', 'kkkkk..', 'k.k.k..', '.kkk...', '....kk.', '.....kk'],
  zoomOut: ['.kkk...', 'k...k..', 'kkkkk..', 'k...k..', '.kkk...', '....kk.', '.....kk'],
  skip: ['k.....k', '.k...k.', '..k.k..', '...k...', '..k.k..', '.k...k.', 'k.....k'],
  undo: ['..k....', '.kk....', 'kkkkkk.', '.kk...k', '..k...k', '.....k.', '..kkk..'],
  guideHand: ['..kk...', '..kk...', '..kk...', 'k.kkkk.', 'kkkkkkk', '.kkkkk.', '..kkk..'],
  down: ['.......', 'kkkkkkk', '.kkkkk.', '..kkk..', '...k...', '.......', '.......'],
  arbeit: ['..kkk..', '.k...k.', 'kkkkkkk', 'k.....k', 'kkkkkkk', 'k.....k', 'kkkkkkk'],
};
// Sonne, Mond, Lautsprecher, Familie, Reise, Regie und Auge fein nachgezeichnet (die verdoppelte 7×7-Karte ist zu grob)
const FEIN = {
  arbeit: [
    '....kkkkkk....', '...kk....kk...', '...kk....kk...', '.kkkkkkkkkkkk.',
    'kkkkkkkkkkkkkk', 'kk..........kk', 'kk....kk....kk', 'kkkkkkkkkkkkkk',
    'kk....kk....kk', 'kk..........kk', 'kk..........kk', 'kk..........kk',
    'kkkkkkkkkkkkkk', '.kkkkkkkkkkkk.',
  ],
  sound: [
    '..............', '......k.......', '.....kk...k...', '....kkk....k..', 'kkkkkkk.k...k.', 'kkkkkkk..k..k.',
    'kkkkkkk..k..k.', 'kkkkkkk..k..k.', 'kkkkkkk..k..k.', 'kkkkkkk.k...k.', '....kkk....k..', '.....kk...k...',
    '......k.......', '..............'],
  mute: [
    '..............', '......k.......', '.....kk.......', '....kkk.......', 'kkkkkkk.kk..kk', 'kkkkkkk..kkkk.',
    'kkkkkkk...kk..', 'kkkkkkk...kk..', 'kkkkkkk..kkkk.', 'kkkkkkk.kk..kk', '....kkk.......', '.....kk.......',
    '......k.......', '..............'],
  sun: [
    '......kk......', '......kk......', '.kk...kk...kk.', '.kkk......kkk.', '..k..kkkk..k..', '....kkkkkk....',
    'kkk.kkkkkk.kkk', 'kkk.kkkkkk.kkk', '....kkkkkk....', '..k..kkkk..k..', '.kkk......kkk.', '.kk...kk...kk.',
    '......kk......', '......kk......'],
  moon: [
    '.....kkkk.....', '...kkkk.......', '..kkk.........', '.kkk..........', '.kkk..........', 'kkk...........',
    'kkk...........', 'kkk...........', 'kkk...........', '.kkk.......k..', '.kkkk.....kk..', '..kkkkk.kkkk..',
    '...kkkkkkkk...', '.....kkkk.....'],
  family: [
    '..kk......kk..', '.kkkk....kkkk.', '.kkkk....kkkk.', '..kk......kk..', '.kkkk....kkkk.',
    'kkkkkk..kkkkkk', 'kkkkkk..kkkkkk', 'kkkkkk..kkkkkk', '.kkk..kk..kkk.', '.kkk.kkkk.kkk.',
    '.....kkkk.....', '....kkkkkk....', '....kk..kk....', '....kk..kk....'],
  journey: [
    '..kkk.........', '.kkkkk........', 'kk...kk.......', 'kk...kk.......', '.kkkkk........',
    '..kkk.........', '...k.....kk...', '........kkkk..', '...kk...k..k..', '.....kk.k..k..',
    '.......kk..k..', '..........kk..', '.........kkkk.', '........kkkkkk'],
  // Auge (hd-10, Reise-Kachel ANSCHAUEN): mandelförmiges Lid, runde Iris mit Lichtpunkt
  eye: [
    '..............', '..............', '..............', '....kkkkkk....', '..kk.kkkk.kk..',
    '.k..kkkkkk..k.', 'k...kk.kkk...k', 'k...kkkkkk...k', '.k..kkkkkk..k.', '..kk.kkkk.kk..',
    '....kkkkkk....', '..............', '..............', '..............'],
  director: [
    '..............', '..kkkkkkkkkk..', '.k..kk..kk..k.', '.kkkkkkkkkkkk.', '.kkkkkkkkkkkk.',
    '.k..........k.', '.k..........k.', '.k....kk....k.', '.k....kkkk..k.', '.k....kkkk..k.',
    '.k....kk....k.', '.k..........k.', '.kkkkkkkkkkkk.', '..............'],
};

// Ortssymbol und Landkarte (mehrfarbig, 03 §5.15)
const HOUSE = { rows: ['...r...', '..rrr..', '.rrrrr.', 'rrrrrrr', '.wwwww.', '.wkwbw.', '.wkwww.'],
  legend: { r: RAMPS.roof, w: RAMPS.sand, k: 'walnut1', b: 'glass2' } };
const MAP = { rows: ['gg.r.gg', 'g.rrr.g', 'gg.r.bb', 'ggg.bbb', 'gbbbbgg', 'bbbgggg', 'bbggggg'],
  legend: { g: RAMPS.grass, b: RAMPS.water, r: RAMPS.red } };

// Kasten mit ink-Rand und Licht oben links (Anzeige, Bildtafel, Blase)
function kasten(w, h, face, light, low, r) {
  const s = new Sprite(w, h);
  s.rrect(0, 0, w, h, INK, r);
  s.rrect(1, 1, w - 2, h - 2, face, r - 1);
  s.rect(r, 1, w - 2 * r, 1, light).rect(1, r, 1, h - 2 * r, light);
  s.rect(r, h - 2, w - 2 * r, 1, low).rect(w - 2, r, 1, h - 2 * r, low);
  return s;
}

function kachel() {
  const s = new Sprite(12, 12);
  s.rrect(0, 0, 12, 12, 'cream2', 2);
  s.rect(2, 0, 8, 1, 'cream3').rect(0, 2, 1, 8, 'cream3');
  s.rect(1, 10, 10, 1, 'cream1').rect(2, 11, 8, 1, 'stone3');
  return s;
}

function zipfel() {
  const s = new Sprite(10, 8);
  s.part((p) => p.poly([[1, 0], [8, 0], [2, 7]], 'cream3'), INK);
  for (let x = 0; x < 10; x++) if (s.get(x, 0) !== null) s.set(x, 0, 'cream3');
  s.set(0, 0, INK).set(9, 0, INK);
  return s;
}

function meterRahmen() {
  const s = new Sprite(22, 6);
  s.rrect(0, 0, 22, 6, INK, 1);
  s.rect(1, 1, 20, 4, 'charcoal2').rect(1, 1, 20, 1, 'charcoal1');
  return s;
}

function punkt(c, light, dark) {
  const s = new Sprite(4, 4);
  s.rect(1, 0, 2, 4, c).rect(0, 1, 4, 2, c);
  s.set(1, 1, light).set(2, 2, dark);
  return s;
}

// Münzstapel: k Münzen 14×4, je 2 px versetzt, ink-Rand; unten rechts verankert (wie priceBadge)
function preis(k) {
  const h = 2 * k + 8, s = new Sprite(18, h);
  s.rrect(0, 0, 18, h, INK, 2);
  s.rect(1, 1, 16, h - 2, 'gold1');
  for (let i = 0; i < k; i++) {
    const y = h - 7 - 2 * i;
    s.rrect(2, y, 14, 4, 'gold2', 1);
    s.rect(3, y, 12, 1, 'gold3').set(3, y, 'gold4').set(4, y, 'gold4');
    s.rect(3, y + 3, 12, 1, i % 2 ? 'gold0' : 'gold1');
  }
  return s;
}

function sack() {
  const s = new Sprite(18, 18);
  s.part((p) => {
    p.ellipse(9, 11, 8, 6.5, 'walnut3');
    p.rect(6, 2, 6, 4, 'walnut3');
    p.shadeShape('walnut3', RAMPS.walnut, { depth: 2, highlight: 1 });
    p.rect(5, 5, 8, 2, 'gold2').rect(5, 5, 8, 1, 'gold3');
    p.rect(7, 10, 4, 3, 'gold2').set(7, 10, 'gold4');
  }, INK);
  return s;
}

function truhe() {
  const s = new Sprite(26, 20);
  s.part((p) => {
    p.rrect(1, 1, 24, 8, 'wood2', 3);
    p.rect(1, 9, 24, 10, 'wood2');
    p.shadeShape('wood2', RAMPS.wood, { depth: 2, highlight: 1 });
    p.rect(1, 8, 24, 2, 'gold2').rect(1, 8, 24, 1, 'gold3');
    p.rect(11, 7, 4, 6, 'gold2').rect(12, 9, 2, 2, 'walnut0').set(11, 7, 'gold4');
    p.rect(4, 1, 2, 18, 'wood1').rect(20, 1, 2, 18, 'wood1');
  }, INK);
  return s;
}

// 9-Slices: name → center {x, y, w, h} (Sprite-px). sheet.mjs kennt kein center; es wird nach dem Schreiben ergänzt.
const NINE = {
  'ui.panel': { x: 5, y: 5, w: 6, h: 6 },
  'ui.kachel': { x: 4, y: 4, w: 4, h: 4 },
  'ui.blase': { x: 5, y: 5, w: 6, h: 6 },
  'ui.meter.rahmen': { x: 2, y: 2, w: 18, h: 2 },
};

export function build() {
  const sheet = new SheetBuilder('ui');
  sheet.add('ui.knopf', knopf(CREAM));
  sheet.add('ui.knopf.aktiv', knopf(GELB));
  sheet.add('ui.knopf.gedrueckt', knopf(CREAM, { pressed: true }));
  sheet.add('ui.reiter', knopf(CREAM, { sockel: 2 }));
  sheet.add('ui.reiter.aktiv', knopf(GELB, { sockel: 2 }));
  for (const [name, rows] of Object.entries(UI_ICONS)) sheet.add(`ui.${name}`, roles(FEIN[name] || epx(rows), { k: INK }));
  sheet.add('ui.ort.haus', roles(epx(HOUSE.rows), HOUSE.legend));
  sheet.add('ui.ort.haus.gross', roles(epx(epx(HOUSE.rows)), HOUSE.legend));
  sheet.add('ui.karte', roles(epx(MAP.rows), MAP.legend));
  sheet.add('ui.karte.gross', roles(epx(epx(MAP.rows)), MAP.legend));
  sheet.add('ui.meter', kasten(22, 22, 'cream3', 'cream4', 'cream2', 2));
  sheet.add('ui.meter.rahmen', meterRahmen());
  sheet.add('ui.panel', kasten(16, 16, 'cream3', 'cream4', 'cream2', 3));
  sheet.add('ui.kachel', kachel());
  sheet.add('ui.blase', kasten(16, 16, 'cream4', 'cream4', 'cream2', 4));
  sheet.add('ui.blase.zipfel', zipfel());
  sheet.add('ui.punkt', punkt('stone3', 'stone4', 'stone2'));
  sheet.add('ui.punkt.aktiv', punkt(INK, 'inkSoft', INK));
  for (let k = 1; k <= 5; k++) sheet.add(`ui.preis.${k}`, preis(k));
  sheet.add('ui.preis.sack', sack());
  sheet.add('ui.preis.truhe', truhe());
  return sheet;
}

/** 9-Slices (Aseprite: Slice mit center) in die geschriebene JSON eintragen. */
export function addNine(jsonFile, nine) {
  const j = JSON.parse(readFileSync(jsonFile, 'utf8'));
  const names = Object.keys(j.frames);
  j.meta.slices = (j.meta.slices || []).filter((s) => !nine[s.name] || !s.keys.some((k) => k.center));
  for (const [name, c] of Object.entries(nine)) {
    const idx = names.indexOf(name);
    if (idx < 0) throw new Error('9-Slice ohne Frame: ' + name);
    const f = j.frames[name].sourceSize;
    j.meta.slices.push({ name, color: '#00ff00ff', keys: [{ frame: idx, bounds: { x: 0, y: 0, w: f.w, h: f.h }, center: c }] });
  }
  const frames = names.map((n) => ` ${JSON.stringify(n)}: ${JSON.stringify(j.frames[n])}`).join(',\n');
  const meta = JSON.stringify(j.meta, null, 1).replace(/\n/g, '\n ');
  writeFileSync(jsonFile, `{\n "frames": {\n${frames}\n },\n "meta": ${meta}\n}\n`);
}

const sheet = build();
const out = sheet.write(artDir(import.meta.url));
addNine(join(artDir(import.meta.url), 'ui.json'), NINE);
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 5, cols: 8 });
void out;
