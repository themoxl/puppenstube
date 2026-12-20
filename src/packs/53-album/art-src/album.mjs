// HD-Grafik für das Pack „album“ (Fotos & Sticker), plan/04 §2.3, §6.4, §7. Nur Grafik, kein Einbau.
// Start: node src/packs/53-album/art-src/album.mjs [--vorschau]   -> ../art/album.png + album.json
//
// Bestand (src/packs/53-album.js) – Frame-Name → Herkunft
// Typen (Pivot ohne Angabe = unten links, Größe 2w×2h):
//   album:fotorahmen                 T_RAHMEN 14×11, Holzrahmen mit Kinderbild (ohne Fotos; leeresBild 10×7)
//   album:fotorahmen.glanz           Glasglanz, nach dem Foto (overlay zeichneFoto x+2,y+2,10×7) darüber
//   album:fotowand                   T_WAND 26×18, Kork + 3 Papierkarten mit Kinderbild + Nadeln (ohne Fotos)
//   album:fotowand.kork              nur Korktafel (overlay legt Karten, Fotos 6×5 und Nadeln darauf)
//   album:fotowand.karte(.gold)      Karte 8×8 (box PAPIER/GOLD) mit Loch für zeichneFoto(px+1,py+1,6,5); Pivot = (px,py)
//   album:fotowand.nadel.rot|gelb|blau  R(px+3,py-1,2,2,KONF[i]); Pivot = (px+3,py-1)
//   album:fotoalbum.zu               T_BUCH 14×10, s.open<=0: zugeklappt mit Titelbildchen
//   album:fotoalbum.offen            s.open>0: aufgeschlagen, box(x-2,y+5,18,5), zwei Seiten mit Mini-Kinderbildern
//                                    (overlay: zeichneFoto(x,y+5,5,3) und (x+9,y+5,5,3)); 36×20, Pivot (4,20)
//   album:stativ                     T_STATIV 12×22, Kamera auf Stativ, Lämpchen aus (s.ausl == 0)
//   album:stativ.an.0/.1  Tag album:stativ.an   s.ausl > 0: Lämpchen blinkt 2 Hz (rot / aus), je 250 ms
//   album:stickerfund.0-3 Tag album:stickerfund T_FUND 10×8, Briefchen, Funkeln wandert (floor(S.time*2)%4),
//                                    20×18 (1 log. px Überstand oben), Pivot (0,18). s.gefunden: nichts zeichnen.
// Posen (Overlay; Pivot = Bezugspunkt im Code):
//   pose.album:blaettern.over.0/1 Tag pose.album:blaettern.over  Buch R(F.x-4,F.bodyTop+1,9,5); Pivot = (F.x,F.bodyTop);
//                                    .1 = Seite blättert (Arme wechseln floor(t*1.5)%2), je 667 ms
//   pose.album:knipsen.over          Kamera R(F.x-4,F.headTop+3,8,5); Pivot = (F.x,F.headTop)
//   album:anschauen, album:aufheben  ohne draw/overlay -> keine Frames
// Partikel:  p.album:konfetti.0-4   KONFETTI, Farbe nach p.seed (5 Farben, keine Animation)
// Symbole:   icon.album:kamera, icon.album:foto, icon.album:sticker  (icons, 7×7 -> 14×14)
// Sticker (16×16 log. -> 36×36 mit Schneiderand, Pivot (2,2) = Zeichenpunkt x,y von sticker()):
//   sticker.album:<name>             FOTO_STICKER (16) und FUND_STICKER (10), bunt
//   sticker.album:<name>.grau        dieselben noch nicht gefunden (grau)
//   sticker.album:fremd.grau         grauer Umriss für fremde Sticker ohne eigene Grau-Form
// Oberfläche (Pivot = linke obere Ecke im Code):
//   ui.album:polaroid.flug(.gold)    polaroid() 30×27 (Polaroid-Flug), Loch für das Foto 26×20 bei (2,2)
//   ui.album:polaroid.kachel(.gold)  kachel() 40×36 (Bildtafel-Reiter), Loch 36×27 bei (2,2)
//   ui.album:polaroid.gross(.gold)   grossansicht() 152×128, Loch 144×108 bei (4,4)
//   ui.album:buch                    „Album voll“: wackelndes Buch unten links, box 16×13
//   ui.album:jahreszeit.fruehling|sommer|herbst|winter  Bildchen unten links in der Großansicht (bx,by)
// Bildinhalt großer Fotos (zeichneFoto stufe 2, motiv()/himmel(); Pivot = Bezugspunkt (xc,fy) bzw. linke obere Ecke):
//   album:motiv.baum|blume|pflanze|sofa|bett|wanne|tisch|schaukel|kuchen|wiege|koffer|schneemann|messlatte|fernseher
//   album:motiv.lampe(.an)           Stehlampe, .an = nachts
//   album:motiv.herz                 hängt oben (ty = y+4), Pivot = (xc, ty)
//   album:motiv.wimpel.0-4           Girlande, je Wimpel R(gx, y+3+(i%2), 4, 2), Farbe KONF[i%5]
//   album:motiv.sonne|mond           himmel() stufe 2, Pivot = (sx, sy)
//   album:motiv.wolke.gross|klein(.grau)  Wolken (weiß / grau bei Regen und Schnee), Pivot = linke obere Ecke des Hauptstücks
//   album:motiv.fenster(.nacht), album:motiv.haengelampe(.an)  Zimmerfoto drinnen
//   album:motiv.haus|krone|robbe|buehne  Requisite großer Momente (baustelle:fertig, schloss:gekroent, zoo:show,
//                                    buehne:vorstellung), Pivot = Fußlinie Mitte
//   Kachel-Fotos (stufe 1) zeichnen dieselben Motiv-Bilder mit halber Größe (g.scale(0.5)).
// Bleibt Code: Figuren und Tiere im Foto (Farben aus den Looks), Himmel- und Bodenflächen, Regen/Schnee,
//   Sterne, Blende (Sucher-Ecken), Funkeln beim Sticker-Flug.
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Sprite, RAMPS, hd, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// ------------------------------------------------------------ Rampen (nur PAL/RAMPS-Töne)
const WOOD = RAMPS.wood, PAPER = RAMPS.cream, GOLD = RAMPS.gold, STEEL = RAMPS.steel, GLASS = RAMPS.glass;
const CORK = ['#5e3a3c', '#c98b55', '#dfa772', '#f2c88e', '#fff8e2'];            // KORK #d9a066
const CAM = ['#2c2c3a', '#3f3f52', '#5a5d72', '#8a8da6', '#d6d6de'];             // KAMERA #5b5f73
const BOOK = ['#93404f', '#bf414c', '#d9705f', '#e98a7a', '#f3a798'];            // BUCH #d9677a
const ENV = ['#a86e2a', '#f2c14e', '#fff3b0', '#fff8cf', '#fffaf2'];             // BRIEF #fff3b0 / BRIEF_D #f2c14e
const HEART = ['#8a2c45', '#e5534b', '#f57f66', '#ffb38e', '#ffe2ee'];           // #f25f7a / #ffd0da
const KONF = [RAMPS.red, RAMPS.yellow, RAMPS.blue, RAMPS.green, RAMPS.pink];    // C.red yellow blue green pink
const SNOW = RAMPS.porcelain;

const sheet = new SheetBuilder('album');
const seen = new Set();
let count = 0;
// SheetBuilder lässt keine ':' zu, plan/04 §2.3 verlangt aber die Typ-Id samt Präfix: Platzhalter, dann umbenennen.
function put(name, sprite, opts = {}) {
  if (seen.has(name)) throw new Error('doppelt: ' + name);
  seen.add(name);
  sheet.add(name.replace(/:/g, '__'), sprite, opts);
  sheet.items[sheet.items.length - 1].name = name;
  count++;
}

// ------------------------------------------------------------ Bausteine

/** Kinderbild (leeresBild): Himmel, Wiese, Sonne, Häuschen – skaliert auf w×h HD-px. */
function kinderbild(s, x, y, w, h) {
  const g = Math.max(2, Math.round(h * 0.28));
  s.rect(x, y, w, h - g, 'sky3');
  s.rect(x, y + h - g, w, g, 'grass2').rect(x, y + h - g, w, 1, 'grass3');
  if (w >= 16) {
    const k = Math.max(1, Math.floor(w / 10));
    const sx = x + w - 2 - 2 * k, sy = y + 1 + k;
    s.circle(sx, sy, k, 'yellow2').set(sx - Math.ceil(k / 2), sy - Math.ceil(k / 2), 'yellow4');
    if (w >= 18) s.rect(x + 2, y + 2, 4, 1, 'white').rect(x + 3, y + 1, 2, 1, 'white');        // Wölkchen
    const hx = x + Math.round(w * 0.18), hw = Math.max(6, Math.round(w * 0.3)), hb = y + h - g;
    const hh = Math.max(3, Math.round((h - g) * 0.42));
    s.rect(hx, hb - hh, hw, hh, 'cream3').rect(hx + hw - 1, hb - hh, 1, hh, 'cream1');
    s.poly([[hx - 1, hb - hh], [hx + hw / 2, hb - hh - Math.ceil(hw / 2.4)], [hx + hw + 1, hb - hh]], 'roof2');
    s.rect(hx + (hw >> 1) - 1, hb - 3, 2, 3, 'wood1');
  } else if (w >= 10) {
    s.rect(x + w - 3, y + 1, 2, 2, 'yellow2');
    s.rect(x + 2, y + h - g - 2, 3, 2, 'cream3').rect(x + 2, y + h - g - 3, 3, 1, 'roof2');
  } else {
    s.set(x + w - 2, y + 1, 'yellow2');
  }
}

/** Karte (Polaroid) w×h HD mit Loch (hx,hy,hw,hh) für das Foto; gold = automatisches Foto. */
function karte(w, h, hole, gold, band = 1) {
  const R = gold ? GOLD : PAPER;
  const s = new Sprite(w, h);
  s.part((p) => {
    p.rect(0, 0, w, h, gold ? R[2] : R[3]);
    p.rect(0, 0, w, band, gold ? R[3] : R[4]).rect(0, 0, 1, h, gold ? R[3] : R[4]);            // Licht oben links
    p.rect(0, h - band, w, band, gold ? R[1] : R[2]).rect(w - 1, 0, 1, h, gold ? R[1] : R[2]); // Schatten unten rechts
    if (gold) p.rect(0, h - band * 2, w, band, R[1]).set(1, 0, R[4]).set(2, 0, R[4]);
  }, null);
  s.outline(R[0]);
  // Umriss nach innen ziehen (Karte bleibt w×h): äußerer Ring = Umriss
  const t = new Sprite(w, h);
  t.blit(s.crop(0, 0, w, h));
  t.rect(0, 0, w, 1, R[0]).rect(0, h - 1, w, 1, R[0]).rect(0, 0, 1, h, R[0]).rect(w - 1, 0, 1, h, R[0]);
  if (hole) {
    const [hx, hy, hw, hh] = hole;
    t.rect(hx - 1, hy - 1, hw + 2, 1, gold ? R[1] : PAPER[1]).rect(hx - 1, hy - 1, 1, hh + 2, gold ? R[1] : PAPER[1]); // Rand der Vertiefung
    t.rect(hx, hy + hh, hw + 1, 1, gold ? R[3] : PAPER[4]).rect(hx + hw, hy - 1, 1, hh + 1, gold ? R[3] : PAPER[4]);
    for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) t.set(hx + i, hy + j, null);
    if (gold) { t.sparkle(w - 5, h - Math.max(3, band * 2 + 1), R[4], 1, R[3]); }                // ein Goldglanz unten
  }
  return t;
}

// ------------------------------------------------------------ Typen

function fotorahmen() {
  const s = hd(14, 11); // 28×22
  s.box(0, 0, 28, 22, WOOD);
  s.rect(1, 1, 26, 2, WOOD[3]).rect(1, 1, 2, 20, WOOD[3]);                  // Rahmenleiste im Licht
  s.rect(1, 19, 26, 2, WOOD[1]).rect(25, 1, 2, 20, WOOD[1]);                // im Schatten
  s.set(2, 1, WOOD[4]).set(3, 1, WOOD[4]).set(1, 2, WOOD[4]);              // Glanz oben links
  for (const [x, y] of [[1, 1], [26, 1], [1, 20], [26, 20]]) s.set(x, y, WOOD[2]); // Gehrung
  s.set(6, 2, WOOD[4]).set(14, 2, WOOD[2]).set(9, 20, WOOD[2]).set(2, 13, WOOD[2]);     // Maserung
  s.rect(3, 3, 22, 16, WOOD[0]);                                           // Falz um das Bild
  kinderbild(s, 4, 4, 20, 14);
  return s;
}
function rahmenGlanz() {
  const s = hd(14, 11);
  s.set(7, 5, 'glint').set(6, 6, 'glint').set(5, 7, 'glint').set(9, 5, 'glass3').set(5, 9, 'glass3');
  return s;
}

const KARTEN = [[2, 4, 0], [18, 10, 1], [34, 6, 2]];   // HD (px, py) aus x+1+i*8, y+2+(0|3|1), Nadelfarbe
function kork() {
  const s = hd(26, 18); // 52×36
  s.rect(0, 0, 52, 36, WOOD[0]);
  s.rect(1, 1, 50, 34, WOOD[1]).rect(1, 1, 50, 1, WOOD[2]).rect(1, 1, 1, 34, WOOD[2]);
  s.rect(2, 2, 48, 32, CORK[2]);
  s.rect(2, 2, 48, 1, CORK[3]).rect(2, 2, 1, 32, CORK[3]);
  s.rect(2, 32, 48, 2, CORK[1]).rect(49, 2, 1, 31, CORK[1]);             // KORK_D unten
  const flecken = [[8, 28], [9, 28], [40, 4], [24, 30], [25, 30], [14, 22], [44, 26], [30, 18], [5, 12], [47, 14], [20, 6], [36, 29], [11, 33]];
  flecken.forEach(([x, y], i) => s.set(x, y, i % 3 === 2 ? CORK[3] : CORK[1]));
  return s;
}
const karteMini = (gold) => { const k = karte(16, 16, [2, 2, 12, 10], gold); return k; };
function nadel(R) {
  const s = new Sprite(6, 6);
  s.part((p) => { p.rect(1, 1, 4, 4, R[2]).set(1, 1, R[3]).set(2, 1, R[4]).set(1, 2, R[3]).set(4, 4, R[1]).set(3, 4, R[1]).set(4, 3, R[1]); }, R);
  return s;
}
function fotowand() {
  const s = kork();
  for (const [px, py, n] of KARTEN) {
    const k = karteMini(false);
    kinderbild(k, 2, 2, 12, 10);
    for (let j = 1; j <= 16; j++) for (let i = 1; i <= 16; i++) {          // Schatten auf dem Kork (nur Palettentöne)
      const c = s.get(px + i, py + j);
      if (c === CORK[2] || c === CORK[3]) s.set(px + i, py + j, CORK[1]);
    }
    s.blit(k, px, py);
  }
  for (const [px, py, n] of KARTEN) s.blit(nadel(KONF[n]), px + 6 - 1, py - 2 - 1);
  return s;
}

function fotoalbumZu() {
  const s = hd(14, 10); // 28×20; Buch liegt in y+2..y+10 (HD 4..19)
  s.part((p) => {
    p.rect(0, 4, 28, 13, BOOK[2]);
    p.rect(0, 4, 28, 1, BOOK[3]).rect(0, 5, 1, 11, BOOK[3]);               // Licht
    p.rect(27, 5, 1, 12, BOOK[1]);
    p.rect(1, 4, 4, 13, BOOK[1]).rect(2, 6, 1, 9, BOOK[0]).rect(4, 4, 1, 13, BOOK[3]); // Rücken (BUCH_D)
    p.rect(0, 16, 28, 3, PAPER[3]).rect(0, 17, 28, 1, PAPER[1]);           // Seitenschnitt unten
    p.rect(0, 16, 2, 3, BOOK[1]).rect(26, 16, 2, 3, BOOK[1]);              // Deckel umschließt die Seiten
    p.set(5, 4, BOOK[4]).set(6, 4, BOOK[4]);
  }, BOOK);
  // Titelbild (PAPIER 6×5 bei x+5,y+3) mit goldenen Ecken
  s.part((p) => {
    p.rect(10, 6, 12, 9, PAPER[3]).rect(21, 6, 1, 9, PAPER[2]).rect(10, 14, 12, 1, PAPER[2]);
    kinderbild(p, 11, 7, 10, 7);
  }, PAPER);
  for (const [x, y] of [[9, 5], [22, 5], [9, 15], [22, 15]]) s.set(x, y, GOLD[2]);
  return s;
}
function fotoalbumOffen() {
  const s = new Sprite(36, 20); // x-2 .. x+16, Pivot (4,20)
  s.part((p) => {
    p.rect(0, 10, 36, 9, BOOK[2]).rect(0, 10, 36, 1, BOOK[3]).rect(0, 17, 36, 2, BOOK[1]);
    p.rect(17, 10, 2, 9, BOOK[1]);
  }, BOOK);
  s.part((p) => {
    // zwei Seiten, Mitte etwas tiefer (gewölbt)
    p.rect(2, 8, 15, 9, PAPER[3]).rect(19, 8, 15, 9, PAPER[3]);
    p.rect(2, 8, 1, 9, PAPER[2]).rect(33, 8, 1, 9, PAPER[2]);
    p.rect(14, 8, 3, 1, null).rect(16, 9, 1, 1, null).rect(19, 8, 3, 1, null).rect(19, 9, 1, 1, null);
    p.rect(15, 9, 2, 8, PAPER[2]).rect(19, 9, 2, 8, PAPER[2]);             // Schatten zur Mitte
    p.rect(17, 9, 2, 8, PAPER[1]);                                         // Falz (greyLight)
    p.rect(2, 16, 15, 1, PAPER[1]).rect(19, 16, 15, 1, PAPER[1]);
  }, PAPER);
  kinderbild(s, 4, 10, 10, 6);
  kinderbild(s, 22, 10, 10, 6);
  s.rect(3, 9, 1, 1, PAPER[4]).rect(21, 9, 1, 1, PAPER[4]);
  return s;
}

function stativ(led) {
  const s = hd(12, 22); // 24×44
  // Beine (dünn, ohne Umriss), dann Säule
  s.thickLine(8.5, 33, 5, 42, 0.6, STEEL[1]).thickLine(15.5, 33, 19, 42, 0.6, STEEL[1]);
  s.line(8, 33, 4, 42, STEEL[2]).line(15, 33, 18, 42, STEEL[2]);
  s.rect(3, 42, 3, 2, CAM[1]).rect(18, 42, 3, 2, CAM[1]);
  s.part((p) => {
    p.rect(10, 20, 4, 14, STEEL[1]).rect(10, 20, 1, 14, STEEL[2]).rect(13, 20, 1, 14, STEEL[0]);
    p.rect(11, 34, 2, 9, STEEL[1]).rect(11, 34, 1, 9, STEEL[2]);
    p.rect(8, 32, 8, 2, CAM[1]).rect(8, 32, 8, 1, CAM[2]);                 // Spinne
    p.rect(10, 42, 4, 2, CAM[1]);
  }, null);
  // Kamera
  s.part((p) => {
    p.rect(6, 1, 8, 4, CAM[2]).rect(6, 1, 8, 1, CAM[3]);                   // Sucher-Buckel
    p.rect(0, 4, 24, 15, CAM[2]);
    p.rect(0, 5, 24, 2, CAM[3]).rect(0, 5, 1, 13, CAM[3]);                 // KAMERA_L
    p.rect(1, 14, 22, 4, CAM[1]).rect(1, 14, 22, 1, CAM[2]);               // Griffband
    p.rect(23, 5, 1, 13, CAM[1]).rect(0, 18, 24, 1, CAM[1]);
    p.set(1, 5, CAM[4]).set(2, 5, CAM[4]);
    p.rect(17, 2, 4, 2, CAM[3]).rect(17, 2, 4, 1, CAM[4]);                 // Auslöser
  }, CAM);
  s.part((p) => {
    p.circle(13.5, 11.5, 5, CAM[1]);
    p.circle(13.5, 11.5, 3.6, GLASS[1]);
    p.rect(14, 12, 3, 3, GLASS[0]).rect(11, 9, 3, 2, GLASS[2]).rect(12, 14, 2, 1, GLASS[0]);
    p.set(11, 9, 'glint').set(12, 9, 'glint').set(11, 10, 'glint');
  }, CAM);
  // Lämpchen (P(x+10,y+3)) – an: rot, aus: dunkelrot
  if (led) s.rect(20, 7, 2, 2, RAMPS.red[2]).set(20, 7, RAMPS.red[4]);
  else s.rect(20, 7, 2, 2, RAMPS.red[0]);
  return s;
}

const FUNKEL = [[3, 3], [17, 1], [11, 3], [5, 1]]; // HD-Mitte je t aus (x+1,y),(x+8,y-1),(x+5,y),(x+2,y-1)
function stickerfund(t) {
  const s = new Sprite(20, 18); // Zeile 0 = y-1 (Überstand), Pivot (0,18)
  s.part((p) => {
    p.rect(0, 4, 20, 13, ENV[2]);
    p.rect(0, 4, 20, 1, ENV[3]).rect(0, 4, 1, 13, ENV[3]);
    p.rect(19, 5, 1, 12, ENV[1]).rect(0, 16, 20, 1, ENV[1]);
    // Klappe (BRIEF_D) als V
    p.line(1, 5, 9, 10, ENV[1]).line(18, 5, 10, 10, ENV[1]);
    p.line(2, 5, 9, 9, ENV[3]).line(17, 5, 10, 9, ENV[3]);
    p.line(1, 15, 6, 11, ENV[1]).line(18, 15, 13, 11, ENV[1]);
  }, ENV);
  // Herz-Siegel
  s.part((p) => {
    p.ascii(['.pp.pp.', 'ppppppp', '.ppppp.', '..ppp..', '...p...'], { p: RAMPS.pink[2] }, 6, 9);
    p.set(7, 9, RAMPS.pink[4]).set(7, 10, RAMPS.pink[3]).set(11, 11, RAMPS.pink[1]).set(10, 12, RAMPS.pink[1]);
  }, null);
  const [fx, fy] = FUNKEL[t];
  s.sparkle(fx, fy, 'glint', 1, 'yellow3');
  return s;
}

// ------------------------------------------------------------ Posen, Partikel, Symbole

function blaettern(n) {
  const s = new Sprite(18, 12); // Pivot (8,0) = (F.x, F.bodyTop); Buch ab y+1 -> HD 2
  s.part((p) => {
    p.rect(0, 2, 18, 10, BOOK[2]).rect(0, 2, 18, 1, BOOK[3]).rect(0, 2, 1, 10, BOOK[3]);
    p.rect(0, 11, 18, 1, BOOK[1]).rect(17, 3, 1, 9, BOOK[1]);
    p.rect(8, 2, 2, 10, BOOK[1]);                                          // Rücken (BUCH_D)
    p.rect(2, 2, 6, 2, PAPER[3]).rect(10, 2, 6, 2, PAPER[3]).rect(2, 3, 6, 1, PAPER[2]).rect(10, 3, 6, 1, PAPER[2]);
    p.set(3, 5, BOOK[4]).set(4, 5, BOOK[4]);
    p.rect(3, 7, 3, 2, BOOK[3]).rect(12, 7, 3, 2, BOOK[3]);               // kleine Herzchen-Prägung
  }, BOOK);
  if (n === 1) s.part((p) => p.poly([[10, 3], [15, 0], [17, 1], [12, 3]], PAPER[3]).set(15, 1, PAPER[4]), PAPER);
  return s;
}
function knipsen() {
  const s = new Sprite(16, 16); // Pivot (8,0) = (F.x, F.headTop); Kamera ab y+3 -> HD 6
  s.part((p) => {
    p.rect(2, 4, 4, 2, CAM[2]).rect(2, 4, 4, 1, CAM[3]);
    p.rect(0, 6, 16, 10, CAM[2]).rect(0, 6, 16, 1, CAM[3]).rect(0, 6, 1, 10, CAM[3]);
    p.rect(1, 13, 14, 3, CAM[1]).rect(15, 7, 1, 9, CAM[1]);
  }, CAM);
  s.part((p) => {
    p.rect(6, 8, 6, 6, CAM[1]).rect(7, 9, 4, 4, GLASS[1]).rect(9, 11, 2, 2, GLASS[0]);
    p.set(7, 9, 'glint').set(8, 9, GLASS[3]);
  }, CAM);
  return s;
}
function konfetti(i) {
  const s = new Sprite(4, 4), A = KONF[i], B = KONF[(i + 2) % 5];
  s.rect(0, 0, 4, 2, A[2]).set(0, 0, A[3]).set(3, 1, A[1]);
  const bx = i % 2 ? 2 : 0;
  s.rect(bx, 2, 2, 2, B[2]).set(bx + 1, 3, B[1]);
  return s;
}
function iconKamera() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(4, 2, 5, 2, STEEL[2]).rect(4, 2, 5, 1, STEEL[3]);
    p.rect(1, 4, 12, 8, STEEL[2]).rect(1, 4, 12, 1, STEEL[3]).rect(1, 4, 1, 8, STEEL[3]);
    p.rect(1, 11, 12, 1, STEEL[1]).rect(12, 5, 1, 7, STEEL[1]);
    p.rect(10, 5, 2, 1, RAMPS.red[2]);
  }, STEEL);
  s.part((p) => { p.circle(7, 7.5, 2.6, GLASS[1]); p.rect(8, 8, 2, 2, GLASS[0]); p.set(6, 6, 'glint'); }, CAM);
  return s;
}
function iconFoto() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(1, 1, 12, 12, PAPER[3]).rect(12, 1, 1, 12, PAPER[2]).rect(1, 12, 12, 1, PAPER[2]);
    p.rect(3, 3, 8, 4, 'sky1').rect(3, 7, 8, 2, 'grass2').rect(3, 7, 8, 1, 'grass3');
    p.rect(8, 4, 2, 2, 'yellow2');
  }, 'inkSoft');
  return s;
}
function iconSticker() {
  const s = new Sprite(14, 14), P = RAMPS.pink;
  s.part((p) => {
    p.poly([[7, 0.5], [9, 5], [13.5, 5], [10, 8.2], [11.6, 13], [7, 10.2], [2.4, 13], [4, 8.2], [0.5, 5], [5, 5]], P[2]);
    p.shadeShape(P[2], P, { depth: 1, highlight: 1 });
    p.set(6, 4, 'glint');
  }, P);
  return s;
}

// ------------------------------------------------------------ Sticker

const STP = {   // Schlüssel aus STP -> [Grundton, Rampe für Licht/Schatten]
  r: ['red2', RAMPS.red], o: ['orange2', RAMPS.orange], O: ['hairRed2', RAMPS.hairRed], y: ['yellow2', RAMPS.yellow],
  g: ['green2', RAMPS.green], G: ['#3f8a48', ['#24553e', '#2c6648', '#3f8a48', '#459458', '#5aa845']],
  b: ['blue2', RAMPS.blue], B: ['#3f73b0', ['#2f3f78', '#2f5f9a', '#3f73b0', '#5b9bd5', '#8dc2ef']],
  l: ['glass2', RAMPS.glass], p: ['pink2', RAMPS.pink], P: ['lilac2', RAMPS.lilac], w: ['cream3', RAMPS.cream],
  k: ['ink', null], n: ['wood2', RAMPS.wood], N: ['#a8703f', ['#5e3a3c', '#6e4434', '#a8703f', '#c98b55', '#dfa772']],
  s: ['skin2', RAMPS.skin], c: ['cheek', null], e: ['steel2', RAMPS.steel],
  E: ['#6f6f7c', ['#2c2c3a', '#454760', '#6f6f7c', '#a3a3ad', '#d6d6de']], m: ['lamp2', RAMPS.lamp], t: ['teal2', RAMPS.teal],
};
const FOTO_STICKER = {
  kamera: '25c8E5352E3421r5666k6744B7822lb621y3616e',
  katze: '35a8o3322ob322o4411pb411p7522O5812ka812k7a21p1a21kda21k',
  mond: '6242y4438y6c42y3614y7411y7b11yc313yb431y5812o',
  herz: '24c4r3341r9341r38a2r5a62r7c21r4421p',
  sonne: '5566y4684y6448y7122o7d22o1722od722o3311oc311o3c11occ11o6711k9711k7921O',
  regenschirm: '25c2r34a1r5361r2721r6741rc721r5413pa413p7716N6c11N5b11Nca12b2b12bdd12b',
  schneeflocke: '712eb17e2b3322bb322b3b22bbb22b5522b9522b5922b9922b7722l',
  blume: '6143p3434pa434p6842p6444y7a25g9b32g4c32g',
  blatt: '5262o34a4o4883o6b42o731aO4631O9631O7d12N',
  bett: '1ae3n1815Ne815N5893b2832w2633s2531Na141Pc211Pb311Pa441P',
  stern: '7123y5462y15e2y37a2y4982y3b32yab32y2d21ycd21y6511w7722o',
  koffer: '25c9r6341N6411N9411N5519Na519N7822y3616p',
  note: '922aPb321Pc422P5a53P6d31P6a11p',
  ente: '38a5y8355yd522oa411k5942o2722y1de2b',
  baby: '34a9s32a2b2413bd413b5711ka711k4911cb911c7a21p',
  kuchen: '1de1e28c5p27c2w4911w9911w7324b7122o4621ra621r',
};
const FUND_STICKER = {
  muschel: '35a6p4481p6341p5b62p5516c8418cb515c6d41o',
  marienkaefer: '35a8r4481r4d81r5263k7529k4722ka722k5a22k9a22k6311w9311w',
  schmetterling: '1266P9266P2855p9855p732ak6112k9112k3422yb422y',
  kleeblatt: '3344g9344g3844g9844g6643g7721G8b14G',
  pilz: '24c4r4381r6241r4521w9422wc611w5866m6e41m',
  eis: '5962n6b42n7d22n35a4p4184t7021r6a11N',
  ballon: '4189b33a5b6a41b7b21b5322l8c13k',
  regenbogen: '24c2r1627rd627r4682y3825yb825y6842b5a23b9a23b0c53wbc53w',
  krone: '26c7y2323y7224yc323y4922r7922ba922g2cc1o',
  apfel: '35a8r4431r9431r4d81r7213N8232g4622c',
};
function parse(str) {
  const out = [];
  for (let i = 0; i + 4 < str.length; i += 5) out.push([parseInt(str[i], 36), parseInt(str[i + 1], 36), parseInt(str[i + 2], 36), parseInt(str[i + 3], 36), str[i + 4]]);
  return out;
}
/** Licht oben links und Schatten unten rechts je zusammenhängender Farbfläche (nur ab minSize Pixeln). */
function flaechenLicht(s, ramps, minSize = 20) {
  const done = new Uint8Array(s.w * s.h), jobs = [];
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const c = s.get(x, y);
    if (c === null || done[y * s.w + x] || !ramps.has(c)) continue;
    const comp = new Set(), st = [[x, y]];
    while (st.length) {
      const [a, b] = st.pop(), k = b * s.w + a;
      if (!s.inside(a, b) || done[k] || s.get(a, b) !== c) continue;
      done[k] = 1; comp.add(k); st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
    }
    if (comp.size >= minSize) jobs.push([c, comp]);
  }
  for (const [c, comp] of jobs) {
    const R = ramps.get(c), mid = R.indexOf(c), inC = (a, b) => s.inside(a, b) && comp.has(b * s.w + a);
    const set = [];
    for (const k of comp) {
      const a = k % s.w, b = (k - a) / s.w;
      if (!inC(a + 1, b) || !inC(a, b + 1)) set.push([a, b, R[Math.max(1, mid - 1)]]);
      else if (!inC(a - 1, b) || !inC(a, b - 1)) set.push([a, b, R[Math.min(4, mid + 1)]]);
    }
    for (const [a, b, col] of set) s.set(a, b, col);
  }
}
function stickerBild(str, grau) {
  const O = 2, body = new Sprite(36, 36), ramps = new Map();
  for (const [x, y, w, h, k] of parse(str)) {
    const [base, R] = STP[k];
    body.rect(O + 2 * x, O + 2 * y, 2 * w, 2 * h, base);
    if (R) ramps.set(body.get(O + 2 * x, O + 2 * y), R);
  }
  if (grau) {
    body.px = body.px.map((p) => (p === null ? null : '#d6d6de'));
    flaechenLicht(body, new Map([['#d6d6de', STEEL]]), 1);
    for (let i = 0; i < body.px.length; i++) if (body.px[i] === '#a3a3ad') body.px[i] = '#d6d6de';   // nur Licht, kein Schatten
  } else {
    flaechenLicht(body, ramps);
    // Augen (ink) bekommen einen Glanzpunkt, wenn sie mindestens 2×2 groß sind
    for (let y = 0; y < 35; y++) for (let x = 0; x < 35; x++) {
      if (body.get(x, y) === '#3b2a2a' && body.get(x + 1, y) === '#3b2a2a' && body.get(x, y + 1) === '#3b2a2a' && body.get(x - 1, y) !== '#3b2a2a' && body.get(x, y - 1) !== '#3b2a2a' && body.get(x + 1, y + 1) === '#3b2a2a') body.set(x, y, 'eyeHi');
    }
  }
  const s = body.clone();
  s.outline(grau ? STEEL[2] : PAPER[3], { diagonal: true });   // Schneiderand
  s.outline(grau ? STEEL[2] : PAPER[0]);                          // Kante
  s.blit(body);
  return s;
}
function fremdGrau() {
  const s = new Sprite(36, 36);
  s.rrect(6, 4, 24, 28, STEEL[2], 3).rrect(4, 6, 28, 24, STEEL[2], 3);
  s.rrect(8, 8, 20, 20, STEEL[3], 2).rect(8, 8, 20, 1, PAPER[4]).rect(8, 8, 1, 20, PAPER[4]);
  return s;
}

// ------------------------------------------------------------ Oberfläche

function buchUi() {
  const s = new Sprite(32, 26);
  s.part((p) => {
    p.rect(0, 0, 32, 26, BOOK[2]).rect(0, 0, 32, 2, BOOK[3]).rect(0, 0, 1, 26, BOOK[3]);
    p.rect(1, 2, 3, 22, BOOK[1]).rect(2, 3, 1, 19, BOOK[0]);
    p.rect(31, 1, 1, 25, BOOK[1]).rect(0, 25, 32, 1, BOOK[1]);
    p.rect(4, 22, 26, 2, PAPER[3]).rect(4, 23, 26, 1, PAPER[1]);
    p.set(5, 0, BOOK[4]).set(6, 0, BOOK[4]);
  }, BOOK);
  s.part((p) => { p.rect(10, 6, 12, 10, PAPER[3]); kinderbild(p, 12, 8, 8, 6); p.rect(20, 8, 1, 6, PAPER[2]); }, PAPER);
  return s;
}
function jahreszeit(n) {
  const s = new Sprite(12, 18); // Pivot (1,1) = (bx, by)
  if (n === 0) {   // Frühling: Blume
    s.rect(5, 7, 2, 10, RAMPS.green[1]).rect(5, 7, 1, 10, RAMPS.green[2]).rect(7, 11, 2, 2, RAMPS.green[2]);
    s.part((p) => { p.circle(5.5, 4, 2.6, RAMPS.pink[2]); p.set(4, 2, RAMPS.pink[3]).set(6, 5, RAMPS.pink[1]); p.rect(5, 3, 2, 2, 'yellow2'); }, RAMPS.pink);
  } else if (n === 1) {   // Sommer: Sonne
    s.circle(5.5, 7.5, 4.3, RAMPS.yellow[2]);
    s.shadeEllipse(5.5, 7.5, 4.3, 4.3, RAMPS.yellow, { min: 2 });
    s.outline(RAMPS.yellow[1]);
  } else if (n === 2) {   // Herbst: Blatt
    s.line(3, 15, 5, 12, RAMPS.wood[1]).line(4, 15, 6, 12, RAMPS.wood[1]);
    s.part((p) => {
      p.poly([[5, 12.5], [2, 9], [3, 5], [7, 2], [11, 1], [10.5, 6], [8.5, 10]], RAMPS.orange[2]);
      p.shadeShape(RAMPS.orange[2], RAMPS.orange, { depth: 1 });
      p.line(5, 11, 9, 4, RAMPS.orange[1]).set(6, 7, RAMPS.orange[1]).set(8, 8, RAMPS.orange[1]);
      p.set(5, 4, RAMPS.orange[4]);
    }, RAMPS.orange);
  } else {   // Winter: Schneeflocke
    const B = RAMPS.blue;
    s.rect(5, 1, 2, 14, B[2]).rect(1, 7, 10, 2, B[2]);
    s.line(2, 3, 9, 12, B[1]).line(9, 3, 2, 12, B[1]);
    s.rect(4, 2, 4, 1, B[2]).rect(4, 13, 4, 1, B[2]).set(5, 7, B[4]).set(6, 8, B[3]);
  }
  return s;
}

// ------------------------------------------------------------ Bildinhalt großer Fotos

/** Motiv-Frame: L/T = Ausdehnung links/oben vom Bezugspunkt in log. px, W×H log. Größe; 1 HD-px Rand. */
function motiv(name, L, T, W, H, fn, outline = 'auto') {
  const m = 1, s = new Sprite(2 * W + 2 * m, 2 * H + 2 * m);
  const X = (dx) => m + 2 * (dx + L), Y = (dy) => m + 2 * (dy + T);
  fn(s, X, Y);
  put('album:motiv.' + name, s, { pivot: { x: X(0), y: Y(0) } });
}
// Rechteck in logischen Koordinaten relativ zum Bezugspunkt
const RL = (s, X, Y) => (dx, dy, w, h, c) => s.rect(X(dx), Y(dy), 2 * w, 2 * h, c);

function motive() {
  const L = RAMPS.leaf, Wd = WOOD, Wn = RAMPS.walnut;
  motiv('baum', 7, 25, 15, 25, (s, X, Y) => {
    const r = RL(s, X, Y);
    s.part((p) => { RL(p, X, Y)(-1, -9, 3, 9, Wn[2]); p.rect(X(-1), Y(-9), 2, 18, Wn[3]).rect(X(1), Y(-9), 2, 18, Wn[1]); }, Wn);
    s.part((p) => {
      p.ellipse(X(0) + 1, Y(-16), 15, 12, L[2]).ellipse(X(0) - 6, Y(-14), 9, 9, L[2]).ellipse(X(0) + 8, Y(-14), 8, 9, L[2]);
      p.ellipse(X(0), Y(-21), 10, 8, L[2]);
      p.shadeShape(L[2], L, { depth: 2, highlight: 1 });
      p.ellipse(X(-4), Y(-20), 3, 2, L[3]).set(X(-5), Y(-21), L[4]);
      p.ellipse(X(3), Y(-14), 2, 1.5, L[3]);
      p.rect(X(-6), Y(-11), 2, 1, L[1]).rect(X(5), Y(-10), 2, 1, L[1]);
    }, L);
    r(-3, -14, 1, 1, 'red2'); r(4, -19, 1, 1, 'red2'); s.set(X(-3), Y(-14), 'red4');
  });
  motiv('blume', 1, 9, 3, 9, (s, X, Y) => {
    s.rect(X(0), Y(-6), 2, 12, RAMPS.green[1]).rect(X(0), Y(-6), 1, 12, RAMPS.green[2]);
    s.rect(X(1), Y(-3), 2, 2, RAMPS.green[2]).set(X(1) + 1, Y(-3), RAMPS.green[3]);
    s.part((p) => { p.circle(X(0) + 1, Y(-8) + 0.5, 2.6, RAMPS.pink[2]); p.set(X(-1) + 1, Y(-9) + 1, RAMPS.pink[3]); p.rect(X(0), Y(-8), 2, 2, 'yellow2'); }, RAMPS.pink);
  });
  motiv('pflanze', 2, 9, 5, 9, (s, X, Y) => {
    s.rect(X(0), Y(-6), 2, 12, RAMPS.green[1]);
    s.part((p) => { p.ellipse(X(0) + 1, Y(-7) + 0.5, 4.5, 3.6, L[1]); p.shadeShape(L[1], ['#24553e', '#24553e', L[1], L[2], L[3]], { depth: 1 }); }, L);
  });
  motiv('sofa', 11, 9, 22, 9, (s, X, Y) => {
    const Co = RAMPS.coral;
    s.rect(X(-10), Y(-1), 4, 2, Wn[1]).rect(X(8), Y(-1), 4, 2, Wn[1]);
    s.part((p) => { p.rrect(X(-10), Y(-9), 40, 10, Co[2], 2); p.shadeShape(Co[2], Co, { depth: 1 }); p.rect(X(0), Y(-8), 1, 8, Co[1]); }, Co);
    s.part((p) => { p.rrect(X(-11), Y(-5), 44, 8, Co[1], 1); p.rect(X(-11) + 1, Y(-5), 42, 2, Co[2]).rect(X(-11) + 2, Y(-5), 6, 1, Co[3]); p.rect(X(-1), Y(-3), 1, 6, Co[0]); }, Co);
  });
  motiv('bett', 12, 9, 23, 9, (s, X, Y) => {
    s.part((p) => { p.rect(X(-11), Y(-4), 44, 8, Wd[2]).rect(X(-11), Y(-4), 44, 1, Wd[3]).rect(X(-11), Y(-1), 44, 2, Wd[1]); }, Wd);
    s.part((p) => { p.rrect(X(-10), Y(-6), 40, 5, '#d3d3e2', 1); p.rect(X(-10) + 1, Y(-6), 38, 1, '#eeeef4'); p.pattern(X(-8), Y(-5), 34, 3, 'blue3', { kind: 'dots', step: 4, only: '#d3d3e2' }); }, SNOW);
    s.part((p) => { p.rrect(X(-10), Y(-8), 10, 4, PAPER[3], 1); p.set(X(-10) + 1, Y(-8), PAPER[4]); }, PAPER);
    s.part((p) => { p.rect(X(-12), Y(-9), 4, 18, Wd[1]).rect(X(-12), Y(-9), 1, 18, Wd[2]); }, Wd);
  });
  motiv('wanne', 9, 7, 18, 7, (s, X, Y) => {
    s.rect(X(-8), Y(-1), 4, 2, STEEL[1]).rect(X(6), Y(-1), 4, 2, STEEL[1]);
    s.part((p) => {
      p.rrect(X(-9), Y(-7), 36, 12, SNOW[2], 2); p.shadeShape(SNOW[2], SNOW, { depth: 1 });
      p.rect(X(-8), Y(-6), 32, 4, GLASS[2]).rect(X(-8), Y(-6), 32, 1, GLASS[3]).set(X(-6), Y(-5), 'glint');
    }, SNOW);
  });
  const tisch = (s, X, Y, w2) => {
    s.part((p) => { p.rect(X(-w2 + 1), Y(-6), 2, 12, Wd[1]).rect(X(w2 - 2), Y(-6), 2, 12, Wd[1]); }, Wd);
    s.part((p) => { p.rect(X(-w2), Y(-8), 4 * w2, 4, Wd[2]).rect(X(-w2), Y(-8), 4 * w2, 1, Wd[3]).rect(X(-w2), Y(-6) + 1, 4 * w2, 1, Wd[1]); }, Wd);
  };
  motiv('tisch', 10, 8, 20, 8, (s, X, Y) => tisch(s, X, Y, 10));
  motiv('schaukel', 8, 19, 16, 19, (s, X, Y) => {
    s.part((p) => { p.rect(X(-8), Y(-18), 2, 36, Wd[1]).rect(X(7), Y(-18), 2, 36, Wd[1]).rect(X(-8), Y(-18), 1, 36, Wd[2]); }, Wd);
    s.part((p) => { p.rect(X(-8), Y(-19), 32, 2, Wd[2]).rect(X(-8), Y(-19), 32, 1, Wd[3]); }, Wd);
    s.rect(X(-3), Y(-18), 1, 22, STEEL[1]).rect(X(2), Y(-18), 1, 22, STEEL[1]);
    s.part((p) => { p.rect(X(-4), Y(-7), 16, 2, RAMPS.red[2]).rect(X(-4), Y(-7), 16, 1, RAMPS.red[3]); }, RAMPS.red);
  });
  motiv('kuchen', 9, 18, 18, 18, (s, X, Y) => {
    tisch(s, X, Y, 9);
    s.part((p) => {
      p.rect(X(-5), Y(-14), 20, 12, RAMPS.pink[2]).rect(X(-5), Y(-14), 20, 4, PAPER[3]);
      p.rect(X(-5), Y(-10), 20, 1, PAPER[3]).set(X(-3), Y(-10) + 1, PAPER[3]).set(X(1), Y(-10) + 1, PAPER[3]).set(X(3), Y(-10) + 1, PAPER[3]); // Zuckerguss tropft
      p.rect(X(5) - 1, Y(-10), 1, 4, RAMPS.pink[1]).rect(X(-5), Y(-10) + 1, 1, 3, RAMPS.pink[3]).rect(X(-5), Y(-8) - 1, 20, 1, RAMPS.pink[1]);
      p.set(X(-3), Y(-9), 'red2').set(X(2), Y(-9) + 1, 'yellow2').set(X(0), Y(-10) + 1, 'blue2').set(X(-1) + 1, Y(-8) - 2, 'green2');
    }, RAMPS.pink);
    [['blue2', -3], ['yellow2', 0], ['green2', 3]].forEach(([c, dx]) => {
      s.rect(X(dx), Y(-17), 2, 6, c).set(X(dx), Y(-17), 'cream3');
      s.rect(X(dx), Y(-18), 2, 2, 'orange2').set(X(dx), Y(-18), 'yellow3');
    });
  });
  motiv('wiege', 9, 11, 18, 11, (s, X, Y) => {
    const P = RAMPS.pink;
    s.part((p) => { p.rect(X(-9), Y(-2), 36, 4, Wd[2]).rect(X(-9), Y(-2), 36, 1, Wd[3]); p.rect(X(-9), Y(-1) + 1, 36, 1, Wd[1]); }, Wd);
    s.part((p) => {   // Babykopf (Punktaugen 2×2 ohne Glanz, plan §3.2)
      p.ellipse(X(-1) + 1, Y(-10) + 1, 5, 3.6, RAMPS.skin[2]); p.set(X(-2), Y(-11), RAMPS.skin[3]);
      p.rect(X(-2), Y(-10), 2, 2, 'eye').rect(X(1), Y(-10), 2, 2, 'eye');
      p.set(X(-3), Y(-9) + 1, 'cheek').set(X(2) + 1, Y(-9) + 1, 'cheek');
      p.rect(X(-3), Y(-12) + 1, 4, 1, 'hairBrown2');
    }, RAMPS.skin);
    s.part((p) => {
      p.rrect(X(-8), Y(-9), 32, 14, P[4], 2); p.rect(X(-8), Y(-9), 32, 2, P[3]); p.rect(X(-8) + 1, Y(-3), 30, 1, P[3]);
      p.pattern(X(-7), Y(-7), 28, 8, P[3], { kind: 'dots', step: 4, only: P[4] });
    }, P);
  });
  motiv('koffer', 6, 11, 12, 11, (s, X, Y) => {
    s.part((p) => { p.rect(X(-2), Y(-11), 8, 2, Wn[1]).rect(X(-1), Y(-10), 6, 1, null); }, Wn);
    s.part((p) => {
      p.rrect(X(-6), Y(-9), 24, 18, RAMPS.red[2], 2); p.shadeShape(RAMPS.red[2], RAMPS.red, { depth: 1 });
      p.rect(X(-6), Y(-5), 24, 2, Wd[1]).rect(X(-6), Y(-5), 24, 1, Wd[2]);
      p.rect(X(-1), Y(-6), 2, 4, GOLD[2]).set(X(-1), Y(-6), GOLD[4]);
    }, RAMPS.red);
  });
  motiv('herz', 6, 0, 12, 8, (s, X, Y) => {
    s.part((p) => {
      p.circle(X(-3), Y(2) - 0.5, 5.2, HEART[2]).circle(X(3), Y(2) - 0.5, 5.2, HEART[2]);
      p.poly([[X(-6), Y(2)], [X(6), Y(2)], [X(0), Y(8)]], HEART[2]);
      p.shadeShape(HEART[2], HEART, { depth: 2 });
      p.rect(X(-5), Y(1), 3, 2, HEART[4]).set(X(-5), Y(1) + 2, HEART[3]);
    }, HEART);
  });
  for (let i = 0; i < 5; i++) {
    motiv('wimpel.' + i, 0, 0, 4, 3, (s, X, Y) => {
      const K = KONF[i];
      s.part((p) => { p.poly([[X(0), Y(0)], [X(4), Y(0)], [X(2) + 0.5, Y(3)]], K[2]); p.rect(X(0), Y(0), 8, 1, K[3]); }, K);
      s.rect(X(0) - 1, Y(0) - 1, 10, 1, WOOD[1]);   // Schnur
    });
  }
  motiv('schneemann', 5, 21, 10, 21, (s, X, Y) => {
    for (const [cy, r] of [[-4, 5], [-11, 4], [-16.5, 3]]) {
      s.part((p) => { p.shadeEllipse(X(0), Y(cy), 2 * r - 0.3, 2 * r - 0.6, SNOW, { min: 1 }); }, SNOW);
    }
    s.rect(X(-2), Y(-17), 2, 2, 'eye').rect(X(1), Y(-17), 2, 2, 'eye').set(X(-2), Y(-17), 'eyeHi').set(X(1), Y(-17), 'eyeHi');
    s.rect(X(0), Y(-16), 4, 2, 'orange2').set(X(0), Y(-16), 'orange3');
    s.set(X(-1), Y(-14), 'eye').set(X(0), Y(-14) + 1, 'eye').set(X(1), Y(-14) + 1, 'eye').set(X(2), Y(-14), 'eye');
    s.rect(X(0), Y(-10), 2, 2, 'red2').rect(X(0), Y(-7), 2, 2, 'red2');
    s.part((p) => { p.rect(X(-3), Y(-21), 12, 4, RAMPS.red[2]).rect(X(-3), Y(-21), 12, 1, RAMPS.red[3]).rect(X(-4), Y(-19), 14, 2, RAMPS.red[1]); }, RAMPS.red);
  });
  motiv('messlatte', 1, 30, 3, 30, (s, X, Y) => {
    const Yw = RAMPS.yellow;
    s.part((p) => {
      p.rect(X(-1), Y(-30), 6, 60, Yw[2]).rect(X(-1), Y(-30), 1, 60, Yw[3]).rect(X(2) - 1, Y(-30), 1, 60, Yw[1]);
      for (let i = 1; i < 6; i++) p.rect(X(-1), Y(-i * 5), 4, 2, Yw[0]);
      for (let i = 1; i < 6; i++) p.rect(X(-1), Y(-i * 5) + 5, 2, 1, Yw[1]);
    }, Yw);
  });
  const lampe = (an) => (s, X, Y) => {
    s.rect(X(0), Y(-15), 2, 30, STEEL[1]).rect(X(0), Y(-15), 1, 30, STEEL[2]);
    s.part((p) => p.rect(X(-2), Y(-1), 10, 2, STEEL[1]).rect(X(-2), Y(-1), 10, 1, STEEL[2]), STEEL);
    const S = RAMPS.skinTan, Lp = RAMPS.lamp;
    s.part((p) => {
      p.poly([[X(-3), Y(-21)], [X(4) + 1, Y(-21)], [X(5) + 1, Y(-15)], [X(-4), Y(-15)]], S[3]);
      p.shadeShape(S[3], S, { depth: 1 });
      p.rect(X(-4), Y(-16), 18, 2, an ? Lp[2] : S[2]);
      if (an) p.rect(X(-3), Y(-16) + 1, 14, 1, Lp[3]);
    }, S);
    if (an) s.rect(X(-2), Y(-15), 10, 1, Lp[1]).set(X(-3), Y(-15), Lp[2]).set(X(5), Y(-15), Lp[2]);
  };
  motiv('lampe', 4, 21, 9, 21, lampe(false));
  motiv('lampe.an', 4, 21, 9, 21, lampe(true));
  motiv('fernseher', 5, 9, 10, 9, (s, X, Y) => {
    s.part((p) => {
      p.rect(X(-5), Y(-9), 20, 18, '#3f3f52').rect(X(-5), Y(-9), 20, 1, '#5a5d72');
      p.rect(X(-4), Y(-8), 16, 14, '#454760').rect(X(-4), Y(-8), 16, 1, 'night3');
      p.set(X(-3), Y(-7), 'night4').set(X(-2), Y(-7), 'night4').set(X(-3), Y(-6), 'night4');
      p.rect(X(3), Y(-1), 2, 1, 'green2');
    }, CAM);
  });
  // Große Momente (Requisite des Moment-Fotos): fertiges Haus, Krone auf Kissen, Robbe mit Ball, kleine Bühne
  motiv('haus', 14, 30, 28, 30, (s, X, Y) => {
    const Wa = RAMPS.cream, Ro = RAMPS.roof, Br = RAMPS.brick;
    s.part((p) => { p.rect(X(6), Y(-26), 6, 8, Br[2]).rect(X(6), Y(-26), 6, 1, Br[3]).rect(X(6) - 1, Y(-27), 8, 2, Br[1]); }, Br);
    s.part((p) => {
      p.rect(X(-12), Y(-16), 48, 32, Wa[3]); p.rect(X(-12), Y(-16), 48, 2, Wa[2]).rect(X(-12), Y(-1), 48, 2, Wa[2]);
      p.rect(X(-12), Y(-16), 1, 32, Wa[4]);
    }, Wa);
    s.part((p) => {
      p.poly([[X(-14), Y(-15)], [X(14), Y(-15)], [X(0) + 1, Y(-28)]], Ro[2]);
      p.shadeShape(Ro[2], Ro, { depth: 1 });
      p.rect(X(-14), Y(-16), 56, 2, Ro[1]);
    }, Ro);
    s.part((p) => {   // Tür mit Knauf
      p.rrect(X(-2), Y(-9), 8, 18, Wd[2], 1); p.rect(X(-2) + 1, Y(-9) + 1, 6, 1, Wd[3]); p.set(X(1), Y(-4), GOLD[3]);
    }, Wd);
    for (const fx of [-9, 4]) {   // Fenster mit Blumenkasten
      s.part((p) => { p.rect(X(fx), Y(-12), 10, 8, GLASS[2]).rect(X(fx), Y(-12), 10, 1, GLASS[3]).rect(X(fx) + 4, Y(-12), 1, 8, Wn[2]).set(X(fx) + 1, Y(-11), 'glint'); }, Wn);
      s.rect(X(fx) - 1, Y(-8), 12, 2, Wd[1]).set(X(fx) + 1, Y(-9), 'pink2').set(X(fx) + 5, Y(-9), 'yellow2').set(X(fx) + 8, Y(-9), 'pink2');
    }
    s.part((p) => { p.rect(X(0), Y(-27) - 4, 1, 6, Wn[1]); p.poly([[X(0) + 1, Y(-27) - 4], [X(3), Y(-27) - 2], [X(0) + 1, Y(-27)]], RAMPS.yellow[2]); }, Wn);
  });
  motiv('krone', 8, 13, 16, 13, (s, X, Y) => {
    const Ki = RAMPS.lilac;
    s.part((p) => {
      p.rrect(X(-7), Y(-5), 28, 10, Ki[2], 3); p.shadeShape(Ki[2], Ki, { depth: 1 });
      p.rect(X(-7), Y(-1), 2, 2, GOLD[2]).rect(X(6) + 1, Y(-1), 2, 2, GOLD[2]);
    }, Ki);
    s.part((p) => {
      p.rect(X(-5), Y(-9), 20, 6, GOLD[2]).rect(X(-5), Y(-9), 20, 1, GOLD[3]).rect(X(-5), Y(-5) + 1, 20, 1, GOLD[1]);
      for (const zx of [-5, -1, 3]) p.poly([[X(zx), Y(-9)], [X(zx + 2), Y(-9)], [X(zx + 1), Y(-13)]], GOLD[2]);
      p.circle(X(-4), Y(-13), 1.2, GOLD[3]).circle(X(0), Y(-13), 1.2, GOLD[3]).circle(X(4), Y(-13), 1.2, GOLD[3]);
      p.rect(X(-3), Y(-8), 2, 2, 'red2').rect(X(0) - 1, Y(-8), 2, 2, 'blue2').rect(X(3) - 1, Y(-8), 2, 2, 'green2');
      p.set(X(-5) + 1, Y(-9) + 1, GOLD[4]);
    }, GOLD);
  });
  motiv('robbe', 9, 23, 18, 23, (s, X, Y) => {
    const C2 = RAMPS.charcoal, Rb = [C2[2], C2[3], C2[4], STEEL[3], STEEL[4]], Bl = RAMPS.blue;   // Robbengrau
    s.part((p) => { p.rect(X(-8), Y(-4), 32, 8, Bl[2]).rect(X(-8), Y(-4), 32, 1, Bl[3]).rect(X(-8), Y(-1), 32, 2, Bl[1]); p.rect(X(-2), Y(-3), 2, 2, 'yellow3').rect(X(4), Y(-3), 2, 2, 'yellow3'); }, Bl);
    s.part((p) => {   // Robbe sitzt aufrecht auf dem Podest, Kopf hoch, freundliches Gesicht
      p.ellipse(X(-1), Y(-8), 10, 7, Rb[2]);
      p.ellipse(X(1), Y(-13), 7, 6, Rb[2]);
      p.ellipse(X(2), Y(-17), 6.5, 5.5, Rb[2]);
      p.ellipse(X(-6), Y(-5), 4, 2.4, Rb[2]);
      p.shadeShape(Rb[2], Rb, { depth: 1, highlight: 1 });
      p.ellipse(X(0), Y(-9), 4, 4, Rb[3]);
      p.ellipse(X(5), Y(-16) + 1, 3.4, 2.6, Rb[3]);
    }, Rb);
    s.part((p) => { p.ellipse(X(3), Y(-7), 3, 2, Rb[1]); }, Rb);   // Flosse vorn
    s.rect(X(2), Y(-19), 2, 2, 'eye').set(X(2), Y(-19), 'eyeHi');
    s.rect(X(6) + 1, Y(-17), 2, 2, Rb[0]);
    s.set(X(4), Y(-15), Rb[0]).rect(X(4) + 1, Y(-15) + 1, 3, 1, Rb[0]).set(X(3), Y(-16) + 1, 'cheek');
    s.part((p) => {   // Ball auf der Nase
      p.circle(X(7), Y(-21), 3.6, RAMPS.red[2]);
      p.rect(X(7) - 1, Y(-23) + 1, 2, 7, 'yellow2').rect(X(5) + 1, Y(-21), 7, 1, 'blue2');
      p.set(X(6), Y(-22), 'white');
    }, RAMPS.red);
  });
  motiv('buehne', 15, 28, 30, 28, (s, X, Y) => {
    const Vh = RAMPS.red;
    s.part((p) => { p.rect(X(-15), Y(-6), 60, 12, Wd[2]).rect(X(-15), Y(-6), 60, 2, Wd[3]).rect(X(-15), Y(-1), 60, 2, Wd[1]); }, Wd);
    for (const vx of [-15, 9]) {
      s.part((p) => {
        p.rect(X(vx), Y(-25), 12, 19 * 2, Vh[2]);
        for (let i = 0; i < 3; i++) p.rect(X(vx) + 2 + i * 4, Y(-25), 1, 38, Vh[1]);
        p.rect(X(vx), Y(-25), 12, 1, Vh[3]);
        p.rect(X(vx) + (vx < 0 ? 9 : 0), Y(-12), 3, 2, GOLD[2]);
      }, Vh);
    }
    s.part((p) => {
      p.rect(X(-15), Y(-28), 60, 6, Vh[2]).rect(X(-15), Y(-28), 60, 1, Vh[3]);
      for (let i = 0; i < 6; i++) p.circle(X(-13 + i * 5) + 2, Y(-25) + 1, 2.4, Vh[2]);
      p.rect(X(-15), Y(-26), 60, 1, GOLD[2]);
    }, Vh);
    s.part((p) => { p.poly([[X(0), Y(-27) - 2], [X(1) + 1, Y(-28)], [X(1), Y(-26)], [X(-1) + 1, Y(-26)], [X(-1), Y(-28)]], RAMPS.yellow[2]); }, RAMPS.yellow);
  });
  // Himmel
  motiv('sonne', 1, 1, 8, 8, (s, X, Y) => {
    const Yw = RAMPS.yellow;
    s.shadeEllipse(X(3), Y(3), 5.6, 5.6, Yw, { min: 2 });
    s.rect(X(-1), Y(2), 2, 4, Yw[2]).rect(X(6), Y(2), 2, 4, Yw[2]).rect(X(2), Y(-1), 4, 2, Yw[2]).rect(X(2), Y(6), 4, 2, Yw[2]);
    s.set(X(0), Y(0), Yw[3]).set(X(5) + 1, Y(0), Yw[3]).set(X(0), Y(5) + 1, Yw[3]).set(X(5) + 1, Y(5) + 1, Yw[3]);
  });
  motiv('mond', 0, 0, 6, 9, (s, X, Y) => {
    const Lp = RAMPS.lamp;
    s.ellipse(X(3) - 0.5, Y(4.5) - 0.5, 5.6, 8.6, Lp[2]);
    s.ellipse(X(5), Y(3) - 1, 4.8, 7.2, null);
    s.shadeShape(Lp[2], Lp, { depth: 1, highlight: 1, min: 1 });
  });
  const wolke = (grau, w1, w2, d2) => (s, X, Y) => {
    const Wc = grau ? ['#8a7d80', '#a3a3ad', '#d6d6de', '#eeeef4', '#fffaf2'] : ['#b4e3ff', '#d4f1ff', '#fffaf2', '#ffffff', '#ffffff'];
    s.rrect(X(0), Y(0), 2 * w1, 12 - (w1 < 25 ? 2 : 0), Wc[2], 3);
    s.ellipse(X(d2) + w2, Y(0) - 1, w2, 4, Wc[2]);
    s.rect(X(0) + 2, Y(0) + (w1 < 25 ? 8 : 10) - 1, 2 * w1 - 4, 1, Wc[1]);
    s.rect(X(d2) + 2, Y(-3) + 1, 6, 1, Wc[3]);
  };
  motiv('wolke.gross', 0, 3, 27, 9, wolke(false, 27, 12, 6));
  motiv('wolke.klein', 0, 3, 22, 8, wolke(false, 22, 10, 4));
  motiv('wolke.gross.grau', 0, 3, 27, 9, wolke(true, 27, 12, 6));
  motiv('wolke.klein.grau', 0, 3, 22, 8, wolke(true, 22, 10, 4));
  const fenster = (nacht) => (s, X, Y) => {
    const Gl = nacht ? RAMPS.night : GLASS;
    s.part((p) => {
      p.rect(X(0), Y(0), 36, 32, Wn[2]).rect(X(0), Y(0), 36, 1, Wn[3]).rect(X(0), Y(0), 1, 32, Wn[3]);
      p.rect(X(1), Y(1), 32, 28, nacht ? Gl[1] : Gl[2]);
      p.rect(X(8), Y(1), 2, 28, Wn[2]);
      if (nacht) { p.set(X(4), Y(4), 'lightWarm').set(X(12), Y(3), 'lightWarm'); p.rect(X(13), Y(8), 3, 3, 'lamp2'); }
      else { p.set(X(2), Y(2), 'glint').set(X(2) + 1, Y(2), 'glass3').set(X(2), Y(2) + 1, 'glass3'); p.rect(X(10), Y(9), 6, 1, 'glass3'); }
    }, Wn);
  };
  motiv('fenster', 0, 0, 18, 16, fenster(false));
  motiv('fenster.nacht', 0, 0, 18, 16, fenster(true));
  const haenge = (an) => (s, X, Y) => {
    s.rect(X(0), Y(0), 2, 10, 'inkSoft');
    const S = RAMPS.skinTan, Lp = RAMPS.lamp;
    s.part((p) => {
      p.poly([[X(-3), Y(5)], [X(4), Y(5)], [X(6), Y(9)], [X(-5), Y(9)]], S[3]);
      p.shadeShape(S[3], S, { depth: 1 });
      p.rect(X(-5), Y(8), 22, 2, an ? Lp[2] : S[2]);
    }, S);
  };
  motiv('haengelampe', 5, 0, 11, 9, haenge(false));
  motiv('haengelampe.an', 5, 0, 11, 9, haenge(true));
}

// ------------------------------------------------------------ Blatt

put('album:fotorahmen', fotorahmen(), { logical: [14, 11] });
put('album:fotorahmen.glanz', rahmenGlanz(), { logical: [14, 11] });
put('album:fotowand', fotowand(), { logical: [26, 18] });
put('album:fotowand.kork', kork(), { logical: [26, 18] });
put('album:fotowand.karte', karteMini(false), { pivot: { x: 0, y: 0 } });
put('album:fotowand.karte.gold', karteMini(true), { pivot: { x: 0, y: 0 } });
['rot', 'gelb', 'blau'].forEach((n, i) => put('album:fotowand.nadel.' + n, nadel(KONF[i]), { pivot: { x: 1, y: 1 } }));
put('album:fotoalbum.zu', fotoalbumZu(), { logical: [14, 10] });
put('album:fotoalbum.offen', fotoalbumOffen(), { pivot: { x: 4, y: 20 } });
put('album:stativ', stativ(false), { logical: [12, 22] });
put('album:stativ.an.0', stativ(true), { tag: 'album:stativ.an', duration: 250, logical: [12, 22] });
put('album:stativ.an.1', stativ(false), { tag: 'album:stativ.an', duration: 250, logical: [12, 22] });
for (let t = 0; t < 4; t++) put('album:stickerfund.' + t, stickerfund(t), { tag: 'album:stickerfund', duration: 500, pivot: { x: 0, y: 18 } });

put('pose.album:blaettern.over.0', blaettern(0), { tag: 'pose.album:blaettern.over', duration: 667, pivot: { x: 8, y: 0 } });
put('pose.album:blaettern.over.1', blaettern(1), { tag: 'pose.album:blaettern.over', duration: 667, pivot: { x: 8, y: 0 } });
put('pose.album:knipsen.over', knipsen(), { pivot: { x: 8, y: 0 } });

for (let i = 0; i < 5; i++) put('p.album:konfetti.' + i, konfetti(i), { pivot: { x: 0, y: 0 } });
put('icon.album:kamera', iconKamera());
put('icon.album:foto', iconFoto());
put('icon.album:sticker', iconSticker());

for (const [n, str] of Object.entries({ ...FOTO_STICKER, ...FUND_STICKER })) {
  put('sticker.album:' + n, stickerBild(str, false), { pivot: { x: 2, y: 2 } });
  put('sticker.album:' + n + '.grau', stickerBild(str, true), { pivot: { x: 2, y: 2 } });
}
put('sticker.album:fremd.grau', fremdGrau(), { pivot: { x: 2, y: 2 } });

for (const gold of [false, true]) {
  const g = gold ? '.gold' : '';
  put('ui.album:polaroid.flug' + g, karte(60, 54, [4, 4, 52, 40], gold), { pivot: { x: 0, y: 0 } });
  put('ui.album:polaroid.kachel' + g, karte(80, 72, [4, 4, 72, 54], gold), { pivot: { x: 0, y: 0 } });
  put('ui.album:polaroid.gross' + g, karte(304, 256, [8, 8, 288, 216], gold, 4), { pivot: { x: 0, y: 0 } });
}
put('ui.album:buch', buchUi(), { pivot: { x: 0, y: 0 } });
['fruehling', 'sommer', 'herbst', 'winter'].forEach((n, i) => put('ui.album:jahreszeit.' + n, jahreszeit(i), { pivot: { x: 1, y: 1 } }));

motive();

const out = sheet.write(artDir(import.meta.url));
console.log(`${count} Frames`);
if (process.argv.includes('--vorschau')) {   // Prüfbögen je Gruppe (nicht nach art/)
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const pick = (f) => sheet.items.filter((i) => f(i.name)).map((i) => i.sprite);
  const bogen = (n, list, o) => console.log('Vorschau: ' + contactSheet(join(dir, `album-${n}.png`), list, { night: true, ...o }));
  bogen('typen', pick((n) => /^(album:(foto|stativ|sticker)|pose\.)/.test(n)), { scale: 4, cols: 5 });
  bogen('klein', pick((n) => /^(p\.|icon\.|ui\.album:(jahreszeit|buch))/.test(n)), { scale: 6, cols: 7 });
  bogen('sticker', pick((n) => n.startsWith('sticker.')), { scale: 3, cols: 9, floor: false, bg: '#e8d6f0' });
  bogen('motive', pick((n) => n.startsWith('album:motiv.')), { scale: 4, cols: 8, bg: '#d4f1ff' });
  bogen('karten', pick((n) => /polaroid\.(flug|kachel)/.test(n)), { scale: 3, cols: 4, floor: false });
  bogen('gross', pick((n) => /polaroid\.gross/.test(n)), { scale: 1, cols: 2, floor: false });
}
