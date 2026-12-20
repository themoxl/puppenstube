// HD-Grafik für das Pack „Feengarten“ (zauber, src/packs/24-zauber.js), plan/04 H2 Teil 1.
// Start: node src/packs/24-zauber/art-src/zauber.mjs [--vorschau]   -> ../art/zauber.png + zauber.json
// Erste Fassung = HD-Nachbau der heutigen draw-Funktionen (gleiche Silhouette, gleiche Farben in der
// Rampenmitte), mit Material-Rampen, farbigen Umrissen, Licht oben links und Glanzpunkten.
//
// Bestand (Frame-Name -> Herkunft im Pack-Code). Logische Größe w×h -> Sprite 2w×2h; Pivot = Sprite-Pixel,
// das auf (x, y+h) fällt (Typen), auf F.handR (Hand-Dinge, Pose-Overlays) bzw. auf den Zeichenpunkt (Rest).
//   Typen
//   zauber:feentuer.zu            TYPES[TUER].draw, s.open<=0 und keine Feenzeit, Tag (Fenster lightWarm)
//   zauber:feentuer.zu.nacht      dto. night=true (Fenster LICHT)
//   zauber:feentuer.offen         s.open>0 ohne Feenzeit: Tür klappt nach links auf, Fee schaut heraus
//   zauber:feentuer.leer          feeZeit(S): Tür offen, Fee ist draußen (fliegt, render-Hook 'fee')
//   zauber:feentuer.schein.zu     leuchtenZeichnen (TUER, zu): Fensterchen leuchtet über dem Nachtschleier
//   zauber:feentuer.schein.offen  leuchtenZeichnen (TUER, offen + Fee schaut heraus): Öffnung ohne die Fee
//   zauber:feentuer.schein.leer   leuchtenZeichnen (TUER, Feenzeit): ganze Öffnung
//                                 alle 24×22 (Typ 10×10 + Türflügel 2 px links + Glöckchen 1 px oben), Pivot (4,22)
//   zauber:pilzkreis              TYPES[PILZ].draw ohne _glow (Ring im Gras = C.grassDark, Theme 'grasDunkel')
//   zauber:pilzkreis.leuchten.0-8 dto. nach Antippen: Pilze leuchten nacheinander (i*0,18 s, je 0,8 s), Tag
//   zauber:pilzkreis.schein       leuchtenZeichnen (PILZ): Tupfen und Hutspitzen leuchten nachts
//   zauber:wunschbrunnen          TYPES[BRUNNEN].draw ohne _glow
//   zauber:wunschbrunnen.leuchten.0-1  dto. _glow < 1,6 s: Wasser wechselt GLOW_B/GLOW_A (4 Hz), Tag
//                                 (der 35-%-Schleier über der Öffnung bleibt Code-overlay)
//   zauber:wunschbrunnen.schein   leuchtenZeichnen (BRUNNEN): Wasserlinie GLOW_B
//   zauber:kessel.<farbe>.0-2     TYPES[KESSEL].draw, s.farbe 0-4 = rosa, tuerkis, lila, gelb, gruen (TRANK);
//                                 Blubberblase an der Oberfläche als 3-Bild-Animation (Tag zauber:kessel.<farbe>);
//                                 die bunten Dampfwölkchen (globalAlpha) bleiben Code bzw. p.zauber:dampf.*
//   zauber:kessel.schein.<farbe>  leuchtenZeichnen (KESSEL): Oberfläche TRANK_H
//   zauber:mondblume.zu           TYPES[MOND].draw, Tag und s.open<=0: lila Knospe
//   zauber:mondblume.offen        night || s.open>0: offene Blüte
//   zauber:mondblume.schein       leuchtenZeichnen (MOND): Blüte LICHT, Mitte gelb
//   zauber:zauberstab             TYPES[STAB].draw ohne _glow
//   zauber:zauberstab.leuchten.0-1  dto. _glow < 1 s: Stern LICHT + Funkeln (eins 2 px über dem Rechteck),
//                                 24×24, Pivot (0,24)
//   zauber:regenbogenpony.steht.0-3  TYPES[PONY].draw, s._lauf=false; Schweif sw = round(sin(t*3)): 0, 1, 0, -1
//   zauber:regenbogenpony.lauf.0-1   s._lauf: Beinpaare 0/2 bzw. 1/3 angehoben (6 Hz)
//                                 alle 48×38 (Typ 24×18 + Ohr 1 px oben), Pivot (0,38); gezeichnet nach rechts,
//                                 nach links (s.dir<0) spiegelt der Kern (spriteOpts.flip im eigenen Rechteck),
//                                 der Hüpfer (_hop) ist spriteOpts.dy; das Nachtleuchten zeichnet dieselben Frames
//   Render-Hooks (Teile als Sprites, Bewegung/Alpha bleibt Code)
//   zauber:fee.flug.0-1           feeZeichnen: Fee 6 px, Flügel unten/oben (4 Hz); 18×18, Pivot (9,16) = (x,y);
//                                 Schein (16 %) und Glitzerspur bleiben Code
//   zauber:regenbogen             bogenZeichnen (BOGEN-Tabelle, 6 Bänder, Radius 18): 72×36, Pivot (36,36) = (e.x,e.y)
//   zauber:riesenblume.<farbe>    blumeZeichnen: Blütenkopf, RIESEN = rosa, lila, gelb, rot, blau; 12×12,
//                                 Pivot (5,9) = Stängelspitze (fx, by-hh); Stängel (Höhe wächst) bleibt Code
//   zauber:riesenblume.blatt      blumeZeichnen: Blatt am Stängel, 8×6, Pivot (1,1) = (fx+1, by-hh/2)
//   Hand-Dinge (Slice = griff/Pivot = F.handR)
//   item.zauber:zauberstab        items[I_STAB].draw
//   item.zauber:trank             items[I_TRANK].draw (lila wie heute)
//   item.zauber:trank.<farbe>     Zusatz: Trank in der Farbe aus c.itemData.f (rosa, tuerkis, lila, gelb, gruen)
//   Posen (nur ruehren und zaubern haben overlay; tanz, wuenschen, schweben, staunen, reiten, trinken nur Arme)
//   pose.zauber:ruehren.over      poses[P_RUEHREN].overlay: Rührlöffel ab F.handR
//   pose.zauber:zaubern.over      poses[P_ZAUBERN].overlay: Zauberstab in der Hand (ohne Hand-Ding)
//   Partikel (Farbe kommt heute aus p.color -> je Farbe ein Frame)
//   p.zauber:glitzer.<farbe>.0-1  particles[T_GLITZER]: Punkt / Kreuz (6 Hz); Farben licht, gelb, rosa, tuerkis,
//                                 lila, gruen, rot, orange, blau; 7×7, Pivot (3,3)
//   p.zauber:dampf[.<farbe>]      particles[T_DAMPF] (3×2, Alpha 0,7 bleibt Code): weiß bzw. DAMPF[farbe]; 8×6, Pivot (1,1)
//   p.zauber:stern                particles[T_STERN]: gelbes Kreuz 3×3; 7×7, Pivot (3,3)
//   Symbole (14×14)
//   icon.zauber:stab, icon.zauber:trank, icon.zauber:bunt   icons[...]
//   Nicht als Bild: funkeln() (kreisende Punkte), Schweben-Punkte, Halo-Rechtecke (globalAlpha) – Code (R2/P2).
//   Keine species, charLayers, faces, looks, Orte oder backdrop in diesem Pack.
import { Sprite, RAMPS, PAL, hd, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const rp = (...names) => Object.freeze(names.map((n) => PAL[n]));

// Rampen [Umriss, Schatten, Grund, Licht, Glanz]
const WOOD = RAMPS.wood, WAL = RAMPS.walnut, STONE = RAMPS.stone, ROOF = RAMPS.roof;
const KES = rp('ink', 'walnut0', 'stone0', 'lavender0', 'lavender1');           // Kessel: dunkles Lila-Eisen
const PONY = rp('lavender0', 'porcelain1', 'porcelain2', 'porcelain3', 'glint'); // weißes Pony, kühler Umriss
const KNOSPE = rp('lilac1', 'lilac2', 'lilac3', 'lilac4', 'lavender4');
const BLUETE = rp('lamp0', 'lamp1', 'lamp2', 'lamp3', 'lamp4');
const GLAS = RAMPS.glass;

// Trankfarben in der Reihenfolge von TRANK = [pink, teal, purple, yellow, green]
const TRANK = [['rosa', RAMPS.pink], ['tuerkis', RAMPS.teal], ['lila', RAMPS.lilac], ['gelb', RAMPS.yellow], ['gruen', RAMPS.green]];
// Riesenblumen RIESEN = [pink, purple, yellow, red, blue]
const RIESEN = [['rosa', RAMPS.pink], ['lila', RAMPS.lilac], ['gelb', RAMPS.yellow], ['rot', RAMPS.red], ['blau', RAMPS.blue]];
// Glitzerfarben (p.color im Pack): LICHT, yellow, pink, teal/GLOW_A, purple, green, red, orange, blue
const FUNKEL = [['licht', RAMPS.lamp], ['gelb', RAMPS.yellow], ['rosa', RAMPS.pink], ['tuerkis', RAMPS.teal],
  ['lila', RAMPS.lilac], ['gruen', RAMPS.green], ['rot', RAMPS.red], ['orange', RAMPS.orange], ['blau', RAMPS.blue]];
const RB = [RAMPS.red, RAMPS.orange, RAMPS.yellow, RAMPS.green, RAMPS.blue, RAMPS.lilac];

/** Fünfzackiger Stern als Vieleck (Spitze oben). */
function star(p, cx, cy, R, r, c) {
  const pts = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r : R;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return p.poly(pts, c);
}

// =============================================================== Feentür (10×10)
const TX = 4, TY = 2;                        // Versatz im 24×22-Bild (Türflügel links, Glöckchen oben)
const tx = (v) => TX + v, ty = (v) => TY + v;
// Bogen-Silhouette (HD-Zeilen 0..17 relativ zum Typ-Rechteck): [x0, x1]
const BOGEN_AUSSEN = [[7, 12], [5, 14], [3, 16], [2, 17], [1, 18]];
const BOGEN_INNEN = { 2: [7, 12], 3: [5, 14] };

function bogenRows(fn) {
  for (let r = 0; r < 18; r++) {
    const [a, b] = r < BOGEN_AUSSEN.length ? BOGEN_AUSSEN[r] : [0, 19];
    fn(r, a, b);
  }
}
function oeffnungRows(fn) {
  for (let r = 2; r < 18; r++) {
    const [a, b] = BOGEN_INNEN[r] || [4, 15];
    fn(r, a, b);
  }
}

function feentuer(zustand) {
  const s = new Sprite(24, 22);
  // Stufe aus Stein
  s.rect(tx(0), ty(18), 20, 1, 'stone3').rect(tx(0), ty(19), 20, 1, 'stone1');
  s.set(tx(0), ty(18), 'stone2').set(tx(19), ty(18), 'stone2').set(tx(0), ty(19), 'stone0').set(tx(19), ty(19), 'stone0');
  s.rect(tx(4), ty(18), 12, 1, 'stone4');
  // Rahmen (Bogen) aus dunklem Holz
  s.part((p) => {
    bogenRows((r, a, b) => p.rect(tx(a), ty(r), b - a + 1, 1, WAL[2]));
    p.shadeShape(WAL[2], WAL, { depth: 1, highlight: 1 });
    p.set(tx(2), ty(9), WAL[1]).set(tx(2), ty(10), WAL[1]).set(tx(17), ty(6), WAL[1]).set(tx(17), ty(7), WAL[1]);
    p.set(tx(1), ty(13), WAL[3]).set(tx(18), ty(12), WAL[1]);
  }, WAL[0]);
  const auf = zustand !== 'zu' && zustand !== 'zu.nacht';
  if (!auf) {
    // geschlossene Tür: Bretter, Lichtkante links, Fuge, rundes Fensterchen, Knauf
    oeffnungRows((r, a, b) => s.rect(tx(a), ty(r), b - a + 1, 1, WOOD[2]));
    oeffnungRows((r, a) => s.rect(tx(a), ty(r), 2, 1, WOOD[3]));
    s.set(tx(6), ty(3), WOOD[4]).set(tx(7), ty(2), WOOD[3]);
    s.rect(tx(10), ty(8), 1, 10, WOOD[1]).rect(tx(11), ty(8), 1, 10, WOOD[3]);
    s.rect(tx(15), ty(4), 1, 14, WOOD[1]).rect(tx(4), ty(17), 12, 1, WOOD[1]);
    const g = zustand === 'zu.nacht' ? ['lamp3', 'lamp4', 'lamp2'] : ['lamp2', 'lamp3', 'lamp1'];
    s.rect(tx(8), ty(3), 4, 1, WAL[1]).rect(tx(8), ty(8), 4, 1, WAL[1]).rect(tx(7), ty(4), 1, 4, WAL[1]).rect(tx(12), ty(4), 1, 4, WAL[1]);
    s.rect(tx(8), ty(4), 4, 4, g[0]).set(tx(8), ty(4), g[1]).set(tx(9), ty(4), g[1]).set(tx(8), ty(5), g[1]).set(tx(11), ty(7), g[2]);
    s.set(tx(12), ty(12), 'gold3').set(tx(13), ty(12), 'gold2').set(tx(12), ty(13), 'gold2').set(tx(13), ty(13), 'gold1');
  } else {
    // offene Tür: warmes Licht in der Öffnung
    oeffnungRows((r, a, b) => s.rect(tx(a), ty(r), b - a + 1, 1, 'lamp2'));
    s.rrect(tx(6), ty(5), 8, 11, 'lamp3', 2);
    s.rect(tx(8), ty(7), 4, 6, 'lamp4');
    s.rect(tx(4), ty(17), 12, 1, 'lamp1');
    if (zustand === 'offen') fee(s, tx(9), ty(16), 'tuer');
    // Türflügel klappt nach links auf (schräg gesehen)
    s.part((p) => {
      for (let c = 0; c < 6; c++) {
        const top = ty(c < 2 ? 6 : c < 4 ? 5 : 4);
        p.rect(c, top, 1, ty(18) - top, c < 2 ? WOOD[1] : WOOD[2]);
      }
      p.rect(2, ty(5), 1, 13, WOOD[3]).set(3, ty(4), WOOD[4]);
      p.rect(4, ty(10), 1, 8, WOOD[1]);
      p.set(2, ty(10), 'gold3').set(3, ty(10), 'gold2').set(2, ty(11), 'gold2').set(3, ty(11), 'gold1');
    }, WAL[0]);
  }
  // Glöckchen am Bogen
  s.part((p) => {
    p.rect(tx(15), 0, 3, 1, WAL[1]).set(tx(16), 1, WAL[1]);
    p.set(tx(16), 2, 'gold3').rect(tx(15), 3, 3, 1, 'gold2').set(tx(15), 3, 'gold4');
    p.rect(tx(15), 4, 3, 1, 'gold1').set(tx(16), 5, 'gold0');
  }, null);
  return s;
}

/** Leuchtende Teile der Feentür für den Glanz-Durchgang nachts (ohne Umriss). */
function feentuerSchein(zustand) {
  const s = new Sprite(24, 22);
  if (zustand === 'zu') {
    s.rect(tx(8), ty(4), 4, 4, 'lamp3').set(tx(8), ty(4), 'lamp4').set(tx(9), ty(4), 'lamp4');
    return s;
  }
  oeffnungRows((r, a, b) => s.rect(tx(a), ty(r), b - a + 1, 1, 'lamp2'));
  s.rrect(tx(6), ty(5), 8, 11, 'lamp3', 2);
  if (zustand === 'offen') {               // die Fee bleibt sichtbar: ihre Pixel frei lassen
    const f = new Sprite(24, 22);
    fee(f, tx(9), ty(16), 'tuer');
    for (let y = 0; y < 22; y++) for (let x = 0; x < 24; x++) if (f.get(x, y)) s.set(x, y, null);
  }
  return s;
}

// =============================================================== Fee (6 px groß)
/**
 * Kleine Fee, Fußpunkt (bx, by) = logisch (x, y) des Codes in HD.
 * art 'tuer' = schaut aus der Tür (Flügel seitlich); 'unten'/'oben' = fliegend mit Flügelschlag.
 */
function fee(s, bx, by, art) {
  const X = (v) => bx + v, Y = (v) => by + v;
  // Flügel (hinten)
  s.part((p) => {
    if (art === 'oben') {
      p.ellipse(X(-5.5), Y(-9.5), 1.6, 1.6, GLAS[3]).ellipse(X(4.5), Y(-9.5), 1.6, 1.6, GLAS[3]);
      p.set(X(-6), Y(-10), GLAS[4]).set(X(4), Y(-10), GLAS[4]);
    } else if (art === 'unten') {
      p.rect(X(-6), Y(-5), 3, 2, GLAS[3]).rect(X(4), Y(-5), 3, 2, GLAS[3]);
      p.set(X(-6), Y(-5), GLAS[4]).set(X(4), Y(-5), GLAS[4]);
    } else {
      p.rect(X(-4), Y(-7), 2, 3, GLAS[3]).rect(X(3), Y(-7), 2, 3, GLAS[3]);
      p.set(X(-4), Y(-7), GLAS[4]).set(X(3), Y(-7), GLAS[4]);
    }
  }, GLAS[1]);
  // Kleid
  s.part((p) => {
    p.rect(X(-2), Y(-6), 4, 4, RAMPS.pink[2]).rect(X(-3), Y(-2), 6, 2, RAMPS.pink[2]);
    p.rect(X(-2), Y(-6), 1, 4, RAMPS.pink[3]).rect(X(-3), Y(-1), 6, 1, RAMPS.pink[1]);
    p.set(X(1), Y(-5), RAMPS.pink[1]);
  }, 'auto');
  // Kopf mit Haaren
  s.part((p) => {
    p.rect(X(-2), Y(-10), 4, 4, RAMPS.skin[2]);
    p.rect(X(-2), Y(-12), 4, 2, RAMPS.hairBlond[2]).rect(X(-3), Y(-11), 1, 4, RAMPS.hairBlond[1]).rect(X(2), Y(-11), 1, 3, RAMPS.hairBlond[1]);
    p.set(X(-1), Y(-12), RAMPS.hairBlond[3]).set(X(0), Y(-12), RAMPS.hairBlond[4]).set(X(-2), Y(-10), RAMPS.hairBlond[2]);
    p.set(X(-1), Y(-9), 'eye').set(X(1), Y(-9), 'eye');
    p.set(X(-2), Y(-8), 'cheek').set(X(1), Y(-7), RAMPS.skin[1]);
  }, 'auto');
  if (art !== 'tuer') {                      // Lichtpunkt am Zauberstab (P(x+2, y-3, LICHT))
    s.set(X(3), Y(-6), 'skin2');
    s.set(X(4), Y(-6), 'lamp4').set(X(5), Y(-6), 'lamp3').set(X(4), Y(-5), 'lamp3').set(X(4), Y(-7), 'lamp2').set(X(5), Y(-5), 'lamp2');
  }
}

function feeFlug(n) {
  const s = new Sprite(18, 18);
  fee(s, 9, 16, n ? 'oben' : 'unten');
  return s;
}

// =============================================================== Pilzkreis (30×6)
const PX = [1, 7, 13, 19, 25], PH = [5, 4, 6, 4, 5];
const HUT = ['..0000..', '.033220.', '03w42210', '0222w210', '01111110', '.0cccc0.'];
const STIEL = '.033210.';
const HUT_AUS = { 0: 'red0', 1: 'red1', 2: 'red2', 3: 'red3', 4: 'red4', w: 'cream3', c: 'cream1' };
const HUT_AN = { 0: 'red1', 1: 'red3', 2: 'red4', 3: 'orange4', 4: 'lamp4', w: 'lamp3', c: 'lamp2' };
const STIEL_L = { 0: 'cream0', 1: 'cream1', 2: 'cream2', 3: 'cream3' };

function pilzkreis(lit = []) {
  const s = hd(30, 6);
  // Feenring im Gras
  s.rect(4, 10, 52, 1, 'grass1').rect(2, 11, 56, 1, 'grass1');
  for (const gx of [11, 24, 35, 48]) s.set(gx, 9, 'grass2').set(gx + 1, 10, 'grass2');
  s.set(2, 11, 'grass0').set(57, 11, 'grass0');
  for (let i = 0; i < 5; i++) {
    const mx = 2 * PX[i], top = 12 - 2 * PH[i];
    for (let y = top + 6; y < 12; y++) s.ascii([STIEL], STIEL_L, mx, y);
    s.ascii(HUT, lit[i] ? HUT_AN : HUT_AUS, mx, top);
  }
  return s;
}
function pilzSchein() {
  const s = hd(30, 6);
  for (let i = 0; i < 5; i++) {
    const mx = 2 * PX[i], top = 12 - 2 * PH[i];
    s.rect(mx + 2, top + 1, 3, 1, 'lamp2').set(mx + 2, top + 2, 'lamp3').set(mx + 5, top + 2, 'lamp3').set(mx + 4, top + 3, 'lamp3');
  }
  return s;
}
// Welche Pilze leuchten wann (t ab Antippen): t >= i*0.18 && t < i*0.18 + 0.8
const PILZ_PHASEN = [
  [[1, 0, 0, 0, 0], 180], [[1, 1, 0, 0, 0], 180], [[1, 1, 1, 0, 0], 180], [[1, 1, 1, 1, 0], 180], [[1, 1, 1, 1, 1], 80],
  [[0, 1, 1, 1, 1], 180], [[0, 0, 1, 1, 1], 180], [[0, 0, 0, 1, 1], 180], [[0, 0, 0, 0, 1], 180],
];

// =============================================================== Wunschbrunnen (20×24)
function brunnen(glow = null) {
  const s = hd(20, 24);
  // Pfosten
  for (const px of [6, 30]) {
    s.part((p) => {
      p.rect(px, 12, 4, 20, WOOD[1]).rect(px, 12, 2, 20, WOOD[2]).rect(px, 12, 1, 20, WOOD[3]);
      p.set(px + 2, 20, WOOD[0]).set(px + 1, 26, WOOD[1]);
    }, WOOD[0]);
  }
  // Querholz (Haspel) und Seil
  s.part((p) => {
    p.rect(10, 16, 20, 2, WOOD[2]).rect(10, 16, 20, 1, WOOD[3]).set(12, 16, WOOD[4]);
  }, WOOD[0]);
  s.rect(20, 19, 1, 3, 'birch3').rect(21, 19, 1, 3, 'birch2');
  // Eimer
  s.part((p) => {
    p.rect(17, 23, 8, 5, WOOD[2]).rect(16, 23, 10, 1, WOOD[3]);
    p.rect(17, 25, 8, 1, 'steel2').set(17, 25, 'steel3');
    p.rect(17, 24, 1, 4, WOOD[3]).rect(24, 24, 1, 4, WOOD[1]).rect(18, 27, 6, 1, WOOD[1]);
  }, WOOD[0]);
  s.set(19, 22, 'steel1').set(20, 22, 'steel1').set(21, 22, 'steel1').set(22, 22, 'steel1');
  // Wasserfläche
  const w = glow === 0 ? ['glass4', 'glass3', 'glass2'] : glow === 1 ? ['teal4', 'teal3', 'teal2'] : ['water3', 'water2', 'water1'];
  s.rect(4, 30, 32, 1, w[1]).rect(4, 31, 32, 1, w[2]);
  for (const gx of [8, 15, 26]) s.set(gx, 30, w[0]).set(gx + 1, 30, w[0]);
  if (glow !== null) {                       // zwei Funkel über dem leuchtenden Wasser
    const [a, b] = glow ? [[13, 26], [26, 22]] : [[25, 26], [13, 21]];
    s.sparkle(a[0], a[1], 'lamp4', 2, w[1]);
    s.sparkle(b[0], b[1], 'lamp3', 1, w[1]);
  }
  // Steinmauer
  s.part((p) => {
    p.rect(1, 33, 38, 14, STONE[1]);
    p.rect(1, 33, 38, 3, STONE[3]).rect(1, 33, 38, 1, STONE[4]).set(2, 33, 'glint');
    const steine = [
      [37, 40, [1, 13, 27, 39]],
      [42, 46, [1, 7, 20, 33, 39]],
    ];
    for (const [y0, y1, fugen] of steine) {
      for (let k = 0; k + 1 < fugen.length; k++) {
        const x0 = fugen[k] + (k ? 1 : 0), x1 = fugen[k + 1] - 1;
        p.rect(x0, y0, x1 - x0 + 1, y1 - y0 + 1, STONE[2]);
        p.rect(x0, y0, x1 - x0 + 1, 1, STONE[3]).rect(x0, y0, 1, y1 - y0 + 1, STONE[3]);
        p.set(x0, y0, STONE[4]);
      }
    }
  }, STONE[0]);
  // Dach mit Ziegelreihen
  s.part((p) => {
    for (let r = 1; r <= 11; r++) {
      const half = Math.min(18.5, 4.5 + (r - 1) * 1.55);
      p.rect(Math.round(19.5 - half), r, Math.round(2 * half), 1, ROOF[2]);
    }
    p.shadeShape(ROOF[2], ROOF, { depth: 1, highlight: 1 });
    for (const [r, x0, x1] of [[4, 11, 28], [7, 6, 33]]) {
      for (let x = x0; x <= x1; x++) p.set(x, r, (x - x0) % 4 === 3 ? ROOF[2] : ROOF[1]);
    }
    p.rect(1, 10, 38, 2, ROOF[1]).rect(1, 10, 38, 1, ROOF[2]);
    p.rect(15, 1, 10, 1, ROOF[1]).set(16, 1, ROOF[4]);
    p.rect(9, 5, 8, 1, ROOF[3]).rect(6, 8, 10, 1, ROOF[3]).set(13, 2, ROOF[4]);
  }, ROOF[0]);
  return s;
}
function brunnenSchein() {
  const s = hd(20, 24);
  s.rect(4, 30, 32, 1, 'glass3').rect(4, 31, 32, 1, 'glass3');
  for (const gx of [8, 15, 26]) s.set(gx, 30, 'glass4').set(gx + 1, 30, 'glass4');
  return s;
}

// =============================================================== Kessel (14×12)
function kessel(T, n) {
  const s = hd(14, 12);
  // Füße
  s.part((p) => {
    p.rect(5, 19, 3, 3, KES[1]).set(5, 19, KES[2]);
    p.rect(20, 19, 3, 3, KES[1]).set(20, 19, KES[2]);
  }, KES[0]);
  // Bauch
  s.part((p) => {
    p.ellipse(13.5, 13.5, 12, 6.8, KES[2]);
    p.shadeEllipse(13.5, 13.5, 12, 6.8, KES, { min: 1 });
    p.rect(4, 10, 3, 1, KES[4]).set(4, 11, KES[4]);
    // Sternchen
    p.set(13, 12, 'gold3').rect(12, 13, 3, 1, 'gold2').set(13, 14, 'gold2').set(13, 13, 'gold4');
    p.set(10, 16, 'gold1').set(16, 10, 'gold1');
  }, KES[0]);
  // Rand mit Trank-Oberfläche
  s.part((p) => {
    p.rect(1, 4, 26, 4, KES[3]);
    p.rect(1, 6, 26, 1, KES[3]).rect(1, 7, 26, 1, KES[2]).rect(3, 6, 4, 1, KES[4]).set(26, 6, KES[2]);
    p.rect(4, 4, 20, 2, T[2]).rect(5, 4, 18, 1, T[3]).set(7, 4, T[4]).set(8, 4, T[4]).set(22, 5, T[1]);
  }, KES[0]);
  // Blubberblase (3-Bild-Animation)
  if (n === 0) s.set(9, 2, T[4]).set(10, 2, T[3]).set(9, 3, T[3]).set(10, 3, T[2]);
  if (n === 1) {
    s.rect(15, 1, 3, 3, T[3]).set(15, 1, T[4]).set(17, 3, T[2]).set(16, 1, T[4]);
    s.set(6, 3, T[3]);
  }
  if (n === 2) {
    s.sparkle(18, 1, T[4], 1, T[3]);
    s.set(7, 3, T[4]).set(8, 3, T[3]).set(7, 2, T[3]);
  }
  return s;
}
function kesselSchein(T) {
  const s = hd(14, 12);
  s.rect(4, 4, 20, 2, T[3]).rect(5, 4, 18, 1, T[4]);
  return s;
}

// =============================================================== Mondblume (10×10)
function blueteForm(p, flach) {
  const c = flach ? 'lamp3' : BLUETE[3];
  p.ellipse(5, 5.5, 3.5, 2.6, c).ellipse(14, 5.5, 3.5, 2.6, c);
  p.ellipse(7.5, 3, 2.4, 2, c).ellipse(11.5, 3, 2.4, 2, c);
  p.ellipse(9.5, 7.5, 3, 2, c);
  if (flach) { p.rect(8, 3, 4, 4, 'yellow2'); return; }
  p.shadeShape(BLUETE[3], BLUETE, { depth: 2, highlight: 1 });
  p.rect(3, 7, 4, 1, BLUETE[2]).rect(13, 7, 4, 1, BLUETE[2]);          // untere Blätter etwas dunkler
  p.set(9, 1, BLUETE[2]).set(10, 1, BLUETE[2]).set(7, 7, BLUETE[1]).set(12, 7, BLUETE[1]);
  p.set(6, 2, BLUETE[4]).set(3, 4, BLUETE[4]);
  p.rect(8, 3, 4, 4, 'gold2').set(8, 3, 'gold3').set(9, 3, 'gold4').set(11, 6, 'gold1').set(8, 6, 'gold3');
  p.set(8, 3, 'yellow3');
}
function mondblume(zustand) {
  const s = hd(10, 10);
  // Stängel und Blätter
  s.part((p) => { p.rect(9, 8, 2, 12, RAMPS.green[1]).rect(9, 8, 1, 12, RAMPS.green[2]); }, RAMPS.green[0]);
  s.part((p) => {
    p.ellipse(5, 13.5, 2.8, 1.4, RAMPS.green[2]);
    p.ellipse(14.5, 15.5, 2.8, 1.4, RAMPS.green[2]);
    p.shadeShape(RAMPS.green[2], RAMPS.green, { depth: 1, highlight: 1 });
    p.set(3, 13, RAMPS.green[4]).set(13, 15, RAMPS.green[4]);
  }, RAMPS.green[0]);
  if (zustand === 'zu') {
    s.part((p) => {
      p.poly([[9.5, 1], [13.6, 5], [13.6, 8], [11.5, 10.4], [7.5, 10.4], [5.4, 8], [5.4, 5]], KNOSPE[2]);
      p.shadeShape(KNOSPE[2], KNOSPE, { depth: 2, highlight: 1 });
      p.set(10, 3, KNOSPE[1]).set(10, 4, KNOSPE[1]).set(9, 5, KNOSPE[1]).set(9, 6, KNOSPE[1]).set(8, 7, KNOSPE[1]);
      p.set(7, 4, KNOSPE[4]).set(7, 5, KNOSPE[3]);
      p.rect(7, 9, 6, 2, RAMPS.green[2]).set(9, 8, RAMPS.green[2]).set(7, 9, RAMPS.green[3]).set(12, 10, RAMPS.green[1]);
    }, KNOSPE[0]);
  } else {
    s.part((p) => blueteForm(p, false), BLUETE[0]);
  }
  return s;
}
function mondblumeSchein() {
  const s = hd(10, 10);
  blueteForm(s, true);
  return s;
}

// =============================================================== Zauberstab (12×10)
function stabStern(p, cx, cy, hell) {
  const R = hell ? BLUETE : RAMPS.gold;
  star(p, cx, cy, 4.6, 2.1, R[2]);
  p.shadeShape(R[2], R, { depth: 1, highlight: 1 });
  p.set(Math.round(cx) - 1, Math.round(cy) - 1, R[4]);
}
function zauberstab(glow = null) {
  const oy = glow === null ? 0 : 4;
  const s = new Sprite(24, 20 + oy);
  // Stab
  s.part((p) => { p.rect(12, 8 + oy, 2, 6, 'porcelain3').rect(13, 8 + oy, 1, 6, 'porcelain1'); }, 'lavender0');
  // Stern
  s.part((p) => stabStern(p, 12.5, 5 + oy, glow !== null), glow !== null ? 'yellow1' : RAMPS.gold[0]);
  // Kissen-Halter
  s.part((p) => {
    p.rrect(5, 13 + oy, 14, 6, RAMPS.lilac[2], 2);
    p.shadeShape(RAMPS.lilac[2], RAMPS.lilac, { depth: 1, highlight: 1 });
    p.rect(7, 14 + oy, 10, 1, RAMPS.lilac[3]).set(7, 14 + oy, RAMPS.lilac[4]);
    p.set(8, 16 + oy, 'gold3').set(9, 16 + oy, 'gold2').set(15, 16 + oy, 'gold3').set(16, 16 + oy, 'gold2');
  }, RAMPS.lilac[0]);
  if (glow !== null) {
    const big = glow === 0;
    s.sparkle(4, 6, 'lamp4', big ? 2 : 1, 'lamp3');
    s.sparkle(20, 8, 'lamp4', big ? 1 : 2, 'lamp3');
    s.sparkle(12, 1, 'lamp4', 1, 'lamp2');
  }
  return s;
}

// =============================================================== Regenbogenpony (24×18)
const LEG = [6, 9, 15, 18];
function pony(sw, lauf) {
  const s = new Sprite(48, 38);
  const Y = (ly) => 2 + 2 * ly;
  // Beine: hintere Seite (0, 2) dunkler, zuerst
  for (const i of [0, 2, 1, 3]) {
    const lx = 2 * LEG[i], up = lauf && i % 2 === lauf - 1 ? 2 : 0, fern = i % 2 === 0;
    s.part((p) => {
      const top = Y(12) - 2, hoof = Y(17) - up;
      p.rect(lx, top, 4, hoof - top, fern ? PONY[2] : PONY[3]);
      p.rect(lx, top, 1, hoof - top, fern ? PONY[3] : PONY[4]).rect(lx + 3, top, 1, hoof - top, PONY[1]);
      p.rect(lx, hoof, 4, 2, 'pink1').rect(lx, hoof, 3, 1, 'pink2').set(lx, hoof, 'pink3');
    }, PONY[0]);
  }
  // Schweif: drei Locken in Regenbogenfarben (oben schwingt mit)
  const locke = (x, y, w, a, b) => s.part((p) => {
    p.poly([[x + w, y], [x + 2, y], [x, y + 1.5], [x, y + 2.5], [x + 2, y + 4], [x + w, y + 4]], a[2]);
    for (let yy = y + 2; yy < y + 4; yy++) for (let xx = x; xx < x + w; xx++) if (p.get(xx, yy)) p.set(xx, yy, b[2]);
    p.rect(x + 2, y, w - 3, 1, a[3]).set(x + 1, y + 1, a[4]);
    p.rect(x + 2, y + 3, w - 3, 1, b[1]);
  }, 'auto');
  locke(4, Y(5 + sw), 5, RB[0], RB[1]);
  locke(1, Y(7 + sw), 7, RB[2], RB[3]);
  locke(3, Y(9), 6, RB[4], RB[5]);
  // Körper und Hals in einem Stück
  s.part((p) => {
    p.rrect(9, 13, 26, 14, PONY[3], 3);
    p.poly([[30.5, 22], [31, 9], [35, 4.5], [40.5, 6], [40.5, 22]], PONY[3]);
    p.shadeShape(PONY[3], PONY, { depth: 2, highlight: 1 });
    p.rect(12, 23, 18, 1, PONY[2]);                                       // Bauchschatten
    p.set(12, 15, PONY[4]).set(13, 15, PONY[4]).set(12, 16, PONY[4]);
  }, PONY[0]);
  // Kopf mit Ohr, Maul, Auge (Glanz) und Wange
  s.part((p) => {
    p.poly([[35.5, 4], [37.5, 0], [40, 4]], PONY[3]);
    p.rrect(35, 3, 12, 10, PONY[3], 3);
    p.shadeShape(PONY[3], PONY, { depth: 1, highlight: 1 });
    p.set(37, 2, 'pink3').set(37, 3, 'pink3');
    p.rrect(41, 8, 6, 5, 'pink3', 1).rect(42, 8, 3, 1, 'pink4').set(46, 11, 'pink2').set(45, 12, 'pink2');
    p.set(44, 9, 'pink1');
    p.eye(40, 5, { w: 2, h: 3 });
    p.set(38, 10, 'cheek').set(39, 10, 'cheek');
    p.set(42, 12, 'pink1').set(43, 12, 'pink1');
  }, PONY[0]);
  // Mähne: sechs Bänder, leicht gewellt
  s.part((p) => {
    for (let i = 0; i < 6; i++) {
      const y = Y(i), x = [32, 31, 30, 30, 29, 30][i];
      p.rect(x, y, 4, 2, RB[i][2]).set(x, y, RB[i][3]).set(x + 3, y + 1, RB[i][1]);
    }
    p.rect(37, 3, 2, 1, RB[0][2]).set(38, 4, RB[1][2]);                // Stirnlocke
  }, 'auto');
  return s;
}

// =============================================================== Regenbogen, Riesenblumen
function regenbogen() {
  const s = new Sprite(72, 36);
  for (let y = 0; y < 36; y++) for (let x = 0; x < 72; x++) {
    const d = Math.hypot(x + 0.5 - 36, y + 0.5 - 36) / 2;          // logische px
    if (d >= 18 || d < 12) continue;
    const b = Math.min(5, Math.floor(18 - d)), inner = (18 - d) - b > 0.5;
    s.set(x, y, RB[b][inner ? 2 : 3]);
  }
  return s;
}
function riesenblume(R) {
  const s = new Sprite(12, 12);
  s.part((p) => {
    for (const [cx, cy] of [[5.5, 2.8], [5.5, 8.2], [2.8, 5.5], [8.2, 5.5]]) p.ellipse(cx, cy, 2.3, 2.3, R[2]);
    p.ellipse(5.5, 5.5, 3, 3, R[2]);
    p.shadeShape(R[2], R, { depth: 1, highlight: 1 });
    const mitte = R === RAMPS.yellow ? RAMPS.orange : RAMPS.gold;
    p.rect(5, 5, 2, 2, mitte[2]).set(5, 5, mitte[4]).set(6, 6, mitte[1]);
    p.set(3, 2, R[4]).set(4, 3, R[4]);
  }, 'auto');
  return s;
}
function riesenblatt() {
  const s = new Sprite(8, 6);
  s.part((p) => {
    p.ellipse(3.5, 2.5, 2.6, 1.4, RAMPS.green[2]);
    p.shadeShape(RAMPS.green[2], RAMPS.green, { depth: 1, highlight: 1 });
    p.set(1, 2, RAMPS.green[1]).set(2, 2, RAMPS.green[1]);
  }, RAMPS.green[0]);
  return s;
}

// =============================================================== Hand-Dinge, Pose-Overlays
function stabInHand(glanz) {
  const s = new Sprite(10, 20);                  // Pivot (4,18) = F.handR
  s.part((p) => { p.rect(4, 8, 2, 10, 'porcelain3').rect(5, 8, 1, 10, 'porcelain1'); }, 'lavender0');
  s.part((p) => {
    star(p, 4.5, 5, 3.6, 1.6, RAMPS.gold[2]);
    p.shadeShape(RAMPS.gold[2], RAMPS.gold, { depth: 1, highlight: 1 });
    p.set(4, 4, 'gold4');
  }, RAMPS.gold[0]);
  if (glanz) s.set(7, 2, 'lamp4').set(8, 2, 'lamp3').set(7, 1, 'lamp3');
  return s;
}
function trank(T) {
  const s = new Sprite(10, 16);                  // Pivot (4,14) = F.handR
  s.part((p) => {
    p.ellipse(4.5, 10.5, 3, 2.8, T[2]);
    p.rect(3, 5, 3, 3, GLAS[3]).rect(5, 5, 1, 3, GLAS[2]);
    p.shadeEllipse(4.5, 10.5, 3, 2.8, T, { min: 1 });
    p.set(3, 9, 'glint').set(3, 10, T[4]);
  }, T[0]);
  s.part((p) => { p.rect(3, 2, 3, 3, WOOD[2]).set(3, 2, WOOD[3]).rect(5, 3, 1, 2, WOOD[1]); }, WOOD[0]);
  return s;
}
function ruehrloeffel() {
  const s = new Sprite(8, 16);                   // Pivot (3,1) = F.handR
  s.part((p) => {
    p.rect(3, 1, 2, 9, WOOD[2]).rect(4, 1, 1, 9, WOOD[1]);
    p.rrect(2, 9, 4, 5, WOOD[2], 1).set(2, 10, WOOD[3]).set(3, 9, WOOD[3]).rect(5, 10, 1, 3, WOOD[1]);
  }, WOOD[0]);
  return s;
}

// =============================================================== Partikel
function glitzer(R, n) {
  const s = new Sprite(7, 7);
  if (n === 0) s.sparkle(3, 3, R[3], 1, R[2]);
  else { s.sparkle(3, 3, R[2], 3).sparkle(3, 3, R[4], 1, R[3]); }
  return s;
}
function dampf(R) {
  const s = new Sprite(8, 6);                    // Pivot (1,1): Kern 6×4 wie R(x, y, 3, 2)
  s.ellipse(2.5, 3, 2.2, 1.8, R[3]).ellipse(5, 2.5, 2.4, 2, R[3]);
  s.rect(1, 4, 6, 1, R[3]);
  s.set(4, 1, R[4]).set(5, 1, R[4]).set(1, 2, R[4]).set(2, 2, R[4]);
  s.set(6, 4, R[2]).set(5, 5, R[2]);
  return s;
}
function sternchen() {
  const s = new Sprite(7, 7);
  s.ascii(['...a...', '..aba..', '.abcba.', 'abcdcba', '.abcba.', '..aba..', '...a...'],
    { a: 'yellow1', b: 'yellow2', c: 'yellow3', d: 'lamp4' });
  return s;
}

// =============================================================== Symbole (14×14)
function iconStab() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.thickLine(2.5, 11.5, 7, 7, 0.6, 'lilac2');
    star(p, 9.5, 4.5, 3.9, 1.7, 'gold2');
    p.set(9, 4, 'gold4').set(10, 4, 'gold4');
  }, 'lilac0');
  return s;
}
function iconTrank() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(5, 1, 4, 2, 'wood1');
    p.rect(6, 3, 2, 2, 'pink2');
    p.ellipse(6.5, 8.5, 4.5, 3.8, 'pink2');
    p.rect(4, 6, 2, 1, 'pink3').rect(3, 7, 1, 2, 'pink3');
    p.set(5, 8, 'cream3').set(5, 7, 'cream3');
  }, 'pink0');
  return s;
}
function iconBunt() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    for (let y = 0; y < 11; y++) for (let x = 0; x < 14; x++) {
      const d = Math.hypot(x + 0.5 - 7, y + 0.5 - 11);
      if (d >= 9.2 || d < 3.2) continue;
      p.set(x, y, d >= 7.2 ? 'red2' : d >= 5.2 ? 'yellow2' : 'blue2');
    }
  }, 'lavender0');
  return s;
}

// =============================================================== Blatt zusammenstellen
// plan/04 §2.3: Frame-Namen tragen die Typ-ID samt Präfix („zauber:kessel“). Der SheetBuilder von hd/basis
// lässt nur [A-Za-z0-9_-] zu; darum prüft er einen Platzhalter, danach steht der echte Name im Eintrag.
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    const safe = (v) => v.replace(/:/g, '__');
    const o = { ...opts, tag: opts.tag ? safe(opts.tag) : null };
    const prev = this.items[this.items.length - 1];
    if (opts.tag && this.items.some((i) => i.tag === opts.tag) && (!prev || prev.tag !== opts.tag)) {
      throw new Error(`Tag "${opts.tag}": Frames müssen direkt hintereinander kommen`);
    }
    super.add(safe(name), sprite, o);
    const it = this.items[this.items.length - 1];
    it.name = name;
    it.tag = opts.tag || null;
    return this;
  }
}
const sheet = new Blatt('zauber');
const vorschau = { typen: [], klein: [] };
function add(name, sprite, opts = {}, gruppe = 'typen') {
  sheet.add(name, sprite, opts);
  vorschau[gruppe].push(sprite);
}

const TUER_PIV = { x: 4, y: 22 };
add('zauber:feentuer.zu', feentuer('zu'), { pivot: TUER_PIV });
add('zauber:feentuer.zu.nacht', feentuer('zu.nacht'), { pivot: TUER_PIV });
add('zauber:feentuer.offen', feentuer('offen'), { pivot: TUER_PIV });
add('zauber:feentuer.leer', feentuer('leer'), { pivot: TUER_PIV });
add('zauber:feentuer.schein.zu', feentuerSchein('zu'), { pivot: TUER_PIV });
add('zauber:feentuer.schein.offen', feentuerSchein('offen'), { pivot: TUER_PIV });
add('zauber:feentuer.schein.leer', feentuerSchein('leer'), { pivot: TUER_PIV });

add('zauber:pilzkreis', pilzkreis(), { logical: [30, 6] });
PILZ_PHASEN.forEach(([lit, ms], n) => add(`zauber:pilzkreis.leuchten.${n}`, pilzkreis(lit), { logical: [30, 6], tag: 'zauber:pilzkreis.leuchten', duration: ms }));
add('zauber:pilzkreis.schein', pilzSchein(), { logical: [30, 6] });

add('zauber:wunschbrunnen', brunnen(), { logical: [20, 24] });
for (let n = 0; n < 2; n++) add(`zauber:wunschbrunnen.leuchten.${n}`, brunnen(n), { logical: [20, 24], tag: 'zauber:wunschbrunnen.leuchten', duration: 250 });
add('zauber:wunschbrunnen.schein', brunnenSchein(), { logical: [20, 24] });

for (const [name, T] of TRANK) {
  for (let n = 0; n < 3; n++) add(`zauber:kessel.${name}.${n}`, kessel(T, n), { logical: [14, 12], tag: `zauber:kessel.${name}`, duration: 300 });
}
for (const [name, T] of TRANK) add(`zauber:kessel.schein.${name}`, kesselSchein(T), { logical: [14, 12] });

add('zauber:mondblume.zu', mondblume('zu'), { logical: [10, 10] });
add('zauber:mondblume.offen', mondblume('offen'), { logical: [10, 10] });
add('zauber:mondblume.schein', mondblumeSchein(), { logical: [10, 10] });

add('zauber:zauberstab', zauberstab(), { logical: [12, 10] });
for (let n = 0; n < 2; n++) add(`zauber:zauberstab.leuchten.${n}`, zauberstab(n), { tag: 'zauber:zauberstab.leuchten', duration: 160, pivot: { x: 0, y: 24 } });

const PONY_PIV = { x: 0, y: 38 };
[[0, 350], [1, 700], [0, 350], [-1, 700]].forEach(([sw, ms], n) => add(`zauber:regenbogenpony.steht.${n}`, pony(sw, 0), { tag: 'zauber:regenbogenpony.steht', duration: ms, pivot: PONY_PIV }));
for (let n = 0; n < 2; n++) add(`zauber:regenbogenpony.lauf.${n}`, pony(0, n + 1), { tag: 'zauber:regenbogenpony.lauf', duration: 167, pivot: PONY_PIV });
// Nach links (s.dir < 0) spiegelt der Kern (spriteOpts.flip): das Bild deckt genau das 24×18-Rechteck (+ Ohr oben),
// darum bleibt der Pivot unten links und das Spiegeln im eigenen Rechteck trifft dieselbe Stelle.

for (let n = 0; n < 2; n++) add(`zauber:fee.flug.${n}`, feeFlug(n), { tag: 'zauber:fee.flug', duration: 250, pivot: { x: 9, y: 16 } }, 'klein');
add('zauber:regenbogen', regenbogen(), { pivot: { x: 36, y: 36 } });
for (const [name, R] of RIESEN) add(`zauber:riesenblume.${name}`, riesenblume(R), { pivot: { x: 5, y: 9 } }, 'klein');
add('zauber:riesenblume.blatt', riesenblatt(), { pivot: { x: 1, y: 1 } }, 'klein');

add('item.zauber:zauberstab', stabInHand(true), { pivot: { x: 4, y: 18 } }, 'klein');
add('item.zauber:trank', trank(RAMPS.lilac), { pivot: { x: 4, y: 14 } }, 'klein');
for (const [name, T] of TRANK) add(`item.zauber:trank.${name}`, trank(T), { pivot: { x: 4, y: 14 } }, 'klein');
add('pose.zauber:ruehren.over', ruehrloeffel(), { pivot: { x: 3, y: 1 } }, 'klein');
add('pose.zauber:zaubern.over', stabInHand(false), { pivot: { x: 4, y: 18 } }, 'klein');

for (const [name, R] of FUNKEL) {
  for (let n = 0; n < 2; n++) add(`p.zauber:glitzer.${name}.${n}`, glitzer(R, n), { tag: `p.zauber:glitzer.${name}`, duration: 167, pivot: { x: 3, y: 3 } }, 'klein');
}
add('p.zauber:dampf', dampf(RAMPS.cream), { pivot: { x: 1, y: 1 } }, 'klein');
for (const [name, T] of TRANK) add(`p.zauber:dampf.${name}`, dampf(T), { pivot: { x: 1, y: 1 } }, 'klein');
add('p.zauber:stern', sternchen(), { pivot: { x: 3, y: 3 } }, 'klein');

add('icon.zauber:stab', iconStab(), {}, 'klein');
add('icon.zauber:trank', iconTrank(), {}, 'klein');
add('icon.zauber:bunt', iconBunt(), {}, 'klein');

sheet.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const typen = vorschau.typen;
  console.log('Vorschau:', contactSheet(join(dir, 'zauber-typen-a.png'), typen.slice(0, 22), { scale: 4, cols: 6, night: true }));
  console.log('Vorschau:', contactSheet(join(dir, 'zauber-typen-b.png'), typen.slice(22), { scale: 4, cols: 6, night: true }));
  console.log('Vorschau:', contactSheet(join(dir, 'zauber-klein.png'), vorschau.klein, { scale: 6, cols: 10, night: true }));
}
