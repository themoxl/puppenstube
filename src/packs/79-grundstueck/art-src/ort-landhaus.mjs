// Landhaus, mit gruenem Dach, Holztuer und kleinem Garten (14 HD-Pixel).
import { Sprite } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
const haus = new Sprite(14, 14);
haus.ascii([
  '.........ww...',
  '.....gg..wW...',
  '....gLLg.wW...',
  '...gLLLLggg...',
  '..gLLMMMLMgg..',
  '.gLLMMMMMMMgg.',
  'gggggggggggggg',
  '.wCCCCCcccWw..',
  '.wCBBCwcccWw..',
  '.wCbBCwwwcWw..',
  '.wCCCCwTwwWw..',
  '.wCCCCwTTwWw..',
  'fwwwwwwwwwwwff',
  'FFFFffssffFFFF',
], {g:'green0',L:'green3',M:'green2',w:'walnut1',W:'wood2',C:'birch4',c:'birch2',B:'glass3',b:'glass1',T:'wood1',f:'grass1',F:'grass3',s:'sand2'});
const sheet = new SheetBuilder('ort-landhaus');
sheet.add('ui.ort.grundstueck:landhaus', haus, {logical:[7,7]});
sheet.write(artDir(import.meta.url));
