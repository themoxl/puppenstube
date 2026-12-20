// HD-Grafik des Packs „wetter“ (plan/04 H2 Teil 1, nur Grafik). Start:
//   node src/packs/21-wetter/art-src/wetter.mjs [--vorschau]
// Schreibt art/wetter.png + .json (Dinge, Hand-Dinge, Posen-Zusätze, Symbole, Partikel, Schmuck) und
// art/figur.png + .json (Kleidung als charLayers und die Liegepose Schneeengel; nur dort Schlüsselrampen).
// Maßstab 2×: Typ w×h -> 2w×2h Sprite-px, Anker unten links. Ragt ein Bild über das Rechteck hinaus, steht der
// Pivot (Slice mit Frame-Namen) auf dem Sprite-Pixel, das auf (x, y+h) fällt. Bei item.* und pose.*.over ist der
// Pivot der Handpunkt (Slice „griff“ im Sinn von plan/04 §2.4), bei fig.* der Bezugspunkt aus F (§6.2).
//
// Bestand (Frame -> Herkunft in 20-dinge.js / 10-himmel.js), logische Größen in Klammern:
//   wetter:wetterhaeuschen.sonne|regen            drawHaeuschen (14×16): Figürchen links mit Sonnenhut (klar, wolkig,
//                                                 wind) bzw. rechts mit Schirm (regen, schnee)
//   wetter:wetterhaeuschen.<sonne|regen>.huepf.0-1 dasselbe bei s.open > 0 (Figürchen hüpft, 8 Hz), Tag gleichen Namens
//   wetter:wandkalender, wetter:wandkalender.offen drawKalender (18×14): Blatt mit leeren Feldern; .offen = s.open > 0
//                                                 (Eselsohr). Die Wochenbildchen bleiben Daten -> eigene Frames:
//   wetter:wandkalender.bild.<klar|wolkig|regen|schnee|wind|fest|torte>  bildchen() 3×3 (6×6), Ecke oben links =
//                                                 (fx, fy) wie im Code (Zeile oben x+2+i*4 / y+5, unten x+4+… / y+10)
//   wetter:wandkalender.heute (5×1), wetter:wandkalender.punkt (1×1)    Markierung unter dem Feld (fx-1, fy+3) und
//                                                 Wochenend-Punkt (fx+1, fy-1)
//   wetter:wolke                                  drawWolke (26×14), hell und lächelnd (klar, wolkig, wind)
//   wetter:wolke.regen.0-2, wetter:wolke.schnee.0-2  grau mit Tropfen (6 Hz) bzw. Flocken (3 Hz), Tags gleichen
//                                                 Namens. Das Schweben (sin) bleibt Versatz im Code.
//   wetter:pfuetze.klein|mittel|gross|voll        drawPfuetze (20×3), Breite nach Nässe 0..1 in 4 Stufen (12/14/17/20)
//   wetter:pfuetze.welle.0-2                      Regen-Kringel (4×2, Pivot Mitte), wandert im Code über die Pfütze
//   wetter:schneemann.stufe0..stufe3              drawSchneemann (14×24) nach s.stufe; Frames 16×28 mit Pivot (2, 56)
//   wetter:schneemann.stufe3.huepf.0-3            Hut hüpft bei s.open > 0 (Tag gleichen Namens)
//   wetter:laubhaufen, wetter:laubhaufen.wackeln.0-1  drawLaub (20×10); .wackeln bei s.wiggle > 0 (Blätter fliegen)
//   wetter:schlitten                              drawSchlitten (17×10); Schaukeln bleibt Versatz im Code
//   wetter:vogelhaus, wetter:vogelhaus.schnee     drawVogelhaus (10×16), Schneedach bei schneedecke > 0,15
//   wetter:vogelhaus[.schnee].voegel.0-1          s.open > 0: zwei Vögel hüpfen (6 Hz), Pivot (0, 38)
//   wetter:drachen, wetter:drachen.flattern.0-1   drawDrachen (12×16); .flattern bei s.open > 0, Pivot (0, 38)
//   wetter:kakao.voll.0-1, wetter:kakao.leer      drawKakao (10×10); voll mit Dampf (2 Hz, Pivot (0, 24)), s.leer
//   wetter:schirm.zu, wetter:schirm.offen         drawSchirmZu (10×16) nach s.open
//   item.wetter:drachen|kakao|schirm              items[…].draw, Pivot = Handpunkt
//   pose.wetter:drachen.over.0-5                  poses[drachen].overlay: Schnur + Drachen, der im Wind schaukelt
//   pose.wetter:schirm.over.0-1                   poses[schirm].overlay: offener Schirm über der Hand (dreht sich)
//   (huepfen, bauen, rodeln, staunen: ohne draw/overlay, keine Frames)
//   icon.wetter:sonne|wolke|regen|schnee|wind     icons (7×7 -> 14×14)
//   p.wetter:tropfen, p.wetter:flocke.0-1, p.wetter:blatt.0-3   particles (flocke nach p.seed, blatt nach Farbe)
//   wetter:regenbogen                             drawHimmel: Bogen Radius 48 (96×48), Pivot unten Mitte; der Code
//                                                 blendet ihn mit globalAlpha ein
//   wetter:schmuck.nest.0-1                       drawSchmuck Frühling: Nest, Küken piepen abwechselnd; Pivot = (nx, ny)
//   wetter:schmuck.bluete.0-1, wetter:schmuck.apfel   Blüten (Frühling) und Äpfel (Sommer) in der Krone; Pivot = Punkt
//   wetter:schmuck.herbstlaub                     Herbstkrone (40 Blätter aus der festen Tabelle), Pivot = (cx, cy)
//   wetter:schmuck.schneehaube                    Schnee auf der Krone (Winter), Pivot = (cx, cy)
//   wetter:schmetterling.v0-2.0-1                 Schmetterlinge (gelb, rosa, türkis), 2 Flügelschläge, Pivot = (bx, by)
//   figur.png (umfärbbar bzw. Figuren-Ebenen, plan/04 §6.4):
//   fig.bein.<b>.wetter:gummistiefel|winterstiefel   charLayer stiefel; Bezug (F.bx, F.legTop + F.lh) unten links
//   fig.rumpf.<b>.wetter:regenjacke, fig.rumpf.<b>.wetter:winterjacke.v0-3  charLayer jacke (c.ext.wetter.f);
//                                                 Pivot = (F.bx, F.bodyTop)
//   fig.hand.wetter:handschuh.v0-3                charLayer handschuhe; Pivot = Handpunkt (handL/handR)
//   fig.kopf.<k>.wetter:kapuze|sonnenhut, fig.kopf.<k>.wetter:bommelmuetze.v0-3  charLayer muetze;
//                                                 Pivot (6 + hw, 14) = Kopf oben Mitte (F.x - floor(hw/2) + hw/2, F.headTop)
//   pose.wetter:schneeengel.<k8|k9>.0-1           poses[schneeengel].draw: Abdruck, Rumpf (KEY.cloth1), Beine (KEY.cloth2),
//                                                 Hände (KEY.skin); Pivot = Fußpunkt F. Kopf + Gesicht kommen aus dem Kern
//                                                 (Liegende nie gedreht): Kopf links oben bei (F.x - 12, F.y - 10) für k9,
//                                                 (F.x - 11, F.y - 9) für k8.
//   wetter:decke.<hell|grau|nacht>.w0-4           drawHimmel: Wolkendecke bei Bewölkung (w = 44 + 9n logisch, Höhe 12),
//                                                 hell (wolkig, wind, schnee), grau (regen), nacht; Pivot oben links
//   wetter:wind.blatt.v0-1                       drawNiederschlag: grüne Blätter im Wind (Frühling, Sommer)
//   Bleibt Code (plan/04 §5.5): Tönung der Wolkendecke, Regen/Schnee/Wind-Niederschlag, Schneedecke, Laub am Boden,
//   Tropfen an Fenstern, fallende Blätter (nutzen p.wetter:*), Spritzer der Pfütze.
import { Sprite, RAMPS, PAL, hd, resolve } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { contactSheet } from '../../../../tools/pixel/lib.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const ID = 'wetter';
const T = (n) => `${ID}:${n}`;
const R = RAMPS;

// Eigene Rampen nur aus Palettentönen (Umriss, Schatten, Grund, Licht, Glanz)
const SNOW = [PAL.porcelain0, PAL.porcelain1, PAL.porcelain2, PAL.porcelain3, PAL.porcelain4];
const WOLKE = [PAL.sky0, PAL.sky2, PAL.sky3, PAL.cream3, PAL.cream4];          // Grund = Index 3
const GRAU = [PAL.steel1, PAL.steel2, PAL.hairGrey2, PAL.steel3, PAL.porcelain2]; // Grund = Index 3
const STROH = R.sand;
const HUT = R.charcoal;
const LEAF = [R.orange, R.red, R.yellow, R.wood];                               // wie LEAF im Code

// Schlüsselrampen (plan/04 §3.3): genau die Werte, die der Kern beim Umfärben sucht (KEY aus
// src/core-art/art-src/figuren.mjs bzw. PS.Art.FIG_KEY, Zweig hd/figuren). Nach der Integration von dort importieren:
// import { KEY } from '../../../core-art/art-src/figuren.mjs'
const KEY = {
  skin: ['#a8604f', '#e3a98d', '#f6d0b1', '#fde3cc', '#fff4e8'],
  cloth1: ['#652f6e', '#a13ea7', '#c040b8', '#d67ec0', '#ecc2e1'],
  cloth2: ['#355c71', '#4397ad', '#40b8c0', '#83ccc6', '#c6e6e3'],
};

const frac = (v) => v - Math.floor(v);
const rnd = (i, k) => frac(Math.sin(i * 127.1 + k * 311.7) * 43758.5453);   // fester Zufall je (i, k)

// ------------------------------------------------------------------ Wetterhäuschen (14×16)

function figuerchen(s, art, dy) {
  if (art === 'sonne') {            // links: Sonnenhut, rotes Kleid
    s.part((p) => {
      p.rect(5, 23 + dy, 5, 5, R.red[2]).rect(4, 26 + dy, 7, 2, R.red[2]);
      p.rect(5, 23 + dy, 1, 4, R.red[3]).rect(9, 24 + dy, 1, 4, R.red[1]).rect(4, 27 + dy, 7, 1, R.red[1]);
    }, null);
    s.part((p) => {
      p.rect(5, 18 + dy, 5, 5, R.skinPale[2]).rect(5, 18 + dy, 5, 1, R.skinPale[3]);
      p.set(6, 20 + dy, 'ink').set(8, 20 + dy, 'ink').set(9, 21 + dy, 'cheek').set(5, 21 + dy, 'cheek');
    }, null);
    s.part((p) => {
      p.rect(3, 17 + dy, 9, 2, STROH[2]).rect(5, 15 + dy, 5, 2, STROH[2]);
      p.rect(5, 15 + dy, 3, 1, STROH[3]).rect(3, 18 + dy, 9, 1, STROH[1]).rect(5, 16 + dy, 5, 1, R.red[2]);
    }, STROH);
  } else {                          // rechts: Schirm, gelbe Regenjacke
    s.part((p) => {
      p.rect(18, 23 + dy, 5, 5, R.yellow[2]).rect(17, 26 + dy, 7, 2, R.yellow[2]);
      p.rect(18, 23 + dy, 1, 4, R.yellow[3]).rect(22, 24 + dy, 1, 4, R.yellow[1]).rect(17, 27 + dy, 7, 1, R.yellow[1]);
      p.set(20, 24 + dy, R.yellow[0]).set(20, 26 + dy, R.yellow[0]);
    }, null);
    s.part((p) => {
      p.rect(18, 18 + dy, 5, 5, R.skinPale[2]).rect(18, 18 + dy, 5, 1, R.skinPale[3]);
      p.set(19, 20 + dy, 'ink').set(21, 20 + dy, 'ink').set(18, 21 + dy, 'cheek').set(22, 21 + dy, 'cheek');
    }, null);
    s.part((p) => {
      p.rect(20, 15 + dy, 1, 3, 'inkSoft');
    }, null);
    s.part((p) => {
      p.ellipse(20, 14 + dy, 5, 2.5, R.blue[2]);
      p.rect(14, 15 + dy, 13, 3, null);                 // untere Hälfte weg: Kuppel
      p.shadeShape(R.blue[2], R.blue, { depth: 1, highlight: 1 });
      p.rect(19, 12 + dy, 2, 3, R.cream[3]);            // weiße Bahn
      p.set(20, 11 + dy, 'inkSoft');
    }, R.blue);
  }
}

function haeuschen(art, hop) {
  const s = hd(14, 16); // 28×32
  const WD = R.wood;
  s.part((p) => {        // Körper mit zwei Türbögen
    p.rect(3, 11, 22, 19, WD[2]);
    p.shadeShape(WD[2], WD, { depth: 1, highlight: 1 });
    p.pattern(3, 12, 22, 17, WD[1], { kind: 'stripes', step: 7, only: WD[2] });
    for (const dx of [4, 17]) {
      p.rrect(dx, 16, 7, 12, R.walnut[1], 3).rect(dx, 22, 7, 6, R.walnut[1]);
      p.rect(dx + 1, 17, 5, 2, R.walnut[0]).rect(dx + 2, 16, 3, 1, R.walnut[0]);
      p.rect(dx - 1, 18, 1, 10, WD[3]);
    }
    p.ascii(['rr..rr', 'rrrrrr', '.rrrr.', '..rr..'], { r: R.red[2] }, 11, 12);
    p.set(11, 12, R.red[3]).set(12, 12, R.red[4]);
    p.rect(3, 28, 22, 2, WD[1]).rect(3, 28, 22, 1, WD[3]);   // Sims unten
  }, WD);
  figuerchen(s, art, -2 * hop);
  s.part((p) => {        // Dach
    p.poly([[0, 10.5], [10, 2], [18, 2], [28, 10.5]], R.roof[2]);
    p.shadeShape(R.roof[2], R.roof, { depth: 1, highlight: 1 });
    p.pattern(2, 4, 24, 4, R.roof[1], { kind: 'hstripes', step: 3, only: R.roof[2] });
    p.rect(0, 9, 28, 2, R.roof[1]).rect(1, 9, 26, 1, R.roof[3]);
  }, R.roof);
  s.part((p) => p.rect(13, 0, 2, 2, R.walnut[2]).set(13, 0, R.walnut[3]), R.walnut);
  return s;
}

// ------------------------------------------------------------------ Wandkalender (18×14)

const KAL_FELD = [];
for (let i = 0; i < 7; i++) KAL_FELD.push(i < 4 ? [4 + 8 * i, 10] : [8 + 8 * (i - 4), 20]);

function kalender(offen) {
  const s = hd(18, 14); // 36×28
  const CR = R.cream;
  s.part((p) => {
    p.rect(1, 3, 34, 24, CR[2]);
    p.shadeShape(CR[2], CR, { depth: 1, highlight: 1 });
    p.rect(2, 4, 32, 4, R.red[2]).rect(2, 4, 32, 1, R.red[3]).rect(2, 7, 32, 1, R.red[1]);
    for (const [fx, fy] of KAL_FELD) p.rrect(fx - 1, fy - 1, 8, 8, CR[3], 1).rect(fx - 1, fy + 6, 8, 1, CR[1]);
    if (offen) {
      p.poly([[34.5, 19], [34.5, 27], [26, 27]], null);
      p.rect(26, 26, 9, 1, null);
    }
  }, CR);
  if (offen) {
    s.part((p) => {
      p.poly([[26, 26.5], [34.5, 19], [27, 19.5]], R.steel[3]);
      p.line(27, 25, 33, 20, R.steel[4]);
    }, CR);
  }
  for (const x of [10, 24]) {   // Ringe der Bindung
    s.part((p) => p.rect(x, 0, 2, 6, R.steel[2]).set(x, 0, R.steel[4]).set(x, 1, R.steel[3]).set(x + 1, 5, R.steel[1]), R.steel);
  }
  return s;
}

const BILD = {
  klar: { rows: ['.yyyy.', 'yhhyyy', 'yhyyyy', 'yyyyyd', 'yyyydd', '.dddd.'], pal: { y: R.yellow[2], h: R.yellow[4], d: R.orange[2] } },
  wolkig: { rows: ['......', '..ll..', '.lwwl.', 'lwwwwl', 'gggggg', '......'], pal: { w: R.steel[3], l: R.steel[4], g: R.steel[2] } },
  regen: { rows: ['.gggg.', 'gwwwwg', 'gggggg', '.b..b.', '.b..b.', 'b..b..'], pal: { g: R.steel[2], w: R.steel[3], b: R.blue[2] } },
  schnee: { rows: ['..b...', '.bwb..', '..b.b.', '.b.bwb', 'bwb.b.', '.b....'], pal: { b: R.blue[3], w: R.blue[1] } },
  wind: { rows: ['tttt..', '....t.', 'tttt..', '......', '.tttt.', '.....t'], pal: { t: R.teal[2] } },
  fest: { rows: ['..yy..', '.yhhy.', 'yyhhyy', '.yyyy.', '.y..y.', 'o....o'], pal: { y: R.yellow[2], h: R.yellow[4], o: R.orange[2] } },
  torte: { rows: ['..rr..', '..rr..', 'wwwwww', 'pppppp', 'kkkkkk', 'pppppp'], pal: { r: R.red[2], w: R.cream[3], p: R.pink[2], k: R.pink[3] } },
};
function bild(kind) {
  const s = new Sprite(6, 6);
  s.ascii(BILD[kind].rows, BILD[kind].pal);
  return s;
}

// ------------------------------------------------------------------ Wolke (26×14)

function wolkenKoerper(s, grau) {
  const RP = grau ? GRAU : WOLKE, c = RP[3];
  s.part((p) => {
    p.rrect(1, 10, 50, 9, c, 4);
    p.ellipse(9, 12, 7, 5, c);
    p.ellipse(18, 8, 8, 5.5, c);
    p.ellipse(31.5, 7, 8.5, 6, c);
    p.ellipse(43, 11, 7, 5, c);
    p.shadeShape(c, RP, { depth: 2, highlight: 1 });
    p.rect(13, 4, 5, 1, RP[4]).rect(12, 5, 2, 1, RP[4]);
  }, RP);
  s.eye(18, 9, { c: 'inkSoft' }).eye(32, 9, { c: 'inkSoft' });
  s.rect(14, 13, 3, 2, 'cheek').rect(35, 13, 3, 2, 'cheek');
  if (grau) s.rect(24, 15, 4, 1, 'inkSoft');
  else s.set(22, 14, 'inkSoft').set(23, 15, 'inkSoft').rect(24, 16, 4, 1, 'inkSoft').set(28, 15, 'inkSoft').set(29, 14, 'inkSoft');
}
function wolke(art, f) {
  const s = hd(26, 14); // 52×28
  wolkenKoerper(s, art !== 'klar');
  if (art === 'regen') {
    for (let i = 0; i < 4; i++) {
      const x = 8 + 12 * i, y = 20 + 2 * ((f + i) % 3);
      s.rect(x, y, 2, 4, R.blue[3]).set(x, y, R.blue[4]).set(x + 1, y + 3, R.blue[2]);
    }
  } else if (art === 'schnee') {
    for (let i = 0; i < 4; i++) {
      const x = 10 + 10 * i, y = 21 + 2 * ((f + i) % 3);
      s.sparkle(x, y, PAL.cream4, 1, PAL.porcelain1);
    }
  }
  return s;
}

// ------------------------------------------------------------------ Pfütze (20×3)

function pfuetze(ww) {
  const s = hd(20, 3); // 40×6
  const W = 2 * ww, x0 = (40 - W) >> 1;
  s.ellipse(x0 + W / 2 - 0.5, 2.75, W / 2 - 0.25, 2.6, R.glass[1]);
  // Rand oben dunkel (nasse Kante), Mitte Himmelsspiegel, Glanz links
  const top = [];
  for (let x = 0; x < 40; x++) for (let y = 0; y < 6; y++) if (s.get(x, y) && !s.get(x, y - 1)) { top.push([x, y]); break; }
  for (const [x, y] of top) s.set(x, y, R.blue[2]);
  s.set(x0, 5, R.blue[2]).set(x0 + W - 1, 5, R.blue[2]);
  s.rect(x0 + 5, 2, Math.max(4, W - 16), 1, R.glass[2]);
  s.rect(x0 + 4, 3, 5, 1, R.glass[3]).rect(x0 + 5, 3, 2, 1, R.glass[4]);
  s.rect(x0 + W - 9, 4, 4, 1, R.glass[2]);
  return s;
}
function welle(n) {
  const s = new Sprite(8, 4);
  if (n === 0) s.rect(3, 2, 2, 1, R.glass[4]);
  else if (n === 1) s.rect(2, 1, 4, 1, R.glass[3]).rect(1, 2, 1, 1, R.glass[3]).rect(6, 2, 1, 1, R.glass[3]).rect(2, 3, 4, 1, R.glass[2]);
  else s.rect(1, 0, 6, 1, R.glass[2]).set(0, 1, R.glass[2]).set(7, 1, R.glass[2]).set(0, 2, R.glass[2]).set(7, 2, R.glass[2]).rect(1, 3, 6, 1, R.glass[1]);
  return s;
}

// ------------------------------------------------------------------ Schneemann (14×24, Frame 32×56, Pivot (2, 56))

function kugel(s, cx, cy, rx, ry) {
  s.part((p) => {
    p.shadeEllipse(cx, cy, rx, ry, SNOW);
    p.rect(Math.round(cx - rx * 0.45), Math.round(cy - ry * 0.6), 2, 1, SNOW[4]);
  }, SNOW);
}
function zylinder(s, dy, flach) {
  s.part((p) => {
    p.rect(11, 6 + dy, 10, 8, HUT[2]).rect(11, 6 + dy, 2, 8, HUT[3]).rect(19, 6 + dy, 2, 8, HUT[1]);
    p.rect(11, 6 + dy, 10, 1, HUT[3]).rect(11, 11 + dy, 10, 2, R.red[2]).rect(11, 11 + dy, 10, 1, R.red[3]);
    p.rect(8, 13 + dy, 16, 2, HUT[2]).rect(8, 13 + dy, 16, 1, HUT[3]);
    if (flach) p.set(12, 7 + dy, HUT[4]);
  }, HUT);
}
function schneemann(stufe, hop = 0) {
  const s = new Sprite(32, 56);
  if (stufe <= 0) {       // Schneehaufen mit Hut und Möhre
    s.part((p) => {
      p.shadeEllipse(15.5, 57, 13, 11, SNOW);
      p.shadeEllipse(15.5, 47, 6.5, 5, SNOW);
      p.rect(9, 44, 2, 1, SNOW[4]).rect(6, 50, 2, 1, SNOW[4]);
    }, SNOW);
    s.part((p) => p.poly([[1, 49], [9, 47], [9, 51]], R.orange[2]).set(6, 48, R.orange[3]).set(4, 49, R.orange[3]).set(8, 50, R.orange[1]), R.orange);
    s.part((p) => {
      p.rect(12, 32, 9, 6, HUT[2]).rect(12, 32, 2, 6, HUT[3]).rect(19, 32, 2, 6, HUT[1]);
      p.rect(12, 35, 9, 2, R.red[2]).rect(12, 35, 9, 1, R.red[3]);
      p.rect(9, 37, 15, 2, HUT[2]).rect(9, 37, 15, 1, HUT[3]);
    }, HUT);
    return s;
  }
  if (stufe >= 3) {       // Stockarme hinter dem Bauch
    const W = R.walnut;
    s.line(7, 31, 1, 29, W[2]).line(7, 32, 1, 30, W[1]).line(1, 29, 0, 26, W[1]).line(3, 30, 3, 27, W[1]).set(0, 30, W[1]);
    s.line(24, 30, 30, 28, W[2]).line(24, 31, 30, 29, W[1]).line(30, 28, 31, 25, W[1]).line(27, 29, 27, 26, W[1]).set(31, 29, W[1]);
  }
  kugel(s, 15.5, 47.5, 12.5, 8);
  if (stufe >= 2) {
    kugel(s, 15.5, 33, 9.5, 7.5);
    for (const y of [30, 35]) s.rect(15, y, 2, 2, HUT[2]).set(15, y, HUT[4]);
  }
  if (stufe >= 3) {
    kugel(s, 15.5, 21, 7.5, 6.5);
    s.eye(12, 17, { w: 2, h: 2, c: HUT[2] }).eye(18, 17, { w: 2, h: 2, c: HUT[2] });
    s.set(12, 23, HUT[2]).set(14, 24, HUT[2]).set(17, 24, HUT[2]).set(19, 23, HUT[2]);
    s.rect(9, 21, 2, 1, 'cheek').rect(21, 22, 2, 1, 'cheek');
    s.part((p) => p.poly([[16, 19], [24, 20.5], [16, 22]], R.orange[2]).set(17, 19, R.orange[3]).set(19, 20, R.orange[3]), R.orange);
    s.part((p) => {   // Schal
      p.rrect(9, 25, 14, 4, R.red[2], 1).rect(10, 25, 12, 1, R.red[3]);
      p.rect(19, 28, 4, 7, R.red[2]).rect(19, 28, 1, 7, R.red[3]).rect(22, 28, 1, 7, R.red[1]);
      p.pattern(10, 26, 13, 9, R.yellow[3], { kind: 'stripes', step: 4, only: R.red[2] });
      p.set(19, 35, R.red[1]).set(21, 35, R.red[1]);
    }, R.red);
    zylinder(s, -hop, true);
  }
  return s;
}

// ------------------------------------------------------------------ Laubhaufen (20×10)

function laubKlumpen(p, x, y, ramp) {
  p.set(x + 1, y, ramp[3]).set(x + 2, y, ramp[2]).set(x, y + 1, ramp[2]).set(x + 1, y + 1, ramp[2]).set(x + 2, y + 1, ramp[1]);
}
function laubhaufen(fliegen) {
  const H = fliegen === null ? 20 : 32, oy = H - 20;
  const s = new Sprite(40, H);
  s.part((p) => {
    for (let y = 0; y < 20; y++) for (let x = 0; x < 40; x++) {
      const dx = (x - 19.5) / 19.8, dy = (y - 20) / 17.5;
      if (dx * dx + dy * dy > 1) continue;
      p.set(x, oy + y, y >= 14 ? R.wood[2] : y >= 8 ? R.orange[2] : R.red[2]);
    }
    for (let i = 0; i < 110; i++) {
      const x = Math.floor(rnd(i, 1) * 37), y = Math.floor(rnd(i, 2) * 18) + 2;
      const dx = (x + 1 - 19.5) / 20.5, dy = (y - 20) / 18.5;
      if (dx * dx + dy * dy > 1) continue;
      const band = y >= 14 ? [3, 3, 0, 0, 1, 2] : y >= 8 ? [0, 0, 0, 1, 2, 3] : [1, 1, 1, 0, 0, 2];
      laubKlumpen(p, x, oy + y, LEAF[band[Math.floor(rnd(i, 3) * 6)]]);
    }
    p.rect(17, oy + 2, 5, 1, R.wood[2]).set(18, oy + 1, R.wood[1]);
  }, 'auto');
  if (fliegen !== null) {
    const pos = fliegen ? [[4, 5, 0], [27, 2, 2], [17, 0, 1]] : [[6, 8, 0], [25, 6, 2], [18, 3, 1]];
    for (const [x, y, k] of pos) s.part((p) => laubKlumpen(p, x, y, LEAF[k]), 'auto');
  }
  return s;
}

// ------------------------------------------------------------------ Schlitten (17×10)

function schlitten() {
  const s = hd(17, 10); // 34×20
  const WD = R.wood;
  s.part((p) => {
    p.rect(6, 13, 2, 4, WD[1]).rect(24, 13, 2, 4, WD[1]);
    p.rect(1, 17, 29, 2, WD[2]).rect(1, 17, 29, 1, WD[3]);
    p.rect(30, 15, 2, 3, WD[2]).rect(31, 12, 2, 3, WD[2]).set(30, 17, WD[2]).set(31, 15, WD[3]);
  }, WD);
  s.part((p) => {
    p.rrect(3, 6, 27, 7, R.red[2], 1);
    p.shadeShape(R.red[2], R.red, { depth: 1, highlight: 1 });
    p.rect(4, 8, 24, 1, R.red[3]).rect(4, 10, 25, 1, R.red[1]);
    p.set(5, 7, R.red[4]);
  }, R.red);
  s.part((p) => {
    p.set(30, 7, R.yellow[2]).set(31, 8, R.yellow[2]).set(32, 9, R.yellow[2]).set(33, 10, R.yellow[2]).set(32, 11, R.yellow[2]);
    p.set(31, 7, R.yellow[3]).set(32, 8, R.yellow[3]).set(33, 9, R.yellow[1]);
  }, null);
  return s;
}

// ------------------------------------------------------------------ Vogelhaus (10×16)

function vogel(s, x, y, ramp, links) {
  s.part((p) => {
    p.rrect(x, y, 6, 4, ramp[2], 1);
    p.rect(x + 1, y, 3, 1, ramp[3]).rect(x + 1, y + 3, 4, 1, ramp[1]);
    p.set(links ? x + 4 : x + 1, y + 2, ramp[1]).set(links ? x + 5 : x, y, ramp[1]);
    p.set(links ? x + 1 : x + 4, y + 1, 'ink');
  }, ramp);
  s.set(links ? x - 1 : x + 6, y + 2, R.orange[2]).set(links ? x - 2 : x + 7, y + 2, R.orange[1]);
}
function vogelhaus(schnee, voegel, hop = 0) {
  const H = voegel ? 38 : 32, oy = H - 32;
  const s = new Sprite(20, H);
  const WD = R.wood;
  s.part((p) => {
    p.rect(9, oy + 19, 2, 11, WD[1]).rect(9, oy + 19, 1, 11, WD[2]);
    p.rect(5, oy + 30, 10, 2, WD[1]).rect(5, oy + 30, 10, 1, WD[2]);
  }, WD);
  s.part((p) => {
    p.rect(3, oy + 7, 14, 10, WD[2]);
    p.shadeShape(WD[2], WD, { depth: 1, highlight: 1 });
    p.circle(9.5, oy + 11.5, 2, R.walnut[0]).rect(9, oy + 10, 2, 1, R.walnut[1]);
    p.rect(8, oy + 15, 4, 1, WD[1]);
  }, WD);
  s.part((p) => {
    p.rect(1, oy + 17, 18, 2, WD[2]).rect(1, oy + 17, 18, 1, WD[3]);
    p.set(4, oy + 16, R.sand[1]).set(6, oy + 16, R.yellow[1]).set(14, oy + 16, R.sand[1]).set(15, oy + 16, R.yellow[1]);
  }, WD);
  s.part((p) => {
    p.poly([[0, oy + 8.5], [5, oy + 2], [15, oy + 2], [20, oy + 8.5]], R.roof[2]);
    p.shadeShape(R.roof[2], R.roof, { depth: 1, highlight: 1 });
    p.rect(1, oy + 7, 18, 1, R.roof[1]);
  }, R.roof);
  if (schnee) {
    s.part((p) => {
      p.poly([[0, oy + 6.5], [5, oy], [15, oy], [20, oy + 6.5], [18, oy + 6.5], [14, oy + 2.5], [6, oy + 2.5], [2, oy + 6.5]], SNOW[3]);
      p.rect(5, oy + 1, 10, 2, SNOW[3]).rect(6, oy + 1, 6, 1, SNOW[4]);
      p.rect(1, oy + 6, 2, 2, SNOW[2]).rect(17, oy + 6, 2, 2, SNOW[2]).set(9, oy + 3, SNOW[2]).set(10, oy + 3, SNOW[2]);
    }, SNOW);
  }
  if (voegel) {
    vogel(s, 2, 4 - 2 * hop, R.blue, true);
    vogel(s, 12, oy + 13 - 2 * (1 - hop), R.red, false);
  }
  return s;
}

// ------------------------------------------------------------------ Drachen (12×16)

function drachenBild(s, ox, oy, tail) {
  s.part((p) => {
    p.poly([[ox + 11.5, oy], [ox + 21.5, oy + 8], [ox + 11.5, oy + 16], [ox + 1.5, oy + 8]], R.red[2]);
    for (let y = oy; y < oy + 17; y++) for (let x = ox; x < ox + 24; x++) {
      if (!p.get(x, y)) continue;
      const band = y - oy < 6 ? R.red : y - oy < 10 ? R.yellow : R.blue;
      p.set(x, y, x - ox < 12 ? band[3] : band[2]);
    }
    p.rect(ox + 11, oy + 1, 1, 14, R.red[1]);
    p.line(ox + 3, oy + 8, ox + 20, oy + 8, R.wood[1]);
  }, 'auto');
  const t = tail;
  s.part((p) => {
    p.set(ox + 11, oy + 17, 'inkSoft').set(ox + 11 + t, oy + 18, 'inkSoft').set(ox + 12 + t, oy + 22, 'inkSoft').set(ox + 13 + t, oy + 23, 'inkSoft').set(ox + 14, oy + 24, 'inkSoft');
    p.ascii(['pp.pp', '.pPp.', 'pp.pp'], { p: R.pink[2], P: R.pink[1] }, ox + 8 + t, oy + 19);
    p.ascii(['yy.yy', '.yoy.', 'yy.yy'], { y: R.yellow[2], o: R.orange[2] }, ox + 13 - t, oy + 25);
  }, null);
}
function drachen(up = 0, tail = 0) {
  const H = up ? 38 : 32, oy = H - 32;
  const s = new Sprite(24, H);
  s.part((p) => {
    p.rect(8, oy + 28, 8, 4, R.wood[2]).rect(9, oy + 29, 6, 2, R.cream[2]).rect(9, oy + 29, 6, 1, R.cream[3]);
    p.rect(8, oy + 28, 1, 4, R.wood[3]).rect(15, oy + 28, 1, 4, R.wood[1]);
  }, R.wood);
  drachenBild(s, 0, oy - up, tail);
  return s;
}

// ------------------------------------------------------------------ Kakao (10×10)

function kakao(voll, k = 0) {
  const H = voll ? 24 : 20, oy = H - 20;
  const s = new Sprite(20, H);
  const PO = R.porcelain;
  s.part((p) => {
    p.ellipse(9.5, oy + 17.5, 9.5, 1.5, PO[2]).rect(1, oy + 18, 18, 1, PO[1]).rect(3, oy + 16, 8, 1, PO[3]);
  }, PO);
  s.part((p) => {
    p.rect(15, oy + 8, 4, 2, PO[2]).rect(17, oy + 8, 2, 7, PO[2]).rect(15, oy + 13, 4, 2, PO[1]);
  }, PO);
  s.part((p) => {
    p.rrect(3, oy + 5, 12, 12, PO[2], 1);
    p.shadeShape(PO[2], PO, { depth: 1, highlight: 1 });
    p.rect(4, oy + 6, 10, 2, voll ? R.walnut[2] : PO[1]);
    if (voll) p.rect(5, oy + 6, 4, 1, R.walnut[3]);
    else p.rect(4, oy + 7, 10, 1, R.walnut[3]);
    p.ascii(['.p.p.', 'ppppp', '.ppp.', '..p..'], { p: R.pink[2] }, 6, oy + 10);
    p.set(7, oy + 10, R.pink[4]);
  }, PO);
  if (voll) {
    const a = [[7, 9], [6, 8], [6, 7], [7, 6], [8, 5], [8, 4], [7, 3], [11, 8], [12, 7], [12, 6], [11, 5], [11, 4], [12, 3], [12, 2]];
    for (const [x, y] of a) {
      const xx = k ? (x <= 8 ? 14 - x - 1 : 20 - x) : x;
      s.set(xx, y + (k ? -1 : 0), y < 5 ? PO[2] : PO[3]);
    }
  }
  return s;
}

// ------------------------------------------------------------------ Schirm (10×16)

function griffJ(s) {
  s.rect(10, 23, 2, 6, R.wood[1]).rect(10, 23, 1, 6, R.wood[2]);
  s.rect(9, 29, 2, 2, R.wood[1]).set(9, 29, R.wood[2]).rect(7, 30, 2, 2, R.wood[1]).set(7, 30, R.wood[2]);
  s.rect(6, 28, 2, 2, R.wood[1]).set(6, 28, R.wood[3]).set(6, 27, R.wood[0]).set(11, 30, R.wood[0]).set(10, 31, R.wood[0]);
}
function schirmZu() {
  const s = hd(10, 16);
  griffJ(s);
  s.part((p) => {
    p.poly([[10, 3], [14, 8], [13, 24], [7, 24], [6, 8]], R.blue[2]);
    p.shadeShape(R.blue[2], R.blue, { depth: 1, highlight: 1 });
    p.rect(8, 6, 1, 16, R.blue[3]).line(11, 8, 11, 22, R.blue[1]);
    p.rect(7, 14, 6, 2, R.blue[1]).set(9, 14, R.yellow[2]).set(9, 15, R.yellow[1]);
  }, R.blue);
  s.part((p) => p.rect(10, 0, 1, 3, R.steel[2]), R.steel);
  return s;
}
function schirmDach(p, cx, top, rx, ry, panel) {
  p.ellipse(cx, top + ry, rx, ry, R.blue[2]);
  p.rect(cx - rx - 2, top + ry + 1, 2 * rx + 4, ry + 4, null);
  const ribs = [cx - rx, cx - rx / 3, cx + rx / 3, cx + rx];
  for (let k = 0; k < 3; k++) {               // Bögen zwischen den Speichen ausschneiden
    const a = Math.round(ribs[k]) + 1, b = Math.round(ribs[k + 1]) - 1;
    for (let x = a; x <= b; x++) p.set(x, top + ry, null);
  }
  p.shadeShape(R.blue[2], R.blue, { depth: 1, highlight: 1 });
  const pw = Math.round((2 * rx) / 3);
  const px0 = Math.round(cx - pw / 2 + panel);
  for (let y = top; y < top + ry; y++) for (let x = px0; x < px0 + pw; x++) if (p.get(x, y)) p.set(x, y, y === top + ry - 1 ? R.cream[1] : R.cream[3]);
}
function schirmOffen() {
  const s = hd(10, 16);
  griffJ(s);
  s.part((p) => p.rect(10, 10, 1, 15, 'inkSoft'), null);
  s.part((p) => schirmDach(p, 10, 2, 9.5, 8, 0), R.blue);
  s.part((p) => p.rect(10, 0, 1, 2, R.steel[2]), R.steel);
  return s;
}

// ------------------------------------------------------------------ Hand-Dinge und Posen-Zusätze

function itemDrachen() {                       // Pivot (4, 18) = Hand
  const s = new Sprite(10, 18);
  s.part((p) => p.line(4, 8, 4, 17, 'inkSoft'), null);
  s.part((p) => {
    p.poly([[4.5, 0], [9, 4], [4.5, 8], [0, 4]], R.yellow[2]);
    for (let y = 0; y < 9; y++) for (let x = 0; x < 10; x++) if (p.get(x, y)) p.set(x, y, (y < 3 ? R.red : y < 5 ? R.yellow : R.blue)[x < 5 ? 3 : 2]);
  }, 'auto');
  return s;
}
function itemKakao() {                         // Pivot (2, 6)
  const s = new Sprite(8, 6);
  s.part((p) => {
    p.rect(0, 0, 5, 6, R.porcelain[2]).rect(0, 0, 5, 1, R.walnut[2]).rect(4, 1, 1, 5, R.porcelain[1]);
    p.rect(6, 1, 1, 3, R.porcelain[2]).set(5, 1, R.porcelain[2]).set(5, 3, R.porcelain[2]);
    p.set(2, 3, R.pink[2]);
  }, R.porcelain);
  return s;
}
function schirmGross(panel) {                  // 13×20 logisch, Pivot (12, 40)
  const s = new Sprite(26, 40);
  s.part((p) => p.rect(12, 8, 1, 32, 'inkSoft'), null);
  s.part((p) => schirmDach(p, 12.5, 1, 12, 8, panel), R.blue);
  s.part((p) => p.rect(12, 0, 1, 1, R.steel[2]), null);
  return s;
}
function poseDrachen(k) {                      // 22×34 logisch, Pivot (2, 66) = Hand
  const s = new Sprite(44, 68);
  const ph = (k / 6) * Math.PI * 2;
  const kx = 2 + 2 * 12 + Math.round(6 * Math.sin(ph)), ky = 66 - 60 + Math.round(3 * Math.sin(2 * ph + 1));
  const hx = 2, hy = 66, ex = kx + 1, ey = ky + 12;   // Schnur von der Hand zum Drachen, leicht durchhängend
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, sag = Math.sin(t * Math.PI) * 4;
    s.set(Math.round(hx + (ex - hx) * t + sag), Math.round(hy + (ey - hy) * t), 'inkSoft');
  }
  s.part((p) => {
    p.poly([[kx + 1, ky], [kx + 7, ky + 6], [kx + 1, ky + 12], [kx - 5, ky + 6]], R.yellow[2]);
    for (let y = ky; y < ky + 13; y++) for (let x = kx - 6; x < kx + 9; x++) {
      if (!p.get(x, y)) continue;
      const band = y - ky < 5 ? R.red : y - ky < 8 ? R.yellow : R.blue;
      p.set(x, y, band[x <= kx ? 3 : 2]);
    }
    p.rect(kx + 1, ky + 1, 1, 10, R.red[1]);
  }, 'auto');
  const t = k % 2;
  s.part((p) => {
    p.set(kx + 1, ky + 13, 'inkSoft').set(kx + t, ky + 14, 'inkSoft');
    p.ascii(['pp.pp', '.pPp.', 'pp.pp'], { p: R.pink[2], P: R.pink[1] }, kx - 3 + t, ky + 15);
  }, null);
  return s;
}

// ------------------------------------------------------------------ Symbole (7×7 -> 14×14)

function iconSonne() {
  const s = new Sprite(14, 14);
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2, c = 6.5;
    for (const r of [5.2, 6.2]) s.set(Math.round(c + Math.cos(ang) * r), Math.round(c + Math.sin(ang) * r), r > 6 ? R.orange[2] : R.yellow[2]);
  }
  s.part((p) => { p.shadeEllipse(6.5, 6.5, 3.6, 3.6, R.yellow); p.set(5, 4, R.yellow[4]); }, R.orange);
  return s;
}
function iconWolke(grau) {
  const s = new Sprite(14, 14), RP = grau ? GRAU : WOLKE;
  s.part((p) => {
    p.rrect(1, 6, 12, 5, RP[3], 2);
    p.ellipse(5, 6, 3, 2.5, RP[3]);
    p.ellipse(8.5, 5, 3, 3, RP[3]);
    p.shadeShape(RP[3], RP, { depth: 1, highlight: 1 });
  }, RP);
  return s;
}
function iconRegen() {
  const s = iconWolke(true).shift(0, -3);
  for (const [x, y] of [[3, 9], [7, 10], [11, 9]]) s.set(x, y, R.blue[3]).rect(x - 1, y + 1, 1, 3, R.blue[2]).set(x, y + 1, R.blue[1]).rect(x, y + 2, 1, 2, R.blue[1]);
  return s;
}
function iconSchnee() {
  const s = new Sprite(14, 14);
  s.ascii([
    '......aa......',
    '....b.aa.b....',
    '.....baab.....',
    '.b....aa....b.',
    '..a...aa...a..',
    '...a..aa..a...',
    'abbaaawwaaabba',
    'abbaaawwaaabba',
    '...a..aa..a...',
    '..a...aa...a..',
    '.b....aa....b.',
    '.....baab.....',
    '....b.aa.b....',
    '......aa......',
  ], { a: R.blue[2], b: R.blue[1], w: R.blue[4] });
  return s;
}
function iconWind() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(0, 3, 10, 1, R.teal[2]).set(10, 2, R.teal[2]).set(11, 1, R.teal[2]).set(10, 0, R.teal[2]).set(9, 0, R.teal[2]);
    p.rect(2, 7, 10, 1, R.teal[2]).set(12, 6, R.teal[2]).set(13, 5, R.teal[2]).set(12, 4, R.teal[2]);
    p.rect(0, 11, 8, 1, R.teal[2]).set(8, 12, R.teal[2]).set(7, 13, R.teal[2]);
  }, R.teal);
  return s;
}

// ------------------------------------------------------------------ Partikel

function pTropfen() { return new Sprite(2, 4).rect(0, 1, 2, 3, R.blue[3]).set(1, 0, R.blue[3]).set(0, 1, R.blue[4]).set(1, 3, R.blue[2]); }
function pFlocke(n) {
  const s = new Sprite(3, 3);
  if (n === 0) s.set(1, 1, PAL.cream4).set(1, 0, SNOW[2]).set(0, 1, SNOW[2]).set(2, 1, SNOW[1]).set(1, 2, SNOW[1]);
  else s.rect(0, 0, 2, 2, PAL.cream4).set(2, 2, SNOW[1]).set(1, 1, SNOW[2]);
  return s;
}
function pBlatt(k) {
  const r = LEAF[k], s = new Sprite(5, 3);
  return s.set(2, 0, r[3]).set(3, 0, r[2]).set(1, 1, r[2]).set(2, 1, r[2]).set(3, 1, r[2]).set(4, 1, r[1]).set(0, 2, r[0]).set(1, 2, r[1]).set(2, 2, r[1]);
}

// ------------------------------------------------------------------ Schmuck aus den Render-Hooks

function regenbogen() {               // Radius 48 logisch, 5 Bänder à 2 px; 192×96, Pivot (96, 96)
  const s = new Sprite(192, 96), cols = [R.red, R.orange, R.yellow, R.green, R.blue];
  for (let y = 0; y < 96; y++) for (let x = 0; x < 192; x++) {
    const r = Math.hypot(x + 0.5 - 96, 96 - y - 0.5), b = Math.floor((96 - r) / 4);
    if (b >= 0 && b < 5) s.set(x, y, cols[b][2]);
  }
  return s;
}
function nest(peep) {                 // 20×14, Pivot (2, 4) = (nx, ny)
  const s = new Sprite(20, 14);
  const kueken = (x, y, auf) => {
    s.part((p) => {
      p.rrect(x, y, 6, 6, R.yellow[2], 2).rect(x + 1, y, 3, 1, R.yellow[3]).set(x + 4, y + 5, R.yellow[1]).set(x + 5, y + 4, R.yellow[1]);
      p.eye(x + 3, y + 2, { w: 1, h: 2, hi: null });
    }, R.yellow);
    s.set(x + 6, y + 3, R.orange[2]).set(x + 7, y + 3, R.orange[3]);
    if (auf) s.set(x + 6, y + 4, R.orange[1]).set(x + 7, y + 5, R.orange[2]);
    s.set(x + 2, y + 4, 'cheek');
  };
  kueken(3, 3 - 2 * peep + 1, peep === 1);
  kueken(10, 3 - 2 * (1 - peep) + 1, peep === 0);
  s.part((p) => {
    p.rrect(1, 8, 18, 4, R.walnut[2], 1).rect(3, 12, 14, 2, R.walnut[1]);
    p.pattern(2, 8, 16, 4, R.walnut[3], { kind: 'diamonds', step: 4, only: R.walnut[2] });
    p.rect(2, 8, 16, 1, R.wood[3]);
  }, R.walnut);
  return s;
}
function bluete(k) {                   // 3×3, Pivot (1, 1)
  const c = k ? R.pink[3] : R.pink[2];
  return new Sprite(3, 3).set(1, 0, c).set(0, 1, c).set(2, 1, c).set(1, 2, c).set(1, 1, R.yellow[2]);
}
function apfel() {                     // 6×6, Pivot (1, 1)
  const s = new Sprite(6, 6);
  s.part((p) => p.rect(0, 1, 4, 3, R.red[2]).rect(1, 0, 2, 5, R.red[2]).set(0, 1, R.red[4]).set(1, 1, R.red[3]).set(3, 3, R.red[1]), R.red);
  s.set(2, 0, R.walnut[1]).set(3, 0, R.green[2]);
  return s;
}
// Wolkendecke (drawHimmel bei Bewölkung, Regen, Schnee, Wind): fünf Breiten wie die früheren Rechteck-Wolken
// (w = 44 + 9n logisch, Höhe 12 → 2w × 24, Pivot oben links = (x, y) im Code), je hell (wolkig, wind, schnee),
// grau (Regen) und nacht. Weiche Ballen ohne Umriss und ohne Gesicht, Licht oben, Schatten unten (Kulisse wie
// sky.wolke.* aus src/core-art). Die Lage der Ballen wechselt je Breite, damit die Decke nicht gestempelt wirkt.
const DECKE = {
  hell: ['porcelain1', 'porcelain2', 'cream3', 'white'],           // Schatten, Grund, Licht, Glanzkante
  grau: ['steel2', 'hairGrey2', 'steel3', 'porcelain2'],
  nacht: ['night3', 'night4', 'lavender1', 'lavender2'],
};
const BALLEN = [10, 8, 11, 9, 7, 10, 8, 11];
function decke(n, ton) {
  const W = 2 * (44 + 9 * n), H = 24, s = new Sprite(W, H), [sh, base, li, gl] = DECKE[ton], tones = [sh, base, li];
  const m = 3 + Math.ceil(n / 2);                      // hintere Ballen; dazwischen kleinere vorn
  // Körper: flacher Streifen mit runden Enden
  s.rect(7, 13, W - 14, 9, base).ellipse(7.5, 17, 7, 4.5, base).ellipse(W - 8.5, 17, 7, 4.5, base);
  for (let i = 0; i < m; i++) {                        // hinten: hoch und rund, jeder Ballen mit eigenem Licht
    const r = BALLEN[(i + n * 3) % 8], cx = 9 + ((i + 0.5) / m) * (W - 18);
    s.shadeEllipse(cx, 12 - (r - 8) * 0.6, r * 1.3, r, tones, { min: 0, bands: 1.2 });
  }
  for (let i = 0; i < m - 1; i++) {                    // vorn: tiefer, überdecken die Fugen
    const r = 6 + ((i + n) % 3), cx = 9 + ((i + 1) / m) * (W - 18);
    s.shadeEllipse(cx, 16, r * 1.4, r, tones, { min: 0, bands: 1.6 });
  }
  for (let y = 22; y < H; y++) for (let x = 0; x < W; x++) s.set(x, y, null);   // flache Unterkante
  // weiche Unterseite (Schachbrett, dann voll), bei Regen eine Zeile höher
  const u = ton === 'grau' ? 18 : 19;
  for (let x = 0; x < W; x++) for (let y = u; y < 22; y++) {
    if (s.get(x, y) === null) continue;
    if (y >= 21 || (x + y) % 2 === 0) s.set(x, y, sh);
  }
  // Glanzkante: oberste Pixel, die schon im Licht liegen
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
    const c = s.get(x, y);
    if (c === null) continue;
    if (c === resolve(li)) s.set(x, y, gl);
    break;
  }
  return s;
}
// Windblätter im Frühling und Sommer (drawNiederschlag), gleiche Form wie p.wetter:blatt.*
function windBlatt(k) {
  const r = k ? R.grass : R.leaf, s = new Sprite(5, 3);
  return s.set(2, 0, r[3]).set(3, 0, r[2]).set(1, 1, r[2]).set(2, 1, r[2]).set(3, 1, r[2]).set(4, 1, r[1]).set(0, 2, r[0]).set(1, 2, r[1]).set(2, 2, r[1]);
}

function herbstlaub() {                // 80×56, Pivot (40, 28) = (cx, cy)
  const s = new Sprite(80, 56);
  for (let i = 0; i < 40; i++) {
    const d1 = frac(i * 0.7548777 + 0.41), d2 = 0.8 + frac(i * 0.5698403) * 0.4;
    const dx = Math.round((d1 - 0.5) * 36), dy = Math.round((d2 - 1) * 65);
    if (dx * dx * 36 + dy * dy * 81 > 11664) continue;
    s.part((p) => laubKlumpen(p, 40 + 2 * dx - 2, 28 + 2 * dy - 2, LEAF[i % 4]), 'auto');
  }
  return s;
}
function schneehaube() {               // 68×38, Pivot (34, 34) = (cx, cy)
  const s = new Sprite(68, 38);
  s.part((p) => {
    p.rrect(6, 6, 56, 5, SNOW[3], 2).rrect(14, 2, 40, 5, SNOW[3], 2);
    p.rrect(2, 30, 16, 4, SNOW[3], 1).rrect(50, 34, 16, 4, SNOW[3], 1);
    p.shadeShape(SNOW[3], SNOW, { depth: 1, highlight: 1 });
    p.set(12, 11, SNOW[3]).set(30, 11, SNOW[3]).set(31, 12, SNOW[2]).set(48, 11, SNOW[3]);
  }, SNOW);
  return s;
}
function schmetterling(v, flap) {      // 12×10, Pivot (5, 5) = (bx, by)
  const r = [R.yellow, R.pink, R.teal][v];
  const s = new Sprite(12, 10);
  s.part((p) => {
    if (!flap) {
      p.rrect(1, 2, 4, 4, r[2], 1).rrect(7, 2, 4, 4, r[2], 1).rect(2, 6, 3, 2, r[2]).rect(7, 6, 3, 2, r[2]);
      p.set(2, 3, r[4]).set(8, 3, r[4]).set(4, 7, r[1]).set(7, 7, r[1]);
    } else {
      p.rrect(2, 1, 3, 5, r[2], 1).rrect(7, 1, 3, 5, r[2], 1).set(3, 2, r[4]).set(8, 2, r[4]);
    }
  }, r);
  s.rect(5, 3, 2, 5, R.walnut[1]).set(5, 2, R.walnut[0]).set(6, 2, R.walnut[0]);
  return s;
}

// ------------------------------------------------------------------ Figuren-Teile (figur.png)

const RUMPF = { b6x3: [6, 3], b6x4: [6, 4], b7x5: [7, 5], b8x7: [8, 7], b8x8: [8, 8] };
const KOPF = { k8: [8, 7], k9: [9, 8], k10: [10, 9] };
const JACKE = [R.red, R.blue, R.teal, R.lilac], SCHAL = [R.yellow, R.red, R.pink, R.yellow];

function stiefel(bw, regen) {          // (2bw+2)×6, Bezug unten links (1, 6)
  const W = 2 * bw + 2, s = new Sprite(W, 6), r = regen ? R.green : R.walnut;
  for (const x of [1 + 2, 1 + 2 * bw - 6]) {
    s.part((p) => {
      p.rect(x, 2, 4, 4, r[2]).rect(x, 2, 1, 3, r[3]).rect(x, 5, 4, 1, r[0]);
      if (regen) p.rect(x, 2, 4, 1, r[3]);
      else p.rect(x, 1, 4, 2, R.cream[3]).set(x + 3, 2, R.cream[1]);
    }, r);
  }
  return s;
}
function jacke(bw, bh, regen, f) {      // (2bw+6)×(2bh+2), Pivot (3, 1) = (F.bx, F.bodyTop)
  const W = 2 * bw + 6, H = 2 * bh + 2, s = new Sprite(W, H);
  const r = regen ? R.yellow : JACKE[f], sc = SCHAL[f], x0 = 3, y0 = 1, w = 2 * bw, h = 2 * bh, cx = x0 + bw;
  s.part((p) => {
    p.rect(x0, y0, w, h, r[2]);
    p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
    p.rect(x0, y0, w, 1, r[3]);
    if (!regen) {
      p.rect(x0 - 2, y0 + h - 2, w + 4, 2, r[1]).rect(x0 - 2, y0 + h - 2, w + 4, 1, r[2]);
      for (let y = y0 + 4; y < y0 + h - 3; y += 4) p.rect(x0 + 1, y, w - 2, 1, r[1]);
    }
    p.rect(cx - 1, y0 + 2, 1, h - 3, r[1]);
    for (let y = y0 + 4; y < y0 + h - 2; y += 4) p.set(cx, y, regen ? r[0] : r[3]);
    if (regen) p.rect(x0, y0, 2, 3, r[3]).rect(x0 + w - 2, y0, 2, 3, r[1]);
  }, r);
  if (!regen) {
    s.part((p) => {
      p.rect(x0, y0, w, 4, sc[2]).rect(x0, y0, w, 1, sc[3]).rect(x0 + w - 4, y0 + 4, 4, Math.min(6, h - 4), sc[2]);
      p.pattern(x0, y0 + 1, w, 9, sc[1], { kind: 'stripes', step: 3, only: sc[2] });
      p.rect(x0 + w - 4, y0 + 3, 1, Math.min(7, h - 3), sc[3]);
    }, sc);
  }
  return s;
}
function handschuh(f) {                 // 6×6, Pivot (1, 1)
  const r = SCHAL[f], s = new Sprite(6, 6);
  s.part((p) => p.rrect(1, 1, 4, 4, r[2], 1).set(1, 1, r[3]).set(2, 1, r[3]).set(4, 3, r[1]).set(4, 4, r[1]), r);
  return s;
}
function muetze(hw, hh, art, f) {       // (2hw+12)×(2hh+14), Kopf links oben bei (6, 14), Pivot oben Mitte (6+hw, 14)
  const W = 2 * hw + 12, H = 2 * hh + 14, s = new Sprite(W, H);
  const X = (lx) => 6 + 2 * lx, Y = (ly) => 14 + 2 * ly;
  if (art === 'kapuze') {
    const r = R.yellow;
    s.part((p) => {
      p.ellipse(X(hw / 2) - 0.5, Y(0), hw + 1.5, 5, r[2]);
      p.rect(X(-1), Y(0), 3, 2 * (hh - 3), r[2]).rect(X(hw) - 1, Y(0), 3, 2 * (hh - 3), r[2]);
      p.rect(X(0) + 1, Y(0) + 1, 2 * hw - 2, 10, null);
      p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
      p.rect(X(0) + 1, Y(0), 2 * hw - 2, 1, r[3]);
    }, r);
    for (let y = Y(0); y < Y(0) + 10 + 1; y++) for (let x = X(0) + 1; x < X(hw) - 1; x++) s.set(x, y, null);
    s.set(X(-1) + 1, Y(hh - 3) - 1, r[0]);
  } else if (art === 'bommel') {
    const r = SCHAL[f];
    s.part((p) => {
      p.ellipse(X(hw / 2) - 0.5, Y(0) - 1, hw - 0.5, 7.5, r[2]);
      p.rect(0, Y(0) + 1, W, 12, null);
      p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
      p.pattern(X(0) + 1, Y(-4), 2 * hw - 2, 9, r[1], { kind: 'stripes', step: 3, only: r[2] });
    }, r);
    s.part((p) => p.rrect(X(0) - 1, Y(0) - 2, 2 * hw + 2, 4, R.cream[2], 1).rect(X(0), Y(0) - 2, 2 * hw, 1, R.cream[3]).pattern(X(0), Y(0) - 1, 2 * hw, 2, R.cream[1], { kind: 'stripes', step: 2, only: R.cream[2] }), R.cream);
    s.part((p) => { p.shadeEllipse(X(hw / 2) - 0.5, Y(-5), 2.5, 2.5, R.cream); }, R.cream);
  } else {      // Sonnenhut
    const r = STROH;
    s.part((p) => {
      p.rrect(X(1), Y(-3), 2 * hw - 4, 7, r[2], 2);
      p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
      p.pattern(X(1) + 1, Y(-3) + 1, 2 * hw - 6, 4, r[1], { kind: 'dots', step: 3, only: r[2] });
      p.rect(X(1), Y(-1), 2 * hw - 4, 2, R.red[2]).rect(X(1), Y(-1), 2 * hw - 4, 1, R.red[3]);
    }, r);
    s.part((p) => p.rrect(X(-2), Y(0) - 1, 2 * hw + 8, 3, r[2], 1).rect(X(-2) + 1, Y(0) - 1, 2 * hw + 6, 1, r[3]).rect(X(-2) + 1, Y(0) + 1, 2 * hw + 6, 1, r[1]), r);
  }
  return s;
}
function schneeengel(k, a) {            // 52×22, Pivot (26, 22) = Fußpunkt F
  const s = new Sprite(52, 22), kl = k === 'k8' ? 0.85 : 1;
  const C1 = KEY.cloth1, C2 = KEY.cloth2, SK = KEY.skin;
  const X = (lx) => 26 + Math.round(2 * lx * kl), Y = (ly) => 22 + 2 * ly;
  s.part((p) => {        // Schneebett, beim Wedeln (a = 1) ein aufgeschobener Fächer
    p.ellipse(X(0), Y(-1), 2 * 14 * kl, 5, SNOW[3]);
    if (a) p.ellipse(X(1), Y(-4), 2 * 7 * kl, 9, SNOW[3]);
    p.rect(0, 21, 52, 1, null);
    p.shadeShape(SNOW[3], SNOW, { depth: 1, highlight: 1 });
  }, null);
  s.part((p) => {        // Beine nach rechts; a = 1: oberes Bein gespreizt
    p.thickLine(X(6), Y(-3), X(11), Y(-3), 1.2, C2[2]);
    p.thickLine(X(6), Y(-3) - 1, a ? X(10) : X(11), a ? Y(-7) : Y(-4), 1.2, C2[2]);
    p.shadeShape(C2[2], C2, { depth: 1, highlight: 1 });
  }, C2);
  for (const [x, y] of [[X(11) + 2, Y(-3)], [a ? X(10) + 1 : X(11) + 2, a ? Y(-7) - 1 : Y(-4)]]) s.part((p) => p.rrect(x - 1, y - 2, 3, 4, 'ink', 1), null);
  s.part((p) => {        // Rumpf
    p.rrect(X(-3), Y(-5), X(7) - X(-3), 9, C1[2], 2);
    p.shadeShape(C1[2], C1, { depth: 1, highlight: 1 });
  }, C1);
  const sx = X(-1), sy = Y(-3) - 1;
  const haende = a ? [[X(1), Y(-10) + 1], [X(4), Y(-9)]] : [[X(4), Y(-2) - 1], [X(3), Y(-3)]];
  haende.forEach(([hx, hy], n) => {
    s.part((p) => {
      p.thickLine(sx + n, sy, hx, hy, 1.1, C1[n ? 2 : 1]);
      p.circle(hx + (a ? 0 : 1), hy + (a ? -1 : 0), 1.4, SK[2]);
    }, C1);
  });
  return s;
}

// ------------------------------------------------------------------ Blätter bauen

// plan/04 §2.3: Frame-Namen tragen den Typ samt Präfix („wetter:…“), Doppelpunkte sind erlaubt. Die Namensprüfung
// von sheet.mjs kennt den Doppelpunkt (noch) nicht: intern ':' -> '__', im geschriebenen JSON wieder ':'.
const ESC = '__';
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    const o = { ...opts };
    if (o.tag) o.tag = o.tag.replaceAll(':', ESC);
    return super.add(name.replaceAll(':', ESC), sprite, o);
  }
  build() {
    const r = super.build(), un = (n) => n.replaceAll(ESC, ':'), f = {};
    for (const [k, v] of Object.entries(r.json.frames)) f[un(k)] = v;
    r.json.frames = f;
    for (const t of r.json.meta.frameTags) t.name = un(t.name);
    for (const sl of r.json.meta.slices) sl.name = un(sl.name);
    return r;
  }
}

const sheet = new Blatt(ID);
for (const art of ['sonne', 'regen']) {
  sheet.add(T(`wetterhaeuschen.${art}`), haeuschen(art, 0), { logical: [14, 16] });
  for (let n = 0; n < 2; n++) sheet.add(T(`wetterhaeuschen.${art}.huepf.${n}`), haeuschen(art, n), { tag: T(`wetterhaeuschen.${art}.huepf`), duration: 125 });
}
sheet.add(T('wandkalender'), kalender(false), { logical: [18, 14] });
sheet.add(T('wandkalender.offen'), kalender(true), { logical: [18, 14] });
for (const k of Object.keys(BILD)) sheet.add(T(`wandkalender.bild.${k}`), bild(k), { pivot: { x: 0, y: 0 } });
sheet.add(T('wandkalender.heute'), new Sprite(10, 2).rect(0, 0, 10, 2, R.red[2]).rect(0, 1, 10, 1, R.red[1]), { pivot: { x: 0, y: 0 } });
sheet.add(T('wandkalender.punkt'), new Sprite(2, 2).rect(0, 0, 2, 2, R.pink[2]), { pivot: { x: 0, y: 0 } });
sheet.add(T('wolke'), wolke('klar', 0), { logical: [26, 14] });
for (const art of ['regen', 'schnee']) {
  for (let n = 0; n < 3; n++) sheet.add(T(`wolke.${art}.${n}`), wolke(art, n), { tag: T(`wolke.${art}`), duration: art === 'regen' ? 167 : 333 });
}
const PF = { klein: 12, mittel: 14, gross: 17, voll: 20 };
for (const [k, ww] of Object.entries(PF)) sheet.add(T(`pfuetze.${k}`), pfuetze(ww), { logical: [20, 3] });
for (let n = 0; n < 3; n++) sheet.add(T(`pfuetze.welle.${n}`), welle(n), { tag: T('pfuetze.welle'), duration: 150, pivot: { x: 4, y: 2 } });
for (let st = 0; st < 4; st++) sheet.add(T(`schneemann.stufe${st}`), schneemann(st), { pivot: { x: 2, y: 56 } });
[0, 3, 6, 3].forEach((h, n) => sheet.add(T(`schneemann.stufe3.huepf.${n}`), schneemann(3, h), { tag: T('schneemann.stufe3.huepf'), duration: 65, pivot: { x: 2, y: 56 } }));
sheet.add(T('laubhaufen'), laubhaufen(null), { logical: [20, 10] });
for (let n = 0; n < 2; n++) sheet.add(T(`laubhaufen.wackeln.${n}`), laubhaufen(n), { tag: T('laubhaufen.wackeln'), duration: 150, pivot: { x: 0, y: 32 } });
sheet.add(T('schlitten'), schlitten(), { logical: [17, 10] });
sheet.add(T('vogelhaus'), vogelhaus(false, false), { logical: [10, 16] });
sheet.add(T('vogelhaus.schnee'), vogelhaus(true, false), { logical: [10, 16] });
for (const sn of [false, true]) {
  const base = sn ? 'vogelhaus.schnee.voegel' : 'vogelhaus.voegel';
  for (let n = 0; n < 2; n++) sheet.add(T(`${base}.${n}`), vogelhaus(sn, true, n), { tag: T(base), duration: 167, pivot: { x: 0, y: 38 } });
}
sheet.add(T('drachen'), drachen(0, 0), { logical: [12, 16] });
sheet.add(T('drachen.flattern.0'), drachen(4, 0), { tag: T('drachen.flattern'), duration: 167, pivot: { x: 0, y: 38 } });
sheet.add(T('drachen.flattern.1'), drachen(6, 1), { tag: T('drachen.flattern'), duration: 167, pivot: { x: 0, y: 38 } });
for (let n = 0; n < 2; n++) sheet.add(T(`kakao.voll.${n}`), kakao(true, n), { tag: T('kakao.voll'), duration: 500, pivot: { x: 0, y: 24 } });
sheet.add(T('kakao.leer'), kakao(false), { logical: [10, 10] });
sheet.add(T('schirm.zu'), schirmZu(), { logical: [10, 16] });
sheet.add(T('schirm.offen'), schirmOffen(), { logical: [10, 16] });
sheet.add(`item.${T('drachen')}`, itemDrachen(), { pivot: { x: 4, y: 18 } });
sheet.add(`item.${T('kakao')}`, itemKakao(), { pivot: { x: 2, y: 6 } });
sheet.add(`item.${T('schirm')}`, schirmGross(0), { pivot: { x: 12, y: 40 } });
for (let n = 0; n < 6; n++) sheet.add(`pose.${T('drachen')}.over.${n}`, poseDrachen(n), { tag: `pose.${T('drachen')}.over`, duration: 170, pivot: { x: 2, y: 66 } });
for (let n = 0; n < 2; n++) sheet.add(`pose.${T('schirm')}.over.${n}`, schirmGross(n * 4), { tag: `pose.${T('schirm')}.over`, duration: 333, pivot: { x: 12, y: 40 } });
sheet.add(`icon.${T('sonne')}`, iconSonne());
sheet.add(`icon.${T('wolke')}`, iconWolke(false));
sheet.add(`icon.${T('regen')}`, iconRegen());
sheet.add(`icon.${T('schnee')}`, iconSchnee());
sheet.add(`icon.${T('wind')}`, iconWind());
sheet.add(`p.${T('tropfen')}`, pTropfen(), { pivot: { x: 0, y: 0 } });
for (let n = 0; n < 2; n++) sheet.add(`p.${T('flocke')}.${n}`, pFlocke(n), { pivot: { x: 1, y: 1 } });
for (let n = 0; n < 4; n++) sheet.add(`p.${T('blatt')}.${n}`, pBlatt(n), { pivot: { x: 0, y: 0 } });
sheet.add(T('regenbogen'), regenbogen(), { pivot: { x: 96, y: 96 } });
for (const ton of Object.keys(DECKE)) for (let n = 0; n < 5; n++) sheet.add(T(`decke.${ton}.w${n}`), decke(n, ton), { pivot: { x: 0, y: 0 } });
for (let k = 0; k < 2; k++) sheet.add(T(`wind.blatt.v${k}`), windBlatt(k), { pivot: { x: 0, y: 0 } });
for (let n = 0; n < 2; n++) sheet.add(T(`schmuck.nest.${n}`), nest(n), { tag: T('schmuck.nest'), duration: 500, pivot: { x: 2, y: 4 } });
for (let n = 0; n < 2; n++) sheet.add(T(`schmuck.bluete.${n}`), bluete(n), { pivot: { x: 1, y: 1 } });
sheet.add(T('schmuck.apfel'), apfel(), { pivot: { x: 1, y: 1 } });
sheet.add(T('schmuck.herbstlaub'), herbstlaub(), { pivot: { x: 40, y: 28 } });
sheet.add(T('schmuck.schneehaube'), schneehaube(), { pivot: { x: 34, y: 34 } });
for (let v = 0; v < 3; v++) for (let n = 0; n < 2; n++) {
  sheet.add(T(`schmetterling.v${v}.${n}`), schmetterling(v, n), { tag: T(`schmetterling.v${v}`), duration: 83, pivot: { x: 5, y: 5 } });
}

const fig = new Blatt('figur');
for (const [b, [bw, bh]] of Object.entries(RUMPF)) {
  fig.add(`fig.bein.${b}.${T('gummistiefel')}`, stiefel(bw, true), { pivot: { x: 1, y: 6 } });
  fig.add(`fig.bein.${b}.${T('winterstiefel')}`, stiefel(bw, false), { pivot: { x: 1, y: 6 } });
  fig.add(`fig.rumpf.${b}.${T('regenjacke')}`, jacke(bw, bh, true, 0), { pivot: { x: 3, y: 1 } });
  for (let f = 0; f < 4; f++) fig.add(`fig.rumpf.${b}.${T('winterjacke')}.v${f}`, jacke(bw, bh, false, f), { pivot: { x: 3, y: 1 } });
}
for (let f = 0; f < 4; f++) fig.add(`fig.hand.${T('handschuh')}.v${f}`, handschuh(f), { pivot: { x: 1, y: 1 } });
for (const [k, [hw, hh]] of Object.entries(KOPF)) {
  // Pivot = Kopf oben Mitte (F.x - floor(hw/2) + hw/2, F.headTop), wie die Kern-Kopfteile (41-figuren.js partAt)
  const top = { pivot: { x: 6 + hw, y: 14 } };
  fig.add(`fig.kopf.${k}.${T('kapuze')}`, muetze(hw, hh, 'kapuze'), top);
  for (let f = 0; f < 4; f++) fig.add(`fig.kopf.${k}.${T('bommelmuetze')}.v${f}`, muetze(hw, hh, 'bommel', f), top);
  fig.add(`fig.kopf.${k}.${T('sonnenhut')}`, muetze(hw, hh, 'hut'), top);
}
for (const k of ['k8', 'k9']) for (let n = 0; n < 2; n++) {
  fig.add(`pose.${T('schneeengel')}.${k}.${n}`, schneeengel(k, n), { tag: `pose.${T('schneeengel')}.${k}`, duration: 500, pivot: { x: 26, y: 22 } });
}

const out = artDir(import.meta.url);
sheet.write(out);
fig.write(out);

if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const pick = (sb, re) => sb.items.filter((i) => re.test(i.name.replaceAll(ESC, ':'))).map((i) => i.sprite);
  contactSheet(join(dir, 'wetter-dinge.png'), pick(sheet, /^wetter:(wetterh|wandkalender$|wandkalender\.offen|wolke|pfuetze\.(k|m|g|v)|schneemann|laub|schlitten|vogel|drachen|kakao|schirm)/), { scale: 3, cols: 8, night: true });
  contactSheet(join(dir, 'wetter-klein.png'), pick(sheet, /^(icon|p\.|item|wetter:wandkalender\.(bild|heute|punkt)|wetter:pfuetze\.welle|wetter:schmuck\.(bluete|apfel|nest)|wetter:schmetterling)/), { scale: 6, cols: 10, night: true });
  contactSheet(join(dir, 'wetter-gross.png'), pick(sheet, /^(pose|wetter:regenbogen|wetter:schmuck\.(herbst|schnee))/), { scale: 3, cols: 6, night: false });
  contactSheet(join(dir, 'wetter-figur.png'), fig.items.map((i) => i.sprite), { scale: 6, cols: 12, night: false });
  contactSheet(join(dir, 'wetter-decke.png'), pick(sheet, /^wetter:(decke|wind)/), { scale: 3, cols: 5, night: false, bg: '#8fd3ff', floor: false });
  console.log(`Vorschau: ${dir}\\wetter-*.png`);
}
