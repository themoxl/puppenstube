// HD-Hintergrund des Ortes 'buecherei' (Pack 49-buecherei, Code: 10-ort.js). Start:
//   node src/packs/49-buecherei/art-src/ort-buecherei.mjs [--vorschau]
// schreibt art/ort-buecherei.png + .json. Mit --vorschau zusätzlich Prüfbilder (Tag, Nacht, Teile) nach
// %TEMP%/puppenstube-pixel/.
//
// Bestand (Frame-Name → Herkunft in 10-ort.js)
//   ort.buecherei                 backdrop(A, S) komplett (statisch) + die drei Fenster aus backdropDyn bei Tag.
//                                 1120×528 = 2·L.width × 2·PS.MAX_H; Zeile 0 = logisch y −48 (TOP), Himmel durchsichtig
//                                 (L.sky = true). Inhalt: Wiese (gras/grasHell/grasDunkel) mit Grasbüscheln, Wege
//                                 links/rechts, zwei Büsche (laub) mit Blüten, Lesesaal (Streifentapete PAPIER_L/L2,
//                                 Vertäfelung), Museum (Rautentapete PAPIER_M/M2, Bilderleiste y 134, Sockel), Böden
//                                 (Holzdielen x 16–290, Steinfliesen x 290–544, Fundament y 193), Außenwände (links mit
//                                 Eingang unter y 156, rechts), Innenwand mit Torbogen (x 290–294, bis y 156), Wimpelkette
//                                 (y 114), Decke (y 104–110), Gesims mit Zahnfries (y 100–104), Kupfer-Treppengiebel
//                                 (9 Stufen, Theme 'dach', Standard Kupfer), Giebelfeld, rundes Giebelfenster mit Buch.
//   ort.buecherei.fenster         backdropDyn: ein Fenster bei Tag (Glas C.glass, Glanz), 18×32 logisch inkl. Sims.
//   ort.buecherei.fenster.nacht   backdropDyn bei Nacht (PS.Cal.daylight < 0,5): Glas glassNight mit drei Sternen.
//                                 Beide Teile haben einen Anker-Slice: Pivot (2, 0) = logische Fensterecke FENSTER[i]
//                                 (58|118, 216|118, 512|118). Einbau: nachts A.spr('ort.buecherei.fenster.nacht', x, y)
//                                 je Fenster; bei Tag genügt das Ortsbild (enthält die Tagfenster deckungsgleich).
//   bleibt Code (backdropDyn):    Sonnenstäubchen (4 Punkte STAUB, S.time, nur bei Tag) → P2.
//   kein .nacht-Ortsbild:         Nachts ändert sich nur das Fensterglas (Teil oben), Abdunkeln macht drawNight.
//   Themenflächen:                Wiese nur in RAMPS.grass (Mitte = C.grass, [1] = grassDark, [3] = grassLight), Büsche
//                                 nur in RAMPS.green (Mitte = C.green = Laub-Standard dieses Ortes). Beide Rampen kommen
//                                 sonst nirgends im Bild vor (grüner Wimpel und Buchbild deshalb in teal), damit das
//                                 Umfärben nach Jahreszeit (§5.6) nur Wiese und Büsche trifft. Das Dach nutzt die
//                                 teal-Rampe (Kupfer-Patina, kein Pack setzt 'dach').
//   Farben:                       nur PAL/RAMPS, deckend. PAPIER_L ≈ birch4, PAPIER_L2 ≈ birch3, PAPIER_M ≈ porcelain2,
//                                 PAPIER_M2 ≈ porcelain1 (Sockel/Schatten lavender2), WAND ≈ stone4, WAND_D ≈ stone3, WAND_H ≈ cream3,
//                                 KUPFER ≈ teal3, VERTAEF ≈ skinTan3/wood3, FLIESE ≈ stone4, WEG = slab, RAHMEN = wood1.
import { Sprite, RAMPS, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';

// Maße aus 10-ort.js (logische px)
const BREITE = 560, BODEN = 190, DECKE = 110, DACH = 104;
const LINKS = 16, RECHTS = 544, BOGEN = 290;
const TOP = 48, MAX_H = 264;
const FENSTER = [[58, 118], [216, 118], [512, 118]];
const CX = Math.round((LINKS + RECHTS) / 2);   // 280, Giebelmitte

// logisch → HD (Ortsbild: y 0 liegt bei Zeile 2·TOP)
const X = (x) => 2 * x;
const Y = (y) => 2 * (y + TOP);

// Farben (Namen aus PAL)
const GR = RAMPS.grass, LB = RAMPS.green, CU = RAMPS.teal, WD = RAMPS.wood;
const WAND = 'stone4', WAND_D = 'stone3', WAND_DD = 'stone2', WAND_H = 'cream3';
const PAP_L = 'birch4', PAP_L2 = 'birch3';
const PAP_M = 'porcelain2', PAP_M2 = 'porcelain1', PAP_MS = 'lavender2';   // Museum: Grund, Rauten, Schatten/Sockel
const WIMPEL = [RAMPS.red, RAMPS.yellow, RAMPS.blue, RAMPS.teal, RAMPS.pink, RAMPS.orange, RAMPS.lilac];

// ---------------------------------------------------------------- Hilfen
/** Rechteck in logischen Koordinaten. */
function R(s, x, y, w, h, c) { s.rect(X(x), Y(y), 2 * w, 2 * h, c); }

/** Schachbrett nur über einer Farbe (Übergang, höchstens 2 px). */
function soft(s, x, y, w, h, c, only, phase = 0) { s.dither(x, y, w, h, c, { only, phase }); }

// ---------------------------------------------------------------- Draußen
function wiese(s) {
  const y0 = Y(BODEN), y1 = Y(206);
  s.rect(0, y0, s.w, s.h - y0, GR[2]);
  s.rect(0, y0, s.w, 2, GR[3]);                                  // helle Graskante (nur draußen sichtbar)
  s.rect(0, y1, s.w, s.h - y1, GR[1]);
  soft(s, 0, y1 - 2, s.w, 2, GR[1], GR[2], 1);                   // weicher Übergang zum dunklen Streifen
  // Grasbüschel (24 Stück wie im Code: x = 9 + 23i, y = 208 + (5i mod 7))
  for (let i = 0; i < 24; i++) {
    const x = X(9 + i * 23), y = Y(208 + (i * 5) % 7);
    s.ascii(['..h..', 'h.h.h', '.hhh.'], { h: GR[3] }, x - 1, y - 1);
    if (i % 3 === 0) s.set(x + 1, y - 1, GR[4]);
  }
  // ein paar helle Halme im oberen Grasstreifen, zwischen Haus und dunklem Streifen
  for (let i = 0; i < 9; i++) {
    const x = 6 + i * 128 + (i % 2) * 40, y = Y(200) + (i % 3) * 2;
    s.ascii(['h.h', '.h.'], { h: GR[3] }, x, y);
  }
}

function wege(s) {
  for (const [x0, w] of [[0, LINKS], [RECHTS, BREITE - RECHTS]]) {
    const hx = X(x0), hw = 2 * w, y = Y(197);
    s.rect(hx, y, hw, 8, 'slab');
    s.rect(hx, y, hw, 1, 'cream2');                               // Licht oben
    s.rect(hx, y + 7, hw, 1, 'slabDark');
    for (let i = 0; i < hw; i += 9) s.rect(hx + i + 3, y + 3 + (i % 2), 2, 1, 'stone3'); // Kiesel
  }
  s.rect(0, Y(201), X(LINKS), 2, 'slabDark');                     // Kante des linken Weges (WEG_D)
}

function busch(s, cx, flowers) {
  // cx = logische Mitte; Busch aus drei Kugeln, Laub ohne Umriss, Licht oben links
  const x = X(cx), base = Y(BODEN);
  const p = new Sprite(s.w, s.h);
  p.ellipse(x - 5, base - 9, 8, 8, LB[2]);
  p.ellipse(x + 5, base - 9, 8, 8, LB[2]);
  p.ellipse(x, base - 15, 8, 8, LB[2]);
  p.rect(x - 12, base - 6, 24, 6, LB[2]);
  for (let yy = base; yy < s.h; yy++) for (let xx = 0; xx < s.w; xx++) p.px[yy * s.w + xx] = null;
  p.shadeShape(LB[2], LB, { depth: 2, highlight: 1 });
  // Blattbüschel: kleine helle Bögen
  for (const [dx, dy] of [[-7, -13], [2, -20], [6, -11], [-2, -7]]) {
    p.set(x + dx, base + dy, LB[3]).set(x + dx + 1, base + dy - 1, LB[3]).set(x + dx + 2, base + dy - 1, LB[3]);
  }
  p.set(x - 4, base - 19, LB[4]).set(x - 3, base - 20, LB[4]);
  for (const [fx, fy, ramp] of flowers) {
    const hx = X(fx), hy = Y(fy);
    p.rect(hx, hy, 2, 2, ramp[2]).set(hx, hy, ramp[3]);
  }
  s.blit(p);
  // kleiner Schatten am Boden
  s.rect(x - 10, base, 20, 1, GR[1]);
  soft(s, x - 8, base + 1, 16, 1, GR[1], GR[2]);
}

// ---------------------------------------------------------------- Innen: Tapeten, Vertäfelung
function lesesaal(s) {
  const x0 = X(LINKS), x1 = X(BOGEN), y0 = Y(DECKE), y1 = Y(BODEN);
  s.rect(x0, y0, x1 - x0, y1 - y0, PAP_L);
  // Streifen (2 logisch breit, alle 8) bis über die Vertäfelung
  for (let x = LINKS + 8; x < BOGEN - 2; x += 8) s.rect(X(x), y0, 4, Y(BODEN - 14) - y0, PAP_L2);
  // zwischen den Streifen kleine Tupfen (versetzt), nur auf dem Grundton
  for (let x = LINKS + 8, k = 0; x < BOGEN - 8; x += 8, k++) {
    for (let y = y0 + 14 + (k % 2) * 12; y < Y(BODEN - 16); y += 24) {
      s.rect(X(x) + 9, y, 2, 2, PAP_L2);
    }
  }
  // Schatten unter der Decke
  s.rect(x0, y0, x1 - x0, 2, PAP_L2);
  soft(s, x0, y0 + 2, x1 - x0, 2, PAP_L2, PAP_L);

  // Vertäfelung (x 20–290, y 176–190): Deckleiste, erhabene Felder, Fußleiste
  const vx0 = X(LINKS + 4), vy = Y(BODEN - 14);
  s.rect(vx0, vy, x1 - vx0, y1 - vy, 'skinTan3');
  s.rect(vx0, vy - 1, x1 - vx0, 1, 'wood4');                       // Leiste, Licht oben
  s.rect(vx0, vy, x1 - vx0, 2, 'wood3');
  s.rect(vx0, vy + 2, x1 - vx0, 1, 'wood2');
  soft(s, vx0, vy + 3, x1 - vx0, 1, 'wood3', 'skinTan3');           // Schatten unter der Leiste
  s.rect(vx0, y1 - 4, x1 - vx0, 1, 'wood4');                       // Fußleiste
  s.rect(vx0, y1 - 3, x1 - vx0, 3, 'wood3');
  const stiles = [];
  for (let x = LINKS + 14; x < BOGEN; x += 22) stiles.push(X(x));
  for (const sx of stiles) {
    s.rect(sx, vy + 4, 2, y1 - 4 - (vy + 4), 'wood3');             // Fuge
    s.rect(sx + 2, vy + 4, 1, y1 - 4 - (vy + 4), 'birch4');
  }
  // erhabene Felder zwischen den Fugen
  const edges = [vx0, ...stiles, x1];
  for (let i = 0; i + 1 < edges.length; i++) {
    const fx = edges[i] + (i === 0 ? 5 : 7), fw = edges[i + 1] - fx - 5, fy = vy + 7, fh = y1 - 6 - fy - 3;
    if (fw < 10) continue;
    s.rect(fx, fy, fw, fh, 'skinTan3');
    s.rect(fx, fy, fw, 1, 'birch4').rect(fx, fy, 1, fh, 'birch4');
    s.rect(fx, fy + fh - 1, fw, 1, 'wood3').rect(fx + fw - 1, fy, 1, fh, 'wood3');
  }
}

function museum(s) {
  const x0 = X(BOGEN), x1 = X(RECHTS - 4), y0 = Y(DECKE), y1 = Y(BODEN);
  s.rect(x0, y0, X(RECHTS) - x0, y1 - y0, PAP_M);
  // Rautenmuster: kleine hohle Rauten wie im Code (Mitte bei x | y+1), Zeilen alle 14, versetzt um 8
  for (let y = DECKE + 8, k = 0; y < BODEN - 8; y += 14, k++) {
    for (let x = BOGEN + 10 + (k % 2) * 8; x < RECHTS - 4; x += 16) {
      const cx = X(x) + 1, cy = Y(y + 1) + 1;
      if (Math.abs(cy - Y(134)) < 6) continue;                      // nicht halb hinter der Bilderleiste
      for (let d = 0; d <= 3; d++) {
        s.set(cx - 3 + d, cy - d, PAP_M2).set(cx + 3 - d, cy - d, PAP_M2);
        s.set(cx - 3 + d, cy + d, PAP_M2).set(cx + 3 - d, cy + d, PAP_M2);
      }
      s.set(cx, cy, 'lavender2');
    }
  }
  // Schatten unter der Decke und rechts neben der Innenwand
  s.rect(x0, y0, X(RECHTS) - x0, 2, PAP_MS);
  soft(s, x0, y0 + 2, X(RECHTS) - x0, 2, PAP_MS, PAP_M);
  // Bilderleiste (y 134)
  const by = Y(134);
  s.rect(X(BOGEN + 4), by, x1 - X(BOGEN + 4), 1, 'wood3');
  s.rect(X(BOGEN + 4), by + 1, x1 - X(BOGEN + 4), 1, 'wood2');
  soft(s, X(BOGEN + 4), by + 2, x1 - X(BOGEN + 4), 1, PAP_MS, PAP_M);
  // Sockel (y 184–190)
  const sy = Y(BODEN - 6);
  s.rect(X(BOGEN + 4), sy, x1 - X(BOGEN + 4), y1 - sy, PAP_MS);
  s.rect(X(BOGEN + 4), sy, x1 - X(BOGEN + 4), 1, 'lavender4');
  s.rect(X(BOGEN + 4), sy + 1, x1 - X(BOGEN + 4), 1, PAP_M2);
  s.rect(X(BOGEN + 4), y1 - 1, x1 - X(BOGEN + 4), 1, 'lavender1');
  for (let x = X(BOGEN + 4) + 30; x < x1 - 4; x += 48) s.rect(x, sy + 3, 1, 7, 'lavender1').rect(x + 1, sy + 3, 1, 7, PAP_M2);
}

// ---------------------------------------------------------------- Böden
function boeden(s) {
  const y = Y(BODEN);
  // Holzdielen im Lesesaal (x 16–290)
  const hx0 = X(LINKS), hx1 = X(BOGEN);
  s.rect(hx0, y, hx1 - hx0, 6, WD[2]);
  s.rect(hx0, y, hx1 - hx0, 1, WD[3]);
  s.rect(hx0, y + 5, hx1 - hx0, 1, WD[1]);
  for (let x = LINKS + 12; x < BOGEN; x += 18) {
    s.rect(X(x), y + 1, 1, 4, WD[1]).set(X(x) + 1, y + 1, WD[3]);
  }
  for (let x = LINKS + 6; x < BOGEN - 4; x += 18) s.rect(X(x), y + 2 + (x % 2), 4, 1, WD[3]); // Maserung
  // Steinfliesen im Museum (x 290–544)
  const tx0 = X(BOGEN), tx1 = X(RECHTS);
  s.rect(tx0, y, tx1 - tx0, 6, 'stone4');
  s.rect(tx0, y, tx1 - tx0, 1, 'cream3');
  s.rect(tx0, y + 5, tx1 - tx0, 1, 'slab');
  for (let x = BOGEN + 10; x < RECHTS; x += 12) {
    s.rect(X(x), y, 1, 6, 'slabDark').rect(X(x) + 1, y + 1, 1, 4, 'cream3');
    s.rect(X(x) - 1, y + 1, 1, 4, 'stone3');
  }
  // Fundament (y 193) und Schatten des Hauses auf der Wiese
  s.rect(X(LINKS), Y(BODEN + 3), X(RECHTS) - X(LINKS), 2, 'slabDark');
  s.rect(X(LINKS), Y(BODEN + 4), X(RECHTS) - X(LINKS), 1, GR[1]);
  soft(s, X(LINKS), Y(BODEN + 4) + 1, X(RECHTS) - X(LINKS), 1, GR[1], GR[2]);
}

// ---------------------------------------------------------------- Wände
/** senkrechte Wand (logisch), Licht links, Schatten rechts, Steinfugen. */
function wand(s, x, y, w, h, darkLeft) {
  const hx = X(x), hy = Y(y), hw = 2 * w, hh = 2 * h;
  s.rect(hx, hy, hw, hh, WAND);
  if (darkLeft) s.rect(hx, hy, 2, hh, WAND_D);
  else s.rect(hx, hy, 1, hh, WAND_H);
  s.rect(hx + hw - (darkLeft ? 1 : 2), hy, darkLeft ? 1 : 2, hh, WAND_D);
  for (let j = 14, k = 0; j < hh - 4; j += 14, k++) {
    s.rect(hx + (darkLeft ? 2 : 1), hy + j, hw - 3, 1, WAND_D);
    s.set(hx + 2 + (k % 2) * 3, hy + j - 6, WAND_D);
  }
}

function waende(s) {
  // außen links (x 16–20, y 104–156), darunter der Eingang mit Sturz
  wand(s, LINKS, DACH, 4, BODEN - DACH - 34, true);
  const lx = X(LINKS - 1), ly = Y(BODEN - 34);
  s.rect(lx + 1, ly, 10, 1, WAND).rect(lx, ly + 1, 12, 2, WAND_D).rect(lx + 1, ly + 3, 10, 1, WAND_DD);
  s.rect(X(LINKS), Y(BODEN - 34) + 4, 8, 1, PAP_L2);              // Schatten unter dem Sturz
  // außen rechts (x 540–544, y 104–190)
  wand(s, RECHTS - 4, DACH, 4, BODEN - DACH, false);
  // Schatten der linken Wand auf die Tapete
  s.rect(X(LINKS + 4), Y(DECKE), 1, Y(BODEN - 34) - Y(DECKE), PAP_L2);
  // Innenwand mit Torbogen (x 290–294, y 110–156)
  wand(s, BOGEN, DECKE, 4, BODEN - DECKE - 34, false);
  s.rect(X(BOGEN + 4), Y(DECKE), 2, Y(BODEN - 34) - Y(DECKE), PAP_MS);  // Schatten nach rechts
  soft(s, X(BOGEN + 4) + 2, Y(DECKE), 2, Y(BODEN - 34) - Y(DECKE), PAP_MS, PAP_M);
  // Kämpfer: gerundetes Bogenende (Code: P(BOGEN−1|156), P(BOGEN+4|156), heller Streifen y 155)
  const bx = X(BOGEN), by = Y(BODEN - 35);
  s.rect(bx - 3, by, 14, 1, WAND_H);
  s.rect(bx - 4, by + 1, 16, 1, WAND);
  s.rect(bx - 3, by + 2, 14, 2, WAND);
  s.rect(bx - 2, by + 4, 12, 1, WAND_D);
  s.rect(bx, by + 5, 8, 1, WAND_DD);
  s.set(bx - 4, by + 1, WAND_D).set(bx + 11, by + 1, WAND_D).set(bx + 10, by + 3, WAND_D).set(bx + 11, by + 2, WAND_D);
  // Bogenzwickel: kleine Rundung links und rechts unter dem Kämpfer
  s.set(bx - 3, by + 4, WAND_D).set(bx + 10, by + 4, WAND_D);
}

// ---------------------------------------------------------------- Wimpelkette
function wimpel(s) {
  const x0 = X(LINKS + 6), x1 = X(BOGEN - 4), y = Y(DECKE + 4);
  const hang = [];
  for (let x = LINKS + 8; x < BOGEN - 8; x += 13) hang.push(X(x));
  // Schnur hängt zwischen den Wimpeln um 1 px durch
  for (let x = x0; x < x1; x++) {
    const inGap = hang.every((h) => x < h - 3 || x > h + 12) && x > hang[0] && x < hang[hang.length - 1] + 10;
    s.set(x, y + (inGap ? 1 : 0), 'inkSoft');
  }
  hang.forEach((hx, i) => {
    const r = WIMPEL[i % WIMPEL.length];
    const rows = [[0, 10], [0, 10], [1, 8], [2, 6], [3, 4], [4, 2]];
    rows.forEach(([o, w], j) => s.rect(hx + o, y + 2 + j, w, 1, r[2]));
    s.rect(hx, y + 2, 10, 1, r[1]);                                  // Saum unter der Schnur
    for (let j = 1; j < 6; j++) {
      const [o, w] = rows[j];
      s.set(hx + o, y + 2 + j, r[3]).set(hx + o + w - 1, y + 2 + j, r[1]);
    }
    s.set(hx + 2, y + 4, r[4]);
  });
}

// ---------------------------------------------------------------- Decke, Gesims, Dach, Giebel
function decke(s) {
  const x0 = X(LINKS), x1 = X(RECHTS), y = Y(DACH);
  s.rect(x0, y, x1 - x0, Y(DECKE) - y, 'slab');
  s.rect(x0, y, x1 - x0, 1, 'cream2');
  s.rect(x0, Y(DECKE) - 3, x1 - x0, 1, 'slabDark');
  s.rect(x0, Y(DECKE) - 2, x1 - x0, 2, 'slabDark');
  s.rect(x0, Y(DECKE) - 1, x1 - x0, 1, WAND_DD);
  // Balkenköpfe im Schnitt
  for (let x = x0 + 18; x < x1 - 10; x += 48) s.rect(x, y + 3, 6, 4, 'slabDark').rect(x, y + 3, 6, 1, 'stone3');
}

function gesims(s) {
  const x0 = X(LINKS - 6), x1 = X(RECHTS + 6), y = Y(DACH - 4);
  s.rect(x0 + 1, y, x1 - x0 - 2, 8, WAND);
  s.rect(x0 + 1, y, x1 - x0 - 2, 1, WAND_H);
  s.rect(x0, y + 1, x1 - x0, 1, WAND_H);
  s.rect(x0, y + 2, x1 - x0, 2, WAND);
  s.rect(x0, y + 3, x1 - x0, 1, WAND_D);
  // Zahnfries (Code: alle 12 ab x 14, 3×2)
  for (let x = LINKS - 2; x < RECHTS + 4; x += 12) {
    const hx = X(x);
    s.rect(hx, y + 4, 6, 4, WAND_D);
    s.rect(hx, y + 4, 1, 4, WAND).rect(hx + 5, y + 4, 1, 4, WAND_DD).rect(hx + 1, y + 7, 5, 1, WAND_DD);
  }
  // Unterkante des Überstands (außerhalb der Wände)
  s.rect(x0 + 1, y + 7, X(LINKS) - x0 - 1, 1, WAND_DD);
  s.rect(X(RECHTS), y + 7, x1 - X(RECHTS) - 1, 1, WAND_DD);
  s.set(x0, y + 1, null).set(x1 - 1, y + 1, null);
}

/** Eine Kupferstufe (logisch cx ± hw, Zeile y, 4 hoch): Licht oben, Falze, Schatten unten, dunkles Ende rechts. */
function kupferband(s, xL, xR, y, endR = true, endL = true) {
  const hx0 = X(xL), hx1 = X(xR), hy = Y(y);
  s.rect(hx0, hy, hx1 - hx0, 8, CU[3]);
  s.rect(hx0, hy, hx1 - hx0, 1, CU[4]);
  s.rect(hx0, hy + 6, hx1 - hx0, 1, CU[2]);
  s.rect(hx0, hy + 7, hx1 - hx0, 1, CU[1]);
  for (let x = hx0 + 7; x < hx1 - 4; x += 10) s.rect(x, hy + 2, 1, 4, CU[2]).set(x - 1, hy + 2, CU[4]); // Stehfalze
  if (endL) s.rect(hx0, hy + 1, 1, 5, CU[4]);
  if (endR) {
    s.rect(hx1 - 6, hy + 2, 6, 6, CU[2]);
    s.rect(hx1 - 2, hy + 2, 2, 6, CU[1]);
    s.rect(hx1 - 6, hy + 7, 6, 1, CU[1]);
  }
}

function giebel(s) {
  const bands = [];
  for (let i = 0; i < 9; i++) bands.push({ i, hw: 280 - i * 31, y: DACH - 8 - i * 4 });
  for (const b of bands) kupferband(s, CX - b.hw, CX + b.hw, b.y, true, b.i > 0);
  // Giebelfeld (Reihen 1–6) mit Steinlagen
  for (const b of bands) {
    if (b.i === 0 || b.i >= 7) continue;
    const fx0 = X(CX - b.hw + 26), fx1 = X(CX + b.hw - 26), fy = Y(b.y);
    s.rect(fx0, fy, fx1 - fx0, 8, WAND);
    s.rect(fx0, fy + 7, fx1 - fx0, 1, WAND_D);                       // Lagerfuge
    for (let x = fx0 + 10 + (b.i % 2) * 12; x < fx1 - 4; x += 24) s.rect(x, fy, 1, 7, WAND_D); // Stoßfugen
    s.rect(fx0, fy, 1, 8, WAND_H);                                    // Licht an der linken Kante
    s.rect(fx1 - 1, fy, 1, 8, WAND_D);
  }
  // Schlagschatten der Kupferstufen auf das Giebelfeld darunter
  for (const b of bands) {
    if (b.i < 2 || b.i >= 8) continue;
    const below = bands[b.i - 1];
    const fy = Y(below.y);
    const fx0 = X(CX - below.hw + 26), fx1 = X(CX + below.hw - 26);
    const lx0 = Math.max(fx0, X(CX - b.hw)), lx1 = Math.min(fx1, X(CX + b.hw));
    if (b.i < 7) {
      // nur unter den Kupferenden der Stufe b
      s.rect(Math.max(fx0, X(CX - b.hw)), fy, X(CX - b.hw + 26) - Math.max(fx0, X(CX - b.hw)), 1, WAND_D);
      s.rect(X(CX + b.hw - 26), fy, Math.min(fx1, X(CX + b.hw)) - X(CX + b.hw - 26), 1, WAND_D);
    } else {
      s.rect(lx0, fy, lx1 - lx0, 1, WAND_D);
    }
  }
  // First mit kleinem Steg (Code: R(cx−8, DACH−46, 16, 2, dachD), schwebt 4 px über der obersten Stufe)
  const fx = X(CX - 8), fy = Y(DACH - 46);
  s.rect(X(CX) - 10, fy + 4, 20, 8, CU[3]);                         // Sockel bis zur obersten Stufe
  s.rect(X(CX) - 10, fy + 4, 1, 8, CU[4]).rect(X(CX) + 7, fy + 4, 3, 8, CU[2]).rect(X(CX) + 9, fy + 4, 1, 8, CU[1]);
  s.circle(X(CX) - 0.5, fy - 3.5, 3, CU[1]);                       // kleine Kugel obendrauf
  s.shadeEllipse(X(CX) - 0.5, fy - 3.5, 2.4, 2.4, CU);
  s.rect(fx, fy, 32, 4, CU[2]);
  s.rect(fx + 1, fy, 30, 1, CU[3]);
  s.rect(fx, fy + 3, 32, 1, CU[1]);
  s.set(fx, fy, null).set(fx + 31, fy, null);
}

// Buch-Zeichen (aufgeschlagenes Bilderbuch wie ICON im Code: rote Decke, helle Seiten, blaues und grünes Bild), 18×13 HD
const BUCH = [
  '.oo............oo.',
  '.ohoo........oowo.',
  '.ohwwoo....oowwWo.',
  '.owwwwwo..owwwwWo.',
  '.owbBBwwoowwtTTWo.',
  '.owBBBwwoowwTTTWo.',
  '.owBBBwwoowwTTTWo.',
  '.owwwwwwoowwwwwWo.',
  '.owwwwwwoowwwwwWo.',
  'orrwwwwwoowwwwWrRo',
  'orrrrwwwoowwWRRRRo',
  '.oorrrrrrrRRRRRoo.',
  '...oooooooooooo...',
];

function giebelfenster(s) {
  const cx = X(CX) - 0.5, cy = Y(DACH - 24) - 0.5;
  // Rahmen (Holz, RAHMEN = wood1), rund, Licht oben links
  s.ellipse(cx, cy, 17.6, 17.6, WD[0]);
  s.shadeEllipse(cx, cy, 16.6, 16.6, [WD[0], WD[1], WD[1], WD[2], WD[3]]);
  // Nische (WAND_H) mit Schatten oben links
  s.ellipse(cx, cy, 12.6, 12.6, WAND_D);
  s.ellipse(cx + 1, cy + 1, 11.6, 11.6, WAND_H);
  s.ascii(BUCH, {
    o: 'red0', r: 'red2', R: 'red1', w: 'fire4', W: 'yellow3', h: 'white',
    b: 'blue3', B: 'blue2', t: 'teal3', T: 'teal2',
  }, X(CX) - 9, Y(DACH - 24) - 7);
}

// ---------------------------------------------------------------- Fenster (Teil, 18×32 logisch)
function fenster(nacht) {
  const f = new Sprite(36, 64);
  // Rahmen (oben gerundet wie im Code: oberer Teil 12 breit)
  const frameRows = [[8, 27], [6, 29], [4, 31], [3, 32]];
  frameRows.forEach(([a, b], j) => f.rect(a, j, b - a + 1, 1, WD[1]));
  f.rect(2, 4, 32, 56, WD[1]);
  // Glas
  const glas = nacht ? 'glassNight' : RAMPS.glass[2];
  const glasRows = [[10, 25], [8, 27], [6, 29], [5, 30]];
  glasRows.forEach(([a, b], j) => f.rect(a, 2 + j, b - a + 1, 1, glas));
  f.rect(4, 6, 28, 52, glas);
  // Schatten innen (unten, rechts je Scheibe)
  const dunkel = nacht ? 'night1' : RAMPS.glass[1];
  const hell = nacht ? 'night3' : RAMPS.glass[3];
  for (const [px0, px1] of [[4, 15], [20, 31]]) {
    for (const [py0, py1] of [[6, 27], [30, 57]]) {
      f.rect(px0, py1, px1 - px0 + 1, 1, dunkel);
      f.rect(px1, py0, 1, py1 - py0 + 1, dunkel);
      // Spiegelung: schräger Streifen
      for (let k = 0; k < 6; k++) f.set(px0 + 3 + k, py0 + 10 - k, hell).set(px0 + 4 + k, py0 + 10 - k, hell);
    }
  }
  // Sprosse und Kämpfer
  f.rect(16, 2, 4, 56, WD[1]);
  f.rect(16, 2, 1, 56, WD[2]);
  f.rect(4, 28, 28, 2, WD[1]);
  f.rect(4, 28, 28, 1, WD[2]);
  // Rahmenkanten: Licht oben links, Schatten unten rechts
  frameRows.forEach(([a], j) => f.set(a, j, WD[2]));
  f.rect(8, 0, 20, 1, WD[2]);
  f.rect(2, 4, 1, 56, WD[2]);
  f.rect(33, 4, 1, 56, 'walnut1');
  f.set(32, 3, 'walnut1').set(31, 2, 'walnut1');
  f.rect(4, 58, 28, 2, 'walnut1');
  if (nacht) {
    // drei Sterne wie im Code (x+3|y+5, x+12|y+9, x+4|y+20)
    f.sparkle(8, 10, 'fire4', 1, 'yellow3');
    f.rect(26, 18, 2, 2, 'fire4');
    f.sparkle(10, 41, 'fire4', 1, 'yellow3');
  } else {
    // Glanz wie im Code (x+3|y+4 und x+2|y+5..7)
    f.set(8, 8, 'white').set(9, 8, RAMPS.glass[4]);
    f.rect(6, 10, 1, 6, 'white');
    f.set(7, 10, RAMPS.glass[4]);
  }
  // Sims (Code: R(x−1, y+30, 18, 2, WAND_D))
  f.rect(0, 60, 36, 4, WAND_D);
  f.rect(0, 60, 36, 1, WAND_H);
  f.rect(1, 63, 34, 1, WAND_DD);
  f.set(0, 63, null).set(35, 63, null);
  f.rect(34, 61, 2, 2, WAND_DD);
  return f;
}

/** Fenster mit Schatten auf die Tapete ins Ortsbild setzen. */
function fensterInsBild(s, win) {
  for (const [x, y] of FENSTER) {
    const hx = X(x - 1), hy = Y(y);
    const paper = x > BOGEN ? [PAP_M, PAP_MS] : [PAP_L, PAP_L2];
    // Schlagschatten rechts und unter dem Sims
    for (let j = 4; j < 60; j++) if (s.get(hx + 36, hy + j) !== null) s.set(hx + 36, hy + j, paper[1]);
    s.rect(hx + 2, hy + 64, 34, 1, paper[1]);
    soft(s, hx + 3, hy + 65, 34, 1, paper[1], paper[0]);
    s.blit(win, hx, hy);
  }
}

// ---------------------------------------------------------------- zusammensetzen
function ortsbild(winTag) {
  const s = new Sprite(2 * BREITE, 2 * MAX_H);
  wiese(s);
  wege(s);
  busch(s, 8, [[5, 182, RAMPS.pink], [10, 184, RAMPS.yellow]]);
  busch(s, 552, [[550, 183, RAMPS.pink], [555, 181, RAMPS.cream]]);
  lesesaal(s);
  museum(s);
  boeden(s);
  waende(s);
  wimpel(s);
  decke(s);
  gesims(s);
  giebel(s);
  giebelfenster(s);
  fensterInsBild(s, winTag);
  return s;
}

const winTag = fenster(false), winNacht = fenster(true);
const bild = ortsbild(winTag);

const sheet = new SheetBuilder('ort-buecherei');
sheet.add('ort.buecherei', bild, { logical: [BREITE, MAX_H] });
sheet.add('ort.buecherei.fenster', winTag, { logical: [18, 32], pivot: { x: 2, y: 0 } });
sheet.add('ort.buecherei.fenster.nacht', winNacht, { logical: [18, 32], pivot: { x: 2, y: 0 } });
sheet.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) {
  // Ortsbild auf Taghimmel und mit Nachtschleier (Nachtfenster eingesetzt), dazu die Teile vergrößert
  const dir = join(tmpdir(), 'puppenstube-pixel');
  mkdirSync(dir, { recursive: true });
  const himmel = (sp, top, bot) => {
    const o = new Sprite(sp.w, sp.h);
    for (let y = 0; y < o.h; y++) o.rect(0, y, o.w, 1, y < o.h * 0.45 ? top : bot);
    return o.blit(sp);
  };
  himmel(bild, 'skyDayTop', 'skyDayBot').toPNG(join(dir, 'ort-buecherei-tag.png'), 1);
  const n = bild.clone();
  for (const [x, y] of FENSTER) n.blit(winNacht, X(x - 1), Y(y));
  himmel(n, 'skyNightTop', 'skyNightBot').night().toPNG(join(dir, 'ort-buecherei-nacht.png'), 1);
  himmel(bild, 'skyDayTop', 'skyDayBot').crop(0, 180, 640, 348).toPNG(join(dir, 'ort-buecherei-links-x2.png'), 2);
  himmel(bild, 'skyDayTop', 'skyDayBot').crop(480, 180, 640, 348).toPNG(join(dir, 'ort-buecherei-rechts-x2.png'), 2);
  contactSheet(join(dir, 'ort-buecherei-teile.png'), [winTag, winNacht], { scale: 4, cols: 4, night: true });
  console.log('Vorschau in ' + dir);
}
