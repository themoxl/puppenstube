// Kontaktbogen eines Packs (plan/04 §3.1): alle Frames aller Blätter mit Namen in Pixelschrift, Anker als roter
// Punkt, Griff als blauer Punkt, 9-Slice-Mitte als blauer Rahmen; jeder Frame auf Creme und daneben (bzw. bei
// breiten Ortsbildern darunter) mit dem Nachtschleier des Spiels (#141838 bei 38 %).
//
//   node tools/pixel/kontakt.mjs src/packs/NN-id [--scale 3] [--out datei.png]
//
// Schreibt <pack>/art-src/_kontakt.png (nicht eingecheckt, .gitignore: **/art-src/_kontakt*.png) und gibt den
// Pfad aus. Ansehen mit dem Read-Werkzeug. Bei sehr breiten Bögen wird der Maßstab verkleinert (≤ 4000 px).
import { readFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, basename, resolve as resolvePath } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Sprite, readPNG, writePNG, mix, NIGHT, NIGHT_ALPHA } from './lib.mjs';
import { artFolder, frameMeta } from './pruefe.mjs';

const CREAM = '#f6ead8';
const PAPER = '#fffaf2';
const INK = '#3b2a2a';
const RED = '#e0203a';
const BLUE = '#2060e0';
const PAD = 3;            // Rand um jedes Bild, damit der Anker unter der Unterkante sichtbar bleibt
const GAP = 6;
const MAX_W = 4000;

// 3×5-Pixelschrift (Großbuchstaben, Ziffern, . : - _ + ?), Zeilen von oben, 1 = Pixel
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
  9: '111101111001110', '.': '000000000000010', ':': '000010000010000', '-': '000000111000000', '_': '000000000000111',
  '+': '000010111010000', '?': '110001010000010',
};
const UML = { 'Ä': 'A', 'Ö': 'O', 'Ü': 'U', 'ß': 'S' };

export const textWidth = (s) => s.length * 4 - 1;

/** Text in px (Array '#rrggbb'|null, Breite w) schreiben. */
function text(px, w, x0, y0, s, c) {
  [...s.toUpperCase()].forEach((ch, i) => {
    const g = FONT[UML[ch] || ch] || FONT['?'];
    for (let j = 0; j < 15; j++) {
      if (g[j] === '1') {
        const x = x0 + i * 4 + (j % 3), y = y0 + Math.floor(j / 3);
        if (x >= 0 && x < w && y >= 0 && y * w + x < px.length) px[y * w + x] = c;
      }
    }
  });
}

/** Alle Frames eines art/-Ordners lesen. -> [{ name, sheet, w, h, px, pivot, grip, nine }] */
export function readFrames(dir) {
  const out = [];
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.json') && !f.startsWith('_')).sort()) {
    const json = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    const pic = readPNG(join(dir, json.meta.image || f.replace(/\.json$/, '.png')));
    const names = Object.keys(json.frames);
    const meta = frameMeta(names, json.meta.frameTags || [], json.meta.slices || []);
    names.forEach((name, i) => {
      const fr = json.frames[name];
      const r = fr.frame;
      const src = fr.sourceSize || { w: r.w, h: r.h };
      const sss = fr.spriteSourceSize || { x: 0, y: 0 };
      const px = new Array(src.w * src.h).fill(null);
      for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
        const tx = x + (sss.x || 0), ty = y + (sss.y || 0);
        if (tx < src.w && ty < src.h) px[ty * src.w + tx] = pic.px[(r.y + y) * pic.w + r.x + x] ?? null;
      }
      out.push({ name, sheet: basename(f, '.json'), w: src.w, h: src.h, px, pivot: meta[i].pivot || [0, src.h], grip: meta[i].grip, nine: meta[i].nine });
    });
  }
  return out;
}

/** Kontaktbogen bauen. -> { sprite, scale } */
export function kontakt(frames, { scale = 3 } = {}) {
  const cells = frames.map((f) => {
    const iw = f.w + 2 * PAD, ih = f.h + 2 * PAD;
    const stacked = f.w > 300;                         // Ortsbilder: Nacht darunter
    const bw = stacked ? iw : 2 * iw + 2, bh = stacked ? 2 * ih + 2 : ih;
    return { f, iw, ih, stacked, w: Math.max(bw, textWidth(f.name)), h: bh + 8 };
  });
  const maxRow = Math.max(600, ...cells.map((c) => c.w));
  let x = GAP, y = GAP, rowH = 0, width = 0;
  for (const c of cells) {
    if (x > GAP && x + c.w > maxRow + GAP) { x = GAP; y += rowH + GAP; rowH = 0; }
    c.x = x; c.y = y;
    x += c.w + GAP;
    rowH = Math.max(rowH, c.h);
    width = Math.max(width, x);
  }
  const W = Math.max(width, 2 * GAP + 1), H = y + rowH + GAP;
  const sheet = new Sprite(W, H);
  const px = sheet.px;
  px.fill(PAPER);
  const nightCache = new Map();
  const nightOf = (c) => { if (!nightCache.has(c)) nightCache.set(c, mix(c, NIGHT, NIGHT_ALPHA)); return nightCache.get(c); };
  const dot = (x0, y0, c) => { if (x0 >= 0 && x0 < W && y0 >= 0 && y0 < H) px[y0 * W + x0] = c; };
  for (const c of cells) {
    const { f } = c;
    for (const night of [false, true]) {
      const ox = c.x + (night && !c.stacked ? c.iw + 2 : 0);
      const oy = c.y + (night && c.stacked ? c.ih + 2 : 0);
      const bg = night ? nightOf(CREAM) : CREAM;
      for (let j = 0; j < c.ih; j++) for (let i = 0; i < c.iw; i++) px[(oy + j) * W + ox + i] = bg;
      for (let j = 0; j < f.h; j++) for (let i = 0; i < f.w; i++) {
        const p = f.px[j * f.w + i];
        if (p) px[(oy + PAD + j) * W + ox + PAD + i] = night ? nightOf(p.slice(0, 7)) : p.slice(0, 7);
      }
      if (f.nine) {
        const [nx, ny, nw, nh] = f.nine;
        for (let i = 0; i < nw; i += 2) { dot(ox + PAD + nx + i, oy + PAD + ny, BLUE); dot(ox + PAD + nx + i, oy + PAD + ny + nh - 1, BLUE); }
        for (let j = 0; j < nh; j += 2) { dot(ox + PAD + nx, oy + PAD + ny + j, BLUE); dot(ox + PAD + nx + nw - 1, oy + PAD + ny + j, BLUE); }
      }
      if (f.grip) dot(ox + PAD + f.grip[0], oy + PAD + f.grip[1], BLUE);
      // Anker: Pixel (px, py) liegt auf dem logischen Punkt; py = h heißt „unter der Unterkante“
      dot(ox + PAD + f.pivot[0], oy + PAD + f.pivot[1], RED);
    }
    text(px, W, c.x, c.y + c.h - 6, f.name, INK);
  }
  const fit = Math.max(1, Math.min(scale, Math.floor(MAX_W / W)));
  return { sprite: sheet, scale: fit };
}

function main(argv) {
  const args = [];
  let scale = 3, out = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--scale') scale = Math.max(1, parseInt(argv[++i], 10) || 3);
    else if (argv[i] === '--out') out = argv[++i];
    else args.push(argv[i]);
  }
  if (!args.length) { console.error('Aufruf: node tools/pixel/kontakt.mjs <packOrdner> [--scale 3] [--out datei.png]'); return 2; }
  const dir = artFolder(args[0]);
  if (!existsSync(dir)) { console.error(`${args[0]}: kein art/-Ordner`); return 2; }
  const frames = readFrames(dir);
  if (!frames.length) { console.error(`${dir}: keine Frames`); return 1; }
  const { sprite, scale: k } = kontakt(frames, { scale });
  const file = resolvePath(out || join(dirname(dir), 'art-src', '_kontakt.png'));
  mkdirSync(dirname(file), { recursive: true });
  const big = sprite.scaled(k);
  writePNG(file, big.w, big.h, big.px);
  console.log(`${file}  (${frames.length} Frames, ${big.w}×${big.h}, Maßstab ${k})`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolvePath(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}
