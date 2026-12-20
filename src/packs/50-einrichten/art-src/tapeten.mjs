// HD-Tapeten der Malerrolle (10-tapeten.js muster()): ein kachelbarer Rapport je Muster und Farbe.
// Start: node src/packs/50-einrichten/art-src/tapeten.mjs [--vorschau]  -> art/tapeten.png + .json
//
// Bestand (Frame-Name -> Herkunft in 10-tapeten.js). m = Muster, f = Farbe 0..7 (FARBEN):
//   tapete.einrichten:<m>.<f>       muster(m, …, f): Rapport, deckend (Grund F[0] + Muster F[1]).
//                                   m: herzen wolken wellen karo blaetter regenbogen streifen punkte sterne
//                                   rauten fliesen schlicht. Größe = Rapport des Codes × 2:
//                                   herzen 24×44, wolken 32×48, wellen 20×20, karo 32×32, blaetter 24×40,
//                                   regenbogen 34×52, streifen 16×16, punkte 16×32, sterne 26×44, rauten 24×40,
//                                   fliesen 12×24, schlicht 16×16.
//                                   Einbau (Teil 2): Kachel bei (r.x0, r.y0) ansetzen und nach rechts/unten
//                                   wiederholen bis zur Fußleiste (yb = r.y1 − 3); dann liegen die Motive genau
//                                   dort, wo muster() sie heute zeichnet (Zeilenversatz j % 2 steckt im Rapport).
//                                   fliesen: oben (bis ty = r.y0 + floor(h·0,45)) schlicht, bei ty − 1 die Kante,
//                                   ab ty die Fliesen-Kachel.
//   tapete.einrichten:kante.<f>     fliesen: Kante F[2] über den Fliesen, 16×2, waagerecht wiederholen
//   tapete.einrichten:sockel.<f>    Fußleiste F[5] (3 px hoch), 16×6, waagerecht wiederholen bei yb
//   tapete.einrichten:rolle.<f>     rollen(): Malerrolle in den Farben der neuen Tapete (f; „original“ = 7),
//                                   20×36, Slice-Pivot (6, 0) = Punkt (sx, ry) im Code
// Farben: Kulissen-Pastelle (03 §1.3) auf die nächsten PAL-Töne gelegt (Grund L 85–95 %, Muster ein Ton
// dunkler derselben Farbe). Regenbogen RB0–2 = coral3/yellow3/blue3, Wolke = C.white, Blätter green3/green2.
import { Sprite, RAMPS } from '../../../../tools/pixel/lib.mjs';
import { artDir } from '../../../../tools/pixel/sheet.mjs';
import { Blatt, vorschau } from './_gemeinsam.mjs';

const P = 'tapete.einrichten:';
// [Grund, Muster, Kante, Sockel hell, Sockel, Sockel dunkel, Rampe der Rolle]
const FARBEN = [
  ['pink4', 'pink3', 'pink2', 'pink3', 'pink2', 'pink1', RAMPS.pink],
  ['blue4', 'sky2', 'blue3', 'blue3', 'blue2', 'blue1', RAMPS.blue],
  ['green4', 'leaf4', 'green3', 'green3', 'green2', 'green1', RAMPS.green],
  ['fire4', 'yellow3', 'yellow2', 'yellow2', 'yellow1', 'yellow0', RAMPS.yellow],
  ['lavender3', 'lavender2', 'lavender1', 'lavender2', 'lavender1', 'lavender0', RAMPS.lavender],
  ['teal4', 'water3', 'teal3', 'teal3', 'teal2', 'teal1', RAMPS.teal],
  ['skinTan4', 'skinTan3', 'skinTan2', 'skinTan3', 'skinTan2', 'skinTan1', RAMPS.skinTan],
  ['cream2', 'cream1', 'birch2', 'birch3', 'birch2', 'birch1', RAMPS.birch],
];

// Motive (ASCII, q = Musterton, w = Wolke, h = Glanz, a/b/c = Sonderfarben)
const HERZ = ['.qqq..qqq.', 'qqhqqqqqqq', 'qhqqqqqqqq', 'qqqqqqqqqq', '.qqqqqqqq.', '..qqqqqq..', '...qqqq...', '....qq....'];
const WOLKE = ['.....wwww.....', '...wwwwwwww...', '..wwwwwwwwwww.', '.wwwwwwwwwwwww', 'wwwwwwwwwwwwww', 'wwwwwwwwwwwwww', '.qqqqqqqqqqqq.', '...qqqqqqqq...'];
const BLATT = ['.....aaa', '...aaaaa', '.aaaaaba', '.aaabaa.', '.abaa...', 'b.......'];
const PUNKT = ['.qq.', 'qqqq', 'qqqq', '.qq.'];
const STERN = ['...q...', '...q...', '..qqq..', 'qqqqqqq', '..qqq..', '...q...', '...q...'];

function rapport(W, H, F, fn) {
  const s = new Sprite(W, H);
  s.rect(0, 0, W, H, F[0]);
  // Motiv an (x, y) auch um eine Kachel versetzt stempeln: was rechts/unten hinausragt, kommt links/oben wieder
  const stamp = (rows, x, y, legend) => {
    for (const [dx, dy] of [[0, 0], [-W, 0], [0, -H], [-W, -H]]) s.ascii(rows, legend, x + dx, y + dy);
  };
  fn(s, stamp, F);
  return s;
}

const MUSTER = {
  herzen: (F) => rapport(24, 44, F, (s, st) => {
    const L = { q: F[1], h: F[0] };
    st(HERZ, 6, 8, L); st(HERZ, 18, 30, L);
  }),
  wolken: (F) => rapport(32, 48, F, (s, st) => {
    const L = { w: 'white', q: F[1] };
    st(WOLKE, 4, 10, L); st(WOLKE, 20, 34, L);
  }),
  wellen: (F) => rapport(20, 20, F, (s) => {
    for (let x = 0; x < 20; x++) {
      const y = 10 + Math.round(2 - 2 * Math.cos((2 * Math.PI * x) / 20));
      s.rect(x, y, 1, 2, F[1]);
    }
  }),
  karo: (F) => rapport(32, 32, F, (s) => { s.rect(0, 0, 16, 16, F[1]).rect(16, 16, 16, 16, F[1]); }),
  blaetter: (F) => rapport(24, 40, F, (s, st) => {
    const L = { a: 'green3', b: 'green2' };
    st(BLATT, 4, 8, L); st(BLATT, 16, 28, L);
  }),
  regenbogen: (F) => rapport(34, 52, F, (s) => {
    const bands = ['coral3', 'yellow3', 'blue3'];
    for (const [ox, oy] of [[4, 12], [20, 38]]) {
      for (const [dx, dy] of [[0, 0], [-34, 0], [0, -52], [-34, -52]]) {
        for (let y = 0; y < 8; y++) for (let x = 0; x < 18; x++) {
          const d = Math.hypot(x + 0.5 - 9, y + 0.5 - 8.5);
          const k = d <= 9 ? Math.floor((9 - d) / 2) : -1;
          if (k >= 0 && k < 3) s.set(ox + dx + x, oy + dy + y, bands[k]);
        }
      }
    }
  }),
  streifen: (F) => rapport(16, 16, F, (s) => { s.rect(4, 0, 6, 16, F[1]); }),
  punkte: (F) => rapport(16, 32, F, (s, st) => {
    const L = { q: F[1] };
    st(PUNKT, 12, 8, L); st(PUNKT, 4, 24, L);
  }),
  sterne: (F) => rapport(26, 44, F, (s, st) => {
    const L = { q: F[1] };
    st(STERN, 19, 9, L); st(STERN, 7, 31, L);
  }),
  rauten: (F) => rapport(24, 40, F, (s) => {
    for (const [ox, oy] of [[18, 6], [6, 26]]) {
      for (const [dx, dy] of [[0, 0], [-24, 0], [0, -40], [-24, -40]]) {
        for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
          if (Math.abs(x - 4.5) + Math.abs(y - 4.5) <= 5) s.set(ox + dx + x, oy + dy + y, F[1]);
        }
      }
    }
  }),
  fliesen: (F) => rapport(12, 24, F, (s) => {
    s.rect(0, 0, 12, 2, F[1]).rect(0, 12, 12, 2, F[1]);
    s.rect(6, 2, 2, 10, F[1]).rect(0, 14, 2, 10, F[1]);
    s.set(9, 3, 'white').set(3, 15, 'white');           // Glanz auf der Fliese
  }),
  schlicht: (F) => rapport(16, 16, F, () => {}),
};

function sockel(F) {
  const s = new Sprite(16, 6);
  s.rect(0, 0, 16, 1, F[3]).rect(0, 1, 16, 4, F[4]).rect(0, 5, 16, 1, F[5]);
  return s;
}
function kante(F) {
  return new Sprite(16, 2).rect(0, 0, 16, 2, F[2]);
}
function rolle(F) {
  const R = F[6];
  const s = new Sprite(20, 36);
  s.part((p) => p.rect(12, 10, 5, 2, 'inkSoft').rect(15, 12, 2, 15, 'inkSoft').set(15, 10, 'walnut3'), 'ink');   // Bügel
  s.part((p) => {                                        // Griff
    p.rrect(13, 26, 6, 9, RAMPS.red[2], 1);
    p.rect(13, 27, 1, 7, RAMPS.red[3]).rect(18, 27, 1, 7, RAMPS.red[1]);
  }, RAMPS.red);
  s.part((p) => {                                        // Walze mit Farbe
    p.rrect(1, 1, 10, 24, R[2], 2);
    p.rect(2, 2, 2, 22, R[3]).rect(9, 2, 1, 22, R[1]);
    for (let y = 4; y < 23; y += 4) p.set(6, y, R[1]).set(5, y + 2, R[3]);   // Flor
    p.set(2, 3, R[4]);
  }, 'ink');
  return s;
}

const sheet = new Blatt('tapeten');
for (const [m, fn] of Object.entries(MUSTER)) FARBEN.forEach((F, f) => sheet.add(`${P}${m}.${f}`, fn(F)));
FARBEN.forEach((F, f) => sheet.add(`${P}kante.${f}`, kante(F)));
FARBEN.forEach((F, f) => sheet.add(`${P}sockel.${f}`, sockel(F)));
FARBEN.forEach((F, f) => sheet.add(`${P}rolle.${f}`, rolle(F), { pivot: { x: 6, y: 0 } }));
sheet.write(artDir(import.meta.url));
if (vorschau) sheet.preview(undefined, { scale: 3, cols: 8, night: false });
export { MUSTER, FARBEN };
