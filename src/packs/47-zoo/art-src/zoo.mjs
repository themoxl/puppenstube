// HD-Objektblatt des Packs „Zoo“ (plan/04 H2 Teil 1, nur Grafik). Start:
//   node src/packs/47-zoo/art-src/zoo.mjs [--vorschau]      -> ../art/zoo.png + zoo.json
// Ortsbild (ort-zoo.mjs) macht ein anderer Generator. Erste Fassung = HD-Nachbau der heutigen draw-Funktionen
// (gleiche Silhouetten, Farben in Rampenmitte, gleiche Lage), mit Rampen, farbigen Umrissen, Licht oben links.
//
// Regeln für den Einbau (Teil 2):
// - Ganze Bilder haben 2w×2h und Anker unten links, außer sie ragen hinaus: dann Slice (Pivot = Pixel auf (x, y+h)).
// - „In-place-Teile“ (<typ>.kopf…, .ohr…, .ruessel…, .fontaene…, .robbe1…, .ball…, .reifen, .funkeln) haben
//   GENAU die Leinwand und den Pivot ihres Typs: overlay zeichnet sie an dieselbe Stelle wie das Grundbild.
// - „Wander-Teile“ (Code rechnet die Lage: Flamingo, Pinguin, Rutscher, Affe, Seil, Schildkröte, Robbe im Sprung)
//   haben als Pivot den Ursprung des alten Zeichenaufrufs, z. B. drawPinguin(px, y) -> A.spr(name, px, y).
// - <typ> = ruhiges Gesamtbild (Katalog, nichts bewegt sich); <typ>.grund = Gesamtbild ohne bewegte Teile.
// - Tiere schauen wie heute: ziege/kaninchen nach rechts (dir < 0 = spiegeln), giraffe/elefant nach links.
//
// Frame -> Herkunft (10-tiere.js, 20-dinge.js, 00-pack.js)
//   zoo:ziege.v0|v1[.lauf.0-1|.nicken|.mampf.0-1|.hops]      drawZiege: variant, zx>=0 (Schritt+Hopser),
//                                                            tv 1 (Nicken), mampf (Kauen+Halm), tv 0 (Sprung 3 px)
//   zoo:kaninchen.v0|v1[.ohr|.lauf.0-1|.mampf.0-1|.hops]     drawHase: variant, trick (Ohr wackelt, Sprung),
//                                                            zx>=0 (Hoppeln 2 px), mampf (Nase kaut)
//   pose.zoo:kuscheln.over.v0|v1                             API.haseImArm (Pose zoo:kuscheln), Pivot = Hand
//   zoo:futterautomat[.offen.0-3]                            drawAutomat: open>0 dreht die Kurbel (KURBEL, 8/s)
//   zoo:flamingos, .grund, .vogel[.flattern|.beide][.hoch|.tief]   drawFlamingos/drawFlamingo(fx, y): flatter,
//                                                            beide (Kunststück), bob -1/0/1 (mit Figur)
//   zoo:giraffe, .grund, .kopf[.wiegen.oben|.unten|.zwinkern], .kopf.senken.1-3[.zwinkern|.mampf.0-1]
//                                                            drawGiraffe: low 0/5/10/14, wieg, zwinker, mampf
//   zoo:elefant, .grund, .ohr.0-1, .ruessel.unten|.hoch, .fontaene.0-2     drawElefant: ohr, hoch, SPRITZ-Phase
//   zoo:robben, .grund, .robbe1.liegt|.sitzt|.klatscht, .ball.0-1, .robbe2.0-1, .reifen,
//   zoo:robben.springer                                      drawRobben: show/tv 0-2, SPRUNG (Pivot = p[0], p[1])
//   zoo:pinguine, .grund, .pinguin[.watscheln][.arme], .rutscher     drawPinguine/drawPinguin(px, y), Rutschen
//   zoo:affen, .grund, .affe1, .affe2.ruhig|.kratzt|.winkt|.hoch, .seil      drawAffen/drawAffe(mx, my, …)
//   zoo:schildkroeten, .grund, .kroete.rechts.0-1, .kroete.links[.kopf]      drawKroete(tx, y, d, kopf, schritt)
//   zoo:tor[.offen.0-1]                                      drawTor: Fähnchen flattern (open>0)
//   zoo:karte.<tier> (8 Bilder), zoo:karte.funkeln           drawKarte: state.bild, „Du bist hier“-Funkeln
//   zoo:kiosk.<sorte>[.nacht], zoo:kiosk.funkeln             drawKiosk: sorte 0-3 (banane erdbeere minze schoko)
//   zoo:pflegerhaus[.offen][.nacht]                          drawPfleger: open (Tür, Eimer), night (Fenster)
//   zoo:bank, zoo:laterne.aus|.an, zoo:wegweiser             drawBank, drawLaterne (s.on), drawWegweiser
//   item.zoo:eis_banane|eis_erdbeere|eis_minze|eis_schoko, item.zoo:futtertuete    items[].draw (Pivot = Hand)
//   p.zoo:heu moehre blatt fisch banane salat krabbe tropfen feder korn   particles (Pivot = Partikelpunkt)
//   icon.zoo:giraffe|elefant|eis                             icons (7×7 -> 14×14)
//   fig.rumpf.b6x4|b7x5|b8x7|b8x8.zoo:weste                  charLayers zoo:weste (Pivot = Rumpf oben links)
//   fig.kopf.k8|k9|k10.zoo:muetze                            charLayers zoo:muetze (Pivot = Kopf oben links)
// Bleibt Code: Wasser-Wellen (1 Rechteck), Markisen-Wackeln, Mütze hüpft am Haken, Laternen-/Kioskschein (glanz).
import { Sprite, RAMPS, PAL } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// plan/04 §2.3: Frame-Namen tragen das Pack-Präfix mit Doppelpunkt (zoo:ziege). Der Namens-Check in
// tools/pixel/sheet.mjs kennt den Doppelpunkt (noch) nicht: hier mit Platzhalter prüfen, dann umbenennen.
class PackSheet extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '-C-'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}
const sheet = new PackSheet('zoo');
const T = (k) => 'zoo:' + k;
const add = (name, s, opts = {}) => sheet.add(name, s, opts);

// ---------------------------------------------------------------- Farben (nur PAL/RAMPS)
const R_ = RAMPS;
const GOAT = [R_.cream, R_.wood];
const HORN = R_.stone;
const BUNNY = [['#9a8478', '#d4c8b8', '#e2d2c0', '#f6ead8', '#fffaf2'], R_.hairGrey];
const GIR = R_.hairBlond, GIR_F = 'wood1', MANE = R_.walnut;
const ELE = R_.steel, EAR = R_.pink;
const SEAL = ['#454760', '#6f6f7c', '#8a8496', '#b8b2bf', '#d8d3dc'];
const ROCK = R_.stone;
const PING = ['#2e2326', '#3b2a2a', '#5a4448', '#7e6668', '#8a8496'];
const APE = R_.walnut, FACE = ['#93503f', '#e2a982', '#f2c4a0', '#fde0c4', '#fffaf2'];
const FLAM = R_.pink;
const SHELL = R_.green, TSKIN = R_.grass;
const WATER = R_.water, ICE = R_.glass;
const WOOD = R_.wood, GREEN = R_.green, RED = R_.red, STEEL = R_.steel;
const SAND = R_.sand, GLASS = R_.glass, REED = R_.leaf;
const KORN = 'sand1';

// ---------------------------------------------------------------- Helfer
/** Leinwand: logische Größe w×h plus Rand (l, t, r, b) in logischen px; o(x, y) -> HD-Koordinaten. */
function canvas(w, h, { l = 0, t = 0, r = 0, b = 0 } = {}) {
  const s = new Sprite(2 * (w + l + r), 2 * (h + t + b));
  s.ox = 2 * l; s.oy = 2 * t;
  s.lw = 2 * w; s.lh = 2 * h;                        // logische Größe 2w×2h (für den Anker-Slice)
  s.pivot = { x: 2 * l, y: 2 * (t + h) };            // Pixel auf (x, y+h)
  return s;
}
const keep = (c, s) => { c.ox = s.ox; c.oy = s.oy; c.lw = s.lw; c.lh = s.lh; c.pivot = s.pivot; return c; };
const clone = (s) => keep(s.clone(), s);
const blank = (s) => keep(new Sprite(s.w, s.h), s);
/**
 * Frame mit Pivot, wenn er vom Standard (unten links) abweicht oder die Leinwand größer als 2w×2h ist
 * (Vertrag 11, plan/04 §9.2: jeder Typ-Frame hat 2w×2h oder einen Anker-Slice).
 */
function put(name, s, opts = {}) {
  const p = s.pivot;
  const groesser = s.lw != null && (s.w !== s.lw || s.h !== s.lh);
  const std = p && p.x === 0 && p.y === s.h && !groesser;
  add(name, s, { ...opts, pivot: std ? null : p });
}
/** Volumenfläche: Grundton-Form zeichnen (fn), dann schattieren. */
function vol(p, base, ramp, fn, o = {}) { fn(p); p.shadeShape(base, ramp, { depth: o.depth ?? 2, highlight: o.hi ?? 1 }); return p; }

// Spiegel-Hilfe für Typen, die nach links schauen: nach rechts zeichnen, dann flipX der ganzen Leinwand.
function mirrored(s) { const c = clone(s); c.flipX(); return c; }

// ---------------------------------------------------------------- Ziege 16×14 (schaut nach rechts)
// Leinwand 17×17 logisch: 3 px Luft oben (Sprung), 1 px rechts (Halm). Pivot (0, 34).
function ziege(v, { step = 0, lift = 0, nick = 0, mampf = -1 } = {}) {
  const G = GOAT[v];
  const s = canvas(16, 14, { t: 3, r: 1 });
  const X = (dx) => s.ox + 2 * dx, Y = (dy) => s.oy - 2 * lift + 2 * dy;
  // Beine (hinten dunkler), Hufe
  s.part((p) => {
    for (const [dx, len, far] of [[3, 4 - step, 0], [5, 3 + step, 1], [10, 4 - step, 0], [12, 3 + step, 1]]) {
      p.rect(X(dx), Y(10), 2, 2 * len, far ? G[1] : G[2]);
      p.rect(X(dx), Y(10) + 2 * len - 2, 2, 2, 'walnut2');
    }
  }, G);
  // Schwänzchen und Körper
  s.part((p) => {
    p.rrect(X(0) + 1, Y(5) - 1, 4, 4, G[3], 1);
    vol(p, G[2], G, (q) => q.rrect(X(1), Y(5), 24, 12, G[2], 3));
    p.rect(X(2) + 2, Y(6), 16, 1, G[3]);
    p.rect(X(4), Y(5) + 1, 3, 1, G[4]);
  }, G);
  const hy = 1 + nick;
  // Hörnchen hinter dem Kopf
  s.part((p) => {
    p.rect(X(11), Y(hy - 1) - 1, 2, 3, HORN[3]).rect(X(13), Y(hy - 1) - 1, 2, 3, HORN[3]);
    p.set(X(11), Y(hy - 1) - 1, HORN[4]).set(X(13), Y(hy - 1) - 1, HORN[4]);
  }, HORN);
  // Kopf mit Bärtchen
  s.part((p) => {
    vol(p, G[2], G, (q) => q.rrect(X(10), Y(hy), 12, 10, G[2], 2));
    p.rect(X(11), Y(hy), 6, 1, G[3]).set(X(11), Y(hy) + 1, G[4]);
    p.rect(X(13), Y(hy + 5), 2, 3, G[3]).set(X(13), Y(hy + 5) + 3, G[3]);
  }, G);
  // Ohr (seitlich, vorn)
  s.part((p) => { p.rrect(X(9) - 1, Y(hy + 1), 5, 3, G[1], 1); p.rect(X(9), Y(hy + 1) + 1, 2, 1, 'pink3'); }, G);
  // Gesicht
  s.eye(X(13), Y(hy + 1) - 1, { w: 2, h: 3 });
  s.rect(X(15), Y(hy + 3), 2, 2, 'cheek').set(X(15), Y(hy + 3), 'pink3');
  s.set(X(14), Y(hy + 4) + 1, G[0]);
  s.set(X(12), Y(hy + 3), 'cheek');
  if (mampf >= 0) {
    const gy = Y(hy + 3 + mampf);
    s.rect(X(16), gy, 2, 2, 'grass1').set(X(16) + 1, gy - 1, 'grass2').set(X(16), gy + 2, 'grass1');
  }
  return s;
}
for (const v of [0, 1]) {
  const n = T(`ziege.v${v}`);
  put(n, ziege(v));
  put(`${n}.lauf.0`, ziege(v), { tag: `${n}.lauf`, duration: 167 });
  put(`${n}.lauf.1`, ziege(v, { step: 1, lift: 1 }), { tag: `${n}.lauf`, duration: 167 });
  put(`${n}.nicken`, ziege(v, { nick: 2 }));
  put(`${n}.mampf.0`, ziege(v, { mampf: 0 }), { tag: `${n}.mampf`, duration: 125 });
  put(`${n}.mampf.1`, ziege(v, { nick: 1, mampf: 1 }), { tag: `${n}.mampf`, duration: 125 });
  put(`${n}.hops`, ziege(v, { lift: 3, step: 1 }));
}

// ---------------------------------------------------------------- Kaninchen 10×8 (schaut nach rechts)
// Leinwand 11×15 logisch: Ohren ragen 3 px hinaus, 3 px Sprung, 1 px rechts für den Umriss. Pivot (0, 30).
function hase(v, { lift = 0, ohr = 0, kau = 0 } = {}, into = null, at = null) {
  const G = BUNNY[v];
  const s = into || canvas(10, 8, { t: 7, r: 1 });
  const bx = at ? at[0] : s.ox, by = at ? at[1] : s.oy;
  const X = (dx) => bx + 2 * dx, Y = (dy) => by - 2 * lift + 2 * dy;
  s.part((p) => { p.rect(X(2), Y(7), 4, 2, G[1]).rect(X(6), Y(7), 4, 2, G[1]); }, G);
  s.part((p) => {
    vol(p, G[2], G, (q) => q.rrect(X(1), Y(3), 14, 10, G[2], 3));
    p.rect(X(2), Y(3) + 1, 6, 1, G[3]);
  }, G);
  s.part((p) => { p.rrect(X(0), Y(3), 4, 4, 'cream3', 1); p.set(X(0) + 1, Y(3), 'eyeHi'); }, R_.cream);
  s.part((p) => {
    p.rrect(X(6), Y(-3 + ohr), 3, 2 * (4 - ohr) + 2, G[2], 1);
    p.rrect(X(8), Y(-3), 3, 10, G[2], 1);
    p.rect(X(8) + 1, Y(-2), 1, 4, 'pink3');
    p.set(X(6), Y(-3 + ohr), G[3]).set(X(8), Y(-3), G[3]);
  }, G);
  s.part((p) => {
    vol(p, G[2], G, (q) => q.rrect(X(6), Y(1), 8, 8, G[2], 2));
    p.rect(X(6) + 1, Y(1), 4, 1, G[3]).set(X(6) + 1, Y(1) + 1, G[4]);
  }, G);
  s.eye(X(8), Y(2) - 1, { w: 2, h: 2 });
  s.set(X(9) + 1, Y(3 + kau), 'cheek').set(X(9), Y(3 + kau), 'cheek').set(X(9) + 1, Y(3 + kau) + 1, 'pink1');
  s.set(X(7) + 1, Y(4), 'cheek');
  return s;
}
for (const v of [0, 1]) {
  const n = T(`kaninchen.v${v}`);
  put(n, hase(v));
  put(`${n}.ohr`, hase(v, { ohr: 1, lift: 1 }));
  put(`${n}.lauf.0`, hase(v), { tag: `${n}.lauf`, duration: 200 });
  put(`${n}.lauf.1`, hase(v, { lift: 2 }), { tag: `${n}.lauf`, duration: 200 });
  put(`${n}.mampf.0`, hase(v), { tag: `${n}.mampf`, duration: 125 });
  put(`${n}.mampf.1`, hase(v, { kau: 1 }), { tag: `${n}.mampf`, duration: 125 });
  put(`${n}.hops`, hase(v, { lift: 3 }));
}
// Pose zoo:kuscheln: Kaninchen im Arm, schaut nach links (wie API.haseImArm: d = -1), Pivot = Handpunkt (x, y)
for (const v of [0, 1]) {
  const s = new Sprite(24, 26);
  hase(v, {}, s, [1, 2 + 6]);                       // Ursprung (x-5, y-6) -> HD (1, 8)
  s.flipX();
  s.pivot = { x: 24 - 1 - 10, y: 8 + 12 };           // logisch (x, y) = Ursprung + (5, 6)
  put(`pose.zoo:kuscheln.over.v${v}`, s);
}

// ---------------------------------------------------------------- Futterautomat 10×22
// Leinwand 14×22 logisch (1 px links Dach, 3 px rechts Kurbel). Pivot (2, 44).
const KURBEL = [[10, 5], [11, 7], [10, 9], [9, 7]];
function automat(k, korn) {
  const s = canvas(10, 22, { l: 1, r: 3 });
  const X = (dx) => s.ox + 2 * dx, Y = (dy) => s.oy + 2 * dy;
  s.part((p) => { p.rect(X(4), Y(13), 4, 18, STEEL[1]).rect(X(4), Y(13), 1, 18, STEEL[2]); }, STEEL);
  s.part((p) => { p.rrect(X(2), Y(21), 12, 2, STEEL[1], 1).rect(X(2) + 1, Y(21), 8, 1, STEEL[2]); }, STEEL);
  s.part((p) => { p.rect(X(10), Y(6), 2, 4, STEEL[2]).set(X(10), Y(6), STEEL[3]); }, STEEL);
  s.part((p) => {
    vol(p, RED[2], RED, (q) => q.rect(X(0) + 1, Y(2), 18, 22, RED[2]));
    p.rect(X(1), Y(3) - 1, 14, 1, RED[3]);
    p.rrect(X(2), Y(5), 12, 6, GLASS[2], 1);
    p.rect(X(2) + 1, Y(5), 3, 1, GLASS[4]).set(X(2), Y(5) + 1, GLASS[3]);
    p.rect(X(2), Y(7), 12, 3, 'sand2').rect(X(2), Y(7), 12, 1, 'sand3');
    for (const [kx, ky] of [[3, 6], [6, 6], [4, 7], [8, 7]]) p.rect(X(kx), Y(ky) + 1, 2, 2, KORN);
    p.rrect(X(3), Y(10), 8, 2, RED[0], 0);
    p.rect(X(3) + 1, Y(10) + 1, 6, 1, 'walnut1');
  }, RED);
  s.part((p) => { p.rrect(X(-1), Y(1) - 1, 24, 4, RED[1], 1); p.rect(X(-1) + 1, Y(1) - 1, 20, 1, RED[2]); }, RED);
  s.part((p) => { const c = KURBEL[k]; p.rrect(X(c[0]), Y(c[1]), 4, 4, R_.yellow[2], 1); p.set(X(c[0]) + 1, Y(c[1]) + 1, R_.yellow[4]); }, R_.yellow);
  if (korn >= 0) { s.rect(X(4), Y(11 + korn), 2, 2, KORN).rect(X(5) + 1, Y(12) + 1, 2, 2, KORN); }
  return s;
}
put(T('futterautomat'), automat(0, -1));
for (let k = 0; k < 4; k++) put(T(`futterautomat.offen.${k}`), automat(k, k % 3), { tag: T('futterautomat.offen'), duration: 125 });

// ---------------------------------------------------------------- Flamingos 40×24
// Vogel = Wander-Teil, Pivot = Ursprung (fx, y) von drawFlamingo; Leinwand fx-1 … fx+13, y-2 … y+22.
function vogel({ flatter = false, beide = false, bob = 0 } = {}, into = null, at = null) {
  const s = into || (() => { const c = new Sprite(30, 50); c.pivot = { x: 2, y: 4 }; return c; })();
  const bx = at ? at[0] : 2, by = at ? at[1] : 4;
  const X = (dx) => bx + 2 * dx, Y = (dy) => by + 2 * (dy + bob);
  const legLen = 2 * (9 - bob);
  // Beine
  s.part((p) => {
    p.rect(X(4), Y(12), 2, legLen, FLAM[1]);
    if (beide) p.rect(X(6), Y(12), 2, legLen, FLAM[1]);
    else { p.rect(X(5), Y(13), 4, 2, FLAM[1]); p.rect(X(6), Y(14), 2, 4, FLAM[1]); }
    p.rect(X(3), Y(12) + legLen - 1, 4, 1, FLAM[1]);
  }, FLAM);
  // Körper, Hals, Kopf
  s.part((p) => {
    vol(p, FLAM[2], FLAM, (q) => q.rrect(X(1), Y(7), 16, 12, FLAM[2], 3));
    p.rect(X(2) + 1, Y(8), 9, 1, FLAM[3]).set(X(2), Y(8) + 1, FLAM[4]);
    p.rect(X(7), Y(3), 2, 10, FLAM[2]).rect(X(8), Y(1), 2, 6, FLAM[2]);
    p.rect(X(7), Y(3), 1, 8, FLAM[3]);
    p.rrect(X(8), Y(0), 6, 4, FLAM[2], 1);
    p.set(X(8) + 1, Y(0), FLAM[4]);
  }, FLAM);
  // Flügel (angelegt oder flatternd)
  if (flatter) s.part((p) => { p.rrect(X(0), Y(4), 10, 6, FLAM[3], 1); p.rect(X(0) + 1, Y(4), 6, 1, FLAM[4]); p.rect(X(0), Y(4) + 4, 3, 2, FLAM[2]); }, FLAM);
  else { s.rrect(X(3), Y(9) + 1, 9, 4, FLAM[1], 1); s.rect(X(3) + 1, Y(9) + 1, 6, 1, FLAM[3]); s.set(X(3) + 8, Y(9) + 3, FLAM[0]); }
  // Schnabel (weiße Wurzel, dunkle Hakenspitze) und Auge
  s.rect(X(10) + 1, Y(1), 3, 2, 'cream3').rect(X(11) + 2, Y(1) + 1, 2, 3, 'charcoal2').set(X(11) + 2, Y(1) + 1, 'charcoal3');
  s.eye(X(9), Y(0), { w: 2, h: 2 });
  s.set(X(10) + 1, Y(0) + 2, 'cheek');
  return s;
}
function flamingoGrund() {
  const s = canvas(40, 24);
  const X = (dx) => 2 * dx, Y = (dy) => 2 * dy;
  s.rrect(X(1), Y(21), 76, 6, WATER[2], 1);
  s.rect(X(3), Y(21), 68, 1, WATER[3]).rect(X(5), Y(21), 20, 1, WATER[4]);
  s.rect(X(2), Y(23) + 1, 72, 1, WATER[1]);
  // Schilf
  for (const [dx, top, h] of [[0, 13, 9], [2, 15, 7], [39, 14, 8]]) {
    s.part((p) => { p.rect(X(dx) + (dx === 39 ? 0 : 1), Y(top), 1, 2 * h, REED[2]).rect(X(dx) + (dx === 39 ? 1 : 2), Y(top) + 3, 1, 2 * h - 3, REED[1]); }, null);
  }
  s.rrect(X(0) + 1, Y(12) - 1, 2, 5, 'walnut2', 1).rrect(X(39), Y(13) - 1, 2, 5, 'walnut2', 1);
  s.set(X(0) + 1, Y(12) - 1, 'walnut3').set(X(39), Y(13) - 1, 'walnut3');
  s.rect(X(4) + 1, Y(14), 1, 14, REED[3]).rect(X(36), Y(16), 1, 10, REED[2]);
  return s;
}
const VOEGEL = [[3, 0], [15, 1], [27, 0]];
{
  const g = flamingoGrund();
  put(T('flamingos.grund'), g);
  const all = clone(g);
  for (const [fx, fy] of VOEGEL) vogel({}, all, [2 * fx, 2 * fy]);
  put(T('flamingos'), all);
  for (const pose of ['', '.flattern', '.beide']) for (const [b, nm] of [[0, ''], [-1, '.hoch'], [1, '.tief']]) {
    put(T(`flamingos.vogel${pose}${nm}`), vogel({ flatter: pose !== '', beide: pose === '.beide', bob: b }));
  }
}

// ---------------------------------------------------------------- Giraffe 24×46 (schaut nach links)
// Leinwand 30×49 logisch (3 px oben, 6 px links für den gesenkten Kopf). Nach rechts gezeichnet, dann gespiegelt.
// Pivot nach dem Spiegeln (12, 98).
function girCanvas() { const s = canvas(24, 46, { t: 3, r: 6 }); return s; }
function girGrund(s) {
  const X = (dx) => s.ox + 2 * dx, Y = (dy) => s.oy + 2 * dy;
  // Beine (hinten dunkler) mit Hufen
  s.part((p) => {
    for (const [dx, far] of [[4, 1], [7, 0], [15, 1], [18, 0]]) {
      p.rect(X(dx), Y(32), 4, 28, far ? GIR[1] : GIR[2]);
      if (!far) p.rect(X(dx), Y(32), 1, 26, GIR[3]);
      p.rect(X(dx), Y(45), 4, 2, 'walnut1');
      p.rect(X(dx), Y(38), 4, 1, far ? GIR[0] : GIR[1]);
    }
  }, GIR);
  // Schwanz
  s.part((p) => { p.rect(X(2), Y(23), 2, 16, GIR[1]); p.rrect(X(1), Y(30), 4, 5, MANE[2], 1); }, GIR);
  // Körper mit Flecken
  s.part((p) => {
    vol(p, GIR[2], GIR, (q) => q.rrect(X(3), Y(22), 36, 22, GIR[2], 4), { depth: 3 });
    p.rect(X(4) + 2, Y(23), 26, 1, GIR[3]).set(X(4) + 1, Y(23) + 1, GIR[4]);
    for (const [dx, dy, w, h] of [[5, 25, 3, 2], [10, 24, 3, 3], [15, 25, 2, 2], [7, 29, 2, 2], [12, 29, 3, 2], [18, 28, 2, 2]]) {
      p.rrect(X(dx), Y(dy), 2 * w, 2 * h, GIR_F, 1);
      p.set(X(dx), Y(dy) + 1, 'wood2');
    }
  }, GIR);
  return s;
}
function girKopf(s, { low = 0, wieg = 0, zwinker = false, blatt = -1 } = {}) {
  const X = (dx) => s.ox + 2 * dx, Y = (dy) => s.oy + 2 * dy;
  const kopfY = 2 + low + wieg, kx = 15 + Math.round(low * 0.5);
  const halsTop = kopfY + 5;
  // Hals (läuft bis in den Körper hinein, unten ohne Umriss)
  const neck = new Sprite(s.w, s.h);
  neck.rect(X(15), Y(halsTop), 8, 2 * (26 - halsTop), GIR[2]);
  if (low > 0) neck.rect(X(16), Y(halsTop - 1), 2 * (kx - 13), 6, GIR[2]);
  neck.shadeShape(GIR[2], GIR, { depth: 1, highlight: 0 });
  neck.rect(X(15), Y(halsTop), 2, 2 * (26 - halsTop), MANE[2]).rect(X(15), Y(halsTop), 1, 2 * (26 - halsTop), MANE[3]);
  neck.rect(X(17), Y(halsTop), 1, 2 * (23 - halsTop), GIR[3]);
  if (23 - halsTop > 6) {
    neck.rrect(X(16) + 1, Y(halsTop + 3), 4, 4, GIR_F, 1);
    neck.rrect(X(17), Y(halsTop + 8), 4, 4, GIR_F, 1);
    if (23 - halsTop > 12) neck.rrect(X(16) + 1, Y(halsTop + 13), 4, 3, GIR_F, 1);
  }
  neck.outline(GIR[0]);
  for (let y = Y(24); y < s.h; y++) for (let x = 0; x < s.w; x++) neck.set(x, y, null);
  s.blit(neck);
  // Hörnchen
  s.part((p) => {
    for (const hx of [1, 3]) { p.rect(X(kx + hx), Y(kopfY - 2), 2, 4, GIR[1]); p.rrect(X(kx + hx) - 1, Y(kopfY - 3) - 1, 4, 3, 'walnut2', 1); }
  }, GIR);
  // Kopf mit Maul
  s.part((p) => {
    vol(p, GIR[2], GIR, (q) => q.rrect(X(kx), Y(kopfY), 14, 10, GIR[2], 2));
    p.rrect(X(kx + 6) - 1, Y(kopfY + 2), 5, 6, GIR[3], 1);
    p.rect(X(kx + 1), Y(kopfY), 6, 1, GIR[3]).set(X(kx) + 1, Y(kopfY) + 1, GIR[4]);
    p.set(X(kx + 7), Y(kopfY + 3), GIR[1]);
    p.rrect(X(kx + 2), Y(kopfY + 2) + 1, 3, 3, GIR_F, 1);
  }, GIR);
  // Ohr
  s.part((p) => { p.rrect(X(kx - 1) - 1, Y(kopfY + 1), 5, 3, GIR[1], 1); p.rect(X(kx - 1), Y(kopfY + 1) + 1, 2, 1, 'pink3'); }, GIR);
  // Auge (zwinkert) und Bäckchen
  if (zwinker) s.rect(X(kx + 4), Y(kopfY + 1) + 1, 3, 1, 'eye').set(X(kx + 4) - 1, Y(kopfY + 1), 'eye');
  else s.eye(X(kx + 4), Y(kopfY + 1) - 1, { w: 2, h: 3 });
  s.set(X(kx + 4), Y(kopfY + 3) + 1, 'cheek').set(X(kx + 5), Y(kopfY + 3) + 1, 'cheek');
  s.set(X(kx + 7), Y(kopfY + 4), GIR[0]);
  if (blatt >= 0) {
    const by = Y(kopfY + 3 + blatt);
    s.rrect(X(kx + 7) + 1, by, 4, 3, 'leaf2', 1).set(X(kx + 7) + 2, by, 'leaf3').set(X(kx + 7) + 4, by + 2, 'leaf1');
  }
  return s;
}
{
  const grund = girGrund(girCanvas());
  const g = (o) => mirrored(girKopf(clone(grund), o));
  const kopf = (o) => mirrored(girKopf(blank(grund), o));
  const fix = (s) => { s.pivot = { x: 12, y: s.h }; return s; };
  put(T('giraffe'), fix(g({})));
  put(T('giraffe.grund'), fix(mirrored(grund)));
  put(T('giraffe.kopf'), fix(kopf({})));
  put(T('giraffe.kopf.wiegen.oben'), fix(kopf({ wieg: -1 })));
  put(T('giraffe.kopf.wiegen.unten'), fix(kopf({ wieg: 1 })));
  put(T('giraffe.kopf.zwinkern'), fix(kopf({ zwinker: true })));
  [5, 10, 14].forEach((low, i) => {
    const n = T(`giraffe.kopf.senken.${i + 1}`);
    put(n, fix(kopf({ low })));
    if (i === 0) put(`${n}.zwinkern`, fix(kopf({ low, zwinker: true })));
    put(`${n}.mampf.0`, fix(kopf({ low, blatt: 0 })), { tag: `${n}.mampf`, duration: 167 });
    put(`${n}.mampf.1`, fix(kopf({ low, blatt: 1 })), { tag: `${n}.mampf`, duration: 167 });
  });
}

// ---------------------------------------------------------------- Elefant 42×30 (schaut nach links)
// Leinwand 58×40 logisch (10 px oben, 16 px links für Rüssel und Fontäne). Nach rechts gezeichnet, gespiegelt.
// Pivot nach dem Spiegeln (32, 80). Rundlich wie die anderen Tiere (QA: kein kastiger Körper), freundliches
// Gesicht: Auge mit Glanz, Wange und ein kleines Lächeln, keine Braue (plan/03: nur freundliche Gesichter).
const SPRITZ = [[44, -6], [47, -9], [50, -8], [53, -4], [55, 1], [57, 7]];
function eleCanvas() { return canvas(42, 30, { t: 10, r: 16 }); }
/** Gefüllte Superellipse im Rechteck (x, y, w, h) in Sprite-px: n = 2 rund, größer = voller, nie eckig. */
function blob(p, x, y, w, h, c, n = 2.5) {
  const cx = x + w / 2 - 0.5, cy = y + h / 2 - 0.5, rx = w / 2, ry = h / 2;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
    if (Math.abs((i - cx) / rx) ** n + Math.abs((j - cy) / ry) ** n <= 1) p.set(i, j, c);
  }
  return p;
}
function eleGrund(s) {
  const X = (dx) => s.ox + 2 * dx, Y = (dy) => s.oy + 2 * dy;
  // Beine (hintere dunkler), oben unter dem runden Bauch versteckt, Zehennägel
  s.part((p) => {
    for (const [dx, far] of [[5, 0], [12, 1], [20, 1], [27, 0]]) {
      p.rrect(X(dx), Y(19), 10, 22, far ? ELE[1] : ELE[2], 1);
      if (!far) p.rect(X(dx), Y(20), 1, 18, ELE[3]);
      p.rect(X(dx) + 1, Y(29), 2, 2, ELE[3]).rect(X(dx) + 4, Y(29), 2, 2, ELE[3]).rect(X(dx) + 7, Y(29), 2, 2, ELE[3]);
    }
  }, ELE);
  // Schwanz
  s.part((p) => { p.rect(X(1), Y(12), 2, 10, ELE[1]); p.rrect(X(0), Y(16), 4, 5, 'charcoal3', 1); }, ELE);
  // Körper: rundlicher Bauch statt Kiste
  s.part((p) => {
    vol(p, ELE[2], ELE, (q) => blob(q, X(2), Y(6), 60, 37, ELE[2], 2.6), { depth: 3, hi: 1 });
    p.set(X(8), Y(8), ELE[4]).set(X(8) + 1, Y(8), ELE[4]).set(X(7) + 1, Y(8) + 1, ELE[4]);
  }, ELE);
  // Kopf: runde Stirn
  s.part((p) => {
    vol(p, ELE[2], ELE, (q) => blob(q, X(27), Y(2), 26, 31, ELE[2], 2.3), { depth: 2, hi: 1 });
    p.set(X(30), Y(3) + 1, ELE[4]).set(X(30) + 1, Y(3) + 1, ELE[4]).set(X(29) + 1, Y(4), ELE[4]);
    p.rect(X(36), Y(15), 6, 2, 'porcelain3').set(X(36), Y(15) + 1, 'porcelain1');
  }, ELE);
  // Gesicht: großes Auge mit Glanz, Wange, Lächeln (nach oben gebogen)
  s.eye(X(34), Y(7), { w: 2, h: 3 });
  s.rect(X(35) + 1, Y(10) + 1, 2, 1, 'cheek').set(X(36) + 1, Y(10) + 1, 'cheek');
  s.set(X(33), Y(12), ELE[0]).set(X(33) + 1, Y(12) + 1, ELE[0]).set(X(34), Y(12) + 1, ELE[0]).set(X(34) + 1, Y(12), ELE[0]);
  return s;
}
function eleOhr(s, ohr) {
  const X = (dx) => s.ox + 2 * dx, Y = (dy) => s.oy + 2 * dy;
  s.part((p) => {
    vol(p, ELE[2], ELE, (q) => blob(q, X(23 - ohr), Y(5), 18, 25, ELE[2], 2.2));
    blob(p, X(24 - ohr), Y(7), 12, 18, EAR[3], 2.2);
    p.rect(X(25 - ohr) + 1, Y(8), 6, 1, EAR[4]).set(X(25 - ohr), Y(8) + 1, EAR[4]);
    p.rect(X(29 - ohr) + 1, Y(11), 2, 8, EAR[2]);
  }, ELE);
  return s;
}
function eleRuessel(s, hoch) {
  const X = (dx) => s.ox + 2 * dx, Y = (dy) => s.oy + 2 * dy;
  s.part((p) => {
    if (!hoch) {
      p.rect(X(37), Y(15), 6, 20, ELE[2]).rect(X(38), Y(25), 8, 4, ELE[2]).rect(X(41), Y(23), 2, 4, ELE[2]);
      p.shadeShape(ELE[2], ELE, { depth: 1, highlight: 1 });
      for (let k = 0; k < 4; k++) p.rect(X(38), Y(17 + 2 * k), 3, 1, ELE[1]);
      p.rect(X(42), Y(23), 2, 1, 'pink3');
    } else {
      p.rect(X(37), Y(9), 6, 14, ELE[2]).rect(X(39), Y(3), 6, 14, ELE[2]).rect(X(41), Y(0), 6, 8, ELE[2]);
      p.shadeShape(ELE[2], ELE, { depth: 1, highlight: 1 });
      for (let k = 0; k < 3; k++) p.rect(X(38), Y(10 + 2 * k), 3, 1, ELE[1]);
      p.rect(X(43), Y(-1), 2, 4, ELE[1]).rect(X(42) + 1, Y(-1), 1, 2, 'pink3');
    }
  }, ELE);
  return s;
}
function eleFontaene(s, ph) {
  const X = (dx) => s.ox + 2 * dx, Y = (dy) => s.oy + 2 * dy;
  SPRITZ.forEach(([dx, dy], i) => {
    if ((ph + i) % 3 === 0) return;
    s.rrect(X(dx), Y(dy), 3, 4, WATER[2], 1).set(X(dx), Y(dy), WATER[4]).set(X(dx) + 2, Y(dy) + 3, WATER[1]);
  });
  return s;
}
{
  const grund = eleGrund(eleCanvas());
  const fix = (s) => { s.pivot = { x: 32, y: s.h }; return s; };
  const komplett = eleRuessel(eleOhr(clone(grund), 0), false);
  put(T('elefant'), fix(mirrored(komplett)));
  put(T('elefant.grund'), fix(mirrored(grund)));
  for (const o of [0, 1]) put(T(`elefant.ohr.${o}`), fix(mirrored(eleOhr(blank(grund), o))));
  put(T('elefant.ruessel.unten'), fix(mirrored(eleRuessel(blank(grund), false))));
  put(T('elefant.ruessel.hoch'), fix(mirrored(eleRuessel(blank(grund), true))));
  for (let ph = 0; ph < 3; ph++) put(T(`elefant.fontaene.${ph}`), fix(mirrored(eleFontaene(blank(grund), ph))), { tag: T('elefant.fontaene'), duration: 125 });
}

// ---------------------------------------------------------------- Robben 56×22
// Leinwand 56×37 logisch (15 px oben für Ball und Kopf). Pivot (0, 74). Springer: Pivot = (x+p[0], y+p[1]).
function robCanvas() { return canvas(56, 22, { t: 15 }); }
function robGrund(s) {
  const X = (dx) => s.ox + 2 * dx, Y = (dy) => s.oy + 2 * dy;
  s.part((p) => {
    p.rect(X(0) + 1, Y(12) + 1, 110, 18, ROCK[2]);
    p.rect(X(0) + 1, Y(12) + 1, 110, 1, ROCK[3]).rect(X(0) + 1, Y(12) + 2, 1, 16, ROCK[3]);
    p.rect(X(0) + 1, Y(21) + 1, 110, 1, ROCK[1]).rect(X(55), Y(12) + 1, 1, 18, ROCK[1]);
    for (let k = 0; k < 6; k++) p.rect(X(4 + 9 * k), Y(20), 1, 2, ROCK[1]);
    p.rect(X(2), Y(14), 104, 12, WATER[2]);
    p.rect(X(2), Y(14), 104, 1, WATER[3]).rect(X(2), Y(14) + 1, 104, 1, WATER[4]);
    p.rect(X(2), Y(19) + 1, 104, 1, WATER[1]);
  }, ROCK);
  s.part((p) => {
    vol(p, ROCK[3], ROCK, (q) => q.rrect(X(33), Y(8), 40, 12, ROCK[3], 3));
    p.rect(X(34) + 2, Y(9) - 1, 30, 1, ROCK[4]).rect(X(40), Y(11), 3, 1, ROCK[2]).rect(X(48), Y(12), 4, 1, ROCK[2]);
  }, ROCK);
  return s;
}
function robbe1(s, pose) {
  const X = (dx) => s.ox + 2 * dx, Y = (dy) => s.oy + 2 * dy;
  if (pose === 'liegt') {
    s.part((p) => { p.rrect(X(33), Y(6), 6, 4, SEAL[1], 1); p.rrect(X(44), Y(8), 4, 4, SEAL[1], 1); }, SEAL);
    s.part((p) => {
      vol(p, SEAL[2], SEAL, (q) => q.rrect(X(35), Y(3), 28, 12, SEAL[2], 4));
      p.rect(X(37), Y(7), 18, 2, SEAL[3]).rect(X(36) + 2, Y(3), 10, 1, SEAL[3]);
      vol(p, SEAL[2], SEAL, (q) => q.rrect(X(46), Y(-1), 12, 10, SEAL[2], 3));
      p.rect(X(46) + 2, Y(-1), 5, 1, SEAL[4]);
      p.rrect(X(50), Y(2), 6, 4, SEAL[3], 1);
    }, SEAL);
    s.eye(X(49), Y(0) - 1, { w: 2, h: 2 });
    s.rect(X(51) + 1, Y(2), 2, 2, 'eye').set(X(51), Y(3) + 1, 'cheek');
    s.set(X(52) + 1, Y(3), SEAL[4]).set(X(52) + 1, Y(4), SEAL[4]);
    return s;
  }
  const kl = pose === 'klatscht' ? 3 : 0;
  s.part((p) => {
    vol(p, SEAL[2], SEAL, (q) => q.rrect(X(39), Y(-3), 16, 24, SEAL[2], 4));
    p.rrect(X(41), Y(0), 8, 14, SEAL[3], 2);
    p.rect(X(42), Y(0), 4, 1, SEAL[4]);
    vol(p, SEAL[2], SEAL, (q) => q.rrect(X(41), Y(-8), 14, 12, SEAL[2], 3));
    p.rect(X(42), Y(-8), 6, 1, SEAL[3]).set(X(42), Y(-7), SEAL[4]);
    p.rrect(X(46), Y(-5), 6, 4, SEAL[3], 1);
  }, SEAL);
  s.eye(X(45), Y(-6) - 1, { w: 2, h: 2 });
  s.rect(X(47), Y(-5), 3, 2, 'eye').set(X(46) + 1, Y(-4) + 1, 'cheek');
  s.set(X(48), Y(-4), SEAL[4]);
  s.part((p) => { p.rrect(X(37), Y(2 - kl), 4, 8, SEAL[1], 1); p.rrect(X(47), Y(2 - kl), 4, 8, SEAL[1], 1); }, SEAL);
  return s;
}
function ball(s, b) {
  const X = (dx) => s.ox + 2 * dx, Y = (dy) => s.oy + 2 * dy;
  const by = -14 - b;
  s.part((p) => {
    p.shadeEllipse(X(47), Y(by + 3), 5.5, 5.5, RED);
    p.rect(X(45), Y(by + 2), 8, 2, 'cream3');
    p.rect(X(45) + 1, Y(by + 1) - 1, 2, 1, RED[4]);
  }, RED);
  return s;
}
function reifen(s) {
  const X = (dx) => s.ox + 2 * dx, Y = (dy) => s.oy + 2 * dy;
  s.part((p) => {
    p.rect(X(22), Y(-5), 12, 2, R_.orange[2]).rect(X(22), Y(4), 12, 2, R_.orange[1]);
    p.rect(X(21), Y(-4), 2, 16, R_.orange[2]).rect(X(28), Y(-4), 2, 16, R_.orange[1]);
    p.rect(X(22), Y(-5), 4, 1, R_.orange[4]).rect(X(21), Y(-4), 1, 4, R_.orange[3]);
    p.rect(X(24), Y(-5), 2, 2, 'cream3').rect(X(21), Y(0), 2, 2, 'cream3').rect(X(28), Y(-2), 2, 2, 'cream3');
  }, R_.orange);
  return s;
}
function robbe2(s, bob) {
  const X = (dx) => s.ox + 2 * dx, Y = (dy) => s.oy + 2 * dy;
  s.part((p) => {
    vol(p, SEAL[2], SEAL, (q) => q.rrect(X(10), Y(7 + bob), 16, 16, SEAL[2], 4));
    p.rrect(X(12), Y(11 + bob), 8, 4, SEAL[3], 1);
    p.rect(X(11), Y(7 + bob), 6, 1, SEAL[3]).set(X(11), Y(7 + bob) + 1, SEAL[4]);
  }, SEAL);
  s.eye(X(15), Y(8 + bob) - 1, { w: 2, h: 2 });
  s.rect(X(17), Y(9 + bob), 3, 2, 'eye').set(X(16), Y(10 + bob) + 1, 'cheek');
  s.rect(X(9), Y(14), 20, 4, WATER[2]).rect(X(8), Y(14), 24, 1, WATER[3]).rect(X(10), Y(14) + 1, 6, 1, WATER[4]);
  return s;
}
function springer() {
  const s = new Sprite(26, 16); s.pivot = { x: 2, y: 2 };
  s.part((p) => {
    vol(p, SEAL[2], SEAL, (q) => q.rrect(2, 2, 18, 10, SEAL[2], 3));
    p.rect(4, 8, 12, 2, SEAL[3]).rect(4, 2, 6, 1, SEAL[4]);
    p.rect(0 + 1, 4, 2, 4, SEAL[1]).rect(8, 11, 4, 2, SEAL[1]);
  }, SEAL);
  s.eye(14, 3, { w: 2, h: 2 });
  s.rect(20, 6, 2, 2, 'eye');
  return s;
}
{
  const grund = robGrund(robCanvas());
  put(T('robben'), robbe2(robbe1(clone(grund), 'liegt'), 0));
  put(T('robben.grund'), grund);
  for (const ps of ['liegt', 'sitzt', 'klatscht']) put(T(`robben.robbe1.${ps}`), robbe1(blank(grund), ps));
  put(T('robben.ball.0'), ball(blank(grund), 0), { tag: T('robben.ball'), duration: 250 });
  put(T('robben.ball.1'), ball(blank(grund), 1), { tag: T('robben.ball'), duration: 250 });
  put(T('robben.robbe2.0'), robbe2(blank(grund), 0), { tag: T('robben.robbe2'), duration: 714 });
  put(T('robben.robbe2.1'), robbe2(blank(grund), 1), { tag: T('robben.robbe2'), duration: 714 });
  put(T('robben.reifen'), reifen(blank(grund)));
  put(T('robben.springer'), springer());
}

// ---------------------------------------------------------------- Pinguine 46×22
// Leinwand 52×22 logisch (6 px rechts: der Rutscher gleitet hinaus). Pinguin/Rutscher: Pivot = Ursprung.
function pinguin({ wackel = 0, arme = false } = {}, into = null, at = null) {
  const s = into || (() => { const c = new Sprite(22, 26); c.pivot = { x: 3, y: 2 }; return c; })();
  const bx = at ? at[0] : 3, by = at ? at[1] : 2;
  const X = (dx) => bx + 2 * dx, Y = (dy) => by + 2 * dy;
  s.part((p) => { p.rrect(X(1 + wackel), Y(10), 4, 2, 'orange1', 0); p.rrect(X(4 + wackel), Y(10), 4, 2, 'orange1', 0); }, R_.orange);
  if (arme) s.part((p) => { p.rrect(X(-1), Y(3), 2, 6, PING[2], 0); p.rrect(X(7), Y(4), 2, 4, PING[2], 0); }, PING);
  s.part((p) => {
    vol(p, PING[2], PING, (q) => q.rrect(X(0), Y(0), 14, 20, PING[2], 4));
    p.rrect(X(3) - 1, Y(3) + 1, 8, 13, 'porcelain3', 3);
    p.rect(X(3) + 4, Y(4), 2, 10, 'porcelain1');
    p.rect(X(1), Y(0) + 1, 4, 1, PING[3]);
    if (!arme) { p.rrect(X(1), Y(4), 2, 8, PING[1], 1); p.set(X(1), Y(4), PING[3]); }
  }, PING);
  s.part((p) => { p.rect(X(6), Y(3), 4, 2, R_.orange[2]).rect(X(6), Y(3) + 1, 4, 1, R_.orange[1]); }, R_.orange);
  s.eye(X(4), Y(1) + 1, { w: 2, h: 2 });
  s.set(X(3) + 1, Y(4) + 1, 'cheek');
  return s;
}
function rutscher(into = null, at = null) {
  const s = into || (() => { const c = new Sprite(28, 14); c.pivot = { x: 2, y: 2 }; return c; })();
  const bx = at ? at[0] : 2, by = at ? at[1] : 2;
  const X = (dx) => bx + 2 * dx, Y = (dy) => by + 2 * dy;
  s.part((p) => {
    vol(p, PING[2], PING, (q) => q.rrect(X(0), Y(0), 20, 10, PING[2], 3));
    p.rrect(X(1), Y(3), 14, 4, 'porcelain3', 1);
    p.rect(X(1), Y(0), 6, 1, PING[3]);
  }, PING);
  s.part((p) => { p.rect(X(10), Y(1), 4, 2, R_.orange[2]).rect(X(10), Y(1) + 1, 4, 1, R_.orange[1]); }, R_.orange);
  s.eye(X(8), Y(1) - 1, { w: 2, h: 2 });
  return s;
}
function pingGrund() {
  const s = canvas(46, 22, { r: 6 });
  const X = (dx) => 2 * dx, Y = (dy) => 2 * dy;
  s.rect(X(0), Y(16), 92, 12, WATER[2]);
  s.rect(X(0), Y(16), 92, 1, WATER[3]).rect(X(0), Y(16) + 1, 92, 1, WATER[4]);
  s.rect(X(0), Y(21), 92, 2, WATER[1]);
  s.part((p) => {
    vol(p, ICE[3], ICE, (q) => q.rrect(X(1), Y(10), 56, 14, ICE[3], 2));
    p.rect(X(2), Y(15), 52, 2, ICE[2]).rect(X(3), Y(11), 16, 1, ICE[4]);
    p.rect(X(10), Y(13), 6, 1, ICE[2]).rect(X(20), Y(12), 8, 1, ICE[2]);
  }, ICE);
  return s;
}
{
  const g = pingGrund();
  put(T('pinguine.grund'), g);
  const all = clone(g);
  for (const px of [3, 12, 21]) pinguin({}, all, [2 * px, 0]);
  put(T('pinguine'), all);
  put(T('pinguine.pinguin'), pinguin());
  put(T('pinguine.pinguin.watscheln'), pinguin({ wackel: 1 }));
  put(T('pinguine.pinguin.arme'), pinguin({ arme: true }));
  put(T('pinguine.pinguin.watscheln.arme'), pinguin({ wackel: 1, arme: true }));
  put(T('pinguine.rutscher'), rutscher());
}

// ---------------------------------------------------------------- Affen 40×48
// Affe = Wander-Teil, Pivot = Ursprung (mx, my) von drawAffe. Seil: Pivot = (x+31+sw, y+26).
function affe(armL, armR, schwanzL, into = null, at = null) {
  const s = into || (() => { const c = new Sprite(26, 24); c.pivot = { x: 6, y: 4 }; return c; })();
  const bx = at ? at[0] : 6, by = at ? at[1] : 4;
  const X = (dx) => bx + 2 * dx, Y = (dy) => by + 2 * dy;
  s.part((p) => {
    if (schwanzL) { p.rect(X(-2), Y(5), 4, 2, APE[1]).rect(X(-2), Y(3), 2, 4, APE[1]); }
    else { p.rect(X(6), Y(5), 4, 2, APE[1]).rect(X(7) + 1, Y(3), 2, 4, APE[1]); }
  }, APE);
  s.part((p) => {
    p.rrect(X(-1), Y(armL ? 0 : 5), 3, 6, APE[1], 1);
    p.rrect(X(7) - 1, Y(armR ? 0 : 5), 3, 6, APE[1], 1);
  }, APE);
  s.part((p) => {
    vol(p, APE[2], APE, (q) => q.rrect(X(0), Y(4), 14, 10, APE[2], 3));
    p.rrect(X(2), Y(5) + 1, 8, 6, APE[3], 2);
  }, APE);
  s.part((p) => {
    vol(p, APE[2], APE, (q) => q.rrect(X(0), Y(-1), 14, 12, APE[2], 3));
    p.rect(X(1), Y(-1), 6, 1, APE[3]).set(X(1), Y(-1) + 1, APE[4]);
    p.rrect(X(-1), Y(1), 3, 3, FACE[2], 1).rrect(X(7) - 1, Y(1), 3, 3, FACE[2], 1);
  }, APE);
  s.part((p) => {
    p.rrect(X(1), Y(1) - 1, 10, 8, FACE[2], 2);
    p.rect(X(2), Y(1) - 1, 4, 1, FACE[3]);
  }, null);
  s.eye(X(2), Y(1), { w: 2, h: 2 }).eye(X(4) + 1, Y(1), { w: 2, h: 2 });
  s.rect(X(3), Y(3), 3, 1, FACE[0]).set(X(2), Y(2) + 1, 'cheek').set(X(5) + 1, Y(2) + 1, 'cheek');
  return s;
}
function laub(s, X, Y) {
  s.part((p) => {
    p.rrect(X(4), Y(2), 64, 18, REED[3], 3);
    p.rrect(X(8), Y(-1), 44, 8, REED[3], 2);
    p.shadeShape(REED[3], REED, { depth: 3, highlight: 1 });
    p.rect(X(4), Y(9), 64, 4, REED[2]).rect(X(5), Y(11), 62, 1, REED[1]);
    p.rect(X(10), Y(-1), 24, 1, REED[4]).rect(X(6), Y(3), 12, 1, REED[4]);
    p.pattern(X(6), Y(4), 60, 8, REED[4], { kind: 'dots', step: 6, only: REED[3] });
  }, REED);
}
function affenGrund() {
  const s = canvas(40, 48, { t: 1 });
  const X = (dx) => 2 * dx, Y = (dy) => s.oy + 2 * dy;
  // Stamm mit Rinde, Ast, Plattform mit Stütze
  s.part((p) => {
    p.rect(X(3), Y(35), 2, 26, WOOD[1]).rect(X(3), Y(35), 1, 26, WOOD[2]);
  }, WOOD);
  s.part((p) => {
    vol(p, WOOD[2], WOOD, (q) => q.rect(X(18), Y(10), 10, 76, WOOD[2]), { depth: 1 });
    p.rect(X(18), Y(10), 2, 76, WOOD[3]).rect(X(22), Y(10), 2, 76, WOOD[1]);
    for (const k of [18, 27, 36, 42]) p.rect(X(19) + 1, Y(k), 3, 1, WOOD[1]);
  }, WOOD);
  s.part((p) => { p.rect(X(4), Y(14), 68, 4, WOOD[1]).rect(X(4), Y(14), 68, 1, WOOD[2]); }, WOOD);
  s.part((p) => {
    p.rect(X(1), Y(32), 34, 6, WOOD[2]);
    p.rect(X(1), Y(32), 34, 1, WOOD[4]).rect(X(1), Y(33), 34, 1, WOOD[3]).rect(X(1), Y(35), 34, 1, WOOD[1]);
    for (const k of [9, 17, 25]) p.rect(X(1) + k, Y(32) + 2, 1, 3, WOOD[1]);
  }, WOOD);
  laub(s, X, Y);
  // Seil oben (fest)
  s.rect(X(31), Y(14), 2, 24, 'birch3').rect(X(31) + 1, Y(14), 1, 24, 'birch2');
  s.rect(X(30), Y(14) - 1, 4, 3, 'birch1');
  return s;
}
function seil() {
  const s = new Sprite(2, 16); s.pivot = { x: 0, y: 0 };
  s.rect(0, 0, 2, 16, 'birch3').rect(1, 0, 1, 16, 'birch2');
  return s;
}
{
  const g = affenGrund();
  put(T('affen.grund'), g);
  const all = clone(g);
  all.blit(seil(), 2 * 31, all.oy + 2 * 26);
  affe(1, 1, false, all, [2 * 28, all.oy + 2 * 35]);
  affe(0, 0, true, all, [2 * 6, all.oy + 2 * 23]);
  put(T('affen'), all);
  put(T('affen.affe1'), affe(1, 1, false));
  put(T('affen.affe2.ruhig'), affe(0, 0, true));
  put(T('affen.affe2.kratzt'), affe(1, 0, true));
  put(T('affen.affe2.winkt'), affe(0, 1, true));
  put(T('affen.affe2.hoch'), affe(1, 1, true));
  put(T('affen.seil'), seil());
}

// ---------------------------------------------------------------- Schildkröten 32×10
// Kröte = Wander-Teil, Pivot = Ursprung (tx, y) von drawKroete.
function kroete(d, kopf, schritt, into = null, at = null) {
  const s = into || (() => { const c = new Sprite(34, 20); c.pivot = { x: 8, y: 2 }; return c; })();
  const bx = at ? at[0] : 8, by = at ? at[1] : 2;
  const X = (dx) => bx + 2 * dx, Y = (dy) => by + 2 * dy;
  const f = schritt ? 1 : 0;
  s.part((p) => { p.rrect(X(1 + f), Y(8), 4, 2, TSKIN[2], 0); p.rrect(X(7 - f), Y(8), 4, 2, TSKIN[2], 0); }, TSKIN);
  s.part((p) => {
    const kx = d > 0 ? 9 : (kopf ? -3 : -1);
    p.rrect(X(kx), Y(4), kopf ? 8 : 4, 6, TSKIN[3], 2);
    p.rect(X(kx) + 1, Y(4), kopf ? 4 : 2, 1, TSKIN[4]);
  }, TSKIN);
  s.part((p) => {
    p.rrect(X(0), Y(3), 20, 12, SHELL[2], 4);
    p.rrect(X(1), Y(2), 18, 6, SHELL[2], 4);
    p.shadeShape(SHELL[2], SHELL, { depth: 2, highlight: 1 });
    p.rect(X(1), Y(7), 16, 2, SHELL[1]);
    p.rect(X(2), Y(4), 7, 1, SHELL[3]).rect(X(3), Y(2) + 1, 3, 1, SHELL[4]);
    p.rect(X(4) + 1, Y(4) + 1, 1, 4, SHELL[1]).rect(X(7) + 1, Y(4) + 1, 1, 4, SHELL[1]);
    p.rect(X(1), Y(7) - 1, 18, 1, 'yellow2');
  }, SHELL);
  if (kopf) {
    const ex = d > 0 ? X(11) : X(-2);
    s.eye(ex, Y(4) + 1, { w: 2, h: 2 });
    s.set(d > 0 ? X(12) + 1 : X(-3), Y(5) + 1, 'cheek');
  }
  return s;
}
function kroetenGrund() {
  const s = canvas(32, 10, { t: 1 });
  const X = (dx) => 2 * dx, Y = (dy) => s.oy + 2 * dy;
  s.rrect(X(0), Y(8), 64, 4, SAND[2], 1);
  s.rect(X(3), Y(9) + 1, 52, 1, SAND[1]).rect(X(2), Y(8), 20, 1, SAND[3]);
  s.set(X(10), Y(9), SAND[1]).set(X(20), Y(9), SAND[4]).set(X(26), Y(8) + 1, SAND[1]);
  s.part((p) => {
    p.rrect(X(27), Y(6), 8, 4, 'grass3', 1).rrect(X(28), Y(5) - 1, 3, 4, 'grass3', 1);
    p.rect(X(27) + 2, Y(7), 4, 1, 'grass4').rect(X(28), Y(6), 1, 2, 'grass2');
  }, R_.grass);
  return s;
}
{
  const g = kroetenGrund();
  put(T('schildkroeten.grund'), g);
  const all = clone(g);
  kroete(1, true, 0, all, [2 * 1, all.oy - 2]);
  kroete(-1, false, 0, all, [2 * 17, all.oy]);
  put(T('schildkroeten'), all);
  put(T('schildkroeten.kroete.rechts.0'), kroete(1, true, 0), { tag: T('schildkroeten.kroete.rechts'), duration: 500 });
  put(T('schildkroeten.kroete.rechts.1'), kroete(1, true, 1), { tag: T('schildkroeten.kroete.rechts'), duration: 500 });
  put(T('schildkroeten.kroete.links'), kroete(-1, false, 0));
  put(T('schildkroeten.kroete.links.kopf'), kroete(-1, true, 0));
}

// ---------------------------------------------------------------- Zootor 30×36
// Leinwand 33×40 logisch (1 px links, 2 px rechts, 4 px oben für die Fähnchen). Pivot (2, 80).
function tor(f) {
  const s = canvas(30, 36, { l: 1, r: 2, t: 4 });
  const X = (dx) => s.ox + 2 * dx, Y = (dy) => s.oy + 2 * dy;
  // Fahnenstangen und Fähnchen
  s.part((p) => { p.rect(X(2), Y(-3), 2, 14, STEEL[1]).rect(X(27), Y(-3), 2, 14, STEEL[1]); p.set(X(2), Y(-3), STEEL[3]).set(X(27), Y(-3), STEEL[3]); }, STEEL);
  s.part((p) => {
    p.poly([[X(3) + 2, Y(-3 + f)], [X(7) + 2, Y(-3 + f) + 1], [X(7), Y(-3 + f) + 6], [X(3) + 2, Y(-3 + f) + 6]], RED[2]);
    p.rect(X(3) + 2, Y(-3 + f), 5, 1, RED[3]);
  }, RED);
  s.part((p) => {
    const g = 1 - f;
    p.poly([[X(28) + 2, Y(-3 + g)], [X(32), Y(-3 + g) + 1], [X(31) + 1, Y(-3 + g) + 6], [X(28) + 2, Y(-3 + g) + 6]], R_.blue[2]);
    p.rect(X(28) + 2, Y(-3 + g), 4, 1, R_.blue[3]);
  }, R_.blue);
  // Pfosten
  for (const dx of [1, 25]) s.part((p) => {
    vol(p, WOOD[2], WOOD, (q) => q.rect(X(dx), Y(8), 8, 56, WOOD[2]), { depth: 1 });
    p.rect(X(dx), Y(8), 2, 56, WOOD[3]).set(X(dx), Y(8), WOOD[4]);
    for (const k of [16, 24, 32]) p.rect(X(dx) + 2, Y(k), 5, 1, WOOD[1]);
  }, WOOD);
  // Schild
  s.part((p) => {
    vol(p, GREEN[2], GREEN, (q) => q.rrect(X(-1) + 1, Y(4), 62, 16, GREEN[2], 2));
    p.rect(X(0) + 2, Y(5) - 1, 54, 1, GREEN[3]).set(X(0) + 1, Y(5), GREEN[4]);
    p.rect(X(0) + 1, Y(11) - 1, 60, 1, GREEN[1]);
    // Giraffe, Sonne, Elefant als Bildchen
    p.rect(X(6), Y(6), 4, 8, GIR[2]).rrect(X(7), Y(5), 6, 4, GIR[2], 1).set(X(6), Y(7) + 1, GIR_F).set(X(7), Y(9) + 1, GIR_F);
    p.set(X(9), Y(5) + 1, 'eye').rect(X(6), Y(6), 1, 8, GIR[3]);
    p.rrect(X(12), Y(6) + 1, 8, 7, R_.yellow[2], 2).set(X(13), Y(6) + 2, R_.yellow[4]).rect(X(13) + 1, Y(6), 2, 1, R_.yellow[3]);
    p.rrect(X(19), Y(7), 12, 6, ELE[2], 2).rect(X(18), Y(8), 2, 6, ELE[2]).rect(X(19), Y(7), 6, 1, ELE[3]);
    p.rect(X(24), Y(7) + 1, 2, 2, EAR[3]).set(X(20), Y(8) + 1, 'eye');
  }, GREEN);
  // Glöckchen
  s.part((p) => { p.rect(X(14), Y(12), 2, 4, STEEL[1]); p.rrect(X(13), Y(14), 6, 6, R_.yellow[2], 2); p.set(X(13) + 1, Y(14) + 1, R_.yellow[4]); p.rect(X(14) + 1, Y(16) + 1, 2, 1, R_.yellow[0]); }, R_.yellow);
  return s;
}
put(T('tor'), tor(0));
put(T('tor.offen.0'), tor(0), { tag: T('tor.offen'), duration: 167 });
put(T('tor.offen.1'), tor(1), { tag: T('tor.offen'), duration: 167 });

// ---------------------------------------------------------------- Zookarte 24×28
const KARTE = ['giraffe', 'elefant', 'robben', 'pinguine', 'affen', 'flamingos', 'schildkroeten', 'ziege'];
function bildchen(p, k, x, y) {         // x, y = HD-Ecke des 4×5-Feldes (logisch) -> 8×10 HD
  const X = (dx) => x + 2 * dx, Y = (dy) => y + 2 * dy;
  switch (k) {
    case 0: p.rect(X(1), Y(1), 4, 8, GIR[2]).rect(X(2), Y(0), 4, 4, GIR[2]).set(X(1), Y(3), GIR_F).set(X(2), Y(5), GIR_F).set(X(3) + 1, Y(0) + 1, 'eye'); break;
    case 1: p.rrect(x + 2, y + 2, 6, 5, ELE[2], 1).rrect(x, y + 1, 4, 5, ELE[2], 1).rect(x, y + 5, 2, 3, ELE[2]).set(x + 1, y + 8, ELE[2])
      .rect(x + 3, y + 7, 2, 2, ELE[1]).rect(x + 6, y + 7, 2, 2, ELE[1]).rect(x + 3, y + 2, 2, 3, EAR[3]).set(x + 1, y + 2, 'eye'); break;
    case 2: p.rrect(X(0), Y(2), 8, 6, SEAL[2], 1).rrect(X(2), Y(1), 4, 3, SEAL[2], 1).rrect(x + 5, y - 1, 4, 4, RED[2], 1).set(x + 5, y, RED[4]).set(X(3), Y(2), 'eye'); break;
    case 3: p.rrect(x + 1, y, 6, 9, PING[2], 2).rect(x + 3, y + 3, 4, 5, 'porcelain3').rect(x + 7, y + 2, 1, 1, R_.orange[2])
      .rect(x + 2, y + 9, 2, 1, R_.orange[1]).rect(x + 5, y + 9, 2, 1, R_.orange[1]).set(x + 4, y + 1, 'eyeHi'); break;
    case 4: p.rrect(X(1), Y(1), 6, 8, APE[2], 1).rrect(X(1), Y(1), 6, 4, FACE[2], 1).rect(X(0), Y(2), 2, 2, FACE[2]).set(X(2), Y(2), 'eye').set(X(3) + 1, Y(2), 'eye'); break;
    case 5: p.rrect(X(1), Y(1), 6, 4, FLAM[2], 1).rect(X(3), Y(0), 2, 4, FLAM[2]).rect(X(2), Y(3), 2, 4, FLAM[1]).set(X(3) + 1, Y(0), 'eye'); break;
    case 6: p.rrect(X(0), Y(2), 8, 4, SHELL[1], 1).rect(X(1), Y(2), 4, 1, SHELL[3]).rect(X(4), Y(3), 2, 2, TSKIN[3]).rect(X(1), Y(4), 2, 2, TSKIN[3]); break;
    default: p.rect(x + 1, y + 6, 2, 3, 'walnut2').rect(x + 5, y + 6, 2, 3, 'walnut2').rrect(x, y + 2, 7, 5, 'stone3', 1).rect(x + 1, y + 6, 5, 1, 'stone1')
      .rrect(x + 4, y, 4, 4, 'stone3', 1).set(x + 4, y - 1, 'stone1').set(x + 6, y - 1, 'stone1').set(x + 6, y + 1, 'eye').set(x + 7, y + 2, 'cheek'); break;
  }
}
function karte(sel) {
  const s = canvas(24, 28);
  const X = (dx) => 2 * dx, Y = (dy) => 2 * dy;
  s.part((p) => { p.rect(X(5), Y(18), 4, 20, WOOD[1]).rect(X(17), Y(18), 4, 20, WOOD[1]); p.rect(X(5), Y(18), 1, 20, WOOD[2]).rect(X(17), Y(18), 1, 20, WOOD[2]); }, WOOD);
  s.part((p) => {
    vol(p, WOOD[2], WOOD, (q) => q.rrect(X(0) + 1, Y(0) + 1, 46, 38, WOOD[2], 2));
    p.rect(X(1), Y(0) + 1, 40, 1, WOOD[3]).set(X(1), Y(1), WOOD[4]);
    p.rect(X(2), Y(2), 40, 32, R_.cream[2]);
    p.rect(X(2), Y(2), 40, 1, R_.cream[1]).rect(X(2), Y(2), 1, 32, R_.cream[1]);
    p.rect(X(2), Y(10), 40, 2, R_.cream[1]).rect(X(12), Y(2), 2, 32, R_.cream[1]);
    p.rect(X(2) + 1, Y(10) + 1, 39, 1, R_.cream[3]);
    for (let k = 0; k < 8; k++) {
      const bx = X(3 + (k % 4) * 5), by = Y(3 + (k < 4 ? 0 : 8));
      if (k === sel) { p.rrect(bx - 2, by - 2, 12, 14, R_.yellow[2], 1); p.rect(bx - 1, by - 1, 10, 12, R_.cream[3]); p.set(bx - 2 + 1, by - 2, R_.yellow[4]); }
      bildchen(p, k, bx, by);
    }
    p.rrect(X(2), Y(17), 2, 2, RED[2], 0);
  }, WOOD);
  return s;
}
KARTE.forEach((n, k) => put(T(`karte.${n}`), karte(k)));
{
  const s = canvas(24, 28);
  s.sparkle(2 * 21 + 1, 2 * 1 + 1, R_.yellow[4], 1, R_.yellow[2]);
  put(T('karte.funkeln'), s);
}

// ---------------------------------------------------------------- Kiosk 32×32
// Leinwand 32×36 logisch (4 px oben fürs Eisschild). Pivot (0, 72).
const EIS = [['banane', R_.yellow, 3], ['erdbeere', R_.pink, 2], ['minze', R_.teal, 3], ['schoko', R_.walnut, 2]];
const WALL = R_.birch;
function kiosk(k, night) {
  const s = canvas(32, 32, { t: 4 });
  const X = (dx) => 2 * dx, Y = (dy) => s.oy + 2 * dy;
  const [, ER, ei] = EIS[k];
  // Bude
  s.part((p) => {
    vol(p, WALL[3], WALL, (q) => q.rect(X(1) + 1, Y(14), 58, 36, WALL[3]), { depth: 1 });
    p.rect(X(2), Y(15), 56, 1, WALL[4]);
    // Fenster mit Eistheke
    p.rect(X(4), Y(17), 36, 14, night ? 'glassNight' : GLASS[2]);
    p.rect(X(4), Y(17), 36, 1, night ? 'night3' : GLASS[3]);
    if (!night) { p.rect(X(5), Y(18), 6, 1, GLASS[4]).rect(X(5), Y(19), 2, 1, GLASS[4]); }
    p.rect(X(4), Y(17), 1, 14, WALL[1]).rect(X(4), Y(24) - 1, 36, 1, WALL[1]);
    EIS.forEach(([, r, i], j) => { p.rrect(X(5 + 4 * j), Y(22), 6, 4, r[i], 1); p.set(X(5 + 4 * j) + 1, Y(22), r[4]); });
    // Theke
    p.rect(X(2), Y(25), 42, 6, WOOD[2]).rect(X(2), Y(25), 42, 1, WOOD[3]).rect(X(2), Y(28) - 1, 42, 1, WOOD[1]).rect(X(2), Y(25) - 1, 42, 1, WOOD[0]);
    // Tür
    p.rect(X(24), Y(17), 12, 30, WOOD[1]).rect(X(24), Y(17), 12, 1, WOOD[0]).rect(X(24), Y(17), 1, 30, WOOD[0]);
    p.rect(X(25), Y(18), 9, 1, WOOD[2]).rect(X(25), Y(18), 1, 26, WOOD[2]);
    p.rect(X(25), Y(24), 2, 2, R_.yellow[2]).set(X(25), Y(24), R_.yellow[4]);
  }, WALL);
  // Markise rot-weiß
  s.part((p) => {
    for (let i = 0; i < 8; i++) p.rect(X(i * 4), Y(10), 8, 8, i % 2 ? R_.cream[3] : RED[2]);
    p.rect(X(0), Y(10), 64, 1, R_.cream[4]);
    for (let i = 0; i < 8; i++) p.rect(X(i * 4), Y(10) + 1, 8, 1, i % 2 ? R_.cream[4] : RED[3]);
    p.rect(X(0), Y(14), 64, 2, RED[1]);
    for (let i = 0; i < 8; i++) p.rect(X(i * 4) + 2, Y(14) + 2, 4, 1, RED[1]);
  }, RED);
  // Eis-Schild: Waffel und Kugel in der Sorte
  s.part((p) => {
    p.poly([[X(12), Y(3)], [X(20), Y(3)], [X(16) + 1, Y(9)], [X(15) - 1, Y(9)]], 'wood3');
    p.rect(X(12), Y(3), 16, 1, 'wood4');
    for (let j = 0; j < 3; j++) p.line(X(13) + 2 * j * 2, Y(3) + 1, X(13) + 2 * j * 2 + 4, Y(3) + 7, 'wood2');
  }, WOOD);
  s.part((p) => {
    p.rrect(X(11), Y(-3), 20, 14, ER[ei], 4);
    p.shadeShape(ER[ei], ER, { depth: 2, highlight: 1 });
    p.rect(X(13), Y(-2), 6, 2, ER[Math.min(4, ei + 1)]).set(X(13), Y(-2), ER[4]);
    p.rect(X(11), Y(3) + 1, 20, 2, ER[ei]);
    p.set(X(12), Y(4) + 1, ER[ei]).set(X(19), Y(4) + 1, ER[ei]).rect(X(15), Y(4) + 1, 2, 2, ER[ei]);
  }, ER);
  s.set(X(15), Y(0), 'cheek').set(X(17), Y(0), 'cheek');
  return s;
}
EIS.forEach(([n], k) => { put(T(`kiosk.${n}`), kiosk(k, false)); put(T(`kiosk.${n}.nacht`), kiosk(k, true)); });
{
  const s = canvas(32, 32, { t: 4 });
  s.sparkle(2 * 22 + 1, s.oy + 2 * -4 + 1, R_.yellow[4], 1, R_.yellow[2]);
  put(T('kiosk.funkeln'), s);
}

// ---------------------------------------------------------------- Pflegerhaus 28×30
// Leinwand 30×30 logisch (1 px links und rechts fürs Dach). Pivot (2, 60).
function pfleger(offen, night) {
  const s = canvas(28, 30, { l: 1, r: 1 });
  const X = (dx) => s.ox + 2 * dx, Y = (dy) => 2 * dy;
  // Wand mit Brettern
  s.part((p) => {
    vol(p, WOOD[2], WOOD, (q) => q.rect(X(1) + 1, Y(9), 50, 42, WOOD[2]), { depth: 1 });
    p.rect(X(2), Y(10), 48, 1, WOOD[3]);
    for (let i = 0; i < 4; i++) p.rect(X(6 + i * 6), Y(11), 2, 36, WOOD[1]).rect(X(6 + i * 6) + 2, Y(11), 1, 36, WOOD[3]);
    // Fenster
    p.rect(X(3), Y(13), 14, 12, R_.cream[3]).rect(X(3), Y(13), 14, 1, R_.cream[1]);
    p.rect(X(4), Y(14), 10, 8, night ? 'glassNight' : GLASS[2]);
    if (!night) p.rect(X(4), Y(14), 3, 1, GLASS[4]).set(X(4), Y(14) + 1, GLASS[4]);
    p.rect(X(4), Y(18) - 1, 10, 1, R_.cream[2]).rect(X(6) + 1, Y(14), 1, 8, R_.cream[2]);
    // Tür
    if (offen) {
      p.rect(X(14), Y(14), 18, 32, 'walnut1');
      p.rect(X(14), Y(14), 18, 2, 'walnut0');
      p.rrect(X(15), Y(24), 12, 12, R_.blue[2], 1); p.rect(X(15), Y(24), 12, 1, R_.blue[3]).rect(X(15) + 1, Y(25), 1, 10, R_.blue[3]);
      p.rect(X(16), Y(23), 8, 2, R_.glass[1]).rect(X(17), Y(22), 2, 2, R_.glass[1]).set(X(17), Y(23), 'eye');
      p.rect(X(22), Y(15), 2, 30, WOOD[1]).rect(X(23), Y(14), 6, 32, WOOD[2]).rect(X(23), Y(14), 1, 32, WOOD[3]);
    } else {
      p.rect(X(14), Y(14), 18, 32, WOOD[1]).rect(X(14), Y(14), 18, 1, WOOD[0]).rect(X(14), Y(14), 1, 32, WOOD[0]);
      p.rect(X(15), Y(15), 15, 1, WOOD[2]).rect(X(15), Y(15), 1, 30, WOOD[2]);
      p.rect(X(21), Y(22), 2, 2, R_.yellow[2]).set(X(21), Y(22), R_.yellow[4]);
    }
  }, WOOD);
  // Dach in Stufen
  s.part((p) => {
    for (let k = 0; k < 4; k++) {
      p.rect(X(-1 + k * 3), Y(k * 2), 2 * (30 - k * 6), 4, k % 2 ? GREEN[1] : GREEN[2]);
      p.rect(X(-1 + k * 3), Y(k * 2), 2 * (30 - k * 6), 1, k % 2 ? GREEN[2] : GREEN[3]);
    }
    p.rect(X(-1), Y(8), 60, 2, GREEN[0]);
    p.set(X(9), Y(6), GREEN[4]).set(X(3), Y(0), GREEN[4]);
  }, GREEN);
  // Mütze am Haken
  s.set(X(25), Y(12), STEEL[1]).set(X(25) + 1, Y(12), STEEL[1]).set(X(25), Y(12) + 1, STEEL[0]);
  s.part((p) => {
    p.rrect(X(23), Y(13), 10, 4, GREEN[2], 1).rect(X(22), Y(15), 6, 2, GREEN[1]);
    p.rect(X(23) + 1, Y(13), 6, 1, GREEN[3]).rect(X(25), Y(13) + 1, 2, 2, R_.yellow[2]);
  }, GREEN);
  return s;
}
put(T('pflegerhaus'), pfleger(false, false));
put(T('pflegerhaus.offen'), pfleger(true, false));
put(T('pflegerhaus.nacht'), pfleger(false, true));
put(T('pflegerhaus.offen.nacht'), pfleger(true, true));

// ---------------------------------------------------------------- Bank 26×10, Laterne 10×30, Wegweiser 14×28
{
  const s = canvas(26, 10);
  const X = (dx) => 2 * dx, Y = (dy) => 2 * dy;
  s.part((p) => { p.rect(X(2), Y(6), 4, 8, STEEL[1]).rect(X(22), Y(6), 4, 8, STEEL[1]); p.rect(X(2), Y(6), 1, 8, STEEL[2]).rect(X(22), Y(6), 1, 8, STEEL[2]); p.rect(X(3), Y(3), 2, 4, STEEL[1]).rect(X(22), Y(3), 2, 4, STEEL[1]); }, STEEL);
  s.part((p) => {
    vol(p, GREEN[2], GREEN, (q) => q.rrect(X(1), Y(0) + 1, 48, 5, GREEN[2], 1), { depth: 1 });
    p.rect(X(2), Y(0) + 2, 40, 1, GREEN[3]).set(X(1) + 1, Y(0) + 2, GREEN[4]);
  }, GREEN);
  s.part((p) => {
    vol(p, GREEN[2], GREEN, (q) => q.rrect(X(0) + 1, Y(4), 50, 5, GREEN[2], 1), { depth: 1 });
    p.rect(X(1), Y(4), 44, 1, GREEN[3]).set(X(0) + 2, Y(4) + 1, GREEN[4]);
  }, GREEN);
  put(T('bank'), s);
}
function laterne(an) {
  const s = canvas(10, 30, { t: 1 });
  const X = (dx) => 2 * dx, Y = (dy) => s.oy + 2 * dy;
  s.part((p) => {
    p.rect(X(4), Y(9), 4, 40, STEEL[1]).rect(X(4), Y(9), 1, 40, STEEL[3]).rect(X(4) + 1, Y(9), 1, 40, STEEL[2]);
    p.rrect(X(2) + 1, Y(28), 10, 4, STEEL[1], 1).rect(X(2) + 2, Y(28), 6, 1, STEEL[2]);
  }, STEEL);
  s.part((p) => {
    p.rrect(X(1) + 1, Y(1), 14, 16, STEEL[1], 1);
    p.rect(X(2), Y(2), 12, 12, an ? R_.lamp[2] : R_.lavender[3]);
    if (an) p.rect(X(2) + 2, Y(2) + 2, 8, 8, R_.lamp[3]).rect(X(4), Y(4), 4, 4, R_.lamp[4]);
    else p.rect(X(2), Y(2), 4, 2, R_.lavender[4]).rect(X(5), Y(5), 1, 6, R_.lavender[2]);
    p.rect(X(2), Y(2), 4, 1, 'glint');
    p.rect(X(3), Y(0), 8, 2, STEEL[1]).rect(X(4), Y(-1), 2, 2, STEEL[1]).set(X(3) + 1, Y(0), STEEL[3]);
  }, STEEL);
  return s;
}
put(T('laterne.aus'), laterne(false));
put(T('laterne.an'), laterne(true));
{
  const s = canvas(14, 28);
  const X = (dx) => 2 * dx, Y = (dy) => 2 * dy;
  s.part((p) => { vol(p, WOOD[1], WOOD, (q) => q.rect(X(5), Y(8), 6, 40, WOOD[1]), { depth: 1 }); p.rect(X(5), Y(8), 1, 40, WOOD[3]); }, WOOD);
  s.part((p) => {
    p.rect(X(0) + 1, Y(1), 23, 18, GREEN[2]);
    p.poly([[X(12), Y(2)], [X(14) - 1, Y(5) + 1], [X(12), Y(9)]], GREEN[2]);
    p.shadeShape(GREEN[2], GREEN, { depth: 1, highlight: 1 });
    p.rect(X(1), Y(2), 18, 1, GREEN[3]);
    // Giraffe und Elefant
    p.rect(X(3), Y(5), 6, 6, GIR[2]).rect(X(5), Y(3), 2, 6, GIR[2]).rect(X(5), Y(2), 4, 2, GIR[2]).set(X(4), Y(6) + 1, GIR_F).set(X(6), Y(2) + 1, 'eye');
    p.rrect(X(8), Y(4), 6, 6, ELE[2], 1).rect(X(7), Y(6), 2, 4, ELE[2]).set(X(9), Y(4) + 1, 'eye').rect(X(10), Y(5), 2, 2, EAR[3]);
  }, GREEN);
  put(T('wegweiser'), s);
}

// ---------------------------------------------------------------- Hand-Dinge (Pivot = Handpunkt, Slice „griff“)
// Eis: Waffel (x-1 … x+1, y-3 … y), Kugel (x-2 … x+2, y-6 … y-4). Leinwand logisch x-3 … x+3, y-7 … y+1.
EIS.forEach(([n, ER, ei]) => {
  const s = new Sprite(14, 16); s.pivot = { x: 6, y: 14 };
  const X = (dx) => 6 + 2 * dx, Y = (dy) => 14 + 2 * dy;
  s.part((p) => {
    p.poly([[X(-1), Y(-3)], [X(2), Y(-3)], [X(0) + 1, Y(1)], [X(0), Y(1)]], 'wood3');
    p.line(X(-1) + 1, Y(-3) + 1, X(0) + 1, Y(-3) + 4, 'wood2').line(X(1), Y(-3) + 1, X(0), Y(-3) + 4, 'wood2');
  }, WOOD);
  s.part((p) => {
    p.rrect(X(-2), Y(-6), 10, 7, ER[ei], 2);
    p.shadeShape(ER[ei], ER, { depth: 1, highlight: 1 });
    p.set(X(-1), Y(-6) + 1, ER[4]).set(X(-1) + 1, Y(-6) + 1, ER[Math.min(4, ei + 1)]);
  }, ER);
  put(`item.zoo:eis_${n}`, s);
});
{
  const s = new Sprite(12, 16); s.pivot = { x: 6, y: 12 };
  const X = (dx) => 6 + 2 * dx, Y = (dy) => 12 + 2 * dy;
  s.part((p) => {
    p.rrect(X(-2), Y(-4), 8, 10, WALL[2], 1);
    p.shadeShape(WALL[2], WALL, { depth: 1, highlight: 1 });
    p.rect(X(-2), Y(-4), 8, 2, WALL[1]).rect(X(-2), Y(-4) + 2, 8, 1, WALL[3]);
    p.rect(X(-1), Y(-1), 4, 3, R_.green[2]).set(X(-1), Y(-1), R_.green[3]);
  }, WALL);
  s.rect(X(-1), Y(-5), 2, 2, KORN).rect(X(1), Y(-5) + 1, 2, 1, KORN);
  put('item.zoo:futtertuete', s);
}

// ---------------------------------------------------------------- Partikel (≤ 8×8, Pivot = Partikelpunkt (x, y))
function partikel(name, w, h, px, py, fn) { const s = new Sprite(w, h); s.pivot = { x: px, y: py }; fn(s); put(`p.zoo:${name}`, s); }
partikel('heu', 6, 6, 0, 2, (s) => { s.rect(0, 2, 4, 2, 'sand2').rect(0, 3, 4, 1, 'sand1').rect(2, 0, 2, 2, 'sand1').set(5, 3, 'sand3').set(1, 2, 'sand3'); });
partikel('moehre', 8, 4, 2, 1, (s) => { s.rect(0, 1, 6, 2, R_.orange[2]).rect(0, 1, 4, 1, R_.orange[3]).set(0, 2, R_.orange[1]).rect(6, 0, 2, 2, 'green2').set(7, 2, 'green1'); });
partikel('blatt', 4, 4, 0, 0, (s) => { s.rect(0, 0, 4, 4, 'leaf2').rect(2, 0, 2, 2, 'leaf3').set(0, 3, 'leaf1').set(3, 0, 'leaf4'); });
partikel('fisch', 8, 6, 2, 2, (s) => { s.rrect(0, 1, 6, 3, 'glass1', 1).rect(1, 1, 3, 1, 'glass2').rect(6, 0, 2, 2, 'glass0').rect(6, 3, 2, 2, 'glass0').set(1, 2, 'eye'); });
partikel('banane', 8, 4, 2, 2, (s) => { s.rect(0, 2, 6, 2, R_.yellow[2]).rect(1, 2, 4, 1, R_.yellow[3]).rect(5, 0, 2, 3, R_.yellow[2]).set(6, 0, 'walnut1').set(0, 3, R_.yellow[1]); });
partikel('salat', 4, 4, 0, 0, (s) => { s.rect(0, 0, 4, 4, 'grass3').rect(1, 1, 2, 2, 'grass4').set(0, 3, 'grass2'); });
partikel('krabbe', 4, 2, 0, 0, (s) => { s.rect(0, 0, 4, 2, R_.orange[2]).set(0, 0, R_.orange[3]).set(3, 1, R_.orange[1]); });
partikel('tropfen', 2, 4, 0, 0, (s) => { s.rect(0, 0, 2, 4, 'water3').set(0, 1, 'water4').set(1, 3, 'water2'); });
partikel('feder', 4, 4, 0, 0, (s) => { s.rect(0, 0, 4, 2, 'pink4').set(3, 1, 'pink3').rect(0, 2, 2, 2, FLAM[2]); });
partikel('korn', 2, 2, 0, 0, (s) => { s.rect(0, 0, 2, 2, KORN).set(0, 0, 'sand3'); });

// ---------------------------------------------------------------- Symbole 7×7 -> 14×14
{
  const s = new Sprite(14, 14);   // Giraffenkopf
  s.part((p) => {
    p.rect(4, 2, 6, 4, GIR[2]).rect(2, 2, 8, 6, GIR[2]).rect(4, 6, 10, 4, GIR[2]).rect(4, 10, 4, 4, GIR[2]);
    p.shadeShape(GIR[2], GIR, { depth: 1, highlight: 1 });
    p.rect(2, 0, 2, 2, 'walnut2').rect(6, 0, 2, 2, 'walnut2');
    p.rect(4, 4, 2, 2, GIR_F).rect(4, 10, 2, 2, GIR_F).rect(10, 8, 2, 2, GIR[4]);
  }, null);
  s.eye(6, 4, { w: 2, h: 2 }).set(8, 6, 'cheek');
  s.outline(GIR[0]);
  put('icon.zoo:giraffe', s);
}
{
  const s = new Sprite(14, 14);   // Elefant
  s.part((p) => {
    p.rrect(4, 2, 8, 6, ELE[2], 1).rrect(2, 4, 12, 6, ELE[2], 1).rect(2, 10, 2, 2, ELE[2]).rect(6, 10, 2, 2, ELE[2]).rect(10, 10, 2, 2, ELE[2]);
    p.rect(0, 6, 2, 4, ELE[2]);
    p.shadeShape(ELE[2], ELE, { depth: 1, highlight: 1 });
    p.rect(6, 4, 4, 4, EAR[3]);
  }, null);
  s.eye(4, 6, { w: 2, h: 2 });
  s.outline(ELE[0]);
  put('icon.zoo:elefant', s);
}
{
  const s = new Sprite(14, 14);   // Eis
  s.part((p) => {
    p.rrect(2, 0, 10, 6, R_.yellow[2], 2);
    p.shadeShape(R_.yellow[2], R_.yellow, { depth: 1, highlight: 1 });
    p.set(6, 2, 'cream3').set(4, 1, R_.yellow[4]);
    p.poly([[4, 6], [10, 6], [7, 13], [7, 13]], 'wood3');
    p.set(6, 8, 'wood2').set(8, 9, 'wood2');
  }, null);
  s.outline(R_.yellow[0]);
  put('icon.zoo:eis', s);
}

// ---------------------------------------------------------------- Pflegerkleidung (charLayers)
// Weste: Streifen links/rechts über den ganzen Rumpf, Abzeichen. Pivot = Rumpf oben links (F.bx, F.bodyTop).
for (const [bw, bh] of [[6, 4], [7, 5], [8, 7], [8, 8]]) {
  const s = new Sprite(2 * bw, 2 * bh); s.pivot = { x: 0, y: 0 };
  s.rect(0, 0, 4, 2 * bh, GREEN[2]).rect(2 * bw - 4, 0, 4, 2 * bh, GREEN[2]);
  s.rect(0, 0, 1, 2 * bh, GREEN[3]).rect(3, 0, 1, 2 * bh, GREEN[1]).rect(2 * bw - 4, 0, 1, 2 * bh, GREEN[3]).rect(2 * bw - 1, 0, 1, 2 * bh, GREEN[1]);
  s.rect(0, 2 * bh - 1, 4, 1, GREEN[0]).rect(2 * bw - 4, 2 * bh - 1, 4, 1, GREEN[0]);
  s.rect(2 * bw - 4, 4, 2, 2, R_.yellow[2]).set(2 * bw - 4, 4, R_.yellow[4]);
  put(`fig.rumpf.b${bw}x${bh}.zoo:weste`, s);
}
// Mütze (schaut nach rechts, Schirm rechts; bei dir < 0 spiegelt der Kern): logisch hx-1 … hx+hw+2, top-2 … top+1.
for (const hw of [8, 9, 10]) {
  const s = new Sprite(2 * (hw + 4) + 2, 2 * 4 + 2); s.pivot = { x: 3 + hw, y: 5 };   // Pivot = Kopfmitte oben (hx + hw/2, headTop), Konvention der Kopfteile, die der Kern setzt (plan/04 §6.2, hd-int)
  const X = (dx) => 3 + 2 * dx, Y = (dy) => 5 + 2 * dy;
  s.part((p) => {
    p.rrect(X(-1), Y(-1), 2 * (hw + 2), 6, GREEN[2], 1);
    p.rrect(X(0), Y(-2), 2 * hw, 3, GREEN[3], 1);
    p.rect(X(0) + 1, Y(-2), 2 * hw - 6, 1, GREEN[4]);
    p.rect(X(-1), Y(1), 2 * (hw + 2), 1, GREEN[1]);
    p.rect(X(hw), Y(1), 6, 2, GREEN[1]).rect(X(hw), Y(1), 6, 1, GREEN[2]);
    p.rrect(X(Math.floor(hw / 2)), Y(0) - 1, 2, 3, R_.yellow[2], 0).set(X(Math.floor(hw / 2)), Y(0) - 1, R_.yellow[4]);
  }, GREEN);
  put(`fig.kopf.k${hw}.zoo:muetze`, s);
}

// ---------------------------------------------------------------- schreiben
const out = sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 3, cols: 5, night: true });
export default out;
