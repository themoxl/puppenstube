// HD-Objektblatt des Packs „Kita & Schule“ (plan/04 H2 Teil 1, nur Grafik). Schreibt art/kita.png + kita.json.
// Start: node src/packs/44-kita/art-src/kita.mjs [--vorschau]   (Vorschau nach %TEMP%/puppenstube-pixel/)
// Ortsbild (ort-*.mjs, Fenster aus backdropDyn) zeichnet ein anderer Agent, nicht hier.
//
// Frame-Name → Herkunft (10-moebel.js `types`, 00-pack.js `items/particles/icons`). Größe in HD-px (2× logisch).
// Grundname <typeId> = Ausgangszustand des Typs. Überhang über das logische Rechteck → Pivot (Slice) unten links.
//   kita:garderobe              30×24 → 60×48   draw: s.haken (Bitmaske 0–15, Rucksack je Fach) = 0
//   kita:garderobe.haken1…15                     s.haken = n (Bit i → Rucksack in Fach i: rot, blau, grün, lila)
//                                                (s.zeichen/wiggle: Tierzeichen hüpft → Kern-Wackeln, kein Frame)
//   kita:waschrinne             20×14 → 40×28   s.open ≤ 0 (Hähne zu)
//   kita:waschrinne.an.0/.1     Tag …waschrinne.an, s.open > 0 (Wasser läuft, 2 Bilder)
//   kita:morgenkreis            40×4  → 80×16   Pivot (0,16): Kissen ragen bis 4 px über das Rechteck
//   kita:morgenkreis.hopsen.0–3 Tag …morgenkreis.hopsen, s.wiggle > 0 (Kissen hüpfen versetzt)
//   kita:bauecke                30×16 → 60×32   s.turm = 2 (Ausgangszustand)
//   kita:bauecke.turm0/1/3/4                     s.turm = n (Klötzchenturm mit Dach)
//   kita:puppenecke             24×20 → 48×40   s.open ≤ 0
//   kita:puppenecke.winken.0/.1 Tag …puppenecke.winken, s.open > 0 (Puppe winkt, `up` 0/1)
//   kita:maltisch               36×12 → 72×34   Pivot (0,34): Stiftebecher ragt 5 px hoch
//   kita:bilderwand             40×12 → 80×24   Korkleiste ohne Bilder (Hintergrund, wenn S.ext.kita.bilder da sind)
//   kita:bilderwand.leer                         keine Bilder: drei Pins und Leiste (Ausgangsbild)
//   kita:bilderwand.blatt.<m>    8×8  → 16×16   ein angepinntes Bild, m = sonne|katze|haus|blume|regenbogen;
//                                                Overlay zeichnet es an (x+2+i·9, y+2) für i < 4 (BUNT, 00-pack K.motiv)
//   kita:essenswagen            18×16 → 36×38   Pivot (0,38): Deckel zu
//   kita:essenswagen.offen                       s.open > 0 (Deckel 3 px angehoben, Suppe sichtbar)
//   kita:schlafmatten           30×4  → 60×12   Pivot (0,12): Kissen ragen 2 px hoch
//   kita:schlafmatten.plustern                   s.wiggle > 0 (Kissen größer)
//   pose.kita:mittagsschlaf.k8/k9/k10 64×24     Pose kita:mittagsschlaf auf der Matte: Kissen, Decke mit Körperbuckel,
//                                                Unterarm; Pivot (24,14) = Fußpunkt; Schlüsselrampen cloth1/skin
//   kita:perlenrahmen           20×22 → 40×44   s.perlen = 0 (alle Perlen links)
//   kita:perlenrahmen.perlen1…15                 s.perlen = n (die ersten n Perlen rechts, zeilenweise zu 3)
//   kita:turnmatte              34×5  → 68×10   ruhig
//   kita:turnmatte.federn                        s.wiggle > 0, Ausschlag b = 1 (Matte gedrückt)
//   kita:schultafel             30×18 → 60×36   s.bild = 0 (Kreide-Sonne)
//   kita:schultafel.<m>                          s.bild = 1–4: katze, haus, blume, regenbogen
//   kita:matschkueche           22×16 → 44×32   s.kuchen = 1 (Ausgangszustand)
//   kita:matschkueche.kuchen0/2/3                s.kuchen = n Matschkuchen
//   kita:klettergeruest         34×34 → 68×68   Fahne ruhig
//   kita:klettergeruest.flattern.0/.1  Tag, s.wiggle > 0 (Fahne flattert, fl 0/1)
//   kita:sandkasten             34×8  → 68×22   Pivot (0,22): Eimer und Schaufel ragen 3 px hoch
//   kita:laterne                10×28 → 20×56   s.on = true (Ausgangszustand)
//   kita:laterne.aus                             s.on = false
//   kita:laterne.leuchten                        nur das leuchtende Glas, gleiche Größe/Anker → glowSprite
//                                                (heute Render-Haken 'kita:leuchten' in 20-ort.js)
//   kita:lampe                  10×7  → 20×14   s.on (an, Deckenlampe)
//   kita:lampe.aus                               s.on = false
//   kita:glocke                 10×30 → 20×60   ruhig
//   kita:glocke.laeuten.0–3     Tag …glocke.laeuten, s.wiggle > 0 (Glocke schwingt, sw −2…2)
//   kita:brotdose               10×7  → 20×16   Pivot (0,16): Deckel zu
//   kita:brotdose.offen                          s.open > 0 (Deckel 2 px hoch, Brot sichtbar)
//   kita:bild                   12×10 → 24×20   s.motiv = 0 (Sonne)
//   kita:bild.<m>                                s.motiv = 1–4: katze, haus, blume, regenbogen
// Hand-Dinge (items, Pivot = Handpunkt F.handR, Plan: Slice „griff“):
//   item.kita:brotdose           7×5  → 14×10   Pivot (6,6)   (draw: box(x−3, y−3, 7, 5))
//   item.kita:bild               4×8  →  8×16   Pivot (2,12)  (draw: R(x−1, y−6, 4, 8))
// Partikel (particles, Pivot = Partikelpunkt):
//   p.kita:matsch                2×2 →  4×4     Pivot (0,0)
//   p.kita:klotz.0–3             3×3 →  6×6     Pivot (2,2), Farbvarianten rot/gelb/blau/grün (p.seed·4)
//   p.kita:kreide                1×1 →  2×2     Pivot (0,0)
// Symbole (icons, 7×7 → 14×14): icon.kita:ort (auch Ortssymbol in 20-ort.js), icon.kita:hand,
//   icon.kita:brotdose, icon.kita:bild
// Posen sonst nur arms/bob/anchor/fx (kein Bild); keine species/looks/charLayers/faces.
import { RAMPS, KEY, hd, Sprite } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { contactSheet } from '../../../../tools/pixel/lib.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const R = RAMPS;
// Zusammengesetzte Rampen, nur aus Palettentönen: [Umriss, Schatten, Grund, Licht, Glanz]
const PINE = ['#7a5048', '#dfa772', '#f2c88e', '#f7e6c6', '#fffaf2'];     // Kiefer, hell (wood4 als Grund)
const WOODD = ['#5e3a3c', '#6e4434', '#a8703f', '#c98b55', '#dfa772'];    // C.woodDark als Grund
const CORK = ['#5e3a3c', '#c98b55', '#dfa772', '#f2c88e', '#f7e6c6'];      // Kork (wood3 als Grund)
const METAL = ['#454760', '#a3a3ad', '#d6d6de', '#fffaf2', '#ffffff'];     // C.greyLight als Grund
const DARKM = ['#454760', '#454760', '#6f6f7c', '#a3a3ad', '#d6d6de'];     // C.greyDark als Grund
const BOARD = ['#24553e', '#24553e', '#2c6648', '#459458', '#5aa845'];     // Tafelgrün
const LAMP_ON = R.lamp;
const LAMP_OFF = ['#7a5048', '#d9bb92', '#ead2ac', '#f7e6c6', '#fffaf2'];
const DOLL = R.skinPale;
const MOTIVE = ['sonne', 'katze', 'haus', 'blume', 'regenbogen'];

/** Kiste (x,y,w,h inkl. Umriss) als eigenes Teil mit Rampenumriss. */
function kiste(s, x, y, w, h, ramp, opts = {}) {
  s.part((p) => p.box(x + 1, y + 1, w - 2, h - 2, ramp, { outline: false, ...opts }), ramp);
  return s;
}
/** Schmale Stange/Bein (ohne Glanzpunkt), mit Umriss. */
function stab(s, x, y, w, h, ramp) {
  s.part((p) => {
    p.rect(x, y, w, h, ramp[2]);
    if (w > 2) { p.rect(x, y, 1, h, ramp[3]); p.rect(x + w - 1, y, 1, h, ramp[1]); }
    else p.rect(x + w - 1, y, 1, h, ramp[1]);
  }, ramp);
  return s;
}

// ------------------------------------------------------------------ Motive (Kinderbilder 12×10)
const MOTIV_ROWS = {
  sonne: [
    '....o..o....',
    '.o..yyyy..o.',
    '...yYyyyy...',
    '..yYyyyyyy..',
    'o.ykyyyyky.o',
    'o.yyyyyyyy.o',
    '..yyoyyoyy..',
    '...yyooyy...',
    '.o..yyyy..o.',
    '....o..o....',
  ],
  katze: [
    '............',
    '..o...o.....',
    '..oo.oo.....',
    '..ooooo.....',
    '..okoko.....',
    '..oopoo..o..',
    '...ooo...o..',
    '..ooooo.o...',
    '..oooooo....',
    '..oo.oo.....',
  ],
  haus: [
    '.....rr.....',
    '....rrrr....',
    '...rrrrrr...',
    '..rrrrrrrr..',
    '.rrrrrrrrrr.',
    '..bbbbbbbb..',
    '..bwwbbyyb..',
    '..bwwbbyyb..',
    '..bbbbbyyb..',
    '..bbbbbyyb..',
  ],
  blume: [
    '....pp......',
    '...pppp.....',
    '..ppyypp....',
    '..ppyypp....',
    '...pppp.....',
    '....gp......',
    '....g..gg...',
    '.gg.g.gg....',
    '..ggg.......',
    '....g.......',
  ],
  regenbogen: [
    '...rrrrrr...',
    '.rrrrrrrrrr.',
    'rrryyyyyyrrr',
    'rryyyyyyyyrr',
    'rryybbbbyyrr',
    'ryybb..bbyyr',
    'ryyb....byyr',
    'ryyb....byyr',
    'ryyb....byyr',
    '............',
  ],
};
const BUNT = { y: 'yellow2', Y: 'yellow4', o: 'orange2', r: 'red2', b: 'blue2', g: 'green2', p: 'pink2', k: 'ink', w: 'glass2' };
const KREIDE = { y: 'fire4', Y: 'yellow4', o: 'orange4', r: 'coral4', b: 'blue4', g: 'green4', p: 'pink4', k: 'cream3', w: 'cream3' };
/** Motiv m (Name) bei (x,y), Pixelgröße k (1 = 12×10, 2 = 24×20). */
function motiv(s, m, x, y, pal, k = 1) {
  MOTIV_ROWS[m].forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch !== '.') s.rect(x + i * k, y + j * k, k, k, pal[ch]);
  }));
  return s;
}

// ------------------------------------------------------------------ Garderobe
const TIER_ROWS = [
  { rows: ['...yy.', '...ykO', 'y..yy.', 'yyyyy.', '.yyyy.', '..ZZ..'], pal: { y: 'yellow2', k: 'ink', O: 'orange2', Z: 'yellow1' } },
  { rows: ['......', 'B..bb.', 'bbbbkb', 'bbbbbb', 'B..bB.', '......'], pal: { b: 'blue2', B: 'blue1', k: 'ink' } },
  { rows: ['..kk..', '.rHrr.', 'rdrrdr', 'rrrrrr', 'rdrrdr', '.rrrr.'], pal: { r: 'red2', H: 'red4', d: 'red0', k: 'ink' } },
  { rows: ['.tt...', 'tssT..', 'tTst.k', '.ttt.b', 'bbbbbb', '......'], pal: { t: 'teal2', s: 'teal0', T: 'teal3', b: 'walnut2', k: 'ink' } },
];
const PACK = [R.red, R.blue, R.green, R.lilac];
function garderobe(haken) {
  const s = hd(30, 24);
  // Bank mit Beinen (hinten), dann Schrank, dann Bankbrett vorn
  stab(s, 3, 40, 4, 7, R.wood); stab(s, 53, 40, 4, 7, R.wood);
  s.part((p) => {
    p.box(1, 1, 58, 33, PINE, { outline: false });
    p.rect(2, 2, 56, 1, PINE[4]);
    for (let i = 0; i < 4; i++) {
      const fx = 4 + i * 14;
      p.rect(fx, 6, 10, 16, PINE[1]);              // Fach
      p.rect(fx, 6, 10, 2, R.wood[1]);             // Schatten oben im Fach
      p.rect(fx, 6, 1, 16, R.wood[1]);
      p.rect(fx, 22, 10, 1, PINE[3]);              // Fachkante
      p.rect(fx + 4, 8, 2, 2, R.steel[2]).set(fx + 4, 8, R.steel[3]); // Haken
      // Schildchen mit Tierzeichen
      p.rrect(fx + 1, 24, 8, 8, R.cream[2], 1);
      p.rect(fx + 1, 31, 8, 1, R.cream[1]).rect(fx + 8, 25, 1, 6, R.cream[1]);
      p.ascii(TIER_ROWS[i].rows, TIER_ROWS[i].pal, fx + 2, 25);
    }
  }, PINE);
  for (let i = 0; i < 4; i++) {
    if (!(haken & (1 << i))) continue;
    const fx = 4 + i * 14, ramp = PACK[i];
    s.part((p) => {
      p.rect(fx + 3, 8, 4, 2, ramp[0]).rect(fx + 4, 9, 2, 1, null);           // Schlaufe am Haken
      p.rrect(fx + 1, 10, 8, 11, ramp[2], 3);
      p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });
      p.rrect(fx + 2, 10, 6, 5, ramp[3], 2).rect(fx + 2, 14, 6, 1, ramp[1]); // Klappe
      p.rect(fx + 3, 10, 2, 1, ramp[4]);
      p.rect(fx + 3, 16, 4, 3, ramp[1]).rect(fx + 3, 16, 4, 1, ramp[3]);     // Tasche
      p.set(fx + 4, 15, R.cream[3]).set(fx + 5, 15, R.cream[3]);            // Verschluss
    }, ramp);
  }
  // Bankbrett
  kiste(s, 0, 33, 60, 7, R.wood);
  s.rect(2, 34, 56, 1, R.wood[4]);
  return s;
}

// ------------------------------------------------------------------ Waschrinne
function waschrinne(an, phase = 0) {
  const s = hd(20, 14);
  for (const hx of [9, 27]) {
    s.part((p) => {
      p.rect(hx, 2, 2, 8, METAL[2]).rect(hx + 1, 2, 1, 8, METAL[1]);
      p.rect(hx, 1, 7, 2, METAL[2]).rect(hx, 1, 6, 1, METAL[3]);
      p.rect(hx + 5, 3, 2, 1, METAL[1]);
      p.rect(hx - 2, 4, 2, 2, hx < 20 ? R.red[2] : R.blue[2]);              // Griff warm/kalt
    }, DARKM);
  }
  // Beine
  stab(s, 5, 20, 4, 7, DARKM); stab(s, 31, 20, 4, 7, DARKM);
  // Becken
  s.part((p) => {
    p.box(1, 9, 38, 11, R.porcelain, { outline: false, r: 1 });
    p.rect(2, 10, 36, 1, R.porcelain[4]);
    p.rect(4, 11, 32, 1, R.porcelain[0]);
    p.rect(4, 12, 32, 4, an ? R.water[2] : R.porcelain[1]);
    if (an) {
      p.rect(4, 12, 32, 1, R.water[3]);
      for (let x = 6 + phase * 3; x < 34; x += 7) p.rect(x, 13, 2, 1, R.water[4]);
    } else p.rect(18, 15, 4, 1, R.steel[1]);
    p.rect(2, 17, 36, 1, R.porcelain[3]);
  }, R.porcelain);
  if (an) {
    for (const wx of [15, 32]) {
      s.rect(wx, 3, 2, 9, R.water[2]).rect(wx, 3, 1, 9, R.water[3]);
      for (let y = 4 + phase; y < 12; y += 3) s.set(wx + 1, y, R.water[4]);
      s.set(wx - 1, 11, R.water[3]).set(wx + 2, 11 - phase, R.water[4]);
    }
  }
  return s;
}

// ------------------------------------------------------------------ Morgenkreis
const CUSH = [R.red, R.blue, R.yellow];
function morgenkreis(hops = [0, 0, 0]) {
  const s = new Sprite(80, 16);
  s.part((p) => {
    p.rrect(1, 10, 78, 5, R.orange[2], 2);
    p.shadeShape(R.orange[2], R.orange, { depth: 1, highlight: 1 });
    p.rect(3, 10, 74, 1, R.orange[4]);
    for (let x = 5; x < 76; x += 6) p.rect(x, 12, 2, 1, R.yellow[3]);   // Webmuster
    for (let x = 8; x < 74; x += 12) p.set(x, 13, R.orange[1]);
  }, R.orange);
  for (let i = 0; i < 3; i++) {
    const cx = 8 + i * 28, top = 6 - 2 * hops[i], r = CUSH[i];
    s.part((p) => {
      p.rrect(cx, top, 11, 4, r[2], 1);
      p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
      p.rect(cx + 2, top, 3, 1, r[4]);
      p.set(cx + 5, top + 2, r[1]);
    }, r);
  }
  return s;
}

// ------------------------------------------------------------------ Bauecke
const TURM = [R.yellow, R.red, R.blue, R.green];
function bauecke(n) {
  const s = hd(30, 16);
  // Klötze in der Kiste (hinten)
  kiste(s, 4, 13, 7, 7, R.red); kiste(s, 12, 11, 7, 9, R.blue); kiste(s, 20, 15, 7, 5, R.green);
  // Spielkiste
  s.part((p) => {
    p.box(1, 19, 26, 12, R.wood, { outline: false });
    p.rect(2, 19, 24, 1, R.wood[4]);
    p.rect(2, 24, 24, 1, R.wood[1]).rect(2, 25, 24, 1, R.wood[3]);      // Brettfuge
    p.rect(12, 21, 4, 2, R.wood[1]).rect(12, 21, 4, 1, R.wood[0]);      // Griffloch
  }, R.wood);
  // Turm
  let top = 0, cx = 0;
  for (let i = 0; i < n; i++) {
    const bx = 36 + 2 * (i % 2), by = 24 - 6 * i, r = TURM[i];
    s.part((p) => {
      p.box(bx + 1, by + 1, 10, 6, r, { outline: false });
      p.rect(bx + 5, by + 3, 2, 2, r[3]).set(bx + 6, by + 4, r[1]);     // Bildchen auf dem Klotz
    }, r);
    top = by; cx = bx + 6;
  }
  if (n > 0) {
    s.part((p) => {
      p.poly([[cx - 5, top + 1], [cx + 5, top + 1], [cx, top - 4]], R.orange[2]);
      p.shadeShape(R.orange[2], R.orange, { depth: 1, highlight: 1 });
    }, R.orange);
  }
  // kleiner lila Klotz
  kiste(s, 52, 26, 8, 6, R.lilac);
  return s;
}

// ------------------------------------------------------------------ Puppenecke
function puppenecke(arm = -1) {
  const s = hd(24, 20);
  stab(s, 3, 1, 4, 30, WOODD);                                           // Pfosten
  // Bett
  stab(s, 7, 35, 4, 4, R.pink); stab(s, 37, 35, 4, 4, R.pink);
  s.part((p) => {
    p.box(5, 25, 38, 10, R.pink, { outline: false });
    p.rect(6, 25, 36, 1, R.pink[4]);
    p.rect(6, 29, 36, 1, R.pink[1]).rect(6, 30, 36, 1, R.pink[3]);
  }, R.pink);
  // Kissen und Puppenkopf
  s.part((p) => { p.rrect(28, 21, 13, 5, R.cream[3], 2); p.shadeShape(R.cream[3], R.cream, { depth: 1, highlight: 0 }); }, R.cream);
  s.part((p) => {
    p.rrect(31, 16, 9, 9, DOLL[2], 2);
    p.shadeShape(DOLL[2], DOLL, { depth: 1, highlight: 1 });
    p.rect(31, 16, 9, 3, R.orange[2]).rect(31, 19, 2, 2, R.orange[2]).rect(38, 19, 2, 1, R.orange[2]);
    p.rect(33, 16, 4, 1, R.orange[3]).set(35, 17, R.orange[1]);
    p.eye(33, 20, { w: 1, h: 2 }).eye(37, 20, { w: 1, h: 2 });
    p.set(32, 22, 'cheek').set(39, 22, 'cheek');
    p.rect(35, 23, 2, 1, 'mouth');
  }, R.orange);
  // Decke
  s.part((p) => {
    p.rrect(6, 20, 26, 7, R.cream[3], 1);
    p.shadeShape(R.cream[3], R.cream, { depth: 1, highlight: 0 });
    p.rect(6, 22, 26, 2, R.blue[2]).rect(6, 22, 26, 1, R.blue[3]);
    p.rect(7, 20, 22, 1, R.cream[4]);
  }, R.cream);
  if (arm >= 0) {
    s.part((p) => { p.rect(41, 12 - 2 * arm, 2, 6, DOLL[2]); p.rect(41, 12 - 2 * arm, 2, 2, DOLL[3]); }, DOLL);
  }
  // Himmel mit Rüschen
  s.part((p) => {
    p.box(3, 1, 25, 7, R.pink, { outline: false });
    p.rect(4, 1, 23, 1, R.pink[4]);
    p.pattern(5, 3, 21, 3, R.pink[3], { kind: 'dots', step: 4, only: R.pink[2] });
    for (let x = 4; x < 27; x += 5) p.rect(x, 8, 3, 1, R.pink[2]).rect(x + 1, 9, 1, 1, R.pink[2]);
  }, R.pink);
  return s;
}

// ------------------------------------------------------------------ Maltisch
function maltisch() {
  const s = new Sprite(72, 34);
  const oy = 10;
  // Stifte im Becher
  const STIFT = [[62, 4, R.red], [65, 1, R.yellow], [68, 4, R.green]];
  for (const [x, y, r] of STIFT) s.part((p) => { p.rect(x, y, 2, 10, r[2]); p.rect(x, y, 1, 10, r[3]); p.rect(x, y, 2, 1, r[1]); }, r);
  kiste(s, 59, 7, 12, 10, R.blue);
  s.rect(61, 10, 8, 1, R.blue[3]);
  // Beine
  stab(s, 5, oy + 10, 4, 14, WOODD); stab(s, 63, oy + 10, 4, 14, WOODD);
  // Platte
  s.part((p) => {
    p.box(1, oy + 4, 70, 6, PINE, { outline: false });
    p.rect(2, oy + 4, 68, 1, PINE[4]);
  }, PINE);
  // Papier mit Gekritzel
  for (const [x, c] of [[12, R.red[2]], [38, R.blue[2]]]) {
    s.rect(x, oy + 2, 18, 2, R.cream[3]).rect(x, oy + 3, 18, 1, R.cream[1]);
    s.rect(x + 5, oy + 2, 3, 1, c).rect(x + 10, oy + 2, 2, 1, R.green[2]);
  }
  // Hocker
  for (const [x, r] of [[6, R.red], [54, R.yellow]]) {
    stab(s, x + 2, oy + 18, 2, 6, r); stab(s, x + 8, oy + 18, 2, 6, r);
    s.part((p) => { p.rect(x + 1, oy + 16, 10, 2, r[2]); p.rect(x + 1, oy + 16, 10, 1, r[3]); }, r);
  }
  return s;
}

// ------------------------------------------------------------------ Bilderwand
function bilderwand(leer) {
  const s = hd(40, 12);
  s.part((p) => {
    p.box(1, 1, 78, 22, WOODD, { outline: false });
    p.rect(3, 3, 74, 18, CORK[2]);
    p.rect(3, 3, 74, 1, CORK[1]).rect(3, 3, 1, 18, CORK[1]);
    p.pattern(4, 4, 73, 17, CORK[3], { kind: 'dots', step: 5, only: CORK[2] });
    if (leer) {
      for (const [x, r] of [[12, R.red], [40, R.blue], [66, R.green]]) p.rect(x, 6, 2, 2, r[2]).set(x, 6, r[4]).set(x + 1, 8, r[0]);
      p.rect(6, 18, 68, 1, CORK[0]).rect(6, 19, 68, 1, CORK[3]);
    }
  }, WOODD);
  return s;
}
function blatt(m) {
  const s = new Sprite(16, 16);
  s.part((p) => {
    p.rect(1, 1, 14, 14, R.cream[3]);
    p.rect(14, 2, 1, 13, R.cream[1]).rect(2, 14, 12, 1, R.cream[1]);
    motiv(p, m, 2, 4, BUNT);
  }, R.cream);
  s.rect(6, 0, 3, 2, R.red[2]).set(6, 0, R.red[4]);
  return s;
}

// ------------------------------------------------------------------ Essenswagen
function essenswagen(offen) {
  const s = new Sprite(36, 38);
  const oy = 6, lid = offen ? 6 : 0;
  // Gestell
  stab(s, 3, oy + 19, 2, 8, DARKM); stab(s, 31, oy + 19, 2, 8, DARKM);
  s.part((p) => { p.rect(3, oy + 24, 30, 2, METAL[2]); p.rect(3, oy + 24, 30, 1, METAL[3]); }, DARKM);
  // Obst unten
  s.part((p) => { p.ellipse(11, oy + 21.5, 3, 2.5, R.red[2]); p.shadeShape(R.red[2], R.red, { depth: 1 }); p.set(10, oy + 20, R.red[4]); }, R.red);
  s.part((p) => { p.ellipse(18.5, oy + 22, 3.5, 2, R.yellow[2]); p.shadeShape(R.yellow[2], R.yellow, { depth: 1 }); }, R.yellow);
  s.part((p) => { p.ellipse(25.5, oy + 21.5, 2.5, 2.5, R.green[2]); p.shadeShape(R.green[2], R.green, { depth: 1 }); p.set(25, oy + 20, R.green[4]); }, R.green);
  s.rect(11, oy + 18, 1, 1, R.walnut[2]);
  // Räder
  for (const wx of [3, 32]) s.part((p) => { p.circle(wx, oy + 29, 2, R.charcoal[2]); p.set(wx, oy + 29, R.steel[3]); p.set(wx - 1, oy + 28, R.charcoal[3]); }, R.charcoal);
  // Ablage oben
  s.part((p) => { p.box(1, oy + 14, 34, 5, METAL, { outline: false }); }, DARKM);
  // Topf
  s.part((p) => {
    p.rect(6, oy + 7, 2, 3, R.orange[1]).rect(28, oy + 7, 2, 3, R.orange[1]);   // Griffe
    p.box(9, oy + 4, 18, 10, R.orange, { outline: false, r: 2 });
    p.rect(10, oy + 4, 16, 1, R.orange[4]);
    p.rect(10, oy + 9, 16, 1, R.orange[1]);
  }, R.orange);
  if (offen) {
    s.rect(10, oy + 4, 16, 2, R.yellow[3]).rect(12, oy + 4, 2, 1, R.yellow[4]).set(19, oy + 5, R.green[2]).set(22, oy + 4, R.orange[3]);
  }
  // Deckel
  s.part((p) => {
    p.rrect(7, oy + 2 - lid, 22, 3, R.steel[2], 1);
    p.rect(8, oy + 2 - lid, 20, 1, R.steel[3]);
    p.rect(16, oy - lid, 4, 2, R.steel[1]).set(16, oy - lid, R.steel[3]);
  }, R.steel);
  return s;
}

// ------------------------------------------------------------------ Schlafmatten
const MAT = [R.blue, R.pink, R.yellow];
function schlafmatten(big) {
  const s = new Sprite(60, 12);
  s.part((p) => {
    for (let i = 0; i < 3; i++) {
      const r = MAT[i], x = 1 + i * 20 - (i ? 1 : 0), w = i === 0 ? 19 : (i === 2 ? 19 : 20);
      p.rect(x, 6, w, 5, r[2]).rect(x, 6, w, 1, r[3]).rect(x, 10, w, 1, r[1]);
      p.rect(x + 1, 6, 2, 1, r[4]);
    }
    p.rect(19, 6, 1, 5, R.blue[1]).rect(39, 6, 1, 5, R.pink[1]);         // Nähte
  }, 'auto');
  for (const px of [3, 43]) {
    s.part((p) => {
      p.rrect(px, 2 - 2 * big, 13 + 2 * big, 4 + 2 * big, R.cream[3], 2);
      p.shadeShape(R.cream[3], R.cream, { depth: 1, highlight: 0 });
      p.rect(px + 2, 2 - 2 * big, 4, 1, R.cream[4]);
      p.set(px + 2, 3, R.steel[3]);
    }, R.cream);
  }
  return s;
}

// ------------------------------------------------------------------ Pose Mittagsschlaf (auf der Matte)
// pose.kita:mittagsschlaf.<k>: Kissen (fest, creme), Decke mit Brust- und Fußbuckel (Schlüsselrampe cloth1, wird in
// Hemdfarbe umgefärbt), Unterarm (Ärmel cloth1, Hand skin) auf dem Bauch. Pivot = Fußpunkt (F.x, F.y). Der Kopf kommt
// aus den Kern-Ebenen an (F.x − 8, F.y − hh + 2) wie bei 'lie' und liegt auf dem Kissen; Matte: slots [11], sitY 6
// (Mattenoberkante 3 logische px unter dem Fußpunkt).
const HEADS = { k8: [8, 7], k9: [9, 8], k10: [10, 9] };          // Kopf w×h logisch (plan/04 §6.1)
function mittagsschlaf(k) {
  const [hw, hh] = HEADS[k];
  const OX = 24, OY = 14;                                          // Pivot im Bild (HD-px)
  const s = new Sprite(64, 24);
  const X = (x) => OX + x, Y = (y) => OY + y;                     // HD relativ zum Fußpunkt → Bild
  const M = 6;                                                     // Mattenoberkante
  const hr = -16 + 2 * hw;                                         // rechte Kopfkante (Kopf unten bei +4)
  const top = -2 * hh + 8;                                         // Brustbuckel (k9: −8, Kopf oben −12)
  const end = hr + 2 * hw + 14;                                    // Fußende (k9: 34)
  const K = KEY.cloth1, SK = KEY.skin;
  // Kissen unter dem Kopf, ragt links, rechts und unten heraus
  s.part((p) => {
    p.rrect(X(-23), Y(-3), hr + 28, M + 4, R.cream[3], 3);
    p.shadeShape(R.cream[3], R.cream, { depth: 1, highlight: 1 });
    p.rect(X(-21), Y(-2), 3, 1, R.cream[4]);
    p.rect(X(-20), Y(M), hr + 20, 1, R.cream[1]);                  // Delle unter dem Kopf
  }, R.cream);
  // Decke: Schulter, Brust/Bauch (Buckel), Beine tiefer, Füße als kleiner Buckel am Ende
  s.part((p) => {
    p.poly([
      [X(hr - 3), Y(M + 2)], [X(hr - 3), Y(-1)], [X(hr - 1), Y(top + 3)], [X(hr + 2), Y(top)],
      [X(hr + 13), Y(top)], [X(hr + 16), Y(top + 2)], [X(end - 8), Y(top + 5)], [X(end - 6), Y(top + 2)],
      [X(end - 2), Y(top + 2)], [X(end), Y(top + 5)], [X(end), Y(M + 2)],
    ], K[3]);
    p.shadeShape(K[3], K, { depth: 1, highlight: 1 });
    // Umschlag am Hals (helle Kante), Punkte, Falte zwischen Bauch und Beinen, Saum über der Matte
    for (let y = top + 3; y < M + 1; y++) p.set(X(hr - 2), Y(y), K[4]).set(X(hr - 1), Y(y), K[4]);
    p.pattern(X(hr + 4), Y(top + 4), end - hr - 6, M - top - 4, K[4], { kind: 'dots', step: 5, only: K[3] });
    p.set(X(end - 8), Y(top + 6), K[2]).set(X(end - 7), Y(top + 7), K[2]);
    p.rect(X(hr - 2), Y(M + 1), end - hr + 1, 1, K[1]);
  }, K);
  // Unterarm liegt auf der Decke (Oberarm darunter), Hand auf dem Bauch
  s.part((p) => {
    p.rrect(X(hr + 5), Y(top + 1), 8, 3, K[2], 1).rect(X(hr + 6), Y(top + 3), 6, 1, K[1]);
    p.rrect(X(hr + 12), Y(top + 1), 4, 4, SK[2], 1);
    p.rect(X(hr + 12), Y(top + 1), 3, 1, SK[3]).set(X(hr + 15), Y(top + 3), SK[1]);
  }, K);
  return { s, pivot: { x: OX, y: OY } };
}

// ------------------------------------------------------------------ Perlenrahmen
const PERLE = [R.red, R.yellow, R.blue, R.green, R.pink];
function perle(p, x, y, r) {
  p.rect(x + 1, y, 2, 1, r[3]);
  p.set(x, y + 1, r[3]).set(x + 1, y + 1, r[4]).set(x + 2, y + 1, r[2]).set(x + 3, y + 1, r[1]);
  p.set(x, y + 2, r[2]).set(x + 1, y + 2, r[2]).set(x + 2, y + 2, r[1]).set(x + 3, y + 2, r[0]);
  p.set(x + 1, y + 3, r[1]).set(x + 2, y + 3, r[0]);
}
function perlenrahmen(moved) {
  const s = hd(20, 22);
  stab(s, 5, 37, 3, 6, R.wood); stab(s, 32, 37, 3, 6, R.wood);
  s.part((p) => {
    p.box(1, 1, 38, 36, R.wood, { outline: false });
    p.rect(2, 1, 36, 1, R.wood[4]);
    p.rect(4, 4, 32, 30, R.cream[3]);
    p.rect(4, 4, 32, 1, R.cream[1]).rect(4, 4, 1, 30, R.cream[1]);
    p.rect(4, 33, 32, 1, R.wood[1]).rect(35, 4, 1, 30, R.cream[2]);
    for (let r = 0; r < 5; r++) {
      const ry = 6 + r * 6;
      p.rect(4, ry + 1, 32, 1, R.steel[2]).rect(4, ry + 2, 32, 1, R.steel[1]);
      for (let i = 0; i < 3; i++) {
        const n = r * 3 + i, right = n < moved;
        perle(p, right ? 22 + i * 4 : 6 + i * 4, ry, PERLE[r]);
      }
    }
  }, R.wood);
  return s;
}

// ------------------------------------------------------------------ Turnmatte
function turnmatte(b) {
  const s = hd(34, 5);
  s.part((p) => {
    const y = 3 + 2 * b, h = 6 - 2 * b;
    p.rrect(1, y, 66, h, R.blue[2], 2);
    p.shadeShape(R.blue[2], R.blue, { depth: 1, highlight: 1 });
    p.rect(3, y, 62, 1, R.blue[4]);
    for (let x = 16; x < 64; x += 16) p.rect(x, y + 1, 1, h - 2, R.blue[1]).rect(x + 1, y + 1, 1, h - 2, R.blue[3]);
  }, R.blue);
  return s;
}

// ------------------------------------------------------------------ Schultafel
function schultafel(m) {
  const s = hd(30, 18);
  s.part((p) => {
    p.box(1, 1, 58, 34, WOODD, { outline: false });
    p.rect(4, 4, 52, 25, BOARD[2]);
    p.rect(4, 4, 52, 2, BOARD[3]).rect(4, 4, 1, 25, BOARD[0]).rect(5, 6, 1, 23, BOARD[0]);
    p.rect(4, 29, 52, 3, R.wood[3]).rect(4, 29, 52, 1, R.wood[4]).rect(4, 31, 52, 1, R.wood[1]);
  }, WOODD);
  motiv(s, m, 18, 7, KREIDE, 2);
  s.rect(10, 27, 4, 2, R.cream[3]).set(13, 28, R.cream[1]);
  s.rect(18, 27, 4, 2, R.pink[4]).set(21, 28, R.pink[3]);
  return s;
}

// ------------------------------------------------------------------ Matschküche
function matschkueche(n) {
  const s = hd(22, 16);
  stab(s, 3, 1, 4, 10, WOODD);                                           // Rückwand-Pfosten
  stab(s, 3, 18, 4, 13, WOODD); stab(s, 37, 18, 4, 13, WOODD);           // Beine
  // Topf mit Matsch und Griff
  s.part((p) => {
    p.rect(20, 3, 7, 2, R.steel[1]).rect(20, 3, 7, 1, R.steel[2]);
    p.box(6, 4, 14, 8, R.steel, { outline: false });
    p.rect(8, 5, 10, 2, R.soil[2]).rect(9, 5, 3, 1, R.soil[3]);
  }, R.steel);
  for (let i = 0; i < n; i++) {
    const x = 24 + i * 6;
    s.part((p) => { p.rrect(x, 6, 6, 4, R.soil[2], 1); p.rect(x + 1, 6, 3, 1, R.soil[3]).set(x + 1, 6, R.soil[4]); p.rect(x, 9, 6, 1, R.soil[1]); }, R.soil);
  }
  // Arbeitsplatte
  s.part((p) => { p.box(1, 11, 42, 7, R.wood, { outline: false }); p.rect(2, 11, 40, 1, R.wood[4]); }, R.wood);
  // Eimer
  s.part((p) => {
    p.poly([[15, 23], [26, 23], [25, 31], [16, 31]], R.red[2]);
    p.shadeShape(R.red[2], R.red, { depth: 1, highlight: 1 });
    p.rect(16, 23, 9, 2, R.soil[2]).rect(17, 23, 4, 1, R.soil[3]);
    p.rect(16, 27, 9, 1, R.red[3]);
  }, R.red);
  return s;
}

// ------------------------------------------------------------------ Klettergerüst
function klettergeruest(fl = -1) {
  const s = hd(34, 34);
  // Fahne
  stab(s, 32, 1, 2, 15, DARKM);
  s.part((p) => {
    if (fl < 0) p.poly([[34, 2], [45, 2], [45, 8], [34, 8]], R.yellow[2]);
    else if (fl === 0) p.poly([[34, 2], [40, 3], [45, 2], [45, 8], [40, 9], [34, 8]], R.yellow[2]);
    else p.poly([[34, 3], [40, 2], [45, 4], [45, 10], [40, 8], [34, 9]], R.yellow[2]);
    p.shadeShape(R.yellow[2], R.yellow, { depth: 1, highlight: 1 });
    p.rect(42, 4 + (fl === 1 ? 2 : 0), 2, 2, R.orange[2]);
  }, R.yellow);
  // Sprossen (hinter den Pfosten)
  for (let i = 0; i < 3; i++) s.part((p) => { p.rect(7, 30 + i * 14, 54, 2, R.steel[2]); p.rect(7, 30 + i * 14, 54, 1, R.steel[3]); }, R.steel);
  // Pfosten
  for (const [x, r] of [[4, R.red], [32, R.blue], [60, R.red]]) {
    s.part((p) => { p.rect(x, 19, 4, 45, r[2]); p.rect(x, 19, 1, 45, r[3]); p.rect(x + 3, 19, 1, 45, r[1]); p.set(x, 20, r[4]); }, r);
    s.part((p) => p.rect(x - 2, 64, 8, 3, R.steel[1]).rect(x - 2, 64, 8, 1, R.steel[2]), R.steel);
  }
  // Balken oben
  s.part((p) => { p.box(2, 14, 64, 6, R.wood, { outline: false }); p.rect(3, 14, 62, 1, R.wood[4]); }, R.wood);
  return s;
}

// ------------------------------------------------------------------ Sandkasten
function sandkasten() {
  const s = new Sprite(68, 22);
  const oy = 6;
  // Sandhügel über dem Rand (hinter dem Kasten)
  s.part((p) => {
    p.rrect(4, oy + 2, 60, 5, R.sand[2], 2);
    p.rect(6, oy + 2, 20, 1, R.sand[4]).rect(30, oy + 2, 18, 1, R.sand[3]);
    p.rect(20, oy + 3, 3, 1, R.sand[1]).rect(44, oy + 4, 2, 1, R.sand[1]);
  }, R.sand);
  // Kasten
  s.part((p) => {
    p.box(1, oy + 4, 66, 11, R.wood, { outline: false });
    p.rect(3, oy + 6, 62, 5, R.sand[2]);
    p.rect(3, oy + 6, 62, 1, R.sand[4]).rect(3, oy + 7, 62, 1, R.sand[3]);
    p.rect(3, oy + 10, 62, 1, R.sand[1]);
    for (const [x, y] of [[16, 8], [38, 9], [54, 8]]) p.rect(x, oy + y, 2, 1, R.sand[1]);
    p.rect(2, oy + 11, 64, 1, R.wood[1]);
    p.rect(2, oy + 4, 64, 1, R.wood[4]);
  }, R.wood);
  // Schaufel steckt im Sand (Stiel oben, blaues Blatt am Rand)
  s.part((p) => { p.rect(12, 1, 2, 7, R.wood[2]); p.rect(13, 1, 1, 7, R.wood[1]); }, R.wood);
  s.part((p) => { p.rrect(10, oy + 2, 6, 5, R.blue[2], 1); p.rect(10, oy + 2, 6, 1, R.blue[3]); p.rect(15, oy + 3, 1, 3, R.blue[1]); }, R.blue);
  // Eimer
  s.part((p) => {
    p.poly([[48, 3], [57, 3], [56, 11], [49, 11]], R.red[2]);
    p.shadeShape(R.red[2], R.red, { depth: 1, highlight: 1 });
    p.rect(49, 3, 7, 2, R.sand[2]).rect(50, 3, 3, 1, R.sand[4]);
  }, R.red);
  return s;
}

// ------------------------------------------------------------------ Laterne, Lampe, Glocke
function laterne(an, nurLicht = false) {
  const s = hd(10, 28);
  const glas = (p) => {
    p.rect(5, 7, 10, 9, an ? LAMP_ON[2] : R.glass[2]);
    if (an) { p.rect(8, 9, 4, 5, LAMP_ON[4]).rect(9, 8, 2, 1, LAMP_ON[3]).rect(5, 15, 10, 1, LAMP_ON[1]); }
    else { p.rect(6, 8, 1, 3, R.glass[4]).set(7, 8, R.glass[3]); p.rect(5, 15, 10, 1, R.glass[1]); }
  };
  if (nurLicht) { glas(s); return s; }
  stab(s, 8, 18, 4, 34, DARKM);
  s.part((p) => { p.rrect(4, 51, 12, 4, R.steel[1], 1); p.rect(5, 51, 10, 1, R.steel[2]); }, R.steel);
  s.part((p) => {
    p.rect(3, 5, 14, 13, R.steel[2]);
    p.rect(3, 5, 14, 1, R.steel[3]).rect(3, 5, 1, 13, R.steel[3]).rect(16, 5, 1, 13, R.steel[1]).rect(3, 17, 14, 1, R.steel[1]);
    glas(p);
    p.rect(9, 7, 2, 9, R.steel[2]);                                    // Sprosse
    p.poly([[2, 5], [17, 5], [13, 1], [6, 1]], R.steel[1]);             // Dach
    p.rect(6, 1, 8, 1, R.steel[2]);
    p.rect(9, 0, 2, 1, R.steel[1]);
  }, R.steel);
  return s;
}
function lampe(an) {
  const s = hd(10, 7);
  const r = an ? LAMP_ON : LAMP_OFF;
  s.rect(9, 0, 2, 6, 'inkSoft');
  s.part((p) => {
    p.poly([[5, 5], [14, 5], [18, 12], [1, 12]], r[2]);
    p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
    p.rect(4, 8, 12, 1, r[4]);
    p.rect(2, 12, 16, 1, an ? LAMP_ON[4] : r[1]);
  }, an ? R.lamp[0] : r);
  return s;
}
function glocke(sw = 0) {
  const s = hd(10, 30);
  stab(s, 8, 9, 4, 47, WOODD);
  s.part((p) => { p.rect(2, 6, 16, 3, R.wood[1]); p.rect(2, 6, 16, 1, R.wood[2]); }, R.wood);
  s.part((p) => { p.rrect(3, 55, 14, 4, R.stone[2], 1); p.rect(4, 55, 12, 1, R.stone[3]); p.rect(4, 58, 12, 1, R.stone[1]); }, R.stone);
  // Glocke: oben am Balken, unten um sw ausgeschwungen
  const b = sw;
  s.part((p) => {
    p.rect(9, 9, 2, 2, R.steel[1]);
    const t = Math.round(b * 0.6);                                     // oben weniger als unten: leichte Neigung
    p.poly([[7 + t, 11], [13 + t, 11], [14 + b, 16], [16 + b, 20], [4 + b, 20], [6 + b, 16]], R.yellow[2]);
    p.shadeShape(R.yellow[2], R.yellow, { depth: 1, highlight: 1 });
    p.rect(8 + t, 12, 1, 4, R.yellow[4]);
    p.rect(4 + b, 19, 12, 1, R.yellow[1]);
  }, R.yellow);
  s.part((p) => p.rect(9 + b, 21, 2, 2, R.yellow[1]).set(9 + b, 21, R.yellow[2]), R.yellow);
  return s;
}

// ------------------------------------------------------------------ Brotdose, Bild
function brotdose(offen) {
  const s = new Sprite(20, 16);
  const oy = 2, lid = offen ? 4 : 0;
  s.part((p) => {
    p.box(1, oy + 5, 18, 8, R.teal, { outline: false, r: 1 });
    p.rect(2, oy + 5, 16, 1, R.teal[4]);
    p.rect(8, oy + 7, 4, 2, R.cream[3]).set(11, oy + 8, R.cream[1]);    // Verschluss
  }, R.teal);
  if (offen) s.rect(4, oy + 4, 12, 2, R.sand[2]).rect(4, oy + 4, 12, 1, R.sand[3]).rect(8, oy + 4, 3, 1, R.green[2]);
  s.part((p) => { p.rrect(2, oy + 2 - lid, 16, 3, R.teal[1], 1); p.rect(3, oy + 2 - lid, 14, 1, R.teal[2]); }, R.teal);
  return s;
}
function bild(m) {
  const s = hd(12, 10);
  s.part((p) => {
    p.box(1, 1, 22, 18, R.wood, { outline: false });
    p.rect(3, 3, 18, 14, R.cream[3]);
    p.rect(3, 3, 18, 1, R.cream[1]).rect(3, 3, 1, 14, R.cream[1]);
    motiv(p, m, 6, 5, BUNT);
  }, R.wood);
  return s;
}

// ------------------------------------------------------------------ Hand-Dinge, Partikel, Symbole
function itemDose() {
  const s = new Sprite(14, 10);
  s.part((p) => {
    p.box(1, 2, 12, 7, R.teal, { outline: false });
    p.rect(1, 1, 12, 2, R.teal[1]).rect(2, 1, 10, 1, R.teal[2]);
    p.rect(6, 4, 2, 2, R.cream[3]);
  }, R.teal);
  return s;
}
function itemBild() {
  const s = new Sprite(8, 16);
  s.part((p) => {
    p.rect(1, 1, 6, 14, R.cream[3]);
    p.rect(1, 1, 6, 1, R.steel[3]).rect(6, 2, 1, 13, R.cream[1]);
    p.rect(2, 4, 2, 2, R.yellow[2]).rect(4, 8, 2, 2, R.red[2]).rect(1, 12, 6, 2, R.green[2]);
  }, R.cream);
  return s;
}
function matsch() {
  const s = new Sprite(4, 4);
  s.rect(1, 0, 2, 1, R.soil[3]).rect(0, 1, 4, 2, R.soil[2]).rect(1, 3, 2, 1, R.soil[1]).set(1, 1, R.soil[4]).set(3, 2, R.soil[1]);
  return s;
}
function klotz(r) {
  const s = new Sprite(6, 6);
  s.box(0, 0, 6, 6, r);
  return s;
}
function kreide() {
  const s = new Sprite(2, 2);
  s.rect(0, 0, 2, 2, R.cream[3]).set(1, 1, R.cream[2]);
  return s;
}
function iconOrt() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.poly([[7, 0], [13, 6], [1, 6]], R.red[2]); p.rect(6, 0, 2, 1, R.red[2]);
    p.shadeShape(R.red[2], R.red, { depth: 1, highlight: 1 });
  }, R.red);
  s.part((p) => { p.rect(2, 7, 10, 3, R.yellow[2]); p.rect(2, 7, 10, 1, R.yellow[3]); p.rect(6, 8, 2, 2, R.glass[2]); }, R.yellow);
  s.part((p) => {
    p.rect(1, 10, 5, 3, R.blue[2]).rect(8, 10, 5, 3, R.blue[2]);
    p.rect(1, 10, 5, 1, R.blue[3]).rect(8, 10, 5, 1, R.blue[3]);
  }, R.blue);
  return s;
}
function iconHand() {
  const s = new Sprite(14, 14);
  const h = R.skinTan;
  s.part((p) => {
    for (const x of [3, 6, 9]) p.rect(x, 1, 2, 6, h[2]).set(x, 1, h[3]);
    p.rect(2, 5, 10, 4, h[2]);
    p.rect(11, 6, 2, 3, h[2]);                                              // Daumen
    p.rect(3, 9, 8, 2, h[2]).rect(4, 11, 5, 2, h[1]);
    p.rect(3, 9, 8, 1, h[1]).rect(2, 5, 1, 4, h[3]);
  }, h);
  return s;
}
function iconDose() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.box(1, 5, 12, 7, R.teal, { outline: false });
    p.rect(2, 3, 10, 2, R.teal[1]).rect(3, 3, 8, 1, R.teal[2]);
    p.rect(4, 7, 2, 2, R.cream[3]);
  }, R.teal);
  return s;
}
function iconBild() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(1, 1, 12, 12, R.cream[3]);
    p.rect(3, 3, 3, 3, R.yellow[2]).set(3, 3, R.yellow[4]);
    p.rect(1, 9, 12, 4, R.green[2]).rect(1, 9, 12, 1, R.green[3]);
    p.rect(3, 8, 2, 1, R.green[2]).rect(8, 8, 2, 1, R.green[2]);
  }, R.cream);
  return s;
}

// Schulbank mit zwei Heften, Kreidetafel, Farblabor und Hüpfspiel im Pausenhof.
function schulbank(n) {
  const s = hd(42, 12);
  for (const x of [5, 74]) stab(s, x, 12, 5, 11, WOODD);
  s.box(4, 11, 76, 8, R.wood).rect(41, 12, 2, 6, R.wood[1]);
  s.box(0, 6, 84, 7, PINE, { r: 1 });
  for (const x of [9, 53]) {
    s.box(x, 2, 22, 7, [R.teal, R.red, R.blue][n], {r: 1});
    s.rect(x + 2, 2, 18, 5, R.cream[4]).rect(x + 10, 2, 1, 5, R.cream[1]);
    s.rect(x + 3, 4, 5, 1, R.blue[3]).rect(x + 12, 4, 6, 1, R.pink[3]);
    s.line(x + 17, 7, x + 24, 1, R.orange[0]).line(x + 17, 8, x + 24, 2, R.yellow[2]);
    s.rect(x + 6, 14, 8, 2, R.walnut[1]).rect(x + 6, 14, 8, 1, R.walnut[3]);
  }
  return s;
}
function lehrtafel(n) {
  const s = hd(58, 28);
  s.box(0, 0, 116, 56, WOODD, { r: 2 }).rect(4, 4, 108, 46, BOARD[2]);
  s.rect(4, 4, 108, 2, BOARD[0]).rect(4, 6, 2, 44, BOARD[0]);
  s.rect(7, 50, 102, 3, R.wood[3]).rect(10, 48, 9, 2, R.cream[3]).rect(22, 48, 6, 2, R.pink[3]);
  s.rect(90, 45, 16, 5, R.steel[1]).rect(90, 44, 16, 4, R.orange[2]);
  const motive = [['sonne', 'blume', 'regenbogen'], ['katze', 'haus', 'katze'], ['blume', 'sonne', 'blume']];
  motive[n].forEach((m, i) => motiv(s, m, 12 + i * 33, 17, KREIDE, 2));
  for (const x of [12, 45, 78]) s.line(x, 37, x + 22, 37, R.cream[4]);
  return s;
}
function labor(n) {
  const s = hd(42, 22);
  for (const x of [5, 74]) stab(s, x, 32, 5, 11, WOODD);
  s.box(3, 26, 78, 13, R.teal).box(0, 22, 84, 6, PINE);
  for (let i = 0; i < 3; i++) {
    const x = 14 + i * 27, r = [R.pink, R.teal, R.yellow][(n + i) % 3];
    s.part((p) => {
      p.rect(x - 3, 7, 7, 8, R.glass[3]).ellipse(x, 16, 7, 6, R.glass[3]);
      p.ellipse(x, 17, 6, 4, r[2]).rect(x - 5, 14, 11, 1, r[3]).rect(x - 4, 7, 9, 2, R.glass[2]);
      p.rect(x - 4, 15, 2, 3, R.cream[4]);
    }, R.glass);
    s.ellipse(x - 3, 3, 2, 2, r[3]).set(x - 4, 2, r[4]).set(x + 2, 1, r[2]);
    s.box(x - 9, 29, 19, 9, R.teal).rect(x - 3, 32, 7, 1, R.cream[2]);
  }
  return s;
}
function huepffeld() {
  const s = hd(50, 6);
  [R.pink, R.teal, R.yellow, R.lilac, R.blue].forEach((r, i) => {
    const x = 2 + i * 20;
    s.box(x, 1, 16, 10, r, { r: 2 }).ellipse(x + 8, 5, 3, 2, r[4]);
  });
  return s;
}
// Eine Bildergeschichte mit drei Kulissen. Auf der Bühne tritt die Katze auf,
// auf dem Sofa blättern zwei Kinder zwischen den großen Buchseiten.
function geschichte(n, buehne) {
  const s = hd(60, buehne ? 45 : 30);
  if (!buehne) {
    for (const x of [9, 100]) s.box(x, 47, 11, 12, R.wood, { r: 2 });
    s.box(4, 8, 112, 42, R.teal, { r: 7, dark: 3, light: 3 });
    for (const x of [10, 61]) {
      s.box(x, 12, 49, 23, R.teal, { r: 5 });
      s.box(x, 35, 49, 10, R.glass, { r: 3 });
    }
    for (const x of [0, 105]) s.box(x, 26, 15, 23, R.teal, { r: 4 });
    s.box(11, 19, 16, 16, R.yellow, { r: 4 });
    s.box(92, 19, 16, 16, R.pink, { r: 4 });
    for (let i = 0; i < 2; i++) {
      const x = 33 + 27 * i;
      s.box(x - 2, 1, 31, 33, R.red, { r: 2 });
      s.box(x, 0, 27, 31, R.cream, { r: 2 });
      motiv(s, MOTIVE[(n + i * 2) % MOTIVE.length], x + 2, 3, BUNT, 2);
      s.rect(x + 5, 25, 16, 1, WOODD[3]).rect(x + 9, 27, 9, 1, WOODD[3]);
    }
    s.rect(58, 29, 4, 10, 'red2');
    return s;
  }
  s.box(3, 5, 114, 84, R.wood, { r: 3 });
  s.box(5, 9, 110, 50, [R.glass, R.lilac, R.yellow][n], { r: 2 });
  motiv(s, ['sonne', 'haus', 'regenbogen'][n], 65, 16, BUNT, 2);
  for (const x of [26, 44, 67, 87]) s.ellipse(x, 56, 20, 7 + x % 8, 'leaf3');
  const x = 33 + n * 11;
  s.ellipse(x + 12, 54, 8, 9, 'orange1');
  motiv(s, 'katze', x, 29, BUNT, 2);
  for (let i = 0; i < 4; i++) {
    const w = 8 + i * 4;
    for (const d of [-1, 1]) {
      const px = d === 1 ? 5 : 114, dx = px + d * w;
      s.poly([[px,9], [dx,9], [px + d * 6,36], [dx,56], [px,56]], i % 2 ? 'red2' : 'red1');
      s.line(dx, 10, px + d * 6, 36, 'red3');
    }
  }
  for (const x of [3, 99]) s.box(x, 35, 18, 5, R.yellow, { r: 1 });
  s.box(0, 0, 120, 11, R.red, { r: 3 });
  for (let x = 9; x < 118; x += 17) s.ellipse(x, 9, 8, 5, 'red2').sparkle(x, 7, 'yellow4', 2);
  s.box(1, 56, 118, 7, R.yellow, { r: 1 });
  s.box(5, 63, 110, 24, R.teal, { r: 2 });
  for (let i = 0; i < 3; i++) {
    const x = 25 + i * 35;
    s.ellipse(x, 75, 12, 9, i === n ? 'yellow3' : 'teal3');
    motiv(s, ['sonne','haus','regenbogen'][i], x - 6, 70, BUNT);
  }
  s.box(1, 85, 118, 5, R.wood, { r: 1 });
  return s;
}

// ------------------------------------------------------------------ Blatt bauen
const sheet = new SheetBuilder('kita');
// plan/04 §2.3: Frame-Namen tragen die Typ-Id samt Präfix ('kita:garderobe'), Doppelpunkte sind erlaubt.
// sheet.mjs (hd/basis) lässt ':' in NAME_RE noch nicht zu; deshalb hier dieselben Prüfungen mit ':' und
// die Frames direkt in die Liste des SheetBuilders (gleiches Format wie add()). Kern-Wunsch: NAME_RE um ':'.
const NAME_OK = /^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/;
function add(name, sprite, { tag = null, pivot = null, duration = 100, logical = null } = {}) {
  if (!NAME_OK.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
  if (!(sprite instanceof Sprite)) throw new Error(`Frame "${name}": kein Sprite`);
  if (sheet.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
  if (logical && (sprite.w !== 2 * logical[0] || sprite.h !== 2 * logical[1])) throw new Error(`Frame "${name}": ${sprite.w}×${sprite.h} statt 2× ${logical}`);
  if (tag && sheet.items.some((i) => i.tag === tag) && sheet.items[sheet.items.length - 1].tag !== tag) throw new Error(`Tag "${tag}" nicht am Stück`);
  sheet.items.push({ name, sprite, tag, pivot, duration });
}
const P = (s) => ({ x: 0, y: s.h });                          // Pivot unten links bei Überhang
for (let n = 0; n < 3; n++) {
  add('kita:theater.' + n, geschichte(n, true), { logical: [60, 45] });
  add('kita:lesesofa.' + n, geschichte(n, false), { logical: [60, 30] });
  add('kita:schulbank.' + n, schulbank(n), { logical: [42, 12] });
  add('kita:lehrtafel.' + n, lehrtafel(n), { logical: [58, 28] });
  add('kita:farbenlabor.' + n, labor(n), { logical: [42, 22] });
}
add('kita:huepffeld', huepffeld(), { logical: [50, 6] });

add('kita:garderobe', garderobe(0), { logical: [30, 24] });
for (let n = 1; n < 16; n++) add(`kita:garderobe.haken${n}`, garderobe(n), { logical: [30, 24] });
add('kita:waschrinne', waschrinne(false), { logical: [20, 14] });
for (let n = 0; n < 2; n++) add(`kita:waschrinne.an.${n}`, waschrinne(true, n), { logical: [20, 14], tag: 'kita:waschrinne.an', duration: 160 });
{ const m = morgenkreis(); add('kita:morgenkreis', m, { pivot: P(m) }); }
[[0, 2, 3], [2, 3, 1], [3, 1, 0], [1, 0, 2]].forEach((h, n) => { const m = morgenkreis(h); add(`kita:morgenkreis.hopsen.${n}`, m, { pivot: P(m), tag: 'kita:morgenkreis.hopsen', duration: 110 }); });
add('kita:bauecke', bauecke(2), { logical: [30, 16] });
for (const n of [0, 1, 3, 4]) add(`kita:bauecke.turm${n}`, bauecke(n), { logical: [30, 16] });
add('kita:puppenecke', puppenecke(), { logical: [24, 20] });
for (let n = 0; n < 2; n++) add(`kita:puppenecke.winken.${n}`, puppenecke(n), { logical: [24, 20], tag: 'kita:puppenecke.winken', duration: 170 });
{ const m = maltisch(); add('kita:maltisch', m, { pivot: P(m) }); }
add('kita:bilderwand', bilderwand(false), { logical: [40, 12] });
add('kita:bilderwand.leer', bilderwand(true), { logical: [40, 12] });
for (const m of MOTIVE) add(`kita:bilderwand.blatt.${m}`, blatt(m), { logical: [8, 8] });
{ const a = essenswagen(false), b = essenswagen(true); add('kita:essenswagen', a, { pivot: P(a) }); add('kita:essenswagen.offen', b, { pivot: P(b) }); }
{ const a = schlafmatten(0), b = schlafmatten(1); add('kita:schlafmatten', a, { pivot: P(a) }); add('kita:schlafmatten.plustern', b, { pivot: P(b) }); }
for (const k of Object.keys(HEADS)) { const { s, pivot } = mittagsschlaf(k); add(`pose.kita:mittagsschlaf.${k}`, s, { pivot }); }
add('kita:perlenrahmen', perlenrahmen(0), { logical: [20, 22] });
for (let n = 1; n < 16; n++) add(`kita:perlenrahmen.perlen${n}`, perlenrahmen(n), { logical: [20, 22] });
add('kita:turnmatte', turnmatte(0), { logical: [34, 5] });
add('kita:turnmatte.federn', turnmatte(1), { logical: [34, 5] });
add('kita:schultafel', schultafel('sonne'), { logical: [30, 18] });
for (const m of MOTIVE.slice(1)) add(`kita:schultafel.${m}`, schultafel(m), { logical: [30, 18] });
add('kita:matschkueche', matschkueche(1), { logical: [22, 16] });
for (const n of [0, 2, 3]) add(`kita:matschkueche.kuchen${n}`, matschkueche(n), { logical: [22, 16] });
add('kita:klettergeruest', klettergeruest(), { logical: [34, 34] });
for (let n = 0; n < 2; n++) add(`kita:klettergeruest.flattern.${n}`, klettergeruest(n), { logical: [34, 34], tag: 'kita:klettergeruest.flattern', duration: 140 });
{ const m = sandkasten(); add('kita:sandkasten', m, { pivot: P(m) }); }
add('kita:laterne', laterne(true), { logical: [10, 28] });
add('kita:laterne.aus', laterne(false), { logical: [10, 28] });
add('kita:laterne.leuchten', laterne(true, true), { logical: [10, 28] });
add('kita:lampe', lampe(true), { logical: [10, 7] });
add('kita:lampe.aus', lampe(false), { logical: [10, 7] });
add('kita:glocke', glocke(0), { logical: [10, 30] });
[3, 0, -3, 0].forEach((sw, n) => add(`kita:glocke.laeuten.${n}`, glocke(sw), { logical: [10, 30], tag: 'kita:glocke.laeuten', duration: 120 }));
{ const a = brotdose(false), b = brotdose(true); add('kita:brotdose', a, { pivot: P(a) }); add('kita:brotdose.offen', b, { pivot: P(b) }); }
add('kita:bild', bild('sonne'), { logical: [12, 10] });
for (const m of MOTIVE.slice(1)) add(`kita:bild.${m}`, bild(m), { logical: [12, 10] });
add('item.kita:brotdose', itemDose(), { pivot: { x: 6, y: 6 } });
add('item.kita:bild', itemBild(), { pivot: { x: 2, y: 12 } });
add('p.kita:matsch', matsch(), { pivot: { x: 0, y: 0 } });
[R.red, R.yellow, R.blue, R.green].forEach((r, n) => add(`p.kita:klotz.${n}`, klotz(r), { pivot: { x: 2, y: 2 } }));
add('p.kita:kreide', kreide(), { pivot: { x: 0, y: 0 } });
add('icon.kita:ort', iconOrt());
add('icon.kita:hand', iconHand());
add('icon.kita:brotdose', iconDose());
add('icon.kita:bild', iconBild());
const schuleIcon = new Sprite(14, 14);
schuleIcon.ascii([
  '......f.......', '......fff.....', '......f.......', '.....ooo......',
  '....oowoo.....', '...oowdwoo....', '..bbboooobb...', '.bbbbbbbbbbb..',
  '.dddddddddddd.', '..bwwbbbbbwwb.', '..bwwbddbbwwb.', '..bbbbddbbbbb.',
  '..bbbbddbbbbb.', '.dddddddddddd.',
], { f: 'red2', o: 'orange2', w: 'cream4', d: 'blue0', b: 'blue2' });
add('ui.ort.kita:schule', schuleIcon, { logical: [7, 7] });

const out = sheet.write(artDir(import.meta.url));
console.log(`kita: ${sheet.items.length} Frames, ${out.size ? JSON.stringify(out.size) : ''} -> ${out.png}`);

if (process.argv.includes('--vorschau')) {
  // Gruppen-Prüfbögen (Tag und Nacht nebeneinander), damit kleine Dinge nicht in riesigen Zellen verschwinden
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const groups = {};
  for (const it of sheet.items) {
    const key = it.sprite.h > 36 ? 'gross' : it.sprite.w > 40 ? 'breit' : 'klein';
    (groups[key] = groups[key] || []).push(it.sprite);
  }
  for (const [k, list] of Object.entries(groups)) {
    const f = contactSheet(join(dir, `kita-${k}.png`), list, { scale: 3, cols: k === 'klein' ? 8 : 6, night: true });
    console.log(`Vorschau: ${f}`);
  }
}
