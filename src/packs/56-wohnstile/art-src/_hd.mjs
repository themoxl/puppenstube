// HD-Nachbau eines 1×-Vorlagenbilds (plan/04 §3.2): 2× vergrößern, Farben auf PAL-Rampen einrasten,
// 2-px-Tintenränder auf 1 px farbigen Umriss (dunkelster Ton der Nachbar-Rampe) verdünnen, offene Kanten
// großer Flächen umranden, Flächen mit Lichtkante oben/links, Schatten unten/rechts und einem Glanzpunkt
// schattieren, Punktaugen mit Glanzpunkt. Ergebnis: Sprite in genau doppelter Größe, nur PAL-Farben.
import { Sprite, RAMPS, PAL, resolve, lum } from '../../../../tools/pixel/lib.mjs';

const INK = resolve('ink'), WEISS = '#ffffff';
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// Kandidaten zum Einrasten: alle Rampentöne außer Haut und Haar (die gehören den Figuren)
const TOENE = [];
for (const [name, r] of Object.entries(RAMPS)) {
  if (/^(skin|hair)/.test(name)) continue;
  r.forEach((hex, i) => TOENE.push({ name, i, hex, rgb: rgb(hex), ramp: r }));
}
// Gleicher Ton in mehreren Rampen: die Rampe, in der er Grundton (2) ist, gewinnt, dann 1/3, dann 4/0
const RANG = [2, 1, 3, 4, 0];
TOENE.sort((a, b) => RANG.indexOf(a.i) - RANG.indexOf(b.i));
const NAME = new Map();
for (const t of TOENE) if (!NAME.has(t.hex)) NAME.set(t.hex, t.name + t.i);

const cache = new Map();
/** Nächster Rampenton zu einer Quellfarbe -> { ramp, i, hex }. zwang: { '#quelle': 'rampeN' } */
export function einrasten(hex, zwang = {}) {
  const key = hex + '|' + (zwang[hex] || '');
  if (cache.has(key)) return cache.get(key);
  let best;
  if (zwang[hex]) {
    const m = /^([a-zA-Z]+)(\d)$/.exec(zwang[hex]);
    best = { ramp: RAMPS[m[1]], i: +m[2], hex: RAMPS[m[1]][+m[2]], name: m[1] };
  } else {
    const [r, g, b] = rgb(hex);
    let bd = Infinity;
    for (const t of TOENE) {
      const rm = (r + t.rgb[0]) / 2;
      const d = (2 + rm / 256) * (r - t.rgb[0]) ** 2 + 4 * (g - t.rgb[1]) ** 2 + (2 + (255 - rm) / 256) * (b - t.rgb[2]) ** 2;
      if (d < bd) { bd = d; best = t; }
    }
  }
  cache.set(key, best);
  return best;
}
export const tonName = (hex) => NAME.get(hex) || hex;

/** Zusammenhangskomponenten gleicher Farbe (4er-Nachbarn) -> { id[], comps[{ col, n, x0, y0, x1, y1 }] } */
function komponenten(w, h, col) {
  const id = new Int32Array(w * h).fill(-1), comps = [];
  for (let s = 0; s < w * h; s++) {
    if (col[s] === null || id[s] >= 0) continue;
    const c = { col: col[s], n: 0, x0: w, y0: h, x1: -1, y1: -1 }, k = comps.length, st = [s];
    id[s] = k;
    while (st.length) {
      const q = st.pop(), x = q % w, y = (q / w) | 0;
      c.n++; c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, t = ny * w + nx;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || id[t] >= 0 || col[t] !== col[s]) continue;
        id[t] = k; st.push(t);
      }
    }
    comps.push(c);
  }
  return { id, comps };
}

/**
 * src: 1×-Sprite (Vorlage). opts.zwang: Quellfarbe -> 'rampeN'; opts.glanz (Standard true); opts.rand (Standard true)
 * -> Sprite 2w × 2h
 */
export function hdNachbau(src, { zwang = {}, glanz = true, rand = true, augen = true } = {}) {
  const w = src.w, h = src.h, W = 2 * w, H = 2 * h;
  const scol = src.px.map((p) => (p ? p.slice(0, 7).toLowerCase() : null));
  const sk = komponenten(w, h, scol);
  // 1) 2× mit eingerasteten Farben; Tinte bleibt markiert
  const ink = new Uint8Array(W * H), dot = new Uint8Array(W * H);
  const out = new Array(W * H).fill(null);
  const info = new Array(W * H).fill(null);   // eingerasteter Ton (ramp, i)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = scol[y * w + x];
    if (!c) continue;
    const comp = sk.comps[sk.id[y * w + x]];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const q = (2 * y + j) * W + 2 * x + i;
      if (c === INK) { ink[q] = 1; out[q] = INK; if (comp.n <= 2) dot[q] = comp.n; }
      else { const t = einrasten(c, zwang); out[q] = t.hex; info[q] = t; }
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : out[y * W + x]);
  const isInk = (x, y) => x >= 0 && y >= 0 && x < W && y < H && ink[y * W + x] === 1;
  const isFill = (x, y) => at(x, y) !== null && !isInk(x, y);
  const adjT = (x, y) => at(x - 1, y) === null || at(x + 1, y) === null || at(x, y - 1) === null || at(x, y + 1) === null;
  // 2) Tinte verdünnen (Entscheidung auf dem unveränderten Raster)
  const DIRS = [[0, -1], [-1, 0], [0, 1], [1, 0]];   // oben, links, unten, rechts
  const conv = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const q = y * W + x;
    if (!ink[q] || dot[q] || adjT(x, y)) continue;
    for (const [dx, dy] of DIRS) {
      if (!isFill(x + dx, y + dy)) continue;
      const ox = x - dx, oy = y - dy;
      if (!isInk(ox, oy)) continue;
      const aussen = adjT(ox, oy);
      if (aussen || dx < 0 || dy < 0) { conv.push([q, (y + dy) * W + x + dx]); break; }
    }
  }
  for (const [q, f] of conv) { ink[q] = 0; out[q] = out[f]; info[q] = info[f]; }
  // 3) verbliebene Tinte färben: dunkelster Ton der dunkelsten Nachbar-Rampe (Radius 2)
  const neu = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const q = y * W + x;
    if (!ink[q]) continue;
    if (dot[q]) continue;
    let best = null;
    for (let r = 1; r <= 2 && !best; r++) {
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        const t = info[(y + j) * W + x + i];
        if (!t || x + i < 0 || y + j < 0 || x + i >= W || y + j >= H || ink[(y + j) * W + x + i]) continue;
        const d = t.ramp[0];
        if (!best || lum(d) < lum(best)) best = d;
      }
    }
    neu.push([q, best || INK]);
  }
  for (const [q, c] of neu) out[q] = c;
  // 4) Flächen schattieren (HD-Komponenten gleicher Farbe, groß genug)
  const fcol = out.map((c, q) => (info[q] && !ink[q] ? c : null));
  const hk = komponenten(W, H, fcol);
  const same = (x, y, k) => x >= 0 && y >= 0 && x < W && y < H && hk.id[y * W + x] === k;
  const sh = [];
  hk.comps.forEach((c, k) => {
    const bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1;
    if (bw < 4 || bh < 4 || c.n < 16) return;
    let glanzGesetzt = !glanz || c.n < 60;
    for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) {
      const q = y * W + x;
      if (hk.id[q] !== k) continue;
      const t = info[q];
      const lt = !same(x, y - 1, k) || !same(x - 1, y, k);
      const dk = !same(x, y + 1, k) || !same(x + 1, y, k);
      const offen = rand && bw >= 6 && bh >= 6 && adjT(x, y) && DIRS.every(([dx, dy]) => at(x + dx, y + dy) !== null
        || (same(x - dx, y - dy, k) && same(x - 2 * dx, y - 2 * dy, k)));   // nur wo die Fläche ≥ 3 px dick ist
      if (offen) sh.push([q, t.ramp[0]]);
      else if (dk && !lt) sh.push([q, t.ramp[Math.max(1, t.i - 1)]]);
      else if (lt && !dk) {
        if (!glanzGesetzt && t.ramp[4] !== WEISS && !same(x, y - 1, k) && x > c.x0 && same(x - 1, y, k)) { sh.push([q, t.ramp[4]]); glanzGesetzt = true; }
        else if (t.ramp[Math.min(4, t.i + 1)] !== WEISS) sh.push([q, t.ramp[Math.min(4, t.i + 1)]]);
      }
    }
  });
  for (const [q, c] of sh) out[q] = c;
  // 5) Punktaugen (einzelner Tintenpunkt in einer Fläche): Glanzpunkt oben links
  if (augen) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const s = y * w + x;
      if (scol[s] !== INK || sk.comps[sk.id[s]].n !== 1) continue;
      let n = 0;
      for (const [dx, dy] of DIRS) if (x + dx >= 0 && y + dy >= 0 && x + dx < w && y + dy < h && scol[(y + dy) * w + x + dx]) n++;
      if (n >= 3) out[(2 * y) * W + 2 * x] = resolve('eyeHi');
    }
  }
  const s = new Sprite(W, H);
  s.px = out;
  return s;
}
