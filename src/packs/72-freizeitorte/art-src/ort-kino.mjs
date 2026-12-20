// HD-Bilder des Freizeit-Orts 'freizeitorte:kino' (Pack 72-freizeitorte): Blatt ort-kino → art/ort-kino.png + .json.
// Start: node src/packs/72-freizeitorte/art-src/ort-kino.mjs [--vorschau]
//
// Bestand (plan/04 §7, Quelle src/packs/72-freizeitorte.js, field('kino') und die Stationen des Kinos):
//   Ort 'freizeitorte:kino': L.width 350, eine Ebene (floorY 186, ceilY 52), drinnen mit Himmel (L.sky = true),
//   Raum 0…350 × 52…186 (tags innen, Nachtschleier des Kerns). Bild 2·350 × 2·PS.MAX_H = 700 × 528,
//   Bildzeile 0 = logisch y −48 (TOP), also Sprite-Zeile = 2·(y + 48). Himmel über dem Dach durchsichtig.
//
//   Frame-Name                               → Herkunft
//   ort.freizeitorte:kino                    → indoorBackdrop('kino'): Dachkante mit Kinoschild (Stern, Filmstreifen,
//                                              Glühbirnen), Sternendecke, Samtvorhang hinter der Leinwand (Volant,
//                                              Raffhalter), Pfeiler, Foyerwand mit drei Filmplakaten (Hase, Rakete,
//                                              Fische = die drei Filme), Wandleuchten (x 171, 238, 326), Teppich.
//   ort.freizeitorte:kino.eingang            → door() für kino-eingang (20×32): gepolsterte Kinotür mit Bullauge.
//   ort.freizeitorte:kino.leinwand.wiese     → kino-leinwand (115×77), phase 0: Leinwand mit Wiesenfilm (Hintergrund)
//   ort.freizeitorte:kino.leinwand.weltall   → phase 1: Weltraumfilm, ort.…leinwand.meer → phase 2: Meeresfilm.
//   ort.freizeitorte:kino.hase.0/1           → Darsteller im overlay (früher dx = S.time·5 mod 15): Hase sitzt / springt
//   ort.freizeitorte:kino.rakete.0/1         → Rakete mit flackernder Flamme (Tag, je 140 ms)
//   ort.freizeitorte:kino.fisch.<farbe>.0/1  → drei Fische (rosa, tuerkis, gelb = palette[0..2]), Schwanzschlag
//   ort.freizeitorte:kino.sessel             → kino-sessel (101×27): vier Kinosessel (Sitzhöhe 8 = sitY)
//   ort.freizeitorte:kino.popcorn.0/1/2      → kino-popcorn (56×49): Popcornwagen, Körner springen (Tag, je 260 ms)
//   ui.ort.freizeitorte:kino                 → Ortssymbol der Landkarte (14×14 wie die anderen Orte, plan/04 §8)
//
// Alle Frames außer ui.ort.* heißen ort.freizeitorte:kino.*: Der Bau legt sie auf die Ortsseite (lazy), sie laden mit
// dem Ort und belasten den Phase-1-Speicher nicht. Bis die Seite da ist, zeichnen die alten draw-Funktionen.
// Themenflächen: keine (drinnen). Das Bild meidet alle Töne, die der Kern nach Jahreszeit umfärbt (RAMPS.grass/green/
// leaf/soil/roof und die Schlüssel der Kernfarben); der Generator prüft das am Ende.
import { Sprite, RAMPS, PAL, C, mix, NIGHT, NIGHT_ALPHA, makeRamp, rampFrom } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const LOC = 'freizeitorte:kino', F = 'ort.' + LOC;
const BREITE = 350, BODEN = 186, TOP = 48, MAX_H = 264;
const W = 2 * BREITE, H = 2 * MAX_H;
const X = (lx) => Math.round(2 * lx);
const Y = (ly) => Math.round(2 * (ly + TOP));
const T = RAMPS;

// Farben der Kulisse (nur PAL/RAMPS)
const SAMT = T.coral;                 // Vorhang, Volant
const HINTER = T.lavender;            // Rückwand hinter der Leinwand, Foyerwand
const GOLD = T.gold;
const FASSADE = T.birch;
const DECKE = T.night;

// fester Zufall je Stelle
const hash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

/** Rechteck logisch ins Ortsbild. */
function R(s, x, y, w, h, c) { s.rect(X(x), Y(y), X(x + w) - X(x), Y(y + h) - Y(y), c); }

/**
 * Teil auf eigener Ebene mit Umriss und Schlagschatten innerhalb der Palette (wie teil() in strand.mjs):
 * jedes beschattete Pixel wird einen Ton seiner eigenen Rampe dunkler.
 */
function teil(s, fn, umriss, v = null) {
  const p = new Sprite(s.w, s.h);
  fn(p);
  if (umriss) p.outline(umriss);
  if (v) {
    const [dx, dy] = v, done = new Set();
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      if (p.get(x, y) === null) continue;
      for (let k = 1; k <= Math.max(Math.abs(dx), Math.abs(dy)); k++) {
        const tx = x + Math.sign(dx) * Math.min(k, Math.abs(dx)), ty = y + Math.sign(dy) * Math.min(k, Math.abs(dy));
        const key = ty * s.w + tx, c = s.get(tx, ty);
        if (done.has(key) || c === null || p.get(tx, ty) !== null) continue;
        done.add(key);
        const r = rampFuer(c), i = r ? r.indexOf(c) : -1;
        if (i >= 2) s.set(tx, ty, r[i - 1]);
        else if (i === 1) s.set(tx, ty, r[0]);
      }
    }
  }
  return s.blit(p);
}
// Rampe einer Farbe (zuerst die Kulissen-Rampen dieses Bildes, dann alle)
const EIGENE = [SAMT, HINTER, GOLD, FASSADE, DECKE, T.walnut, T.lilac, T.charcoal];
function rampFuer(c) {
  for (const r of EIGENE) if (r.includes(c)) return r;
  for (const r of Object.values(T)) if (r.includes(c)) return r;
  return null;
}

// ---------------------------------------------------------------- kleine Bilder (Plakate, Leinwand, Darsteller)

/** Stern (5 Zacken) als Vieleck um (cx, cy), Radien ro/ri, HD-px. */
function sternPunkte(cx, cy, ro, ri, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? ri : ro, a = rot + (i * Math.PI) / 5;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}
/** kleines Funkeln (Kreuz) */
function funkeln(p, x, y, c, arm) { p.set(x, y, c).set(x - 1, y, arm).set(x + 1, y, arm).set(x, y - 1, arm).set(x, y + 1, arm); }

/** Hase (Darsteller im Wiesenfilm und auf dem Plakat): blickt nach rechts. sprung = gestreckt mit angelegten Ohren. */
function hase(sprung) {
  const s = new Sprite(30, 30);
  const P = T.pink, WE = T.cream;
  teil(s, (p) => {
    if (!sprung) {
      // sitzend: runder Körper, Kopf oben rechts, Ohren hoch
      p.ellipse(12, 21, 9, 7, P[2]);                          // Körper
      p.ellipse(19, 13, 6.5, 6, P[2]);                        // Kopf
      p.rrect(15, 0, 3, 9, P[2], 1).rrect(19, 1, 3, 9, P[2], 1); // Ohren
      p.ellipse(4, 19, 2.5, 2.5, WE[3]);                      // Puschel
      p.rect(8, 26, 6, 2, P[2]).rect(16, 26, 5, 2, P[2]);     // Pfoten
    } else {
      // springend: lang gestreckt, Ohren nach hinten
      p.ellipse(13, 16, 10, 5.5, P[2]);
      p.ellipse(21, 11, 6.5, 5.5, P[2]);
      p.poly([[16, 6], [8, 1], [6, 3], [14, 9]], P[2]);
      p.poly([[19, 6], [12, 0], [10, 2], [17, 8]], P[2]);
      p.ellipse(3, 14, 2.5, 2.5, WE[3]);
      p.rect(22, 20, 5, 2, P[2]).rect(2, 20, 6, 2, P[2]);
    }
  }, P[0]);
  // Schattierung: Bauch hell, Rücken dunkel
  if (!sprung) {
    s.ellipse(14, 23, 5, 4, WE[3]);
    s.rect(5, 26, 1, 0, P[1]);
    for (let x = 4; x < 20; x++) if (s.get(x, 27) === P[2]) s.set(x, 27, P[1]);
    s.rect(16, 2, 1, 6, P[3]).rect(20, 3, 1, 6, P[3]);       // Ohr innen
    s.rect(16, 2, 1, 6, P[4]);
    s.eye(21, 11, { w: 2, h: 3 });
    s.set(24, 15, P[1]).set(25, 14, T.red[2]);                // Nase
    s.rect(18, 16, 2, 1, PAL.cheek);
  } else {
    s.ellipse(14, 18, 6, 2.5, WE[3]);
    s.eye(23, 9, { w: 2, h: 2 });
    s.set(27, 12, T.red[2]);
    s.rect(20, 14, 2, 1, PAL.cheek);
    for (let x = 4; x < 22; x++) if (s.get(x, 20) === P[2]) s.set(x, 20, P[1]);
  }
  s.set(11, 15, P[3]).set(12, 15, P[3]).set(18, 8, P[3]);    // Glanz oben links
  return s;
}

/** Rakete (Weltraumfilm): steht senkrecht, Flamme lang/kurz. 24×44. */
function rakete(f) {
  const s = new Sprite(24, 44);
  const Kp = T.cream, Rt = T.red;
  // Flamme
  const fl = f ? 13 : 9;
  s.poly([[7, 31], [17, 31], [12, 31 + fl]], T.fire[2]);
  s.poly([[9, 31], [15, 31], [12, 30 + fl * 0.7]], T.fire[3]);
  s.poly([[10, 31], [14, 31], [12, 29 + fl * 0.45]], T.fire[4]);
  teil(s, (p) => {
    // Seitenflossen
    p.poly([[5, 22], [1, 31], [1, 33], [7, 30]], Rt[2]);
    p.poly([[19, 22], [23, 31], [23, 33], [17, 30]], Rt[2]);
    // Rumpf: spitze Nase, runder Körper
    p.poly([[12, 1], [17, 9], [18, 18], [17, 30], [7, 30], [6, 18], [7, 9]], Kp[2]);
    p.rect(8, 30, 8, 2, T.steel[2]);
  }, T.night[0]);
  s.poly([[12, 2], [16, 8], [8, 8]], Rt[2]);                  // Nasenspitze rot
  s.rect(9, 8, 6, 1, Rt[1]);
  s.rect(7, 26, 10, 2, Rt[2]);                                 // Bauchbinde
  for (let y = 10; y < 30; y++) { if (s.get(16, y) === Kp[2]) s.set(16, y, Kp[1]); if (s.get(8, y) === Kp[2]) s.set(8, y, Kp[3]); }
  s.circle(12, 17, 3, T.steel[2]).circle(12, 17, 2, T.glass[1]).set(11, 16, T.glass[3]).set(12, 16, T.glass[2]);
  s.set(10, 5, Kp[4]);
  return s;
}

/** Fisch (Meeresfilm) 26×18, blickt nach rechts; f = Schwanzschlag. */
function fisch(r, f) {
  const s = new Sprite(26, 18);
  teil(s, (p) => {
    p.ellipse(14, 9, 9, 6, r[2]);
    if (f) p.poly([[6, 9], [0, 3], [2, 9], [0, 15]], r[2]);
    else p.poly([[6, 9], [1, 5], [3, 9], [1, 13]], r[2]);
    p.poly([[11, 4], [15, 0], [18, 4]], r[2]);                  // Rückenflosse
  }, r[0]);
  for (let x = 6; x < 24; x++) for (let y = 11; y < 16; y++) if (s.get(x, y) === r[2]) s.set(x, y, r[1]);
  s.rect(9, 5, 3, 9, r[3]);                                     // Streifen
  s.rect(10, 5, 1, 9, r[4]);
  s.rect(13, 4, 4, 1, r[3]);
  s.eye(19, 7, { w: 2, h: 2 });
  s.set(22, 10, r[0]);                                          // Mund
  s.set(15, 9, PAL.cheek);
  return s;
}

/** Hintergrund eines Films ins Rechteck (x, y, w, h) der Leinwand. */
function film(s, art, x, y, w, h) {
  const b = new Sprite(w, h);
  if (art === 'wiese') {
    b.rect(0, 0, w, h, T.glass[3]);
    b.rect(0, Math.round(h * 0.45), w, h, T.glass[2]);
    b.dither(0, Math.round(h * 0.45) - 2, w, 2, T.glass[2], { only: T.glass[3] });
    // Sonne
    b.circle(w - 34, 26, 12, T.yellow[3]).circle(w - 34, 26, 10, T.yellow[2]);
    b.circle(w - 36, 23, 4, T.yellow[3]);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      b.set(Math.round(w - 34 + Math.cos(a) * 16), Math.round(26 + Math.sin(a) * 16), T.yellow[2]);
      b.set(Math.round(w - 34 + Math.cos(a) * 17), Math.round(26 + Math.sin(a) * 17), T.yellow[3]);
    }
    // Wolken
    for (const [cx, cy, k] of [[44, 24, 1], [118, 16, 0.8]]) {
      b.ellipse(cx, cy + 3, 16 * k, 5, T.cream[3]);
      b.ellipse(cx - 6 * k, cy, 7 * k, 6, T.cream[3]);
      b.ellipse(cx + 5 * k, cy - 2, 8 * k, 7, T.cream[4]);
      for (let xx = Math.round(cx - 16 * k); xx < cx + 16 * k; xx++) if (b.get(xx, cy + 7) === T.cream[3]) b.set(xx, cy + 7, T.cream[1]);
    }
    // Hügel hinten und Wiese vorn
    for (let xx = 0; xx < w; xx++) {
      const top = Math.round(h * 0.6 + 7 * Math.sin(xx * 0.035 + 0.8) + 3 * Math.sin(xx * 0.09));
      for (let yy = top; yy < h; yy++) b.set(xx, yy, T.grass[3]);
      b.set(xx, top, T.grass[4]);
    }
    for (let xx = 0; xx < w; xx++) {
      const top = Math.round(h * 0.76 + 3 * Math.sin(xx * 0.05 + 2));
      for (let yy = top; yy < h; yy++) b.set(xx, yy, T.grass[2]);
      b.set(xx, top, T.grass[3]);
    }
    b.rect(0, h - 4, w, 4, T.grass[1]);
    b.dither(0, h - 6, w, 2, T.grass[1], { only: T.grass[2] });
    // Baum links
    b.rect(20, Math.round(h * 0.48), 4, 30, T.wood[1]).rect(20, Math.round(h * 0.48), 1, 30, T.wood[2]);
    b.shadeEllipse(22, Math.round(h * 0.45), 14, 12, T.green);
    // Blumen
    for (let i = 0; i < 14; i++) {
      const fx = 8 + Math.floor(hash(i, 1) * (w - 16)), fy = Math.round(h * 0.8) + Math.floor(hash(i, 2) * (h * 0.15));
      const c = [T.pink[2], T.yellow[2], T.cream[4], T.lilac[3]][i % 4];
      b.set(fx, fy + 1, T.grass[1]).set(fx - 1, fy, c).set(fx + 1, fy, c).set(fx, fy - 1, c).set(fx, fy, T.yellow[3]);
    }
  } else if (art === 'weltall') {
    b.rect(0, 0, w, h, T.night[2]);
    b.rect(0, 0, w, Math.round(h * 0.3), T.night[1]);
    b.dither(0, Math.round(h * 0.3), w, 2, T.night[1], { only: T.night[2] });
    b.rect(0, Math.round(h * 0.75), w, h, T.night[3]);
    b.dither(0, Math.round(h * 0.75) - 2, w, 2, T.night[3], { only: T.night[2] });
    // Sterne
    for (let i = 0; i < 40; i++) {
      const sx = 3 + Math.floor(hash(i, 11) * (w - 6)), sy = 3 + Math.floor(hash(i, 12) * (h - 6));
      if (i % 5 === 0) funkeln(b, sx, sy, T.lamp[4], T.lamp[2]);
      else b.set(sx, sy, i % 3 ? T.lamp[3] : T.night[4]);
    }
    // Mondsichel links oben
    b.circle(30, 28, 12, T.lamp[2]);
    b.circle(36, 24, 11, T.night[1]);
    b.set(22, 30, T.lamp[3]).set(23, 34, T.lamp[3]);
    // Ringplanet rechts
    b.shadeEllipse(w - 40, h - 44, 13, 13, T.lilac);
    b.ellipse(w - 40, h - 43, 24, 4, T.orange[2]);
    b.ellipse(w - 40, h - 43, 20, 2, T.night[2]);
    b.shadeEllipse(w - 40, h - 47, 12, 9, T.lilac);
    b.rect(w - 58, h - 43, 36, 1, T.orange[3]);
  } else {
    // Meer: Himmel, Wellenkante, Wasser in Stufen, Sand, Seegras, Seestern
    const sea = Math.round(h * 0.36);
    b.rect(0, 0, w, sea, T.glass[3]);
    b.ellipse(40, 16, 14, 4, T.cream[4]).ellipse(34, 13, 6, 4, T.cream[4]);
    b.rect(0, sea, w, h - sea, T.water[2]);
    b.rect(0, sea + Math.round((h - sea) * 0.45), w, h, T.water[1]);
    b.dither(0, sea + Math.round((h - sea) * 0.45) - 2, w, 2, T.water[1], { only: T.water[2] });
    for (let xx = 0; xx < w; xx++) {
      const k = Math.round(1.5 * Math.sin(xx * 0.25));
      b.set(xx, sea + k, T.water[3]).set(xx, sea + k - 1, T.water[3]);
      if (xx % 12 < 5) b.set(xx, sea + k - 2, T.water[4]);
    }
    for (let i = 0; i < 6; i++) b.rect(10 + i * 36, sea + 12 + (i % 2) * 6, 10, 1, T.water[3]);
    // Sand
    for (let xx = 0; xx < w; xx++) {
      const top = h - 14 + Math.round(2 * Math.sin(xx * 0.06));
      for (let yy = top; yy < h; yy++) b.set(xx, yy, T.sand[2]);
      b.set(xx, top, T.sand[3]);
    }
    for (let i = 0; i < 20; i++) b.set(4 + Math.floor(hash(i, 21) * (w - 8)), h - 8 + Math.floor(hash(i, 22) * 6), T.sand[1]);
    // Seegras
    for (const [gx, gh] of [[16, 34], [24, 24], [w - 22, 40], [w - 30, 26], [96, 20]]) {
      for (let k = 0; k < gh; k++) {
        const xx = Math.round(gx + 2 * Math.sin(k * 0.3));
        b.set(xx, h - 12 - k, T.teal[1]).set(xx + 1, h - 12 - k, T.teal[2]);
      }
    }
    // Seestern und Muschel
    b.poly(sternPunkte(60, h - 8, 6, 2.5), T.orange[2]);
    b.set(60, h - 9, T.orange[3]);
    b.ellipse(150, h - 7, 4, 3, T.pink[3]).rect(147, h - 7, 6, 1, T.pink[2]);
    // Luftblasen
    for (const [bx, by, r] of [[172, 70, 3], [176, 60, 2], [170, 52, 2], [70, 84, 2], [74, 76, 1]]) {
      b.circle(bx, by, r, T.water[4]);
      if (r > 1) b.circle(bx, by, r - 1, T.water[2]);
      b.set(bx - 1, by - 1, T.glass[4]);
    }
  }
  s.blit(b, x, y);
}

/** Filmplakat 24×34 logisch (48×68 HD) für die Foyerwand. */
function plakat(art) {
  const s = new Sprite(48, 68);
  if (art === 'wiese') {
    s.rect(0, 0, 48, 68, T.yellow[4]);
    s.circle(36, 12, 7, T.yellow[2]).circle(35, 11, 3, T.yellow[3]);
    for (let xx = 0; xx < 48; xx++) { const t = 48 + Math.round(3 * Math.sin(xx * 0.15)); for (let yy = t; yy < 68; yy++) s.set(xx, yy, T.teal[3]); s.set(xx, t, T.teal[4]); }
    s.rect(0, 62, 48, 6, T.teal[2]);
    const hz = hase(false);
    s.blit(hz, 8, 28);
    s.blit(hase(false).flipX(), 24, 34);
    for (const [fx, fy, c] of [[6, 58, T.pink[2]], [40, 60, T.lilac[2]], [22, 64, T.yellow[2]]]) s.set(fx, fy, c).set(fx + 1, fy - 1, c).set(fx - 1, fy - 1, c).set(fx, fy - 1, T.yellow[3]);
    // Herzchen
    s.ascii(['.h.h.', 'hhhhh', '.hhh.', '..h..'], { h: T.pink[2] }, 6, 8);
  } else if (art === 'weltall') {
    s.rect(0, 0, 48, 68, T.night[2]);
    s.rect(0, 0, 48, 20, T.night[1]);
    for (let i = 0; i < 16; i++) {
      const sx = 2 + Math.floor(hash(i, 31) * 44), sy = 2 + Math.floor(hash(i, 32) * 64);
      if (i % 4 === 0) funkeln(s, sx, sy, T.lamp[4], T.lamp[2]); else s.set(sx, sy, T.lamp[3]);
    }
    s.circle(10, 12, 6, T.lamp[2]).circle(13, 10, 6, T.night[1]);
    s.blit(rakete(1), 12, 10);
    s.ellipse(24, 64, 20, 6, T.night[3]);
  } else {
    s.rect(0, 0, 48, 68, T.water[2]);
    s.rect(0, 0, 48, 10, T.water[3]);
    for (let xx = 0; xx < 48; xx++) s.set(xx, 10 + Math.round(Math.sin(xx * 0.5)), T.water[4]);
    s.rect(0, 40, 48, 28, T.water[1]);
    s.dither(0, 38, 48, 2, T.water[1], { only: T.water[2] });
    for (let xx = 0; xx < 48; xx++) { const t = 60 + Math.round(1.5 * Math.sin(xx * 0.2)); for (let yy = t; yy < 68; yy++) s.set(xx, yy, T.sand[2]); s.set(xx, t, T.sand[3]); }
    s.blit(fisch(T.orange, 0), 4, 18);
    s.blit(fisch(T.yellow, 1).flipX(), 20, 34);
    s.blit(fisch(T.pink, 0), 10, 44);
    for (const [bx, by] of [[40, 16], [42, 10], [38, 24]]) s.set(bx, by, T.water[4]).set(bx + 1, by, T.water[4]).set(bx, by + 1, T.water[4]);
    for (let k = 0; k < 14; k++) s.set(6 + Math.round(Math.sin(k * 0.5)), 60 - k, T.teal[2]);
  }
  return s;
}

// ---------------------------------------------------------------- Ortsbild

const s = new Sprite(W, H);

// Dachkante und Fassade (über der Decke): Brüstung mit Kannelur, Stufenpfeiler an den Enden
function fassade() {
  const F = FASSADE;
  R(s, 0, 28, BREITE, 16, F[3]);
  for (let x = 4; x < BREITE; x += 6) R(s, x, 31, 1, 7, F[2]);           // Kannelur
  for (let x = 5; x < BREITE; x += 6) s.rect(X(x), Y(31), 1, Y(38) - Y(31), F[4]);
  R(s, 0, 27, BREITE, 2, F[1]);                                          // Abdeckung
  R(s, 0, 27, BREITE, 1, F[4]);
  R(s, 0, 42, BREITE, 2, F[2]);
  // Band in Samtfarbe mit Goldpunkten unter der Kannelur
  R(s, 0, 38, BREITE, 4, SAMT[2]);
  s.rect(0, Y(38), W, 1, SAMT[3]).rect(0, Y(42) - 1, W, 1, SAMT[1]);
  for (let x = 3; x < BREITE; x += 6) s.rect(X(x), Y(39) + 1, 2, 2, GOLD[2]).set(X(x), Y(39) + 1, GOLD[3]);
  // Stufenpfeiler an beiden Enden (Art déco)
  for (const [x0, dir] of [[0, 1], [BREITE - 16, -1]]) {
    for (let k = 0; k < 3; k++) {
      const w = 16 - k * 4, x = dir > 0 ? x0 : x0 + k * 4, y = 18 - k * 5;
      R(s, x, y, w, 28 - y, F[3]);
      R(s, x, y, w, 1, F[4]);
      R(s, dir > 0 ? x + w - 1 : x, y, 1, 28 - y, F[2]);
    }
    for (let k = 0; k < 3; k++) R(s, x0 + 3, 20 + k * 3, 10, 1, SAMT[2]);
  }
}

// Kinoschild auf dem Dach: dunkles Feld mit Stern und Filmstreifen, Rand mit Glühbirnen
function schild() {
  const cx = 175, x0 = cx - 46, x1 = cx + 46, y0 = 0, y1 = 28;
  const p = new Sprite(W, H);
  const ax0 = X(x0), ax1 = X(x1), ay0 = Y(y0), ay1 = Y(y1), mx = X(cx), hw = (ax1 - ax0) / 2;
  // Form: Rechteck mit flachem Bogen oben (Bogenhöhe 16 HD-px)
  const bogen = (x) => ay0 + Math.round(16 * (1 - Math.sqrt(Math.max(0, 1 - ((x - mx) / hw) ** 2))));
  for (let x = ax0; x < ax1; x++) for (let y = bogen(x); y < ay1; y++) p.set(x, y, SAMT[1]);
  // Lichtkante oben/links, Schatten unten/rechts
  for (let x = ax0; x < ax1; x++) { p.set(x, bogen(x), SAMT[3]); p.set(x, bogen(x) + 1, SAMT[2]); p.set(x, ay1 - 1, SAMT[0]); }
  for (let y = ay0; y < ay1; y++) { if (p.get(ax0, y)) p.set(ax0, y, SAMT[2]); if (p.get(ax1 - 1, y)) p.set(ax1 - 1, y, SAMT[0]); }
  // dunkles Feld
  const fx0 = ax0 + 8, fx1 = ax1 - 8, fy1 = ay1 - 8;
  for (let x = fx0; x < fx1; x++) for (let y = bogen(x) + 8; y < fy1; y++) p.set(x, y, DECKE[1]);
  // Filmstreifen links und rechts vom Stern
  const sy = ay0 + 28;
  for (const [a, b] of [[fx0 + 4, mx - 22], [mx + 22, fx1 - 4]]) {
    p.rect(a, sy, b - a, 14, T.charcoal[1]);
    p.rect(a, sy, b - a, 1, T.charcoal[3]);
    for (let x = a + 2; x < b - 2; x += 5) { p.rect(x, sy + 2, 2, 2, T.cream[3]); p.rect(x, sy + 10, 2, 2, T.cream[3]); }
    for (let x = a + 2; x + 9 <= b - 2; x += 12) { p.rect(x, sy + 5, 9, 4, T.lilac[3]); p.rect(x, sy + 5, 9, 1, T.lilac[4]); }
  }
  // großer Stern in der Mitte
  p.poly(sternPunkte(mx, ay0 + 33, 22, 9.5), GOLD[0]);
  p.poly(sternPunkte(mx, ay0 + 33, 20, 8.5), GOLD[1]);
  p.poly(sternPunkte(mx - 1, ay0 + 32, 18, 7.5), GOLD[2]);
  p.poly(sternPunkte(mx - 2, ay0 + 30, 9, 4), GOLD[3]);
  p.set(mx - 5, ay0 + 22, GOLD[4]).set(mx - 4, ay0 + 22, GOLD[4]).set(mx - 5, ay0 + 23, GOLD[4]);
  // kleine Funkelsterne
  funkeln(p, fx0 + 14, ay0 + 20, T.lamp[4], T.lamp[2]);
  funkeln(p, fx1 - 14, ay0 + 20, T.lamp[4], T.lamp[2]);
  // Glühbirnen rundum
  for (let x = ax0 + 4; x < ax1 - 4; x += 8) {
    const by = bogen(x) + 3;
    p.rect(x, by, 2, 2, T.lamp[2]).set(x, by, T.lamp[4]);
    p.rect(x, ay1 - 5, 2, 2, T.lamp[2]).set(x, ay1 - 5, T.lamp[4]);
  }
  for (let y = ay0 + 26; y < ay1 - 8; y += 8) {
    p.rect(ax0 + 3, y, 2, 2, T.lamp[2]).set(ax0 + 3, y, T.lamp[4]);
    p.rect(ax1 - 5, y, 2, 2, T.lamp[2]).set(ax1 - 5, y, T.lamp[4]);
  }
  p.outline(SAMT[0]);
  s.blit(p);
  // Stützen auf der Brüstung
  for (const x of [cx - 30, cx + 27]) s.rect(X(x), Y(26), 6, 3, T.steel[1]).rect(X(x), Y(26), 2, 3, T.steel[2]);
}

// Decke (Schnitt durch die Decke, Sternendecke, Goldleiste)
function decke() {
  R(s, 0, 44, BREITE, 2, FASSADE[1]);
  R(s, 0, 46, BREITE, 7, DECKE[2]);
  R(s, 0, 46, BREITE, 1, DECKE[1]);
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(hash(i, 41) * W), y = Y(47) + 1 + Math.floor(hash(i, 42) * 10);
    if (i % 6 === 0) funkeln(s, x, y, T.lamp[4], T.lamp[2]);
    else s.set(x, y, i % 2 ? T.lamp[3] : DECKE[4]);
  }
  R(s, 0, 53, BREITE, 3, GOLD[2]);
  s.rect(0, Y(53), W, 1, GOLD[3]);
  s.rect(0, Y(56) - 1, W, 1, GOLD[1]);
}

// Bühnenbereich links: Rückwand (Samt in Lavendel), Volant, Seitenvorhänge mit Raffhaltern
function vorhangFalten(x0, x1, y0, y1, ramp, mitte) {
  // senkrechte Falten, die zur Raffung (mitte = {y, x}) hin zusammenlaufen
  for (let sy = Y(y0); sy < Y(y1); sy++) {
    for (let sx = X(x0); sx < X(x1); sx++) {
      if (s.get(sx, sy) !== ramp[2]) continue;
      let u = sx;
      if (mitte) {
        const ly = sy / 2 - TOP, d = Math.abs(ly - mitte.y), k = Math.max(0.25, Math.min(1, d / 34));
        u = mitte.x * 2 + (sx - mitte.x * 2) / k;
      }
      const f = ((Math.round(u) % 22) + 22) % 22;
      let c = ramp[2];
      if (f < 4) c = ramp[1];
      else if (f >= 12 && f < 16) c = ramp[3];
      else if (f === 16) c = ramp[4];
      s.set(sx, sy, c);
    }
  }
}
function buehne() {
  const x1 = 161;
  // Rückwand hinter der Leinwand
  R(s, 0, 56, x1, 125, HINTER[1]);
  for (let x = 0; x < x1; x += 9) {
    R(s, x, 70, 1, 111, HINTER[0]);
    s.rect(X(x) + 2, Y(70), 2, Y(181) - Y(70), HINTER[2]);
  }
  // Seitenvorhänge (Samt, korall) mit Raffung
  const links = [[0, 64], [40, 64], [33, 80], [22, 110], [13, 127], [17, 140], [26, 170], [30, 181], [0, 181]];
  const rechts = [[x1, 64], [126, 64], [133, 80], [144, 110], [150, 127], [147, 140], [141, 170], [139, 181], [x1, 181]];
  for (const pts of [links, rechts]) s.poly(pts.map(([x, y]) => [X(x), Y(y)]), SAMT[2]);
  vorhangFalten(0, 42, 64, 181, SAMT, { x: 6, y: 127 });
  vorhangFalten(124, x1, 64, 181, SAMT, { x: 156, y: 127 });
  // Saum unten
  for (const [a, b] of [[0, 32], [138, x1]]) { R(s, a, 179, b - a, 2, SAMT[1]); }
  // Innenkante der Vorhänge dunkel (Umriss der Kulisse nur im eigenen Ton)
  for (let sy = Y(64); sy < Y(181); sy++) {
    for (let sx = 1; sx < X(x1) - 1; sx++) {
      const c = s.get(sx, sy);
      if (!SAMT.includes(c)) continue;
      if (!SAMT.includes(s.get(sx + 1, sy)) || !SAMT.includes(s.get(sx - 1, sy))) s.set(sx, sy, SAMT[0]);
    }
  }
  // Raffhalter: gedrehte Goldkordel quer über den Vorhang, Quaste an der Innenseite
  for (const [xa, xb, dir] of [[0, 16, 1], [147, x1, -1]]) {
    const y0 = Y(125), sx0 = X(xa), sx1 = X(xb);
    for (let sx = sx0; sx < sx1; sx++) {
      for (let k = 0; k < 6; k++) {
        const c = k === 0 ? GOLD[3] : k === 5 ? GOLD[0] : ((sx + k) % 4 < 2 ? GOLD[2] : GOLD[1]);
        s.set(sx, y0 + k, c);
      }
    }
    const qx = dir > 0 ? sx1 + 1 : sx0 - 2;
    s.rect(qx - 2, y0 - 1, 5, 7, GOLD[2]).rect(qx - 2, y0 - 1, 5, 1, GOLD[3]).rect(qx + 2, y0, 1, 6, GOLD[1]);
    s.rect(qx - 1, y0 + 6, 3, 3, GOLD[1]);
    s.rect(qx - 3, y0 + 9, 7, 9, GOLD[2]).rect(qx - 3, y0 + 9, 7, 1, GOLD[3]).rect(qx + 3, y0 + 10, 1, 8, GOLD[1]);
    for (let k = -3; k <= 3; k += 2) s.set(qx + k, y0 + 18, GOLD[1]).set(qx + k, y0 + 19, GOLD[1]);
  }
  // Volant oben: Bögen mit Goldfransen und Quasten
  R(s, 0, 56, x1, 8, SAMT[2]);
  R(s, 0, 56, x1, 1, SAMT[3]);
  const n = 6, bw = x1 / n;
  for (let i = 0; i < n; i++) {
    const a = i * bw;
    for (let sx = X(a); sx < X(a + bw); sx++) {
      const t = (sx - X(a)) / (X(a + bw) - X(a));
      const bot = Y(64) + Math.round(Math.sin(t * Math.PI) * 12);
      for (let sy = Y(64); sy < bot; sy++) s.set(sx, sy, SAMT[2]);
      // Faltenwurf des Bogens
      const fold = Y(58) + Math.round(Math.sin(t * Math.PI) * 9);
      s.set(sx, fold, SAMT[1]);
      if (t > 0.15 && t < 0.85) s.set(sx, fold + 1, SAMT[3]);
      // Fransen
      for (let k = 0; k < 4; k++) s.set(sx, bot + k, k === 3 ? (sx % 2 ? GOLD[1] : null) : (sx % 2 ? GOLD[2] : GOLD[1]));
      s.set(sx, bot - 1, SAMT[1]);
    }
    // Quaste an der Naht
    if (i > 0) {
      const qx = X(a);
      s.rect(qx - 1, Y(63), 3, 4, GOLD[2]).rect(qx - 3, Y(63) + 4, 7, 8, GOLD[2]);
      s.rect(qx - 3, Y(63) + 4, 7, 1, GOLD[3]).rect(qx + 3, Y(63) + 4, 1, 8, GOLD[1]);
      s.rect(qx - 2, Y(63) + 12, 5, 1, GOLD[1]);
    }
  }
}

// Pfeiler zwischen Bühne und Foyer
function pfeiler() {
  const x = 161, w = 7;
  R(s, x, 56, w, 130, FASSADE[3]);
  for (let k = 1; k < w; k += 2) R(s, x + k, 64, 1, 112, FASSADE[2]);
  s.rect(X(x), Y(56), 1, Y(186) - Y(56), FASSADE[4]);
  s.rect(X(x + w) - 1, Y(56), 1, Y(186) - Y(56), FASSADE[1]);
  // Kapitell und Fuß in Gold
  R(s, x - 1, 56, w + 2, 6, GOLD[2]);
  s.rect(X(x - 1), Y(56), X(w + 2), 1, GOLD[3]).rect(X(x - 1), Y(62) - 1, X(w + 2), 1, GOLD[1]);
  for (let k = 0; k < 4; k++) s.rect(X(x) + 1 + k * 4, Y(58), 2, 3, GOLD[3]);
  R(s, x - 1, 176, w + 2, 10, FASSADE[2]);
  s.rect(X(x - 1), Y(176), X(w + 2), 1, GOLD[2]);
}

// Foyerwand rechts: Art-déco-Fächer, Sockel mit Feldern, Goldleiste, Plakate, Wandleuchten
function foyer() {
  const x0 = 168, x1 = BREITE;
  R(s, x0, 56, x1 - x0, 125, HINTER[3]);
  // Fächermuster
  for (let row = 0, y = 64; y < 128; y += 16, row++) {
    for (let x = x0 + 6 + (row % 2) * 13; x < x1 - 4; x += 26) {
      const cx = X(x), cy = Y(y);
      for (let a = 0; a <= 6; a++) {
        const t = Math.PI + (a / 6) * Math.PI;
        s.set(Math.round(cx + Math.cos(t) * 5), Math.round(cy + Math.sin(t) * 5), HINTER[2]);
      }
      for (const dx of [-3, 0, 3]) s.set(cx + dx, cy - 2 - (dx === 0 ? 1 : 0), HINTER[2]);
      s.set(cx, cy, HINTER[2]);
    }
  }
  // Goldleiste und Sockel mit Feldern
  R(s, x0, 132, x1 - x0, 3, GOLD[2]);
  s.rect(X(x0), Y(132), X(x1 - x0), 1, GOLD[3]).rect(X(x0), Y(135) - 1, X(x1 - x0), 1, GOLD[1]);
  R(s, x0, 135, x1 - x0, 46, HINTER[2]);
  for (let x = x0 + 5; x + 24 < x1; x += 30) {
    R(s, x, 141, 24, 33, HINTER[2]);
    s.rect(X(x), Y(141), X(24), 2, HINTER[1]).rect(X(x), Y(141), 2, X(33), HINTER[1]);
    s.rect(X(x), Y(174) - 2, X(24), 2, HINTER[3]).rect(X(x + 24) - 2, Y(141), 2, X(33), HINTER[3]);
  }
  // Plakate mit Goldrahmen (x 179, 233, 287; y 86–124)
  const arten = ['wiese', 'weltall', 'meer'];
  for (let i = 0; i < 3; i++) {
    const x = 179 + i * 54, y = 86;
    const r = new Sprite(56, 76);
    r.rect(0, 0, 56, 76, GOLD[2]);
    r.rect(0, 0, 56, 1, GOLD[3]).rect(0, 0, 1, 76, GOLD[3]);
    r.rect(55, 0, 1, 76, GOLD[1]).rect(0, 75, 56, 1, GOLD[1]);
    r.rect(3, 3, 50, 70, GOLD[1]);
    r.blit(plakat(arten[i]), 4, 4);
    r.outline(GOLD[0]);
    // Schatten auf der Wand rechts unten (eine Stufe dunkler)
    for (let k = 1; k <= 2; k++) {
      s.rect(X(x) + 56 + k - 1, Y(y) + 2 + k, 1, 76, HINTER[2]);
      s.rect(X(x) + 2 + k, Y(y) + 76 + k - 1, 56, 1, HINTER[2]);
    }
    s.blit(r, X(x), Y(y));
  }
  // Wandleuchten (Fächer aus Milchglas auf Goldsockel) mit Lichtschein nach oben
  for (const x of [171, 238, 326]) {
    const cx = X(x + 4), cy = Y(78);
    for (let k = 0; k < 14; k++) {
      const half = 3 + Math.floor(k * 0.9);
      for (let dx = -half; dx <= half; dx++) {
        const px = cx + dx, py = cy - 6 - k;
        if (s.get(px, py) === HINTER[3] || s.get(px, py) === HINTER[2]) s.set(px, py, (k > 10 && (px + py) % 2) ? HINTER[3] : HINTER[4]);
      }
    }
    const l = new Sprite(20, 14);
    l.poly([[2, 0], [17, 0], [13, 8], [6, 8]], T.lamp[3]);
    l.rect(3, 0, 14, 2, T.lamp[4]);
    l.rect(8, 1, 1, 6, T.lamp[2]).rect(11, 1, 1, 6, T.lamp[2]);
    l.rect(6, 8, 8, 3, GOLD[2]).rect(6, 8, 8, 1, GOLD[3]).rect(8, 11, 4, 2, GOLD[1]);
    l.outline(GOLD[0]);
    s.blit(l, cx - 10, cy - 8);
  }
}

// Sockelleiste und Teppich
function boden() {
  R(s, 0, 181, BREITE, 5, T.walnut[2]);
  R(s, 0, 181, BREITE, 1, T.walnut[3]);
  s.rect(0, Y(186) - 1, W, 1, T.walnut[1]);
  const yb = Y(BODEN);
  s.rect(0, yb, W, H - yb, SAMT[1]);
  s.rect(0, yb, W, 2, SAMT[0]);
  s.dither(0, yb + 2, W, 2, SAMT[0], { only: SAMT[1] });
  // Rautenmuster mit Goldpunkten
  for (let y = yb + 8; y < H - 8; y += 12) {
    for (let x = ((y - yb) / 12) % 2 ? 12 : 0; x < W; x += 24) {
      for (let k = -4; k <= 4; k++) {
        const w = 4 - Math.abs(k);
        s.set(x - w, y + k, SAMT[2]).set(x + w, y + k, SAMT[2]);
      }
      s.set(x, y, GOLD[2]);
    }
  }
  // Goldborte vorn
  const yf = Y(209);
  s.rect(0, yf, W, 2, GOLD[2]).rect(0, yf, W, 1, GOLD[3]).rect(0, yf + 2, W, 1, SAMT[0]);
  for (let x = 4; x < W; x += 10) s.set(x, yf + 5, GOLD[1]).set(x + 1, yf + 5, GOLD[1]);
}

fassade();
schild();
decke();
buehne();
pfeiler();
foyer();
boden();

// ---------------------------------------------------------------- Dinge (Typ-Bilder, 2w × 2h)

/** Kinotür 20×32: gepolsterte Tür (Samt mit Goldknöpfen), Bullauge, Türgriff, Vordach mit Lämpchen. */
function eingang() {
  const t = new Sprite(40, 64);
  teil(t, (p) => {
    p.rect(2, 4, 36, 60, T.walnut[2]);                         // Zarge
  }, T.walnut[0]);
  t.rect(3, 5, 34, 1, T.walnut[3]).rect(3, 5, 1, 58, T.walnut[3]).rect(36, 5, 1, 58, T.walnut[1]);
  teil(t, (p) => { p.rect(7, 9, 26, 55, SAMT[2]); }, SAMT[0]);
  // Polster: Rauten mit Goldknöpfen
  for (let y = 12; y < 62; y += 8) for (let x = 9 + ((y / 8) % 2 ? 4 : 0); x < 32; x += 8) {
    t.set(x, y, GOLD[2]).set(x + 1, y + 1, SAMT[1]).set(x - 1, y + 1, SAMT[1]);
    t.set(x, y + 2, SAMT[3]);
  }
  for (let y = 10; y < 64; y++) { if (t.get(32, y) === SAMT[2] || t.get(32, y) === SAMT[3]) t.set(32, y, SAMT[1]); if (t.get(8, y) === SAMT[2]) t.set(8, y, SAMT[3]); }
  // Bullauge
  t.circle(20, 23, 7, GOLD[1]).circle(20, 23, 6, GOLD[2]).circle(20, 23, 4, T.glass[1]);
  t.rect(18, 21, 2, 2, T.glass[3]).set(17, 22, T.glass[4]).set(22, 25, T.glass[0]);
  // Griffplatte
  t.rect(28, 36, 3, 10, GOLD[2]).rect(28, 36, 1, 10, GOLD[3]).rect(30, 36, 1, 10, GOLD[1]);
  // Vordach mit Lämpchen
  teil(t, (p) => { p.rect(0, 2, 40, 5, SAMT[1]); }, SAMT[0]);
  t.rect(1, 3, 38, 1, SAMT[3]);
  for (let x = 4; x < 38; x += 6) t.rect(x, 5, 2, 2, T.lamp[2]).set(x, 5, T.lamp[4]);
  return t;
}

/** Leinwand 115×77: Maskierung, Goldkante, Filmbild, Sockel. art = Film. */
function leinwand(art) {
  const t = new Sprite(230, 154);
  // Sockel (Holzpodest mit Goldkante) und Füße
  teil(t, (p) => { p.rect(28, 142, 174, 12, T.walnut[2]); }, T.walnut[0]);
  t.rect(29, 143, 172, 1, GOLD[3]).rect(29, 144, 172, 1, GOLD[2]).rect(29, 151, 172, 2, T.walnut[1]);
  for (let x = 40; x < 196; x += 30) t.rect(x, 147, 12, 2, T.walnut[3]);
  // Rahmen (schwarze Maskierung) mit Goldkante innen
  teil(t, (p) => { p.rect(1, 1, 228, 142, T.charcoal[2]); }, 'ink');
  t.rect(1, 1, 228, 2, T.charcoal[3]).rect(1, 1, 2, 142, T.charcoal[3]);
  t.rect(1, 141, 228, 2, T.charcoal[1]).rect(227, 1, 2, 142, T.charcoal[1]);
  t.rect(6, 6, 218, 132, GOLD[2]);
  t.rect(6, 6, 218, 1, GOLD[3]).rect(6, 6, 1, 132, GOLD[3]).rect(6, 137, 218, 1, GOLD[1]).rect(223, 6, 1, 132, GOLD[1]);
  // Bildfläche 214×128 bei (8, 8)
  film(t, art, 8, 8, 214, 128);
  // Lichtkante des Projektors oben
  t.rect(8, 8, 214, 1, T.cream[4]);
  t.set(12, 10, PAL.glint).set(13, 10, T.cream[4]).set(12, 11, T.cream[4]);
  return t;
}

/** Vier Kinosessel 101×27 (je 24 breit, Sitzhöhe 8 von unten). */
function sessel() {
  const t = new Sprite(202, 54);
  const RT = T.red;
  for (let i = 0; i < 4; i++) {
    const a = i * 50;
    // Fuß und Gestell
    t.rect(a + 10, 46, 28, 2, T.charcoal[2]).rect(a + 21, 40, 6, 8, T.charcoal[2]);
    t.rect(a + 8, 48, 4, 6, T.charcoal[2]).rect(a + 36, 48, 4, 6, T.charcoal[2]);
    t.rect(a + 8, 48, 1, 6, T.charcoal[3]).rect(a + 36, 48, 1, 6, T.charcoal[3]);
    // Lehne: oben rund, Steppnähte
    teil(t, (p) => {
      p.rrect(a + 3, 0, 42, 38, RT[2], 3);
    }, RT[0]);
    for (let x = a + 4; x < a + 44; x++) for (let y = 1; y < 38; y++) {
      if (t.get(x, y) !== RT[2]) continue;
      if (x >= a + 41 || y >= 34) t.set(x, y, RT[1]);
      else if (x <= a + 5 || y <= 2) t.set(x, y, RT[3]);
    }
    for (const x of [a + 15, a + 24, a + 33]) for (let y = 6; y < 33; y++) { t.set(x, y, RT[1]); if (y % 6 === 3) t.set(x + 1, y, RT[3]); }
    t.set(a + 6, 2, RT[4]).set(a + 7, 2, RT[4]).set(a + 6, 3, RT[4]);
    // Sitzfläche (Kissen nach vorn)
    teil(t, (p) => { p.rrect(a + 5, 30, 38, 12, RT[2], 2); }, RT[0], [1, 1]);
    t.rect(a + 7, 31, 34, 2, RT[3]).rect(a + 7, 31, 2, 1, RT[4]).rect(a + 6, 39, 36, 2, RT[1]);
    // Goldnummer-Schildchen an der Lehne
    t.rect(a + 21, 4, 6, 3, GOLD[2]).rect(a + 21, 4, 6, 1, GOLD[3]);
  }
  // Armlehnen (Holz mit Goldkappe) zwischen und neben den Sesseln
  for (const x of [0, 46, 96, 146, 196]) {
    teil(t, (p) => { p.rect(x + 1, 22, 4, 26, T.walnut[2]); }, T.walnut[0]);
    t.rect(x + 1, 22, 1, 26, T.walnut[3]);
    t.rect(x, 21, 6, 3, GOLD[2]).rect(x, 21, 6, 1, GOLD[3]);
  }
  return t;
}

/** Popcornwagen 56×49, f = Bild 0–2 (Körner springen). */
function popcorn(f) {
  const t = new Sprite(112, 98);
  const RT = T.red, WE = T.cream;
  // Räder
  for (const x of [18, 86]) {
    t.circle(x, 90, 7, T.charcoal[1]).circle(x, 90, 5, T.charcoal[2]).circle(x, 90, 2, T.steel[2]);
    t.set(x - 2, 87, T.charcoal[3]).set(x - 3, 88, T.charcoal[3]);
  }
  // Wagenkasten: rot, Goldborte, zwei Türfelder mit Knöpfen
  teil(t, (p) => { p.rect(6, 62, 100, 24, RT[2]); }, RT[0]);
  t.rect(7, 63, 98, 2, RT[3]).rect(7, 83, 98, 2, RT[1]).rect(104, 63, 1, 22, RT[1]);
  t.rect(7, 66, 98, 2, GOLD[2]).rect(7, 66, 98, 1, GOLD[3]);
  for (const x of [12, 76]) {
    t.rect(x, 70, 24, 11, RT[1]).rect(x + 1, 71, 22, 9, RT[2]).rect(x + 1, 71, 22, 1, RT[3]);
    t.rect(x + 20, 74, 2, 2, GOLD[2]).set(x + 20, 74, GOLD[3]);
  }
  // Glaskasten mit Goldgestell
  teil(t, (p) => { p.rect(10, 18, 92, 44, T.glass[3]); }, T.steel[0]);
  t.rect(13, 21, 86, 37, T.glass[3]);
  t.rect(10, 18, 92, 3, GOLD[2]).rect(10, 58, 92, 4, GOLD[2]);
  t.rect(10, 18, 3, 44, GOLD[2]).rect(99, 18, 3, 44, GOLD[2]);
  t.rect(10, 18, 92, 1, GOLD[3]).rect(10, 18, 1, 44, GOLD[3]).rect(10, 61, 92, 1, GOLD[1]).rect(101, 18, 1, 44, GOLD[1]);
  // Popcornberg: Hügel mit runden Puffs am Rand, Butterflecken, Schatten unten
  const puff = (cx, cy, r) => {
    t.circle(cx, cy, r, WE[3]);
    t.set(cx - 1, cy - r + 1, WE[4]).set(cx - r + 1, cy - 1, WE[4]);
    t.set(cx + r - 1, cy + 1, T.lamp[2]).set(cx, cy + r - 1, T.lamp[2]);
  };
  for (let x = 13; x < 99; x++) {
    const top = 44 - Math.round(7 * Math.sin(((x - 13) / 86) * Math.PI));
    for (let y = top; y < 58; y++) t.set(x, y, y > 54 ? T.lamp[2] : T.lamp[3]);
  }
  for (let i = 0; i < 30; i++) {
    const cx = 16 + Math.floor(hash(i, 51) * 80);
    const top = 44 - Math.round(7 * Math.sin(((cx - 13) / 86) * Math.PI));
    puff(cx, top + 1 + Math.floor(hash(i, 52) * 10), 2 + (i % 2));
  }
  for (let i = 0; i < 14; i++) t.set(16 + Math.floor(hash(i, 53) * 80), 52 + Math.floor(hash(i, 54) * 4), GOLD[1]);
  // Kessel oben im Kasten: Stange, Topf mit Rand, oben quillt Popcorn
  t.rect(55, 21, 2, 5, T.steel[1]).set(55, 21, T.steel[3]);
  teil(t, (p) => {
    p.poly([[44, 28], [68, 28], [65, 38], [47, 38]], T.steel[2]);
    p.rect(42, 26, 28, 3, T.steel[2]);
  }, T.steel[0]);
  t.rect(43, 26, 26, 1, T.steel[4]).rect(45, 29, 22, 1, T.steel[3]);
  for (let y = 30; y < 38; y++) { const r = t.get(64 - Math.floor((y - 30) / 3), y); if (r === T.steel[2]) t.set(64 - Math.floor((y - 30) / 3), y, T.steel[1]); }
  t.set(48, 31, T.steel[4]).set(48, 32, T.steel[3]);
  for (const [cx, cy] of [[47, 24], [52, 23], [60, 23], [65, 24]]) puff(cx, cy, 2);
  // springende Körner (drei Bilder)
  const koerner = [
    [[38, 28], [72, 22], [62, 42], [30, 40]],
    [[34, 22], [78, 30], [52, 42], [26, 34]],
    [[40, 36], [68, 34], [82, 24], [24, 26]],
  ][f];
  for (const [cx, cy] of koerner) puff(cx, cy, 2);
  // Glanz auf dem Glas
  for (let k = 0; k < 8; k++) t.set(17 + k, 46 - k * 3, T.glass[4]).set(18 + k, 46 - k * 3, T.glass[4]);
  t.sparkle(92, 27, T.glass[4], 1);
  // Popcorntüte vorn (rot-weiß gestreift, oben voll)
  teil(t, (p) => {
    p.poly([[42, 66], [70, 66], [67, 94], [45, 94]], WE[3]);
  }, RT[0]);
  for (let x = 42; x < 71; x++) for (let y = 66; y < 94; y++) if (t.get(x, y) === WE[3] && Math.floor((x - 42) / 5) % 2 === 1) t.set(x, y, RT[2]);
  for (let y = 67; y < 94; y++) { const x = Math.round(68.5 - (y - 66) * 0.1); if (t.get(x, y) === WE[3]) t.set(x, y, WE[1]); else if (t.get(x, y) === RT[2]) t.set(x, y, RT[1]); }
  t.rect(43, 66, 27, 2, GOLD[2]);
  for (const [cx, cy] of [[46, 64], [52, 61], [58, 63], [64, 61], [68, 64], [56, 58]]) puff(cx, cy, 3);
  // Dach (rote Haube mit Glühbirnen)
  teil(t, (p) => {
    p.rect(4, 8, 104, 10, RT[2]);
    p.ellipse(56, 9, 30, 9, RT[2]);
    p.rect(52, 0, 8, 4, GOLD[2]);
  }, RT[0]);
  for (let x = 5; x < 107; x++) for (let y = 0; y < 18; y++) if (t.get(x, y) === RT[2] && y >= 15) t.set(x, y, RT[1]);
  t.rect(5, 9, 102, 1, RT[3]);
  for (let x = 9; x < 105; x += 8) t.rect(x, 12, 2, 2, T.lamp[2]).set(x, 12, T.lamp[4]);
  t.circle(56, 5, 3, T.lamp[2]).set(55, 4, T.lamp[4]);
  return t;
}

/** Ortssymbol 14×14: Popcorntüte (rot-weiß gestreift) mit Popcorn obendrauf, wie der Popcornwagen im Kino. */
function symbol() {
  const t = new Sprite(14, 14);
  t.part((p) => {
    p.ascii([
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
      '..rrwwrrwwrr..',
      '..rrwwrrwwrr..',
      '...rwwrrwwr...',
      '...rwwrrwwr...',
      '...rwwrrwwr...',
      '...rwwrrwwr...',
      '....wwrrww....',
      '....wwrrww....',
      '..............',
    ], { r: T.red[2], w: T.cream[3] });
  }, T.red[0]);
  t.rect(2, 5, 10, 1, GOLD[2]);
  for (let y = 6; y < 13; y++) { if (t.get(11, y) === T.red[2]) t.set(11, y, T.red[1]); if (t.get(10, y) === T.red[2]) t.set(10, y, T.red[1]); }
  t.part((p) => {
    p.ascii([
      '..............',
      '.....cc.......',
      '...cccccc.....',
      '..ccccccccc...',
      '..cccccccccc..',
      '..............',
    ], { c: T.lamp[3] });
    p.set(8, 1, T.lamp[3]).set(9, 2, T.lamp[3]).set(10, 3, T.lamp[3]);
  }, T.lamp[0]);
  t.set(5, 2, T.lamp[4]).set(3, 3, T.lamp[4]).set(7, 3, T.lamp[4]).set(9, 4, T.lamp[2]).set(6, 4, T.lamp[2]).set(4, 4, T.lamp[2]);
  return t;
}

// ---------------------------------------------------------------- Blatt schreiben

const sheet = new SheetBuilder('ort-kino');
sheet.add(F, s, { logical: [BREITE, MAX_H] });
sheet.add(F + '.eingang', eingang(), { logical: [20, 32] });
for (const art of ['wiese', 'weltall', 'meer']) sheet.add(F + '.leinwand.' + art, leinwand(art), { logical: [115, 77] });
for (const k of [0, 1]) sheet.add(F + '.hase.' + k, hase(k === 1), { tag: F + '.hase', duration: 250, pivot: { x: 15, y: 29 } });
for (const k of [0, 1]) sheet.add(F + '.rakete.' + k, rakete(k), { tag: F + '.rakete', duration: 140, pivot: { x: 12, y: 22 } });
for (const [n, r] of [['rosa', T.pink], ['tuerkis', T.teal], ['gelb', T.yellow]]) {
  for (const k of [0, 1]) sheet.add(F + '.fisch.' + n + '.' + k, fisch(r, k), { tag: F + '.fisch.' + n, duration: 220, pivot: { x: 13, y: 9 } });
}
sheet.add(F + '.sessel', sessel(), { logical: [101, 27] });
for (const k of [0, 1, 2]) sheet.add(F + '.popcorn.' + k, popcorn(k), { tag: F + '.popcorn', duration: 260, logical: [56, 49] });
sheet.add('ui.ort.' + LOC, symbol(), { logical: [7, 7] });
sheet.write(artDir(import.meta.url));

// ---------------------------------------------------------------- Prüfung: keine Themenfarben (Kern färbt sie um)
{
  const tabu = new Set();
  for (const r of [T.grass, T.green, T.leaf, T.soil, T.roof]) r.forEach((c) => tabu.add(c));
  for (const base of [C.grass, C.green, C.soil, C.roof, C.skyDayBot]) { makeRamp(base).forEach((c) => tabu.add(c)); rampFrom(base).forEach((c) => tabu.add(c)); }
  const hit = s.colours().filter((c) => tabu.has(c));
  if (hit.length) throw new Error('Ortsbild ' + F + ' enthält Themenfarben (würden umgefärbt): ' + hit.join(', '));
  const pal = new Set(Object.values(PAL));
  const fremd = s.colours().filter((c) => !pal.has(c));
  if (fremd.length) console.warn('Hinweis: Farben außerhalb der Palette: ' + fremd.join(', '));
}

// ---------------------------------------------------------------- Vorschau
if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const szene = (nacht) => {
    const v = new Sprite(W, H);
    const top = nacht ? '#141838' : '#8fd3ff', bot = nacht ? '#323a74' : '#d4f1ff';
    for (let i = 0; i < 14; i++) v.rect(0, Math.floor((i * Y(BODEN)) / 14), W, Math.ceil(Y(BODEN) / 14) + 1, mix(top, bot, i / 13));
    v.blit(s);
    const at = (spr, lx, lw, lh) => v.blit(spr, X(lx), Y(BODEN) - spr.h);
    at(eingang(), 3);
    at(leinwand('wiese'), 37);
    v.blit(hase(false), X(37 + 40) - 15, Y(BODEN - 77 + 58) - 29);
    at(sessel(), 160);
    at(popcorn(1), 268);
    if (nacht) v.px = v.px.map((p) => (p ? mix(p, NIGHT, NIGHT_ALPHA) : p));
    return v;
  };
  szene(false).toPNG(join(dir, 'ort-kino-tag.png'), 2);
  szene(true).toPNG(join(dir, 'ort-kino-nacht.png'), 2);
  const items = [eingang(), leinwand('wiese'), leinwand('weltall'), leinwand('meer'), sessel(), popcorn(0), popcorn(1), popcorn(2),
    hase(false), hase(true), rakete(0), rakete(1), fisch(T.pink, 0), fisch(T.teal, 1), fisch(T.yellow, 0), symbol()];
  const sh = new Sprite(980, 420);
  sh.rect(0, 0, sh.w, sh.h, '#f3e3cf');
  let x = 4, y = 4, row = 0;
  for (const it of items) {
    if (x + it.w > sh.w - 4) { x = 4; y += row + 6; row = 0; }
    sh.rect(x, y, it.w, it.h, '#c4e8cd');
    sh.blit(it, x, y);
    x += it.w + 6; row = Math.max(row, it.h);
  }
  sh.toPNG(join(dir, 'ort-kino-dinge.png'), 2);
  console.log('Vorschau: ' + dir);
}
