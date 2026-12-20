// HD-Objektblatt des Packs „Spielplatz im Park“ (plan/04 H2 Teil 1, nur Grafik).
// Start: node src/packs/40-spielplatz/art-src/spielplatz.mjs [--vorschau]
// Schreibt art/spielplatz.png/.json (Objekte, Hand-Dinge, Symbole, Partikel) und
// art/spielplatz-figur.png/.json (Salto-Pose mit Schlüsselrampen, wird umgefärbt).
// Der Orts-Hintergrund (ort-*.mjs) gehört nicht hierher.
//
// Bestand (Frame -> Herkunft im Pack-Code). Größen in HD-px; „Pivot“ = Sprite-Pixel, das auf (x, y+h) des
// Typs fällt (bei Teilen: auf den Punkt, den der Code berechnet). Ohne Angabe: unten links.
//   spielplatz:rutsche                      20-geraete drawRutsche (30×30), Geländer ragt 2 px hoch -> 62×65, Pivot (0,65)
//   spielplatz:rutsche.ball.0-3   (Tag)     Ball aus drawRutsche (s.open), Teil 10×10, Pivot (1,9) = linke untere
//                                           Ecke der 4×4-Kugel (Code: A.spr(.., bx, by + 4)); 4 Phasen Rollen
//   spielplatz:wippe                        drawWippe Ruhe (Neigung 0,7, rechts unten), 80×29, Pivot (0,29)
//   spielplatz:wippe.neigung.0-3  (Tag)     drawWippe tilt -1, -1/3, 1/3, 1 (Benutzen: sin(S.time*2,6)); Index =
//                                           round((tilt + 1) * 1,5)
//   spielplatz:wippe.vogel.0-1    (Tag)     drawVogel (allein auf der Wippe), Teil 20×16, Blick rechts, Pivot (8,14)
//                                           = (bx, by); für d < 0 spiegeln. Frame 1 = Hüpfer (hop)
//   spielplatz:karussell                    drawKarussell step 0, 60×23, Pivot (0,23)
//   spielplatz:karussell.dreh.0-5 (Tag)     drawKarussell step = floor(phase*2) % 6 (Farbfelder + Haltestangen)
//   spielplatz:klettergeruest               drawKletter, Fahne ruhig, 60×86, Pivot (0,86)
//   spielplatz:klettergeruest.weht.0-2 (Tag) Fahne flattert (S.time; schnell bei s.open/s.wiggle)
//   spielplatz:trampolin                    drawTrampolin dip 0, 68×41, Pivot (0,41)
//   spielplatz:trampolin.leicht / .tief     dip 1 / 2 (Tuch gibt nach)
//   spielplatz:ententeich                   drawTeich Sommer, 140×35, Pivot (0,35); Glitzer + Wellenringe bleiben Code
//   spielplatz:ententeich.winter            drawTeich PS.Cal.season === 'winter' (Eis)
//   spielplatz:ententeich.ente              drawEnte, Teil 28×18, Blick rechts, Pivot (12,14) = (mx, wl)
//   spielplatz:ententeich.kueken            drawKueken, Teil 14×11, Blick rechts, Pivot (6,9) = (kx, wl)
//   spielplatz:eiswagen                     drawEiswagen komplett (Glocke ruhig, Sorte Erdbeere), 54×57, Pivot (0,57)
//   spielplatz:eiswagen.leer                Wagen ohne Glocke und mit leerem Schild (Grundbild für die Ebenen)
//   spielplatz:eiswagen.glocke.0-2          Ebene, deckungsgleich mit dem Wagen: Glocke sw = -1, 0, +1
//   spielplatz:eiswagen.sorte.<name>        Ebene, deckungsgleich: Schild mit der nächsten Sorte (S.ext.spielplatz.eisSorte)
//                                           name = erdbeere, vanille, schoko, minze, zitrone
//   spielplatz:parkbank                     drawBank, 52×21, Pivot (0,21)
//   spielplatz:laterne                      drawLaterne aus (Tag), 20×63, Pivot (0,63)
//   spielplatz:laterne.an                   s.on
//   spielplatz:laterne.nacht                aus, night (dunkles Glas)
//   spielplatz:parktor / .offen             drawTor + HAUS-Bild, s.open > 0 = offen, 28×63, Pivot (0,63)
//   spielplatz:gartentor / .offen           drawTor + RUTSCHE-Bild
//   item.spielplatz:eis_<name>              00-pack eisItem (5 Sorten), 12×16, Pivot (5,13) = Handpunkt (Waffelspitze)
//   icon.spielplatz:fangen                  00-pack icons (Miteinander-Rad), 14×14
//   icon.spielplatz:eis                     00-pack icons (Wunschzettel, Bildtafel), 14×14
//   p.spielplatz:krume                      00-pack particles KRUME (Entenfutter), 4×4, Pivot (1,1)
//   p.spielplatz:tropfen                    00-pack particles TROPFEN (Teich), 4×6, Pivot (1,1)
//   pose.spielplatz:salto.0-3     (Tag)     20-geraete drawSalto (4 Phasen, Kopf oben/rechts/unten/links), Blatt
//                                           spielplatz-figur, 40×40, Pivot (19,37) = Fußpunkt F; Schlüsselrampen
//                                           skin/hair/cloth1/cloth2/eye/cheek/mouth (plan/04 §3.3), wird umgefärbt
// Nicht als Bild (bleibt Code): Glitzern und Wellenringe auf dem Teich, Bewegung von Ball, Vogel, Enten, Küken.
// Posen ohne draw (rutschen, wippen, karussell_fahren, klettern, huepfen, fuettern, eis_holen, sitzen, jubeln,
// eis_essen) brauchen keine Frames. Keine charLayers, species, looks, faces im Pack.
import { Sprite, RAMPS, C, resolve, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const R = RAMPS;
const WOOD = R.wood, STEEL = R.steel, RED = R.red, BLUE = R.blue, YEL = R.yellow, ORA = R.orange;
const BIRCH = R.birch, WAL = R.walnut, LEAF = R.leaf, STONE = R.stone, WATER = R.water, GLASS = R.glass;
const CREAM = R.cream, CHAR = R.charcoal, LAV = R.lavender, LAMP = R.lamp, ROOF = R.roof, NIGHTR = R.night;
// eigene Zusammenstellungen nur aus Palettentönen
const PINKW = [R.pink[0], R.pink[2], R.pink[3], R.pink[4], R.cream[3]];          // Wagen #ffd6e0 hell
const STEELL = [R.steel[0], R.steel[2], R.steel[3], R.steel[4], R.porcelain[4]];  // Deckel greyLight
const WAFFEL = [R.wood[1], R.wood[2], R.wood[3], R.wood[4], R.sand[4]];           // #e0a75e
const EIS = [
  ['erdbeere', R.pink],
  ['vanille', [R.sand[1], R.lamp[2], R.lamp[3], R.lamp[4], R.cream[4]]],
  ['schoko', R.walnut],
  ['minze', [R.teal[0], R.teal[2], R.teal[3], R.teal[4], R.cream[3]]],
  ['zitrone', R.yellow],
];
const KARU = [R.red, R.yellow, R.blue, R.green, R.pink, R.lilac];

// Doppelpunkte im Frame-Namen (Typ-Präfix, plan/04 §2.3) lässt der SheetBuilder (noch) nicht zu: über einen
// Ersatznamen anlegen und danach umbenennen. Inhalt und JSON bleiben genau wie beim Original.
class Sheet extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '__'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}

// ---------------------------------------------------------------- Helfer
/** Senkrechte Stange w=2 ohne Umriss: links Licht, rechts Schatten. */
function vrod(s, x, y, h, ramp, { lo = 1 } = {}) {
  s.rect(x, y, 1, h, ramp[lo + 1]).rect(x + 1, y, 1, h, ramp[lo]);
  return s;
}
/** Waagerechte Stange h=2 ohne Umriss. */
function hrod(s, x, y, w, ramp, { lo = 1 } = {}) {
  s.rect(x, y, w, 1, ramp[lo + 1]).rect(x, y + 1, w, 1, ramp[lo]);
  return s;
}
/** Pfosten w>=3 mit Licht links, Schatten rechts (für part()). */
function post(p, x, y, w, h, ramp) {
  p.rect(x, y, w, h, ramp[2]).rect(x, y, 1, h, ramp[3]).rect(x + w - 1, y, 1, h, ramp[1]);
  return p;
}
/** Augen-Glanz für alle Augen-Flecken der Farbe eye: Pixel oben links jedes Flecks. */
function eyeHighlights(s, eye, hi = 'eyeHi') {
  const e = resolve(eye), pts = [];
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    if (s.get(x, y) === e && s.get(x - 1, y) !== e && s.get(x, y - 1) !== e && s.get(x + 1, y) === e) pts.push([x, y]);
  }
  for (const [x, y] of pts) s.set(x, y, hi);
}

// ---------------------------------------------------------------- Rutsche 30×30
const BAHN = [0, 3, 6, 9, 12, 15, 18, 20, 21];
function rutsche() {
  const T = 5, s = new Sprite(62, 60 + T), H = s.h;
  const Y = (ly) => 2 * ly + T;
  // Stütze unter der Bahn
  s.part((p) => post(p, 40, Y(17), 4, H - Y(17), STEEL), STEEL);
  // Leiter
  s.part((p) => {
    for (const lx of [2, 14]) p.rect(lx, Y(6), 1, H - Y(6), WOOD[3]).rect(lx + 1, Y(6), 1, H - Y(6), WOOD[2]);
    for (let j = 10; j < 29; j += 4) p.rect(4, Y(j), 10, 1, WOOD[3]).rect(4, Y(j) + 1, 10, 1, WOOD[1]);
  }, WOOD);
  // Geländer
  s.part((p) => {
    p.rect(2, Y(-2), 2, Y(4) - Y(-2), STEEL[2]).rect(22, Y(-2), 2, Y(4) - Y(-2), STEEL[2]);
    p.rect(3, Y(-2) + 1, 1, Y(4) - Y(-2) - 1, STEEL[1]).rect(23, Y(-2) + 1, 1, Y(4) - Y(-2) - 1, STEEL[1]);
    p.rect(2, Y(-2), 22, 1, STEEL[3]).rect(2, Y(-2) + 1, 22, 1, STEEL[2]);
  }, STEEL);
  // Plattform
  s.box(0, Y(4), 26, 6, WOOD);
  s.rect(2, Y(4) + 3, 22, 1, WOOD[1]).set(13, Y(4) + 2, WOOD[1]);
  // Bahn: oben Lippe mit Glanz, Seitenwand rot, unten Schattenkante
  s.part((p) => {
    for (let x = 24; x < 60; x++) {
      const f = Math.min(8, (x - 24) / 4), i = Math.min(7, Math.floor(f)), fr = f - i;
      const ty = Math.round(Y(5) + 2 * (BAHN[i] + (BAHN[i + 1] - BAHN[i]) * fr));
      p.rect(x, ty, 1, 6, RED[2]);
      p.set(x, ty, RED[3]).set(x, ty + 1, RED[3]).set(x, ty + 2, RED[4]);
      p.set(x, ty + 5, RED[1]);
    }
    p.rect(24, Y(5), 1, 6, RED[1]);
  }, RED);
  return s;
}
function ball(n) {
  const s = new Sprite(10, 10);
  s.part((p) => {
    p.shadeEllipse(4.5, 4.5, 3.6, 3.6, YEL);
    const spot = [[3, 3], [5, 3], [5, 5], [3, 5]][n];
    p.rect(spot[0], spot[1], 2, 2, RED[2]).set(spot[0], spot[1], RED[3]);
    p.set(3, 2, YEL[4]);
  }, YEL);
  return s;
}

// ---------------------------------------------------------------- Wippe 40×10
function wippe(tilt) {
  const T = 9, s = new Sprite(80, 20 + T), H = s.h;
  const Y = (ly) => 2 * ly + T;
  const off = (u) => Math.round(tilt * 6 * (u + 0.5 - 40) / 40);
  // Bock
  s.part((p) => {
    p.poly([[33, Y(5)], [47, Y(5)], [50, H - 2], [30, H - 2]], RED[2]);
    p.shadeShape(RED[2], RED, { depth: 2, highlight: 1 });
    p.rect(36, Y(5) + 2, 8, 1, RED[4]);
  }, RED);
  s.part((p) => p.rect(28, H - 2, 24, 1, STEEL[2]).rect(28, H - 1, 24, 1, STEEL[1]), STEEL);
  // Griffe (vor dem Balken gezeichnet, der Balken deckt den Fuß)
  for (const gx of [10, 68]) {
    const top = Y(2) + off(gx);
    s.part((p) => {
      p.rect(gx, top - 5, 2, 5, STEEL[2]).set(gx + 1, top - 3, STEEL[1]).set(gx + 1, top - 2, STEEL[1]);
      p.rect(gx - 2, top - 6, 6, 2, STEEL[3]).rect(gx - 2, top - 5, 6, 1, STEEL[2]);
    }, STEEL);
  }
  // Balken (gerade, geneigt)
  s.part((p) => {
    for (let u = 1; u < 79; u++) {
      const t = Y(2) + off(u);
      p.set(u, t + 1, WOOD[3]).set(u, t + 2, WOOD[2]).set(u, t + 3, WOOD[2]).set(u, t + 4, WOOD[1]);
      if (u % 16 === 8) p.set(u, t + 2, WOOD[1]);   // Fugen
    }
    for (const u of [2, 3]) p.set(u, Y(2) + off(u) + 1, WOOD[4]);
  }, WOOD);
  // Achse
  const ay = Y(2) + off(40) + 2;
  s.rect(39, ay, 2, 2, STEEL[2]).set(39, ay, STEEL[4]).set(40, ay + 1, STEEL[1]);
  return s;
}
function vogel(n) {
  const s = new Sprite(20, 16);
  const u = n ? -2 : 0;
  if (!n) s.rect(7, 12, 1, 2, ORA[1]).rect(10, 12, 1, 2, ORA[1]);
  else s.rect(7, 11, 4, 1, ORA[1]);
  s.part((p) => {
    p.poly([[1, 6 + u], [6, 8 + u], [6, 11 + u], [2, 9 + u]], BLUE[2]);     // Schwanz
    p.ellipse(8.5, 9 + u, 4.5, 2.8, BLUE[2]);                              // Körper
    p.circle(12.5, 5.5 + u, 2.6, BLUE[2]);                                 // Kopf
    p.shadeShape(BLUE[2], BLUE, { depth: 1, highlight: 1 });
    p.rect(9, 10 + u, 4, 1, BLUE[4]).rect(10, 11 + u, 2, 1, BLUE[3]);      // heller Bauch
  }, BLUE);
  // Flügel: anliegend bzw. beim Hüpfen gehoben
  s.part((p) => {
    if (n) p.poly([[4, 3 + u + 2], [9, 7 + u], [6, 9 + u]], BLUE[1]);
    else p.rect(5, 8, 5, 2, BLUE[1]).set(5, 8, BLUE[2]);
  }, null);
  s.part((p) => p.rect(15, 5 + u, 3, 2, ORA[2]).set(17, 6 + u, ORA[1]), ORA);   // Schnabel
  s.rect(13, 4 + u, 2, 2, 'eye').set(13, 4 + u, 'eyeHi');
  s.set(13, 7 + u, 'cheek');
  return s;
}

// ---------------------------------------------------------------- Karussell 30×10
function karussell(step) {
  const T = 3, s = new Sprite(60, 20 + T);
  const Y = (ly) => 2 * ly + T;
  // Fuß
  s.part((p) => p.rect(22, Y(9), 16, 1, STEEL[2]).rect(22, Y(9) + 1, 16, 1, STEEL[1]), STEEL);
  // Mittelstange
  s.part((p) => post(p, 28, Y(0), 4, Y(5) - Y(0) + 1, STEEL), STEEL);
  // Haltestangen und Ring (dünn, ohne Umriss)
  for (let k = 0; k < 4; k++) vrod(s, 2 * (3 + ((k * 6 + step) % 24)), Y(1), Y(5) - Y(1), STEEL);
  s.rect(6, Y(1), 48, 1, STEEL[3]).rect(6, Y(1) + 1, 48, 1, STEEL[1]);
  s.set(6, Y(1), STEEL[4]);
  // Kappe
  s.part((p) => {
    p.rrect(23, Y(-1), 14, 4, RED[2], 1);
    p.shadeShape(RED[2], RED, { depth: 1, highlight: 1 });
    p.set(25, Y(-1), RED[4]);
  }, RED);
  // Scheibe: bunte Felder rücken mit der Drehung weiter
  s.part((p) => {
    p.rrect(0, Y(5), 60, 8, STEEL[2], 2);
    for (let i = 0; i < 7; i++) {
      const r = KARU[(i + step) % KARU.length], x0 = 2 + i * 8;
      p.rect(x0, Y(5), 8, 2, r[3]).rect(x0, Y(5) + 2, 8, 4, r[2]).rect(x0, Y(5) + 6, 8, 2, r[1]);
      p.set(x0 + 1, Y(5), r[4]).set(x0 + 2, Y(5), r[4]);
      p.rect(x0 + 7, Y(5) + 2, 1, 4, r[1]);
    }
    p.rect(0, Y(5) + 2, 2, 4, STEEL[1]).rect(58, Y(5) + 2, 2, 4, STEEL[1]);
    p.rect(1, Y(5) + 1, 1, 1, STEEL[3]);
  }, STEEL[0]);
  return s;
}

// ---------------------------------------------------------------- Klettergerüst 30×32
function kletter(f) {
  const T = 22, s = new Sprite(60, 64 + T), H = s.h;
  const Y = (ly) => 2 * ly + T;
  // Fahnenstange mit Knauf
  vrod(s, 30, Y(-9), Y(1) - Y(-9), STEEL);
  s.part((p) => p.circle(30.5, Y(-9) - 2, 1.6, R.gold[2]).set(30, Y(-9) - 3, R.gold[4]), R.gold);
  // Fahne: zwei Streifen, flattert in 3 Phasen (f = -1: ruhig)
  s.part((p) => {
    const len = f < 0 ? 12 : [12, 11, 13][f];
    for (let i = 0; i < len; i++) {
      const w = f < 0 ? (i > 7 ? 1 : 0) : Math.round(Math.sin(i / 3.2 + f * 2.1) * 1.2);
      const y0 = Y(-9) + w;
      p.rect(32 + i, y0, 1, 4, YEL[2]).rect(32 + i, y0 + 4, 1, 4, ORA[2]);
      p.set(32 + i, y0, YEL[3]);
      if (w > 0) p.set(32 + i, y0 + 7, ORA[1]);
    }
    p.rect(32, Y(-9) + 1, 1, 6, YEL[1]);
  }, ORA);
  // Pfosten
  s.part((p) => {
    post(p, 6, Y(6), 4, H - Y(6), WOOD);
    post(p, 50, Y(6), 4, H - Y(6), WOOD);
    p.rect(6, Y(10), 48, 1, WOOD[3]).rect(6, Y(10) + 1, 48, 1, WOOD[1]);   // Geländer
  }, WOOD);
  // Dach
  s.part((p) => {
    p.poly([[19, Y(0)], [41, Y(0)], [55, Y(6)], [5, Y(6)]], RED[2]);
    p.shadeShape(RED[2], RED, { depth: 1, highlight: 1 });
    p.pattern(5, Y(0) + 3, 50, Y(6) - Y(0) - 4, RED[1], { kind: 'hstripes', step: 4, only: RED[2] });
    p.rect(21, Y(0), 18, 1, RED[4]);
  }, RED);
  // Netz links (Seile ohne Umriss, Knoten dunkler)
  for (const lx of [12, 18, 24]) s.rect(lx, Y(18), 1, H - Y(18), BIRCH[4]).rect(lx + 1, Y(18), 1, H - Y(18), BIRCH[2]);
  for (const j of [21, 25, 29]) {
    s.rect(10, Y(j), 20, 1, BIRCH[4]).rect(10, Y(j) + 1, 20, 1, BIRCH[2]);
    for (const lx of [12, 18, 24]) s.rect(lx, Y(j), 2, 2, BIRCH[1]);
  }
  // Kletterwand mit bunten Griffen
  s.box(32, Y(18), 18, H - Y(18) + 1, WOOD);
  s.rect(38, Y(18) + 2, 1, H - Y(18) - 3, WOOD[1]).rect(44, Y(18) + 2, 1, H - Y(18) - 3, WOOD[1]);
  for (const [gx, gy, r] of [[36, Y(21), RED], [42, Y(24), YEL], [38, Y(27), BLUE], [44, Y(29), R.green]]) {
    s.part((p) => p.rrect(gx, gy, 4, 3, r[2], 1).set(gx + 1, gy, r[3]).set(gx, gy + 1, r[3]), r);
  }
  // Plattform
  s.box(2, Y(15), 56, 6, WOOD);
  s.rect(4, Y(15) + 3, 52, 1, WOOD[1]);
  return s;
}

// ---------------------------------------------------------------- Trampolin 34×12
function trampolin(dip) {
  const T = 17, s = new Sprite(68, 24 + T), H = s.h;
  const Y = (ly) => 2 * ly + T;
  // Netz hinten
  s.pattern(4, Y(-7), 60, Y(5) - Y(-7) + 2, STEEL[3], { kind: 'diamonds', step: 6 });
  vrod(s, 2, Y(-8), Y(6) - Y(-8), STEEL);
  vrod(s, 64, Y(-8), Y(6) - Y(-8), STEEL);
  s.rect(2, Y(-8), 64, 1, STEEL[3]).rect(2, Y(-8) + 1, 64, 1, STEEL[1]).set(3, Y(-8), STEEL[4]);
  // Beine und Gummifüße
  s.part((p) => {
    post(p, 6, Y(8), 3, H - Y(8) - 2, STEEL);
    post(p, 59, Y(8), 3, H - Y(8) - 2, STEEL);
    p.rrect(3, H - 2, 9, 2, CHAR[3], 1).rrect(56, H - 2, 9, 2, CHAR[3], 1);
  }, STEEL);
  // Tuch gibt nach
  if (dip > 0) {
    s.part((p) => {
      p.ellipse(33.5, Y(8), 15, 2 * dip, CHAR[2]);
      p.rect(16, Y(8) - 2 * dip - 1, 36, 2 * dip + 1, null);   // nur die untere Hälfte hängt durch
    }, CHAR);
  }
  // Rahmen mit Polster, Tuch als dunkles Band
  s.part((p) => {
    p.rrect(0, Y(5), 68, 6, BLUE[2], 2);
    p.rect(2, Y(5), 64, 1, BLUE[3]).rect(4, Y(5), 6, 1, BLUE[4]);
    p.rect(12, Y(5) + 2, 44, 1, CHAR[2]).rect(12, Y(5) + 3, 44, 1, BLUE[1]);
    p.rect(2, Y(5) + 5, 64, 1, BLUE[1]);
    for (let x = 6; x < 64; x += 8) p.set(x, Y(5) + 4, BLUE[3]);
  }, BLUE);
  return s;
}

// ---------------------------------------------------------------- Ententeich 70×12
function teich(winter) {
  const T = 11, s = new Sprite(140, 24 + T), H = s.h;
  const Y = (ly) => 2 * ly + T;
  const W0 = winter ? [GLASS[1], GLASS[2], GLASS[3], GLASS[4], C.white] : [WATER[1], WATER[2], WATER[2], WATER[3], WATER[4]];
  // Schilf links (hinter dem Wasser)
  s.rect(6, Y(1), 2, Y(7) - Y(1), LEAF[2]).set(7, Y(1), LEAF[3]).rect(7, Y(3), 1, Y(7) - Y(3), LEAF[1]);
  s.rect(10, Y(0), 2, Y(7) - Y(0), LEAF[2]).rect(11, Y(2), 1, Y(7) - Y(2), LEAF[1]);
  s.part((p) => p.rrect(9, Y(-1) - 3, 4, 6, WAL[2], 1).set(10, Y(-1) - 3, WAL[3]), WAL);
  // Wasser bzw. Eis
  s.rect(4, Y(6), 132, Y(9) - Y(6), W0[1]);
  s.rect(6, Y(5), 128, 2, W0[3]).rect(8, Y(5), 124, 1, W0[4]);
  s.rect(8, Y(9), 124, 2, W0[0]);
  s.dither(6, Y(8), 128, 2, W0[0], { only: W0[1] });
  if (winter) {
    for (const [x0, y0] of [[22, Y(6) + 1], [70, Y(6) + 2], [104, Y(6)]]) {
      s.line(x0, y0, x0 + 5, y0 + 2, GLASS[1]).line(x0 + 5, y0 + 2, x0 + 9, y0 + 1, GLASS[1]);
    }
    s.rect(40, Y(6) + 1, 10, 1, GLASS[4]).rect(90, Y(6) + 2, 7, 1, GLASS[4]);
    s.sparkle(60, Y(6) + 1, 'eyeHi', 1, GLASS[4]);
  } else {
    for (const [x0, y0, w] of [[18, Y(6) + 1, 6], [52, Y(6) + 3, 8], [88, Y(6) + 1, 5], [114, Y(6) + 3, 6]]) {
      s.rect(x0, y0, w, 1, WATER[3]);
    }
  }
  // Steinrand: einzelne runde Steine
  s.part((p) => {
    for (let x = 6, k = 0; x < 132; k++) {
      const w = Math.min([9, 7, 10, 8, 6][k % 5], 134 - x);
      p.shadeEllipse(x + w / 2 - 0.5, Y(11) - 0.5, w / 2, 2.6, STONE);
      x += w + 1;
    }
    p.shadeEllipse(2.5, Y(9), 3, 4.5, STONE).shadeEllipse(136.5, Y(9), 3, 4.5, STONE);   // große Randsteine
  }, STONE);
  // Schilf rechts (vorn)
  for (const [lx, top] of [[122, -2], [126, -4], [130, -1]]) {
    s.rect(lx, Y(top), 2, Y(7) - Y(top), LEAF[2]).rect(lx + 1, Y(top) + 3, 1, Y(7) - Y(top) - 3, LEAF[1]);
    s.set(lx, Y(top), LEAF[3]);
  }
  s.rect(118, Y(3), 2, Y(7) - Y(3), LEAF[3]).rect(119, Y(4), 1, Y(7) - Y(4), LEAF[2]);
  s.part((p) => {
    p.rrect(125, Y(-5), 4, 6, WAL[2], 1).set(126, Y(-5), WAL[3]);
    p.rrect(119, Y(-3), 3, 4, WAL[2], 1);
  }, WAL);
  return s;
}
function ente() {
  const s = new Sprite(28, 18);
  s.part((p) => {
    p.ellipse(12, 12, 7, 3.3, CREAM[3]);
    p.poly([[3, 7], [8, 10], [6, 13], [3, 11]], CREAM[3]);   // Schwanz
    p.circle(17.5, 6, 3, CREAM[3]);                          // Kopf
    p.rect(15, 8, 4, 3, CREAM[3]);                           // Hals
    p.shadeShape(CREAM[3], CREAM, { depth: 1, highlight: 1 });
    p.rect(8, 11, 6, 1, CREAM[1]).rect(9, 12, 4, 1, CREAM[2]).set(14, 11, CREAM[2]);   // Flügel
  }, CREAM);
  s.part((p) => p.rect(21, 6, 4, 2, ORA[2]).set(24, 7, ORA[1]).set(21, 6, ORA[3]), ORA);
  s.rect(18, 4, 2, 2, 'eye').set(18, 4, 'eyeHi');
  s.set(19, 7, 'cheek');
  return s;
}
function kueken() {
  const s = new Sprite(14, 11);
  s.part((p) => {
    p.ellipse(6, 7, 3.6, 1.8, YEL[2]);
    p.circle(8.5, 3.5, 2, YEL[2]);
    p.shadeShape(YEL[2], YEL, { depth: 1, highlight: 1 });
    p.set(4, 6, YEL[1]).set(5, 7, YEL[1]);
  }, YEL);
  s.part((p) => p.rect(11, 3, 2, 1, ORA[2]), ORA);
  s.set(9, 2, 'eye');
  return s;
}

// ---------------------------------------------------------------- Eiswagen 26×28
const EW = { T: 1, W: 54, H: 57 };
const EY = (ly) => 2 * ly + EW.T;
function eisCanvas() { return new Sprite(EW.W, EW.H); }
function eiswagenKoerper(s) {
  // Schirm-Stange
  s.part((p) => post(p, 24, EY(7), 4, EY(15) - EY(7), STEEL), STEEL);
  // Schirm: Halbkuppel mit 7 Bahnen rot/weiß, Bogenkante unten
  s.part((p) => {
    const cx = 25.5, cy = EY(7), rx = 24, ry = 12;
    for (let y = EY(1); y < cy + 2; y++) for (let x = 1; x < 51; x++) {
      const dx = (x - cx) / (rx + 0.25), dy = (y - cy) / (ry + 0.25);
      const a = Math.atan2(cy - y + 0.01, x - cx);   // 0 .. pi
      const k = Math.min(6, Math.max(0, Math.floor((1 - a / Math.PI) * 7)));
      const inside = y < cy ? dx * dx + dy * dy <= 1 : false;
      // Bogen: unter jeder Bahn ein kleiner Halbkreis
      const mid = cx + Math.cos(Math.PI * (1 - (k + 0.5) / 7)) * rx;
      const scallop = y >= cy && y < cy + 2 && Math.abs(x - mid) < 3 - (y - cy);
      if (inside || scallop) p.set(x, y, k % 2 ? CREAM[3] : RED[2]);
    }
    p.shadeShape(RED[2], RED, { depth: 1, highlight: 1 });
    p.shadeShape(CREAM[3], CREAM, { depth: 1, highlight: 0 });
    p.rect(15, EY(2), 3, 1, RED[4]).rect(12, EY(3), 2, 1, RED[4]);
  }, RED[0]);
  s.part((p) => p.rect(25, EY(0), 2, 2, STEEL[3]).set(26, EY(0) + 1, STEEL[1]), STEEL);
  // Deckel
  s.box(4, EY(13), 44, 6, STEELL);
  // Griff zum Schieben
  s.part((p) => {
    p.rect(48, EY(14), 4, 2, STEEL[2]).rect(48, EY(14), 4, 1, STEEL[3]);
    p.rect(51, EY(13), 2, 5, STEEL[2]).set(52, EY(13) + 2, STEEL[1]);
  }, STEEL);
  // Wagen
  s.box(2, EY(15), 48, 18, PINKW, { r: 1 });
  s.rect(3, EY(16), 46, 2, CREAM[3]).rect(3, EY(16) + 1, 46, 1, CREAM[2]);
  s.rect(3, EY(21), 46, 1, R.pink[2]).rect(3, EY(21) + 1, 46, 1, R.pink[1]);
  s.pattern(4, EY(22), 44, 1, R.pink[4], { kind: 'dots', step: 4 });
  // Räder
  for (const wx of [12.5, 38.5]) {
    s.part((p) => {
      p.shadeEllipse(wx, EY(23) + 4.5, 4.6, 4.6, CHAR);
      p.circle(wx, EY(23) + 4.5, 2, STEEL[3]);
      p.set(Math.floor(wx) - 1, EY(23) + 3, STEEL[4]);
      p.rect(Math.floor(wx), EY(23) + 4, 1, 1, CHAR[1]);
    }, CHAR);
  }
}
/** Schild auf dem Wagen: rundes Täfelchen, darauf die Sorte (oder leer). */
function eisSchild(s, ramp) {
  s.part((p) => {
    p.circle(25.5, EY(19), 6, CREAM[3]);
    p.shadeShape(CREAM[3], CREAM, { depth: 1, highlight: 0 });
    if (ramp) {
      p.poly([[22.5, EY(19)], [28.5, EY(19)], [26, EY(19) + 5], [25, EY(19) + 5]], WAFFEL[2]);
      p.set(24, EY(19) + 1, WAFFEL[1]).set(26, EY(19) + 2, WAFFEL[1]).set(25, EY(19) + 3, WAFFEL[3]);
      p.ellipse(25.5, EY(19) - 1.5, 3.3, 2.6, ramp[2]);
      p.rect(23, EY(19) - 3, 2, 1, ramp[3]).set(23, EY(19) - 2, ramp[3]);
      p.rect(27, EY(19), 2, 1, ramp[1]);
    }
  }, R.pink[1]);
}
function eisGlocke(s, sw) {
  const bx = 42 + 2 * sw;
  s.rect(bx + 2, EY(7) + 1, 1, 2, STEEL[1]);
  s.part((p) => {
    p.poly([[bx + 1, EY(8) + 1], [bx + 4, EY(8) + 1], [bx + 6, EY(10)], [bx - 1, EY(10)]], YEL[2]);
    p.rect(bx + 1, EY(8), 3, 1, YEL[2]);
    p.shadeShape(YEL[2], YEL, { depth: 1, highlight: 1 });
    p.set(bx + 1, EY(8) + 1, YEL[4]);
    p.rect(bx + 2, EY(10), 2, 2, YEL[0]);
  }, YEL);
}
function eiswagen(sorte, sw) {
  const s = eisCanvas();
  eiswagenKoerper(s);
  eisSchild(s, sorte == null ? null : EIS[sorte][1]);
  if (sw != null) eisGlocke(s, sw);
  return s;
}

// ---------------------------------------------------------------- Parkbank 26×10
function bank() {
  const T = 1, s = new Sprite(52, 20 + T), H = s.h;
  const Y = (ly) => 2 * ly + T;
  // Lehnenstützen
  s.rect(8, Y(3), 2, 4, WOOD[1]).rect(42, Y(3), 2, 4, WOOD[1]);
  // Lehne: zwei Latten
  s.box(2, Y(0), 48, 4, WOOD);
  s.box(2, Y(0) + 3, 48, 4, WOOD);
  // Seitenteile aus Metall (Armlehne + Bein)
  for (const [ax, lx] of [[0, 4], [48, 44]]) {
    s.part((p) => {
      p.rect(ax, Y(2), 4, Y(5) - Y(2), STEEL[1]).rect(ax, Y(2), 4, 1, STEEL[2]).set(ax, Y(2) + 1, STEEL[2]);
      p.rect(lx, Y(7), 4, H - Y(7), STEEL[1]).rect(lx, Y(7), 1, H - Y(7), STEEL[2]);
      p.rect(lx - 1, H - 1, 6, 1, STEEL[1]);
    }, STEEL);
  }
  // Sitz
  s.box(0, Y(4), 52, 6, WOOD);
  s.rect(2, Y(4) + 3, 48, 1, WOOD[1]);
  s.set(3, Y(4) + 2, WOOD[4]);
  return s;
}

// ---------------------------------------------------------------- Laterne 10×30
function laterne(mode) {   // 'aus' | 'an' | 'nacht'
  const T = 3, s = new Sprite(20, 60 + T), H = s.h;
  const Y = (ly) => 2 * ly + T;
  // Fuß
  s.part((p) => {
    p.poly([[6, Y(27)], [14, Y(27)], [16, H - 2], [4, H - 2]], STEEL[2]);
    p.shadeShape(STEEL[2], STEEL, { depth: 1, highlight: 1 });
    p.rect(2, H - 2, 16, 2, CHAR[3]).rect(2, H - 2, 16, 1, CHAR[4]);
  }, STEEL);
  // Mast
  s.part((p) => post(p, 8, Y(8), 4, Y(27) - Y(8) + 1, STEEL).set(8, Y(12), STEEL[4]), STEEL);
  // Kopf: dunkler Rahmen, zwei Scheiben
  const glas = mode === 'an' ? [LAMP[2], LAMP[3], LAMP[4]] : mode === 'nacht' ? [C.glassNight, NIGHTR[2], NIGHTR[3]] : [LAV[2], LAV[3], LAV[4]];
  s.part((p) => {
    p.rect(2, Y(2), 16, Y(9) - Y(2), CHAR[2]);
    p.rect(2, Y(2), 1, Y(9) - Y(2), CHAR[3]);
    if (mode === 'an') {
      // Licht füllt den ganzen Kopf: Sprosse nur als feine Linie, heller Kern in der Mitte
      p.rect(4, Y(3), 12, Y(8) - Y(3), LAMP[3]);
      p.rect(4, Y(8) - 2, 12, 2, LAMP[2]).rect(9, Y(3), 2, Y(8) - Y(3), LAMP[2]);
      p.ellipse(9.5, Y(5) + 1, 3, 3.5, LAMP[4]);
      p.set(5, Y(3), 'eyeHi').set(5, Y(3) + 1, LAMP[4]);
    } else {
      for (const gx of [4, 11]) {
        p.rect(gx, Y(3), 5, Y(8) - Y(3), glas[1]);
        p.rect(gx, Y(8) - 2, 5, 2, glas[0]).set(gx, Y(3), glas[2]).set(gx, Y(3) + 1, glas[2]);
      }
    }
    p.rect(4, Y(9), 12, 2, CHAR[3]);
  }, CHAR);
  // Dach
  s.part((p) => {
    p.poly([[5, Y(0) - 1], [15, Y(0) - 1], [19, Y(2)], [1, Y(2)]], STEEL[2]);
    p.shadeShape(STEEL[2], STEEL, { depth: 1, highlight: 1 });
    p.rect(8, Y(-1), 4, 2, STEEL[3]);
  }, STEEL);
  return s;
}

// ---------------------------------------------------------------- Tore 14×26
const BILD_HAUS = [
  '.....RR.....',
  '....RRRR....',
  '...RRRRRR...',
  '..RRRRRRRR..',
  '.rrrrrrrrrr.',
  '..wwwwwwww..',
  '..wggwwwww..',
  '..wggwddww..',
  '..wwwwddww..',
  '..wwwwddww..',
];
const BILD_RUTSCHE = [
  'l..l........',
  'llllRR......',
  'l..l.RR.....',
  'l..l..RR....',
  'llllr..RR...',
  'l..l....RR..',
  'l..l.....RR.',
  'llll......RR',
  'l..l.......R',
  'l..l........',
];
const BILD_LEG = { R: ROOF[2], r: ROOF[1], w: BIRCH[2], g: GLASS[1], d: WAL[2], l: WAL[2] };
function tor(bild, offen) {
  const T = 11, s = new Sprite(28, 52 + T), H = s.h;
  const Y = (ly) => 2 * ly + T;
  // Torflügel (zwischen den Pfosten)
  s.part((p) => {
    if (offen) {
      post(p, 18, Y(11), 4, H - Y(11) - 1, WOOD);
      p.set(18, Y(11) - 1, WOOD[3]).set(19, Y(11) - 2, WOOD[3]).set(20, Y(11) - 1, WOOD[2]);
    } else {
      for (const px of [7, 12, 17]) {
        post(p, px, Y(11), 4, H - Y(11) - 1, WOOD);
        p.rect(px + 1, Y(11) - 2, 2, 2, WOOD[2]).set(px + 1, Y(11) - 2, WOOD[3]);
      }
      p.rect(6, Y(12), 16, 2, WOOD[1]).rect(6, Y(12), 16, 1, WOOD[2]);
      p.rect(6, Y(20), 16, 2, WOOD[1]).rect(6, Y(20), 16, 1, WOOD[2]);
    }
  }, WOOD);
  // Pfosten mit runden Kappen
  for (const px of [0, 22]) {
    s.part((p) => {
      post(p, px, Y(4), 6, H - Y(4), WOOD);
      p.rrect(px, Y(4) - 2, 6, 3, WOOD[3], 1);
    }, WOOD);
  }
  // Querbalken
  s.part((p) => p.rect(2, Y(3), 24, 2, WOOD[2]).rect(2, Y(3) + 2, 24, 2, WOOD[1]).set(3, Y(3), WOOD[3]), WOOD);
  // Schild mit Bild
  s.part((p) => {
    p.rrect(4, Y(-5), 20, 16, WOOD[1], 1);
    p.rect(6, Y(-5) + 2, 16, 12, CREAM[3]);
    p.rect(6, Y(-5) + 2, 16, 1, CREAM[4]).rect(21, Y(-5) + 3, 1, 11, CREAM[2]);
    p.set(5, Y(-5) + 1, WOOD[3]);
    p.ascii(bild, BILD_LEG, 8, Y(-5) + 3);
  }, WOOD);
  return s;
}

// ---------------------------------------------------------------- Hand-Ding Eis (12×16, Griff = Waffelspitze)
function eis(ramp) {
  const s = new Sprite(12, 16);
  s.part((p) => {
    p.poly([[2.5, 7], [9.5, 7], [6.5, 14.5], [5.5, 14.5]], WAFFEL[2]);
    p.pattern(3, 8, 7, 6, WAFFEL[1], { kind: 'diamonds', step: 3, only: WAFFEL[2] });
    p.rect(3, 7, 7, 1, WAFFEL[3]);
  }, WAFFEL);
  s.part((p) => {
    p.ellipse(5.5, 4.5, 4.4, 3.2, ramp[2]);
    for (const bx of [2, 5, 8]) p.rect(bx, 7, 2, 1, ramp[2]);   // gewellter Rand über der Waffel
    p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });
    p.rect(3, 2, 2, 1, ramp[4]).set(3, 3, ramp[4]);
  }, ramp);
  return s;
}

// ---------------------------------------------------------------- Symbole 14×14
function iconFangen() {
  const s = new Sprite(14, 14);
  // zwei laufende Kinder: rot fängt (Arm nach vorn), blau läuft weg
  const fig = (p, x, ramp, arm) => {
    p.circle(x + 2, 2.5, 1.6, ramp[2]);
    p.rect(x + 1, 5, 3, 4, ramp[2]);
    if (arm) p.rect(x + 4, 5, 2, 1, ramp[2]);
    p.rect(x, 9, 1, 3, ramp[2]).rect(x + 3, 9, 1, 2, ramp[2]).set(x + 4, 11, ramp[2]);
    p.set(x + 1, 2, ramp[3]).set(x + 1, 5, ramp[3]);
  };
  s.part((p) => fig(p, 1, RED, true), RED);
  s.part((p) => fig(p, 8, BLUE, false), BLUE);
  s.set(4, 2, 'eye').set(11, 2, 'eye');
  return s;
}
function iconEis() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.poly([[3.5, 7], [10.5, 7], [7.5, 13.5], [6.5, 13.5]], WAFFEL[2]);
    p.pattern(4, 8, 7, 5, WAFFEL[1], { kind: 'diamonds', step: 3, only: WAFFEL[2] });
  }, WAFFEL);
  s.part((p) => {
    p.ellipse(7, 4.5, 4.6, 3.6, R.pink[2]);
    p.shadeShape(R.pink[2], R.pink, { depth: 1, highlight: 1 });
    p.set(9, 3, 'red2').set(9, 2, 'green2');   // Kirsche mit Stiel
    p.rect(4, 2, 2, 1, R.pink[4]);
  }, R.pink);
  return s;
}

// ---------------------------------------------------------------- Partikel
function krume() {
  const s = new Sprite(4, 4);
  s.rect(1, 1, 2, 2, R.sand[2]).set(1, 1, R.sand[3]).set(2, 2, R.sand[1]).set(3, 1, R.sand[1]);
  return s;
}
function tropfen() {
  const s = new Sprite(4, 6);
  s.set(1, 0, GLASS[3]).rect(1, 1, 2, 3, GLASS[3]).rect(1, 4, 2, 1, GLASS[2]).set(1, 1, 'eyeHi');
  s.set(2, 3, GLASS[1]);
  return s;
}

// ---------------------------------------------------------------- Salto (Schlüsselrampen, umgefärbt)
// rampFrom aus plan/04 §3.3: Schatten zu SHADE #5a3f78 (0,45 / 0,22), Licht zu #fff4e0 (0,30 / 0,62).
function mixHex(a, b, t) {
  const A = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), B = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function rampFrom(base) {
  return [mixHex(base, '#5a3f78', 0.45), mixHex(base, '#5a3f78', 0.22), base, mixHex(base, '#fff4e0', 0.30), mixHex(base, '#fff4e0', 0.62)];
}
const KEY = {
  skin: rampFrom('#f6d0b1'), hair: rampFrom('#8a4b2a'), cloth1: rampFrom('#c040b8'), cloth2: rampFrom('#40b8c0'),
  eye: '#3b2a2b', cheek: '#f7a3a3', mouth: '#a3443e',
};
/** Pixelgenaue Drehung um 90° im Uhrzeigersinn (quadratisch, verlustfrei). */
function rotCW(sp, k) {
  let cur = sp;
  for (let i = 0; i < k; i++) {
    const n = new Sprite(cur.w, cur.h);
    for (let y = 0; y < cur.h; y++) for (let x = 0; x < cur.w; x++) n.px[x * n.w + (n.w - 1 - y)] = cur.get(x, y);
    cur = n;
  }
  return cur;
}
function salto(ph) {
  const N = 40, out = new Sprite(N, N);
  // Phase 0: aufrecht eingerollt (Blick rechts), Kopf oben, Knie vorn, Füße unten; danach je 90° weiter.
  const layer = (draw, ramp, shade = true) => {
    const p = rotCW((() => { const q = new Sprite(N, N); draw(q); return q; })(), ph);
    if (shade) p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });
    p.outline(ramp[0]);
    out.blit(p);
    return p;
  };
  layer((q) => q.circle(19.5, 21.5, 8.2, KEY.cloth1[2]), KEY.cloth1);                       // Rumpf (Kugel)
  layer((q) => { q.rrect(21, 22, 9, 7, KEY.cloth2[2], 2); q.rect(17, 27, 9, 4, KEY.cloth2[2]); }, KEY.cloth2);  // Beine
  layer((q) => q.rrect(15, 30, 10, 3, KEY.cloth2[0], 1), KEY.cloth2, false);                 // Schuhe
  layer((q) => q.circle(24.5, 23.5, 2.2, KEY.skin[2]), KEY.skin);                            // Hand am Knie
  // Kopf mit Haaren und Gesicht
  const head = new Sprite(N, N);
  head.circle(20, 8.5, 6.6, KEY.skin[2]);
  head.shadeShape(KEY.skin[2], KEY.skin, { depth: 1, highlight: 1 });
  head.ellipse(18.5, 5, 6.6, 3.6, KEY.hair[2]);
  head.rect(13, 5, 4, 6, KEY.hair[2]);
  head.shadeShape(KEY.hair[2], KEY.hair, { depth: 1, highlight: 1 });
  head.rect(22, 9, 2, 3, KEY.eye).rect(17, 9, 2, 3, KEY.eye);
  head.rect(20, 12, 3, 1, KEY.mouth);
  head.rect(24, 12, 2, 1, KEY.cheek).rect(15, 12, 2, 1, KEY.cheek);
  const hr = rotCW(head, ph);
  hr.outline(KEY.skin[0]);
  eyeHighlights(hr, KEY.eye);
  out.blit(hr);
  return out;
}

// ---------------------------------------------------------------- Blätter schreiben
const sheet = new Sheet('spielplatz');
const P = 'spielplatz:';
sheet.add(P + 'rutsche', rutsche(), { pivot: { x: 0, y: 65 } });
for (let n = 0; n < 4; n++) sheet.add(`${P}rutsche.ball.${n}`, ball(n), { tag: P + 'rutsche.ball', duration: 90, pivot: { x: 1, y: 9 } });
sheet.add(P + 'wippe', wippe(0.7), { pivot: { x: 0, y: 29 } });
[-1, -1 / 3, 1 / 3, 1].forEach((t, n) => sheet.add(`${P}wippe.neigung.${n}`, wippe(t), { tag: P + 'wippe.neigung', duration: 150, pivot: { x: 0, y: 29 } }));
for (let n = 0; n < 2; n++) sheet.add(`${P}wippe.vogel.${n}`, vogel(n), { tag: P + 'wippe.vogel', duration: 500, pivot: { x: 8, y: 14 } });
sheet.add(P + 'karussell', karussell(0), { pivot: { x: 0, y: 23 } });
for (let n = 0; n < 6; n++) sheet.add(`${P}karussell.dreh.${n}`, karussell(n), { tag: P + 'karussell.dreh', duration: 120, pivot: { x: 0, y: 23 } });
sheet.add(P + 'klettergeruest', kletter(-1), { pivot: { x: 0, y: 86 } });
for (let n = 0; n < 3; n++) sheet.add(`${P}klettergeruest.weht.${n}`, kletter(n), { tag: P + 'klettergeruest.weht', duration: 220, pivot: { x: 0, y: 86 } });
sheet.add(P + 'trampolin', trampolin(0), { pivot: { x: 0, y: 41 } });
sheet.add(P + 'trampolin.leicht', trampolin(1), { pivot: { x: 0, y: 41 } });
sheet.add(P + 'trampolin.tief', trampolin(2), { pivot: { x: 0, y: 41 } });
sheet.add(P + 'ententeich', teich(false), { pivot: { x: 0, y: 35 } });
sheet.add(P + 'ententeich.winter', teich(true), { pivot: { x: 0, y: 35 } });
sheet.add(P + 'ententeich.ente', ente(), { pivot: { x: 12, y: 14 } });
sheet.add(P + 'ententeich.kueken', kueken(), { pivot: { x: 6, y: 9 } });
const EP = { pivot: { x: 0, y: EW.H } };
sheet.add(P + 'eiswagen', eiswagen(0, 0), EP);
sheet.add(P + 'eiswagen.leer', eiswagen(null, null), EP);
[-1, 0, 1].forEach((sw, n) => { const s = eisCanvas(); eisGlocke(s, sw); sheet.add(`${P}eiswagen.glocke.${n}`, s, EP); });
EIS.forEach(([name, ramp]) => { const s = eisCanvas(); eisSchild(s, ramp); sheet.add(`${P}eiswagen.sorte.${name}`, s, EP); });
sheet.add(P + 'parkbank', bank(), { pivot: { x: 0, y: 21 } });
sheet.add(P + 'laterne', laterne('aus'), { pivot: { x: 0, y: 63 } });
sheet.add(P + 'laterne.an', laterne('an'), { pivot: { x: 0, y: 63 } });
sheet.add(P + 'laterne.nacht', laterne('nacht'), { pivot: { x: 0, y: 63 } });
sheet.add(P + 'parktor', tor(BILD_HAUS, false), { pivot: { x: 0, y: 63 } });
sheet.add(P + 'parktor.offen', tor(BILD_HAUS, true), { pivot: { x: 0, y: 63 } });
sheet.add(P + 'gartentor', tor(BILD_RUTSCHE, false), { pivot: { x: 0, y: 63 } });
sheet.add(P + 'gartentor.offen', tor(BILD_RUTSCHE, true), { pivot: { x: 0, y: 63 } });
for (const [name, ramp] of EIS) sheet.add(`item.${P}eis_${name}`, eis(ramp), { pivot: { x: 5, y: 13 } });
sheet.add(`icon.${P}fangen`, iconFangen());
sheet.add(`icon.${P}eis`, iconEis());
sheet.add(`p.${P}krume`, krume(), { pivot: { x: 1, y: 1 } });
sheet.add(`p.${P}tropfen`, tropfen(), { pivot: { x: 1, y: 1 } });

const figur = new Sheet('spielplatz-figur');
for (let n = 0; n < 4; n++) figur.add(`pose.${P}salto.${n}`, salto(n), { tag: `pose.${P}salto`, duration: 300, pivot: { x: 19, y: 37 } });

const dir = artDir(import.meta.url);
sheet.write(dir);
figur.write(dir);
if (process.argv.includes('--vorschau')) {
  // Prüfbögen nach Größe gruppiert (Tag + Nacht nebeneinander), nie nach art/
  const all = [...sheet.items, ...figur.items];
  const pick = (re) => all.filter((i) => re.test(i.name)).map((i) => i.sprite);
  const out = (n) => join(tmpdir(), 'puppenstube-pixel', `spielplatz-${n}.png`);
  console.log(contactSheet(out('gross'), pick(/(rutsche|klettergeruest|laterne|tor)(\.(weht|an|nacht|offen)(\.\d)?)?$/), { scale: 4, cols: 8, night: true }));
  console.log(contactSheet(out('breit'), pick(/(wippe(\.neigung\.\d)?|karussell(\.dreh\.\d)?|trampolin(\..*)?|parkbank)$/), { scale: 4, cols: 6, night: true }));
  console.log(contactSheet(out('teich'), pick(/ententeich(\.winter)?$/), { scale: 4, cols: 2, night: true }));
  console.log(contactSheet(out('eiswagen'), pick(/eiswagen/), { scale: 4, cols: 6, night: true }));
  console.log(contactSheet(out('klein'), pick(/(ball|vogel|\.ente$|kueken|item|icon|^p\.)/), { scale: 8, cols: 10, night: true }));
  console.log(contactSheet(out('salto'), pick(/salto/), { scale: 8, cols: 8, night: true }));
}
