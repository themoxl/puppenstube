// Kern-Symbole (plan/04 §2.3, §5.7, §8): icon.<name> 14×14 (7×7 logisch) und icon.<name>.gross 28×28 für
// bigIcon/Landkarte. Herkunft: ICONS in src/core/40-art.js (hunger, energy, fun, hygiene, heart, note, star,
// flower, zzz). Erste Fassung = HD-Nachbau: die 7×7-Karte wird mit EPX (Scale2x) geglättet verdoppelt, jede
// Farbrolle bekommt ihre Rampe (Umriss innen im dunkelsten Ton, Licht oben links, Schatten unten rechts).
// Start: node src/core-art/art-src/symbole.mjs [--vorschau]
//
// Frames → Herkunft
//   icon.hunger, icon.energy, icon.fun, icon.hygiene   Bedürfnisse (needs[n].icon), Anzeige oben links, Blasen
//   icon.heart, icon.note, icon.star, icon.flower      Partikel heart/note/star/flower (26-partikel.js)
//   icon.zzz                                           Partikel zzz (Schlafen), neu gezeichnet: großes und kleines Z
//   icon.<name>.gross                                  dieselben Symbole 28×28 (bigIcon, Bildtafel)
//
// Die Bausteine epx() und roles() nutzt auch ui.mjs (Knopfsymbole, Ortssymbol, Landkarte).
import { pathToFileURL } from 'node:url';
import { Sprite, RAMPS, resolve } from '../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../tools/pixel/sheet.mjs';

/** EPX/Scale2x auf einer Zeichenkarte (Zeilen aus Zeichen, '.' und ' ' leer): doppelte Größe, Treppen geglättet. */
export function epx(rows) {
  const h = rows.length, w = rows[0].length;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '.' : rows[y][x] === ' ' ? '.' : rows[y][x]);
  const out = Array.from({ length: h * 2 }, () => new Array(w * 2).fill('.'));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const P = at(x, y), A = at(x, y - 1), B = at(x + 1, y), Cc = at(x - 1, y), D = at(x, y + 1);
      let e0 = P, e1 = P, e2 = P, e3 = P;
      if (Cc === A && Cc !== D && A !== B) e0 = A;
      if (A === B && A !== Cc && B !== D) e1 = B;
      if (D === Cc && D !== B && Cc !== A) e2 = Cc;
      if (B === D && B !== A && D !== Cc) e3 = D;
      out[2 * y][2 * x] = e0; out[2 * y][2 * x + 1] = e1; out[2 * y + 1][2 * x] = e2; out[2 * y + 1][2 * x + 1] = e3;
    }
  }
  return out.map((r) => r.join(''));
}

/**
 * Zeichenkarte in ein Sprite stempeln, je Rolle eine Rampe: Rand zur Leere = Ton 0 (Umriss innen),
 * dahinter oben/links Ton 3 (Licht), unten/rechts Ton 1 (Schatten), sonst Ton 2. Rollen mit fester Farbe
 * (Zeichenkette statt Rampe) bleiben flach. opts.flat: alle Rollen flach (Ton 2), opts.gloss: [x, y] Glanzpunkt (Ton 4).
 */
export function roles(rows, legend, { ox = 0, oy = 0, flat = false, gloss = null, into = null } = {}) {
  const h = rows.length, w = rows[0].length;
  const s = into || new Sprite(w, h);
  const ch = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '.' : rows[y][x]);
  const empty = (x, y) => ch(x, y) === '.' || ch(x, y) === ' ';
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = ch(x, y);
      if (empty(x, y)) continue;
      const r = legend[c];
      if (r === undefined) throw new Error(`Rolle "${c}" fehlt`);
      if (typeof r === 'string') { s.set(ox + x, oy + y, r); continue; }
      if (flat) { s.set(ox + x, oy + y, r[2]); continue; }
      const edge = empty(x - 1, y) || empty(x + 1, y) || empty(x, y - 1) || empty(x, y + 1);
      const other = (dx, dy) => !empty(x + dx, y + dy) && ch(x + dx, y + dy) !== c;
      let tone = 2;
      if (edge) tone = 0;
      else if (empty(x, y - 2) || empty(x - 2, y) || other(0, -1) || other(-1, 0)) tone = 3;
      else if (empty(x, y + 2) || empty(x + 2, y)) tone = 1;
      s.set(ox + x, oy + y, r[tone]);
    }
  }
  if (gloss) s.set(ox + gloss[0], oy + gloss[1], gloss[2] || 'white');
  return s;
}

// Legacy-Karten aus src/core/40-art.js (ICONS), Rollen → Rampen
export const ICON_MAPS = {
  hunger: { rows: ['...g...', '..gg...', '.rrrrr.', 'rrrrwrr', 'rrrrrrr', 'rrrrrrr', '.rr.rr.'], legend: { g: RAMPS.leaf, r: RAMPS.red, w: 'red4' } },
  energy: { rows: ['..yyy..', '.yy....', 'yy.....', 'yy.....', 'yy.....', '.yy....', '..yyy..'], legend: { y: RAMPS.yellow } },
  fun: { rows: ['...y...', '...y...', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', 'y.....y'], legend: { y: RAMPS.orange } },
  hygiene: { rows: ['...b...', '..bbb..', '.bbwbb.', '.bwbbb.', 'bbbbbbb', 'bbbbbbb', '.bbbbb.'], legend: { b: RAMPS.blue, w: 'blue4' } },
  heart: { rows: ['.rr.rr.', 'rrrrrrr', 'rrwrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], legend: { r: RAMPS.red, w: 'pink4' } },
  star: { rows: ['...y...', '..yyy..', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', '.y...y.'], legend: { y: RAMPS.yellow } },
  flower: { rows: ['.p...p.', 'ppp.ppp', '.ppyp.p', '..yyy..', '.ppypp.', 'ppp.ppp', '.p...p.'], legend: { p: RAMPS.pink, y: RAMPS.yellow } },
};

// Noten (14×14), neu gezeichnet: zwei Achtel mit Balken (die 7×7-Karte wirkt verdoppelt wie ein Strumpf)
const NOTE = [
  '..............',
  '....kkkkkkkkk.',
  '....kkkkkkkkk.',
  '....kk.....kk.',
  '....kk.....kk.',
  '....kk.....kk.',
  '....kk.....kk.',
  '....kk.....kk.',
  '.kkkkk..kkkkk.',
  'kkkkkk.kkkkkk.',
  'kkkkkk.kkkkkk.',
  '.kkkk...kkkk..',
  '..............',
  '..............',
];

// Schlaf-Zs, neu gezeichnet (14×14): großes Z unten links, kleines oben rechts
const ZZZ = [
  '.........zzzz.',
  '.........zzzz.',
  '...........z..',
  '..........z...',
  '.........zzzz.',
  'zzzzzzz..zzzz.',
  'zzzzzzz.......',
  '....zz........',
  '...zz.........',
  '..zz..........',
  '.zz...........',
  'zzzzzzz.......',
  'zzzzzzz.......',
  '..............',
];

/** icon.<name> (14×14) bzw. .gross (28×28) aus einer 7×7-Karte. */
export function iconSprite(def, big = false) {
  let rows = epx(def.rows);
  if (big) rows = epx(rows);
  return roles(rows, def.legend);
}

function zzz(big) {
  const rows = big ? epx(ZZZ) : ZZZ;
  return roles(rows, { z: RAMPS.blue }, { flat: false });
}

export function build() {
  const sheet = new SheetBuilder('symbole');
  for (const [name, def] of Object.entries(ICON_MAPS)) sheet.add(`icon.${name}`, iconSprite(def));
  sheet.add('icon.note', roles(NOTE, { k: RAMPS.lilac }));
  sheet.add('icon.zzz', zzz(false));
  for (const [name, def] of Object.entries(ICON_MAPS)) sheet.add(`icon.${name}.gross`, iconSprite(def, true));
  sheet.add('icon.note.gross', roles(epx(NOTE), { k: RAMPS.lilac }));
  sheet.add('icon.zzz.gross', zzz(true));
  return sheet;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const sheet = build();
  const r = sheet.write(artDir(import.meta.url));
  console.log('symbole:', r.size || '', r.png || '');
  if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 6, cols: 9 });
  void resolve;
}
