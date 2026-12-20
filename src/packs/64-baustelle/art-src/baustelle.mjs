// HD-Objektblatt „baustelle“ (plan/04 H2 Teil 1): alle Dinge, Teile, Posen-Overlays, Hand-Ding, Helm/Weste,
// Symbole und Partikel des Packs 64-baustelle. Der Ort (ort-baustelle.mjs) gehört nicht hierher.
// Start: node src/packs/64-baustelle/art-src/baustelle.mjs [--vorschau]
// --vorschau schreibt Prüfbögen nach %TEMP%/puppenstube-pixel/baustelle-*.png (Tag und Nacht).
//
// Alle Koordinaten unten in HD-px (1 logischer px = 2 HD-px). „Teil“ = kleiner Frame ohne eigenen Typ, den
// das overlay des Typs mit A.spr(name, x + dx, y + dy) zeichnet; (dx, dy) = logischer Punkt, auf den die
// UNTERE LINKE Ecke des Teil-Frames fällt (Standardanker), gemessen ab (x, y) des Typs (obere linke Ecke).
//
// Frame-Name → Herkunft (20-dinge.js, 00-pack.js)
// ---------------------------------------------------------------------------------------------------------
// baustelle:haus (56×52, drawHaus; Zustand aus s.stufe, s.punkte, s.farbe, s.vorrat, s.kamin, s.on, night, _t0)
//   .grube.<0-2>            stufe 0, n = punkte (Grube tiefer, Erdhaufen wächst)
//   .fundament.<0-2>        stufe 1, n = punkte (Bodenplatte wächst, Schalung, Bewehrung)
//   .mauern.<0-3>           stufe 2, n = min(3, floor(punkte/3)) (2/4/6/8 Ziegelreihen), Gerüst
//   .dach.<0-3>             stufe 3, n = punkte (1-4 Ziegelreihen auf der Lattung)
//   .farbe                  stufe 4 ohne Anstrich (Ziegelwand, ganzes Dach, Richtkranz, Gerüst)
//   .v<f>.fertig            stufe 5 in Hausfarbe f = s.farbe (0-5, FARBEN), Fenster Tag
//   Teile: .schild.v<f> (stufe 0/1, Bauschild) bei (20, 52) · .vorrat.<1-3> (stufe < 2, s.vorrat 1-4/5-8/9-12)
//   bei (46, 52) · .kamin.<1-3> (stufe ≥ 3, s.kamin) bei (40, 15) · .anstrich.v<f>.<0-3> (stufe 4, punkte)
//   bei (4, 47) · .eimer.v<f> (stufe 4) bei (44, 51) · .fenster.nacht / .fenster.an (stufe 5, night bzw. s.on)
//   bei (32, 36) · .winker.v<k>.<0-1> (stufe 5, Arbeitsgang läuft, k = farbe % 3, Tag) bei (32, 36).
//   Staubwölkchen beim Klopfen bleibt Code (R2, 1 Rechteck).
// baustelle:bagger (44×30)  ruhe = 'baustelle:bagger'; Arbeitsgang/benutzt: Tag 'baustelle:bagger.arbeit'
//   (.arbeit.<0-3> = ARM-Phase, Kette läuft mit). Teil .glas.nacht bei (29, 11).
// baustelle:kran (110×100)  'baustelle:kran' = Ruhe mit Laufkatze, Seil und Haken bei RUHE_X/RUHE_Y (Katalog).
//   Bewegt: 'baustelle:kran.leer' + Teile .katze bei (tx-3, 17) · Seil Code R2(x+tx, y+17, 0.5, ry, steel1)
//   · .haken bei (tx-1, 17+ry+4) · .last.<ziegel|dach|farbe> (s._ladung 0/1/2) bei (tx-6, 17+ry+11).
//   Teil .glas.nacht bei (89, 20).
// baustelle:mischer (26×24) Tags 'baustelle:mischer.ruhe' (.ruhe.<0-4>, 3 Bilder/s) und 'baustelle:mischer.an'
//   (.an.<0-4>, Arbeitsgang/benutzt, 10 Bilder/s); Trommelstreifen wandern, an: Öffnung hell, Klecks.
// baustelle:kipper (48×26)  'baustelle:kipper' = Ruhe; Mulde .zu/.halb/.hoch (kipp 0/1/2), je Tag mit 2 Rad-
//   bildern (.zu.<0-1> …). Teil .glas.nacht bei (40, 12).
// baustelle:ziegelstapel (22×14) + Teil .hinweis (schwebender Ziegel bei s._noetig) bei (8, 3 - bob).
// baustelle:ziegel (10×6) · item.baustelle:ziegel (Hand-Ding, Pivot = Handpunkt).
// baustelle:helmkiste (20×14) · .offen (s.open > 0; ragt 1 links, 3 oben hinaus → Pivot).
// baustelle:sandhaufen (30×12) · baustelle:kieshaufen (28×12).
// baustelle:sitzbagger (18×16) · Tag .an (.an.<0-1>, Schaufel nickt; benutzt/Arbeitsgang).
// baustelle:schubkarre (20×12) · Tag .an (.an.<0-1>, Rad dreht).
// baustelle:bauwagen (40×28; Ofenrohr 3 oben, Deichsel 1 links → Pivot) · .offen (s.open > 0).
//   Teil .glas.nacht bei (23, 16).
// baustelle:bauarbeiter (14×26, Fahne ragt 3 rechts → Pivot) .v<n> (o.state.variant 0 Fahne, 1 Hammer, 2 Brett),
//   .v0.fahne (Fahne hoch), .v1.hau (Hammer oben), Tag .v<n>.winkt (.v<n>.winkt.<0-1>, Antippen/Abklatschen).
// baustelle:laterne (10×24) · .an (s.on).
// baustelle:tor (30×34) · .offen (s.open > 0).   baustelle:wegweiser (14×28).
// baustelle:rundum.<0-1> + Tag 'baustelle:rundum' (Rundumlicht 3×2, s._noetig) bei bagger (32, 2),
//   kran (99, 2), mischer (20, 9), kipper (38, 5).
// charLayers: fig.rumpf.<b6x3|b6x4|b7x5|b8x7|b8x8>.baustelle:weste (Pivot = Rumpf oben links),
//   fig.kopf.<k8|k9|k10>.baustelle:helm (Pivot = Kopfmitte oben ohne Umriss, wie fig.kopf.<k> im Kern, hd/figuren).
// Posen-Overlays (Werkzeug an F.handR, Pivot = Handpunkt): pose.baustelle:schaufeln.over, :tragen.over,
//   :mauern.over, :haemmern.over, :streichen.over, :steuern.over.
// Partikel: p.baustelle:staub, p.baustelle:kies, p.baustelle:ziegelchen, p.baustelle:helmchen,
//   p.baustelle:farbe.<0-5> (FARBEN-Index aus p.color; Rückfall .1 = blau).
// Symbole: icon.baustelle:helm, icon.baustelle:ziegel.
import { Sprite, RAMPS, PAL, hd, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const ID = 'baustelle';
const N = (k) => `${ID}:${k}`;

// ------------------------------------------------------------------ Rampen (nur PAL-Farben)
const R_ = RAMPS;
const GELB = R_.gold;                                   // Maschinengelb (Spiel: mix(gelb, orange, .3))
const GELB_D = [R_.gold[0], R_.gold[0], R_.gold[1], R_.gold[2], R_.gold[3]];
const OR = R_.orange;
const ST = R_.steel;
const GUMMI = R_.charcoal;
const BETON = [R_.stone[0], R_.stone[1], R_.stone[3], R_.stone[4], R_.cream[3]];
const ZIEGEL = [R_.brick[0], R_.brick[1], R_.orange[1], R_.red[3], R_.red[4]];   // Mitte ≈ #d9714f
const MOERTEL = R_.stone[4];
const ERDE = R_.soil;
const SAND = R_.sand;
const KIES = R_.stone;
const HOLZ = R_.wood;
const GLAS = R_.glass;
const NGLAS = [R_.night[0], R_.night[1], PAL.glassNight, R_.night[3], R_.night[4]];
const LAMPE = R_.lamp;
const WAGEN = R_.green;
const KARRE = R_.green;
const INNEN = [R_.stone[0], R_.stone[0], R_.stone[1], R_.stone[2], R_.stone[3]];
const DACH = R_.roof;
const ROT = R_.red, BLAU = R_.blue, CREME = R_.cream;
const HAUT = [R_.skin, R_.skinTan, R_.skinBrown];
const HEMD = [R_.blue, R_.teal, R_.lilac];
const HOSE = [
  [R_.blue[0], R_.blue[0], R_.blue[1], R_.blue[2], R_.blue[3]],
  [R_.leaf[0], R_.leaf[0], R_.leaf[1], R_.leaf[2], R_.leaf[3]],
  [R_.walnut[0], R_.walnut[0], R_.walnut[1], R_.walnut[2], R_.walnut[3]],
];
const STIEFEL = R_.walnut;
// Hausfarben FARBEN (00-pack.js) als Rampen: Mitte = nächster Rampenton zur Spielfarbe
const WAND = [
  R_.pink,                                                                  // #f4a7b9
  [R_.blue[0], R_.blue[2], R_.blue[3], R_.blue[4], CREME[4]],               // #8ec9e8
  R_.yellow,                                                                // #f7d76a
  [R_.green[0], R_.green[2], R_.green[3], R_.green[4], CREME[3]],           // #9ed99a
  [R_.lilac[0], R_.lilac[2], R_.lilac[3], R_.lilac[4], R_.lavender[4]],     // #c6a8ea
  [R_.orange[0], R_.orange[2], R_.orange[3], R_.orange[4], CREME[3]],       // #f8b98a
];
const REFLEX = LAMPE[3];

// ------------------------------------------------------------------ Helfer
/** Pixel nur dort setzen, wo die Maske (Farbliste) passt. */
function paintWhere(s, fn, test) {
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const c = s.get(x, y);
    if (c !== null && test(x, y, c)) s.set(x, y, fn(x, y, c));
  }
}
/** Farbe eine Stufe dunkler innerhalb der Rampe (Umriss bleibt). */
function darker(ramp, c) {
  const i = ramp.indexOf(c);
  return i > 1 ? ramp[i - 1] : i === 1 ? ramp[1] : c;
}
/** Rad 7×7 logisch an (lx, ly) logisch; dreh verschiebt die Radmutter. */
function rad(s, lx, ly, dreh) {
  const cx = lx * 2 + 6.5, cy = ly * 2 + 6.5;
  s.part((p) => {
    p.shadeEllipse(cx, cy, 5.6, 5.6, GUMMI, { min: 1 });
    p.shadeEllipse(cx, cy, 2.7, 2.7, ST, { min: 1 });
    p.set(cx - 0.5, cy - 0.5, ST[1]);
    const a = dreh ? 0.9 : -2.3;
    p.set(Math.round(cx + Math.cos(a) * 4.2 - 0.5), Math.round(cy + Math.sin(a) * 4.2 - 0.5), GUMMI[4]);
  }, GUMMI);
}
/** Rundumlicht 3×2 logisch (6×4 HD), an = heller Blitz. */
function rundum(an) {
  const s = new Sprite(6, 4);
  if (an) s.ascii(['.aLLa.', 'aLWLLa', 'aLLLLa', 'kkkkkk'], { a: OR[1], L: LAMPE[2], W: LAMPE[4], k: ST[1] });
  else s.ascii(['.aooa.', 'aoOooa', 'aoooOa', 'kkkkkk'], { a: OR[0], o: OR[1], O: OR[2], k: ST[1] });
  return s;
}
/** Fensterglas mit Glanz (Tag) bzw. Nachtglas, Rechteck HD (x, y, w, h). */
function glas(p, x, y, w, h, night) {
  const g = night ? NGLAS : GLAS;
  p.rect(x, y, w, h, g[2]);
  p.rect(x, y, w, 1, g[1]);
  p.rect(x, y, 1, h, g[1]);
  if (!night) {
    p.line(x + 2, y + h - 2, x + Math.min(w - 2, h - 2) + 1, y + 1, g[3]);
    p.line(x + 3, y + h - 2, x + Math.min(w - 2, h - 2) + 2, y + 1, g[3]);
    p.set(x + 2, y + 2, g[4]);
  } else {
    p.line(x + 2, y + h - 2, x + Math.min(w - 2, h - 2) + 1, y + 1, g[3]);
  }
}

// =============================================================================== Haus 56×52 → 112×104
const HW = 112, HH = 104;
/** Erdgrube (stufe 0), Tiefe d logisch. */
function grube(s, d) {
  s.part((p) => {
    const top = HH - d * 2;
    p.rect(9, top + 1, 94, d * 2 - 1, ERDE[1]);
    p.rect(9, top + 1, 94, 1, ERDE[2]);
    p.rect(9, top + 2, 94, 1, ERDE[3]);
    for (let i = 0; i < 9; i++) p.set(16 + i * 10 + (i % 2) * 3, top + 4 + (i % 3), ERDE[0]);
    if (d >= 4) p.dither(10, HH - 3, 92, 3, ERDE[0], { only: ERDE[1] });
  }, ERDE);
}
function pflock(p, x) {
  p.rect(x, 82, 2, 22, HOLZ[2]);
  p.rect(x + 1, 82, 1, 22, HOLZ[1]);
  p.set(x, 80, HOLZ[3]).set(x + 1, 81, HOLZ[2]).set(x, 81, HOLZ[3]);
}
function schnur(s) {
  s.part((p) => { pflock(p, 4); pflock(p, 106); }, HOLZ);
  for (let x = 6; x < 106; x++) {
    const c = Math.floor((x - 6) / 6) % 2 ? CREME[3] : ROT[2];
    s.set(x, 83, c).set(x, 84, Math.floor((x - 6) / 6) % 2 ? CREME[1] : ROT[1]);
  }
}
/** Bodenplatte bis Breite w logisch. */
function platte(s, w) {
  s.part((p) => {
    p.rect(5, 95, w * 2 - 2, 8, BETON[2]);
    p.rect(5, 95, w * 2 - 2, 1, BETON[3]);
    p.rect(5, 96, 1, 7, BETON[3]);
    p.rect(5, 101, w * 2 - 2, 2, BETON[1]);
    p.rect(w * 2 + 1, 96, 2, 7, BETON[1]);
    p.set(7, 95, BETON[4]);
  }, BETON);
}
/** Ziegelwand, rows Reihen von unten (je 6 HD-px), Reihe r: y = 88 - 6r. */
function ziegelwand(p, rows) {
  for (let r = 0; r < rows; r++) {
    const y0 = 88 - r * 6;
    p.rect(9, y0, 94, 5, ZIEGEL[2]);
    p.rect(9, y0 + 5, 94, 1, MOERTEL);
    p.rect(9, y0, 94, 1, ZIEGEL[3]);
    p.rect(9, y0 + 4, 94, 1, ZIEGEL[1]);
    const off = r % 2 ? 6 : 0;
    for (let x = 9 + off; x < 103; x += 12) {
      if (x > 9) { p.rect(x, y0, 1, 5, MOERTEL); p.set(x - 1, y0 + 1, ZIEGEL[1]).set(x - 1, y0 + 2, ZIEGEL[1]).set(x - 1, y0 + 3, ZIEGEL[1]); }
    }
  }
}
/** Tür- und Fensteröffnung (Innenraum), nur unterhalb von top (HD). */
function oeffnungen(p, top) {
  const loch = (x0, y0, x1, y1) => {
    const a = Math.max(y0, top);
    if (a >= y1) return;
    p.rect(x0, a, x1 - x0, y1 - a, INNEN[2]);
    p.rect(x0, a, x1 - x0, 2, INNEN[1]);
    p.rect(x0, a, 2, y1 - a, INNEN[1]);
    p.rect(x1 - 1, a + 2, 1, y1 - a - 2, INNEN[3]);
  };
  loch(20, 60, 40, 94);
  loch(66, 52, 88, 72);
}
function geruest(s) {
  s.part((p) => {
    for (const x of [106, 110]) { p.rect(x, 32, 2, 72, HOLZ[1]); p.rect(x, 32, 1, 72, HOLZ[2]); }
    for (const y of [60, 84]) { p.rect(104, y, 8, 2, HOLZ[3]); p.rect(104, y + 1, 8, 1, HOLZ[2]); }
    p.line(106, 64, 111, 82, HOLZ[1]);
  }, null);
}
/** Dach: rows Reihen (0-6) mit Ziegeln, darüber Lattung und Sparren. */
const DACH_POLY = [[2, 40], [42, 4], [70, 4], [110, 40]];
function dach(s, rows) {
  const m = new Sprite(HW, HH);
  m.poly(DACH_POLY, '#000000');
  const inRoof = (x, y) => m.get(x, y) !== null;
  // Lattung und Sparren (dort, wo noch keine Ziegel liegen)
  s.part((p) => {
    const lattTop = 40 - rows * 6;
    for (let y = 4; y < lattTop; y++) for (let x = 0; x < HW; x++) {
      if (!inRoof(x, y)) continue;
      const edge = !inRoof(x - 3, y) || !inRoof(x + 3, y);
      const latte = (40 - y) % 6 === 2 || (40 - y) % 6 === 3;
      if (edge) p.set(x, y, !inRoof(x - 1, y) || !inRoof(x + 1, y) ? HOLZ[1] : HOLZ[2]);
      else if (latte) p.set(x, y, (40 - y) % 6 === 3 ? HOLZ[3] : HOLZ[1]);
      else if (x === 56 || x === 55) p.set(x, y, HOLZ[2]);
    }
  }, null);
  if (!rows) return;
  s.part((p) => {
    for (let k = 0; k < rows; k++) {
      const y0 = 34 - k * 6;
      for (let y = y0; y < y0 + 6; y++) for (let x = 0; x < HW; x++) {
        if (!inRoof(x, y)) continue;
        let c = DACH[2];
        const dy = y - y0;
        if (dy === 5) c = DACH[1];
        else if (dy === 0) c = k === rows - 1 ? DACH[3] : DACH[2];
        else if ((x + (k % 2) * 5) % 10 === 0 && dy > 0) c = DACH[1];
        else if (dy === 1 && (x + (k % 2) * 5) % 10 === 1) c = DACH[3];
        p.set(x, y, c);
      }
    }
    if (rows >= 6) { p.rect(43, 4, 26, 1, DACH[3]); p.set(45, 4, DACH[4]); }
  }, DACH);
}
function richtkranz(s) {
  s.part((p) => {
    p.ellipse(56, 2.5, 4, 2.5, R_.leaf[2]);
    p.set(54, 1, R_.leaf[3]).set(55, 1, R_.leaf[3]).set(57, 3, R_.leaf[1]).set(58, 4, R_.leaf[1]);
    p.set(52, 4, ROT[2]).set(52, 5, ROT[2]).set(51, 6, ROT[1]);
    p.set(60, 4, BLAU[2]).set(60, 5, BLAU[2]).set(61, 6, BLAU[1]);
  }, R_.leaf);
}
function vollwand(s) {
  s.part((p) => { ziegelwand(p, 9); oeffnungen(p, 40); }, ZIEGEL);
}

function hausGrube(n) {
  const s = hd(56, 52);
  grube(s, 2 + n * 2);
  schnur(s);
  if (n > 0) {
    s.part((p) => {
      const top = 96 - n * 4;
      p.ellipse(100, 104, 9, 104 - top, ERDE[2]);
      p.rect(90, 104, 22, 1, null);
      p.shadeShape(ERDE[2], ERDE, { depth: 2, highlight: 1 });
      p.set(97, top + 1, ERDE[4]);
    }, ERDE);
    for (let y = 104; y < HH + 2; y++) for (let x = 0; x < HW; x++) if (y >= HH) s.set(x, y, null);
  }
  return s;
}
function hausFundament(n) {
  const s = hd(56, 52);
  const wP = Math.max(8, Math.round((52 * (n + 1)) / 4));
  s.part((p) => {
    for (const x of [2, 106]) { p.rect(x + 1, 91, 2, 13, HOLZ[2]); p.rect(x + 2, 91, 1, 13, HOLZ[1]); p.set(x + 1, 91, HOLZ[3]); }
  }, HOLZ);
  platte(s, wP);
  for (let i = 0; i < 4; i++) {
    const x = 20 + i * 24;
    if (x + 2 > 4 + wP * 2) continue;
    s.rect(x, 90, 2, 5, ST[1]).set(x, 90, ST[3]);
  }
  return s;
}
function hausMauern(n) {
  const s = hd(56, 52);
  const rows = 2 + n * 2;
  platte(s, 52);
  s.part((p) => { ziegelwand(p, rows); oeffnungen(p, 94 - rows * 6); }, ZIEGEL);
  geruest(s);
  return s;
}
function hausDach(n) {
  const s = hd(56, 52);
  platte(s, 52);
  vollwand(s);
  geruest(s);
  dach(s, n + 1);
  return s;
}
function hausFarbe() {
  const s = hausDach(5);
  richtkranz(s);
  return s;
}
function fensterRahmen(p, night, an) {
  // Fenster 13×11 logisch an (32, 25) → HD 64..90 × 50..72, Rahmen creme, Glas, Kreuz
  p.rect(65, 51, 24, 20, CREME[2]);
  if (an) { p.rect(67, 53, 20, 16, LAMPE[2]); p.rect(67, 53, 20, 2, LAMPE[1]); p.rect(68, 56, 3, 2, LAMPE[4]); }
  else glas(p, 67, 53, 20, 16, night);
  p.rect(76, 53, 2, 16, CREME[3]);
  p.rect(67, 60, 20, 2, CREME[3]);
}
function hausFertig(f) {
  const W = WAND[f];
  const s = hd(56, 52);
  platte(s, 52);
  s.part((p) => {
    p.rect(9, 41, 94, 53, W[2]);
    p.rect(9, 41, 94, 2, W[3]);
    p.rect(9, 43, 1, 47, W[3]);
    p.rect(9, 90, 94, 4, W[1]);
    p.rect(101, 43, 2, 47, W[1]);
    p.set(11, 41, W[4]);
  }, W);
  dach(s, 6);
  richtkranz(s);
  // Tür
  s.part((p) => {
    p.rect(21, 63, 18, 31, HOLZ[2]);
    p.rect(21, 63, 18, 1, HOLZ[3]);
    p.rect(21, 63, 1, 31, HOLZ[3]);
    p.rect(37, 64, 2, 30, HOLZ[1]);
    p.rect(24, 67, 11, 10, HOLZ[1]); p.rect(25, 68, 9, 8, HOLZ[3]); p.rect(25, 68, 9, 1, HOLZ[4]);
    p.rect(24, 80, 11, 10, HOLZ[1]); p.rect(25, 81, 9, 8, HOLZ[2]);
    p.rect(34, 78, 2, 2, R_.yellow[2]).set(34, 78, R_.yellow[4]);
  }, HOLZ);
  // Fenster und Blumenkasten
  s.part((p) => fensterRahmen(p, false, false), 'inkSoft');
  s.part((p) => {
    p.rect(63, 73, 28, 3, HOLZ[1]); p.rect(63, 73, 28, 1, HOLZ[2]);
  }, HOLZ);
  for (const [x, c] of [[66, R_.pink], [74, R_.yellow], [84, ROT]]) {
    s.rect(x, 70, 3, 2, R_.leaf[2]).rect(x + 1, 68, 2, 2, c[2]).set(x + 1, 68, c[3]);
  }
  return s;
}
// Teile des Hauses
function hausSchild(f) {
  const s = new Sprite(32, 60);                  // logisch (20, 22) .. (36, 52)
  s.part((p) => { p.rect(15, 24, 2, 36, HOLZ[2]); p.rect(16, 24, 1, 36, HOLZ[1]); }, HOLZ);
  s.part((p) => {
    p.rect(1, 1, 30, 24, CREME[3]);
    p.rect(1, 1, 30, 1, CREME[4]);
    p.rect(1, 23, 30, 2, CREME[1]);
    p.rect(29, 2, 2, 22, CREME[1]);
  }, CREME);
  const W = WAND[f];
  s.part((p) => {
    p.rect(9, 13, 14, 9, W[2]);
    p.rect(9, 13, 14, 1, W[3]);
    p.rect(14, 16, 4, 6, HOLZ[2]);
  }, W);
  s.part((p) => { p.poly([[6, 13], [16, 5], [26, 13]], DACH[2]); p.rect(9, 11, 14, 2, DACH[1]); }, DACH);
  return s;
}
function hausVorrat(n) {
  const hv = 1 + n * 2;                        // 3, 5, 7 logisch
  const s = new Sprite(18, hv * 2);
  s.part((p) => {
    for (let r = 0; r * 4 < hv * 2 - 2; r++) {
      const y = hv * 2 - 5 - r * 4;
      p.rect(1, y, 16, 3, ZIEGEL[2]);
      p.rect(1, y, 16, 1, ZIEGEL[3]);
      p.rect(1, y + 3, 16, 1, MOERTEL);
      p.rect(r % 2 ? 5 : 9, y, 1, 3, MOERTEL);
    }
    p.rect(1, hv * 2 - 2, 16, 1, ZIEGEL[1]);
  }, ZIEGEL);
  return s;
}
function hausKamin(k) {
  const h = 4 + k * 2;                          // logisch
  const s = new Sprite(10, h * 2);
  s.part((p) => {
    p.rect(1, 3, 8, h * 2 - 3, ZIEGEL[2]);
    for (let y = 5; y < h * 2; y += 4) { p.rect(1, y, 8, 1, MOERTEL); p.set(((y / 4) | 0) % 2 ? 3 : 6, y - 2, MOERTEL); }
    p.rect(1, 3, 1, h * 2 - 3, ZIEGEL[3]);
    p.rect(8, 3, 1, h * 2 - 3, ZIEGEL[1]);
    p.rect(0, 1, 10, 2, BETON[2]); p.rect(0, 1, 10, 1, BETON[3]);
  }, ZIEGEL);
  return s;
}
const ANSTRICH = [0, 1, 2, 3].map((pk) => Math.min(48, Math.round((48 * (pk + 1)) / 5)));
function hausAnstrich(f, n) {
  const W = WAND[f], wp = ANSTRICH[n];
  const s = new Sprite(wp * 2, 54);             // logisch (4, 20) .. (4 + wp, 47) → HD 8..8+2wp × 40..94
  s.rect(0, 0, wp * 2, 54, W[2]);
  s.rect(0, 0, wp * 2, 2, W[3]);
  s.rect(0, 50, wp * 2, 4, W[1]);
  // Rollkante rechts (frische Farbe), sparsam gedithert
  s.dither(wp * 2 - 2, 2, 2, 48, W[3]);
  // Öffnungen bleiben frei (Tür 20..40 × 60..94, Fenster 66..88 × 52..72 im Haus → hier −8/−40)
  for (const [x0, y0, x1, y1] of [[12, 20, 32, 54], [58, 12, 80, 32]]) {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) s.set(x, y, null);
  }
  // Umriss am oberen Rand ist die Ziegelwand; nur die Kanten zur Öffnung leicht absetzen
  return s;
}
function hausEimer(f) {
  const W = WAND[f];
  const s = new Sprite(12, 12);
  s.part((p) => {
    p.rect(1, 2, 10, 9, CREME[3]);
    p.rect(9, 3, 2, 8, CREME[1]);
    p.rect(1, 2, 10, 2, W[2]);
    p.rect(2, 2, 3, 1, W[3]);
  }, CREME);
  s.line(2, 1, 9, 1, ST[1]);
  return s;
}
function hausFenster(art) {
  const s = new Sprite(26, 22);                 // logisch (32, 25)..(45, 36)
  s.part((p) => {
    p.rect(1, 1, 24, 20, CREME[2]);
    if (art === 'an') { p.rect(3, 3, 20, 16, LAMPE[2]); p.rect(3, 3, 20, 2, LAMPE[1]); p.rect(4, 6, 3, 2, LAMPE[4]); }
    else glas(p, 3, 3, 20, 16, true);
    p.rect(12, 3, 2, 16, CREME[3]);
    p.rect(3, 10, 20, 2, CREME[3]);
  }, 'inkSoft');
  return s;
}
function hausWinker(k, n) {
  const H = HAUT[k], s = new Sprite(26, 22);
  // Kopf mit Haaren, Schultern im Fensterrahmen, winkende Hand rechts
  s.part((p) => { p.rect(4, 16, 12, 5, HEMD[k][2]); p.rect(4, 16, 12, 1, HEMD[k][3]); }, HEMD[k]);
  s.part((p) => {
    p.rrect(5, 6, 10, 10, H[2], 2);
    p.rect(6, 7, 3, 1, H[3]);
    p.rrect(5, 4, 10, 4, R_.hairBrown[2], 1);
    p.rect(6, 4, 4, 1, R_.hairBrown[3]);
    p.eye(7, 9, { w: 1, h: 2 }); p.eye(12, 9, { w: 1, h: 2 });
    p.set(7, 9, 'eye').set(12, 9, 'eye');
    p.set(6, 12, 'cheek').set(13, 12, 'cheek');
    p.rect(9, 13, 2, 1, 'mouth');
  }, H);
  s.part((p) => {
    const y = n ? 5 : 3;
    p.rect(18, y + 4, 3, 6, HEMD[k][2]);
    p.rrect(17, y, 5, 5, H[2], 1);
    p.set(18, y + 1, H[3]);
  }, H);
  return s;
}

// =============================================================================== Bagger 44×30 → 88×60
const ARM = [[7, 14, 8, 0], [10, 22, 6, 0], [4, 10, 8, 1], [3, 8, 3, 2]];
function bagger(ph, kt) {
  const s = hd(44, 30);
  const a = ARM[ph], by = a[0], sy = a[1], sx = a[2];
  // Ketten
  s.part((p) => {
    p.rrect(25, 47, 60, 12, GUMMI[2], 5);
    p.rect(27, 47, 56, 1, GUMMI[3]);
    p.rect(27, 57, 56, 1, GUMMI[1]);
    for (let x = 27 + (kt ? 3 : 0); x < 83; x += 6) { p.set(x, 47, GUMMI[1]); p.set(x, 58, GUMMI[0]); }
    for (let i = 0; i < 4; i++) {
      const cx = 33 + i * 15 + (kt ? 1 : 0);
      p.shadeEllipse(cx, 52.5, 3, 3, ST, { min: 1 });
    }
  }, GUMMI);
  // Unterwagen/Oberwagen
  s.part((p) => {
    p.rect(33, 29, 50, 18, GELB[2]);
    p.rect(33, 29, 50, 2, GELB[3]);
    p.rect(33, 43, 50, 2, GELB[1]);
    p.rect(77, 27, 6, 18, GELB[1]);
    p.rect(78, 28, 4, 1, GELB[2]);
    for (let y = 33; y < 41; y += 3) p.rect(70, y, 5, 1, GELB[1]);
    p.set(35, 29, GELB[4]);
  }, GELB);
  // Kabine
  s.part((p) => {
    p.rrect(55, 5, 24, 25, GELB[2], 2);
    p.rect(57, 5, 20, 1, GELB[3]);
    p.rect(55, 7, 1, 21, GELB[3]);
    p.rect(77, 7, 2, 22, GELB[1]);
    glas(p, 58, 8, 18, 14, false);
    p.rect(58, 8, 18, 1, GELB[1]);
  }, GELB);
  // Ausleger (senkrecht), Arm (waagerecht), Hydraulik
  s.part((p) => {
    p.rect(45, by * 2 + 1, 10, 30 - by * 2 - 1, GELB[2]);
    p.rect(45, by * 2 + 1, 1, 30 - by * 2 - 1, GELB[3]);
    p.rect(53, by * 2 + 1, 2, 30 - by * 2 - 1, GELB[1]);
    p.rect(sx * 2 + 1, by * 2 + 1, 48 - sx * 2 + 6, 6, GELB[2]);
    p.rect(sx * 2 + 1, by * 2 + 1, 48 - sx * 2 + 6, 2, GELB[3]);
    p.rect(sx * 2 + 1, by * 2 + 6, 48 - sx * 2 + 6, 1, GELB[1]);
    p.set(sx * 2 + 2, by * 2 + 1, GELB[4]);
  }, GELB);
  s.rect(sx * 2 + 8, by * 2 + 8, 24, 2, ST[3]).rect(sx * 2 + 8, by * 2 + 9, 24, 1, ST[1]);
  s.rect(sx * 2 + 8, by * 2 + 8, 10, 2, ST[2]);
  // Stiel
  s.part((p) => {
    p.rect(sx * 2 + 1, by * 2 + 5, 6, (sy - by) * 2 - 2, GELB_D[2]);
    p.rect(sx * 2 + 1, by * 2 + 5, 1, (sy - by) * 2 - 2, GELB_D[3]);
  }, GELB_D);
  // Schaufel
  s.part((p) => {
    const x = sx * 2 - 6, y = sy * 2;
    if (a[3] === 2) {
      p.poly([[x + 1, y - 1], [x + 15, y - 1], [x + 13, y + 9], [x + 3, y + 9]], ST[2]);
      p.shadeShape(ST[2], ST, { depth: 1, highlight: 1 });
      p.rect(x + 4, y + 7, 8, 2, ST[1]);
    } else {
      p.poly([[x + 1, y + 1], [x + 15, y + 1], [x + 15, y + 8], [x + 9, y + 11], [x + 3, y + 11], [x + 1, y + 8]], ST[2]);
      p.shadeShape(ST[2], ST, { depth: 1, highlight: 1 });
      p.rect(x + 3, y + 12, 2, 1, ST[2]).rect(x + 7, y + 12, 2, 1, ST[2]).rect(x + 11, y + 11, 2, 1, ST[2]);
    }
  }, ST);
  if (a[3] === 1) s.part((p) => { p.ellipse(sx * 2 + 2, sy * 2, 6, 2.5, SAND[2]); p.rect(sx * 2 - 4, sy * 2 + 1, 13, 3, null); p.set(sx * 2, sy * 2 - 2, SAND[4]); }, SAND);
  if (a[3] === 2) {
    s.part((p) => {
      p.rect(sx * 2 - 3, sy * 2 + 10, 4, 4, SAND[2]); p.rect(sx * 2 - 2, sy * 2 + 15, 3, 3, SAND[2]);
      p.set(sx * 2 + 2, sy * 2 + 13, SAND[3]).set(sx * 2 - 4, sy * 2 + 18, SAND[1]);
    }, SAND);
  }
  return s;
}
function baggerGlasNacht() {
  const s = new Sprite(18, 14);                 // Fenster logisch (29, 4)..(38, 11)
  glas(s, 0, 0, 18, 14, true);
  s.rect(0, 0, 18, 1, GELB[1]);
  return s;
}

// =============================================================================== Kran 110×100 → 220×200
const RUHE_X = 44, RUHE_Y = 20;
function kranKatze() {
  const s = new Sprite(14, 6);
  s.part((p) => {
    p.rect(1, 1, 12, 4, ST[1]); p.rect(1, 1, 12, 1, ST[2]);
    p.set(3, 0, ST[2]).set(10, 0, ST[2]);
  }, ST);
  return s;
}
function kranHaken() {
  const s = new Sprite(6, 8);                   // Haken: Block 3×2 logisch, darunter der Haken
  s.part((p) => { p.rect(1, 1, 4, 3, OR[2]); p.rect(1, 1, 4, 1, OR[3]); }, OR);
  s.rect(3, 5, 1, 2, ST[1]).rect(1, 6, 1, 1, ST[1]).rect(2, 7, 2, 1, ST[1]);
  return s;
}
function kranLast(art) {
  const s = new Sprite(26, 18);                 // logisch (tx-6, hy+2)..(tx+7, hy+11)
  s.line(12, 0, 4, 5, ST[1]).line(13, 0, 21, 5, ST[1]);
  s.part((p) => { p.rect(1, 15, 24, 2, HOLZ[2]); p.rect(1, 15, 24, 1, HOLZ[3]); p.rect(3, 16, 3, 1, HOLZ[1]); p.rect(20, 16, 3, 1, HOLZ[1]); }, HOLZ);
  if (art === 'ziegel') {
    s.part((p) => {
      for (let r = 0; r < 3; r++) {
        const y = 5 + r * 3;
        p.rect(3, y, 20, 3, ZIEGEL[2]); p.rect(3, y, 20, 1, ZIEGEL[3]);
        p.rect(r % 2 ? 9 : 13, y, 1, 3, MOERTEL); p.rect(r % 2 ? 19 : 7, y, 1, 3, MOERTEL);
      }
    }, ZIEGEL);
  } else if (art === 'dach') {
    s.part((p) => {
      for (let r = 0; r < 4; r++) { const y = 5 + r * 2 + (r > 1 ? 1 : 0); p.rect(3, y, 20, 2, DACH[2]); p.rect(3, y + 1, 20, 1, DACH[1]); }
      p.rect(3, 5, 20, 1, DACH[3]);
    }, DACH);
  } else {
    for (const x of [3, 13]) {
      s.part((p) => {
        p.rect(x, 6, 10, 8, CREME[3]); p.rect(x + 8, 7, 2, 7, CREME[1]);
        p.rect(x, 5, 10, 2, BLAU[2]); p.rect(x + 1, 5, 3, 1, BLAU[3]);
      }, CREME);
    }
  }
  return s;
}
function kran(mitKatze) {
  const s = hd(110, 100);
  // Fundament
  s.box(184, 188, 32, 12, BETON);
  s.rect(186, 194, 28, 1, BETON[1]);
  // Turm-Gitter (hinter den Holmen)
  for (let i = 0; i < 10; i++) {
    const y = 36 + i * 16;
    s.rect(196, y, 8, 2, GELB[1]);
    if (i % 2) s.line(196, y + 2, 203, y + 15, GELB[1]); else s.line(203, y + 2, 196, y + 15, GELB[1]);
  }
  s.part((p) => {
    for (const x of [193, 205]) { p.rect(x, 30, 2, 158, GELB[2]); p.rect(x, 30, 1, 158, GELB[3]); }
  }, GELB);
  // Spitze
  s.part((p) => {
    p.poly([[195, 19], [205, 19], [202, 3], [198, 3]], GELB[2]);
    p.shadeShape(GELB[2], GELB, { depth: 1, highlight: 1 });
    p.rect(198, 10, 4, 2, GELB[1]);
  }, GELB);
  // Abspannseile
  s.line(198, 4, 10, 18, ST[1]);
  s.line(202, 4, 218, 20, ST[1]);
  // Ausleger: Obergurt, Untergurt, Zickzack
  s.part((p) => {
    p.rect(5, 19, 194, 2, GELB[2]); p.rect(5, 19, 194, 1, GELB[3]);
    p.rect(5, 27, 194, 2, GELB[2]); p.rect(5, 27, 194, 1, GELB[3]);
    p.rect(4, 19, 1, 10, GELB[2]);
  }, GELB);
  for (let x = 6; x < 194; x += 12) { s.line(x, 22, x + 6, 26, GELB[1]); s.line(x + 6, 26, x + 12, 22, GELB[1]); }
  // Gegenausleger mit Gewicht
  s.part((p) => { p.rect(207, 21, 12, 4, GELB[2]); p.rect(207, 21, 12, 1, GELB[3]); }, GELB);
  s.part((p) => {
    p.rect(207, 27, 12, 14, BETON[2]); p.rect(207, 27, 12, 1, BETON[3]); p.rect(207, 27, 1, 14, BETON[3]);
    p.rect(207, 33, 12, 1, BETON[1]); p.rect(217, 28, 2, 13, BETON[1]);
  }, BETON);
  // Kabine
  s.part((p) => {
    p.rrect(177, 31, 16, 14, GELB[2], 2);
    p.rect(178, 31, 14, 1, GELB[3]);
    p.rect(191, 33, 2, 11, GELB[1]);
    glas(p, 178, 34, 10, 6, false);
  }, GELB);
  // Fernbedienungs-Pult am Fuß
  s.part((p) => { p.rect(175, 189, 2, 11, ST[1]); }, ST);
  s.part((p) => {
    p.rect(169, 177, 14, 10, GELB_D[2]); p.rect(169, 177, 14, 1, GELB_D[3]);
    p.rect(172, 180, 3, 3, ROT[2]).set(172, 180, ROT[4]);
    p.rect(177, 180, 3, 3, R_.green[2]).set(177, 180, R_.green[4]);
  }, GELB_D);
  if (mitKatze) {
    const tx = RUHE_X * 2, ry = RUHE_Y * 2;
    s.blit(kranKatze(), tx - 6, 28);
    s.rect(tx, 34, 1, ry, ST[1]);                // Seil: logisch (tx, 17) Länge ry
    s.blit(kranHaken(), tx - 2, 34 + ry);        // Haken: oben bei 17 + ry (Teil-Anker unten links (tx-1, 17+ry+4))
  }
  return s;
}
function kranGlasNacht() {
  const s = new Sprite(10, 6);
  glas(s, 0, 0, 10, 6, true);
  return s;
}

// =============================================================================== Mischer 26×24 → 52×48
function mischer(phase, an, klecks) {
  const s = hd(26, 24);
  // Gestell und Rad
  s.part((p) => {
    p.rect(9, 33, 3, 14, ST[1]); p.rect(9, 33, 1, 14, ST[2]);
    p.rect(7, 46, 7, 2, ST[1]);
    p.rect(7, 31, 38, 3, ST[2]); p.rect(7, 31, 38, 1, ST[3]);
  }, ST);
  rad(s, 16, 18, phase % 2 === 1 && an);
  // Trommel
  s.part((p) => {
    p.rrect(11, 9, 30, 21, OR[2], 5);
    p.rrect(17, 3, 18, 8, OR[2], 2);
    p.shadeShape(OR[2], OR, { depth: 2, highlight: 1 });
    // Streifen (wandern um 2 HD-px je Bild)
    const drum = (x, y) => y >= 10;
    paintWhere(p, (x, y, c) => darker(OR, c), (x, y, c) => {
      if (!drum(x, y) || c === OR[0]) return false;
      const u = x - (y - 10) * 0.45 + phase * 2;
      return ((Math.floor(u) % 10) + 10) % 10 < 4;
    });
    p.rect(14, 11, 20, 1, OR[3]);
    p.set(16, 11, OR[4]);
    // Öffnung
    p.ellipse(26, 5.5, 5.5, 2, an ? BETON[3] : BETON[1]);
    p.rect(22, 5, 9, 1, an ? BETON[2] : BETON[0]);
  }, OR);
  // Motor
  s.part((p) => {
    p.rect(39, 19, 10, 10, GELB[2]); p.rect(39, 19, 10, 1, GELB[3]); p.rect(47, 20, 2, 9, GELB[1]);
    for (let y = 22; y < 28; y += 2) p.rect(41, y, 5, 1, GELB[1]);
  }, GELB);
  if (an && klecks) s.part((p) => { p.rect(25, 0, 3, 2, BETON[2]); p.set(25, 0, BETON[3]); }, BETON);
  return s;
}

// =============================================================================== Kipper 48×26 → 96×52
const KIPP_W = [0, 7.5, 18];
function kipper(kipp, dreh) {
  const s = hd(48, 26);
  const th = (KIPP_W[kipp] * Math.PI) / 180, cs = Math.cos(th), sn = Math.sin(th);
  const hx = 10, hy = 38;
  const rot = (x, y) => { const dx = x - hx, dy = y - hy; return [hx + dx * cs + dy * sn, hy + dy * cs - dx * sn]; };
  // Fahrgestell
  s.part((p) => { p.rect(5, 37, 86, 4, ST[1]); p.rect(5, 37, 86, 1, ST[2]); }, ST);
  // Kippzylinder
  if (kipp) {
    const [ex, ey] = rot(58, 38);
    s.part((p) => { p.thickLine(60, 37, ex, ey + 1, 1.2, ST[2]); p.line(59, 37, ex - 1, ey + 1, ST[3]); }, ST);
  }
  // Mulde (gedreht um das Scharnier hinten unten)
  s.part((p) => {
    p.poly([rot(4, 18), rot(66, 18), rot(66, 38), rot(4, 38)], GELB[2]);
    p.shadeShape(GELB[2], GELB, { depth: 2, highlight: 1 });
    for (const rx of [24, 45]) {
      const [a0, b0] = rot(rx, 21), [a1, b1] = rot(rx, 35);
      p.line(a0, b0, a1, b1, GELB[1]); p.line(a0 + 1, b0, a1 + 1, b1, GELB[3]);
    }
    const [l0, m0] = rot(6, 24), [l1, m1] = rot(64, 24);
    p.line(l0, m0, l1, m1, GELB[1]);
  }, GELB);
  if (kipp === 0) {
    s.part((p) => {
      p.ellipse(34, 18, 24, 7, KIES[2]);
      p.rect(8, 18, 54, 8, null);
      p.shadeShape(KIES[2], KIES, { depth: 1, highlight: 1 });
      for (const [x, y] of [[20, 15], [30, 13], [40, 14], [48, 16], [26, 16]]) p.set(x, y, KIES[1]);
      p.set(28, 12, KIES[4]);
    }, KIES);
  }
  if (kipp === 2) {
    s.part((p) => {
      for (const [x, y] of [[2, 24], [5, 27], [1, 30], [4, 33], [2, 37], [6, 40], [1, 44], [4, 48]]) { p.rect(x, y, 2, 2, KIES[2]); p.set(x, y, KIES[3]); }
    }, KIES);
  }
  // Führerhaus
  s.part((p) => {
    p.poly([[67, 11], [88, 11], [94, 19], [94, 37], [67, 37]], OR[2]);
    p.shadeShape(OR[2], OR, { depth: 1, highlight: 1 });
    p.rect(68, 12, 18, 1, OR[3]);
    glas(p, 80, 14, 9, 10, false);
    p.rect(68, 26, 25, 1, OR[1]);
    p.rect(72, 28, 1, 8, OR[1]);
    p.rect(90, 29, 3, 3, LAMPE[2]).set(90, 29, LAMPE[4]);
    p.set(70, 12, OR[4]);
  }, OR);
  rad(s, 5, 19, dreh); rad(s, 15, 19, dreh); rad(s, 36, 19, dreh);
  return s;
}
function kipperGlasNacht() {
  const s = new Sprite(10, 10);                 // Fenster logisch (40, 7)..(45, 12)
  glas(s, 0, 0, 9, 10, true);
  return s;
}

// =============================================================================== Ziegelstapel, Ziegel
function ziegelReihe(p, x0, y0, w, r) {
  p.rect(x0, y0, w, 5, ZIEGEL[2]);
  p.rect(x0, y0, w, 1, ZIEGEL[3]);
  p.rect(x0, y0 + 4, w, 1, ZIEGEL[1]);
  p.rect(x0, y0 + 5, w, 1, MOERTEL);
  for (let x = x0 + (r % 2 ? 5 : 10); x < x0 + w - 1; x += 10) { p.rect(x, y0, 1, 5, MOERTEL); p.set(x - 1, y0 + 2, ZIEGEL[1]); }
}
function ziegelstapel() {
  const s = hd(22, 14);
  s.part((p) => {
    p.rect(1, 23, 42, 2, HOLZ[3]); p.rect(1, 24, 42, 1, HOLZ[2]);
    for (const x of [3, 19, 37]) p.rect(x, 25, 4, 2, HOLZ[1]);
  }, HOLZ);
  s.part((p) => {
    for (let r = 0; r < 3; r++) ziegelReihe(p, 3, 6 + r * 6, 38, r);
    p.rect(3, 6, 38, 1, ZIEGEL[4]);
    p.rect(20, 6, 2, 17, BLAU[2]); p.rect(21, 6, 1, 17, BLAU[1]);
  }, ZIEGEL);
  return s;
}
function ziegelHinweis() {
  const s = new Sprite(12, 6);
  s.part((p) => { p.rect(1, 1, 10, 4, ZIEGEL[3]); p.rect(1, 1, 10, 1, ZIEGEL[4]); p.rect(1, 4, 10, 1, ZIEGEL[2]); }, ZIEGEL);
  return s;
}
function ziegel() {
  const s = hd(10, 6);
  s.part((p) => {
    p.rect(1, 3, 18, 8, ZIEGEL[2]);
    p.rect(1, 3, 18, 2, ZIEGEL[3]);
    p.rect(1, 9, 18, 1, ZIEGEL[1]);
    p.rect(17, 5, 2, 5, ZIEGEL[1]);
    p.rect(6, 6, 2, 2, ZIEGEL[1]); p.rect(12, 6, 2, 2, ZIEGEL[1]);
    p.set(2, 3, ZIEGEL[4]);
  }, ZIEGEL);
  return s;
}
function itemZiegel() {
  const s = new Sprite(12, 8);                  // logisch (hx-2, hy-3)..(hx+3, hy), Pivot = Hand
  s.part((p) => { p.rect(1, 1, 10, 6, ZIEGEL[2]); p.rect(1, 1, 10, 2, ZIEGEL[3]); p.rect(9, 3, 2, 4, ZIEGEL[1]); p.set(2, 1, ZIEGEL[4]); }, ZIEGEL);
  return s;
}

// =============================================================================== Helmkiste 20×14
function helm(p, x, y, w) {                     // Bauhelm (Kuppel + Krempe), w HD-Breite der Krempe
  p.ellipse(x + w / 2 - 0.5, y + 5, w / 2 - 2, 4.5, GELB[2]);
  p.rect(x, y + 5, w, 5, null);
  p.rect(x, y + 5, w, 2, GELB[1]);
  p.rect(x + w / 2 - 1, y + 1, 2, 4, GELB[3]);
  p.set(x + 3, y + 2, GELB[4]);
}
function helmkiste(offen) {
  const ox = offen ? 2 : 0, oy = offen ? 6 : 0;
  const s = new Sprite(40 + ox, 28 + oy);
  // Inhalt: Helm und Weste schauen heraus
  s.part((p) => helm(p, ox + 5, oy + 3, 14), GELB);
  s.part((p) => {
    p.rect(ox + 24, oy + 5, 12, 6, OR[2]); p.rect(ox + 24, oy + 5, 12, 1, OR[3]);
    p.rect(ox + 24, oy + 8, 12, 2, REFLEX);
    p.rect(ox + 29, oy + 5, 2, 6, OR[1]);
  }, OR);
  // Kiste
  s.part((p) => {
    p.rect(ox + 1, oy + 11, 38, 16, HOLZ[2]);
    p.rect(ox + 1, oy + 11, 38, 1, HOLZ[3]);
    p.rect(ox + 1, oy + 12, 1, 15, HOLZ[3]);
    p.rect(ox + 1, oy + 19, 38, 1, HOLZ[1]);
    p.rect(ox + 1, oy + 20, 38, 1, HOLZ[3]);
    p.rect(ox + 37, oy + 12, 2, 15, HOLZ[1]);
    p.rect(ox + 1, oy + 25, 38, 2, HOLZ[1]);
    for (const x of [6, 32]) { p.set(ox + x, oy + 15, HOLZ[0]); p.set(ox + x, oy + 23, HOLZ[0]); }
    p.set(ox + 3, oy + 11, HOLZ[4]);
  }, HOLZ);
  if (offen) {
    s.part((p) => { p.rect(1, 5, 3, 12, HOLZ[1]); p.rect(1, 5, 1, 12, HOLZ[2]); }, HOLZ);
    s.part((p) => helm(p, 3, 0, 12), GELB);
  }
  return s;
}

// =============================================================================== Haufen
function haufen(w, R, steine) {
  const s = hd(w, 12);
  s.part((p) => {
    p.ellipse(w - 0.5, 25, w - 2, 20.5, R[2]);
    p.shadeShape(R[2], R, { depth: 2, highlight: 1 });
    p.rect(w - 8, 6, 6, 1, R[3]);
    p.rect(8, 18, 6, 1, R[3]);
    p.set(w - 9, 6, R[4]);
    if (steine) {
      const pts = [[10, 20], [18, 16], [26, 19], [34, 12], [42, 17], [16, 11], [30, 8], [46, 21], [22, 21], [38, 20]];
      pts.forEach(([x, y], i) => { if (p.get(x, y) !== null) { p.rect(x, y, 2, 2, i % 3 ? R[1] : R[3]); p.set(x, y, i % 3 ? R[2] : R[4]); } });
    } else {
      for (const [x, y] of [[14, 20], [24, 15], [40, 14], [48, 19]]) if (p.get(x, y) !== null) p.set(x, y, R[1]);
    }
  }, R);
  return s;
}
function sandhaufen() {
  const s = haufen(30, SAND, false);
  // Schaufel steckt im Sand
  s.part((p) => { p.rect(42, 0, 2, 12, HOLZ[2]); p.rect(43, 0, 1, 12, HOLZ[1]); p.rect(40, 0, 6, 2, HOLZ[2]); }, HOLZ);
  s.part((p) => { p.rect(40, 10, 6, 6, ST[2]); p.rect(40, 10, 6, 1, ST[3]); p.rect(45, 11, 1, 5, ST[1]); p.set(40, 10, ST[4]); }, ST);
  return s;
}

// =============================================================================== Sitzbagger 18×16
function sitzbagger(ph) {
  const s = hd(18, 16);
  const d = ph * 2;
  s.part((p) => { p.rrect(5, 28, 26, 3, ST[1], 1); p.rect(5, 28, 26, 1, ST[2]); }, ST);
  s.part((p) => { p.rect(15, 16, 3, 12, ST[2]); p.rect(15, 16, 1, 12, ST[3]); }, ST);
  // Hebel
  s.part((p) => {
    p.rect(19, 10, 1, 6, ST[1]); p.rect(18, 8, 3, 3, ROT[2]); p.set(18, 8, ROT[4]);
    p.rect(23, 10, 1, 6, ST[1]); p.rect(22, 8, 3, 3, BLAU[2]); p.set(22, 8, BLAU[4]);
  }, null);
  // Sitz mit Lehne
  s.part((p) => {
    p.rect(5, 13, 14, 4, GELB[2]); p.rect(5, 13, 14, 1, GELB[3]); p.rect(5, 16, 14, 1, GELB[1]);
    p.rect(3, 6, 4, 10, GELB[2]); p.rect(3, 6, 1, 10, GELB[3]); p.set(4, 6, GELB[4]);
  }, GELB);
  // Arm und Schaufel
  s.part((p) => {
    p.rect(19, 7 + d, 13, 3, GELB[2]); p.rect(19, 7 + d, 13, 1, GELB[3]);
    p.rect(29, 7 + d, 3, 11, GELB[1]); p.rect(29, 7 + d, 1, 11, GELB[2]);
  }, GELB);
  s.part((p) => {
    p.poly([[25, 19 + d], [35, 19 + d], [35, 25 + d], [27, 25 + d], [25, 22 + d]], ST[2]);
    p.shadeShape(ST[2], ST, { depth: 1, highlight: 1 });
    if (ph) { p.rect(27, 18 + d, 6, 1, SAND[2]); p.set(28, 18 + d, SAND[4]); }
  }, ST);
  return s;
}

// =============================================================================== Schubkarre 20×12
function schubkarre(dreh) {
  const s = hd(20, 12);
  s.part((p) => { p.thickLine(1, 9, 12, 12, 0.7, HOLZ[2]); p.rect(1, 8, 3, 2, HOLZ[1]); }, HOLZ);
  s.part((p) => { p.rect(9, 16, 2, 7, ST[1]); p.rect(7, 22, 5, 1, ST[1]); }, ST);
  s.part((p) => {
    p.ellipse(18, 6, 10, 2.5, SAND[2]);
    p.rect(8, 7, 22, 4, null);
    p.set(14, 4, SAND[4]).rect(15, 4, 3, 1, SAND[3]);
  }, SAND);
  s.part((p) => {
    p.poly([[5, 7], [32, 7], [28, 17], [10, 17]], KARRE[2]);
    p.shadeShape(KARRE[2], KARRE, { depth: 1, highlight: 1 });
    p.rect(6, 7, 26, 1, KARRE[3]);
    p.rect(8, 10, 22, 1, KARRE[1]);
  }, KARRE);
  rad(s, 14, 6.5, dreh);
  return s;
}

// =============================================================================== Bauwagen 40×28 (+3 oben, +1 links)
function bauwagen(offen) {
  const ox = 2, oy = 6;
  const s = new Sprite(80 + ox, 56 + oy);
  // Ofenrohr
  s.part((p) => { p.rect(ox + 63, 1, 3, 10, ST[1]); p.rect(ox + 63, 1, 1, 10, ST[2]); p.rect(ox + 61, 0, 7, 2, ST[1]); }, ST);
  // Deichsel
  s.part((p) => { p.rect(0, oy + 36, 6, 2, ST[1]); }, null);
  // Wagenkasten mit Bogendach
  s.part((p) => {
    p.rect(ox + 1, oy + 8, 78, 36, WAGEN[2]);
    p.rect(ox + 1, oy + 8, 78, 2, WAGEN[3]);
    p.rect(ox + 1, oy + 10, 1, 34, WAGEN[3]);
    p.rect(ox + 77, oy + 10, 2, 34, WAGEN[1]);
    p.rect(ox + 1, oy + 42, 78, 2, WAGEN[1]);
    for (let x = ox + 8; x < ox + 76; x += 8) p.rect(x, oy + 12, 1, 29, WAGEN[1]);
  }, WAGEN);
  s.part((p) => {
    p.ellipse(ox + 39.5, oy + 8, 39, 5.5, R_.teal[1]);
    p.rect(ox, oy + 9, 80, 6, null);
    p.rect(ox + 6, oy + 3, 66, 1, R_.teal[2]);
    p.rect(ox + 1, oy + 7, 78, 2, R_.teal[0]);
  }, R_.teal);
  // Fenster
  s.part((p) => {
    p.rect(ox + 47, oy + 17, 20, 14, CREME[2]);
    glas(p, ox + 49, oy + 19, 16, 10, false);
    p.rect(ox + 56, oy + 19, 2, 10, CREME[3]);
  }, 'inkSoft');
  // Tür
  if (offen) {
    s.part((p) => {
      p.rect(ox + 13, oy + 17, 18, 27, INNEN[2]); p.rect(ox + 13, oy + 17, 18, 3, INNEN[1]);
      p.rect(ox + 14, oy + 30, 16, 2, HOLZ[1]);
      p.rect(ox + 19, oy + 25, 4, 5, CREME[3]); p.rect(ox + 23, oy + 26, 1, 2, CREME[1]); p.set(ox + 19, oy + 25, CREME[4]);
    }, 'inkSoft');
    s.part((p) => { p.rect(ox + 7, oy + 17, 6, 27, HOLZ[2]); p.rect(ox + 7, oy + 17, 1, 27, HOLZ[3]); }, HOLZ);
  } else {
    s.part((p) => {
      p.rect(ox + 13, oy + 17, 18, 27, HOLZ[2]);
      p.rect(ox + 13, oy + 17, 18, 1, HOLZ[3]); p.rect(ox + 13, oy + 17, 1, 27, HOLZ[3]);
      p.rect(ox + 29, oy + 18, 2, 26, HOLZ[1]);
      p.rect(ox + 16, oy + 20, 11, 8, HOLZ[1]); p.rect(ox + 17, oy + 21, 9, 6, HOLZ[3]);
      p.rect(ox + 27, oy + 30, 2, 2, R_.yellow[2]).set(ox + 27, oy + 30, R_.yellow[4]);
    }, HOLZ);
  }
  // Stufe
  s.part((p) => { p.rect(ox + 11, oy + 44, 22, 2, HOLZ[1]); p.rect(ox + 11, oy + 44, 22, 1, HOLZ[2]); }, HOLZ);
  const r = new Sprite(s.w, s.h);
  rad(r, 4, 21, false); rad(r, 29, 21, false);
  s.blit(r, ox, oy);
  return s;
}
function bauwagenGlasNacht() {
  const s = new Sprite(22, 16);                 // Fenster logisch (23, 8)..(34, 16)
  s.part((p) => {
    p.rect(1, 1, 20, 14, CREME[2]);
    glas(p, 3, 3, 16, 10, true);
    p.rect(10, 3, 2, 10, CREME[3]);
  }, 'inkSoft');
  return s;
}

// =============================================================================== Bauarbeiter 14×26 (+3 rechts)
function arbeiter(v, arm) {
  const s = new Sprite(34, 52);
  const H = HAUT[v], HE = HEMD[v], HO = HOSE[v];
  // Brett (Variante 2) hinter allem außer dem Arm
  if (v === 2 && arm === 'brett') s.part((p) => { p.rect(1, 21, 26, 3, R_.birch[2]); p.rect(1, 21, 26, 1, R_.birch[3]); p.set(9, 22, R_.birch[1]).set(19, 22, R_.birch[1]); }, R_.birch);
  // Beine und Stiefel
  s.part((p) => { for (const x of [9, 17]) { p.rect(x, 38, 3, 10, HO[2]); p.rect(x, 38, 1, 10, HO[3]); } }, HO);
  s.part((p) => { for (const x of [7, 17]) { p.rrect(x, 47, 5, 4, STIEFEL[2], 1); p.rect(x, 47, 5, 1, STIEFEL[3]); } }, STIEFEL);
  // linker Arm
  s.part((p) => { p.rect(3, 24, 3, 11, HE[2]); p.rect(3, 24, 1, 11, HE[3]); }, HE);
  s.part((p) => { p.rrect(2, 34, 4, 4, H[2], 1); }, H);
  // Rumpf: Weste über dem Hemd
  s.part((p) => {
    p.rrect(7, 23, 14, 16, OR[2], 2);
    p.rect(12, 23, 4, 15, HE[2]); p.rect(12, 23, 1, 15, HE[3]);
    p.rect(8, 32, 12, 2, REFLEX); p.rect(12, 32, 4, 2, HE[2]);
    p.rect(8, 24, 1, 13, OR[3]);
    p.rect(19, 25, 1, 12, OR[1]);
  }, OR);
  // Kopf
  s.part((p) => {
    p.rrect(7, 7, 14, 15, H[2], 3);
    p.rect(9, 8, 4, 1, H[3]);
    p.rect(19, 10, 1, 9, H[1]);
    p.eye(10, 12); p.eye(16, 12);
    p.set(9, 17, 'cheek').rect(8, 17, 1, 1, 'cheek'); p.set(18, 17, 'cheek').set(19, 17, 'cheek');
    p.set(11, 17, 'mouth').rect(12, 18, 4, 1, 'mouth').set(16, 17, 'mouth');
  }, H);
  // Helm
  s.part((p) => {
    p.ellipse(13.5, 7.5, 7.5, 5.5, GELB[2]);
    p.rect(4, 8, 22, 6, null);
    p.rect(5, 7, 18, 2, GELB[1]);
    p.rect(13, 2, 2, 5, GELB[3]);
    p.set(9, 3, GELB[4]).set(8, 4, GELB[3]);
  }, GELB);
  // rechter Arm
  const armR = (y, len) => {
    s.part((p) => { p.rect(22, y, 3, len, HE[2]); p.rect(22, y, 1, len, HE[3]); }, HE);
  };
  const hand = (x, y) => s.part((p) => { p.rrect(x, y, 4, 4, H[2], 1); p.set(x + 1, y + 1, H[3]); }, H);
  if (arm === 'winkt0' || arm === 'winkt1') {
    const a = arm === 'winkt1' ? 2 : 0;
    armR(13 + a, 11);
    hand(22, 8 + a);
  } else if (v === 0) {
    const h = arm === 'fahne' ? 8 : 0;
    s.part((p) => { p.rect(25, 10 - h, 2, 16, HOLZ[2]); p.set(25, 9 - h, HOLZ[3]); }, HOLZ);
    s.part((p) => { p.rect(27, 10 - h, 6, 6, R_.green[2]); p.rect(27, 10 - h, 6, 1, R_.green[3]); p.rect(31, 11 - h, 2, 5, R_.green[1]); }, R_.green);
    armR(24 - h, 11);
    hand(23, 22 - h);
  } else if (v === 1) {
    const h = arm === 'hau' ? 4 : 0;
    s.part((p) => { p.rect(24, 16 - h, 2, 9, HOLZ[2]); }, HOLZ);
    s.part((p) => { p.rect(22, 15 - h, 6, 4, ST[1]); p.rect(22, 15 - h, 6, 1, ST[2]); }, ST);
    armR(24 - h, 11);
    hand(22, 22 - h);
  } else {
    armR(22, 9);
    hand(22, 20);
  }
  return s;
}

// =============================================================================== Laterne, Tor, Wegweiser
function laterne(an) {
  const s = hd(10, 24);
  s.part((p) => {
    p.rect(9, 12, 3, 30, CREME[3]); p.rect(11, 12, 1, 30, CREME[1]);
    for (const y of [16, 28]) { p.rect(9, y, 3, 6, ROT[2]); p.rect(11, y, 1, 6, ROT[1]); }
  }, ROT);
  s.part((p) => { p.rrect(3, 43, 14, 4, ROT[2], 1); p.rect(3, 43, 14, 1, ROT[3]); p.rect(3, 46, 14, 1, ROT[1]); }, ROT);
  s.part((p) => {
    const L = an ? LAMPE : OR;
    p.rrect(5, 1, 10, 11, L[2], 3);
    p.rect(5, 9, 10, 2, ST[1]);
    p.rect(6, 2, 2, 5, L[3]);
    p.set(7, 2, L[4]);
    if (an) p.rect(6, 2, 3, 3, LAMPE[4]);
  }, an ? LAMPE : OR);
  return s;
}
function tor(offen) {
  const s = hd(30, 34);
  const auf = offen ? 6 : 0;
  // Gitter
  s.part((p) => {
    p.rect(8 + auf, 12, 44 - auf, 2, ST[3]);
    p.rect(8 + auf, 57, 44 - auf, 2, ST[3]);
    for (let x = 14 + auf; x < 52; x += 10) p.rect(x, 14, 2, 43, ST[3]);
    for (let y = 22; y < 57; y += 8) for (let x = 8 + auf; x < 52; x++) if ((x - auf) % 10 !== 4 && (x - auf) % 10 !== 5) p.set(x, y, ST[2]);
  }, null);
  // Pfosten und Füße
  s.part((p) => { for (const x of [5, 53]) { p.rect(x, 9, 3, 53, ST[2]); p.rect(x, 9, 1, 53, ST[3]); p.rect(x + 2, 9, 1, 53, ST[1]); } }, ST);
  for (const x of [0, 48]) s.box(x, 62, 12, 6, BETON);
  // Absperrbrett rot-weiß
  s.part((p) => {
    p.rect(9, 19, 42, 6, CREME[3]);
    for (let i = 0; i < 4; i++) p.rect(10 + i * 12, 19, 6, 6, ROT[2]);
    p.rect(9, 19, 42, 1, CREME[4]); p.rect(9, 24, 42, 1, CREME[1]);
  }, ROT);
  // Gebotsschild: Helm tragen (rund, blau, weißer Helm)
  s.part((p) => {
    p.shadeEllipse(29.5, 38.5, 9, 9, BLAU, { min: 1 });
    p.ellipse(29.5, 38.5, 7.5, 7.5, BLAU[2]);
    p.ellipse(29.5, 39, 5, 4, CREME[3]);
    p.rect(23, 39, 14, 5, BLAU[2]);
    p.rect(23, 40, 14, 2, CREME[3]);
    p.set(27, 36, CREME[4]);
  }, BLAU);
  return s;
}
function wegweiser() {
  const s = hd(14, 28);
  s.part((p) => { p.rect(13, 18, 3, 33, HOLZ[2]); p.rect(13, 18, 1, 33, HOLZ[3]); p.rect(15, 18, 1, 33, HOLZ[1]); }, HOLZ);
  s.part((p) => { p.rrect(7, 50, 14, 5, ROT[2], 1); p.rect(7, 50, 14, 1, ROT[3]); }, ROT);
  s.part((p) => {
    p.rrect(3, 5, 22, 14, GELB[2], 2);
    p.rect(4, 5, 20, 1, GELB[3]); p.rect(3, 7, 1, 10, GELB[3]);
    p.rect(4, 17, 20, 1, GELB[1]); p.rect(23, 7, 1, 10, GELB[1]);
    p.set(5, 5, GELB[4]);
  }, GELB);
  s.part((p) => helm(p, 8, 7, 12), OR);
  // Helm auf dem Schild in Orange (wie das Original)
  s.replace(GELB[2], OR[2], [8, 7, 12, 10]); s.replace(GELB[1], OR[1], [8, 7, 12, 10]);
  s.replace(GELB[3], OR[3], [8, 7, 12, 10]); s.replace(GELB[4], OR[4], [8, 7, 12, 10]);
  return s;
}

// =============================================================================== charLayers
const RUMPF = [['b6x3', 6, 3], ['b6x4', 6, 4], ['b7x5', 7, 5], ['b8x7', 8, 7], ['b8x8', 8, 8]];
function weste(bw, bh) {
  const s = new Sprite(bw * 2, bh * 2);
  const W = bw * 2, H = bh * 2;
  for (const x0 of [0, W - 4]) {
    s.rect(x0, 0, 4, H, OR[2]);
    s.rect(x0, 0, 4, 1, OR[3]);
  }
  s.rect(0, 0, 1, H, OR[3]);
  s.rect(3, 1, 1, H - 1, OR[1]);
  s.rect(W - 4, 1, 1, H - 1, OR[1]);
  s.rect(W - 1, 0, 1, H, OR[1]);
  const y = Math.floor(bh / 2) * 2;
  s.rect(0, y, W, 2, REFLEX);
  s.rect(0, y + 1, W, 1, LAMPE[2]);
  return s;
}
const KOPF = [['k8', 8], ['k9', 9], ['k10', 10]];
function helmLayer(hw) {
  const W = hw * 2 + 6, s = new Sprite(W, 10);
  s.part((p) => {
    p.ellipse(W / 2 - 0.5, 7, hw - 0.5, 5.6, GELB[2]);
    p.rect(0, 7, W, 3, null);
    p.rect(1, 7, W - 2, 2, GELB[1]);
    p.rect(2, 7, W - 4, 1, GELB[2]);
    p.rect(W / 2 - 1, 2, 2, 5, GELB[3]);
    p.set(5, 4, GELB[4]).set(6, 3, GELB[3]);
  }, GELB);
  return s;
}

// =============================================================================== Posen-Overlays, Hand-Ding
function werkzeug(kind) {
  if (kind === 'schaufeln') {
    const s = new Sprite(8, 24);                // logisch (hx-1, hy-4)..(hx+2, hy+7); Pivot (3, 9)
    s.part((p) => { p.rect(3, 1, 2, 16, HOLZ[2]); p.rect(2, 1, 4, 1, HOLZ[3]); }, HOLZ);
    s.part((p) => { p.poly([[1, 16], [7, 16], [7, 21], [4, 23], [1, 21]], ST[2]); p.shadeShape(ST[2], ST, { depth: 1, highlight: 1 }); }, ST);
    return { s, pivot: { x: 3, y: 9 } };
  }
  if (kind === 'tragen') {
    const s = new Sprite(14, 8);                // logisch (hx-4, hy-3)..(hx+2, hy); Pivot (9, 7)
    s.part((p) => { p.rect(1, 1, 12, 6, ZIEGEL[2]); p.rect(1, 1, 12, 2, ZIEGEL[3]); p.rect(11, 3, 2, 4, ZIEGEL[1]); p.set(2, 1, ZIEGEL[4]); }, ZIEGEL);
    return { s, pivot: { x: 9, y: 7 } };
  }
  if (kind === 'mauern') {
    const s = new Sprite(10, 12);               // Kelle: logisch (hx-1, hy-2)..(hx+3, hy+3); Pivot (3, 5)
    s.part((p) => { p.rect(3, 1, 2, 5, HOLZ[2]); p.set(3, 1, HOLZ[3]); }, HOLZ);
    s.part((p) => { p.poly([[1, 6], [9, 6], [9, 8], [4, 11], [1, 9]], BETON[2]); p.rect(1, 6, 8, 1, BETON[3]); }, ST);
    return { s, pivot: { x: 3, y: 5 } };
  }
  if (kind === 'haemmern') {
    const s = new Sprite(10, 14);               // logisch (hx-1, hy-5)..(hx+3, hy+1); Pivot (3, 11)
    s.part((p) => { p.rect(3, 4, 2, 9, HOLZ[2]); p.rect(4, 4, 1, 9, HOLZ[1]); }, HOLZ);
    s.part((p) => { p.rect(1, 1, 8, 3, ST[2]); p.rect(1, 1, 8, 1, ST[3]); p.rect(7, 2, 2, 2, ST[1]); }, ST);
    return { s, pivot: { x: 3, y: 11 } };
  }
  if (kind === 'streichen') {
    const s = new Sprite(10, 16);               // Pinsel: logisch (hx-1, hy-6)..(hx+3, hy+1); Pivot (3, 13)
    s.part((p) => { p.rect(3, 8, 2, 7, HOLZ[2]); p.set(3, 8, HOLZ[3]); }, HOLZ);
    s.part((p) => { p.rect(1, 4, 8, 4, ST[2]); p.rect(1, 4, 8, 1, ST[3]); }, ST);
    s.part((p) => { p.rect(1, 1, 8, 3, BLAU[2]); p.rect(1, 1, 8, 1, BLAU[3]); }, BLAU);
    return { s, pivot: { x: 3, y: 13 } };
  }
  // steuern: Fernbedienung mit Antenne
  const s = new Sprite(12, 16);                 // logisch (hx-3, hy-4)..(hx+2, hy+3); Pivot (7, 9)
  s.part((p) => { p.rect(3, 1, 1, 7, ST[1]); p.rect(2, 0, 3, 2, ROT[2]); }, null);
  s.part((p) => {
    p.rrect(1, 7, 10, 8, GELB[2], 1); p.rect(1, 7, 10, 1, GELB[3]); p.rect(9, 8, 2, 7, GELB[1]);
    p.rect(3, 9, 2, 2, ROT[2]); p.rect(6, 9, 2, 2, R_.green[2]); p.rect(3, 12, 5, 1, GELB[1]);
  }, GELB);
  return { s, pivot: { x: 7, y: 9 } };
}

// =============================================================================== Partikel, Symbole
function partikel() {
  const out = [];
  let s = new Sprite(4, 4);
  s.ascii(['.ab.', 'abbc', 'bbcc', '.cc.'], { a: CREME[4], b: CREME[2], c: CREME[1] });
  out.push(['p.baustelle:staub', s]);
  s = new Sprite(4, 2);
  s.ascii(['abcd', 'bbdd'], { a: KIES[3], b: KIES[2], c: KIES[2], d: KIES[1] });
  out.push(['p.baustelle:kies', s]);
  s = new Sprite(6, 4);
  s.ascii(['abbbbc', 'bbbbbc', 'bbbbcc', 'dddddd'], { a: ZIEGEL[4], b: ZIEGEL[3], c: ZIEGEL[2], d: ZIEGEL[1] });
  out.push(['p.baustelle:ziegelchen', s]);
  s = new Sprite(8, 6);
  s.ascii(['..oyyo..', '.oywyyo.', '.oyyyyo.', 'oooooooo', 'dddddddd', '........'], { o: GELB[0], y: GELB[2], w: GELB[4], d: GELB[1] });
  out.push(['p.baustelle:helmchen', s.crop(0, 0, 8, 5)]);
  WAND.forEach((W, i) => {
    const t = new Sprite(2, 4);
    t.ascii(['ab', 'bb', 'bc', 'c.'], { a: W[3], b: W[2], c: W[1] });
    out.push([`p.baustelle:farbe.${i}`, t]);
  });
  return out;
}
function icons() {
  const helmI = new Sprite(14, 14);
  helmI.part((p) => {
    p.ellipse(6.5, 8, 5.5, 5, GELB[2]);
    p.rect(0, 8, 14, 6, null);
    p.rect(1, 8, 12, 3, OR[2]);
    p.rect(1, 10, 12, 1, OR[1]);
    p.rect(6, 4, 2, 4, GELB[3]);
    p.set(4, 4, GELB[4]).set(3, 5, GELB[4]);
  }, R_.orange);
  const ziegelI = new Sprite(14, 14);
  ziegelI.part((p) => {
    for (let r = 0; r < 3; r++) {
      const y = 1 + r * 4;
      p.rect(1, y, 12, 3, ZIEGEL[2]); p.rect(1, y, 12, 1, ZIEGEL[3]);
      p.rect(r % 2 ? 4 : 7, y, 1, 3, MOERTEL);
      if (r % 2) p.rect(10, y, 1, 3, MOERTEL);
      if (r < 2) p.rect(1, y + 3, 12, 1, MOERTEL);
    }
  }, ZIEGEL);
  return [['icon.baustelle:helm', helmI], ['icon.baustelle:ziegel', ziegelI]];
}

// =============================================================================== Blatt bauen
// plan/04 §2.3: Frame-Namen tragen das Pack-Präfix mit Doppelpunkt ('baustelle:haus'). NAME_RE in
// tools/pixel/sheet.mjs kennt ':' noch nicht; dieses Blatt prüft selbst und reicht den Namen am Check vorbei
// (gleiches Vorgehen wie 23-ausflug).
const NAME = /^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/;
class Blatt extends SheetBuilder {
  add(name, sprite, opts) {
    if (!NAME.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '_'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}
const sheet = new Blatt(ID);
const groups = {};
function add(group, name, sprite, opts = {}) {
  sheet.add(name, sprite, opts);
  (groups[group] ||= []).push(sprite);
}
const T = (k) => N(k);

// Haus
for (let n = 0; n < 3; n++) add('haus', `${T('haus')}.grube.${n}`, hausGrube(n), { logical: [56, 52] });
for (let n = 0; n < 3; n++) add('haus', `${T('haus')}.fundament.${n}`, hausFundament(n), { logical: [56, 52] });
for (let n = 0; n < 4; n++) add('haus', `${T('haus')}.mauern.${n}`, hausMauern(n), { logical: [56, 52] });
for (let n = 0; n < 4; n++) add('haus', `${T('haus')}.dach.${n}`, hausDach(n), { logical: [56, 52] });
add('haus', `${T('haus')}.farbe`, hausFarbe(), { logical: [56, 52] });
for (let f = 0; f < 6; f++) add('fertig', `${T('haus')}.v${f}.fertig`, hausFertig(f), { logical: [56, 52] });
for (let f = 0; f < 6; f++) add('hausteile', `${T('haus')}.schild.v${f}`, hausSchild(f));
for (let n = 1; n <= 3; n++) add('hausteile', `${T('haus')}.vorrat.${n}`, hausVorrat(n));
for (let k = 1; k <= 3; k++) add('hausteile', `${T('haus')}.kamin.${k}`, hausKamin(k));
for (let f = 0; f < 6; f++) for (let n = 0; n < 4; n++) add('anstrich', `${T('haus')}.anstrich.v${f}.${n}`, hausAnstrich(f, n));
for (let f = 0; f < 6; f++) add('hausteile', `${T('haus')}.eimer.v${f}`, hausEimer(f));
add('hausteile', `${T('haus')}.fenster.nacht`, hausFenster('nacht'));
add('hausteile', `${T('haus')}.fenster.an`, hausFenster('an'));
for (let k = 0; k < 3; k++) for (let n = 0; n < 2; n++) add('hausteile', `${T('haus')}.winker.v${k}.${n}`, hausWinker(k, n), { tag: `${T('haus')}.winker.v${k}`, duration: 250 });

// Maschinen
add('bagger', T('bagger'), bagger(0, 0), { logical: [44, 30] });
for (let ph = 0; ph < 4; ph++) add('bagger', `${T('bagger')}.arbeit.${ph}`, bagger(ph, ph % 2), { logical: [44, 30], tag: `${T('bagger')}.arbeit`, duration: 385 });
add('teile', `${T('bagger')}.glas.nacht`, baggerGlasNacht());
add('kran', T('kran'), kran(true), { logical: [110, 100] });
add('kran', `${T('kran')}.leer`, kran(false), { logical: [110, 100] });
add('teile', `${T('kran')}.katze`, kranKatze());
add('teile', `${T('kran')}.haken`, kranHaken());
for (const a of ['ziegel', 'dach', 'farbe']) add('teile', `${T('kran')}.last.${a}`, kranLast(a));
add('teile', `${T('kran')}.glas.nacht`, kranGlasNacht());
for (let i = 0; i < 5; i++) add('mischer', `${T('mischer')}.ruhe.${i}`, mischer(i, false, false), { logical: [26, 24], tag: `${T('mischer')}.ruhe`, duration: 333 });
for (let i = 0; i < 5; i++) add('mischer', `${T('mischer')}.an.${i}`, mischer(i, true, i < 2), { logical: [26, 24], tag: `${T('mischer')}.an`, duration: 100 });
add('kipper', T('kipper'), kipper(0, false), { logical: [48, 26] });
['zu', 'halb', 'hoch'].forEach((z, k) => {
  for (let r = 0; r < 2; r++) add('kipper', `${T('kipper')}.${z}.${r}`, kipper(k, r === 1), { logical: [48, 26], tag: `${T('kipper')}.${z}`, duration: 125 });
});
add('teile', `${T('kipper')}.glas.nacht`, kipperGlasNacht());
for (let i = 0; i < 2; i++) add('teile', `${T('rundum')}.${i}`, rundum(i === 1), { tag: T('rundum'), duration: 333 });

// Kleines
add('klein', T('ziegelstapel'), ziegelstapel(), { logical: [22, 14] });
add('teile', `${T('ziegelstapel')}.hinweis`, ziegelHinweis());
add('klein', T('ziegel'), ziegel(), { logical: [10, 6] });
add('klein', T('helmkiste'), helmkiste(false), { logical: [20, 14] });
add('klein', `${T('helmkiste')}.offen`, helmkiste(true), { pivot: { x: 2, y: 34 } });
add('klein', T('sandhaufen'), sandhaufen(), { logical: [30, 12] });
add('klein', T('kieshaufen'), haufen(28, KIES, true), { logical: [28, 12] });
add('klein', T('sitzbagger'), sitzbagger(0), { logical: [18, 16] });
for (let i = 0; i < 2; i++) add('klein', `${T('sitzbagger')}.an.${i}`, sitzbagger(i), { logical: [18, 16], tag: `${T('sitzbagger')}.an`, duration: 500 });
add('klein', T('schubkarre'), schubkarre(false), { logical: [20, 12] });
for (let i = 0; i < 2; i++) add('klein', `${T('schubkarre')}.an.${i}`, schubkarre(i === 1), { logical: [20, 12], tag: `${T('schubkarre')}.an`, duration: 167 });
add('gross', T('bauwagen'), bauwagen(false), { pivot: { x: 2, y: 62 } });
add('gross', `${T('bauwagen')}.offen`, bauwagen(true), { pivot: { x: 2, y: 62 } });
add('teile', `${T('bauwagen')}.glas.nacht`, bauwagenGlasNacht());
for (let v = 0; v < 3; v++) {
  add('arbeiter', `${T('bauarbeiter')}.v${v}`, arbeiter(v, v === 2 ? 'brett' : 'ruhe'), { pivot: { x: 0, y: 52 } });
  if (v === 0) add('arbeiter', `${T('bauarbeiter')}.v0.fahne`, arbeiter(0, 'fahne'), { pivot: { x: 0, y: 52 } });
  if (v === 1) add('arbeiter', `${T('bauarbeiter')}.v1.hau`, arbeiter(1, 'hau'), { pivot: { x: 0, y: 52 } });
  for (let n = 0; n < 2; n++) add('arbeiter', `${T('bauarbeiter')}.v${v}.winkt.${n}`, arbeiter(v, `winkt${n}`), { pivot: { x: 0, y: 52 }, tag: `${T('bauarbeiter')}.v${v}.winkt`, duration: 250 });
}
add('klein', T('laterne'), laterne(false), { logical: [10, 24] });
add('klein', `${T('laterne')}.an`, laterne(true), { logical: [10, 24] });
add('gross', T('tor'), tor(false), { logical: [30, 34] });
add('gross', `${T('tor')}.offen`, tor(true), { logical: [30, 34] });
add('klein', T('wegweiser'), wegweiser(), { logical: [14, 28] });

// Figuren-Ebenen, Posen, Hand-Ding
for (const [b, bw, bh] of RUMPF) add('figur', `fig.rumpf.${b}.baustelle:weste`, weste(bw, bh), { pivot: { x: 0, y: 0 } });
for (const [k, hw] of KOPF) add('figur', `fig.kopf.${k}.baustelle:helm`, helmLayer(hw), { pivot: { x: hw + 3, y: 7 } });
for (const k of ['schaufeln', 'tragen', 'mauern', 'haemmern', 'streichen', 'steuern']) {
  const { s, pivot } = werkzeug(k);
  add('figur', `pose.baustelle:${k}.over`, s, { pivot });
}
add('figur', 'item.baustelle:ziegel', itemZiegel(), { pivot: { x: 5, y: 7 } });
for (const [n, s] of partikel()) add('figur', n, s);
for (const [n, s] of icons()) add('figur', n, s);

sheet.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  // Zusammengesetzte Prüfbilder: Haus mit Teilen, Kran in Bewegung
  const comp = [];
  const g0 = hausGrube(2); g0.blit(hausSchild(3), 40, 104 - 60); g0.blit(hausVorrat(3), 92, 104 - 14); comp.push(g0);
  const f1 = hausFundament(1); f1.blit(hausSchild(1), 40, 44); f1.blit(hausVorrat(1), 92, 98); comp.push(f1);
  const d2 = hausDach(2); d2.blit(hausKamin(2), 80, 30 - 16); comp.push(d2);
  const fa = hausFarbe(); fa.blit(hausAnstrich(4, 2), 8, 40); fa.blit(hausEimer(4), 88, 90); fa.blit(hausKamin(3), 80, 30 - 20); comp.push(fa);
  const fe = hausFertig(2); fe.blit(hausWinker(0, 1), 64, 50); fe.blit(hausKamin(1), 80, 18); comp.push(fe);
  const fn = hausFertig(5); fn.blit(hausFenster('an'), 64, 50); comp.push(fn);
  const kr = kran(false); const tx = 70 * 2, ry = 40 * 2;
  kr.blit(kranKatze(), tx - 6, 28); kr.rect(tx, 34, 1, ry, ST[1]); kr.blit(kranHaken(), tx - 2, 34 + ry - 8); kr.blit(kranLast('ziegel'), tx - 12, 34 + ry + 22 - 18 - 4);
  kr.blit(rundum(true), 198, 0);
  for (const [name, list, opts] of [
    ['haus', groups.haus, { cols: 4 }], ['fertig', [...groups.fertig, ...comp.slice(0, 6)], { cols: 4 }],
    ['teile', [...groups.hausteile, ...groups.teile], { cols: 8 }], ['anstrich', groups.anstrich, { cols: 8 }],
    ['maschinen', [...groups.bagger, ...groups.kipper, ...groups.mischer], { cols: 4 }],
    ['kran', [...groups.kran, kr], { cols: 3, scale: 2 }],
    ['klein', [...groups.klein, ...groups.gross], { cols: 6 }], ['arbeiter', groups.arbeiter, { cols: 6 }],
    ['figur', groups.figur, { cols: 10, scale: 6 }],
  ]) {
    const out = contactSheet(join(dir, `baustelle-${name}.png`), list, { scale: opts.scale || 3, cols: opts.cols * 2, night: true });
    console.log(`Vorschau: ${out}`);
  }
}
