// Tierheim (Pack 72-freizeitorte, Ort 'freizeitorte:tierheim') in HD: Blatt art/ort-tierheim.png + .json.
// Start: node src/packs/72-freizeitorte/art-src/ort-tierheim.mjs [--vorschau]
//
// Bestand (Frame → Herkunft in src/packs/72-freizeitorte.js; Ort 350 × 264 logisch, Boden y 186, drinnen, Himmel):
//   ort.freizeitorte:tierheim             700×528  indoorBackdrop('tierheim'): Decke (y 43–52) mit Leiste, Wand mit
//                                                  Pfötchen-Tapete, drei Fenster (x 36/141/246, y 72, 67×35) mit Blick in
//                                                  den Garten (Hügel = Themenfarbe gras, Baum = laub), Bilder zwischen den
//                                                  Fenstern (statt der Pfotenfriese), Lampen (x 24/110/196/282/328), Fliesen
//                                                  (y 112–181), Fußleiste, Fliesenboden. Neu in HD: Dach mit rundem Schild
//                                                  (Pfote und Herz) über der Decke, Leinen-Haken (x 229–254), Kratzbaum am
//                                                  rechten Rand, Schild über der Tür. Himmel durchsichtig.
//   ort.freizeitorte:tierheim.fenster.nacht/.mond  122×58  backdropDyn nachts: Glas der Fenster mit Nachthimmel
//                                                  (Sterne; das mittlere mit Mond). Pivot oben links (0, 0).
//   ort.freizeitorte:tierheim.eingang      40×64   station 'tierheim-eingang' (door(), Portal heim).
//   ort.freizeitorte:tierheim.box.katze/.hund/.hase  116×122  'tierheim-<tier>': Kuschelbox mit Dach (Futterbild am
//                                                  Giebel: Fisch, Knochen, Möhre), Tapete, Kissen in palette[n], Napf, Spielzeug.
//   ort.freizeitorte:tierheim.<tier>.wach/.froh/.schlaf  64×76  overlay: das Tier (32×38 wie animal()), froh ab phase 1
//                                                  (Augen zu, Lächeln, Herz), schlaf nachts (Augen zu, kleine z).
//   ort.freizeitorte:tierheim.futter.<tier> 24×10  overlay ab phase 1: Futter im Napf (Pivot unten links).
//   ort.freizeitorte:tierheim.zuhause       52×44  overlay, wenn das Tier schon bei der Familie wohnt: Bildkarte Haus + Herz.
//   ort.freizeitorte:tierheim.auswahl      116×122 overlay, wenn das Tier gewählt ist (datum.tier): goldener Rand.
//   ort.freizeitorte:tierheim.tafel        134×90  'tierheim-adoption': Tafel auf Beinen, Wimpel, Pfeil, Haus mit Herz.
//   ort.freizeitorte:tierheim.bild.<tier>   48×52  overlay der Tafel: Foto des gewählten Tiers (Pivot unten links).
//   ui.ort.freizeitorte:tierheim            14×14  Ortssymbol: Pfote mit Herz.
// Alle Bilder außer dem Ortssymbol heißen ort.<Ort>.*: Sie liegen auf der Ortsseite und laden mit dem Ort.
// Farben der Tiere wie beim Einziehen (fur in 72-freizeitorte.js): Katze C.grey (steel), Hund hellbraun (birch), Hase
// creme (cream). Keine Themenrampen in den Dingen; im Ortsbild nur der Garten hinter den Fenstern.
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Sprite, RAMPS, PAL, mix, resolve, NIGHT, NIGHT_ALPHA } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const ORT = 'ort.freizeitorte:tierheim';
const BREITE = 350, BODEN = 186, TOP = 48, MAX_H = 264;
const SW = 2 * BREITE, SH = 2 * MAX_H;
const X = (lx) => Math.round(2 * lx);
const Y = (ly) => Math.round(2 * (ly + TOP));

const GRAS = RAMPS.grass, LAUB = RAMPS.green, HOLZ = RAMPS.wood, BIRKE = RAMPS.birch, NUSS = RAMPS.walnut;
const ROT = RAMPS.red, ORANGE = RAMPS.orange, TEAL = RAMPS.teal, BLAU = RAMPS.blue, GOLD = RAMPS.gold;
const CREME = RAMPS.cream, PINK = RAMPS.pink, GLAS = RAMPS.glass, LAMPE = RAMPS.lamp, NACHT = RAMPS.night;
const STEIN = RAMPS.stone, KOHLE = RAMPS.charcoal, GELB = RAMPS.yellow, LILA = RAMPS.lilac, POR = RAMPS.porcelain;
const STAHL = RAMPS.steel, HIMMEL = RAMPS.sky, WASSER = RAMPS.water;
const TIERE = ['katze', 'hund', 'hase'];

const hash = (n) => {
  let h = (n * 374761393 + 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const r = (c) => resolve(c);

// ------------------------------------------------------------------------------------------------ Dach, Decke, Wand
const DECKE = 43, LEISTE = 52, SOCKEL = 111, FUSS = 181;
function dach(s) {
  const y0 = Y(29), y1 = Y(DECKE);
  for (let y = y0; y < y1; y++) {
    const inset = Math.max(0, Math.round((y1 - y) * 0.25));
    s.rect(inset, y, SW - 2 * inset, 1, TEAL[2]);
  }
  for (let y = y0 + 4; y < y1; y += 6) {
    for (let x = 0; x < SW; x++) if (s.get(x, y) === r(TEAL[2])) s.set(x, y, TEAL[1]);
    for (let x = ((y / 6) % 2) * 6; x < SW; x += 12) if (s.get(x, y + 2) === r(TEAL[2])) s.set(x, y + 1, TEAL[1]).set(x, y + 2, TEAL[1]).set(x + 1, y + 1, TEAL[3]);
  }
  s.rect(Math.round((y1 - y0) * 0.25), y0, SW - Math.round((y1 - y0) * 0.5), 2, TEAL[4]);
  s.rect(0, y1 - 3, SW, 3, TEAL[0]);
  // Schild in der Mitte: Holzring, cremefarbene Scheibe, Pfote und Herz
  const cx = X(175), cy = Y(30);
  s.part((p) => {
    p.circle(cx, cy, 20, HOLZ[2]);
    p.shadeShape(HOLZ[2], HOLZ, { depth: 2, highlight: 1 });
    p.circle(cx, cy, 16, CREME[3]);
    p.ellipse(cx - 4, cy + 4, 7, 6, NUSS[2]);
    for (const [dx, dy] of [[-12, -3], [-7, -10], [0, -10], [4, -3]]) p.ellipse(cx - 4 + dx + 4, cy + dy, 2.5, 3, NUSS[2]);
    p.set(cx - 7, cy + 1, NUSS[3]).set(cx - 6, cy + 1, NUSS[3]);
    // Herz rechts unten
    p.ascii(['.pp.pp.', 'ppppppp', 'ppppppp', '.ppppp.', '..ppp..', '...p...'], { p: PINK[2] }, cx + 4, cy + 2);
    p.set(cx + 5, cy + 3, PINK[4]);
  }, HOLZ[0]);
}
function decke(s) {
  s.rect(0, Y(DECKE), SW, Y(LEISTE) - Y(DECKE), CREME[2]);
  s.rect(0, Y(DECKE), SW, 1, CREME[3]);
  s.rect(0, Y(LEISTE) - 2, SW, 2, CREME[1]);
  s.rect(0, Y(LEISTE), SW, 6, TEAL[3]);
  s.rect(0, Y(LEISTE), SW, 1, TEAL[4]);
  s.rect(0, Y(LEISTE) + 5, SW, 1, TEAL[2]);
}
/** kleine Pfote (Tapete), linke obere Ecke (x, y) */
function pfote(s, x, y, c) {
  s.rect(x + 1, y + 3, 4, 3, c).set(x, y + 4, c).set(x + 5, y + 4, c);
  s.set(x, y + 1, c).set(x + 2, y, c).set(x + 3, y, c).set(x + 5, y + 1, c);
}
function wand(s) {
  const y0 = Y(LEISTE) + 6, y1 = Y(SOCKEL);
  s.rect(0, y0, SW, Y(BODEN) - y0, WASSER[4]);
  for (let row = 0, y = y0 + 6; y < y1 - 8; row++, y += 26) {
    for (let x = 8 + (row % 2) * 22; x < SW - 6; x += 44) pfote(s, x, y, TEAL[4]);
  }
  s.rect(0, y0, SW, 2, TEAL[4]);                     // Schatten unter der Leiste
  // Sockelleiste (Holz, mintgrün gestrichen)
  s.rect(0, y1, SW, 6, TEAL[3]).rect(0, y1, SW, 1, TEAL[4]).rect(0, y1 + 5, SW, 1, TEAL[2]);
  // Fliesen unten
  const t0 = y1 + 6, t1 = Y(FUSS);
  s.rect(0, t0, SW, t1 - t0, POR[2]);
  for (let row = 0, y = t0; y < t1; row++, y += 20) {
    s.rect(0, y + 19, SW, 1, POR[1]);
    for (let x = (row % 2) * 10; x < SW; x += 20) {
      s.rect(x, y, 1, 19, POR[1]);
      s.rect(x + 1, y, 18, 1, CREME[3]);
      if (hash(x * 3 + row * 101) < 0.12) s.rect(x + 1, y + 1, 18, 18, 'teal4').rect(x + 1, y + 1, 18, 1, WASSER[4]);
    }
  }
  s.rect(0, t0, SW, 2, POR[1]);
  // Fußleiste
  s.rect(0, t1, SW, Y(BODEN) - t1, TEAL[2]).rect(0, t1, SW, 1, TEAL[3]).rect(0, Y(BODEN) - 2, SW, 2, TEAL[1]);
}
function boden(s) {
  const y0 = Y(BODEN);
  s.rect(0, y0, SW, SH - y0, CREME[2]);
  for (let row = 0, y = y0; y < SH; row++, y += 14) {
    for (let i = 0, x = (row % 2) * 16; x < SW; i++, x += 32) s.rect(x, y, 16, 14, 'teal4');
    s.rect(0, y, SW, 1, row === 0 ? TEAL[2] : POR[1]);
  }
  s.rect(0, y0 + 1, SW, 2, POR[1]);
  s.dither(0, y0 + 3, SW, 2, POR[1]);
}

// ------------------------------------------------------------------------------------------------ Fenster
const FENSTER = [36, 141, 246], FY = 72, FW = 67, FH = 35;
const GX = 6, GY = 6, GW = 122, GH = 58;            // Glas im Fenster (Sprite-px relativ zur Fensterecke)
/** Garten hinter dem Glas; ax = absolute Sprite-x der Glasecke (durchgehende Landschaft über alle Fenster). */
function aussicht(g, ax, nacht, mond) {
  for (let y = 0; y < GH; y++) {
    const c = nacht ? (y < 24 ? NACHT[2] : NACHT[3]) : (y < 18 ? HIMMEL[2] : y < 36 ? HIMMEL[3] : GLAS[3]);
    g.rect(0, y, GW, 1, c);
  }
  if (nacht) {
    g.dither(0, 22, GW, 3, NACHT[3], { only: r(NACHT[2]) });
    for (let i = 0; i < 9; i++) {
      const x = Math.floor(hash(ax + i * 7) * (GW - 4)) + 2, y = Math.floor(hash(ax * 3 + i) * 28) + 2;
      g.set(x, y, i % 3 ? LAMPE[4] : LAMPE[3]);
      if (i % 4 === 0) g.set(x - 1, y, LAMPE[2]).set(x + 1, y, LAMPE[2]).set(x, y - 1, LAMPE[2]).set(x, y + 1, LAMPE[2]);
    }
    if (mond) { g.circle(86, 16, 7, LAMPE[3]); g.circle(90, 13, 6, NACHT[2]); g.set(82, 14, LAMPE[4]); }
  } else {
    // Wölkchen
    const wx = Math.floor(hash(ax) * 60) + 10;
    g.ellipse(wx, 12, 9, 3, 'white').ellipse(wx + 8, 10, 6, 4, 'white').rect(wx - 8, 14, 22, 1, HIMMEL[3]);
  }
  // Hügel (gras) mit Zaun und Baum (laub)
  const top = (x) => 38 + Math.round(4 * Math.sin((ax + x) / 37) + 2 * Math.sin((ax + x) / 13));
  for (let x = 0; x < GW; x++) {
    const t = top(x);
    g.rect(x, t, 1, GH - t, nacht ? NACHT[1] : GRAS[3]);
    g.set(x, t, nacht ? NACHT[2] : GRAS[4]);
  }
  for (let x = 4; x < GW; x += 12) {                 // Zaun
    const t = top(x) + 6;
    g.rect(x, t - 6, 2, 8, nacht ? NACHT[2] : CREME[3]);
  }
  for (let x = 0; x < GW; x++) g.set(x, top(x) + 2, nacht ? NACHT[2] : CREME[3]);
  const bx = ((300 - ax) % 240 + 240) % 240;          // Baum an festen Stellen der Landschaft
  if (bx > 10 && bx < GW - 10) {
    const t = top(bx);
    g.rect(bx - 1, t - 12, 3, 13, nacht ? NACHT[0] : HOLZ[1]);
    g.circle(bx, t - 18, 9, nacht ? NACHT[1] : LAUB[2]);
    if (!nacht) { g.circle(bx - 2, t - 20, 6, LAUB[3]); g.set(bx - 4, t - 23, LAUB[4]).set(bx - 3, t - 24, LAUB[4]); }
  }
}
/** Fenster mit Rahmen, Sprossen, Volant und Bank; Ecke (x0, y0) in Sprite-px. */
function fenster(s, x0, y0, nacht, mond) {
  const g = new Sprite(GW, GH);
  aussicht(g, x0 + GX, nacht, mond);
  const w = X(FW), h = X(FH);
  s.rect(x0 - 1, y0 - 1, w + 2, h + 2, TEAL[2]);
  s.rect(x0, y0, w, h, CREME[3]);
  s.rect(x0 + GX - 1, y0 + GY - 1, GW + 2, GH + 2, CREME[1]);
  s.blit(g, x0 + GX, y0 + GY);
  const mx = x0 + GX + GW / 2 - 2, my = y0 + GY + GH / 2 - 2;
  s.rect(mx, y0 + GY, 4, GH, CREME[3]).rect(mx + 3, y0 + GY, 1, GH, CREME[1]);
  s.rect(x0 + GX, my, GW, 4, CREME[3]).rect(x0 + GX, my + 3, GW, 1, CREME[1]);
  s.set(x0 + GX + 3, y0 + GY + 10, 'white').set(x0 + GX + 4, y0 + GY + 9, 'white');
  // Volant (rosa, Bögen)
  s.rect(x0 + 2, y0 + 2, w - 4, 8, PINK[3]);
  s.rect(x0 + 2, y0 + 2, w - 4, 1, PINK[4]);
  for (let x = x0 + 2; x < x0 + w - 2; x += 10) s.rect(x + 1, y0 + 10, 8, 2, PINK[3]).rect(x + 3, y0 + 12, 4, 1, PINK[3]).rect(x + 1, y0 + 11, 1, 1, PINK[2]);
  s.rect(x0 + 2, y0 + 9, w - 4, 1, PINK[2]);
}
function fensterAlle(s) {
  for (const fx of FENSTER) {
    const x0 = X(fx), y0 = Y(FY), w = X(FW), h = X(FH);
    fenster(s, x0, y0, false, false);
    // Fensterbank mit Schatten
    s.rect(x0 - 5, y0 + h, w + 10, 5, CREME[2]).rect(x0 - 5, y0 + h, w + 10, 1, CREME[3]).rect(x0 - 5, y0 + h + 5, w + 10, 2, TEAL[4]);
  }
}
/** Nachtglas: Ausschnitt eines nachts gezeichneten Fensters (Glas, Sprossen, Volant), so groß wie das Glas. */
function nachtGlas(mond) {
  const t = new Sprite(X(FW) + 2, X(FH) + 2);
  fenster(t, 1, 1, true, mond);
  return t.crop(1 + GX, 1 + GY, GW, GH).blit(t.crop(1 + 2, 1 + 2, X(FW) - 4, 12), 2 - GX, 2 - GY);
}

// ------------------------------------------------------------------------------------------------ Bilder, Lampen, Leinen, Kratzbaum
function bild(s, cx, cy, art) {
  s.part((p) => {
    p.rect(cx - 16, cy - 18, 32, 36, HOLZ[2]);
    p.shadeShape(HOLZ[2], HOLZ, { depth: 1, highlight: 1 });
    p.rect(cx - 12, cy - 14, 24, 28, art ? 'teal4' : PINK[4]);
    if (art === 0) p.ascii(['.pp.pp.', 'ppppppp', 'ppppppp', '.ppppp.', '..ppp..', '...p...'], { p: PINK[2] }, cx - 3, cy - 4);
    else {
      p.ellipse(cx, cy + 3, 5, 4, NUSS[2]);
      for (const [dx, dy] of [[-6, -3], [-2, -7], [2, -7], [6, -3]]) p.ellipse(cx + dx, cy + dy, 1.5, 2, NUSS[2]);
    }
  }, HOLZ[0]);
}
function lampe(s, lx) {
  const cx = X(lx), y0 = Y(LEISTE) + 6;
  s.rect(cx, y0, 1, 14, STAHL[1]);
  s.part((p) => {
    p.ellipse(cx, y0 + 22, 11, 8, TEAL[2]);
    for (let y = y0 + 22; y < y0 + 32; y++) for (let x = cx - 13; x <= cx + 13; x++) p.set(x, y, null);
    p.shadeShape(TEAL[2], TEAL, { depth: 1, highlight: 1 });
    p.rect(cx - 11, y0 + 21, 23, 2, TEAL[1]);
    p.rect(cx - 3, y0 + 13, 7, 2, TEAL[1]);
  }, TEAL[0]);
  s.ellipse(cx, y0 + 23, 5, 2, LAMPE[2]).rect(cx - 1, y0 + 23, 3, 1, 'white');
}
function leinen(s) {
  const x0 = X(231), y0 = Y(124);
  s.part((p) => {
    p.rect(x0, y0, 40, 6, HOLZ[2]).rect(x0, y0, 40, 1, HOLZ[3]).rect(x0, y0 + 5, 40, 1, HOLZ[1]);
    for (let i = 0; i < 3; i++) p.rect(x0 + 6 + i * 13, y0 + 6, 2, 4, STAHL[2]);
  }, HOLZ[0]);
  for (const [i, c] of [[0, ROT], [1, TEAL], [2, GELB]]) {
    const hx = x0 + 7 + i * 13;
    s.part((p) => {
      p.rect(hx - 1, y0 + 9, 3, 24 + i * 4, c[2]).rect(hx - 1, y0 + 9, 1, 24 + i * 4, c[3]);
      p.rrect(hx - 3, y0 + 31 + i * 4, 7, 8, c[2], 2);
      p.rect(hx - 1, y0 + 33 + i * 4, 3, 4, null);
      p.rect(hx - 1, y0 + 9, 3, 3, GOLD[2]);
    }, c[0]);
  }
  // Ball am Boden
  s.part((p) => {
    p.circle(X(244), Y(BODEN) - 6, 5, ROT[2]);
    p.rect(X(244) - 5, Y(BODEN) - 7, 11, 2, 'white');
    p.set(X(244) - 2, Y(BODEN) - 9, ROT[4]);
  }, ROT[0]);
}
function kratzbaum(s) {
  const by = Y(BODEN), cx = X(336);
  s.part((p) => {
    p.rect(cx - 20, by - 8, 40, 8, LILA[2]).rect(cx - 20, by - 8, 40, 2, LILA[3]);       // Fuß
    for (const [px, y0, y1] of [[cx - 12, by - 62, by - 8], [cx + 8, by - 110, by - 8]]) {
      p.rect(px, y0, 6, y1 - y0, BIRKE[2]);
      for (let y = y0 + 1; y < y1; y += 3) p.rect(px, y, 6, 1, BIRKE[1]);
      p.rect(px, y0, 1, y1 - y0, BIRKE[3]);
    }
    p.rrect(cx - 22, by - 66, 24, 6, LILA[2], 2).rect(cx - 21, by - 66, 22, 2, LILA[3]);   // Plattformen
    p.rrect(cx - 4, by - 114, 26, 6, LILA[2], 2).rect(cx - 3, by - 114, 24, 2, LILA[3]);
    p.rrect(cx - 2, by - 128, 22, 14, LILA[2], 4).rect(cx + 2, by - 125, 14, 8, LILA[0]); // Höhle oben
    p.rect(cx + 2, by - 125, 14, 2, LILA[1]);
    p.rect(cx - 17, by - 60, 1, 14, CREME[2]);                                           // Bommel
  }, LILA[0]);
  s.circle(X(336) - 17, by - 44, 3, PINK[2]).set(X(336) - 18, by - 45, PINK[4]);
}
function tuerschild(s) {
  const x0 = X(4), y0 = Y(141);
  s.part((p) => {
    p.rrect(x0, y0, 36, 16, CREME[3], 2);
    p.ascii(['.pp.pp.', 'ppppppp', '.ppppp.', '..ppp..', '...p...'], { p: PINK[2] }, x0 + 4, y0 + 5);
    p.poly([[x0 + 22, y0 + 4], [x0 + 15, y0 + 9], [x0 + 29, y0 + 9]], ROT[2]);
    p.rect(x0 + 17, y0 + 9, 10, 5, BIRKE[2]).rect(x0 + 21, y0 + 11, 2, 3, NUSS[1]);
  }, TEAL[1]);
}

function ortsbild() {
  const s = new Sprite(SW, SH);
  dach(s);
  decke(s);
  wand(s);
  boden(s);
  fensterAlle(s);
  bild(s, X(122), Y(90), 0);
  bild(s, X(227), Y(90), 1);
  for (const lx of [24, 110, 196, 282, 328]) lampe(s, lx);
  leinen(s);
  kratzbaum(s);
  tuerschild(s);
  return s;
}

// ------------------------------------------------------------------------------------------------ Tiere (32×38)
const FELL = { katze: STAHL, hund: BIRKE, hase: CREME };
/** Augen: wach (Glanzpunkt), froh (Bögen), schlaf (Striche nach unten). (x, y) = linke obere Ecke des Auges. */
function augen(p, xs, y, mood, dunkel) {
  for (const x of xs) {
    if (mood === 'wach') p.rect(x, y, 4, 5, KOHLE[1]).set(x, y, 'white').set(x + 1, y, 'white').set(x, y + 1, 'white');
    else if (mood === 'froh') p.set(x, y + 3, dunkel).rect(x + 1, y + 2, 2, 1, dunkel).set(x + 3, y + 3, dunkel);
    else p.set(x, y + 2, dunkel).rect(x + 1, y + 3, 2, 1, dunkel).set(x + 3, y + 2, dunkel);
  }
}
function extras(s, mood) {
  if (mood === 'froh') s.ascii(['.pp.pp.', 'ppppppp', '.ppppp.', '..ppp..', '...p...'], { p: PINK[2] }, 54, 2).set(55, 3, PINK[4]);
  if (mood === 'schlaf') {
    s.ascii(['zzzz', '..z.', '.z..', 'zzzz'], { z: BLAU[3] }, 54, 8);
    s.ascii(['zzz', '.z.', 'zzz'], { z: BLAU[3] }, 59, 1);
  }
}
function katze(mood) {
  const s = new Sprite(64, 76), F = FELL.katze;
  // Schwanz rechts um den Körper
  s.part((p) => {
    for (let t = 0; t <= 1; t += 0.05) {
      const x = 46 + 12 * Math.sin(t * 2.2), y = 72 - 26 * t;
      p.circle(x, y, 3, F[2]);
    }
    p.circle(56, 46, 3, F[1]);
  }, F[0]);
  s.part((p) => {
    p.ellipse(32, 57, 16, 17, F[2]);
    p.shadeShape(F[2], F, { depth: 2, highlight: 1 });
    p.ellipse(32, 56, 7, 10, F[3]);
    p.ellipse(25, 71, 5, 3, F[3]).ellipse(39, 71, 5, 3, F[3]);
    p.rect(25, 70, 1, 3, F[1]).rect(39, 70, 1, 3, F[1]);
  }, F[0]);
  s.part((p) => {
    p.poly([[13, 22], [16, 2], [29, 14]], F[2]).poly([[51, 22], [48, 2], [35, 14]], F[2]);
    p.ellipse(32, 29, 19, 15, F[2]);
    p.shadeShape(F[2], F, { depth: 2, highlight: 1 });
    p.poly([[17, 16], [18, 7], [25, 13]], PINK[3]).poly([[47, 16], [46, 7], [39, 13]], PINK[3]);
    for (const dx of [-5, 0, 5]) p.rect(32 + dx - 1, 15, 2, 5, F[1]);                    // Streifen
    p.ellipse(32, 36, 7, 5, F[3]);
  }, F[0]);
  augen(s, [22, 38], 25, mood, F[0]);
  s.rect(31, 33, 3, 2, PINK[2]).set(32, 35, F[0]);
  if (mood === 'froh') s.rect(29, 37, 7, 2, 'mouth').set(29, 36, F[0]).set(35, 36, F[0]);
  else s.set(30, 36, F[0]).set(31, 37, F[0]).set(33, 37, F[0]).set(34, 36, F[0]);
  for (const [x0, x1, y] of [[4, 18, 33], [5, 18, 37], [46, 60, 33], [46, 59, 37]]) s.line(x0, y, x1, y + (x0 < 20 ? 1 : -0) , F[1]);
  s.rect(15, 33, 4, 2, 'cheek').rect(45, 33, 4, 2, 'cheek');
  extras(s, mood);
  return s;
}
function hund(mood) {
  const s = new Sprite(64, 76), F = FELL.hund, O = NUSS;
  s.part((p) => {                                    // Schwanz (wedelt nach rechts oben, wenn froh)
    if (mood === 'froh') p.thickLine(46, 66, 58, 50, 2.5, F[2]);
    else p.thickLine(46, 70, 58, 66, 2.5, F[2]);
  }, F[0]);
  s.part((p) => {
    p.ellipse(32, 58, 16, 16, F[2]);
    p.shadeShape(F[2], F, { depth: 2, highlight: 1 });
    p.ellipse(32, 58, 7, 9, CREME[3]);
    p.ellipse(25, 71, 5, 3, F[3]).ellipse(39, 71, 5, 3, F[3]);
    p.rect(25, 70, 1, 3, F[1]).rect(39, 70, 1, 3, F[1]);
  }, F[0]);
  s.part((p) => {                                    // Halsband mit Marke
    p.rect(20, 43, 24, 4, ROT[2]).rect(20, 43, 24, 1, ROT[3]);
    p.rect(30, 47, 4, 4, GOLD[2]).set(30, 47, GOLD[4]);
  }, ROT[0]);
  s.part((p) => {
    p.ellipse(32, 28, 17, 15, F[2]);
    p.shadeShape(F[2], F, { depth: 2, highlight: 1 });
    p.ellipse(32, 36, 10, 7, CREME[3]);
    p.ellipse(32, 16, 4, 3, F[3]);
  }, F[0]);
  s.part((p) => {                                    // Schlappohren
    p.ellipse(13, 30, 6, 12, O[2]).ellipse(51, 30, 6, 12, O[2]);
    p.rect(9, 22, 2, 14, O[3]).rect(54, 26, 2, 12, O[1]);
  }, O[0]);
  augen(s, [22, 38], 24, mood, F[0]);
  s.rect(29, 31, 7, 4, KOHLE[2]).set(30, 31, KOHLE[4]);
  s.set(32, 35, F[0]).set(32, 36, F[0]).rect(29, 37, 3, 1, F[0]).rect(33, 37, 3, 1, F[0]);
  if (mood === 'froh') s.rect(30, 38, 5, 4, PINK[2]).rect(32, 38, 1, 3, PINK[1]);
  s.rect(19, 34, 4, 2, 'cheek').rect(42, 34, 4, 2, 'cheek');
  extras(s, mood);
  return s;
}
function hase(mood) {
  const s = new Sprite(64, 76), F = FELL.hase;
  s.part((p) => {                                    // Ohren
    p.ellipse(24, 13, 5, 13, F[2]).ellipse(41, 12, 5, 13, F[2]);
    p.ellipse(24, 14, 2, 9, PINK[3]).ellipse(41, 13, 2, 9, PINK[3]);
    p.rect(21, 3, 1, 14, F[3]).rect(38, 2, 1, 14, F[3]);
  }, F[0]);
  s.part((p) => {
    p.ellipse(32, 60, 16, 15, F[2]);
    p.shadeShape(F[2], F, { depth: 2, highlight: 1 });
    p.ellipse(32, 60, 8, 9, F[3]);
    p.ellipse(25, 72, 5, 3, F[3]).ellipse(39, 72, 5, 3, F[3]);
    p.rect(25, 71, 1, 3, F[1]).rect(39, 71, 1, 3, F[1]);
  }, F[0]);
  s.part((p) => {
    p.ellipse(32, 36, 16, 13, F[2]);
    p.shadeShape(F[2], F, { depth: 2, highlight: 1 });
    p.ellipse(25, 42, 6, 4, F[3]).ellipse(39, 42, 6, 4, F[3]);
  }, F[0]);
  augen(s, [22, 38], 32, mood, F[0]);
  s.rect(31, 39, 3, 2, PINK[2]).set(32, 41, F[0]);
  s.rect(30, 43, 2, 3, 'white').rect(33, 43, 2, 3, 'white').set(32, 43, F[1]);
  if (mood === 'froh') s.set(28, 42, F[0]).set(36, 42, F[0]);
  s.rect(17, 40, 4, 2, 'cheek').rect(44, 40, 4, 2, 'cheek');
  extras(s, mood);
  return s;
}
const TIER_FN = { katze, hund, hase };

// ------------------------------------------------------------------------------------------------ Kuschelbox 58×61
const AKZENT = { katze: PINK, hund: TEAL, hase: GELB };                 // = palette[n] im Pack (Kissen)
const TAPETE = { katze: ['lavender4', 'lavender3'], hund: ['orange4', 'orange3'], hase: ['teal4', 'water4'] };
/** Futterbild am Giebel (Fisch, Knochen, Möhre), Mitte (cx, cy). */
function giebelBild(p, tier, cx, cy) {
  if (tier === 'katze') {
    p.ellipse(cx - 1, cy, 5, 3, BLAU[3]).poly([[cx + 3, cy], [cx + 7, cy - 3], [cx + 7, cy + 3]], BLAU[3]);
    p.set(cx - 4, cy - 1, KOHLE[1]).rect(cx - 2, cy + 1, 4, 1, BLAU[2]);
  } else if (tier === 'hund') {
    for (const dx of [-5, 4]) p.circle(cx + dx, cy - 1, 2.2, CREME[0]).circle(cx + dx, cy + 2, 2.2, CREME[0]);
    p.rect(cx - 4, cy - 2, 9, 5, CREME[0]);
    for (const dx of [-5, 4]) p.circle(cx + dx, cy - 1, 1.3, 'white').circle(cx + dx, cy + 2, 1.3, 'white');
    p.rect(cx - 4, cy - 1, 9, 3, 'white').rect(cx - 4, cy + 1, 9, 1, CREME[1]);
  } else {
    p.poly([[cx - 5, cy - 2], [cx + 5, cy - 1], [cx - 4, cy + 2]], ORANGE[2]);
    p.set(cx - 2, cy - 1, ORANGE[1]).set(cx + 1, cy, ORANGE[1]);
    p.rect(cx - 8, cy - 3, 3, 1, LAUB[2]).rect(cx - 8, cy - 1, 3, 1, LAUB[3]).set(cx - 7, cy - 2, LAUB[2]);
  }
}
function spielzeug(p, tier, x, y) {
  if (tier === 'katze') {
    p.circle(x + 6, y + 6, 6, LILA[2]);
    p.line(x + 1, y + 3, x + 10, y + 9, LILA[3]).line(x + 3, y + 1, x + 11, y + 6, LILA[1]).line(x + 1, y + 8, x + 7, y + 11, LILA[3]);
    p.line(x + 11, y + 10, x + 16, y + 12, LILA[2]);
  } else if (tier === 'hund') {
    p.circle(x + 6, y + 6, 6, ROT[2]);
    p.rect(x, y + 5, 13, 2, 'white');
    p.set(x + 3, y + 2, ROT[4]).set(x + 4, y + 2, ROT[4]);
  } else {
    p.poly([[x, y + 9], [x + 13, y + 4], [x + 14, y + 8], [x + 1, y + 11]], ORANGE[2]);
    p.rect(x + 4, y + 7, 1, 2, ORANGE[1]).rect(x + 8, y + 6, 1, 2, ORANGE[1]);
    p.rect(x + 13, y + 2, 4, 2, LAUB[2]).rect(x + 14, y + 5, 4, 2, LAUB[3]);
  }
}
function box(tier) {
  const s = new Sprite(116, 122), A = AKZENT[tier], T = TAPETE[tier];
  s.part((p) => {                                    // Rückwand mit Tupfen
    p.rect(10, 22, 96, 92, T[0]);
    for (let y = 30, row = 0; y < 100; y += 12, row++) for (let x = 16 + (row % 2) * 8; x < 102; x += 16) p.rect(x, y, 3, 3, T[1]).set(x + 1, y - 1, T[1]);
    p.rect(10, 22, 96, 4, T[1]);
    p.rect(10, 100, 96, 14, BIRKE[3]);               // Holzboden
    for (let x = 18; x < 106; x += 16) p.rect(x, 100, 1, 14, BIRKE[2]);
    p.rect(10, 100, 96, 1, BIRKE[2]);
  }, null);
  s.part((p) => {                                    // Pfosten und vorderes Brett
    p.rect(2, 20, 10, 102, BIRKE[2]).rect(104, 20, 10, 102, BIRKE[2]);
    p.rect(2, 20, 2, 102, BIRKE[3]).rect(110, 20, 4, 102, BIRKE[1]);
    p.rect(2, 112, 112, 10, BIRKE[2]).rect(2, 112, 112, 2, BIRKE[3]).rect(2, 120, 112, 2, BIRKE[1]);
    for (const x of [22, 58, 94]) p.rect(x, 115, 2, 2, BIRKE[1]);
  }, BIRKE[0]);
  s.part((p) => {                                    // Kissen
    p.ellipse(58, 104, 40, 9, A[2]);
    p.ellipse(58, 102, 33, 6, A[3]);
    p.ellipse(52, 100, 16, 2, A[4]);
  }, A[0]);
  s.part((p) => {                                    // Napf (leer)
    p.poly([[86, 104], [110, 104], [106, 115], [90, 115]], BLAU[2]);
    p.rect(87, 108, 21, 2, BLAU[3]).rect(91, 113, 14, 2, BLAU[1]);
    p.ellipse(98, 104, 12, 3, BLAU[3]).ellipse(98, 104, 9, 2, BLAU[1]);
  }, BLAU[0]);
  s.part((p) => spielzeug(p, tier, 13, 101), 'auto');
  s.part((p) => {                                    // Dach mit Futterbild
    p.poly([[58, 1], [-1, 26], [117, 26]], A[2]);
    for (let y = 2; y < 26; y++) for (let x = 0; x < 58; x++) if (p.get(x, y) === r(A[2])) p.set(x, y, A[3]);
    for (let y = 8; y < 26; y += 6) for (let x = 0; x < 116; x++) {
      const c = p.get(x, y);
      if (c === r(A[3])) p.set(x, y, A[2]); else if (c === r(A[2])) p.set(x, y, A[1]);
    }
    p.rect(0, 22, 116, 4, A[1]);
    p.circle(58, 14, 8, CREME[3]).circle(58, 14, 7, A[4]);
    giebelBild(p, tier, 58, 14);
  }, A[0]);
  return s;
}
/** Goldener Rand für das gewählte Tier: die äußeren 3 px der Box (Dach und Pfosten). */
function auswahl() {
  const b = box('katze'), s = new Sprite(116, 122);
  const on = (x, y) => b.get(x, y) !== null;
  for (let y = 0; y < 122; y++) for (let x = 0; x < 116; x++) {
    if (!on(x, y)) continue;
    let d = 9;
    for (let k = 1; k <= 3 && d === 9; k++) {
      if (!on(x - k, y) || !on(x + k, y) || !on(x, y - k) || !on(x, y + k) || x - k < 0 || x + k > 115 || y + k > 121) d = k;
    }
    if (d === 1) s.set(x, y, GELB[1]);
    else if (d === 2) s.set(x, y, GELB[2]);
    else if (d === 3) s.set(x, y, GELB[3]);
  }
  for (const [x, y] of [[58, 2], [6, 30], [109, 30]]) s.sparkle(x, y, 'white', 2, GELB[4]);
  return s;
}
function futter(tier) {
  const s = new Sprite(24, 10);
  if (tier === 'hase') {
    s.part((p) => {
      p.poly([[3, 7], [10, 1], [12, 3], [5, 8]], ORANGE[2]).poly([[11, 8], [18, 2], [20, 4], [13, 9]], ORANGE[2]);
      p.rect(10, 0, 3, 2, LAUB[2]).rect(18, 1, 3, 2, LAUB[2]);
    }, ORANGE[0]);
    return s;
  }
  const c = tier === 'katze' ? [ORANGE[1], ORANGE[2], ORANGE[3]] : [NUSS[2], NUSS[3], HOLZ[3]];
  s.part((p) => {
    p.ellipse(12, 8, 10, 3, c[1]);
    for (let i = 0; i < 14; i++) p.rect(3 + ((i * 7) % 17), 4 + ((i * 3) % 4), 2, 2, c[i % 3]);
  }, 'auto');
  return s;
}
function zuhause() {
  const s = new Sprite(52, 44);
  s.part((p) => {
    p.rect(4, 2, 44, 36, CREME[3]);
    p.rect(8, 6, 36, 28, 'teal4');
    p.poly([[26, 12], [12, 22], [40, 22]], ROT[2]);
    p.rect(15, 22, 22, 12, BIRKE[3]).rect(23, 26, 6, 8, HOLZ[2]);
    p.ascii(['.pp.pp.', 'ppppppp', '.ppppp.', '..ppp..', '...p...'], { p: PINK[2] }, 23, 5);
  }, TEAL[1]);
  s.part((p) => { p.rect(14, 38, 24, 5, HOLZ[2]).rect(14, 38, 24, 1, HOLZ[3]); }, HOLZ[0]);
  return s;
}
function portrait(tier) {
  const s = new Sprite(48, 52), T = TAPETE[tier];
  const inner = new Sprite(40, 40);
  inner.rect(0, 0, 40, 40, T[0]);
  inner.rect(0, 30, 40, 10, AKZENT[tier][3]);
  const dy = { katze: -9, hund: -10, hase: -15 }[tier];
  inner.blit(TIER_FN[tier]('wach'), -12, dy);
  s.part((p) => {
    p.rect(1, 1, 46, 50, 'white');
    p.blit(inner, 4, 4);
    p.rect(1, 45, 46, 6, 'white');
  }, CREME[0]);
  s.rect(20, 0, 8, 4, GELB[3]).rect(20, 0, 8, 1, GELB[4]);            // Klebestreifen
  return s;
}
function tafel() {
  const s = new Sprite(134, 90);
  s.part((p) => {                                    // Beine
    p.rect(18, 70, 6, 20, HOLZ[2]).rect(110, 70, 6, 20, HOLZ[2]);
    p.rect(14, 86, 14, 4, HOLZ[1]).rect(106, 86, 14, 4, HOLZ[1]);
  }, HOLZ[0]);
  s.part((p) => {
    p.rrect(2, 4, 130, 72, HOLZ[2], 3);
    p.shadeShape(HOLZ[2], HOLZ, { depth: 2, highlight: 1 });
    p.rect(8, 10, 118, 60, CREME[3]);
    p.rect(8, 10, 118, 2, CREME[1]);
    // Wimpel
    for (let i = 0; i < 9; i++) {
      const x = 12 + i * 13, c = [PINK[2], GELB[2], TEAL[3], LILA[3]][i % 4];
      p.poly([[x, 12], [x + 9, 12], [x + 4.5, 19]], c);
    }
    p.line(8, 12, 126, 12, CREME[0]);
    // Pfeil
    p.rect(64, 41, 14, 6, TEAL[2]).poly([[77, 35], [86, 44], [77, 53]], TEAL[2]);
    p.rect(64, 41, 13, 2, TEAL[3]);
    // Haus mit Herz-Tür
    p.poly([[106, 22], [88, 38], [124, 38]], ROT[2]);
    p.poly([[106, 22], [88, 38], [106, 38]], ROT[3]);
    p.rect(91, 38, 30, 26, BIRKE[3]).rect(91, 38, 30, 2, BIRKE[2]);
    p.rect(101, 48, 10, 16, HOLZ[2]).rect(101, 48, 10, 1, HOLZ[3]);
    p.ascii(['pp.pp', 'ppppp', '.ppp.', '..p..'], { p: PINK[2] }, 104, 52);
    p.rect(93, 42, 6, 6, GLAS[2]).set(94, 43, 'white');
    p.rect(114, 42, 6, 6, GLAS[2]).set(115, 43, 'white');
  }, HOLZ[0]);
  return s;
}
function eingang() {
  const s = new Sprite(40, 64);
  s.part((p) => {
    p.rect(4, 8, 32, 56, TEAL[2]);
    p.rect(4, 8, 2, 56, TEAL[3]).rect(34, 8, 2, 56, TEAL[1]);
    p.rect(9, 36, 22, 22, TEAL[1]).rect(10, 37, 20, 20, TEAL[2]).rect(10, 37, 20, 1, TEAL[3]);   // Kassette
    p.circle(20, 22, 8, CREME[3]).circle(20, 22, 7, GLAS[2]);
    p.rect(15, 17, 6, 2, GLAS[3]).set(15, 17, 'white');
    pfote(p, 17, 21, 'white');
    p.rect(28, 40, 3, 3, GOLD[2]).set(28, 40, GOLD[4]).set(30, 42, GOLD[1]);
    p.rect(4, 60, 32, 4, TEAL[1]);
  }, TEAL[0]);
  s.part((p) => {                                    // Vordach mit Streifen
    p.rect(0, 2, 40, 6, CREME[3]);
    for (let x = 0; x < 40; x += 8) p.rect(x, 2, 4, 6, TEAL[3]);
    for (let x = 1; x < 40; x += 4) p.rect(x, 8, 2, 1, x % 8 < 4 ? TEAL[3] : CREME[3]);
  }, TEAL[0]);
  return s;
}
function symbol() {
  const s = new Sprite(14, 14);
  s.ascii([
    '...ooo..ooo...',
    '..olbboolbbo..',
    '..obbboobbbo..',
    '.ooooo..ooooo.',
    'olbo......olbo',
    'obbo.oooo.obbo',
    '.oo.olbbbo.oo.',
    '...olbbbbbo...',
    '..obppbbppbo..',
    '..obppppppbo..',
    '..obbppppbbo..',
    '...obbppbbo...',
    '....oooooo....',
    '..............',
  ], { o: 'walnut0', b: 'walnut2', l: 'walnut3', p: 'pink3' });
  s.set(5, 8, 'pink4');
  return s;
}

// ------------------------------------------------------------------------------------------------ Blatt
const bildOrt = ortsbild();
const sheet = new SheetBuilder('ort-tierheim');
sheet.add(ORT, bildOrt, { logical: [BREITE, MAX_H] });
sheet.add(ORT + '.fenster.nacht', nachtGlas(false), { pivot: { x: 0, y: 0 } });
sheet.add(ORT + '.fenster.mond', nachtGlas(true), { pivot: { x: 0, y: 0 } });
sheet.add(ORT + '.eingang', eingang(), { logical: [20, 32] });
for (const t of TIERE) sheet.add(ORT + '.box.' + t, box(t), { logical: [58, 61] });
sheet.add(ORT + '.auswahl', auswahl(), { logical: [58, 61] });
for (const t of TIERE) for (const m of ['wach', 'froh', 'schlaf']) sheet.add(ORT + '.' + t + '.' + m, TIER_FN[t](m), { logical: [32, 38] });
for (const t of TIERE) sheet.add(ORT + '.futter.' + t, futter(t), { logical: [12, 5] });
sheet.add(ORT + '.zuhause', zuhause(), { logical: [26, 22] });
sheet.add(ORT + '.tafel', tafel(), { logical: [67, 45] });
for (const t of TIERE) sheet.add(ORT + '.bild.' + t, portrait(t), { logical: [24, 26] });
sheet.add('ui.ort.freizeitorte:tierheim', symbol(), { logical: [7, 7] });
sheet.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) vorschau();

/** Prüfbilder (nicht nach art/): Ort mit Dingen an ihren Plätzen (wie overlay), Nacht, Ausschnitte 3×. */
function vorschau() {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const szene = (nacht, froh) => {
    const h = new Sprite(SW, SH);
    for (let y = 0; y < SH; y++) {
      const t = Math.min(1, y / Y(60));
      h.rect(0, y, SW, 1, nacht ? mix('skyNightTop', 'skyNightBot', t) : mix('skyDayTop', 'skyDayBot', t));
    }
    h.blit(bildOrt, 0, 0);
    if (nacht) for (const [i, fx] of FENSTER.entries()) h.blit(nachtGlas(i === 1), X(fx) + GX, Y(FY) + GY);
    const at = (spr, lx, bottom) => h.blit(spr, X(lx), Y(bottom) - spr.h);
    at(eingang(), 3, BODEN);
    TIERE.forEach((t, n) => {
      const x = 35 + n * 68, y = BODEN - 61;
      at(box(t), x, BODEN);
      if (froh && n === 2) at(zuhause(), x + 16, y + 54);
      else at(TIER_FN[t](nacht ? 'schlaf' : froh ? 'froh' : 'wach'), x + 13, y + 54);
      if (froh) at(futter(t), x + 43, y + 54);
      if (n === (froh ? 1 : 0)) at(auswahl(), x, BODEN);
    });
    at(tafel(), 254, BODEN);
    at(portrait(TIERE[froh ? 1 : 0]), 254 + 6, BODEN - 45 + 33);
    return nacht ? h.night(NIGHT_ALPHA, NIGHT) : h;
  };
  szene(false, false).toPNG(join(dir, 'ort-tierheim-tag.png'), 1);
  szene(false, true).toPNG(join(dir, 'ort-tierheim-froh.png'), 1);
  szene(true, false).toPNG(join(dir, 'ort-tierheim-nacht.png'), 1);
  const t = szene(false, true);
  t.crop(0, 150, 360, 300).toPNG(join(dir, 'ort-tierheim-zoom-links.png'), 3);
  t.crop(340, 150, 360, 300).toPNG(join(dir, 'ort-tierheim-zoom-rechts.png'), 3);
  const k = new Sprite(120, 20); k.rect(0, 0, 120, 20, 'cream2'); k.blit(symbol(), 3, 3);
  const kn = new Sprite(20, 20); kn.rect(0, 0, 20, 20, NIGHT); kn.blit(symbol(), 3, 3); k.blit(kn, 22, 0);
  k.toPNG(join(dir, 'ort-tierheim-symbol.png'), 8);
  console.log(`Vorschau: ${dir}\\ort-tierheim-*.png`);
}
