// Objektblatt „baumhaus“ (plan/04 H2 Teil 1): alle Dinge, Zustände, Animationen, Posen-Overlays, Hand-Ding,
// Partikel, Symbol und Album-Sticker des Packs 17-baumhaus in HD (2×). Die Kulisse des Ortes (ort.baumhaus,
// backdrop/backdropDyn) zeichnet ein anderer Generator (ort-*.mjs) und gehört nicht hierher.
// Start: node src/packs/17-baumhaus/art-src/baumhaus.mjs [--vorschau]
//
// Bestand (Frame-Name → Herkunft in src/packs/17-baumhaus.js). Logisch w×h → Sprite 2w×2h; „Pivot“ = eigener
// anchor-Slice, weil das Bild über objRect hinausragt (Pivot-Pixel liegt auf (x, y+h) des Objekts).
//   baumhaus:bausatz                    drawBausatz, s.bau = 0 (14×10, Hammer ragt 3 px hoch → 28×26, Pivot 0,26)
//   baumhaus:bausatz.bau.0/.1           drawBausatz, s.bau > 0: Hammer wippt (Math.floor(S.time*4)%2), Tag
//   baumhaus:bausatz.geruest.0..3       drawBausatz, Gerüst am Baum (s.bx, s.bau 0,1/0,3/0,5/0,8 → 4 Stufen),
//                                       40×64 logisch, unten links = (s.bx, y+h); als Overlay an s.bx zeichnen
//   baumhaus:strickleiter               drawLeiter in Ruhe (10×40)
//   baumhaus:strickleiter.wackeln.0..3  drawLeiter mit s.wiggle (Schwingen ±3 px unten), 16×40, Pivot 6,80, Tag
//   baumhaus:huette.aus.0/.1            drawHuette, s.on = false, Tag (Fahne auf dem Dach, Math.floor(S.time*1.5)%2)
//   baumhaus:huette.aus.nacht.0/.1      drawHuette, s.on = false, night (Glas GLAS_N), Tag
//   baumhaus:huette.an.0/.1             drawHuette, s.on = true (Fenster LICHT, Tag und Nacht), Tag
//   baumhaus:huette.glanz               glanz(): Fensterschein im Glanz-Durchgang (glowSprite), gleiche Maße
//                                       Hütte 34×72, Plattform ragt 2 px seitlich, Fahne 6 px hoch → 38×78, Pivot 4,156
//                                       (Dachfarbe heute Ar.theme('dach'): hier fest RAMPS.roof)
//   baumhaus:luke.offen / .zu           drawLuke, s.on true/false (14×10, Deckel 1 px links, Loch 1 px unten → Pivot 2,20)
//   baumhaus:baumrutsche                drawRutsche ohne Blatt (30×24, Rohr bis +46 rechts/+43 unten → 76×67, Pivot 0,48)
//   baumhaus:baumrutsche.rutscht.0..3   drawRutsche mit s.open > 0: Blatt an Stelle i = 1,3,5,7 (k = 1 - s.open/1,6)
//   baumhaus:seilbahn                   drawSeilbahn, Griff oben (k = 0) (12×34, Seil bis −72 links/+20 unten → Pivot 144,68)
//   baumhaus:seilbahn.faehrt.0..3       drawSeilbahn nach Antippen (s._z): Griff bei k = 0,25/0,5/0,75/1
//   baumhaus:fernrohr / .nacht          drawFernrohr, s.open = 0, Linse GLAS_L bzw. GLAS_N (10×10, Linse 1 px links → Pivot 2,20)
//   baumhaus:fernrohr.offen.vogel.0/.1  drawFernsicht Motiv 0 (Flügel auf/ab, Math.floor(S.time*3)%2), Tag
//   baumhaus:fernrohr.offen.ballon      drawFernsicht Motiv 1
//   baumhaus:fernrohr.offen.regenbogen  drawFernsicht Motiv 2
//   baumhaus:fernrohr.offen.haus        drawFernsicht Motiv 3
//   baumhaus:fernrohr.offen.berge       drawFernsicht Motiv 4
//   baumhaus:fernrohr.offen.nacht.0/.1  drawFernsicht night (Mond, Sterne funkeln Math.floor(S.time*1.5)%2), Tag
//                                       offen = Fernrohr + Blase (x−8, y−26), 22×36 logisch → 44×72, Pivot 16,72
//   baumhaus:geheimkiste.zu             drawKiste, s.open <= 0 (12×10, Deckel ±1 px, offen 3 px hoch → 28×26, Pivot 2,26)
//   baumhaus:geheimkiste.zu.schatz.0/.1 drawKiste, s.schatz gesetzt und zu: Glimmen (Math.floor(S.time*1.5)%2), Tag
//   baumhaus:geheimkiste.offen          drawKiste, s.open > 0 und s.schatz (das versteckte Hand-Ding zeichnet der Code)
//   baumhaus:geheimkiste.offen.feder/.murmel/.muschel/.schluessel/.karte   drawKiste offen, Fund s.fund 0..4 (SCHATZ_F)
//   baumhaus:fahne.<motiv>.0/.1         drawFahne, s.motiv 0..4 = herz (rot), stern (blau), sonne (lila), blume (grün),
//                                       streifen (orange); Wehen Math.floor(S.time*1.2 bzw. *4)%2, Tag; Knauf 1 px hoch → 12×23
//   baumhaus:lichterkette.an / .aus     drawLichter, s.on (56×6)
//   baumhaus:lichterkette.glanz         glanz(): leuchtende Birnen im Glanz-Durchgang (glowSprite)
//   baumhaus:vogelhaus / .offen         drawVogelhaus, s.open > 0 = Vogel schaut heraus (12×14, Aufhängung 6 px hoch → Pivot 0,40)
//   baumhaus:windspiel                  drawWindspiel in Ruhe (10×16, Stäbe schwingen 1 px links hinaus → 22×32, Pivot 2,32)
//   baumhaus:windspiel.klingt.0..3      drawWindspiel mit s.wiggle (Stäbe pendeln gegeneinander), Tag
//   baumhaus:kissenecke                 drawKissen (24×9)
//   pose.baumhaus:schauen.over          poses.schauen.overlay: Messing-Fernrohr an den Händen;
//                                       Pivot = (min(handL.x, handR.x), handR.y), Blick nach rechts
//   pose.baumhaus:haemmern.over         poses.haemmern.overlay: Hammer, Pivot = F.handR
//   (pose kramen, kuscheln: ohne draw/overlay → keine Frames)
//   item.baumhaus:schatzkarte           items.schatzkarte.draw (6×5 um (x, y)), Pivot = Griff (x, y)
//   p.baumhaus:span.0/.1                particles.span (Holzspan, p.seed: HOLZ/HOLZ_L), Pivot 0,0
//   p.baumhaus:korn.0/.1                particles.korn (Vogelfutter, p.seed: hell/dunkel), Pivot 0,0
//   p.baumhaus:glanz                    particles.glanz, Grundfarbe gelb (p.color fehlt), Pivot 3,3
//   p.baumhaus:glanz.feder/.murmel/.muschel/.schluessel/.karte   particles.glanz mit p.color = SCHATZ_F[fund]
//   icon.baumhaus:ort                   icons.ort (7×7 → 14×14), auch Orts-Symbol
//   sticker.baumhaus:sticker_baumhaus / _schatz / _sterne   Album-Sticker (stickerBaumhaus/Schatz/Sterne, 12×12 → 24×24)
//   Nicht hier: ort.baumhaus (hintergrund), Blätter/Glühwürmchen (bewegt), Reisebild (zeichnet Figuren) → Orts-Agent/Code.
import { Sprite, RAMPS } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// ------------------------------------------------------------------ Rampen (nur PAL/RAMPS)
const WOOD = RAMPS.wood;        // HOLZ, HOLZ_D, HOLZ_L
const WAL = RAMPS.walnut;       // Truhe, Griffe, dunkle Öffnungen
const ROPE = RAMPS.sand;        // Seil SEIL/SEIL_D
const ROOF = RAMPS.roof;        // DACH
const GOLD = RAMPS.gold;        // Messing
const STEEL = RAMPS.steel;      // greyDark/greyLight
const YEL = RAMPS.yellow;
const GLASS = RAMPS.glass;
const LAMP = RAMPS.lamp;        // LICHT, GLUEH
const SKY = RAMPS.sky;
const NIGHT = RAMPS.night;
const GRASS = RAMPS.grass;
const LEAF = RAMPS.leaf;
const CREAM = RAMPS.cream;
// Bretter: heller als Holz (BRETT = Holz + 30 % Weiß), Mitte = wood3
const PLANK = [WOOD[0], WOOD[2], WOOD[3], WOOD[4], RAMPS.sand[4]];
const BULBS = [RAMPS.red, RAMPS.yellow, RAMPS.blue, RAMPS.green, RAMPS.pink, RAMPS.orange, RAMPS.lilac];

// plan/04 §2.3: Frame-Namen tragen das Pack-Präfix mit Doppelpunkt (baumhaus:huette). Der Namensprüfer in
// tools/pixel/sheet.mjs (hd/basis) kennt den Doppelpunkt noch nicht: hier intern '__' statt ':' und beim
// Schreiben zurück (Frames, Tags, Slices). Fällt weg, sobald sheet.mjs ':' erlaubt.
const COLON = '__';
class PackSheet extends SheetBuilder {
  add(name, sprite, opts = {}) {
    const o = { ...opts };
    if (o.tag) o.tag = o.tag.replaceAll(':', COLON);
    return super.add(name.replaceAll(':', COLON), sprite, o);
  }
  build() {
    const { json, atlas } = super.build();
    const back = (n) => n.replaceAll(COLON, ':');
    json.frames = Object.fromEntries(Object.entries(json.frames).map(([k, v]) => [back(k), v]));
    for (const t of json.meta.frameTags) t.name = back(t.name);
    for (const sl of json.meta.slices) sl.name = back(sl.name);
    return { json, atlas };
  }
}
const sheet = new PackSheet('baumhaus');

// ------------------------------------------------------------------ Hilfen

/** Senkrechtes Seil (2 px): links hell, rechts dunkel, Drall alle 3 Zeilen. */
function ropeV(s, x, y0, y1, phase = 0) {
  for (let y = y0; y <= y1; y++) {
    s.set(x, y, (y + phase) % 3 === 0 ? ROPE[2] : ROPE[1]);
    s.set(x + 1, y, ROPE[0]);
  }
}

/** Seil als Linie (2 px dick: oben hell, unten dunkel). */
function ropeLine(s, x0, y0, x1, y1) {
  s.line(x0, y0 + 1, x1, y1 + 1, ROPE[0]);
  s.line(x0, y0, x1, y1, ROPE[1]);
}

/** Waagerechtes Brett mit Licht oben, Schatten unten (Füllung ohne Umriss). */
function board(p, x, y, w, h, ramp) {
  p.rect(x, y, w, h, ramp[2]);
  p.rect(x, y, w, 1, ramp[3]);
  p.rect(x, y + h - 1, w, 1, ramp[1]);
}

/**
 * Wehende Fahne: flach zeichnen (Grund, Motiv), dann spaltenweise sanft versetzen. Spalte 0 hängt fest an
 * der Stange. Falten: steigende Spalten heller, fallende dunkler (nur der Grundton).
 */
function wavingFlag(s, fx, fy, fw, fh, ramp, phase, { cloth = null, badge = null, amp = 1.6, badgeX = 0 } = {}) {
  const flat = new Sprite(s.w, s.h);
  flat.rect(fx, fy, fw, fh, ramp[2]);
  flat.rect(fx, fy, fw, 1, ramp[3]);
  flat.rect(fx, fy + fh - 1, fw, 1, ramp[1]);
  if (cloth) cloth(flat, fx, fy);                     // Muster im Stoff (wellt sich mit)
  const k = Math.PI / fw, ph = phase * Math.PI;
  const off = (i) => Math.round(amp * (Math.sin(k * i + ph) - Math.sin(ph)) * Math.min(1, (i + 1) / 3));
  s.part((p) => {
    for (let i = 0; i < fw; i++) {
      const dy = off(i), slope = Math.cos(k * i + ph);
      for (let j = 0; j < fh; j++) {
        let c = flat.get(fx + i, fy + j);
        if (c === null) continue;
        if (c === ramp[2] && slope > 0.7) c = ramp[3];
        else if (c === ramp[2] && slope < -0.7) c = ramp[1];
        p.set(fx + i, fy + j + dy, c);
      }
    }
    if (badge) badge(p, fx, fy + off(badgeX));         // Abzeichen bleibt formfest
  }, ramp);
}

/** Kleiner Stern (5 Zacken, 7×7) um (cx, cy) in Farbe c mit Licht hi. */
function star5(p, cx, cy, c, hi) {
  p.ascii(['...#...', '..###..', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'], { '#': c }, cx - 3, cy - 3);
  if (hi) p.set(cx - 1, cy - 1, hi);
}

/** Herz ~ 8×7. */
function heart(p, x, y, c, hi) {
  p.rect(x + 1, y, 2, 1, c).rect(x + 5, y, 2, 1, c);
  p.rect(x, y + 1, 8, 2, c);
  p.rect(x + 1, y + 3, 6, 1, c);
  p.rect(x + 2, y + 4, 4, 1, c);
  p.rect(x + 3, y + 5, 2, 1, c);
  if (hi) p.set(x + 1, y + 1, hi);
}

// ------------------------------------------------------------------ Bausatz (14×10)

function bausatz(bob) {
  const s = new Sprite(28, 26);                       // oben 6 px Luft für den Hammer
  s.part((p) => {                                     // untere Bohlen (Holz)
    p.rect(1, 19, 26, 6, WOOD[2]);
    p.rect(1, 19, 26, 1, WOOD[3]).rect(1, 22, 26, 1, WOOD[3]);
    p.rect(1, 21, 26, 1, WOOD[1]).rect(1, 24, 26, 1, WOOD[1]);
    p.rect(1, 20, 2, 1, WOOD[4]).rect(1, 23, 2, 1, WOOD[4]);
    p.rect(25, 20, 1, 1, WOOD[1]).rect(25, 23, 1, 1, WOOD[1]);
  }, WOOD);
  s.part((p) => {                                     // obere Bretter (heller)
    p.rect(3, 13, 22, 6, PLANK[2]);
    p.rect(3, 13, 22, 1, PLANK[3]).rect(3, 16, 22, 1, PLANK[3]);
    p.rect(3, 15, 22, 1, PLANK[1]).rect(3, 18, 22, 1, PLANK[1]);
    p.set(4, 13, PLANK[4]);
  }, WOOD);
  ropeV(s, 8, 12, 25);                                // Seilbänder
  ropeV(s, 18, 12, 25, 1);
  s.part((p) => {                                     // Seilrolle oben rechts
    p.ellipse(23.5, 9.5, 3, 2, ROPE[1]);
    p.shadeEllipse(23.5, 9.5, 3, 2, ROPE);
    p.rect(23, 9, 2, 1, ROPE[0]);
  }, ROPE);
  const hy = 4 - 4 * bob;                             // Hammer wippt beim Bauen
  s.part((p) => {
    p.rect(8, hy + 4, 2, 6, WAL[3]);
    p.rect(9, hy + 4, 1, 6, WAL[2]);
  }, WAL);
  s.part((p) => {
    p.rect(5, hy + 1, 8, 2, STEEL[2]);
    p.rect(5, hy + 1, 7, 1, STEEL[3]);
    p.set(5, hy + 1, STEEL[4]).set(12, hy + 2, STEEL[1]);
  }, STEEL);
  return s;
}

/** Gerüst am Baum, 40×64 logisch, unten links = (s.bx, Boden). Stufe 0..3. */
function geruest(n) {
  const s = new Sprite(80, 128);
  ropeV(s, 8, 48, 127);
  ropeV(s, 26, 48, 127, 1);
  if (n >= 1) {
    s.part((p) => {                                   // Boden
      board(p, 3, 49, 74, 6, WOOD);
      for (let x = 15; x < 76; x += 14) p.rect(x, 50, 1, 4, WOOD[1]);
      p.set(4, 49, WOOD[4]);
    }, WOOD);
  }
  if (n >= 2) {
    for (const px of [13, 65]) s.part((p) => {        // Pfosten
      p.rect(px, 9, 2, 39, WAL[2]);
      p.rect(px, 9, 1, 39, WAL[3]);
    }, WAL);
    for (const by of [16, 28, 40]) s.part((p) => board(p, 17, by, 46, 3, PLANK), WOOD);   // Latten
  }
  if (n >= 3) {
    s.part((p) => {                                   // Dach
      p.poly([[3, 8], [16, 1], [64, 1], [77, 8]], ROOF[2]);
      p.rect(16, 1, 48, 1, ROOF[3]);
      p.rect(4, 7, 72, 1, ROOF[1]);
      for (let x = 20; x < 62; x += 8) p.set(x, 4, ROOF[1]);
      p.set(18, 1, ROOF[4]);
    }, ROOF);
  }
  return s;
}

// ------------------------------------------------------------------ Strickleiter (10×40)

/** sway = Ausschlag unten in HD-px, ox = linker Rand (für Überhang). */
function leiter(sway, W, ox) {
  const s = new Sprite(W, 80);
  const dx = (y) => Math.round((sway * y) / 79);
  for (let y = 2; y < 80; y++) {                      // Seile
    const d = dx(y);
    s.set(ox + 2 + d, y, y % 3 === 0 ? ROPE[2] : ROPE[1]).set(ox + 3 + d, y, ROPE[0]);
    s.set(ox + 16 + d, y, y % 3 === 1 ? ROPE[2] : ROPE[1]).set(ox + 17 + d, y, ROPE[0]);
  }
  for (let i = 1; i < 8; i++) {                       // Sprossen
    const y = i * 10, d = dx(y + 1);
    s.part((p) => {
      p.rect(ox + 1 + d, y, 18, 2, WOOD[2]);
      p.rect(ox + 2 + d, y, 16, 1, WOOD[3]);
      p.set(ox + 2 + d, y, WOOD[4]);
    }, WOOD);
    for (const rx of [2, 16]) {                       // Seil schlingt sich um die Sprosse
      s.set(ox + rx + d, y - 1, ROPE[1]).set(ox + rx + 1 + d, y - 1, ROPE[0]);
      s.set(ox + rx + d, y + 1, ROPE[2]).set(ox + rx + 1 + d, y + 1, ROPE[1]);
    }
  }
  s.part((p) => {                                     // Knotenbalken oben
    p.rect(ox + 1, 0, 18, 2, ROPE[2]);
    p.rect(ox + 1, 1, 18, 1, ROPE[1]);
    p.rect(ox + 2, 2, 2, 1, ROPE[1]).rect(ox + 16, 2, 2, 1, ROPE[1]);
  }, null);
  return s;
}

// ------------------------------------------------------------------ Hütte (34×72)

const HX = (lx) => 4 + 2 * lx, HY = (ly) => 12 + 2 * ly;   // logisch → Sprite (Pivot 4,156)

function hutWindow(p, mode) {
  // Glas x 42..53, y 46..55 (logisch 19..24 × 17..21), Rahmen 40..55 × 44..57
  if (mode === 'an') {
    p.rect(42, 46, 12, 10, LAMP[2]);
    p.rect(42, 46, 12, 2, LAMP[3]);
    p.rect(42, 54, 12, 2, LAMP[1]);
    p.set(43, 47, LAMP[4]).set(44, 47, LAMP[4]).set(43, 48, LAMP[4]);
  } else if (mode === 'nacht') {
    p.rect(42, 46, 12, 10, 'glassNight');
    p.rect(42, 55, 12, 1, NIGHT[1]);
    p.set(43, 47, NIGHT[3]).set(44, 47, NIGHT[3]).set(43, 48, NIGHT[3]);
  } else {
    p.rect(42, 46, 12, 10, GLASS[2]);
    p.rect(42, 46, 12, 1, GLASS[3]);
    p.rect(42, 54, 12, 2, GLASS[1]);
    p.set(43, 47, GLASS[4]).set(44, 47, GLASS[4]).set(43, 48, GLASS[4]);   // GLAS_L-Glanz oben links
    p.set(51, 50, GLASS[3]).set(50, 51, GLASS[3]);
  }
}

function huette(mode, f) {
  const s = new Sprite(76, 156);
  // Streben zum Stamm
  s.part((p) => {
    p.thickLine(21, 85, 30, 92, 1, WAL[2]);
    p.thickLine(55, 85, 46, 92, 1, WAL[2]);
  }, WAL);
  // Plattform
  s.part((p) => {
    p.rect(1, 77, 74, 6, WOOD[2]);
    p.rect(1, 77, 74, 1, WOOD[3]);
    p.rect(1, 81, 74, 2, WOOD[1]);
    for (let x = 12; x < 74; x += 12) p.rect(x, 78, 1, 3, WOOD[1]);
    p.set(2, 77, WOOD[4]).set(3, 77, WOOD[4]);
  }, WOOD);
  // Geländer rechts
  s.part((p) => {
    for (const x of [64, 72]) { p.rect(x, 58, 2, 18, WOOD[2]); p.rect(x, 58, 1, 18, WOOD[3]); }
    p.rect(62, 56, 13, 2, WOOD[2]); p.rect(62, 56, 13, 1, WOOD[3]);
    p.rect(62, 66, 13, 2, WOOD[2]); p.rect(62, 66, 13, 1, WOOD[3]);
  }, WOOD);
  // Bretterwand
  s.part((p) => {
    p.rect(11, 37, 50, 38, PLANK[2]);
    for (let y = 37; y < 75; y += 8) {
      p.rect(11, y, 50, 1, PLANK[3]);
      if (y > 37) p.rect(11, y - 1, 50, 1, PLANK[1]);
    }
    p.rect(60, 37, 1, 38, PLANK[1]);
    for (let y = 40; y < 74; y += 8) { p.set(13, y, PLANK[1]); p.set(58, y + 2, PLANK[1]); }   // Nägel
    p.set(12, 37, PLANK[4]).set(13, 37, PLANK[4]);
  }, WOOD);
  // Tür (offen, dunkel) mit Sturz
  s.part((p) => {
    p.rect(16, 50, 14, 26, WOOD[1]);
    p.rect(16, 50, 14, 2, WOOD[2]);
    p.rect(18, 52, 10, 24, WAL[1]);
    p.rect(18, 52, 10, 3, WAL[0]);
    p.rect(18, 55, 2, 21, WAL[0]);
    p.rect(20, 72, 8, 3, WAL[2]);                     // ein Stück Kissen drinnen
    p.rect(20, 72, 8, 1, WAL[3]);
  }, WOOD);
  // Fenster
  s.part((p) => {
    p.rect(41, 45, 14, 12, WOOD[1]);
    p.rect(41, 45, 14, 1, WOOD[2]);
    hutWindow(p, mode);
    p.rect(48, 46, 1, 10, WOOD[1]);                   // Sprosse
    p.rect(39, 57, 18, 2, WOOD[3]);                   // Fensterbrett
    p.rect(39, 58, 18, 1, WOOD[2]);
  }, WOOD);
  // Dach: fünf Schindelreihen, abwechselnd hell/dunkel wie heute
  s.part((p) => {
    p.poly([[2, 36], [26, 16], [50, 16], [74, 36]], ROOF[2]);
    for (let r = 0; r < 5; r++) {
      const y0 = 16 + r * 4, odd = r % 2 === 1;
      for (let y = y0; y < y0 + 4; y++) for (let x = 0; x < 76; x++) {
        if (p.get(x, y) === null) continue;
        let c = odd ? ROOF[1] : ROOF[2];
        if (y === y0) c = odd ? ROOF[2] : ROOF[3];
        else if (!odd && y >= y0 + 2 && (x + r * 4) % 8 === 0) c = ROOF[1];   // Schindelfugen
        p.set(x, y, c);
      }
    }
    p.rect(3, 35, 70, 1, ROOF[1]);
    p.set(27, 16, ROOF[4]).set(28, 16, ROOF[4]);
  }, ROOF);
  // Fahne auf dem Dach
  s.part((p) => {
    p.rect(38, 2, 1, 16, WAL[3]);
    p.rect(39, 2, 1, 16, WAL[1]);
  }, null);
  s.part((p) => { p.rect(38, 0, 2, 2, GOLD[2]); p.set(38, 0, GOLD[3]); }, null);
  wavingFlag(s, 41, 2 + f, 10, 6, RAMPS.red, f, { amp: 1.4 });
  return s;
}

/** Fensterschein für den Glanz-Durchgang (nur die Scheiben, ohne Sprosse). */
function huetteGlanz() {
  const s = new Sprite(76, 156);
  hutWindow(s, 'an');
  s.rect(48, 46, 1, 10, null);
  return s;
}

// ------------------------------------------------------------------ Luke (14×10)

function luke(offen) {
  const s = new Sprite(32, 22);                       // X = 2 + 2lx, Y = 2ly; Pivot 2,20
  s.part((p) => {                                     // Öffnung im Boden
    p.rect(4, 18, 24, 4, WAL[1]);
    p.rect(4, 18, 24, 1, WAL[0]);
    p.rect(5, 21, 22, 1, WAL[0]);
  }, null);
  if (offen) {
    s.part((p) => {                                   // Deckel steht offen
      p.rect(3, 1, 4, 16, WOOD[2]);
      p.rect(3, 1, 1, 16, WOOD[3]);
      p.rect(6, 1, 1, 16, WOOD[1]);
      p.rect(3, 8, 4, 1, WOOD[1]);
      p.set(3, 1, WOOD[4]);
    }, WOOD);
    s.part((p) => { p.rect(4, 4, 2, 2, GOLD[2]); p.set(4, 4, GOLD[3]); }, null);
  } else {
    s.part((p) => {                                   // Deckel zu
      board(p, 1, 15, 30, 4, WOOD);
      p.rect(11, 16, 1, 2, WOOD[1]).rect(21, 16, 1, 2, WOOD[1]);
      p.set(2, 15, WOOD[4]);
    }, WOOD);
    s.part((p) => {                                   // Messinggriff
      p.rect(15, 12, 4, 1, GOLD[2]);
      p.set(14, 13, GOLD[1]).set(19, 13, GOLD[1]);
      p.set(15, 12, GOLD[3]);
    }, null);
  }
  for (const [x, hx] of [[8, 9], [24, 21]]) {         // Leiterhaken (Seil hängt über die Kante)
    ropeV(s, x, 4, 19);
    s.rect(Math.min(x, hx), 2, 4, 1, ROPE[2]).rect(Math.min(x, hx), 3, 4, 1, ROPE[1]);
  }
  return s;
}

// ------------------------------------------------------------------ Rutsche (30×24)

function rutsche(blatt) {
  const s = new Sprite(152, 134);                     // Pivot 0,48
  // Rohr nach unten rechts
  s.part((p) => {
    p.thickLine(40, 41, 136, 123, 6.5, YEL[2]);
    p.shadeShape(YEL[2], YEL, { depth: 3, highlight: 2 });
    for (let t = 0; t <= 1; t += 0.005) {             // Gleitbahn-Kante oben
      const x = Math.round(40 + 96 * t - 3), y = Math.round(41 + 82 * t - 4);
      if (p.get(x, y) !== null) p.set(x, y, YEL[4]);
    }
    for (let i = 1; i < 6; i++) {                     // Fugen zwischen den Rohrstücken
      const cx = 40 + 96 * (i / 6), cy = 41 + 82 * (i / 6);
      for (let d = -6; d <= 6; d++) {
        const x = Math.round(cx + d * 0.65), y = Math.round(cy - d * 0.76);
        const c = p.get(x, y);
        if (c === YEL[2] || c === YEL[3]) p.set(x, y, YEL[1]);
      }
    }
  }, YEL);
  // Einstieg: Bogen mit dunkler Öffnung
  s.part((p) => {
    p.rect(17, 19, 34, 28, YEL[2]);
    p.ellipse(33.5, 19, 16.5, 6, YEL[2]);
    p.shadeShape(YEL[2], YEL, { depth: 2, highlight: 1 });
    p.rect(22, 15, 22, 1, YEL[4]);
    p.rect(25, 28, 18, 19, YEL[0]);
    p.ellipse(33.5, 28, 9, 5, YEL[0]);
    p.rect(39, 28, 4, 19, YEL[1]);
    p.rect(25, 42, 18, 5, WAL[1]);
  }, YEL);
  // Haltegriffe (Stahl, dünn: ohne Umriss)
  s.part((p) => {
    p.rect(3, 10, 2, 37, STEEL[3]).rect(5, 10, 1, 37, STEEL[1]);
    p.rect(3, 8, 14, 2, STEEL[3]).rect(5, 10, 12, 1, STEEL[1]);
    p.set(3, 8, STEEL[4]);
    p.rect(55, 9, 2, 38, STEEL[3]).rect(57, 9, 1, 38, STEEL[1]);
    p.rect(54, 7, 4, 2, STEEL[2]).set(54, 7, STEEL[4]);
  }, null);
  if (blatt != null) {
    const i = blatt, x = 36 + 14 * i, y = 34 + 12 * i;
    s.part((p) => {
      p.ellipse(x + 3, y + 2.5, 3, 1.5, LEAF[3]);
      p.rect(x + 1, y + 2, 5, 1, LEAF[2]);
      p.set(x + 2, y + 1, LEAF[4]);
      p.set(x + 6, y, LEAF[1]).set(x + 7, y - 1, LEAF[1]);
    }, LEAF);
  }
  return s;
}

// ------------------------------------------------------------------ Seilbahn (12×34)

function seilbahn(k) {
  const s = new Sprite(168, 110);                     // X = 144 + 2lx; Pivot 144,68
  const ropeY = (x) => 4 + (150 - x) * (104 / 148);
  ropeLine(s, 150, 4, 2, 108);
  s.part((p) => {                                     // Pfosten
    p.rect(153, 1, 6, 60, WOOD[2]);
    p.rect(153, 1, 1, 60, WOOD[3]);
    p.rect(157, 1, 2, 60, WOOD[1]);
    p.set(153, 1, WOOD[4]);
  }, WOOD);
  s.part((p) => { p.rect(150, 3, 3, 3, STEEL[2]); p.set(150, 3, STEEL[3]); }, STEEL);   // Öse
  s.part((p) => {                                     // Fuß
    board(p, 145, 61, 22, 6, WOOD);
    p.set(146, 61, WOOD[4]);
  }, WOOD);
  // Rolle, Stange, Griff
  const wx = Math.round(146 - 80 * k), wy = Math.round(ropeY(wx));
  s.part((p) => {
    p.rect(wx - 1, wy + 2, 2, 11, STEEL[2]);
    p.rect(wx - 1, wy + 2, 1, 11, STEEL[3]);
  }, STEEL);
  s.part((p) => {
    p.circle(wx, wy, 3, STEEL[2]);
    p.shadeEllipse(wx, wy, 3, 3, STEEL);
    p.set(wx, wy, STEEL[0]);
  }, STEEL);
  s.part((p) => {
    p.rrect(wx - 7, wy + 13, 14, 4, RAMPS.red[2], 1);
    p.rect(wx - 6, wy + 13, 12, 1, RAMPS.red[3]);
    p.set(wx - 6, wy + 13, RAMPS.red[4]);
    p.rect(wx - 6, wy + 16, 12, 1, RAMPS.red[1]);
  }, RAMPS.red);
  return s;
}

// ------------------------------------------------------------------ Fernrohr (10×10) und Fernsicht

/** Fernrohr auf Dreibein; (bx, by) = Sprite-Position der logischen Ecke (x, y). */
function scope(s, bx, by, night) {
  for (const [x0, x1] of [[bx + 7, bx + 4], [bx + 10, bx + 10], [bx + 14, bx + 16]]) {   // Beine
    s.line(x0, by + 11, x1, by + 19, WAL[1]);
    s.line(x0 + 1, by + 11, x1 + 1, by + 19, WAL[2]);
  }
  s.part((p) => {                                     // Kopf
    p.rect(bx + 6, by + 9, 10, 2, WAL[2]);
    p.rect(bx + 6, by + 9, 10, 1, WAL[3]);
  }, WAL);
  s.part((p) => {                                     // Messingrohr in drei Stücken
    p.rect(bx, by + 1, 7, 6, GOLD[2]);
    p.rect(bx + 7, by + 3, 7, 5, GOLD[2]);
    p.rect(bx + 14, by + 5, 5, 3, GOLD[2]);
    p.rect(bx, by + 1, 7, 1, GOLD[3]).rect(bx + 7, by + 3, 7, 1, GOLD[3]).rect(bx + 14, by + 5, 5, 1, GOLD[3]);
    p.rect(bx, by + 6, 7, 1, GOLD[1]).rect(bx + 7, by + 7, 7, 1, GOLD[1]).rect(bx + 14, by + 7, 5, 1, GOLD[1]);
    p.rect(bx + 6, by + 1, 1, 6, GOLD[1]).rect(bx + 13, by + 3, 1, 5, GOLD[1]);
    p.set(bx + 1, by + 2, GOLD[4]).set(bx + 2, by + 2, GOLD[4]);
  }, GOLD);
  s.part((p) => {                                     // Linse vorn links
    p.rect(bx - 1, by + 1, 2, 6, STEEL[1]);
    p.rect(bx - 1, by + 2, 1, 4, night ? 'glassNight' : GLASS[2]);
    p.set(bx - 1, by + 2, night ? NIGHT[3] : GLASS[4]);
  }, 'ink');
}

function fernrohr(night) {
  const s = new Sprite(22, 20);                       // Pivot 2,20
  scope(s, 3, 0, night);
  return s;
}

/** Blase 44×34 + Schwänzchen; motif(p) malt in Blasenkoordinaten. */
function sicht(motif, night) {
  const s = new Sprite(44, 72);                       // Pivot 16,72; Fernrohr bei (16, 52)
  const inner = new Sprite(44, 34);
  inner.rrect(2, 2, 40, 30, night ? NIGHT[2] : SKY[3], 4);
  const content = new Sprite(44, 34);
  if (night) {
    content.rect(0, 0, 44, 34, NIGHT[2]);
    content.rect(0, 26, 44, 8, NIGHT[3]);
    content.dither(0, 24, 44, 2, NIGHT[3]);
  } else {
    content.rect(0, 0, 44, 34, SKY[3]);
    content.rect(0, 0, 44, 8, SKY[2]);
    content.dither(0, 8, 44, 2, SKY[2]);
  }
  motif(content);
  s.part((p) => {
    p.rrect(1, 1, 42, 32, CREAM[3], 4);
    for (let y = 0; y < 34; y++) for (let x = 0; x < 44; x++) if (inner.get(x, y) !== null) p.set(x, y, content.get(x, y));
  }, 'ink');
  s.part((p) => { p.rect(16, 36, 3, 3, CREAM[3]); p.rect(19, 41, 2, 2, CREAM[3]); }, 'ink');
  scope(s, 17, 52, night);
  return s;
}

function grassHill(p) {
  for (let x = 0; x < 44; x++) {
    const top = Math.round(24 + 1.6 * Math.sin((x / 44) * Math.PI * 1.3 + 0.4));
    p.rect(x, top, 1, 34 - top, GRASS[4]);
    p.rect(x, Math.max(top + 4, 29), 1, 34, GRASS[3]);
    if (x % 5 === 2) p.set(x, top + 2, GRASS[3]);
  }
}
function cloud(p, x, y) {
  p.rect(x + 2, y, 5, 2, CREAM[4]).rect(x, y + 2, 10, 2, CREAM[4]).rect(x + 1, y + 3, 8, 1, CREAM[2]);
}
const MOTIVE = {
  vogel: (f) => (p) => {
    grassHill(p);
    cloud(p, 4, 5);
    p.ellipse(21, 15, 4, 2.5, RAMPS.orange[2]);
    p.circle(26, 12.5, 2.5, RAMPS.orange[2]);
    p.rect(18, 16, 6, 1, RAMPS.orange[1]);
    p.set(24, 11, RAMPS.orange[3]).set(19, 13, RAMPS.orange[3]);
    p.set(27, 12, 'ink');
    p.rect(29, 13, 2, 1, YEL[2]).set(29, 14, YEL[1]);
    p.rect(15, 16, 2, 1, RAMPS.orange[1]);                       // Schwanz
    if (f) p.poly([[17, 14], [21, 14], [16, 7]], RAMPS.orange[1]);   // Flügel oben
    else p.poly([[17, 15], [22, 15], [16, 20]], RAMPS.orange[1]);    // Flügel unten
  },
  ballon: (p) => {
    grassHill(p);
    cloud(p, 30, 18);
    p.ellipse(21.5, 10, 6, 6.5, RAMPS.red[2]);
    p.rect(19, 4, 5, 13, YEL[2]);
    for (let y = 3; y <= 17; y++) for (let x = 15; x <= 28; x++) {
      if (p.get(x, y) === RAMPS.red[2] && (x - 21.5) * (x - 21.5) / 36 + (y - 10) * (y - 10) / 42 > 0.62) p.set(x, y, RAMPS.red[1]);
    }
    p.rect(17, 6, 2, 2, RAMPS.red[3]).set(17, 5, RAMPS.red[4]);
    p.line(18, 16, 19, 20, WAL[1]).line(25, 16, 24, 20, WAL[1]);
    p.rect(19, 20, 6, 4, WOOD[2]).rect(19, 20, 6, 1, WOOD[3]).rect(24, 21, 1, 3, WOOD[1]);
  },
  regenbogen: (p) => {
    const cols = [RAMPS.red, RAMPS.orange, YEL, RAMPS.green, RAMPS.blue, RAMPS.lilac].map((r) => r[2]);
    for (let y = 0; y < 26; y++) for (let x = 0; x < 44; x++) {
      const d = Math.hypot(x - 21.5, y - 25.5), band = Math.floor(17.5 - d);
      if (band >= 0 && band < 12) p.set(x, y, cols[band >> 1]);
    }
    grassHill(p);
    cloud(p, 0, 21); cloud(p, 34, 21);
  },
  haus: (p) => {
    grassHill(p);
    cloud(p, 30, 4);
    p.rect(12, 16, 20, 10, 'wallOut');
    p.rect(12, 16, 20, 1, RAMPS.sand[3]);
    p.rect(31, 16, 1, 10, 'wallOutDark');
    p.poly([[10, 17], [22, 7], [34, 17]], ROOF[2]);
    p.rect(11, 16, 22, 1, ROOF[1]);
    p.set(22, 8, ROOF[3]).set(21, 9, ROOF[3]);
    p.rect(15, 19, 4, 4, GLASS[2]).set(15, 19, GLASS[4]);
    p.rect(24, 20, 4, 6, WOOD[1]).set(27, 23, GOLD[2]);
    p.rect(12, 26, 20, 1, 'wallOutDark');
  },
  berge: (p) => {
    p.circle(35, 7, 3, YEL[2]);
    p.set(34, 6, YEL[4]).set(35, 5, YEL[3]);
    p.poly([[18, 26], [29, 7], [42, 26]], STEEL[1]);                 // hinterer, großer Berg
    p.poly([[29, 7], [42, 26], [33, 26]], RAMPS.lavender[0]);
    p.poly([[25.5, 13], [29, 7], [32.5, 13]], CREAM[4]);
    p.poly([[2, 26], [13, 9], [25, 26]], STEEL[2]);                  // vorderer, heller Berg
    p.poly([[13, 9], [25, 26], [17, 26]], STEEL[1]);
    p.poly([[10.5, 13], [13, 9], [15.5, 13]], CREAM[4]);
    grassHill(p);
  },
  nacht: (f) => (p) => {
    p.circle(29, 10, 5, LAMP[3]);
    p.circle(32, 8, 4.2, NIGHT[2]);
    p.set(25, 9, LAMP[4]).set(26, 13, LAMP[2]).set(27, 14, LAMP[2]);
    const stars = [[8, 8], [14, 18], [36, 22], [20, 10], [6, 24], [38, 4]];
    stars.forEach(([x, y], i) => {
      const on = (i % 2 === 0) !== (f === 1);
      if (on) p.sparkle(x, y, LAMP[4], 1, LAMP[2]);
      else p.set(x, y, LAMP[2]);
    });
  },
};

// ------------------------------------------------------------------ Geheimkiste (12×10)

const CX = (lx) => 2 + 2 * lx, CY = (ly) => 6 + 2 * ly;   // Pivot 2,26

function kisteKoerper(s) {
  s.part((p) => {                                     // Körper
    p.rect(1, 11, 26, 14, WAL[2]);
    p.rect(1, 11, 26, 1, WAL[3]);
    p.rect(1, 12, 1, 12, WAL[3]);
    p.rect(1, 23, 26, 2, WAL[1]);
    p.rect(26, 11, 1, 14, WAL[1]);
    for (let x = 3; x < 25; x += 5) p.rect(x, 17, 3, 1, WAL[1]);   // Holzmaserung
  }, WAL);
}
function kisteBeschlag(s) {
  s.part((p) => {
    for (const x of [6, 20]) { p.rect(x, 12, 2, 13, STEEL[2]); p.rect(x, 12, 1, 13, STEEL[3]); }
  }, null);
  s.part((p) => {                                     // Schloss
    p.rect(11, 13, 6, 6, GOLD[2]);
    p.rect(11, 13, 6, 1, GOLD[3]).set(11, 13, GOLD[4]);
    p.rect(13, 15, 2, 2, GOLD[0]).set(13, 17, GOLD[0]);
  }, GOLD);
}

function kiste(mode, extra) {
  const s = new Sprite(28, 26);
  if (mode === 'zu') {
    kisteKoerper(s);
    s.part((p) => {                                   // Deckel (gewölbt, dunkler)
      p.rrect(1, 7, 26, 6, WAL[1], 2);
      p.rect(2, 7, 24, 1, WAL[2]);
      p.rect(2, 8, 24, 1, WAL[3]);
      p.rect(3, 7, 2, 1, WAL[4]);
    }, WAL);
    kisteBeschlag(s);
    if (extra === 1) s.sparkle(23, 9, LAMP[4], 2, LAMP[2]);
    else if (extra === 0) s.set(23, 9, LAMP[3]);
    return s;
  }
  s.part((p) => {                                     // Deckel hochgeklappt (Innenseite)
    p.rect(3, 1, 22, 6, WAL[1]);
    p.rect(3, 1, 22, 1, WAL[2]);
    p.rect(4, 3, 20, 3, WAL[0]);
  }, WAL);
  s.part((p) => {                                     // goldenes Leuchten aus der Kiste
    p.rect(3, 8, 22, 4, LAMP[2]);
    p.rect(3, 8, 22, 1, LAMP[3]);
    p.set(6, 9, LAMP[4]).set(19, 9, LAMP[4]);
  }, null);
  if (extra) SCHATZ[extra](s);
  kisteKoerper(s);
  kisteBeschlag(s);
  return s;
}

// Funde schauen oben aus der Kiste (Feder, Murmel, Muschel, Schlüssel, Schatzkarte)
const SCHATZ = {
  feder: (s) => s.part((p) => {
    p.line(7, 11, 12, 3, CREAM[3]);
    p.line(8, 11, 13, 4, CREAM[2]);
    p.line(9, 11, 14, 5, CREAM[3]);
    p.set(13, 3, CREAM[4]).set(12, 4, CREAM[4]);
    p.line(6, 12, 11, 4, CREAM[1]);
  }, CREAM),
  murmel: (s) => s.part((p) => {
    p.circle(9.5, 8.5, 3, RAMPS.blue[2]);
    p.shadeEllipse(9.5, 8.5, 3, 3, RAMPS.blue);
    p.set(8, 7, 'eyeHi');
  }, RAMPS.blue),
  muschel: (s) => s.part((p) => {
    p.ellipse(10, 8.5, 4, 3, RAMPS.pink[3]);
    p.rect(6, 10, 9, 2, RAMPS.pink[3]);
    for (const x of [8, 10, 12]) p.line(10, 11, x, 6, RAMPS.pink[1]);
    p.set(8, 6, RAMPS.pink[4]);
  }, RAMPS.pink),
  schluessel: (s) => s.part((p) => {
    p.circle(8.5, 6.5, 2.5, GOLD[2]);
    p.set(8, 6, GOLD[0]).set(9, 6, GOLD[0]);
    p.rect(10, 7, 6, 2, GOLD[2]).rect(10, 7, 6, 1, GOLD[3]);
    p.rect(14, 9, 1, 2, GOLD[1]).rect(16, 9, 1, 1, GOLD[1]);
    p.set(7, 5, GOLD[4]);
  }, GOLD),
  karte: (s) => s.part((p) => {
    p.rect(6, 5, 10, 7, RAMPS.sand[3]);
    p.rect(6, 5, 2, 7, RAMPS.sand[2]).rect(15, 5, 1, 7, RAMPS.sand[2]);
    p.rect(9, 7, 3, 2, RAMPS.green[2]);
    p.set(13, 6, RAMPS.red[2]).set(12, 9, RAMPS.red[1]);
  }, RAMPS.sand),
};

// ------------------------------------------------------------------ Fahne (12×22)

// Motive wie heute: weißes Herz, gelber Stern, gelbe Sonne, rosa Blume, gelb-weiße Streifen
const FAHNEN = [
  ['herz', RAMPS.red, { badge: (p, x, y) => heart(p, x + 5, y + 3, CREAM[3], 'glint') }],
  ['stern', RAMPS.blue, { badge: (p, x, y) => star5(p, x + 9, y + 5, YEL[2], YEL[4]) }],
  ['sonne', RAMPS.lilac, { badge: (p, x, y) => {
    const cx = x + 9, cy = y + 6;
    p.circle(cx, cy, 2.5, YEL[2]);
    p.set(cx - 1, cy - 1, YEL[4]);
    for (const [dx, dy] of [[0, -4], [0, 4], [-4, 0], [4, 0], [3, 3], [-3, -3], [3, -3], [-3, 3]]) p.set(cx + dx, cy + dy, YEL[3]);
  } }],
  ['blume', RAMPS.green, { badge: (p, x, y) => {
    const cx = x + 9, cy = y + 6;
    for (const [dx, dy] of [[-1, -4], [-1, 2], [-4, -1], [2, -1]]) p.rect(cx + dx, cy + dy, 3, 3, RAMPS.pink[3]);
    p.rect(cx - 1, cy - 1, 3, 3, YEL[2]).set(cx - 1, cy - 1, YEL[4]);
  } }],
  ['streifen', RAMPS.orange, { cloth: (p, x, y) => {
    p.rect(x, y + 3, 17, 2, YEL[2]);
    p.rect(x, y + 7, 17, 2, CREAM[3]);
  } }],
];

function fahne(i, f) {
  const [, ramp, motif] = FAHNEN[i];
  const s = new Sprite(24, 46);                       // Pivot 0,46 (Knauf 1 px über dem Rechteck)
  s.part((p) => { p.rect(2, 3, 1, 43, WAL[3]); p.rect(3, 3, 1, 43, WAL[1]); }, null);
  s.part((p) => { p.rect(2, 0, 2, 3, GOLD[2]); p.set(2, 0, GOLD[4]); p.set(3, 2, GOLD[1]); }, GOLD);
  wavingFlag(s, 5, 5 + f, 17, 12, ramp, f, { ...motif, amp: 1.6, badgeX: 9 });
  return s;
}

// ------------------------------------------------------------------ Lichterkette (56×6)

function lichter(mode) {
  const s = new Sprite(112, 12);
  const sag = (x) => Math.round(4 * Math.sin((Math.PI * x) / 111));
  if (mode !== 'glanz') for (let x = 0; x < 112; x++) s.set(x, sag(x), STEEL[1]);
  for (let i = 0; i < 8; i++) {
    const bx = 4 + 14 * i, y = sag(bx + 1), r = BULBS[i % 7];
    if (mode !== 'glanz') s.rect(bx, y + 1, 3, 2, STEEL[2]).set(bx + 2, y + 2, STEEL[1]);
    s.part((p) => {
      if (mode === 'aus') {                           // aus: graues Glas, nur unten ein Hauch Farbe
        p.ellipse(bx + 1, y + 5, 1.5, 2.2, STEEL[3]);
        p.set(bx + 1, y + 7, r[1]).set(bx + 2, y + 6, STEEL[2]).set(bx + 2, y + 7, r[1]);
      } else {                                        // an: hell in eigener Farbe, Glanzpunkt
        p.ellipse(bx + 1, y + 5, 1.5, 2.2, r[3]);
        p.set(bx + 1, y + 7, r[2]).set(bx + 2, y + 6, r[2]).set(bx + 2, y + 4, r[4]);
        p.set(bx, y + 4, 'glint');
      }
    }, mode === 'glanz' ? null : mode === 'aus' ? STEEL : r);
  }
  return s;
}

// ------------------------------------------------------------------ Vogelhaus (12×14)

function vogelhaus(vogel) {
  const s = new Sprite(24, 40);                       // Y = 12 + 2ly; Pivot 0,40
  ropeV(s, 11, 0, 13);
  s.part((p) => {                                     // Häuschen
    p.rect(3, 21, 18, 15, PLANK[2]);
    p.rect(3, 21, 18, 1, PLANK[3]);
    p.rect(3, 22, 1, 13, PLANK[3]);
    p.rect(20, 21, 1, 15, PLANK[1]);
    p.rect(3, 28, 18, 1, PLANK[1]);
  }, WOOD);
  s.part((p) => {                                     // Flugloch
    p.circle(11.5, 26.5, 3, WAL[1]);
    p.rect(10, 24, 3, 1, WAL[0]);
  }, null);
  if (vogel) s.part((p) => {                          // Vogel schaut heraus (nach links)
    p.circle(11.5, 26.5, 2.6, RAMPS.orange[2]);
    p.set(11, 25, RAMPS.orange[3]).set(12, 25, RAMPS.orange[3]);
    p.rect(12, 28, 3, 1, RAMPS.orange[1]);
    p.rect(9, 26, 2, 2, 'ink').set(9, 26, 'eyeHi');
    p.rect(7, 27, 2, 1, YEL[2]).set(7, 28, YEL[1]);
    p.set(14, 25, RAMPS.cheek);
  }, RAMPS.orange);
  s.part((p) => {                                     // Sitzstange unten
    p.rect(1, 37, 22, 2, WOOD[1]);
    p.rect(1, 37, 22, 1, WOOD[2]);
  }, WOOD);
  s.part((p) => {                                     // Dach
    p.poly([[0.5, 20.5], [5, 13], [19, 13], [23.5, 20.5]], ROOF[2]);
    p.rect(1, 19, 22, 1, ROOF[1]);
    p.rect(5, 13, 14, 1, ROOF[3]);
    for (let x = 6; x < 20; x += 4) p.set(x, 16, ROOF[1]);
    p.set(6, 13, ROOF[4]);
  }, ROOF);
  return s;
}

// ------------------------------------------------------------------ Windspiel (10×16)

function windspiel(sw) {
  const s = new Sprite(22, 32);                       // X = 2 + 2lx; Pivot 2,32
  ropeV(s, 10, 0, 6);
  const L = [14, 20, 16, 12];
  for (let i = 0; i < 4; i++) {                       // Klangstäbe pendeln gegeneinander
    const x = 4 + 4 * i, d = i % 2 ? -sw : sw, r = i % 2 ? STEEL : GOLD;
    for (let y = 10; y < 10 + L[i]; y++) {            // dünn (2 px): ohne Umriss, links Licht, rechts Schatten
      const xx = x + Math.round((d * (y - 10)) / L[i]);
      const end = y === 9 + L[i];
      s.set(xx, y, end ? r[2] : y === 11 ? r[4] : r[3]).set(xx + 1, y, end ? r[0] : r[1]);
    }
  }
  const sx = 11 + Math.round(sw);
  s.line(11, 10, sx, 23, STEEL[3]);                   // Faden zum Stern
  s.part((p) => star5(p, sx, 27, YEL[2], YEL[4]), YEL);
  s.part((p) => {                                     // Querholz
    p.rect(3, 7, 18, 3, WOOD[2]);
    p.rect(3, 7, 18, 1, WOOD[3]);
    p.set(3, 7, WOOD[4]);
  }, WOOD);
  return s;
}

// ------------------------------------------------------------------ Kissenecke (24×9)

function pillow(s, x, y, w, h, ramp, extra) {
  s.part((p) => {
    p.rrect(x, y, w, h, ramp[2], 2);
    p.shadeShape(ramp[2], ramp, { depth: 2, highlight: 1 });
    p.rect(x + 2, y + 1, Math.max(2, w - 7), 1, ramp[4]);
    if (extra) extra(p);
  }, ramp);
}

function kissenecke() {
  const s = new Sprite(48, 18);
  pillow(s, 1, 9, 20, 8, RAMPS.pink, (p) => p.pattern(4, 12, 14, 3, RAMPS.pink[3], { kind: 'dots', step: 3, only: RAMPS.pink[2] }));
  pillow(s, 19, 7, 18, 10, RAMPS.teal, (p) => { p.rect(27, 10, 2, 1, RAMPS.teal[1]); p.rect(27, 11, 2, 1, RAMPS.teal[3]); });
  pillow(s, 9, 1, 14, 8, YEL, (p) => { p.rect(15, 4, 2, 1, YEL[1]); p.rect(15, 5, 2, 1, YEL[3]); });
  s.part((p) => {                                     // Heftchen
    p.rect(39, 9, 8, 8, RAMPS.blue[2]);
    p.rect(39, 9, 8, 1, RAMPS.blue[3]);
    p.rect(40, 11, 6, 1, CREAM[3]).rect(40, 13, 4, 1, CREAM[3]);
    p.rect(39, 15, 8, 2, CREAM[2]).rect(39, 16, 8, 1, CREAM[1]);
  }, RAMPS.blue);
  return s;
}

// ------------------------------------------------------------------ Posen, Hand-Ding, Partikel, Symbol, Sticker

function spyglass() {                                 // Fernrohr an den Händen (5×2 logisch)
  const s = new Sprite(12, 5);
  s.part((p) => {
    p.rect(1, 1, 6, 3, GOLD[2]).rect(7, 2, 4, 2, GOLD[2]);
    p.rect(1, 1, 6, 1, GOLD[3]).rect(7, 2, 4, 1, GOLD[3]);
    p.rect(6, 1, 1, 3, GOLD[1]);
    p.set(1, 1, GOLD[4]);
  }, GOLD);
  return s;
}

function hammer() {                                   // Hammer in der Hand (4×5 logisch)
  const s = new Sprite(10, 12);
  s.part((p) => { p.rect(4, 4, 2, 7, WAL[3]); p.rect(5, 4, 1, 7, WAL[2]); }, WAL);
  s.part((p) => {
    p.rect(1, 1, 8, 3, STEEL[2]);
    p.rect(1, 1, 7, 1, STEEL[3]).set(1, 1, STEEL[4]).rect(8, 1, 1, 3, STEEL[1]);
  }, STEEL);
  return s;
}

function schatzkarte() {                              // 6×5 logisch um (x−2, y−2)
  const s = new Sprite(12, 10);
  s.part((p) => {
    p.rect(1, 1, 10, 8, RAMPS.sand[3]);
    p.rect(1, 1, 2, 8, RAMPS.sand[2]).rect(10, 1, 1, 8, RAMPS.sand[2]);
    p.rect(1, 1, 1, 8, RAMPS.sand[1]);
    p.rect(3, 4, 4, 3, RAMPS.green[2]).set(3, 4, RAMPS.green[3]);
    p.set(5, 3, RAMPS.red[1]).set(7, 3, RAMPS.red[1]);
    p.rect(8, 2, 2, 2, RAMPS.red[2]);
  }, RAMPS.sand);
  return s;
}

function span(light) {
  const s = new Sprite(5, 3);
  s.rect(0, 0, 4, 1, light ? WOOD[4] : WOOD[3]).rect(1, 1, 4, 1, light ? WOOD[3] : WOOD[2]).set(4, 2, WOOD[1]);
  return s;
}
function korn(light) {
  const s = new Sprite(3, 2);
  s.rect(0, 0, 3, 2, light ? GOLD[2] : RAMPS.sand[0]).set(0, 0, light ? GOLD[3] : RAMPS.sand[1]);
  return s;
}
function glanz(ramp) {
  const s = new Sprite(7, 7);
  s.sparkle(3, 3, ramp[3], 3, ramp[2]);
  s.set(3, 3, 'glint');
  return s;
}

function iconOrt() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.ellipse(6.5, 5, 5.5, 4.2, LEAF[2]);
    p.shadeEllipse(6.5, 5, 5.5, 4.2, LEAF);
  }, LEAF);
  s.part((p) => { p.rect(6, 10, 2, 3, WAL[2]); p.set(6, 10, WAL[3]); }, WAL);
  s.part((p) => {
    p.rect(3, 7, 8, 4, PLANK[2]);
    p.rect(3, 7, 8, 1, PLANK[3]);
    p.rect(4, 8, 2, 2, LAMP[2]);
    p.rect(8, 8, 2, 3, WAL[1]);
  }, WOOD);
  s.part((p) => { p.poly([[1.5, 7.5], [7, 3], [12.5, 7.5]], ROOF[2]); p.set(6, 4, ROOF[3]); }, ROOF);
  return s;
}

function stickerBaumhaus() {
  const s = new Sprite(24, 24);
  s.part((p) => {
    p.ellipse(11.5, 9, 10, 7.5, LEAF[2]);
    p.shadeEllipse(11.5, 9, 10, 7.5, LEAF);
  }, LEAF);
  s.part((p) => { p.rect(10, 17, 4, 6, WAL[2]); p.rect(10, 17, 1, 6, WAL[3]); }, WAL);
  s.part((p) => {
    p.rect(6, 9, 12, 8, PLANK[2]);
    p.rect(6, 9, 12, 1, PLANK[3]);
    p.rect(6, 12, 12, 1, PLANK[1]);
    p.rect(9, 11, 4, 4, LAMP[2]).set(9, 11, LAMP[4]);
    p.rect(14, 12, 3, 5, WAL[1]);
  }, WOOD);
  s.part((p) => {
    p.poly([[3, 9.5], [12, 3], [21, 9.5]], ROOF[2]);
    p.rect(4, 9, 16, 1, ROOF[1]);
    p.set(11, 4, ROOF[3]).set(10, 5, ROOF[3]);
  }, ROOF);
  return s;
}
function stickerSchatz() {
  const s = new Sprite(24, 24);
  s.part((p) => {
    p.rect(3, 10, 18, 11, WAL[2]);
    p.rect(3, 10, 18, 1, WAL[3]).rect(3, 19, 18, 2, WAL[1]);
    p.rect(20, 10, 1, 11, WAL[1]);
  }, WAL);
  s.part((p) => { p.rrect(3, 5, 18, 6, WAL[1], 2); p.rect(4, 6, 16, 1, WAL[3]); p.set(5, 5, WAL[4]); }, WAL);
  s.part((p) => {
    p.rect(10, 9, 4, 6, GOLD[2]); p.rect(10, 9, 4, 1, GOLD[3]); p.set(11, 11, GOLD[0]); p.set(11, 12, GOLD[0]);
  }, GOLD);
  s.sparkle(6, 2, LAMP[4], 1, YEL[2]);
  s.sparkle(19, 1, 'glint', 1, LAMP[3]);
  return s;
}
function stickerSterne() {
  const s = new Sprite(24, 24);
  s.part((p) => {
    p.rrect(1, 1, 22, 22, NIGHT[2], 3);
    p.rect(1, 17, 22, 6, NIGHT[3]);
    p.rrect(1, 1, 22, 22, NIGHT[2], 3);
    p.dither(2, 16, 20, 2, NIGHT[3]);
    p.circle(16, 7, 3.5, LAMP[3]);
    p.circle(18, 6, 3, NIGHT[2]);
    p.set(13, 6, LAMP[4]);
    p.sparkle(5, 6, LAMP[4], 1, LAMP[2]);
    p.sparkle(8, 16, LAMP[4], 1, LAMP[2]);
    p.sparkle(18, 18, LAMP[4], 1, LAMP[2]);
  }, NIGHT);
  return s;
}

// ------------------------------------------------------------------ Blatt füllen

const T = (k) => 'baumhaus:' + k;

sheet.add(T('bausatz'), bausatz(0), { pivot: { x: 0, y: 26 } });
for (let n = 0; n < 2; n++) sheet.add(T(`bausatz.bau.${n}`), bausatz(n), { tag: T('bausatz.bau'), duration: 125, pivot: { x: 0, y: 26 } });
for (let n = 0; n < 4; n++) sheet.add(T(`bausatz.geruest.${n}`), geruest(n), { logical: [40, 64] });

sheet.add(T('strickleiter'), leiter(0, 20, 0), { logical: [10, 40] });
[6, 0, -6, 0].forEach((sw, n) => sheet.add(T(`strickleiter.wackeln.${n}`), leiter(sw, 32, 6), { tag: T('strickleiter.wackeln'), duration: 130, pivot: { x: 6, y: 80 } }));

for (const [st, mode] of [['aus', 'aus'], ['aus.nacht', 'nacht'], ['an', 'an']]) {
  for (let f = 0; f < 2; f++) sheet.add(T(`huette.${st}.${f}`), huette(mode, f), { tag: T(`huette.${st}`), duration: 667, pivot: { x: 4, y: 156 } });
}
sheet.add(T('huette.glanz'), huetteGlanz(), { pivot: { x: 4, y: 156 } });

sheet.add(T('luke.offen'), luke(true), { pivot: { x: 2, y: 20 } });
sheet.add(T('luke.zu'), luke(false), { pivot: { x: 2, y: 20 } });

sheet.add(T('baumrutsche'), rutsche(null), { pivot: { x: 0, y: 48 } });
for (let n = 0; n < 4; n++) sheet.add(T(`baumrutsche.rutscht.${n}`), rutsche(2 * n + 1), { pivot: { x: 0, y: 48 } });

sheet.add(T('seilbahn'), seilbahn(0), { pivot: { x: 144, y: 68 } });
for (let n = 0; n < 4; n++) sheet.add(T(`seilbahn.faehrt.${n}`), seilbahn((n + 1) / 4), { pivot: { x: 144, y: 68 } });

sheet.add(T('fernrohr'), fernrohr(false), { pivot: { x: 2, y: 20 } });
sheet.add(T('fernrohr.nacht'), fernrohr(true), { pivot: { x: 2, y: 20 } });
const SICHT = { x: 16, y: 72 };
for (let f = 0; f < 2; f++) sheet.add(T(`fernrohr.offen.vogel.${f}`), sicht(MOTIVE.vogel(f), false), { tag: T('fernrohr.offen.vogel'), duration: 333, pivot: SICHT });
for (const m of ['ballon', 'regenbogen', 'haus', 'berge']) sheet.add(T(`fernrohr.offen.${m}`), sicht(MOTIVE[m], false), { pivot: SICHT });
for (let f = 0; f < 2; f++) sheet.add(T(`fernrohr.offen.nacht.${f}`), sicht(MOTIVE.nacht(f), true), { tag: T('fernrohr.offen.nacht'), duration: 667, pivot: SICHT });

const KISTE = { x: 2, y: 26 };
sheet.add(T('geheimkiste.zu'), kiste('zu', null), { pivot: KISTE });
for (let f = 0; f < 2; f++) sheet.add(T(`geheimkiste.zu.schatz.${f}`), kiste('zu', 1 - f), { tag: T('geheimkiste.zu.schatz'), duration: 667, pivot: KISTE });
sheet.add(T('geheimkiste.offen'), kiste('offen', null), { pivot: KISTE });
for (const k of Object.keys(SCHATZ)) sheet.add(T(`geheimkiste.offen.${k}`), kiste('offen', k), { pivot: KISTE });

FAHNEN.forEach(([name], i) => {
  for (let f = 0; f < 2; f++) sheet.add(T(`fahne.${name}.${f}`), fahne(i, f), { tag: T(`fahne.${name}`), duration: 400, pivot: { x: 0, y: 46 } });
});

sheet.add(T('lichterkette.an'), lichter('an'), { logical: [56, 6] });
sheet.add(T('lichterkette.aus'), lichter('aus'), { logical: [56, 6] });
sheet.add(T('lichterkette.glanz'), lichter('glanz'), { logical: [56, 6] });

sheet.add(T('vogelhaus'), vogelhaus(false), { pivot: { x: 0, y: 40 } });
sheet.add(T('vogelhaus.offen'), vogelhaus(true), { pivot: { x: 0, y: 40 } });

sheet.add(T('windspiel'), windspiel(0), { pivot: { x: 2, y: 32 } });
[3, 0, -3, 0].forEach((sw, n) => sheet.add(T(`windspiel.klingt.${n}`), windspiel(sw), { tag: T('windspiel.klingt'), duration: 110, pivot: { x: 2, y: 32 } }));

sheet.add(T('kissenecke'), kissenecke(), { logical: [24, 9] });

sheet.add('pose.baumhaus:schauen.over', spyglass(), { pivot: { x: 0, y: 4 } });
sheet.add('pose.baumhaus:haemmern.over', hammer(), { pivot: { x: 4, y: 6 } });
sheet.add('item.baumhaus:schatzkarte', schatzkarte(), { pivot: { x: 4, y: 4 } });

for (let n = 0; n < 2; n++) sheet.add(`p.baumhaus:span.${n}`, span(n === 1), { pivot: { x: 0, y: 0 } });
for (let n = 0; n < 2; n++) sheet.add(`p.baumhaus:korn.${n}`, korn(n === 0), { pivot: { x: 0, y: 0 } });
sheet.add('p.baumhaus:glanz', glanz(YEL), { pivot: { x: 3, y: 3 } });
const GLANZ = { feder: CREAM, murmel: RAMPS.blue, muschel: RAMPS.pink, schluessel: GOLD, karte: RAMPS.sand };
for (const [k, r] of Object.entries(GLANZ)) sheet.add(`p.baumhaus:glanz.${k}`, glanz(r), { pivot: { x: 3, y: 3 } });

sheet.add('icon.baumhaus:ort', iconOrt());
sheet.add('sticker.baumhaus:sticker_baumhaus', stickerBaumhaus());
sheet.add('sticker.baumhaus:sticker_schatz', stickerSchatz());
sheet.add('sticker.baumhaus:sticker_sterne', stickerSterne());

sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) console.log(sheet.preview(undefined, { scale: 3, cols: 5, night: true }));
