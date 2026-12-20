// Ortsbild „Spielplatz im Park“ (plan/04 §7): HD-Nachbau von backdrop() aus 10-ort.js, dazu die
// Schmetterlinge aus backdropDyn() als Teil-Frames und das Ortssymbol. Start:
//   node src/packs/40-spielplatz/art-src/ort-spielplatz.mjs [--vorschau]
// schreibt art/ort-spielplatz.png + .json; --vorschau legt Tag-/Nacht-Bilder in %TEMP%/puppenstube-pixel/.
//
// Frame-Name → Herkunft (10-ort.js)
//   ort.spielplatz                 1000×528 (2·L.width 500 × 2·MAX_H 264), Anker unten links. Pixelzeile 0 ist
//                                  logisch y = −48 (TOP), Bodenlinie BODEN 190 → Zeile 476, Unterkante 216 → 528.
//                                  Inhalt = backdrop(): 3 ferne Hügel [cx 70/250/420, Breite 150/124/160, oben 138,
//                                  volle Breite ab 168], 7 ferne Bäume (bx = 30 + i·72 + (i%2)·14, by = 150 + (i%3)·4,
//                                  Krone 10×14, Stamm 2 breit), Holzzaun (Latten alle 14 px ab x 4, 175–190,
//                                  Querlatten 178/184), Hecke hinter dem Teich (366–450, oben 174–180), Wiese ab 190
//                                  (vorn 206–216 dunkler), Sandfläche 60–332 × 190–197 mit Holzkanten 58/332,
//                                  Kiesweg 200–204 über die ganze Breite, Büschel und Blümchen (gleiche Stellen).
//                                  Himmel (oberhalb der Hügel) bleibt durchsichtig: L.sky = true, der Kern malt ihn.
//                                  Keine Nachtfassung: Nacht ist der Kern-Schleier; Laternenlicht und Glühwürmchen
//                                  (render-Hook licht) bleiben Code.
//   ort.spielplatz.falter.gelb.0/1 Schmetterling 1 aus backdropDyn (Flügel unten / oben, auf = 0/1), Tag
//   ort.spielplatz.falter.rosa.0/1   ort.spielplatz.falter.<farbe>; 10×9 HD-px, Pivot (4, 4) = logischer
//                                  Punkt (x, y) des Körpers wie in backdropDyn (A.R(x−2 … x+3, y−auf … y+1)).
//   ui.ort.spielplatz              Ortssymbol (L.icon: kleine Rutsche auf der Wiese, 7×7 → 14×14), plan/04 §8.
//
// Themenflächen (plan/04 §3.3/§7): alles, was heute über A.theme('gras'…) läuft (Hügel, Wiese, Büschel, Stängel),
// nutzt NUR Töne aus RAMPS.grass; alles über A.theme('laub'…) (ferne Bäume, Hecke) NUR Töne aus RAMPS.green.
// So kann der Kern beide Rampen 1:1 auf die Jahreszeit-Rampe umfärben. Sonst kommen diese Töne nicht vor.
// Kulisse ohne Umriss (plan/04 §3.2), Licht von oben links, Dither nur an Übergängen.
import { Sprite, RAMPS } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const BREITE = 500, BODEN = 190, TOP = 48, MAX_H = 264;
const W = 2 * BREITE, H = 2 * MAX_H;
const X = (lx) => 2 * lx;                 // logisch → HD-Spalte
const Y = (ly) => 2 * (ly + TOP);         // logisch → HD-Zeile (Zeile 0 = logisch −48)
const YB = Y(BODEN);                      // 476: Bodenlinie

const GR = RAMPS.grass;    // Thema „gras“: [0] #2f6a45 [1] grasDunkel [2] gras [3] grasHell [4] hell
const LB = RAMPS.green;    // Thema „laub“
const SD = RAMPS.sand, ST = RAMPS.stone, BI = RAMPS.birch, WO = RAMPS.wood;

// fester Zufall (gleiches Bild bei jedem Lauf)
let seed = 40;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

// ---------------------------------------------------------------------------- Kulisse

/**
 * Ferne Hügel: weiche Kuppe statt Stufen (oben 138, volle Breite ab 168, gleiche Mitte und Breite), an den
 * Füßen 6 % breiter auslaufend. Hell (grass4), Schattensichel rechts (grass3) mit 2 px Dither-Übergang.
 */
function huegel(s) {
  const HUEGEL = [[70, 150], [250, 124], [420, 160]];
  const yTop = Y(138), FUSS = 1.06;
  for (const [cx, w] of HUEGEL) {
    const c = X(cx);
    // Oberkante je Spalte: Kuppe (1 − v²)^0.8, trifft bei |u| = 1 etwa die alte Linie 168–171
    const top = (x) => {
      const v = Math.abs(x - c + 0.5) / (w * FUSS);
      return v < 1 ? yTop + (YB - yTop) * (1 - Math.pow(1 - v * v, 0.8)) : Infinity;
    };
    const inside = (x, y) => y >= YB || y >= top(x);
    const x0 = Math.floor(c - w * FUSS), x1 = Math.ceil(c + w * FUSS);
    for (let x = x0; x <= x1; x++) {
      const t = Math.ceil(top(x));
      if (t < YB) s.rect(x, t, 1, YB - t, GR[4]);
    }
    // Schattensichel rechts: k px vor dem rechten Rand jeder Zeile, davor 2 px Dither
    const k = Math.round(w * 0.22);
    for (let x = x0; x <= x1; x++) {
      for (let y = Math.ceil(top(x)); y < YB; y++) {
        if (!inside(x + k, y)) s.set(x, y, GR[3]);
        else if (!inside(x + k + 2, y) && (x + y) % 2 === 0) s.set(x, y, GR[3]);
      }
    }
  }
}

/** Ferne Bäume (Pappel-Kugeln): helle Krone ohne Umriss, schmaler Stamm. */
function baeume(s) {
  for (let i = 0; i < 7; i++) {
    const bx = 30 + i * 72 + (i % 2) * 14, by = 150 + (i % 3) * 4;
    const x0 = X(bx), y0 = Y(by);
    // Stamm (logisch bx+4, 2 breit, ab by+12 bis zum Boden)
    s.rect(x0 + 8, y0 + 20, 4, YB - (y0 + 20), BI[2]);
    s.rect(x0 + 11, y0 + 20, 1, YB - (y0 + 20), BI[1]);
    s.rect(x0 + 8, y0 + 20, 1, YB - (y0 + 20), BI[3]);
    // Krone 20×28 (logisch 10×14): Laubballen aus Kreisen, hell; Schatten als gewellte Sichel rechts unten
    const k = new Sprite(W, H);
    const kx = x0 + 9.5, ky = y0 + 13.5;
    k.ellipse(kx, ky + 1, 9.2, 12.4, LB[4]);
    for (const [dx, dy, r] of [[-4, -8, 5], [3, -9, 5.2], [-5, 1, 4.6], [5, 0, 4.6], [-3, 8, 4.4], [4, 8, 4.4]]) {
      k.circle(kx + dx, ky + dy, r, LB[4]);
    }
    const inK = (x, y) => k.get(x, y) !== null;
    const sh = [];
    for (let y = y0 - 2; y < y0 + 30; y++) for (let x = x0 - 2; x < x0 + 22; x++) {
      if (!inK(x, y)) continue;
      if (!inK(x + 3, y + 3) || !inK(x + 4, y + 1)) sh.push([x, y]);
    }
    for (const [x, y] of sh) k.set(x, y, LB[3]);
    // Blattbüschel: kleine Bögen im Schattenton, oben links ein Lichtfleck frei
    for (const [dx, dy] of [[4, 11], [12, 16], [7, 21], [13, 8], [9, 4]]) {
      if (k.get(x0 + dx, y0 + dy) === LB[4]) k.set(x0 + dx, y0 + dy, LB[3]).set(x0 + dx + 1, y0 + dy + 1, LB[3]).set(x0 + dx + 2, y0 + dy + 1, LB[3]);
    }
    s.blit(k);
  }
}

/** Lattenzaun hinter der Spielfläche: Querlatten 178/184, Latten alle 14 px mit spitzem Kopf. */
function zaun(s) {
  for (const ry of [178, 184]) {
    s.rect(0, Y(ry), W, 1, BI[2]);
    s.rect(0, Y(ry) + 1, W, 1, BI[1]);
  }
  for (let x = 4; x < BREITE; x += 14) {
    const px = X(x), y0 = Y(175);
    s.rect(px + 1, y0, 2, 1, BI[3]);                      // Spitze
    s.rect(px, y0 + 1, 4, YB - y0 - 1, BI[3]);
    s.rect(px, y0 + 1, 1, YB - y0 - 1, BI[4]);            // Licht links
    s.rect(px + 3, y0 + 1, 1, YB - y0 - 1, BI[2]);        // Schatten rechts
    s.set(px + 2, y0, BI[2]);
    s.rect(px + 1, Y(178) + 2, 2, 1, BI[2]);              // Schattenfuge unter den Querlatten
    s.rect(px + 1, Y(184) + 2, 2, 1, BI[2]);
    s.set(px + 1, Y(181), BI[2]);                          // Nagelköpfe
    s.set(px + 1, Y(187), BI[2]);
  }
}

/** Hecke hinter dem Teich (366–450, oben 174–180): runde Laubballen, Licht oben links. */
function hecke(s) {
  const h = new Sprite(W, H);
  const x0 = X(366), x1 = X(450);
  h.rect(x0 + 2, Y(181), x1 - x0 - 4, YB - Y(181), LB[2]);
  // Ballen entlang der alten Kontur (HD: 740–800 bis Zeile 448, 816–884 bis 444, Enden bis 456)
  const BALLEN = [
    [737, 464, 5, 5], [745, 458, 7, 7], [759, 455, 8, 8], [775, 456, 9, 9], [791, 457, 8, 8],
    [804, 462, 6, 6], [813, 462, 6, 6], [826, 454, 8, 8], [841, 452, 9, 9], [857, 452, 9, 9],
    [872, 455, 8, 8], [885, 460, 7, 7], [895, 466, 5, 5],
  ];
  for (const [cx, cy, rx, ry] of BALLEN) h.ellipse(cx, cy, rx, ry, LB[2]);
  // Licht: oberer linker Rand jedes Ballens
  for (const [cx, cy, rx, ry] of BALLEN) {
    for (let a = 195; a <= 295; a += 5) {
      const r = (a * Math.PI) / 180;
      const px = Math.round(cx + Math.cos(r) * (rx - 1.2)), py = Math.round(cy + Math.sin(r) * (ry - 1.2));
      if (h.get(px, py) === LB[2]) h.set(px, py, LB[3]);
    }
    h.set(Math.round(cx - rx * 0.35), Math.round(cy - ry * 0.55), LB[4]);
  }
  // Schatten zwischen den Ballen und unten
  h.rimShade(LB[2], LB[1], { dx: 1, dy: 0 });
  for (let x = x0; x < x1; x++) for (let y = YB - 6; y < YB; y++) {
    const c = h.get(x, y);
    if (c === null) continue;
    if (y >= YB - 2) h.set(x, y, LB[1]);
    else if (y >= YB - 4 && (x + y) % 2 === 0) h.set(x, y, LB[1]);
  }
  // ein paar Blattkerben im Inneren
  for (let i = 0; i < 18; i++) {
    const px = x0 + 6 + Math.floor(rnd() * (x1 - x0 - 12)), py = Y(180) + Math.floor(rnd() * 12);
    if (h.get(px, py) === LB[2] && h.get(px + 1, py) === LB[2]) h.set(px, py, LB[1]).set(px + 1, py - 1, LB[3]);
  }
  s.blit(h);
}

// ---------------------------------------------------------------------------- Boden

/** Wiese ab der Bodenlinie: Lichtkante oben, vorn (206–216) dunkler Streifen. */
function wiese(s) {
  s.rect(0, YB, W, H - YB, GR[2]);
  s.rect(0, YB, W, 1, GR[3]);
  s.rect(0, Y(206), W, H - Y(206), GR[1]);
  s.dither(0, Y(206) - 1, W, 1, GR[1], { phase: 1 });     // weicher Übergang zum dunklen Streifen
  // Grashalme an der Bodenlinie (vor den Zaunlatten), nicht über dem Sand
  for (let x = 2; x < W - 2; x += 5 + Math.floor(rnd() * 6)) {
    if (x >= X(58) - 2 && x < X(334) + 2) continue;
    const hgt = 1 + Math.floor(rnd() * 2);
    s.rect(x, YB - hgt, 1, hgt, GR[2]);
    if (rnd() < 0.5) s.set(x + 1, YB - 1, GR[3]);
  }
  // leise Halm-Striche in der hellen Wiese (190–200) und im dunklen Streifen vorn
  for (let x = 4; x < W - 4; x += 9 + Math.floor(rnd() * 10)) {
    const y = YB + 4 + Math.floor(rnd() * 12);
    s.set(x, y, GR[1]).set(x + 1, y - 1, GR[1]);
    if (rnd() < 0.4) s.set(x + 3, y + 1, GR[3]);
  }
  for (let x = 7; x < W - 4; x += 14 + Math.floor(rnd() * 12)) {
    const y = Y(207) + Math.floor(rnd() * 16);
    s.set(x, y, GR[2]).set(x + 1, y - 1, GR[2]);
  }
}

/** Sandfläche unter den Spielgeräten (60–332 × 190–197) mit Holzkanten bei 58 und 332. */
function sand(s) {
  const x0 = X(60), x1 = X(332), w = x1 - x0;
  s.rect(x0, YB, w, Y(197) - YB, SD[2]);
  s.rect(x0, YB, w, 2, SD[3]);                              // Lichtkante (SAND_L)
  s.set(x0, YB, SD[4]);
  s.dither(x0, YB + 2, w, 1, SD[3], { phase: 0 });
  s.dither(x0, Y(197) - 2, w, 1, SD[1], { phase: 1 });     // Übergang zur dunklen Vorderkante
  s.rect(x0, Y(197), w, 2, SD[1]);                          // SAND_D
  s.rect(x0, Y(197) + 1, w, 1, SD[0]);
  // Sandkörner und kleine Wellen (alte Stellen x = 66 + 23k, y = 193 + x%3)
  for (let x = 66; x < 328; x += 23) {
    const px = X(x), py = Y(BODEN + 3 + (x % 3));
    s.rect(px, py, 2, 1, SD[1]).set(px - 1, py - 1, SD[3]).set(px, py - 1, SD[3]);
    const wx = px + 10;
    s.rect(wx, py + 4, 4, 1, SD[3]).rect(wx + 1, py + 5, 3, 1, SD[1]);
  }
  // Holzkanten: kurze Pfosten, rund abgeschnitten, Umriss im dunkelsten Holzton
  for (const lx of [58, 332]) {
    s.part((p) => {
      const px = X(lx);
      p.rect(px, YB + 1, 4, Y(198) - YB - 1, WO[1]);
      p.rect(px + 1, YB, 2, 1, WO[1]);
      p.rect(px, YB + 1, 1, Y(198) - YB - 2, WO[2]);
      p.set(px + 1, YB + 1, WO[3]);
      p.rect(px + 3, YB + 2, 1, Y(198) - YB - 2, WO[0]);
      p.set(px + 1, YB + 7, WO[0]).set(px + 2, YB + 8, WO[0]);   // Maserung
    }, null);
  }
}

/** Kiesweg vorn über die ganze Breite (200–204). */
function kiesweg(s) {
  const y0 = Y(200), y1 = Y(204);
  s.rect(0, y0, W, y1 - y0, ST[4]);
  s.rect(0, y0, W, 1, ST[3]);                               // Kante zur Wiese
  s.rect(0, y1, W, 1, ST[3]);
  s.rect(0, y1 + 1, W, 1, ST[2]);                           // KIES_D
  // Kiesel: helle Kuppe, Schatten rechts unten (alte Stellen x = 3 + 11k, y = 201 + x%3)
  for (let x = 3; x < BREITE; x += 11) {
    const px = X(x), py = Y(201 + (x % 3));
    s.set(px, py, ST[2]).set(px + 1, py, ST[3]).set(px + 1, py + 1, ST[1]);
    if (x % 2) s.set(px + 7, py + 3, ST[3]).set(px + 8, py + 3, ST[2]);
  }
  // Grasnarbe hängt hier und da über die Wegkante
  for (let x = 6; x < W - 6; x += 17 + Math.floor(rnd() * 20)) {
    const len = 2 + Math.floor(rnd() * 3);
    s.rect(x, y0, len, 1, GR[2]);
    s.set(x + 1, y0 + 1, GR[2]);
  }
}

/** Kleine Blume: Kreuz aus Blütenblättern, Mitte, Stängel im dunklen Grasgrün. */
function blume(s, x, y, blatt, mitte, licht) {
  s.rect(x, y + 2, 1, 3, GR[1]);
  s.set(x - 1, y + 3, GR[1]);
  s.set(x, y - 1, blatt).set(x - 1, y, blatt).set(x + 1, y, blatt).set(x, y + 1, blatt);
  s.set(x, y, mitte);
  if (licht) s.set(x - 1, y - 1, licht);
}

const BLUETEN = [            // pink, gelb, weiß, lila wie BLUETEN in 10-ort.js
  ['pink2', 'yellow2', 'pink4'],
  ['yellow2', 'orange2', 'yellow4'],
  ['white', 'yellow2', null],
  ['lilac2', 'yellow3', 'lilac4'],
];

/** Büschel und Blümchen (gleiche Stellen wie heute). */
function blumen(s) {
  for (let i = 0; i < 26; i++) {
    const x = 7 + i * 19, y = 208 + ((i * 5) % 7);
    const px = X(x), py = Y(y);
    // Büschel: drei Halme, Spitzen hell
    s.set(px, py + 1, GR[2]).set(px, py, GR[3]).set(px + 1, py - 1, GR[3]).set(px + 2, py - 2, GR[4]);
    s.set(px - 1, py, GR[2]).set(px - 2, py - 1, GR[3]);
    s.set(px + 2, py + 1, GR[2]).set(px + 3, py, GR[3]);
    if (i % 3 === 0) blume(s, X(x + 4), Y(y - 2), ...BLUETEN[i % 4]);
  }
  for (let i = 0; i < 6; i++) blume(s, X(8 + i * 9), Y(BODEN + 4) - 1, ...BLUETEN[i % 4]);
  for (let i = 0; i < 6; i++) blume(s, X(340 + i * 26), Y(BODEN + 4) - 1, ...BLUETEN[(i + 1) % 4]);
  // ein paar zusätzliche Halme im dunklen Streifen (sparsam)
  for (let x = 11; x < W; x += 23 + Math.floor(rnd() * 14)) {
    const y = Y(209) + Math.floor(rnd() * 12);
    s.set(x, y, GR[2]).set(x + 1, y - 1, GR[2]);
  }
}

function ortsbild() {
  const s = new Sprite(W, H);
  huegel(s);
  baeume(s);
  zaun(s);
  hecke(s);
  wiese(s);
  sand(s);
  kiesweg(s);
  blumen(s);
  return s;
}

// ---------------------------------------------------------------------------- Schmetterlinge

const FALTER = {
  gelb: { a: 'yellow2', b: 'yellow3', w: 'yellow4', c: 'yellow1' },
  rosa: { a: 'pink2', b: 'pink3', w: 'pink4', c: 'pink1' },
};
const FALTER_BILD = [
  [                        // auf = 0: Flügel ausgebreitet, unten
    '..........',
    '..........',
    '...k..k...',
    '....kk....',
    '.bb.kk.bb.',
    'cwabkkbawc',
    'caaakkaaac',
    '.caa..aac.',
    '..c....c..',
  ],
  [                        // auf = 1: Flügel hochgeklappt
    '.bb....bb.',
    'cwab..bawc',
    'caab..baac',
    '.caakkaac.',
    '..cakkac..',
    '...ckkc...',
    '....kk....',
    '..........',
    '..........',
  ],
];
function falter(farbe, n) {
  const f = FALTER[farbe];
  return new Sprite(10, 9).ascii(FALTER_BILD[n], { a: f.a, b: f.b, w: f.w, c: f.c, k: 'inkSoft' });
}

// ---------------------------------------------------------------------------- Ortssymbol

/** Rutsche auf der Wiese, 14×14, farbiger Umriss (Vorlage ICON in 10-ort.js). */
function symbol() {
  const s = new Sprite(14, 14);
  s.part((p) => p.rect(1, 10, 12, 3, GR[2]).rect(1, 10, 12, 1, GR[3]).rect(1, 12, 12, 1, GR[1]), GR);
  s.part((p) => {
    p.rect(2, 1, 1, 9, WO[1]).rect(4, 3, 1, 7, WO[1]);
    p.rect(3, 4, 1, 1, WO[3]).rect(3, 7, 1, 1, WO[3]);
  }, WO);
  s.part((p) => {
    p.thickLine(5, 3, 11, 9, 0.8, RAMPS.red[2]);
    p.line(5, 2, 11, 8, RAMPS.red[3]);
    p.set(5, 2, RAMPS.red[4]);
    p.rect(11, 9, 2, 1, RAMPS.red[1]);
  }, RAMPS.red);
  return s;
}

// ---------------------------------------------------------------------------- Blatt

const sheet = new SheetBuilder('ort-spielplatz');
const bild = ortsbild();
sheet.add('ort.spielplatz', bild, { logical: [BREITE, MAX_H] });
for (const farbe of Object.keys(FALTER)) {
  for (let n = 0; n < 2; n++) {
    sheet.add(`ort.spielplatz.falter.${farbe}.${n}`, falter(farbe, n), { tag: `ort.spielplatz.falter.${farbe}`, duration: 200, pivot: { x: 4, y: 4 } });
  }
}
sheet.add('ui.ort.spielplatz', symbol());
sheet.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) {
  // Ortsbild vor dem Tageshimmel und (abgedunkelt) vor dem Nachthimmel, wie es das Spiel zeigt
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const himmel = (top, bot, nacht) => {
    const h = new Sprite(W, H);
    for (let y = 0; y < H; y++) {
      const t = Math.min(1, y / YB);
      const c = mixHex(top, bot, Math.round(t * 13) / 13);
      h.rect(0, y, W, 1, c);
    }
    h.blit(nacht ? bild.night() : bild);
    return h;
  };
  const tag = himmel('#8fd3ff', '#d4f1ff', false);
  const nacht = himmel('#141838', '#323a74', true);
  tag.toPNG(join(dir, 'ort-spielplatz-tag.png'));
  nacht.toPNG(join(dir, 'ort-spielplatz-nacht.png'));
  // Ausschnitte 3× (links, Mitte, Hecke)
  for (const [name, cx, cw] of [['links', 0, 340], ['mitte', 330, 340], ['rechts', 660, 340]]) {
    tag.crop(cx, 330, cw, 198).toPNG(join(dir, `ort-spielplatz-${name}.png`), 3);
  }
  // Spielansicht 1280×800 (ein logischer px ≈ 3,7 Bildschirm-px): Ausschnitt x 60–405, 2× = HD-px doppelt
  tag.crop(X(60), Y(0), X(345), Y(216) - Y(0)).toPNG(join(dir, 'ort-spielplatz-ansicht.png'), 2);
  nacht.crop(X(155), Y(0), X(345), Y(216) - Y(0)).toPNG(join(dir, 'ort-spielplatz-ansicht-nacht.png'), 2);
  const teile = new Sprite(80, 20);
  [falter('gelb', 0), falter('gelb', 1), falter('rosa', 0), falter('rosa', 1)].forEach((f, i) => teile.blit(f, 2 + i * 12, 2));
  teile.blit(symbol(), 52, 2);
  teile.toPNG(join(dir, 'ort-spielplatz-teile.png'), 8, '#d4f1ff');
  console.log(`Vorschau: ${dir}`);
}

function mixHex(a, b, t) {
  const p = (h, i) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join('');
}
