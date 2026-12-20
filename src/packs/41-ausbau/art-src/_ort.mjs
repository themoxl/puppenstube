// Gemeinsame Bausteine der Ortsbilder des Packs ausbau (Dachboden, Keller, Anbau, zweites Kinderzimmer).
// Wird vom Bau übergangen (Unterstrich). Maße wie in ../10-orte.js: logische Koordinaten des Ortes, das Bild ist
// 2·L.width × 2·PS.MAX_H (528) HD-px und beginnt TOP = 48 logische px über y = 0 (plan/04 §7).
//   HD-x = 2·x        HD-y = 2·(y + 48)
// Himmel bleibt durchsichtig (alle vier Orte haben L.sky). Themenflächen (plan/04 §3.3, §7) stehen in den
// Rampen RAMPS.grass (gras/grasDunkel/grasHell), RAMPS.leaf (laub/laubDunkel/laubHell), RAMPS.soil (boden) und
// RAMPS.roof (dach); tools/pixel hat noch keine KEY-Rampen, der Kern kann diese vier Rampen beim Umfärben tauschen.
import { Sprite, RAMPS, resolve, contactSheet, NIGHT, NIGHT_ALPHA, mix, C } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { tmpdir } from 'node:os';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const TOP = 48, MAX_H = 264, FY = 190, B = 352;
export const X = (x) => Math.round(2 * x);
export const Y = (y) => Math.round(2 * (y + TOP));
/** logische y-Mitte einer HD-Zeile */
export const ly = (r) => (r + 0.5) / 2 - TOP;
export const GRAS = RAMPS.grass, LAUB = RAMPS.leaf, BODEN = RAMPS.soil, DACH = RAMPS.roof;
export const hex = (c) => resolve(c);

/** Leeres Ortsbild für einen Ort der Breite w (logisch). */
export const ort = (w = B) => new Sprite(2 * w, 2 * MAX_H);

/** Rechteck in logischen Koordinaten (wie A.R im Spiel). */
export function R(s, x, y, w, h, c) {
  s.rect(X(x), Y(y), X(x + w) - X(x), Y(y + h) - Y(y), c);
  return s;
}

/** Fester Zufall 0..1 (gleiches Bild bei jedem Lauf). */
export function rnd(a, b = 0) {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Pixel nur setzen, wenn dort schon eine der Farben in only liegt (only = Liste von Namen/Hex). */
export function over(s, x, y, c, only) {
  const cur = s.get(x, y);
  if (!cur) return;
  if (only && !only.some((o) => hex(o) === cur)) return;
  s.set(x, y, c);
}

/** Rechteck nur über bestimmten Farben. */
export function overRect(s, x, y, w, h, c, only) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) over(s, x + i, y + j, c, only);
}

/**
 * Umriss gegen den durchsichtigen Himmel: jeder leere Pixel mit deckendem 4-Nachbarn bekommt fn(nachbarFarbe)
 * (null = kein Umriss). Nur Palettenfarben, deshalb eigene Zuordnung statt darkOf().
 */
export function rand(s, fn, { x0 = 0, x1 = s.w, y0 = 0, y1 = s.h } = {}) {
  const out = [];
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (s.get(x, y)) continue;
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
        const c = s.get(x + dx, y + dy);
        if (!c) continue;
        const o = fn(c, dx, dy);
        if (o) { out.push([x, y, o]); break; }
      }
    }
  }
  for (const [x, y, o] of out) s.set(x, y, o);
  return s;
}

/** Ordnet einen Ton seiner Rampe zu: Umriss = Ton [0] der Rampe, in der er vorkommt (aus der Liste). */
export function umrissAus(ramps, fallback = null) {
  const m = new Map();
  for (const r of ramps) for (const c of r) if (!m.has(hex(c))) m.set(hex(c), hex(r[0]));
  return (c) => m.get(c) || (fallback ? hex(fallback) : null);
}

// ---------------------------------------------------------------- Erde, Gras, Busch

/** Krümel, Steinchen und dunkle Flecken in der Erde (Zeilen y0..y1, HD). */
export function erde(s, y0, y1, seed = 1, dichte = 1) {
  const n = Math.round(((s.w * (y1 - y0)) / 300) * dichte);
  for (let i = 0; i < n; i++) {
    const x = Math.floor(rnd(i, seed) * (s.w - 4)), y = y0 + Math.floor(rnd(i, seed + 1) * Math.max(1, y1 - y0 - 3));
    const r = rnd(i, seed + 2);
    if (r < 0.5) overRect(s, x, y, 2, 1, BODEN[1], [BODEN[2]]);
    else if (r < 0.7) over(s, x, y, BODEN[3], [BODEN[2]]);
    else {
      overRect(s, x, y, 3, 2, BODEN[1], [BODEN[2]]);
      over(s, x, y, BODEN[3], [BODEN[1]]);
    }
  }
}

/** Ein Kieselstein (4×4 HD) mit Licht oben links und kleinem Schatten. */
export function kiesel(s, x, y) {
  const st = RAMPS.stone;
  s.rect(x + 1, y + 4, 5, 1, BODEN[1]).rect(x + 5, y + 1, 1, 3, BODEN[1]);
  s.rrect(x, y, 5, 4, st[1], 1);
  s.rect(x + 1, y, 3, 2, st[2]).set(x, y + 1, st[2]);
  s.set(x + 1, y, st[3]).set(x + 1, y + 1, st[3]);
}

/** Grashalme über der Linie y0 (HD), Abstand ~3 px; nur über durchsichtigen Pixeln. */
export function halme(s, y0, seed = 3, from = 0, to = s.w) {
  for (let x = from + 1; x < to - 1; x += 2) {
    const r = rnd(x, seed);
    if (r > 0.42) continue;
    const h = r < 0.12 ? 3 : r < 0.26 ? 2 : 1;
    for (let k = 1; k <= h; k++) if (!s.get(x, y0 - k)) s.set(x, y0 - k, k === h ? GRAS[3] : GRAS[2]);
  }
}

/** Garten unter einem Anbau: Erde ab FY, oben Grasnarbe (wie die Hintergründe in 10-orte.js). */
export function garten(s) {
  const y0 = Y(FY);
  s.rect(0, y0, s.w, s.h - y0, BODEN[2]);
  s.rect(0, y0, s.w, 8, GRAS[2]);
  s.rect(0, y0, s.w, 1, GRAS[3]);
  for (let x = 0; x < s.w; x += 7) s.rect(x + Math.floor(rnd(x, 11) * 4), y0 + 2 + Math.floor(rnd(x, 12) * 4), 2, 1, GRAS[3]);
  s.rect(0, y0 + 8, s.w, 4, GRAS[1]);
  for (let x = 0; x < s.w; x++) if (rnd(x, 13) < 0.45) s.set(x, y0 + 12, GRAS[1]);
  for (let x = 0; x < s.w; x++) if (rnd(x, 14) < 0.2) s.set(x, y0 + 13, GRAS[1]);
  halme(s, y0, 5);
  erde(s, y0 + 15, s.h, 21, 1.1);
  for (let i = 0; i < 7; i++) kiesel(s, Math.floor(rnd(i, 31) * (s.w - 8)), y0 + 20 + Math.floor(rnd(i, 32) * 24));
}

/** Kleine Blüte (3×3 HD) aus einer Rampe, Mitte in mitte. */
export function bluete(s, x, y, ramp, mitte) {
  s.set(x, y - 1, ramp[3]).set(x - 1, y, ramp[3]).set(x + 1, y, ramp[2]).set(x, y + 1, ramp[2]);
  s.set(x, y, mitte);
}

/**
 * Busch mit Blüten und eine Tulpe (busch() in 10-orte.js): Busch 18×14 logisch ab x+1, Tulpe bei x+24..x+27.
 */
export function busch(s, x) {
  const fy = Y(FY), bx = X(x);
  s.part((p) => {
    p.ellipse(bx + 20, fy - 9, 17, 8.5, LAUB[2]);
    p.ellipse(bx + 12, fy - 16, 8, 8, LAUB[2]);
    p.ellipse(bx + 23, fy - 19, 9, 8, LAUB[2]);
    p.ellipse(bx + 31, fy - 13, 6, 6, LAUB[2]);
    p.rect(bx + 4, fy - 6, 33, 6, LAUB[2]);
    p.shadeShape(LAUB[2], LAUB, { depth: 2, highlight: 1 });
    // Blätterbüschel: kleine helle Bögen oben links, dunkle unten rechts
    for (const [dx, dy] of [[8, -20], [17, -24], [24, -22], [11, -12], [27, -15], [19, -10]]) {
      p.set(bx + dx, fy + dy, LAUB[3]).set(bx + dx + 1, fy + dy - 1, LAUB[3]).set(bx + dx + 2, fy + dy, LAUB[3]);
    }
    for (const [dx, dy] of [[14, -7], [26, -6], [31, -9], [7, -5]]) {
      p.set(bx + dx, fy + dy, LAUB[1]).set(bx + dx + 1, fy + dy + 1, LAUB[1]).set(bx + dx + 2, fy + dy, LAUB[1]);
    }
    p.rect(bx + 10, fy - 23, 4, 1, LAUB[4]).set(bx + 9, fy - 22, LAUB[4]);   // Glanzkante oben links
  }, LAUB[0]);
  // Blüten wie im Original: rosa, gelb, rosa
  bluete(s, bx + 13, fy - 14, RAMPS.pink, 'yellow3');
  bluete(s, bx + 27, fy - 18, RAMPS.yellow, 'orange2');
  bluete(s, bx + 21, fy - 8, RAMPS.pink, 'yellow3');
  // Tulpe: Stiel x+25, Blüte x+24..x+27, y FY-11..FY-7
  const tx = X(x + 25);
  s.part((p) => {
    p.rect(tx, fy - 15, 2, 15, RAMPS.green[1]);
    p.set(tx, fy - 15, RAMPS.green[2]).rect(tx, fy - 14, 1, 14, RAMPS.green[2]);
    p.poly([[tx + 2, fy - 2], [tx + 6, fy - 8], [tx + 5, fy - 3], [tx + 2, fy]], RAMPS.green[2]);   // Blatt
    p.set(tx + 4, fy - 6, RAMPS.green[3]);
  }, RAMPS.green[0]);
  s.part((p) => {
    p.rect(tx - 2, fy - 20, 6, 5, RAMPS.red[2]);
    p.set(tx - 2, fy - 21, RAMPS.red[2]).set(tx + 0, fy - 22, RAMPS.red[2]).set(tx + 1, fy - 22, RAMPS.red[2]).set(tx + 3, fy - 21, RAMPS.red[2]);
    p.set(tx - 2, fy - 16, null).set(tx + 3, fy - 16, null);
    p.rect(tx - 1, fy - 20, 1, 3, RAMPS.red[3]).set(tx, fy - 21, RAMPS.red[3]);
    p.rect(tx + 2, fy - 19, 1, 3, RAMPS.red[1]);
    p.set(tx - 1, fy - 20, RAMPS.red[4]);
  }, RAMPS.red[0]);
}

// ---------------------------------------------------------------- Gerüst (backdropDyn)

/** Linker Rand des Gerüst-Teilbilds (logisch). Pivot unten links = logisch (GERUEST_X0, FY). */
export const GERUEST_X0 = 16, GERUEST_Y0 = 100;

/**
 * Gerüst und Absperrband (geruest() in 10-orte.js) als Teilbild: logisch x GERUEST_X0..w-GERUEST_X0,
 * y GERUEST_Y0..FY. Stangen bei x = 30 + k·round((w-60)/2), Bretter y 140 und 166, Band y 180.
 */
export function geruest(w) {
  const ox = X(GERUEST_X0), oy = Y(GERUEST_Y0);
  const s = new Sprite(X(w - GERUEST_X0) - ox, Y(FY) - oy);
  const L = (x) => X(x) - ox, T = (y) => Y(y) - oy;
  const st = RAMPS.steel, wd = RAMPS.wood, rd = RAMPS.red;
  const stangen = [];
  for (let x = 30; x < w - 20; x += Math.round((w - 60) / 2)) stangen.push(x);
  // Stangen (hinten)
  for (const x of stangen) {
    s.part((p) => {
      const x0 = L(x), y0 = T(104), y1 = T(FY);
      p.rect(x0, y0, 4, y1 - y0, st[2]);
      p.rect(x0, y0, 1, y1 - y0, st[3]).rect(x0 + 3, y0, 1, y1 - y0, st[1]);
      p.rect(x0, y0, 4, 1, st[3]).set(x0 + 1, y0, st[4]);
      p.rect(x0 - 3, y1 - 2, 10, 2, st[1]).rect(x0 - 3, y1 - 2, 10, 1, st[2]);   // Fußplatte
    }, st[0]);
  }
  // Bretter
  for (const y of [140, 166]) {
    s.part((p) => {
      const x0 = L(24), x1 = L(w - 20), y0 = T(y);
      p.rect(x0, y0, x1 - x0, 4, wd[2]);
      p.rect(x0, y0, x1 - x0, 1, wd[3]).rect(x0, y0 + 3, x1 - x0, 1, wd[1]);
      for (let k = x0 + 14; k < x1 - 6; k += 37) p.rect(k, y0 + 1, 6, 1, wd[3]);              // Maserung
      for (let k = x0 + 30; k < x1 - 4; k += 74) p.rect(k, y0 + 1, 1, 2, wd[1]).set(k + 1, y0 + 1, wd[3]);   // Stoß
    }, wd[0]);
  }
  // Schellen an den Kreuzungen
  for (const x of stangen) {
    for (const y of [140, 166]) {
      s.part((p) => {
        const x0 = L(x) - 1, y0 = T(y) - 1;
        p.rect(x0, y0, 6, 6, st[2]).rect(x0, y0, 6, 1, st[3]).rect(x0, y0, 1, 5, st[3]).rect(x0 + 5, y0 + 1, 1, 5, st[1]);
        p.set(x0 + 2, y0 + 2, st[4]);
      }, st[0]);
    }
  }
  // Absperrband rot-weiß, schräg gestreift (vorn)
  s.part((p) => {
    const x0 = L(20), x1 = L(w - 20), y0 = T(180);
    for (let j = 0; j < 4; j++) {
      for (let i = x0; i < x1; i++) {
        const k = Math.floor((i - x0 + j) / 20) % 2;
        p.set(i, y0 + j, k ? 'white' : rd[2]);
      }
    }
    for (let i = x0; i < x1; i++) {
      const k = Math.floor((i - x0) / 20) % 2;
      p.set(i, y0, k ? 'porcelain4' : rd[3]);
      p.set(i, y0 + 3, k ? 'porcelain1' : rd[1]);
    }
  }, rd[0]);
  return s;
}

// ---------------------------------------------------------------- Schreiben, Vorschau

/**
 * Blatt ort-<name> schreiben: Ortsbild 'ort.<locId>' (+ Teile mit Pivot). teile = [{ name, sprite, pivot }].
 * Mit --vorschau: Tag (Himmelsverlauf) und Nacht (38 % #141838) nach %TEMP%/puppenstube-pixel/.
 */
export function schreibe(blatt, locId, bild, teile = []) {
  // Orts-Ids tragen das Pack-Präfix mit Doppelpunkt (plan/04 §2.3: erlaubt). Der Namens-Check in sheet.mjs kennt
  // ':' noch nicht, deshalb Platzhalter '__' beim Packen und danach im JSON zurücktauschen.
  const ph = locId.replace(/:/g, '__');
  const sheet = new SheetBuilder(blatt);
  sheet.add('ort.' + ph, bild);
  for (const t of teile) sheet.add('ort.' + ph + '.' + t.name, t.sprite, { pivot: t.pivot });
  const res = sheet.write(artDir(import.meta.url));
  const json = readFileSync(res.json, 'utf8').split('"ort.' + ph).join('"ort.' + locId);
  writeFileSync(res.json, json);
  if (process.argv.includes('--vorschau')) vorschau(blatt, bild, teile);
  return res;
}

/** Ortsbild mit Himmel hinterlegt (und Teile an ihrem Platz), Tag und Nacht übereinander. */
export function vorschau(blatt, bild, teile = []) {
  const tag = new Sprite(bild.w, bild.h);
  for (let y = 0; y < bild.h; y++) {
    const c = mix(C.skyDayTop, C.skyDayBot, Math.min(1, y / (bild.h * 0.8)));
    tag.rect(0, y, bild.w, 1, c);
  }
  tag.blit(bild, 0, 0);
  for (const t of teile) if (t.at) tag.blit(t.sprite, t.at[0], t.at[1]);
  const nacht = tag.night(NIGHT_ALPHA, NIGHT);
  const both = new Sprite(bild.w, bild.h * 2 + 8);
  both.blit(tag, 0, 0);
  both.blit(nacht, 0, bild.h + 8);
  const file = join(tmpdir(), 'puppenstube-pixel', blatt + '.png');
  both.toPNG(file, 1);
  console.log('Vorschau: ' + file);
  return file;
}
