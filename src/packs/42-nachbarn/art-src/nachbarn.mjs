// HD-Objektblatt des Packs „Das Haus nebenan“ (plan/04 H2 Teil 1, nur Grafik). Alles außer dem Ortsbild
// ('ort.nachbarn' zeichnet ein eigener Generator ort-*.mjs). Start:
//   node src/packs/42-nachbarn/art-src/nachbarn.mjs [--vorschau]   -> art/nachbarn.png + nachbarn.json
//
// Bestand (Quelle -> Frame). Größen logisch, Sprite = 2×; ohne Angabe gilt der Anker unten links.
//   20-dinge.js drawKarton, nachbarn:umzugskarton 14×12, Zustand s.open (Tippen 1,6 -> 0):
//     s.open == 0          -> 'nachbarn:umzugskarton.zu'      28×24
//     s.open > 1,3         -> 'nachbarn:umzugskarton.auf'     32×40, Pivot (2, 40)  Teddy taucht gerade auf (2 px tiefer)
//     0 < s.open <= 1,3    -> 'nachbarn:umzugskarton.offen'   32×40, Pivot (2, 40)  Klappen hoch, Teddy schaut heraus
//     (Überstand: Klappen 1 px links/rechts, Teddy bis 8 px über dem Karton; inhalt/raum/auspacken zeichnet draw nicht)
//   drawPforte, nachbarn:gartenpforte und nachbarn:gartenpforte_heim 12×20, s.open > 0:
//     -> '<typ>.zu' / '<typ>.offen'                             24×40 (beide Typen gleich, der Bau legt sie als Alias ab)
//   drawKaefig, nachbarn:hamsterkaefig 14×10, s.rennt > 0 dreht das Laufrad mit S.time (8 Schritte/s):
//     s.rennt == 0 -> 'nachbarn:hamsterkaefig.ruhig'            28×24, Pivot (0, 24)  Dach 2 px über dem Rechteck
//     s.rennt > 0  -> frameTag 'nachbarn:hamsterkaefig.rennt' (.0–.3, je 125 ms; Speiche 4 Lagen, Hamster wippt)
//   drawWagen, nachbarn:umzugswagen 48×28, s.open > 0 Heckklappe offen, night -> Kabinenfenster nachtblau,
//   s.weg > 0 fährt davon (Versatz x bleibt Code, Kasten wippt mit S.time·6):
//     'nachbarn:umzugswagen.zu' / '.zu.nacht'                   96×56
//     'nachbarn:umzugswagen.offen' / '.offen.nacht'             102×56, Pivot (6, 56)  Tür ragt 3 px nach links
//     s.weg > 0: frameTag 'nachbarn:umzugswagen.faehrt' bzw. '.faehrt.nacht' (.0–.3, je 167 ms; Wippen + Radkappe dreht)
//   drawSchild, nachbarn:schild_familie und nachbarn:schild_leer 16×22, Nicken mit S.time·1,5 (nur ohne s.wiggle):
//     '<typ>'                                                   32×44  ruhig (auch bei s.wiggle > 0)
//     frameTag '<typ>.nicken': .0 Brett 1 px hoch (667 ms), .1 ruhig (2000 ms)   32×46, Pivot (0, 46)
//   drawLaterne, nachbarn:laterne 8×26, s.on: '.an' / '.aus'     16×52 (Lichtschein bei Nacht bleibt Code in 10-ort.js)
//   Partikel nachbarn:span (Packpapier 2×1, Farbe nach p.seed > 0,5): 'p.nachbarn:span.0' / '.1'   4×2
//   Symbole (ICONS 7×7): 'icon.nachbarn:zaun', 'icon.nachbarn:haus'                               14×14
//   Ortssymbol (locations[0].icon in 10-ort.js, Haus mit blauem Dach): 'ui.ort.nachbarn'            14×14
//   Bildtafel (00-pack.js tafelBild, Kachel 48×44): 'ui.nachbarn:wahl_familie', 'ui.nachbarn:wahl_leer'  96×88
// Ohne eigene Frames: Posen nachbarn:auspacken/plaudern/winken (nur arms/face, kein draw/overlay); keine items,
// charLayers, species, looks, faces. Laternenschein (render-Hook, globalAlpha) bleibt Code.
//
// Hinweis: SheetBuilder prüft Frame-Namen ohne ':' (NAME_RE), plan/04 §2.3 verlangt aber '<packId>:<typ>'.
// Die kleine Unterklasse Blatt reicht den Namen deshalb an der Prüfung vorbei durch (JSON enthält die echten Namen).
import { Sprite, RAMPS, PAL, hd } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const T = (n) => 'nachbarn:' + n;

// ---------------------------------------------------------------- Rampen (nur PAL/RAMPS-Töne)
// [Umriss, Schatten, Grund, Licht, Glanz]
const PAPPE = [PAL.birch0, PAL.wood2, PAL.wood3, PAL.wood4, PAL.sand3];     // Umzugskarton (heute #d9a86a)
const KLEBE = RAMPS.sand;                                                    // Klebeband (#f3d9a0)
const TEDDY = [PAL.walnut0, PAL.walnut2, PAL.walnut3, PAL.walnut4, PAL.birch3];
const HOLZ = RAMPS.wood;
const PFOSTEN = [PAL.wood0, PAL.walnut1, PAL.wood1, PAL.wood2, PAL.wood3];   // C.woodDark als Grund
const LATTE = RAMPS.cream;                                                   // weiße Latten (C.white = cream3)
const STAHL = RAMPS.steel;
const HAMSTER = [PAL.orange0, PAL.orange2, PAL.orange3, PAL.orange4, PAL.cream3];
const BLAU = RAMPS.blue;
const ROT = RAMPS.red;
const GLAS = RAMPS.glass;
const NACHTGLAS = [PAL.night0, PAL.night1, PAL.glassNight, PAL.night3, PAL.night4];
const REIFEN = RAMPS.charcoal;
const WEISS = RAMPS.cream;
const GRAS = RAMPS.grass;
const LAMPE = RAMPS.lamp;

/** SheetBuilder, der '<pack>:<typ>'-Namen zulässt (plan/04 §2.3). */
class Blatt extends SheetBuilder {
  add(name, sprite, opts) {
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '_-_'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}

// ---------------------------------------------------------------- Umzugskarton

/** Herzchen-Aufkleber (5×4) mit cremefarbenem Etikett. */
function aufkleber(p, x, y) {
  p.rect(x, y, 7, 6, 'cream2').rect(x + 6, y, 1, 6, 'cream1').rect(x, y + 5, 7, 1, 'cream1');
  p.rect(x + 1, y + 1, 2, 1, 'red2').rect(x + 4, y + 1, 2, 1, 'red2');
  p.rect(x + 1, y + 2, 5, 1, 'red2').rect(x + 2, y + 3, 3, 1, 'red2').set(x + 3, y + 4, 'red1');
  p.set(x + 1, y + 1, 'red3');
}

/** Pfeil „hier oben“ als Aufdruck (ohne Schrift): breite Spitze, kurzer Schaft. */
function pfeil(p, x, y) {
  p.set(x + 3, y, 'wood1').rect(x + 2, y + 1, 3, 1, 'wood1').rect(x + 1, y + 2, 5, 1, 'wood1').rect(x, y + 3, 7, 1, 'wood1');
  p.rect(x + 2, y + 4, 3, 3, 'wood1');
}

function kartonZu() {
  const s = hd(14, 12);                       // 28×24, Karton ab Zeile 4 (logisch y+2)
  s.part((p) => {
    p.rect(1, 5, 26, 18, PAPPE[2]);
    p.rect(1, 5, 26, 4, PAPPE[3]).rect(1, 5, 26, 1, PAPPE[4]);   // Deckel im Licht
    p.rect(1, 9, 26, 1, PAPPE[1]);                               // Kante unter dem Deckel
    p.rect(1, 10, 1, 12, PAPPE[3]);                              // Licht links
    p.rect(26, 6, 1, 17, PAPPE[1]).rect(1, 22, 26, 1, PAPPE[1]); // Schatten rechts/unten
    // Klebeband über Deckel und Vorderseite
    p.rect(12, 5, 4, 18, KLEBE[2]).rect(12, 10, 1, 12, KLEBE[3]).rect(15, 10, 1, 13, KLEBE[1]);
    p.rect(12, 5, 4, 4, KLEBE[3]).rect(15, 5, 1, 4, KLEBE[2]).rect(12, 9, 4, 1, KLEBE[1]);
    pfeil(p, 3, 12);
    aufkleber(p, 18, 12);
  }, PAPPE);
  return s;
}

/** Teddy (Kopf, Ohren, Schnauze) mit Kopfmitte (cx, cy); pfoten = hält sich am Rand fest. */
function teddy(s, cx, cy) {
  s.part((p) => {
    for (const ex of [cx - 5, cx + 5]) p.circle(ex, cy - 5, 2.5, TEDDY[2]);
    p.ellipse(cx, cy, 6.5, 6, TEDDY[2]);
    p.shadeShape(TEDDY[2], TEDDY, { depth: 1, highlight: 1 });
    for (const ex of [cx - 5, cx + 5]) p.rect(ex - 0.5, cy - 6, 2, 2, TEDDY[4]);   // Ohr innen
    p.ellipse(cx, cy + 3, 3, 2, TEDDY[4]);                                         // Schnauze
    p.rect(cx - 0.5, cy + 1, 2, 2, 'walnut0');                                     // Nase
    p.set(cx - 1.5, cy + 4, 'walnut1').rect(cx - 0.5, cy + 5, 2, 1, 'walnut1').set(cx + 2.5, cy + 4, 'walnut1');
    p.eye(cx - 3.5, cy - 2, { w: 2, h: 2 }).eye(cx + 2.5, cy - 2, { w: 2, h: 2 });
    p.rect(cx - 5.5, cy + 2, 2, 1, 'cheek').rect(cx + 4.5, cy + 2, 2, 1, 'cheek');
  }, TEDDY);
}

function kartonOffen(tief) {
  const s = new Sprite(32, 40);               // logisch (−1, −8) bis (15, 12)
  const ox = 2, oy = 16;
  // Seitenklappen, nach außen gekippt (Innenseite im Schatten)
  s.part((p) => {
    p.poly([[ox + 1, oy + 7], [ox + 5, oy + 7], [ox + 2, oy - 1], [ox - 1, oy - 1]], PAPPE[1]);
    p.poly([[ox + 22, oy + 7], [ox + 26, oy + 7], [ox + 28, oy - 1], [ox + 25, oy - 1]], PAPPE[1]);
    p.line(ox - 1, oy - 1, ox + 1, oy + 6, PAPPE[3]).line(ox + 25, oy - 1, ox + 23, oy + 6, PAPPE[3]);
  }, PAPPE);
  // Innenraum (hinterer Rand hell, innen dunkel)
  s.part((p) => {
    p.rect(ox + 1, oy + 5, 26, 4, 'wood1').rect(ox + 1, oy + 5, 26, 1, PAPPE[3]);
  }, PAPPE);
  // Teddy steckt im Karton
  const cy = tief ? oy + 3 : oy - 1;
  teddy(s, ox + 13.5, cy);
  // Vorderseite
  s.part((p) => {
    p.rect(ox + 1, oy + 9, 26, 14, PAPPE[2]);
    p.rect(ox + 1, oy + 9, 26, 1, PAPPE[4]).rect(ox + 1, oy + 10, 1, 12, PAPPE[3]);
    p.rect(ox + 26, oy + 10, 1, 13, PAPPE[1]).rect(ox + 1, oy + 22, 26, 1, PAPPE[1]);
    // abgerissenes Klebeband
    p.rect(ox + 12, oy + 9, 4, 3, KLEBE[2]).rect(ox + 12, oy + 12, 1, 1, KLEBE[2]).rect(ox + 14, oy + 12, 2, 1, KLEBE[2]);
    p.rect(ox + 15, oy + 9, 1, 4, KLEBE[1]).rect(ox + 12, oy + 9, 4, 1, KLEBE[3]);
    pfeil(p, ox + 3, oy + 13);
    aufkleber(p, ox + 18, oy + 13);
  }, PAPPE);
  if (!tief) {
    // Pfoten auf dem Rand
    s.part((p) => {
      for (const px of [ox + 8.5, ox + 18.5]) {
        p.ellipse(px, oy + 9, 2, 1.5, TEDDY[2]);
        p.rect(px - 1.5, oy + 8, 2, 1, TEDDY[3]);
      }
    }, TEDDY);
  }
  return s;
}

// ---------------------------------------------------------------- Gartenpforte

function pfosten(s, x) {
  s.part((p) => {
    p.rect(x, 4, 2, 36, PFOSTEN[2]).rect(x, 4, 1, 36, PFOSTEN[3]);
    p.rect(x - 1, 1, 4, 3, PFOSTEN[3]).rect(x - 1, 3, 4, 1, PFOSTEN[2]).rect(x, 1, 2, 1, PFOSTEN[4]); // Kappe
  }, PFOSTEN);
}

/** Eine Latte mit Spitze: Innenbreite 3, oben ab top. */
function latte(p, x, top, bot) {
  p.set(x + 1, top, LATTE[3]);
  p.rect(x, top + 1, 3, bot - top, LATTE[3]);
  p.rect(x + 2, top + 2, 1, bot - top - 1, LATTE[2]);
}

function pforte(offen) {
  const s = hd(12, 20);                       // 24×40
  pfosten(s, 1);
  pfosten(s, 20);
  if (offen) {
    // aufgeschwungen: schmale Kante am rechten Pfosten
    s.part((p) => {
      p.set(16, 9, LATTE[3]);
      p.rect(15, 10, 3, 27, LATTE[3]).rect(15, 10, 1, 27, LATTE[2]).rect(17, 11, 1, 26, LATTE[1]);
      p.rect(15, 18, 3, 2, LATTE[1]).rect(15, 30, 3, 2, LATTE[1]);
    }, LATTE);
    return s;
  }
  s.part((p) => {
    latte(p, 4, 11, 37);
    latte(p, 8, 9, 37);
    latte(p, 12, 9, 37);
    latte(p, 16, 11, 37);
  }, LATTE);
  // Querriegel vorn
  s.part((p) => {
    for (const ry of [18, 30]) p.rect(4, ry, 15, 2, LATTE[2]).rect(4, ry, 15, 1, LATTE[3]);
  }, LATTE);
  // Riegel (gelb)
  s.part((p) => { p.rect(15, 24, 4, 2, 'gold2').set(15, 24, 'gold3'); }, RAMPS.gold);
  return s;
}

// ---------------------------------------------------------------- Hamsterkäfig

/** Hamster sitzend, Kopf rechts; (x, y) = Mitte des Körpers. */
function hamsterSitzt(s, x, y) {
  s.part((p) => {
    p.ellipse(x, y, 4.5, 3, HAMSTER[2]);
    p.ellipse(x + 3.5, y - 1, 3, 2.5, HAMSTER[2]);
    p.shadeShape(HAMSTER[2], HAMSTER, { depth: 1, highlight: 1 });
    p.rect(x - 3, y + 1, 6, 2, HAMSTER[3]).rect(x + 2, y + 1, 3, 1, HAMSTER[4]);   // Bauch
    p.circle(x + 2, y - 3.5, 1, HAMSTER[1]).set(x + 2, y - 3.5, 'pink3');          // Ohr
    p.eye(x + 4, y - 2, { w: 1, h: 2 });
    p.set(x + 6.5, y - 0.5, 'pink1').set(x + 5, y + 0.5, 'cheek');
  }, HAMSTER);
}

/** Hamster rennt im Rad (klein, Füße auf dem Ring); Beine je Bild anders. */
function hamsterRennt(s, x, y, n) {
  s.part((p) => {
    p.ellipse(x, y, 3, 2, HAMSTER[2]);
    p.ellipse(x + 2.5, y - 0.5, 2, 1.5, HAMSTER[2]);
    p.shadeShape(HAMSTER[2], HAMSTER, { depth: 1, highlight: 1 });
    p.rect(x - 2, y + 1, 4, 1, HAMSTER[3]);
    if (n % 2) p.set(x - 3, y + 2, HAMSTER[1]).set(x + 2, y + 2, HAMSTER[1]);
    else p.set(x - 1, y + 2, HAMSTER[1]).set(x + 1, y + 2, HAMSTER[1]);
    p.set(x + 1, y - 2, HAMSTER[1]);
    p.eye(x + 3, y - 1.5, { w: 1, h: 2 });
    p.set(x + 4.5, y - 0.5, 'pink1');
  }, HAMSTER);
}

function kaefig(rennt, n = 0) {
  const s = new Sprite(28, 24);               // logisch (0, −2) bis (14, 10)
  // Gitter hinten (dünne Stäbe, Eckpfosten dunkler)
  for (let x = 4; x <= 24; x += 4) s.rect(x, 6, 1, 13, STAHL[2]);
  s.rect(1, 6, 1, 13, STAHL[1]).rect(26, 6, 1, 13, STAHL[1]);
  // Schale mit Streu
  s.part((p) => {
    p.rrect(1, 19, 26, 4, BLAU[2], 1);
    p.rect(1, 19, 26, 1, BLAU[3]).rect(2, 22, 24, 1, BLAU[1]).set(3, 19, BLAU[4]);
  }, BLAU);
  s.part((p) => {
    p.rect(2, 16, 24, 3, KLEBE[2]).rect(2, 16, 24, 1, KLEBE[3]);
    for (const [fx, fy] of [[5, 17], [11, 18], [16, 17], [23, 18]]) p.set(fx, fy, KLEBE[1]);
  }, null);
  // Laufrad rechts: Ständer, Ring, Speichen (Drehung in 45°-Schritten)
  const cx = 19.5, cy = 11.5;
  s.part((p) => { p.rect(19, 12, 2, 6, STAHL[1]).rect(17, 17, 6, 1, STAHL[1]); }, null);
  s.part((p) => {
    p.circle(cx, cy, 6, STAHL[2]);
    p.circle(cx, cy, 4.5, null);
    for (let y = 0; y < 24; y++) for (let x = 12; x < 28; x++) {
      if (p.get(x, y) !== STAHL[2]) continue;
      if (x + y > cx + cy + 3) p.set(x, y, STAHL[1]);
      else if (x + y < cx + cy - 4) p.set(x, y, STAHL[3]);
    }
    const a = (rennt ? n : 0) * Math.PI / 4;
    const dx = Math.cos(a) * 4, dy = Math.sin(a) * 4;
    p.line(Math.round(cx - 0.5 - dx), Math.round(cy - 0.5 - dy), Math.round(cx - 0.5 + dx), Math.round(cy - 0.5 + dy), STAHL[1]);
    p.rect(19, 11, 2, 2, STAHL[3]).set(19, 11, STAHL[4]);
    // blaue Klammer am Ring zeigt das Drehen (im Uhrzeigersinn, 45° je Bild)
    const m = (rennt ? n : 0) * Math.PI / 4 - Math.PI / 2;
    p.set(Math.round(cx - 0.5 + Math.cos(m) * 5), Math.round(cy - 0.5 + Math.sin(m) * 5), BLAU[2]);
    p.set(Math.round(cx - 0.5 + Math.cos(m) * 5.5 + 0.5), Math.round(cy - 0.5 + Math.sin(m) * 5.5 + 0.5), BLAU[3]);
  }, STAHL);
  if (rennt) hamsterRennt(s, 18.5, 13 - (n % 2), n);
  else hamsterSitzt(s, 8.5, 13.5);
  // Dach mit Griff
  s.part((p) => {
    p.rect(1, 5, 26, 2, STAHL[2]).rect(4, 3, 20, 2, STAHL[2]);
    p.rect(1, 5, 26, 1, STAHL[3]).rect(4, 3, 20, 1, STAHL[3]).set(5, 3, STAHL[4]);
    p.rect(1, 6, 26, 1, STAHL[1]);
    p.rect(13, 1, 2, 2, STAHL[1]).set(12, 2, STAHL[1]).set(15, 2, STAHL[1]);
  }, STAHL);
  return s;
}

// ---------------------------------------------------------------- Umzugswagen

/** Kleiner Pappkarton (Wagen, Bildtafel): Deckelband, Klebeband senkrecht. */
function miniKarton(s, x, y, w, h) {
  s.part((p) => {
    p.rect(x, y, w, h, PAPPE[2]);
    p.rect(x, y, w, 2, PAPPE[3]).rect(x, y, w, 1, PAPPE[4]).rect(x, y + 2, w, 1, PAPPE[1]);
    p.rect(x + w - 1, y + 1, 1, h - 1, PAPPE[1]).rect(x, y + h - 1, w, 1, PAPPE[1]);
    const tx = x + Math.floor(w / 2) - 1;
    p.rect(tx, y, 2, h, KLEBE[2]).rect(tx + 1, y + 1, 1, h - 1, KLEBE[1]).rect(tx, y, 2, 2, KLEBE[3]);
  }, PAPPE);
}

/** Karton schräg von oben (Bildtafel): Deckel hell, Seite dunkel, Klebeband über Deckel und Front. */
function kiste3d(s, x, y, w, h) {
  const d = 4, fw = w - d;
  s.part((p) => {
    p.rect(x, y + d, fw, h - d, PAPPE[2]);
    p.poly([[x, y + d], [x + d, y], [x + w, y], [x + fw, y + d]], PAPPE[3]);
    p.poly([[x + fw, y + d], [x + w, y], [x + w, y + h - d], [x + fw, y + h]], PAPPE[1]);
    p.rect(x, y + d, fw, 1, PAPPE[4]).rect(x, y + h - 1, fw, 1, PAPPE[1]);
    const tx = x + Math.floor(fw / 2) - 1;
    p.rect(tx, y + d, 3, 5, KLEBE[2]).rect(tx + 2, y + d, 1, 5, KLEBE[1]);
    p.poly([[tx, y + d], [tx + d, y], [tx + d + 3, y], [tx + 3, y + d]], KLEBE[3]);
    p.rect(x + 2, y + h - 5, 3, 2, 'wood1');
  }, PAPPE);
}

function rad(s, cx, cy, n) {
  s.part((p) => {
    p.shadeEllipse(cx, cy, 6.5, 6.5, REIFEN);
    p.rrect(cx - 3.5, cy - 3.5, 7, 7, STAHL[2], 2);
    p.rect(cx - 2.5, cy - 3.5, 3, 1, STAHL[3]).set(cx - 3.5, cy - 1.5, STAHL[3]);
    p.rect(cx - 0.5, cy - 0.5, 2, 2, STAHL[1]);
    // Schraube dreht im Uhrzeigersinn (oben, rechts, unten, links)
    const b = [[0, -2], [2, 0], [0, 2], [-2, 0]][n % 4];
    p.set(cx + 0.5 + b[0], cy + 0.5 + b[1], STAHL[0]);
  }, REIFEN);
}

function wagen({ offen = false, nacht = false, bob = 0, n = 0 } = {}) {
  const ox = offen ? 6 : 0;
  const s = new Sprite(96 + ox, 56);
  const by = bob * 2;
  // Fahrgestell
  s.part((p) => { p.rect(ox + 4, by + 40, 86, 3, REIFEN[2]).rect(ox + 4, by + 40, 86, 1, REIFEN[3]); }, REIFEN);
  // Kasten
  s.part((p) => {
    p.rect(ox + 1, by + 1, 62, 40, WEISS[2]);
    p.rect(ox + 1, by + 1, 62, 1, WEISS[3]).rect(ox + 1, by + 1, 1, 39, WEISS[3]);
    p.rect(ox + 1, by + 38, 62, 3, WEISS[1]).rect(ox + 1, by + 38, 62, 1, WEISS[2]);
    for (const sx of [ox + 24, ox + 40]) p.rect(sx, by + 3, 1, 14, WEISS[1]).rect(sx, by + 25, 1, 12, WEISS[1]);
    p.rect(ox + 1, by + 18, 62, 6, BLAU[2]).rect(ox + 1, by + 18, 62, 1, BLAU[3]).rect(ox + 1, by + 23, 62, 1, BLAU[1]);
    // Bild: Häuschen mit Herz (kein Text, kein Logo)
    p.poly([[ox + 15, by + 3], [ox + 22, by + 9], [ox + 8, by + 9]], ROT[2]);
    p.rect(ox + 9, by + 8, 13, 1, ROT[1]).set(ox + 14, by + 4, ROT[3]).set(ox + 13, by + 5, ROT[3]);
    p.rect(ox + 10, by + 9, 11, 7, WEISS[3]).rect(ox + 10, by + 15, 11, 1, WEISS[1]).rect(ox + 20, by + 9, 1, 7, WEISS[1]);
    p.rect(ox + 12, by + 10, 2, 1, 'pink2').rect(ox + 15, by + 10, 2, 1, 'pink2');
    p.rect(ox + 12, by + 11, 5, 1, 'pink2').rect(ox + 13, by + 12, 3, 1, 'pink2').set(ox + 14, by + 13, 'pink1');
    p.set(ox + 12, by + 10, 'pink3');
  }, WEISS);
  if (offen) {
    // Heck offen: Innenraum mit zwei Kartons, Tür nach links aufgeschwungen
    s.rect(ox + 1, by + 1, 21, 38, 'birch3').rect(ox + 1, by + 1, 21, 3, 'birch2').rect(ox + 1, by + 1, 3, 38, 'birch2');
    s.rect(ox + 1, by + 36, 21, 3, 'birch2').rect(ox + 22, by + 1, 1, 38, WEISS[1]);
    miniKarton(s, ox + 5, by + 25, 13, 11);
    miniKarton(s, ox + 7, by + 14, 10, 10);
    s.part((p) => {
      p.rect(1, by + 2, 4, 36, WEISS[1]).rect(1, by + 2, 1, 36, WEISS[2]);
      p.rect(3, by + 16, 1, 8, STAHL[1]);
    }, WEISS);
  }
  // Kabine
  s.part((p) => {
    p.poly([[ox + 63, by + 13], [ox + 87, by + 13], [ox + 93, by + 19], [ox + 93, by + 41], [ox + 63, by + 41]], ROT[2]);
    p.shadeShape(ROT[2], ROT, { depth: 1, highlight: 1 });
    p.rect(ox + 64, by + 14, 22, 1, ROT[3]);
    p.rect(ox + 64, by + 38, 29, 3, ROT[1]).rect(ox + 64, by + 38, 29, 1, ROT[2]);
    p.rect(ox + 71, by + 17, 1, 20, ROT[1]).rect(ox + 72, by + 17, 1, 20, ROT[3]);    // Tür
    p.rect(ox + 74, by + 30, 3, 1, STAHL[3]).rect(ox + 74, by + 31, 3, 1, STAHL[1]);  // Griff
  }, ROT);
  // Fenster
  const G = nacht ? NACHTGLAS : GLAS;
  s.part((p) => {
    p.poly([[ox + 75, by + 17], [ox + 86, by + 17], [ox + 90, by + 21], [ox + 90, by + 27], [ox + 75, by + 27]], G[2]);
    p.rect(ox + 75, by + 26, 16, 1, G[1]).rect(ox + 89, by + 21, 1, 6, G[1]);
    p.line(ox + 77, by + 22, ox + 81, by + 18, G[3]).line(ox + 78, by + 23, ox + 82, by + 19, G[3]);
    p.set(ox + 76, by + 18, nacht ? G[4] : 'glint');
  }, ROT);
  // Scheinwerfer und Stoßstange
  s.part((p) => { p.rect(ox + 92, by + 31, 3, 5, 'yellow2').set(ox + 92, by + 31, 'yellow4').rect(ox + 94, by + 32, 1, 4, 'yellow1'); }, RAMPS.yellow);
  s.part((p) => { p.rect(ox + 86, by + 39, 9, 2, STAHL[2]).rect(ox + 86, by + 39, 9, 1, STAHL[3]); }, STAHL);
  // Räder (wippen nicht)
  rad(s, ox + 19.5, 47.5, n);
  rad(s, ox + 75.5, 47.5, n);
  return s;
}

// ---------------------------------------------------------------- Bildschilder

/** Kleine Figur im Bild: Kopf 5×5 mit Haaren, Augen, Körper 5×3. */
function bildFigur(p, x, y, haut, haar, hemd) {
  p.rect(x, y, 5, 5, haut).rect(x, y, 5, 1, haar).set(x, y + 1, haar).set(x + 4, y + 1, haar);
  p.set(x + 1, y + 2, 'eye').set(x + 3, y + 2, 'eye').set(x + 2, y + 4, 'mouth');
  p.rect(x, y + 5, 5, 3, hemd);
}

function schild(leer, H, hoch) {
  const s = new Sprite(32, H);
  const bt = H - 44 + (hoch ? -2 : 0);        // Brett-Oberkante
  // Pfosten
  s.part((p) => { p.rect(15, bt + 26, 2, H - bt - 26, PFOSTEN[2]).rect(15, bt + 26, 1, H - bt - 26, PFOSTEN[3]); }, PFOSTEN);
  // Brett mit Holzrahmen und Papier
  s.part((p) => {
    p.rect(1, bt + 1, 30, 24, HOLZ[2]);
    p.rect(1, bt + 1, 30, 1, HOLZ[3]).rect(1, bt + 1, 1, 24, HOLZ[3]).set(2, bt + 1, HOLZ[4]);
    p.rect(30, bt + 2, 1, 23, HOLZ[1]).rect(1, bt + 24, 30, 1, HOLZ[1]);
    p.rect(3, bt + 3, 26, 20, WEISS[3]).rect(3, bt + 3, 26, 1, 'lightWarm').rect(3, bt + 4, 1, 19, WEISS[2]);
  }, HOLZ);
  // Bild: Wiese, Haus mit blauem Dach, Familie bzw. Kartons
  s.part((p) => {
    p.rect(4, bt + 20, 24, 2, GRAS[2]).rect(4, bt + 20, 24, 1, GRAS[3]);
  }, null);
  s.part((p) => {
    p.rect(8, bt + 12, 16, 9, leer ? WEISS[2] : HOLZ[2]);
    for (let yy = bt + 14; yy < bt + 21; yy += 3) p.rect(8, yy, 16, 1, leer ? WEISS[1] : HOLZ[1]);
  }, leer ? WEISS : HOLZ);
  s.part((p) => {
    for (let i = 0; i < 5; i++) p.rect(14 - 2 * i, bt + 6 + i, 4 + 4 * i, 1, i === 4 ? BLAU[1] : BLAU[2]);
    p.set(15, bt + 6, BLAU[3]).set(12, bt + 8, BLAU[3]).set(10, bt + 9, BLAU[3]);
  }, BLAU);
  s.part((p) => {
    if (leer) {
      p.rect(10, bt + 15, 6, 5, PAPPE[2]).rect(10, bt + 15, 6, 1, PAPPE[3]).rect(12, bt + 15, 2, 5, KLEBE[2]);
      p.rect(17, bt + 17, 5, 3, PAPPE[2]).rect(17, bt + 17, 5, 1, PAPPE[3]).rect(19, bt + 17, 1, 3, KLEBE[2]);
    } else {
      bildFigur(p, 10, bt + 12, 'skin2', 'hairBrown2', 'red2');
      bildFigur(p, 17, bt + 12, 'skinDeep2', 'hairBlack2', 'blue2');
    }
  }, leer ? PAPPE : null);
  return s;
}

// ---------------------------------------------------------------- Laterne

function laterne(an) {
  const s = hd(8, 26);                        // 16×52
  // Pfosten, Zierring, Fuß
  s.part((p) => {
    p.rect(7, 16, 2, 31, STAHL[1]).rect(7, 16, 1, 31, STAHL[2]);
    p.rect(6, 38, 4, 2, STAHL[2]).rect(6, 38, 4, 1, STAHL[3]);
    p.rect(5, 45, 6, 3, STAHL[1]).rect(5, 45, 6, 1, STAHL[2]);
    p.rect(3, 48, 10, 3, STAHL[1]).rect(3, 48, 10, 1, STAHL[2]).set(4, 48, STAHL[3]);
  }, STAHL);
  // Leuchtenkopf: Dach, Glaskasten, Boden
  s.part((p) => {
    p.rect(6, 1, 4, 1, STAHL[1]).rect(4, 2, 8, 1, STAHL[1]).rect(2, 3, 12, 2, STAHL[1]);
    p.rect(6, 1, 2, 1, STAHL[2]).rect(4, 2, 3, 1, STAHL[2]).rect(2, 3, 5, 1, STAHL[2]).set(3, 3, STAHL[3]);
    p.rect(3, 5, 10, 9, STAHL[1]);
    p.rect(4, 14, 8, 2, STAHL[1]).rect(4, 14, 8, 1, STAHL[2]);
    const L = an ? LAMPE : GLAS;
    p.rect(4, 6, 8, 7, L[2]);
    if (an) {
      p.rect(5, 7, 6, 5, L[3]).rect(7, 8, 2, 3, L[4]).rect(4, 12, 8, 1, L[1]);
      p.set(5, 7, 'glint');
    } else {
      p.rect(4, 12, 8, 1, L[1]).rect(11, 6, 1, 7, L[1]);
      p.line(5, 9, 7, 7, L[4]).set(5, 8, L[3]);
      p.rect(7, 9, 2, 3, STAHL[3]).set(7, 9, STAHL[4]);
    }
    p.rect(7, 6, 2, 1, STAHL[1]);             // Halter oben
  }, STAHL);
  return s;
}

// ---------------------------------------------------------------- Partikel, Symbole

function span(n) {
  const s = new Sprite(4, 2);
  if (n === 0) s.rect(0, 0, 4, 2, 'birch3').set(0, 0, 'birch4').rect(2, 1, 2, 1, 'birch2');
  else s.rect(0, 0, 4, 2, 'sand3').set(0, 0, 'cream3').rect(2, 1, 2, 1, 'sand2');
  return s;
}

function iconZaun() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    for (const x of [2, 9]) p.rect(x, 2, 3, 11, HOLZ[2]).set(x + 1, 1, HOLZ[2]);
    p.rect(1, 5, 12, 2, HOLZ[2]).rect(1, 9, 12, 2, HOLZ[2]);
    p.shadeShape(HOLZ[2], HOLZ, { depth: 1, highlight: 1 });
  }, HOLZ);
  return s;
}

function iconHaus() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(3, 7, 8, 6, HOLZ[3]).rect(3, 7, 8, 1, HOLZ[2]).rect(10, 8, 1, 5, HOLZ[2]);
    p.rect(6, 9, 2, 4, BLAU[1]).rect(6, 9, 2, 1, BLAU[2]);
  }, HOLZ);
  s.part((p) => {
    for (let i = 0; i < 6; i++) p.rect(6 - i, 1 + i, 2 + 2 * i, 1, BLAU[2]);
    p.set(6, 1, BLAU[3]).set(5, 2, BLAU[3]).set(4, 3, BLAU[3]).rect(1, 6, 12, 1, BLAU[1]);
  }, BLAU);
  return s;
}

// ---------------------------------------------------------------- Bildtafel (Kachel 48×44 -> 96×88)

function tafelGesicht(p, x, y, haut, haar) {
  const H = RAMPS[haut], HR = RAMPS[haar];
  p.rrect(x, y, 10, 10, H[2], 3);
  p.rect(x + 1, y + 1, 3, 1, H[3]);
  p.rect(x + 1, y, 8, 3, HR[2]).rect(x, y + 1, 2, 4, HR[2]).rect(x + 8, y + 1, 2, 4, HR[2]).rect(x + 2, y, 4, 1, HR[3]);
  p.eye(x + 2, y + 4, { w: 2, h: 2 }).eye(x + 6, y + 4, { w: 2, h: 2 });
  p.set(x + 1, y + 7, haut === 'skinDeep' ? 'cheekDeep' : 'cheek').set(x + 8, y + 7, haut === 'skinDeep' ? 'cheekDeep' : 'cheek');
  p.set(x + 3, y + 7, 'mouth').rect(x + 4, y + 8, 2, 1, 'mouth').set(x + 6, y + 7, 'mouth');
}

function tafel(leer) {
  const s = new Sprite(96, 88);
  // Wiese
  s.part((p) => {
    p.rect(5, 73, 86, 10, GRAS[2]).rect(5, 73, 86, 2, GRAS[3]).rect(5, 81, 86, 2, GRAS[1]);
    for (let x = 8; x < 90; x += 9) p.set(x, 72, GRAS[2]).set(x + 3, 72, GRAS[3]);
  }, GRAS);
  // Hauswand
  const W = leer ? WEISS : HOLZ;
  s.part((p) => {
    p.rect(19, 30, 58, 43, W[2]);
    for (let y = 33; y < 72; y += 4) p.rect(19, y, 58, 1, W[leer ? 2 : 1]);
    if (leer) for (let y = 34; y < 72; y += 8) p.rect(19, y, 58, 1, W[1]);
    p.rect(19, 30, 1, 43, W[3]).rect(76, 30, 1, 43, W[1]);
    p.rect(19, 52, 58, 2, leer ? WEISS[1] : HOLZ[1]).rect(19, 54, 58, 1, leer ? WEISS[2] : HOLZ[3]);
  }, W);
  // Dach (Schindelbänder)
  s.part((p) => {
    for (let r = 12; r <= 29; r++) {
      const half = Math.min(34, 2 + (r - 12) * 2);
      const band = Math.floor((r - 12) / 2) % 3 === 0;
      p.rect(48 - half, r, half * 2, 1, band ? BLAU[1] : BLAU[2]);
      p.set(48 - half, r, BLAU[3]);
    }
    p.rect(46, 12, 2, 1, BLAU[4]).rect(14, 29, 68, 1, BLAU[1]);
  }, BLAU);
  if (leer) {
    kiste3d(s, 24, 56, 18, 16);
    kiste3d(s, 54, 56, 18, 16);
    kiste3d(s, 38, 36, 18, 16);
    return s;
  }
  // Fenster oben
  for (const wx of [28, 56]) {
    s.part((p) => {
      p.rect(wx, 36, 12, 10, GLAS[2]).rect(wx, 36, 12, 1, GLAS[3]).set(wx + 1, 37, 'glint');
      p.line(wx + 2, 43, wx + 6, 39, GLAS[3]);
      p.rect(wx + 5, 36, 2, 10, WEISS[3]).rect(wx, 40, 12, 2, WEISS[3]);
      p.rect(wx, 45, 12, 1, GLAS[1]);
    }, HOLZ);
  }
  // Familie: zwei Große, ein Kind, mit Hemden
  const leute = [[26, 56, 'skin', 'hairBrown', ROT], [42, 56, 'skinDeep', 'hairBlack', BLAU], [58, 60, 'skinTan', 'hairBrown', RAMPS.yellow]];
  for (const [x, y, haut, haar, hemd] of leute) {
    s.part((p) => {
      p.rrect(x - 1, y + 10, 12, 73 - y - 10, hemd[2], 2);
      p.rect(x, y + 11, 10, 1, hemd[3]).rect(x + 4, y + 10, 2, 2, RAMPS[haut][1]);
    }, hemd);
    s.part((p) => tafelGesicht(p, x, y, haut, haar), RAMPS[haut]);
  }
  // Hamster unten rechts
  hamsterSitzt(s, 73.5, 69.5);
  return s;
}

// ---------------------------------------------------------------- Blatt

const blatt = new Blatt('nachbarn');
const PIV_K = { x: 2, y: 40 }, PIV_H = { x: 0, y: 24 }, PIV_W = { x: 6, y: 56 }, PIV_S = { x: 0, y: 46 };

blatt.add(T('umzugskarton.zu'), kartonZu(), { logical: [14, 12] });
blatt.add(T('umzugskarton.auf'), kartonOffen(true), { pivot: PIV_K });
blatt.add(T('umzugskarton.offen'), kartonOffen(false), { pivot: PIV_K });

for (const typ of ['gartenpforte', 'gartenpforte_heim']) {
  blatt.add(T(typ + '.zu'), pforte(false), { logical: [12, 20] });
  blatt.add(T(typ + '.offen'), pforte(true), { logical: [12, 20] });
}

blatt.add(T('hamsterkaefig.ruhig'), kaefig(false), { pivot: PIV_H });
for (let n = 0; n < 4; n++) blatt.add(T(`hamsterkaefig.rennt.${n}`), kaefig(true, n), { tag: T('hamsterkaefig.rennt'), duration: 125, pivot: PIV_H });

blatt.add(T('umzugswagen.zu'), wagen(), { logical: [48, 28] });
blatt.add(T('umzugswagen.zu.nacht'), wagen({ nacht: true }), { logical: [48, 28] });
blatt.add(T('umzugswagen.offen'), wagen({ offen: true }), { pivot: PIV_W });
blatt.add(T('umzugswagen.offen.nacht'), wagen({ offen: true, nacht: true }), { pivot: PIV_W });
for (const nacht of [false, true]) {
  const tag = T('umzugswagen.faehrt' + (nacht ? '.nacht' : ''));
  for (let n = 0; n < 4; n++) blatt.add(`${tag}.${n}`, wagen({ nacht, bob: n % 2, n }), { tag, duration: 167, logical: [48, 28] });
}

for (const [typ, leer] of [['schild_familie', false], ['schild_leer', true]]) {
  blatt.add(T(typ), schild(leer, 44, false), { logical: [16, 22] });
  blatt.add(T(typ + '.nicken.0'), schild(leer, 46, true), { tag: T(typ + '.nicken'), duration: 667, pivot: PIV_S });
  blatt.add(T(typ + '.nicken.1'), schild(leer, 46, false), { tag: T(typ + '.nicken'), duration: 2000, pivot: PIV_S });
}

blatt.add(T('laterne.an'), laterne(true), { logical: [8, 26] });
blatt.add(T('laterne.aus'), laterne(false), { logical: [8, 26] });

blatt.add('p.' + T('span.0'), span(0));
blatt.add('p.' + T('span.1'), span(1));
blatt.add('icon.' + T('zaun'), iconZaun());
blatt.add('icon.' + T('haus'), iconHaus());
blatt.add('ui.ort.nachbarn', iconHaus());
blatt.add('ui.' + T('wahl_familie'), tafel(false));
blatt.add('ui.' + T('wahl_leer'), tafel(true));

blatt.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) blatt.preview(undefined, { scale: 4, cols: 4 });
