// HD-Objektblatt des Packs „Bücherei & Museum“ (plan/04 H2 Teil 1, nur Grafik). Ortsbild: ort-*.mjs (anderer Agent).
// Start: node src/packs/49-buecherei/art-src/buecherei.mjs [--vorschau]  -> art/buecherei.png + .json
//
// BESTAND (Frame-Name -> Herkunft im Code). Alle Typen 2× (w×h logisch -> 2w×2h), Anker unten links, sonst pivot.
// 20-bibliothek.js
//   buecherei:regal                     drawRegal 30×34, ruhig
//   buecherei:regal.raus.<b>  b=0..13   drawRegal aktiv (_bildAb/Nutzer): Buch Nr. (b*5)%21 hüpft heraus, b = s._bild
//   buecherei:kissen                    drawKissen 34×12 (Blatt 34×16, pivot 0,32: Kissen hüpfen bis 4 px hoch)
//   buecherei:kissen.hopp.0..3  (Tag)   _hopAb < 1,2 s: Kissen hüpfen
//   buecherei:sessel                    drawSessel 20×20, Buch zu auf der Lehne
//   buecherei:sessel.klapp              _klappAb < 1 s: Buch offen (22×20, ragt 2 px rechts hinaus, pivot 0,40)
//   buecherei:sessel.leer               API.nutzer: die Vorleserin hat das Buch
//   buecherei:teppich                   drawTeppich 40×3, Sterne gelb
//   buecherei:teppich.glanz.0..1 (Tag)  _ab < 1,6 s: Sterne funkeln abwechselnd weiß (3 Hz)
//   buecherei:buehne                    drawBuehne 30×32, Vorhang zu
//   buecherei:buehne.offen.0..3 (Tag)   s.open > 0 oder Spieler: Igel und Hase wippen (sin t·6)
//   buecherei:buehne.verbeugen          0 < s.open < 0,8: beide verbeugen sich
//   buecherei:theke                     drawTheke 26×16 (Blatt 28×20, pivot 2,40: Stempel/Bücher oben, Platte 1 px breiter)
//   buecherei:theke.herz                _stempelAb < 3 s: Herzchen auf dem Zettel
//   buecherei:theke.stempel             _stempelAb < 0,3 s: Stempel unten (mit Herz)
//   buecherei:lampe.aus / .an           drawLampe 10×30, s.on (Lichtkegel bleibt Code: render leuchten)
//   buecherei:tuer.zu / .zu.nacht / .offen   drawTuer 14×30 (Bullauge nachts dunkel; offen: Himmel und Wiese)
//   buecherei:kiste / .hopp             drawKiste 16×12, _bildAb < 0,5 s: blaues Buch hebt sich
//   buecherei:bilderbuch                drawBilderbuch 8×5, zu
//   buecherei:bilderbuch.offen          _bildAb < 0,8 s: aufgeklappt (12×5, pivot 4,10)
//   buecherei:wegweiser / .offen        drawWegweiser 12×26, s.open > 0: Funkeln am Schild
// 30-museum.js
//   buecherei:gemaelde.v<n>  n=0..5     drawGemaelde 22×18, Motiv o.state.variant, ruhig
//   buecherei:gemaelde.v<n>.bewegt.<k> (Tag buecherei:gemaelde.v<n>.bewegt)  _ab < 3 s oder Nutzer: Motiv bewegt sich
//   buecherei:muschel / .rauschen.0..1 (Tag)  drawMuschel 20×18, _ab < 1,5 s: Meereswellen
//   buecherei:kristalle                 drawKristalle 18×22, ruhig (ohne Glanzpunkt)
//   buecherei:kristalle.funkeln.0..2 (Tag)    Glanzpunkt wandert (floor(S.time) % 3)
//   buecherei:kristalle.hell.0..2 (Tag)       _ab < 1,5 s: Lichtkanten weiß (Nachtschein bleibt Code)
//   buecherei:dino                      drawDino 64×44 (Blatt 68×44, pivot 8,88: Schwanz ragt 4 px links hinaus)
//   buecherei:dino.wackeln.0..3 (Tag)   _ab < 2,2 s: Hals und Schwanz wackeln
//   buecherei:globus.dreh.0..23 (Tag)   drawGlobus 16×22, Land zieht vorbei; Frame = floor(globusPhase) % 24
//   buecherei:ausgrabung.<fund>[.neu]   drawAusgrabung 30×8 (Blatt 30×10, pivot 0,20), fund 0..3 = fossil, schnecke,
//                                       blatt, kristall; .neu = _ab < 1,4 s (Fund hebt sich, Funkeln)
//   buecherei:planeten.ruhe.0..7 (Tag)  drawPlaneten 30×14 (Decke), Planeten schaukeln leise (amp 1, Periode 7 s)
//   buecherei:planeten.schaukeln.0..7 (Tag)   _ab < 2,5 s: amp 2
//   buecherei:bank                      drawBank 26×10
// 00-pack.js
//   buecherei:bild.<n>.<k> (Tag buecherei:bild.<n>)  BILDER[n] 24×16, n = 0..13 (Sonne, Boot, Fisch, Regenbogen,
//                                       Rakete, Mond, Katze, Haus, Ballon, Zug, Dino, Schneemann, Blumen, Igel)
//   buecherei:blase                     blase(): Bilderblase 28×20, Bild bei (2,2) logisch = (4,4) im Frame
//   buecherei:blase.spitze              Schwänzchen 5×3 (pivot = Spitze 5,5), x frei unter der Blase wie heute
//   item.buecherei:buch                 items[BUCH].draw (pivot 4,8 = Handpunkt, „griff“)
//   pose.buecherei:lesen.over           offenesBuch klein bei (F.x, F.bodyTop+1); pivot 8,0 = (F.x, F.bodyTop+1)
//   pose.buecherei:lesen_sitzen.over    dasselbe (Pose kopiert lesen)
//   pose.buecherei:anschauen.over       dasselbe
//   pose.buecherei:vorlesen.over.0..1 (Tag)         offenesBuch groß bei (F.x, F.bodyTop-3); pivot 10,4; .1 = Seite hebt sich
//   pose.buecherei:vorlesen_stehen.over.0..1 (Tag)  dasselbe
//   pose.buecherei:lauschen.over        Muschel am Ohr bei (F.handR.x-1, F.headTop+3); pivot 2,0 = (handR.x, headTop+3)
//   p.buecherei:seite                   Partikel Seite (pivot 2,0)
//   p.buecherei:welle                   Partikel Welle (pivot 0,0)
//   p.buecherei:glitzer.0..3            Partikel Glitzer, Farbe = floor(p.seed*4) % 4 (pivot 3,3)
//   icon.buecherei:buch / icon.buecherei:dino      Symbole 7×7 -> 14×14
// Keine Ebenen/Arten/Gesichter/Looks im Pack. Posen ohne overlay (zuhoeren, puppenspiel, staunen, drehen,
// ausleihen) brauchen keine Frames. Code bleibt: Lichtkegel der Lampe, Nachtschein der Kristalle (render leuchten).
import { Sprite, RAMPS, hd, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const N = (k) => 'buecherei:' + k;

// ---------------------------------------------------------------- Rampen (nur PAL/RAMPS-Töne)
const WOOD = RAMPS.wood, WALNUT = RAMPS.walnut, BIRCH = RAMPS.birch, GOLD = RAMPS.gold, STONE = RAMPS.stone;
const RED = RAMPS.red, BLUE = RAMPS.blue, GREEN = RAMPS.green, YELLOW = RAMPS.yellow, PINK = RAMPS.pink;
const LILAC = RAMPS.lilac, TEAL = RAMPS.teal, ORANGE = RAMPS.orange, CREAM = RAMPS.cream, WATER = RAMPS.water;
const SESSEL = ['#8a2c45', '#bf414c', '#d9705f', '#e98a7a', '#f3a798'];   // red0, red1, coral1-3 (#c95f6a)
const TEPPICH = ['#2f3f78', '#5b9bd5', '#8dc2ef', '#cde6fb', '#ffffff'];   // blue, Grund blue3 (#8fb4e3)
const BONE = ['#9a8478', '#d9bb92', '#f6ead8', '#fffaf2', '#ffffff'];      // cream0, birch2, cream2-4 (#f7efda)
const SHELL = ['#9e4373', '#cf6c9c', '#f49ac1', '#ffbfd8', '#ffe2ee'];     // pink (Grund pink3 = #f6c3c8)
const POLSTER = ['#25645f', '#25645f', '#36958c', '#4fc0b5', '#86dccf'];   // teal dunkel (#4f8f9a)
const BOOKS = [RED, YELLOW, BLUE, GREEN, PINK, LILAC, ORANGE, TEAL];

// ---------------------------------------------------------------- kleine Helfer
/** Buchrücken (HD): Grund, Licht links, Schatten rechts, Bänder. */
function spine(s, x, y, w, h, r, k = 0) {
  s.rect(x, y, w, h, r[2]);
  s.rect(x, y, 1, h, r[3]);
  s.rect(x + w - 1, y, 1, h, r[1]);
  s.rect(x + 1, y, w - 2, 1, r[3]);
  if (h >= 12) {
    s.rect(x + 1, y + 3, w - 2, 1, r[k % 2 ? 4 : 1]);
    s.rect(x + 1, y + h - 4, w - 2, 1, r[k % 2 ? 4 : 1]);
  }
  if (w >= 6 && h >= 14 && k % 3 === 0) s.rect(x + 2, y + 6, w - 4, 3, 'cream3');
}

/** Funkeln: kleines Kreuz, Mitte weiß. */
function glint(s, x, y, arm = 'lamp3', size = 1) { s.sparkle(x, y, 'eyeHi', size, arm); }

// ================================================================ Lesesaal (20-bibliothek.js)
const BRETTER = [
  [[3, 8, 0], [2, 7, 1], [3, 8, 2], [2, 6, 3], [4, 8, 4], [3, 7, 5], [3, 8, 6]],
  [[2, 7, 7], [3, 8, 0], [3, 6, 1], [2, 8, 2], [4, 7, 3], [3, 8, 5], [2, 7, 4]],
  [[4, 8, 6], [2, 7, 2], [3, 8, 4], [3, 7, 7], [2, 8, 0], [3, 6, 1], [3, 8, 3]],
];

function regal(bild) {
  const s = hd(30, 34);
  const raus = bild == null ? -1 : (bild * 5) % 21;
  s.box(0, 0, 60, 68, WOOD, { r: 1 });
  s.rect(1, 1, 58, 1, WOOD[3]).set(2, 1, WOOD[4]).set(3, 1, WOOD[4]);
  let hop = null;
  for (let r = 0; r < 3; r++) {
    const top = 4 + r * 20, base = 22 + r * 20;
    s.rect(4, top, 52, 18, WALNUT[1]);
    s.rect(4, top, 52, 2, WALNUT[0]).rect(4, top, 2, 18, WALNUT[0]);   // Schatten unter dem Brett und links
    s.rect(55, top, 1, 18, WOOD[1]);
    let bx = 6;
    BRETTER[r].forEach((b, i) => {
      const w = b[0] * 2, h = b[1] * 2, ramp = BOOKS[b[2]];
      if (r * 7 + i === raus) hop = { x: bx, y: base - h, w, h, ramp, k: i };
      else spine(s, bx, base - h, w, h, ramp, i + r);
      bx += w;
    });
    s.rect(4, base, 52, 1, WOOD[3]).rect(4, base + 1, 52, 1, WOOD[1]);   // Brett
    s.set(5, base, WOOD[4]);
  }
  if (hop) {
    // das Buch kippt heraus: 2 px nach links, 4 px hoch, Seitenkante sichtbar, eigener Umriss
    s.rect(hop.x, hop.y, hop.w, hop.h, WALNUT[0]);
    s.part((p) => {
      spine(p, hop.x - 2, hop.y - 4, hop.w, hop.h, hop.ramp, 1);
      p.rect(hop.x, hop.y - 3, 2, hop.h - 2, 'cream3').rect(hop.x + 1, hop.y - 3, 1, hop.h - 2, 'cream1');
    }, hop.ramp[0]);
  }
  return s;
}

const KISSEN_POS = [[0, 5, 13, 7], [11, 6, 12, 6], [21, 5, 13, 7], [5, 1, 12, 6], [17, 0, 12, 6]];
const KISSEN_R = [PINK, BLUE, YELLOW, GREEN, LILAC];
function kissen(dys) {
  const s = new Sprite(68, 32);          // 34×12 + 4 px Platz zum Hüpfen
  KISSEN_POS.forEach((k, i) => {
    const r = KISSEN_R[i], x = k[0] * 2, y = 8 + k[1] * 2 - (dys ? dys[i] : 0), w = k[2] * 2, h = k[3] * 2;
    s.part((p) => {
      p.rrect(x + 1, y + 1, w - 2, h - 2, r[2], 3);
      p.shadeShape(r[2], r, { depth: 2, highlight: 1 });
      p.rect(x + 4, y + 2, w - 10, 1, r[4]).set(x + 3, y + 3, r[4]);
      const cx = x + (w >> 1), cy = y + (h >> 1);
      p.set(cx - 1, cy, r[1]).set(cx, cy, r[1]).set(cx - 1, cy + 1, r[3]).set(cx, cy + 1, r[3]);
      p.rect(x + 3, y + h - 3, w - 6, 1, r[1]);                               // Naht unten
    }, r[0]);
  });
  return s;
}
function kissenHopp(k) {
  const a = 0.12 + k * 0.24, hopp = 1.2 - a;
  return KISSEN_POS.map((_, i) => Math.round(Math.abs(Math.sin(a * 9 + i)) * 4 * hopp));
}

function sessel(mode) {
  const s = new Sprite(mode === 'klapp' ? 44 : 40, 40);
  const R = SESSEL;
  // Holzfüße
  for (const lx of [4, 32]) s.part((p) => p.rect(lx, 35, 4, 5, WALNUT[2]).rect(lx, 35, 1, 5, WALNUT[3]).rect(lx + 3, 35, 1, 5, WALNUT[1]), WALNUT);
  // Rückenlehne mit Knöpfen
  s.part((p) => {
    p.rrect(6, 0, 28, 24, R[2], 4);
    p.shadeShape(R[2], R, { depth: 2, highlight: 1 });
    p.rect(10, 1, 18, 1, R[4]);
    for (const [bx, by] of [[14, 8], [25, 8], [20, 14]]) p.set(bx, by, R[0]).set(bx + 1, by, R[1]).set(bx, by + 1, R[3]);
    p.rect(9, 20, 22, 1, R[1]);
  }, R[0]);
  // Sitz
  s.part((p) => {
    p.rrect(4, 22, 32, 14, R[2], 2);
    p.rect(6, 22, 28, 3, R[3]).rect(8, 22, 22, 1, R[4]);
    p.rect(5, 25, 30, 1, R[1]);
    p.rect(5, 33, 30, 2, R[1]);
  }, R[0]);
  // Armlehnen (gerollt, etwas dunkler)
  for (const [ax, right] of [[0, false], [32, true]]) {
    s.part((p) => {
      p.rrect(ax, 14, 8, 22, R[1], 2);
      p.rect(ax + 1, 15, 6, 3, R[2]).rect(ax + 2, 14, 4, 1, R[3]).set(ax + 2, 15, R[3]);
      p.rect(ax + 1, 18, 6, 1, R[0]);
      p.rect(right ? ax + 6 : ax + 1, 19, 1, 15, right ? R[0] : R[2]);
    }, R[0]);
  }
  if (mode === 'leer') return s;
  if (mode === 'klapp') {
    // offenes Buch auf der Lehne, ragt 2 px nach rechts
    s.part((p) => {
      p.rect(28, 9, 16, 3, RED[2]).rect(28, 11, 16, 1, RED[1]);
      p.rect(29, 8, 7, 3, 'cream3').rect(36, 8, 7, 3, 'cream3').rect(35, 8, 2, 3, 'cream1');
      p.set(31, 9, BLUE[2]).set(32, 9, BLUE[2]).set(38, 9, RED[2]).set(39, 9, RED[2]);
    }, RED[0]);
  } else {
    // zugeklapptes Buch liegt auf der Lehne
    s.part((p) => {
      p.rect(32, 10, 8, 4, RED[2]).rect(32, 10, 8, 1, RED[3]).rect(32, 13, 8, 1, 'cream2');
      p.set(34, 11, YELLOW[2]).set(35, 11, YELLOW[3]);
    }, RED[0]);
  }
  return s;
}

function teppich(glanz) {
  const s = hd(40, 3), T = TEPPICH;
  s.rrect(0, 0, 80, 6, T[1], 3);
  s.rrect(2, 1, 76, 4, T[2], 2);
  s.rect(8, 1, 64, 1, T[3]);
  s.rect(4, 4, 72, 1, T[1]);
  s.rect(6, 0, 68, 1, T[0]).rect(3, 1, 1, 1, T[0]).rect(76, 1, 1, 1, T[0]);
  s.rect(0, 2, 1, 2, T[0]).rect(79, 2, 1, 2, T[0]).rect(1, 4, 2, 1, T[0]).rect(77, 4, 2, 1, T[0]).rect(3, 5, 74, 1, T[0]);
  for (let i = 0; i < 6; i++) {
    const x = 9 + i * 12, w = glanz != null && (i + glanz) % 2;
    s.set(x, 2, w ? 'eyeHi' : YELLOW[3]).set(x - 1, 2, YELLOW[2]).set(x + 1, 2, YELLOW[2]).set(x, 3, YELLOW[1]);
    if (w) s.set(x, 1, YELLOW[4]);
  }
  return s;
}

// --- Puppenbühne
function igel(s, x, y) {
  s.part((p) => {
    p.ellipse(x + 6, y + 7, 6.5, 5, WALNUT[2]);
    p.shadeShape(WALNUT[2], WALNUT, { depth: 1, highlight: 1 });
    for (const [sx, sy] of [[2, 3], [5, 1], [8, 1], [11, 3], [3, 7], [7, 5]]) p.set(x + sx, y + sy, WALNUT[1]).set(x + sx + 1, y + sy - 1, WALNUT[1]);
    p.rect(x + 4, y + 12, 3, 2, WALNUT[1]).rect(x + 9, y + 12, 3, 2, WALNUT[1]);
  }, WALNUT[0]);
  s.part((p) => {
    p.ellipse(x + 14, y + 8, 4, 3.5, BIRCH[3]);
    p.rect(x + 17, y + 8, 2, 2, BIRCH[3]);
    p.shadeShape(BIRCH[3], [BIRCH[0], BIRCH[1], BIRCH[2], BIRCH[3], BIRCH[4]], { depth: 1, highlight: 1 });
    p.rect(x + 18, y + 8, 2, 2, 'ink');                                     // Nase
    p.eye(x + 13, y + 6, { w: 2, h: 2 });
    p.set(x + 12, y + 9, 'cheek').set(x + 13, y + 9, 'cheek');
  }, BIRCH[0]);
}
function hase(s, x, y) {
  s.part((p) => {
    p.rect(x + 2, y - 8, 3, 9, CREAM[2]).rect(x + 6, y - 8, 3, 9, CREAM[2]);    // Ohren
    p.set(x + 3, y - 6, PINK[3]).rect(x + 3, y - 5, 1, 4, PINK[3]).rect(x + 7, y - 6, 1, 5, PINK[3]);
    p.rrect(x, y, 11, 10, CREAM[2], 3);
    p.shadeShape(CREAM[2], CREAM, { depth: 1, highlight: 1 });
    p.eye(x + 2, y + 3, { w: 2, h: 2 }).eye(x + 6, y + 3, { w: 2, h: 2 });
    p.rect(x + 4, y + 6, 2, 1, PINK[2]);
    p.set(x + 1, y + 6, 'cheek').set(x + 8, y + 6, 'cheek');
  }, CREAM[0]);
}
function buehne(mode, d1 = 0, d2 = 0) {
  const s = hd(30, 32);
  // Unterbau aus Holz mit Klappe
  s.box(2, 40, 56, 24, WOOD, { r: 1 });
  s.rect(4, 42, 52, 1, WOOD[3]);
  s.box(24, 47, 12, 9, WALNUT).set(33, 51, GOLD[2]);
  // Bühnenraum
  s.rect(8, 10, 44, 30, '#6a5a90');
  s.rect(8, 10, 44, 3, '#4e3a86').rect(8, 10, 3, 30, '#4e3a86');
  s.dither(11, 13, 40, 2, '#4e3a86', { only: '#6a5a90' });
  if (mode === 'zu') {
    for (const cx of [8, 30]) {
      s.part((p) => {
        p.rect(cx, 10, 22, 30, RED[2]);
        for (let f = 0; f < 22; f += 6) p.rect(cx + f + 4, 10, 1, 30, RED[1]).rect(cx + f + 1, 10, 1, 30, RED[3]);
        p.rect(cx, 37, 22, 2, RED[1]);
      }, null);
    }
    s.rect(30, 10, 1, 30, RED[0]);
    s.rect(29, 10, 1, 30, RED[1]);
  } else {
    const bow = mode === 'verbeugen';
    igel(s, 13, 22 + (bow ? 4 : d1));
    hase(s, 35, 25 + (bow ? 4 : d2));
    // Vorhänge gerafft
    for (const cx of [8, 46]) {
      s.part((p) => {
        p.poly([[cx, 10], [cx + 6, 10], [cx + (cx < 30 ? 6 : 0), 22], [cx + 6, 40], [cx, 40]], RED[2]);
        p.rect(cx + 2, 10, 1, 30, RED[1]).rect(cx + (cx < 30 ? 1 : 4), 10, 1, 30, RED[3]);
        p.rect(cx, 22, 6, 2, GOLD[2]).rect(cx, 22, 6, 1, GOLD[3]);
      }, null);
    }
  }
  s.rect(8, 38, 44, 2, WALNUT[1]).rect(8, 38, 44, 1, WALNUT[2]);         // Spielleiste
  // Pfosten und Blende
  for (const px of [0, 52]) {
    s.part((p) => {
      p.rect(px, 8, 8, 34, RED[2]);
      p.rect(px, 8, 2, 34, RED[3]).rect(px + 6, 8, 2, 34, RED[1]);
      p.rect(px + 2, 12, 4, 1, GOLD[2]).rect(px + 2, 36, 4, 1, GOLD[2]);
    }, RED[0]);
  }
  s.part((p) => {
    p.rrect(0, 0, 60, 12, RED[2], 1);
    for (let i = 0; i < 7; i++) p.rect(4 + i * 8, 2, 4, 8, GOLD[2]).rect(4 + i * 8, 2, 1, 8, GOLD[3]).rect(7 + i * 8, 2, 1, 8, GOLD[1]);
    p.rect(1, 1, 58, 1, RED[3]).rect(1, 10, 58, 1, RED[1]);
    for (let i = 0; i < 8; i++) p.rect(1 + i * 8, 11, 2, 1, RED[1]);                // Zacken
    p.set(2, 1, RED[4]).set(3, 1, RED[4]);
  }, RED[0]);
  return s;
}

// --- Ausleihtheke (Blatt 28×20 logisch, Platte reicht 1 px links/rechts hinaus, oben 4 px Platz)
function theke(mode) {
  const s = new Sprite(56, 40);
  const ox = 2, oy = 8;   // logisches (0,0) liegt bei (2, 8)
  // Korpus
  s.box(ox, oy + 8, 52, 24, WOOD, { r: 0 });
  s.rect(ox + 1, oy + 10, 50, 1, WOOD[3]);
  for (const vx of [16, 34]) s.rect(ox + vx, oy + 13, 1, 16, WOOD[1]).rect(ox + vx + 1, oy + 13, 1, 16, WOOD[3]);
  s.rect(ox + 1, oy + 29, 50, 2, WOOD[1]);
  // Herz auf der Front (Bücherei-Zeichen)
  s.rect(ox + 23, oy + 17, 2, 2, PINK[2]).rect(ox + 27, oy + 17, 2, 2, PINK[2]).rect(ox + 22, oy + 18, 8, 2, PINK[2])
    .rect(ox + 23, oy + 20, 6, 1, PINK[2]).rect(ox + 24, oy + 21, 4, 1, PINK[2]).rect(ox + 25, oy + 22, 2, 1, PINK[1]).set(ox + 23, oy + 18, PINK[4]);
  // Platte
  s.part((p) => {
    p.rect(0, oy + 6, 56, 6, BIRCH[2]);
    p.rect(0, oy + 6, 56, 2, BIRCH[3]).rect(0, oy + 11, 56, 1, BIRCH[1]);
    p.set(1, oy + 6, BIRCH[4]).set(2, oy + 6, BIRCH[4]);
  }, WOOD[0]);
  // Zettel (mit Herzchen-Stempel)
  s.part((p) => {
    p.rect(ox + 22, oy + 2, 14, 4, 'cream3').rect(ox + 22, oy + 5, 14, 1, 'cream1');
    if (mode !== 'leer') {
      p.rect(ox + 26, oy + 2, 2, 1, RED[2]).rect(ox + 30, oy + 2, 2, 1, RED[2]).rect(ox + 26, oy + 3, 6, 1, RED[2]).rect(ox + 27, oy + 4, 4, 1, RED[2]);
    }
  }, CREAM[0]);
  // Stempel
  const dn = mode === 'stempel' ? 4 : 0;
  s.part((p) => {
    p.rect(ox + 8, oy - 6 + dn, 4, 6, WALNUT[2]).rect(ox + 8, oy - 6 + dn, 1, 6, WALNUT[3]);
    p.rrect(ox + 6, oy - 9 + dn, 8, 4, RED[2], 1);
    p.rect(ox + 7, oy - 9 + dn, 5, 1, RED[3]).set(ox + 7, oy - 8 + dn, RED[4]);
    p.rect(ox + 4, oy + dn, 12, 4, RAMPS.steel[1]).rect(ox + 4, oy + dn, 12, 1, RAMPS.steel[2]);
  }, 'ink');
  // Bücherstapel
  s.part((p) => {
    p.rect(ox + 40, oy + 2, 10, 4, BLUE[2]).rect(ox + 40, oy + 2, 10, 1, BLUE[3]).rect(ox + 48, oy + 3, 2, 3, 'cream3');
    p.rect(ox + 42, oy - 2, 8, 4, GREEN[2]).rect(ox + 42, oy - 2, 8, 1, GREEN[3]).rect(ox + 48, oy - 1, 2, 3, 'cream3');
    p.set(ox + 44, oy, YELLOW[2]).set(ox + 45, oy, YELLOW[3]);
  }, null);
  s.rect(ox + 40, oy + 1, 10, 1, BLUE[0]).rect(ox + 39, oy + 2, 1, 4, BLUE[0]).rect(ox + 50, oy + 2, 1, 4, BLUE[0]);
  s.rect(ox + 42, oy - 3, 8, 1, GREEN[0]).rect(ox + 41, oy - 2, 1, 3, GREEN[0]).rect(ox + 50, oy - 2, 1, 3, GREEN[0]).rect(ox + 42, oy + 1, 8, 1, GREEN[1]);
  return s;
}

function lampe(an) {
  const s = hd(10, 30);
  // Fuß und Stange aus Messing
  s.part((p) => {
    p.rrect(4, 55, 12, 5, GOLD[2], 2);
    p.rect(5, 55, 9, 1, GOLD[3]).set(6, 55, GOLD[4]).rect(5, 58, 10, 1, GOLD[1]);
    p.rect(8, 12, 4, 43, GOLD[2]).rect(8, 12, 1, 43, GOLD[3]).rect(11, 12, 1, 43, GOLD[1]);
    p.rect(7, 30, 6, 2, GOLD[1]).rect(7, 30, 6, 1, GOLD[3]);
  }, GOLD[0]);
  const R = an ? RAMPS.lamp : GREEN;
  s.part((p) => {
    p.poly([[3, 0], [17, 0], [20, 12], [0, 12]], R[2]);
    p.rect(3, 1, 13, 1, R[3]).rect(2, 2, 2, 9, R[3]).set(4, 1, R[4]).set(5, 1, R[4]);
    p.rect(1, 10, 18, 2, an ? R[3] : R[1]);
    if (!an) p.rect(16, 3, 2, 7, R[1]);
  }, R[0]);
  if (an) s.rect(4, 12, 12, 1, RAMPS.lamp[3]).rect(6, 13, 8, 1, RAMPS.lamp[2]);
  return s;
}

function tuer(mode) {
  const s = hd(14, 30);
  // Rahmen mit Rundbogen
  s.part((p) => {
    p.rect(0, 6, 28, 54, WALNUT[2]);
    p.ellipse(13.5, 7, 13.5, 7, WALNUT[2]);
    p.rect(0, 6, 2, 54, WALNUT[3]);
  }, WALNUT[0]);
  if (mode === 'offen') {
    s.rect(2, 6, 24, 40, RAMPS.sky[2]);
    s.ellipse(13.5, 7, 11.5, 5, RAMPS.sky[2]);
    s.rect(2, 6, 24, 2, RAMPS.sky[3]);
    s.rect(14, 16, 8, 2, 'cream3').rect(16, 14, 4, 2, 'cream3');               // Wölkchen
    s.rect(2, 46, 24, 14, RAMPS.grass[2]).rect(2, 46, 24, 1, RAMPS.grass[3]);
    s.set(10, 50, RAMPS.grass[1]).set(18, 53, RAMPS.grass[1]).set(14, 48, PINK[2]).set(22, 51, 'cream3');
    // Türflügel aufgeklappt (schmal, links)
    s.part((p) => {
      p.rect(2, 6, 6, 54, WALNUT[3]).rect(2, 4, 4, 2, WALNUT[3]);
      p.rect(2, 6, 1, 54, WALNUT[4]).rect(7, 6, 1, 54, WALNUT[2]);
      p.set(5, 34, GOLD[2]);
    }, null);
    return s;
  }
  s.part((p) => {
    p.rect(2, 6, 24, 54, WALNUT[3]);
    p.ellipse(13.5, 7, 11.5, 5, WALNUT[3]);
  }, null);
  s.rect(2, 6, 1, 54, WALNUT[4]).rect(25, 6, 1, 54, WALNUT[2]);
  for (const gx of [8, 18]) s.rect(gx, 18, 1, 40, WALNUT[2]).rect(gx + 1, 18, 1, 40, WALNUT[4]);
  // Bullauge
  const G = mode === 'nacht' ? ['#141838', '#232a5a', '#2b3566', '#323a74', '#4a5296'] : RAMPS.glass;
  s.part((p) => {
    p.circle(13.5, 11, 4, G[2]);
    p.rect(11, 9, 2, 1, G[4]).set(11, 10, G[4]).rect(14, 13, 3, 1, G[1]);
  }, GOLD[1]);
  // Klinke
  s.part((p) => p.rect(21, 34, 2, 2, GOLD[2]).set(21, 34, GOLD[4]), GOLD[0]);
  s.rect(2, 58, 24, 2, WALNUT[2]);
  return s;
}

function kiste(hop) {
  const s = hd(16, 12);
  const b = [[4, 2, 4, 8, RED], [8, 4 - (hop ? 4 : 0), 6, 6 + (hop ? 4 : 0), BLUE], [16, 2, 4, 8, YELLOW], [22, 4, 6, 6, GREEN]];
  for (const [x, y, w, h, r] of b) s.part((p) => spine(p, x, y, w, h + 2, r, 1), r[0]);
  s.box(0, 8, 32, 16, WOOD, { r: 1 });
  s.rect(1, 13, 30, 1, WOOD[1]).rect(1, 14, 30, 1, WOOD[3]);
  s.part((p) => {
    p.rect(10, 15, 12, 6, 'cream3').rect(10, 20, 12, 1, 'cream1');
    p.rect(13, 17, 2, 2, RED[2]).rect(17, 17, 2, 2, BLUE[2]);
  }, CREAM[0]);
  return s;
}

function bilderbuch(offen) {
  if (offen) {
    const s = new Sprite(24, 10);   // 12×5 logisch, 2 px links hinaus
    s.part((p) => {
      p.rect(0, 4, 24, 6, RED[2]).rect(0, 8, 24, 1, RED[1]);
      p.rect(1, 3, 10, 5, 'cream3').rect(13, 3, 10, 5, 'cream3').rect(11, 4, 2, 5, RED[1]);
      p.rect(1, 3, 10, 1, 'cream4').rect(13, 3, 10, 1, 'cream4');
      p.rect(3, 5, 3, 2, BLUE[2]).rect(16, 5, 2, 2, YELLOW[2]).rect(19, 6, 2, 1, GREEN[2]);
    }, RED[0]);
    return s;
  }
  const s = hd(8, 5);
  s.part((p) => {
    p.rrect(1, 3, 14, 7, RED[2], 1);
    p.rect(2, 3, 12, 1, RED[3]).set(2, 4, RED[4]);
    p.rect(2, 7, 13, 2, 'cream3').rect(2, 8, 13, 1, 'cream1');
    p.rect(1, 3, 2, 6, RED[1]);
    p.sparkle(9, 5, YELLOW[3], 1, YELLOW[2]);
  }, RED[0]);
  return s;
}

function wegweiser(offen) {
  const s = hd(12, 26);
  s.part((p) => p.rect(10, 16, 4, 36, WOOD[1]).rect(10, 16, 1, 36, WOOD[2]).rect(13, 16, 1, 36, WALNUT[1]), WOOD[0]);
  s.part((p) => {
    p.poly([[1, 1], [19, 1], [23, 9], [19, 17], [1, 17]], BIRCH[2]);
    p.rect(1, 1, 18, 1, BIRCH[3]).rect(1, 1, 1, 16, BIRCH[3]).rect(1, 16, 18, 1, BIRCH[1]);
    p.set(2, 2, BIRCH[4]);
  }, WOOD[0]);
  // Buch auf dem Schild
  s.part((p) => {
    p.rect(4, 4, 10, 8, RED[2]);
    p.rect(5, 4, 3, 6, 'cream3').rect(10, 4, 3, 6, 'cream3').rect(8, 4, 2, 7, RED[1]);
    p.set(6, 6, BLUE[2]).set(11, 6, GREEN[2]);
  }, RED[0]);
  // Pfeil
  s.rect(16, 6, 1, 1, 'inkSoft').rect(17, 7, 1, 1, 'inkSoft').rect(18, 8, 2, 2, 'inkSoft').rect(17, 10, 1, 1, 'inkSoft').rect(16, 11, 1, 1, 'inkSoft');
  s.rect(15, 6, 1, 1, 'inkSoft').rect(15, 11, 1, 1, 'inkSoft');
  if (offen) glint(s, 20, 3, YELLOW[3], 2);
  return s;
}

// ================================================================ Museum (30-museum.js)
// Gemälde-Motive 16×12 -> 32×24, (x, y) = linke obere Ecke der Leinwand
const MOTIVE = [
  // 0 Sonnenblumen in der Vase
  (s, x, y, f) => {
    const d = f % 2;
    s.rect(x, y, 32, 24, 'cream2').rect(x, y + 20, 32, 4, BIRCH[3]).rect(x, y + 20, 32, 1, BIRCH[2]);
    s.part((p) => { p.rrect(x + 12, y + 12, 8, 9, BLUE[2], 2); p.rect(x + 13, y + 13, 2, 4, BLUE[3]).rect(x + 18, y + 14, 1, 5, BLUE[1]); }, BLUE[0]);
    s.rect(x + 15, y + 6, 1, 7, GREEN[1]).rect(x + 18, y + 7, 1, 6, GREEN[1]).set(x + 16, y + 9, GREEN[2]).set(x + 17, y + 10, GREEN[2]);
    for (const [cx, cy] of [[x + 11, y + 5 + d * 2], [x + 21, y + 6 - d * 2], [x + 16, y + 2]]) {
      s.circle(cx, cy, 3, cy === y + 2 ? ORANGE[2] : YELLOW[2]);
      s.set(cx - 1, cy - 2, YELLOW[4]);
      s.rect(cx - 1, cy - 1, 2, 2, WALNUT[2]);
    }
  },
  // 1 Meer mit Segelboot
  (s, x, y, f) => {
    const d = f % 2;
    s.rect(x, y, 32, 14, RAMPS.sky[2]).rect(x, y + 14, 32, 10, WATER[2]).rect(x, y + 14, 32, 1, WATER[3]).rect(x, y + 20, 32, 4, WATER[1]);
    s.circle(x + 4, y + 4, 2.5, YELLOW[2]);
    s.rect(x + 10, y + 12 + d * 2, 12, 3, WALNUT[2]).rect(x + 11, y + 15 + d * 2, 10, 1, WALNUT[1]);
    s.rect(x + 16, y + 2 + d * 2, 1, 10, WALNUT[1]);
    s.poly([[x + 17, y + 3 + d * 2], [x + 24, y + 11 + d * 2], [x + 17, y + 11 + d * 2]], 'cream3');
    s.rect(x + 17, y + 10 + d * 2, 7, 1, 'cream1');
    s.rect(x + 4 + d * 2, y + 18, 3, 1, 'cream3').rect(x + 24 - d * 2, y + 20, 3, 1, 'cream3');
  },
  // 2 Sternennacht über dem Dorf
  (s, x, y, f) => {
    const d = f % 4, k = f % 2;
    s.rect(x, y, 32, 24, '#323a74');
    s.rect(x + 2 + d * 2, y + 6, 12, 2, '#6a6fb6').rect(x + 4 + d * 2, y + 5, 6, 1, '#4a5296');
    s.rect(x + 10 - d * 2, y + 10, 14, 2, '#6a6fb6').rect(x + 14 - d * 2, y + 12, 6, 1, '#4a5296');
    s.circle(x + 26, y + 5, 3, 'fire4').set(x + 25, y + 3, 'eyeHi');
    for (const [sx, sy, a] of [[6, 2, k], [18, 4, 1 - k], [14, 15, 0]]) s.sparkle(x + sx, y + sy, a ? 'fire4' : 'eyeHi', 1, a ? 'lamp1' : 'fire4');
    s.rect(x, y + 18, 32, 6, '#232a5a');
    s.rect(x + 8, y + 16, 6, 2, '#232a5a').rect(x + 18, y + 15, 7, 3, '#232a5a');
    s.rect(x + 10, y + 19, 2, 2, YELLOW[2]).rect(x + 20, y + 19, 2, 2, YELLOW[2]);
    s.rect(x + 4, y + 9, 3, 15, GREEN[0]).rect(x + 3, y + 13, 5, 11, GREEN[0]).set(x + 5, y + 8, GREEN[0]);
  },
  // 3 Bildnis einer Katze
  (s, x, y, f) => {
    const zu = f % 2;
    s.rect(x, y, 32, 24, PINK[4]);
    s.part((p) => {
      p.rect(x + 10, y + 18, 12, 6, ORANGE[2]);
      p.rrect(x + 8, y + 5, 16, 13, ORANGE[2], 3);
      p.poly([[x + 8, y + 1], [x + 13, y + 6], [x + 8, y + 7]], ORANGE[2]).poly([[x + 24, y + 1], [x + 19, y + 6], [x + 24, y + 7]], ORANGE[2]);
      p.shadeShape(ORANGE[2], ORANGE, { depth: 1, highlight: 1 });
      p.set(x + 9, y + 4, PINK[2]).set(x + 22, y + 4, PINK[2]);
      if (zu) p.rect(x + 11, y + 10, 3, 1, 'ink').rect(x + 18, y + 10, 3, 1, 'ink');
      else p.eye(x + 12, y + 9, { w: 2, h: 2 }).eye(x + 18, y + 9, { w: 2, h: 2 });
      p.rect(x + 15, y + 12, 2, 1, PINK[1]);
      p.set(x + 10, y + 13, 'cheek').set(x + 21, y + 13, 'cheek');
      p.rect(x + 25, y + 15 - zu * 2, 2, 7, ORANGE[2]);
    }, ORANGE[0]);
  },
  // 4 Berge, Sonne, Wolke
  (s, x, y, f) => {
    const sv = f > 0 ? 2 : 0, w = f > 0 ? (f - 1) * 2 : 0;
    s.rect(x, y, 32, 24, RAMPS.sky[2]);
    s.circle(x + 23, y + 8 - sv, 3, YELLOW[2]);
    s.poly([[x + 1, y + 24], [x + 8, y + 6], [x + 16, y + 24]], RAMPS.steel[2]);
    s.poly([[x + 6, y + 11], [x + 8, y + 6], [x + 10, y + 11]], 'cream3');
    s.poly([[x + 12, y + 24], [x + 22, y + 12], [x + 32, y + 24]], STONE[2]);
    s.poly([[x + 20, y + 15], [x + 22, y + 12], [x + 24, y + 15]], 'cream3');
    s.rect(x, y + 20, 32, 4, RAMPS.grass[2]).rect(x, y + 20, 32, 1, RAMPS.grass[3]);
    s.rect(x + 2 + w, y + 2, 8, 2, 'cream3').rect(x + 4 + w, y + 1, 4, 1, 'cream3');
  },
  // 5 Obstschale
  (s, x, y, f) => {
    const h = [0, 2, 4, 2][f % 4];
    s.rect(x, y, 32, 24, GREEN[4]).rect(x, y + 20, 32, 4, BIRCH[3]).rect(x, y + 20, 32, 1, BIRCH[2]);
    s.part((p) => {
      p.circle(x + 15, y + 11, 3, ORANGE[2]).circle(x + 21, y + 10, 2.5, YELLOW[2]);
      p.set(x + 14, y + 9, ORANGE[4]).set(x + 20, y + 9, YELLOW[4]);
      p.rect(x + 18, y + 13, 2, 2, LILAC[2]).rect(x + 22, y + 13, 2, 2, LILAC[2]);
    }, null);
    s.part((p) => { p.circle(x + 10, y + 10 - h, 3, RED[2]); p.set(x + 9, y + 8 - h, RED[4]); p.rect(x + 10, y + 6 - h, 1, 2, GREEN[1]); }, null);
    s.part((p) => { p.rect(x + 6, y + 14, 20, 4, BLUE[2]).rect(x + 8, y + 18, 16, 2, BLUE[1]).rect(x + 6, y + 14, 20, 1, BLUE[3]); }, BLUE[0]);
  },
];
const MOTIV_FRAMES = [2, 2, 4, 2, 5, 4];
const MOTIV_MS = [333, 500, 500, 500, 500, 100];

function gemaelde(v, f, bewegt) {
  const s = hd(22, 18);
  s.box(0, 0, 44, 36, GOLD, { r: 1 });
  s.rect(1, 1, 42, 1, GOLD[3]).rect(1, 1, 1, 34, GOLD[3]);
  s.rect(4, 4, 36, 28, GOLD[1]);           // innere Kante (Schatten)
  s.rect(5, 5, 34, 26, GOLD[0]);
  for (const [cx, cy] of [[2, 2], [41, 2], [2, 33], [41, 33]]) s.set(cx, cy, GOLD[4]);
  s.rect(20, 1, 4, 1, GOLD[4]);
  MOTIVE[v](s, 6, 6, bewegt ? f : 0);
  return s;
}

function muschel(k) {
  const s = hd(20, 18);
  // Sockel
  s.box(8, 20, 24, 16, STONE, { r: 0 });
  s.rect(9, 22, 22, 1, STONE[3]);
  s.part((p) => { p.rect(6, 18, 28, 4, STONE[1]); p.rect(6, 18, 28, 1, STONE[3]).set(7, 18, STONE[4]); }, STONE[0]);
  // Muschel (Schneckenhaus-Form, Spitze nach rechts oben)
  // Windungen (hinten, klein -> groß), dann der Bauch mit Öffnung links
  for (const [wx, wy, wr] of [[28, 3, 2], [25.5, 6, 3], [22, 9.5, 4]]) {
    s.part((p) => {
      p.circle(wx, wy, wr, SHELL[3]);
      p.shadeShape(SHELL[3], SHELL, { depth: 1, highlight: 1 });
    }, SHELL[1]);
  }
  s.part((p) => {
    p.ellipse(19, 13.5, 10, 4.5, SHELL[3]);
    p.shadeShape(SHELL[3], SHELL, { depth: 2, highlight: 1 });
    for (const rx of [17, 21, 25]) p.line(rx, 10, rx + 1, 17, SHELL[2]);
    p.set(15, 10, SHELL[4]).set(16, 10, 'eyeHi').set(14, 11, SHELL[4]);
  }, SHELL[0]);
  s.part((p) => {
    p.ellipse(11, 14, 3.5, 4, SHELL[4]);
    p.ellipse(11.5, 14.5, 2, 2.5, SHELL[2]).set(12, 15, SHELL[1]).set(11, 16, SHELL[1]);
  }, SHELL[0]);
  if (k != null) {
    const W = WATER;
    s.rect(8 + k * 2, 8, 4, 1, W[2]).set(7 + k * 2, 9, W[2]).set(12 + k * 2, 7, W[3]);
    s.rect(4, 3 + k * 2, 3, 1, W[2]).set(3, 4 + k * 2, W[2]).set(7, 2 + k * 2, W[3]);
  }
  return s;
}

function kristall(p, x, top, w, bottom, R, hell) {
  // sechseckiges Prisma mit Spitze: linke Fläche hell, Mitte Grund, rechte Fläche dunkel
  const mid = x + (w >> 1), tip = top;
  p.poly([[x, top + 5], [mid, tip], [x + w, top + 5], [x + w, bottom], [x, bottom]], R[2]);
  for (let yy = top; yy <= bottom; yy++) for (let xx = x; xx < x + w; xx++) {
    if (p.get(xx, yy) !== R[2]) continue;
    if (xx < x + Math.max(1, w / 3)) p.set(xx, yy, hell ? R[4] : R[3]);
    else if (xx >= x + w - Math.max(1, w / 3)) p.set(xx, yy, R[1]);
  }
  p.set(mid, tip + 1, R[4]);
}
function kristalle(g, hell) {
  const s = hd(18, 22);
  s.box(2, 32, 32, 12, STONE, { r: 1 });
  s.rect(4, 34, 28, 1, STONE[3]).set(6, 38, STONE[1]).set(24, 40, STONE[1]).set(14, 41, STONE[1]);
  s.part((p) => kristall(p, 6, 12, 6, 33, LILAC, hell), LILAC[0]);
  s.part((p) => kristall(p, 24, 14, 6, 33, PINK, hell), PINK[0]);
  s.part((p) => kristall(p, 14, 2, 8, 33, TEAL, hell), TEAL[0]);
  if (g != null) {
    const [gx, gy] = [[9, 15], [18, 5], [27, 17]][g];
    glint(s, gx, gy, 'eyeHi', 1);
  }
  return s;
}

// --- Dino (Blatt 68×44 logisch: 4 px links für den Schwanz)
const DX = 8;   // HD-Versatz der logischen 0
function dino(sway = 0, wag = 0) {
  const s = new Sprite(136, 88);
  // Sockel
  s.box(DX + 12, 80, 104, 8, STONE, { r: 1 });
  s.rect(DX + 13, 81, 102, 1, STONE[3]).rect(DX + 13, 82, 102, 1, STONE[2]);
  const B = BONE;
  const neck = [], tail = [];
  for (let i = 0; i <= 7; i++) neck.push([DX + (48 + i + (sway * i) / 7) * 2 + 2, (15 - i * 1.5) * 2 + 2]);
  for (let i = 0; i <= 6; i++) tail.push([DX + (10 - i * 2) * 2 + 2, (18 + i + (wag * i) / 6) * 2 + 2]);
  const hx = DX + (49 + sway) * 2, hy = 2;
  s.part((p) => {
    // Beine mit Gelenken und Füßen
    for (const bx of [17, 23, 39, 45]) {
      const x = DX + bx * 2;
      p.rect(x, 46, 4, 30, B[2]);
      p.circle(x + 1.5, 60, 2.5, B[2]);
      p.rrect(x - 1, 74, 8, 5, B[2], 1);
    }
    // Wirbelsäule
    p.thickLine(DX + 22, 37, DX + 98, 35, 2.5, B[2]);
    p.thickLine(DX + 22, 37, DX + 36, 39, 2.5, B[2]);
    // Schwanz und Hals als Wirbelkette: dünne Verbindung, runde Wirbel (ergibt Kerben im Umriss)
    for (let i = 0; i < tail.length - 1; i++) p.thickLine(tail[i][0], tail[i][1], tail[i + 1][0], tail[i + 1][1], 1.5 - i * 0.12, B[2]);
    for (let i = 1; i < tail.length; i++) p.circle(tail[i][0], tail[i][1], 2.6 - i * 0.22, B[2]);
    for (let i = 0; i < neck.length - 1; i++) p.thickLine(neck[i][0], neck[i][1], neck[i + 1][0], neck[i + 1][1], 1.6, B[2]);
    for (let i = 0; i < neck.length; i++) p.circle(neck[i][0], neck[i][1], 2.6, B[2]);
    p.thickLine(DX + 96, 35, neck[0][0], neck[0][1], 2.4, B[2]);
    // Wirbel-Höcker auf dem Rücken
    for (let i = 0; i < 9; i++) p.circle(DX + 27 + i * 8, i > 1 && i < 7 ? 33 : 35, 1.6, B[2]);
    // Becken und Schulter
    p.rrect(DX + 26, 38, 26, 14, B[2], 4);
    p.rrect(DX + 70, 38, 26, 14, B[2], 4);
    // Rippen
    for (let i = 0; i < 4; i++) p.rect(DX + 55 + i * 4, 38, 2, i === 0 || i === 3 ? 12 : 15, B[2]);
    // Kopf
    p.rrect(hx, hy, 24, 14, B[2], 4);
    p.rect(hx + 16, hy + 6, 8, 7, B[2]);
  }, B[0]);
  // Innenzeichnung: Wirbel-Fugen, Licht, Schatten
  for (let i = 0; i < 9; i++) s.set(DX + 27 + i * 8, i > 1 && i < 7 ? 33 : 35, B[1]).set(DX + 27 + i * 8, i > 1 && i < 7 ? 34 : 36, B[1]);
  for (let i = 1; i < tail.length; i++) s.set(Math.round(tail[i][0]) + 1, Math.round(tail[i][1]), B[1]);
  for (let i = 1; i < neck.length; i++) s.set(Math.round(neck[i][0]) - 1, Math.round(neck[i][1]), B[1]);
  for (const bx of [17, 23, 39, 45]) {
    const x = DX + bx * 2;
    s.rect(x, 47, 1, 28, B[3]).rect(x + 3, 47, 1, 28, B[1]).set(x + 1, 60, B[1]).set(x + 2, 60, B[1]);
  }
  for (const px of [26, 70]) {
    const x = DX + px;
    s.rect(x + 3, 39, 20, 1, B[3]).rect(x + 2, 50, 22, 1, B[1]).rect(x + 25, 41, 1, 9, B[1]);
    s.rect(x + 11, 44, 4, 2, B[1]);
  }
  for (let i = 0; i < 4; i++) s.set(DX + 55 + i * 4, 39, B[3]).rect(DX + 56 + i * 4, 40, 1, i === 0 || i === 3 ? 9 : 12, B[1]);
  // Gesicht: großes Auge mit Glanz, Lächeln, rosiges Bäckchen
  s.rect(hx + 3, hy + 1, 16, 1, B[3]).set(hx + 4, hy + 1, B[4]).set(hx + 5, hy + 1, B[4]);
  s.rect(hx + 1, hy + 12, 20, 1, B[1]);
  s.rect(hx + 6, hy + 4, 4, 5, 'ink').set(hx + 6, hy + 4, 'eyeHi').set(hx + 7, hy + 4, 'eyeHi').set(hx + 6, hy + 5, 'eyeHi');
  s.set(hx + 20, hy + 4, B[0]).set(hx + 21, hy + 4, B[0]);
  s.set(hx + 12, hy + 8, 'inkSoft').rect(hx + 13, hy + 9, 1, 1, 'inkSoft').rect(hx + 14, hy + 10, 4, 1, 'inkSoft').set(hx + 18, hy + 9, 'inkSoft').set(hx + 19, hy + 8, 'inkSoft');
  s.rect(hx + 4, hy + 9, 4, 2, 'cheek');
  return s;
}
const DINO_WACKELN = [[2, 2], [-1, -2], [-2, 1], [1, -1]];

// --- Globus
const KUGEL_LAND = [
  '......##..............##', '.....####......###...###', '....######....#####..###', '.....#####....######..##',
  '......###......#####....', '#......##.......###.....', '##......#........#....##', '###.............###..###',
  '.##..##.........####..##', '.....###..........##....', '......##................', '........................',
].map((r) => r.split('').map((ch) => ch === '#'));
function globus(off) {
  const s = hd(16, 22);
  // Fuß, Stange
  s.part((p) => {
    p.rrect(8, 39, 16, 5, WALNUT[2], 2);
    p.rect(9, 39, 14, 1, WALNUT[3]).rect(9, 42, 14, 1, WALNUT[1]);
    p.rect(10, 37, 12, 2, WOOD[2]).rect(10, 37, 12, 1, WOOD[3]);
  }, WALNUT[0]);
  s.part((p) => p.rect(14, 27, 4, 10, GOLD[2]).rect(14, 27, 1, 10, GOLD[3]).rect(17, 27, 1, 10, GOLD[1]), GOLD[0]);
  // Kugel mit Kugelprojektion der Landkarte (Textur 24×12 logisch, 1 Schritt = 1 logischer px)
  const cx = 13.5, cy = 15.5, rad = 12;
  s.part((p) => {
    for (let y = 3; y <= 28; y++) for (let x = 1; x <= 26; x++) {
      const dx = (x - cx) / (rad + 0.25), dy = (y - cy) / (rad + 0.25);
      const d2 = dx * dx + dy * dy;
      if (d2 > 1) continue;
      const rr = Math.sqrt(1 - dy * dy);
      const lon = Math.asin(Math.max(-1, Math.min(1, dx / rr)));         // -π/2 … π/2
      const u = Math.floor(((lon / Math.PI) * 24 + 12 + off * 2 + 480) / 2) % 24;
      const v = Math.min(11, Math.max(0, Math.floor((y - 3) / 2.1)));
      const land = KUGEL_LAND[v][u];
      const dz = Math.sqrt(Math.max(0, 1 - d2));
      const l = (-0.55 * dx - 0.65 * dy + 0.75 * dz) / 1.15;
      const R = land ? GREEN : WATER;
      p.set(x, y, l > 0.72 ? R[3] : l > 0.22 ? R[2] : R[1]);
    }
    p.set(7, 7, 'eyeHi').set(8, 7, WATER[4]).set(7, 8, WATER[4]).set(6, 9, WATER[3]);
  }, WATER[0]);
  // Meridianbogen aus Messing rechts, Kappe oben
  s.part((p) => {
    for (let a = -1.75; a <= 1.75; a += 0.02) p.set(Math.round(cx + Math.cos(a) * 15), Math.round(cy + Math.sin(a) * 15), GOLD[2]);
    for (let a = -1.75; a <= 1.75; a += 0.02) p.set(Math.round(cx + Math.cos(a) * 14), Math.round(cy + Math.sin(a) * 14), a < 0 ? GOLD[3] : GOLD[1]);
    p.rect(12, 0, 4, 3, GOLD[1]).set(12, 0, GOLD[3]);
  }, GOLD[0]);
  return s;
}

// --- Ausgrabungskiste (Blatt 30×10 logisch: Pinsel ragt 2 px hoch)
const FUNDE = ['fossil', 'schnecke', 'blatt', 'kristall'];
function ausgrabung(f, neu) {
  const s = new Sprite(60, 20), oy = 4;
  s.box(0, oy + 4, 60, 12, WOOD, { r: 1 });
  s.rect(2, oy + 6, 56, 8, RAMPS.sand[2]).rect(2, oy + 6, 56, 1, RAMPS.sand[3]).rect(2, oy + 6, 2, 8, RAMPS.sand[1]);
  for (const [dx, dy] of [[8, 10], [40, 8], [52, 12], [30, 11]]) s.set(dx, oy + dy, RAMPS.sand[1]).set(dx + 1, oy + dy, RAMPS.sand[3]);
  const fx = 22, fy = oy + (neu ? 4 : 6);
  s.part((p) => {
    if (f === 0) {          // Ammonit
      p.ellipse(fx + 6, fy + 3, 5.5, 3.5, STONE[2]);
      p.shadeShape(STONE[2], STONE, { depth: 1, highlight: 1 });
      for (const [sx, sy] of [[6, 3], [7, 3], [7, 2], [6, 1], [5, 1], [4, 2], [4, 3], [4, 4], [5, 5], [7, 5], [9, 4], [10, 2]]) p.set(fx + sx, fy + sy, STONE[1]);
      p.set(fx + 3, fy + 1, STONE[4]);
    } else if (f === 1) {   // Schnecke
      p.circle(fx + 6, fy + 3, 3.5, ORANGE[3]);
      p.shadeShape(ORANGE[3], ORANGE, { depth: 1, highlight: 1 });
      p.set(fx + 6, fy + 3, ORANGE[1]).set(fx + 7, fy + 2, ORANGE[1]).set(fx + 5, fy + 2, ORANGE[1]);
      p.rect(fx + 9, fy + 5, 3, 1, BIRCH[3]).set(fx + 11, fy + 3, BIRCH[3]).set(fx + 11, fy + 4, BIRCH[3]);
    } else if (f === 2) {   // Blatt
      p.poly([[fx, fy + 4], [fx + 6, fy], [fx + 12, fy + 3], [fx + 6, fy + 6]], GREEN[3]);
      p.line(fx + 1, fy + 4, fx + 11, fy + 3, GREEN[1]);
      p.set(fx + 5, fy + 1, GREEN[4]);
    } else {                // Kristall
      kristall(p, fx + 4, fy - 2, 4, fy + 5, TEAL, false);
      kristall(p, fx + 1, fy + 1, 3, fy + 5, LILAC, false);
      kristall(p, fx + 8, fy + 1, 3, fy + 5, PINK, false);
    }
  }, f === 0 ? STONE[0] : f === 1 ? ORANGE[0] : f === 2 ? GREEN[0] : TEAL[0]);
  // Sand vor dem Fund (eingegraben)
  if (!neu) s.rect(fx - 1, oy + 12, 15, 2, RAMPS.sand[2]).rect(fx + 2, oy + 12, 3, 1, RAMPS.sand[3]);
  if (neu) { glint(s, fx - 3, fy, 'fire4', 1); glint(s, fx + 15, fy + 1, 'fire4', 1); }
  // Pinsel
  s.part((p) => {
    p.rect(48, 0, 2, 9, WOOD[1]).rect(48, 0, 1, 9, WOOD[3]);
    p.rect(46, 8, 6, 2, RED[2]).rect(46, 8, 6, 1, RED[3]);
  }, WALNUT[0]);
  return s;
}

// --- Planeten-Mobile (Decke)
const PL_X = [4, 11, 18, 25], PL_L = [5, 8, 4, 7];
function planeten(phase, amp) {
  const s = hd(30, 14);
  s.part((p) => {
    p.rect(26, 0, 8, 2, GOLD[1]).rect(28, 2, 4, 2, GOLD[1]);
    p.rect(2, 4, 56, 2, GOLD[2]).rect(2, 4, 56, 1, GOLD[3]);
  }, GOLD[0]);
  for (let i = 0; i < 4; i++) {
    const off = Math.round(Math.sin(phase + i * 1.7) * amp * 2);
    const ax = PL_X[i] * 2 + 2, cx = PL_X[i] * 2 + 2 + off, cy = Math.min(24, (3 + PL_L[i]) * 2 + 3);
    s.line(ax, 7, cx, cy - 3, RAMPS.steel[3]);
    if (i === 0) {
      s.part((p) => { p.circle(cx, cy + 1, 3.5, YELLOW[2]); p.shadeShape(YELLOW[2], YELLOW, { depth: 1, highlight: 1 }); p.set(cx - 2, cy - 1, YELLOW[4]); }, YELLOW[0]);
    } else if (i === 1) {
      s.part((p) => {
        p.circle(cx, cy, 2.6, ORANGE[2]); p.shadeShape(ORANGE[2], ORANGE, { depth: 1, highlight: 1 }); p.set(cx - 1, cy - 2, ORANGE[4]);
        p.rect(cx - 5, cy, 11, 1, RAMPS.sand[3]).rect(cx - 4, cy + 1, 9, 1, RAMPS.sand[1]);
      }, ORANGE[0]);
    } else if (i === 2) {
      s.part((p) => { p.circle(cx, cy, 3, BLUE[2]); p.shadeShape(BLUE[2], BLUE, { depth: 1, highlight: 1 }); p.rect(cx, cy - 1, 2, 2, GREEN[2]).set(cx - 2, cy + 1, GREEN[2]); }, BLUE[0]);
    } else {
      s.part((p) => { p.circle(cx, cy, 2, RED[2]); p.set(cx - 1, cy - 1, RED[4]).set(cx + 1, cy + 1, RED[1]); }, RED[0]);
    }
  }
  return s;
}

function bank() {
  const s = hd(26, 10);
  for (const lx of [4, 24, 44]) s.part((p) => p.rect(lx, 12, 4, 8, WALNUT[2]).rect(lx, 12, 1, 8, WALNUT[3]).rect(lx + 3, 12, 1, 8, WALNUT[1]), WALNUT[0]);
  s.part((p) => p.rect(2, 11, 48, 3, WALNUT[2]).rect(2, 11, 48, 1, WALNUT[3]), WALNUT[0]);
  const P = POLSTER;
  s.part((p) => {
    p.rrect(0, 3, 52, 9, P[2], 3);
    p.rect(3, 3, 46, 2, P[3]).rect(5, 3, 30, 1, P[4]);
    p.rect(1, 10, 50, 1, P[1]);
    for (const tx of [14, 26, 38]) p.set(tx, 7, P[0]).set(tx + 1, 7, P[1]).set(tx, 8, P[3]);
  }, P[0]);
  return s;
}

// ================================================================ Bilder-Szenen (00-pack.js BILDER), 24×16 -> 48×32
const SKY = '#b4e3ff', NIGHT2 = '#2b3566', WALL = '#f6ead8', AUTUMN = '#f7e6c6', SNOWSKY = '#8fd3ff';
const G = RAMPS.grass;
function hills(s, y, base = G[2]) { s.rect(0, y, 48, 32 - y, base).rect(0, y, 48, 1, G[3]); }
function cloud(s, x, y, w = 10) { s.rect(x, y + 2, w, 3, 'cream3').rect(x + 2, y, w - 5, 2, 'cream3').rect(x + 1, y + 4, w - 2, 1, 'cream1'); }
function sun(s, x, y, r = 4) { s.circle(x, y, r, YELLOW[2]); s.circle(x - 1, y - 1, r - 2, YELLOW[3]); s.set(x - 2, y - 2, YELLOW[4]); }
const BILDER = [
  // 0 Sonne über Hügeln mit Blumen (Strahlen wechseln)
  { n: 2, ms: 500, draw(s, k) {
    s.rect(0, 0, 48, 32, SKY);
    s.ellipse(10, 22, 12, 5, G[3]); s.ellipse(10, 23, 11, 4, G[2]);
    hills(s, 22);
    sun(s, 37, 9, 5);
    const rays = k ? [[37, 1], [37, 17], [29, 9], [45, 9]] : [[31, 3], [43, 3], [31, 15], [43, 15]];
    for (const [rx, ry] of rays) s.rect(rx - 1, ry - 1, 2, 2, YELLOW[2]);
    for (const [fx, fy, c] of [[8, 25, PINK], [16, 27, RED], [24, 25, LILAC], [38, 27, CREAM]]) s.rect(fx, fy, 2, 2, c[2]).set(fx, fy, c[3]).set(fx + 1, fy + 2, G[1]);
  } },
  // 1 Segelboot auf Wellen
  { n: 6, ms: 500, draw(s, k) {
    const b = k % 2 ? 1 : 0, w = k;
    s.rect(0, 0, 48, 20, SKY);
    s.rect(0, 20, 48, 12, WATER[2]).rect(0, 28, 48, 4, WATER[1]);
    for (let i = 0; i < 4; i++) s.rect(((i * 12 + w * 2) % 44), 22, 4, 1, WATER[4]).set(((i * 12 + w * 2) % 44) + 4, 23, WATER[3]);
    sun(s, 7, 7, 3);
    s.part((p) => {
      p.poly([[12, 18 + b], [34, 18 + b], [31, 23 + b], [15, 23 + b]], WALNUT[2]);
      p.rect(14, 19 + b, 19, 1, WALNUT[3]).rect(16, 22 + b, 14, 1, WALNUT[1]);
    }, WALNUT[0]);
    s.rect(22, 4 + b, 2, 14, WALNUT[1]);
    s.part((p) => { p.poly([[24, 5 + b], [33, 16 + b], [24, 16 + b]], 'cream3'); p.rect(25, 15 + b, 7, 1, 'cream1'); }, CREAM[0]);
    s.part((p) => { p.poly([[21, 9 + b], [21, 16 + b], [15, 16 + b]], RED[2]); }, RED[0]);
    s.rect(22, 2 + b, 3, 2, RED[2]);
  } },
  // 2 Fisch unter Wasser mit Bläschen
  { n: 6, ms: 250, draw(s, k) {
    const sw = Math.floor(k / 2) % 2 ? 2 : 0, by = k * 2;
    s.rect(0, 0, 48, 32, WATER[2]).rect(0, 0, 48, 2, WATER[3]);
    s.rect(0, 28, 48, 4, RAMPS.sand[2]).rect(0, 28, 48, 1, RAMPS.sand[3]);
    s.rect(4, 16, 2, 12, G[1]).rect(6, 20, 2, 8, G[2]).rect(42, 18, 2, 10, G[1]).set(5, 15, G[2]).set(43, 17, G[2]);
    s.part((p) => {
      p.ellipse(24, 15 + sw, 8, 4.5, ORANGE[2]);
      p.poly([[31, 15 + sw], [37, 10 + sw], [37, 21 + sw]], ORANGE[1]);
      p.shadeShape(ORANGE[2], ORANGE, { depth: 1, highlight: 1 });
      p.rect(25, 11 + sw, 2, 9, 'cream3');
      p.eye(19, 13 + sw, { w: 2, h: 2 });
      p.poly([[22, 10 + sw], [27, 7 + sw], [28, 11 + sw]], ORANGE[1]);
    }, ORANGE[0]);
    for (const [bx, b0] of [[12, 13], [10, 19]]) { const yy = b0 - (by % 12); if (yy > 1) s.circle(bx, yy, 1, WATER[4]); }
  } },
  // 3 Regenbogen mit Wolken
  { n: 1, ms: 1000, draw(s) {
    s.rect(0, 0, 48, 32, SKY);
    const RB = [RED, ORANGE, YELLOW, GREEN, BLUE, LILAC];
    for (let k = 0; k < 6; k++) {
      for (let a = 0; a <= Math.PI; a += 0.01) {
        for (let t = 0; t < 2; t++) {
          const r = 20 - k * 2 - t;
          s.set(Math.round(24 + Math.cos(a) * r), Math.round(28 - Math.sin(a) * r * 1.05), RB[k][2]);
        }
      }
    }
    s.rect(0, 28, 48, 4, G[2]).rect(0, 28, 48, 1, G[3]);
    cloud(s, 0, 22, 12); cloud(s, 36, 22, 12);
  } },
  // 4 Rakete im Sternenhimmel
  { n: 2, ms: 400, draw(s, k) {
    const b = k ? 2 : 0;
    s.rect(0, 0, 48, 32, NIGHT2);
    for (const [sx, sy, a] of [[6, 6, k], [38, 4, 1 - k], [12, 22, 0], [40, 24, 1], [4, 16, 0]]) s.sparkle(sx, sy, a ? 'fire4' : 'eyeHi', a ? 1 : 0, 'lamp1');
    s.part((p) => {
      p.rrect(20, 7 - b, 9, 16, 'cream2', 2);
      p.rect(21, 8 - b, 2, 14, 'cream3').rect(27, 8 - b, 1, 14, 'cream1');
      p.poly([[24.5, 1 - b], [29, 8 - b], [20, 8 - b]], RED[2]);
      p.circle(24.5, 13 - b, 2, BLUE[2]); p.set(24, 12 - b, BLUE[4]);
      p.poly([[20, 17 - b], [16, 24 - b], [20, 23 - b]], RED[2]).poly([[29, 17 - b], [33, 24 - b], [29, 23 - b]], RED[2]);
    }, RED[0]);
    s.rect(22, 24 - b, 5, 2 + b, ORANGE[2]).rect(23, 26 - b, 3, 2 + b, YELLOW[2]).set(24, 28, YELLOW[3]);
  } },
  // 5 Mond, Sterne, Häuschen mit Licht
  { n: 2, ms: 1000, draw(s, k) {
    s.rect(0, 0, 48, 32, NIGHT2);
    s.circle(10, 9, 5, 'fire4'); s.circle(13, 7, 4, NIGHT2);
    for (const [sx, sy, a] of [[22, 4, 0], [34, 8, k], [42, 3, 0], [20, 12, 1 - k]]) s.sparkle(sx, sy, a ? 'fire4' : 'eyeHi', a ? 1 : 0, 'lamp1');
    s.rect(0, 30, 48, 2, G[1]);
    s.part((p) => {
      p.rect(26, 18, 16, 12, RAMPS.sand[3]).rect(40, 18, 2, 12, RAMPS.sand[1]);
      p.poly([[23, 19], [34, 11], [45, 19]], RAMPS.roof[2]); p.rect(26, 17, 14, 1, RAMPS.roof[1]);
      p.rect(30, 22, 4, 4, 'lightWarm').set(30, 22, 'lamp3');
    }, 'ink');
  } },
  // 6 Katze mit Wollknäuel
  { n: 2, ms: 667, draw(s, k) {
    const t = k ? 2 : 0;
    s.rect(0, 0, 48, 26, WALL).rect(0, 26, 48, 6, BIRCH[3]).rect(0, 26, 48, 1, BIRCH[2]);
    s.part((p) => {
      p.rect(4, 10 + t, 4, 10, ORANGE[2]);
      p.rrect(8, 16, 18, 10, ORANGE[2], 3);
      p.rrect(22, 9, 12, 11, ORANGE[2], 3);
      p.poly([[22, 5], [27, 10], [22, 11]], ORANGE[2]).poly([[34, 5], [29, 10], [34, 11]], ORANGE[2]);
      p.shadeShape(ORANGE[2], ORANGE, { depth: 1, highlight: 1 });
      p.eye(25, 13, { w: 2, h: 2 }).eye(30, 13, { w: 2, h: 2 });
      p.rect(28, 16, 1, 1, PINK[1]).set(24, 17, 'cheek').set(33, 17, 'cheek');
      p.rect(10, 24, 4, 2, ORANGE[1]).rect(20, 24, 4, 2, ORANGE[1]);
    }, ORANGE[0]);
    s.part((p) => {
      p.circle(40, 22 - t, 4, BLUE[2]); p.shadeShape(BLUE[2], BLUE, { depth: 1, highlight: 1 });
      p.line(37, 20 - t, 43, 24 - t, BLUE[1]); p.set(38, 19 - t, BLUE[4]);
    }, BLUE[0]);
    s.rect(32, 27, 6, 1, BLUE[2]);
  } },
  // 7 Haus mit Baum und Sonne
  { n: 1, ms: 1000, draw(s) {
    s.rect(0, 0, 48, 32, SKY);
    hills(s, 28);
    sun(s, 4, 4, 3);
    s.part((p) => {
      p.rect(8, 14, 20, 14, RAMPS.sand[3]).rect(26, 14, 2, 14, RAMPS.sand[1]);
      p.poly([[5, 15], [18, 3], [31, 15]], RAMPS.roof[2]); p.rect(8, 14, 20, 1, RAMPS.roof[1]).set(17, 5, RAMPS.roof[3]).set(16, 6, RAMPS.roof[3]);
      p.rect(16, 20, 4, 8, WALNUT[2]).set(19, 24, GOLD[2]);
      p.rect(10, 18, 4, 4, RAMPS.glass[2]).rect(22, 18, 4, 4, RAMPS.glass[2]).set(10, 18, 'eyeHi').set(22, 18, 'eyeHi');
    }, 'ink');
    s.part((p) => p.rect(36, 18, 4, 10, WALNUT[2]).rect(36, 18, 1, 10, WALNUT[3]), WALNUT[0]);
    s.part((p) => {
      p.ellipse(38, 13, 8, 6, GREEN[2]); p.shadeShape(GREEN[2], GREEN, { depth: 1, highlight: 1 });
      p.rect(34, 12, 2, 2, RED[2]).rect(40, 15, 2, 2, RED[2]);
    }, GREEN[0]);
  } },
  // 8 Heißluftballon zwischen Wolken
  { n: 2, ms: 1000, draw(s, k) {
    const b = k ? 2 : 0;
    s.rect(0, 0, 48, 32, SKY);
    cloud(s, 2, 20, 12); cloud(s, 34, 7, 12);
    s.part((p) => {
      p.ellipse(24, 9 + b, 7, 7, RED[2]);
      for (let x = 17; x <= 31; x++) if (Math.floor((x - 17) / 3) % 2) for (let y = 0; y < 20; y++) if (p.get(x, y + b) === RED[2]) p.set(x, y + b, YELLOW[2]);
      p.poly([[19, 13 + b], [29, 13 + b], [26, 17 + b], [22, 17 + b]], RED[2]);
      p.set(20, 5 + b, RED[4]).set(21, 4 + b, RED[4]);
    }, RED[0]);
    s.line(21, 17 + b, 22, 21 + b, WALNUT[1]).line(27, 17 + b, 26, 21 + b, WALNUT[1]);
    s.part((p) => p.rect(21, 21 + b, 7, 4, WALNUT[2]).rect(21, 21 + b, 7, 1, WALNUT[3]), WALNUT[0]);
  } },
  // 9 Zug mit Wagen und Dampfwölkchen
  { n: 3, ms: 500, draw(s, k) {
    s.rect(0, 0, 48, 32, SKY);
    hills(s, 26);
    s.rect(0, 26, 48, 2, RAMPS.steel[1]);
    s.part((p) => {
      p.rect(26, 14, 16, 10, RED[2]).rect(34, 8, 8, 6, RED[2]);
      p.rect(26, 14, 16, 1, RED[3]).rect(34, 8, 8, 1, RED[3]);
      p.rect(36, 10, 3, 3, RAMPS.glass[2]).set(36, 10, 'eyeHi');
      p.rect(28, 9, 4, 5, RAMPS.charcoal[2]);
    }, RED[0]);
    s.part((p) => { p.rect(6, 16, 16, 8, BLUE[2]).rect(6, 16, 16, 1, BLUE[3]); p.rect(9, 18, 3, 3, RAMPS.glass[2]).rect(15, 18, 3, 3, RAMPS.glass[2]); }, BLUE[0]);
    s.rect(22, 20, 4, 2, RAMPS.steel[1]);
    for (const wx of [10, 18, 30, 38]) s.circle(wx, 25, 2, RAMPS.charcoal[2]).set(wx, 25, RAMPS.steel[3]);
    const d = k * 2;
    s.circle(29 - d, 5 - d, 2 + k, 'cream3'); s.circle(23 - d * 1.5, 3 - k, 1.5, 'cream3');
  } },
  // 10 freundlicher Dino auf der Wiese
  { n: 2, ms: 1000, draw(s, k) {
    const n = k ? 2 : 0;
    s.rect(0, 0, 48, 32, SKY);
    hills(s, 28);
    s.part((p) => p.rect(40, 18, 2, 10, WALNUT[2]), WALNUT[0]);
    s.part((p) => p.ellipse(41, 16, 5, 3, G[1]), G[0]);
    s.part((p) => {
      p.ellipse(20, 21, 9, 5, GREEN[2]);
      p.poly([[12, 20], [2, 21], [12, 24]], GREEN[2]);
      p.rect(26, 8 + n, 4, 12 - n, GREEN[2]);
      p.rrect(26, 4 + n, 10, 6, GREEN[2], 2);
      p.rect(14, 24, 4, 4, GREEN[2]).rect(24, 24, 4, 4, GREEN[2]);
      p.shadeShape(GREEN[2], GREEN, { depth: 1, highlight: 1 });
      p.eye(30, 5 + n, { w: 2, h: 2 });
      p.set(34, 8 + n, GREEN[0]).set(33, 8 + n, GREEN[0]);
      p.rect(16, 18, 2, 2, GREEN[3]).rect(21, 17, 2, 2, GREEN[3]);
    }, GREEN[0]);
  } },
  // 11 Schneemann mit Flocken
  { n: 8, ms: 333, draw(s, f) {
    s.rect(0, 0, 48, 32, SNOWSKY).rect(0, 24, 48, 8, 'cream3').rect(0, 24, 48, 1, 'cream4');
    s.part((p) => {
      p.circle(23, 21, 7, 'cream3'); p.circle(23, 11, 5, 'cream3');
      p.shadeShape('cream3', ['#9a8478', '#d3d3e2', 'cream3', '#ffffff', '#ffffff'], { depth: 1, highlight: 0 });
    }, RAMPS.porcelain[0]);
    s.part((p) => { p.rect(18, 3, 10, 3, 'inkSoft').rect(16, 6, 14, 1, 'inkSoft'); }, 'ink');
    s.eye(20, 9, { w: 2, h: 2 }).eye(25, 9, { w: 2, h: 2 });
    s.rect(23, 12, 4, 1, ORANGE[2]).set(23, 13, ORANGE[1]);
    s.rect(18, 15, 11, 2, RED[2]).rect(25, 17, 2, 4, RED[2]).rect(18, 15, 11, 1, RED[3]);
    s.rect(22, 21, 2, 2, 'inkSoft').rect(22, 25, 2, 2, 'inkSoft');
    for (const [fx, ph] of [[6, 0], [38, 4], [42, 2], [12, 6]]) s.rect(fx, 2 + ((f + ph) % 8) * 3, 2, 2, 'eyeHi');
  } },
  // 12 Blumen mit Schmetterling
  { n: 8, ms: 500, draw(s, k) {
    const fl = k % 2, bx = 24 + Math.floor(k / 2) * 2;
    s.rect(0, 0, 48, 32, SKY);
    hills(s, 26);
    for (const [x, y, r] of [[8, 13, PINK], [20, 15, YELLOW], [34, 13, LILAC]]) {
      s.rect(x, y + 3, 2, 26 - y - 3, G[1]).rect(x + 2, y + 7, 2, 1, G[2]);
      s.part((p) => {
        p.circle(x + 1, y + 1, 3.5, r[2]);
        p.rect(x, y, 2, 2, r === YELLOW ? ORANGE[2] : YELLOW[2]);
        p.set(x - 1, y - 2, r[4]);
      }, r[0]);
    }
    s.part((p) => {
      if (fl) { p.rect(bx - 4, 5, 4, 2, BLUE[2]).rect(bx + 2, 5, 4, 2, BLUE[2]); }
      else { p.rect(bx - 4, 3, 4, 4, BLUE[2]).rect(bx + 2, 3, 4, 4, BLUE[2]).set(bx - 3, 4, BLUE[4]).set(bx + 4, 4, BLUE[4]); }
      p.rect(bx, 3, 2, 6, 'inkSoft');
    }, BLUE[0]);
  } },
  // 13 Igel mit Apfel im Herbstlaub
  { n: 2, ms: 1000, draw(s, k) {
    const x = k ? 2 : 0;
    s.rect(0, 0, 48, 28, AUTUMN).rect(0, 28, 48, 4, BIRCH[3]).rect(0, 28, 48, 1, BIRCH[2]);
    for (const [lx, ly, c] of [[6, 6, ORANGE], [40, 10, RED], [30, 4, ORANGE], [18, 3, YELLOW]]) s.rect(lx, ly, 3, 2, c[2]).set(lx + 1, ly + 2, c[1]);
    s.part((p) => {
      p.ellipse(22 + x, 23, 10, 6, WALNUT[2]);
      p.shadeShape(WALNUT[2], WALNUT, { depth: 1, highlight: 1 });
      for (const [sx, sy] of [[14, 19], [18, 17], [22, 16], [26, 17], [17, 22], [22, 21]]) p.rect(sx + x, sy, 2, 1, WALNUT[0]).set(sx + x + 1, sy - 1, WALNUT[0]);
    }, WALNUT[0]);
    s.part((p) => {
      p.ellipse(34 + x, 24, 5, 4, BIRCH[3]); p.rect(37 + x, 24, 3, 2, BIRCH[3]);
      p.rect(39 + x, 24, 2, 2, 'ink'); p.eye(34 + x, 22, { w: 2, h: 2 }); p.set(33 + x, 26, 'cheek');
    }, BIRCH[0]);
    s.part((p) => { p.circle(22 + x, 12, 3, RED[2]); p.set(21 + x, 11, RED[4]); p.rect(22 + x, 7, 2, 2, GREEN[2]); }, RED[0]);
  } },
];

function bild(n, k) {
  const s = new Sprite(48, 32);
  BILDER[n].draw(s, k);
  return s;
}

function blase() {
  const s = new Sprite(56, 40);
  s.rrect(0, 0, 56, 40, 'ink', 3);
  s.rrect(1, 1, 54, 38, 'cream3', 2);
  s.rect(3, 1, 50, 1, 'cream4');
  s.rect(2, 37, 52, 1, 'cream1').rect(53, 3, 1, 34, 'cream1');
  s.rect(3, 3, 50, 34, 'cream1');                 // Bildrand (das Bild liegt bei 4,4 und deckt 48×32)
  return s;
}
function blaseSpitze() {
  const s = new Sprite(10, 5);
  s.ascii([
    'kcccccccck',
    '.kcccccck.',
    '..kcccck..',
    '...kcck...',
    '....kk....',
  ], { k: 'ink', c: 'cream3' });
  return s;
}

// ================================================================ Hand-Ding, Pose-Overlays, Partikel, Symbole
function itemBuch() {
  const s = new Sprite(10, 8);
  s.part((p) => {
    p.rect(1, 1, 8, 6, RED[2]).rect(1, 1, 8, 1, RED[3]).set(2, 1, RED[4]).rect(1, 1, 1, 6, RED[1]);
    p.rect(2, 5, 7, 2, 'cream3').rect(2, 6, 7, 1, 'cream1');
    p.set(5, 3, YELLOW[2]).set(4, 3, YELLOW[3]).set(5, 2, YELLOW[3]).set(6, 3, YELLOW[3]);
  }, RED[0]);
  return s;
}
function offenesBuch(gross, seite) {
  const w = gross ? 22 : 18, h = gross ? 12 : 10, top = gross ? 4 : 0;
  const s = new Sprite(w, h + top);
  const half = w >> 1;
  s.part((p) => {
    p.rect(0, top + 1, w, h - 1, RED[2]).rect(0, top + h - 2, w, 1, RED[1]);
    p.rect(1, top, half - 2, h - 2, 'cream3').rect(half + 1, top, half - 2, h - 2, 'cream3');
    p.rect(half - 1, top + 1, 2, h - 2, 'cream1');
    p.rect(1, top, half - 2, 1, 'cream4');
    p.rect(3, top + 3, 3, 2, BLUE[2]).rect(w - 6, top + 2, 3, 2, GREEN[2]).rect(4, top + 6, 4, 1, 'cream1').rect(w - 8, top + 5, 4, 1, 'cream1');
    if (seite) p.poly([[half + 1, top], [half + 2, top - 4], [half + 7, top - 3], [half + 6, top]], 'cream3');
  }, RED[0]);
  return s;
}
function muschelOhr() {
  const s = new Sprite(6, 8);
  s.part((p) => {
    p.rect(1, 1, 4, 6, SHELL[3]).rect(1, 0, 3, 1, SHELL[3]);
    p.rect(1, 3, 2, 3, SHELL[2]).set(2, 4, SHELL[1]).set(2, 1, SHELL[4]).rect(4, 2, 1, 5, SHELL[1]);
  }, SHELL[0]);
  return s;
}
function pSeite() {
  const s = new Sprite(6, 4);
  s.rect(0, 0, 6, 4, 'cream3').rect(0, 3, 6, 1, 'cream1').rect(2, 1, 1, 2, RAMPS.steel[3]).set(5, 0, 'cream4');
  return s;
}
function pWelle() {
  const s = new Sprite(5, 3);
  s.ascii(['.ww..', 'w..wl', '.....'], { w: WATER[2], l: WATER[3] });
  return s;
}
const GLITZER = [PINK, TEAL, LILAC, YELLOW];
function pGlitzer(i) {
  const s = new Sprite(7, 7), r = GLITZER[i];
  s.sparkle(3, 3, 'eyeHi', 2, r[2]);
  s.set(3, 3, 'eyeHi').set(3, 2, r[3]).set(2, 3, r[3]);
  return s;
}
function iconBuch() {
  const s = new Sprite(14, 14);
  s.ascii([
    '..............',
    '..............',
    '.rr.......rr..',
    'rCCrr...rrCCr.',
    'rCCCCr.rCCCCr.',
    'rCbbCCrCCggCr.',
    'rCbbCCrCCggCr.',
    'rCCCCCrCCCCCr.',
    'rCCCCCrCCCCCr.',
    'rRRRRRRRRRRRr.',
    'rRRRRRRRRRRRr.',
    '.rrrrrrrrrrr..',
    '..............',
    '..............',
  ], { r: RED[0], R: RED[2], C: 'fire4', b: BLUE[2], g: GREEN[2] });
  s.shift(0, 0);
  return s;
}
function iconDino() {
  const s = new Sprite(14, 14);
  s.ascii([
    '..........oo..',
    '.........owwo.',
    '.........owkwo',
    '.........owwo.',
    '.........ow...',
    '..oooooooow...',
    '.owwwwwwwwo...',
    'ow.owwwwwwo...',
    'o..owsswswo...',
    '...ow.ow.ow...',
    '...ow.ow.ow...',
    '...ow.ow.ow...',
    '..oww.owwoww..',
    '..............',
  ], { o: BONE[0], w: BONE[2], s: BONE[1], k: 'ink' });
  return s;
}

// ================================================================ Blatt bauen
// plan/04 §2.3: Typ-Ids samt Präfix, „Doppelpunkte im Frame-Namen sind erlaubt“. sheet.mjs (NAME_RE) lässt
// ':' noch nicht zu; bis das im Werkzeug nachgezogen ist, prüft dieser Builder mit ':' und hängt direkt an
// (wie bauernhof/kita). Kern-Wunsch: NAME_RE um ':' erweitern.
const NAME_OK = /^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/;
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (!NAME_OK.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '_'), sprite, opts);   // Größen-, Tag- und Folgeprüfung des Werkzeugs
    this.items[this.items.length - 1].name = name;
    return this;
  }
}
const sheet = new Blatt('buecherei');
const prev = { moebel: [], anim: [], klein: [], bilder: [] };
function add(name, sprite, opts = {}, group = 'moebel') {
  sheet.add(name, sprite, opts);
  prev[group].push(sprite);
}

// Lesesaal
add(N('regal'), regal(null), { logical: [30, 34] });
for (let b = 0; b < 14; b++) add(N('regal.raus.' + b), regal(b), { logical: [30, 34] }, 'anim');
add(N('kissen'), kissen(null), { pivot: { x: 0, y: 32 } });
for (let k = 0; k < 4; k++) add(N('kissen.hopp.' + k), kissen(kissenHopp(k)), { tag: N('kissen.hopp'), duration: 150, pivot: { x: 0, y: 32 } }, 'anim');
add(N('sessel'), sessel('zu'), { logical: [20, 20] });
add(N('sessel.klapp'), sessel('klapp'), { pivot: { x: 0, y: 40 } });
add(N('sessel.leer'), sessel('leer'), { logical: [20, 20] }, 'anim');
add(N('teppich'), teppich(null), { logical: [40, 3] });
for (let k = 0; k < 2; k++) add(N('teppich.glanz.' + k), teppich(k), { tag: N('teppich.glanz'), duration: 333, logical: [40, 3] }, 'anim');
add(N('buehne'), buehne('zu'), { logical: [30, 32] });
const BUEHNE_D = [[-2, 2], [0, 0], [2, -2], [0, 0]];
for (let k = 0; k < 4; k++) add(N('buehne.offen.' + k), buehne('offen', BUEHNE_D[k][0], BUEHNE_D[k][1]), { tag: N('buehne.offen'), duration: 260, logical: [30, 32] }, k ? 'anim' : 'moebel');
add(N('buehne.verbeugen'), buehne('verbeugen'), { logical: [30, 32] }, 'anim');
add(N('theke'), theke('leer'), { pivot: { x: 2, y: 40 } });
add(N('theke.herz'), theke('herz'), { pivot: { x: 2, y: 40 } }, 'anim');
add(N('theke.stempel'), theke('stempel'), { pivot: { x: 2, y: 40 } }, 'anim');
add(N('lampe.aus'), lampe(false), { logical: [10, 30] });
add(N('lampe.an'), lampe(true), { logical: [10, 30] });
add(N('tuer.zu'), tuer('zu'), { logical: [14, 30] });
add(N('tuer.zu.nacht'), tuer('nacht'), { logical: [14, 30] }, 'anim');
add(N('tuer.offen'), tuer('offen'), { logical: [14, 30] });
add(N('kiste'), kiste(false), { logical: [16, 12] });
add(N('kiste.hopp'), kiste(true), { logical: [16, 12] }, 'anim');
add(N('bilderbuch'), bilderbuch(false), { logical: [8, 5] });
add(N('bilderbuch.offen'), bilderbuch(true), { pivot: { x: 4, y: 10 } });
add(N('wegweiser'), wegweiser(false), { logical: [12, 26] });
add(N('wegweiser.offen'), wegweiser(true), { logical: [12, 26] }, 'anim');
// Museum
for (let v = 0; v < 6; v++) {
  add(N('gemaelde.v' + v), gemaelde(v, 0, false), { logical: [22, 18] });
  for (let k = 0; k < MOTIV_FRAMES[v]; k++) {
    add(N(`gemaelde.v${v}.bewegt.${k}`), gemaelde(v, k, true), { tag: N(`gemaelde.v${v}.bewegt`), duration: MOTIV_MS[v], logical: [22, 18] }, 'anim');
  }
}
add(N('muschel'), muschel(null), { logical: [20, 18] });
for (let k = 0; k < 2; k++) add(N('muschel.rauschen.' + k), muschel(k), { tag: N('muschel.rauschen'), duration: 250, logical: [20, 18] }, 'anim');
add(N('kristalle'), kristalle(null, false), { logical: [18, 22] });
for (let g = 0; g < 3; g++) add(N('kristalle.funkeln.' + g), kristalle(g, false), { tag: N('kristalle.funkeln'), duration: 1000, logical: [18, 22] }, 'anim');
for (let g = 0; g < 3; g++) add(N('kristalle.hell.' + g), kristalle(g, true), { tag: N('kristalle.hell'), duration: 1000, logical: [18, 22] }, 'anim');
add(N('dino'), dino(0, 0), { pivot: { x: DX, y: 88 } });
DINO_WACKELN.forEach(([sw, wg], k) => add(N('dino.wackeln.' + k), dino(sw, wg), { tag: N('dino.wackeln'), duration: 120, pivot: { x: DX, y: 88 } }, 'anim'));
for (let o = 0; o < 24; o++) add(N('globus.dreh.' + o), globus(o), { tag: N('globus.dreh'), duration: 1250, logical: [16, 22] }, o ? 'anim' : 'moebel');
FUNDE.forEach((f, i) => {
  add(N('ausgrabung.' + f), ausgrabung(i, false), { pivot: { x: 0, y: 20 } }, i ? 'anim' : 'moebel');
  add(N('ausgrabung.' + f + '.neu'), ausgrabung(i, true), { pivot: { x: 0, y: 20 } }, 'anim');
});
for (const [st, amp] of [['ruhe', 1], ['schaukeln', 2]]) {
  for (let k = 0; k < 8; k++) add(N(`planeten.${st}.${k}`), planeten((k / 8) * Math.PI * 2, amp), { tag: N('planeten.' + st), duration: 873, logical: [30, 14] }, k || st !== 'ruhe' ? 'anim' : 'moebel');
}
add(N('bank'), bank(), { logical: [26, 10] });
// Bilder und Blase
BILDER.forEach((b, n) => {
  for (let k = 0; k < b.n; k++) add(N(`bild.${n}.${k}`), bild(n, k), { tag: N('bild.' + n), duration: b.ms }, 'bilder');
});
add(N('blase'), blase(), { pivot: { x: 0, y: 0 } }, 'klein');
add(N('blase.spitze'), blaseSpitze(), { pivot: { x: 5, y: 5 } }, 'klein');
// Hand-Ding, Pose-Overlays, Partikel, Symbole
add('item.buecherei:buch', itemBuch(), { pivot: { x: 4, y: 8 } }, 'klein');
for (const pn of ['lesen', 'lesen_sitzen', 'anschauen']) add(`pose.buecherei:${pn}.over`, offenesBuch(false, false), { pivot: { x: 8, y: 0 } }, 'klein');
for (const pn of ['vorlesen', 'vorlesen_stehen']) {
  add(`pose.buecherei:${pn}.over.0`, offenesBuch(true, false), { tag: `pose.buecherei:${pn}.over`, duration: 2250, pivot: { x: 10, y: 4 } }, 'klein');
  add(`pose.buecherei:${pn}.over.1`, offenesBuch(true, true), { tag: `pose.buecherei:${pn}.over`, duration: 350, pivot: { x: 10, y: 4 } }, 'klein');
}
add('pose.buecherei:lauschen.over', muschelOhr(), { pivot: { x: 2, y: 0 } }, 'klein');
add('p.buecherei:seite', pSeite(), { pivot: { x: 2, y: 0 } }, 'klein');
add('p.buecherei:welle', pWelle(), { pivot: { x: 0, y: 0 } }, 'klein');
for (let i = 0; i < 4; i++) add('p.buecherei:glitzer.' + i, pGlitzer(i), { pivot: { x: 3, y: 3 } }, 'klein');
add('icon.buecherei:buch', iconBuch(), {}, 'klein');
add('icon.buecherei:dino', iconDino(), {}, 'klein');

const out = sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const big = (l) => l.filter((s) => s.w > 80), small = (l) => l.filter((s) => s.w <= 80);
  console.log(contactSheet(join(dir, 'buecherei-moebel.png'), small(prev.moebel), { scale: 3, cols: 6, night: true }));
  console.log(contactSheet(join(dir, 'buecherei-dino.png'), [...big(prev.moebel), ...big(prev.anim)], { scale: 3, cols: 2, night: true }));
  console.log(contactSheet(join(dir, 'buecherei-anim.png'), small(prev.anim), { scale: 2, cols: 14, night: false }));
  console.log(contactSheet(join(dir, 'buecherei-bilder.png'), prev.bilder, { scale: 3, cols: 10, floor: false }));
  console.log(contactSheet(join(dir, 'buecherei-klein.png'), prev.klein, { scale: 4, cols: 8, night: true, floor: false }));
}
void out;
