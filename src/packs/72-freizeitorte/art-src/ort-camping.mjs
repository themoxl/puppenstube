// Campingplatz (Pack 72-freizeitorte, Ort 'freizeitorte:camping') in HD: Blatt art/ort-camping.png + .json.
// Start: node src/packs/72-freizeitorte/art-src/ort-camping.mjs [--vorschau]
//
// Bestand (Frame → Herkunft in src/packs/72-freizeitorte.js; Ort 350 × 264 logisch, Boden y 186, draußen, Himmel):
//   ort.freizeitorte:camping            700×528  outdoorBackdrop('camping'): zwei Bergketten mit Schnee (Ferne, ohne
//                                                Umriss), Bergsee mit Glanzstrichen und Ruderboot, Waldrand aus Tannen
//                                                (Themenfarbe laub: nur RAMPS.green), Wiese und Rasen (Themenfarbe gras:
//                                                nur RAMPS.grass), Sandweg vorn mit Kieseln und Blumen. Neu in HD: kleine
//                                                Holzhütte „Rezeption“ links (die Tür des Ortes sitzt in ihr), Wegweiser mit
//                                                Zelt zwischen Zelt und Korb, Wohnwagen mit Markise hinter der Decke,
//                                                Laterne am rechten Rand. Himmel durchsichtig. Pixel (0, 0) = logisch (0, −48).
//   ort.freizeitorte:camping.eingang     40×64   station 'camping-eingang' (door(), Portal heim): Holztür mit Vordach.
//   ort.freizeitorte:camping.zelt.flach 164×100  'camping-zelt' phase 0: Bodenplane ausgerollt, zwei Stangen, Zeltstoff
//   ort.freizeitorte:camping.zelt.auf   164×100           phase 1: orangefarbenes Zelt steht        (gerollt)
//   ort.freizeitorte:camping.zelt.warm  164×100           phase 2: türkis, innen warmes Licht (nach dem Schlafen)
//   ort.freizeitorte:camping.zelt.schein 164×100 glowSprite nachts bei phase 2: der Eingang leuchtet warm.
//   ort.freizeitorte:camping.korb.zu/.offen/.voll   66×50  'camping-picknickkorb' basket(): zu, offen mit Apfel und
//                                                Käse, voll (dazu Brot und Saftflasche).
//   ort.freizeitorte:camping.decke.leer/.gedeckt 140×36  'camping-picknick': gestreifte Decke, ab phase 1 zwei Teller.
//   ort.freizeitorte:camping.fernrohr.tief/.mitte/.hoch 102×84  'camping-sterne': Fernrohr hebt sich je Stufe, mehr Sterne.
//   ui.ort.freizeitorte:camping          14×14   Ortssymbol (Landkarte, Ortsknopf, Zieltafel): Zelt mit Fähnchen.
// Alle Typ-Bilder heißen ort.<Ort>.*: Sie liegen so auf der Ortsseite, die erst mit dem Ort dekodiert wird (Bildspeicher
// Phase 1 bleibt gleich); bis dahin zeichnen die alten Funktionen (Rückfall). Typen mit spriteTheme: Ihr Bodenschatten
// ist aus RAMPS.grass und folgt der Jahreszeit wie die Wiese. Bewegt bleibt Code (backdropDyn: Glitzern auf dem See).
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Sprite, RAMPS, PAL, mix, resolve, NIGHT, NIGHT_ALPHA } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const ORT = 'ort.freizeitorte:camping';
const BREITE = 350, BODEN = 186, TOP = 48, MAX_H = 264;
const SW = 2 * BREITE, SH = 2 * MAX_H;
const X = (lx) => Math.round(2 * lx);
const Y = (ly) => Math.round(2 * (ly + TOP));

const GRAS = RAMPS.grass, LAUB = RAMPS.green, HOLZ = RAMPS.wood, BIRKE = RAMPS.birch, NUSS = RAMPS.walnut;
const ROT = RAMPS.red, ORANGE = RAMPS.orange, TEAL = RAMPS.teal, BLAU = RAMPS.blue, GOLD = RAMPS.gold;
const CREME = RAMPS.cream, PINK = RAMPS.pink, GLAS = RAMPS.glass, WASSER = RAMPS.water, LAMPE = RAMPS.lamp;
const STEIN = RAMPS.stone, KOHLE = RAMPS.charcoal, GELB = RAMPS.yellow, LILA = RAMPS.lilac, POR = RAMPS.porcelain;

// fester Zufall (gleiches Bild bei jedem Lauf)
const hash = (n) => {
  let h = (n * 374761393 + 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// ------------------------------------------------------------------------------------------------ Ferne: Berge
// Gipfel (logisch): cx, Gipfelhöhe, Steigung. Flanken als Hyperbel (runde Spitze), Licht von links.
const FERN = [
  { cx: 18, top: 70, k: 0.62 }, { cx: 104, top: 56, k: 0.72 }, { cx: 192, top: 72, k: 0.62 },
  { cx: 280, top: 58, k: 0.7 }, { cx: 362, top: 70, k: 0.6 },
];
const NAH = [
  { cx: 58, top: 94, k: 0.55 }, { cx: 150, top: 102, k: 0.5 }, { cx: 236, top: 90, k: 0.58 }, { cx: 326, top: 100, k: 0.52 },
];
function berge(s, peaks, farben, schnee, baseY) {
  const col = Object.fromEntries(Object.entries(farben).map(([k, v]) => [k, resolve(v)]));
  const yb = Y(baseY);
  // höchste Gipfel zuerst (sie stehen hinten), niedrigere davor: so entstehen schräge Kanten statt senkrechter Nähte
  for (const p of [...peaks].sort((a, b) => a.top - b.top)) {
    const gy = Y(p.top);
    for (let sx = 0; sx < SW; sx++) {
      const dx = (sx + 0.5) / 2 - p.cx, top = p.top + p.k * (Math.sqrt(dx * dx + 16) - 4);
      const y0 = Math.max(0, Math.round(Y(top)));
      if (y0 >= yb) continue;
      // Schneegrenze: Zacken (Dreieckswelle + Zufall)
      const zz = Math.abs(((sx + p.cx * 3) % 10) - 5) - 2;
      const sl = gy + schnee + zz + Math.floor(hash(sx * 7 + p.cx) * 3);
      for (let sy = y0; sy < yb; sy++) {
        const schatten = sx - X(p.cx) > (sy - gy) * 0.3 + 1;
        let c = schatten ? col.dunkel : col.grund;
        if (sy < sl) c = schatten ? col.schneeD : col.schnee;
        else if (sy < sl + 2 && (sx + sy) % 2 === 0) c = schatten ? col.schneeD : col.schnee;   // weicher Rand
        if (sy - y0 < 1) c = schatten ? (sy < sl ? col.schneeD : col.dunkel) : (sy < sl ? PAL.white : col.licht);
        s.set(sx, sy, c);
      }
    }
  }
}

// ------------------------------------------------------------------------------------------------ See
const SEE0 = 136, SEE1 = 149;
function see(s) {
  const y0 = Y(SEE0), y1 = Y(SEE1);
  s.rect(0, y0, SW, y1 - y0, WASSER[3]);
  s.rect(0, y0, SW, 1, GLAS[3]);                    // ferne Uferlinie im Dunst
  s.rect(0, y0 + 1, SW, 2, 'teal4');
  s.dither(0, y0 + 3, SW, 2, 'teal4', { only: WASSER[3] });
  // Spiegelung der Berge: kurze, helle Striche
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(hash(i * 31 + 7) * (SW - 12)), y = y0 + 6 + Math.floor(hash(i * 17 + 3) * (y1 - y0 - 10));
    s.rect(x, y, 4 + (i % 4) * 2, 1, i % 3 ? WASSER[4] : GLAS[3]);
  }
  s.rect(0, y1 - 2, SW, 2, 'teal4');                // nahes Ufer
  ruderboot(s, X(300), y0 + 10);
}
/** Ruderboot weit draußen (hell, ohne Umriss). Fuß links bei (x, y). */
function ruderboot(s, x, y) {
  s.rect(x + 2, y, 16, 2, 'coral3').rect(x, y - 1, 20, 1, 'coral4').rect(x + 4, y + 2, 12, 1, 'coral2');
  s.rect(x + 7, y - 3, 6, 2, CREME[2]);              // Sitzbank mit Paddel
  s.line(x + 2, y - 4, x + 18, y + 3, 'birch2');
}

// ------------------------------------------------------------------------------------------------ Waldrand
/** Tanne: Fuß (Stammmitte) bei Sprite (cx, by), Höhe h (Sprite-px). t = [Schatten, Grund, Licht] aus LAUB. */
function tanne(s, cx, by, h, t) {
  const stamm = Math.max(4, Math.round(h * 0.14));
  s.rect(cx - 1, by - stamm, 3, stamm, 'birch1').set(cx - 1, by - stamm, 'birch2');
  const top = by - h, stufen = 4;
  for (let i = 0; i < stufen; i++) {
    const ty = top + Math.round(i * (h - stamm) * 0.2);
    const ty1 = top + Math.round((i + 1) * (h - stamm) * 0.2 + (h - stamm) * 0.2);
    const hw = Math.round((h * 0.17) + i * h * 0.085);
    for (let y = ty; y < ty1; y++) {
      const f = (y - ty + 1) / (ty1 - ty);
      const w = Math.max(1, Math.round(hw * f));
      for (let x = cx - w; x <= cx + w; x++) {
        let c = t[1];
        if (x > cx + Math.max(0, w * 0.25)) c = t[0];
        else if (x < cx - w + 2 && y > ty + 1) c = t[2];
        s.set(x, y, c);
      }
    }
    // gezackte Unterkante der Stufe
    const w = hw;
    for (let x = cx - w; x <= cx + w; x += 3) s.set(x + 1, ty1, x > cx ? t[0] : t[1]);
  }
  s.set(cx, top - 1, t[2]);
}
// Tannen in Gruppen; dazwischen bleibt der See sichtbar (logisch x, Höhe in Sprite-px)
const HINTEN = [[8, 40], [20, 50], [33, 38], [104, 46], [116, 56], [128, 42], [196, 44], [208, 54], [222, 40],
  [300, 48], [312, 58], [326, 44], [344, 50]];
const VORN = [[48, 74], [62, 88], [138, 70], [236, 80], [250, 66], [286, 72], [354, 84]];
function wald(s) {
  for (const [lx, h] of HINTEN) tanne(s, X(lx), Y(153), h, [LAUB[3], LAUB[4], LAUB[4]]);
  for (const [lx, h] of VORN) tanne(s, X(lx), Y(161 + (lx % 3)), h, [LAUB[2], LAUB[3], LAUB[4]]);
}

// ------------------------------------------------------------------------------------------------ Wiese, Rasen, Weg
const WEG0 = 196, WEG1 = 207;
function wiese(s) {
  const y0 = Y(SEE1), yb = Y(BODEN);
  s.rect(0, y0, SW, Y(160) - y0, GRAS[4]);
  s.rect(0, Y(160), SW, yb - Y(160), GRAS[3]);
  s.dither(0, Y(160) - 2, SW, 2, GRAS[3], { only: GRAS[4] });
  // Grashalme und Blumen in der Wiese (klein, hell)
  for (let i = 0; i < 120; i++) {
    const x = Math.floor(hash(i * 3 + 1) * SW), y = Y(162) + Math.floor(hash(i * 5 + 2) * (yb - Y(162) - 2));
    s.set(x, y, GRAS[2]).set(x + 1, y - 1, GRAS[2]);
  }
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(hash(i * 7 + 9) * SW), y = Y(152) + Math.floor(hash(i * 11 + 4) * (yb - Y(152) - 4));
    s.set(x, y, ['pink3', 'yellow3', 'white', 'lilac3'][i % 4]);
  }
}
function rasen(s) {
  const y0 = Y(BODEN);
  s.rect(0, y0, SW, SH - y0, GRAS[2]);
  s.rect(0, y0, SW, 1, GRAS[3]);
  // Sandweg
  const w0 = Y(WEG0), w1 = Y(WEG1);
  s.rect(0, w0, SW, w1 - w0, BIRKE[3]);
  s.rect(0, w0, SW, 1, GRAS[1]);
  s.rect(0, w0 + 1, SW, 1, BIRKE[2]);
  s.rect(0, w0 + 2, SW, 1, BIRKE[4]);
  s.rect(0, w1 - 1, SW, 1, BIRKE[2]);
  s.dither(0, w1 - 3, SW, 2, BIRKE[2], { only: BIRKE[3] });
  for (let i = 0; i < 60; i++) {                     // Kiesel
    const x = Math.floor(hash(i * 19 + 3) * (SW - 4)), y = w0 + 4 + Math.floor(hash(i * 23 + 5) * (w1 - w0 - 8));
    if (i % 3 === 0) s.rect(x, y, 3, 2, STEIN[3]).set(x, y + 1, STEIN[2]).set(x + 2, y + 1, STEIN[2]);
    else s.set(x, y, i % 2 ? BIRKE[2] : BIRKE[4]);
  }
  // Rasen: Büschel, Blumen
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(hash(i * 29 + 1) * (SW - 4));
    const y = i % 2 ? y0 + 3 + Math.floor(hash(i * 3) * (w0 - y0 - 6)) : w1 + 3 + Math.floor(hash(i * 5) * (SH - w1 - 6));
    s.set(x, y, GRAS[1]).set(x + 2, y, GRAS[1]).set(x + 1, y - 1, GRAS[1]).set(x + 1, y - 2, GRAS[3]);
  }
  for (let i = 0; i < 34; i++) {
    const x = 4 + Math.floor(hash(i * 37 + 8) * (SW - 8));
    const y = i % 3 ? w1 + 6 + Math.floor(hash(i * 7) * (SH - w1 - 10)) : y0 + 4 + Math.floor(hash(i * 9) * (w0 - y0 - 7));
    const c = [['pink3', 'pink1'], ['yellow2', 'yellow1'], ['white', 'cream1'], ['lilac3', 'lilac1']][i % 4];
    s.set(x, y - 1, c[0]).set(x - 1, y, c[0]).set(x + 1, y, c[0]).set(x, y + 1, c[0]).set(x, y, 'yellow3');
    s.set(x + 1, y + 1, c[1]).set(x, y + 2, GRAS[1]);
  }
}

// ------------------------------------------------------------------------------------------------ Hütte (Rezeption)
const HUETTE_X0 = 0, HUETTE_X1 = 42, WAND_Y = 146, FIRST_Y = 122;
function huette(s) {
  const x0 = X(HUETTE_X0), x1 = X(HUETTE_X1), wy = Y(WAND_Y), by = Y(BODEN);
  // Blockwand aus Stämmen
  s.part((p) => {
    p.rect(x0, wy, x1 - x0, by - wy, BIRKE[2]);
    for (let y = wy; y < by; y += 7) {
      p.rect(x0, y, x1 - x0, 1, BIRKE[3]);
      p.rect(x0, y + 5, x1 - x0, 1, BIRKE[1]);
      p.rect(x0, y + 6, x1 - x0, 1, BIRKE[0]);
      for (let x = x0 + 6 + (y % 14); x < x1 - 4; x += 19) p.set(x, y + 3, BIRKE[1]).set(x + 1, y + 2, BIRKE[1]);   // Astlöcher
    }
    p.rect(x1 - 4, wy, 4, by - wy, BIRKE[1]);         // Eckbalken rechts im Schatten
    p.rect(x1 - 4, wy, 1, by - wy, BIRKE[2]);
  }, BIRKE[0]);
  // Fenster mit Läden und Blumenkasten
  const fx = X(28), fy = Y(156), fw = X(10), fh = X(11);
  s.part((p) => {
    p.rect(fx - 6, fy, 6, fh, TEAL[3]).rect(fx + fw, fy, 6, fh, TEAL[2]);   // Läden
    for (let k = 2; k < fh; k += 4) p.rect(fx - 5, fy + k, 4, 1, TEAL[1]).rect(fx + fw + 1, fy + k, 4, 1, TEAL[1]);
    p.rect(fx, fy, fw, fh, BIRKE[3]);
    p.rect(fx + 2, fy + 2, fw - 4, fh - 4, GLAS[2]);
    p.rect(fx + 2, fy + 2, fw - 4, 4, GLAS[3]).set(fx + 3, fy + 3, 'white').set(fx + 4, fy + 3, 'white');
    p.rect(fx + fw / 2 - 1, fy + 2, 2, fh - 4, BIRKE[3]).rect(fx + 2, fy + fh / 2, fw - 4, 2, BIRKE[3]);
    p.rect(fx + 2, fy + 6, 4, fh - 8, PINK[3]).rect(fx + fw - 6, fy + 6, 4, fh - 8, PINK[3]);   // Gardinen
  }, NUSS[1]);
  s.part((p) => {
    p.rect(fx - 4, fy + fh + 1, fw + 8, 5, HOLZ[2]).rect(fx - 4, fy + fh + 1, fw + 8, 1, HOLZ[3]);
    for (let i = 0; i < 6; i++) {
      const bx = fx - 2 + i * 4, c = [PINK[2], GELB[2], 'white'][i % 3];
      p.rect(bx, fy + fh - 2, 3, 3, c).set(bx + 1, fy + fh - 1, GELB[3]).set(bx + 1, fy + fh + 1, 'teal2');
    }
  }, NUSS[1]);
  // Satteldach (rot, keine Themenfarbe: es ist nicht das Haus der Familie)
  const fx0 = X(HUETTE_X0 - 3), fx1 = X(HUETTE_X1 + 3), mx = X((HUETTE_X0 + HUETTE_X1) / 2), ty = Y(FIRST_Y);
  s.part((p) => {
    // Giebel (Holz) unter dem Dach
    p.poly([[mx, ty + 6], [x0 + 2, wy + 1], [x1 - 2, wy + 1]], BIRKE[3]);
    for (let y = ty + 10; y < wy; y += 6) for (let x = x0; x < x1; x++) if (p.get(x, y)) p.set(x, y, BIRKE[2]);
    // rundes Fenster mit Zelt im Giebel
    const cx = mx, cy = Y(FIRST_Y + 15);
    p.circle(cx, cy, 6, HOLZ[1]).circle(cx, cy, 5, CREME[3]);
    p.poly([[cx, cy - 3], [cx - 4, cy + 3], [cx + 4, cy + 3]], ORANGE[2]);
    p.rect(cx, cy + 1, 1, 2, ORANGE[0]);
  }, BIRKE[0]);
  s.part((p) => {
    for (let side = -1; side <= 1; side += 2) {
      const pts = side < 0
        ? [[mx, ty], [mx - 4, ty], [fx0, wy - 2], [fx0, wy + 4], [fx0 + 8, wy + 4], [mx, ty + 10]]
        : [[mx, ty], [mx + 4, ty], [fx1, wy - 2], [fx1, wy + 4], [fx1 - 8, wy + 4], [mx, ty + 10]];
      p.poly(pts, side < 0 ? ROT[3] : ROT[2]);
    }
    // Schindelreihen
    for (let y = ty + 6; y < wy + 4; y += 5) {
      for (let x = fx0; x < fx1; x++) {
        const c = p.get(x, y);
        if (c === ROT[3]) p.set(x, y, ROT[2]);
        else if (c === ROT[2]) p.set(x, y, ROT[1]);
      }
    }
    p.rect(mx - 3, ty - 1, 7, 2, ROT[4]);
  }, ROT[0]);
  // Schatten unter dem Dach auf der Wand
  for (let x = x0; x < x1; x++) if (s.get(x, wy + 5) === BIRKE[2] || s.get(x, wy + 5) === BIRKE[3]) s.set(x, wy + 5, BIRKE[1]);
}

// ------------------------------------------------------------------------------------------------ Wegweiser, Wohnwagen, Laterne
function wegweiser(s) {
  const cx = X(129), by = Y(BODEN);
  s.part((p) => {
    p.rect(cx - 2, by - 52, 4, 52, HOLZ[2]).rect(cx - 2, by - 52, 1, 52, HOLZ[3]).rect(cx + 1, by - 52, 1, 52, HOLZ[1]);
    p.rect(cx - 14, by - 58, 28, 16, HOLZ[3]);
    p.shadeShape(HOLZ[3], HOLZ, { depth: 1, highlight: 1 });
    // Zeltbild auf dem Schild
    p.poly([[cx, by - 55], [cx - 8, by - 45], [cx + 8, by - 45]], ORANGE[2]);
    p.poly([[cx, by - 50], [cx - 3, by - 45], [cx + 3, by - 45]], NUSS[1]);
    p.rect(cx - 10, by - 45, 20, 1, HOLZ[1]);
  }, HOLZ[0]);
  s.rect(cx - 5, by - 1, 10, 1, GRAS[1]);
}
function wohnwagen(s) {
  const x0 = X(188), y0 = Y(148), w = X(48), h = X(20);
  // Markise rechts: rosa-weiß gestreift, Bogenkante, eine Stange
  s.part((p) => {
    const ax = x0 + w - 4, ay = y0 + 6, aw = 30;
    for (let x = 0; x < aw; x++) {
      const yt = ay + Math.round(x * 0.22), c = Math.floor(x / 5) % 2 ? CREME[3] : PINK[3];
      p.rect(ax + x, yt, 1, 9, c);
      if (x % 5 === 2) p.set(ax + x, yt + 9, c);
    }
    p.rect(ax + aw - 2, ay + 15, 2, Y(BODEN - 5) - ay - 15, KOHLE[3]);
  }, PINK[1]);
  s.part((p) => {
    p.rect(x0, y0 + 6, w, h - 6, CREME[2]);
    p.ellipse(x0 + 10, y0 + 10, 10, 10, CREME[2]).ellipse(x0 + w - 11, y0 + 10, 10, 10, CREME[2]);
    p.rect(x0 + 10, y0, w - 21, 12, CREME[2]);
    for (let y = y0 + h; y < y0 + h + 12; y++) for (let x = x0 - 12; x < x0 + w + 12; x++) p.set(x, y, null);
    p.rect(x0 + 8, y0 + 1, w - 18, 1, CREME[3]).rect(x0 + 3, y0 + 5, 1, 6, CREME[3]);
    p.rect(x0, y0 + h - 15, w, 9, TEAL[3]).rect(x0, y0 + h - 15, w, 1, TEAL[4]).rect(x0, y0 + h - 7, w, 1, TEAL[2]);
    p.rect(x0, y0 + h - 6, w, 6, CREME[1]);
    // Fenster mit Gardine, Tür
    p.rrect(x0 + 8, y0 + 7, 26, 13, GLAS[2], 3);
    p.rect(x0 + 11, y0 + 9, 20, 3, GLAS[3]).set(x0 + 12, y0 + 9, 'white');
    p.rect(x0 + 9, y0 + 8, 5, 11, PINK[3]).rect(x0 + 28, y0 + 8, 5, 11, PINK[3]).rect(x0 + 9, y0 + 8, 24, 2, PINK[2]);
    p.rrect(x0 + w - 24, y0 + 7, 14, h - 8, TEAL[2], 2);
    p.rect(x0 + w - 22, y0 + 10, 10, 7, GLAS[3]).rect(x0 + w - 13, y0 + 24, 2, 2, GOLD[3]);
  }, TEAL[1]);
  s.part((p) => {                                    // Rad und Stütze vorn
    p.circle(x0 + 30, y0 + h, 5, KOHLE[2]).circle(x0 + 30, y0 + h, 2, STEIN[3]);
    p.poly([[x0, y0 + h - 6], [x0 - 9, y0 + h - 2], [x0, y0 + h - 2]], STEIN[2]);
    p.rect(x0 - 9, y0 + h - 2, 2, 6, STEIN[1]);
  }, KOHLE[1]);
}
function laterne(s) {
  const cx = X(340), by = Y(BODEN);
  s.part((p) => {
    p.rect(cx - 1, by - 70, 3, 70, KOHLE[3]).rect(cx - 1, by - 70, 1, 70, STEIN[3]);
    p.rect(cx - 5, by - 3, 11, 3, KOHLE[2]);
    p.rect(cx - 6, by - 84, 13, 3, KOHLE[2]);                     // Haube
    p.rect(cx - 4, by - 81, 9, 10, LAMPE[2]).rect(cx - 3, by - 80, 3, 8, LAMPE[3]).set(cx - 3, by - 80, 'white');
    p.rect(cx - 5, by - 71, 11, 2, KOHLE[2]);
    p.rect(cx - 1, by - 87, 3, 3, KOHLE[3]);
  }, KOHLE[0]);
}

// ------------------------------------------------------------------------------------------------ Ortsbild
function ortsbild() {
  const s = new Sprite(SW, SH);
  berge(s, FERN, { grund: 'lavender3', dunkel: 'hairGrey3', licht: 'lavender4', schnee: 'lavender4', schneeD: 'porcelain2', rippe: 'lavender2' }, 14, SEE0 + 2);
  berge(s, NAH, { grund: 'porcelain1', dunkel: 'lavender2', licht: 'porcelain2', schnee: 'white', schneeD: 'porcelain2', rippe: 'lavender2' }, 6, SEE0 + 2);
  see(s);
  wiese(s);
  wald(s);
  wohnwagen(s);
  laterne(s);
  rasen(s);
  huette(s);
  wegweiser(s);
  return s;
}

// ------------------------------------------------------------------------------------------------ Dinge
/** Bodenschatten im Rasen (Themenfarbe gras): Ellipse am unteren Rand, Kern dunkler, Rand gedithert. */
function schatten(s, cx, cy, rx, ry) {
  s.ditherEllipse(cx, cy, rx + 2, ry + 1, GRAS[2]);
  s.ellipse(cx, cy, rx, ry, GRAS[2]);
  s.ditherEllipse(cx, cy, rx - 4, Math.max(1, ry - 1), GRAS[1]);
}

/** Tür der Hütte (20×32): Bretter, Fenster mit Gardine, Messingknauf, rotes Vordach. */
function eingang() {
  const s = new Sprite(40, 64);
  s.part((p) => {
    p.rect(4, 8, 32, 56, HOLZ[2]);
    for (let x = 10; x < 34; x += 8) p.rect(x, 10, 1, 54, HOLZ[1]).rect(x + 1, 10, 1, 54, HOLZ[3]);
    p.rect(4, 8, 2, 56, HOLZ[3]).rect(34, 8, 2, 56, HOLZ[1]);
    p.rect(6, 34, 28, 2, HOLZ[1]).rect(6, 36, 28, 1, HOLZ[3]);     // Querriegel
    p.rrect(11, 14, 18, 14, GLAS[2], 2);
    p.rect(13, 16, 14, 4, GLAS[3]).set(14, 16, 'white').set(15, 16, 'white');
    p.rect(12, 15, 3, 12, PINK[3]).rect(25, 15, 3, 12, PINK[3]).rect(12, 15, 16, 2, PINK[2]);
    p.rect(19, 17, 2, 10, HOLZ[3]);
    p.rect(28, 42, 3, 3, GOLD[2]).set(28, 42, GOLD[4]).set(30, 44, GOLD[1]);
    p.rect(4, 60, 32, 4, HOLZ[1]);
  }, HOLZ[0]);
  s.part((p) => {
    p.rect(0, 2, 40, 6, ROT[2]).rect(0, 2, 40, 2, ROT[3]).rect(2, 2, 6, 1, ROT[4]);
    for (let x = 2; x < 40; x += 6) p.rect(x, 7, 3, 2, ROT[1]);
  }, ROT[0]);
  return s;
}

/** Zelt 82×50. stufe 0: ausgerollt, 1: steht (orange), 2: gemütlich (türkis, Licht innen). */
function zelt(stufe) {
  const s = new Sprite(164, 100);
  const by = 94;
  schatten(s, 82, 95, 68, 4);
  if (stufe === 0) {
    // Bodenplane in Aufsicht (Trapez), Heringe, zwei Stangen mit Schnur, Zeltstoff aufgerollt
    s.part((p) => {
      p.poly([[30, 72], [134, 72], [150, 96], [14, 96]], TEAL[2]);
      p.poly([[30, 72], [134, 72], [136, 75], [28, 75]], TEAL[3]);
      for (let k = 0; k < 5; k++) p.line(44 + k * 19, 76, 38 + k * 22, 95, TEAL[1]);
      p.rect(16, 94, 132, 2, TEAL[1]);
    }, TEAL[0]);
    for (const hx of [10, 152]) s.rect(hx, 88, 2, 8, STEIN[3]).rect(hx - 1, 88, 4, 1, STEIN[2]);
    s.part((p) => {
      for (const px of [50, 110]) p.rect(px, 40, 4, 48, HOLZ[2]).rect(px, 40, 1, 48, HOLZ[3]).rect(px + 3, 40, 1, 48, HOLZ[1]);
      p.rect(49, 38, 6, 3, GOLD[2]).rect(109, 38, 6, 3, GOLD[2]);
    }, HOLZ[0]);
    s.line(54, 41, 110, 41, CREME[1]);
    s.line(50, 42, 22, 84, CREME[1]).line(114, 42, 142, 84, CREME[1]);
    s.part((p) => {                                  // gerollter Zeltstoff mit zwei Bändern
      p.rrect(60, 74, 46, 14, ORANGE[2], 4);
      p.rect(62, 75, 42, 3, ORANGE[3]).rect(62, 85, 42, 2, ORANGE[1]);
      p.ellipse(103, 81, 4, 6, ORANGE[3]).ellipse(103, 81, 2, 3, ORANGE[1]);
      p.rect(72, 74, 3, 14, TEAL[1]).rect(90, 74, 3, 14, TEAL[1]);
    }, ORANGE[0]);
    s.part((p) => {                                  // Holzhammer
      p.rect(118, 84, 14, 3, HOLZ[3]);
      p.rrect(130, 79, 8, 12, NUSS[2], 1).rect(131, 80, 2, 10, NUSS[3]);
    }, NUSS[0]);
    return s;
  }
  const R = stufe === 2 ? TEAL : ORANGE;
  const ax = 82, ay = 14;                            // First vorn
  // Abspannleinen und Heringe (hinter dem Zelt)
  s.line(ax - 6, ay + 6, 6, 90, CREME[1]).line(ax + 6, ay + 6, 158, 90, CREME[1]);
  for (const hx of [4, 156]) s.rect(hx, 88, 3, 7, STEIN[3]).rect(hx - 1, 88, 5, 1, STEIN[2]);
  s.part((p) => {
    // Seitenwand hinten rechts (Tiefe), dann Vorderseite als Dreieck
    p.poly([[ax, ay], [ax + 26, ay - 4], [156, by - 6], [150, by]], R[1]);
    p.poly([[ax, ay], [12, by], [150, by]], R[2]);
    // linke Hälfte im Licht
    for (let y = ay; y <= by; y++) for (let x = 0; x < ax; x++) if (p.get(x, y) === R[2]) p.set(x, y, R[3]);
    // Nähte und Stofffalten
    p.line(ax, ay, 46, by, R[2]).line(ax, ay, 118, by, R[1]);
    p.line(ax + 26, ay - 4, 156, by - 6, R[2]);
    p.line(ax - 1, ay + 1, 13, by - 1, R[4]);
  }, R[0]);
  // Eingang: Dreieck, Bahnen zurückgebunden
  const dy0 = 40, dw = 26;
  s.part((p) => {
    p.poly([[ax, dy0], [ax - dw, by], [ax + dw, by]], stufe === 2 ? LAMPE[2] : KOHLE[3]);
    if (stufe === 2) {
      p.poly([[ax, dy0 + 10], [ax - dw + 8, by], [ax + dw - 8, by]], LAMPE[3]);
      p.rect(ax - 18, by - 10, 36, 10, PINK[2]).rect(ax - 18, by - 10, 36, 2, PINK[3]);     // Schlafsack
      p.rect(ax - 16, by - 12, 10, 4, CREME[3]);                                             // Kissen
      p.rect(ax - 1, dy0 + 6, 2, 6, KOHLE[2]);                                               // Laterne innen
      p.rrect(ax - 3, dy0 + 12, 7, 9, LAMPE[1], 1).rect(ax - 1, dy0 + 14, 3, 5, 'white');
    } else {
      p.poly([[ax, dy0 + 14], [ax - dw + 10, by], [ax + dw - 10, by]], KOHLE[2]);
      p.rect(ax - 16, by - 8, 32, 8, TEAL[2]).rect(ax - 16, by - 8, 32, 2, TEAL[3]);        // Schlafsack
    }
  }, R[0]);
  s.part((p) => {                                    // zurückgebundene Türbahnen
    p.poly([[ax - 2, dy0 + 2], [ax - dw - 2, by - 2], [ax - dw - 10, by - 2], [ax - 8, dy0 + 4]], R[2]);
    p.poly([[ax + 2, dy0 + 2], [ax + dw + 2, by - 2], [ax + dw + 10, by - 2], [ax + 8, dy0 + 4]], R[1]);
    p.rect(ax - dw - 8, by - 26, 8, 3, GELB[2]).rect(ax + dw, by - 26, 8, 3, GELB[2]);         // Bänder
  }, R[0]);
  // Bodenkante und Fähnchen
  s.rect(12, by, 140, 2, R[0]);
  s.rect(10, by + 2, 144, 2, TEAL[1]);
  s.part((p) => {
    p.rect(ax - 1, 2, 2, ay - 1, NUSS[2]);
    p.poly([[ax + 1, 3], [ax + 13, 7], [ax + 1, 11]], stufe === 2 ? GELB[2] : TEAL[3]);
    p.set(ax + 2, 4, stufe === 2 ? GELB[4] : TEAL[4]);
  }, NUSS[0]);
  return s;
}
/** Nachtschein des gemütlichen Zelts: nur der helle Eingang und ein gedithertes Leuchten darum. */
function zeltSchein() {
  const s = new Sprite(164, 100);
  const ax = 82, dy0 = 40, by = 94, dw = 26;
  // weicher Rand: 3 px breiter, gedithert
  s.poly([[ax, dy0 - 5], [ax - dw - 5, by + 1], [ax + dw + 5, by + 1]], LAMPE[3]);
  for (let y = 0; y < 100; y++) for (let x = 0; x < 164; x++) if (s.get(x, y) && (x + y) % 2) s.set(x, y, null);
  s.poly([[ax, dy0], [ax - dw, by], [ax + dw, by]], LAMPE[2]);
  s.poly([[ax, dy0 + 10], [ax - dw + 8, by], [ax + dw - 8, by]], LAMPE[3]);
  s.rect(ax - 18, by - 10, 36, 10, PINK[3]).rect(ax - 16, by - 12, 10, 4, CREME[3]);
  s.rect(ax - 1, dy0 + 6, 2, 6, LAMPE[0]).rrect(ax - 3, dy0 + 12, 7, 9, LAMPE[2], 1).rect(ax - 1, dy0 + 14, 3, 5, 'white');
  return s;
}

/** Korb 33×25: 0 zu, 1 offen (Apfel, Käse), 2 voll (dazu Brot und Saft). */
function korb(stufe) {
  const s = new Sprite(66, 50);
  schatten(s, 33, 46, 28, 3);
  // Henkel (hinter dem Inhalt)
  s.part((p) => {
    for (let a = 0; a <= 180; a += 2) {
      const r = a * Math.PI / 180, x = 33 - Math.cos(r) * 18, y = 22 - Math.sin(r) * 16;
      p.rect(Math.round(x) - 1, Math.round(y) - 1, 3, 3, BIRKE[2]);
    }
    for (let a = 10; a <= 170; a += 20) {
      const r = a * Math.PI / 180;
      p.set(Math.round(33 - Math.cos(r) * 18), Math.round(22 - Math.sin(r) * 16), BIRKE[1]);
    }
  }, BIRKE[0]);
  if (stufe >= 1) {
    // Inhalt: kariertes Tuch, Apfel, Käse (2: Brot, Saftflasche)
    s.part((p) => {
      if (stufe === 2) {
        p.rrect(40, 6, 8, 18, TEAL[2], 2).rect(42, 2, 4, 5, TEAL[1]).rect(41, 1, 6, 2, ROT[2]);
        p.rect(41, 8, 2, 12, TEAL[4]).rect(40, 13, 8, 4, CREME[3]).rect(42, 14, 4, 2, ORANGE[2]);
        p.rrect(10, 10, 22, 8, HOLZ[3], 3);
        for (let x = 14; x < 30; x += 5) p.line(x, 11, x + 2, 16, HOLZ[2]);
        p.rect(12, 11, 16, 1, HOLZ[4]);
      }
      p.poly([[8, 22], [22, 14], [36, 18], [58, 14], [58, 22]], 'white');
      for (let x = 8; x < 58; x += 4) for (let y = 14; y < 22; y += 4) if (p.get(x, y)) p.rect(x, y, 2, 2, ROT[3]);
      p.circle(22, 16, 5, ROT[2]).rect(20, 13, 3, 2, ROT[3]).set(19, 14, ROT[4]).rect(22, 9, 1, 3, NUSS[2]).rect(23, 9, 3, 2, 'teal2');
      p.poly([[30, 21], [48, 13], [48, 21]], GELB[2]);
      p.rect(36, 18, 2, 2, GELB[1]).rect(42, 16, 2, 2, GELB[1]).rect(44, 19, 2, 1, GELB[1]);
      p.line(31, 20, 47, 13, GELB[3]);
    }, 'auto');
  }
  // Korb: Flechtwerk, Rand oben, Deckel (zu) bzw. Deckelklappen (offen)
  s.part((p) => {
    p.poly([[4, 22], [62, 22], [58, 46], [8, 46]], BIRKE[2]);
    for (let y = 26; y < 46; y += 4) {
      for (let x = 4; x < 62; x++) {
        if (p.get(x, y) !== BIRKE[2]) continue;
        const off = ((y / 4) % 2) * 3;
        if ((x + off) % 6 < 3) p.set(x, y, BIRKE[1]); else p.set(x, y - 1, BIRKE[3]);
      }
    }
    p.rect(5, 22, 56, 4, NUSS[3]).rect(5, 22, 56, 1, NUSS[4]).rect(5, 25, 56, 1, NUSS[2]);
    for (let y = 22; y < 47; y++) for (let x = 40; x < 62; x++) if (p.get(x, y) === BIRKE[2]) p.set(x, y, BIRKE[1]);
    p.rect(30, 28, 6, 5, NUSS[2]).rect(31, 29, 4, 3, GOLD[2]).set(31, 29, GOLD[4]);           // Verschluss
  }, BIRKE[0]);
  if (stufe === 0) {
    s.part((p) => {
      p.poly([[3, 22], [33, 14], [63, 22]], BIRKE[3]);
      p.poly([[33, 14], [63, 22], [33, 22]], BIRKE[2]);
      for (let x = 8; x < 60; x += 5) p.set(x, 21, BIRKE[1]).set(x + 1, 20, BIRKE[1]);
      p.line(33, 14, 33, 21, BIRKE[1]);
    }, BIRKE[0]);
  }
  return s;
}

/** Picknickdecke 70×18 in leichter Aufsicht, rosa-weiß gestreift, Fransen; gedeckt: zwei Teller. */
function decke(gedeckt) {
  const s = new Sprite(140, 36);
  schatten(s, 70, 33, 66, 2);
  s.part((p) => {
    p.poly([[10, 12], [130, 12], [139, 32], [1, 32]], PINK[2]);
    for (let k = 0; k <= 12; k++) {
      if (k % 2) continue;
      const tx = 10 + k * 10, bx = 1 + k * 11.5;
      p.poly([[tx, 12], [tx + 10, 12], [bx + 11.5, 32], [bx, 32]], 'white');
    }
    for (let x = 0; x < 140; x++) if (p.get(x, 12)) p.set(x, 12, p.get(x, 12) === PAL.white ? CREME[3] : PINK[3]);
    p.rect(1, 30, 138, 2, PINK[1]);
    for (let x = 2; x < 138; x += 3) p.rect(x, 32, 1, 2, x % 2 ? PINK[2] : CREME[2]);   // Fransen
  }, PINK[0]);
  if (gedeckt) {
    for (const [cx, ess] of [[56, 0], [94, 1]]) {
      s.part((p) => {
        p.ellipse(cx, 22, 13, 5, POR[3]).ellipse(cx, 22, 9, 3, POR[2]);
        if (ess === 0) {                             // Kuchenstück mit Erdbeere
          p.poly([[cx - 7, 23], [cx + 6, 19], [cx + 6, 23]], GELB[3]);
          p.rect(cx - 6, 18, 12, 2, CREME[3]).rect(cx - 7, 21, 13, 1, GELB[1]);
          p.circle(cx + 3, 15, 2, ROT[2]).set(cx + 2, 14, ROT[4]).set(cx + 3, 12, 'teal2');
        } else {                                     // Erdbeeren
          for (const [dx, dy] of [[-5, 19], [0, 17], [5, 19], [-1, 21]]) {
            p.circle(cx + dx, dy, 2, ROT[2]).set(cx + dx - 1, dy - 1, ROT[4]).set(cx + dx, dy - 3, 'teal2');
          }
        }
      }, POR[0]);
    }
    s.part((p) => {                                  // zwei Becher
      for (const bx of [74, 112]) p.rect(bx, 12, 6, 8, bx < 100 ? TEAL[3] : GELB[3]).rect(bx, 12, 6, 2, POR[3]).rect(bx + 1, 14, 1, 5, 'white');
    }, 'auto');
  }
  return s;
}

/** Fernrohr 51×42 auf Dreibein; stufe 0–2 hebt das Rohr (12°, 26°, 40°), mehr Sterne. */
function fernrohr(stufe) {
  const s = new Sprite(102, 84);
  schatten(s, 50, 80, 36, 3);
  const hx = 48, hy = 34;                            // Kopf des Dreibeins
  s.part((p) => {
    p.line(hx, hy, 18, 80, HOLZ[1]).line(hx + 1, hy, 19, 80, HOLZ[2]).line(hx + 2, hy, 20, 80, HOLZ[2]);
    p.line(hx, hy, hx + 2, 82, NUSS[2]).line(hx + 1, hy, hx + 3, 82, NUSS[2]);
    p.line(hx + 2, hy, 82, 80, HOLZ[2]).line(hx + 3, hy, 83, 80, HOLZ[2]).line(hx + 4, hy, 84, 80, HOLZ[1]);
    p.line(32, 58, 66, 58, HOLZ[1]);                 // Spreizstrebe
    for (const fx of [18, 50, 83]) p.rect(fx - 1, 80, 4, 2, KOHLE[2]);
  }, HOLZ[0]);
  const ang = [12, 26, 40][stufe] * Math.PI / 180;
  const ux = Math.cos(ang), uy = -Math.sin(ang), nx = -uy, ny = ux;   // Achse nach oben rechts, Normale nach unten
  const cx = hx + 2, cy = hy - 6, L0 = -30, L1 = 34;
  s.part((p) => {
    for (let y = 0; y < 84; y++) for (let x = 0; x < 102; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      const t = dx * ux + dy * uy, d = dx * nx + dy * ny;
      if (t < L0 || t > L1) continue;
      const r = t > 22 ? 7.5 : t < -20 ? 4 : 5.5 + (t + 20) / 42 * 1.5;
      if (Math.abs(d) > r) continue;
      let c = BLAU[2];
      if (d < -r + 2) c = BLAU[3];
      if (d < -r + 1 && t > -10) c = BLAU[4];
      if (d > r - 2) c = BLAU[1];
      if ((t > 20 && t < 23) || (t > -4 && t < -1) || (t > -22 && t < -19)) c = d < 0 ? GOLD[3] : GOLD[2];
      if (t < -26) c = d < 0 ? KOHLE[3] : KOHLE[2];
      p.set(x, y, c);
    }
  }, BLAU[0]);
  // Linse vorn
  const lx = Math.round(cx + ux * L1), ly = Math.round(cy + uy * L1);
  s.set(lx, ly - 1, GLAS[4]).set(lx + 1, ly, GLAS[3]);
  // Halterung
  s.part((p) => { p.rect(hx - 2, hy - 6, 8, 8, GOLD[2]).rect(hx - 1, hy - 5, 3, 3, GOLD[4]).set(hx + 5, hy + 1, GOLD[1]); }, GOLD[0]);
  // Sterne oben rechts (je Stufe einer mehr)
  const STERN = ['..y..', '.yyy.', 'yyWyy', '.yyy.', '.y.y.'];
  const KLEIN = ['.y.', 'yWy', '.y.'];
  const sterne = [[92, 4, STERN], [78, 1, KLEIN], [96, 18, KLEIN]].slice(0, stufe + 1);
  for (const [sx, sy, rows] of sterne) s.ascii(rows, { y: GELB[2], W: 'white' }, sx, sy);
  return s;
}

// ------------------------------------------------------------------------------------------------ Ortssymbol 14×14
function symbol() {
  const s = new Sprite(14, 14);
  s.ascii([
    '......nyy.....',
    '......nyyy....',
    '......n.......',
    '......oo......',
    '.....oLMo.....',
    '.....oLMo.....',
    '....oLLMMo....',
    '....oLddMo....',
    '...oLLddMMo...',
    '...oLddddMo...',
    '..oLLddddMMo..',
    '..oLddttddMo..',
    '.oLLddttddMMo.',
    'oooooooooooooo',
  ], { n: 'walnut1', y: 'yellow2', o: 'orange0', L: 'orange3', M: 'orange1', d: 'charcoal2', t: 'teal3' });
  s.set(6, 4, 'orange4').set(5, 6, 'orange4');
  return s;
}

// ------------------------------------------------------------------------------------------------ Blatt
const bild = ortsbild();
const sheet = new SheetBuilder('ort-camping');
sheet.add(ORT, bild, { logical: [BREITE, MAX_H] });
sheet.add(ORT + '.eingang', eingang(), { logical: [20, 32] });
['flach', 'auf', 'warm'].forEach((n, i) => sheet.add(ORT + '.zelt.' + n, zelt(i), { logical: [82, 50] }));
sheet.add(ORT + '.zelt.schein', zeltSchein(), { logical: [82, 50] });
['zu', 'offen', 'voll'].forEach((n, i) => sheet.add(ORT + '.korb.' + n, korb(i), { logical: [33, 25] }));
['leer', 'gedeckt'].forEach((n, i) => sheet.add(ORT + '.decke.' + n, decke(i === 1), { logical: [70, 18] }));
['tief', 'mitte', 'hoch'].forEach((n, i) => sheet.add(ORT + '.fernrohr.' + n, fernrohr(i), { logical: [51, 42] }));
sheet.add('ui.ort.freizeitorte:camping', symbol(), { logical: [7, 7] });
sheet.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) vorschau();

/** Prüfbilder (nicht nach art/): ganzer Ort mit Taghimmel und Dingen an ihren Plätzen, Nacht, Ausschnitte 3×. */
function vorschau() {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const szene = (nacht, stufe) => {
    const h = new Sprite(SW, SH);
    for (let y = 0; y < SH; y++) {
      const t = Math.min(1, y / Y(140));
      h.rect(0, y, SW, 1, nacht ? mix('skyNightTop', 'skyNightBot', t) : mix('skyDayTop', 'skyDayBot', t));
    }
    h.blit(bild, 0, 0);
    const at = (spr, lx, lw, lh) => h.blit(spr, X(lx), Y(BODEN) - spr.h);
    at(eingang(), 3); at(zelt(stufe), 40); at(korb(stufe), 137); at(decke(stufe > 0), 184); at(fernrohr(stufe), 275);
    if (!nacht) return h;
    const n = h.night(NIGHT_ALPHA, NIGHT);
    if (stufe === 2) n.blit(zeltSchein(), X(40), Y(BODEN) - 100);
    return n;
  };
  for (const st of [0, 1, 2]) szene(false, st).toPNG(join(dir, `ort-camping-tag${st}.png`), 1);
  szene(true, 2).toPNG(join(dir, 'ort-camping-nacht.png'), 1);
  const t = szene(false, 1);
  t.crop(0, 220, 360, 230).toPNG(join(dir, 'ort-camping-zoom-links.png'), 3);
  t.crop(340, 220, 360, 230).toPNG(join(dir, 'ort-camping-zoom-rechts.png'), 3);
  const k = new Sprite(120, 20); k.rect(0, 0, 120, 20, 'cream2'); k.blit(symbol(), 3, 3);
  const kn = new Sprite(20, 20); kn.rect(0, 0, 20, 20, NIGHT); kn.blit(symbol(), 3, 3); k.blit(kn, 22, 0);
  k.toPNG(join(dir, 'ort-camping-symbol.png'), 8);
  console.log(`Vorschau: ${dir}\\ort-camping-*.png`);
}
