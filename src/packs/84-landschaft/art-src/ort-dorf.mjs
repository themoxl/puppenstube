// Dorf: zwei Haeuser mit verschiedenfarbigen Daechern, Wiese und Dorfweg.
import { Sprite } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
const dorf = new Sprite(14, 14);
dorf.ascii([
  '..........r...',
  '.........rRr..',
  '........rRRRr.',
  '...kk..rrrrrrr',
  '..kLLk..wCCw..',
  '.kLLLLk.wBCw..',
  'kkkkkkkkwCCw..',
  '.wCCCcw.wTTw..',
  '.wBCBcw.wTTw..',
  '.wCCCCw.wwww..',
  '.wCTTcwfffffff',
  'fwwwwwwffFSsFF',
  'FFFFfsSSsSffff',
  'fffssSssfffffF',
], {r:'roof0',R:'roof3',k:'blue0',L:'blue3',w:'walnut1',C:'birch4',c:'birch2',B:'glass1',T:'wood1',f:'grass1',F:'grass3',S:'sand1',s:'sand3'});
const sheet = new SheetBuilder('ort-dorf');
sheet.add('ui.ort.landschaft:dorf', dorf, {logical:[7,7]});
sheet.write(artDir(import.meta.url));
