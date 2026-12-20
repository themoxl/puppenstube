// Objektblatt „strand“ (HD, 2×): alle Dinge, Hand-Dinge, Pose-Zusatz, Partikel und Symbole des Packs Strand.
// Start: node src/packs/45-strand/art-src/strand.mjs [--vorschau]   -> art/strand.png + art/strand.json
// Der Ort selbst (Kulisse 'ort.strand', Delfine, Möwen, Glitzern, Wasser vorn) gehört nicht hierher (ort-*.mjs).
//
// Bestand (Frame-Name -> Herkunft im Code). Größen in HD-px; ohne Angabe: genau 2w×2h, Anker unten links.
// Wo das Bild über das logische Rechteck ragt, steht ein Pivot (Slice): dieses Pixel liegt auf (x, y+h).
//
// 10-dinge.js
//   strand:strandkorb.aus / .an           Strandkorb 20×22, s.on = Markise ausgeklappt (ragt 2 px links/rechts)
//                                         48×44, Pivot {4,44}
//   strand:sandburg.haufen                 Sandburg 24×24, tuerme 0 (flacher Haufen)
//   strand:sandburg.nass                   flach > 0 (nasser Haufen nach der Welle, Tropfen)
//   strand:sandburg.tuerme1 … .tuerme4     tuerme 1–4
//   strand:sandburg.tuerme5.0/.1           tuerme 5, Fahne weht (2 Bilder, 2 Hz; Tag strand:sandburg.tuerme5)
//   strand:tretboot                        Schwanen-Tretboot 26×14, ruhig. 64×36, Pivot {6,36}
//                                         (Kopf ragt 3 px nach oben, Wellen 3 px seitlich)
//   strand:tretboot.schaukeln.0–3          s.v > 0: schaukelt (bob 0, −1, 0, +1 logisch)
//   strand:tretboot.fahrt.0–3              besetzt: Schaufelrad dreht, Wellen hinten/vorn, schaukelt
//   strand:leuchtturm                      Leuchtturm 24×80, tags, Licht aus. 56×160, Pivot {4,160} (Felsen ragen 2 px)
//   strand:leuchtturm.an.0/.1              s.licht > 0 tags: Laterne hell, Strahl links/rechts (1,5 Hz)
//   strand:leuchtturm.nacht                night: Laterne hell, Fenster Nachtglas (Lichtkegel bleibt Code: leuchten)
//   strand:strandbude.<sorte>              Strandbude 30×30, s.sorte 0–3 = erdbeer, vanille, schoko, pommes (Schild)
//                                         64×60, Pivot {2,60} (Markise ragt 1 px)
//   strand:strandbude.<sorte>.bimmeln.0/.1 s.wiggle > 0: Glöckchen schwingt (sw −1/+1)
//   strand:laterne.aus / .an / .aus.nacht  Laterne 10×28, s.on, night (Glas)
//   strand:ferienbett                      Ferienbett 30×15
//   strand:deckenlampe.aus / .an           Muschellampe 10×7, s.on
//   strand:muschelbrett.leer / .voll       Muschelbrett 24×12: alle grau umrandet / alle sechs gefunden
//   strand:muschelbrett.m0 … .m5           einzelne gefundene Muschel 10×6 HD für das Overlay (64 Kombinationen):
//                                         Anker unten links = logisch (x+2+(i%3)*7, y+6+floor(i/3)*4)
//   item.strand:eis                        Hand-Ding Eis (Erdbeer), 8×16, Pivot {2,12} = Handpunkt (x, y)
//   item.strand:eis.vanille / .schoko      dieselbe Waffel mit den anderen Sorten (data.sorte 1/2), Zusatz
//   item.strand:pommes                     Hand-Ding Pommes, 10×14, Pivot {4,10}
//   (Posen strand:doesen, strand:paddeln: nur Arme/Gesicht/zzz, nichts zu zeichnen)
// 20-meer.js
//   strand:welle.frei.0–3                  Badestelle 44×12: Wasser wogt (wob 0, −1, 0, +1), Schwimmring wartet
//   strand:welle.benutzt.0–3               dasselbe ohne Ring (o.occ besetzt)
//   strand:welle.brecher.0–3               s.rollen > 0: heranrollende Welle, Höhe 9/7/5/3 px (k groß -> klein).
//                                         56×32, Pivot {6,32} = (wx, Fuß); der Code schiebt sie nach links
//   strand:flaschenpost.leer               Flaschenpost 12×8, !s.da (nasser Streifen)
//   strand:flaschenpost.da.0–3             s.da: Flasche schaukelt (bob 0, −1, 0, +1)
//   strand:schatztruhe.versteckt           Schatztruhe 12×10, phase 0. 28×26, Pivot {2,26} (Deckel offen ragt 3 px hoch)
//   strand:schatztruhe.markiert            phase 1: rotes X im Sand
//   strand:schatztruhe.zu.0/.1             phase 2: ausgegraben, zu, Goldband; .0 mit Funkeln (500 ms), .1 ohne
//   strand:schatztruhe.offen.0–3           phase 3: offen, voller Gold, Funkeln wandert (2 Hz)
//   strand:muschel.leer                    Muschel 10×6, !s.da (Delle im Sand)
//   strand:muschel.<art>.0/.1              s.art 0–5 = herz, jakob, schnecke, mies, seestern, perle; .0 mit Glanz
//   strand:krebs                           Krebs 12×7, ruhig
//   strand:krebs.lauf.0/.1                 s.lauf > 0: Beine trippeln (8 Hz)
//   strand:krebs.winken.0/.1               s.scheren > 0: Scheren hoch 1/2 (4 Hz)
//   strand:krebs.flink.0–3                 lauf und scheren zugleich (Beine 8 Hz × Scheren 4 Hz)
//   pose.strand:baden.over.<b>             Overlay Schwimmring (Pose strand:baden) je Rumpfklasse b6x4, b7x5,
//                                         b8x7, b8x8: 2·(bw+4) × 6, Anker unten links = logisch (bx−2, bodyTop+5)
// 00-pack.js
//   p.strand:tropfen                       Partikel Tropfen (R 1×2), 4×5, Pivot {1,1} = (x, y)
//   p.strand:muschel.0–5                   Partikel Muschel in p.color = Farbe der Art 0–5, 8×8, Pivot {4,5}
//   p.strand:muenze                        Partikel Münze, 8×8, Pivot {4,4}
//   icon.strand:muschel                    Orts-/Wunsch-Symbol Jakobsmuschel 14×14
//   icon.strand:muschel0 … muschel5        Album-Sticker der sechs Muscheln (api._stickers), 14×14
//   icon.strand:schatz                     Album-Sticker Schatz, 14×14
// Nicht hier: Kulisse und backdropDyn (Delfine, Möwen, Glitzer, Schaum), wasserVorn, Lichtkegel (leuchten-Hook).
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Sprite, RAMPS, rampOf, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// ------------------------------------------------------------------ Blatt mit Doppelpunkt-Namen
// sheet.mjs erlaubt in Frame-Namen keinen Doppelpunkt, der Plan (§2.3) verlangt aber '<pack>:<typ>'.
// Darum intern ein Platzhalter, der beim Bauen wieder zum Doppelpunkt wird.
const DP = '_DP_';
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) { return super.add(name.split(':').join(DP), sprite, opts); }
  build() {
    const r = super.build();
    const fix = (n) => n.split(DP).join(':');
    const frames = {};
    for (const [k, v] of Object.entries(r.json.frames)) frames[fix(k)] = v;
    r.json.frames = frames;
    for (const s of r.json.meta.slices) s.name = fix(s.name);
    return r;
  }
}

// ------------------------------------------------------------------ Farben (nur PAL/RAMPS)
const R = RAMPS;
const KORB = R.birch;                                                   // Korbgeflecht
const SANDB = ['#a8784a', '#dcb874', '#f2c88e', '#fbecbf', '#fff8e2'];  // Sandburg (BURG ≈ wood4)
const NASS = ['#a8784a', '#b89070', '#dcb874', '#f2c88e', '#fbecbf'];   // nasser Sand (BURG_N ≈ sand1)
const SCHWAN = R.porcelain;
const BUDE = ['#25645f', '#4fc0b5', '#86dccf', '#c8f4ec', '#ffffff'];   // helles Türkis (BUDE ≈ teal3)
const DECKE = ['#25645f', '#4fc0b5', '#86dccf', '#c8f4ec', '#ffffff'];
const BETT = ['#2f3f78', '#5b9bd5', '#8dc2ef', '#cde6fb', '#ffffff'];   // helles Blau (BETT ≈ blue3)
const SCHALE = ['#9e4373', '#f49ac1', '#ffbfd8', '#ffe2ee', '#ffffff']; // Muschellampe (≈ pink3)
const LAMPE = R.lamp;
const DECKEL = ['#43283a', '#6e4434', '#a8703f', '#c98b55', '#dfa772']; // Truhendeckel (woodDark)
const BRETT = ['#5e3a3c', '#c98b55', '#dfa772', '#f2c88e', '#ffe3b4'];  // woodLight
const FLASCHE = ['#2c6648', '#459458', '#86dccf', '#d6f6b4', '#ffffff'];
const KREBS = ['#8a2c45', '#bf414c', '#e5534b', '#f57f66', '#ffb38e'];
const LATERNE = ['#454760', '#5a5d72', '#6f6f7c', '#a3a3ad', '#d6d6de'];
const STAHL = R.steel;
const WASSER = '#86dccf', WASSER_L = '#c8f4ec', WASSER_D = '#4fc0b5';    // WASSER ≈ teal3, WASSER_L ≈ teal4
const SAND_D = '#dcb874';
const LICHT = '#fff3b0';                                                 // = fire4

// Sechs Muschelarten: Rampe (Mitte = Farbe aus MUSCHEL_FARBE)
const ARTEN = ['herz', 'jakob', 'schnecke', 'mies', 'seestern', 'perle'];
const MRAMPE = [
  R.pink,
  R.orange,
  ['#7a5048', '#c9b39a', '#e2d2c0', '#f6ead8', '#fffaf2'],
  ['#2f3f78', '#7d5fb8', '#a596cc', '#cdbfe8', '#fbf4ff'],
  ['#94452f', '#d06a3a', '#f57f66', '#ffc27a', '#ffe3b4'],
  ['#25645f', '#4fc0b5', '#86dccf', '#c8f4ec', '#ffffff'],
];

// ------------------------------------------------------------------ Helfer
/** Linie nur über schon gefüllten Pixeln (Rillen, Maserung innerhalb einer Fläche). */
function lineOn(p, x0, y0, x1, y1, c, nur = null) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    const v = p.get(x0, y0);
    if (v !== null && (!nur || nur.includes(v))) p.set(x0, y0, c);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

/**
 * Wie Sprite.part(), aber der Schlagschatten bleibt in der Palette: Jedes beschattete Pixel wird
 * um einen Ton seiner eigenen Rampe dunkler (part({shadow}) mischt Fremdfarben). v = [dx, dy].
 */
function teil(s, fn, umriss, v) {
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
      if (i >= 2) s.set(tx, ty, r[i - 1]);
    }
  }
  return s.blit(p);
}

/** Fächerform (Herz-, Jakobs-, Perlmuschel): oben rund, unten zum Schloss hin schmal. */
function faecher(x, y, w, h, schloss = 0.2) {
  const cx = x + w / 2, rx = w / 2, ry = h * 0.62, cy = y + ry, pts = [];
  for (let a = 180; a <= 360; a += 10) {
    const r = (a * Math.PI) / 180;
    pts.push([cx + Math.cos(r) * rx, cy + Math.sin(r) * ry]);
  }
  pts.push([cx + w * 0.42, y + h * 0.82], [cx + w * schloss, y + h], [cx - w * schloss, y + h], [cx - w * 0.42, y + h * 0.82]);
  return pts;
}

/** Eine Muschel der Art a (0–5) ohne Umriss in das Rechteck (x, y, w, h) zeichnen. */
function muschelForm(p, a, x, y, w, h) {
  const r = MRAMPE[a];
  const cx = x + w / 2;
  if (a === 0 || a === 1) {                               // Herzmuschel / Jakobsmuschel: Fächer mit Rippen
    p.poly(faecher(x, y, w, h - (a === 1 ? 1 : 0), a === 1 ? 0.14 : 0.22), r[2]);
    if (a === 1) {                                          // Öhrchen am Schloss
      const ew = Math.max(2, Math.round(w * 0.22));
      p.rect(Math.round(cx - ew - w * 0.1), y + h - 2, ew, 2, r[2]);
      p.rect(Math.round(cx + w * 0.1), y + h - 2, ew, 2, r[2]);
    }
    p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
    const n = w >= 10 ? 4 : 2;
    for (let k = 1; k <= n; k++) {
      const ang = Math.PI + (Math.PI * k) / (n + 1);
      const tx = cx + Math.cos(ang) * w * 0.55, ty = y + h * 0.62 + Math.sin(ang) * h * 0.7;
      lineOn(p, cx - 0.5, y + h - 1, tx, ty, r[1], [r[2], r[3], r[4]]);
    }
    if (w >= 8) p.set(Math.round(x + w * 0.3), y + 1, r[4]);
  } else if (a === 2) {                                   // Schnecke: Kegel mit Spirale, Spitze oben rechts
    p.ellipse(x + w * 0.4 - 0.5, y + h * 0.6 - 0.5, w * 0.4, h * 0.4, r[2]);
    p.poly([[x + w * 0.25, y + h * 0.35], [x + w, y], [x + w * 0.8, y + h]], r[2]);
    p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
    const n = w >= 10 ? 3 : 2;
    for (let k = 0; k < n; k++) {                       // Windungen
      const u = 0.42 + k * 0.17;
      lineOn(p, x + w * u, y + h, x + w * (u + 0.2), y + h * 0.05, r[1], [r[2], r[3], r[4]]);
    }
    if (w >= 8) {                                        // Öffnung unten links
      p.ellipse(x + w * 0.2, y + h * 0.68, Math.max(1, w * 0.12), Math.max(1, h * 0.2), r[1]);
      p.set(Math.round(x + w * 0.2), Math.round(y + h * 0.68), r[0]);
    }
    p.set(Math.round(x + w * 0.35), Math.round(y + h * 0.3), r[4]);
  } else if (a === 3) {                                   // Miesmuschel: schräges Oval
    const pts = [], rx = w * 0.5, ry = h * 0.36, cy = y + h / 2, rot = -0.42;
    for (let t = 0; t < 360; t += 15) {
      const q = (t * Math.PI) / 180, ex = Math.cos(q) * rx, ey = Math.sin(q) * ry;
      pts.push([cx + ex * Math.cos(rot) - ey * Math.sin(rot), cy + ex * Math.sin(rot) + ey * Math.cos(rot)]);
    }
    p.poly(pts, r[2]);
    p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
    if (w >= 8) lineOn(p, x + w * 0.2, y + h * 0.85, x + w * 0.85, y + h * 0.15, r[1], [r[2]]);
    p.set(Math.round(x + w * 0.4), Math.round(y + h * 0.35), r[4]);
  } else if (a === 4) {                                   // Seestern: fünf Arme, Tupfen
    const pts = [], cy = y + h * 0.56, ro = Math.min(w * 0.55, h * 0.62), ri = ro * 0.45;
    for (let k = 0; k < 10; k++) {
      const q = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? ri : ro;
      pts.push([cx + Math.cos(q) * rr * (w / h > 1.2 ? 1.25 : 1), cy + Math.sin(q) * rr]);
    }
    p.poly(pts, r[2]);
    p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
    if (w >= 10) for (const [dx, dy] of [[0, -0.15], [-0.22, 0.05], [0.22, 0.05]]) p.set(Math.round(cx + dx * w - 0.5), Math.round(cy + dy * h), r[4]);
  } else {                                                // Perlmuschel: offen, mit Perle
    p.ellipse(cx - 0.5, y + h / 2, w / 2 - 0.5, h / 2 - 0.5, r[2]);
    p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
    if (w >= 8) {
      p.ellipse(cx - 0.5, y + h / 2 + 0.5, w / 2 - 2.5, h / 2 - 2, r[4]);
      p.circle(cx - 0.5, y + h / 2 + 0.5, w >= 12 ? 1.5 : 0.8, '#ffffff');
      if (w >= 12) p.set(Math.round(cx), Math.round(y + h / 2 + 1), 'porcelain1');
    } else {
      p.set(Math.round(cx - 0.5), Math.round(y + h / 2), '#ffffff');
    }
  }
}

/** Muschel mit Umriss: Form im Inneren (x+1, y+1, w-2, h-2), Umriss im dunkelsten Ton der Art. */
function muschel(s, a, x, y, w, h) {
  s.part((p) => muschelForm(p, a, x + 1, y + 1, w - 2, h - 2), MRAMPE[a]);
}

// ------------------------------------------------------------------ Strandkorb 20×22
function strandkorb(an) {
  const s = new Sprite(48, 44), X = 4;
  // Haube (gerundet), innen gestreiftes Futter
  s.part((p) => {
    p.rrect(X + 2, 0, 36, 30, KORB[3], 4);
    p.shadeShape(KORB[3], KORB, { depth: 2, highlight: 1 });
    for (let y = 5; y < 28; y += 4) lineOn(p, X + 4, y, X + 35, y, KORB[2], [KORB[3]]);
    for (let y = 7; y < 28; y += 4) for (let x = X + 5 + ((y >> 2) % 2) * 3; x < X + 35; x += 6) if (p.get(x, y) === KORB[3]) p.set(x, y, KORB[4]);
  }, KORB);
  s.part((p) => {
    p.rrect(X + 8, 9, 24, 19, 'cream3', 2);
    for (const sx of [X + 10, X + 18, X + 26]) p.rect(sx, 9, 4, 19, 'blue2');
    p.replace('cream3', 'cream1', [X + 8, 9, 24, 2]).replace('blue2', 'blue1', [X + 8, 9, 24, 2]);
    p.replace('cream3', 'cream2', [X + 8, 11, 2, 17]).replace('blue2', 'blue1', [X + 30, 11, 2, 17]);
    p.set(X + 23, 12, 'cream4');
  }, KORB);
  // Unterbau mit Sitzpolster
  teil(s, (p) => {
    p.rect(X, 27, 40, 17, KORB[3]);
    p.shadeShape(KORB[3], KORB, { depth: 2, highlight: 1 });
    for (let y = 33; y < 42; y += 4) lineOn(p, X + 2, y, X + 37, y, KORB[2], [KORB[3]]);
    for (let y = 35; y < 42; y += 4) for (let x = X + 4 + ((y >> 2) % 2) * 3; x < X + 37; x += 6) if (p.get(x, y) === KORB[3]) p.set(x, y, KORB[4]);
    p.rect(X + 1, 27, 38, 4, 'blue2').rect(X + 1, 27, 38, 1, 'blue3').rect(X + 1, 30, 38, 1, 'blue1').set(X + 3, 27, 'blue4');
  }, KORB, [0, 1]);
  if (an) {  // Markise ausgeklappt: blau-weiß gestreift mit Bogenkante
    teil(s, (p) => {
      for (let i = 0; i < 12; i++) {
        const blau = i % 2 === 0, x = i * 4;
        p.rect(x, 4, 4, 6, blau ? 'blue2' : 'cream3');
        p.rect(x, 4, 4, 1, blau ? 'blue3' : 'cream4');
        p.rect(x, 9, 4, 1, blau ? 'blue1' : 'cream1');
        p.rect(x, 10, 4, 1, blau ? 'blue2' : 'cream3').rect(x + 1, 11, 2, 1, blau ? 'blue1' : 'cream1');
      }
    }, R.blue, [0, 2]);
  }
  return s;
}

// ------------------------------------------------------------------ Sandburg 24×24
function turm(s, x, y, w, h, R5) {
  teil(s, (p) => {
    p.rect(x, y, w, h, R5[2]);
    p.rect(x, y - 3, 4, 3, R5[2]).rect(x + w - 4, y - 3, 4, 3, R5[2]);   // Zinnen
    if (w >= 14) p.rect(x + (w >> 1) - 2, y - 3, 4, 3, R5[2]);
    p.shadeShape(R5[2], R5, { depth: 1, highlight: 1 });
    p.rect(x + 1, y, 1, h - 1, R5[3]);
    if (h >= 12) {                                                        // Fensterchen mit Bogen
      const fx = x + (w >> 1) - 1;
      p.rect(fx, y + 4, 2, 4, R5[0]).set(fx, y + 4, R5[1]);
    }
    for (let k = 0; k < h; k += 5) p.set(x + w - 3, y + 2 + k, R5[1]);     // Sandkörner
  }, R5[0], [1, 1]);
}

function sandburg(tuerme, { nass = false, fahne = 0 } = {}) {
  const s = new Sprite(48, 48);
  if (tuerme === 0) {                                     // flacher Haufen
    const H = nass ? NASS : SANDB;
    s.part((p) => {
      p.ellipse(24, 47, 20, 8, H[2]);
      p.rect(0, 48, 48, 4, null);
      p.shadeShape(H[2], H, { depth: 2, highlight: 1 });
      p.set(14, 42, H[1]).set(30, 44, H[1]).set(22, 41, H[4]);
      p.rect(16, 44, 2, 2, 'pink2').set(16, 44, 'pink3');                   // kleine Muschel
    }, H[0]);
    if (nass) {                                            // Tropfen von der Welle
      s.rect(8, 33, 2, 3, WASSER_L).set(8, 35, WASSER);
      s.rect(34, 31, 2, 3, WASSER_L).set(34, 33, WASSER);
      s.rect(26, 38, 2, 2, WASSER_L);
    }
    return s;
  }
  // Sockel
  s.part((p) => {
    p.rrect(0, 37, 48, 11, SANDB[2], 3);
    p.shadeShape(SANDB[2], SANDB, { depth: 2, highlight: 1 });
    for (const [x, y] of [[6, 41], [14, 44], [27, 42], [40, 40], [33, 45]]) p.set(x, y, SANDB[1]);
    p.rect(8, 42, 2, 2, 'pink2').set(8, 42, 'pink3');                         // Muschel
    p.rect(36, 43, 2, 2, 'cream3');                                           // Kiesel
  }, SANDB[0]);
  if (tuerme >= 2) turm(s, 4, 26, 10, 12, SANDB);
  if (tuerme >= 3) turm(s, 34, 26, 10, 12, SANDB);
  turm(s, 16, 20, 16, 18, SANDB);
  if (tuerme >= 4) turm(s, 20, 12, 8, 10, SANDB);
  if (tuerme >= 5) {                                       // Fahne, 2 Bilder
    s.rect(22, 0, 2, 9, 'walnut2').set(22, 0, 'walnut3');
    s.part((p) => {
      p.rect(24, 0, 6, 4, 'red2').rect(24, 0, 6, 1, 'red3');
      if (fahne) p.rect(30, 1, 2, 4, 'red2').rect(28, 3, 2, 1, 'red1');
      else p.rect(30, 0, 2, 3, 'red2').rect(30, 0, 2, 1, 'red3');
    }, null);
  }
  return s;
}

// ------------------------------------------------------------------ Tretboot 26×14
function tretboot(bob, rad, welle) {
  const s = new Sprite(64, 36), X = 6, Y = 2 + 2 * bob;
  if (welle !== null) {                                    // Bugwelle und Kielwasser
    const f = welle;
    s.rect(X - 4 - 2 * f, 34, 6, 2, WASSER_L).rect(X - 3 - 2 * f, 34, 2, 1, '#ffffff');
    s.rect(X + 50 + 2 * f, 32, 6, 2, WASSER_L).rect(X + 53 + 2 * f, 32, 2, 1, '#ffffff');
  }
  // Schwanzfedern
  s.part((p) => {
    p.poly([[X - 1, Y + 5], [X + 6, Y + 9], [X + 9, Y + 13], [X + 9, Y + 20], [X + 2, Y + 17]], SCHWAN[2]);
    p.shadeShape(SCHWAN[2], SCHWAN, { depth: 1, highlight: 1 });
    p.set(X + 1, Y + 7, SCHWAN[4]);
  }, SCHWAN);
  // Rumpf
  s.part((p) => {
    p.rrect(X + 4, Y + 12, 44, 16, SCHWAN[2], 5);
    p.rect(X + 4, Y + 12, 10, 5, SCHWAN[2]);
    p.shadeShape(SCHWAN[2], SCHWAN, { depth: 2, highlight: 1 });
    p.rect(X + 8, Y + 24, 36, 1, SCHWAN[1]);
  }, SCHWAN);
  // Sitzbank (blau) im Boot
  s.part((p) => {
    p.rect(X + 9, Y + 10, 24, 3, 'blue2').rect(X + 9, Y + 10, 24, 1, 'blue3').set(X + 10, Y + 10, 'blue4');
  }, R.blue);
  // Flügel
  s.part((p) => {
    p.poly([[X + 10, Y + 16], [X + 28, Y + 15], [X + 32, Y + 18], [X + 26, Y + 22], [X + 12, Y + 21]], SCHWAN[3]);
    p.shadeShape(SCHWAN[3], SCHWAN, { depth: 1, highlight: 1 });
    for (const fx of [X + 16, X + 21, X + 26]) lineOn(p, fx, Y + 21, fx + 2, Y + 18, SCHWAN[1]);
  }, SCHWAN[1]);
  // Schaufelrad
  s.part((p) => {
    p.circle(X + 38, Y + 20, 5, 'pink2');
    p.shadeEllipse(X + 38, Y + 20, 5, 5, R.pink);
    if (rad) { lineOn(p, X + 35, Y + 17, X + 41, Y + 23, 'pink1'); lineOn(p, X + 41, Y + 17, X + 35, Y + 23, 'pink1'); }
    else { lineOn(p, X + 38, Y + 15, X + 38, Y + 25, 'pink1'); lineOn(p, X + 33, Y + 20, X + 43, Y + 20, 'pink1'); }
    p.rect(X + 37, Y + 19, 2, 2, 'cream3');
  }, R.pink);
  // Hals und Kopf
  s.part((p) => {
    p.thickLine(X + 42, Y + 15, X + 42, Y + 9, 2.2, SCHWAN[2]);
    p.thickLine(X + 42, Y + 9, X + 44, Y + 4, 2.2, SCHWAN[2]);
    p.ellipse(X + 45, Y + 3.5, 4, 3, SCHWAN[2]);
    p.shadeShape(SCHWAN[2], SCHWAN, { depth: 1, highlight: 1 });
  }, SCHWAN);
  s.part((p) => {                                          // Schnabel
    p.rect(X + 49, Y + 2, 4, 3, 'orange2').rect(X + 49, Y + 2, 4, 1, 'orange3').set(X + 52, Y + 4, 'orange1');
  }, R.orange);
  s.eye(X + 45, Y + 1, { w: 2, h: 2 });
  s.set(X + 45, Y + 5, 'cheek').set(X + 46, Y + 5, 'cheek');
  return s;
}

// ------------------------------------------------------------------ Leuchtturm 24×80
function leuchtturm(modus) {                               // 'aus' | 'an0' | 'an1' | 'nacht'
  const s = new Sprite(56, 160), X = 4, cx = X + 24;
  const hell = modus !== 'aus', nacht = modus === 'nacht';
  // Felsen
  s.part((p) => {
    p.rrect(0, 148, 56, 12, STAHL[2], 3);
    p.rrect(X + 34, 143, 14, 9, STAHL[2], 3);
    p.shadeShape(STAHL[2], STAHL, { depth: 2, highlight: 1 });
    lineOn(p, 14, 152, 18, 158, STAHL[1]); lineOn(p, 40, 153, 37, 158, STAHL[1]);
    p.set(6, 150, STAHL[4]).set(X + 37, 145, STAHL[4]);
  }, STAHL);
  // Turm: rot-weiße Ringe, nach unten breiter, rund schattiert
  s.part((p) => {
    for (let y = 36; y < 148; y++) {
      const hw = Math.round(12 + ((y - 36) / 111) * 6);
      const x0 = cx - hw, x1 = cx + hw - 1, rot = Math.floor((y - 36) / 16) % 2 === 0;
      const T = rot ? R.red : R.porcelain;
      for (let x = x0; x <= x1; x++) {
        const u = (x - x0) / (x1 - x0);
        const c = u < 0.08 ? T[3] : u < 0.2 ? T[rot ? 3 : 4] : u < 0.7 ? T[2] : u < 0.86 ? T[rot ? 1 : 2] : T[1];
        p.set(x, y, c);
      }
      if ((y - 36) % 16 === 15) for (let x = x0; x <= x1; x++) p.set(x, y, (rot ? R.red : R.porcelain)[1]);
    }
  }, 'red0');
  // Fenster und Tür
  for (const fy of [63, 95]) {
    s.part((p) => {
      p.rrect(cx - 2, fy, 4, 9, nacht ? 'glassNight' : 'glass2', 1);
      p.set(cx - 2, fy + 2, nacht ? 'night3' : 'glass4');
    }, R.walnut);
  }
  s.part((p) => {
    p.rrect(X + 18, 129, 12, 19, 'wood2', 3);
    p.shadeShape('wood2', R.wood, { depth: 1, highlight: 1 });
    p.rect(X + 23, 131, 1, 16, 'wood1');
    p.rect(X + 26, 138, 2, 2, 'yellow2').set(X + 26, 138, 'yellow4');
  }, R.wood);
  // Galerie mit Geländer
  s.part((p) => {
    p.rect(X + 8, 26, 32, 2, LATERNE[2]);
    for (const px of [X + 8, X + 38]) p.rect(px, 26, 2, 6, LATERNE[2]);
  }, LATERNE[0]);
  // Laternenraum
  s.part((p) => {
    const G = hell ? LAMPE : R.glass;
    p.rect(X + 14, 12, 20, 18, G[2]);
    if (hell) { p.rect(X + 16, 13, 16, 16, G[3]); p.rect(X + 19, 14, 10, 14, LICHT); }
    else { p.rect(X + 15, 13, 3, 6, G[3]).set(X + 15, 13, G[4]); p.rect(X + 30, 13, 3, 16, G[1]); }
    p.rect(X + 22, 14, 4, 14, hell ? '#ffffff' : 'lamp2');
    p.rect(X + 14, 12, 20, 1, STAHL[1]).rect(X + 14, 29, 20, 1, STAHL[1]);
    p.rect(X + 18, 13, 1, 16, STAHL[2]).rect(X + 29, 13, 1, 16, STAHL[2]);
  }, STAHL);
  s.part((p) => {                                          // Galerieboden
    p.rect(X + 6, 30, 36, 5, LATERNE[2]).rect(X + 6, 30, 36, 1, LATERNE[3]).rect(X + 6, 34, 36, 1, LATERNE[1]);
    p.set(X + 7, 30, LATERNE[4]);
  }, LATERNE[0]);
  // Kuppel
  s.part((p) => {
    p.ellipse(cx - 0.5, 11, 10, 8, R.red[2]);
    p.rect(cx - 12, 12, 24, 10, null);
    p.rect(cx - 11, 10, 22, 2, R.red[2]);
    p.circle(cx - 0.5, 2, 1.5, R.red[2]);
    p.shadeShape(R.red[2], R.red, { depth: 2, highlight: 1 });
  }, R.red);
  if (modus === 'an0' || modus === 'an1') {                // Strahl tagsüber (ohne Umriss)
    const L = modus === 'an0';
    const x0 = L ? X - 2 : X + 36;
    s.rect(x0, 18, 14, 4, LICHT);
    s.rect(L ? x0 : x0 + 8, 17, 6, 6, LICHT);
    s.rect(L ? x0 + 4 : x0 + 2, 19, 8, 2, '#ffffff');
  }
  return s;
}

// ------------------------------------------------------------------ Strandbude 30×30
const KUGEL = [R.pink, ['#a86e2a', '#ffe98e', '#fff8cf', '#fffaf2', '#ffffff'], R.walnut];

function eiskugel(p, cx, cy, rx, ry, r5) {
  p.ellipse(cx, cy, rx, ry, r5[2]);
  p.shadeShape(r5[2], r5, { depth: 1, highlight: 1 });
}

function strandbude(sorte, sw) {
  const s = new Sprite(64, 60), X = 2;
  // Schild auf dem Dach
  if (sorte < 3) {
    s.part((p) => {
      p.poly([[X + 25, 8], [X + 35, 8], [X + 30.5, 16], [X + 29.5, 16]], 'wood3');
      p.shadeShape('wood3', R.wood, { depth: 1, highlight: 0 });
      lineOn(p, X + 27, 9, X + 31, 13, 'wood2'); lineOn(p, X + 33, 9, X + 29, 13, 'wood2');
    }, R.wood);
    s.part((p) => {
      eiskugel(p, X + 29.5, 4.5, 6, 3.5, KUGEL[sorte]);
      p.rect(X + 24, 7, 12, 2, KUGEL[sorte][2]).rect(X + 24, 8, 12, 1, KUGEL[sorte][1]).set(X + 27, 9, KUGEL[sorte][1]).set(X + 32, 9, KUGEL[sorte][1]);
      p.set(X + 26, 2, KUGEL[sorte][4]).set(X + 27, 2, KUGEL[sorte][4]);
    }, KUGEL[sorte]);
  } else {
    s.part((p) => {
      for (const [fx, fy] of [[X + 24, 2], [X + 27, 0], [X + 30, 1], [X + 33, 2]]) p.rect(fx, fy, 2, 8, 'yellow2').set(fx, fy, 'yellow3');
    }, R.yellow);
    s.part((p) => {
      p.poly([[X + 22, 6], [X + 38, 6], [X + 36, 16], [X + 24, 16]], 'red2');
      p.shadeShape('red2', R.red, { depth: 1, highlight: 1 });
      p.rect(X + 25, 9, 10, 2, 'red4');
    }, R.red);
  }
  // Körper
  s.part((p) => {
    p.rect(X + 2, 24, 56, 36, BUDE[2]);
    p.shadeShape(BUDE[2], BUDE, { depth: 2, highlight: 1 });
    for (let k = 1; k < 7; k++) lineOn(p, X + 2 + k * 8, 46, X + 2 + k * 8, 57, BUDE[1], [BUDE[2]]);
    p.rect(X + 4, 50, 52, 1, BUDE[1]);
  }, BUDE);
  // Fenster mit Auslage
  s.part((p) => {
    p.rect(X + 8, 26, 44, 14, 'walnut0');
    p.rect(X + 8, 29, 44, 11, 'walnut1');
    for (let k = 0; k < 3; k++) {
      const ex = X + 12 + k * 8;
      p.rect(ex - 1, 37, 8, 3, 'steel3').rect(ex - 1, 39, 8, 1, 'steel2');
      eiskugel(p, ex + 2.5, 35, 3, 2.5, KUGEL[k]);
    }
    p.rect(X + 39, 30, 2, 4, 'yellow2').rect(X + 42, 29, 2, 5, 'yellow3').rect(X + 45, 30, 2, 4, 'yellow2');
    p.poly([[X + 38, 33], [X + 48, 33], [X + 47, 40], [X + 39, 40]], 'red2');
    p.rect(X + 40, 35, 6, 1, 'red4');
  }, R.walnut);
  // Theke
  teil(s, (p) => {
    p.rect(X + 4, 40, 52, 4, 'wood3').rect(X + 4, 40, 52, 1, 'wood4').rect(X + 4, 43, 52, 1, 'wood1');
    p.set(X + 6, 40, 'orange4');
  }, R.wood, [0, 2]);
  // Lichterkette
  lineOn(s, X + 6, 26, X + 54, 26, 'walnut0');
  for (let k = 0; k < 5; k++) s.rect(X + 6 + k * 12, 27, 2, 2, k % 2 ? 'pink2' : 'yellow2').set(X + 6 + k * 12, 27, k % 2 ? 'pink4' : 'yellow4');
  // Glöckchen
  s.rect(X + 54, 25, 2, 2, 'walnut1');
  s.part((p) => {
    const bx = X + 52 + 2 * sw;
    p.rrect(bx, 27, 6, 5, 'yellow2', 2).rect(bx - 1, 31, 8, 1, 'yellow2');
    p.shadeShape('yellow2', R.yellow, { depth: 1, highlight: 1 });
    p.set(bx + 2, 32, 'yellow1');
  }, 'gold0');
  // Dachbrett
  s.part((p) => {
    p.rect(X, 14, 60, 4, 'wood3').rect(X, 14, 60, 1, 'wood4').rect(X, 17, 60, 1, 'wood2');
  }, R.wood);
  // Markise rot-weiß mit Bogenkante
  teil(s, (p) => {
    for (let i = 0; i < 16; i++) {
      const rot = i % 2 === 0, x = i * 4;
      p.rect(x, 18, 4, 6, rot ? 'red2' : 'cream3');
      p.rect(x, 18, 4, 1, rot ? 'red3' : 'cream4');
      p.rect(x, 23, 4, 1, rot ? 'red1' : 'cream1');
      p.rect(x, 24, 4, 1, rot ? 'red2' : 'cream3').rect(x + 1, 25, 2, 1, rot ? 'red1' : 'cream1');
    }
  }, R.red, [0, 2]);
  return s;
}

// ------------------------------------------------------------------ Laterne 10×28
function laterne(an, nacht) {
  const s = new Sprite(20, 56);
  s.part((p) => {
    p.rect(8, 17, 4, 35, LATERNE[2]).rect(8, 17, 1, 35, LATERNE[3]).rect(11, 17, 1, 35, LATERNE[1]);
    p.rrect(4, 51, 12, 5, LATERNE[2], 1);
    p.rect(5, 51, 10, 1, LATERNE[3]).rect(4, 55, 12, 1, LATERNE[1]);
  }, LATERNE[0]);
  s.part((p) => {
    p.rect(3, 5, 14, 13, LATERNE[2]);
    p.rect(3, 5, 14, 1, LATERNE[3]);
    const G = an ? LAMPE : nacht ? ['#141838', '#232a5a', '#2b3566', '#323a74', '#4a5296'] : R.glass;
    p.rect(5, 7, 4, 9, G[2]).rect(11, 7, 4, 9, G[2]);
    if (an) { p.rect(6, 9, 2, 6, LICHT).rect(12, 9, 2, 6, LICHT); p.set(6, 10, '#ffffff').set(12, 10, '#ffffff'); }
    else { p.set(5, 8, G[4]).set(6, 9, G[3]).set(11, 8, G[3]); p.rect(8, 14, 1, 2, G[1]).rect(14, 14, 1, 2, G[1]); }
    p.rect(3, 16, 14, 2, LATERNE[1]);
  }, LATERNE[0]);
  s.part((p) => {                                          // Dach mit Knauf
    p.poly([[1, 6], [10, 1], [19, 6]], LATERNE[2]);
    p.rect(2, 4, 16, 2, LATERNE[2]);
    p.shadeShape(LATERNE[2], LATERNE, { depth: 1, highlight: 1 });
    p.rect(9, 0, 2, 2, LATERNE[3]);
  }, LATERNE[0]);
  return s;
}

// ------------------------------------------------------------------ Ferienbett 30×15
function ferienbett() {
  const s = new Sprite(60, 30);
  s.part((p) => {                                          // Kopfteil
    p.rrect(0, 2, 8, 28, 'wood2', 2);
    p.shadeShape('wood2', R.wood, { depth: 1, highlight: 1 });
    p.rect(2, 6, 1, 20, 'wood4');
  }, R.wood);
  s.part((p) => { p.rect(8, 25, 4, 5, 'wood1'); p.rect(52, 25, 4, 5, 'wood1'); p.rect(8, 25, 1, 5, 'wood2').rect(52, 25, 1, 5, 'wood2'); }, R.wood);
  s.part((p) => {                                          // Rahmen
    p.rect(5, 16, 55, 10, BETT[2]);
    p.shadeShape(BETT[2], BETT, { depth: 2, highlight: 1 });
    p.rect(10, 20, 46, 1, BETT[1]);
  }, BETT);
  s.part((p) => {                                          // Laken
    p.rect(6, 12, 53, 4, 'cream3').rect(6, 15, 53, 1, 'cream1');
  }, R.cream);
  s.part((p) => {                                          // Kissen
    p.rrect(6, 6, 14, 9, 'cream3', 2);
    p.shadeShape('cream3', R.cream, { depth: 1, highlight: 1 });
    p.rect(11, 10, 4, 1, 'cream1');
  }, R.cream);
  teil(s, (p) => {                                          // Decke mit Wellen
    p.rrect(22, 8, 37, 9, DECKE[2], 1);
    p.rect(22, 16, 37, 1, DECKE[1]).rect(22, 8, 37, 2, DECKE[3]).set(24, 8, DECKE[4]);
    for (let i = 0; i < 3; i++) {
      const wx = 28 + i * 10;
      p.rect(wx, 11, 4, 1, '#ffffff').set(wx - 1, 12, '#ffffff').set(wx + 4, 12, '#ffffff');
    }
    p.rect(22, 12, 1, 4, DECKE[1]);
  }, DECKE, [1, 1]);
  return s;
}

// ------------------------------------------------------------------ Muschellampe 10×7 (Decke)
function deckenlampe(an) {
  const s = new Sprite(20, 14);
  s.rect(6, 0, 8, 1, 'walnut1').rect(9, 1, 2, 3, 'inkSoft');
  const G = an ? LAMPE : SCHALE;
  s.part((p) => {
    p.ellipse(9.5, 11, 8, 7, G[2]);
    p.rect(0, 12, 20, 4, null);
    p.shadeShape(G[2], G, { depth: 1, highlight: 1 });
    for (const tx of [4, 8, 11, 15]) lineOn(p, 9.5, 11, tx, 4, an ? '#ffffff' : G[1], [G[2], G[3], G[4]]);
  }, G);
  s.rect(6, 12, 8, 2, an ? LICHT : 'inkSoft');
  if (an) s.rect(8, 12, 4, 1, '#ffffff');
  return s;
}

// ------------------------------------------------------------------ Muschelbrett 24×12 (Wand)
const BRETT_PLATZ = (i) => [4 + (i % 3) * 14, 6 + Math.floor(i / 3) * 8];

function muschelbrett(gefunden) {                          // gefunden: Bitmaske 0–63
  const s = new Sprite(48, 24);
  s.part((p) => {
    p.rect(0, 0, 48, 24, BRETT[2]);
    p.shadeShape(BRETT[2], BRETT, { depth: 1, highlight: 1 });
    p.rect(2, 13, 44, 1, BRETT[1]).rect(2, 21, 44, 1, BRETT[1]);
    p.rect(2, 14, 44, 1, BRETT[4]).rect(2, 22, 44, 1, BRETT[3]);
    p.set(3, 1, 'orange4');
  }, BRETT);
  for (let i = 0; i < 6; i++) {
    const [sx, sy] = BRETT_PLATZ(i);
    if (gefunden & (1 << i)) muschel(s, i, sx, sy, 10, 6);
    else {                                                // grauer Umriss: hier fehlt noch eine
      const t = new Sprite(48, 24);
      muschelForm(t, i, sx + 1, sy + 1, 8, 4);
      t.outline('steel3');
      for (let k = 0; k < t.px.length; k++) if (t.px[k] !== null && t.px[k] !== '#d6d6de') t.px[k] = null;
      s.blit(t);
    }
  }
  return s;
}

function brettMuschel(i) {
  const s = new Sprite(10, 6);
  muschel(s, i, 0, 0, 10, 6);
  return s;
}

// ------------------------------------------------------------------ Welle / Badestelle 44×12
function welle(n, ring) {
  const s = new Sprite(88, 24);
  const wob = [0, -1, 0, 1][n], wl = 12 + 2 * wob;
  s.rect(0, wl, 88, 24 - wl, WASSER);
  for (let x = 0; x < 88; x++) {                          // Kräuselkante, wandert mit
    const hoch = ((x + n * 3) % 11) < 4;
    s.set(x, wl, WASSER_L);
    if (hoch) s.set(x, wl - 1, WASSER_L);
  }
  s.rect(0, wl + 1, 88, 1, WASSER_L);
  for (let x = 0; x < 88; x += 2) if (((x >> 1) + n) % 3 === 0) s.set(x, wl + 1, WASSER);
  for (let i = 0; i < 4; i++) {                           // Glitzer
    const gx = (i * 22 + n * 4 + 6) % 86, gy = wl + 4 + (i % 2) * 3;
    s.rect(gx, gy, 2, 1, '#ffffff');
  }
  s.rect(0, wl, 3, 2, '#ffffff');                          // Schaum am Ufer
  if (ring) {                                              // Schwimmring wartet
    s.part((p) => {
      p.ellipse(67.5, wl, 8, 3.6, 'pink2');
      p.shadeShape('pink2', R.pink, { depth: 1, highlight: 1 });
      for (let y = wl - 4; y <= wl + 4; y++) for (let x = 59; x <= 76; x++) {   // Rettungsring: 8 Felder rosa/weiß
        const c = p.get(x, y);
        if (!c) continue;
        const th = Math.atan2((y - wl) / 3.6, (x - 67.5) / 8) + Math.PI + 0.39;
        if (Math.floor(th / (Math.PI / 4)) % 2 === 0) p.set(x, y, c === '#cf6c9c' ? 'cream1' : c === '#ffe2ee' || c === '#ffbfd8' ? 'cream4' : 'cream3');
      }
      p.ellipse(67.5, wl - 0.5, 4, 1.3, WASSER);
      p.rect(64, wl - 2, 8, 1, 'pink1');
    }, R.pink);
    for (let x = 59; x < 77; x++) if ((x + n) % 4 !== 0) s.set(x, wl + 3, WASSER_L);   // Wasser vor dem Ring
  }
  return s;
}

function brecher(k) {                                     // k 0–3: Höhe 9, 7, 5, 3 (logisch)
  const s = new Sprite(56, 32), WX = 6, fuss = 32, wl = 20, H = 2 * [9, 7, 5, 3][k], top0 = wl - H;
  for (let x = WX - 4; x < WX + 50; x++) {
    let top;
    if (x < WX + 6) top = Math.round(top0 + (fuss - 2 - top0) * Math.pow(1 - (x - (WX - 4)) / 10, 2));   // hohle Front
    else top = Math.round(top0 + ((x - WX - 6) / 44) * (wl - top0));                                      // flacher Rücken
    if (top >= fuss) continue;
    s.rect(x, top, 1, fuss - top, x < WX + 3 ? WASSER_D : WASSER);
    s.set(x, top, WASSER_L);
  }
  s.dither(WX + 3, top0 + 3, 3, fuss - top0 - 3, WASSER_D, { only: WASSER });
  s.ellipse(WX + 6, top0 + 1, 5, 2.2, '#ffffff');          // Schaumkrone, rollt nach links über
  s.rect(WX - 1, top0 + 2, 4, 2, '#ffffff').rect(WX - 3, top0 + 4, 2, 2, '#ffffff').set(WX - 4, top0 + 7, WASSER_L);
  s.rect(WX + 11, top0 + 1, 5, 1, WASSER_L);
  s.rect(WX - 6, fuss - 2, 12, 2, '#ffffff').rect(WX + 2, fuss - 2, 4, 1, WASSER_L).set(WX - 7, fuss - 1, WASSER_L);
  for (let i = 0; i < 3; i++) s.rect(WX + 14 + i * 11, Math.round(top0 + 5 + i * (wl - top0) / 4), 3, 1, WASSER_L);
  return s;
}

// ------------------------------------------------------------------ Flaschenpost 12×8
function flaschenpost(bob) {                              // bob null = leer
  const s = new Sprite(24, 16);
  if (bob === null) {
    s.rect(4, 14, 16, 2, WASSER_L).rect(6, 15, 12, 1, WASSER);
    s.rect(10, 12, 2, 2, '#ffffff');
    return s;
  }
  const Y = 4 + 2 * bob;
  s.part((p) => {
    p.rrect(1, Y + 1, 16, 8, FLASCHE[2], 3);
    p.rect(16, Y + 3, 5, 4, FLASCHE[2]);
    p.shadeShape(FLASCHE[2], FLASCHE, { depth: 1, highlight: 1 });
    p.rrect(4, Y + 3, 9, 4, 'cream3', 1);                   // Schatzkarte, gerollt
    p.rect(4, Y + 6, 9, 1, 'cream1').rect(8, Y + 3, 1, 4, 'red2');
    p.rect(3, Y + 2, 5, 1, '#ffffff').set(18, Y + 4, '#ffffff');
  }, FLASCHE);
  s.part((p) => { p.rect(21, Y + 3, 2, 4, 'wood3').set(21, Y + 3, 'wood4'); }, R.wood);
  return s;
}

// ------------------------------------------------------------------ Schatztruhe 12×10
function truhenkoerper(s) {
  s.part((p) => {
    p.rect(2, 14, 24, 12, 'wood2');
    p.shadeShape('wood2', R.wood, { depth: 1, highlight: 1 });
    p.rect(3, 20, 22, 1, 'wood1');
    p.rect(6, 15, 2, 10, 'yellow2').rect(20, 15, 2, 10, 'yellow2').set(6, 15, 'yellow4').set(20, 15, 'yellow4');
  }, R.wood);
}

function schatztruhe(phase, n = 0) {
  const s = new Sprite(28, 26);
  if (phase === 0) {
    s.rect(11, 24, 6, 2, SAND_D).rect(12, 23, 4, 1, SAND_D).set(12, 23, 'sand3');
    return s;
  }
  if (phase === 1) {
    s.ellipse(13.5, 24.5, 9, 1.5, SAND_D);
    s.part((p) => {
      p.thickLine(9, 11, 17, 19, 0.8, 'red2');
      p.thickLine(17, 11, 9, 19, 0.8, 'red2');
      p.set(9, 11, 'red3').set(17, 11, 'red3');
    }, R.red);
    return s;
  }
  s.ellipse(13.5, 24.5, 13, 1.5, SAND_D);                   // aufgewühlter Sand
  s.set(2, 23, 'sand3').set(24, 23, 'sand3');
  if (phase === 2) {
    truhenkoerper(s);
    s.part((p) => {                                          // gewölbter Deckel
      p.rrect(2, 8, 24, 8, DECKEL[2], 3);
      p.shadeShape(DECKEL[2], DECKEL, { depth: 1, highlight: 1 });
      p.rect(6, 9, 2, 6, 'yellow2').rect(20, 9, 2, 6, 'yellow2');
    }, DECKEL);
    s.rect(2, 15, 24, 2, 'yellow2').rect(2, 15, 24, 1, 'yellow3');          // Goldband
    s.part((p) => { p.rect(12, 15, 4, 5, 'orange2').set(12, 15, 'orange3').rect(13, 17, 2, 2, 'orange0'); }, R.orange);
    if (n === 0) s.sparkle(6, 10, '#ffffff', 1, 'yellow4');
    return s;
  }
  // offen
  s.part((p) => {                                            // Deckel steht hinten offen
    p.rrect(2, 0, 24, 9, DECKEL[2], 2);
    p.rect(4, 2, 20, 6, DECKEL[1]);
    p.rect(4, 2, 20, 1, DECKEL[0]);
    p.rect(2, 0, 24, 1, DECKEL[3]);
    p.rect(6, 0, 2, 9, 'yellow1').rect(20, 0, 2, 9, 'yellow1');
  }, DECKEL);
  s.part((p) => {                                            // Goldhaufen
    p.ellipse(13.5, 14.5, 10, 4, 'yellow2');
    p.shadeShape('yellow2', R.yellow, { depth: 1, highlight: 1 });
    for (const [gx, gy] of [[7, 13], [12, 12], [17, 13], [10, 16], [20, 15]]) p.rect(gx, gy, 2, 1, 'yellow1').set(gx, gy - 1, 'yellow4');
    p.rect(15, 12, 2, 2, 'pink2').set(15, 12, 'pink4');      // Edelstein
  }, 'gold0');
  truhenkoerper(s);
  s.part((p) => { p.rect(12, 14, 4, 4, 'orange2').set(12, 14, 'orange3'); }, R.orange);
  const gx = 8 + 4 * n;
  s.set(gx, 10, '#ffffff').set(gx, 9, 'yellow4').set(gx - 1, 10, 'yellow4').set(gx + 1, 10, 'yellow4');
  return s;
}

// ------------------------------------------------------------------ Muschel 10×6
function muschelTyp(a, glanz) {
  const s = new Sprite(20, 12);
  muschel(s, a, 2, 2, 14, 10);
  if (glanz) s.sparkle(4, 1, '#ffffff', 1, MRAMPE[a][4]);
  return s;
}

function muschelLeer() {
  const s = new Sprite(20, 12);
  s.rect(6, 10, 8, 2, SAND_D).rect(6, 10, 8, 1, 'sand1').set(13, 11, 'sand0');
  return s;
}

// ------------------------------------------------------------------ Krebs 12×7
function krebs(bein, hoch) {
  const s = new Sprite(24, 14);
  for (let i = 0; i < 3; i++) {                            // Beine
    const lx = 4 + i * 6 + 2 * bein;
    s.rect(lx, 11, 2, 3, KREBS[1]).set(lx, 13, KREBS[0]).set(lx + 1, 13, KREBS[0]);
  }
  s.part((p) => {
    p.ellipse(11.5, 7.5, 7.5, 3.5, KREBS[3]);
    p.shadeShape(KREBS[3], KREBS, { depth: 1, highlight: 1 });
    p.rect(8, 2, 2, 3, KREBS[3]).rect(14, 2, 2, 3, KREBS[3]);   // Augenstiele
    // Arme und Scheren
    const cy = 4 - 2 * hoch;
    p.rect(3, cy + 3, 3, 2, KREBS[2]).rect(18, cy + 3, 3, 2, KREBS[2]);
    p.rrect(1, cy, 4, 4, KREBS[3], 1).rrect(19, cy, 4, 4, KREBS[3], 1);
    p.set(2, cy, null).set(21, cy, null);                      // Scherenspalt
    p.set(1, cy + 1, KREBS[4]).set(20, cy + 1, KREBS[4]);
  }, KREBS);
  s.eye(8, 0, { w: 2, h: 2 }).eye(14, 0, { w: 2, h: 2 });
  s.set(10, 8, 'mouth').set(11, 9, 'mouth').set(12, 9, 'mouth').set(13, 8, 'mouth');
  s.set(7, 8, 'cheek').set(16, 8, 'cheek');
  return s;
}

// ------------------------------------------------------------------ Hand-Dinge
function eis(k) {
  const s = new Sprite(8, 16), K = KUGEL[k];
  s.part((p) => {
    p.poly([[1, 8], [7, 8], [4.5, 15], [3.5, 15]], 'wood3');
    p.shadeShape('wood3', R.wood, { depth: 1, highlight: 0 });
    lineOn(p, 2, 9, 4, 13, 'wood2'); lineOn(p, 6, 9, 4, 13, 'wood2');
  }, R.wood);
  s.part((p) => {
    p.ellipse(3.5, 4, 2.5, 3, K[2]);
    p.shadeShape(K[2], K, { depth: 1, highlight: 1 });
    p.rect(1, 6, 6, 2, KUGEL[1][2]).set(6, 7, KUGEL[1][1]);
    p.set(2, 2, '#ffffff');
  }, K);
  return s;
}

function pommes() {
  const s = new Sprite(10, 14);
  s.part((p) => {
    for (const [fx, fy] of [[1, 3], [3, 1], [5, 2], [7, 3], [4, 4]]) p.rect(fx, fy, 2, 6, 'yellow2').set(fx, fy, 'yellow3');
  }, R.yellow);
  s.part((p) => {
    p.poly([[1, 7], [9, 7], [8, 13], [2, 13]], 'red2');
    p.shadeShape('red2', R.red, { depth: 1, highlight: 1 });
    p.rect(3, 9, 4, 1, 'red4');
  }, R.red);
  return s;
}

// ------------------------------------------------------------------ Pose-Zusatz: Schwimmring
function ringOver(bw) {
  const w = 2 * (bw + 4), s = new Sprite(w, 6);
  s.part((p) => {
    p.rrect(1, 1, w - 2, 4, 'pink2', 1);
    p.rect(2, 1, w - 4, 1, 'pink3').rect(2, 4, w - 4, 1, 'pink1');
    const a = Math.round(w * 0.28), b = Math.round(w * 0.66);
    p.rect(a, 1, 2, 4, 'cream3').rect(b, 1, 2, 4, 'cream3').set(a, 4, 'cream1').set(b, 4, 'cream1');
    p.set(2, 1, 'pink4');
  }, R.pink);
  return s;
}

// ------------------------------------------------------------------ Partikel
function tropfen() {
  return new Sprite(4, 5).ascii(['..l.', '.ll.', 'lgll', 'llml', '.mm.'], { l: 'water3', g: 'water4', m: 'water2' });
}

function partMuschel(a) {
  const s = new Sprite(8, 8);
  muschel(s, a, 0, 1, 8, 6);
  return s;
}

function muenze() {
  const s = new Sprite(8, 8);
  s.part((p) => {
    p.circle(3.5, 3.5, 2.6, 'yellow2');
    p.shadeShape('yellow2', R.yellow, { depth: 1, highlight: 1 });
    p.rect(3, 2, 2, 3, 'yellow1').set(3, 2, 'yellow3');
    p.set(2, 1, '#ffffff');
  }, 'gold0');
  return s;
}

// ------------------------------------------------------------------ Symbole 14×14
function iconMuschel(a) {
  const s = new Sprite(14, 14);
  muschel(s, a, 0, 1, 14, 12);
  return s;
}

function iconSchatz() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(1, 6, 12, 7, 'wood2');
    p.shadeShape('wood2', R.wood, { depth: 1, highlight: 1 });
  }, R.wood);
  s.part((p) => {
    p.rrect(1, 2, 12, 5, DECKEL[2], 2);
    p.shadeShape(DECKEL[2], DECKEL, { depth: 1, highlight: 1 });
  }, DECKEL);
  s.rect(1, 6, 12, 1, 'yellow2').rect(6, 6, 2, 3, 'orange2').set(6, 6, 'yellow4');
  s.set(3, 3, '#ffffff');
  return s;
}

// ------------------------------------------------------------------ Blatt bauen
const SORTEN = ['erdbeer', 'vanille', 'schoko', 'pommes'];
const RUMPF = [['b6x4', 6], ['b7x5', 7], ['b8x7', 8], ['b8x8', 8]];
const vorschau = [];   // [Gruppe, Sprite]
const blatt = new Blatt('strand');
function add(gruppe, name, sprite, opts = {}) { blatt.add(name, sprite, opts); vorschau.push([gruppe, sprite]); }

// Strandkorb
for (const an of [false, true]) add('mittel', `strand:strandkorb.${an ? 'an' : 'aus'}`, strandkorb(an), { pivot: { x: 4, y: 44 } });
// Sandburg
add('mittel', 'strand:sandburg.haufen', sandburg(0), { logical: [24, 24] });
add('mittel', 'strand:sandburg.nass', sandburg(0, { nass: true }), { logical: [24, 24] });
for (let n = 1; n <= 4; n++) add('mittel', `strand:sandburg.tuerme${n}`, sandburg(n), { logical: [24, 24] });
for (let f = 0; f < 2; f++) add('mittel', `strand:sandburg.tuerme5.${f}`, sandburg(5, { fahne: f }), { logical: [24, 24], tag: 'strand:sandburg.tuerme5', duration: 500 });
// Tretboot
const BOB = [0, -1, 0, 1];
add('boot', 'strand:tretboot', tretboot(0, 0, null), { pivot: { x: 6, y: 36 } });
for (let n = 0; n < 4; n++) add('boot', `strand:tretboot.schaukeln.${n}`, tretboot(BOB[n], 0, null), { pivot: { x: 6, y: 36 }, tag: 'strand:tretboot.schaukeln', duration: 300 });
for (let n = 0; n < 4; n++) add('boot', `strand:tretboot.fahrt.${n}`, tretboot(BOB[n], n % 2, n % 2), { pivot: { x: 6, y: 36 }, tag: 'strand:tretboot.fahrt', duration: 250 });
// Leuchtturm
add('turm', 'strand:leuchtturm', leuchtturm('aus'), { pivot: { x: 4, y: 160 } });
add('turm', 'strand:leuchtturm.an.0', leuchtturm('an0'), { pivot: { x: 4, y: 160 }, tag: 'strand:leuchtturm.an', duration: 667 });
add('turm', 'strand:leuchtturm.an.1', leuchtturm('an1'), { pivot: { x: 4, y: 160 }, tag: 'strand:leuchtturm.an', duration: 667 });
add('turm', 'strand:leuchtturm.nacht', leuchtturm('nacht'), { pivot: { x: 4, y: 160 } });
// Strandbude
for (let k = 0; k < 4; k++) {
  add('bude', `strand:strandbude.${SORTEN[k]}`, strandbude(k, 0), { pivot: { x: 2, y: 60 } });
  for (let n = 0; n < 2; n++) {
    add('bude', `strand:strandbude.${SORTEN[k]}.bimmeln.${n}`, strandbude(k, n ? 1 : -1), { pivot: { x: 2, y: 60 }, tag: `strand:strandbude.${SORTEN[k]}.bimmeln`, duration: 80 });
  }
}
// Laterne, Bett, Lampe, Brett
add('klein', 'strand:laterne.aus', laterne(false, false), { logical: [10, 28] });
add('klein', 'strand:laterne.an', laterne(true, false), { logical: [10, 28] });
add('klein', 'strand:laterne.aus.nacht', laterne(false, true), { logical: [10, 28] });
add('klein', 'strand:ferienbett', ferienbett(), { logical: [30, 15] });
add('klein', 'strand:deckenlampe.aus', deckenlampe(false), { logical: [10, 7] });
add('klein', 'strand:deckenlampe.an', deckenlampe(true), { logical: [10, 7] });
add('klein', 'strand:muschelbrett.leer', muschelbrett(0), { logical: [24, 12] });
add('klein', 'strand:muschelbrett.voll', muschelbrett(63), { logical: [24, 12] });
for (let i = 0; i < 6; i++) add('winzig', `strand:muschelbrett.m${i}`, brettMuschel(i));
// Welle
for (const [st, ring] of [['frei', true], ['benutzt', false]]) {
  for (let n = 0; n < 4; n++) add('welle', `strand:welle.${st}.${n}`, welle(n, ring), { logical: [44, 12], tag: `strand:welle.${st}`, duration: 600 });
}
for (let k = 0; k < 4; k++) add('welle', `strand:welle.brecher.${k}`, brecher(k), { pivot: { x: 6, y: 32 } });
// Flaschenpost, Truhe, Muscheln, Krebs
add('sand', 'strand:flaschenpost.leer', flaschenpost(null), { logical: [12, 8] });
for (let n = 0; n < 4; n++) add('sand', `strand:flaschenpost.da.${n}`, flaschenpost(BOB[n]), { logical: [12, 8], tag: 'strand:flaschenpost.da', duration: 700 });
add('sand', 'strand:schatztruhe.versteckt', schatztruhe(0), { pivot: { x: 2, y: 26 } });
add('sand', 'strand:schatztruhe.markiert', schatztruhe(1), { pivot: { x: 2, y: 26 } });
add('sand', 'strand:schatztruhe.zu.0', schatztruhe(2, 0), { pivot: { x: 2, y: 26 }, tag: 'strand:schatztruhe.zu', duration: 500 });
add('sand', 'strand:schatztruhe.zu.1', schatztruhe(2, 1), { pivot: { x: 2, y: 26 }, tag: 'strand:schatztruhe.zu', duration: 1500 });
for (let n = 0; n < 4; n++) add('sand', `strand:schatztruhe.offen.${n}`, schatztruhe(3, n), { pivot: { x: 2, y: 26 }, tag: 'strand:schatztruhe.offen', duration: 500 });
add('sand', 'strand:muschel.leer', muschelLeer(), { logical: [10, 6] });
for (let a = 0; a < 6; a++) {
  add('sand', `strand:muschel.${ARTEN[a]}.0`, muschelTyp(a, true), { logical: [10, 6], tag: `strand:muschel.${ARTEN[a]}`, duration: 667 });
  add('sand', `strand:muschel.${ARTEN[a]}.1`, muschelTyp(a, false), { logical: [10, 6], tag: `strand:muschel.${ARTEN[a]}`, duration: 2000 });
}
add('sand', 'strand:krebs', krebs(0, 0), { logical: [12, 7] });
for (let n = 0; n < 2; n++) add('sand', `strand:krebs.lauf.${n}`, krebs(n, 0), { logical: [12, 7], tag: 'strand:krebs.lauf', duration: 125 });
for (let n = 0; n < 2; n++) add('sand', `strand:krebs.winken.${n}`, krebs(0, n + 1), { logical: [12, 7], tag: 'strand:krebs.winken', duration: 250 });
for (let n = 0; n < 4; n++) add('sand', `strand:krebs.flink.${n}`, krebs(n % 2, (n >> 1) + 1), { logical: [12, 7], tag: 'strand:krebs.flink', duration: 125 });
// Hand-Dinge, Pose, Partikel, Symbole
add('winzig', 'item.strand:eis', eis(0), { pivot: { x: 2, y: 12 } });
add('winzig', 'item.strand:eis.vanille', eis(1), { pivot: { x: 2, y: 12 } });
add('winzig', 'item.strand:eis.schoko', eis(2), { pivot: { x: 2, y: 12 } });
add('winzig', 'item.strand:pommes', pommes(), { pivot: { x: 4, y: 10 } });
for (const [b, bw] of RUMPF) add('winzig', `pose.strand:baden.over.${b}`, ringOver(bw));
add('winzig', 'p.strand:tropfen', tropfen(), { pivot: { x: 1, y: 1 } });
for (let a = 0; a < 6; a++) add('winzig', `p.strand:muschel.${a}`, partMuschel(a), { pivot: { x: 4, y: 5 } });
add('winzig', 'p.strand:muenze', muenze(), { pivot: { x: 4, y: 4 } });
add('winzig', 'icon.strand:muschel', iconMuschel(1));
for (let a = 0; a < 6; a++) add('winzig', `icon.strand:muschel${a}`, iconMuschel(a));
add('winzig', 'icon.strand:schatz', iconSchatz());

blatt.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const gruppen = { turm: 4, bude: 6, mittel: 5, boot: 5, welle: 4, klein: 5, sand: 8, winzig: 10 };
  for (const [g, cols] of Object.entries(gruppen)) {
    const items = vorschau.filter((v) => v[0] === g).map((v) => v[1]);
    if (!items.length) continue;
    const f = contactSheet(join(dir, `strand-${g}.png`), items, { scale: g === 'winzig' || g === 'sand' ? 6 : g === 'turm' ? 3 : 4, cols: cols * 2, night: true, bg: '#f5dc9b' });
    console.log(`Vorschau: ${f}`);
  }
}
