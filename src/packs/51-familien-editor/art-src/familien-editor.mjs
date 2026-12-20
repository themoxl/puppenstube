// HD-Grafik des Packs „Familienbuch“ (src/packs/51-familien-editor.js), plan/04 H2 Teil 1.
// Start: node src/packs/51-familien-editor/art-src/familien-editor.mjs [--vorschau]
// Schreibt zwei Blätter nach ../art/:
//   familien-editor.png/.json  feste Farben (Typen, Hand-Ding, Symbole, Partikel, Kacheln der Tafeln)
//   figur.png/.json            mit Schlüsselrampen (plan/04 §2.5, §3.3), wird zur Laufzeit umgefärbt
//
// Bestand (Frame-Name → Herkunft im Pack-Code). Alle Größen in Sprite-px (= 2× logisch).
//
// Blatt familien-editor
//   familien-editor:familienwand          Typ WAND 22×14 (wall 30), draw(): Holzbrett mit Nägeln + 4 Bildkärtchen;
//                                          leere Plätze mit Herzchen. 44×28, Anker unten links.
//                                          Die Bewohner-Porträts (Farben je Figur) legt der Code darüber:
//                                          Kärtchen n an Sprite (4 + 10n, 6), siehe figur-Blatt.
//   familien-editor:koffer                 Typ KOFFER 12×9, s.open == 0: zu, Griff oben, Füßchen unter y+h.
//   familien-editor:koffer.offen           s.open > 0 (1,6 → 0): Deckel hoch (2 logische px über dem Rechteck),
//                                          Kleider schauen heraus. Beide 24×24, Pivot (0, 22): 4 px Überstand
//                                          oben (Deckel), 2 px unten (Füßchen).
//   item.familien-editor:koffer            items[KOFFER].draw(x, y, dir) 7×7 an der Hand, Riemen je dir
//                                          (gezeichnet für dir > 0, gespiegelt für dir < 0). 14×14,
//                                          Pivot = Griff (6, 0) = F.handR. Auch für kofferBild() (Plus-Kachel,
//                                          Ablage-Kachel, Vorschaukarte), dort linke obere Ecke = (x, y).
//   icon.familien-editor:<name>            ICONS 7×7 → 14×14: buch, familie, ablage, stern, stufe, haut, frisur,
//                                          haarfarbe, kleid, extras, mund, herz, haken, wuerfel, plus, winken, koffer,
//                                          geschlecht (Reiter Mädchen/Junge, plan/08: zwei Köpfe, lang und kurz),
//                                          bart (Reiter Bart, nur erwachsen/senior: Gesicht mit Bart).
//                                          Bisher einfarbig ink (außer haken, koffer), jetzt farbig mit Umriss.
//   p.familien-editor:konfetti.<0-5>       particles[KONFETTI] 2×1 in KONF[seed] (pink, blau, gelb, grün, lila,
//                                          orange) → 4×2; Auswahl über p.seed, kein Animations-Tag.
//   ui.familien-editor:plus                plusKachel(): grünes Plus 20×20 → 40×40 (Funkeln bleibt Code/p.sparkle).
//   ui.familien-editor:tuer                ablageKachel(): Glastür im Hintergrund 16×34 → 32×68.
//   ui.familien-editor:koennen.<k>         koennenKachel(): Farbfeld 4×4 je Können (kochen, malen, musik, sport,
//                                          lernen, gaertnern, basteln) → 8×8.
//   ui.familien-editor:punkt.an / .aus     koennenKachel(): Stufenpunkt 3×3 gelb / grau → 6×6.
//
// Blatt figur (Schlüsselrampen KEY.skin/hair/cloth1, Wange, Augen, Mund; plan/04 §3.3)
//   fig.haar.<k8|k9|k10>.familien-editor:<bob|locken|dutt|zopf>.vorn
//                                          looks.hairStyle f(hx, hy, hw, col, hh), Haar in KEY.hair (Schleife am
//                                          Zopf fest rot wie bei pigtails). Rahmen (2hw+12)×(2hh+14), Pivot
//                                          (6 + hw, 10) = Mitte oben des Kopfs ohne Umriss (hx + hw/2, hy): so
//                                          setzt der Kern (hd/figuren) Haare, Bart und Zubehör an.
//                                          Kein .hinten: Heute liegen alle vier Frisuren vor dem Kopf.
//   fig.zub.<k8|k9|k10>.familien-editor:brille           looks.accessory brille(F, c): Gläser vor den Augen (inkSoft)
//   fig.zub.<k8|k9|k10>.familien-editor:sommersprossen   looks.accessory sommersprossen(F, c): Tupfen in KEY.skin[0]
//                                          (heute mix(Haut, braun)); Rahmen und Pivot wie bei den Haaren.
//   fig.familien-editor:portraet           Porträt eines Bewohners auf dem Kärtchen 4×9 → 8×18 (Haut, Haar, Hemd
//                                          umgefärbt nach c.look und Outfit).
//   fig.familien-editor:portraet.wink.<0|1>  s.open > 0: Porträt winkt (Hand), wippt (S.time·4 + n) % 2;
//                                          frameTag fig.familien-editor:portraet.wink, 250 ms. Präfix fig., weil
//                                          die Frames den Kleidungs-Marker KEY.cloth1 tragen (Vertrag 14).
//   fig.familien-editor:portraet.wimpern[.wink.<0|1>]  dasselbe mit Wimpern (look.geschlecht 'w', nicht Baby;
//                                          plan/08 §2), gleiche Umfärbe-Gruppe (Präfix portraet).
//   fig.familien-editor:silhouette.<stufe> silhouette() im Stufen-Reiter (baby liegend, sonst nach PS.R.stages),
//                                          in KEY.cloth1 (Laufzeit: Hemdfarbe oder Grau). Pivot = Fußpunkt (cx, fy).
//   ui.familien-editor:stimme.<0|1|2>      Stimmen-Kachel: Gesicht 22×18 → 44×36 in KEY.skin, Mund klein/mittel/groß.
//
// Nicht als Bild (bleibt Code oder Kern): Posen auspacken/anschauen/winken (nur arms/bob/face, kein draw/overlay),
// Knöpfe (Kern ui.knopf + icon.*), Vorschaukarte und Kachelleiste (Kern ui.panel/ui.kachel/ui.punkt), Funkeln,
// Notenpunkt, Markierung (gelbe Fläche), Farbfelder für Haut/Haar (A.box in Laufzeitfarbe), looks.skin/hair (Farben).
import { Sprite, RAMPS, PAL, mix, resolve, hd } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const ID = 'familien-editor';
const N = (s) => `${ID}:${s}`;
const OUT = artDir(import.meta.url);
const VORSCHAU = process.argv.includes('--vorschau');

// ---------------------------------------------------------------- Schlüsselrampen (plan/04 §3.3)
// rampFrom(base) = [→SHADE 0,45, →SHADE 0,22, base, →#fff4e0 0,30, →#fff4e0 0,62] (= PS.Sprites.ramp zur Laufzeit)
const SHADE = '#5a3f78', WARM = '#fff4e0';
const rampFrom = (b) => Object.freeze([mix(b, SHADE, 0.45), mix(b, SHADE, 0.22), resolve(b), mix(b, WARM, 0.3), mix(b, WARM, 0.62)]);
// HD-Einbau: Werte wie FIG_KEY in src/core/41-figuren.js (hd/figuren, handgezeichnete Rampen), damit die
// Umfärbe-Sätze der Figuren (PS.Art.figMap) alle fünf Töne treffen; 51-familien-editor.js hat dieselbe Tabelle.
const KEY = {
  skin: Object.freeze(['#a8604f', '#e3a98d', '#f6d0b1', '#fde3cc', '#fff4e8']),
  hair: Object.freeze(['#4e2828', '#6e3a2c', '#8a4b2a', '#ad6838', '#cf8b52']),
  cloth1: Object.freeze(['#652f6e', '#a13ea7', '#c040b8', '#d67ec0', '#ecc2e1']),
  cheek: '#f7a3a3',
  eye: '#3b2a2b',
  mouth: '#a3443e',
};

// Köpfe (plan/04 §6.1): Kopfklasse → [hw, hh] logisch
const HEADS = { k8: [8, 7], k9: [9, 8], k10: [10, 9] };
const OX = 6, OY = 10;   // linke obere Kopfecke im Rahmen (Sprite-px)

// ---------------------------------------------------------------- Hilfen
/** Umriss-Pixel unterhalb der Stirnfransen im Gesicht wieder entfernen (Augen frei, Fransen enden weich). */
function freeFace(s, W, H, fromY, col) {
  const c = resolve(col);
  for (let y = OY + fromY; y < OY + H; y++) for (let x = OX + 1; x < OX + W - 1; x++) if (s.get(x, y) === c) s.set(x, y, null);
}

/** Haar-Glanz: kurzer Strähnenbogen oben links. */
function hairGloss(p, x, y, len) {
  p.rect(x + 1, y, len, 1, KEY.hair[4]);
  p.set(x, y + 1, KEY.hair[3]).rect(x + 1, y + 1, Math.max(1, len - 2), 1, KEY.hair[3]);
}

// ---------------------------------------------------------------- Frisuren (looks.hairStyle)
function hairBob(k) {
  const [hw, hh] = HEADS[k], W = 2 * hw, H = 2 * hh, K = KEY.hair;
  const s = new Sprite(W + 12, H + 14);
  const side = 2 * (hh - 2);                                   // Seitensträhnen bis zum Kinn
  s.part((p) => {
    p.rrect(OX - 1, OY - 4, W + 2, 8, K[2], 3);                  // Haube
    p.rrect(OX - 2, OY + 1, 4, side, K[2], 1);                   // Seiten
    p.rrect(OX + W - 2, OY + 1, 4, side, K[2], 1);
    p.shadeShape(K[2], K, { depth: 1, highlight: 1 });
    for (let x = 3; x < W - 2; x += 4) p.set(OX + x, OY + 3, null);   // Fransen
    p.rect(OX + 2, OY + 2, W - 4, 1, K[1]);
    p.set(OX + Math.floor(W / 2) + 1, OY - 2, K[1]).set(OX + Math.floor(W / 2) + 1, OY - 1, K[1]);   // Scheitel
    p.rect(OX - 1, OY + side - 2, 2, 1, K[3]);                   // Spitzen nach innen, Licht
    hairGloss(p, OX + 1, OY - 3, Math.floor(W / 2) - 3);
  }, K[0]);
  freeFace(s, W, H, 4, K[0]);
  return s;
}

function hairLocken(k) {
  const [hw, hh] = HEADS[k], W = 2 * hw, H = 2 * hh, K = KEY.hair;
  const s = new Sprite(W + 12, H + 14);
  s.part((p) => {
    p.rrect(OX - 2, OY - 4, W + 4, 7, K[1], 3);                  // Grund zwischen den Locken
    p.rect(OX - 4, OY + 1, 4, 6, K[1]).rect(OX + W, OY + 1, 4, 6, K[1]);
    const curl = (cx, cy, r) => p.shadeEllipse(cx, cy, r, r, K);
    const n = Math.max(3, Math.round((W + 4) / 5));
    for (let i = 0; i < n; i++) curl(OX - 1 + (i * (W + 2)) / (n - 1), OY - 3, 2.3);    // obere Reihe
    curl(OX - 2.5, OY + 2, 2); curl(OX + W + 1.5, OY + 2, 2);                          // Seiten
    curl(OX - 2.5, OY + 5.5, 1.8); curl(OX + W + 1.5, OY + 5.5, 1.8);
    const m = Math.max(2, Math.round(W / 5));
    for (let i = 0; i < m; i++) curl(OX + 2 + (i * (W - 4)) / (m - 1), OY + 0.5, 1.8);  // Stirnlocken
    p.set(OX + 2, OY - 4, K[4]).set(OX - 3, OY + 1, K[4]).set(OX + W - 5, OY - 1, K[4]);   // Lichtpunkte wie heute
  }, K[0]);
  freeFace(s, W, H, 4, K[0]);
  return s;
}

function hairDutt(k) {
  const [hw, hh] = HEADS[k], W = 2 * hw, H = 2 * hh, K = KEY.hair;
  const s = new Sprite(W + 12, H + 14);
  const bx = OX + W / 2 - 0.5;
  s.part((p) => {                                               // Dutt (hinten oben)
    p.shadeEllipse(bx, OY - 6, 4, 3, K);
    p.set(Math.round(bx) - 2, OY - 8, K[4]);
    p.line(Math.round(bx) - 1, OY - 5, Math.round(bx) + 2, OY - 7, K[1]);
  }, K[0]);
  s.part((p) => {                                               // glatt gekämmte Haube
    p.rrect(OX - 1, OY - 3, W + 2, 5, K[2], 2);
    p.rect(OX - 2, OY + 1, 2, 4, K[2]).rect(OX + W, OY + 1, 2, 4, K[2]);
    p.shadeShape(K[2], K, { depth: 1, highlight: 1 });
    p.line(OX + 2, OY + 1, OX + Math.floor(W / 2) - 2, OY - 2, K[1]);       // Kammstriche
    p.line(OX + W - 3, OY + 1, OX + Math.floor(W / 2) + 2, OY - 2, K[1]);
    hairGloss(p, OX + 1, OY - 2, Math.floor(W / 2) - 4);
    p.rect(Math.round(bx) - 3, OY - 3, 6, 1, K[1]);              // Haargummi-Ansatz
  }, K[0]);
  freeFace(s, W, H, 3, K[0]);
  return s;
}

function hairZopf(k) {
  const [hw, hh] = HEADS[k], W = 2 * hw, H = 2 * hh, K = KEY.hair, Rd = RAMPS.red;
  const s = new Sprite(W + 12, H + 14);
  for (const [cy, dx] of [[3.5, 0], [7, 0.5], [10.5, 0]]) {     // Zopf aus drei Gliedern, oben nach unten
    s.part((p) => {
      p.shadeEllipse(OX + W + 1.5 + dx, OY + cy, 2.2, 2.2, K);
      p.line(OX + W + dx, OY + cy + 1, OX + W + 2 + dx, OY + cy - 1, K[1]);
    }, K[0]);
  }
  s.part((p) => {                                               // Zopfende unter der Schleife
    p.rect(OX + W + 1, OY + 14, 2, 2, K[2]).set(OX + W + 1, OY + 14, K[3]);
  }, K[0]);
  s.part((p) => {                                               // Schleife (fest rot wie bei pigtails)
    p.rect(OX + W - 1, OY + 12, 3, 2, Rd[2]).rect(OX + W + 3, OY + 12, 3, 2, Rd[2]);
    p.rect(OX + W + 2, OY + 12, 1, 2, Rd[1]);
    p.set(OX + W - 1, OY + 12, Rd[3]).set(OX + W + 3, OY + 12, Rd[3]);
  }, Rd[0]);
  s.part((p) => {                                               // Haube
    p.rrect(OX - 1, OY - 4, W + 2, 8, K[2], 3);
    p.rrect(OX - 2, OY + 1, 2, 6, K[2], 0);
    p.rect(OX + W - 2, OY, 4, 3, K[2]);                          // Ansatz zum Zopf
    p.shadeShape(K[2], K, { depth: 1, highlight: 1 });
    for (let x = 3; x < W - 2; x += 4) p.set(OX + x, OY + 3, null);
    p.rect(OX + 2, OY + 2, W - 4, 1, K[1]);
    hairGloss(p, OX + 1, OY - 3, Math.floor(W / 2) - 3);
    p.set(OX + W + 2, OY + 6, K[4]);                              // Licht wie heute (hx+hw+1, hy+3)
  }, K[0]);
  freeFace(s, W, H, 4, K[0]);
  return s;
}

// ---------------------------------------------------------------- Zubehör (looks.accessory)
/** Augenpositionen wie PS.Art.face für dir > 0 (Sprite-px relativ zur Kopfecke). */
function eyesOf(hw, hh) {
  const narrow = hw <= 8, d = 1;
  const ex1 = (narrow ? 1 : 2) + d, ex2 = hw - (narrow ? 3 : 4) + d, ey = Math.floor(hh / 2);
  return { x1: 2 * ex1, x2: 2 * ex2, y: 2 * (ey - 1), cheekY: 2 * (ey + 1) };
}

function brille(k) {
  const [hw, hh] = HEADS[k], W = 2 * hw, H = 2 * hh;
  const s = new Sprite(W + 12, H + 14);
  const e = eyesOf(hw, hh);
  const lw = Math.max(5, Math.min(7, e.x2 - e.x1 - 1)), lh = 6;   // Glas je Auge, 1 px Steg dazwischen
  const rim = 'inkSoft';
  let first = 0;
  for (const ex of [e.x1, e.x2]) {
    const x = OX + ex - 2, y = OY + e.y - 1;
    if (!first) first = x;
    s.rrect(x, y, lw, lh, rim, 1);
    s.rect(x + 1, y + 1, lw - 2, lh - 2, null);                     // Glas bleibt frei (Augen sichtbar)
    s.set(x + lw - 2, y + 1, 'glass3');                             // Glanz
  }
  s.set(first + lw, OY + e.y, rim);                                 // Steg
  s.rect(first - 2, OY + e.y, 2, 1, rim);                           // Bügel zum Ohr
  return s;
}

function sommersprossen(k) {
  const [hw, hh] = HEADS[k], W = 2 * hw, H = 2 * hh;
  const s = new Sprite(W + 12, H + 14);
  const e = eyesOf(hw, hh), c = KEY.skin[0], y = OY + e.cheekY;
  for (const [dx, dy] of [[2, 2], [4, 1], [4, 3]]) {
    s.set(OX + dx, y + dy, c);
    s.set(OX + W - 1 - dx, y + dy, c);
  }
  return s;
}

// ---------------------------------------------------------------- Familienwand
const WOOD = RAMPS.wood, CREAM = RAMPS.cream, PINK = RAMPS.pink;

function familienwand() {
  const s = hd(22, 14);                                          // 44×28
  s.part((p) => {                                                // Brett
    p.rect(0, 0, 44, 28, WOOD[2]);
    p.rect(0, 0, 44, 1, WOOD[3]).rect(0, 0, 1, 28, WOOD[3]);
    p.rect(1, 1, 42, 1, WOOD[4]);
    p.rect(0, 27, 44, 1, WOOD[1]).rect(43, 0, 1, 28, WOOD[1]);
    p.rect(1, 25, 42, 1, WOOD[1]);                                // Fuge unten (Leiste)
    for (const [x, y, w] of [[3, 3, 5], [30, 24, 6], [17, 2, 4]]) p.rect(x, y, w, 1, WOOD[1]);   // Maserung
  }, WOOD[0]);
  for (let n = 0; n < 4; n++) leeresBild(s, 4 + 10 * n, 6);
  for (const x of [6, 36]) {                                     // Nägel (heute (3,2) und (w-4,2))
    s.rect(x, 3, 2, 2, 'steel2').set(x, 3, 'steel4').set(x + 1, 4, 'steel1');
  }
  return s;
}

/** Kärtchen 8×18 mit Herzchen (leerer Platz) direkt ins Brett. */
function leeresBild(s, x, y) {
  karte(s, x, y);
  s.ascii([
    '##..##',
    '######',
    '######',
    '.####.',
    '..##..',
  ], { '#': PINK[2] }, x + 1, y + 6);
  s.set(x + 1, y + 6, PINK[3]).set(x + 2, y + 7, PINK[4]).rect(x + 4, y + 9, 2, 1, PINK[1]).set(x + 5, y + 8, PINK[1]);
}

function karte(s, x, y) {
  s.rect(x, y, 8, 18, CREAM[3]);
  s.rect(x, y, 8, 1, 'white').rect(x + 7, y, 1, 18, CREAM[1]).rect(x, y + 17, 8, 1, CREAM[1]);
  s.rect(x + 8, y + 1, 1, 18, WOOD[1]).rect(x + 1, y + 18, 8, 1, WOOD[1]);   // Schatten aufs Brett
}

/** Porträt eines Bewohners 8×18 (Schlüsselfarben), up = wippt hoch, wink = Hand hoch, wimpern = Mädchen/Frau (plan/08). */
function portraet(up, wink, wimpern) {
  const s = new Sprite(8, 18);
  s.rect(0, 0, 8, 18, CREAM[3]).rect(0, 0, 8, 1, 'white').rect(7, 0, 1, 18, CREAM[1]).rect(0, 17, 8, 1, CREAM[1]);
  const o = up ? -2 : 0, S = KEY.skin, Hh = KEY.hair, Cl = KEY.cloth1;
  // Schultern
  s.rrect(0, 12 + o, 8, 6 - o, Cl[2], 1);
  s.rect(1, 12 + o, 6, 1, Cl[3]).rect(0, 16, 8, 1, Cl[1]).rect(7, 13 + o, 1, 4 - o, Cl[1]);
  s.rect(3, 12 + o, 2, 1, S[1]);                                   // Halsausschnitt
  s.rect(3, 10 + o, 2, 2, S[1]);                                   // Hals
  // Gesicht
  s.rrect(1, 3 + o, 6, 7, S[2], 1);
  s.rect(6, 4 + o, 1, 5, S[1]).set(2, 9 + o, S[1]).rect(3, 9 + o, 3, 1, S[1]);
  s.rect(2, 6 + o, 1, 2, KEY.eye).rect(5, 6 + o, 1, 2, KEY.eye);
  if (wimpern) s.set(1, 5 + o, KEY.eye).set(6, 5 + o, KEY.eye);    // Wimpern: je ein Strich schräg außen über dem Auge
  s.set(1, 8 + o, KEY.cheek).set(6, 8 + o, KEY.cheek);
  s.rect(3, 8 + o, 2, 1, KEY.mouth);
  // Haare
  s.rrect(1, 1 + o, 6, 3, Hh[2], 1).rect(0, 3 + o, 1, 3, Hh[1]).rect(7, 3 + o, 1, 3, Hh[1]);
  s.rect(2, 1 + o, 3, 1, Hh[3]).set(2, 2 + o, Hh[4]).rect(1, 3 + o, 6, 1, Hh[1]);
  if (up) s.rect(0, 16, 8, 2, Cl[2]).rect(0, 17, 8, 1, Cl[1]);
  if (wink) {                                                      // winkende Hand rechts neben dem Kopf
    s.rect(6, 9 + o, 2, 3, S[2]).set(7, 9 + o, S[3]).set(6, 11 + o, S[1]);
    s.rect(6, 12 + o, 2, 2, Cl[2]);
  }
  return s;
}

// ---------------------------------------------------------------- Koffer
const RED = RAMPS.red, GRIFF = RAMPS.charcoal, GOLD = RAMPS.gold;

/** Kofferkörper w×h ab (x, y): rot, Riemen, Schloss, Aufkleber. */
function kofferKoerper(s, x, y, w, h, { riemen = [6, 16], schloss = 12, aufkleber = true } = {}) {
  s.part((p) => {
    p.rrect(x, y, w, h, RED[2], 2);
    p.shadeShape(RED[2], RED, { depth: 1, highlight: 1 });
    p.rect(x + 2, y + 1, w - 6, 1, RED[4]);
    p.rect(x + 1, y + 4, w - 2, 1, RED[1]);                          // Deckelfuge
    for (const rx of riemen) p.rect(x + rx, y + 1, 2, h - 2, RED[1]).rect(x + rx, y + 1, 1, h - 2, RED[0]);
    if (aufkleber) p.rect(x + w - 6, y + h - 6, 3, 3, 'teal2').set(x + w - 6, y + h - 6, 'teal4').set(x + w - 4, y + h - 4, 'teal1');
  }, RED[0]);
  s.rect(x + schloss - 1, y + 3, 3, 3, GOLD[2]).set(x + schloss - 1, y + 3, GOLD[4]).set(x + schloss + 1, y + 5, GOLD[1]);
  s.rect(x + schloss - 1, y + 6, 3, 1, GOLD[0]);
}

function kofferTyp(offen) {
  const s = new Sprite(24, 24);                                   // logisch 12×9 ab Zeile 4, Füßchen 22–23
  for (const fx of [2, 18]) s.rect(fx, 22, 4, 2, GRIFF[2]).rect(fx, 22, 4, 1, GRIFF[3]);
  if (offen) {
    s.part((p) => {                                               // Deckel steht hinten hoch
      p.rect(2, 0, 20, 4, RED[1]);
      p.rect(3, 1, 18, 2, RED[0]);
      p.rect(2, 0, 20, 1, RED[2]);
    }, RED[0]);
    s.part((p) => {                                               // blaues Hemd
      p.rrect(3, 5, 7, 5, 'blue2', 1).rect(4, 5, 5, 1, 'blue3').rect(6, 6, 1, 3, 'blue1');
    }, RAMPS.blue);
    s.part((p) => {                                               // rosa Kleidchen mit Tupfen
      p.rrect(11, 3, 7, 7, 'pink2', 1).rect(12, 3, 5, 1, 'pink3').set(13, 5, 'pink4').set(15, 7, 'pink4').set(13, 8, 'pink1');
    }, RAMPS.pink);
    s.part((p) => {                                               // gelbes Entchen
      p.shadeEllipse(19.5, 7, 2, 2, RAMPS.yellow).set(21, 6, 'ink').set(21, 8, 'orange2');
    }, RAMPS.yellow);
    kofferKoerper(s, 0, 9, 24, 13, { schloss: 12 });
    s.rect(1, 9, 22, 1, RED[1]);                                   // offene Kante
  } else {
    s.part((p) => {                                               // Griff
      p.rect(8, 4, 8, 2, GRIFF[2]).rect(8, 6, 2, 2, GRIFF[2]).rect(14, 6, 2, 2, GRIFF[2]);
      p.rect(9, 4, 6, 1, GRIFF[3]);
    }, GRIFF[0]);
    kofferKoerper(s, 0, 8, 24, 14, { schloss: 12 });
  }
  return s;
}

function kofferHand() {
  const s = new Sprite(14, 14);                                   // x0 = x − 3 → Griff bei Sprite-x 6
  s.part((p) => {
    p.rect(4, 0, 6, 2, GRIFF[2]).rect(4, 2, 2, 2, GRIFF[2]).rect(8, 2, 2, 2, GRIFF[2]);
    p.rect(5, 0, 4, 1, GRIFF[3]);
  }, null);
  s.part((p) => {
    p.rrect(1, 4, 12, 9, RED[2], 1);
    p.shadeShape(RED[2], RED, { depth: 1, highlight: 1 });
    p.rect(2, 5, 3, 1, RED[4]);
    p.rect(1, 7, 12, 1, RED[1]);                                    // Deckelfuge
    p.rect(4, 5, 1, 7, RED[0]).rect(10, 5, 1, 7, RED[1]);           // Riemen (dir > 0: vorn links kräftiger)
  }, RED[0]);
  s.rect(6, 7, 2, 2, GOLD[2]).set(6, 7, GOLD[4]).set(7, 8, GOLD[1]);
  return s;
}

// ---------------------------------------------------------------- Symbole 14×14
const ICON = {};
function icon(name, rows, legend) {
  const s = new Sprite(14, 14);
  s.ascii(rows, legend);
  ICON[name] = s;
}
// Keine Schlüsselfarben hier (skin2, hairBrown2, cheek sind Mitten von KEY.*): Haut skinTan, Wange coral3.
// Legenden: o = Umriss (dunkelster Rampenton), 1 Schatten, 2 Grund, 3 Licht, 4 Glanz; weitere Buchstaben je Symbol
const L = (ramp, more = {}) => ({ o: ramp[0], 1: ramp[1], 2: ramp[2], 3: ramp[3], 4: ramp[4], ...more });

icon('buch', [
  '....oooooo....',
  '...ohhhhhho...',
  '...oh3hhhho...',
  '...ohssssho...',
  '...osesseso...',
  '...ocssssco...',
  '....osmmso....',
  'oooooooooooooo',
  'o334441144433o',
  'o322221122223o',
  'o322221122221o',
  'o222221122211o',
  'orrrrrrrrrrrro',
  '.oooooooooooo.',
], { o: 'ink', h: 'hairBrown1', 4: 'white', 3: 'cream4', 2: 'cream2', 1: 'cream1', s: 'skinTan2', e: 'ink', c: 'coral3', m: 'mouth', r: 'red2' });

icon('familie', [
  '..oooo........',
  '.ohhhho.......',
  '.osesso..ooo..',
  '.ossssoo.oyyo.',
  '..oooo..oseso.',
  '.obbbbo..osso.',
  'ob3bbbbo.oooo.',
  'obbbbbbooppppo',
  'obbbbb1oop3ppo',
  '.obbbbo.oppp1o',
  '.obbb1o.oppp1o',
  '..o..o...o..o.',
  '..o..o...o..o.',
  '..............',
].map((r) => r.slice(0, 14).padEnd(14, '.')), { o: 'ink', h: 'hairBrown1', y: 'hairBlond2', s: 'skinTan2', e: 'ink', b: 'blue2', 3: 'blue3', 1: 'blue1', p: 'pink2' });

icon('ablage', [
  '....oooooo....',
  '....o2222o....',
  '.oooooooooooo.',
  'o433333333332o',
  'o322222222221o',
  'o3222oyyo2221o',
  'o322222222221o',
  'oooooooooooooo',
  'o322222222221o',
  'o3222oyyo2221o',
  'o322222222221o',
  'o211111111111o',
  '.oooooooooooo.',
  '..............',
], L(RAMPS.wood, { y: 'gold2' }));

icon('stern', [
  '......oo......',
  '.....o34o.....',
  '.....o32o.....',
  '....o3322o....',
  'oooo332222oooo',
  'o4332222221110',
  '.o32222221110.',
  '..o222222110..',
  '...o2222210...',
  '...o2221121o..',
  '..o2221o1121o.',
  '..o221o.o111o.',
  '.o11oo...oo11o',
  '.ooo.......ooo',
].map((r) => r.replace(/0/g, 'o').slice(0, 14).padEnd(14, '.')), L(RAMPS.yellow, { o: 'gold0' }));

icon('stufe', [
  '.........ooo..',
  '........osseo.',
  '..ooo...ossso.',
  '.ossso...ooo..',
  '.oseso..ottto.',
  '..ooo..ot3ttto',
  '.olllo.otttttо',
  'ol3lllootttt1o',
  'ollll1o.ottto.',
  '.olllo..otttо.',
  '..o.o...o..o..',
  '..o.o...o..o..',
  '........o..o..',
  '..............',
].map((r) => r.replace(/о/g, 'o').slice(0, 14).padEnd(14, '.')), { o: 'ink', s: 'skinTan2', e: 'ink', l: 'lilac2', t: 'teal2', 3: 'teal3', 1: 'teal1' });
// (Klein und Groß: die Lebensstufen)

icon('haut', [
  '....oooooo....',
  '..oo344222oo..',
  '.o3322222221o.',
  '.o3222222221o.',
  'o322e2222e221o',
  'o32ee2222ee21o',
  'o322222222221o',
  'o2c22222222c1o',
  'o222m2222m211o',
  '.o222mmmm2211o',
  '.o1222222211o.',
  '..oo111111oo..',
  '....oooooo....',
  '..............',
].map((r) => r.slice(0, 14).padEnd(14, '.')), L(RAMPS.skinTan, { e: 'ink', c: 'coral3', m: 'mouth' }));

icon('frisur', [
  '...oooooooo...',
  '..o33422222o..',
  '.o3222222221o.',
  'o322222222221o',
  'o22osssssso21o',
  'o2osessssesoo1o',
  'o2osssssssso1o',
  'o2ocssssssco1o',
  'o2oosssmsso11o',
  'o22.ossssoo11o',
  'o221.oooo.111o',
  '.o21......11o.',
  '..oo......oo..',
  '..............',
].map((r) => r.slice(0, 14).padEnd(14, '.')), L(RAMPS.hairBlond, { s: 'skinTan2', e: 'ink', c: 'coral3', m: 'mouth' }));

icon('haarfarbe', [
  '......oo......',
  '.....o32o.....',
  '.....o32o.....',
  '....o3222o....',
  '....o3222o....',
  '...o342221o...',
  '...o322221o...',
  '..o32222221o..',
  '..o3222222 1o.',
  '..o2222222 1o.',
  '..o22222221 o.',
  '...o222211o...',
  '....oo11oo....',
  '......oo......',
].map((r) => r.replace(/ /g, '1').slice(0, 14).padEnd(14, '.')), L(RAMPS.lilac, { o: 'lilac0' }));

icon('kleid', [
  '..ooo....ooo..',
  '.o334oooo2221o',
  'o3322wwww2221o',
  'o332222222221o',
  '.oo322222221oo',
  '...o3222221o..',
  '...o3222221o..',
  '...o3222221o..',
  '..o322222221o.',
  '..o322222221o.',
  '.o32222222221o',
  '.o21111111111o',
  '..oooooooooooo',
  '..............',
].map((r) => r.slice(0, 14).padEnd(14, '.')), L(RAMPS.coral, { w: 'cream3' }));

icon('extras', [
  '..............',
  '..............',
  '..............',
  '.ooooo..ooooo.',
  'o4ggggoooggggo',
  'oggg1go.ogg1go',
  'ogggg1o.oggg1o',
  'ogg11go.og11go',
  '.ooooo...oooo.',
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
].map((r) => r.slice(0, 14).padEnd(14, '.')), { o: 'charcoal1', g: 'glass2', 1: 'glass1', 4: 'white' });

icon('mund', [
  '..............',
  '..............',
  '..............',
  '.oooooooooooo.',
  'o344444444441o',
  'o2wwwwwwwwww1o',
  'o2mmmmmmmmmm1o',
  '.o2mmmmmmmm1o.',
  '.o2mmmttmmm1o.',
  '..o2mttttm1o..',
  '...oo2222oo...',
  '.....oooo.....',
  '..............',
  '..............',
], L(RAMPS.red, { w: 'white', m: 'mouth', t: 'pink2' }));

icon('herz', [
  '..............',
  '.oooo....oooo.',
  'o3442o..o2221o',
  'o34222oo22221o',
  'o322222222221o',
  'o322222222221o',
  'o222222222211o',
  '.o2222222211o.',
  '..o22222211o..',
  '...o222211o...',
  '....o2211o....',
  '.....o11o.....',
  '......oo......',
  '..............',
], L(RAMPS.pink));

icon('haken', [
  '..............',
  '...........oo.',
  '..........o34o',
  '.........o322o',
  '.oo.....o3221o',
  'o34o...o3221o.',
  'o322o.o3221o..',
  '.o322o3221o...',
  '..o3222221o...',
  '...o32221o....',
  '....o221o.....',
  '.....o1o......',
  '......o.......',
  '..............',
], L(RAMPS.green));

icon('wuerfel', [
  '.oooooooooooo.',
  'o433333333332o',
  'o322222222221o',
  'o32ii2222222 1o',
  'o32ii2222222 1o',
  'o322222222221o',
  'o322222ii2221o',
  'o322222ii2221o',
  'o322222222221o',
  'o3222222222ii1o',
  'o3222222222ii1o',
  'o211111111111o',
  '.oooooooooooo.',
  '..............',
].map((r) => r.replace(/ /g, '').slice(0, 14).padEnd(14, '.')), L(RAMPS.cream, { i: 'ink' }));

icon('plus', [
  '....oooooo....',
  '....o3442o....',
  '....o3221o....',
  '....o3221o....',
  'ooooo3221ooooo',
  'o4333222222221o',
  'o3222222222221o',
  'o2222222222211o',
  'o2111122211111o',
  'ooooo3221ooooo',
  '....o3221o....',
  '....o2111o....',
  '....oooooo....',
  '..............',
].map((r) => r.slice(0, 14).padEnd(14, '.')), L(RAMPS.green));

icon('winken', [
  '..o...........',
  '.o..o.oo.oo...',
  '.o.o.o34o32o..',
  '..o..o32o22o..',
  '...oo.o2o22ooo',
  '..o32oo2o22o2o',
  '..o222o2o2o22o',
  '...o222222222o',
  '...o222222221o',
  '....o22222221o',
  '....o2222221o.',
  '.....o222221o.',
  '......o11111o.',
  '.......ooooo..',
], L(RAMPS.skinTan));

icon('koffer', [
  '..............',
  '.....oooo.....',
  '....o3333o....',
  '....oo..oo....',
  '.oooooooooooo.',
  'o433r3333r332o',
  'o322r2222r221o',
  'o111r1111r111o',
  'o322r2yy2r221o',
  'o322r2yy2r221o',
  'o222r2222r211o',
  'o111r1111r111o',
  '.oooooooooooo.',
  '..gg......gg..',
], { ...L(RAMPS.red), r: 'red0', y: 'gold2', g: 'charcoal2', 3: 'red3' });

// Familie gründen (plan/06 §3): „Aa“ (Namen, nur für Eltern), Pfote (Reiter Haustier), Häuschen (Reiter Hausfarbe)
icon('aa', [
  '..............',
  '...oo.........',
  '..o22o........',
  '.o2oo2o.......',
  '.o2oo2o..ooo..',
  '.o2222o.o222o.',
  '.o2oo2o..oo2o.',
  '.o2oo2o.o222o.',
  '.o2oo2o.o2o2o.',
  '..o..o...o2o2o',
  '..........o.o.',
  '..............',
  '..............',
  '..............',
], { o: 'ink', 2: 'cream1' });

icon('tier', [
  '..............',
  '..oo......oo..',
  '.o32o....o32o.',
  '.o21o.oo.o21o.',
  '..oo.o32o.oo..',
  '.....o21o.....',
  '......oo......',
  '....oooooo....',
  '...o433332o...',
  '..o32222221o..',
  '..o22222211o..',
  '..o2211111o...',
  '...oooooooo...',
  '..............',
], L(RAMPS.orange));

icon('haus', [
  '......oo......',
  '.....o44o.....',
  '....o3443o....',
  '...o333322o...',
  '..o33222221o..',
  '.o3222222211o.',
  'oooooooooooooo',
  '.occcccccccco.',
  '.ocggccccddco.',
  '.ocggccccddco.',
  '.occcccccddco.',
  '.occcccccddco.',
  '.oooooooooooo.',
  '..............',
], { ...L(RAMPS.red), c: 'cream2', g: 'glass2', d: 'walnut2' });

// Reiter Mädchen/Junge (plan/08 §3): zwei Köpfe, links langes Haar, rechts kurzes (Haarfarben nur zum Unterscheiden)
icon('geschlecht', [
  '..............',
  '..oooo...oooo.',
  '.o3hhho.o4yyyo',
  'ohhhhhhooyyyyo',
  'ohessehooesseo',
  'ohsssshoosssso',
  'ohcsschoocssco',
  'ohsmmshoosmmso',
  'ohossoho.oooo.',
  'oho..oho......',
  'oho..oho......',
  '.o....o.......',
  '..............',
  '..............',
].map((r) => r.slice(0, 14).padEnd(14, '.')), { o: 'ink', h: 'hairBrown1', 3: 'hairBrown3', y: 'hairBlond2', 4: 'hairBlond4', s: 'skinTan2', e: 'ink', c: 'coral3', m: 'mouth' });

// Reiter Bart (Eltern 19.12.2026, nur für Erwachsene): freundliches Gesicht mit Schnurr- und Vollbart in Braun
icon('bart', [
  '....oooooo....',
  '..oo334222oo..',
  '.o3322222221o.',
  '.o32e2222e21o.',
  'o322e2222e221o',
  'o3b2222222b21o',
  'Kbbbdddddbbbkx',
  'Kbbddmmmddbbkx',
  'Kbbbbbbbbbbbkx',
  '.Kbbbbbbbbbkx.',
  '.Kkbbbbbbbkkx.',
  '..Kkkbbbbkkx..',
  '...xxxxxxxx...',
  '..............',
], L(RAMPS.skinTan, { e: 'ink', m: 'mouth', b: 'hairBrown2', d: 'hairBrown1', k: 'hairBrown1', K: 'hairBrown0', x: 'hairBrown0' }));

// Ein paar Symbole oben mit 'o' = 'ink' nutzen einen Griff in charcoal: Koffergriff
ICON.koffer.rect(4, 1, 6, 1, 'charcoal0').rect(4, 2, 1, 2, 'charcoal0').rect(9, 2, 1, 2, 'charcoal0').rect(5, 2, 4, 1, 'charcoal3');

// ---------------------------------------------------------------- Partikel
const KONF = [RAMPS.pink, RAMPS.blue, RAMPS.yellow, RAMPS.green, RAMPS.lilac, RAMPS.orange];
function konfetti(r) {
  const s = new Sprite(4, 2);
  s.rect(0, 0, 4, 1, r[3]).set(0, 0, r[2]).rect(0, 1, 4, 1, r[2]).set(3, 1, r[1]);
  return s;
}

// ---------------------------------------------------------------- Kacheln
function plusGross() {
  const s = new Sprite(40, 40);
  const G = RAMPS.green;
  s.part((p) => {
    p.rrect(13, 1, 14, 38, G[2], 2);
    p.rrect(1, 13, 38, 14, G[2], 2);
    p.shadeShape(G[2], G, { depth: 2, highlight: 1 });
    p.rect(15, 2, 4, 1, G[4]).rect(14, 3, 1, 3, G[4]);
    p.rect(2, 15, 1, 3, G[4]).rect(3, 14, 3, 1, G[4]);
  }, G[0]);
  return s;
}

function tuer() {
  const s = new Sprite(32, 68);
  const W = RAMPS.walnut, GL = RAMPS.glass;
  s.part((p) => {
    p.rect(0, 0, 32, 68, W[2]);
    p.rect(0, 0, 32, 1, W[3]).rect(0, 0, 1, 68, W[3]).rect(31, 0, 1, 68, W[1]);
    p.rect(2, 2, 28, 64, GL[2]);
    p.rect(2, 2, 28, 2, GL[1]).rect(2, 2, 2, 64, GL[1]);            // Schatten der Laibung
    p.rect(4, 64, 26, 2, GL[3]);
    for (let i = 0; i < 6; i++) p.set(20 - i, 10 + i, GL[4]).set(21 - i, 10 + i, GL[4]);   // Glanzstreifen
    for (let i = 0; i < 4; i++) p.set(24 - i, 12 + i, GL[4]);
    p.rect(2, 34, 28, 2, W[2]).rect(2, 34, 28, 1, W[3]);              // Sprosse
    p.rect(25, 38, 3, 3, 'gold2').set(25, 38, 'gold4');               // Klinke
  }, W[0]);
  return s;
}

// Hausfarben-Kachel (Gründen): Häuschen 36×30 logisch → 72×60, Dach in RAMPS.red (Laufzeit: umgefärbt auf die
// Rampe der Hausfarbe, Schlüssel DACH_KEY im Pack), Wände creme, Tür Nussholz, zwei Fenster, Schornstein.
function haus() {
  const s = new Sprite(72, 60), R = RAMPS.red, CR = RAMPS.cream, W = RAMPS.walnut, GL = RAMPS.glass, BR = RAMPS.brick;
  s.part((p) => { p.rect(50, 4, 8, 16, BR[2]); p.rect(50, 4, 8, 2, BR[3]); p.rect(56, 6, 2, 14, BR[1]); }, BR[0]);
  s.part((p) => {                                               // Dach: Dreieck mit Ziegelreihen
    for (let y = 0; y < 26; y++) { const half = 6 + Math.round(y * 1.24); p.rect(36 - half, 2 + y, 2 * half, 1, R[2]); }
    p.shadeShape(R[2], R, { depth: 2, highlight: 1 });
    for (let y = 8; y < 26; y += 5) { const half = 6 + Math.round(y * 1.24); p.rect(36 - half + 2, 2 + y, 2 * half - 4, 1, R[1]); }
    p.rect(33, 3, 6, 1, R[4]);
  }, R[0]);
  s.part((p) => {                                               // Haus
    p.rect(8, 28, 56, 30, CR[2]);
    p.shadeShape(CR[2], CR, { depth: 2, highlight: 1 });
    p.rect(8, 28, 56, 2, CR[1]);                                // Schatten unter der Traufe
  }, CR[0]);
  s.part((p) => { p.rect(31, 40, 12, 18, W[2]); p.rect(31, 40, 12, 1, W[3]); p.rect(32, 41, 1, 17, W[3]); p.rect(40, 49, 2, 2, 'gold2'); }, W[0]);
  for (const x of [14, 50]) s.part((p) => { p.rect(x, 36, 10, 10, GL[2]); p.rect(x + 4, 36, 2, 10, CR[3]); p.rect(x, 40, 10, 2, CR[3]); p.set(x + 1, 37, GL[4]).set(x + 2, 37, GL[4]); }, W[0]);
  return s;
}

const KOENNEN = [['kochen', RAMPS.orange], ['malen', RAMPS.pink], ['musik', RAMPS.lilac], ['sport', RAMPS.green],
  ['lernen', RAMPS.blue], ['gaertnern', RAMPS.leaf], ['basteln', RAMPS.yellow]];
const feld = (r) => new Sprite(8, 8).box(0, 0, 8, 8, r, { r: 2 });
function punkt(r) {
  const s = new Sprite(6, 6);
  s.rrect(0, 0, 6, 6, r[0], 2).rrect(1, 1, 4, 4, r[2], 1).set(1, 1, r[4]).set(2, 1, r[3]).set(4, 4, r[1]);
  return s;
}

// ---------------------------------------------------------------- Silhouetten (Stufen-Reiter)
const STAGES = {
  baby: [8, 7, 6, 3, 2], kleinkind: [8, 7, 6, 4, 3], kind: [9, 8, 7, 5, 4],
  teen: [9, 8, 8, 7, 5], erwachsen: [10, 9, 8, 8, 6], senior: [10, 9, 8, 8, 5],
};
function silhouette(stage) {
  const K = KEY.cloth1;
  const [hw, hh, bw, bh, lh] = STAGES[stage];
  const cx = 20;                                                  // Fußpunkt x (Sprite-px)
  if (stage === 'baby') {                                         // liegend: Kopf links, Körper rechts
    const s = new Sprite(40, 18), fy = 16;
    s.part((p) => {
      p.rrect(cx - 2, fy - 10, 20, 10, K[2], 3);
      p.ellipse(cx - 9.5, fy - 8.5, 6.5, 5.5, K[2]);
      p.shadeShape(K[2], K, { depth: 2, highlight: 1 });
      p.set(cx - 12, fy - 12, K[4]);
    }, K[0]);
    return { s, pivot: { x: cx, y: fy } };
  }
  const total = lh + bh + hh - 1;
  const fy = 2 * total + 1, H = fy + 1;
  const s = new Sprite(40, H);
  const bx = cx - bw, legTop = fy - 2 * lh, bodyTop = legTop - 2 * bh, headTop = bodyTop - 2 * hh + 2;
  s.part((p) => {
    p.rect(bx + 2, legTop, 4, 2 * lh, K[1]).rect(bx + 2 * bw - 6, legTop, 4, 2 * lh, K[1]);     // Beine
    p.rrect(bx - 4, bodyTop + 2, 4, 2 * bh - 2, K[2], 1).rrect(bx + 2 * bw, bodyTop + 2, 4, 2 * bh - 2, K[2], 1);   // Arme
    p.rrect(bx, bodyTop, 2 * bw, 2 * bh, K[2], 2);                // Rumpf
    p.shadeShape(K[2], K, { depth: 2, highlight: 1 });
  }, K[0]);
  s.part((p) => {                                                 // Kopf
    p.ellipse(cx - 0.5, headTop + hh - 0.5, hw - 0.5, hh - 0.5, K[2]);
    p.shadeShape(K[2], K, { depth: 2, highlight: 1 });
    p.set(cx - hw + 3, headTop + 2, K[4]).set(cx - hw + 4, headTop + 2, K[4]);
  }, K[0]);
  return { s, pivot: { x: cx, y: fy } };
}

// ---------------------------------------------------------------- Stimmen-Kachel (Gesicht mit drei Mündern)
function stimme(m) {
  const S = KEY.skin;
  const s = new Sprite(44, 36);
  s.part((p) => {
    p.ellipse(21.5, 17.5, 20.5, 16.5, S[2]);
    p.shadeShape(S[2], S, { depth: 2, highlight: 1 });
    p.rect(12, 3, 6, 1, S[4]).rect(8, 5, 2, 1, S[4]).set(7, 6, S[4]);
  }, S[0]);
  // Augen und Mund in den normalen Farben (ink, mouth): die Kachel färbt nur die Haut um, Schlüsselfarben für
  // Augen/Mund sind nur in fig.*-Frames erlaubt (plan/04 §2.5, pruefe.mjs)
  s.eye(12, 10, { w: 4, h: 4, c: 'ink' }).set(13, 10, 'eyeHi');  // Augen (heute 2×2 logisch)
  s.eye(30, 10, { w: 4, h: 4, c: 'ink' }).set(31, 10, 'eyeHi');
  s.rect(6, 18, 4, 2, KEY.cheek).rect(34, 18, 4, 2, KEY.cheek);
  const mw = 4 + 4 * m, mh = 2 + 2 * m, mx = 22 - mw / 2, my = 22;
  if (m === 0) {                                                  // kleines Lächeln
    s.rect(mx, my, mw, 2, 'mouth').set(mx - 1, my - 1, 'mouth').set(mx + mw, my - 1, 'mouth');
  } else {
    s.rrect(mx, my, mw, mh, 'mouth', 1);
    s.rect(mx + 1, my, mw - 2, 1, 'white');                       // Zähnchen
    s.rect(mx + 2, my + mh - 2, mw - 4, 2, 'pink2').rect(mx + 2, my + mh - 2, mw - 4, 1, 'pink3');   // Zunge
  }
  return s;
}

// ---------------------------------------------------------------- Blätter schreiben
// plan/04 §2.3 erlaubt Doppelpunkte (Typ-Präfix 'familien-editor:'), sheet.mjs (NAME_RE) noch nicht:
// Name mit '_' prüfen lassen, danach den echten Namen eintragen.
const NAME_OK = /^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/;
class Blatt extends SheetBuilder {
  add(name, sprite, opts) {
    if (!NAME_OK.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '_'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}
const main = new Blatt('familien-editor');
main.add(N('familienwand'), familienwand(), { logical: [22, 14] });
main.add(N('koffer'), kofferTyp(false), { pivot: { x: 0, y: 22 } });
main.add(N('koffer.offen'), kofferTyp(true), { pivot: { x: 0, y: 22 } });
main.add(`item.${N('koffer')}`, kofferHand(), { pivot: { x: 6, y: 0 } });
for (const [name, s] of Object.entries(ICON)) main.add(`icon.${N(name)}`, s, { logical: [7, 7] });
KONF.forEach((r, i) => main.add(`p.${N('konfetti')}.${i}`, konfetti(r)));
main.add(`ui.${N('plus')}`, plusGross(), { logical: [20, 20] });
main.add(`ui.${N('tuer')}`, tuer(), { logical: [16, 34] });
main.add(`ui.${N('haus')}`, haus(), { logical: [36, 30] });
for (const [k, r] of KOENNEN) main.add(`ui.${N('koennen')}.${k}`, feld(r), { logical: [4, 4] });
main.add(`ui.${N('punkt')}.an`, punkt(RAMPS.yellow), { logical: [3, 3] });
main.add(`ui.${N('punkt')}.aus`, punkt([PAL.steel2, PAL.steel2, PAL.steel3, PAL.steel4, PAL.steel4]), { logical: [3, 3] });
main.write(OUT);

const fig = new Blatt('figur');
const HAIR = { bob: hairBob, locken: hairLocken, dutt: hairDutt, zopf: hairZopf };
for (const k of Object.keys(HEADS)) {
  for (const [st, fn] of Object.entries(HAIR)) fig.add(`fig.haar.${k}.${N(st)}.vorn`, fn(k), { pivot: { x: OX + HEADS[k][0], y: OY } });
}
for (const k of Object.keys(HEADS)) {
  fig.add(`fig.zub.${k}.${N('brille')}`, brille(k), { pivot: { x: OX + HEADS[k][0], y: OY } });
  fig.add(`fig.zub.${k}.${N('sommersprossen')}`, sommersprossen(k), { pivot: { x: OX + HEADS[k][0], y: OY } });
}
fig.add(`fig.${N('portraet')}`, portraet(false, false), { logical: [4, 9] });
fig.add(`fig.${N('portraet')}.wink.0`, portraet(false, true), { logical: [4, 9], tag: `fig.${N('portraet')}.wink`, duration: 250 });
fig.add(`fig.${N('portraet')}.wink.1`, portraet(true, true), { logical: [4, 9], tag: `fig.${N('portraet')}.wink`, duration: 250 });
const PW = `fig.${N('portraet')}.wimpern`;
fig.add(PW, portraet(false, false, true), { logical: [4, 9] });
fig.add(`${PW}.wink.0`, portraet(false, true, true), { logical: [4, 9], tag: `${PW}.wink`, duration: 250 });
fig.add(`${PW}.wink.1`, portraet(true, true, true), { logical: [4, 9], tag: `${PW}.wink`, duration: 250 });
for (const st of Object.keys(STAGES)) {
  const { s, pivot } = silhouette(st);
  fig.add(`fig.${N('silhouette')}.${st}`, s, { pivot });
}
for (let m = 0; m < 3; m++) fig.add(`ui.${N('stimme')}.${m}`, stimme(m), { logical: [22, 18] });
fig.write(OUT);

if (VORSCHAU) {
  main.preview(undefined, { scale: 4, cols: 6 });
  fig.preview(undefined, { scale: 4, cols: 6 });
}
export { KEY, rampFrom };
