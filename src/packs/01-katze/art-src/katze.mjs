// HD-Grafik des Kernpacks 'katze' (plan/04 H2 Teil 1): die Tierart Katze und ihr Körbchen.
// Start: node src/packs/01-katze/art-src/katze.mjs [--vorschau]   -> ../art/katze.png + katze.json
//
// Bestand (src/packs/01-katze.js) und Frame-Namen (plan/04 §2.3, §6.4):
//   catbed                        Typ 'catbed' 16×6 (-> 32×12), draw ohne Zustände/Nacht/Varianten:
//                                 Korb (#a35a9a -> pink0/pink1, Umriss walnut0) mit Kissen (#e8c7e2 -> lavender)
//   tier.katze.steh               species 'katze' drawKatze, mode sit/walk/sleep ausgenommen (hop, held,
//                                 fall, follow, carried …): stehend, Schwanz in Ruhelage
//   tier.katze.wedeln.0-5         dasselbe mit Schwanzschwingen (heute sin(k.anim·3), Tag 'tier.katze.wedeln',
//                                 6 × 350 ms ≈ 2,1 s = eine Periode von sin(anim·3))
//   tier.katze.sitz               mode 'sit' (heute: Bauch eine Zeile tiefer zwischen den Beinen): kauernd
//   tier.katze.sitzwedeln.0-5     dasselbe mit Schwanzschwingen (Tag 'tier.katze.sitzwedeln')
//   tier.katze.lauf.0-3           mode 'walk' (heute 2 Beinphasen floor(anim·10) % 2), Tag 'tier.katze.lauf',
//                                 4 × 100 ms
//   tier.katze.schlaf             mode 'sleep': eingerollt, Augen zu (auch im Körbchen, bedDy 3)
// Keine Items, Icons, Partikel (zzz kommt aus dem Kern), Posen, charLayers, looks, Orte.
// Einbau (Teil 2): species.sprite(pet, S) -> sleep: 'tier.katze.schlaf', walk: anim('tier.katze.lauf', pet.anim),
// sit: anim('tier.katze.sitzwedeln', pet.anim), sonst anim('tier.katze.wedeln', pet.anim); catbed.sprite = 'catbed'.
// Kein Bodenschatten im Bild (nur Alpha 0/255; ein deckender Schatten passte nicht auf jeden Boden).
//
// Alle Tier-Frames: 38×26 Sprite-px, nach rechts schauend (dir > 0; für dir < 0 spiegelt die Laufzeit),
// Pivot (18, 26) = Fußpunkt (k.x, k.y) der Katze („Mitte unten“ wie in drawKatze).
// Fell = RAMPS.orange (Mitte = COLOR '#f29b4a'), alle 5 Töne nur im Fell: Das ist die Quell-Rampe fürs
// Umfärben nach pet.look.color (zauber, Spielstand). Nase, Ohren innen, Wangen, Augen haben eigene Farben.
import { Sprite, RAMPS, hd } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const FUR = RAMPS.orange;                  // [Umriss, Schatten/Streifen, Grund, Licht, Glanz]
const [F0, F1, F2, F3, F4] = FUR;
const NOSE = 'pink2', EAR = 'pink3';
const W = 38, H = 26;
const PIVOT = { x: 18, y: 26 };            // HD-x 18 = logisch k.x, Unterkante = k.y

// ---------------------------------------------------------------- Teile

/** Quadratische Bézierkurve mit 2×2-Pinsel; ringe = Abstand der dunklen Ringe (0 = keine). */
function stroke(p, pts, { col = F2, ring = 0, tip = 0 } = {}) {
  const [[x0, y0], [x1, y1], [x2, y2]] = pts;
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    const x = u * u * x0 + 2 * u * t * x1 + t * t * x2;
    const y = u * u * y0 + 2 * u * t * y1 + t * t * y2;
    let c = col;
    if (tip && i > steps - tip) c = F1;
    else if (ring && i > 4 && Math.floor(i / ring) % 2 === 1 && i % ring === 0) c = F1;
    p.rect(Math.round(x - 0.5), Math.round(y - 0.5), 2, 2, c);
  }
}

/** Schwanz hinter dem Körper. s = Ausschlag der Spitze (-3..3 HD-px), low = Ansatz tiefer (Sitzen). */
function tail(s, sway, low = 0) {
  s.part((p) => {
    stroke(p, [[11, 15 + low], [4, 12 + low], [5 + sway, 4 + Math.abs(sway) * 0.4 + low * 0.5]], { ring: 6, tip: 3 });
    p.set(6, 11 + low, F3);                                            // Licht auf der Biegung
  }, FUR);
}

/** Ein Bein von (xt, yt) bis zur Pfote bei (xb, yb unten), 2 px breit; far = abgewandte Seite (Schatten). */
function leg(s, xt, xb, yb, far, yt = 18) {
  s.part((p) => {
    const n = yb - yt;
    for (let j = 0; j <= n; j++) {
      const x = Math.round(xt + (xb - xt) * (j / Math.max(1, n)));
      p.rect(x, yt + j, 2, 1, far ? F1 : F2);
      if (!far) p.set(x, yt + j, F3);                                  // Lichtkante links
    }
    p.rect(Math.round(xb), yb - 1, 3, 2, far ? F1 : F3);               // Pfote, nach vorn
    if (!far) p.rect(Math.round(xb), yb, 3, 1, F2).set(Math.round(xb), yb - 1, F4);
  }, FUR);
}

/** Rumpf mit Tigerstreifen; dy = Versatz nach unten, sit = kauernd mit Hinterkeule. */
function body(s, { dy = 0, sit = false } = {}) {
  s.part((p) => {
    p.rrect(9, 13 + dy, 18, sit ? 8 : 7, F2, 3);
    p.rect(13, 12 + dy, 10, 1, F2);                                    // Rücken leicht gewölbt
    p.shadeShape(F2, FUR, { depth: 2, highlight: 1 });
    p.rect(14, 12 + dy, 6, 1, F3);
    p.set(12, 13 + dy, F4).set(13, 13 + dy, F4);                       // Glanz oben links
    p.rect(11, 17 + dy, 12, 1, F2);                                    // Bauch nicht zu dunkel
    for (const sx of [15, 19, 23]) {                                   // Streifen vom Rücken herab
      p.rect(sx, 13 + dy, 2, 2, F1).set(sx, 15 + dy, F1).set(sx + 1, 16 + dy, F1);
    }
    if (sit) {                                                         // Hinterkeule (kauernd)
      p.ellipse(12.5, 18 + dy, 4, 3, F2);
      p.rect(10, 16 + dy, 4, 1, F3).set(9, 17 + dy, F3);
      p.rect(12, 20 + dy, 4, 1, F1).set(15, 19 + dy, F1).set(16, 19 + dy, F1);
    }
  }, FUR);
}

/** Kopf mit Ohren, Auge mit Glanz, Schnauze, Nase und Wange; dy = Versatz, closed = schlafend. */
function head(s, { dx = 0, dy = 0, closed = false } = {}) {
  s.part((p) => {
    const X = (v) => v + dx, Y = (v) => v + dy;
    p.poly([[X(24), Y(9)], [X(25.5), Y(2.5)], [X(29.5), Y(7)]], F2);  // Ohr hinten
    p.poly([[X(29), Y(7)], [X(32.5), Y(2.5)], [X(34), Y(9)]], F2);    // Ohr vorn
    p.ellipse(X(29), Y(10.5), 4.5, 4, F2);
    p.shadeShape(F2, FUR, { depth: 1, highlight: 1 });
    p.rect(X(26), Y(5), 1, 2, EAR).rect(X(32), Y(5), 1, 2, EAR);        // Ohren innen
    p.ellipse(X(32), Y(12.5), 1.5, 1, F4);                             // helle Schnauze
    p.rect(X(30), Y(14), 3, 1, F3);
    p.rect(X(33), Y(11), 1, 1, NOSE).set(X(34), Y(11), NOSE);          // Nase vorn
    if (closed) {
      p.set(X(29), Y(10), 'eye').set(X(30), Y(11), 'eye').set(X(31), Y(10), 'eye'); // zufriedenes Bogen-Auge
    } else {
      p.eye(X(30), Y(8), { w: 2, h: 3, hi: null }).set(X(31), Y(8), 'eyeHi'); // Glanz oben in Blickrichtung
    }
    p.rect(X(28), Y(13), 2, 1, 'cheek');                               // rosa Wange
    p.set(X(27), Y(8), F4).set(X(26), Y(9), F3);                       // Glanz am Hinterkopf
  }, FUR);
}

// ---------------------------------------------------------------- Posen

const SWAY = [0, 2, 3, 1, -2, -3];                                     // Spitzen-Ausschlag je Wedel-Frame
const B = 1;                                                           // Rumpf, Kopf, Schwanz 1 px tiefer als Raster 0

/** Stehend/laufend: paws = [hinten nah, hinten fern, vorn nah, vorn fern] Pfoten-x, lift = angehoben. */
function stand({ sway = 0, bob = 0, paws = [10, 13, 22, 20], lift = [0, 0, 0, 0] } = {}) {
  const s = new Sprite(W, H), dy = B + bob, yt = 18 + dy;
  tail(s, sway, dy);
  leg(s, 13, paws[1], 25 - lift[1], true, yt);                         // hinten, abgewandt
  leg(s, 20, paws[3], 25 - lift[3], true, yt);                         // vorn, abgewandt
  body(s, { dy });
  leg(s, 10, paws[0], 25 - lift[0], false, yt);                        // hinten, nah
  leg(s, 22, paws[2], 25 - lift[2], false, yt);                        // vorn, nah
  head(s, { dy });
  return s;
}

const steh = (sway = 0) => stand({ sway });

function sitz(sway = 0) {
  const s = new Sprite(W, H), dy = B + 2;
  tail(s, Math.round(sway * 0.7), dy);
  leg(s, 20, 20, 25, true, 20);                                        // Vorderbein abgewandt
  body(s, { dy, sit: true });
  s.part((p) => p.rect(8, 24, 6, 2, F3).rect(8, 24, 5, 1, F4), FUR);  // Hinterpfote unter der Keule
  leg(s, 22, 23, 25, false, 20);                                       // Vorderbein nah
  head(s, { dy });
  return s;
}

// Laufzyklus (4 Frames): Pfoten-x [hinten nah, hinten fern, vorn nah, vorn fern], angehobene Pfote 2 px höher
const GAIT = [
  { paws: [8, 14, 24, 19], lift: [0, 0, 0, 0], bob: 0, sway: 1 },
  { paws: [10, 12, 22, 21], lift: [0, 2, 2, 0], bob: -1, sway: 2 },
  { paws: [12, 11, 20, 23], lift: [0, 0, 0, 0], bob: 0, sway: 1 },
  { paws: [10, 13, 22, 21], lift: [2, 0, 0, 2], bob: -1, sway: 0 },
];
const lauf = (n) => stand(GAIT[n]);

function schlaf() {
  const s = new Sprite(W, H);
  s.part((p) => {                                                      // eingerollter Körper
    p.rrect(7, 16, 22, 10, F2, 4);
    p.shadeShape(F2, FUR, { depth: 2, highlight: 1 });
    p.rect(11, 16, 9, 1, F3).set(9, 18, F4).set(10, 17, F4);
    for (const sx of [11, 15, 19]) p.rect(sx, 17, 2, 2, F1).set(sx + 1, 19, F1);
  }, FUR);
  s.part((p) => {                                                      // Schwanz um den Bauch gelegt
    stroke(p, [[8, 22], [14, 25], [23, 23]], { ring: 5, tip: 3 });
    p.rect(11, 22, 4, 1, F3);
  }, FUR);
  s.part((p) => {                                                      // Kopf rechts aufgelegt
    p.poly([[21, 16], [22, 10.5], [25.5, 14]], F2);
    p.poly([[26.5, 14], [29.5, 10.5], [30.5, 16.5]], F2);
    p.ellipse(26, 17.5, 4.5, 3.5, F2);
    p.shadeShape(F2, FUR, { depth: 1, highlight: 1 });
    p.rect(23, 13, 1, 1, EAR).rect(29, 13, 1, 1, EAR);
    p.ellipse(29, 19, 1.5, 1, F4);
    p.rect(30, 18, 1, 1, NOSE).set(31, 18, NOSE);
    p.set(25, 17, 'eye').set(26, 18, 'eye').set(27, 18, 'eye').set(28, 17, 'eye'); // Augen zu, zufrieden
    p.rect(24, 20, 2, 1, 'cheek');
    p.set(24, 15, F4);
  }, FUR);
  return s;
}

// ---------------------------------------------------------------- Körbchen

const BASKET = RAMPS.pink;                 // heute #a35a9a ≈ pink0/pink1
const CUSH = RAMPS.lavender;               // heute #e8c7e2
const WICK0 = RAMPS.walnut[0];            // dunkler Pflaumen-Umriss des Korbs (pink0 ist hier Flächenton)

function catbed() {
  const s = hd(16, 6);                     // 32×12, Bodenlinie unten, oberste HD-Zeilen frei wie heute
  s.part((p) => {                          // Rückwand (Innenseite, im Schatten)
    p.rrect(1, 3, 30, 5, BASKET[1], 2);
    p.rect(2, 3, 28, 1, BASKET[2]);
    p.set(3, 3, BASKET[3]).set(4, 3, BASKET[3]);
  }, WICK0);
  s.part((p) => {                          // Kissen, im Korb eingesunken
    p.rrect(5, 2, 22, 6, CUSH[3], 2);
    p.rect(7, 2, 17, 1, CUSH[4]).set(6, 3, CUSH[4]);
    p.rect(6, 5, 20, 2, CUSH[2]).set(25, 4, CUSH[2]);
    p.rect(14, 3, 4, 1, CUSH[2]);           // Mulde
  }, CUSH[1]);
  s.part((p) => {                          // Vorderwand, geflochten, mit gerolltem Rand
    p.rrect(1, 7, 30, 4, BASKET[0], 1);
    for (let x = 2; x < 30; x += 4) {      // Flechtmuster: versetzte Bänder
      p.rect(x, 8, 2, 1, BASKET[1]).rect(x + 2, 9, 2, 1, BASKET[1]);
    }
    p.rect(2, 10, 28, 1, WICK0);           // Schatten am Boden
    p.rrect(0, 6, 32, 2, BASKET[1], 1);    // Rand als Rolle
    p.rect(1, 6, 29, 1, BASKET[2]);
    p.set(2, 6, BASKET[3]).set(3, 6, BASKET[3]);
  }, WICK0);
  return s;
}

// ---------------------------------------------------------------- Blatt

const sheet = new SheetBuilder('katze');
sheet.add('catbed', catbed(), { logical: [16, 6] });
sheet.add('tier.katze.steh', steh(0), { pivot: PIVOT });
SWAY.forEach((w, i) => sheet.add(`tier.katze.wedeln.${i}`, steh(w), { tag: 'tier.katze.wedeln', duration: 350, pivot: PIVOT }));
sheet.add('tier.katze.sitz', sitz(0), { pivot: PIVOT });
SWAY.forEach((w, i) => sheet.add(`tier.katze.sitzwedeln.${i}`, sitz(w), { tag: 'tier.katze.sitzwedeln', duration: 350, pivot: PIVOT }));
GAIT.forEach((_, i) => sheet.add(`tier.katze.lauf.${i}`, lauf(i), { tag: 'tier.katze.lauf', duration: 100, pivot: PIVOT }));
sheet.add('tier.katze.schlaf', schlaf(), { pivot: PIVOT });
sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 5, cols: 4 });
