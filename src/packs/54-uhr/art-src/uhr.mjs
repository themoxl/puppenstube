// HD-Grafik für das Pack „Uhr & Zeittempo“ (src/packs/54-uhr.js), plan/04 H2 Teil 1 (nur Grafik).
// Start: node src/packs/54-uhr/art-src/uhr.mjs [--vorschau]  → ../art/uhr.png + uhr.json
//
// Bestand (54-uhr.js) und Frame-Namen → Herkunft. Alle Maße in HD-px (= 2× logisch).
//
// Typen
//   uhr:wanduhr                      wanduhrDraw 10×12 → 20×24, Pendel in der Mitte (Katalog, Bildtafel, Ruhe)
//   uhr:wanduhr.pendel.0–4  (Tag)    wanduhrDraw, Pendelausschlag d = pendel(S, o) ∈ −2…2 → Index d + 2
//   uhr:wanduhr.zeiger.std.0–11      zeigerPaar(Z_WAND_H): Stundenzeiger je Stunde (0 = 12 Uhr), ink
//   uhr:wanduhr.zeiger.min.0–11      zeigerPaar(Z_WAND_M): Minutenzeiger je 5 Minuten, rot, mit roter Nabe
//   uhr:standuhr                     standuhrDraw 12×34 → 24×68 (+4 px Krone oben, Pivot 0,72 als Slice),
//                                    Tür zu, Pendel in der Mitte
//   uhr:standuhr.zu.0–4     (Tag)    standuhrDraw s.open = 0, Pendel d + 2
//   uhr:standuhr.offen.0–4  (Tag)    standuhrDraw s.open > 0 (Tür aufgeklappt, kein Glasglanz), Pendel d + 2
//   uhr:standuhr.augen               standuhrDraw o.occ[0]: zwei Äuglein im Pendelfenster (Overlay, gleiche
//                                    Größe und gleicher Anker wie der Typ, Bau trimmt)
//   uhr:standuhr.augen.zu            dasselbe beim Blinzeln (heute: Äuglein weg; neu: zwei Lidstriche, optional)
//   uhr:standuhr.zeiger.std/min.0–11 zeigerPaar(Z_STAND_H/M) wie bei der Wanduhr
//   Zeiger-Frames: Pivot = linke obere Ecke des Nabenpixels, also zeichnen bei (cx, cy) wie zeigerPaar
//   (Wanduhr x+4, y+4; Standuhr x+5, y+6; Anzeige ox+9, y+7). Erst Stunde, dann Minute (Nabe obenauf).
//
// Anzeige oben Mitte (ui.hud, hudDraw / perlen / bildchen)
//   ui.uhr:blatt                     S_BLATT 15×15 → 30×30 (Zifferblatt ohne Zeiger), bei (ox+2, y)
//   ui.uhr:zeiger.std/min.0–11       Z_HUD_H/M (3/5 px), Pivot wie oben, bei (ox+9, y+7)
//   ui.uhr:tempo.normal|schnell|pause   box 9×9 + G_NORMAL/G_SCHNELL/G_PAUSE → 18×18, bei (ox+19, y+6)
//   ui.uhr:band                      Perlenband R(x, by−1, 32, 6) → 64×12
//   ui.uhr:perle.0–4                 Mo–Fr-Perle 3×3 → 6×6 (rot, orange, gelb, grün, blau)
//   ui.uhr:ring                      Ring der heutigen Perle 5×5 → 10×10, bei (bx−1, yy−1)
//   ui.uhr:herz.0–1                  HERZ (Sa lila, So rosa) 5×4 → 10×8
//   ui.uhr:herzring                  HERZ_RING 7×6 → 14×12, bei (bx−1, yy−1)
//   ui.uhr:bild.torte|fest|geschenk|stern   BILDER 5×5 → 7×9 (Kalenderbildchen statt Perle, passt in den Platz
//                                    eines Tages: Mo–Fr bei (bx, yy−0,5), Sa/So bei (bx+0,5, yy−0,5))
//   ui.uhr:funkel                    Funkelpunkt „neuer Tag“ (P GOLD), 6×6, Pivot Mitte
//   Sonne/Mond der Anzeige = icon.uhr:sonne / icon.uhr:mond (S_SONNE/S_MOND sind dieselben Karten)
//
// Symbole (icons)
//   icon.uhr:sonne, icon.uhr:mond, icon.uhr:uhr   SONNE_ROWS/MOND_ROWS/UHR_ROWS 7×7 → 14×14
//
// Partikel
//   p.uhr:klang.0–1  (Tag p.uhr:klang)  particles[KLANG]: Schallwelle „)“, nach rechts gezeichnet
//                                    (für vx < 0 gespiegelt), 6×8, Pivot = Mitte der senkrechten Kante
//
// Nicht als Bild: Pose uhr:aufziehen (nur arms/bob/face, kein draw/overlay), keine items, species,
// charLayers, looks, faces, Orte. Fremde Partikel 'note', 'sparkle' und Kalenderbildchen als { rows, pal }
// (aus wetter) bleiben Kern bzw. Code. Wackeln (wiggle) macht der Kern.
import { Sprite, RAMPS, hd } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

// SheetBuilder erlaubt keine Doppelpunkte im Namen, plan/04 §2.3 verlangt sie (Typ-Präfix 'uhr:').
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    const tag = opts.tag || null;
    super.add(name.replace(/:/g, '_'), sprite, { ...opts, tag: tag && tag.replace(/:/g, '_') });
    const it = this.items[this.items.length - 1];
    it.name = name;
    it.tag = tag;
    return this;
  }
}

// ---------------------------------------------------------------- Farben (nur PAL/RAMPS)
const HOLZ = RAMPS.wood;                     // Wanduhr (C.wood)
const KIRSCH = RAMPS.brick;                  // Standuhr: Grundton [3] ≈ STAND (Holz mit Rot), [2] ≈ STAND_D
const NUSS = RAMPS.walnut;                   // Pendelfenster innen (FENSTER)
const GELB = RAMPS.yellow;                   // Pendel (GOLD/GOLD_D), Sonne, Mond, Tempo aktiv (AKTIV)
const MESSING = RAMPS.gold;                  // Ring ums Zifferblatt
const CREME = RAMPS.cream;                   // Zifferblatt, Band, Tempo normal (CREME = C.white = cream3)
const ROT = RAMPS.red;

/** Ringfarbe nach Lichtrichtung abtönen: Pixel der Farbe col um (cx, cy) oben links heller, unten rechts dunkler. */
function ringLicht(s, cx, cy, col, light, dark) {
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    if (s.get(x, y) !== col) continue;
    const v = (x + 0.5 - cx) + (y + 0.5 - cy);
    if (v > 1.5) s.set(x, y, dark);
    else if (v < -1.5) s.set(x, y, light);
  }
  return s;
}

/** Strich-Markierung (2×2) auf einem Zifferblatt: 12, 3, 6, 9 Uhr bei Abstand r vom Mittelpunkt (cx, cy). */
function hauptstriche(p, cx, cy, r, col, lang = 2) {
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const ex = Math.round(Math.sin(a)), ey = -Math.round(Math.cos(a));
    for (let k = 0; k < lang; k++) {
      const mx = cx + ex * (r - k), my = cy + ey * (r - k);
      p.rect(Math.floor(mx - 1), Math.floor(my - 1), 2, 2, col);
    }
  }
}

/** Nebenpunkte (1 px) bei 1, 2, 4, 5 … Uhr. */
function nebenpunkte(p, cx, cy, r, col, size = 1) {
  for (let i = 0; i < 12; i++) {
    if (i % 3 === 0) continue;
    const a = (i * Math.PI) / 6;
    const x = cx + r * Math.sin(a), y = cy - r * Math.cos(a);
    p.rect(Math.floor(x - size / 2), Math.floor(y - size / 2), size, size, col);
  }
}

// ---------------------------------------------------------------- Pendel
/**
 * Pendel in ein Fenster: Stange vom Aufhängepunkt (ax, ay) zur Linse (Mitte bx, Oberkante by), Linse 4×h.
 * clip = [x, y, w, h]: Die Stange erscheint nur im Fenster (Aufhängepunkt darf dahinter liegen).
 */
function pendel(s, ax, ay, bx, by, h, clip) {
  const st = new Sprite(s.w, s.h);
  st.line(ax + 1, ay, bx, by - 1, GELB[1]);    // Stange: links Licht, rechts Schatten
  st.line(ax, ay, bx - 1, by - 1, GELB[2]);
  const [cx, cy, cw, ch] = clip;
  for (let y = cy; y < cy + ch; y++) for (let x = cx; x < cx + cw; x++) if (st.get(x, y)) s.set(x, y, st.get(x, y));
  const L = h === 4
    ? ['.lb.', 'lwbd', 'bbbd', '.dd.']
    : ['.lb.', 'lwbd', 'lbbd', 'bbbd', 'bbdd', '.dd.'];
  s.ascii(L, { l: GELB[3], w: GELB[4], b: GELB[2], d: GELB[1] }, bx - 2, by);
}

// ---------------------------------------------------------------- Wanduhr 10×12 → 20×24
function wanduhr(d) {
  const s = hd(10, 12);
  // Gehäuse (Holz), farbiger Umriss
  s.part((p) => {
    p.rrect(1, 1, 18, 22, HOLZ[2], 1);
    p.shadeShape(HOLZ[2], HOLZ, { depth: 2, highlight: 1 });
    p.set(3, 1, HOLZ[4]).set(4, 1, HOLZ[4]).set(1, 3, HOLZ[4]);
  }, HOLZ);
  // Pendelfenster, vertieft: dunkler Rand oben/links (Schatten der Kante), Glanzstrich rechts oben
  s.rect(4, 16, 12, 6, NUSS[1]);
  s.rect(4, 16, 12, 1, NUSS[0]).rect(4, 17, 1, 5, NUSS[0]);
  s.rect(4, 22, 12, 1, HOLZ[3]);
  const bx = 10 + 2 * d;
  pendel(s, 9, 9, bx, 18, 4, [4, 16, 12, 6]);
  s.set(14, 17, NUSS[2]).set(13, 18, NUSS[2]);
  // Zifferblatt mit Messingring
  s.part((p) => {
    p.ellipse(8.5, 8.5, 5.5, 5.5, CREME[3]);
    p.shadeShape(CREME[3], CREME, { depth: 1, highlight: 1 });
    p.set(5, 4, CREME[4]).set(4, 5, CREME[4]);
    hauptstriche(p, 9, 9, 5, 'inkSoft', 1);
  }, MESSING[2]);
  ringLicht(s, 9, 9, MESSING[2], MESSING[3], MESSING[1]);
  return s;
}

// ---------------------------------------------------------------- Standuhr 12×34 → 24×68 (+4 oben)
const OY = 4; // Überstand oben (Krone), Pivot (0, 72)
function standuhr(d, offen) {
  const s = new Sprite(24, 68 + OY);
  const Y = (y) => y + OY;
  // Krone: Messingknauf, darunter Gesims (dunkles Holz)
  s.part((p) => {
    p.ascii(['.lb.', 'lwbd', 'bbbd'], { l: GELB[3], w: GELB[4], b: GELB[2], d: GELB[1] }, 10, Y(-3));
  }, GELB);
  s.part((p) => {
    p.rect(4, Y(0), 16, 2, NUSS[2]);
    p.rect(4, Y(0), 16, 1, NUSS[3]);
    p.set(5, Y(0), NUSS[4]);
  }, NUSS);
  // Rumpf
  s.part((p) => {
    p.rect(3, Y(25), 18, 37, KIRSCH[3]);
    p.shadeShape(KIRSCH[3], KIRSCH, { depth: 2, highlight: 1 });
    // Maserung, sparsam
    p.rect(5, Y(56), 1, 4, KIRSCH[2]).rect(16, Y(57), 1, 3, KIRSCH[2]);
  }, KIRSCH);
  // Tür mit Glas (zu) bzw. offener Schrank (offen)
  s.part((p) => {
    p.rect(5, Y(27), 14, 28, KIRSCH[3]);
    p.rect(5, Y(27), 14, 1, KIRSCH[4]).rect(5, Y(27), 1, 28, KIRSCH[4]);
    p.rect(5, Y(54), 14, 1, KIRSCH[2]).rect(18, Y(27), 1, 28, KIRSCH[2]);
  }, offen ? null : KIRSCH[1]);
  // Fensterinneres
  s.rect(6, Y(28), 12, 26, NUSS[1]);
  s.rect(6, Y(28), 12, 1, NUSS[0]).rect(6, Y(29), 1, 25, NUSS[0]);
  if (offen) s.rect(6, Y(28), 12, 2, NUSS[0]).rect(7, Y(29), 1, 25, NUSS[0]);
  // Pendel
  pendel(s, 11, Y(28), 12 + 2 * d, Y(46), 6, [6, Y(28), 12, 26]);
  if (!offen) {
    // Glasglanz: zwei schräge Striche oben links, Messingknopf an der Tür
    s.line(7, Y(33), 10, Y(30), NUSS[2]).line(7, Y(36), 8, Y(35), NUSS[2]);
    s.rect(17, Y(40), 1, 2, GELB[2]).set(17, Y(40), GELB[4]);
  }
  // Sockel
  s.part((p) => {
    p.rect(1, Y(63), 22, 4, KIRSCH[2]);
    p.rect(1, Y(63), 22, 1, KIRSCH[3]);
    p.set(2, Y(63), KIRSCH[4]);
    p.rect(1, Y(66), 22, 1, KIRSCH[1]).rect(22, Y(64), 1, 3, KIRSCH[1]);
  }, KIRSCH);
  // Kopf mit Zifferblatt
  s.part((p) => {
    p.rect(1, Y(3), 22, 22, KIRSCH[3]);
    p.shadeShape(KIRSCH[3], KIRSCH, { depth: 2, highlight: 1 });
    p.set(2, Y(3), KIRSCH[4]).set(3, Y(3), KIRSCH[4]).set(2, Y(4), KIRSCH[4]);
  }, KIRSCH);
  s.part((p) => {
    p.ellipse(10.5, Y(12.5), 7.5, 7.5, MESSING[2]);
  }, MESSING[0]);
  ringLicht(s, 11, Y(13), MESSING[2], MESSING[3], MESSING[1]);
  s.part((p) => {
    p.ellipse(10.5, Y(12.5), 6.5, 6.5, CREME[3]);
    p.shadeShape(CREME[3], CREME, { depth: 1, highlight: 1 });
    p.set(7, Y(7), CREME[4]).set(6, Y(8), CREME[4]).set(5, Y(9), CREME[4]);
    hauptstriche(p, 11, Y(13), 6, 'inkSoft', 1);
    nebenpunkte(p, 11, Y(13), 5.5, CREME[0]);
  }, null);
  // Tür aufgeklappt: schmale Türkante rechts, mit Knopf
  if (offen) {
    s.part((p) => {
      p.rect(20, Y(27), 3, 31, KIRSCH[2]);
      p.rect(20, Y(27), 1, 31, KIRSCH[3]);
      p.set(21, Y(41), GELB[2]).set(21, Y(42), GELB[1]);
    }, KIRSCH);
  }
  return s;
}

/** Overlay: zwei Äuglein im Pendelfenster (logisch (4,16) und (7,16)), offen oder blinzelnd. */
function augen(zu) {
  const s = new Sprite(24, 68 + OY);
  const y = 32 + OY;
  for (const x of [7, 13]) {
    if (zu) {
      s.rect(x, y + 1, 4, 1, CREME[2]).set(x, y, CREME[1]).set(x + 3, y, CREME[1]);
    } else {
      s.ascii(['.ww.', 'wHkw', 'wkkw', '.ww.'], { w: CREME[3], k: 'eye', H: 'eyeHi' }, x, y - 1);
    }
  }
  return s;
}

// ---------------------------------------------------------------- Zeiger
/**
 * Zeiger-Frame: Linie von der Mitte (Nabe 2×2) in Richtung i (0 = 12 Uhr) mit Länge len (HD-px bis zur
 * Spitzenmitte), halbe Breite hw. Pivot = linke obere Ecke der Nabe.
 */
function zeiger(len, i, col, hw, nabe) {
  const cap = Math.ceil(len + hw) + 1;
  const N = 2 * (cap + 1), c = N / 2;
  const s = new Sprite(N, N);
  const a = (i * Math.PI) / 6;
  const vx = Math.round(Math.sin(a) * len * 1e6) / 1e6, vy = -Math.round(Math.cos(a) * len * 1e6) / 1e6;
  const vv = vx * vx + vy * vy;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const px = x + 0.5 - c, py = y + 0.5 - c;
    const t = Math.max(0, Math.min(1, (px * vx + py * vy) / vv));
    if (Math.hypot(px - vx * t, py - vy * t) <= hw + 1e-9) s.set(x, y, col);
  }
  if (nabe) s.rect(c - 1, c - 1, 2, 2, nabe[0]).set(c - 1, c - 1, nabe[1]);
  return { s, pivot: { x: c - 1, y: c - 1 } };
}

// ---------------------------------------------------------------- Anzeige
function hudBlatt() {
  const s = new Sprite(30, 30);
  s.part((p) => {
    p.ellipse(14.5, 14.5, 13.5, 13.5, CREME[3]);
    p.shadeShape(CREME[3], CREME, { depth: 2, highlight: 1 });
    p.rect(8, 3, 3, 1, CREME[4]).rect(5, 5, 2, 1, CREME[4]).rect(4, 6, 1, 2, CREME[4]);
    hauptstriche(p, 15, 15, 11, 'ink', 2);
    nebenpunkte(p, 15, 15, 10.5, 'inkSoft', 2);
  }, 'ink');
  return s;
}

const G_NORMAL = ['kk....', 'kkk...', 'kkkk..', 'kkkkk.', 'kkkkkk', 'kkkkkk', 'kkkkk.', 'kkkk..', 'kkk...', 'kk....'];
const G_SCHNELL = ['k....k....', 'kk...kk...', 'kkk..kkk..', 'kkkk.kkkk.', 'kkkkkkkkkk', 'kkkkkkkkkk',
  'kkkk.kkkk.', 'kkk..kkk..', 'kk...kk...', 'k....k....'];
const G_PAUSE = ['.kk..kk.', 'kkk.kkk.', 'kkk.kkk.', 'kkk.kkk.', 'kkk.kkk.', 'kkk.kkk.', 'kkk.kkk.', 'kkk.kkk.',
  'kkk.kkk.', '.kk..kk.'];
function tempo(art) {
  const s = new Sprite(18, 18);
  const aktiv = art !== 'normal';
  const R = aktiv ? GELB : CREME, base = aktiv ? GELB[3] : CREME[3];
  s.part((p) => {
    p.rrect(1, 1, 16, 16, base, 1);
    p.shadeShape(base, R, { depth: 1, highlight: 1 });
  }, 'ink');
  const g = art === 'normal' ? G_NORMAL : art === 'schnell' ? G_SCHNELL : G_PAUSE;
  const gx = art === 'normal' ? 6 : art === 'schnell' ? 4 : 5;
  s.ascii(g, { k: 'ink' }, gx, 4);
  return s;
}

function band() {
  const s = new Sprite(64, 12);
  s.rect(0, 0, 64, 12, 'inkSoft');
  s.rect(1, 1, 62, 10, CREME[3]);
  s.rect(1, 1, 62, 1, CREME[4]).rect(1, 10, 62, 1, CREME[2]);
  s.set(0, 0, null).set(63, 0, null).set(0, 11, null).set(63, 11, null);
  return s;
}

const PERL_RAMPEN = [RAMPS.red, RAMPS.orange, RAMPS.yellow, RAMPS.green, RAMPS.blue];
function perle(r) {
  const s = new Sprite(6, 6);
  s.ascii(['.oooo.', 'oHlbbo', 'olbbdo', 'obbbdo', 'obddoo', '.oooo.'],
    { o: r[1], H: r[4], l: r[3], b: r[2], d: r[1] });
  // Rand unten rechts dunkler als oben links: Kante oben/links im Grundton-Schatten, unten/rechts Umriss
  s.set(1, 0, r[1]).set(5, 4, r[0]).set(4, 5, r[0]).set(3, 5, r[0]).set(5, 3, r[0]).set(2, 5, r[0]).set(5, 2, r[0]);
  return s;
}

const HERZ_ASCII = ['.oo...oo..', 'oHlbobbbo.', 'olbbbbbbdo', 'obbbbbbbdo', '.obbbbbdo.', '..obbbdo..',
  '...obdo...', '....oo....'];
function herz(r) {
  const s = new Sprite(10, 8);
  s.ascii(HERZ_ASCII, { o: r[1], H: r[4], l: r[3], b: r[2], d: r[1] });
  // unten rechts dunkler Umriss
  for (const [x, y] of [[9, 2], [9, 3], [8, 4], [7, 5], [6, 6], [5, 7], [4, 7]]) s.set(x, y, r[0]);
  return s;
}

/** Ring um eine Form (Perle oder Herz): innen 1 px ink, außen 1 px Messing. */
function ring(form, w, h) {
  const s = new Sprite(w, h);
  s.blit(form, 2, 2);
  const m = s.colours();
  s.outline('ink').outline(MESSING[2]);
  for (const c of m) s.replace(c, null);
  ringLicht(s, w / 2, h / 2, MESSING[2], MESSING[3], MESSING[1]);
  return s;
}

// Kalenderbildchen 7×9 (ersetzen ihre Perle). Ein Wochentag hat 8 HD-px (Perle 6 + Lücke 2): 7 px breit lässt
// zwischen zwei Bildchen 1 px Luft, und der dunkle Umriss trennt sie, auch wenn jeder Tag eins hat (vorher
// 10×10: Torten nebeneinander verschmolzen zu einem Balken). Unten bündig, damit eine Reihe ruhig steht.
const BILD_W = 7, BILD_H = 9;
const BILDER = {
  torte: [
    ['..f.f..', '..r.r..', '..R.R..', '.ooooo.', 'oPPPPPo', 'oppPppd', 'occCccd', 'opppppd', '.ddddd.'],
    { f: GELB[3], r: ROT[2], R: ROT[1], o: RAMPS.pink[1], d: RAMPS.pink[0], P: RAMPS.pink[3], p: RAMPS.pink[2],
      c: RAMPS.sand[3], C: RAMPS.sand[4] },
  ],
  fest: [
    ['..ooo..', '.oHlbo.', 'oHlbbbo', 'olbbbdo', 'obbbbdo', '.obbdo.', '..ooo..', '...k...', '..k....'],
    { o: ROT[0], H: ROT[4], l: ROT[3], b: ROT[2], d: ROT[1], k: 'inkSoft' },
  ],
  geschenk: [
    ['.yy.yy.', 'y.yYy.y', '.yyYyy.', 'oLLyLLo', 'obbybdo', 'oYYYYYo', 'obbydbo', 'oddyddo', '.ooooo.'],
    { y: GELB[2], Y: GELB[1], L: RAMPS.blue[3], b: RAMPS.blue[2], d: RAMPS.blue[1], o: RAMPS.blue[0] },
  ],
  stern: [
    ['.......', '...o...', '..oHo..', 'ooolyoo', 'oHyyydo', '.oyyyo.', '.oyydo.', 'oyo.odo', 'oo...oo'],
    { o: GELB[0], H: GELB[4], l: GELB[3], y: GELB[2], d: GELB[1] },
  ],
};
function bild(name) {
  const s = new Sprite(BILD_W, BILD_H);
  const [rows, leg] = BILDER[name];
  if (rows.length !== BILD_H || rows.some((r) => r.length !== BILD_W)) throw new Error(`bild.${name}: ${BILD_W}×${BILD_H}`);
  return s.ascii(rows, leg);
}

function funkel() {
  const s = new Sprite(6, 6);
  return s.sparkle(2, 2, GELB[4], 2, MESSING[2]);
}

// ---------------------------------------------------------------- Symbole 14×14
function iconSonne() {
  const s = new Sprite(14, 14);
  // Strahlen (2×2) an den Stellen der 7×7-Karte
  for (const [x, y] of [[0, 0], [6, 0], [12, 0], [0, 6], [12, 6], [0, 12], [6, 12], [12, 12]]) {
    s.rect(x, y, 2, 2, RAMPS.orange[2]);
  }
  s.part((p) => {                              // höchstens 5 Farben: Orange 1/2, Gelb 2/3/4
    p.ellipse(6.5, 6.5, 3.5, 3.5, GELB[2]);
    p.shadeShape(GELB[2], GELB, { depth: 0, highlight: 1 });
    p.set(4, 4, GELB[4]).set(5, 4, GELB[4]).set(4, 5, GELB[4]);
  }, RAMPS.orange[1]);
  return s;
}

function iconMond() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.ellipse(6, 7, 5.5, 6, GELB[2]);
    p.ellipse(10.5, 5.5, 4.5, 5, null);
    p.shadeShape(GELB[2], GELB, { depth: 1, highlight: 1 });
    p.set(3, 3, GELB[4]).set(2, 4, GELB[4]);
  }, GELB[0]);
  s.sparkle(12, 2, GELB[4], 1, GELB[3]);
  s.set(10, 9, GELB[4]);
  return s;
}

function iconUhr() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.ellipse(6.5, 6.5, 5.5, 5.5, CREME[3]);
    p.shadeShape(CREME[3], CREME, { depth: 1, highlight: 1 });
    p.rect(6, 3, 2, 5, 'ink');                 // Zeiger nach oben
    p.rect(6, 6, 4, 2, 'ink');                 // Zeiger nach rechts
    p.set(6, 6, ROT[2]);
  }, 'ink');
  return s;
}

// ---------------------------------------------------------------- Partikel
function klang(n) {
  const s = new Sprite(6, 8);
  const rows = n === 0
    ? ['......', '..y...', '...yy.', '...dy.', '...dy.', '...yy.', '..y...', '......']
    : ['y..y..', '.y..y.', '.y..yy', '..y.dy', '..y.dy', '.y..yy', '.y..y.', 'y..y..'];
  return s.ascii(rows, { y: GELB[1], d: MESSING[1] });
}

// ---------------------------------------------------------------- Blatt
const sheet = new Blatt('uhr');
const ruhe = 2;

sheet.add('uhr:wanduhr', wanduhr(0), { logical: [10, 12] });
for (let n = 0; n <= 4; n++) sheet.add(`uhr:wanduhr.pendel.${n}`, wanduhr(n - ruhe), { tag: 'uhr:wanduhr.pendel', duration: 120, logical: [10, 12] });

const SP = { x: 0, y: 68 + OY };
sheet.add('uhr:standuhr', standuhr(0, false), { pivot: SP });
for (const st of ['zu', 'offen']) {
  for (let n = 0; n <= 4; n++) sheet.add(`uhr:standuhr.${st}.${n}`, standuhr(n - ruhe, st === 'offen'), { tag: `uhr:standuhr.${st}`, duration: 120, pivot: SP });
}
sheet.add('uhr:standuhr.augen', augen(false), { pivot: SP });
sheet.add('uhr:standuhr.augen.zu', augen(true), { pivot: SP });

// Zeiger: [Name, Stunden-Länge, Minuten-Länge] in HD-px bis zur Spitzenmitte
const NABE = [ROT[2], ROT[4]];
for (const [pre, lh, lm] of [['uhr:wanduhr.zeiger', 3, 4.5], ['uhr:standuhr.zeiger', 4, 5.5], ['ui.uhr:zeiger', 6, 10]]) {
  for (let i = 0; i < 12; i++) {
    const z = zeiger(lh, i, 'ink', 1.0, null);
    sheet.add(`${pre}.std.${i}`, z.s, { pivot: z.pivot });
  }
  for (let i = 0; i < 12; i++) {
    const z = zeiger(lm, i, ROT[2], 0.75, NABE);
    sheet.add(`${pre}.min.${i}`, z.s, { pivot: z.pivot });
  }
}

sheet.add('ui.uhr:blatt', hudBlatt());
for (const t of ['normal', 'schnell', 'pause']) sheet.add(`ui.uhr:tempo.${t}`, tempo(t));
sheet.add('ui.uhr:band', band());
PERL_RAMPEN.forEach((r, i) => sheet.add(`ui.uhr:perle.${i}`, perle(r)));
sheet.add('ui.uhr:ring', ring(perle(RAMPS.red), 10, 10));
sheet.add('ui.uhr:herz.0', herz(RAMPS.lilac));
sheet.add('ui.uhr:herz.1', herz(RAMPS.pink));
sheet.add('ui.uhr:herzring', ring(herz(RAMPS.pink), 14, 12));
for (const b of Object.keys(BILDER)) sheet.add(`ui.uhr:bild.${b}`, bild(b));
sheet.add('ui.uhr:funkel', funkel(), { pivot: { x: 2, y: 2 } });

sheet.add('icon.uhr:sonne', iconSonne());
sheet.add('icon.uhr:mond', iconMond());
sheet.add('icon.uhr:uhr', iconUhr());

for (let n = 0; n < 2; n++) sheet.add(`p.uhr:klang.${n}`, klang(n), { tag: 'p.uhr:klang', duration: 200, pivot: { x: 4, y: 4 } });

sheet.write(artDir(import.meta.url));

// ---------------------------------------------------------------- Vorschau (nicht nach art/)
if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const F = new Map(sheet.items.map((i) => [i.name, i]));
  const at = (dst, name, x, y) => {             // Frame mit Pivot auf (x, y) stempeln
    const it = F.get(name);
    const pv = it.pivot || { x: 0, y: it.sprite.h };
    dst.blit(it.sprite, x - pv.x, y - pv.y);
  };
  // Uhren mit Zeigern (10:10, 3:00, 7:35) in allen Zuständen
  const uhren = [];
  for (const [h, m] of [[10, 2], [3, 0], [7, 7]]) {
    const w = new Sprite(20, 24);
    at(w, 'uhr:wanduhr', 0, 24); at(w, `uhr:wanduhr.zeiger.std.${h}`, 8, 8); at(w, `uhr:wanduhr.zeiger.min.${m}`, 8, 8);
    uhren.push(w);
  }
  for (const [nm, h, m, aug] of [['uhr:standuhr.zu.0', 10, 2, 0], ['uhr:standuhr.offen.4', 4, 9, 1], ['uhr:standuhr.zu.3', 12 % 12, 6, 2]]) {
    const st = new Sprite(24, 72);
    at(st, nm, 0, 72); at(st, `uhr:standuhr.zeiger.std.${h}`, 10, 12 + OY); at(st, `uhr:standuhr.zeiger.min.${m}`, 10, 12 + OY);
    if (aug === 1) at(st, 'uhr:standuhr.augen', 0, 72);
    if (aug === 2) at(st, 'uhr:standuhr.augen.zu', 0, 72);
    uhren.push(st);
  }
  for (let n = 0; n <= 4; n++) uhren.push(F.get(`uhr:wanduhr.pendel.${n}`).sprite);
  console.log('Vorschau:', join(dir, 'uhr-uhren.png'));
  const { contactSheet } = await import('../../../../tools/pixel/lib.mjs');
  contactSheet(join(dir, 'uhr-uhren.png'), uhren, { scale: 5, cols: 5, night: true });

  // Anzeige wie im Spiel (hudDraw): Tag normal, schnell mit Bildchen, Nacht angehalten, zwei Wochen voller Bildchen
  const hud = [];
  // Woche: je Tag ein Bildchen-Name oder null (Perle); die letzten beiden wie im QA-Fall (jeder Tag ein Bildchen)
  const T3F3 = ['torte', 'torte', 'torte', 'fest', 'fest', 'fest', 'stern'];
  const WE = ['stern', 'geschenk', 'torte', 'torte', 'fest', 'torte', 'torte'];
  const LEER = [null, null, null, null, null, null, null], ZWEI = [null, 'geschenk', null, 'torte', null, null, null];
  for (const [t, sonne, wd, woche] of [['normal', true, 2, LEER], ['schnell', true, 5, ZWEI], ['pause', false, 0, LEER],
    ['normal', true, 3, T3F3], ['schnell', true, 6, WE]]) {
    const g = new Sprite(64, 46);
    const Y0 = 2, ox = 2;                      // HD: x = 0 ist HUD-x, ox = x + 1 logisch
    at(g, 'ui.uhr:blatt', ox + 4, Y0 + 30);
    at(g, 'ui.uhr:zeiger.std.10', ox + 18, Y0 + 14); at(g, 'ui.uhr:zeiger.min.2', ox + 18, Y0 + 14);
    at(g, sonne ? 'icon.uhr:sonne' : 'icon.uhr:mond', ox + 40, Y0 - 2 + 14);
    at(g, `ui.uhr:tempo.${t}`, ox + 38, Y0 + 12 + 18);
    at(g, 'ui.uhr:band', 0, Y0 + 30 + 12);
    const PX = [0, 4, 8, 12, 16, 20, 25];
    for (let i = 0; i < 7; i++) {
      const bx = ox + 2 * PX[i], by = Y0 + 32 - (i === wd ? 2 : 0);
      // Bildchen 7×9 wie perlen(): Mo–Fr bündig mit der Perle, Sa/So 1 px eingerückt; Oberkante 1 px über der Perle
      if (woche[i]) { at(g, `ui.uhr:bild.${woche[i]}`, bx + (i < 5 ? 0 : 1), by - 1 + 9); continue; }
      if (i < 5) {
        if (i === wd) at(g, 'ui.uhr:ring', bx - 2, by - 2 + 10);
        at(g, `ui.uhr:perle.${i}`, bx, by + 6);
      } else {
        if (i === wd) at(g, 'ui.uhr:herzring', bx - 2, by - 2 + 12);
        at(g, `ui.uhr:herz.${i - 5}`, bx, by + 8);
      }
      if (i === wd && woche[i]) { at(g, 'ui.uhr:funkel', bx - 2, by - 4); }
    }
    hud.push(g);
  }
  const extra = ['ui.uhr:bild.torte', 'ui.uhr:bild.fest', 'ui.uhr:bild.geschenk', 'ui.uhr:bild.stern',
    'icon.uhr:sonne', 'icon.uhr:mond', 'icon.uhr:uhr', 'p.uhr:klang.0', 'p.uhr:klang.1', 'ui.uhr:funkel'];
  const ex = extra.map((n) => F.get(n).sprite);
  console.log('Vorschau:', join(dir, 'uhr-anzeige.png'));
  contactSheet(join(dir, 'uhr-anzeige.png'), [...hud], { scale: 6, cols: 3, floor: false, bg: '#8fd3ff' });
  contactSheet(join(dir, 'uhr-teile.png'), ex, { scale: 8, cols: 5, floor: false, night: true, bg: '#f6ead8' });
  console.log('Vorschau:', join(dir, 'uhr-teile.png'));
}
