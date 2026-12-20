// Gemeinsame Farben und Helfer der Traumreisen-Generatoren (traeume.mjs, szenen.mjs).
// Nur Farben aus tools/pixel PAL/RAMPS; eigene Rampen sind nur neu zusammengestellte PAL-Töne.
import { PAL, RAMPS, Sprite } from '../../../../tools/pixel/lib.mjs';

const R = RAMPS;
export { R };

// Wolke (Spiel: WOLKE = Weiß + 8 % Lila, Umriss WOLKE_R = Mauve): Lavendel, ganz hell, Licht reinweiß
export const WOLKE = [R.lavender[0], R.lavender[2], R.lavender[3], R.lavender[4], '#ffffff'];
// helle Pastellrampen mit Grundton ganz oben (Kissenfarben, Zuckerguss)
export const soft = (r) => [r[0], r[2], r[3], r[4], '#ffffff'];
export const ROSA = soft(R.pink);                   // ROSA_H
export const MINT = soft(R.teal);                   // mix(teal, weiß, .6)
export const HELLBLAU = soft(R.blue);               // mix(blue, weiß, .6)
export const GOLD = [R.lamp[0], R.lamp[1], R.lamp[2], R.lamp[3], R.lamp[4]];   // '#fff3b0'-Rahmen
export const WAL = [R.blue[0], R.blue[1], R.blue[2], R.blue[3], R.blue[4]];
export const ELE = R.hairGrey;                      // '#bcb8cc'
export const GIR = R.hairBlond;                     // '#f2c75c', Flecken wood
export const HAUT = R.skin;
export const RB = [R.coral[3], R.orange[3], R.yellow[3], R.green[3], R.blue[3], R.lilac[3]];  // Regenbogen RB_COL

/** Logische Koordinate -> HD-Pixel. */
export const L = (v) => Math.round(v * 2);

/** Name mit Doppelpunkt (Typ-Präfix) in den SheetBuilder legen: dessen Namensprüfung kennt ':' noch nicht. */
export function addFrame(sheet, name, sprite, opts = {}) {
  if (!/^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
  const tmp = name.replace(/:/g, '__DP__');
  const o = { ...opts };
  if (o.tag) o.tag = o.tag.replace(/:/g, '__DP__');
  sheet.add(tmp, sprite, o);
  const it = sheet.items[sheet.items.length - 1];
  it.name = name;
  if (opts.tag) it.tag = opts.tag;
  return sheet;
}

/** Kleiner 4-Strahl-Stern (Spiel: stern()/Partikel sternchen) mit Mitte 2×2 bei (x, y). */
export function stern(s, x, y, col, mitte = '#ffffff', gross = false) {
  const a = gross ? 3 : 2;
  s.rect(x, y - a, 2, 2 * a + 2, col).rect(x - a, y, 2 * a + 2, 2, col);
  s.rect(x, y, 2, 2, mitte);
  return s;
}

/**
 * Weiche Kulissen-Wolke ohne Umriss (Spiel: weich(x, y, w, hl, dk)), logische Maße.
 * hl = Grundton, dk = Unterkante, li = Lichtkante oben.
 */
export function weich(s, x, y, w, hl, dk, li = null) {
  const X = L(x), Y = L(y), W = L(w), q = L(Math.round(w / 3));
  const p = new Sprite(s.w, s.h);
  p.ellipse(X + q + q / 2, Y - 1, q / 2 + 4, 9, hl);                 // Kuppe
  p.ellipse(X + W * 0.28, Y + 5, W * 0.2, 7, hl);
  p.ellipse(X + W * 0.72, Y + 5, W * 0.18, 6, hl);
  p.rrect(X, Y + 6, W, 12, hl, 4);
  p.rrect(X + 4, Y + 16, W - 8, 4, dk, 2);
  p.rect(X + 2, Y + 15, W - 4, 2, hl);
  if (li) {
    // Lichtkante oben: oberste Pixel jeder Spalte
    for (let xx = 0; xx < p.w; xx++) for (let yy = 0; yy < p.h; yy++) {
      if (p.get(xx, yy) === null) continue;
      if (p.get(xx, yy) === PAL.ink) break;
      p.set(xx, yy, li);
      break;
    }
  }
  p.dither(X + 4, Y + 14, W - 8, 2, dk, { only: hl });
  s.blit(p);
  return s;
}
