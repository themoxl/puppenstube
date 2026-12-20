// HD-Objektblatt des Packs grosseltern (plan/04 §2.3, §6.4): alle Typen mit Zuständen und Animationen,
// Hand-Dinge, Partikel, Symbole, Pose-Overlays, Brille, Dutt und Schal am Hals. Der Ort (ort-*.mjs)
// kommt von einem eigenen Generator. Start: node src/packs/33-grosseltern/art-src/grosseltern.mjs [--vorschau]
//
// Frame-Name -> Herkunft (Code in 10-dinge.js bzw. 20-ort.js). Größen in Sprite-px (2× logisch).
// Hat ein Frame einen Überhang (Umriss, Kufen, Knauf, Nadeln), steht ein Pivot-Slice drin, sonst unten links.
//   grosseltern:schaukelstuhl              Schaukelstuhl 16×20, s.v <= 0.05 (steht still)
//   grosseltern:schaukelstuhl.wippen.0-3   s.v > 0.05: k = round(sin(time·5)) 0, 1, 0, -1 (Tag, Lehne wippt, Kufen heben sich)
//   grosseltern:strickkorb                 Strickkorb 10×10, s.v·5 gerundet = 0 (kein Strickstück)
//   grosseltern:strickkorb.halb            len 1–2 (Strickstück hängt über den Rand)
//   grosseltern:strickkorb.voll            len >= 3 (längeres Stück mit Streifen)
//   grosseltern:keksdose                   Keksdose 10×10, voll (5 Kekse, s.v ~ 1)
//   grosseltern:keksdose.halb / .wenig / .leer   3–4 / 1–2 / 0 Kekse (n = ceil(s.v·5))
//   grosseltern:vogeluhr.zu.0-3            Vogeluhr 10×14 (Wand), Türchen zu, Pendel 0, 1, 0, -1 (Tag, sin(time·3)·1.4)
//   grosseltern:vogeluhr.offen.0-3         s.open > 0: Vögelchen schaut heraus, Pendel wie oben (Tag)
//   grosseltern:vogeluhr.zeiger.0-7        Stundenzeiger (ZEIGER[floor(clock·16) % 8]), Pivot = Uhrmitte; im overlay zeichnen
//   grosseltern:kachelofen                 Kachelofen 20×34, aus, Äpfel roh (s.bake <= 0.5)
//   grosseltern:kachelofen.halb / .fertig  aus, Äpfel halb (0.5 < bake < 1) / fertig (bake >= 1)
//   grosseltern:kachelofen.an / .an.halb / .an.fertig   s.on: warme Kachel-Lichter, glimmender Türschlitz
//   grosseltern:haengematte                Hängematte 36×14, s.v <= 0.05
//   grosseltern:haengematte.schaukeln.0-3  s.v > 0.05: dx = round(sin(time·2.5)·1.4) 0, 1, 0, -1 (Tag)
//   grosseltern:memorytisch                Memorytisch 20×12, alle Karten verdeckt (s.open <= 0)
//   grosseltern:memorytisch.karte0-5       s.open > 0: Karte floor(s.karte) % 6 aufgedeckt (Apfel, Sonne, Blatt, …)
//   grosseltern:gartenzwerg                Gartenzwerg 10×12
//   grosseltern:gartenzwerg.zwinkern       s.open > 0: zwinkert
//   grosseltern:apfelbaum                  Apfelbaum 40×64, 5–6 Äpfel (n = round(s.v·6)); Laub in RAMPS.green
//   grosseltern:apfelbaum.halb / .wenig / .leer   3–4 / 1–2 / 0 Äpfel (.leer auch im Winter)
//                                          Laub = Themenfarbe 'laub': Teil 2 färbt RAMPS.green auf die Themenrampe um
//   grosseltern:bett                       Bett der Großeltern 44×16 (Flickendecke)
//   grosseltern:waschtisch                 Waschtisch 14×20
//   grosseltern:waschtisch.offen           s.open > 0: Wasser fließt aus dem Krug
//   grosseltern:stubenlampe                Stubenlampe 10×7 (Decke), aus
//   grosseltern:stubenlampe.an             s.on
//   grosseltern:laterne                    Laterne 10×26, aus bei Tag
//   grosseltern:laterne.aus.nacht          aus, night (Glas C.glassNight)
//   grosseltern:laterne.an                 s.on (leuchtet; der Schein bleibt Code in 20-ort.js glanz)
//   item.grosseltern:schal / kuchen / kuchenstueck / apfel / bratapfel / keks   Hand-Dinge, Pivot = Handpunkt (griff)
//   pose.grosseltern:stricken.over         Strickstück (R(min(handL.x, handR.x)+1, max(handL.y, handR.y), 3, 2)), Pivot = diese Ecke
//   pose.grosseltern:stricken.over.nadel   eine Stricknadel je Hand (R(hand.x, hand.y-3, 1, 4)), Pivot = Handpunkt
//   pose.grosseltern:vorlesen.over         offenes Bilderbuch zwischen den Händen (Arme [1,1], bw 8: 15×4), Pivot = (x0, y0)
//   fig.zub.k8|k9|k10.grosseltern:brille   Brille (looks.accessory), nach rechts schauend, Pivot = Kopf oben links (hx, headTop)
//   fig.haar.k8|k9|k10.grosseltern:dutt.vorn   Dutt (looks.hairStyle), Haar-Schlüsselrampe RAMPS.hairBrown (Mitte #8a4b2a),
//                                          Pivot = Kopf oben links (hx, hy). Kein .hinten (der Dutt sitzt oben)
//   fig.hals.<b6x3|b6x4|b7x5|b8x7|b8x8>.grosseltern:schal.v0-3   Schal am Hals (charLayers, Farbe 0..3 = rot, blau, gelb, lila),
//                                          Pivot = (F.x, F.bodyTop)
//   p.grosseltern:knaeuel.0-3              Wollknäuel-Partikel je Wollfarbe (p.color = WOLLE[i]), Pivot = Partikelpunkt
//   p.grosseltern:keks, p.grosseltern:muenze    Partikel, Pivot = Partikelpunkt
//   p.grosseltern:bild.0-2                 Bilderblase beim Vorlesen (floor(p.seed·3): Apfel, Sonne, Blatt)
//   icon.grosseltern:muenze / buch / kuchen     Symbole aus icons (7×7 -> 14×14)
//   icon.grosseltern:schal / memory        Album-Sticker (stickerBild), 14×14
//   icon.grosseltern:omahaus               Ortsleiste (ort.icon in 20-ort.js: Omas Gesicht)
// Nicht als Bild: Rauch, Nachtglanz (20-ort.js, Code), Posen ohne draw/overlay (wippen, ofenbank, doesen, memory,
// pfluecken, zuhoeren, geben, backen, anziehen nutzen nur Kern-Figurenteile).
import { Sprite, RAMPS, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const ID = 'grosseltern';
const N = (k) => `${ID}:${k}`;

// SheetBuilder kennt keinen Doppelpunkt im Namen; plan/04 §2.3 verlangt die Typ-Id samt Präfix.
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '_C_'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}

// ------------------------------------------------------------------ Hilfen
// Zeichenfläche für einen Typ w×h (logisch) mit Rand in Sprite-px (Überhang). Zeichnen geschieht in
// Koordinaten relativ zur linken oberen Ecke des logischen Rechtecks (off()).
function leinwand(w, h, { l = 0, r = 0, t = 0 } = {}) {
  const s = new Sprite(2 * w + l + r, 2 * h + t);
  return { s, q: off(s, l, t), ox: l, oy: t, pivot: l || r || t ? { x: l, y: t + 2 * h } : null };
}
const XY = new Set(['set', 'get', 'rect', 'rrect', 'box', 'ellipse', 'circle', 'dither', 'ditherEllipse', 'pattern', 'sparkle', 'eye', 'fill', 'shadeEllipse']);
/** Sprite-Ansicht mit verschobenem Ursprung (alle Formbefehle bekommen +ox/+oy). */
function off(sp, ox, oy) {
  if (!ox && !oy) return sp;
  const proxy = new Proxy(sp, {
    get(t, k) {
      const v = t[k];
      if (typeof v !== 'function') return v;
      const back = (r) => (r === t ? proxy : r);
      if (XY.has(k)) return (x, y, ...a) => back(v.call(t, x + ox, y + oy, ...a));
      if (k === 'line' || k === 'thickLine') return (x0, y0, x1, y1, ...a) => back(v.call(t, x0 + ox, y0 + oy, x1 + ox, y1 + oy, ...a));
      if (k === 'poly') return (pts, c) => back(v.call(t, pts.map(([x, y]) => [x + ox, y + oy]), c));
      if (k === 'ascii') return (rows, leg, x = 0, y = 0) => back(v.call(t, rows, leg, x + ox, y + oy));
      if (k === 'part') return (fn, oc, o) => back(v.call(t, (p) => fn(off(p, ox, oy)), oc, o));
      return (...a) => back(v.apply(t, a));
    },
  });
  return proxy;
}
/** Kugel/Apfel mit Licht oben links. */
function kugel(p, cx, cy, rx, ry, ramp) {
  p.shadeEllipse(cx, cy, rx, ry, ramp);
  return p;
}

const W = RAMPS.wood, WAL = RAMPS.walnut, BIR = RAMPS.birch, KIS = RAMPS.coral;
const ST = RAMPS.steel, POR = RAMPS.porcelain, GLA = RAMPS.glass, GR = RAMPS.green, CR = RAMPS.cream;
const WOLLE = [RAMPS.red, RAMPS.blue, RAMPS.yellow, RAMPS.lilac];
const KEKS = Object.freeze([W[0], W[1], W[3], W[4], RAMPS.sand[3]]);          // Keks #d9a05b ~ wood3
const TEIG = RAMPS.sand, GUSS = RAMPS.pink;                                   // Kuchen
const APFEL = [RAMPS.red, Object.freeze([RAMPS.brick[0], RAMPS.brick[1], RAMPS.red[1], RAMPS.red[2], RAMPS.red[3]]), RAMPS.brick];
const SCHIRM = RAMPS.skinTan;                                                 // Stoffschirm #f2c6a0 ~ skinTan3
const HAAR = RAMPS.hairBrown;                                                 // Schlüsselrampe Haare (KEY.hair, Mitte #8a4b2a)

const sheet = new Blatt(ID);
const vorschau = [];   // [name, sprite] für den Prüfbogen
function add(name, s, opts = {}) {
  sheet.add(name, s, opts);
  vorschau.push([name, s]);
}

// ------------------------------------------------------------------ Schaukelstuhl 16×20
function schaukelstuhl(k) {
  const { s, q, pivot } = leinwand(16, 20, { l: 3, r: 3, t: 5 });
  const k2 = 2 * k;
  // Lehne: Pfosten, geschwungener Kopfbalken, drei Sprossen (wippt mit)
  q.part((p) => {
    p.rect(5, k2, 4, 24 - k2, W[2]).rect(23, k2, 4, 24 - k2, W[2]);
    p.rrect(4, -2 + k2, 24, 6, W[2], 2);
    p.shadeShape(W[2], W, { depth: 1, highlight: 1 });
    p.rect(7, -1 + k2, 16, 1, W[4]);
    for (const sx of [11, 15, 19]) p.rect(sx, 4 + k2, 2, 19 - k2, W[1]).rect(sx, 4 + k2, 1, 19 - k2, W[2]);
  }, W);
  // Kissen an der Lehne
  q.part((p) => {
    p.rrect(10, 7 + k2, 12, 11, KIS[2], 3);
    p.shadeShape(KIS[2], KIS, { depth: 2, highlight: 1 });
    p.rect(13, 8 + k2, 4, 1, KIS[4]).set(12, 9 + k2, KIS[4]);
    p.set(16, 12 + k2, KIS[1]).set(16, 13 + k2, KIS[3]);
  }, KIS);
  // Sitz (Holz) und Sitzkissen
  q.part((p) => {
    p.rrect(2, 22, 28, 7, W[2], 1);
    p.rect(3, 22, 26, 1, W[3]).rect(3, 27, 26, 1, W[1]).rect(28, 23, 1, 4, W[1]);
  }, W);
  q.part((p) => {
    p.rrect(4, 18, 24, 6, KIS[2], 2);
    p.rect(6, 18, 20, 1, KIS[4]).rect(5, 19, 22, 1, KIS[3]).rect(5, 22, 22, 1, KIS[1]);
  }, KIS);
  // Beine
  q.part((p) => {
    for (const lx of [5, 24]) p.rect(lx, 29, 3, 7, W[1]).rect(lx, 29, 1, 7, W[2]);
  }, W);
  // Kufe mit hochgebogenen Enden (heben sich beim Wippen)
  q.part((p) => {
    const lL = k < 0 ? 2 : 0, lR = k > 0 ? 2 : 0;
    p.rrect(0, 36, 32, 4, W[1], 1);
    p.rrect(-2, 33 - lL, 5, 4 + lL, W[1], 1).rrect(29, 33 - lR, 5, 4 + lR, W[1], 1);
    p.rect(1, 36, 30, 1, W[2]).set(-1, 33 - lL, W[2]).set(30, 33 - lR, W[2]);
  }, W);
  // Armlehnen vorn
  q.part((p) => {
    for (const [ax, sx] of [[-1, 0], [24, 28]]) {
      p.rect(sx, 18, 4, 10, W[2]).rect(sx, 18, 1, 10, W[3]).rect(sx + 3, 18, 1, 10, W[1]);
      p.rrect(ax, 15, 9, 4, W[2], 1);
      p.rect(ax + 1, 15, 7, 1, W[3]).rect(ax + 1, 18, 7, 1, W[1]).set(ax + 1, 15, W[4]);
    }
  }, W);
  return { s, pivot };
}
add(N('schaukelstuhl'), schaukelstuhl(0).s, { pivot: schaukelstuhl(0).pivot });
const WIPP = [[0, 210], [1, 420], [0, 210], [-1, 420]];
WIPP.forEach(([k, d], i) => {
  const f = schaukelstuhl(k);
  add(`${N('schaukelstuhl')}.wippen.${i}`, f.s, { tag: `${N('schaukelstuhl')}.wippen`, duration: d, pivot: f.pivot });
});

// ------------------------------------------------------------------ Strickkorb 10×10
function strickkorb(len) {
  const { s, q, pivot } = leinwand(10, 10, { t: 7, r: 3 });
  // Stricknadeln mit Perlen
  q.part((p) => {
    p.rect(12, -5, 2, 13, ST[3]).rect(13, -5, 1, 13, ST[2]);
    p.rect(17, -3, 2, 11, ST[3]).rect(18, -3, 1, 11, ST[2]);
  }, null);
  q.part((p) => { kugel(p, 12.5, -5.5, 1.5, 1.5, RAMPS.red); kugel(p, 17.5, -3.5, 1.5, 1.5, RAMPS.yellow); }, null);
  // Wollknäuel rot und blau
  q.part((p) => {
    kugel(p, 6.5, 6.5, 4.5, 4.5, WOLLE[0]);
    p.line(3, 4, 8, 9, WOLLE[0][1]).line(5, 3, 10, 7, WOLLE[0][1]);
    p.set(4, 4, WOLLE[0][4]);
  }, WOLLE[0]);
  q.part((p) => {
    kugel(p, 12.5, 8, 4, 3.5, WOLLE[1]);
    p.line(10, 6, 14, 10, WOLLE[1][1]);
    p.set(10, 6, WOLLE[1][4]);
  }, WOLLE[1]);
  // Korb mit Flechtmuster
  q.part((p) => {
    p.rrect(1, 9, 18, 10, BIR[2], 2);
    p.rect(0, 9, 20, 3, BIR[3]);
    p.rect(1, 9, 18, 1, BIR[4]).rect(0, 11, 20, 1, BIR[1]);
    for (let y = 13; y < 18; y += 2) for (let x = 2 + ((y >> 1) % 2) * 2; x < 18; x += 4) p.rect(x, y, 2, 1, BIR[1]);
    p.rect(2, 18, 16, 1, BIR[1]).rect(17, 12, 1, 6, BIR[1]);
  }, BIR);
  // Strickstück hängt über den Rand (wächst)
  if (len > 0) {
    q.part((p) => {
      const h = 2 * (len + 1);
      p.rect(18, 8, 4, h, WOLLE[2][2]).rect(18, 8, 1, h, WOLLE[2][3]).rect(21, 8, 1, h, WOLLE[2][1]);
      for (let y = 9; y < 8 + h; y += 2) p.set(19, y, WOLLE[2][1]).set(20, y + 1, WOLLE[2][1]);
      if (len > 2) p.rect(18, 12, 4, 2, WOLLE[0][2]).rect(18, 12, 1, 2, WOLLE[0][3]);
    }, WOLLE[2]);
  }
  return { s, pivot };
}
for (const [name, len] of [['', 0], ['.halb', 2], ['.voll', 4]]) {
  const f = strickkorb(len);
  add(N('strickkorb') + name, f.s, { pivot: f.pivot });
}

// ------------------------------------------------------------------ Keksdose 10×10
const KEKS_POS = [[2, 7], [5, 7], [3, 5], [6, 5], [4, 3]];
function keksdose(n) {
  const { s, q, pivot } = leinwand(10, 10, { t: 3 });
  // Glas
  q.part((p) => {
    p.rrect(3, 5, 14, 14, GLA[3], 2);
    p.rect(4, 17, 12, 1, GLA[2]).rect(15, 7, 1, 10, GLA[2]);
  }, GLA);
  // Kekse im Glas
  q.part((p) => {
    for (let i = 0; i < n; i++) {
      const [kx, ky] = KEKS_POS[i];
      p.rrect(2 * kx, 2 * ky, 4, 4, KEKS[2], 1);
      p.set(2 * kx + 1, 2 * ky, KEKS[3]).set(2 * kx + 2, 2 * ky + 2, WAL[1]).set(2 * kx + 3, 2 * ky + 3, KEKS[1]);
    }
  }, null);
  q.part((p) => { p.rect(5, 7, 1, 9, POR[4]).rect(6, 7, 1, 3, POR[4]); }, null);   // Glanzstreifen
  // Deckel mit Tupfen und Knauf
  q.part((p) => {
    p.rrect(8, -2, 4, 3, RAMPS.red[1], 1);
    p.rrect(0, 0, 20, 6, RAMPS.red[2], 1);
    p.rect(1, 0, 18, 1, RAMPS.red[3]).rect(1, 5, 18, 1, RAMPS.red[1]).set(9, -2, RAMPS.red[3]);
    p.rect(5, 2, 2, 2, CR[3]).rect(13, 2, 2, 2, CR[3]).set(9, 3, CR[3]);
  }, RAMPS.red);
  return { s, pivot };
}
for (const [name, n] of [['', 5], ['.halb', 4], ['.wenig', 2], ['.leer', 0]]) {
  const f = keksdose(n);
  add(N('keksdose') + name, f.s, { pivot: f.pivot });
}

// ------------------------------------------------------------------ Vogeluhr 10×14 (Wand)
function vogeluhr(offen, px) {
  const s = new Sprite(20, 28);
  // Gewichte an Ketten (Tannenzapfen)
  s.part((p) => {
    p.rect(4, 21, 1, 2, ST[2]).rect(16, 21, 1, 1, ST[2]);
    p.rrect(3, 23, 3, 5, WAL[2], 1).set(3, 24, WAL[3]).set(4, 26, WAL[1]);
    p.rrect(15, 22, 3, 4, WAL[2], 1).set(15, 23, WAL[3]).set(16, 24, WAL[1]);
  }, null);
  // Pendel
  s.part((p) => {
    p.line(10, 21, 10 + px, 24, W[1]);
    p.rrect(8 + 2 * px, 23, 4, 4, RAMPS.gold[2], 1);
    p.set(9 + 2 * px, 23, RAMPS.gold[4]).rect(10 + 2 * px, 26, 2, 1, RAMPS.gold[1]);
  }, RAMPS.gold);
  // Häuschen
  s.part((p) => {
    p.rect(3, 6, 14, 15, W[2]);
    p.rect(3, 6, 14, 1, W[3]).rect(3, 6, 1, 15, W[3]).rect(16, 6, 1, 15, W[1]).rect(3, 20, 14, 1, W[1]);
  }, W);
  // Dach mit Giebel
  s.part((p) => {
    p.poly([[10, 0], [19.5, 5.5], [19.5, 6.5], [0.5, 6.5], [0.5, 5.5]], WAL[2]);
    p.line(1, 5, 9, 0, WAL[3]).rect(1, 6, 18, 1, WAL[1]);
    p.set(9, 0, WAL[4]);
  }, WAL);
  // Türchen oder Vögelchen
  if (offen) {
    s.part((p) => {
      p.rrect(6, 7, 8, 5, RAMPS.yellow[2], 2);
      p.rect(7, 7, 4, 1, RAMPS.yellow[3]).rect(7, 11, 6, 1, RAMPS.yellow[1]);
      p.rect(14, 9, 2, 2, RAMPS.orange[2]).set(15, 10, RAMPS.orange[1]);
      p.eye(11, 8, { w: 1, h: 2 });
      p.set(8, 10, RAMPS.yellow[1]).set(9, 10, RAMPS.yellow[1]);   // Flügel
    }, RAMPS.yellow);
  } else {
    s.part((p) => {
      p.rrect(8, 8, 4, 4, WAL[1], 1);
      p.set(8, 9, WAL[2]).set(11, 10, RAMPS.gold[3]);
    }, WAL);
  }
  // rundes Zifferblatt ohne Ziffern, Mitte mit Messingknopf (der Zeiger kommt aus .zeiger.<n>)
  s.part((p) => {
    p.rrect(6, 12, 10, 9, CR[2], 3);
    p.rect(8, 12, 6, 1, CR[3]).rect(8, 20, 6, 1, CR[1]).rect(15, 14, 1, 5, CR[1]);
    p.rect(10, 16, 2, 2, RAMPS.gold[2]).set(10, 16, RAMPS.gold[4]);
  }, W);
  return s;
}
const PENDEL = [[0, 240], [1, 800], [0, 240], [-1, 800]];
for (const offen of [false, true]) {
  const st = offen ? 'offen' : 'zu';
  PENDEL.forEach(([px, d], i) => add(`${N('vogeluhr')}.${st}.${i}`, vogeluhr(offen, px), { tag: `${N('vogeluhr')}.${st}`, duration: d, logical: [10, 14] }));
}
// Stundenzeiger: 8 Richtungen wie ZEIGER in 10-dinge.js, Pivot = linke obere Ecke des Mittelpixels (x+5, y+8)
const ZEIGER = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
ZEIGER.forEach(([zx, zy], i) => {
  const s = new Sprite(8, 8);
  const cx = 3.5, cy = 3.5;
  const len = zx && zy ? 2 : 3;
  for (let t = 1; t <= len; t++) s.rect(zx > 0 ? 3 + t : zx < 0 ? 4 - t - 1 : 3, zy > 0 ? 3 + t : zy < 0 ? 4 - t - 1 : 3, zx ? 1 : 2, zy ? 1 : 2, 'ink');
  s.rect(3, 3, 2, 2, 'ink');
  add(`${N('vogeluhr')}.zeiger.${i}`, s, { pivot: { x: 3, y: 3 } });
});

// ------------------------------------------------------------------ Kachelofen 20×34
function kachelofen(warm, bake) {
  const { s, q, pivot } = leinwand(20, 34, { l: 2 });
  const glanz = warm ? RAMPS.orange[4] : GR[4];
  const kante = warm ? RAMPS.orange[3] : GR[3];
  // Kachelkörper
  q.part((p) => {
    p.rect(1, 9, 26, 52, GR[2]);
    const rows = [9, 19, 29, 39, 49, 59];
    rows.forEach((y0, r) => {
      const y1 = Math.min(61, y0 + 9);
      const joints = r % 2 ? [1, 10, 19, 28] : [1, 5, 14, 23, 28];
      for (let j = 0; j + 1 < joints.length; j++) {
        const x0 = joints[j], x1 = joints[j + 1] - 1;
        if (x1 - x0 < 1) continue;
        p.rect(x0, y0, x1 - x0, 1, GR[3]).rect(x0, y0, 1, y1 - y0, GR[3]);
        p.rect(x0, y1 - 1, x1 - x0, 1, GR[1]).rect(x1 - 1, y0, 1, y1 - y0, GR[1]);
        if (x1 - x0 > 3 && y1 - y0 > 4) {
          p.set(x0 + 1, y0 + 1, glanz).set(x0 + 2, y0 + 1, kante);
          if (warm) p.set(x0 + 1, y0 + 2, kante).set(x0 + 3, y0 + 1, kante);
        }
        if (j + 2 < joints.length) p.rect(x1, y0, 1, y1 - y0, GR[0]);
      }
      if (y1 < 61) p.rect(1, y1, 26, 1, GR[0]);
    });
  }, GR);
  // Kranz oben
  q.part((p) => {
    p.rect(-1, 3, 30, 6, GR[1]);
    p.rect(-1, 3, 30, 1, kante).rect(-1, 4, 30, 1, GR[2]).rect(-1, 8, 30, 1, GR[0]);
    p.set(0, 3, glanz);
  }, GR);
  // Bratapfelröhre mit zwei Äpfeln
  q.part((p) => {
    p.rect(7, 23, 14, 8, ST[2]);
    p.rect(7, 23, 14, 1, ST[3]).rect(8, 24, 12, 6, RAMPS.charcoal[2]).rect(8, 24, 12, 1, RAMPS.charcoal[1]);
  }, ST);
  q.part((p) => {
    const a = APFEL[bake >= 1 ? 2 : bake > 0.5 ? 1 : 0];
    kugel(p, 10.5, 27.5, 2, 2, a); kugel(p, 16.5, 27.5, 2, 2, a);
    p.set(10, 25, WAL[1]).set(16, 25, WAL[1]);
    if (bake >= 1) p.set(9, 26, CR[3]).set(15, 26, CR[3]);
  }, null);
  // Feuertür (zu) mit Griff; an: warmer Schlitz
  q.part((p) => {
    p.rect(9, 45, 10, 10, ST[2]);
    p.rect(9, 45, 10, 1, ST[3]).rect(9, 45, 1, 10, ST[3]).rect(9, 54, 10, 1, ST[1]).rect(18, 45, 1, 10, ST[1]);
    p.rect(11, 47, 6, 2, ST[1]);
    p.rect(16, 50, 2, 2, ST[4]).set(17, 51, ST[1]);
    if (warm) p.rect(11, 52, 6, 2, RAMPS.orange[2]).rect(12, 52, 4, 1, RAMPS.yellow[3]);
    else p.rect(11, 52, 6, 2, RAMPS.charcoal[2]);
  }, ST);
  // Sockel aus Stein
  q.part((p) => {
    p.rect(-1, 63, 30, 5, RAMPS.stone[2]);
    p.rect(-1, 63, 30, 1, RAMPS.stone[3]).rect(-1, 64, 30, 1, RAMPS.stone[1]).rect(-1, 67, 30, 1, RAMPS.stone[1]);
    p.set(0, 63, RAMPS.stone[4]);
  }, RAMPS.stone);
  // Ofenbank mit Kissen
  q.part((p) => {
    p.rect(36, 53, 3, 15, W[1]).rect(36, 53, 1, 15, W[2]);
    p.rect(24, 49, 16, 5, W[2]);
    p.rect(24, 49, 16, 1, W[3]).rect(24, 53, 16, 1, W[1]).set(25, 49, W[4]);
  }, W);
  q.part((p) => {
    p.rrect(28, 45, 10, 4, KIS[2], 1);
    p.rect(29, 45, 8, 1, KIS[4]).rect(29, 48, 8, 1, KIS[1]);
  }, KIS);
  return { s, pivot };
}
for (const [name, warm, bake] of [['', false, 0], ['.halb', false, 0.7], ['.fertig', false, 1], ['.an', true, 0], ['.an.halb', true, 0.7], ['.an.fertig', true, 1]]) {
  const f = kachelofen(warm, bake);
  add(N('kachelofen') + name, f.s, { pivot: f.pivot });
}

// ------------------------------------------------------------------ Hängematte 36×14
const STOFF = [RAMPS.red, CR, RAMPS.blue];
function haengematte(dx) {
  const s = new Sprite(72, 28);
  const sag = (x) => Math.round(7 * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - 8) / 56))));
  // Seile
  s.part((p) => {
    p.line(3, 3, 9 + 2 * dx, 7, CR[1]).line(3, 4, 9 + 2 * dx, 8, CR[0]);
    p.line(68, 3, 62 + 2 * dx, 7, CR[1]).line(68, 4, 62 + 2 * dx, 8, CR[0]);
  }, null);
  // Stoff mit Streifen, durchhängend
  s.part((p) => {
    for (let x = 8; x < 64; x++) {
      const y = 6 + sag(x), seg = Math.min(6, Math.floor((x - 8) / 8)), R = STOFF[seg % 3];
      p.rect(x + 2 * dx, y, 1, 6, R[2]).set(x + 2 * dx, y, R[3]).rect(x + 2 * dx, y + 6, 1, 2, RAMPS.red[1]);
      if ((x - 8) % 8 === 7) p.rect(x + 2 * dx, y + 1, 1, 5, R[1]);
    }
    for (let x = 12; x < 62; x += 8) p.set(x + 2 * dx, 7 + sag(x), CR[4]);
  }, RAMPS.red);
  // Pfosten
  s.part((p) => {
    for (const x of [0, 68]) {
      p.rect(x, 1, 4, 27, W[1]).rect(x, 1, 1, 27, W[2]).rect(x + 3, 1, 1, 27, WAL[1]);
      p.rrect(x - 1 + (x ? 0 : 1), 0, 4, 3, W[2], 1).set(x + (x ? 0 : 1), 0, W[4]);
    }
  }, W);
  return s;
}
add(N('haengematte'), haengematte(0), { logical: [36, 14] });
PENDEL.forEach(([dx], i) => add(`${N('haengematte')}.schaukeln.${i}`, haengematte(dx), { tag: `${N('haengematte')}.schaukeln`, duration: [290, 960, 290, 960][i], logical: [36, 14] }));

// ------------------------------------------------------------------ Memorytisch 20×12
const MOTIV = [RAMPS.red, RAMPS.yellow, RAMPS.green];
function motiv(p, x, y, i) {
  const m = i % 3;
  if (m === 0) { p.rect(x, y + 1, 2, 2, RAMPS.red[2]).set(x, y + 1, RAMPS.red[4]).set(x + 1, y, RAMPS.green[1]); }
  else if (m === 1) { p.rect(x, y + 1, 2, 2, RAMPS.yellow[2]).set(x, y + 1, RAMPS.yellow[4]).set(x - 1, y + 2, RAMPS.yellow[1]).set(x + 2, y + 1, RAMPS.yellow[1]).set(x + 1, y, RAMPS.yellow[1]); }
  else { p.rect(x, y + 1, 2, 2, RAMPS.green[2]).set(x + 1, y, RAMPS.green[2]).set(x, y + 1, RAMPS.green[3]).set(x, y + 3, RAMPS.green[1]); }
}
function memorytisch(zeig) {
  const s = new Sprite(40, 24);
  // Beine und Strebe
  s.part((p) => {
    p.rect(5, 12, 3, 12, W[1]).rect(32, 12, 3, 12, W[1]).rect(5, 12, 1, 12, W[2]).rect(32, 12, 1, 12, W[2]);
    p.rect(8, 18, 24, 2, W[1]).rect(8, 18, 24, 1, W[2]);
  }, W);
  // Platte
  s.part((p) => {
    p.rect(1, 7, 38, 4, W[2]);
    p.rect(1, 7, 38, 1, W[3]).rect(1, 10, 38, 1, W[1]).set(2, 7, W[4]);
  }, W);
  // Karten
  s.part((p) => {
    for (let i = 0; i < 6; i++) {
      const cx = 4 + 6 * i;
      if (i === zeig) {
        p.rect(cx, 0, 4, 6, POR[3]).rect(cx, 5, 4, 1, POR[1]);
        motiv(p, cx + 1, 1, i);
      } else {
        p.rect(cx, 3, 4, 3, RAMPS.blue[2]).rect(cx, 3, 4, 1, RAMPS.blue[3]).set(cx, 3, RAMPS.blue[4]).rect(cx, 5, 4, 1, RAMPS.blue[1]);
        p.set(cx + 2, 4, POR[3]);
      }
    }
  }, 'auto');
  return s;
}
add(N('memorytisch'), memorytisch(-1), { logical: [20, 12] });
for (let i = 0; i < 6; i++) add(`${N('memorytisch')}.karte${i}`, memorytisch(i), { logical: [20, 12] });

// ------------------------------------------------------------------ Gartenzwerg 10×12
function gartenzwerg(zwinkern) {
  const s = new Sprite(20, 24);
  const B = RAMPS.blue, H = RAMPS.skinPale, R = RAMPS.red;
  // Stiefel
  s.part((p) => { p.rrect(4, 21, 5, 3, WAL[2], 1).rrect(11, 21, 5, 3, WAL[2], 1).set(5, 21, WAL[3]).set(12, 21, WAL[3]); }, WAL);
  // Jacke mit Gürtel
  s.part((p) => {
    p.rrect(4, 11, 12, 11, B[2], 2);
    p.shadeShape(B[2], B, { depth: 1, highlight: 1 });
    p.rect(4, 17, 12, 2, WAL[2]).rect(9, 17, 2, 2, RAMPS.gold[3]);
    p.rrect(2, 12, 3, 5, B[2], 1).rrect(15, 12, 3, 5, B[1], 1);
    p.rect(2, 16, 3, 2, H[2]).rect(15, 16, 3, 2, H[2]);
  }, B);
  // Bart
  s.part((p) => {
    p.rrect(6, 11, 8, 6, POR[3], 2);
    p.rect(8, 16, 4, 2, POR[3]).rect(9, 17, 2, 2, POR[2]);
    p.rect(7, 12, 1, 3, POR[4]).set(12, 14, POR[1]).set(10, 17, POR[1]);
  }, POR);
  // Gesicht
  s.part((p) => {
    p.rect(6, 7, 8, 5, H[2]).rect(6, 7, 8, 1, H[3]);
    if (zwinkern) p.eye(7, 9, { w: 2, h: 2 }).rect(11, 10, 2, 1, 'ink').set(13, 9, 'ink');
    else p.eye(7, 9, { w: 2, h: 2 }).eye(11, 9, { w: 2, h: 2 });
    p.rect(9, 10, 2, 2, 'cheek').set(9, 10, H[4]);
    p.set(7, 10, 'cheek').set(13, 10, 'cheek');
  }, H);
  // Zipfelmütze
  s.part((p) => {
    p.poly([[3, 7.5], [17, 7.5], [13, 1], [12.5, -0.5]], R[2]);
    p.rect(3, 6, 14, 2, R[2]);
    p.rect(4, 6, 12, 1, R[3]).rect(4, 7, 12, 1, R[1]);
    p.set(9, 4, R[4]).set(8, 5, R[3]).set(10, 3, R[3]);
  }, R);
  return s;
}
add(N('gartenzwerg'), gartenzwerg(false), { logical: [10, 12] });
add(`${N('gartenzwerg')}.zwinkern`, gartenzwerg(true), { logical: [10, 12] });

// ------------------------------------------------------------------ Apfelbaum 40×64 (Laub = Themenfarbe)
const AEPFEL = [[8, 14], [27, 10], [16, 22], [31, 20], [11, 27], [22, 15]];
function apfelbaum(n) {
  const s = new Sprite(80, 128);
  // Stamm mit Wurzeln und Ast
  s.part((p) => {
    p.poly([[33, 70], [47, 70], [46, 123], [50, 128], [30, 128], [34, 123]], W[1]);
    p.poly([[34, 80], [22, 72], [24, 69], [36, 76]], W[1]);
    p.rect(36, 70, 3, 52, W[2]).rect(38, 74, 1, 40, W[3]);
    p.rect(44, 72, 2, 50, WAL[1]);
    p.set(40, 90, WAL[1]).set(40, 91, WAL[1]).set(37, 104, WAL[1]).set(42, 112, WAL[1]);
  }, W);
  // Krone aus Laubbüscheln, von hinten nach vorn je mit Licht oben links (Laub = RAMPS.green, Themenfarbe)
  const BUSCH = Object.freeze([GR[0], GR[1], GR[2], GR[2], GR[3]]);
  s.part((p) => {
    for (const [cx, cy, rx, ry] of [
      [40, 12, 17, 11], [22, 26, 15, 13], [58, 25, 16, 13], [40, 30, 18, 14],
      [14, 44, 12, 11], [66, 43, 12, 11], [28, 48, 15, 12], [53, 48, 15, 12], [40, 56, 16, 8],
    ]) p.shadeEllipse(cx, cy, rx, ry, BUSCH);
    p.dither(12, 59, 56, 3, GR[1], { only: GR[2] });
    p.set(30, 5, GR[4]).set(31, 5, GR[4]).set(29, 6, GR[4]).set(12, 21, GR[4]).set(13, 20, GR[4]);
  }, GR);
  // Äpfel
  s.part((p) => {
    for (let i = 0; i < n; i++) {
      const [ax, ay] = AEPFEL[i];
      kugel(p, 2 * ax + 2.5, 2 * ay + 3, 2.5, 2.5, RAMPS.red);
      p.set(2 * ax + 3, 2 * ay, RAMPS.walnut[1]);
    }
  }, null);
  return s;
}
for (const [name, n] of [['', 6], ['.halb', 4], ['.wenig', 2], ['.leer', 0]]) add(N('apfelbaum') + name, apfelbaum(n), { logical: [40, 64] });

// ------------------------------------------------------------------ Bett 44×16 (Flickendecke)
const PATCH = [RAMPS.pink, RAMPS.yellow, RAMPS.teal, RAMPS.lilac];
function bett() {
  const { s, q, pivot } = leinwand(44, 16, { t: 3 });
  // Fußteil
  q.part((p) => {
    p.rect(79, 11, 8, 21, W[2]).rect(79, 11, 1, 21, W[3]).rect(86, 11, 1, 21, W[1]);
    p.rrect(78, 9, 10, 3, W[2], 1).rect(79, 9, 8, 1, W[3]);
  }, W);
  // Rahmen und Beine
  q.part((p) => {
    p.rect(10, 26, 4, 6, W[1]).rect(74, 26, 4, 6, W[1]).rect(10, 26, 1, 6, W[2]).rect(74, 26, 1, 6, W[2]);
    p.rect(8, 17, 72, 9, W[2]);
    p.rect(8, 17, 72, 1, W[3]).rect(8, 25, 72, 1, W[1]);
    p.rect(10, 20, 68, 1, W[1]).rect(10, 21, 68, 1, W[3]);
  }, W);
  // Laken und Kopfkissen
  q.part((p) => {
    p.rect(10, 15, 68, 3, POR[2]).rect(10, 15, 68, 1, POR[3]);
    p.rrect(10, 9, 15, 7, POR[3], 2);
    p.rect(12, 9, 10, 1, POR[4]).rect(11, 14, 13, 1, POR[1]).set(23, 12, POR[1]);
  }, POR);
  // Flickendecke
  q.part((p) => {
    for (let i = 0; i < 7; i++) {
      const R = PATCH[i % 4], x = 24 + 8 * i;
      p.rect(x, 10, 8, 8, R[2]).rect(x, 10, 8, 1, R[3]);
      if (i % 2) p.pattern(x + 1, 12, 6, 5, R[3], { kind: 'dots', step: 3 });
      else p.set(x + 3, 13, R[4]).set(x + 4, 14, R[1]);
      p.rect(x + 7, 11, 1, 7, R[1]);
    }
    p.rect(24, 18, 55, 2, RAMPS.lilac[1]).rect(24, 18, 55, 1, RAMPS.lilac[2]);
  }, RAMPS.lilac);
  // Kopfteil mit Knauf
  q.part((p) => {
    p.rect(1, 1, 8, 31, W[2]);
    p.rect(1, 1, 1, 31, W[3]).rect(8, 1, 1, 31, W[1]).rect(3, 4, 4, 1, W[3]).rect(3, 10, 4, 1, W[1]);
    p.rrect(2, -2, 6, 4, W[2], 1).set(3, -2, W[4]).rect(3, -1, 4, 1, W[3]);
  }, W);
  return { s, pivot };
}
{ const f = bett(); add(N('bett'), f.s, { pivot: f.pivot }); }

// ------------------------------------------------------------------ Waschtisch 14×20
function waschtisch(offen) {
  const { s, q, pivot } = leinwand(14, 20, { l: 2, r: 2 });
  // Kommode
  q.part((p) => {
    p.rect(1, 18, 26, 22, W[2]);
    p.rect(1, 18, 26, 1, W[3]).rect(1, 18, 1, 22, W[3]).rect(26, 18, 1, 22, W[1]);
    p.rect(13, 20, 1, 18, W[1]).rect(14, 20, 1, 18, W[3]);
    p.rect(3, 20, 9, 1, W[1]).rect(16, 20, 9, 1, W[1]);
    p.rect(9, 27, 2, 2, WAL[1]).rect(17, 27, 2, 2, WAL[1]).set(9, 27, W[4]).set(17, 27, W[4]);
    p.rect(2, 38, 24, 2, W[1]);
  }, W);
  // Marmorplatte
  q.part((p) => {
    p.rect(-1, 15, 30, 3, POR[2]);
    p.rect(-1, 15, 30, 1, POR[3]).rect(-1, 17, 30, 1, POR[1]);
  }, POR);
  // Waschschüssel mit blauem Rand
  q.part((p) => {
    p.poly([[1, 9], [17, 9], [14, 14.5], [4, 14.5]], POR[2]);
    p.rect(1, 9, 16, 1, POR[3]).rect(3, 10, 12, 1, POR[1]).rect(2, 12, 14, 2, RAMPS.blue[2]).rect(3, 12, 12, 1, RAMPS.blue[3]);
    p.rect(5, 14, 8, 1, POR[1]).set(2, 9, POR[4]);
    if (offen) p.rect(4, 10, 10, 1, RAMPS.water[2]).set(6, 10, RAMPS.water[4]);
  }, POR);
  // Krug
  q.part((p) => {
    p.rect(24, 5, 2, 1, POR[2]).rect(25, 6, 1, 4, POR[2]);
    p.rrect(18, 2, 7, 13, POR[2], 2);
    p.rect(19, 2, 5, 1, POR[3]).rect(19, 3, 1, 10, POR[4]).rect(23, 4, 1, 9, POR[1]);
    p.rect(18, 7, 7, 2, RAMPS.blue[2]).rect(18, 7, 7, 1, RAMPS.blue[3]);
    p.rect(16, 2, 2, 2, POR[2]);
  }, POR);
  if (offen) {
    q.part((p) => {
      p.rect(14, 4, 2, 7, RAMPS.water[2]).rect(14, 4, 1, 7, RAMPS.water[3]);
      p.set(12, 9, RAMPS.water[3]).set(17, 8, RAMPS.water[3]);
    }, null);
  }
  return { s, pivot };
}
for (const [name, offen] of [['', false], ['.offen', true]]) {
  const f = waschtisch(offen);
  add(N('waschtisch') + name, f.s, { pivot: f.pivot });
}

// ------------------------------------------------------------------ Stubenlampe 10×7 (Decke)
function stubenlampe(an) {
  const s = new Sprite(20, 14);
  const R = an ? RAMPS.lamp : SCHIRM;
  s.rect(10, 0, 2, 4, 'inkSoft').set(10, 0, ST[2]);
  if (an) s.part((p) => { p.rect(8, 10, 6, 2, RAMPS.lamp[4]); }, null);
  s.part((p) => {
    p.poly([[6, 3.5], [16, 3.5], [19.5, 11.5], [2.5, 11.5]], R[2]);
    p.rect(7, 4, 8, 1, R[an ? 4 : 3]).line(6, 5, 4, 9, R[an ? 4 : 3]);
    p.rect(3, 10, 16, 1, R[1]).line(16, 5, 18, 9, R[1]);
    p.rect(4, 7, 14, 1, an ? R[3] : RAMPS.coral[2]);
    if (an) p.rect(4, 11, 15, 1, RAMPS.lamp[4]);
  }, an ? RAMPS.lamp : SCHIRM);
  // Fransen
  for (const fx of [3, 7, 11, 15, 18]) s.rect(fx, 12, 1, 2, an ? RAMPS.lamp[1] : RAMPS.coral[1]);
  return s;
}
add(N('stubenlampe'), stubenlampe(false), { logical: [10, 7] });
add(`${N('stubenlampe')}.an`, stubenlampe(true), { logical: [10, 7] });

// ------------------------------------------------------------------ Laterne 10×26
function laterne(an, nacht) {
  const s = new Sprite(20, 52);
  // Mast und Fuß
  s.part((p) => {
    p.rect(8, 18, 4, 31, ST[1]).rect(8, 18, 1, 31, ST[2]).rect(11, 18, 1, 31, ST[0]);
    p.rect(9, 22, 2, 1, ST[2]).rect(9, 30, 2, 1, ST[0]);
    p.rrect(4, 48, 12, 4, ST[1], 1).rect(5, 48, 10, 1, ST[2]);
  }, ST);
  // Gehäuse mit Glas
  s.part((p) => {
    p.rect(4, 5, 12, 12, ST[1]);
    if (an) {
      p.rect(5, 6, 10, 10, RAMPS.lamp[2]);
      p.rect(8, 8, 4, 5, RAMPS.lamp[4]).rect(9, 9, 2, 3, 'glint');
      p.rect(5, 6, 10, 1, RAMPS.lamp[3]).rect(5, 15, 10, 1, RAMPS.lamp[1]);
    } else if (nacht) {
      p.rect(5, 6, 10, 10, 'glassNight').rect(5, 6, 2, 3, RAMPS.night[3]);
    } else {
      p.rect(5, 6, 10, 10, GLA[2]).rect(5, 6, 10, 1, GLA[3]).rect(5, 6, 1, 10, GLA[3]).rect(6, 7, 1, 3, GLA[4]).rect(13, 6, 2, 10, GLA[1]);
    }
    p.rect(9, 6, 2, 10, ST[1]).rect(4, 16, 12, 2, ST[1]).rect(4, 16, 12, 1, ST[2]);
  }, ST);
  // Dach mit Knauf
  s.part((p) => {
    p.poly([[10, 1.5], [18.5, 5.5], [1.5, 5.5]], ST[1]);
    p.rect(2, 4, 16, 2, ST[1]).rect(3, 4, 14, 1, ST[2]).line(4, 3, 9, 1, ST[3]);
    p.rect(9, -1, 2, 2, ST[2]).set(9, 0, ST[3]);
  }, ST);
  return s;
}
add(N('laterne'), laterne(false, false), { logical: [10, 26] });
add(`${N('laterne')}.aus.nacht`, laterne(false, true), { logical: [10, 26] });
add(`${N('laterne')}.an`, laterne(true, false), { logical: [10, 26] });

// ------------------------------------------------------------------ Hand-Dinge (Pivot = Handpunkt)
// Rahmen: logischer Bereich (x0, y0, w, h) relativ zum Handpunkt, 1 px Rand für den Umriss
function ding(lx0, ly0, lw, lh) {
  const s = new Sprite(2 * lw + 2, 2 * lh + 2);
  return { s, q: off(s, 1, 1), pivot: { x: 1 - 2 * lx0, y: 1 - 2 * ly0 } };
}
{ // Schal (zusammengelegt): rot, gelbe Streifen, blaue Fransen
  const { s, q, pivot } = ding(-1, -3, 3, 8);
  q.part((p) => {
    p.rect(0, 0, 6, 14, WOLLE[0][2]).rect(0, 0, 1, 14, WOLLE[0][3]).rect(5, 0, 1, 14, WOLLE[0][1]);
    p.rect(0, 4, 6, 2, WOLLE[2][2]).rect(0, 10, 6, 2, WOLLE[2][2]).rect(0, 4, 1, 2, WOLLE[2][3]).rect(0, 10, 1, 2, WOLLE[2][3]);
    p.rect(0, 14, 2, 2, WOLLE[1][2]).rect(4, 14, 2, 2, WOLLE[1][2]);
  }, WOLLE[0]);
  add(`item.${N('schal')}`, s, { pivot });
}
function teller(p, x, w, y) { p.rrect(x, y, w, 2, POR[3], 1).rect(x + 1, y + 1, w - 2, 1, POR[1]); }
{ // Kuchen auf dem Teller
  const { s, q, pivot } = ding(-4, -5, 9, 6);
  q.part((p) => {
    teller(p, 0, 18, 10);
    p.rect(2, 2, 14, 8, TEIG[2]).rect(2, 2, 1, 8, TEIG[3]).rect(15, 2, 1, 8, TEIG[1]);
    p.rect(2, 2, 14, 2, GUSS[3]).rect(2, 4, 14, 1, GUSS[2]).set(3, 2, GUSS[4]);
    for (let x = 3; x < 15; x += 3) p.set(x, 4, GUSS[3]);
    p.rect(2, 6, 14, 2, CR[3]).rect(15, 6, 1, 2, CR[1]);
    kugel(p, 8.5, 1, 1.5, 1.5, RAMPS.red);
    p.set(4, 2, CR[4]);
  }, TEIG);
  add(`item.${N('kuchen')}`, s, { pivot });
}
{ // Kuchenstück
  const { s, q, pivot } = ding(-2, -4, 5, 5);
  q.part((p) => {
    teller(p, 0, 10, 8);
    p.rect(2, 2, 6, 6, TEIG[2]).rect(7, 2, 1, 6, TEIG[1]);
    p.rect(2, 2, 6, 2, GUSS[3]).set(2, 2, GUSS[4]).rect(2, 5, 6, 1, CR[3]);
    p.rect(4, 0, 2, 2, RAMPS.red[2]).set(4, 0, RAMPS.red[4]);
  }, TEIG);
  add(`item.${N('kuchenstueck')}`, s, { pivot });
}
{ // Apfel
  const { s, q, pivot } = ding(-1, -3, 3, 4);
  q.part((p) => {
    kugel(p, 2.5, 4.5, 2.5, 2.5, RAMPS.red);
    p.set(3, 1, WAL[1]).set(3, 0, WAL[1]).set(4, 0, GR[2]).set(5, 0, GR[3]);
  }, RAMPS.red);
  add(`item.${N('apfel')}`, s, { pivot });
}
{ // Bratapfel auf dem Teller (mit Dampf)
  const { s, q, pivot } = ding(-2, -5, 5, 6);
  q.part((p) => {
    teller(p, 0, 10, 10);
    kugel(p, 4.5, 7, 2.5, 2.5, APFEL[2]);
    p.set(3, 5, CR[3]).rect(4, 3, 2, 2, WAL[1]);
  }, APFEL[2]);
  q.part((p) => { p.set(6, 0, CR[3]).set(7, 1, CR[3]).set(6, 2, CR[3]); }, null);
  add(`item.${N('bratapfel')}`, s, { pivot });
}
{ // Keks
  const { s, q, pivot } = ding(-1, -2, 3, 3);
  q.part((p) => {
    p.rrect(0, 0, 6, 6, KEKS[2], 2);
    p.set(1, 1, KEKS[3]).set(2, 1, KEKS[4]).set(3, 3, WAL[1]).set(1, 4, WAL[1]).set(4, 2, WAL[1]).rect(2, 5, 3, 1, KEKS[1]).set(5, 3, KEKS[1]);
  }, KEKS);
  add(`item.${N('keks')}`, s, { pivot });
}

// ------------------------------------------------------------------ Pose-Overlays
{ // Strickstück (gelb) mit Maschen, Pivot = linke obere Ecke
  const s = new Sprite(8, 6);
  s.part((p) => {
    p.rect(1, 1, 6, 4, WOLLE[2][2]).rect(1, 1, 6, 1, WOLLE[2][3]);
    p.set(2, 3, WOLLE[2][1]).set(4, 2, WOLLE[2][1]).set(6, 3, WOLLE[2][1]).set(3, 4, WOLLE[2][1]);
  }, WOLLE[2]);
  add(`pose.${N('stricken')}.over`, s, { pivot: { x: 1, y: 1 } });
  const n = new Sprite(2, 10);   // Nadel mit Perle (dünn, ohne Umriss)
  n.rect(0, 0, 2, 2, RAMPS.red[2]).set(0, 0, RAMPS.red[4]).rect(0, 2, 1, 8, ST[3]).rect(1, 2, 1, 8, ST[2]);
  add(`pose.${N('stricken')}.over.nadel`, n, { pivot: { x: 0, y: 8 } });
}
{ // offenes Bilderbuch 15×4 logisch, Bilder statt Schrift
  const s = new Sprite(32, 10);
  s.part((p) => {
    p.rect(1, 1, 30, 8, RAMPS.red[2]).rect(1, 8, 30, 1, RAMPS.red[1]);
    p.rect(3, 1, 12, 6, CR[3]).rect(17, 1, 12, 6, CR[3]);
    p.rect(3, 6, 12, 1, CR[1]).rect(17, 6, 12, 1, CR[1]).rect(14, 1, 1, 6, CR[1]).rect(17, 1, 1, 6, CR[2]);
    p.rect(15, 1, 2, 8, RAMPS.red[1]);
    // links ein Apfel, rechts eine Sonne über grüner Wiese
    p.rect(6, 3, 3, 3, RAMPS.red[2]).set(6, 3, RAMPS.red[4]).set(8, 2, GR[2]);
    p.rect(23, 2, 3, 3, RAMPS.yellow[2]).set(23, 2, RAMPS.yellow[4]);
    p.rect(18, 5, 10, 1, GR[2]).rect(4, 5, 10, 1, GR[3]);
  }, RAMPS.red);
  add(`pose.${N('vorlesen')}.over`, s, { pivot: { x: 1, y: 1 } });
}

// ------------------------------------------------------------------ Figurenteile: Brille, Dutt, Schal
const KOPF = { k8: [8, 7], k9: [9, 8], k10: [10, 9] };
for (const [k, [hw, hh]] of Object.entries(KOPF)) {
  // Brille: nach rechts schauend (d = 1), Linsen um die Augen aus face() in 41-figuren.js
  const narrow = hw <= 8, d = 1;
  const ex1 = (narrow ? 1 : 2) + d, ex2 = hw - (narrow ? 3 : 4) + d, ey = Math.floor(hh / 2);
  const s = new Sprite(2 * hw + 4, 2 * ey + 6);
  const q = off(s, 2, 0);
  const lw = 2 * (ex2 - ex1) >= 8 ? 6 : 5;
  const rim = 'inkSoft';
  for (const e of [ex1, ex2]) {
    const x0 = 2 * e - 1 - (lw === 5 && e === ex2 ? 0 : 0);
    q.rrect(x0, 2 * ey - 3, lw, 6, rim, 1);
    q.rect(x0 + 1, 2 * ey - 2, lw - 2, 4, null);
    q.set(x0 + 1, 2 * ey - 2, GLA[3]);
  }
  const l1 = 2 * ex1 - 1, r2 = 2 * ex2 - 1 + lw - 1;
  q.rect(l1 + lw, 2 * ey - 2, Math.max(0, 2 * ex2 - 1 - (l1 + lw)), 1, rim);   // Steg
  q.rect(-1, 2 * ey - 2, l1 + 1, 1, rim);                                        // Bügel hinten
  q.rect(r2 + 1, 2 * ey - 2, 2 * hw - r2 - 1, 1, rim);                           // Bügel vorn
  add(`fig.zub.${k}.${N('brille')}`, s, { pivot: { x: 2 + hw, y: 0 } });   // Pivot = Kopfmitte oben (hx + hw/2, headTop), Konvention der Kopfteile, die der Kern setzt (plan/04 §6.2, hd-int)

  // Dutt: Haarkappe, Strähnen seitlich, Knoten oben; Schlüsselrampe HAAR
  const h = new Sprite(2 * hw + 6, 20);
  const r = off(h, 3, 11);   // Ursprung = Kopf oben links (hx, hy)
  const mid = hw;   // Mitte in Sprite-px
  r.part((p) => {    // Knoten oben
    const bx = 2 * (Math.floor(hw / 2) - 2);
    p.ellipse(bx + 3.5, -7, 4, 3.2, HAAR[2]);
    p.shadeShape(HAAR[2], HAAR, { depth: 1, highlight: 1 });
    p.line(bx + 2, -9, bx + 5, -6, HAAR[1]).set(bx + 2, -8, HAAR[4]).set(bx + 3, -9, HAAR[4]);
  }, HAAR);
  r.part((p) => {    // Kappe mit Mittelscheitel, seitlich tiefer, Strähnen an den Schläfen
    for (let x = 0; x < 2 * hw; x++) {
      const yb = 1 + Math.round((2.2 * Math.abs(x + 0.5 - mid)) / mid);
      p.rect(x, -3, 1, yb + 4, HAAR[2]);
    }
    p.rect(2, -4, 2 * hw - 4, 1, HAAR[2]);
    p.rect(-2, 2, 3, 6, HAAR[2]).rect(2 * hw - 1, 2, 3, 6, HAAR[2]);
    p.shadeShape(HAAR[2], HAAR, { depth: 1, highlight: 1 });
    p.rect(mid - 1, -4, 1, 4, HAAR[1]);
    for (let i = 0; i < Math.floor(hw / 3); i++) {
      p.set(mid - 4 - 3 * i, -2 + i, HAAR[1]).set(mid + 2 + 3 * i, -2 + i, HAAR[1]);
      p.set(mid - 3 - 3 * i, -3 + i, HAAR[3]).set(mid + 3 + 3 * i, -3 + i, HAAR[3]);
    }
    p.rect(3, -3, 3, 1, HAAR[4]);
  }, HAAR);
  add(`fig.haar.${k}.${N('dutt')}.vorn`, h, { pivot: { x: 3 + hw, y: 11 } });   // Pivot = Kopfmitte oben (hx + hw/2, headTop), Konvention der Kopfteile, die der Kern setzt (plan/04 §6.2, hd-int)
}
// Schal am Hals je Rumpfklasse und Wollfarbe; Pivot = (F.x, F.bodyTop)
const RUMPF = { b6x3: [6, 3], b6x4: [6, 4], b7x5: [7, 5], b8x7: [8, 7], b8x8: [8, 8] };
for (const [b, [bw, bh]] of Object.entries(RUMPF)) {
  const half = Math.floor(bw / 2), tail = Math.min(4, bh - 1);
  for (let f = 0; f < 4; f++) {
    const R = WOLLE[f];
    const s = new Sprite(2 * (bw + 2) + 2, 2 * (2 + tail) + 2);
    const q = off(s, 1, 1);   // Ursprung = linke obere Ecke des Schals (x - half - 1, bodyTop)
    q.part((p) => {
      p.rrect(0, 0, 2 * (bw + 2), 4, R[2], 1);
      p.rect(1, 0, 2 * (bw + 2) - 2, 1, R[3]).rect(1, 3, 2 * (bw + 2) - 2, 1, R[1]);
      for (let x = 3; x < 2 * (bw + 2) - 2; x += 3) p.set(x, 1, R[1]).set(x, 2, R[3]);
      p.rect(2, 0, 3, 1, R[4]);
      const tx = 2 * (half + 2);
      p.rect(tx, 3, 4, 2 * tail, R[2]).rect(tx, 3, 1, 2 * tail, R[3]).rect(tx + 3, 3, 1, 2 * tail, R[1]);
      if (tail >= 3) p.rect(tx, 7, 4, 1, R[4]);
      p.set(tx, 2 + 2 * tail, R[1]).set(tx + 2, 2 + 2 * tail, R[1]);
    }, R);
    add(`fig.hals.${b}.${N('schal')}.v${f}`, s, { pivot: { x: 1 + 2 * (half + 1), y: 1 } });
  }
}

// ------------------------------------------------------------------ Partikel (Pivot = Partikelpunkt)
WOLLE.forEach((R, i) => {
  const s = new Sprite(8, 8);
  s.part((p) => {
    kugel(p, 4.5, 3, 2.5, 2.5, R);
    p.line(3, 2, 6, 5, R[1]).set(3, 1, R[4]);
  }, R);
  s.set(0, 6, R[2]).set(1, 6, R[2]).set(2, 7, R[1]);
  add(`p.${N('knaeuel')}.${i}`, s, { pivot: { x: 4, y: 3 } });
});
{
  const s = new Sprite(8, 8);
  s.part((p) => { p.rrect(1, 1, 6, 6, KEKS[2], 2); p.set(2, 2, KEKS[4]).set(4, 3, WAL[1]).set(2, 5, WAL[1]).rect(3, 6, 3, 1, KEKS[1]); }, KEKS);
  add(`p.${N('keks')}`, s, { pivot: { x: 3, y: 3 } });
  const m = new Sprite(8, 8);
  m.part((p) => { p.rrect(1, 1, 6, 6, RAMPS.gold[2], 2).rect(2, 6, 4, 1, RAMPS.gold[1]).rect(6, 2, 1, 4, RAMPS.gold[1]).rect(2, 1, 3, 1, RAMPS.gold[3]).set(2, 2, 'glint').rect(4, 3, 1, 2, RAMPS.gold[1]); }, RAMPS.gold);
  add(`p.${N('muenze')}`, m, { pivot: { x: 3, y: 3 } });
}
for (let k = 0; k < 3; k++) {
  const s = new Sprite(10, 10);
  s.rrect(0, 0, 10, 10, CR[3], 2).rect(1, 9, 8, 1, CR[1]).rect(9, 1, 1, 8, CR[1]);
  if (k === 0) { kugel(s, 4.5, 5, 2.5, 2.5, RAMPS.red); s.set(5, 2, WAL[1]).set(6, 2, GR[2]); }
  else if (k === 1) { s.circle(4.5, 4.5, 2, RAMPS.yellow[2]).set(4, 1, RAMPS.yellow[1]).set(4, 8, RAMPS.yellow[1]).set(1, 4, RAMPS.yellow[1]).set(8, 4, RAMPS.yellow[1]).set(3, 3, RAMPS.yellow[4]); }
  else { s.poly([[2, 7.5], [4, 2], [8, 1.5], [7, 6]], GR[2]); s.line(2, 7, 6, 3, GR[1]).set(5, 2, GR[3]); }
  add(`p.${N('bild')}.${k}`, s, { pivot: { x: 4, y: 4 } });
}

// ------------------------------------------------------------------ Symbole 14×14
{ // Münze
  const s = new Sprite(14, 14);
  s.part((p) => {
    kugel(p, 6.5, 6.5, 5.5, 5.5, RAMPS.gold);
    p.circle(6.5, 6.5, 3, RAMPS.gold[2]).set(4, 4, RAMPS.gold[4]).set(5, 3, RAMPS.gold[4]);
    p.rect(6, 4, 2, 6, RAMPS.gold[1]).set(6, 4, RAMPS.gold[3]);
    p.set(3, 2, 'glint');
  }, RAMPS.gold);
  add(`icon.${N('muenze')}`, s);
}
{ // Buch (offen)
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(1, 3, 12, 9, RAMPS.red[2]).rect(1, 11, 12, 1, RAMPS.red[1]);
    p.rect(2, 3, 4, 7, CR[3]).rect(8, 3, 4, 7, CR[3]).rect(6, 3, 2, 9, RAMPS.red[1]);
    p.rect(3, 5, 2, 2, RAMPS.red[2]).set(4, 4, GR[2]).rect(9, 5, 2, 2, RAMPS.yellow[2]).rect(8, 9, 4, 1, GR[2]).rect(2, 9, 4, 1, GR[2]);
  }, RAMPS.red);
  add(`icon.${N('buch')}`, s);
}
{ // Kuchen
  const s = new Sprite(14, 14);
  s.part((p) => {
    teller(p, 0, 14, 11);
    p.rect(2, 4, 10, 7, TEIG[2]).rect(11, 4, 1, 7, TEIG[1]);
    p.rect(2, 3, 10, 2, GUSS[3]).rect(3, 2, 8, 1, GUSS[3]).set(3, 3, GUSS[4]);
    p.rect(2, 7, 10, 1, GUSS[2]).rect(2, 9, 10, 1, CR[3]);
    p.rect(6, 0, 2, 2, RAMPS.red[2]).set(6, 0, RAMPS.red[4]);
  }, TEIG);
  add(`icon.${N('kuchen')}`, s);
}
{ // Sticker Schal
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rrect(0, 3, 14, 5, WOLLE[0][2], 1).rect(1, 3, 12, 1, WOLLE[0][3]).rect(1, 7, 12, 1, WOLLE[0][1]);
    p.rect(4, 3, 2, 5, WOLLE[2][2]).rect(9, 7, 4, 6, WOLLE[0][2]).rect(9, 9, 4, 1, WOLLE[2][2]).rect(12, 7, 1, 6, WOLLE[0][1]);
    p.set(9, 13, WOLLE[1][2]).set(11, 13, WOLLE[1][2]);
  }, WOLLE[0]);
  add(`icon.${N('schal')}`, s);
}
{ // Sticker Memory
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(0, 0, 6, 8, RAMPS.blue[2]).rect(0, 0, 6, 1, RAMPS.blue[3]).rect(5, 1, 1, 7, RAMPS.blue[1]).set(2, 3, CR[3]).set(3, 4, CR[3]);
  }, RAMPS.blue);
  s.part((p) => {
    p.rect(7, 4, 6, 9, CR[3]).rect(12, 4, 1, 9, CR[1]).rect(7, 12, 6, 1, CR[1]);
    kugel(p, 9.5, 8.5, 1.5, 1.5, RAMPS.red); p.set(10, 6, GR[2]);
  }, CR);
  add(`icon.${N('memory')}`, s);
}
{ // Ortsleiste: Omas Gesicht mit Dutt und Brille
  const s = new Sprite(14, 14);
  const H = RAMPS.skin === undefined ? RAMPS.skinPale : RAMPS.skinPale, HR = RAMPS.hairWhite;
  s.part((p) => {
    p.rrect(1, 4, 12, 10, H[2], 3);
    p.rect(2, 11, 2, 1, 'cheek').rect(10, 11, 2, 1, 'cheek');
    p.eye(4, 8, { w: 1, h: 2 }).eye(9, 8, { w: 1, h: 2 });
    p.set(6, 12, 'ink').set(7, 12, 'ink').set(5, 11, 'ink').set(8, 11, 'ink');
  }, RAMPS.skinPale);
  s.part((p) => {
    p.rrect(1, 3, 12, 4, HR[2], 1).rect(5, 0, 4, 3, HR[2]);
    p.rect(2, 3, 9, 1, HR[3]).set(5, 0, HR[4]).rect(1, 6, 1, 3, HR[2]).rect(12, 6, 1, 3, HR[2]);
  }, HR);
  s.rect(3, 7, 3, 1, 'inkSoft').rect(8, 7, 3, 1, 'inkSoft').rect(6, 7, 2, 1, 'inkSoft');
  add(`icon.${N('omahaus')}`, s);
}

// ------------------------------------------------------------------ Schreiben, Vorschau
sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  sheet.preview(join(dir, `${ID}.png`), { scale: 3, cols: 6 });
  // Figurenteile auf einem Probekopf (k10 Haut, weißes Haar statt Schlüsselrampe), damit man sie beurteilen kann
  const probe = [];
  for (const [k, [hw, hh]] of Object.entries(KOPF)) {
    const s = new Sprite(40, 40);
    const hx = 10, hy = 12;
    s.rect(hx - 1, hy - 1, 2 * hw + 2, 2 * hh + 2, 'ink').rect(hx, hy, 2 * hw, 2 * hh, RAMPS.skin[2]);
    const ey = hy + 2 * Math.floor(hh / 2), d = 1, narrow = hw <= 8;
    const e1 = hx + 2 * ((narrow ? 1 : 2) + d), e2 = hx + 2 * (hw - (narrow ? 3 : 4) + d);
    s.eye(e1, ey - 2, { w: 2, h: 3 }).eye(e2 + 1, ey - 2, { w: 2, h: 3 });
    const hair = vorschau.find(([n]) => n === `fig.haar.${k}.${N('dutt')}.vorn`)[1].clone();
    for (let i = 0; i < 5; i++) hair.replace(HAAR[i], RAMPS.hairWhite[i]);
    s.blit(hair, hx - 3, hy - 11);
    s.blit(vorschau.find(([n]) => n === `fig.zub.${k}.${N('brille')}`)[1], hx - 2, hy);
    s.rect(hx, hy + 2 * hh + 1, 16, 14, RAMPS.lilac[2]);
    s.blit(vorschau.find(([n]) => n === `fig.hals.b8x8.${N('schal')}.v0`)[1], hx + 8 - 11, hy + 2 * hh + 1 - 1);
    probe.push(s);
  }
  console.log('Probekopf:', contactSheet(join(dir, `${ID}-probe.png`), probe, { scale: 6, cols: 3, night: false }));
}
