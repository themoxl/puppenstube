// Beispiel-Generator: das Sofa aus 10-moebel.js (Typ 36×17 -> 72×34 HD-px) und ein kleines
// Funkel-Partikel mit Animations-Tag. Start: node test/fixtures/art/beispiel/art-src/beispiel.mjs (Testvorlage, kein Pack-Blatt)
import { Sprite, RAMPS, hd } from '../../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../../tools/pixel/sheet.mjs';

const W = 36, H = 17;            // logische Größe aus 10-moebel.js
const SOFA = RAMPS.coral;        // [Umriss, Schatten, Grund, Licht, Glanz]
const LEG = RAMPS.walnut;

/** Ein Zierkissen: weich gerundet, Glanz oben links, kleine Delle in der Mitte, optional Tupfen. */
function pillow(s, x, y, ramp, motif) {
  s.part((p) => {
    p.rrect(x, y, 12, 11, ramp[2], 2);
    p.shadeShape(ramp[2], ramp, { depth: 2, highlight: 1 });
    p.rect(x + 3, y + 2, 3, 1, ramp[4]).set(x + 2, y + 3, ramp[4]);  // Glanz oben links
    if (motif === 'dots') p.pattern(x + 3, y + 4, 7, 5, ramp[3], { kind: 'dots', step: 3, only: ramp[2] });
    p.rect(x + 5, y + 5, 2, 1, ramp[1]).rect(x + 5, y + 6, 2, 1, ramp[3]); // Delle
  }, ramp, { shadow: [1, 1] });
}

function sofa() {
  const s = hd(W, H); // 72×34, Bodenlinie = Unterkante

  // Beine zuerst (die Zarge verdeckt ihren oberen Umriss)
  for (const lx of [7, 61]) {
    s.part((p) => {
      p.rect(lx, 29, 4, 5, LEG[2]).rect(lx, 29, 1, 5, LEG[3]).rect(lx + 3, 29, 1, 5, LEG[1]);
      p.rect(lx + 1, 33, 2, 1, LEG[1]);
    }, LEG);
  }

  // Rückenlehne: zwei gepolsterte Rückenkissen
  s.part((p) => {
    for (const [x0, w] of [[3, 33], [36, 33]]) {
      p.rrect(x0, 2, w, 20, SOFA[2], 3);
      p.shadeShape(SOFA[2], SOFA, { depth: 2, highlight: 1 });
      p.rect(x0 + 3, 3, w - 9, 1, SOFA[4]);                         // Glanzkante oben
      p.dither(x0 + 2, 17, w - 4, 3, SOFA[1], { only: SOFA[2] });     // sanfter Übergang nach unten
      for (const bx of [x0 + 9, x0 + w - 10]) p.set(bx, 10, SOFA[1]).set(bx, 11, SOFA[3]); // Knöpfe
    }
  }, SOFA);

  // Zarge (Unterbau) unter den Sitzkissen
  s.part((p) => {
    p.rect(8, 23, 56, 7, SOFA[1]);
    p.rect(8, 23, 56, 1, SOFA[2]);                                    // Paspel
    p.rect(8, 29, 56, 1, SOFA[0]);
  }, SOFA);

  // Sitzkissen
  for (const x0 of [11, 36]) {
    s.part((p) => {
      p.rrect(x0, 16, 25, 8, SOFA[3], 2);
      p.rect(x0 + 1, 16, 23, 2, SOFA[4]);                             // Sitzfläche im Licht
      p.rect(x0 + 1, 18, 23, 1, SOFA[3]);
      p.rect(x0 + 1, 19, 23, 4, SOFA[2]);                             // Vorderkante
      p.rect(x0 + 1, 22, 23, 1, SOFA[1]).rect(x0 + 23, 18, 1, 4, SOFA[1]);
      p.rect(x0 + 3, 20, 19, 1, SOFA[3]);                             // Naht vorn
    }, SOFA);
  }

  // Zierkissen lehnen an der Rückenlehne
  pillow(s, 14, 7, RAMPS.yellow, 'plain');
  pillow(s, 46, 7, RAMPS.teal, 'dots');

  // Armlehnen (gerollt), vor allem anderen
  for (const [ax, flip] of [[0, false], [58, true]]) {
    s.part((p) => {
      p.rect(ax + 1, 16, 12, 13, SOFA[2]);
      p.ellipse(ax + 6.5, 15, 6, 4, SOFA[2]);                         // Rolle oben
      p.shadeShape(SOFA[2], SOFA, { depth: 2, highlight: 1 });
      p.rect(ax + 4, 12, 5, 1, SOFA[4]).rect(ax + 3, 13, 2, 1, SOFA[4]);
      p.rect(ax + 3, 18, 8, 1, SOFA[1]);                              // Falte unter der Rolle
      p.rect(ax + 2, 27, 10, 1, SOFA[1]);
      if (flip) p.rect(ax + 1, 17, 1, 11, SOFA[3]);                    // rechte Lehne: Licht innen links
    }, SOFA);
  }
  return s;
}

/** Funkel-Partikel 'p.funkeln' (6×6 logisch -> 12×12), drei Frames mit Tag. */
function funkeln(n) {
  const s = new Sprite(12, 12);
  const size = [1, 3, 2][n];
  s.sparkle(6, 6, 'lamp3', size, n === 1 ? 'yellow2' : 'yellow3');
  if (n === 1) s.set(6, 6, 'eyeHi');
  return s;
}

const sheet = new SheetBuilder('beispiel');
sheet.add('sofa', sofa(), { logical: [W, H] });
for (let n = 0; n < 3; n++) sheet.add(`p.funkeln.${n}`, funkeln(n), { tag: 'p.funkeln', duration: 120, pivot: { x: 6, y: 6 } });
sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview();
