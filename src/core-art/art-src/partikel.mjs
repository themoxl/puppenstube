// Kern-Partikel (plan/04 §5.7): p.<name>, höchstens 16×16 Sprite-px (8×8 logisch), Pivot = Partikelpunkt (x, y).
// heart/note/star/flower/zzz zeichnen als icon.<name> (symbole.mjs); bubble, steam, sand bleiben Code (R2).
// Herkunft: drawParticles in src/core/26-partikel.js. Start: node src/core-art/art-src/partikel.mjs [--vorschau]
//
// Frames → Herkunft
//   p.sparkle.0 … 2   sparkle (Kreuz 3×3, Farbe p.color): klein, groß, mittel (Größe nach Lebenszeit)
//   p.apple           apple: R(x-1, y-2, 3, 3) + Stiel        → 8×10, Pivot (2, 4) (+ halbe Pixel wie heute)
//   p.toy.0 … 3       toy: Würfel 3×3 in rot, gelb, blau, grün → 8×8, Pivot Mitte
//   p.paint.0 … 3     paint: Farbtupfer 1×1 rot, blau, gelb, grün → 4×4
//   p.leaf.0, .1      leaf: Blatt 2×1 hell/dunkel → 6×4
//   p.letter          letter: Brief 7×5                        → 14×10, Pivot (6, 4)
import { Sprite, RAMPS } from '../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../tools/pixel/sheet.mjs';

function sparkle(n) {
  const s = new Sprite(8, 8), size = [1, 3, 2][n];
  s.sparkle(4, 4, 'lamp3', size, n === 1 ? 'yellow2' : 'yellow3');
  s.set(4, 4, 'white');
  return s;
}

function apple() {
  const s = new Sprite(8, 10);
  s.part((p) => {
    p.circle(4, 6, 3.4, 'red2');
    p.shadeEllipse(4, 6, 3.4, 3.4, RAMPS.red);
    p.set(3, 4, 'red4');
  }, RAMPS.red);
  s.rect(4, 0, 1, 3, 'walnut1').rect(5, 1, 2, 1, 'leaf2').set(6, 0, 'leaf3');
  return s;
}

const TOY = [RAMPS.red, RAMPS.yellow, RAMPS.blue, RAMPS.green];
function toy(i) {
  const s = new Sprite(8, 8), R = TOY[i];
  s.box(1, 1, 6, 6, R, { r: 1 });
  s.set(3, 3, R[4]).set(4, 4, R[0]);
  return s;
}

const PAINT = [RAMPS.red, RAMPS.blue, RAMPS.yellow, RAMPS.green];
function paint(i) {
  const s = new Sprite(4, 4), R = PAINT[i];
  s.rect(1, 0, 2, 4, R[2]).rect(0, 1, 4, 2, R[2]).set(1, 1, R[3]).set(2, 2, R[1]);
  return s;
}

function leaf(i) {
  const s = new Sprite(6, 4), R = i ? RAMPS.leaf : RAMPS.grass;
  s.rect(1, 1, 4, 2, R[2]).set(0, 2, R[1]).set(5, 1, R[1]).set(2, 1, R[3]).set(3, 2, R[1]);
  return s;
}

function letter() {
  const s = new Sprite(14, 10);
  s.part((p) => {
    p.rect(0, 0, 14, 10, 'cream3');
    p.line(0, 0, 6, 5, 'cream1').line(13, 0, 7, 5, 'cream1');
    p.rect(1, 8, 12, 1, 'cream2');
    p.rect(6, 4, 2, 2, 'red2').set(6, 4, 'red3');
  }, RAMPS.cream);
  return s;
}

const sheet = new SheetBuilder('partikel');
for (let n = 0; n < 3; n++) sheet.add(`p.sparkle.${n}`, sparkle(n), { pivot: { x: 4, y: 4 } });
sheet.add('p.apple', apple(), { pivot: { x: 4, y: 6 } });
for (let i = 0; i < 4; i++) sheet.add(`p.toy.${i}`, toy(i), { pivot: { x: 4, y: 4 } });
for (let i = 0; i < 4; i++) sheet.add(`p.paint.${i}`, paint(i), { pivot: { x: 2, y: 2 } });
for (let i = 0; i < 2; i++) sheet.add(`p.leaf.${i}`, leaf(i), { pivot: { x: 1, y: 1 } });
sheet.add('p.letter', letter(), { pivot: { x: 7, y: 5 } });
sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 6, cols: 8 });
