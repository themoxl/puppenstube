// Objektblatt des Packs „Märchenschloss“ (schloss): alle Dinge, Hand-Dinge, Kronen/Gewänder (charLayers),
// Symbole und Partikel in HD (2×). Der Ort (Kulisse, Wimpel, Falter) kommt aus ort-*.mjs (anderer Generator).
// Start: node src/packs/66-schloss/art-src/schloss.mjs [--vorschau]  → art/schloss.png + schloss.json
//
// Frame-Name → Herkunft (10-dinge.js / 00-pack.js). Sprite-Größe = 2w×2h; ragt etwas über das logische
// Rechteck hinaus (Spitzen, Fahnen, Fontäne, offene Türen), hat der Frame einen Pivot (Slice) auf (x, y+h).
//   schloss:thron            18×28  drawThron, variant 0 Gold/Rot; .funkeln = s.open>0 && blink (Stein blitzt)
//   schloss:thron.funkeln
//   schloss:thron.v1         variant 1 Silber/Blau; .v1.funkeln
//   schloss:kronkissen.krone|diadem|kranz   12×18  drawKronkissen, s.wahl 0/1/2; .<wahl>.funkeln = open && blink
//   schloss:kronleuchter.aus|an             24×14  drawKronleuchter, s.on
//   schloss:kronleuchter.aus|an.klingen.0-5 (Tag) s.wiggle/s.open: Glanz wandert über die Kristalle (S.time·4)
//   schloss:wandleuchte.aus|an              10×12  drawWandleuchte, s.on (Spitze ragt 1 px nach oben)
//   schloss:spieluhr.aus                    14×20  drawSpieluhr, s.spielt == 0 (Deckel zu)
//   schloss:spieluhr.an.0-3 (Tag)           s.spielt > 0: Deckel auf, Tänzerin dreht sich (S.time·3), Kurbel (S.time·2)
//   schloss:tanzflaeche                     96×4   drawTanzflaeche
//   schloss:tanzflaeche.schimmer.0-11 (Tag) s.open > 0: Schimmer-Welle mit Stern (k = (1,6−open)·8)
//   schloss:riesentorte.<sorte>.<stueck>    26×30  drawTorte, sorte = s.wahl erdbeer|schoko|zitrone|minze,
//                                           stueck = s.stueck 0 voll | 1 angeschnitten | 2 halb | 3 rest
//   schloss:schlossofen.aus|an|aus.nacht    20×22  drawOfen, s.on, night (Fenster glassNight)
//   schloss:teleskop.<links|oben|rechts>[.nacht][.funkeln]  16×22  drawTeleskop, s.wahl 0/1/2, night (Linse),
//                                           funkeln = (night || open) && blink (Stern über der Linse)
//   schloss:himmelbett.offen|zu             40×30  drawHimmelbett, s.on (Vorhänge zu)
//   schloss:kleidertruhe.zu|offen           22×32  drawSchrank, s.open > 0 (Türen ragen 3 px zu beiden Seiten)
//   schloss:springbrunnen.ruhig.0-2 (Tag)   30×26  drawBrunnen, Wasser plätschert (S.time·4)
//   schloss:springbrunnen.hoch.0-2 (Tag)    s.open > 0: hohe Fontäne
//   schloss:springbrunnen.bogen[.hoch].0-2 (Tag)  s.bogen > 0 && !night: Regenbogen dazu
//   schloss:kutsche                         52×30  drawKutsche (nach rechts; dir < 0 spiegelt die Laufzeit)
//   schloss:kutsche.wiehern                 s.open > 0: Kopf hoch
//   schloss:kutsche.fahrt.0-1 (Tag)         s.fahrt > 0: Beine und Speichen wechseln (S.time·6/8)
//   schloss:schlosskatze.steht.0-3 (Tag)    14×12  drawKatze, Schwanz wedelt (sin(S.time·3)); Rand 2 px links/rechts
//   schloss:schlosskatze.lauf.0-1 (Tag)     s.lauf > 0 (S.time·8)
//   schloss:schlosskatze.sitzt              s.open > 0 (gestreichelt, sitzt auf)
//   schloss:schlosskatze.schlaf             s.schlaf && !open
//   schloss:laterne.aus|an                  10×30  drawLaterne, s.on
//   schloss:hecke[.v1|.v2][.bluehen]        18×22  drawHecke, variant Kugel/Herz/Kegel, s.open > 0 = Blüten
//   schloss:tor, schloss:tor.wehen.0-1 (Tag) 28×38 drawTor, s.open > 0: Fahnen flattern (S.time·4)
//   schloss:wegweiser                       14×28  drawWegweiser (Pfeilspitze ragt 1 px nach rechts)
// Hand-Dinge (items, Pivot = Handpunkt F.handR):
//   item.schloss:tortenstueck, item.schloss:toertchen
// charLayers (00-pack.js), nach rechts schauend, Pivot = Bezugspunkt aus F:
//   fig.kopf.<k8|k9|k10>.schloss:krone|diadem|blumenkranz   Krone (ueber), Pivot = Kopfmitte oben (hx + hw/2, headTop)
//   fig.rumpf.<b>.schloss:ballkleid.<lang>   Gewand 1, Rock lang = sitzend 2, sonst max(2, lh−1) (2–5)
//   fig.rumpf.<b>.schloss:prinzenrock         Gewand 2
//   fig.rumpf.<b>.schloss:hermelin            Gewand 3, Kragen + Umhangkanten (koerper)
//   fig.rumpf.<b>.schloss:umhang.<hoehe>      Gewand 3, Umhang hinten (unter), hoehe = F.y−1−bodyTop
//   b = b6x4 | b7x5 | b8x7 | b8x8; Pivot = Rumpf oben links (F.bx, F.bodyTop)
// Symbole: icon.schloss:schloss, icon.schloss:krone (14×14)
// schloss:schein.<laterne|kronleuchter|wandleuchte|schlossofen>.<aussen|weit|mitte|nah|kern>  Nachtglanz (20-ort.js):
//   runder Lichthof aus fünf Scheiben je Leuchte, Rand gedithert, Pivot Mitte; Alpha setzt der Code
// Partikel (Pivot = Zeichenpunkt x, y): p.schloss:tropfen,
//   p.schloss:streusel.rosa|gelb|blau|gruen|creme (Farbe nach p.seed·5, keine Animation),
//   p.schloss:kristall.links|rechts (Glitzerpunkt links, bei seed > 0,5 rechts), p.schloss:sternschnuppe, p.schloss:staub
// Posen: keine mit draw/overlay (nur arms/bob/fx). Tierarten, Frisuren, Gesichter: keine.
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Sprite, RAMPS, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// ---------------------------------------------------------------- Farben (nur PAL/RAMPS)
const GOLD = RAMPS.gold;
const ROT = RAMPS.roof;                                              // Samt #d9555a
const BLAU = RAMPS.blue;
const ROSA = RAMPS.pink;
const HOLZ = RAMPS.wood;
const SILBER = ['#454760', '#a3a3ad', '#d3d3e2', '#eeeef4', '#ffffff'];
const LILA = ['#4e3a86', '#a27ad8', '#c7a8ef', '#ecdcff', '#fbf4ff']; // Kutsche, Spieluhr #b9a2e6
const LILA_D = RAMPS.lilac;
const MARMOR = RAMPS.porcelain;
const CREME = RAMPS.cream;
const TUCH = ['#cf6c9c', '#ffbfd8', '#ffe2ee', '#fffaf2', '#ffffff'];  // Tischtuch, Stein #f5d6e4
const DACH = ['#2f3f78', '#5b9bd5', '#8dc2ef', '#cde6fb', '#ffffff']; // Turmdach #8fb7e8
const LAV = RAMPS.lavender;
const LAMPE = RAMPS.lamp;
const STAHL = RAMPS.steel;
const WASSER = RAMPS.water;
const GLAS = RAMPS.glass;
const LAUB = RAMPS.leaf;
const TOPF = RAMPS.coral;
const STERN = '#fff3b0';                                             // fire4
const NACHTGLAS = '#2b3566';                                         // C.glassNight

// ---------------------------------------------------------------- Rahmen
// fr(lw, lh, {t,l,r,b}): Sprite 2lw×2lh plus Rand (HD-px). X/Y rechnen logische Koordinaten
// (bezogen auf x, y des Typs) in Sprite-Pixel um. Mit Rand bekommt der Frame einen Pivot auf (x, y+h).
function fr(lw, lh, m = {}) {
  const t = m.t || 0, l = m.l || 0, r = m.r || 0, b = m.b || 0;
  const s = new Sprite(2 * lw + l + r, 2 * lh + t + b);
  s.meta = { lw, lh, pivot: t || l || r || b ? { x: l, y: t + 2 * lh } : null };
  s.X = (v) => l + 2 * v;
  s.Y = (v) => t + 2 * v;
  return s;
}

const sheet = new SheetBuilder('schloss');
const vorschau = [];
function put(name, s, opts = {}) {
  const o = { ...opts };
  if (s.meta && s.meta.pivot && !o.pivot) o.pivot = s.meta.pivot;
  if (s.meta && !s.meta.pivot && !o.pivot) o.logical = [s.meta.lw, s.meta.lh];
  if (sheet.items.some((i) => i.name === name)) throw new Error('doppelt: ' + name);
  // SheetBuilder lässt keine ':' zu, plan/04 §2.3 verlangt aber die Typ-Id samt Präfix: Platzhalter, dann umbenennen.
  if (o.tag) o.tag = o.tag.replace(/:/g, '__');
  sheet.add(name.replace(/:/g, '__'), s, o);
  const it = sheet.items[sheet.items.length - 1];
  it.name = name;
  if (it.tag) it.tag = it.tag.replace(/__/g, ':');
  vorschau.push({ name, s });
}

// Kleine Helfer
const shade = (p, ramp, base = ramp[2], depth = 1, hl = 1) => p.shadeShape(base, ramp, { depth, highlight: hl });
function knopf(s, x, y, ramp) { s.rect(x, y, 2, 2, ramp[2]); s.set(x, y, ramp[4]); s.set(x + 1, y + 1, ramp[1]); }
function herz(s, x, y, c, cl) {     // 7×6
  s.ascii(['.cc.cc.', 'ccccccc', 'ccccccc', '.ccccc.', '..ccc..', '...c...'], { c }, x, y);
  if (cl) s.set(x + 1, y + 1, cl);
}
function bluete(s, x, y, c, mitte = 'yellow3') {   // 3×3 Plus mit Mitte
  s.set(x + 1, y, c).set(x, y + 1, c).set(x + 2, y + 1, c).set(x + 1, y + 2, c).set(x + 1, y + 1, mitte);
}

// ---------------------------------------------------------------- Thron 18×28
function thron(v, funkeln) {
  const s = fr(18, 28, { t: 4 }), X = s.X, Y = s.Y;
  const ra = v ? SILBER : GOLD, sa = v ? BLAU : ROT;
  s.part((p) => {                                            // Beine
    for (const lx of [2, 14]) p.rect(X(lx) + 1, Y(22), 3, 9, ra[1]).rect(X(lx) + 1, Y(22), 1, 9, ra[2]);
  }, ra);
  s.box(X(2), Y(3), 28, 34, ra, { r: 2 });                   // Lehne
  s.rect(X(2) + 3, Y(3) + 3, 22, 1, ra[3]);
  s.box(X(4) - 1, Y(6) - 1, 22, 26, sa, { r: 2 });           // Samtpolster
  s.rect(X(4) + 1, Y(6) + 1, 16, 1, sa[3]);
  for (const [bx, by] of [[7, 10], [11, 10], [9, 13], [7, 16], [11, 16]]) knopf(s, X(bx), Y(by), sa);
  s.part((p) => {                                            // Krönchen
    p.rect(X(6), Y(1), 14, 5, ra[2]);
    p.rect(X(6), Y(0), 2, 2, ra[2]).rect(X(9) - 1, Y(-1), 4, 4, ra[2]).rect(X(12), Y(0), 2, 2, ra[2]);
    shade(p, ra);
  }, ra);
  const gem = funkeln ? ['#ffffff', '#ffffff'] : v ? [GLAS[2], GLAS[4]] : ['red2', 'red4'];
  s.rect(X(9), Y(1) + 1, 2, 2, gem[0]).set(X(9), Y(1) + 1, gem[1]);
  for (const lx of [0, 14]) {                                // Armlehnen
    s.box(X(lx), Y(15), 8, 12, ra, { r: 1 });
    s.rect(X(lx) + 2, Y(15) + 2, 3, 2, ra[3]).set(X(lx) + 2, Y(15) + 2, ra[4]);
  }
  s.box(X(2), Y(18), 28, 8, sa, { r: 1 });                   // Sitzkissen
  s.rect(X(2) + 2, Y(18) + 2, 22, 1, sa[3]);
  s.box(X(4), Y(22), 20, 4, ra);                             // Zarge
  s.rect(X(8), Y(22) + 1, 12, 1, ra[3]);
  for (const lx of [1, 13]) s.rrect(X(lx), Y(27), 8, 2, ra[0], 1).rect(X(lx) + 2, Y(27), 4, 1, ra[1]);
  if (funkeln) s.sparkle(X(13), Y(-1), '#ffffff', 2, 'lamp2');
  return s;
}

// ---------------------------------------------------------------- Kronkissen 12×18
function kronkissen(wahl, funkeln) {
  const s = fr(12, 18, { t: 4 }), X = s.X, Y = s.Y;
  s.box(X(1), Y(16), 20, 4, MARMOR, { r: 1 });               // Sockel
  s.box(X(4), Y(9) - 1, 8, 17, MARMOR);
  s.rect(X(4) + 4, Y(10), 1, 12, MARMOR[1]);
  s.box(X(0), Y(7), 24, 6, MARMOR, { r: 1 });
  s.rect(X(0) + 2, Y(7) + 4, 20, 1, MARMOR[1]);
  s.part((p) => {                                            // Samtkissen
    p.rrect(X(1) + 1, Y(4), 18, 8, ROT[2], 3);
    shade(p, ROT);
    p.rect(X(1) + 4, Y(4) + 1, 6, 1, ROT[4]);
  }, ROT);
  for (const qx of [X(0) + 1, X(11) - 1]) s.rect(qx, Y(7) - 1, 2, 3, GOLD[2]).set(qx, Y(7) - 1, GOLD[3]).set(qx + 1, Y(7) + 1, GOLD[1]);
  if (wahl === 0) {                                          // Krone
    s.part((p) => {
      p.rect(X(3), Y(2), 12, 4, GOLD[2]);
      p.rect(X(3), Y(1), 2, 2, GOLD[2]).rect(X(5), Y(0), 4, 2, GOLD[2]).rect(X(5) + 1, Y(0) - 1, 2, 1, GOLD[2]).rect(X(8), Y(1), 2, 2, GOLD[2]);
      shade(p, GOLD);
    }, GOLD);
    s.rect(X(5) + 1, Y(2) + 1, 2, 2, 'red2').set(X(5) + 1, Y(2) + 1, 'red4');
  } else if (wahl === 1) {                                   // Diadem
    s.part((p) => {
      p.rect(X(3), Y(3), 12, 2, SILBER[2]).rect(X(5), Y(2), 4, 2, SILBER[2]);
      shade(p, SILBER);
    }, SILBER);
    s.part((p) => { p.rect(X(5) + 1, Y(1) - 1, 2, 3, GLAS[2]).set(X(5) + 1, Y(1) - 1, GLAS[4]); }, GLAS);
  } else {                                                   // Blumenkranz
    s.part((p) => { p.rect(X(3), Y(3), 12, 2, LAUB[2]).rect(X(3), Y(3), 12, 1, LAUB[3]); }, LAUB);
    bluete(s, X(3) - 1, Y(2) - 1, 'pink2');
    bluete(s, X(6) - 1, Y(2) - 2, 'yellow2', 'orange2');
    bluete(s, X(8), Y(2) - 1, 'cream3', 'yellow2');
  }
  if (funkeln) s.sparkle(X(10) + 1, Y(0) + 1, '#ffffff', 2, 'lamp2');
  return s;
}

// ---------------------------------------------------------------- Kronleuchter 24×14 (Decke)
function kronleuchter(an, glanz) {
  const s = fr(24, 14), X = s.X, Y = s.Y;
  s.part((p) => {                                            // Stange und Nabe
    p.rect(X(11), Y(0), 4, 7, GOLD[1]).rect(X(11), Y(0), 1, 7, GOLD[2]);
    p.rect(X(9), Y(3), 12, 4, GOLD[2]).rect(X(9), Y(2), 2, 2, GOLD[2]).rect(X(14), Y(2), 2, 2, GOLD[2]);
    shade(p, GOLD);
  }, GOLD);
  for (let i = 0; i < 5; i++) {                              // Lichtkugeln (keine Kerzen)
    const cx = 6 + i * 9, cy = Y(4) + 2.5;
    s.part((p) => {
      if (an) p.shadeEllipse(cx, cy, 2.6, 2.6, LAMPE, { min: 2 });
      else p.shadeEllipse(cx, cy, 2.6, 2.6, LAV, { min: 1 });
      p.set(cx - 1.5, cy - 1.5, an ? '#ffffff' : LAV[4]);
    }, an ? LAMPE : LAV);
  }
  s.box(X(1), Y(7), 44, 6, GOLD, { r: 1 });                  // Ring
  s.rect(X(1) + 2, Y(7) + 2, 38, 1, GOLD[4]);
  for (let i = 0; i < 6; i++) {                              // Kristalltropfen
    const x = X(3 + i * 4), h = 4 + (i % 2) * 2;
    s.rect(x, Y(10), 2, h, GLAS[2]).set(x, Y(10), GLAS[3]).set(x + 1, Y(10) + h - 1, GLAS[1]);
  }
  s.rect(X(11), Y(10), 4, 5, GLAS[2]).rect(X(11), Y(10), 1, 5, GLAS[3]).rect(X(11) + 3, Y(10), 1, 5, GLAS[1]);
  s.rect(X(11) + 1, Y(13) - 1, 2, 3, an ? LAMPE[2] : GLAS[3]).set(X(11) + 1, Y(13) + 1, an ? LAMPE[1] : GLAS[1]);
  if (glanz >= 0) { const x = X(3 + glanz * 4); s.set(x, Y(10) + 1, '#ffffff').set(x + 1, Y(10) + 2, '#ffffff'); s.set(x - 1, Y(10) + 2, GLAS[4]); }
  return s;
}

// ---------------------------------------------------------------- Wandleuchte 10×12
function wandleuchte(an) {
  const s = fr(10, 12, { t: 4 }), X = s.X, Y = s.Y;
  s.part((p) => {                                            // Halter
    p.rect(X(4), Y(7), 4, 4, GOLD[1]);
    p.rrect(X(3) + 1, Y(8) + 1, 6, 6, GOLD[2], 1);
    shade(p, GOLD);
  }, GOLD);
  const g = an ? LAMPE : LAV;
  s.part((p) => {                                            // Glaskugel
    p.rrect(X(1) + 1, Y(0) + 1, 14, 14, g[2], 4);
    shade(p, g, g[2], 2, 1);
    p.rect(X(1) + 3, Y(0) + 3, 2, 3, '#ffffff').set(X(1) + 5, Y(0) + 3, an ? g[4] : g[3]);
    if (an) p.rect(X(4), Y(3), 4, 4, LAMPE[3]).rect(X(4) + 1, Y(3) + 1, 2, 2, LAMPE[4]);
  }, an ? ['#d9922a'] : LAV);
  s.part((p) => { p.rect(X(2) + 1, Y(7), 12, 2, GOLD[2]); shade(p, GOLD); }, GOLD);   // Fassung unten
  s.part((p) => { p.rect(X(4), Y(-1) + 1, 4, 2, GOLD[2]).set(X(4) + 1, Y(-1), GOLD[3]).set(X(4) + 2, Y(-1), GOLD[2]); }, GOLD);
  return s;
}

// ---------------------------------------------------------------- Spieluhr 14×20
function spieluhr(spielt, f, k) {
  const s = fr(14, 20, { t: 8, r: 2 }), X = s.X, Y = s.Y;
  s.part((p) => {                                            // Fuß und Säule
    p.rect(X(6) + 1, Y(10), 2, 16, HOLZ[2]).rect(X(6) + 1, Y(10), 1, 16, HOLZ[3]);
    p.rrect(X(3) + 1, Y(18), 14, 3, HOLZ[2], 1);
    shade(p, HOLZ);
  }, HOLZ);
  s.box(X(0), Y(8), 28, 6, HOLZ, { r: 1 });                  // Tischchen
  s.rect(X(0) + 2, Y(8) + 1, 22, 1, HOLZ[4]);
  if (spielt) {                                              // Deckel steht hinten auf
    s.box(X(1), Y(-3), 6, 14, LILA_D, { r: 1 });
    s.rect(X(1) + 2, Y(-3) + 3, 2, 7, GLAS[3]).set(X(1) + 2, Y(-3) + 3, '#ffffff');
  }
  s.box(X(1), Y(3), 24, 12, LILA, { r: 1 });                 // Kästchen
  s.rect(X(1) + 1, Y(6), 22, 2, GOLD[2]).rect(X(1) + 1, Y(6), 22, 1, GOLD[3]);
  herz(s, X(6) + 1, Y(3) + 5, 'pink2', 'pink4');
  if (spielt) {                                              // Tänzerin
    s.rect(X(7), Y(0) + 1, 2, 5, GOLD[2]).set(X(7), Y(0) + 1, GOLD[3]);
    s.rect(X(6), Y(1) + 1, 4, 2, GOLD[2]).rect(X(6), Y(1) + 2, 4, 1, GOLD[1]);
    s.part((p) => {
      p.rect(X(6) + 1, Y(-2), 4, 4, ROSA[2]);               // Kleid
      p.ellipse(X(5 + f) + 3.5, Y(0) + 0.5, 4, 1.5, ROSA[3]); // Tüllrock
      p.rect(X(6) + 1, Y(-2), 4, 1, ROSA[3]);
    }, ROSA);
    s.part((p) => {
      p.circle(X(7) + 0.5, Y(-3), 2, 'skin2');              // Kopf
      p.rect(X(7) - 1, Y(-4) - 1, 3, 2, 'hairBrown2').set(X(7) + 2, Y(-4) - 1, 'hairBrown3');
      const ax = f ? X(9) : X(5) + 1;                        // erhobener Arm
      p.rect(ax, Y(-3), 1, 3, 'skin2');
    }, 'skin0');
    s.set(X(7) + 1, Y(-3), 'eye').set(X(7) + 2, Y(-3) + 1, 'cheek');
  } else {
    s.box(X(1) - 1, Y(2) - 1, 26, 6, LILA_D, { r: 1 });     // Deckel zu
    s.rect(X(7) - 1, Y(2) - 2, 4, 2, GOLD[2]).set(X(7) - 1, Y(2) - 2, GOLD[3]);
  }
  s.rect(X(13), Y(5), 2, 2, GOLD[2]);                       // Kurbel
  s.part((p) => { p.rect(X(14), Y(4 + k), 2, 3, GOLD[1]).set(X(14), Y(4 + k), GOLD[3]); }, GOLD);
  return s;
}

// ---------------------------------------------------------------- Tanzfläche 96×4 (Boden-Einlage)
function tanzflaeche(k) {
  const s = fr(96, 4, { t: 4 }), X = s.X, Y = s.Y;
  s.rect(X(0), Y(0), 192, 8, 'birch2');
  s.rect(X(0), Y(0), 192, 1, 'birch4').rect(X(0), Y(0) + 1, 192, 1, 'birch3');
  for (let i = 0; i < 12; i++) {                             // Parkett im Fischgrät
    const x = X(2 + i * 8), c = i % 2 ? 'wood3' : 'birch3', d = i % 2 ? 'wood2' : 'birch2';
    s.rect(x, Y(1), 8, 4, c);
    for (let j = 0; j < 4; j++) s.set(x + j * 2, Y(1) + 3 - (j % 4), d).set(x + j * 2 + 1, Y(1) + (j % 4), d);
  }
  s.rect(X(0), Y(3), 192, 1, 'birch1').rect(X(0), Y(3) + 1, 192, 1, 'wood1');
  s.poly([[X(42), Y(1.5)], [X(48), Y(0)], [X(54), Y(1.5)], [X(48), Y(3)]], GOLD[2]);   // Rosette
  s.poly([[X(44), Y(1.5)], [X(48), Y(0.5)], [X(52), Y(1.5)], [X(48), Y(2.5)]], GOLD[3]);
  s.rect(X(48) - 1, Y(1), 2, 2, GOLD[4]).set(X(48) + 4, Y(2), GOLD[1]).set(X(48) - 5, Y(2), GOLD[1]);
  s.rect(X(0), Y(0), 2, 8, GOLD[1]).rect(X(0), Y(0), 1, 8, GOLD[2]);
  s.rect(X(95), Y(0), 2, 8, GOLD[1]).rect(X(95), Y(0), 1, 8, GOLD[2]);
  if (k >= 0) {                                              // Schimmer-Welle
    const x = X(1 + k * 8);
    s.rect(x, Y(0), 12, 1, '#ffffff').rect(x + 2, Y(0) + 1, 8, 1, 'cream3');
    s.sparkle(X(3 + k * 8) + 1, Y(-2) + 1, STERN, 1, 'lamp2');
  }
  return s;
}

// ---------------------------------------------------------------- Riesentorte 26×30
const TEIG = [                                               // [Rampe Teig, Rampe Creme, Grund Creme]
  { teig: ['#9e4373', '#f49ac1', '#ffbfd8', '#ffe2ee', '#ffffff'], creme: CREME, cb: CREME[3] },          // Erdbeer
  { teig: ['#43283a', '#9a6a44', '#bd8a5a', '#dcae78', '#fbecbf'], creme: CREME, cb: CREME[2] },          // Schoko
  { teig: ['#a86e2a', '#f7d354', '#ffe98e', '#fff8cf', '#ffffff'], creme: CREME, cb: CREME[3] },          // Zitrone
  { teig: ['#25645f', '#86dccf', '#c8f4ec', '#e2fbfb', '#ffffff'], creme: ROSA, cb: ROSA[3] },            // Minze
];
const STREU = ['pink2', 'yellow2', 'blue2', 'green2'];
function etage(s, x, y, w, h, sorte, streu, schnitt) {
  const T = TEIG[sorte];
  s.part((p) => {
    p.rect(x, y, w, h, T.teig[2]);
    shade(p, T.teig, T.teig[2], 2, 1);
    p.rect(x, y, w, 4, T.cb);                                // Creme oben
    p.rect(x, y, w, 1, T.creme[4] || '#ffffff');
    for (let dx = 2; dx < w - 2; dx += 5) p.rect(x + dx, y + 4, 2, 1 + ((dx / 5) % 2) * 2, T.cb);   // Tropfen
    p.rect(x + w - 2, y + 1, 2, 3, T.creme[2] === T.cb ? T.creme[1] : T.creme[2]);
    if (schnitt) {                                           // Anschnitt: Teig, Creme-Schicht, Teig
      p.rect(x + w - 4, y + 4, 4, h - 4, T.teig[3]);
      p.rect(x + w - 4, y + 4 + ((h - 4) >> 1), 4, 2, T.cb);
    }
    streu.forEach(([sx, sy], i) => p.rect(x + sx, y + sy, 2, 2, STREU[(i + sorte) % 4]));
  }, T.teig);
}
function torte(sorte, st) {
  const s = fr(26, 30, { t: 8 }), X = s.X, Y = s.Y;
  s.part((p) => {                                            // Tischbeine
    for (const lx of [4, 20]) p.rect(X(lx) + 1, Y(23), 3, 14, HOLZ[2]).rect(X(lx) + 1, Y(23), 1, 14, HOLZ[3]);
  }, HOLZ);
  s.part((p) => {                                            // Tischtuch mit Bögen
    p.rrect(X(0) + 1, Y(20), 50, 7, TUCH[2], 1);
    for (let i = 0; i < 4; i++) p.ellipse(X(3 + i * 6) + 1, Y(23) + 1, 3, 2, TUCH[2]);
    shade(p, TUCH);
    p.rect(X(0) + 2, Y(20) + 1, 46, 1, '#ffffff');
  }, TUCH);
  s.part((p) => {                                            // Tortenplatte
    p.rect(X(6), Y(18), 28, 3, SILBER[2]).rect(X(12), Y(19) + 1, 4, 3, SILBER[1]);
    p.rect(X(6), Y(18), 28, 1, SILBER[4]);
  }, SILBER);
  let top = Y(11);
  if (st < 3) etage(s, X(4) + 1, Y(11), 34, 14, sorte, [[6, 8], [16, 8], [26, 8]], false);
  else etage(s, X(4) + 1, Y(11), 18, 14, sorte, [[5, 8]], true);
  if (st < 2) { etage(s, X(7) + 1, Y(5), 22, 12, sorte, [[6, 7], [14, 7]], false); top = Y(5); }
  if (st < 1) { etage(s, X(9) + 1, Y(0) + 1, 14, 10, sorte, [[5, 6]], false); top = Y(0) + 1; }
  if (st < 3) {                                              // Kirsche
    s.part((p) => { p.circle(X(12) + 2, top - 3, 2, 'red2'); p.set(X(12) + 1, top - 4, 'red4'); }, RAMPS.red);
    s.rect(X(13) + 1, top - 7, 1, 2, 'green1').set(X(13) + 2, top - 8, 'green2');
  }
  return s;
}

// ---------------------------------------------------------------- Schlossofen 20×22
function ofen(an, nacht) {
  const s = fr(20, 22, { t: 2 }), X = s.X, Y = s.Y;
  s.box(X(0), Y(4), 40, 36, MARMOR, { r: 1 });               // Kachelkörper
  s.rect(X(0) + 1, Y(9), 38, 1, MARMOR[1]).rect(X(0) + 1, Y(19), 38, 1, MARMOR[1]);
  for (const vx of [X(5), X(10), X(15)]) s.rect(vx, Y(4) + 2, 1, Y(9) - Y(4) - 2, MARMOR[1]);
  for (const bx of [X(2) + 1, X(7) + 1, X(12) + 1, X(17) - 1]) s.ascii(['.b.', 'bwb', '.b.'], { b: 'blue2', w: 'blue4' }, bx, Y(6) + 1);
  s.rect(X(6), Y(9) - 1, 16, 2, GOLD[2]).rect(X(6), Y(9) - 1, 16, 1, GOLD[3]);   // Sims
  const fenster = an ? ['#94452f', '#f29b4a', '#ffc27a', '#ffe3b4', '#fff8cf']
    : nacht ? ['#141838', '#232a5a', NACHTGLAS, '#323a74', '#4a5296'] : ['#4e3a86', '#6a5a90', '#7d5fb8', '#a596cc', '#cdbfe8'];
  s.part((p) => {                                            // Ofenfenster mit Bogen
    p.rrect(X(4) + 1, Y(10) + 1, 22, 14, fenster[2], 3);
    p.rect(X(4) + 3, Y(10) + 1, 18, 2, fenster[1]);
    if (an) p.ellipse(X(10), Y(14), 6, 3, fenster[3]);
  }, GOLD);
  for (const [tx, c] of [[X(6), an ? 'pink2' : 'pink1'], [X(11), an ? 'yellow2' : 'yellow1']]) {   // Törtchen im Ofen
    s.rect(tx, Y(15), 6, 3, an ? TUCH[2] : TUCH[1]).set(tx + 2, Y(15) + 1, TUCH[0]);
    s.rect(tx, Y(14) - 1, 6, 3, c).set(tx + 2, Y(14) - 2, 'red2');
  }
  if (an) s.set(X(5), Y(11), '#ffffff').set(X(5) + 1, Y(11), LAMPE[3]);
  s.rect(X(0) + 1, Y(20), 38, 2, BLAU[3]).rect(X(0) + 1, Y(20) + 1, 38, 1, BLAU[2]);   // blaue Sockelleiste
  s.part((p) => {                                            // Krönchen
    p.rect(X(6), Y(2), 16, 4, GOLD[2]);
    p.rect(X(6), Y(1), 2, 2, GOLD[2]).rect(X(9), Y(0), 4, 2, GOLD[2]).rect(X(13), Y(1), 2, 2, GOLD[2]);
    shade(p, GOLD);
  }, GOLD);
  s.rect(X(10) - 1, Y(2) + 1, 2, 2, 'red2');
  return s;
}

// ---------------------------------------------------------------- Teleskop 16×22
function teleskop(wahl, nacht, funkeln) {
  const s = fr(16, 22, { t: 8 }), X = s.X, Y = s.Y;
  s.part((p) => {                                            // Dreibein
    p.thickLine(X(6) + 1, Y(14), X(3) + 1, Y(22) - 2, 0.8, HOLZ[2]);
    p.thickLine(X(9) + 1, Y(14), X(12) + 1, Y(22) - 2, 0.8, HOLZ[1]);
    p.rect(X(7), Y(14), 4, 16, HOLZ[2]).rect(X(7), Y(14), 1, 16, HOLZ[3]);
  }, HOLZ);
  s.box(X(6), Y(11), 8, 6, GOLD, { r: 1 });                  // Halterung
  // Rohr: von der Halterung zum Objektiv
  const ziel = [[X(2) + 1, Y(2) + 1], [X(8), Y(0) + 2], [X(14) - 1, Y(2) + 1]][wahl];
  const ax = X(8), ay = Y(11);
  const at = (k) => [ax + (ziel[0] - ax) * k, ay + (ziel[1] - ay) * k];
  s.part((p) => {                                            // Okular-Teil (dünn, dunkler)
    const [x1, y1] = at(0.4);
    p.thickLine(ax, ay, x1, y1, 3.4, GOLD[1]);
    shade(p, GOLD, GOLD[1], 1, 1);
  }, GOLD);
  s.part((p) => {                                            // Mittelrohr
    const [x0, y0] = at(0.3), [x1, y1] = at(0.72);
    p.thickLine(x0, y0, x1, y1, 4.6, GOLD[2]);
    shade(p, GOLD, GOLD[2], 2, 1);
  }, GOLD);
  s.part((p) => {                                            // Objektiv
    const [x0, y0] = at(0.7);
    p.thickLine(x0, y0, ziel[0], ziel[1], 5.6, GOLD[2]);
    shade(p, GOLD, GOLD[2], 2, 1);
  }, GOLD);
  const lx = Math.round(ziel[0]), ly = Math.round(ziel[1]) - (wahl === 1 ? 2 : 0);
  s.part((p) => { p.circle(lx, ly, 2.6, nacht ? NACHTGLAS : GLAS[2]); p.set(lx - 1, ly - 1, nacht ? '#4a5296' : '#ffffff'); }, nacht ? '#232a5a' : GLAS);
  if (funkeln) s.sparkle(lx, Math.max(3, ly - 10), STERN, 3, 'lamp2').set(lx, Math.max(3, ly - 10), '#ffffff');
  return s;
}

// ---------------------------------------------------------------- Himmelbett 40×30
function himmelbett(zu) {
  const s = fr(40, 30, { t: 6 }), X = s.X, Y = s.Y;
  s.part((p) => {                                            // Pfosten
    for (const lx of [1, 37]) p.rect(X(lx) + 1, Y(2), 3, 56, GOLD[2]).rect(X(lx) + 1, Y(2), 1, 56, GOLD[3]).rect(X(lx) + 3, Y(2), 1, 56, GOLD[1]);
  }, GOLD);
  s.part((p) => {                                            // Baldachin mit Bogenkante
    p.rrect(X(0), Y(0), 80, 8, ROSA[2], 2);
    for (let i = 0; i < 7; i++) p.ellipse(X(3 + i * 5) + 3.5, Y(4) + 1, 3.5, 2, ROSA[2]);
    shade(p, ROSA);
    p.rect(X(0) + 3, Y(0) + 2, 72, 1, ROSA[4]);
    for (let i = 0; i < 7; i++) p.rect(X(3 + i * 5) + 2, Y(4) + 1, 4, 1, ROSA[1]);
  }, ROSA);
  s.part((p) => {                                            // Krönchen auf dem Baldachin
    p.rect(X(19) - 1, Y(-1), 6, 2, GOLD[2]).rect(X(19) - 1, Y(-2), 2, 2, GOLD[2]).rect(X(20) + 1, Y(-2), 2, 2, GOLD[2]).rect(X(19) + 1, Y(-2) - 1, 2, 2, GOLD[2]);
    shade(p, GOLD);
  }, GOLD);
  s.box(X(2), Y(9), 12, 28, GOLD, { r: 2 });                 // Kopfteil mit Herz
  herz(s, X(2) + 3, Y(13) - 1, 'red2', 'red4');
  s.box(X(2), Y(19), 74, 14, MARMOR, { r: 1 });              // Bettkasten
  s.rect(X(2) + 3, Y(19) + 2, 68, 1, '#ffffff');
  s.part((p) => {                                            // Decke
    p.rect(X(8), Y(16), 60, 8, LILA[2]);
    shade(p, LILA);
    p.rect(X(8), Y(16), 60, 2, LILA[3]);
    for (let i = 0; i < 4; i++) p.rect(X(12 + i * 7), Y(18) + 1, 2, 2, LILA[1]);
  }, LILA);
  for (const px of [X(5), X(20)]) {                          // Kissen
    s.part((p) => { p.rrect(px, Y(14), 16, 8, MARMOR[3], 2); shade(p, MARMOR, MARMOR[3], 1, 1); }, MARMOR);
  }
  s.part((p) => { for (const lx of [3, 35]) p.rect(X(lx), Y(26) + 1, 4, 7, GOLD[1]).rect(X(lx), Y(26) + 1, 1, 7, GOLD[2]); }, GOLD);
  if (zu) {                                                  // Vorhänge zu
    for (const lx of [3, 28]) s.part((p) => {
      p.rect(X(lx), Y(5), 18, 30, ROSA[1]);
      for (let i = 0; i < 3; i++) p.rect(X(lx) + 3 + i * 6, Y(6), 2, 27, ROSA[2]).rect(X(lx) + 3 + i * 6, Y(6), 1, 27, ROSA[3]);
      for (let i = 0; i < 3; i++) p.rect(X(lx) + 1 + i * 6, Y(5) + 28, 4, 2, ROSA[2]);
    }, ROSA);
  } else {                                                   // Vorhänge gerafft
    for (const lx of [3, 34]) s.part((p) => {
      p.rect(X(lx), Y(5), 6, 30, ROSA[1]).rect(X(lx) + 1, Y(5), 2, 30, ROSA[2]);
      p.rect(X(lx) - 1, Y(11), 8, 3, GOLD[2]).rect(X(lx) - 1, Y(11), 8, 1, GOLD[3]);
    }, ROSA);
  }
  return s;
}

// ---------------------------------------------------------------- Kleidertruhe 22×32
function kleidertruhe(offen) {
  const s = fr(22, 32, { t: 2, l: 8, r: 8 }), X = s.X, Y = s.Y;
  s.part((p) => {                                            // Krönchen-Giebel
    p.rect(X(2), Y(2), 36, 4, GOLD[2]).rect(X(9), Y(1), 10, 2, GOLD[2]).rect(X(11), Y(0), 2, 2, GOLD[2]);
    shade(p, GOLD);
  }, GOLD);
  s.rect(X(11), Y(1) + 1, 2, 2, 'red2').set(X(11), Y(1) + 1, 'red4');
  s.box(X(0), Y(4), 44, 54, MARMOR, { r: 1 });               // Korpus
  s.rect(X(1), Y(5), 40, 2, GOLD[2]).rect(X(1), Y(5), 40, 1, GOLD[3]);
  s.rect(X(1), Y(29), 40, 2, GOLD[1]).rect(X(1), Y(29), 40, 1, GOLD[2]);
  s.part((p) => { for (const lx of [2, 18]) p.rect(X(lx), Y(31), 4, 2, GOLD[1]).set(X(lx), Y(31), GOLD[2]); }, GOLD);
  if (offen) {
    s.rect(X(2), Y(6) + 2, 36, 44, LILA_D[1]).rect(X(2), Y(6) + 2, 36, 2, LILA_D[0]);
    s.rect(X(3), Y(7), 32, 2, GOLD[1]).rect(X(3), Y(7), 32, 1, GOLD[2]);
    s.part((p) => {                                          // Ballkleid
      p.rect(X(4), Y(8), 8, 14, ROSA[2]);
      p.poly([[X(4) - 1, Y(15)], [X(8) + 1, Y(15)], [X(9) + 1, Y(21)], [X(3) - 1, Y(21)]], ROSA[2]);
      shade(p, ROSA);
      p.rect(X(3) - 1, Y(20), 14, 2, ROSA[1]);
    }, ROSA);
    s.part((p) => {                                          // Prinzenrock
      p.rect(X(9), Y(8), 8, 18, BLAU[2]); shade(p, BLAU);
    }, BLAU);
    s.set(X(10), Y(10), GOLD[3]).set(X(10) + 1, Y(10), GOLD[2]).line(X(9) + 1, Y(9), X(12) + 1, Y(14), 'red2');
    s.part((p) => {                                          // Umhang mit Hermelin
      p.rect(X(14), Y(8), 10, 28, ROT[2]); shade(p, ROT);
      p.rect(X(14), Y(8), 10, 4, CREME[3]);
      p.set(X(15), Y(9), 'ink').set(X(17) + 1, Y(9) + 1, 'ink').set(X(16), Y(9) + 2, CREME[1]);
    }, ROT);
    for (const hx of [X(5) + 2, X(10) + 2, X(15) + 3]) s.rect(hx, Y(7) + 2, 2, 2, STAHL[2]);   // Bügel
    for (const [dx, sx] of [[X(-3), 0], [X(22), 1]]) {      // Türen aufgeklappt
      s.part((p) => {
        p.rect(dx, Y(5), 6, 50, MARMOR[2]);
        p.rect(dx + (sx ? 0 : 5), Y(5), 1, 50, MARMOR[1]).rect(dx + (sx ? 5 : 0), Y(5), 1, 50, MARMOR[3]);
        p.rect(dx + 2, Y(10), 2, 36, MARMOR[1]).rect(dx + 2, Y(17), 2, 2, GOLD[2]);
      }, MARMOR);
    }
  } else {
    s.rect(X(10), Y(6) + 2, 4, 44, GOLD[1]).rect(X(10), Y(6) + 2, 1, 44, GOLD[2]);
    for (const lx of [3, 13]) {
      s.box(X(lx), Y(8), 12, 36, MARMOR, { r: 2 });
      s.rect(X(lx) + 2, Y(8) + 2, 8, 1, '#ffffff');
    }
    s.rect(X(9) - 1, Y(17), 2, 3, GOLD[2]).set(X(9) - 1, Y(17), GOLD[4]);
    s.rect(X(12) + 1, Y(17), 2, 3, GOLD[2]).set(X(12) + 1, Y(17), GOLD[4]);
    herz(s, X(5) - 1, Y(11), 'pink2', 'pink4');
    s.ascii(['..b..', '.bbb.', 'bbwbb', '.bbb.', '..b..'], { b: 'blue2', w: 'blue4' }, X(15), Y(11));
  }
  return s;
}

// ---------------------------------------------------------------- Springbrunnen 30×26
function brunnen(ph, hoch, bogen) {
  const s = fr(30, 26, { t: 24 }), X = s.X, Y = s.Y;
  if (bogen) {                                               // Regenbogen (hinter der Fontäne)
    const cx = X(15), cy = Y(0) + 2;
    const farben = ['red2', 'orange2', 'yellow2', 'green2', 'blue2'];
    for (let y = Y(-10); y < cy; y++) for (let x = X(2); x < X(28); x++) {
      const d = Math.hypot((x + 0.5 - cx) / 1.45, y + 0.5 - cy);
      const i = Math.floor((22 - d) / 2);
      if (i >= 0 && i < farben.length) s.set(x, y, farben[i]);
    }
  }
  s.part((p) => {                                            // Becken
    p.rrect(X(0), Y(18), 60, 16, MARMOR[2], 2);
    shade(p, MARMOR, MARMOR[2], 2, 1);
    p.rect(X(1), Y(19) - 1, 56, 1, '#ffffff');
  }, MARMOR);
  s.rect(X(2), Y(20), 52, 6, WASSER[2]).rect(X(2), Y(20), 52, 1, WASSER[3]);
  const w1 = ph % 4;
  s.rect(X(4 + w1 * 6), Y(20) + 2, 4, 1, WASSER[4]).rect(X(23 - w1 * 5), Y(21) + 1, 3, 1, WASSER[4]);
  s.rect(X(1), Y(24), 56, 1, MARMOR[1]);
  s.part((p) => {                                            // Säule
    p.rect(X(13) + 1, Y(9), 6, 20, MARMOR[2]);
    p.rect(X(13) + 1, Y(9), 1, 20, '#ffffff').rect(X(16), Y(9), 1, 20, MARMOR[1]);
    p.rect(X(12), Y(16), 10, 2, MARMOR[2]).rect(X(12), Y(16), 10, 1, '#ffffff');
  }, MARMOR);
  s.part((p) => {                                            // Schale oben
    p.poly([[X(7), Y(7)], [X(23), Y(7)], [X(21), Y(10)], [X(9), Y(10)]], MARMOR[2]);
    shade(p, MARMOR, MARMOR[2], 1, 1);
  }, MARMOR);
  s.rect(X(8), Y(7), 28, 2, WASSER[3]).rect(X(9), Y(7), 6, 1, WASSER[4]);
  const tropf = [[7, 11 + ph * 2], [22, 11 + ((ph + 1) % 3) * 2], [6, 14 + ((ph + 2) % 3) * 2], [23, 14 + ph * 2]];
  tropf.forEach(([tx, ty], i) => s.rect(X(tx), Y(ty), 2, 2, i < 2 ? WASSER[2] : WASSER[3]).set(X(tx), Y(ty), WASSER[4]));
  const h = hoch ? 11 : 0;                                   // Fontäne
  s.rect(X(14), Y(2 - h), 4, 10 + 2 * h, WASSER[3]).rect(X(14) + 1, Y(2 - h), 2, 10 + 2 * h, WASSER[4]);
  s.rect(X(14), Y(1 - h), 4, 2, WASSER[4]);
  s.rect(X(13), Y(2 - h + ph), 2, 2, WASSER[3]).rect(X(16), Y(3 - h + ph), 2, 2, WASSER[3]);
  if (hoch) { s.rect(X(12), Y(4 - h + ph), 2, 2, WASSER[2]).rect(X(17), Y(5 - h + ph), 2, 2, WASSER[2]); s.set(X(14) - 2, Y(1 - h) - 1, '#ffffff'); }
  s.part((p) => { p.rect(X(14), Y(5), 4, 4, MARMOR[2]).set(X(14), Y(5), '#ffffff'); }, MARMOR);
  return s;
}

// ---------------------------------------------------------------- Pony-Kutsche 52×30 (nach rechts)
function rad(s, cx, cy, dreh) {
  s.part((p) => {
    p.circle(cx, cy, 6.5, 'charcoal2');
    p.circle(cx, cy, 4.6, 'lavender2');
    const sp = dreh ? [[-3, -3], [3, 3], [3, -3], [-3, 3]] : [[0, -4], [0, 4], [-4, 0], [4, 0]];
    for (const [dx, dy] of sp) p.line(cx, cy, cx + dx, cy + dy, 'lavender0');
    p.circle(cx, cy, 1.4, GOLD[2]);
    p.set(cx - 1, cy - 1, GOLD[4]);
    p.set(cx - 4, cy - 4, 'charcoal4').set(cx - 5, cy - 2, 'charcoal3');
  }, 'charcoal0');
}
function kutsche(up, lift, dreh) {
  const s = fr(52, 30, { t: 8 }), X = s.X, Y = s.Y;
  s.box(X(0), Y(6), 10, 16, LILA_D, { r: 1 });               // hinterer Pfosten
  s.part((p) => { p.circle(X(2) + 1, Y(5), 1.6, GOLD[2]); p.set(X(2), Y(5) - 1, GOLD[4]); }, GOLD);
  s.part((p) => {                                            // Wagenkasten
    p.rrect(X(1), Y(12), 56, 22, LILA[2], 3);
    shade(p, LILA, LILA[2], 2, 1);
    p.rect(X(2) + 2, Y(13), 48, 1, LILA[4]);
    p.rect(X(2), Y(20), 52, 2, GOLD[2]).rect(X(2), Y(20), 52, 1, GOLD[3]);
  }, LILA);
  herz(s, X(13) - 1, Y(15) - 1, ROSA[2], ROSA[4]);
  s.box(X(26), Y(9), 8, 10, LILA_D, { r: 1 });               // vorderer Pfosten
  s.part((p) => { p.rect(X(29), Y(7) - 1, 4, 6, GOLD[2]); p.rect(X(29) + 1, Y(7), 2, 3, LAMPE[3]).set(X(29) + 1, Y(7), '#ffffff'); }, GOLD);
  rad(s, X(3) + 6.5, Y(23) + 6.5, dreh);
  rad(s, X(20) + 6.5, Y(23) + 6.5, dreh);
  s.rect(X(29), Y(17), 14, 2, GOLD[1]).rect(X(29), Y(17), 14, 1, GOLD[2]);   // Deichsel
  s.part((p) => {                                            // Schweif
    p.thickLine(X(32) + 1, Y(12), X(31), Y(16), 1.2, ROSA[2]);
    p.thickLine(X(31), Y(16), X(31) + 1, Y(19), 1.2, ROSA[2]);
    p.set(X(32), Y(13), ROSA[4]).set(X(31), Y(16), ROSA[3]);
  }, ROSA);
  const beine = [[34, 9 - lift, CREME[1]], [37, 8 + lift, CREME[1]], [42, 8 + lift, CREME[2]], [45, 9 - lift, CREME[2]]];
  s.part((p) => {                                            // Beine mit Hufen
    for (const [bx, bl, c] of beine) {
      p.rect(X(bx), Y(20), 4, 2 * bl, c).rect(X(bx), Y(20), 1, 2 * bl, CREME[3]);
      p.rect(X(bx), Y(20 + bl) - 2, 4, 2, 'stone1');
    }
  }, CREME);
  s.part((p) => {                                            // Ponykörper
    p.rrect(X(33), Y(11), 30, 20, CREME[3], 5);
    p.shadeShape(CREME[3], CREME, { depth: 2, highlight: 1 });
    p.rect(X(34) + 2, Y(12), 20, 1, '#ffffff');
  }, CREME);
  s.rect(X(38), Y(11) + 1, 2, 9, ROSA[1]).rect(X(34), Y(16), 26, 2, ROSA[1]).rect(X(34), Y(16), 26, 1, ROSA[2]);   // Geschirr
  s.rect(X(38) - 1, Y(16) - 1, 4, 4, GOLD[2]).set(X(38), Y(16), GOLD[4]);
  for (const gx of [X(36), X(41), X(44)]) s.set(gx, Y(16) + 1, GOLD[3]);
  const u = up ? 2 : 0;
  s.part((p) => {                                            // Hals und Kopf
    p.poly([[X(44), Y(5) - u], [X(48), Y(5) - u], [X(48), Y(14)], [X(43), Y(14)]], CREME[3]);
    p.rrect(X(45) + 1, Y(2) - u + 1, 12, 11, CREME[3], 3);
    p.rect(X(50), Y(5) - u, 3, 6, CREME[3]);
    p.rect(X(46), Y(0) - u, 3, 4, CREME[3]);                // Ohr
    p.shadeShape(CREME[3], CREME, { depth: 1, highlight: 1 });
    p.set(X(46) + 1, Y(0) - u + 1, ROSA[3]);
  }, CREME);
  s.eye(X(49), Y(3) - u, { w: 2, h: 3 });
  s.rect(X(51) - 1, Y(6) - u, 2, 2, 'cheek').set(X(48), Y(6) - u + 1, ROSA[1]).set(X(48) + 1, Y(6) - u + 1, ROSA[1]);
  s.part((p) => {                                            // Mähne
    p.thickLine(X(44) + 1, Y(2) - u + 1, X(43) + 1, Y(12), 1.4, ROSA[2]);
    p.circle(X(44) + 2, Y(4) - u, 1.6, ROSA[2]).circle(X(43) + 1, Y(9), 1.6, ROSA[2]);
    p.set(X(44) + 1, Y(3) - u, ROSA[4]).set(X(43), Y(8), ROSA[3]);
  }, ROSA);
  s.part((p) => { p.rect(X(47), Y(-2) - u, 2, 3, ROSA[3]).rect(X(48), Y(-3) - u, 2, 2, ROSA[4]); }, null);   // Federbusch
  return s;
}

// ---------------------------------------------------------------- Schlosskatze 14×12 (nach rechts)
const FELL = CREME;
function katze(modus, tw = 0, ph = 0) {
  const s = fr(14, 12, { t: 8, l: 2, r: 2 }), X = s.X, Y = s.Y;
  if (modus === 'schlaf') {
    s.part((p) => {                                          // eingerollt
      p.rrect(X(1), Y(6), 24, 12, FELL[3], 4);
      p.rrect(X(8), Y(4), 10, 8, FELL[3], 3);
      p.rect(X(8), Y(3), 2, 2, FELL[3]).rect(X(12) - 1, Y(3), 2, 2, FELL[3]);
      p.shadeShape(FELL[3], FELL, { depth: 2, highlight: 1 });
    }, FELL);
    s.part((p) => { p.rect(X(1), Y(10), 10, 2, FELL[2]).rect(X(1), Y(10), 10, 1, FELL[3]); }, FELL);   // Schwanz
    s.line(X(9), Y(6) + 1, X(9) + 1, Y(6) + 2, 'ink').line(X(9) + 2, Y(6) + 2, X(9) + 3, Y(6) + 1, 'ink');
    s.set(X(12) + 1, Y(7), 'cheek');
    s.part((p) => { p.rect(X(9), Y(2), 6, 2, GOLD[2]).set(X(9), Y(1) + 1, GOLD[2]).set(X(10) + 1, Y(1), GOLD[2]).set(X(10) + 1, Y(1) + 1, GOLD[2]).set(X(12) - 1, Y(1) + 1, GOLD[2]).set(X(9), Y(2), GOLD[4]); }, GOLD);
    return s;
  }
  const sit = modus === 'sitzt' ? 1 : 0, lauf = modus === 'lauf';
  const p0 = lauf ? ph : 0;
  s.part((p) => {                                            // Beine
    for (const [lx, a] of [[3, p0], [5, 1 - p0], [8, 1 - p0], [10, p0]]) {
      const lh = sit ? 2 : lauf ? 2 - a : 2;
      p.rect(X(lx), Y(10), 2, 2 * lh, lx === 5 || lx === 10 ? FELL[2] : FELL[1]);
    }
  }, FELL);
  s.part((p) => {                                            // Schwanz
    const ty = Y(2 + tw - sit * 2);
    p.thickLine(X(2) + 1, Y(7), X(1), ty + 3, 0.8, FELL[3]);
    p.thickLine(X(1), ty + 3, X(0) + 1, ty, 0.8, FELL[3]);
    p.set(X(0) + 1, ty, FELL[4]);
  }, FELL);
  s.part((p) => {                                            // Körper
    p.rrect(X(2), Y(5 - sit), 20, 12 + 2 * sit, FELL[3], 4);
    p.shadeShape(FELL[3], FELL, { depth: 2, highlight: 1 });
  }, FELL);
  s.part((p) => {                                            // Kopf
    p.rrect(X(8), Y(1 - sit), 12, 10, FELL[3], 3);
    p.poly([[X(8), Y(1 - sit) + 2], [X(8), Y(-sit) - 1], [X(10) + 1, Y(1 - sit)]], FELL[3]);
    p.poly([[X(14), Y(1 - sit) + 2], [X(14), Y(-sit) - 1], [X(12) - 1, Y(1 - sit)]], FELL[3]);
    p.shadeShape(FELL[3], FELL, { depth: 1, highlight: 1 });
    p.set(X(8) + 1, Y(-sit) + 1, ROSA[3]).set(X(13), Y(-sit) + 1, ROSA[3]);
  }, FELL);
  s.eye(X(11), Y(3 - sit) - 1, { w: 2, h: 3 });
  s.set(X(13) + 1, Y(4 - sit), 'pink2').set(X(13), Y(5 - sit), 'cheek');
  s.rect(X(8) + 1, Y(6 - sit), 9, 2, LILA_D[2]).rect(X(8) + 1, Y(6 - sit), 9, 1, LILA_D[3]);   // Halsband
  s.rect(X(10), Y(7 - sit), 2, 2, GOLD[2]).set(X(10), Y(7 - sit), GOLD[4]);
  s.part((p) => {                                            // Krönchen
    p.rect(X(9), Y(-1 - sit), 7, 2, GOLD[2]).rect(X(9), Y(-2 - sit), 1, 2, GOLD[2]).rect(X(11), Y(-2 - sit) + 1, 2, 1, GOLD[2]).rect(X(12) + 1, Y(-2 - sit), 1, 2, GOLD[2]);
    p.set(X(9) + 1, Y(-1 - sit), GOLD[4]);
  }, GOLD);
  return s;
}

// ---------------------------------------------------------------- Laterne 10×30
function laterne(an) {
  const s = fr(10, 30, { t: 4 }), X = s.X, Y = s.Y;
  s.part((p) => {                                            // Pfahl
    p.rect(X(4), Y(9), 4, 38, STAHL[2]).rect(X(4), Y(9), 1, 38, STAHL[3]).rect(X(4) + 3, Y(9), 1, 38, STAHL[1]);
    p.rect(X(3), Y(16), 6, 2, STAHL[2]).rect(X(3), Y(16), 6, 1, STAHL[3]);
  }, STAHL);
  s.part((p) => { p.rrect(X(2) + 1, Y(28), 10, 3, STAHL[1], 1).rect(X(2) + 2, Y(28), 8, 1, STAHL[2]); }, STAHL);   // Fuß
  s.box(X(1), Y(1), 16, 16, LILA_D, { r: 1 });               // Laternenhaus
  const g = an ? LAMPE : LAV;
  s.rect(X(2), Y(2), 12, 12, g[2]);
  if (an) s.rect(X(3), Y(3), 8, 8, g[3]).rect(X(4), Y(4), 4, 4, g[4]);
  else s.rect(X(2) + 8, Y(2) + 1, 3, 11, g[1]);
  s.rect(X(5) - 1, Y(2), 2, 12, LILA_D[1]).rect(X(2), Y(5) - 1, 12, 2, LILA_D[1]);   // Sprossen
  s.rect(X(2), Y(2), 3, 1, '#ffffff').set(X(2), Y(2) + 1, '#ffffff');
  s.part((p) => {                                            // Krönchen-Dach
    p.rect(X(2), Y(0), 12, 3, GOLD[2]).rect(X(2), Y(-1), 2, 2, GOLD[2]).rect(X(5) - 1, Y(-1), 2, 2, GOLD[2]).rect(X(7), Y(-1), 2, 2, GOLD[2]);
    shade(p, GOLD);
  }, GOLD);
  return s;
}

// ---------------------------------------------------------------- Formhecke 18×22
function hecke(v, bluehen) {
  const s = fr(18, 22), X = s.X, Y = s.Y;
  s.part((p) => { p.rect(X(8), Y(12), 4, 8, HOLZ[1]).rect(X(8), Y(12), 1, 8, HOLZ[2]); }, HOLZ);   // Stamm
  s.part((p) => {                                            // Krone
    if (v === 0) p.ellipse(X(9), Y(7) - 1, 11.5, 11.5, LAUB[2]);
    else if (v === 1) {
      p.circle(X(5) + 0.5, Y(4) + 1, 6.4, LAUB[2]).circle(X(13) - 0.5, Y(4) + 1, 6.4, LAUB[2]);
      p.poly([[X(2) - 2, Y(5)], [X(16) + 2, Y(5)], [X(9), Y(12) + 1]], LAUB[2]);
    } else p.poly([[X(9), Y(0) + 1], [X(14) + 2, Y(12) - 1], [X(4) - 2, Y(12) - 1]], LAUB[2]);
    p.shadeShape(LAUB[2], LAUB, { depth: 2, highlight: 1 });
    if (v === 2) for (let k = 1; k < 4; k++) p.rect(X(9) - 2 - k * 2, Y(2 + k * 2.5), 4 + k * 4, 1, LAUB[1]);
    else for (const [bx, by] of [[5, 4], [11, 3], [8, 7], [4, 8], [12, 9]]) p.set(X(bx), Y(by), LAUB[1]).set(X(bx) + 1, Y(by) - 1, LAUB[3]);
  }, LAUB);
  s.part((p) => {                                            // Topf
    p.rrect(X(5) + 1, Y(16), 14, 11, TOPF[2], 1);
    p.rect(X(5), Y(16), 16, 3, TOPF[2]);
    shade(p, TOPF);
    p.rect(X(5) + 1, Y(16) + 1, 14, 1, TOPF[3]).rect(X(5) + 1, Y(16) + 3, 14, 1, TOPF[1]);
  }, TOPF);
  if (bluehen) [[5, 4, 'pink2'], [12, 5, 'yellow2'], [8, 8, 'cream3'], [4, 9, 'pink2']].forEach(([bx, by, c]) => bluete(s, X(bx) - 1, Y(by) - 1, c, c === 'yellow2' ? 'orange2' : 'yellow2'));
  return s;
}

// ---------------------------------------------------------------- Schlosstor 28×38
function tor(f) {
  const s = fr(28, 38, { t: 6, r: 2 }), X = s.X, Y = s.Y;
  for (let i = 0; i < 2; i++) {
    const px = i * 22;
    s.rect(X(px + 2) + 1, Y(-2) - 1, 2, 11, STAHL[1]).set(X(px + 2) + 1, Y(-2) - 1, STAHL[3]);   // Fahnenstange
    const fy = Y(-2 + (i ? f : 1 - f)), fc = i ? ROSA : DACH;
    s.part((p) => {                                          // Wimpel
      p.rect(X(px + 3), fy, 5, 4, fc[2]).rect(X(px + 3) + 5, fy + 1, 1, 2, fc[2]);
      p.rect(X(px + 3), fy, 5, 1, fc[3]);
    }, fc);
    s.box(X(px), Y(9), 12, 58, TUCH, { r: 0 });             // Steinpfeiler
    for (const ly of [14, 20, 26, 32]) {
      s.rect(X(px) + 1, Y(ly), 10, 1, TUCH[1]);
      s.set(X(px) + ((ly / 6) % 2 ? 4 : 7), Y(ly) - 4, TUCH[1]).set(X(px) + ((ly / 6) % 2 ? 4 : 7), Y(ly) - 3, TUCH[1]);
    }
    s.part((p) => {                                          // Spitzdach
      p.poly([[X(px) - 0.5, Y(9) + 1], [X(px + 6) + 0.5, Y(9) + 1], [X(px + 3), Y(1)]], DACH[2]);
      shade(p, DACH, DACH[2], 1, 1);
      p.rect(X(px) + 1, Y(8), 10, 1, DACH[1]);
    }, DACH);
  }
  s.part((p) => {                                            // Torbogen mit Krönchen
    p.rect(X(6), Y(13), 32, 2, GOLD[1]);
    p.rect(X(7), Y(11), 6, 4, GOLD[2]).rect(X(18), Y(11), 6, 4, GOLD[2]).rect(X(10), Y(10), 16, 2, GOLD[2]);
    p.rect(X(13), Y(9), 4, 2, GOLD[2]).rect(X(14) - 1, Y(8), 2, 2, GOLD[2]);
    shade(p, GOLD);
  }, GOLD);
  s.rect(X(14) - 1, Y(8), 2, 2, 'red2').set(X(14) - 1, Y(8), 'red4');
  s.part((p) => {                                            // Gitterstäbe
    for (const lx of [6, 21]) p.rect(X(lx), Y(15), 2, 46, GOLD[2]).rect(X(lx) + 1, Y(15), 1, 46, GOLD[1]);
    p.rect(X(7) + 1, Y(22), 3, 2, GOLD[2]).rect(X(19) + 1, Y(22), 3, 2, GOLD[2]);
  }, GOLD);
  s.rect(X(14) - 1, Y(14) + 1, 2, 3, STAHL[1]);              // Glöckchen
  s.part((p) => {
    p.poly([[X(12) + 1, Y(19)], [X(16) - 1, Y(19)], [X(15), Y(16)], [X(13), Y(16)]], GOLD[2]);
    p.rect(X(12), Y(18), 8, 2, GOLD[2]);
    shade(p, GOLD);
  }, GOLD);
  s.rect(X(13) + 1, Y(19) + 1, 2, 2, GOLD[1]);
  return s;
}

// ---------------------------------------------------------------- Wegweiser 14×28
function wegweiser() {
  const s = fr(14, 28, { r: 4 }), X = s.X, Y = s.Y;
  s.part((p) => { p.rect(X(5) + 1, Y(10), 5, 36, HOLZ[1]).rect(X(5) + 1, Y(10), 2, 36, HOLZ[2]).set(X(5) + 1, Y(10), HOLZ[3]); }, HOLZ);
  s.part((p) => {                                            // Pfeilschild
    p.poly([[X(0) + 1, Y(1) + 1], [X(12) + 1, Y(1) + 1], [X(15) - 1, Y(6)], [X(12) + 1, Y(11) - 1], [X(0) + 1, Y(11) - 1]], LAV[2]);
    shade(p, LAV);
  }, LAV);
  s.rect(X(3), Y(5) + 1, 14, 7, ROSA[3]).rect(X(3), Y(5) + 1, 14, 1, ROSA[4]);   // Mini-Schloss
  for (const tx of [3, 8]) s.poly([[X(tx) - 1, Y(5) + 1], [X(tx + 2) + 1, Y(5) + 1], [X(tx + 1), Y(2) + 1]], DACH[2]);
  s.poly([[X(5), Y(5) + 1], [X(8), Y(5) + 1], [X(6.5), Y(3) + 1]], DACH[1]);
  s.rect(X(6), Y(7), 2, 4, HOLZ[1]).set(X(4), Y(6) + 1, BLAU[2]).set(X(9), Y(6) + 1, BLAU[2]);
  s.rect(X(4), Y(1) + 2, 3, 2, ROSA[2]);
  return s;
}

// ---------------------------------------------------------------- Hand-Dinge (10×10, Handpunkt unten Mitte)
function tortenstueck() {
  const s = new Sprite(10, 10);
  s.part((p) => {
    p.poly([[1, 9], [9, 9], [9, 4], [1, 6]], TEIG[0].teig[2]);
    p.rect(1, 7, 8, 1, CREME[3]);
    p.poly([[1, 6], [9, 4], [9, 3], [1, 5]], CREME[3]);
    p.rect(8, 5, 1, 4, TEIG[0].teig[1]);
  }, TEIG[0].teig);
  s.part((p) => { p.circle(4, 3, 1.4, 'red2'); p.set(3, 2, 'red4'); }, RAMPS.red);
  return s;
}
function toertchen() {
  const s = new Sprite(10, 10);
  s.part((p) => {
    p.poly([[2, 5], [8, 5], [7, 9], [3, 9]], TUCH[2]);
    p.rect(4, 6, 1, 3, TUCH[1]).rect(6, 6, 1, 3, TUCH[1]);
  }, TUCH);
  s.part((p) => {
    p.rrect(1, 3, 8, 3, ROSA[2], 1).rrect(2, 2, 6, 2, ROSA[3], 1);
    p.set(2, 3, ROSA[4]);
  }, ROSA);
  s.part((p) => { p.rect(4, 0, 2, 2, 'red2').set(4, 0, 'red4'); }, RAMPS.red);
  return s;
}

// ---------------------------------------------------------------- charLayers: Kronen (Kopf hw 8/9/10)
// Frame deckt logisch x hx−1 … hx+hw, y top−6 … top+0 (+1 Rand); Pivot = (hx, top).
function krone(art, hw) {
  const s = new Sprite(2 * hw + 4, 14);
  const L = (v) => 2 + 2 * v, T = (v) => 12 + 2 * v;        // v relativ zu hx bzw. top
  const mid = hw >> 1;
  if (art === 'krone') {
    s.part((p) => {
      p.rect(L(0), T(-3), 2 * hw, 6, GOLD[2]);
      p.rect(L(0), T(-4), 2, 2, GOLD[2]).rect(L(mid) - 1, T(-5), 4, 4, GOLD[2]).rect(L(hw - 1), T(-4), 2, 2, GOLD[2]);
      shade(p, GOLD);
      p.rect(L(0), T(-1), 2 * hw, 2, GOLD[1]);
      p.set(L(0), T(-5) + 1, GOLD[3]).set(L(hw - 1) + 1, T(-5) + 1, GOLD[3]);
    }, GOLD);
    s.rect(L(mid), T(-2) - 1, 2, 2, 'red2').set(L(mid), T(-2) - 1, 'red4');
    if (hw >= 9) s.set(L(1) + 1, T(-2) - 1, BLAU[3]).set(L(hw - 2), T(-2) - 1, BLAU[3]);
    s.set(L(1), T(-3), GOLD[4]);
  } else if (art === 'diadem') {
    s.part((p) => {
      p.rect(L(1), T(-2), 2 * hw - 4, 2, SILBER[2]).rect(L(mid - 1), T(-3), 6, 2, SILBER[2]);
      shade(p, SILBER);
    }, SILBER);
    s.part((p) => { p.rect(L(mid), T(-4) - 1, 2, 3, GLAS[2]).set(L(mid), T(-4) - 1, GLAS[4]); }, GLAS);
  } else {                                                   // Blumenkranz
    s.part((p) => { p.rect(L(0), T(-1), 2 * hw, 2, LAUB[2]).rect(L(0), T(-1), 2 * hw, 1, LAUB[3]); }, LAUB);
    bluete(s, L(1) - 1, T(-2) - 1, 'pink2');
    bluete(s, L(mid) - 1, T(-2) - 2, 'yellow2', 'orange2');
    bluete(s, L(hw - 2), T(-2) - 1, 'cream3', 'yellow2');
    bluete(s, L(-1) - 1, T(0) - 1, 'pink2');
    bluete(s, L(hw), T(0) - 1, 'yellow2', 'orange2');
  }
  return { s, pivot: { x: 2, y: 12 } };
}

// ---------------------------------------------------------------- charLayers: Gewänder (Rumpf bw×bh)
// Pivot = (F.bx, F.bodyTop). Rand: links/rechts so viel, wie das Gewand übersteht, plus 1 px Umriss.
function ballkleid(bw, bh, lang) {
  const l = 5, s = new Sprite(2 * bw + 10, 2 * (bh + lang) + 2);
  const X = (v) => l + 2 * v, Y = (v) => 1 + 2 * v;
  const lt = bh;
  s.part((p) => {                                            // Rock (A-Linie)
    p.poly([[X(-1), Y(lt - 1)], [X(bw + 1), Y(lt - 1)], [X(bw + 2) - 1, Y(lt + lang) - 1], [X(-2) + 1, Y(lt + lang) - 1]], ROSA[2]);
    shade(p, ROSA);
    p.rect(X(-2) + 1, Y(lt + lang - 1), 2 * (bw + 4) - 2, 1, ROSA[1]);
    const unten = Y(lt + lang) - 3;                          // Falten nach unten auslaufend
    for (const fx of [X(0), X(bw >> 1), X(bw) - 1]) p.line(fx, Y(lt) + 1, fx + (fx < X(bw >> 1) ? -1 : fx > X(bw >> 1) ? 1 : 0), unten, ROSA[3]);
  }, ROSA);
  s.part((p) => {                                            // Mieder mit Puffärmeln
    p.rect(X(0), Y(0), 2 * bw, 2 * bh - 2, ROSA[2]);
    shade(p, ROSA);
    p.rect(X(0) + 1, Y(0), 2 * bw - 2, 1, ROSA[4]);
    p.rrect(X(-1), Y(0), 3, 4, ROSA[3], 1).rrect(X(bw) - 1, Y(0), 3, 4, ROSA[3], 1);
  }, ROSA);
  s.rect(X(0), Y(bh - 1), 2 * bw, 2, ROSA[4]).rect(X(0), Y(bh - 1) + 1, 2 * bw, 1, ROSA[3]);   // Schärpe
  const mx = X(bw >> 1) - 1;                                 // kleine Schleife an der Schärpe
  s.set(mx - 1, Y(bh - 1), ROSA[1]).set(mx + 2, Y(bh - 1), ROSA[1]).rect(mx, Y(bh - 1), 2, 2, ROSA[2]);
  return { s, pivot: { x: l, y: 1 } };
}
function prinzenrock(bw, bh) {
  const l = 3, s = new Sprite(2 * bw + 6, 2 * bh + 2);
  const X = (v) => l + 2 * v, Y = (v) => 1 + 2 * v;
  s.part((p) => {
    p.rect(X(0), Y(0), 2 * bw, 2 * bh, BLAU[2]);
    shade(p, BLAU);
    p.rect(X(0), Y(bh - 1), 2 * bw, 2, BLAU[1]);
  }, BLAU);
  s.thickLine(X(1), Y(0) + 1, X(bw - 2), Y(bh - 1), 0.6, 'red2');   // Schärpe
  s.line(X(1), Y(0), X(bw - 2), Y(bh - 1) - 1, 'red3');
  s.rect(X(bw - 2), Y(2), 2, 2, GOLD[2]).set(X(bw - 2), Y(2), GOLD[4]);
  if (bh >= 5) s.rect(X(bw - 2), Y(4), 2, 2, GOLD[2]).set(X(bw - 2), Y(4), GOLD[4]);
  s.part((p) => {                                            // Epauletten
    p.rect(X(-1), Y(0), 4, 2, GOLD[2]).rect(X(bw - 1), Y(0), 4, 2, GOLD[2]);
    p.set(X(-1), Y(0) + 2, GOLD[2]).set(X(-1) + 2, Y(0) + 2, GOLD[2]).set(X(bw - 1) + 1, Y(0) + 2, GOLD[2]).set(X(bw - 1) + 3, Y(0) + 2, GOLD[2]);
    p.rect(X(-1), Y(0), 4, 1, GOLD[3]).rect(X(bw - 1), Y(0), 4, 1, GOLD[3]);
  }, GOLD);
  return { s, pivot: { x: l, y: 1 } };
}
function hermelin(bw, bh) {
  const l = 5, s = new Sprite(2 * bw + 10, 2 * bh + 6);
  const X = (v) => l + 2 * v, Y = (v) => 3 + 2 * v;
  s.part((p) => {                                            // Umhangkanten
    p.rect(X(-2), Y(1), 2, 2 * bh, ROT[2]).rect(X(bw + 1), Y(1), 2, 2 * bh, ROT[2]);
    p.rect(X(-2), Y(1), 1, 2 * bh, ROT[3]).rect(X(bw + 1) + 1, Y(1), 1, 2 * bh, ROT[1]);
  }, ROT);
  s.part((p) => {                                            // Hermelinkragen
    p.rrect(X(-1), Y(-1), 2 * bw + 4, 4, CREME[3], 1);
    p.rect(X(-1) + 1, Y(-1) + 3, 2 * bw + 2, 1, CREME[2]);
    p.set(X(0), Y(0), 'ink').set(X(bw - 1) + 1, Y(0), 'ink').set(X(bw >> 1) - 2, Y(-1) + 1, 'ink');
    p.set(X(-1) + 1, Y(-1), '#ffffff');
  }, CREME);
  s.rect(X(bw >> 1) - 1, Y(1), 2, 2, GOLD[2]).set(X(bw >> 1) - 1, Y(1), GOLD[4]);
  return { s, pivot: { x: l, y: 3 } };
}
function umhang(bw, h) {
  const l = 7, s = new Sprite(2 * bw + 14, 2 * h + 2);
  const X = (v) => l + 2 * v, Y = (v) => 1 + 2 * v;
  s.part((p) => {
    p.poly([[X(-2), Y(0)], [X(bw + 2), Y(0)], [X(bw + 3), Y(h)], [X(-3), Y(h)]], ROT[2]);
    p.rect(X(-3), Y(h) - 4, 2 * (bw + 6), 4, ROT[2]);
    shade(p, ROT, ROT[2], 1, 1);
    p.rect(X(-3), Y(h) - 2, 2 * (bw + 6), 2, GOLD[2]).rect(X(-3), Y(h) - 2, 2 * (bw + 6), 1, GOLD[3]);   // Goldsaum
    for (let x = X(-1); x < X(bw + 1); x += 5) p.rect(x, Y(1), 1, 2 * h - 6, ROT[1]);   // Falten
  }, ROT);
  return { s, pivot: { x: l, y: 1 } };
}

// ---------------------------------------------------------------- Symbole 14×14
function iconSchloss() {
  const s = new Sprite(14, 14);
  s.ascii([
    '.b........b.',
    'bbb.....bbbb',
    'bbb..bb.bbbb',
    'www.bbbbbwww',
    'www.bbbb.www',
    'wwwwwwwwwwww',
    'wgwwwwwwwwgw',
    'wgwwwddwwwgw',
    'wwwwddddwwww',
    'wwwwddddwwww',
    'wwwwddddwwww',
  ], { b: DACH[2], w: TUCH[2], g: DACH[2], d: 'wood1' }, 1, 2);
  s.set(2, 2, null);
  s.rect(1, 3, 3, 3, DACH[2]).rect(9, 3, 4, 3, DACH[2]);
  s.outline('lavender0');
  return s;
}
function iconKrone() {
  const s = new Sprite(14, 14);
  s.ascii([
    'y....y....y.',
    'yy..yyy..yy.',
    'yyy.yyy.yyy.',
    'yyyyyyyyyyy.',
    'yyrryyyrryy.',
    'yyrryyyrryy.',
    'yyyyyyyyyyy.',
    'ddddddddddd.',
  ], { y: GOLD[2], r: 'red2', d: GOLD[1] }, 2, 3);
  s.set(3, 6, GOLD[4]).set(3, 7, GOLD[3]);
  s.outline(GOLD[0]);
  return s;
}

// ---------------------------------------------------------------- Frames einsammeln
put('schloss:thron', thron(0, false));
put('schloss:thron.funkeln', thron(0, true));
put('schloss:thron.v1', thron(1, false));
put('schloss:thron.v1.funkeln', thron(1, true));
['krone', 'diadem', 'kranz'].forEach((n, i) => {
  put(`schloss:kronkissen.${n}`, kronkissen(i, false));
  put(`schloss:kronkissen.${n}.funkeln`, kronkissen(i, true));
});
for (const an of [false, true]) {
  const z = an ? 'an' : 'aus';
  put(`schloss:kronleuchter.${z}`, kronleuchter(an, -1));
  for (let k = 0; k < 6; k++) put(`schloss:kronleuchter.${z}.klingen.${k}`, kronleuchter(an, k), { tag: `schloss:kronleuchter.${z}.klingen`, duration: 250 });
}
put('schloss:wandleuchte.aus', wandleuchte(false));
put('schloss:wandleuchte.an', wandleuchte(true));
put('schloss:spieluhr.aus', spieluhr(false, 0, 0));
for (let n = 0; n < 4; n++) put(`schloss:spieluhr.an.${n}`, spieluhr(true, n % 2, n >> 1), { tag: 'schloss:spieluhr.an', duration: 250 });
put('schloss:tanzflaeche', tanzflaeche(-1));
for (let k = 0; k < 12; k++) put(`schloss:tanzflaeche.schimmer.${k}`, tanzflaeche(k), { tag: 'schloss:tanzflaeche.schimmer', duration: 125 });
['erdbeer', 'schoko', 'zitrone', 'minze'].forEach((sorte, v) => {
  ['voll', 'angeschnitten', 'halb', 'rest'].forEach((st, i) => put(`schloss:riesentorte.${sorte}.${st}`, torte(v, i)));
});
put('schloss:schlossofen.aus', ofen(false, false));
put('schloss:schlossofen.an', ofen(true, false));
put('schloss:schlossofen.aus.nacht', ofen(false, true));
['links', 'oben', 'rechts'].forEach((r, i) => {
  put(`schloss:teleskop.${r}`, teleskop(i, false, false));
  put(`schloss:teleskop.${r}.funkeln`, teleskop(i, false, true));
  put(`schloss:teleskop.${r}.nacht`, teleskop(i, true, false));
  put(`schloss:teleskop.${r}.nacht.funkeln`, teleskop(i, true, true));
});
put('schloss:himmelbett.offen', himmelbett(false));
put('schloss:himmelbett.zu', himmelbett(true));
put('schloss:kleidertruhe.zu', kleidertruhe(false));
put('schloss:kleidertruhe.offen', kleidertruhe(true));
for (const [name, hoch, bogen] of [['ruhig', 0, 0], ['hoch', 1, 0], ['bogen', 0, 1], ['bogen.hoch', 1, 1]]) {
  for (let ph = 0; ph < 3; ph++) put(`schloss:springbrunnen.${name}.${ph}`, brunnen(ph, hoch, bogen), { tag: `schloss:springbrunnen.${name}`, duration: 250 });
}
put('schloss:kutsche', kutsche(0, 0, false));
put('schloss:kutsche.wiehern', kutsche(1, 0, false));
for (let n = 0; n < 2; n++) put(`schloss:kutsche.fahrt.${n}`, kutsche(0, n, n === 1), { tag: 'schloss:kutsche.fahrt', duration: 160 });
[0, 1, 0, -1].forEach((tw, n) => put(`schloss:schlosskatze.steht.${n}`, katze('steht', tw), { tag: 'schloss:schlosskatze.steht', duration: 500 }));
for (let n = 0; n < 2; n++) put(`schloss:schlosskatze.lauf.${n}`, katze('lauf', 0, n), { tag: 'schloss:schlosskatze.lauf', duration: 125 });
put('schloss:schlosskatze.sitzt', katze('sitzt', 1));
put('schloss:schlosskatze.schlaf', katze('schlaf'));
put('schloss:laterne.aus', laterne(false));
put('schloss:laterne.an', laterne(true));
['', '.v1', '.v2'].forEach((vn, v) => {
  put(`schloss:hecke${vn}`, hecke(v, false));
  put(`schloss:hecke${vn}.bluehen`, hecke(v, true));
});
put('schloss:tor', tor(0));
for (let n = 0; n < 2; n++) put(`schloss:tor.wehen.${n}`, tor(n), { tag: 'schloss:tor.wehen', duration: 250 });
put('schloss:wegweiser', wegweiser());
put('item.schloss:tortenstueck', tortenstueck(), { pivot: { x: 4, y: 10 } });
put('item.schloss:toertchen', toertchen(), { pivot: { x: 4, y: 10 } });

for (const [k, hw] of [['k8', 8], ['k9', 9], ['k10', 10]]) {
  // Pivot = Kopfmitte oben (hx + hw/2, headTop), Konvention der Kopfteile, die der Kern setzt (plan/04 §6.2, hd-int): x + hw
  for (const art of ['krone', 'diadem', 'blumenkranz']) { const r = krone(art, hw); put(`fig.kopf.${k}.schloss:${art}`, r.s, { pivot: { x: r.pivot.x + hw, y: r.pivot.y } }); }
}
// Rumpfklassen mit lh je Stufe (kleinkind 3, kind 4, teen 5, erwachsen 6, senior 5)
const RUMPF = [['b6x4', 6, 4, [3]], ['b7x5', 7, 5, [4]], ['b8x7', 8, 7, [5]], ['b8x8', 8, 8, [5, 6]]];
for (const [b, bw, bh, lhs] of RUMPF) {
  for (let lang = 2; lang <= 5; lang++) { const r = ballkleid(bw, bh, lang); put(`fig.rumpf.${b}.schloss:ballkleid.${lang}`, r.s, { pivot: r.pivot }); }
  { const r = prinzenrock(bw, bh); put(`fig.rumpf.${b}.schloss:prinzenrock`, r.s, { pivot: r.pivot }); }
  { const r = hermelin(bw, bh); put(`fig.rumpf.${b}.schloss:hermelin`, r.s, { pivot: r.pivot }); }
  const lo = Math.min(...lhs) + bh - 1 - 3, hi = Math.max(...lhs) + bh - 1 + 1;   // sitzen/knicksen … walzen
  for (let h = lo; h <= hi; h++) { const r = umhang(bw, h); put(`fig.rumpf.${b}.schloss:umhang.${h}`, r.s, { pivot: r.pivot }); }
}

put('icon.schloss:schloss', iconSchloss());
put('icon.schloss:krone', iconKrone());

// Lichtschein (HD-Fix glow): Nachts legt glanz (20-ort.js) fünf ovale Scheiben (außen → Kern, 100 … 36 % des
// Radius) mit steigendem globalAlpha übereinander: ein runder, zur Mitte hin hellerer Schein statt harter
// Rechtecke. Jede Scheibe ist voll deckend, ihr Rand gedithert (Bayer 4×4, nach außen dünner), Pivot = Mitte.
// rx, ry = äußere Halbachsen logisch.
const SCHEIN_STUFEN = [['aussen', 1, 2.5, 2], ['weit', 0.84, 2.5, 2], ['mitte', 0.68, 2, 2], ['nah', 0.52, 2, 3], ['kern', 0.36, 2, 3]];
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
function scheinScheibe(rx, ry, weich, c) {
  const s = new Sprite(2 * rx, 2 * ry), mx = rx - 0.5, my = ry - 0.5;
  for (let y = 0; y < 2 * ry; y++) {
    for (let x = 0; x < 2 * rx; x++) {
      const dx = x - mx, dy = y - my, d = Math.hypot(dx / rx, dy / ry);
      if (d >= 1) continue;
      const k = d > 0 ? (Math.hypot(dx, dy) * (1 / d - 1)) / weich : 1;   // px bis zum Rand längs des Strahls
      if (k >= 1 || k > (BAYER[y & 3][x & 3] + 0.5) / 16) s.set(x, y, c);
    }
  }
  return s;
}
function schein(form, rx, ry) {
  for (const [st, f, weich, ton] of SCHEIN_STUFEN) {
    const hx = Math.round(2 * rx * f), hy = Math.round(2 * ry * f);
    put(`schloss:schein.${form}.${st}`, scheinScheibe(hx, hy, weich, LAMPE[ton]), { pivot: { x: hx, y: hy } });
  }
}
schein('laterne', 13, 12);       // Mitte (x+5, y+5), Glas der Laterne
schein('kronleuchter', 22, 12);  // Mitte (x+12, y+10), oben bis knapp an die Decke
schein('wandleuchte', 11, 11);   // Mitte (x+5, y+4)
schein('schlossofen', 14, 10);   // Mitte (x+10, y+14), Ofenfenster

// Partikel
{
  const t = new Sprite(2, 4); t.rect(0, 0, 2, 4, WASSER[3]).set(0, 0, WASSER[4]).set(1, 3, WASSER[2]).set(0, 3, WASSER[2]);
  put('p.schloss:tropfen', t, { pivot: { x: 0, y: 0 } });
  // Farbvarianten mit Farbnamen (keine Animation, sonst warnt die Blattprüfung „sieht nach Animation aus“)
  [['rosa', 'pink2'], ['gelb', 'yellow2'], ['blau', 'blue2'], ['gruen', 'green2'], ['creme', 'cream3']].forEach(([n, c], i) => {
    const s = new Sprite(2, 2); s.rect(0, 0, 2, 2, c).set(1, 1, i === 4 ? 'cream1' : c.replace('2', '1')).set(0, 0, i === 4 ? '#ffffff' : c.replace('2', '3'));
    put(`p.schloss:streusel.${n}`, s, { pivot: { x: 0, y: 0 } });
  });
  ['links', 'rechts'].forEach((n, i) => {
    const s = new Sprite(6, 4); s.rect(2, 0, 2, 4, GLAS[3]).set(2, 0, '#ffffff').set(3, 3, GLAS[2]).set(i ? 5 : 0, 1, '#ffffff');
    put(`p.schloss:kristall.${n}`, s, { pivot: { x: 2, y: 0 } });
  });
  const st = new Sprite(8, 6);
  st.rect(0, 3, 3, 3, STERN).set(1, 4, '#ffffff').rect(3, 2, 2, 2, LAMPE[2]).rect(5, 1, 2, 1, LAMPE[1]).set(7, 0, LAMPE[1]);
  put('p.schloss:sternschnuppe', st, { pivot: { x: 0, y: 4 } });
  const sb = new Sprite(4, 2); sb.rect(0, 0, 4, 2, 'sand3').set(0, 0, 'sand4').set(3, 1, 'sand2');
  put('p.schloss:staub', sb, { pivot: { x: 0, y: 0 } });
}

sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) {     // Prüfbögen je Gruppe (Tag/Nacht) nach %TEMP%/puppenstube-pixel/
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const gruppen = [
    ['a', /^schloss:(thron|kronkissen|kronleuchter|wandleuchte|spieluhr|laterne|wegweiser)/, 6],
    ['b', /^schloss:(riesentorte|schlossofen)/, 6],
    ['c', /^schloss:(teleskop|himmelbett|kleidertruhe)/, 6],
    ['d', /^schloss:(springbrunnen|kutsche)/, 4],
    ['e', /^schloss:(schlosskatze|hecke|tor)/, 6],
    ['f', /^schloss:tanzflaeche/, 2],
    ['g', /^(fig|item|icon|p)\./, 10],
  ];
  for (const [g, re, cols] of gruppen) {
    const list = vorschau.filter((v) => re.test(v.name)).map((v) => v.s);
    if (list.length) console.log(contactSheet(join(dir, `schloss-${g}.png`), list, { scale: g === 'g' ? 5 : 3, cols: cols * 2, night: true }));
  }
}
