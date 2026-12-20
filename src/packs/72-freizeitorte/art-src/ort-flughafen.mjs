// HD-Bilder des Freizeit-Orts 'freizeitorte:flughafen' (Pack 72-freizeitorte): Blatt ort-flughafen → art/ort-flughafen.png
// + .json. Start: node src/packs/72-freizeitorte/art-src/ort-flughafen.mjs [--vorschau]
//
// Bestand (plan/04 §7, Quelle src/packs/72-freizeitorte.js, field('flughafen') und die Stationen des Flughafens):
//   Ort 'freizeitorte:flughafen': L.width 350, eine Ebene (floorY 186, ceilY 52), drinnen mit Himmel (L.sky = true),
//   Raum 0…350 × 52…186. Bild 2·350 × 2·PS.MAX_H = 700 × 528, Bildzeile 0 = logisch y −48 (TOP). Himmel über dem
//   Dach und hinter dem großen Fenster durchsichtig: Dort zeigt der Kern den echten Himmel (Tag, Abend, Nacht, Sterne).
//
//   Frame-Name                                       → Herkunft
//   ort.freizeitorte:flughafen                       → indoorBackdrop('flughafen'): geschwungenes Terminaldach mit
//                                                      Flugzeug-Schild und Windsack, Decke mit Hängelampen (x 24, 110,
//                                                      196, 282, 328), Panoramafenster (x 14–336, y 63–169) aufs
//                                                      Rollfeld mit Tower, wartendem Flugzeug und Gepäckzug, Boden
//                                                      mit blauer Leitlinie.
//   ort.freizeitorte:flughafen.eingang               → door() für flughafen-eingang (20×32): Schiebetür aus Glas.
//   ort.freizeitorte:flughafen.gepaeck.rosa|blau|tuerkis → flughafen-gepaeck (64×34), phase 0–2: Gepäckband, der Koffer
//                                                      rückt je Phase 17 px weiter (rosa, blau mit Sonnenaufkleber,
//                                                      türkis mit Anhänger) wie suitcase().
//   ort.freizeitorte:flughafen.flugtafel.<ziel>      → flughafen-flugtafel (61×54): Abflugtafel mit vier Ferienzielen
//                                                      (camping, hotel, markt, atelier = DEST), das gewählte gelb.
//   ort.freizeitorte:flughafen.flugzeug(.nacht)      → flughafen-flugzeug (129×59): Gate-Fenster aufs Vorfeld (Tag bzw.
//                                                      Nacht mit Sternen und Rollbahnlichtern), Zielanzeige oben rechts.
//   ort.freizeitorte:flughafen.jet(.nacht)           → overlay: das Flugzeug (Pivot unten Mitte), nachts helle Fenster;
//                                                      phase 2 rollt es (früher S.time·4 mod 15).
//   ort.freizeitorte:flughafen.treppe                → overlay, phase 0/1: Fluggasttreppe an der vorderen Tür.
//   ort.freizeitorte:flughafen.ziel.<ziel>           → overlay: Bild des Ferienziels in der Zielanzeige (Pivot oben links).
//   ui.ort.freizeitorte:flughafen                    → Ortssymbol der Landkarte (14×14 wie die anderen Orte, plan/04 §8)
//
// Alle Frames außer ui.ort.* heißen ort.freizeitorte:flughafen.*: Der Bau legt sie auf die Ortsseite (lazy).
// Themenflächen: nur die Wiese am Rollfeld (RAMPS.grass) und die fernen Bäume (RAMPS.green) folgen der Jahreszeit.
// Sonst meidet das Ortsbild alle Töne, die der Kern umfärbt (RAMPS.leaf/soil/roof, Schlüssel der Kernfarben).
import { Sprite, RAMPS, PAL, C, mix, NIGHT, NIGHT_ALPHA, makeRamp, rampFrom } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const LOC = 'freizeitorte:flughafen', F = 'ort.' + LOC;
const BREITE = 350, BODEN = 186, TOP = 48, MAX_H = 264;
const W = 2 * BREITE, H = 2 * MAX_H;
const X = (lx) => Math.round(2 * lx);
const Y = (ly) => Math.round(2 * (ly + TOP));
const T = RAMPS;
const ZIELE = ['camping', 'hotel', 'markt', 'atelier'];   // = DEST in 72-freizeitorte.js

const ST = T.steel, PO = T.porcelain, BL = T.blue, GL = T.glass;
const GR = T.grass, LB = T.green;

const hash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function R(s, x, y, w, h, c) { s.rect(X(x), Y(y), X(x + w) - X(x), Y(y + h) - Y(y), c); }

/** Teil auf eigener Ebene mit Umriss (wie Sprite.part, Umrissfarbe fest). */
function teil(s, fn, umriss) {
  const p = new Sprite(s.w, s.h);
  fn(p);
  if (umriss) p.outline(umriss);
  return s.blit(p);
}
function funkeln(p, x, y, c, arm) { p.set(x, y, c).set(x - 1, y, arm).set(x + 1, y, arm).set(x, y - 1, arm).set(x, y + 1, arm); }

// ---------------------------------------------------------------- Flugzeug (seitlich, Nase rechts)

/**
 * Flugzeug in w×h, Nase rechts. opts: { blass } (fern im Ortsbild, ohne Umriss, helle Töne), nacht (Fenster hell).
 * Liefert { sprite, tuer: {x, y} } (Türschwelle vorn, HD-px).
 */
function flieger(w, h, { blass = false, nacht = false, klein = false } = {}) {
  const s = new Sprite(w, h);
  const rumpf = blass ? PO[2] : PO[3], rumpfD = blass ? PO[1] : PO[1], rumpfL = PO[4];
  const blau = blass ? BL[3] : BL[2], blauD = blass ? BL[2] : BL[1], blauL = BL[4];
  const fy = Math.round(h * 0.42), fh = Math.round(h * 0.34);      // Rumpf oben, Höhe
  const ink = blass ? null : T.night[0];
  // Leitwerk hinten (links)
  teil(s, (p) => {
    p.poly([[2, fy + 2], [Math.round(w * 0.05), 1], [Math.round(w * 0.16), 1], [Math.round(w * 0.24), fy + 2]], blau);
  }, ink);
  // Rumpf: Röhre mit runder Nase
  teil(s, (p) => {
    p.rrect(Math.round(w * 0.04), fy, Math.round(w * 0.86), fh, rumpf, 3);
    p.ellipse(Math.round(w * 0.88), fy + fh / 2 + 0.5, Math.round(w * 0.1), fh / 2 - 0.5, rumpf);
    p.poly([[Math.round(w * 0.02), fy + 2], [Math.round(w * 0.1), fy], [Math.round(w * 0.1), fy + fh - 2], [Math.round(w * 0.04), fy + fh - 4]], rumpf);
  }, ink);
  // Bauch dunkler, Lichtkante oben, blauer Streifen
  for (let x = 0; x < w; x++) {
    let top = -1, bot = -1;
    for (let y = 0; y < h; y++) if (s.get(x, y) === rumpf) { if (top < 0) top = y; bot = y; }
    if (top < 0) continue;
    s.set(x, top, rumpfL);
    for (let y = bot - Math.max(1, Math.round(fh * 0.18)); y <= bot; y++) if (s.get(x, y) === rumpf) s.set(x, y, rumpfD);
    const sy = top + Math.round(fh * 0.62);
    if (s.get(x, sy) === rumpf) s.set(x, sy, blau);
    if (s.get(x, sy + 1) === rumpf) s.set(x, sy + 1, blau);
  }
  // Fenster (rund), Cockpit, Tür vorn
  const fwy = fy + Math.round(fh * 0.3);
  for (let x = Math.round(w * 0.2); x < Math.round(w * 0.7); x += klein ? 5 : 8) {
    if (klein) { s.rect(x, fwy, 2, 2, nacht ? T.lamp[2] : GL[0]); continue; }
    const fc = nacht ? T.lamp[2] : GL[1];
    s.rect(x, fwy, 4, 5, fc).set(x, fwy, rumpf).set(x + 3, fwy, rumpf).set(x, fwy + 4, rumpf).set(x + 3, fwy + 4, rumpf);
    s.set(x + 1, fwy + 1, nacht ? T.lamp[4] : GL[3]);
    s.set(x + 2, fwy + 3, nacht ? T.lamp[1] : GL[0]);
  }
  const cx0 = Math.round(w * 0.88);
  s.poly([[cx0 - 2, fwy - 1], [cx0 + 8 * (klein ? 0.6 : 1), fwy - 1], [cx0 + 11 * (klein ? 0.6 : 1), fwy + 3], [cx0 - 2, fwy + 3]], nacht ? T.lamp[1] : T.charcoal[2]);
  if (!klein) s.set(cx0, fwy, nacht ? T.lamp[3] : GL[2]).set(cx0 + 1, fwy, nacht ? T.lamp[3] : GL[2]);
  const tx = Math.round(w * 0.76), tw = klein ? 4 : 8, th = Math.round(fh * 0.7);
  s.rect(tx, fwy - 3, tw, th, blass ? PO[1] : ST[1]);
  s.rect(tx + 1, fwy - 2, tw - 2, th - 1, rumpf);
  if (!klein) {
    s.rect(tx + 2, fwy - 1, tw - 4, 3, nacht ? T.lamp[2] : GL[1]).set(tx + 2, fwy - 1, nacht ? T.lamp[4] : GL[3]);
    s.rect(tx + tw - 3, fwy + 5, 1, 2, ST[1]);
  }
  // Flügel (zur Mitte, schräg nach hinten) mit Triebwerk
  teil(s, (p) => {
    p.poly([[Math.round(w * 0.36), fy + Math.round(fh * 0.7)], [Math.round(w * 0.56), fy + Math.round(fh * 0.7)],
      [Math.round(w * 0.42), fy + fh + Math.round(h * 0.12)], [Math.round(w * 0.3), fy + fh + Math.round(h * 0.12)]], blass ? ST[3] : ST[2]);
  }, ink);
  teil(s, (p) => {
    p.rrect(Math.round(w * 0.43), fy + fh - 1, Math.round(w * 0.14), Math.round(fh * 0.45), blass ? PO[1] : ST[3], 2);
  }, ink);
  s.rect(Math.round(w * 0.55), fy + fh, 2, Math.round(fh * 0.3), blauD);
  // Logo auf dem Leitwerk: Herz
  if (!klein) s.ascii(['.y.y.', 'yyyyy', '.yyy.', '..y..'], { y: blass ? T.yellow[3] : T.yellow[2] }, Math.round(w * 0.09), Math.round(fy * 0.4));
  // Fahrwerk
  const gy = fy + fh;
  for (const gx of [Math.round(w * 0.47), Math.round(w * 0.82)]) {
    if (blass) { s.rect(gx, gy, 2, h - gy - 2, ST[2]); s.rect(gx - 1, h - 3, 4, 3, T.charcoal[3]); continue; }
    s.rect(gx, gy, 2, h - gy - 4, ST[1]);
    s.circle(gx + 1, h - 4, 3, T.charcoal[1]).set(gx + 1, h - 4, ST[3]).set(gx, h - 6, T.charcoal[3]);
  }
  if (nacht) { s.rect(Math.round(w * 0.1), 0, 2, 2, T.red[2]); s.set(Math.round(w * 0.1), 0, T.red[3]); }
  return { sprite: s, tuer: { x: tx + Math.floor(tw / 2), y: fwy - 3 + th } };
}

// ---------------------------------------------------------------- Ferienziele (40×28 HD, Tafel und Zielanzeige)

function ziel(name) {
  const s = new Sprite(40, 28);
  if (name === 'camping') {
    s.rect(0, 0, 40, 28, GL[3]);
    s.poly([[0, 18], [10, 6], [18, 14], [26, 5], [40, 18]], T.lavender[2]);
    s.poly([[8, 8], [10, 6], [12, 8]], PO[3]).poly([[24, 7], [26, 5], [28, 7]], PO[3]);
    s.rect(0, 17, 40, 11, T.water[3]);
    s.rect(0, 20, 40, 8, GR[2]).rect(0, 20, 40, 1, GR[3]);
    // Tanne
    s.poly([[33, 4], [38, 20], [28, 20]], LB[1]).poly([[33, 4], [35, 12], [31, 12]], LB[2]).rect(32, 20, 2, 3, T.wood[1]);
    // Zelt
    teil(s, (p) => { p.poly([[8, 24], [17, 9], [26, 24]], T.orange[2]); }, T.orange[0]);
    s.poly([[17, 10], [26, 24], [21, 24]], T.orange[1]);
    s.poly([[17, 14], [20, 24], [14, 24]], T.walnut[1]);
    s.set(16, 11, T.orange[3]).set(15, 13, T.orange[3]);
    s.rect(0, 25, 40, 3, GR[1]);
  } else if (name === 'hotel') {
    s.rect(0, 0, 40, 28, GL[3]);
    s.circle(33, 6, 4, T.yellow[2]).set(32, 5, T.yellow[3]);
    teil(s, (p) => { p.rect(8, 6, 24, 20, T.lilac[3]); }, T.lilac[0]);
    s.rect(8, 6, 24, 2, T.lilac[2]);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { s.rect(10 + c * 6, 9 + r * 5, 3, 3, GL[1]); s.set(10 + c * 6, 9 + r * 5, GL[3]); }
    s.rect(17, 21, 6, 5, T.walnut[2]).rect(15, 20, 10, 1, T.red[2]);
    s.rect(19, 1, 1, 5, ST[1]).rect(20, 1, 4, 2, T.red[2]);
    s.rect(0, 26, 40, 2, T.sand[2]);
    // Palme
    s.rect(4, 12, 2, 14, T.wood[1]);
    s.poly([[5, 11], [0, 14], [1, 12]], LB[2]).poly([[5, 11], [10, 14], [9, 11]], LB[2]).poly([[5, 11], [2, 8], [6, 9]], LB[1]).poly([[5, 11], [9, 8], [6, 10]], LB[3]);
  } else if (name === 'markt') {
    s.rect(0, 0, 40, 28, GL[3]);
    // Markise rot-weiß mit Zacken
    for (let x = 4; x < 36; x++) for (let y = 4; y < 11; y++) s.set(x, y, Math.floor((x - 4) / 4) % 2 ? PO[3] : T.red[2]);
    for (let x = 4; x < 36; x++) if ((x - 4) % 4 < 2) s.set(x, 11, Math.floor((x - 4) / 4) % 2 ? PO[3] : T.red[2]);
    s.rect(4, 4, 32, 1, T.red[1]);
    s.rect(5, 11, 2, 15, T.wood[1]).rect(33, 11, 2, 15, T.wood[1]);
    // Tisch mit Kisten voller Obst
    teil(s, (p) => { p.rect(6, 17, 28, 7, T.wood[2]); }, T.wood[0]);
    s.rect(7, 17, 26, 1, T.wood[3]);
    for (const [cx, c] of [[10, T.red], [16, T.yellow], [22, T.green], [28, T.orange]]) {
      s.circle(cx, 15, 2, c[2]).set(cx - 1, 14, c[3]).set(cx + 1, 15, c[1]);
      s.circle(cx + 2, 16, 2, c[2]).set(cx + 1, 15, c[3]);
    }
    s.rect(0, 24, 40, 4, T.stone[3]);
    for (let x = 1; x < 40; x += 5) s.rect(x, 25, 3, 2, T.stone[4]);
  } else {
    // Atelier: Staffelei mit Bild (Sonne und Blume), Palette mit Farbklecksen
    s.rect(0, 0, 40, 28, T.cream[2]);
    s.rect(0, 22, 40, 6, T.wood[3]).rect(0, 22, 40, 1, T.wood[2]);
    s.rect(9, 4, 2, 22, T.wood[1]).rect(23, 4, 2, 22, T.wood[1]).rect(16, 2, 2, 22, T.wood[2]);
    teil(s, (p) => { p.rect(6, 5, 22, 14, PO[3]); }, T.walnut[1]);
    s.rect(7, 13, 20, 5, GR[3]);
    s.circle(22, 9, 2, T.yellow[2]);
    s.rect(12, 9, 1, 6, LB[1]).circle(12, 8, 2, T.pink[2]).set(12, 8, T.yellow[3]);
    s.rect(5, 19, 24, 2, T.wood[2]);
    // Palette
    teil(s, (p) => { p.ellipse(33, 22, 6, 4, T.birch[3]); }, T.birch[0]);
    s.set(31, 23, T.birch[0]);
    for (const [px, py, c] of [[30, 20, T.red[2]], [33, 19, T.blue[2]], [36, 21, T.yellow[2]], [35, 24, T.green[2]]]) s.rect(px, py, 2, 2, c);
  }
  return s;
}

// ---------------------------------------------------------------- Ortsbild

const s = new Sprite(W, H);

// Dach: flacher Bogen (weiß), darunter durchsichtige Fuge mit V-Stützen, Fassadenband mit Schild, Windsack
const dachOben = (lx) => 13 + 11 * ((lx - 175) / 175) ** 2;
function dach() {
  // V-Stützen zwischen Dach und Fassade
  for (let x = 20; x < BREITE; x += 40) {
    const top = dachOben(x) + 6;
    for (let k = 0; k <= 1; k++) {
      const x1 = x + (k ? 8 : -8);
      for (let t = 0; t <= 1; t += 0.02) {
        const lx = x + (x1 - x) * t, ly = 34 + (top - 34) * t;
        s.rect(X(lx), Y(ly), 2, 2, ST[2]);
        s.set(X(lx), Y(ly), ST[3]);
      }
    }
  }
  // Dachbogen
  for (let sx = 0; sx < W; sx++) {
    const lx = sx / 2, top = Y(dachOben(lx)), bot = top + 12;
    for (let sy = top; sy < bot; sy++) s.set(sx, sy, PO[2]);
    s.set(sx, top, PO[4]).set(sx, top + 1, PO[3]);
    s.set(sx, bot - 3, BL[2]).set(sx, bot - 2, BL[2]).set(sx, bot - 1, PO[0]);
  }
  // Fassadenband
  R(s, 0, 34, BREITE, 10, PO[2]);
  R(s, 0, 34, BREITE, 1, PO[3]);
  R(s, 0, 39, BREITE, 2, BL[3]);
  R(s, 0, 43, BREITE, 1, PO[1]);
  for (let x = 6; x < BREITE; x += 12) s.rect(X(x), Y(36), 2, 2, PO[1]);
  // Rundes Schild mit Flugzeug in der Mitte
  const cx = X(175), cy = Y(30);
  s.circle(cx, cy, 17, PO[0]).circle(cx, cy, 16, BL[2]).circle(cx, cy, 13, BL[1]);
  s.circle(cx - 2, cy - 2, 13, BL[2]);
  s.circle(cx, cy, 13, BL[2]);
  for (let a = 0; a < 360; a += 4) {
    const r = (a * Math.PI) / 180;
    if (a > 200 && a < 330) s.set(Math.round(cx + Math.cos(r) * 15), Math.round(cy + Math.sin(r) * 15), BL[3]);
  }
  const pf = new Sprite(28, 28);
  pf.ascii([
    '.............ww.............',
    '............wwww............',
    '............wwww............',
    '............wwww............',
    '............wwww............',
    '...........wwwwww...........',
    '.........wwwwwwwwww.........',
    '......wwwwwwwwwwwwwwww......',
    '...wwwwwwwwwwwwwwwwwwwwww...',
    '..wwwwwwwwwwwwwwwwwwwwwwww..',
    '..wwwww....wwwwww....wwwww..',
    '...........wwwwww...........',
    '............wwww............',
    '............wwww............',
    '............wwww............',
    '.........wwwwwwwwww.........',
    '........wwwwwwwwwwww........',
    '........www..ww..www........',
  ], { w: PO[3] });
  s.blit(pf, cx - 14, cy - 9);
  // Windsack auf dem Dach links (rechts oben liegen die Knöpfe)
  const wx = 22, wt = dachOben(wx);
  R(s, wx, wt - 18, 1, 19, ST[1]);
  s.rect(X(wx), Y(wt - 18), 1, X(19), ST[3]);
  s.rect(X(wx) - 1, Y(wt - 19), 4, 2, ST[2]);
  for (let k = 0; k < 14; k++) {
    const sx = X(wx) + 2 + k, half = 5 - Math.floor(k / 4), my = Y(wt - 16) + Math.floor(k / 3);
    for (let d = -half; d <= half; d++) s.set(sx, my + d, Math.floor(k / 4) % 2 ? PO[3] : T.orange[2]);
    s.set(sx, my + half, Math.floor(k / 4) % 2 ? PO[1] : T.orange[1]);
  }
}

// Decke mit Lichtfeldern; Hängelampen
function decke() {
  R(s, 0, 44, BREITE, 2, ST[1]);
  R(s, 0, 46, BREITE, 9, PO[1]);
  R(s, 0, 46, BREITE, 1, ST[2]);
  for (let x = 8; x < BREITE; x += 28) { R(s, x, 48, 16, 4, T.lamp[3]); s.rect(X(x), Y(48), X(16), 1, T.lamp[4]); s.rect(X(x), Y(52) - 1, X(16), 1, T.lamp[2]); }
  R(s, 0, 54, BREITE, 1, ST[2]);
}
function lampe(cx) {
  const x = X(cx);
  s.rect(x, Y(55), 1, Y(63) - Y(55), ST[1]);
  const l = new Sprite(24, 12);
  l.poly([[6, 0], [17, 0], [22, 7], [1, 7]], ST[3]);
  l.rect(7, 0, 9, 1, PO[4]);
  for (let y = 1; y < 7; y++) l.set(1 + Math.floor((7 - y) * 0.7) + 19, y, ST[2]);
  l.rect(2, 7, 20, 2, ST[2]);
  l.rect(4, 9, 16, 2, T.lamp[3]).rect(6, 11, 12, 1, T.lamp[2]);
  l.outline(ST[0]);
  s.blit(l, x - 12, Y(63));
}

// Wand, Panoramafenster mit Rollfeld, Sims
function fenster() {
  // Wand rundherum
  R(s, 0, 55, BREITE, 126, PO[2]);
  R(s, 0, 55, BREITE, 1, PO[3]);
  const x0 = 14, x1 = 336, y0 = 61, y1 = 169;
  // Rahmen
  R(s, x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4, ST[2]);
  s.rect(X(x0 - 2), Y(y0 - 2), X(x1 - x0 + 4), 1, ST[0]).rect(X(x0 - 2), Y(y0 - 2), 1, X(y1 - y0 + 4), ST[0]);
  s.rect(X(x0 - 2), Y(y1 + 2) - 1, X(x1 - x0 + 4), 1, ST[0]).rect(X(x1 + 2) - 1, Y(y0 - 2), 1, X(y1 - y0 + 4), ST[0]);
  s.rect(X(x0 - 2) + 1, Y(y0 - 2) + 1, X(x1 - x0 + 4) - 2, 1, ST[3]);
  // Glas: Himmel bleibt durchsichtig
  for (let sy = Y(y0); sy < Y(y1); sy++) for (let sx = X(x0); sx < X(x1); sx++) s.set(sx, sy, null);
  // ferne Berge (lavendel, blass), ohne Umriss
  for (let sx = X(x0); sx < X(x1); sx++) {
    const lx = sx / 2;
    const top = 98 + 9 * Math.sin(lx * 0.031 + 1.3) + 4 * Math.sin(lx * 0.083) + 3 * Math.sin(lx * 0.19);
    for (let sy = Y(top); sy < Y(124); sy++) s.set(sx, sy, T.lavender[3]);
    s.set(sx, Y(top), T.lavender[4]);
    const top2 = 110 + 5 * Math.sin(lx * 0.05 + 4) + 3 * Math.sin(lx * 0.13 + 1);
    for (let sy = Y(top2); sy < Y(124); sy++) s.set(sx, sy, T.lavender[2]);
  }
  // Schneekappen
  for (let sx = X(x0); sx < X(x1); sx++) {
    const lx = sx / 2;
    const top = 98 + 9 * Math.sin(lx * 0.031 + 1.3) + 4 * Math.sin(lx * 0.083) + 3 * Math.sin(lx * 0.19);
    if (top < 92) for (let k = 0; k < Math.round((92 - top) * 1.5); k++) s.set(sx, Y(top) + k, PO[3]);
  }
  // ferne Bäume (laub) und Wiese (gras): folgen der Jahreszeit. Gruppen aus runden und schlanken Bäumen.
  for (let i = 0; i < 36; i++) {
    const g = Math.floor(i / 3), cxl = x0 + 6 + g * 27 + (i % 3) * 6 + hash(i, 3) * 4;
    if (cxl > x1 - 8 || hash(i, 9) < 0.12) continue;
    const cx = X(cxl), cy = Y(121) - Math.floor(hash(i, 4) * 3);
    const schlank = hash(i, 8) < 0.3, r = 3 + Math.floor(hash(i, 5) * 3), ry = schlank ? r + 4 : r;
    s.ellipse(cx, cy - (ry - r), schlank ? r - 1 : r + 1, ry, LB[2]);
    s.ellipse(cx - 1, cy - (ry - r) - 1, Math.max(1, (schlank ? r - 1 : r + 1) - 2), Math.max(1, ry - 2), LB[3]);
    s.set(cx - 2, cy - ry - (ry - r) + 2, LB[4]);
    for (let k = -r - 1; k <= r + 1; k++) if (s.get(cx + k, cy + r - 1) === LB[2] || s.get(cx + k, cy + r - 1) === LB[3]) s.set(cx + k, cy + r - 1, LB[1]);
  }
  R(s, x0, 122, x1 - x0, 20, GR[3]);
  R(s, x0, 122, x1 - x0, 1, GR[4]);
  for (let i = 0; i < 60; i++) {
    const sx = X(x0) + Math.floor(hash(i, 6) * X(x1 - x0)), sy = Y(124) + Math.floor(hash(i, 7) * X(16));
    s.set(sx, sy, GR[2]).set(sx + 1, sy, GR[2]);
  }
  // Tower (hinter dem Vorfeld, auf der Wiese)
  const tx = 281;
  R(s, tx - 4, 88, 8, 54, PO[3]);
  R(s, tx + 2, 88, 2, 54, PO[1]);
  R(s, tx - 4, 88, 1, 54, PO[4]);
  for (let y = 100; y < 140; y += 10) R(s, tx - 4, y, 8, 2, BL[3]);
  R(s, tx - 9, 82, 18, 3, PO[2]);
  R(s, tx - 11, 75, 22, 7, GL[1]);
  for (let x = tx - 10; x < tx + 11; x += 4) R(s, x, 75, 1, 7, PO[1]);
  R(s, tx - 11, 75, 22, 1, GL[2]);
  R(s, tx - 12, 72, 24, 3, PO[3]);
  R(s, tx - 12, 74, 24, 1, PO[1]);
  R(s, tx - 1, 64, 1, 8, ST[1]);
  s.rect(X(tx - 1) - 1, Y(63), 4, 2, T.red[2]).set(X(tx - 1), Y(63), T.red[3]);
  // Rollfeld (Asphalt hell) mit Mittellinie, gelber Leitlinie, Randlichtern
  R(s, x0, 140, x1 - x0, 29, ST[3]);
  R(s, x0, 140, x1 - x0, 1, PO[2]);
  R(s, x0, 141, x1 - x0, 1, ST[2]);
  for (let x = x0 + 4; x < x1 - 8; x += 18) R(s, x, 154, 10, 1, PO[3]);
  for (let sx = X(x0); sx < X(x1); sx++) { const ly = 162 + Math.round(2 * Math.sin(sx * 0.02)); s.set(sx, Y(ly), T.yellow[2]); }
  for (let x = x0 + 6; x < x1; x += 20) { s.rect(X(x), Y(142), 2, 2, T.lamp[2]); s.set(X(x), Y(142), T.lamp[4]); }
  // wartendes Flugzeug (fern, blass) links auf dem Vorfeld, über dem Gepäckband sichtbar
  const fl = flieger(176, 56, { blass: true, klein: true });
  const fs = fl.sprite;
  fs.outline(PO[1]);
  s.blit(fs, X(18), Y(147) - 56);
  // Gepäckzug: kleiner Schlepper und zwei Wagen
  const gx = X(214), gy = Y(160);
  const zug = new Sprite(84, 20);
  teil(zug, (p) => {
    p.rect(0, 6, 22, 10, T.yellow[2]); p.rect(4, 0, 12, 7, T.yellow[2]);
    p.rect(30, 6, 22, 9, ST[2]); p.rect(58, 6, 22, 9, ST[2]);
  }, ST[0]);
  zug.rect(6, 2, 8, 3, GL[1]).rect(1, 7, 20, 1, T.yellow[3]);
  for (const [x, r] of [[32, T.pink], [40, BL], [60, T.teal], [68, T.orange]]) zug.rect(x, 2, 7, 6, r[2]).rect(x, 2, 7, 1, r[3]).rect(x + 6, 3, 1, 5, r[1]);
  zug.rect(22, 11, 8, 1, ST[1]).rect(52, 11, 6, 1, ST[1]);
  for (const x of [5, 17, 34, 48, 62, 76]) zug.circle(x, 17, 2.5, T.charcoal[2]).set(x, 17, ST[3]);
  s.blit(zug, gx, gy - 20);
  // Sprossen und Kämpfer (über der Landschaft)
  for (let x = 48; x < x1; x += 49) {
    R(s, x, y0, 3, y1 - y0, ST[3]);
    s.rect(X(x + 3) - 1, Y(y0), 1, X(y1 - y0), ST[2]);
    s.rect(X(x), Y(y0), 1, X(y1 - y0), PO[4]);
  }
  R(s, x0, 111, x1 - x0, 3, ST[3]);
  s.rect(X(x0), Y(114) - 1, X(x1 - x0), 1, ST[2]);
  s.rect(X(x0), Y(111), X(x1 - x0), 1, PO[4]);
  // Sims und Brüstung
  R(s, x0 - 4, 169, x1 - x0 + 8, 3, PO[3]);
  s.rect(X(x0 - 4), Y(172) - 1, X(x1 - x0 + 8), 1, PO[1]);
  R(s, 0, 172, BREITE, 9, GL[3]);
  R(s, 0, 172, BREITE, 1, PO[1]);
  for (let x = 30; x < BREITE - 20; x += 60) {
    R(s, x, 174, 30, 5, PO[2]);
    for (let k = 0; k < 4; k++) s.rect(X(x) + 4, Y(175) + k * 2, X(30) - 8, 1, ST[3]);
  }
}

function boden() {
  R(s, 0, 181, BREITE, 5, ST[2]);
  R(s, 0, 181, BREITE, 1, ST[3]);
  s.rect(0, Y(186) - 1, W, 1, ST[1]);
  const yb = Y(BODEN);
  s.rect(0, yb, W, H - yb, PO[2]);
  s.rect(0, yb, W, 2, PO[1]);
  // Fliesenfugen (versetzt) und Spiegelungen
  for (let y = yb + 14, r = 0; y < H; y += 14, r++) {
    s.rect(0, y, W, 1, PO[1]);
    for (let x = (r % 2) * 30; x < W; x += 60) s.rect(x, y - 13, 1, 13, PO[1]);
  }
  for (let x = 0; x < W; x += 60) s.rect(x + (Math.floor(x / 60) % 2) * 30, yb + 2, 1, 12, PO[1]);
  for (const x of [80, 260, 440, 600]) for (let k = 0; k < 40; k++) if (k % 3 !== 2) s.set(x + Math.floor(k / 3), yb + 4 + k, PO[3]);
  // blaue Leitlinie mit Pfeilspitzen nach rechts
  const yl = Y(206);
  s.rect(0, yl, W, 4, BL[2]).rect(0, yl, W, 1, BL[3]).rect(0, yl + 4, W, 1, BL[1]);
  for (let x = 30; x < W; x += 80) {
    for (let k = 0; k < 6; k++) { s.rect(x + k, yl - 6 + k, 2, 1, BL[2]); s.rect(x + k, yl + 9 - k, 2, 1, BL[2]); }
  }
}

dach();
decke();
fenster();
for (const x of [24, 110, 196, 282, 328]) lampe(x);
boden();

// ---------------------------------------------------------------- Dinge

/** Schiebetür aus Glas 20×32. */
function eingang() {
  const t = new Sprite(40, 64);
  teil(t, (p) => { p.rect(1, 0, 38, 64, ST[2]); }, ST[0]);
  t.rect(2, 1, 36, 1, ST[3]).rect(2, 1, 1, 62, ST[3]).rect(37, 1, 1, 62, ST[1]);
  // Kopfkasten mit Bewegungsmelder und blauem Schild (Tür mit Pfeil)
  t.rect(3, 2, 34, 8, ST[3]).rect(3, 9, 34, 1, ST[1]);
  t.rect(13, 3, 14, 6, BL[2]).rect(13, 3, 14, 1, BL[3]);
  t.ascii(['..w...', '.ww...', 'wwwwww', '.ww...', '..w...'], { w: PO[3] }, 17, 4);
  t.rect(31, 5, 3, 2, T.charcoal[2]).set(32, 5, T.red[2]);
  // zwei Glasflügel
  for (const [x, w] of [[4, 15], [21, 15]]) {
    t.rect(x, 11, w, 51, GL[2]);
    t.rect(x, 11, w, 1, GL[3]).rect(x, 11, 1, 51, GL[3]);
    for (let k = 0; k < 10; k++) { t.set(x + 3 + k, 40 - k * 2, GL[4]); t.set(x + 4 + k, 40 - k * 2, GL[3]); }
    t.rect(x + w - 1, 11, 1, 51, GL[0]);
  }
  t.rect(19, 11, 2, 51, ST[1]);
  t.rect(15, 30, 2, 12, ST[3]).rect(23, 30, 2, 12, ST[3]);
  t.rect(3, 62, 34, 2, T.charcoal[2]);
  return t;
}

/** Gepäckband 64×34 mit Koffer (phase 0–2: rosa, blau mit Aufkleber, türkis mit Anhänger), Koffer bei x 3 + 17·p. */
function gepaeck(p) {
  const t = new Sprite(128, 68);
  // Gestell und Band (leicht von oben)
  teil(t, (q) => { q.rect(0, 26, 128, 34, ST[2]); q.rect(4, 60, 8, 8, ST[2]); q.rect(116, 60, 8, 8, ST[2]); }, ST[0]);
  t.rect(1, 27, 126, 1, ST[3]).rect(1, 57, 126, 2, ST[1]);
  t.rect(1, 28, 126, 12, T.charcoal[2]);
  for (let x = 3; x < 126; x += 8) t.rect(x, 29, 1, 10, T.charcoal[3]);
  t.rect(1, 39, 126, 1, T.charcoal[1]);
  t.rect(1, 40, 126, 2, ST[3]);
  // Rollen vorn
  for (let x = 8; x < 124; x += 14) t.circle(x, 49, 4, T.charcoal[1]).circle(x, 49, 2, ST[3]).set(x - 1, 48, PO[4]);
  t.rect(1, 55, 126, 1, ST[1]);
  t.rect(5, 61, 6, 1, ST[3]).rect(117, 61, 6, 1, ST[3]);
  // Koffer
  const KR = [T.pink, BL, T.teal][p];
  const kx = 6 + 34 * p, ky = 2;
  teil(t, (q) => {
    q.rect(kx + 14, ky, 18, 3, T.charcoal[2]); q.rect(kx + 14, ky, 3, 8, T.charcoal[2]); q.rect(kx + 29, ky, 3, 8, T.charcoal[2]);
  }, T.charcoal[0]);
  teil(t, (q) => { q.rrect(kx + 2, ky + 7, 42, 31, KR[2], 3); }, KR[0]);
  for (let x = kx + 3; x < kx + 44; x++) for (let y = ky + 8; y < ky + 38; y++) {
    if (t.get(x, y) !== KR[2]) continue;
    if (y >= ky + 35 || x >= kx + 42) t.set(x, y, KR[1]);
    else if (y <= ky + 8 || x <= kx + 3) t.set(x, y, KR[3]);
  }
  for (const x of [kx + 11, kx + 33]) { t.rect(x, ky + 8, 3, 29, KR[1]); t.rect(x, ky + 8, 1, 29, KR[3]); }
  t.rect(kx + 5, ky + 9, 2, 1, KR[4]);
  if (p === 1) {                                     // Sonnenaufkleber mit Herz
    t.circle(kx + 23, ky + 22, 6, T.yellow[1]).circle(kx + 23, ky + 22, 5, T.yellow[2]);
    t.ascii(['r.r', 'rrr', '.r.'], { r: T.red[2] }, kx + 22, ky + 21);
    t.set(kx + 21, ky + 19, T.yellow[3]);
  }
  if (p === 2) {                                     // Anhänger an der Schnur
    t.rect(kx + 30, ky + 8, 1, 6, T.charcoal[2]);
    teil(t, (q) => { q.rect(kx + 26, ky + 13, 9, 12, PO[3]); }, T.cream[0]);
    t.rect(kx + 27, ky + 17, 7, 2, T.green[2]).rect(kx + 27, ky + 21, 5, 1, T.cream[1]);
  }
  return t;
}

/** Abflugtafel 61×54: Rahmen, Kopfleiste mit Flugzeug, vier Ferienziele, das gewählte (d) gelb umrandet. */
function tafel(d) {
  const t = new Sprite(122, 108);
  // Füße
  for (const x of [22, 96]) {
    t.rect(x, 96, 4, 10, ST[2]).rect(x, 96, 1, 10, ST[3]).rect(x + 3, 96, 1, 10, ST[1]);
    t.rect(x - 6, 105, 16, 3, ST[1]).rect(x - 6, 105, 16, 1, ST[3]);
  }
  teil(t, (q) => { q.rrect(1, 1, 120, 96, BL[1], 3); }, BL[0]);
  t.rect(3, 2, 116, 1, BL[2]).rect(2, 3, 1, 92, BL[2]);
  // Kopfleiste
  t.rect(6, 5, 110, 14, BL[0]);
  t.rect(6, 5, 110, 1, T.night[3]);
  const pf = ['....w....', '...www...', 'wwwwwwwww', '..wwwww..', '...www...', '...w.w...'];
  t.ascii(pf, { w: PO[3] }, 56, 8);
  for (let x = 10; x < 50; x += 5) t.rect(x, 11, 3, 2, T.yellow[x % 10 ? 3 : 2]);
  for (let x = 72; x < 112; x += 5) t.rect(x, 11, 3, 2, T.yellow[x % 10 ? 2 : 3]);
  // Bildschirm
  t.rect(6, 21, 110, 72, BL[4]);
  t.rect(6, 21, 110, 1, GL[4]);
  for (let i = 0; i < 4; i++) {
    const x = 9 + (i % 2) * 55, y = 24 + Math.floor(i / 2) * 35;
    if (i === d) {
      t.rect(x - 2, y - 2, 54, 35, T.yellow[1]);
      t.rect(x - 1, y - 1, 52, 33, T.yellow[2]);
      t.rect(x - 1, y - 1, 52, 1, T.yellow[3]);
    }
    t.rect(x + 1, y + 1, 48, 29, i === d ? PO[3] : PO[2]);
    t.rect(x + 1, y + 1, 48, 1, PO[1]).rect(x + 1, y + 29, 48, 1, PO[1]);
    t.blit(ziel(ZIELE[i]), x + 5, y + 2);
    if (i === d) {
      // kleines Flugzeug am gewählten Ziel
      t.ascii(['.y..', 'yyyy', '.y..'], { y: T.yellow[1] }, x + 42, y + 2);
      funkeln(t, x + 3, y + 1, PO[4], T.yellow[3]);
    }
  }
  return t;
}

/** Gate-Fenster 129×59 mit Vorfeld (Tag oder Nacht) und leerer Zielanzeige oben rechts. */
function gate(nacht) {
  const t = new Sprite(258, 118);
  // Brüstung unten
  teil(t, (q) => { q.rect(4, 96, 250, 20, PO[2]); q.rect(10, 116, 10, 2, ST[2]); q.rect(238, 116, 10, 2, ST[2]); }, ST[0]);
  t.rect(5, 97, 248, 1, PO[3]).rect(5, 113, 248, 2, PO[1]);
  for (let k = 0; k < 4; k++) t.rect(70, 101 + k * 3, 118, 1, ST[2]);
  // Rahmen
  teil(t, (q) => { q.rect(1, 1, 256, 96, ST[3]); }, ST[0]);
  t.rect(2, 2, 254, 1, PO[4]).rect(2, 2, 1, 94, PO[4]).rect(2, 94, 254, 2, ST[2]).rect(254, 2, 2, 94, ST[2]);
  // Blick: Himmel, ferne Hügel, Vorfeld
  const gx0 = 7, gy0 = 7, gw = 244, gh = 84;
  const v = new Sprite(gw, gh);
  const himmel = nacht ? [T.night[1], T.night[2]] : [GL[3], GL[2]];
  v.rect(0, 0, gw, gh, himmel[0]);
  v.rect(0, 24, gw, gh, himmel[1]);
  v.dither(0, 22, gw, 2, himmel[1], { only: himmel[0] });
  if (nacht) {
    for (let i = 0; i < 26; i++) {
      const sx = 2 + Math.floor(hash(i, 61) * (gw - 4)), sy = 2 + Math.floor(hash(i, 62) * 40);
      if (i % 6 === 0) funkeln(v, sx, sy, T.lamp[4], T.lamp[2]); else v.set(sx, sy, i % 2 ? T.lamp[3] : T.night[4]);
    }
    v.circle(124, 14, 6, T.lamp[3]).circle(127, 12, 5, T.night[1]);
  } else {
    for (const [cx, cy, k] of [[40, 14, 1], [150, 22, 0.7]]) {
      v.ellipse(cx, cy + 2, 14 * k, 4, T.cream[3]).ellipse(cx - 5 * k, cy, 6 * k, 5, T.cream[3]).ellipse(cx + 4 * k, cy - 2, 7 * k, 6, T.cream[4]);
    }
  }
  for (let x = 0; x < gw; x++) {
    const top = 46 + Math.round(4 * Math.sin(x * 0.04 + 1) + 2 * Math.sin(x * 0.11));
    for (let y = top; y < 58; y++) v.set(x, y, nacht ? T.night[3] : T.lavender[3]);
    v.set(x, top, nacht ? T.night[4] : T.lavender[4]);
  }
  // Vorfeld
  v.rect(0, 56, gw, gh - 56, nacht ? T.charcoal[3] : ST[3]);
  v.rect(0, 56, gw, 1, nacht ? T.charcoal[4] : PO[3]);
  for (let x = 0; x < gw; x++) { const y = 74 + Math.round(3 * Math.sin(x * 0.025 + 0.5)); v.set(x, y, T.yellow[2]).set(x, y + 1, T.yellow[1]); }
  for (let x = 6; x < gw; x += 22) v.rect(x, 64, 10, 1, nacht ? ST[2] : PO[4]);
  if (nacht) for (let x = 4; x < gw; x += 16) { v.rect(x, 57, 2, 2, BL[3]); v.set(x, 57, GL[4]); }
  t.blit(v, gx0, gy0);
  // Zielanzeige oben rechts (Bild kommt im overlay): Kasten an zwei Stangen
  t.rect(214, 7, 2, 4, ST[1]).rect(240, 7, 2, 4, ST[1]);
  teil(t, (q) => { q.rect(198, 10, 52, 36, T.night[1]); }, ST[0]);
  t.rect(199, 11, 50, 1, T.night[3]).rect(199, 44, 50, 1, T.night[0]);
  t.rect(203, 13, 42, 30, T.night[0]);
  // Glanz auf dem Fensterglas
  for (const [gx, gy, n] of [[14, 40, 16], [22, 40, 9]]) for (let k = 0; k < n; k++) t.set(gx + k, gy - k, nacht ? T.night[3] : GL[4]).set(gx + k + 1, gy - k, nacht ? T.night[3] : GL[4]);
  return t;
}

/** Fluggasttreppe 16×12 logisch: gelber Wagen mit Stufen nach oben rechts. */
function treppe() {
  const t = new Sprite(36, 28);
  teil(t, (q) => {
    q.poly([[2, 26], [28, 6], [34, 6], [34, 12], [10, 26]], ST[3]);
    q.rect(0, 20, 30, 6, T.yellow[2]);
  }, ST[0]);
  for (let k = 0; k < 6; k++) t.rect(6 + k * 4, 21 - k * 3, 5, 1, ST[1]);
  t.rect(1, 21, 28, 1, T.yellow[3]).rect(1, 24, 28, 1, T.yellow[1]);
  // Geländer
  for (let k = 0; k <= 26; k++) t.set(4 + k, 16 - Math.round(k * 0.77), ST[1]);
  t.rect(30, 0, 1, 7, ST[1]).rect(4, 16, 1, 5, ST[1]);
  for (const x of [5, 25]) t.circle(x, 26, 2, T.charcoal[2]).set(x, 26, ST[3]);
  return t;
}

/** Ortssymbol 14×14: Flugzeug von der Seite (weiß, blaues Leitwerk und Streifen, runde Fenster), Nase rechts. */
function symbol() {
  const t = new Sprite(14, 14);
  t.part((p) => {
    p.ascii([
      '..............',
      '..............',
      '..bb..........',
      '..bbb.........',
      '..bbbb........',
      '..wwwwwwwww...',
      '.wwwwwwwwwww..',
      '.wwwwwwwwwwww.',
      '..llllllllll..',
      '......ss......',
      '.....sss......',
      '....sss.......',
      '..............',
      '..............',
    ], { b: BL[2], w: PO[3], l: PO[1], s: ST[2] });
  }, BL[0]);
  for (const x of [3, 5, 7, 9]) t.set(x, 6, GL[1]);
  t.set(11, 6, T.charcoal[2]).set(10, 6, T.charcoal[2]);
  t.rect(2, 7, 10, 1, BL[2]);
  t.set(2, 5, PO[4]).set(3, 5, PO[4]).set(3, 2, BL[3]).set(3, 3, BL[3]);
  t.set(5, 11, ST[3]).set(6, 10, ST[3]);
  return t;
}

// Gepäckschalter. Hinter dem Band steht die Mitarbeiterin, die Bordkarte kommt aus dem Drucker.
function schalter() {
  const t = new Sprite(98, 68), haut = T.skinBrown, haar = T.charcoal;
  for (const x of [6, 90]) t.rect(x, 19, 3, 49, ST[1]).rect(x, 19, 1, 49, ST[3]);
  t.rrect(1, 0, 96, 22, BL[0], 4).rrect(3, 2, 92, 18, BL[1], 3);
  t.rect(5, 3, 88, 1, BL[3]);
  t.ascii(['..wwww..', '..w..w..', 'wwwwwwww', 'wywwwwyw', 'wywwwwyw', 'wywwwwyw', 'wwwwwwww'],
    { w: PO[4], y: T.yellow[2] }, 15, 5, 2);
  for (let x = 43; x < 78; x += 12) t.ascii(['ww...', '.ww..', '..ww.', '...ww', '..ww.', '.ww..', 'ww...'], { w: T.yellow[3] }, x, 8);
  t.rrect(36, 24, 24, 33, haar[0], 8);
  t.rrect(40, 50, 16, 14, BL[0], 3).rect(42, 51, 12, 12, BL[1]);
  t.poly([[43, 51], [53, 51], [47, 57]], T.yellow[2]);
  t.rrect(38, 29, 20, 20, haut[1], 4).rrect(39, 29, 18, 19, haut[2], 3);
  t.rrect(36, 26, 24, 9, haar[1], 4).rect(37, 33, 3, 8, haar[1]);
  t.rect(35, 29, 26, 3, BL[0]).rrect(37, 24, 22, 6, BL[1], 2).rect(46, 26, 4, 3, T.yellow[3]);
  for (const x of [43, 52]) t.rect(x, 38, 2, 3, haar[0]);
  t.set(46, 43, haut[0]).rect(47, 44, 3, 1, haut[0]).set(50, 43, haut[0]);
  t.rrect(14, 43, 24, 15, ST[0], 2).rect(16, 45, 20, 10, GL[1]);
  t.rect(18, 47, 8, 2, GL[4]).rect(18, 51, 16, 1, GL[3]).rect(25, 58, 2, 4, ST[0]);
  t.rrect(64, 51, 21, 12, ST[0], 2).rect(66, 52, 17, 7, ST[2]).rect(68, 54, 13, 2, ST[0]);
  t.rect(0, 60, 98, 8, BL[1]).rect(0, 60, 98, 2, BL[3]).rect(0, 64, 98, 2, BL[0]);
  return t;
}

function kontrolle(offen) {
  const t = new Sprite(32, 72), farbe = offen ? T.green : BL;
  for (const x of [0, 27]) {
    t.rect(x, 6, 5, 66, ST[0]).rect(x + 1, 6, 3, 65, ST[2]).rect(x + 1, 6, 1, 63, PO[3]);
    t.rect(x, 31, 5, 8, farbe[1]).rect(x + 1, 32, 3, 6, farbe[3]);
  }
  t.rrect(0, 0, 32, 14, ST[0], 3).rrect(1, 1, 30, 12, farbe[1], 3);
  t.rect(3, 2, 26, 1, farbe[3]);
  const zeichen = offen ? ['......ww', '.....ww.', 'w...ww..', 'ww.ww...', '.www....', '..w.....']
    : ['...ww...', '....ww..', 'wwwwwww.', 'wwwwwww.', '....ww..', '...ww...'];
  t.ascii(zeichen, { w: PO[4] }, 12, 4);
  return t;
}

// Schnittbild für die Reise. Acht große, einzeln besetzbare Fenster, mittig alle 19 logischen Pixel.
// Die Köpfe kommen aus dem aktiven Spiel, das Fahrwerk wird beim Abheben eingezogen.
function reiseflieger() {
  const t = new Sprite(480, 184), ink = T.night[0];
  const kontur = (fn) => teil(t, fn, ink);
  kontur((p) => p.poly([[17, 80], [5, 6], [36, 6], [101, 80]], BL[1]));
  t.poly([[9, 8], [35, 8], [86, 66], [68, 64]], BL[2]);
  t.rect(7, 8, 28, 2, BL[3]);
  t.ascii(['.yy.yy.', 'yyyyyyy', 'yyyyyyy', '.yyyyy.', '..yyy..', '...y...'], { y: T.yellow[2] }, 20, 31, 3);
  kontur((p) => {
    p.rrect(39, 61, 407, 73, PO[3], 34);
    p.poly([[6, 64], [89, 61], [89, 132], [55, 121], [22, 102]], PO[3]);
    p.ellipse(423, 101, 54, 32, PO[3]);
  });
  for (let y = 61; y <= 134; y++) for (let x = 0; x < t.w; x++) {
    if (t.get(x, y) !== PO[3]) continue;
    if (y <= 64) t.set(x, y, PO[4]);
    if (y >= 120) t.set(x, y, y > 129 ? ST[2] : PO[1]);
    if (y >= 111 && y <= 119) t.set(x, y, y < 114 ? BL[2] : BL[1]);
    if (y === 108) t.set(x, y, T.yellow[2]);
  }
  // Höhenleitwerk, Cockpit, Einstieg
  kontur((p) => p.poly([[3, 83], [44, 83], [49, 88], [7, 92]], ST[2]));
  t.rect(5, 84, 37, 2, PO[4]);
  t.poly([[413, 81], [445, 81], [463, 95], [413, 95]], ink);
  t.poly([[415, 83], [443, 83], [457, 93], [415, 93]], GL[1]).rect(428, 81, 3, 14, ink);
  t.rect(416, 84, 11, 2, GL[3]).rect(432, 84, 12, 2, GL[3]);
  t.rrect(382, 70, 21, 48, ST[1], 5).rrect(384, 72, 17, 44, PO[2], 4);
  t.rrect(387, 77, 11, 14, GL[1], 4).rect(387, 98, 5, 2, ST[1]);
  for (let i = 0; i < 8; i++) {
    const x = 74 + 38 * i;
    t.rrect(x, 69, 32, 37, ST[1], 8).rrect(x + 1, 70, 30, 35, PO[4], 7);
    t.rrect(x + 2, 71, 28, 32, BL[0], 6).rrect(x + 4, 73, 24, 28, GL[2], 5);
    t.rrect(x + 5, 84, 22, 17, T.teal[1], 4).rect(x + 8, 85, 16, 5, T.teal[3]);
  }
  kontur((p) => p.poly([[159, 119], [258, 119], [170, 172], [78, 172]], ST[2]));
  t.poly([[161, 120], [252, 120], [168, 161], [100, 161]], PO[2]);
  t.poly([[82, 171], [100, 161], [143, 161], [131, 171]], BL[1]);
  t.poly([[165, 121], [220, 121], [157, 125]], PO[4]);
  kontur((p) => p.rrect(203, 131, 67, 33, BL[1], 12));
  t.rrect(208, 133, 52, 7, BL[2], 3).rect(213, 134, 38, 1, BL[3]);
  t.ellipse(259, 147, 11, 16, PO[1]).ellipse(260, 147, 8, 13, T.charcoal[1]).ellipse(262, 147, 3, 6, ST[2]);
  return t;
}

function wolke() {
  const t = new Sprite(128, 48);
  for (const [x, y, r] of [[22, 32, 15], [40, 27, 20], [64, 24, 23], [86, 29, 17], [107, 34, 12]]) {
    t.circle(x, y, r, GL[4]).circle(x, y - 1, r - 1, PO[4]);
  }
  t.rrect(2, 31, 124, 17, GL[4], 8).rrect(5, 31, 119, 12, PO[4], 6);
  return t;
}

// ---------------------------------------------------------------- Blatt schreiben

const jet = flieger(172, 60);
const jetN = flieger(172, 60, { nacht: true });
const sheet = new SheetBuilder('ort-flughafen');
sheet.add(F, s, { logical: [BREITE, MAX_H] });
sheet.add(F + '.eingang', eingang(), { logical: [20, 32] });
['rosa', 'blau', 'tuerkis'].forEach((n, p) => sheet.add(F + '.gepaeck.' + n, gepaeck(p), { logical: [64, 34] }));
ZIELE.forEach((n, d) => sheet.add(F + '.flugtafel.' + n, tafel(d), { logical: [61, 54] }));
sheet.add(F + '.flugzeug', gate(false), { logical: [129, 59] });
sheet.add(F + '.flugzeug.nacht', gate(true), { logical: [129, 59] });
sheet.add(F + '.jet', jet.sprite, { pivot: { x: 86, y: 60 } });
sheet.add(F + '.jet.nacht', jetN.sprite, { pivot: { x: 86, y: 60 } });
sheet.add(F + '.treppe', treppe(), { pivot: { x: 0, y: 28 } });
sheet.add(F + '.schalter', schalter(), { pivot: { x: 0, y: 68 } });
sheet.add(F + '.kontrolle', kontrolle(false), { logical: [16, 36] });
sheet.add(F + '.kontrolle.gruen', kontrolle(true), { logical: [16, 36] });
sheet.add(F + '.reise', reiseflieger(), { pivot: { x: 0, y: 0 } });
sheet.add(F + '.wolke', wolke(), { pivot: { x: 0, y: 0 } });
for (const n of ZIELE) sheet.add(F + '.ziel.' + n, ziel(n), { pivot: { x: 0, y: 0 } });
sheet.add('ui.ort.' + LOC, symbol(), { logical: [7, 7] });
sheet.write(artDir(import.meta.url));
console.log('Tür des Jets (HD, von oben links):', jet.tuer);

// ---------------------------------------------------------------- Prüfung: Themenfarben nur in Wiese und Bäumen
{
  const tabu = new Set();
  for (const r of [T.leaf, T.soil, T.roof]) r.forEach((c) => tabu.add(c));
  for (const base of [C.grass, C.green, C.soil, C.roof, C.skyDayBot]) { makeRamp(base).forEach((c) => tabu.add(c)); rampFrom(base).forEach((c) => tabu.add(c)); }
  for (const c of [...GR, ...LB]) tabu.delete(c);
  const hit = s.colours().filter((c) => tabu.has(c));
  if (hit.length) throw new Error('Ortsbild ' + F + ' enthält Themenfarben außerhalb von Wiese/Bäumen: ' + hit.join(', '));
  const pal = new Set(Object.values(PAL));
  const fremd = s.colours().filter((c) => !pal.has(c));
  if (fremd.length) console.warn('Hinweis: Farben außerhalb der Palette: ' + fremd.join(', '));
}

// ---------------------------------------------------------------- Vorschau
if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const szene = (nacht, p, d) => {
    const v = new Sprite(W, H);
    const top = nacht ? '#141838' : '#8fd3ff', bot = nacht ? '#323a74' : '#d4f1ff';
    for (let i = 0; i < 14; i++) v.rect(0, Math.floor((i * Y(BODEN)) / 14), W, Math.ceil(Y(BODEN) / 14) + 1, mix(top, bot, i / 13));
    v.blit(s);
    const at = (spr, lx) => v.blit(spr, X(lx), Y(BODEN) - spr.h);
    at(eingang(), 3);
    at(gepaeck(p), 36);
    v.blit(schalter(), X(43), Y(152) - 68);
    at(kontrolle(true), 178);
    at(tafel(d), 116);
    at(gate(nacht), 195);
    const ox = X(195), oy = Y(BODEN - 59);
    const j = nacht ? jetN.sprite : jet.sprite;
    v.blit(j, ox + X(50) - 86, oy + X(45) - 60);
    v.blit(treppe(), ox + X(57), oy + X(46) - 28);
    v.blit(ziel(ZIELE[d]), ox + X(102), oy + X(5));
    if (nacht) v.px = v.px.map((c) => (c ? mix(c, NIGHT, NIGHT_ALPHA) : c));
    return v;
  };
  szene(false, 0, 0).toPNG(join(dir, 'ort-flughafen-tag.png'), 2);
  szene(true, 1, 2).toPNG(join(dir, 'ort-flughafen-nacht.png'), 2);
  const items = [eingang(), gepaeck(0), gepaeck(1), gepaeck(2), tafel(0), tafel(3), gate(false), gate(true), jet.sprite, jetN.sprite,
    treppe(), ...ZIELE.map(ziel), symbol()];
  const sh = new Sprite(900, 420);
  sh.rect(0, 0, sh.w, sh.h, '#f3e3cf');
  let x = 4, y = 4, row = 0;
  for (const it of items) {
    if (x + it.w > sh.w - 4) { x = 4; y += row + 6; row = 0; }
    sh.rect(x, y, it.w, it.h, '#c4e8cd');
    sh.blit(it, x, y);
    x += it.w + 6; row = Math.max(row, it.h);
  }
  sh.toPNG(join(dir, 'ort-flughafen-dinge.png'), 2);
  console.log('Vorschau: ' + dir);
}
