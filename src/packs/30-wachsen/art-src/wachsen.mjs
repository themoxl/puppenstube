// HD-Grafik des Packs wachsen (Kugelbauch & Wiege), plan/04 H2 Teil 1. Nur Bilder, kein Einbau.
// Start: node src/packs/30-wachsen/art-src/wachsen.mjs [--vorschau]  -> art/wachsen.png + art/wachsen.json
//
// Bestand (Frame-Name -> Herkunft im Pack-Code; HD = 2× logisch; Pivot in HD-px, sonst unten links):
//
// Typen (10-dinge.js, kein night-Zweig, alle draw ohne Zufall)
//   wachsen:wiege.v0 … .v4               wiege(), Stoffhimmel s.variant 0-4 (rosa, blau, gelb, türkis, lila); 22×16.
//                                         Knauf ragt 2 logisch über das Rechteck -> alle Wiege-Frames 44×56, Pivot (0,56)
//   wachsen:wiege.v<n>.leuchten.0/.1     wiege() mit s.glow > 0: warmer Schein, Funkeln, Bauch-Symbol darüber,
//                                         blinkt floor(t*2)%2 (Tag je Variante, 500 ms). Schaukeln (s.v) bleibt Code (x-Versatz)
//   wachsen:wickeltisch                  wickeltisch() still; 22×20
//   wachsen:wickeltisch.dreht.0-3        Mobile schwingt (s.v > 0.05, sin(t*5)), Tag, 150 ms
//   wachsen:kinderwagen                  kinderwagen() still; 20×18, Frame 40×38 (Wippen ragt 1 logisch nach oben), Pivot (0,38)
//   wachsen:kinderwagen.faehrt.0/.1      s.v/s.wiggle: Wippen dy 0/-1 und Radnabe, Tag, 167 ms
//   wachsen:spieldecke                   spieldecke() still; 24×10
//   wachsen:spieldecke.dreht.0-3         Figürchen schwingen (sin(t*6)), Tag, 150 ms
//   wachsen:hochstuhl                    hochstuhl() still; 12×22
//   wachsen:hochstuhl.klappert.0/.1      s.wiggle: Löffel klappert (sin(t*30)), Tag, 60 ms
//   wachsen:flasche / wachsen:rassel / wachsen:schnuller   flasche() 7×11, rassel() 8×10, schnuller() 10×10
// Hand-Dinge (items[...].draw an F.handR; Pivot = Handpunkt, Slice griff)
//   item.wachsen:flasche, item.wachsen:rassel, item.wachsen:schnuller
// Posen mit draw (20-figuren.js, nur Babys/Kleinkind = Kopfklasse k8). Kopf und Gesicht kommen aus den
// Kern-Ebenen (plan/04 §6.2); die Frames enthalten Körper, Decke, Tablett. Pivot = Fußpunkt (F.x, F.y).
// Kopf links oben (logisch, relativ zum Fußpunkt) steht in KOPF unten.
//   pose.wachsen:sitzen.k8.0/.1          sitzend(): Arme wechseln floor(t*2)%2, Tag 500 ms
//   pose.wachsen:nickerchen.k8           liegend(decke): Decke über dem Körper
//   pose.wachsen:wiege.k8                Decke in der Wiege
//   pose.wachsen:gewickelt.k8.0/.1       liegend(strampeln) bei x-2, Beine/Arme floor(t*4)%2, Tag 250 ms
//   pose.wachsen:strampeln.k8.0/.1       dasselbe Bild bei x-1 (anderer Pivot)
//   pose.wachsen:im_wagen.k8             Decke im Kinderwagen
//   pose.wachsen:hochstuhl.k8            Strampler + Tablett vor dem Bauch
//   pose.wachsen:hochstuhl.over.0-7      Flugzeug-Löffel, 8 feste Punkte LX/LY, 3 je Sekunde (Tag 333 ms)
//   pose.wachsen:fuettern.over           overlay(): Breischälchen an F.handR (Pivot = Handpunkt)
//   (Posen nur mit arms/face/bob/fx brauchen keine Frames: trinken, rasseln, nuckeln, wiegen, kuscheln,
//    guckguck, wickeln, schieben, bauch_halten, streicheln, lauschen, staunen)
// charLayers (Umfärben: Schlüsselrampe KEY.cloth1 = Hemdfarbe)
//   fig.rumpf.b8x8.wachsen:bauch.1-3     Kugelbauch Stufe 1-3 (nur erwachsen = Rumpf b8x8), Frame 24×26,
//                                         Pivot (4,0) = (F.bx, F.bodyTop); Wackeln bleibt Code (x-Versatz)
//   fig.rumpf.b6x3.wachsen:buendel       Bündel beim Tragen (Baby, Rumpf 6×3, Beine 2), Pivot (2,2) = (F.bx, F.bodyTop)
// Symbole (icons, 7×7 -> 14×14)
//   icon.wachsen:kuscheln (Teddy), icon.wachsen:bauch, icon.wachsen:flasche, icon.wachsen:guckguck,
//   icon.wachsen:herzschlag, icon.wachsen:wiege, icon.wachsen:windel
// Partikel
//   p.wachsen:puder                      particles['wachsen:puder'] (Puderwölkchen), Pivot = (x, y)
//   p.wachsen:stern.0/.1                 Sterne der Ankunfts-Überblendung (render-Hook ankunft, bleibt Code;
//                                         .0 Punkt, .1 Funkeln), Pivot = Sternmitte. Extra-Frames.
// Nicht als Bild: render-Hook ankunft (Nachtblau-Schleier, Code), Töne, Schaukeln/Wackeln (Versätze im Code).
import { Sprite, RAMPS, PAL, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// ------------------------------------------------------------------ Blatt (Doppelpunkt im Namen erlaubt, §2.3)
const NAME = /^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/;
class Blatt extends SheetBuilder {
  add(name, sprite, { tag = null, pivot = null, duration = 100, logical = null } = {}) {
    if (!NAME.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    if (logical && (sprite.w !== 2 * logical[0] || sprite.h !== 2 * logical[1])) {
      throw new Error(`Frame "${name}": ${sprite.w}×${sprite.h} statt 2× ${logical}`);
    }
    if (tag) {
      const last = this.items[this.items.length - 1];
      if (this.items.some((i) => i.tag === tag) && (!last || last.tag !== tag)) throw new Error(`Tag "${tag}" nicht am Stück`);
    }
    this.items.push({ name, sprite, tag, pivot, duration });
    return this;
  }
}

// ------------------------------------------------------------------ Farben (nur PAL/RAMPS)
const R5 = (...n) => Object.freeze(n.map((c) => PAL[c] || c));
const WOOD = RAMPS.wood, WALNUT = RAMPS.walnut, STEEL = RAMPS.steel, CHAR = RAMPS.charcoal;
const SEIDE = [RAMPS.pink, RAMPS.blue, RAMPS.yellow, RAMPS.teal, RAMPS.lilac]; // Stoffhimmel s.variant 0-4
const KOMMODE = R5('glass0', 'blue3', 'blue4', 'glass3', 'cream3');             // hellblaue Kommode
const POLSTER = R5('yellow0', 'yellow2', 'yellow3', 'yellow4', 'cream3');       // Wickelauflage
const KORB = R5('teal0', 'teal2', 'teal3', 'teal4', 'cream3');                  // Kinderwagen-Korb
const VERDECK = RAMPS.teal;                                                     // Verdeck dunkler
const MATTE = R5('green0', 'green2', 'green3', 'green4', 'cream3');             // Spieldecke
const DECKE = R5('pink0', 'pink2', 'pink3', 'pink4', 'cream3');                 // Babydecke
const TABLETT = R5('wood0', 'wood2', 'wood3', 'wood4', 'cream3');               // helles Holz
const PORZ = RAMPS.porcelain, GLAS = RAMPS.glass, SAUGER = RAMPS.sand, MILCH = RAMPS.cream;
const LAMP = RAMPS.lamp;

// Schlüsselrampen für umgefärbte Figurenteile (plan/04 §3.3). Genau die Werte von FIG_KEY in 41-figuren.js
// (hd/figuren, figuren.mjs): Der Kern ersetzt nur exakt passende Farben, alle 5 Töne müssen stimmen.
const KEY = Object.freeze({
  cloth1: Object.freeze(['#652f6e', '#a13ea7', '#c040b8', '#d67ec0', '#ecc2e1']),
  skin: RAMPS.skin,                                     // = FIG_KEY.skin
});
const ST = KEY.cloth1, SK = KEY.skin;

/** Kopf links oben (logisch, relativ zum Fußpunkt) je Pose: für head(c, F) im Einbau (Teil 2). */
export const KOPF = {
  'wachsen:sitzen': [-4, -15], 'wachsen:nickerchen': [-9, -8], 'wachsen:wiege': [-4, -10],
  'wachsen:gewickelt': [-11, -8], 'wachsen:strampeln': [-10, -8], 'wachsen:im_wagen': [-4, -9],
  'wachsen:hochstuhl': [-4, -15],
};

// ------------------------------------------------------------------ kleine Formen
const STAR5 = ['..y..', '.yyy.', 'yyyyy', '.yyy.', '.y.y.'];
const HEART5 = ['pp.pp', 'ppppp', 'ppppp', '.ppp.', '..p..'];
const HEART7 = ['.pp.pp.', 'ppppppp', 'ppppppp', '.ppppp.', '..ppp..', '...p...'];
const MOON = ['.bb', 'bb.', 'bb.', 'bb.', '.bb'];

/** Herz in Rampe r an (x, y), mit Glanz und Umriss. */
function herz(s, x, y, r, rows = HEART5) {
  s.part((p) => {
    p.ascii(rows, { p: r[2] }, x, y);
    p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
    p.set(x + 1, y + 1, r[4]);
  }, r);
}

// ------------------------------------------------------------------ Symbole 14×14
function iconBauch() {
  const s = new Sprite(14, 14), H = RAMPS.skinPale, R = RAMPS.red;
  s.part((p) => {
    p.circle(6.5, 6.5, 5.6, H[2]);
    p.shadeShape(H[2], H, { depth: 1, highlight: 1 });
    p.set(4, 3, H[4]).set(3, 4, H[4]);
  }, H);
  s.ascii(HEART5, { p: R[2] }, 5, 5);
  s.set(5, 5, R[3]).set(9, 6, R[1]).set(8, 7, R[1]);
  return s;
}
function iconTeddy() {
  const s = new Sprite(14, 14), B = WALNUT;
  s.part((p) => {
    p.circle(3, 3, 2, B[2]).circle(10, 3, 2, B[2]);
    p.ellipse(6.5, 7.5, 5.2, 4.6, B[2]);
    p.shadeShape(B[2], B, { depth: 1, highlight: 1 });
    p.set(3, 3, B[1]).set(10, 3, B[1]);
    p.ellipse(6.5, 9.5, 2.4, 1.8, 'sand3');
    p.rect(4, 6, 2, 2, 'eye').rect(8, 6, 2, 2, 'eye').set(4, 6, B[4]).set(8, 6, B[4]);
    p.rect(6, 9, 2, 1, 'eye');
  }, B);
  return s;
}
function iconFlasche() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rrect(4, 4, 6, 9, GLAS[3], 1);
    p.rect(5, 8, 4, 4, MILCH[2]).rect(5, 12, 4, 1, MILCH[1]);
    p.rect(5, 5, 1, 3, 'cream3');
  }, GLAS);
  s.part((p) => p.rect(4, 3, 6, 2, RAMPS.pink[2]).rect(4, 3, 6, 1, RAMPS.pink[3]), RAMPS.pink);
  s.part((p) => p.rrect(6, 0, 2, 3, SAUGER[2], 0).set(6, 0, SAUGER[3]), SAUGER);
  return s;
}
function iconGuckguck() {
  const s = new Sprite(14, 14), H = RAMPS.skinPale;
  for (const x of [1, 8]) {
    s.part((p) => {
      p.rrect(x, 2, 5, 9, H[2], 2);
      p.rect(x + 1, 1, 1, 2, H[2]).rect(x + 3, 1, 1, 2, H[2]);
      p.shadeShape(H[2], H, { depth: 1, highlight: 1 });
    }, H);
  }
  s.rect(6, 5, 2, 2, 'eye').set(6, 5, 'eyeHi');
  return s;
}
function iconHerzschlag() {
  const s = new Sprite(14, 14);
  herz(s, 1, 4, RAMPS.red, HEART7);
  const B = RAMPS.blue[2];
  s.rect(10, 3, 1, 1, B).rect(11, 4, 1, 2, B).rect(11, 6, 1, 2, B).rect(10, 8, 1, 1, B);
  s.rect(12, 2, 1, 1, B).rect(13, 3, 1, 6, B).rect(12, 9, 1, 1, B);
  return s;
}
function iconWiege() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(2, 11, 10, 1, WOOD[1]).set(1, 10, WOOD[1]).set(12, 10, WOOD[1]);
    p.rrect(2, 5, 10, 5, WOOD[2], 1);
    p.rect(3, 5, 8, 1, WOOD[3]).rect(5, 7, 1, 2, WOOD[1]).rect(8, 7, 1, 2, WOOD[1]);
  }, WOOD);
  s.part((p) => {
    p.poly([[1, 3], [3, 1], [6, 1], [6, 8], [1, 8]], RAMPS.pink[2]);
    p.rect(2, 2, 3, 1, RAMPS.pink[3]);
  }, RAMPS.pink);
  return s;
}
function iconWindel() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.poly([[1, 3], [13, 3], [13, 6], [9, 11], [5, 11], [1, 6]], PORZ[2]);
    p.rect(2, 4, 10, 1, PORZ[3]);
    p.rect(4, 8, 6, 1, PORZ[1]);
  }, PORZ);
  s.rect(1, 3, 2, 2, RAMPS.blue[2]).rect(11, 3, 2, 2, RAMPS.blue[2]);
  return s;
}

// ------------------------------------------------------------------ Wiege 22×16 (Frame 44×56, Pivot (0,56))
const WY = 24; // logisches y = 0 liegt bei HD-Zeile 24 (Platz für Knauf und Bauch-Symbol)
function wiege(v, phase) {
  const s = new Sprite(44, 56), Y = WY, r = SEIDE[v];
  if (phase !== null) { // warmer Schein hinter dem Korb (kein Umriss: Licht)
    const on = phase === 0;
    s.rrect(1, Y + 9, 42, 20, on ? LAMP[2] : LAMP[3], 4);
    s.dither(1, Y + 9, 42, 2, on ? LAMP[3] : LAMP[4], { only: on ? LAMP[2] : LAMP[3] });
  }
  // Beine und Kufe
  s.part((p) => {
    p.rect(8, Y + 24, 4, 5, WOOD[1]).rect(32, Y + 24, 4, 5, WOOD[1]);
    p.rect(8, Y + 24, 1, 5, WOOD[2]).rect(32, Y + 24, 1, 5, WOOD[2]);
    p.rect(4, Y + 29, 36, 2, WOOD[2]).rect(4, Y + 30, 36, 1, WOOD[1]);
    p.rect(2, Y + 27, 3, 3, WOOD[2]).rect(39, Y + 27, 3, 3, WOOD[2]);
    p.rect(5, Y + 29, 6, 1, WOOD[3]);
  }, WOOD);
  // Korb
  s.part((p) => {
    p.rrect(4, Y + 12, 36, 13, WOOD[2], 2);
    p.shadeShape(WOOD[2], WOOD, { depth: 1, highlight: 1 });
    p.rect(5, Y + 12, 34, 2, WOOD[3]).rect(7, Y + 12, 8, 1, WOOD[4]);
    p.rect(5, Y + 14, 34, 1, WOOD[1]);
    for (let i = 0; i < 4; i++) p.rect(16 + i * 6, Y + 17, 2, 5, WOOD[1]).rect(18 + i * 6, Y + 17, 1, 5, WOOD[3]);
    p.rect(5, Y + 22, 34, 1, WOOD[1]);
  }, WOOD);
  // Knauf
  s.part((p) => {
    p.rect(6, Y - 2, 2, 3, WOOD[1]);
    p.rrect(5, Y - 6, 4, 4, RAMPS.yellow[2], 1).set(6, Y - 5, RAMPS.yellow[4]).set(8, Y - 4, RAMPS.yellow[1]);
  }, RAMPS.yellow);
  // Stoffhimmel am Kopfende (Haube mit Bogenkante)
  s.part((p) => {
    p.poly([[1, Y + 18], [1, Y + 4], [4, Y + 1], [10, Y + 1], [14, Y + 5], [14, Y + 18]], r[2]);
    for (let x = 1; x <= 14; x++) if (x % 5 === 0) p.set(x, Y + 17, null);
    p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
    p.rect(3, Y + 3, 7, 2, r[3]).rect(4, Y + 3, 2, 1, r[4]);
    p.rect(5, Y + 8, 1, 8, r[1]).rect(10, Y + 9, 1, 7, r[1]);
    p.rect(2, Y + 15, 11, 1, r[3]);
  }, r);
  if (phase !== null) {
    const d = phase === 0 ? 0 : 2;
    s.sparkle(41, Y + 4 + d, LAMP[1], 1, LAMP[2]);
    s.sparkle(36, Y + 0 + d, LAMP[2], 1, LAMP[3]);
    s.blit(iconBauch(), 15, Y - 22 + d);
  }
  return s;
}

// ------------------------------------------------------------------ Wickeltisch 22×20
function wickeltisch(sw) {
  const s = new Sprite(44, 40);
  // Mobile-Stange und Arm (dünn: ohne Umriss)
  s.rect(38, 0, 2, 16, WOOD[1]).rect(38, 0, 1, 16, WOOD[2]);
  s.rect(14, 0, 26, 2, WOOD[1]).rect(14, 0, 24, 1, WOOD[2]);
  // Fäden und Anhänger
  s.rect(17 + sw, 2, 1, 3, 'inkSoft').rect(26 - sw, 2, 1, 4, 'inkSoft').rect(34 + sw, 2, 1, 3, 'inkSoft');
  s.part((p) => { p.ascii(STAR5, { y: RAMPS.yellow[2] }, 15 + sw, 5); p.set(17 + sw, 6, RAMPS.yellow[4]); }, RAMPS.yellow);
  herz(s, 24 - sw, 6, RAMPS.pink);
  s.part((p) => { p.ascii(MOON, { b: RAMPS.blue[2] }, 33 + sw, 5); p.set(34 + sw, 5, RAMPS.blue[3]); }, RAMPS.blue);
  // Kommode mit zwei Schubladen
  s.part((p) => {
    p.rect(3, 17, 38, 20, KOMMODE[2]);
    p.rect(3, 17, 38, 1, KOMMODE[3]).rect(3, 17, 1, 20, KOMMODE[3]);
    p.rect(40, 17, 1, 20, KOMMODE[1]).rect(3, 36, 38, 1, KOMMODE[1]);
    for (const y0 of [19, 28]) {
      p.rect(6, y0, 32, 7, KOMMODE[2]);
      p.rect(6, y0, 32, 1, KOMMODE[1]).rect(6, y0, 1, 7, KOMMODE[1]);
      p.rect(7, y0 + 6, 31, 1, KOMMODE[4]).rect(37, y0 + 1, 1, 6, KOMMODE[4]);
    }
  }, KOMMODE);
  for (const y0 of [21, 30]) s.part((p) => p.rect(21, y0, 2, 2, WALNUT[2]).set(21, y0, WALNUT[3]), WALNUT);
  s.part((p) => { p.rect(5, 38, 4, 2, WALNUT[2]).rect(35, 38, 4, 2, WALNUT[2]); p.rect(5, 39, 4, 1, WALNUT[1]).rect(35, 39, 4, 1, WALNUT[1]); }, null);
  // Wickelauflage
  s.part((p) => {
    p.rrect(1, 12, 42, 5, POLSTER[2], 2);
    p.shadeShape(POLSTER[2], POLSTER, { depth: 1, highlight: 1 });
    p.rect(3, 12, 38, 1, POLSTER[3]).rect(4, 12, 6, 1, POLSTER[4]);
    for (let x = 6; x < 40; x += 6) p.set(x, 14, POLSTER[1]);
  }, POLSTER);
  // Puderdose
  s.part((p) => {
    p.rrect(4, 8, 7, 4, PORZ[2], 1).rect(5, 8, 2, 1, PORZ[4]).rect(10, 9, 1, 2, PORZ[1]);
    p.rect(4, 7, 7, 2, RAMPS.pink[2]).rect(4, 7, 3, 1, RAMPS.pink[3]);
    p.rect(6, 5, 3, 2, RAMPS.pink[2]).set(6, 5, RAMPS.pink[4]);
  }, PORZ);
  return s;
}

// ------------------------------------------------------------------ Kinderwagen 20×18 (Frame 40×38, Pivot (0,38))
const KY = 2;
function rad(s, cx, cy, spin) {
  s.part((p) => {
    p.circle(cx, cy, 3.6, CHAR[2]);
    p.circle(cx, cy, 2.2, STEEL[2]);
    p.set(cx - 1, cy - 2, STEEL[3]);
    if (spin) p.set(cx - 1, cy - 1, STEEL[1]).set(cx + 1, cy + 1, STEEL[1]).set(cx + 1, cy - 1, STEEL[1]).set(cx - 1, cy + 1, STEEL[1]);
    else p.set(cx, cy - 1, STEEL[1]).set(cx, cy + 1, STEEL[1]).set(cx - 1, cy, STEEL[1]).set(cx + 1, cy, STEEL[1]);
    p.set(cx, cy, STEEL[4]);
    p.set(cx - 3, cy - 1, CHAR[3]).set(cx - 2, cy - 3, CHAR[3]);
  }, CHAR);
}
function kinderwagen(d, spin) {
  const s = new Sprite(40, 38), Y = KY;
  // Gestell und Räder (wippen nicht)
  s.part((p) => {
    p.rect(9, Y + 26, 24, 2, STEEL[2]).rect(9, Y + 26, 24, 1, STEEL[3]);
    p.rect(13, Y + 23 + d, 2, 3 - d, STEEL[1]).rect(27, Y + 23 + d, 2, 3 - d, STEEL[1]);
  }, STEEL);
  rad(s, 11, Y + 31, spin);
  rad(s, 30, Y + 31, spin);
  // Schiebegriff
  s.line(3, Y + 6 + d, 7, Y + 16 + d, STEEL[1]).line(4, Y + 6 + d, 8, Y + 16 + d, STEEL[2]);
  s.part((p) => p.rrect(1, Y + 4 + d, 5, 2, CHAR[3], 0).set(1, Y + 4 + d, CHAR[4]), CHAR);
  // runder Korb
  s.part((p) => {
    p.rrect(7, Y + 11 + d, 28, 14, KORB[2], 4);
    p.shadeShape(KORB[2], KORB, { depth: 2, highlight: 1 });
    p.rect(9, Y + 11 + d, 24, 2, KORB[3]).rect(10, Y + 11 + d, 5, 1, KORB[4]);
    p.rect(8, Y + 20 + d, 26, 1, KORB[1]);
    for (const x of [13, 19, 25]) p.rect(x, Y + 16 + d, 2, 2, 'cream3');
  }, KORB);
  // Verdeck am Kopfende (rechts), mit Falten
  s.part((p) => {
    p.poly([[21, Y + 12 + d], [21, Y + 5 + d], [25, Y + 1 + d], [33, Y + 1 + d], [37, Y + 5 + d], [37, Y + 12 + d]], VERDECK[2]);
    p.shadeShape(VERDECK[2], VERDECK, { depth: 1, highlight: 1 });
    p.rect(25, Y + 2 + d, 8, 1, VERDECK[3]).set(26, Y + 2 + d, VERDECK[4]);
    p.line(26, Y + 4 + d, 25, Y + 11 + d, VERDECK[1]).line(31, Y + 3 + d, 31, Y + 11 + d, VERDECK[1]);
    p.rect(21, Y + 11 + d, 17, 1, VERDECK[3]);
  }, VERDECK);
  return s;
}

// ------------------------------------------------------------------ Spieldecke 24×10
function spieldecke(sw) {
  const s = new Sprite(48, 20);
  // Spielbogen (dünn: ohne Umriss)
  s.rect(4, 2, 2, 13, WOOD[2]).rect(5, 2, 1, 13, WOOD[1]);
  s.rect(42, 2, 2, 13, WOOD[2]).rect(43, 2, 1, 13, WOOD[1]);
  s.rect(4, 0, 40, 2, WOOD[2]).rect(5, 0, 38, 1, WOOD[3]).rect(8, 0, 6, 1, WOOD[4]);
  // Fäden und Figürchen
  s.rect(14 + sw, 2, 1, 2, 'inkSoft').rect(24 - sw, 2, 1, 2, 'inkSoft').rect(34 + sw, 2, 1, 2, 'inkSoft');
  s.part((p) => { p.ascii(STAR5, { y: RAMPS.yellow[2] }, 12 + sw, 4); p.set(14 + sw, 5, RAMPS.yellow[4]); }, RAMPS.yellow);
  s.part((p) => {
    p.circle(24.5 - sw, 6.5, 2.9, RAMPS.red[2]);
    p.shadeShape(RAMPS.red[2], RAMPS.red, { depth: 1, highlight: 1 });
    p.rect(24 - sw, 6, 2, 2, null);
  }, RAMPS.red);
  s.part((p) => { p.shadeEllipse(34.5 + sw, 6.5, 2.2, 2.2, RAMPS.blue); p.set(34 + sw, 5, RAMPS.blue[4]); }, RAMPS.blue);
  // Decke mit Steppmuster
  s.part((p) => {
    p.rrect(1, 14, 46, 5, MATTE[2], 2);
    p.shadeShape(MATTE[2], MATTE, { depth: 1, highlight: 1 });
    p.rect(3, 14, 42, 1, MATTE[3]);
    for (let i = 0; i < 5; i++) p.rect(6 + i * 8, 16, 2, 2, i % 2 ? 'cream3' : MATTE[1]);
  }, MATTE);
  return s;
}

// ------------------------------------------------------------------ Hochstuhl 12×22
function hochstuhl(k) {
  const s = hdS(12, 22);
  // Beine, Füße, Querstrebe
  s.part((p) => {
    p.rect(2, 26, 2, 14, WOOD[1]).rect(20, 26, 2, 14, WOOD[1]);
    p.rect(2, 26, 1, 14, WOOD[2]).rect(20, 26, 1, 14, WOOD[2]);
    p.rect(1, 40, 4, 3, WOOD[1]).rect(19, 40, 4, 3, WOOD[1]).rect(1, 40, 4, 1, WOOD[2]).rect(19, 40, 4, 1, WOOD[2]);
    p.rect(4, 35, 16, 2, WOOD[2]).rect(4, 36, 16, 1, WOOD[1]);
  }, WOOD);
  // Lehne (Bogen) mit Herz
  s.part((p) => {
    p.rrect(5, 3, 14, 18, WOOD[2], 3);
    p.shadeShape(WOOD[2], WOOD, { depth: 1, highlight: 1 });
    p.rect(8, 3, 8, 1, WOOD[4]);
    p.ascii(HEART5, { p: WOOD[1] }, 10, 8);
  }, WOOD);
  // Sitz
  s.part((p) => { p.rect(3, 21, 18, 4, WOOD[2]).rect(3, 21, 18, 1, WOOD[3]).rect(3, 24, 18, 1, WOOD[1]); }, WOOD);
  // Tablett
  s.part((p) => { p.rect(1, 17, 22, 2, TABLETT[2]).rect(1, 17, 22, 1, TABLETT[3]).rect(3, 17, 4, 1, TABLETT[4]); }, TABLETT);
  // Schälchen mit Brei
  s.part((p) => {
    p.rect(4, 12, 4, 2, RAMPS.orange[2]).set(4, 12, RAMPS.orange[3]);
    p.rect(2, 14, 8, 2, PORZ[2]).rect(3, 16, 6, 0, PORZ[2]).rect(2, 14, 8, 1, PORZ[3]).set(9, 15, PORZ[1]);
  }, PORZ);
  // Löffel
  s.part((p) => {
    p.rect(13 + k, 15, 6, 1, STEEL[2]);
    p.rect(19 + k, 13, 2, 2, STEEL[2]).set(19 + k, 13, STEEL[4]);
  }, STEEL);
  return s;
}

// ------------------------------------------------------------------ kleine Dinge
function flasche() {
  const s = hdS(7, 11);
  s.part((p) => {
    p.rrect(3, 7, 8, 14, GLAS[3], 1);
    p.rect(3, 13, 8, 7, MILCH[2]).rect(3, 13, 8, 1, MILCH[3]).rect(9, 14, 2, 6, MILCH[1]).rect(4, 19, 6, 1, MILCH[1]);
    p.rect(4, 8, 1, 4, 'cream3');
    p.rect(8, 9, 2, 1, GLAS[1]).rect(8, 11, 2, 1, GLAS[1]);
  }, GLAS);
  s.part((p) => { p.rect(2, 5, 10, 2, RAMPS.pink[2]).rect(2, 5, 10, 1, RAMPS.pink[3]); }, RAMPS.pink);
  s.part((p) => { p.rrect(5, 1, 4, 4, SAUGER[2], 1).set(5, 2, SAUGER[3]).set(8, 3, SAUGER[1]); }, SAUGER);
  return s;
}
function rassel() {
  const s = hdS(8, 10);
  s.part((p) => {
    p.rect(6, 12, 4, 5, RAMPS.yellow[2]).rect(6, 12, 1, 5, RAMPS.yellow[3]).rect(9, 12, 1, 5, RAMPS.yellow[1]);
    p.rrect(5, 16, 6, 3, RAMPS.yellow[1], 1).rect(6, 16, 3, 1, RAMPS.yellow[2]);
  }, RAMPS.yellow);
  s.part((p) => {
    p.shadeEllipse(7.5, 6, 5, 5, RAMPS.red);
    p.rect(5, 3, 2, 1, RAMPS.red[4]);
    p.rect(6, 7, 2, 2, 'cream3').rect(10, 5, 2, 2, RAMPS.yellow[2]);
  }, RAMPS.red);
  return s;
}
function schnuller() {
  const s = hdS(10, 10);
  s.part((p) => {
    p.ellipse(9.5, 3, 4, 2.6, RAMPS.yellow[2]);
    p.ellipse(9.5, 3, 2, 1, null);
    p.rect(9, 2, 2, 2, null);
    p.set(7, 1, RAMPS.yellow[4]);
  }, RAMPS.yellow);
  s.part((p) => {
    p.rrect(1, 7, 18, 7, RAMPS.blue[2], 3);
    p.shadeShape(RAMPS.blue[2], RAMPS.blue, { depth: 1, highlight: 1 });
    p.rect(4, 8, 10, 1, RAMPS.blue[3]).rect(5, 8, 3, 1, RAMPS.blue[4]);
    p.circle(9.5, 10.5, 1.2, RAMPS.blue[1]);
  }, RAMPS.blue);
  s.part((p) => { p.rrect(8, 14, 4, 5, SAUGER[2], 1).set(8, 15, SAUGER[3]).set(11, 17, SAUGER[1]); }, SAUGER);
  return s;
}
function hdS(w, h) { return new Sprite(2 * w, 2 * h); }

// ------------------------------------------------------------------ Hand-Dinge (Pivot = Handpunkt)
function itemFlasche() { // logisch x-1..x+1, y-5..y
  const s = new Sprite(8, 14);
  s.part((p) => { p.rect(2, 6, 4, 7, GLAS[3]).rect(2, 9, 4, 4, MILCH[2]).set(2, 6, 'cream3').rect(5, 10, 1, 3, MILCH[1]); }, GLAS);
  s.part((p) => p.rect(2, 4, 4, 2, RAMPS.pink[2]).rect(2, 4, 4, 1, RAMPS.pink[3]), null);
  s.part((p) => p.rect(3, 1, 2, 3, SAUGER[2]).set(3, 1, SAUGER[3]), null);
  return s;
}
function itemRassel() {
  const s = new Sprite(8, 14);
  s.part((p) => p.rect(3, 7, 2, 6, RAMPS.yellow[2]).rect(4, 7, 1, 6, RAMPS.yellow[1]), null);
  s.part((p) => { p.rrect(1, 1, 6, 6, RAMPS.red[2], 1); p.shadeShape(RAMPS.red[2], RAMPS.red, { depth: 1, highlight: 1 }); p.set(3, 3, 'cream3'); }, RAMPS.red);
  return s;
}
function itemSchnuller() {
  const s = new Sprite(8, 8);
  s.part((p) => { p.rect(1, 3, 6, 3, RAMPS.blue[2]).rect(1, 3, 6, 1, RAMPS.blue[3]); }, RAMPS.blue);
  s.rect(3, 1, 2, 2, RAMPS.yellow[2]).set(3, 1, RAMPS.yellow[3]);
  return s;
}

// ------------------------------------------------------------------ Posen (Körper ohne Kopf, KEY-Farben)
/** Sitzendes Baby; Fußpunkt bei HD (12, 18). b = Armstellung 0/1. */
function poseSitzen(b) {
  const s = new Sprite(24, 18), ox = 12, oy = 18, X = (l) => ox + 2 * l, Y = (l) => oy + 2 * l;
  const l = b, r = 1 - b;
  // Beinchen mit Füßen
  s.part((p) => {
    p.rrect(X(-4), Y(-2), 6, 4, ST[2], 1).rrect(X(1), Y(-2), 6, 4, ST[2], 1);
    p.rect(X(-4), Y(-1) + 1, 6, 1, ST[1]).rect(X(1), Y(-1) + 1, 6, 1, ST[1]);
    p.rrect(X(-5), Y(-1) - 1, 3, 3, SK[2], 1).rrect(X(4) - 1, Y(-1) - 1, 3, 3, SK[2], 1);
  }, ST);
  // Rumpf (Strampler)
  s.part((p) => {
    p.rrect(X(-3) - 1, Y(-7) - 1, 14, 12, ST[2], 2);
    p.shadeShape(ST[2], ST, { depth: 1, highlight: 1 });
    p.rect(X(-3), Y(-7) - 1, 8, 1, ST[3]).set(X(-3), Y(-7), ST[4]);
    p.rect(X(-1), Y(-4), 4, 1, ST[1]);
  }, ST);
  // Arme (Ärmel + Hand)
  for (const [ax, up] of [[X(-5), l], [X(4), r]]) {
    s.part((p) => {
      p.rect(ax, Y(-6 - up), 2, 4, ST[2]).rect(ax + 1, Y(-6 - up), 1, 4, ST[1]);
      p.rect(ax, Y(-7 - up), 2, 2, SK[2]).set(ax, Y(-7 - up), SK[3]);
    }, ST);
  }
  return s;
}
/** Liegendes Baby ohne Decke (gewickelt/strampeln); Körper-Ursprung X bei HD (4, 16). k = 0/1. */
function poseLiegend(k) {
  const s = new Sprite(26, 16), ox = 4, oy = 16, X = (l) => ox + 2 * l, Y = (l) => oy + 2 * l;
  // Beine strampeln (hinter dem Körper): schräg nach oben, Füßchen am Ende
  for (const [hx, fx, up] of [[14, 16, k], [18, 21, 1 - k]]) {
    s.part((p) => {
      const fy = 5 - 2 * up;
      p.thickLine(hx, 11, fx, fy + 1, 1, SK[2]);
      p.rrect(fx - 1, fy - 1, 4, 3, SK[2], 1).set(fx, fy - 1, SK[3]);
    }, SK);
  }
  // Körper
  s.part((p) => {
    p.rrect(X(-1) + 1, Y(-5) + 1, 14, 8, ST[2], 2);
    p.shadeShape(ST[2], ST, { depth: 1, highlight: 1 });
    p.rect(X(0), Y(-4), 5, 1, ST[3]).set(X(0), Y(-4), ST[4]);
  }, ST);
  // Windel
  s.part((p) => {
    p.rrect(X(3), Y(-4), 7, 7, PORZ[3], 1);
    p.rect(X(3), Y(-4), 7, 1, PORZ[4]).rect(X(3) + 6, Y(-4) + 1, 1, 5, PORZ[1]).rect(X(3) + 1, Y(-1), 5, 1, PORZ[1]);
    p.rect(X(3) + 1, Y(-4) + 1, 2, 2, RAMPS.blue[3]);
  }, PORZ);
  // Ärmchen nach oben
  s.part((p) => {
    for (const [lx, up] of [[0, 1 - k], [2, k]]) {
      p.rect(X(lx), Y(-6 - up), 2, 2 + 2 * up, SK[2]).set(X(lx), Y(-6 - up), SK[3]);
    }
  }, SK);
  return s;
}
/** Decke über liegendem Baby (nickerchen): Fußpunkt bei HD (4, 12). */
function poseNickerchen() {
  const s = new Sprite(26, 12);
  s.part((p) => {
    p.rrect(3, 3, 20, 8, DECKE[2], 3);
    p.ellipse(14.5, 4.5, 7, 2.5, DECKE[2]);
    p.shadeShape(DECKE[2], DECKE, { depth: 1, highlight: 1 });
    p.rect(3, 4, 4, 6, DECKE[3]).rect(4, 3, 3, 1, DECKE[4]).rect(7, 4, 1, 6, DECKE[1]);
    p.set(12, 7, DECKE[1]).set(17, 7, DECKE[1]).set(13, 6, DECKE[4]).set(18, 6, DECKE[3]);
    p.rect(11, 2, 5, 1, DECKE[3]);
  }, DECKE);
  return s;
}
/** Decke in der Wiege (Fußpunkt HD (12, 8)) bzw. im Kinderwagen (Fußpunkt HD (10, 6)). */
function poseDecke(w, h, ox, oy, lx, ly, lw, lh) {
  const s = new Sprite(w, h), X = (l) => ox + 2 * l, Y = (l) => oy + 2 * l;
  s.part((p) => {
    p.rrect(X(lx), Y(ly), 2 * lw, 2 * lh, DECKE[2], 1);
    p.rect(X(lx) + 1, Y(ly), 2 * lw - 2, 2, DECKE[4]).rect(X(lx) + 1, Y(ly) + 2, 2 * lw - 2, 1, DECKE[1]);
    for (let x = X(lx) + 3; x < X(lx) + 2 * lw - 2; x += 5) p.set(x, Y(ly) + 4, DECKE[3]);
  }, DECKE);
  return s;
}
/** Baby im Hochstuhl: Strampler + Tablett; Fußpunkt HD (14, 18). */
function poseHochstuhl() {
  const s = new Sprite(28, 18), ox = 14, oy = 18, X = (l) => ox + 2 * l, Y = (l) => oy + 2 * l;
  s.part((p) => {
    p.rrect(X(-4) + 1, Y(-8) + 1, 14, 12, ST[2], 2);
    p.shadeShape(ST[2], ST, { depth: 1, highlight: 1 });
    p.rect(X(-3), Y(-8) + 1, 8, 1, ST[3]).set(X(-3), Y(-7), ST[4]);
  }, ST);
  s.part((p) => { p.rect(X(-6) + 1, Y(-3) + 1, 22, 2, TABLETT[2]).rect(X(-6) + 1, Y(-3) + 1, 22, 1, TABLETT[3]).rect(X(-5), Y(-3) + 1, 4, 1, TABLETT[4]); }, TABLETT);
  // Händchen auf dem Tablett
  s.part((p) => { p.rect(X(-4), Y(-4), 3, 2, SK[2]).rect(X(3) - 1, Y(-4), 3, 2, SK[2]).set(X(-4), Y(-4), SK[3]).set(X(3) - 1, Y(-4), SK[3]); }, SK);
  return s;
}
const LX = [11, 10, 8, 6, 4, 2, 6, 10], LY = [-19, -22, -22, -20, -17, -13, -16, -19];
/** Flugzeug-Löffel Stellung ph; Fußpunkt HD (14, 32). */
function poseLoeffel(ph) {
  const s = new Sprite(30, 32), ox = 14, oy = 32;
  const bx = ox + 2 * (LX[ph] - 8), by = oy + 2 * (LY[ph] + 8);
  s.part((p) => {
    p.rect(bx, by, 4, 2, STEEL[2]).rect(bx, by + 1, 4, 1, STEEL[1]).set(bx, by, STEEL[3]);
    p.rect(bx + 4, by, 2, 1, STEEL[2]).rect(bx + 5, by - 1, 2, 1, STEEL[2]);
  }, STEEL);
  s.part((p) => { p.rect(bx, by - 2, 4, 2, RAMPS.orange[2]).set(bx, by - 2, RAMPS.orange[3]); }, RAMPS.orange);
  return s;
}
/** Breischälchen an der Hand (Pivot = Handpunkt HD (2, 4)). */
function poseFuettern() {
  const s = new Sprite(14, 8);
  s.part((p) => {
    p.rect(2, 1, 6, 1, RAMPS.orange[2]).set(3, 1, RAMPS.orange[3]);
    p.rect(1, 2, 8, 2, PORZ[2]).rect(2, 4, 6, 1, PORZ[2]).rect(1, 2, 8, 1, PORZ[3]).set(8, 3, PORZ[1]);
  }, PORZ);
  s.part((p) => p.rect(8, 1, 4, 1, SAUGER[2]).set(11, 0, SAUGER[2]), null);
  return s;
}

// ------------------------------------------------------------------ charLayers
/** Kugelbauch Stufe n auf Rumpf b8x8; Pivot (4, 0) = (F.bx, F.bodyTop). */
function bauch(n) {
  const s = new Sprite(24, 26);
  const [cy, rx, ry] = [[16, 8, 3], [16.5, 9.6, 4.6], [17, 10.2, 6.2]][n - 1];
  const cut = Math.round(cy - ry * 0.35);
  s.part((p) => {
    p.ellipse(12, cy, rx, ry, ST[2]);
    p.shadeShape(ST[2], ST, { depth: n > 1 ? 2 : 1, highlight: 0 });
    p.ellipse(9, cy - ry * 0.35, rx * 0.35, ry * 0.25, ST[3]);
    p.set(Math.round(8 - rx * 0.2), Math.round(cy - ry * 0.45), ST[4]);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (y < cut && p.get(x, y) === ST[1]) p.set(x, y, ST[2]);
  }, ST);
  // Oberkante gehört zum Hemd: dort keinen Umriss
  for (let y = 0; y < cut; y++) for (let x = 0; x < s.w; x++) if (s.get(x, y) === ST[0] && x >= 4 && x < 20) s.set(x, y, ST[2]);
  for (let y = 0; y < cut - 1; y++) for (let x = 0; x < s.w; x++) if (s.get(x, y) === ST[0]) s.set(x, y, null);
  return s;
}
/** Bündel beim Tragen (Baby b6x3, Beine 2): 8×7 logisch ab (F.bx-1, F.bodyTop-1); Pivot (2, 2). */
function buendel() {
  const s = new Sprite(16, 14);
  s.part((p) => {
    p.rrect(1, 1, 14, 12, DECKE[2], 2);
    p.shadeShape(DECKE[2], DECKE, { depth: 1, highlight: 1 });
    p.rect(2, 1, 12, 2, DECKE[4]);
    p.line(2, 6, 9, 12, DECKE[1]);
    p.rect(9, 7, 3, 1, DECKE[3]);
  }, DECKE);
  return s;
}

// ------------------------------------------------------------------ Partikel
function puder() { // Pivot (2, 3) = (x, y) des alten R(x, y, 2, 1)
  const s = new Sprite(8, 6);
  s.rect(1, 3, 5, 2, 'cream3').rect(2, 2, 3, 1, 'cream3').rect(3, 1, 2, 1, RAMPS.lavender[4]);
  s.set(1, 4, RAMPS.lavender[3]).set(5, 4, RAMPS.lavender[3]).set(6, 2, RAMPS.pink[4]);
  return s;
}
function stern(n) { // Pivot = Mitte
  const s = new Sprite(8, 8), c = RAMPS.fire[4];
  if (n === 0) s.rect(3, 3, 2, 2, c);
  else { s.rect(3, 1, 2, 6, c).rect(1, 3, 6, 2, c).rect(3, 3, 2, 2, 'cream3'); }
  return s;
}

// ------------------------------------------------------------------ Blatt bauen
const sh = new Blatt('wachsen');
for (let v = 0; v < SEIDE.length; v++) {
  sh.add(`wachsen:wiege.v${v}`, wiege(v, null), { pivot: { x: 0, y: 56 } });
  for (const ph of [0, 1]) sh.add(`wachsen:wiege.v${v}.leuchten.${ph}`, wiege(v, ph), { tag: `wachsen:wiege.v${v}.leuchten`, duration: 500, pivot: { x: 0, y: 56 } });
}
sh.add('wachsen:wickeltisch', wickeltisch(0), { logical: [22, 20] });
[0, 1, 0, -1].forEach((sw, i) => sh.add(`wachsen:wickeltisch.dreht.${i}`, wickeltisch(sw), { tag: 'wachsen:wickeltisch.dreht', duration: 150, logical: [22, 20] }));
sh.add('wachsen:kinderwagen', kinderwagen(0, false), { pivot: { x: 0, y: 38 } });
sh.add('wachsen:kinderwagen.faehrt.0', kinderwagen(0, false), { tag: 'wachsen:kinderwagen.faehrt', duration: 167, pivot: { x: 0, y: 38 } });
sh.add('wachsen:kinderwagen.faehrt.1', kinderwagen(-2, true), { tag: 'wachsen:kinderwagen.faehrt', duration: 167, pivot: { x: 0, y: 38 } });
sh.add('wachsen:spieldecke', spieldecke(0), { logical: [24, 10] });
[0, 1, 0, -1].forEach((sw, i) => sh.add(`wachsen:spieldecke.dreht.${i}`, spieldecke(sw), { tag: 'wachsen:spieldecke.dreht', duration: 150, logical: [24, 10] }));
sh.add('wachsen:hochstuhl', hochstuhl(0), { logical: [12, 22] });
[1, -1].forEach((k, i) => sh.add(`wachsen:hochstuhl.klappert.${i}`, hochstuhl(k), { tag: 'wachsen:hochstuhl.klappert', duration: 60, logical: [12, 22] }));
sh.add('wachsen:flasche', flasche(), { logical: [7, 11] });
sh.add('wachsen:rassel', rassel(), { logical: [8, 10] });
sh.add('wachsen:schnuller', schnuller(), { logical: [10, 10] });

sh.add('item.wachsen:flasche', itemFlasche(), { pivot: { x: 3, y: 13 } });
sh.add('item.wachsen:rassel', itemRassel(), { pivot: { x: 3, y: 13 } });
sh.add('item.wachsen:schnuller', itemSchnuller(), { pivot: { x: 3, y: 7 } });

sh.add('pose.wachsen:sitzen.k8.0', poseSitzen(0), { tag: 'pose.wachsen:sitzen.k8', duration: 500, pivot: { x: 12, y: 18 } });
sh.add('pose.wachsen:sitzen.k8.1', poseSitzen(1), { tag: 'pose.wachsen:sitzen.k8', duration: 500, pivot: { x: 12, y: 18 } });
sh.add('pose.wachsen:nickerchen.k8', poseNickerchen(), { pivot: { x: 4, y: 12 } });
sh.add('pose.wachsen:wiege.k8', poseDecke(26, 8, 12, 8, -5, -3, 11, 3), { pivot: { x: 12, y: 8 } });
for (const k of [0, 1]) sh.add(`pose.wachsen:gewickelt.k8.${k}`, poseLiegend(k), { tag: 'pose.wachsen:gewickelt.k8', duration: 250, pivot: { x: 8, y: 16 } });
for (const k of [0, 1]) sh.add(`pose.wachsen:strampeln.k8.${k}`, poseLiegend(k), { tag: 'pose.wachsen:strampeln.k8', duration: 250, pivot: { x: 6, y: 16 } });
sh.add('pose.wachsen:im_wagen.k8', poseDecke(22, 6, 10, 6, -4, -2, 9, 2), { pivot: { x: 10, y: 6 } });
sh.add('pose.wachsen:hochstuhl.k8', poseHochstuhl(), { pivot: { x: 14, y: 18 } });
for (let ph = 0; ph < 8; ph++) sh.add(`pose.wachsen:hochstuhl.over.${ph}`, poseLoeffel(ph), { tag: 'pose.wachsen:hochstuhl.over', duration: 333, pivot: { x: 14, y: 32 } });
sh.add('pose.wachsen:fuettern.over', poseFuettern(), { pivot: { x: 2, y: 4 } });

for (const n of [1, 2, 3]) sh.add(`fig.rumpf.b8x8.wachsen:bauch.${n}`, bauch(n), { pivot: { x: 4, y: 0 } });
sh.add('fig.rumpf.b6x3.wachsen:buendel', buendel(), { pivot: { x: 2, y: 2 } });

sh.add('icon.wachsen:kuscheln', iconTeddy());
sh.add('icon.wachsen:bauch', iconBauch());
sh.add('icon.wachsen:flasche', iconFlasche());
sh.add('icon.wachsen:guckguck', iconGuckguck());
sh.add('icon.wachsen:herzschlag', iconHerzschlag());
sh.add('icon.wachsen:wiege', iconWiege());
sh.add('icon.wachsen:windel', iconWindel());

sh.add('p.wachsen:puder', puder(), { pivot: { x: 2, y: 3 } });
sh.add('p.wachsen:stern.0', stern(0), { pivot: { x: 4, y: 4 } });
sh.add('p.wachsen:stern.1', stern(1), { pivot: { x: 4, y: 4 } });

sh.write(artDir(import.meta.url));

// ------------------------------------------------------------------ Vorschau (nicht nach art/)
if (process.argv.includes('--vorschau')) {
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = join(tmpdir(), 'puppenstube-pixel');
  // Figuren-Frames zum Ansehen: Schlüsselfarben -> blaues Hemd, Haut 2, dazu ein einfacher k8-Kopf
  const zeig = (spr) => {
    const c = spr.clone();
    ST.forEach((k, i) => c.replace(k, RAMPS.blue[i]));
    SK.forEach((k, i) => c.replace(k, RAMPS.skin[i]));
    return c;
  };
  const kopf = (face) => {
    const k = new Sprite(18, 16), H = RAMPS.skin;
    k.part((p) => { p.rrect(1, 1, 16, 14, H[2], 3); p.shadeShape(H[2], H, { depth: 1, highlight: 1 }); }, H);
    k.rect(6, 0, 6, 2, RAMPS.hairBrown[2]).rect(8, 0, 2, 1, RAMPS.hairBrown[3]);
    if (face === 'sleep') k.rect(4, 7, 3, 1, 'eye').rect(11, 7, 3, 1, 'eye');
    else k.rect(5, 6, 2, 2, 'eye').rect(11, 6, 2, 2, 'eye');
    k.rect(3, 9, 2, 1, 'cheek').rect(13, 9, 2, 1, 'cheek').rect(8, 10, 2, 1, 'mouth');
    return k;
  };
  const mit = (name, face, extra) => {
    const it = sh.items.find((i) => i.name === name), pv = it.pivot;
    const hp = KOPF[name.split('.')[1]];
    const c = new Sprite(44, 44), ox = 22 - pv.x + (hp ? 0 : 0), oy = 40;
    if (hp) c.blit(kopf(face), 22 + 2 * hp[0] - 1, oy + 2 * hp[1] - 1);
    c.blit(zeig(it.sprite), 22 - pv.x, oy - pv.y);
    if (extra) for (const e of extra) { const x = sh.items.find((i) => i.name === e); c.blit(x.sprite, 22 - x.pivot.x, oy - x.pivot.y); }
    return c;
  };
  const typen = sh.items.filter((i) => i.name.startsWith('wachsen:')).map((i) => i.sprite);
  contactSheet(join(dir, 'wachsen-typen.png'), typen, { scale: 4, cols: 6, night: true });
  const figs = [
    mit('pose.wachsen:sitzen.k8.0', 'happy'), mit('pose.wachsen:sitzen.k8.1', 'happy'),
    mit('pose.wachsen:nickerchen.k8', 'sleep'), mit('pose.wachsen:wiege.k8', 'sleep'),
    mit('pose.wachsen:gewickelt.k8.0', 'happy'), mit('pose.wachsen:gewickelt.k8.1', 'happy'),
    mit('pose.wachsen:im_wagen.k8', 'sleep'), mit('pose.wachsen:hochstuhl.k8', 'happy', ['pose.wachsen:hochstuhl.over.0']),
    mit('pose.wachsen:hochstuhl.k8', 'happy', ['pose.wachsen:hochstuhl.over.5']),
    ...[0, 1, 2, 3].map((n) => {
      const c = new Sprite(30, 44), bx = 7, top = 10;
      c.part((p) => { p.rect(bx + 1, top + 16, 6, 12, RAMPS.blue[1]).rect(bx + 9, top + 16, 6, 12, RAMPS.blue[1]); }, RAMPS.blue);
      c.part((p) => { p.rect(bx, top, 16, 16, RAMPS.red[2]); p.shadeShape(RAMPS.red[2], RAMPS.red, { depth: 1 }); }, RAMPS.red);
      c.blit(kopf('happy').scaled(1), bx - 1, top - 16);
      if (n) { const b = sh.items.find((i) => i.name === `fig.rumpf.b8x8.wachsen:bauch.${n}`).sprite.clone(); ST.forEach((k, i) => b.replace(k, RAMPS.red[i])); c.blit(b, bx - 4, top); }
      return c;
    }),
    sh.items.find((i) => i.name === 'fig.rumpf.b6x3.wachsen:buendel').sprite,
  ];
  contactSheet(join(dir, 'wachsen-figuren.png'), figs, { scale: 5, cols: 4, night: true });
  const klein = sh.items.filter((i) => /^(icon|item|p)\.|over$/.test(i.name)).map((i) => i.sprite);
  contactSheet(join(dir, 'wachsen-klein.png'), klein, { scale: 6, cols: 7, night: true, floor: false });
  console.log('Vorschau:', dir);
}
