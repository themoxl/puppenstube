// Kulisse des Orts 'ausflug' (Hügel & Teich) in HD: 1080×528 HD-px = 2 × (540 × 264 logisch).
// Start: node src/packs/23-ausflug/art-src/ort-ausflug.mjs [--vorschau]
//
// Bestand (Frame-Name → Herkunft im Code, src/packs/23-ausflug/00-pack.js):
//   ort.ausflug            Sommer: backdrop() (ferne Hügel FERNE/FERNE2, ferne Bäume BAUM_F/STAMM_F, Ufer-Erde
//                          ERDE_D) + backdropDyn() statisch (Boden: Gras C.grass, Erde C.soil, dunkle Kante
//                          grasDunkel; Hügel aus HUEGEL-Bändern mit Lichtkante grasHell; 7 Büschel; 10 Blumen)
//   ort.ausflug.fruehling  wie Sommer, Gras GRAS_FR (heller), 7 Blumen; ferne Bäume mit Blüten (neu, leise)
//   ort.ausflug.herbst     Gras GRAS_HE (olivgolden), 9 Blätter LAUB am Hügel; ferne Bäume herbstlich (neu, leise)
//   ort.ausflug.winter     backdrop() mit FERNE_W/FERNE2_W/BAUM_W, backdropDyn() mit SCHNEE/SCHNEE_D/C.white
// Nicht im Bild (bleibt Code bzw. gehört zum Objektblatt 'ausflug'):
//   backdropDyn: Schnee-Glitzern (P, < 1 Hz) → Code (P2). Render-Hooks natur (Falter, fallendes Laub) und
//   leuchten (Laternenschein, Glühwürmchen) → Code. Teich, Steg, Seerosen, Hang-Spuren, Heimweg → Typen.
//   Nacht: kein eigenes Bild (nichts leuchtet in der Kulisse), Abdunkeln macht der Kern.
// Geometrie = Code: BREITE 540, BODEN 190, UFER 430, Hügel HANG_X 104 / HANG_W 116 / HANG_H 64 (Kurve glatt()),
// TOP 48 (Bildzeile 0 = logisch y −48). Himmel bleibt durchsichtig (L.sky). Hinweis für den Einbau:
// Welche Fassung gilt, entscheidet jz(S) ('sommer' → ort.ausflug, sonst ort.ausflug.<jz>).
import { Sprite, RAMPS, C } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const BREITE = 540, BODEN = 190, UFER = 430, TOP = 48;
const HANG_X = 104, HANG_W = 116, HANG_H = 64;
const W = 2 * BREITE, H = 2 * 264;
const X = (x) => Math.round(2 * x);                // logisch → HD-Spalte
const Y = (y) => Math.round(2 * (y + TOP));        // logisch → HD-Zeile
const GROUND = Y(BODEN);                           // 476: Oberkante Boden
const SHORE = X(UFER);                             // 860: hier beginnt das Wasser (Typ teich)

// ------------------------------------------------------------------ Geometrie wie im Code
const glatt = (t) => t * t * (3 - 2 * t);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Hügel-Oberkante je x (logisch, stetig): Rücken links, Gipfel 104..110, Hang nach rechts
function hillTop(x) {
  if (x >= HANG_X && x <= HANG_X + HANG_W) {
    const t = clamp((x - HANG_X - 6) / (HANG_W - 10), 0, 1);
    return BODEN - HANG_H + 2 + (HANG_H - 2) * glatt(t);
  }
  if (x >= 26 && x < HANG_X) return BODEN - HANG_H + 2 + (HANG_H - 2) * glatt((HANG_X - x) / (HANG_X - 26));
  return BODEN;
}
// HUEGEL_Y wie im Code (gerundet, für die Lage von Büscheln, Blumen und Blättern)
const HANG_DY = [];
for (let dx = 0; dx <= HANG_W; dx++) HANG_DY.push(Math.round(2 + (HANG_H - 2) * glatt(clamp((dx - 6) / (HANG_W - 10), 0, 1))));
const HUEGEL_Y = [];
for (let x = 0; x < 240; x++) {
  let y = BODEN;
  if (x >= HANG_X && x <= HANG_X + HANG_W) y = BODEN - HANG_H + HANG_DY[x - HANG_X];
  else if (x >= 26 && x < HANG_X) y = Math.round(BODEN - HANG_H + 2 + (HANG_H - 2) * glatt((HANG_X - x) / (HANG_X - 26)));
  HUEGEL_Y.push(y);
}
// HD-Oberkante des Hügels je Spalte (Infinity = kein Hügel)
const HILL = [];
for (let c = 0; c < W; c++) {
  const t = hillTop((c + 0.5) / 2);
  HILL.push(t < BODEN - 0.25 ? Math.round(2 * (t + TOP)) : Infinity);
}
const hillSlope = (c) => hillTop((c + 1.5) / 2) - hillTop((c - 0.5) / 2);   // logisch je logischem px

// Ferne Hügel: dieselben Rechtecke wie backdrop(), Umriss als gerundete Hüllkurve
const FERN = {
  hinten: Array.from({ length: 9 }, (_, i) => [150 + i * 8, 150 - i * 2, 220 - i * 16]),
  rechts: Array.from({ length: 6 }, (_, i) => [330 + i * 10, 160 - i * 3, 210 - i * 20]),
  links: Array.from({ length: 5 }, (_, i) => [-20 + i * 8, 162 - i * 3, 120 - i * 16]),
};
function envelope(rects, x) {
  let top = BODEN + 2;
  for (const [rx, ry, rw] of rects) if (x >= rx && x < rx + rw && ry < top) top = ry;
  return top;
}
// geglättet (Dreiecksfenster ±r logische px): Treppen werden zu runden Kuppen
function farTop(rects, c, r = 11) {
  let sum = 0, wsum = 0;
  const x0 = (c + 0.5) / 2;
  for (let d = -r; d <= r; d += 0.5) {
    const w = r + 1 - Math.abs(d);
    sum += envelope(rects, Math.min(BREITE - 0.25, x0 + d)) * w;   // rechts über den Bildrand hinaus weiter
    wsum += w;
  }
  return Math.round(2 * (sum / wsum + TOP));
}

// ------------------------------------------------------------------ Zufall ohne Zufall (fest je Saat)
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------ Farben je Jahreszeit (nur PAL/RAMPS)
const G = RAMPS.grass;                                         // [#2f6a45 #5aa845 #7cc95a #9fdc7a #d2f29a]
const SOIL = RAMPS.soil, STONE = RAMPS.stone;
const SNOW = [RAMPS.porcelain[0], C.tileDark, C.tile, C.white, '#ffffff'];   // SCHNEE ≈ tile, SCHNEE_D ≈ tileDark
const Z = {
  sommer: {
    gras: G, dunkel: C.grassDark,
    hinten: RAMPS.teal[4], vorn: RAMPS.leaf[4], vornLicht: RAMPS.green[4],
    baum: [RAMPS.teal[3], RAMPS.green[3], RAMPS.green[4]],      // Schatten, Grund, Licht
    ufer: [RAMPS.green[4], RAMPS.green[3]],
  },
  fruehling: {
    gras: [G[0], G[2], G[3], G[4], RAMPS.green[4]], dunkel: C.grassDark,
    hinten: RAMPS.teal[4], vorn: RAMPS.leaf[4], vornLicht: RAMPS.green[4],
    baum: [RAMPS.teal[3], RAMPS.green[3], RAMPS.green[4]], bluete: [RAMPS.pink[3], RAMPS.pink[4]],
    ufer: [RAMPS.green[4], RAMPS.green[3]],
  },
  herbst: {
    gras: RAMPS.leaf, dunkel: RAMPS.leaf[1],                     // späte, sattere Wiese; Herbst zeigen die Blätter
    hinten: RAMPS.teal[4], vorn: RAMPS.leaf[4], vornLicht: RAMPS.green[4],
    baum: [RAMPS.teal[3], RAMPS.green[3], RAMPS.green[4]],
    herbstBaum: [[RAMPS.coral[3], RAMPS.orange[3], RAMPS.orange[4]], [RAMPS.sand[2], RAMPS.yellow[3], RAMPS.yellow[4]]],
    ufer: [RAMPS.green[4], RAMPS.green[3]],
  },
  winter: {
    gras: SNOW, dunkel: C.tileDark,
    hinten: RAMPS.glass[3], vorn: C.tileDark, vornLicht: C.tile,
    baum: [RAMPS.porcelain[1], C.tile, C.white],
    ufer: [C.white, C.tile],
  },
};

// ------------------------------------------------------------------ Teile
function fern(s, p) {
  // hintere Kuppe (FERNE), dann rechts und links (FERNE2), unten bis an den Boden (keine Himmelsfuge am Teich)
  const fill = (rects, col, rim) => {
    for (let c = 0; c < W; c++) {
      const t = farTop(rects, c);
      if (t >= Y(BODEN + 2)) continue;
      for (let y = t; y < GROUND + 2; y++) s.set(c, y, col);
      if (rim) {
        const flach = farTop(rects, c - 2) >= t;              // links tiefer oder gleich: Kante im Licht
        s.set(c, t, rim);
        if (flach) s.set(c, t + 1, rim);
      }
    }
  };
  fill(FERN.hinten, p.hinten, null);
  fill(FERN.rechts, p.vorn, p.vornLicht);
  fill(FERN.links, p.vorn, p.vornLicht);
}

// ferner Baum (Pappel): Krone 8×11, Stamm 2×10 logisch wie im Code
function farTree(s, i, p, z) {
  const bx = 250 + i * 46 + (i % 2) * 9, by = 152 + (i % 3) * 4;
  const x0 = X(bx), y0 = Y(by - 2);
  // Stamm
  const sx = X(bx + 3), sy = Y(by + 8);
  for (let y = sy; y < Y(by + 18); y++) {
    s.set(sx, y, z === 'winter' ? C.slab : RAMPS.birch[2]);
    s.set(sx + 1, y, C.slabDark).set(sx + 2, y, C.slabDark).set(sx + 3, y, RAMPS.stone[2]);
  }
  let tone = p.baum;
  if (z === 'herbst' && i !== 2) tone = p.herbstBaum[i % 2];
  const [sh, base, li] = tone;
  // Krone: ovale Pappel, Licht oben links, Schatten unten rechts (ohne Umriss, Kulisse)
  const cx = x0 + 7.5, cy = y0 + 11, rx = 7.6, ry = 11.2;
  for (let y = y0 - 1; y <= y0 + 23; y++) {
    for (let x = x0 - 1; x <= x0 + 16; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy > 1) continue;
      const l = -dx * 0.6 - dy * 0.7, rr = dx * dx + dy * dy;
      s.set(x, y, l > 0.62 && rr > 0.35 ? li : l < -0.5 && rr > 0.45 ? sh : base);
    }
  }
  if (z === 'winter') {                                   // Schneehaube oben
    for (let x = x0 + 3; x < x0 + 13; x++) s.set(x, y0 + 1, C.white);
    for (let x = x0 + 2; x < x0 + 9; x++) s.set(x, y0 + 2, C.white);
  }
  if (z === 'fruehling') {                                // ein paar Blütentupfen
    for (const [dx, dy] of [[4, 5], [10, 8], [6, 12], [11, 15], [3, 17]]) {
      s.set(x0 + dx, y0 + dy, p.bluete[1]).set(x0 + dx + 1, y0 + dy, p.bluete[0]);
    }
  }
}

// ferne Büsche auf den vorderen fernen Hügeln (leise, ohne Umriss), fest verteilt
const BUESCHE = [[352, 182], [372, 178], [418, 176], [466, 180], [500, 174], [522, 179], [18, 178], [52, 182], [-2, 184]];
function farBushes(s, p, z) {
  const [sh, base, li] = z === 'winter' ? [C.tileDark, C.tile, C.white] : [RAMPS.teal[3], RAMPS.green[3], RAMPS.green[4]];
  for (const [bx, by] of BUESCHE) {
    const cx = X(bx), cy = Y(by), rx = 7.5, ry = 5.5;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy > 1 || y > cy + 3) continue;          // unten flach (steht auf dem Hügel)
        const l = -dx * 0.6 - dy * 0.8;
        s.set(x, y, l > 0.55 ? li : l < -0.35 ? sh : base);
      }
    }
  }
}

// gegenüberliegendes Ufer hinter dem Teich (füllt die Zeile über dem Wasser)
function farBank(s, p) {
  for (let c = SHORE - 2; c < W; c++) {
    s.set(c, GROUND - 2, p.ufer[0]);
    for (let y = GROUND - 1; y < GROUND + 2; y++) s.set(c, y, p.ufer[1]);
  }
  // Erde unter dem Wasser (deckt der Teich zu; Rückfall wie im Code: ERDE_D)
  for (let c = SHORE - 4; c < W; c++) for (let y = GROUND + 2; y < H; y++) s.set(c, y, SOIL[1]);
}

function hill(s, p, z) {
  const g = p.gras;
  for (let c = 0; c < W; c++) {
    const t = HILL[c];
    if (t === Infinity) continue;
    const sl = hillSlope(c);
    for (let y = t; y < GROUND + 6; y++) s.set(c, y, g[2]);
    // Lichtkante oben (2 px), an der Sonnenseite (links) ein breites helles Band mit weichem Übergang
    s.set(c, t, g[3]).set(c, t + 1, g[3]);
    const band = sl < -0.08 ? Math.round(4 + 14 * Math.min(1, -sl)) : sl < 0.08 ? 3 : 0;
    for (let k = 0; k < band; k++) s.set(c, t + 2 + k, g[3]);
    // Übergang: 2 Zeilen Schachbrett
    for (let k = 0; k < 2; k++) if ((c + k) % 2 === 0) s.set(c, t + 2 + band + k, g[3]);
    // Schattenseite (rechts, steil): eine Zeile tiefer ein feiner dunkler Saum unter der Lichtkante
    if (sl > 0.35) s.set(c, t + 2, (c % 2 === 0) ? g[3] : g[2]);
  }
  // Gipfel: Glanz oben links
  for (let c = X(95); c < X(108); c++) if (HILL[c] !== Infinity) s.set(c, HILL[c], g[4]);
  for (let c = X(70); c < X(92); c += 1) if (HILL[c] !== Infinity && c % 3 !== 0) s.set(c, HILL[c], g[4]);
  // Halme: kleine Striche im Grasfeld (fest gestreut, nicht auf der Lichtkante)
  const r = rng(23);
  for (let n = 0; n < 46; n++) {
    const c = Math.floor(X(30) + r() * (X(212) - X(30)));
    const t = HILL[c];
    if (t === Infinity) continue;
    const y = Math.floor(t + 10 + r() * Math.max(1, GROUND - t - 12));
    if (y >= GROUND - 2) continue;
    halm(s, c, y, g, z);
  }
}

function halm(s, x, y, g, z) {
  if (z === 'winter') {                                  // kleine Schneewehe
    s.set(x, y, g[3]).set(x + 1, y, g[3]).set(x + 2, y, g[3]);
    s.set(x + 1, y + 1, g[1]).set(x + 2, y + 1, g[1]).set(x + 3, y + 1, g[1]);
    return;
  }
  s.set(x, y, g[1]).set(x + 1, y - 1, g[1]).set(x + 2, y, g[1]);
  s.set(x + 1, y - 2, g[3]);
}

// Büschel wie im Code (7 Stück, grasDunkel): R(x, y, 3, 1) + P(x+1, y-1), in HD mit drei Spitzen
function tufts(s, p, z) {
  for (let i = 0; i < 7; i++) {
    const x = 44 + i * 23, y = HUEGEL_Y[x] + 6 + (i % 3) * 4;
    if (y >= BODEN - 2) continue;
    const c = X(x), r = Y(y);
    if (z === 'winter') {
      for (let k = 0; k < 6; k++) s.set(c + k, r + 1, p.dunkel);
      for (let k = 1; k < 5; k++) s.set(c + k, r, C.white);
      s.set(c + 2, r - 1, C.white).set(c + 3, r - 1, C.white);
      continue;
    }
    const d = p.dunkel, l = p.gras[3];
    s.ascii([
      '..l.l.',
      '.dd.d.',
      'd.dd.d',
      'dddddd',
    ], { d, l }, c, r - 2);
  }
}

// Boden: Gras (oder Schnee) oben, dunkle Kante, Erde mit Steinchen
function ground(s, p, z) {
  const g = p.gras;
  const r = rng(190);
  for (let c = 0; c < SHORE; c++) {
    const imHuegel = HILL[c] !== Infinity;
    if (!imHuegel) s.set(c, GROUND, g[3]);
    for (let y = GROUND + (imHuegel ? 0 : 1); y < GROUND + 6; y++) if (!imHuegel || y >= HILL[c]) s.set(c, y, g[2]);
    s.set(c, GROUND + 6, p.dunkel).set(c, GROUND + 7, p.dunkel);
    // Erde
    for (let y = GROUND + 8; y < H; y++) s.set(c, y, SOIL[2]);
    s.set(c, GROUND + 8, SOIL[1]);
    if ((c * 7) % 5 < 3) s.set(c, GROUND + 9, SOIL[1]);
  }
  // Graswurzeln/Schneekante: unregelmäßige Zacken in die Erde
  for (let c = 0; c < SHORE - 4; c += 3 + Math.floor(r() * 5)) {
    s.set(c, GROUND + 8, p.dunkel);
    if (r() < 0.4) s.set(c + 1, GROUND + 8, p.dunkel);
  }
  // Uferkante: Gras rundet sich ab, die Erde fällt im Schatten zum Wasser ab
  s.set(SHORE - 1, GROUND, null).set(SHORE - 2, GROUND, null).set(SHORE - 1, GROUND + 1, g[3]);
  for (let y = GROUND + 2; y < GROUND + 6; y++) s.set(SHORE - 1, y, g[1]);
  for (let y = GROUND + 8; y < H; y++) {
    s.set(SHORE - 4, y, SOIL[1]).set(SHORE - 3, y, SOIL[1]).set(SHORE - 2, y, SOIL[1]).set(SHORE - 1, y, SOIL[0]);
  }
  // Erdkrümel (hell/dunkel) und Kiesel
  for (let n = 0; n < 90; n++) {
    const c = Math.floor(r() * (SHORE - 10)), y = GROUND + 12 + Math.floor(r() * (H - GROUND - 14));
    const col = r() < 0.55 ? SOIL[3] : SOIL[1];
    s.set(c, y, col).set(c + 1, y, col);
  }
  for (let n = 0; n < 22; n++) {
    const c = 6 + Math.floor(r() * (SHORE - 20)), y = GROUND + 14 + Math.floor(r() * (H - GROUND - 20));
    const w = r() < 0.5 ? 4 : 6;
    pebble(s, c, y, w);
  }
  // kleine Grasbüschel auf der Bodenlinie (nicht im Winter: dort Schneewehen)
  for (let c = 6; c < SHORE - 12; c += 22 + Math.floor(r() * 26)) {
    if (HILL[c] !== Infinity && HILL[c] < GROUND - 4) continue;
    if (z === 'winter') {
      s.set(c, GROUND - 1, C.white).set(c + 1, GROUND - 1, C.white).set(c + 2, GROUND - 1, C.white);
      s.set(c + 1, GROUND - 2, C.white);
    } else {
      s.set(c, GROUND - 1, g[2]).set(c + 1, GROUND - 2, g[2]).set(c + 2, GROUND - 1, g[1]);
      s.set(c + 3, GROUND - 3, g[3]).set(c + 3, GROUND - 2, g[2]).set(c + 3, GROUND - 1, g[2]);
      s.set(c + 4, GROUND - 1, g[1]);
    }
  }
}

function pebble(s, x, y, w) {
  for (let i = 1; i < w - 1; i++) s.set(x + i, y, STONE[3]);
  for (let i = 0; i < w; i++) s.set(x + i, y + 1, STONE[2]);
  for (let i = 1; i < w - 1; i++) s.set(x + i, y + 2, STONE[1]);
  s.set(x + 1, y, STONE[4]);
  for (let i = 1; i < w; i++) s.set(x + i, y + 3, SOIL[1]);       // Schatten in der Erde
}

// Blumen am Hügel wie im Code (Frühling 7, Sommer 10): P(x, y, BLUMEN[i % 4]); P(x, y + 1, grasD)
const BLUMEN = [RAMPS.pink, RAMPS.yellow, RAMPS.lilac, RAMPS.red];
function flowers(s, p, z) {
  const n = z === 'sommer' ? 10 : 7;
  for (let i = 0; i < n; i++) {
    const x = 34 + i * 18 + (i % 2) * 5, y = HUEGEL_Y[x] + 3 + (i % 3) * 3;
    const ramp = BLUMEN[i % 4];
    const cx = X(x) + 1, cy = Y(y);
    // Stiel (1 logischer px = 2 HD-Zeilen) mit Blättchen
    s.set(cx, cy + 2, p.dunkel).set(cx, cy + 3, p.dunkel).set(cx + 1, cy + 3, p.dunkel);
    // Blüte: vier Blätter um die Mitte, Licht oben links
    s.set(cx, cy - 1, ramp[3]).set(cx - 1, cy, ramp[3]).set(cx + 1, cy, ramp[2]).set(cx, cy + 1, ramp[1]);
    s.set(cx, cy, ramp === RAMPS.yellow ? RAMPS.orange[2] : RAMPS.yellow[3]);
  }
}

// Herbstblätter am Hügel wie im Code (9 Stück): R(x, y, 2, 1, LAUB[i % 3])
const LAUB = [RAMPS.red, RAMPS.orange, RAMPS.yellow];
function leaves(s) {
  // die 9 Blätter aus dem Code, dazu fest gestreutes Laub auf Hügel und Wiese (bis zum Ufer)
  const spots = [];
  for (let i = 0; i < 9; i++) {
    const x = 30 + i * 21;
    spots.push([X(x), Y(HUEGEL_Y[x] + 3 + (i % 2) * 4), i]);
  }
  const rnd = rng(9);
  for (let n = 0; n < 44; n++) {
    const c = Math.floor(X(28) + rnd() * (SHORE - 12 - X(28)));
    const t = HILL[c] === Infinity ? GROUND : HILL[c];
    const y = HILL[c] === Infinity ? GROUND + 1 + Math.floor(rnd() * 3) : Math.floor(t + 6 + rnd() * Math.max(1, GROUND - t - 6));
    spots.push([c, y, n + 9]);
  }
  for (const [c, r, i] of spots) {
    const ramp = LAUB[i % 3], leg = { l: ramp[3], m: ramp[2], d: ramp[1] };
    s.ascii(i % 2 ? ['..ml.', 'dmmml', '.dd..'] : ['.lm..', 'lmmmd', '..dd.'], leg, c, r);
  }
  // kleine Laubhäufchen am Fuß des Hügels und an der Bank
  for (const x0 of [X(40), X(196), X(300), X(372)]) {
    for (let k = 0; k < 5; k++) {
      const ramp = LAUB[(k + x0) % 3], leg = { l: ramp[3], m: ramp[2], d: ramp[1] };
      s.ascii(k % 2 ? ['..ml.', 'dmmml', '.dd..'] : ['.lm..', 'lmmmd', '..dd.'], leg, x0 + k * 3 - (k % 2) * 2, GROUND - 1 - (k === 2 ? 2 : k % 2));
    }
  }
}

// ------------------------------------------------------------------ Bild je Jahreszeit
function ort(z) {
  const p = Z[z];
  const s = new Sprite(W, H);
  fern(s, p);
  farBushes(s, p, z);
  for (let i = 0; i < 5; i++) farTree(s, i, p, z);
  farBank(s, p);
  hill(s, p, z);
  ground(s, p, z);
  tufts(s, p, z);
  if (z === 'sommer' || z === 'fruehling') flowers(s, p, z);
  if (z === 'herbst') leaves(s);
  return s;
}

const sheet = new SheetBuilder('ort-ausflug');
sheet.add('ort.ausflug', ort('sommer'), { logical: [BREITE, 264] });
sheet.add('ort.ausflug.fruehling', ort('fruehling'), { logical: [BREITE, 264] });
sheet.add('ort.ausflug.herbst', ort('herbst'), { logical: [BREITE, 264] });
sheet.add('ort.ausflug.winter', ort('winter'), { logical: [BREITE, 264] });
sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 1, cols: 1, night: true });
