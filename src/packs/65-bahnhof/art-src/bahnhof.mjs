// HD-Objektblatt des Packs „Bahnhof“ (plan/04 H2 Teil 1): alle Dinge, Hand-Dinge, Mütze, Partikel und Symbole.
// Die Ortskulisse (ort.bahnhof) zeichnet ein eigener Generator (ort-*.mjs), nicht diese Datei.
// Start: node src/packs/65-bahnhof/art-src/bahnhof.mjs [--vorschau]   -> art/bahnhof.png + bahnhof.json
//
// Frame-Name -> Herkunft (Code in 65-bahnhof/*.js), Größe in HD-px (= 2× logisch)
//   bahnhof:zug.zu | .halb | .offen            20-dinge drawZug/zeichneZug, s.tuer 0 / ~0,5 / 1 (auf 0/2-3/5 px), Tag   300×68
//   bahnhof:zug.zu.nacht | .halb.nacht | .offen.nacht   dasselbe mit night (Fenster LICHT, Innenraum hell, Lampe an)
//   bahnhof:zug.fahrt.0-3 (Tag bahnhof:zug.fahrt)       Phase EIN/AB (opts.fahrt): Räder drehen (heute hub = t*8 % 2),
//                                                       Türen zu; Wippen (bob) und Versatz bleiben Code
//   bahnhof:zug.fahrt.nacht.0-3 (Tag bahnhof:zug.fahrt.nacht)  dasselbe nachts
//     Zielschild der Lok (box 18,9,9,5 in zielFarbe): Rahmen im Bild, Innenfläche logisch (19,10,7,3) füllt overlay (R2)
//   bahnhof:zug.kopf | bahnhof:zug.kopf.winken.0-1 (Tag)  Fahrgast-Kopf im Wagenfenster (fenster(): Kopf 4×5, Haar 4×2,
//                                                       winkende Hand 2×2 auf/ab). 16×12, Pivot (1,12) = logisch
//                                                       (hx, Fensterunterkante). Haut = RAMPS.skin (Mitte #f6d0b1 = KEY.skin),
//                                                       Haar = RAMPS.hairBrown (Mitte #8a4b2a = KEY.hair) -> umfärben je Figur
//   bahnhof:automat | .nacht                    drawAutomat 16×28, Bildschirm hell bei night                            32×56
//   bahnhof:automat.druck.0-3 (Tag)             s.open > 0: Fahrkarte schiebt sich heraus (k = 1..4), Bildschirm hell
//   bahnhof:schaffner.v0-4 | .v0-4.pfeifen      drawSchaffner 12×26, s.variant -> Hautton (SKINS), s.open > 0 -> Kelle hoch,
//                                               Pfeife im Mund. 28×52, Pivot (0,52): Kelle ragt 2 px rechts über den Typ
//   bahnhof:bank                                drawBank 26×10                                                          52×20
//   bahnhof:uhr                                 drawUhr 12×36, Zifferblatt ohne Zeiger                                  24×72
//   bahnhof:uhr.zeiger.m.0-11 | bahnhof:uhr.zeiger.h.0-11  Minuten- bzw. Stundenzeiger (12 Stellungen wie ZM/ZH, i·30°),
//                                               gleich große Frames (24×72, sonst leer) -> einfach über bahnhof:uhr legen
//   bahnhof:uhr.licht                           Nacht-Hook licht(): leuchtendes Zifferblatt (glowSprite)
//   bahnhof:signal.aus | .an                    drawSignal 10×34, s.on: grün statt rot                                  20×68
//   bahnhof:signal.aus.licht | .an.licht        Nacht-Hook licht(): nur die leuchtende Lampe (glowSprite)
//   bahnhof:anzeiger                            drawAnzeiger 30×14 (Wand), weißes Bildfeld leer: overlay zeichnet
//                                               icon.<Ziel> (7×7 logisch) an logisch (20,4)                             60×28
//   bahnhof:laterne.aus | .an | .licht          drawLaterne 10×30, s.on; .licht = Nacht-Hook (Glas leuchtet)           20×60
//   bahnhof:gepaeckwagen                        drawWagen 22×14 in Ruhe                                                 44×28
//   bahnhof:gepaeckwagen.huepfen.0-3 (Tag)      s.open > 0: Koffer hüpfen (j/j2 aus |sin|,|cos| von open·9: 0/2,1/1,2/0,1/1)
//   bahnhof:ausgang | .wackeln                  drawAusgang 22×34 (nur das Hausschild, die Tür ist Kulisse), s.wiggle   44×68
//   item.bahnhof:fahrkarte                      items[fahrkarte].draw, Pivot = Handpunkt (Slice griff)                  12×8
//   item.bahnhof:kelle                          items[kelle].draw, Pivot = Handpunkt (Slice griff)                      10×20
//   fig.kopf.k8|k9|k10.bahnhof:muetze           charLayers bahnhof:muetze (z kopf, wer die Kelle hält), Pivot = linke obere
//                                               Kopfecke (F.x − hw/2, F.headTop); Schirm vorn (Blickrichtung rechts)
//   p.bahnhof:karte | p.bahnhof:pfiff           particles (Pivot = heutiges (x, y))                                     8×6
//   icon.bahnhof:ort | icon.bahnhof:zug | icon.bahnhof:tschutschu   icons (7×7 -> 14×14)
//   bahnhof:reise.kuh.v0|v1 | .kuh.v0|v1.grasen  30-reise kuh(): Fleckenmuster art, Kopf gesenkt (kopfAb). 30×18, Pivot (7,2)
//                                               = logisch (x, y) der Kuh; Tagfarben, nachts Schleier per Code
//   bahnhof:reise.hof                           30-reise Bauernhof (hofX, hy). 62×44, Pivot (5,27) = (hofX, hy)
//   bahnhof:reise.schild                        30-reise Ortsschild am Ziel: Tafel + Pfosten, Ziel-Symbol (Code) bei
//                                               logisch (px+4, ry−46). 32×94, Pivot (1,93) = (px, ry−4)
//   bahnhof:reise.land.<teil>                   30-reise Landschaft (HD-Fix): Kacheln huegel 260×48, feld 288×168 (Feld-
//                                               oberkante y 40), zaun 128×16, boden 128×160, fluss 64×160, bruecke 80×164,
//                                               gleis 40×12, tunnel 72×88, berg.mitte 96×80; Teile widerlager 16×164,
//                                               mast 20×108, berg.l|r 96×168, gipfel.0 140×76, gipfel.1 120×60, portal
//                                               24×102. Alle oben links verankert (Code: anchor 'oben'), nur LAND_RAMPEN.
// Nicht als Bild: Posen (alle ohne draw/overlay), Bildtafel-Kachel (kachel(), Themenfarben), Himmelsverlauf und
// Bahnsteig am Ziel der Zugfahrt (30-reise), Lichtschein der
// Laternen/Zugfenster (halbdurchsichtig, Code), Fahne und Taube der Kulisse (backdropDyn, Orts-Generator).
import { Sprite, RAMPS, hd } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const RED = RAMPS.red, STEEL = RAMPS.steel, GLASS = RAMPS.glass, LAMP = RAMPS.lamp, CREAM = RAMPS.cream;
const CHAR = RAMPS.charcoal, WOOD = RAMPS.wood, WAL = RAMPS.walnut, LEAF = RAMPS.leaf, GOLD = RAMPS.gold;
const GREEN = RAMPS.green, BLUE = RAMPS.blue, YEL = RAMPS.yellow, ROOF = RAMPS.roof, BIRCH = RAMPS.birch;
// Uniform und Tafel: dunkles Blau aus Palettentönen (Mitte = Grundton für shadeShape)
const NAVY = [RAMPS.night[1], BLUE[0], BLUE[1], BLUE[2], BLUE[3]];
const HOSE = [RAMPS.night[1], RAMPS.night[2], BLUE[0], BLUE[1], BLUE[2]];
const TAFEL = [RAMPS.night[1], RAMPS.night[2], BLUE[0], BLUE[1], BLUE[2]];

// ---------------------------------------------------------------------------------------------------------------
// Gemeinsame Bausteine

/** Fensterscheibe mit Licht oben, Schatten unten/rechts und Spiegelung (tags) bzw. warmem Licht (nachts). */
function scheibe(p, x, y, w, h, nacht, { spiegel = true } = {}) {
  const G = nacht ? LAMP : GLASS;
  p.rect(x, y, w, h, G[2]);
  p.rect(x, y, w, 1, G[3]);
  p.rect(x, y + h - 1, w, 1, G[1]);
  p.rect(x + w - 1, y + 1, 1, h - 1, G[1]);
  if (spiegel && w >= 6 && h >= 6) {
    const n = Math.min(w, h) - 3;
    for (let i = 0; i < n - 1; i++) p.set(x + 2 + i, y + n - i, G[3]);
    for (let i = 0; i < n - 3; i++) p.set(x + 4 + i, y + n - i, G[3]);
    p.set(x + 1, y + 1, G[4]).set(x + 2, y + 1, G[4]).set(x + 1, y + 2, G[4]);
  } else {
    p.set(x + 1, y + 1, G[4]);
  }
}

/** Rad mit Nabe und Speichenpunkt (Stellung 0-3, Viertelumdrehung). */
function rad(p, cx, cy, r, stellung) {
  p.ellipse(cx, cy, r, r, CHAR[1]);
  p.ellipse(cx, cy, r - 1.2, r - 1.2, CHAR[2]);
  p.rect(Math.floor(cx) - 0, Math.floor(cy) - 0, 1, 1, STEEL[3]);
  const off = [[0, -2], [2, 0], [0, 2], [-2, 0]][stellung & 3];
  p.set(Math.floor(cx) + off[0], Math.floor(cy) + off[1], STEEL[2]);
}

// ---------------------------------------------------------------------------------------------------------------
// Der Zug 150×34 -> 300×68: Lok (links, Nase + Kasten) und zwei Wagen mit Schiebetür in der Mitte

const ZW = 150, ZH = 34;

function stromabnehmer(s) {
  s.part((p) => {
    p.line(38, 9, 43, 3, STEEL[1]).line(39, 9, 44, 3, STEEL[2]);
    p.line(50, 9, 45, 3, STEEL[1]).line(49, 9, 44, 3, STEEL[2]);
    p.rect(34, 1, 20, 2, STEEL[2]).rect(34, 1, 20, 1, STEEL[3]);
  }, null);
}

function dach(s, x, w) {
  s.part((p) => {
    p.rrect(x, 7, w, 4, STEEL[3], 1);
    p.rect(x + 1, 7, w - 2, 1, STEEL[4]);
    p.rect(x, 10, w, 1, STEEL[2]);
  }, STEEL);
}

function kasten(p, x, y, w, h) {
  p.rrect(x, y, w, h, RED[2], 2);
}

function streifen(p, x, w) {
  p.rect(x, 44, w, 3, CREAM[3]);
  p.rect(x, 47, w, 1, CREAM[1]);
}

/** Schiebetür eines Wagens (bx = HD-x des Wagens), auf = Öffnung in logischen px (0..5). */
function wagenTuer(s, bx, auf, nacht) {
  const ox = bx + 38, a = auf * 2;
  // Innenraum
  s.part((p) => {
    const I = nacht ? [LAMP[0], LAMP[0], LAMP[1], LAMP[2], LAMP[3]] : [CHAR[1], CHAR[2], CHAR[3], CHAR[4], STEEL[3]];
    p.rect(ox, 16, 24, 42, I[2]);
    p.rect(ox, 16, 24, 2, I[1]);
    p.rect(ox, 52, 24, 6, I[1]);
    p.rect(ox + 11, 18, 2, 34, nacht ? LAMP[3] : STEEL[2]);        // Haltestange
    p.rect(ox + 11, 18, 1, 34, nacht ? LAMP[4] : STEEL[3]);
    p.rect(ox, 58, 24, 2, STEEL[2]);                                // Trittkante
  }, null);
  // Türflügel
  for (const [lx, wx] of [[ox - a, ox - a + 2], [ox + 12 + a, ox + 12 + a + 2]]) {
    s.part((p) => {
      p.rect(lx + 1, 17, 10, 41, RED[3]);
      p.rect(lx + 1, 17, 1, 41, RED[4]);
      p.rect(lx + 10, 17, 1, 41, RED[2]);
      p.rect(lx + 1, 57, 10, 1, RED[2]);
      p.rect(wx, 20, 8, 1, RED[0]);
      scheibe(p, wx, 21, 8, 10, nacht, { spiegel: false });
      p.rect(wx, 44, 8, 3, CREAM[3]).rect(wx, 47, 8, 1, CREAM[1]);
    }, RED);
  }
}

function drehgestell(s, x0, stellung) {
  s.part((p) => {
    p.rrect(x0 + 1, 57, 22, 5, CHAR[2], 1);
    p.rect(x0 + 2, 57, 20, 1, CHAR[3]);
  }, CHAR);
  for (const cx of [x0 + 6, x0 + 17]) s.part((p) => rad(p, cx + 0.5, 62.5, 3.5, stellung), CHAR);
}

function zug({ auf = 0, nacht = false, stellung = 0 } = {}) {
  const s = hd(ZW, ZH);
  stromabnehmer(s);
  dach(s, 14, 76);
  dach(s, 100, 92);
  dach(s, 204, 92);
  // Lok: Kasten und Nase
  s.part((p) => {
    kasten(p, 11, 11, 82, 48);
    p.rrect(3, 27, 12, 32, RED[2], 2);
    p.shadeShape(RED[2], RED, { depth: 2, highlight: 1 });
    p.rect(13, 12, 78, 1, RED[3]);
    p.rect(14, 12, 6, 1, RED[4]).rect(5, 28, 3, 1, RED[4]);
    streifen(p, 4, 88);
    p.rect(5, 52, 86, 1, RED[1]);                                   // Schürze unten
  }, RED);
  // Führerstand mit Lokführerin (schaut in Fahrtrichtung links)
  s.part((p) => {
    p.rect(14, 18, 16, 12, RED[0]);
    scheibe(p, 15, 19, 14, 10, nacht);
  }, null);
  s.part((p) => {
    p.rrect(19, 22, 7, 8, RAMPS.skin[2], 2);
    p.rect(19, 22, 7, 1, RAMPS.skin[3]);
    p.rect(24, 23, 2, 7, RAMPS.skin[1]);
    p.rect(19, 20, 7, 3, NAVY[2]).rect(19, 20, 7, 1, NAVY[3]);
    p.rect(17, 22, 4, 1, NAVY[1]);                                   // Schirm nach vorn (links)
    p.eye(20, 24, { w: 1, h: 2 });
    p.set(21, 27, 'cheek');
  }, null);
  // Zielschild: Rahmen, Innenfläche (38,20,14,6) füllt der Code in Zielfarbe
  s.part((p) => {
    p.rect(36, 18, 18, 10, RED[0]);
    p.rect(37, 19, 16, 8, CREAM[3]);
    p.rect(37, 26, 16, 1, CREAM[1]);
    p.rect(52, 19, 1, 8, CREAM[1]);
  }, null);
  // Führerstandstür mit Fenster und Griff
  s.part((p) => {
    p.rect(63, 21, 10, 34, RED[1]);
    p.rect(63, 21, 1, 34, RED[2]);
    p.rect(65, 24, 6, 7, RED[0]);
    scheibe(p, 66, 25, 4, 5, nacht, { spiegel: false });
    p.rect(70, 37, 2, 4, STEEL[3]).set(70, 37, STEEL[4]);
    p.rect(63, 44, 10, 3, CREAM[2]).rect(63, 47, 10, 1, CREAM[1]);
  }, RED);
  // Stirnlampe
  s.part((p) => {
    p.rrect(2, 49, 4, 5, nacht ? LAMP[3] : LAMP[2], 1);
    p.set(3, 50, nacht ? 'white' : LAMP[4]);
  }, null);
  // Wagen
  for (const bx of [96, 200]) {
    s.part((p) => {
      kasten(p, bx + 1, 11, 98, 48);
      p.shadeShape(RED[2], RED, { depth: 2, highlight: 1 });
      p.rect(bx + 3, 12, 94, 1, RED[3]);
      p.rect(bx + 4, 12, 6, 1, RED[4]);
      streifen(p, bx + 2, 96);
      p.rect(bx + 2, 52, 96, 1, RED[1]);
    }, RED);
    for (const fx of [bx + 6, bx + 72]) {
      s.part((p) => {
        p.rect(fx, 18, 22, 16, RED[0]);
        scheibe(p, fx + 1, 19, 20, 14, nacht);
      }, null);
    }
    wagenTuer(s, bx, auf, nacht);
  }
  // Kupplungen
  for (const kx of [92, 196]) s.part((p) => p.rect(kx, 48, 4, 4, CHAR[2]).rect(kx, 48, 4, 1, CHAR[3]), CHAR);
  // Drehgestelle mit Rädern
  for (const x0 of [16, 60, 102, 166, 206, 270]) drehgestell(s, x0, stellung);
  return s;
}

/** Kopf eines Fahrgasts im Wagenfenster: Haut RAMPS.skin, Haar RAMPS.hairBrown (Schlüssel zum Umfärben). */
function kopf(hand) {
  const SK = RAMPS.skin, HR = RAMPS.hairBrown;
  const s = new Sprite(16, 12);
  if (hand >= 0) {
    s.part((p) => {
      const y = 1 + hand * 3;
      p.rrect(12, y, 3, 4, SK[2], 1);
      p.set(12, y, SK[3]);
    }, SK);
  }
  s.part((p) => {
    p.rrect(1, 2, 8, 10, SK[2], 2);
    p.rect(1, 9, 8, 3, SK[2]);
    p.rect(8, 4, 1, 8, SK[1]);
    p.rect(1, 0, 8, 5, HR[2]).rect(1, 0, 8, 1, HR[3]).rect(1, 4, 2, 2, HR[2]);
    p.set(1, 0, null).set(8, 0, null);
    p.set(2, 1, HR[4]).set(3, 1, HR[3]);
    p.rect(7, 3, 2, 2, HR[1]);
    p.eye(2, 6, { w: 2, h: 2 });
    p.set(5, 9, 'cheek').set(6, 9, 'cheek');
    p.set(3, 10, SK[0]);
  }, SK);
  // Unterkante = Fensterkante: kein Umriss unten
  for (let x = 0; x < 16; x++) if (s.get(x, 11) === SK[0]) s.set(x, 11, SK[2]);
  return s;
}

// ---------------------------------------------------------------------------------------------------------------
// Fahrkartenautomat 16×28 -> 32×56

function automat({ hell = false, karte = 0 } = {}) {
  const s = hd(16, 28);
  s.part((p) => {
    p.rrect(1, 1, 30, 54, BLUE[2], 2);
    p.shadeShape(BLUE[2], BLUE, { depth: 2, highlight: 1 });
    p.rect(3, 2, 26, 1, BLUE[4]);
    p.rect(2, 52, 28, 2, BLUE[1]);                                   // Sockel
  }, BLUE);
  // Bildschirm mit kleinem Zug
  s.part((p) => {
    p.rect(5, 7, 22, 16, BLUE[0]);
    const G = hell ? LAMP : GLASS;
    p.rect(6, 8, 20, 14, G[2]);
    p.rect(6, 8, 20, 1, G[3]);
    p.rect(6, 21, 20, 1, G[1]);
    p.set(7, 9, G[4]).set(8, 9, G[4]).set(7, 10, G[4]);
    p.rect(10, 14, 13, 4, RED[2]).rect(10, 14, 13, 1, RED[3]);
    p.rect(11, 12, 4, 2, RED[2]).set(11, 12, RED[3]);
    p.rect(17, 15, 2, 1, GLASS[3]).rect(20, 15, 2, 1, GLASS[3]);
    p.rect(9, 18, 15, 1, RED[0]);
    p.set(12, 19, CHAR[2]).set(20, 19, CHAR[2]);
    p.rect(8, 20, 17, 1, hell ? LAMP[1] : STEEL[2]);
  }, null);
  // Knöpfe Rot, Gelb, Grün
  for (const [bx, R] of [[6, RED], [14, YEL], [22, GREEN]]) {
    s.part((p) => {
      p.rrect(bx, 26, 4, 4, R[2], 1);
      p.set(bx + 1, 26, R[4]).set(bx, 27, R[3]);
      p.rect(bx + 1, 29, 3, 1, R[1]);
    }, R);
  }
  // Münzschlitz und Kartenausgabe
  s.part((p) => {
    p.rect(21, 33, 6, 8, STEEL[2]).rect(21, 33, 6, 1, STEEL[3]);
    p.rect(23, 34, 2, 6, CHAR[1]);
    p.rect(5, 41, 16, 4, STEEL[2]).rect(5, 41, 16, 1, STEEL[3]);
    p.rect(6, 42, 14, 2, CHAR[1]);
  }, STEEL);
  if (karte > 0) {
    const k = karte;
    s.part((p) => {
      p.rect(8, 42 - 2 * k, 10, 2 * k + 1, CREAM[3]);
      p.rect(8, 42 - 2 * k, 10, 2, RED[2]);
      p.rect(17, 42 - 2 * k + 2, 1, 2 * k - 1, CREAM[1]);
      p.set(9, 42 - 2 * k + 3, CREAM[4]);
    }, CREAM);
    s.rect(6, 42, 14, 2, CHAR[1]);                                    // Schlitz bleibt davor
    s.rect(8, 42, 10, 1, CREAM[2]);
  }
  return s;
}

// ---------------------------------------------------------------------------------------------------------------
// Schaffner 12×26 -> 28×52 (2 px Überstand rechts für die Kelle, Pivot (0,52))

const HAUT = [RAMPS.skin, RAMPS.skinTan, RAMPS.skinBrown, RAMPS.skinDeep, RAMPS.skinPale];

function kelleScheibe(p, cx, cy) {
  p.ellipse(cx, cy, 3, 3, GREEN[2]);
  p.ellipse(cx, cy, 1.4, 1.4, CREAM[3]);
  p.set(Math.floor(cx) - 2, Math.floor(cy) - 2, GREEN[3]);
  p.set(Math.floor(cx) - 1, Math.floor(cy) - 2, GREEN[4]);
}

function schaffner(v, hoch) {
  const SK = HAUT[v % HAUT.length];
  const dunkel = v === 2 || v === 3;
  const s = new Sprite(28, 52);
  // Schuhe und Beine
  for (const lx of [6, 14]) {
    s.part((p) => {
      p.rect(lx, 40, 4, 9, HOSE[2]).rect(lx, 40, 1, 9, HOSE[3]).rect(lx + 3, 40, 1, 9, HOSE[1]);
    }, HOSE);
    s.part((p) => p.rrect(lx - 1, 48, 6, 3, CHAR[2], 1).set(lx, 48, CHAR[4]), CHAR);
  }
  // Jacke
  s.part((p) => {
    p.rrect(4, 24, 16, 18, NAVY[2], 2);
    p.shadeShape(NAVY[2], NAVY, { depth: 1, highlight: 1 });
    p.poly([[9, 24], [15, 24], [12, 29]], CREAM[3]);                 // Hemdkragen
    p.rect(11, 26, 2, 4, RED[2]).set(11, 26, RED[3]);                 // Krawatte
    p.rect(11.5 | 0, 32, 2, 2, GOLD[2]).set(11, 32, GOLD[4]);
    p.rect(11, 37, 2, 2, GOLD[2]).set(11, 37, GOLD[4]);
    p.rect(5, 40, 14, 1, NAVY[1]);
  }, NAVY);
  // Linker Arm (hängt, vor der Jacke)
  s.part((p) => {
    p.rect(2, 26, 4, 11, NAVY[2]).rect(2, 26, 1, 11, NAVY[3]).rect(5, 27, 1, 10, NAVY[1]);
    p.rrect(2, 36, 4, 3, SK[2], 1);
    p.set(2, 36, SK[3]);
  }, NAVY);
  // Rechter Arm mit Kelle
  if (!hoch) {
    s.part((p) => {
      p.rect(18, 26, 4, 11, NAVY[2]).rect(18, 26, 1, 11, NAVY[3]).rect(21, 27, 1, 10, NAVY[1]);
      p.rrect(18, 36, 4, 3, SK[2], 1);
    }, NAVY);
    s.part((p) => {
      p.rect(22, 30, 2, 9, WOOD[2]).rect(22, 30, 1, 9, WOOD[3]);
      kelleScheibe(p, 23.5, 41.5);
    }, GREEN);
  } else {
    s.part((p) => {
      p.rect(19, 15, 4, 12, NAVY[2]).rect(19, 15, 1, 12, NAVY[3]).rect(22, 16, 1, 11, NAVY[1]);
      p.rect(18, 25, 3, 3, NAVY[2]);
    }, NAVY);
  }
  // Kopf
  s.part((p) => {
    p.rrect(3, 6, 18, 18, SK[2], 3);
    p.shadeShape(SK[2], SK, { depth: 1, highlight: 1 });
    p.eye(8, 13);
    p.eye(14, 13);
    p.rect(5, 18, 2, 1, dunkel ? 'cheekDeep' : 'cheek');
    p.rect(17, 18, 2, 1, dunkel ? 'cheekDeep' : 'cheek');
    if (hoch) {
      p.rect(10, 18, 5, 3, STEEL[3]).rect(10, 18, 5, 1, CREAM[4]).rect(10, 20, 5, 1, STEEL[2]);
      p.set(14, 19, STEEL[1]);
    } else {
      p.set(10, 19, SK[0]).set(13, 19, SK[0]).rect(11, 20, 2, 1, SK[0]);
    }
  }, SK);
  // Mütze: Kopfteil, rotes Band, Abzeichen, Schirm (links, wie heute)
  s.part((p) => {
    p.rrect(3, 1, 18, 6, NAVY[2], 2);
    p.rect(4, 1, 16, 1, NAVY[3]).rect(5, 1, 4, 1, NAVY[4]);
    p.rect(3, 6, 18, 2, RED[2]).rect(3, 6, 18, 1, RED[3]);
    p.rect(11, 3, 2, 2, GOLD[2]).set(11, 3, GOLD[4]);
  }, NAVY);
  s.part((p) => p.rect(0, 8, 8, 2, NAVY[1]).rect(1, 8, 6, 1, NAVY[2]), NAVY);
  if (hoch) {
    s.part((p) => {
      p.rrect(19, 11, 4, 4, SK[2], 1);
      p.rect(20, 4, 2, 7, WOOD[2]).rect(20, 4, 1, 7, WOOD[3]);
      kelleScheibe(p, 21, 3.5);
    }, GREEN);
  }
  return s;
}

// ---------------------------------------------------------------------------------------------------------------
// Bank 26×10 -> 52×20

function bank() {
  const s = hd(26, 10);
  // gusseiserne Seitenteile
  for (const lx of [5, 43]) {
    s.part((p) => {
      p.rect(lx, 4, 3, 12, LEAF[1]).rect(lx, 4, 1, 12, LEAF[2]);
      p.rect(lx - 1, 16, 5, 3, LEAF[1]).rect(lx - 1, 16, 5, 1, LEAF[2]);
    }, LEAF);
  }
  for (const [y, front] of [[1, false], [9, true]]) {
    s.part((p) => {
      p.rrect(1, y, 50, 4, WOOD[2], 1);
      p.rect(2, y, 48, 1, WOOD[3]);
      p.rect(1, y + 3, 50, 1, WOOD[1]);
      if (front) p.rect(2, y + 1, 48, 1, WOOD[3]).set(3, y, WOOD[4]).set(4, y, WOOD[4]);
      else p.set(3, y, WOOD[4]);
      for (const gx of [9, 23, 37]) p.rect(gx, y + 2, 5, 1, WOOD[1]);
      p.rect(16, y + 1, 4, 1, WOOD[3]);
    }, WOOD);
  }
  return s;
}

// ---------------------------------------------------------------------------------------------------------------
// Bahnhofsuhr 12×36 -> 24×72

const UCX = 10.5, UCY = 10.5;

function uhr() {
  const s = hd(12, 36);
  s.part((p) => {
    p.rect(9, 22, 4, 44, STEEL[2]).rect(9, 22, 1, 44, STEEL[3]).rect(12, 22, 1, 44, STEEL[1]);
    p.rect(9, 22, 4, 2, STEEL[1]);
  }, STEEL);
  s.part((p) => {
    p.rrect(5, 66, 12, 6, STEEL[1], 1);
    p.rect(6, 66, 10, 1, STEEL[2]);
  }, STEEL);
  s.part((p) => {
    p.ellipse(UCX, UCY, 10.2, 10.2, CHAR[3]);
    p.shadeEllipse(UCX, UCY, 10.2, 10.2, [CHAR[1], CHAR[2], CHAR[3], CHAR[4]], { min: 0 });
    p.ellipse(UCX, UCY, 8.2, 8.2, RAMPS.porcelain[3]);
    p.ellipse(UCX + 0.6, UCY + 0.6, 7.4, 7.4, RAMPS.porcelain[2]);
    p.ellipse(UCX, UCY, 7.0, 7.0, RAMPS.porcelain[3]);
    for (const [dx, dy] of [[0, -6.5], [6.5, 0], [0, 6.5], [-6.5, 0]]) {
      p.rect(Math.floor(UCX + dx - 0.5), Math.floor(UCY + dy - 0.5), 2, 2, CHAR[3]);
    }
    p.set(6, 5, 'white').set(5, 6, 'white');
  }, CHAR);
  return s;
}

function zeiger(i, minute) {
  const s = hd(12, 36);
  const a = (i * Math.PI) / 6, len = minute ? 7.4 : 4.6;
  const ex = UCX + Math.sin(a) * len, ey = UCY - Math.cos(a) * len;
  s.thickLine(UCX, UCY, ex, ey, minute ? 0.55 : 0.85, minute ? 'inkSoft' : 'ink');
  s.rect(10, 10, 2, 2, RED[2]);
  return s;
}

function uhrLicht() {
  const s = hd(12, 36);
  s.ellipse(UCX, UCY, 8.2, 8.2, LAMP[3]);
  s.ellipse(UCX + 0.6, UCY + 0.6, 7.4, 7.4, LAMP[2]);
  s.ellipse(UCX, UCY, 7.0, 7.0, LAMP[3]);
  for (const [dx, dy] of [[0, -6.5], [6.5, 0], [0, 6.5], [-6.5, 0]]) {
    s.rect(Math.floor(UCX + dx - 0.5), Math.floor(UCY + dy - 0.5), 2, 2, LAMP[1]);
  }
  s.rect(10, 10, 2, 2, RED[2]);
  return s;
}

// ---------------------------------------------------------------------------------------------------------------
// Signal 10×34 -> 20×68: oben Rot, darunter Grün; immer nur eines hell

function signalLampe(p, cx, cy, R, an) {
  if (an) {
    p.ellipse(cx, cy, 3.6, 3.6, R[3]);
    p.ellipse(cx + 0.5, cy + 0.5, 2.2, 2.2, R[4]);
    p.set(Math.floor(cx) - 1, Math.floor(cy) - 2, 'white').set(Math.floor(cx) - 2, Math.floor(cy) - 1, 'white');
  } else {
    p.ellipse(cx, cy, 3.6, 3.6, R[0]);
    p.ellipse(cx - 0.6, cy - 0.6, 1.6, 1.6, R[1]);
  }
}

function signal(gruen) {
  const s = hd(10, 34);
  s.part((p) => {
    p.rect(8, 24, 4, 42, STEEL[2]).rect(8, 24, 1, 42, STEEL[3]).rect(11, 24, 1, 42, STEEL[1]);
  }, STEEL);
  s.part((p) => p.rrect(4, 64, 12, 4, STEEL[1], 1).rect(5, 64, 10, 1, STEEL[2]), STEEL);
  s.part((p) => {
    p.rrect(3, 1, 14, 25, CHAR[3], 3);
    p.shadeShape(CHAR[3], CHAR, { depth: 1, highlight: 1 });
    p.rect(4, 2, 1, 1, CHAR[4]);
  }, CHAR);
  s.part((p) => {
    p.rect(5, 3, 10, 9, CHAR[1]);
    p.rect(5, 13, 10, 9, CHAR[1]);
    signalLampe(p, 9.5, 7.5, RED, !gruen);
    signalLampe(p, 9.5, 17.5, GREEN, gruen);
    p.rect(5, 3, 10, 1, CHAR[2]).rect(5, 13, 10, 1, CHAR[2]);   // Blenden
  }, null);
  s.part((p) => {
    p.rect(6, 30, 8, 6, CREAM[3]);
    p.rect(6, 32, 8, 2, RED[2]);
    p.rect(13, 30, 1, 6, CREAM[1]);
  }, CREAM);
  return s;
}

function signalLicht(gruen) {
  const s = hd(10, 34);
  if (gruen) signalLampe(s, 9.5, 17.5, GREEN, true);
  else signalLampe(s, 9.5, 7.5, RED, true);
  return s;
}

// ---------------------------------------------------------------------------------------------------------------
// Anzeigetafel 30×14 -> 60×28 (Wand): kleiner Zug, Pfeil, leeres Bildfeld (Ziel-Symbol zeichnet der Code)

function anzeiger() {
  const s = hd(30, 14);
  s.part((p) => {
    p.rrect(1, 1, 58, 26, TAFEL[2], 2);
    p.shadeShape(TAFEL[2], TAFEL, { depth: 1, highlight: 1 });
    p.rect(3, 2, 54, 1, TAFEL[3]);
    p.set(3, 2, TAFEL[4]).set(4, 2, TAFEL[4]);
  }, TAFEL);
  // Zug
  s.part((p) => {
    p.rrect(6, 11, 18, 9, RED[2], 1);
    p.rect(7, 11, 16, 1, RED[3]);
    p.rect(8, 13, 4, 4, GLASS[2]).set(8, 13, GLASS[4]);
    p.rect(16, 13, 4, 4, GLASS[2]).set(16, 13, GLASS[4]);
    p.rect(6, 18, 18, 1, CREAM[3]);
  }, RED);
  s.rect(5, 21, 20, 2, CREAM[2]);
  // Pfeil
  s.part((p) => {
    p.rect(27, 14, 5, 2, LAMP[3]);
    p.poly([[31, 10], [36, 15], [31, 20]], LAMP[3]);
    p.rect(27, 14, 5, 1, LAMP[4]);
  }, null);
  // Bildfeld (logisch 19,3 9×9; Ziel-Symbol bei 20,4)
  s.part((p) => {
    p.rect(38, 6, 18, 18, CREAM[3]);
    p.rect(38, 23, 18, 1, CREAM[1]).rect(55, 6, 1, 18, CREAM[1]);
  }, CREAM);
  return s;
}

// ---------------------------------------------------------------------------------------------------------------
// Bahnsteiglampe 10×30 -> 20×60

function laterne(an) {
  const s = hd(10, 30);
  s.part((p) => {
    p.rect(8, 6, 4, 50, LEAF[1]).rect(8, 6, 1, 50, LEAF[2]).rect(11, 6, 1, 50, LEAF[0]);
    p.rect(9, 3, 2, 3, LEAF[1]);
    p.rect(9, 6, 9, 2, LEAF[1]).rect(9, 6, 9, 1, LEAF[2]);
  }, LEAF);
  s.part((p) => p.rrect(6, 55, 8, 5, LEAF[1], 1).rect(7, 55, 6, 1, LEAF[2]), LEAF);
  s.part((p) => {
    p.poly([[11, 8], [17, 8], [19, 11], [9, 11]], LEAF[1]);
    p.rect(11, 8, 6, 1, LEAF[2]);
    const G = an ? LAMP : [CREAM[0], CREAM[1], CREAM[2], CREAM[3], CREAM[4]];
    p.rect(11, 11, 7, 7, G[2]);
    p.rect(11, 11, 7, 1, G[3]);
    p.rect(17, 12, 1, 6, G[1]);
    p.set(12, 12, an ? 'white' : G[4]);
    p.rect(14, 11, 1, 7, LEAF[1]);
    p.rect(11, 18, 7, 2, LEAF[1]);
  }, LEAF);
  return s;
}

function laterneLicht() {
  const s = hd(10, 30);
  s.rect(11, 11, 7, 7, LAMP[3]);
  s.rect(11, 11, 3, 1, LAMP[4]);
  s.set(12, 12, 'white');
  s.rect(14, 11, 1, 7, LAMP[2]);
  return s;
}

// ---------------------------------------------------------------------------------------------------------------
// Gepäckwagen 22×14 -> 44×28 mit rotem und blauem Koffer (j/j2 = Sprunghöhe logisch)

function gepaeckwagen(j = 0, j2 = 0) {
  const s = hd(22, 14);
  // Deichsel
  s.part((p) => {
    p.rect(40, 5, 2, 17, STEEL[2]).rect(40, 5, 1, 17, STEEL[3]);
    p.rect(37, 4, 6, 2, STEEL[2]).rect(37, 4, 6, 1, STEEL[3]);
  }, STEEL);
  // Koffer (hinter der Ladefläche nicht nötig: sie stehen darauf)
  const ry = 4 - 2 * j;
  s.part((p) => {
    p.rrect(5, ry, 17, 12, RED[2], 1);
    p.shadeShape(RED[2], RED, { depth: 1, highlight: 1 });
    p.rect(12, ry + 1, 2, 10, YEL[2]).rect(12, ry + 1, 1, 10, YEL[3]);
    p.rect(6, ry + 6, 2, 2, GOLD[2]);
  }, RED);
  s.part((p) => p.rect(10, ry - 3, 6, 1, CHAR[2]).rect(10, ry - 2, 1, 2, CHAR[2]).rect(15, ry - 2, 1, 2, CHAR[2]), null);
  const by = 8 - 2 * j2;
  s.part((p) => {
    p.rrect(23, by, 13, 8, BLUE[2], 1);
    p.shadeShape(BLUE[2], BLUE, { depth: 1, highlight: 1 });
    p.rect(26, by + 2, 2, 2, YEL[2]).set(26, by + 2, YEL[4]);
    p.rect(31, by + 1, 1, 6, BLUE[1]);
  }, BLUE);
  // Ladefläche aus Holz
  s.part((p) => {
    p.rect(3, 17, 38, 4, WOOD[2]);
    p.rect(3, 17, 38, 1, WOOD[3]).set(4, 17, WOOD[4]);
    p.rect(3, 20, 38, 1, WOOD[1]);
    for (const gx of [12, 22, 32]) p.rect(gx, 18, 1, 2, WOOD[1]);
  }, WOOD);
  s.part((p) => p.rect(5, 22, 34, 2, STEEL[1]), STEEL);
  for (const cx of [8.5, 33.5]) s.part((p) => rad(p, cx, 24.5, 3, 0), CHAR);
  return s;
}

// ---------------------------------------------------------------------------------------------------------------
// Ausgang 22×34 -> 44×68: Hausschild an der Gebäudetür (die Tür selbst ist Kulisse)

function haeuschen(p, x, y) {
  // 14×14: Dach, Wand, zwei Fenster, Tür (wie HAUS in 20-dinge, in HD)
  p.poly([[x + 7, y], [x + 13.5, y + 6.5], [x + 0.5, y + 6.5]], ROOF[2]);
  p.rect(x + 1, y + 6, 12, 1, ROOF[1]);
  p.line(x + 7, y + 1, x + 2, y + 6, ROOF[3]);
  p.rect(x + 2, y + 7, 10, 7, 'wallOut');
  p.rect(x + 11, y + 7, 1, 7, 'wallOutDark');
  p.rect(x + 3, y + 8, 2, 2, GLASS[2]);
  p.rect(x + 9, y + 8, 2, 2, GLASS[2]);
  p.rect(x + 6, y + 9, 2, 5, WOOD[1]).set(x + 6, y + 9, WOOD[2]);
}

function ausgang(hoch) {
  const s = hd(22, 34);
  const dy = hoch ? -2 : 0;
  s.part((p) => {
    p.rect(17 , 24 + dy, 1, 4, STEEL[1]);
    p.rect(26, 24 + dy, 1, 4, STEEL[1]);
  }, null);
  s.part((p) => {
    p.rrect(10, 28 + dy, 26, 22, CREAM[3], 2);
    p.rect(11, 28 + dy, 24, 1, CREAM[4]);
    p.rect(11, 48 + dy, 24, 1, CREAM[1]).rect(34, 29 + dy, 1, 19, CREAM[1]);
    haeuschen(p, 16, 32 + dy);
  }, 'ink');
  s.set(17, 23 + dy, STEEL[2]).set(26, 23 + dy, STEEL[2]);
  return s;
}

// ---------------------------------------------------------------------------------------------------------------
// Hand-Dinge, Mütze, Partikel, Symbole

function fahrkarte() {
  const s = new Sprite(12, 8);
  s.part((p) => {
    p.rect(1, 1, 10, 6, CREAM[3]);
    p.rect(1, 3, 10, 2, RED[2]);
    p.rect(1, 6, 10, 1, CREAM[1]);
    p.set(1, 1, CREAM[4]);
    p.rect(8, 1, 2, 1, CHAR[2]);                                       // geknipst
  }, CREAM);
  return s;
}

function kelle() {
  const s = new Sprite(10, 20);
  s.part((p) => p.rect(4, 9, 2, 10, WOOD[2]).rect(4, 9, 1, 10, WOOD[3]), WOOD);
  s.part((p) => kelleScheibe(p, 4.5, 4.5), GREEN);
  return s;
}

/** Schaffnermütze für Kopfklasse k (hw = 8, 9, 10 logisch). Pivot = linke obere Kopfecke. */
function muetze(hw) {
  const W = 2 * hw;
  const s = new Sprite(W + 6, 10);
  s.part((p) => {
    p.rrect(1, 1, W, 5, NAVY[2], 2);
    p.rect(2, 1, W - 2, 1, NAVY[3]).rect(3, 1, 3, 1, NAVY[4]);
    p.rect(1, 5, W, 2, RED[2]).rect(1, 5, W, 1, RED[3]);
    p.rect(W - 5, 2, 2, 2, GOLD[2]).set(W - 5, 2, GOLD[4]);
  }, NAVY);
  s.part((p) => p.rect(W - 4, 7, 8, 2, NAVY[1]).rect(W - 4, 7, 7, 1, NAVY[2]), NAVY);
  return s;
}

function partikelKarte() {
  const s = new Sprite(8, 6);
  s.part((p) => {
    p.rect(1, 1, 6, 4, CREAM[3]);
    p.rect(3, 1, 2, 2, RED[2]);
    p.rect(1, 4, 6, 1, CREAM[1]);
  }, CREAM);
  return s;
}

function partikelPfiff() {
  const s = new Sprite(8, 6);
  s.rect(1, 3, 4, 2, GLASS[3]).rect(1, 4, 4, 1, GLASS[2]);
  s.rect(5, 1, 2, 2, GLASS[3]).set(6, 2, GLASS[2]);
  s.set(1, 3, GLASS[4]);
  return s;
}

function iconOrt() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rrect(1, 2, 12, 7, RED[2], 1);
    p.rect(1, 2, 12, 1, RED[3]);
    p.rect(2, 4, 3, 2, GLASS[2]).rect(6, 4, 3, 2, GLASS[2]);
    p.set(2, 4, GLASS[4]).set(6, 4, GLASS[4]);
    p.rect(1, 7, 12, 1, CREAM[3]);
  }, RED);
  s.part((p) => { for (const x of [3, 7, 11]) p.rect(x, 10, 2, 2, CHAR[2]); }, null);
  s.rect(0, 12, 14, 2, STEEL[2]).rect(0, 12, 14, 1, STEEL[3]);
  return s;
}

function iconZug() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rrect(2, 1, 10, 11, RED[2], 3);
    p.rect(3, 3, 8, 4, GLASS[2]).rect(3, 3, 8, 1, GLASS[3]).set(4, 4, GLASS[4]);
    p.rect(3, 8, 2, 2, LAMP[2]).rect(9, 8, 2, 2, LAMP[2]);
    p.rect(3, 1, 7, 1, RED[3]);
  }, RED);
  s.rect(3, 12, 2, 2, CHAR[2]).rect(9, 12, 2, 2, CHAR[2]);
  return s;
}

function iconTschu() {
  const s = new Sprite(14, 14);
  s.ellipse(3.5, 2, 2, 1.5, STEEL[3]).ellipse(7, 1.5, 1.5, 1.2, STEEL[4]);
  s.part((p) => {
    p.rect(3, 4, 3, 4, CHAR[3]).rect(3, 4, 1, 4, CHAR[4]);
    p.rect(8, 5, 5, 3, RED[2]).rect(8, 5, 5, 1, RED[3]).rect(10, 6, 2, 1, GLASS[2]);
    p.rect(1, 8, 12, 3, RED[2]).rect(1, 8, 12, 1, RED[3]);
  }, RED);
  s.part((p) => { p.rect(3, 11, 2, 2, CHAR[2]); p.rect(9, 11, 2, 2, CHAR[2]); }, null);
  return s;
}

// ---------------------------------------------------------------------------------------------------------------
// Zugfahrt-Zwischenspiel (30-reise): feste Formen als Bilder (Tagfarben; nachts legt der Code den Schleier darüber)

/** Kuh kuh(): Rumpf 11×5 bei (x, y), Kopf links (x−3), Flecken art 0/1, Kopf gesenkt (grasen). Pivot = (x, y). */
function kuh(art, grasen) {
  const s = new Sprite(30, 18);
  const KF = WAL, PO = RAMPS.porcelain;
  for (const lx of [9, 25]) s.part((p) => p.rect(lx, 12, 2, 4, PO[2]).rect(lx, 15, 2, 1, KF[1]), PO);
  s.part((p) => {
    p.rrect(7, 2, 22, 10, PO[3], 2);
    p.rect(8, 10, 20, 1, PO[2]).rect(27, 4, 1, 6, PO[2]);
    p.rect(8, 2, 6, 1, PO[4]);
    // Flecken (heute 3×2 und 2×2 logisch, je nach Art versetzt)
    const f1 = 11 + art * 8, f2 = 21 - art * 6;
    p.rrect(f1, 4, 6, 4, KF[2], 1).set(f1, 4, null);
    p.rrect(f2, 7, 4, 4, KF[2], 1);
    p.rect(28, 3, 1, 3, KF[2]);                                         // Schwanz
  }, RAMPS.porcelain);
  const ky = 4 + (grasen ? 2 : 0);
  s.part((p) => {
    p.rrect(1, ky, 8, 6, PO[3], 2);
    p.rect(1, ky + 4, 8, 2, RAMPS.pink[3]);
    p.set(2, ky + 5, RAMPS.pink[1]);
    p.eye(3, ky + 1, { w: 1, h: 2 });
    p.rect(5, ky - 1, 2, 1, KF[2]);                                     // Ohr
  }, RAMPS.porcelain);
  return s;
}

/** Bauernhof in der Ferne: Wand 26×14, Dach zweistufig, Tür, zwei Fenster. Pivot = (hofX, hy). */
function hof() {
  const s = new Sprite(62, 44);
  s.part((p) => {
    p.rect(3, 15, 52, 28, 'wallOut');
    p.rect(52, 16, 3, 27, 'wallOutDark');
    p.rect(27, 31, 10, 12, WOOD[1]).rect(27, 31, 10, 1, WOOD[2]).rect(31, 31, 1, 12, WOOD[0]);
    for (const wx of [11, 43]) p.rect(wx, 25, 4, 4, GLASS[2]).set(wx, 25, GLASS[4]);
  }, BIRCH);
  s.part((p) => {
    p.poly([[13, 7], [47, 7], [59, 15], [1, 15]], ROOF[2]);
    p.rect(13, 1, 34, 7, ROOF[2]);
    p.rrect(13, 1, 34, 7, ROOF[2], 2);
    p.shadeShape(ROOF[2], ROOF, { depth: 1, highlight: 1 });
    p.rect(2, 15, 56, 2, ROOF[1]);
  }, ROOF);
  return s;
}

/** Ortsschild am Ziel-Bahnsteig: weiße Tafel 15×15 auf Pfosten. Ziel-Symbol zeichnet der Code bei HD (9, 9). */
function zielSchild() {
  const s = new Sprite(32, 94);
  s.part((p) => p.rect(13, 31, 4, 62, STEEL[2]).rect(13, 31, 1, 62, STEEL[3]), STEEL);
  s.part((p) => {
    p.rrect(1, 1, 30, 30, CREAM[3], 2);
    p.rect(2, 1, 28, 1, CREAM[4]);
    p.rect(2, 29, 28, 1, CREAM[1]).rect(29, 2, 1, 27, CREAM[1]);
  }, 'ink');
  return s;
}

// ---------------------------------------------------------------------------------------------------------------
// Zugfahrt-Landschaft (30-reise, HD-Fix): alle Ebenen als nahtlose Kacheln (Breite = Wiederholung im Code), der Berg
// aus Flanken, Kachel über dem Tunnel und Gipfeln, die Brücke aus Bogenkachel und Widerlagern. Nur Töne aus
// LAND_RAMPEN: 30-reise färbt genau diese Rampen um (nachts 45 % Richtung Nachthimmel, grass -> Thema gras,
// green -> Thema laub). Kulisse ohne Tinten-Umriss, Umrisse im dunkelsten Ton der eigenen Rampe.
const GRAS = RAMPS.grass, LAUB = RAMPS.green, SOIL = RAMPS.soil, STEIN = RAMPS.stone, WASS = RAMPS.water;
const NACHT = RAMPS.night, PINK = RAMPS.pink;
const LAND_RAMPEN = [GRAS, LAUB, SOIL, STEIN, WASS, NACHT, LAMP, WOOD, YEL, PINK, CREAM, STEEL];
const LAND = 'bahnhof:reise.land';

/** Deterministischer Zufall 0..1 aus einer Zahl (kein Math.random: gleiche Bilder bei jedem Lauf). */
function zz(n) {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** Nahtlose Kachel w×h: fn malt auf eine dreifach breite Fläche (rep(cb) ruft cb(ox) für ox = 0, w, 2w), die Mitte bleibt. */
function kachel(w, h, fn) {
  const s = new Sprite(3 * w, h);
  fn(s, (cb) => { for (let k = 0; k < 3; k++) cb(k * w); });
  return s.crop(w, 0, w, h);
}

/** Runder Laubbaum: Stamm bis yFuss, Krone (Radius r) mit Licht oben links, Umriss im dunkelsten Laubton. */
function baum(s, x, yFuss, r) {
  s.part((p) => p.rect(x - 1, yFuss - r - 4, 3, r + 4, WOOD[1]).rect(x - 1, yFuss - r - 4, 1, r + 4, WOOD[2]), WOOD[0]);
  s.part((p) => {
    p.shadeEllipse(x, yFuss - r - 5, r, r - 1, LAUB);
    p.shadeEllipse(x - r + 2, yFuss - r - 2, Math.max(2, r >> 1), Math.max(2, (r >> 1) - 1), LAUB);
    p.shadeEllipse(x + r - 2, yFuss - r - 1, Math.max(2, r >> 1), Math.max(2, (r >> 1) - 1), LAUB, { bands: 0.8 });
    p.sparkle(x - (r >> 1), yFuss - r - 5 - (r >> 1), LAUB[4], 1);
  }, LAUB[0]);
}

/** Blümchen (Plus-Form) mit gelber Mitte. */
function bluete(s, x, y, c) {
  s.set(x, y - 1, c).set(x - 1, y, c).set(x + 1, y, c).set(x, y + 1, c).set(x, y, YEL[3]);
}

/** Grasbüschel: drei Halme, Spitzen heller. */
function bueschel(s, x, y, hell, dunkel) {
  s.set(x - 2, y, dunkel).set(x - 1, y - 1, dunkel).set(x, y - 2, hell).set(x, y - 1, dunkel).set(x, y, dunkel)
    .set(x + 1, y - 1, dunkel).set(x + 2, y - 2, hell).set(x + 2, y, dunkel);
}

/** Kleiner Fels (Stein-Rampe, Umriss im dunkelsten Steinton). */
function fels(s, x, y, rx, ry) {
  s.part((p) => { p.shadeEllipse(x, y, rx, ry, STEIN); p.rect(x - rx + 1, y + ry - 1, 2 * rx - 1, 1, STEIN[1]); }, STEIN[0]);
}

/**
 * Hügelfläche nach Profil hoehe(x) (Pixel über der Unterkante): Töne nach Hangneigung (links ansteigend = Licht,
 * rechts abfallend = Schatten), Lichtkante oben, Umriss im dunkelsten Graston.
 */
function huegelFlaeche(s, x0, x1, unten, hoehe) {
  for (let x = x0; x < x1; x++) {
    const h = hoehe(x);
    if (h <= 0.5) continue;
    const top = Math.round(unten - h), steig = hoehe(x + 1) - hoehe(x - 1);
    for (let y = top; y < unten; y++) {
      const t = y - top;
      let c = GRAS[2];
      if (t === 0) c = GRAS[0];
      else if (t <= 2) c = steig > 0.5 ? GRAS[4] : steig < -0.6 ? GRAS[2] : GRAS[3];
      else if (steig > 0.35 && t < 14) c = GRAS[3];
      else if (steig < -0.35 && t < 16) c = GRAS[1];
      s.set(x, y, c);
    }
  }
}

/** Ferne Hügel: Kachel 130×24 logisch, zwei Reihen, winzige Bäume auf den Kämmen. */
function landHuegel() {
  const W = 260, H = 48, T = (2 * Math.PI) / W;
  const hb = (x) => 34 + 7 * Math.sin(T * 2 * x + 1) + 5 * Math.sin(T * 3 * x + 2.2);
  const hf = (x) => 18 + 7 * Math.sin(T * 2 * x + 3.4) + 4 * Math.sin(T * 5 * x + 0.7);
  return kachel(W, H, (s, rep) => {
    for (let x = 0; x < 3 * W; x++) for (let y = Math.round(H - hb(x)); y < H; y++) s.set(x, y, GRAS[4]);
    rep((ox) => {
      for (const k of [22, 70, 150, 205]) {
        const x = ox + k, y = Math.round(H - hb(x));
        s.ellipse(x, y - 2, 2, 3, LAUB[3]).set(x + 1, y - 1, LAUB[2]).set(x + 1, y, LAUB[2]);
      }
    });
    for (let x = 0; x < 3 * W; x++) {
      const top = Math.round(H - hf(x)), steig = hf(x + 1) - hf(x - 1);
      for (let y = top; y < H; y++) s.set(x, y, y === top ? GRAS[4] : steig < -0.25 && y - top < 3 && (x + y) % 2 ? GRAS[2] : GRAS[3]);
    }
  });
}

/** Felder: Kachel 144×84 logisch, Feldoberkante bei y = 40 (Pivot): Weizen, Wiese, Acker mit Keimlingen, Hecke, Bäume. */
function landFeld() {
  const W = 288, H = 168, Y0 = 40;
  return kachel(W, H, (s, rep) => {
    rep((ox) => {
      // Weizen: Ährenreihen
      s.rect(ox, Y0, 96, H - Y0, YEL[2]);
      for (let y = Y0 + 4, r = 0; y < H; y += 6, r++) {
        for (let x = ox + 2 + (r % 2) * 3; x < ox + 95; x += 6) s.set(x, y, YEL[1]).set(x + 1, y, YEL[1]).set(x, y - 1, YEL[3]);
      }
      for (let x = ox + 2; x < ox + 95; x += 3) s.set(x, Y0 - 1, YEL[2]).set(x + 1, Y0 - 2, YEL[3]);
      // Wiese mit Büscheln und Blümchen
      s.rect(ox + 96, Y0, 96, H - Y0, GRAS[2]);
      for (let i = 0; i < 26; i++) bueschel(s, ox + 100 + Math.floor(zz(i * 7 + 1) * 88), Y0 + 5 + Math.floor(zz(i * 7 + 2) * (H - Y0 - 8)), GRAS[3], GRAS[1]);
      for (let i = 0; i < 12; i++) bluete(s, ox + 101 + Math.floor(zz(i * 5 + 40) * 86), Y0 + 6 + Math.floor(zz(i * 5 + 41) * (H - Y0 - 10)), [PINK[3], CREAM[4], PINK[2]][i % 3]);
      // Acker: Furchen mit Keimlingen
      s.rect(ox + 192, Y0, 96, H - Y0, SOIL[3]);
      for (let y = Y0 + 3, r = 0; y < H; y += 6, r++) {
        s.rect(ox + 192, y, 96, 2, SOIL[2]).rect(ox + 192, y - 1, 96, 1, SOIL[4]);
        if (r % 2 === 0) for (let x = ox + 196 + (r % 4) * 2; x < ox + 286; x += 8) s.set(x, y - 2, GRAS[3]).set(x + 1, y - 3, GRAS[2]);
      }
      // Feldraine
      for (const fx of [0, 96, 192]) s.rect(ox + fx, Y0, 2, H - Y0, GRAS[1]).rect(ox + fx + 2, Y0, 1, H - Y0, GRAS[3]);
      // Hecke an der Oberkante (mit Lücken), Bäume
      for (let x = 0; x < W; x += 8) {
        if ((x > 60 && x < 92) || (x > 196 && x < 236)) continue;
        s.shadeEllipse(ox + x + 4, Y0 - 1, 5, 3 + (zz(x) > 0.5 ? 1 : 0), LAUB);
      }
      baum(s, ox + 121, Y0 + 2, 11);
      baum(s, ox + 262, Y0 + 1, 7);
      baum(s, ox + 36, Y0, 5);
    });
  });
}

/** Weidezaun: Kachel 64×8 logisch, Pfosten alle 16 logisch, zwei Latten. */
function landZaun() {
  const s = new Sprite(128, 16);
  s.rect(0, 5, 128, 1, WOOD[3]).rect(0, 6, 128, 1, WOOD[1]).rect(0, 9, 128, 1, WOOD[3]).rect(0, 10, 128, 1, WOOD[1]);
  for (let x = 0; x < 128; x += 32) {
    s.rect(x, 2, 3, 12, WOOD[2]).set(x + 1, 1, WOOD[2]).rect(x, 2, 1, 12, WOOD[3]).rect(x + 2, 3, 1, 11, WOOD[1]);
    s.rect(x, 13, 3, 1, WOOD[0]).set(x + 1, 1, WOOD[3]);
  }
  return s;
}

/** Wiese vorn (Bahndamm bis Bildunterkante): Kachel 64×80 logisch mit Büscheln, Blumen und Steinchen. */
function landBoden() {
  const W = 128, H = 160;
  return kachel(W, H, (s, rep) => {
    s.rect(0, 0, 3 * W, H, GRAS[1]);
    s.rect(0, 0, 3 * W, 12, GRAS[2]).rect(0, 0, 3 * W, 2, GRAS[3]);
    s.dither(0, 12, 3 * W, 2, GRAS[2]);
    rep((ox) => {
      // hellere Wiesenflecken (Rand gedithert) gegen die große gleichförmige Fläche
      for (let i = 0; i < 3; i++) {
        const x = ox + 16 + Math.floor(zz(i * 23 + 400) * (W - 32)), y = 34 + i * 40 + Math.floor(zz(i * 23 + 401) * 16), rx = 12 + i * 3;
        s.ditherEllipse(x, y, rx + 2, 5 + i, GRAS[2], { only: GRAS[1] });
        s.ellipse(x, y, rx, 3 + i, GRAS[2]);
      }
      for (let i = 0; i < 34; i++) {
        const x = ox + Math.floor(zz(i * 13 + 5) * W), y = 18 + Math.floor(zz(i * 13 + 6) * (H - 22));
        bueschel(s, x, y, GRAS[3], GRAS[2]);
        s.set(x - 1, y + 1, GRAS[0]).set(x, y + 1, GRAS[0]).set(x + 1, y + 1, GRAS[0]);
      }
      for (let i = 0; i < 10; i++) bueschel(s, ox + Math.floor(zz(i * 3 + 300) * W), 5 + Math.floor(zz(i * 3 + 301) * 6), GRAS[4], GRAS[1]);
      for (let i = 0; i < 9; i++) {
        const x = ox + 3 + Math.floor(zz(i * 17 + 90) * (W - 6)), y = 22 + Math.floor(zz(i * 17 + 91) * (H - 30));
        bluete(s, x, y, [PINK[3], CREAM[4], YEL[3], PINK[2]][i % 4]);
        if (i % 4 === 2) s.set(x, y, YEL[1]);
      }
      for (let i = 0; i < 3; i++) {
        const x = ox + 8 + Math.floor(zz(i * 11 + 200) * (W - 16)), y = 30 + Math.floor(zz(i * 11 + 201) * (H - 40));
        s.rect(x, y, 4, 2, STEIN[3]).rect(x + 1, y + 2, 4, 1, STEIN[1]).set(x, y, STEIN[4]);
      }
    });
  });
}

/** Fluss unter der Brücke: Kachel 32×80 logisch, Wellenstriche; der Code verschiebt die Phase (Strömung). */
function landFluss() {
  const W = 64, H = 160;
  return kachel(W, H, (s, rep) => {
    s.rect(0, 0, 3 * W, H, WASS[2]).rect(0, 0, 3 * W, 8, WASS[1]);
    s.dither(0, 8, 3 * W, 2, WASS[1]);
    s.rect(0, 0, 3 * W, 1, WASS[0]);
    rep((ox) => {
      for (let i = 0; i < 8; i++) {
        const x = ox + Math.floor(zz(i * 31 + 3) * W), y = 16 + Math.floor(zz(i * 31 + 4) * (H - 22)), l = 6 + Math.floor(zz(i * 31 + 5) * 8);
        s.rect(x, y, l, 1, WASS[3]).rect(x + 2, y, Math.max(1, l - 4), 1, WASS[4]).rect(x + 1, y + 1, l - 1, 1, WASS[1]);
      }
      s.sparkle(ox + 40, 30, WASS[4], 1);
    });
  });
}

/** Mauerwerk (Steinblöcke 12×7 im Verband) in einem Rechteck, nur über Pixeln der Farbe STEIN[2]. */
function mauer(s, x0, y0, w, h, bw = 12, bh = 7) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    if (s.get(x, y) !== STEIN[2]) continue;
    const r = Math.floor((y - y0) / bh), off = r % 2 ? bw >> 1 : 0;
    const fy = (y - y0) % bh, fx = (x - x0 + off) % bw;
    if (fy === bh - 1 || fx === bw - 1) s.set(x, y, STEIN[1]);
    else if (fy === 0 || fx === 0) s.set(x, y, STEIN[3]);
  }
}

/** Widerlager der Brücke: 8×82 logisch, Mauer vom Gleis bis unten; rechts gespiegelt (Code). */
function landWiderlager() {
  const s = new Sprite(16, 164);
  s.rect(0, 0, 16, 164, STEIN[2]);
  mauer(s, 0, 4, 16, 160, 8, 7);
  s.rect(0, 0, 16, 4, STEIN[3]).rect(15, 4, 1, 160, STEIN[1]).rect(0, 4, 16, 1, STEIN[1]);
  for (let x = 0; x < 6; x++) s.set(x, 5 + (x % 2), GRAS[2]);
  return s;
}

/** Bogenbrücke: Kachel 40×82 logisch (Oberkante = Gleis − 2), Pfeiler bei 18–22 logisch, Bögen dazwischen. */
function landBruecke() {
  const W = 80, H = 164, SPR = 46, KR = 24;
  return kachel(W, H, (s, rep) => {
    s.rect(0, 0, 3 * W, H, STEIN[2]);
    // Bogenöffnungen (Scheitel an den Kachelrändern), darunter offen bis zum Wasser
    const offen = (x, y) => {
      const xm = ((x % W) + W) % W, dx = xm < 40 ? xm : xm - W;    // Abstand zur Bogenmitte (Kachelrand)
      if (Math.abs(dx) > 33) return false;
      if (y > SPR) return true;
      const ex = dx / 34, ey = (y - SPR) / (SPR - KR);
      return ex * ex + ey * ey < 1;
    };
    for (let y = 16; y < H; y++) for (let x = 0; x < 3 * W; x++) if (offen(x, y)) s.set(x, y, null);
    mauer(s, 0, 0, 3 * W, H, 12, 7);
    // Bogenring: Keilsteine um die Öffnung, innen dunkle Kante
    for (let y = 14; y < H; y++) for (let x = 0; x < 3 * W; x++) {
      if (offen(x, y) || s.get(x, y) === null) continue;
      let n = 9;
      for (let d = 1; d <= 4 && n === 9; d++) if (offen(x, y + d) || offen(x - d, y) || offen(x + d, y)) n = d;
      if (n === 1) s.set(x, y, STEIN[1]);
      else if (n <= 4 && y <= SPR + 2) s.set(x, y, (Math.atan2(y - SPR, ((x % W) + W) % W - 40) * 6 | 0) % 2 ? STEIN[3] : STEIN[4]);
    }
    // Gesims oben: helle Kante, Schattenfuge
    s.rect(0, 0, 3 * W, 4, STEIN[3]).rect(0, 4, 3 * W, 3, STEIN[4]).rect(0, 7, 3 * W, 1, STEIN[1]);
    // Pfeiler: Licht links, Schatten rechts, Wasserlinie unten
    rep((ox) => {
      s.rect(ox + 34, SPR - 4, 1, H - SPR + 4, STEIN[3]).rect(ox + 44, SPR - 4, 2, H - SPR + 4, STEIN[1]);
      s.rect(ox + 33, 70, 14, 2, WASS[4]).rect(ox + 32, 72, 16, 1, WASS[3]);
    });
  });
}

/** Tunnel innen (Schnittbild, nie schwarz): Kachel 36×44 logisch, Ziegelwand in Nachtblau, Lampe, Laufsteg. */
function landTunnel() {
  const W = 72, H = 88;
  return kachel(W, H, (s, rep) => {
    s.rect(0, 0, 3 * W, H, NACHT[2]);
    for (let y = 4; y < 62; y++) for (let x = 0; x < 3 * W; x++) {
      const r = Math.floor((y - 4) / 8), fy = (y - 4) % 8, fx = (x + (r % 2 ? 8 : 0)) % 16;
      if (fy === 7 || fx === 15) s.set(x, y, NACHT[1]);
      else if (fy === 0) s.set(x, y, NACHT[3]);
    }
    s.rect(0, 0, 3 * W, 4, NACHT[1]);
    s.rect(0, 62, 3 * W, 2, NACHT[3]).rect(0, 64, 3 * W, 1, NACHT[4]).rect(0, 65, 3 * W, 3, NACHT[3]).rect(0, 68, 3 * W, 1, NACHT[1]);
    rep((ox) => {
      const x = ox + 36;
      s.rect(x - 1, 4, 2, 3, NACHT[1]);
      s.dither(x - 6, 6, 12, 10, NACHT[4], { only: NACHT[2] });
      s.part((p) => p.rrect(x - 3, 7, 6, 6, LAMP[3], 2).rect(x - 1, 8, 2, 2, LAMP[4]).rect(x - 2, 11, 4, 1, LAMP[1]), LAMP[0]);
    });
  });
}

/** Bergflanke (links ansteigend oder rechts abfallend): 48×84 logisch, oben innen bündig mit der Bergkachel. */
function landFlanke(rechts) {
  const W = 96, H = 168;
  const s = new Sprite(W, H);
  const form = (x) => {
    const u = Math.min(1, Math.max(0, rechts ? 1 - x / (W - 1) : x / (W - 1)));
    return (H - 1) * Math.pow(0.5 - 0.5 * Math.cos(Math.PI * u), 0.75);
  };
  huegelFlaeche(s, 0, W, H, form);
  const r = (x) => (rechts ? W - 1 - x : x);
  fels(s, r(58), 70, 5, 3);
  fels(s, r(30), 140, 7, 4);
  baum(s, r(78), 26, 6);
  baum(s, r(46), 92, 5);
  for (const [x, y, c] of [[70, 50, PINK[3]], [86, 34, CREAM[4]], [40, 120, PINK[2]], [62, 110, CREAM[4]], [20, 150, PINK[3]]]) bluete(s, r(x), y, c);
  for (const [x, y] of [[52, 96], [80, 70], [30, 158], [66, 140]]) bueschel(s, r(x), y, GRAS[3], GRAS[1]);
  return s;
}

/** Berg über dem Tunnel: Kachel 48×40 logisch, Wiese mit Felsen und Bäumchen, unten der Tunnelbogen aus Stein. */
function landBergMitte() {
  const W = 96, H = 80;
  return kachel(W, H, (s, rep) => {
    s.rect(0, 0, 3 * W, H, GRAS[2]).rect(0, 0, 3 * W, 1, GRAS[0]).rect(0, 1, 3 * W, 2, GRAS[3]);
    s.dither(0, 3, 3 * W, 2, GRAS[3]);
    s.rect(0, 60, 3 * W, 2, GRAS[1]);
    s.rect(0, 62, 3 * W, 18, STEIN[2]);
    mauer(s, 0, 62, 3 * W, 16, 12, 8);
    s.rect(0, 62, 3 * W, 1, STEIN[3]).rect(0, 78, 3 * W, 2, STEIN[1]);
    rep((ox) => {
      fels(s, ox + 20, 44, 6, 4);
      fels(s, ox + 70, 22, 4, 3);
      baum(s, ox + 50, 40, 6);
      for (const [x, y, c] of [[8, 20, PINK[3]], [36, 30, CREAM[4]], [84, 46, PINK[2]], [60, 54, CREAM[4]]]) bluete(s, ox + x, y, c);
      for (const [x, y] of [[30, 12], [88, 28], [10, 52], [62, 8]]) bueschel(s, ox + x, y, GRAS[3], GRAS[1]);
    });
  });
}

/** Berggipfel auf der Bergkachel (Unterkante überdeckt deren Oberkante um 2 logisch). */
function landGipfel(v) {
  const W = v ? 120 : 140, H = v ? 60 : 76;
  const s = new Sprite(W, H);
  const form = (x) => {
    const u = Math.min(1, Math.max(0, x / (W - 1)));
    return (H - 1) * Math.pow(0.5 - 0.5 * Math.cos(2 * Math.PI * u), v ? 0.9 : 0.7);
  };
  huegelFlaeche(s, 0, W, H, form);
  if (v) {
    baum(s, 40, 30, 6);
    baum(s, 72, 34, 5);
    fels(s, 88, 46, 5, 3);
    bluete(s, 30, 46, PINK[3]);
    bluete(s, 58, 18, CREAM[4]);
  } else {
    // Felskuppe oben
    s.part((p) => {
      p.poly([[52, 16], [64, 6], [72, 4], [82, 10], [90, 18], [84, 22], [58, 22]], STEIN[2]);
      p.shadeShape(STEIN[2], STEIN, { depth: 2, highlight: 1 });
      p.line(66, 9, 62, 20, STEIN[1]);
    }, STEIN[0]);
    baum(s, 34, 56, 6);
    baum(s, 104, 52, 7);
    fels(s, 70, 54, 5, 3);
    for (const [x, y, c] of [[50, 40, PINK[3]], [92, 34, CREAM[4]], [20, 68, PINK[2]]]) bluete(s, x, y, c);
  }
  return s;
}

/** Tunnelportal: 12×51 logisch, Gesims oben (überragt den Pfeiler um 2 logisch je Seite), Pfeiler aus Quadern. */
function landPortal() {
  const s = new Sprite(24, 102);
  s.part((p) => {
    p.rect(4, 8, 16, 94, STEIN[2]);
    mauer(p, 4, 8, 16, 94, 8, 8);
    p.rect(4, 8, 1, 94, STEIN[3]).rect(18, 8, 2, 94, STEIN[1]);
  }, STEIN[0]);
  s.part((p) => {
    p.rect(1, 1, 22, 7, STEIN[2]).rect(1, 1, 22, 2, STEIN[3]).rect(1, 6, 22, 1, STEIN[1]);
    p.rect(9, 1, 6, 7, STEIN[3]).rect(9, 1, 6, 1, STEIN[4]);
  }, STEIN[0]);
  for (let x = 2; x < 22; x += 3) s.set(x, 0, GRAS[2]).set(x + 1, 0, GRAS[3]);
  return s;
}

/** Gleis mit Schotter: Kachel 20×6 logisch (Oberkante = Schienenkopf), Schwellen alle 10 logisch. */
function landGleis() {
  const W = 40, H = 12;
  return kachel(W, H, (s, rep) => {
    rep((ox) => {
      for (let x = 0; x < W; x++) {
        const tief = 9 + Math.round(2 * zz(x * 3 + 7));
        for (let y = 4; y < tief; y++) s.set(ox + x, y, (x + y) % 5 === 0 ? STEIN[1] : (x * 7 + y * 3) % 11 === 0 ? STEIN[4] : STEIN[3]);
        s.set(ox + x, tief, STEIN[1]);
      }
      for (const sx of [3, 23]) s.rect(ox + sx, 3, 10, 3, WOOD[1]).rect(ox + sx, 3, 10, 1, WOOD[2]);
    });
    s.rect(0, 0, 3 * W, 1, STEEL[3]).rect(0, 1, 3 * W, 2, STEEL[2]).rect(0, 3, 3 * W, 1, STEEL[0]);
  });
}

/** Holzmast mit Querträger und zwei Isolatoren: 10×54 logisch (Oberkante = Gleis − 58). */
function landMast() {
  const s = new Sprite(20, 108);
  s.part((p) => {
    p.rect(9, 3, 4, 105, WOOD[2]).rect(9, 3, 1, 105, WOOD[3]).rect(12, 3, 1, 105, WOOD[1]);
    p.rect(1, 8, 16, 2, WOOD[2]).rect(1, 8, 16, 1, WOOD[3]);
  }, WOOD[0]);
  for (const x of [2, 15]) s.part((p) => p.rect(x, 5, 2, 3, CREAM[3]).set(x, 5, CREAM[4]), STEEL[1]);
  return s;
}

/** Prüft, dass ein Landschaftsbild nur Töne aus LAND_RAMPEN nutzt (sonst fehlt nachts/je Jahreszeit die Umfärbung). */
function nurLandTone(name, s) {
  const ok = new Set(LAND_RAMPEN.flat().map((c) => c.toLowerCase()));
  for (const c of s.px) if (c !== null && !ok.has(c.toLowerCase())) throw new Error(`${name}: Ton ${c} nicht in LAND_RAMPEN (30-reise)`);
  return s;
}

// ---------------------------------------------------------------------------------------------------------------
// Blatt

// plan/04 §2.3: Frame-Namen enthalten das Pack-Präfix mit Doppelpunkt ('bahnhof:zug'). Der Namens-Check in
// tools/pixel/sheet.mjs (NAME_RE) kennt ':' noch nicht; bis das im Werkzeug nachgezogen ist, prüft dieses Blatt
// selbst und reicht den Namen am Check vorbei.
const NAME = /^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/;
class Blatt extends SheetBuilder {
  add(name, sprite, opts) {
    if (!NAME.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '_'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}

const sheet = new Blatt('bahnhof');
const Z = 'bahnhof:zug';
for (const [st, auf] of [['zu', 0], ['halb', 3], ['offen', 5]]) {
  sheet.add(`${Z}.${st}`, zug({ auf }), { logical: [ZW, ZH] });
  sheet.add(`${Z}.${st}.nacht`, zug({ auf, nacht: true }), { logical: [ZW, ZH] });
}
for (let n = 0; n < 4; n++) sheet.add(`${Z}.fahrt.${n}`, zug({ stellung: n }), { tag: `${Z}.fahrt`, duration: 80, logical: [ZW, ZH] });
for (let n = 0; n < 4; n++) sheet.add(`${Z}.fahrt.nacht.${n}`, zug({ stellung: n, nacht: true }), { tag: `${Z}.fahrt.nacht`, duration: 80, logical: [ZW, ZH] });
sheet.add(`${Z}.kopf`, kopf(-1), { pivot: { x: 1, y: 12 } });
for (let n = 0; n < 2; n++) sheet.add(`${Z}.kopf.winken.${n}`, kopf(n), { tag: `${Z}.kopf.winken`, duration: 250, pivot: { x: 1, y: 12 } });

sheet.add('bahnhof:automat', automat(), { logical: [16, 28] });
sheet.add('bahnhof:automat.nacht', automat({ hell: true }), { logical: [16, 28] });
for (let n = 0; n < 4; n++) sheet.add(`bahnhof:automat.druck.${n}`, automat({ hell: true, karte: n + 1 }), { tag: 'bahnhof:automat.druck', duration: 120, logical: [16, 28] });

for (let v = 0; v < 5; v++) {
  sheet.add(`bahnhof:schaffner.v${v}`, schaffner(v, false), { pivot: { x: 0, y: 52 } });
  sheet.add(`bahnhof:schaffner.v${v}.pfeifen`, schaffner(v, true), { pivot: { x: 0, y: 52 } });
}

sheet.add('bahnhof:bank', bank(), { logical: [26, 10] });

sheet.add('bahnhof:uhr', uhr(), { logical: [12, 36] });
for (let i = 0; i < 12; i++) sheet.add(`bahnhof:uhr.zeiger.m.${i}`, zeiger(i, true), { logical: [12, 36] });
for (let i = 0; i < 12; i++) sheet.add(`bahnhof:uhr.zeiger.h.${i}`, zeiger(i, false), { logical: [12, 36] });
sheet.add('bahnhof:uhr.licht', uhrLicht(), { logical: [12, 36] });

sheet.add('bahnhof:signal.aus', signal(false), { logical: [10, 34] });
sheet.add('bahnhof:signal.an', signal(true), { logical: [10, 34] });
sheet.add('bahnhof:signal.aus.licht', signalLicht(false), { logical: [10, 34] });
sheet.add('bahnhof:signal.an.licht', signalLicht(true), { logical: [10, 34] });

sheet.add('bahnhof:anzeiger', anzeiger(), { logical: [30, 14] });

sheet.add('bahnhof:laterne.aus', laterne(false), { logical: [10, 30] });
sheet.add('bahnhof:laterne.an', laterne(true), { logical: [10, 30] });
sheet.add('bahnhof:laterne.licht', laterneLicht(), { logical: [10, 30] });

sheet.add('bahnhof:gepaeckwagen', gepaeckwagen(0, 0), { logical: [22, 14] });
for (const [n, j, j2] of [[0, 0, 2], [1, 1, 1], [2, 2, 0], [3, 1, 1]]) {
  sheet.add(`bahnhof:gepaeckwagen.huepfen.${n}`, gepaeckwagen(j, j2), { tag: 'bahnhof:gepaeckwagen.huepfen', duration: 90, logical: [22, 14] });
}

sheet.add('bahnhof:ausgang', ausgang(false), { logical: [22, 34] });
sheet.add('bahnhof:ausgang.wackeln', ausgang(true), { logical: [22, 34] });

sheet.add('item.bahnhof:fahrkarte', fahrkarte(), { pivot: { x: 5, y: 7 } });
sheet.add('item.bahnhof:kelle', kelle(), { pivot: { x: 4, y: 18 } });
for (const [k, hw] of [['k8', 8], ['k9', 9], ['k10', 10]]) {
  sheet.add(`fig.kopf.${k}.bahnhof:muetze`, muetze(hw), { pivot: { x: 1, y: 5 } });
}
sheet.add('p.bahnhof:karte', partikelKarte(), { pivot: { x: 1, y: 1 } });
sheet.add('p.bahnhof:pfiff', partikelPfiff(), { pivot: { x: 1, y: 3 } });
sheet.add('icon.bahnhof:ort', iconOrt());
sheet.add('icon.bahnhof:zug', iconZug());
sheet.add('icon.bahnhof:tschutschu', iconTschu());

for (const art of [0, 1]) {
  // Varianten (Fleckenmuster), keine Animation: v<n> nach plan/04 §2.3
  sheet.add(`bahnhof:reise.kuh.v${art}`, kuh(art, false), { pivot: { x: 7, y: 2 } });
  sheet.add(`bahnhof:reise.kuh.v${art}.grasen`, kuh(art, true), { pivot: { x: 7, y: 2 } });
}
sheet.add('bahnhof:reise.hof', hof(), { pivot: { x: 5, y: 27 } });
sheet.add('bahnhof:reise.schild', zielSchild(), { pivot: { x: 1, y: 93 } });
// Landschaft der Zugfahrt (Kacheln und Teile; Lage im Code, 30-reise)
for (const [teil, bild] of [
  ['huegel', landHuegel()], ['feld', landFeld()], ['zaun', landZaun()], ['boden', landBoden()], ['fluss', landFluss()],
  ['bruecke', landBruecke()], ['widerlager', landWiderlager()], ['gleis', landGleis()], ['mast', landMast()],
  ['tunnel', landTunnel()], ['berg.l', landFlanke(false)], ['berg.r', landFlanke(true)], ['berg.mitte', landBergMitte()],
  ['gipfel.0', landGipfel(0)], ['gipfel.1', landGipfel(1)], ['portal', landPortal()],
]) sheet.add(`${LAND}.${teil}`, nurLandTone(teil, bild));

sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 2, cols: 2 });

export { sheet };
