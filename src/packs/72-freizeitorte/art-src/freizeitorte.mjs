// Ortsknöpfe im HD-Raster. Die siebenmal sieben Vorlage ist dieselbe wie im Spiel.
// node src/packs/72-freizeitorte/art-src/freizeitorte.mjs
// Orte mit eigenem HD-Blatt (art/ort-<ort>.json mit 'ui.ort.<locId>') bekommen hier keinen Knopf: die
// Ort-Generatoren zuerst laufen lassen, dann diesen. Bleibt kein Knopf übrig, fallen freizeitorte.png/.json weg.
import { createRequire } from 'node:module';
import { readdirSync, readFileSync, existsSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Sprite } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
const require = createRequire(import.meta.url);
const H = require('../../../../test/helpers/harness.js');
const { PS } = H.game({ packs: ['freizeitorte'] });
const dir = artDir(import.meta.url), dirPath = dir instanceof URL ? fileURLToPath(dir) : String(dir);
const eigene = new Set();
for (const f of readdirSync(dirPath)) {
  if (!f.endsWith('.json') || f === 'freizeitorte.json' || f.startsWith('_')) continue;
  for (const n of Object.keys(JSON.parse(readFileSync(join(dirPath, f), 'utf8')).frames || {})) eigene.add(n);
}
const sheet = new SheetBuilder('freizeitorte');
let n = 0;
for (const id of PS.Loc.list().filter((id) => id.startsWith('freizeitorte:'))) {
  if (eigene.has('ui.ort.' + id)) continue;
  const { rows, pal } = PS.Loc.get(id).icon;
  const spr = new Sprite(14, 14);
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
    const color = pal[rows[y][x]];
    if (color) spr.rect(x * 2, y * 2, 2, 2, color);
  }
  sheet.add('ui.ort.' + id, spr, { logical: [7, 7] });   // ohne Anker wie die anderen Ortssymbole (unten links)
  n++;
}
if (n) sheet.write(dir);
else for (const f of ['freizeitorte.png', 'freizeitorte.json']) if (existsSync(join(dirPath, f))) unlinkSync(join(dirPath, f));
