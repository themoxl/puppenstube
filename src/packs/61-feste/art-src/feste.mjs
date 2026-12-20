// HD-Grafik des Packs „feste“ (src/packs/61-feste.js), plan/04 H2 Teil 1. Ein Blatt: art/feste.png + .json.
// Start: node src/packs/61-feste/art-src/feste.mjs [--vorschau]   (Vorschau nach %TEMP%/puppenstube-pixel/feste-*.png)
//
// Erste Fassung = HD-Nachbau der heutigen draw-Funktionen (gleiche Silhouette, Spielfarbe in Rampenmitte),
// mit Material-Rampen, farbigen Umrissen, Licht von oben links. Alle Maße in HD-px (= 2 × logisch).
// Pivot (Slice) nur, wo das Bild über das logische Rechteck hinausragt oder der Code es frei platziert.
//
// Frame-Name → Herkunft im Pack-Code (61-feste.js)
// Namensregel: s.farbe / s.zeig / Lampenfarbe als Variante „.v<n>“ (plan/04 §2.3), Zustände deutsch.
//
// Typen (Größe = 2w × 2h, ohne Pivot = unten links, sonst Pivot angegeben)
//   feste:lichterbaum.aus                    zeichneBaum, s.on = false (Lämpchen aus)                      40×80
//   feste:lichterbaum.an<f>.<ph>             zeichneBaum, s.on, s.farbe = f (SCHEMA 0–3), ph = floor(S.time*2)%2,
//                                            frameTag feste:lichterbaum.an<f> (2 × 500 ms)                40×80
//   feste:lichterbaum.schmuck<n>             Overlay: die ersten n Kugeln (s.schmuck 1–8, KUGELN), über dem Baum 40×80
//   feste:lichterbaum.leuchten<f>.<ph>       baumLeuchtet (Glanz über der Nacht), Tag wie oben                 40×80
//   feste:lichterkette.aus                   zeichneKette, s.on = false                                     80×12
//   feste:lichterkette.an<f>.<ph>            zeichneKette, s.farbe = f, Blinkphase, Tag feste:lichterkette.an<f> 80×12
//   feste:lichterkette.leuchten<f>.<ph>      ketteLeuchtet (Glanz), Tag feste:lichterkette.leuchten<f>          80×12
//   feste:geschenk.v<f>.zu                   zeichneGeschenk, s.offen = 0, s.farbe = f (GESCH 0–3)   32×18, Pivot (2,18)
//   feste:geschenk.v<f>.offen.<k>            zeichneGeschenk, s.offen > 0, Glitzern k = floor(S.time*2)%2,
//                                            Tag feste:geschenk.v<f>.offen (Deckel liegt rechts daneben) 32×18, Pivot (2,18)
//   feste:keksdose.zu                        zeichneKeksdose, s.open <= 0                            30×18, Pivot (2,18)
//   feste:keksdose.offen<n>                  zeichneKeksdose, s.open > 0, n = min(4, s.kekse) Kekse  30×18, Pivot (2,18)
//   feste:kugelkiste                         zeichneKugelkiste                                              24×14
//   feste:ei.v<f>.muster<m>                  zeichneEi, s.farbe = f (EIF 0–5), s.muster = m (0–3)            16×20
//   feste:ei.gras                            zeichneEiTyp, s.versteckt und draußen: Grasbüschel davor
//                                            (Code nimmt A.theme('gras'); hier Gras-Rampe)            20×20, Pivot (2,20)
//   feste:ei.funkeln                         zeichneEiTyp, s.versteckt: Funkeln (1/6 der Zeit)                16×20
//   feste:koerbchen                          zeichneKorb: Henkel + Korb (leer)                              28×20
//   feste:koerbchen.ei.v<f>                  zeichneKorb: Ei im Korb (Platz i: logisch x+2+3i, y+2), Pivot (0,0) = diese Ecke
//   feste:koerbchen.leiste.v<f>              zeichneKorb: Eierleiste, gefundenes Ei (EIF[i%6]), Pivot (0,0) = (ex, ey)
//   feste:koerbchen.leiste.blass             zeichneKorb: Eierleiste, noch nicht gefunden (EI_BLASS), Pivot (0,0)
//   feste:eiermalen.v<f>.punkt|streifen      zeichneMalstand, s.farbe = f, s.muster%2 (0 Punkt, 1 Streifen)  32×24
//   feste:drachen.v<f>.liegt                 zeichneDrachen, fliegt nicht: Drachen liegt neben der Garnrolle 24×24
//   feste:drachen.fliegt                     zeichneDrachen, fliegt: nur die Garnrolle (Schnur bleibt Code)  24×24
//   feste:drachen.v<f>.flug.<n>              drachenBild + Schwanz am Himmel, Schwanz pendelt (sw 0, +1, 0, −1),
//                                            Tag feste:drachen.v<f>.flug; Pivot (2,0) = logisch (kx, ky)     20×36
//   feste:laterne.v<f>.an|aus                zeichneLaterne, s.farbe = f (LAMP 0–5), s.on                      16×28
//   feste:laterne.v<f>.leuchten              laterneLeuchtet (Glanz)                                         16×28
//   feste:lampions.an|aus                    zeichneLampions, s.on                                           80×60
//   feste:lampions.leuchten                  lampionsLeuchten (Glanz)                                        80×60
//   feste:huepfsack                          zeichneSack (Hüpfen = nur y-Versatz im Code)                    20×20
//   feste:huepfsack.benutzt                  zeichneSack, benutzer(S, o): nur der Saum am Boden              20×20
//   feste:medaillenbuehne                    zeichneBuehne, sw = 0                                           60×28
//   feste:medaillenbuehne.wackeln.<n>        zeichneBuehne, s.wiggle: sw −1, 0, +1, 0; Tag feste:medaillenbuehne.wackeln
//   feste:festkiste.v<z>.zu                  zeichneKiste, s.open <= 0, z = s.zeig (0 Ei, 1 Lampion, 2 Drachen, 3 Baum)
//                                                                                                      36×24, Pivot (2,24)
//   feste:festkiste.v<z>.offen               zeichneKiste, s.open > 0: Deckel oben, Festbild springt heraus 36×44, Pivot (2,44)
// Hand-Dinge (items, Pivot = Handpunkt (x, y) aus draw(x, y))
//   item.feste:ei, item.feste:koerbchen, item.feste:laterne, item.feste:geschenk, item.feste:kugel, item.feste:medaille
// Posen-Overlays (Pivot = F.handR bzw. (F.bx, F.legTop))
//   pose.feste:malen.over.<n>                P_MALEN overlay: Pinsel, Spitze EIF[floor(F.t)%6], Tag pose.feste:malen.over (1 s)
//   pose.feste:laterne.over                  P_LATERNE overlay (ohne Hand-Ding): Laterne am Stab
//   pose.feste:sackhuepfen.over.b<bw>l<lh>   P_SACK overlay: Sack über den Beinen, je Rumpfbreite bw und Beinlänge lh
//                                            (b6l3 Kleinkind, b7l4 Kind, b8l5 Teen/Senior, b8l6 Erwachsen)
//   pose.feste:naschen.over                  P_NASCHEN overlay: Keks in der Hand
// Figuren-Ebene (charLayers feste:medaille, z 'koerper'), Pivot (0,2) = (mx, my) aus draw
//   fig.koerper.<b>.feste:medaille           b = b6x3, b6x4, b7x5, b8x7, b8x8 (gleiches Bild, der Bau legt Gleiches zusammen)
// Partikel (≤ 8×8, Pivot = Partikelpunkt)
//   p.feste:konfetti.<i>                     X_KONFETTI, KONF[i] (7 Farben)
//   p.feste:eihuepf.<f>                      X_EI, EIF[f] (6 Farben)
//   p.feste:kruemel.<0|1>                    X_KRUEMEL, KEKS / KEKS_D
// Symbole (14×14)
//   icon.feste:baum|ei|drachen|lampion|medaille   ICONS (auch Album-Sticker, Wetter-Kalender, Festkiste offen)
//   icon.feste:<name>.grau                   grauPal: Album-Sticker noch nicht gefunden
//   feste:schein.<lichterbaum|lichterkette|laterne|lampions>.<aussen|weit|mitte|nah|kern>   glanz: weicher, runder
//                                            Nachtschein, fünf Scheiben je Typ (Rand gedithert, Pivot Mitte)
// Nicht als Bild: Drachenschnur, Hüpf-/Wackel-Versatz, Alpha des Nachtscheins bleiben Code.
import { Sprite, RAMPS, PAL, hd, contactSheet, lum } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

// SheetBuilder prüft Namen ohne „:“, plan/04 §2.3 verlangt aber den Typnamen samt Präfix (feste:…).
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (!/^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    super.add(name.replace(/:/g, '__'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}

// ---------------------------------------------------------------- Farben (nur PAL/RAMPS)
const R = RAMPS;
const WHITE = ['#9a8478', '#e2d2c0', '#fffaf2', '#ffffff', '#ffffff'];   // C.white als Mitte (cream0,1,3,4)
const PALEGOLD = ['#a86e2a', '#dea23a', '#fff3b0', '#fff8cf', '#ffffff']; // '#fff3b0' aus SCHEMA (fire4)
const TANNE = R.leaf;                       // TANNE = grün, abgedunkelt
const JUTE = ['#7a5048', '#a8784a', '#dcb874', '#f5dc9b', '#fbecbf'];    // Hüpfsack (#d9b77a)
const KEKS = ['#5e3a3c', '#a8703f', '#dfa772', '#f2c88e', '#fbecbf'];    // #d8a35c ≈ wood3
const PAPPE = ['#7a5048', '#b89070', '#ead2ac', '#f7e6c6', '#fffaf2'];   // C.slab ≈ birch3
const GREY = R.steel;
const INK_SOFT = 'inkSoft';

const EIF = [R.pink, R.blue, R.yellow, R.green, R.lilac, R.orange];
const EIF_2 = [WHITE, R.yellow, R.red, WHITE, R.yellow, R.blue];
const KUGEL = [R.red, R.yellow, R.blue, R.pink, R.lilac, R.teal, R.orange, WHITE];
const SCHEMA = [
  [R.yellow, R.red, R.blue, R.green],
  [R.lamp, R.lamp, PALEGOLD, R.lamp],
  [R.red, R.gold, R.red, R.gold],
  [R.blue, WHITE, R.teal, WHITE],
];
const GESCH = [[R.red, R.yellow], [R.blue, WHITE], [R.green, R.red], [R.lilac, R.gold]];
const LAMP = [R.orange, R.pink, R.yellow, R.teal, R.red, R.lilac];
const KONF = [R.red, R.yellow, R.blue, R.green, R.pink, R.lilac, R.orange];
const DRACHE = [[R.red, R.yellow], [R.yellow, R.blue]];
const KISTE = R.lilac;

// Positionen aus 61-feste.js (logisch)
const STUFEN = [[8, 3, 4, 3], [6, 6, 8, 3], [4, 9, 12, 3], [6, 11, 8, 3], [4, 14, 12, 3], [2, 17, 16, 3],
  [4, 20, 12, 3], [2, 23, 16, 3], [0, 26, 20, 4]];
const LICHTER = [[9, 5], [7, 8], [12, 9], [5, 11], [14, 11], [8, 14], [11, 16], [4, 18], [15, 18], [7, 21],
  [12, 22], [3, 25], [16, 25], [9, 27], [5, 28], [14, 28]];
const KUGELN = [[10, 11], [5, 13], [13, 15], [8, 18], [15, 21], [5, 23], [11, 25], [7, 28]];
const LAMP_X = [8, 14, 20, 26, 32], LAMP_DY = [3, 5, 6, 5, 3];

// ---------------------------------------------------------------- Bausteine

/** Eiform-Maske (dx = 0 … w-1) in Farbe c: oben schmaler, unten runder. */
function eggShape(p, x0, y0, w, h, c) {
  const cx = x0 + w / 2, cy = y0 + h * 0.58;
  for (let y = y0; y < y0 + h; y++) {
    const yc = y + 0.5, ry = yc < cy ? cy - y0 : y0 + h - cy;
    const t = (yc - cy) / ry;
    const half = (w / 2) * Math.sqrt(Math.max(0, 1 - t * t)) * (yc < cy ? 1 - 0.12 * (-t) : 1);
    for (let x = x0; x < x0 + w; x++) if (Math.abs(x + 0.5 - cx) <= half + 0.35) p.set(x, y, c);
  }
  return p;
}

/** Ei mit Volumen (ohne Umriss), ramp = Eifarbe, Glanz oben links. */
function shadedEgg(p, x0, y0, w, h, ramp) {
  eggShape(p, x0, y0, w, h, ramp[2]);
  p.shadeShape(ramp[2], ramp, { depth: 2, highlight: 1 });
  return p;
}

/** Glühbirnchen 2×2 (Baum): an / gedämpft / aus. */
function bulb2(p, x, y, ramp, mode) {
  if (mode === 'an') p.set(x, y, ramp[4]).set(x + 1, y, ramp[3]).set(x, y + 1, ramp[3]).set(x + 1, y + 1, ramp[2]);
  else if (mode === 'dim') p.set(x, y, ramp[2]).set(x + 1, y, ramp[1]).set(x, y + 1, ramp[1]).set(x + 1, y + 1, ramp[1]);
  else p.set(x, y, GREY[4]).set(x + 1, y, GREY[3]).set(x, y + 1, GREY[3]).set(x + 1, y + 1, GREY[2]);
}

/** Glühbirnchen der Kette 4×4 (Tropfenform). */
function bulb4(p, x, y, ramp, mode) {
  const t = mode === 'an' ? [ramp[4], ramp[3], ramp[2]] : mode === 'dim' ? [ramp[2], ramp[1], ramp[1]]
    : [GREY[4], GREY[3], GREY[2]];
  p.rect(x + 1, y, 2, 1, t[1]);
  p.rect(x, y + 1, 4, 2, t[1]);
  p.rect(x + 1, y + 3, 2, 1, t[2]);
  p.set(x + 1, y + 1, t[0]).set(x + 3, y + 2, t[2]).set(x + 3, y + 1, t[2]);
}

/** Christbaumkugel 4×4 mit Glanz, Kappe 1 px darüber. */
function bauble(p, x, y, ramp) {
  p.rect(x + 1, y, 2, 1, ramp[2]).rect(x, y + 1, 4, 2, ramp[2]).rect(x + 1, y + 3, 2, 1, ramp[1]);
  p.set(x + 1, y + 1, ramp[4]).set(x, y + 1, ramp[3]).set(x + 1, y, ramp[3]);
  p.set(x + 3, y + 2, ramp[1]).set(x + 2, y + 2, ramp[2]).set(x + 3, y + 1, ramp[2]);
  p.set(x + 1, y - 1, 'gold3').set(x + 2, y - 1, 'gold2');
}

/** 4-Strahl-Funkeln (Glitzer), size 1 oder 2. */
function twinkle(p, x, y, size, c, arm) { p.sparkle(x, y, c, size, arm); }

/** Kleiner Stern 7×6 (gelb) für die Medaillenbühne. */
function star(p, x, y, ramp) {
  p.ascii([
    '...a...',
    '..aba..',
    'abbbbbc',
    '.bbbbc.',
    '.bcccc.',
    'bc...cc',
  ], { a: ramp[4], b: ramp[3], c: ramp[1] }, x, y);
}

// ---------------------------------------------------------------- Lichterbaum (20×40)

function tannenbaum({ licht = 'aus', farbe = 0, ph = 0, kugeln = 0, nurLicht = false } = {}) {
  const s = hd(20, 40);
  if (!nurLicht) {
    // Stamm
    s.part((p) => p.rect(18, 58, 4, 9, R.wood[2]).rect(18, 58, 1, 9, R.wood[3]).rect(21, 58, 1, 9, R.wood[1]), R.wood);
    // Tannenstufen von unten nach oben: jede Stufe hängt über die nächste
    for (let i = STUFEN.length - 1; i >= 0; i--) {
      const [lx, ly, lw, lh] = STUFEN[i];
      const X = 2 * lx + 1, Y = 2 * ly, W = 2 * lw - 2, H = 2 * lh;
      const top = Math.max(2, W - 10), yT = i === 0 ? Y - 1 : Y - 3;
      s.part((p) => {
        p.poly([[20 - top / 2, yT], [20 + top / 2, yT], [X + W, Y + H], [X, Y + H]], TANNE[2]);
        p.rect(X, Y + H - 1, W, 1, TANNE[2]);
        p.shadeShape(TANNE[2], TANNE, { depth: 1, highlight: 1 });
        for (let k = 3 + (i % 2) * 2; k < W - 4; k += 6) {                  // Nadelspitzen (nur innen)
          if (p.get(X + k, Y + H - 3) === TANNE[2]) p.set(X + k, Y + H - 3, TANNE[1]);
          if (p.get(X + k + 1, Y + H - 4) === TANNE[2]) p.set(X + k + 1, Y + H - 4, TANNE[3]);
        }
        p.set(20 - top / 2 + 1, yT + 1, TANNE[4]);
      }, TANNE);
    }
    // Schneeflocke an der Spitze (kein Stern)
    s.ascii([
      '.a..a.',
      '..aa..',
      'aabbaa',
      'aabbaa',
      '..aa..',
      '.a..a.',
    ], { a: WHITE[3], b: R.lamp[2] }, 17, 0);
    // Topf
    s.part((p) => {
      p.rect(14, 69, 12, 10, R.red[2]);
      p.rect(15, 78, 10, 1, R.red[2]);
      p.shadeShape(R.red[2], R.red, { depth: 2, highlight: 1 });
      p.rect(16, 71, 2, 5, R.red[3]);
    }, R.red);
    s.part((p) => {
      p.rect(13, 66, 14, 3, R.red[3]);
      p.rect(13, 66, 14, 1, R.red[4]).rect(13, 68, 14, 1, R.red[2]);
    }, R.red);
  }
  // Lichter
  const sch = SCHEMA[farbe % SCHEMA.length];
  LICHTER.forEach(([lx, ly], i) => {
    const on = (i + ph) % 2 === 0;
    if (nurLicht) { if (on) bulb2(s, 2 * lx, 2 * ly, sch[i % 4], 'an'); return; }
    bulb2(s, 2 * lx, 2 * ly, sch[i % 4], licht === 'aus' ? 'aus' : on ? 'an' : 'dim');
  });
  if (nurLicht) s.rect(20, 2, 2, 2, R.lamp[3]);
  // Kugeln
  for (let i = 0; i < kugeln; i++) bauble(s, 2 * KUGELN[i][0] - 1, 2 * KUGELN[i][1], KUGEL[i]);
  return s;
}

function baumSchmuck(n) {
  const s = hd(20, 40);
  for (let i = 0; i < n; i++) bauble(s, 2 * KUGELN[i][0] - 1, 2 * KUGELN[i][1], KUGEL[i]);
  return s;
}

// ---------------------------------------------------------------- Lichterkette (40×6, Wand)

const kettY = (x) => Math.round(1 + 4 * (1 - ((x - 39.5) / 39.5) ** 2));
function lichterkette({ licht = 'aus', farbe = 0, ph = 0, nurLicht = false } = {}) {
  const s = hd(40, 6);
  if (!nurLicht) {
    for (let x = 0; x < 80; x++) s.rect(x, kettY(x), 1, 2, x % 9 === 4 ? 'walnut1' : INK_SOFT);
    s.rect(0, 0, 2, 3, 'walnut1').rect(78, 0, 2, 3, 'walnut1');               // Haken an der Wand
  }
  const sch = SCHEMA[farbe % SCHEMA.length];
  for (let i = 0; i < 8; i++) {
    const bx = 2 + i * 10 + 2 + 2 * (i % 2), wy = kettY(bx + 1);
    const on = (i + ph) % 2 === 0;
    if (!nurLicht) s.rect(bx + 1, wy + 2, 2, 2, 'charcoal3');                  // Fassung
    if (nurLicht) { if (on) bulb4(s, bx, wy + 4, sch[i % 4], 'an'); continue; }
    bulb4(s, bx, wy + 4, sch[i % 4], licht === 'aus' ? 'aus' : on ? 'an' : 'dim');
  }
  return s;
}

// ---------------------------------------------------------------- Geschenk (10×9) – Bild 32×18, Pivot (2,18)

function geschenk(f, offen, k = 0) {
  const [c1, c2] = GESCH[f];
  const s = new Sprite(32, 18), o = 2;
  if (!offen) {
    s.part((p) => {                                       // Karton
      p.rect(o + 1, 7, 18, 10, c1[2]);
      p.shadeShape(c1[2], c1, { depth: 2, highlight: 1 });
      p.rect(o + 2, 9, 15, 1, c1[3]);
    }, c1);
    s.rect(o + 8, 7, 4, 10, c2[2]).rect(o + 8, 7, 1, 10, c2[3]).rect(o + 11, 7, 1, 10, c2[1]);   // Band senkrecht
    s.rect(o + 1, 12, 18, 2, c2[2]).rect(o + 1, 12, 18, 1, c2[3]).rect(o + 8, 12, 4, 2, c2[2]);
    s.part((p) => {                                       // Deckel (steht 1 logischen px über)
      p.rect(o - 1, 5, 22, 4, c1[2]);
      p.shadeShape(c1[2], c1, { depth: 1, highlight: 1 });
      p.rect(o + 8, 5, 4, 4, c2[2]).rect(o + 8, 5, 1, 4, c2[3]);
    }, c1);
    s.part((p) => {                                       // Schleife
      p.rect(o + 3, 1, 4, 3, c2[2]).rect(o + 13, 1, 4, 3, c2[2]).rect(o + 7, 2, 6, 2, c2[2]);
      p.rect(o + 9, 2, 2, 2, c2[1]);
      p.set(o + 4, 1, c2[4]).set(o + 14, 1, c2[3]);
      p.set(o + 5, 2, c2[1]).set(o + 15, 2, c2[1]);
    }, c2);
    return s;
  }
  // offen: Karton ohne Deckel, Inneres dunkel, Deckel liegt rechts daneben, Inhalt glitzert
  s.part((p) => {
    p.rect(o + 1, 9, 18, 8, c1[2]);
    p.shadeShape(c1[2], c1, { depth: 2, highlight: 1 });
    p.rect(o + 1, 9, 18, 2, c1[0]).rect(o + 2, 9, 16, 1, c1[1]);           // Öffnung
    p.rect(o + 8, 11, 4, 6, c2[2]).rect(o + 8, 11, 1, 6, c2[3]);
  }, c1);
  s.part((p) => {
    p.rect(o + 19, 13, 10, 4, c1[2]);
    p.shadeShape(c1[2], c1, { depth: 1, highlight: 1 });
    p.rect(o + 22, 13, 4, 4, c2[2]).rect(o + 22, 13, 1, 4, c2[3]);
  }, c1);
  // Glitzern aus dem Inneren (zwei Phasen)
  if (k === 0) { twinkle(s, o + 6, 5, 1, R.yellow[4], R.yellow[2]); s.rect(o + 12, 2, 2, 2, R.pink[2]).set(o + 12, 2, R.pink[4]); s.rect(o + 10, 7, 2, 2, WHITE[3]); }
  else { twinkle(s, o + 6, 6, 1, R.yellow[3], R.yellow[2]); s.rect(o + 12, 4, 2, 2, R.pink[2]).set(o + 12, 4, R.pink[4]); twinkle(s, o + 10, 4, 1, 'white', WHITE[3]); }
  return s;
}

// ---------------------------------------------------------------- Keksdose (10×9) – Bild 30×18, Pivot (2,18)

function keks(p, x, y) {           // runder Keks 4×4
  p.rect(x + 1, y, 2, 1, KEKS[3]).rect(x, y + 1, 4, 2, KEKS[2]).rect(x + 1, y + 3, 2, 1, KEKS[1]);
  p.set(x + 1, y + 1, KEKS[4]).set(x + 2, y + 2, 'walnut1').set(x + 3, y + 1, KEKS[1]);
}
function keksdose(offen, n = 0) {
  const s = new Sprite(30, 18), o = 2;
  if (offen) for (let i = 0; i < n; i++) keks(s, o + 1 + i * 4, 4 - (i % 2));
  s.part((p) => {
    p.rect(o + 1, offen ? 7 : 7, 18, 10, R.red[2]);
    p.shadeShape(R.red[2], R.red, { depth: 2, highlight: 1 });
    p.rect(o + 1, 12, 18, 2, R.gold[2]).rect(o + 1, 12, 18, 1, R.gold[3]).rect(o + 18, 12, 1, 2, R.gold[1]);
    p.pattern(o + 3, 9, 14, 2, R.red[3], { kind: 'dots', step: 4, only: R.red[2] });
    if (offen) p.rect(o + 1, 7, 18, 1, R.red[0]);
  }, R.red);
  if (offen) {
    if (n) for (let i = 0; i < n; i++) keks(s, o + 1 + i * 4, 4 - (i % 2));   // Kekse schauen heraus
    s.part((p) => {                                       // Deckel liegt daneben
      p.rect(o + 19, 11, 7, 6, R.red[1]);
      p.shadeShape(R.red[1], R.red, { depth: 1, highlight: 1, min: 0 });
      p.rect(o + 21, 11, 3, 1, R.gold[3]);
    }, R.red);
  } else {
    s.part((p) => {                                       // Deckel
      p.rect(o - 1, 3, 22, 4, R.red[1]);
      p.rect(o - 1, 3, 22, 1, R.red[2]).rect(o - 1, 6, 22, 1, R.red[0]);
      p.set(o, 3, R.red[3]);
      p.rect(o + 8, 1, 4, 2, R.gold[2]).set(o + 8, 1, R.gold[4]).set(o + 11, 2, R.gold[1]);
    }, R.red);
  }
  return s;
}

// ---------------------------------------------------------------- Kugelkiste (12×7)

function kugelkiste() {
  const s = hd(12, 7);
  for (let i = 0; i < 4; i++) {
    const r = KUGEL[i * 2], x = 3 + i * 6, y = 2;
    s.part((p) => {
      p.circle(x + 1.5, y + 1.5, 2, r[2]);
      p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
      p.set(x + 1, y + 1, r[4]);
    }, r);
  }
  s.part((p) => {
    p.rect(1, 5, 22, 8, PAPPE[2]);
    p.shadeShape(PAPPE[2], PAPPE, { depth: 1, highlight: 1 });
    p.rect(2, 6, 20, 2, WHITE[3]).rect(2, 7, 20, 1, WHITE[2]);              // weißes Etikettband
    p.rect(8, 8, 2, 5, PAPPE[1]).rect(14, 8, 2, 5, PAPPE[1]);               // Fächer
  }, PAPPE);
  return s;
}

// ---------------------------------------------------------------- Ei (8×10)

function ei(f, m) {
  const s = hd(8, 10), r = EIF[f], c2 = EIF_2[f];
  s.part((p) => {
    shadedEgg(p, 1, 3, 14, 16, r);
    const only = null;
    if (m === 1) {                      // zwei Streifen
      for (const [y, x0, w] of [[10, 2, 12], [14, 4, 8]]) {
        for (let x = x0; x < x0 + w; x++) for (let k = 0; k < 2; k++) if (p.get(x, y + k)) p.set(x, y + k, k ? c2[2] : c2[3]);
      }
    } else if (m === 2) {               // Tupfen
      for (const [x, y] of [[4, 8], [10, 10], [6, 14]]) p.rect(x, y, 2, 2, c2[2]).set(x, y, c2[3]);
    } else if (m === 3) {               // Zickzack
      for (let i = 0; i < 6; i++) { const x = 2 + i * 2, y = i % 2 ? 9 : 11; p.rect(x, y, 2, 2, c2[2]); p.set(x, y, c2[3]); }
    }
    p.set(4, 6, r[4]).set(5, 6, r[3]).set(4, 7, r[3]);    // Glanz
    void only;
  }, r);
  return s;
}

function eiGras() {                    // 20×20, Pivot (2,20): Büschel vor dem versteckten Ei
  const s = new Sprite(20, 20), G = R.grass;
  const blade = (x, h, c, lean) => {
    for (let k = 0; k < h; k++) s.set(x + Math.round(lean * k / h), 19 - k, c), s.set(x + 1 + Math.round(lean * k / h * 0.6), 19 - k, k < h - 1 ? c : null);
  };
  blade(0, 6, G[2], -1); blade(2, 5, G[3], 0); blade(5, 8, G[1], 0); blade(8, 5, G[2], 1);
  blade(10, 6, G[3], 0); blade(13, 4, G[2], -1); blade(16, 8, G[1], 1); blade(18, 5, G[2], 0);
  s.rect(0, 18, 20, 2, G[1]).rect(1, 18, 18, 1, G[2]);
  return s;
}

function eiFunkeln() {                 // 16×20: Funkeln oben rechts (P(x+6,y) weiß, P(x+7,y+1) lightWarm)
  const s = hd(8, 10);
  s.sparkle(13, 2, 'white', 2, R.lamp[2]);
  return s;
}

// ---------------------------------------------------------------- Körbchen (14×10)

function korbBasis(p, x, y, w, h) {    // geflochtener Korb (wood), x,y,w,h ohne Umriss
  p.rect(x, y, w, h, R.wood[2]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const band = Math.floor(j / 2), off = band % 2 ? 2 : 0;
    if ((i + off) % 4 === 0) p.set(x + i, y + j, R.wood[1]);
    else if (j % 2 === 0 && (i + off) % 4 === 1) p.set(x + i, y + j, R.wood[3]);
  }
  p.rect(x, y, w, 2, R.wood[3]).rect(x, y, w, 1, R.wood[4]);                  // Rand
  p.rect(x, y + h - 1, w, 1, R.wood[1]).rect(x + w - 1, y + 2, 1, h - 2, R.wood[1]);
}

function koerbchen() {
  const s = hd(14, 10);
  s.part((p) => {                                       // Henkel
    p.rect(7, 1, 14, 2, R.wood[2]).rect(5, 2, 2, 2, R.wood[2]).rect(21, 2, 2, 2, R.wood[2]);
    p.rect(5, 4, 2, 5, R.wood[2]).rect(21, 4, 2, 5, R.wood[2]);
    p.rect(7, 1, 14, 1, R.wood[3]).rect(5, 4, 1, 5, R.wood[3]);
  }, R.wood);
  s.part((p) => korbBasis(p, 1, 9, 26, 10), R.wood);
  return s;
}

function korbEi(f) {                   // Ei-Spitze, die oben aus dem Korb schaut (6×5), Pivot (0,0)
  const s = new Sprite(6, 5), r = EIF[f];
  s.part((p) => { eggShape(p, 1, 1, 4, 6, r[2]); p.set(2, 1, r[4]).set(1, 2, r[3]).set(4, 3, r[1]); }, r);
  return s.crop(0, 0, 6, 5);
}

function leistenEi(r) {                // Eierleiste 6×8, Pivot (0,0)
  const s = new Sprite(6, 8);
  s.part((p) => { eggShape(p, 1, 1, 4, 6, r[2]); p.set(2, 2, r[4]).set(1, 3, r[3]).set(4, 5, r[1]).set(3, 6, r[1]); }, r);
  return s;
}
const BLASS = ['#a3a3ad', '#d6d6de', '#eeeef4', '#fffaf2', '#ffffff'];       // EI_BLASS = greyLight

// ---------------------------------------------------------------- Eiermalen (16×12)

function eiermalen(f, m) {
  const s = hd(16, 12);
  // Tisch
  s.part((p) => {
    p.rect(4, 18, 2, 6, R.wood[2]).rect(26, 18, 2, 6, R.wood[2]);
    p.set(5, 18, R.wood[1]).set(27, 18, R.wood[1]);
  }, R.wood);
  s.part((p) => {
    p.rect(1, 13, 30, 4, R.wood[2]);
    p.rect(1, 13, 30, 1, R.wood[4]).rect(1, 14, 30, 1, R.wood[3]).rect(1, 16, 30, 1, R.wood[1]);
  }, R.wood);
  // Pinsel im Topf (hinter dem blauen Becher)
  s.part((p) => { p.rect(14, 1, 2, 6, R.wood[1]); p.set(14, 1, R.wood[3]); }, null);
  s.rect(14, 0, 2, 2, R.yellow[2]).set(14, 0, R.yellow[4]);
  // zwei Farbbecher
  for (const [x, ramp] of [[3, R.red], [11, R.blue]]) {
    s.part((p) => {
      p.rect(x, 7, 6, 6, R.porcelain[2]);
      p.shadeShape(R.porcelain[2], R.porcelain, { depth: 1, highlight: 1 });
      p.rect(x, 7, 6, 2, ramp[2]).set(x, 7, ramp[3]).set(x + 5, 8, ramp[1]);
    }, R.porcelain);
  }
  // Ei auf dem Ständer
  const r = EIF[f], c2 = EIF_2[f];
  s.part((p) => {
    shadedEgg(p, 23, 0, 8, 10, r);
    if (m) p.rect(24, 4, 6, 2, c2[2]).rect(24, 4, 6, 1, c2[3]);
    else p.rect(25, 6, 2, 2, c2[2]).set(25, 6, c2[3]);
    p.set(25, 2, r[4]);
  }, r);
  s.part((p) => { p.rect(24, 10, 6, 2, R.gold[2]); p.set(24, 10, R.gold[3]); p.rect(26, 12, 2, 1, R.gold[1]); }, R.gold);
  return s;
}

// ---------------------------------------------------------------- Drachen (12×12)

/** Rauten-Drachen (logisch 7×9 + Umriss), oben links der Raute = (x, y) in HD. */
function drachenBild(p, x, y, c1, c2) {
  const cx = x + 7, top = y + 1, mid = y + 8, bot = y + 17;
  p.part((q) => {
    q.poly([[cx, top], [x + 15, mid], [cx, bot], [x - 1, mid]], c2[2]);
    q.poly([[cx, top], [x + 15, mid], [x - 1, mid]], c1[2]);
    // Licht oben links, Schatten unten rechts
    q.line(cx - 1, top + 2, x + 2, mid - 1, c1[3]);
    q.line(cx + 1, bot - 2, x + 12, mid + 2, c2[1]);
    q.rect(cx - 1, top + 1, 2, bot - top - 1, R.wood[1]);                    // Kreuz
    q.rect(x + 1, mid - 1, 13, 2, R.wood[1]);
    q.set(cx - 1, top + 1, R.wood[2]);
  }, R.walnut);
}

function garnrolle(p) {               // box(x+8, y+8, 4, 4) wood
  p.part((q) => {
    q.rect(17, 17, 6, 6, R.wood[2]);
    q.rect(17, 17, 6, 1, R.wood[3]).rect(17, 22, 6, 1, R.wood[3]);
    q.rect(18, 18, 4, 4, R.cream[2]).rect(18, 19, 4, 1, R.cream[1]).rect(18, 21, 4, 1, R.cream[1]);
    q.set(18, 18, R.cream[3]);
  }, R.wood);
}

function drachenLiegt(f) {
  const s = hd(12, 12), [c1, c2] = DRACHE[f];
  drachenBild(s, 2, 0, c1, c2);
  // Schwanz mit zwei Schleifen
  s.rect(9, 18, 2, 2, INK_SOFT).rect(10, 20, 2, 2, INK_SOFT);
  s.rect(7, 19, 4, 2, R.red[2]).set(7, 19, R.red[3]);
  s.rect(12, 21, 3, 2, R.yellow[2]).set(12, 21, R.yellow[4]);
  garnrolle(s);
  return s;
}

function drachenFliegt() { const s = hd(12, 12); garnrolle(s); return s; }

function drachenFlug(f, sw) {         // 20×36, Pivot (2,0) = logisch (kx, ky)
  const s = new Sprite(20, 36), [c1, c2] = DRACHE[f], o = 2, d = 2 * sw;
  drachenBild(s, o, 0, c1, c2);
  // Schwanz: durchgehende Schnur, pendelt mit sw (unten stärker), zwei Schleifen daran
  const tx = (y) => o + 7 + Math.round(d * Math.sin(((y - 18) / 16) * Math.PI * 0.9) * (0.4 + 0.6 * (y - 18) / 16));
  for (let y = 18; y < 35; y++) s.set(tx(y), y, INK_SOFT);
  const schleife = (y, r) => { const x = tx(y); s.rect(x - 2, y - 1, 2, 3, r[2]).rect(x + 1, y - 1, 2, 3, r[2]).set(x - 2, y - 1, r[3]).set(x + 2, y + 1, r[1]).set(x, y, r[1]); };
  schleife(24, R.red);
  schleife(32, R.yellow);
  return s;
}

// ---------------------------------------------------------------- Laterne (8×14)

function laterne(f, on, nurLicht = false) {
  const s = hd(8, 14), r = LAMP[f];
  if (nurLicht) {
    s.rrect(2, 4, 12, 12, r[3], 2).rect(4, 6, 8, 8, r[4] === '#ffffff' ? r[3] : r[3]);
    s.rect(6, 8, 4, 6, R.lamp[2]).rect(7, 9, 2, 3, R.lamp[3]);
    return s;
  }
  // Stab und Fuß
  s.part((p) => {
    p.rect(7, 18, 2, 8, R.wood[1]).set(7, 18, R.wood[2]);
    p.rect(3, 26, 10, 2, R.wood[2]).rect(3, 26, 10, 1, R.wood[3]);
  }, R.wood);
  // Bügel
  s.rect(6, 0, 4, 1, 'walnut1').rect(5, 1, 1, 2, 'walnut1').rect(10, 1, 1, 2, 'walnut1');
  // Papierkörper
  const base = on ? r[3] : r[2], rib = on ? r[2] : r[1], hi = on ? r[4] : r[3];
  s.part((p) => {
    p.rrect(1, 4, 14, 13, base, 3);
    p.rect(3, 5, 9, 1, hi).set(2, 6, hi).rect(2, 7, 1, 3, hi);
    p.rect(5, 6, 1, 10, rib).rect(10, 6, 1, 10, rib);
    p.rect(3, 15, 10, 1, rib);
    if (on) { p.rect(6, 8, 4, 6, R.lamp[2]).rect(7, 9, 2, 3, R.lamp[3]); }
  }, on ? r[1] : r[0]);
  s.rect(4, 3, 8, 2, 'charcoal3').rect(4, 3, 8, 1, 'charcoal4');            // Deckel
  s.rect(5, 17, 6, 1, 'charcoal3');                                          // Boden
  return s;
}

// ---------------------------------------------------------------- Lampions (40×30)

const seilY = (x) => 5 + 6 * (1 - ((x - 39.5) / 34) ** 2);
function lampion(p, cx, top, r, on, nurLicht) {
  const base = on ? r[3] : r[2], rib = on ? r[2] : r[1], hi = on ? r[4] : r[3];
  if (nurLicht) {
    p.rrect(cx - 2, top + 3, 6, 8, base, 2);
    p.rect(cx - 1, top + 5, 4, 4, R.lamp[2]).rect(cx, top + 6, 2, 2, R.lamp[3]);
    return;
  }
  // Papierlampion 8×10 innen (+ Umriss = R(lx-2, ly+1, 5, 6) logisch), Mitte zwischen cx und cx+1
  p.part((q) => {
    q.rrect(cx - 3, top + 2, 8, 10, base, 3);
    q.rect(cx - 2, top + 4, 6, 1, rib).rect(cx - 2, top + 9, 6, 1, rib);
    q.set(cx - 1, top + 2, hi).set(cx - 2, top + 3, hi).set(cx - 3, top + 5, hi).set(cx - 3, top + 6, hi);
    if (on) q.rect(cx - 1, top + 5, 4, 4, R.lamp[2]).rect(cx, top + 6, 2, 2, R.lamp[3]);
  }, on ? r[1] : r[0]);
  p.rect(cx - 1, top, 4, 2, 'charcoal3').set(cx - 1, top, 'charcoal4');
  p.rect(cx, top + 12, 2, 2, 'charcoal3');
}
function lampions(on, nurLicht = false) {
  const s = hd(40, 30);
  if (!nurLicht) {
    for (const x of [2, 74]) {
      s.part((p) => { p.rect(x + 1, 4, 2, 56, R.wood[2]); p.rect(x + 1, 4, 1, 56, R.wood[3]); }, R.wood);
      s.part((p) => { p.rect(x, 1, 4, 3, R.wood[2]); p.rect(x, 1, 4, 1, R.wood[4]); }, R.wood);
    }
    for (let x = 6; x <= 73; x++) s.rect(x, Math.round(seilY(x)), 1, 2, INK_SOFT);
  }
  LAMP_X.forEach((lx, i) => {
    const cx = 2 * lx, ry = Math.round(seilY(cx)), top = 2 * (3 + LAMP_DY[i]) + 2;
    if (!nurLicht) s.rect(cx, ry + 1, 2, Math.max(1, top - ry - 1), INK_SOFT);
    lampion(s, cx, top, LAMP[i % LAMP.length], on, nurLicht);
  });
  return s;
}

// ---------------------------------------------------------------- Hüpfsack (10×10)

function huepfsack() {
  const s = hd(10, 10);
  s.part((p) => {
    p.poly([[4, 7], [16, 7], [18, 18], [17, 19], [3, 19], [2, 18]], JUTE[2]);
    p.shadeShape(JUTE[2], JUTE, { depth: 2, highlight: 1 });
    p.pattern(5, 10, 11, 8, JUTE[1], { kind: 'dots', step: 3, only: JUTE[2] });
    p.rect(6, 12, 1, 3, JUTE[3]).rect(12, 10, 1, 4, JUTE[1]);
  }, JUTE);
  s.part((p) => {                                       // gerafftes Oberteil
    p.rect(6, 2, 8, 5, JUTE[1]);
    p.set(7, 2, JUTE[3]).set(9, 2, JUTE[2]).set(11, 2, JUTE[3]).set(8, 3, JUTE[2]).set(12, 3, JUTE[2]);
  }, JUTE);
  s.rect(4, 6, 12, 2, R.wood[1]).rect(4, 6, 12, 1, R.wood[2]);               // Kordel
  s.rect(14, 8, 2, 3, R.wood[1]);
  return s;
}
function huepfsackBenutzt() {
  const s = hd(10, 10);
  s.rect(2, 18, 16, 2, JUTE[1]).rect(3, 18, 14, 1, JUTE[2]).set(2, 19, JUTE[0]).set(17, 19, JUTE[0]);
  return s;
}

// ---------------------------------------------------------------- Medaillenbühne (30×14)

function medaille(p, x, y) {          // Band (rot/blau) + Goldscheibe, x = HD-Spalte von mx
  p.rect(x, y, 2, 4, R.red[2]).set(x, y, R.red[3]);
  p.rect(x + 2, y, 2, 4, R.blue[2]).set(x + 3, y, R.blue[3]);
  p.part((q) => {
    q.circle(x + 1.5, y + 6.5, 2.5, R.gold[2]);
    q.shadeShape(R.gold[2], R.gold, { depth: 1, highlight: 1 });
    q.set(x + 1, y + 5, R.gold[4]);
  }, R.gold);
}
function buehne(sw = 0) {
  const s = hd(30, 14);
  // Galgen
  s.rect(4, 0, 2, 16, R.wood[2]).rect(5, 2, 1, 14, R.wood[1]);
  s.rect(54, 0, 2, 16, R.wood[2]).rect(55, 2, 1, 14, R.wood[1]);
  s.rect(4, 0, 52, 2, R.wood[2]).rect(4, 0, 52, 1, R.wood[3]);
  for (let i = 0; i < 3; i++) medaille(s, 2 * (8 + i * 7) + 2 * sw, 2);
  // Bühne
  s.part((p) => {
    p.rect(1, 17, 58, 10, R.blue[2]);
    p.shadeShape(R.blue[2], R.blue, { depth: 2, highlight: 1 });
    p.rect(2, 18, 56, 2, R.blue[3]).rect(2, 18, 56, 1, R.blue[4]);
  }, R.blue);
  for (let i = 0; i < 3; i++) star(s, 2 * (6 + i * 9) - 2, 20, R.yellow);
  return s;
}

// ---------------------------------------------------------------- Festkiste (16×12)

function emblem(p, z, x, y) {         // Festbild vorn auf der Kiste, (x, y) = HD links oben der Fläche 6×8
  if (z === 0) p.part((q) => shadedEgg(q, x + 1, y + 1, 4, 6, R.pink).set(x + 2, y + 2, 'white'), R.pink);
  else if (z === 1) {
    p.rect(x + 3, y, 1, 2, INK_SOFT);
    p.part((q) => { q.rrect(x, y + 2, 7, 5, R.orange[2], 1); q.rect(x + 1, y + 3, 1, 2, R.orange[4]); q.rect(x + 2, y + 6, 3, 1, R.orange[1]); }, R.orange);
  } else if (z === 2) {
    p.part((q) => {
      q.poly([[x + 3.5, y], [x + 7, y + 4], [x + 3.5, y + 8], [x, y + 4]], R.yellow[2]);
      q.poly([[x + 3.5, y], [x + 7, y + 4], [x, y + 4]], R.red[2]);
      q.set(x + 3, y + 2, R.red[3]);
    }, R.walnut);
  } else {
    p.part((q) => {
      q.poly([[x + 3.5, y], [x + 7, y + 5], [x, y + 5]], TANNE[2]);
      q.poly([[x + 3.5, y + 2], [x + 8, y + 8], [x - 1, y + 8]], TANNE[2]);
      q.shadeShape(TANNE[2], TANNE, { depth: 1, highlight: 1 });
      q.rect(x + 3, y + 5, 2, 2, R.red[2]).set(x + 3, y + 5, R.red[4]);
    }, TANNE);
  }
}
function festkiste(z, offen) {
  const H = offen ? 44 : 24, s = new Sprite(36, H), dy = offen ? 20 : 0, o = 2;
  s.part((p) => {                                       // Truhe
    p.rect(o + 1, dy + 9, 30, 14, KISTE[2]);
    p.shadeShape(KISTE[2], KISTE, { depth: 2, highlight: 1 });
    p.rect(o + 2, dy + 10, 28, 2, KISTE[3]).rect(o + 2, dy + 10, 28, 1, KISTE[4]);
    p.rect(o + 6, dy + 16, 2, 2, R.yellow[2]).rect(o + 24, dy + 14, 2, 2, R.pink[2]);
    p.rect(o + 26, dy + 20, 2, 2, R.teal[2]).rect(o + 4, dy + 20, 2, 2, WHITE[3]);
    p.set(o + 4, dy + 20, 'white');
  }, KISTE);
  emblem(s, z, o + 13, dy + 12);
  if (offen) {
    s.rect(o + 1, dy + 4, 30, 5, KISTE[0]).rect(o + 2, dy + 5, 28, 3, KISTE[1]);  // Inneres
    s.part((p) => {                                     // Deckel hochgeklappt
      p.rect(o - 1, dy - 1, 34, 4, KISTE[1]);
      p.rect(o - 1, dy - 1, 34, 1, KISTE[2]).rect(o - 1, dy + 2, 34, 1, KISTE[0]);
      p.set(o, dy - 1, KISTE[3]);
    }, KISTE);
    s.blit(icon(ICON_BILD[z]), o + 8, 0);
  } else {
    s.part((p) => {                                     // Deckel zu
      p.rect(o - 1, 5, 34, 4, KISTE[1]);
      p.rect(o - 1, 5, 34, 1, KISTE[2]).rect(o - 1, 8, 34, 1, KISTE[0]);
      p.set(o, 5, KISTE[3]);
    }, KISTE);
    s.part((p) => { p.rect(o + 14, 6, 4, 4, R.gold[2]); p.set(o + 14, 6, R.gold[4]).rect(o + 15, 8, 2, 1, R.gold[0]); }, R.gold);
  }
  return s;
}

// ---------------------------------------------------------------- Symbole (7×7 → 14×14)

function icon(name) {
  const s = new Sprite(14, 14);
  if (name === 'baum') {
    s.part((p) => {
      p.poly([[7, 2], [11, 7], [3, 7]], TANNE[2]);
      p.poly([[7, 4], [13, 11], [1, 11]], TANNE[2]);
      p.shadeShape(TANNE[2], TANNE, { depth: 1, highlight: 1 });
      p.rect(5, 5, 2, 2, R.yellow[2]).set(5, 5, R.yellow[4]);
      p.rect(6, 8, 2, 2, R.red[2]).set(6, 8, R.red[4]);
      p.rect(9, 9, 2, 2, R.blue[2]).set(9, 9, R.blue[4]);
      p.rect(3, 9, 2, 1, R.lamp[2]);
    }, TANNE);
    s.part((p) => p.rect(6, 12, 2, 1, R.wood[2]), R.wood);
    s.rect(6, 0, 2, 2, WHITE[3]).set(6, 0, 'white');
  } else if (name === 'ei') {
    s.part((p) => {
      shadedEgg(p, 2, 1, 10, 12, R.pink);
      for (let x = 0; x < 14; x++) for (const y of [7, 8]) if (p.get(x, y)) p.set(x, y, y === 7 ? R.yellow[3] : R.yellow[2]);
      p.set(5, 3, 'white').set(4, 4, R.pink[4]);
    }, R.pink);
  } else if (name === 'drachen') {
    s.part((p) => {
      p.poly([[6, 0.5], [11.5, 5], [6, 11], [0.5, 5]], R.yellow[2]);
      p.poly([[6, 0.5], [11.5, 5], [0.5, 5]], R.red[2]);
      p.poly([[0.5, 5], [6, 5], [6, 11]], R.blue[2]);
      p.set(5, 2, R.red[4]).set(4, 3, R.red[3]);
    }, R.walnut);
    s.rect(7, 10, 2, 1, INK_SOFT).rect(9, 11, 2, 1, INK_SOFT).rect(11, 12, 2, 1, INK_SOFT).rect(13, 13, 1, 1, INK_SOFT);
  } else if (name === 'lampion') {
    s.rect(6, 0, 2, 2, INK_SOFT).rect(6, 12, 2, 2, INK_SOFT);
    s.part((p) => {
      p.ellipse(6.5, 7, 5.5, 4.5, R.orange[2]);
      p.shadeShape(R.orange[2], R.orange, { depth: 1, highlight: 1 });
      p.rect(2, 4, 2, 3, R.lamp[2]).set(2, 4, R.lamp[3]);
      p.rect(2, 9, 10, 1, R.orange[1]);
    }, R.orange);
  } else if (name === 'medaille') {
    s.rect(2, 0, 2, 2, R.red[2]).rect(4, 2, 2, 2, R.red[2]).set(2, 0, R.red[3]);
    s.rect(10, 0, 2, 2, R.blue[2]).rect(8, 2, 2, 2, R.blue[2]).set(10, 0, R.blue[3]);
    s.part((p) => {
      p.circle(6.5, 8.5, 4, R.gold[2]);
      p.shadeShape(R.gold[2], R.gold, { depth: 1, highlight: 1 });
      p.rect(6, 7, 2, 3, R.gold[3]).set(6, 7, R.gold[4]);
      p.set(4, 6, R.gold[4]);
    }, R.gold);
  }
  return s;
}
const ICON_BILD = ['ei', 'lampion', 'drachen', 'baum'];

/** Album: noch nicht gefunden = blass grau (grauPal: 75 % Richtung greyLight). */
const GRAUTOENE = ['#8e8aa6', '#a3a3ad', '#d3d3e2', '#d6d6de', '#eeeef4'];
function grau(sp) {
  const s = sp.clone();
  s.px = s.px.map((c) => {
    if (!c) return c;
    const l = lum(c);
    return l < 0.32 ? GRAUTOENE[0] : l < 0.5 ? GRAUTOENE[1] : l < 0.66 ? GRAUTOENE[2] : l < 0.8 ? GRAUTOENE[3] : GRAUTOENE[4];
  });
  return s;
}

// ---------------------------------------------------------------- Hand-Dinge, Posen, Partikel

function itemEi() {                   // R(x-2, y-4, 4, 5): 8×10, Griff (4, 8)
  const s = new Sprite(8, 10);
  s.part((p) => shadedEgg(p, 1, 1, 6, 8, R.pink).set(2, 3, 'white'), R.pink);
  return s;
}
function itemKorb() {                 // x-3 … x+3, y-4 … y+2: 14×14, Griff (6, 8)
  const s = new Sprite(14, 14);
  s.part((p) => { p.rect(4, 1, 6, 1, R.wood[2]); p.rect(3, 2, 1, 4, R.wood[2]).rect(10, 2, 1, 4, R.wood[2]); }, R.wood);
  s.rect(4, 5, 2, 2, R.pink[2]).set(4, 5, R.pink[4]).rect(8, 5, 2, 2, R.blue[2]).set(8, 5, R.blue[4]);
  s.part((p) => korbBasis(p, 1, 7, 12, 6), R.wood);
  return s;
}
function itemLaterne() {              // x-2 … x+2, y-10 … y-1: 10×20, Griff (4, 20)
  const s = new Sprite(10, 20), r = LAMP[0];
  s.rect(4, 10, 2, 10, R.wood[1]).set(4, 10, R.wood[2]);
  s.part((p) => {
    p.rrect(1, 1, 8, 8, r[3], 2);
    p.set(2, 2, r[4]).rect(2, 3, 1, 2, r[4]);
    p.rect(3, 3, 4, 4, R.lamp[2]).set(4, 4, R.lamp[3]);
  }, r[1]);
  s.rect(3, 0, 4, 1, 'charcoal3');
  return s;
}
function itemGeschenk() {             // x-3 … x+3, y-5 … y+1: 14×14, Griff (6, 10)
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(1, 3, 12, 10, R.red[2]);
    p.shadeShape(R.red[2], R.red, { depth: 1, highlight: 1 });
    p.rect(6, 3, 2, 10, R.yellow[2]).set(6, 3, R.yellow[4]).rect(1, 7, 12, 2, R.yellow[2]).rect(1, 7, 12, 1, R.yellow[3]);
  }, R.red);
  s.rect(3, 0, 3, 3, R.yellow[2]).rect(8, 0, 3, 3, R.yellow[2]).set(3, 0, R.yellow[4]).set(8, 0, R.yellow[4]);
  return s;
}
function itemKugel() {                // x-1 … x+1, y-2 … y+1: 6×8, Griff (2, 4)
  const s = new Sprite(6, 8);
  s.rect(2, 0, 2, 2, 'steel1');
  s.part((p) => { p.circle(2.5, 4.5, 2, R.red[2]); p.shadeShape(R.red[2], R.red, { depth: 1, highlight: 1 }); p.set(2, 3, R.red[4]); }, R.red);
  return s;
}
function itemMedaille() {             // x-1 … x+1, y-2 … y+1: 6×8, Griff (2, 4)
  const s = new Sprite(6, 8);
  s.rect(0, 0, 2, 2, R.red[2]).rect(4, 0, 2, 2, R.blue[2]).set(0, 0, R.red[3]).set(4, 0, R.blue[3]);
  s.part((p) => { p.circle(2.5, 4.5, 2, R.gold[2]); p.shadeShape(R.gold[2], R.gold, { depth: 1, highlight: 1 }); p.set(2, 3, R.gold[4]); }, R.gold[0]);
  return s;
}

function poseMalen(n) {               // Pinsel: R(hx, hy-4, 1, 4) + Spitze P(hx, hy-5): 4×10, Pivot (1, 10)
  const s = new Sprite(4, 10), r = EIF[n];
  s.rect(1, 2, 2, 8, R.wood[1]).rect(1, 2, 1, 8, R.wood[2]);
  s.rect(1, 0, 2, 2, r[2]).set(1, 0, r[4]);
  return s;
}
function poseSack(bw, lh) {           // R(bx-1, legTop-1, bw+2, lh+2): Pivot (2, 2) = (F.bx, F.legTop)
  const W = 2 * (bw + 2), H = 2 * (lh + 2), s = new Sprite(W, H);
  s.part((p) => {
    p.rect(1, 1, W - 2, H - 2, JUTE[2]);
    p.shadeShape(JUTE[2], JUTE, { depth: 2, highlight: 1 });
    p.pattern(3, 5, W - 6, H - 8, JUTE[1], { kind: 'dots', step: 3, only: JUTE[2] });
    p.rect(1, 1, W - 2, 2, JUTE[1]).rect(2, 1, W - 4, 1, JUTE[3]);         // Saum oben (JUTE_D)
  }, JUTE);
  return s;
}
function poseNaschen() {              // Keks R(hx-1, hy-1, 2, 2): 4×4, Pivot (2, 2)
  const s = new Sprite(4, 4);
  keks(s, 0, 0);
  return s;
}

function figMedaille() {              // P(mx, my-1) rot, P(mx+1, my-1) blau, R(mx, my, 2, 2) GOLD: 4×6, Pivot (0, 2)
  const s = new Sprite(4, 6);
  s.rect(0, 0, 2, 2, R.red[2]).set(0, 0, R.red[3]).rect(2, 0, 2, 2, R.blue[2]).set(3, 0, R.blue[3]);
  s.rect(0, 2, 4, 4, R.gold[2]).set(0, 2, R.gold[1]).set(3, 2, R.gold[1]).set(0, 5, R.gold[1]).set(3, 5, R.gold[0]);
  s.set(1, 3, R.gold[4]).set(2, 3, R.gold[3]).set(1, 4, R.gold[3]).set(2, 5, R.gold[1]).set(3, 4, R.gold[1]);
  return s;
}

function pKonfetti(i) {               // R(x, y, 2, 1): 4×2
  const s = new Sprite(4, 2), r = KONF[i];
  s.rect(0, 0, 4, 2, r[2]).rect(0, 0, 2, 1, r[3]).set(3, 1, r[1]);
  return s;
}
function pEi(f) {                     // R(x-1, y-1, 2, 3) + P(x-1, y-1) weiß: 4×6, Pivot (2, 2)
  const s = new Sprite(4, 6), r = EIF[f];
  eggShape(s, 0, 0, 4, 6, r[2]);
  s.set(1, 1, 'white').set(3, 4, r[1]).set(2, 5, r[1]);
  return s;
}
function pKruemel(k) {                // P(x, y): 2×2
  const s = new Sprite(2, 2);
  s.rect(0, 0, 2, 2, k ? KEKS[1] : KEKS[2]).set(0, 0, k ? KEKS[2] : KEKS[3]);
  return s;
}

// ---------------------------------------------------------------- Blatt

const sheet = new Blatt('feste');
const gruppen = {};                   // für die Vorschau
const add = (gruppe, name, sp, opts = {}) => { sheet.add(name, sp, opts); (gruppen[gruppe] ||= []).push(sp); };
const T = (n) => 'feste:' + n;

// Lichterbaum
add('baum', T('lichterbaum.aus'), tannenbaum({ licht: 'aus' }), { logical: [20, 40] });
for (let f = 0; f < 4; f++) for (let ph = 0; ph < 2; ph++) {
  add('baum', T(`lichterbaum.an${f}.${ph}`), tannenbaum({ licht: 'an', farbe: f, ph }), { logical: [20, 40], tag: T(`lichterbaum.an${f}`), duration: 500 });
}
for (let n = 1; n <= 8; n++) add('baum2', T(`lichterbaum.schmuck${n}`), baumSchmuck(n), { logical: [20, 40] });
for (let f = 0; f < 4; f++) for (let ph = 0; ph < 2; ph++) {
  add('baum2', T(`lichterbaum.leuchten${f}.${ph}`), tannenbaum({ farbe: f, ph, nurLicht: true }), { logical: [20, 40], tag: T(`lichterbaum.leuchten${f}`), duration: 500 });
}
// Lichterkette
add('kette', T('lichterkette.aus'), lichterkette({ licht: 'aus' }), { logical: [40, 6] });
for (let f = 0; f < 4; f++) for (let ph = 0; ph < 2; ph++) {
  add('kette', T(`lichterkette.an${f}.${ph}`), lichterkette({ licht: 'an', farbe: f, ph }), { logical: [40, 6], tag: T(`lichterkette.an${f}`), duration: 500 });
}
for (let f = 0; f < 4; f++) for (let ph = 0; ph < 2; ph++) {
  add('kette', T(`lichterkette.leuchten${f}.${ph}`), lichterkette({ farbe: f, ph, nurLicht: true }), { logical: [40, 6], tag: T(`lichterkette.leuchten${f}`), duration: 500 });
}
// Geschenk, Keksdose, Kugelkiste
for (let f = 0; f < 4; f++) {
  add('klein', T(`geschenk.v${f}.zu`), geschenk(f, false), { pivot: { x: 2, y: 18 } });
  for (let k = 0; k < 2; k++) add('klein', T(`geschenk.v${f}.offen.${k}`), geschenk(f, true, k), { pivot: { x: 2, y: 18 }, tag: T(`geschenk.v${f}.offen`), duration: 500 });
}
add('klein', T('keksdose.zu'), keksdose(false), { pivot: { x: 2, y: 18 } });
for (let n = 0; n <= 4; n++) add('klein', T(`keksdose.offen${n}`), keksdose(true, n), { pivot: { x: 2, y: 18 } });
add('klein', T('kugelkiste'), kugelkiste(), { logical: [12, 7] });
// Eier
for (let f = 0; f < 6; f++) for (let m = 0; m < 4; m++) add('ei', T(`ei.v${f}.muster${m}`), ei(f, m), { logical: [8, 10] });
add('ei', T('ei.gras'), eiGras(), { pivot: { x: 2, y: 20 } });
add('ei', T('ei.funkeln'), eiFunkeln(), { logical: [8, 10] });
// Körbchen
add('korb', T('koerbchen'), koerbchen(), { logical: [14, 10] });
for (let f = 0; f < 6; f++) add('korb', T(`koerbchen.ei.v${f}`), korbEi(f), { pivot: { x: 0, y: 0 } });
for (let f = 0; f < 6; f++) add('korb', T(`koerbchen.leiste.v${f}`), leistenEi(EIF[f]), { pivot: { x: 0, y: 0 } });
add('korb', T('koerbchen.leiste.blass'), leistenEi(BLASS), { pivot: { x: 0, y: 0 } });
// Eiermalen
for (let f = 0; f < 6; f++) for (const [m, nm] of [[0, 'punkt'], [1, 'streifen']]) add('malen', T(`eiermalen.v${f}.${nm}`), eiermalen(f, m), { logical: [16, 12] });
// Drachen
for (let f = 0; f < 2; f++) add('drachen', T(`drachen.v${f}.liegt`), drachenLiegt(f), { logical: [12, 12] });
add('drachen', T('drachen.fliegt'), drachenFliegt(), { logical: [12, 12] });
for (let f = 0; f < 2; f++) [0, 1, 0, -1].forEach((sw, n) => add('drachen', T(`drachen.v${f}.flug.${n}`), drachenFlug(f, sw), { pivot: { x: 2, y: 0 }, tag: T(`drachen.v${f}.flug`), duration: 520 }));
// Laternen
for (let f = 0; f < 6; f++) {
  add('laterne', T(`laterne.v${f}.an`), laterne(f, true), { logical: [8, 14] });
  add('laterne', T(`laterne.v${f}.aus`), laterne(f, false), { logical: [8, 14] });
  add('laterne', T(`laterne.v${f}.leuchten`), laterne(f, true, true), { logical: [8, 14] });
}
// Lampions
add('lampions', T('lampions.an'), lampions(true), { logical: [40, 30] });
add('lampions', T('lampions.aus'), lampions(false), { logical: [40, 30] });
add('lampions', T('lampions.leuchten'), lampions(true, true), { logical: [40, 30] });
// Lichtschein (HD-Fix glow): Nachts legt glanz (61-feste.js) fünf ovale Scheiben (außen → Kern, 100 … 36 % des
// Radius) mit steigendem globalAlpha übereinander: ein runder, zur Mitte hin hellerer Schein statt harter
// Rechtecke. Jede Scheibe ist voll deckend, ihr Rand gedithert (Bayer 4×4, nach außen dünner), Pivot = Mitte.
// rx, ry = äußere Halbachsen logisch.
const SCHEIN_STUFEN = [['aussen', 1, 2.5, 2], ['weit', 0.84, 2.5, 2], ['mitte', 0.68, 2, 2], ['nah', 0.52, 2, 3], ['kern', 0.36, 2, 3]];
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
function scheinScheibe(rx, ry, weich, c) {
  const s = new Sprite(2 * rx, 2 * ry), mx = rx - 0.5, my = ry - 0.5;
  for (let y = 0; y < 2 * ry; y++) {
    for (let x = 0; x < 2 * rx; x++) {
      const dx = x - mx, dy = y - my, d = Math.hypot(dx / rx, dy / ry);
      if (d >= 1) continue;
      const k = d > 0 ? (Math.hypot(dx, dy) * (1 / d - 1)) / weich : 1;   // px bis zum Rand längs des Strahls
      if (k >= 1 || k > (BAYER[y & 3][x & 3] + 0.5) / 16) s.set(x, y, c);
    }
  }
  return s;
}
function schein(form, rx, ry) {
  for (const [st, f, weich, ton] of SCHEIN_STUFEN) {
    const hx = Math.round(2 * rx * f), hy = Math.round(2 * ry * f);
    add('schein', T(`schein.${form}.${st}`), scheinScheibe(hx, hy, weich, RAMPS.lamp[ton]), { pivot: { x: hx, y: hy } });
  }
}
schein('lichterbaum', 15, 24);     // Mitte (x+10, y+20): der ganze Baum leuchtet
schein('lichterkette', 25, 10);    // Mitte (x+20, y+4): längs der Lämpchen
schein('laterne', 10, 10);         // Mitte (x+4, y+5): Glas
schein('lampions', 25, 13);        // Mitte (x+20, y+9): die fünf Lampions an der Schnur
// Hüpfsack, Medaillenbühne, Festkiste
add('sommer', T('huepfsack'), huepfsack(), { logical: [10, 10] });
add('sommer', T('huepfsack.benutzt'), huepfsackBenutzt(), { logical: [10, 10] });
add('sommer', T('medaillenbuehne'), buehne(0), { logical: [30, 14] });
[-1, 0, 1, 0].forEach((sw, n) => add('sommer', T(`medaillenbuehne.wackeln.${n}`), buehne(sw), { logical: [30, 14], tag: T('medaillenbuehne.wackeln'), duration: 80 }));
for (let z = 0; z < 4; z++) {
  add('kiste', T(`festkiste.v${z}.zu`), festkiste(z, false), { pivot: { x: 2, y: 24 } });
  add('kiste', T(`festkiste.v${z}.offen`), festkiste(z, true), { pivot: { x: 2, y: 44 } });
}
// Hand-Dinge
add('dinge', 'item.feste:ei', itemEi(), { pivot: { x: 4, y: 8 } });
add('dinge', 'item.feste:koerbchen', itemKorb(), { pivot: { x: 6, y: 8 } });
add('dinge', 'item.feste:laterne', itemLaterne(), { pivot: { x: 4, y: 20 } });
add('dinge', 'item.feste:geschenk', itemGeschenk(), { pivot: { x: 6, y: 10 } });
add('dinge', 'item.feste:kugel', itemKugel(), { pivot: { x: 2, y: 4 } });
add('dinge', 'item.feste:medaille', itemMedaille(), { pivot: { x: 2, y: 4 } });
// Posen-Overlays
for (let n = 0; n < 6; n++) add('dinge', `pose.feste:malen.over.${n}`, poseMalen(n), { pivot: { x: 1, y: 10 }, tag: 'pose.feste:malen.over', duration: 1000 });
add('dinge', 'pose.feste:laterne.over', itemLaterne(), { pivot: { x: 4, y: 20 } });
for (const [bw, lh] of [[6, 3], [7, 4], [8, 5], [8, 6]]) add('dinge', `pose.feste:sackhuepfen.over.b${bw}l${lh}`, poseSack(bw, lh), { pivot: { x: 2, y: 2 } });
add('dinge', 'pose.feste:naschen.over', poseNaschen(), { pivot: { x: 2, y: 2 } });
// Figuren-Ebene Medaille
for (const b of ['b6x3', 'b6x4', 'b7x5', 'b8x7', 'b8x8']) add('dinge', `fig.koerper.${b}.feste:medaille`, figMedaille(), { pivot: { x: 0, y: 2 } });
// Partikel
for (let i = 0; i < KONF.length; i++) add('partikel', `p.feste:konfetti.${i}`, pKonfetti(i), { pivot: { x: 0, y: 0 } });
for (let f = 0; f < 6; f++) add('partikel', `p.feste:eihuepf.${f}`, pEi(f), { pivot: { x: 2, y: 2 } });
for (let k = 0; k < 2; k++) add('partikel', `p.feste:kruemel.${k}`, pKruemel(k), { pivot: { x: 0, y: 0 } });
// Symbole
for (const nm of ['baum', 'ei', 'drachen', 'lampion', 'medaille']) {
  const ic = icon(nm);
  add('icons', `icon.feste:${nm}`, ic);
  add('icons', `icon.feste:${nm}.grau`, grau(ic));
}

const out = sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  for (const [g, list] of Object.entries(gruppen)) {
    const f = contactSheet(join(dir, `feste-${g}.png`), list, { scale: 3, cols: list.length > 12 ? 12 : list.length > 6 ? 8 : 6, night: true });
    console.log('Vorschau:', f);
  }
}
void PAL; void out;
