// HD-Objektblatt des Packs „Ponyhof & Hühnerstall“ (bauernhof): alle Typen, Zustände, Hand-Dinge,
// Pose-Zusätze, Matsch-Ebene, Partikel und Symbole (plan/04 §2.3, §6.4). Die Ortskulisse 'ort.bauernhof'
// (Scheune, Zäune, Hügel, Windmühle aus 30-ort.js backdrop/backdropDyn) zeichnet ort-*.mjs, nicht diese Datei.
// Start: node src/packs/46-bauernhof/art-src/bauernhof.mjs [--vorschau]  -> art/bauernhof.png + .json
//
// Alle Tiere und der Traktor schauen nach rechts (state.dir > 0); dir < 0 spiegelt die Laufzeit.
// Hüpfen/Wippen (wiggle-hop beim Schaf und Küken) und das Reiten bleiben Versätze im Code.
// Frames ohne Angabe: Größe 2w×2h, Anker unten links. "Pivot" = Slice-Pivot in HD-px.
//
// Frame-Name                                         Herkunft (Datei: Funktion, Zustandsfelder)
// --- Tiere (10-tiere.js) ---------------------------------------------------------------------------
// bauernhof:pony.v<0-4>.steht.0/.1  (Tag, Schweif)    drawPony, variant = Mähnenfarbe MAENEN[0-4], sw
// bauernhof:pony.v<n>.nickt                          drawPony wiggle>0 (Kopf nickt, im Wechsel mit steht)
// bauernhof:pony.v<n>.grast                          drawPony s.gr && !s.gehen && !s.reiter
// bauernhof:pony.v<n>.lauf.0/.1     (Tag)            drawPony s.gehen (walk 0/1), auch beim Reiten
// bauernhof:pony.sattel                              Zusatz über dem Pony bei s.reiter (gleiche Größe)
// bauernhof:pony.schleife.<1-4>                      Zusatz s.schleife (rot, blau, rosa, gelb), nicht beim Grasen
// bauernhof:pony.glanz                               Zusatz s.glanz > 0 (blinkt im Code, 2 Hz)
// bauernhof:kuh.<voll|leer>.steht.0/.1 (Tag)         drawKuh, s.milch >= 0.5 -> voll (großes Euter), sw
// bauernhof:kuh.<voll|leer>.nickt / .grast           drawKuh wiggle (Nicken) / s.gr
// bauernhof:kuh.<voll|leer>.lauf.0/.1 (Tag)          drawKuh s.gehen
// bauernhof:schaf.<voll|kurz|geschoren>.steht|grast  drawSchaf, s.wolle >= 0.5 voll, > 0.2 kurz, sonst geschoren
// bauernhof:schaf.<…>.lauf.0/.1     (Tag)            drawSchaf s.gehen
// bauernhof:schwein.steht, .lauf.0/.1, .suhlt        drawSchwein (s.suhlen > 0 = liegt im Matsch)
// bauernhof:schwein.matsch.steht, .matsch.lauf.0/.1  drawSchwein s.matsch > 0.05 (Flecken)
// bauernhof:huhn.v<0|1>.steht|pickt|flattert         drawHuhn, variant 0 weiß, 1 braun; peck; wiggle
// bauernhof:huhn.v<n>.lauf.0/.1     (Tag)            drawHuhn s.gehen
// bauernhof:kueken.steht, .lauf.0/.1 (Tag)           drawKueken
// --- Hof (20-hof.js) -------------------------------------------------------------------------------
// bauernhof:huehnerstall.<zu|offen>.eier<0-6>        drawStall, s.open > 0 (Henne guckt), s.eier 0-6 im Nest
// bauernhof:hofladen                                 drawLaden (Glocke ruhig, leerer Tresen)
// bauernhof:hofladen.bimmelt.0/.1   (Tag)            drawLaden wiggle > 0 (Glocke schwingt)
// bauernhof:hofladen.ware.eier1|eier2|milch1|milch2|wolle  Zusätze je Vorrat S.ext.bauernhof.laden
//                                                    (eier > 0 | > 2, milch > 0 | > 1, wolle > 0), gleiche Größe
// bauernhof:matschpfuetze, .blubb.0/.1 (Tag)         drawPfuetze, wiggle > 0
// bauernhof:heuhaufen, .wackelt                      drawHeuhaufen, wiggle > 0
// bauernhof:heuballen, .wackelt                      drawHeuballen, wiggle > 0
// bauernhof:traktor.steht, .tuckert.0/.1, .faehrt.0/.1  drawTraktor (tuck > 0: wippt; fahr: wippt + Räder)
// bauernhof:traktor.<…>.nacht                        dieselben mit Nachtglas (night), Tags *.nacht
// bauernhof:futtertrog.leer|halb|voll                drawTrog, s.voll <= 0.05 | <= 0.5 | darüber
// bauernhof:moehrenkiste, .hopst                     drawKiste, wiggle (Möhren hüpfen). 28×24, Pivot (0,24):
//                                                    Möhrengrün ragt 2 log. px über das Typ-Rechteck
// bauernhof:laterne.aus, .an, .aus.nacht             drawLaterne s.on, night (Schein bleibt Code, 30-ort.js glanz)
// bauernhof:eierkorb, :milchkanne, :wollknaeuel      drawEierkorb, drawKanne, drawKnaeuel
// --- Hand-Dinge (items, Pivot = F.handR) ------------------------------------------------------------
// item.bauernhof:eier | milch | moehre | wolle       items[…].draw(x, y)
// --- Pose-Zusätze (poses[…].overlay) ---------------------------------------------------------------
// pose.bauernhof:pony_pflegen.over.buerste|moehre|schleife   akt 0/1/2, Pivot = F.handR
// pose.bauernhof:melken.over.schemel                 Pivot = (F.x, F.y)
// pose.bauernhof:melken.over.eimer                   akt 1, Pivot = (F.handR.x, F.y)
// pose.bauernhof:pflegen.over.schere|buerste         akt 1/2, Pivot = F.handR
// pose.bauernhof:streuen.over                        Körnerschale, Pivot = F.handL
// pose.bauernhof:arbeiten.over                       Sammelkorb, Pivot = F.handL
// (huepfen, heu_springen, fahren, verkaufen zeichnen nichts)
// --- Figuren-Ebene (charLayers 'bauernhof:matsch', z 'beine') ----------------------------------------
// fig.beine.<b6x3|b6x4|b7x5|b8x7|b8x8>.bauernhof:matsch   Matschflecken, Pivot = (F.bx, F.legTop);
// fig.beine.b8x8.bauernhof:matsch.l5                 dasselbe für Senioren (Beinlänge 5 statt 6)
// --- Partikel (00-pack.js particles, Pivot = Partikelpunkt x, y) -------------------------------------
// p.bauernhof:heu | feder | matsch | wolle | korn | milch | moehre
// --- Symbole (00-pack.js icons, 14×14) ----------------------------------------------------------------
// icon.bauernhof:scheune | ei | pony
// Keine species, looks, faces, Schlüsselrampen. Hofkulisse und Windmühle: ort-*.mjs (anderer Agent).
import { Sprite, RAMPS, PAL, hd, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

// ---------------------------------------------------------------- Rampen (nur PAL/RAMPS-Töne)
const WOOD = RAMPS.wood, RED = RAMPS.red, CREAM = RAMPS.cream, PINK = RAMPS.pink, SOIL = RAMPS.soil;
const STEEL = RAMPS.steel, YEL = RAMPS.yellow, ORA = RAMPS.orange, GRN = RAMPS.green, BLUE = RAMPS.blue;
const GLASS = RAMPS.glass, LAMP = RAMPS.lamp, GOLD = RAMPS.gold, BIRCH = RAMPS.birch;
const HAY = ['#a86e2a', '#dea23a', '#f2c14e', '#f9da7c', '#fff1b8'];          // Heu, Stroh (yellow0/1 + hairBlond2-4)
const MANE_DARK = ['#43283a', '#5e3a3c', '#6e4434', '#9a6a44', '#bd8a5a'];    // dunkle Mähne (C.inkSoft)
const MANES = [CREAM, MANE_DARK, HAY, PINK, RAMPS.lilac];                     // MAENEN[0-4]
const BOWS = [null, RED, BLUE, PINK, YEL];                                    // SCHLEIFEN[0-4]
const SHEEP_HEAD = ['#2e2326', '#3b2a2a', '#5a4448', '#7e6668', '#8a7d80'];   // SCHAF_K #4a3d3d
const SHORN = ['#9a8478', '#d4c8b8', '#e2d2c0', '#f6ead8', '#fffaf2'];        // SCHAF_N #e6d3c0
const HEN_BROWN = RAMPS.hairRed;                                              // HUHN_F[1] #c8642e
const TYRE = ['#454760', '#5a5d72', '#6f6f7c', '#a3a3ad', '#d6d6de'];          // Reifen (C.greyDark)
const HOOF = '#5e3a3c';

const L = (v) => 2 * v;   // logische px -> HD-px

/** Teil mit Grundton füllen und schattieren (Licht oben links), farbig umrandet. */
function shaded(s, ramp, fn, { depth = 2, highlight = 1, outline = ramp, shadow = null } = {}) {
  s.part((p) => { fn(p, ramp[2]); p.shadeShape(ramp[2], ramp, { depth, highlight }); }, outline, shadow ? { shadow } : {});
}
/** Freundliches Tierauge nach rechts: Pupille, Glanzpunkt oben in Blickrichtung. */
function eyeR(s, x, y, h = 2) {
  s.rect(x, y, 2, h, 'eye').set(x + 1, y, 'eyeHi');
}

// ================================================================ Tiere

function pony(M, { pose = 'steht', walk = 0, sw = 0, nod = 0 } = {}) {
  const s = hd(28, 24), B = WOOD;
  const graze = pose === 'grast', n = L(nod);
  // Schweif (hinter allem)
  shaded(s, M, (p, c) => {
    const y = 18 + L(sw);
    p.rrect(1, y, 6, 13, c, 2).rect(4, 16, 5, 5, c);
    p.poly([[1, y + 10], [6, y + 10], [3 + sw, y + 15]], c);
  }, { depth: 1 });
  s.rect(3, 22 + L(sw), 1, 7, M[1]);
  // ferne Beine (innen, angehoben), dann nahe Beine
  const leg = (lx, len, far) => s.part((p) => {
    p.rect(L(lx), 30, 4, 4 + L(len), far ? B[1] : B[2]);
    if (!far) p.rect(L(lx), 32, 1, L(len), B[3]).rect(L(lx) + 3, 32, 1, L(len), B[1]);
    p.rect(L(lx), 34 + L(len), 4, 2, HOOF);
  }, B);
  leg(8, 5 + walk, true); leg(17, 5 + walk, true);
  leg(4, 6 - walk, false); leg(21, 6 - walk, false);
  // Rumpf, Hals und Kopf aus einem Guss
  shaded(s, B, (p, c) => {
    p.rrect(7, 17, 38, 18, c, 4);
    if (graze) {
      p.poly([[36, 18], [43, 17], [50, 30], [52, 36], [44, 38], [38, 30]], c);
      p.rrect(42, 32, 14, 12, c, 3);
    } else {
      p.poly([[34, 26], [36, 10], [41, 5 + n], [47, 7 + n], [47, 20], [44, 28]], c);
      p.rrect(41, 2 + n, 14, 11, c, 3);
      p.poly([[42, 5 + n], [43, 0 + n], [46, 4 + n]], c);   // Ohr
    }
  });
  if (graze) {
    s.rect(50, 38, 5, 5, B[1]).set(53, 40, HOOF);           // Maul unten
    eyeR(s, 46, 34);
  } else {
    s.rect(51, 7 + n, 4, 5, B[1]).set(53, 9 + n, HOOF);      // Maul
    s.set(43, 2 + n, B[1]).set(44, 3 + n, B[1]);             // Ohr innen
    eyeR(s, 46, 6 + n, 3);
  }
  s.dither(11, 31, 30, 2, B[1], { only: B[2] });             // Bauch, sanft
  // Mähne und Stirnlocke
  s.part((p) => {
    if (graze) {
      // Mähne liegt oben auf dem gesenkten Hals, Strähnen fallen nach unten
      p.poly([[35, 16], [42, 14], [47, 20], [52, 29], [49, 32], [47, 28], [45, 29], [43, 24], [40, 23], [38, 20], [35, 21]], M[2]);
    } else {
      // vom Schopf zwischen den Ohren den Hals hinab, Strähnen wehen nach links
      p.poly([[39, 3 + n], [44, 2 + n], [42, 8 + n], [39, 14], [38, 20], [37, 26], [33, 25], [34, 21], [31, 18], [34, 15],
        [32, 11], [36, 9], [35, 6]], M[2]);
      p.poly([[42, 2 + n], [47, 3 + n], [46, 7 + n], [43, 6 + n]], M[2]);   // Stirnlocke
    }
    p.shadeShape(M[2], M, { depth: 1, highlight: 1 });
    if (graze) p.line(40, 17, 46, 23, M[3]).line(44, 20, 49, 28, M[1]);
    else p.line(38, 6 + n, 35, 16, M[3]).line(36, 12, 35, 23, M[1]).line(39, 11, 38, 20, M[1]);
  }, M);
  return s;
}

function ponySattel() {
  const s = hd(28, 24);
  s.part((p) => { p.rect(22, 20, 2, 16, 'walnut1'); p.rect(20, 36, 6, 2, 'steel2').rect(20, 34, 1, 2, 'steel2').rect(25, 34, 1, 2, 'steel2'); }, RAMPS.walnut);  // Riemen, Steigbügel
  shaded(s, RED, (p, c) => { p.rrect(18, 14, 17, 7, c, 2); p.rect(16, 13, 4, 3, c).rect(32, 12, 4, 4, c); }, { depth: 1 });
  s.rect(19, 19, 15, 1, RED[1]).rect(22, 16, 8, 1, RED[4]);
  return s;
}
function ponySchleife(ramp) {
  const s = hd(28, 24);
  shaded(s, ramp, (p, c) => {
    p.poly([[33, 9], [28, 6], [28, 13]], c);
    p.poly([[33, 9], [38, 6], [38, 13]], c);
    p.rect(31, 13, 2, 4, c).rect(34, 13, 2, 3, c);
  }, { depth: 1 });
  s.rect(32, 8, 3, 3, ramp[3]).set(32, 8, ramp[4]);
  return s;
}
function ponyGlanz() {
  const s = hd(28, 24);
  s.sparkle(16, 21, 'glint', 2, 'yellow4').sparkle(30, 24, 'glint', 1, 'yellow4').set(22, 27, 'yellow4');
  return s;
}

function kuh(voll, { pose = 'steht', walk = 0, sw = 0, nod = 0 } = {}) {
  const s = hd(30, 20), W = CREAM, F = SOIL;
  const graze = pose === 'grast', n = L(nod);
  // Schwanz mit Quaste
  s.part((p) => { p.rect(2, 8, 2, 16, W[1]); p.rrect(L(sw), 22, 5, 5, F[2], 1); }, W);
  const leg = (lx, len, far) => s.part((p) => {
    p.rect(L(lx), 26, 4, 2 + L(len), far ? W[1] : W[3]);
    if (!far) p.rect(L(lx) + 3, 28, 1, L(len), W[1]);
    p.rect(L(lx), 28 + L(len), 4, 2, HOOF);
  }, W);
  leg(8, 4 + walk, true); leg(19, 4 + walk, true);
  leg(4, 5 - walk, false); leg(23, 5 - walk, false);
  // Euter
  shaded(s, PINK, (p, c) => {
    if (voll) { p.rrect(24, 28, 12, 6, c, 2); p.rect(26, 33, 2, 2, c).rect(32, 33, 2, 2, c); }
    else p.rrect(26, 28, 8, 4, c, 1);
  }, { depth: 1 });
  // Rumpf
  s.part((p) => {
    p.rrect(5, 7, 45, 22, 'cream3', 4);
    p.shadeShape('cream3', W, { depth: 2, highlight: 1 });
    p.dither(8, 25, 38, 2, W[1], { only: W[3] });
  }, W);
  // Flecken (FLECKEN wie im Original, weich gerundet)
  const spot = (x, y, w, h) => s.part((p) => { p.rrect(x, y, w, h, F[2], 2); p.shadeShape(F[2], F, { depth: 1, highlight: 1 }); }, null);
  spot(12, 12, 10, 8); spot(28, 16, 8, 8); spot(22, 8, 6, 4); spot(38, 10, 6, 6);
  // Kopf
  s.part((p) => {
    if (graze) p.rrect(45, 21, 13, 15, 'cream3', 3);
    else { p.rrect(47, 3 + n, 12, 15, 'cream3', 3); p.rect(42, 4 + n, 6, 3, 'cream3'); }
    p.shadeShape('cream3', W, { depth: 1, highlight: 1 });
  }, W);
  if (graze) {
    shaded(s, PINK, (p) => p.rrect(50, 30, 9, 6, PINK[3], 2), { depth: 1 });
    s.set(55, 32, PINK[1]);
    eyeR(s, 48, 24);
    s.rect(46, 18, 2, 3, 'porcelain2').set(46, 18, 'porcelain1');
  } else {
    s.part((p) => p.rrect(48, 3 + n, 4, 4, F[2], 1), null);
    shaded(s, PINK, (p) => p.rrect(51, 10 + n, 9, 6, PINK[3], 2), { depth: 1 });
    s.set(56, 12 + n, PINK[1]).set(53, 12 + n, PINK[1]);
    eyeR(s, 50, 6 + n);
    s.set(53, 9 + n, 'cheek');
    for (const hx of [48, 56]) s.part((p) => p.rect(hx, n, 2, 3, 'porcelain2'), RAMPS.porcelain);  // Hörner
    // Glöckchen
    s.part((p) => { p.rrect(46, 17, 5, 5, GOLD[2], 1); p.set(47, 18, GOLD[4]).set(49, 20, GOLD[1]); }, GOLD);
  }
  return s;
}

function schaf(wolle, { pose = 'steht', walk = 0 } = {}) {
  const s = hd(18, 14), K = SHEEP_HEAD;
  const graze = pose === 'grast';
  const leg = (lx, len) => s.part((p) => p.rect(L(lx), 20, 2, L(len), K[2]).rect(L(lx), 18 + L(len), 2, 2, K[1]), K);
  leg(6, 3 + walk); leg(11, 3 + walk);
  leg(4, 4 - walk); leg(13, 4 - walk);
  if (wolle === 'voll') {
    s.part((p) => {
      const c = CREAM[2];
      for (const [x, y, r] of [[7, 10, 5], [13, 7, 5], [20, 7, 5], [26, 10, 5], [6, 16, 4.5], [14, 16, 5], [22, 16, 5], [27, 15, 4]]) p.circle(x, y, r, c);
      p.rect(1, 9, 3, 4, c);   // Schwänzchen
      p.shadeShape(c, CREAM, { depth: 2, highlight: 1 });
      for (const [x, y] of [[10, 9], [17, 6], [23, 9], [12, 15], [20, 14]]) p.set(x, y, CREAM[1]).set(x + 1, y, CREAM[1]);
      p.rect(9, 5, 3, 1, CREAM[4]).rect(15, 3, 3, 1, CREAM[4]);
    }, CREAM);
  } else {
    shaded(s, SHORN, (p, c) => { p.rrect(7, 9, 21, 13, c, 4); p.rect(5, 11, 3, 3, c); });
    if (wolle === 'kurz') s.part((p) => { for (const [x, y] of [[11, 11], [16, 10], [21, 11], [14, 15], [19, 15]]) p.circle(x, y, 2, CREAM[2]); p.shadeShape(CREAM[2], CREAM, { depth: 1, highlight: 1 }); }, CREAM);
  }
  // Kopf
  shaded(s, K, (p, c) => {
    const y = graze ? 12 : 4;
    p.rrect(27, y, 9, 12, c, 3);
    p.rect(24, y + 2, 4, 3, c);   // Ohr
  }, { depth: 1, outline: K });
  const y = graze ? 12 : 4;
  s.part((p) => p.rrect(27, y - 2, 5, 4, CREAM[2], 1), CREAM);   // Wollmütze
  s.rect(31, y + 4, 2, 2, 'cream3').set(32, y + 4, 'glint');                     // helles Auge wie im Original
  s.set(34, y + 9, K[3]);
  return s;
}

function schwein({ pose = 'steht', walk = 0, matsch = false } = {}) {
  const s = hd(16, 10), Pk = PINK;
  if (pose === 'suhlt') {
    shaded(s, Pk, (p, c) => { p.rrect(3, 8, 27, 11, c, 4); p.rect(26, 12, 5, 5, c); p.poly([[20, 9], [22, 5], [25, 9]], c); });
    s.rect(29, 13, 2, 3, Pk[1]).set(29, 14, Pk[0]);
    s.rect(22, 13, 2, 1, 'eye');                                             // Augen zu, zufrieden
    s.set(25, 15, 'cheek').set(26, 15, 'cheek');
    for (const [x, y, w, h] of [[6, 16, 7, 3], [15, 15, 7, 4], [24, 17, 5, 2]]) s.part((p) => { p.rrect(x, y, w, h, SOIL[1], 1); p.set(x + 1, y, SOIL[2]); }, null);
    return s;
  }
  const leg = (lx, len) => s.part((p) => p.rect(L(lx), 15, 4, 1 + L(len), Pk[1]).rect(L(lx), 15 + L(len), 4, 1, Pk[0]), Pk);
  leg(5, 1 + walk); leg(10, 1 + walk);
  leg(3, 2 - walk); leg(12, 2 - walk);
  s.part((p) => { p.line(2, 4, 1, 2, Pk[1]); p.line(1, 2, 3, 1, Pk[1]); p.set(3, 2, Pk[1]); }, null);   // Ringelschwanz
  shaded(s, Pk, (p, c) => {
    p.rrect(3, 2, 27, 15, c, 4);
    p.rect(28, 7, 4, 7, c);                     // Rüssel
    p.poly([[20, 3], [22, -1], [25, 3]], c);    // Ohr
  });
  s.rect(30, 8, 2, 5, Pk[3]).set(31, 9, Pk[0]).set(31, 11, Pk[0]);
  s.set(22, 1, Pk[1]).set(22, 2, Pk[1]);
  eyeR(s, 24, 6);
  s.set(26, 10, 'cheek').set(27, 10, 'cheek');
  if (matsch) for (const [x, y, w, h] of [[8, 10, 4, 4], [16, 6, 4, 2], [12, 14, 6, 2]]) s.part((p) => { p.rrect(x, y, w, h, SOIL[2], 1); p.set(x, y, SOIL[3]); }, null);
  return s;
}

function huhn(v, { pose = 'steht', walk = 0 } = {}) {
  const s = hd(10, 10), F = v ? HEN_BROWN : CREAM, base = v ? F[2] : 'cream3';
  const peck = pose === 'pickt';
  // Füße
  s.part((p) => { p.rect(6, 17 - L(walk), 2, 2 + L(walk), ORA[2]); p.rect(10, 16 + L(walk), 2, 4 - L(walk), ORA[2]); p.rect(9, 19, 4, 1, ORA[2]); }, null);
  // Schwanz, Körper, Kopf
  s.part((p) => {
    p.poly([[1, 2], [5, 6], [5, 12], [1, 9]], base);
    p.ellipse(9.5, 12.5, 7, 5, base);
    if (peck) p.rrect(12, 10, 7, 8, base, 2); else p.rrect(12, 1, 7, 8, base, 2);
    p.shadeShape(base, F, { depth: 1, highlight: 1 });
  }, F);
  s.part((p) => { p.rrect(6, 10, 6, 4, F[1], 1); p.rect(7, 10, 4, 1, F[2]); }, null);   // Flügel
  const hy = peck ? 10 : 1;
  s.part((p) => { p.rect(14, hy - 1, 2, 2, RED[2]).rect(16, hy - 2, 2, 3, RED[2]); }, null);       // Kamm
  s.part((p) => { p.rect(19, hy + 3, 1, 2, ORA[2]); p.set(18, hy + 3, ORA[3]); }, null);           // Schnabel
  if (!peck) s.rect(17, hy + 6, 2, 2, RED[2]);                                                     // Kehllappen
  s.rect(16, hy + 2, 2, 2, 'eye').set(17, hy + 2, 'eyeHi');
  if (pose === 'flattert') { s.rect(0, 0, 2, 2, 'glint').rect(4, 2, 2, 1, 'glint').set(5, 1, 'glint'); s.rect(7, 8, 2, 2, F[3]).set(6, 7, F[4]); }
  return s;
}

function kueken({ walk = 0 } = {}) {
  const s = hd(10, 8), Y = YEL;
  s.part((p) => { p.rect(6, 14, 2, 2, ORA[2]); p.rect(10 + L(walk), 14, 2, 2, ORA[2]); }, null);
  shaded(s, Y, (p, c) => { p.ellipse(9.5, 10.5, 5, 3.5, c); p.circle(14, 5.5, 3.5, c); p.set(11, 1, c).set(12, 1, c); }, { depth: 1 });
  s.rect(6, 10, 4, 2, Y[1]).set(6, 10, Y[0]);
  s.rect(18, 5, 2, 2, ORA[2]).set(18, 5, ORA[3]);
  s.rect(15, 4, 2, 2, 'eye').set(16, 4, 'eyeHi');
  s.set(15, 7, 'cheek');
  return s;
}

// ================================================================ Hof

function egg(s, x, y) {   // Ei 4×5
  s.part((p) => { p.rrect(x, y, 4, 5, 'cream3', 1); p.rect(x + 3, y + 2, 1, 2, CREAM[1]).set(x + 1, y + 1, 'glint'); }, CREAM);
}

function stall(offen, eier) {
  const s = hd(24, 18), W = WOOD;
  s.part((p) => { p.rect(6, 30, 4, 6, W[1]); p.rect(38, 30, 4, 6, W[1]); }, W);   // Stelzen
  // Rampe
  s.part((p) => { p.rect(2, 30, 18, 2, W[3]); p.rect(2, 31, 18, 1, W[2]); p.set(7, 30, W[1]).set(13, 30, W[1]); }, W);
  // Kasten mit Brettern
  s.part((p) => {
    p.rect(3, 11, 42, 20, W[2]);
    p.shadeShape(W[2], W, { depth: 1, highlight: 1 });
    for (let x = 10; x < 44; x += 8) p.rect(x, 12, 1, 18, W[1]);
  }, W);
  // Tür
  s.rect(6, 16, 12, 14, 'walnut0');
  if (offen) {
    s.rect(7, 17, 10, 13, 'walnut1');
    s.part((p) => { p.rrect(8, 19, 8, 8, 'cream3', 2); p.shadeShape('cream3', CREAM, { depth: 1, highlight: 1 }); }, CREAM);
    s.rect(11, 17, 2, 2, RED[2]).rect(13, 18, 2, 1, RED[2]);
    s.rect(16, 21, 2, 2, ORA[2]);
    s.rect(13, 21, 2, 2, 'eye').set(14, 21, 'eyeHi');
  } else {
    s.part((p) => { p.rect(8, 18, 8, 12, W[1]); p.rect(8, 18, 8, 1, W[2]).rect(9, 23, 6, 1, W[0]); p.set(14, 24, GOLD[2]); }, null);
  }
  // Nest
  s.rect(24, 16, 20, 14, 'walnut1');
  s.part((p) => { p.rrect(24, 22, 20, 8, HAY[2], 2); p.shadeShape(HAY[2], HAY, { depth: 1, highlight: 1 }); for (let x = 26; x < 43; x += 4) p.set(x, 25, HAY[1]); }, null);
  for (let i = 0; i < Math.min(6, eier); i++) egg(s, 26 + (i % 3) * 6, (i < 3 ? 19 : 22) + (i % 2));
  // Dach
  s.part((p) => {
    p.poly([[1, 12], [7, 1], [41, 1], [47, 12]], RED[2]);
    p.pattern(1, 3, 46, 9, RED[1], { kind: 'hstripes', step: 3, only: RED[2] });
    p.rect(8, 2, 32, 1, RED[3]).rect(10, 2, 6, 1, RED[4]);
  }, RED);
  return s;
}

function laden(bell = 0) {
  const s = hd(24, 22), W = WOOD;
  s.part((p) => { p.rect(4, 12, 3, 14, W[1]); p.rect(41, 12, 3, 14, W[1]); }, W);   // Pfosten
  // Tresen
  s.part((p) => {
    p.rect(3, 25, 42, 18, W[2]);
    p.shadeShape(W[2], W, { depth: 1, highlight: 1 });
    p.rect(3, 25, 42, 2, W[3]).rect(4, 25, 3, 1, W[4]);
    p.rect(5, 32, 38, 1, W[1]).rect(5, 38, 38, 1, W[1]);
  }, W);
  // Markise mit Wellenkante
  s.part((p) => {
    for (let i = 0; i < 12; i++) {
      const c = i % 2 ? 'cream3' : RED[2];
      p.rect(1 + i * 4, 3, 4, 9, c);
      if (i % 2 === 0) p.rrect(1 + i * 4, 10, 8, 4, c, 1);
    }
    p.rect(1, 3, 46, 1, RED[3]).rect(1, 4, 46, 1, 'cream2');
    p.rect(1, 2, 46, 1, RED[1]);
  }, RED);
  s.pattern(1, 5, 46, 6, RED[1], { kind: 'stripes', step: 8, only: RED[2] });
  // Glocke
  const bx = 38 + L(bell);
  s.rect(40, 14, 1, 2, STEEL[1]);
  s.part((p) => { p.rrect(bx, 15, 5, 4, GOLD[2], 1); p.rect(bx - 1, 18, 7, 1, GOLD[2]); p.set(bx + 1, 16, GOLD[4]).set(bx + 3, 17, GOLD[1]); }, GOLD);
  s.rect(bx + 2, 20, 2, 1, ORA[1]);
  return s;
}
function ladenWare(kind) {
  const s = hd(24, 22);
  if (kind.startsWith('eier')) {
    const n = kind === 'eier2' ? 3 : 2;
    for (let i = 0; i < n; i++) egg(s, 8 + i * 4, 15 + (i % 2));
    shaded(s, BIRCH, (p, c) => p.rrect(6, 18, 14, 6, c, 1), { depth: 1 });
    s.pattern(7, 19, 12, 4, BIRCH[1], { kind: 'check', step: 1, only: BIRCH[2] });
  } else if (kind.startsWith('milch')) {
    const bottle = (x) => s.part((p) => { p.rect(x, 16, 4, 8, 'cream3'); p.rect(x + 1, 14, 2, 2, 'cream3'); p.rect(x, 13, 4, 1, BLUE[2]); p.rect(x + 3, 17, 1, 6, CREAM[1]).set(x, 17, 'glint'); }, CREAM);
    bottle(24); if (kind === 'milch2') bottle(30);
  } else {
    s.part((p) => { p.circle(38.5, 21, 3.5, CREAM[2]); p.shadeShape(CREAM[2], CREAM, { depth: 1, highlight: 1 }); p.line(36, 20, 40, 23, CREAM[1]); }, CREAM);
  }
  return s;
}

function pfuetze(bubble = -1) {
  const s = hd(30, 8), M = SOIL;
  s.ellipse(30, 11.5, 29, 4.5, M[1]);
  s.ellipse(30, 11, 24, 3, M[2]);
  s.rect(10, 13, 6, 1, M[1]).rect(40, 10, 5, 1, M[1]);
  s.rect(14, 9, 10, 1, M[3]).rect(15, 9, 3, 1, M[4]).rect(36, 11, 2, 1, M[3]);
  if (bubble >= 0) {
    const x = 18 + 12 * bubble;
    s.circle(x + 1, 6, 1.6, M[3]).set(x, 5, M[4]);
    s.rect(40 - 8 * bubble, 6, 2, 2, M[3]);
  }
  return s;
}

function heuhaufen(wackelt) {
  const s = hd(28, 12);
  shaded(s, HAY, (p, c) => { p.ellipse(28, 24, 27, 19, c); }, { depth: 2 });
  for (const [x, y, l] of [[18, 12, 5], [30, 10, 6], [42, 14, 5], [10, 17, 4], [24, 17, 4], [36, 18, 4], [46, 19, 3]]) s.line(x, y, x + 1, y + l, HAY[1]);
  for (const [x, y] of [[14, 9], [22, 7], [34, 6]]) s.rect(x, y, 4, 1, HAY[3]);
  s.rect(4, 22, 48, 1, HAY[1]);
  if (wackelt) { s.rect(20, 1, 3, 1, HAY[2]).set(22, 0, HAY[1]); s.rect(35, 0, 2, 2, HAY[2]); }
  return s;
}

function heuballen(wackelt) {
  const s = hd(16, 10);
  shaded(s, HAY, (p, c) => p.rrect(1, 3, 30, 16, c, 2), { depth: 1 });
  for (const x of [6, 14, 22]) s.rect(x, 6, 1, 9, HAY[1]);
  for (const x of [9, 18, 26]) s.rect(x, 8, 1, 6, HAY[3]);
  s.rect(10, 2, 2, 18, RED[2]).rect(11, 2, 1, 18, RED[1]);   // Schnur
  if (wackelt) { s.rect(8, 0, 2, 1, HAY[2]); s.rect(24, 0, 3, 1, HAY[2]); }
  return s;
}

function rad(s, cx, cy, r, frame) {
  s.part((p) => {
    p.circle(cx, cy, r, TYRE[2]);
    p.shadeEllipse(cx, cy, r, r, [TYRE[0], TYRE[1], TYRE[1], TYRE[2]], { min: 1 });
    p.circle(cx, cy, r * 0.55, STEEL[1]);
    p.circle(cx, cy, r * 0.55 - 1, STEEL[2]);
    p.set(Math.round(cx - r * 0.3), Math.round(cy - r * 0.3), STEEL[3]);
    p.circle(cx, cy, 1.5, STEEL[1]);
    // Profil: kleine Kerben drehen sich mit
    const k = 8;
    for (let i = 0; i < k; i++) {
      const a = (i + frame * 0.5) * (Math.PI * 2 / k);
      p.set(Math.round(cx + Math.cos(a) * (r - 1)), Math.round(cy + Math.sin(a) * (r - 1)), TYRE[2]);
    }
    const a = frame ? 0.9 : -0.6;
    p.set(Math.round(cx + Math.cos(a) * (r * 0.38)), Math.round(cy - Math.sin(a) * (r * 0.38)), 'glint');
  }, TYRE);
}

function traktor({ bob = 0, frame = 0, night = false } = {}) {
  const s = hd(32, 22), Rr = RED, y = -L(bob);
  // Auspuff
  s.part((p) => { p.rect(44, 6 + y, 2, 13, STEEL[1]); p.rect(43, 4 + y, 4, 2, STEEL[2]); }, STEEL);
  // Kabine: Dach, Pfosten, Glas
  shaded(s, Rr, (p, c) => p.rrect(8, 1 + y, 28, 4, c, 1), { depth: 1 });
  s.part((p) => { p.rect(10, 5 + y, 2, 15, 'walnut1'); p.rect(32, 5 + y, 2, 15, 'walnut1'); }, RAMPS.walnut);
  if (night) {
    s.rect(12, 5 + y, 20, 11, 'glassNight');
    s.line(16, 13 + y, 21, 8 + y, 'night3');
  } else {
    s.rect(12, 5 + y, 20, 11, GLASS[2]);
    s.rect(12, 14 + y, 20, 2, GLASS[1]);
    s.line(15, 12 + y, 20, 7 + y, GLASS[4]).line(17, 13 + y, 22, 8 + y, GLASS[3]);
  }
  // Sitz
  s.part((p) => p.rect(14, 15 + y, 7, 3, 'charcoal3'), RAMPS.charcoal);
  // Motorhaube und Rumpf
  s.part((p) => {
    p.rrect(9, 17 + y, 50, 13, Rr[2], 2);
    p.shadeShape(Rr[2], Rr, { depth: 1, highlight: 1 });
    p.rect(10, 19 + y, 47, 1, Rr[3]).rect(11, 19 + y, 4, 1, Rr[4]);
    p.rect(36, 26 + y, 22, 1, Rr[1]);
    for (let x = 40; x < 52; x += 3) p.rect(x, 21 + y, 1, 3, Rr[1]);   // Kühlergitter
  }, Rr);
  s.part((p) => { p.rrect(53, 21 + y, 4, 4, LAMP[2], 1); p.set(54, 22 + y, LAMP[4]); }, LAMP);   // Scheinwerfer
  // Räder (wippen nicht)
  rad(s, 15.5, 31.5, 11, frame);
  rad(s, 51.5, 35.5, 7.5, frame);
  return s;
}

function trog(voll) {
  const s = hd(20, 10), W = WOOD;
  s.part((p) => { p.rect(4, 16, 4, 4, W[1]); p.rect(32, 16, 4, 4, W[1]); }, W);
  if (voll !== 'leer') {
    shaded(s, HAY, (p, c) => {
      p.rrect(4, 4, 32, 6, c, 1);
      if (voll === 'voll') { p.ellipse(13, 4, 6, 3, c); p.ellipse(26, 4, 7, 3, c); }
      else { p.rect(8, 3, 2, 2, c); p.rect(28, 3, 2, 2, c); }
    }, { depth: 1 });
    for (const x of [10, 18, 27]) s.set(x, voll === 'voll' ? 4 : 6, HAY[1]);
  }
  s.part((p) => {
    p.poly([[0, 7], [40, 7], [37, 17], [3, 17]], W[2]);
    p.shadeShape(W[2], W, { depth: 1, highlight: 1 });
    p.rect(1, 7, 38, 2, W[3]).rect(2, 7, 3, 1, W[4]);
    p.rect(4, 12, 32, 1, W[1]);
  }, W);
  return s;
}

function kiste(hopst) {
  const s = new Sprite(28, 24), W = WOOD, o = 4, up = hopst ? 2 : 0;   // 4 px Überstand oben (Pivot)
  const moehre = (x, y) => {
    s.part((p) => { p.rect(x - 1, y - 3, 1, 3, GRN[2]).rect(x + 1, y - 4, 1, 4, GRN[2]).rect(x + 2, y - 2, 1, 2, GRN[2]); }, null);
    s.part((p) => { p.poly([[x - 1, y], [x + 3, y], [x + 1, y + 7]], ORA[2]); p.set(x, y + 1, ORA[3]).set(x + 1, y + 4, ORA[1]); }, ORA);
  };
  moehre(6, o + 2 - up); moehre(12, o); moehre(20, o + 2 - up);
  s.part((p) => {
    p.rect(1, o + 7, 26, 12, W[2]);
    p.shadeShape(W[2], W, { depth: 1, highlight: 1 });
    p.rect(1, o + 7, 26, 1, W[3]).rect(2, o + 7, 3, 1, W[4]);
    p.rect(2, o + 12, 24, 1, W[1]);
    p.set(3, o + 9, W[0]).set(24, o + 9, W[0]).set(3, o + 15, W[0]).set(24, o + 15, W[0]);
  }, W);
  return s;
}

function laterne(zustand) {
  const s = hd(10, 26), M = STEEL;
  s.part((p) => {
    p.rect(8, 18, 4, 32, M[2]); p.rect(8, 18, 1, 32, M[3]); p.rect(11, 18, 1, 32, M[1]);
    p.rect(6, 49, 8, 2, M[1]);
  }, M);
  // Gehäuse mit Dach
  s.part((p) => {
    p.poly([[3, 6], [10, 1], [17, 6]], M[1]); p.rect(9, 0, 2, 2, M[1]);
    p.rect(4, 6, 12, 11, M[1]); p.rect(5, 16, 10, 2, M[1]);
  }, M);
  const g = zustand === 'an' ? LAMP : null;
  if (g) {
    s.rect(6, 7, 8, 9, LAMP[2]).rect(7, 8, 6, 7, LAMP[3]).rect(8, 9, 3, 4, LAMP[4]);
    s.set(9, 9, 'glint');
  } else if (zustand === 'aus.nacht') {
    s.rect(6, 7, 8, 9, 'glassNight').line(7, 14, 11, 8, 'night3');
  } else {
    s.rect(6, 7, 8, 9, GLASS[2]).rect(6, 14, 8, 2, GLASS[1]).line(7, 12, 10, 8, GLASS[4]);
  }
  s.rect(9, 7, 2, 9, M[1]);   // Mittelsprosse
  s.rect(5, 5, 10, 1, M[3]);
  return s;
}

function eierkorb() {
  const s = hd(12, 10), W = WOOD;
  s.part((p) => { p.rect(4, 2, 2, 8, W[1]); p.rect(18, 2, 2, 8, W[1]); p.rect(6, 1, 12, 2, W[1]); }, W);   // Henkel
  egg(s, 5, 5); egg(s, 10, 3); egg(s, 15, 5);
  s.part((p) => {
    p.rrect(1, 9, 22, 10, W[2], 2);
    p.shadeShape(W[2], W, { depth: 1, highlight: 1 });
    p.pattern(2, 11, 20, 7, W[1], { kind: 'check', step: 2, only: W[2] });
    p.rect(1, 9, 22, 2, W[3]);
  }, W);
  return s;
}

function milchkanne() {
  const s = hd(10, 14), M = STEEL;
  s.part((p) => { p.rrect(6, 0, 8, 3, M[1], 1); p.rect(8, 0, 4, 1, M[2]); }, M);   // Deckel
  s.part((p) => {
    p.rect(5, 3, 10, 6, M[2]);
    p.poly([[5, 8], [15, 8], [19, 12], [1, 12]], M[2]);
    p.rrect(1, 11, 18, 16, M[2], 2);
    p.shadeShape(M[2], M, { depth: 1, highlight: 1 });
    p.rect(3, 12, 2, 12, M[3]).set(3, 13, M[4]).rect(16, 12, 1, 13, M[1]);
    p.rect(2, 16, 16, 2, BLUE[2]).rect(2, 16, 16, 1, BLUE[3]);
  }, M);
  return s;
}

function knaeuel() {
  const s = hd(10, 10), Wl = CREAM;
  s.part((p) => { p.line(14, 16, 18, 18, Wl[1]).line(18, 18, 19, 17, Wl[1]); }, null);
  s.part((p) => {
    p.circle(9.5, 9.5, 7.5, Wl[2]);
    p.shadeEllipse(9.5, 9.5, 7.5, 7.5, [Wl[1], Wl[1], Wl[2], Wl[3]], { min: 1 });
    p.line(4, 7, 13, 15, Wl[1]).line(5, 5, 15, 13, Wl[1]).line(9, 3, 16, 10, Wl[1]);
    p.rect(6, 5, 3, 1, 'glint');
  }, Wl);
  return s;
}

// ================================================================ Hand-Dinge, Pose-Zusätze, Ebenen

function itemEier() {        // Herkunft (x-2, y-3), 6×6 log.; Hand bei (4, 6)
  const s = new Sprite(12, 12), W = WOOD;
  s.part((p) => { p.rect(1, 1, 1, 5, W[1]); p.rect(10, 1, 1, 5, W[1]); p.rect(2, 0, 8, 1, W[1]); }, null);
  for (const x of [2, 5, 8]) s.part((p) => { p.rrect(x, 3, 3, 3, 'cream3', 1); p.set(x + 2, 4, CREAM[1]); }, null);
  s.part((p) => { p.rrect(1, 5, 10, 6, W[2], 1); p.rect(1, 5, 10, 1, W[3]); p.rect(2, 8, 8, 1, W[1]); }, W);
  return s;
}
function itemMilch() {       // Herkunft (x-1, y-5), 4×6 log.; Hand (2, 10)
  const s = new Sprite(8, 12), M = STEEL;
  s.part((p) => { p.rect(2, 1, 4, 2, M[1]); p.rrect(1, 3, 6, 8, M[2], 1); p.rect(2, 4, 1, 6, M[3]); p.rect(5, 4, 1, 6, M[1]); p.rect(1, 6, 6, 1, BLUE[2]); }, M);
  return s;
}
function itemMoehre() {      // Herkunft (x-1, y-5), 3×6 log.; Hand (2, 10)
  const s = new Sprite(6, 12);
  s.part((p) => p.rect(1, 1, 1, 3, GRN[2]).rect(3, 0, 1, 4, GRN[2]).rect(4, 2, 1, 2, GRN[3]), null);
  s.part((p) => { p.poly([[1, 4], [5, 4], [3, 11]], ORA[2]); p.set(2, 5, ORA[3]).set(3, 8, ORA[1]); }, ORA);
  return s;
}
function itemWolle() {       // Herkunft (x-1, y-3), 4×4 log.; Hand (2, 6)
  const s = new Sprite(8, 8);
  s.part((p) => { p.circle(3.5, 3.5, 2.6, CREAM[2]); p.set(2, 2, 'glint'); p.line(2, 5, 5, 2, CREAM[1]); }, CREAM);
  s.set(7, 5, CREAM[1]).set(7, 6, CREAM[1]);
  return s;
}

function buerste() {         // Herkunft (hx, hy-1), 3×3 log.; Hand (0, 2)
  const s = new Sprite(8, 8);
  s.part((p) => { p.rrect(1, 1, 6, 3, BLUE[2], 1); p.rect(2, 1, 3, 1, BLUE[3]); }, BLUE);
  s.part((p) => { for (let x = 1; x < 7; x += 1) p.rect(x, 4, 1, 2 + (x % 2), x % 2 ? BIRCH[2] : BIRCH[3]); }, null);
  return s;
}
function overMoehre() { return itemMoehre(); }                                     // Herkunft (hx-1, hy-5)
function overSchleife() {    // Herkunft (hx-1, hy-2), 4×4 log.; Hand (2, 4)
  const s = new Sprite(8, 8);
  s.part((p) => { p.poly([[4, 3], [0, 1], [0, 6]], RED[2]); p.poly([[4, 3], [8, 1], [8, 6]], RED[2]); p.rect(3, 2, 2, 3, RED[3]); }, null);
  s.set(1, 3, RED[1]).set(6, 3, RED[1]);
  return s;
}
function schemel() {          // Herkunft (F.x-3, F.y-2), 7×2 log.; Fußpunkt (6, 4)
  const s = new Sprite(14, 4), W = WOOD;
  s.part((p) => { p.rect(2, 1, 2, 3, W[1]); p.rect(10, 1, 2, 3, W[1]); }, null);
  s.part((p) => { p.rect(0, 0, 14, 2, W[2]); p.rect(0, 0, 14, 1, W[3]); }, null);
  return s;
}
function eimer() {            // Herkunft (F.handR.x, F.y-5), 6×5 log.; Pivot (0, 10)
  const s = new Sprite(12, 10), M = STEEL;
  s.part((p) => {
    p.poly([[2, 1], [12, 1], [11, 10], [3, 10]], M[2]);
    p.shadeShape(M[2], M, { depth: 1, highlight: 1 });
    p.rect(3, 1, 8, 2, 'cream3').set(4, 1, 'glint');
    p.rect(3, 6, 8, 1, M[1]);
  }, null);
  return s;
}
function schere() {           // Herkunft (hx-1, hy-3), 4×5 log.; Hand (2, 6)
  const s = new Sprite(8, 10), M = STEEL;
  s.part((p) => { p.rect(2, 0, 1, 5, M[3]); p.rect(4, 0, 1, 5, M[2]); p.set(3, 4, M[1]); }, null);
  s.part((p) => { p.rrect(0, 5, 3, 3, BLUE[2], 1); p.rrect(4, 5, 3, 3, BLUE[2], 1); p.set(1, 6, BLUE[1]).set(5, 6, BLUE[1]); }, null);
  return s;
}
function koernerschale() {    // Herkunft (handL.x-2, handL.y-3), 3×4 log.; Hand (4, 6)
  const s = new Sprite(6, 8);
  s.part((p) => { p.rect(1, 1, 2, 1, 'sand2'); p.set(3, 0, 'sand2'); p.set(2, 0, 'sand3'); }, null);
  s.part((p) => { p.rrect(0, 2, 6, 4, BIRCH[2], 1); p.rect(0, 2, 6, 1, BIRCH[3]); p.rect(1, 4, 4, 1, BIRCH[1]); }, null);
  return s;
}
function sammelkorb() {       // Herkunft (handL.x-3, handL.y-1), 5×4 log.; Hand (6, 2)
  const s = new Sprite(10, 8), W = WOOD;
  s.part((p) => { p.rrect(0, 0, 10, 6, W[2], 1); p.rect(0, 0, 10, 1, W[3]); p.pattern(1, 2, 8, 3, W[1], { kind: 'check', step: 2, only: W[2] }); p.rect(0, 6, 10, 2, W[1]); }, null);
  return s;
}

/** Matschflecken an den Beinen; Pivot = (F.bx, F.legTop) = HD (0, 4). */
function matschBeine(bw, lh) {
  const s = new Sprite(L(bw), L(lh + 2)), y0 = 4, M = SOIL;
  const fleck = (x, y, w) => { s.rect(x, y, w, 2, M[1]).set(x + (w > 2 ? 1 : 0), y, M[2]); };
  fleck(0, y0 + L(lh - 2), 4);
  fleck(L(bw - 2), y0 + 2, 4);
  fleck(4, y0 + 2, 2);
  fleck(2, y0 - 4, 2);
  return s;
}

// ================================================================ Partikel, Symbole

function particle(name) {
  const p = new Sprite(8, 8);
  switch (name) {
    case 'heu': p.rect(0, 2, 4, 1, HAY[2]).rect(1, 3, 3, 1, HAY[1]).rect(2, 0, 1, 2, HAY[1]); return [p.crop(0, 0, 4, 4), { x: 0, y: 2 }];
    case 'feder': p.rect(0, 0, 4, 2, 'cream3').set(3, 0, 'glint').rect(0, 2, 2, 2, 'greyLight').set(1, 1, CREAM[1]); return [p.crop(0, 0, 4, 4), { x: 0, y: 0 }];
    case 'matsch': p.rrect(0, 0, 4, 4, SOIL[1], 1).set(1, 1, SOIL[2]); return [p.crop(0, 0, 4, 4), { x: 0, y: 0 }];
    case 'wolle': p.circle(3, 3.5, 2.5, CREAM[2]).set(2, 2, 'glint').set(4, 5, CREAM[1]).set(5, 4, CREAM[1]); return [p.crop(0, 0, 6, 6), { x: 2, y: 2 }];
    case 'korn': p.rrect(0, 0, 2, 3, 'sand2', 0).set(0, 0, 'sand3').set(1, 2, 'sand1'); return [p.crop(0, 0, 2, 3), { x: 0, y: 0 }];
    case 'milch': p.rect(0, 1, 2, 2, 'cream3').set(0, 0, 'glint').set(1, 2, CREAM[1]); return [p.crop(0, 0, 2, 3), { x: 0, y: 0 }];
    case 'moehre': p.poly([[0, 0], [6, 1], [0, 3]], ORA[2]).set(1, 1, ORA[3]).rect(6, 0, 2, 1, GRN[2]).set(7, 1, GRN[2]); return [p.crop(0, 0, 8, 3), { x: 2, y: 1 }];
    default: throw new Error(name);
  }
}

function iconScheune() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.poly([[1, 6], [7, 1], [13, 6]], 'roof1');
    p.rect(2, 6, 10, 7, RED[2]);
    p.shadeShape(RED[2], RED, { depth: 1, highlight: 1 });
    p.rect(4, 8, 6, 5, 'cream3');
    p.line(4, 8, 9, 12, RED[2]).line(9, 8, 4, 12, RED[2]);
    p.rect(6, 3, 2, 2, 'cream3');
  }, 'ink');
  return s;
}
function iconEi() {
  const s = new Sprite(14, 14);
  s.part((p) => { p.ellipse(6.5, 7.5, 4.5, 5.5, 'cream3'); p.shadeShape('cream3', CREAM, { depth: 1, highlight: 0 }); p.rect(4, 4, 2, 2, 'glint'); }, CREAM);
  return s;
}
function iconPony() {
  const s = new Sprite(14, 14), B = WOOD;
  s.part((p) => {
    p.rrect(1, 5, 9, 5, B[2], 1); p.rect(1, 10, 2, 3, B[1]).rect(7, 10, 2, 3, B[1]);
    p.rect(8, 2, 3, 5, B[2]); p.rrect(9, 1, 5, 4, B[2], 1);
  }, 'ink');
  s.rect(7, 1, 2, 5, HAY[2]).rect(0, 6, 1, 4, HAY[2]);
  s.set(11, 2, 'eye');
  s.rect(2, 6, 6, 1, B[3]);
  return s;
}

// ================================================================ Blatt

const T = (n) => 'bauernhof:' + n;
// plan/04 §2.3: Typ-Ids samt Präfix, „Doppelpunkte im Frame-Namen sind erlaubt“. sheet.mjs (NAME_RE) lässt
// ':' noch nicht zu; bis das im Werkzeug nachgezogen ist, prüft dieser Builder mit ':' und hängt direkt an.
const NAME_OK = /^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/;
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (!NAME_OK.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '_'), sprite, opts);   // Größen-, Tag- und Folgeprüfung des Werkzeugs
    this.items[this.items.length - 1].name = name;
    return this;
  }
}
const sheet = new Blatt('bauernhof');
const add = (name, spr, opts = {}) => sheet.add(name, spr, opts);
const anim = (tag, sprites, duration) => sprites.forEach((spr, i) => add(`${tag}.${i}`, spr, { tag, duration }));

// Pony
MANES.forEach((M, v) => {
  const b = `${T('pony')}.v${v}`;
  anim(`${b}.steht`, [pony(M), pony(M, { sw: 1 })], 1250);
  add(`${b}.nickt`, pony(M, { nod: 1 }), { logical: [28, 24] });
  add(`${b}.grast`, pony(M, { pose: 'grast' }), { logical: [28, 24] });
  anim(`${b}.lauf`, [pony(M, { walk: 0 }), pony(M, { walk: 1 })], 250);
});
add(T('pony.sattel'), ponySattel(), { logical: [28, 24] });
for (let i = 1; i < BOWS.length; i++) add(T(`pony.schleife.${i}`), ponySchleife(BOWS[i]), { logical: [28, 24] });
add(T('pony.glanz'), ponyGlanz(), { logical: [28, 24] });
// Kuh
for (const voll of [true, false]) {
  const b = `${T('kuh')}.${voll ? 'voll' : 'leer'}`;
  anim(`${b}.steht`, [kuh(voll), kuh(voll, { sw: 1 })], 1400);
  add(`${b}.nickt`, kuh(voll, { nod: 1 }), { logical: [30, 20] });
  add(`${b}.grast`, kuh(voll, { pose: 'grast' }), { logical: [30, 20] });
  anim(`${b}.lauf`, [kuh(voll, { walk: 0 }), kuh(voll, { walk: 1 })], 250);
}
// Schaf
for (const w of ['voll', 'kurz', 'geschoren']) {
  const b = `${T('schaf')}.${w}`;
  add(`${b}.steht`, schaf(w), { logical: [18, 14] });
  add(`${b}.grast`, schaf(w, { pose: 'grast' }), { logical: [18, 14] });
  anim(`${b}.lauf`, [schaf(w, { walk: 0 }), schaf(w, { walk: 1 })], 200);
}
// Schwein
add(T('schwein.steht'), schwein(), { logical: [16, 10] });
anim(T('schwein.lauf'), [schwein({ walk: 0 }), schwein({ walk: 1 })], 200);
add(T('schwein.matsch.steht'), schwein({ matsch: true }), { logical: [16, 10] });
anim(T('schwein.matsch.lauf'), [schwein({ walk: 0, matsch: true }), schwein({ walk: 1, matsch: true })], 200);
add(T('schwein.suhlt'), schwein({ pose: 'suhlt' }), { logical: [16, 10] });
// Huhn, Küken
for (const v of [0, 1]) {
  const b = `${T('huhn')}.v${v}`;
  add(`${b}.steht`, huhn(v), { logical: [10, 10] });
  add(`${b}.pickt`, huhn(v, { pose: 'pickt' }), { logical: [10, 10] });
  add(`${b}.flattert`, huhn(v, { pose: 'flattert' }), { logical: [10, 10] });
  anim(`${b}.lauf`, [huhn(v, { walk: 0 }), huhn(v, { walk: 1 })], 170);
}
add(T('kueken.steht'), kueken(), { logical: [10, 8] });
anim(T('kueken.lauf'), [kueken({ walk: 0 }), kueken({ walk: 1 })], 125);
// Hof
for (const offen of [false, true]) for (let e = 0; e <= 6; e++) add(T(`huehnerstall.${offen ? 'offen' : 'zu'}.eier${e}`), stall(offen, e), { logical: [24, 18] });
add(T('hofladen'), laden(0), { logical: [24, 22] });
anim(T('hofladen.bimmelt'), [laden(0), laden(1)], 125);
for (const k of ['eier1', 'eier2', 'milch1', 'milch2', 'wolle']) add(T(`hofladen.ware.${k}`), ladenWare(k), { logical: [24, 22] });
add(T('matschpfuetze'), pfuetze(), { logical: [30, 8] });
anim(T('matschpfuetze.blubb'), [pfuetze(0), pfuetze(1)], 250);
add(T('heuhaufen'), heuhaufen(false), { logical: [28, 12] });
add(T('heuhaufen.wackelt'), heuhaufen(true), { logical: [28, 12] });
add(T('heuballen'), heuballen(false), { logical: [16, 10] });
add(T('heuballen.wackelt'), heuballen(true), { logical: [16, 10] });
for (const night of [false, true]) {
  const n = night ? '.nacht' : '';
  add(T(`traktor.steht${n}`), traktor({ night }), { logical: [32, 22] });
  anim(T(`traktor.tuckert${n}`), [traktor({ night }), traktor({ night, bob: 1 })], 170);
  anim(T(`traktor.faehrt${n}`), [traktor({ night }), traktor({ night, bob: 1, frame: 1 })], 125);
}
for (const v of ['leer', 'halb', 'voll']) add(T(`futtertrog.${v}`), trog(v), { logical: [20, 10] });
add(T('moehrenkiste'), kiste(false), { pivot: { x: 0, y: 24 } });
add(T('moehrenkiste.hopst'), kiste(true), { pivot: { x: 0, y: 24 } });
for (const z of ['aus', 'an', 'aus.nacht']) add(T(`laterne.${z}`), laterne(z), { logical: [10, 26] });
add(T('eierkorb'), eierkorb(), { logical: [12, 10] });
add(T('milchkanne'), milchkanne(), { logical: [10, 14] });
add(T('wollknaeuel'), knaeuel(), { logical: [10, 10] });
// Hand-Dinge (Pivot = Handpunkt)
add('item.' + T('eier'), itemEier(), { pivot: { x: 4, y: 6 } });
add('item.' + T('milch'), itemMilch(), { pivot: { x: 2, y: 10 } });
add('item.' + T('moehre'), itemMoehre(), { pivot: { x: 2, y: 10 } });
add('item.' + T('wolle'), itemWolle(), { pivot: { x: 2, y: 6 } });
// Pose-Zusätze
add(`pose.${T('pony_pflegen')}.over.buerste`, buerste(), { pivot: { x: 0, y: 2 } });
add(`pose.${T('pony_pflegen')}.over.moehre`, overMoehre(), { pivot: { x: 2, y: 10 } });
add(`pose.${T('pony_pflegen')}.over.schleife`, overSchleife(), { pivot: { x: 2, y: 4 } });
add(`pose.${T('melken')}.over.schemel`, schemel(), { pivot: { x: 6, y: 4 } });
add(`pose.${T('melken')}.over.eimer`, eimer(), { pivot: { x: 0, y: 10 } });
add(`pose.${T('pflegen')}.over.schere`, schere(), { pivot: { x: 2, y: 6 } });
add(`pose.${T('pflegen')}.over.buerste`, buerste(), { pivot: { x: 0, y: 2 } });
add(`pose.${T('streuen')}.over`, koernerschale(), { pivot: { x: 4, y: 6 } });
add(`pose.${T('arbeiten')}.over`, sammelkorb(), { pivot: { x: 6, y: 2 } });
// Figuren-Ebene Matsch
for (const [b, bw, lh] of [['b6x3', 6, 2], ['b6x4', 6, 3], ['b7x5', 7, 4], ['b8x7', 8, 5], ['b8x8', 8, 6]]) {
  add(`fig.beine.${b}.${T('matsch')}`, matschBeine(bw, lh), { pivot: { x: 0, y: 4 } });
}
add(`fig.beine.b8x8.${T('matsch')}.l5`, matschBeine(8, 5), { pivot: { x: 0, y: 4 } });
// Partikel
for (const n of ['heu', 'feder', 'matsch', 'wolle', 'korn', 'milch', 'moehre']) {
  const [spr, pivot] = particle(n);
  add(`p.${T(n)}`, spr, { pivot });
}
// Symbole
add(`icon.${T('scheune')}`, iconScheune());
add(`icon.${T('ei')}`, iconEi());
add(`icon.${T('pony')}`, iconPony());

sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) {
  // Gruppen-Vorschau (Tag und Nacht nebeneinander), weil die Frames sehr verschieden groß sind
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const groups = {};
  for (const it of sheet.items) {
    const k = it.sprite.w >= 40 || it.sprite.h >= 30 ? 'gross' : 'klein';
    (groups[k] = groups[k] || []).push(it.sprite);
  }
  for (const [k, list] of Object.entries(groups)) {
    for (let i = 0; i < list.length; i += 24) {
      const f = join(dir, `bauernhof-${k}-${i / 24}.png`);
      contactSheet(f, list.slice(i, i + 24), { scale: k === 'gross' ? 4 : 6, cols: 8, night: true });
      console.log('Vorschau:', f);
    }
  }
}
