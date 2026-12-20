// Ortsbild „Strand“ (Pack 45-strand, Ort 'strand') in HD: Blatt art/ort-strand.png + .json.
// Start: node src/packs/45-strand/art-src/ort-strand.mjs [--vorschau]
//
// Bestand (Frame → Herkunft im Code):
//   ort.strand              1120×528  00-pack.js backdrop() + huette(): fernes Meer bis zum Horizont (y 134),
//                                     Sand, nasser Sand mit ausgefranster Kante, flaches Wasser rechts einer
//                                     schrägen, sanft gewellten Uferlinie (uferX, gleiche Formel in 00-pack.js;
//                                     die alte Kulisse im Code behält die Kante UFER 446) mit Schaumsaum, Wasserfilm
//                                     und Wellenlinien, Düne (DUENE) mit Strandhafer (HAFER, Themenfarbe
//                                     gras/grasDunkel), Ferienhäuschen im Schnitt (Dach Themenfarbe dach, Decke,
//                                     Bretterwände, Muscheltapete, Bullauge, Holzboden, Balken, Schwelle; rechts
//                                     Türöffnung unter y 158), Steg ins Wasser (478–540), Wegweiser mit Muschel
//                                     (121–135). Himmel durchsichtig (L.sky = true). Pixel (0, 0) = logisch (0, −48).
//                                     Zusatz gegenüber heute: kleines Segelboot am Horizont (x ≈ 306), feine
//                                     Sandkörner und Windrippeln, Fugen in Dach, Brettern und Boden.
//   ort.strand.wasser       280×60    00-pack.js wasserVorn() (Render-Haken z 55): flaches Wasser vor den Figuren,
//                                     logisch 140×30 ab x 420 (WASSER_X), genau das Wasser des Ortsbilds ab y 186
//                                     mit heller Wasserlinie oben; links davon durchsichtig (Uferlinie). Pivot oben
//                                     links (0, 0) → zeichnen bei (WASSER_X, 186 + wob). Schaumpunkte bleiben Code.
//   ort.strand.maske.meer   1120×180  einfarbige Maske (water0) des sichtbaren Wassers im Ortsbild ab logisch y 126
//                                     (ohne Häuschen, Düne, Steg, Wegweiser, Sand): Abendtönung toenen() mit Alpha,
//                                     damit sie nicht als Band durch die Rückwand des Ferienzimmers scheint.
//   ort.strand.maske.wasser 280×60    dieselbe Maske für ort.strand.wasser.
//   ort.strand.delfin.auf   20×10     00-pack.js DELFIN_AUF (backdropDyn, A.map): Delfin steigt. Pivot (0, 0) =
//   ort.strand.delfin.ab    20×10     DELFIN_AB: Delfin fällt.               linke obere Ecke wie A.map(dx, dy).
//   ort.strand.moewe.0/.1   14×8      00-pack.js backdropDyn Möwen (auf = Flügel hoch, ab = Flügel flach),
//                                     Tag ort.strand.moewe (333 ms je Bild = 3 Hz wie heute). Pivot (2, 4) =
//                                     Punkt (mx, my) im Code.
// Bleibt Code (bewegt, halbtransparent): Glitzern, Tönung abends (toenen, über die Masken), Spülsaum am Ufer,
// Schaumpunkte, Leuchtturm-Lichtkegel, Laternen- und Budenlicht (leuchten). Nacht: kein eigenes Bild nötig (zeigt nichts anderes).
// Themenfarben: Strandhafer nur aus RAMPS.grass, Dach nur aus RAMPS.blue (beide Rampen kommen sonst nirgends
// im Bild vor), damit der Kern sie rampenweise umfärben kann (KEY-Rampen gibt es in tools/pixel noch nicht).
// Objekte des Packs (Strandkorb, Bude, Laterne, Bett …) zeichnet das Objektblatt, nicht dieses.
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Sprite, RAMPS, mix, NIGHT, NIGHT_ALPHA } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// Maße aus 00-pack.js (logisch)
const BREITE = 560, BODEN = 190, TOP = 48, MAX_H = 264;
const SW = 2 * BREITE, SH = 2 * MAX_H;
const X = (lx) => Math.round(2 * lx);
const Y = (ly) => Math.round(2 * (ly + TOP));

const SAND = RAMPS.sand, WOOD = RAMPS.wood, POR = RAMPS.porcelain, DACH = RAMPS.blue, GRAS = RAMPS.grass;
const TEAL = RAMPS.teal, GLAS = RAMPS.glass, SKY = RAMPS.sky, ORANGE = RAMPS.orange;

// Fester Zufall (gleiches Bild bei jedem Lauf)
const hash = (n) => {
  let h = (n * 374761393 + 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// Strandhafer und Düne (aus 00-pack.js)
const HAFER = [[108, 172], [126, 164], [140, 160], [156, 157], [170, 160], [186, 165], [200, 171]];

// ---------------------------------------------------------------------------------------- Meer
function meer(s) {
  const y0 = Y(107), y1 = Y(176);
  s.rect(0, y0, SW, y1 - y0, SKY[2]);
  s.rect(0, y0, SW, 2, SKY[0]);                    // Horizontlinie
  s.rect(0, y0 + 2, SW, 5, GLAS[1]);               // dunkleres Band am Horizont (heute MEER_F2)
  s.dither(0, y0 + 7, SW, 2, GLAS[1], { only: SKY[2] });
  // flacher, türkiser Saum vor dem Ufer
  s.rect(0, y1 - 10, SW, 10, TEAL[4]);
  s.dither(0, y1 - 12, SW, 2, TEAL[4], { only: SKY[2] });
  for (let x = 0; x < SW; x += 2) {                // Brandung: unterbrochene Schaumlinie
    if (hash(x * 7 + 3) < 0.72) s.rect(x, y1 - 4, 2, 1, 'white');
  }
  s.rect(0, y1 - 3, SW, 1, TEAL[4]);
  // Wellenstriche wie heute (16 Stück), dazu feinere in HD
  for (let i = 0; i < 32; i++) {
    const x = X((i * 61 + 13) % BREITE), y = Y(114 + ((i * 7) % 54)), w = 2 * (4 + (i % 3));
    s.rect(x + 1, y, w - 2, 1, SKY[3]);
    s.rect(x, y + 1, w, 1, GLAS[1]);
  }
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(hash(i + 101) * (SW - 8)), y = y0 + 14 + Math.floor(hash(i + 202) * 52);
    s.rect(x, y, 3 + (i % 3), 1, i % 2 ? GLAS[1] : SKY[3]);
  }
  segelboot(s, X(306), y0 + 2);
  // Zwei kleine Inseln hinter den springenden Delfinen.
  for (const [lx, ly, breit] of [[172, 115, 44], [455, 119, 62]]) {
    const x = X(lx), y = Y(ly);
    s.ellipse(x, y, breit + 8, 5, TEAL[4]).ellipse(x, y - 3, breit, 6, SAND[3]);
    s.ellipse(x, y - 5, breit - 5, 6, SAND[4]);
    for (let i = -2; i < 3; i++) s.ellipse(x + i * 10, y - 10, 12, 9 - Math.abs(i) * 2, GRAS[3]);
    for (const dir of [-1, 1]) {
      const tx = x + dir * 22, ty = y - (dir > 0 ? 41 : 31);
      for (let k = 0; k < 4; k++) s.line(tx + k, ty, x + k + dir * 11, y - 6, WOOD[k === 0 ? 1 : 2]);
      for (const side of [-1, 1]) for (const [len, rise] of [[9, 12], [18, 7], [15, -3]]) {
        s.poly([[tx, ty], [tx + side * Math.round(len * 0.6), ty - rise - 3],
          [tx + side * len, ty - rise + 4], [tx + side * Math.round(len * 0.6), ty - rise + 2]],
        GRAS[rise < 0 ? 1 : 2]);
      }
    }
    s.rect(x - breit + 3, y + 4, breit * 2 - 5, 1, 'white');
  }
}

/** Kleines Segelboot ganz hinten auf dem Horizont (Kulisse: hell, ohne Umriss). Fuß bei (x, y). */
function segelboot(s, x, y) {
  s.rect(x + 7, y - 15, 1, 13, 'birch1');                                  // Mast
  s.poly([[x + 8, y - 15], [x + 8, y - 3], [x + 15, y - 3]], 'cream3');    // Großsegel
  s.line(x + 9, y - 13, x + 14, y - 4, 'cream1');
  s.poly([[x + 6, y - 12], [x + 6, y - 3], [x + 1, y - 3]], 'cream2');     // Vorsegel
  s.rect(x, y - 2, 17, 2, 'coral3');                                       // Rumpf
  s.rect(x + 1, y, 15, 1, 'coral2');
  s.set(x + 8, y - 16, 'coral2');                                          // Wimpel
}

// ---------------------------------------------------------------------------------------- Ufer
/**
 * Uferlinie rechts (logisch; dieselbe Formel steht in 00-pack.js uferX): läuft schräg von hinten links nach vorn
 * rechts und ist sanft gewellt, damit das Wasser wie Brandung am Strand aussieht und nicht wie ein Becken.
 * Links davon nasser Sand, rechts flaches Wasser. Am Boden (y 190) liegt sie bei x ≈ 429: die Flaschenpost liegt am
 * Spülsaum, die Badestelle (ab 440) im Wasser.
 */
const uferX = (ly) => 418 + (ly - 176) * 0.8 + 2.5 * Math.sin((ly - 176) * 0.45);
const uferHD = (y) => Math.round(2 * uferX(y / 2 - TOP));
const WASSER_X = 420;                              // linke Kante von ort.strand.wasser (logisch), links vom Saum

// ---------------------------------------------------------------------------------------- Sand
/** Linke Kante des nassen Sands je HD-Zeile: folgt der Uferlinie, ausgefranst wie heute (10 Stufen zu 4 px). */
function nassKante(y) {
  const ly = (y / 2) - TOP;
  const xs = [];
  for (let k = 0; k < 11; k++) xs.push(((k * 5) % 11) - k);
  const f = Math.max(0, (ly - 177) / 4);
  const k = Math.min(9, Math.floor(f)), t = Math.min(1, f - k);
  const off = xs[k] + (xs[k + 1] - xs[k]) * t * t * (3 - 2 * t);
  return Math.round(2 * (uferX(ly) - 36 + off) + (hash(y * 3) < 0.5 ? 0 : 1));
}

function sand(s) {
  const y0 = Y(176);
  s.rect(0, y0, SW, SH - y0, SAND[2]);
  s.rect(0, y0, SW, 2, SAND[3]);
  s.dither(0, y0 + 2, SW, 2, SAND[3], { only: SAND[2] });
  // nasser Sand zum Wasser hin
  for (let y = y0 + 2; y < SH; y++) {
    const bx = nassKante(y);
    s.rect(bx, y, uferHD(y) - bx, 1, SAND[1]);
    s.dither(bx - 2, y, 2, 1, SAND[1], { only: SAND[2] });
  }
  for (let i = 0; i < 9; i++) {                    // nasser Glanz
    const y = y0 + 8 + i * 8, bx = nassKante(y);
    s.rect(bx + 10 + Math.floor(hash(i + 40) * 20), y, 6 + (i % 3) * 2, 1, SAND[2]);
  }
  // Körnchen (heute 34 Punkte) + feinere
  for (let i = 0; i < 34; i++) {
    const x = X(((i * 37 + 5) % 420) + 4), y = Y(180 + ((i * 13) % 34));
    s.set(x, y, SAND[3]).set(x + 1, y + 1, SAND[1]);
  }
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(hash(i + 500) * (X(390))), y = y0 + 6 + Math.floor(hash(i + 900) * (SH - y0 - 8));
    if (s.get(x, y) === SAND[2]) s.set(x, y, i % 3 ? SAND[1] : SAND[3]);
  }
  // Windrippeln
  for (let i = 0; i < 11; i++) {
    const x = 230 + Math.floor(hash(i + 70) * 520), y = y0 + 14 + Math.floor(hash(i + 80) * 56);
    if (x > nassKante(y) - 20) continue;
    s.rect(x + 1, y, 5, 1, SAND[1]).set(x, y - 1, SAND[1]).set(x + 6, y - 1, SAND[1]);
    s.rect(x + 1, y - 1, 5, 1, SAND[3]);
  }
}

// ---------------------------------------------------------------------------------------- Wasser
/**
 * Flaches Wasser rechts der Uferlinie (heute WASSER, WASSER_L): am Ufer hell und flach, weiter draußen
 * türkis; Schaumsaum an der Kante, davor ein dünner Wasserfilm auf dem nassen Sand, zwei Wellenlinien parallel
 * zum Ufer und Lichtkringel. Kein Grund-Streifen mehr (wirkte wie ein Beckenboden). Zeichnet nur Wasser (auch in
 * ein leeres Bild: daraus entstehen Wasser vorn und die Masken).
 */
function wasser(s) {
  const y0 = Y(176);
  for (let y = y0; y < SH; y++) {
    const ux = uferHD(y), dy = y - y0;
    for (let x = ux; x < SW; x++) {
      const d = x - ux;
      let c = TEAL[3];
      if (dy < 2 || d < 4) c = TEAL[4];                                   // Oberkante, flacher Rand
      else if ((dy < 4 || d < 12) && (x + y) % 2 === 0) c = TEAL[4];       // weicher Übergang
      s.set(x, y, c);
    }
    // Wellenlinien parallel zum Ufer (unterbrochen)
    for (const [d0, seed] of [[18, 300], [42, 700]]) {
      const r = hash(y + seed);
      if (dy > 3 && r < 0.62) s.rect(ux + d0, y, 2, 1, r < 0.12 ? 'white' : TEAL[4]);
    }
    // Schaumsaum an der Kante, davor ein Wasserfilm auf dem nassen Sand (Schachbrett, nach links dünner)
    const r = hash(y * 5 + 11);
    if (r < 0.82) s.rect(ux - 1, y, r < 0.3 ? 3 : 2, 1, 'white');
    for (let x = ux - 7; x < ux - 1; x++) {
      if ((x + y) % 2 !== 0) continue;
      if (x < ux - 4 && (x + 2 * y) % 4 !== 0) continue;
      s.set(x, y, TEAL[4]);
    }
  }
  // Lichtkringel draußen
  for (let i = 0; i < 18; i++) {
    const y = y0 + 8 + Math.floor(hash(i * 17 + 5) * (SH - y0 - 12));
    const x0 = uferHD(y) + 24, x = x0 + Math.floor(hash(i * 13 + 9) * (SW - x0 - 8));
    if (x < SW - 6) s.rect(x, y, 4 + (i % 3) * 2, 1, TEAL[4]);
  }
}

function steg(s) {
  const x0 = X(478), x1 = X(540), y = Y(181);       // Deck 956…1080, 458…464
  for (let k = 0; k < 6; k++) {                     // Pfähle: über Wasser Holz, darunter grünlich
    const px = X(480 + k * 11), py0 = y + 6, py1 = Y(212);
    const wl = Y(186);
    for (let yy = py0; yy < py1; yy++) {
      const r = yy < wl ? WOOD : TEAL;
      s.set(px, yy, r[3]).set(px + 1, yy, r[2]).set(px + 2, yy, r[1]).set(px + 3, yy, r[0]);
    }
    s.rect(px - 1, wl, 6, 1, TEAL[4]);              // Wasserring
  }
  s.rect(x0, y + 6, x1 - x0, 2, TEAL[2]);           // Schatten unter dem Deck
  s.rect(x0, y, x1 - x0, 2, WOOD[3]);
  s.rect(x0, y + 2, x1 - x0, 3, WOOD[2]);
  s.rect(x0, y + 5, x1 - x0, 1, WOOD[1]);
  for (let bx = x0 + 9; bx < x1 - 2; bx += 10) s.rect(bx, y + 2, 1, 3, WOOD[1]).set(bx + 1, y + 2, WOOD[3]);
  s.rect(x0, y, 1, 6, WOOD[0]).rect(x1 - 1, y, 1, 6, WOOD[0]);
  s.set(x0 + 2, y, WOOD[4]);
}

// ---------------------------------------------------------------------------------------- Düne
const DUENE_X0 = X(100), DUENE_X1 = X(214), DUENE_CX = X(157);
/** Oberkante der Düne je HD-Spalte (heute Stufen 157 … 172), weich gerundet. */
function dueneTop(x) {
  const d = Math.abs(x + 0.5 - DUENE_CX);
  const top = Y(157), base = Y(176) + 2;
  if (d <= 22) return top + Math.round((d / 22) ** 2 * 2);
  const t = Math.min(1, (d - 22) / (DUENE_CX - DUENE_X0 - 22));
  const smooth = t * t * (3 - 2 * t);
  return Math.round(top + 2 + (base - top - 2) * (0.55 * t + 0.45 * smooth));
}

function duene(s) {
  const yb = Y(176) + 2;
  for (let x = DUENE_X0 - 4; x < DUENE_X1 + 4; x++) {
    const yt = dueneTop(x);
    if (yt >= yb) continue;
    s.rect(x, yt, 1, yb - yt, SAND[2]);
  }
  // Licht von oben links: helle Kante, rechte Flanke im Schatten
  for (let x = DUENE_X0 - 4; x < DUENE_X1 + 4; x++) {
    const yt = dueneTop(x);
    if (yt >= yb) continue;
    const rechts = x > DUENE_CX + 6;
    s.rect(x, yt, 1, 2, rechts ? SAND[3] : SAND[4]);
    if (!rechts) s.set(x, yt + 2, SAND[3]);
    for (let y = yt + 2; y < yb; y++) {          // Schattenseite rechts vom Grat, Grenze schräg nach unten
      const g = DUENE_CX + 14 + (y - Y(157)) * 1.3;
      if ((x > g + 1 || (x > g - 1 && (x + y) % 2)) && s.get(x, y) === SAND[2]) s.set(x, y, SAND[1]);
    }
  }
  s.dither(DUENE_X0 - 4, yb - 2, DUENE_X1 - DUENE_X0 + 8, 2, SAND[3], { only: SAND[2] });
  // Windrippeln auf der Düne
  for (const [rx, ry, w] of [[252, 432, 7], [288, 424, 8], [330, 428, 6], [360, 438, 7]]) {
    s.rect(rx, ry, w, 1, SAND[1]).rect(rx + 1, ry - 1, w - 2, 1, SAND[3]);
  }
  for (const [hx, hy] of HAFER) hafer(s, X(hx), dueneTop(X(hx)) + 1, hx);
}

/** Büschel Strandhafer (Themenfarbe gras/grasDunkel → nur RAMPS.grass). Fuß bei (x, y). */
function hafer(s, x, y, seed) {
  const halme = [[-4, 8, -3, 1], [-2, 12, -2, 2], [0, 15, 0, 2], [1, 11, 2, 1], [3, 13, 3, 3], [5, 8, 4, 1]];
  for (let i = 0; i < halme.length; i++) {
    const [dx, h, lean, tone] = halme[i];
    const hh = h - Math.floor(hash(seed * 11 + i) * 3);
    s.line(x + dx, y, x + dx + lean, y - hh, GRAS[tone]);
    if (tone === 2) s.set(x + dx + Math.round(lean / 2), y - Math.round(hh / 2), GRAS[3]);
  }
  s.set(x - 1, y - 14 + Math.floor(hash(seed) * 3), GRAS[4]);
  s.rect(x - 5, y, 11, 1, GRAS[1]);
}

// ---------------------------------------------------------------------------------------- Häuschen
function dach(s) {
  const y0 = Y(98), y1 = Y(120);                   // 292 … 336
  for (let y = y0; y < y1; y++) {
    const xl = Math.max(0, Math.round(80 - (y - y0) * 80 / 42)), xr = 208 - Math.max(0, Math.round(80 - (y - y0) * 80 / 42));
    const xr2 = Math.min(208, xr);
    s.rect(xl, y, xr2 - xl, 1, DACH[3]);
    // Schindeln: alle 6 Zeilen eine Fuge, senkrechte Fugen versetzt
    const row = Math.floor((y - y0 - 2) / 6), inRow = (y - y0 - 2) % 6;
    if (y >= y0 + 2) {
      if (inRow === 5) s.rect(xl, y, xr2 - xl, 1, DACH[2]);
      else for (let x = xl + 2; x < xr2 - 2; x++) {
        if ((x + row * 6) % 12 === 0) s.set(x, y, DACH[2]);
        else if ((x + row * 6) % 12 === 1 && inRow < 2) s.set(x, y, DACH[4]);
      }
    }
    // Kanten: links im Licht, rechts im Schatten
    if (xl > 0) s.set(xl, y, DACH[2]).set(xl + 1, y, DACH[4]);
    s.rect(xr2 - 2, y, 2, 1, DACH[1]);
  }
  s.rect(80, y0, 48, 2, DACH[4]);                  // First (heute DACH_L)
  s.rect(82, y0 - 1, 44, 1, DACH[2]);
  s.set(80, y0, DACH[2]).set(127, y0, DACH[1]);
  s.rect(0, y1, 208, 2, DACH[1]);                  // Traufe (heute DACH_D)
  s.rect(0, y1 + 1, 208, 1, DACH[0]);
}

function wandBretter(s, x, y, w, h, licht) {
  s.rect(x, y, w, h, POR[2]);
  for (let yy = y + 10; yy < y + h; yy += 12) s.rect(x, yy, w, 1, POR[1]);
  s.rect(licht ? x : x + w - 1, y, 1, h, POR[0]);
  s.rect(licht ? x + 1 : x + w - 2, y, 1, h, licht ? POR[3] : POR[1]);
}

/** Kleine Jakobsmuschel als Tapetenmuster (7×5). */
function tapetenMuschel(s, cx, cy) {
  s.rect(cx - 1, cy - 2, 3, 1, GLAS[2]);
  s.rect(cx - 2, cy - 1, 5, 2, GLAS[2]);
  s.set(cx - 1, cy - 1, SKY[2]).set(cx + 1, cy - 1, SKY[2]).set(cx, cy, SKY[2]);
  s.rect(cx - 3, cy, 1, 1, GLAS[2]).rect(cx + 3, cy, 1, 1, GLAS[2]);
  s.set(cx, cy + 1, GLAS[2]);
}

function bullauge(s, cx, cy) {
  s.circle(cx, cy, 12, WOOD[0]);
  s.circle(cx, cy, 11, WOOD[2]);
  // Rahmen schattieren: oben links hell, unten rechts dunkel
  for (let y = cy - 12; y <= cy + 12; y++) for (let x = cx - 12; x <= cx + 12; x++) {
    if (s.get(x, y) !== WOOD[2]) continue;
    const d = (x - cx) + (y - cy);
    if (d < -9) s.set(x, y, WOOD[3]);
    else if (d > 9) s.set(x, y, WOOD[1]);
  }
  s.circle(cx, cy, 8, WOOD[1]);
  s.circle(cx, cy, 7, GLAS[3]);                    // Glas: oben Himmel …
  for (let y = cy + 1; y <= cy + 8; y++) for (let x = cx - 8; x <= cx + 8; x++) {
    if (s.get(x, y) === GLAS[3]) s.set(x, y, y === cy + 1 ? SKY[0] : y < cy + 4 ? GLAS[1] : SKY[2]);   // … unten Meer
  }
  s.set(cx - 4, cy - 4, 'white').set(cx - 3, cy - 5, 'white').set(cx - 5, cy - 3, 'white').set(cx - 2, cy - 5, GLAS[4]);
  for (const [dx, dy] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) s.set(cx + dx, cy + dy, 'gold3').set(cx + dx + 1, cy + dy + 1, 'gold1');
}

function huette(s) {
  dach(s);
  // Decke
  s.rect(X(4), Y(121), X(96), 8, 'slab');
  s.rect(X(4), Y(121), X(96), 1, 'cream3');
  s.rect(X(4), Y(121) + 8, X(96), 2, 'slabDark');
  // Tapete mit Muscheln
  const tx0 = X(8), tx1 = X(96), ty0 = Y(126), ty1 = Y(187);
  s.rect(tx0, ty0, tx1 - tx0, ty1 - ty0, SKY[3]);
  s.rect(tx0, ty0, tx1 - tx0, 2, SKY[2]);
  s.dither(tx0, ty0 + 2, tx1 - tx0, 2, SKY[2], { only: SKY[3] });
  for (let r = 0; r < 5; r++) {
    for (let k = 0; k < 7; k++) {
      const sx = 12 + k * 12 + (r % 2) * 6, sy = 133 + r * 11;
      if (sx + 2 >= 96) continue;
      tapetenMuschel(s, X(sx) + 2, Y(sy));
    }
  }
  // Fußleiste
  s.rect(tx0, ty1 - 6, tx1 - tx0, 6, POR[2]);
  s.rect(tx0, ty1 - 6, tx1 - tx0, 1, POR[4]);
  s.rect(tx0, ty1 - 1, tx1 - tx0, 1, POR[1]);
  bullauge(s, X(78), Y(142));
  // Wände aus Brettern (links ganz, rechts nur über der Türöffnung)
  wandBretter(s, X(2), Y(121), X(6), Y(190) - Y(121), true);
  wandBretter(s, X(96), Y(121), X(6), Y(158) - Y(121), false);
  s.rect(X(96), Y(157), X(6), 2, WOOD[1]);         // Sturz über der Tür (heute inkSoft)
  s.rect(X(96), Y(157) + 2, X(6), 1, WOOD[0]);
  s.rect(X(8), Y(126), 2, Y(187) - Y(126), SKY[2]); // Schatten der Wand auf der Tapete
  // Holzboden, Balken, Schwelle
  const fy = Y(187);
  s.rect(tx0, fy, tx1 - tx0, 2, WOOD[3]);
  s.rect(tx0, fy + 2, tx1 - tx0, 3, WOOD[2]);
  s.rect(tx0, fy + 5, tx1 - tx0, 1, WOOD[1]);
  for (let bx = tx0 + 21; bx < tx1; bx += 24) s.rect(bx, fy + 2, 1, 3, WOOD[1]);
  s.rect(X(2), Y(190), X(100), 3, WOOD[1]);
  s.rect(X(2), Y(190) + 3, X(100), 1, WOOD[0]);
  s.rect(X(100), Y(188), X(8), 1, WOOD[4]);
  s.rect(X(100), Y(188) + 1, X(8), 2, WOOD[3]);
  s.rect(X(100), Y(188) + 3, X(8), 1, WOOD[2]);
  s.rect(X(2), Y(192), X(100), 2, SAND[1]);         // Schatten auf dem Sand
  s.dither(X(2), Y(192) + 2, X(100), 1, SAND[1], { only: SAND[2] });
}

// ---------------------------------------------------------------------------------------- Wegweiser
/** Wegweiser mit Muschel (heute Pfahl 127/170 und Brett 121/162 14×9). */
function wegweiser(s) {
  const t = new Sprite(40, 70);                    // lokal, Ursprung = X(115), Y(158)
  const ox = X(115), oy = Y(158);
  t.part((p) => {
    p.rect(X(127) - ox, Y(170) - oy, 4, Y(190) - Y(170), WOOD[1]);
    p.rect(X(127) - ox, Y(170) - oy, 1, Y(190) - Y(170), WOOD[2]);
  }, WOOD);
  t.part((p) => {
    p.rect(X(121) - ox + 1, Y(162) - oy + 1, 26, 16, WOOD[3]);
    p.shadeShape(WOOD[3], WOOD, { depth: 1, highlight: 1 });
    p.rect(X(121) - ox + 2, Y(162) - oy + 8, 24, 1, WOOD[2]);      // Fuge zwischen zwei Brettern
    // Jakobsmuschel 12×10
    const cx = X(121) - ox + 14, cy = Y(162) - oy + 12;
    for (let y = cy - 6; y <= cy; y++) for (let x = cx - 6; x <= cx + 5; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      if ((dx * dx) / 36 + (dy * dy) / 42 > 1) continue;
      const rib = Math.floor((Math.atan2(dx, -dy) + Math.PI / 2) / (Math.PI / 6)) % 2;
      p.set(x, y, rib ? ORANGE[2] : ORANGE[3]);
    }
    p.rect(cx - 2, cy + 1, 4, 1, ORANGE[1]).rect(cx - 3, cy + 2, 6, 1, ORANGE[1]);
    p.set(cx - 3, cy - 4, ORANGE[4]);
  }, WOOD);
  // Sand häufelt sich am Fuß
  t.rect(X(127) - ox - 3, Y(190) - oy - 1, 10, 1, SAND[1]);
  s.blit(t, ox, oy);
  for (let x = X(127) - 4; x < X(127) + 8; x++) if (s.get(x, Y(190) - 1) === SAND[1]) s.set(x, Y(190), SAND[1]);
}

// ---------------------------------------------------------------------------------------- Bewegtes
// Delfine aus 00-pack.js (10×5 logisch), per Scale2x auf 20×10 geglättet
const DELFIN_AUF = ['.......dd.', '.....dddd.', '..dddddw..', '.dddddd...', 'd..d......'];
const DELFIN_AB = ['.d........', '..dddd....', '...ddddwd.', '.....ddddd', '.......d..'];

/** Scale2x (EPX): verdoppelt eine Zeichenkarte und rundet Treppen ab. */
function scale2x(rows) {
  const h = rows.length, w = rows[0].length;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '.' : rows[y][x]);
  const out = Array.from({ length: 2 * h }, () => new Array(2 * w).fill('.'));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const P = at(x, y), A = at(x, y - 1), B = at(x + 1, y), Cc = at(x - 1, y), D = at(x, y + 1);
    let e0 = P, e1 = P, e2 = P, e3 = P;
    if (Cc === A && Cc !== D && A !== B) e0 = A;
    if (A === B && A !== Cc && B !== D) e1 = B;
    if (D === Cc && D !== B && Cc !== A) e2 = Cc;
    if (B === D && B !== A && D !== Cc) e3 = D;
    out[2 * y][2 * x] = e0; out[2 * y][2 * x + 1] = e1; out[2 * y + 1][2 * x] = e2; out[2 * y + 1][2 * x + 1] = e3;
  }
  return out.map((r) => r.join(''));
}

/** Delfin (fern, hell, ohne Umriss): Rücken dunkler, Bauch hell, Auge. steigt = Kopf oben rechts. */
function delfin(steigt) {
  const map = scale2x((steigt ? DELFIN_AUF : DELFIN_AB).map((r) => r.replace(/w/g, 'd')));
  const s = new Sprite(20, 10);
  s.ascii(map, { d: SKY[0] });
  const body = s.clone();
  for (let y = 0; y < 10; y++) for (let x = 0; x < 20; x++) {
    if (body.get(x, y) === null) continue;
    if (body.get(x, y - 1) === null && body.get(x, y + 1) !== null) s.set(x, y, GLAS[0]);   // Rücken
    else if (body.get(x, y + 1) === null && body.get(x, y - 1) !== null && x > 3) s.set(x, y, GLAS[3]);   // Bauch
  }
  if (steigt) s.set(15, 2, 'charcoal2').set(15, 1, 'white');
  else s.set(15, 5, 'charcoal2').set(14, 5, 'white');
  return s;
}

/** Möwe 14×8; Punkt (mx, my) des Codes liegt bei (2, 4). n = 0: Flügel hoch, 1: Flügel flach. */
const MOEWE = [
  ['s............s', '.sW........Ws.', '..WW......WW..', '...WW....WW...', '....WWWWWWWy..', '......gg......', '..............', '..............'],
  ['..............', '..............', '..............', '...WW....WW...', '..WWWWWWWWWWy.', '.s....gg....s.', 's............s', '..............'],
];
function moewe(n) {
  return new Sprite(14, 8).ascii(MOEWE[n], { W: 'white', g: 'steel3', s: 'steel1', y: 'yellow2' });
}

// ---------------------------------------------------------------------------------------- Blatt
function ortsbild() {
  const s = new Sprite(SW, SH);
  meer(s);
  sand(s);
  wasser(s);
  steg(s);
  duene(s);
  huette(s);
  wegweiser(s);
  return s;
}

/** Nur Meer und Wasser (ohne Sand, Steg, Düne, Häuschen): Vorlage für Wasser vorn und die Masken. */
function wasserSchicht() {
  const s = new Sprite(SW, SH);
  meer(s);
  wasser(s);
  return s;
}

/** Alles, was vor dem Wasser steht (Steg, Düne, Häuschen, Wegweiser): dort bleibt die Maske leer. */
function verdeckt() {
  const s = new Sprite(SW, SH);
  steg(s);
  duene(s);
  huette(s);
  wegweiser(s);
  return s;
}

/** Wasser vor den Figuren: genau das Wasser des Ortsbilds ab y 186, oben eine helle Wasserlinie (dort waten sie). */
function wasserVorn(schicht) {
  const x0 = X(WASSER_X), y0 = Y(186);
  const s = schicht.crop(x0, y0, SW - x0, 60);
  for (let y = 0; y < 2; y++) {
    const ux = uferHD(y0 + y) - x0;
    for (let x = ux + 1; x < s.w; x++) if (y === 0 || x % 2 === 0) s.set(x, y, TEAL[4]);
  }
  return s;
}

/** Einfarbige Maske (Abendtönung des Wassers in 00-pack.js toenen): deckend, wo src Wasser zeigt und nichts davor steht. */
const MASKE = 'water0';
function maske(src, cover, x0, y0, w, h) {
  const m = new Sprite(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (src.get(x0 + x, y0 + y) !== null && (!cover || cover.get(x0 + x, y0 + y) === null)) m.set(x, y, MASKE);
  }
  return m;
}

const bild = ortsbild();
const schicht = wasserSchicht();
const vorn = wasserVorn(schicht);
const MASKE_Y = 84;                                // Palmspitzen der Inseln
const sheet = new SheetBuilder('ort-strand');
sheet.add('ort.strand', bild, { logical: [BREITE, MAX_H] });
sheet.add('ort.strand.wasser', vorn, { logical: [BREITE - WASSER_X, 30], pivot: { x: 0, y: 0 } });
sheet.add('ort.strand.maske.meer', maske(schicht, verdeckt(), 0, Y(MASKE_Y), SW, SH - Y(MASKE_Y)),
  { logical: [BREITE, MAX_H - TOP - MASKE_Y], pivot: { x: 0, y: 0 } });
sheet.add('ort.strand.maske.wasser', maske(vorn, null, 0, 0, vorn.w, vorn.h), { logical: [BREITE - WASSER_X, 30], pivot: { x: 0, y: 0 } });
sheet.add('ort.strand.delfin.auf', delfin(true), { pivot: { x: 0, y: 0 } });
sheet.add('ort.strand.delfin.ab', delfin(false), { pivot: { x: 0, y: 0 } });
sheet.add('ort.strand.moewe.0', moewe(0), { tag: 'ort.strand.moewe', duration: 333, pivot: { x: 2, y: 4 } });
sheet.add('ort.strand.moewe.1', moewe(1), { tag: 'ort.strand.moewe', duration: 333, pivot: { x: 2, y: 4 } });
sheet.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) vorschau();

/** Prüfbilder: ganzer Ort über Taghimmel und als Nacht, dazu Ausschnitte 3× (nicht nach art/). */
function vorschau() {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const himmel = (nacht) => {
    const h = new Sprite(SW, SH);
    for (let y = 0; y < SH; y++) {
      const t = Math.min(1, y / Y(107));
      h.rect(0, y, SW, 1, nacht ? mix('skyNightTop', 'skyNightBot', t) : mix('skyDayTop', 'skyDayBot', t));
    }
    return h;
  };
  const szene = (nacht) => {
    const h = himmel(nacht);
    h.blit(bild, 0, 0);
    h.blit(delfin(true), X(240), Y(144));
    h.blit(delfin(false), X(400), Y(146));
    h.blit(moewe(0), X(200) - 2, Y(60) - 4);
    h.blit(moewe(1), X(330) - 2, Y(72) - 4);
    h.blit(vorn, X(WASSER_X), Y(186));
    return nacht ? h.night(NIGHT_ALPHA, NIGHT) : h;
  };
  const tag = szene(false);
  tag.toPNG(join(dir, 'ort-strand-tag.png'), 1);
  szene(true).toPNG(join(dir, 'ort-strand-nacht.png'), 1);
  tag.crop(0, 270, 460, 258).toPNG(join(dir, 'ort-strand-zoom-links.png'), 3);
  tag.crop(400, 280, 460, 248).toPNG(join(dir, 'ort-strand-zoom-mitte.png'), 3);
  tag.crop(760, 330, 360, 198).toPNG(join(dir, 'ort-strand-zoom-rechts.png'), 3);
  const klein = new Sprite(80, 24);
  klein.rect(0, 0, 80, 24, 'skyDayBot');
  klein.blit(delfin(true), 2, 2).blit(delfin(false), 26, 2).blit(moewe(0), 50, 2).blit(moewe(1), 64, 2);
  klein.toPNG(join(dir, 'ort-strand-teile.png'), 8);
  console.log(`Vorschau: ${dir}\\ort-strand-*.png`);
}
