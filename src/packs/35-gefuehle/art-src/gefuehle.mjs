// HD-Grafik des Packs „Gefühle“ (35-gefuehle.js), plan/04 H2 Teil 1. Einbau (Teil 2: sprite, overlay, Partikel) in 35-gefuehle.js.
// Start: node src/packs/35-gefuehle/art-src/gefuehle.mjs [--vorschau]
// Schreibt zwei Blätter nach ../art/:
//   gefuehle.png/.json        Dinge, Symbole, Partikel (feste Farben aus PAL/RAMPS)
//   gefuehle-figur.png/.json  Gesichter und Posen-Overlays (Schlüsselrampen KEY, werden beim Laden umgefärbt)
//
// Bestand (Frame-Name → Herkunft in 35-gefuehle.js). Alle Figurenteile schauen nach rechts (c.dir > 0, k = 1).
// --- Dinge (Blatt gefuehle) ---
//   gefuehle:kuschelkissen              kissenZeichnen, s.wiggle ≤ 0 (Typ 14×10). 36×20, Slice anchor pivot (4,20):
//                                       Quasten ragen 1 logischen px über das Rechteck hinaus.
//   gefuehle:kuschelkissen.gedrueckt    kissenZeichnen, s.wiggle > 0 (flacher, je 1 px breiter). 36×20, pivot (4,20)
//   gefuehle:gefuehlebild.gluecklich    bildZeichnen, s.bild 0 (Lachaugen, Lächeln, gelb)       Typ 16×13 → 32×26
//   gefuehle:gefuehlebild.inspiriert    s.bild 1 (große Augen mit Glanz, o-Mund, blau)
//   gefuehle:gefuehlebild.verlegen      s.bild 2 (kleine Augen, Bäckchen, rosa)
//   gefuehle:gefuehlebild.muede         s.bild 3 (Strichaugen, Gähnen, Mond, lila)
//   gefuehle:gefuehlebild.stolz         s.bild 4 (Lachaugen, breites Lächeln, Glanzstern-Aufkleber, grün)
//                                       Zustandsname = BILD_GEF[s.bild] (gluecklich, inspiriert, verlegen, muede, stolz)
//   gefuehle:gefuehlebild.funkeln       bildZeichnen, s.wiggle > 0,3: zwei gelbe Funken links/rechts neben dem Rahmen.
//                                       Zusatzbild über dem Zustand, 36×26, Slice anchor pivot (2,26)
// --- Symbole (Blatt gefuehle), icons 7×7 → 14×14 ---
//   icon.gefuehle:<name> für sonne tasse ball glanzstern gluehbirne konfetti mond kreisel bluemchen igel baeckchen
//   (Stimmungen) und geschenk pfote buch bild feder winken koffer glocke schneeflocke kissen sprechblase pflaster haus
//   (Bilder der Anlässe, ui.selHud). Kernsymbole (heart, hunger …) liefert der Kern.
// --- Partikel (Blatt gefuehle) ---
//   p.gefuehle:konfetti.v<i>.<0|1>      particles[P_KONF]: Farbe KONF[i] (0 rosa, 1 blau, 2 gelb, 3 grün, 4 lila),
//                                       0 = liegend 2×1, 1 = stehend 1×2 (purzelt mit 4 Hz). Tag p.gefuehle:konfetti.v<i>,
//                                       4×4, pivot (0,0) = (x, y) des alten R-Aufrufs
//   p.gefuehle:funke                    particles[P_FUNKE]: gelbes Plus mit weißer Mitte. 7×7, pivot (3,3) = (x, y)
//   p.gefuehle:idee                     particles[P_IDEE]: Lichtpünktchen (gelb über lightWarm). 4×6, pivot (1,0) = (x, y)
//   p.gefuehle:blatt.<0|1>              particles[P_BLATT]: rosa Blütenblatt, 0 schmal (1 px), 1 breit (2 px), Tag
//                                       p.gefuehle:blatt (2 Hz). 4×2, pivot (0,0)
// --- Gesichter (Blatt gefuehle-figur), faces, je Kopfklasse k8 (8×7), k9 (9×8), k10 (10×9) ---
//   fig.gesicht.<k>.gefuehle:laecheln   Punktaugen, Lächeln
//   fig.gesicht.<k>.gefuehle:proud      Lachaugen, breites Lächeln
//   fig.gesicht.<k>.gefuehle:inspired   große Augen mit Glanz, kleines o
//   fig.gesicht.<k>.gefuehle:bored      Augen zur Seite, halb zu, Mund schief
//   fig.gesicht.<k>.gefuehle:pout       Schmollmund, Backen daneben
//   fig.gesicht.<k>.gefuehle:shy        kleine Augen tief, Bäckchen 2×1 statt Wangen, kleines Lächeln
//   fig.gesicht.<k>.gefuehle:muede      halbe Augen, Mund zu
//   fig.gesicht.<k>.gefuehle:muede.gaehnen   dasselbe mit offenem Mund (c.anim: floor(anim·0,5) % 5 === 0)
//   Größe = Kopf ohne Umriss (2hw × 2hh), linke obere Ecke = (hx, hy); Slice anchor pivot (hw, 0) = Mitte oben des
//   Kopfs (hx + hw/2, hy) wie die Kern-Gesichter in 41-figuren.js. Farben KEY.eye/cheek/mouth.
// --- Posen-Overlays (Blatt gefuehle-figur) ---
//   pose.gefuehle:haende_vors_gesicht.over.<k>.<0|1>  poses[PO_KICHERN].overlay: Hände vor dem Gesicht, dy 0/1
//                                       (2 Hz, Tag pose.gefuehle:haende_vors_gesicht.over.<k>), k8 k9 k10.
//                                       (2hw+4)×(2hh+4), pivot (2,2) = linke obere Kopfecke ohne Umriss. KEY.skin
//   pose.gefuehle:haende_in_die_huefte.over.<b>       poses[PO_STOLZ].overlay: Ellbogen seitlich, Hände an der Hüfte,
//                                       b6x4 b7x5 b8x7 b8x8 (angeben: ab kleinkind). (2bw+20)×(2bh+4),
//                                       pivot (10,2) = linke obere Rumpfecke ohne Umriss. KEY.cloth1 + KEY.skin
//   pose.gefuehle:arme_verschraenkt.over.<b>          poses[PO_SCHMOLLEN].overlay: verschränkte Unterarme, b6x4 b7x5
//                                       b8x7 b8x8. (2bw+4)×(2bh+4), pivot (2,2) = linke obere Rumpfecke. KEY.cloth1 + KEY.skin
// Ohne eigene Frames: Posen umarmen, huepfen, kuscheln, schauen (nur arms/bob/fx), selHud-Punkte (Code),
//   Töne, Aktionen. Keine items, charLayers, looks, species, Orte.
import { Sprite, RAMPS, PAL, hd, KEY as LIB_KEY } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const VORSCHAU = process.argv.includes('--vorschau');

// sheet.mjs lässt (noch) keinen Doppelpunkt im Frame-Namen zu, plan/04 §2.3 verlangt ihn (Typ-Id samt Präfix).
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (!/^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    const tag = opts.tag || null;
    if (tag && this.items.some((i) => i.tag === tag) && this.items[this.items.length - 1].tag !== tag) {
      throw new Error(`Tag "${tag}": Frames nicht hintereinander`);
    }
    super.add(name.replace(/:/g, '_'), sprite, { ...opts, tag: null });
    const it = this.items[this.items.length - 1];
    it.name = name;
    it.tag = tag;
    return this;
  }
}

// ---------------------------------------------------------------- Schlüsselrampen (plan/04 §3.3)
// KEY aus tools/pixel/lib.mjs (gleiche Werte wie FIG_KEY in 41-figuren.js, ein Kern-Test vergleicht). Nur dann färbt
// der Umfärbe-Satz der Figur auch Schatten und Lichter der Gesichter und Posen-Overlays um. Nur im Figurenblatt.
// Wange als ein Ton (KEY.cheek[0]); die Overlays brauchen Haut und Hemd (cloth1).
const KEY = Object.freeze({
  skin: LIB_KEY.skin,
  cloth1: LIB_KEY.cloth1,
  cheek: LIB_KEY.cheek[0],
  eye: LIB_KEY.eye,
  mouth: LIB_KEY.mouth,
});
const INK = PAL.ink, GLANZ = PAL.eyeHi;

// ================================================================= Dinge

const PINK = RAMPS.pink, RED = RAMPS.red, WOOD = RAMPS.wood, YEL = RAMPS.yellow;

/** Herz (w×h etwa 10×8) mit Licht oben links; (x, y) = linke obere Ecke. */
function herz(p, x, y, ramp = RED) {
  p.circle(x + 2.5, y + 2.5, 2.5, ramp[2]);
  p.circle(x + 7.5, y + 2.5, 2.5, ramp[2]);
  p.poly([[x, y + 3], [x + 10, y + 3], [x + 5, y + 8.5]], ramp[2]);
  p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });
  p.set(x + 2, y + 1, ramp[4]).set(x + 1, y + 2, ramp[4]);
}

/** Kuschelkissen: rosa, Herz in der Mitte, Quasten an den Ecken. gedrueckt = flacher und breiter. */
function kissen(gedrueckt) {
  const s = new Sprite(36, 20);
  const q = gedrueckt ? 1 : 0;
  const x0 = 4 - 2 * q, w = 28 + 4 * q, y0 = 2 * q, h = 20 - 2 * q;
  // Quasten zuerst (der Kissenrand liegt darüber)
  s.part((p) => {
    for (const [qx, qy] of [[x0 - 2, y0], [x0 + w, y0], [x0 - 2, y0 + h - 2], [x0 + w, y0 + h - 2]]) {
      p.rect(qx, qy, 2, 2, PINK[1]);
    }
  }, null);
  s.part((p) => {
    p.rrect(x0, y0, w, h, PINK[2], 3);
    // Ecken zu den Quasten hin gezipfelt
    p.set(x0, y0, PINK[2]).set(x0 + w - 1, y0, PINK[2]).set(x0, y0 + h - 1, PINK[2]).set(x0 + w - 1, y0 + h - 1, PINK[2]);
    p.shadeShape(PINK[2], PINK, { depth: 2, highlight: 1 });
    p.rect(x0 + 3, y0 + 1, w - 10, 1, PINK[4]);                       // Glanzkante oben
    p.dither(x0 + 2, y0 + h - 5, w - 4, 2, PINK[1], { only: PINK[2] }); // weicher Übergang zum Schatten
    // Steppnaht rundherum
    for (let i = x0 + 4; i < x0 + w - 4; i += 3) { p.set(i, y0 + 3, PINK[1]); p.set(i, y0 + h - 4, PINK[1]); }
  }, PINK);
  s.part((p) => herz(p, 13, 4 + 2 * q), RED, { shadow: [1, 1], amount: 0.3 });
  return s;
}

const BILD_BG = [RAMPS.yellow[4], RAMPS.blue[4], RAMPS.pink[4], RAMPS.lavender[4], RAMPS.green[4]];
const BILD_HEMD = [RAMPS.teal, RAMPS.coral, RAMPS.lilac, RAMPS.blue, RAMPS.orange];
const BILD_NAMEN = ['gluecklich', 'inspiriert', 'verlegen', 'muede', 'stolz'];

/** Gefühlebild: Holzrahmen, gemaltes Kindergesicht, je Gefühl eigene Hintergrundfarbe. */
function bild(k) {
  const s = hd(16, 13);                    // 32×26
  const SKIN = RAMPS.skin, HAIR = RAMPS.hairBrown, HEMD = BILD_HEMD[k];
  // Rahmen
  s.part((p) => {
    p.rect(0, 0, 32, 26, WOOD[2]);
    p.rect(0, 0, 32, 1, WOOD[3]).rect(0, 0, 1, 26, WOOD[3]);
    p.rect(1, 1, 30, 1, WOOD[4]).rect(1, 1, 1, 24, WOOD[3]);
    p.rect(0, 25, 32, 1, WOOD[1]).rect(31, 0, 1, 26, WOOD[1]);
    p.rect(3, 3, 26, 20, WOOD[1]);                     // innere Fuge
    p.rect(4, 4, 24, 18, BILD_BG[k]);
    p.set(2, 2, WOOD[4]);
  }, WOOD);
  // Bildinhalt (gemalt: ohne Umriss nach außen, innen weiche Konturen)
  const bg = BILD_BG[k];
  s.part((p) => {
    // Schultern
    p.rect(10, 19, 12, 1, HEMD[3]).rect(8, 20, 16, 2, HEMD[2]).rect(9, 20, 4, 1, HEMD[3]);
    p.rect(22, 20, 2, 2, HEMD[1]);
  }, null);
  // Kopf
  s.part((p) => {
    p.rrect(8, 6, 16, 14, SKIN[2], 3);
    p.shadeShape(SKIN[2], SKIN, { depth: 1, highlight: 0 });
  }, SKIN[0]);
  // Haare: Kappe mit Pony
  s.part((p) => {
    p.rrect(8, 4, 16, 5, HAIR[2], 2);
    p.rect(7, 6, 2, 5, HAIR[2]).rect(23, 6, 2, 5, HAIR[2]);
    p.rect(11, 8, 3, 1, HAIR[2]).rect(17, 8, 4, 1, HAIR[2]);
    p.shadeShape(HAIR[2], HAIR, { depth: 1, highlight: 1 });
    p.rect(11, 5, 4, 1, HAIR[4]);
  }, HAIR[0]);
  // Wangen
  const ch = PAL.cheek;
  if (k !== 2) { s.rect(9, 14, 2, 2, ch); s.rect(21, 14, 2, 2, ch); }
  const E = PAL.eye;
  if (k === 0 || k === 4) {                // Lachaugen ∩ ∩
    for (const ex of [10, 18]) { s.rect(ex + 1, 11, 2, 1, E); s.set(ex, 12, E); s.set(ex + 3, 12, E); }
    if (k === 0) {                         // Lächeln
      s.set(13, 15, E).set(18, 15, E).rect(14, 16, 4, 1, E);
    } else {                               // breites Lachen, Mund offen
      s.set(12, 15, E).set(19, 15, E).set(13, 16, E).set(18, 16, E).rect(14, 16, 4, 1, PAL.mouth).rect(14, 17, 4, 1, E);
      // Glanzstern-Aufkleber oben rechts
      s.part((p) => {
        p.poly([[25.5, 3], [27, 6], [30, 6.5], [27.5, 8.5], [28.5, 11.5], [25.5, 9.5], [22.5, 11.5], [23.5, 8.5], [21, 6.5], [24, 6]], YEL[2]);
        p.shadeShape(YEL[2], YEL, { depth: 1, highlight: 1 });
      }, YEL[0]);
      s.set(24, 6, GLANZ);
    }
  } else if (k === 1) {                    // staunen: große Augen mit Glanz, o-Mund
    for (const ex of [10, 18]) { s.rrect(ex, 10, 4, 4, E, 1); s.set(ex + 2, 11, GLANZ); s.set(ex + 1, 12, GLANZ); }
    s.rrect(14, 15, 4, 4, PAL.mouth, 1);
  } else if (k === 2) {                    // verlegen: kleine Augen tief, Bäckchen, kleines Lächeln
    s.rect(11, 12, 2, 2, E).rect(19, 12, 2, 2, E);
    s.rect(8, 14, 4, 2, ch).rect(20, 14, 4, 2, ch);
    s.set(14, 16, E).set(17, 16, E).rect(15, 17, 2, 1, E);
  } else {                                 // müde: Strichaugen, Gähnen, Mond
    s.rect(10, 12, 4, 1, E).rect(18, 12, 4, 1, E);
    s.rect(11, 13, 2, 1, E).rect(19, 13, 2, 1, E);
    s.rrect(14, 15, 4, 4, PAL.mouth, 1);
    s.part((p) => {
      p.circle(25.5, 7.5, 3, YEL[2]);
      p.circle(27, 6.5, 2.5, null);
      p.shadeShape(YEL[2], YEL, { depth: 1, highlight: 1 });
    }, null);
  }
  return s;
}

/** Zwei Funken neben dem Rahmen (beim Antippen). 36×26, pivot (2,26). */
function bildFunkeln() {
  const s = new Sprite(36, 26);
  s.sparkle(1, 5, YEL[4], 1, YEL[2]);
  s.sparkle(34, 19, YEL[4], 1, YEL[2]);
  return s;
}

// ================================================================= Symbole 14×14

/** Teil mit Grundton ramp[2], 1-Ton-Licht/Schatten, Umriss ramp[0] (oder outline). */
function teil(s, fn, ramp, { outline = ramp, depth = 1, highlight = 1 } = {}) {
  s.part((p) => {
    fn(p, ramp[2]);
    if (depth || highlight) p.shadeShape(ramp[2], ramp, { depth, highlight });
  }, outline);
}

const ICONS = {
  sonne() {
    const s = new Sprite(14, 14), Y = YEL, O = RAMPS.orange;
    for (const [x, y] of [[6, 0], [6, 12], [0, 6], [12, 6]]) s.rect(x, y, 2, 2, O[2]);
    for (const [x, y, dx, dy] of [[1, 1, 1, 1], [12, 1, -1, 1], [1, 12, 1, -1], [12, 12, -1, -1]]) s.set(x, y, O[2]).set(x + dx, y + dy, O[2]);
    teil(s, (p, c) => p.circle(6.5, 6.5, 3.6, c), Y);
    s.set(5, 5, Y[4]);
    return s;
  },
  tasse() {
    const s = new Sprite(14, 14), T = RAMPS.teal, G = RAMPS.steel[2];
    for (const x of [4, 8]) s.set(x, 1, G).set(x - 1, 2, G).set(x, 3, G).set(x - 1, 4, G);
    teil(s, (p, c) => {
      p.rect(1, 6, 9, 4, c).rrect(2, 8, 7, 4, c, 1);
      p.rect(10, 7, 2, 1, c).rect(11, 7, 1, 3, c).rect(10, 9, 2, 1, c);
    }, T);
    s.rect(2, 6, 7, 1, T[4]);
    return s;
  },
  ball() {
    const s = new Sprite(14, 14), R = RED, W = PAL.white;
    teil(s, (p, c) => p.circle(6.5, 6.5, 5.6, c), R, { depth: 1, highlight: 1 });
    // Wasserball: weißes Mittelsegment (gebogen), Glanz oben links
    for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) {
      const dx = (x - 7.3) / 2.1, dy = (y - 6.5) / 6.2;
      if (dx * dx + dy * dy <= 1 && s.get(x, y) !== null && s.get(x, y) !== R[0]) s.set(x, y, W);
    }
    s.set(3, 3, GLANZ).set(4, 3, R[4]).set(3, 4, R[4]);
    return s;
  },
  glanzstern() {
    const s = new Sprite(14, 14);
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 2.6 : 6.2;
      pts.push([7 + Math.cos(a) * r, 7.6 + Math.sin(a) * r]);
    }
    teil(s, (p, c) => p.poly(pts, c), YEL);
    s.sparkle(1, 1, GLANZ, 1, YEL[3]);
    s.sparkle(12, 12, GLANZ, 1, YEL[3]);
    return s;
  },
  gluehbirne() {
    const s = new Sprite(14, 14), L = RAMPS.lamp, M = RAMPS.steel;
    teil(s, (p, c) => p.rect(5, 10, 4, 3, c), M, { highlight: 0 });
    s.rect(5, 11, 4, 1, M[1]);
    teil(s, (p, c) => { p.circle(7, 5.5, 4.2, c); p.rect(5, 8, 4, 2, c); }, L, { outline: RAMPS.yellow[0] });
    s.set(5, 3, GLANZ).set(4, 4, L[4]);
    s.set(0, 1, YEL[2]).set(1, 2, YEL[2]).set(13, 1, YEL[2]).set(12, 2, YEL[2]);
    return s;
  },
  konfetti() {
    const s = new Sprite(14, 14);
    const st = [[1, 1, 2, 4, PINK], [9, 0, 4, 2, RAMPS.blue], [5, 5, 2, 4, YEL], [10, 6, 2, 4, PINK], [1, 9, 4, 2, RAMPS.blue], [7, 11, 4, 2, YEL]];
    for (const [x, y, w, h, R] of st) s.part((p) => { p.rect(x, y, w, h, R[2]); p.rect(x, y, w === 2 ? 1 : w, w === 2 ? h : 1, R[3]); }, R);
    return s;
  },
  mond() {
    const s = new Sprite(14, 14);
    teil(s, (p, c) => { p.circle(6.5, 7, 5.6, c); p.circle(10, 4.8, 4.6, null); }, YEL);
    s.sparkle(11, 10, YEL[4], 1, YEL[3]);
    return s;
  },
  kreisel() {
    const s = new Sprite(14, 14), U = RAMPS.lilac, G = RAMPS.steel;
    s.rect(0, 6, 3, 1, G[2]).rect(11, 6, 3, 1, G[2]).rect(0, 9, 2, 1, G[2]).rect(12, 9, 2, 1, G[2]);
    teil(s, (p, c) => p.rect(6, 1, 2, 3, c), G, { highlight: 0 });
    teil(s, (p, c) => p.poly([[2, 6], [12, 6], [7.5, 12.5], [6.5, 12.5]], c).rrect(3, 4, 8, 4, c, 1), U);
    s.rect(3, 7, 8, 1, U[3]);
    return s;
  },
  bluemchen() {
    const s = new Sprite(14, 14), G = RAMPS.leaf;
    s.part((p) => {
      p.line(10, 12, 10, 4, G[2]).line(10, 4, 9, 2, G[2]).line(9, 2, 7, 1, G[2]).line(7, 1, 5, 2, G[2]).line(5, 2, 5, 3, G[2]);
      p.rect(9, 12, 4, 1, G[2]);
      p.ellipse(11.8, 8.5, 1.4, 0.9, G[3]);
    }, G);
    teil(s, (p, c) => {
      for (let i = 0; i < 5; i++) {
        const a = Math.PI / 2 + (i * 2 * Math.PI) / 5;
        p.circle(5 + Math.cos(a) * 2.3, 7.8 + Math.sin(a) * 2.3, 1.55, c);
      }
    }, PINK);
    s.rect(4, 7, 2, 2, YEL[2]).set(4, 7, YEL[4]);
    return s;
  },
  igel() {
    const s = new Sprite(14, 14), B = RAMPS.walnut, F = RAMPS.birch;
    s.part((p) => {
      p.poly([[1, 10], [1.5, 6], [3, 4], [4, 2.5], [5.5, 3.5], [7, 1.5], [8.5, 3], [10, 2.5], [10.5, 5], [12, 6], [11, 10]], B[2]);
      p.shadeShape(B[2], B, { depth: 1, highlight: 1 });
      p.set(4, 5, B[1]).set(7, 4, B[1]).set(9, 6, B[1]).set(5, 7, B[1]);
    }, B);
    teil(s, (p, c) => { p.ellipse(9.5, 9, 3, 2.6, c); p.rect(3, 9, 7, 3, c); }, F, { outline: B[0] });
    s.set(9, 8, INK).set(12, 9, INK).rect(4, 12, 1, 1, B[0]).rect(9, 12, 1, 1, B[0]);
    s.set(10, 10, PAL.cheek);
    return s;
  },
  baeckchen() {
    const s = new Sprite(14, 14), K = RAMPS.coral;
    for (const cx of [3.5, 10.5]) {
      s.part((p) => {
        p.circle(cx, 7, 3, PAL.cheek);
        p.circle(cx + 0.2, 7.3, 1.2, K[2]);
      }, K);
    }
    s.set(2, 5, PINK[4]).set(9, 5, PINK[4]);
    return s;
  },
  geschenk() {
    const s = new Sprite(14, 14);
    teil(s, (p, c) => p.rect(1, 5, 12, 8, c), RED);
    s.part((p) => {
      p.rect(6, 5, 2, 8, YEL[2]).rect(1, 7, 12, 2, YEL[2]);
      p.ellipse(4.5, 2.5, 2, 1.5, YEL[2]).ellipse(9.5, 2.5, 2, 1.5, YEL[2]);
      p.rect(6, 3, 2, 2, YEL[3]);
      p.set(4, 2, YEL[4]).set(9, 2, YEL[4]);
    }, YEL[0]);
    s.rect(2, 6, 3, 1, RED[3]);
    return s;
  },
  pfote() {
    const s = new Sprite(14, 14), B = RAMPS.walnut;
    teil(s, (p, c) => {
      p.ellipse(6.5, 9, 4.6, 3.8, c);
      for (const [x, y] of [[2.2, 4.6], [5, 2.6], [8, 2.6], [10.8, 4.6]]) p.circle(x, y, 1.7, c);
    }, B);
    s.part((p) => {
      p.ellipse(6.5, 9.5, 2.6, 2, PINK[2]);
      for (const [x, y] of [[2, 4], [5, 2], [8, 2], [11, 4]]) p.rect(x - 0, y, 1, 2, PINK[2]);
    }, null);
    s.set(5, 8, PINK[4]);
    return s;
  },
  buch() {
    const s = new Sprite(14, 14), B = RAMPS.blue, W = RAMPS.cream;
    teil(s, (p, c) => p.rect(3, 3, 9, 10, c), W, { outline: W[0], highlight: 0 });
    teil(s, (p, c) => p.rect(1, 1, 10, 11, c), B);
    s.rect(1, 1, 2, 11, B[1]);
    s.part((p) => p.rect(5, 3, 4, 3, YEL[2]), YEL[0]);
    return s;
  },
  bild() {
    const s = new Sprite(14, 14), G = RAMPS.grass;
    s.part((p) => {
      p.rect(1, 1, 12, 12, WOOD[2]);
      p.rect(1, 1, 12, 1, WOOD[3]).rect(1, 1, 1, 12, WOOD[3]).rect(1, 12, 12, 1, WOOD[1]).rect(12, 1, 1, 12, WOOD[1]);
      p.rect(3, 3, 8, 8, RAMPS.glass[2]);
      p.ellipse(6, 11, 4, 3.5, G[2]).ellipse(10, 10.5, 3, 2.5, G[1]);
      p.rect(2, 11, 10, 1, WOOD[1]);
      p.rect(2, 2, 10, 1, WOOD[3]).rect(11, 2, 1, 10, WOOD[1]).rect(2, 2, 1, 10, WOOD[3]).rect(2, 11, 10, 1, WOOD[1]);
      p.rect(8, 4, 2, 2, YEL[2]);
    }, WOOD);
    return s;
  },
  feder() {
    const s = new Sprite(14, 14), U = RAMPS.lilac;
    teil(s, (p, c) => p.poly([[12.5, 0.5], [13, 4], [10, 8], [6, 11], [3.5, 10.5], [3, 8], [6, 4], [10, 1]], c), U);
    s.line(11, 2, 4, 9, U[1]);
    s.line(4, 9, 1, 12, PAL.inkSoft).set(1, 13, PAL.inkSoft);
    return s;
  },
  winken() {
    const s = new Sprite(14, 14), H = RAMPS.skinTan, B = RAMPS.blue;
    s.part((p) => {
      p.rrect(5, 5, 7, 7, H[2], 2);
      for (const x of [5, 7, 9, 11]) p.rect(x, x === 5 || x === 11 ? 2 : 1, 1, 5, H[2]);
      p.rect(3, 6, 2, 3, H[2]);
      p.shadeShape(H[2], H, { depth: 1, highlight: 0 });
      for (const x of [6, 8, 10]) p.rect(x, 2, 1, 4, null);
    }, H);
    s.set(1, 3, B[2]).set(1, 4, B[2]).set(0, 5, B[2]).set(1, 9, B[2]).set(1, 10, B[2]).set(0, 11, B[2]);
    return s;
  },
  koffer() {
    const s = new Sprite(14, 14), B = RAMPS.walnut;
    s.part((p) => p.rect(4, 1, 6, 2, B[2]).rect(5, 2, 4, 1, null), B);
    teil(s, (p, c) => p.rrect(1, 4, 12, 8, c, 1), B);
    s.rect(4, 4, 1, 8, B[1]).rect(9, 4, 1, 8, B[1]);
    s.rect(3, 6, 2, 2, YEL[2]).rect(9, 6, 2, 2, YEL[2]);
    s.set(3, 12, B[0]).set(10, 12, B[0]);
    return s;
  },
  glocke() {
    const s = new Sprite(14, 14), G = RAMPS.gold, O = RAMPS.orange;
    teil(s, (p, c) => p.circle(7, 11.5, 1.4, c), O, { highlight: 0 });
    teil(s, (p, c) => {
      p.ellipse(7, 5.5, 3.6, 3.8, c);
      p.poly([[3.4, 6], [10.6, 6], [12.5, 10.5], [1.5, 10.5]], c);
    }, G);
    s.part((p) => p.rect(6, 0, 2, 2, O[2]), O);
    s.rect(5, 4, 1, 4, G[4]);
    return s;
  },
  schneeflocke() {
    const s = new Sprite(14, 14), B = RAMPS.blue, T = RAMPS.teal;
    s.line(7, 1, 7, 12, B[2]).line(1, 6.5, 13, 6.5, B[2]).line(2, 2, 12, 11, B[2]).line(12, 2, 2, 11, B[2]);
    s.line(6, 0, 7, 1, B[2]).line(8, 0, 7, 1, B[2]).line(6, 13, 7, 12, B[2]).line(8, 13, 7, 12, B[2]);
    s.set(0, 5, B[2]).set(0, 7, B[2]).set(13, 5, B[2]).set(13, 7, B[2]);
    s.outline(B[4]);
    s.part((p) => p.rect(6, 5, 3, 3, T[2]).set(6, 5, T[3]), T);
    return s;
  },
  kissen() {
    const s = new Sprite(14, 14);
    for (const [x, y] of [[0, 2], [12, 2], [0, 11], [12, 11]]) s.rect(x, y, 2, 1, PINK[1]);
    teil(s, (p, c) => p.rrect(1, 3, 12, 9, c, 2), PINK);
    s.ascii(['.rr.rr.', 'rLrrrrr', 'rrrrrrA', '.rrrrA.', '..rrA..', '...A...'], { r: RED[2], L: RED[4], A: RED[1] }, 3, 4);
    return s;
  },
  sprechblase() {
    const s = new Sprite(14, 14), T = RAMPS.teal;
    teil(s, (p, c) => { p.rrect(1, 1, 12, 8, c, 3); p.poly([[3, 8], [6, 8], [1.5, 12.5]], c); }, T);
    for (const x of [4, 7, 10]) s.rect(x - 0, 4, 1, 2, PAL.white).set(x, 4, GLANZ);
    return s;
  },
  pflaster() {
    const s = new Sprite(14, 14), O = RAMPS.orange, W = RAMPS.cream;
    teil(s, (p, c) => p.thickLine(2, 2, 11, 11, 1.6, c), O, { depth: 1, highlight: 0 });
    teil(s, (p, c) => p.thickLine(11, 2, 2, 11, 1.6, c), O, { depth: 1, highlight: 0 });
    s.part((p) => p.rect(5, 5, 4, 4, W[2]).set(6, 6, W[1]).set(8, 7, W[1]), W[0]);
    return s;
  },
  haus() {
    const s = new Sprite(14, 14), R = RAMPS.roof, M = RAMPS.birch, B = RAMPS.walnut;
    s.part((p) => { p.rect(2, 6, 10, 7, M[3]); p.shadeShape(M[3], M, { depth: 1, highlight: 0 }); }, M[0]);
    teil(s, (p, c) => p.poly([[7, 0.5], [13.5, 7], [0.5, 7]], c), R);
    s.part((p) => p.rect(6, 9, 2, 4, B[2]), B);
    s.part((p) => p.rect(9, 8, 2, 2, RAMPS.glass[2]), M[0]);
    return s;
  },
};

// ================================================================= Partikel

const KONF = [PINK, RAMPS.blue, YEL, RAMPS.green, RAMPS.lilac];
function konfetti(i, stehend) {
  const s = new Sprite(4, 4), R = KONF[i];
  if (stehend) s.rect(0, 0, 2, 4, R[2]).rect(0, 0, 1, 4, R[3]).set(1, 3, R[1]);
  else s.rect(0, 0, 4, 2, R[2]).rect(0, 0, 4, 1, R[3]).set(3, 1, R[1]);
  return s;
}
function funke() {
  const s = new Sprite(7, 7);
  s.sparkle(3, 3, YEL[3], 3, YEL[2]);
  s.set(3, 3, GLANZ).set(2, 3, YEL[4]).set(4, 3, YEL[4]).set(3, 2, YEL[4]).set(3, 4, YEL[4]);
  return s;
}
function idee() {
  const s = new Sprite(4, 6), L = RAMPS.lamp;
  s.ascii(['.yy.', 'yWLy', 'yLLy', '.yy.', '.ll.', '..l.'], { y: YEL[2], W: GLANZ, L: L[3], l: L[2] });
  return s;
}
function blatt(breit) {
  const s = new Sprite(4, 2);
  if (breit) s.ascii(['LPP.', '.PPD'], { L: PINK[3], P: PINK[2], D: PINK[1] });
  else s.ascii(['LP..', 'PD..'], { L: PINK[3], P: PINK[2], D: PINK[1] });
  return s;
}

// ================================================================= Gesichter (Figurenblatt)

const KOPF = { k8: [8, 7], k9: [9, 8], k10: [10, 9] };

/** Lage wie geo() im Pack (k = 1, Blick nach rechts), in logischen px. */
function geo(hw, hh, seit) {
  const n = hw <= 8, s = seit ? 1 : 0;
  return { x1: (n ? 1 : 2) + 1 + s, x2: hw - (n ? 3 : 4) + 1 + s, ey: hh >> 1, mx: (hw >> 1), my: (hh >> 1) + 2, baby: n };
}
/** Punktauge (2×3 mit Glanz oben in Blickrichtung; Baby 2×2 ohne Glanz). x = logische Spalte. */
function punktauge(f, x, ey, baby) {
  if (baby) f.rect(2 * x, 2 * ey - 1, 2, 2, KEY.eye);
  else f.rect(2 * x, 2 * ey - 2, 2, 3, KEY.eye).set(2 * x + 1, 2 * ey - 2, GLANZ);
}
function wangen(f, hw, g) {
  f.rect(2, 2 * g.ey + 2, 2, 2, KEY.cheek);
  f.rect(2 * hw - 4, 2 * g.ey + 2, 2, 2, KEY.cheek);
}
/** Lachauge ∩ über die logischen Spalten x..x+1. */
function lachauge(f, x, ey) {
  const X = 2 * x, Y = 2 * ey - 1;
  f.rect(X + 1, Y, 2, 1, KEY.eye).set(X, Y + 1, KEY.eye).set(X + 3, Y + 1, KEY.eye);
}

const GESICHTER = {
  'gefuehle:laecheln'(f, hw, hh) {
    const g = geo(hw, hh);
    wangen(f, hw, g);
    punktauge(f, g.x1, g.ey, g.baby); punktauge(f, g.x2 + 1, g.ey, g.baby);
    const X = 2 * g.mx, Y = 2 * g.my;
    f.set(X, Y, KEY.eye).set(X + 5, Y, KEY.eye).rect(X + 1, Y + 1, 4, 1, KEY.eye);
  },
  'gefuehle:proud'(f, hw, hh) {
    const g = geo(hw, hh);
    wangen(f, hw, g);
    lachauge(f, g.x1, g.ey); lachauge(f, g.x2, g.ey);
    const X = 2 * g.mx, Y = 2 * g.my;
    f.set(X - 2, Y, KEY.eye).set(X + 7, Y, KEY.eye);
    f.set(X - 1, Y + 1, KEY.eye).rect(X, Y + 1, 6, 1, KEY.mouth).set(X + 6, Y + 1, KEY.eye);
    f.rect(X, Y + 2, 6, 1, KEY.eye);
  },
  'gefuehle:inspired'(f, hw, hh) {
    const g = geo(hw, hh);
    wangen(f, hw, g);
    for (const x of [g.x1, g.x2]) {
      const X = 2 * x, Y = 2 * g.ey - 2;
      f.rrect(X, Y, 4, 4, KEY.eye, 1);
      f.set(X + 2, Y + 1, GLANZ).set(X + 1, Y + 2, GLANZ);
    }
    f.rrect(2 * g.mx, 2 * g.my, 4, 4, KEY.mouth, 1);
  },
  'gefuehle:bored'(f, hw, hh) {
    const g = geo(hw, hh, true);
    wangen(f, hw, g);
    for (const x of [g.x1, g.x2 + 1]) {
      const X = 2 * x, Y = 2 * g.ey;
      f.rect(X, Y, 2, 2, KEY.eye);
      f.rect(Math.max(0, X - 1), Y - 1, Math.min(3, 2 * hw - (X - 1)), 1, PAL.inkSoft);
    }
    const X = 2 * g.mx, Y = 2 * g.my;
    f.rect(X, Y + 2, 2, 1, KEY.eye).rect(X + 2, Y + 1, 2, 1, KEY.eye);
  },
  'gefuehle:pout'(f, hw, hh) {
    const g = geo(hw, hh);
    wangen(f, hw, g);
    punktauge(f, g.x1, g.ey, g.baby); punktauge(f, g.x2 + 1, g.ey, g.baby);
    const X = 2 * g.mx, Y = 2 * g.my;
    f.rect(X + 1, Y, 2, 1, KEY.mouth).rect(X, Y + 1, 4, 1, KEY.mouth).rect(X + 1, Y + 2, 2, 1, KEY.mouth);
    f.rect(X - 2, Y, 2, 2, KEY.cheek).rect(X + 4, Y, 2, 2, KEY.cheek);
  },
  'gefuehle:shy'(f, hw, hh) {
    const g = geo(hw, hh);
    for (const x of [g.x1, g.x2 + 1]) f.rect(2 * x, 2 * g.ey + 2, 2, 2, KEY.eye);
    f.rect(2, 2 * g.ey + 4, 4, 2, KEY.cheek).rect(2 * hw - 6, 2 * g.ey + 4, 4, 2, KEY.cheek);
    const X = 2 * g.mx, Y = 2 * g.my + 2;
    f.set(X, Y, KEY.eye).set(X + 3, Y, KEY.eye).rect(X + 1, Y + 1, 2, 1, KEY.eye);
  },
  'gefuehle:muede'(f, hw, hh, gaehnen) {
    const g = geo(hw, hh);
    wangen(f, hw, g);
    for (const x of [g.x1, g.x2]) {
      const X = 2 * x, Y = 2 * g.ey;
      f.rect(X, Y, 4, 1, KEY.eye).rect(X + 1, Y + 1, 2, 1, KEY.eye);
    }
    const X = 2 * g.mx, Y = 2 * g.my;
    if (gaehnen) f.rrect(X, Y, 4, Math.min(4, 2 * hh - Y), KEY.mouth, 1);
    else f.rect(X, Y + 1, 4, 1, KEY.eye);
  },
};

function gesicht(name, k, gaehnen) {
  const [hw, hh] = KOPF[k];
  const f = new Sprite(2 * hw, 2 * hh);
  GESICHTER[name](f, hw, hh, gaehnen);
  return f;
}

/** Vorschau-Hilfe: Gesicht auf Kopf in Hautton und Haar (nur für den Prüfbogen). */
function aufKopf(face, k) {
  const [hw, hh] = KOPF[k];
  const s = new Sprite(2 * hw + 2, 2 * hh + 6);
  s.rect(0, 4, 2 * hw + 2, 2 * hh + 2, INK).rect(1, 5, 2 * hw, 2 * hh, KEY.skin[2]);
  s.rect(1, 2, 2 * hw, 5, RAMPS.hairBrown[2]).rect(0, 4, 1, 6, RAMPS.hairBrown[2]).rect(2 * hw + 1, 4, 1, 6, RAMPS.hairBrown[2]);
  s.blit(face, 1, 5);
  return s;
}

// ================================================================= Posen-Overlays

const RUMPF = { b6x4: [6, 4], b7x5: [7, 5], b8x7: [8, 7], b8x8: [8, 8] };

/** Hände vor dem Gesicht (kichern). Kopf-Ecke bei (2,2). dy = 0/1 (logisch). */
function haendeVorsGesicht(k, dy) {
  const [hw, hh] = KOPF[k], S = KEY.skin;
  const s = new Sprite(2 * hw + 4, 2 * hh + 4);
  const ey = hh >> 1, Y = 2 + 2 * (ey - 1 + dy);
  for (const X of [2 + 2 * 2, 2 + 2 * (hw - 3)]) {
    s.part((p) => {
      p.rect(X, Y + 3, 6, 3, S[2]);                                  // Handfläche
      p.rect(X, Y + 1, 2, 2, S[2]).rect(X + 2, Y, 2, 3, S[2]).rect(X + 4, Y + 1, 2, 2, S[2]);   // Finger
      p.shadeShape(S[2], S, { depth: 1, highlight: 1 });
      p.rect(X + 2, Y + 1, 1, 3, S[1]).rect(X + 4, Y + 2, 1, 2, S[1]);
      p.set(X + 2, Y, S[3]);
    }, S[0]);
    s.rect(X, Y + 6, 6, 1, INK);                                      // Handgelenk-Kante wie im Original
  }
  return s;
}

/** Hände in die Hüfte (stolz): Ellbogen stehen ab. Rumpf-Ecke bei (10,2). */
function haendeInDieHuefte(b) {
  const [bw, bh] = RUMPF[b], H = KEY.cloth1, S = KEY.skin;
  const W = 2 * bw + 20, s = new Sprite(W, 2 * bh + 4);
  const ox = 10, oy = 2, BH = 2 * bh;
  const arm = new Sprite(W, s.h);
  const sx = ox - 2, sy = oy + 2, ex = ox - 7, ey = oy + 4, hx = ox - 2, hy = oy + Math.max(3, BH - 5);
  arm.thickLine(sx, sy, ex, ey, 1.2, H[2]);
  arm.thickLine(ex, ey, hx - 1, hy, 1.2, H[2]);
  const links = arm.clone();
  const beide = arm.clone().flipX();
  beide.blit(links);
  s.part((p) => {
    p.blit(beide);
    p.shadeShape(H[2], H, { depth: 1, highlight: 1 });
    for (const x of [hx - 1, W - 1 - hx - 1]) p.rect(x, hy - 1, 3, 3, S[2]).set(x, hy - 1, S[3]).set(x + 2, hy + 1, S[1]);
  }, INK);
  return s;
}

/** Arme verschränkt (grummelig): Unterarme vor dem Bauch. Rumpf-Ecke bei (2,2). */
function armeVerschraenkt(b) {
  const [bw, bh] = RUMPF[b], H = KEY.cloth1, S = KEY.skin;
  const s = new Sprite(2 * bw + 4, 2 * bh + 4);
  const Y = 2 + 2 * Math.max(1, bh - 2), M = 2 + 2 * (bw >> 1);
  s.part((p) => {
    p.rect(M - 8, Y + 1, 2, 3, S[2]).set(M - 8, Y + 1, S[3]);   // linke Hand schaut unten vor
    p.rect(M + 6, Y - 1, 2, 3, S[2]).set(M + 6, Y - 1, S[3]);   // rechte Hand oben
    p.rrect(M - 6, Y, 12, 4, H[1], 1);                          // hinterer Unterarm
    p.rrect(M - 6, Y + 1, 10, 3, H[2], 1);                      // vorderer Unterarm
    p.rect(M - 5, Y + 1, 8, 1, H[3]);
    p.set(M + 4, Y + 1, H[0]).set(M + 4, Y + 2, H[0]).set(M + 3, Y + 3, H[0]);
  }, INK);
  return s;
}

// ================================================================= Blätter

const dinge = new Blatt('gefuehle');
dinge.add('gefuehle:kuschelkissen', kissen(false), { pivot: { x: 4, y: 20 } });
dinge.add('gefuehle:kuschelkissen.gedrueckt', kissen(true), { pivot: { x: 4, y: 20 } });
BILD_NAMEN.forEach((n, k) => dinge.add(`gefuehle:gefuehlebild.${n}`, bild(k), { logical: [16, 13] }));
dinge.add('gefuehle:gefuehlebild.funkeln', bildFunkeln(), { pivot: { x: 2, y: 26 } });
for (const [name, fn] of Object.entries(ICONS)) {
  const s = fn();
  if (s.w !== 14 || s.h !== 14) throw new Error(`icon ${name}: ${s.w}×${s.h}`);
  dinge.add(`icon.gefuehle:${name}`, s);
}
for (let i = 0; i < 5; i++) {
  for (let n = 0; n < 2; n++) {
    dinge.add(`p.gefuehle:konfetti.v${i}.${n}`, konfetti(i, n === 1), { tag: `p.gefuehle:konfetti.v${i}`, duration: 250, pivot: { x: 0, y: 0 } });
  }
}
dinge.add('p.gefuehle:funke', funke(), { pivot: { x: 3, y: 3 } });
dinge.add('p.gefuehle:idee', idee(), { pivot: { x: 1, y: 0 } });
for (let n = 0; n < 2; n++) dinge.add(`p.gefuehle:blatt.${n}`, blatt(n === 1), { tag: 'p.gefuehle:blatt', duration: 500, pivot: { x: 0, y: 0 } });

const figur = new Blatt('gefuehle-figur');
for (const k of Object.keys(KOPF)) {
  for (const name of Object.keys(GESICHTER)) {
    // Anker = Mitte oben des Kopfs (hx + hw/2, hy), wie die Kern-Gesichter in 41-figuren.js (hd/figuren)
    const anker = { pivot: { x: KOPF[k][0], y: 0 } };
    figur.add(`fig.gesicht.${k}.${name}`, gesicht(name, k, false), anker);
    if (name === 'gefuehle:muede') figur.add(`fig.gesicht.${k}.${name}.gaehnen`, gesicht(name, k, true), anker);
  }
}
for (const k of Object.keys(KOPF)) {
  for (let n = 0; n < 2; n++) {
    figur.add(`pose.gefuehle:haende_vors_gesicht.over.${k}.${n}`, haendeVorsGesicht(k, n),
      { tag: `pose.gefuehle:haende_vors_gesicht.over.${k}`, duration: 250, pivot: { x: 2, y: 2 } });
  }
}
for (const b of Object.keys(RUMPF)) figur.add(`pose.gefuehle:haende_in_die_huefte.over.${b}`, haendeInDieHuefte(b), { pivot: { x: 10, y: 2 } });
for (const b of Object.keys(RUMPF)) figur.add(`pose.gefuehle:arme_verschraenkt.over.${b}`, armeVerschraenkt(b), { pivot: { x: 2, y: 2 } });

const dir = artDir(import.meta.url);
dinge.write(dir);
figur.write(dir);

// Prüfung: nur deckend oder durchsichtig, Symbole mit höchstens 6 Farben
for (const it of [...dinge.items, ...figur.items]) {
  for (const p of it.sprite.px) if (p !== null && p.length !== 7) throw new Error(`${it.name}: Farbe ${p} nicht deckend`);
  if (it.name.startsWith('icon.') && it.sprite.colours().length > 6) console.warn(`Hinweis: ${it.name} hat ${it.sprite.colours().length} Farben`);
}

export { KEY, aufKopf, GESICHTER, KOPF };

if (VORSCHAU) {
  dinge.preview(undefined, { scale: 4, cols: 6 });
  figur.preview(undefined, { scale: 5, cols: 8 });
}
