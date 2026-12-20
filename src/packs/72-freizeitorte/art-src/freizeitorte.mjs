// Ortsknöpfe im HD-Raster. Die siebenmal sieben Vorlage ist dieselbe wie im Spiel.
// node src/packs/72-freizeitorte/art-src/freizeitorte.mjs
import { createRequire } from 'node:module';
import { Sprite } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
const require = createRequire(import.meta.url);
const H = require('../../../../test/helpers/harness.js');
const { PS } = H.game({ packs: ['freizeitorte'] });
const sheet = new SheetBuilder('freizeitorte');
for (const id of PS.Loc.list().filter((id) => id.startsWith('freizeitorte:'))) {
  const { rows, pal } = PS.Loc.get(id).icon;
  const spr = new Sprite(14, 14);
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
    const color = pal[rows[y][x]];
    if (color) spr.rect(x * 2, y * 2, 2, 2, color);
  }
  sheet.add('ui.ort.' + id, spr, { logical: [7, 7] });   // ohne Anker wie die anderen Ortssymbole (unten links)
}
sheet.write(artDir(import.meta.url));
