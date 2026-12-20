// Kern-Grafik Figuren (plan/04 §6): alle Teil-Frames der Figuren in HD (2×), gezeichnet mit tools/pixel.
// Start: node src/core-art/art-src/figuren.mjs [--vorschau]   → ../art/figuren.png + figuren.json
// --vorschau schreibt zusätzlich Prüfbögen nach %TEMP%/puppenstube-pixel/ (fertig zusammengesetzte,
// umgefärbte Figuren: jede Stufe × jeder Ausdruck, Kleider, Arme, Frisuren). Nie nach art/.
//
// Frames (Namen nach §2.3/§6.2, alle mit Pivot = Bezugspunkt aus dem Rahmen F, Frames auf Inhalt beschnitten):
//   fig.schatten.<b>                 Bodenschatten, Pivot = Fußpunkt (F.x, F.y)
//   fig.bein.<len>.<stoff>           ein Bein (rechts gezeichnet, links gespiegelt), len 1–8, stoff hose|haut|stiefel,
//                                    Pivot = Mitte oben (Hüftpunkt: linkes Bein F.bx + 2, rechtes F.bx + F.bw − 2; F.legTop)
//   fig.bein.sitz.<len>.<stoff>      sitzendes Bein von vorn (Knie oben, Unterschenkel hängt, Schuhspitze), len 2–10,
//                                    Pivot wie fig.bein (41-figuren.js: hängt vor dem Sitz bzw. kurz am Boden)
//   fig.rumpf.<b>.<stil>             Rumpf, stil shirt|overall|dress|stripes|pyjama|swim|rain|winter, Pivot = (F.bx, F.bodyTop)
//   fig.arm.<b>.<0-3>.<l|r>[.vorn]   Arme (0 unten, 1 hoch, 2 tragen, 3 zur Seite), Pivot = (F.bx, F.bodyTop)
//   fig.arm.<b>.<stil>.<0-3>.<l|r>[.vorn]  Ärmel eines Stils, der abweicht (swim: Haut, winter: Fäustlinge)
//   fig.kopf.<k>                     Kopf (Haut, Ohren), Pivot = Mitte oben der Hautfläche (hx + hw/2, hy)
//   fig.gesicht.<k>.<ausdruck>       neutral|happy|sad|sleep|wow|open, nach rechts schauend, Pivot wie Kopf
//   fig.bart.<k>                     Vollbart (mit Loch für den Mund), Pivot wie Kopf
//   fig.bart.<k>.<stil>              weitere Bärte kurz|schnurr|kinn|koteletten (BEARDS, bartName), Pivot wie Kopf
//   fig.haar.<k>.<stil>.vorn|hinten  short|long|pigtails (hinten nur, wo es einen Teil hinter dem Kopf gibt)
//   fig.wimpern.<k>.<gesicht>        Wimpern (plan/08 §2) zu jedem Gesichts-Frame fig.gesicht.<k>.<gesicht> aus diesem Blatt
//                                    und aus den Pack-Blättern (':' im Namen wird '.'), gleicher Pivot wie das Gesicht.
//                                    41-figuren.js zeichnet sie direkt nach dem Gesicht für look.geschlecht 'w' (nicht Baby).
//                                    Neues Pack-Gesicht → diesen Generator neu laufen lassen (ein Test prüft das).
// Klassen: Kopf k8 (8×7), k9 (9×8), k10 (10×9); Rumpf b6x3, b6x4, b7x5, b8x7, b8x8 (§6.1).
//
// Schlüsselrampen (KEY, §3.3): Haut, Haare, Kleid (cloth1), Hose (cloth2), Wange, Augen, Mund. Nur dieses Blatt
// benutzt sie; 41-figuren.js färbt sie je Figur um (gleiche Werte dort als PS.Art.FIG_KEY, ein Test vergleicht).
import { Sprite, RAMPS, PAL, makeRamp, resolve, contactSheet, KEY as LIB_KEY } from '../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir, readSheet } from '../../../tools/pixel/sheet.mjs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

// ---------------------------------------------------------------- Schlüssel

// Die Werte stehen seit hd-kern in tools/pixel/lib.mjs (KEY); hier nur durchgereicht, damit ältere Generatoren
// mit import { KEY } from '…/core-art/art-src/figuren.mjs' weiterlaufen.
export const KEY = LIB_KEY;
const S = KEY.skin, Hh = KEY.hair, C1 = KEY.cloth1, C2 = KEY.cloth2;
const SHOE = RAMPS.walnut;                  // Schuhe (fest)
const SOCK = RAMPS.cream;
const EYE_HI = 'eyeHi';
const TONGUE = 'coral3';

// Klassen (logische Maße aus PS.R.stages; 03-kern-inhalt.js)
export const HEADS = { k8: [8, 7], k9: [9, 8], k10: [10, 9] };
export const BODIES = { b6x3: [6, 3, 0], b6x4: [6, 4, 0], b7x5: [7, 5, 0], b8x7: [8, 7, 3], b8x8: [8, 8, 3] };  // bw, bh, pantsH
export const STYLES = ['shirt', 'overall', 'dress', 'stripes', 'pyjama', 'swim', 'rain', 'winter'];
export const FACES = ['neutral', 'happy', 'sad', 'sleep', 'wow', 'open'];
export const HAIRS = ['short', 'long', 'pigtails'];
export const HAIR_BACK = ['long', 'pigtails'];
export const STYLE_ARMS = { swim: 'haut', winter: 'faeustling' };   // Stile mit eigenen Ärmeln
export const LEG_LEN = [1, 2, 3, 4, 5, 6, 7, 8];
export const LEG_STOFF = ['hose', 'haut', 'stiefel'];
export const SIT_LEN = [2, 3, 4, 5, 6, 7, 8, 9, 10];

// ---------------------------------------------------------------- Hilfen

/** Frame auf Inhalt beschneiden; Pivot (Bezugspunkt auf der Leinwand) mitführen. */
function tight(s, px, py) {
  const b = s.bounds();
  if (b.w <= 0) throw new Error('leerer Frame');
  return { sprite: s.crop(b.x0, b.y0, b.w, b.h), pivot: { x: px - b.x0, y: py - b.y0 } };
}

/** Umriss eines Teils, aber innerhalb der Fläche inside(x, y) im Ton inner statt outer (weiche Innenkante). */
function softOutline(p, outer, inner, inside) {
  const add = [];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    if (p.get(x, y) !== null) continue;
    if (p.get(x + 1, y) === null && p.get(x - 1, y) === null && p.get(x, y + 1) === null && p.get(x, y - 1) === null) continue;
    add.push([x, y, inside(x, y) ? inner : outer]);
  }
  for (const [x, y, c] of add) p.set(x, y, c);
  return p;
}

// ---------------------------------------------------------------- Kopf

const HO = 10;                                // Rand der Kopf-Leinwand (Haare, Ohren, Zöpfe ragen hinaus)
function headCanvas(k) {
  const [hw, hh] = HEADS[k];
  return { s: new Sprite(2 * hw + 2 * HO, 2 * hh + 2 * HO + 6), W: 2 * hw, H: 2 * hh, o: HO };
}
const headPivot = (c) => [c.o + c.W / 2, c.o];

function kopf(k) {
  const c = headCanvas(k), { s, W, H, o } = c;
  const ey = Math.round(H * 0.42);
  s.part((p) => {
    p.rrect(o - 2, o + ey, 4, 6, S[2], 1).rrect(o + W - 2, o + ey, 4, 6, S[2], 1);    // Ohren
    p.rrect(o, o, W, H, S[2], k === 'k8' ? 4 : 3);
    p.shadeShape(S[2], S, { depth: 1, highlight: 1 });
    p.rect(o + 2, o + H - 2, W - 4, 1, S[1]);                                         // Kinn-Schatten
    p.set(o - 1, o + ey + 2, S[1]).set(o - 1, o + ey + 3, S[1]);                        // Ohr innen
    p.set(o + W, o + ey + 2, S[1]).set(o + W, o + ey + 3, S[1]);
  }, S);
  return tight(s, ...headPivot(c));
}

// Gesicht: Geometrie je Klasse, nach rechts schauend (Augen +1 HD-px)
function faceGeo(k) {
  const W = 2 * HEADS[k][0];
  if (k === 'k8') return { W, e1: 4, e2: 11, ey: 6, ew: 2, eh: 2, hi: false, cy: 9, c1: 1, c2: 13, mx: 9, my: 10, small: true };
  if (k === 'k9') return { W, e1: 5, e2: 12, ey: 6, ew: 2, eh: 3, hi: true, cy: 10, c1: 2, c2: 14, mx: 10, my: 11, small: false };
  return { W, e1: 6, e2: 13, ey: 7, ew: 2, eh: 3, hi: true, cy: 11, c1: 3, c2: 15, mx: 11, my: 12, small: false };
}

function gesicht(k, name) {
  const c = headCanvas(k), { s, o } = c, f = faceGeo(k);
  const X = (x) => o + x, Y = (y) => o + y;
  const eyes = (kind) => {
    for (const ex of [f.e1, f.e2]) {
      if (kind === 'open') {
        s.rect(X(ex), Y(f.ey), f.ew, f.eh, KEY.eye);
        if (f.hi) s.set(X(ex), Y(f.ey), EYE_HI);
      } else if (kind === 'big') {
        s.rrect(X(ex - 1), Y(f.ey - 1), f.ew + 2, f.eh + 1, KEY.eye, 1);
        s.set(X(ex), Y(f.ey), EYE_HI).set(X(ex + f.ew), Y(f.ey + f.eh - 1), EYE_HI);
      } else if (kind === 'happy') {                         // ^ geschlossen-fröhlich
        const b = Y(f.ey + f.eh - 1);
        s.set(X(ex - 1), b, KEY.eye).rect(X(ex), b - 1, f.ew, 1, KEY.eye).set(X(ex + f.ew), b, KEY.eye);
      } else if (kind === 'closed') {                        // ∪ schlafend
        const b = Y(f.ey + f.eh - 1);
        s.set(X(ex - 1), b - 1, KEY.eye).rect(X(ex), b, f.ew, 1, KEY.eye).set(X(ex + f.ew), b - 1, KEY.eye);
      }
    }
  };
  const cheeks = (wide) => {
    for (const cx of [f.c1, f.c2]) {
      s.rect(X(cx), Y(f.cy), wide ? 3 : 2, 1, KEY.cheek[0]);
      s.set(X(cx + (cx === f.c1 ? 1 : 0)), Y(f.cy + 1), KEY.cheek[1]);
    }
  };
  const nose = () => { if (!f.small) s.set(X(f.mx), Y(f.my - 2), S[1]); };
  const m = (x, y) => s.set(X(f.mx + x), Y(f.my + y), KEY.mouth);
  const mouths = {
    line() { for (let i = -1; i <= 1; i++) m(i, 0); if (!f.small) m(2, -1); },
    smile() { m(-2, -1); m(2, -1); for (let i = -1; i <= 1; i++) m(i, 0); if (f.small) { s.set(X(f.mx - 2), Y(f.my - 1), null); s.set(X(f.mx + 2), Y(f.my - 1), null); m(-1, -1); m(1, -1); } },
    grin() {
      if (f.small) { m(-1, -1); m(1, -1); m(0, 0); m(-1, 0); m(1, 0); return; }
      m(-2, -1); m(2, -1); for (let i = -1; i <= 1; i++) m(i, 0);
      for (let i = -1; i <= 1; i++) m(i, -1);
      s.set(X(f.mx), Y(f.my), TONGUE);
    },
    sad() { if (f.small) { m(-1, 0); m(0, -1); m(1, 0); return; } m(-2, 0); m(2, 0); for (let i = -1; i <= 1; i++) m(i, -1); },
    open() {
      if (f.small) { m(0, -1); m(-1, 0); m(1, 0); m(0, 1); return; }
      for (let i = -1; i <= 1; i++) { m(i, -1); m(i, 0); }
      m(0, 1); s.set(X(f.mx), Y(f.my), TONGUE);
    },
    oh() {
      if (f.small) { m(0, -1); m(-1, 0); m(1, 0); m(0, 1); return; }
      m(0, -1); m(1, -1); m(-1, 0); m(2, 0); m(-1, 1); m(2, 1); m(0, 2); m(1, 2);
      s.rect(X(f.mx), Y(f.my), 2, 2, TONGUE);
    },
  };
  const spec = {
    neutral: ['open', 'smile', false], happy: ['happy', 'grin', true], sad: ['open', 'sad', false],
    sleep: ['closed', 'smile', false], wow: ['big', 'oh', true], open: ['open', 'open', false],
  }[name];
  eyes(spec[0]);
  cheeks(spec[2]);
  nose();
  mouths[spec[1]]();
  if (name === 'sad') for (const ex of [f.e1, f.e2]) s.set(X(ex + (ex === f.e1 ? 0 : f.ew - 1)), Y(f.ey - 2), S[1]);  // sanfte Brauen
  return tight(s, ...headPivot(c));
}

function bart(k) {
  const c = headCanvas(k), { s, W, H, o } = c, f = faceGeo(k);
  const sb = o + Math.round(H * 0.42);
  s.part((p) => {
    p.rect(o, sb, 2, o + H - sb, Hh[2]).rect(o + W - 2, sb, 2, o + H - sb, Hh[2]);   // Koteletten
    p.rrect(o + 1, o + f.my + 1, W - 2, H - f.my + 1, Hh[2], 3);                   // Kinnbart bis unter das Kinn
    p.rect(o + f.mx - 4, o + f.my - 1, 2, 3, Hh[2]).rect(o + f.mx + 3, o + f.my - 1, 2, 3, Hh[2]);   // um den Mund
    p.shadeShape(Hh[2], Hh, { depth: 1, highlight: 0 });
    for (let x = o + 3; x < o + W - 3; x += 3) p.set(x, o + H, Hh[1]).set(x + 1, o + H - 2, Hh[3]);
  }, null);
  softOutline(s, Hh[0], Hh[1], (x, y) => x >= o && x < o + W && y >= o && y < o + H);
  return tight(s, ...headPivot(c));
}

// ---------------------------------------------------------------- Bart-Stile (Eltern 19.12.2026)

// „Bei den Männergesichtern gibt es nur Vollbart“: look.beard false | 'voll' | 'kurz' | 'schnurr' | 'kinn' | 'koteletten'
// (PS.Art.BEARDS in 41-figuren.js, gleiche Reihenfolge). 'voll' ist bart(k) oben (Frame fig.bart.<k>), die anderen
// fig.bart.<k>.<stil>. Alle nur in KEY.hair: die Farbe folgt der Haarfarbe (grau bei grauem Haar). Nach rechts
// schauend wie die Gesichter, 41-figuren.js spiegelt sie mit dem Gesicht. Mund, Nase und Augen bleiben frei: kein
// Umriss innen am Gesicht (er läge an Augen oder Mund), nur außerhalb des Kopfes (unter dem Kinn).
export const BEARDS = ['voll', 'kurz', 'schnurr', 'kinn', 'koteletten'];
export const bartName = (k, stil) => (stil === 'voll' ? `fig.bart.${k}` : `fig.bart.${k}.${stil}`);
function bartStil(k, stil) {
  const c = headCanvas(k), { s, W, H, o } = c, f = faceGeo(k);
  const kopfMaske = new Sprite(W, H).rrect(0, 0, W, H, '#000000', k === 'k8' ? 4 : 3);
  const imKopf = (x, y) => kopfMaske.get(x, y) !== null;
  const P = (x, y, col) => s.set(o + x, o + y, col);
  const sb = Math.round(H * 0.42);                                     // Ohrenhöhe (wie kopf)
  const mund = (x, y) => Math.abs(x - f.mx - 0.5) <= 2.5 && y >= f.my - 1 && y <= f.my + 2;
  if (stil === 'kurz') {
    // Stoppeln: lockere Tupfen (jedes zweite Pixel, oben jedes vierte) auf Kiefer, Kinn und Oberlippe, Kinnkante dichter
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!imKopf(x, y) || mund(x, y)) continue;
      const seite = (x < 2 || x >= W - 2) && y >= sb, kiefer = y >= f.my + 1, rand = y === f.my + 1 || (seite && y < f.my);
      const lippe = y === f.my - 2 && Math.abs(x - f.mx) <= 2 && x !== f.mx;
      const kinn = !imKopf(x, y + 1) && x > 1 && x < W - 2;
      if (kinn) P(x, y, x % 2 ? Hh[1] : Hh[2]);
      else if (lippe && x % 2 === 0) P(x, y, Hh[2]);
      else if ((seite || kiefer) && (x + y) % 2 === 0 && (!rand || x % 4 === y % 4)) P(x, y, Hh[1]);
    }
  } else if (stil === 'schnurr') {
    // Schnurrbart: unter der Nase, über dem Mund, Spitzen hängen neben dem Mund
    const a = f.small ? 2 : 3;
    for (let x = f.mx - a + 1; x <= f.mx + a - 2; x++) P(x, f.my - 2, Hh[3]);
    for (let x = f.mx - a; x <= f.mx + a; x++) P(x, f.my - 1, x === f.mx - a || x === f.mx + a ? Hh[1] : Hh[2]);
    P(f.mx - a, f.my - 2, Hh[2]); P(f.mx + a - 1, f.my - 2, Hh[2]);
    P(f.mx - a - 1, f.my, Hh[1]); P(f.mx + a + 1, f.my, Hh[1]);
    P(f.mx - a, f.my, Hh[0]); P(f.mx + a, f.my, Hh[0]);
    if (!f.small) { P(f.mx - a - 1, f.my - 1, Hh[2]); P(f.mx + a + 1, f.my - 1, Hh[2]); }
  } else if (stil === 'kinn') {
    // Kinnbart: ab der Unterlippe bis ein Stück unter das Kinn, unten spitz (Umriss nur unter dem Kinn)
    const y0 = f.my + 2, m = f.mx + 0.5, b = f.small ? 1.5 : 2.5;
    const rows = [[y0, 1]];
    for (let y = y0 + 1; y < H; y++) rows.push([y, b]);
    rows.push([H, b - 1], [H + 1, b - 2]);
    s.part((p) => {
      for (const [y, r] of rows) for (let x = Math.ceil(m - r); x <= Math.floor(m + r - 1); x++) p.set(o + x, o + y, Hh[2]);
      p.shadeShape(Hh[2], Hh, { depth: 1, highlight: 1 });
      for (let y = y0 + 1; y < H; y += 2) p.set(o + Math.ceil(m), o + y, Hh[1]);
    }, null);
    for (const [y, r] of rows) {
      if (y < H - 1) continue;
      P(Math.ceil(m - r) - 1, y, Hh[0]); P(Math.floor(m + r - 1) + 1, y, Hh[0]);
    }
    for (let x = Math.ceil(m - b + 2); x <= Math.floor(m + b - 3); x++) P(x, H + 2, Hh[0]);
  } else if (stil === 'koteletten') {
    // Koteletten (Backenbart): schmal am Haaransatz, unter den Wangen breit bis an den Kiefer, das Kinn bleibt frei
    const breit = f.cy + 2, ende = H - (f.small ? 2 : 3), w = f.small ? 2 : 3;
    s.part((p) => {
      for (const right of [false, true]) {
        for (let y = sb - 3; y <= ende; y++) {
          const n = y < sb ? 2 : y < breit ? w : y < ende ? w + 2 : w + 1;
          for (let i = y === ende ? 1 : 0; i < n; i++) if (imKopf(i, y)) p.set(o + (right ? W - 1 - i : i), o + y, Hh[2]);
        }
      }
      p.shadeShape(Hh[2], Hh, { depth: 1, highlight: 1 });
    }, null);
  } else throw new Error('Bart-Stil unbekannt: ' + stil);
  return tight(s, ...headPivot(c));
}

// ---------------------------------------------------------------- Wimpern (plan/08 §2)

// Wimpern werden aus dem fertigen Gesichts-Frame abgeleitet (Kern und Packs, jede Augenform): Augen sind die dunklen
// Pixel und Glanzpunkte oberhalb der Mundzone (EYE_ZONE, Kopf-y in HD-px), getrennt an der größten Spaltenlücke in
// linkes und rechtes Auge. Je Auge ein kleiner Schwung aus zwei Pixeln an der äußeren oberen Ecke, schräg nach außen
// und oben: offen (Punkt, groß): an der oberen Außenecke; geschlossen ∪ (Schlafen): verlängert den Bogen nach oben
// (Wimpernbogen); froh ^ (Außenende tief): eine Zeile über dem Außenende. Nur auf freie Pixel des Gesichts.
// Farbe wie die Augen (KEY.eye, im Spiel je Hautton umgefärbt; Pack-Gesichter in ink bleiben ink).
export const EYE_ZONE = { k8: 10, k9: 12, k10: 12 };
const EYE_COLS = new Set(['eye', 'ink', 'inkSoft', 'eyeHi', 'cream4'].map(resolve).concat([KEY.eye]));
const LASH_PAD = 4;
const LASH = [[1, 0], [2, -1]];                    // (außen, oben) ab der oberen Außenecke des Auges

/** Augen eines Gesichts: [links, rechts] als Pixellisten [[x, y, farbe]] in Frame-Koordinaten, oder null. */
export function eyesOf(face, k) {
  const { sprite: f, pivot } = face, px = [];
  for (let j = 0; j < f.h; j++) for (let i = 0; i < f.w; i++) {
    const c = f.get(i, j);
    if (c && EYE_COLS.has(c) && j - pivot.y < EYE_ZONE[k] && j - pivot.y >= 1) px.push([i, j, c]);
  }
  if (!px.length) return null;
  const cols = [...new Set(px.map((p) => p[0]))].sort((a, b) => a - b);
  let cut = -1, gap = 1;
  for (let n = 1; n < cols.length; n++) if (cols[n] - cols[n - 1] > gap) { gap = cols[n] - cols[n - 1]; cut = cols[n]; }
  if (cut < 0) cut = Math.ceil((cols[0] + cols[cols.length - 1] + 1) / 2);   // Augen berühren sich (k8 pusten): Mitte
  if (cut <= cols[0]) return null;
  return [px.filter((p) => p[0] < cut), px.filter((p) => p[0] >= cut)];
}

/** Wimpern-Frame zu einem Gesichts-Frame ({ sprite, pivot }), gleicher Bezugspunkt; null ohne erkennbare Augen. */
export function wimpern(face, k) {
  const eyes = eyesOf(face, k);
  if (!eyes) return null;
  const f = face.sprite, O = LASH_PAD;
  const out = new Sprite(f.w + 2 * O, f.h + 2 * O);
  eyes.forEach((g, gi) => {
    const s = gi === 0 ? -1 : 1;
    const xs = g.map((p) => p[0]), ys = g.map((p) => p[1]);
    const xo = s < 0 ? Math.min(...xs) : Math.max(...xs), y0 = Math.min(...ys);
    const yo = Math.min(...g.filter((p) => p[0] === xo).map((p) => p[1]));
    const ink = g.some((p) => p[2] === KEY.eye) ? KEY.eye : resolve('ink');
    const put = (x, y) => { if (f.get(x, y) === null) out.set(x + O, y + O, ink); };
    // Schwung: ein Pixel neben der Ecke, einer schräg nach außen oben (QA g1: flachere Formen lasen sich wie Lidstrich
    // oder schräge Brauen; drei Pixel mit senkrechtem Stück wirkten bei Erwachsenen streng, größer als die Augen)
    const ya = yo === y0 ? y0 : yo - 1;
    for (const [dx, dy] of LASH) put(xo + dx * s, ya + dy);
  });
  if (out.bounds().w <= 0) return null;
  return tight(out, face.pivot.x + O, face.pivot.y + O);
}

/** Gesichts-Frames der Pack-Blätter (art/*.json unter src/packs): Map name → { sprite, pivot }. */
export function packFaces(root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'packs')) {
  const out = new Map();
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== 'art-src') walk(p); continue; }
      if (!e.name.endsWith('.json') || !/[\\/]art[\\/][^\\/]+$/.test(p)) continue;
      if (!readFileSync(p, 'utf8').includes('"fig.gesicht.')) continue;
      const sh = readSheet(p);
      for (const [name, fr] of sh.frames) if (/^fig\.gesicht\.k(8|9|10)\./.test(name)) out.set(name, { sprite: fr.sprite, pivot: fr.pivot });
    }
  };
  if (existsSync(root)) walk(root);
  return new Map([...out].sort((a, b) => (a[0] < b[0] ? -1 : 1)));
}

/** Name des Wimpern-Frames zu einem Gesichts-Frame (wie PS.Art.lashFrame in 41-figuren.js). */
export const lashName = (faceFrame) => 'fig.wimpern.' + faceFrame.slice('fig.gesicht.'.length).replace(/:/g, '.');

// ---------------------------------------------------------------- Haare

// Haarkappe: Ellipse über dem Kopf, Pony mit Strähnen, Koteletten bis sideLen; fringe = Pony-Unterkante
function cap(p, W, H, o, { fringe, side, sideLen, part: parting = 0.35, volume = 2 }) {
  const cx = o + (W - 1) / 2, cy = o + fringe, rx = W / 2 + 1.6, ry = fringe + volume + 0.5;
  const px = Math.round(o + W * parting);
  for (let y = o - volume - 1; y < o + Math.max(fringe + 2, sideLen); y++) {
    for (let x = o - 3; x < o + W + 3; x++) {
      const u = x - o, v = y - o;
      const inEll = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
      if (!inEll && !(v >= 0 && v < sideLen && (u >= -1 && u < side || u >= W - side && u <= W))) continue;
      // Pony: Strähnen alle 3 px, am Scheitel höher
      let edge = fringe - ((u + 1) % 3 === 0 ? 1 : 0) - (Math.abs(x - px) <= 1 ? 2 : 0);
      if (u < side || u >= W - side) edge = sideLen;
      if (v >= edge) continue;
      p.set(x, y, Hh[2]);
    }
  }
}

function shadeHair(p, W, H, o, fringe) {
  p.shadeShape(Hh[2], Hh, { depth: 1, highlight: 1 });
  // Strähnen und Glanz oben links
  for (let x = o + 2; x < o + W - 1; x += 4) p.line(x, o - 1, x + 1, o + fringe - 2, Hh[1]);
  p.rect(o + 2, o - 1, 4, 1, Hh[4]).set(o + 1, o, Hh[4]).set(o + 6, o - 1, Hh[3]);
}

function haar(k, style, layer) {
  const c = headCanvas(k), { s, W, H, o } = c;
  const fringe = k === 'k8' ? 4 : k === 'k9' ? 5 : 5;
  const inHead = (x, y) => x >= o && x < o + W && y >= o && y < o + H;
  if (layer === 'hinten') {
    if (style === 'long') {
      s.part((p) => {
        p.ellipse(o + (W - 1) / 2, o + H * 0.42, W / 2 + 2.5, H * 0.42 + 3, Hh[2]);
        p.rect(o - 2, o + Math.round(H * 0.4), W + 4, Math.round(H * 0.6) + 3, Hh[2]);
        for (let x = o - 2; x < o + W + 2; x += 3) p.set(x, o + H + 2, null);         // Spitzen
        p.shadeShape(Hh[2], Hh, { depth: 2, highlight: 1 });
        p.replace(Hh[2], Hh[1], [o, o, W, H + 6]);                                   // hinter dem Kopf: Schatten
        for (let y = o + 2; y < o + H + 4; y++) if (y % 4 === 0) p.set(o - 2, y, Hh[3]).set(o + W + 1, y, Hh[1]);
      }, Hh);
    } else if (style === 'pigtails') {
      const tw = k === 'k8' ? 5 : 6, th = k === 'k8' ? 8 : k === 'k9' ? 9 : 10, ty = o + 2;
      s.part((p) => {
        for (const [x0, right] of [[o - tw - 1, false], [o + W + 1, true]]) {
          p.rrect(x0, ty, tw, th, Hh[2], 2);
          p.rect(right ? x0 - 2 : x0 + tw, ty + 1, 2, 3, Hh[2]);
        }
        p.shadeShape(Hh[2], Hh, { depth: 1, highlight: 1 });
        for (const [x0, right] of [[o - tw - 1, false], [o + W + 1, true]]) {
          p.line(x0 + (right ? tw - 2 : 1), ty + 2, x0 + (right ? tw - 2 : 1), ty + th - 3, right ? Hh[1] : Hh[3]);
          p.set(x0 + 2, ty + th - 2, Hh[1]);
        }
      }, Hh);
    } else throw new Error('kein hinten: ' + style);
    return tight(s, ...headPivot(c));
  }
  s.part((p) => {
    if (style === 'short') {
      cap(p, W, H, o, { fringe, side: 2, sideLen: Math.round(H * 0.5), parting: 0.3 });
    } else if (style === 'long') {
      cap(p, W, H, o, { fringe: fringe - 1, side: 1, sideLen: H + 1, parting: 0.62, volume: 2 });
      p.rect(o - 2, o + 2, 2, H, Hh[2]).rect(o + W, o + 2, 2, H, Hh[2]);             // Strähnen vor den Ohren
    } else if (style === 'pigtails') {
      cap(p, W, H, o, { fringe, side: 1, sideLen: Math.round(H * 0.4), parting: 0.5 });
    }
    shadeHair(p, W, H, o, fringe);
  }, null);
  softOutline(s, Hh[0], Hh[1], inHead);
  if (style === 'pigtails') {                                                       // Haargummis
    const tw = k === 'k8' ? 5 : 6;
    for (const x0 of [o - 3, o + W + 1]) s.part((p) => p.rect(x0, o + 3, 2, 3, 'red2').set(x0, o + 3, 'red4'), RAMPS.red);
    void tw;
  }
  return tight(s, ...headPivot(c));
}

// ---------------------------------------------------------------- Rumpf, Arme

const BX = 18, BY = 16;                        // Ursprung (F.bx, F.bodyTop) auf der Rumpf-Leinwand
function bodyCanvas(b) {
  const [bw, bh] = BODIES[b];
  return { s: new Sprite(2 * bw + 2 * BX, 2 * bh + BY + 14), W: 2 * bw, H: 2 * bh, bw, bh, ph: BODIES[b][2] };
}

function torsoShape(p, x, y, W, H, col) {
  p.rect(x, y + 2, W, H - 2, col).rect(x + 2, y, W - 4, 2, col).rect(x + 1, y + 1, W - 2, 1, col);
}

function rumpf(b, style) {
  const c = bodyCanvas(b), { s, W, H, ph } = c, x = BX, y = BY;
  if (style === 'dress') {
    s.part((p) => {
      torsoShape(p, x, y, W, H - 2, C1[2]);
      const sy = y + H - 5;
      p.poly([[x - 1, sy], [x + W + 1, sy], [x + W + 4, y + H + 2], [x - 4, y + H + 2]], C1[2]);
      p.shadeShape(C1[2], C1, { depth: 1, highlight: 1 });
      p.rect(x - 3, y + H, W + 6, 2, C1[1]);                                          // Saum
      for (let i = x - 1; i < x + W + 2; i += 3) p.set(i, y + H - 1, C1[3]);        // Falten
      p.rect(x + 1, sy - 1, W - 2, 1, C1[1]);                                         // Taille
      p.rect(x + W / 2 - 2, y + 2, 4, 1, SOCK[3]).set(x + W / 2 - 3, y + 2, SOCK[2]).set(x + W / 2 + 2, y + 2, SOCK[2]);  // Kragen
    }, C1);
    return tight(s, x, y);
  }
  s.part((p) => {
    const wide = style === 'winter' ? 1 : 0;
    torsoShape(p, x, y, W, H, C1[2]);
    if (wide) p.rect(x - 1, y + H - 3, W + 2, 3, C1[2]);
    if (style === 'swim') {                                                         // Haut oben, Träger
      p.rect(x, y, W, H, null);
      torsoShape(p, x, y, W, H, S[2]);
    }
    p.shadeShape(C1[2], C1, { depth: 1, highlight: 1 });
    if (style === 'stripes') for (let j = 2; j < H; j += 4) p.rect(x, y + j, W, 2, C2[2]).set(x + W - 1, y + j, C2[1]).set(x + W - 1, y + j + 1, C2[1]);
    if (style === 'pyjama') {
      for (let j = 2; j < H - 1; j += 3) for (let i = 1 + ((j / 3) % 2) * 2; i < W - 1; i += 4) p.set(x + i, y + j, SOCK[3]);
      p.rect(x + W / 2, y + 3, 1, H - 3, C1[1]);
    }
    if (style === 'rain') {
      p.rect(x + W / 2 - 1, y + 2, 1, H - 2, C1[1]).rect(x + W / 2, y + 2, 1, H - 2, C1[3]);
      if (H >= 10) p.rect(x + 2, y + H - 5, 4, 1, C1[1]).rect(x + W - 6, y + H - 5, 4, 1, C1[1]);
      p.set(x + W / 2 + 2, y + 4, 'gold3');
    }
    if (style === 'winter') {
      p.rect(x + W / 2, y + 2, 1, H - 2, C1[1]);
      for (let j = y + 4; j < y + H - 2; j += 4) p.set(x + W / 2 + 1, j, C1[4]);
      p.rect(x - 1, y + H - 2, W + 2, 2, C1[1]);
    }
    if (style === 'shirt' && ph === 0) p.rect(x + W / 2 - 2, y + 2, 4, 1, C1[1]);    // Halsausschnitt
  }, C1);
  if (style === 'swim') {
    const sy = y + Math.max(3, Math.round(H * 0.35));
    s.part((p) => {
      p.rect(x, sy, W, y + H - sy, C1[2]);
      p.rect(x + 2, y + 1, 2, sy - y, C1[2]).rect(x + W - 4, y + 1, 2, sy - y, C1[2]);     // Träger
      p.shadeShape(C1[2], C1, { depth: 1, highlight: 1 });
    }, C1);
    s.part((p) => p.rect(x, y + 1, 1, sy - y - 1, S[3]).rect(x + W - 1, y + 2, 1, sy - y - 2, S[1]), null);
  }
  const pantsH = style === 'overall' ? Math.ceil(H / 2) : style === 'shirt' ? 2 * ph : 0;
  if (pantsH > 0) {
    s.part((p) => {
      p.rect(x, y + H - pantsH, W, pantsH, C2[2]);
      if (style === 'overall') {                                                     // Latz und Träger
        p.rect(x + 2, y + H - pantsH - 3, W - 4, 3, C2[2]);
        p.rect(x + 1, y + 1, 2, H - pantsH, C2[2]).rect(x + W - 3, y + 1, 2, H - pantsH, C2[2]);
      }
      p.shadeShape(C2[2], C2, { depth: 1, highlight: 1 });
      if (style === 'shirt' && pantsH >= 4) p.rect(x + W / 2, y + H - pantsH + 2, 1, pantsH - 2, C2[1]);   // Naht
    }, C2);
    if (style === 'overall') s.part((p) => p.set(x + 2, y + H - pantsH - 2, 'gold3').set(x + W - 3, y + H - pantsH - 2, 'gold3'), null);
    if (style === 'shirt') s.part((p) => p.rect(x, y + H - pantsH, W, 1, C1[1]), null);   // Hemdsaum über der Hose
  }
  if (style === 'winter') {                                                         // Schal in Kontrastfarbe
    s.part((p) => {
      p.rect(x + 1, y, W - 2, 3, C2[2]).rect(x + W - 6, y + 2, 3, Math.min(H - 3, 7), C2[2]);
      p.shadeShape(C2[2], C2, { depth: 1, highlight: 1 });
      p.rect(x + W - 6, y + 5, 3, 1, C2[1]);
    }, C2);
  }
  return tight(s, x, y);
}

// Arm (logische Geometrie wie bisher drawArm, relativ zu F.bx/F.bodyTop, dann ×2)
function arm(b, n, side, { front = false, sleeve = 'stoff' } = {}) {
  const c = bodyCanvas(b), { s, W, H, bw, bh } = c, x = BX, y = BY;
  const ax = side < 0 ? x - 4 : x + W;                     // linke Spalte des Arms (HD)
  const mid = x + 2 * Math.floor(bw / 2);
  const SL = sleeve === 'haut' ? S : C1;
  const HAND = sleeve === 'faeustling' ? C2 : S;
  const sleeveRects = [], hands = [];
  if (n === 1) {
    const ox = ax + side * 4;
    sleeveRects.push(['line', ax + 2, y + 3, ox + 2, y - 5]);
    hands.push([ox, y - 12]);
  } else if (n === 2) {
    const fy = y + 2 * Math.max(1, bh - 2);
    if (!front) sleeveRects.push(['rect', ax, y + 2, 4, Math.max(2, 2 * (bh - 3)) + 2]);
    if (side < 0) { sleeveRects.push(['rect', ax, fy, Math.max(2, mid - 4 - ax), 4]); hands.push([mid - 4, fy]); }
    else { sleeveRects.push(['rect', mid + 4, fy, Math.max(2, ax + 4 - mid - 4), 4]); hands.push([mid, fy]); }
  } else if (n === 3) {
    sleeveRects.push(['rect', side < 0 ? ax - 4 : ax, y + 2, 8, 4]);
    hands.push([side < 0 ? ax - 8 : ax + 8, y + 2]);
  } else {
    sleeveRects.push(['rect', ax, y + 1, 4, Math.max(2, H - 3)]);
    hands.push([ax, y + H - 2]);
  }
  s.part((p) => {
    for (const r of sleeveRects) {
      if (r[0] === 'line') p.thickLine(r[1], r[2], r[3], r[4], 1.6, SL[2]);
      else p.rrect(r[1], r[2], r[3], r[4], SL[2], n === 0 && !front ? 1 : 0);
    }
    p.shadeShape(SL[2], SL, { depth: 1, highlight: 1 });
    if (n === 0 && sleeve !== 'haut') p.rect(ax, y + H - 3, 4, 1, SL[1]);               // Ärmelsaum
  }, SL);
  s.part((p) => {
    for (const [hx, hy] of hands) {
      p.rrect(hx, hy, 4, 4, HAND[2], 1);
      p.set(hx + (side < 0 ? 0 : 3), hy + 1, HAND[3]);
    }
    p.shadeShape(HAND[2], HAND, { depth: 1, highlight: 0 });
  }, HAND);
  return tight(s, x, y);
}

// ---------------------------------------------------------------- Beine, Schatten

function bein(len, stoff) {
  const s = new Sprite(16, 2 * len + 8), cx = 6, top = 2;
  const L = stoff === 'haut' ? S : C2;
  const H = 2 * len;
  s.part((p) => {
    p.rect(cx - 2, top, 4, H, L[2]);
    p.rect(cx - 2, top, 1, H, L[3]).rect(cx + 1, top, 1, H, L[1]);
  }, L);
  if (stoff === 'haut' && H >= 5) s.part((p) => p.rect(cx - 2, top + H - 4, 4, 1, SOCK[3]).set(cx + 1, top + H - 4, SOCK[2]), null);
  if (stoff === 'stiefel' && H >= 4) {
    s.part((p) => {
      p.rect(cx - 2, top + Math.max(0, H - 5), 4, Math.min(H, 5), C1[2]);
      p.rect(cx - 2, top + Math.max(0, H - 5), 4, 1, C1[3]).rect(cx + 1, top + Math.max(0, H - 5), 1, Math.min(H, 5), C1[1]);
    }, C1);
  }
  const SH = stoff === 'stiefel' ? C1 : SHOE;
  s.part((p) => {
    p.rrect(cx - 2, top + H - 2, 6, 2, SH[stoff === 'stiefel' ? 1 : 2], 0);
    p.set(cx + 3, top + H - 2, null);
    p.set(cx - 1, top + H - 2, SH[3]);
  }, SH);
  return tight(s, cx, top);
}

// Sitzendes Bein von vorn: Oberschenkel zeigt zum Betrachter (verkürzt zum Knie, 2 logische Zeilen, etwas breiter,
// Licht oben), darunter ein Schattenstrich, der Unterschenkel hängt senkrecht und endet in einer Schuhspitze von vorn.
function sitzBein(len, stoff) {
  const s = new Sprite(18, 2 * len + 8), cx = 7, top = 2;
  const L = stoff === 'haut' ? S : C2;
  const H = 2 * len, knee = Math.min(5, H - 2), shin = H - knee;
  // Knie und Schoß: breiter als das Bein (die Knie beider Beine schließen fast), oben im Licht, Glanz auf der Kniescheibe
  s.part((p) => {
    p.rrect(cx - 3, top, 6, knee, L[2], 1);
    p.rect(cx - 2, top, 4, 2, L[3]).set(cx - 1, top + 1, L[4]).set(cx, top + 1, L[4]);
    p.rect(cx + 2, top + 1, 1, knee - 2, L[1]);
  }, L);
  // Unterschenkel hängt senkrecht, schmaler als das Knie; oben im Schatten unter dem Oberschenkel
  if (shin > 0) {
    s.part((p) => {
      p.rect(cx - 2, top + knee, 3, shin, L[2]);
      p.rect(cx - 2, top + knee, 1, shin, L[3]).rect(cx, top + knee, 1, shin, L[1]);
      p.rect(cx - 2, top + knee, 3, 1, L[1]);
    }, L);
  }
  if (stoff === 'haut' && shin >= 5) s.part((p) => p.rect(cx - 2, top + H - 4, 3, 1, SOCK[3]).set(cx, top + H - 4, SOCK[2]), null);
  if (stoff === 'stiefel' && shin >= 3) {
    const bt = top + H - Math.min(shin, 5);
    s.part((p) => {
      p.rect(cx - 2, bt, 3, top + H - bt, C1[2]);
      p.rect(cx - 2, bt, 3, 1, C1[3]).rect(cx, bt, 1, top + H - bt, C1[1]);
    }, C1);
  }
  // Schuh von vorn: runde Kappe, breiter als das Bein, Glanz oben
  const SH = stoff === 'stiefel' ? C1 : SHOE;
  s.part((p) => {
    p.rrect(cx - 3, top + H - 2, 5, 3, SH[stoff === 'stiefel' ? 1 : 2], 1);
    p.set(cx - 2, top + H - 2, SH[3]).set(cx - 1, top + H - 2, SH[4]);
  }, SH);
  return tight(s, cx, top);
}

// Bodenschatten: volle Ellipse in 'shade'; 41-figuren.js zeichnet ihn halbdurchsichtig (Code-Effekt, alpha 0,2)
function schatten(b) {
  const [bw] = BODIES[b];
  const s = new Sprite(2 * bw + 16, 8), cx = bw + 8, cy = 3;
  s.ellipse(cx - 0.5, cy, bw + 2, 1.6, 'shade');
  return tight(s, cx, cy);
}

// ---------------------------------------------------------------- Blatt

export function buildSheet() {
  const sheet = new SheetBuilder('figuren');
  const add = (name, r) => sheet.add(name, r.sprite, { pivot: r.pivot });
  for (const b of Object.keys(BODIES)) add(`fig.schatten.${b}`, schatten(b));
  for (const len of LEG_LEN) for (const st of LEG_STOFF) add(`fig.bein.${len}.${st}`, bein(len, st));
  for (const len of SIT_LEN) for (const st of LEG_STOFF) add(`fig.bein.sitz.${len}.${st}`, sitzBein(len, st));
  for (const b of Object.keys(BODIES)) {
    for (const st of STYLES) add(`fig.rumpf.${b}.${st}`, rumpf(b, st));
    for (let n = 0; n < 4; n++) for (const [sd, side] of [['l', -1], ['r', 1]]) add(`fig.arm.${b}.${n}.${sd}`, arm(b, n, side));
    for (const [sd, side] of [['l', -1], ['r', 1]]) add(`fig.arm.${b}.2.${sd}.vorn`, arm(b, 2, side, { front: true }));
    for (const [st, sleeve] of Object.entries(STYLE_ARMS)) {
      for (let n = 0; n < 4; n++) for (const [sd, side] of [['l', -1], ['r', 1]]) add(`fig.arm.${b}.${st}.${n}.${sd}`, arm(b, n, side, { sleeve }));
      for (const [sd, side] of [['l', -1], ['r', 1]]) add(`fig.arm.${b}.${st}.2.${sd}.vorn`, arm(b, 2, side, { front: true, sleeve }));
    }
  }
  for (const k of Object.keys(HEADS)) {
    add(`fig.kopf.${k}`, kopf(k));
    for (const f of FACES) {
      const g = gesicht(k, f), w = wimpern(g, k);
      add(`fig.gesicht.${k}.${f}`, g);
      if (w) add(lashName(`fig.gesicht.${k}.${f}`), w);
    }
    add(`fig.bart.${k}`, bart(k));
    for (const b of BEARDS.slice(1)) add(bartName(k, b), bartStil(k, b));
    for (const h of HAIRS) {
      add(`fig.haar.${k}.${h}.vorn`, haar(k, h, 'vorn'));
      if (HAIR_BACK.includes(h)) add(`fig.haar.${k}.${h}.hinten`, haar(k, h, 'hinten'));
    }
  }
  // Wimpern zu den Gesichtern der Packs (Augen aus deren Frames; Name ohne ':')
  for (const [name, face] of packFaces()) {
    const k = name.split('.')[2], w = wimpern(face, k);
    if (w) add(lashName(name), w);
  }
  return sheet;
}

// ---------------------------------------------------------------- Vorschau (wie 41-figuren.js zusammensetzen)

const STAGES = {
  baby: [8, 7, 6, 3, 2], kleinkind: [8, 7, 6, 4, 3], kind: [9, 8, 7, 5, 4],
  teen: [9, 8, 8, 7, 5], erwachsen: [10, 9, 8, 8, 6], senior: [10, 9, 8, 8, 5],
};
const SKIN_EXTRA = {   // Wange, Augen, Mund je Hautton (03 §2.3)
  '#fbe3cf': ['#f7a3a3', '#3b2a2a', '#a3443f'], '#f6d0b1': ['#f7a3a3', '#3b2a2a', '#a3443f'],
  '#e2a982': ['#ef8f84', '#3b2a2a', '#a3443f'], '#c68a5c': ['#e07f6e', '#3b2a2a', '#8a3434'],
  '#9c6440': ['#c96d5a', '#22171a', '#3a1c1c'], '#6e4430': ['#a8584a', '#1c1315', '#2a1416'],
};
export function rampFor(base) {
  const b = resolve(base);
  for (const r of Object.values(RAMPS)) if (r[2] === b) return r;
  return makeRamp(b);
}
function palMap(look, out) {
  const map = new Map();
  const put = (keys, ramp) => keys.forEach((k, i) => map.set(k, resolve(ramp[i])));
  const sk = rampFor(look.skin), ex = SKIN_EXTRA[look.skin] || ['#f7a3a3', '#3b2a2a', '#a3443f'];
  put(KEY.skin, sk);
  put(KEY.hair, rampFor(look.hair));
  put(KEY.cloth1, rampFor(out.shirt));
  put(KEY.cloth2, rampFor(out.pants));
  map.set(KEY.cheek[0], ex[0]);
  map.set(KEY.cheek[1], resolve('#f4b6ae') === KEY.cheek[1] ? mixHex(ex[0], sk[2], 0.5) : ex[0]);
  map.set(KEY.eye, ex[1]);
  map.set(KEY.mouth, ex[2]);
  return map;
}
function mixHex(a, b, t) {
  const p = (h, i) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join('');
}

/** Figur zusammensetzen (Vorschau): gleiche Reihenfolge und Bezugspunkte wie 41-figuren.js im Sprite-Pfad. */
export function compose(frames, stage, look, out, { face = 'neutral', arms = [0, 0], dir = 1, sitting = false, seat = 0, legs = [0, 0], shadow = true } = {}) {
  const [hw, hh, bw, bh, lh] = STAGES[stage];
  const k = 'k' + hw, b = 'b' + bw + 'x' + bh;
  const canvas = new Sprite(72, 76), X = 36, Y = 64;      // Fußpunkt (logisch 0,0) auf der Leinwand
  const map = palMap(look, out);
  const put = (name, lx, ly, flip = false, alpha = 1) => {
    const f = frames.get(name);
    if (!f) throw new Error('fehlt: ' + name);
    let spr = f.sprite.clone(), px = f.pivot.x;
    if (flip) { spr.flipX(); px = spr.w - px; }
    spr.px = spr.px.map((c) => (c && map.has(c) ? map.get(c) : c));
    if (alpha < 1) spr.px = spr.px.map((c) => (c ? mixHex('#c4e8cd', c, alpha) : c));
    canvas.blit(spr, Math.round(X + 2 * lx - px), Math.round(Y + 2 * ly - f.pivot.y));
  };
  const legTop = -lh + (sitting ? 2 : 0), bodyTop = legTop - bh, bx = -Math.floor(bw / 2), headTop = bodyTop - hh + 1;
  const hx = -Math.floor(hw / 2);
  const style = out.style;
  const stoff = style === 'dress' || style === 'swim' ? 'haut' : style === 'rain' ? 'stiefel' : 'hose';
  if (shadow && !sitting) put(`fig.schatten.${b}`, 0, 0, false, 0.2);
  if (sitting) {
    // wie sitLen() in 41-figuren.js: auf einem Sitz (seat ≥ 3) hängen die Beine bis 4 unter die Sitzfläche
    const n = Math.max(2, Math.min(10, seat >= 3 ? Math.min(lh + 2, seat - 1 - legTop) : 4));
    put(`fig.bein.sitz.${n}.${stoff}`, bx + 2, legTop, true);
    put(`fig.bein.sitz.${n}.${stoff}`, bx + bw - 2, legTop);
  } else {
    const ll = lh + legs[0], lr = lh + legs[1];
    put(`fig.bein.${Math.max(1, Math.min(8, ll))}.${stoff}`, bx + 2, legTop, true);
    put(`fig.bein.${Math.max(1, Math.min(8, lr))}.${stoff}`, bx + bw - 2, legTop);
  }
  put(`fig.rumpf.${b}.${style}`, bx, bodyTop);
  const armName = (n, sd) => (STYLE_ARMS[style] ? `fig.arm.${b}.${style}.${n}.${sd}` : `fig.arm.${b}.${n}.${sd}`);
  put(armName(arms[0], 'l'), bx, bodyTop);
  put(armName(arms[1], 'r'), bx, bodyTop);
  const hcx = hx + hw / 2;
  if (HAIR_BACK.includes(look.hairStyle)) put(`fig.haar.${k}.${look.hairStyle}.hinten`, hcx, headTop);
  put(`fig.kopf.${k}`, hcx, headTop);
  put(`fig.gesicht.${k}.${face}`, hcx, headTop, dir < 0);
  const lash = lashName(`fig.gesicht.${k}.${face}`);
  if (look.geschlecht === 'w' && stage !== 'baby' && frames.has(lash)) put(lash, hcx, headTop, dir < 0);
  const bs = look.beard === true ? 'voll' : look.beard;                 // wie PS.Art.beardOf: Baby bis Teen nie
  if (bs && !['baby', 'kleinkind', 'kind', 'teen'].includes(stage)) put(bartName(k, BEARDS.includes(bs) ? bs : 'voll'), hcx, headTop, dir < 0);
  put(`fig.haar.${k}.${look.hairStyle}.vorn`, hcx, headTop);
  return canvas;
}

function preview(sheet) {
  const json = sheet.build().json;
  const frames = new Map();
  const piv = new Map(json.meta.slices.map((s) => [s.name, s.keys[0].pivot]));
  for (const it of sheet.items) frames.set(it.name, { sprite: it.sprite, pivot: piv.get(it.name) || { x: 0, y: it.sprite.h } });
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const looks = {
    baby: [{ skin: '#fbe3cf', hair: '#f7e3a1', hairStyle: 'short' }, { shirt: '#ffd6e0', pants: '#ffd6e0', style: 'pyjama' }],
    kleinkind: [{ skin: '#9c6440', hair: '#2e2326', hairStyle: 'pigtails' }, { shirt: '#f7d354', pants: '#5b9bd5', style: 'overall' }],
    kind: [{ skin: '#f6d0b1', hair: '#f2c14e', hairStyle: 'pigtails' }, { shirt: '#f49ac1', pants: '#f49ac1', style: 'dress' }],
    teen: [{ skin: '#c68a5c', hair: '#c8642e', hairStyle: 'long' }, { shirt: '#5b9bd5', pants: '#f7d354', style: 'stripes' }],
    erwachsen: [{ skin: '#e2a982', hair: '#3b2a2a', hairStyle: 'short', beard: true }, { shirt: '#4fc0b5', pants: '#3b4a6b', style: 'shirt' }],
    senior: [{ skin: '#6e4430', hair: '#eeeae4', hairStyle: 'short' }, { shirt: '#a27ad8', pants: '#a27ad8', style: 'dress' }],
  };
  // 1) jede Stufe × jeder Ausdruck
  const items = [];
  for (const st of Object.keys(STAGES)) for (const f of FACES) items.push(compose(frames, st, looks[st][0], looks[st][1], { face: f }));
  console.log('Vorschau:', contactSheet(join(dir, 'figuren-gesichter.png'), items, { scale: 4, cols: 6, night: false }));
  // 2) Kleider × Stufen (Mama-Look), Arme, Richtung, Sitzen
  const items2 = [];
  const mama = { skin: '#f6d0b1', hair: '#8a4b2a', hairStyle: 'long' };
  const outs = { shirt: ['#e5534b', '#4a6fa5'], overall: ['#f7d354', '#5b9bd5'], dress: ['#a27ad8', '#a27ad8'], stripes: ['#fffaf2', '#e5534b'],
    pyjama: ['#ffd6e0', '#ffd6e0'], swim: ['#4fc0b5', '#4fc0b5'], rain: ['#f7d354', '#4a6fa5'], winter: ['#e5534b', '#f7d354'] };
  for (const st of ['kind', 'erwachsen']) for (const [style, [shirt, pants]] of Object.entries(outs)) items2.push(compose(frames, st, mama, { shirt, pants, style }, { face: 'happy' }));
  for (const st of ['kleinkind', 'teen']) for (const a of [[0, 0], [1, 1], [2, 2], [3, 3], [0, 1]]) items2.push(compose(frames, st, looks[st][0], looks[st][1], { arms: a }));
  for (const st of ['kind', 'erwachsen']) {
    items2.push(compose(frames, st, looks[st][0], looks[st][1], { dir: -1, face: 'happy' }));
    items2.push(compose(frames, st, looks[st][0], looks[st][1], { sitting: true }));
    items2.push(compose(frames, st, looks[st][0], looks[st][1], { sitting: true, seat: 7 }));
    items2.push(compose(frames, st, looks[st][0], looks[st][1], { legs: [-1, 0] }));
  }
  console.log('Vorschau:', contactSheet(join(dir, 'figuren-kleider.png'), items2, { scale: 4, cols: 8, night: true }));
  // 3) Frisuren × Haarfarben × Kopfklassen
  const items3 = [];
  const hairCols = ['#3b2a2a', '#8a4b2a', '#c8642e', '#f2c14e', '#b8b2bf', '#f49ac1'];
  for (const st of ['baby', 'kind', 'erwachsen']) for (const hs of HAIRS) for (const hc of hairCols.slice(0, 2 + HAIRS.indexOf(hs) * 2)) {
    items3.push(compose(frames, st, { skin: '#f6d0b1', hair: hc, hairStyle: hs }, { shirt: '#6cc46a', pants: '#8a5a3c', style: 'shirt' }));
  }
  console.log('Vorschau:', contactSheet(join(dir, 'figuren-frisuren.png'), items3, { scale: 4, cols: 8, night: false }));
  // 4) Bärte: jeder Stil × Haarfarbe (grau beim Senior) × Richtung
  const items4 = [];
  for (const [st, lk] of [['erwachsen', { skin: '#e2a982', hair: '#3b2a2a' }], ['erwachsen', { skin: '#fbe3cf', hair: '#c8642e' }],
    ['erwachsen', { skin: '#6e4430', hair: '#2e2326' }], ['senior', { skin: '#f6d0b1', hair: '#b8b2bf' }]]) {
    for (const dir of [1, -1]) for (const b of [false, ...BEARDS]) {
      items4.push(compose(frames, st, { ...lk, hairStyle: 'short', beard: b }, { shirt: '#4fc0b5', pants: '#3b4a6b', style: 'shirt' }, { dir, face: dir < 0 ? 'happy' : 'neutral' }));
    }
  }
  console.log('Vorschau:', contactSheet(join(dir, 'figuren-baerte.png'), items4, { scale: 4, cols: 12, night: false }));
  sheet.preview(join(dir, 'figuren-blatt.png'), { scale: 3, cols: 12, night: false });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const sheet = buildSheet();
  sheet.write(artDir(import.meta.url));
  if (process.argv.includes('--vorschau')) preview(sheet);
}
