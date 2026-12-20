// Hintergrund des Ortes 'stadt' in HD (plan/04 §7): 2 · 780 × 528 HD-px, Himmel durchsichtig (L.sky = true).
// Start: node src/packs/43-stadt/art-src/ort-stadt.mjs [--vorschau]
//
// Lage: Das Bild deckt den Hintergrund-Cache des Kerns ab (42-render.js: L.width × PS.MAX_H, oben TOP = 48
// logische px über y = 0). HD-Pixel (hx, hy) liegt auf logisch (hx / 2, hy / 2 − 48). Boden FLOOR = 190 → hy 476.
// Gezeichnet wird es wie heute der Cache: obere linke Ecke auf (0, −48), also Pivot unten links (0, 528) auf (0, 216).
//
// Bestand (Frame-Name → Herkunft in 20-ort.js):
//   ort.stadt            ← backdrop(): ferneHaeuser() (13 ferne Häuser, Fensterreihen), strasse() (Bürgersteig mit
//                          Fugen, Bordstein, Straße mit Mittelstreifen, Wiese am Platz rechts in Themenfarbe gras →
//                          RAMPS.grass = KEY.gras, wird vom Kern umgefärbt), haus() × 4 (laden, baecker, praxis, wache:
//                          Außenwand mit Umriss, Ziegel der Wache, Tapete punkte/fliesen/streifen/ziegel, Deckenschatten,
//                          Boden, Innenkanten, Markise, Bild-Schild ohne Text: Apfelkorb, Brezel, Herz mit Pflaster, Helm),
//                          einrichtung() (Gläserbrett im Laden, Brotkörbe in der Bäckerei, Bildertafel mit Tieren und
//                          Pflanze in der Praxis, Obergeschoss-Kante mit Stangenloch, drei Helme, Jacken, Stiefel,
//                          Schlauchrolle, Torrahmen und vier Obergeschoss-Fenster der Wache), haltestelle() (Schild mit
//                          Bus hinter der Bank), Schornstein der Bäckerei.
//   ort.stadt.fenster    ← neu, Teil für die Nacht (plan/04 §7 „beleuchtete Fenster einer Stadtkulisse“): nur die
//                          sichtbaren Fensterscheiben der fernen Häuser und der Wache, warm erleuchtet, sonst durchsichtig.
//                          Gleiche Größe und Lage wie ort.stadt (Anker-Slice Pivot (0, 528)). Gedacht für den Render-Hook
//                          'stadt:licht' (z 75, nach dem Nacht-Schleier): bei dl < 0,6 mit alpha (1 − dl) zeichnen.
// Bleibt Code (kein Frame): backdropDyn (Rauch aus dem Schornstein), night() (Abdunkeln, warmes Licht in den Läden),
//   Render-Hook 'stadt:licht' (Laternen, Glut, Blaulicht), Himmel. Objekte (Regale, Ofen, Bank, Laternen, Baum …)
//   zeichnet das Objektblatt 'stadt' – nicht hier.
import { Sprite, RAMPS, PAL, resolve, mix, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

// ---------------------------------------------------------------- Geometrie (wie 20-ort.js)
const WIDTH = 780, FLOOR = 190, TOP = 48, MAX_H = 264;
const HW = 2 * WIDTH, HH = 2 * MAX_H;
const X = (x) => 2 * x;                 // logisch → HD (waagerecht)
const Y = (y) => 2 * (y + TOP);         // logisch → HD (senkrecht)
const HF = Y(FLOOR);                    // 476: Bodenlinie

// Rampen aus Palettentönen [Umriss, Schatten, Grund, Licht, Glanz]
const RP = (...names) => names.map(resolve);
const SHOPS = [
  { id: 'laden', x0: 48, x1: 200, top: 96, ceil: 126,
    fas: RP('sand0', 'sand2', 'sand3', 'sand4', 'cream3'),
    tap: { base: 'sand4', pat: 'sand3', dot: 'pink4', shade: 'cream1', soft: 'cream2' }, muster: 'punkte',
    mark: RAMPS.red, mark2: RAMPS.cream, boden: RAMPS.wood, leiste: RAMPS.wood },
  { id: 'baecker', x0: 208, x1: 360, top: 96, ceil: 126,
    fas: RP('coral0', 'coral3', 'coral4', 'cream3', 'cream4'),
    tap: { base: 'cream2', pat: 'orange4', hi: 'cream3', shade: 'cream1', soft: 'stone4' }, muster: 'fliesen',
    mark: RAMPS.yellow, mark2: RAMPS.walnut, boden: RP('stone1', 'slabDark', 'slab', 'stone4', 'cream3'), leiste: RAMPS.wood },
  { id: 'praxis', x0: 368, x1: 508, top: 96, ceil: 126,
    fas: RAMPS.porcelain,
    tap: { base: 'tile', pat: 'tileDark', acc: 'teal4', shade: 'tileDark', soft: 'porcelain2' }, muster: 'streifen',
    mark: RAMPS.teal, mark2: RAMPS.cream, boden: RP('teal1', 'tileDark', 'tile', 'cream3', 'porcelain4'), leiste: RAMPS.teal },
  { id: 'wache', x0: 516, x1: 656, top: 80, ceil: 114,
    fas: RP('red0', 'red1', 'coral1', 'coral2', 'coral3'),
    tap: { base: 'stone4', pat: 'cream1', hi: 'cream3', shade: 'stone3', soft: 'cream1' }, muster: 'ziegel',
    mark: RAMPS.red, mark2: RAMPS.cream, boden: RP('stone1', 'stone2', 'slabDark', 'slab', 'stone4'), leiste: RAMPS.stone },
];
const inner = (sh) => ({ x0: sh.x0 + 4, x1: sh.x1 - 4, y0: sh.ceil, y1: FLOOR });

// Ferne Häuser: drei leise Pastelltöne ohne Umriss [Schatten, Grund, Licht, Fenster]
const FERN = [
  { dark: 'porcelain1', base: 'lavender3', light: 'lavender4', win: 'lavender4' },
  { dark: 'cream1', base: 'cream2', light: 'cream3', win: 'glass3' },
  { dark: 'porcelain1', base: 'porcelain2', light: 'cream3', win: 'lavender4' },
];

// Kleiner, fester Zufall (wiederholbar)
function rnd(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- ferne Häuser

/** Zeichnet die fernen Häuser; liefert die Fensterflächen (HD) für das Nachtbild. */
function ferneHaeuser(s) {
  const wins = [];
  for (let i = 0; i < 13; i++) {
    const x = i * 62 - 10, hgt = 46 + ((i * 37) % 30), w = 50;
    const F = FERN[i % 3];
    const hx = X(x), hy = Y(FLOOR - hgt - 40), hw = 2 * w, hh = HF - hy;
    // Aufbau oben (Treppenhaus) zuerst, dann der Körper
    const tx = X(x + 8), ty = Y(FLOOR - hgt - 46), tw = 2 * (w - 16);
    s.rect(tx, ty, tw, 12, F.base).rect(tx, ty, tw, 1, F.light).rect(tx, ty, 1, 12, F.light).rect(tx + tw - 2, ty + 1, 2, 11, F.dark);
    s.rect(hx, hy, hw, hh, F.base);
    s.rect(hx, hy, hw, 2, F.light).rect(hx, hy, 1, hh, F.light);          // Dachkante, Lichtkante links
    s.rect(hx + 1, hy + 3, hw - 3, 1, F.dark);                             // Schatten unter der Attika
    s.rect(hx + hw - 2, hy + 2, 2, hh - 2, F.dark);                        // Schattenseite rechts
    // Fensterreihen: oberste wie heute, darunter weitere (sichtbar an den Rändern und in den Lücken)
    for (let wy = FLOOR - hgt - 32, r = 0; wy + 6 <= FLOOR - 12; wy += 22, r++) {
      for (let k = 0; k < 3; k++) {
        const wx = X(x + 8 + k * 14), wyy = Y(wy);
        s.rect(wx, wyy, 12, 12, F.win);
        s.rect(wx, wyy, 12, 1, F.dark).rect(wx, wyy, 1, 12, F.dark);          // Laibung oben/links im Schatten
        s.rect(wx + 6, wyy + 1, 1, 11, F.base).rect(wx + 1, wyy + 6, 11, 1, F.base); // Fensterkreuz
        s.rect(wx - 1, wyy + 12, 14, 1, F.light);                            // Fensterbank
        wins.push({ x: wx, y: wyy, w: 12, h: 12, seed: i * 31 + r * 7 + k, mull: F.base });
      }
    }
  }
  return wins;
}

// ---------------------------------------------------------------- Straße, Bürgersteig, Wiese

function strasse(s) {
  // Bürgersteig: 12 HD-Zeilen Platten, Fugen alle 24 logische px
  s.rect(0, HF, HW, 12, 'slab');
  s.rect(0, HF, HW, 1, 'stone4').rect(0, HF + 1, HW, 1, 'cream2');
  s.rect(0, HF + 11, HW, 1, 'slabDark');
  for (let x = 6; x < WIDTH; x += 24) {
    s.rect(X(x), HF + 1, 1, 10, 'slabDark').rect(X(x) + 1, HF + 1, 1, 10, 'stone4');
  }
  // kleine Steinchen in den Platten (sparsam, fest)
  const r = rnd(7);
  for (let i = 0; i < 60; i++) {
    const px = Math.floor(r() * HW), py = HF + 3 + Math.floor(r() * 7);
    if (s.get(px, py) === resolve('slab')) s.set(px, py, r() < 0.5 ? 'stone3' : 'stone4');
  }
  // Bordstein (2 logisch = 4 HD)
  s.rect(0, HF + 12, HW, 4, 'stone2');
  s.rect(0, HF + 12, HW, 1, 'stone3').rect(0, HF + 15, HW, 1, 'stone1');
  for (let x = 30; x < WIDTH; x += 40) s.rect(X(x), HF + 13, 1, 2, 'stone1');
  // Straße bis unten
  const ry = HF + 16;
  s.rect(0, ry, HW, HH - ry, 'steel3');
  s.rect(0, ry, HW, 1, 'steel2');
  s.dither(0, ry + 1, HW, 1, 'steel2');                  // Übergang Rinne → Belag (1 Zeile)
  // Mittelstreifen
  for (let x = 20; x < WIDTH; x += 40) {
    const dx = X(x), dy = Y(FLOOR + 16);
    s.rect(dx, dy, 32, 4, 'cream3').rect(dx + 1, dy, 30, 1, 'cream4').rect(dx, dy + 3, 32, 1, 'porcelain2');
  }
  // Belag: ein paar Krümel, Gullys an der Rinne
  const q = rnd(11);
  for (let i = 0; i < 36; i++) {
    const px = Math.floor(q() * (HW - 2)), py = ry + 4 + Math.floor(q() * (HH - ry - 6));
    if (s.get(px, py) !== resolve('steel3') || s.get(px + 1, py) !== resolve('steel3')) continue;
    s.rect(px, py, 2, 1, 'porcelain2');
  }
  for (const gx of [118, 452, 704]) {
    const x0 = X(gx), y0 = ry + 2;
    s.rect(x0, y0, 16, 5, 'steel1').rect(x0, y0, 16, 1, 'steel0');
    for (let k = 2; k < 15; k += 3) s.rect(x0 + k, y0 + 1, 1, 3, 'steel2');
    s.rect(x0, y0 + 5, 16, 1, 'steel2');
  }
}

/** Wiese am Platz rechts (Themenfarbe gras: nur Töne aus RAMPS.grass, damit der Kern sie umfärben kann). */
function wiese(s) {
  const G = RAMPS.grass;
  const x0 = X(658), y0 = Y(FLOOR - 2);
  s.rect(x0, y0, HW - x0, 16, G[2]);
  s.rect(x0, y0, HW - x0, 1, G[3]).rect(x0, y0 + 1, HW - x0, 1, G[3]);
  s.rect(x0, y0 + 14, HW - x0, 2, G[1]);
  s.rect(x0, y0 + 1, 1, 15, G[1]);                                     // Kante links (Rasenkante zum Gehweg)
  s.set(x0, y0, null);
  // Halme über der Kante (heute alle 7 px), in HD als kleine Büschel
  const r = rnd(5);
  for (let x = 660; x < WIDTH; x += 7) {
    const bx = X(x) + Math.floor(r() * 3);
    s.set(bx, y0 - 1, G[1]).set(bx, y0 - 2, G[1]).set(bx + 1, y0 - 1, G[3]);
    if (r() < 0.5) s.set(bx - 2, y0 - 1, G[3]);
  }
  // Hell-Dunkel-Tupfer im Rasen
  for (let i = 0; i < 70; i++) {
    const px = x0 + 2 + Math.floor(r() * (HW - x0 - 4)), py = y0 + 3 + Math.floor(r() * 10);
    s.set(px, py, r() < 0.5 ? G[1] : G[3]);
  }
  // ein paar Gänseblümchen (Blüte cream, Mitte gelb)
  for (const fx of [664, 702, 716, 760, 772]) {
    const px = X(fx) + 1, py = y0 + 5 + (fx % 3) * 2;
    s.set(px, py - 1, 'cream3').set(px - 1, py, 'cream3').set(px + 1, py, 'cream3').set(px, py + 1, 'cream3').set(px, py, 'yellow2');
  }
}

// ---------------------------------------------------------------- Häuser

function tapete(s, sh, b) {
  const T = sh.tap;
  const bx = X(b.x0), by = Y(b.y0), bw = X(b.x1) - bx, bh = Y(b.y1) - by;
  s.rect(bx, by, bw, bh, T.base);
  if (sh.muster === 'punkte') {
    // kleine Blümchen auf den Plätzen der alten Punkte
    for (let y = b.y0 + 6; y < b.y1 - 8; y += 10) {
      for (let x = b.x0 + 4 + (Math.floor(y / 10) % 2) * 6; x < b.x1 - 2; x += 12) {
        const cx = X(x) + 1, cy = Y(y) + 1;
        s.set(cx, cy - 1, T.pat).set(cx - 1, cy, T.pat).set(cx + 1, cy, T.pat).set(cx, cy + 1, T.pat).set(cx, cy, T.dot);
      }
    }
  } else if (sh.muster === 'fliesen') {
    // oben Putz mit feinen Linien, ab y0+24 Fliesen 16×16 mit Fugen und Lichtkante
    for (let y = b.y0 + 8; y < b.y0 + 24; y += 8) s.rect(bx, Y(y), bw, 1, T.pat);
    const ty = Y(b.y0 + 24), tb = Y(b.y1 - 4);
    s.rect(bx, ty - 2, bw, 2, T.pat).rect(bx, ty - 3, bw, 1, T.hi);           // Abschlussleiste der Fliesen
    for (let y = ty; y < tb; y += 16) {
      s.rect(bx, y, bw, 1, T.pat);
      for (let x = X(b.x0 + 8); x < bx + bw; x += 16) s.rect(x, y, 1, Math.min(16, tb - y), T.pat);
      for (let x = bx; x < bx + bw; x += 16) {
        const fx = x === bx ? x : x + 1;
        s.rect(fx, y + 1, Math.min(14, bx + bw - fx), 1, T.hi);           // Lichtkante je Fliese
        s.set(fx + 1, y + 3, T.hi);
      }
    }
  } else if (sh.muster === 'streifen') {
    for (let x = b.x0 + 4; x < b.x1; x += 8) {
      const sx = X(x);
      s.rect(sx, by, Math.min(6, bx + bw - sx), bh, T.pat);
      if (sx + 2 < bx + bw) s.rect(sx + 2, by, 1, bh, T.acc);
    }
  } else {
    // Wache: waagerechte Bretter (alle 6 logisch) mit Fuge und Lichtkante darunter
    for (let y = b.y0 + 6; y < b.y1 - 4; y += 6) s.rect(bx, Y(y), bw, 1, T.pat).rect(bx, Y(y) + 1, bw, 1, T.hi);
  }
  // Deckenschatten (2 Zeilen, dann 1 Zeile Übergang) und Schatten der linken Wand
  s.rect(bx, by, bw, 3, T.shade).dither(bx, by + 3, bw, 2, T.shade, { phase: 1 });
  s.rect(bx, by, 2, bh, T.soft).dither(bx + 2, by, 2, bh, T.soft);
}

function boden(s, sh, b) {
  const Bd = sh.boden, L = sh.leiste;
  const bx = X(b.x0), bw = X(b.x1) - bx, fy = Y(FLOOR - 3);
  // Fußleiste über dem Boden
  s.rect(bx, fy - 3, bw, 3, L[2]).rect(bx, fy - 3, bw, 1, L[3]);
  // Boden 6 HD-Zeilen: Lichtkante, Dielen/Platten mit Fugen, Schattenzeile
  s.rect(bx, fy, bw, 6, Bd[2]);
  s.rect(bx, fy, bw, 1, Bd[4]).rect(bx, fy + 1, bw, 1, Bd[3]);
  s.rect(bx, fy + 5, bw, 1, Bd[1]);
  const step = sh.id === 'laden' ? 18 : 12;
  for (let x = bx + 6; x < bx + bw; x += step) s.rect(x, fy + 2, 1, 3, Bd[1]);
}

/** Markise: oben angesetzt, schräge Lichtfläche, senkrechte Blende, Zacken unten (12 HD-Zeilen). */
function markise(s, sh) {
  const my = sh.ceil - 6;
  const ax0 = X(sh.x0 + 2), ax1 = X(sh.x1 - 2), ay = Y(my);
  const M = sh.mark, M2 = sh.mark2;
  for (let x = ax0; x < ax1; x++) {
    const k = Math.floor((x - ax0) / 4), loc = (x - ax0) % 4, R = k % 2 ? M2 : M;
    s.set(x, ay, M[0]);
    for (let y = 1; y <= 5; y++) s.set(x, ay + y, R[3]);
    s.set(x, ay + 6, R[4]);
    for (let y = 7; y <= 9; y++) s.set(x, ay + y, R[2]);
    s.set(x, ay + 10, R[loc === 3 ? 1 : 2]);
    if (loc === 1 || loc === 2) s.set(x, ay + 11, R[1]);
    else s.set(x, ay + 11, M[0]);
    if (loc === 1 || loc === 2) s.set(x, ay + 12, M[0]);
  }
  // Enden der Markise
  s.rect(ax0, ay, 1, 11, M[0]).rect(ax1 - 1, ay, 1, 11, M[0]);
  s.set(ax0 + 1, ay + 1, M[4]);
}

/** Bild-Schild (kein Text) mittig auf der Fassade: 17×13 logisch → 34×26 HD, Bild 22×18 HD. */
function schild(s, sh) {
  const w = sh.x1 - sh.x0;
  const sx = X(sh.x0 + (w >> 1) - 8), sy = Y(sh.top + 4);
  const Cr = RAMPS.cream;
  // Schlagschatten rechts unten, nur auf der Fassade
  const fas = new Set(sh.fas);
  const shade = (x, y) => { if (fas.has(s.get(x, y))) s.set(x, y, sh.fas[1]); };
  for (let x = sx + 2; x < sx + 35; x++) shade(x, sy + 26);
  for (let y = sy + 2; y < sy + 26; y++) shade(sx + 34, y);
  s.rrect(sx, sy, 34, 26, 'inkSoft', 2);
  s.rrect(sx + 1, sy + 1, 32, 24, Cr[3], 1);
  s.rect(sx + 2, sy + 23, 30, 1, Cr[1]).rect(sx + 31, sy + 2, 1, 22, Cr[1]);
  s.rect(sx + 2, sy + 1, 29, 1, Cr[4]);
  // farbiger Zierrahmen in der Markisenfarbe
  const fr = sh.mark[2];
  s.rect(sx + 3, sy + 3, 28, 1, fr).rect(sx + 3, sy + 22, 28, 1, fr).rect(sx + 3, sy + 3, 1, 20, fr).rect(sx + 30, sy + 3, 1, 20, fr);
  const pic = new Sprite(22, 18);
  BILDER[sh.id](pic);
  s.blit(pic, sx + 6, sy + 5 - 1);
}

const BILDER = {
  // Apfel im Korb
  laden(p) {
    const Rd = RAMPS.red, Wd = RAMPS.wood, Gr = RAMPS.green;
    p.part((q) => {
      q.circle(11, 7, 4.6, Rd[2]);
      q.set(11, 2, Rd[2]);
      q.shadeEllipse(11, 7, 4.6, 4.6, Rd, { bands: 1.1 });
      q.set(9, 5, Rd[4]).set(9, 4, Rd[4]).set(10, 4, Rd[4]);
    }, Rd);
    p.part((q) => q.rect(11, 0, 1, 3, 'walnut2'), null);
    p.part((q) => q.rect(12, 1, 3, 2, Gr[2]).set(14, 1, Gr[3]).set(12, 2, Gr[1]), null);
    p.part((q) => {
      q.rect(3, 11, 16, 6, Wd[2]);
      q.rect(3, 11, 16, 1, Wd[3]);
      for (let x = 4; x < 19; x += 3) q.rect(x, 12, 1, 5, Wd[1]);
      q.rect(3, 14, 16, 1, Wd[1]);
      q.rect(4, 16, 14, 1, Wd[1]);
    }, Wd);
  },
  // Brezel mit Salz
  baecker(p) {
    const Wd = RAMPS.wood;
    p.part((q) => {
      q.ellipse(6.5, 7.5, 5, 5.5, Wd[2]).ellipse(15.5, 7.5, 5, 5.5, Wd[2]);
      q.ellipse(6.5, 7.5, 2.4, 2.8, null).ellipse(15.5, 7.5, 2.4, 2.8, null);
      q.rect(9, 10, 4, 3, null);
      q.thickLine(8, 9, 14, 15, 1, Wd[2]).thickLine(14, 9, 8, 15, 1, Wd[2]);
      q.rect(10, 1, 2, 2, null);
      q.shadeShape(Wd[2], Wd, { depth: 1, highlight: 1 });
      for (const [x, y] of [[4, 3], [8, 2], [14, 2], [18, 4], [2, 8], [20, 9], [11, 12]]) q.set(x, y, 'cream3');
    }, Wd);
  },
  // Herz mit Pflaster
  praxis(p) {
    const Pk = RAMPS.pink, Sd = RAMPS.sand;
    p.part((q) => {
      q.circle(7, 6, 4.4, Pk[2]).circle(15, 6, 4.4, Pk[2]);
      q.poly([[2.6, 7.5], [19.4, 7.5], [11, 17]], Pk[2]);
      q.shadeShape(Pk[2], Pk, { depth: 2, highlight: 1 });
      q.set(5, 4, Pk[4]).set(6, 3, Pk[4]).set(4, 5, Pk[4]);
    }, Pk);
    p.part((q) => {
      q.thickLine(6, 12, 15, 5, 1.6, Sd[3]);
      q.rect(9, 8, 3, 2, Sd[4]);
      q.set(8, 10, Sd[2]).set(12, 7, Sd[2]).set(10, 11, Sd[2]).set(13, 9, Sd[2]);
    }, RAMPS.sand[1]);
  },
  // Feuerwehrhelm mit gelbem Abzeichen
  wache(p) {
    const Rd = RAMPS.red, Gd = RAMPS.gold;
    p.part((q) => {
      q.ellipse(11, 11, 8, 8, Rd[2]);
      q.rect(0, 11, 22, 8, null);
      q.shadeEllipse(11, 11, 8, 8, Rd, { bands: 1.1 });
      q.rect(0, 11, 22, 7, null);
      q.rect(10, 3, 2, 8, Rd[3]);                                   // Kamm
    }, Rd);
    p.part((q) => q.rect(1, 12, 20, 2, Rd[1]).rect(1, 12, 19, 1, Rd[2]), Rd);   // Krempe
    p.part((q) => q.rect(8, 6, 3, 4, Gd[2]).set(8, 6, Gd[4]).set(10, 9, Gd[1]), null); // Abzeichen
  },
};

function haus(s, sh) {
  const b = inner(sh);
  const F = sh.fas;
  const hx0 = X(sh.x0), hx1 = X(sh.x1), hy0 = Y(sh.top);
  // Umriss und Fassade
  s.rect(hx0 - 1, hy0 - 1, hx1 - hx0 + 2, HF - hy0 + 1, 'ink');
  s.rect(hx0, hy0, hx1 - hx0, HF - hy0, F[2]);
  if (sh.muster === 'ziegel') {
    // Ziegel 16×6 HD im Verband, Fugen dunkler, Oberkante je Ziegel heller
    for (let y = hy0 + 4, row = 0; y < Y(sh.ceil); y += 6, row++) {
      s.rect(hx0, y, hx1 - hx0, 1, F[1]);
      for (let x = hx0 + (row % 2 ? 8 : 0); x < hx1; x += 16) {
        s.rect(x, y + 1, 1, 5, F[1]);
        s.rect(x + 1, y + 1, Math.min(14, hx1 - x - 1), 1, F[3]);
      }
    }
  }
  // Gesims oben: Lichtkante, Leiste, Schattenfuge
  s.rect(hx0, hy0, hx1 - hx0, 1, F[4]).rect(hx0, hy0 + 1, hx1 - hx0, 2, F[3]).rect(hx0, hy0 + 3, hx1 - hx0, 1, F[2]);
  s.rect(hx0, hy0 + 4, hx1 - hx0, 1, F[1]);
  // Lichtkante links, Schattenkante rechts
  s.rect(hx0, hy0 + 5, 1, HF - hy0 - 5, F[3]);
  s.rect(hx1 - 2, hy0 + 5, 2, HF - hy0 - 5, F[1]);
  // Sockel unten an den Seitenwänden
  for (const sx of [hx0, X(b.x1) + 1]) {
    s.rect(sx, HF - 8, 7, 8, 'stone2').rect(sx, HF - 8, 7, 1, 'stone3').rect(sx, HF - 1, 7, 1, 'stone1');
  }
  // Innenraum
  tapete(s, sh, b);
  boden(s, sh, b);
  // Innenkanten (Wanddicke)
  s.rect(X(b.x0) - 1, Y(b.y0), 1, HF - Y(b.y0), 'inkSoft');
  s.rect(X(b.x1), Y(b.y0), 1, HF - Y(b.y0), 'inkSoft');
  s.rect(X(b.x0) - 2, Y(b.y0), 1, HF - Y(b.y0) - 8, F[1]);                // Laibung links im Schatten
  markise(s, sh);
}

// ---------------------------------------------------------------- Einrichtung (fest im Hintergrund)

function einrichtung(s) {
  const Wd = RAMPS.wood, Wn = RAMPS.walnut;

  // Laden: Wandbrett mit Bonbongläsern
  {
    const y = Y(146);
    s.part((p) => {
      p.rect(X(130), y, 60, 4, Wn[2]).rect(X(130), y, 60, 1, Wn[3]).rect(X(130), y + 3, 60, 1, Wn[1]);
      for (const bx of [X(132), X(157)]) p.rect(bx, y + 4, 2, 4, Wn[1]).rect(bx + 2, y + 4, 1, 2, Wn[1]);
    }, Wn);
    for (let i = 0; i < 4; i++) {
      const jx = X(132 + i * 7), jy = Y(139);
      const inside = i % 2 ? RAMPS.pink : RAMPS.glass;
      s.part((p) => {
        p.rect(jx, jy + 2, 10, 12, 'glass3');
        p.rect(jx + 1, jy + 6, 8, 8, inside[3]);
        for (let k = 0; k < 4; k++) p.set(jx + 2 + ((k * 5) % 7), jy + 8 + (k % 3) * 2, k % 2 ? 'yellow3' : inside[2]);
        p.rect(jx + 1, jy + 3, 1, 8, 'glass4').set(jx + 8, jy + 4, 'glass4');
        p.rect(jx, jy, 10, 3, 'red2').rect(jx, jy, 10, 1, 'red3').rect(jx, jy + 2, 10, 1, 'red1');
      }, 'glass0');
    }
  }

  // Bäckerei: Brett mit Brotkörben
  {
    const y = Y(150);
    s.part((p) => {
      p.rect(X(300), y, 88, 4, Wn[2]).rect(X(300), y, 88, 1, Wn[3]).rect(X(300), y + 3, 88, 1, Wn[1]);
      for (const bx of [X(303), X(340)]) p.rect(bx, y + 4, 2, 4, Wn[1]).rect(bx + 2, y + 4, 1, 2, Wn[1]);
    }, Wn);
    for (let i = 0; i < 4; i++) {
      const kx = X(302 + i * 11), ky = Y(145);
      s.part((p) => {
        // Brot (Laib oder Brötchen) im Korb
        p.ellipse(kx + 8, ky + 3, 6, 3, Wd[3]);
        p.shadeEllipse(kx + 8, ky + 3, 6, 3, RAMPS.wood, { bands: 1.2 });
        p.set(kx + 5, ky + 2, Wd[4]).set(kx + 7, ky + 1, Wd[4]);
        if (i % 2) p.line(kx + 6, ky + 2, kx + 7, ky + 4, Wd[1]).line(kx + 9, ky + 2, kx + 10, ky + 4, Wd[1]);
        // Korb
        p.rect(kx + 1, ky + 4, 14, 6, 'birch2');
        p.rect(kx + 1, ky + 4, 14, 1, 'birch3');
        for (let x = kx + 2; x < kx + 15; x += 3) p.rect(x, ky + 5, 1, 5, 'birch1');
        p.rect(kx + 1, ky + 7, 14, 1, 'birch1');
        p.rect(kx + 2, ky + 10, 12, 1, 'birch1');
      }, RAMPS.birch);
    }
  }

  // Praxis: Bildertafel (Tiere statt Buchstaben) und Pflanze
  {
    const tx = X(462), ty = Y(136);
    s.part((p) => {
      p.box(tx, ty, 44, 52, RAMPS.porcelain, { r: 1 });
      p.rect(tx + 2, ty + 2, 40, 1, 'porcelain4');
    }, null);
    s.rect(tx + 19, ty - 3, 6, 3, 'steel2').set(tx + 21, ty - 4, 'steel1').set(tx + 22, ty - 4, 'steel1');  // Aufhänger
    const T = new Sprite(44, 52);
    // Reihe 1 (groß): Katze (orange), Schwein (rosa)
    tierKopf(T, 10, 10, 6, RAMPS.orange, 'katze');
    tierKopf(T, 32, 10, 6, RAMPS.pink, 'schwein');
    // Reihe 2 (mittel): Hund (braun), Küken (gelb)
    tierKopf(T, 13, 25, 4, RAMPS.walnut, 'hund');
    tierKopf(T, 29, 25, 4, RAMPS.yellow, 'kueken');
    // Reihe 3 (klein): Fisch (blau), Frosch (grün)
    tierKopf(T, 15, 37, 3, RAMPS.blue, 'fisch');
    tierKopf(T, 28, 37, 3, RAMPS.green, 'frosch');
    // Zeigestab-Linie unter den Reihen (statt Buchstaben)
    T.rect(8, 45, 28, 1, 'porcelain1');
    s.blit(T, tx, ty);
    // Pflanze im Topf
    const px = X(486), py = Y(176);
    s.part((p) => {
      p.poly([[px, py], [px + 16, py], [px + 14, py + 22], [px + 2, py + 22]], 'brick3');
      p.shadeShape(resolve('brick3'), RAMPS.brick, { depth: 1, highlight: 1 });
      p.rect(px - 1, py, 18, 3, 'brick2').rect(px - 1, py, 18, 1, 'brick4');
    }, RAMPS.brick);
    s.part((p) => {
      const G = RAMPS.green;
      p.ellipse(px + 8, py - 7, 9, 7, G[2]);
      p.ellipse(px + 3, py - 4, 4, 3, G[2]).ellipse(px + 14, py - 3, 4, 3, G[2]);
      p.ellipse(px + 8, py - 14, 5, 4, G[2]);
      p.shadeShape(G[2], G, { depth: 2, highlight: 1 });
      for (const [lx, ly] of [[4, -9], [9, -15], [12, -7], [6, -4], [15, -5]]) p.set(px + lx, py + ly, G[4]).set(px + lx + 1, py + ly, G[3]);
      p.line(px + 8, py - 10, px + 8, py - 1, G[1]).line(px + 5, py - 6, px + 3, py - 4, G[1]);
    }, RAMPS.green);
  }

  // Feuerwache: Obergeschoss-Kante mit Loch für die Stange
  {
    const y = Y(114);
    s.rect(X(520), y, X(652) - X(520), 8, 'slabDark');
    s.rect(X(520), y, X(652) - X(520), 1, 'slab').rect(X(520), y + 1, X(652) - X(520), 1, 'stone4');
    s.rect(X(520), y + 7, X(652) - X(520), 1, 'stone1');
    for (let x = X(520) + 20; x < X(652); x += 32) s.rect(x, y + 2, 1, 5, 'stone2');
    // Loch (529..537) mit Rand
    s.rect(X(529), y, 16, 8, 'stone1').rect(X(529) + 1, y + 1, 14, 7, 'charcoal3').rect(X(529) + 1, y + 1, 14, 1, 'stone0');
    s.rect(X(529) - 1, y, 1, 8, 'stone3').rect(X(529) + 16, y, 1, 8, 'stone2');
    // Schatten der Kante auf der Wand darunter
    s.dither(X(520), y + 8, X(652) - X(520), 2, 'stone3', { only: 'stone4' });
  }
  // Helme an Haken, Jacken mit Leuchtstreifen, Stiefel
  for (let i = 0; i < 3; i++) {
    const hx = X(548 + i * 12), hy = Y(132), jy = Y(139);
    // Haken (Wandhaken unter dem Helm, hält die Jacke)
    s.part((p) => p.rect(hx + 6, hy + 8, 4, 6, 'steel2').rect(hx + 6, hy + 8, 1, 6, 'steel3'), RAMPS.steel);
    // Jacke: Schultern, Ärmel an den Seiten, Leuchtstreifen
    s.part((p) => {
      p.poly([[hx + 3, jy], [hx + 13, jy], [hx + 16, jy + 3], [hx + 16, jy + 20], [hx + 13, jy + 20], [hx + 13, jy + 24],
        [hx + 3, jy + 24], [hx + 3, jy + 20], [hx, jy + 20], [hx, jy + 3]], 'yellow1');
      p.shadeShape(resolve('yellow1'), RAMPS.yellow, { depth: 1, highlight: 1 });
      p.rect(hx + 3, jy + 4, 1, 16, 'yellow0').rect(hx + 12, jy + 4, 1, 16, 'yellow0');   // Ärmelnähte
      p.rect(hx + 8, jy + 3, 1, 21, 'yellow0');                                         // Reißverschluss
      p.rect(hx + 6, jy, 2, 3, 'yellow0').rect(hx + 9, jy, 2, 3, 'yellow0');            // Kragen
      p.rect(hx, Y(146), 16, 2, 'lamp2').rect(hx, Y(146) + 2, 16, 1, 'lamp1');         // Leuchtstreifen
      p.rect(hx + 3, jy + 20, 10, 1, 'lamp2');
      p.rect(hx, jy + 18, 3, 2, 'lamp2').rect(hx + 13, jy + 18, 3, 2, 'lamp2');          // Bündchen
    }, RAMPS.yellow);
    // Helm: Kuppel mit Kamm, Krempe, hinten Nackenschutz, goldenes Abzeichen vorn
    s.part((p) => {
      p.ellipse(hx + 8, hy + 7, 7.5, 8, 'red2');
      p.rect(hx - 2, hy + 7, 22, 10, null);
      p.shadeEllipse(hx + 8, hy + 7, 7.5, 8, RAMPS.red, { bands: 1.1 });
      p.rect(hx - 2, hy + 7, 22, 10, null);
      p.rect(hx - 2, hy + 6, 21, 2, 'red1').rect(hx - 2, hy + 6, 20, 1, 'red2');          // Krempe
      p.rect(hx + 12, hy + 8, 6, 2, 'red1');                                            // Nackenschutz
      p.rect(hx + 7, hy - 1, 2, 7, 'red3').set(hx + 7, hy - 1, 'red4');                  // Kamm
      p.rect(hx + 2, hy + 2, 3, 3, 'gold2').set(hx + 2, hy + 2, 'gold4').set(hx + 4, hy + 4, 'gold1');
    }, RAMPS.red);
    // Stiefelpaar: Schaft, Spitze nach rechts, Leuchtband
    for (const bx of [hx + 1, hx + 8]) {
      s.part((p) => {
        const by = Y(184);
        p.rect(bx, by, 5, 9, 'charcoal2');
        p.rect(bx, by + 8, 7, 4, 'charcoal2').set(bx + 6, by + 8, null);
        p.rect(bx, by, 5, 1, 'charcoal3').rect(bx, by + 1, 1, 10, 'charcoal3');
        p.rect(bx, by + 4, 5, 1, 'lamp2');
        p.rect(bx, by + 11, 7, 1, 'charcoal1');
      }, RAMPS.charcoal);
    }
  }
  // Schlauchrolle an der Wand: Trommel mit aufgewickeltem Schlauch, Kurbel, Strahlrohr hängt herab
  {
    const cx = X(572), cy = Y(167);
    s.part((p) => p.rect(cx - 3, cy - 15, 6, 30, 'steel2').rect(cx - 3, cy - 15, 6, 1, 'steel3'), RAMPS.steel);  // Wandhalter
    s.part((p) => {
      p.circle(cx, cy, 13, 'red1');
      p.circle(cx, cy, 11.5, 'red2');
      for (const r of [9.5, 6.5]) for (let a = 0; a < 96; a++) {
        const t = (a / 96) * Math.PI * 2;
        p.set(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), 'red1');
      }
      for (const r of [10.5, 8, 5.2]) for (let a = 0; a < 24; a++) {   // Glanz oben links auf jeder Wicklung
        const t = Math.PI + (a / 24) * (Math.PI / 2);
        p.set(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), 'red3');
      }
      p.circle(cx, cy, 3.5, 'steel2');
      p.set(cx - 1, cy - 2, 'steel3').set(cx - 2, cy - 1, 'steel3');
    }, RAMPS.red);
    s.part((p) => p.thickLine(cx + 1, cy, cx + 6, cy - 6, 0.6, 'steel1').rect(cx + 6, cy - 8, 3, 3, 'walnut2'), RAMPS.steel); // Kurbel
    s.part((p) => {
      p.rect(cx + 9, cy + 6, 3, 12, 'red2').rect(cx + 9, cy + 6, 1, 12, 'red3');
      p.rect(cx + 8, cy + 18, 5, 3, 'gold2').rect(cx + 9, cy + 21, 3, 3, 'steel2').set(cx + 8, cy + 18, 'gold4');
    }, RAMPS.red);
  }
  // Torrahmen (rote Pfosten) der Fahrzeughalle
  for (const px of [588, 650]) {
    s.part((p) => {
      p.rect(X(px), Y(118), 4, Y(190) - Y(118), 'red1');
      p.rect(X(px), Y(118), 1, Y(190) - Y(118), 'red2');
      p.rect(X(px) + 3, Y(118), 1, Y(190) - Y(118), 'red0');
    }, null);
  }
  // Obergeschoss-Fenster der Wache (für das Nachtbild gemerkt)
  const wins = [];
  for (let i = 0; i < 4; i++) {
    const wx = X(530 + i * 32), wy = Y(90);
    s.part((p) => {
      p.rect(wx, wy, 28, 24, 'cream3');
      p.rect(wx, wy, 28, 1, 'cream4').rect(wx + 27, wy, 1, 24, 'cream1').rect(wx, wy + 23, 28, 1, 'cream1');
      p.rect(wx + 2, wy + 2, 24, 20, 'glass2');
      p.rect(wx + 2, wy + 2, 24, 2, 'glass1').rect(wx + 2, wy + 2, 2, 20, 'glass1');
      p.rect(wx + 13, wy + 2, 2, 20, 'cream3').rect(wx + 2, wy + 11, 24, 2, 'cream3');
      p.line(wx + 17, wy + 18, wx + 22, wy + 13, 'glass3').line(wx + 6, wy + 9, wx + 9, wy + 6, 'glass3');
      p.set(wx + 23, wy + 5, 'glass4');
      p.rect(wx - 2, wy + 24, 32, 2, 'stone3').rect(wx - 2, wy + 25, 32, 1, 'stone2');   // Fensterbank
    }, 'inkSoft');
    wins.push({ x: wx + 2, y: wy + 2, w: 24, h: 20, mullX: wx + 13, mullY: wy + 11, wache: true, seed: 101 + i });
  }
  return wins;
}

/** Kleines Tierköpfchen für die Bildertafel (r = Kopfradius). */
function tierKopf(T, cx, cy, r, ramp, art) {
  T.part((p) => {
    if (art === 'katze') {
      p.poly([[cx - r, cy - 1], [cx - r + 1, cy - r - 3], [cx - 1, cy - r + 1]], ramp[2]);
      p.poly([[cx + r, cy - 1], [cx + r - 1, cy - r - 3], [cx + 1, cy - r + 1]], ramp[2]);
    }
    if (art === 'schwein') p.rect(cx - r + 1, cy - r, 3, 3, ramp[2]).rect(cx + r - 3, cy - r, 3, 3, ramp[2]);
    if (art === 'hund') p.rect(cx - r - 1, cy - 2, 2, 5, ramp[1]).rect(cx + r, cy - 2, 2, 5, ramp[1]);
    if (art === 'fisch') p.poly([[cx + r - 1, cy], [cx + r + 3, cy - 3], [cx + r + 3, cy + 3]], ramp[2]);
    if (art === 'frosch') p.circle(cx - 2, cy - r + 1, 1.6, ramp[2]).circle(cx + 2, cy - r + 1, 1.6, ramp[2]);
    p.ellipse(cx, cy, art === 'fisch' ? r + 1 : r, r, ramp[2]);
    p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });
  }, ramp);
  // Gesicht: Augen mit Glanz (ab mittlerer Größe), Nase/Schnabel
  if (r >= 4) {
    T.set(cx - 2, cy - 1, 'eye').set(cx + 2, cy - 1, 'eye');
    if (r >= 6) T.set(cx - 2, cy - 2, 'eye').set(cx + 2, cy - 2, 'eye').set(cx - 2, cy - 2, 'eyeHi').set(cx + 2, cy - 2, 'eyeHi');
  } else if (art === 'fisch') T.set(cx - 1, cy - 1, 'eye');
  else T.set(cx - 1, cy - 1, 'eye').set(cx + 1, cy - 1, 'eye');
  if (art === 'schwein') T.rect(cx - 1, cy + 1, 3, 2, 'pink1');
  if (art === 'katze') T.set(cx, cy + 1, 'pink1').set(cx - 4, cy + 1, 'cheek').set(cx + 4, cy + 1, 'cheek');
  if (art === 'hund') T.set(cx, cy + 1, 'walnut0');
  if (art === 'kueken') T.set(cx, cy + 1, 'orange2').set(cx + 1, cy + 1, 'orange2');
}

// ---------------------------------------------------------------- Haltestelle, Schornstein

function haltestelle(s) {
  // Pfosten mit Fußplatte
  s.part((p) => {
    p.rect(X(19), Y(136), 4, HF - Y(136), 'steel2');
    p.rect(X(19), Y(136), 1, HF - Y(136), 'steel3').rect(X(19) + 3, Y(136), 1, HF - Y(136), 'steel1');
    p.rect(X(19) - 3, HF - 3, 10, 3, 'steel2').rect(X(19) - 3, HF - 3, 10, 1, 'steel3');
  }, RAMPS.steel);
  // Schild mit Bus
  const sx = X(13), sy = Y(126);
  s.part((p) => {
    p.rrect(sx, sy, 28, 24, 'yellow2', 2);
    p.shadeShape(resolve('yellow2'), RAMPS.yellow, { depth: 1, highlight: 1 });
    p.set(sx + 3, sy + 1, 'yellow4');
  }, RAMPS.yellow);
  s.part((p) => {
    const bx = sx + 5, by = sy + 5;
    p.rrect(bx, by, 18, 11, 'green2', 2);
    p.rect(bx + 1, by + 1, 16, 1, 'green3');
    p.rect(bx + 1, by + 8, 16, 2, 'green1');
    p.rect(bx + 2, by + 3, 4, 4, 'glass2').rect(bx + 7, by + 3, 4, 4, 'glass2').rect(bx + 12, by + 3, 4, 4, 'glass2');
    p.set(bx + 2, by + 3, 'glass4').set(bx + 7, by + 3, 'glass4').set(bx + 12, by + 3, 'glass4');
    p.rect(bx + 16, by + 7, 1, 1, 'lamp2');
  }, RAMPS.green);
  s.part((p) => {
    for (const wx of [sx + 9, sx + 18]) p.circle(wx, sy + 16, 2, 'charcoal2').set(wx, sy + 16, 'steel3');
  }, RAMPS.charcoal);
}

function schornstein(s) {
  const x = X(330), y = Y(82);
  s.part((p) => {
    p.rect(x + 1, y + 4, 14, 26, 'slabDark');
    for (let yy = y + 8, r = 0; yy < y + 30; yy += 5, r++) {
      p.rect(x + 1, yy, 14, 1, 'stone2');
      for (let xx = x + 1 + (r % 2 ? 4 : 0); xx < x + 15; xx += 8) p.rect(xx, yy + 1, 1, 4, 'stone2');
    }
    p.rect(x + 1, y + 4, 1, 26, 'slab').rect(x + 13, y + 4, 2, 26, 'stone2');
    p.rect(x, y, 16, 4, 'stone3').rect(x, y, 16, 1, 'stone4').rect(x, y + 3, 16, 1, 'stone2');
    p.rect(x + 3, y, 10, 1, 'charcoal3');
  }, RAMPS.stone);
}

// ---------------------------------------------------------------- Zusammenbau

function bild() {
  const back = new Sprite(HW, HH);                 // Ferne (hinten)
  const fernWins = ferneHaeuser(back);
  const front = new Sprite(HW, HH);                // alles davor: deckt die Ferne ab (Maske fürs Nachtbild)
  strasse(front);
  wiese(front);
  schornstein(front);                              // vor den Häusern: das Gesims deckt seinen Fuß ab
  for (const sh of SHOPS) haus(front, sh);
  const wacheWins = einrichtung(front);
  for (const sh of SHOPS) schild(front, sh);       // nach den Fenstern der Wache (heute 1 px Überlappung)
  haltestelle(front);
  const s = back.clone().blit(front);
  return { s, fernWins, front, wacheWins };
}

/** Nachtteil: warm erleuchtete Scheiben, nur wo die Scheibe im fertigen Bild sichtbar ist. */
function fenster({ fernWins, front, wacheWins }) {
  const n = new Sprite(HW, HH);
  const L = RAMPS.lamp;
  for (const w of fernWins) {
    const r = rnd(w.seed + 3);
    if (r() < 0.38) continue;                          // nicht jedes Fenster brennt
    for (let y = w.y + 1; y < w.y + w.h; y++) for (let x = w.x + 1; x < w.x + w.w; x++) {
      if (front.get(x, y) !== null) continue;             // verdeckt (Laden, Straße davor)
      const mull = x === w.x + 6 || y === w.y + 6;
      n.set(x, y, mull ? L[1] : (y === w.y + 1 || x === w.x + 1 ? L[3] : L[2]));
    }
  }
  for (const w of wacheWins) {
    for (let y = w.y; y < w.y + w.h; y++) for (let x = w.x; x < w.x + w.w; x++) {
      if (x === w.mullX || x === w.mullX + 1 || y === w.mullY || y === w.mullY + 1) continue;  // Kreuz bleibt
      n.set(x, y, y < w.y + 2 || x < w.x + 2 ? L[3] : (y > w.y + w.h - 4 ? L[1] : L[2]));
    }
    // Vorhang-Ecken links und rechts (rosa), gemütlich
    const Pk = RAMPS.pink;
    for (let y = w.y; y < w.y + w.h; y++) {
      const d = Math.max(0, 4 - Math.floor((y - w.y) / 4));
      for (let k = 0; k < d; k++) { n.set(w.x + k, y, k === d - 1 ? Pk[1] : Pk[2]); n.set(w.x + w.w - 1 - k, y, k === d - 1 ? Pk[1] : Pk[2]); }
    }
  }
  return n;
}

// ---------------------------------------------------------------- Prüfen und schreiben

const KEYISH = /^(skin|hair)/;
function pruefeFarben(name, sp) {
  const allowed = new Map();
  for (const [k, v] of Object.entries(PAL)) if (!allowed.has(v)) allowed.set(v, k);
  const forbidden = new Set();
  for (const [k, r] of Object.entries(RAMPS)) if (KEYISH.test(k) || ['roof', 'soil', 'sky', 'leaf'].includes(k)) r.forEach((c) => forbidden.add(c));
  // erlaubte Ausnahmen: Töne, die auch in freien Rampen stehen (z. B. ink = hairBlack2)
  for (const [k, r] of Object.entries(RAMPS)) if (!(KEYISH.test(k) || ['roof', 'soil', 'sky', 'leaf'].includes(k))) r.forEach((c) => forbidden.delete(c));
  for (const v of Object.values(PAL)) if (!Object.values(RAMPS).some((r) => r.includes(v))) forbidden.delete(v);
  for (const k of ['ink', 'inkSoft', 'white', 'slab', 'slabDark', 'tile', 'tileDark', 'stone', 'glass', 'lightWarm']) forbidden.delete(PAL[k]);
  const bad = [], key = [];
  for (const c of sp.colours()) {
    if (c.length !== 7) bad.push(c + ' (Alpha)');
    else if (!allowed.has(c)) bad.push(c);
    else if (forbidden.has(c)) key.push(c + '=' + allowed.get(c));
  }
  // Gras-Töne nur auf der Wiese (Themenfläche)
  const grass = new Set(RAMPS.grass);
  let stray = 0;
  for (let y = 0; y < sp.h; y++) for (let x = 0; x < sp.w; x++) {
    const c = sp.get(x, y);
    if (c && grass.has(c) && !(x >= X(658) && y >= Y(FLOOR - 4) && y < Y(FLOOR + 6))) stray++;
  }
  console.log(`${name}: ${sp.colours().length} Farben` + (bad.length ? `, FREMD: ${bad.join(' ')}` : '') +
    (key.length ? `, Schlüssel/Themen-Töne: ${key.join(' ')}` : '') + (stray ? `, Gras-Töne außerhalb der Wiese: ${stray}` : ''));
  return !bad.length;
}

const parts = bild();
const nacht = fenster(parts);
let ok = pruefeFarben('ort.stadt', parts.s);
ok = pruefeFarben('ort.stadt.fenster', nacht) && ok;
if (!ok) process.exitCode = 1;

const sheet = new SheetBuilder('ort-stadt');
sheet.add('ort.stadt', parts.s, { logical: [WIDTH, MAX_H] });
sheet.add('ort.stadt.fenster', nacht, { logical: [WIDTH, MAX_H], pivot: { x: 0, y: HH } });
sheet.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) {
  // Vorschau mit Himmel (Tag) und Nacht wie 20-ort.js night() + Fenster, ganz und in Ausschnitten (nicht nach art/)
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const sky = (night) => {
    const k = new Sprite(HW, HH);
    for (let y = 0; y < HH; y++) k.rect(0, y, HW, 1, night ? mix('#141838', '#323a74', y / HH) : mix('#8fd3ff', '#d4f1ff', Math.min(1, y / 460)));
    return k;
  };
  const day = sky(false).blit(parts.s);
  const nightImg = sky(true).blit(parts.s);
  const D = 0.45 * 0.9;
  const shopIn = SHOPS.map(inner);
  for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
    const lx = x / 2, ly = y / 2 - TOP;
    const p = nightImg.get(x, y);
    const ins = shopIn.find((b) => lx >= b.x0 && lx < b.x1 && ly >= b.y0 && ly <= FLOOR);
    nightImg.px[y * HW + x] = ins ? mix(mix(p, '#141838', 0.9 * 0.16), '#ffe9a8', 0.9 * 0.14) : mix(p, '#141838', D);
  }
  nightImg.blit(nacht);
  day.toPNG(join(dir, 'ort-stadt-tag.png'));
  nightImg.toPNG(join(dir, 'ort-stadt-nacht.png'));
  const crops = [[0, 140, 420, 388], [400, 140, 420, 388], [720, 140, 420, 388], [1020, 120, 540, 408]];
  crops.forEach(([x, y, w, h], i) => day.crop(x, y, w, h).toPNG(join(dir, `ort-stadt-tag-${i}.png`), 2));
  crops.forEach(([x, y, w, h], i) => nightImg.crop(x, y, w, h).toPNG(join(dir, `ort-stadt-nacht-${i}.png`), 2));
  console.log('Vorschau:', dir);
}
