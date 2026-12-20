// HD-Hintergrund des Ortes 'grosseltern:omahaus' (plan/04 §7). Start:
//   node src/packs/33-grosseltern/art-src/ort-omahaus.mjs [--vorschau]
// Schreibt art/ort-omahaus.png + .json. --vorschau legt Tag-, Nacht- und Lupenbild nach %TEMP%/puppenstube-pixel/.
//
// Bestand (aus 20-ort.js, Ort-Maße: BREITE 400, BODEN 190, DECKE 126, GIEBEL 70, HL 120, HR 316, TUER 240–244,
// SCHORN 144; Bild = 2·400 × 2·264 = 800 × 528 HD-px, Bildzeile 0 = logisch y −48, Himmel durchsichtig):
//   Frame-Name                     Herkunft
//   ort.grosseltern:omahaus        hintergrund(A, S), statisch: ferne Hügel, Boden mit Gras und Steinchen,
//                                  Gartentor mit Rosenbogen (Hotspot 'tor', x 0–19), Zaun links/rechts mit
//                                  Blumen, Trittsteine, Fundament, Dielenboden, Tapeten Stube (Blumen) und
//                                  Kammer (Punkte) mit Sockelleisten, Außen- und Zwischenwand mit Türsturz,
//                                  Deckenbalken, Fachwerkgiebel mit Ziegelkante, Firstkappe, Rundfenster,
//                                  Schornstein, Fenster Stube (Vorhänge, Blumenkasten) und Kammer, Bild an der Wand.
//   ort.grosseltern:omahaus.fenster.nacht   Nachtglas (Rundfenster, Stube mit Mondsichel, Kammer; Sterne), nur die
//                                  Pixel, die sich vom Tagbild unterscheiden, Pivot oben links = logisch (194, 82);
//                                  20-ort.js legt es in backdropDyn mit 1 − Tageslicht darüber. Kein ganzes .nacht-Bild:
//                                  das Abdunkeln bleibt Code (drawNight, plus Hook tuer_nacht für die Türöffnung).
//   Zwischenwand: Putzpfeiler bis zum Sturz, darunter Holzzarge bis zum Boden und eine Holztür mit Herz.
// Bleibt Code (kein Frame): backdropDyn rauch (Rauch aus dem Schornstein, solange ein Kachelofen glimmt),
//   render-Hook glanz (Nachtschein von Laterne und Ofen), Hotspot, Töne. Alle Dinge (Apfelbaum, Laterne,
//   Kachelofen, Bett …) gehören ins Objektblatt des Packs, nicht hierher.
// Themenflächen: Gras (A.theme 'gras'/'grasDunkel') nur aus RAMPS.grass, Boden ('boden') nur aus RAMPS.soil,
//   Dachkante ('dach', Vorgabe ZIEGEL) nur aus RAMPS.brick, damit der Kern sie später rampenweise umfärben kann.
// Frame-Namen mit Doppelpunkt lässt SheetBuilder (noch) nicht zu: Der Frame wird als 'ort.grosseltern-omahaus'
//   gebaut und beim Schreiben im JSON auf den Plan-Namen 'ort.grosseltern:omahaus' umbenannt.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Sprite, RAMPS, PAL, C, mix } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const LOC = 'grosseltern:omahaus';
const SHEET = 'ort-omahaus';
const TMP_NAME = 'ort.grosseltern-omahaus';

// Maße aus 20-ort.js (logisch)
const BREITE = 400, MAX_H = 264, TOP = 48;
const BODEN = 190, DECKE = 126, GIEBEL = 70;
const HL = 120, HR = 316, TUER = [240, 244];
const SCHORN = 144;
const MID = (HL + HR) / 2;                      // 218

// logisch -> HD (Bildzeile 0 = logisch y −48)
const X = (x) => 2 * x;
const Y = (y) => 2 * (y + TOP);
const W = 2 * BREITE, H = 2 * MAX_H;

// Rampen [Umriss, Schatten, Grund, Licht, Glanz]
const GR = RAMPS.grass, SO = RAMPS.soil, ST = RAMPS.stone, CR = RAMPS.cream, WD = RAMPS.wood, WN = RAMPS.walnut;
const BI = RAMPS.birch, BR = RAMPS.brick, CO = RAMPS.coral, GL = RAMPS.glass, LV = RAMPS.lavender, SA = RAMPS.sand;
const GN = RAMPS.green, NT = RAMPS.night;
const BLUMEN = [RAMPS.red, RAMPS.yellow, RAMPS.pink, RAMPS.lilac, CR];

const ZIMMER = [
  { x0: HL + 4, x1: TUER[0], paper: SA[3], motif: SA[2], heart: 'wood4', shade: SA[2], pattern: 'blumen' },
  { x0: TUER[1], x1: HR - 4, paper: LV[3], motif: LV[2], heart: LV[2], shade: LV[2], pattern: 'punkte' },
];

/** Feste Pseudo-Zufallszahl 0..1 je (x, y) – das Bild bleibt bei jedem Lauf gleich. */
function hash(x, y) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Oberkante: Pixel der Farbe from, über denen (bis depth) etwas anderes liegt, werden to. */
function topRim(s, from, to, depth = 1, area = [0, 0, s.w, s.h]) {
  const f = PAL[from] || from, out = [];
  const [ax, ay, aw, ah] = area;
  for (let y = ay; y < ay + ah; y++) for (let x = ax; x < ax + aw; x++) {
    if (s.get(x, y) !== f) continue;
    for (let d = 1; d <= depth; d++) if (s.get(x, y - d) !== f) { out.push([x, y]); break; }
  }
  for (const [x, y] of out) s.set(x, y, to);
}

// ---------------------------------------------------------------- Landschaft

function huegel(s) {
  const cy = Y(BODEN) + 4;
  // links (heller, HUEGEL) und rechts (etwas kräftiger, HUEGEL2); runde Kuppen statt Stufen
  s.ellipse(X(70), cy, X(96), cy - Y(158), GN[4]);
  s.ellipse(X(334), cy, X(100), cy - Y(154), GR[4]);
  topRim(s, GN[4], CR[3], 1, [0, 0, X(170), Y(BODEN)]);
  topRim(s, GR[4], GN[4], 2, [X(230), 0, W - X(230), Y(BODEN)]);
  // kleine ferne Büsche auf den Kuppen
  const busch = (x, y, r) => s.shadeEllipse(x, y, r + 1, r, [GR[1], GR[2], GR[3], GR[4]], { bands: 1.3 });
  for (const [x, y, r] of [[X(46), Y(161), 4], [X(58), Y(160), 3], [X(338), Y(157), 4], [X(352), Y(156), 3], [X(392), Y(160), 3]]) busch(x, y, r);
}

function boden(s) {
  const y0 = Y(BODEN);                                     // 476
  s.rect(0, y0, W, H - y0, SO[2]);
  // dunkler Saum unter dem Gras, nach unten gedithert
  s.rect(0, y0 + 10, W, 2, SO[1]);
  s.dither(0, y0 + 12, W, 2, SO[1], { only: SO[2] });
  // Krümel im Boden (sparsam)
  for (let y = y0 + 16; y < H - 2; y += 5) for (let x = (y * 7) % 13; x < W; x += 13) {
    const r = hash(x, y);
    if (r < 0.1) s.rect(x, y, 2, 1, SO[3]);
    else if (r < 0.18) s.rect(x, y, 2, 1, SO[1]);
  }
  // Steinchen wie im Original (x % 27 === 2)
  for (let x = 2; x < BREITE; x += 9) {
    if (x % 27 !== 2) continue;
    const px = X(x + 2), py = Y(BODEN + 10 + (x % 7));
    s.rrect(px, py, 6, 4, ST[1], 1);
    s.rect(px + 1, py, 4, 1, ST[2]).set(px + 1, py + 1, ST[3]);
    s.rect(px + 1, py + 4, 5, 1, SO[1]);
  }
  // Grasnarbe (Themenfarben gras/grasDunkel)
  s.rect(0, y0, W, 6, GR[2]);
  s.rect(0, y0 + 6, W, 4, GR[1]);
  for (let x = 0; x < W; x += 2) {
    const r = hash(x, 3);
    if (r < 0.45) s.rect(x, y0 + 10, 2, 1, GR[1]);
    if (r < 0.15) s.set(x, y0 + 11, GR[1]);
    if (hash(x, 5) < 0.3) s.rect(x, y0 + 5, 2, 1, GR[1]);
  }
  for (let x = 0; x < W; x++) if (hash(x, 9) < 0.45) s.set(x, y0, GR[3]);
  // Halme: an den Original-Stellen (alle 9 px), dazu dunkle Nachbarn
  const halm = (x, c, hi) => {
    s.set(x, y0 - 1, c).set(x, y0 - 2, c).set(x, y0 - 3, hi);
    s.set(x - 2, y0 - 1, c).set(x - 2, y0 - 2, hi);
    s.set(x + 2, y0 - 1, hi);
  };
  for (let x = 2; x < BREITE; x += 9) {
    halm(X(x) + 1, GR[2], GR[3]);
    if (x % 4 === 3) halm(X(x + 3), GR[1], GR[2]);
  }
}

function blume(s, cx, cy, ramp) {
  // vierblättrige Blüte (4×4) mit Mitte, Stiel und Blatt
  s.rect(cx, cy + 2, 1, 4, GN[1]).set(cx + 1, cy + 3, GN[2]).set(cx + 2, cy + 3, GN[2]).set(cx - 1, cy + 4, GN[2]);
  s.rect(cx - 1, cy - 2, 2, 1, ramp[3]).rect(cx - 2, cy - 1, 4, 2, ramp[2]).rect(cx - 1, cy + 1, 2, 1, ramp[1]);
  s.set(cx - 2, cy - 1, ramp[3]);
  s.set(cx + 1, cy, ramp[1]);
  s.set(cx, cy - 1, ramp === RAMPS.yellow ? 'orange2' : 'yellow2');
}

function tor(s) {
  const top = Y(169), bot = Y(BODEN);
  // Pfosten (ZAUN_D)
  s.part((p) => {
    for (const px of [X(1), X(17)]) {
      p.rect(px, top, 4, bot - top, CR[1]);
      p.rect(px, top, 1, bot - top, CR[2]);
      p.rect(px + 3, top, 1, bot - top, ST[2]);
      p.rect(px, top, 4, 1, CR[3]);
    }
  }, CR[0]);
  // Rosenbogen aus Holz
  const cx = X(10), cy = Y(170);
  s.part((p) => {
    p.ellipse(cx - 0.5, cy, 19, 13, WD[2]);
    p.ellipse(cx - 0.5, cy, 15, 9, null);
    for (let y = cy + 1; y < cy + 16; y++) p.rect(0, y, 40, 1, null);
    p.shadeShape(WD[2], WD, { depth: 1, highlight: 1 });
  }, WD[0]);
  // Ranke mit Blättern und Rosen
  const onArc = (t, r) => [Math.round(cx - 0.5 - Math.cos(t) * r * 19 / 17), Math.round(cy - Math.sin(t) * r * 13 / 17)];
  s.part((p) => {
    for (let i = 0; i <= 12; i++) {
      const [x, y] = onArc((i / 12) * Math.PI, 17);
      p.rect(x - 1, y - 1, 3, 2, i % 2 ? GN[2] : GN[3]);
      p.set(x + 1, y + 1, GN[1]);
    }
  }, GN[0]);
  // Ranke rankt an den Pfosten herunter (ohne Umriss, zierlich)
  for (const [px, n] of [[X(1), 12], [X(17), 16]]) {
    for (let k = 0; k < n; k++) s.set(px + (k % 6 < 3 ? 1 : 2), top + 2 + k, GN[1]);
    for (let k = 3; k < n; k += 5) s.rect(px + (k % 2 ? 3 : -1), top + 2 + k, 2, 2, GN[2]).set(px + (k % 2 ? 3 : -1), top + 2 + k, GN[3]);
  }
  const rosen = [RAMPS.red, RAMPS.pink];
  for (let i = 0; i < 5; i++) {
    const [x, y] = onArc(((i + 0.5) / 5) * Math.PI, 17);
    const r = rosen[i % 2];
    s.part((p) => {
      p.rect(x - 1, y - 2, 3, 4, r[2]).rect(x - 2, y - 1, 5, 2, r[2]);
      p.set(x - 1, y - 2, r[3]).set(x - 2, y - 1, r[3]);
      p.set(x, y - 1, r[4]).set(x + 1, y + 1, r[1]).set(x + 2, y, r[1]);
    }, r[0]);
  }
}

function zaun(s, a, b) {
  const xa = X(a), xb = X(b);
  // Querlatten (ZAUN_D) hinter den Latten
  s.part((p) => {
    for (const ry of [Y(181) - 1, Y(186) - 1]) p.rect(xa, ry, xb - xa, 3, CR[1]).rect(xa, ry, xb - xa, 1, CR[2]);
  }, ST[2]);
  // Latten (ZAUN), oben spitz
  s.part((p) => {
    for (let x = a + 1; x < b - 2; x += 6) {
      const px = X(x), top = Y(177), bot = Y(BODEN);
      p.rect(px + 2, top - 1, 2, 1, CR[3]);
      p.rect(px + 1, top, 4, 2, CR[2]).set(px + 1, top, CR[3]);
      p.rect(px, top + 2, 6, bot - top - 2, CR[2]);
      p.rect(px, top + 2, 1, bot - top - 2, CR[3]);
      p.rect(px + 5, top + 2, 1, bot - top - 2, CR[1]);
      p.rect(px + 1, bot - 3, 5, 3, CR[1]);
    }
  }, ST[2]);
  // Blumen davor
  for (let x = a + 3, i = 0; x < b - 2; x += 11, i++) blume(s, X(x) + 1, Y(BODEN - 3) + 1, BLUMEN[i % BLUMEN.length]);
}

function trittsteine(s) {
  for (let i = 0; i < 6; i++) {
    const x = X(24 + i * 16), y = Y(BODEN + 1) - 1;
    s.rrect(x, y, 14, 5, ST[2], 2);
    s.rect(x + 2, y, 10, 1, ST[3]).set(x + 3, y + 1, ST[4]);
    s.rect(x + 2, y + 4, 10, 1, ST[1]).set(x + 12, y + 3, ST[1]);
  }
}

// ---------------------------------------------------------------- Haus

function tapete(s, r) {
  const x0 = X(r.x0), y0 = Y(DECKE), w = X(r.x1 - r.x0), h = Y(BODEN) - y0;
  s.rect(x0, y0, w, h, r.paper);
  if (r.pattern === 'blumen') {
    for (let y = DECKE + 5, k = 0; y < DECKE + (BODEN - DECKE) - 8; y += 13, k++) {
      for (let x = r.x0 + (k % 2 ? 9 : 3); x < r.x1 - 3; x += 14) {
        const px = X(x), py = Y(y);
        s.rect(px + 2, py, 2, 6, r.motif).rect(px, py + 2, 6, 2, r.motif);
        s.rect(px + 2, py + 2, 2, 2, r.heart);
      }
    }
  } else {
    for (let y = DECKE + 4, k = 0; y < DECKE + (BODEN - DECKE) - 6; y += 9, k++) {
      for (let x = r.x0 + (k % 2 ? 6 : 2); x < r.x1 - 1; x += 9) s.rrect(X(x), Y(y), 4, 4, r.motif, 1);
    }
  }
  // Schatten unter dem Deckenbalken und neben den Wänden (Licht von oben links)
  s.rect(x0, y0, w, 2, r.shade);
  s.dither(x0, y0 + 2, w, 1, r.shade);
  s.rect(x0, y0, 2, h, r.shade);
  // Sockelleiste aus hellem Holz
  s.rect(x0, Y(BODEN - 3), w, 6, BI[2]).rect(x0, Y(BODEN - 3), w, 1, BI[3]).rect(x0, Y(BODEN) - 1, w, 1, BI[1]);
}

function hausKoerper(s) {
  // Fundament (Steinsockel mit Fugen)
  const fx = X(HL - 2), fy = Y(BODEN + 2), fw = X(HR - HL + 4), fh = 10;
  s.part((p) => {
    p.rect(fx + 1, fy + 1, fw - 2, fh - 2, ST[2]);
    p.rect(fx + 1, fy + 1, fw - 2, 1, ST[3]).rect(fx + 1, fy + fh - 2, fw - 2, 1, ST[1]);
    for (let x = fx + 14; x < fx + fw - 4; x += 22) {
      p.rect(x, fy + 2, 1, fh - 4, ST[1]).set(x + 1, fy + 2, ST[4]);
    }
  }, ST[0]);
  // Dielenboden (Kante)
  const by = Y(BODEN);
  s.rect(X(HL), by, X(HR - HL), 6, WD[1]);
  s.rect(X(HL), by, X(HR - HL), 1, WD[3]).rect(X(HL), by + 1, X(HR - HL), 1, WD[2]);
  s.rect(X(HL), by + 5, X(HR - HL), 1, WN[1]);
  for (let x = X(HL) + 18; x < X(HR) - 4; x += 26) s.rect(x, by + 2, 1, 3, WN[1]);

  for (const r of ZIMMER) tapete(s, r);

  // Außenwände (Putz, PUTZ_D)
  s.part((p) => {
    for (const wx of [X(HL), X(HR - 4)]) {
      p.rect(wx + 1, Y(DECKE - 4), 6, Y(BODEN) - Y(DECKE - 4), CR[1]);
      p.rect(wx + 1, Y(DECKE - 4), 2, Y(BODEN) - Y(DECKE - 4), CR[2]);
      p.rect(wx + 6, Y(DECKE - 4), 1, Y(BODEN) - Y(DECKE - 4), ST[3]);
    }
    // Zwischenwand über der Tür (Putz wie die Außenwände, bis zum Türsturz)
    p.rect(X(TUER[0]) + 1, Y(DECKE), 6, Y(DECKE + 32) - Y(DECKE), CR[1]);
    p.rect(X(TUER[0]) + 1, Y(DECKE), 2, Y(DECKE + 32) - Y(DECKE), CR[2]);
  }, CR[0]);
  // Tür zwischen Stube und Kammer (QA: der Pfeiler endete früher mit einem Brettchen mitten in der Wand, darunter
  // lief ein heller Tapetenstreifen bis zum Boden): Holzzarge bis zum Boden und eine Holztür mit Herz, wie die
  // Innentüren im Haus (ort-zuhause doorFrame). Die Figuren gehen davor hindurch.
  const tx = X(TUER[0]), dt = Y(DECKE + 32), bot = Y(BODEN);
  s.part((p) => {
    // Tür (8 × 62 HD-px): Blatt mit Licht links, Schatten rechts, zwei Füllungen, Herz-Guckloch, Knauf
    const ty = dt + 2, th = bot - ty;
    p.rect(tx, ty, 8, th, WD[2]);
    p.rect(tx, ty, 1, th, WD[3]).rect(tx + 7, ty, 1, th, WD[1]).rect(tx, ty, 8, 1, WD[1]);
    for (const [fy, fh] of [[ty + 14, 18], [ty + 38, 18]]) {
      p.rect(tx + 2, fy, 4, fh, WD[3]).rect(tx + 2, fy, 4, 1, WD[1]).rect(tx + 2, fy, 1, fh, WD[1]);
      p.rect(tx + 3, fy + 1, 2, fh - 2, WD[2]);
    }
    // gemaltes Herz (6 × 4) oben: zwei Bögen, Spitze nach unten
    const hy = ty + 5, RT = RAMPS.red;
    p.set(tx + 2, hy, RT[3]).set(tx + 5, hy, RT[2]);
    p.rect(tx + 1, hy + 1, 6, 1, RT[2]).set(tx + 1, hy + 1, RT[3]);
    p.rect(tx + 2, hy + 2, 4, 1, RT[2]).set(tx + 5, hy + 2, RT[1]);
    p.rect(tx + 3, hy + 3, 2, 1, RT[1]);
    p.rect(tx + 5, ty + 34, 2, 2, RAMPS.gold[2]).set(tx + 5, ty + 34, RAMPS.gold[4]).set(tx + 6, ty + 35, RAMPS.gold[1]);
    // Zarge: Sturz über die ganze Öffnung, Pfosten links und rechts bis zum Boden
    p.rect(tx - 2, dt - 1, 12, 3, WN[2]).rect(tx - 2, dt - 1, 12, 1, WN[3]).rect(tx - 2, dt + 1, 12, 1, WN[1]);
    p.rect(tx - 2, dt + 2, 2, bot - dt - 2, WN[2]).rect(tx - 2, dt + 2, 1, bot - dt - 2, WN[3]);
    p.rect(tx + 8, dt + 2, 2, bot - dt - 2, WN[2]).rect(tx + 9, dt + 2, 1, bot - dt - 2, WN[1]);
  }, WN[0]);

  // Deckenbalken mit Maserung und Hirnholz an den Enden
  const dx = X(HL - 4), dy = Y(DECKE - 5), dw = X(HR - HL + 8), dh = 10;
  s.part((p) => {
    p.rect(dx + 1, dy + 1, dw - 2, dh - 2, WN[2]);
    p.rect(dx + 1, dy + 1, dw - 2, 1, WN[3]).rect(dx + 1, dy + dh - 2, dw - 2, 1, WN[1]);
    for (let x = dx + 12; x < dx + dw - 16; x += 9) {
      const r = hash(x, 11);
      if (r < 0.55) p.rect(x, dy + 3 + Math.floor(r * 8) % 4, 3 + Math.floor(r * 10) % 4, 1, WN[1]);
    }
    for (const ex of [dx + 1, dx + dw - 9]) {
      p.rect(ex, dy + 1, 8, dh - 2, WN[3]);
      p.rect(ex + 2, dy + 3, 4, 4, WN[2]).rect(ex + 3, dy + 4, 2, 2, WN[1]);
    }
  }, WN[0]);
}

/** halbe Giebelbreite (HD) in Bildzeile yy, wie im Original je Doppelzeile gestuft */
function giebelHalb(yy) {
  const g = Math.floor((yy - Y(GIEBEL)) / 4);
  return Math.max(0, Math.round((g * 2) / (DECKE - 4 - GIEBEL) * ((HR - HL) / 2 + 10)) * 2);
}

function schornstein(s) {
  const x = X(SCHORN), y = Y(GIEBEL + 6), w = 18, bot = Y(GIEBEL + 36);
  s.part((p) => {
    p.rect(x, y, w, bot - y, BR[2]);
    for (let yy = y + 4, k = 0; yy < bot; yy += 5, k++) {
      p.rect(x, yy, w, 1, BR[1]);
      for (let xx = x + (k % 2 ? 4 : 9); xx < x + w; xx += 10) p.rect(xx, yy - 4, 1, 4, BR[1]);
    }
    p.rect(x, y, 4, bot - y, BR[3]);
    p.rect(x + w - 1, y, 1, bot - y, BR[1]);
  }, BR[0]);
  // Kappe
  s.part((p) => {
    p.rect(x - 2, Y(GIEBEL + 3), w + 4, 6, BR[1]);
    p.rect(x - 2, Y(GIEBEL + 3), w + 4, 2, BR[2]).set(x - 1, Y(GIEBEL + 3), BR[3]);
  }, BR[0]);
}

function giebel(s, nacht = false) {
  const mid = X(MID), y0 = Y(GIEBEL), y1 = Y(DECKE - 5);
  // Putzfläche
  for (let yy = y0; yy < y1; yy++) {
    const hw = giebelHalb(yy);
    if (hw > 0) s.rect(mid - hw, yy, 2 * hw, 1, CR[2]);
  }
  // Schatten der Dachkante auf dem Putz
  for (let yy = y0; yy < y1; yy++) {
    const hw = giebelHalb(yy);
    if (hw <= 6) continue;
    s.rect(mid - hw + 4, yy, 3, 1, CR[1]);
    s.rect(mid + hw - 7, yy, 3, 1, CR[1]);
  }
  // Plaster: ein paar feine Körnchen
  for (let yy = y0 + 20; yy < Y(DECKE - 18) - 4; yy += 7) for (let xx = mid - 200; xx < mid + 200; xx += 11) {
    if (s.get(xx, yy) === PAL.cream2 && s.get(xx - 6, yy) === PAL.cream2 && s.get(xx + 6, yy) === PAL.cream2 && hash(xx, yy) < 0.22) s.set(xx, yy, CR[1]);
  }
  // Fachwerk oben: Mittelständer unter dem Rundfenster und zwei Streben (neu, nur im Bild)
  s.part((p) => {
    const ky = Y(GIEBEL + 23), by = Y(DECKE - 18);
    p.rect(mid - 2, ky, 4, by - ky, WN[2]).rect(mid - 2, ky, 1, by - ky, WN[3]).rect(mid + 1, ky, 1, by - ky, WN[1]);
    for (const sgn of [-1, 1]) {
      const xa = mid + sgn * 30, xb = mid + sgn * 3;
      p.thickLine(xa, by - 1, xb, by - 26, 1.5, WN[2]);
      p.line(xa - sgn, by - 3, xb - sgn, by - 28, WN[3]);
    }
  }, WN[0]);
  // Fachwerk: Riegel und Ständer (BALKEN)
  s.part((p) => {
    p.rect(X(HL + 20), Y(DECKE - 18), X(HR - HL - 40), 4, WN[2]).rect(X(HL + 20), Y(DECKE - 18), X(HR - HL - 40), 1, WN[3]);
    for (let x = HL + 22; x < HR - 22; x += 16) {
      p.rect(X(x), Y(DECKE - 16), 4, Y(DECKE - 5) - Y(DECKE - 16), WN[2]);
      p.rect(X(x), Y(DECKE - 16), 1, Y(DECKE - 5) - Y(DECKE - 16), WN[3]);
      p.rect(X(x) + 3, Y(DECKE - 16), 1, Y(DECKE - 5) - Y(DECKE - 16), WN[1]);
    }
  }, WN[0]);
  // Schatten unter dem Riegel und rechts der Ständer
  for (let x = HL + 22; x < HR - 22 + 16; x += 16) {
    const xa = x === HL + 22 ? X(HL + 20) + 1 : X(x - 16) + 5, xb = x < HR - 22 ? X(x) - 1 : X(HR - 20) - 1;
    if (xb > xa) s.rect(xa, Y(DECKE - 16) + 1, xb - xa, 1, CR[1]);
    if (x < HR - 22) s.rect(X(x) + 5, Y(DECKE - 16) + 1, 1, Y(DECKE - 5) - Y(DECKE - 16) - 1, CR[1]);
  }
  // Rundfenster (nachts Nachtglas mit zwei Sternen, siehe fensterNacht)
  const cx = X(MID) - 0.5, cy = Y(GIEBEL + 19) - 0.5;
  const G = nacht ? NT : GL;
  s.part((p) => {
    p.circle(cx, cy, 6.5, WN[2]);
    p.circle(cx, cy, 4.5, G[2]);
    p.rect(cx - 4.5, cy - 4.5, 9, 2, nacht ? G[1] : G[3]);
    p.rect(Math.round(cx - 6), Math.round(cy) - 1, 13, 2, WN[2]);
    if (nacht) p.set(Math.round(cx) + 2, Math.round(cy) - 3, RAMPS.yellow[4]).set(Math.round(cx) - 3, Math.round(cy) + 2, RAMPS.yellow[3]);
    else p.set(Math.round(cx) - 2, Math.round(cy) - 4, GL[4]).set(Math.round(cx) - 3, Math.round(cy) - 3, GL[4]);
    p.set(Math.round(cx) - 5, Math.round(cy) - 3, WN[3]).set(Math.round(cx) - 4, Math.round(cy) - 5, WN[3]);
  }, WN[0]);
}

function dach(s) {
  // Ziegelkante, je 4 Bildzeilen ein Ziegel (wie die Doppelzeilen-Stufen im Original); Themenfarbe 'dach'
  const mid = X(MID), y0 = Y(GIEBEL), y1 = Y(DECKE - 5);
  s.part((p) => {
    for (let yy = y0; yy < y1; yy++) {
      const hw = giebelHalb(yy), r = (yy - y0) % 4;
      const c = r === 0 ? BR[3] : r === 3 ? BR[1] : BR[2];
      p.rect(mid - hw - 6, yy, 10, 1, c);
      p.rect(mid + hw - 4, yy, 10, 1, c);
      if (r !== 0) { p.set(mid - hw - 6, yy, BR[1]); p.set(mid + hw + 5, yy, BR[1]); }
    }
    // Firstkappe
    p.rect(X(MID - 3), Y(GIEBEL - 3), 12, 6, BR[1]).rect(X(MID - 3), Y(GIEBEL - 3), 12, 2, BR[2]);
    p.set(X(MID - 3) + 1, Y(GIEBEL - 3), BR[3]);
  }, BR[0]);
}

/**
 * Fenster mit Vorhängen. nacht: Nachtglas (RAMPS.night) mit Sternen statt Taghimmel; sterne = [[dx, dy, groß], …]
 * in HD-px ab der Fensterecke, mond = [dx, dy] für eine kleine Mondsichel (nur das große Stubenfenster).
 */
function fenster(s, x, y, w, h, gross, schatten, { nacht = false, sterne = [], mond = null } = {}) {
  const fx = X(x), fy = Y(y), fw = X(w), fh = X(h);
  const G = nacht ? NT : GL;
  // Schlagschatten auf der Tapete
  s.rect(fx + 2, fy + 2, fw, fh, schatten);
  s.part((p) => {
    p.rect(fx, fy, fw, fh, WN[2]);
    p.rect(fx, fy, fw, 1, WN[3]).rect(fx, fy, 1, fh, WN[3]);
    p.rect(fx + 2, fy + 2, fw - 4, fh - 4, G[2]);
    p.rect(fx + 2, fy + 2, fw - 4, 2, nacht ? G[1] : G[3]);
    p.rect(fx + 2, fy + fh - 4, fw - 4, 1, G[1]);
    if (nacht) {
      // Sterne und Mondsichel im Nachtglas, dazu ein matter Spiegelstrich je obere Scheibe
      for (const [dx, dy, gr] of sterne) {
        if (gr) p.rect(fx + dx, fy + dy, 2, 2, RAMPS.yellow[4]);
        else p.set(fx + dx, fy + dy, RAMPS.yellow[3]);
      }
      if (mond) {
        const [mx, my] = mond;
        p.rect(fx + mx + 1, fy + my, 2, 1, RAMPS.yellow[4]).rect(fx + mx, fy + my + 1, 1, 3, RAMPS.yellow[4]);
        p.rect(fx + mx + 1, fy + my + 4, 2, 1, RAMPS.yellow[3]).set(fx + mx + 1, fy + my + 1, RAMPS.yellow[3]);
      }
      for (const ox of [fx + 4, fx + 2 * Math.floor(w / 2) + 4]) p.set(ox + 3, fy + 5, G[3]).set(ox + 2, fy + 6, G[3]);
    } else {
      // Glanzstriche in den oberen Scheiben
      for (const ox of [fx + 4, fx + 2 * Math.floor(w / 2) + 4]) {
        p.set(ox + 3, fy + 5, GL[4]).set(ox + 2, fy + 6, GL[4]).set(ox + 1, fy + 7, GL[4]);
        p.set(ox + 5, fy + 5, GL[3]).set(ox + 4, fy + 6, GL[3]);
      }
    }
    // Sprossen
    p.rect(fx + 2 * Math.floor(w / 2), fy + 2, 2, fh - 4, WN[2]);
    p.rect(fx + 2, fy + 2 * Math.floor(h / 2), fw - 4, 2, WN[2]).rect(fx + 2, fy + 2 * Math.floor(h / 2), fw - 4, 1, WN[3]);
  }, WN[0]);
  // Sturz
  s.part((p) => p.rect(X(x - 2), Y(y - 2), X(w + 4), 4, WN[2]).rect(X(x - 2), Y(y - 2), X(w + 4), 1, WN[3]), WN[0]);
  // Vorhänge (VORHANG) mit Falten und Raffband
  s.part((p) => {
    for (const [cx, links] of [[X(x - 1), true], [X(x + w - 2), false]]) {
      const ch = X(h + 1);
      p.rect(cx, fy, 6, ch, CO[2]);
      p.rect(cx + 2, fy, 1, ch, CO[1]).rect(cx + 4, fy, 1, ch, CO[3]);
      p.rect(links ? cx : cx + 5, fy, 1, ch, links ? CO[3] : CO[1]);
      const ry = fy + Math.round(ch * 0.6);
      p.rect(cx, ry, 6, 2, 'yellow2').rect(cx, ry, 6, 1, 'yellow3');
      p.rect(cx, fy + ch - 1, 6, 1, CO[1]);
    }
  }, CO[0]);
  if (gross) {
    // Blumenkasten
    s.part((p) => {
      p.rect(X(x - 1), Y(y + h), X(w + 2), 8, WD[2]);
      p.rect(X(x - 1), Y(y + h), X(w + 2), 1, WD[3]).rect(X(x - 1), Y(y + h) + 6, X(w + 2), 2, WD[1]);
      p.rect(X(x - 1) + 4, Y(y + h) + 3, X(w + 2) - 8, 1, WD[1]);
    }, WD[0]);
    for (let i = 0; i < 4; i++) {
      const bx = X(x + 2 + i * 4) + 1, by = Y(y + h - 1) - 1;
      blume(s, bx, by, BLUMEN[i]);
    }
  }
}

function bild(s) {
  const x = X(226), y = Y(144);
  // Aufhängung: Nagel und Schnur
  s.line(x + 4, y, x + 10, y - 5, WN[1]).line(x + 10, y - 5, x + 15, y, WN[1]);
  s.rect(x + 9, y - 6, 2, 2, WN[0]);
  s.rect(x + 2, y + 2, 20, 20, ZIMMER[0].shade);
  s.part((p) => {
    p.rect(x, y, 20, 20, WN[2]);
    p.rect(x, y, 20, 1, WN[3]).rect(x, y, 1, 20, WN[3]);
    p.rect(x + 2, y + 2, 16, 16, CR[3]);
    p.rect(x + 2, y + 2, 16, 1, CR[4]);
    // gemalter Strauß: Vase, Stiele, rote und gelbe Blüte
    p.rect(x + 7, y + 13, 6, 4, 'blue2').rect(x + 8, y + 12, 4, 1, 'blue2').rect(x + 7, y + 13, 2, 3, 'blue3').rect(x + 12, y + 14, 1, 3, 'blue1');
    p.rect(x + 9, y + 8, 1, 4, 'green2').rect(x + 11, y + 9, 1, 3, 'green2').set(x + 10, y + 10, 'green3');
    p.rect(x + 6, y + 5, 4, 4, 'red2').rect(x + 6, y + 5, 2, 1, 'red3').set(x + 9, y + 8, 'red1').set(x + 7, y + 6, 'yellow2');
    p.rect(x + 11, y + 6, 4, 4, 'yellow2').rect(x + 11, y + 6, 2, 1, 'yellow3').set(x + 14, y + 9, 'yellow1').set(x + 12, y + 7, 'orange2');
  }, WN[0]);
}

// ---------------------------------------------------------------- Bild bauen

// Sterne je Fenster (HD-px ab der Fensterecke; die Vorhänge decken links und rechts je 2 px des Glases)
const STERNE_STUBE = [[7, 6, true], [12, 11, false], [24, 22, true], [9, 23, false], [29, 20, false]];
const STERNE_KAMMER = [[8, 6, true], [22, 10, false], [6, 19, false], [21, 19, true]];

function omahaus(nacht = false) {
  const s = new Sprite(W, H);
  huegel(s);
  boden(s);
  tor(s);
  zaun(s, 22, HL - 2);
  zaun(s, HR + 2, BREITE);
  trittsteine(s);
  hausKoerper(s);
  schornstein(s);
  giebel(s, nacht);
  dach(s);
  fenster(s, 198, 146, 18, 16, true, ZIMMER[0].shade, { nacht, sterne: STERNE_STUBE, mond: [26, 5] });
  fenster(s, 263, 146, 16, 14, false, ZIMMER[1].shade, { nacht, sterne: STERNE_KAMMER });
  bild(s);
  return s;
}

/**
 * Nachtglas als Überlagerung (QA: die Fenster zeigten nachts abgedunkelten Taghimmel): nur die Pixel, in denen sich
 * das Nachtbild vom Tagbild unterscheidet (Glas, Sterne, Mond), im festen Rahmen NACHT_BOX (logisch [x, y, w, h], wie
 * FENSTER_NACHT in 20-ort.js). Pivot oben links; 20-ort.js legt das Bild in backdropDyn mit 1 − Tageslicht darüber,
 * so wird das Glas in der Dämmerung weich dunkel. Alles andere (Rahmen, Vorhänge, Blumen) kommt aus dem Ortsbild.
 */
const NACHT_BOX = [194, 82, 90, 82];
function fensterNacht(tag, nacht) {
  const [bx, by, bw, bh] = NACHT_BOX, x0 = X(bx), y0 = Y(by);
  const o = new Sprite(X(bw), X(bh));
  let n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = nacht.get(x, y);
    if (c === tag.get(x, y)) continue;
    if (x < x0 || y < y0 || x >= x0 + o.w || y >= y0 + o.h) throw new Error(`Nachtglas außerhalb von NACHT_BOX bei ${x},${y}`);
    o.set(x - x0, y - y0, c);
    n++;
  }
  if (!n) throw new Error('Nachtglas: kein Unterschied zum Tagbild');
  return o;
}

/** Nur Palettenfarben, nur deckend oder durchsichtig (plan/04 §2.5). */
function pruefen(s) {
  const pal = new Set(Object.values(PAL).map((c) => c.toLowerCase()));
  const fremd = new Map();
  for (const c of s.px) {
    if (c === null) continue;
    if (c.length !== 7) throw new Error(`Halbtransparenz ${c}`);
    if (!pal.has(c)) fremd.set(c, (fremd.get(c) || 0) + 1);
  }
  if (fremd.size) console.warn('Fremde Farben:', [...fremd.entries()].map(([c, n]) => `${c}×${n}`).join(' '));
  console.log(`${s.colours ? s.colours().length : '?'} Farben, ${fremd.size} fremd`);
}

const bildOrt = omahaus();
pruefen(bildOrt);
const glasNacht = fensterNacht(bildOrt, omahaus(true));
pruefen(glasNacht);

const sheet = new SheetBuilder(SHEET);
sheet.add(TMP_NAME, bildOrt, { logical: [BREITE, MAX_H] });
sheet.add(TMP_NAME + '.fenster.nacht', glasNacht, { pivot: { x: 0, y: 0 } });
const out = sheet.write(artDir(import.meta.url));
// Plan-Name mit Doppelpunkt eintragen (SheetBuilder erlaubt ihn noch nicht), auch im Namen der Pivot-Slice
writeFileSync(out.json, readFileSync(out.json, 'utf8').split(`"${TMP_NAME}`).join(`"ort.${LOC}`));

if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  mkdirSync(dir, { recursive: true });
  const mitHimmel = (nacht) => {
    const v = new Sprite(W, H);
    for (let y = 0; y < H; y++) {
      const t = y / H;
      v.rect(0, y, W, 1, nacht ? mix(C.skyNightTop, C.skyNightBot, t) : mix(C.skyDayTop, C.skyDayBot, t));
    }
    v.blit(bildOrt);
    if (nacht) v.blit(glasNacht, X(NACHT_BOX[0]), Y(NACHT_BOX[1]));
    return nacht ? v.night() : v;
  };
  mitHimmel(false).toPNG(join(dir, 'ort-omahaus-tag.png'), 2);
  mitHimmel(true).toPNG(join(dir, 'ort-omahaus-nacht.png'), 2);
  mitHimmel(false).crop(X(100), Y(60), X(240), Y(200) - Y(60)).toPNG(join(dir, 'ort-omahaus-lupe.png'), 3);
  mitHimmel(true).crop(X(190), Y(80), X(100), Y(194) - Y(80)).toPNG(join(dir, 'ort-omahaus-lupe-nacht.png'), 4);
  mitHimmel(false).crop(0, Y(150), X(130), Y(205) - Y(150)).toPNG(join(dir, 'ort-omahaus-garten.png'), 4);
  console.log(`Vorschau: ${dir}`);
}
