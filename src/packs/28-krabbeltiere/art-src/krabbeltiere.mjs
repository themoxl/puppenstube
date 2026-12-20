// HD-Grafik für das Pack „Krabbeltiere & Insektenhotel“ (src/packs/28-krabbeltiere.js), plan/04 H2 Teil 1.
// Start: node src/packs/28-krabbeltiere/art-src/krabbeltiere.mjs [--vorschau]  -> art/krabbeltiere.png + .json
// Erste Fassung = HD-Nachbau des heutigen Bildes (gleiche Silhouette, Rampenmitte = heutige Farbe), nur Palette.
// Alle Tierchen schauen nach rechts; die Laufzeit spiegelt (flip) bei Blickrichtung links.
//
// Frame-Name → Herkunft (Pack-Code)                                  Größe HD    Pivot
// ---- Typen (Anker unten links = objRect, sofern kein Pivot genannt)
// krabbeltiere:insektenhotel                hotelDraw, Sommer, gaeste 0       32×52
// krabbeltiere:insektenhotel.winter         hotelDraw winter(S): Schnee auf dem Dach
// krabbeltiere:insektenhotel.gast.<art>.<n> Gäste (HOTELGAST: biene/marienkaefer/rosenkaefer), Blick
//                                           (S.time*0.7+i)%2 → n 0/1 (Tag), Fach-Overlay  7×11  (0,4) = Fach oben links
// krabbeltiere:insektenhotel.gast.<art>.raus.<n>  s.open>0: Gast schaut weiter heraus (-2 px), Biene mit Flügel
// krabbeltiere:insektenhotel.gast.schlaf    Winter: Gast schläft (Äuglein zu)
//                                           Fächer (HD, oben links): x 4/12/20, y 13/21 → Gast i: x[i%3], y[i<3?0:1]
// krabbeltiere:wildblumen                   wieseDraw, Sommer, still             48×20
// krabbeltiere:wildblumen.wackeln.<0-3>     s.wiggle>0: Blumen wiegen (sin(S.time*20+i)), Tag
// krabbeltiere:wildblumen.winter            winter(S): nur grüne Knospen
// krabbeltiere:wildblumen.winter.wackeln.<0-3>
//                                           (Regenwurm s.wurm>0 = Overlay tier.krabbeltiere:regenwurm.<n> bei x+11 logisch)
// krabbeltiere:fliederbusch[.links|.rechts] fliederDraw Sommer; sw = Wiegen (−1/0/+1 logisch, auch wiggle) 36×44
// krabbeltiere:fliederbusch.herbst[...]     Herbst: nur zwei Rispen
// krabbeltiere:fliederbusch.winter[...]     Winter: Schnee, keine Rispen
// krabbeltiere:fliederbusch.falter.<farbe>.<0|1>  ruhender Falter auf der Rispe (Farbe = hashId(o.id)%4:
//                                           gelb/rosa/blau/orange), Tag & nicht Herbst      10×6   (4,6) = logisch (x+7+sw, y+1)
// krabbeltiere:ameisenhuegel                huegelBild ohne Ameisen               32×20
// krabbeltiere:ameisenhuegel.winter         Schnee auf dem Hügel
// krabbeltiere:ameisenhuegel.vorschau       huegelThumb (Katalog: Hügel, Ameisenstraße, Krümel)   48×24
// krabbeltiere:schnecke                     schneckeDraw, schaut nach rechts (s.dir<0 → flip)    24×20
// krabbeltiere:schnecke.kriecht.<0|1>       Fühler wippen (S.time*1.2)%2, Tag `krabbeltiere:schnecke.kriecht`
// krabbeltiere:schnecke.versteckt           s.open>0: ins Haus zurückgezogen
// krabbeltiere:schnecke.winter              Winter: im Haus, Schnee auf dem Haus
// krabbeltiere:schnecke.spur                Glitzerspur, Kachel 5 logisch breit (Code kachelt bis 24 px)  10×2
// krabbeltiere:becherlupe                   lupeDraw (Marienkäfer, Tag)          20×20
// krabbeltiere:becherlupe.<art>.<k>         s.v → BECHER-Art (marienkaefer/ameise/regenwurm/rosenkaefer), k = (S.time*2)%3
// krabbeltiere:becherlupe.schnecke          Schnecke im Becher (ruht)
// krabbeltiere:becherlupe.nacht.<art>.<k>, krabbeltiere:becherlupe.nacht.schnecke   night: Glas glassNight
// ---- Hand-Ding, Posen, Partikel, Symbol
// item.krabbeltiere:lupe                    items[ITEM_LUPE].draw                10×12  griff (2,12) = F.handR
// pose.krabbeltiere:gucken.over.<0|1>       Marienkäfer krabbelt auf der Hand (F.t*2)%2     8×4    (0,4) = F.handR
// pose.krabbeltiere:zeigen.over             Marienkäfer auf der Hand                        6×4    (0,4) = F.handR
// pose.krabbeltiere:staunen.over.<0|1>      Falter (rosa) auf der erhobenen linken Hand    10×8   (4,8) = F.handL
// p.krabbeltiere:kaefer.<0|1>               Partikel PT_KAEFER (Flügelschlag)               8×6    (2,2)
// p.krabbeltiere:kruemel                    Partikel PT_KRUEMEL                             4×4    (1,1)
// p.krabbeltiere:glitzer.<0|1>              Partikel PT_GLITZER                             6×6    (2,2)
// icon.krabbeltiere:marienkaefer            icons[IC_KAEFER] (Ring-Symbol)                 14×14
// ---- Großansicht (Lupenblase, Album-Sticker) – gross(A, a, x, y, t, g), 16×10 logisch
// krabbeltiere:gross.<art>                  marienkaefer, rosenkaefer, schnecke, ameise      32×20
// krabbeltiere:gross.biene.<0|1>            flap (t*3)%2
// krabbeltiere:gross.schmetterling.<farbe>.<0|1>   Farbe (t*0.5)%4, flap
// krabbeltiere:gross.regenwurm.<0|1>        Schlängeln (t*2)%2
// krabbeltiere:gross.<art>.grau             g=true: noch nicht gefunden (grau)
// krabbeltiere:sticker.<art>[.grau]         stickerZeichner (Album, 16×16 mit Rand)         32×32
// krabbeltiere:lupenblick                   zeichneBlasen: Blase mit Zipfel                  44×38  (2,2) = (bx,by); Großansicht bei +2/+2 HD
// ---- Freie Tierchen (Render-Hooks zeichneTierchen), Pivot = (r.x, r.y) gerundet
// tier.krabbeltiere:marienkaefer.sitzt      MK sitzt/krabbelt                                8×4    (2,4)
// tier.krabbeltiere:marienkaefer.fliegt.<0|1>  MK fliegt, Flügel flap (t*6)%2                8×8    (2,8)
// tier.krabbeltiere:biene.fliegt.<0|1>      BI (Flügel schlagen immer)                      10×10  (4,10)
// tier.krabbeltiere:biene.sitzt             BI sitzt, Flügel angelegt
// tier.krabbeltiere:schmetterling.<farbe>.fliegt.<0|1>  SF offen/zu (Farbe = s*4)            14×12  (6,12)
// tier.krabbeltiere:schmetterling.<farbe>.sitzt         SF sitzt (Flügel zu)
// tier.krabbeltiere:regenwurm.<0-3>         WURM schaut heraus, Höhe hh 1..4                 6×10   (2,10)
// tier.krabbeltiere:ameise.hin.<0|1>, tier.krabbeltiere:ameise.zurueck.<0|1>  Ameisenstraße (huegelBild),
//                                           zurück mit Krümel                                8×4 / 8×6 (3,h)
// Code bleibt: Glitzerspur-Länge, Ameisen-Positionen, Wiegen-Versatz, Blasen-Inhalt, Funkeln bei wiggle.
// Themenfarben (A.theme gras/laub) sind hier feste grass/green-Rampen (KEY-Rampen gibt es in tools/pixel noch nicht).
import { Sprite, RAMPS, hd, lum, rampOf } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const R = RAMPS;
const ID = 'krabbeltiere';
const T = (n) => `${ID}:${n}`;
const DUNKEL = R.hairBlack;          // Köpfe, Beine, Streifen (Mitte = ink)
const ROT = R.red, GELB = R.yellow, ROSEN = R.teal, HOLZ = R.wood, BIRKE = R.birch, NUSS = R.walnut;
const ERDE = R.soil, GLAS = R.glass, LILA = R.lilac, LAUB = R.green, GRAS = R.grass, SAND = R.sand;
const DACH = R.roof, SCHNEE = R.porcelain, WURM = R.pink, GRAU = R.steel, AMEISE = R.brick;
const FALTER = { gelb: R.yellow, rosa: R.pink, blau: R.blue, orange: R.orange };
const FARBEN = Object.keys(FALTER);

// Doppelpunkte sind in Frame-Namen erlaubt (plan/04 §2.3), der SheetBuilder prüft sie noch zu streng.
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '__'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}

// ASCII-Stempel: Ziffern 0-4 = Rampentöne, dazu feste Zeichen.
function asc(s, rows, ramp, ox = 0, oy = 0, extra = {}) {
  const leg = {
    0: ramp[0], 1: ramp[1], 2: ramp[2], 3: ramp[3], 4: ramp[4],
    k: DUNKEL[2], K: DUNKEL[1], w: 'eyeHi', c: 'cheek', g: GLAS[1], h: GLAS[3], i: GLAS[4], ...extra,
  };
  return s.ascii(rows, leg, ox, oy);
}
const mirror = (rows) => rows.map((r) => r + [...r].reverse().join(''));

// ============================================================ Insektenhotel 16×26
const FX = [4, 12, 20], FY = [13, 21];
const FACH = ['bambus', 'zapfen', 'holz', 'stroh', 'dunkel', 'hell'];

function tube(s, x, y) {
  s.set(x + 1, y, BIRKE[3]).set(x, y + 1, BIRKE[3]).set(x + 2, y + 1, BIRKE[1]).set(x + 1, y + 2, BIRKE[1]);
  s.set(x + 1, y + 1, NUSS[0]);
}
function hole(s, x, y) {
  s.rect(x, y, 2, 2, NUSS[1]).set(x, y, NUSS[0]);
}
function fach(s, cx, cy, art) {
  if (art === 'bambus') {
    s.rect(cx, cy, 7, 7, NUSS[1]);
    for (const [tx, ty] of [[0, 0], [4, 0], [0, 4], [4, 4], [2, 2]]) tube(s, cx + tx, cy + ty);
  } else if (art === 'zapfen') {
    s.rect(cx, cy, 7, 7, NUSS[0]);
    s.ellipse(cx + 3, cy + 3.5, 2.6, 3.2, NUSS[2]);
    s.pattern(cx, cy, 7, 7, NUSS[1], { kind: 'diamonds', step: 3, only: NUSS[2] });
    s.set(cx + 2, cy + 1, NUSS[3]).set(cx + 3, cy, NUSS[3]).set(cx + 1, cy + 3, NUSS[3]);
  } else if (art === 'holz' || art === 'hell') {
    s.rect(cx, cy, 7, 7, HOLZ[3]);
    const pos = art === 'holz' ? [[1, 1], [4, 2], [1, 4], [4, 5]] : [[2, 1], [4, 4], [1, 4]];
    for (const [hx, hy] of pos) hole(s, cx + hx, cy + hy);
    s.set(cx + 6, cy + 1, HOLZ[4]);
  } else if (art === 'stroh') {
    s.rect(cx, cy, 7, 7, SAND[2]);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) {
      if ((i + 2 * j) % 3 === 0) s.set(cx + i, cy + j, SAND[1]);
      else if ((i + 2 * j) % 5 === 1) s.set(cx + i, cy + j, SAND[3]);
    }
  } else {
    s.rect(cx, cy, 7, 7, HOLZ[1]);
    for (const [hx, hy] of [[1, 1], [4, 1], [1, 4], [4, 4]]) hole(s, cx + hx, cy + hy);
  }
  s.rect(cx, cy, 7, 1, NUSS[1]);                        // Schatten unter der Leiste
}

function hotel({ winter = false } = {}) {
  const s = hd(16, 26);
  // Pfahl und Fußbrett
  s.part((p) => p.rect(14, 30, 4, 18, HOLZ[2]).rect(14, 30, 1, 18, HOLZ[3]).rect(17, 30, 1, 18, HOLZ[1]), HOLZ);
  s.part((p) => p.rect(10, 49, 12, 2, HOLZ[2]).rect(10, 49, 12, 1, HOLZ[3]).rect(21, 49, 1, 2, HOLZ[1]), HOLZ);
  // Kasten mit sechs Fächern
  s.box(2, 10, 28, 20, HOLZ);
  s.rect(11, 12, 1, 16, HOLZ[1]).rect(19, 12, 1, 16, HOLZ[1]).rect(3, 20, 25, 1, HOLZ[1]);
  FACH.forEach((art, i) => fach(s, FX[i % 3], FY[i < 3 ? 0 : 1], art));
  // Dach (gestuft wie heute, mit Schindeln)
  s.part((p) => {
    for (let y = 1; y <= 9; y++) {
      const hw = Math.round(6 + ((y - 1) * 9) / 8), x0 = 16 - hw, x1 = 15 + hw;
      p.rect(x0, y, x1 - x0 + 1, 1, DACH[2]);
      p.set(x0, y, DACH[3]).set(x1, y, DACH[1]);
      if (y === 4 || y === 7) p.rect(x0 + 1, y, x1 - x0 - 1, 1, DACH[1]);
      else if (y < 9) for (let x = x0 + 2 + (y % 2) * 2; x < x1 - 1; x += 4) p.set(x, y, DACH[1]);
    }
    p.rect(10, 1, 12, 1, DACH[3]).rect(11, 1, 3, 1, DACH[4]);
    p.rect(1, 9, 30, 1, DACH[1]);
  }, DACH);
  s.rect(3, 11, 25, 1, HOLZ[1]);                        // Schatten unter dem Dach
  if (winter) {
    s.part((p) => {
      p.rrect(9, 0, 14, 3, SCHNEE[3], 1).rect(12, 3, 5, 1, SCHNEE[3]);
      p.rrect(2, 5, 8, 2, SCHNEE[3], 1).rrect(22, 5, 8, 2, SCHNEE[3], 1);
      p.rect(10, 2, 12, 1, SCHNEE[2]).set(13, 3, SCHNEE[2]).rect(3, 6, 6, 1, SCHNEE[2]).rect(23, 6, 6, 1, SCHNEE[2]);
    }, SCHNEE[1]);
  }
  return s;
}

// Gast im Fach: Köpfchen mit großen Augen (n = Blick), raus = weiter heraus
function gast(art, n, raus) {
  const s = new Sprite(7, 11);
  const oy = raus ? 0 : 4;
  const ramp = art === 'biene' ? GELB : art === 'rosenkaefer' ? ROSEN : ROT;
  if (art === 'biene' && raus) {
    s.part((p) => p.rect(0, 0, 2, 2, GLAS[3]).rect(5, 0, 2, 2, GLAS[3]).set(0, 0, GLAS[4]).set(5, 0, GLAS[4]), null);
  }
  s.part((p) => {
    p.rrect(0, oy + 2, 7, 5, ramp[2], 2);
    p.rect(1, oy + 2, 3, 1, ramp[3]).set(1, oy + 2, ramp[4]);
    p.rect(1, oy + 6, 5, 1, ramp[1]);
    if (art === 'biene') p.set(1, oy + 1, DUNKEL[2]).set(5, oy + 1, DUNKEL[2]).rect(0, oy + 6, 7, 1, DUNKEL[2]);
    if (art === 'marienkaefer') p.set(0, oy + 3, DUNKEL[2]).set(6, oy + 3, DUNKEL[2]);
    const ex = 1 + n;
    p.eye(ex, oy + 3, { w: 2, h: 2 }).eye(ex + 3, oy + 4 - 1, { w: 2, h: 2 });
    if (art !== 'biene') p.set(n ? 1 : 5, oy + 5, 'cheek');
  }, null);
  return s;
}
function gastSchlaf() {
  const s = new Sprite(7, 11);
  s.rect(1, 7, 2, 1, 'inkSoft').rect(4, 7, 2, 1, 'inkSoft').set(0, 6, 'inkSoft').set(6, 6, 'inkSoft');
  return s;
}

// ============================================================ Wildblumen 24×10
const BLUETE = [R.cream, R.blue, R.red, R.yellow, R.lilac];
const MITTE = [GELB[2], R.cream[3], DUNKEL[2], R.orange[2], GELB[2]];
const BLUETE_Y = [2, 0, 3, 1, 2];

function blume(s, cx, cy, i) {
  const r = BLUETE[i], base = r === R.cream ? r[3] : r[2];
  s.part((p) => {
    for (const [dx, dy] of [[0, -2], [2, 0], [0, 2], [-2, 0]]) p.circle(cx + dx, cy + dy, 1.3, base);
    p.set(cx - 1, cy - 3, r[4]).set(cx - 3, cy - 1, r[4]).set(cx + 2, cy + 2, r[1]).set(cx + 1, cy + 3, r[1]);
    p.rect(cx - 1, cy - 1, 2, 2, MITTE[i]).set(cx - 1, cy - 1, i === 2 ? DUNKEL[3] : 'yellow4');
  }, r[0]);
}

function wiese({ winter = false, sw = [0, 0, 0, 0, 0] } = {}) {
  const s = hd(24, 10);
  // Grasbüschel
  s.part((p) => {
    p.rrect(0, 15, 48, 5, GRAS[2], 2);
    p.rect(2, 14, 44, 1, GRAS[2]);
    p.rect(1, 18, 46, 2, GRAS[1]).rect(3, 15, 40, 1, GRAS[3]);
  }, GRAS[0]);
  for (let i = 0; i < 9; i++) {                         // Halme
    const x = 2 + i * 5 + (i % 2), hgt = 4 + ((i * 3) % 4);
    s.rect(x, 15 - hgt, 1, hgt, i % 2 ? GRAS[3] : GRAS[2]).set(x + 1, 14 - Math.floor(hgt / 2), GRAS[1]);
  }
  for (let i = 0; i < 5; i++) {
    const bx = 6 + 9 * i, cy = 2 * BLUETE_Y[i] + 4, hx = Math.min(43, bx + 2 * sw[i]);
    s.line(bx, 15, hx, cy + 2, LAUB[1]);
    s.set(bx + 1, 12, LAUB[2]).set(bx + 2, 11, LAUB[3]);
    if (winter) {
      s.part((p) => p.ellipse(hx, cy + 2, 1.2, 1.8, GRAS[3]).set(hx - 1, cy + 1, GRAS[4]), GRAS[1]);
      continue;
    }
    blume(s, hx, cy, i);
  }
  return s;
}
// Wiegen beim Antippen: sw_i = round(sin(S.time*20 + i)), vier Phasen
const WACKELN = [0, 1, 2, 3].map((q) => [0, 1, 2, 3, 4].map((i) => Math.round(Math.sin((q * Math.PI) / 2 + i))));

// ============================================================ Fliederbusch 18×22
const RISPE_X = [2, 6, 10, 14], RISPE_Y = [5, 1, 3, 6];

function busch({ saison = 'sommer', sw = 0 } = {}) {
  const s = hd(18, 22);
  const d = 2 * sw;
  s.part((p) => {                                       // Stamm mit Ästen
    p.rect(16, 28, 4, 16, HOLZ[2]).rect(16, 28, 1, 16, HOLZ[3]).rect(19, 28, 1, 16, HOLZ[1]);
    p.line(16, 31, 12 + d, 27, HOLZ[1]).line(19, 30, 23 + d, 27, HOLZ[1]);
  }, HOLZ);
  s.part((p) => {                                       // Laubkrone aus Kugeln
    for (const [cx, cy, r] of [[9, 24, 6.5], [15, 19, 6.5], [22, 19, 6.5], [27, 24, 6], [18, 26, 7.5], [11, 28, 5], [25, 28, 5]]) {
      p.circle(cx + d, cy, r, LAUB[2]);
    }
    p.shadeShape(LAUB[2], LAUB, { depth: 2, highlight: 1 });
    for (let y = 12; y < 36; y++) for (let x = 0; x < 36; x++) {   // Blätterbögen, oben links hell
      if (p.get(x, y) !== LAUB[2] || p.get(x + 1, y) !== LAUB[2]) continue;
      const h = (Math.imul(x - d + 3, 374761393) ^ Math.imul(y + 5, 668265263)) >>> 0, hell = x - d + y < 42;
      if (h % 13 === 0) p.set(x, y, hell ? LAUB[3] : LAUB[1]).set(x + 1, y, hell ? LAUB[3] : LAUB[1]).set(x, y + 1, hell ? LAUB[2] : LAUB[1]);
      else if (h % 29 === 7 && hell) p.set(x, y, LAUB[4]);
    }
  }, LAUB);
  if (saison === 'winter') {
    s.part((p) => {
      p.ellipse(17 + d, 15, 10, 2, SCHNEE[3]).ellipse(7 + d, 17, 5, 1.5, SCHNEE[3]).ellipse(28 + d, 17, 5, 1.5, SCHNEE[3]);
      p.rect(9 + d, 16, 16, 1, SCHNEE[2]);
    }, SCHNEE[1]);
    return s;
  }
  for (let i = 0; i < 4; i++) {
    if (saison === 'herbst' && i % 2) continue;
    const px = [3, 10, 18, 25][i] + d, py = 2 * RISPE_Y[i];   // RISPE_X 2/6/10/14, etwas eingerückt (Wiegen ±2)
    s.part((p) => {
      p.rect(px + 3, py, 1, 2, LILA[2]);
      for (let k = 0; k < 5; k++) p.circle(px + 3, py + 2 + 2 * k, 0.8 + 0.55 * k, LILA[2]);
      p.shadeShape(LILA[2], LILA, { depth: 1, highlight: 1 });
      for (let y = py; y < py + 14; y++) for (let x = px; x < px + 7; x++) {
        if (p.get(x, y) === LILA[2] && (x + 3 * y) % 5 === 0) p.set(x, y, LILA[3]);
      }
      p.set(px + 3, py, LILA[4]).set(px + 2, py + 4, LILA[4]).set(px + 1, py + 8, LILA[4]);
    }, LILA);
  }
  return s;
}

// ============================================================ Falter (klein)
const FALTER_OFFEN_14 = mirror([
  '.......', '.......', '.......',
  '.....k.',
  '.00...k',
  '03340.k',
  '034220k',
  '022210k',
  '.0210.k',
  '..00..k',
  '.......', '.......',
]);
const FALTER_ZU_14 = mirror([               // Flügel zusammengeklappt über dem Körper
  '....000', '...0341', '...0321', '...0221', '....021', '.....0k',
  '......k', '......k', '.......', '.......', '.......', '.......',
]);
function falterKlein(ramp, offen) {
  const s = new Sprite(14, 12);
  asc(s, offen ? FALTER_OFFEN_14 : FALTER_ZU_14, ramp);
  return s;
}
// Rastender Falter (Flieder, Staunen): 10 breit, Körper Spalten 4-5
const FALTER_RAST = {
  offen: mirror(['.....', '...k.', '03..k', '0342k', '0220k', '.00.k']),
  zu: mirror(['..000', '.0341', '.0321', '..021', '...0k', '....k']),
};
function falterRast(ramp, offen, h = 6) {
  const s = new Sprite(10, h);
  asc(s, offen ? FALTER_RAST.offen : FALTER_RAST.zu, ramp);
  return s;
}

// ============================================================ Ameisenhügel 16×10
function huegel({ winter = false } = {}) {
  const s = hd(16, 10);
  s.part((p) => {                                       // Kiefernzweig
    p.rect(20, 1, 2, 8, HOLZ[1]).set(20, 1, HOLZ[2]);
  }, null);
  s.rect(17, 2, 2, 1, LAUB[1]).rect(16, 3, 2, 1, LAUB[0]).rect(22, 4, 2, 1, LAUB[1]).rect(23, 5, 2, 1, LAUB[0]).set(19, 3, LAUB[1]).set(22, 5, LAUB[0]);
  s.part((p) => {
    p.ellipse(15.5, 20, 15.6, 11.5, ERDE[2]);
    p.rect(0, 20, 32, 4, null);
    p.shadeShape(ERDE[2], ERDE, { depth: 2, highlight: 1 });
    p.rect(0, 18, 32, 2, ERDE[1]);
    p.rect(8, 11, 6, 2, ERDE[3]).rect(9, 10, 3, 1, ERDE[4]);
    for (const [x, y] of [[12, 13], [20, 11], [6, 15], [24, 15], [16, 9], [27, 17], [4, 17], [18, 15]]) p.rect(x, y, 2, 1, BIRKE[1]);
    p.set(10, 15, 'stone3').set(22, 13, 'stone3');
    p.rect(14, 15, 4, 4, DUNKEL[1]).rect(15, 14, 2, 1, DUNKEL[1]).rect(14, 18, 4, 1, ERDE[0]).set(14, 15, ERDE[1]).set(17, 15, ERDE[1]);
  }, ERDE[0]);
  if (winter) {
    s.part((p) => {
      p.ellipse(15.5, 9.5, 8, 1.6, SCHNEE[3]).ellipse(9, 12, 3, 1, SCHNEE[3]);
      p.rect(9, 10, 13, 1, SCHNEE[2]);
    }, SCHNEE[1]);
  }
  return s;
}

const AMEISE_KLEIN = {
  hin0: ['.......a', '.cb..cb.', 'bbbabbb.', '.a.a.a..'],
  hin1: ['.......a', '.cb..cb.', 'bbbabbb.', '..a.a.a.'],
};
function ameise(zurueck, n) {
  const s = new Sprite(8, zurueck ? 6 : 4);
  const leg = { a: NUSS[0], b: NUSS[1], c: NUSS[2] };
  s.ascii(n ? AMEISE_KLEIN.hin1 : AMEISE_KLEIN.hin0, leg, 0, zurueck ? 2 : 0);
  if (zurueck) s.rect(3, 0, 3, 2, SAND[3]).set(5, 1, SAND[1]).set(3, 0, SAND[4]);
  return s;
}
function kruemel() {
  const s = new Sprite(4, 4);
  s.rect(1, 0, 2, 4, SAND[3]).rect(0, 1, 4, 2, SAND[3]).set(1, 1, SAND[4]).set(2, 2, SAND[1]).set(3, 2, SAND[1]).set(2, 3, SAND[1]);
  return s;
}

function huegelVorschau() {
  const s = new Sprite(48, 24);
  s.blit(huegel(), 0, 4);
  s.blit(kruemel(), 40, 19).blit(kruemel(), 43, 20);
  const pos = [[22, 0, 0], [28, 1, 1], [34, 0, 0], [26, 0, 1]];
  for (const [x, back, n] of pos) {
    const a = ameise(!!back, n);
    if (back) a.flipX();
    s.blit(a, x, 24 - a.h);
  }
  return s;
}

// ============================================================ Schnecke 12×10
function schnecke({ wip = 0, versteckt = false, winter = false } = {}) {
  const s = hd(12, 10);
  if (!versteckt) {
    s.part((p) => {                                     // Fuß und Hals
      p.rrect(1, 14, 22, 5, BIRKE[3], 2);
      p.rrect(17, 8, 6, 10, BIRKE[3], 2);
      p.rect(2, 17, 20, 1, BIRKE[2]).rect(21, 10, 1, 7, BIRKE[2]);
      p.rect(18, 9, 2, 1, BIRKE[4]).rect(3, 14, 10, 1, BIRKE[4]);
    }, BIRKE[0]);
    const y0 = 2 * wip;
    s.line(19, 8, 18, 3 + y0, BIRKE[1]).line(21, 8, 22, 2 + y0, BIRKE[1]);   // Fühler
    s.rect(17, 2 + y0, 2, 2, 'eye').set(17, 2 + y0, 'eyeHi');
    s.rect(21, 1 + y0, 2, 2, 'eye').set(21, 1 + y0, 'eyeHi');
    s.rect(21, 12, 2, 1, 'cheek').rect(19, 14, 2, 1, BIRKE[0]);
  } else {
    s.part((p) => p.rrect(3, 15, 15, 4, BIRKE[2], 1).rect(4, 15, 12, 1, BIRKE[3]), BIRKE[0]);
  }
  s.part((p) => {                                       // Haus mit Spirale
    p.ellipse(10.5, 9.5, 6.8, 6.2, HOLZ[2]);
    p.shadeShape(HOLZ[2], HOLZ, { depth: 2, highlight: 1 });
    p.ellipse(10.5, 9.5, 4, 3.6, HOLZ[1]);
    p.ellipse(10.5, 9.5, 3, 2.6, HOLZ[2]);
    p.ellipse(10, 10, 1.4, 1.2, HOLZ[1]);
    p.set(10, 10, HOLZ[2]).rect(13, 8, 2, 2, HOLZ[2]);
    p.rect(6, 5, 3, 1, HOLZ[4]).set(5, 6, HOLZ[4]);
  }, HOLZ);
  if (winter) {
    s.part((p) => p.ellipse(10, 3.5, 4.5, 1.2, SCHNEE[3]).rect(7, 4, 7, 1, SCHNEE[2]), SCHNEE[1]);
  }
  return s;
}
function spur() {
  const s = new Sprite(10, 2);
  s.rect(0, 0, 10, 1, GLAS[3]).rect(0, 1, 10, 1, GLAS[2]).set(2, 0, 'eyeHi');
  return s;
}

// ============================================================ Becherlupe 10×10
const BECHER_ARTEN = ['marienkaefer', 'ameise', 'regenwurm', 'rosenkaefer'];
function becherTier(s, art, k) {
  const x = 6 + 2 * k, y = 12;
  if (art === 'marienkaefer' || art === 'rosenkaefer') {
    const r = art === 'marienkaefer' ? ROT : ROSEN;
    asc(s, ['.00..', '0340.', '0k2KK', '.00KK'].map((row) => (art === 'rosenkaefer' ? row.replace('k', '2') : row)), r, x, y);
  } else if (art === 'ameise') {
    s.ascii(['.......', '.cb..cb', 'bbbabbb', '.a.a.a.'], { a: NUSS[0], b: NUSS[1], c: NUSS[2] }, x - 1, y);
  } else if (art === 'regenwurm') {
    const wy = k === 1 ? 0 : 1;
    asc(s, ['..344', '3221w', '2112c'], WURM, x - 1, y + wy);
  }
}
function becher({ art = 'marienkaefer', k = 0, nacht = false } = {}) {
  const s = hd(10, 10);
  const glas = nacht ? 'glassNight' : GLAS[3];
  s.part((p) => {
    p.rrect(3, 6, 14, 13, glas, 2);
    p.rect(4, 16, 12, 2, LAUB[2]).rect(5, 16, 4, 1, LAUB[3]).rect(11, 17, 4, 1, LAUB[1]);   // Blatt am Boden
    p.rect(4, 8, 1, 7, nacht ? R.night[3] : GLAS[4]).rect(6, 8, 1, 3, nacht ? R.night[3] : GLAS[4]);
  }, GLAS[0]);
  if (art === 'schnecke') {
    s.part((p) => p.rect(9, 14, 6, 2, BIRKE[3]).set(14, 13, BIRKE[1]).set(13, 12, BIRKE[1]), BIRKE[0]);
    s.part((p) => p.ellipse(9, 13, 2.4, 2.2, HOLZ[2]).set(9, 13, HOLZ[1]).set(8, 12, HOLZ[4]), HOLZ);
  } else becherTier(s, art, k);
  s.set(4, 8, nacht ? 'lamp3' : 'eyeHi').set(4, 9, nacht ? 'lamp3' : 'eyeHi');
  s.part((p) => {                                       // Deckel mit Luftlöchern
    p.rrect(1, 2, 18, 4, LAUB[2], 1);
    p.rect(2, 2, 16, 1, LAUB[3]).set(3, 2, LAUB[4]).rect(2, 5, 16, 1, LAUB[1]);
    p.set(6, 3, LAUB[0]).set(10, 3, LAUB[0]).set(14, 3, LAUB[0]);
    p.rect(7, 0, 6, 2, LAUB[1]).set(8, 0, LAUB[2]);
  }, LAUB);
  return s;
}

// ============================================================ Hand-Ding Lupe (10×12, Griff (2,12))
function itemLupe() {
  const s = new Sprite(10, 12);
  s.part((p) => {
    p.rrect(1, 3, 8, 8, GLAS[3], 1);
    p.rect(2, 4, 1, 4, GLAS[4]).set(2, 4, 'eyeHi');
    p.rect(4, 7, 3, 2, ROT[2]).set(4, 7, ROT[3]).set(7, 8, DUNKEL[2]).set(5, 8, DUNKEL[2]);
  }, GLAS[0]);
  s.part((p) => p.rect(1, 1, 8, 2, LAUB[2]).rect(1, 1, 8, 1, LAUB[3]).rect(3, 0, 4, 1, LAUB[1]), LAUB);
  return s;
}

// ============================================================ Marienkäfer klein (Hand, Partikel, frei)
const MK6 = ['.000..', '04320.', '0k22Kw', '.011KK'];
const MK8 = ['.0000...', '043320..', '0k22k2Kw', '.01111KK'];
function mkKlein(rows, w, h, ox = 0, oy = 0, ramp = ROT) {
  const s = new Sprite(w, h);
  asc(s, rows, ramp, ox, oy);
  return s;
}
function mkFliegt(flap) {
  const s = mkKlein(MK8, 8, 8, 0, 4);
  const wing = flap ? ['.ih..ih.', 'hhg.hhg.', '.g...g..'] : ['.ih..ih.', 'hhg.hhg.'];
  asc(s, wing, ROT, 0, flap ? 0 : 2);
  return s;
}
function kaeferPartikel(f) {
  const s = new Sprite(8, 6);
  asc(s, ['.0000.', '043320', '0k22KK', '.0110.'], ROT, 0, 2);
  asc(s, f ? ['hi....', 'gh....'] : ['....ih', '....hg'], ROT, 0, 0);
  return s;
}
function glitzer(n) {
  const s = new Sprite(6, 6);
  if (n === 0) s.sparkle(2, 2, 'eyeHi', 1, GLAS[3]).set(4, 4, GLAS[3]);
  else s.sparkle(2, 2, 'eyeHi', 2, GLAS[3]).set(4, 4, GLAS[2]).set(2, 2, 'eyeHi');
  return s;
}

// ============================================================ Biene klein
const BIENE_KOERPER = ['.03k3k0KK.', '032k2k2KwK', '021k2k1KKK', '.00k0k0KK.'];
const BIENE_FL = [
  ['..ii.ii...', '.ihhihhg..', '..hgghg...', '...g.g....'],
  ['..........', '..........', '.ii.ii....', 'ihhihhg...'],
];
function bieneKlein(flap, sitzt = false) {
  const s = new Sprite(10, 10);
  asc(s, BIENE_KOERPER, GELB, 0, 4);
  if (sitzt) asc(s, ['.iihhg....'], GELB, 0, 3);
  else asc(s, BIENE_FL[flap], GELB, 0, 0);
  s.set(9, 3, DUNKEL[2]);                                // Fühler
  return s;
}

// ============================================================ Regenwurm klein (hh = n+1)
function wurmKlein(n) {
  const s = new Sprite(6, 10);
  const hh = 2 * (n + 1), top = 8 - hh;
  s.rect(2, top + 1, 2, hh - 1, WURM[2]).rect(2, top + 1, 1, hh - 1, WURM[3]);
  for (let y = top + 3; y < 8; y += 2) s.set(3, y, WURM[1]);
  s.rect(2, top, 2, 1, WURM[3]).set(2, top, WURM[4]);
  if (n >= 1) s.set(4, top + 1, 'eye').set(4, top + 2, WURM[1]);
  asc(s, ['.3221.', '122110'], ERDE, 0, 8);
  return s;
}

// ============================================================ Symbol 7×7 → 14×14
function icon() {
  const s = new Sprite(14, 14);
  s.line(4, 0, 5, 2, DUNKEL[2]).line(9, 0, 8, 2, DUNKEL[2]);
  s.part((p) => {
    p.ellipse(6.5, 8.5, 5.6, 4.8, ROT[2]);
    p.shadeShape(ROT[2], ROT, { depth: 1, highlight: 1 });
    p.rect(6, 4, 2, 10, DUNKEL[2]);
    for (const [x, y] of [[3, 7], [9, 7], [3, 10], [9, 10]]) p.rect(x, y, 2, 2, DUNKEL[2]);
    p.rect(3, 5, 2, 1, ROT[4]);
    p.ellipse(6.5, 4, 2.6, 1.6, DUNKEL[2]);
    p.set(5, 3, DUNKEL[4]);
  }, ROT);
  return s;
}

// ============================================================ Großansicht 16×10 → 32×20
function augeHell(p, x, y) {                            // weißes Auge auf dunklem Kopf
  p.rect(x, y, 3, 3, R.cream[3]).rect(x + 1, y + 1, 2, 2, 'eye').set(x + 1, y + 1, 'eyeHi');
}
function grossKaefer(rose) {
  const s = new Sprite(32, 20);
  const r = rose ? ROSEN : ROT;
  for (const lx of [10, 16, 22]) s.line(lx, 15, lx - 1, 19, DUNKEL[2]).set(lx - 2, 19, DUNKEL[2]);
  s.part((p) => {                                       // Panzer
    p.ellipse(15.5, 15, 12.5, 14, r[2]);
    p.rect(0, 16, 32, 4, null);
    p.shadeEllipse(15.5, 15, 12.5, 14, r, { min: 1 });
    p.rect(0, 16, 32, 4, null);
    p.rect(4, 14, 24, 2, r[1]);
    if (rose) p.rect(16, 3, 1, 12, r[0]).rect(17, 4, 1, 10, r[3]);
    else for (const [x, y, w, h] of [[10, 6, 4, 4], [18, 4, 4, 4], [22, 10, 4, 3], [14, 10, 2, 2], [6, 11, 2, 2]]) (w > 2 ? p.rrect(x, y, w, h, DUNKEL[2], 1) : p.rect(x, y, w, h, DUNKEL[2]));
    p.rect(11, 2, 4, 1, r[4]).rect(8, 4, 2, 1, r[4]).set(13, 3, r[4]);
  }, r[0]);
  s.part((p) => {                                       // Kopf vor dem Panzer
    p.circle(28, 11.5, 3.6, DUNKEL[2]);
    p.rect(26, 9, 2, 1, DUNKEL[3]);
    augeHell(p, 28, 9);
    p.rect(30, 13, 2, 1, 'cheek');
  }, DUNKEL[0]);
  s.line(30, 7, 31, 3, DUNKEL[2]);
  return s;
}
function grossBiene(flap) {
  const s = new Sprite(32, 20);
  const fy = 2 * flap;
  s.part((p) => {                                       // Flügel hinten
    p.ellipse(12.5, 3 + fy, 3, 3, GLAS[3]).ellipse(18.5, 4 + fy, 3, 2.2, GLAS[3]);
    p.set(11, 1 + fy, GLAS[4]).set(17, 3 + fy, GLAS[4]);
  }, GLAS[1]);
  s.part((p) => {                                       // Körper
    p.ellipse(15, 12, 9.3, 5.5, GELB[2]);
    p.shadeEllipse(15, 12, 9.3, 5.5, GELB, { min: 1 });
    for (const x of [11, 12, 17, 18]) for (let y = 0; y < 20; y++) if (p.get(x, y)) p.set(x, y, DUNKEL[2]);
    p.set(8, 9, GELB[4]).set(14, 8, GELB[4]);
  }, GELB[0]);
  s.part((p) => {                                       // Kopf
    p.circle(27, 11, 3.8, DUNKEL[2]);
    augeHell(p, 26, 8);
    p.rect(28, 13, 2, 1, 'cheek');
    p.line(28, 7, 29, 4, DUNKEL[2]).line(29, 4, 31, 2, DUNKEL[2]);
  }, DUNKEL[0]);
  s.rect(12, 18, 2, 2, DUNKEL[2]).rect(18, 18, 2, 2, DUNKEL[2]);
  return s;
}
function grossFalter(ramp, flap) {
  const s = new Sprite(32, 20);
  const o = 2 * flap;
  s.part((p) => {
    p.rrect(2 + o, 1, 12 - o, 11, ramp[2], 3);
    p.rrect(4, 11, 9, 7, ramp[2], 2);
    p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });
    p.rect(5, 13, 6, 3, ramp[1]);
    p.rect(4 + o, 2, 6 - o, 1, ramp[3]).set(5 + o, 2, ramp[4]);
    p.rect(6 + o, 4, 3, 3, R.cream[3]).set(6 + o, 4, ramp[4]);
    p.rect(7, 14, 2, 1, ramp[3]);
  }, ramp[0]);
  const half = s.crop(0, 0, 16, 20);
  s.blit(half.clone().flipX(), 16, 0);
  s.part((p) => {
    p.rect(15, 6, 2, 12, DUNKEL[2]).rect(15, 6, 1, 12, DUNKEL[3]);
    p.circle(15.5, 4, 2, DUNKEL[2]);
    p.set(14, 3, 'eyeHi').set(17, 3, 'eyeHi');
  }, DUNKEL[0]);
  s.line(14, 1, 12, 0, DUNKEL[2]).line(17, 1, 19, 0, DUNKEL[2]);
  return s;
}
function grossSchnecke() {
  const s = new Sprite(32, 20);
  s.part((p) => {
    p.rrect(2, 12, 29, 7, BIRKE[3], 3);
    p.rrect(24, 5, 7, 12, BIRKE[3], 2);
    p.rect(3, 17, 27, 1, BIRKE[2]).rect(29, 7, 1, 9, BIRKE[2]).rect(4, 12, 18, 1, BIRKE[4]).rect(25, 6, 3, 1, BIRKE[4]);
  }, BIRKE[0]);
  s.line(26, 5, 25, 2, BIRKE[1]).line(29, 5, 30, 2, BIRKE[1]);
  s.rect(24, 0, 3, 3, 'eye').set(24, 0, 'eyeHi').rect(29, 0, 3, 3, 'eye').set(29, 0, 'eyeHi');
  s.rect(28, 11, 2, 1, 'cheek').set(30, 11, 'cheek').rect(27, 13, 2, 1, BIRKE[0]).set(29, 12, BIRKE[0]);
  s.part((p) => {
    p.ellipse(14, 8.5, 8.4, 7.4, HOLZ[2]);
    p.shadeShape(HOLZ[2], HOLZ, { depth: 2, highlight: 1 });
    p.ellipse(14, 8.5, 5, 4.4, HOLZ[1]).ellipse(14, 8.5, 4, 3.4, HOLZ[2]);
    p.ellipse(13.5, 9, 2, 1.6, HOLZ[1]).set(13, 9, HOLZ[2]).set(14, 9, HOLZ[2]);
    p.rect(18, 7, 2, 3, HOLZ[2]);
    p.rect(9, 2, 4, 1, HOLZ[4]).set(8, 3, HOLZ[4]);
  }, HOLZ);
  return s;
}
function grossAmeise() {
  const s = new Sprite(32, 20);
  for (const [x0, x1] of [[9, 6], [15, 14], [19, 21]]) s.line(x0, 11, x1, 17, NUSS[0]).set(x1 + (x1 > x0 ? 1 : -1), 17, NUSS[0]);
  s.part((p) => {
    p.ellipse(7, 9.5, 5, 3.8, AMEISE[2]);
    p.ellipse(15.5, 10, 3.6, 2, AMEISE[2]);
    p.circle(23.5, 7.5, 3.8, AMEISE[2]);
    p.shadeShape(AMEISE[2], AMEISE, { depth: 1, highlight: 1 });
    p.set(11, 10, AMEISE[1]).set(12, 10, AMEISE[1]).set(19, 9, AMEISE[1]);
    p.rect(4, 7, 3, 1, AMEISE[4]).rect(21, 5, 2, 1, AMEISE[4]);
    p.eye(24, 5, { w: 2, h: 3 });
    p.rect(26, 9, 1, 1, 'cheek');
  }, AMEISE[0]);
  s.line(25, 3, 27, 0, NUSS[0]).line(26, 3, 29, 1, NUSS[0]);
  s.part((p) => p.rrect(27, 8, 4, 4, SAND[3], 1).set(28, 8, SAND[4]).rect(29, 10, 1, 1, SAND[1]), SAND[1]);
  return s;
}
function grossWurm(sl) {
  const s = new Sprite(32, 20);
  s.part((p) => {
    for (let x = 3; x <= 21; x++) p.circle(x, 13 + Math.sin(((x - 3) / 6) * Math.PI + sl * Math.PI) * 2, 1.8, WURM[2]);
    p.circle(23.5, 8.5, 3.4, WURM[2]);
    p.thickLine(21, 12, 23, 9, 1.8, WURM[2]);
    p.shadeShape(WURM[2], WURM, { depth: 1, highlight: 1 });
    for (let x = 6; x <= 18; x += 4) for (let y = 0; y < 20; y++) if (p.get(x, y) === WURM[2]) p.set(x, y, WURM[1]);
    p.set(22, 6, WURM[4]).set(21, 7, WURM[4]);
    p.eye(24, 7, { w: 2, h: 2 });
    p.rect(21, 10, 2, 1, 'cheek');
  }, WURM[0]);
  s.part((p) => {
    p.rect(0, 16, 32, 4, ERDE[2]).rect(0, 16, 32, 1, ERDE[3]);
    for (const x of [4, 12, 21, 28]) p.rect(x, 18, 3, 1, ERDE[1]);
    p.set(8, 17, 'stone3').set(25, 17, 'stone3');
  }, null);
  return s;
}
// grau = noch nicht gefunden: nur Stahl-Töne nach Helligkeit (wie g im Pack-Code)
function grau(sp) {
  const s = sp.clone();
  s.px = s.px.map((p) => {
    if (!p) return p;
    const r = rampOf(p);
    if (r === DUNKEL) return GRAU[1];
    if (r) return [GRAU[1], GRAU[2], GRAU[3], GRAU[3], GRAU[4]][r.indexOf(p)];
    const l = lum(p);
    return l < 0.3 ? GRAU[1] : l < 0.6 ? GRAU[2] : l < 0.85 ? GRAU[3] : GRAU[4];
  });
  return s;
}
function sticker(gross, istGrau) {
  const s = new Sprite(32, 32);
  s.rrect(0, 0, 32, 32, istGrau ? GRAU[3] : R.cream[3], 3);
  s.rrect(2, 2, 28, 28, istGrau ? R.cream[3] : GLAS[3], 2);
  s.rect(3, 31, 26, 1, istGrau ? GRAU[2] : R.cream[1]).rect(31, 3, 1, 26, istGrau ? GRAU[2] : R.cream[1]);
  s.blit(gross, 0, 6);
  return s;
}
function blase() {
  const s = new Sprite(44, 38);
  s.part((p) => {
    p.rrect(1, 1, 42, 30, R.cream[3], 3);
    p.rect(4, 27, 36, 2, GRAU[3]).rect(3, 28, 38, 1, GRAU[3]);
    p.rect(4, 2, 10, 1, R.cream[4]);
  }, 'ink');
  s.part((p) => p.circle(5, 33.5, 1.4, R.cream[3]), 'ink');
  s.part((p) => p.rect(2, 36, 1, 1, R.cream[3]), 'ink');
  return s;
}

// ============================================================ Blatt bauen
const sh = new Blatt('krabbeltiere');
const add = (name, sp, opts) => sh.add(name, sp, opts);

// Insektenhotel
add(T('insektenhotel'), hotel(), { logical: [16, 26] });
add(T('insektenhotel.winter'), hotel({ winter: true }), { logical: [16, 26] });
for (const art of ['biene', 'marienkaefer', 'rosenkaefer']) {
  for (const raus of [false, true]) {
    const tag = T(`insektenhotel.gast.${art}${raus ? '.raus' : ''}`);
    for (const n of [0, 1]) add(`${tag}.${n}`, gast(art, n, raus), { tag, duration: 1430, pivot: { x: 0, y: 4 } });
  }
}
add(T('insektenhotel.gast.schlaf'), gastSchlaf(), { pivot: { x: 0, y: 4 } });

// Wildblumen
add(T('wildblumen'), wiese(), { logical: [24, 10] });
WACKELN.forEach((sw, q) => add(T(`wildblumen.wackeln.${q}`), wiese({ sw }), { tag: T('wildblumen.wackeln'), duration: 80, logical: [24, 10] }));
add(T('wildblumen.winter'), wiese({ winter: true }), { logical: [24, 10] });
WACKELN.forEach((sw, q) => add(T(`wildblumen.winter.wackeln.${q}`), wiese({ winter: true, sw }), { tag: T('wildblumen.winter.wackeln'), duration: 80, logical: [24, 10] }));

// Fliederbusch
for (const saison of ['sommer', 'herbst', 'winter']) {
  const base = saison === 'sommer' ? T('fliederbusch') : T(`fliederbusch.${saison}`);
  add(base, busch({ saison }), { logical: [18, 22] });
  add(`${base}.links`, busch({ saison, sw: -1 }), { logical: [18, 22] });
  add(`${base}.rechts`, busch({ saison, sw: 1 }), { logical: [18, 22] });
}
for (const f of FARBEN) {
  const tag = T(`fliederbusch.falter.${f}`);
  add(`${tag}.0`, falterRast(FALTER[f], false), { tag, duration: 667, pivot: { x: 4, y: 6 } });
  add(`${tag}.1`, falterRast(FALTER[f], true), { tag, duration: 667, pivot: { x: 4, y: 6 } });
}

// Ameisenhügel
add(T('ameisenhuegel'), huegel(), { logical: [16, 10] });
add(T('ameisenhuegel.winter'), huegel({ winter: true }), { logical: [16, 10] });
add(T('ameisenhuegel.vorschau'), huegelVorschau(), { pivot: { x: 0, y: 24 } });

// Schnecke
add(T('schnecke'), schnecke(), { logical: [12, 10] });
add(T('schnecke.kriecht.0'), schnecke({ wip: 0 }), { tag: T('schnecke.kriecht'), duration: 833, logical: [12, 10] });
add(T('schnecke.kriecht.1'), schnecke({ wip: 1 }), { tag: T('schnecke.kriecht'), duration: 833, logical: [12, 10] });
add(T('schnecke.versteckt'), schnecke({ versteckt: true }), { logical: [12, 10] });
add(T('schnecke.winter'), schnecke({ versteckt: true, winter: true }), { logical: [12, 10] });
add(T('schnecke.spur'), spur(), { pivot: { x: 0, y: 2 } });

// Becherlupe
add(T('becherlupe'), becher(), { logical: [10, 10] });
for (const nacht of [false, true]) {
  const pre = nacht ? T('becherlupe.nacht') : T('becherlupe');
  for (const art of BECHER_ARTEN) {
    for (let k = 0; k < 3; k++) add(`${pre}.${art}.${k}`, becher({ art, k, nacht }), { tag: `${pre}.${art}`, duration: 500, logical: [10, 10] });
  }
  add(`${pre}.schnecke`, becher({ art: 'schnecke', nacht }), { logical: [10, 10] });
}

// Hand-Ding, Posen, Partikel, Symbol
add(`item.${T('lupe')}`, itemLupe(), { pivot: { x: 2, y: 12 } });
add(`pose.${T('gucken')}.over.0`, mkKlein(MK6, 8, 4, 0, 0), { tag: `pose.${T('gucken')}.over`, duration: 500, pivot: { x: 0, y: 4 } });
add(`pose.${T('gucken')}.over.1`, mkKlein(MK6, 8, 4, 2, 0), { tag: `pose.${T('gucken')}.over`, duration: 500, pivot: { x: 0, y: 4 } });
add(`pose.${T('zeigen')}.over`, mkKlein(MK6, 6, 4), { pivot: { x: 0, y: 4 } });
add(`pose.${T('staunen')}.over.0`, falterRast(FALTER.rosa, true, 8), { tag: `pose.${T('staunen')}.over`, duration: 500, pivot: { x: 4, y: 8 } });
add(`pose.${T('staunen')}.over.1`, falterRast(FALTER.rosa, false, 8), { tag: `pose.${T('staunen')}.over`, duration: 500, pivot: { x: 4, y: 8 } });
add(`p.${T('kaefer')}.0`, kaeferPartikel(0), { tag: `p.${T('kaefer')}`, duration: 83, pivot: { x: 2, y: 2 } });
add(`p.${T('kaefer')}.1`, kaeferPartikel(1), { tag: `p.${T('kaefer')}`, duration: 83, pivot: { x: 2, y: 2 } });
add(`p.${T('kruemel')}`, kruemel(), { pivot: { x: 1, y: 1 } });
add(`p.${T('glitzer')}.0`, glitzer(0), { tag: `p.${T('glitzer')}`, duration: 150, pivot: { x: 2, y: 2 } });
add(`p.${T('glitzer')}.1`, glitzer(1), { tag: `p.${T('glitzer')}`, duration: 150, pivot: { x: 2, y: 2 } });
add(`icon.${T('marienkaefer')}`, icon());

// Großansicht, Sticker, Blase
const GROSS = {
  marienkaefer: [grossKaefer(false)],
  biene: [grossBiene(0), grossBiene(1)],
  schmetterling: null,
  schnecke: [grossSchnecke()],
  ameise: [grossAmeise()],
  regenwurm: [grossWurm(0), grossWurm(1)],
  rosenkaefer: [grossKaefer(true)],
};
for (const [art, frames] of Object.entries(GROSS)) {
  if (art === 'schmetterling') {
    for (const f of FARBEN) {
      const tag = T(`gross.schmetterling.${f}`);
      add(`${tag}.0`, grossFalter(FALTER[f], 0), { tag, duration: 333 });
      add(`${tag}.1`, grossFalter(FALTER[f], 1), { tag, duration: 333 });
    }
  } else if (frames.length === 1) add(T(`gross.${art}`), frames[0]);
  else frames.forEach((sp, n) => add(T(`gross.${art}.${n}`), sp, { tag: T(`gross.${art}`), duration: art === 'biene' ? 333 : 500 }));
}
const erstesBild = (art) => (art === 'schmetterling' ? grossFalter(FALTER.gelb, 0) : GROSS[art][0]);
for (const art of Object.keys(GROSS)) add(T(`gross.${art}.grau`), grau(erstesBild(art)));
for (const art of Object.keys(GROSS)) {
  add(T(`sticker.${art}`), sticker(erstesBild(art), false));
  add(T(`sticker.${art}.grau`), sticker(grau(erstesBild(art)), true));
}
add(T('lupenblick'), blase(), { pivot: { x: 2, y: 2 } });

// Freie Tierchen
add(`tier.${T('marienkaefer')}.sitzt`, mkKlein(MK8, 8, 4), { pivot: { x: 2, y: 4 } });
for (const n of [0, 1]) add(`tier.${T('marienkaefer')}.fliegt.${n}`, mkFliegt(n), { tag: `tier.${T('marienkaefer')}.fliegt`, duration: 167, pivot: { x: 2, y: 8 } });
for (const n of [0, 1]) add(`tier.${T('biene')}.fliegt.${n}`, bieneKlein(n), { tag: `tier.${T('biene')}.fliegt`, duration: 167, pivot: { x: 4, y: 10 } });
add(`tier.${T('biene')}.sitzt`, bieneKlein(1, true), { pivot: { x: 4, y: 10 } });
for (const f of FARBEN) {
  const tag = `tier.${T('schmetterling')}.${f}.fliegt`;
  add(`${tag}.0`, falterKlein(FALTER[f], true), { tag, duration: 167, pivot: { x: 6, y: 12 } });
  add(`${tag}.1`, falterKlein(FALTER[f], false), { tag, duration: 167, pivot: { x: 6, y: 12 } });
  add(`tier.${T('schmetterling')}.${f}.sitzt`, falterKlein(FALTER[f], false), { pivot: { x: 6, y: 12 } });
}
for (let n = 0; n < 4; n++) add(`tier.${T('regenwurm')}.${n}`, wurmKlein(n), { pivot: { x: 2, y: 10 } });
for (const back of [false, true]) {
  const tag = `tier.${T('ameise')}.${back ? 'zurueck' : 'hin'}`;
  for (const n of [0, 1]) add(`${tag}.${n}`, ameise(back, n), { tag, duration: 120, pivot: { x: 3, y: back ? 6 : 4 } });
}

sh.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) {
  sh.preview();
}
