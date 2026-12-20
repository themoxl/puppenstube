// HD-Hintergrund des Ortes 'wald' (Pack 25-wald, plan/04 §7). Start: node src/packs/25-wald/art-src/ort-wald.mjs [--vorschau]
//
// Bestand (Quelle: src/packs/25-wald/10-ort.js, Farben aus 00-pack.js farben(S)):
//   L.width 560, PS.MAX_H 264 -> Bild 1120×528 HD-px. Welt-y 0 liegt bei Bild-y 96 (TOP 48 logisch).
//   Eine Ebene: floorY = BODEN 190 (HD-y 476), walk [6, 554], Lichtung x 206–330, keine Räume, Türen, Hotspots.
//   L.sky = true: alles über Bäumen und Büschen bleibt durchsichtig (Himmel, Sterne, Sonne bleiben Code).
//
// Frames (Name -> Herkunft):
//   ort.wald              backdrop() im Sommer (Standard-Themenfarben): 16 ferne Bäume (Laubbaum/Tanne im Wechsel),
//                         7 nahe Bäume NAH (Stamm mit Licht links, Wurzeln, Astlöcher, Krone kronen()), 20 Büsche
//                         am Waldrand (Lichtung lichter), Grasbüschel der Lichtung, Waldboden (Gras, Moos, Weg mit
//                         Kieseln, dunkler Vordergrund), 9 Farne, 4 Steine, 18 Blüten (akzent gelb/weiß/lila).
//                         Laub = Rampe green (Mitte = C.green), Gras = Rampe grass (Mitte = C.grass): so kann der
//                         Kern später mit KEY.laub/KEY.gras auf Themenfarben umfärben (§5.6).
//   ort.wald.fruehling    dasselbe im Frühling: hellgrüne Kronen (Rampe grass), Blüten weiß/rosa/gelb.
//   ort.wald.herbst       Herbst: goldene Kronen, orange Büsche, Farn rostbraun, 30 bunte Blätter am Boden.
//   ort.wald.winter       Winter: Kronen und Büsche mit Schneehauben (kronen(schnee)) und Schnee auf jedem
//                         Laubbüschel, ferne Bäume verschneit, Schneedecke mit Kruste an der Graskante,
//                         14 Schneewehen, Weg hell (Original: blasses Gras, Moos und Weg aufgehellt).
//                         Jahreszeit-Bilder ersetzen api.farben(S).saison; Überblendung (backdropDyn, 3 s) zeichnet
//                         künftig das alte Jahreszeit-Bild mit alpha 1-k über das neue (§5.1 alpha für Überblendung).
//   ort.wald.falter.gelb.0/1, ort.wald.falter.rosa.0/1
//                         backdropDyn: Schmetterlinge (Frühling/Sommer, 2 Flügelstellungen, frameTag je Farbe).
//                         Pivot = Körperpunkt (x, y) aus backdropDyn.
//   ort.wald.blatt.orange.0/1, ort.wald.blatt.rot.0/1, ort.wald.blatt.gelb.0/1
//                         backdropDyn: segelnde Herbstblätter (2 Kippstellungen). Pivot = (x, y) des Blatts.
// Bleibt Code (kein Bild): Glühwürmchen und Laternenlicht (licht(), globalAlpha, Glanz-Durchgang),
//   Nacht-Abdunklung (drawNight). Ein Nachtbild ist nicht nötig: nachts leuchtet in der Kulisse nichts.
// Stil (plan/04 §3.2): Kulisse ohne Umriss, Licht oben links, Laub in Büscheln mit Rampen-Schattierung,
//   nur PAL/RAMPS-Farben, Alpha 0/255, keine Schrift. Freundlicher Tageswald, nichts Dunkles.
import { Sprite, RAMPS, PAL } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const BREITE = 560, BODEN = 190, TOP = 48, MAX_H = 264;
const W = 2 * BREITE, H = 2 * MAX_H;
const hx = (x) => 2 * x;
const hy = (y) => 2 * (y + TOP);
const GB = hy(BODEN);                               // 476: Bodenlinie (Fußpunkt der Figuren)
const LICHTUNG = [206, 330];
const NAH = [26, 76, 168, 352, 404, 470, 532];

// ---------------------------------------------------------------- Farben je Jahreszeit (nur PAL/RAMPS)
const P = (n) => PAL[n];
const STAMM = RAMPS.walnut;                          // [2] = C.brown
const FERNSTAMM = [P('stone2'), P('slabDark'), P('slab')];
const STEIN = RAMPS.stone;
const SCHNEE = P('white'), SCHNEE_D = P('porcelain1');

const SAISON = {
  sommer: {
    krone: RAMPS.green, busch: RAMPS.green,
    akzent: [P('yellow2'), P('white'), P('lilac2')],
    fern: [P('leaf4'), P('green3'), P('green4')],
    gras: { dd: P('grass0'), d: P('grass1'), m: P('grass2'), h: P('grass3') },
    moos: [P('leaf2'), P('green2'), P('green3')],
    weg: [P('slabDark'), P('birch2'), P('birch3')],
    farn: RAMPS.leaf,
    boden: 'blueten', n: 18,
  },
  fruehling: {
    krone: RAMPS.grass, busch: RAMPS.green,
    akzent: [P('white'), P('pink2'), P('yellow2')], bluete: true,
    fern: [P('green4'), P('leaf4'), P('grass4')],
    gras: { dd: P('grass0'), d: P('grass1'), m: P('grass2'), h: P('grass3') },
    moos: [P('leaf2'), P('green2'), P('green3')],
    weg: [P('slabDark'), P('birch2'), P('birch3')],
    farn: RAMPS.leaf,
    boden: 'blueten', n: 18,
  },
  herbst: {
    krone: [P('orange0'), P('orange1'), P('yellow1'), P('yellow2'), P('yellow3')],
    busch: RAMPS.orange,
    akzent: [P('orange2'), P('red2'), P('yellow2')],
    fern: [P('birch3'), P('sand1'), P('birch4')],
    gras: { dd: P('grass0'), d: P('leaf1'), m: P('grass1'), h: P('grass2') },
    moos: [P('leaf1'), P('leaf2'), P('leaf3')],
    weg: [P('slabDark'), P('birch2'), P('birch3')],
    farn: [P('orange0'), P('yellow0'), P('orange1'), P('yellow1'), P('yellow2')],
    boden: 'laub', n: 30,
  },
  winter: {
    krone: [P('green0'), P('green1'), P('green2'), P('white'), P('white')],      // Licht = Schnee auf jedem Büschel
    busch: [P('green0'), P('green1'), P('green2'), P('white'), P('white')],
    akzent: [P('white'), P('glass3'), P('white')],
    fern: [P('tile'), P('tileDark'), P('white')],
    gras: { dd: P('porcelain1'), d: P('tileDark'), m: P('tile'), h: P('white') },   // Schneedecke
    moos: [P('tileDark'), P('tile'), P('white')],
    weg: [P('slabDark'), P('slab'), P('cream3')],
    farn: [P('green1'), P('green2'), P('green3'), P('green4'), P('tile')],
    boden: 'schnee', n: 14, schnee: true,
  },
};

// ---------------------------------------------------------------- Hilfen
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Laubwerk aus Ellipsen (blobs, HD absolut [cx, cy, rx, ry]): Fläche in ramp[2], darauf Büschel (kleine Kreise)
 * von oben nach unten, je Büschel Licht oben links und eine Schattenkante unten rechts; das ganze Laub wird
 * nach unten rechts dunkler (Licht von oben links). Ohne Umriss (Kulisse). -> { sp, x0, y0 } (lokales Sprite)
 */
function laubwerk(blobs, ramp, seed, { r0 = 6, r1 = 8, grid = 10, glanz = 2, tief = true, cut = Infinity } = {}) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [cx, cy, rx, ry] of blobs) {
    x0 = Math.min(x0, Math.floor(cx - rx - 1)); y0 = Math.min(y0, Math.floor(cy - ry - 1));
    x1 = Math.max(x1, Math.ceil(cx + rx + 1)); y1 = Math.max(y1, Math.ceil(cy + ry + 1));
  }
  y1 = Math.min(y1, cut - 1);
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const m = new Uint8Array(w * h);
  for (const [cx, cy, rx, ry] of blobs) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (x + x0 - cx) / (rx + 0.25), dy = (y + y0 - cy) / (ry + 0.25);
      if (dx * dx + dy * dy <= 1) m[y * w + x] = 1;
    }
  }
  const inM = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x] === 1;
  const sp = new Sprite(w, h);
  for (let i = 0; i < w * h; i++) if (m[i]) sp.px[i] = ramp[2];
  const rnd = rng(seed);
  const clumps = [];
  let row = 0;
  for (let gy = 2; gy < h; gy += Math.round(grid * 0.75), row++) {
    for (let gx = (row % 2) * (grid >> 1); gx < w; gx += grid) {
      const cx = gx + (rnd() - 0.5) * grid * 0.5, cy = gy + (rnd() - 0.5) * grid * 0.35;
      if (!inM(Math.round(cx), Math.round(cy))) continue;
      clumps.push([cx, cy, r0 + rnd() * (r1 - r0)]);
    }
  }
  clumps.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  for (const [cx, cy, r] of clumps) {
    const S = 0.55 * (cx / w) + 0.95 * (cy / h) - 0.62;           // > 0: Schattenseite (unten rechts)
    for (let y = Math.floor(cy - r - 2); y <= Math.ceil(cy + r + 2); y++) {
      for (let x = Math.floor(cx - r - 2); x <= Math.ceil(cx + r + 2); x++) {
        if (!inM(x, y)) continue;
        const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
        const dir = (dx * 0.55 + dy * 0.83) / Math.max(d, 0.001);
        if (d <= r) {
          const l = -(dx * 0.55 + dy * 0.83) / r;
          let t = l > 0.5 ? 3 : 2;
          if (S > 0.28) t -= 1;
          sp.px[y * w + x] = ramp[clamp(t, 1, 3)];
        } else if (d <= r + 1.5 && dir > 0.25) {
          sp.px[y * w + x] = ramp[S > 0.28 && tief ? 0 : 1];
        }
      }
    }
  }
  // Rand: unten/rechts Schatten, oben/links Licht (nur Pixel im Grundton)
  const out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!inM(x, y)) continue;
    const c = sp.px[y * w + x];
    if (!inM(x, y + 1) || !inM(x + 1, y)) out.push([x, y, ramp[1]]);
    else if ((!inM(x, y - 1) || !inM(x - 1, y)) && c === ramp[2]) out.push([x, y, ramp[3]]);
  }
  for (const [x, y, c] of out) sp.px[y * w + x] = c;
  // Glanz auf den obersten Büscheln links
  const lit = clumps.filter((c) => c[1] < h * 0.45).sort((a, b) => (a[0] + a[1]) - (b[0] + b[1])).slice(0, glanz);
  for (const [cx, cy, r] of lit) {
    const gx = Math.round(cx - r * 0.45), gy = Math.round(cy - r * 0.55);
    for (const [ax, ay] of [[0, 0], [1, 0], [0, 1]]) if (inM(gx + ax, gy + ay)) sp.px[(gy + ay) * w + gx + ax] = ramp[4];
  }
  return { sp, x0, y0, m, w, h };
}

/** Schneehaube auf allen nach oben offenen Kanten eines lokalen Sprites (2–4 px tief, darunter kühler Saum). */
function schneehaube(sp, seed, { tiefe = 3 } = {}) {
  const rnd = rng(seed);
  const tops = [];
  for (let x = 0; x < sp.w; x++) {
    let d = tiefe + (rnd() < 0.3 ? 1 : 0) - (rnd() < 0.2 ? 1 : 0);
    for (let y = 0; y < sp.h; y++) {
      if (sp.get(x, y) !== null && sp.get(x, y - 1) === null) tops.push([x, y, d]);
    }
  }
  for (const [x, y, d] of tops) {
    for (let k = 0; k < d; k++) if (sp.get(x, y + k) !== null) sp.set(x, y + k, SCHNEE);
    if (sp.get(x, y + d) !== null && sp.get(x, y + d) !== SCHNEE) sp.set(x, y + d, SCHNEE_D);
  }
  return sp;
}

// ---------------------------------------------------------------- Teile
function fernerLaubbaum(s, x, y, f, i) {
  const [hell, dunkel, licht] = f.fern;
  // Stamm (3 logisch breit), Licht links
  const sx = hx(x + 5), sy = hy(y + 20);
  s.rect(sx, sy, 6, GB - sy, FERNSTAMM[1]).rect(sx, sy, 2, GB - sy, FERNSTAMM[2]).rect(sx + 5, sy, 1, GB - sy, FERNSTAMM[0]);
  // Krone: hohe, runde Form (14×22 + Kappe 10×6), flach wie ferne Kulisse: Licht oben links, Schatten unten rechts
  const k = new Sprite(32, 56);
  k.rrect(2, 10, 28, 44, hell, 6).rrect(6, 2, 20, 14, hell, 5);
  if (i % 2) { k.ellipse(3, 30, 3, 5, hell).ellipse(29, 26, 2, 5, hell); }      // leicht gebuchtet
  k.rimShade(hell, dunkel, { dx: 1, dy: 1, depth: i % 2 ? 3 : 2 });
  k.bevel(hell, { light: licht });
  // eine Laubkante quer (Original: dunkler Fleck innen bei jedem zweiten Baum)
  if (i % 2) k.line(9, 34, 14, 37, dunkel).line(15, 37, 22, 35, dunkel);
  else k.line(10, 28, 16, 30, dunkel).line(17, 30, 21, 29, dunkel);
  s.blit(k, hx(x) - 2, hy(y) - 2);
}

function ferneTanne(s, x, y, f) {
  const [hell, dunkel, licht] = f.fern;
  const sx = hx(x + 6), sy = hy(y + 30);
  s.rect(sx, sy, 4, GB - sy, FERNSTAMM[1]).rect(sx, sy, 1, GB - sy, FERNSTAMM[2]).rect(sx + 3, sy, 1, GB - sy, FERNSTAMM[0]);
  const cx = hx(x + 8);
  const t = new Sprite(56, 72);
  const ox = cx - 28, oy = hy(y) - 6;
  for (let k = 4; k >= 0; k--) {
    const tw = 2 * ((k + 1) * 4 + 2), top = hy(y + 4 + k * 6) - oy, half = tw / 2;
    const lx = 28 - half, rx = 28 + half;
    t.poly([[28 - 3, top - 5], [28 + 3, top - 5], [rx, top + 10], [rx - 2, top + 12], [lx + 2, top + 12], [lx, top + 10]], hell);
    // Schatten unter dem Ast und rechts
    t.rect(lx + 3, top + 10, tw - 6, 2, dunkel);
    t.poly([[28 + 2, top - 3], [28 + 3, top - 5], [rx, top + 10], [rx - 2, top + 12], [28 + half / 2, top + 12]], dunkel);
  }
  t.poly([[28 - 1, 0], [28, 0], [28 + 4, 12], [28 - 4, 12]], hell);     // Spitze
  t.rect(28, 2, 2, 9, dunkel);
  t.bevel(hell, { light: licht });
  s.blit(t, ox, oy);
}

function stamm(s, i) {
  const x = NAH[i], top = 92 + (i % 3) * 6, y = 60 + (i % 3) * 6;
  const X = hx(x), Y = hy(top);
  const rnd = rng(100 + i);
  const T = STAMM;
  // Wurzelanlauf: Stamm wird unten breiter
  s.poly([[X, GB - 14], [X + 16, GB - 14], [X + 22, GB], [X - 6, GB]], T[2]);
  s.rect(X, Y, 16, GB - Y, T[2]);
  s.rect(X, Y, 4, GB - Y, T[3]).rect(X + 1, Y, 1, GB - Y - 16, T[4]);
  s.rect(X + 12, Y, 4, GB - Y, T[1]);
  s.poly([[X + 12, GB - 14], [X + 16, GB - 14], [X + 22, GB], [X + 14, GB]], T[1]);
  s.poly([[X, GB - 14], [X + 3, GB - 14], [X - 2, GB], [X - 6, GB]], T[3]);
  // Rindenfurchen
  for (let k = 0; k < 9; k++) {
    const fx = X + 4 + Math.floor(rnd() * 8), fy = Y + 8 + Math.floor(rnd() * (GB - Y - 30)), fl = 6 + Math.floor(rnd() * 10);
    s.rect(fx, fy, 1, fl, T[1]);
    if (rnd() < 0.5) s.rect(fx + 1, fy + 2, 1, fl - 4, T[1]);
  }
  // Astlöcher (wie P(x+3, …) im Original)
  for (const [ax, ay] of [[x + 3, top + 20 + (i % 4) * 9], [x + 4, top + 44]]) {
    const kx = hx(ax), ky = hy(ay);
    s.rect(kx - 1, ky, 4, 3, T[1]).rect(kx, ky + 1, 2, 1, T[0]).set(kx - 1, ky - 1, T[3]).set(kx, ky - 1, T[3]);
  }
  // Wurzeln links und rechts
  s.ellipse(hx(x - 5) + 4, GB - 1, 5, 3, T[1]).ellipse(hx(x - 5) + 3, GB - 2, 3, 1.5, T[2]);
  s.ellipse(hx(x + 9) + 5, GB - 1, 6, 3, T[1]).ellipse(hx(x + 9) + 4, GB - 2, 3, 1.5, T[2]);
  // Schatten der Krone auf dem Stamm
  const sy = hy(y + 36);
  s.replace(T[3], T[2], [X, sy, 16, 8]).replace(T[4], T[2], [X, sy, 16, 8]).replace(T[2], T[1], [X, sy, 16, 6]);
}

function krone(s, i, f) {
  const x = NAH[i], y = 60 + (i % 3) * 6, b = (i % 2) * 4;
  const B = (cx, cy, rx, ry) => [hx(cx), hy(cy), 2 * rx, 2 * ry];
  const blobs = [
    B(x + 4, y + 6, 13, 6.5),
    B(x - 5 - b / 2, y + 15, 10, 8), B(x + 13 + b / 2, y + 15, 10, 8),
    B(x - 8 - b, y + 25, 9.5, 7), B(x + 16 + b, y + 25, 9.5, 7),
    B(x + 4, y + 22, 16 + b, 13), B(x + 4, y + 33, 15 + b, 5),
  ];
  const { sp, x0, y0 } = laubwerk(blobs, f.krone, 7 + i * 31, { r0: 7, r1: 10, grid: 13 });
  if (f.schnee) schneehaube(sp, 50 + i, { tiefe: 3 });
  s.blit(sp, x0, y0);
  // Akzente (Blüten, Früchte, Reif) an den Stellen des Originals
  const a = f.akzent;
  const pts = [[x - 4, y + 12, 0], [x + 12, y + 16, 1], [x - 10, y + 26, 2], [x + 4, y + 30, 0],
    [x + 8, y + 6, 2], [x - 13, y + 21, 1], [x + 18, y + 24, 0], [x - 2, y + 20, 1]];
  for (const [px, py, k] of pts) {
    const X = hx(px), Y = hy(py);
    if (s.get(X, Y) === SCHNEE) continue;
    if (f.bluete) {
      // Frühling: kleine Blüte (vier Blättchen um eine Mitte)
      const mitte = a[k] === P('yellow2') ? P('white') : P('yellow2');
      s.rect(X, Y - 1, 2, 4, a[k]).rect(X - 1, Y, 4, 2, a[k]).rect(X, Y, 2, 2, a[k]).set(X, Y, mitte);
    } else s.rect(X, Y, 2, 2, a[k]);
  }
}

function busch(s, i, f) {
  const x = 4 + i * 29 + (i % 3) * 5;
  if (x > LICHTUNG[0] + 10 && x < LICHTUNG[1] - 30 && i % 2) return;
  const bh = 8 + (i % 3) * 3, bw = 18 + (i % 4) * 4;
  const X = hx(x), Wd = 2 * bw, Hh = 2 * bh;
  const n = Math.max(2, Math.round(bw / 9));
  const blobs = [];
  for (let k = 0; k < n; k++) {
    const cx = X + 6 + (k + 0.5) * ((Wd - 12) / n);
    blobs.push([cx, GB - Hh + 9, (Wd - 12) / n / 2 + 5, Hh - 9 + 4]);
  }
  blobs.push([X + Wd / 2, GB - Hh - 6 + 8, Wd / 2 - 8, 9]);          // Kuppe (x+3 … x+bw-3, 3 höher)
  blobs.push([X + Wd / 2, GB - 6, Wd / 2, 8]);                         // breiter Fuß
  const { sp, x0, y0 } = laubwerk(blobs, f.busch, 900 + i * 17, { r0: 4, r1: 6, grid: 8, glanz: 1, tief: false, cut: GB + 2 });
  if (f.schnee) schneehaube(sp, 700 + i, { tiefe: 2 });
  s.blit(sp, x0, y0);
}

function lichtungsGras(s, f) {
  const g = f.gras;
  for (let x = LICHTUNG[0]; x < LICHTUNG[1]; x += 9) {
    const X = hx(x);
    s.rect(X, GB - 6, 2, 6, g.h).rect(X + 1, GB - 7, 1, 1, g.h).set(X + 1, GB - 6, g.m);
    s.rect(X - 2, GB - 3, 1, 3, g.m).rect(X + 3, GB - 4, 1, 4, g.m);
    s.rect(X + 4, GB - 4, 2, 4, g.d).set(X + 5, GB - 5, g.d);
  }
}

function waldboden(s, f, rnd) {
  const g = f.gras, [mD, mM, mH] = f.moos, [wD, wM, wH] = f.weg;
  // Grundflächen (Zeilen wie im Original: grasH 190, Moos 191–192, Gras, Weg 198–202, wegD 203, Gras, grasD 208–215)
  s.rect(0, GB, W, H - GB, g.m);
  s.rect(0, GB, W, 2, g.h);
  s.rect(0, hy(BODEN + 1), W, 4, mM);
  s.rect(0, hy(BODEN + 8), W, 10, wM);
  s.rect(0, hy(BODEN + 13), W, 2, wD);
  s.rect(0, hy(BODEN + 18), W, H - hy(BODEN + 18), g.d);
  s.dither(0, hy(BODEN + 18) - 2, W, 2, g.d, { only: g.m });
  // Moos: weiche Polster mit Licht oben, darunter dunkle Fuge
  for (let x = 0; x < W; x += 6 + Math.floor(rnd() * 6)) {
    const w = 4 + Math.floor(rnd() * 6);
    s.rect(x, hy(BODEN + 1), w, 1, mH);
    s.rect(x + 1, hy(BODEN + 1) + 3, w - 1, 1, mD);
  }
  // Grashalme in der Wiese (sparsam), heller oben, dunkler unten
  for (let x = 3; x < W; x += 7 + Math.floor(rnd() * 9)) {
    const y = hy(BODEN + 3) + Math.floor(rnd() * 5);
    s.rect(x, y, 1, 2, g.h).set(x + 1, y + 1, g.d);
  }
  for (let x = 5; x < W; x += 9 + Math.floor(rnd() * 10)) {
    const y = hy(BODEN + 14) + 2 + Math.floor(rnd() * 3);
    s.rect(x, y, 1, 2, g.d);
  }
  for (let x = 2; x < W; x += 8 + Math.floor(rnd() * 10)) {
    const y = hy(BODEN + 18) + 3 + Math.floor(rnd() * 10);
    s.rect(x, y, 1, 2, g.dd === g.d ? g.m : g.dd).set(x + 1, y - 1, g.m);
  }
  // Weg: Grasbüschel hängen über die obere Kante, Lichtkante unten wie Trittspur, Kiesel
  for (let x = 0; x < W; x += 3 + Math.floor(rnd() * 7)) {
    const w = 2 + Math.floor(rnd() * 4);
    s.rect(x, hy(BODEN + 8), w, 1, g.m);
    if (rnd() < 0.4) s.set(x + 1, hy(BODEN + 8) + 1, g.d);
  }
  s.rect(0, hy(BODEN + 8) + 2, W, 1, wM);
  for (let x = 0; x < W; x += 5 + Math.floor(rnd() * 9)) s.rect(x, hy(BODEN + 13) - 1, 2 + Math.floor(rnd() * 5), 1, wH);
  for (let x = 5; x < BREITE; x += 13) {
    const X = hx(x) + (x % 2), Y = hy(BODEN + 9 + (x % 3));
    s.rect(X, Y, 3, 2, wD).set(X, Y, wH);
  }
  for (let x = 0; x < W; x += 11 + Math.floor(rnd() * 14)) {
    const y = hy(BODEN + 8) + 3 + Math.floor(rnd() * 5);
    s.rect(x, y, 2, 1, wH);
  }
  // untere Wegkante: Gras wächst ein wenig hinein
  for (let x = 0; x < W; x += 4 + Math.floor(rnd() * 8)) s.rect(x, hy(BODEN + 14), 1 + Math.floor(rnd() * 3), 1, g.m);
}

function farn(s, f, i) {
  const x = 14 + i * 61 + (i % 2) * 7, X = hx(x) + 1, F = f.farn;
  // Stiel, dann vier gebogene Wedel mit Fiederchen (Licht oben, Schatten unten)
  const wedel = [
    [[X, GB - 6], [X - 4, GB - 9], [X - 8, GB - 9], [X - 10, GB - 7]],
    [[X + 1, GB - 8], [X + 5, GB - 11], [X + 9, GB - 11], [X + 11, GB - 9]],
    [[X, GB - 2], [X - 3, GB - 4], [X - 6, GB - 4], [X - 7, GB - 2]],
    [[X + 1, GB - 2], [X + 4, GB - 5], [X + 8, GB - 5], [X + 9, GB - 3]],
  ];
  for (const pts of wedel) {
    for (let k = 0; k + 1 < pts.length; k++) {
      const [ax, ay] = pts[k], [bx, by] = pts[k + 1];
      s.line(ax, ay + 1, bx, by + 1, F[1]);
      s.line(ax, ay, bx, by, F[2]);
      s.line(ax, ay - 1, bx, by - 1, F[3]);
    }
    // Fiederchen unter dem Wedel
    const [sx, sy] = pts[0], [ex, ey] = pts[pts.length - 1];
    for (let t = 0.25; t < 1; t += 0.25) {
      const k = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1)));
      const u = t * (pts.length - 1) - k;
      const px = Math.round(pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u), py = Math.round(pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u);
      s.set(px, py + 2, F[1]);
    }
    s.set(ex, ey, F[2]).set(sx, sy, F[2]);
  }
  s.rect(X, GB - 12, 2, 12, F[2]).rect(X, GB - 12, 1, 10, F[3]).set(X + 1, GB - 13, F[3]);
  s.set(X, GB - 13, F[4]);
}

function stein(s, i, f) {
  const x = 60 + i * 139, y = BODEN + 15;
  const cx = hx(x) + 7, cy = hy(y) + 3;
  s.ellipse(cx + 2, cy + 4, 8, 2, f.gras.d);
  s.shadeEllipse(cx, cy, 7, 4, STEIN, { bands: 1.1 });
  s.rect(cx - 6, cy + 3, 12, 1, STEIN[1]);
}

function bodenSaison(s, f) {
  const a = f.akzent;
  if (f.boden === 'schnee') {
    for (let i = 0; i < 14; i++) {
      const X = hx(8 + i * 40), Y = hy(BODEN + 2 + (i % 3) * 5), w = 2 * (9 + (i % 4) * 3);
      s.rrect(X, Y - 1, w, 3, SCHNEE, 1).rect(X + 2, Y + 2, w - 4, 1, SCHNEE_D).set(X + 2, Y - 2, SCHNEE).set(X + 3, Y - 2, SCHNEE);
    }
    // Schneekruste auf der Graskante, mit Lücken
    const rnd = rng(4242);
    for (let x = 0; x < W; x += 2) {
      if (rnd() < 0.18) { x += 4; continue; }
      s.rect(x, GB, 2, 2, SCHNEE);
      if (rnd() < 0.5) s.set(x, GB + 2, SCHNEE_D);
    }
    return;
  }
  for (let i = 0; i < f.n; i++) {
    const x = 6 + ((i * 97) % (BREITE - 12)), y = BODEN + 3 + (i * 5) % 14;
    if (y >= BODEN + 8 && y <= BODEN + 13) continue;          // nicht auf dem Weg
    const X = hx(x), Y = hy(y), c = a[i % 3];
    if (f.boden === 'laub') {
      // gefallenes Blatt: kleine Mandelform mit Mittelrippe
      const dk = darker(c);
      s.rect(X, Y, 4, 2, c).set(X - 1, Y + 1, c).set(X + 4, Y, dk).rect(X + 1, Y + 1, 2, 1, dk);
    } else {
      // Blümchen: vier Blütenblätter um einen gelben (bzw. weißen) Punkt, Stiel darunter
      const mitte = c === P('yellow2') ? P('white') : P('yellow2');
      s.set(X, Y - 1, c).set(X - 1, Y, c).set(X + 1, Y, c).set(X, Y + 1, c).set(X, Y, mitte);
      s.rect(X, Y + 2, 1, 2, f.gras.d);
    }
  }
}

function darker(c) {
  for (const r of Object.values(RAMPS)) { const k = r.indexOf(c); if (k > 0) return r[k - 1]; }
  return c;
}

// ---------------------------------------------------------------- ganzes Bild
function wald(name) {
  const f = SAISON[name];
  const s = new Sprite(W, H);
  const rnd = rng(1234);
  for (let i = 0; i < 16; i++) {
    const x = 2 + i * 36 + (i % 2) * 8, y = 122 + (i % 3) * 6;
    if (i % 3 === 1) ferneTanne(s, x, y, f); else fernerLaubbaum(s, x, y, f, i);
  }
  if (f.schnee) {
    // ferne Bäume mit leichtem Schnee auf den Kanten
    const top = s.crop(0, hy(110), W, GB - hy(110));
    schneehaube(top, 77, { tiefe: 2 });
    s.blit(top, 0, hy(110));
  }
  for (let i = 0; i < NAH.length; i++) stamm(s, i);
  for (let i = 0; i < NAH.length; i++) krone(s, i, f);
  for (let i = 0; i < 20; i++) busch(s, i, f);
  lichtungsGras(s, f);
  waldboden(s, f, rnd);
  for (let i = 0; i < 9; i++) farn(s, f, i);
  for (let i = 0; i < 4; i++) stein(s, i, f);
  bodenSaison(s, f);
  return s;
}

// ---------------------------------------------------------------- bewegte Kleinteile (backdropDyn)
/** Schmetterling: Pivot = Körperpunkt. auf = Flügel oben (Original: 2×(2+auf) Flügel, 1 px Körper). */
function falter(ramp, auf) {
  const s = new Sprite(12, 10);
  const c = ramp[2], d = ramp[1], h = ramp[3];
  for (const flip of [false, true]) {
    const w = new Sprite(12, 10);
    if (auf) {
      w.ellipse(3, 3, 2, 2.5, c).ellipse(3.5, 7, 1.5, 1, d);        // Flügel hochgeklappt: schmal und hoch
      w.set(2, 1, h).set(2, 2, h).set(3, 1, h);
    } else {
      w.ellipse(2.5, 5, 2.5, 1.5, c).ellipse(3.5, 7, 1.5, 1, d);    // Flügel ausgebreitet: breit und flach
      w.set(1, 4, h).set(2, 4, h);
    }
    w.set(3, auf ? 4 : 5, ramp[4]);                                // heller Tupfen auf dem Flügel
    if (flip) w.flipX();
    s.blit(w);
  }
  s.rect(5, 3, 2, 5, P('walnut1')).rect(5, 3, 1, 4, P('walnut2'));  // Körper, Licht links
  s.set(4, 1, P('walnut1')).set(7, 1, P('walnut1')).set(5, 2, P('walnut1')).set(6, 2, P('walnut1'));   // Fühler
  return s;
}

/** Herbstblatt (Original 2×1 + 1 px, kippt alle 0,5 s): Pivot = (x, y). */
function blatt(c, n) {
  const s = new Sprite(8, 6);
  const dk = darker(c);
  // Mandelform mit Mittelrippe, kippt zwischen zwei Lagen
  if (n === 0) s.rect(1, 2, 5, 2, c).rect(2, 1, 3, 1, c).set(6, 2, c).set(0, 4, dk).rect(2, 3, 3, 1, dk).set(1, 3, dk);
  else s.rect(2, 1, 4, 2, c).rect(1, 3, 4, 1, c).rect(3, 0, 2, 1, c).set(6, 0, dk).rect(2, 2, 3, 1, dk).set(5, 1, dk);
  return s;
}

// ---------------------------------------------------------------- Blätter schreiben
const dir = artDir(import.meta.url);
const vorschau = process.argv.includes('--vorschau');
const sheets = [];

const haupt = new SheetBuilder('ort-wald');
haupt.add('ort.wald', wald('sommer'), { logical: [BREITE, MAX_H] });
for (const [farbe, ramp] of [['gelb', RAMPS.yellow], ['rosa', RAMPS.pink]]) {
  for (let n = 0; n < 2; n++) haupt.add(`ort.wald.falter.${farbe}.${n}`, falter(ramp, n), { tag: `ort.wald.falter.${farbe}`, duration: 200, pivot: { x: 6, y: 6 } });
}
for (const [farbe, c] of [['orange', P('orange2')], ['rot', P('red2')], ['gelb', P('yellow2')]]) {
  for (let n = 0; n < 2; n++) haupt.add(`ort.wald.blatt.${farbe}.${n}`, blatt(c, n), { tag: `ort.wald.blatt.${farbe}`, duration: 500, pivot: { x: 2, y: 4 } });
}
sheets.push(haupt);
for (const sz of ['fruehling', 'herbst', 'winter']) {
  const sh = new SheetBuilder(`ort-wald-${sz}`);
  sh.add(`ort.wald.${sz}`, wald(sz), { logical: [BREITE, MAX_H] });
  sheets.push(sh);
}
for (const sh of sheets) {
  sh.write(dir);
  if (vorschau) sh.preview(undefined, { scale: 1, cols: 1, night: true });
}
