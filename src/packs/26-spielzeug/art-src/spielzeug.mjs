// HD-Grafik für das Pack „spielzeug“ (src/packs/26-spielzeug.js), plan/04 H2 Teil 1.
// Start: node src/packs/26-spielzeug/art-src/spielzeug.mjs [--vorschau]
// Schreibt art/spielzeug.png + art/spielzeug.json (Aseprite „hash“). Alle Maße in HD-px (= 2 × logisch).
//
// Bestand (Frame-Name → Herkunft im Pack-Code). Zustände = was die draw-Funktionen unterscheiden.
// Frames ohne Pivot-Angabe haben genau 2w×2h und den Standardanker unten links.
//
// Typ spielzeug:eisenbahn 40×14 (zugDraw): Schienen hinten, Zug (Lage aus zugStelle(p), p aus S.time/p0/t0/bis),
//   Tunnelhügel vorne. Der Zug bewegt sich frei → Ebenen statt Vollbilder; die Laufzeit setzt zusammen:
//   spielzeug:eisenbahn                      Gesamtbild in Ruhe (p = 0, fracht 0) für Katalog/Bildtafel und Rückfall
//   spielzeug:eisenbahn.schienen             Ebene 1: Holzschienen (Oval hinten/vorne, Kurve links)
//   spielzeug:eisenbahn.lok                  Ebene 2: lok(xl, yb, d) nach rechts fahrend; d < 0 → gespiegelt zeichnen.
//                                            14×16, Pivot unten links (0,16) = logisch (xl, yb)
//   spielzeug:eisenbahn.wagen.blau           Ebene 2: wagen(..., WAGEN_F[0], 0), 10×12, Pivot (0,12) = (xl, yb)
//   spielzeug:eisenbahn.wagen.gelb.<fracht>  Ebene 2: wagen(..., WAGEN_F[1], s.fracht): leer|holz|teddy|ball (0..3)
//   spielzeug:eisenbahn.huegel               Ebene 3: Tunnelhügel mit Öffnung und Blümchen (verdeckt den Zug)
// Typ spielzeug:murmelbahn 20×30 (murmelDraw): Turm statisch; Glöckchen wackelt (kl = ±1 bei s.wiggle);
//   rollende Murmeln bleiben Code-Lage (murmelStelle) und nutzen p.spielzeug:murmel.<farbe>.
//   spielzeug:murmelbahn                     Ruhe
//   spielzeug:murmelbahn.klingt.0..3         Glöckchen kl = +1, 0, −1, 0 (Tag, 65 ms ≈ sin(24 t))
// Typ spielzeug:teetisch 32×12 (teeDraw): Teddy links, Hase rechts, Tischchen, Tassen, Kanne. 64×36, Pivot (0,36)
//   (12 HD-px Überhang oben für Hasenohren und Hüpfen).
//   spielzeug:teetisch                       Ruhe
//   spielzeug:teetisch.giessen.0..1          s.pour aktiv: Kanne gehoben, Strahl kurz/lang (beat 4 Hz, 125 ms)
//   spielzeug:teetisch.winken.0..1           s.teddy aktiv: Arm oben / unten (beat 3 Hz, 167 ms)
//   spielzeug:teetisch.huepfen.0..2          s.hase aktiv: Hase 1/2/3 logische px hoch (n = Höhe − 1; Höhe 0 = Ruhe)
// Typ spielzeug:puppenwagen 16×16 (wagenDraw): Kuscheltier s.kuschel 0 Teddy, 1 Hase, 2 Elefant; s.hl = 1 →
//   gespiegelt zeichnen; Schaukeln dy (sin 10 t) bewegt alles außer den Rädern, hop hebt den Kopf um 2.
//   32×36, Pivot (0,36) (4 HD-px Überhang oben).
//   spielzeug:puppenwagen                    Ruhe mit Teddy (Katalog)
//   spielzeug:puppenwagen.<tier>             Ruhe, tier = teddy|hase|elefant
//   spielzeug:puppenwagen.<tier>.schaukeln.0..3   dy = −1, 0, +1, 0 (Tag, 157 ms)
//   spielzeug:puppenwagen.<tier>.hopp.0..3        dasselbe mit gehobenem Kopf (hop, die ersten 0,6 s)
// Typ spielzeug:kreisel 10×10 (kreiselDraw): Farbsatz s.farbe 0..3 (KREISEL_P); dreht (rest > 1,5 s): Streifen
//   k = floor(2t) % 3, Funkeln b = floor(4t) % 2; eiert (0 < rest ≤ 1,5): wx = ±1; sonst umgekippt.
//   26×20, Pivot (3,20) (Funkeln ragt 1 logischen px seitlich hinaus).
//   spielzeug:kreisel                        umgekippt, Farbsatz 0 (Katalog)
//   spielzeug:kreisel.farbe<f>.liegt         umgekippt
//   spielzeug:kreisel.farbe<f>.dreht.0..5    n = floor(4t) % 6 → k = n >> 1, Funkeln b = n & 1 (250 ms)
//   spielzeug:kreisel.farbe<f>.eiert.0..5    n = floor(4t) % 6 → k = n >> 1, wx = n & 1 ? +1 : −1 (250 ms)
// Typ spielzeug:bagger 24×12 (baggerDraw): Armstellung 0 kippen, 1 tragen, 2 graben (baggerStellung),
//   Schaufel voll (st 1 im Zyklus), rieselnder Sand (st 0, beat 6 Hz), Fenster nachts glassNight, Haufen 0..3.
//   spielzeug:bagger(.nacht)                 Ruhe (st 1, Schaufel leer)
//   spielzeug:bagger.graben(.nacht)          st 2
//   spielzeug:bagger.tragen(.nacht)          st 1, Schaufel voll Sand
//   spielzeug:bagger.kippen.0..1             st 0, Sand rieselt (Tag, 167 ms); nachts spielzeug:bagger.kippen.nacht.0..1
//   spielzeug:bagger.haufen.klein|mittel|gross   Haufen 1..3 als eigene Ebene UNTER dem Bagger (gleicher Anker)
// Typ spielzeug:rakete 20×32 (raketeDraw): s.stufe 0..4, s.muster 0..2 (nur fertig), Bullauge nachts glassNight.
//   Abflug (dy bis −3, x-Zittern +1) = Versatz im Code wie wiggle/fallY, kein eigenes Bild.
//   spielzeug:rakete                         fertig, Muster 0 (wie raketeThumb, Katalog)
//   spielzeug:rakete.pappe|karton|spitze|flossen   Stufe 0..3
//   spielzeug:rakete.fertig.<muster>(.nacht) Stufe 4, muster = sterne|streifen|punkte (0..2)
// Typ spielzeug:kuscheltier 10×10 (kuschelDraw): Schleife s.schleife 0..3 (rot, blau, gelb, rosa); Hüpfen hy 0..−3
//   (Kopf hoch, Bauch streckt sich, Füße bleiben). 20×26, Pivot (0,26).
//   spielzeug:kuscheltier                    Ruhe, rote Schleife (Katalog)
//   spielzeug:kuscheltier.<farbe>            Ruhe, farbe = rot|blau|gelb|rosa
//   spielzeug:kuscheltier.<farbe>.huepft.0..2   1/2/3 logische px hoch (n = Höhe − 1)
// Hand-Ding item.spielzeug:teddy (teddyInHand): 10×16, Pivot (3,10) = Handpunkt (Slice „griff“).
// Posen mit overlay (die anderen Posen haben weder draw noch overlay):
//   pose.spielzeug:murmeln.over              blaue Murmel in der rechten Hand, Pivot (0,4) = F.handR
//   pose.spielzeug:tee.over                  Teetasse in der rechten Hand, Pivot (2,4) = F.handR
//   pose.spielzeug:raketenspiel.over         Klebebandrolle in der linken Hand, Pivot (0,4) = F.handL
// Partikel:
//   p.spielzeug:murmel.0..6                  Farbe MURMEL[floor(seed·7)], Pivot (0,0) = (x, y) wie bisher oben links
//   p.spielzeug:pappe.0..1                   seed > 0,5 → 0, sonst 1; Pivot (0,0)
//   p.spielzeug:woelkchen                    Pivot (2,2) = (x, y)
// Symbol icon.spielzeug:tasse (Miteinander-Rad), 14×14.
// Keine Orte, keine Tierarten, keine looks/faces/charLayers in diesem Pack.
import { Sprite, RAMPS, hd } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// sheet.mjs prüft Frame-Namen ohne Doppelpunkt; plan/04 §2.3 verlangt aber die Typ-Id samt Präfix
// („spielzeug:eisenbahn“). Darum hier mit Ersatznamen prüfen und den echten Namen eintragen.
class Blatt extends SheetBuilder {
  add(name, sprite, opts) {
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '_'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}

const K = RAMPS;
const WOOD = K.wood, BIRCH = K.birch, WALNUT = K.walnut, STEEL = K.steel, CHAR = K.charcoal;
const MURMEL = [K.red, K.blue, K.yellow, K.green, K.lilac, K.pink, K.orange];
const T = 'spielzeug:';

/** Alle Pixel der Farbe base wie eine Kuppel schattieren (Licht oben links), Rampentöne 1..4. */
function shadeDome(s, base, ramp, cx, cy, rx, ry, { lx = -0.55, ly = -0.7 } = {}) {
  const tones = ramp.slice(1), n = tones.length, len = Math.hypot(lx, ly, 0.75);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    if (s.get(x, y) !== base) continue;
    const dx = (x - cx) / rx, dy = (y - cy) / ry;
    const dz = Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy));
    let l = (dx * lx + dy * ly + dz * 0.75) / len;
    l = Math.min(1, Math.max(0, (l + 0.15) / 1.25));
    s.set(x, y, tones[Math.min(n - 1, Math.floor(l * n))]);
  }
  return s;
}

/** Zeilenweise Form: rows = {y: [x0, x1]}. */
function rowsFill(p, rows, c, ox = 0, oy = 0) {
  for (const [y, [x0, x1]] of Object.entries(rows)) p.rect(ox + x0, oy + +y, x1 - x0 + 1, 1, c);
  return p;
}

// =================================================================== Eisenbahn 40×14 → 80×28
function schienen() {
  const s = hd(40, 14);
  s.part((p) => {
    // Kurve links: Band zwischen zwei Ellipsen, nur links von x = 9
    p.ellipse(10, 19.5, 7, 6.6, 'wood2');
    p.ellipse(10, 19.5, 4.2, 4.2, null);
    p.rect(10, 0, 20, 28, null);
    // Geraden hinten (Zeilen 12..15) und vorne (24..27), rechts unter dem Hügel
    p.rect(9, 13, 51, 2, 'wood2');
    p.rect(9, 25, 51, 2, 'wood2');
    p.shadeShape('wood2', WOOD, { depth: 1, highlight: 1 });
    // Stöße der Schienenstücke
    for (const x of [22, 38, 54]) { p.set(x, 14, 'wood1'); p.set(x, 26, 'wood1'); }
  }, WOOD);
  return s;
}

function huegel() {
  const s = hd(40, 14);
  s.part((p) => {
    p.ellipse(63.5, 13, 14.6, 12.2, 'green2');
    p.rect(49, 13, 30, 14, 'green2');
    shadeDome(p, 'green2', K.green, 62, 15, 17, 16);
    // dunkle rechte Flanke wie bisher (HUEGEL_D)
    for (let y = 0; y < 28; y++) for (let x = 73; x < 79; x++) if (p.get(x, y)) {
      if (x >= 75 || (x >= 73 && y > 6)) p.set(x, y, 'green1');
    }
    // Grasbüschel
    for (const [x, y] of [[56, 5], [70, 9], [53, 12], [66, 15]]) p.set(x, y, 'green4').set(x + 1, y - 1, 'green3').set(x - 1, y - 1, 'green3');
  }, K.green);
  // Tunnelöffnung mit Steinbogen
  s.part((p) => {
    p.ellipse(56.5, 21.5, 5.6, 5, 'stone2');
    p.rect(51, 21, 12, 7, 'stone2');
    p.shadeShape('stone2', K.stone, { depth: 1, highlight: 1 });
    for (const [x, y] of [[52, 20], [56, 16], [61, 20], [51, 25], [62, 25]]) p.set(x, y, 'stone1');
  }, K.stone);
  s.ellipse(56.5, 22.5, 3.4, 3.4, 'walnut0').rect(53, 22, 8, 6, 'walnut0');
  s.rect(54, 20, 6, 1, 'walnut1').set(53, 22, 'walnut1').set(60, 22, 'walnut1');
  // Blümchen
  s.rect(65, 3, 3, 1, 'pink2').rect(66, 2, 1, 3, 'pink2').set(66, 3, 'yellow3');
  s.rect(67, 11, 3, 1, 'yellow2').rect(68, 10, 1, 3, 'yellow2').set(68, 11, 'orange2');
  return s;
}

function lok() {
  const s = new Sprite(14, 16);
  s.part((p) => {
    p.circle(3.5, 13, 1.4, 'charcoal2').circle(9.5, 13, 1.4, 'charcoal2');
    p.set(3, 12, 'charcoal4').set(9, 12, 'charcoal4');
  }, CHAR);
  s.part((p) => {                                       // Kessel
    p.rect(1, 7, 12, 5, 'red2');
    p.shadeShape('red2', K.red, { depth: 1, highlight: 1 });
    p.rect(8, 8, 1, 3, 'red1');                         // Ring
    p.set(2, 8, 'red4');
    p.set(12, 9, 'lamp2').set(12, 10, 'lamp1');         // Lämpchen vorn
  }, K.red);
  s.part((p) => {                                       // Führerhaus
    p.rect(1, 2, 6, 5, 'red2');
    p.shadeShape('red2', K.red, { depth: 1, highlight: 1 });
    p.rect(3, 3, 3, 2, 'glass2').set(3, 3, 'glass4');
  }, K.red);
  s.rect(0, 0, 8, 2, 'red0').rect(1, 1, 6, 1, 'red1');  // Dach
  s.rect(10, 3, 2, 4, 'charcoal2').set(10, 3, 'charcoal3').set(10, 4, 'charcoal3');
  s.rect(9, 2, 4, 1, 'charcoal1');                       // Schornstein
  return s;
}

function wagen(ramp, fracht) {
  const s = new Sprite(10, 12);
  if (fracht === 'holz') {
    s.part((p) => { p.rect(2, 2, 6, 2, 'walnut2').rect(2, 2, 6, 1, 'walnut3').set(2, 3, 'birch3').set(7, 3, 'birch3'); }, WALNUT);
  } else if (fracht === 'teddy') {
    s.part((p) => {
      p.circle(2.5, 1.5, 0.9, 'walnut2').circle(7.5, 1.5, 0.9, 'walnut2');
      p.ellipse(5, 3.5, 2.6, 2.2, 'walnut2');
      p.set(4, 3, 'eye').set(6, 3, 'eye').set(5, 4, 'walnut4').set(3, 2, 'walnut3');
    }, WALNUT);
  } else if (fracht === 'ball') {
    s.part((p) => { p.shadeEllipse(4.5, 2.5, 2.2, 2.2, K.red); p.set(3, 1, 'glint'); }, K.red);
  }
  s.part((p) => { p.rect(2, 10, 2, 2, 'charcoal2').rect(6, 10, 2, 2, 'charcoal2').set(2, 10, 'charcoal3').set(6, 10, 'charcoal3'); }, CHAR);
  s.part((p) => {
    p.rect(1, 5, 8, 4, ramp[2]);
    p.rect(1, 5, 8, 1, ramp[3]).rect(1, 8, 8, 1, ramp[1]).rect(8, 5, 1, 4, ramp[1]);
    p.set(1, 5, ramp[4]).set(5, 6, ramp[1]).set(5, 7, ramp[1]);
  }, ramp);
  return s;
}

const FRACHT = ['leer', 'holz', 'teddy', 'ball'];
// zugStelle aus dem Pack (logische px relativ zum Objekt)
function zugStelle(p) {
  p -= Math.floor(p);
  if (p < 0.40) return { x: 3 + (p / 0.40) * 25, y: 13, d: 1, sicht: true };
  if (p < 0.55) return { x: 28, y: 13, d: 1, sicht: false };
  if (p < 0.90) return { x: 27 - ((p - 0.55) / 0.35) * 25, y: 7, d: -1, sicht: true };
  const f = (p - 0.90) / 0.10;
  return { x: 2, y: 7 + Math.round(f * 6), d: f < 0.5 ? -1 : 1, sicht: true };
}
function eisenbahnGesamt(teile, p = 0, fracht = 'leer') {
  const s = hd(40, 14).blit(teile.schienen);
  for (let i = 2; i >= 0; i--) {
    const z = zugStelle(p - i * 0.11);
    if (!z.sicht) continue;
    const xl = Math.round(z.x), yb = z.y;
    if (i === 0) { const l = teile.lok.clone(); if (z.d < 0) l.flipX(); s.blit(l, 2 * xl, 2 * yb - 16); }
    else s.blit(i === 1 ? teile.blau : teile.gelb[fracht], 2 * (xl + (z.d > 0 ? 1 : 0)), 2 * yb - 12);
  }
  return s.blit(teile.huegel);
}

// =================================================================== Murmelbahn 20×30 → 40×60
const RAMPEN = [K.red, K.yellow, K.blue, K.green];
function murmelbahn(kl = 0) {
  const s = hd(20, 30);
  s.part((p) => {                                       // Pfosten mit runden Kappen
    for (const x of [3, 35]) {
      p.rect(x, 7, 2, 49, 'wood1').rect(x, 7, 1, 49, 'wood2');
      p.rect(x - 1, 4, 4, 3, 'wood3').set(x - 1, 4, 'wood4').rect(x - 1, 6, 4, 1, 'wood2');
    }
  }, WOOD);
  RAMPEN.forEach((ramp, i) => {                         // vier Rampen im Zickzack
    const yr = 2 * (5 + i * 5);
    s.part((p) => {
      for (let x = 7; x <= 32; x++) {
        const t = (x - 7) / 25, off = Math.round((i % 2 === 0 ? t : 1 - t) * 2);
        const top = yr + 1 + off;
        p.set(x, top, ramp[3]).set(x, top + 1, ramp[2]).set(x, top + 2, ramp[2]).set(x, top + 3, ramp[1]);
      }
      const lo = i % 2 === 0 ? 32 : 7;                  // Anschlag am tiefen Ende
      const tl = yr + 1 + 2;
      p.rect(lo, tl - 2, 1, 2, ramp[2]);
      p.set(i % 2 === 0 ? 8 : 31, yr + 1 + (i % 2 === 0 ? 0 : 0), ramp[4]);
    }, ramp);
    // Dübel an den Pfosten
    s.set(4, yr + 3, 'birch3').set(36, yr + 3, 'birch3');
  });
  s.part((p) => {                                       // Trichter oben links
    rowsFill(p, { 1: [5, 16], 2: [6, 15], 3: [7, 14], 4: [8, 13] }, 'red2');
    p.rect(6, 1, 10, 1, 'red1').set(5, 1, 'red3').set(16, 1, 'red3');
    p.rect(7, 2, 2, 1, 'red3').rect(13, 3, 1, 2, 'red1');
  }, K.red);
  s.part((p) => {                                       // Auffangrinne
    p.rect(7, 53, 22, 2, 'wood3').rect(7, 53, 22, 1, 'wood4').rect(28, 53, 1, 2, 'wood2');
  }, WOOD);
  s.part((p) => {                                       // Bodenbrett
    p.rect(1, 57, 38, 2, 'wood3').rect(1, 57, 38, 1, 'wood4').rect(1, 58, 38, 1, 'wood2');
    p.set(2, 57, 'birch4');
  }, WOOD);
  // Haken und Glöckchen
  const bx = 2 * kl;
  s.rect(32, 40, 2, 4, 'steel1').set(32, 40, 'steel2');
  if (kl) s.set(32 + kl, 43, 'steel1');
  s.part((p) => {
    p.ellipse(32.5 + bx, 47.5, 3.2, 3.2, 'yellow2');
    p.rect(29 + bx, 48, 8, 2, 'yellow2');
    shadeDome(p, 'yellow2', K.yellow, 31.5 + bx, 46.5, 4.5, 4.5);
    p.rect(29 + bx, 49, 8, 1, 'yellow1').set(29 + bx, 48, 'yellow3');
    p.set(31 + bx, 45, 'glint');
  }, K.yellow);
  s.rect(32 + bx, 51, 2, 1, 'yellow0');                  // Klöppel
  return s;
}

// =================================================================== Teddy (Teetisch, Kuscheltier, Wagen)
/** Sitzender Bär: Ohren, Kopf, Körper; Maße wie teddyKlein/kuschelDraw (HD, ox/oy = linke obere Ecke). */
function baer(s, ox, oy, { hop = 0, arm = null, schleife = null, breit = 16 } = {}) {
  const B = WALNUT, cx = ox + breit / 2 - 0.5;
  s.part((p) => {                                       // Körper (streckt sich beim Hüpfen)
    p.rrect(ox + 1, oy + 11 - hop, breit - 2, 8 + hop, 'walnut2', 2);
    p.shadeShape('walnut2', B, { depth: 1, highlight: 1 });
    p.ellipse(cx, oy + 15.5 - hop / 2, 2.2, 2 + hop / 2, 'walnut4');
    p.ellipse(ox + 3.5, oy + 17.5, 1.4, 1, 'walnut3').ellipse(ox + breit - 4.5, oy + 17.5, 1.4, 1, 'walnut3');
  }, B);
  if (arm === 'unten') s.part((p) => { p.rect(ox + breit - 2, oy + 14 - hop, 2, 4, 'walnut2').set(ox + breit - 2, oy + 14 - hop, 'walnut3'); }, B);
  const hy = oy - hop;
  s.part((p) => {                                       // Ohren
    p.circle(ox + 4.5, hy + 3.5, 1.8, 'walnut2').circle(ox + breit - 5.5, hy + 3.5, 1.8, 'walnut2');
    p.rect(ox + 4, hy + 3, 2, 2, 'walnut4').rect(ox + breit - 6, hy + 3, 2, 2, 'walnut4');
  }, B);
  s.part((p) => {                                       // Kopf
    p.ellipse(cx, hy + 7.5, 4.6, 3.6, 'walnut2');
    p.shadeShape('walnut2', B, { depth: 1, highlight: 1 });
    p.ellipse(cx, hy + 9.6, 1.8, 1, 'walnut4');
    p.rect(cx - 0.5, hy + 9, 2, 1, 'eye');
    p.eye(cx - 3.5, hy + 6, { w: 2, h: 2 }).eye(cx + 2.5, hy + 6, { w: 2, h: 2 });
    p.set(cx - 3.5, hy + 9, 'cheek').set(cx + 4.5, hy + 9, 'cheek');
  }, B);
  if (arm === 'oben') s.part((p) => { p.thickLine(ox + breit - 3, oy + 13, ox + breit - 1, oy + 8, 0.9, 'walnut2'); p.rect(ox + breit - 2, oy + 7, 2, 2, 'walnut3'); }, B);
  if (schleife) {
    const r = schleife, y = Math.round(hy + 11.5);
    s.part((p) => {
      p.poly([[cx - 3.5, y - 1.5], [cx + 0.5, y + 0.5], [cx - 3.5, y + 2.5]], r[2]);
      p.poly([[cx + 4.5, y - 1.5], [cx + 0.5, y + 0.5], [cx + 4.5, y + 2.5]], r[2]);
      p.set(cx - 3, y - 1, r[3]).set(cx + 3, y - 1, r[3]);
      p.rect(cx - 0.5, y, 2, 1, r[3]).set(cx - 0.5, y, r[4]);
    }, r);
  }
  return s;
}

// =================================================================== Teetisch 32×12 → 64×36 (oy 12)
const TEE_OY = 12;
function hase(s, ox, oy) {
  const P = K.porcelain;
  s.part((p) => {                                       // Ohren
    p.ellipse(ox + 3.5, oy + 2, 1.4, 4.6, 'porcelain2').ellipse(ox + 9.5, oy + 2, 1.4, 4.6, 'porcelain2');
    p.rect(ox + 3, oy - 1, 1, 5, 'pink3').rect(ox + 9, oy - 1, 1, 5, 'pink3');
  }, P);
  s.part((p) => {                                       // Körper
    p.rrect(ox + 1, oy + 13, 12, 10, 'porcelain2', 2);
    p.shadeShape('porcelain2', P, { depth: 1, highlight: 1 });
    p.ellipse(ox + 6.5, oy + 18, 2.2, 2.4, 'porcelain4');
  }, P);
  s.part((p) => {                                       // Kopf
    p.ellipse(ox + 6.5, oy + 9, 5, 3.8, 'porcelain2');
    p.shadeShape('porcelain2', P, { depth: 1, highlight: 1 });
    p.eye(ox + 3, oy + 7, { w: 2, h: 2 }).eye(ox + 8, oy + 7, { w: 2, h: 2 });
    p.rect(ox + 6, oy + 10, 1, 1, 'pink1').set(ox + 7, oy + 10, 'pink2');
    p.set(ox + 2, oy + 10, 'cheek').set(ox + 11, oy + 10, 'cheek');
  }, P);
  return s;
}
function teetisch({ arm = 'unten', hasenHub = 0, giessen = -1 } = {}) {
  const s = new Sprite(64, 24 + TEE_OY);
  const Y = TEE_OY;
  baer(s, 0, Y + 4, { arm, breit: 16 });
  hase(s, 48, Y - 2 - 2 * hasenHub);
  s.part((p) => {                                       // Tischbeine
    p.rect(20, Y + 18, 2, 6, 'wood1').rect(42, Y + 18, 2, 6, 'wood1').set(20, Y + 18, 'wood2').set(42, Y + 18, 'wood2');
  }, WOOD);
  s.part((p) => {                                       // Tischdecke
    p.rect(17, Y + 11, 30, 7, 'pink3');
    p.rect(17, Y + 11, 30, 1, 'pink4');
    p.rect(17, Y + 17, 30, 1, 'pink2');
    for (let x = 19; x < 47; x += 4) p.set(x, Y + 18, 'pink3').set(x + 1, Y + 18, 'pink3');
    for (const [x, y] of [[22, 16], [30, 14], [38, 16], [44, 14]]) p.rect(x, Y + y, 2, 1, 'pink2');
  }, K.pink);
  const cup = (x, henkel) => s.part((p) => {            // Tasse auf der Decke
    p.rect(x + 1, Y + 5, 6, 4, 'porcelain3');
    p.rect(x + 1, Y + 5, 6, 1, 'orange1').set(x + 1, Y + 5, 'porcelain2').set(x + 6, Y + 5, 'porcelain2');
    p.rect(x + 6, Y + 6, 1, 3, 'porcelain1').rect(x + 2, Y + 7, 4, 1, 'pink2');
    p.rect(henkel, Y + 6, 1, 2, 'porcelain2');
  }, K.porcelain);
  cup(18, 17);
  cup(40, 48);
  s.rect(18, Y + 10, 8, 1, 'pink2').rect(40, Y + 10, 8, 1, 'pink2');   // kleiner Schatten unter den Tassen
  const g = giessen >= 0 ? 2 : 0;
  s.part((p) => {                                       // Kanne
    p.ellipse(31.5, Y + 6.5 - g, 4.6, 3.2, 'teal2');
    p.rect(28, Y + 3 - g, 8, 1, 'teal2');
    shadeDome(p, 'teal2', K.teal, 30.5, Y + 5 - g, 5.5, 4.5);
    p.rect(30, Y + 1 - g, 3, 2, 'teal3').set(30, Y + 1 - g, 'teal4');          // Deckelknauf
    p.thickLine(36, Y + 7 - g, 40, Y + 4 - g, 0.6, 'teal2');                   // Tülle
    p.rect(25, Y + 4 - g, 1, 4, 'teal2').set(26, Y + 4 - g, 'teal2').set(26, Y + 7 - g, 'teal2'); // Henkel
    p.set(29, Y + 4 - g, 'glint');
  }, K.teal);
  if (giessen >= 0) {
    s.rect(41, Y + 3, 1, 2 + 2 * giessen, 'orange1').rect(42, Y + 3, 1, 1 + 2 * giessen, 'orange3');
  }
  return s;
}

// =================================================================== Puppenwagen 16×16 → 32×36 (oy 4)
const WAGEN_OY = 6;
const TIERE = ['teddy', 'hase', 'elefant'];
function kuschelKopf(s, art, y) {
  // Kopf hinter der Wanne, Mitte bei x ≈ 20.5 (logisch 8..12)
  if (art === 'hase') {
    s.part((p) => {
      p.ellipse(18.5, y - 1, 1, 3.4, 'porcelain2').ellipse(22.5, y - 1, 1, 3.4, 'porcelain2');
      p.set(18, y - 1, 'pink3').set(22, y - 1, 'pink3').set(18, y, 'pink3').set(22, y, 'pink3');
    }, K.porcelain);
    s.part((p) => {
      p.ellipse(20.5, y + 4.5, 3.8, 3.4, 'porcelain2');
      p.shadeShape('porcelain2', K.porcelain, { depth: 1, highlight: 1 });
      p.eye(18, y + 3, { w: 1, h: 2 }).eye(22, y + 3, { w: 1, h: 2 });
      p.rect(20, y + 5, 2, 1, 'pink2');
    }, K.porcelain);
  } else if (art === 'elefant') {
    s.part((p) => {                                     // große Ohren
      p.ellipse(16.5, y + 4.5, 2.2, 2.8, 'steel2').ellipse(24.5, y + 4.5, 2.2, 2.8, 'steel2');
      p.rect(15, y + 4, 2, 2, 'pink3').rect(25, y + 4, 2, 2, 'pink3');
    }, STEEL);
    s.part((p) => {
      p.ellipse(20.5, y + 4.5, 3.8, 3.4, 'steel2');
      p.shadeShape('steel2', STEEL, { depth: 1, highlight: 1 });
      p.eye(18, y + 3, { w: 1, h: 2 }).eye(22, y + 3, { w: 1, h: 2 });
      p.set(18, y + 2, 'steel4');
    }, STEEL);
  } else {
    s.part((p) => { p.circle(17, y + 1.5, 1.4, 'walnut2').circle(24, y + 1.5, 1.4, 'walnut2').set(17, y + 1, 'walnut4').set(24, y + 1, 'walnut4'); }, WALNUT);
    s.part((p) => {
      p.ellipse(20.5, y + 4.5, 3.8, 3.4, 'walnut2');
      p.shadeShape('walnut2', WALNUT, { depth: 1, highlight: 1 });
      p.eye(18, y + 3, { w: 1, h: 2 }).eye(22, y + 3, { w: 1, h: 2 });
      p.rect(20, y + 5, 2, 2, 'walnut4').set(20, y + 5, 'eye');
    }, WALNUT);
  }
}
/** Was vor dem Wannenrand liegt: Pfötchen (Teddy, Hase) bzw. der Rüssel des Elefanten. */
function kuschelVorn(s, art, rand, kopf) {
  if (art === 'elefant') {
    s.part((p) => {
      p.thickLine(21, kopf + 6, 21, rand + 2, 0.7, 'steel2');
      p.rect(21, rand + 3, 2, 1, 'steel2');
      p.set(20, kopf + 6, 'steel3').set(20, rand, 'steel3');
    }, STEEL);
    return;
  }
  const r = art === 'hase' ? K.porcelain : WALNUT;
  s.part((p) => {
    for (const x of [16, 23]) p.rect(x, rand, 2, 2, r[2]).set(x, rand, r[3]);
  }, r);
}
function puppenwagen(art, dy = 0, hop = 0) {
  const s = new Sprite(32, 32 + WAGEN_OY);
  const Y = WAGEN_OY, d = 2 * dy;
  s.part((p) => {                                       // Räder (schaukeln nicht mit)
    for (const cx of [7.5, 23.5]) {
      p.circle(cx, Y + 27.5, 2.9, 'charcoal2');
      p.circle(cx, Y + 27.5, 1.6, 'steel3');
      p.rect(cx - 0.5, Y + 27, 2, 2, 'steel1').set(cx - 0.5, Y + 27, 'steel4');
    }
  }, CHAR);
  kuschelKopf(s, art, Y + 6 + d - 4 * hop);
  s.part((p) => {                                       // Wanne
    p.rrect(3, Y + 13 + d, 24, 12, 'teal2', 3);
    p.shadeShape('teal2', K.teal, { depth: 1, highlight: 1 });
    p.rect(4, Y + 13 + d, 22, 2, 'teal3').rect(4, Y + 13 + d, 22, 1, 'teal4');   // Rand
    p.rect(4, Y + 21 + d, 22, 1, 'teal1');
    p.rect(8, Y + 18 + d, 2, 2, 'teal4').set(8, Y + 18 + d, 'glint');            // Glanz
    p.rect(14, Y + 17 + d, 1, 1, 'pink2').rect(17, Y + 17 + d, 1, 1, 'pink2').rect(14, Y + 18 + d, 4, 1, 'pink2').rect(15, Y + 19 + d, 2, 1, 'pink2'); // Herzchen
  }, K.teal);
  kuschelVorn(s, art, Y + 12 + d, Y + 6 + d - 4 * hop);
  s.part((p) => {                                       // Verdeck
    for (let y = Y + 3 + d; y <= Y + 13 + d; y++) for (let x = 3; x <= 15; x++) {
      const dx = (x - 15.5) / 12.6, dyy = (y - (Y + 14.5 + d)) / 11.6;
      if (dx * dx + dyy * dyy <= 1) p.set(x, y, 'lilac2');
    }
    p.shadeShape('lilac2', K.lilac, { depth: 1, highlight: 1 });
    for (const [x1, y1] of [[7, Y + 5 + d], [11, Y + 4 + d]]) {   // Falten, nur innerhalb des Verdecks
      const n = 16;
      for (let i = 0; i <= n; i++) {
        const x = Math.round(15 + (x1 - 15) * i / n), y = Math.round(Y + 13 + d + (y1 - Y - 13 - d) * i / n);
        if (p.get(x, y) && p.get(x - 1, y) && p.get(x, y - 1)) p.set(x, y, 'lilac1');
      }
    }
    p.rect(4, Y + 13 + d, 12, 1, 'lilac1');
  }, K.lilac);
  s.part((p) => {                                       // Schiebegriff
    p.thickLine(26, Y + 14 + d, 28, Y + 5 + d, 0.5, 'walnut2');
    p.rect(27, Y + 3 + d, 4, 2, 'walnut1').set(27, Y + 3 + d, 'walnut3');
  }, WALNUT);
  return s;
}

// =================================================================== Kreisel 10×10 → 26×20 (ox 3)
const KREISEL_P = [[K.red, K.yellow, K.blue], [K.green, K.pink, K.orange], [K.lilac, K.teal, K.yellow], [K.blue, K.cream, K.red]];
const KR_OX = 3;
const KR_ROWS = { 7: [5, 14], 8: [4, 15], 9: [3, 16], 10: [3, 16], 11: [3, 16], 12: [3, 16], 13: [4, 15], 14: [5, 14], 15: [6, 13], 16: [7, 12], 17: [8, 11], 18: [9, 10] };
function kreiselDreht(pal, k, wx, funkeln) {
  const s = new Sprite(26, 20);
  const ox = KR_OX + 2 * wx;
  s.part((p) => {                                       // Griff
    p.rect(ox + 9, 1, 2, 6, 'wood2').rect(ox + 9, 1, 1, 6, 'wood3').set(ox + 9, 1, 'wood4');
  }, WOOD);
  s.part((p) => {
    for (const [y, [x0, x1]] of Object.entries(KR_ROWS)) for (let x = x0; x <= x1; x++) {
      const yy = +y;
      const band = yy >= 14 ? 1 : x <= 7 ? 0 : x <= 11 ? 1 : 2;
      const r = pal[(k + band) % 3];
      let i = 2;
      if (yy === 7 || (yy === 8 && x <= 6)) i = 3;
      if (x <= 4 && yy <= 11) i = 3;
      if (x >= 15 || yy === 13 || yy >= 16) i = 1;
      p.set(ox + x, yy, r[i]);
    }
    p.set(ox + 5, 8, pal[k % 3][4]).set(ox + 6, 8, pal[k % 3][4]);
    p.set(ox + 9, 18, 'wood1').set(ox + 10, 18, 'wood1');
  }, 'auto');
  if (funkeln >= 0) {
    s.sparkle(1, 10 - 2 * funkeln, 'glint', 1, 'yellow3');
    s.sparkle(24, 8 + 2 * funkeln, 'glint', 1, 'yellow3');
  }
  return s;
}
function kreiselLiegt(pal) {
  const s = new Sprite(26, 20);
  const ox = KR_OX;
  s.part((p) => { p.rect(ox + 1, 13, 4, 2, 'wood2').rect(ox + 1, 13, 4, 1, 'wood3'); }, WOOD);
  s.part((p) => {                                       // Spitze rechts
    p.poly([[ox + 13, 10], [ox + 19, 13], [ox + 19, 15], [ox + 13, 18]], pal[1][2]);
    p.rect(ox + 13, 15, 6, 3, pal[1][1]).rect(ox + 18, 13, 2, 2, 'wood1');
  }, 'auto');
  s.part((p) => {                                       // Scheibe, liegt auf der Seite
    const rows = { 9: [6, 11], 10: [5, 12], 11: [5, 12], 12: [5, 12], 13: [5, 12], 14: [5, 12], 15: [5, 12], 16: [5, 12], 17: [5, 12], 18: [6, 11] };
    for (const [y, [x0, x1]] of Object.entries(rows)) for (let x = x0; x <= x1; x++) {
      const yy = +y, r = yy <= 11 ? pal[0] : yy <= 15 ? pal[1] : pal[2];
      let i = 2;
      if (yy === 9 || x === 5 || yy === 12 && x <= 6) i = 3;
      if (x === 12 || yy === 18 || yy === 15 || yy === 11) i = 1;
      p.set(ox + x, yy, r[i]);
    }
    p.set(ox + 6, 10, pal[0][4]);
  }, 'auto');
  return s;
}

// =================================================================== Bagger 24×12 → 48×24
// [boomX, boomY, boomW, stielX, stielY, stielH, schaufelX, schaufelY] je Stellung: 0 kippen, 1 tragen, 2 graben
const ARMS = [[10, 0, 9, 17, 1, 4, 17, 4], [10, 2, 7, 15, 3, 4, 14, 6], [10, 4, 5, 13, 5, 4, 12, 8]];
function bagger(st, { voll = false, riesel = -1, nacht = false } = {}) {
  const s = hd(24, 12);
  s.part((p) => {                                       // Kette
    p.rrect(1, 17, 22, 6, 'steel1', 3);
    p.rect(3, 17, 18, 1, 'steel2');
    for (const cx of [5.5, 11.5, 17.5]) { p.circle(cx, 20, 1.6, 'steel3'); p.set(Math.floor(cx), 19, 'steel4').set(Math.ceil(cx), 20, 'steel1'); }
  }, STEEL);
  s.part((p) => { p.rect(4, 3, 2, 4, 'charcoal2').set(4, 3, 'charcoal3'); }, CHAR);   // Auspuff
  s.part((p) => {                                       // Führerhaus
    p.rrect(3, 7, 18, 10, 'yellow2', 1);
    p.shadeShape('yellow2', K.yellow, { depth: 1, highlight: 1 });
    p.rect(3, 15, 18, 1, 'yellow1');
    p.rect(12, 8, 6, 4, 'yellow1');
    p.rect(13, 9, 4, 2, nacht ? 'glassNight' : 'glass2');
    p.set(13, 9, nacht ? 'night3' : 'glass4');
    p.rect(5, 10, 4, 1, 'yellow1').rect(5, 12, 4, 1, 'yellow1');                   // Lüftungsschlitze
  }, K.yellow);
  const A = ARMS[st], O = K.orange;
  s.part((p) => {                                       // Ausleger
    p.rect(2 * A[0] + 1, 2 * A[1] + 1, 2 * A[2] - 2, 4, 'orange2');
    p.rect(2 * A[0] + 1, 2 * A[1] + 1, 2 * A[2] - 2, 1, 'orange3').rect(2 * A[0] + 1, 2 * A[1] + 4, 2 * A[2] - 2, 1, 'orange1');
  }, O);
  s.part((p) => {                                       // Stiel
    p.rect(2 * A[3] + 1, 2 * A[4] + 1, 4, 2 * A[5] - 2, 'orange2');
    p.rect(2 * A[3] + 1, 2 * A[4] + 1, 1, 2 * A[5] - 2, 'orange3').rect(2 * A[3] + 4, 2 * A[4] + 1, 1, 2 * A[5] - 2, 'orange1');
  }, O);
  s.set(2 * A[3] + 2, 2 * A[4] + 2, 'steel3');           // Gelenkbolzen
  s.part((p) => {                                       // Schaufel
    const x = 2 * A[6], y = 2 * A[7];
    p.rect(x + 1, y + 1, 8, 4, 'orange2');
    p.rect(x + 2, y + 1, 6, 2, voll ? 'sand2' : 'orange1');
    if (voll) p.rect(x + 3, y + 1, 4, 1, 'sand3');
    p.rect(x + 1, y + 4, 8, 1, 'orange1').set(x + 1, y + 4, 'steel3').set(x + 4, y + 4, 'steel3').set(x + 7, y + 4, 'steel3');
  }, O);
  if (riesel >= 0) {
    const x = 2 * A[6] + 4, y = 2 * A[7] + 6 + 2 * riesel;
    s.rect(x, y, 2, 2, 'sand2').set(x, y, 'sand3').set(x + 1, y + 3, 'sand1');
  }
  return s;
}
function haufen(n) {
  const s = hd(24, 12);
  s.part((p) => {
    p.ellipse(41.5, 24, 5.2, [0, 1.6, 3.4, 5.2][n], 'sand2');
    shadeDome(p, 'sand2', K.sand, 40, 21, 6, 6);
    if (n >= 2) p.set(39, 24 - 2 * n + 1, 'sand4');
  }, K.sand);
  return s;
}

// =================================================================== Rakete 20×32 → 40×64
const MUSTER = ['sterne', 'streifen', 'punkte'];
function karton(p) {
  p.rect(9, 25, 22, 38, 'birch2');
  p.rect(9, 25, 2, 38, 'birch3').rect(29, 25, 2, 38, 'birch1').set(9, 25, 'birch4');
  p.rect(11, 25, 18, 1, 'birch3');
  p.rect(9, 42, 22, 2, 'porcelain2').rect(9, 42, 22, 1, 'porcelain3').rect(29, 42, 2, 2, 'porcelain1'); // Klebeband
  p.rect(19, 27, 1, 13, 'birch1').rect(19, 46, 1, 15, 'birch1');                                          // Kartonfalz
}
function rakete(stufe, muster = 0, nacht = false) {
  const s = hd(20, 32);
  if (stufe === 0) {
    s.part((p) => { p.rect(3, 57, 34, 6, 'birch2').rect(3, 57, 34, 2, 'birch3').rect(3, 61, 34, 2, 'birch1').set(3, 57, 'birch4'); }, BIRCH);
    s.part((p) => { p.rect(7, 53, 24, 3, 'birch2').rect(7, 53, 24, 1, 'birch3').set(7, 53, 'birch4'); }, BIRCH);
    s.part((p) => {                                     // Klebebandrolle
      p.ellipse(33.5, 48.5, 3.2, 2.6, 'porcelain2');
      p.shadeShape('porcelain2', K.porcelain, { depth: 1, highlight: 1 });
      p.rect(33, 48, 2, 1, 'porcelain0');
    }, K.porcelain);
    return s;
  }
  s.part((p) => { karton(p); }, BIRCH);
  if (stufe >= 2) {
    s.part((p) => {                                     // Spitze aus rotem Papier
      for (let y = 3; y <= 23; y++) {
        const half = 0.6 + ((y - 3) / 20) * 10.4;
        p.rect(Math.round(19.5 - half), y, Math.round(2 * half), 1, 'red2');
      }
      p.shadeShape('red2', K.red, { depth: 2, highlight: 1 });
      for (let y = 8; y <= 16; y++) p.set(Math.round(19.5 - (0.6 + ((y - 3) / 20) * 10.4)) + 2, y, 'red4');
      p.rect(10, 22, 20, 1, 'red1');
    }, K.red);
  }
  if (stufe >= 3) {
    for (const flip of [false, true]) {
      s.part((p) => {
        const X = (x) => (flip ? 39 - x : x);
        p.poly([[X(10), 45], [X(10), 63], [X(3), 63], [X(3), 53]], 'blue2');
        p.shadeShape('blue2', K.blue, { depth: 1, highlight: 1 });
        p.set(X(8), 48, 'blue4');
      }, K.blue);
    }
  }
  if (stufe >= 4) {
    s.part((p) => {                                     // Bullauge
      p.circle(19.5, 33.5, 5, 'steel2');
      p.shadeShape('steel2', STEEL, { depth: 1, highlight: 1 });
      p.circle(19.5, 33.5, 3.2, nacht ? 'glassNight' : 'glass2');
      if (nacht) p.set(17, 31, 'night3').set(18, 31, 'night3');
      else { p.rect(20, 35, 3, 2, 'glass1').set(22, 34, 'glass1'); p.sparkle(17, 31, 'glint', 1, 'glass4'); }
    }, STEEL);
    const m = MUSTER[muster];
    if (m === 'sterne') {
      for (const [x, y] of [[13, 49], [25, 52], [18, 57]]) s.sparkle(x, y, 'yellow3', 1, 'yellow2').set(x, y, 'yellow4');
    } else if (m === 'streifen') {
      for (const y of [48, 54]) s.rect(11, y, 18, 2, 'lilac2').rect(11, y, 18, 1, 'lilac3').set(28, y + 1, 'lilac1');
    } else {
      for (const [x, y, r] of [[13, 50, K.green], [23, 48, K.pink], [18, 54, K.blue], [24, 57, K.orange]]) {
        s.rect(x, y, 3, 3, r[2]).set(x, y, r[0]).set(x + 2, y, r[0]).set(x, y + 2, r[0]).set(x + 2, y + 2, r[0]);
        s.set(x + 1, y, r[3]).set(x, y + 1, r[3]).set(x + 1, y + 1, r[4]).set(x + 2, y + 1, r[1]).set(x + 1, y + 2, r[1]);
      }
    }
  }
  return s;
}

// =================================================================== Kuscheltier 10×10 → 20×26 (oy 6)
const SCHLEIFE = [['rot', K.red], ['blau', K.blue], ['gelb', K.yellow], ['rosa', K.pink]];
const KU_OY = 6;
function kuscheltier(ramp, hoch = 0) {
  const s = new Sprite(20, 20 + KU_OY);
  baer(s, 2, KU_OY - 1, { hop: 2 * hoch, schleife: ramp, breit: 16 });
  return s;
}

// =================================================================== Hand-Ding, Posen, Partikel, Symbol
function teddyHand() {
  // 10×16 (1 HD-px breiter als bisher je Seite, damit die runden Ohren lesbar bleiben); Hand bei (3, 10)
  return new Sprite(10, 16).ascii([
    '.oo....oo.',
    'oaboooobbo',
    'obaaaabbbo',
    'obbbbbbbbo',
    'obgebbgebo',
    'obeebbeebo',
    'ocbllllbco',
    'obbbnnbbdo',
    '.obbbbbdo.',
    '..oooooo..',
    '.obbbbbbo.',
    'obaallbbbo',
    'obalglbbdo',
    'obbllllbdo',
    'obbbbbbddo',
    '.oooooooo.',
  ], { o: 'walnut0', a: 'walnut3', b: 'walnut2', d: 'walnut1', l: 'walnut4', g: 'walnut4', e: 'eye', c: 'cheek', n: 'eye' })
    .set(2, 4, 'eyeHi').set(6, 4, 'eyeHi');
}
function murmel(ramp) {
  const s = new Sprite(4, 4);
  s.ascii(['.ab.', 'bgcb', 'bcdb', '.bb.'], { a: ramp[1], b: ramp[1], c: ramp[2], d: ramp[3], g: 'glint' });
  return s.set(1, 0, ramp[0]).set(2, 3, ramp[0]).set(3, 2, ramp[0]);
}
function tasseHand() {
  const s = new Sprite(8, 4);
  s.part((p) => { p.rect(1, 0, 4, 3, 'porcelain3').rect(1, 0, 4, 1, 'orange1').rect(2, 2, 2, 1, 'pink2'); p.set(5, 1, 'porcelain2'); }, K.porcelain);
  return s;
}
function klebeband() {
  const s = new Sprite(4, 4);
  return s.ascii(['.ab.', 'acdb', 'bddb', '.bb.'], { a: 'porcelain3', b: 'porcelain1', c: 'porcelain4', d: 'steel2' });
}
function pappe(n) {
  const s = new Sprite(4, 4);
  return n === 0
    ? s.ascii(['abbc', 'bbbc', '..dc'], { a: 'birch3', b: 'birch2', c: 'birch1', d: 'birch0' })
    : s.ascii(['aabc', 'abbc', 'dc..'], { a: 'birch4', b: 'birch3', c: 'birch1', d: 'birch0' });
}
function woelkchen() {
  const s = new Sprite(6, 6);
  return s.ascii(['..ab..', '.abbc.', 'abbbbc', 'bbbbcc', '.cccc.'], { a: 'porcelain4', b: 'porcelain3', c: 'porcelain2' }, 0, 0);
}
function tasseIcon() {
  const s = new Sprite(14, 14);
  s.ascii([
    '..s...s.......',
    '...s...s......',
    '..s...s.......',
    '..............',
    '.oooooooooo...',
    '.owwttttttoooo',
    '.owtttttttoo.o',
    '.otttttttto..o',
    '..otttttto.oo.',
    '..otttttttoo..',
    '...otttttto...',
    'oooooooooooooo',
    'oppppppppppppo',
    '.oooooooooooo.',
  ], { s: 'steel3', o: 'teal0', w: 'teal4', t: 'teal2', p: 'pink2' });
  return s;
}

// =================================================================== Blatt
const sheet = new Blatt('spielzeug');

// Eisenbahn
const teile = {
  schienen: schienen(), huegel: huegel(), lok: lok(), blau: wagen(K.blue, 'leer'),
  gelb: Object.fromEntries(FRACHT.map((f) => [f, wagen(K.yellow, f)])),
};
sheet.add(T + 'eisenbahn', eisenbahnGesamt(teile), { logical: [40, 14] });
sheet.add(T + 'eisenbahn.schienen', teile.schienen, { logical: [40, 14] });
sheet.add(T + 'eisenbahn.huegel', teile.huegel, { logical: [40, 14] });
sheet.add(T + 'eisenbahn.lok', teile.lok, { pivot: { x: 0, y: 16 } });
sheet.add(T + 'eisenbahn.wagen.blau', teile.blau, { pivot: { x: 0, y: 12 } });
for (const f of FRACHT) sheet.add(T + `eisenbahn.wagen.gelb.${f}`, teile.gelb[f], { pivot: { x: 0, y: 12 } });

// Murmelbahn
sheet.add(T + 'murmelbahn', murmelbahn(0), { logical: [20, 30] });
[1, 0, -1, 0].forEach((kl, n) => sheet.add(T + `murmelbahn.klingt.${n}`, murmelbahn(kl), { tag: T + 'murmelbahn.klingt', duration: 65, logical: [20, 30] }));

// Teetisch
const TP = { pivot: { x: 0, y: 24 + TEE_OY } };
sheet.add(T + 'teetisch', teetisch(), TP);
for (let n = 0; n < 2; n++) sheet.add(T + `teetisch.giessen.${n}`, teetisch({ giessen: n }), { ...TP, tag: T + 'teetisch.giessen', duration: 125 });
for (let n = 0; n < 2; n++) sheet.add(T + `teetisch.winken.${n}`, teetisch({ arm: n === 0 ? 'oben' : 'unten' }), { ...TP, tag: T + 'teetisch.winken', duration: 167 });
for (let n = 0; n < 3; n++) sheet.add(T + `teetisch.huepfen.${n}`, teetisch({ hasenHub: n + 1 }), { ...TP, tag: T + 'teetisch.huepfen', duration: 80 });

// Puppenwagen
const WP = { pivot: { x: 0, y: 32 + WAGEN_OY } };
sheet.add(T + 'puppenwagen', puppenwagen('teddy'), WP);
for (const tier of TIERE) {
  sheet.add(T + `puppenwagen.${tier}`, puppenwagen(tier), WP);
  [-1, 0, 1, 0].forEach((dy, n) => sheet.add(T + `puppenwagen.${tier}.schaukeln.${n}`, puppenwagen(tier, dy), { ...WP, tag: T + `puppenwagen.${tier}.schaukeln`, duration: 157 }));
  [-1, 0, 1, 0].forEach((dy, n) => sheet.add(T + `puppenwagen.${tier}.hopp.${n}`, puppenwagen(tier, dy, 1), { ...WP, tag: T + `puppenwagen.${tier}.hopp`, duration: 157 }));
}

// Kreisel
const KP = { pivot: { x: KR_OX, y: 20 } };
sheet.add(T + 'kreisel', kreiselLiegt(KREISEL_P[0]), KP);
KREISEL_P.forEach((pal, f) => {
  sheet.add(T + `kreisel.farbe${f}.liegt`, kreiselLiegt(pal), KP);
  for (let n = 0; n < 6; n++) sheet.add(T + `kreisel.farbe${f}.dreht.${n}`, kreiselDreht(pal, n >> 1, 0, n & 1), { ...KP, tag: T + `kreisel.farbe${f}.dreht`, duration: 250 });
  for (let n = 0; n < 6; n++) sheet.add(T + `kreisel.farbe${f}.eiert.${n}`, kreiselDreht(pal, n >> 1, n & 1 ? 1 : -1, -1), { ...KP, tag: T + `kreisel.farbe${f}.eiert`, duration: 250 });
});

// Bagger
for (const nacht of [false, true]) {
  const N = nacht ? '.nacht' : '';
  sheet.add(T + 'bagger' + N, bagger(1, { nacht }), { logical: [24, 12] });
  sheet.add(T + 'bagger.graben' + N, bagger(2, { nacht }), { logical: [24, 12] });
  sheet.add(T + 'bagger.tragen' + N, bagger(1, { voll: true, nacht }), { logical: [24, 12] });
  for (let n = 0; n < 2; n++) sheet.add(T + `bagger.kippen${N}.${n}`, bagger(0, { riesel: n, nacht }), { tag: T + `bagger.kippen${N}`, duration: 167, logical: [24, 12] });
}
['klein', 'mittel', 'gross'].forEach((h, i) => sheet.add(T + `bagger.haufen.${h}`, haufen(i + 1), { logical: [24, 12] }));

// Rakete
sheet.add(T + 'rakete', rakete(4, 0), { logical: [20, 32] });
['pappe', 'karton', 'spitze', 'flossen'].forEach((n, st) => sheet.add(T + `rakete.${n}`, rakete(st), { logical: [20, 32] }));
for (const nacht of [false, true]) MUSTER.forEach((m, i) => sheet.add(T + `rakete.fertig.${m}${nacht ? '.nacht' : ''}`, rakete(4, i, nacht), { logical: [20, 32] }));

// Kuscheltier
const KUP = { pivot: { x: 0, y: 20 + KU_OY } };
sheet.add(T + 'kuscheltier', kuscheltier(K.red), KUP);
for (const [name, ramp] of SCHLEIFE) {
  sheet.add(T + `kuscheltier.${name}`, kuscheltier(ramp), KUP);
  for (let n = 0; n < 3; n++) sheet.add(T + `kuscheltier.${name}.huepft.${n}`, kuscheltier(ramp, n + 1), { ...KUP, tag: T + `kuscheltier.${name}.huepft`, duration: 80 });
}

// Hand-Ding, Posen, Partikel, Symbol
sheet.add('item.' + T + 'teddy', teddyHand(), { pivot: { x: 3, y: 10 } });
sheet.add('pose.' + T + 'murmeln.over', murmel(K.blue), { pivot: { x: 0, y: 4 } });
sheet.add('pose.' + T + 'tee.over', tasseHand(), { pivot: { x: 2, y: 4 } });
sheet.add('pose.' + T + 'raketenspiel.over', klebeband(), { pivot: { x: 0, y: 4 } });
MURMEL.forEach((r, n) => sheet.add('p.' + T + `murmel.${n}`, murmel(r), { pivot: { x: 0, y: 0 } }));
for (let n = 0; n < 2; n++) sheet.add('p.' + T + `pappe.${n}`, pappe(n), { pivot: { x: 0, y: 0 } });
sheet.add('p.' + T + 'woelkchen', woelkchen(), { pivot: { x: 2, y: 2 } });
sheet.add('icon.' + T + 'tasse', tasseIcon());

sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview();
