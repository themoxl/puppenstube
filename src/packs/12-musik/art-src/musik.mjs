// HD-Grafik für das Pack „Musik & Tanz“ (src/packs/12-musik.js), plan/04 H2 Teil 1 (nur Grafik).
// Start: node src/packs/12-musik/art-src/musik.mjs [--vorschau]   → ../art/musik.png + musik.json
//
// Bestand (Frame-Name → Herkunft in 12-musik.js). Typen 2× logisch, Anker unten links, sonst Pivot.
//   musik:xylophon              18×10  drawXylo, Ruhe (kein Ton frisch)
//   musik:xylophon.ton.0–7             drawXylo, frisch(0,3 s): Stab s._ton gedrückt und hell (BAR-Farbe i)
//   musik:klavier               30×24  drawKlavier, Ruhe (mit Hocker, Notenblatt nur Punkte)
//   musik:klavier.ton.0–7              drawKlavier, frisch(0,3 s): Taste round(i·13/7) leuchtet in BAR-Farbe i
//   musik:trommel               12×10  drawTrommel, Ruhe
//   musik:trommel.ton                  drawTrommel, frisch(0,25 s): Fell hell + zwei Funken über dem Rand
//                                      (24×24, ragt 2 logische px nach oben, Pivot {0,24})
//   musik:gitarre               10×20  drawGitarre, im Ständer, Saite ruhig
//   musik:gitarre.leer                 drawGitarre, s._spieler > 0: nur der Ständer (Figur hält sie)
//   musik:gitarre.ton.0–1 (Tag)        drawGitarre, frisch(0,8 s): Saite hell, schwingt mit 4 Hz (250 ms)
//   musik:mikrofon              10×22  drawMikro, Ruhe (Lämpchen aus)
//   musik:mikrofon.an                  drawMikro, s._spieler > 0: Lämpchen leuchtet
//   musik:mikrofon.ton                 drawMikro, frisch(0,6 s): Lämpchen + Schallbögen rechts
//   musik:discokugel            10×10  drawKugel, aus
//   musik:discokugel.an.0–14 (Tag)     drawKugel, s.on: Kacheln wandern (3 Phasen), zwei Lichtkacheln
//                                      in LICHT[k], LICHT[k+2] (k = n mod 5), 700 ms je Bild (< 2 Hz)
//   musik:tanzteppich           30×4   drawTeppich, kein Feld leuchtet
//   musik:tanzteppich.feld.0–3         drawTeppich, teppichFeld() = i (angetippt oder Tanz-Lauflicht)
//   musik:rassel                10×10  drawRassel (zwei Rasseln, rot und gelb)
//   pose.musik:klimpern.over           Posen-overlay schlegel(C.red): Xylophon-Schlegel, an JEDER Hand
//                                      einmal (Pivot = Handpunkt F.handL/F.handR)
//   pose.musik:trommeln.over           Posen-overlay schlegel(C.woodLight): Trommelstock, an jeder Hand
//   pose.musik:gitarrespielen.over     Posen-overlay Gitarre quer vor dem Bauch, Pivot {0,0} =
//                                      (F.bx − 1, F.bodyTop + 1)
//   pose.musik:rasseln.over.l / .r     Posen-overlay Rassel an F.handL (rot) / F.handR (gelb), Pivot = Hand
//   item.musik:rassel                  items[musik:rassel].draw an F.handR (Pivot = Handpunkt, „griff“)
//   p.musik:ton.0–8                    Partikel T_NOTE (Achtelnote) je Farbe p.color: 0–7 = BAR
//                                      (rot, orange, gelb, grün, türkis, blau, lila, rosa), 8 = C.lightWarm
//                                      (LICHT[4]); Vorgabe C.purple = .6. 8×8, Pivot {3,5} = Partikelpunkt
//   icon.musik:note                    icons[note] (zwei Achtelnoten, lila)
//   icon.musik:tanz                    icons[tanz] (tanzende Figur, Arme hoch)
// Bleibt Code (kein Frame): render-Haken drawLichter (wandernde Lichtpunkte der Discokugel, leuchtendes
//   Teppichfeld mit globalAlpha), Posen ohne draw/overlay (klavierspielen, singen, tanzen, klatschen).
// Nicht vorhanden im Pack: Orte/backdrop, species, charLayers, looks, faces.
import { Sprite, RAMPS as R, PAL, hd } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const ID = 'musik';
const n = (k) => `${ID}:${k}`;

// Bunte Stäbe/Töne in der Reihenfolge von BAR im Pack (C.purple = Rampe lilac)
const BAR = [R.red, R.orange, R.yellow, R.green, R.teal, R.blue, R.lilac, R.pink];
const LICHT = [R.pink, R.yellow, R.teal, R.lilac, R.lamp];
const FELD = [R.pink, R.yellow, R.teal, R.lilac];
const ST = R.steel, WD = R.wood, WN = R.walnut, CR = R.cream;

// ---------------------------------------------------------------------------------- Hilfen

/** Senkrecht beleuchteter Zylinder: Pixel der Farbe base je Spalte heller (links) bzw. dunkler (rechts). */
function cylinder(s, base, ramp, x0, x1, { light = 2, dark = 3, gloss = true } = {}) {
  const b = PAL[base] || base;
  for (let y = 0; y < s.h; y++) {
    for (let x = x0; x <= x1; x++) {
      if (s.get(x, y) !== b) continue;
      if (x < x0 + light) s.set(x, y, ramp[3]);
      else if (x > x1 - dark) s.set(x, y, ramp[1]);
      else if (gloss && x === x0 + light) s.set(x, y, ramp[4]);
    }
  }
  return s;
}

// ---------------------------------------------------------------------------------- Xylophon 18×10

const XY_TOP = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => 2 + Math.round((i * 4) / 7));

function xylophon(lit = -1) {
  const s = hd(18, 10);
  // Beinchen hinten, die Schiene verdeckt ihre Oberkante
  for (const lx of [3, 30]) {
    s.part((p) => p.rect(lx, 16, 3, 3, WD[2]).rect(lx, 16, 1, 3, WD[3]).rect(lx + 2, 16, 1, 3, WD[1]), WD);
  }
  // acht Klangstäbe, nach rechts kürzer
  for (let i = 0; i < 8; i++) {
    const r = BAR[i], on = i === lit, x = 2 + 4 * i, t = XY_TOP[i] + (on ? 2 : 0), h = 13 - t;
    s.part((p) => {
      const [a, b, c] = on ? [r[4], r[3], r[2]] : [r[3], r[2], r[1]];
      p.rect(x, t, 1, h, a).rect(x + 1, t, 1, h, b).rect(x + 2, t, 1, h, c);
      p.rect(x, t, 2, 1, on ? 'cream4' : r[4]);                 // Lichtkante oben
      p.rect(x + 1, t + 2, 1, 2, on ? r[2] : r[1]);              // Stift oben
      p.rect(x + 1, 10, 1, 2, on ? r[2] : r[1]);                 // Stift unten
    }, r);
  }
  // Holzschiene, auf der die Stäbe liegen
  s.part((p) => {
    p.rect(1, 14, 34, 2, WD[1]).rect(1, 14, 34, 1, WD[2]).rect(2, 14, 4, 1, WD[3]);
  }, WD);
  return s;
}

// ---------------------------------------------------------------------------------- Klavier 30×24

const SCHWARZ = [0, 1, 3, 4, 5, 7, 8, 10, 11, 12];

function klavier(lit = -1) {
  const s = hd(30, 24);
  // Füße
  for (const fx of [5, 51]) s.part((p) => p.rect(fx, 45, 4, 2, WN[2]).rect(fx, 45, 4, 1, WN[3]), WN);
  // Unterteil mit vertiefter Füllung
  s.part((p) => {
    p.rect(3, 38, 54, 8, WD[2]);
    p.shadeShape(WD[2], WD, { depth: 1, highlight: 1 });
    p.rect(8, 40, 44, 4, WD[1]).rect(9, 41, 42, 2, WD[2]).rect(9, 43, 42, 1, WD[3]).rect(51, 41, 1, 3, WD[3]);
  }, WD);
  // Oberteil (Korpus)
  s.part((p) => {
    p.rect(3, 4, 54, 25, WD[2]);
    p.shadeShape(WD[2], WD, { depth: 2, highlight: 1 });
    // Seitenfüllungen: oben/links Schatten, unten/rechts Licht (vertieft)
    for (const px of [6, 46]) {
      p.rect(px, 9, 8, 15, WD[1]).rect(px + 1, 10, 7, 14, WD[2]).rect(px + 1, 23, 7, 1, WD[3]).rect(px + 7, 10, 1, 13, WD[3]);
    }
    // Notenhalter mit Blatt
    p.rect(16, 7, 28, 15, WD[1]);
    p.rect(18, 9, 24, 10, CR[3]).rect(18, 18, 24, 1, CR[1]).rect(41, 9, 1, 9, CR[2]);
    for (const ly of [11, 14]) p.rect(19, ly, 22, 1, CR[2]);         // Notenlinien
    for (let k = 0; k < 4; k++) {                                     // vier Noten (Punkte mit Hals)
      const nx = 20 + k * 6, ny = 12 + (k % 2) * 3;
      p.rect(nx, ny, 2, 2, WN[1]).rect(nx + 1, ny - 3, 1, 3, WN[1]);
    }
    p.rect(15, 21, 30, 2, WD[3]).rect(15, 22, 30, 1, WD[1]);           // Ablage unter dem Blatt
  }, WD);
  // Deckel, steht über
  s.part((p) => {
    p.rect(1, 1, 58, 3, WD[2]).rect(1, 1, 58, 1, WD[3]).rect(1, 3, 58, 1, WD[1]).rect(3, 1, 6, 1, WD[4]);
  }, WD);
  // Tastatur
  s.part((p) => {
    p.rect(1, 29, 58, 9, WD[2]);                                      // Wangen + Tastenleiste
    p.rect(1, 29, 58, 1, WN[1]);                                      // Schatten unter der Klappe
    p.rect(1, 36, 58, 1, WD[3]).rect(1, 37, 58, 1, WD[1]);            // Leiste vorn
    for (let k = 0; k < 14; k++) {
      const x = 2 + 4 * k, on = k === lit.key;
      const r = on ? BAR[lit.i] : null;
      p.rect(x, 30, 3, 4, on ? r[3] : CR[3]).rect(x, 34, 3, 1, on ? r[2] : CR[2]).rect(x, 35, 3, 1, on ? r[1] : CR[1]);
      p.rect(x + 3, 30, 1, 6, CR[1]);
    }
    for (const b of SCHWARZ) {
      const x = 4 + 4 * b;
      p.rect(x, 30, 2, 3, R.charcoal[2]).rect(x, 30, 1, 1, R.charcoal[4]).rect(x, 32, 2, 1, R.charcoal[1]);
    }
  }, WD[0]);
  // Hocker
  for (const lx of [23, 35]) s.part((p) => p.rect(lx, 41, 2, 6, WN[2]).rect(lx, 41, 1, 6, WN[3]), WN);
  s.part((p) => {
    p.rrect(21, 37, 18, 3, R.red[2], 1);
    p.rect(22, 37, 16, 1, R.red[3]).rect(23, 37, 3, 1, R.red[4]).rect(21, 39, 18, 1, R.red[1]);
  }, R.red);
  return s;
}

// ---------------------------------------------------------------------------------- Trommel 12×10

function trommel(hit = false) {
  const top = hit ? 4 : 0;
  const s = new Sprite(24, 20 + top);
  const r = R.red, ye = R.yellow;
  // Kessel mit gelben Reifen und Zickzack-Schnur
  s.part((p) => {
    p.rect(1, top + 5, 22, 11, r[2]).ellipse(11.5, top + 15.5, 10.5, 2.5, r[2]);
    for (let y = top + 15; y < p.h; y++) for (let x = 0; x < 24; x++) if (p.get(x, y)) p.set(x, y, ye[2]);
    cylinder(p, r[2], r, 1, 22);
    cylinder(p, ye[2], ye, 1, 22, { gloss: false });
    p.rect(1, top + 16, 22, 1, ye[3]);
    const zz = [[2, 8], [6, 13], [10, 8], [14, 13], [18, 8], [22, 13]];
    for (let k = 0; k + 1 < zz.length; k++) p.line(zz[k][0], top + zz[k][1], zz[k + 1][0], top + zz[k + 1][1], ye[3]);
    for (const [x, y] of zz) if (x < 22) p.rect(x, top + y, 1, 1, ye[2]);
  }, r);
  // Fell im gelben Reifen (vorn dicker: leichte Aufsicht)
  s.part((p) => {
    p.ellipse(11.5, top + 4, 11, 3.5, ye[2]);
    p.rect(2, top + 6, 20, 1, ye[1]);
    p.ellipse(11.5, top + 3.5, 9, 2.25, hit ? CR[4] : CR[2]);
    if (!hit) p.rect(6, top + 2, 6, 1, CR[3]).rect(5, top + 3, 2, 1, CR[4]).rect(8, top + 5, 9, 1, CR[1]);
    else p.rect(6, top + 5, 12, 1, CR[3]);
    p.rect(3, top + 2, 2, 1, ye[4]);
  }, ye);
  if (hit) {
    s.sparkle(5, 1, ye[3], 1, ye[2]);
    s.sparkle(18, 1, ye[3], 1, ye[2]);
  }
  return s;
}

// ---------------------------------------------------------------------------------- Gitarre 10×20

const OR = R.orange;

function staender(s) {
  s.part((p) => {
    p.rect(4, 26, 2, 5, ST[2]).rect(14, 26, 2, 5, ST[2]);              // Haltegabeln
    p.rect(4, 26, 2, 2, R.charcoal[2]).rect(14, 26, 2, 2, R.charcoal[2]);
    p.rect(4, 30, 12, 2, ST[1]).rect(4, 30, 12, 1, ST[2]);              // Querstrebe
    for (const t of [0, 1]) {
      p.line(5 + t, 32, 2 + t, 37, ST[t ? 1 : 2]);
      p.line(13 + t, 32, 16 + t, 37, ST[t ? 1 : 2]);
    }
    p.rect(1, 38, 4, 1, R.charcoal[2]).rect(15, 38, 4, 1, R.charcoal[2]);   // Gummifüße
  }, ST);
}

function gitarre(mode) {   // 'ruhe' | 'leer' | 0 | 1 (Schwingen)
  const s = hd(10, 20);
  staender(s);
  if (mode === 'leer') return s;
  // Hals und Kopf
  s.part((p) => {
    p.rect(8, 4, 4, 11, WN[2]).rect(8, 4, 1, 11, WN[3]).rect(11, 4, 1, 11, WN[1]);
    for (const fy of [7, 10, 13]) p.rect(8, fy, 4, 1, ST[2]);           // Bünde
    p.rect(7, 1, 6, 3, WN[1]).rect(7, 1, 6, 1, WN[2]);                   // Kopf
  }, WN);
  s.part((p) => p.rect(5, 1, 2, 1, ST[3]).rect(13, 2, 2, 1, ST[3]), ST);  // Wirbel
  // Korpus
  s.part((p) => {
    p.ellipse(9.5, 28, 7, 6.5, OR[2]).ellipse(9.5, 17, 5, 4.5, OR[2]);
    p.shadeShape(OR[2], OR, { depth: 2, highlight: 1 });
    p.circle(9.5, 23.5, 3, OR[3]).circle(9.5, 23.5, 2.2, WN[0]);         // Schallloch mit heller Rosette
    p.rect(6, 30, 8, 2, WN[1]).rect(6, 30, 8, 1, WN[2]);                  // Steg
    p.rect(6, 15, 2, 1, OR[4]).rect(4, 25, 1, 2, OR[4]);                  // Glanz oben links
  }, OR);
  // Saiten (dünn, ohne Umriss): helle Linie mit Schattenlinie daneben; beim Klingen hell und
  // im Bild 1 schwingt der Mittelteil einen Pixel nach rechts (wie das Wackeln im Original)
  const hit = mode === 0 || mode === 1;
  const a = hit ? CR[4] : ST[3];
  const ohne = s.clone();
  s.rect(9, 3, 1, 27, a);
  if (mode === 1) for (let y = 15; y < 29; y++) s.set(9, y, ohne.get(9, y)).set(10, y, a);
  return s;
}

// ---------------------------------------------------------------------------------- Mikrofon 10×22

function mikrofon(mode) {   // 'ruhe' | 'an' | 'ton'
  const s = hd(10, 22);
  // Fuß
  s.part((p) => {
    p.rrect(3, 39, 14, 4, ST[2], 1);
    p.rect(4, 39, 12, 1, ST[3]).rect(3, 42, 14, 1, ST[1]).rect(5, 39, 2, 1, ST[4]);
  }, ST);
  // Stange
  s.part((p) => p.rect(8, 14, 3, 25, ST[2]).rect(8, 14, 1, 25, ST[3]).rect(10, 14, 1, 25, ST[1]), ST);
  // Lämpchen am Gehäuse
  const an = mode !== 'ruhe';
  s.part((p) => {
    p.rect(12, 18, 2, 4, R.charcoal[3]);
    p.rect(12, 19, 2, 2, an ? R.red[2] : R.red[0]);
    if (an) p.set(12, 19, R.red[4]);
  }, R.charcoal);
  // Klemme
  s.part((p) => p.rect(6, 12, 8, 3, R.charcoal[2]).rect(6, 12, 8, 1, R.charcoal[3]), R.charcoal);
  // Kopf mit Gitter
  s.part((p) => {
    p.shadeEllipse(9.5, 5.5, 5, 4.75, ST);
    for (let y = 0; y < 12; y++) for (let x = 4; x < 16; x++) {
      const c = p.get(x, y);
      if (!c || (x + y) % 3 !== 0) continue;
      const i = ST.indexOf(c);
      if (i > 1) p.set(x, y, ST[i - 1]);
    }
    p.rect(6, 9, 8, 1, ST[1]);                                            // Ring unten
    p.set(7, 2, 'glint').set(6, 3, ST[4]).set(8, 2, ST[4]);
  }, ST);
  if (mode === 'ton') {                                                   // Schallbögen (Licht, ohne Umriss)
    const t2 = R.teal[2], t3 = R.teal[3];
    s.set(16, 3, t2).rect(17, 4, 1, 4, t2).set(16, 8, t2);
    s.set(18, 1, t3).rect(19, 2, 1, 8, t3).set(18, 10, t3);
  }
  return s;
}

// ---------------------------------------------------------------------------------- Discokugel 10×10

function discokugel(on = false, f = 0) {
  const s = hd(10, 10);
  const ph = on ? f % 3 : 0, k = f % 5;
  s.rect(9, 0, 2, 4, ST[1]).rect(9, 0, 1, 4, ST[2]);                      // Schnur (dünn)
  s.part((p) => {
    p.shadeEllipse(9.5, 11.5, 7, 7, ST);
    // Fugen: Spalten wandern mit der Phase (Kugel dreht sich), Zeilen fest
    for (let y = 4; y < 20; y++) for (let x = 2; x < 18; x++) {
      const c = p.get(x, y);
      if (!c) continue;
      const i = ST.indexOf(c);
      if ((x - ph + 30) % 3 === 0 || y % 3 === 2) p.set(x, y, ST[Math.max(1, i - 2)]);
      else if ((Math.floor((x - ph + 30) / 3) + Math.floor(y / 3)) % 2 === 0 && i > 1) p.set(x, y, ST[i - 1]);
    }
    if (on) {   // zwei Spiegelkacheln fangen buntes Licht (wandern mit der Drehung)
      const a = LICHT[k], b = LICHT[(k + 2) % 5];
      for (const [tx, ty, r] of [[ph + 7, 9, a], [ph + 10, 12, b]]) {
        for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) if (p.get(tx + i, ty + j)) p.set(tx + i, ty + j, r[i + j === 0 ? 4 : 2]);
      }
    }
    p.set(6, 8, 'glint').set(5, 8, ST[4]).set(6, 7, ST[4]);
  }, ST);
  s.part((p) => p.rect(8, 3, 4, 2, ST[2]).rect(8, 3, 4, 1, ST[3]), ST);   // Kappe
  return s;
}

// ---------------------------------------------------------------------------------- Tanzteppich 30×4

function tanzteppich(lit = -1) {
  const s = hd(30, 4);
  const L = R.lavender;
  s.part((p) => {
    p.rect(1, 1, 58, 6, L[1]).rect(1, 6, 58, 1, L[0]);
    for (let i = 0; i < 4; i++) {
      const r = FELD[i], fx = 2 + 14 * i, on = i === lit;
      p.rect(fx, 1, 14, 4, on ? r[4] : r[3]);
      p.rect(fx + 13, 1, 1, 4, on ? r[3] : r[2]);                       // Kante zum Nachbarfeld
      p.rect(fx, 5, 14, 1, on ? r[3] : r[2]);                           // Vorderkante
      p.rrect(fx + 4, 2, 6, 2, on ? CR[4] : r[2], 1);                   // Trittfläche
      if (on) p.rect(fx + 1, 1, 10, 1, CR[4]);
      else p.rect(fx, 1, 2, 1, r[4]);
    }
  }, L);
  return s;
}

// ---------------------------------------------------------------------------------- Rassel 10×10

/** Runder Rasselkopf: Kugel mit Tupfen in der Bandfarbe, Glanz oben links. */
function rasselKopf(p, cx, cy, rad, r, band) {
  p.shadeEllipse(cx, cy, rad, rad, r);
  const x0 = Math.round(cx - 0.5), y0 = Math.round(cy - 0.5);
  for (const [dx, dy] of [[-2, 0], [1, -1], [0, 2]]) if (p.get(x0 + dx, y0 + dy)) p.set(x0 + dx, y0 + dy, band[2]);
  p.set(x0 - 1, y0 - 2, r[4]).set(x0 - 2, y0 - 1, r[4]);
}

function rassel() {
  const s = hd(10, 10);
  s.part((p) => p.rect(4, 11, 2, 8, WD[2]).rect(4, 11, 1, 8, WD[3]).rect(14, 9, 2, 10, WD[2]).rect(14, 9, 1, 10, WD[3]), WD);
  s.part((p) => rasselKopf(p, 4.5, 6.5, 3.4, R.red, R.yellow), R.red);
  s.part((p) => rasselKopf(p, 14.5, 4.5, 3.4, R.yellow, R.orange), R.yellow);
  return s;
}

/** Eine Rassel in der Hand, 8×12, Pivot {3, 9} = Handpunkt (Stiel 2 px über der Hand). */
function handRassel(r, band) {
  const s = new Sprite(8, 12);
  s.part((p) => p.rect(3, 6, 2, 5, WD[2]).rect(3, 6, 1, 5, WD[3]), WD);
  s.part((p) => {
    p.shadeEllipse(3.5, 3.5, 2.6, 2.6, r);
    p.set(2, 4, band[2]).set(5, 3, band[2]);
    p.set(2, 2, r[4]);
  }, r);
  return s;
}

/** Schlegel bzw. Trommelstock, 6×13, Pivot {2, 11} = Handpunkt. */
function schlegel(kopf) {
  const s = new Sprite(6, 13);
  s.rect(2, 4, 1, 8, WD[3]).rect(3, 4, 1, 8, WD[1]);                    // Stiel (dünn, ohne Umriss)
  s.part((p) => {
    p.shadeEllipse(2.5, 2.5, 1.75, 1.75, kopf);
  }, kopf);
  return s;
}

/** Gitarre quer vor dem Bauch, 20×8, Pivot {0,0} = (F.bx − 1, F.bodyTop + 1). */
function gitarreQuer() {
  const s = new Sprite(20, 8);
  s.part((p) => {
    p.rect(10, 3, 7, 2, WN[2]).rect(10, 3, 7, 1, WN[3]);                // Hals
    p.rect(16, 2, 3, 4, WN[1]).rect(16, 2, 3, 1, WN[2]);                // Kopf
  }, WN);
  s.part((p) => {
    p.ellipse(3.5, 3.75, 2.6, 2.6, OR[2]).ellipse(7.5, 3.75, 2, 2, OR[2]);
    p.shadeShape(OR[2], OR, { depth: 1, highlight: 1 });
    p.rect(5, 3, 2, 2, WN[0]);                                           // Schallloch
    p.set(2, 2, OR[4]);
  }, OR);
  s.rect(6, 3, 12, 1, ST[3]);                                            // Saiten
  return s;
}

// ---------------------------------------------------------------------------------- Partikel, Symbole

/** Achtelnote 8×8 in einer Rampe, ohne Umriss (Licht/Partikel), Pivot {3,5} = Partikelpunkt (x, y). */
function note(r, d = 0) {   // d = 1: eine Stufe dunkler (helles Lampenlicht bleibt auf Creme lesbar)
  const s = new Sprite(8, 8);
  s.ascii([
    '...hl...',
    '...mlll.',
    '...md.mm',
    '...md..d',
    '...md...',
    '.lhmd...',
    'lmmmd...',
    '.mdd....',
  ], { l: r[3 - d], h: r[4 - d], m: r[2 - d], d: r[1 - d] });
  return s;
}

function iconNote() {
  const s = new Sprite(14, 14), r = R.lilac;
  s.part((p) => {
    p.rect(5, 1, 8, 3, r[2]).rect(5, 1, 8, 1, r[3]);                    // Balken
    p.rect(5, 1, 2, 9, r[2]).rect(11, 1, 2, 9, r[2]);                   // Hälse
    p.ellipse(3.5, 10.5, 2.3, 1.8, r[2]).ellipse(9.5, 10.5, 2.3, 1.8, r[2]);
    p.set(2, 9, r[4]).set(8, 9, r[4]).set(6, 2, r[4]);
    p.rect(3, 12, 3, 1, r[1]).rect(9, 12, 3, 1, r[1]);
  }, r);
  return s;
}

function iconTanz() {   // tanzende Figur, Arme hoch, Kleid; 5 Farben (pink0–2, orange2–3)
  const s = new Sprite(14, 14), pk = R.pink, or = R.orange;
  s.part((p) => p.ascii([
    '..............',
    '.pp...hh...pp.',
    '..pp.hlhh.pp..',
    '...p.hhhh.p...',
    '...pp.hh.pp...',
    '....p....p....',
    '....pppppp....',
    '.....ppps.....',
    '.....ppss.....',
    '....pppppp....',
    '...ppppppss...',
    '.....s..s.....',
    '.....s..s.....',
    '..............',
  ], { p: pk[2], s: pk[1], h: or[2], l: or[3] }), pk[0]);
  return s;
}

// ---------------------------------------------------------------------------------- Blatt

/** SheetBuilder, der Typnamen mit Präfix (musik:…) zulässt (plan/04 §2.3: Doppelpunkt erlaubt). */
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replaceAll(':', '--'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}

const B = new Blatt('musik');
const T = (k) => n(k);

B.add(T('xylophon'), xylophon(), { logical: [18, 10] });
for (let i = 0; i < 8; i++) B.add(`${T('xylophon')}.ton.${i}`, xylophon(i), { logical: [18, 10] });

B.add(T('klavier'), klavier({ key: -1 }), { logical: [30, 24] });
for (let i = 0; i < 8; i++) B.add(`${T('klavier')}.ton.${i}`, klavier({ key: Math.round((i * 13) / 7), i }), { logical: [30, 24] });

B.add(T('trommel'), trommel(false), { logical: [12, 10] });
B.add(`${T('trommel')}.ton`, trommel(true), { pivot: { x: 0, y: 24 } });

B.add(T('gitarre'), gitarre('ruhe'), { logical: [10, 20] });
B.add(`${T('gitarre')}.leer`, gitarre('leer'), { logical: [10, 20] });
for (const f of [0, 1]) B.add(`${T('gitarre')}.ton.${f}`, gitarre(f), { logical: [10, 20], tag: `${T('gitarre')}.ton`, duration: 250 });

B.add(T('mikrofon'), mikrofon('ruhe'), { logical: [10, 22] });
B.add(`${T('mikrofon')}.an`, mikrofon('an'), { logical: [10, 22] });
B.add(`${T('mikrofon')}.ton`, mikrofon('ton'), { logical: [10, 22] });

B.add(T('discokugel'), discokugel(false), { logical: [10, 10] });
for (let f = 0; f < 15; f++) {
  B.add(`${T('discokugel')}.an.${f}`, discokugel(true, f), { logical: [10, 10], tag: `${T('discokugel')}.an`, duration: 700 });
}

B.add(T('tanzteppich'), tanzteppich(), { logical: [30, 4] });
for (let i = 0; i < 4; i++) B.add(`${T('tanzteppich')}.feld.${i}`, tanzteppich(i), { logical: [30, 4] });

B.add(T('rassel'), rassel(), { logical: [10, 10] });

B.add(`pose.${T('klimpern')}.over`, schlegel(R.red), { pivot: { x: 2, y: 11 } });
B.add(`pose.${T('trommeln')}.over`, schlegel(R.birch), { pivot: { x: 2, y: 11 } });
B.add(`pose.${T('gitarrespielen')}.over`, gitarreQuer(), { pivot: { x: 0, y: 0 } });
B.add(`pose.${T('rasseln')}.over.l`, handRassel(R.red, R.yellow), { pivot: { x: 3, y: 9 } });
B.add(`pose.${T('rasseln')}.over.r`, handRassel(R.yellow, R.orange), { pivot: { x: 3, y: 9 } });
B.add(`item.${T('rassel')}`, handRassel(R.red, R.yellow), { pivot: { x: 3, y: 9 } });

[...BAR, R.lamp].forEach((r, i) => B.add(`p.${T('ton')}.${i}`, note(r, i === 8 ? 1 : 0), { pivot: { x: 3, y: 5 } }));

B.add(`icon.${T('note')}`, iconNote());
B.add(`icon.${T('tanz')}`, iconTanz());

// Prüfen: nur Palettenfarben, nur deckend oder durchsichtig
const erlaubt = new Set(Object.values(PAL));
for (const it of B.items) {
  for (const c of it.sprite.colours()) {
    if (c.length !== 7) throw new Error(`${it.name}: Farbe mit Alpha ${c}`);
    if (!erlaubt.has(c)) console.warn(`Warnung: ${it.name}: Farbe ${c} nicht in PAL`);
  }
}

B.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) B.preview(undefined, { scale: 5, cols: 6 });
