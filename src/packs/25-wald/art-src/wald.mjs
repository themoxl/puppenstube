// HD-Objektblatt des Packs „Wald“ (plan/04 H2 Teil 1, nur Grafik). Start:
//   node src/packs/25-wald/art-src/wald.mjs [--vorschau]
// schreibt art/wald.png + art/wald.json; --vorschau legt Prüfbögen nach %TEMP%/puppenstube-pixel/wald-*.png.
// Ortsbild ort.wald (Kulisse, backdropDyn: Falter, Herbstblätter, Glühwürmchen, Laternenschein) zeichnet
// ein eigener Generator (ort-*.mjs), nicht diese Datei.
//
// Jahreszeiten: Was heute api.farben(S) nach PS.Cal.season mischt (Laub, Moos, Schnee, Laubhaufen, Bach-Eis),
// gibt es als Zustand <saison> = fruehling | sommer | herbst | winter (bzw. nur .winter, wo sonst nichts
// abweicht). Themenfarben (A.theme laub/gras/boden aus wetter) färbt nur das Ortsbild um, nicht diese Dinge.
//
// Bewegliche Teile (Tier am Baum, Boot, Käfer, Meise …) sind eigene kleine Frames mit Pivot. Der Einbau
// (Teil 2) zeichnet erst das Typ-Bild über type.sprite, dann die Teile im overlay mit A.spr an den Punkten,
// die heute draw berechnet. „Pivot = (a, b)“ heißt: das Pivot-Pixel gehört an die logische Stelle (a, b),
// x/y = linke obere Ecke von objRect wie in draw(x, y, …). Frames, die größer als 2w×2h sind, haben einen
// Pivot auf (x, y+h) (Standard unten links, nur nach links/oben verschoben).
//
// FRAME → HERKUNFT (20-dinge.js, 30-tiere.js, 00-pack.js; Größe in Sprite-px)
//   wald:bach.fliesst.0-3 (Tag)     20-dinge bach.draw, Wellen S.time (128×26, Wasser ragt 5 log. px unter h)
//   wald:bach.winter                bach.draw f.winter: Eis, Schnee auf Steinen
//   wald:bach.boot                  bach.draw s.open>0: Blätterboot, Pivot = (bx, wy+3), wy = y+5
//   wald:baumstamm[.herbst|.winter] baumstamm.draw (Moos, Zweigblatt je Saison, Schnee)        88×22
//   wald:baumstamm.kaefer.0-1 (Tag) baumstamm.draw s.open>0: Marienkäfer, Pivot = (lx, y+2)
//   wald:waldsofa.deko0-3[.winter]  waldsofa.draw s.deko 0-3 (Moos, Blüten, Zapfen), Schnee    80×38
//   wald:vogelhaus[.winter]         vogelhaus.draw ohne Futter                                    28×66
//   wald:vogelhaus.futter[.winter].0-1 (Tag)  s.futter>0.02: zwei Meisen picken (S.time*2.5)
//   wald:vogelhaus.meise.0-1 (Tag)  s.open>0: fliegende Meise, Pivot = (bx, by) aus meise(A, bx, by)
//   wald:laubhaufen.<saison>[.zapfen]  laubhaufen.draw f.haufen je Saison, s.open>0 Zapfen     44×22
//   wald:laterne.aus|.aus.nacht|.an laterne.draw s.on / night                                      20×54
//   wald:laterne.an.glanz           nur das leuchtende Glas (für glowSprite nach der Nacht-Schicht,
//                                   10-ort.js licht(); der Lichtkegel bleibt Code mit globalAlpha)
//   wald:wegweiser, wald:heimweg    Schilder (Portale)                                             24×56
//   wald:sammelkorb                 leer; wald:sammelkorb.z<0|1>b<0|1|2>s<0|1> Inhalt (zapfen>0, blatt
//                                   0/1/>1, stock>0), mit z1 b≥1 s1 = voll (Stern)                  28×18
//   wald:bastelei.igel|.kranz|.maennchen   bastelei.draw s.form 0/1/2                               24×22
//   wald:zapfen, wald:blatt, wald:herbstblatt, wald:stock   fundTyp (Fundstück am Boden)            20×16
//   item.wald:zapfen|blatt|herbstblatt|stock   00-pack items.draw an F.handR, Pivot = Handpunkt    14×18
//   wald:igel, wald:igel.links      30-tiere igel.draw steht (dir ±1)                              28×16
//   wald:igel.lauf[.links].0-1 (Tag)  s._lauf: Beinchen (S.time*6)
//   wald:igel.kugel                 s.open>0: eingerollt;  wald:igel.winter  Winterschlaf im Blätternest
//   wald:eichhoernchen.<saison>     Birke mit Krone und Ast (ohne Tier)                            46×72
//   wald:eichhoernchen.tier         hoernchen() sitzt (k=0), Pivot = (hx, hy)
//   wald:eichhoernchen.tier.lauf.0-1, .tier.nuss.0-1 (Tags)  flitzen (k = S.time*8), mit Nuss
//   wald:eichhoernchen.nuss         ein verstecktes Nusshäufchen i, Pivot = (x+8+3i, y+34)
//   wald:eichhoernchen.spross       ein Bäumchen i, Pivot = (x+9+4i, y+34)
//   wald:reh.<saison>               Baum und Busch (VOR dem Reh zu zeichnen, sonst durchsichtig)   72×94
//   wald:reh.tier | .tier.ohr | .tier.grasen   Reh (Kopf hoch, Ohrwackeln, grasen), Pivot = (hx, y+44),
//                                   hx = x+18-mut*16 (Code); Zeichenfolge: Reh, dann wald:reh.<saison>
//   wald:spechtbaum.<saison>        Baum mit Spechtlöchern (ohne Vogel)                            44×154
//   wald:spechtbaum.vogel | .vogel.schlaf | .vogel.klopf.0-1 (Tag)   Pivot = (x+11, y+44)
//   wald:eulenbaum.<saison>         Baum mit Höhle (ohne Eule)                                      80×168
//   wald:eulenbaum.eule.schlaf      tags in der Höhle;  .eule.blinzeln  tags angetippt (ein Auge zu)
//   wald:eulenbaum.eule.wach        nachts;  .eule.ruf.0-3 (Tag) nachts angetippt (Flügel, Blick)
//                                   alle Pivot = (x+20, y+54)
//   p.wald:blatt.<farbe>.0-1 (Tag)  00-pack particles blatt; farbe gruen|hell|orange|rot|gelb|braun|grau
//                                   (p.color: Laub/Haufen je Saison), Pivot = (x, y)
//   p.wald:span, p.wald:tropfen, p.wald:korn, p.wald:nuss   Partikel, Pivot = (x, y)
//   ui.ort.wald                     10-ort.js ICON (Tannenbaum) für Ortsleiste/Landkarte, 14×14
// Nicht hier: Posen (keine mit draw/overlay), charLayers, faces, looks, species, icons (keine im Pack).
import { Sprite, RAMPS, PAL, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

// ---------------------------------------------------------------- Farben (nur PAL/RAMPS)
const R_ = RAMPS;
const SAISONS = ['fruehling', 'sommer', 'herbst', 'winter'];
const LAUB = {
  fruehling: R_.grass,
  sommer: R_.green,
  herbst: R_.orange,
  winter: [R_.green[1], R_.green[2], R_.green[3], R_.green[4], PAL.white],
};
const AKZENT = {
  fruehling: ['white', 'pink3', 'yellow2'],
  sommer: ['yellow2', 'white', 'lilac3'],
  herbst: ['red2', 'yellow2', 'red1'],
  winter: ['white', 'porcelain2', 'white'],
};
const STAMM = R_.walnut;                                                   // C.brown
const STAMM_D = ['#3b2a2a', R_.walnut[0], R_.walnut[1], R_.walnut[2], R_.walnut[3]]; // dunkle Äste
const STAMM_H = [R_.walnut[0], R_.walnut[2], R_.walnut[3], R_.walnut[4], R_.birch[4]]; // helle Äste
const BIRKE = R_.cream;
const MOOS = R_.leaf;
const MOOS_W = LAUB.winter;
const ZAPFEN = [R_.walnut[0], R_.walnut[1], R_.wood[1], R_.wood[2], R_.wood[3]]; // '#a8703f' = wood1
const BLATT = R_.green;
const HBLATT = R_.orange;
const HOLZ = R_.wood;
const HOLZ_D = [R_.wood[0], R_.walnut[1], R_.wood[1], R_.wood[2], R_.wood[3]];  // C.woodDark
const SCHILD = [R_.wood[0], R_.wood[2], R_.wood[3], R_.wood[4], R_.birch[4]];   // C.woodLight
const SCHNEE = ['porcelain1', 'porcelain2', 'white', 'white', '#ffffff'];
const WASSER = R_.water, EIS = R_.glass, STEIN = R_.stone;
const IGEL = [R_.walnut[0], R_.walnut[1], R_.walnut[2], R_.birch[1], R_.birch[2]];
const GESICHT = R_.birch;
const ROT = [R_.soil[0], R_.orange[0], R_.orange[1], R_.orange[2], R_.orange[3]];
const REH = R_.wood;
const SPECHT = R_.hairBlack.slice(1).concat([R_.stone[1]]);              // [#2e2326 … #7e6668, #8a7d80]
const EULE = [R_.walnut[0], R_.walnut[2], R_.birch[1], R_.birch[2], R_.birch[3]];
const SCHNABEL = R_.yellow;
const DACH = R_.leaf;
const HOLZ_H = [R_.wood[0], R_.wood[1], R_.wood[3], R_.wood[4], R_.birch[4]];             // '#c9a06a'
const HAUFEN = {
  fruehling: [R_.wood, HOLZ_H, R_.grass],
  sommer: [R_.wood, HOLZ_H, R_.leaf],
  herbst: [R_.orange, R_.red, R_.yellow],
  winter: [[R_.birch[0], R_.walnut[2], R_.birch[1], R_.birch[2], R_.birch[3]], R_.stone, R_.walnut],
};

// ---------------------------------------------------------------- Hilfen
/** Frame für Typ w×h (logisch) mit Überhang l/r/t/b (logisch). s.X/Y: logisch -> HD. */
function frame(w, h, { l = 0, r = 0, t = 0, b = 0 } = {}) {
  const s = new Sprite(2 * (w + l + r), 2 * (h + t + b));
  s.ox = 2 * l; s.oy = 2 * t;
  s.pv = l || r || t || b ? { x: 2 * l, y: 2 * (t + h) } : null;
  return s;
}
/** Teil-Frame: deckt den logischen Bereich (x0, y0, w, h) ab, Pivot = logischer Punkt (ax, ay). */
function teil(x0, y0, w, h, ax, ay) {
  const s = new Sprite(2 * w, 2 * h);
  s.ox = -2 * x0; s.oy = -2 * y0;
  s.pv = { x: 2 * (ax - x0), y: 2 * (ay - y0) };
  return s;
}
const X = (s, x) => s.ox + 2 * x;
const Y = (s, y) => s.oy + 2 * y;
/** logisches Rechteck in HD auf p (Koordinaten des Frames s) */
const LR = (p, s, x, y, w, h, c) => p.rect(X(s, x), Y(s, y), 2 * w, 2 * h, c);

function rng(seed) {
  let v = seed * 9301 + 49297;
  return () => { v = (v * 1103515245 + 12345) & 0x7fffffff; return v / 0x7fffffff; };
}

/** Laubkrone aus logischen Rechtecken mit gewelltem Rand; hell/dunkel = Hinweis-Rechtecke wie heute. */
function krone(s, rects, saison, { hell = [], dunkel = [], akz = [], seed = 1 } = {}) {
  const r = LAUB[saison];
  const rnd = rng(seed);
  s.part((p) => {
    for (const [x, y, w, h] of rects) {
      const hx = X(s, x), hy = Y(s, y), hw = 2 * w, hh = 2 * h;
      p.rrect(hx + 2, hy + 2, hw - 4, hh - 4, r[2], 2);
      const bump = Math.min(3.4, hh / 2 - 0.6);
      for (let cx = hx + 4; cx <= hx + hw - 4; cx += 6) { p.circle(cx, hy + 3.5, bump, r[2]); p.circle(cx, hy + hh - 4.5, bump, r[2]); }
      for (let cy = hy + 4; cy <= hy + hh - 4; cy += 6) { p.circle(hx + 3.5, cy, bump, r[2]); p.circle(hx + hw - 4.5, cy, bump, r[2]); }
    }
    p.shadeShape(r[2], r, { depth: 2, highlight: 1 });
    const inside = (x, y) => p.get(x, y) !== null;
    // dunkle Partien (unten rechts), gewellt
    for (const [x, y, w, h] of dunkel) {
      const hx = X(s, x), hy = Y(s, y), hw = 2 * w, hh = 2 * h;
      for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) {
        const xx = hx + i, yy = hy + j;
        const ex = (i + 0.5 - hw / 2) / (hw / 2 + 1), ey = (j + 0.5 - hh / 2) / (hh / 2 + 1);
        if (ex * ex + ey * ey > 1 || !inside(xx, yy) || p.get(xx, yy) === r[0]) continue;
        if (p.get(xx, yy) === r[2] || p.get(xx, yy) === r[3]) p.set(xx, yy, r[1]);
      }
    }
    // helle Partien (oben links), gewellt, mit Glanz
    for (const [x, y, w, h] of hell) {
      const hx = X(s, x), hy = Y(s, y), hw = 2 * w, hh = 2 * h;
      for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) {
        const xx = hx + i, yy = hy + j;
        const ex = (i + 0.5 - hw / 2) / (hw / 2 + 0.5), ey = (j + 0.5 - hh / 2) / (hh / 2 + 0.5);
        if (ex * ex + ey * ey > 1 || p.get(xx, yy) !== r[2]) continue;
        p.set(xx, yy, r[3]);
      }
      p.rect(hx + Math.floor(hw / 4), hy + 1, Math.max(2, Math.floor(hw / 3)), 1, r[4]);
    }
    // Blätterbüschel: kleine Bögen, oben hell, unten dunkel
    const b = p.bounds();
    const n = Math.round((b.w * b.h) / 34);
    for (let k = 0; k < n; k++) {
      const cx = b.x0 + 2 + Math.floor(rnd() * (b.w - 4)), cy = b.y0 + 2 + Math.floor(rnd() * (b.h - 4));
      const base = p.get(cx, cy);
      if (base !== r[2] && base !== r[1]) continue;
      const c = base === r[1] ? r[2] : (cy - b.y0 < b.h * 0.55 ? r[3] : r[1]);
      const pts = [[-1, 0], [0, -1], [1, -1], [2, 0]];
      for (const [dx, dy] of pts) if (p.get(cx + dx, cy + dy) === base) p.set(cx + dx, cy + dy, c);
    }
    // Akzente (Blüten, bunte Blätter, Raureif)
    const ak = AKZENT[saison];
    akz.forEach(([x, y, i]) => {
      const hx = X(s, x), hy = Y(s, y), c = ak[i % ak.length];
      if (saison === 'fruehling' && i % 3 !== 2) {
        p.set(hx, hy, c).set(hx + 1, hy, c).set(hx, hy + 1, c).set(hx + 1, hy + 1, 'yellow2');
        p.set(hx - 1, hy + 1, c).set(hx + 1, hy - 1, c);
      } else p.rect(hx, hy, 2, 2, c);
    });
  }, saison === 'winter' ? r[0] : r[0]);
  if (saison === 'winter') schnee(s, r);
}

/** Schneehauben auf allen nach oben offenen Kanten der Farben aus ramp (nach part()). */
function schnee(s, ramp, { tief = 3 } = {}) {
  const cols = new Set(ramp.map((c) => PAL[c] || c));
  const out = [];
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    if (!cols.has(s.get(x, y)) || s.get(x, y - 1) !== null && !(y === 0)) continue;
    if (y > 0 && s.get(x, y - 1) !== null) continue;
    const d = tief + ((x * 7) % 5 === 0 ? 1 : 0) - ((x * 3) % 7 === 0 ? 1 : 0);
    out.push([x, y, d]);
  }
  for (const [x, y, d] of out) {
    s.set(x, y, 'porcelain1');
    for (let k = 1; k <= d; k++) if (cols.has(s.get(x, y + k))) s.set(x, y + k, k === d ? 'porcelain2' : 'white');
    if (s.get(x, y + 1) === PAL.white && (x % 9 === 2)) s.set(x, y + 1, '#ffffff');
  }
}

/** Stamm (senkrecht) in logischen Maßen, Licht links, Rinde. */
function stamm(s, x, y, w, h, { ramp = STAMM, seed = 3, knoten = [] } = {}) {
  s.part((p) => {
    const hx = X(s, x), hy = Y(s, y), hw = 2 * w, hh = 2 * h;
    p.rect(hx, hy, hw, hh, ramp[2]);
    p.rect(hx, hy, Math.max(2, Math.round(hw * 0.22)), hh, ramp[3]);
    p.rect(hx + 1, hy, 1, hh, ramp[4]);
    p.rect(hx + hw - Math.max(2, Math.round(hw * 0.22)), hy, Math.max(2, Math.round(hw * 0.22)), hh, ramp[1]);
    const rnd = rng(seed);
    for (let k = 0; k < hh / 7; k++) {
      const bx = hx + 2 + Math.floor(rnd() * (hw - 5)), by = hy + Math.floor(rnd() * (hh - 6));
      const c = p.get(bx, by) === ramp[1] ? ramp[0] : ramp[1];
      p.rect(bx, by, 1, 3 + Math.floor(rnd() * 3), c);
    }
    for (const [kx, ky] of knoten) {
      p.rect(X(s, kx), Y(s, ky), 2, 2, ramp[1]).set(X(s, kx), Y(s, ky), ramp[0]).set(X(s, kx) + 1, Y(s, ky) + 2, ramp[3]);
    }
  }, ramp[0]);
}

/** Zapfen (Kiefernzapfen) als ovale Form mit Schuppen. HD-Koordinaten. */
function zapfenHD(p, cx, top, w, h) {
  p.ellipse(cx, top + h / 2, w / 2 - 0.5, h / 2 - 0.5, ZAPFEN[2]);
  p.shadeShape(ZAPFEN[2], ZAPFEN, { depth: 1, highlight: 1 });
  for (let j = top + 2; j < top + h - 1; j += 2) for (let i = cx - w / 2 + 1 + ((j / 2) % 2); i < cx + w / 2 - 1; i += 2) {
    if (p.get(i, j) !== null) p.set(i, j, ZAPFEN[1]);
  }
}

// ---------------------------------------------------------------- Bach
function bach(n, winter) {
  const s = frame(64, 8, { b: 5 });
  const W = winter ? EIS : WASSER;
  // Wasser (ohne harten Umriss, Ufer in Wasser-Schatten)
  s.part((p) => {
    p.rrect(0, 10, 128, 16, W[2], 3);
    p.rect(3, 10, 122, 2, W[1]);                                 // Uferschatten oben
    p.rect(2, 23, 124, 2, W[1]);                                 // Tiefe unten (heute wasserD)
    if (winter) {
      p.rect(12, 14, 20, 2, W[3]).rect(60, 18, 28, 2, W[3]).rect(100, 14, 2, 2, W[4]);
      p.rect(14, 14, 6, 1, W[4]).rect(64, 18, 6, 1, W[4]);
      p.line(34, 20, 42, 16, W[1]).line(90, 14, 96, 20, W[1]);   // Risse im Eis
    } else {
      const rows = [[14, 0, 6], [20, 7, 4], [17, 11, 3]];
      for (const [ry, off, len] of rows) {
        for (let x = 4 + ((off + n * 4) % 16); x < 122; x += 16) {
          p.rect(x, ry, len, 1, W[4]);
          p.rect(x + 1, ry + 1, Math.max(1, len - 2), 1, W[3]);
        }
      }
    }
  }, W[1]);
  // Trittsteine
  for (let i = 0; i < 3; i++) {
    const sx = 2 * (9 + i * 20);
    s.part((p) => {
      p.rrect(sx, 8, 18, 8, STEIN[2], 2);
      p.shadeShape(STEIN[2], STEIN, { depth: 1, highlight: 1 });
      p.rect(sx + 3, 9, 10, 1, STEIN[4]);
      p.rect(sx + 2, 15, 14, 1, STEIN[1]);
      if (winter) p.rect(sx + 2, 8, 14, 2, 'white').rect(sx + 4, 10, 6, 1, 'white').set(sx + 3, 8, '#ffffff');
    }, STEIN[0]);
  }
  // Farn an beiden Enden
  const F = winter ? MOOS_W : R_.leaf;
  const farn = (x0, y0, len, dir) => s.part((p) => {
    for (let k = 0; k < len; k++) {
      p.set(x0 + Math.round(k * 0.25 * dir), y0 + len - k, F[1]);
      if (k % 3 === 1 && k < len - 1) {
        p.rect(x0 + Math.round(k * 0.25 * dir) - 2, y0 + len - k - 1, 2, 1, F[2]);
        p.rect(x0 + Math.round(k * 0.25 * dir) + 1, y0 + len - k - 1, 2, 1, F[3]);
      }
    }
    p.set(x0 + Math.round(len * 0.25 * dir), y0, F[3]);
  }, null);
  farn(3, 1, 11, 1); farn(7, 5, 7, 1);
  farn(124, 3, 9, -1); farn(120, 7, 5, -1);
  return s;
}

function boot() {
  // logisch: R(bx, wy+1, 6, 2) Rumpf, Mast R(bx+3, wy-2, 1, 3), Segel P(bx+4, wy-2)
  const s = teil(-1, -3, 8, 7, 0, 3);
  s.part((p) => {
    p.poly([[X(s, 0), Y(s, 1)], [X(s, 6) + 1, Y(s, 1)], [X(s, 5), Y(s, 3)], [X(s, 1), Y(s, 3)]], HBLATT[2]);
    p.shadeShape(HBLATT[2], HBLATT, { depth: 1, highlight: 1 });
    p.rect(X(s, 1), Y(s, 2), 9, 1, HBLATT[1]);                    // Blattader
  }, HBLATT[0]);
  s.part((p) => p.rect(X(s, 3), Y(s, -2), 2, 6, STAMM[1]), null);
  s.part((p) => p.poly([[X(s, 4) + 1, Y(s, -2)], [X(s, 6) + 1, Y(s, 0)], [X(s, 4) + 1, Y(s, 0)]], 'cream2').set(X(s, 4) + 1, Y(s, -2), 'white'), R_.cream[0]);
  return s;
}

// ---------------------------------------------------------------- Baumstamm
function baumstamm(saison) {
  const s = frame(44, 10, { t: 1 });
  const winter = saison === 'winter';
  // Zweig mit Blatt
  s.part((p) => p.rect(X(s, 13), Y(s, 0), 2, 4, STAMM[1]), STAMM[0]);
  const lr = LAUB[saison];
  s.part((p) => { p.rect(X(s, 14), Y(s, -1), 4, 2, lr[2]); p.set(X(s, 14), Y(s, -1), lr[3]); p.set(X(s, 16) + 1, Y(s, 0), lr[1]); }, lr[0]);
  // Stamm liegend
  s.part((p) => {
    p.rrect(X(s, 0), Y(s, 2), 78, 16, STAMM[2], 3);
    p.rect(X(s, 0) + 2, Y(s, 2) + 1, 72, 3, STAMM[3]);
    p.rect(X(s, 0) + 4, Y(s, 2) + 1, 30, 1, STAMM[4]);
    p.rect(X(s, 0) + 1, Y(s, 2) + 12, 74, 3, STAMM[1]);
    for (const [bx, by, bw] of [[6, 6, 7], [18, 5, 9], [28, 7, 6]]) {
      p.rect(X(s, bx), Y(s, by), 2 * bw, 1, STAMM[1]).rect(X(s, bx) + 2, Y(s, by) + 1, 2 * bw - 4, 1, STAMM[3]);
    }
    p.rect(X(s, 9), Y(s, 3), 2, 2, STAMM[1]).set(X(s, 9), Y(s, 3), STAMM[0]);
  }, STAMM[0]);
  // Schnittfläche mit Jahresringen
  s.part((p) => {
    p.ellipse(X(s, 40) + 1, Y(s, 5) + 2, 6, 8, R_.birch[3]);
    p.ellipse(X(s, 40) + 1, Y(s, 5) + 2, 4, 5.5, R_.wood[3]);
    p.ellipse(X(s, 40) + 1, Y(s, 5) + 2, 3, 4, R_.birch[3]);
    p.ellipse(X(s, 40) + 1, Y(s, 5) + 2, 1.2, 1.8, R_.wood[2]);
    p.set(X(s, 38), Y(s, 2), R_.birch[4]).set(X(s, 38) + 1, Y(s, 2), R_.birch[4]);
  }, R_.wood[1]);
  // Moos
  const M = winter ? MOOS_W : MOOS;
  s.part((p) => {
    for (const [mx, mw] of [[3, 7], [22, 5]]) {
      const hx = X(s, mx), hw = 2 * mw;
      p.rrect(hx, Y(s, 2) - 1, hw, 4, M[2], 1);
      for (let i = 1; i < hw - 1; i += 3) p.set(hx + i, Y(s, 2) - 2, M[2]);
      p.rect(hx + 1, Y(s, 2) - 1, hw - 3, 1, M[3]).set(hx + 2, Y(s, 2) - 2, M[4]);
    }
    p.rect(X(s, 4), Y(s, 9), 3, 2, M[2]);
  }, M[0]);
  if (winter) {
    s.part((p) => {
      p.rect(X(s, 2), Y(s, 1), 68, 3, 'white');
      for (let i = 0; i < 68; i += 7) p.rect(X(s, 2) + i + 2, Y(s, 1) + 3, 3, 1, 'white');
      p.rect(X(s, 2) + 4, Y(s, 1), 20, 1, '#ffffff');
      p.rect(X(s, 2) + 1, Y(s, 1) + 3, 66, 1, 'porcelain2');
      for (let i = 0; i < 68; i += 7) p.rect(X(s, 2) + i + 2, Y(s, 1) + 4, 3, 1, 'porcelain2');
    }, 'porcelain1');
  }
  return s;
}

function kaefer(k) {
  // logisch: R(lx, y+1, 3, 1) rot, P(lx+1, y) rot, Kopf P(lx+3, y+1) ink; sitzt auf der Stammoberkante y+2
  const s = teil(-1, -1, 6, 4, 0, 2);
  s.part((p) => {
    p.ellipse(X(s, 1) + 1.5, Y(s, 1), 3.2, 2.4, R_.red[2]);
    p.rect(X(s, 0), Y(s, 2) - 1, 8, 1, null);
    p.shadeShape(R_.red[2], R_.red, { depth: 1, highlight: 1 });
    p.rect(X(s, 1) + 1, Y(s, 0) - 1, 1, 4, 'ink');                // Flügelnaht
    p.set(X(s, 0) + 1, Y(s, 1) - 1, 'ink').set(X(s, 2) + 1, Y(s, 1), 'ink');
  }, R_.red[0]);
  s.part((p) => {
    p.rect(X(s, 3), Y(s, 1) - 1, 3, 3, 'ink').set(X(s, 3) + 2, Y(s, 1) - 1, 'white');
  }, null);
  s.part((p) => {
    for (const lx of [1, 3, 5]) p.set(X(s, 0) + lx + (lx === 3 ? k : -k), Y(s, 2) - 1, 'ink');
  }, null);
  return s;
}

// ---------------------------------------------------------------- Waldsofa
function waldsofa(deko, winter) {
  const s = frame(40, 16, { t: 3 });
  const log = (x, y, w, h, ramp) => s.part((p) => {
    p.rrect(X(s, x), Y(s, y), 2 * w, 2 * h, ramp[2], 1);
    p.rect(X(s, x) + 1, Y(s, y), 2 * w - 2, 1, ramp[3]);
    p.rect(X(s, x) + 1, Y(s, y) + 2 * h - 1, 2 * w - 2, 1, ramp[1]);
    p.rect(X(s, x) + 4, Y(s, y), Math.round(w * 0.6), 1, ramp[4]);
  }, ramp[0]);
  log(2, 1, 36, 2, STAMM);
  log(3, 4, 34, 2, STAMM_H);
  log(2, 7, 36, 2, STAMM);
  s.part((p) => p.rect(X(s, 12), Y(s, 1) + 1, 2, 2, STAMM[1]).rect(X(s, 27), Y(s, 7) + 1, 2, 2, STAMM[1]), null);
  // Pfosten
  for (const px of [0, 37]) s.part((p) => {
    p.rect(X(s, px), Y(s, 0) + 1, 6, 31, STAMM_D[2]);
    p.rect(X(s, px) + 1, Y(s, 0) + 1, 3, 1, STAMM_D[3]);
    p.rect(X(s, px), Y(s, 0) + 2, 1, 29, STAMM_D[3]).rect(X(s, px) + 5, Y(s, 0) + 2, 1, 29, STAMM_D[1]);
    p.rect(X(s, px) + 2, Y(s, 0) + 3, 2, 1, STAMM_D[4]);
    p.rect(X(s, px) + 2, Y(s, 0) + 12, 2, 2, STAMM_D[1]);
  }, STAMM_D[0]);
  // Sitz
  s.part((p) => {
    p.rrect(X(s, 1), Y(s, 9), 76, 10, STAMM[2], 1);
    p.rect(X(s, 1) + 1, Y(s, 9), 74, 2, STAMM[3]);
    p.rect(X(s, 1) + 3, Y(s, 9), 30, 1, STAMM[4]);
    p.rect(X(s, 1) + 1, Y(s, 9) + 8, 74, 2, STAMM[1]);
    p.rect(X(s, 10), Y(s, 9) + 4, 10, 1, STAMM[1]).rect(X(s, 26), Y(s, 9) + 5, 8, 1, STAMM[1]);
  }, STAMM[0]);
  // Beine
  for (const lx of [3, 33]) s.part((p) => {
    p.rect(X(s, lx), Y(s, 14) + 1, 8, 3, STAMM_D[2]).rect(X(s, lx), Y(s, 14) + 1, 2, 3, STAMM_D[3]);
  }, STAMM_D[0]);
  const M = winter ? MOOS_W : MOOS;
  if (deko >= 1) {
    for (const mx of [5, 22]) s.part((p) => {
      p.rrect(X(s, mx), Y(s, 8) - 1, 26, 5, M[2], 2);
      for (let i = 2; i < 24; i += 4) p.set(X(s, mx) + i, Y(s, 8) - 2, M[2]);
      p.rect(X(s, mx) + 2, Y(s, 8) - 1, 18, 1, M[3]).set(X(s, mx) + 4, Y(s, 8) - 2, M[4]);
      p.rect(X(s, mx) + 2, Y(s, 8) + 3, 22, 1, M[1]);
      p.set(X(s, mx) + 4, Y(s, 8) + 1, M[4]);
    }, M[0]);
  }
  if (deko >= 2) {
    const bl = [R_.pink, R_.yellow, R_.cream];
    s.part((p) => {
      for (let i = 0; i < 6; i++) {
        const fx = X(s, 5 + i * 6), fy = Y(s, 4) + 1, r = bl[i % 3];
        p.rect(fx - 1, fy, 3, 1, r[2]).rect(fx, fy - 1, 1, 3, r[2]);
        p.set(fx - 1, fy, r[3]).set(fx, fy, i % 3 === 1 ? 'orange2' : 'yellow2');
      }
    }, 'auto');
  }
  if (deko >= 3) {
    for (let i = 0; i < 4; i++) s.part((p) => zapfenHD(p, X(s, 6 + i * 9) + 2, Y(s, -3) + 1, 5, 8), ZAPFEN[0]);
  }
  if (winter) {
    s.part((p) => {
      p.rect(X(s, 2), Y(s, 0) - 1, 72, 3, 'white');
      p.rect(X(s, 2) + 3, Y(s, 0) - 1, 24, 1, '#ffffff');
      for (let i = 2; i < 72; i += 9) p.rect(X(s, 2) + i, Y(s, 0) + 2, 3, 1, 'white');
      p.rect(X(s, 0), Y(s, 0) - 1, 6, 2, 'white').rect(X(s, 37), Y(s, 0) - 1, 6, 2, 'white');
    }, 'porcelain1');
  }
  return s;
}

// ---------------------------------------------------------------- Vogelhaus und Meise
/** Meise blickt nach links (Schnabel links). bx, by in HD des Frames, Körper 6×4 ab (bx, by). */
function meiseHD(p, bx, by, flap) {
  p.rrect(bx, by, 7, 5, R_.yellow[2], 1);
  p.rect(bx + 1, by + 4, 5, 1, R_.yellow[1]);
  p.rect(bx + 1, by, 3, 1, R_.yellow[3]);
  p.rect(bx - 1, by - 3, 4, 3, R_.blue[2]);                        // Kopf mit blauer Kappe
  p.set(bx - 1, by - 3, R_.blue[3]);
  p.rect(bx - 1, by - 1, 3, 1, 'white');                          // weiße Wange
  p.set(bx, by - 2, 'eye');
  p.set(bx - 2, by - 1, 'ink');                                   // Schnabel
  p.rect(bx + 3, by + 1 - flap * 2, 3, 2, R_.blue[1]).set(bx + 3, by + 1 - flap * 2, 'white');  // Flügel
  p.rect(bx + 6, by + 1, 2, 2, R_.blue[1]);                       // Schwanz
}

function vogelhaus(futter, winter, k = 0) {
  const s = frame(14, 30, { t: 3 });
  // Pfahl und Fuß
  s.part((p) => {
    p.rect(X(s, 6), Y(s, 13), 4, 30, HOLZ_D[2]).rect(X(s, 6), Y(s, 13), 1, 30, HOLZ_D[3]).rect(X(s, 7) + 1, Y(s, 13), 1, 30, HOLZ_D[1]);
    p.rrect(X(s, 4), Y(s, 28), 12, 4, HOLZ_D[2], 1).rect(X(s, 4) + 1, Y(s, 28), 10, 1, HOLZ_D[3]);
  }, HOLZ_D[0]);
  // Kasten
  s.part((p) => {
    p.box(X(s, 2), Y(s, 4), 20, 20, HOLZ);
    p.rect(X(s, 3), Y(s, 5), 16, 2, HOLZ[3]);
    for (const fy of [7, 12]) p.rect(X(s, 2) + 1, Y(s, 4) + fy, 18, 1, HOLZ[1]).rect(X(s, 2) + 1, Y(s, 4) + fy + 1, 18, 1, HOLZ[3]);
    p.rrect(X(s, 6) - 1, Y(s, 7) - 1, 6, 8, HOLZ[1], 2);                   // Flugloch mit Rand
    p.rrect(X(s, 6), Y(s, 7), 4, 6, R_.soil[0], 1);
    p.set(X(s, 6) + 2, Y(s, 7) + 4, R_.walnut[1]).set(X(s, 6) + 1, Y(s, 7) + 5, R_.walnut[1]);
    p.rect(X(s, 6) - 1, Y(s, 11) + 1, 8, 2, HOLZ_D[2]).rect(X(s, 6) - 1, Y(s, 11) + 1, 8, 1, HOLZ_D[3]); // Sitzstange
  }, HOLZ[0]);
  // Dach
  s.part((p) => {
    p.poly([[X(s, 0), Y(s, 4)], [X(s, 2), Y(s, 1)], [X(s, 12), Y(s, 1)], [X(s, 14), Y(s, 4)]], DACH[2]);
    p.rect(X(s, 7), Y(s, 1), 14, 6, null);
    p.poly([[X(s, 7), Y(s, 1)], [X(s, 12), Y(s, 1)], [X(s, 14), Y(s, 4)], [X(s, 7), Y(s, 4)]], DACH[1]);
    p.rect(X(s, 2), Y(s, 1), 10, 1, DACH[3]).rect(X(s, 3), Y(s, 1), 4, 1, DACH[4]);
    p.rect(X(s, 0) + 1, Y(s, 4) - 1, 26, 1, DACH[0]);
    for (let i = 4; i < 26; i += 5) p.set(X(s, 0) + i, Y(s, 2) + 1, i < 14 ? DACH[1] : DACH[0]);
  }, DACH[0]);
  if (winter) s.part((p) => {
    p.rect(X(s, 1), Y(s, 1) - 2, 24, 3, 'white').rect(X(s, 2), Y(s, 1) - 2, 10, 1, '#ffffff');
    p.rect(X(s, 0) + 1, Y(s, 1) + 1, 3, 2, 'white').rect(X(s, 12), Y(s, 1) + 1, 3, 2, 'white');
  }, 'porcelain1');
  if (futter) {
    s.part((p) => {
      p.rect(X(s, 4), Y(s, 1) - 1, 2, 2, R_.sand[1]).rect(X(s, 9), Y(s, 1) - 1, 2, 2, R_.sand[1]);
      p.set(X(s, 4), Y(s, 1) - 1, R_.sand[3]);
    }, null);
    for (let i = 0; i < 2; i++) {
      const pk = i === 0 ? k : 1 - k;
      s.part((p) => meiseHD(p, X(s, 2 + i * 8), Y(s, -1 + pk) - 1, 0), 'auto');
    }
  }
  return s;
}

function meise(flap) {
  // logisch: meise(A, bx, by, flap): R(bx, by, 3, 2), Kopf P(bx, by-1), Flügel P(bx+1, by-1-flap), Schnabel P(bx-1, by)
  const s = teil(-2, -3, 7, 6, 0, 0);
  s.part((p) => meiseHD(p, X(s, 0), Y(s, 0) - 1, flap), 'auto');
  return s;
}

// ---------------------------------------------------------------- Laubhaufen
function laubhaufen(saison, mitZapfen) {
  const s = frame(22, 7, { t: 4 });
  const [h0, h1, h2] = HAUFEN[saison];
  if (mitZapfen) s.part((p) => zapfenHD(p, X(s, 11) + 1, Y(s, -4), 7, 10), ZAPFEN[0]);
  s.part((p) => {
    p.poly([[X(s, 0), Y(s, 7)], [X(s, 2), Y(s, 4)], [X(s, 5), Y(s, 2)], [X(s, 8), Y(s, 1)], [X(s, 15), Y(s, 1)],
      [X(s, 18), Y(s, 2)], [X(s, 20), Y(s, 4)], [X(s, 22), Y(s, 7)]], h0[2]);
    p.shadeShape(h0[2], h0, { depth: 2, highlight: 1 });
    const rnd = rng(saison.length * 7 + (mitZapfen ? 1 : 0));
    const ramps = [h0, h1, h2];
    for (let k = 0; k < 30; k++) {
      const lx = X(s, 1) + Math.floor(rnd() * 40), ly = Y(s, 1) + 1 + Math.floor(rnd() * 11);
      if (p.get(lx, ly) === null || p.get(lx + 2, ly + 1) === null || p.get(lx, ly + 2) === null) continue;
      const r = ramps[1 + (k % 2)];
      const top = ly < Y(s, 3);
      p.rect(lx, ly, 3, 2, r[top ? 3 : 2]).set(lx + 3, ly + 1, r[top ? 3 : 2]).set(lx + 1, ly + 1, r[1]);
      if (top && k % 5 === 0) p.set(lx, ly, r[4]);
    }
    p.rect(X(s, 1), Y(s, 6) + 1, 40, 1, h0[1]);
  }, h0[0]);
  if (saison === 'winter') schnee(s, [...h0, ...h1, ...h2], { tief: 3 });
  return s;
}

// ---------------------------------------------------------------- Laterne
function laterne(zustand, nurGlas = false) {
  const s = frame(10, 26, { t: 1 });
  const glas = zustand === 'an' ? R_.lamp : zustand === 'nacht' ? [R_.night[0], R_.night[1], 'glassNight', R_.night[3], 'white'] : R_.glass;
  const malGlas = (p) => {
    p.rect(X(s, 2) + 2, Y(s, 1) + 2, 8, 10, glas[2]);
    if (zustand === 'an') {
      p.rect(X(s, 2) + 3, Y(s, 1) + 3, 6, 8, R_.lamp[3]);
      p.rect(X(s, 4), Y(s, 3) + 1, 2, 5, R_.fire[3]).rect(X(s, 4), Y(s, 5), 2, 2, R_.fire[2]).set(X(s, 4), Y(s, 3) + 1, R_.fire[4]);
      p.set(X(s, 4) - 1, Y(s, 3), 'white');
    } else {
      p.rect(X(s, 2) + 2, Y(s, 1) + 8, 8, 4, glas[1]);
      p.set(X(s, 2) + 3, Y(s, 1) + 3, glas[4]).set(X(s, 2) + 3, Y(s, 1) + 4, glas[3]).set(X(s, 2) + 4, Y(s, 1) + 3, glas[3]);
    }
  };
  if (nurGlas) { malGlas(s); return s; }
  s.part((p) => {
    p.rect(X(s, 4), Y(s, 8), 4, 32, HOLZ_D[2]).rect(X(s, 4), Y(s, 8), 1, 32, HOLZ_D[3]).rect(X(s, 5) + 1, Y(s, 8), 1, 32, HOLZ_D[1]);
    p.rrect(X(s, 2), Y(s, 24), 12, 4, HOLZ_D[2], 1).rect(X(s, 2) + 1, Y(s, 24), 10, 1, HOLZ_D[3]);
  }, HOLZ_D[0]);
  s.part((p) => {
    p.rect(X(s, 2), Y(s, 1), 12, 14, R_.charcoal[2]);
    malGlas(p);
    p.rect(X(s, 5), Y(s, 1) + 2, 1, 10, R_.charcoal[2]);       // Sprosse (Mitte)
    if (zustand === 'an') p.rect(X(s, 5), Y(s, 1) + 2, 1, 10, R_.charcoal[3]);
    p.rect(X(s, 3), Y(s, 8), 8, 2, R_.charcoal[2]).rect(X(s, 3), Y(s, 8), 8, 1, R_.charcoal[3]);
    // Dach
    p.poly([[X(s, 1), Y(s, 1)], [X(s, 3), Y(s, -1) + 1], [X(s, 7), Y(s, -1) + 1], [X(s, 9), Y(s, 1)]], R_.charcoal[2]);
    p.rect(X(s, 1), Y(s, 0) + 1, 16, 1, R_.charcoal[1]);
    p.rect(X(s, 3), Y(s, -1) + 1, 6, 1, R_.charcoal[4]);
    p.rect(X(s, 4) + 1, Y(s, -1), 2, 1, R_.charcoal[3]);
  }, R_.charcoal[0]);
  return s;
}

// ---------------------------------------------------------------- Schilder
function schild(art) {
  const s = frame(12, 28);
  s.part((p) => {
    p.rect(X(s, 5), Y(s, 4), 4, 48, HOLZ_D[2]).rect(X(s, 5), Y(s, 4), 1, 48, HOLZ_D[3]).rect(X(s, 6) + 1, Y(s, 4), 1, 48, HOLZ_D[1]);
    p.rect(X(s, 5) - 1, Y(s, 27), 6, 2, HOLZ_D[1]);
  }, HOLZ_D[0]);
  s.part((p) => {
    p.box(X(s, 0), Y(s, 2), 24, 16, SCHILD, { r: 2 });
    p.rect(X(s, 0) + 2, Y(s, 2) + 6, 20, 1, SCHILD[1]).rect(X(s, 0) + 2, Y(s, 2) + 7, 20, 1, SCHILD[3]);
    p.set(X(s, 0) + 2, Y(s, 2) + 2, SCHILD[0]).set(X(s, 0) + 21, Y(s, 2) + 2, SCHILD[0]);  // Nägel
    if (art === 'wald') {
      // Tännchen links, Pfeil nach rechts
      const tx = X(s, 4) + 1, ty = Y(s, 3);
      p.rect(tx, ty, 2, 2, R_.leaf[2]).rect(tx - 1, ty + 2, 4, 2, R_.leaf[2]).rect(tx - 2, ty + 4, 6, 3, R_.leaf[2]);
      p.set(tx, ty, R_.leaf[4]).set(tx - 1, ty + 2, R_.leaf[3]).set(tx - 2, ty + 4, R_.leaf[3]);
      p.rect(tx + 2, ty + 4, 2, 3, R_.leaf[1]).set(tx + 2, ty + 2, R_.leaf[1]);
      p.rect(tx, ty + 7, 2, 2, R_.walnut[2]);
      const ax = X(s, 7), ay = Y(s, 5) + 1;
      p.rect(ax, ay - 1, 5, 2, 'ink').rect(ax + 4, ay - 3, 1, 6, 'ink').rect(ax + 5, ay - 2, 1, 4, 'ink').rect(ax + 6, ay - 1, 1, 2, 'ink');
    } else {
      // Häuschen rechts, Pfeil nach links
      const hx = X(s, 6), hy = Y(s, 3);
      p.rect(hx + 1, hy + 4, 6, 5, 'wallOut').rect(hx + 5, hy + 4, 2, 5, 'wallOutDark');
      p.rect(hx + 3, hy + 6, 2, 3, R_.wood[1]);
      p.poly([[hx - 1, hy + 4], [hx + 4, hy - 1], [hx + 9, hy + 4]], R_.roof[2]);
      p.rect(hx - 1, hy + 4, 10, 1, R_.roof[1]).set(hx + 3, hy, R_.roof[3]).set(hx + 2, hy + 1, R_.roof[3]);
      const ax = X(s, 2), ay = Y(s, 5) + 1;
      p.rect(ax + 1, ay - 1, 5, 2, 'ink').rect(ax, ay - 3, 1, 6, 'ink').rect(ax - 1, ay - 2, 1, 4, 'ink').rect(ax - 2, ay - 1, 1, 2, 'ink');
    }
  }, SCHILD[0]);
  return s;
}

// ---------------------------------------------------------------- Sammelkorb
function sammelkorb(z, b, st) {
  const s = frame(14, 9);
  // Henkel
  s.part((p) => {
    p.rect(X(s, 3), Y(s, 0) + 2, 2, 7, HOLZ_D[2]).rect(X(s, 10), Y(s, 0) + 2, 2, 7, HOLZ_D[2]);
    p.rect(X(s, 3) + 2, Y(s, 0), 12, 2, HOLZ_D[2]).set(X(s, 3) + 1, Y(s, 0) + 1, HOLZ_D[2]).set(X(s, 10), Y(s, 0) + 1, HOLZ_D[2]);
    p.rect(X(s, 3) + 3, Y(s, 0), 6, 1, HOLZ_D[3]);
  }, HOLZ_D[0]);
  if (z) s.part((p) => zapfenHD(p, X(s, 3), Y(s, 0) + 1, 5, 8), ZAPFEN[0]);
  if (b) s.part((p) => {
    p.ellipse(X(s, 6) + 1.5, Y(s, 3) - 0.5, 3, 2, BLATT[2]);
    p.rect(X(s, 5) + 1, Y(s, 3) - 1, 4, 1, BLATT[1]).set(X(s, 5) + 1, Y(s, 2), BLATT[3]);
    if (b > 1) p.rect(X(s, 7), Y(s, 1), 2, 2, HBLATT[2]).set(X(s, 7), Y(s, 1), HBLATT[3]).set(X(s, 8), Y(s, 0) + 1, HBLATT[2]);
  }, BLATT[0]);
  if (st) s.part((p) => {
    p.rect(X(s, 9), Y(s, 1), 2, 6, STAMM[1]).set(X(s, 9), Y(s, 1), STAMM[2]);
    p.rect(X(s, 10), Y(s, 1), 2, 2, BLATT[2]).set(X(s, 10), Y(s, 1), BLATT[3]);
  }, STAMM[0]);
  // Korb (Flechtwerk)
  s.part((p) => {
    p.poly([[X(s, 0), Y(s, 3)], [X(s, 14), Y(s, 3)], [X(s, 13), Y(s, 9)], [X(s, 1), Y(s, 9)]], HOLZ[2]);
    for (let j = Y(s, 5); j < Y(s, 9) - 1; j++) for (let i = X(s, 0); i < X(s, 14); i++) {
      if (p.get(i, j) === null) continue;
      const brick = ((Math.floor((j - Y(s, 5)) / 2) % 2) * 2 + i) % 4;
      if (brick === 0) p.set(i, j, HOLZ[1]);
      else if (brick === 1 && (j - Y(s, 5)) % 2 === 0) p.set(i, j, HOLZ[3]);
    }
    p.rect(X(s, 0) + 1, Y(s, 3), 26, 3, HOLZ[3]).rect(X(s, 0) + 1, Y(s, 3), 26, 1, HOLZ[4]);
    p.rect(X(s, 0) + 1, Y(s, 3) + 3, 26, 1, HOLZ[1]);
    p.rect(X(s, 1) + 1, Y(s, 9) - 2, 22, 1, HOLZ[1]);
  }, HOLZ[0]);
  if (z && b && st) s.part((p) => p.sparkle(X(s, 12) + 1, Y(s, 2) - 1, 'yellow3', 1, 'yellow2'), null);
  return s;
}

// ---------------------------------------------------------------- Bastelei
function bastelei(form) {
  const s = frame(12, 10, { t: 1 });
  if (form === 0) {
    // Zapfen-Igel: Zapfenkörper, Gesicht links, Blatt auf dem Rücken
    s.part((p) => {
      p.ellipse(X(s, 7), Y(s, 7) + 1, 8, 5.5, ZAPFEN[2]);
      p.shadeShape(ZAPFEN[2], ZAPFEN, { depth: 1, highlight: 1 });
      for (let j = Y(s, 4); j < Y(s, 10); j += 2) for (let i = X(s, 3) + ((j / 2) % 2); i < X(s, 11); i += 3) if (p.get(i, j) !== null && p.get(i, j - 1) !== null) p.set(i, j, ZAPFEN[1]);
      p.set(X(s, 4), Y(s, 4), ZAPFEN[4]).set(X(s, 5), Y(s, 4) - 1, ZAPFEN[4]);
    }, ZAPFEN[0]);
    s.part((p) => {
      p.ellipse(X(s, 2), Y(s, 8) + 1, 3.2, 2.6, R_.birch[3]);
      p.rect(X(s, 0), Y(s, 9), 2, 1, R_.birch[2]);
      p.eye(X(s, 2), Y(s, 7) + 1, { w: 1, h: 2 });
      p.rect(X(s, 0) - 1 + 1, Y(s, 8), 2, 2, 'ink');
      p.set(X(s, 3), Y(s, 9), 'cheek');
    }, R_.birch[0]);
    s.part((p) => { p.rect(X(s, 3) + 1, Y(s, 3), 4, 2, BLATT[2]); p.set(X(s, 3) + 1, Y(s, 3), BLATT[3]); }, BLATT[0]);
  } else if (form === 1) {
    // Blätterkranz: oben grün, links orange, rechts gelb, unten dunkelgrün, rote Schleife
    s.part((p) => {
      p.ellipse(X(s, 6), Y(s, 4) + 1, 9.5, 8.5, BLATT[2]);
      p.ellipse(X(s, 6), Y(s, 4) + 1, 4.5, 3.5, null);
      for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) {
        if (p.get(i, j) === null) continue;
        const dx = i - X(s, 6), dy = j - (Y(s, 4) + 1);
        const a = Math.atan2(dy, dx);
        let r = BLATT;
        if (dy > 4) r = R_.leaf; else if (dx < -3) r = HBLATT; else if (dx > 3) r = R_.yellow;
        const ring = Math.hypot(dx / 9.5, dy / 8.5);
        const k = ring > 0.82 ? 1 : ring < 0.6 ? 3 : 2;
        p.set(i, j, r[(Math.floor((a + 4) * 3) % 2 === 0 && k === 2) ? 3 : k]);
      }
    }, R_.leaf[0]);
    s.part((p) => {
      p.rect(X(s, 5), Y(s, 9) + 1, 6, 2, STAMM[1]);
      p.rect(X(s, 5), Y(s, 8), 2, 2, R_.red[2]).rect(X(s, 7), Y(s, 8), 2, 2, R_.red[2]).rect(X(s, 6), Y(s, 8), 2, 2, R_.red[1]);
      p.set(X(s, 5), Y(s, 8), R_.red[3]);
    }, R_.red[0]);
  } else {
    // Stockmännchen mit Zapfenkopf und Blätterrock
    s.part((p) => {
      p.rect(X(s, 5), Y(s, 2), 2, 12, STAMM[1]);
      p.rect(X(s, 2), Y(s, 4), 14, 2, STAMM[1]).set(X(s, 2), Y(s, 4), STAMM[2]);
      p.rect(X(s, 4), Y(s, 8), 2, 2, STAMM[1]).rect(X(s, 3), Y(s, 9), 2, 2, STAMM[1]);
      p.rect(X(s, 6), Y(s, 8), 2, 2, STAMM[1]).rect(X(s, 7), Y(s, 9), 2, 2, STAMM[1]);
    }, STAMM[0]);
    s.part((p) => {
      p.poly([[X(s, 4), Y(s, 6)], [X(s, 7), Y(s, 6)], [X(s, 8), Y(s, 8)], [X(s, 3), Y(s, 8)]], HBLATT[2]);
      p.rect(X(s, 4), Y(s, 6), 4, 1, HBLATT[3]).rect(X(s, 5), Y(s, 7), 1, 3, HBLATT[1]).rect(X(s, 6) + 1, Y(s, 7), 1, 3, HBLATT[1]);
    }, HBLATT[0]);
    s.part((p) => {
      p.ellipse(X(s, 5) + 1, Y(s, 0) + 1, 3.2, 3.2, ZAPFEN[3]);
      p.shadeShape(ZAPFEN[3], ZAPFEN, { depth: 1, highlight: 1 });
      p.eye(X(s, 4) + 1, Y(s, 0), { w: 1, h: 2 }).eye(X(s, 6), Y(s, 0), { w: 1, h: 2 });
      p.set(X(s, 5), Y(s, 1) + 1, ZAPFEN[1]).set(X(s, 5) + 1, Y(s, 1) + 1, ZAPFEN[1]);
    }, ZAPFEN[0]);
  }
  return s;
}

// ---------------------------------------------------------------- Fundstücke am Boden (10×8)
function fund(art) {
  const s = frame(10, 8);
  if (art === 'zapfen') {
    s.part((p) => zapfenHD(p, 10, 1, 11, 14), ZAPFEN[0]);
    s.part((p) => p.rect(9, 0, 2, 2, ZAPFEN[1]), ZAPFEN[0]);
  } else if (art === 'blatt') {
    s.part((p) => {
      p.ellipse(9.5, 9, 7.5, 4.5, BLATT[2]);
      p.poly([[1, 9], [4, 7], [4, 11]], BLATT[2]);
      p.shadeShape(BLATT[2], BLATT, { depth: 1, highlight: 1 });
      p.rect(3, 9, 14, 1, BLATT[1]);
      for (const vx of [6, 10, 13]) p.set(vx, 8, BLATT[1]).set(vx + 1, 10, BLATT[1]);
      p.set(7, 6, BLATT[4]);
    }, BLATT[0]);
    s.part((p) => p.rect(17, 9, 3, 1, R_.leaf[1]), null);
  } else if (art === 'herbstblatt') {
    s.part((p) => {
      p.poly([[10, 0], [12, 3], [16, 2], [15, 5], [19, 5], [16, 9], [17, 12], [10, 11], [3, 12], [4, 9], [1, 5], [5, 5], [4, 2], [8, 3]], HBLATT[2]);
      p.shadeShape(HBLATT[2], HBLATT, { depth: 1, highlight: 1 });
      p.rect(9, 2, 2, 11, HBLATT[1]).line(10, 8, 15, 4, HBLATT[1]).line(9, 8, 4, 4, HBLATT[1]);
      p.set(6, 4, HBLATT[4]);
    }, R_.red[1]);
    s.part((p) => p.rect(9, 13, 2, 3, R_.walnut[1]), null);
  } else {
    s.part((p) => {
      p.rect(0, 12, 20, 3, STAMM[2]).rect(0, 12, 20, 1, STAMM[3]).rect(0, 14, 20, 1, STAMM[1]);
      p.rect(4, 11, 10, 1, STAMM[2]).set(5, 11, STAMM[4]);
      p.line(12, 10, 15, 5, STAMM[1]).line(13, 10, 16, 5, STAMM[2]);
      p.set(8, 13, STAMM[0]);
    }, STAMM[0]);
    s.part((p) => { p.rect(16, 2, 3, 3, BLATT[2]); p.set(16, 2, BLATT[3]); p.set(18, 4, BLATT[1]); }, BLATT[0]);
  }
  return s;
}

// ---------------------------------------------------------------- Hand-Dinge (an F.handR)
function item(art) {
  // Bereich logisch (x-3 … x+4, y-8 … y+1), Pivot = Handpunkt (x, y)
  const s = teil(-3, -8, 7, 9, 0, 0);
  const hx = X(s, 0), hy = Y(s, 0);
  if (art === 'zapfen') {
    s.part((p) => zapfenHD(p, hx + 1, hy - 11, 7, 11), ZAPFEN[0]);
    s.part((p) => p.rect(hx, hy - 13, 2, 2, ZAPFEN[1]), ZAPFEN[0]);
  } else if (art === 'blatt') {
    s.part((p) => {
      p.ellipse(hx + 1, hy - 8, 3.5, 4.5, BLATT[2]);
      p.rect(hx + 1, hy - 13, 1, 2, BLATT[2]);
      p.shadeShape(BLATT[2], BLATT, { depth: 1, highlight: 1 });
      p.rect(hx + 1, hy - 11, 1, 7, BLATT[1]).set(hx, hy - 10, BLATT[4]);
    }, BLATT[0]);
    s.part((p) => p.rect(hx + 1, hy - 4, 1, 4, R_.leaf[1]), null);
  } else if (art === 'herbstblatt') {
    s.part((p) => {
      p.poly([[hx + 1, hy - 14], [hx + 3, hy - 11], [hx + 6, hy - 11], [hx + 5, hy - 8], [hx + 4, hy - 5],
        [hx + 1, hy - 4], [hx - 2, hy - 5], [hx - 3, hy - 8], [hx - 4, hy - 11], [hx - 1, hy - 11]], HBLATT[2]);
      p.shadeShape(HBLATT[2], HBLATT, { depth: 1, highlight: 1 });
      p.rect(hx, hy - 12, 1, 8, HBLATT[1]).set(hx - 2, hy - 10, HBLATT[4]);
    }, R_.red[1]);
    s.part((p) => p.rect(hx, hy - 4, 1, 4, R_.walnut[1]), null);
  } else {
    s.part((p) => {
      p.rect(hx, hy - 14, 2, 14, STAMM[1]).set(hx, hy - 14, STAMM[2]).rect(hx, hy - 12, 1, 10, STAMM[2]);
      p.rect(hx + 2, hy - 10, 2, 2, STAMM[1]);
    }, STAMM[0]);
    s.part((p) => { p.rect(hx + 4, hy - 13, 3, 3, BLATT[2]); p.set(hx + 4, hy - 13, BLATT[3]); }, BLATT[0]);
  }
  return s;
}

// ---------------------------------------------------------------- Igel
function igel({ lauf = false, k = 0, kugel = false, winter = false } = {}) {
  const s = frame(12, 8, { l: 1, r: 1 });
  if (winter) {
    const [h0, h1, h2] = HAUFEN.winter;
    s.part((p) => {
      p.rrect(X(s, -1), Y(s, 6), 28, 4, h0[2], 1);
      p.rect(X(s, -1) + 1, Y(s, 6), 26, 1, h0[3]);
      p.rect(X(s, 1), Y(s, 5), 3, 2, h1[2]).rect(X(s, 10), Y(s, 5), 3, 2, h2[3]);
      for (let i = 2; i < 26; i += 5) p.set(X(s, -1) + i, Y(s, 7), h0[1]);
    }, h0[0]);
  }
  if (kugel || winter) {
    s.part((p) => {
      p.ellipse(X(s, 6), Y(s, 5), 8, 6.5, IGEL[2]);
      p.shadeShape(IGEL[2], IGEL, { depth: 2, highlight: 1 });
      // Stacheln: kurze Striche strahlenförmig
      for (let a = -3.0; a <= 0.1; a += 0.32) {
        const cx = X(s, 6) + Math.cos(a) * 7, cy = Y(s, 5) + Math.sin(a) * 6;
        p.set(cx, cy, IGEL[1]).set(cx + Math.cos(a), cy + Math.sin(a) - 0.5, IGEL[1]);
        p.set(cx + Math.cos(a) * 2, cy + Math.sin(a) * 2 - 0.5, IGEL[4]);
      }
      for (const [dx, dy] of [[-3, 0], [1, -2], [4, 1], [-1, 3], [3, 4]]) p.set(X(s, 6) + dx, Y(s, 5) + dy, IGEL[1]).set(X(s, 6) + dx + 1, Y(s, 5) + dy - 1, IGEL[3]);
      if (!winter) p.rect(X(s, 10) + 1, Y(s, 6), 3, 2, GESICHT[3]).set(X(s, 11) + 1, Y(s, 6), 'ink');   // Schnäuzchen
      else p.rect(X(s, 10), Y(s, 6), 3, 1, IGEL[0]).set(X(s, 11), Y(s, 6) + 1, GESICHT[3]);           // Schlafauge
    }, IGEL[0]);
    if (winter) s.part((p) => {
      p.rect(X(s, 4), Y(s, 1), 3, 2, R_.birch[2]).rect(X(s, 7), Y(s, 1), 3, 2, R_.walnut[3]);
      p.rect(X(s, 4), Y(s, 0) + 1, 4, 1, 'white').rect(X(s, 8), Y(s, 1) - 1, 3, 1, 'white');
    }, 'auto');
    return s;
  }
  // läuft/steht nach rechts
  s.part((p) => {
    const bx = X(s, 0);
    p.ellipse(bx + 9, Y(s, 5), 9, 5, IGEL[2]);
    p.rect(bx, Y(s, 7) - 1, 20, 3, null);
    p.rect(bx + 1, Y(s, 6), 17, 2, IGEL[1]);
    p.shadeShape(IGEL[2], IGEL, { depth: 1, highlight: 1 });
    // Stacheln (nach hinten gekämmt): gezackte Oberkante, Spitzen hell
    const top = (c) => { for (let yy = 0; yy < p.h; yy++) if (p.get(c, yy) !== null) return yy; return -1; };
    for (let c = bx + 3; c <= bx + 15; c += 3) {
      const t = top(c);
      if (t < 0) continue;
      p.set(c - 1, t - 1, IGEL[2]).set(c - 2, t - 2, IGEL[3]);
    }
    p.set(bx, Y(s, 3), IGEL[2]).set(bx - 1, Y(s, 3) - 1, IGEL[3]).set(bx, Y(s, 5), IGEL[2]).set(bx - 1, Y(s, 5) - 1, IGEL[3]);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
      const sx = bx + 2 + i * 3 + (j % 2), sy = Y(s, 1) + 1 + j * 2;
      if (p.get(sx, sy) !== null && p.get(sx + 1, sy - 1) !== null) p.set(sx, sy, IGEL[1]).set(sx + 1, sy - 1, j < 2 ? IGEL[4] : IGEL[3]);
    }
  }, IGEL[0]);
  s.part((p) => {
    const fx = X(s, 8);
    p.poly([[fx, Y(s, 4) - 1], [fx + 6, Y(s, 4)], [fx + 8, Y(s, 5) + 1], [fx + 8, Y(s, 6) + 1], [fx + 4, Y(s, 7)], [fx, Y(s, 7)]], GESICHT[2]);
    p.rect(fx + 1, Y(s, 4), 4, 1, GESICHT[3]).rect(fx + 1, Y(s, 6) + 1, 6, 1, GESICHT[1]);
    p.eye(fx + 4, Y(s, 4), { w: 2, h: 2 });
    p.rect(fx + 8, Y(s, 5), 2, 2, 'ink').set(fx + 8, Y(s, 5), R_.charcoal[4]);   // Nase
    p.set(fx + 3, Y(s, 6), 'cheek').set(fx + 4, Y(s, 6), 'cheek');
  }, GESICHT[0]);
  // Beinchen
  s.part((p) => {
    p.rect(X(s, 2), Y(s, 7), 3, 2, IGEL[1]);
    p.rect(X(s, 6), Y(s, 7) - (lauf ? k * 2 : 0), 3, 2, IGEL[1]);
  }, null);
  return s;
}

// ---------------------------------------------------------------- Eichhörnchen
function eichhoernchenBaum(saison) {
  const s = frame(20, 34, { l: 3, t: 2 });
  stamm(s, 2, 6, 4, 28, { ramp: BIRKE, seed: 11 });
  s.part((p) => {                                                    // Birkenflecken und Ast
    for (const [bx, by, bw] of [[2, 12, 2], [4, 18, 2], [2, 25, 3], [3, 30, 2]]) p.rect(X(s, bx), Y(s, by), 2 * bw, 2, 'stone1').rect(X(s, bx), Y(s, by), 2 * bw, 1, 'charcoal3');
  }, null);
  s.part((p) => {
    p.rect(X(s, 6), Y(s, 12), 12, 2, BIRKE[1]).rect(X(s, 6), Y(s, 12), 12, 1, BIRKE[2]);
    p.rect(X(s, 8), Y(s, 12), 2, 1, 'stone1');
  }, BIRKE[0]);
  const lr = LAUB[saison];
  s.part((p) => { p.rect(X(s, 11), Y(s, 11) - 1, 3, 3, lr[2]); p.set(X(s, 11), Y(s, 11) - 1, lr[3]); }, lr[0]);
  krone(s, [[-3, 0, 14, 8], [-1, -2, 10, 3]], saison, { hell: [[0, 1, 5, 2]], dunkel: [[4, 5, 7, 3]], akz: [[7, 3, 0], [-1, 5, 1], [3, 1, 2]], seed: 5 });
  return s;
}

/** Eichhörnchen nach rechts blickend; (hx, hy) = Fußpunkt wie hoernchen(A, x, y). */
function hoernchenHD(p, s, k, nuss) {
  const x = 0, y = 0;
  // Schwanz (buschig, hinten)
  p.part((q) => {
    const pts = [[x + 0.5, y - 2], [x - 1.5, y - 4], [x - 2.2, y - 6.5], [x - 1.5, y - 8.5], [x, y - 9.2]];
    for (let i = 0; i + 1 < pts.length; i++) q.thickLine(X(s, pts[i][0]), Y(s, pts[i][1]), X(s, pts[i + 1][0]), Y(s, pts[i + 1][1]), 2.4, ROT[3]);
    q.circle(X(s, x) + 1, Y(s, y - 9) + 1, 2, ROT[3]);
    q.shadeShape(ROT[3], [ROT[0], ROT[1], ROT[2], ROT[3], ROT[4]], { depth: 1, highlight: 1 });
    q.rect(X(s, x - 3), Y(s, y - 7), 1, 4, ROT[4]).set(X(s, x - 1), Y(s, y - 9) - 1, ROT[4]);
  }, ROT[0]);
  // Körper
  p.part((q) => {
    q.rrect(X(s, x), Y(s, y - 4), 8, 6, ROT[2], 2);
    q.rrect(X(s, x + 3), Y(s, y - 6) - 1, 6, 6, ROT[2], 2);       // Kopf
    q.shadeShape(ROT[2], ROT, { depth: 1, highlight: 1 });
    q.rect(X(s, x + 3), Y(s, y - 7), 2, 3, ROT[2]).set(X(s, x + 3), Y(s, y - 7), ROT[3]);  // Ohr
    q.rect(X(s, x + 1) + 1, Y(s, y - 3), 4, 3, 'cream2');           // Bauch
    q.eye(X(s, x + 5), Y(s, y - 6), { w: 1, h: 2 });
    q.set(X(s, x + 6) + 1, Y(s, y - 5), 'ink');                        // Nase
    q.set(X(s, x + 5), Y(s, y - 4) - 1, 'cheek');
    q.rect(X(s, x), Y(s, y - 1), 2, 2, ROT[1]);                        // Hinterpfote
    q.rect(X(s, x + 3), Y(s, y - 1) - k * 2, 2, 2, ROT[1]);            // Vorderpfote
    if (nuss) q.rect(X(s, x + 5), Y(s, y - 4) + 1, 4, 4, R_.walnut[2]).rect(X(s, x + 5), Y(s, y - 4) + 1, 4, 1, R_.walnut[1]).set(X(s, x + 5) + 1, Y(s, y - 3), R_.walnut[3]);
  }, ROT[0]);
}

function hoernchen(k, nuss) {
  const s = teil(-4, -10, 12, 11, 0, 0);
  hoernchenHD(s, s, k, nuss);
  return s;
}

function nusshaufen() {
  // logisch R(nx, y+33, 2, 1) bodenD + P(nx, y+32) boden; Pivot = (nx, y+34)
  const s = teil(-1, -2, 4, 2, 0, 0);
  s.part((p) => {
    p.ellipse(X(s, 1), Y(s, -1) + 1, 3, 2, R_.soil[2]);
    p.rect(X(s, -1), Y(s, 0), 8, 1, null);
    p.rect(X(s, 0) - 1, Y(s, -1), 4, 1, R_.soil[3]).set(X(s, 0), Y(s, -1) - 1, R_.soil[4]);
    p.rect(X(s, 1), Y(s, -1) + 1, 3, 1, R_.soil[1]);
  }, R_.soil[0]);
  return s;
}

function spross() {
  // logisch R(sx, y+29, 1, 5) + Blätter P(sx-1, y+29), P(sx+1, y+30); Pivot = (sx, y+34)
  const s = teil(-2, -6, 5, 6, 0, 0);
  s.part((p) => p.rect(X(s, 0), Y(s, -5), 2, 10, R_.green[1]).set(X(s, 0), Y(s, -5), R_.green[2]), R_.green[0]);
  s.part((p) => {
    p.ellipse(X(s, -1), Y(s, -5), 2, 1.2, R_.green[2]).set(X(s, -2), Y(s, -6), R_.green[4]);
    p.ellipse(X(s, 1) + 2, Y(s, -4) + 1, 2, 1.2, R_.green[3]).set(X(s, 2) + 1, Y(s, -4), R_.green[4]);
  }, R_.green[0]);
  return s;
}

// ---------------------------------------------------------------- Reh
function rehBaum(saison) {
  const s = frame(36, 44, { t: 3 });
  stamm(s, 26, 6, 9, 38, { seed: 21, knoten: [[30, 20], [28, 31]] });
  s.part((p) => {                                                    // Wurzel
    p.rect(X(s, 24), Y(s, 42), 24, 4, STAMM[2]).rect(X(s, 24), Y(s, 42), 24, 1, STAMM[3]).rect(X(s, 24) + 2, Y(s, 43) + 1, 20, 1, STAMM[1]);
  }, STAMM[0]);
  krone(s, [[20, 0, 16, 8], [22, -3, 12, 4]], saison, { hell: [[23, 0, 5, 2]], dunkel: [[29, 5, 7, 3]], akz: [[25, 2, 1], [31, 4, 0], [27, -2, 2]], seed: 7 });
  // Busch vorn (laubD-Grund, laub oben)
  const lr = LAUB[saison];
  const busch = [lr[0], lr[0], lr[1], lr[2], lr[3]];
  s.part((p) => {
    p.rrect(X(s, 18), Y(s, 36), 36, 16, busch[2], 3);
    for (let cx = X(s, 18) + 4; cx < X(s, 36) - 2; cx += 6) p.circle(cx, Y(s, 36) + 2, 3, busch[2]);
    p.shadeShape(busch[2], busch, { depth: 1, highlight: 1 });
    p.rrect(X(s, 20), Y(s, 33), 28, 8, lr[2], 2);
    for (let cx = X(s, 20) + 3; cx < X(s, 34) - 2; cx += 5) p.circle(cx, Y(s, 33) + 1, 2.6, lr[2]);
    p.shadeShape(lr[2], lr, { depth: 1, highlight: 1 });
    p.rect(X(s, 23), Y(s, 34), 4, 1, lr[4]);
    for (let k = 0; k < 9; k++) {
      const bx = X(s, 19) + 3 + ((k * 13) % 30), by = Y(s, 38) + ((k * 7) % 10);
      if (p.get(bx, by) === busch[2]) p.set(bx, by, busch[3]).set(bx + 1, by - 1, busch[3]).set(bx + 2, by, busch[3]);
    }
    const ak = AKZENT[saison];
    p.rect(X(s, 29), Y(s, 35), 2, 2, ak[1]).rect(X(s, 23), Y(s, 40), 2, 2, ak[0]);
  }, lr[0]);
  if (saison === 'winter') schnee(s, busch, { tief: 2 });
  return s;
}

function reh({ ohr = 0, grasen = false } = {}) {
  // logisch relativ zu hx; by = y+26 -> Bereich (hx-2 … hx+20, by-14 … by+18), Pivot = (hx, by+18)
  const s = teil(-2, -14, 22, 32, 0, 18);
  const by = 0, hx = 0;
  // Beine (hinten zuerst)
  s.part((p) => {
    for (const lx of [5, 8, 12, 15]) {
      p.rect(X(s, hx + lx), Y(s, by + 7), 2, 22, REH[1]).rect(X(s, hx + lx), Y(s, by + 7), 1, 22, REH[2]);
      p.rect(X(s, hx + lx), Y(s, by + 17) + 1, 2, 1, REH[0]);
    }
  }, REH[0]);
  // Rumpf mit Tupfen
  s.part((p) => {
    p.rrect(X(s, hx + 3), Y(s, by), 30, 16, REH[2], 4);
    p.shadeShape(REH[2], REH, { depth: 2, highlight: 1 });
    p.rrect(X(s, hx + 5), Y(s, by + 5), 22, 4, REH[4], 1);
    for (const [sx, sy] of [[8, 2], [11, 3], [14, 2], [16, 1]]) p.rect(X(s, hx + sx), Y(s, by + sy), 2, 2, 'white').set(X(s, hx + sx) + 1, Y(s, by + sy) + 1, 'cream2');
    p.rect(X(s, hx + 17), Y(s, by), 2, 2, REH[4]).set(X(s, hx + 18), Y(s, by) + 1, 'white');   // Stummelschwanz
  }, REH[0]);
  // Hals und Kopf
  const hy = grasen ? by + 3 : by - 9;
  s.part((p) => {
    if (grasen) p.rect(X(s, hx + 3), Y(s, by + 1), 6, 8, REH[2]);
    else p.rect(X(s, hx + 3), Y(s, by - 5), 6, 13, REH[2]);
    p.rrect(X(s, hx), hy * 2 + s.oy, 14, 10, REH[2], 2);
    p.shadeShape(REH[2], REH, { depth: 1, highlight: 1 });
    p.rect(X(s, hx - 1), Y(s, hy + 2), 5, 4, REH[4]);                       // Schnauze
    p.rect(X(s, hx - 1), Y(s, hy + 2), 2, 2, 'ink').set(X(s, hx - 1), Y(s, hy + 2), R_.charcoal[4]);   // Nase
    p.eye(X(s, hx + 2), Y(s, hy + 1), { w: 2, h: 2 });
    p.set(X(s, hx + 1), Y(s, hy + 3) + 1, 'cheek');
  }, REH[0]);
  // Ohren
  s.part((p) => {
    p.rrect(X(s, hx + 6), Y(s, hy - 2), 4, 5, REH[1], 1);
    p.rrect(X(s, hx + 4), Y(s, hy - 3 + ohr), 4, 6, REH[2], 1);
    p.rect(X(s, hx + 4) + 1, Y(s, hy - 2 + ohr), 2, 3, 'cheek');
  }, REH[0]);
  return s;
}

// ---------------------------------------------------------------- Specht
function spechtBaum(saison) {
  const s = frame(14, 70, { l: 4, r: 4, t: 7 });
  stamm(s, 3, 4, 8, 66, { seed: 31, knoten: [[6, 14], [7, 50]] });
  s.part((p) => {                                                    // Spechtlöcher
    p.ellipse(X(s, 8) + 1, Y(s, 37) + 1, 1.2, 1.2, R_.soil[0]);
    p.ellipse(X(s, 7) + 1, Y(s, 39) + 1, 1.2, 1.2, R_.soil[0]);
  }, null);
  s.part((p) => p.rect(X(s, 11), Y(s, 22), 8, 2, STAMM[2]).rect(X(s, 11), Y(s, 22), 8, 1, STAMM[3]), STAMM[0]);
  s.part((p) => {
    p.rrect(X(s, 1), Y(s, 67), 24, 6, STAMM[2], 2);
    p.rect(X(s, 1) + 1, Y(s, 67), 22, 1, STAMM[3]).rect(X(s, 1) + 2, Y(s, 69) + 1, 20, 1, STAMM[1]);
  }, STAMM[0]);
  krone(s, [[-4, -4, 22, 10], [-1, -7, 16, 4]], saison, { hell: [[0, -3, 6, 2]], dunkel: [[8, 3, 9, 3]], akz: [[3, -1, 0], [12, 1, 1], [-2, 1, 2], [8, -5, 0]], seed: 13 });
  return s;
}

function specht({ pk = 0, schlaf = false } = {}) {
  // logisch: bx = x+11; Körper R(bx, y+34, 3, 7), Kopf R(bx-pk, y+31, 3, 3); Pivot = (x+11, y+44)
  const s = teil(8, 28, 8, 16, 11, 44);
  const bx = 11;
  s.part((p) => {
    p.rrect(X(s, bx), Y(s, 34), 6, 14, SPECHT[2], 2);
    p.rect(X(s, bx) + 4, Y(s, 35), 2, 10, SPECHT[1]);
    p.rect(X(s, bx) + 1, Y(s, 36), 2, 6, 'white').set(X(s, bx) + 1, Y(s, 36), 'cream2');      // Bauch
    p.rect(X(s, bx) + 3, Y(s, 35), 1, 2, 'white').set(X(s, bx) + 3, Y(s, 39), 'white');      // Flügelzeichnung
    p.rect(X(s, bx) + 2, Y(s, 41), 3, 4, SPECHT[1]).rect(X(s, bx) + 3, Y(s, 43), 2, 2, SPECHT[0]);  // Schwanz
    p.rect(X(s, bx) - 1, Y(s, 40), 2, 2, SPECHT[0]);                // Krallen am Stamm
  }, SPECHT[0]);
  s.part((p) => {
    const hx = X(s, bx - pk);
    p.rrect(hx, Y(s, 31), 6, 6, SPECHT[2], 2);
    p.rect(hx + 1, Y(s, 31), 3, 1, SPECHT[3]);
    p.rect(hx + 2, Y(s, 30), 4, 2, R_.red[2]).rect(hx + 4, Y(s, 31), 2, 2, R_.red[2]).set(hx + 2, Y(s, 30), R_.red[3]); // rote Kappe
    p.rect(hx, Y(s, 33), 3, 2, 'white');                              // Wange
    if (schlaf) p.rect(hx + 1, Y(s, 32) + 1, 2, 1, SPECHT[0]);
    else p.eye(hx + 1, Y(s, 32), { w: 2, h: 2 });
    p.rect(hx - 3, Y(s, 33), 3, 1, R_.steel[1]).set(hx - 2, Y(s, 33) + 1, R_.steel[1]);   // Schnabel
  }, SPECHT[0]);
  return s;
}

// ---------------------------------------------------------------- Eule
function eulenBaum(saison) {
  const s = frame(40, 84);
  stamm(s, 15, 32, 10, 52, { seed: 41, knoten: [[19, 60], [21, 70]] });
  s.part((p) => {                                                    // Äste und Wurzeln
    p.rect(X(s, 9), Y(s, 36), 12, 4, STAMM[2]).rect(X(s, 9), Y(s, 36), 12, 1, STAMM[3]);
    p.rect(X(s, 25), Y(s, 40), 14, 4, STAMM[2]).rect(X(s, 25), Y(s, 40), 14, 1, STAMM[3]).rect(X(s, 25), Y(s, 41) + 1, 14, 1, STAMM[1]);
    p.rrect(X(s, 10), Y(s, 80), 40, 8, STAMM[2], 2);
    p.rect(X(s, 10) + 1, Y(s, 80), 38, 1, STAMM[3]);
    p.rect(X(s, 8), Y(s, 82), 8, 4, STAMM[1]).rect(X(s, 28), Y(s, 82), 10, 4, STAMM[1]);
    p.rect(X(s, 8), Y(s, 82), 8, 1, STAMM[2]).rect(X(s, 28), Y(s, 82), 10, 1, STAMM[2]);
  }, STAMM[0]);
  s.part((p) => {                                                    // Baumhöhle
    p.rrect(X(s, 16), Y(s, 44), 16, 20, R_.walnut[1], 5);
    p.rrect(X(s, 17), Y(s, 45), 12, 18, R_.soil[0], 4);
    p.rect(X(s, 17) + 2, Y(s, 45) + 1, 8, 1, R_.walnut[0]);
    p.rect(X(s, 16) + 1, Y(s, 44) + 1, 1, 14, R_.walnut[2]);
  }, R_.walnut[0]);
  krone(s, [[4, 8, 32, 26], [8, 2, 24, 8], [0, 14, 40, 14]], saison,
    { hell: [[8, 4, 10, 3], [2, 15, 8, 4]], dunkel: [[26, 22, 12, 7], [8, 30, 24, 4]], akz: [[12, 10, 0], [30, 14, 1], [6, 24, 2], [20, 20, 0], [16, 6, 1], [34, 20, 2], [24, 26, 1]], seed: 17 });
  return s;
}

function eule(art, { flap = 0, look = 1 } = {}) {
  // Bereich logisch (x+13 … x+27, y+37 … y+55), Pivot = (x+20, y+54)
  const s = teil(13, 37, 14, 18, 20, 54);
  if (art === 'schlaf') {
    s.part((p) => {
      p.rrect(X(s, 17), Y(s, 47) - 1, 12, 15, EULE[2], 3);
      p.rect(X(s, 17) + 1, Y(s, 47) - 2, 2, 2, EULE[2]).rect(X(s, 22) + 1, Y(s, 47) - 2, 2, 2, EULE[2]);   // Federohren
      p.shadeShape(EULE[2], EULE, { depth: 1, highlight: 1 });
      p.rrect(X(s, 18), Y(s, 50), 8, 7, EULE[4], 2);
      p.set(X(s, 19), Y(s, 52), EULE[2]).set(X(s, 21) + 1, Y(s, 53), EULE[2]);
      // geschlossene Augen: kleine Bögen
      p.rect(X(s, 17) + 1, Y(s, 48) + 1, 3, 1, EULE[0]).set(X(s, 17), Y(s, 48), EULE[0]);
      p.rect(X(s, 21) + 1, Y(s, 48) + 1, 3, 1, EULE[0]).set(X(s, 22) + 2, Y(s, 48), EULE[0]);
      p.rect(X(s, 20) - 1, Y(s, 49), 2, 2, SCHNABEL[2]).set(X(s, 20) - 1, Y(s, 49), SCHNABEL[3]);
      p.set(X(s, 17) + 1, Y(s, 49) + 1, 'cheek').set(X(s, 22) + 2, Y(s, 49) + 1, 'cheek');
    }, EULE[0]);
    return s;
  }
  // Flügel (hinter dem Körper)
  s.part((p) => {
    p.rrect(X(s, 14), Y(s, 44 - flap), 5, 11, EULE[1], 2);
    p.rrect(X(s, 24) + 1, Y(s, 44 - flap), 5, 11, EULE[1], 2);
    p.rect(X(s, 14) + 1, Y(s, 44 - flap) + 2, 1, 6, EULE[2]);
  }, EULE[0]);
  s.part((p) => {
    p.rrect(X(s, 16), Y(s, 40), 16, 26, EULE[2], 4);
    p.rect(X(s, 16), Y(s, 39), 3, 3, EULE[2]).rect(X(s, 23) + 1, Y(s, 39), 3, 3, EULE[2]);    // Federohren
    p.shadeShape(EULE[2], EULE, { depth: 2, highlight: 1 });
    p.rrect(X(s, 18), Y(s, 45), 8, 12, EULE[4], 2);
    for (const [fx, fy] of [[19, 47], [20, 49], [18, 49], [19, 51]]) p.set(X(s, fx) + 1, Y(s, fy), EULE[2]).set(X(s, fx) + 2, Y(s, fy) + 1, EULE[2]);
    // Gesichtsschleier
    p.ellipse(X(s, 18), Y(s, 42) - 1, 3, 3, EULE[3]).ellipse(X(s, 22), Y(s, 42) - 1, 3, 3, EULE[3]);
    // Augen
    const auge = (ax, offen) => {
      if (offen) {
        p.rect(X(s, ax), Y(s, 41) - 1, 4, 4, 'white');
        p.rect(X(s, ax) + look * 2 - (look ? 1 : 0), Y(s, 41), 2, 2, 'eye').set(X(s, ax) + look * 2 - (look ? 1 : 0), Y(s, 41), 'eyeHi');
      } else p.rect(X(s, ax), Y(s, 42), 4, 1, EULE[0]).set(X(s, ax) + 3, Y(s, 42) - 1, EULE[0]);
    };
    auge(17, art !== 'blinzeln');
    auge(21, true);
    p.rect(X(s, 20) - 1, Y(s, 43), 2, 3, SCHNABEL[2]).set(X(s, 20) - 1, Y(s, 43), SCHNABEL[3]);
  }, EULE[0]);
  s.part((p) => {
    p.rect(X(s, 18), Y(s, 53), 3, 2, SCHNABEL[1]).rect(X(s, 21), Y(s, 53), 3, 2, SCHNABEL[1]);
  }, null);
  return s;
}

// ---------------------------------------------------------------- Partikel und Symbol
const PFARBEN = { gruen: R_.green, hell: R_.grass, orange: R_.orange, rot: R_.red, gelb: R_.yellow, braun: R_.wood, grau: R_.birch };
function pBlatt(ramp, k) {
  const s = new Sprite(6, 5);
  if (k === 0) s.rect(0, 2, 4, 2, ramp[2]).rect(1, 1, 3, 1, ramp[2]).set(1, 1, ramp[3]).set(3, 3, ramp[1]).set(4, 1, ramp[1]);
  else s.rect(1, 2, 4, 2, ramp[2]).rect(2, 1, 3, 1, ramp[2]).set(2, 1, ramp[3]).set(1, 3, ramp[1]).set(0, 1, ramp[1]);
  s.pv = { x: 0, y: 2 };
  return s;
}
function pSpan() { const s = new Sprite(5, 3); s.rect(0, 0, 4, 2, R_.birch[3]).rect(1, 2, 4, 1, R_.wood[2]).set(0, 0, R_.birch[4]); s.pv = { x: 0, y: 0 }; return s; }
function pTropfen() { const s = new Sprite(3, 5); s.rect(0, 1, 3, 3, R_.glass[2]).set(1, 0, R_.glass[2]).set(1, 4, R_.glass[1]).set(0, 1, 'white').set(2, 3, R_.glass[1]); s.pv = { x: 0, y: 0 }; return s; }
function pKorn() { const s = new Sprite(2, 2); s.rect(0, 0, 2, 2, R_.sand[1]).set(0, 0, R_.sand[3]); s.pv = { x: 0, y: 0 }; return s; }
function pNuss() {
  const s = new Sprite(5, 6);
  s.ellipse(2, 3.5, 2, 2, R_.walnut[2]).set(1, 3, R_.walnut[3]).set(3, 5, R_.walnut[1]);
  s.rect(1, 0, 3, 2, R_.walnut[1]).set(2, 0, R_.walnut[0]);
  s.pv = { x: 0, y: 2 };
  return s;
}
function ortSymbol() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.poly([[7, 0], [11, 5], [9, 5], [12.5, 10], [1.5, 10], [5, 5], [3, 5]], R_.leaf[2]);
    p.rect(6, 1, 1, 1, R_.leaf[4]).rect(5, 2, 2, 1, R_.leaf[3]).rect(4, 6, 3, 1, R_.leaf[3]).rect(3, 7, 2, 1, R_.leaf[3]);
    p.rect(8, 7, 3, 3, R_.leaf[1]).rect(8, 3, 1, 2, R_.leaf[1]);
  }, R_.leaf[0]);
  s.part((p) => p.rect(6, 10, 2, 3, R_.walnut[2]).set(6, 10, R_.walnut[3]), R_.walnut[0]);
  s.part((p) => p.rect(2, 13, 10, 1, R_.grass[2]).set(4, 12, R_.grass[3]).set(10, 12, R_.grass[3]), null);
  return s;
}

// ---------------------------------------------------------------- Blatt bauen
const sheet = new SheetBuilder('wald');
const groups = {};
function add(group, name, s, opts = {}) {
  // sheet.mjs (hd/basis) lässt in Frame-Namen keinen Doppelpunkt zu, plan/04 §2.3 verlangt aber die Typ-ID
  // samt Präfix ('wald:bach'). Darum unter Ersatznamen prüfen lassen und danach den echten Namen setzen.
  sheet.add(name.replace(/:/g, '--'), s, { ...opts, pivot: opts.pivot || s.pv || null });
  sheet.items[sheet.items.length - 1].name = name;
  (groups[group] = groups[group] || []).push(s);
}

// Bach
for (let n = 0; n < 4; n++) add('dinge', `wald:bach.fliesst.${n}`, bach(n, false), { tag: 'wald:bach.fliesst', duration: 150 });
add('dinge', 'wald:bach.winter', bach(0, true));
add('teile', 'wald:bach.boot', boot());
// Baumstamm
add('dinge', 'wald:baumstamm', baumstamm('sommer'));
add('dinge', 'wald:baumstamm.herbst', baumstamm('herbst'));
add('dinge', 'wald:baumstamm.winter', baumstamm('winter'));
for (let k = 0; k < 2; k++) add('teile', `wald:baumstamm.kaefer.${k}`, kaefer(k), { tag: 'wald:baumstamm.kaefer', duration: 120 });
// Waldsofa
for (const w of [false, true]) for (let d = 0; d < 4; d++) add('dinge', `wald:waldsofa.deko${d}${w ? '.winter' : ''}`, waldsofa(d, w), { logical: null });
// Vogelhaus
for (const w of [false, true]) {
  add('dinge', `wald:vogelhaus${w ? '.winter' : ''}`, vogelhaus(false, w));
  for (let k = 0; k < 2; k++) add('dinge', `wald:vogelhaus.futter${w ? '.winter' : ''}.${k}`, vogelhaus(true, w, k), { tag: `wald:vogelhaus.futter${w ? '.winter' : ''}`, duration: 400 });
}
for (let k = 0; k < 2; k++) add('teile', `wald:vogelhaus.meise.${k}`, meise(k), { tag: 'wald:vogelhaus.meise', duration: 125 });
// Laubhaufen
for (const sz of SAISONS) { add('dinge', `wald:laubhaufen.${sz}`, laubhaufen(sz, false)); add('dinge', `wald:laubhaufen.${sz}.zapfen`, laubhaufen(sz, true)); }
// Laterne
add('dinge', 'wald:laterne.aus', laterne('aus'));
add('dinge', 'wald:laterne.aus.nacht', laterne('nacht'));
add('dinge', 'wald:laterne.an', laterne('an'));
add('teile', 'wald:laterne.an.glanz', laterne('an', true));
// Schilder
add('dinge', 'wald:wegweiser', schild('wald'), { logical: [12, 28] });
add('dinge', 'wald:heimweg', schild('heim'), { logical: [12, 28] });
// Sammelkorb
add('dinge', 'wald:sammelkorb', sammelkorb(0, 0, 0), { logical: [14, 9] });
for (const z of [0, 1]) for (const b of [0, 1, 2]) for (const st of [0, 1]) {
  if (!z && !b && !st) continue;
  add('dinge', `wald:sammelkorb.z${z}b${b}s${st}`, sammelkorb(z, b, st), { logical: [14, 9] });
}
// Bastelei, Fundstücke, Hand-Dinge
['igel', 'kranz', 'maennchen'].forEach((n, i) => add('dinge', `wald:bastelei.${n}`, bastelei(i)));
for (const f of ['zapfen', 'blatt', 'herbstblatt', 'stock']) add('dinge', `wald:${f}`, fund(f), { logical: [10, 8] });
for (const f of ['zapfen', 'blatt', 'herbstblatt', 'stock']) add('teile', `item.wald:${f}`, item(f));
// Igel
add('tiere', 'wald:igel', igel());
add('tiere', 'wald:igel.links', igel().flipX(), { pivot: { x: 2, y: 16 } });
for (let k = 0; k < 2; k++) add('tiere', `wald:igel.lauf.${k}`, igel({ lauf: true, k }), { tag: 'wald:igel.lauf', duration: 160 });
for (let k = 0; k < 2; k++) add('tiere', `wald:igel.lauf.links.${k}`, igel({ lauf: true, k }).flipX(), { tag: 'wald:igel.lauf.links', duration: 160, pivot: { x: 2, y: 16 } });
add('tiere', 'wald:igel.kugel', igel({ kugel: true }));
add('tiere', 'wald:igel.winter', igel({ winter: true }));
// Eichhörnchen
for (const sz of SAISONS) add('baeume', `wald:eichhoernchen.${sz}`, eichhoernchenBaum(sz));
add('tiere', 'wald:eichhoernchen.tier', hoernchen(0, false));
for (let k = 0; k < 2; k++) add('tiere', `wald:eichhoernchen.tier.lauf.${k}`, hoernchen(k, false), { tag: 'wald:eichhoernchen.tier.lauf', duration: 125 });
for (let k = 0; k < 2; k++) add('tiere', `wald:eichhoernchen.tier.nuss.${k}`, hoernchen(k, true), { tag: 'wald:eichhoernchen.tier.nuss', duration: 125 });
add('teile', 'wald:eichhoernchen.nuss', nusshaufen());
add('teile', 'wald:eichhoernchen.spross', spross());
// Reh
for (const sz of SAISONS) add('baeume', `wald:reh.${sz}`, rehBaum(sz));
add('tiere', 'wald:reh.tier', reh());
add('tiere', 'wald:reh.tier.ohr', reh({ ohr: 1 }));
add('tiere', 'wald:reh.tier.grasen', reh({ grasen: true }));
// Specht
for (const sz of SAISONS) add('baeume', `wald:spechtbaum.${sz}`, spechtBaum(sz));
add('tiere', 'wald:spechtbaum.vogel', specht());
add('tiere', 'wald:spechtbaum.vogel.schlaf', specht({ schlaf: true }));
for (let k = 0; k < 2; k++) add('tiere', `wald:spechtbaum.vogel.klopf.${k}`, specht({ pk: k }), { tag: 'wald:spechtbaum.vogel.klopf', duration: 125 });
// Eule
for (const sz of SAISONS) add('baeume', `wald:eulenbaum.${sz}`, eulenBaum(sz));
add('tiere', 'wald:eulenbaum.eule.schlaf', eule('schlaf'));
add('tiere', 'wald:eulenbaum.eule.blinzeln', eule('blinzeln'));
add('tiere', 'wald:eulenbaum.eule.wach', eule('wach'));
[[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([flap, look], n) => add('tiere', `wald:eulenbaum.eule.ruf.${n}`, eule('wach', { flap, look }), { tag: 'wald:eulenbaum.eule.ruf', duration: 250 }));
// Partikel, Symbol
for (const [n, r] of Object.entries(PFARBEN)) for (let k = 0; k < 2; k++) add('teile', `p.wald:blatt.${n}.${k}`, pBlatt(r, k), { tag: `p.wald:blatt.${n}`, duration: 170 });
add('teile', 'p.wald:span', pSpan());
add('teile', 'p.wald:tropfen', pTropfen());
add('teile', 'p.wald:korn', pKorn());
add('teile', 'p.wald:nuss', pNuss());
add('teile', 'ui.ort.wald', ortSymbol());

const res = sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  for (const [g, list] of Object.entries(groups)) {
    const cols = g === 'baeume' ? 4 : g === 'dinge' ? 6 : 8;
    console.log(contactSheet(join(dir, `wald-${g}.png`), list, { scale: g === 'baeume' ? 2 : 3, cols: cols * 2, night: true }));
  }
}
export default res;
