// Gemeinsame Helfer der einrichten-Generatoren (Datei mit _ am Anfang: der Bau übergeht sie).
import { Sprite } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder } from '../../../../tools/pixel/sheet.mjs';

// plan/04 §2.3: Frame-Namen tragen den Typ samt Präfix ('einrichten:teppich.v0'), Doppelpunkte sind
// erlaubt. SheetBuilder.add (hd/basis) lässt ':' noch nicht zu; Blatt prüft selbst und reicht weiter.
const NAME = /^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/;
export class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (!NAME.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '_-_'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}

/** Alles außerhalb des Rechtecks [x0..x1]×[y0..y1] löschen (vor dem Umriss, damit er im Bild bleibt). */
export function clip(p, x0, y0, x1, y1) {
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    if (x < x0 || x > x1 || y < y0 || y > y1) p.px[y * p.w + x] = null;
  }
  return p;
}

/** Sprite mit Rand: Inhalt von s um (dx, dy) versetzt in ein w×h-Bild. */
export function rahmen(s, w, h, dx, dy) {
  const o = new Sprite(w, h);
  o.blit(s, dx, dy);
  return o;
}

export const vorschau = process.argv.includes('--vorschau');
