// Ortsbild „Baustelle“ (Pack 64-baustelle, plan/04 §7) in HD: 2 × 640 × 264 logisch = 1280 × 528 Sprite-px.
// Start: node src/packs/64-baustelle/art-src/ort-baustelle.mjs [--vorschau]   → ../art/ort-baustelle.png/.json
//
// Bestand (Quelle: src/packs/64-baustelle/10-ort.js, Ort 'baustelle', width 640, levels [{floorY 190, walk 6–634}],
// sky: true, keine Räume/Treppen/Hotspots). Umrechnung: Sprite-x = 2·x, Sprite-y = 2·(y + 48) (TOP = MAX_H − H).
//
//   Frame                              Herkunft (heute)                                   Größe (Sprite-px)
//   ort.baustelle                      backdrop(): Hügel (cx 90/320, Häuserhügel rechts),   1280 × 528, Himmel durchsichtig
//                                      5 ferne Häuser, 6 ferne Bäume, Bauzaun (Felder je 40,
//                                      Gitter, Füße, rot-weißes Band in jedem 3. Feld),
//                                      Erde mit Reifenspuren (y 190), Kiesweg (y 201–206),
//                                      Grasstreifen (y 207–, neu: 8 Gänseblümchen),
//                                      Bretter (x 232) und Rohre (x 600)
//   ort.baustelle.wimpel.rot.<n>       backdropDyn(): Wimpel an der Stange x 58, Breite      16 × 20, Slice-Pivot = Stangenfuß
//   ort.baustelle.wimpel.gelb.<n>      w = 4 + round(sin(t·0,9 + 2i)·1,5) ∈ 3…6 → n = w − 3   (logisch (x, 173)); Tags je Farbe
//                                      (zweiter Wimpel x 418, gelb)
//   ort.baustelle.siedlung.v<f>        Render-Hook siedlung (z 25): fertiges Haus in          22 × 26, Pivot unten links
//   ort.baustelle.siedlung.v<f>.nacht  FARBEN[f] (f 0–5), Fenster nachts hell (LAMPE)          (logisch (x, y + 13))
//
// Bleibt Code (plan/04 §7): Wimpel-Bewegung (Wahl des Frames), Lichtschein licht() (z 75, globalAlpha),
// Nacht-Schleier. Keine Variante ort.baustelle.nacht: Das Nachtbild zeigt nichts anderes, nur dunkler.
// Themenflächen: Hügel und Gras nur aus RAMPS.grass (Mitte = C.grass = Thema „gras“), Baumkronen nur aus
// RAMPS.green (Mitte = C.green = Thema „laub“). Umfärben nach Jahreszeit bitte nur auf den Frame
// 'ort.baustelle' selbst anwenden (die Siedlungs-Häuschen benutzen green3 als Hausfarbe).
// Kulisse hell, ohne Umriss (03 §1.2/§1.3, 04 §3.2). Nur PAL/RAMPS-Farben, Alpha 0/255, kein Text.
import { Sprite, RAMPS, PAL } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const BREITE = 640, BODEN = 190, TOP = 48, MAX_H = 264;
const W = 2 * BREITE, H = 2 * MAX_H;            // 1280 × 528
const X = (x) => 2 * x;
const Y = (y) => 2 * (y + TOP);

const GR = RAMPS.grass, LB = RAMPS.green, ST = RAMPS.stone, BI = RAMPS.birch, SL = RAMPS.steel, SO = RAMPS.soil;
const RD = RAMPS.red, CR = RAMPS.cream, RF = RAMPS.roof, BL = RAMPS.blue, GL = RAMPS.glass;

// ---------------------------------------------------------------- Helfer

const smooth = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };

/**
 * Volumen für eine Fläche der Farbe base im Rechteck (x, y, w, h): k px Lichtkante oben/links (light),
 * k px Schattenkante unten/rechts (shade); die innere Schattenreihe gedithert (weicher Übergang).
 */
function volumen(s, x0, y0, w, h, base, light, shade, { k = 2, ditherInner = true } = {}) {
  const b = PAL[base] || base;
  const m = (x, y) => x >= x0 && y >= y0 && x < x0 + w && y < y0 + h && s.get(x, y) === b;
  const out = [];
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      if (!m(x, y)) continue;
      let dark = 0;
      for (let d = 1; d <= k; d++) if (!m(x + d, y + d) || !m(x + d, y) || !m(x, y + d)) { dark = d; break; }
      if (dark) {
        if (dark < k || !ditherInner || (x + y) % 2 === 0) out.push([x, y, shade]);
        continue;
      }
      for (let d = 1; d <= k; d++) if (!m(x - d, y - d) || !m(x, y - d) || !m(x - d, y)) { out.push([x, y, light]); break; }
    }
  }
  for (const [x, y, c] of out) s.set(x, y, c);
}

/** Kleines Grasbüschel (3 Halme, 5 × 4 px). */
function bueschel(s, x, y, c) {
  s.rect(x, y + 1, 1, 3, c).rect(x + 2, y, 1, 4, c).rect(x + 4, y + 1, 1, 3, c);
}

// ---------------------------------------------------------------- Kulisse

function huegel(s) {
  // ferne Hügel (cx 90, w 180 und cx 320, w 150): runde Kuppe bis y 146, ab y 170 volle Breite
  for (const [cx, w] of [[90, 180], [320, 150]]) {
    const hx = X(cx), rx = w, ry = 60, cy = Y(176);
    const inside = (x, y) => {
      const dx = (x + 0.5 - hx) / rx;
      if (Math.abs(dx) > 1) return false;
      if (y >= cy) return true;
      const dy = (y + 0.5 - cy) / ry;
      return dx * dx + dy * dy <= 1;
    };
    const shaded = (x, y) => {
      const nx = (x + 0.5 - hx) / rx, ny = y < cy ? (y + 0.5 - cy) / ry : 0;
      return nx * 0.92 + ny * 0.42 > 0.76;
    };
    for (let y = Y(146) - 2; y < Y(BODEN); y++) {
      for (let x = hx - rx; x < hx + rx; x++) {
        if (!inside(x, y)) continue;
        let c = GR[4];
        if (shaded(x, y)) c = GR[3];
        else if ((shaded(x + 1, y) || shaded(x + 2, y)) && (x + y) % 2 === 0) c = GR[3];
        s.set(x, y, c);
      }
    }
    // ein paar helle Büschel auf der Lichtseite (sparsam, festes Raster)
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 6; i++) {
        const bx = hx - rx + 24 + i * 52 + (j % 2) * 22, by = Y(158) + j * 14;
        if (inside(bx, by) && inside(bx + 4, by + 3) && !shaded(bx + 6, by)) bueschel(s, bx, by, GR[3]);
      }
    }
  }
  // Häuserhügel rechts (dort stehen die fertigen Häuser, Häuschen-Unterkante y 163/165): steigt bis y 158
  const top = (x) => 158 + 34 * smooth((575 - x) / 62);
  for (let xx = X(505); xx < W; xx++) {
    const t = Math.round(Y(top(xx / 2 + 0.25)));
    for (let y = t; y < Y(BODEN); y++) s.set(xx, y, GR[4]);
  }
  for (let i = 0; i < 4; i++) bueschel(s, X(552) + i * 44 + (i % 2) * 9, Y(166) + (i % 2) * 5, GR[3]);
}

function ferneHaeuser(s) {
  for (let i = 0; i < 5; i++) {
    const hx = 150 + i * 70 + (i % 2) * 12, hy = 152 + (i % 3) * 3;
    const x0 = X(hx), y0 = Y(hy);
    // Hauskörper (bis zum Boden, der Zaun verdeckt unten)
    s.rect(x0, y0 + 12, 28, Y(BODEN) - (y0 + 12), CR[2]);
    s.rect(x0, y0 + 12, 2, Y(BODEN) - (y0 + 12), CR[3]);
    s.rect(x0 + 25, y0 + 12, 3, Y(BODEN) - (y0 + 12), CR[1]);
    s.rect(x0 + 2, y0 + 12, 23, 2, CR[1]);                                   // Schatten unter der Traufe
    // Dach: Trapez von hx−1…hx+15 (Traufe) zu hx+2…hx+12 (First)
    for (let r = 0; r < 12; r++) {
      const t = r / 11;
      const l = Math.round(X(hx + 2) - t * 6), rr = Math.round(X(hx + 12) + t * 6);
      s.rect(l, y0 + r, rr - l, 1, r >= 10 ? RF[3] : RF[4]);
      if (r < 10) s.set(rr - 1, y0 + r, RF[3]);                              // rechte Dachkante im Schatten
    }
    s.rect(X(hx + 2) + 4, y0 + 5, X(hx + 12) - X(hx + 2) - 6, 1, RF[3]);    // eine Ziegelreihe
    // zwei Fenster
    for (const fx of [hx + 4, hx + 9]) {
      const wx = X(fx) - 1, wy = Y(hy + 10) - 1;
      s.rect(wx, wy, 4, 5, GL[2]).set(wx, wy, GL[3]).rect(wx, wy + 4, 4, 1, GL[1]);
    }
  }
}

function ferneBaeume(s) {
  for (let i = 0; i < 6; i++) {
    const bx = 20 + i * 96 + (i % 2) * 20, by = 154 + (i % 3) * 4;
    // Stamm
    const sx = X(bx + 4), sy = Y(by + 12);
    s.rect(sx, sy, 4, Y(BODEN) - sy, BI[2]).rect(sx + 3, sy, 1, Y(BODEN) - sy, BI[1]).rect(sx, sy, 1, Y(BODEN) - sy, BI[3]);
    // Krone: weiche Wolke aus drei Ellipsen, Licht oben links, Schatten unten rechts (gedithert)
    const p = new Sprite(W, H);
    const cx = X(bx) + 9.5, cy = Y(by);
    p.ellipse(cx, cy + 11.5, 9, 11.5, LB[3]);
    p.ellipse(cx - 4, cy + 19, 6, 7, LB[3]);
    p.ellipse(cx + 4, cy + 19, 6, 7, LB[3]);
    volumen(p, Math.floor(cx - 13), cy - 2, 28, 32, LB[3], LB[4], LB[2]);
    p.rect(Math.round(cx) - 5, cy + 9, 3, 1, LB[4]).set(Math.round(cx) - 6, cy + 10, LB[4]);   // Blattbüschel
    p.rect(Math.round(cx) + 1, cy + 16, 3, 1, LB[4]).set(Math.round(cx), cy + 17, LB[4]);
    s.blit(p, 0, 0);
  }
}

function bauzaun(s) {
  const yT = Y(172), yB = Y(BODEN);                                         // 440 … 476
  for (let x = 0; x < BREITE; x += 40) {
    const x0 = X(x), x1 = Math.min(W, X(x + 40));
    // Gitter: dünne Drähte senkrecht (alle 5 px) und waagerecht (alle 8 px)
    for (let gx = x0 + 6; gx < x1 - 2; gx += 5) s.rect(gx, yT + 2, 1, 32, SL[3]);
    for (let gy = yT + 9; gy < yB - 4; gy += 8) s.rect(x0 + 2, gy, x1 - x0 - 2, 1, SL[3]);
    // Rahmen: Oberrohr (Licht oben), Unterrohr, Pfosten
    s.rect(x0, yT, x1 - x0, 1, SL[3]).rect(x0, yT + 1, x1 - x0, 1, SL[2]);
    s.rect(x0, yB - 2, x1 - x0, 1, SL[2]).rect(x0, yB - 1, x1 - x0, 1, SL[1]);
    s.rect(x0, yT, 1, 36, SL[2]).rect(x0 + 1, yT, 1, 36, SL[1]).set(x0, yT, SL[3]);
    // rot-weißes Absperrband in jedem dritten Feld (schräg gestreift)
    if ((x / 40) % 3 === 1) {
      const bx = X(x + 2), by = Y(176);
      for (let j = 0; j < 8; j++) {
        for (let i = 0; i < 72; i++) {
          const red = Math.floor((i + 8 - j) / 6) % 2 === 0;
          let c = red ? RD[3] : CR[3];
          if (j === 0 && red) c = RD[4];
          if (j === 7) c = red ? RD[2] : CR[1];
          s.set(bx + i, by + j, c);
        }
      }
      s.rect(bx - 2, by + 1, 2, 6, SL[1]).rect(bx + 72, by + 1, 2, 6, SL[1]);   // Knoten am Pfosten
    }
  }
  // Betonfüße (nach allen Feldern, damit sie vor den Rohren liegen)
  for (let x = 0; x <= BREITE; x += 40) {
    const fx = X(x) - 7, fy = yB - 6;
    s.rect(fx, fy, 16, 6, ST[3]).rect(fx, fy, 16, 1, ST[4]).rect(fx, fy + 5, 16, 1, ST[2]).rect(fx + 15, fy + 1, 1, 5, ST[2]);
    s.rect(fx + 3, fy + 2, 3, 1, ST[2]);                                    // Kerbe
  }
}

function boden(s) {
  const y0 = Y(BODEN);                                                      // 476
  // Erde (warm, hell): Grund soil4, Lichtkante oben, Reifenspuren soil3 mit heller Unterkante
  s.rect(0, y0, W, Y(201) - y0, SO[4]);
  s.rect(0, y0, W, 2, BI[3]);
  for (let x = 6; x < BREITE; x += 13) {
    const ty = Y(194 + (x % 3));
    s.rrect(X(x), ty, 12, 2, SO[3], 1).rect(X(x) + 1, ty + 2, 10, 1, BI[3]);     // Reifenspur
    s.rect(X(x + 3), Y(197), 2, 2, ST[3]).set(X(x + 3), Y(197), ST[4]).set(X(x + 3) + 1, Y(197) + 1, ST[2]);  // Steinchen
  }
  for (let x = 11; x < BREITE; x += 26) s.rect(X(x), Y(191) + 1, 3, 1, SO[3]).set(X(x) + 1, Y(191), SO[3]);  // Krümel
  // Kiesweg
  const k0 = Y(201);                                                        // 498 … 508
  s.rect(0, k0, W, 10, ST[4]);
  s.rect(0, k0, W, 1, ST[3]);
  for (let x = 4; x < BREITE; x += 9) {
    const ky = Y(202 + (x % 4));
    s.rect(X(x), ky, 2, 2, ST[3]).set(X(x) + 1, ky + 1, ST[2]);
    s.set(X(x) + 9, Y(202 + ((x + 2) % 4)) + 1, ST[3]);                      // feiner Kies dazwischen
  }
  s.rect(0, Y(206), W, 1, ST[3]).rect(0, Y(206) + 1, W, 1, ST[2]);          // Kante
  // Grasstreifen vorne (bis zum Bildrand)
  const g0 = Y(207);                                                        // 510
  s.rect(0, g0, W, H - g0, GR[1]);
  s.rect(0, g0, W, 2, GR[2]);
  for (let x = 0; x < W; x += 7) {                                          // Halmspitzen über der Kante
    const h = 1 + ((x * 5) % 3);
    s.rect(x + ((x >> 3) % 3), g0 - h, 1, h, GR[2]);
  }
  for (let i = 0; i < 30; i++) {
    const x = 5 + i * 21, y = 209 + ((i * 5) % 7);
    if (Y(y) + 4 <= H) bueschel(s, X(x) - 1, Y(y) - 2, GR[3]);
  }
  // ein paar Gänseblümchen im Gras (neu, sparsam): Blüte 3×3, Mitte gelb
  for (let i = 0; i < 8; i++) {
    let lx = 56 + i * 79 + (i % 3) * 7;
    while (Array.from({ length: 30 }, (_, k) => 5 + k * 21).some((tx) => Math.abs(tx - lx) < 6)) lx += 4;  // nicht auf Büschel
    const fx = X(lx), fy = Y(210) + (i % 2) * 4;
    s.rect(fx, fy + 1, 3, 1, CR[3]).rect(fx + 1, fy, 1, 3, CR[3]).set(fx + 1, fy + 1, RAMPS.yellow[2]).set(fx + 2, fy + 2, GR[0]);
  }
}

function deko(s) {
  // Bretter (x 232, hinten am Zaun)
  const plank = (x, y, w, base, light, hi) => {
    s.rect(x, y, w, 4, base).rect(x, y, w, 1, hi).rect(x, y + 3, w, 1, BI[1]);
    s.rect(x, y, 1, 4, light).rect(x + w - 1, y, 1, 4, BI[1]);
    for (let k = x + 6; k < x + w - 8; k += 17) s.rect(k, y + 2, 6, 1, BI[1]);   // Maserung
  };
  plank(X(232), Y(186), 80, BI[2], BI[3], BI[3]);
  plank(X(236), Y(184), 60, BI[3], BI[4], BI[4]);
  // Rohre (x 600): Zylinder, rechts die offene Öffnung
  const rohr = (x, y, w, tones) => {
    tones.forEach((c, j) => s.rect(x, y + j, w, 1, c));
    s.rect(x + w - 3, y, 3, 6, BL[2]).rect(x + w - 2, y + 1, 2, 4, BL[1]).set(x + w - 3, y, BL[3]);
  };
  rohr(X(600), Y(186), 60, [BL[4], BL[3], BL[3], BL[3], BL[2], BL[1]]);
  rohr(X(604), Y(183), 48, [BL[4], BL[4], BL[3], BL[3], BL[3], BL[2]]);
}

function ortBild() {
  const s = new Sprite(W, H);
  huegel(s);
  ferneHaeuser(s);
  ferneBaeume(s);
  bauzaun(s);
  boden(s);
  deko(s);
  return s;
}

// ---------------------------------------------------------------- Teile für Code (backdropDyn, Render-Hook)

/** Wimpel: Stange 9 logisch hoch, Fahne w logisch breit (3…6), Pivot = Stangenfuß. */
function wimpel(w, ramp) {
  const s = new Sprite(16, 20);
  s.rect(0, 2, 1, 18, SL[2]).rect(1, 2, 1, 18, SL[1]);                      // Stange (2 px)
  s.rect(0, 0, 2, 2, ST[4]).set(1, 1, ST[3]);                               // Knauf
  const L = 2 * w;
  // Fahne: 4 Reihen volle Länge, darunter 2 Reihen kürzer (wie heute), Spitze leicht gerundet
  for (let j = 0; j < 6; j++) {
    const len = j < 4 ? L : Math.max(2, L - 4);
    const c = j === 0 ? ramp[3] : j >= 4 ? ramp[1] : ramp[2];
    s.rect(2, 2 + j, len - (j === 0 || j === 3 ? 1 : 0), 1, c);
  }
  s.set(2, 3, ramp[3]);
  return s;
}

const SIEDLUNG = [RAMPS.pink, RAMPS.blue, RAMPS.yellow, RAMPS.green, RAMPS.lilac, RAMPS.orange];
const SIED_BASE = [2, 3, 2, 3, 3, 3];                                        // FARBEN[f] ≈ Rampenton

/** Fertiges Häuschen für die Häuserreihe (11 × 13 logisch). */
function haeuschen(f, nacht) {
  const s = new Sprite(22, 26);
  const R = SIEDLUNG[f], b = SIED_BASE[f];
  // Körper
  s.rect(2, 10, 18, 16, R[b]);
  s.rect(2, 10, 2, 14, R[Math.min(4, b + 1)]);
  s.rect(17, 10, 3, 14, R[b - 1]);
  s.rect(2, 24, 18, 2, R[b - 1]);                                            // Sockel (SIED_D)
  s.rect(4, 10, 13, 1, R[b - 1]);                                            // Traufschatten
  // Dach (rot): Giebel aus Treppen wie heute, weicher
  s.rect(0, 6, 22, 4, RF[2]).rect(4, 2, 14, 4, RF[2]).rect(8, 0, 6, 2, RF[2]);
  s.rect(1, 6, 3, 1, RF[3]).rect(5, 2, 3, 1, RF[3]).rect(9, 0, 3, 1, RF[4]);
  s.rect(0, 9, 22, 1, RF[1]).rect(18, 6, 4, 3, RF[1]).rect(14, 2, 4, 4, RF[1]).rect(12, 0, 2, 2, RF[1]);
  s.set(0, 6, RF[3]);
  // Tür
  s.rect(6, 16, 4, 10, PAL.wood2).rect(6, 16, 1, 10, PAL.wood3).rect(9, 16, 1, 10, PAL.wood1).set(8, 21, PAL.gold3);
  // Fenster (nachts hell)
  if (nacht) s.rect(12, 14, 6, 6, RAMPS.lamp[2]).rect(13, 15, 4, 4, RAMPS.fire[4]).set(13, 15, RAMPS.lamp[4]);
  else s.rect(12, 14, 6, 6, GL[2]).rect(12, 14, 6, 1, GL[1]).set(13, 15, GL[4]).rect(16, 15, 1, 5, GL[3]);
  s.rect(14, 14, 1, 6, nacht ? RAMPS.lamp[1] : GL[1]);                       // Sprosse
  return s;
}

// ---------------------------------------------------------------- Blatt

const sheet = new SheetBuilder('ort-baustelle');
sheet.add('ort.baustelle', ortBild(), { logical: [BREITE, MAX_H] });
for (const [name, ramp] of [['rot', RAMPS.red], ['gelb', RAMPS.yellow]]) {
  for (let n = 0; n < 4; n++) {
    sheet.add(`ort.baustelle.wimpel.${name}.${n}`, wimpel(n + 3, ramp),
      { tag: `ort.baustelle.wimpel.${name}`, pivot: { x: 0, y: 20 }, duration: 250 });
  }
}
for (let f = 0; f < SIEDLUNG.length; f++) {
  sheet.add(`ort.baustelle.siedlung.v${f}`, haeuschen(f, false), { pivot: { x: 0, y: 26 } });
  sheet.add(`ort.baustelle.siedlung.v${f}.nacht`, haeuschen(f, true), { pivot: { x: 0, y: 26 } });
}
sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 1, cols: 2 });
