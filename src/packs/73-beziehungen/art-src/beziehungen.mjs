// Reproduzierbare HD-Symbole (2x Pixelraster) aus den Pack-Icon-Karten.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { Sprite } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
let icons;
runInNewContext(readFileSync(new URL('../../73-beziehungen.js', import.meta.url), 'utf8'), {
  PS: { Z: { BUBBLES: 0 }, Packs: { register(def) { icons = def.icons; } } },
});
const sheet = new SheetBuilder('beziehungen');
for (const [k, d] of Object.entries(icons)) {
  const s = new Sprite(14, 14);
  d.rows.forEach((r, y) => [...r].forEach((p, x) => { if (d.pal[p]) s.rect(x * 2, y * 2, 2, 2, d.pal[p]); }));
  sheet.add('icon.' + k.replace(':', '_'), s);
  sheet.items[sheet.items.length - 1].name = 'icon.' + k;
}
sheet.write(artDir(import.meta.url));

