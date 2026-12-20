// HD-Objektblatt des Packs „ausbau“ (Dachboden, Keller & Anbau), plan/04 H2 Teil 1. Nur Grafik, kein Einbau.
// Start: node src/packs/41-ausbau/art-src/ausbau.mjs [--vorschau]   → art/ausbau.png + art/ausbau.json
// Die Ortsbilder (ort.ausbau:*, auch das Gerüst aus backdropDyn) zeichnet ort-*.mjs, nicht diese Datei.
//
// Bestand (Frame-Name → Herkunft in 20-typen.js / 00-pack.js / 10-orte.js). Größen in HD-px (= 2× logisch).
// Pivot = Sprite-Pixel, das auf (x, y+h) des Typs bzw. auf den Partikel-/Handpunkt fällt (sonst unten links).
//  ausbau:dachleiter.zu            24×40   dachleiter 12×20 draw, !s.on && !s.open: Klappe zu, Zugschnur mit Griff
//  ausbau:dachleiter.offen         32×128  s.on || s.open>0: Klappe hängt links, Leiter bis zum Boden (Ebene 1:
//                                          Decke 56 → Boden 120 = 64 logisch), Pivot (6,40)
//  ausbau:dachluke                 36×28   dachluke 16×10, Leiter aus dem Boden, Deckel lehnt rechts, Pivot (0,28)
//  ausbau:dachluke.offen.0-3       36×28   s.open>0: Deckel wackelt (wk = round(sin(t·20)) → 0,+1,0,−1), Tag
//  ausbau:kellertuer.zu(.nacht)    28×56   kellertuer 14×28 (tuer 'keller'): Holz, Bullauge (Nachtglas)
//  ausbau:kellertuer.offen         28×56   s.open>0: warmes Licht, Türblatt zur Seite
//  ausbau:kellertreppe             48×68   kellertreppe 24×34: helle Tür oben, sechs Stufen, Handlauf
//  ausbau:baustelle(.nacht)        50×40   baustelle 24×20, s.bau=0: Schild mit Helm, Bagger, Sand, Pivot (2,40)
//  ausbau:baustelle.bau1-3.0-2     50×40   s.bau>0: ceil(bau·3) Ziegelreihen, Baggerarm ARM[floor(t·3)%3], Tags
//  ausbau:anbautuer.zu(.nacht)     40×70   anbautuer 14×32 (tuer 'glas' + Vordach), Pivot (6,70)
//  ausbau:anbautuer.offen          40×70
//  ausbau:anbautuer2.zu(.nacht)    40×70   anbautuer2 (tuer 'bunt' + Vordach), Blümchen im Glas
//  ausbau:anbautuer2.offen         40×70
//  ausbau:glastuer.zu(.nacht)      28×64   glastuer 14×32 (tuer 'glas'), weiß
//  ausbau:glastuer.offen           28×64
//  ausbau:glastuer2.zu(.nacht)     28×64   glastuer2 (tuer 'bunt'), rosa
//  ausbau:glastuer2.offen          28×64
//  ausbau:geruempelkiste.zu        36×24   geruempelkiste 18×12, Deckel zu, Staubflöckchen
//  ausbau:geruempelkiste.offen     40×34   s.open>0: Deckel steht links, Spielsachen schauen heraus, Pivot (4,34)
//  ausbau:werkbank                 48×36   werkbank 24×18: Lochwand mit Säge, Schlüssel, Schraubenzieher, Hammer
//  ausbau:werkbank.offen.0-1       48×36   s.open>0: Hammer hebt sich (floor(t·6)%2), Tag
//  ausbau:werkbank.benutzt         48×36   o.occ[0]: ein Vogelhaus entsteht auf der Bank
//  ausbau:hochbett                 64×68   hochbett 32×34: Bett oben, Leiter, Kuschelkissen und Lichterkette unten
//  ausbau:etagenbett               60×64   etagenbett 30×32: gelbe Decke oben, blaue unten, Leiter
//  ausbau:haengesessel             40×52   haengesessel 14×26 in Ruhe (Korbei am Seil), Pivot (6,52)
//  ausbau:haengesessel.schaukeln.0-7 40×52 s.v>0: Ei pendelt (sin(t·3)·1,5 logisch), 8 Frames à 262 ms, Tag
//  ausbau:haengesessel.seil         8×160  overlay: Seil von der Decke (L.ceilY) bis zum Drehring oben am Sessel,
//                                          Deckenplatte mit Öse oben; Ausschnitt nach Raumhöhe, Pivot (0,0)
//  ausbau:sitzsack.v0-3            28×20   sitzsack 14×10, o.state.variant 0-3: rosa, türkis, lila, orange
//  ausbau:sitzsack.v0-3.benutzt    28×20   s.wiggle>0,3 oder o.occ[0]: plattgedrückt (oben 1 logisch tiefer)
//  ausbau:vorratsregal             44×60   vorratsregal 22×30: Gläser mit Deckeln, Apfelkiste
//  ausbau:vorratsregal.offen.0-3   44×60   s.open>0: Gläser hüpfen (round(sin(t·24))), Tag
//  ausbau:gluehbirne.aus           20×20   gluehbirne 10×10, !s.on
//  ausbau:gluehbirne.an            20×22   s.on: warm mit Strahlen (ein Strahl ragt 1 logisch unter das Rechteck),
//                                          Pivot (0,20)
//  ausbau:rundfenster(.nacht)      28×28   rundfenster 14×14: rundes Holzfenster, nachts Nachtglas mit Sternchen
//  ausbau:rundfenster.offen(.nacht) 28×28  s.open>0: ein Vögelchen schaut herein
//  ausbau:kellerfenster(.nacht)    36×22   kellerfenster 16×10 + Fensterbank (ragt 1 logisch heraus), Gras und
//                                          Blümchen vor dem Glas, Pivot (2,20)
//  ausbau:kellerfenster.wackeln.0-3 36×22  s.wiggle>0: Blümchen wippt (round(sin(t·20)·wiggle)), Tag
//  ausbau:kuebelpflanze            24×44   kuebelpflanze 12×22: Terrakotta-Kübel, Blätter, zwei Blüten
//  ausbau:vogelhaus                20×24   vogelhaus 10×12 (Ding), rotes Dach, Flugloch
//  ausbau:vogelhaus.offen          20×26   s.open>0: Vögelchen sitzt auf dem Dach (1 logisch darüber), Pivot (0,26)
//  item.ausbau:vogelhaus           18×14   items['ausbau:vogelhaus'].draw(x, y), Pivot = Handpunkt (8,12)
//  pose.ausbau:haemmern.over       6×12    poses['ausbau:haemmern'].overlay: Hammer an F.handR, Pivot (2,10)
//  p.ausbau:staub                  4×4     particles: Staubflocke, Pivot (0,0)
//  p.ausbau:span                   6×4     Holzspan, Pivot (0,0)
//  p.ausbau:teddy                  10×12   Fund aus der Kiste: Teddy, Pivot (4,6)
//  p.ausbau:hut                    14×8    Fund: lila Hut, Pivot (6,4)
//  p.ausbau:ball                   10×10   Fund: roter Ball, Pivot (4,4)
//  p.ausbau:feder                  6×10    Fund: türkise Feder, Pivot (2,4)
//  p.ausbau:muenze                 10×10   Fund: Münze (ohne Ziffern), Pivot (4,4)
//  icon.ausbau:dachboden           14×14   10-orte.js locations[].icon (7×7-Karte): Dach mit Fensterlicht
//  icon.ausbau:keller              14×14   Glühbirne über Steintreppe
//  icon.ausbau:anbau               14×14   Glashaus mit Pflanzen
//  icon.ausbau:kinderzimmer        14×14   Etagenbett
// Nicht im Pack: species, looks, faces, charLayers, eigene icons-Registry. Partikel-Funde sind größer als 8×8,
// weil sie heute schon 5×6 logisch sind (wie Symbole, nicht wie Funken).
import { Sprite, RAMPS, PAL, hd } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const T = (n) => `ausbau:${n}`;

// ------------------------------------------------------------------ Rampen (nur PAL/RAMPS-Töne)
const WOOD = RAMPS.wood, WAL = RAMPS.walnut, BIRCH = RAMPS.birch, STEEL = RAMPS.steel;
const GLASS = RAMPS.glass, LAMP = RAMPS.lamp, YEL = RAMPS.yellow, GOLD = RAMPS.gold;
const GLASSN = [PAL.night0, PAL.night1, PAL.glassNight, PAL.night3, PAL.night4];
const KORB = [WOOD[0], WOOD[1], WOOD[3], WOOD[4], RAMPS.sand[4]];             // Weide, Mitte = '#dfa772'
const KORB_IN = [WAL[0], WAL[1], WAL[2], WAL[3], WAL[4]];                       // Innenseite des Eis
const TERRA = [RAMPS.brick[0], RAMPS.brick[2], RAMPS.brick[3], RAMPS.brick[4], RAMPS.orange[4]];
const DECKE = [RAMPS.lilac[0], RAMPS.lilac[2], RAMPS.lilac[3], RAMPS.lilac[4], PAL.white];
const ZIEGEL = [RAMPS.brick[0], RAMPS.brick[1], RAMPS.brick[3], RAMPS.brick[4], RAMPS.orange[4]];
const WHITE = RAMPS.porcelain;                                                    // weiß lackiert
const LEAF = RAMPS.leaf, GRASS = RAMPS.grass;
const SACK = [RAMPS.pink, RAMPS.teal, RAMPS.lilac, RAMPS.orange];

/** Diagonaler Glanzstrich von links unten nach rechts oben. */
function glint(s, x, y, len, c) {
  for (let i = 0; i < len; i++) s.set(x + i, y + len - 1 - i, c);
}

/** Glasscheibe: Grundton, Schatten unter dem Rahmen, Glanzstriche (nachts gedämpft). */
function pane(s, x, y, w, h, night, { glintOn = true } = {}) {
  const g = night ? GLASSN : GLASS;
  s.rect(x, y, w, h, g[2]);
  s.rect(x, y, w, 1, g[1]);
  s.rect(x, y, 1, h, g[1]);
  if (glintOn && w >= 5 && h >= 6) {
    const n = Math.min(4, w - 2, h - 3);
    glint(s, x + 2, y + 2, n, g[4]);
    if (w >= 6) glint(s, x + 2, y + 2 + n, Math.min(2, n), g[3]);
  }
}

/** Kleiner Knauf 2×3 mit Glanz. */
function knob(s, x, y) {
  s.rect(x, y, 2, 3, GOLD[2]).set(x, y, GOLD[4]).set(x + 1, y + 2, GOLD[1]);
}

/** Kleines Blauvögelchen nach links schauend (6×5), Auge mit Glanz, orangener Schnabel. */
function vogel(s, x, y) {
  s.part((p) => {
    p.rect(x + 1, y + 1, 5, 3, RAMPS.blue[2]).rect(x + 2, y, 3, 1, RAMPS.blue[2]);
    p.rect(x + 2, y + 3, 4, 1, RAMPS.blue[3]);                 // Bauch hell
    p.rect(x + 4, y + 1, 2, 1, RAMPS.blue[1]);                 // Flügel
    p.set(x + 2, y + 1, PAL.eye).set(x + 2, y, RAMPS.blue[3]);
  }, RAMPS.blue);
  s.rect(x - 1, y + 2, 2, 1, RAMPS.orange[2]);                 // Schnabel
}

// ------------------------------------------------------------------ Türen
const TUER_ART = {
  glas: { z: [STEEL[0], STEEL[2], STEEL[3], STEEL[4], PAL.white], b: WHITE },
  bunt: { z: RAMPS.pink, b: [RAMPS.pink[0], RAMPS.pink[1], RAMPS.pink[2], RAMPS.pink[3], RAMPS.pink[4]] },
  keller: { z: WAL, b: [WAL[0], WAL[2], WAL[3], WOOD[3], WOOD[4]] },
};

function tuer(art, offen, night, vordach) {
  const W = 28, H = art === 'keller' ? 56 : 64;
  const ox = vordach ? 6 : 0, oy = vordach ? 6 : 0;
  const s = new Sprite(W + 2 * ox, H + oy);
  const { z, b } = TUER_ART[art];
  if (vordach) {
    s.part((p) => {
      p.rect(1, 1, W + 2 * ox - 2, 4, RAMPS.roof[2]);
      p.rect(1, 1, W + 2 * ox - 2, 1, RAMPS.roof[3]).set(2, 1, RAMPS.roof[4]);
      p.rect(1, 4, W + 2 * ox - 2, 1, RAMPS.roof[1]);
      for (let x = 4; x < W + 2 * ox - 2; x += 5) p.rect(x, 2, 1, 2, RAMPS.roof[1]);
    }, RAMPS.roof);
  }
  // Zarge
  s.part((p) => {
    p.rect(ox + 1, oy + 1, W - 2, H - 1, z[2]);
    p.rect(ox + 1, oy + 1, W - 2, 1, z[3]).rect(ox + 1, oy + 1, 1, H - 1, z[3]);
    p.rect(ox + W - 2, oy + 2, 1, H - 2, z[1]);
  }, z);
  if (offen) {
    // Warmes Licht von drinnen, Boden leuchtet, Türblatt steht rechts zur Seite
    s.rect(ox + 3, oy + 3, W - 6, H - 3, LAMP[2]);
    s.rect(ox + 3, oy + 3, W - 6, 2, LAMP[1]);
    s.rect(ox + 3, oy + 3, 2, H - 3, LAMP[1]);
    s.dither(ox + 5, oy + 5, W - 8, 2, LAMP[2], { only: LAMP[1] });
    s.rect(ox + 5, oy + H - 9, W - 10, 4, LAMP[3]);
    s.rect(ox + 5, oy + H - 9, W - 10, 1, LAMP[4]);
    s.part((p) => {
      p.rect(ox + W - 7, oy + 3, 4, H - 3, b[2]);
      p.rect(ox + W - 7, oy + 3, 1, H - 3, b[3]);
      p.rect(ox + W - 4, oy + 3, 1, H - 3, b[1]);
      p.rect(ox + W - 6, oy + Math.round(H / 2) + 2, 2, 3, GOLD[2]);
    }, b);
    return s;
  }
  // Türblatt
  s.part((p) => {
    p.rect(ox + 3, oy + 3, W - 6, H - 3, b[2]);
    p.rect(ox + 3, oy + 3, W - 6, 1, b[3]).rect(ox + 3, oy + 3, 1, H - 3, b[3]);
    p.rect(ox + W - 4, oy + 4, 1, H - 4, b[1]);
    p.set(ox + 4, oy + 3, b[4]);
  }, b[0]);
  if (art === 'keller') {
    // Bretter
    for (const bx of [10, 18]) {
      s.rect(ox + bx, oy + 4, 1, H - 4, b[1]);
      s.rect(ox + bx + 1, oy + 4, 1, H - 4, b[3]);
    }
    // Querriegel
    for (const ry of [oy + 30, oy + H - 8]) {
      s.rect(ox + 4, ry, W - 8, 3, b[1]);
      s.rect(ox + 4, ry, W - 8, 1, b[3]);
    }
    // Bullauge
    s.part((p) => {
      p.circle(14.5, oy + 14.5, 6, STEEL[2]);
      p.circle(14.5, oy + 14.5, 4.2, (night ? GLASSN : GLASS)[2]);
      p.set(10, oy + 11, STEEL[4]).set(11, oy + 10, STEEL[3]).set(12, oy + 9, STEEL[3]);
      p.rect(18, oy + 18, 2, 1, STEEL[1]).set(19, oy + 17, STEEL[1]);
      const g = night ? GLASSN : GLASS;
      p.rect(12, oy + 12, 2, 1, g[4]).set(12, oy + 13, g[4]).set(15, oy + 17, g[1]).set(16, oy + 16, g[1]);
    }, STEEL);
  } else {
    // Glasfelder: vier Scheiben in einem vertieften Rahmen
    const gx = ox + 6, gy = oy + 6, gw = 16, gh = H - 18;
    s.rect(gx - 1, gy - 1, gw + 2, gh + 2, b[1]);
    s.rect(gx - 1, gy + gh, gw + 2, 1, b[3]);
    s.rect(gx + gw, gy - 1, 1, gh + 2, b[3]);
    const tY = oy + 24;
    pane(s, gx, gy, 7, tY - gy, night);
    pane(s, gx + 9, gy, 7, tY - gy, night);
    pane(s, gx, tY + 2, 7, gy + gh - tY - 2, night);
    pane(s, gx + 9, tY + 2, 7, gy + gh - tY - 2, night);
    s.rect(gx + 7, gy, 2, gh, b[2]).rect(gx + 8, gy, 1, gh, b[1]);
    s.rect(gx, tY, gw, 2, b[2]).rect(gx, tY + 1, gw, 1, b[1]);
    if (art === 'bunt') {   // Blümchen im oberen linken Glas
      const fx = gx + 3, fy = gy + 9;
      s.rect(fx - 2, fy, 2, 2, YEL[2]).rect(fx + 2, fy, 2, 2, YEL[2]);
      s.rect(fx, fy - 2, 2, 2, YEL[3]).rect(fx, fy + 2, 2, 2, YEL[1]);
      s.rect(fx, fy, 2, 2, RAMPS.orange[2]);
    }
    // Sockelfeld unten
    s.rect(ox + 6, oy + H - 9, 16, 1, b[1]);
    s.rect(ox + 6, oy + H - 8, 16, 1, b[3]);
  }
  knob(s, ox + W - 7, oy + Math.round(H / 2) + 3);
  return s;
}

// ------------------------------------------------------------------ Klappleiter, Luke, Treppe
function dachleiterZu() {
  const s = hd(12, 20);
  s.rect(0, 0, 24, 2, WOOD[0]);                                  // Deckenrand
  s.part((p) => {
    p.rect(1, 2, 22, 6, WOOD[2]);
    p.rect(1, 2, 22, 1, WOOD[1]);                                // Fuge zur Decke
    p.rect(1, 3, 22, 1, WOOD[3]).set(2, 3, WOOD[4]);
    p.rect(1, 7, 22, 1, WOOD[1]);
    p.rect(4, 5, 16, 1, WOOD[1]);                                // Klappe
  }, WOOD);
  s.rect(12, 9, 1, 22, WAL[3]).rect(13, 9, 1, 22, WAL[2]);        // Zugschnur
  s.part((p) => {                                                // Griff
    p.rrect(8, 31, 10, 6, YEL[2], 2);
    p.rect(10, 33, 6, 2, null);
    p.rect(9, 31, 4, 1, YEL[3]).set(9, 32, YEL[4]);
    p.rect(9, 35, 8, 1, YEL[1]);
  }, YEL);
  return s;
}

function dachleiterOffen() {
  const s = new Sprite(32, 128);
  const ox = 6;
  s.rect(ox - 2, 0, 28, 2, WOOD[0]);
  s.rect(ox - 2, 2, 28, 2, WOOD[1]);
  s.rect(ox + 1, 2, 22, 3, LAMP[2]);                              // Licht vom Dachboden
  s.rect(ox + 1, 2, 22, 1, LAMP[3]);
  // Klappe hängt links herunter
  s.part((p) => {
    p.rect(1, 4, 4, 24, WOOD[2]);
    p.rect(1, 4, 1, 24, WOOD[3]).rect(4, 4, 1, 24, WOOD[1]);
    p.rect(2, 14, 2, 4, WOOD[1]);
  }, WOOD);
  // Holme und Sprossen
  s.part((p) => {
    for (const hx of [ox + 2, ox + 18]) {
      p.rect(hx, 5, 4, 123, WOOD[2]);
      p.rect(hx, 5, 1, 123, WOOD[3]);
      p.rect(hx + 3, 5, 1, 123, WOOD[1]);
    }
    for (let y = 12; y < 124; y += 12) {
      p.rect(ox + 6, y, 12, 2, WOOD[2]);
      p.rect(ox + 6, y, 12, 1, WOOD[3]);
    }
  }, WOOD);
  s.rect(ox + 2, 126, 4, 2, WOOD[1]).rect(ox + 18, 126, 4, 2, WOOD[1]);
  return s;
}

function dachluke(wk) {
  const s = new Sprite(36, 28);
  // Lukenöffnung im Boden
  s.rect(0, 24, 26, 4, WAL[0]);
  s.rect(1, 24, 24, 1, WAL[1]);
  // Leiter
  s.part((p) => {
    for (const hx of [4, 18]) {
      p.rect(hx, 7, 4, 19, WOOD[2]);
      p.rect(hx, 7, 1, 19, WOOD[3]).rect(hx + 3, 7, 1, 19, WOOD[1]);
      p.rect(hx + 1, 6, 2, 1, WOOD[3]);
    }
    for (const y of [13, 21]) p.rect(8, y, 10, 2, WOOD[2]).rect(8, y, 10, 1, WOOD[3]);
  }, WOOD);
  // Deckel lehnt rechts daneben
  const dx = 27 + 2 * wk;
  s.part((p) => {
    p.rect(dx, 1, 7, 26, WOOD[2]);
    p.rect(dx, 1, 7, 1, WOOD[3]).rect(dx, 1, 1, 26, WOOD[3]).set(dx + 1, 2, WOOD[4]);
    p.rect(dx + 6, 2, 1, 25, WOOD[1]);
    p.rect(dx + 3, 2, 1, 25, WOOD[1]);                            // Brettfuge
    p.rect(dx + 2, 12, 3, 3, STEEL[2]).set(dx + 2, 12, STEEL[3]);  // Beschlag
  }, WOOD);
  return s;
}

function kellertreppe() {
  const s = hd(24, 34);
  // Helle Tür oben links
  s.part((p) => {
    p.rect(1, 1, 16, 25, WOOD[2]);
    p.rect(1, 1, 16, 1, WOOD[3]).rect(1, 1, 1, 25, WOOD[3]);
    p.rect(3, 3, 12, 23, LAMP[2]);
    p.rect(3, 3, 12, 6, LAMP[3]).rect(5, 4, 4, 2, LAMP[4]);
    p.rect(3, 22, 12, 4, LAMP[1]);
    p.dither(3, 20, 12, 2, LAMP[1], { only: LAMP[2] });
  }, WOOD);
  // Stufen (hinten nach vorn, jede deckt die linke Hälfte der vorigen)
  s.part((p) => {
    for (let i = 5; i >= 0; i--) {
      const sx = 36 - 6 * i, sy = 60 - 8 * i;
      const fill = i % 2 ? WOOD[2] : WOOD[3];
      p.rect(sx, sy, 11, 67 - sy, fill);
      p.rect(sx, sy, 11, 1, WOOD[4]);
      p.rect(sx, sy + 1, 11, 1, i % 2 ? WOOD[3] : WOOD[4]);
      p.rect(sx, sy + 2, 1, 65 - sy, WOOD[1]);                    // Kante
    }
  }, WOOD);
  // Handlauf mit drei Pfosten
  s.part((p) => {
    for (const [px, top, bot] of [[42, 38, 59], [30, 26, 51], [18, 14, 35]]) p.rect(px, top, 2, bot - top + 1, WAL[2]);
    p.thickLine(44, 38, 16, 10, 0.6, WAL[2]);
    p.line(44, 37, 16, 9, WAL[3]);
  }, WAL);
  return s;
}

// ------------------------------------------------------------------ Baustelle
function baustelle(reihen, ph, night) {
  const s = new Sprite(50, 40);
  const ox = 2, by = 40;
  // Ziegelmauer wächst
  if (reihen > 0) {
    s.part((p) => {
      for (let r = 0; r < reihen; r++) {
        const y = by - 6 - 6 * r;
        p.rect(ox + 27, y, 18, 6, ZIEGEL[2]);
        p.rect(ox + 27, y, 18, 1, ZIEGEL[3]);
        p.rect(ox + 27, y + 5, 18, 1, ZIEGEL[1]);
        const off = r % 2 ? 4 : 9;
        for (let x = ox + 27 + off; x < ox + 45; x += 9) p.rect(x, y + 1, 1, 4, ZIEGEL[1]);
      }
    }, ZIEGEL);
  }
  // Pfosten und Schild
  s.part((p) => {
    p.rect(ox + 36, 16, 4, 24, WOOD[2]);
    p.rect(ox + 36, 16, 1, 24, WOOD[3]).rect(ox + 39, 16, 1, 24, WOOD[1]);
  }, WOOD);
  s.part((p) => {
    p.rect(ox + 27, 1, 20, 16, YEL[2]);
    p.rect(ox + 27, 1, 20, 1, YEL[3]).rect(ox + 27, 1, 1, 16, YEL[3]).set(ox + 28, 2, YEL[4]);
    p.rect(ox + 46, 2, 1, 15, YEL[1]);
    // Helm-Bild: Kuppel mit Krempe
    p.rrect(ox + 32, 3, 11, 8, RAMPS.orange[2], 3);
    p.rect(ox + 34, 4, 3, 1, RAMPS.orange[3]).set(ox + 33, 5, RAMPS.orange[3]).set(ox + 34, 5, RAMPS.orange[4]);
    p.rect(ox + 41, 6, 1, 3, RAMPS.orange[1]);
    p.rect(ox + 30, 9, 15, 2, RAMPS.orange[1]).rect(ox + 30, 9, 15, 1, RAMPS.orange[2]);
    // Warnstreifen unten
    for (let x = ox + 27; x < ox + 47; x += 4) p.rect(x, 13, 2, 3, RAMPS.orange[2]);
    p.rect(ox + 27, 16, 20, 1, YEL[1]);
  }, YEL);
  // Sandhaufen
  s.part((p) => {
    p.ellipse(9.5, 41, 9, 8.5, RAMPS.sand[2]);
    p.shadeShape(RAMPS.sand[2], RAMPS.sand, { depth: 1, highlight: 1 });
    p.set(6, 36, RAMPS.sand[1]).set(12, 38, RAMPS.sand[1]).set(9, 34, RAMPS.sand[4]);
  }, RAMPS.sand);
  // Bagger: Ketten, Wanne, Kabine, Arm mit Schaufel
  s.part((p) => {
    p.rrect(ox + 6, 33, 22, 7, RAMPS.charcoal[2], 2);
    p.rect(ox + 8, 33, 18, 1, RAMPS.charcoal[3]);
    for (const wx of [ox + 9, ox + 16, ox + 23]) p.rect(wx, 35, 3, 3, STEEL[2]).set(wx, 35, STEEL[3]);
  }, RAMPS.charcoal);
  const g = night ? GLASSN : GLASS;
  s.part((p) => {   // Kabine
    p.rect(ox + 16, 11, 10, 13, YEL[2]);
    p.rect(ox + 16, 11, 10, 1, YEL[3]).rect(ox + 16, 11, 1, 13, YEL[3]).set(ox + 17, 12, YEL[4]);
    p.rect(ox + 25, 12, 1, 12, YEL[1]);
    pane(p, ox + 18, 13, 6, 7, night, { glintOn: false });
    p.set(ox + 20, 15, g[4]).set(ox + 21, 14, g[4]).set(ox + 20, 17, g[3]);
  }, YEL);
  s.part((p) => {   // Wanne mit Streifen und Lampe
    p.rect(ox + 8, 23, 19, 10, YEL[2]);
    p.rect(ox + 8, 23, 19, 1, YEL[3]).rect(ox + 8, 23, 1, 10, YEL[3]).set(ox + 9, 24, YEL[4]);
    p.rect(ox + 8, 32, 19, 1, YEL[1]).rect(ox + 26, 24, 1, 9, YEL[1]);
    p.rect(ox + 9, 28, 17, 2, RAMPS.orange[2]).rect(ox + 9, 29, 17, 1, RAMPS.orange[1]);
    p.rect(ox + 10, 25, 3, 2, LAMP[3]).set(ox + 10, 25, PAL.pure);
  }, YEL);
  const ay = 14 + [0, -4, -2][ph];
  s.part((p) => {
    p.rect(ox + 3, ay, 13, 4, RAMPS.orange[2]);
    p.rect(ox + 3, ay, 13, 1, RAMPS.orange[3]);
    p.rect(ox + 3, ay + 3, 13, 1, RAMPS.orange[1]);
    p.rect(ox + 12, ay + 1, 2, 2, STEEL[2]).set(ox + 12, ay + 1, STEEL[3]);
  }, RAMPS.orange);
  s.part((p) => {   // Schaufel
    p.poly([[0, ay + 2], [7, ay + 2], [7, ay + 9], [2, ay + 9]], STEEL[2]);
    p.rect(1, ay + 2, 6, 1, STEEL[3]);
    p.rect(3, ay + 8, 4, 1, STEEL[1]);
  }, STEEL);
  return s;
}

// ------------------------------------------------------------------ Gerümpelkiste
function kisteKorpus(s, ox, oy) {
  s.part((p) => {
    p.rect(ox + 1, oy + 9, 34, 14, WAL[2]);
    p.rect(ox + 1, oy + 9, 34, 2, WAL[3]).set(ox + 2, oy + 9, WAL[4]);
    p.rect(ox + 1, oy + 21, 34, 2, WAL[1]);
    p.rect(ox + 34, oy + 9, 1, 14, WAL[1]);
    p.rect(ox + 1, oy + 15, 34, 1, WAL[1]);                     // Brettfuge
  }, WAL);
  for (const bx of [ox + 7, ox + 25]) {                         // Beschläge
    s.rect(bx, oy + 9, 4, 14, STEEL[2]);
    s.rect(bx, oy + 9, 1, 14, STEEL[3]).rect(bx + 3, oy + 9, 1, 14, STEEL[1]);
    s.set(bx + 1, oy + 12, STEEL[4]).set(bx + 1, oy + 19, STEEL[4]);
  }
  s.part((p) => {                                               // Schloss
    p.rect(ox + 15, oy + 11, 6, 6, GOLD[2]);
    p.rect(ox + 15, oy + 11, 6, 1, GOLD[3]).set(ox + 15, oy + 11, GOLD[4]);
    p.rect(ox + 17, oy + 13, 2, 2, GOLD[0]);
  }, GOLD);
  s.rect(ox + 30, oy + 18, 2, 1, RAMPS.stone[4]).rect(ox + 3, oy + 19, 2, 1, RAMPS.stone[4]);   // Staub
}

function kisteZu() {
  const s = hd(18, 12);
  kisteKorpus(s, 0, 0);
  s.part((p) => {
    p.rrect(1, 1, 34, 9, WAL[2], 3);
    p.rect(3, 2, 30, 2, WAL[3]).set(4, 2, WAL[4]).set(5, 2, WAL[4]);
    p.rect(1, 8, 34, 2, WAL[1]);
    p.rect(34, 4, 1, 5, WAL[1]);
  }, WAL);
  for (const bx of [7, 25]) {
    s.rect(bx, 1, 4, 9, STEEL[2]);
    s.rect(bx, 1, 1, 9, STEEL[3]).rect(bx + 3, 1, 1, 9, STEEL[1]);
  }
  s.rect(13, 3, 2, 1, RAMPS.stone[4]).rect(20, 5, 2, 1, RAMPS.stone[4]).set(29, 3, RAMPS.stone[3]);   // Staubflöckchen
  return s;
}

function kisteOffen() {
  const s = new Sprite(40, 34);
  const ox = 4, oy = 10;
  // Innenraum und Spielsachen
  s.rect(ox + 2, oy + 5, 32, 5, WAL[0]);
  s.part((p) => p.circle(ox + 12, oy + 5, 3.5, RAMPS.pink[2]).set(ox + 11, oy + 3, RAMPS.pink[4]).set(ox + 10, oy + 4, RAMPS.pink[3]), RAMPS.pink);
  s.part((p) => p.rect(ox + 20, oy + 3, 6, 5, RAMPS.blue[2]).rect(ox + 20, oy + 3, 6, 1, RAMPS.blue[3]).set(ox + 22, oy + 5, RAMPS.blue[4]), RAMPS.blue);
  s.sparkle(ox + 28, oy + 4, YEL[2], 1, YEL[3]);
  s.set(ox + 28, oy + 4, YEL[4]);
  kisteKorpus(s, ox, oy);
  s.rect(ox + 1, oy + 8, 34, 1, WAL[0]);
  // Deckel steht links hoch
  s.part((p) => {
    p.rect(1, 1, 6, 17, WAL[2]);
    p.rect(1, 1, 1, 17, WAL[3]).rect(1, 1, 6, 1, WAL[3]).set(2, 2, WAL[4]);
    p.rect(6, 2, 1, 16, WAL[1]);
    p.rect(2, 6, 4, 3, STEEL[2]).rect(2, 6, 4, 1, STEEL[3]);
  }, WAL);
  return s;
}

// ------------------------------------------------------------------ Werkbank
function werkbank(hammerAuf, benutzt) {
  const s = hd(24, 18);
  // Lochwand
  s.part((p) => {
    p.rect(5, 1, 38, 13, BIRCH[3]);
    p.rect(5, 1, 38, 1, WOOD[3]);
    p.pattern(7, 3, 35, 10, BIRCH[1], { kind: 'dots', step: 4, only: BIRCH[3] });
  }, BIRCH);
  // Säge
  s.part((p) => {
    p.poly([[11, 4], [20, 4], [20, 7], [11, 9]], STEEL[3]);
    p.rect(11, 4, 9, 1, STEEL[4]);
    for (let x = 12; x < 20; x += 2) p.set(x, 8 - Math.floor((x - 11) / 4), STEEL[1]);
  }, STEEL);
  s.part((p) => p.rrect(6, 2, 5, 8, WOOD[2], 1).rect(8, 4, 1, 4, WOOD[0]).set(7, 3, WOOD[3]), WOOD);
  // Schraubenschlüssel
  s.part((p) => {
    p.rect(26, 4, 2, 8, STEEL[2]);
    p.rect(24, 2, 6, 3, STEEL[2]).rect(26, 2, 2, 2, null);
    p.set(24, 2, STEEL[3]).set(26, 4, STEEL[3]);
  }, STEEL);
  // Schraubenzieher
  s.part((p) => {
    p.rrect(35, 2, 4, 6, RAMPS.red[2], 1).rect(35, 3, 1, 4, RAMPS.red[3]);
    p.rect(36, 8, 2, 4, STEEL[2]).set(36, 8, STEEL[3]);
  }, RAMPS.red);
  // Beine, Querbrett, Werkzeugkiste
  s.part((p) => {
    for (const lx of [4, 40]) p.rect(lx, 21, 4, 15, WOOD[1]).rect(lx, 21, 1, 15, WOOD[2]);
    p.rect(8, 28, 32, 3, WOOD[1]).rect(8, 28, 32, 1, WOOD[2]);
  }, WOOD);
  s.part((p) => {
    p.rect(12, 23, 10, 5, RAMPS.red[2]);
    p.rect(12, 23, 10, 1, RAMPS.red[3]).set(12, 23, RAMPS.red[4]);
    p.rect(12, 27, 10, 1, RAMPS.red[1]);
    p.rect(15, 21, 4, 1, STEEL[2]);
    p.rect(16, 25, 2, 1, STEEL[3]);
  }, RAMPS.red);
  // Platte
  s.part((p) => {
    p.rect(1, 15, 46, 6, WOOD[2]);
    p.rect(1, 15, 46, 2, WOOD[3]).set(2, 15, WOOD[4]).set(3, 15, WOOD[4]);
    p.rect(1, 20, 46, 1, WOOD[1]);
    p.rect(46, 16, 1, 4, WOOD[1]);
  }, WOOD);
  // Halbfertiges Vogelhaus
  if (benutzt) {
    s.part((p) => {
      p.rect(11, 8, 10, 6, BIRCH[3]);
      p.rect(11, 8, 1, 6, BIRCH[4]);
      p.rect(14, 10, 3, 3, WAL[0]);
    }, BIRCH);
    s.part((p) => p.rect(9, 6, 14, 2, RAMPS.red[2]).rect(9, 6, 14, 1, RAMPS.red[3]), RAMPS.red);
  }
  // Hammer
  const hy = hammerAuf ? -4 : 0;
  s.part((p) => {
    p.rect(27, 12 + hy, 10, 2, WAL[2]).rect(27, 12 + hy, 10, 1, WAL[3]);
    p.rect(36, 8 + hy, 4, 6, STEEL[2]).set(36, 8 + hy, STEEL[3]).rect(39, 9 + hy, 1, 5, STEEL[1]);
  }, WAL[0]);
  return s;
}

// ------------------------------------------------------------------ Betten
function pfosten(p, x, h) {
  p.rect(x, 1, 5, h - 1, WOOD[2]);
  p.rect(x, 1, 1, h - 1, WOOD[3]).rect(x + 4, 1, 1, h - 1, WOOD[1]);
  p.rect(x + 1, 1, 3, 1, WOOD[4]);
}

function kissen(s, x, y, w = 11, h = 6) {
  s.part((p) => {
    p.rrect(x, y, w, h, RAMPS.cream[3], 2);
    p.rect(x + 1, y + h - 2, w - 2, 1, RAMPS.cream[1]);
    p.rect(x + 2, y + 1, 3, 1, PAL.pure);
  }, RAMPS.cream);
}

function hochbett() {
  const s = hd(32, 34);
  // Kuschelkissen unten
  s.part((p) => {
    p.rrect(8, 60, 22, 8, RAMPS.teal[2], 2);
    p.rect(9, 60, 20, 2, RAMPS.teal[3]).set(10, 60, RAMPS.teal[4]);
    p.rect(9, 66, 20, 1, RAMPS.teal[1]);
    p.rect(18, 62, 2, 4, RAMPS.teal[1]);
  }, RAMPS.teal);
  // Lichterkette
  const kette = [[7, 33], [13, 35], [19, 36], [25, 36], [31, 35], [37, 33]];
  for (let i = 0; i + 1 < kette.length; i++) s.line(kette[i][0], kette[i][1], kette[i + 1][0], kette[i + 1][1], RAMPS.leaf[1]);
  const birnen = [YEL, RAMPS.pink, YEL, RAMPS.teal, RAMPS.pink];
  for (let i = 0; i < birnen.length; i++) {
    const [bx, by] = kette[i + 1];
    s.rect(bx - 1, by + 1, 2, 2, birnen[i][2]).set(bx - 1, by + 1, birnen[i][4]);
  }
  // Pfosten
  s.part((p) => { pfosten(p, 1, 68); pfosten(p, 58, 68); }, WOOD);
  // Leiter rechts
  s.part((p) => {
    p.rect(44, 30, 2, 38, WOOD[1]).rect(54, 30, 2, 38, WOOD[1]);
    for (let y = 34; y < 68; y += 8) p.rect(46, y, 8, 2, WOOD[2]).rect(46, y, 8, 1, WOOD[3]);
  }, WOOD);
  // Matratze, Kissen, Decke
  s.part((p) => p.rect(6, 16, 52, 6, RAMPS.cream[2]).rect(6, 16, 52, 1, RAMPS.cream[3]), RAMPS.cream);
  kissen(s, 8, 12);
  s.part((p) => {
    p.rrect(22, 13, 36, 9, DECKE[2], 2);
    p.rect(23, 13, 34, 2, DECKE[3]).set(24, 13, DECKE[4]);
    p.rect(23, 20, 34, 1, DECKE[1]);
    for (let x = 26; x < 56; x += 10) p.rect(x, 16, 2, 2, PAL.white);
  }, DECKE);
  // Bettkasten und Rausfallschutz
  s.part((p) => {
    p.rect(1, 22, 62, 8, WOOD[2]);
    p.rect(1, 22, 62, 2, WOOD[3]).set(2, 22, WOOD[4]);
    p.rect(1, 29, 62, 1, WOOD[1]);
  }, WOOD);
  s.part((p) => {
    p.rect(6, 6, 36, 3, WOOD[2]).rect(6, 6, 36, 1, WOOD[3]);
    p.rect(16, 9, 2, 6, WOOD[1]).rect(28, 9, 2, 6, WOOD[1]);
  }, WOOD);
  return s;
}

function etagenbett() {
  const s = hd(30, 32);
  s.part((p) => { pfosten(p, 1, 64); pfosten(p, 54, 64); }, WOOD);
  // Leiter rechts
  s.part((p) => {
    p.rect(40, 8, 2, 40, WOOD[1]).rect(48, 8, 2, 40, WOOD[1]);
    for (let y = 12; y < 46; y += 8) p.rect(42, y, 6, 2, WOOD[2]).rect(42, y, 6, 1, WOOD[3]);
  }, WOOD);
  for (const [by, d] of [[16, YEL], [44, RAMPS.blue]]) {
    s.part((p) => p.rect(6, by, 48, 6, RAMPS.cream[2]).rect(6, by, 48, 1, RAMPS.cream[3]), RAMPS.cream);
    kissen(s, 8, by - 4, 10, 6);
    s.part((p) => {
      p.rrect(20, by - 2, 34, 8, d[2], 2);
      p.rect(21, by - 2, 32, 2, d[3]).set(22, by - 2, d[4]);
      p.rect(21, by + 4, 32, 1, d[1]);
      p.pattern(24, by + 1, 28, 2, d[3], { kind: 'dots', step: 6, only: d[2] });
    }, d);
    s.part((p) => {
      p.rect(6, by + 6, 48, 6, WOOD[2]);
      p.rect(6, by + 6, 48, 1, WOOD[3]);
      p.rect(6, by + 11, 48, 1, WOOD[1]);
    }, WOOD);
  }
  s.part((p) => {
    p.rect(6, 6, 36, 3, WOOD[2]).rect(6, 6, 36, 1, WOOD[3]);
    p.rect(18, 9, 2, 5, WOOD[1]).rect(30, 9, 2, 5, WOOD[1]);
  }, WOOD);
  return s;
}

// ------------------------------------------------------------------ Hängesessel
function haengesessel(sw) {
  const s = new Sprite(40, 52);
  const cx = 20 + sw;          // Mitte des Eis (Rechteck x ab 6, Mitte bei 6 + 14)
  // Drehring oben: hier endet das Seil von der Decke (ausbau:haengesessel.seil, zeichnet overlay)
  s.part((p) => p.rect(18, 0, 4, 4, STEEL[2]).rect(18, 0, 4, 1, STEEL[3]).rect(19, 1, 2, 2, STEEL[0]), STEEL);
  // Seil (zwei Stränge, 1 px hell + 1 px dunkel)
  s.line(19, 4, cx - 1, 16, WAL[3]);
  s.line(20, 4, cx, 16, WAL[2]);
  // Korbei
  s.part((p) => {
    p.ellipse(cx - 0.5, 33, 13, 16, KORB[2]);
    p.rect(cx - 5, 16, 10, 2, KORB[2]);
    p.shadeShape(KORB[2], KORB, { depth: 2, highlight: 1 });
    p.pattern(cx - 12, 19, 24, 28, KORB[1], { kind: 'diamonds', step: 6, only: KORB[2] });
    p.rect(cx - 6, 19, 5, 1, KORB[4]).rect(cx - 8, 21, 2, 2, KORB[3]);
  }, KORB);
  // Öffnung mit Kissen
  s.part((p) => {
    p.ellipse(cx + 0.5, 32, 8, 8, KORB_IN[2]);
    p.rect(cx - 7, 32, 16, 8, KORB_IN[2]);
    p.rect(cx - 6, 26, 6, 1, KORB_IN[1]);
    p.rect(cx - 7, 36, 16, 4, RAMPS.pink[2]);
    p.rect(cx - 7, 36, 16, 1, RAMPS.pink[3]).set(cx - 5, 36, RAMPS.pink[4]);
    p.rect(cx - 7, 39, 16, 1, RAMPS.pink[1]);
  }, KORB_IN);
  // Spitze unten
  s.part((p) => p.rect(cx - 3, 48, 6, 2, KORB[1]).rect(cx - 1, 50, 2, 1, KORB[1]), KORB);
  return s;
}

// Seil des Hängesessels von der Decke bis zum Drehring: oben Deckenplatte mit Öse, darunter das gedrehte Seil
// (Spalten 3/4 = Spalten 19/20 des Sessels, Drall alle 3 px). overlay schneidet es auf die Länge Decke → Sessel
// zu und wiederholt ab Zeile SEIL_KOPF + (h − SEIL_KOPF) % 3 (s. 20-typen.js), falls ein Raum noch höher ist.
const SEIL_KOPF = 6;
function haengeseil() {
  const s = new Sprite(8, 160);
  s.part((p) => {
    p.rect(1, 0, 6, 2, STEEL[2]).rect(1, 0, 6, 1, STEEL[3]);        // Deckenplatte
    p.set(1, 1, STEEL[1]).set(6, 1, STEEL[1]);                      // Schrauben
    p.rect(2, 2, 4, 3, STEEL[2]).rect(3, 3, 2, 1, STEEL[0]);        // Öse
  }, STEEL);
  for (let y = SEIL_KOPF - 1; y < s.h; y++) {
    s.set(3, y, y % 3 === 0 ? WAL[2] : WAL[3]);
    s.set(4, y, y % 3 === 1 ? WAL[1] : WAL[2]);
  }
  return s;
}

// ------------------------------------------------------------------ Sitzsack
function sitzsack(v, platt) {
  const s = hd(14, 10);
  const r = SACK[v];
  const dy = platt ? 2 : 0;
  s.part((p) => {
    p.ellipse(13.5, 13.5 + dy / 2, 12.5, 5.5 - dy / 2, r[2]);
    p.ellipse(12, 8.5 + dy, 7.5 + dy / 2, 6.5 - dy / 2, r[2]);
    p.rect(2, 14, 24, 5, r[2]);
    p.shadeShape(r[2], r, { depth: 2, highlight: 1 });
    p.rect(8, 4 + dy, 5, 1, r[4]).rect(7, 5 + dy, 2, 1, r[3]);
    p.line(15, 4 + dy, 17, 10 + dy, r[1]);                        // Naht
    p.rect(4, 17, 20, 1, r[1]);
  }, r);
  return s;
}

// ------------------------------------------------------------------ Vorratsregal
const FUELLUNG = [RAMPS.red, RAMPS.orange, YEL, RAMPS.lilac, RAMPS.pink, RAMPS.green];
const DECKEL = [RAMPS.red, RAMPS.blue, RAMPS.green];

function vorratsregal(hopf) {
  const s = hd(22, 30);
  s.part((p) => {
    p.rect(1, 1, 42, 58, WOOD[2]);
    p.rect(1, 1, 42, 1, WOOD[3]).rect(1, 1, 1, 58, WOOD[3]).set(2, 2, WOOD[4]);
    p.rect(42, 2, 1, 57, WOOD[1]);
    p.rect(3, 3, 38, 54, WOOD[4]);
    p.rect(3, 3, 38, 2, BIRCH[2]).rect(3, 3, 2, 54, BIRCH[2]);
  }, WOOD);
  for (let k = 0; k < 2; k++) {
    const sy = 18 + 18 * k;
    for (let j = 0; j < 3; j++) {
      const jx = 6 + 12 * j, jy = sy - 12 + ((j + k) % 2 ? hopf : 0);
      const f = FUELLUNG[(k * 3 + j) % FUELLUNG.length], d = DECKEL[(j + k) % 3];
      s.part((p) => {
        p.rect(jx, jy + 2, 8, 10, GLASS[3]);
        p.rect(jx, jy + 6, 8, 6, f[2]);
        p.rect(jx, jy + 6, 8, 1, f[3]);
        p.rect(jx + 6, jy + 7, 2, 5, f[1]);
        p.rect(jx + 1, jy + 3, 1, 3, PAL.pure);
        p.rect(jx + 1, jy + 8, 1, 2, f[4]);
      }, GLASS);
      s.part((p) => p.rect(jx - 1, jy, 10, 2, d[2]).rect(jx - 1, jy, 10, 1, d[3]), d);
    }
    s.part((p) => p.rect(2, sy, 40, 3, WOOD[1]).rect(2, sy, 40, 1, WOOD[2]), WOOD);
  }
  // Apfelkiste
  for (const [ax, c] of [[9, RAMPS.red], [16, RAMPS.green], [23, RAMPS.red], [30, YEL]]) {
    s.part((p) => p.circle(ax + 0.5, 43.5, 3, c[2]).set(ax, 42, c[4]).set(ax + 2, 45, c[1]).set(ax + 1, 40, RAMPS.leaf[1]), c);
  }
  s.part((p) => {
    p.rect(6, 45, 32, 9, BIRCH[3]);
    p.rect(6, 45, 32, 1, BIRCH[4]);
    p.rect(6, 49, 32, 1, BIRCH[1]);
    p.rect(6, 53, 32, 1, BIRCH[1]);
  }, BIRCH);
  s.part((p) => p.rect(2, 55, 40, 3, WOOD[1]).rect(2, 55, 40, 1, WOOD[2]), WOOD);
  return s;
}

// ------------------------------------------------------------------ Glühbirne
function gluehbirne(an) {
  const s = an ? new Sprite(20, 22) : hd(10, 10);
  s.rect(9, 0, 2, 6, STEEL[1]).set(9, 0, STEEL[2]);              // Kabel
  s.part((p) => {
    p.rect(7, 5, 6, 4, STEEL[2]);
    p.rect(7, 5, 6, 1, STEEL[3]).rect(7, 7, 6, 1, STEEL[1]);
  }, STEEL);
  const B = an ? [LAMP[1], LAMP[2], LAMP[3], LAMP[4], PAL.pure] : RAMPS.cream;
  s.part((p) => {
    p.ellipse(9.5, 14, 5, 4.5, B[2]);
    p.rect(8, 9, 4, 2, B[2]);
    p.shadeShape(B[2], B, { depth: 1, highlight: 1 });
    p.rect(7, 12, 2, 2, an ? PAL.pure : RAMPS.cream[4]);
    if (an) p.rect(9, 14, 2, 2, LAMP[4]);
  }, an ? LAMP[1] : RAMPS.cream);
  if (an) {   // Strahlen
    for (const [x, y, w, h] of [[0, 14, 2, 1], [18, 14, 2, 1], [9, 21, 2, 1], [2, 8, 1, 1], [3, 9, 1, 1], [17, 8, 1, 1], [16, 9, 1, 1]]) {
      s.rect(x, y, w, h, LAMP[2]);
    }
  }
  return s;
}

// ------------------------------------------------------------------ Fenster
function rundfenster(night, offen) {
  const s = hd(14, 14);
  s.part((p) => {
    p.circle(13.5, 13.5, 12.6, WOOD[2]);
    p.shadeShape(WOOD[2], WOOD, { depth: 1, highlight: 1 });
  }, WOOD);
  const g = night ? GLASSN : GLASS;
  s.circle(13.5, 13.5, 8.6, g[2]);
  // Schatten des Rahmens oben links im Glas
  for (let y = 4; y < 24; y++) for (let x = 4; x < 24; x++) {
    if (s.get(x, y) !== g[2]) continue;
    if (s.get(x - 1, y) === WOOD[2] || s.get(x, y - 1) === WOOD[2] || s.get(x - 1, y) === WOOD[3] || s.get(x, y - 1) === WOOD[3]) s.set(x, y, g[1]);
  }
  s.rect(12, 5, 4, 18, WOOD[2]).rect(12, 5, 1, 18, WOOD[3]);
  s.rect(5, 12, 18, 4, WOOD[2]).rect(5, 12, 18, 1, WOOD[3]);
  if (night) s.sparkle(18, 8, RAMPS.yellow[4], 1, RAMPS.lamp[2]);
  else { glint(s, 7, 7, 3, g[4]); glint(s, 17, 17, 3, g[3]); }
  if (offen) vogel(s, 17, 17);
  return s;
}

function kellerfenster(night, wk) {
  const s = new Sprite(36, 22);
  const ox = 2;
  s.part((p) => {
    p.rect(ox + 1, 1, 30, 18, WOOD[1]);
    p.rect(ox + 1, 1, 30, 1, WOOD[2]).rect(ox + 1, 1, 1, 18, WOOD[2]);
  }, WOOD);
  pane(s, ox + 3, 3, 26, 15, night, { glintOn: false });
  const g = night ? GLASSN : GLASS;
  glint(s, ox + 5, 4, 3, g[4]);
  glint(s, ox + 21, 4, 3, g[4]);
  // Gras vor dem Fenster
  const gr = night ? [GRASS[0], GRASS[0], GRASS[1], GRASS[2], GRASS[3]] : GRASS;
  for (let i = 0; i < 13; i++) {
    const x = ox + 3 + 2 * i, hgt = i % 2 ? 6 : 4;
    s.rect(x, 18 - hgt, 2, hgt, gr[i % 3 === 0 ? 3 : 2]);
    s.set(x + 1, 18 - hgt + 1, gr[1]);
  }
  // Blümchen
  const fx = ox + 22 + 2 * wk;
  s.rect(ox + 22, 9, 1, 8, gr[1]).rect(ox + 23, 9, 1, 8, gr[0]);
  s.rect(fx - 2, 6, 2, 2, RAMPS.pink[2]).rect(fx + 2, 6, 2, 2, RAMPS.pink[2]);
  s.rect(fx, 4, 2, 2, RAMPS.pink[3]).rect(fx, 8, 2, 2, RAMPS.pink[1]);
  s.rect(fx, 6, 2, 2, YEL[2]);
  // Sprosse
  s.rect(ox + 15, 3, 2, 15, WOOD[1]).rect(ox + 15, 3, 1, 15, WOOD[2]);
  // Fensterbank
  s.part((p) => p.rect(1, 19, 34, 2, PAL.slab).rect(1, 19, 34, 1, RAMPS.stone[4]), RAMPS.stone);
  return s;
}

// ------------------------------------------------------------------ Kübelpflanze, Vogelhaus
function kuebelpflanze() {
  const s = hd(12, 22);
  s.part((p) => p.rect(10, 8, 3, 24, LEAF[1]).rect(10, 8, 1, 24, LEAF[2]), LEAF);
  const blatt = (cx, cy, rx, ry, dark) => s.part((p) => {
    const r = dark ? [LEAF[0], LEAF[1], LEAF[1], LEAF[2], LEAF[3]] : LEAF;
    p.ellipse(cx, cy, rx, ry, r[2]);
    p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
    p.line(cx - rx + 2, cy, cx + rx - 2, cy, r[1]);
  }, LEAF);
  blatt(6, 20, 4.5, 2, true);
  blatt(17, 18, 4.5, 2, true);
  blatt(5.5, 10, 5, 2.2, false);
  blatt(18.5, 8, 5, 2.2, false);
  s.part((p) => {
    p.ellipse(11.5, 3.5, 5.5, 3, LEAF[3]);
    p.shadeShape(LEAF[3], [LEAF[0], LEAF[1], LEAF[2], LEAF[3], LEAF[4]], { depth: 1, highlight: 1 });
  }, LEAF);
  // Blüten
  s.part((p) => p.rect(18, 1, 3, 3, RAMPS.pink[2]).set(18, 1, RAMPS.pink[4]), RAMPS.pink);
  s.part((p) => p.rect(2, 5, 3, 3, YEL[2]).set(2, 5, YEL[4]), YEL);
  // Kübel
  s.part((p) => {
    p.poly([[5, 32], [19, 32], [18, 43], [6, 43]], TERRA[2]);
    p.shadeShape(TERRA[2], TERRA, { depth: 1, highlight: 1 });
    p.rect(3, 28, 18, 4, TERRA[1]);
    p.rect(3, 28, 18, 1, TERRA[3]).set(4, 28, TERRA[4]);
  }, TERRA);
  return s;
}

function vogelhausBild(s, oy) {
  s.part((p) => p.rect(8, oy + 18, 4, 6, WOOD[1]).rect(8, oy + 18, 1, 6, WOOD[2]), WOOD);
  s.part((p) => {
    p.rect(3, oy + 8, 14, 11, BIRCH[3]);
    p.rect(3, oy + 8, 1, 11, BIRCH[4]).rect(16, oy + 8, 1, 11, BIRCH[2]);
    p.rect(3, oy + 18, 14, 1, BIRCH[2]);
    p.circle(9.5, oy + 12.5, 2, WAL[0]);
    p.rect(9, oy + 16, 2, 1, WOOD[1]);
  }, BIRCH);
  s.part((p) => {
    p.poly([[1, oy + 8], [10, oy + 1], [19, oy + 8]], RAMPS.red[2]);
    p.rect(0, oy + 7, 20, 2, RAMPS.red[2]);
    p.line(2, oy + 7, 9, oy + 2, RAMPS.red[3]);
    p.rect(0, oy + 8, 20, 1, RAMPS.red[1]);
  }, RAMPS.red);
}

function vogelhaus(offen) {
  const s = offen ? new Sprite(20, 26) : hd(10, 12);
  vogelhausBild(s, offen ? 2 : 0);
  if (offen) {
    s.part((p) => {
      p.rect(12, 1, 6, 3, RAMPS.blue[2]).rect(13, 0, 3, 1, RAMPS.blue[2]);
      p.rect(13, 3, 4, 1, RAMPS.blue[3]);
      p.set(15, 1, PAL.eye).set(15, 0, RAMPS.blue[3]);
    }, RAMPS.blue);
    s.rect(18, 2, 2, 1, RAMPS.orange[2]);
  }
  return s;
}

function vogelhausItem() {
  const s = new Sprite(18, 14);
  s.part((p) => {
    p.rect(2, 5, 13, 8, BIRCH[3]);
    p.rect(2, 5, 1, 8, BIRCH[4]);
    p.rect(2, 12, 13, 1, BIRCH[2]);
    p.circle(8.5, 8.5, 1.6, WAL[0]);
  }, BIRCH);
  s.part((p) => {
    p.rect(1, 1, 16, 3, RAMPS.red[2]);
    p.rect(1, 1, 16, 1, RAMPS.red[3]);
    p.rect(1, 3, 16, 1, RAMPS.red[1]);
  }, RAMPS.red);
  return s;
}

function hammer() {
  const s = new Sprite(6, 12);
  s.rect(2, 3, 2, 9, WAL[2]).rect(2, 3, 1, 9, WAL[3]);
  s.part((p) => p.rect(1, 1, 4, 2, STEEL[2]).set(1, 1, STEEL[3]), STEEL);
  return s;
}

// ------------------------------------------------------------------ Partikel
function partikel() {
  const out = {};
  out.staub = new Sprite(4, 4).rect(1, 0, 2, 4, RAMPS.stone[4]).rect(0, 1, 4, 2, RAMPS.stone[4]).set(2, 2, RAMPS.stone[3]);
  out.span = new Sprite(6, 4).rect(0, 0, 4, 1, BIRCH[3]).rect(0, 1, 4, 1, BIRCH[2]).rect(4, 2, 2, 2, BIRCH[2]).set(4, 1, BIRCH[3]);
  const teddy = new Sprite(10, 12);
  teddy.part((p) => {
    p.circle(2, 2.5, 1.6, WAL[2]).circle(7.5, 2.5, 1.6, WAL[2]);
    p.ellipse(4.75, 6.5, 4, 3.8, WAL[2]);
    p.shadeShape(WAL[2], WAL, { depth: 1, highlight: 1 });
    p.rect(3, 7, 4, 3, WAL[4]).rect(3, 9, 4, 1, WAL[3]);
    p.rect(4, 7, 2, 1, PAL.eye).set(4, 9, PAL.mouth);
    p.set(3, 5, PAL.eye).set(6, 5, PAL.eye);
    p.set(1, 2, WAL[4]).set(8, 2, WAL[4]);
  }, WAL);
  out.teddy = teddy;
  const hut = new Sprite(14, 8);
  hut.part((p) => {
    p.rect(0, 5, 14, 2, RAMPS.lilac[2]).rect(0, 5, 14, 1, RAMPS.lilac[3]);
    p.rrect(3, 0, 8, 6, RAMPS.lilac[2], 1).rect(4, 0, 4, 1, RAMPS.lilac[3]);
    p.rect(3, 3, 8, 2, RAMPS.pink[2]).set(4, 3, RAMPS.pink[4]);
  }, null);
  out.hut = hut;
  const ball = new Sprite(10, 10);
  ball.part((p) => {
    p.shadeEllipse(4.5, 4.5, 3.6, 3.6, RAMPS.red);
    for (let x = 0; x < 10; x++) { if (p.get(x, 4)) p.set(x, 4, PAL.white); if (p.get(x, 5)) p.set(x, 5, RAMPS.cream[1]); }
    p.set(3, 2, PAL.pure);
  }, RAMPS.red);
  out.ball = ball;
  const feder = new Sprite(6, 10);
  feder.ellipse(2.5, 4, 2, 4, RAMPS.teal[2]);
  feder.rect(2, 1, 1, 9, RAMPS.teal[0]).set(1, 3, RAMPS.teal[3]).set(1, 2, RAMPS.teal[4]).set(4, 6, RAMPS.teal[1]).set(3, 7, RAMPS.teal[1]);
  out.feder = feder;
  const muenze = new Sprite(10, 10);
  muenze.part((p) => {
    p.shadeEllipse(4.5, 4.5, 3.6, 3.6, GOLD);
    p.rect(4, 3, 2, 4, GOLD[4]).rect(3, 4, 4, 2, GOLD[4]);
    p.set(5, 6, GOLD[1]).set(6, 5, GOLD[1]).set(4, 3, PAL.pure);
  }, GOLD);
  out.muenze = muenze;
  return out;
}

// ------------------------------------------------------------------ Ortssymbole (14×14)
function icons() {
  const out = {};
  const dach = new Sprite(14, 14);
  dach.part((p) => {
    p.rect(2, 8, 10, 6, BIRCH[3]).rect(2, 8, 1, 6, BIRCH[4]).rect(11, 8, 1, 6, BIRCH[2]);
    p.rect(5, 10, 4, 4, WOOD[1]);
  }, BIRCH);
  dach.part((p) => {
    p.poly([[0, 9], [7, 1], [14, 9]], RAMPS.roof[2]);
    p.line(1, 8, 7, 2, RAMPS.roof[3]);
    p.rect(5, 5, 4, 3, LAMP[2]).set(5, 5, LAMP[4]);
  }, RAMPS.roof);
  out.dachboden = dach;
  const keller = new Sprite(14, 14);
  keller.part((p) => {
    p.rect(0, 13, 14, 1, RAMPS.stone[2]);
    for (let i = 0; i < 4; i++) p.rect(0, 7 + 2 * i, 4 + 3 * i, 2, RAMPS.stone[2]).rect(0, 7 + 2 * i, 4 + 3 * i, 1, RAMPS.stone[3]);
  }, RAMPS.stone);
  keller.rect(9, 0, 2, 2, STEEL[1]);
  keller.part((p) => {
    p.circle(9.5, 4, 2.6, LAMP[2]);
    p.set(8, 3, PAL.pure);
  }, LAMP[1]);
  out.keller = keller;
  const anbau = new Sprite(14, 14);
  anbau.part((p) => {
    p.poly([[1, 5], [7, 1], [13, 5]], GLASS[3]);
    p.rect(1, 5, 12, 8, GLASS[2]);
    p.rect(1, 9, 12, 4, LEAF[2]);
    p.rect(3, 8, 2, 2, LEAF[3]).rect(9, 7, 2, 3, LEAF[3]);
    p.rect(6, 2, 2, 11, PAL.white).rect(1, 5, 12, 1, PAL.white);
    glint(p, 2, 6, 2, GLASS[4]);
  }, RAMPS.blue);
  out.anbau = anbau;
  const kinder = new Sprite(14, 14);
  kinder.part((p) => {
    p.rect(1, 1, 2, 13, WOOD[2]).rect(11, 1, 2, 13, WOOD[2]);
    p.rect(3, 3, 8, 2, RAMPS.pink[2]).rect(3, 3, 3, 1, RAMPS.cream[3]);
    p.rect(3, 5, 8, 1, WOOD[1]);
    p.rect(3, 9, 8, 2, YEL[2]).rect(3, 9, 3, 1, RAMPS.cream[3]);
    p.rect(3, 11, 8, 1, WOOD[1]);
  }, WOOD);
  out.kinderzimmer = kinder;
  return out;
}

// ------------------------------------------------------------------ Blatt bauen
// plan/04 §2.3: Frame-Namen tragen den Typ-Präfix samt Doppelpunkt ('ausbau:werkbank'). Die NAME_RE in
// tools/pixel/sheet.mjs (hd/basis) lässt ':' noch nicht zu; bis das dort ergänzt ist, prüft diese Unterklasse
// dieselben Regeln mit ':' als erlaubtem Zeichen und reicht sonst alles an SheetBuilder.add weiter.
const NAME_OK = /^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/;
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (!NAME_OK.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    const tmp = name.replace(/:/g, '__');
    super.add(tmp, sprite, opts);
    const it = this.items[this.items.length - 1];
    it.name = name;
    if (it.tag) it.tag = opts.tag;
    if (this.items.filter((i) => i.name === name).length > 1) throw new Error(`Frame "${name}" doppelt`);
    return this;
  }
}
const sheet = new Blatt('ausbau');
const add = (name, sprite, opts = {}) => sheet.add(name, sprite, opts);

add(T('dachleiter.zu'), dachleiterZu(), { logical: [12, 20] });
add(T('dachleiter.offen'), dachleiterOffen(), { pivot: { x: 6, y: 40 } });
add(T('dachluke'), dachluke(0), { pivot: { x: 0, y: 28 } });
[0, 1, 0, -1].forEach((wk, n) => add(T(`dachluke.offen.${n}`), dachluke(wk), { tag: T('dachluke.offen'), duration: 80, pivot: { x: 0, y: 28 } }));

add(T('kellertuer.zu'), tuer('keller', false, false, false), { logical: [14, 28] });
add(T('kellertuer.zu.nacht'), tuer('keller', false, true, false), { logical: [14, 28] });
add(T('kellertuer.offen'), tuer('keller', true, false, false), { logical: [14, 28] });
add(T('kellertreppe'), kellertreppe(), { logical: [24, 34] });

add(T('baustelle'), baustelle(0, 0, false), { pivot: { x: 2, y: 40 } });
add(T('baustelle.nacht'), baustelle(0, 0, true), { pivot: { x: 2, y: 40 } });
for (let r = 1; r <= 3; r++) {
  for (let ph = 0; ph < 3; ph++) add(T(`baustelle.bau${r}.${ph}`), baustelle(r, ph, false), { tag: T(`baustelle.bau${r}`), duration: 333, pivot: { x: 2, y: 40 } });
}

for (const [typ, art, vordach] of [['anbautuer', 'glas', true], ['anbautuer2', 'bunt', true], ['glastuer', 'glas', false], ['glastuer2', 'bunt', false]]) {
  const o = vordach ? { pivot: { x: 6, y: 70 } } : { logical: [14, 32] };
  add(T(`${typ}.zu`), tuer(art, false, false, vordach), o);
  add(T(`${typ}.zu.nacht`), tuer(art, false, true, vordach), o);
  add(T(`${typ}.offen`), tuer(art, true, false, vordach), o);
}

add(T('geruempelkiste.zu'), kisteZu(), { logical: [18, 12] });
add(T('geruempelkiste.offen'), kisteOffen(), { pivot: { x: 4, y: 34 } });

add(T('werkbank'), werkbank(false, false), { logical: [24, 18] });
add(T('werkbank.offen.0'), werkbank(false, false), { tag: T('werkbank.offen'), duration: 167, logical: [24, 18] });
add(T('werkbank.offen.1'), werkbank(true, false), { tag: T('werkbank.offen'), duration: 167, logical: [24, 18] });
add(T('werkbank.benutzt'), werkbank(false, true), { logical: [24, 18] });

add(T('hochbett'), hochbett(), { logical: [32, 34] });
add(T('etagenbett'), etagenbett(), { logical: [30, 32] });

add(T('haengesessel'), haengesessel(0), { pivot: { x: 6, y: 52 } });
[0, 2, 3, 2, 0, -2, -3, -2].forEach((sw, n) => add(T(`haengesessel.schaukeln.${n}`), haengesessel(sw), { tag: T('haengesessel.schaukeln'), duration: 262, pivot: { x: 6, y: 52 } }));
add(T('haengesessel.seil'), haengeseil(), { pivot: { x: 0, y: 0 } });

for (let v = 0; v < 4; v++) add(T(`sitzsack.v${v}`), sitzsack(v, false), { logical: [14, 10] });
for (let v = 0; v < 4; v++) add(T(`sitzsack.v${v}.benutzt`), sitzsack(v, true), { logical: [14, 10] });

add(T('vorratsregal'), vorratsregal(0), { logical: [22, 30] });
[0, -2, 0, 2].forEach((hopf, n) => add(T(`vorratsregal.offen.${n}`), vorratsregal(hopf), { tag: T('vorratsregal.offen'), duration: 65, logical: [22, 30] }));

add(T('gluehbirne.aus'), gluehbirne(false), { logical: [10, 10] });
add(T('gluehbirne.an'), gluehbirne(true), { pivot: { x: 0, y: 20 } });

add(T('rundfenster'), rundfenster(false, false), { logical: [14, 14] });
add(T('rundfenster.nacht'), rundfenster(true, false), { logical: [14, 14] });
add(T('rundfenster.offen'), rundfenster(false, true), { logical: [14, 14] });
add(T('rundfenster.offen.nacht'), rundfenster(true, true), { logical: [14, 14] });

add(T('kellerfenster'), kellerfenster(false, 0), { pivot: { x: 2, y: 20 } });
add(T('kellerfenster.nacht'), kellerfenster(true, 0), { pivot: { x: 2, y: 20 } });
[0, 1, 0, -1].forEach((wk, n) => add(T(`kellerfenster.wackeln.${n}`), kellerfenster(false, wk), { tag: T('kellerfenster.wackeln'), duration: 80, pivot: { x: 2, y: 20 } }));

add(T('kuebelpflanze'), kuebelpflanze(), { logical: [12, 22] });
add(T('vogelhaus'), vogelhaus(false), { logical: [10, 12] });
add(T('vogelhaus.offen'), vogelhaus(true), { pivot: { x: 0, y: 26 } });

add(`item.${T('vogelhaus')}`, vogelhausItem(), { pivot: { x: 8, y: 12 } });
add(`pose.${T('haemmern')}.over`, hammer(), { pivot: { x: 2, y: 10 } });

const PIV = { staub: [0, 0], span: [0, 0], teddy: [4, 6], hut: [6, 4], ball: [4, 4], feder: [2, 4], muenze: [4, 4] };
const pt = partikel();
for (const k of Object.keys(PIV)) add(`p.${T(k)}`, pt[k], { pivot: { x: PIV[k][0], y: PIV[k][1] } });

const ic = icons();
for (const k of ['dachboden', 'keller', 'anbau', 'kinderzimmer']) add(`icon.${T(k)}`, ic[k]);

sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 4, cols: 5, night: true });
