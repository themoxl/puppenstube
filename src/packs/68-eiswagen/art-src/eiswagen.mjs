// HD-Sprites für das Pack „eiswagen“ (src/packs/68-eiswagen.js), Blatt eiswagen.png/.json.
// Start: node src/packs/68-eiswagen/art-src/eiswagen.mjs [--vorschau]
// Erste Fassung = HD-Nachbau der heutigen draw-Funktionen (gleiche Silhouette, Lage und Farben),
// mit Material-Rampen, farbigen Umrissen, Licht von oben links und Augen mit Glanzpunkt.
//
// Bestand (Frame-Name → Herkunft im Pack-Code). Koordinaten in Klammern: logische px relativ zur Typ-Ecke.
//
// Typen
//   eiswagen:wagen 44×30 (drawWagen) – Zustände: s.v = Sorte (Tafel-Markierung + Dacheis), night (Fensterglas),
//   fahrt > 0 (Räder drehen: dreh = floor(S.time·8) % 2, Wippen 1 px = Code-Versatz), s.weg === 1 → gespiegelt
//   (Laufzeit-Option flip), Versatz fahrt·WEG = Code.
//     eiswagen:wagen.<sorte>                  stehend, Tag (Räder Stellung 0)             sorte = erdbeere|schoko|vanille|regenbogen
//     eiswagen:wagen.<sorte>.nacht            stehend, Nacht (Fahrerhaus-Glas dunkel, warmer Glanz)
//     eiswagen:wagen.<sorte>.faehrt.0/1       Tag, Räder Stellung 0/1 (Tag eiswagen:wagen.<sorte>.faehrt)
//     eiswagen:wagen.<sorte>.nacht.faehrt.0/1 Nacht beim Wegfahren (nightStart), Räder 0/1
//   eiswagen:ballonmann 24×44 (drawBallonmann) – s.n = Maske der vier Ballons, s.v = gewählte Farbe (2 px höher),
//   Ballons wippen mit sin(S.time) (+ hops), Schnüre bis (Ballon-x, 25), Beine: fahrt > 0 → Schritt 1/2.
//     eiswagen:ballonmann                     Vollbild: Mann + alle vier Ballons in Ruhe (Katalog, Bildtafel)
//     eiswagen:ballonmann.leer                nur der Mann (stehend, rechter Arm hoch, Hand bei (13..14, 24..25);
//                                             Schnüre im Overlay von (x, top + 9) bis etwa (13.5, 23.5) ziehen)
//     eiswagen:ballonmann.geht.0/1            nur der Mann, Schritt (bein 1 / 2), Tag eiswagen:ballonmann.geht
//     eiswagen:ballon.<farbe>                 Ballon-Teil (7×9 + Knoten) für das Overlay; Pivot = Knoten unten,
//                                             fällt auf (BALLON_POS[k][0], top + 9) – dort setzt die Schnur an
//   eiswagen:seifenmann 28×40 (drawSeifenmann) – Pustering, Eimer, drei schwebende Blasen (Code mit p.eiswagen:seifenblase),
//   beim Gehen ohne Blasen, Schritt 1/2.
//     eiswagen:seifenmann                     stehend
//     eiswagen:seifenmann.geht.0/1            Schritt (bein 1 / 2), Tag eiswagen:seifenmann.geht
//   eiswagen:ballon_rot|blau|gelb|gruen 8×26 (drawBallonObj) – Gewicht, Schnur, Ballon wippt (sin, hops).
//     eiswagen:ballon_<farbe>                 Ruhe
//     eiswagen:ballon_<farbe>.wippen.0..3     Ballon 0 / 1 / 2 / 1 logische px tiefer (Schnur kürzer), Tag eiswagen:ballon_<farbe>.wippen
//     eiswagen:ballon_<farbe>.fliegt.0..1     fliegt davon (plan/07 §3): ohne Gewicht, Schnur schwingt, Tag .fliegt
// Hand-Dinge (Pivot = Pixel auf F.handR)
//     item.eiswagen:eis_<sorte>               drawEis: Waffel mit Kugel, Tropfen an der Waffel (Regenbogen gestreift), 10×16, Pivot (3, 11)
//                                             (hd-fix: kleiner als die erste Fassung, damit es beim Schlecken kein Gesicht verdeckt)
//     item.eiswagen:ballon_<farbe>            drawBallonItem: Ballon an der Schnur, Schnur-Ende in der Hand, 16×36, Pivot (8, 36)
//                                             (Knoten 8 logische px über der Hand: Arm hoch, Rückfall, Kiste, Marktstand)
//     item.eiswagen:ballon_<farbe>.schnur<K>  gleicher Ballon an längerer Schnur, Knoten K logische px über der Hand
//                                             (K = 14 | 17 | 20); items.sprite(c, F) wählt nach Abstand Hand → Scheitel,
//                                             damit der Ballon über dem Kopf schwebt statt vor dem Gesicht
// Posen (nur SCHLECKEN hat ein Overlay; KAUFEN, HUEPFEN, BALLON_TANZEN haben weder draw noch overlay)
//     pose.eiswagen:schlecken.over.<sorte>.0..3  tropfOverlay: Tropfen bei (handR.x + 3, handR.y + k), k = floor(F.t·4) % 4;
//                                             Pivot = F.handR (Farbe: Sorte, Regenbogen rosa)
// Partikel (heute 1–3 Rechtecke)
//     p.eiswagen:tropfen                      Standardfarbe #fff0b8 (Vanille); Pivot = Tropfenspitze oben (heute R(x, y, 1, 2))
//     p.eiswagen:tropfen.erdbeere|schoko|regenbogen   p.color = Sortenfarbe (Regenbogen: Lila bzw. Rosa)
//     p.eiswagen:seifenblase.rosa|himmel|gelb BLASE_COL[seed·3]: rosa-, himmel-, gelbstichig (Farben, keine Animation)
//     p.eiswagen:streusel.rot|gelb|blau|gruen|rosa  STREU[seed·5] (Farben, keine Animation)
// Symbol
//     icon.eiswagen:eis                       Rad-Symbol (7×7 → 14×14): rosa Kugel mit Glanz, Waffel
// Keine Orte, Tierarten, Frisuren, Gesichter, charLayers oder Outfits in diesem Pack.
import { Sprite, RAMPS, hd, resolve } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// SheetBuilder lässt (noch) keine Doppelpunkte im Frame-Namen zu, plan/04 §2.3 verlangt aber den Typ-Namen
// samt Präfix ('eiswagen:wagen'). Prüfen mit Platzhalter, dann den echten Namen eintragen.
class Blatt extends SheetBuilder {
  add(name, sprite, opts) {
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '_'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}

const R5 = (...names) => Object.freeze(names.map(resolve));
const K = RAMPS;
// Rampen dieses Packs: [Umriss, Schatten, Grund, Licht, Glanz]
const MINT = R5('teal0', 'teal2', 'teal3', 'teal4', 'cream3');         // Lack des Eiswagens (heute Mint)
const ROSA = K.pink;
const PAPIER = R5('cream0', 'cream1', 'cream3', 'cream4', 'cream4');   // Papierhut, Kittel, Tafel
const WAFFEL = R5('wood0', 'wood2', 'wood3', 'wood4', 'sand4');
const INNEN = K.birch;
const REIFEN = R5('charcoal1', 'charcoal2', 'charcoal3', 'charcoal4', 'steel2');
const BLECH = K.steel;
const GEWICHT = R5('steel0', 'charcoal3', 'steel1', 'steel2', 'steel3');
const STROH = R5('sand0', 'sand1', 'lamp2', 'lamp3', 'lamp4');         // Sonnenhut (heute C.lightWarm)
const HOSE_GRAU = R5('steel0', 'charcoal3', 'steel1', 'steel2', 'steel3');
const SCHUH = K.hairBlack;
const SCHNUR = 'inkSoft';

const SORTEN = [
  { id: 'erdbeere', r: K.pink },
  { id: 'schoko', r: K.walnut },
  { id: 'vanille', r: R5('sand0', 'sand2', 'sand3', 'sand4', 'cream4') },
  { id: 'regenbogen', r: K.lavender, bunt: true },
];
const FARBEN = [
  { id: 'rot', r: K.red }, { id: 'blau', r: K.blue }, { id: 'gelb', r: K.yellow }, { id: 'gruen', r: K.green },
];
// Regenbogen-Streifen von oben nach unten (heute: rosa, minz, blau bzw. blau, rosa, gelb, minz)
const BUNT = [K.pink, K.yellow, R5('teal0', 'teal2', 'teal3', 'teal4', 'teal4'), K.blue];

/** Pixel nur dort setzen, wo schon etwas ist. */
function malAuf(s, test, c) {
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.get(x, y) !== null && test(x, y)) s.set(x, y, c);
}

// ---------------------------------------------------------------- Eiskugeln

/**
 * Eiskugel mit Waffel (Hand-Ding, Tafel, Dach). (x, y) = linke obere Ecke der Kugelfüllung, w = Breite.
 * Die Waffel hängt mittig darunter. Zeichnet auf s in zwei Teilen (Waffel hinten, Kugel vorn).
 */
function eistuete(s, x, y, w, sorte, { kh = null, waffelH = null, tropfen = false, mini = false } = {}) {
  const r = sorte.r;
  const h = kh ?? Math.max(4, Math.round(w * 0.7));
  const cx = x + (w - 1) / 2;
  const wh = waffelH ?? Math.round(w * 0.9);
  // Waffel: Dreieck mit Gitter
  s.part((p) => {
    const top = y + h - 1;
    const half = (w - 2) / 2;
    p.poly([[cx - half + 0.5, top], [cx + half + 0.5, top], [cx + 0.5, top + wh]], WAFFEL[2]);
    if (!mini) {
      for (let j = 0; j < wh; j++) for (let i = -half - 1; i <= half + 1; i++) {
        const px = Math.round(cx + i), py = top + j;
        if (p.get(px, py) !== null && ((px + py) % 3 === 0 || (px - py + 300) % 3 === 0)) p.set(px, py, WAFFEL[1]);
      }
      malAuf(p, (px, py) => py === top, WAFFEL[3]);
    } else {
      malAuf(p, (px, py) => (px + py) % 2 === 0 && py > top, WAFFEL[1]);
    }
  }, WAFFEL[0]);
  // Kugel
  s.part((p) => {
    if (mini) {
      p.rrect(x, y, w, h, r[2], 1);
      for (let i = 0; i < w; i += 3) p.rect(x + i, y + h, Math.min(2, w - i), 1, r[2]);
    } else {
      // runde Kugel, unten ein flacher Wulst, der über die Waffel quillt, und ein kleiner Nasen-Tropfen
      p.ellipse(x + (w - 1) / 2, y + (h - 1) / 2, (w - 1) / 2, (h - 1) / 2, r[2]);
      p.rect(x, y + h - 3, w, 2, r[2]);
      p.rect(x + 1, y + h - 1, 2, 1, r[2]);
    }
    p.shadeShape(r[2], r, { depth: mini ? 1 : 2, highlight: 1 });
    if (sorte.bunt) {
      const n = mini ? 3 : 4;
      const band = Math.max(1, Math.round((h + 1) / n));
      for (let y2 = y; y2 <= y + h; y2++) {
        const b = BUNT[Math.min(n - 1, Math.floor((y2 - y) / band))];
        malAuf(p, (px, py) => py === y2, b[2]);
      }
      malAuf(p, (px, py) => py >= y + h - (mini ? 0 : 2) || (px >= x + w - 1 && py > y), BUNT[3][1]);
    }
    const g = sorte.bunt ? BUNT[0] : r;
    p.set(x + 1, y + 1, g[4]);
    if (!mini) p.set(x + 2, y + 1, g[3]).set(x + 1, y + 2, g[3]);
    if (tropfen) {
      const t = sorte.bunt ? K.pink : r;
      p.rect(x + w - 2, y + h - 1, 2, 2, t[2]).rect(x + w - 1, y + h + 1, 1, 2, t[2]).set(x + w - 2, y + h - 1, t[3]);
    }
  }, r[0]);
}

// ---------------------------------------------------------------- Eiswagen 44×30 → 88×60

const WAGEN_W = 44, WAGEN_H = 30;

/** Rad um den ganzzahligen Mittelpunkt (cx, cy): Reifen flach mit Lichtbogen, helle Felge, Muttern drehen. */
function rad(s, cx, cy, dreh) {
  s.part((p) => {
    for (let y = cy - 7; y <= cy + 7; y++) for (let x = cx - 7; x <= cx + 7; x++) {
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
      if (d > 6.3) continue;
      let c;
      if (d > 3.4) c = dx + dy < -5.2 && d > 4.6 ? REIFEN[3] : dx + dy > 4.4 ? REIFEN[1] : REIFEN[2];
      else if (d > 2.4) c = BLECH[1];
      else c = dx + dy > 1 ? BLECH[2] : BLECH[3];
      p.set(x, y, c);
    }
    // Radmuttern (heute ein Glanzpunkt, der um 2 px springt): Stellung 0 = Kreuz, 1 = um 45° gedreht
    const pts = dreh ? [[-1, -1], [1, 1], [1, -1], [-1, 1]] : [[0, -2], [0, 2], [-2, 0], [2, 0]];
    for (const [dx, dy] of pts) p.set(cx + dx, cy + dy, BLECH[1]);
    p.set(cx, cy, BLECH[0]);
    p.set(cx - 1, cy - 2 + dreh, 'white');
  }, REIFEN[0]);
}

function wagen(sorteIdx, { nacht = false, dreh = 0 } = {}) {
  const s = hd(WAGEN_W, WAGEN_H);   // 88×60
  const sorte = SORTEN[sorteIdx];

  // Aufbau hinten (13..43 × 6..25)
  s.box(26, 12, 62, 40, MINT, { r: 2 });
  s.rect(28, 14, 56, 1, MINT[4]);                                  // Lichtkante am Dach
  // Radkästen: dunkler Bogen um die Räder
  for (const wx of [16, 68]) malAuf(s, (x, y) => (x - wx) ** 2 + (y - 52) ** 2 <= 8.6 ** 2, MINT[0]);
  for (const wx of [16, 68]) malAuf(s, (x, y) => (x - wx) ** 2 + (y - 52) ** 2 <= 7.6 ** 2 && s.get(x, y) === MINT[0], K.teal[1]);
  // Zierstreifen rosa mit Tupfen
  s.rect(27, 42, 60, 4, ROSA[2]).rect(27, 42, 60, 1, ROSA[3]).rect(27, 45, 60, 1, ROSA[1]);
  s.pattern(28, 43, 58, 2, 'cream3', { kind: 'dots', step: 4, only: ROSA[2] });
  s.rect(27, 47, 60, 1, MINT[1]);

  // Verkaufsklappe (16..29 × 9..18) mit Verkäufer
  s.rect(32, 18, 28, 20, MINT[0]);
  s.rect(33, 19, 26, 18, INNEN[2]).rect(33, 19, 26, 2, INNEN[1]).rect(33, 21, 26, 1, INNEN[3]);
  s.rect(33, 36, 26, 1, INNEN[1]);
  // Regalbrett mit Eisbechern hinten
  s.rect(33, 30, 4, 1, INNEN[0]).rect(55, 30, 4, 1, INNEN[0]);
  s.rect(34, 27, 2, 3, K.pink[2]).set(34, 27, K.pink[3]);
  s.rect(56, 27, 2, 3, K.yellow[3]).set(57, 29, K.yellow[1]);
  // Schultern im weißen Kittel
  s.part((p) => {
    p.rrect(37, 33, 18, 6, PAPIER[2], 2);
    p.rect(44, 33, 4, 2, K.skin[2]);
    p.shadeShape(PAPIER[2], PAPIER, { depth: 1, highlight: 0 });
  }, PAPIER[0]);
  // Kopf
  s.part((p) => {
    p.rrect(39, 22, 14, 12, K.skin[2], 3);
    p.shadeShape(K.skin[2], K.skin, { depth: 1, highlight: 0 });
    p.rect(39, 22, 14, 3, K.hairBrown[2]).rect(39, 25, 2, 2, K.hairBrown[2]).rect(51, 25, 2, 2, K.hairBrown[2]);
    p.rect(41, 24, 2, 1, K.hairBrown[3]);
    p.eye(42, 26).eye(48, 26);
    p.rect(40, 29, 2, 2, 'cheek').rect(50, 29, 2, 2, 'cheek');
    p.set(44, 30, 'mouth').rect(45, 31, 2, 1, 'mouth').set(47, 30, 'mouth');
  }, K.skin[0]);
  // Papierhut (Schiffchen)
  s.part((p) => {
    p.poly([[38, 23], [54, 23], [51, 18], [41, 18]], PAPIER[2]);
    p.rect(39, 22, 14, 1, PAPIER[1]);
    p.rect(42, 19, 5, 1, PAPIER[4]);
  }, PAPIER[0]);

  // Theke (15..30 × 19..20)
  s.part((p) => {
    p.rect(30, 38, 32, 3, K.wood[2]).rect(30, 38, 32, 1, K.wood[4]).rect(30, 40, 32, 1, K.wood[1]);
  }, K.wood[0]);

  // Markise (15..30 × 5..8), rosa-weiß gestreift, unten gewellt
  s.part((p) => {
    for (let i = 0; i < 8; i++) {
      const x0 = 30 + i * 4, weiss = i % 2 === 1;
      const r = weiss ? PAPIER : ROSA;
      p.rect(x0, 10, 4, 6, r[2]);
      p.rect(x0, 10, 4, 1, r[3]);
      p.rect(x0, 14, 4, 2, r[1]);
      p.rect(x0, 16, 4, 1, r[1]).rect(x0 + 1, 17, 2, 1, r[1]);
    }
    p.set(31, 11, 'white');
  }, ROSA[0]);

  // Fahrerhaus (0..14 × 12..25) mit Fenster
  s.box(0, 24, 30, 28, MINT, { r: 3 });
  s.rect(2, 26, 25, 1, MINT[4]);
  s.rect(6, 28, 18, 12, MINT[0]);
  if (!nacht) {
    s.rect(7, 29, 16, 10, K.glass[2]).rect(7, 29, 16, 1, K.glass[3]).rect(7, 38, 16, 1, K.glass[1]);
    s.line(9, 37, 15, 31, K.glass[4]).line(10, 37, 16, 31, K.glass[4]).line(14, 37, 19, 32, K.glass[3]);
    s.set(8, 30, 'white');
  } else {
    s.rect(7, 29, 16, 10, 'glassNight').rect(7, 29, 16, 1, K.night[3]).rect(7, 38, 16, 1, K.night[1]);
    s.line(9, 37, 15, 31, K.night[3]);
    s.rect(8, 30, 3, 1, K.lamp[3]).set(8, 31, K.lamp[2]);              // warmer Schein (heute #fff6c8)
  }
  // Tür: Fuge und Griff
  s.rect(25, 27, 1, 14, MINT[1]);
  s.rect(19, 40, 4, 1, BLECH[3]).rect(19, 41, 4, 1, BLECH[1]);
  // Zierstreifen am Fahrerhaus
  s.rect(1, 42, 27, 4, ROSA[2]).rect(1, 42, 27, 1, ROSA[3]).rect(1, 45, 27, 1, ROSA[1]);
  s.pattern(2, 43, 24, 2, 'cream3', { kind: 'dots', step: 4, only: ROSA[2] });
  s.rect(1, 47, 28, 1, MINT[1]);
  for (const wx of [16]) malAuf(s, (x, y) => x < 30 && (x - wx) ** 2 + (y - 52) ** 2 <= 8.6 ** 2, MINT[0]);
  for (const wx of [16]) malAuf(s, (x, y) => x < 30 && (x - wx) ** 2 + (y - 52) ** 2 <= 7.6 ** 2 && s.get(x, y) === MINT[0], K.teal[1]);
  // Scheinwerfer (0 × 18..19)
  s.rect(0, 34, 3, 6, K.lamp[0]).rect(0, 35, 2, 4, nacht ? K.lamp[3] : K.lamp[2]).set(0, 35, K.lamp[4]);
  // Stoßstangen (0..2 und 41..43 × 24..25)
  for (const bx of [0, 81]) {
    s.rect(bx, 47, 7, 5, BLECH[0]);
    s.rect(bx + (bx ? 0 : 0), 48, 6, 3, BLECH[2]).rect(bx + (bx ? 0 : 0), 48, 6, 1, BLECH[3]).rect(bx, 50, 6, 1, BLECH[1]);
    if (bx) s.rect(87, 48, 1, 3, BLECH[0]);
  }

  // Rücklicht am Heck
  s.rect(85, 35, 2, 5, K.red[0]).rect(85, 36, 1, 3, K.red[2]).set(85, 36, K.red[3]);

  // Sortentafel (32..42 × 9..20): Holzrahmen, vier kleine Eis, gewählte Sorte gelb hinterlegt
  s.rect(64, 18, 22, 24, K.wood[0]);
  s.rect(65, 19, 20, 22, K.wood[2]).rect(65, 19, 20, 1, K.wood[3]).rect(65, 40, 20, 1, K.wood[1]);
  s.rect(66, 20, 18, 20, PAPIER[2]).rect(66, 20, 18, 1, PAPIER[1]).rect(83, 21, 1, 19, PAPIER[1]);
  for (let k = 0; k < SORTEN.length; k++) {
    const zx = 66 + (k % 2) * 9, zy = 20 + (k >> 1) * 10;
    if (k === sorteIdx) s.rrect(zx, zy, 9, 10, K.yellow[3], 2).rect(zx + 1, zy + 9, 7, 1, K.yellow[2]);
    eistuete(s, zx + 2, zy + 1, 5, SORTEN[k], { kh: 3, waffelH: 4, mini: true });
  }

  // großes Eis auf dem Dach (aktuelle Sorte)
  eistuete(s, 68, 1, 10, sorte, { kh: 6, waffelH: 7 });

  // Räder (5..11 und 31..37 × 23..29)
  rad(s, 16, 52, dreh);
  rad(s, 68, 52, dreh);
  return s;
}

// ---------------------------------------------------------------- Verkäufer (Erwachsene, 24 logisch = 48 HD)

/**
 * Verkäufer mit Fußpunkt (F, Fy) in HD-px (Fy = Unterkante), rechter Arm hoch.
 * o = { haut, haar, hemd, hose, wange, hut: 'sonne'|'kappe', hutR, bandR, bein: 0|1|2 }
 */
function verkaeufer(s, F, Fy, o) {
  const { haut, haar, hemd, hose } = o;
  const up = [o.bein === 1 ? 2 : 0, o.bein === 2 ? 2 : 0];
  // Beine und Schuhe
  s.part((p) => {
    [[F - 5, up[0], -1], [F + 2, up[1], 0]].forEach(([lx, u, sx]) => {
      p.rect(lx, Fy - 15, 3, 11 - u, hose[2]).rect(lx, Fy - 15, 1, 11 - u, hose[3]).rect(lx + 2, Fy - 15, 1, 11 - u, hose[1]);
      p.rect(lx + sx, Fy - 4 - u, 4, 3, SCHUH[2]).rect(lx + sx, Fy - 4 - u, 2, 1, SCHUH[3]);
    });
  }, 'auto');
  // linker Arm (hängt)
  s.part((p) => {
    p.rect(F - 11, Fy - 26, 3, 9, hemd[2]).rect(F - 11, Fy - 26, 1, 9, hemd[3]).rect(F - 9, Fy - 24, 1, 7, hemd[1]);
    p.rect(F - 11, Fy - 17, 3, 3, haut[2]).set(F - 9, Fy - 15, haut[1]);
  }, 'auto');
  // Rumpf mit Hosenbund
  s.part((p) => {
    p.rrect(F - 7, Fy - 27, 14, 14, hemd[2], 2);
    p.shadeShape(hemd[2], hemd, { depth: 1, highlight: 1 });
    p.rect(F - 7, Fy - 16, 14, 3, hose[2]).rect(F - 7, Fy - 16, 14, 1, hose[3]).rect(F + 6, Fy - 16, 1, 3, hose[1]);
    p.rect(F - 2, Fy - 27, 4, 1, haut[2]).rect(F - 1, Fy - 26, 2, 1, haut[2]);          // Halsausschnitt
    p.set(F - 1, Fy - 22, hemd[1]).set(F - 1, Fy - 19, hemd[1]);                         // Knöpfe
  }, hemd[0]);
  // rechter Arm hoch, Hand oben (hält Schnüre bzw. Stab)
  s.part((p) => {
    p.rect(F + 6, Fy - 27, 6, 3, hemd[2]).rect(F + 6, Fy - 27, 6, 1, hemd[3]);                 // Schulter
    p.rect(F + 10, Fy - 36, 3, 11, hemd[2]).rect(F + 10, Fy - 35, 1, 9, hemd[3]).rect(F + 12, Fy - 35, 1, 10, hemd[1]);
    p.rect(F + 10, Fy - 36, 3, 1, hemd[1]);                                                   // Bündchen
    p.rect(F + 10, Fy - 40, 3, 4, haut[2]).set(F + 10, Fy - 40, haut[3]).set(F + 12, Fy - 37, haut[1]);
  }, 'auto');
  // Kopf mit Haaransatz, Gesicht
  s.part((p) => {
    p.rrect(F - 9, Fy - 45, 18, 16, haut[2], 3);
    p.rect(F - 10, Fy - 39, 1, 4, haut[2]).rect(F + 9, Fy - 39, 1, 4, haut[2]);          // Ohren
    p.shadeShape(haut[2], haut, { depth: 1, highlight: 1 });
    p.rect(F - 9, Fy - 45, 18, 4, haar[2]);
    for (const hx of [F - 8, F - 5, F + 1, F + 5]) p.rect(hx, Fy - 41, 2, 1, haar[2]);      // Pony
    p.rect(F - 9, Fy - 41, 2, 4, haar[2]).rect(F + 7, Fy - 41, 2, 4, haar[2]);           // Koteletten
    p.rect(F - 6, Fy - 44, 4, 1, haar[3]).set(F + 3, Fy - 43, haar[3]);
    p.eye(F - 4, Fy - 38).eye(F + 2, Fy - 38);
    p.rect(F - 7, Fy - 34, 2, 2, o.wange).rect(F + 5, Fy - 34, 2, 2, o.wange);
    p.set(F - 2, Fy - 33, 'mouth').rect(F - 1, Fy - 32, 2, 1, 'mouth').set(F + 1, Fy - 33, 'mouth');
  }, haut[0]);
  // Hut
  const h = o.hutR;
  if (o.hut === 'sonne') {
    s.part((p) => {
      p.rrect(F - 7, Fy - 51, 14, 6, h[2], 2);
      p.rect(F - 11, Fy - 46, 22, 2, h[2]);
      p.shadeShape(h[2], h, { depth: 1, highlight: 1 });
      p.rect(F - 7, Fy - 48, 14, 2, o.bandR[2]).rect(F - 7, Fy - 47, 14, 1, o.bandR[1]);
      p.rect(F - 11, Fy - 46, 22, 1, h[3]);
      p.set(F - 5, Fy - 50, h[4]);
    }, h[0]);
  } else {
    s.part((p) => {
      p.rrect(F - 9, Fy - 50, 18, 6, h[2], 3);
      p.shadeShape(h[2], h, { depth: 1, highlight: 1 });
      p.rect(F - 1, Fy - 50, 1, 5, h[1]);                                                  // Naht
      p.rect(F - 3, Fy - 45, 15, 2, h[1]).rect(F - 3, Fy - 45, 15, 1, h[3]);               // Schirm nach rechts
      p.rect(F - 2, Fy - 51, 2, 1, h[3]);                                                  // Knopf
      p.set(F - 6, Fy - 48, h[4]);
    }, h[0]);
  }
}

// ---------------------------------------------------------------- Ballons

/** Ballon-Teil 16×20: Ballon (x 2..15, y 0..17 mit Umriss) + Knoten (y 17..19). */
function ballonTeil(f) {
  const s = new Sprite(16, 20);
  const r = f.r;
  s.part((p) => {
    p.shadeEllipse(8.5, 8.5, 6, 7.5, r, { min: 1 });
    p.rect(7, 17, 3, 1, r[1]).rect(8, 18, 1, 1, r[1]);                // Knoten
    p.rect(5, 3, 2, 3, r[4]).set(4, 5, r[3]).set(5, 2, r[3]);          // Glanz oben links
    p.set(5, 3, 'white');
  }, r[0]);
  return s;
}

function ballonMitSchnur(s, f, ox, oy, endX, endY) {
  const b = ballonTeil(f);
  const kx = ox + 8, ky = oy + 19;
  s.line(kx, ky + 1, endX, endY, SCHNUR);
  s.blit(b, ox, oy);
}

// Ballonmann 24×44 → 48×88
const BALLON_POS = [[7, 6], [13, 1], [19, 6], [13, 10]];
const HAND_BM = { x: 27, y: 47 };     // HD: oben an der erhobenen Hand
function ballonmann({ ballons = true, bein = 0 } = {}) {
  const s = hd(24, 44);
  if (ballons) {
    // Schnüre zuerst (hinten), dann die Ballons, wie heute in der Reihenfolge rot, blau, gelb, grün
    BALLON_POS.forEach(([bx, by]) => s.line(2 * bx + 0, 2 * by + 20, HAND_BM.x, HAND_BM.y, SCHNUR));
    BALLON_POS.forEach(([bx, by], k) => s.blit(ballonTeil(FARBEN[k]), 2 * bx - 8, 2 * by));
  }
  verkaeufer(s, 16, 88, {
    haut: K.skinBrown, haar: K.hairBlack, hemd: K.orange, hose: K.blue, wange: 'cheekDeep',
    hut: 'sonne', hutR: STROH, bandR: K.red, bein,
  });
  return s;
}

// Seifenblasenmann 28×40 → 56×80
function seifenmann({ bein = 0 } = {}) {
  const s = hd(28, 40);
  // Eimer mit Schaum (19..25 × 33..39)
  s.part((p) => {
    p.poly([[38, 67], [52, 67], [50, 79], [40, 79]], K.blue[2]);
    p.shadeShape(K.blue[2], K.blue, { depth: 1, highlight: 1 });
    p.rect(38, 67, 14, 2, K.blue[3]).rect(38, 68, 14, 1, K.blue[1]);
    p.rect(42, 72, 4, 1, K.blue[3]);
  }, K.blue[0]);
  s.part((p) => {
    for (const [cx, cy, r] of [[41.5, 65.5, 2.5], [45.5, 64.5, 3], [49.5, 65.5, 2.5]]) p.shadeEllipse(cx, cy, r, r, K.porcelain, { min: 1 });
    p.set(44, 62, 'white');
  }, K.porcelain[0]);
  verkaeufer(s, 18, 80, {
    haut: K.skinTan, haar: K.walnut, hemd: K.lilac, hose: HOSE_GRAU, wange: 'cheek',
    hut: 'kappe', hutR: K.teal, bein,
  });
  // Stab von der Hand zum Ring, dann der Ring mit Seifenhaut (16..21 × 6..11)
  s.line(29, 40, 34, 24, K.wood[1]).line(30, 40, 35, 24, K.wood[2]);
  s.part((p) => {
    p.ellipse(37.5, 17.5, 5.5, 5.5, K.yellow[2]);
    p.ellipse(37.5, 17.5, 3.5, 3.5, K.glass[3]);
    malAuf(p, (x, y) => p.get(x, y) === resolve(K.yellow[2]) && (x - 37.5) + (y - 17.5) > 3, K.yellow[1]);
    malAuf(p, (x, y) => p.get(x, y) === resolve(K.yellow[2]) && (x - 37.5) + (y - 17.5) < -4, K.yellow[3]);
    p.set(36, 15, 'white').set(35, 16, K.glass[4]).set(40, 20, K.pink[3]).set(39, 20, K.glass[2]);
  }, K.yellow[0]);
  return s;
}

// abgestellter Ballon 8×26 → 16×52: Gewicht unten, Schnur, Ballon (dy = HD-px tiefer)
function ballonObj(f, dy = 0) {
  const s = hd(8, 26);
  s.part((p) => {
    p.poly([[4, 44], [12, 44], [14, 51], [2, 51]], GEWICHT[2]);
    p.shadeShape(GEWICHT[2], GEWICHT, { depth: 1, highlight: 1 });
    p.rect(4, 46, 3, 1, GEWICHT[4]);
    p.rect(6, 39, 4, 1, GEWICHT[3]).rect(6, 40, 1, 3, GEWICHT[3]).rect(9, 40, 1, 3, GEWICHT[2]);   // Öse
  }, GEWICHT[0]);
  s.line(8, 20 + dy, 8, 37, SCHNUR);
  s.blit(ballonTeil(f), 0, dy);
  return s;
}

// fliegender Ballon 8×26 → 16×52 (plan/07 §3): ohne Gewicht, die Schnur schwingt (n = 0 rechts, 1 links) und
// hat unten eine kleine Schleife, wo das Gewicht war
function ballonFliegt(f, n) {
  const s = hd(8, 26);
  const w = n ? -1 : 1;
  const pts = [[8, 20], [8 + w, 25], [8 + 2 * w, 30], [8 + w, 35], [8, 39], [8 - w, 42]];
  for (let i = 1; i < pts.length; i++) s.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], SCHNUR);
  s.set(7 - w, 43, SCHNUR).set(9 - 2 * w, 43, SCHNUR);
  s.blit(ballonTeil(f), 0, 0);
  return s;
}

// ---------------------------------------------------------------- Hand-Dinge

// Eis: Kugel 8 HD-px breit (logisch 4), Waffel 7 hoch; die Spitze steckt in der Hand (Pivot 3 px darüber).
// Frame 10×16, Pivot (3, 11): Kugelmitte 1,5 HD-px rechts von F.handR wie in der ersten Fassung (12×20).
const EIS_PIVOT = { x: 3, y: 11 };
function eisItem(sorte) {
  const s = new Sprite(10, 16);
  eistuete(s, 1, 1, 8, sorte, { kh: 7, waffelH: 7, tropfen: true });
  return s;
}

// Ballon an der Schnur, Knoten k logische px über der Hand: Frame 16 × (2k + 20) → Pivot (8, 2k + 20).
// k = 8: logisch x-3..x+3 × y-17..y (wie der alte drawBallonItem).
const BALLON_SCHNUR = [14, 17, 20];
const ballonItemPivot = (k) => ({ x: 8, y: 2 * k + 20 });
function ballonItem(f, k = 8) {
  const h = 2 * k + 20;
  const s = new Sprite(16, h);
  s.line(8, 20, 8, h - 1, SCHNUR);
  s.blit(ballonTeil(f), 0, 1);
  return s;
}

// Tropf-Overlay der Pose „schlecken“: Tropfen läuft an der kleinen Waffel herunter (handR.x + 2, handR.y + k);
// Frame 10×12, Pivot (0, 0) = handR
function tropfOverlay(sorte, k) {
  const s = new Sprite(10, 12);
  const r = sorte.bunt ? K.pink : sorte.r;
  const y = 2 * k;
  s.rect(4, y, 2, 3, r[2]).set(4, y, r[3]).set(5, y + 2, r[1]);
  if (k > 0) s.rect(4, y - 1, 1, 1, r[2]);
  return s;
}

// ---------------------------------------------------------------- Partikel und Symbol

function tropfen(r) {
  const s = new Sprite(4, 6);
  s.ascii(['.B..', '.BB.', 'BLBB', 'BLBD', 'BBBD', '.DD.'], { B: r[2], L: r[4], D: r[1] });
  return s;
}

function seifenblase(k) {
  const tint = [K.pink[2], K.glass[1], K.yellow[2]][k];
  const hell = [K.pink[4], K.glass[3], K.yellow[4]][k];
  const s = new Sprite(8, 8);
  s.ascii(['..TTTT..', '.T....T.', 'TWW....T', 'TW.....T', 'T......T', 'T.....HT', '.T...HT.', '..TTTT..'],
    { T: tint, W: 'white', H: hell });
  return s;
}

function streusel(k) {
  const r = [K.red, K.yellow, K.blue, K.green, K.pink][k];
  const s = new Sprite(4, 4);
  const form = [['....', 'LLL.', 'BBBB', '....'], ['...L', '..LB', '.LB.', 'BB..'], ['.L..', '.LB.', '.BB.', '..B.'],
    ['L...', 'BL..', '.BL.', '..BB'], ['....', '.LLL', 'BBBB', '....']][k];
  s.ascii(form, { L: r[3], B: r[2] });
  return s;
}

function iconEis() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.poly([[3.5, 7], [10.5, 7], [7, 13.5]], WAFFEL[2]);
    malAuf(p, (x, y) => (x + y) % 3 === 0 && y > 7, WAFFEL[1]);
    p.rect(4, 7, 6, 1, WAFFEL[3]);
  }, WAFFEL[0]);
  s.part((p) => {
    p.shadeEllipse(7, 4.5, 4.6, 3.6, K.pink, { min: 1 });
    p.rect(3, 7, 9, 1, K.pink[2]).set(4, 8, K.pink[1]).set(9, 8, K.pink[1]);
    p.rect(4, 2, 2, 1, K.pink[4]).set(4, 3, 'white');
  }, K.pink[0]);
  return s;
}

// ---------------------------------------------------------------- Blatt

const sheet = new Blatt('eiswagen');
const vorschau = [];
const add = (name, sprite, opts = {}) => { sheet.add(name, sprite, opts); vorschau.push({ name, sprite }); };

SORTEN.forEach((so, i) => {
  for (const nacht of [false, true]) {
    const base = `eiswagen:wagen.${so.id}${nacht ? '.nacht' : ''}`;
    add(base, wagen(i, { nacht }), { logical: [WAGEN_W, WAGEN_H] });
    for (const n of [0, 1]) add(`${base}.faehrt.${n}`, wagen(i, { nacht, dreh: n }), { logical: [WAGEN_W, WAGEN_H], tag: `${base}.faehrt`, duration: 125 });
  }
});

add('eiswagen:ballonmann', ballonmann(), { logical: [24, 44] });
add('eiswagen:ballonmann.leer', ballonmann({ ballons: false }), { logical: [24, 44] });
for (const n of [0, 1]) add(`eiswagen:ballonmann.geht.${n}`, ballonmann({ ballons: false, bein: n + 1 }), { logical: [24, 44], tag: 'eiswagen:ballonmann.geht', duration: 125 });
for (const f of FARBEN) add(`eiswagen:ballon.${f.id}`, ballonTeil(f), { pivot: { x: 8, y: 18 } });

add('eiswagen:seifenmann', seifenmann(), { logical: [28, 40] });
for (const n of [0, 1]) add(`eiswagen:seifenmann.geht.${n}`, seifenmann({ bein: n + 1 }), { logical: [28, 40], tag: 'eiswagen:seifenmann.geht', duration: 125 });

for (const f of FARBEN) {
  const id = `eiswagen:ballon_${f.id}`;
  add(id, ballonObj(f), { logical: [8, 26] });
  [0, 2, 4, 2].forEach((dy, n) => add(`${id}.wippen.${n}`, ballonObj(f, dy), { logical: [8, 26], tag: `${id}.wippen`, duration: 380 }));
  for (const n of [0, 1]) add(`${id}.fliegt.${n}`, ballonFliegt(f, n), { logical: [8, 26], tag: `${id}.fliegt`, duration: 300 });
}

for (const so of SORTEN) add(`item.eiswagen:eis_${so.id}`, eisItem(so), { pivot: EIS_PIVOT });
for (const f of FARBEN) {
  add(`item.eiswagen:ballon_${f.id}`, ballonItem(f), { pivot: ballonItemPivot(8) });
  for (const k of BALLON_SCHNUR) add(`item.eiswagen:ballon_${f.id}.schnur${k}`, ballonItem(f, k), { pivot: ballonItemPivot(k) });
}

for (const so of SORTEN) {
  for (let k = 0; k < 4; k++) add(`pose.eiswagen:schlecken.over.${so.id}.${k}`, tropfOverlay(so, k), { pivot: { x: 0, y: 0 }, tag: `pose.eiswagen:schlecken.over.${so.id}`, duration: 250 });
}

add('p.eiswagen:tropfen', tropfen(SORTEN[2].r), { pivot: { x: 1, y: 0 } });
add('p.eiswagen:tropfen.erdbeere', tropfen(K.pink), { pivot: { x: 1, y: 0 } });
add('p.eiswagen:tropfen.schoko', tropfen(K.walnut), { pivot: { x: 1, y: 0 } });
add('p.eiswagen:tropfen.regenbogen', tropfen(K.lavender), { pivot: { x: 1, y: 0 } });
// Farbvarianten tragen Farbnamen statt Ziffern: Sie sind keine Animation (sonst warnt die Blattprüfung)
['rosa', 'himmel', 'gelb'].forEach((n, k) => add(`p.eiswagen:seifenblase.${n}`, seifenblase(k), { pivot: { x: 4, y: 4 } }));
['rot', 'gelb', 'blau', 'gruen', 'rosa'].forEach((n, k) => add(`p.eiswagen:streusel.${n}`, streusel(k), { pivot: { x: 2, y: 2 } }));

add('icon.eiswagen:eis', iconEis());

const out = sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview();
export { sheet, vorschau, out };
