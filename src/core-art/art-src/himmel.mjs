// Himmel (plan/04 §2.3, §5.5 SKY): Sonne, Mond, Wolken, Sterne als Sprites; Bewegung, Farbverlauf und
// Funkeln bleiben Code (43-himmel.js, H1-B). Herkunft: drawSky in src/core/43-himmel.js.
// Start: node src/core-art/art-src/himmel.mjs [--vorschau]
//
// Frames → Herkunft (Sprite-px; Pivot = Mittelpunkt, an dem 43-himmel.js heute sx/sy bzw. mx/my zeichnet)
//   sky.sonne            Sonne 16×16 logisch → 32×32, Strahlenkranz, Pivot Mitte
//   sky.mond             Mond 12×12 → 24×24, Sichel durchsichtig (heute mit Himmelsfarbe übermalt), Pivot Mitte
//   sky.wolke.0 … 3      Wolken w = 26, 32, 38, 44 (logisch, Höhe 11) → 2w×22, Pivot oben links wie R(x, y-2 …)
//   sky.wolke.<n>.nacht  Nachtwolken (#8f95c4 → Rampe night/lavender)
//   sky.stern.0, .1      Stern klein (1 px logisch → 2×2) und Funkelstern 6×6, Pivot Mitte
//   Ohne Umriss (Kulisse, 04 §3.2).
import { Sprite, RAMPS } from '../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../tools/pixel/sheet.mjs';

function sonne() {
  const s = new Sprite(32, 32), Y = RAMPS.yellow;
  for (let i = 0; i < 8; i++) {                      // Strahlen
    const a = (i * Math.PI) / 4, r0 = 11, r1 = i % 2 ? 14 : 15;
    s.thickLine(16 + Math.cos(a) * r0, 16 + Math.sin(a) * r0, 16 + Math.cos(a) * r1, 16 + Math.sin(a) * r1, 1, i % 2 ? Y[1] : Y[2]);
  }
  s.circle(16, 16, 9.5, Y[2]);
  s.shadeEllipse(16, 16, 9.5, 9.5, RAMPS.yellow, { bands: 1 });
  s.circle(15, 15, 6, 'fire4');
  s.rect(11, 10, 3, 1, Y[4]).rect(10, 11, 1, 2, Y[4]);
  return s;
}

function mond() {
  const s = new Sprite(24, 24), M = ['#b8b2bf', '#d8d3dc', '#f4f1d0', '#fdf0c8', '#fffaf2'];
  s.circle(12, 12, 10, M[2]);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if ((x - 17) ** 2 + (y - 10) ** 2 < 8.5 ** 2) s.set(x, y, null);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    if (s.get(x, y) === null) continue;
    if ((x - 17) ** 2 + (y - 10) ** 2 < 10 ** 2) s.set(x, y, M[1]);       // Schattenkante zur Sichel innen
    else if ((x - 10) ** 2 + (y - 9) ** 2 < 6 ** 2) s.set(x, y, M[3]);
  }
  s.set(6, 8, M[4]).set(7, 7, M[4]);
  s.rect(6, 15, 2, 2, M[1]).set(9, 18, M[1]);                            // Krater
  return s;
}

// Wolke: drei bis vier weiche Ballen, Licht oben, Schatten unten (ohne Umriss)
function wolke(n, nacht) {
  const w = 2 * (26 + n * 6), h = 22, s = new Sprite(w, h);
  const R = nacht ? ['#4a5296', '#6a6fb6', '#8f95c4', '#a596cc', '#cdbfe8'] : RAMPS.porcelain.map((c, i) => (i === 2 ? 'cream3' : c));
  const base = R[2];
  s.rrect(0, 8, w, 12, base, 6);
  s.ellipse(14, 9, 10, 7, base);
  s.ellipse(w / 2 - 2, 6, w / 4, 6, base);
  s.ellipse(w - 16, 10, 9, 6, base);
  s.shadeShape(base, R, { depth: 2, highlight: 1 });
  s.dither(4, 17, w - 8, 2, R[1], { only: base });
  return s;
}

function stern(n) {
  if (n === 0) { const s = new Sprite(2, 2); s.rect(0, 0, 2, 2, 'lamp3'); s.set(0, 0, 'white'); return s; }
  const s = new Sprite(6, 6);
  s.sparkle(3, 3, 'white', 2, 'lamp3');
  s.set(2, 3, 'lamp2').set(3, 2, 'lamp3');
  return s;
}

const sheet = new SheetBuilder('himmel');
sheet.add('sky.sonne', sonne(), { pivot: { x: 16, y: 16 } });
sheet.add('sky.mond', mond(), { pivot: { x: 12, y: 12 } });
for (let n = 0; n < 4; n++) sheet.add(`sky.wolke.${n}`, wolke(n, false), { pivot: { x: 0, y: 4 } });
for (let n = 0; n < 4; n++) sheet.add(`sky.wolke.${n}.nacht`, wolke(n, true), { pivot: { x: 0, y: 4 } });
sheet.add('sky.stern.0', stern(0), { pivot: { x: 1, y: 1 } });
sheet.add('sky.stern.1', stern(1), { pivot: { x: 3, y: 3 } });
sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 4, cols: 6 });
