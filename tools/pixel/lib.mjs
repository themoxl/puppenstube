// Puppenstube-Pixelwerkzeug: Palette, Farbrampen, Rasterformen, Umrisse, PNG lesen/schreiben.
// Portiert aus CatchEmCold (scripts/pixel/lib.mjs + refine.mjs), Farben aus Puppenstube (PS.C,
// Grundhaus, Figuren) und dem HD-Muster (hd.py). Keine Abhängigkeiten (nur node:zlib/fs/path/os).
// Alle Koordinaten sind ganze HD-Pixel (1 logischer px = 2 HD-px). y wächst nach unten.
import { deflateSync, inflateSync } from 'node:zlib';
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

// ---------------------------------------------------------------- Farben

/** Die Spielfarben (Kopie von PS.C aus src/core/00-basis.js). */
export const C = Object.freeze({
  ink: '#3b2a2a', inkSoft: '#6b4a3a', white: '#fffaf2',
  skyDayTop: '#8fd3ff', skyDayBot: '#d4f1ff',
  skyDuskTop: '#6a5bb0', skyDuskBot: '#ffb08a',
  skyNightTop: '#141838', skyNightBot: '#323a74',
  grass: '#7cc95a', grassDark: '#5aa845', grassLight: '#9fdc7a',
  soil: '#8b5a3c', soilDark: '#6e4630', stone: '#b5a596',
  wallOut: '#f1d9b5', wallOutDark: '#d9bb92',
  roof: '#d9544d', roofDark: '#b23e3a', roofLight: '#ea7a6c',
  slab: '#e9d8c4', slabDark: '#c9b39a',
  wood: '#c98b55', woodDark: '#a8703f', woodLight: '#dfa772',
  tile: '#eef7f7', tileDark: '#cfe2e3',
  glass: '#bfe8ff', glassNight: '#2b3566',
  lightWarm: '#ffe9a8',
  red: '#e5534b', orange: '#f29b4a', yellow: '#f7d354', green: '#6cc46a',
  blue: '#5b9bd5', purple: '#a27ad8', pink: '#f49ac1', teal: '#4fc0b5', brown: '#9a6a44',
  grey: '#a3a3ad', greyDark: '#6f6f7c', greyLight: '#d6d6de',
  cheek: '#f7a3a3',
});

/** Nachtschleier des Spiels: 38 % #141838 über allem. */
export const NIGHT = '#141838';
export const NIGHT_ALPHA = 0.38;

/**
 * Farbrampen, immer 5 Töne, dunkel -> hell:
 *   [0] Umriss (dunkelster Ton, kühl)  [1] Schatten (kühler)  [2] Grundton (= Spielfarbe)
 *   [3] Licht (wärmer)                 [4] Glanz (hell, warm)
 * Wo es eine Spielfarbe gibt, ist [2] genau diese Farbe (RAMPS.red[2] === C.red).
 */
export const RAMPS = {
  // Holz
  wood: ['#5e3a3c', '#a8703f', '#c98b55', '#dfa772', '#f2c88e'],      // Standardholz (C.wood/woodDark/woodLight)
  birch: ['#7a5048', '#b89070', '#d9bb92', '#ead2ac', '#f7e6c6'],     // helles Holz (Birke, Kiefer, Korb)
  walnut: ['#43283a', '#6e4434', '#9a6a44', '#bd8a5a', '#dcae78'],    // dunkles Holz (Nuss, Eiche dunkel)
  // Haut (Reihenfolge wie HAUT im Familien-Editor: hell -> dunkel)
  skinPale: ['#b0705e', '#eebfa4', '#fbe3cf', '#fff0e2', '#fffaf3'],
  skin: ['#a8604f', '#e3a98d', '#f6d0b1', '#fde3cc', '#fff4e8'],
  skinTan: ['#93503f', '#c4876a', '#e2a982', '#f2c4a0', '#fde0c4'],
  skinBrown: ['#73402f', '#a66b47', '#c68a5c', '#dea677', '#f0c497'],
  skinDeep: ['#4f2b2c', '#7c4a34', '#9c6440', '#b98057', '#d49e72'],
  skinDark: ['#33202a', '#55322a', '#6e4430', '#8c5c40', '#ab7a56'],
  // Haare
  hairBlond: ['#9c5f2e', '#d4983a', '#f2c14e', '#f9da7c', '#fff1b8'],
  hairPlatin: ['#a8875a', '#d9c07e', '#f7e3a1', '#fdf0c8', '#fffaf2'],
  hairBrown: ['#4e2828', '#6e3a2c', '#8a4b2a', '#ad6838', '#cf8b52'],
  hairBlack: ['#1f1824', '#2e2326', '#3b2a2a', '#5a4448', '#7e6668'],
  hairRed: ['#6e2a26', '#9c4128', '#c8642e', '#e2874a', '#f5ae70'],
  hairGrey: ['#5e586c', '#8a8496', '#b8b2bf', '#d8d3dc', '#f2eff2'],
  hairWhite: ['#8e8898', '#c9c3cc', '#eeeae4', '#f8f5ef', '#fffaf2'],
  // Stoffe / Kunststoff / Lack
  red: ['#8a2c45', '#bf414c', '#e5534b', '#f57f66', '#ffb38e'],
  coral: ['#93404f', '#d9705f', '#e98a7a', '#f3a798', '#ffd2c2'],     // Sofa-Rosenholz aus dem Grundhaus
  orange: ['#94452f', '#d06a3a', '#f29b4a', '#ffc27a', '#ffe3b4'],
  yellow: ['#a86e2a', '#dea23a', '#f7d354', '#ffe98e', '#fff8cf'],
  green: ['#2c6648', '#459458', '#6cc46a', '#9ee08a', '#d6f6b4'],
  teal: ['#25645f', '#36958c', '#4fc0b5', '#86dccf', '#c8f4ec'],
  blue: ['#2f3f78', '#3f73b0', '#5b9bd5', '#8dc2ef', '#cde6fb'],
  lilac: ['#4e3a86', '#7d5fb8', '#a27ad8', '#c7a8ef', '#ecdcff'],      // = C.purple
  lavender: ['#6a5a90', '#a596cc', '#cdbfe8', '#e8d6f0', '#fbf4ff'],   // Pastell-Lila
  pink: ['#9e4373', '#cf6c9c', '#f49ac1', '#ffbfd8', '#ffe2ee'],
  cream: ['#9a8478', '#e2d2c0', '#f6ead8', '#fffaf2', '#ffffff'],      // Stoff hell, Papier, Bettwäsche
  // Material
  porcelain: ['#8e8aa6', '#d3d3e2', '#eeeef4', '#fffaf2', '#ffffff'], // Porzellan, Waschbecken, Fliese weiß
  steel: ['#454760', '#6f6f7c', '#a3a3ad', '#d6d6de', '#fffaf2'],     // Metall (C.grey*)
  charcoal: ['#1e1c2a', '#2c2c3a', '#3f3f52', '#5a5d72', '#8a8da6'],  // Bildschirm, Reifen, Gummi
  gold: ['#7a4a1e', '#b0701e', '#f2b83a', '#ffe08a', '#fff6cf'],
  glass: ['#5a8cc0', '#8cc2ee', '#bfe8ff', '#e2f6ff', '#ffffff'],
  water: ['#2f5f9a', '#3f8fc8', '#6cc0e8', '#a3e3f4', '#e2fbfb'],
  // Natur / Bau
  grass: ['#2f6a45', '#5aa845', '#7cc95a', '#9fdc7a', '#d2f29a'],
  leaf: ['#24553e', '#3f8a48', '#5aa845', '#7cc95a', '#b4e68a'],
  soil: ['#4a2c2c', '#6e4630', '#8b5a3c', '#ad7a52', '#cf9e72'],
  sand: ['#a8784a', '#dcb874', '#f5dc9b', '#fbecbf', '#fff8e2'],
  stone: ['#5e5466', '#8a7d80', '#b5a596', '#d4c8b8', '#efe6d8'],
  brick: ['#6a2f36', '#9a5038', '#b8664a', '#d48a64', '#ecb58e'],
  roof: ['#7a2a3a', '#b23e3a', '#d9544d', '#ea7a6c', '#f7aa92'],
  // Himmel, Licht, Nacht
  sky: ['#6aa6dc', '#8fd3ff', '#b4e3ff', '#d4f1ff', '#f2fbff'],
  lamp: ['#d9922a', '#f7c95a', '#ffe9a8', '#fff3cf', '#fffaf2'],      // Lampenlicht, Kerzenschein
  fire: ['#a8343a', '#e5534b', '#f29b4a', '#f7d354', '#fff3b0'],      // kleines Lagerfeuer (ohne Umriss)
  night: ['#141838', '#232a5a', '#323a74', '#4a5296', '#6a6fb6'],     // Nachthimmel, Nachtschatten
};
for (const r of Object.values(RAMPS)) Object.freeze(r);
Object.freeze(RAMPS);

/**
 * Benannte Farben: alle Spielfarben aus C, jeder Rampenton als <rampe><0-4> (z. B. 'coral3',
 * 'skinDark1') und ein paar Einzeltöne. Sprite-Methoden nehmen Namen oder '#rrggbb'/'#rrggbbaa'.
 */
export const PAL = (() => {
  const p = { ...C };
  for (const [k, r] of Object.entries(RAMPS)) r.forEach((hex, i) => { p[k + i] = hex; });
  Object.assign(p, {
    mouth: '#a3443f',       // offener Mund
    eye: '#3b2a2a',         // Pupille (= ink)
    eyeHi: '#ffffff',       // Glanzpunkt im Auge (reines Weiß nur für Glanz)
    cheekDeep: '#c96a5a',   // Wangen auf dunkler Haut
    shade: '#5a3f78',       // kühler violetter Schattenton zum Mischen
    glint: '#ffffff',
  });
  return Object.freeze(p);
})();

export function resolve(c) {
  if (c == null) return null;
  if (typeof c !== 'string') throw new Error(`Farbe muss Name oder Hex sein, nicht ${JSON.stringify(c)}`);
  if (c in PAL) return PAL[c];
  if (/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(c)) {
    const h = c.toLowerCase();
    return h.length === 9 && h.endsWith('ff') ? h.slice(0, 7) : h;
  }
  throw new Error(`Unbekannte Farbe "${c}"`);
}

function rgbOf(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
const h2 = (v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0');

/** Mischt a nach b (t = 0..1). Alpha von a bleibt. */
export function mix(a, b, t) {
  const A = resolve(a), B = resolve(b);
  if (A === null) return B;
  if (B === null) return A;
  const x = rgbOf(A), y = rgbOf(B);
  return '#' + x.map((v, i) => h2(v + (y[i] - v) * t)).join('') + (A.length === 9 ? A.slice(7) : '');
}

/** Helligkeit 0..1 (für Vergleiche). */
export function lum(c) {
  const [r, g, b] = rgbOf(resolve(c));
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

/** 5-Ton-Rampe aus einer beliebigen Grundfarbe: Schatten kühler (violett), Licht wärmer (creme). */
export function makeRamp(base) {
  const b = resolve(base);
  return Object.freeze([mix(b, '#2e2440', 0.62), mix(b, '#4a3a78', 0.26), b, mix(b, '#fff2d0', 0.35), mix(b, '#fffaf2', 0.7)]);
}

/** Schattenton und Lichtton von rampFrom (plan/04 §3.1). */
export const SHADE = '#5a3f78';
export const LIGHT = '#fff4e0';

/**
 * 5-Ton-Rampe nach plan/04 §3.1: Schatten zu SHADE (0,45 / 0,22), Licht zu LIGHT (0,30 / 0,62).
 * Etwas weicher als makeRamp. Zeichnen geht mit beiden; für Schlüsselrampen gilt KEY (unten), nicht rampFrom.
 * Die Laufzeit (PS.Sprites.rampFrom) rechnet genauso und nimmt rampFrom-Schlüssel beim Umfärben ebenfalls an.
 */
export function rampFrom(base) {
  const b = resolve(base).slice(0, 7);
  return Object.freeze([mix(b, SHADE, 0.45), mix(b, SHADE, 0.22), b, mix(b, LIGHT, 0.3), mix(b, LIGHT, 0.62)]);
}

/**
 * Schlüsselrampen (plan/04 §3.3), nur in Blättern, die umgefärbt werden (fig.*, pose.*, tier.*, Kleidungs-Overlays,
 * Themenflächen in ort.*). Die Werte sind genau die, die die Laufzeit umfärbt: PS.Art.FIG_KEY (41-figuren.js),
 * PS.Pets.FUR_KEY (23-tiere.js) und PS.Sprites.ramp(PS.C.…) für die Themenflächen (42-render.js). Ein Test hält
 * alle gleich (test/core/figuren.test.js, sprites.test.js). Mitte [2] = Vorlagenfarbe aus §3.3.
 */
export const KEY = Object.freeze({
  skin: RAMPS.skin,                                   // Haut, Vorlage Hautton 2 #f6d0b1
  hair: RAMPS.hairBrown,                              // Haare, Bart, Vorlage Braun #8a4b2a
  cloth1: makeRamp('#c040b8'),                        // Hemd/Kleid/Jacke (out.shirt), Magenta-Marker
  cloth2: makeRamp('#40b8c0'),                        // Hose/Streifen/Latz (out.pants), Cyan-Marker
  cheek: Object.freeze(['#f7a3a3', '#f4b6ae']),       // Wange, Wange hell
  eye: '#3b2a2b',                                     // Augen (1 Bit neben ink)
  mouth: '#a3443e',                                   // Mund (1 Bit neben dem offenen Mund)
  fur: makeRamp('#c8a040'),                           // Tierfell (pet.look.color)
  fur2: makeRamp('#a8c840'),                          // Abzeichen (pet.look.color2)
  gras: makeRamp(C.grass),                            // Themenflächen der Ortsbilder (02 §4.13)
  laub: makeRamp(C.green),
  boden: makeRamp(C.soil),
  dach: makeRamp(C.roof),
  himmel: makeRamp(C.skyDayBot),
});

// Ton -> Rampe (für outline('auto')). Grundton vor Schatten vor Licht vor Glanz, damit
// geteilte helle Töne nicht die falsche Rampe wählen.
const TONE = new Map();
for (const idx of [2, 1, 3, 4, 0]) for (const r of Object.values(RAMPS)) if (!TONE.has(r[idx])) TONE.set(r[idx], r);

/** Die Rampe, in der die Farbe vorkommt (oder null). */
export function rampOf(c) {
  return TONE.get(resolve(c)) || null;
}

/** Dunkelster Ton der Rampe dieser Farbe; unbekannte Farben werden kühl abgedunkelt. */
export function darkOf(c) {
  const col = resolve(c);
  const r = TONE.get(col.slice(0, 7));
  return r ? r[0] : mix(col.slice(0, 7), '#2e2440', 0.6);
}

// ---------------------------------------------------------------- Sprite

export class Sprite {
  constructor(w = 64, h = 64) {
    this.w = w;
    this.h = h;
    this.px = new Array(w * h).fill(null); // '#rrggbb', '#rrggbbaa' oder null (durchsichtig)
  }

  /** PNG-Datei als Sprite laden. */
  static fromPNG(file) {
    const { w, h, px } = readPNG(file);
    const s = new Sprite(w, h);
    s.px = px;
    return s;
  }

  clone() {
    const s = new Sprite(this.w, this.h);
    s.px = this.px.slice();
    return s;
  }

  inside(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  get(x, y) {
    return this.inside(x, y) ? this.px[y * this.w + x] : null;
  }

  /** Einen Pixel setzen. c = Palettenname, Hex oder null (löschen). */
  set(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (this.inside(x, y)) this.px[y * this.w + x] = resolve(c);
    return this;
  }

  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
    return this;
  }

  /** Rechteck mit abgeschnittenen Ecken (r = 1..3 px Rundung). */
  rrect(x, y, w, h, c, r = 1) {
    if (r <= 0) return this.rect(x, y, w, h, c);
    this.rect(x + r, y, w - 2 * r, h, c);
    this.rect(x, y + r, w, h - 2 * r, c);
    for (let k = 1; k < r; k++) {
      const d = r - k; // Treppe zur Ecke
      this.rect(x + d, y + k, w - 2 * d, 1, c);
      this.rect(x + d, y + h - 1 - k, w - 2 * d, 1, c);
    }
    return this;
  }

  /**
   * Fertige Kiste mit Volumen: Umriss ramp[0], Grund ramp[2], Lichtkante oben/links ramp[3],
   * Glanzpunkt oben links ramp[4], Schatten unten/rechts ramp[1]. (x,y,w,h) inklusive Umriss.
   * opts: { outline=true, r=0 (Eckenrundung), light=1, dark=1 (Kantenbreite) }
   */
  box(x, y, w, h, ramp, { outline = true, r = 0, light = 1, dark = 1 } = {}) {
    const o = outline ? 1 : 0;
    if (outline) this.rrect(x, y, w, h, ramp[0], r);
    const ix = x + o, iy = y + o, iw = w - 2 * o, ih = h - 2 * o;
    const ir = Math.max(0, r - 1);
    this.rrect(ix, iy, iw, ih, ramp[2], ir);
    this.rect(ix + ir, iy, iw - 2 * ir, light, ramp[3]);
    this.rect(ix, iy + ir, light, ih - 2 * ir - dark, ramp[3]);
    this.rect(ix + ir, iy + ih - dark, iw - 2 * ir, dark, ramp[1]);
    this.rect(ix + iw - dark, iy + ir, dark, ih - 2 * ir, ramp[1]);
    this.set(ix + Math.max(1, ir), iy, ramp[4]); // Glanzpunkt auf der Lichtkante, oben links
    return this;
  }

  /** Gefüllte Ellipse um (cx, cy). Halbe Mittelpunkte ergeben gerade Breiten. */
  ellipse(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const dx = (x - cx) / (rx + 0.25);
        const dy = (y - cy) / (ry + 0.25);
        if (dx * dx + dy * dy <= 1) this.set(x, y, c);
      }
    }
    return this;
  }

  circle(cx, cy, r, c) {
    return this.ellipse(cx, cy, r, r, c);
  }

  /** 1-px-Linie (Bresenham). */
  line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
    return this;
  }

  /** Linie mit runder Pinselspitze vom Radius r. */
  thickLine(x0, y0, x1, y1, r, c) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      this.circle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, c);
    }
    return this;
  }

  /** Gefülltes Vieleck, points = [[x,y], ...] (Scanline, even-odd). */
  poly(points, c) {
    const ys = points.map((p) => p[1]);
    const minY = Math.floor(Math.min(...ys));
    const maxY = Math.ceil(Math.max(...ys));
    for (let y = minY; y <= maxY; y++) {
      const sy = y + 0.5;
      const xs = [];
      for (let i = 0; i < points.length; i++) {
        const [ax, ay] = points[i];
        const [bx, by] = points[(i + 1) % points.length];
        if ((ay <= sy && by > sy) || (by <= sy && ay > sy)) xs.push(ax + ((sy - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) this.set(x, y, c);
      }
    }
    return this;
  }

  /** Zusammenhängende Fläche der Farbe bei (x, y) füllen. */
  fill(x, y, c) {
    const target = this.get(x, y);
    const col = resolve(c);
    if (target === col) return this;
    const stack = [[x, y]];
    while (stack.length) {
      const [px, py] = stack.pop();
      if (!this.inside(px, py) || this.get(px, py) !== target) continue;
      this.px[py * this.w + px] = col;
      stack.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]);
    }
    return this;
  }

  /**
   * Außenumriss: jeder durchsichtige Pixel neben einem deckenden wird Umriss.
   * c = 'auto' (Standard): dunkelster Ton der Rampe des Nachbarpixels (farbiger Umriss).
   * c = Rampe (Array): deren Ton [0]. c = Name/Hex: genau diese Farbe.
   * diagonal=false gibt die klassische, saubere 4-Nachbar-Kontur.
   */
  outline(c = 'auto', { diagonal = false } = {}) {
    const fixed = c === 'auto' ? null : resolve(Array.isArray(c) ? c[0] : c);
    const n = [[0, 1], [0, -1], [-1, 0], [1, 0]];
    if (diagonal) n.push([1, 1], [-1, -1], [1, -1], [-1, 1]);
    const add = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.get(x, y) !== null) continue;
        let best = null;
        for (const [dx, dy] of n) {
          const p = this.get(x + dx, y + dy);
          if (p === null) continue;
          if (fixed) { best = fixed; break; }
          const d = darkOf(p);
          if (best === null || lum(d) < lum(best)) best = d;
        }
        if (best !== null) add.push([x, y, best]);
      }
    }
    for (const [x, y, col] of add) this.px[y * this.w + x] = col;
    return this;
  }

  /**
   * Volumen für Flächen der Farbe base: Kante oben/links heller (light), unten/rechts dunkler
   * (dark, dahinter dark2). Wie bevel() im HD-Muster.
   */
  bevel(base, { light = null, dark = null, dark2 = null } = {}) {
    const b = resolve(base);
    const m = (x, y) => this.get(x, y) === b;
    const out = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (!m(x, y)) continue;
        if (dark && (!m(x + 1, y) || !m(x, y + 1))) out.push([x, y, dark]);
        else if (dark2 && (!m(x + 2, y) || !m(x, y + 2))) out.push([x, y, dark2]);
        else if (light && (!m(x - 1, y) || !m(x, y - 1))) out.push([x, y, light]);
      }
    }
    for (const [x, y, c] of out) this.set(x, y, c);
    return this;
  }

  /**
   * Untere-rechte Kante aller Pixel der Farbe from mit to schattieren (billiges Volumen).
   */
  rimShade(from, to, { dx = 1, dy = 1, depth = 1 } = {}) {
    const f = resolve(from);
    const res = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.get(x, y) !== f) continue;
        for (let d = 1; d <= depth; d++) {
          if ((dx && this.get(x + dx * d, y) !== f) || (dy && this.get(x, y + dy * d) !== f)) { res.push([x, y]); break; }
        }
      }
    }
    for (const [x, y] of res) this.set(x, y, to);
    return this;
  }

  /**
   * Gefüllte Ellipse mit gebänderter Licht-Schattierung aus einer Rampe. Licht von (lx, ly)
   * (Standard oben links). Harte Bänder, keine Kantenglättung. Ton [0] (Umriss) wird nicht
   * verwendet, solange min=1. bands < 1 dunkler, > 1 heller.
   */
  shadeEllipse(cx, cy, rx, ry, ramp, { lx = -0.55, ly = -0.65, bands = 1, min = 1 } = {}) {
    const tones = ramp.slice(min);
    const n = tones.length;
    const len = Math.hypot(lx, ly, 0.75);
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const dx = (x - cx) / (rx + 0.25);
        const dy = (y - cy) / (ry + 0.25);
        const d2 = dx * dx + dy * dy;
        if (d2 > 1) continue;
        const dz = Math.sqrt(Math.max(0, 1 - d2));
        let l = (dx * lx + dy * ly + dz * 0.75) / len;
        l = (l + 0.15) / 1.25;
        l = Math.pow(Math.min(1, Math.max(0, l)), 1 / bands);
        this.set(x, y, tones[Math.min(n - 1, Math.max(0, Math.floor(l * n)))]);
      }
    }
    return this;
  }

  /**
   * Alle Pixel der Farbe base neu schattieren: nahe der Kante unten rechts dunklere Rampentöne,
   * oben links hellere. Gut nach poly()/ellipse()/rrect() mit dem Grundton.
   */
  shadeShape(base, ramp, { depth = 2, highlight = 1, min = 1 } = {}) {
    const b = resolve(base);
    const mask = (x, y) => this.get(x, y) === b;
    const out = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (!mask(x, y)) continue;
        let dark = 0;
        for (let d = 1; d <= depth; d++) if (!mask(x + d, y + d) || !mask(x + d, y) || !mask(x, y + d)) { dark = depth - d + 1; break; }
        let light = 0;
        for (let d = 1; d <= highlight; d++) if (!mask(x - d, y - d) || !mask(x, y - d)) { light = highlight - d + 1; break; }
        out.push([x, y, dark, light]);
      }
    }
    const idx = ramp.indexOf(b);
    const mid = idx >= 0 ? idx : Math.floor(ramp.length / 2);
    for (const [x, y, dark, light] of out) {
      let i = mid;
      if (dark) i = Math.max(min, mid - dark);
      else if (light) i = Math.min(ramp.length - 1, mid + light);
      this.set(x, y, ramp[i]);
    }
    return this;
  }

  /** Schachbrett-Dithering im Rechteck. phase 0/1 wählt das Muster, only = nur über dieser Farbe. */
  dither(x, y, w, h, c, { phase = 0, only = null } = {}) {
    const o = only === null ? null : resolve(only);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if ((x + i + y + j + phase) % 2 !== 0) continue;
      if (o !== null && this.get(x + i, y + j) !== o) continue;
      this.set(x + i, y + j, c);
    }
    return this;
  }

  /** Schachbrett-Ellipse (Nebel, Dampf, Schimmer). */
  ditherEllipse(cx, cy, rx, ry, c, { phase = 0, only = null } = {}) {
    const o = only === null ? null : resolve(only);
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / (rx + 0.25), dy = (y - cy) / (ry + 0.25);
        if (dx * dx + dy * dy > 1 || (x + y + phase) % 2 !== 0) continue;
        if (o !== null && this.get(x, y) !== o) continue;
        this.set(x, y, c);
      }
    }
    return this;
  }

  /**
   * Muster im Rechteck, nur über Pixeln der Farbe only (falls gesetzt):
   * kind 'stripes' (senkrecht), 'hstripes', 'dots', 'check', 'diamonds'; step = Abstand.
   */
  pattern(x, y, w, h, c, { kind = 'dots', step = 4, only = null } = {}) {
    const o = only === null ? null : resolve(only);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let on = false;
      if (kind === 'stripes') on = i % step === 0;
      else if (kind === 'hstripes') on = j % step === 0;
      else if (kind === 'dots') on = j % step === 0 && (i + (Math.floor(j / step) % 2 ? step >> 1 : 0)) % step === 0;
      else if (kind === 'check') on = (Math.floor(i / step) + Math.floor(j / step)) % 2 === 0;
      else if (kind === 'diamonds') on = (i + j) % step === 0 || (i - j + 1000 * step) % step === 0;
      if (!on) continue;
      if (o !== null && this.get(x + i, y + j) !== o) continue;
      this.set(x + i, y + j, c);
    }
    return this;
  }

  /**
   * Aura um die Figur: durchsichtige Pixel im Abstand radius bekommen c, der äußerste Ring
   * gedithert. NACH outline() aufrufen.
   */
  glow(c, { radius = 2, dither = true } = {}) {
    const col = resolve(c);
    const opaque = this.px.map((p) => p !== null);
    const add = [];
    const r = Math.ceil(radius);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (opaque[y * this.w + x]) continue;
        let best = Infinity;
        for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
          const xx = x + i, yy = y + j;
          if (xx < 0 || yy < 0 || xx >= this.w || yy >= this.h || !opaque[yy * this.w + xx]) continue;
          best = Math.min(best, Math.hypot(i, j));
        }
        if (best > radius + 0.2) continue;
        if (dither && best > radius - 0.8 && (x + y) % 2) continue;
        add.push([x, y]);
      }
    }
    for (const [x, y] of add) this.px[y * this.w + x] = col;
    return this;
  }

  /** Kleines 4-Strahl-Funkeln um (x, y), size 1-3; arm = andere Farbe für die Strahlen. */
  sparkle(x, y, c = 'white', size = 2, arm = null) {
    this.set(x, y, c);
    for (let i = 1; i <= size; i++) {
      const a = arm || c;
      this.set(x + i, y, a); this.set(x - i, y, a); this.set(x, y + i, a); this.set(x, y - i, a);
    }
    return this;
  }

  /** Freundliches Auge: w×h Pupille in c, 1-px-Glanz oben links. */
  eye(x, y, { w = 2, h = 3, c = 'eye', hi = 'eyeHi' } = {}) {
    this.rect(x, y, w, h, c);
    if (hi) this.set(x, y, hi);
    return this;
  }

  /** Farbe from durch to ersetzen (optional nur im Rechteck [x,y,w,h]). */
  replace(from, to, area = null) {
    const f = resolve(from), t = resolve(to);
    if (!area) { this.px = this.px.map((p) => (p === f ? t : p)); return this; }
    const [ax, ay, aw, ah] = area;
    for (let y = ay; y < ay + ah; y++) for (let x = ax; x < ax + aw; x++) if (this.get(x, y) === f) this.set(x, y, t);
    return this;
  }

  /** Deckende Pixel von other mit Versatz aufkleben. */
  blit(other, ox = 0, oy = 0) {
    for (let y = 0; y < other.h; y++) {
      for (let x = 0; x < other.w; x++) {
        const p = other.get(x, y);
        if (p !== null) this.set(ox + x, oy + y, p);
      }
    }
    return this;
  }

  /**
   * Ein Teil auf eigener Ebene: fn(teil) zeichnet auf ein frisches, gleich großes Sprite, es
   * bekommt seinen Umriss (outlineColour wie bei outline(): 'auto', Rampe, Farbe oder null)
   * und wird aufgeklebt. So trennen saubere Konturen die Teile (Kissen vor Lehne usw.).
   * opts.shadow = [dx, dy] wirft einen weichen Schlagschatten nach rechts unten auf schon
   * Gezeichnetes (Farbe dort um opts.amount Richtung PAL.shade gemischt), wie part() in hd.py.
   */
  part(fn, outlineColour = 'auto', { shadow = null, amount = 0.15 } = {}) {
    const p = new Sprite(this.w, this.h);
    fn(p);
    if (outlineColour) p.outline(outlineColour);
    if (shadow) {
      const [sx, sy] = shadow;
      const seen = new Set();
      for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
        if (p.get(x, y) === null) continue;
        for (let k = 1; k <= Math.max(Math.abs(sx), Math.abs(sy)); k++) {
          const tx = x + Math.sign(sx) * Math.min(k, Math.abs(sx)), ty = y + Math.sign(sy) * Math.min(k, Math.abs(sy));
          const key = ty * this.w + tx;
          if (seen.has(key) || p.get(tx, ty) !== null || this.get(tx, ty) === null) continue;
          seen.add(key);
          this.px[key] = mix(this.px[key], PAL.shade, amount);
        }
      }
    }
    return this.blit(p);
  }

  /** ASCII-Kunst stempeln; legend ordnet Zeichen Farben zu, '.' und ' ' bleiben leer. */
  ascii(rows, legend, ox = 0, oy = 0) {
    rows.forEach((row, j) => {
      [...row].forEach((ch, i) => {
        if (ch === '.' || ch === ' ') return;
        if (!(ch in legend)) throw new Error(`Kein Legenden-Eintrag für "${ch}"`);
        this.set(ox + i, oy + j, legend[ch]);
      });
    });
    return this;
  }

  /** Waagerecht spiegeln (Drehen gibt es nicht). */
  flipX() {
    const s = new Sprite(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) s.px[y * this.w + (this.w - 1 - x)] = this.get(x, y);
    this.px = s.px;
    return this;
  }

  shift(dx, dy) {
    const s = new Sprite(this.w, this.h);
    s.blit(this, dx, dy);
    this.px = s.px;
    return this;
  }

  /** Ausschnitt als neues Sprite. */
  crop(x, y, w, h) {
    const s = new Sprite(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s.px[j * w + i] = this.get(x + i, y + j);
    return s;
  }

  /** Begrenzungsrahmen der deckenden Pixel. */
  bounds() {
    let x0 = this.w, y0 = this.h, x1 = -1, y1 = -1;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.get(x, y) !== null) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    }
    return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }

  colours() {
    return [...new Set(this.px.filter(Boolean))];
  }

  /** Nachtfassung zum Prüfen: alles amount (Standard 38 %) Richtung #141838 gemischt. */
  night(amount = NIGHT_ALPHA, tint = NIGHT) {
    const s = this.clone();
    s.px = s.px.map((p) => (p === null ? null : mix(p, tint, amount)));
    return s;
  }

  /** Nächster-Nachbar-Vergrößerung (Vorschau). */
  scaled(k, bg = null) {
    const s = new Sprite(this.w * k, this.h * k);
    const b = resolve(bg);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      s.px[y * s.w + x] = this.get(Math.floor(x / k), Math.floor(y / k)) ?? b;
    }
    return s;
  }

  /**
   * Geglättete Vorschau (aus CatchEmCold refine.mjs): vergrößert um scale und schneidet
   * Treppenecken mit Halbtönen an. NUR zum Anschauen, nie als Spielgrafik.
   */
  refined(scale = 4) {
    const width = this.w * scale;
    const out = this.scaled(scale);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const center = this.get(x, y);
        for (const dy of [-1, 1]) for (const dx of [-1, 1]) {
          const adj = this.get(x + dx, y);
          if (adj === center || adj !== this.get(x, y + dy) || adj === this.get(x - dx, y) || adj === this.get(x, y - dy)) continue;
          const cx = x * scale + (dx > 0 ? scale - 1 : 0);
          const cy = y * scale + (dy > 0 ? scale - 1 : 0);
          const corner = cy * width + cx;
          const edge = center === null || adj === null ? `${(center ?? adj).slice(0, 7)}80` : mix(center, adj, 0.5);
          out.px[corner] = adj;
          out.px[corner - dx] = edge;
          out.px[corner - dy * width] = edge;
        }
      }
    }
    return out;
  }

  toPNG(file, scale = 1, bg = null) {
    const s = scale === 1 && bg === null ? this : this.scaled(scale, bg);
    writePNG(file, s.w, s.h, s.px);
    return file;
  }
}

/** Leeres Sprite für einen Typ der logischen Größe w×h: genau 2w × 2h HD-Pixel. */
export function hd(w, h) {
  return new Sprite(2 * w, 2 * h);
}

// ---------------------------------------------------------------- PNG

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

/** RGBA-PNG schreiben. px = Array der Länge w*h mit '#rrggbb', '#rrggbbaa' oder null. */
export function writePNG(file, w, h, px) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const p = px[y * w + x];
      const o = y * (w * 4 + 1) + 1 + x * 4;
      if (p) {
        raw[o] = parseInt(p.slice(1, 3), 16);
        raw[o + 1] = parseInt(p.slice(3, 5), 16);
        raw[o + 2] = parseInt(p.slice(5, 7), 16);
        raw[o + 3] = p.length === 9 ? parseInt(p.slice(7, 9), 16) : 255;
      }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, png);
  return file;
}

/** PNG lesen (8 bit, ohne Interlace; RGBA, RGB, Grau, Grau+Alpha, Palette). -> { w, h, px } */
export function readPNG(file) {
  const buf = readFileSync(file);
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error(`${file}: kein PNG`);
  let pos = 8, w = 0, h = 0, depth = 0, type = 0, interlace = 0, plte = null, trns = null;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const t = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (t === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); depth = data[8]; type = data[9]; interlace = data[12]; }
    else if (t === 'PLTE') plte = data;
    else if (t === 'tRNS') trns = data;
    else if (t === 'IDAT') idat.push(data);
    else if (t === 'IEND') break;
    pos += 12 + len;
  }
  if (depth !== 8 || interlace) throw new Error(`${file}: nur 8-bit-PNG ohne Interlace`);
  const bpp = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type];
  if (!bpp) throw new Error(`${file}: Farbtyp ${type} nicht unterstützt`);
  const raw = inflateSync(Buffer.concat(idat));
  const stride = w * bpp;
  const img = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x];
      const a = x >= bpp ? img[y * stride + x - bpp] : 0;
      const b = y > 0 ? img[(y - 1) * stride + x] : 0;
      const c = x >= bpp && y > 0 ? img[(y - 1) * stride + x - bpp] : 0;
      let r;
      if (f === 0) r = v;
      else if (f === 1) r = v + a;
      else if (f === 2) r = v + b;
      else if (f === 3) r = v + ((a + b) >> 1);
      else {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
      }
      img[y * stride + x] = r & 255;
    }
  }
  const px = new Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const o = i * bpp;
    let r, g, b, al = 255;
    if (type === 6) { r = img[o]; g = img[o + 1]; b = img[o + 2]; al = img[o + 3]; }
    else if (type === 2) { r = img[o]; g = img[o + 1]; b = img[o + 2]; }
    else if (type === 0) { r = g = b = img[o]; }
    else if (type === 4) { r = g = b = img[o]; al = img[o + 1]; }
    else { const k = img[o]; r = plte[k * 3]; g = plte[k * 3 + 1]; b = plte[k * 3 + 2]; al = trns && k < trns.length ? trns[k] : 255; }
    px[i] = al === 0 ? null : '#' + h2(r) + h2(g) + h2(b) + (al === 255 ? '' : h2(al));
  }
  return { w, h, px };
}

// ---------------------------------------------------------------- Vorschau

/**
 * Prüfbogen: Sprites nebeneinander auf Tapete mit Holzboden, vergrößert. Mit night=true steht
 * neben jedem Sprite seine Nachtfassung (38 % #141838).
 * items = [Sprite | { sprite }]. Gibt den Dateipfad zurück.
 */
export function contactSheet(file, items, { scale = 4, cols = 4, gap = 6, bg = '#c4e8cd', floor = true, night = false } = {}) {
  let list = items.map((i) => (i instanceof Sprite ? i : i.sprite));
  if (night) list = list.flatMap((s) => [s, s.night()]);
  const cw = Math.max(...list.map((s) => s.w));
  const ch = Math.max(...list.map((s) => s.h));
  const fl = floor ? 4 : 0;
  const rows = Math.ceil(list.length / cols);
  const sheet = new Sprite(cols * (cw + gap) + gap, rows * (ch + fl + gap) + gap);
  sheet.rect(0, 0, sheet.w, sheet.h, '#f3e3cf');
  list.forEach((s, i) => {
    const cx = gap + (i % cols) * (cw + gap);
    const cy = gap + Math.floor(i / cols) * (ch + fl + gap);
    const isNight = night && i % 2 === 1;
    sheet.rect(cx, cy, cw, ch, isNight ? mix(bg, NIGHT, NIGHT_ALPHA) : bg);
    if (floor) {
      const w0 = isNight ? mix(C.woodLight, NIGHT, NIGHT_ALPHA) : C.woodLight;
      const w1 = isNight ? mix(C.wood, NIGHT, NIGHT_ALPHA) : C.wood;
      sheet.rect(cx, cy + ch, cw, 1, w0).rect(cx, cy + ch + 1, cw, fl - 1, w1);
    }
    sheet.blit(s, cx + Math.floor((cw - s.w) / 2), cy + (ch - s.h)); // unten bündig = Bodenlinie
  });
  return sheet.toPNG(file, scale);
}
