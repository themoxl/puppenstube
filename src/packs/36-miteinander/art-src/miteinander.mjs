// HD-Grafik für das Pack „miteinander“ (src/packs/36-miteinander.js), plan/04 H2 Teil 1 (nur Grafik).
// Start: node src/packs/36-miteinander/art-src/miteinander.mjs [--vorschau]
//   schreibt ../art/miteinander.png + .json; mit --vorschau zusätzlich Prüfbögen (Tag/Nacht und
//   „heute gegen HD“) nach %TEMP%/puppenstube-pixel/.
//
// Bestand (Frame-Name → Herkunft im Pack-Code). Das Pack hat keine Typen, Orte, Tiere, Hand-Dinge,
// charLayers oder looks; alle Posen außer zweien sind nur Arme/Wippen/Gesicht (keine Frames nötig).
//
//   Symbole (ICONS 7×7 → 14×14, gezeichnet im Rad-Knopf an (x−3, y−4), PS.R.icons 'miteinander:<k>')
//     icon.miteinander:umarmen      ICONS.umarmen     zwei Köpfe (orange, blau) über einem Herz
//     icon.miteinander:hand         ICONS.hand        offene Hand, blaue Manschette (abklatschen)
//     icon.miteinander:lachmund     ICONS.lachmund    Augen + lachender Mund (Witz)
//     icon.miteinander:feder        ICONS.feder       rosa Feder (kitzeln)
//     icon.miteinander:ball         ICONS.ball        rot-gelber Ball (spielen, tier_spielen)
//     icon.miteinander:note         ICONS.note        Musiknote lila (tanzen)
//     icon.miteinander:buch         ICONS.buch        offenes Buch blau (vorlesen)
//     icon.miteinander:huckepack    ICONS.huckepack   kleine Figur auf dem Rücken einer großen
//     icon.miteinander:trost        ICONS.trost       Herz über einer Hand (trösten)
//     icon.miteinander:zunge        ICONS.zunge       Augen + Zunge (necken)
//     icon.miteinander:handschlag   ICONS.handschlag  Hände schütteln, Ärmel blau/grün (versöhnen)
//     icon.miteinander:pfote        ICONS.pfote       braune Pfote (streicheln)
//   Oberfläche (Render-Schicht/Rad, heute PS.Art.sprite)
//     ui.miteinander:knopf          knopfBild 16×16 → 32×32, Rad-Knopf (creme, runder Knopf); Anker oben links
//                                   wie heute knopf.draw(x−8, y−8): Pivot {0,0}
//     ui.miteinander:herz.voll      herzSprite('voll') 5×4 → 10×8, HERZ (Herzreihe 1–4 Herzen)
//     ui.miteinander:herz.gold      herzSprite('gold') 5×4 → 10×8, GOLD (5 Herzen = beste Freunde)
//     ui.miteinander:herz.leer      herzSprite('leer') 5×4 → 10×8, HERZ_LEER (0 Herzen)
//                                   Herzen: Anker oben links wie heute .draw(x0 + k·6, y0): Pivot {0,0}
//   Gesichter (FACES, je Kopfklasse k8 8×7, k9 9×8, k10 10×9 → 2hw×2hh; nach rechts schauend, d = 1;
//   Pivot {0,0} = linke obere Ecke des Kopfs ohne Umriss (hx, hy); durchsichtig außer Augen/Wangen/Mund)
//     fig.gesicht.<k>.miteinander:kichern    FACES kichern    frohe Bogenaugen, große Wangen, kleiner offener Mund
//     fig.gesicht.<k>.miteinander:lachen     FACES lachen     frohe Bogenaugen, großer offener Mund mit Zunge
//     fig.gesicht.<k>.miteinander:zunge      FACES zunge      zwinkern + Zunge raus (necken)
//     fig.gesicht.<k>.miteinander:schmollen  FACES schmollen  Punktaugen, Schmollmund, Pausbacken (geneckt)
//   Posen-Overlays (POSES[..].overlay)
//     pose.miteinander:vorlesen.over.0/.1    buchZeichnen: offenes Buch 9×6 → 18×12 an den Händen; Bildchen
//                                   links blau (0) / rechts grün (1), floor(S.time·0.6) % 2 → Tag, 1667 ms je Bild.
//                                   Pivot {8,8} = Mitte der Hände (round((handL.x+handR.x)/2), min(handL.y, handR.y))
//     pose.miteinander:zuhoeren.over.0..3    bildblase: Gedankenblase 11×9 + Zipfel über dem Kopf; Bild
//                                   0 Sonne, 1 Haus, 2 Katze, 3 Baum ((floor(S.time/1.6) + id.length) % 4 → Code wählt n).
//                                   Frame 14×12 logisch → 28×24; Pivot {0,24} = (round(F.x), round(F.headTop))
//   Partikel (PARTICLES, je ≤ 8×8, Pivot = Partikelpunkt (x, y) des Codes)
//     p.miteinander:lachkringel     kleiner orangefarbener Lachbogen (p.color wird nie gesetzt → orange)
//     p.miteinander:kitzel          rosa Kitzel-Strich
//     p.miteinander:herzchen        kleines Herz (HERZ)
//     p.miteinander:konfetti.0..3   Konfetti rosa, blau, gelb, grün (KONFETTI[floor(p.seed·4) % 4])
//   Nicht als Frame (bleibt Code): Abdunkeln der Welt beim Rad (globalAlpha), Hüpfen/Einblenden der Herzen,
//   Kern-Partikel heart/star/note/sparkle (Kern-Grafik), Klänge.
//
// Hinweis Frame-Namen: plan/04 §2.3 erlaubt ':' (Präfix des Packs). SheetBuilder.add prüft mit einem
// Muster ohne ':'; addNamed() unten trägt den echten Namen nach der Prüfung ein.
import { Sprite, RAMPS, PAL, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const ID = 'miteinander';
const N = (k) => `${ID}:${k}`;

// ---------------------------------------------------------------- Farben (nur PAL/RAMPS)
const R = RAMPS;
// Herz (heute #f25f7a, Glanz #ffd0da): Rot mit rosa Glanz
const HEART = [R.red[0], R.red[1], R.red[2], R.red[3], R.pink[3]];
const GOLDH = R.yellow;                                  // GOLD = C.yellow
const EMPTY = R.porcelain;                               // HERZ_LEER (hellgrau)
const SKIN = R.skinTan;                                  // HAUT #e9a77c
const PURPLE = R.lilac;                                  // Note #6b4a9a
const CREAM = R.cream;
const BOOK = R.red;                                      // BUCH = C.red, BUCH_D dunkler
const EYE = PAL.eye, MOUTH = PAL.mouth, CHEEK = PAL.cheek;  // Gesicht (Kern färbt per look um)

// ---------------------------------------------------------------- Helfer
/** Maske aus Zeichen: 'X' (oder jedes Nicht-Punkt-Zeichen) → Farbe c. */
function mask(s, rows, ox, oy, c) {
  rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.' && ch !== ' ') s.set(ox + i, oy + j, c); }));
  return s;
}
const HEART_10x8 = [
  '.XXX..XXX.',
  'XXXXXXXXXX',
  'XXXXXXXXXX',
  'XXXXXXXXXX',
  '.XXXXXXXX.',
  '..XXXXXX..',
  '...XXXX...',
  '....XX....',
];
const HEART_8x6 = [
  '.XX..XX.',
  'XXXXXXXX',
  'XXXXXXXX',
  '.XXXXXX.',
  '..XXXX..',
  '...XX...',
];
const HEART_7x6 = [
  '.XX.XX.',
  'XXXXXXX',
  'XXXXXXX',
  '.XXXXX.',
  '..XXX..',
  '...X...',
];
/** Herz mit Volumen in ramp (Umriss kommt vom Aufrufer bzw. part()). */
function heartShape(p, rows, ox, oy, ramp, { gloss = true } = {}) {
  mask(p, rows, ox, oy, ramp[2]);
  p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });
  if (gloss) p.set(ox + 1, oy + 1, ramp[4]);
  return p;
}
/** Kleiner runder Kopf w×h (Haut/Farbe ramp) mit Licht oben links. */
function head(p, x, y, d, ramp) {
  const r = d / 2;
  p.shadeEllipse(x + r - 0.5, y + r - 0.5, r, r, ramp);
  return p;
}

// ---------------------------------------------------------------- Symbole 14×14
function icon(fn) { const s = new Sprite(14, 14); fn(s); return s; }

const ICONS = {
  umarmen: () => icon((s) => {
    s.part((p) => head(p, 1, 1, 5, R.orange), R.orange);
    s.part((p) => head(p, 8, 1, 5, R.blue), R.blue);
    s.part((p) => heartShape(p, HEART_10x8, 2, 5, HEART), HEART);
    s.set(4, 3, EYE).set(11, 3, EYE);
  }),
  hand: () => icon((s) => {
    s.part((p) => {
      mask(p, [
        '.......XX.....',
        '....XX.XX.XX..',
        '....XX.XX.XX..',
        '....XX.XX.XX..',
        '....XX.XX.XX..',
        '.XX.XXXXXXXX..',
        '.XXXXXXXXXXX..',
        '..XXXXXXXXXX..',
        '...XXXXXXXXX..',
        '....XXXXXXX...',
      ], 0, 1, SKIN[2]);
      p.shadeShape(SKIN[2], SKIN, { depth: 1, highlight: 1 });
      p.set(5, 3, SKIN[4]).set(8, 2, SKIN[4]);
    }, SKIN);
    s.part((p) => p.box(4, 11, 7, 2, R.blue, { outline: false }), R.blue);
  }),
  lachmund: () => icon((s) => {
    s.part((p) => {
      mask(p, [
        'XXXXXXXXXX',
        'XXXXXXXXXX',
        'XXXXXXXXXX',
        '.XXXXXXXX.',
        '..XXXXXX..',
      ], 2, 7, R.red[1]);
      p.rect(3, 7, 8, 1, PAL.white);                                   // Zähne
      p.rect(5, 10, 4, 2, R.pink[2]).rect(6, 10, 2, 1, R.pink[3]);     // Zunge
      p.rect(2, 7, 1, 1, R.red[2]).rect(11, 7, 1, 1, R.red[2]);        // Mundwinkel
    }, R.red);
    s.eye(3, 1, { w: 2, h: 3 }).eye(9, 1, { w: 2, h: 3 });
    s.rect(1, 4, 2, 1, 'cheek').rect(11, 4, 2, 1, 'cheek');
  }),
  feder: () => icon((s) => {
    s.part((p) => {
      p.poly([[12, 1], [12, 3], [9, 8], [5, 11], [3, 11], [3, 9], [6, 5], [10, 1]], R.pink[2]);
      p.shadeShape(R.pink[2], R.pink, { depth: 1, highlight: 1 });
      p.line(11, 2, 4, 10, R.pink[4]);                                  // Kiel hell
      p.set(9, 7, null).set(6, 10, null);                               // Kerben im Fahnenrand
    }, R.pink);
    s.part((p) => p.thickLine(3, 10, 1, 12, 0.6, R.walnut[2]).set(3, 10, R.walnut[3]), R.walnut);
  }),
  ball: () => icon((s) => {
    s.part((p) => {
      p.shadeEllipse(6.5, 6.5, 5.6, 5.6, R.red);
      const map = new Map(R.red.map((c, i) => [c, R.yellow[i]]));
      for (const y of [4, 5, 8, 9]) for (let x = 0; x < 14; x++) {
        const c = p.get(x, y);
        if (c && map.has(c)) p.set(x, y, map.get(c));
      }
      p.set(4, 3, R.red[4]).set(3, 4, R.yellow[4]);                     // Glanz
    }, R.red);
  }),
  note: () => icon((s) => {
    s.part((p) => {
      p.ellipse(4, 10, 3, 2.2, PURPLE[2]);                              // Notenkopf
      p.rect(6, 2, 2, 9, PURPLE[2]);                                    // Hals
      p.rect(6, 1, 5, 2, PURPLE[2]).rect(10, 2, 2, 3, PURPLE[2]).rect(11, 5, 1, 2, PURPLE[2]); // Fähnchen
      p.shadeShape(PURPLE[2], PURPLE, { depth: 1, highlight: 1 });
      p.set(2, 9, PURPLE[4]);
    }, PURPLE);
  }),
  buch: () => icon((s) => {
    s.part((p) => {
      p.rect(1, 4, 12, 8, R.blue[2]);                                   // Einband
      p.rect(1, 11, 12, 1, R.blue[1]).rect(2, 12, 10, 1, R.blue[1]);
    }, R.blue);
    s.part((p) => {
      mask(p, [
        '.XXXX..XXXX.',
        'XXXXXXXXXXXX',
        'XXXXXXXXXXXX',
        'XXXXXXXXXXXX',
        'XXXXXXXXXXXX',
        'XXXXXXXXXXXX',
        'XXXXXXXXXXXX',
      ], 1, 2, CREAM[3]);
      p.rect(6, 3, 2, 7, CREAM[1]).rect(6, 2, 2, 1, null);              // Falz
      for (const y of [5, 7]) p.rect(3, y, 3, 1, CREAM[1]).rect(8, y, 3, 1, CREAM[1]); // Zeilen (Striche)
      p.rect(2, 9, 4, 1, CREAM[2]).rect(8, 9, 4, 1, CREAM[2]);
    }, CREAM);
  }),
  huckepack: () => icon((s) => {
    // kleine Figur (orange) hinten auf dem Rücken, dahinter
    s.part((p) => {
      head(p, 1, 0, 4, R.orange);
      p.rect(3, 4, 4, 4, R.orange[2]).rect(2, 8, 2, 2, R.orange[1]);  // Körper, Bein baumelt
      p.shadeShape(R.orange[2], R.orange, { depth: 1, highlight: 1 });
    }, R.orange);
    s.set(3, 2, EYE);
    // große Figur (blau) trägt
    s.part((p) => {
      head(p, 7, 1, 5, R.blue);
      p.rect(6, 6, 6, 4, R.blue[2]);
      p.shadeShape(R.blue[2], R.blue, { depth: 1, highlight: 1 });
      p.rect(6, 10, 2, 3, R.blue[1]).rect(10, 10, 2, 3, R.blue[1]);    // Beine
    }, R.blue);
    s.set(10, 3, EYE);
    s.part((p) => p.rect(6, 6, 3, 2, R.orange[3]).set(8, 7, R.orange[2]), R.orange); // Arm um die Schulter
  }),
  trost: () => icon((s) => {
    s.part((p) => heartShape(p, HEART_8x6, 3, 1, HEART), HEART);
    // zwei Hände halten das Herz wie eine Schale
    s.part((p) => {
      mask(p, [
        'XX........XX',
        'XX........XX',
        'XXX......XXX',
        '.XXXXXXXXXX.',
        '..XXXXXXXX..',
      ], 1, 7, SKIN[2]);
      p.shadeShape(SKIN[2], SKIN, { depth: 1, highlight: 1 });
      p.rect(6, 10, 2, 2, SKIN[1]);                                     // Fuge zwischen den Händen
    }, SKIN);
  }),
  zunge: () => icon((s) => {
    s.eye(3, 1, { w: 2, h: 3 }).eye(9, 1, { w: 2, h: 3 });
    s.rect(1, 5, 2, 1, 'cheek').rect(11, 5, 2, 1, 'cheek');
    s.rect(3, 7, 8, 1, 'mouth');
    s.part((p) => {
      mask(p, ['XXXX', 'XXXX', 'XXXX', '.XX.'], 6, 8, R.pink[2]);
      p.shadeShape(R.pink[2], R.pink, { depth: 1, highlight: 1 });
      p.rect(7, 8, 2, 1, R.pink[1]).set(7, 9, R.pink[1]).set(8, 9, R.pink[1]);
      p.set(6, 8, R.pink[3]);
    }, R.pink);
  }),
  handschlag: () => icon((s) => {
    // zwei Arme kommen von links (blau) und rechts (grün) waagerecht zusammen
    s.part((p) => p.box(0, 5, 4, 5, R.blue, { outline: false }), R.blue);
    s.part((p) => p.box(10, 5, 4, 5, R.green, { outline: false }), R.green);
    // rechte Hand (etwas dunklerer Hautton) liegt unten, ihre Fingerspitzen schauen links heraus
    const T = R.skinTan, H = R.skin;
    s.part((p) => {
      p.ascii([
        '..TTTTTT',
        '.TTTTTTT',
        'TTTTTTTT',
        '.tt.TTT.',
      ], { T: T[2], t: T[3] }, 2, 7);
      p.shadeShape(T[2], T, { depth: 1, highlight: 0 });
    }, T);
    // linke Hand (hell) greift von oben darüber, Daumen oben
    s.part((p) => {
      p.ascii([
        '...ll..',
        '..lHHl.',
        '.lHHHHH',
        'HHHHHHH',
        'HHHhHhH',
        '.HHhHh.',
      ], { H: H[2], h: H[1], l: H[3] }, 4, 3);
    }, H);
  }),
  pfote: () => icon((s) => {
    const W = R.walnut;
    for (const [x, y] of [[2, 3], [6, 1], [10, 3]]) s.part((p) => head(p, x, y, 3, W), W);
    s.part((p) => {
      mask(p, ['.XXXX.', 'XXXXXX', 'XXXXXX', 'XXXXXX', '.X..X.'], 4, 7, W[2]);
      p.shadeShape(W[2], W, { depth: 1, highlight: 1 });
      p.set(5, 8, W[4]);
    }, W);
  }),
};

// ---------------------------------------------------------------- Oberfläche
function knopf() {
  const s = new Sprite(32, 32);
  s.part((p) => {
    p.ellipse(15.5, 15.5, 14.5, 14.5, CREAM[3]);
    p.shadeShape(CREAM[3], [CREAM[0], CREAM[1], CREAM[2], CREAM[3], CREAM[4]], { depth: 2, highlight: 1 });
    p.rect(8, 4, 6, 1, CREAM[4]).rect(5, 6, 2, 2, CREAM[4]);          // Glanzbogen oben links
  }, 'ink');
  return s;
}
function herz(ramp) {
  const s = new Sprite(10, 8);
  s.part((p) => heartShape(p, HEART_8x6, 1, 1, ramp, { gloss: false }).set(2, 2, ramp[4]), ramp);
  return s;
}

// ---------------------------------------------------------------- Gesichter
const KOEPFE = { k8: [8, 7], k9: [9, 8], k10: [10, 9] };

/** Geometrie wie im Code (d = 1, nach rechts); k8 mit den weiteren Augen des Kerns (03 §2.1). */
function geo(k, dy = 0) {
  const [hw, hh] = KOEPFE[k];
  const narrow = hw <= 8, d = 1;
  return {
    hw, hh, narrow,
    ex1: (narrow ? 1 : 2) + d, ex2: hw - (narrow ? 3 : 4) + d, ey: Math.floor(hh / 2) + dy,
    mx: Math.floor(hw / 2) - 1 + d,
  };
}
/** Frohes Bogenauge ∩ (4×2 HD) mit der linken Kante bei x. */
function bogenAuge(s, x, y) {
  s.rect(x + 1, y, 2, 1, EYE).set(x, y + 1, EYE).set(x + 3, y + 1, EYE);
}
/** Punktauge: Pupille 2×3 HD, Glanz oben in Blickrichtung (rechts) ab k9; Babys ohne Glanz. */
function punktAuge(s, x, y, narrow) {
  s.rect(x, y, 2, 3, EYE);
  if (!narrow) s.set(x + 1, y, 'eyeHi');
}

const GESICHTER = {
  kichern(k) {
    const g = geo(k, 1), s = new Sprite(2 * g.hw, 2 * g.hh);
    bogenAuge(s, 2 * g.ex1, 2 * g.ey - 1);
    bogenAuge(s, 2 * g.ex2, 2 * g.ey - 1);
    s.rect(2, 2 * g.ey + 2, 4, 2, CHEEK).rect(2 * g.hw - 6, 2 * g.ey + 2, 4, 2, CHEEK);
    const mx = 2 * g.mx, my = 2 * g.ey + 4;
    s.rect(mx, my, 4, 1, MOUTH).rect(mx + 1, my + 1, 2, 1, MOUTH);
    return s;
  },
  lachen(k) {
    const g = geo(k), s = new Sprite(2 * g.hw, 2 * g.hh);
    bogenAuge(s, 2 * g.ex1, 2 * g.ey - 1);
    bogenAuge(s, 2 * g.ex2, 2 * g.ey - 1);
    s.rect(2, 2 * g.ey + 2, 2, 2, CHEEK).rect(2 * g.hw - 4, 2 * g.ey + 2, 2, 2, CHEEK);
    const mx = 2 * (g.mx - 1), my = 2 * g.ey + 4;
    // offener Lachmund (D-Form), Zunge unten in der Mitte
    s.ascii(['MMMMMMMM', 'MMMMMMMM', '.MPPPPM.', '..MPPM..'], { M: MOUTH, P: R.pink[2] }, mx, my);
    s.set(mx + 2, my + 2, R.pink[3]);
    return s;
  },
  zunge(k) {
    const g = geo(k), s = new Sprite(2 * g.hw, 2 * g.hh);
    // links zwinkern (geschlossen, leicht gebogen), rechts offen
    const x1 = 2 * g.ex1, y1 = 2 * g.ey;
    s.rect(x1, y1, 4, 1, EYE).set(x1, y1 - 1, EYE);
    punktAuge(s, 2 * g.ex2 + 1, 2 * g.ey - 2, g.narrow);
    s.rect(2, 2 * g.ey + 2, 2, 2, CHEEK).rect(2 * g.hw - 4, 2 * g.ey + 2, 2, 2, CHEEK);
    const mx = 2 * g.mx, my = 2 * g.ey + 4;
    s.rect(mx, my, 6, 1, EYE);
    const th = Math.min(4, s.h - my - 1);
    for (let j = 0; j < th; j++) {
      const w = j === th - 1 && th > 2 ? 2 : 4;
      s.rect(mx + 2 + (4 - w) / 2, my + 1 + j, w, 1, R.pink[2]);
    }
    s.set(mx + 2, my + 1, R.pink[3]).set(mx + 4, my + 1, R.pink[1]).set(mx + 4, my + 2, R.pink[1]);
    return s;
  },
  schmollen(k) {
    const g = geo(k), s = new Sprite(2 * g.hw, 2 * g.hh);
    punktAuge(s, 2 * g.ex1, 2 * g.ey - 2, g.narrow);
    punktAuge(s, 2 * g.ex2 + 2, 2 * g.ey - 2, g.narrow);
    const mx = 2 * (Math.floor(g.hw / 2) - 1 + 2), my = 2 * g.ey + 4;
    s.rect(mx - 2, my - 2, 2, 2, CHEEK).rect(mx + 4, my - 2, 2, 2, CHEEK);   // Pausbacken am Mund
    s.rect(mx + 1, my, 2, 1, MOUTH).set(mx, my + 1, MOUTH).set(mx + 3, my + 1, MOUTH);
    return s;
  },
};

// ---------------------------------------------------------------- Posen-Overlays
function buch(n) {
  const s = new Sprite(18, 12);
  s.part((p) => {
    p.rect(1, 1, 16, 10, BOOK[1]);
    p.rect(1, 1, 16, 1, BOOK[2]).rect(1, 2, 1, 8, BOOK[2]);
    p.rect(8, 1, 2, 10, BOOK[0]);                                      // Rücken
  }, BOOK);
  s.part((p) => {
    for (const x0 of [2, 10]) {
      p.rect(x0, 2, 6, 8, CREAM[3]);
      p.rect(x0, 9, 6, 1, CREAM[1]);
    }
    p.rect(2, 2, 1, 1, null).rect(15, 2, 1, 1, null);                  // Seiten wölben sich
    p.rect(7, 2, 1, 8, CREAM[2]).rect(10, 2, 1, 8, CREAM[2]);          // Falz-Schatten
  }, null);
  // Bildchen: links blau (0) oder rechts grün (1), auf der anderen Seite Zeilen
  const [bx, tx] = n ? [11, 3] : [3, 11];
  const ramp = n ? R.green : R.blue;
  s.rect(bx, 4, 3, 3, ramp[2]).set(bx, 4, ramp[3]).rect(bx + 1, 6, 2, 1, ramp[1]);
  s.rect(tx, 4, 4, 1, CREAM[1]).rect(tx, 6, 3, 1, CREAM[1]);
  return s;
}

function blase(bild) {
  const s = new Sprite(28, 24);
  s.part((p) => {
    p.rrect(7, 1, 20, 16, CREAM[3], 3);
    p.rect(8, 15, 18, 1, CREAM[2]).rect(25, 4, 1, 11, CREAM[2]);      // Schatten innen unten/rechts
  }, 'ink');
  // Gedanken-Kringel: zwei getrennte Bläschen zum Kopf hin
  s.ascii([
    '.....OO.',
    '....OWWO',
    '....OWWO',
    '.OO..OO.',
    'OWWO....',
    '.OO.....',
  ], { O: 'ink', W: CREAM[3] }, 1, 17);
  const bx = 10, by = 3;                                                // Bildfläche 14×11
  if (bild === 0) {                                                     // Sonne
    s.part((p) => p.shadeEllipse(bx + 7, by + 5.5, 3.2, 3.2, R.yellow), R.yellow);
    for (const [x, y] of [[bx + 6, by - 1], [bx + 6, by + 10], [bx, by + 4], [bx + 12, by + 4]]) s.rect(x, y, 2, 2, R.orange[2]);
    for (const [x, y] of [[bx + 2, by + 1], [bx + 11, by + 1], [bx + 2, by + 9], [bx + 11, by + 9]]) s.set(x, y, R.orange[3]);
  } else if (bild === 1) {                                              // Haus
    s.part((p) => {
      p.rect(bx + 3, by + 5, 8, 5, PAL.wallOut).rect(bx + 3, by + 9, 8, 1, PAL.wallOutDark).rect(bx + 10, by + 5, 1, 5, PAL.wallOutDark);
    }, R.birch);
    s.part((p) => {
      p.poly([[bx + 1.5, by + 5.5], [bx + 7, by], [bx + 12.5, by + 5.5]], R.roof[2]);
      p.rect(bx + 2, by + 4, 10, 1, R.roof[1]).set(bx + 6, by + 1, R.roof[3]).set(bx + 5, by + 2, R.roof[3]);
    }, R.roof);
    s.part((p) => p.rect(bx + 6, by + 7, 2, 3, R.wood[2]).set(bx + 6, by + 7, R.wood[3]), R.wood);
  } else if (bild === 2) {                                              // Katze
    const O = R.orange;
    s.part((p) => {
      p.rect(bx + 2, by + 5, 8, 4, O[2]);                               // Körper
      p.rect(bx + 8, by + 2, 5, 5, O[2]);                               // Kopf
      p.set(bx + 8, by + 1, O[2]).set(bx + 12, by + 1, O[2]);           // Ohren
      p.rect(bx, by + 3, 2, 3, O[2]);                                   // Schwanz
      p.shadeShape(O[2], O, { depth: 1, highlight: 1 });
      p.rect(bx + 4, by + 5, 1, 4, O[3]).rect(bx + 6, by + 5, 1, 4, O[3]); // Streifen
    }, O);
    s.set(bx + 11, by + 4, EYE).set(bx + 12, by + 5, R.pink[2]);
  } else {                                                              // Baum
    s.part((p) => p.rect(bx + 6, by + 7, 2, 4, R.walnut[2]).set(bx + 6, by + 7, R.walnut[3]), R.walnut);
    s.part((p) => p.shadeEllipse(bx + 6.5, by + 3.8, 5, 3.6, R.green), R.green);
    s.set(bx + 4, by + 2, R.green[4]);
  }
  return s;
}

// ---------------------------------------------------------------- Partikel
function lachkringel() {
  const s = new Sprite(8, 5);
  s.part((p) => {
    p.rect(2, 0, 4, 1, R.orange[3]).rect(1, 1, 2, 1, R.orange[2]).rect(5, 1, 2, 1, R.orange[2]);
    p.rect(0, 2, 2, 2, R.orange[2]).rect(6, 2, 2, 2, R.orange[1]);
  }, null);
  return s;
}
function kitzel() {
  const s = new Sprite(6, 6);
  s.rect(0, 4, 2, 2, R.pink[2]).rect(2, 2, 2, 2, R.pink[2]).rect(4, 0, 2, 2, R.pink[3]);
  s.set(2, 2, R.pink[4]).set(1, 5, R.pink[1]);
  return s;
}
function herzchen() {
  const s = new Sprite(8, 7);
  s.part((p) => heartShape(p, HEART_7x6.map((r) => r), 0, 0, HEART, { gloss: true }), null);
  // 7×6-Herz mit 1 px dunkler Unterkante als Umriss-Ersatz (Partikel ohne vollen Umriss)
  for (let x = 0; x < 8; x++) for (let y = 6; y >= 0; y--) {
    if (s.get(x, y) !== null) { if (y + 1 < 7) s.set(x, y + 1, HEART[0]); break; }
  }
  return s;
}
function konfetti(ramp) {
  const s = new Sprite(4, 2);
  s.rect(0, 0, 4, 1, ramp[3]).rect(0, 1, 4, 1, ramp[2]).set(3, 1, ramp[1]);
  return s;
}

// ---------------------------------------------------------------- Blatt
const sheet = new SheetBuilder(ID);
const names = new Set();
/** Wie sheet.add, aber mit ':' im Namen (plan/04 §2.3); prüft Dubletten selbst. */
function addNamed(name, sprite, opts = {}) {
  if (names.has(name)) throw new Error(`Frame "${name}" doppelt`);
  names.add(name);
  sheet.add(name.replace(/:/g, '_'), sprite, opts);
  sheet.items[sheet.items.length - 1].name = name;
}

for (const [k, fn] of Object.entries(ICONS)) addNamed(`icon.${N(k)}`, fn());
addNamed(`ui.${N('knopf')}`, knopf(), { pivot: { x: 0, y: 0 } });
addNamed(`ui.${N('herz')}.voll`, herz(HEART), { pivot: { x: 0, y: 0 } });
addNamed(`ui.${N('herz')}.gold`, herz(GOLDH), { pivot: { x: 0, y: 0 } });
addNamed(`ui.${N('herz')}.leer`, herz(EMPTY), { pivot: { x: 0, y: 0 } });
for (const art of Object.keys(GESICHTER)) {
  for (const k of Object.keys(KOEPFE)) addNamed(`fig.gesicht.${k}.${N(art)}`, GESICHTER[art](k), { pivot: { x: 0, y: 0 } });
}
for (let n = 0; n < 2; n++) {
  addNamed(`pose.${N('vorlesen')}.over.${n}`, buch(n), { tag: `pose.${N('vorlesen')}.over`, duration: 1667, pivot: { x: 8, y: 8 } });
}
for (let n = 0; n < 4; n++) {
  addNamed(`pose.${N('zuhoeren')}.over.${n}`, blase(n), { tag: `pose.${N('zuhoeren')}.over`, duration: 1600, pivot: { x: 0, y: 24 } });
}
addNamed(`p.${N('lachkringel')}`, lachkringel(), { pivot: { x: 2, y: 2 } });
addNamed(`p.${N('kitzel')}`, kitzel(), { pivot: { x: 1, y: 4 } });
addNamed(`p.${N('herzchen')}`, herzchen(), { pivot: { x: 4, y: 2 } });
[R.pink, R.blue, R.yellow, R.green].forEach((ramp, i) => addNamed(`p.${N('konfetti')}.${i}`, konfetti(ramp), { pivot: { x: 0, y: 0 } }));

sheet.write(artDir(import.meta.url));

// ---------------------------------------------------------------- Vorschau (nicht nach art/)
if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  sheet.preview(join(dir, `${ID}.png`), { scale: 5, cols: 6 });
  // heute (7×7-Karten 2×) gegen HD, nebeneinander
  const OLD = {
    umarmen: [['oo...bb', 'oo...bb', '.rr.rr.', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], { o: '#f29b4a', b: '#5b9bd5', r: '#f25f7a' }],
    hand: [['.h.h.h.', '.h.h.h.', '.hhhhh.', 'hhhhhh.', '.hhhhh.', '..hhh..', '..bbb..'], { h: '#e9a77c', b: '#5b9bd5' }],
    lachmund: [['.k...k.', '.k...k.', '.......', 'rrrrrrr', 'rwwwwwr', '.rrrrr.', '..rrr..'], { k: '#3b2a2a', r: '#e5534b', w: '#fffaf2' }],
    feder: [['....ppp', '...pppp', '..pppp.', '.pppp..', '.ppp...', '.k.....', 'k......'], { p: '#f49ac1', k: '#6b4a3a' }],
    ball: [['..rrr..', '.rrrrr.', 'yyyyyyy', 'rrrrrrr', 'yyyyyyy', '.rrrrr.', '..rrr..'], { r: '#e5534b', y: '#f7d354' }],
    note: [['...kkk.', '...k.k.', '...k.k.', '...k.k.', '.kkk.k.', 'kkkkkk.', '.kk....'], { k: '#6b4a9a' }],
    buch: [['bb...bb', 'bwbbbwb', 'bwwbwwb', 'bwwbwwb', 'bwwbwwb', 'bbbbbbb', '.......'], { b: '#5b9bd5', w: '#fffaf2' }],
    huckepack: [['..oo...', '..oo.bb', '.oooobb', '...bbbb', '...bbb.', '...b.b.', '...b.b.'], { o: '#f29b4a', b: '#5b9bd5' }],
    trost: [['.r...r.', 'rrr.rrr', '.rrrrr.', '..rrr..', 'hhhhr..', 'hhhhhhh', '.hhhh..'], { r: '#f25f7a', h: '#e9a77c' }],
    zunge: [['.k...k.', '.k...k.', '.......', '.kkkkk.', '...pp..', '...pp..', '.......'], { k: '#3b2a2a', p: '#f28aa0' }],
    handschlag: [['.......', 'bb...gg', 'bbhhhgg', 'bhhhhhg', '..hhh..', '.......', '.......'], { b: '#5b9bd5', g: '#6cc46a', h: '#e9a77c' }],
    pfote: [['.b.b.b.', '.b.b.b.', '.......', '..bbb..', '.bbbbb.', '.bbbbb.', '..b.b..'], { b: '#9a6a44' }],
  };
  const items = [];
  for (const [k, [rows, pal]] of Object.entries(OLD)) {
    const o = new Sprite(14, 14);
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') o.rect(i * 2, j * 2, 2, 2, pal[ch]); }));
    const bg = (sp) => { const b = new Sprite(16, 16); b.blit(sp, 1, 1); return b; };
    items.push(bg(o), bg(ICONS[k]()));
  }
  console.log(`Vergleich: ${contactSheet(join(dir, `${ID}-vergleich.png`), items, { scale: 6, cols: 8, floor: false, bg: '#fffaf2' })}`);

  // Gesichter auf Köpfen: heute (Code-Logik 2×) gegen HD, je Kopfklasse
  const INK = '#3b2a2a', OLDM = '#a3443f', OLDZ = '#f28aa0', OLDC = '#f7a3a3';
  const OLDF = {
    kichern(P, Rr, hw, hh) { const l = 1, ex1 = 2 + l, ex2 = hw - 4 + l, ey = Math.floor(hh / 2) + 1;
      P(ex1, ey, INK); P(ex1 + 1, ey - 1, INK); P(ex2, ey - 1, INK); P(ex2 + 1, ey, INK);
      Rr(1, ey + 1, 2, 1, OLDC); Rr(hw - 3, ey + 1, 2, 1, OLDC); Rr(Math.floor(hw / 2) - 1 + l, ey + 2, 2, 1, OLDM); },
    lachen(P, Rr, hw, hh) { const l = 1, ex1 = 2 + l, ex2 = hw - 4 + l, ey = Math.floor(hh / 2);
      P(ex1, ey, INK); P(ex1 + 1, ey - 1, INK); P(ex2, ey - 1, INK); P(ex2 + 1, ey, INK);
      const mx = Math.floor(hw / 2) - 2 + l, my = ey + 2; Rr(mx, my, 4, 2, OLDM); Rr(mx + 1, my + 1, 2, 1, OLDZ); },
    zunge(P, Rr, hw, hh) { const l = 1, ex1 = 2 + l, ex2 = hw - 4 + l, ey = Math.floor(hh / 2);
      Rr(ex1, ey, 2, 1, INK); Rr(ex2 + 1, ey - 1, 1, 2, INK);
      const mx = Math.floor(hw / 2) - 1 + l, my = ey + 2; Rr(mx, my, 3, 1, INK); Rr(mx + 1, my + 1, 2, 2, OLDZ); },
    schmollen(P, Rr, hw, hh) { const d = 1, ex1 = 2 + d, ex2 = hw - 4 + d, ey = Math.floor(hh / 2);
      Rr(ex1, ey - 1, 1, 2, INK); Rr(ex2 + 1, ey - 1, 1, 2, INK);
      const mx = Math.floor(hw / 2) - 1 + d * 2; Rr(mx, ey + 2, 2, 1, INK); P(mx - 1, ey + 1, OLDC); P(mx + 2, ey + 1, OLDC); },
  };
  const kopf = (hw, hh) => {
    const h = new Sprite(2 * hw + 4, 2 * hh + 6);
    h.rect(1, 3, 2 * hw + 2, 2 * hh + 2, 'ink').rect(2, 4, 2 * hw, 2 * hh, R.skin[2]);
    h.rect(1, 1, 2 * hw + 2, 5, R.hairBrown[2]).rect(1, 6, 2, 4, R.hairBrown[2]).rect(2 * hw + 1, 6, 2, 4, R.hairBrown[2]);
    return h;
  };
  const faceItems = [];
  for (const art of Object.keys(GESICHTER)) {
    for (const k of Object.keys(KOEPFE)) {
      const [hw, hh] = KOEPFE[k];
      const alt = kopf(hw, hh);
      // Haare überdecken die oberste Kopfzeile wie im Spiel nicht: Gesicht liegt darunter
      OLDF[art]((x, y, c) => alt.rect(2 + 2 * x, 4 + 2 * y, 2, 2, c), (x, y, w, h, c) => alt.rect(2 + 2 * x, 4 + 2 * y, 2 * w, 2 * h, c), hw, hh);
      const neu = kopf(hw, hh);
      neu.blit(GESICHTER[art](k), 2, 4);
      faceItems.push(alt, neu);
    }
  }
  console.log(`Gesichter: ${contactSheet(join(dir, `${ID}-gesichter.png`), faceItems, { scale: 8, cols: 6, floor: false, bg: '#fff4dc' })}`);
}
