// HD-Objektblatt des Packs „Stadt“ (43): alle Typen, Zustände, Hand-Dinge, Kleidung, Partikel und Symbole.
// Die Ortskulisse (ort.stadt) zeichnet ein eigener Generator (ort-*.mjs), nicht dieser.
// Start: node src/packs/43-stadt/art-src/stadt.mjs [--vorschau]   -> art/stadt.png + art/stadt.json
//
// Bestand (Frame-Name -> Herkunft im Code). Größen in logischen px, Sprites sind genau 2× so groß.
// Ohne Angabe: Anker unten links = (x, y+h). „Überhang“: Slice anchor mit Pivot, Frame ragt über objRect.
//   stadt:ladenregal                22×30  10-moebel.js ladenregal.draw, Ruhe
//   stadt:ladenregal.ware<i>.<n>    22×30  s.wiggle>0: Ware i = s.ware (0 Apfel, 1 Brot, 2 Lolli, 3 Ball, 4 Teddy)
//                                         hüpft 1 bzw. 2 px (n = 0/1), Tag stadt:ladenregal.ware<i>
//   stadt:kasse(.offen)(.nacht)     26×18  kasse.draw: s.open>0 Schublade raus + Münzen, night Bildschirm dunkel
//   stadt:kunde.v<i>.<n>            10×20  kunde(): gezeichnete Kundschaft an Kasse/Vitrine, s.kv = i (0..3),
//                                         n = Wippen (S.time*2), Tag stadt:kunde.v<i>; Pivot = Fußmitte (x, fy)
//   stadt:einkaufswagen             14×14  einkaufswagen.draw, Ruhe
//   stadt:einkaufswagen.faehrt.<n>  14×14  besetzt/gefahren: Naben drehen (S.time*8), Tag
//   stadt:einkaufswagen.ruckelt.<n> 16×14  s.open>0: x ± 1 (sin S.time*16) + Naben, Überhang 1 px links/rechts, Tag
//   stadt:knettisch.<form>          24×12  knettisch.draw, s.form 0 kugel, 1 brezel, 2 hoernchen, 3 herz (Überhang 4 oben)
//   stadt:knettisch.<form>.wabbelt.<n>     s.wiggle>0: Teig wabbelt (n 0 gestreckt/gehoben, 1 gequetscht), Tag
//   stadt:backofen                  30×30  backofen.draw kalt (Überhang 4 oben: Kamin)
//   stadt:backofen.heiss.<n>               s.open>0 (angetippt): Glut, Flackern 2 Hz, Tag
//   stadt:backofen.an.<gebaeck>.<n>        s.on: Glut + Gebäck s.form (brezel, broetchen, kuchen), Tag
//   stadt:vitrine(.nacht)           30×18  vitrine.draw (Überhang 2 oben)
//   stadt:vitrine.form<f>.<n>(.nacht)      s.wiggle>0: Gebäck f (0 Brezel, 1 Brötchen, 2 Kuchen) hüpft 1/2 px
//   stadt:cafetisch(.klirrt)        30×12  cafetisch.draw (Überhang 3 oben), s.open>0 Tasse hebt sich
//   stadt:cafetisch.kuchen|broetchen(.klirrt)  besetzt: Kuchen (s.kuchen) oder Brötchen auf dem Tisch
//   stadt:liege(.pflaster)          30×14  liege.draw, frei mit Praxis-Teddy (Überhang 8 oben), s.pflaster
//   stadt:liege.<schritt>(.pflaster)       s.open>0 und s.unters: abhoeren, messen, ohren, mund; sticker (=4)
//   stadt:liege.belegt(.<schritt>)         besetzt: kein Teddy, Werkzeug über der liegenden Figur
//   stadt:waage                     12×10  waage.draw, Zeiger mitte (Überhang 2 oben)
//   stadt:waage.links2|links1|rechts1|rechts2  Zeiger k = -2..2 (s.open wippt; besetzt = rechts1)
//   stadt:feuerwehrauto(.nacht)     44×30  feuerwehrauto.draw: Leiter liegt, Blaulicht aus, night Scheiben dunkel
//   stadt:feuerwehrauto.blau.<n>, .blau.nacht.<n>   s.blau>0: Blaulicht 2 Hz + Naben 8 Hz (4 Frames), Tag
//   stadt:feuerwehrauto.leiter.<1-3>       s.leiter>0: ausgefahrene Leiter (Stufe 1-3) als Auflage über dem Auto
//                                         (Überhang 32 rechts, 26 oben)
//   stadt:feuerwehrauto.strahl             s.spritz>0: Wasserbogen (Auflage, Überhang rechts)
//   stadt:feuerwehrauto.regenbogen         s.rb>0: Regenbogen im Sprühnebel (Auflage, deckend; Code blendet ein)
//   stadt:rutschstange              10×72  rutschstange.draw
//   stadt:rutschstange.glanz.<n>           s.open>0: Glanz läuft hinunter (4 Stufen), Tag
//   stadt:lagerfeuer                24×14  lagerfeuer.draw brennt (= brennt.0)
//   stadt:lagerfeuer.brennt|mittel|klein.<n>  Flammen Stufe 3/2/1 (Löschen), Form wechselt 3 Hz, Tag
//   stadt:lagerfeuer.aus                   gelöscht: Steinkreis, Holz, zwei Rauchpünktchen
//   stadt:baum                      40×76  baum.draw (Laub = RAMPS.green, spriteTheme färbt es nach Theme „laub“)
//   stadt:baum.wiegt.<n>            42×76  Krone ± 1 px (sin S.time*0.8), Überhang 1 px links/rechts, Tag
//   stadt:baum.katze                40×76  Baum mit Kätzchen auf dem Ast (s.katze)
//   stadt:baum.kaetzchen            46×76  nur das Kätzchen (Auflage, für wiegende Frames), Überhang 6 links
//   stadt:baum.rettung.<n>          46×76  Kätzchen klettert herunter (s.rettung, 4 Stufen), Auflage, Tag
//   stadt:laterne(.aus)             10×30  laterne.draw, s.on (Überhang 1 oben)
//   stadt:bank                      26×10  bank.draw
//   stadt:blumenkasten(.gegossen)   16×10  blumenkasten.draw, s.open>0 Blüten heben sich + Tropfen (Überhang 1)
//   stadt:ball_ding                  8×8   ball_ding.draw
//   stadt:ball_ding.huepft.<n>             s.open>0: Ball 1..4 px hoch (n = 0..3), Überhang 4 oben, Tag
//   stadt:teddy_ding                10×12  teddy_ding.draw
//   item.stadt:<ding>               10×10  00-pack.js items[...].draw (apfel brot lolli ball teddy brezel
//                                         broetchen kuchen tee), Pivot = Handpunkt F.handR (Griff)
//   fig.rumpf.<b>.stadt:schuerze    bw×bh  charLayers stadt:schuerze (Verkaufen, Kneten), b = b6x3 b6x4 b7x5 b8x7
//                                         b8x8, Pivot = (F.bx, F.bodyTop)
//   fig.kopf.<k>.stadt:helm         hw+4×6 charLayers stadt:helm (Spritzen, Rutschen, Leiter), k = k8 k9 k10,
//                                         Pivot = Kopfmitte oben (F.x - floor(hw/2) + hw/2, F.headTop), wie der Kern
//   p.stadt:mehl.<n>, p.stadt:wasser.<n>   particles: Variante nach p.seed (n = 0 ohne, 1 mit zweitem Pünktchen)
//   p.stadt:muenze.<n>                     particles stadt:muenze, dreht sich (Tag)
//   ui.ort.stadt                     7×7   locations[stadt].icon (Ortssymbol: Laden mit Markise)
// Nicht als Bild: Posen (nur face/arms/bob/anchor), Töne, Licht-Hook (Laternenschein, Feuerschein = Code mit
// globalAlpha), Rauch/Dampf (Kern-Partikel), Ortskulisse (anderer Generator), Album-Sticker Sternpflaster (16er-Feld,
// Code in 00-pack.js wie in spielbar-3).
import { Sprite, RAMPS as R, hd, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const T = (n) => `stadt:${n}`;
const WOOD = R.wood, BIRCH = R.birch, WAL = R.walnut, STEEL = R.steel, CHAR = R.charcoal, STONE = R.stone;
const RED = R.red, GOLD = R.gold, GLASS = R.glass, WATER = R.water, GREEN = R.green, PINK = R.pink, YEL = R.yellow;
const dk = (r) => [r[0], r[0], r[1], r[2], r[3]];          // Rampe eine Stufe dunkler (Grundton = Schatten)
const BREAD = ['#a8703f', '#c98b55', '#dfa772', '#f2c88e', '#fbecbf'];    // Brot: wood1..wood4, sand3
const DOUGH = ['#a8784a', '#f5dc9b', '#fbecbf', '#fff8e2', '#ffffff'];    // Teig: sand0, sand2..4
const CAKE = ['#a8784a', '#f5dc9b', '#fbecbf', '#fff8e2', '#ffffff'];
const NGLASS = ['#141838', '#232a5a', '#2b3566', '#323a74', '#4a5296'];  // Glas nachts (glassNight)
const LIEGE = ['#36958c', '#cfe2e3', '#eef7f7', '#fffaf2', '#ffffff'];   // Liege: teal1, tileDark, tile
const PILLOW = ['#cf6c9c', '#ffbfd8', '#ffe2ee', '#fffaf2', '#ffffff'];
const PAPER = R.cream;
const TRUNK = ['#5e3a3c', '#9a6a44', '#a8703f', '#c98b55', '#dfa772'];  // Stamm: wood0, walnut2, wood1..3

// ------------------------------------------------------------------ Helfer
/** Ellipse, die genau das Rechteck (x, y, w, h) füllt. */
function oval(p, x, y, w, h, c) { return p.ellipse(x + (w - 1) / 2, y + (h - 1) / 2, w / 2 - 0.25, h / 2 - 0.25, c); }
function shadeOval(p, x, y, w, h, ramp, o) { return p.shadeEllipse(x + (w - 1) / 2, y + (h - 1) / 2, w / 2 - 0.25, h / 2 - 0.25, ramp, o); }
/** Vertieftes Feld (Schatten oben links, Licht unten rechts). */
function inset(s, x, y, w, h, ramp, base = 2) {
  s.rect(x, y, w, h, ramp[base + 1]).rect(x, y, w - 1, h - 1, ramp[base - 1]).rect(x + 1, y + 1, w - 2, h - 2, ramp[base]);
}
/** Neues Sprite mit Überhang: logisch w×h plus links/oben/rechts. -> { s, ox, oy, pivot } */
function canvas(w, h, { left = 0, top = 0, right = 0 } = {}) {
  const s = new Sprite(2 * (w + left + right), 2 * (h + top));
  return { s, ox: 2 * left, oy: 2 * top, pivot: { x: 2 * left, y: 2 * (h + top) } };
}

// ------------------------------------------------------------------ kleine Dinge (Ware, Gebäck)
function apple(s, x, y, ramp = RED) {            // Körper 8×8 bei (x, y), Stiel darüber
  s.part((p) => {
    shadeOval(p, x + 1, y + 1, 6, 6, ramp);
    p.set(x + 3, y + 1, ramp[2]).set(x + 2, y + 2, ramp[4]);
  }, ramp);
  s.rect(x + 3, y - 1, 1, 2, WAL[1]);
  s.set(x + 4, y - 1, GREEN[2]).set(x + 5, y - 2, GREEN[2]).set(x + 4, y - 2, GREEN[3]);
}
function loaf(s, x, y, w = 14, h = 8) {         // Brotlaib w×h
  s.part((p) => {
    p.rrect(x + 1, y + 1, w - 2, h - 2, BREAD[2], 2);
    p.shadeShape(BREAD[2], BREAD, { depth: 1, highlight: 1 });
    p.rect(x + 3, y + 1, w - 6, 1, BREAD[3]);
    for (let i = 0; i < 3; i++) { const cx = x + 3 + Math.round(i * (w - 7) / 2); p.set(cx, y + 3, BREAD[1]).set(cx + 1, y + 2, BREAD[1]); }
  }, BREAD);
}
function lolli(s, x, y) {                       // Bonbon 6×6 bei (x, y), Stiel darunter
  s.rect(x + 2, y + 5, 2, 8, R.cream[2]).rect(x + 3, y + 5, 1, 8, R.cream[1]);
  s.part((p) => {
    oval(p, x, y, 6, 6, PINK[2]);
    p.set(x + 1, y + 1, PINK[4]).set(x + 2, y + 2, R.lilac[2]).set(x + 3, y + 2, R.lilac[2]).set(x + 3, y + 3, R.lilac[2])
      .set(x + 2, y + 4, R.lilac[2]).set(x + 4, y + 4, PINK[1]).set(x + 4, y + 3, PINK[1]);
  }, PINK);
}
function ball(s, x, y, d = 10, ramp = R.blue) {  // Ball d×d mit weißem Band
  s.part((p) => {
    shadeOval(p, x + 1, y + 1, d - 2, d - 2, ramp);
    const by = y + Math.round(d * 0.4), bh = Math.max(2, Math.round(d / 5));
    for (let i = 1; i < 5; i++) p.replace(ramp[i], PAPER[i], [x, by, d, bh]);
    p.set(x + 2, y + 2, ramp[4]);
  }, ramp);
}
/** Teddy: big 16×18 (sitzend, 8×9 logisch) oder small 12×14. */
function teddy(s, x, y, big = true, plaster = false) {
  const B = WAL, M = BIRCH;
  if (big) {
    s.part((p) => {
      oval(p, x + 1, y + 1, 5, 5, B[2]); oval(p, x + 10, y + 1, 5, 5, B[2]);           // Ohren
      oval(p, x + 1, y + 10, 14, 8, B[2]);                                             // Bauch
      oval(p, x + 2, y + 2, 12, 10, B[2]);                                             // Kopf
      p.shadeShape(B[2], B, { depth: 1, highlight: 1 });
      p.set(x + 3, y + 3, M[2]).set(x + 12, y + 3, M[2]);                               // Ohr innen
      oval(p, x + 5, y + 12, 6, 5, M[2]);                                              // Bauchfleck
      oval(p, x + 6, y + 7, 4, 3, M[3]);                                               // Schnauze
      p.rect(x + 7, y + 7, 2, 1, R.charcoal[2]);                                       // Nase
      p.eye(x + 4, y + 5, { w: 2, h: 2 }).eye(x + 10, y + 5, { w: 2, h: 2 });
      p.set(x + 3, y + 8, 'cheek').set(x + 12, y + 8, 'cheek');
      p.rect(x + 1, y + 15, 3, 2, M[2]).rect(x + 12, y + 15, 3, 2, M[2]);               // Pfoten
    }, B);
    if (plaster) star(s, x + 0, y + 11, true);
  } else {
    s.part((p) => {
      oval(p, x + 1, y + 1, 4, 4, B[2]); oval(p, x + 7, y + 1, 4, 4, B[2]);
      oval(p, x + 1, y + 7, 10, 6, B[2]);
      oval(p, x + 2, y + 2, 8, 7, B[2]);
      p.shadeShape(B[2], B, { depth: 1, highlight: 1 });
      oval(p, x + 4, y + 9, 4, 3, M[2]);
      p.rect(x + 5, y + 5, 2, 2, M[3]).set(x + 5, y + 5, R.charcoal[2]);
      p.set(x + 4, y + 4, 'eye').set(x + 7, y + 4, 'eye');
    }, B);
  }
}
/** Sternsticker (gelb), klein 5×5 oder groß 7×7. */
function star(s, x, y, small = true) {
  const rows = small ? ['..y..', 'yyyyy', '.yyy.', '.y.y.'] : ['...y...', '...y...', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', '.y...y.'];
  s.part((p) => { p.ascii(rows, { y: YEL[2] }, x + 1, y + 1); p.set(x + 1 + (small ? 2 : 3), y + (small ? 2 : 3), YEL[4]); }, YEL);
}
/** Gebäck 14×10: 0 Brezel, 1 Brötchen, 2 Kuchen. */
// Brezel als Pixelkarte: B Teig, h Loch (bekommt keinen Umriss, nur Schattenkante)
const BREZEL = ['..BBBB..BBBB..', '.BBBBBBBBBBBB.', 'BBBhhBBBBhhBBB', 'BBhhhhBBhhhhBB', 'BBhhhBBBBhhhBB', 'BBBhBBBBBBhBBB', '.BBBBBhhBBBBB.', '..BBBBBBBBBB..'];
function brezel(s, x, y, ramp = BREAD, salt = true) {
  const p = new Sprite(s.w, s.h), HOLE = '#010101';
  p.ascii(BREZEL, { B: ramp[2], h: HOLE }, x, y + 1);
  p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });
  p.set(x + 6, y + 4, ramp[1]).set(x + 7, y + 5, ramp[1]).set(x + 7, y + 4, ramp[3]);
  p.outline(ramp[0]);
  p.replace(HOLE, null);
  s.blit(p);
  if (salt) s.set(x + 4, y + 2, 'white').set(x + 10, y + 2, 'white').set(x + 1, y + 5, 'white').set(x + 9, y + 7, 'white');
}
function broetchen(s, x, y) {
  s.part((p) => {
    oval(p, x + 1, y + 2, 12, 7, BREAD[2]);
    p.shadeShape(BREAD[2], BREAD, { depth: 1, highlight: 1 });
    p.line(x + 5, y + 4, x + 8, y + 6, BREAD[1]);
    p.rect(x + 3, y + 3, 2, 1, BREAD[4]);
  }, BREAD);
}
function kuchen(s, x, y) {
  s.part((p) => {
    p.rect(x + 1, y + 3, 12, 6, CAKE[2]);
    p.rect(x + 1, y + 3, 12, 2, PINK[2]).rect(x + 1, y + 3, 11, 1, PINK[3]);
    p.set(x + 3, y + 5, PINK[2]).set(x + 9, y + 5, PINK[2]);
    p.rect(x + 1, y + 6, 12, 1, PINK[1]);
    p.rect(x + 1, y + 8, 12, 1, CAKE[1]).rect(x + 12, y + 5, 1, 4, CAKE[1]);
  }, CAKE);
  s.part((p) => { shadeOval(p, x + 5, y + 1, 4, 3, RED); p.set(x + 6, y + 1, RED[4]); }, RED);
}
const GEBAECK = [(s, x, y) => brezel(s, x, y), broetchen, kuchen];
const GEBAECK_NAME = ['brezel', 'broetchen', 'kuchen'];

// ------------------------------------------------------------------ Ladenregal 22×30
function ladenregal(hop = -1, lift = 0) {
  const s = hd(22, 30);
  const L = (i) => (i === hop ? lift : 0);
  s.box(0, 0, 44, 60, WOOD);
  s.rect(4, 4, 36, 52, BIRCH[4]);
  s.rect(4, 4, 36, 1, BIRCH[3]).rect(4, 4, 1, 52, BIRCH[3]);
  for (const px of [16, 28]) s.rect(px, 5, 1, 51, BIRCH[3]);
  for (const y of [20, 38, 56]) {
    s.rect(1, y, 42, 1, WOOD[3]).rect(1, y + 1, 42, 1, WOOD[2]).rect(1, y + 2, 42, 1, WOOD[1]);
    if (y < 56) s.rect(4, y + 3, 36, 1, BIRCH[3]);
  }
  s.rect(1, 1, 42, 1, WOOD[3]).set(2, 1, WOOD[4]);
  s.rect(42, 1, 1, 58, WOOD[1]);
  // oben: Äpfel
  apple(s, 6, 12 - L(0)); apple(s, 16, 12); apple(s, 26, 12, GREEN);
  // Mitte: Brote
  loaf(s, 5, 30 - L(1)); loaf(s, 23, 30);
  // unten: Lolli, Ball, Teddy
  lolli(s, 6, 42 - L(2));
  ball(s, 15, 46 - L(3), 10);
  teddy(s, 28, 42 - L(4), false);
  return s;
}

// ------------------------------------------------------------------ Kasse 26×18
function kasse({ offen = false, nacht = false } = {}) {
  const s = hd(26, 18);
  s.box(0, 14, 52, 22, WOOD);
  s.rect(1, 15, 50, 2, WOOD[3]).set(2, 15, WOOD[4]).rect(1, 17, 50, 1, WOOD[1]);
  inset(s, 6, 22, 16, 10, WOOD);
  inset(s, 28, 22, 18, 10, WOOD);
  s.rect(13, 26, 2, 2, WOOD[4]).rect(36, 26, 2, 2, WOOD[4]);                       // Knöpfchen
  // Kasse
  s.box(24, 0, 26, 16, STEEL, { r: 2 });
  s.rect(27, 3, 16, 6, STEEL[1]);
  if (nacht) s.rect(28, 4, 14, 4, NGLASS[2]).rect(28, 4, 5, 1, NGLASS[4]).set(41, 7, NGLASS[3]);
  else s.rect(28, 4, 14, 4, R.teal[4]).rect(28, 7, 14, 1, R.teal[3]).rect(29, 4, 4, 1, 'glint');
  [RED[2], YEL[2], GREEN[2], R.blue[2]].forEach((c, i) => s.rect(28 + i * 4, 10, 3, 2, c).set(28 + i * 4, 10, 'glint'));
  s.rect(44, 10, 3, 2, STEEL[1]);
  // Schublade
  const out = offen ? 8 : 0;
  s.box(24 - out, 14, 26, 6, dk(STEEL));
  s.rect(35 - out, 16, 4, 2, STEEL[3]);
  if (offen) {
    for (const cx of [17, 21]) s.part((p) => { shadeOval(p, cx, 14, 4, 4, GOLD); }, GOLD);
    s.set(18, 15, GOLD[4]);
  }
  return s;
}

// ------------------------------------------------------------------ Kundschaft 10×20, Pivot Fußmitte
const KUNDE = [
  { haut: R.skin, haar: R.hairBlack, shirt: R.teal, hose: dk(R.blue) },
  { haut: R.skinBrown, haar: R.hairBlond, shirt: R.lilac, hose: dk(WAL) },
  { haut: R.skinTan, haar: R.hairBrown, shirt: R.orange, hose: R.charcoal.slice(1).concat(['#8a8da6']) },
  { haut: R.skinDeep, haar: R.hairGrey, shirt: GREEN, hose: R.soil },
];
function kunde(i, bob) {
  const k = KUNDE[i], s = new Sprite(20, 40), b = bob * 2;
  // Beine und Schuhe
  s.part((p) => {
    p.rect(4, 30, 4, 9, k.hose[2]).rect(12, 30, 4, 9, k.hose[2]);
    p.rect(4, 30, 1, 8, k.hose[3]).rect(12, 30, 1, 8, k.hose[3]);
    p.rect(3, 37, 6, 2, CHAR[3]).rect(11, 37, 7, 2, CHAR[3]).rect(4, 37, 2, 1, CHAR[4]);
  }, k.hose);
  // Rumpf mit Arm vorn
  s.part((p) => { p.rrect(3, 19 + b, 14, 12, k.shirt[2], 2); p.shadeShape(k.shirt[2], k.shirt, { depth: 1, highlight: 1 }); }, k.shirt);
  s.part((p) => {
    p.rect(12, 21 + b, 4, 7, k.shirt[2]).rect(12, 21 + b, 1, 6, k.shirt[3]).rect(15, 21 + b, 1, 7, k.shirt[1]);
    p.rect(12, 28 + b, 4, 3, k.haut[2]).rect(15, 28 + b, 1, 3, k.haut[1]);
  }, k.shirt);
  // Kopf
  s.part((p) => {
    p.rrect(1, 3 + b, 18, 16, k.haut[2], 4);
    p.shadeShape(k.haut[2], k.haut, { depth: 1, highlight: 1 });
    p.eye(11, 9 + b, { w: 2, h: 3 }).eye(15, 9 + b, { w: 2, h: 3 });
    p.rect(15, 13 + b, 2, 2, k.haut === R.skinDeep ? 'cheekDeep' : 'cheek');
    p.rect(12, 14 + b, 2, 1, k.haut[0]);
  }, k.haut);
  // Haare
  s.part((p) => {
    p.rrect(2, 2 + b, 16, 6, k.haar[2], 2);
    p.rect(2, 6 + b, 5, 6, k.haar[2]).rect(7, 6 + b, 3, 2, k.haar[2]);
    p.rect(4, 3 + b, 6, 1, k.haar[3]).set(5, 3 + b, k.haar[4]);
    p.rect(2, 9 + b, 1, 3, k.haar[1]);
  }, k.haar);
  return s;
}

// ------------------------------------------------------------------ Einkaufswagen 14×14
function wheelSmall(s, x, y, t) {               // Rad 6×6
  s.part((p) => {
    oval(p, x, y, 6, 6, CHAR[2]);
    p.set(x + 1, y + 1, CHAR[3]);
    p.rect(x + 2, y + 2, 2, 2, STEEL[2]).set(x + 2 + t, y + 2, STEEL[4]);
  }, CHAR);
}
function einkaufswagen(t = 0, faehrt = false) {
  const s = hd(14, 14);
  // Einkäufe hinten im Korb
  apple(s, 8, 2);
  s.part((p) => { p.rrect(16, 2, 8, 6, BREAD[2], 1); p.shadeShape(BREAD[2], BREAD, { depth: 1, highlight: 1 }); p.set(19, 3, BREAD[4]); }, BREAD);
  // Korb (Gitter)
  s.part((p) => {
    p.poly([[5, 8], [28, 8], [26, 20], [7, 20]], STEEL[3]);
    for (let gx = 9; gx < 27; gx += 3) p.line(gx, 9, gx - 1, 19, STEEL[2]);
    p.rect(6, 14, 21, 1, STEEL[2]);
    p.rect(5, 8, 23, 1, STEEL[4]);
  }, STEEL);
  s.rect(4, 6, 24, 2, STEEL[1]).rect(4, 6, 24, 1, STEEL[2]);                       // Rand
  // Griff (dünn, ohne Umriss)
  s.rect(0, 0, 2, 12, STEEL[1]).rect(0, 0, 1, 12, STEEL[2]).rect(2, 6, 2, 2, STEEL[1]);
  s.rect(0, 0, 6, 2, RED[2]).rect(0, 0, 6, 1, RED[3]).rect(5, 0, 1, 2, RED[1]);
  // Unterbau und Räder
  s.rect(6, 20, 21, 2, STEEL[1]).rect(6, 20, 21, 1, STEEL[2]);
  s.rect(8, 21, 2, 2, STEEL[1]).rect(23, 21, 2, 2, STEEL[1]);
  wheelSmall(s, 6, 22, t); wheelSmall(s, 20, 22, faehrt ? 1 - t : t);
  return s;
}

// ------------------------------------------------------------------ Knettisch 24×12 (+4 oben)
const KNET_FORM = ['kugel', 'brezel', 'hoernchen', 'herz'];
function knettisch(form, wab = 0) {            // wab: 0 ruhig, 1 gestreckt/gehoben, 2 gequetscht
  const { s, oy } = canvas(24, 12, { top: 4 });
  // Beine, Querstrebe, Platte
  for (const lx of [4, 40]) s.part((p) => p.rect(lx, oy + 10, 4, 14, WOOD[1]).rect(lx, oy + 10, 1, 14, WOOD[2]), WOOD);
  s.rect(8, oy + 18, 32, 2, WOOD[1]).rect(8, oy + 18, 32, 1, WOOD[2]);
  s.box(0, oy + 6, 48, 6, WOOD);
  s.rect(1, oy + 7, 46, 1, WOOD[3]);
  // Mehl
  s.rect(6, oy + 5, 8, 1, R.cream[3]).rect(8, oy + 4, 4, 1, R.cream[3]).set(34, oy + 5, R.cream[3]).set(40, oy + 5, R.cream[3]).set(41, oy + 4, R.cream[2]);
  // Teig
  const cx = 24, yb = oy + 6, lift = wab === 1 ? 2 : 0;
  if (form === 0) {
    const sq = wab === 1 ? -1 : wab === 2 ? 1 : 0;
    const w = 16 + 4 * sq, h = 8 - 2 * sq;
    s.part((p) => {
      p.ellipse(cx - 0.5, yb, w / 2 - 0.25, h - 0.25, DOUGH[2]);
      p.rect(0, yb, 48, 10, null);
      p.shadeShape(DOUGH[2], DOUGH, { depth: 1, highlight: 1 });
      p.rect(cx - 4, yb - h + 2, 3, 1, DOUGH[4]).set(cx - 5, yb - h + 3, DOUGH[4]);
    }, DOUGH);
  } else if (form === 1) {
    brezel(s, cx - 7, yb - 10 - lift + (wab === 2 ? 1 : 0), DOUGH, false);
  } else if (form === 2) {
    const y0 = yb - 8 - lift;
    s.part((p) => {
      oval(p, cx - 11, y0 + 2, 6, 6, DOUGH[2]); oval(p, cx + 5, y0 + 2, 6, 6, DOUGH[2]);
      oval(p, cx - 7, y0, 14, 8, DOUGH[2]);
      p.shadeShape(DOUGH[2], DOUGH, { depth: 1, highlight: 1 });
      p.line(cx - 3, y0 + 1, cx - 4, y0 + 6, DOUGH[1]).line(cx + 2, y0 + 1, cx + 3, y0 + 6, DOUGH[1]);
      p.set(cx - 5, y0 + 1, DOUGH[4]);
    }, DOUGH);
  } else {
    const y0 = yb - 10 - lift;
    s.part((p) => {
      oval(p, cx - 6, y0, 6, 6, PINK[2]); oval(p, cx, y0, 6, 6, PINK[2]);
      p.poly([[cx - 6, y0 + 3], [cx + 6, y0 + 3], [cx, y0 + 10]], PINK[2]);
      p.shadeShape(PINK[2], PINK, { depth: 1, highlight: 1 });
      p.rect(cx - 4, y0 + 1, 2, 1, PINK[4]).set(cx - 5, y0 + 2, PINK[4]);
    }, PINK);
  }
  return s;
}

// ------------------------------------------------------------------ Backofen 30×30 (+4 oben)
function backofen({ heiss = false, flacker = 0, gebaeck = -1 } = {}) {
  const { s, oy } = canvas(30, 30, { top: 4 });
  const BASE = [STONE[0], STONE[0], STONE[1], STONE[2], STONE[3]];
  // Kamin
  s.part((p) => {
    p.rect(41, 2, 8, oy + 14, STONE[1]).rect(41, 2, 2, oy + 14, STONE[2]);
    p.rect(40, 0, 10, 3, STONE[2]).rect(40, 0, 10, 1, STONE[3]);
    p.rect(43, 8, 6, 1, STONE[0]).rect(41, 14, 4, 1, STONE[0]);
  }, STONE);
  // Kuppel
  s.part((p) => {
    p.ellipse(29.5, oy + 34, 27.75, 34, STONE[2]);
    p.rect(0, oy + 38, 60, 30, null);
    p.shadeShape(STONE[2], STONE, { depth: 2, highlight: 2 });
    // Steinfugen in Reihen
    const rows = [[oy + 9, [22, 34]], [oy + 15, [12, 26, 40]], [oy + 21, [8, 46]], [oy + 27, [6, 50]], [oy + 33, [10, 46]]];
    rows.forEach(([ry, xs], k) => {
      const x0 = k === 0 ? 14 : k === 1 ? 6 : 3, x1 = k === 0 ? 45 : k === 1 ? 53 : 56;
      for (let x = x0; x <= x1; x++) if (p.get(x, ry) === STONE[2]) p.set(x, ry, STONE[1]);
      for (const jx of xs) for (let d = 1; d < 6; d++) if (p.get(jx, ry - d) === STONE[2]) p.set(jx, ry - d, STONE[1]);
    });
    p.rect(14, oy + 6, 6, 1, STONE[4]).rect(10, oy + 10, 3, 1, STONE[4]);
  }, STONE);
  // Sockel
  s.box(0, oy + 36, 60, 24, BASE);
  s.rect(1, oy + 47, 58, 1, STONE[0]);
  for (const jx of [14, 44]) s.rect(jx, oy + 38, 1, 9, STONE[0]);
  for (const jx of [8, 30, 52]) s.rect(jx, oy + 48, 1, 11, STONE[0]);
  // Öffnung mit Bogensteinen
  s.part((p) => { p.rrect(16, oy + 18, 28, 26, STONE[3], 6); p.rect(16, oy + 18 + 26 - 4, 28, 4, STONE[3]); }, STONE);
  for (const [ax, ay] of [[20, oy + 20], [29, oy + 18], [38, oy + 20]]) s.rect(ax, ay, 1, 3, STONE[1]);
  s.rrect(19, oy + 22, 22, 20, STONE[0], 5);
  const inner = heiss ? R.fire : CHAR;
  s.rrect(20, oy + 23, 20, 18, inner[heiss ? 2 : 1], 4);
  if (heiss) {
    s.rect(21, oy + 30, 18, 11, R.fire[3]).rect(22, oy + 36, 16, 5, R.lamp[2]);
    s.rect(22, oy + 23, 16, 1, R.orange[1]).rect(21, oy + 24, 18, 1, R.orange[1]);
    s.rect(flacker ? 34 : 24, oy + 28, 2, 2, R.lamp[3]).set(flacker ? 25 : 35, oy + 32, R.lamp[4]);
    for (const ex of [23, 28, 33, 37]) s.set(ex, oy + 40, R.fire[1]);
  } else {
    s.rect(20, oy + 23, 20, 3, CHAR[0]).rect(21, oy + 38, 18, 3, CHAR[2]).rect(24, oy + 39, 3, 1, CHAR[3]);
  }
  if (gebaeck >= 0) GEBAECK[gebaeck](s, 23, oy + 30);
  // Schieber
  s.part((p) => {
    p.rect(48, oy + 46, 2, 13, WOOD[2]).rect(48, oy + 46, 1, 13, WOOD[3]);
    p.rrect(45, oy + 34, 8, 13, WOOD[2], 2); p.rect(46, oy + 35, 2, 10, WOOD[3]).rect(51, oy + 36, 1, 10, WOOD[1]);
  }, WOOD);
  return s;
}

// ------------------------------------------------------------------ Vitrine 30×18 (+2 oben)
function vitrine({ nacht = false, hop = -1, lift = 0 } = {}) {
  const { s, oy } = canvas(30, 18, { top: 2 });
  const G = nacht ? NGLASS : GLASS;
  s.box(0, oy + 18, 60, 18, WOOD);
  s.rect(1, oy + 20, 58, 1, WOOD[3]);
  inset(s, 6, oy + 24, 48, 8, WOOD);
  s.rect(28, oy + 27, 4, 2, WOOD[4]);
  s.box(0, oy, 60, 20, G, { r: 1 });
  s.rect(2, oy + 1, 56, 1, G[4]);
  s.rect(1, oy + 12, 58, 2, STEEL[3]).rect(1, oy + 13, 58, 1, STEEL[2]);
  // Spiegelung (zwei schräge Glanzstreifen)
  for (let k = 0; k < 6; k++) { s.set(52 - k, oy + 3 + k, G[3]); s.set(55 - k, oy + 3 + k, G[3]); }
  s.sparkle(54, oy + 15, G[4], 1);
  for (let f = 0; f < 3; f++) GEBAECK[f](s, [4, 23, 42][f], oy + 2 - (f === hop ? lift : 0));
  return s;
}

// ------------------------------------------------------------------ Cafétisch 30×12 (+3 oben)
function cafetisch({ klirrt = false, essen = -1 } = {}) {
  const { s, oy } = canvas(30, 12, { top: 3 });
  for (const sx of [2, 44]) {
    s.rect(sx + 6, oy + 16, 2, 7, WAL[2]).rect(sx + 6, oy + 16, 1, 7, WAL[3]);
    s.rect(sx + 3, oy + 22, 8, 2, WAL[1]).rect(sx + 4, oy + 22, 6, 1, WAL[2]);
    s.box(sx, oy + 12, 14, 5, RED, { r: 1 });
  }
  // Fuß und Säule
  s.part((p) => { p.rrect(22, oy + 21, 16, 3, WAL[2], 1); p.rect(23, oy + 21, 14, 1, WAL[3]); }, WAL);
  s.part((p) => { p.rect(28, oy + 9, 4, 12, WAL[2]); p.rect(28, oy + 9, 1, 12, WAL[3]); p.rect(31, oy + 9, 1, 12, WAL[1]); }, WAL);
  // Platte
  s.box(16, oy + 4, 28, 6, R.porcelain, { r: 1 });
  s.rect(18, oy + 5, 24, 1, 'white');
  // Untertasse + Tasse
  s.part((p) => p.rect(18, oy + 3, 10, 1, R.porcelain[2]).rect(19, oy + 2, 8, 1, R.porcelain[3]), R.porcelain);
  const cy = oy - 4 - (klirrt ? 2 : 0);
  s.part((p) => {
    p.rect(26, cy + 2, 3, 3, R.porcelain[2]).rect(27, cy + 3, 1, 1, null);
    p.rrect(20, cy, 7, 6, R.porcelain[2], 1);
    p.shadeShape(R.porcelain[2], R.porcelain, { depth: 1, highlight: 1 });
    p.rect(21, cy, 5, 1, WOOD[2]).set(21, cy, WOOD[3]);
  }, R.porcelain);
  if (essen >= 0) GEBAECK[essen](s, 30, oy - 6);
  return s;
}

// ------------------------------------------------------------------ Liege 30×14 (+8 oben)
const UNTERS = ['abhoeren', 'messen', 'ohren', 'mund', 'sticker'];
function stethoskop(s, x, y, len) {               // Bügel oben bei (x, y), Bruststück unten links
  s.rect(x, y, 6, 2, STEEL[1]).rect(x, y, 2, 4, STEEL[1]).rect(x + 4, y, 2, 4, STEEL[1]);
  s.rect(x + 2, y + 3, 2, len, CHAR[3]).rect(x + 2, y + 3, 1, len, CHAR[4]);
  s.part((p) => { shadeOval(p, x - 3, y + 2 + len, 5, 5, STEEL); }, STEEL);
}
function lampe(s, x, y) {                          // Untersuchungslampe 6×4, Licht nach links
  s.part((p) => { p.rrect(x, y, 7, 4, STEEL[2], 1); p.rect(x + 1, y, 5, 1, STEEL[3]); p.rect(x + 6, y + 3, 3, 3, STEEL[1]); }, STEEL);
  s.rect(x - 2, y + 1, 2, 2, R.lamp[2]).rect(x - 4, y + 1, 2, 2, R.lamp[3]).set(x - 5, y + 2, R.lamp[4]);
}
function lineal(s, x, y, w, h) {
  s.part((p) => {
    p.rect(x, y, w, h, YEL[2]);
    p.rect(x, y, w, 1, YEL[3]);
    if (w > h) for (let i = 2; i < w - 1; i += 3) p.rect(x + i, y + h - (i % 6 === 2 ? 2 : 1), 1, i % 6 === 2 ? 2 : 1, YEL[0]);
    else for (let j = 2; j < h - 1; j += 3) p.rect(x, y + j, j % 6 === 2 ? 2 : 1, 1, YEL[0]);
  }, YEL);
}
function liege({ belegt = false, schritt = -1, pflaster = false } = {}) {
  const { s, oy } = canvas(30, 14, { top: 8 });
  // Beine mit Rollen, Gestell
  for (const lx of [4, 52]) {
    s.rect(lx, oy + 18, 4, 8, STEEL[1]).rect(lx, oy + 18, 1, 8, STEEL[2]);
    s.part((p) => oval(p, lx - 1, oy + 24, 6, 4, CHAR[2]).set(lx, oy + 25, CHAR[3]), CHAR);
  }
  s.rect(2, oy + 19, 56, 2, STEEL[1]).rect(2, oy + 19, 56, 1, STEEL[2]);
  // Polster
  s.box(0, oy + 10, 60, 10, LIEGE, { r: 1 });
  s.rect(2, oy + 11, 56, 1, 'white');
  for (const bx of [20, 40]) s.rect(bx, oy + 13, 1, 5, LIEGE[1]);
  // Papier, Rolle, Kissen
  s.part((p) => { p.rect(8, oy + 8, 44, 4, PAPER[3]); p.rect(8, oy + 11, 44, 1, PAPER[1]); }, PAPER);
  s.part((p) => { oval(p, 53, oy + 5, 6, 7, PAPER[2]); p.set(54, oy + 6, PAPER[4]); p.rect(55, oy + 8, 2, 2, STEEL[2]); }, PAPER);
  s.part((p) => { p.rrect(2, oy + 4, 14, 8, PILLOW[2], 2); p.shadeShape(PILLOW[2], PILLOW, { depth: 1, highlight: 1 }); p.set(8, oy + 7, PILLOW[1]); }, PILLOW);
  if (!belegt) {
    const tx = 30, ty = oy - 8;
    teddy(s, tx, ty, true, pflaster || schritt === 4);
    if (schritt === 0) stethoskop(s, tx + 16, ty - 4, 8);
    else if (schritt === 1) lineal(s, tx - 7, ty - 4, 4, 22);
    else if (schritt === 2) lampe(s, tx + 18, ty + 2);
    else if (schritt === 3) lampe(s, tx + 20, ty + 8);
  } else if (schritt >= 0) {
    const px = 20, py = oy - 6;
    if (schritt === 0) stethoskop(s, px, py - 8, 3);
    else if (schritt === 1) lineal(s, px - 12, py + 2, 24, 4);
    else if (schritt === 4) star(s, px - 1, py - 3, true);
    else lampe(s, px - 2, py - 6);
  }
  return s;
}

// ------------------------------------------------------------------ Waage 12×10 (+2 oben)
function waage(k = 0) {
  const { s, oy } = canvas(12, 10, { top: 2 });
  s.box(0, oy + 14, 24, 6, STEEL, { r: 1 });
  s.rect(2, oy + 15, 20, 1, STEEL[4]);
  s.rect(10, oy + 8, 4, 6, STEEL[1]).rect(10, oy + 8, 1, 6, STEEL[2]);
  s.part((p) => { oval(p, 4, 0, 16, 14, STEEL[2]); oval(p, 6, 2, 12, 10, R.porcelain[3]); p.rect(7, 3, 3, 1, 'glint'); }, STEEL);
  for (const [tx, ty] of [[7, 6], [8, 4], [11, 3], [12, 3], [15, 4], [16, 6]]) s.set(tx, ty, STEEL[1]);
  const tip = [[7, 5], [9, 4], [11.5, 3], [14, 4], [16, 5]][k + 2];
  s.line(12, 8, Math.round(tip[0] + 0.01), tip[1], RED[2]);
  s.set(Math.round(tip[0] + 0.01), tip[1], RED[1]);
  s.rect(11, 8, 2, 2, STEEL[1]).set(11, 8, STEEL[3]);
  return s;
}

// ------------------------------------------------------------------ Feuerwehrauto 44×30
function rad(s, x, y, t) {                       // Rad 14×14
  s.part((p) => {
    oval(p, x + 1, y + 1, 12, 12, CHAR[2]);
    p.shadeShape(CHAR[2], CHAR, { depth: 1, highlight: 1 });
    oval(p, x + 4, y + 4, 6, 6, STEEL[2]);
    p.rect(x + 5, y + 5, 4, 1, STEEL[3]);
    if (t) p.set(x + 8, y + 5, STEEL[4]).set(x + 5, y + 8, STEEL[1]);
    else p.set(x + 5, y + 5, STEEL[4]).set(x + 8, y + 8, STEEL[1]);
    p.rect(x + 6, y + 6, 2, 2, STEEL[1]);
  }, CHAR);
}
function feuerwehrauto({ nacht = false, blau = false, t = 0 } = {}) {
  const s = hd(44, 30);
  const G = nacht ? NGLASS : GLASS;
  // Leiter (liegend) mit Stützen
  s.rect(30, 17, 2, 3, STEEL[1]).rect(80, 17, 2, 3, STEEL[1]);
  s.part((p) => {
    p.rect(28, 13, 56, 2, STEEL[3]).rect(28, 16, 56, 2, STEEL[3]);
    p.rect(28, 14, 56, 1, STEEL[2]).rect(28, 17, 56, 1, STEEL[2]);
    for (let i = 0; i < 7; i++) p.rect(32 + i * 8, 15, 2, 1, STEEL[2]);
  }, STEEL);
  // Aufbau
  s.box(24, 20, 64, 32, RED, { r: 2 });
  s.rect(26, 21, 60, 1, RED[3]);
  for (const dx of [30, 50]) {
    s.rect(dx, 28, 16, 16, RED[0]);
    s.rect(dx + 1, 29, 14, 14, RED[1]);
    for (let y = 31; y < 43; y += 3) s.rect(dx + 1, y, 14, 1, RED[2]);
    s.rect(dx + 2, 29, 12, 1, RED[3]).rect(dx + 6, 41, 4, 1, STEEL[3]);
  }
  // Schlauchrolle
  s.part((p) => {
    oval(p, 70, 28, 12, 12, STEEL[2]);
    oval(p, 72, 30, 8, 8, PAPER[2]);
    p.ellipse(75.5, 33.5, 2.25, 2.25, PAPER[1]);
    oval(p, 74, 32, 4, 4, STEEL[1]);
    p.set(72, 31, PAPER[4]);
  }, STEEL);
  // Fahrerhaus
  s.box(0, 16, 28, 36, RED, { r: 3 });
  s.rect(3, 17, 22, 1, RED[3]);
  s.box(4, 20, 16, 12, G, { r: 1 });
  s.rect(6, 21, 12, 1, G[3]);
  s.line(14, 22, 10, 30, G[3]).line(17, 22, 13, 30, G[3]);
  if (!nacht) s.set(7, 23, 'glint');
  s.rect(22, 20, 1, 26, RED[1]).rect(17, 36, 4, 2, STEEL[3]).rect(17, 37, 4, 1, STEEL[1]);
  // Streifen, Scheinwerfer, Stoßstange
  s.rect(1, 45, 86, 2, R.cream[3]).rect(1, 46, 86, 1, R.cream[1]);
  s.part((p) => { p.rect(2, 40, 6, 4, R.lamp[2]); p.rect(2, 40, 3, 2, R.lamp[4]); }, R.lamp);
  s.rect(1, 49, 86, 2, RED[1]);
  s.part((p) => p.rect(0, 47, 6, 4, STEEL[2]).rect(0, 47, 6, 1, STEEL[3]), STEEL);
  // Blaulicht 3×2
  s.part((p) => {
    p.rrect(10, 11, 6, 5, blau ? R.blue[3] : R.blue[1], 1);
    p.rect(11, 11, 3, 1, blau ? R.blue[4] : R.blue[2]);
    if (blau) p.rect(12, 12, 2, 2, 'glint');
    p.rect(9, 15, 8, 1, STEEL[1]);
  }, R.blue);
  // Radkästen und Räder
  s.part((p) => {
    for (const wx of [15, 71]) p.ellipse(wx - 0.5, 53, 9.5, 9.5, CHAR[1]);
    p.rect(0, 52, 88, 10, null);
  }, null);
  rad(s, 8, 46, t); rad(s, 64, 46, t);
  return s;
}
/** Ausgefahrene Leiter als Auflage: Frame 76×56 logisch, Auto-Anker bei (0, 56). */
function leiter(n) {
  const { s, oy } = canvas(44, 30, { top: 26, right: 32 });
  s.part((p) => {
    const L = 4 * n;
    for (const [x0, y0, c] of [[77, oy + 13, STEEL[3]], [78, oy + 13, STEEL[3]], [81, oy + 17, STEEL[2]], [82, oy + 17, STEEL[2]]]) p.line(x0, y0, x0 + L, y0 - L, c);
    for (let k = 3; k < L; k += 5) p.line(78 + k, oy + 13 - k + 1, 81 + k, oy + 17 - k - 1 + 1, STEEL[2]);
  }, STEEL);
  s.box(72, oy + 12, 14, 8, STEEL, { r: 1 });
  s.rect(76, oy + 14, 6, 2, STEEL[1]);
  return s;
}
function strahl() {
  const { s } = canvas(44, 30, { right: 24 });
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    const x = Math.round(2 * (42 + t * 22)), y = Math.round(2 * (12 - t * (1 - t) * 24 + t * 10));
    if (i % 2) continue;
    s.rect(x, y, 3, 3, WATER[2]).set(x, y, WATER[4]).rect(x + 1, y + 2, 2, 1, WATER[1]);
  }
  return s;
}
function regenbogen() {
  const { s } = canvas(44, 30, { right: 26 });
  const cx = 113.5, cy = 30, cols = [RED[2], R.orange[2], YEL[2], GREEN[2], R.blue[2]];
  for (let y = 0; y < 30; y++) for (let x = 88; x < s.w; x++) {
    const d = Math.hypot(x - cx, (y - cy) * 1.15);
    const band = Math.floor((22.5 - d) / 2);
    if (band >= 0 && band < 5) s.set(x, y, cols[band]);
  }
  return s;
}

// ------------------------------------------------------------------ Rutschstange 10×72
function rutschstange(glanz = -1) {
  const s = hd(10, 72);
  s.rect(8, 0, 4, 140, GOLD[2]).rect(8, 0, 1, 140, GOLD[3]).rect(9, 0, 1, 140, GOLD[3]).rect(11, 0, 1, 140, GOLD[1]);
  s.rect(9, 0, 1, 140, GOLD[4]);
  s.part((p) => p.rect(6, 1, 8, 3, GOLD[2]).rect(6, 1, 8, 1, GOLD[3]), GOLD);
  if (glanz >= 0) { const gy = 14 + glanz * 34; s.rect(8, gy, 3, 8, 'white').rect(9, gy + 2, 1, 4, 'glint').set(10, gy - 1, GOLD[4]).set(10, gy + 8, GOLD[4]); }
  s.box(0, 138, 20, 6, RED, { r: 2 });
  s.rect(3, 139, 14, 1, RED[4]);
  return s;
}

// ------------------------------------------------------------------ Lagerfeuer 24×14
function flamme(s, cx, base, H, W, lean) {
  const F = R.fire;
  const shape = (h, w, c, dy = 0) => {
    const b = base - dy, tip = cx + lean * Math.round(h / 6);
    s.poly([[cx - w / 2, b], [cx - w / 2, b - h * 0.35], [cx - w / 4, b - h * 0.7], [tip - 0.5, b - h], [tip + 0.5, b - h],
      [cx + w / 4, b - h * 0.65], [cx + w / 2, b - h * 0.3], [cx + w / 2, b]], c);
  };
  shape(H, W, F[1]);
  shape(H * 0.72, W * 0.7, F[2]);
  shape(H * 0.42, W * 0.4, F[3]);
  if (H > 8) s.set(cx + lean * 2, base - Math.round(H * 0.85), F[2]).set(cx - 1, base - 3, F[4]);
  if (H > 12) s.set(cx + 6 - lean * 2, base - Math.round(H * 0.55), F[2]).set(cx - 6 + lean, base - Math.round(H * 0.4), F[1]);
}
function lagerfeuer(stufe = 3, f = 0) {
  const s = hd(24, 14);
  // Löscheimer
  s.line(3, 16, 7, 12, STEEL[1]).line(8, 12, 12, 16, STEEL[1]).rect(7, 11, 2, 1, STEEL[1]);
  s.part((p) => {
    p.poly([[3, 16], [13, 16], [12, 27], [4, 27]], R.blue[2]);
    p.shadeShape(R.blue[2], R.blue, { depth: 1, highlight: 1 });
    p.rect(3, 16, 10, 2, STEEL[3]).rect(4, 18, 8, 1, WATER[3]);
    p.rect(5, 20, 1, 5, R.blue[3]);
  }, R.blue);
  // Holz (hinten)
  s.part((p) => {
    p.rect(24, 20, 20, 4, WAL[2]).rect(24, 20, 20, 1, WAL[3]);
    p.rect(30, 17, 10, 3, WAL[1]).rect(30, 17, 10, 1, WAL[2]);
    p.rect(42, 20, 2, 4, BIRCH[3]).set(42, 21, BIRCH[1]).rect(38, 17, 2, 3, BIRCH[3]);
  }, WAL);
  // Flammen
  const lean = [0, -1, 1][f];
  if (stufe === 3) flamme(s, 34, 20, 16, 16, lean);
  else if (stufe === 2) flamme(s, 34, 20, 10, 12, lean);
  else if (stufe === 1) flamme(s, 34, 20, 6, 8, lean);
  else {
    s.rect(31, 18, 2, 2, CHAR[2]).rect(35, 18, 2, 2, CHAR[3]).set(33, 19, R.fire[0]);
    s.rect(32, 13, 2, 2, STEEL[3]).rect(36, 9, 2, 2, STEEL[3]).set(34, 11, STEEL[4]);
  }
  // Steine (vorn)
  for (const [sx, sy, w, h, dark] of [[20, 22, 6, 6, 0], [27, 24, 7, 4, 1], [35, 24, 7, 4, 0], [42, 22, 6, 6, 1]]) {
    const ramp = dark ? dk(STONE) : STONE;
    s.part((p) => { shadeOval(p, sx, sy, w, h, ramp); p.set(sx + 1, sy + 1, ramp[4]); }, STONE);
  }
  return s;
}

// ------------------------------------------------------------------ Baum 40×76
function krone(s, dx) {
  const G = GREEN;
  const blobs = [[40, 58, 19], [20, 52, 15], [60, 52, 15], [12, 44, 10], [68, 44, 10],
    [26, 36, 16], [54, 36, 16], [40, 28, 18], [30, 16, 11], [50, 16, 11], [40, 12, 9]];
  for (const [bx, by, r] of blobs) s.ellipse(bx + dx, by, r, r * 0.92, G[1]);
  for (const [bx, by, r] of blobs) s.ellipse(bx + dx - r * 0.12, by - r * 0.16, r * 0.82, r * 0.76, G[2]);
  for (const [bx, by, r] of blobs) s.ellipse(bx + dx - r * 0.34, by - r * 0.42, r * 0.42, r * 0.36, G[3]);
  for (const [bx, by, r] of blobs) if (r > 12) s.rect(Math.round(bx + dx - r * 0.45), Math.round(by - r * 0.6), 2, 1, G[4]);
  // Unterseite etwas dunkler, Blattpunkte
  for (let x = 0; x < s.w; x++) for (let y = s.h - 1; y >= 0; y--) if (s.get(x, y) === G[1] || s.get(x, y) === G[2]) {
    if (y > 40) { s.set(x, y, G[0]); if (s.get(x, y - 1) === G[2]) s.set(x, y - 1, G[1]); }
    break;
  }
  for (const [px, py] of [[52, 24], [60, 44], [24, 30], [44, 50], [32, 62]]) s.rect(px + dx, py, 2, 2, G[3]);
}
function stamm(s, dx = 0) {
  s.part((p) => {
    p.poly([[34 + dx, 70], [46 + dx, 70], [46 + dx, 146], [50 + dx, 152], [30 + dx, 152], [34 + dx, 146]], TRUNK[2]);
    p.shadeShape(TRUNK[2], TRUNK, { depth: 2, highlight: 1 });
    for (const [bx, by] of [[38, 96], [42, 110], [37, 124], [41, 136]]) p.rect(bx + dx, by, 1, 6, TRUNK[1]);
    p.poly([[36 + dx, 92], [24 + dx, 86], [22 + dx, 89], [34 + dx, 97]], TRUNK[2]);
    p.rect(24 + dx, 87, 8, 1, TRUNK[3]);
  }, TRUNK);
}
function baum(sway = 0) {
  const margin = sway === 0 ? 0 : 1;
  const s = new Sprite(2 * (40 + 2 * margin), 152);
  const dx = 2 * margin;
  stamm(s, dx);
  const c = new Sprite(s.w, s.h);
  krone(c, dx + 2 * sway);
  s.blit(c);
  return s;
}
function kaetzchen(s, x, y) {                    // Körper bei (x, y) 12×8, Kopf rechts oben (HD)
  const O = R.orange;
  s.part((p) => {
    p.rect(x - 3, y - 6, 3, 2, O[2]).rect(x - 3, y - 4, 2, 6, O[2]);        // Schwanz
    oval(p, x, y, 13, 9, O[2]);                                              // Körper
    p.shadeShape(O[2], O, { depth: 1, highlight: 1 });
    p.rect(x + 3, y + 1, 1, 4, O[1]).rect(x + 6, y + 1, 1, 4, O[1]);           // Streifen
    p.rect(x + 2, y + 7, 3, 2, O[4]).rect(x + 8, y + 7, 3, 2, O[4]);           // Pfoten
  }, O);
  s.part((p) => {
    p.poly([[x + 7, y - 6], [x + 9, y - 11], [x + 11, y - 6]], O[2]);
    p.poly([[x + 14, y - 6], [x + 16, y - 11], [x + 18, y - 6]], O[2]);
    oval(p, x + 7, y - 8, 12, 10, O[2]);
    p.shadeShape(O[2], O, { depth: 1, highlight: 1 });
    p.set(x + 9, y - 9, PINK[2]).set(x + 16, y - 9, PINK[2]);
    p.eye(x + 9, y - 5, { w: 2, h: 2 }).eye(x + 14, y - 5, { w: 2, h: 2 });
    p.set(x + 12, y - 3, PINK[1]).set(x + 8, y - 2, 'cheek').set(x + 17, y - 2, 'cheek');
    p.rect(x + 10, y - 1, 5, 1, O[4]);
  }, O);
}
const KATZE_POS = (k) => [2 * (4 - Math.round(k * 8)), 2 * (39 + Math.round(k * 30))];
function katzenAuflage(k) {                      // Frame 46×76 logisch, Baum-Anker bei (12, 152)
  const s = new Sprite(92, 152);
  const [kx, ky] = KATZE_POS(k);
  kaetzchen(s, kx + 12 - 2, ky - 2);
  return s;
}

// ------------------------------------------------------------------ Laterne 10×30 (+1 oben), Bank, Blumen
function laterne(an = true) {
  const { s, oy } = canvas(10, 30, { top: 1 });
  s.part((p) => {
    p.rect(8, oy + 16, 4, 40, STEEL[1]).rect(8, oy + 16, 1, 40, STEEL[2]);
    p.poly([[5, oy + 60], [15, oy + 60], [13, oy + 55], [7, oy + 55]], STEEL[1]);
    p.rect(6, oy + 55, 8, 1, STEEL[2]);
    p.rect(6, oy + 15, 8, 3, STEEL[1]).rect(6, oy + 15, 8, 1, STEEL[2]);
  }, STEEL);
  s.part((p) => {
    p.rect(3, oy + 3, 14, 12, STEEL[1]);
    const g = an ? R.lamp : GLASS;
    p.rect(4, oy + 4, 5, 10, g[2]).rect(11, oy + 4, 5, 10, g[2]);
    p.rect(4, oy + 4, 2, 4, g[4]).rect(11, oy + 4, 2, 4, g[an ? 3 : 4]);
    if (an) p.rect(6, oy + 8, 2, 4, g[3]).rect(13, oy + 9, 2, 4, g[3]).set(5, oy + 5, 'white');
    p.poly([[2, oy + 3], [18, oy + 3], [13, oy - 1], [7, oy - 1]], STEEL[2]);
    p.rect(3, oy + 2, 14, 1, STEEL[1]).rect(7, oy - 1, 5, 1, STEEL[3]);
  }, STEEL);
  s.part((p) => p.rect(9, 0, 2, 2, STEEL[2]).set(9, 0, STEEL[3]), STEEL);
  return s;
}
function bank() {
  const s = hd(26, 10);
  for (const lx of [6, 42]) s.part((p) => p.rect(lx, 5, 4, 15, STEEL[1]).rect(lx, 5, 1, 15, STEEL[2]).rect(lx - 1, 18, 6, 2, STEEL[1]), STEEL);
  s.box(0, 0, 52, 6, GREEN, { r: 1 });
  s.rect(2, 1, 48, 1, GREEN[3]).rect(2, 3, 48, 1, GREEN[1]);
  s.box(0, 8, 52, 6, GREEN, { r: 1 });
  s.rect(2, 9, 48, 1, GREEN[3]).rect(2, 11, 48, 1, GREEN[1]);
  return s;
}
function bluete(s, cx, cy, ramp, mitte) {          // Blüte 6×6, Mitte (cx, cy) oben links der 2×2-Mitte
  s.part((p) => {
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) p.rect(cx + dx, cy + dy, 2, 2, ramp[2]);
    p.set(cx - 2, cy - 1, ramp[3]).set(cx - 1, cy - 2, ramp[3]);
    p.rect(cx, cy, 2, 2, mitte).set(cx, cy, 'white');
  }, ramp);
}
function blumenkasten(gegossen = false) {
  const { s, oy } = canvas(16, 10, { top: 1 });
  const up = gegossen ? 2 : 0;
  const LEAF = R.leaf;
  for (const [sx, top] of [[7, 6], [17, 4], [25, 6]]) {
    s.rect(sx, oy + top - up, 1, 10 - top + up + 2, LEAF[2]);
    s.rect(sx - 2, oy + 12 - up, 2, 1, LEAF[3]).rect(sx + 1, oy + 10 - up, 2, 1, LEAF[3]);
  }
  bluete(s, 6, oy + 3 - up, PINK, YEL[2]);
  bluete(s, 16, oy + 1 - up, YEL, R.orange[2]);
  bluete(s, 24, oy + 3 - up, RED, YEL[2]);
  s.rect(2, oy + 9, 28, 2, R.soil[2]).rect(4, oy + 9, 3, 1, R.soil[3]).rect(20, oy + 9, 3, 1, R.soil[3]);
  s.box(0, oy + 10, 32, 10, WOOD);
  s.rect(1, oy + 11, 30, 1, WOOD[3]).rect(16, oy + 12, 1, 6, WOOD[1]);
  if (gegossen) for (const [wx, wy] of [[10, oy + 6], [20, oy + 4], [13, oy + 1]]) s.rect(wx, wy, 2, 3, WATER[2]).set(wx, wy, WATER[4]);
  return s;
}

// ------------------------------------------------------------------ Dinge, Hand-Dinge
function ballDing(hop = 0) {
  const { s, oy } = canvas(8, 8, { top: hop ? 4 : 0 });
  ball(s, 0, oy - 2 * hop, 16);
  return s;
}
function teddyDing() { const s = hd(10, 12); teddy(s, 2, 6, true); return s; }
/** Hand-Ding 10×10 logisch, Griff (Pivot) = Handpunkt bei (8, 14). */
const ITEMS = {
  apfel: (s) => apple(s, 6, 9),
  brot: (s) => loaf(s, 3, 9, 13, 8),
  lolli: (s) => lolli(s, 5, 3),
  ball: (s) => ball(s, 4, 7, 10),
  teddy: (s) => teddy(s, 3, 3, false),
  brezel: (s) => brezel(s, 1, 6),
  broetchen: (s) => broetchen(s, 2, 6),
  kuchen: (s) => kuchen(s, 2, 5),
  tee: (s) => {
    s.part((p) => {
      p.rect(12, 9, 3, 4, R.porcelain[2]).rect(12, 10, 1, 2, null);
      p.rrect(4, 8, 9, 8, R.porcelain[2], 1);
      p.shadeShape(R.porcelain[2], R.porcelain, { depth: 1, highlight: 1 });
      p.rect(5, 8, 7, 2, WOOD[2]).rect(5, 8, 3, 1, WOOD[3]);
    }, R.porcelain);
    s.rect(6, 4, 1, 2, R.cream[2]).set(7, 3, R.cream[2]).rect(9, 2, 1, 2, R.cream[2]).set(10, 1, R.cream[2]);
  },
};

// ------------------------------------------------------------------ Kleidung (charLayers)
const RUMPF = { b6x3: [6, 3], b6x4: [6, 4], b7x5: [7, 5], b8x7: [8, 7], b8x8: [8, 8] };
function schuerze(bw, bh) {
  const s = new Sprite(2 * bw, 2 * bh), W = 2 * bw, H = 2 * bh;
  s.part((p) => {
    p.rect(3, 4, W - 6, H - 4, PAPER[3]);
    p.rect(3, 4, W - 6, 1, PAPER[4]);
    if (H > 10) p.rect(4, H - 2, W - 8, 1, PAPER[2]);
    if (H >= 12) p.rect(W / 2 - 2, Math.min(H - 5, 8), 4, 3, PAPER[2]).rect(W / 2 - 2, Math.min(H - 5, 8), 4, 1, PAPER[1]);
  }, PAPER[1]);
  s.rect(3, 1, 2, 3, PAPER[2]).rect(W - 5, 1, 2, 3, PAPER[2]);
  s.rect(2, 4, 1, H - 4, PAPER[1]).rect(W - 3, 4, 1, H - 4, PAPER[1]);
  return s;
}
function helm(hw) {                              // Frame (hw+4)×6 logisch, Kopf ab x = 4, Pivot (4 + hw, 6) = Kopfmitte
  const s = new Sprite(2 * (hw + 4), 12), W = s.w;
  s.part((p) => {
    p.ellipse(W / 2 - 0.5, 9, W / 2 - 3.75, 8.75, RED[2]);       // Kuppel
    p.rect(0, 8, W, 4, null);
    p.rect(2, 7, W - 3, 2, RED[2]);                              // Krempe, vorn (rechts) Schirm
    p.rect(2, 9, 3, 2, RED[2]);                                  // Nackenschutz hinten (links)
    p.shadeShape(RED[2], RED, { depth: 1, highlight: 1 });
    p.line(W / 2 - 1, 1, W / 2 - 1, 6, RED[3]);                  // Kamm
    p.rect(7, 3, 2, 1, RED[4]).set(6, 4, RED[4]);
    p.rect(W / 2 + 2, 3, 3, 3, YEL[2]).set(W / 2 + 2, 3, YEL[4]).set(W / 2 + 4, 5, YEL[1]);
  }, RED);
  return s;
}

// ------------------------------------------------------------------ Partikel, Symbole
function mehl(n) { const s = new Sprite(n ? 6 : 2, 2); s.rect(0, 0, 2, 2, R.cream[3]).set(0, 0, 'glint'); if (n) s.rect(4, 0, 2, 2, R.cream[2]); return s; }
function wasser(n) { const s = new Sprite(2, n ? 6 : 4); const y = n ? 2 : 0; s.rect(0, y, 2, 4, WATER[2]).set(0, y, WATER[3]).set(1, y + 3, WATER[1]); if (n) s.rect(0, 0, 2, 1, 'glint'); return s; }
function muenze(n) {
  const s = new Sprite(6, 6), w = [6, 4, 2][n];
  s.part((p) => {
    if (n === 2) p.rect(2, 0, 2, 6, GOLD[2]).rect(2, 0, 1, 6, GOLD[3]);
    else { oval(p, (6 - w) / 2, 0, w, 6, GOLD[2]); p.set((6 - w) / 2 + 1, 1, GOLD[4]); if (n === 0) p.rect(2, 2, 2, 2, GOLD[3]).set(3, 3, GOLD[1]); }
  }, null);
  if (n === 0) { s.set(0, 0, null); }
  return s;
}
function ortSymbol() {
  const s = new Sprite(14, 14);
  s.ascii([
    '..............',
    '.rrwwrrwwrrww.',
    '.rrwwrrwwrrww.',
    '.rrwwrrwwrrww.',
    '..r.w.r.w.r.w.',
    '..bbbbbbbbbb..',
    '..bggggggggb..',
    '..bgGggggggb..',
    '..bggggggggb..',
    '..bbbbbddbbb..',
    '..bLbbbddbbb..',
    '..bbbbbddbbb..',
    '..bbbbbddbbb..',
    '..............',
  ], { r: RED[2], w: R.cream[3], b: WOOD[2], g: GLASS[2], G: 'glint', d: WAL[1], L: WOOD[3] });
  s.outline(R.wood[0]);
  return s;
}

// ------------------------------------------------------------------ Blatt bauen
const sheet = new SheetBuilder('stadt');
const groups = {};
// SheetBuilder.add lehnt Doppelpunkte ab, Plan 04 §2.3 verlangt sie aber (Typname samt Präfix, 'stadt:kasse').
// Deshalb hier dieselben Prüfungen mit erlaubtem ':' und dann direkt in sheet.items.
const NAME_OK = /^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/;
function add(group, name, sprite, { tag = null, pivot = null, duration = 100, logical = null } = {}) {
  if (!NAME_OK.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
  if (sheet.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
  if (logical && (sprite.w !== 2 * logical[0] || sprite.h !== 2 * logical[1])) throw new Error(`Frame "${name}": ${sprite.w}×${sprite.h} statt 2× ${logical}`);
  if (!logical && !pivot && !/^(ui|icon|p)\./.test(name)) throw new Error(`Frame "${name}": weder logical noch pivot`);
  const last = sheet.items[sheet.items.length - 1];
  if (tag && sheet.items.some((i) => i.tag === tag) && (!last || last.tag !== tag)) throw new Error(`Tag "${tag}" nicht zusammenhängend`);
  for (const p of sprite.px) if (p && p.length !== 7) throw new Error(`Frame "${name}": Farbe ${p} nicht deckend`);
  sheet.items.push({ name, sprite, tag, pivot, duration });
  (groups[group] = groups[group] || []).push(sprite);
}
const tag = (name, d) => ({ tag: name, duration: d });

// Laden
add('laden', T('ladenregal'), ladenregal(), { logical: [22, 30] });
for (let i = 0; i < 5; i++) for (let n = 0; n < 2; n++) add('laden', T(`ladenregal.ware${i}.${n}`), ladenregal(i, 2 * (n + 1)), { ...tag(T(`ladenregal.ware${i}`), 80), logical: [22, 30] });
for (const nacht of [false, true]) for (const offen of [false, true]) {
  add('laden', T('kasse') + (offen ? '.offen' : '') + (nacht ? '.nacht' : ''), kasse({ offen, nacht }), { logical: [26, 18] });
}
for (let i = 0; i < 4; i++) for (let n = 0; n < 2; n++) add('laden', T(`kunde.v${i}.${n}`), kunde(i, n), { ...tag(T(`kunde.v${i}`), 500), pivot: { x: 10, y: 40 } });
add('laden', T('einkaufswagen'), einkaufswagen(0), { logical: [14, 14] });
for (let n = 0; n < 2; n++) add('laden', T(`einkaufswagen.faehrt.${n}`), einkaufswagen(n, true), { ...tag(T('einkaufswagen.faehrt'), 125), logical: [14, 14] });
[0, 1, 0, -1].forEach((sh, n) => {
  const s = new Sprite(32, 28);
  s.blit(einkaufswagen(n % 2, true), 2 + 2 * sh, 0);
  add('laden', T(`einkaufswagen.ruckelt.${n}`), s, { ...tag(T('einkaufswagen.ruckelt'), 60), pivot: { x: 2, y: 28 } });
});
// Bäckerei
const top = (h, t) => ({ pivot: { x: 0, y: 2 * (h + t) } });
KNET_FORM.forEach((f, i) => add('baeckerei', T(`knettisch.${f}`), knettisch(i), top(12, 4)));
KNET_FORM.forEach((f, i) => { for (let n = 0; n < 2; n++) add('baeckerei', T(`knettisch.${f}.wabbelt.${n}`), knettisch(i, n + 1), { ...top(12, 4), ...tag(T(`knettisch.${f}.wabbelt`), 70) }); });
add('baeckerei', T('backofen'), backofen(), top(30, 4));
for (let n = 0; n < 2; n++) add('baeckerei', T(`backofen.heiss.${n}`), backofen({ heiss: true, flacker: n }), { ...top(30, 4), ...tag(T('backofen.heiss'), 500) });
GEBAECK_NAME.forEach((g, i) => { for (let n = 0; n < 2; n++) add('baeckerei', T(`backofen.an.${g}.${n}`), backofen({ heiss: true, flacker: n, gebaeck: i }), { ...top(30, 4), ...tag(T(`backofen.an.${g}`), 500) }); });
for (const nacht of [false, true]) {
  const nt = nacht ? '.nacht' : '';
  add('baeckerei', T('vitrine') + nt, vitrine({ nacht }), top(18, 2));
  for (let f = 0; f < 3; f++) for (let n = 0; n < 2; n++) add('baeckerei', T(`vitrine.form${f}.${n}`) + nt, vitrine({ nacht, hop: f, lift: 2 * (n + 1) }), top(18, 2));
}
for (const klirrt of [false, true]) {
  const k = klirrt ? '.klirrt' : '';
  add('baeckerei', T('cafetisch') + k, cafetisch({ klirrt }), top(12, 3));
  add('baeckerei', T('cafetisch.kuchen') + k, cafetisch({ klirrt, essen: 2 }), top(12, 3));
  add('baeckerei', T('cafetisch.broetchen') + k, cafetisch({ klirrt, essen: 1 }), top(12, 3));
}
// Praxis
add('praxis', T('liege'), liege(), top(14, 8));
add('praxis', T('liege.pflaster'), liege({ pflaster: true }), top(14, 8));
UNTERS.forEach((u, i) => {
  if (i < 4) for (const pf of [false, true]) add('praxis', T(`liege.${u}`) + (pf ? '.pflaster' : ''), liege({ schritt: i, pflaster: pf }), top(14, 8));
  else add('praxis', T(`liege.${u}`), liege({ schritt: 4 }), top(14, 8));
});
add('praxis', T('liege.belegt'), liege({ belegt: true }), top(14, 8));
UNTERS.forEach((u, i) => add('praxis', T(`liege.belegt.${u}`), liege({ belegt: true, schritt: i }), top(14, 8)));
[['links2', -2], ['links1', -1], ['', 0], ['rechts1', 1], ['rechts2', 2]].forEach(([n, k]) => add('praxis', T('waage') + (n ? '.' + n : ''), waage(k), top(10, 2)));
// Feuerwache
add('feuer', T('feuerwehrauto'), feuerwehrauto(), { logical: [44, 30] });
add('feuer', T('feuerwehrauto.nacht'), feuerwehrauto({ nacht: true }), { logical: [44, 30] });
for (const nacht of [false, true]) {
  const st = 'feuerwehrauto.blau' + (nacht ? '.nacht' : '');
  for (let n = 0; n < 4; n++) add('feuer', T(`${st}.${n}`), feuerwehrauto({ nacht, blau: n < 2, t: n % 2 }), { ...tag(T(st), 125), logical: [44, 30] });
}
for (let n = 1; n <= 3; n++) add('feuer', T(`feuerwehrauto.leiter.${n}`), leiter([6, 12, 17][n - 1]), { pivot: { x: 0, y: 112 } });
add('feuer', T('feuerwehrauto.strahl'), strahl(), { pivot: { x: 0, y: 60 } });
add('feuer', T('feuerwehrauto.regenbogen'), regenbogen(), { pivot: { x: 0, y: 60 } });
add('feuer', T('rutschstange'), rutschstange(), { logical: [10, 72] });
for (let n = 0; n < 4; n++) add('feuer', T(`rutschstange.glanz.${n}`), rutschstange(n), { ...tag(T('rutschstange.glanz'), 300), logical: [10, 72] });
// Platz
add('platz', T('lagerfeuer'), lagerfeuer(3, 0), { logical: [24, 14] });
[['brennt', 3], ['mittel', 2], ['klein', 1]].forEach(([st, k]) => { for (let f = 0; f < 3; f++) add('platz', T(`lagerfeuer.${st}.${f}`), lagerfeuer(k, f), { ...tag(T(`lagerfeuer.${st}`), 333), logical: [24, 14] }); });
add('platz', T('lagerfeuer.aus'), lagerfeuer(0), { logical: [24, 14] });
add('baum', T('baum'), baum(0), { logical: [40, 76] });
for (const [n, sw] of [[0, -1], [1, 1]]) add('baum', T(`baum.wiegt.${n}`), baum(sw), { ...tag(T('baum.wiegt'), 1200), pivot: { x: 2, y: 152 } });
{ const s = baum(0); const [kx, ky] = KATZE_POS(0); kaetzchen(s, kx - 2, ky - 2); add('baum', T('baum.katze'), s, { logical: [40, 76] }); }
add('baum', T('baum.kaetzchen'), katzenAuflage(0), { pivot: { x: 12, y: 152 } });
for (let n = 0; n < 4; n++) add('baum', T(`baum.rettung.${n}`), katzenAuflage((n + 0.5) / 4), { ...tag(T('baum.rettung'), 400), pivot: { x: 12, y: 152 } });
add('platz', T('laterne'), laterne(true), top(30, 1));
add('platz', T('laterne.aus'), laterne(false), top(30, 1));
add('platz', T('bank'), bank(), { logical: [26, 10] });
add('platz', T('blumenkasten'), blumenkasten(false), top(10, 1));
add('platz', T('blumenkasten.gegossen'), blumenkasten(true), top(10, 1));
add('platz', T('ball_ding'), ballDing(0), { logical: [8, 8] });
for (let n = 0; n < 4; n++) add('platz', T(`ball_ding.huepft.${n}`), ballDing(n + 1), { ...top(8, 4), ...tag(T('ball_ding.huepft'), 80) });
add('platz', T('teddy_ding'), teddyDing(), { logical: [10, 12] });
// Hand-Dinge, Kleidung, Partikel, Symbole
for (const [n, fn] of Object.entries(ITEMS)) { const s = new Sprite(20, 20); fn(s); add('klein', `item.${T(n)}`, s, { pivot: { x: 8, y: 14 } }); }
for (const [b, [bw, bh]] of Object.entries(RUMPF)) add('klein', `fig.rumpf.${b}.${T('schuerze')}`, schuerze(bw, bh), { pivot: { x: 0, y: 0 } });
for (const [k, hw] of [['k8', 8], ['k9', 9], ['k10', 10]]) add('klein', `fig.kopf.${k}.${T('helm')}`, helm(hw), { pivot: { x: 4 + hw, y: 6 } });   // Pivot = Kopfmitte oben (hx + hw/2, headTop), Konvention der Kopfteile, die der Kern setzt (plan/04 §6.2, hd-int)
for (let n = 0; n < 2; n++) add('klein', `p.${T('mehl')}.${n}`, mehl(n), { pivot: { x: 0, y: 0 } });
for (let n = 0; n < 2; n++) add('klein', `p.${T('wasser')}.${n}`, wasser(n), { pivot: { x: 0, y: n ? 2 : 0 } });
for (let n = 0; n < 3; n++) add('klein', `p.${T('muenze')}.${n}`, muenze(n), { ...tag(`p.${T('muenze')}`, 90), pivot: { x: 2, y: 2 } });
add('klein', 'ui.ort.stadt', ortSymbol());

const out = sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  for (const [g, list] of Object.entries(groups)) {
    const f = contactSheet(join(dir, `stadt-${g}.png`), list, { scale: g === 'klein' ? 5 : 3, cols: g === 'baum' ? 4 : 6, night: true });
    console.log(`Vorschau: ${f}`);
  }
}
export default out;
