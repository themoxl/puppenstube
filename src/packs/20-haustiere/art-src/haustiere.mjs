// HD-Grafik des Packs „Pfoten & Flossen“ (haustiere), plan/04 H2 Teil 1 (nur Grafik, kein Einbau).
// Start: node src/packs/20-haustiere/art-src/haustiere.mjs [--vorschau]
//   -> ../art/haustiere.png/.json (Möbel, Item, Symbole, Partikel; wird nicht umgefärbt)
//   -> ../art/tiere.png/.json     (Tierarten Hund und Hase; Fell in der Schlüsselrampe KEY.fur, wird umgefärbt)
//
// Bestand (src/packs/20-haustiere.js) -> Frame-Namen (plan/04 §2.3, §6.4). Alle Typen nach rechts, Anker unten links,
// solange kein Pivot genannt ist (Pivot = Sprite-Pixel, das auf (x, y+h) des Typs bzw. den Fußpunkt fällt).
//
// Blatt haustiere
//   haustiere:hundekorb                    Typ 18×10, drawKorb: keine Zustände (state.welpe wird nicht gezeichnet)
//   haustiere:napf.leer|.halb|.voll        Typ 10×10, drawNapf: s.futter ≤ 0,05 | ≤ 0,5 | > 0,5
//   haustiere:hundehuette                  Typ 22×20, drawHuette; s.open > 0 zeigt den Hund in der Tür: dafür
//                                          liegt die umzufärbende Auflage tier.haustiere:hund.huette im Blatt tiere
//   haustiere:kratzbaum                    Typ 14×36, drawKratz ohne s.wiggle
//   haustiere:kratzbaum.wackeln.0-7        s.wiggle > 0: Kugel am Faden schwingt (heute sin(S.time·8)·2 px), Tag
//                                          'haustiere:kratzbaum.wackeln', 8 × 100 ms ≈ eine Periode
//   haustiere:hasenstall[.offen][.moehre]  Typ 26×16, drawStall: s.open > 0 (Ohren hoch), s.moehre > 0 (Möhre);
//     haustiere:hasenstall.offen.moehre    Dach steht 1 logischen px über: 56×32, Pivot (2, 32)
//   haustiere:aquarium.tag.0-1             Typ 22×16, drawAqua bei Tag: Pflanzen wiegen (floor(S.time·1,2) % 2),
//                                          Tag 'haustiere:aquarium.tag', 2 × 833 ms. Ohne Fische (die rechnet der Code)
//   haustiere:aquarium.nacht.0-1           night = true: Nachtwasser mit Leuchtpünktchen, Tag 'haustiere:aquarium.nacht'
//   haustiere:aquarium.fisch.0-4           ein Fisch (heute 4×2 logisch, FISCHE[i]), nach rechts, Pivot (2, 0) = (fxp, fy);
//                                          Position, Richtung, Futterkrümel und Blasen bleiben Code (R2/A.spr)
//   haustiere:hundewanne                   Typ 20×10, drawWanne ohne Schaum; Griffe 1 px außen: 44×22, Pivot (2, 22)
//   haustiere:hundewanne.schaum.0-1        s.schaum > 0: Schaumberge (heute floor(S.time·2) % 2), 500 ms, Pivot (2, 22)
//   haustiere:hundewanne.vorn.0-1          Render-Haken 'haustiere:vorne': Vorderwand + Schaum über dem badenden Hund
//                                          (nur der Kopf schaut heraus), 500 ms, Pivot (2, 22)
//   haustiere:ball                         Typ 10×10, drawBall (o._hoch = Versatz im Code)
//   haustiere:wollknaeuel                  Typ 10×10, drawWolle liegend
//   haustiere:wollknaeuel.rollt.0-1        o._roll > 0: Streifen wandern (floor(S.time·6) % 2), Faden 6 px hinter dem
//                                          Knäuel (gezeichnet für _rollDir > 0; < 0 spiegeln), 44×20, Pivot (12, 20), 167 ms
//   item.haustiere:ball                    items['haustiere:ball'].draw: ballBild(x−3, y−4), Pivot = Griff (6, 8)
//   tier.haustiere:hund.blase              drawHund bei satt < 30: Wunschblase mit Napf (03 §2.7), 18×18, linke untere
//                                          Ecke = logisch (pet.x + 2, pet.y − 17)
//   p.haustiere:knochen                    Partikel 5×3 logisch, Pivot (4, 2) = (x, y) des Partikels
//   p.haustiere:futter                     Partikel 1×1 logisch -> 3×3 Krümel, Pivot (1, 1)
//   p.haustiere:tropfen                    Partikel 1×2 logisch -> 3×5 Tropfen, Pivot (1, 1)
//   icon.haustiere:leckerli|ballsym|leine  Symbole 7×7 -> 14×14
//
// Blatt tiere (alle Frames nach rechts schauend; für dir < 0 spiegelt die Laufzeit um den Pivot)
//   Hund (species 'haustiere:hund', drawHund, 14×11): 48×42, Pivot (24, 40) = Fußpunkt (pet.x, pet.y), Frame
//   symmetrisch um den Pivot, damit Spiegeln ihn nicht verschiebt.
//   tier.haustiere:hund.steht.0-1          stehen, Schwanz wedelt (floor(anim·8) % 2), 125 ms
//   tier.haustiere:hund.froh.0-1           h.freudeBis/h.hol: Zunge, schneller wedeln (anim·14), 70 ms
//   tier.haustiere:hund.lauf.0-3           mode walk/follow: Beine im Wechsel (heute 2 Phasen), 100 ms; Rumpf ruht,
//                                          damit die Muster-Auflagen auf jeden Frame passen
//   tier.haustiere:hund.gehalten.0-1       mode held/fall: Beine hängen (lh 4), 125 ms
//   tier.haustiere:hund.frisst.0-1         h.essenBis: Kopf unten vorn am Napf, nickt, 200 ms
//   tier.haustiere:hund.sitz.0-1           Kunststück 0 (Sitz), Zunge, wedelt, 125 ms
//   tier.haustiere:hund.pfote.0-1          Kunststück 1 (Pfote geben), 125 ms
//   tier.haustiere:hund.rolle.0-1          Kunststück 2 (Rolle, auf dem Rücken, Beine zappeln floor(anim·4) % 2), 250 ms
//   tier.haustiere:hund.maennchen.0-1      Kunststück 3 (Männchen), Vorderpfoten wippen, 200 ms
//   tier.haustiere:hund.schlaf             mode sleep: eingerollt, Augen zu
//   tier.haustiere:hund.muster<1-3>.<k>    look.muster 1 Flecken, 2 weißer Bauch, 3 Sattel als Auflage über dem Frame;
//                                          k = steht (steht/froh/lauf/gehalten/frisst), sitz (sitz/pfote), schlaf,
//                                          maennchen (nur Muster 2: Bauch weiß). Rolle zeigt heute kein Muster.
//   tier.haustiere:hund.huette             Auflage zu haustiere:hundehuette bei s.open > 0: Hundekopf in der Tür,
//                                          gleiche Größe 44×40 und Anker wie die Hütte
//   Schütteln (h.schuettelBis) bleibt ein Versatz ±1 px im Code; die Leine bleibt Code (Render-Haken).
//   Hase (species 'haustiere:hase', drawHase, 10×9): 40×32, Pivot (20, 32), symmetrisch um den Pivot.
//   tier.haustiere:hase.sitzt              stehen/sitzen (Ohren 3)
//   tier.haustiere:hase.ohren              h.ohrenBis: Ohren hoch (5)
//   tier.haustiere:hase.hoppel.0-1         mode walk/follow: Hopser (heute y − 2 jede zweite 0,3 s), 300 ms
//   tier.haustiere:hase.mampf.0-1          h.mampfBis: Möhre im Maul, Nase wackelt (floor(S.time·6) % 2), 167 ms
//   tier.haustiere:hase.mampf-ohren.0-1    beides zugleich (Möhre geben: mampfBis und ohrenBis), 167 ms
//   tier.haustiere:hase.schlaf             mode sleep: Ohren angelegt, Augen zu
//
// Fell: KEY.fur aus plan/04 §3.3 = rampFrom('#c8a040') mit den Faktoren aus §3.1 (Schatten zu SHADE #5a3f78
// 0,45/0,22, Licht zu #fff4e0 0,30/0,62) = #977459 #b08b4c #c8a040 #d9b970 #ead4a3. Diese fünf Töne kommen nur
// im Blatt tiere und nur im Fell vor. Außenkontur der Tiere ink (§3.2), Innenkonturen (Ohr) KEY.fur[0].
// Keine Posen, charLayers, looks, faces, Orte in diesem Pack. Kein Bodenschatten im Bild (nur Alpha 0/255).
import { Sprite, RAMPS, PAL, hd, mix, resolve } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// ---------------------------------------------------------------- Blatt mit Doppelpunkt-Namen
// plan/04 §2.3: Frame-Namen tragen die Typ-Id samt Präfix ('haustiere:napf.voll'). SheetBuilder.add (hd/basis)
// lässt ':' noch nicht zu: mit Platzhalter prüfen, danach den echten Namen (und Tag) eintragen.
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    const ers = (n) => (n ? n.replace(/:/g, '__') : n);
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(ers(name), sprite, { ...opts, tag: ers(opts.tag) || null });
    const it = this.items[this.items.length - 1];
    it.name = name;
    if (opts.tag) it.tag = opts.tag;
    return this;
  }
}

// ---------------------------------------------------------------- Farben
const SHADE = '#5a3f78', LICHT = '#fff4e0';
/** rampFrom aus plan/04 §3.1 (so rechnet auch PS.Sprites.ramp). */
function rampFrom(base) {
  return [mix(base, SHADE, 0.45), mix(base, SHADE, 0.22), resolve(base), mix(base, LICHT, 0.30), mix(base, LICHT, 0.62)];
}
const FUR = rampFrom('#c8a040');               // KEY.fur
const [F0, F1, F2, F3, F4] = FUR;
const INK = 'ink';
const RED = RAMPS.red, WOOD = RAMPS.wood, WAL = RAMPS.walnut, BIR = RAMPS.birch, ROOF = RAMPS.roof;
const STEEL = RAMPS.steel, LIL = RAMPS.lilac, PINK = RAMPS.pink, CREAM = RAMPS.cream, SAND = RAMPS.sand;
const WATER = RAMPS.water, LEAF = RAMPS.leaf, ORA = RAMPS.orange, GLASS = RAMPS.glass, NIGHT = RAMPS.night;

const args = process.argv.slice(2);
const vorschau = args.includes('--vorschau');

// ---------------------------------------------------------------- kleine Helfer
/** 2-px-Strich entlang einer quadratischen Bézierkurve (Schwanz, Faden). */
function strich(p, pts, col, { w = 2, tip = null, tipN = 2 } = {}) {
  const [[x0, y0], [x1, y1], [x2, y2]] = pts.length === 3 ? pts : [pts[0], [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], pts[1]];
  const steps = 30;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    const x = u * u * x0 + 2 * u * t * x1 + t * t * x2;
    const y = u * u * y0 + 2 * u * t * y1 + t * t * y2;
    const c = tip && i > steps - tipN * 4 ? tip : col;
    p.rect(Math.round(x - (w - 1) / 2), Math.round(y - (w - 1) / 2), w, w, c);
  }
  return p;
}

/** Freundliches Auge 2×2 mit Glanz oben in Blickrichtung (rechts). */
function auge(s, x, y) {
  s.rect(x, y, 2, 2, 'eye');
  s.set(x + 1, y, 'eyeHi');
}

/** Geschlossenes Auge (Schlaf): kleiner Bogen. */
function augeZu(s, x, y) {
  s.set(x, y, INK).set(x + 1, y + 1, INK).set(x + 2, y + 1, INK).set(x + 3, y, INK);
}

// ================================================================ Tiere: Hund
const DW = 48, DH = 42, DPIV = { x: 24, y: 40 };

/** Ein Bein (2 px) von (x, y0) bis zur Pfote bei y1; dx schiebt die Pfote (schräg); far = abgewandt (Schatten). */
function bein(p, x, y0, y1, { far = false, dx = 0 } = {}) {
  const n = Math.max(1, y1 - y0);
  for (let y = y0; y <= y1; y++) {
    const xx = x + Math.round((dx * (y - y0)) / n);
    p.rect(xx, y, 2, 1, far ? F1 : F2);
    if (!far) p.set(xx, y, F3);
  }
  const fx = x + dx;
  p.rect(fx, y1 - 1, 3, 2, far ? F1 : F2);   // Pfote nach vorn
  if (!far) p.set(fx, y1 - 1, F3).set(fx + 1, y1 - 1, F3);
}

/**
 * Hundekopf im Profil nach rechts. (ox, oy) = Versatz gegenüber dem stehenden Hund (Schädelmitte 33/18).
 * Zeichnet nur die Fläche (F2) in p; Details kommen danach mit kopfDetails().
 */
function kopfFlaeche(p, ox = 0, oy = 0) {
  p.ellipse(33 + ox, 18 + oy, 5, 4.5, F2);            // Schädel
  p.rrect(36 + ox, 18 + oy, 7, 5, F2, 2);             // Schnauze
  p.rect(34 + ox, 21 + oy, 4, 2, F2);                 // Backe
}
function kopfLicht(p, ox = 0, oy = 0) {
  p.set(31 + ox, 14 + oy, F4).set(32 + ox, 14 + oy, F4);   // Glanz auf dem Schädel
  p.rect(38 + ox, 18 + oy, 3, 1, F3);                      // Licht auf dem Nasenrücken
  p.rect(38 + ox, 21 + oy, 4, 1, F3);                      // helle Schnauze unten
}
/** Ohr (Schlappohr) als eigenes Teil mit Innenkontur F0. */
function ohr(s, ox = 0, oy = 0, { flip = 0 } = {}) {
  s.part((p) => {
    p.rrect(29 + ox, 14 + oy + flip, 4, 8, F1, 1);
    p.set(29 + ox, 15 + oy + flip, F2).set(29 + ox, 16 + oy + flip, F2);
    p.set(31 + ox, 21 + oy + flip, F0).set(32 + ox, 20 + oy + flip, F0);
  }, F0);
}
function gesicht(s, ox = 0, oy = 0, { zu = false, zunge = false } = {}) {
  if (zu) augeZu(s, 34 + ox, 17 + oy);
  else auge(s, 35 + ox, 16 + oy);
  s.rect(41 + ox, 17 + oy, 2, 2, INK).set(41 + ox, 17 + oy, 'charcoal4');   // Nase mit Glanz
  s.set(40 + ox, 21 + oy, F0).set(41 + ox, 21 + oy, F0);                    // Maul
  s.set(36 + ox, 20 + oy, 'cheek').set(37 + ox, 20 + oy, 'cheek');          // Bäckchen
  if (zunge) {
    s.rect(39 + ox, 23 + oy, 2, 2, 'pink2').set(40 + ox, 24 + oy, 'pink1').set(39 + ox, 23 + oy, 'pink3');
    s.set(38 + ox, 23 + oy, INK).set(41 + ox, 23 + oy, INK).set(38 + ox, 24 + oy, INK).set(41 + ox, 24 + oy, INK);
    s.rect(39 + ox, 25 + oy, 2, 1, INK);
  }
}
/** Halsband mit goldener Marke. */
function halsband(s, x, y) {
  s.rect(x, y, 2, 5, 'red2').set(x + 1, y + 1, 'red1').set(x + 1, y + 2, 'red1').set(x, y, 'red3');
  s.rect(x + 1, y + 4, 2, 2, 'gold2').set(x + 1, y + 4, 'gold4');
}
/** Schwanz hinter dem Körper: wag 0 = hoch, 1 = schräg nach hinten. */
function schwanz(s, ansatz, wag, { tief = 0 } = {}) {
  const [ax, ay] = ansatz;
  const spitze = wag ? [ax - 8, ay - 4 + tief] : [ax - 4, ay - 9 + tief];
  const mitte = wag ? [ax - 5, ay - 1] : [ax - 3, ay - 4];
  s.part((p) => strich(p, [[ax, ay], mitte, spitze], F2, { tip: F3, tipN: 1 }), INK);
}

/** Stehender Hund: Rumpf, Kopf, Beine (beine = [{x, lift, dx}] je Bein), bob = Körper ±px. */
function hundStehend({ wag = 0, zunge = false, legs = null, bob = 0, kopf = [0, 0], lang = 0, schwanzTief = 0 } = {}) {
  const s = new Sprite(DW, DH);
  schwanz(s, [14, 26 + bob], wag, { tief: schwanzTief });
  const L = legs || [{ x: 13 }, { x: 18, far: true }, { x: 27, far: true }, { x: 32 }];
  s.part((p) => {
    p.rrect(13, 23 + bob, 21, 9, F2, 3);              // Rumpf
    p.rect(26, 22 + bob, 6, 2, F2);                   // Brust/Hals
    kopfFlaeche(p, kopf[0], kopf[1] + bob);
    p.shadeShape(F2, FUR, { depth: 1, highlight: 1 });
    kopfLicht(p, kopf[0], kopf[1] + bob);
    p.rect(17, 24 + bob, 7, 1, F3).set(16, 24 + bob, F4);   // Rückenlicht
    p.rect(16, 30 + bob, 12, 1, F1);                        // Bauch im Schatten
    for (const l of L.filter((q) => q.far)) bein(p, l.x + (l.dx0 || 0), 30 + bob, 38 - (l.lift || 0) + lang, l);
    for (const l of L.filter((q) => !q.far)) bein(p, l.x + (l.dx0 || 0), 30 + bob, 38 - (l.lift || 0) + lang, l);
  }, INK);
  ohr(s, kopf[0], kopf[1] + bob, { flip: wag && !zunge ? 0 : 0 });
  gesicht(s, kopf[0], kopf[1] + bob, { zunge });
  halsband(s, 28 + Math.max(0, kopf[0] >> 1), 22 + bob);
  return s;
}

function hundSitzend({ wag = 0, pfote = false } = {}) {
  const s = new Sprite(DW, DH);
  schwanz(s, [13, 33], wag, { tief: 3 });
  const K = [0, -4];
  s.part((p) => {
    p.ellipse(18, 31, 6.5, 7, F2);                    // Hinterteil
    p.rrect(18, 19, 15, 13, F2, 4);                   // Brust
    kopfFlaeche(p, K[0], K[1]);
    p.shadeShape(F2, FUR, { depth: 1, highlight: 1 });
    kopfLicht(p, K[0], K[1]);
    p.rect(14, 26, 4, 1, F3).set(13, 27, F3).set(15, 25, F4);
    p.rrect(14, 35, 9, 4, F2, 1).rect(14, 35, 8, 1, F3).rect(15, 38, 7, 1, F1);   // Hinterpfote
    bein(p, 26, 28, 38, { far: true });
    if (pfote) {                                       // Pfote geben: Vorderbein waagrecht nach vorn
      p.rect(30, 26, 7, 2, F2).rect(30, 26, 7, 1, F3);
      p.rect(36, 25, 3, 3, F2).set(36, 25, F3).set(37, 25, F4).set(38, 27, F1);
    } else bein(p, 31, 28, 38);
  }, INK);
  ohr(s, K[0], K[1]);
  gesicht(s, K[0], K[1], { zunge: true });
  halsband(s, 28, 18);
  return s;
}

function hundMaennchen(n) {
  const s = new Sprite(DW, DH);
  s.part((p) => strich(p, [[22, 35], [16, 38], [12, 35]], F2, { tip: F3, tipN: 1 }), INK);   // Schwanz am Boden
  const K = [-6, -8];
  const b = n ? 1 : 0;
  s.part((p) => {
    p.ellipse(25, 26, 5.5, 9, F2);                    // Rumpf aufrecht
    p.rect(23, 16, 6, 4, F2);                         // Hals
    kopfFlaeche(p, K[0], K[1]);
    p.shadeShape(F2, FUR, { depth: 1, highlight: 1 });
    kopfLicht(p, K[0], K[1]);
    p.ellipse(27, 27, 2, 4, F3);                      // heller Bauch
    p.rect(21, 20, 1, 6, F3);
    bein(p, 21, 33, 38, { far: true });
    bein(p, 26, 33, 38);
    // Vorderpfoten angewinkelt vor der Brust
    p.rect(29, 20 + b, 4, 2, F2).set(29, 20 + b, F3).set(32, 21 + b, F1);
    p.rect(29, 24 - b, 4, 2, F1).set(32, 25 - b, F0);
  }, INK);
  ohr(s, K[0], K[1]);
  gesicht(s, K[0], K[1], { zunge: true });
  halsband(s, 23, 15);
  return s;
}

function hundRolle(n) {
  const s = new Sprite(DW, DH);
  s.part((p) => strich(p, [[13, 34], [9, 35], [6, 32]], F2, { tip: F3, tipN: 1 }), INK);   // Schwanz
  s.part((p) => {
    // Beine in der Luft (zappeln: äußere Beine im Wechsel)
    const hoch = [n ? 2 : 0, 0, 0, n ? 0 : 2];
    [15, 20, 26, 31].forEach((x, i) => {
      const y0 = 22 + hoch[i];
      p.rect(x, y0, 2, 9 - hoch[i], i % 3 ? F1 : F2);
      p.rect(x - (i < 2 ? 1 : 0), y0, 3, 2, F3);      // Pfoten oben
    });
    p.ellipse(23, 33, 11, 5, F2);                     // Rumpf liegend
    p.shadeShape(F2, FUR, { depth: 1, highlight: 1 });
    p.ellipse(23, 30.5, 7, 2, 'cream3');              // Bauch nach oben
    p.rect(17, 32, 12, 1, 'cream1');
    p.ellipse(37, 33, 5, 4.5, F2);                    // Kopf, auf dem Rücken liegend
    p.rrect(39, 33, 6, 5, F2, 2);                     // Schnauze
    p.set(36, 29, F4).set(37, 29, F4);
  }, INK);
  s.part((p) => p.rrect(32, 35, 4, 5, F1, 1), F0);   // Ohr hängt zum Boden
  auge(s, 38, 31);
  s.set(36, 32, 'cheek').set(37, 33, 'cheek');
  s.rect(43, 34, 2, 2, INK).set(43, 34, 'charcoal4');
  // Zunge zur Seite
  s.rect(40, 38, 2, 2, 'pink2').set(41, 39, 'pink1').set(39, 38, INK).set(42, 38, INK).rect(40, 40, 2, 1, INK).set(39, 39, INK).set(42, 39, INK);
  return s;
}

function hundSchlaf() {
  const s = new Sprite(DW, DH);
  s.part((p) => strich(p, [[12, 35], [6, 36], [9, 38]], F2, { tip: F3, tipN: 1 }), INK);
  s.part((p) => {
    p.rrect(11, 27, 24, 12, F2, 5);                   // eingerollter Körper
    p.ellipse(34, 30.5, 5.5, 4.5, F2);                // Kopf auf den Pfoten
    p.rrect(37, 31, 7, 5, F2, 2);                     // Schnauze
    p.shadeShape(F2, FUR, { depth: 1, highlight: 1 });
    p.rect(15, 28, 11, 1, F3).set(14, 28, F4);
    p.rrect(30, 36, 13, 3, F3, 1).rect(31, 38, 11, 1, F2);   // Vorderpfoten
    p.set(32, 27, F4).set(33, 27, F4);
  }, INK);
  s.part((p) => p.rrect(28, 27, 4, 8, F1, 1).set(28, 28, F2), F0);   // Ohr
  augeZu(s, 34, 30);
  s.rect(43, 31, 2, 2, INK).set(43, 31, 'charcoal4');
  s.set(37, 33, 'cheek').set(38, 33, 'cheek');
  return s;
}

/** Muster-Auflagen (look.muster): nur die Musterpixel, an derselben Stelle wie im Grund-Frame. */
function muster(m, koerper) {
  const s = new Sprite(DW, DH);
  if (koerper === 'steht') {
    if (m === 1) { s.rrect(15, 25, 5, 4, F1, 1).set(15, 25, F0).rect(23, 27, 3, 2, F1).set(16, 25, F1); }
    if (m === 2) { s.rect(18, 29, 9, 2, 'cream3').rect(19, 30, 7, 1, 'cream2'); }
    if (m === 3) { s.rect(15, 24, 12, 2, F1).rect(17, 24, 8, 1, F0); }
  } else if (koerper === 'sitz') {
    if (m === 1) { s.rrect(13, 27, 5, 4, F1, 1).rect(21, 23, 3, 2, F1); }
    if (m === 2) { s.ellipse(28.5, 26, 1.5, 3.5, 'cream3').rect(29, 26, 1, 3, 'cream2'); }
    if (m === 3) { s.rect(19, 20, 10, 2, F1).rect(15, 24, 3, 2, F1).rect(20, 20, 7, 1, F0); }
  } else if (koerper === 'schlaf') {
    if (m === 1) { s.rrect(14, 31, 5, 4, F1, 1).rect(23, 32, 3, 2, F1); }
    if (m === 2) { s.rrect(17, 36, 12, 2, 'cream3', 1).rect(18, 37, 10, 1, 'cream2'); }
    if (m === 3) { s.rect(14, 30, 14, 2, F1).rect(16, 30, 10, 1, F0); }
  } else if (koerper === 'maennchen') {
    if (m === 2) { s.ellipse(27, 27, 2, 4, 'cream3').rect(28, 29, 1, 3, 'cream2'); }
  }
  return s;
}

/** Hund schaut aus der Hundehütte (von vorn), Auflage 44×40 wie die Hütte. */
function hundInHuette() {
  const s = hd(22, 20);
  s.part((p) => {
    p.ellipse(22, 31.5, 5.5, 5, F2);
    p.shadeShape(F2, FUR, { depth: 1, highlight: 1 });
    p.ellipse(22, 34.5, 3, 2, F3);                    // helle Schnauze
    p.set(20, 27, F4).set(21, 27, F4);
  }, INK);
  for (const x of [14, 27]) s.part((p) => p.rrect(x, 27, 3, 8, F1, 1).set(x + 1, 28, F2), F0);   // Schlappohren
  auge(s, 18, 30); auge(s, 24, 30);
  s.rect(21, 33, 2, 2, INK).set(21, 33, 'charcoal4');
  s.set(20, 36, F0).set(21, 37, F0).set(22, 37, F0).set(23, 36, F0);   // Lächeln
  s.set(17, 33, 'cheek').set(26, 33, 'cheek');
  return s;
}

// ================================================================ Tiere: Hase
const HW = 40, HH = 32, HPIV = { x: 20, y: 32 };

function haseOhren(s, lang, dy = 0) {
  const top = 8 - lang + dy, fuss = 19 + dy;          // Ohrspitze, Ohransatz im Kopf
  s.part((p) => p.rrect(27, top + 3, 3, fuss - top - 3, F1, 1), INK);   // hinteres Ohr
  s.part((p) => {
    p.rrect(23, top, 3, fuss - top, F2, 1);
    p.rect(24, top + 2, 1, fuss - top - 6, 'pink3');
    p.set(23, top + 1, F3);
  }, INK);
}

function hase({ ohrenHoch = false, dy = 0, sprung = false, mampf = -1 } = {}) {
  const s = new Sprite(HW, HH);
  haseOhren(s, ohrenHoch ? 4 : 0, dy);
  s.part((p) => {
    p.ellipse(17.5, 24.5 + dy, 7, 5, F2);            // Körper
    p.ellipse(26.5, 20.5 + dy, 4, 3.5, F2);          // Kopf
    p.rect(22, 21 + dy, 4, 4, F2);
    p.shadeShape(F2, FUR, { depth: 1, highlight: 1 });
    p.rect(14, 28 + dy, 8, 1, F3);                    // heller Bauch
    p.set(14, 21 + dy, F4).set(15, 21 + dy, F4).set(25, 17 + dy, F4);
    if (sprung) {
      strich(p, [[13, 26 + dy], [9, 29 + dy], [5, 29 + dy]], F1);  // Hinterlauf gestreckt
      p.rect(26, 25 + dy, 3, 3, F2).set(26, 25 + dy, F3).set(28, 27 + dy, F1);
    } else {
      p.rrect(11, 28 + dy, 8, 3, F1, 1).rect(12, 28 + dy, 5, 1, F2);  // Hinterpfote
      p.rect(24, 27 + dy, 3, 4, F2).set(24, 27 + dy, F3).set(26, 30 + dy, F1);   // Vorderpfote
    }
    p.circle(9.5, 23.5 + dy, 2, 'cream3');           // Puschelschwanz
    p.set(10, 25 + dy, 'cream1').set(11, 24 + dy, 'cream1').set(9, 22 + dy, 'cream4');
  }, INK);
  auge(s, 28, 18 + dy);
  s.set(27, 22 + dy, 'cheek').set(28, 22 + dy, 'cheek');
  const nase = mampf === 1 ? F2 : 'pink2';
  s.set(31, 20 + dy, nase).set(31, 21 + dy, mampf === 1 ? F3 : 'pink1');
  if (mampf >= 0) {                                   // Möhre im Maul
    s.part((p) => {
      p.rect(31, 22 + dy, 6, 2, ORA[2]).rect(31, 23 + dy, 6, 1, ORA[1]).set(31, 22 + dy, ORA[3]);
      p.rect(37, 20 + dy, 2, 2, LEAF[2]).set(38, 19 + dy, LEAF[3]);
    }, 'auto');
  }
  return s;
}

function haseSchlaf() {
  const s = new Sprite(HW, HH);
  s.part((p) => {
    p.rrect(10, 22, 18, 9, F2, 4);                    // Fellkugel
    p.ellipse(27.5, 25.5, 4.5, 4, F2);                // Kopf vorn
    p.shadeShape(F2, FUR, { depth: 1, highlight: 1 });
    p.set(13, 22, F4).set(14, 22, F4).set(26, 22, F4);
    p.rect(25, 29, 5, 2, F3);                          // Pfötchen
    p.circle(8.5, 25, 2, 'cream3');
    p.set(9, 26, 'cream1').set(10, 25, 'cream1');
  }, INK);
  s.part((p) => {                                    // Ohren am Rücken angelegt
    strich(p, [[24, 22], [19, 20], [14, 21]], F2);
    p.rect(17, 20, 5, 1, 'pink3');
  }, INK);
  augeZu(s, 26, 25);
  s.set(31, 26, 'pink2');
  s.set(28, 28, 'cheek');
  return s;
}

// ================================================================ Möbel
/** Knochen-Form (w ≥ 6) in weiß; Umriss kommt vom Teil. */
function knochen(p, x, y, w, c = 'cream3', k = 'cream1') {
  p.rect(x + 1, y + 1, w - 2, 1, c);
  p.rect(x, y, 2, 1, c).rect(x, y + 2, 2, 1, c).rect(x + w - 2, y, 2, 1, c).rect(x + w - 2, y + 2, 2, 1, c);
  p.set(x + w - 1, y + 2, k).set(x + w - 3, y + 1, k);
}

function hundekorb() {
  const s = hd(18, 10);   // 36×20
  s.part((p) => {        // Rückwand des Korbs
    p.rrect(4, 2, 28, 8, RED[2], 3);
    p.shadeShape(RED[2], RED, { depth: 1, highlight: 1 });
    p.rect(8, 3, 20, 1, RED[3]).set(7, 3, RED[4]);
  }, RED);
  s.part((p) => {        // Kissen
    p.rrect(3, 7, 30, 7, ORA[4], 2);
    p.rect(4, 12, 28, 2, ORA[3]);
    p.dither(4, 11, 28, 1, ORA[3], { only: ORA[4] });
    p.set(5, 8, 'cream3').set(6, 8, 'cream3');
  }, ORA);
  s.part((p) => {        // Knochen-Muster auf dem Kissen
    knochen(p, 8, 8, 8, 'cream3', 'cream1');
    knochen(p, 20, 8, 8, 'cream3', 'cream1');
  }, null);
  s.part((p) => {        // Vorderwand
    p.rrect(1, 13, 34, 6, RED[2], 3);
    p.shadeShape(RED[2], RED, { depth: 1, highlight: 1 });
    p.rect(3, 13, 30, 1, RED[4]);
    p.pattern(4, 15, 28, 2, RED[1], { kind: 'stripes', step: 4, only: RED[2] });   // Flechtung
  }, RED);
  return s;
}

function napf(f) {
  const s = hd(10, 10);   // 20×20
  if (f > 0.05) {
    s.part((p) => {
      if (f > 0.5) p.ellipse(10, 8.5, 6, 3, WAL[3]);                 // Futterberg
      p.ellipse(10, 10, 7, 2, WAL[2]);
      p.pattern(4, 5, 13, 6, WAL[4], { kind: 'dots', step: 3, only: WAL[3] });
      p.pattern(4, 8, 13, 4, WAL[3], { kind: 'dots', step: 3, only: WAL[2] });
      if (f > 0.5) p.set(8, 6, WAL[4]);
    }, WAL);
  }
  s.part((p) => {
    p.poly([[1, 9], [19, 9], [17, 19], [3, 19]], RED[2]);              // Schale
    p.shadeShape(RED[2], RED, { depth: 1, highlight: 1 });
    p.rect(2, 9, 16, 1, RED[4]);                                        // Rand im Licht
    p.rect(2, 10, 16, 1, RED[3]);
    if (f <= 0.05) p.rect(4, 9, 12, 1, RED[1]);                         // leer: Innenseite sichtbar
    else if (f <= 0.5) p.rect(4, 9, 12, 1, WAL[2]);
  }, RED);
  s.part((p) => knochen(p, 7, 13, 7, 'cream3', 'cream1'), null);        // Knochen-Bild vorn
  return s;
}

function hundehuette() {
  const s = hd(22, 20);   // 44×40
  s.part((p) => {        // Wände aus Brettern
    p.rect(3, 14, 38, 25, WOOD[2]);
    p.shadeShape(WOOD[2], WOOD, { depth: 1, highlight: 1 });
    for (const y of [21, 27, 33]) p.rect(4, y, 36, 1, WOOD[1]).rect(4, y + 1, 36, 1, WOOD[3]);
    p.rect(4, 15, 36, 1, WOOD[3]);
  }, WOOD);
  s.part((p) => {        // Türbogen, dunkel
    p.rrect(15, 22, 14, 17, WAL[1], 5);
    p.rect(16, 23, 12, 3, WAL[0]).rect(15, 26, 2, 13, WAL[0]);
  }, WAL);
  s.part((p) => {        // Dach
    p.poly([[19, 1], [25, 1], [43, 14], [43, 17], [1, 17], [1, 14]], ROOF[2]);
    p.shadeShape(ROOF[2], ROOF, { depth: 1, highlight: 1 });
    for (let y = 6; y < 15; y += 4) p.pattern(1, y, 42, 1, ROOF[1], { kind: 'stripes', step: 6, only: ROOF[2] });
    p.rect(2, 15, 40, 2, ROOF[1]);                                      // Traufe
    p.rect(20, 2, 4, 1, ROOF[4]);
  }, ROOF);
  s.part((p) => knochen(p, 18, 18, 8, 'cream3', 'cream1'), null);     // Knochen-Schild über der Tür
  return s;
}

function kratzbaum(sw) {
  const s = hd(14, 36);   // 28×72
  const pfosten = (x, y, h) => s.part((p) => {
    p.rect(x, y, 6, h, BIR[2]);
    p.rect(x, y, 1, h, BIR[3]).rect(x + 5, y, 1, h, BIR[1]);
    for (let j = 2; j < h; j += 4) p.rect(x + 1, y + j, 4, 1, BIR[1]).set(x + 4, y + j + 1, BIR[1]);   // Seilwicklung
  }, BIR);
  const brett = (x, y, w) => s.part((p) => {
    p.rrect(x, y, w, 6, LIL[3], 1);
    p.shadeShape(LIL[3], LIL, { depth: 1, highlight: 1 });
    p.dither(x + 2, y + 1, w - 4, 1, LIL[4], { only: LIL[3] });        // Plüsch
  }, LIL);
  pfosten(4, 36, 30); pfosten(18, 36, 30); pfosten(12, 12, 20);
  brett(1, 66, 26);            // Fuß
  brett(1, 31, 26);            // Mitte
  brett(5, 6, 22);             // oben (hier sitzt die Katze)
  // Kugel am Faden unter dem oberen Brett
  const bx = 7 + sw, by = 21;
  s.part((p) => p.line(7, 12, bx, by - 3, STEEL[1]), null);
  s.part((p) => {
    p.shadeEllipse(bx, by, 3, 3, RED);
    p.set(bx - 1, by - 2, RED[4]);
  }, RED);
  return s;
}

function hasenstall(offen, moehre) {
  const s = new Sprite(56, 32);   // 26×16 + Dachüberstand 1 logisch je Seite, Pivot (2, 32)
  const X = 2;
  s.part((p) => {        // Füße
    p.rect(X + 2, 28, 4, 4, WOOD[1]).rect(X + 46, 28, 4, 4, WOOD[1]);
  }, WOOD);
  s.part((p) => {        // Kasten
    p.rect(X, 6, 52, 22, WOOD[2]);
    p.shadeShape(WOOD[2], WOOD, { depth: 1, highlight: 1 });
    p.rect(X + 1, 7, 18, 1, WOOD[3]);
  }, WOOD);
  s.part((p) => {        // Tür links
    p.rect(X + 5, 11, 11, 14, WOOD[1]);
    p.rect(X + 5, 11, 11, 1, WOOD[3]).rect(X + 10, 12, 1, 13, WOOD[0]);
    p.rect(X + 13, 17, 2, 2, 'cream3');
  }, WAL);
  s.part((p) => {        // Gitterfach mit Stroh
    p.rect(X + 22, 8, 28, 18, WAL[1]);
    p.rect(X + 22, 8, 28, 3, WAL[0]);
    p.rect(X + 22, 21, 28, 5, SAND[2]);
    p.pattern(X + 22, 21, 28, 5, SAND[1], { kind: 'dots', step: 3, only: SAND[2] });
    p.rect(X + 22, 21, 28, 1, SAND[3]);
    // Hasenohren, die hinter dem Stroh hervorschauen
    const oh = offen ? 9 : 5;
    for (const [ox, k] of [[X + 32, 0], [X + 35, 1]]) {
      p.rect(ox, 21 - oh + k, 2, oh - k, 'cream3').set(ox + 1, 21 - oh + k, 'cream2');
      p.rect(ox + 1 - k, 22 - oh + k, 1, oh - 2 - k, 'pink3');
    }
    if (moehre) {
      p.rect(X + 40, 20, 8, 2, ORA[2]).rect(X + 40, 21, 8, 1, ORA[1]).set(X + 40, 20, ORA[3]);
      p.rect(X + 48, 18, 2, 2, LEAF[2]).set(X + 49, 17, LEAF[3]);
    }
    for (let i = X + 24; i < X + 50; i += 6) p.rect(i, 8, 1, 18, STEEL[3]).rect(i + 1, 8, 1, 18, STEEL[2]);   // Gitter
  }, WAL);
  s.part((p) => {        // Dach mit Überstand
    p.rrect(0, 0, 56, 7, ROOF[2], 1);
    p.shadeShape(ROOF[2], ROOF, { depth: 1, highlight: 1 });
    p.rect(2, 2, 52, 1, ROOF[3]).set(2, 1, ROOF[4]);
    p.pattern(1, 4, 54, 2, ROOF[1], { kind: 'stripes', step: 6, only: ROOF[2] });
  }, ROOF);
  return s;
}

function aquarium(nacht, sw) {
  const s = hd(22, 16);   // 44×32
  s.part((p) => {        // Unterschrank
    p.rect(1, 24, 42, 7, WOOD[2]);
    p.shadeShape(WOOD[2], WOOD, { depth: 1, highlight: 1 });
    p.rect(21, 25, 1, 5, WOOD[1]).rect(22, 25, 1, 5, WOOD[3]);
    p.rect(17, 27, 2, 1, WOOD[4]).rect(25, 27, 2, 1, WOOD[4]);
  }, WOOD);
  const W0 = nacht ? NIGHT[2] : WATER[3], W1 = nacht ? NIGHT[1] : WATER[2], WL = nacht ? NIGHT[3] : WATER[4];
  s.part((p) => {        // Becken
    p.rect(1, 1, 42, 22, W0);
    p.rect(1, 1, 42, 2, nacht ? NIGHT[3] : GLASS[3]);                  // Luft über dem Wasser
    p.rect(1, 3, 42, 1, WL);                                            // Wasseroberfläche
    p.dither(1, 16, 42, 2, W1, { only: W0 });
    p.rect(1, 18, 42, 2, W1);
    p.rect(1, 20, 42, 3, SAND[2]);                                      // Sand
    p.pattern(2, 21, 40, 2, SAND[1], { kind: 'dots', step: 4, only: SAND[2] });
    p.rect(1, 20, 42, 1, SAND[3]);
    p.rrect(26, 18, 6, 3, RAMPS.stone[2], 1).set(27, 18, RAMPS.stone[3]).rect(27, 20, 4, 1, RAMPS.stone[1]);   // Stein
    // Pflanzen (die Spitzen wiegen sich)
    const pflanze = (x, y0, h, c, dir) => {
      for (let j = 0; j < h; j++) {
        const wob = j < 3 ? sw * dir : (j % 4 < 2 ? 0 : dir);
        p.rect(x + wob, y0 + j, 2, 1, c);
      }
    };
    const G = nacht ? RAMPS.teal : LEAF;
    pflanze(5, 8, 12, G[2], 1); p.rect(7, 12, 2, 1, G[3]).rect(3, 15, 2, 1, G[2]);
    pflanze(9, 13, 7, G[1], -1);
    pflanze(36, 10, 10, G[2], -1); p.rect(34, 14, 2, 1, G[3]).rect(38, 16, 2, 1, G[2]);
    if (nacht) {           // Leuchtpünktchen
      for (const [x, y] of [[11, 6], [31, 10], [21, 4]]) p.set(x, y, 'lamp2');
      p.set(31, 9, 'lamp1').set(31, 11, 'lamp1');
    }
    // Glanz auf der Scheibe
    p.rect(40, 5, 1, 6, nacht ? NIGHT[4] : 'glass4').set(40, 12, nacht ? NIGHT[4] : 'glass4');
  }, nacht ? NIGHT : RAMPS.blue);
  s.part((p) => p.rect(0, 0, 44, 2, RAMPS.teal[2]).rect(0, 0, 44, 1, RAMPS.teal[3]).set(1, 0, RAMPS.teal[4]), RAMPS.teal);   // Deckel
  return s;
}

const FISCHFARBEN = [ORA, RAMPS.yellow, RED, RAMPS.teal, PINK];
function fisch(r) {
  const s = new Sprite(8, 4);
  s.rect(3, 0, 4, 4, r[2]).rect(2, 1, 6, 2, r[2]);
  s.rect(3, 0, 3, 1, r[3]).rect(3, 3, 4, 1, r[1]).set(7, 2, r[1]);
  s.rect(0, 0, 2, 1, r[1]).rect(0, 3, 2, 1, r[1]).rect(1, 1, 1, 2, r[2]);   // Schwanzflosse
  s.set(6, 1, 'eye');
  return s;
}

function wanneKoerper(p) {
  p.poly([[2, 6], [42, 6], [40, 21], [4, 21]], STEEL[2]);
  p.shadeShape(STEEL[2], STEEL, { depth: 1, highlight: 1 });
  p.rect(4, 12, 36, 2, STEEL[3]);                                      // Wulst im Licht
  p.rect(12, 14, 2, 6, STEEL[1]).rect(30, 14, 2, 6, STEEL[1]);        // Rillen
  p.set(13, 14, STEEL[3]).set(31, 14, STEEL[3]);
}
function schaum(s, b, dy = 0) {
  s.part((p) => {
    p.ellipse(9, 3 + b + dy, 5, 3, 'cream4');
    p.ellipse(20, 2 + dy, 6, 3.5, 'cream4');
    p.ellipse(31, 4 - b + dy, 5, 3, 'cream4');
    p.rect(5, 5 + dy, 32, 2, 'cream4');
    for (const [x, y] of [[11, 5 + b], [22, 4], [33, 6 - b], [16, 6]]) p.set(x, y + dy, GLASS[3]);
    for (const [x, y] of [[7, 2 + b], [18, 0], [29, 3 - b]]) p.set(x, y + dy, 'white');
  }, GLASS[1]);
}
function hundewanne(mitSchaum, b) {
  const s = new Sprite(44, 22);   // 20×10 + Griffe 1 logisch je Seite + Schaum 1 logisch oben, Pivot (2, 22)
  s.part((p) => { p.rect(0, 8, 3, 3, STEEL[1]).rect(41, 8, 3, 3, STEEL[1]); }, STEEL);   // Griffe
  s.part((p) => {
    wanneKoerper(p);
    p.rect(4, 7, 36, 4, WATER[3]);                                     // Wasser
    p.rect(4, 7, 36, 1, WATER[4]);
    p.rect(6, 8, 4, 1, 'white');
  }, STEEL);
  if (mitSchaum) schaum(s, b, 1);
  return s;
}
/** Vorderwand der Wanne + Schaum: wird über den badenden Hund gelegt. */
function wanneVorn(b) {
  const s = new Sprite(44, 22);
  s.part((p) => { p.rect(0, 10, 3, 3, STEEL[1]).rect(41, 10, 3, 3, STEEL[1]); }, STEEL);
  s.part((p) => {
    p.poly([[3, 10], [41, 10], [40, 21], [4, 21]], STEEL[2]);
    p.shadeShape(STEEL[2], STEEL, { depth: 1, highlight: 1 });
    p.rect(4, 12, 36, 2, STEEL[3]);
    p.rect(12, 14, 2, 6, STEEL[1]).rect(30, 14, 2, 6, STEEL[1]);
  }, STEEL);
  schaum(s, b, 4);
  return s;
}

function ballBild() {
  const s = new Sprite(16, 16);
  s.part((p) => {
    p.shadeEllipse(7.5, 7.5, 7, 7, RED);
    // rechte Hälfte weiß (Strandball)
    for (let y = 0; y < 16; y++) for (let x = 8; x < 16; x++) {
      const c = p.get(x, y);
      if (c === null) continue;
      const i = RED.indexOf(c);
      p.set(x, y, RAMPS.porcelain[Math.min(4, Math.max(1, i + 1))]);
    }
    p.rect(8, 1, 1, 14, RED[1]);                                       // Naht
    p.set(4, 3, RED[4]).set(3, 4, RED[4]).set(4, 4, RED[4]);           // Glanz
  }, 'auto');
  return s.crop(0, 0, 16, 16);
}
function ball() {
  const s = hd(10, 10);
  // ballBild(x+1, y+2): 8×8 logisch -> 16×16 bei (2, 4); das Bild mit Umriss ist 18×18 bei (1, 3)
  s.blit(bildMitRand(), 1, 2);
  return s;
}
function bildMitRand() {
  const s = new Sprite(18, 18);
  s.part((p) => {
    p.shadeEllipse(8.5, 8.5, 7, 7, RED);
    for (let y = 0; y < 18; y++) for (let x = 9; x < 18; x++) {
      const c = p.get(x, y);
      if (c === null) continue;
      p.set(x, y, RAMPS.porcelain[Math.min(4, Math.max(1, RED.indexOf(c) + 1))]);
    }
    p.rect(9, 2, 1, 14, RED[1]).set(9, 2, RED[2]);
    p.set(5, 4, RED[4]).set(4, 5, RED[4]).set(5, 5, RED[4]);
  }, 'auto');
  return s;
}

function wollknaeuel(ph, rollt) {
  const s = rollt ? new Sprite(44, 20) : hd(10, 10);
  const ox = rollt ? 12 : 0;
  if (rollt) s.part((p) => p.rect(0, 18, 12, 2, PINK[2]).rect(0, 19, 12, 1, PINK[1]), null);   // Faden am Boden
  s.part((p) => {
    p.shadeEllipse(ox + 9.5, 11.5, 7, 7, PINK);
    for (let k = 0; k < 3; k++) {                                       // Wollfäden, um die Kugel gebogen
      const y0 = 7 + k * 4 + ph * 2;
      for (let x = ox + 3; x <= ox + 16; x++) {
        const t = (x - (ox + 9.5)) / 7;
        const y = Math.round(y0 - 2 + t * t * 3);
        if (p.get(x, y) !== null) p.set(x, y, PINK[1]);
        if (p.get(x, y - 1) !== null && p.get(x, y - 1) !== PINK[1]) p.set(x, y - 1, PINK[3]);
      }
    }
    p.set(ox + 6, 6, PINK[4]).set(ox + 7, 6, PINK[4]).set(ox + 6, 7, PINK[4]);
  }, PINK);
  if (!rollt) s.part((p) => p.rect(16, 17, 4, 2, PINK[2]).set(19, 18, PINK[1]), null);   // Fadenende
  return s;
}

// ---------------------------------------------------------------- Partikel, Symbole, Blase
function pKnochen() {
  const s = new Sprite(10, 6);
  s.part((p) => knochen(p, 1, 1, 8, 'cream3', 'cream1'), 'cream0');
  return s;
}
function pFutter() {
  return new Sprite(3, 3).set(1, 0, WAL[3]).rect(0, 1, 3, 1, WAL[2]).set(0, 1, WAL[3]).set(1, 2, WAL[1]);
}
function pTropfen() {
  const s = new Sprite(3, 5);
  s.set(1, 0, GLASS[1]).rect(0, 1, 3, 3, GLASS[1]).rect(1, 4, 1, 1, GLASS[0]).set(0, 2, GLASS[3]).set(2, 3, GLASS[0]);
  return s;
}
function iconLeckerli() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(4, 5, 6, 4, BIR[2]);
    for (const [x, y] of [[2, 3], [9, 3], [2, 8], [9, 8]]) p.circle(x + 1.5, y + 1.5, 1.5, BIR[2]);
    p.shadeShape(BIR[2], BIR, { depth: 1, highlight: 1 });
    p.set(3, 3, BIR[4]);
  }, BIR);
  return s;
}
function iconBall() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.shadeEllipse(6.5, 6.5, 5.5, 5.5, RED);
    for (let y = 0; y < 14; y++) for (let x = 7; x < 14; x++) {
      const c = p.get(x, y);
      if (c !== null) p.set(x, y, RAMPS.porcelain[Math.min(4, Math.max(1, RED.indexOf(c) + 1))]);
    }
    p.set(4, 3, RED[4]).set(3, 4, RED[4]);
  }, 'auto');
  return s;
}
function iconLeine() {
  const s = new Sprite(14, 14);
  s.ascii([
    '..oooo........',
    '.oRRrro.......',
    'oRo..oro......',
    'or....ro......',
    'or....ro......',
    'oro..ooro.....',
    '.orrrr.oro....',
    '..oooo..oro...',
    '.........oro..',
    '..........okk.',
    '.........kBbbk',
    '.........kbbbk',
    '..........kbk.',
    '...........k..',
  ], { o: RED[0], r: RED[2], R: RED[3], k: WAL[0], b: WAL[2], B: WAL[4] });
  return s;
}
function blase() {
  const s = new Sprite(18, 18);
  s.part((p) => {
    p.rrect(1, 1, 16, 12, 'cream3', 3);
    p.rect(3, 13, 3, 2, 'cream3').set(3, 15, 'cream3');                // Zipfel
    p.rect(2, 11, 14, 1, 'cream2');
  }, 'inkSoft');
  s.part((p) => {
    p.ellipse(9, 6, 4, 1.5, WAL[2]); p.set(8, 5, WAL[3]).set(10, 5, WAL[4]);
    p.poly([[4, 7], [14, 7], [13, 11], [5, 11]], RED[2]);
    p.rect(5, 7, 8, 1, RED[3]).rect(6, 10, 7, 1, RED[1]);
  }, RED);
  return s;
}

// ---------------------------------------------------------------- Blätter
const haus = new Blatt('haustiere');
const T = (n) => `haustiere:${n}`;
haus.add(T('hundekorb'), hundekorb(), { logical: [18, 10] });
haus.add(T('napf.leer'), napf(0), { logical: [10, 10] });
haus.add(T('napf.halb'), napf(0.4), { logical: [10, 10] });
haus.add(T('napf.voll'), napf(1), { logical: [10, 10] });
haus.add(T('hundehuette'), hundehuette(), { logical: [22, 20] });
haus.add(T('kratzbaum'), kratzbaum(0), { logical: [14, 36] });
[0, 3, 4, 3, 0, -3, -4, -3].forEach((sw, n) => haus.add(T(`kratzbaum.wackeln.${n}`), kratzbaum(sw), { tag: T('kratzbaum.wackeln'), duration: 100 }));
haus.add(T('hasenstall'), hasenstall(false, false), { pivot: { x: 2, y: 32 } });
haus.add(T('hasenstall.offen'), hasenstall(true, false), { pivot: { x: 2, y: 32 } });
haus.add(T('hasenstall.moehre'), hasenstall(false, true), { pivot: { x: 2, y: 32 } });
haus.add(T('hasenstall.offen.moehre'), hasenstall(true, true), { pivot: { x: 2, y: 32 } });
for (const n of [0, 1]) haus.add(T(`aquarium.tag.${n}`), aquarium(false, n), { tag: T('aquarium.tag'), duration: 833, logical: [22, 16] });
for (const n of [0, 1]) haus.add(T(`aquarium.nacht.${n}`), aquarium(true, n), { tag: T('aquarium.nacht'), duration: 833, logical: [22, 16] });
FISCHFARBEN.forEach((r, i) => haus.add(T(`aquarium.fisch.${i}`), fisch(r), { pivot: { x: 2, y: 0 } }));
haus.add(T('hundewanne'), hundewanne(false, 0), { pivot: { x: 2, y: 22 } });
for (const b of [0, 1]) haus.add(T(`hundewanne.schaum.${b}`), hundewanne(true, b), { tag: T('hundewanne.schaum'), duration: 500, pivot: { x: 2, y: 22 } });
for (const b of [0, 1]) haus.add(T(`hundewanne.vorn.${b}`), wanneVorn(b), { tag: T('hundewanne.vorn'), duration: 500, pivot: { x: 2, y: 22 } });
haus.add(T('ball'), ball(), { logical: [10, 10] });
haus.add(T('wollknaeuel'), wollknaeuel(0, false), { logical: [10, 10] });
for (const n of [0, 1]) haus.add(T(`wollknaeuel.rollt.${n}`), wollknaeuel(n, true), { tag: T('wollknaeuel.rollt'), duration: 167, pivot: { x: 12, y: 20 } });
haus.add('item.haustiere:ball', ballBild(), { pivot: { x: 6, y: 8 } });
haus.add('tier.haustiere:hund.blase', blase());
haus.add('p.haustiere:knochen', pKnochen(), { pivot: { x: 4, y: 2 } });
haus.add('p.haustiere:futter', pFutter(), { pivot: { x: 1, y: 1 } });
haus.add('p.haustiere:tropfen', pTropfen(), { pivot: { x: 1, y: 1 } });
haus.add('icon.haustiere:leckerli', iconLeckerli());
haus.add('icon.haustiere:ballsym', iconBall());
haus.add('icon.haustiere:leine', iconLeine());

const tiere = new Blatt('tiere');
const H = (n) => `tier.haustiere:hund.${n}`;
const opt = (tag, duration) => ({ tag: H(tag), duration, pivot: DPIV });
for (const w of [0, 1]) tiere.add(H(`steht.${w}`), hundStehend({ wag: w }), opt('steht', 125));
for (const w of [0, 1]) tiere.add(H(`froh.${w}`), hundStehend({ wag: w, zunge: true }), opt('froh', 70));
const A = { x: 13 }, B = { x: 18, far: true }, C2 = { x: 27, far: true }, D = { x: 32 };
const LAUF = [
  [{ ...A, dx: -1 }, { ...B, lift: 2, dx: 1 }, { ...C2, lift: 2, dx: 1 }, { ...D, dx: -1 }],
  [A, B, C2, D],
  [{ ...A, lift: 2, dx: 1 }, { ...B, dx: -1 }, { ...C2, dx: -1 }, { ...D, lift: 2, dx: 1 }],
  [A, B, C2, D],
];
LAUF.forEach((legs, n) => tiere.add(H(`lauf.${n}`), hundStehend({ wag: n % 2, legs }), opt('lauf', 100)));
const HAENG = [{ x: 12, dx: -1 }, { x: 18, far: true, dx: 0 }, { x: 27, far: true, dx: 0 }, { x: 33, dx: 1 }];
for (const w of [0, 1]) tiere.add(H(`gehalten.${w}`), hundStehend({ wag: w, legs: HAENG, lang: 2 }), opt('gehalten', 125));
for (const n of [0, 1]) tiere.add(H(`frisst.${n}`), hundStehend({ wag: n, kopf: [4, 12 - n] }), opt('frisst', 200));
for (const w of [0, 1]) tiere.add(H(`sitz.${w}`), hundSitzend({ wag: w }), opt('sitz', 125));
for (const w of [0, 1]) tiere.add(H(`pfote.${w}`), hundSitzend({ wag: w, pfote: true }), opt('pfote', 125));
for (const n of [0, 1]) tiere.add(H(`rolle.${n}`), hundRolle(n), opt('rolle', 250));
for (const n of [0, 1]) tiere.add(H(`maennchen.${n}`), hundMaennchen(n), opt('maennchen', 200));
tiere.add(H('schlaf'), hundSchlaf(), { pivot: DPIV });
for (const k of ['steht', 'sitz', 'schlaf']) for (const m of [1, 2, 3]) tiere.add(H(`muster${m}.${k}`), muster(m, k), { pivot: DPIV });
tiere.add(H('muster2.maennchen'), muster(2, 'maennchen'), { pivot: DPIV });
tiere.add(H('huette'), hundInHuette(), { logical: [22, 20] });
const HA = (n) => `tier.haustiere:hase.${n}`;
const hopt = (tag, duration) => ({ tag: HA(tag), duration, pivot: HPIV });
tiere.add(HA('sitzt'), hase(), { pivot: HPIV });
tiere.add(HA('ohren'), hase({ ohrenHoch: true }), { pivot: HPIV });
tiere.add(HA('hoppel.0'), hase(), hopt('hoppel', 300));
tiere.add(HA('hoppel.1'), hase({ dy: -4, sprung: true }), hopt('hoppel', 300));
for (const n of [0, 1]) tiere.add(HA(`mampf.${n}`), hase({ mampf: n }), hopt('mampf', 167));
for (const n of [0, 1]) tiere.add(HA(`mampf-ohren.${n}`), hase({ mampf: n, ohrenHoch: true }), hopt('mampf-ohren', 167));
tiere.add(HA('schlaf'), haseSchlaf(), { pivot: HPIV });

const dir = artDir(import.meta.url);
haus.write(dir);
tiere.write(dir);
if (vorschau) {
  haus.preview(undefined, { scale: 4, cols: 4 });
  tiere.preview(undefined, { scale: 4, cols: 4 });
}
