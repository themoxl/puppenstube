// HD-Grafik „Traumreisen“, Blatt szenen: Kacheln und Hauptfiguren der sieben Vollbild-Traumszenen
// (UI-Modus traeume:traum, modus.draw → szene()). Start: node src/packs/67-traeume/art-src/szenen.mjs [--vorschau]
//
// Kacheln (Kulisse, ohne Umriss, waagerecht kachelbar; Spiel: SPR-Tabelle, A.sprite(n(k), w, h, fn)):
// traeume:szene.<k>  ← spr*(), k = s_fern 160×44, s_mitte 200×60, s_nah 140×30 (Wolkenschloss),
//                      m_fern 160×40, m_mitte 128×48, m_nah 96×30 (Meer), e_bogen 150×64, e_huegel 160×40,
//                      e_nah 96×16 (Einhorn), b_felder 160×34, b_mitte 200×50 (Ballons), z_kugeln 180×60,
//                      z_lollis 140×46, z_nah 96×14 (Süßes), w_insel 120×28, w_wellen 64×3, w_nah 96×12 (Wal),
//                      t_baeume 160×44, t_zaun 64×14, t_nah 96×12 (Tiere). Größe = 2× der SPR-Größe, Anker oben links
//                      wie spr.draw(x, y) (Pivot {0,0}).
// Figuren (mit Umriss; Pivot = der Punkt, den der Code übergibt):
// traeume:szene.schloss              ← schloss(cx, by): Wolke, Türme, Dächer, Fenster, Tor, Fahnenstangen; Pivot (cx, by)
// traeume:szene.fahne.<gelb|rosa|mint>.<0|1> + Tag ← Fahnen in schloss(), f = ⌊1.5t⌋%2; Pivot = Stangenspitze
//                                       (cx−36 | cx+36 | cx, by−82 | by−82 | by−92) + 1 px rechts
// traeume:szene.blase                ← blase(bx, by) Ring (die 25-%-Füllung bleibt Code); Pivot (bx, by)
// traeume:szene.fisch.<orange|rosa|gelb|lila>.<0|1> ← fisch(x, y, col, t, i), f = ⌊3t+i⌋%2 (Schwanz); Pivot (x, y)
// traeume:szene.einhorn.<0|1>        ← einhorn(x, y), f = ⌊3t⌋%2 (Beine, Schweif); Pivot (x, y)
// traeume:szene.ballons              ← ballons(hx, hy) fünf Ballons mit Schnüren; Pivot (hx, hy)
// traeume:szene.vogel.<0|1>          ← vogel(x, y, f); Pivot (x, y)
// traeume:szene.cupcake              ← cupcake(cx, gy); Pivot (cx, gy)
// traeume:szene.gummi.<gruen|orange|lila> ← gummi(x, y, col); Pivot (x, y) (oben links)
// traeume:szene.wal.<0|1>            ← wal(x, y), sw = ⌊2t⌋%2 (Schwanzflosse); Pivot (x, y)
// traeume:szene.fontaene.<0|1|2>     ← Fontäne in wal(), f = ⌊1.5t⌋%3; Pivot (x+44, y+1)
// traeume:szene.giraffe.<0|1>        ← giraffe(x, y), f = ⌊2.5t⌋%2; Pivot (x, y)
// traeume:szene.elefant.<0|1>        ← elefant(x, y), f = ⌊2.5t⌋%2 (Beine, Rüssel); Pivot (x, y)
// traeume:szene.pinguin              ← pinguin(x, y) (Watscheln = Code-Versatz); Pivot (x, y)
// traeume:szene.hase                 ← hase(x, y) (Hüpfen = Code-Versatz); Pivot (x, y)
// Bleibt Code (Plan 04 §1/§5.7): Himmelsbänder baender(), Boden-/Sand-/Karamellflächen, Funkeln funkeln()/stern(),
// Luftblasen und springender Fisch, Regenbogen-Sternchen, Funkeldusche des Elefanten (p.traeume:sternchen passt),
// Überblenden; der Träumer traeumer() hängt am Aussehen der Figur (Kopf aus dem Kern, Rumpf R2).
import { Sprite, RAMPS as R } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { WOLKE, ROSA, MINT, RB, addFrame, weich, stern } from './_gemeinsam.mjs';

const WEISS = R.cream[3], WD = R.lavender[3], FB = R.lavender[4], FBD = R.lavender[3];
const LILA = [R.lilac[0], R.lilac[2], R.lilac[3], R.lilac[4], '#ffffff'];
const PORZ = R.porcelain;                       // Einhorn (Grundton [3] = Spiel-Weiß)
const SEEGRAS = R.green, SEEGRAS_D = R.leaf;

/** Teil mit Volumen: fn zeichnet im Grundton base, dann Schattierung und farbiger Umriss. */
function teil(s, fn, ramp, { base = ramp[2], depth = 2, umriss = ramp[0], schatten = null } = {}) {
  s.part((p) => { fn(p, base); p.shadeShape(base, ramp, { depth, highlight: 1 }); }, umriss, schatten ? { shadow: schatten } : {});
  return s;
}
/** Kulissen-Teil: wie teil, aber ohne Umriss. */
const kulisse = (s, fn, ramp, o = {}) => teil(s, fn, ramp, { ...o, umriss: null });

// ------------------------------------------------------------------ Kacheln

function kachel(w, h, fn) { const s = new Sprite(2 * w, 2 * h); fn(s); return s; }
const dachPoly = (p, cx, top, half, col) =>          // Spiel: dach(cx, top, half) – Dreieck, unten 2·half+1 breit
  p.poly([[2 * (cx - half) - 1, 2 * (top + 2 * half + 2)], [2 * (cx + half + 1) + 1, 2 * (top + 2 * half + 2)], [2 * cx + 1, 2 * top - 2]], col);

function turm(s, x, y, w, h, ramp, roofX, roofTop, roofHalf, roofRamp, fx, fy) {
  teil(s, (p, b) => p.rect(2 * x, 2 * y, 2 * w, 2 * h, b), ramp, { umriss: ramp[1] });
  teil(s, (p, b) => dachPoly(p, roofX, roofTop, roofHalf, b), roofRamp, { umriss: roofRamp[1] });
  s.rect(2 * fx, 2 * fy, 2, 4, R.yellow[2]).set(2 * fx, 2 * fy, R.yellow[4]);
}

function koralle(s, x, y, col) {
  const L = (v) => 2 * v;
  s.thickLine(L(x) + 2, L(y - 17), L(x) + 2, L(y) - 1, 2.2, col);
  s.thickLine(L(x - 4), L(y - 12), L(x - 4), L(y - 5), 2, col).thickLine(L(x - 4), L(y - 5), L(x) + 1, L(y - 5), 1.5, col);
  s.thickLine(L(x + 6), L(y - 14), L(x + 6), L(y - 7), 2, col).thickLine(L(x + 6), L(y - 7), L(x + 2), L(y - 7), 1.5, col);
}
function seegras(s, x, y, n, step, ramp, phase) {
  for (let k = 0; k < n; k++) {
    const xx = 2 * (x + ((k + phase) % 2) * (step > 6 ? 1 : 2)), yy = 2 * (y - (k + 1) * step);
    s.rrect(xx, yy, 6, 2 * step + 1, ramp[2], 2).rect(xx, yy + 1, 2, 2 * step - 2, ramp[3]).rect(xx + 5, yy + 1, 1, 2 * step - 2, ramp[1]);
  }
}
function huegel(s, x, base, w, ramp) {
  s.ellipse(2 * x + w, 2 * base + 4, w, 40, ramp[2]);
  // Lichtkante oben
  for (let xx = 2 * x; xx < 2 * (x + w); xx++) for (let yy = 0; yy < s.h; yy++) if (s.get(xx, yy) !== null) { s.set(xx, yy, ramp[3]); s.set(xx, yy + 1, ramp[3]); break; }
}
function blume(s, x, y, col) {           // Spiel: blume(x, y, col) – Kreuz + Stiel
  const X = 2 * x, Y = 2 * y;
  s.rect(X, Y + 3, 2, 6, R.grass[1]);
  s.rect(X - 2, Y, 6, 2, col).rect(X, Y - 2, 2, 6, col).rect(X, Y, 2, 2, R.yellow[2]);
}
function baum(s, x, base, col) {
  const X = 2 * x, B = 2 * base;
  s.rect(X + 10, B - 16, 6, 16, R.birch[2]).rect(X + 14, B - 16, 2, 16, R.birch[1]);
  s.ellipse(X + 13, B - 28, 13, 11, col[2]).ellipse(X + 13, B - 38, 9, 6, col[2]);
  s.shadeShape(col[2], col, { depth: 2, highlight: 1 });
}
function kugel(s, x, base, w, ramp) {    // Eiskugel-Hügel
  const X = 2 * x, B = 2 * base, W = 2 * w;
  kulisse(s, (p, b) => {
    p.ellipse(X + W / 2, B - 16, W / 2 - 1, 16, b).rect(X, B - 16, W, 16, b);
    p.rrect(X + 10, B - 2, 4, 6, b, 1).rrect(X + W - 18, B - 2, 4, 4, b, 1);
  }, ramp);
  s.rect(X + 8, B - 22, 6, 2, '#ffffff');
  for (const [dx, dy, c] of [[20, -12, R.red[2]], [W - 16, -18, R.blue[2]], [28, -26, R.green[2]], [W / 2 + 6, -10, R.yellow[2]]]) s.rect(X + dx, B + dy, 3, 2, c);
}
function lolli(s, x, y, ramp) {
  const X = 2 * x, Y = 2 * y;
  s.rect(X, Y + 18, 2, 44, R.cream[3]).rect(X + 1, Y + 18, 1, 44, R.cream[1]);
  kulisse(s, (p, b) => p.circle(X + 1, Y + 8, 8.5, b), ramp);
  s.thickLine(X - 3, Y + 6, X + 3, Y + 10, 0.8, ramp[4]).set(X - 3, Y + 3, '#ffffff').set(X - 2, Y + 3, '#ffffff');
}
function bonbon(s, x, y, ramp, hell) {
  const X = 2 * x, Y = 2 * y;
  s.poly([[X - 5, Y + 1], [X + 1, Y + 4], [X - 5, Y + 9]], hell);
  s.poly([[X + 17, Y + 1], [X + 11, Y + 4], [X + 17, Y + 9]], hell);
  s.rrect(X, Y, 12, 8, ramp[2], 3).rect(X + 3, Y + 1, 4, 1, ramp[4]).rect(X + 2, Y + 6, 8, 1, ramp[1]);
}

const KACHELN = {
  s_fern: [160, 44, (s) => { weich(s, 6, 24, 44, FB, FBD); weich(s, 60, 12, 56, FB, FBD); weich(s, 122, 28, 32, FB, FBD); }],
  s_mitte: [200, 60, (s) => {
    turm(s, 34, 20, 10, 20, ROSA, 39, 8, 6, LILA, 38, 26);
    turm(s, 142, 12, 10, 18, MINT, 147, 0, 6, R.pink, 146, 17);
    weich(s, 18, 40, 46, WEISS, WD, '#ffffff'); weich(s, 122, 30, 54, WEISS, WD, '#ffffff');
  }],
  s_nah: [140, 30, (s) => { weich(s, 0, 14, 64, WEISS, WD, '#ffffff'); weich(s, 76, 8, 56, WEISS, WD, '#ffffff'); }],
  m_fern: [160, 40, (s) => {
    koralle(s, 20, 38, R.pink[3]); koralle(s, 70, 38, R.orange[4]); koralle(s, 120, 38, R.blue[4]);
    s.rect(0, 72, 320, 8, R.glass[3]).rect(0, 72, 320, 1, R.glass[4]);
  }],
  m_mitte: [128, 48, (s) => {
    seegras(s, 8, 46, 6, 7, SEEGRAS, 0); seegras(s, 96, 46, 6, 6, SEEGRAS, 1);
    kulisse(s, (p, b) => p.rrect(100, 72, 52, 20, b, 4).rrect(108, 64, 36, 10, b, 3), R.hairGrey, { base: R.hairGrey[2] });
    s.rect(112, 66, 12, 2, R.hairGrey[4]);
  }],
  m_nah: [96, 30, (s) => {
    seegras(s, 10, 30, 4, 7, SEEGRAS_D, 0); seegras(s, 60, 30, 4, 6, SEEGRAS_D, 1);
    teil(s, (p, b) => { p.ellipse(75, 53, 7, 4.5, b).rect(70, 56, 10, 3, b); }, R.pink);                    // Muschel
    s.rect(72, 50, 1, 7, R.pink[1]).rect(76, 50, 1, 7, R.pink[1]);
    teil(s, (p, b) => { p.rect(164, 50, 10, 2, b).rect(168, 46, 2, 10, b).rect(166, 48, 6, 6, b); }, R.orange);  // Seestern
    s.set(168, 49, R.orange[4]);
  }],
  e_bogen: [150, 64, (s) => {
    for (let y = 0; y < 128; y++) for (let x = 0; x < 300; x++) {
      const d = Math.hypot(x + 0.5 - 150, y + 0.5 - 144) / 2;
      if (d > 72 || d <= 42) continue;
      const b = Math.floor((72 - d) / 5);
      s.set(x, y, RB[Math.min(5, b)]);
    }
  }],
  e_huegel: [160, 40, (s) => {
    huegel(s, 0, 40, 88, R.grass); huegel(s, 70, 40, 90, [R.green[1], R.green[2], R.green[4], R.green[4], '#ffffff']);
    for (const [x, y, c] of [[20, 30, R.pink[2]], [44, 27, R.yellow[2]], [96, 31, '#ffffff'], [130, 28, R.pink[2]]]) s.rect(2 * x, 2 * y, 2, 2, c);
  }],
  e_nah: [96, 16, (s) => {
    s.rect(8, 18, 2, 10, R.grass[1]).rect(12, 20, 2, 8, R.grass[2]).rect(100, 18, 2, 10, R.grass[1]).rect(104, 22, 2, 6, R.grass[2]);
    blume(s, 20, 8, R.pink[2]); blume(s, 36, 10, WEISS); blume(s, 70, 7, R.yellow[2]); blume(s, 86, 9, R.lilac[3]);
  }],
  b_felder: [160, 34, (s) => {
    s.rect(0, 12, 320, 8, R.sky[3]);
    s.rect(0, 20, 80, 48, R.grass[3]).rect(80, 20, 100, 48, R.sand[2]).rect(180, 20, 68, 48, R.green[3]).rect(248, 20, 72, 48, R.grass[4]);
    s.pattern(80, 22, 100, 46, R.sand[3], { kind: 'hstripes', step: 6, only: R.sand[2] });
    s.rect(0, 36, 320, 2, R.grass[1]);
    for (const [x, y, c] of [[20, 15, R.red], [104, 22, R.blue]]) {
      s.rect(2 * x, 2 * y, 10, 8, WEISS).rect(2 * x + 4, 2 * y + 4, 2, 4, R.wood[2]);
      s.poly([[2 * x - 2, 2 * y + 1], [2 * x + 12, 2 * y + 1], [2 * x + 5, 2 * y - 5]], c[2]);
    }
    for (const [x, y] of [[60, 14], [63, 26], [140, 16]]) s.rect(2 * x, 2 * y, 2, 2, R.grass[1]);
  }],
  b_mitte: [200, 50, (s) => { weich(s, 10, 20, 50, WEISS, FBD, '#ffffff'); weich(s, 100, 8, 64, WEISS, FBD, '#ffffff'); weich(s, 170, 30, 26, WEISS, FBD, '#ffffff'); }],
  z_kugeln: [180, 60, (s) => { kugel(s, 4, 56, 52, R.pink); kugel(s, 60, 50, 46, MINT); kugel(s, 112, 56, 58, R.sand); }],
  z_lollis: [140, 46, (s) => {
    lolli(s, 16, 12, R.pink); lolli(s, 74, 8, R.orange); lolli(s, 120, 14, R.lilac);
    // Zuckerstange
    s.thickLine(81, 86, 81, 50, 1.6, R.cream[3]).thickLine(81, 50, 86, 45, 1.6, R.cream[3]).thickLine(86, 45, 91, 50, 1.6, R.cream[3]).thickLine(91, 50, 91, 54, 1.6, R.cream[3]);
    for (const y of [56, 66, 76]) s.rect(80, y, 4, 3, R.red[2]);
    s.rect(84, 44, 3, 3, R.red[2]);
  }],
  z_nah: [96, 14, (s) => { bonbon(s, 10, 6, R.red, R.pink[4]); bonbon(s, 56, 8, R.green, R.teal[4]); }],
  w_insel: [120, 28, (s) => {
    kulisse(s, (p, b) => p.ellipse(110, 47, 50, 6, b).ellipse(110, 42, 30, 5, b), R.sand, { base: R.sand[3] });
    s.thickLine(110, 40, 108, 14, 1.5, R.birch[2]).thickLine(111, 40, 109, 14, 0.5, R.birch[1]);
    for (const [dx, dy] of [[-14, 6], [14, 6], [-10, -2], [10, -2]]) s.thickLine(108, 12, 108 + dx, 12 + dy, 1.4, R.green[3]);
    s.circle(108, 12, 2.5, R.green[2]).set(106, 10, R.green[4]);
  }],
  w_wellen: [64, 3, (s) => {
    for (const [x, y, w, c] of [[4, 1, 10, R.sky[3]], [30, 0, 12, R.sky[3]], [50, 2, 8, R.sky[2]]]) {
      s.rect(2 * x + 2, 2 * y, 2 * w - 4, 1, c).rect(2 * x, 2 * y + 1, 2 * w, 1, c);
    }
  }],
  w_nah: [96, 12, (s) => {
    s.rect(0, 12, 192, 12, R.water[2]).rect(0, 12, 192, 1, R.water[3]);
    s.dither(0, 20, 192, 4, R.water[1], { only: R.water[2] });
    for (const [x, y, w] of [[6, 4, 18], [52, 3, 22]]) { s.rrect(2 * x, 2 * y, 2 * w, 5, '#ffffff', 2).rect(2 * x + 4, 2 * y + 4, 2 * w - 8, 1, R.glass[3]); }
    s.rect(8, 10, 6, 2, '#ffffff').rect(152, 10, 4, 2, '#ffffff');
  }],
  t_baeume: [160, 44, (s) => {
    huegel(s, 0, 44, 120, [R.green[1], R.green[3], R.green[4], R.green[4], '#ffffff']);
    baum(s, 20, 30, R.grass); baum(s, 92, 28, [R.green[1], R.green[2], R.green[3], R.green[4], '#ffffff']); baum(s, 132, 44, R.grass);
  }],
  t_zaun: [64, 14, (s) => {
    s.rect(0, 8, 128, 4, R.birch[2]).rect(0, 8, 128, 1, R.birch[3]).rect(0, 11, 128, 1, R.birch[1]);
    s.rect(0, 18, 128, 4, R.birch[2]).rect(0, 18, 128, 1, R.birch[3]).rect(0, 21, 128, 1, R.birch[1]);
    for (const x of [12, 76]) teil(s, (p, b) => p.rrect(x + 1, 1, 4, 26, b, 1), R.wood);
  }],
  t_nah: [96, 12, (s) => {
    s.rect(16, 14, 2, 10, R.grass[1]).rect(20, 18, 2, 6, R.grass[2]).rect(140, 16, 2, 8, R.grass[1]);
    blume(s, 40, 6, R.pink[2]); blume(s, 82, 5, WEISS);
  }],
};

// ------------------------------------------------------------------ Figuren

function schloss() {                    // Rahmen ab (cx−72, by−94), 144×102 → 288×204, Pivot (144, 188)
  const s = new Sprite(288, 204), X = (v) => 2 * (v + 72), Y = (v) => 2 * (v + 94);
  // Fahnenstangen
  for (const [x, y] of [[-36, -82], [36, -82], [0, -92]]) s.rect(X(x), Y(y), 2, 16, R.walnut[2]).set(X(x), Y(y), R.walnut[3]);
  for (const tx of [-44, 28]) teil(s, (p, b) => p.rect(X(tx) + 1, Y(-56) + 1, 30, 106, b), ROSA, { base: R.pink[2], umriss: R.pink[0] });
  teil(s, (p, b) => {
    p.rect(X(-28) + 1, Y(-38) + 1, 110, 70, b);
    for (let i = 0; i < 4; i++) p.rect(X(-28 + i * 16) + 1, Y(-43) + 1, 14, 12, b);
  }, R.pink, { base: R.pink[3] });
  teil(s, (p, b) => p.rect(X(-9) + 1, Y(-64) + 1, 34, 54, b), ROSA, { base: R.pink[4], umriss: R.pink[1] });
  for (const [cx, top, half, r] of [[-36, -74, 8, LILA], [36, -74, 8, LILA], [0, -84, 9, R.lilac]]) {
    teil(s, (p, b) => dachPoly(p, cx + 72, top + 94, half, b), r, { umriss: R.lilac[0] });
  }
  // Fenster (Bogen, warm erleuchtet)
  for (const [x, y] of [[-39, -46], [33, -46], [-20, -28], [14, -28], [-3, -58]]) {
    s.part((p) => { p.rrect(X(x) + 1, Y(y) + 1, 10, 14, R.yellow[2], 3).rect(X(x) + 2, Y(y) + 2, 3, 3, R.yellow[4]).rect(X(x) + 1, Y(y) + 12, 10, 3, R.yellow[1]); }, R.pink[0]);
  }
  // Tor mit Herz
  teil(s, (p, b) => p.rrect(X(-7) + 1, Y(-16) + 1, 26, 30, b, 6), R.wood);
  s.rect(X(-3), Y(-12), 4, 2, R.pink[2]).rect(X(1), Y(-12), 4, 2, R.pink[2]).rect(X(-3), Y(-11), 12, 2, R.pink[2]).rect(X(-2), Y(-10), 8, 2, R.pink[2]).rect(X(-1), Y(-9), 4, 2, R.pink[2]);
  s.set(X(-3), Y(-12), R.pink[4]);
  // Wolkensockel vorn
  weich(s, 2, 90, 140, WEISS, WD, '#ffffff');
  return s;
}
function fahne(farbe, f) {             // 6×5 → 12×10, Pivot (0, 2) = Stange oben + 1 px rechts
  const r = { gelb: R.yellow, rosa: R.pink, mint: R.teal }[farbe], s = new Sprite(12, 10);
  const dy = farbe === 'rosa' ? 2 - 2 * f : 2 * f, w = farbe === 'mint' ? 12 : 10;
  s.part((p) => {
    p.rect(0, 2 + dy, w - 1, 5, r[2]).rect(0, 2 + dy, w - 1, 1, r[3]);
    p.set(w - 2, 2 + dy + (f ? 4 : 0), null);
  }, null);
  s.rect(0, 2 + dy + 4, w - 1, 1, r[1]).rect(w - 1, 3 + dy, 1, 3, r[1]);
  return s;
}
function blase() {
  const s = new Sprite(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const d = Math.hypot(x + 0.5 - 32, y + 0.5 - 32);
    if (d >= 30 && d < 31.5) s.set(x, y, R.glass[1]);
    else if (d >= 27 && d < 30) s.set(x, y, (x - 32) + (y - 32) < -18 ? '#ffffff' : R.glass[3]);
  }
  s.rrect(14, 11, 6, 4, '#ffffff', 1).rect(12, 16, 2, 2, '#ffffff');
  return s;
}
const FISCH = { orange: R.orange, rosa: R.pink, gelb: R.yellow, lila: LILA };
function fisch(farbe, f) {             // Rahmen (x−5, y−1), 17×9 → 34×18, Pivot (10, 2)
  const r = FISCH[farbe], s = new Sprite(34, 18);
  teil(s, (p, b) => (f ? p.poly([[12, 9], [3, 5], [3, 14]], b) : p.poly([[12, 8], [2, 3], [2, 13]], b)), r, { base: r[1], umriss: r[0] });
  teil(s, (p, b) => { p.ellipse(21, 9, 10, 5.6, b); p.poly([[16, 4], [22, 1], [24, 5]], b); }, r);
  s.rect(15, 5, 6, 1, r[4]).rect(13, 7, 2, 1, r[3]);
  s.eye(25, 6).set(23, 10, R.pink[3]).set(24, 10, R.pink[3]);
  s.rect(27, 11, 2, 1, r[0]).set(29, 10, r[0]);
  s.rect(17, 11, 2, 2, r[3]).rect(20, 13, 2, 1, r[1]);
  return s;
}
function einhorn(f) {                  // Rahmen (x−1, y−8), 48×44 → 96×88, Pivot (2, 16)
  const s = new Sprite(96, 88), X = (v) => 2 * (v + 1), Y = (v) => 2 * (v + 8);
  // Regenbogen-Schweif
  [[R.pink[2], 13], [R.lilac[2], 16], [R.blue[3], 19]].forEach(([c, y], i) => {
    s.thickLine(X(1), Y(y + f) + 2, X(6), Y(y + f) + 1, 2.4 - i * 0.3, c);
  });
  s.outline(R.lilac[0]);
  const bein = (x, b) => teil(s, (p, bb) => { p.rrect(X(x) + 1, Y(24), 6, 20, bb, 1); }, PORZ, { base: b });
  bein(15 - 2 * f, PORZ[2]); bein(31 + 2 * f, PORZ[2]);
  teil(s, (p, b) => { p.ellipse(X(21), Y(19), 28, 14, b); }, PORZ, { base: PORZ[3] });
  bein(9 + 2 * f, PORZ[3]); bein(26 - 2 * f, PORZ[3]);
  for (const x of [9 + 2 * f, 26 - 2 * f, 15 - 2 * f, 31 + 2 * f]) s.rect(X(x) + 2, Y(32) + 2, 4, 2, R.lilac[3]);
  teil(s, (p, b) => {
    p.poly([[X(28), Y(18)], [X(30), Y(4)], [X(37), Y(4)], [X(37), Y(16)]], b);
    p.rrect(X(32), Y(0), 26, 20, b, 5);
  }, PORZ, { base: PORZ[3] });
  s.rrect(X(40), Y(5), 10, 8, R.pink[4], 2).set(X(43) + 1, Y(6) + 2, R.pink[2]);
  s.eye(X(37), Y(3)).rect(X(38), Y(6), 2, 2, 'cheek');
  // Mähne
  teil(s, (p, b) => {
    p.rrect(X(29), Y(1), 6, 26, b, 2).rrect(X(27), Y(6), 5, 16, b, 2).rrect(X(32), Y(-1), 6, 5, b, 1);
  }, R.pink);
  s.rect(X(27), Y(8), 2, 10, R.lilac[2]).rect(X(29), Y(4), 2, 6, R.lilac[3]);
  // Horn
  s.part((p) => { p.poly([[X(39), Y(0)], [X(41), Y(0)], [X(40) + 1, Y(-7)]], R.yellow[2]); p.rect(X(40) - 1, Y(-3), 4, 1, R.yellow[1]); p.rect(X(40) - 1, Y(-5) - 1, 3, 1, R.yellow[1]); }, R.yellow[0]);
  s.sparkle(X(36), Y(-2), '#ffffff', 2, R.yellow[3]);
  return s;
}
const BALL_X = [-15, -4, 7, -10, 3], BALL_Y = [-44, -52, -46, -32, -34], BALL = [R.red, R.yellow, R.blue, R.green, R.pink];
function ballons() {                   // Rahmen (hx−16, hy−53), 34×54 → 68×108, Pivot (32, 106)
  const s = new Sprite(68, 108), X = (v) => 2 * (v + 16), Y = (v) => 2 * (v + 53);
  for (let i = 0; i < 5; i++) s.line(X(BALL_X[i] + 4) + 1, Y(BALL_Y[i] + 13), X(0), Y(0), R.steel[1]);
  for (let i = 0; i < 5; i++) {
    const bx = BALL_X[i], by = BALL_Y[i], r = BALL[i];
    s.part((p) => {
      p.shadeEllipse(X(bx + 5) - 0.5, Y(by + 6) - 0.5, 8.6, 10.6, r);
      p.poly([[X(bx + 4), Y(by + 13) + 1], [X(bx + 5), Y(by + 12) - 1], [X(bx + 6), Y(by + 13) + 1]], r[1]);
      p.rect(X(bx + 2) + 1, Y(by + 2), 2, 4, r[4]);
    }, r[0]);
  }
  return s;
}
function vogel(f) {                    // Rahmen (x−4, y−3), 8×4 → 16×8, Pivot (8, 6)
  const s = new Sprite(16, 8), c = R.lavender[0], y = f ? 4 : 2;
  s.line(1, y, 4, y - 1, c).line(4, y - 1, 7, y + 2, c).line(8, y + 2, 11, y - 1, c).line(11, y - 1, 14, y, c);
  s.rect(7, 5, 2, 2, c);
  return s;
}
function cupcake() {                   // Rahmen (cx−25, gy−55), 50×55 → 100×110, Pivot (50, 110)
  const s = new Sprite(100, 110), X = (v) => 2 * (v + 25), Y = (v) => 2 * (v + 55);
  teil(s, (p, b) => p.poly([[X(-22), Y(-21)], [X(22), Y(-21)], [X(19), Y(0) - 1], [X(-19), Y(0) - 1]], b), R.wood, { base: R.wood[3], umriss: R.wood[0] });
  for (let i = 0; i < 6; i++) s.rect(X(-16 + i * 6) + 1, Y(-19), 2, 34, R.wood[2]);
  for (const [x, y, w, h] of [[-24, -30, 48, 11], [-18, -38, 36, 9], [-11, -44, 22, 7]]) {
    teil(s, (p, b) => p.rrect(X(x) + 1, Y(y) + 1, 2 * w - 2, 2 * h - 2, b, 6), R.pink, { base: R.pink[3], umriss: R.pink[1] });
  }
  s.rect(X(-20), Y(-29), 36, 2, R.pink[4]).rect(X(-14), Y(-37), 24, 2, R.pink[4]).rect(X(-8), Y(-43), 14, 2, R.pink[4]);
  for (const [x, y, c] of [[-14, -25, R.yellow[2]], [-2, -27, R.blue[2]], [10, -24, R.green[2]], [4, -34, R.yellow[2]],
    [-8, -33, R.green[2]], [12, -33, R.red[2]], [-4, -41, R.blue[2]], [16, -26, R.lilac[2]], [-18, -24, R.red[2]]]) s.rect(X(x), Y(y), 4, 2, c);
  s.rect(X(6), Y(-54), 2, 7, R.green[1]).rect(X(7), Y(-55), 3, 2, R.green[2]);
  s.part((p) => { p.shadeEllipse(X(6) + 1, Y(-47) - 1, 6.5, 6.5, R.red); p.rect(X(4), Y(-50), 2, 2, '#ffffff'); }, R.red[0]);
  return s;
}
const GUMMI = { gruen: R.green, orange: R.orange, lila: R.lilac };
function gummi(farbe) {                // 7×6 → 14×12, Pivot (0, 0)
  const r = GUMMI[farbe], s = new Sprite(14, 12);
  teil(s, (p, b) => { p.circle(3, 2, 1.4, b).circle(10, 2, 1.4, b).rrect(2, 2, 10, 9, b, 3); }, r);
  s.set(5, 5, r[0]).set(8, 5, r[0]).rect(6, 7, 2, 1, r[1]).rect(4, 3, 2, 1, r[4]);
  return s;
}
function wal(sw) {                     // Rahmen (x−7, y), 75×27 → 150×54, Pivot (14, 0)
  const s = new Sprite(150, 54), X = (v) => 2 * (v + 7), Y = (v) => 2 * v;
  const B = WALR;
  teil(s, (p, b) => {
    p.poly([[X(1), Y(9)], [X(9), Y(10)], [X(9), Y(15)], [X(1), Y(15)]], b);
    p.rrect(X(-6), Y(4 + sw * 2), 18, 8, b, 3).rrect(X(-6), Y(15 - sw * 2), 18, 8, b, 3);
  }, B, { base: B[2] });
  teil(s, (p, b) => {
    p.ellipse(X(33), Y(14), 57, 22.5, b);
    p.rrect(X(56), Y(8), 22, 24, b, 8);
  }, B, { base: B[3], depth: 2 });
  s.part((p) => { p.ellipse(X(36), Y(22) - 1, 44, 6, R.sky[3]); p.rrect(X(56), Y(16) + 1, 18, 6, R.sky[3], 2); }, null);
  for (let y = 0; y < 54; y++) for (let x = 0; x < 150; x++) if (s.get(x, y) === R.sky[3] && (s.get(x, y + 1) === null || s.get(x, y + 2) === null)) s.set(x, y, R.sky[2]);
  s.outline(B[0]);
  s.rect(X(14), Y(3) + 1, 60, 2, B[4]).rect(X(10), Y(5) + 1, 6, 2, B[4]);
  // fröhliches Auge (Bogen), Wange, Lächeln
  s.rect(X(50), Y(10), 2, 2, 'eye').rect(X(51), Y(9), 4, 2, 'eye').rect(X(53), Y(10), 2, 2, 'eye');
  s.rect(X(52), Y(13), 4, 2, 'cheek');
  s.rect(X(55), Y(15), 14, 2, B[1]).rect(X(54), Y(14), 2, 2, B[1]);
  teil(s, (p, b) => p.rrect(X(34), Y(22), 18, 8, b, 3), B, { base: B[2] });
  return s;
}
const WALR = R.blue;
function fontaene(f) {                 // Rahmen (x+37, y−14), 15×15 → 30×30, Pivot (14, 30)
  const s = new Sprite(30, 30), X = (v) => 2 * (v - 37), Y = (v) => 2 * (v + 14);
  const top = -7 - 3 * f;
  s.rect(X(44), Y(-4 - 3 * f), 4, 2 * (5 + 3 * f) + 2, R.glass[3]).rect(X(44) + 1, Y(-4 - 3 * f), 2, 2 * (5 + 3 * f), '#ffffff');
  s.rrect(X(41), Y(top), 16, 5, R.glass[3], 2).rect(X(42), Y(top), 12, 2, '#ffffff');
  s.rect(X(39), Y(-4 - 3 * f), 2, 2, '#ffffff').rect(X(50), Y(-4 - 3 * f), 2, 2, '#ffffff');
  s.rect(X(38), Y(-1 - 2 * f), 2, 2, R.glass[2]).rect(X(51), Y(-1 - 2 * f), 2, 2, R.glass[2]);
  s.outline(R.glass[1]);
  return s;
}
function giraffe(f) {                  // Rahmen (x−1, y−5), 29×58 → 58×116, Pivot (2, 10)
  const s = new Sprite(58, 116), X = (v) => 2 * (v + 1), Y = (v) => 2 * (v + 5);
  const G = R.hairBlond;
  for (const [lx, base] of [[8 - f, G[1]], [19 - f, G[1]]]) teil(s, (p, b) => p.rect(X(lx) + 1, Y(40), 4, 23, b), G, { base });
  teil(s, (p, b) => { p.rrect(X(0) + 1, Y(28) + 1, 46, 26, b, 6); p.rect(X(17) + 1, Y(8), 10, 44, b); }, G);
  for (const lx of [2 + f, 14 + f]) teil(s, (p, b) => p.rect(X(lx) + 1, Y(40), 4, 23, b), G);
  for (const lx of [2 + f, 8 - f, 14 + f, 19 - f]) s.rect(X(lx) + 1, Y(51) + 1, 4, 2, R.wood[1]);
  teil(s, (p, b) => p.rrect(X(15) + 1, Y(0) + 1, 22, 14, b, 4), G);
  s.rect(X(17), Y(-3), 2, 6, R.wood[2]).rect(X(21), Y(-3), 2, 6, R.wood[2]).rect(X(17) - 1, Y(-4), 4, 3, R.wood[1]).rect(X(21) - 1, Y(-4), 4, 3, R.wood[1]);
  for (const [x, y, w, h] of [[4, 31, 4, 3], [12, 34, 4, 3], [18, 14, 3, 3], [19, 22, 2, 3], [5, 36, 3, 2]]) s.rrect(X(x), Y(y), 2 * w, 2 * h, R.wood[2], 1);
  s.eye(X(22), Y(2)).rect(X(24), Y(5), 2, 2, 'cheek').set(X(26), Y(5), R.wood[1]);
  s.rect(X(23), Y(9) - 1, 6, 1, R.wood[1]);
  return s;
}
function elefant(f) {                  // Rahmen (x−3, y), 55×34 → 110×68, Pivot (6, 0)
  const s = new Sprite(110, 68), X = (v) => 2 * (v + 3), Y = (v) => 2 * v, E = R.hairGrey;
  for (const lx of [12 - f, 31 - f]) teil(s, (p, b) => p.rrect(X(lx) + 1, Y(24), 10, 18, b, 2), E, { base: E[1] });
  s.thickLine(X(-1), Y(12), X(-2), Y(14), 1, E[1]);
  teil(s, (p, b) => p.rrect(X(0) + 1, Y(8) + 1, 74, 38, b, 10), E);
  for (const lx of [4 + f, 24 + f]) teil(s, (p, b) => p.rrect(X(lx) + 1, Y(24), 10, 18, b, 2), E);
  for (const lx of [4 + f, 24 + f, 12 - f, 31 - f]) s.rect(X(lx) + 2, Y(32), 8, 2, E[3]);
  teil(s, (p, b) => {
    p.rrect(X(32) + 1, Y(2) + 1, 30, 34, b, 8);
    p.rrect(X(45), Y(11), 10, 14, b, 3);
    p.rrect(X(47), Y(5 - f), 8, 16, b, 3);
  }, E);
  teil(s, (p, b) => p.rrect(X(29), Y(5), 14, 24, b, 5), E, { base: E[1] });
  s.rrect(X(30), Y(6) + 1, 10, 18, R.pink[4], 3);
  s.eye(X(40), Y(8)).rect(X(42), Y(12), 2, 2, 'cheek');
  s.rect(X(46), Y(17), 3, 2, E[0]);
  return s;
}
function pinguin() {                   // Rahmen (x−1, y−1), 12×19 → 24×38, Pivot (2, 2)
  const s = new Sprite(24, 38), X = (v) => 2 * (v + 1), Y = (v) => 2 * (v + 1), N = R.night;
  s.part((p) => p.rect(X(1), Y(16), 6, 2, R.orange[2]).rect(X(6), Y(16), 6, 2, R.orange[2]), R.orange[0]);
  teil(s, (p, b) => p.rrect(X(0) + 1, Y(0) + 1, 18, 30, b, 6), N, { base: N[3] });
  s.rrect(X(2), Y(5), 12, 18, R.cream[3], 4).rect(X(2) + 10, Y(7), 2, 14, R.cream[1]);
  s.rect(X(3), Y(3), 3, 3, '#ffffff').rect(X(6), Y(3), 3, 3, '#ffffff').eye(X(3) + 1, Y(3) + 1, { w: 2, h: 2, hi: null }).eye(X(6) + 1, Y(3) + 1, { w: 2, h: 2, hi: null });
  s.rect(X(4), Y(5), 4, 2, R.orange[2]).rect(X(4), Y(6), 4, 1, R.orange[1]);
  s.rect(X(2), Y(6), 2, 1, R.pink[3]).rect(X(8), Y(6), 2, 1, R.pink[3]);
  return s;
}
function hase() {                      // Rahmen (x−1, y−4), 12×15 → 24×30, Pivot (2, 8)
  const s = new Sprite(24, 30), X = (v) => 2 * (v + 1), Y = (v) => 2 * (v + 4), H = PORZ;
  teil(s, (p, b) => { p.rrect(X(6) + 1, Y(-3), 4, 14, b, 1); p.rrect(X(8) + 1, Y(-2), 4, 12, b, 1); }, H, { base: H[3] });
  s.rect(X(7) - 1, Y(-1), 2, 6, R.pink[3]);
  teil(s, (p, b) => { p.ellipse(X(5) + 1, Y(6) + 1, 8, 5.5, b); p.ellipse(X(8), Y(5) + 1, 5, 4.5, b); }, H, { base: H[3] });
  s.circle(X(1) + 1, Y(5) + 1, 2, '#ffffff');
  s.eye(X(8) + 1, Y(4) + 1).rect(X(9) + 1, Y(6), 2, 2, R.pink[2]).set(X(8), Y(6) + 1, 'cheek');
  return s;
}

// ------------------------------------------------------------------ Blatt

const sheet = new SheetBuilder('szenen');
for (const [k, [w, h, fn]] of Object.entries(KACHELN)) addFrame(sheet, `traeume:szene.${k}`, kachel(w, h, fn), { pivot: { x: 0, y: 0 } });
addFrame(sheet, 'traeume:szene.schloss', schloss(), { pivot: { x: 144, y: 188 } });
for (const f of ['gelb', 'rosa', 'mint']) for (let n = 0; n < 2; n++) addFrame(sheet, `traeume:szene.fahne.${f}.${n}`, fahne(f, n), { tag: `traeume:szene.fahne.${f}`, duration: 667, pivot: { x: 0, y: 2 } });
addFrame(sheet, 'traeume:szene.blase', blase(), { pivot: { x: 32, y: 32 } });
for (const f of Object.keys(FISCH)) for (let n = 0; n < 2; n++) addFrame(sheet, `traeume:szene.fisch.${f}.${n}`, fisch(f, n), { tag: `traeume:szene.fisch.${f}`, duration: 333, pivot: { x: 10, y: 2 } });
for (let n = 0; n < 2; n++) addFrame(sheet, `traeume:szene.einhorn.${n}`, einhorn(n), { tag: 'traeume:szene.einhorn', duration: 333, pivot: { x: 2, y: 16 } });
addFrame(sheet, 'traeume:szene.ballons', ballons(), { pivot: { x: 32, y: 106 } });
for (let n = 0; n < 2; n++) addFrame(sheet, `traeume:szene.vogel.${n}`, vogel(n), { tag: 'traeume:szene.vogel', duration: 500, pivot: { x: 8, y: 6 } });
addFrame(sheet, 'traeume:szene.cupcake', cupcake(), { pivot: { x: 50, y: 110 } });
for (const f of Object.keys(GUMMI)) addFrame(sheet, `traeume:szene.gummi.${f}`, gummi(f), { pivot: { x: 0, y: 0 } });
for (let n = 0; n < 2; n++) addFrame(sheet, `traeume:szene.wal.${n}`, wal(n), { tag: 'traeume:szene.wal', duration: 500, pivot: { x: 14, y: 0 } });
for (let n = 0; n < 3; n++) addFrame(sheet, `traeume:szene.fontaene.${n}`, fontaene(n), { tag: 'traeume:szene.fontaene', duration: 667, pivot: { x: 14, y: 30 } });
for (let n = 0; n < 2; n++) addFrame(sheet, `traeume:szene.giraffe.${n}`, giraffe(n), { tag: 'traeume:szene.giraffe', duration: 400, pivot: { x: 2, y: 10 } });
for (let n = 0; n < 2; n++) addFrame(sheet, `traeume:szene.elefant.${n}`, elefant(n), { tag: 'traeume:szene.elefant', duration: 400, pivot: { x: 6, y: 0 } });
addFrame(sheet, 'traeume:szene.pinguin', pinguin(), { pivot: { x: 2, y: 2 } });
addFrame(sheet, 'traeume:szene.hase', hase(), { pivot: { x: 2, y: 8 } });

sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 3, cols: 3 });
