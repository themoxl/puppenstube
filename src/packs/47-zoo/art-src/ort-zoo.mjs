// Hintergrund des Ortes 'zoo' (Pack 47-zoo) in HD: Blatt ort-zoo → art/ort-zoo.png + .json.
// Start: node src/packs/47-zoo/art-src/ort-zoo.mjs [--vorschau]
//
// Bestand (plan/04 §7, Quelle src/packs/47-zoo/30-ort.js):
//   Ort 'zoo': L.width 760, Talweg und Hochterrasse (floorY 190 und 98), zwei Treppen,
//   draußen, L.sky = true. Bildgröße 2·760 × 2·PS.MAX_H = 1520 × 528.
//   Bildzeile 0 = logisch y −48 (TOP = PS.MAX_H − PS.H), also Sprite-Zeile = 2·(y + 48).
//
//   Frame-Name        → Herkunft
//   ort.zoo           → backdrop(A, S, view) (statisch, heute je Ort zwischengespeichert):
//                         Hügel in der Ferne (huegel: zwei Reihen, fern2/fern = aufgehelltes grasHell),
//                         9 runde Bäume in der Ferne (baum, fernLaub/heller(woodDark)),
//                         Wiese hinten (y 172–190, grasHell) und vorn (ab 190, gras, Kante grasDunkel),
//                         Kiesweg (y 191–195) mit Kieseln, Grasbüschel und Blumen (rosa, gelb) in der Wiese,
//                         Streichelgehege: niedriger Holzzaun 150–262 (h 12), Heuraufe (214, 178), Stroh,
//                         Schilf hinter dem Flamingoteich (266–312),
//                         Giraffengehege: hoher Holzzaun 312–366 (h 26) und Schirmakazie (Stamm x 352),
//                         Elefantenanlage: Steinmauer 368–444 (h 14), Badeteich (392–438, y 182–188), Fels,
//                         Wasserwelt-Wand hinter Robben und Pinguinen (494–644, y 170–190) mit Wellenband,
//                         Felsen bei den Affen (648, 684), drei Büsche (102, 452, 746).
//   (kein ort.zoo.nacht) → Nacht bleibt Code (drawNight); Laternen- und Kioskschein zeichnet der Render-Hook
//                         'zoo:glanz' (z 75) an Objekten, der Hintergrund zeigt nachts nichts anderes.
//   (keine Teile)       → Nichts ist zimmerweise änderbar (keine Tapeten, keine Türen).
//   ort.zoo.falter.gelb.0/1, ort.zoo.falter.rosa.0/1 (Tags ort.zoo.falter.gelb/.rosa, je 250 ms)
//                       → backdropDyn: die zwei Schmetterlinge (FALTER = [C.yellow, C.pink]); Frame 0 = Flügel
//                         flach (f 0), Frame 1 = Flügel hoch (f 1, Wechsel mit S.time·4). Die Bahn rechnet weiter der
//                         Code; Pivot = Körperpunkt (A.P(x, y)), also A.spr(PS.Sprites.anim(…, S.time), x, y).
//   bleibt Code         → das Glitzern auf dem Badeteich (x 400 + k·8, y 184, 4×1) – bewegt, R2 im Code (plan/04 §7).
//
// Themenflächen: Wiese und Büsche nur aus RAMPS.grass (Mitte = C.grass, [1] = grassDark, [3] = grassLight),
// so kann der Kern sie wie A.theme('gras'/'grasDunkel'/'grasHell') umfärben. Ferne (Hügel, Bäume) bleibt in
// hellen, kühlen Tönen ohne Umriss; Zäune, Mauer und Felsen haben farbige Umrisse ihrer eigenen Rampe.
import { Sprite, RAMPS, PAL, mix, NIGHT, NIGHT_ALPHA } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const BREITE = 760, BODEN = 190, MAX_H = 264, TOP = 48;
const W = 2 * BREITE, H = 2 * MAX_H;
const X = (lx) => Math.round(2 * lx);
const Y = (ly) => Math.round(2 * (ly + TOP));

const GRAS = RAMPS.grass, LAUB = RAMPS.leaf, HOLZ = RAMPS.wood, STEIN = RAMPS.stone, WASSER = RAMPS.water;

// fester Zufall je Stelle (immer dasselbe Bild)
const hash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

const s = new Sprite(W, H);

// ------------------------------------------------------------------ Ferne: Hügel und Bäume

/** logische Oberkante eines Hügels an der Stelle lx (sanfte Glocke statt Treppe). */
function hillTop(h, lx) {
  const d = (lx - h.cx) / h.hw;
  return h.top + 9 * d * d;
}

/** Eine Reihe Hügel: Grundton, kühle Schattenseite rechts (mit 2-px-Übergang), Lichtkante oben links. */
function hills(list, { body, shade, light }) {
  const yEnd = Y(172);
  for (const h of list) {
    const sh = { ...h, cx: h.cx - h.hw * 0.42 };        // nach links verschobene Kopie: was rechts übersteht, liegt im Schatten
    const lt = { ...h, cx: h.cx + 1.2 };                 // nach rechts verschobene Kopie: Lichtkante links/oben
    for (let sx = 0; sx < W; sx++) {
      const lx = (sx + 0.5) / 2;
      const top = hillTop(h, lx);
      if (top >= 172) continue;
      const sy0 = Math.max(0, Y(top));
      for (let sy = sy0; sy < yEnd; sy++) {
        const ly = sy / 2 - TOP + 0.25;
        let c = body;
        const shTop = hillTop(sh, lx) + 2;
        if (shade && ly < shTop - 0.5) c = shade;
        else if (shade && ly < shTop + 0.5 && (sx + sy) % 2 === 0) c = shade;   // Übergang, 2 px
        if (light && lx < h.cx + h.hw * 0.25 && ly < hillTop(lt, lx) + 1) c = light;
        s.set(sx, sy, c);
      }
    }
  }
}

/** Runder Baum in der Ferne: dünner Stamm (birch), Krone aus Ballen mit Kugel-Schattierung, ohne Umriss. */
function farTree(cx, top) {
  const t = new Sprite(30, 2 * (172 - top) + 4);
  const mx = 15;
  // Stamm (3 px: Licht, Grund, Schatten)
  t.rect(mx - 1, 18, 1, t.h - 18, 'birch3').rect(mx, 18, 1, t.h - 18, 'birch2').rect(mx + 1, 18, 1, t.h - 18, 'birch1');
  // Krone: hintere Ballen zuerst, dann der große vordere; Kugel-Schattierung, Schatten nur am Rand unten rechts
  const tones = [null, PAL.teal3, PAL.green3, PAL.green3, PAL.green3, PAL.green3, PAL.green4];
  t.shadeEllipse(mx + 5, 8, 6, 6, tones);
  t.shadeEllipse(mx - 5, 9, 6, 6, tones);
  t.shadeEllipse(mx, 6, 6.5, 5.5, tones);
  t.shadeEllipse(mx, 13, 10.5, 8.5, tones, { ly: -0.9 });
  s.blit(t, X(cx) - mx, Y(top) - 1);
}

// ------------------------------------------------------------------ Wiese und Weg

function meadow() {
  // hinten (grasHell) mit weicher, buckliger Oberkante
  const yb = Y(172);
  for (let sx = 0; sx < W; sx++) {
    const bump = Math.round(1.2 + Math.sin(sx * 0.11) * 1.1 + Math.sin(sx * 0.037 + 1) * 1.2);
    for (let sy = yb - Math.max(0, bump); sy < Y(BODEN); sy++) s.set(sx, sy, GRAS[3]);
  }
  // kleine Halme oben an der Kante und ein paar helle/dunkle Striche in der Fläche
  for (let sx = 3; sx < W; sx += 7 + Math.floor(hash(sx, 1) * 9)) {
    const k = hash(sx, 2);
    const y0 = yb - 1 - Math.round(1.2 + Math.sin(sx * 0.11) * 1.1 + Math.sin(sx * 0.037 + 1) * 1.2);
    if (k < 0.5) s.set(sx, y0, GRAS[3]).set(sx + 2, y0 - 1, GRAS[3]).set(sx + 2, y0, GRAS[3]);
  }
  for (let i = 0; i < 150; i++) {
    const sx = Math.floor(hash(i, 3) * (W - 4)), sy = yb + 3 + Math.floor(hash(i, 4) * (Y(BODEN) - yb - 6));
    const light = hash(i, 5) < 0.5;
    if (light) s.set(sx, sy, GRAS[4]).set(sx + 1, sy, GRAS[4]);
    else s.set(sx, sy, GRAS[2]).set(sx + 1, sy - 1, GRAS[2]);
  }

  // Bodenkante (grasDunkel), Kiesweg, vordere Wiese
  s.rect(0, Y(BODEN), W, 2, GRAS[1]);
  s.rect(0, Y(BODEN + 1), W, Y(BODEN + 5) - Y(BODEN + 1), 'cream1');
  s.rect(0, Y(BODEN + 1), W, 1, 'stone3');                     // Schatten der Grasnarbe auf dem Kies
  s.rect(0, Y(BODEN + 1) + 1, W, 1, 'cream2');                 // Lichtkante
  s.rect(0, Y(BODEN + 5), W, H - Y(BODEN + 5), GRAS[2]);
  // helle Rasenflecken vorn (Grundton grasHell, Rand 1 px gerastert), vor allen Halmen und Blumen
  for (const [lx, ly, rx, ry] of [[60, 207, 26, 3], [190, 211, 34, 3.5], [330, 205, 22, 2.5], [470, 210, 30, 3.5],
    [610, 206, 26, 3], [720, 211, 28, 3]]) {
    const cx = X(lx), cy = Y(ly);
    s.ellipse(cx, cy, 2 * rx, 2 * ry, GRAS[3]);
    s.ditherEllipse(cx, cy, 2 * rx + 2, 2 * ry + 1.5, GRAS[3], { only: GRAS[2] });
  }
  // Kiesel: die Punkte von heute (x 5 + 13k) plus ein paar kleinere
  for (let x = 5; x < BREITE; x += 13) {
    const sx = X(x), sy = Y(BODEN + 2 + (x % 3));
    s.rect(sx, sy, 3, 2, 'stone3').set(sx, sy, 'stone4').set(sx + 2, sy + 1, 'stone2');
  }
  for (let i = 0; i < 90; i++) {
    const sx = Math.floor(hash(i, 7) * W), sy = Y(BODEN + 1) + 3 + Math.floor(hash(i, 8) * 4);
    s.set(sx, sy, hash(i, 9) < 0.5 ? 'stone3' : 'stone4');
  }
  // Grasnarbe am unteren Wegrand: kleine Spitzen in den Kies
  for (let sx = 0; sx < W; sx += 3 + Math.floor(hash(sx, 10) * 5)) {
    const hgt = 1 + Math.floor(hash(sx, 11) * 3);
    for (let k = 1; k <= hgt; k++) s.set(sx, Y(BODEN + 5) - k, GRAS[2]);
    if (hgt > 1) s.set(sx + 1, Y(BODEN + 5) - 1, GRAS[2]);
  }
  // Grasbüschel (dunkel) und helle Halme
  const tuft = (sx, sy, c, c2) => {
    s.set(sx, sy, c).set(sx - 1, sy - 1, c).set(sx - 2, sy - 2, c).set(sx + 1, sy - 1, c).set(sx + 2, sy - 2, c);
    s.set(sx, sy - 1, c).set(sx, sy - 2, c).set(sx, sy - 3, c2);
  };
  for (let x = 9; x < BREITE; x += 29) tuft(X(x), Y(BODEN + 8 + (x % 4)) + 1, GRAS[1], GRAS[2]);
  for (let i = 0; i < 70; i++) {
    const sx = 4 + Math.floor(hash(i, 12) * (W - 8)), sy = Y(BODEN + 7) + Math.floor(hash(i, 13) * (H - Y(BODEN + 7) - 2));
    if (hash(i, 14) < 0.55) s.set(sx, sy, GRAS[3]).set(sx + 1, sy - 1, GRAS[3]).set(sx - 1, sy - 1, GRAS[3]);
    else s.set(sx, sy, GRAS[1]).set(sx + 1, sy - 1, GRAS[1]);
  }
  // Blumen: rosa (x + 14) und gelb (x + 20) wie heute, als kleine Blüten mit Mitte
  const flower = (sx, sy, petal, petalLight, mid) => {
    s.set(sx, sy + 2, GRAS[1]).set(sx, sy + 3, GRAS[1]);
    s.set(sx - 1, sy, petal).set(sx + 1, sy, petal).set(sx, sy - 1, petalLight).set(sx, sy + 1, petal).set(sx, sy, mid);
  };
  for (let x = 9; x < BREITE; x += 29) {
    flower(X(x + 14), Y(BODEN + 12 - (x % 3)), PAL.pink2, PAL.pink3, PAL.yellow3);
    flower(X(x + 20), Y(BODEN + 10), PAL.yellow2, PAL.yellow3, PAL.cream3);
  }
  for (let x = 40; x < BREITE; x += 58) flower(X(x) + 1, Y(BODEN + 19 + (x % 5)), PAL.cream3, PAL.porcelain4, PAL.yellow2);  // Gänseblümchen
}

// ------------------------------------------------------------------ Zäune

/** Holzzaun wie holzzaun(): Pfosten alle 10 px (2 breit), Latten bei +2 und +60 %; Pfosten vor den Latten. */
function fence(x0, x1, hoch) {
  const y = BODEN - hoch;
  const fw = X(x1 - x0 + 2) + 4, fh = 2 * hoch + 4;
  const f = new Sprite(fw, fh);
  const ox = 2, oy = 3;                     // Rand für den Umriss, Pfostenkappe ragt 1 px über
  f.part((p) => {
    for (const ly of [2, Math.round(hoch * 0.6)]) {
      const ry = oy + 2 * ly;
      p.rect(ox, ry, fw - 2 * ox, 4, HOLZ[2]);
      p.rect(ox, ry, fw - 2 * ox, 1, HOLZ[3]).rect(ox, ry + 3, fw - 2 * ox, 1, HOLZ[1]);
      for (let gx = ox + 5; gx < fw - 8; gx += 13) p.rect(gx + (ly % 3), ry + 2, 4, 1, HOLZ[1]);  // Maserung
    }
  }, HOLZ[0]);
  f.part((p) => {
    for (let x = x0; x <= x1; x += 10) {
      const px = ox + X(x - x0);
      p.rect(px, oy, 4, fh - oy, HOLZ[2]);
      p.rect(px, oy, 1, fh - oy, HOLZ[3]).rect(px + 3, oy, 1, fh - oy, HOLZ[1]);
      p.set(px, oy, null).set(px + 3, oy, null).set(px + 1, oy, HOLZ[4]);       // runde Kappe, Glanz
      p.rect(px + 1, fh - 2, 2, 2, HOLZ[1]);                                    // Fuß im Gras
    }
  }, HOLZ[0]);
  // Gras um die Pfostenfüße
  for (let x = x0; x <= x1; x += 10) {
    const px = ox + X(x - x0);
    f.set(px - 1, fh - 1, GRAS[2]).set(px + 4, fh - 1, GRAS[2]).set(px - 1, fh - 2, GRAS[3]);
  }
  s.blit(f, X(x0) - ox, Y(y) - oy + 1);
}

// ------------------------------------------------------------------ Streichelgehege

function stroh() {
  // flache Strohschicht (156–256, y 188–190), oben ausgefranst
  const sx0 = X(156), sx1 = X(256), sy = Y(BODEN - 2);
  s.rect(sx0, sy, sx1 - sx0, 4, 'sand1');
  s.rect(sx0, sy, sx1 - sx0, 1, 'sand2');
  for (let sx = sx0; sx < sx1; sx += 2) {
    const k = hash(sx, 20);
    if (k < 0.45) s.set(sx, sy - 1, 'sand2');
    if (k < 0.15) s.set(sx + 1, sy - 2, 'yellow2').set(sx, sy - 1, 'yellow2');
    if (k > 0.8) s.set(sx, sy + 2, 'yellow1').set(sx + 1, sy + 1, 'sand3');
  }
}

function heuraufe() {
  // Heuraufe (214, 178, 12×8): Holzkrippe auf zwei Beinen, oben ein Heuberg
  const r = new Sprite(30, 22), ox = 3, oy = 4;
  r.part((p) => {
    p.rect(ox + 2, oy + 9, 3, 9, HOLZ[1]).rect(ox + 19, oy + 9, 3, 9, HOLZ[1]);      // Beine
  }, HOLZ[0]);
  r.part((p) => {
    p.poly([[ox, oy + 3], [ox + 24, oy + 3], [ox + 21, oy + 12], [ox + 3, oy + 12]], HOLZ[2]);
    p.rect(ox, oy + 3, 24, 1, HOLZ[3]);
    for (let k = 0; k < 5; k++) p.rect(ox + 4 + k * 4, oy + 5, 1, 6, HOLZ[1]);        // Sprossen
    p.rect(ox + 3, oy + 11, 18, 1, HOLZ[1]);
  }, HOLZ[0]);
  r.part((p) => {
    p.ellipse(ox + 12, oy + 3, 10, 3.5, 'sand2');
    p.rect(ox + 1, oy + 3, 22, 1, 'sand2');
    p.shadeShape(PAL.sand2, [PAL.sand0, PAL.yellow1, PAL.sand2, PAL.sand3, PAL.sand4], { depth: 1, highlight: 1 });
    p.set(ox + 6, oy - 1, 'sand3').set(ox + 9, oy - 2, 'sand2').set(ox + 15, oy - 1, 'sand2').set(ox + 18, oy, 'yellow1');
    p.set(ox + 8, oy + 1, 'yellow1').set(ox + 14, oy + 2, 'yellow1').set(ox + 11, oy, 'sand4');
  }, null);
  s.blit(r, X(214) - ox, Y(178) - oy + 2);
}

// ------------------------------------------------------------------ Flamingos: Schilf

function schilf() {
  // Halme wie heute (266–311, alle 5 px, Spitze bei 170 + (x % 3)·2), dazu lange Blätter; Natur ohne Umriss
  for (let x = 263; x < 314; x += 3) {               // Blätter dahinter (dunkler)
    const sx = X(x), hgt = 16 + Math.floor(hash(x, 30) * 16), dir = hash(x, 31) < 0.5 ? -1 : 1;
    for (let k = 0; k < hgt; k++) s.set(sx + dir * Math.round((k * k) / 90), Y(BODEN) - 1 - k, GRAS[1]);
  }
  for (let x = 266; x < 312; x += 5) {
    const top = 170 + (x % 3) * 2;
    const sx = X(x), sy0 = Y(top), sy1 = Y(BODEN);
    s.rect(sx, sy0, 1, sy1 - sy0, GRAS[3]).rect(sx + 1, sy0, 1, sy1 - sy0, GRAS[2]);
    if (((x - 266) / 5) % 2 === 0) {
      // Rohrkolben
      s.rect(sx - 1, sy0 + 2, 4, 8, 'soil2').rect(sx - 1, sy0 + 3, 1, 6, 'soil3').rect(sx + 2, sy0 + 3, 1, 6, 'soil1');
      s.set(sx, sy0 + 3, 'soil4').set(sx - 1, sy0 + 2, null).set(sx + 2, sy0 + 2, null).set(sx - 1, sy0 + 9, null).set(sx + 2, sy0 + 9, null);
      s.set(sx, sy0 - 1, GRAS[2]).set(sx, sy0 - 2, GRAS[2]);
    } else {
      const dir = (x % 2) ? 1 : -1;                  // gebogenes Blatt
      for (let k = 0; k < 12; k++) s.set(sx + (dir > 0 ? 1 : 0) + dir * Math.round((k * k) / 18), sy0 + 6 + k, GRAS[3]);
    }
  }
  for (let x = 265; x < 313; x += 4) {               // vorne kurze helle Blätter
    const sx = X(x) + 1, hgt = 5 + Math.floor(hash(x, 32) * 7);
    for (let k = 0; k < hgt; k++) s.set(sx + Math.round(k / 4) * (x % 8 ? 1 : -1), Y(BODEN) - 1 - k, k > hgt - 3 ? GRAS[3] : GRAS[2]);
  }
}

// ------------------------------------------------------------------ Giraffen: Schirmakazie

function akazie() {
  const top = 106, ox = X(352) - 60;
  const a = new Sprite(124, 2 * (BODEN - top) + 2);
  const L = (lx) => X(lx) - ox, T = (ly) => 2 * (ly - top);
  // Stamm gerade bis in die Krone (heute 352–355 × 120–190), zwei kurze Äste, ohne Umriss (Natur)
  a.part((p) => {
    p.rect(L(352), T(119), 6, T(BODEN) - T(119), 'wood1');
    p.rect(L(351), T(BODEN) - 3, 8, 3, 'wood1').rect(L(350), T(BODEN) - 1, 10, 1, 'wood1');
    p.thickLine(L(352), T(134), L(347.5), T(131.5), 0.9, 'wood1');           // heute (347, 132, 6×2)
    p.rect(L(347), T(130.5), 2, 3, 'wood1');
    p.thickLine(L(355), T(130), L(360.5), T(127.5), 0.9, 'wood1');           // heute (354, 128, 7×2)
    p.rect(L(360), T(126.5), 2, 3, 'wood1');
    p.thickLine(L(353), T(124), L(344), T(119.5), 0.9, 'wood1');             // feine Äste unter dem Schirm
    p.thickLine(L(354.5), T(123), L(363), T(119.5), 0.9, 'wood1');
    p.shadeShape(PAL.wood1, [HOLZ[0], PAL.walnut1, PAL.wood1, PAL.wood2, PAL.wood3], { depth: 1, highlight: 1 });
    for (let y = T(140); y < T(BODEN) - 4; y += 9) p.rect(L(353) + 1 + (y % 2), y, 2, 1, PAL.walnut1);  // Rinde
  }, HOLZ[0]);
  // Schirm aus zwei Lagen (heute 330–376 × 116–122 und 336–370 × 112–116): untere Lage breiter und dunkler,
  // obere Lage heller, jede Lage mit flacher Unterseite und eigenem Umriss (Laub-Rampe)
  const lage = (x0, x1, yTop, yBot, base, puffs, lights) => a.part((p) => {
    p.rect(L(x0), T(yTop + 2), X(x1 - x0), T(yBot) - T(yTop + 2), base);
    for (const [lx, ly, rx, ry] of puffs) p.ellipse(L(lx), T(ly), 2 * rx, 2 * ry, base);
    for (let x = 0; x < p.w; x++) for (let y = T(yBot); y < p.h; y++) p.set(x, y, null);
    for (const [cx, dir] of [[L(x0), 1], [L(x1) - 1, -1]]) {                 // runde Ecken unten
      for (let k = 0; k < 3; k++) for (let j = 0; j < 3 - k; j++) p.set(cx + dir * j, T(yBot) - 1 - k, null);
    }
    p.shadeShape(base, LAUB, { depth: 2, highlight: 1 });
    for (let x = 0; x < p.w; x++) if (p.get(x, T(yBot) - 1)) p.set(x, T(yBot) - 1, LAUB[1]).set(x, T(yBot) - 2, LAUB[1]);
    for (const [lx, ly, rx] of lights) p.ellipse(L(lx), T(ly), rx, 1.3, LAUB[4]);
  }, LAUB[1]);
  lage(330, 376, 115, 123.5, LAUB[2],
    [[332, 119, 2.5, 3], [374, 119, 2.5, 3], [338, 117, 4, 2.6], [347, 116.4, 4, 2.4], [357, 116.4, 4, 2.4], [366, 117, 4, 2.6]],
    [[333, 117, 2], [339, 115.5, 2.5]]);
  lage(336, 370, 111, 118.5, LAUB[3],
    [[338, 114.5, 3, 3], [368, 114.5, 3, 3], [344, 112.5, 4, 3], [352, 111.6, 4.5, 3], [360, 112.2, 4, 3]],
    [[341, 112, 3], [349, 110.6, 4], [357, 110.4, 2.5]]);
  s.blit(a, ox, Y(top));
}

// ------------------------------------------------------------------ Elefanten: Mauer, Badeteich, Fels

function steinmauer(x0, x1, hoch) {
  const y = BODEN - hoch;
  const m = new Sprite(X(x1 - x0) + 2, 2 * hoch + 2), ox = 1, oy = 1;
  m.part((p) => {
    const w = X(x1 - x0), h = 2 * hoch;
    p.rect(ox, oy, w, h, STEIN[3]);
    // Abdeckplatte
    p.rect(ox, oy, w, 4, STEIN[3]).rect(ox, oy, w, 1, STEIN[4]).rect(ox, oy + 3, w, 1, STEIN[2]);
    // Steinreihen, versetzt, jeder Stein mit Lichtkante oben links und Schatten unten rechts
    const rows = [[oy + 4, 8], [oy + 12, 8], [oy + 20, h - 20]];
    rows.forEach(([ry, rh], i) => {
      let bx = ox + (i % 2 ? -9 : 0);
      let k = 0;
      while (bx < ox + w) {
        const bw = 16 + ((k * 7 + i * 3) % 3) * 3;
        const x0b = Math.max(ox, bx), x1b = Math.min(ox + w, bx + bw);
        p.rect(x0b, ry, x1b - x0b, 1, STEIN[4]);
        if (bx >= ox) p.rect(x0b, ry, 1, rh, STEIN[4]);
        p.rect(x0b, ry + rh - 1, x1b - x0b, 1, STEIN[2]);
        if (x1b < ox + w) p.rect(x1b - 1, ry, 1, rh, STEIN[2]);
        bx += bw;
        k++;
      }
    });
  }, STEIN[1]);
  s.blit(m, X(x0) - ox, Y(y) - oy);
}

function badeteich() {
  // Becken 392–438 × 182–188 vor der Mauer: Steinrand, helles Wasser, Lichtstreifen
  const sx = X(392), sy = Y(182), w = X(46), h = 12;
  const b = new Sprite(w + 2, h + 2);
  b.part((p) => {
    p.rrect(1, 1, w, h, STEIN[3], 2);
    p.rrect(3, 3, w - 4, h - 4, WASSER[3], 1);
    p.rect(3, 3, w - 4, 1, WASSER[2]);                              // Schattenkante oben im Becken
    p.rect(1, 1, w, 1, STEIN[4]);
    p.rect(3, h - 1, w - 4, 1, STEIN[2]);
    for (const [k, l] of [[8, 7], [24, 10], [44, 6], [62, 9], [80, 5]]) p.rect(3 + k, 6 + (k % 3), l, 1, WASSER[4]);
  }, STEIN[1]);
  s.blit(b, sx - 1, sy - 1);
}

/** Felsbrocken (Fels der Elefanten, Felsen der Affen): aus Ballen, unten flach, stone-Rampe, etwas Moos. */
function fels(lx, ly, lw, lh, { moos = true, spiegel = false } = {}) {
  const f = new Sprite(X(lw) + 4, 2 * lh + 4), ox = 2, oy = 2;
  const w = X(lw), h = 2 * lh;
  f.part((p) => {
    const c = STEIN[3];
    p.ellipse(ox + w * 0.5, oy + h * 0.62, w * 0.5, h * 0.4, c);                // breiter Fuß
    p.ellipse(ox + w * 0.38, oy + h * 0.38, w * 0.36, h * 0.36, c);             // Kuppe links
    p.ellipse(ox + w * 0.7, oy + h * 0.5, w * 0.28, h * 0.3, c);                // Schulter rechts
    for (let x = 0; x < p.w; x++) for (let y = oy + h; y < p.h; y++) p.set(x, y, null);
    p.shadeShape(c, STEIN, { depth: 3, highlight: 2 });
    // Kante zwischen Kuppe und Schulter, helle Fläche oben links
    p.line(ox + Math.round(w * 0.62), oy + Math.round(h * 0.3), ox + Math.round(w * 0.56), oy + Math.round(h * 0.62), STEIN[2]);
    p.rect(ox + Math.round(w * 0.22), oy + Math.round(h * 0.2), 3, 1, STEIN[4]).rect(ox + Math.round(w * 0.18), oy + Math.round(h * 0.2) + 1, 2, 1, STEIN[4]);
    if (moos) {
      const mx = ox + Math.round(w * 0.4), my = oy + Math.round(h * 0.06);
      p.ellipse(mx, my + 1, Math.max(3, w * 0.14), 1.5, GRAS[2]).rect(mx - 1, my, 3, 1, GRAS[3]);
      p.set(mx - Math.round(w * 0.12), my + 3, GRAS[2]);
    }
  }, STEIN[1]);
  if (spiegel) f.flipX();
  s.blit(f, X(lx) - ox, Y(ly) - oy);
}

// ------------------------------------------------------------------ Wasserwelt-Wand

function wasserwand() {
  // Wand der Wasserwelt (494–644 × 170–190): helle Abdeckung, Wellenband, darunter etwas tieferes Blau mit Blasen
  const x0 = 494, w = X(150), y0 = 170, h = Y(BODEN) - Y(y0);
  const g = new Sprite(w + 2, h + 1);
  g.part((p) => {
    p.rect(1, 1, w, h, 'sky3');
    p.rect(1, 1, w, 1, 'sky4').rect(1, 2, w, 2, 'glass2').rect(1, 4, w, 1, 'sky1');   // Abdeckung
    for (let x = 0; x < w; x++) {
      const ph = (x / 24) * Math.PI * 2;
      const wy = 11 + Math.round(Math.sin(ph) * 2);
      for (let y = wy; y < h - 1; y++) p.set(x + 1, y + 1, y < wy + 2 ? 'sky4' : 'glass2');   // Schaumkante, Wasser
      if (Math.sin(ph + 0.9) > 0.7) p.set(x + 1, wy, 'sky4');
    }
    p.rect(1, h - 1, w, 2, 'sky1');                                                       // Sockel
    // Plattenfugen, leise
    for (let k = 1; k < 5; k++) p.rect(1 + X(30 * k), 5, 1, 6, 'glass2');
    // Luftblasen (Ringe) und Lichtstreifen im Wasser
    for (const [bx, by, r] of [[24, 24, 2], [29, 31, 1], [120, 22, 2], [126, 30, 1], [210, 25, 2], [216, 32, 1], [272, 22, 2]]) {
      p.circle(bx, by, r, 'sky3');
      if (r > 1) p.set(bx, by, 'glass2');
      p.set(bx - 1, by - r + (r > 1 ? 1 : 0), 'sky4');
    }
    for (const [lx, ly, l] of [[50, 20, 10], [160, 27, 8], [240, 19, 12]]) p.rect(lx, ly, l, 1, 'sky3');
  }, 'glass1');
  s.blit(g, X(x0) - 1, Y(y0) - 1);
}

// ------------------------------------------------------------------ Büsche

function busch(lx, ly, lw, lh) {
  // Busch (heute grasDunkel-Klötzchen): drei Ballen mit Kugel-Schattierung, unten flach, ohne Umriss (Natur)
  const w = X(lw), h = 2 * lh, ox = 3, oy = 4;
  const b = new Sprite(w + 6, h + 4);
  const tones = [null, LAUB[1], GRAS[1], GRAS[1], GRAS[2], GRAS[3]];
  b.shadeEllipse(ox + w * 0.72, oy + h * 0.5, w * 0.3, h * 0.42, tones);
  b.shadeEllipse(ox + w * 0.28, oy + h * 0.56, w * 0.3, h * 0.4, tones);
  b.shadeEllipse(ox + w * 0.5, oy + h * 0.36, w * 0.32, h * 0.36, tones);
  b.shadeEllipse(ox + w * 0.5, oy + h * 0.72, w * 0.48, h * 0.3, tones, { ly: -0.2 });
  for (let x = 0; x < b.w; x++) for (let y = oy + h; y < b.h; y++) b.set(x, y, null);
  for (let x = 0; x < b.w; x++) if (b.get(x, oy + h - 1)) b.set(x, oy + h - 1, LAUB[1]);
  b.set(ox + Math.round(w * 0.42), oy + Math.round(h * 0.45), 'pink3').set(ox + Math.round(w * 0.74), oy + Math.round(h * 0.6), 'pink3');
  b.set(ox + Math.round(w * 0.2), oy + Math.round(h * 0.7), 'cream3');
  s.blit(b, X(lx) - ox, Y(ly) - oy);
}

// Ein offener Heuschober, ein goldener Savannenhang, Eisschollen und ein Seilgarten.
// Die Tiergesichter bleiben vor jeweils ruhigen Flächen lesbar.
function streichelhof() {
  const x = X(170), y = Y(130);
  for (const dx of [7, 133]) {
    s.rect(x + dx, y + 34, 8, 77, HOLZ[1]).rect(x + dx, y + 34, 3, 77, HOLZ[3]);
  }
  const giebel = [[x, y + 36], [x + 73, y], [x + 146, y + 36]];
  s.poly(giebel, 'birch3');
  for (let k = -6; k <= 6; k++) {
    const h = 33 - Math.abs(k) * 5;
    s.rect(x + 73 + k * 10, y + 36 - h, 2, h, 'birch2');
  }
  s.rect(x, y + 35, 146, 6, HOLZ[1]).rect(x, y + 35, 146, 2, HOLZ[3]);
  for (let k = 0; k < 10; k++) {
    const col = k < 2 ? 'coral3' : k > 7 ? 'coral0' : 'coral2';
    s.line(x - 6, y + 35 + k, x + 73, y - 5 + k, col);
    s.line(x + 73, y - 5 + k, x + 152, y + 35 + k, col);
  }
  s.circle(x + 73, y + 23, 9, HOLZ[1]).circle(x + 73, y + 23, 7, 'cream3');
  s.ellipse(x + 73, y + 25, 4, 3, HOLZ[2]);
  for (const dx of [-4, 0, 4]) s.circle(x + 73 + dx, y + 20 + (dx ? 1 : 0), 1, HOLZ[1]);
  for (let k = 0; k < 4; k++) {
    const bx = x + 34 + (k === 3 ? 17 : k * 33), by = y + (k === 3 ? 54 : 73);
    s.rrect(bx, by, 32, 19, 'sand1', 4).rrect(bx + 1, by + 1, 30, 15, 'sand3', 4);
    for (const dx of [7, 24]) s.rect(bx + dx, by, 2, 19, 'sand1');
    s.rect(bx + 12, by + 4, 7, 1, 'cream3').rect(bx + 11, by + 9, 5, 1, 'sand2');
  }
}
function savanne() {
  for (let u = X(266); u < X(451); u++) {
    const t = (u - X(266)) / (X(451) - X(266));
    const y = Math.round(Y(174) - 87 * Math.sin(t * Math.PI) + 10 * Math.sin(t * 11));
    const bottom = Y(178);
    s.rect(u, y, 1, bottom - y, 'sand3').rect(u, y, 1, 3, 'sand4');
    const v = Math.round(y + (bottom - y) * (0.46 + 0.13 * Math.cos(t * 12)));
    s.rect(u, v, 1, bottom - v, 'sand2');
    if (hash(u, 1) < 0.13) s.rect(u, v - 4, 1, 7, 'sand1');
  }
  for (const [lx, ly, w] of [[311, 139, 34], [413, 125, 45], [436, 144, 23]]) {
    const x = X(lx), y = Y(ly);
    s.rect(x, y, 6, Y(175) - y, 'birch1').rect(x, y, 2, Y(175) - y, 'birch2');
    for (let i = 0; i < 4; i++) {
      s.line(x + i, y + 26, x - Math.round(w * 0.65) + i, y, 'birch1');
      s.line(x + i, y + 22, x + Math.round(w * 0.6) + i, y - 2, 'birch1');
    }
    for (const [dx, dy] of [[-0.58, 0], [0.5, 1], [0, -6]]) {
      const cx = x + Math.round(w * dx), r = Math.round(w * 0.57);
      s.ellipse(cx, y + dy, r, 9, LAUB[2]).ellipse(cx, y + dy - 4, r, 8, LAUB[3]);
    }
  }
}
function eisberge() {
  for (const [lx, ly, lw] of [[517, 133, 34], [553, 107, 39], [605, 119, 40]]) {
    const x = X(lx), y = Y(ly), l = X(lw), h = Y(174) - y;
    s.poly([[x - l, y + h], [x - 9, y + 6], [x + 4, y], [x + l, y + h]], 'sky3');
    s.poly([[x, y + h], [x + 4, y], [x + l, y + h]], 'glass2');
    s.poly([[x - Math.round(l * 0.4), y + Math.round(h * 0.35)], [x - 9, y + 6], [x + 4, y],
      [x + Math.round(l * 0.4), y + Math.round(h * 0.37)], [x + 11, y + Math.round(h * 0.27)],
      [x + 4, y + Math.round(h * 0.36)], [x - 10, y + Math.round(h * 0.27)]], 'white');
  }
  s.rect(X(494), Y(159), X(150), 25, 'sky2');
  for (const [lx, ly, lw] of [[494, 158, 33], [536, 162, 46], [595, 157, 21], [620, 161, 24]]) {
    s.rrect(X(lx), Y(ly), X(lw), 10, 'glass2', 4).rrect(X(lx), Y(ly) - 1, X(lw), 6, 'sky4', 3);
    s.rect(X(lx) + 4, Y(ly) - 2, X(lw) - 8, 3, 'white');
  }
}
function seilgarten() {
  for (const [lx, ly] of [[657, 117], [702, 109], [739, 118]]) {
    const x = X(lx), y = Y(ly);
    s.rect(x - 6, y + 8, 12, Y(179) - y - 8, 'birch1').rect(x - 5, y + 8, 4, Y(179) - y - 8, 'birch2');
    for (const [dx, dy] of [[-17, 7], [17, 7], [0, -8]]) {
      s.ellipse(x + dx, y + dy, 23, 19, LAUB[1]).ellipse(x + dx, y + dy - 6, 22, 18, LAUB[2]);
      s.ellipse(x + dx - 3, y + dy - 13, 16, 10, LAUB[3]);
    }
    s.rect(x - 20, y + 43, 40, 6, HOLZ[1]).rect(x - 20, y + 43, 40, 2, HOLZ[3]);
  }
  for (const [a, b, y1, y2] of [[657, 702, 125, 115], [702, 739, 115, 139]]) {
    for (let x = X(a); x <= X(b); x++) {
      const t = (x - X(a)) / X(b - a), y = Y(y1 + t * (y2 - y1) + 46 * t * (1 - t));
      s.rect(x, y, 1, 3, HOLZ[1]).rect(x, y - 14, 1, 2, HOLZ[2]);
      if (x % 11 === 0) s.rect(x, y - 14, 1, 15, HOLZ[1]);
    }
  }
}

// Aus der Ferne steigen drei Landschaften über dem Tal auf. Die Felswand
// endet hinter dem Heuschober, den Baumkronen und dem unteren Eisberg.
function hochland() {
  const y = Y(98);
  s.poly([[X(101),y], [X(690),y], [X(730),Y(168)], [X(55),Y(168)]], 'stone3');
  for (let i=0; i<31; i++) {
    const x = X(103)+i*38, h = 45 + Math.floor(hash(i,61)*72);
    s.poly([[x,y], [x+29,y], [x+16,y+h], [x-8,y+h+16]], i%3 ? 'stone2' : 'stone4');
    s.line(x+28,y+3,x+15,y+h,'stone3');
  }
  // Alm mit Tannen und zwei hintereinanderliegenden Bergketten.
  for (const [lx, ly, r] of [[152,43,76],[231,17,62],[287,52,47]]) {
    const x = X(lx), sy = Y(ly);
    s.poly([[x-X(r),y],[x,sy],[x+X(r),y]],'teal3');
    s.poly([[x,sy],[x+X(r),y],[x-8,y]],'teal2');
    s.poly([[x-36,sy+42],[x,sy],[x+36,sy+42],[x+18,sy+35],[x,sy+50],[x-10,sy+31]],'cream4');
  }
  for (const [lx,ly] of [[111,59],[136,41],[153,54],[253,46],[272,53]]) {
    const x=X(lx), sy=Y(ly);
    s.rect(x-3,sy+14,6,y-sy-14,'wood1');
    for (let j=0;j<3;j++) {
      const top=sy+j*17, r=14+j*6;
      s.poly([[x-r,top+36],[x,top],[x+r,top+36]],'leaf1');
      s.poly([[x-r,top+32],[x,top],[x+3,top+32]],'leaf2');
      s.line(x-r+1,top+33,x,top,'leaf3');
    }
  }
  s.ellipse(X(201),y-6,186,45,GRAS[2]).ellipse(X(190),y-6,151,35,GRAS[3]);
  // Vorne ein niedriger Holzzaun. Hinter den Ziegen bleiben die Berge sichtbar.
  for(let i=0; i<2; i++) s.box(X(175),y-22+i*12,X(119),5,HOLZ);
  for(let x=X(177);x<X(295);x+=29) s.box(x,y-26,5,26,HOLZ,{r:1});
  for(let i=0;i<48;i++){
    const x = X(102)+Math.floor(hash(i,84)*356), sy=y-27-Math.floor(hash(i,42)*7);
    s.rect(x,sy,1,6,'leaf2').circle(x,sy,2,i%3 ? 'yellow4':'pink3').set(x,sy,'yellow2');
  }
  // Große Akazie über dem gemeinsamen Futterkorb.
  s.ellipse(X(358),y-4,136,35,'sand2').ellipse(X(350),y-7,118,28,'sand3');
  s.box(X(352),Y(43),11,110,RAMPS.birch,{r:2});
  for (const dx of [-69,-35,26,68]) {
    const x=X(354), sy=Y(44);
    for (let i=0; i<6; i++) s.line(x+i,sy+22,x+dx+i,sy-13,'wood2');
    s.ellipse(x+dx,sy-16,40,13,'leaf1').ellipse(x+dx,sy-21,40,13,'leaf2');
    s.ellipse(x+dx-3,sy-27,31,9,'leaf3');
  }
  for (let x=X(295); x<X(412); x+=22) {
    for (let i=0;i<4;i++) s.line(x+i*3,y-1,x+i*5-3,y-8-i*2,'sand1');
  }
  // Wasserfall in der felsigen Badebucht.
  for (const [lx, ly, w] of [[413,57,38],[438,32,55],[493,49,46],[519,64,26]]) {
    const x=X(lx), sy=Y(ly);
    s.box(x,sy,X(w),y-sy,STEIN,{r:8,dark:4,light:3});
    s.rrect(x+1,sy-1,X(w)-2,7,'leaf2',3).rect(x+8,sy,X(w)-16,2,'leaf3');
    for (let i=0; i<5; i++) {
      const dx=x+12+i*7, len=6+Math.floor(hash(dx,3)*18);
      s.rect(dx,sy+6,3,len,'leaf2').rect(dx+2,sy+6,2,len-3,'leaf3');
    }
  }
  for (let i=0; i<52; i++) {
    const x=X(454)+i, sy=Y(33);
    s.rect(x,sy,1,y-sy,['water3','water2','glass2','glass3'][(i>>2)%4]);
    if (i%6===0) s.rect(x,sy+6+i%15,1,34+(i%17),'glass4');
  }
  s.ellipse(X(485),y-8,103,16,'water1').ellipse(X(485),y-10,98,14,'water3');
  for (let i=0;i<10;i++) s.ellipse(X(456)+i*5,y-23+i%4,7,5,'glass4');
  // Eiswelt mit begehbarem, hellblauem Ufer und vorgelagerten Schollen.
  for (const [lx,ly,w] of [[557,62,43],[607,28,59],[650,49,45]]) {
    const x=X(lx), sy=Y(ly);
    s.poly([[x-X(w),y],[x,sy],[x+X(w),y]],'sky3');
    s.poly([[x,sy],[x+X(w),y],[x-13,y]],'glass2');
    s.poly([[x-X(w)*.4,sy+(y-sy)*.4],[x,sy],[x+X(w)*.4,sy+(y-sy)*.4],
      [x+19,sy+(y-sy)*.3],[x-2,sy+(y-sy)*.39],[x-21,sy+(y-sy)*.24]],'white');
  }
  s.rrect(X(537),y-33,309,41,'water2',12);
  for(const [x,w] of [[542,42],[589,27],[621,23],[648,34]]) {
    s.rrect(X(x),y-41,X(w),17,'glass3',7).rrect(X(x),y-43,X(w),9,'white',4);
  }
  s.box(X(100),y,X(592),14,HOLZ,{r:2});
  for(let x=X(104); x<X(688); x+=19) {
    s.rect(x,y+1,2,12,HOLZ[1]).rect(x+2,y+2,1,9,HOLZ[3]).set(x+5,y+5,HOLZ[1]);
  }
}

// Korb mit Blättern, Wasserhahn und Fischeimer sind die drei großen Tippziele.
function mitmachen() {
  for (const [lx,farbe] of [[354,RAMPS.orange],[437,RAMPS.teal],[552,RAMPS.blue]]) {
    const x=X(lx), y=Y(76);
    s.box(x-4,y+12,8,32,HOLZ).box(x-24,y-22,48,44,farbe,{r:7,light:3,dark:3});
    s.rrect(x-20,y-18,40,35,'cream4',4).sparkle(x+15,y-14,'white',3);
    if (lx===354) {
      for (let i=-1;i<=1;i++) {
        s.ellipse(x+i*8,y-5,6,10,LAUB[i===0 ? 2:1]);
        s.line(x,y+3,x+i*8,y-9,'leaf3');
      }
      s.box(x-13,y,26,6,RAMPS.birch,{r:1}).box(x-11,y+5,22,9,HOLZ,{r:1});
    } else if (lx===437) {
      s.poly([[x,y-15],[x+10,y],[x-10,y]],'water1');
      s.circle(x,y+3,11,'water1').circle(x,y+3,9,'water3').circle(x-3,y+1,3,'white');
    } else {
      s.poly([[x+14,y-10],[x+14,y+10],[x+2,y]],'orange1');
      s.ellipse(x-4,y,11,8,'orange1').ellipse(x-4,y-1,10,6,'orange2');
      s.circle(x-9,y-2,3,'white').circle(x-9,y-2,2,'ink');
      s.line(x-2,y-4,x+2,y,'orange3').line(x+2,y,x-2,y+4,'orange3');
    }
  }
}

function treppe(a,b) {
  const start=X(a), ende=X(b);
  for(let i=0;i<19;i++) {
    const x=Math.round(start+(ende-start)*i/19), y=Y(98)+Math.round(184*i/19);
    s.box(x-8,y,16,10,HOLZ).rect(x-7,y+1,14,2,'birch4');
    if(i%3===0) s.box(x-2,y-21,5,22,RAMPS.birch);
  }
  for(let j=0;j<5;j++) s.line(start,Y(98)-24+j,ende,Y(190)-24+j,HOLZ[j]);
}

// ------------------------------------------------------------------ zusammensetzen (Reihenfolge wie backdrop)

hills([{ cx: 80, hw: 90, top: 120 }, { cx: 330, hw: 120, top: 112 }, { cx: 620, hw: 110, top: 118 }],
  { body: PAL.green4, shade: null, light: null });
hills([{ cx: 200, hw: 90, top: 134 }, { cx: 520, hw: 100, top: 130 }, { cx: 740, hw: 60, top: 138 }],
  { body: PAL.leaf4, shade: PAL.green3, light: PAL.green4 });
for (let i = 0; i < 9; i++) farTree(30 + i * 86 + (i % 3) * 7, 140 + (i % 2) * 6);
meadow();
hochland();
mitmachen();
streichelhof();
savanne();
eisberge();
seilgarten();
// Streichelgehege
fence(150, 262, 12);
heuraufe();
stroh();
// Flamingos
schilf();
// Giraffen
fence(312, 366, 26);
akazie();
// Elefanten
steinmauer(368, 444, 14);
badeteich();
fels(369, 165, 22, 24);
// Robben und Pinguine
wasserwand();
// Affen
fels(647, 172, 18, 18, { spiegel: true });
fels(683, 180, 12, 10, { moos: false });
// Büsche
busch(102, 180, 12, 10);
busch(452, 181, 8, 9);
busch(746, 178, 12, 12);
treppe(150,104);
treppe(684,730);

// ------------------------------------------------------------------ Schmetterlinge (backdropDyn)

/** Schmetterling 9×7 HD-px, Körper (inkSoft) in Spalte 4; oben = Flügel hoch. */
function falter(ramp, hoch) {
  const f = new Sprite(9, 7);
  const legend = { a: ramp[1], b: ramp[2], c: ramp[3], k: 'inkSoft' };
  f.ascii(hoch ? [
    '.bb...bb.',
    'bccb.bccb',
    '.bcbkbcb.',
    '..a.k.a..',
    '....k....',
    '.........',
    '.........',
  ] : [
    '.........',
    '.........',
    '....k....',
    'bb..k..bb',
    'bccbkbccb',
    '.bca.acb.',
    '..a...a..',
  ], legend);
  return f;
}

// ------------------------------------------------------------------ Blatt schreiben

const sheet = new SheetBuilder('ort-zoo');
sheet.add('ort.zoo', s, { logical: [BREITE, MAX_H] });
for (const [name, ramp] of [['gelb', RAMPS.yellow], ['rosa', RAMPS.pink]]) {
  for (const n of [0, 1]) {
    sheet.add(`ort.zoo.falter.${name}.${n}`, falter(ramp, n === 1), { tag: `ort.zoo.falter.${name}`, duration: 250, pivot: { x: 4, y: 3 } });
  }
}
sheet.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) {
  // Vorschau mit Himmel (14 Bänder bis zum Boden, wie drawSky) bei Tag und bei Nacht (38 % #141838)
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const sky = (top, bot) => {
    const v = new Sprite(W, H);
    const y0 = 0, hh = Y(BODEN) - y0;
    for (let i = 0; i < 14; i++) v.rect(0, Math.floor(y0 + (i * hh) / 14), W, Math.ceil(hh / 14) + 1, mix(top, bot, i / 13));
    v.blit(s);
    return v;
  };
  const tag = sky('#8fd3ff', '#d4f1ff');
  const nacht = sky('#141838', '#323a74');
  for (let i = 0; i < nacht.px.length; i++) if (nacht.px[i] && i >= W * 0) nacht.px[i] = mix(nacht.px[i], NIGHT, NIGHT_ALPHA);
  tag.toPNG(join(dir, 'ort-zoo-tag.png'), 1);
  nacht.toPNG(join(dir, 'ort-zoo-nacht.png'), 1);
  // Ausschnitte 3× (unterer Teil, je 380 logisch breit)
  for (let k = 0; k < 4; k++) tag.crop(k * 380, Y(100), 380, H - Y(100)).toPNG(join(dir, `ort-zoo-tag-${k}.png`), 3);
  nacht.crop(380, Y(100), 380, H - Y(100)).toPNG(join(dir, 'ort-zoo-nacht-1.png'), 3);
  const fl = new Sprite(60, 14);
  fl.rect(0, 0, 60, 14, 'sky3');
  ['gelb', 'rosa'].forEach((n, i) => [0, 1].forEach((k) => fl.blit(falter(i ? RAMPS.pink : RAMPS.yellow, k === 1), 3 + (i * 2 + k) * 14, 3)));
  fl.toPNG(join(dir, 'ort-zoo-falter.png'), 8);
  console.log(`Vorschau: ${dir}\\ort-zoo-*.png`);
}
