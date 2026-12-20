// HD-Sprites für das Pack „Schwimmbad“ (63-schwimmbad), plan/04 H2 Teil 1 (nur Grafik, kein Einbau).
// Start: node src/packs/63-schwimmbad/art-src/schwimmbad.mjs [--vorschau]
// Schreibt art/schwimmbad.png/.json (Dinge, Hand-Dinge, Posen-Zusätze, Partikel, Symbole) und
// art/schwimmbad-figur.png/.json (Badezeug als Figurenteile mit Schlüsselrampen KEY.skin/KEY.cloth1, wird
// umgefärbt; eigenes Blatt, weil Schlüsselrampen nur in umgefärbten Blättern stehen dürfen, plan/04 §2.5).
// Die Ortskulisse 'ort.schwimmbad' (20-ort.js backdrop/backdropDyn) zeichnet ein anderer Generator (ort-*.mjs).
//
// Maße: Typ w×h logisch -> 2w×2h HD-px, Anker unten links (Konvention 2). Wo ein Bild über das logische
// Rechteck hinausragt (Becken unter der Bodenlinie, Schild über dem Dach), steht ein Pivot im JSON: das
// HD-Pixel, das auf (x, y+h) fällt. Kleine Zusatzbilder (Ente, Ball, Ringe, Fähnchen …) zeichnet später
// overlay(...) mit A.spr an die Stelle, an der die alte draw-Funktion sie gemalt hat; ihr Pivot ist das
// HD-Pixel der alten Ecke unten links (bzw. was in der Liste steht).
// Hinweis: sheet.mjs lässt ':' in Namen (noch) nicht zu, plan/04 §2.3 verlangt aber '<typeId>' samt Präfix.
// Die Klasse Blatt unten maskiert ':' beim add() und setzt ihn vor dem Schreiben wieder ein.
//
// Frame-Name -> Herkunft (10-dinge.js, 00-pack.js; s = o.state)
// --- Typen ---
// schwimmbad:eingang.zu | .offen (+ .nacht)       drawEingang 26×36: s.open>0 schiebt die Glastüren auf; night: Glas glassNight
// schwimmbad:kiosk.<handtuch|pommes|eis|brezel>[.nacht]
//                                                 drawKiosk 34×30: Schild zeigt KIOSK[s.schild]; night: Fensterglas.
//                                                 68×64, Pivot (0,64): Schild ragt 2 log. px über das Dach
// schwimmbad:kiosk.klingeln                       s.open>0: Glöckchen-Funkeln an (x+23, y-2), Pivot = Mitte
//                                                 (s.wiggle: Markisenkante wackelt ±1 px -> Kern-Wackeln/overlay)
// schwimmbad:kabine.v<0-2>.<zu|offen|besetzt>      drawKabine 20×36: s.variant = Kabinenfarbe (pink, blau, gelb);
//                                                 offen = s.open>0 && frei, besetzt = o.occ[0] (Füße unterm Vorhang)
// schwimmbad:kabine.fahne.<0-5>                   Fähnchen über dem Dach in BADEZEUG[s.farbe], bei (x+7, y-4) oben links
// schwimmbad:kabine.badezeug.<0-5>                Badezeug am Haken (offen), alte Ecke (x+10, y+10), Pivot = (x+10, y+15)
// schwimmbad:dusche.aus | schwimmbad:dusche.an.<0-3> (Tag dusche.an)   drawDusche 16×40: s.on, Strahlen laufen mit S.time
// schwimmbad:elefant.zu | .offen                  drawElefant 30×20: s.open>0 Rüssel hoch. 64×42, Pivot (0,42)
//                                                 (Rüssel ragt 2 log. px rechts und 1 nach oben hinaus)
// schwimmbad:planschbecken                        drawPlansch 56×8: Becken unter der Bodenlinie (TP=8+2), Pivot (0,16)
// schwimmbad:planschbecken.ente                   Gummiente (Plansch- und Rutschen-Ente), Pivot = (ex, ey) der alten Karte
// schwimmbad:rutsche                              drawRutsche 46×62: Geländer ragt 2 log. px hoch, 92×128, Pivot (0,128);
//                                                 s.open: Ente saust herunter (overlay, Frame planschbecken.ente)
// schwimmbad:becken | schwimmbad:becken.korb      drawBecken 248×8: zwei Bahnen (TB=52+2), Leiter, Ringkorb;
//                                                 .korb = s.ringe===0 (drei Ringe im Korb). 496×126, Pivot (0,18)
// schwimmbad:becken.ring.<0-4>                    Tauchring i am Grund (Bit i von s.ringe), alte Ecke (x+10+24i, fy+10)
// schwimmbad:becken.ball                          Wasserball (treibt/hüpft mit S.time, s.wiggle), alte Ecke (bx, by)
//                                                 (Glitzerpunkte auf dem Wasser bleiben Code, plan/04 §1)
// schwimmbad:hochstuhl | schwimmbad:hochstuhl.wackeln.<0-1> (Tag)   drawHochstuhl 18×42, s.wiggle: Ring wackelt ±1
// schwimmbad:wellenbecken                         drawWellen 108×6: ruhiges Wasser (s.welle=0), 216×48, Pivot (0,12)
// schwimmbad:wellenbecken.welle.<0-3> (Tag)       s.welle>0: Welle läuft durch (Amplitude 2, 4 Phasen)
// schwimmbad:wellenbecken.ring                    treibender Schwimmring, alte Ecke (rx, ry), Pivot = (rx, ry+2)
// schwimmbad:liege.v<0-2>                         drawLiege 26×10, s.variant = Handtuchfarbe
// schwimmbad:lampe.aus | .an                      drawLampe 12×8, s.on
// schwimmbad:schein.lampe.<aussen|weit|mitte|nah|kern>  glanz (20-ort.js): runder Lampenschein (Halbachsen 17×12 …
//                                                 36 %, Rand gedithert, Pivot Mitte), der Code legt sie mit Alpha übereinander
// schwimmbad:wegweiser                            drawWegweiser 14×28
// --- Hand-Dinge (items, Pivot = Handpunkt (x, y) der alten draw) ---
// item.schwimmbad:handtuch | item.schwimmbad:pommes | item.schwimmbad:eis | item.schwimmbad:brezel
// --- Posen (nur die mit overlay; alle anderen haben nur anchor/arms) ---
// pose.schwimmbad:abtrocknen.over.<b6x3|b6x4|b7x5|b8x7|b8x8>  Handtuch um die Schultern, Pivot = (F.bx, F.bodyTop)
// pose.schwimmbad:schwimmen.over                  ein Schwimmflügel (fluegelImmer, auch für planschen), zweimal zeichnen,
//                                                 Pivot = Ecke unten links des alten 4×2-Rechtecks
// (pose umziehen ist hidden: kein Bild)
// --- Partikel (Pivot = altes (x, y)) ---
// p.schwimmbad:tropfen | p.schwimmbad:spritzer | p.schwimmbad:ring.<0-4> (Farbe = RINGE[i], ohne Farbe .0)
// --- Symbole (14×14) ---
// icon.schwimmbad:schwimmring | icon.schwimmbad:welle
// --- Figurenblatt schwimmbad-figur (charLayers, KEY-Rampen, umfärben: cloth1 -> BADEZEUG[f], skin -> Hautton) ---
// fig.rumpf.<b>.schwimmbad:badeanzug[.kleid]      Badeanzug (koerper), .kleid = out.style 'dress' (Rüsche);
//                                                 Pivot = (F.bx, F.bodyTop), Rumpfklassen b6x3 b6x4 b7x5 b8x7 b8x8
// fig.arm.<b>.<0|1>.<l|r>.schwimmbad:haut         nackter Arm (schwimmfluegel ohne Flügel), 0 = hängt, 1 = hoch; Pivot = Schulter (ax, top)
// fig.arm.<b>.<0|1>.<l|r>.schwimmbad:fluegel      dasselbe mit Schwimmflügel (Kleinkind, Kind: b6x3 b6x4 b7x5)
// badebeine: nackte Beine kommen aus dem Kern (fig.bein.<len>.haut, plan/04 §6.2), kein eigener Frame.
import { Sprite, RAMPS, PAL, hd, mix, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const N = (k) => `schwimmbad:${k}`;

// SheetBuilder mit ':' in Frame- und Tag-Namen (plan/04 §2.3)
const COLON = '__C__';
class Blatt {
  constructor(name) { this.sb = new SheetBuilder(name); this.name = name; }
  add(name, sprite, opts = {}) {
    const o = { ...opts };
    if (o.tag) o.tag = o.tag.replaceAll(':', COLON);
    this.sb.add(name.replaceAll(':', COLON), sprite, o);
    return this;
  }
  write(dir) {
    for (const it of this.sb.items) {
      it.name = it.name.replaceAll(COLON, ':');
      if (it.tag) it.tag = it.tag.replaceAll(COLON, ':');
    }
    return this.sb.write(dir);
  }
  get items() { return this.sb.items; }
}

// ---------------------------------------------------------------- Farben (nur PAL/RAMPS)
const B = RAMPS.blue, RD = RAMPS.red, ST = RAMPS.steel, WA = RAMPS.water, GL = RAMPS.glass, PO = RAMPS.porcelain;
const CR = RAMPS.cream, WO = RAMPS.wood, WN = RAMPS.walnut, YE = RAMPS.yellow, OR = RAMPS.orange, PI = RAMPS.pink;
const TE = RAMPS.teal, LA = RAMPS.lamp;
const GN = [PAL.night0, PAL.night1, PAL.glassNight, PAL.night3, PAL.night4];        // Glas bei Nacht
const TILE = [PAL.porcelain0, PAL.tileDark, PAL.tile, PAL.sky4, PAL.porcelain4];     // Fliese, Beckenrand
const WR = [PO[0], PO[1], PO[3], PO[4], PO[4]];                                        // Weiß (Lack, Kunststoff)
const BADE = [RAMPS.red, RAMPS.blue, RAMPS.yellow, RAMPS.pink, RAMPS.teal, RAMPS.lilac]; // = BADEZEUG
const RINGE = [RAMPS.red, RAMPS.yellow, RAMPS.green, RAMPS.blue, RAMPS.pink];             // = RINGE
const KAB = [RAMPS.pink, RAMPS.blue, RAMPS.yellow];                                       // = KABINE
// Schlüsselrampen (plan/04 §3.3, rampFrom), nur im Figurenblatt
const SHADE = '#5a3f78', LIGHT = '#fff4e0';
const rampFrom = (b) => [mix(b, SHADE, 0.45), mix(b, SHADE, 0.22), b, mix(b, LIGHT, 0.30), mix(b, LIGHT, 0.62)];
const KEY = { skin: rampFrom('#f6d0b1'), cloth1: rampFrom('#c040b8') };

// ---------------------------------------------------------------- kleine Bausteine
/** Glasscheibe mit zwei Glanzstrichen (Licht oben links). */
function glas(p, x, y, w, h, G) {
  p.rect(x, y, w, h, G[2]);
  p.rect(x, y, w, 1, G[3]);
  p.rect(x, y + h - 3, w, 3, G[1]);
  p.dither(x, y + h - 5, w, 2, G[1], { only: G[2] });
  for (let k = 0; k < Math.min(w - 2, 7); k++) {
    p.set(x + 2 + k, y + 9 - k, G[4]);
    p.set(x + 2 + k, y + 10 - k, G[3]);
    if (k < 4) p.set(x + 2 + k, y + 14 - k, G[3]);
  }
}
/** Tauchring 8×6 (Umriss inklusive) ab (x, y), schräg von oben, Loch durchsichtig. */
function ring(p, x, y, R) {
  p.ascii([
    '..oooo..',
    '.oLbbbo.',
    'oLo..obo',
    'obo..odo',
    '.oddddo.',
    '..oooo..',
  ], { o: R[0], L: R[3], b: R[2], d: R[1] }, x, y);
}
/** Brezel (Breite 12, Höhe 10) ab (x, y), ohne Umriss. */
function brezel(p, x, y) {
  p.ellipse(x + 3.3, y + 3.6, 3.3, 3.3, WN[3]).ellipse(x + 8.7, y + 3.6, 3.3, 3.3, WN[3]);
  p.poly([[x + 1, y + 5], [x + 11, y + 5], [x + 6, y + 10]], WN[3]);
  p.ellipse(x + 3.2, y + 3.4, 1.3, 1.4, null).ellipse(x + 8.8, y + 3.4, 1.3, 1.4, null);
  p.rect(x + 5, y + 6, 2, 1, null);
  p.shadeShape(WN[3], WN, { depth: 1, highlight: 1 });
  p.set(x + 2, y + 1, PO[4]).set(x + 9, y + 1, PO[4]).set(x + 6, y + 8, PO[4]).set(x + 5, y + 3, PO[4]);
}
/** Gummiente nach rechts schauend; (x, y) = linke obere Ecke des Körpers. */
function ente(p, x, y) {
  p.part((q) => {
    q.rrect(x, y + 3, 11, 5, YE[2], 2);           // Körper
    q.rect(x, y + 2, 3, 2, YE[2]);                 // Schwanz
    q.circle(x + 7.5, y + 1.5, 2.5, YE[2]);        // Kopf
    q.shadeShape(YE[2], YE, { depth: 1, highlight: 1 });
    q.rect(x + 3, y + 4, 4, 1, YE[3]);             // Flügel-Licht
    q.rect(x + 4, y + 5, 3, 1, YE[1]);
    q.set(x + 6, y, YE[4]);
  }, YE);
  p.rect(x + 10, y + 2, 3, 2, OR[2]).set(x + 10, y + 3, OR[1]); // Schnabel
  p.eye(x + 8, y, { w: 1, h: 2 });
}

// ---------------------------------------------------------------- Typen
/** Glastür 26×36. */
function eingang(offen, nacht) {
  const s = hd(26, 36);
  const G = nacht ? GN : GL;
  s.part((p) => {                                              // blauer Rahmen
    p.rect(1, 13, 50, 59, B[1]);
    p.rect(1, 13, 50, 2, B[2]).rect(1, 13, 2, 59, B[2]);
    p.rect(48, 15, 3, 57, B[0]);
    p.set(2, 13, B[3]).set(3, 13, B[3]);
  }, B);
  s.part((p) => {                                              // Türflügel
    const tuer = (x0, w) => {
      p.rect(x0, 16, w, 56, ST[3]);
      p.rect(x0 + w - 1, 16, 1, 56, ST[2]);
      glas(p, x0 + 2, 18, w - 4, 52, G);
    };
    if (offen) {
      p.rect(18, 16, 16, 56, LA[3]);                           // warmes Licht von zu Hause
      p.rect(18, 16, 2, 56, LA[4]).rect(18, 66, 16, 6, LA[2]);
      tuer(4, 14); tuer(34, 14);
      p.rect(14, 38, 2, 12, ST[1]).rect(36, 38, 2, 12, ST[1]);   // Griffe
      p.rect(14, 38, 1, 4, ST[4]).rect(36, 38, 1, 4, ST[4]);
    } else {
      tuer(4, 22); tuer(26, 22);
      p.rect(21, 38, 2, 12, ST[1]).rect(29, 38, 2, 12, ST[1]);
      p.rect(21, 38, 1, 4, ST[4]).rect(29, 38, 1, 4, ST[4]);
    }
  }, ST);
  s.part((p) => {                                              // Schild: Welle und Schwimmring
    p.rrect(5, 1, 42, 13, WR[2], 2);
    p.shadeShape(WR[2], WR, { depth: 1, highlight: 1 });
    for (let x = 9; x <= 27; x++) {
      const y = 7 + Math.round(Math.sin((x - 9) * 0.78) * 1.6);
      p.set(x, y, B[3]).set(x, y + 1, B[2]).set(x, y + 2, B[1]);
    }
    p.ellipse(37, 7, 4.3, 4.3, PI[2]);
    p.ellipse(37, 7, 1.6, 1.6, WR[2]);
    p.set(34, 5, PI[4]).set(35, 4, PI[4]).set(35, 5, PI[3]).set(34, 6, PI[3]);
    p.set(40, 9, PI[1]).set(39, 10, PI[1]).set(40, 8, PI[1]);
    p.set(37, 3, WR[3]).set(37, 11, WR[3]).set(33, 7, WR[3]).set(41, 7, WR[3]);  // weiße Bänder
  }, PO);
  return s;
}

/** Bildchen auf dem Kiosk-Schild (10×10 bei ox, oy). */
function schildBild(p, ding, ox, oy) {
  if (ding === 'handtuch') {
    p.rrect(ox, oy + 1, 10, 8, TE[2], 1);
    p.rect(ox, oy + 1, 10, 1, TE[3]).rect(ox, oy + 8, 10, 1, TE[1]);
    p.rect(ox, oy + 3, 10, 2, PO[3]).rect(ox, oy + 6, 10, 1, PO[3]);
    p.rect(ox + 9, oy + 2, 1, 6, TE[1]);
  } else if (ding === 'pommes') {
    for (const [fx, top] of [[ox + 2, oy + 1], [ox + 4, oy], [ox + 6, oy + 1], [ox + 3, oy + 2], [ox + 7, oy + 2]]) {
      p.rect(fx, top, 1, 5, YE[2]).set(fx, top, YE[3]);
    }
    p.poly([[ox, oy + 4], [ox + 10, oy + 4], [ox + 8, oy + 10], [ox + 2, oy + 10]], RD[2]);
    p.rect(ox + 1, oy + 4, 8, 1, RD[3]).rect(ox + 7, oy + 5, 1, 5, RD[1]);
    p.rect(ox + 4, oy + 6, 2, 2, PO[4]);
  } else if (ding === 'eis') {
    p.rect(ox + 4, oy + 7, 2, 3, WO[3]).set(ox + 5, oy + 9, WO[2]);
    p.shadeEllipse(ox + 4.5, oy + 4, 3.6, 3.6, PI);
    p.set(ox + 3, oy + 2, PO[4]);
  } else {
    brezel(p, ox - 1, oy);
  }
}
/** Kiosk 34×30 (68×64, 4 HD-px Überstand oben). */
function kiosk(ding, nacht) {
  const s = new Sprite(68, 64);
  const G = nacht ? GN : GL;
  s.part((p) => {                                              // Bude
    p.rect(3, 29, 62, 35, CR[2]);
    p.rect(3, 29, 62, 1, CR[3]).rect(3, 29, 1, 35, CR[3]);
    p.rect(63, 30, 2, 34, CR[1]);
    p.rect(8, 34, 36, 15, CR[1]);
    glas(p, 9, 35, 34, 13, G);
  }, CR);
  s.part((p) => {                                              // Auslage im Fenster
    for (const [fx, top] of [[11, 39], [13, 38], [15, 39]]) p.rect(fx, top, 1, 4, YE[2]).set(fx, top, YE[3]);
    p.rect(10, 41, 7, 6, RD[2]).rect(10, 41, 7, 1, RD[3]).rect(16, 42, 1, 5, RD[1]).set(12, 43, PO[4]);
    p.rrect(20, 36, 5, 7, PI[2], 2).rect(20, 37, 1, 4, PI[3]).set(21, 37, PI[4]).rect(24, 38, 1, 4, PI[1]);
    p.rect(22, 43, 1, 4, WO[3]);
    p.ellipse(30.5, 44, 3, 2.4, WN[2]).set(29, 44, null).set(32, 44, null).set(31, 43, WN[3]);
    p.rect(35, 40, 9, 3, PO[3]).rect(35, 43, 9, 4, TE[2]).rect(35, 43, 9, 1, TE[3]).rect(43, 43, 1, 4, TE[1]);
    p.rect(35, 40, 9, 1, PO[4]).rect(35, 45, 9, 1, PO[3]);
  }, null);
  s.box(4, 48, 42, 7, WO, { r: 1 });                           // Theke
  s.rect(6, 50, 38, 1, WO[3]);
  s.box(47, 34, 16, 30, WN);                                   // Tür
  s.rect(50, 37, 10, 10, WN[1]).rect(51, 38, 8, 8, WN[2]);
  s.rect(50, 49, 2, 2, YE[2]).set(50, 49, YE[4]);
  s.part((p) => {                                              // Markise blau-weiß
    p.rect(1, 19, 66, 2, B[1]);
    p.rect(1, 19, 66, 1, B[2]);
    for (let i = 0; i < 8; i++) {
      const x0 = 2 + i * 8, w = i % 2 === 0;
      const c = w ? PO[3] : B[2], lt = w ? PO[4] : B[3], dk = w ? PO[1] : B[1];
      p.rect(x0, 21, 8, 7, c).rect(x0, 21, 8, 1, lt);
      p.rect(x0 + 1, 28, 6, 1, c).rect(x0 + 2, 29, 4, 1, dk);
      p.rect(x0, 27, 1, 1, dk).rect(x0 + 7, 27, 1, 1, dk);
    }
  }, B);
  s.part((p) => {                                              // Schild
    p.rrect(21, 3, 24, 15, WR[2], 2);
    p.shadeShape(WR[2], WR, { depth: 1, highlight: 1 });
  }, PO);
  s.part((p) => schildBild(p, ding, 28, 5), 'auto');
  return s;
}
/** Glöckchen-Funkeln über dem Kiosk-Schild (s.open). */
function klingeln() {
  const s = new Sprite(9, 9);
  s.sparkle(4, 4, LA[4], 3, YE[2]);
  s.set(4, 4, PO[4]).set(3, 3, YE[3]).set(5, 5, YE[3]).set(3, 5, YE[3]).set(5, 3, YE[3]);
  return s;
}

/** Umkleidekabine 20×36: k = Kabinenfarbe, zustand zu|offen|besetzt. */
function kabine(k, zustand) {
  const s = hd(20, 36), K = KAB[k];
  s.rect(4, 8, 32, 64, CR[2]);                                 // innen
  s.rect(4, 8, 32, 4, CR[1]).rect(4, 70, 32, 2, CR[1]);
  s.part((p) => {                                              // Pfosten
    for (const x of [1, 36]) p.rect(x, 9, 3, 63, K[1]).rect(x, 9, 1, 63, K[2]);
  }, K);
  if (zustand === 'offen') {
    s.part((p) => {                                            // Bank
      p.rect(14, 59, 2, 13, WO[1]).rect(32, 59, 2, 13, WO[1]);
    }, WO);
    s.box(12, 54, 24, 6, WO, { r: 1 });
    s.rect(24, 15, 2, 4, ST[1]).rect(23, 14, 4, 1, ST[2]).set(24, 15, ST[3]);   // Haken
    s.part((p) => {                                            // Vorhang zur Seite gerafft
      p.rect(5, 12, 7, 54, K[3]);
      p.rect(7, 12, 2, 54, K[2]).rect(10, 12, 2, 54, K[2]);
      p.rect(5, 12, 1, 54, K[4]);
      p.rect(5, 36, 7, 3, K[1]).rect(5, 36, 7, 1, K[2]);       // Raffband
    }, K);
  } else {
    if (zustand === 'besetzt') {                               // Füße unterm Vorhang
      for (const fx of [12, 22]) s.rrect(fx, 68, 7, 4, PAL.ink, 1).rect(fx + 1, 68, 3, 1, PAL.inkSoft);
    }
    s.part((p) => {                                            // Vorhang zu
      p.rect(5, 12, 30, 54, K[3]);
      for (let x = 9; x < 34; x += 6) p.rect(x, 12, 2, 54, K[2]).rect(x - 1, 12, 1, 54, K[4]);
      for (let x = 5; x < 35; x += 6) p.rect(x + 3, 64, 3, 2, K[2]);   // Saum
      p.rect(33, 12, 2, 54, K[2]);
    }, K);
  }
  s.rect(4, 10, 32, 1, ST[3]).rect(4, 11, 32, 1, ST[2]);       // Vorhangstange
  for (let x = 7; x < 34; x += 6) s.set(x, 12, ST[1]);
  s.part((p) => {                                              // Dach
    p.rrect(1, 1, 38, 7, K[2], 1);
    p.rect(2, 1, 36, 1, K[3]).rect(1, 6, 38, 1, K[1]);
    for (let x = 4; x < 38; x += 6) p.rect(x, 3, 3, 2, K[3]).set(x, 3, K[4]);
  }, K);
  return s;
}
/** Fähnchen über der Kabine in der nächsten Badezeug-Farbe (12×8). */
function fahne(f) {
  const s = new Sprite(12, 8), R = BADE[f];
  s.box(0, 0, 12, 8, R, { r: 1 });
  s.rect(3, 3, 2, 2, R[4]).rect(7, 3, 2, 2, R[4]);             // zwei Tupfen
  return s;
}
/** Badezeug am Haken (12×12, Umriss inklusive). */
function badezeugHaken(f) {
  const s = new Sprite(12, 12), R = BADE[f];
  s.part((p) => {
    p.ascii([
      'bb......bb',
      'bbb....bbb',
      'bbbbbbbbbb',
      'bbbbbbbbbb',
      '.bbbbbbbb.',
      '.bbbbbbbb.',
      '..bbbbbb..',
      '..bbbbbb..',
      '...bbbb...',
      '...bbbb...',
    ], { b: R[2] }, 1, 1);
    p.shadeShape(R[2], R, { depth: 1, highlight: 1 });
    p.set(4, 5, R[4]).set(7, 7, R[4]).set(5, 9, R[3]);
  }, R);
  return s;
}

/** Dusche 16×40; strahl = null (aus) oder Phase 0-3. */
function dusche(strahl) {
  const s = hd(16, 40);
  s.part((p) => {                                              // Ablauf-Fliese
    p.rrect(13, 77, 19, 3, TILE[2], 1).rect(13, 77, 19, 1, TILE[3]);
    p.rect(21, 78, 3, 1, TILE[0]);
  }, TILE);
  s.part((p) => {                                              // Stange und Arm
    p.rect(7, 7, 3, 72, ST[2]).rect(7, 7, 1, 72, ST[3]).rect(9, 7, 1, 72, ST[1]);
    p.rect(7, 4, 15, 3, ST[2]).rect(7, 4, 15, 1, ST[3]);
    p.rrect(5, 76, 7, 3, ST[2], 1);
  }, ST);
  s.part((p) => {                                              // Brausekopf
    p.poly([[17, 7], [29, 7], [31, 12], [15, 12]], ST[2]);
    p.rect(18, 7, 11, 1, ST[3]).rect(15, 11, 17, 1, ST[1]);
    for (let x = 18; x < 29; x += 3) p.set(x, 11, ST[0]);
  }, ST);
  for (const [kx, R] of [[3, RD], [12, B]]) {                  // Hähne rot und blau
    s.part((p) => p.shadeEllipse(kx + 1.5, 45.5, 2, 2, R), R);
  }
  if (strahl !== null) {
    for (let j = 0; j < 3; j++) {
      const x = 18 + j * 5;
      for (let y0 = -16; y0 < 80; y0 += 16) {
        const y = 14 + ((y0 + strahl * 4 + j * 5) % 64 + 64) % 64;
        if (y + 6 > 76) continue;
        s.rect(x, y, 2, 6, WA[3]).set(x, y, GL[4]).set(x, y + 1, GL[3]).set(x + 1, y + 5, WA[2]);
      }
    }
  }
  return s;
}

/** Elefant 30×20 (64×42, Pivot (0,42)); hoch = Rüssel hoch. */
function elefant(hoch) {
  const s = new Sprite(64, 42);
  const E = ST, oy = 2;
  s.box(0, 32 + oy, 11, 8, TILE, { r: 1 });                    // Stufen hinten
  s.box(4, 24 + oy, 11, 9, TILE, { r: 1 });
  s.part((p) => {                                              // Beine
    p.rrect(12, 30 + oy, 7, 10, E[2], 1).rrect(26, 30 + oy, 7, 10, E[2], 1);
    p.rect(17, 30 + oy, 2, 10, E[1]).rect(31, 30 + oy, 2, 10, E[1]);
    for (const lx of [13, 27]) p.set(lx + 1, 38 + oy, PO[3]).set(lx + 3, 38 + oy, PO[3]);
  }, E);
  s.part((p) => {                                              // Schwanz
    p.line(8, 18 + oy, 4, 23 + oy, E[2]).line(9, 18 + oy, 5, 23 + oy, E[2]);
    p.rect(3, 23 + oy, 2, 3, E[1]);
  }, E);
  s.part((p) => {                                              // Körper
    p.shadeEllipse(21, 22 + oy, 14, 10, E, { bands: 0.8 });
  }, E);
  s.part((p) => {                                              // Rüssel
    if (hoch) {
      p.thickLine(44, 20 + oy, 47, 10 + oy, 2.2, E[2]);
      p.thickLine(47, 10 + oy, 49, 2, 2, E[2]);
      p.circle(51, 1.5, 1.6, E[2]);
      p.shadeShape(E[2], E, { depth: 1, highlight: 1 });
      p.set(52, 1, E[1]);
    } else {
      p.thickLine(44, 18 + oy, 60, 35 + oy, 3, E[2]);
      p.shadeShape(E[2], E, { depth: 2, highlight: 1 });
      for (let k = 0; k < 14; k++) p.set(45 + k, 16 + oy + k, E[4]);   // nasse Rutschbahn oben
      p.rect(59, 36 + oy, 3, 2, E[1]);
    }
  }, E);
  s.part((p) => {                                              // Kopf
    p.shadeEllipse(37, 15 + oy, 9, 8.5, E, { bands: 0.85 });
  }, E);
  s.part((p) => {                                              // Ohr
    p.ellipse(27, 16 + oy, 5.5, 7, E[2]);
    p.shadeShape(E[2], E, { depth: 1, highlight: 1 });
    p.ellipse(27.5, 16.5 + oy, 3, 4.6, PI[3]);
    p.rect(26, 13 + oy, 2, 3, PI[4]).rect(29, 18 + oy, 1, 3, PI[2]);
  }, E);
  s.eye(38, 11 + oy);
  s.rect(40, 16 + oy, 3, 2, 'cheek');
  s.set(36, 17 + oy, E[1]).set(37, 18 + oy, E[1]).set(38, 18 + oy, E[1]);   // Lächeln
  return s;
}

// Mehr Platz unter dem Wasserspiegel, abgestufte Tiefe und feine Lichtreflexe.
function wassergrund(s, w, top, hell) {
  const breit = w - 8;
  for (let k = 0; k < 3; k++) {
    const col = k === 2 ? B[2] : k === 1 ? WA[2] : WA[3];
    const y = top + k * 23;
    if (hell && k === 2) break;
    s.rect(4, y, breit, 23, col);
    for (let i = 0; i < breit / 42; i++) {
      const x = 7 + (i * 41 + k * 13) % (breit - 18), py = y + 4 + (i * 7 + k * 3) % 13;
      const c = k === 2 ? WA[2] : WA[4];
      s.rect(x, py, 5, 1, c).rect(x + 5, py - 1, 4, 1, c).set(x + 9, py - 2, c);
      if (i % 2) s.rect(x + 7, py + 4, 5, 1, c);
    }
    if (k) s.dither(4, y - 4, breit, 4, col);
  }
}

/** Planschbecken, Pivot (0,16). */
function planschbecken() {
  const s = new Sprite(112, 100);
  s.part((p) => {
    p.rect(0, 16, 112, 83, TILE[1]);
    p.rect(0, 16, 112, 1, TILE[2]).rect(0, 16, 1, 83, TILE[2]);
    for (let x = 0; x < 112; x += 16) p.set(x, 97, TILE[0]);
  }, TILE);
  s.rect(0, 15, 112, 1, null);                               // keine Umrisslinie über dem Wasser
  s.rect(4, 16, 104, 79, WA[3]);
  s.rect(4, 16, 104, 2, WA[4]);
  wassergrund(s, 112, 38, true);
  s.rect(4, 84, 104, 11, WA[2]);
  s.rect(4, 18, 104, 1, WA[3]);
  for (const [x, y] of [[14, 21], [40, 23], [70, 20], [92, 22]]) s.rect(x, y, 4, 1, WA[4]).set(x + 4, y - 1, WA[4]);
  return s;
}
function planschEnte() {
  const s = new Sprite(16, 11);
  ente(s, 1, 1);
  return s;
}

/** Große Rutsche 46×62 (92×128, Pivot (0,128)). */
const KURVE = [0, 6, 12, 18, 24, 30, 35, 40, 44, 47, 50, 52];
function rutsche() {
  const s = new Sprite(92, 128), oy = 4;
  s.part((p) => {                                              // Stütze
    p.rect(60, 72 + oy, 4, 52, ST[2]).rect(60, 72 + oy, 1, 52, ST[3]).rect(63, 72 + oy, 1, 52, ST[1]);
    p.rect(57, 122 + oy, 10, 2, ST[1]);
  }, ST);
  // Leiter: Holme 2 px ohne Umriss, Sprossen
  for (let k = 10 * 2 + oy; k < 124 + oy; k += 12) s.rect(4, k, 10, 2, ST[3]).rect(4, k + 1, 10, 1, ST[2]);
  for (const x of [2, 14]) s.rect(x, 8 + oy, 2, 116, ST[2]).rect(x, 8 + oy, 1, 116, ST[3]);
  s.rect(0, 0, 2, 12, ST[2]).rect(0, 0, 14, 2, ST[2]).rect(0, 0, 14, 1, ST[3]);   // Geländer
  s.box(0, 8 + oy, 24, 7, B, { r: 1 });                        // Plattform
  s.part((p) => {                                              // Röhre (Rinne)
    for (let x = 20; x < 92; x++) {
      const t = Math.min(KURVE.length - 1.001, (x / 2 - 10) / 3);
      const i = Math.floor(t), fr = t - i;
      const ky = KURVE[i] + ((KURVE[i + 1] ?? KURVE[i]) - KURVE[i]) * fr;
      const m = ((KURVE[i + 1] ?? KURVE[i]) - KURVE[i]) / 3;
      const yt = Math.round((6 + ky) * 2 + oy);
      const h = Math.min(Math.round(7 * Math.sqrt(1 + m * m)) + 1, 128 - yt);
      p.rect(x, yt, 1, h, B[2]);
      p.set(x, yt, B[4]).set(x, yt + 1, B[3]);
      if (h > 6) p.set(x, yt + h - 2, B[1]).set(x, yt + h - 1, B[1]);
      if ((x >> 2) % 3 === 0 && h > 5) p.set(x, yt + 4, WA[3]);   // Wasserfilm
    }
  }, B);
  return s;
}

/** Schwimmerbecken, Pivot (0,18). korb = drei Ringe im Korb. */
function becken(korb) {
  const w = 496, s = new Sprite(w, 126);
  s.part((p) => {
    p.rect(0, 18, w, 107, TILE[1]);
    p.rect(0, 18, w, 1, TILE[2]).rect(0, 18, 1, 107, TILE[2]);
    for (let x = 0; x < w; x += 16) p.set(x, 123, TILE[0]);
  }, TILE);
  s.rect(0, 17, w - 36, 1, null);
  s.rect(4, 18, w - 8, 103, WA[2]);
  s.rect(4, 18, w - 8, 2, WA[4]).rect(4, 20, w - 8, 2, WA[3]);
  s.dither(4, 22, w - 8, 2, WA[3], { only: WA[2] });
  wassergrund(s, w, 25, false);
  s.rect(4, 94, w - 8, 27, B[2]);
  // Schwimmleine mit roten und weißen Schwimmern. Unten schimmern
  // die gekachelten Bahnen durch das dunklere Wasser hindurch.
  s.rect(4, 32, w - 8, 1, WA[2]);
  for (let x = 8; x < w - 8; x += 8) {
    const farbe = (x >> 3) & 1 ? PO : RD;
    s.rect(x, 30, 7, 3, farbe[2]).rect(x + 1, 30, 5, 1, farbe[4]);
  }
  for (let x = 4; x < w - 4; x += 16) s.rect(x, 96, 1, 25, B[1]);
  s.rect(4, 109, w - 8, 1, B[1]).rect(4, 118, w - 8, 3, B[1]);
  for (let x = 12; x < w - 25; x += 32) s.rect(x, 114, 16, 2, WA[2]);
  for (const [x, y] of [[30, 27], [74, 35], [118, 26], [160, 35], [204, 28], [266, 25], [347, 34], [429, 27]]) {
    s.rect(x, y, 5, 1, WA[3]).set(x + 5, y - 1, WA[3]).set(x - 1, y + 1, WA[3]);
  }
  const rand = new Sprite(36, 28);
  rand.part((p) => {                                           // Rand rechts (Fliese über dem Boden)
    p.rect(0, 14, 36, 4, TILE[2]).rect(0, 14, 36, 1, TILE[3]);
  }, TILE);
  rand.part((p) => {                                           // Korb
    p.rrect(5, 5, 14, 9, WR[2], 1);
    p.shadeShape(WR[2], WR, { depth: 1, highlight: 1 });
    p.pattern(6, 7, 12, 6, PO[1], { kind: 'dots', step: 3, only: WR[2] });
  }, PO);
  if (korb) for (let i = 0; i < 3; i++) ring(rand, 4 + i * 4, (i % 2) * 2, RINGE[i]);
  // Leiter (Holme 2 px, ohne Umriss)
  for (const x of [24, 30]) rand.rect(x, 2, 2, 24, ST[2]).set(x, 2, ST[3]).rect(x, 2, 1, 12, ST[3]);
  rand.rect(24, 0, 8, 2, ST[2]).rect(25, 0, 6, 1, ST[3]);
  for (const y of [21, 26]) rand.rect(26, y, 4, 1, ST[3]);
  s.blit(rand, w - 36, 0);
  return s;
}
/** Tauchring mit Lichtkante und Schatten. */
function grundRing(i) {
  const s = new Sprite(18, 14), r = RINGE[i];
  for (let y = 0; y < 14; y++) for (let x = 0; x < 18; x++) {
    const d = ((x - 8.5) / 9) ** 2 + ((y - 6.5) / 7) ** 2;
    if (d <= 1 && d > 0.19) s.set(x, y, r[d > 0.78 || d < 0.29 ? 0 : y < 5 ? (x < 7 ? 4 : 3) : y > 8 ? 1 : 2]);
  }
  return s;
}
/** Wasserball 4×4 logisch (8×8, Umriss inklusive). */
function ball() {
  const s = new Sprite(8, 8);
  s.ascii([
    '..oooo..',
    '.oGrwbo.',
    'oGrrwbbo',
    'orrrwbbo',
    'orrrwbdo',
    'oerrWbdo',
    '.oeeWdo.',
    '..oooo..',
  ], { o: RD[0], G: RD[4], r: RD[2], e: RD[1], w: PO[3], W: PO[1], b: B[2], d: B[1] });
  return s;
}

/** Bademeister-Hochstuhl 18×42; wob = Ringversatz in HD-px. */
function hochstuhl(wob) {
  const s = hd(18, 42);
  for (let k = 40; k < 82; k += 12) s.rect(8, k, 20, 2, ST[2]).rect(8, k, 20, 1, ST[3]);   // Sprossen
  s.part((p) => {                                              // Beine
    for (const x of [5, 29]) p.rect(x, 28, 3, 56, WR[2]).rect(x + 2, 28, 1, 56, WR[1]).rect(x, 28, 1, 56, WR[3]);
  }, PO);
  s.part((p) => {                                              // Lehne und Sitz
    p.rrect(3, 3, 5, 18, RD[2], 1).rect(3, 3, 1, 18, RD[3]).rect(7, 4, 1, 17, RD[1]);
    p.rrect(3, 21, 31, 6, RD[2], 1).rect(4, 21, 29, 1, RD[3]).rect(4, 26, 29, 1, RD[1]).set(5, 21, RD[4]);
  }, RD);
  s.rect(24 + wob, 31, 2, 3, ST[1]);                           // Haken
  s.part((p) => {                                              // Rettungsring
    const cx = 25 + wob - 0.5, cy = 39.5;
    for (let y = 32; y < 48; y++) for (let x = Math.floor(cx - 8); x < cx + 8; x++) {
      const dx = (x - cx) / 6.6, dy = (y - cy) / 5.6, d = dx * dx + dy * dy;
      const hx = (x - cx) / 3.2, hy = (y - cy) / 2.4;
      if (d > 1 || hx * hx + hy * hy <= 1) continue;
      const seg = Math.floor((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 2) + 0.5) % 2;
      const lit = dx + dy < -0.55, dark = dx + dy > 0.6;
      p.set(x, y, seg ? (lit ? PO[4] : dark ? PO[2] : PO[3]) : (lit ? RD[3] : dark ? RD[1] : RD[2]));
    }
  }, RD);
  return s;
}

/** Wellenbecken, Pivot (0,12). phase = null (ruhig) oder 0-3. */
function wellenbecken(phase) {
  const s = new Sprite(216, 112);
  s.part((p) => {
    p.rect(0, 12, 216, 99, TILE[1]);
    p.rect(0, 12, 216, 1, TILE[2]).rect(0, 12, 1, 99, TILE[2]);
    for (let x = 0; x < 216; x += 16) p.set(x, 109, TILE[0]);
  }, TILE);
  s.rect(0, 11, 216, 1, null);
  for (let x = 4; x < 212; x++) {
    const a = phase === null ? 0 : Math.round((Math.sin(phase * Math.PI / 2 - ((x - 4) / 16) * 0.8) + 1) * 4);
    const top = 12 - a;
    s.rect(x, top, 1, 32 + a, WA[2]);
    s.set(x, top, a > 5 ? PO[4] : WA[4]).set(x, top + 1, a > 5 ? WA[4] : WA[3]).set(x, top + 2, WA[3]);
    if (a > 6) s.set(x, top + 1, PO[4]);
  }
  s.dither(4, 16, 208, 2, WA[3], { only: WA[2] });
  wassergrund(s, 216, 18, false);
  s.rect(4, 87, 208, 21, B[2]);
  s.part((p) => {                                              // Wellengitter
    p.rect(7, 21, 8, 15, ST[1]);
    for (const y of [23, 27, 31]) p.rect(8, y, 6, 2, ST[3]).rect(8, y + 1, 6, 1, ST[2]);
  }, ST);
  return s;
}
function sprungbrett(feder) {
  const s = hd(28, 20);
  s.box(0, 34, 18, 6, TILE, { r: 1 });
  for (const x of [3, 13]) s.rect(x, 6, 3, 28, ST[1]).rect(x, 6, 1, 28, ST[3]);
  for (let y = 11; y < 34; y += 7) s.rect(6, y, 7, 2, ST[2]).rect(6, y, 7, 1, ST[4]);
  for (let x = 0; x < 56; x++) {
    const y = 1 + Math.round(feder * (Math.max(0, x - 15) / 40) ** 2);
    s.rect(x, y, 1, 6, B[0]).rect(x, y + 1, 1, 3, x > 47 ? RD[2] : B[2]).set(x, y + 1, x > 47 ? RD[3] : WA[4]);
  }
  return s;
}
function treibRing() {
  const s = new Sprite(16, 6);
  s.part((p) => {
    p.rrect(1, 1, 14, 4, PI[2], 2);
    p.rect(5, 1, 6, 1, PI[4]).rect(2, 2, 12, 1, PI[3]).rect(2, 4, 12, 1, PI[1]);
    p.rect(3, 2, 2, 2, PO[3]).rect(11, 2, 2, 2, PO[3]);
  }, PI);
  return s;
}

/** Liege 26×10, k = Handtuchfarbe. */
function liege(k) {
  const s = hd(26, 10), K = KAB[k];
  s.part((p) => {                                              // Beine
    p.rect(9, 15, 3, 5, ST[2]).rect(9, 15, 1, 5, ST[3]);
    p.rect(42, 15, 3, 5, ST[2]).rect(42, 15, 1, 5, ST[3]);
  }, ST);
  s.part((p) => {                                              // Liegefläche und Lehne
    p.rrect(8, 10, 43, 6, WR[2], 1);
    p.rrect(1, 1, 11, 15, WR[2], 2);
    p.shadeShape(WR[2], WR, { depth: 1, highlight: 1 });
    p.rect(4, 3, 6, 1, WR[3]).set(3, 4, WR[3]);
    for (let x = 14; x < 50; x += 6) p.set(x, 14, PO[1]);
  }, PO);
  s.part((p) => {                                              // Handtuch
    p.rrect(19, 9, 22, 5, K[2], 1);
    p.rect(20, 9, 20, 1, K[3]).rect(19, 13, 22, 1, K[1]);
    p.rect(23, 10, 2, 3, K[4]).rect(35, 10, 2, 3, K[4]);
  }, K);
  return s;
}

/** Kuppellampe 12×8. */
function lampe(an) {
  const s = hd(12, 8);
  s.rect(10, 0, 4, 4, ST[2]).rect(10, 0, 1, 4, ST[3]).rect(13, 0, 1, 4, ST[1]);
  s.part((p) => {
    p.ellipse(11.5, 12, 9, 8.5, WR[2]);
    p.rect(0, 13, 24, 3, null);
    p.shadeShape(WR[2], WR, { depth: 1, highlight: 1 });
    p.rect(6, 6, 4, 1, PO[4]).set(5, 7, PO[4]);
    const L = an ? [LA[2], LA[3], LA[4]] : [PAL.lavender2, PAL.lavender3, PAL.lavender3];
    p.rect(4, 11, 16, 2, L[0]).rect(6, 11, 12, 1, L[1]);
    p.rect(8, 13, 8, 2, L[0]).rect(10, 13, 4, 1, L[2]);
  }, PO);
  return s;
}

/** Wegweiser 14×28. */
function wegweiser() {
  const s = hd(14, 28);
  s.part((p) => {
    p.rect(10, 18, 6, 38, WO[1]).rect(10, 18, 2, 38, WO[2]).rect(15, 18, 1, 38, WO[0]);
  }, WO);
  s.part((p) => {
    p.poly([[1, 3], [22, 3], [27, 11], [22, 19], [1, 19]], B[2]);
    p.shadeShape(B[2], B, { depth: 1, highlight: 1 });
    p.ellipse(11, 11, 4.2, 4.2, PI[2]);
    p.ellipse(11, 11, 1.6, 1.6, B[2]);
    p.set(8, 9, PI[4]).set(9, 8, PI[4]).set(13, 14, PI[1]).set(14, 13, PI[1]);
    p.set(11, 7, PO[3]).set(11, 15, PO[3]);
  }, B);
  return s;
}

// ---------------------------------------------------------------- Hand-Dinge
function itemHandtuch() {
  const s = new Sprite(10, 12);
  s.part((p) => {
    p.rect(1, 1, 8, 10, TE[2]);
    p.rect(1, 1, 8, 1, TE[3]).rect(8, 2, 1, 9, TE[1]);
    p.rect(1, 3, 8, 2, PO[3]).rect(1, 7, 8, 2, PO[3]).rect(8, 3, 1, 2, PO[2]).rect(8, 7, 1, 2, PO[2]);
  }, TE);
  return s;
}
function itemPommes() {
  const s = new Sprite(10, 16);
  s.part((p) => {
    for (const [x, y] of [[2, 3], [4, 1], [6, 3], [3, 5], [7, 5], [5, 4]]) p.rect(x, y, 1, 6, YE[2]).set(x, y, YE[3]);
  }, YE);
  s.part((p) => {
    p.poly([[1, 7], [9, 7], [8, 15], [2, 15]], RD[2]);
    p.rect(2, 7, 6, 1, RD[3]).rect(7, 8, 1, 7, RD[1]).rect(4, 10, 2, 2, PO[4]);
  }, RD);
  return s;
}
function itemEis() {
  const s = new Sprite(8, 14);
  s.part((p) => p.rect(3, 9, 2, 4, WO[3]).set(4, 12, WO[2]), WO);
  s.part((p) => {
    p.rrect(1, 1, 6, 9, PI[2], 2);
    p.shadeShape(PI[2], PI, { depth: 1, highlight: 1 });
    p.set(2, 2, PO[4]).set(2, 3, PI[4]);
  }, PI);
  return s;
}
function itemBrezel() {
  const s = new Sprite(14, 12);
  s.part((p) => brezel(p, 1, 1), WN);
  return s;
}

// ---------------------------------------------------------------- Posen-Zusätze
const KLASSEN = { b6x3: [6, 3], b6x4: [6, 4], b7x5: [7, 5], b8x7: [8, 7], b8x8: [8, 8] };
const KLEIN = ['b6x3', 'b6x4', 'b7x5'];
/** Handtuch über den Schultern: alt (bx-1, top-1, bw+2, 3). Rahmen (2bw+6)×8, Pivot (3,3). */
function abtrocknen(bw) {
  const s = new Sprite(2 * bw + 6, 8);
  s.part((p) => {
    p.rrect(1, 1, 2 * bw + 4, 6, TE[2], 1);
    p.rect(2, 1, 2 * bw + 2, 1, TE[3]).rect(1, 3, 2 * bw + 4, 2, PO[3]).rect(2, 6, 2 * bw + 2, 1, TE[1]);
    p.set(2, 2, TE[4]);
  }, TE);
  return s;
}
/** Ein Schwimmflügel 4×2 logisch (10×6 mit Umriss). */
function fluegel(p, x, y) {
  p.part((q) => {
    q.rrect(x, y, 8, 4, OR[2], 1);
    q.rect(x + 1, y, 6, 1, OR[3]).rect(x + 1, y + 3, 6, 1, OR[1]).set(x + 1, y + 1, OR[4]);
    q.rect(x + 3, y + 1, 2, 2, OR[3]);
  }, OR);
}

// ---------------------------------------------------------------- Partikel und Symbole
function tropfen() {
  const s = new Sprite(4, 6);
  s.ascii(['.bb.', '.bb.', 'bwbb', 'bbbd', 'bbbd', '.dd.'], { b: WA[3], w: WA[4], d: WA[2] });
  return s;
}
function spritzer() {
  const s = new Sprite(6, 6);
  s.ascii(['...b..', '.w.bw.', 'w..w.w', '.wwww.', '.bbbb.', '......'], { b: WA[2], w: WA[3] });
  return s;
}
function flugRing(i) {
  const s = new Sprite(8, 6);
  ring(s, 0, 0, RINGE[i]);
  return s;
}
function iconSchwimmring() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.ellipse(6.5, 5, 5.6, 4.6, PI[2]);
    p.ellipse(6.5, 5, 2, 1.6, null);
    p.shadeShape(PI[2], PI, { depth: 1, highlight: 1 });
    p.rect(6, 0, 2, 2, PO[3]).rect(6, 8, 2, 2, PO[3]).rect(1, 4, 2, 2, PO[3]).rect(11, 4, 2, 2, PO[3]);
    p.set(3, 2, PI[4]);
  }, PI);
  for (let x = 0; x < 14; x++) {
    const y = 11 + ((x >> 1) % 2);
    s.set(x, y, WA[2]).set(x, y + 1, WA[1]);
  }
  return s;
}
function iconWelle() {
  const s = new Sprite(14, 14);
  for (const [y0, ph] of [[3, 0], [9, 2]]) {
    for (let x = 0; x < 14; x++) {
      const y = y0 + Math.round(Math.sin((x + ph) * 0.9) * 1.5);
      s.set(x, y, B[3]).set(x, y + 1, B[2]).set(x, y + 2, B[1]);
    }
  }
  return s;
}

// ---------------------------------------------------------------- Figurenteile (KEY-Rampen)
const SK = KEY.skin, C1 = KEY.cloth1;
/** Badeanzug für Rumpf bw×bh; kleid = Rüsche wie out.style 'dress'. -> { sprite, pivot } */
function badeanzug(bw, bh, kleid) {
  const ox = kleid ? 5 : 0, W = 2 * bw, H = 2 * bh;
  const s = new Sprite(W + 2 * ox, H + (kleid ? 3 : 0));
  s.rect(ox, 0, W, H, C1[2]);
  s.rect(ox, 0, 1, H, C1[3]).rect(ox + W - 1, 0, 1, H, C1[1]).rect(ox, H - 1, W, 1, C1[1]);
  s.rect(ox, 0, W, 2, SK[2]).rect(ox + 2, 0, 2, 2, C1[3]).rect(ox + W - 4, 0, 2, 2, C1[2]);   // Ausschnitt, Träger
  if (W >= 14) s.rect(ox + 5, 2, W - 10, 1, SK[1]);
  else s.rect(ox + 5, 2, W - 10, 1, C1[1]);
  for (let i = 2; i < bh - 1; i += 2) {                        // Tupfen wie die alten BADE_L-Punkte
    const x = ox + 2 + 2 * (i % 4), y = 2 * i;
    s.set(x, y, C1[4]).set(x + 1, y, C1[3]).set(x, y + 1, C1[3]);
  }
  if (kleid) {
    s.part((p) => {
      p.rect(ox - 4, H - 4, W + 8, 5, C1[2]);
      p.rect(ox - 4, H - 4, W + 8, 1, C1[3]).rect(ox - 4, H, W + 8, 1, C1[1]);
      for (let x = ox - 4; x < ox + W + 4; x += 4) p.set(x + 2, H + 1, C1[1]).set(x + 3, H + 1, C1[1]);
    }, C1);
  }
  return { sprite: s, pivot: { x: ox, y: 0 } };
}
/** Nackter Arm (Haut) wie armHaut(): hoch 0/1, seite -1 (l) / +1 (r), mit Schwimmflügel. -> { sprite, pivot } */
function arm(bh, hoch, seite, mitFluegel) {
  const O = 20, big = new Sprite(40, 40);
  const skinRect = (x, y, w, h) => {
    big.rect(O + 2 * x, O + 2 * y, 2 * w, 2 * h, SK[2]);
    big.rect(O + 2 * x, O + 2 * y, 1, 2 * h, SK[3]);
    big.rect(O + 2 * x + 2 * w - 1, O + 2 * y, 1, 2 * h, SK[1]);
  };
  let fx, fy;
  if (hoch) {
    const ox = seite * 2;
    skinRect(0, 0, 2, 2); skinRect(ox, -4, 2, 5);
    fx = ox - 1; fy = -3;
  } else {
    skinRect(0, 1, 2, Math.max(1, bh - 2));
    fx = -1; fy = 1;
  }
  if (mitFluegel) fluegel(big, O + 2 * fx, O + 2 * fy);
  const b = big.bounds();
  const s = big.crop(b.x0 ?? b.x, b.y0 ?? b.y, (b.x1 ?? b.x + b.w - 1) - (b.x0 ?? b.x) + 1, (b.y1 ?? b.y + b.h - 1) - (b.y0 ?? b.y) + 1);
  return { sprite: s, pivot: { x: O - (b.x0 ?? b.x), y: O - (b.y0 ?? b.y) } };
}

// ---------------------------------------------------------------- Lichtschein (HD-Fix glow)
// Nachts legt glanz (20-ort.js) fünf ovale Scheiben (außen → Kern, 100 … 36 % des Radius) mit steigendem
// globalAlpha übereinander: ein runder, zur Mitte hin hellerer Schein statt harter Rechtecke. Jede Scheibe ist voll
// deckend, ihr Rand gedithert (Bayer 4×4, nach außen dünner), Pivot = Mitte. rx, ry = äußere Halbachsen logisch.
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
    add(dinge, 'klein', N(`schein.${form}.${st}`), scheinScheibe(hx, hy, weich, LA[ton]), { pivot: { x: hx, y: hy } });
  }
}

// ---------------------------------------------------------------- Blätter bauen
const dinge = new Blatt('schwimmbad');
const vorschau = [];   // [gruppe, sprite]
const add = (blatt, gruppe, name, sprite, opts = {}) => { blatt.add(name, sprite, opts); vorschau.push([gruppe, sprite]); };

for (const zu of ['zu', 'offen']) {
  add(dinge, 'gross', N(`eingang.${zu}`), eingang(zu === 'offen', false), { logical: [26, 36] });
  add(dinge, 'gross', N(`eingang.${zu}.nacht`), eingang(zu === 'offen', true), { logical: [26, 36] });
}
for (const d of ['handtuch', 'pommes', 'eis', 'brezel']) {
  add(dinge, 'gross', N(`kiosk.${d}`), kiosk(d, false), { pivot: { x: 0, y: 64 } });
  add(dinge, 'gross', N(`kiosk.${d}.nacht`), kiosk(d, true), { pivot: { x: 0, y: 64 } });
}
add(dinge, 'klein', N('kiosk.klingeln'), klingeln(), { pivot: { x: 4, y: 4 } });
for (let k = 0; k < 3; k++) for (const z of ['zu', 'offen', 'besetzt']) add(dinge, 'gross', N(`kabine.v${k}.${z}`), kabine(k, z), { logical: [20, 36] });
for (let f = 0; f < 6; f++) add(dinge, 'klein', N(`kabine.fahne.${f}`), fahne(f));
for (let f = 0; f < 6; f++) add(dinge, 'klein', N(`kabine.badezeug.${f}`), badezeugHaken(f), { pivot: { x: 1, y: 11 } });
add(dinge, 'gross', N('dusche.aus'), dusche(null), { logical: [16, 40] });
for (let n = 0; n < 4; n++) add(dinge, 'gross', N(`dusche.an.${n}`), dusche(n), { logical: [16, 40], tag: N('dusche.an'), duration: 90 });
add(dinge, 'mittel', N('elefant.zu'), elefant(false), { pivot: { x: 0, y: 42 } });
add(dinge, 'mittel', N('elefant.offen'), elefant(true), { pivot: { x: 0, y: 42 } });
add(dinge, 'becken', N('planschbecken'), planschbecken(), { pivot: { x: 0, y: 16 } });
add(dinge, 'klein', N('planschbecken.ente'), planschEnte(), { pivot: { x: 2, y: 5 } });
add(dinge, 'gross', N('rutsche'), rutsche(), { pivot: { x: 0, y: 128 } });
add(dinge, 'mittel', N('sprungbrett'), sprungbrett(0), { logical: [28, 20] });
add(dinge, 'mittel', N('sprungbrett.feder'), sprungbrett(5), { logical: [28, 20] });
add(dinge, 'becken', N('becken'), becken(false), { pivot: { x: 0, y: 18 } });
add(dinge, 'becken', N('becken.korb'), becken(true), { pivot: { x: 0, y: 18 } });
for (let i = 0; i < 5; i++) add(dinge, 'klein', N(`becken.ring.${i}`), grundRing(i));
add(dinge, 'klein', N('becken.ball'), ball());
add(dinge, 'gross', N('hochstuhl'), hochstuhl(0), { logical: [18, 42] });
add(dinge, 'gross', N('hochstuhl.wackeln.0'), hochstuhl(-2), { logical: [18, 42], tag: N('hochstuhl.wackeln'), duration: 60 });
add(dinge, 'gross', N('hochstuhl.wackeln.1'), hochstuhl(2), { logical: [18, 42], tag: N('hochstuhl.wackeln'), duration: 60 });
add(dinge, 'becken', N('wellenbecken'), wellenbecken(null), { pivot: { x: 0, y: 12 } });
for (let n = 0; n < 4; n++) add(dinge, 'becken', N(`wellenbecken.welle.${n}`), wellenbecken(n), { pivot: { x: 0, y: 12 }, tag: N('wellenbecken.welle'), duration: 160 });
add(dinge, 'klein', N('wellenbecken.ring'), treibRing(), { pivot: { x: 1, y: 5 } });
for (let k = 0; k < 3; k++) add(dinge, 'mittel', N(`liege.v${k}`), liege(k), { logical: [26, 10] });
add(dinge, 'mittel', N('lampe.aus'), lampe(false), { logical: [12, 8] });
add(dinge, 'mittel', N('lampe.an'), lampe(true), { logical: [12, 8] });
schein('lampe', 17, 12);         // Lampenschein unter der Kuppel, Mitte (x+6, y+11)
add(dinge, 'mittel', N('wegweiser'), wegweiser(), { logical: [14, 28] });
add(dinge, 'klein', `item.${N('handtuch')}`, itemHandtuch(), { pivot: { x: 3, y: 9 } });
add(dinge, 'klein', `item.${N('pommes')}`, itemPommes(), { pivot: { x: 3, y: 13 } });
add(dinge, 'klein', `item.${N('eis')}`, itemEis(), { pivot: { x: 3, y: 11 } });
add(dinge, 'klein', `item.${N('brezel')}`, itemBrezel(), { pivot: { x: 6, y: 11 } });
for (const [b, [bw]] of Object.entries(KLASSEN)) add(dinge, 'klein', `pose.${N('abtrocknen')}.over.${b}`, abtrocknen(bw), { pivot: { x: 3, y: 3 } });
{
  const s = new Sprite(10, 6);
  fluegel(s, 1, 1);
  add(dinge, 'klein', `pose.${N('schwimmen')}.over`, s, { pivot: { x: 1, y: 5 } });
}
add(dinge, 'klein', `p.${N('tropfen')}`, tropfen(), { pivot: { x: 1, y: 1 } });
add(dinge, 'klein', `p.${N('spritzer')}`, spritzer(), { pivot: { x: 2, y: 3 } });
for (let i = 0; i < 5; i++) add(dinge, 'klein', `p.${N('ring')}.${i}`, flugRing(i), { pivot: { x: 1, y: 1 } });
add(dinge, 'klein', `icon.${N('schwimmring')}`, iconSchwimmring());
add(dinge, 'klein', `icon.${N('welle')}`, iconWelle());

const figur = new Blatt('schwimmbad-figur');
for (const [b, [bw, bh]] of Object.entries(KLASSEN)) {
  for (const kleid of [false, true]) {
    const { sprite, pivot } = badeanzug(bw, bh, kleid);
    add(figur, 'figur', `fig.rumpf.${b}.${N('badeanzug')}${kleid ? '.kleid' : ''}`, sprite, { pivot });
  }
}
for (const [b, [, bh]] of Object.entries(KLASSEN)) {
  for (const mit of KLEIN.includes(b) ? [false, true] : [false]) {
    for (const hoch of [0, 1]) for (const [seite, sn] of [[-1, 'l'], [1, 'r']]) {
      const { sprite, pivot } = arm(bh, hoch, seite, mit);
      add(figur, 'figur', `fig.arm.${b}.${hoch}.${sn}.${N(mit ? 'fluegel' : 'haut')}`, sprite, { pivot });
    }
  }
}

const dir = artDir(import.meta.url);
dinge.write(dir);
figur.write(dir);

if (process.argv.includes('--vorschau')) {
  const out = join(tmpdir(), 'puppenstube-pixel');
  const gruppen = { gross: [4, 6], mittel: [4, 6], becken: [3, 2], klein: [6, 12], figur: [6, 14] };
  for (const [g, [scale, cols]] of Object.entries(gruppen)) {
    const items = vorschau.filter(([gg]) => gg === g).map(([, s]) => s);
    if (!items.length) continue;
    for (const night of [false, true]) {
      const f = contactSheet(join(out, `schwimmbad-${g}${night ? '-nacht' : ''}.png`), night ? items.map((s) => s.night()) : items,
        { scale, cols, bg: '#dff3f3' });
      console.log(`Vorschau: ${f}`);
    }
  }
}
