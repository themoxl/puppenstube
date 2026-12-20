// Ort „Werkstatt“ (Pack 72-freizeitorte, Ort 'freizeitorte:werkstatt') in HD: Blatt art/ort-werkstatt.png + .json.
// Start: node src/packs/72-freizeitorte/art-src/ort-werkstatt.mjs [--vorschau <ordner>]
//
// Bestand (Frame → Herkunft im Code, 72-freizeitorte.js):
//   ort.freizeitorte:werkstatt              700×528  indoorBackdrop('werkstatt'): Halle im Schnitt. Oben außen ein
//                                                    Sheddach mit Glasbändern und eine Attika aus Ziegeln mit rundem
//                                                    Schild (Schraubenschlüssel und Zahnrad, links, damit die Spieluhr
//                                                    es nicht verdeckt), Stahlträger als Decke, Lampen, Oberlichter,
//                                                    zwei Lochwände mit Werkzeug, Regal mit Farbdosen, großes offenes
//                                                    Rolltor rechts (Blick nach draußen über dem Waschplatz), heller
//                                                    Hallenboden mit gelber Linie, Schatten unter den Werkbänken.
//                                                    Durchsichtig (der echte Himmel scheint durch): Himmel über dem
//                                                    Dach, die Scheiben der Oberlichter und das Tor oben. Themenfarbe:
//                                                    nur die Hecke draußen im Tor (RAMPS.leaf, folgt der Jahreszeit).
//   ort.freizeitorte:werkstatt.eingang      40×64    door() des Eingangs (Typ freizeitorte:werkstatt-eingang, 20×32):
//                                                    blaue Stahltür mit Bullauge, Griffstange, Trittblech, Stufe.
//   ort.freizeitorte:werkstatt.fahrrad.p0…p2 166×94  Fahrrad-Werkbank (83×47): p0 Vorderrad hängt am Haken, Rahmen rot;
//                                                    p1 Rad eingebaut; p2 frisch türkis lackiert mit Korb, Fähnchen,
//                                                    zwei Funkeln (im Code: col p === 2 ? teal : red, Rad nur ab p1).
//   ort.freizeitorte:werkstatt.spielzeug.p0…p2 136×88 Spielzeug-Werkbank (68×44): Holzeisenbahn wird gebaut. p0 blauer
//                                                    und gelber Wagen, rotes Führerhaus liegt daneben; p1 Führerhaus
//                                                    sitzt; p2 Räder, Schornstein und Glocke dran (im Code: roter Block
//                                                    oben, dann eingesetzt, dann Räder).
//   ort.freizeitorte:werkstatt.waschanlage.p0 198×122 Waschanlage (99×61): Portal mit Bürsten, rotes Auto mit Matsch.
//   ort.freizeitorte:werkstatt.waschanlage.p1.0…3   p1 waschen: Bürsten drehen, Schaum und Tropfen (frameTag
//                                                    ….waschanlage.p1, 4 × 120 ms; im Code fallen Schaumflocken mit
//                                                    S.time).
//   ort.freizeitorte:werkstatt.waschanlage.p2       p2 sauber: glänzt, kleiner Regenbogen im Sprühnebel.
//   ui.ort.freizeitorte:werkstatt           14×14    Kartenbild: Hammer und Schraubenschlüssel gekreuzt. Liegt im Atlas
//                                                    (immer geladen), ersetzt das Bild aus der 7×7-Vorlage.
// Alle ort.freizeitorte:werkstatt.*-Frames liegen auf der Ortsseite (lazy, kommt mit dem Ort); bis sie dekodiert ist,
// zeichnen die alten draw-Funktionen (Mischbetrieb). Nacht: kein eigenes Bild (Abdunkeln, Raumlicht: Kern).
import { join } from 'node:path';
import { Sprite, RAMPS, rampOf } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const LOC = 'freizeitorte:werkstatt', ORT = 'ort.' + LOC;
const BREITE = 350, BODEN = 186, TOP = 48, MAX_H = 264, DECKE = 43;
const SW = 2 * BREITE, SH = 2 * MAX_H;
const X = (lx) => Math.round(2 * lx);
const Y = (ly) => Math.round(2 * (ly + TOP));
const R = RAMPS;
const LAUB = R.leaf;

const hash = (n) => {
  let h = (n * 374761393 + 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Wie Sprite.part(), Schlagschatten aber in der Palette (ein Ton der eigenen Rampe dunkler). v = [dx, dy]. */
function teil(s, fn, umriss, v = [0, 0]) {
  const p = new Sprite(s.w, s.h);
  fn(p);
  if (umriss) p.outline(umriss);
  const [dx, dy] = v, done = new Set();
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    if (p.get(x, y) === null) continue;
    for (let k = 1; k <= Math.max(Math.abs(dx), Math.abs(dy)); k++) {
      const tx = x + Math.sign(dx) * Math.min(k, Math.abs(dx)), ty = y + Math.sign(dy) * Math.min(k, Math.abs(dy));
      const key = ty * s.w + tx, c = s.get(tx, ty);
      if (done.has(key) || c === null || p.get(tx, ty) !== null) continue;
      done.add(key);
      const r = rampOf(c), i = r ? r.indexOf(c) : -1;
      if (i >= 1) s.set(tx, ty, r[i - 1]);
    }
  }
  return s.blit(p);
}

function dunkler(s, x, y, w, h) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const c = s.get(x + i, y + j);
    if (c === null) continue;
    const r = rampOf(c), k = r ? r.indexOf(c) : -1;
    if (k >= 1) s.set(x + i, y + j, r[k - 1]);
  }
}

// ======================================================================================== Kulisse
// --------------------------------------------------------------------------- Dach außen
const ATTIKA = 31;                          // Oberkante der Ziegel-Attika (logisch)
function dach(s) {
  // Sheddach: fünf Zähne, Schräge aus Blech (steel), senkrechtes Glasband zum Betrachter hin
  const y0 = Y(ATTIKA), first = Y(8);
  for (let i = 0; i < 5; i++) {
    const a = X(i * 70 + 2), b = X(i * 70 + 70), g = b - 16;       // g: Beginn des Glasbands
    for (let x = a; x < b; x++) {
      const top = x < g ? Math.round(y0 - (x - a) / (g - a) * (y0 - first)) : first;
      if (x < g) {
        s.rect(x, top, 1, y0 - top, 'steel3');
        s.set(x, top, 'steel4').set(x, top + 1, 'steel4');
        if ((x - a) % 10 === 0) s.rect(x, top + 2, 1, y0 - top - 2, 'steel2');   // Falze
      } else {
        s.rect(x, top, 1, y0 - top, x === g ? 'steel1' : 'glass2');           // Glasband (Sprossen unten)
      }
    }
    s.rect(g + 1, first, b - g - 1, 2, 'steel2');
    for (let y = first + 8; y < y0; y += 9) s.rect(g + 1, y, b - g - 1, 1, 'steel2');
    s.rect(g + 5, first + 3, 1, 4, 'white').rect(g + 6, first + 2, 1, 2, 'white');
  }
  // Lüfterhaube und Schornstein
  const lx = X(300);
  s.rect(lx, Y(-4), 8, Y(ATTIKA) - Y(-4) - 30, 'steel2').rect(lx, Y(-4), 2, 20, 'steel3');
  s.rect(lx - 3, Y(-6), 14, 4, 'steel1').rect(lx - 3, Y(-6), 14, 1, 'steel3');
  // Attika (Ziegel) mit heller Abdeckung
  const ay = Y(ATTIKA), dy = Y(DECKE);
  s.rect(0, ay, SW, dy - ay, 'brick4');
  for (let y = ay + 4; y < dy; y += 5) {
    s.rect(0, y, SW, 1, 'brick3');
    const off = ((y - ay) / 5) % 2 ? 6 : 0;
    for (let x = off; x < SW; x += 12) s.rect(x, y - 4, 1, 4, 'brick3');
  }
  s.rect(0, ay - 3, SW, 4, 'stone4').rect(0, ay, SW, 1, 'stone3');
  s.rect(0, ay - 3, SW, 1, 'cream3');
  schild(s, X(78), Y(28));
}

/** Rundes Werkstatt-Schild: Zahnrad und Schraubenschlüssel (ohne Schrift). Mitte (cx, cy). */
function schild(s, cx, cy) {
  s.rect(cx - 1, cy - 34, 2, 10, 'steel1');
  teil(s, (p) => {
    p.circle(cx, cy, 22, 'cream3');
    p.circle(cx, cy, 19, 'blue4');
    p.shadeShape('blue4', R.blue, { depth: 1, highlight: 0, min: 3 });
  }, R.blue);
  s.circle(cx, cy, 20, 'yellow2');
  s.circle(cx, cy, 18, 'cream3');
  // Zahnrad
  teil(s, (p) => {
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      p.circle(cx + Math.round(Math.cos(a) * 9), cy + Math.round(Math.sin(a) * 9), 2.5, 'yellow2');
    }
    p.circle(cx, cy, 9, 'yellow2');
    p.shadeShape('yellow2', R.yellow, { depth: 1, highlight: 1 });
    p.circle(cx, cy, 3, 'cream3');
  }, R.yellow);
  // Schraubenschlüssel quer darüber
  teil(s, (p) => {
    p.thickLine(cx - 11, cy + 11, cx + 9, cy - 9, 2, 'blue2');
    p.circle(cx + 11, cy - 11, 5, 'blue2');
    p.circle(cx - 12, cy + 12, 3.5, 'blue2');
    p.rect(cx + 11, cy - 16, 3, 5, null).rect(cx + 13, cy - 14, 4, 3, null);
    p.set(cx + 12, cy - 12, null).set(cx + 12, cy - 11, null);
    p.circle(cx - 12, cy + 12, 1, null);
    p.shadeShape('blue2', R.blue, { depth: 1, highlight: 1 });
  }, R.blue);
}

// --------------------------------------------------------------------------- Halle innen
function decke(s) {
  const y0 = Y(DECKE), y1 = Y(55);
  s.rect(0, y0, SW, y1 - y0, 'porcelain1');
  s.rect(0, y0, SW, 2, 'steel2');
  // Stahlträger (Doppel-T) mit Nieten
  s.rect(0, y0 + 2, SW, 4, 'steel3').rect(0, y0 + 2, SW, 1, 'steel4');
  s.rect(0, y0 + 6, SW, 10, 'steel2').rect(0, y0 + 16, SW, 4, 'steel3').rect(0, y0 + 19, SW, 1, 'steel1');
  for (let x = 6; x < SW; x += 16) s.set(x, y0 + 4, 'steel1').set(x, y0 + 17, 'steel1');
  for (let x = 0; x < SW; x += 70) s.rect(x, y0 + 6, 2, 10, 'steel1');
  s.rect(0, y1, SW, 2, 'porcelain1');
}

const WAND_UNTEN = 138;                     // Grenze heller Anstrich / Mintsockel (logisch)
function waende(s) {
  const y0 = Y(55), yu = Y(WAND_UNTEN), yb = Y(BODEN);
  s.rect(0, y0, SW, yu - y0, 'porcelain2');
  s.rect(0, y0, SW, 2, 'porcelain1');
  s.rect(0, yu, SW, yb - yu, 'teal4');
  s.rect(0, yu, SW, 3, 'teal3').rect(0, yu + 3, SW, 1, 'teal4');
  for (let x = 30; x < SW; x += 60) s.rect(x, yu + 4, 1, yb - yu - 8, 'cream3');   // Plattenfugen
  s.rect(0, yb - 6, SW, 6, 'teal3');                                               // Fußleiste
  s.rect(0, yb - 6, SW, 1, 'cream3');
}

/** Oberlicht: Stahlrahmen, Scheiben durchsichtig (der echte Himmel scheint durch), Glanzstriche weiß. */
function oberlicht(s, x, y, w, h) {
  s.rect(x - 2, y - 2, w + 4, h + 4, 'steel2');
  s.rect(x - 2, y - 2, w + 4, 1, 'steel3');
  s.rect(x, y, w, h, null);
  const n = Math.round(w / 16);
  for (let k = 1; k < n; k++) s.rect(x + Math.round(k * w / n) - 1, y, 2, h, 'steel2');
  s.rect(x, y + Math.round(h / 2) - 1, w, 2, 'steel2');
  for (let k = 0; k < n; k++) {                                   // Glanz: zwei kurze Schrägstriche je Scheibe
    const px = x + Math.round(k * w / n) + 4;
    for (let i = 0; i < 4; i++) s.set(px + i, y + 6 - i, 'white');
    for (let i = 0; i < 3; i++) s.set(px + 3 + i, y + h - 3 - i, 'white');
  }
  s.rect(x - 4, y + h + 2, w + 8, 3, 'porcelain1').rect(x - 4, y + h + 2, w + 8, 1, 'cream3');
}

function lampe(s, cx) {
  const y = Y(55);
  s.rect(cx, y, 1, 10, 'steel1');
  s.poly([[cx - 10, y + 18], [cx - 5, y + 10], [cx + 6, y + 10], [cx + 11, y + 18]], 'teal3');
  s.rect(cx - 10, y + 17, 22, 2, 'teal2').rect(cx - 4, y + 10, 10, 1, 'teal4');
  s.rect(cx - 3, y + 19, 7, 3, 'lamp2').rect(cx - 2, y + 22, 5, 1, 'lamp3');
  s.set(cx - 6, y + 13, 'teal4').set(cx - 7, y + 15, 'teal4');
}

/** Lochwand mit Werkzeug-Umrissen und Werkzeug (Kulisse: weich, ohne schwarze Umrisse). */
function lochwand(s, x, y, w, h, satz) {
  s.rect(x, y, w, h, 'birch3');
  s.rect(x, y, w, 2, 'birch4').rect(x, y + h - 2, w, 2, 'birch2').rect(x + w - 2, y, 2, h, 'birch2');
  for (let yy = y + 5; yy < y + h - 3; yy += 6) for (let xx = x + 4 + ((yy - y) / 6 % 2) * 3; xx < x + w - 3; xx += 6) s.set(xx, yy, 'birch2');
  const T = {
    hammer(ax, ay) {
      s.rect(ax - 1, ay + 10, 4, 34, 'wood3').rect(ax + 2, ay + 10, 1, 34, 'wood2');
      s.rect(ax - 9, ay, 20, 10, 'steel2').rect(ax - 9, ay, 20, 2, 'steel3').rect(ax + 9, ay + 2, 2, 8, 'steel1');
      s.rect(ax - 1, ay + 32, 4, 12, 'red2').rect(ax + 2, ay + 32, 1, 12, 'red1');
    },
    saege(ax, ay) {
      s.rect(ax, ay, 10, 14, 'wood3').rect(ax + 3, ay + 4, 4, 6, 'birch3');
      s.poly([[ax + 10, ay + 2], [ax + 48, ay + 8], [ax + 48, ay + 14], [ax + 10, ay + 14]], 'steel3');
      for (let k = ax + 12; k < ax + 48; k += 3) s.set(k, ay + 14, 'steel2');
      s.set(ax + 14, ay + 5, 'white');
    },
    schraubenzieher(ax, ay, c) {
      s.rect(ax - 2, ay, 6, 14, c[2]).rect(ax + 2, ay, 2, 14, c[1]).rect(ax - 2, ay, 1, 14, c[3]);
      s.rect(ax, ay + 14, 2, 18, 'steel3').rect(ax + 1, ay + 14, 1, 18, 'steel2');
    },
    schluessel(ax, ay, len) {
      s.rect(ax - 1, ay + 6, 4, len, 'steel3').rect(ax + 2, ay + 6, 1, len, 'steel2');
      s.circle(ax + 1, ay + 4, 4, 'steel3'); s.rect(ax, ay - 1, 3, 4, 'birch3');
      s.circle(ax + 1, ay + len + 8, 3, 'steel3'); s.circle(ax + 1, ay + len + 8, 1, 'birch3');
    },
    zange(ax, ay) {
      s.line(ax, ay, ax + 3, ay + 12, 'steel2').line(ax + 6, ay, ax + 3, ay + 12, 'steel2');
      s.line(ax + 3, ay + 12, ax - 2, ay + 34, 'red2').line(ax + 4, ay + 12, ax - 1, ay + 34, 'red2');
      s.line(ax + 3, ay + 12, ax + 8, ay + 34, 'red2').line(ax + 4, ay + 12, ax + 9, ay + 34, 'red2');
      s.rect(ax + 2, ay + 11, 3, 3, 'steel1');
    },
    massband(ax, ay) {
      s.circle(ax, ay, 8, 'yellow2'); s.circle(ax, ay, 3, 'yellow3'); s.set(ax - 4, ay - 4, 'yellow4');
      s.rect(ax + 7, ay + 4, 8, 3, 'yellow3');
    },
    pinsel(ax, ay) {
      s.rect(ax, ay, 4, 20, 'wood3');
      s.rect(ax - 2, ay + 20, 8, 4, 'steel3').rect(ax - 2, ay + 24, 8, 8, 'birch1').rect(ax - 2, ay + 29, 8, 3, 'teal3');
    },
  };
  for (const [name, dx, dy, extra] of satz) {
    for (let k = -2; k <= 2; k++) s.set(x + dx + k, y + dy - 5, 'birch1');                           // Haken
    T[name](x + dx, y + dy, extra);
  }
}

/** Angepinnte Kinderzeichnung: Sonne, Auto, Wiese (Papier mit Reißzwecke). */
function zeichnung(s, x, y) {
  s.rect(x + 1, y + 1, 30, 24, 'birch2');
  s.rect(x, y, 30, 24, 'cream3');
  s.rect(x, y + 18, 30, 6, 'green3');
  s.circle(x + 23, y + 6, 3, 'yellow2');
  for (const [dx, dy] of [[-5, 0], [5, 0], [0, -5], [0, 5]]) s.set(x + 23 + dx, y + 6 + dy, 'yellow2');
  s.rect(x + 5, y + 12, 14, 5, 'red3').rect(x + 8, y + 9, 8, 3, 'red3');
  s.rect(x + 7, y + 17, 3, 2, 'charcoal3').rect(x + 15, y + 17, 3, 2, 'charcoal3');
  s.rect(x + 14, y - 1, 3, 3, 'pink2');
}

function regal(s, x, y, w) {
  // Brett mit Konsolen, darauf Farbdosen, Gläser mit Schrauben, Spielzeugkiste
  s.rect(x, y, w, 4, 'wood3').rect(x, y, w, 1, 'wood4').rect(x, y + 3, w, 1, 'wood1');
  for (const kx of [x + 6, x + w - 10]) s.poly([[kx, y + 4], [kx + 4, y + 4], [kx + 4, y + 14]], 'steel2');
  const dosen = [['coral', 0, 16], ['yellow', 20, 20], ['teal', 40, 16], ['lilac', 58, 18]];
  for (const [r, dx, h] of dosen) {
    const c = R[r], dx0 = x + 8 + dx;
    s.rect(dx0, y - h, 16, h, c[3]).rect(dx0, y - h, 16, 2, 'steel3').rect(dx0 + 12, y - h + 2, 4, h - 2, c[2]);
    s.rect(dx0, y - h + 5, 16, 4, 'cream3').rect(dx0 + 5, y - h + 6, 5, 2, c[2]);
    s.rect(dx0 + 2, y - h - 2, 12, 2, 'steel2');
  }
  for (const gx of [x + w - 34, x + w - 20]) {                     // Schraubengläser
    s.rect(gx, y - 14, 11, 14, 'glass3').rect(gx, y - 16, 11, 3, 'red3').rect(gx + 9, y - 13, 2, 13, 'glass2');
    for (let k = 0; k < 5; k++) s.set(gx + 2 + (k * 3) % 7, y - 4 - (k % 3) * 2, 'steel2');
    s.set(gx + 2, y - 12, 'white');
  }
}

/** Großes Rolltor rechts, offen: Blick nach draußen (Himmel durchsichtig, Hecke in Themenfarbe, Straße). */
function tor(s) {
  const x0 = X(212), x1 = X(334), y0 = Y(72), yb = Y(BODEN);
  // Laibung / Rahmen
  s.rect(x0 - 8, y0 - 8, x1 - x0 + 16, yb - y0 + 8, 'steel2');
  s.rect(x0 - 8, y0 - 8, x1 - x0 + 16, 2, 'steel3');
  s.rect(x0 - 8, y0 - 8, 2, yb - y0 + 8, 'steel3').rect(x1 + 6, y0 - 8, 2, yb - y0 + 8, 'steel1');
  // Öffnung: oben Himmel (durchsichtig), dann Hecke und Gehweg
  s.rect(x0, y0, x1 - x0, yb - y0, null);
  const hy = Y(112);
  for (let x = x0; x < x1; x++) {                                  // Hecke mit welliger Oberkante
    const top = hy - Math.round(3 + 3 * Math.sin(x * 0.21) + 2 * Math.sin(x * 0.07));
    s.rect(x, top, 1, Y(140) - top, LAUB[2]);
    s.set(x, top, LAUB[3]).set(x, top + 1, (x % 3) ? LAUB[3] : LAUB[2]);
  }
  for (let i = 0; i < 70; i++) {
    const x = x0 + Math.floor(hash(i + 11) * (x1 - x0)), y = hy + Math.floor(hash(i + 33) * (Y(140) - hy - 2));
    if (s.get(x, y) === LAUB[2]) s.set(x, y, i % 3 ? LAUB[1] : LAUB[3]);
  }
  // fernes Häuschen hinter der Hecke
  const hx = X(296);
  s.rect(hx, Y(98), 30, Y(112) - Y(98), 'cream2').rect(hx + 22, Y(98), 8, Y(112) - Y(98), 'stone3');
  s.poly([[hx - 4, Y(98)], [hx + 15, Y(89)], [hx + 34, Y(98)]], 'coral3');
  s.rect(hx + 8, Y(101), 8, 7, 'glass2');
  s.rect(x0, Y(140), x1 - x0, yb - Y(140), 'stone4');               // Straße draußen
  s.rect(x0, Y(140), x1 - x0, 1, 'cream3');
  for (let x = x0 + 8; x < x1; x += 28) s.rect(x, Y(148), 14, 2, 'cream3');
  s.rect(x0, Y(158), x1 - x0, 2, 'stone3');
  // Torschwelle
  s.rect(x0 - 8, yb - 4, x1 - x0 + 16, 4, 'steel3').rect(x0 - 8, yb - 4, x1 - x0 + 16, 1, 'steel4');
  // aufgerolltes Tor (Rollladenkasten) mit Lamellen
  s.rect(x0 - 4, y0 - 4, x1 - x0 + 8, 22, 'steel3');
  for (let y = y0; y < y0 + 16; y += 4) s.rect(x0 - 2, y, x1 - x0 + 4, 1, 'steel2');
  s.rect(x0 - 4, y0 - 4, x1 - x0 + 8, 1, 'steel4').rect(x0 - 4, y0 + 17, x1 - x0 + 8, 1, 'steel1');
  s.rect(x0 + 4, y0 + 18, 10, 3, 'steel2');                       // Griff an der Unterkante
  // gelb-weiße Markierung an den Pfosten
  for (const px of [x0 - 8, x1 + 2]) for (let y = yb - 60; y < yb - 4; y += 8) s.rect(px, y, 6, 4, 'yellow2');
}

function boden(s) {
  const y0 = Y(BODEN);
  s.rect(0, y0, SW, SH - y0, 'steel3');
  s.rect(0, y0, SW, 2, 'steel2');
  for (let y = y0 + 12; y < SH; y += 14) s.rect(0, y, SW, 1, 'porcelain1').rect(0, y + 1, SW, 1, 'porcelain2');
  let row = 0;
  for (let y = y0 + 2; y < SH; y += 14, row++) for (let x = (row % 2) * 30; x < SW; x += 60) s.rect(x, y, 1, Math.min(12, SH - y), 'porcelain1');
  for (let i = 0; i < 40; i++) {                                    // feine Sprenkel im Estrich
    const x = Math.floor(hash(i + 300) * SW), y = y0 + 4 + Math.floor(hash(i + 400) * (SH - y0 - 6));
    if (s.get(x, y) === 'steel3' || s.get(x, y) === '#d6d6de') s.set(x, y, i % 2 ? 'porcelain2' : 'porcelain1');
  }
  // gelbe Linie (Gehweg der Halle), gestrichelt
  const ly = y0 + 22;
  for (let x = 0; x < SW; x += 24) s.rect(x, ly, 16, 3, 'yellow3').rect(x, ly + 2, 16, 1, 'yellow2');
  // Abfluss vor dem Waschplatz
  const ax = X(262);
  s.rect(ax, y0 + 6, 44, 8, 'steel2');
  for (let k = 2; k < 44; k += 4) s.rect(ax + k, y0 + 7, 2, 6, 'steel1');
  s.rect(ax, y0 + 6, 44, 1, 'steel3');
  // Kontaktschatten unter den Werkbänken und der Waschanlage
  for (const [a, b] of [[35, 118], [136, 204], [224, 323]]) dunkler(s, X(a) + 4, y0, X(b) - X(a) - 8, 4);
  dunkler(s, X(35) + 4, y0 - 6, X(118) - X(35) - 8, 6);
  dunkler(s, X(136) + 4, y0 - 6, X(204) - X(136) - 8, 6);
}

function ortsbild() {
  const s = new Sprite(SW, SH);
  dach(s);
  decke(s);
  waende(s);
  for (const [x, w] of [[18, 80], [118, 80]]) oberlicht(s, X(x), Y(60), X(w), Y(76) - Y(60));
  for (const lx of [10, 108, 206, 280]) lampe(s, X(lx));
  lochwand(s, X(30), Y(84), X(76), Y(132) - Y(84), [
    ['hammer', 16, 12], ['saege', 34, 10], ['schraubenzieher', 46, 46, R.red], ['schraubenzieher', 62, 46, R.yellow],
    ['schraubenzieher', 78, 46, R.teal], ['zange', 100, 46], ['pinsel', 124, 44], ['massband', 138, 66],
  ]);
  lochwand(s, X(122), Y(84), X(76), Y(132) - Y(84), [
    ['schluessel', 14, 12, 26], ['schluessel', 28, 12, 32], ['schluessel', 42, 12, 38], ['schluessel', 56, 12, 44],
    ['hammer', 82, 14], ['zange', 102, 14], ['schraubenzieher', 124, 16, R.lilac], ['schraubenzieher', 138, 16, R.coral],
  ]);
  zeichnung(s, X(176), Y(104));
  regal(s, X(122), Y(150), X(76));
  tor(s);
  boden(s);
  tuerRahmen(s);
  return s;
}

function tuerRahmen(s) {
  const x0 = X(1), x1 = X(25), ty = Y(151), gy = Y(BODEN);
  s.rect(x0, ty, x1 - x0, gy - ty, 'steel2');
  s.rect(x0, ty, x1 - x0, 1, 'steel3').rect(x0, ty, 1, gy - ty, 'steel3');
  // grünes Notausgang-freies Schildchen: Haus-Symbol (Tür führt nach Hause)
  const sx = X(8), sy = Y(141);
  s.rect(sx, sy, 20, 14, 'cream3').rect(sx, sy + 13, 20, 1, 'steel2');
  s.poly([[sx + 4, sy + 7], [sx + 10, sy + 2], [sx + 16, sy + 7]], 'coral2');
  s.rect(sx + 6, sy + 7, 8, 5, 'coral3').rect(sx + 9, sy + 9, 2, 3, 'wood2');
}

// ======================================================================================== Dinge
// --------------------------------------------------------------------------- Eingang 20×32
function eingang() {
  const s = new Sprite(40, 64);
  teil(s, (p) => {
    p.rect(3, 2, 34, 58, 'blue3');
    p.shadeShape('blue3', R.blue, { depth: 2, highlight: 1 });
  }, 'ink');
  s.rect(7, 36, 26, 1, 'blue2').rect(7, 37, 26, 1, 'blue4');         // Fuge
  // Bullauge
  teil(s, (p) => { p.circle(19.5, 18, 8, 'steel3'); p.circle(19.5, 18, 6, 'glass2'); }, R.steel);
  s.set(16, 15, 'white').set(17, 14, 'white').set(15, 16, 'white').set(22, 21, 'glass3');
  // Griffstange und Trittblech
  teil(s, (p) => { p.rect(25, 32, 9, 3, 'steel3'); p.rect(25, 32, 9, 1, 'steel4'); }, R.steel);
  s.rect(4, 50, 32, 9, 'steel3');
  for (let x = 6; x < 35; x += 4) s.set(x, 53, 'steel2').set(x + 2, 56, 'steel2');
  s.rect(4, 50, 32, 1, 'steel4');
  s.part((p) => { p.rect(1, 60, 38, 4, 'steel2'); p.rect(1, 60, 38, 1, 'steel3'); }, R.steel);
  return s;
}

// --------------------------------------------------------------------------- Werkbank (gemeinsam)
/** Werkbank w×h (Sprite-px): Platte bei h − 30 … h − 14, Beine, Ablage unten. stahl: graue statt Holz-Werkbank. */
function werkbank(s, w, h, stahl, unten = null) {
  const P = stahl ? R.steel : R.wood;
  const top = h - 30;
  // Beine und Ablage, darauf (unten) etwas, das unter der Platte steht
  for (const bx of [6, w - 14]) teil(s, (p) => { p.rect(bx, top + 14, 8, h - top - 14, P[1]); p.rect(bx, top + 14, 2, h - top - 14, P[2]); }, stahl ? 'steel0' : R.walnut);
  teil(s, (p) => { p.rect(8, h - 8, w - 16, 3, P[2]); p.rect(8, h - 8, w - 16, 1, P[3]); }, stahl ? 'steel0' : R.walnut);
  if (unten) unten(s);
  // Platte
  teil(s, (p) => {
    p.rect(1, top, w - 2, 15, P[2]);
    p.rect(1, top, w - 2, 2, P[3]).rect(1, top, w - 2, 1, P[4]);
    p.rect(1, top + 12, w - 2, 3, P[1]);
    if (!stahl) for (let x = 12; x < w - 4; x += 22) p.rect(x, top + 3, 1, 9, P[1]);
    else for (let x = 10; x < w - 4; x += 18) p.set(x, top + 7, P[1]).set(x + 1, top + 7, P[3]);
  }, stahl ? 'steel0' : R.walnut, [0, 1]);
}

// --------------------------------------------------------------------------- Fahrrad 83×47
function rad(p, cx, cy, r, mit) {
  p.circle(cx, cy, r, 'charcoal2');
  p.circle(cx, cy, r - 3, null);
  p.circle(cx, cy, r - 3, 'steel3');
  p.circle(cx, cy, r - 4, null);
  for (let k = 0; k < 8; k++) {                                    // Speichen
    const a = (k * Math.PI) / 4 + 0.2;
    p.line(cx, cy, cx + Math.round(Math.cos(a) * (r - 4)), cy + Math.round(Math.sin(a) * (r - 4)), 'steel3');
  }
  p.circle(cx, cy, 2, 'steel2').set(cx, cy, 'steel4');
  for (let k = 0; k < 6; k++) {                                    // Reifenprofil
    const a = (k * Math.PI) / 3;
    p.set(cx + Math.round(Math.cos(a) * (r - 1)), cy + Math.round(Math.sin(a) * (r - 1)), 'charcoal3');
  }
  p.set(cx - Math.round(r * 0.6), cy - Math.round(r * 0.6), 'charcoal4');
  if (mit) p.rect(cx - 1, cy - r - 1, 3, 2, 'charcoal3');
}

function fahrrad(phase) {
  const w = 166, h = 94, s = new Sprite(w, h);
  const top = h - 30;
  const F = phase === 2 ? R.teal : R.red;
  // Wandhaken mit Vorderrad (nur p0)
  if (phase === 0) {
    s.rect(138, 0, 4, 3, 'steel1');
    teil(s, (p) => { p.rect(139, 2, 2, 6, 'steel2'); p.set(138, 7, 'steel2').set(141, 7, 'steel2'); }, 'steel0');
    teil(s, (p) => rad(p, 140, 24, 16, false), 'ink');
  }
  // Stahl-Werkbank, darunter auf der Ablage die rote Werkzeugkiste
  werkbank(s, w, h, true, (s2) => teil(s2, (p) => {
    p.rect(26, h - 20, 30, 12, 'red2'); p.rect(26, h - 20, 30, 3, 'red3');
    p.shadeShape('red2', R.red, { depth: 1, highlight: 0 });
    p.rect(39, h - 14, 4, 2, 'steel3');
  }, 'ink'));
  // Montageständer
  teil(s, (p) => {
    p.rect(80, 42, 4, top - 42, 'steel2'); p.rect(80, 42, 1, top - 42, 'steel3');
    p.rect(72, top - 3, 20, 3, 'steel2');
    p.rect(77, 38, 10, 5, 'yellow2');
  }, 'steel0');
  // Hinterrad, Vorderrad (ab p1)
  teil(s, (p) => rad(p, 40, 44, 18, true), 'ink');
  if (phase) teil(s, (p) => rad(p, 124, 44, 18, true), 'ink');
  // Rahmen
  teil(s, (p) => {
    const L = (x0, y0, x1, y1, r = 1.5) => p.thickLine(x0, y0, x1, y1, r, F[2]);
    L(40, 44, 78, 48);            // Kettenstrebe
    L(40, 44, 64, 22);            // Sattelstrebe
    L(64, 20, 78, 48, 2);         // Sitzrohr
    L(66, 26, 104, 22, 2);        // Oberrohr
    L(78, 48, 106, 28, 2);        // Unterrohr
    L(104, 18, 108, 30, 2);       // Steuerrohr
    L(108, 30, 124, 44);          // Gabel
    p.shadeShape(F[2], F, { depth: 1, highlight: 1 });
    p.set(70, 25, F[4]).set(80, 24, F[4]).set(90, 23, F[4]);
  }, F[0]);
  // Kette, Kurbel, Pedale
  teil(s, (p) => {
    p.circle(78, 48, 5, 'steel3'); p.circle(78, 48, 2, 'steel2');
    p.line(42, 46, 74, 52, 'charcoal3'); p.line(42, 42, 74, 44, 'charcoal3');
    p.thickLine(78, 48, 72, 56, 1, 'steel2'); p.rect(68, 56, 8, 3, 'charcoal3');
  }, 'charcoal1');
  // Sattel, Lenker, Klingel
  teil(s, (p) => {
    p.rect(63, 17, 2, 4, 'steel2');
    p.rrect(54, 13, 20, 5, 'walnut2', 2); p.rect(55, 13, 12, 1, 'walnut3');
    p.rect(103, 9, 2, 10, 'steel2');
    p.line(96, 10, 112, 8, 'steel2'); p.line(96, 11, 112, 9, 'steel3');
    p.rect(94, 9, 5, 4, 'charcoal3'); p.rect(110, 7, 5, 4, 'charcoal3');
    p.rect(106, 5, 4, 3, 'yellow2'); p.set(106, 5, 'yellow4');
  }, 'ink');
  // Schutzblech hinten
  teil(s, (p) => { for (let a = -2.6; a < -0.6; a += 0.04) p.set(40 + Math.round(Math.cos(a) * 21), 44 + Math.round(Math.sin(a) * 21), F[3]); }, null);
  if (phase === 2) {
    // Korb mit Blume und Fähnchen hinten
    teil(s, (p) => {
      p.rect(110, 14, 16, 11, 'birch2');
      for (let x = 111; x < 126; x += 3) p.rect(x, 15, 1, 9, 'birch1');
      p.rect(110, 14, 16, 2, 'birch3');
    }, R.birch);
    teil(s, (p) => { p.rect(117, 6, 1, 8, 'green2'); p.rect(115, 3, 5, 4, 'pink2'); p.set(117, 4, 'yellow2'); }, 'pink0');
    teil(s, (p) => { p.rect(30, 6, 1, 32, 'steel2'); p.poly([[31, 6], [42, 9], [31, 13]], 'orange2'); }, 'ink');
    s.sparkle(88, 14, 'white', 2).sparkle(58, 34, 'white', 1);
  }
  // Werkzeug auf der Bank: Schraubenschlüssel und Ölkännchen
  teil(s, (p) => {
    p.rect(12, top - 3, 18, 3, 'steel3'); p.circle(10, top - 2, 3, 'steel3'); p.circle(10, top - 2, 1, null);
  }, 'steel0');
  teil(s, (p) => {
    p.rect(140, top - 12, 12, 12, 'green2'); p.rect(140, top - 12, 12, 2, 'green3');
    p.line(151, top - 10, 160, top - 18, 'steel2'); p.rect(144, top - 15, 4, 3, 'steel2');
    p.shadeShape('green2', R.green, { depth: 1, highlight: 1 });
  }, 'ink');
  return s;
}

// --------------------------------------------------------------------------- Spielzeug 68×44
function spielzeug(phase) {
  const w = 136, h = 88, s = new Sprite(w, h);
  const top = h - 30;
  werkbank(s, w, h, false);
  // Schraubstock links
  teil(s, (p) => {
    p.rect(4, top - 10, 14, 10, 'blue2'); p.rect(4, top - 14, 6, 4, 'blue2'); p.rect(12, top - 14, 6, 4, 'blue2');
    p.shadeShape('blue2', R.blue, { depth: 1, highlight: 1 });
    p.rect(1, top - 7, 3, 2, 'steel3');
  }, 'ink');
  // Leimtopf und Hobelspäne
  teil(s, (p) => { p.rect(122, top - 9, 10, 9, 'cream3'); p.rect(122, top - 9, 10, 2, 'porcelain1'); p.rect(125, top - 14, 2, 6, 'wood3'); }, R.cream);
  for (const [x, c] of [[100, 'wood4'], [94, 'birch4'], [116, 'wood4']]) s.rect(x, top - 2, 3, 2, c).set(x + 1, top - 3, c);
  // Fahrgestell
  const cy = top - 12;
  teil(s, (p) => {
    p.rect(20, cy, 84, 9, 'birch2');
    p.rect(20, cy, 84, 1, 'birch3').rect(20, cy + 8, 84, 1, 'birch1');
    p.rect(14, cy + 3, 6, 3, 'birch1');                              // Kupplung
  }, R.walnut, [0, 1]);
  // Wagen: blau, gelb
  const block = (x, y, bw, bh, r) => teil(s, (p) => {
    p.rect(x, y, bw, bh, r[2]);
    p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
    p.rect(x + 3, y + 3, bw - 6, 2, r[3]);
  }, r[0], [1, 0]);
  block(22, cy - 20, 26, 20, R.blue);
  block(51, cy - 18, 22, 18, R.yellow);
  s.rect(26, cy - 15, 8, 8, 'glass2').rect(37, cy - 15, 8, 8, 'glass2').set(26, cy - 15, 'white').set(37, cy - 15, 'white');
  // Herz am gelben Wagen
  s.rect(58, cy - 12, 3, 2, 'red2').rect(62, cy - 12, 3, 2, 'red2').rect(58, cy - 10, 7, 2, 'red2').rect(59, cy - 8, 5, 1, 'red2').set(61, cy - 7, 'red2');
  s.set(59, cy - 12, 'red4');
  if (phase === 0) {
    // Führerhaus liegt rechts auf der Bank
    block(104, top - 26, 26, 26, R.red);
    s.rect(109, top - 21, 8, 8, 'glass2').set(109, top - 21, 'white');
  } else {
    block(76, cy - 32, 28, 32, R.red);                                                         // Führerhaus
    teil(s, (p) => { p.rect(73, cy - 37, 34, 6, 'red3'); p.rect(73, cy - 37, 34, 1, 'red4'); }, R.red);   // Dach
    s.rect(81, cy - 26, 9, 9, 'glass2').rect(93, cy - 26, 8, 9, 'glass2').set(81, cy - 26, 'white');
  }
  if (phase === 2) {
    // Räder, Schornstein, Glocke
    for (const rx of [30, 56, 82, 98]) teil(s, (p) => {
      p.circle(rx, cy + 10, 6, 'charcoal2'); p.circle(rx, cy + 10, 3, 'wood3'); p.rect(rx - 1, cy + 9, 2, 2, 'wood1');
    }, 'ink');
    teil(s, (p) => { p.rect(104, cy, 16, 9, 'red2'); p.rect(104, cy, 16, 1, 'red3'); p.rect(118, cy + 2, 3, 5, 'yellow2'); }, R.red);   // Kessel vorn
    teil(s, (p) => {
      p.rect(108, cy - 22, 9, 22, 'charcoal3'); p.rect(106, cy - 27, 13, 6, 'charcoal3');
      p.shadeShape('charcoal3', R.charcoal, { depth: 1, highlight: 1 });
    }, 'ink');
    teil(s, (p) => { p.rrect(64, cy - 28, 7, 7, 'gold2', 2); p.set(65, cy - 27, 'gold4'); }, R.gold);
    s.sparkle(92, cy - 42, 'white', 2).sparkle(38, cy - 26, 'white', 1);
  }
  return s;
}

// --------------------------------------------------------------------------- Waschanlage 99×61
const PW = 198, PH = 122;
function buerste(p, x, y, w, h, k, r) {                            // senkrechte Walzenbürste, k = Drehphase 0–3
  p.rect(x, y, w, h, r[2]);
  for (let yy = y; yy < y + h; yy++) {
    const band = Math.floor((yy - y + k * 3) / 6) % 2;
    if (band) p.rect(x, yy, w, 1, r[3]);
  }
  p.rect(x, y, 2, h, r[1]).rect(x + w - 2, y, 2, h, r[1]);
  for (let yy = y + 1; yy < y + h; yy += 3) p.set(x - 1, yy, r[3]).set(x + w, yy + 1, r[3]);   // Borsten
  p.rect(x + Math.floor(w / 2) - 1, y - 6, 2, 6, 'steel2');
}

function auto(s, dreckig, sauber) {
  // Kleines rundes Auto, Mitte x 99, Boden y PH
  teil(s, (p) => {
    p.rrect(38, 78, 122, 32, 'red2', 6);                            // Karosserie
    p.rrect(58, 54, 74, 30, 'red2', 6);                             // Kabine
    p.shadeShape('red2', R.red, { depth: 2, highlight: 1 });
    p.rect(42, 80, 112, 2, 'red3');
  }, 'ink');
  teil(s, (p) => {                                                  // Fenster
    p.rrect(64, 59, 30, 20, 'glass2', 3); p.rrect(98, 59, 28, 20, 'glass2', 3);
    p.rect(66, 61, 4, 2, 'white').rect(66, 63, 2, 2, 'white');
    p.rect(100, 61, 4, 2, 'white');
  }, R.red);
  s.rect(95, 84, 1, 20, 'red1').rect(114, 90, 8, 2, 'red1');         // Tür und Griff
  // Lichter und Stoßstangen
  teil(s, (p) => { p.rrect(150, 86, 8, 7, 'yellow2', 2); p.set(151, 87, 'yellow4'); }, R.yellow);
  teil(s, (p) => { p.rrect(38, 86, 6, 7, 'coral3', 2); }, R.red);
  teil(s, (p) => { p.rect(34, 102, 20, 5, 'steel3'); p.rect(146, 102, 20, 5, 'steel3'); p.rect(34, 102, 20, 1, 'steel4'); p.rect(146, 102, 20, 1, 'steel4'); }, 'steel0');
  // Räder
  for (const rx of [66, 134]) teil(s, (p) => {
    p.circle(rx, 108, 12, 'charcoal2'); p.circle(rx, 108, 6, 'steel3'); p.circle(rx, 108, 2, 'steel2');
    p.set(rx - 3, 105, 'white'); p.set(rx - 8, 101, 'charcoal4');
  }, 'ink');
  if (dreckig) {
    const fleck = [[50, 96, 6, 4], [72, 92, 4, 3], [104, 98, 7, 4], [130, 94, 5, 3], [142, 99, 4, 3], [84, 66, 5, 3], [118, 72, 4, 2]];
    for (const [fx, fy, rx, ry] of fleck) {
      s.ellipse(fx, fy, rx, ry, 'walnut2');
      s.set(fx - 1, fy - 1, 'walnut3').set(fx + rx, fy + ry, 'walnut1').set(fx + rx + 2, fy + ry + 2, 'walnut2');
    }
  }
  if (sauber) {
    s.rect(46, 84, 30, 1, 'red4').rect(70, 57, 18, 1, 'red4');
    s.sparkle(150, 80, 'white', 2).sparkle(80, 52, 'white', 2);
  }
}

function portal(s, k, nass) {
  // Säulen links und rechts, Querbalken mit Schild, Lämpchen
  for (const px of [0, PW - 16]) teil(s, (p) => {
    p.rect(px, 18, 16, PH - 18, 'blue3');
    p.shadeShape('blue3', R.blue, { depth: 1, highlight: 1 });
    for (let y = 30; y < PH - 6; y += 14) p.rect(px + 3, y, 10, 2, 'blue4');
    p.rect(px - 2, PH - 6, 20, 6, 'steel2');
  }, 'ink');
  teil(s, (p) => {
    p.rect(0, 8, PW, 16, 'blue3');
    p.shadeShape('blue3', R.blue, { depth: 2, highlight: 1 });
    for (let x = 4; x < PW; x += 10) p.rect(x, 12, 6, 2, 'blue4');
  }, 'ink');
  // Lämpchen auf dem Balken (Ampel: grün = fertig, orange = waschen, rot = dreckig)
  const lamp = k === 'p2' ? 'teal2' : k === 'p1' ? 'yellow2' : 'coral3';
  for (const lx of [22, PW - 30]) teil(s, (p) => { p.rect(lx, 2, 8, 6, lamp); p.set(lx + 1, 3, 'white'); }, 'ink');
  // Schild mit Auto und Blasen
  teil(s, (p) => { p.rrect(PW / 2 - 24, 0, 48, 22, 'cream3', 4); }, R.blue);
  s.rrect(PW / 2 - 13, 9, 22, 7, 'red2', 2).rrect(PW / 2 - 8, 5, 12, 5, 'red2', 2);
  s.rect(PW / 2 - 6, 6, 4, 3, 'glass2').rect(PW / 2 - 1, 6, 3, 3, 'glass2');
  s.circle(PW / 2 - 8, 16, 2, 'charcoal2').circle(PW / 2 + 4, 16, 2, 'charcoal2');
  for (const [bx, by, br] of [[PW / 2 + 14, 7, 3], [PW / 2 + 18, 14, 2], [PW / 2 - 18, 9, 2]]) {
    s.circle(bx, by, br, 'glass3'); s.set(bx - 1, by - 1, 'white');
  }
  // Düsen unter dem Balken
  for (let x = 30; x < PW - 30; x += 22) s.rect(x, 24, 4, 3, 'steel2');
  if (nass) {
    // Tropfen und Schaumflocken
    for (let i = 0; i < 18; i++) {
      const x = 22 + Math.floor(hash(i * 7 + 1) * (PW - 44)), y = 28 + ((Math.floor(hash(i * 13 + 5) * 80) + nass * 20) % 82);
      if (i % 3) s.rect(x, y, 2, 4, 'glass3').set(x, y, 'white');
      else { s.circle(x, y, 3, 'cream3'); s.set(x - 1, y - 1, 'white'); s.set(x + 2, y + 2, 'porcelain1'); }
    }
  }
}

function waschanlage(k, n = 0) {
  const s = new Sprite(PW, PH);
  const nass = k === 'p1';
  // Bürsten hinten (links, rechts)
  teil(s, (p) => buerste(p, 20, 34, 14, 82, nass ? n : 0, R.pink), R.pink);
  teil(s, (p) => buerste(p, PW - 34, 34, 14, 82, nass ? (4 - n) % 4 : 0, R.lilac), R.lilac);
  auto(s, k === 'p0', k === 'p2');
  if (nass) {
    // Schaum auf dem Auto
    const blasen = [[60, 76, 6], [72, 74, 5], [84, 52, 5], [100, 50, 6], [116, 52, 5], [128, 76, 6], [142, 78, 5], [50, 78, 4], [110, 76, 4]];
    for (const [bx, by, br] of blasen) {
      const wob = (n + bx) % 2;
      s.circle(bx, by - wob, br, 'cream3');
      s.circle(bx + 1, by - wob + 1, br - 1, 'porcelain2');
      s.set(bx - Math.floor(br / 2), by - wob - Math.floor(br / 2), 'white');
    }
  }
  portal(s, k, nass ? n + 1 : 0);
  if (k === 'p2') {
    // kleiner Regenbogen im Sprühnebel
    const farben = ['red3', 'orange3', 'yellow3', 'teal3', 'blue3', 'lilac3'];
    for (let i = 0; i < farben.length; i++) {
      for (let a = Math.PI; a <= 2 * Math.PI; a += 0.01) {
        const rr = 34 - i * 2;
        const x = Math.round(PW / 2 + Math.cos(a) * rr * 1.4), y = Math.round(52 + Math.sin(a) * rr * 0.6);
        if (s.get(x, y) === null) s.set(x, y, farben[i]);
      }
    }
  }
  return s;
}

// --------------------------------------------------------------------------- Kartenbild 14×14
function kartenbild() {
  const s = new Sprite(14, 14);
  // Schraubenzieher schaut aus der Kiste (gelber Griff)
  s.part((p) => { p.rect(10, 1, 2, 3, 'yellow2'); p.set(10, 1, 'yellow4'); p.rect(10, 4, 1, 2, 'steel3'); }, 'ink');
  // Griff
  s.part((p) => { p.rect(3, 2, 6, 1, 'steel3'); p.rect(3, 2, 1, 4, 'steel3'); p.rect(8, 2, 1, 4, 'steel3'); }, 'ink');
  // rote Werkzeugkiste mit Deckelfuge und Schloss
  s.part((p) => {
    p.rect(1, 6, 12, 7, 'red2');
    p.rect(1, 6, 12, 1, 'red4'); p.rect(1, 7, 12, 1, 'red3');
    p.rect(1, 9, 12, 1, 'red1'); p.rect(12, 7, 1, 6, 'red1'); p.rect(1, 12, 12, 1, 'red1');
    p.rect(6, 8, 2, 3, 'yellow2'); p.set(6, 8, 'yellow4');
  }, 'ink');
  return s;
}

// ======================================================================================== Blatt
const bild = ortsbild();
const sheet = new SheetBuilder('ort-werkstatt');
sheet.add(ORT, bild, { logical: [BREITE, MAX_H] });
sheet.add(ORT + '.eingang', eingang(), { logical: [20, 32] });
for (let p = 0; p < 3; p++) sheet.add(ORT + '.fahrrad.p' + p, fahrrad(p), { logical: [83, 47] });
for (let p = 0; p < 3; p++) sheet.add(ORT + '.spielzeug.p' + p, spielzeug(p), { logical: [68, 44] });
sheet.add(ORT + '.waschanlage.p0', waschanlage('p0'), { logical: [99, 61] });
for (let n = 0; n < 4; n++) sheet.add(ORT + '.waschanlage.p1.' + n, waschanlage('p1', n), { logical: [99, 61], tag: ORT + '.waschanlage.p1', duration: 120 });
sheet.add(ORT + '.waschanlage.p2', waschanlage('p2'), { logical: [99, 61] });
sheet.add('ui.ort.' + LOC, kartenbild(), { logical: [7, 7] });
sheet.write(artDir(import.meta.url));

const vi = process.argv.indexOf('--vorschau');
if (vi >= 0) vorschau(process.argv[vi + 1] || '.');

/** Prüfbilder: Ort mit Taghimmel und den Dingen an ihren Plätzen, Nacht, Ausschnitte (nicht nach art/). */
function vorschau(dir) {
  const szene = (phase, n = 0) => {
    const z = new Sprite(SW, SH);
    for (let y = 0; y < SH; y++) z.rect(0, y, SW, 1, y < SH * 0.4 ? 'sky2' : 'sky3');
    z.blit(bild);
    const at = (spr, lx, lh) => z.blit(spr, X(lx), Y(BODEN - lh));
    at(eingang(), 3, 32);
    at(fahrrad(phase), 35, 47);
    at(spielzeug(phase), 136, 44);
    at(waschanlage('p' + phase, n), 224, 61);
    return z;
  };
  const a = szene(0);
  a.toPNG(join(dir, 'werkstatt-szene.png'), 2);
  szene(1, 1).toPNG(join(dir, 'werkstatt-szene1.png'), 2);
  szene(2).toPNG(join(dir, 'werkstatt-szene2.png'), 2);
  a.night().toPNG(join(dir, 'werkstatt-nacht.png'), 1);
  a.crop(0, Y(50), 420, Y(216) - Y(50)).toPNG(join(dir, 'werkstatt-links.png'), 3);
  a.crop(380, Y(50), 320, Y(216) - Y(50)).toPNG(join(dir, 'werkstatt-rechts.png'), 3);
  const d = new Sprite(720, 400);
  d.rect(0, 0, 720, 400, '#c4e8cd');
  for (let p = 0; p < 3; p++) { d.blit(fahrrad(p), 4 + p * 172, 4); d.blit(spielzeug(p), 4 + p * 172, 104); }
  d.blit(waschanlage('p0'), 4, 200); d.blit(waschanlage('p1', 0), 208, 200); d.blit(waschanlage('p2'), 412, 200);
  d.blit(waschanlage('p1', 2), 520, 4);
  d.blit(eingang(), 620, 200);
  d.blit(kartenbild().scaled(4), 620, 300);
  d.toPNG(join(dir, 'werkstatt-dinge.png'), 2);
}
