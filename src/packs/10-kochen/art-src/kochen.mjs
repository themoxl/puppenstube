// HD-Grafik für das Pack „Kochmütze“ (src/packs/10-kochen.js), plan/04 H2 Teil 1.
// Start: node src/packs/10-kochen/art-src/kochen.mjs [--vorschau]   → ../art/kochen.png + kochen.json
//
// Bestand (Frame-Name → Herkunft in 10-kochen.js). Logisch w×h → Sprite 2w×2h; „Pivot“ = Anker-Slice, wo
// das Bild über das logische Rechteck hinausragt (Pivot-Pixel liegt auf (x, y+h) bzw. auf dem Handpunkt).
//
// Typen
//   kochen:arbeitsplatte              drawPlatte 20×17, leere Schüssel, Schneebesen ruht (ragt 2 px nach oben → Pivot 0,38)
//   kochen:arbeitsplatte.ruehren.0-1  s.wiggle > 0: Schneebesen klappert (S.time·8), Tag kochen:arbeitsplatte.ruehren
//   kochen:arbeitsplatte.teig         s.teig: Teig in der Schüssel (Grundfarbe Creme; die Mischfarbe s.farbe bleibt Code-Overlay
//                                     R2 auf der Schüssel-Innenfläche, logisch x+3,5..x+10,5, y+0,5..y+1,5)
//                                     s.zutaten (bis 3 Brocken) = Overlay p.kochen:teig.<z>, oben links auf (x+3,5+3i, y+0,5)
//   kochen:backofen                   drawOfen 18×17, aus, Tag (Füßchen ragen 1 px nach unten → Pivot 0,34)
//   kochen:backofen.nacht             aus, night: dunkles Nachtglas mit Lichtpunkt
//   kochen:backofen.an                s.on ohne Backen: Fenster leuchtet
//   kochen:backofen.backen            s.backen > 0: leuchtet, Blech, Uhr rot
//   kochen:backofen.inhalt.<g>.<1-3>  der aufgehende Teig im Fenster (Overlay, 12×2n HD-px, unten links auf logisch
//                                     (x+6, y+13,5) = auf dem Blech); g = GERICHTE, Stufe = 1+floor(min(1,backen)·3) → 1..3
//   kochen:herd                       drawHerd 18×17, aus, Tag (Deckel/Knauf ragen 3 px hoch, Füßchen 1 px runter → Pivot 0,40)
//   kochen:herd.nacht                 aus, night (Ofentür Nachtglas)
//   kochen:herd.an.0-1                s.on: Platten heiß, Topfdeckel hüpft (S.time·3), Tag kochen:herd.an
//   kochen:herd.an.nacht.0-1          s.on und night, Tag kochen:herd.an.nacht
//   kochen:herd.pfannkuchen           Overlay: Pfannkuchen in der Pfanne (on || wende > 0), unten links auf logisch (x+10, y+3)
//   kochen:herd.pfannkuchen.braun     wende > 1
//   kochen:herd.pfannkuchen.kante     s.flip > 0, „thin“-Phase im Flug (sonst flach); Höhe bleibt Code (sin·9)
//   kochen:toaster                    drawToaster 12×10, Wand, Toast steckt oben (Hebel ragt 1 px rechts, Toast hoch → alle
//                                     Toaster-Frames 26×28, Pivot 0,28)
//   kochen:toaster.an                 s.toast > 0: Hebel unten, Glühen, kein Toast sichtbar
//   kochen:toaster.offen.halb         s.open: Toast springt (pop 2)
//   kochen:toaster.offen              s.open ≥ 0,875: Toast ganz oben (pop 4)
//   kochen:mixer                      drawMixer 10×14, leer, Tag
//   kochen:mixer.nacht                leer, night (Glas dunkel)
//   kochen:mixer.voll / .voll.nacht   s.voll: Smoothie (Grundfarbe Rosa; s.farbe als Overlay möglich)
//   kochen:mixer.an.0-1               s.open > 0: wirbelt (S.time·8), Knopf gelb, Tag kochen:mixer.an
//   kochen:mixer.an.nacht.0-1         dasselbe nachts, Tag kochen:mixer.an.nacht
//   kochen:essensglocke               drawGlocke 10×10, ruhig
//   kochen:essensglocke.an.0-3        s.open > 0: schwingt (sin(S.time·12) → 0, +1, 0, −1), Tag kochen:essensglocke.an
//   kochen:rezepttafel                drawTafel 16×14, Seite 0 (= .kuchen)
//   kochen:rezepttafel.<rezept>       s.seite → REZEPTE[i].id: kuchen pfannkuchen suppe smoothie toast kekse pizza
//   kochen:<zutat>                    drawZutat 10×10: apfel ei milch mehl moehre tomate kaese beeren
//   kochen:moehre.rollen.0-1          s.wiggle > 0: Möhre rollt (S.time·8), Tag kochen:moehre.rollen
//   kochen:<gericht>                  drawGericht 10×10: kuchen pfannkuchen suppe pizza kekse smoothie toast regenbogenkuchen
//   kochen:<gericht>.glanz            s.q ≥ 2 und floor(S.time·2) % 2: Funkelpunkt oben rechts
//   kochen:suppe.dampf.0-1            Dampf wechselt (S.time·1,5), Tag kochen:suppe.dampf (kochen:suppe = Phase 0)
//                                     smoothie: s.farbe bleibt Code (Frame in Grundfarbe Rosa)
// Hand-Dinge (items, Pivot = Handpunkt F.handR, „griff“)
//   item.kochen:<zutat>               handZutat → miniZutat(z, x−1, y−3)
//   item.kochen:<gericht>             handGericht → miniGericht(g, x−2, y−4)
// Posen
//   pose.kochen:ruehren.over          overlay: Holzlöffel in der rechten Hand (Pivot = Handpunkt)
//   pose.kochen:backen.over           overlay: roter Topfhandschuh je Hand (Pivot = Handpunkt; links gespiegelt)
//   (kochen:laeuten hat nur arms/bob, kein Bild)
// Figuren-Ebene (charLayers)
//   fig.kopf.k8|k9|k10.kochen:muetze  Kochmütze, Pivot = (F.x, F.headTop); Kleinkind k8, Kind/Teen k9, Erwachsen/Senior k10
// Symbole (icons, 14×14)
//   icon.kochen:loeffel, icon.kochen:muetze
// Partikel (particles, ≤ 8×8)
//   p.kochen:teig, p.kochen:teig.<zutat>   PT_TEIG (2×2, Farbe = Zutat bzw. Creme; Mischfarben bleiben R2)
//   p.kochen:duft.0-1                       PT_DUFT, Kringel wechselt (p.t·3), Tag p.kochen:duft (Creme; Gerichtfarbe bleibt Code)
//   p.kochen:krume                          PT_KRUME (Toastkrümel)
//   p.kochen:zutat.<zutat>                  PT_ZUTAT (3×3 mit Lichtpunkt, Farbe der Zutat)
// Nicht als Bild: render 'kochen:glut' (Nachtschein, bleibt Code), Partikel steam/bubble/sparkle/note (Kern).
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Sprite, RAMPS, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// ------------------------------------------------------------------ Rampen (nur Töne aus RAMPS)
const W = RAMPS.wood, WAL = RAMPS.walnut, BI = RAMPS.birch, CR = RAMPS.cream, PO = RAMPS.porcelain;
const ST = RAMPS.steel, CH = RAMPS.charcoal, RE = RAMPS.red, OR = RAMPS.orange, YE = RAMPS.yellow;
const GR = RAMPS.green, LE = RAMPS.leaf, BL = RAMPS.blue, LI = RAMPS.lilac, PI = RAMPS.pink;
const GO = RAMPS.gold, GL = RAMPS.glass, NI = RAMPS.night, LA = RAMPS.lamp, HB = RAMPS.hairBlond;
const SA = RAMPS.sand, GA = RAMPS.grass;

const STL = [ST[0], ST[2], ST[3], PO[2], PO[4]];          // helles Metall (Toaster, Schneebesen)
const BOWL = [BL[1], BL[2], BL[3], BL[4], PO[4]];         // hellblaue Rührschüssel
const ENAMEL = [ST[0], PO[1], PO[3], PO[4], PO[4]];       // weißer Herd (Emaille)
const OVEN = [CR[0], CR[1], CR[2], CR[3], CR[4]];         // cremefarbener Backofen
const BOARD = [LE[0], LE[0], GA[0], LE[1], GR[1]];        // Kreidetafel
const CAKE = [W[0], W[2], W[3], W[4], CR[3]];             // Rührteig/Kuchenboden
const PANCAKE = HB;                                       // Pfannkuchen goldgelb
const PANCAKE_D = W;                                      // gut durchgebraten
const TOAST = [W[1], W[2], W[3], W[4], SA[3]];
const SACK = [BI[0], BI[2], BI[3], BI[4], CR[3]];         // Mehlsack
const RAINBOW = [RE[2], OR[2], YE[2], GR[2], BL[2]];
const WHITE = CR[3];                                      // C.white
const GLINT = PO[4];                                      // reines Weiß nur als Glanz

// ------------------------------------------------------------------ Frame-Namen mit Doppelpunkt
// plan/04 §2.3: Frame-Namen tragen die Typ-ID samt Präfix („kochen:topf“). Der SheetBuilder von hd/basis lässt
// nur [A-Za-z0-9_-] zu; darum wird ein Platzhalter-Name geprüft und danach der echte Name eingesetzt.
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    const safe = name.replace(/:/g, '__');
    const o = { ...opts };
    if (o.tag) o.tag = o.tag.replace(/:/g, '__');
    super.add(safe, sprite, o);
    const it = this.items[this.items.length - 1];
    it.name = name;
    if (opts.tag) {
      it.tag = opts.tag;
      for (const x of this.items) if (x.tag === o.tag) x.tag = opts.tag;
    }
    return this;
  }
}

// ------------------------------------------------------------------ kleine Helfer
/** Zeilen-Spannen füllen: [[y, x0, x1], …] (x1 inklusive). */
function spans(p, rows, c) {
  for (const [y, x0, x1] of rows) p.rect(x0, y, x1 - x0 + 1, 1, c);
  return p;
}
/** Bereich einer Farbe im Rechteck neu färben (nur wo schon gemalt ist). */
function tint(p, x, y, w, h, c) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (p.get(i, j) !== null) p.set(i, j, c);
  return p;
}

// ------------------------------------------------------------------ Mini-Bilder (Tafel, Hand, Partikel)
// Zutat: 6×6 HD-px Körper ab (x, y), Stiel/Grün bis 2 px darüber. Mit Umriss in der eigenen Rampe.
function miniZutat(s, z, x, y) {
  switch (z) {
    case 'apfel':
      s.part((p) => { p.rrect(x, y, 6, 6, RE[2], 2); p.shadeShape(RE[2], RE, { depth: 1 }); p.set(x + 1, y + 1, RE[4]); }, RE);
      s.part((p) => p.rect(x + 2, y - 2, 1, 2, WAL[1]).rect(x + 3, y - 2, 2, 1, LE[2]), null);
      break;
    case 'tomate':
      s.part((p) => { p.rrect(x - 1, y + 1, 8, 5, RE[2], 2); p.shadeShape(RE[2], RE, { depth: 1 }); p.set(x, y + 2, RE[4]); }, RE);
      s.part((p) => p.rect(x + 1, y, 4, 1, GR[2]).rect(x + 2, y - 1, 2, 1, GR[1]), null);
      break;
    case 'moehre':
      s.part((p) => { p.poly([[x, y], [x + 6, y], [x + 4, y + 6], [x + 2, y + 6]], OR[2]); p.shadeShape(OR[2], OR, { depth: 1 }); p.set(x + 1, y, OR[3]); }, OR);
      s.part((p) => p.rect(x + 1, y - 2, 1, 2, GR[2]).rect(x + 3, y - 2, 1, 2, GR[1]).rect(x + 2, y - 1, 1, 1, GR[3]), null);
      break;
    case 'ei':
      s.part((p) => { p.ellipse(x + 2.5, y + 2.5, 2.5, 3, CR[2]); p.shadeShape(CR[2], CR, { depth: 1 }); p.set(x + 1, y + 1, CR[4]); }, CR);
      break;
    case 'milch':
      s.part((p) => { p.rect(x, y + 1, 6, 5, WHITE).rect(x + 1, y, 4, 1, BL[2]); p.rect(x, y + 3, 6, 2, BL[2]); p.rect(x + 5, y + 1, 1, 5, PO[1]); p.set(x + 1, y + 1, GLINT); }, BL);
      break;
    case 'mehl':
      s.part((p) => { p.rrect(x, y + 1, 6, 5, SACK[2], 1).rect(x + 1, y, 4, 1, SACK[2]); p.shadeShape(SACK[2], SACK, { depth: 1 }); p.rect(x + 1, y + 1, 4, 1, SACK[1]); p.set(x + 3, y + 3, W[2]); }, SACK);
      break;
    case 'kaese':
      s.part((p) => { p.poly([[x - 1, y + 6], [x - 1, y + 3], [x + 6, y], [x + 7, y], [x + 7, y + 6]], YE[2]); p.shadeShape(YE[2], YE, { depth: 1 }); p.set(x + 2, y + 4, YE[1]).set(x + 5, y + 2, YE[1]); }, YE);
      break;
    default: // beeren
      s.part((p) => { p.circle(x + 1.5, y + 3.5, 2, LI[2]); p.circle(x + 4.5, y + 3.5, 2, BL[2]); p.circle(x + 3, y + 1, 1.6, LI[2]); p.set(x + 1, y + 2, LI[4]).set(x + 4, y + 2, BL[4]).set(x + 2, y, LI[4]); }, LI);
  }
  return s;
}

// Gericht klein: Teller 10×2 unten (Zeilen y+6..y+7), Speise 6×6 ab (x+2, y), Strohhalm bis y−2.
function miniGericht(s, g, x, y) {
  s.part((p) => { p.rrect(x, y + 6, 10, 2, PO[3], 1); p.rect(x + 1, y + 7, 8, 1, PO[1]); }, PO);
  if (g === 'regenbogenkuchen') {
    s.part((p) => { for (let i = 0; i < 3; i++) p.rect(x + 2, y + 1 + i * 2, 6, 2, [RE[2], YE[2], BL[2]][i]); p.rect(x + 2, y, 6, 1, WHITE); }, RE);
  } else if (g === 'smoothie') {
    s.part((p) => { p.rect(x + 2, y, 6, 6, PI[2]); p.rect(x + 2, y, 6, 1, PI[3]); p.rect(x + 7, y + 1, 1, 5, PI[1]); p.set(x + 3, y + 1, GLINT); }, GL);
    s.part((p) => p.rect(x + 6, y - 3, 1, 3, RE[2]), null);
  } else if (g === 'suppe') {
    s.part((p) => { p.rrect(x + 1, y + 2, 8, 4, WHITE, 1); p.rect(x + 2, y + 2, 6, 2, OR[2]).rect(x + 2, y + 2, 2, 1, OR[3]); }, PO);
    s.part((p) => p.set(x + 4, y, WHITE).set(x + 5, y - 1, WHITE), null);
  } else if (g === 'kekse') {
    s.part((p) => { p.circle(x + 3, y + 4, 2, CAKE[2]); p.circle(x + 6.5, y + 4, 2, CAKE[2]); p.circle(x + 5, y + 1.5, 1.8, CAKE[3]); p.set(x + 3, y + 4, WAL[1]).set(x + 6, y + 5, WAL[1]).set(x + 5, y + 1, WAL[1]); }, CAKE);
  } else if (g === 'pizza') {
    s.part((p) => { p.ellipse(x + 4.5, y + 3.5, 4.5, 2.5, OR[3]); p.ellipse(x + 4.5, y + 3.5, 3.5, 1.6, YE[2]); p.set(x + 2, y + 3, RE[2]).set(x + 5, y + 4, RE[2]).set(x + 6, y + 2, RE[2]).set(x + 4, y + 2, GR[2]); }, OR);
  } else if (g === 'toast') {
    s.part((p) => { p.rrect(x + 2, y, 6, 6, TOAST[2], 2); p.rect(x + 3, y + 1, 4, 4, TOAST[3]); p.rect(x + 4, y + 2, 2, 2, YE[3]); }, TOAST);
  } else if (g === 'pfannkuchen') {
    s.part((p) => { p.rrect(x + 1, y + 2, 8, 2, HB[2], 1); p.rrect(x + 1, y + 4, 8, 2, HB[1], 1); p.rect(x + 2, y + 2, 5, 1, HB[3]); p.rect(x + 4, y + 1, 2, 1, YE[3]); }, HB);
  } else { // kuchen
    s.part((p) => { p.rect(x + 2, y + 2, 6, 4, CAKE[2]); p.rect(x + 2, y + 1, 6, 2, PI[3]); p.rect(x + 2, y + 3, 6, 1, PI[2]); p.rect(x + 7, y + 4, 1, 2, CAKE[1]); }, CAKE);
    s.part((p) => p.rect(x + 4, y - 1, 2, 2, RE[2]), RE);
  }
  return s;
}

// ------------------------------------------------------------------ Arbeitsplatte 20×17 (+2 oben)
function arbeitsplatte({ wob = 0, teig = false } = {}) {
  const T = 4, s = new Sprite(40, 34 + T);
  // Schrank mit zwei Türen
  s.box(0, 16, 40, 22, W);
  s.rect(1, 17, 38, 1, W[3]);
  for (const [dx, dw] of [[3, 15], [22, 15]]) {
    s.rect(dx, 19, dw, 14, W[1]).rect(dx + 1, 20, dw - 2, 12, W[2]).rect(dx + 1, 20, dw - 2, 1, W[3]).rect(dx + 1, 20, 1, 12, W[3]);
  }
  s.rect(19, 18, 2, 16, W[1]);
  for (const kx of [15, 23]) s.rect(kx, 24, 2, 2, WAL[1]).set(kx, 24, WAL[3]);
  s.rect(1, 34, 38, 3, W[1]).rect(1, 34, 38, 1, W[0]);
  // Arbeitsfläche
  s.part((p) => { p.rect(1, 13, 38, 3, CR[1]); p.rect(1, 13, 38, 1, CR[3]); p.rect(1, 14, 38, 1, CR[2]); }, CR);
  // Schüssel
  s.part((p) => {
    spans(p, [[4, 7, 20], [5, 5, 22], [6, 5, 22], [7, 5, 22], [8, 5, 22], [9, 5, 22], [10, 6, 21], [11, 7, 20], [12, 9, 18]], BOWL[2]);
    p.shadeShape(BOWL[2], BOWL, { depth: 2 });
    spans(p, [[4, 7, 20]], BOWL[3]);
    spans(p, [[5, 7, 20], [6, 7, 20]], BOWL[1]);                   // Innenseite (dunkel)
    spans(p, [[7, 6, 21]], BOWL[3]);                               // Vorderrand im Licht
    p.set(7, 9, BOWL[4]).set(7, 10, BOWL[3]).set(8, 9, BOWL[3]);
  }, BOWL);
  if (teig) {
    s.part((p) => {
      spans(p, [[3, 9, 17], [4, 7, 20], [5, 6, 21], [6, 6, 21]], CR[2]);
      p.shadeShape(CR[2], CR, { depth: 1 });
      p.rect(9, 4, 3, 1, CR[4]).set(14, 3, CR[3]);
    }, null);
    s.rect(6, 7, 16, 1, BOWL[3]);
  }
  // Schneebesen im Steinguttopf
  s.part((p) => p.rect(32, 6, 2, 4, W[1]).rect(32, 6, 1, 4, W[2]), W);
  s.part((p) => {
    const hx = 29 + wob;
    p.ellipse(hx + 3.5, 3, 3.3, 3.4, STL[3]);
    p.rect(hx + 1, 1, 1, 5, STL[1]).rect(hx + 3, 0, 2, 7, STL[1]).rect(hx + 6, 1, 1, 5, STL[1]);
    p.rect(hx + 3, 0, 1, 6, STL[2]);
    p.set(hx + 2, 1, GLINT);
  }, STL);
  s.part((p) => {
    p.rrect(29, 8, 9, 5, PO[2], 1);
    p.shadeShape(PO[2], PO, { depth: 1 });
    p.rect(29, 9, 9, 1, BL[3]);                                    // blauer Streifen
  }, PO);
  return s;
}

// ------------------------------------------------------------------ Backofen 18×17 (+1 unten)
function backofen(mode) { // 'aus' | 'nacht' | 'an' | 'backen'
  const s = new Sprite(36, 36);
  for (const fx of [4, 28]) s.part((p) => p.rect(fx + 1, 33, 2, 2, CH[2]).set(fx + 1, 33, CH[3]), CH);
  s.box(0, 0, 36, 34, OVEN, { r: 2 });
  s.rect(2, 1, 32, 1, OVEN[4]);
  // Bedienleiste
  s.rect(1, 8, 34, 1, OVEN[1]).rect(1, 9, 34, 1, OVEN[3]);
  for (const kx of [5, 11]) s.rrect(kx, 3, 4, 4, ST[0], 1).rect(kx + 1, 4, 2, 2, ST[2]).set(kx + 1, 4, ST[3]);
  s.rrect(21, 3, 10, 4, OVEN[0], 1);
  const backt = mode === 'backen';
  s.rect(22, 4, 8, 2, backt ? RE[2] : OVEN[1]);
  if (backt) s.rect(22, 4, 3, 1, RE[3]);
  // Griff
  s.rrect(7, 11, 22, 4, ST[0], 1).rect(8, 12, 20, 2, ST[2]).rect(8, 12, 20, 1, ST[3]).set(9, 12, GLINT);
  // Fenster
  s.rrect(5, 16, 26, 15, OVEN[0], 1);
  s.rect(6, 17, 24, 13, OVEN[1]);
  const gx = 7, gy = 18, gw = 22, gh = 11;
  if (mode === 'an' || backt) {
    s.rect(gx, gy, gw, gh, LA[1]).rect(gx, gy, gw, 2, LA[2]).rect(gx, gy + gh - 2, gw, 2, OR[3]);
    s.rect(gx + 1, gy + 7, gw - 2, 1, OR[2]);                     // Rost
    if (backt) s.rect(gx + 3, gy + 9, 16, 2, ST[2]).rect(gx + 3, gy + 9, 16, 1, ST[3]).set(gx + 2, gy + 9, ST[0]).set(gx + 19, gy + 9, ST[0]);
  } else if (mode === 'nacht') {
    s.rect(gx, gy, gw, gh, C_GLASS_NIGHT);
    s.rect(gx + 1, gy + 7, gw - 2, 1, NI[1]);
    s.set(gx + 3, gy + 2, WHITE).set(gx + 4, gy + 2, NI[4]).set(gx + 3, gy + 3, NI[4]);
  } else {
    s.rect(gx, gy, gw, gh, CH[3]);
    s.rect(gx + 1, gy + 7, gw - 2, 1, CH[2]);
    for (let i = 0; i < 4; i++) s.set(gx + 3 + i, gy + 5 - i, CH[4]).set(gx + 4 + i, gy + 5 - i, CH[4]);
    s.set(gx + 3, gy + 2, ST[3]);
  }
  return s;
}
const C_GLASS_NIGHT = '#2b3566';   // C.glassNight

/** Teig im Ofenfenster: 12 breit, Stufe 1..3 → 2..6 hoch. */
function ofenInhalt(g, n) {
  const h = 2 * n, s = new Sprite(12, h);
  if (g === 'regenbogenkuchen') {
    for (let j = 0; j < h; j++) s.rect(0, j, 12, 1, RAINBOW[(h - 1 - j) % 5]);
    s.rect(0, 0, 1, 1, null).rect(11, 0, 1, 1, null);
    return s;
  }
  const RMP = { kuchen: CAKE, kekse: CAKE, toast: TOAST, pfannkuchen: HB, suppe: OR, pizza: OR, smoothie: PI }[g] || CAKE;
  s.rrect(0, 0, 12, h, RMP[2], h > 2 ? 2 : 1);
  s.rect(1, 0, 10, 1, RMP[3]);
  if (h > 2) s.rect(1, h - 1, 10, 1, RMP[1]);
  if (g === 'pizza') s.set(3, 0, RE[2]).set(7, 0, RE[2]);
  if (g === 'kekse' && h > 2) s.set(3, 1, WAL[1]).set(8, 2, WAL[1]);
  return s;
}

// ------------------------------------------------------------------ Herd 18×17 (+3 oben, +1 unten)
function herd({ on = false, nacht = false, lid = 0 } = {}) {
  const s = new Sprite(36, 42);
  for (const fx of [4, 28]) s.part((p) => p.rect(fx + 1, 39, 2, 2, CH[2]).set(fx + 1, 39, CH[3]), CH);
  // Korpus
  s.box(0, 16, 36, 24, ENAMEL, { r: 1 });
  s.rect(1, 17, 34, 2, ST[2]).rect(1, 17, 34, 1, ST[3]).rect(1, 19, 34, 1, ST[1]);   // Kochfeldkante
  // Ofentür
  s.rrect(9, 20, 18, 3, ST[0], 1).rect(10, 21, 16, 1, ST[3]);                       // Griff
  s.rrect(5, 24, 26, 13, ST[0], 1);
  const gx = 6, gy = 25, gw = 24, gh = 11;
  s.rect(gx, gy, gw, gh, nacht ? C_GLASS_NIGHT : CH[3]);
  s.rect(gx + 2, gy + 2, gw - 6, 1, nacht ? NI[3] : ST[3]);
  for (let i = 0; i < 3; i++) s.set(gx + 3 + i, gy + 7 - i, nacht ? NI[3] : CH[4]);
  if (nacht) s.set(gx + 2, gy + 2, WHITE);
  // Platten
  for (const bx of [3, 21]) {
    if (on) s.rect(bx, 14, 12, 2, OR[2]).rect(bx + 1, 14, 10, 1, OR[3]).set(bx, 15, RE[1]).set(bx + 11, 15, RE[1]);
    else s.rect(bx, 14, 12, 2, CH[2]).rect(bx + 1, 14, 10, 1, CH[3]);
  }
  // Pfanne mit Holzgriff
  s.part((p) => p.rect(31, 11, 4, 2, WAL[2]).rect(31, 11, 4, 1, WAL[3]), WAL);
  s.part((p) => {
    p.rect(20, 11, 12, 2, CH[2]).rect(21, 13, 10, 1, CH[1]);
    p.rect(20, 11, 12, 1, CH[3]);
  }, CH);
  // Topf mit Henkeln und Deckel
  s.part((p) => p.rect(1, 8, 2, 2, RE[1]).rect(15, 8, 2, 2, RE[1]), RE);
  s.part((p) => {
    p.rrect(3, 6, 12, 7, RE[2], 1);
    p.shadeShape(RE[2], RE, { depth: 2 });
    p.rect(4, 7, 3, 1, RE[4]).rect(4, 8, 1, 2, RE[3]);
  }, RE);
  const ly = 4 - 2 * lid;
  s.part((p) => { p.rect(4, ly, 10, 2, RE[1]).rect(4, ly, 10, 1, RE[3]).set(5, ly, RE[4]); p.rect(8, ly - 2, 2, 2, CH[2]).set(8, ly - 2, CH[4]); }, RE);
  return s;
}

/** Pfannkuchen-Overlay 12×5 (flach) bzw. hochkant im Flug. */
function pfannkuchen(kind) {
  const s = new Sprite(12, 5);
  const R = kind === 'braun' ? PANCAKE_D : PANCAKE;
  if (kind === 'kante') {
    s.part((p) => { p.rrect(3, 1, 6, 3, R[2], 1); p.rect(4, 1, 4, 1, R[3]); }, R);
  } else {
    s.part((p) => { p.rrect(1, 1, 10, 3, R[2], 1); p.rect(2, 1, 7, 1, R[3]); p.rect(2, 3, 8, 1, R[1]); p.set(4, 2, R[3]); }, R);
  }
  return s;
}

// ------------------------------------------------------------------ Toaster 12×10 (+4 oben, +1 rechts)
function toaster({ pop = 0, drin = false } = {}) {
  const T = 8, s = new Sprite(26, 20 + T);
  const body = (p) => {
    p.rrect(1, 15, 22, 12, STL[2], 3);
    p.shadeShape(STL[2], STL, { depth: 2 });
    p.rect(3, 16, 17, 1, STL[3]).set(4, 16, STL[4]);
    p.rect(2, 24, 20, 1, STL[1]);                                  // Sockel
  };
  // Hebelschiene und Hebel (rechts außen)
  s.part((p) => p.rect(22, 16, 1, 9, CH[2]), null);
  s.part(body, STL);
  // Schlitze
  s.rect(4, 15, 6, 2, CH[1]).rect(14, 15, 6, 2, CH[1]);
  if (!drin) {
    const top = 11 - 2 * pop;
    for (const tx of [4, 14]) {
      const t = new Sprite(26, 28);
      t.part((p) => { p.rrect(tx, top, 6, 16 - top, TOAST[2], 2); p.rect(tx + 1, top + 1, 4, 16 - top - 1, TOAST[3]); p.rect(tx + 1, top + 1, 2, 1, TOAST[4]); }, TOAST);
      for (let y = 16; y < 28; y++) for (let x = 0; x < 26; x++) t.set(x, y, null);
      s.blit(t);
    }
  } else {
    s.rect(5, 15, 4, 1, OR[2]).rect(15, 15, 4, 1, OR[2]);          // Glühen in den Schlitzen
    s.rect(6, 20, 12, 2, OR[2]).rect(6, 20, 12, 1, OR[3]);         // Glühfenster vorn
    s.set(5, 20, ST[0]).set(5, 21, ST[0]).set(18, 20, ST[0]).set(18, 21, ST[0]);
  }
  s.part((p) => { const ly = drin ? 21 : 17; p.rrect(21, ly, 4, 3, RE[2], 1); p.set(21, ly, RE[3]).set(22, ly, RE[4]); }, RE);
  return s;
}

// ------------------------------------------------------------------ Mixer 10×14
function mixer({ nacht = false, voll = false, lauf = false, wob = 0 } = {}) {
  const s = new Sprite(20, 28);
  // Sockel
  s.box(0, 18, 20, 10, RE, { r: 1 });
  s.rect(2, 20, 16, 1, RE[3]);
  s.rrect(7, 21, 6, 5, RE[0], 1).rect(8, 22, 4, 3, lauf ? YE[2] : WHITE).set(8, 22, lauf ? YE[4] : GLINT);
  // Glaskanne
  s.part((p) => {
    p.rect(3, 2, 14, 16, nacht ? C_GLASS_NIGHT : GL[2]);
    p.rect(3, 2, 1, 16, nacht ? NI[3] : GL[3]).rect(16, 2, 1, 16, nacht ? NI[1] : GL[1]);
    if (!voll && !lauf) p.rect(8, 15, 4, 1, ST[2]).rect(9, 14, 2, 3, ST[1]);   // Messer
    if (voll || lauf) {
      const top = 8 + 2 * wob;
      p.rect(4, top, 12, 18 - top, PI[2]).rect(4, top, 12, 1, PI[3]).rect(15, top, 1, 18 - top, PI[1]);
      p.rect(4, 16, 11, 2, PI[1]);
      const bx = 6 + wob * 6;
      p.set(bx, top + 2, PI[4]).set(bx + 1, top + 3, PI[4]);
      if (lauf) p.set(bx + 4 - wob * 8, top + 5, PI[3]).set(bx + 5 - wob * 8, top + 6, PI[4]);
    }
    p.rect(5, 3, 1, 3, nacht ? WHITE : GLINT);
  }, GL);
  // Deckel
  s.part((p) => { p.rect(3, 0, 14, 2, CH[2]).rect(3, 0, 14, 1, CH[3]).set(4, 0, CH[4]); }, null);
  s.set(2, 0, CH[0]).set(17, 0, CH[0]).set(2, 1, CH[0]).set(17, 1, CH[0]);
  return s;
}

// ------------------------------------------------------------------ Essensglocke 10×10
function glocke(sw = 0) {
  const s = new Sprite(20, 20);
  s.box(2, 0, 16, 4, W, { r: 1 });
  s.rect(9, 4, 2, 3, W[1]).set(9, 4, W[2]);
  const dx = 2 * sw;
  s.part((p) => p.circle(9.5 - dx, 17.5, 1.5, GO[1]).set(9 - dx, 17, GO[3]), GO);
  s.part((p) => {
    spans(p, [[7, 8, 11], [8, 6, 13], [9, 5, 14], [10, 5, 14], [11, 5, 14], [12, 5, 14], [13, 4, 15], [14, 4, 15], [15, 3, 16], [16, 3, 16]].map(([y, a, b]) => [y, a + dx, b + dx]), GO[2]);
    p.shadeShape(GO[2], GO, { depth: 2 });
    p.rect(6 + dx, 9, 1, 4, GO[4]).rect(7 + dx, 9, 1, 3, GO[3]);
    p.rect(4 + dx, 15, 12, 1, GO[3]);
  }, GO);
  return s;
}

// ------------------------------------------------------------------ Rezepttafel 16×14
const REZEPTE = [
  { id: 'kuchen', zutaten: ['ei', 'mehl', 'milch'], geraet: 'ofen' },
  { id: 'pfannkuchen', zutaten: ['ei', 'mehl', 'milch'], geraet: 'herd' },
  { id: 'suppe', zutaten: ['moehre', 'tomate'], geraet: 'herd' },
  { id: 'smoothie', zutaten: ['beeren', 'milch'], geraet: 'mixer' },
  { id: 'toast', zutaten: [], geraet: 'toaster' },
  { id: 'kekse', zutaten: ['ei', 'mehl'], geraet: 'ofen' },
  { id: 'pizza', zutaten: ['kaese', 'mehl', 'tomate'], geraet: 'ofen' },
];

/** Gerät als 8×6-Bildchen (statt Farbpunkt). */
function geraetBild(s, g, x, y) {             // 6×5 HD-px (+ Umriss)
  if (g === 'ofen') s.part((p) => { p.rect(x, y, 6, 5, OVEN[2]); p.rect(x + 1, y + 2, 4, 2, OR[3]); p.rect(x, y, 6, 1, OVEN[3]); }, OVEN);
  else if (g === 'herd') s.part((p) => { p.rrect(x, y + 1, 6, 4, RE[2], 1); p.rect(x + 1, y, 4, 1, RE[1]); p.set(x + 1, y + 2, RE[4]); }, RE);
  else if (g === 'mixer') s.part((p) => { p.rect(x + 1, y, 4, 1, GL[2]); p.rect(x + 1, y + 1, 4, 1, PI[2]); p.rect(x, y + 2, 6, 3, RE[2]); p.set(x + 2, y + 3, WHITE); }, RE);
  else s.part((p) => { p.set(x + 1, y, TOAST[3]).set(x + 4, y, TOAST[3]); p.rrect(x, y + 1, 6, 4, STL[2], 1); p.rect(x + 1, y + 1, 4, 1, STL[3]); }, STL);
}

function tafel(r) {
  const s = new Sprite(32, 28);
  s.box(0, 0, 32, 28, W, { r: 1 });
  s.rect(2, 2, 28, 24, BOARD[2]).rect(2, 2, 28, 1, BOARD[1]).rect(2, 2, 1, 24, BOARD[1]);
  s.rect(2, 25, 28, 1, BOARD[3]);
  s.dither(24, 4, 5, 3, BOARD[3], { only: BOARD[2] });            // Kreidewisch
  if (r.zutaten.length) r.zutaten.forEach((z, i) => miniZutat(s, z, 5 + i * 8, 7));
  else s.part((p) => { p.rrect(6, 6, 14, 7, TOAST[2], 2); p.rect(7, 7, 12, 1, TOAST[3]); p.rect(9, 9, 2, 1, TOAST[1]).rect(13, 9, 2, 1, TOAST[1]); }, TOAST);
  // Kreidepfeil, darunter das Gerät, rechts das Gericht
  s.rect(5, 16, 8, 2, CR[3]);
  s.rect(11, 14, 2, 2, CR[3]).rect(13, 15, 2, 4, CR[3]).rect(11, 18, 2, 2, CR[3]);
  miniGericht(s, r.id, 18, 15);
  geraetBild(s, r.geraet, 5, 20);
  return s;
}

// ------------------------------------------------------------------ Zutaten 10×10
function zutat(z, roll = 0) {
  const s = new Sprite(20, 20);
  switch (z) {
    case 'apfel':
      s.part((p) => { p.circle(9.5, 13, 6.4, RE[2]); p.rect(9, 6, 2, 2, null); p.shadeEllipse(9.5, 13, 6.4, 6.4, RE); p.rect(6, 9, 2, 2, RE[4]); }, RE);
      s.part((p) => p.rect(9, 3, 2, 4, WAL[2]).set(9, 3, WAL[3]), WAL);
      s.part((p) => { p.poly([[12, 4], [16, 2], [17, 3], [13, 6]], LE[2]); p.set(13, 4, LE[3]); }, LE);
      break;
    case 'tomate':
      s.part((p) => { p.ellipse(9.5, 13, 7.5, 5.8, RE[2]); p.shadeEllipse(9.5, 13, 7.5, 5.8, RE); p.rect(5, 9, 2, 2, RE[4]); }, RE);
      s.part((p) => { p.poly([[5, 8], [9, 6], [9, 3], [11, 3], [11, 6], [15, 8], [11, 9], [9, 9]], GR[2]); p.set(10, 4, GR[3]); }, GR);
      break;
    case 'ei':
      s.part((p) => { p.ellipse(9.5, 11.5, 5.2, 7, CR[2]); p.shadeEllipse(9.5, 11.5, 5.2, 7, CR); p.rect(7, 7, 1, 2, CR[4]); }, CR);
      break;
    case 'milch':
      s.part((p) => {
        p.poly([[4, 6], [10, 1], [16, 6]], BL[2]);
        p.rect(4, 6, 12, 13, WHITE).rect(14, 7, 2, 12, PO[1]).rect(4, 7, 1, 11, GLINT);
        p.rect(4, 10, 12, 4, BL[2]).rect(4, 10, 12, 1, BL[3]).rect(14, 10, 2, 4, BL[1]);
        p.rect(9, 0, 2, 2, BL[1]);                                   // Verschluss
        p.set(9, 11, WHITE).rect(8, 12, 3, 1, WHITE);                // Tropfen
      }, BL);
      break;
    case 'mehl':
      s.part((p) => {
        p.rrect(2, 7, 16, 12, SACK[2], 3).rect(6, 3, 8, 5, SACK[2]);
        p.shadeShape(SACK[2], SACK, { depth: 2 });
        p.rect(6, 6, 8, 2, SACK[1]).rect(7, 6, 6, 1, W[2]);          // Schnur
        p.rect(6, 3, 8, 1, SACK[4]).set(4, 9, SACK[4]);
        p.rect(10, 12, 1, 5, GO[1]).rect(8, 11, 2, 1, GO[2]).rect(11, 11, 2, 1, GO[2]).rect(8, 13, 2, 1, GO[2]).rect(11, 13, 2, 1, GO[2]).rect(10, 9, 1, 2, GO[2]); // Ähre
      }, SACK);
      break;
    case 'moehre': {
      const dy = roll ? 1 : 0;
      s.part((p) => { p.poly([[1, 10 + dy], [14, 6 + dy], [15, 13 + dy]], OR[2]); p.shadeShape(OR[2], OR, { depth: 2 }); p.rect(6, 10 + dy, 2, 1, OR[1]).rect(10, 9 + dy, 2, 1, OR[1]); p.rect(9, 7 + dy, 3, 1, OR[3]); }, OR);
      s.part((p) => { p.rect(15, 5 + dy - roll, 2, 6, GR[2]); p.rect(17, 3 + dy, 1, 5, GR[1]); p.rect(14, 3 + dy + roll, 1, 3, GR[3]); p.set(16, 4 + dy, GR[3]); }, GR);
      break;
    }
    case 'kaese':
      s.part((p) => {
        p.poly([[2, 11], [12, 7], [18, 7], [18, 19], [2, 19]], YE[2]);
        p.shadeShape(YE[2], YE, { depth: 2 });
        spans(p, [[11, 3, 6], [10, 6, 9], [9, 9, 12], [8, 12, 17]], YE[3]);
        p.circle(7, 15, 1.4, YE[1]).circle(13, 12, 1.2, YE[1]).circle(14, 17, 1, YE[1]);
        p.rect(18, 8, 1, 11, YE[1]);
      }, YE);
      break;
    default: // beeren im Schälchen
      s.part((p) => { p.circle(6, 10, 3.6, LI[2]); p.shadeEllipse(6, 10, 3.6, 3.6, LI); }, LI);
      s.part((p) => { p.circle(14, 10, 3.6, BL[2]); p.shadeEllipse(14, 10, 3.6, 3.6, BL); }, BL);
      s.part((p) => { p.circle(10, 7, 3.6, LI[2]); p.shadeEllipse(10, 7, 3.6, 3.6, LI); p.set(9, 5, LI[4]); }, LI);
      s.part((p) => { spans(p, [[12, 2, 17], [13, 2, 17], [14, 3, 16], [15, 3, 16], [16, 4, 15], [17, 5, 14]], PO[3]); p.rect(3, 12, 14, 1, PO[4]); p.rect(14, 14, 2, 3, PO[1]); }, PO);
  }
  return s;
}

// ------------------------------------------------------------------ Gerichte 10×10 auf dem Teller
function teller(s) {
  s.part((p) => { p.rrect(1, 16, 18, 3, PO[3], 1); p.rect(2, 18, 16, 1, PO[1]); p.rect(3, 16, 4, 1, PO[4]); }, PO);
}
function gericht(g, { glanz = false, dampf = 0 } = {}) {
  const s = new Sprite(20, 20);
  teller(s);
  switch (g) {
    case 'kuchen':
      s.part((p) => { p.rect(3, 7, 14, 9, CAKE[2]); p.shadeShape(CAKE[2], CAKE, { depth: 1 }); p.rect(3, 12, 14, 1, CAKE[1]).rect(3, 13, 14, 1, PI[3]); }, CAKE);
      s.part((p) => { spans(p, [[5, 4, 15], [6, 3, 16], [7, 3, 16], [8, 3, 16], [9, 3, 6], [9, 9, 12], [10, 4, 5], [10, 10, 11]], PI[3]); p.rect(4, 5, 4, 1, PI[4]); p.rect(14, 7, 2, 2, PI[2]); }, PI);
      s.part((p) => { p.circle(9.5, 3, 2, RE[2]); p.set(9, 2, RE[4]); }, RE);
      break;
    case 'regenbogenkuchen':
      s.part((p) => { const RR = [RE, OR, YE, GR, BL]; for (let i = 0; i < 5; i++) p.rect(3, 6 + i * 2, 14, 2, RR[i][2]).rect(15, 6 + i * 2, 2, 2, RR[i][1]).set(3, 6 + i * 2, RR[i][3]); }, WAL[0]);
      s.part((p) => { spans(p, [[3, 6, 13], [4, 4, 15], [5, 3, 16]], WHITE); p.rect(5, 4, 3, 1, GLINT); p.set(8, 6, WHITE).set(13, 6, WHITE); }, CR);
      s.part((p) => p.rect(9, 0, 2, 2, PI[2]).set(9, 0, PI[4]), PI);
      break;
    case 'pfannkuchen':
      for (const [y, R] of [[12, HB], [9, HB], [6, HB]]) s.part((p) => { p.rrect(2, y, 16, 4, R[2], 2); p.rect(3, y, 12, 1, R[3]); p.rect(3, y + 3, 14, 1, R[1]); }, HB);
      s.part((p) => { p.rect(5, 6, 10, 1, WAL[2]).rect(4, 7, 12, 1, WAL[2]).rect(12, 8, 2, 3, WAL[2]).rect(12, 11, 1, 1, WAL[2]).rect(6, 8, 1, 2, WAL[2]); p.rect(6, 6, 3, 1, WAL[3]).set(12, 8, WAL[3]); }, WAL);
      s.part((p) => { p.rect(8, 3, 4, 3, YE[3]); p.rect(8, 3, 2, 1, YE[4]); p.rect(11, 4, 1, 2, YE[2]); }, YE);
      break;
    case 'suppe':
      s.part((p) => { spans(p, [[9, 2, 17], [10, 2, 17], [11, 3, 16], [12, 3, 16], [13, 4, 15], [14, 5, 14], [15, 7, 12]], WHITE); p.shadeShape(WHITE, CR, { depth: 1 }); p.rect(3, 12, 13, 1, BL[2]); }, CR);
      s.part((p) => { p.ellipse(9.5, 9.5, 6.5, 1.3, OR[2]); p.rect(5, 9, 3, 1, OR[3]).set(12, 10, OR[1]).set(9, 9, GR[2]); }, null);
      {
        const ph = dampf;
        for (const [x, y] of [[7, 5 - ph], [8, 4 - ph], [7, 3 - ph], [12, 4 + ph], [11, 3 + ph], [12, 2 + ph]]) s.set(x, y, WHITE);
      }
      break;
    case 'pizza':
      s.part((p) => {
        p.ellipse(9.5, 12, 9, 4.4, OR[3]);
        p.ellipse(9.5, 11.6, 7.3, 3.3, YE[2]);
        p.rect(5, 10, 3, 1, YE[3]);
        for (const [x, y] of [[5, 12], [11, 10], [13, 13], [8, 14]]) p.rect(x, y, 2, 2, RE[2]).set(x, y, RE[3]);
        p.rect(9, 11, 2, 1, GR[2]).set(15, 11, GR[2]);
        p.rect(3, 14, 14, 1, OR[1]).rect(5, 15, 10, 1, OR[1]);
      }, OR);
      break;
    case 'kekse':
      for (const [cx, cy] of [[5, 12.5], [14, 12.5], [9.5, 7.5]]) {
        s.part((p) => { p.circle(cx, cy, 3.9, CAKE[2]); p.shadeEllipse(cx, cy, 3.9, 3.9, CAKE); p.set(Math.round(cx) - 1, Math.round(cy), WAL[1]).set(Math.round(cx) + 1, Math.round(cy) + 2, WAL[1]).set(Math.round(cx) + 1, Math.round(cy) - 2, WAL[1]); }, CAKE);
      }
      break;
    case 'smoothie':
      s.part((p) => p.rect(12, 0, 2, 6, RE[2]).set(12, 0, RE[3]), RE);
      s.part((p) => {
        p.rect(5, 3, 10, 13, GL[2]);
        p.rect(6, 6, 8, 10, PI[2]).rect(6, 6, 8, 1, PI[3]).rect(13, 7, 1, 9, PI[1]);
        p.rect(5, 3, 1, 13, GL[3]).rect(14, 3, 1, 13, GL[1]);
        p.rect(7, 4, 1, 4, GLINT).set(8, 9, PI[4]);
      }, GL);
      break;
    default: // toast
      s.part((p) => {
        p.ellipse(6.5, 5, 3.6, 3, TOAST[2]).ellipse(12.5, 5, 3.6, 3, TOAST[2]).rrect(3, 5, 14, 11, TOAST[2], 2);
        p.ellipse(6.5, 5.6, 2.2, 1.6, TOAST[3]).ellipse(12.5, 5.6, 2.2, 1.6, TOAST[3]).rrect(5, 6, 10, 8, TOAST[3], 1);
        p.rect(5, 4, 3, 1, TOAST[4]).set(4, 6, TOAST[3]);
        p.rect(7, 8, 6, 4, YE[3]).rect(7, 8, 3, 1, YE[4]).rect(12, 9, 1, 3, YE[2]);
      }, TOAST);
  }
  if (glanz) s.sparkle(16, 3, GLINT, 1, YE[3]);
  return s;
}

// ------------------------------------------------------------------ Hand-Dinge
function itemZutat(z) {
  const s = new Sprite(10, 10);
  return miniZutat(s, z, 2, 2);                // Körper 2..7, Handpunkt (logisch x, y) = Pixel (4, 8)
}
function itemGericht(g) {
  const s = new Sprite(12, 13);
  return miniGericht(s, g, 1, 3);              // Teller Zeilen 9..10, Handpunkt = Pixel (5, 11)
}

// ------------------------------------------------------------------ Posen-Overlays
function loeffel() {                           // Holzlöffel, Stiel unten in der Hand
  const s = new Sprite(8, 14);
  s.part((p) => { p.rect(3, 6, 2, 7, W[1]).rect(3, 6, 1, 7, W[2]); }, W);
  s.part((p) => { p.ellipse(3.5, 3, 2.5, 3, W[2]); p.shadeEllipse(3.5, 3, 2.5, 3, W); }, W);
  return s;                                    // Handpunkt = Pixel (3, 12)
}
function handschuh() {                         // Topfhandschuh, Daumen nach oben
  const s = new Sprite(8, 8);
  s.part((p) => { p.rrect(1, 2, 5, 5, RE[2], 1); p.rect(5, 1, 2, 3, RE[2]); p.shadeShape(RE[2], RE, { depth: 1 }); p.set(2, 3, RE[4]); p.rect(1, 6, 5, 1, WHITE); }, RE);
  return s;                                    // Handpunkt = Pixel (3, 4)
}

// ------------------------------------------------------------------ Kochmütze je Kopfklasse
function muetze(k) {
  const pw = { k8: 16, k9: 18, k10: 20 }[k];   // Breite der Haube (logisch 8, 9, 10)
  const bw = pw - 4;
  const w = pw + 2, h = 14, cx = w / 2;
  const s = new Sprite(w, h);
  s.part((p) => {
    const l = cx - bw / 2;
    p.rect(l, 9, bw, 3, CR[2]).rect(l, 9, bw, 1, CR[1]).rect(l + 1, 10, bw - 2, 1, CR[3]);
  }, CR);
  s.part((p) => {
    const r = pw / 6;
    for (const [dx, dy, rr] of [[-pw / 3, 5, r + 0.6], [pw / 3 - 1, 5, r + 0.6], [0, 3.5, r + 1.4]]) p.circle(cx - 0.5 + dx, dy, rr, PO[3]);
    p.rect(cx - pw / 2 + 2, 5, pw - 4, 4, PO[3]);
    p.shadeShape(PO[3], [PO[0], PO[1], PO[3], PO[4], PO[4]], { depth: 1 });
    p.set(Math.round(cx - pw / 3) - 1, 3, GLINT).set(Math.round(cx) - 2, 1, GLINT);
    p.rect(Math.round(cx) + 2, 7, 3, 1, PO[2]);
  }, PO);
  return { s, pivot: { x: Math.round(cx) - 1, y: h } };
}

// ------------------------------------------------------------------ Symbole 14×14
function iconLoeffel() {
  const s = new Sprite(14, 14);
  s.part((p) => { p.thickLine(2, 12, 7, 7, 0.8, W[1]); }, W);
  s.part((p) => { p.ellipse(9.5, 4.5, 3, 3.4, W[2]); p.shadeEllipse(9.5, 4.5, 3, 3.4, W); }, W);
  return s;
}
function iconMuetze() {
  const s = new Sprite(14, 14);
  s.part((p) => { p.rect(3, 9, 8, 3, CR[2]).rect(3, 9, 8, 1, CR[1]); }, CR);
  s.part((p) => {
    p.circle(3.5, 5, 2.6, PO[3]); p.circle(9.5, 5, 2.6, PO[3]); p.circle(6.5, 3.5, 3, PO[3]);
    p.rect(3, 5, 8, 4, PO[3]);
    p.shadeShape(PO[3], [PO[0], PO[1], PO[3], PO[4], PO[4]], { depth: 1 });
    p.set(4, 3, GLINT);
  }, PO);
  return s;
}

// ------------------------------------------------------------------ Partikel
const ZFARBE = { apfel: RE, ei: CR, milch: PO, mehl: SACK, moehre: OR, tomate: RE, kaese: YE, beeren: LI };
function pTeig(R) {
  const s = new Sprite(4, 4);
  s.rrect(0, 0, 4, 4, R[2], 1).set(1, 1, R[3]).set(2, 2, R[1]).set(1, 0, R[3]);
  return s;
}
function pDuft(n) {
  const s = new Sprite(4, 6);
  const c = CR[1];
  if (n === 0) s.rect(0, 4, 2, 2, c).rect(2, 2, 2, 2, c).rect(0, 0, 2, 2, c);
  else s.rect(2, 4, 2, 2, c).rect(0, 2, 2, 2, c).rect(2, 0, 2, 2, c);
  return s;
}
function pKrume() {
  const s = new Sprite(3, 3);
  return s.rect(0, 0, 2, 2, TOAST[2]).set(0, 0, TOAST[3]).set(2, 1, TOAST[1]).set(1, 2, TOAST[1]);
}
function pZutat(z) {
  const s = new Sprite(8, 8);
  return miniZutat(s, z, 1, 2);
}

// ------------------------------------------------------------------ Blatt
const ZUTATEN = ['apfel', 'ei', 'milch', 'mehl', 'moehre', 'tomate', 'kaese', 'beeren'];
const GERICHTE = ['kuchen', 'pfannkuchen', 'suppe', 'pizza', 'kekse', 'smoothie', 'toast', 'regenbogenkuchen'];
const K = (n) => 'kochen:' + n;

const sheet = new Blatt('kochen');

sheet.add(K('arbeitsplatte'), arbeitsplatte(), { pivot: { x: 0, y: 38 } });
sheet.add(K('arbeitsplatte.ruehren.0'), arbeitsplatte({ wob: -1 }), { tag: K('arbeitsplatte.ruehren'), duration: 125, pivot: { x: 0, y: 38 } });
sheet.add(K('arbeitsplatte.ruehren.1'), arbeitsplatte({ wob: 1 }), { tag: K('arbeitsplatte.ruehren'), duration: 125, pivot: { x: 0, y: 38 } });
sheet.add(K('arbeitsplatte.teig'), arbeitsplatte({ teig: true }), { pivot: { x: 0, y: 38 } });

sheet.add(K('backofen'), backofen('aus'), { pivot: { x: 0, y: 34 } });
sheet.add(K('backofen.nacht'), backofen('nacht'), { pivot: { x: 0, y: 34 } });
sheet.add(K('backofen.an'), backofen('an'), { pivot: { x: 0, y: 34 } });
sheet.add(K('backofen.backen'), backofen('backen'), { pivot: { x: 0, y: 34 } });
for (const g of GERICHTE) for (let n = 1; n <= 3; n++) sheet.add(K(`backofen.inhalt.${g}.${n}`), ofenInhalt(g, n));

sheet.add(K('herd'), herd(), { pivot: { x: 0, y: 40 } });
sheet.add(K('herd.nacht'), herd({ nacht: true }), { pivot: { x: 0, y: 40 } });
for (const n of [0, 1]) sheet.add(K(`herd.an.${n}`), herd({ on: true, lid: n }), { tag: K('herd.an'), duration: 333, pivot: { x: 0, y: 40 } });
for (const n of [0, 1]) sheet.add(K(`herd.an.nacht.${n}`), herd({ on: true, nacht: true, lid: n }), { tag: K('herd.an.nacht'), duration: 333, pivot: { x: 0, y: 40 } });
sheet.add(K('herd.pfannkuchen'), pfannkuchen('hell'));
sheet.add(K('herd.pfannkuchen.braun'), pfannkuchen('braun'));
sheet.add(K('herd.pfannkuchen.kante'), pfannkuchen('kante'));

sheet.add(K('toaster'), toaster(), { pivot: { x: 0, y: 28 } });
sheet.add(K('toaster.an'), toaster({ drin: true }), { pivot: { x: 0, y: 28 } });
sheet.add(K('toaster.offen.halb'), toaster({ pop: 2 }), { pivot: { x: 0, y: 28 } });
sheet.add(K('toaster.offen'), toaster({ pop: 4 }), { pivot: { x: 0, y: 28 } });

sheet.add(K('mixer'), mixer(), { logical: [10, 14] });
sheet.add(K('mixer.nacht'), mixer({ nacht: true }), { logical: [10, 14] });
sheet.add(K('mixer.voll'), mixer({ voll: true }), { logical: [10, 14] });
sheet.add(K('mixer.voll.nacht'), mixer({ voll: true, nacht: true }), { logical: [10, 14] });
for (const n of [0, 1]) sheet.add(K(`mixer.an.${n}`), mixer({ lauf: true, wob: n }), { tag: K('mixer.an'), duration: 125, logical: [10, 14] });
for (const n of [0, 1]) sheet.add(K(`mixer.an.nacht.${n}`), mixer({ lauf: true, wob: n, nacht: true }), { tag: K('mixer.an.nacht'), duration: 125, logical: [10, 14] });

sheet.add(K('essensglocke'), glocke(0), { logical: [10, 10] });
[0, 1, 0, -1].forEach((sw, n) => sheet.add(K(`essensglocke.an.${n}`), glocke(sw), { tag: K('essensglocke.an'), duration: 130, logical: [10, 10] }));

sheet.add(K('rezepttafel'), tafel(REZEPTE[0]), { logical: [16, 14] });
for (const r of REZEPTE) sheet.add(K(`rezepttafel.${r.id}`), tafel(r), { logical: [16, 14] });

for (const z of ZUTATEN) sheet.add(K(z), zutat(z), { logical: [10, 10] });
for (const n of [0, 1]) sheet.add(K(`moehre.rollen.${n}`), zutat('moehre', n), { tag: K('moehre.rollen'), duration: 125, logical: [10, 10] });

for (const g of GERICHTE) {
  sheet.add(K(g), gericht(g), { logical: [10, 10] });
  sheet.add(K(`${g}.glanz`), gericht(g, { glanz: true }), { logical: [10, 10] });
}
for (const n of [0, 1]) sheet.add(K(`suppe.dampf.${n}`), gericht('suppe', { dampf: n }), { tag: K('suppe.dampf'), duration: 667, logical: [10, 10] });

for (const z of ZUTATEN) sheet.add(`item.${K(z)}`, itemZutat(z), { pivot: { x: 4, y: 8 } });
for (const g of GERICHTE) sheet.add(`item.${K(g)}`, itemGericht(g), { pivot: { x: 5, y: 11 } });

sheet.add(`pose.${K('ruehren')}.over`, loeffel(), { pivot: { x: 3, y: 12 } });
sheet.add(`pose.${K('backen')}.over`, handschuh(), { pivot: { x: 3, y: 4 } });

for (const k of ['k8', 'k9', 'k10']) { const m = muetze(k); sheet.add(`fig.kopf.${k}.${K('muetze')}`, m.s, { pivot: m.pivot }); }

sheet.add(`icon.${K('loeffel')}`, iconLoeffel());
sheet.add(`icon.${K('muetze')}`, iconMuetze());

sheet.add(`p.${K('teig')}`, pTeig(CR), { pivot: { x: 0, y: 0 } });
for (const z of ZUTATEN) sheet.add(`p.${K('teig')}.${z}`, pTeig(ZFARBE[z]), { pivot: { x: 0, y: 0 } });
for (const n of [0, 1]) sheet.add(`p.${K('duft')}.${n}`, pDuft(n), { tag: `p.${K('duft')}`, duration: 333, pivot: { x: 0, y: 4 } });
sheet.add(`p.${K('krume')}`, pKrume(), { pivot: { x: 0, y: 0 } });
for (const z of ZUTATEN) sheet.add(`p.${K('zutat')}.${z}`, pZutat(z), { pivot: { x: 3, y: 4 } });

const out = sheet.write(artDir(import.meta.url));
console.log(`kochen: ${sheet.items.length} Frames, ${JSON.stringify(out)}`);
if (process.argv.includes('--vorschau')) {
  // Prüfbögen nach Gruppen (gleich große Zellen je Bogen), Tag und Nacht nebeneinander
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const gruppen = {
    geraete: (n) => /^kochen:(arbeitsplatte|backofen|herd|toaster|mixer)(\.|$)/.test(n) && !/inhalt|pfannkuchen/.test(n),
    wand: (n) => /^kochen:(essensglocke|rezepttafel)/.test(n),
    dinge: (n) => /^kochen:[a-z]+(\.(glanz|rollen\.\d|dampf\.\d))?$/.test(n) && !/arbeitsplatte|backofen|herd|toaster|mixer|essensglocke|rezepttafel/.test(n),
    klein: (n) => /inhalt|herd\.pfannkuchen|^item\.|^pose\.|^fig\.|^icon\.|^p\./.test(n),
  };
  for (const [g, f] of Object.entries(gruppen)) {
    const items = sheet.items.filter((i) => f(i.name)).map((i) => i.sprite);
    console.log(contactSheet(join(dir, `kochen-${g}.png`), items, { scale: g === 'geraete' ? 4 : 5, cols: g === 'klein' ? 10 : 6, night: true }));
  }
}
