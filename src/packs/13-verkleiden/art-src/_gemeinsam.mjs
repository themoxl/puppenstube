// Gemeinsames für die Generatoren des Packs „verkleiden“ (wird vom Bau übergangen: Name beginnt mit _).
// - Rampen der Pack-Farben (alle aus tools/pixel RAMPS, keine fremden Farben)
// - Schlüsselrampe Haar (plan/04 §3.3 KEY.hair: Mitte #8a4b2a = RAMPS.hairBrown) für umzufärbende Frames
// - add(): Frame-Namen mit Doppelpunkt (Typ-Präfix „verkleiden:“, plan/04 §2.3) – SheetBuilder.add prüft
//   die Namen noch ohne „:“; darum unter Ersatznamen anlegen und danach den echten Namen eintragen.
import { RAMPS } from '../../../../tools/pixel/lib.mjs';

export const P = 'verkleiden:';

/** Rampen [Umriss, Schatten, Grund, Licht, Glanz] der Pack-Farben (Zuordnung zu 13-verkleiden.js). */
export const R = {
  gold: RAMPS.gold,          // GOLD #f2c14e (Krone, Beschläge, Rahmen)
  truhe: RAMPS.lilac,        // TRUHE = mix(purple, blue) – Kiste
  rosa: RAMPS.pink,          // ROSA = C.pink – Frisierstuhl, Schminktisch, Föhn
  chrom: RAMPS.steel,        // CHROM greyLight/grey
  stahl: RAMPS.steel,        // STAHL #b9bcc8 – Ritter
  anzug: RAMPS.porcelain,    // ANZUG #eef0f4 – Raumanzug
  rand: RAMPS.glass,         // RAND #9fd6f0 – Helmglas
  umhang: RAMPS.red,         // UMHANG C.red
  held: RAMPS.blue,          // HELDUMHANG C.blue
  fluegel: RAMPS.glass,      // FLUEGEL #b8dcff
  fluegel2: RAMPS.pink,      // FLUEGEL2 = mix(pink, white)
  hut: RAMPS.charcoal,       // HUT = mix(ink, purple) – Piratenhut
  katze: RAMPS.orange, katzeBauch: RAMPS.cream,
  hase: RAMPS.cream, haseBauch: RAMPS.pink,
  baer: RAMPS.walnut, baerBauch: RAMPS.birch,
  dino: RAMPS.green, dinoBauch: RAMPS.yellow, zacken: RAMPS.yellow,
  flosse: RAMPS.teal, koralle: RAMPS.coral,
  holz: RAMPS.wood, holzDunkel: RAMPS.walnut,
  glas: RAMPS.glass, birne: RAMPS.lamp,
};

/** Schlüsselrampe Haar: wird zur Laufzeit auf die Haarfarbe umgefärbt (PS.Sprites.recolor). */
export const KEY_HAIR = RAMPS.hairBrown;

/** Schleifenfarben in der Reihenfolge von SCHLEIFEN (Index b) und ihre Namen. */
export const SCHLEIFEN = [
  ['rot', RAMPS.red], ['rosa', RAMPS.pink], ['blau', RAMPS.blue],
  ['gelb', RAMPS.yellow], ['lila', RAMPS.lilac], ['gruen', RAMPS.green],
];

/** Frame anlegen, auch mit „:“ im Namen (Tag-Namen prüft der SheetBuilder nicht). */
export function add(sheet, name, sprite, opts = {}) {
  const safe = name.replace(/:/g, '__');
  sheet.add(safe, sprite, opts);
  sheet.items[sheet.items.length - 1].name = name;
  return sheet;
}

/** Zeichenhilfe: logische Rechtecke (relativ zu einem Bezugspunkt) als 2×-Rechtecke. */
export function lp(s, ox, oy) {
  const f = {
    X: (x) => ox + 2 * x,
    Y: (y) => oy + 2 * y,
    R: (x, y, w, h, c) => { s.rect(ox + 2 * x, oy + 2 * y, 2 * w, 2 * h, c); return f; },
  };
  return f;
}
