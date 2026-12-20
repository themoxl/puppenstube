// HD-Grafik für das Pack „Turnen & Toben“ (src/packs/27-sport.js), plan/04 H2 Teil 1 (nur Bilder, kein Einbau).
// Start: node src/packs/27-sport/art-src/sport.mjs [--vorschau]   → ../art/sport.png/.json und ../art/sport-figur.png/.json
//
// Zwei Blätter:
//   sport        feste Farben (Dinge, Hand-Ding, Symbol, Partikel, Posen-Overlays Reifen/Seil, Ball im Flug)
//   sport-figur  Ganzkörper-Bilder der Pose 'sport:turnen' in Schlüsselfarben (KEY, wird je Figur umgefärbt, §2.5/§5.6)
//
// BESTAND (Frame-Name → Herkunft im Pack-Code)
// Typen (Größe logisch → Sprite 2×; Pivot nur, wo das Bild über objRect hinausragt):
//   sport:trampolin            34×30  drawTrampolin, Ruhe (dip 0)
//   sport:trampolin.leicht            dip 1 (Antippen klingt ab: s.wiggle ≤ 0,5)
//   sport:trampolin.tief              dip 2 (s.wiggle > 0,5 oder Figur landet: sprunghoehe ≤ 1)
//   sport:trampolin.teddy      6×7    Kuscheltier, das ohne Figur hüpft (Höhe hop aus S.time = Code-Versatz);
//                                     Pivot = (tx, ty+6) wie im Code (tx = x+⌊w/2⌋−2, ty = mY−6−hop)
//   sport:turnmatte.<k>        30×5   drawMatte; Klebepunkt s.v = nächstes Kunststück: purzelbaum (gelb), rad (rosa),
//                                     handstand (orange), salto (weiß); Füßchen 1 px unter objRect → 60×12, Pivot (0,10)
//   sport:reifen.<f>           14×22  drawReifen; f = s.farbe → Farbe des vorderen Reifens: rot, gelb, tuerkis, rosa
//   sport:reifen.<f>.benutzt          inBenutzung: vorderer Reifen fehlt (die Figur hat ihn)
//   sport:reifen.<f>.wackel.0-3       Tag sport:reifen.<f>.wackel: vorderer Reifen schwingt (sw = sin(S.time·14)·2)
//   sport:springseil           12×14  drawSeil, Seil hängt am Ständer
//   sport:springseil.benutzt          inBenutzung: nur der Ständer
//   sport:springseil.wackel.0-3       Tag sport:springseil.wackel: Seil schwingt (sw ±2) → 16×14 logisch, Pivot (4,28)
//   sport:kletterwand          24×40  drawWand, kein Griff leuchtet
//   sport:kletterwand.griff<n>        s.open > 0: Griff n = s.griff (0–7) funkelt
//   sport:ball.<f>             10×10  drawBall; f = s.farbe: rot, blau, gelb, gruen (Hüpfen hop = Code-Versatz nach oben)
//   sport:ball.schatten        6×1    Bodenschatten beim Hüpfen (hop > 1), Typ-Bild an (x, y+h): Pivot (−4, 2) = 2 px eingerückt
//   sport:ball.flug.<f>        6×6    zeichneBall im Render-Hook 'sport:baelle' (Ball fliegt), Pivot = Ballmitte
//   sport:yogamatte            26×4   drawYoga ausgerollt (Rolle ragt 1 px nach oben) → 52×10, Pivot (0,10)
//   sport:yogamatte.gerollt           s.rolled
// Hand-Ding:
//   item.sport:ball            5×5    items['sport:ball'].draw(x, y): Pivot = Handpunkt (x, y) = Sprite (2, 8)
// Symbol, Partikel (Pivot = Punkt (x, y), den der Code übergibt):
//   icon.sport:ball            7×7    icons['sport:ball'] (Rad-Symbol des Ballspiels)
//   p.sport:federstrich        3×2    particles['sport:federstrich'] (Trampolin-Schwung)
//   p.sport:puste              2×2    particles['sport:puste'] (Staubwölkchen der Matte/des Seils)
//   p.sport:kreide             2×2    particles['sport:kreide'] (Kreidestaub, 1 px im Code)
// Posen (nur zwei Posen zeichnen selbst etwas; alle anderen benutzen arms/legs/bob des Kerns):
//   pose.sport:hullern.over.<b>.<f>.<n>   overlay der Pose 'sport:hullern': Reifen um die Hüfte, n = ⌊F.t·6⌋ mod 2,
//                                         f = c.ext.sport.f; b = Rumpfklasse b7x5 (kind), b8x7 (teen), b8x8 (erw./senior);
//                                         Pivot = (F.bx, F.bodyTop + F.bh − 2); Tag pose.sport:hullern.over.<b>.<f>
//   pose.sport:seilspringen.over.<b>.<n>  overlay der Pose 'sport:seilspringen': n = ⌊F.t·4⌋ mod 2 (0 Seil über dem Kopf,
//                                         1 unter den Füßen, Figur wippt −2); Pivot = Fußpunkt (F.x, F.y)
//   pose.sport:turnen.<b>.<bild>          draw der Pose 'sport:turnen' (zeichneTurnen) in KEY-Farben, Blatt sport-figur,
//                                         b = b6x4 (kleinkind), b7x5, b8x7, b8x8 (senior nimmt b8x8); Pivot = Fußpunkt.
//        hocke            stehend(0,0,kurz 2)       Kopf: Kern-Kopf an (−⌊hw/2⌋, Rumpfoberkante − hh + 1), Gesicht happy
//        hocke.arme       stehend(1,1,kurz 2)       Kopf wie oben
//        arme             stehend(1,1,0)            Kopf wie oben
//        kugel            kugel(oben)               Kopf: Kern-Kopf an (−⌊hw/2⌋, −max(4,bh−1) − hh − 1)
//        kugel.unten      kugel(unten)              Kopf steht Kopf (im Bild)
//        handstand.0/.1   kopfueber(0, wackel 0/1)  Tag pose.sport:turnen.<b>.handstand (3 Hz)
//        graetsche        kopfueber(2, 0)           Rad, Mitte
//        rad              seitlich(s = +1)          s = −1 ist dasselbe Bild gespiegelt (A.spr(…, flip))
//   Alle übrigen Posen (trampolin, klettern, yoga, dehnen, fangen, hochwerfen) und Aktionen: keine eigenen Frames.
// Nicht vorhanden im Pack: Orte, backdrop, charLayers, looks, faces, species, glow, Nacht-Varianten (nichts leuchtet).
//
// Schlüsselfarben (Blatt sport-figur): KEY aus tools/pixel/lib.mjs (plan/04 §3.3, = PS.Art.FIG_KEY in 41-figuren.js):
// KEY.skin (Mitte #f6d0b1), KEY.hair (#8a4b2a), KEY.cloth1 (#c040b8) = Hemd, KEY.cloth2 (#40b8c0) = Hose, KEY.eye,
// KEY.cheek[0], KEY.mouth. Die Laufzeit färbt mit PS.Art.figMap um, also auch alle Schatten- und Lichttöne.
// Kleid: cloth2 (Beine) bekommt die Hautrampe, wie hose(F) im Code.
import { Sprite, RAMPS, PAL, KEY, hd, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const R = RAMPS;
const OUT = artDir(import.meta.url);
const VORSCHAU = process.argv.includes('--vorschau');

// ------------------------------------------------------------------ kleine Helfer

/** Röhre/Ring als Ellipsenband: Außen rx/ry, Dicke t; Licht oben links, Schatten unten rechts. */
function ringBand(s, cx, cy, rx, ry, t, ramp) {
  const p = new Sprite(s.w, s.h);
  for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
    for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
      const dx = (x - cx) / (rx + 0.25), dy = (y - cy) / (ry + 0.25);
      const ix = (x - cx) / (rx - t + 0.25), iy = (y - cy) / (ry - t + 0.25);
      if (dx * dx + dy * dy > 1 || ix * ix + iy * iy <= 1) continue;
      const l = -(x - cx) / rx * 0.6 - (y - cy) / ry * 0.8;          // >0 oben links
      p.set(x, y, l > 0.45 ? ramp[3] : l < -0.45 ? ramp[1] : ramp[2]);
    }
  }
  p.outline(ramp[0]);
  s.blit(p);
  return s;
}

/** Holzständer (Reifen, Springseil): Fußplatte, Stange, Querholz oben. Koordinaten in HD-px. */
function staender(s, { poleX, poleTop, poleBot, footX, footW, footY, capX, capW, capY, capH }) {
  const W = R.wood;
  s.part((p) => {                                  // Fuß
    p.rrect(footX, footY, footW, 4, W[1], 1);
    p.rect(footX + 1, footY, footW - 2, 1, W[2]);
  }, W[0]);
  s.part((p) => {                                  // Stange
    p.rect(poleX, poleTop, 4, poleBot - poleTop, W[1]);
    p.rect(poleX, poleTop, 1, poleBot - poleTop, W[2]);
    p.rect(poleX + 3, poleTop, 1, poleBot - poleTop, W[0]);
  }, W[0]);
  s.part((p) => {                                  // Querholz / Haken
    p.rrect(capX, capY, capW, capH, W[2], 1);
    p.rect(capX + 1, capY, capW - 2, 1, W[3]);
    p.rect(capX + 1, capY + capH - 1, capW - 2, 1, W[1]);
    p.set(capX + 1, capY, W[4]);
  }, W[0]);
  return s;
}

/** Glatte Kugel mit Umriss in der eigenen Rampe, Glanz oben links. */
function kugelFarbe(s, cx, cy, r, ramp, { glanz = true } = {}) {
  s.part((p) => {
    p.shadeEllipse(cx, cy, r, r, ramp);
    if (glanz) p.set(Math.round(cx - r * 0.45), Math.round(cy - r * 0.5), 'glint');
  }, ramp[0]);
  return s;
}

// ------------------------------------------------------------------ Trampolin 34×30

function trampolin(dip) {
  const s = hd(34, 30);                          // 68×60
  const ST = R.steel, B = R.blue, O = R.orange, N = R.porcelain;
  const mY = 42;                                 // Oberkante Rand (logisch 21)
  // Beine (W-Form): zwei U-Bügel aus Stahlrohr
  for (const lx of [4, 46]) {
    s.part((p) => {
      p.rect(lx, 50, 4, 9, ST[1]).rect(lx + 14, 50, 4, 9, ST[1]);
      p.rect(lx, 56, 18, 3, ST[1]);
      p.rect(lx, 50, 1, 8, ST[2]).rect(lx + 14, 50, 1, 8, ST[2]).rect(lx + 1, 56, 16, 1, ST[2]);
    }, ST[0]);
  }
  // Sprungtuch gibt nach: Bauch unter dem Rand
  if (dip) {
    s.part((p) => {
      const d = dip * 2;
      p.rrect(16, 48, 36, 2 + d, B[0], 1);
      p.rect(18, 48, 32, d, B[1]);
      p.rect(22, 48, 24, Math.max(1, d - 1), B[2]);
    }, B[0]);
  }
  // Netzstangen
  for (const px of [2, 64]) {
    s.part((p) => {
      p.rect(px, 6, 2, 37, ST[1]);
      p.rect(px, 6, 1, 37, ST[2]);
    }, ST[0]);
  }
  // Netz: weiße Schnüre (2 px: hell + Schatten), lässt die Figur dahinter gut sehen
  for (let x = 12; x < 62; x += 12) s.rect(x, 6, 1, 36, N[2]).rect(x + 1, 6, 1, 36, N[1]);
  for (const [y, top, bot] of [[20, N[2], N[1]], [31, R.steel[3], N[1]]]) s.rect(5, y, 58, 1, top).rect(5, y + 1, 58, 1, bot);
  for (let x = 12; x < 62; x += 12) { s.set(x, 20, N[3]); s.set(x, 31, N[3]); }   // Knoten
  // oberer Ring
  s.part((p) => {
    p.rect(4, 4, 60, 2, ST[2]);
    p.rect(4, 4, 60, 1, ST[3]);
  }, ST[0]);
  // Polster-Kappen oben an den Stangen
  for (const cx of [3, 64]) {
    s.part((p) => {
      p.rrect(cx - 3, 1, 7, 5, O[2], 1);
      p.rect(cx - 2, 1, 5, 1, O[3]);
      p.rect(cx - 2, 5, 5, 1, O[1]);
      p.set(cx - 2, 2, O[4]);
    }, O[0]);
  }
  // Rand mit Polster (blau), Nähte
  s.part((p) => {
    p.rrect(0, mY, 68, 8, B[2], 2);
    p.rect(2, mY, 64, 1, B[3]);
    p.rect(1, mY + 1, 66, 2, B[3]);
    p.rect(1, mY + 6, 66, 1, B[1]);
    p.rect(2, mY + 7, 64, 1, B[1]);
    for (let x = 12; x < 66; x += 14) p.rect(x, mY + 1, 1, 6, B[1]).rect(x + 1, mY + 1, 1, 5, B[4]);
    p.set(3, mY + 1, B[4]);
  }, B[0]);
  return s;
}

function teddy() {
  const s = new Sprite(12, 14);
  const T = R.walnut;
  s.part((p) => {
    p.circle(2.5, 2.5, 2, T[2]).circle(9.5, 2.5, 2, T[2]);          // Ohren
    p.rrect(1, 2, 10, 11, T[2], 3);                                // Kopf und Bauch in einem (wie im Code 5×5)
    p.shadeShape(T[2], T, { depth: 1, highlight: 1 });
    p.set(2, 2, T[1]).set(9, 2, T[1]);                             // Ohr innen
    p.rrect(4, 8, 4, 3, T[4], 1);                                  // Schnäuzchen
    p.rect(5, 8, 2, 1, 'ink');                                     // Nase
    p.eye(3, 5, { w: 2, h: 2 }).eye(7, 5, { w: 2, h: 2 });
  }, T[0]);
  return s;
}

// ------------------------------------------------------------------ Turnmatte 30×5 (+ Füßchen)

const MATTE_PUNKT = [['purzelbaum', R.yellow], ['rad', R.pink], ['handstand', R.orange], ['salto', R.cream]];
function turnmatte(punkt) {
  const s = new Sprite(60, 12);
  const T = R.teal, F = R.charcoal;
  for (const fx of [4, 52]) s.part((p) => p.rect(fx, 10, 4, 1, F[2]).rect(fx, 11, 4, 1, F[1]), F[0]);
  s.part((p) => {
    p.rrect(0, 2, 60, 8, T[2], 2);
    p.rect(2, 2, 56, 1, T[4]);
    p.rect(1, 3, 58, 1, T[3]);
    p.rect(1, 8, 58, 1, T[1]);
    p.rect(2, 9, 56, 1, T[1]);
    for (const x of [20, 40]) p.rect(x, 3, 1, 6, T[1]).rect(x + 1, 4, 1, 4, T[3]);   // Falten zwischen den Teilen
    p.set(2, 3, T[4]);
  }, T[0]);
  // Klebepunkt (welches Kunststück als Nächstes kommt)
  s.part((p) => {
    p.rrect(48, 3, 6, 5, punkt[2], 2);
    p.rect(49, 3, 4, 1, punkt[3]).rect(49, 7, 4, 1, punkt[1]).set(53, 5, punkt[1]);
    p.set(49, 4, punkt[4]);
  }, punkt[0]);
  return s;
}

// ------------------------------------------------------------------ Hula-Hoop-Ständer 14×22

const REIFEN = [['rot', R.red], ['gelb', R.yellow], ['tuerkis', R.teal], ['rosa', R.pink]];
function reifen(f, { benutzt = false, sw = 0 } = {}) {
  const s = hd(14, 22);                          // 28×44
  staender(s, { poleX: 12, poleTop: 4, poleBot: 41, footX: 4, footW: 20, footY: 39, capX: 6, capW: 16, capY: 1, capH: 4 });
  // Reifen von hinten nach vorn (i = 2 … 0), hx = x+2−i, hy = y+3+i (logisch), Ring 10×12
  for (let i = 2; i >= (benutzt ? 1 : 0); i--) {
    const ramp = REIFEN[(f + i) % 4][1];
    const hx = (2 - i) * 2 + (i === 0 ? sw : 0), hy = (3 + i) * 2;
    ringBand(s, hx + 9.5, hy + 11.5, 9, 11, 2, ramp);
    if (i === 0) s.set(hx + 5, hy + 3, ramp[4]);                     // Glanz auf dem vorderen Reifen
  }
  return s;
}

// ------------------------------------------------------------------ Springseil 12×14

function springseil({ benutzt = false, sw = 0, breit = false } = {}) {
  const ox = breit ? 4 : 0;
  const s = new Sprite(breit ? 32 : 24, 28);
  staender(s, { poleX: ox + 10, poleTop: 3, poleBot: 25, footX: ox + 4, footW: 16, footY: 24, capX: ox + 8, capW: 8, capY: 0, capH: 4 });
  if (benutzt) return s;
  const L = R.lilac, RD = R.red, x = ox + sw;
  // Seil als weiche Schlaufe (logisch: oben y+2, Seiten x+1/x+10, unten y+8), 2 px dick
  s.part((p) => {
    const loop = (x0, y0, w, h) => {
      p.rect(x0 + 2, y0, w - 4, 2, L[2]); p.rect(x0 + 2, y0 + h - 2, w - 4, 2, L[2]);
      p.rect(x0, y0 + 2, 2, h - 4, L[2]); p.rect(x0 + w - 2, y0 + 2, 2, h - 4, L[2]);
      p.set(x0 + 1, y0 + 1, L[2]); p.set(x0 + w - 2, y0 + 1, L[2]); p.set(x0 + 1, y0 + h - 2, L[2]); p.set(x0 + w - 2, y0 + h - 2, L[2]);
    };
    loop(x + 2, 4, 20, 14);
    p.rect(x + 4, 4, 16, 1, L[3]);                                   // Licht oben
    p.rect(x + 2, 6, 1, 8, L[3]);
    p.rect(x + 6, 10, 12, 2, L[1]);                                  // zweite Windung (SEIL_D)
    p.rect(x + 7, 10, 10, 1, L[2]);
  }, L[0]);
  // Griffe (rot)
  for (const gx of [x, x + 20]) {
    s.part((p) => {
      p.rrect(gx, 16, 4, 8, RD[2], 1);
      p.rect(gx, 17, 1, 6, RD[3]);
      p.rect(gx + 3, 17, 1, 6, RD[1]);
      p.set(gx + 1, 16, RD[4]);
      p.rect(gx + 1, 23, 2, 1, RD[1]);
    }, RD[0]);
  }
  return s;
}

// ------------------------------------------------------------------ Kletterwand 24×40

const GRIFF = [R.red, R.yellow, R.green, R.blue, R.pink, R.orange, R.lilac, R.red];
const GRIFF_POS = [[4, 3], [15, 6], [8, 10], [17, 14], [5, 18], [14, 22], [7, 26], [16, 29]];
function kletterwand(lit) {
  const s = hd(24, 40);                          // 48×80
  const W = R.wood, B = R.blue;
  // Wand aus drei Platten (woodLight = wood3 in der Mitte der Fläche)
  s.part((p) => {
    p.rect(2, 0, 44, 74, W[3]);
    p.rect(3, 1, 42, 1, W[4]);
    for (const y of [24, 48]) p.rect(3, y, 42, 1, W[1]).rect(3, y + 1, 42, 1, W[4]);   // Fugen
    p.rect(44, 1, 1, 73, W[2]);                                       // Schatten rechts
    for (const [bx, by] of [[5, 4], [41, 4], [5, 44], [41, 44], [5, 68], [41, 68]]) p.set(bx, by, W[1]);  // Schrauben
  }, 'ink');
  // Griffe
  GRIFF_POS.forEach(([gx, gy], i) => {
    const G = GRIFF[i];
    s.rrect(gx * 2 + 1, gy * 2 + 2, 7, 5, W[2], 1);                // Schatten auf der Wand (Palettenton statt Mischung)
    s.part((p) => {
      p.rrect(gx * 2, gy * 2, 6, 5, G[2], 1);
      p.rect(gx * 2 + 1, gy * 2, 4, 1, G[3]);
      p.rect(gx * 2, gy * 2 + 4, 6, 1, G[1]).rect(gx * 2 + 5, gy * 2 + 1, 1, 3, G[1]);
      p.set(gx * 2 + 1, gy * 2 + 1, G[4]);
    }, G[0]);
    if (i === lit) { s.sparkle(gx * 2 + 2, gy * 2 - 3, 'glint', 1, 'lamp3'); s.sparkle(gx * 2 + 8, gy * 2 + 1, 'glint', 1, 'lamp3'); }
  });
  // weiche Matte unten
  s.part((p) => {
    p.rrect(0, 72, 48, 8, B[2], 1);
    p.rect(1, 72, 46, 2, B[3]);
    p.rect(1, 78, 46, 1, B[1]);
    for (let x = 12; x < 46; x += 12) p.rect(x, 73, 1, 5, B[1]).rect(x + 1, 74, 1, 4, B[3]);
    p.set(2, 72, B[4]);
  }, B[0]);
  return s;
}

// ------------------------------------------------------------------ Ball 10×10, Schatten, Flugball, Hand-Ding, Symbol

const BALL = [['rot', R.red], ['blau', R.blue], ['gelb', R.yellow], ['gruen', R.green]];
/** Gymnastikball mit weißem Band in der Mitte (wie drawBall/zeichneBall). */
function ball(size, ramp, { band = true } = {}) {
  const s = new Sprite(size, size);
  const c = (size - 1) / 2, r = size / 2 - 1;
  s.part((p) => {
    p.shadeEllipse(c, c, r, r, ramp);
    if (band) {
      const y0 = Math.round(c - size * 0.1), h = Math.max(2, Math.round(size * 0.2));
      const P = R.porcelain;
      for (let y = y0; y < y0 + h; y++) for (let x = 0; x < size; x++) {
        const v = p.get(x, y);
        if (!v) continue;
        const i = ramp.indexOf(v);
        p.set(x, y, i <= 1 ? P[1] : i >= 3 ? P[4] : P[2]);
      }
    }
    p.set(Math.round(c - r * 0.45), Math.round(c - r * 0.55), 'glint');
    if (size >= 16) p.set(Math.round(c - r * 0.45) + 1, Math.round(c - r * 0.55), ramp[4]);
  }, ramp[0]);
  return s;
}
function ballSchatten() {
  const s = new Sprite(12, 2);
  s.rect(2, 0, 8, 2, R.stone[1]).rect(0, 1, 12, 1, R.stone[1]).rect(3, 1, 6, 1, R.stone[0]);
  return s;
}
function iconBall() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.shadeEllipse(6.5, 6.5, 5.5, 5.5, R.red);
    for (const y of [6, 7]) for (let x = 0; x < 14; x++) if (p.get(x, y)) p.set(x, y, y === 6 ? R.porcelain[3] : R.porcelain[1]);
    p.set(4, 3, 'glint').set(5, 3, R.red[4]);
  }, 'ink');
  return s;
}

// ------------------------------------------------------------------ Yogamatte 26×4 (Rolle ragt 1 px hoch)

function yogamatte(gerollt) {
  const s = new Sprite(52, 10);
  const Y = R.lilac;
  const ende = (p, x0) => {                     // Stirnseite der Rolle mit Spirale
    p.ellipse(x0 + 5.5, 4.5, 5, 4.5, Y[3]);
    p.ellipse(x0 + 5.5, 4.5, 3, 2.5, Y[1]);
    p.ellipse(x0 + 5.5, 4.5, 2, 1.5, Y[3]);
    p.rect(x0 + 5, 4, 2, 1, Y[0]);
  };
  if (gerollt) {
    s.part((p) => {
      p.rrect(34, 0, 12, 10, Y[2], 2);
      p.rect(35, 1, 10, 2, Y[3]).rect(35, 8, 10, 1, Y[1]);
      p.set(36, 1, Y[4]);
      p.rect(38, 1, 1, 8, Y[1]);                                    // Kante der aufgerollten Lage
    }, Y[0]);
    s.part((p) => ende(p, 40), Y[0]);
    return s;
  }
  s.part((p) => {
    p.rect(0, 4, 44, 6, Y[2]);
    p.rect(1, 4, 42, 2, Y[3]);
    p.rect(1, 9, 42, 1, Y[1]);
    p.set(2, 4, Y[4]);
    p.pattern(4, 6, 36, 2, Y[3], { kind: 'dots', step: 6, only: Y[2] });   // Noppen der Matte
  }, Y[0]);
  s.part((p) => ende(p, 40), Y[0]);
  return s;
}

// ------------------------------------------------------------------ Partikel

function federstrich() {           // weiß, gelb (höher), weiß
  const s = new Sprite(6, 4);
  s.rect(0, 2, 2, 2, R.cream[3]).rect(2, 0, 2, 2, R.yellow[2]).rect(4, 2, 2, 2, R.cream[3]);
  s.set(2, 0, R.yellow[4]);
  return s;
}
function puste() {                 // kleines Staubwölkchen
  const s = new Sprite(4, 4);
  s.ascii(['.ab.', 'abbc', 'bbcc', '.cc.'], { a: R.cream[3], b: R.cream[2], c: R.cream[1] });
  return s;
}
function kreide() {                // Kreidekrümel
  const s = new Sprite(3, 3);
  s.ascii(['.a.', 'abb', '.b.'], { a: R.cream[4], b: R.cream[2] });
  return s;
}

// ------------------------------------------------------------------ Posen-Overlays (feste Farben)

const KLASSEN = {                    // aus src/core/03-kern-inhalt.js (stages)
  b6x4: { hw: 8, hh: 7, bw: 6, bh: 4, lh: 3 },
  b7x5: { hw: 9, hh: 8, bw: 7, bh: 5, lh: 4 },
  b8x7: { hw: 9, hh: 8, bw: 8, bh: 7, lh: 5 },
  b8x8: { hw: 10, hh: 9, bw: 8, bh: 8, lh: 6 },
};

/** Reifen um die Hüfte: Ursprung logisch (F.bx, wy). Rahmen (−7 … bw+6) × (−1 … 1) logisch + 1 px Rand für den Umriss. */
function hullernOver(m, ramp, ph) {
  const bw = m.bw, s = new Sprite((bw + 14) * 2 + 2, 8);
  const X = (lx) => (lx + 7) * 2 + 1, Y = (ly) => (ly + 1) * 2 + 1;
  const sx = ph ? 1 : -1;
  s.part((p) => {
    const seg = (lx, ly, lw) => { p.rect(X(lx), Y(ly), lw * 2, 1, ramp[3]); p.rect(X(lx), Y(ly) + 1, lw * 2, 1, ramp[2]); };
    seg(-5 + sx, 0, 4); seg(bw + 1 + sx, 0, 4);
    p.rect(X(-6 + sx), Y(-1) + 1, 2, 2, ramp[3]).rect(X(bw + 5 + sx), Y(-1) + 1, 2, 2, ramp[2]);   // Enden biegen nach hinten
    if (ph) { p.rect(X(-1 + sx), Y(1), (bw + 2) * 2, 1, ramp[2]); p.rect(X(-1 + sx), Y(1) + 1, (bw + 2) * 2, 1, ramp[1]); }
  }, ramp[0]);
  return s;
}

/** Springseil in der Hand: n = 0 über dem Kopf, 1 unter den Füßen. Ursprung = Fußpunkt. */
function seilOver(m, ph) {
  const { bw, bh, lh, hh } = m;
  const bxL = -Math.floor(bw / 2);
  const minX = bxL - 3, maxX = bxL + bw + 2;              // logisch, inklusive
  const top0 = -lh - bh - hh - 2;                          // Oberkante der Schlaufe über dem Kopf (bob 0)
  const W = (maxX - minX + 1) * 2 + 2, H = (2 - top0) * 2 + 2;
  const s = new Sprite(W, H);
  const X = (lx) => (lx - minX) * 2 + 1, Y = (ly) => (ly - top0) * 2 + 1;
  const bob = ph ? -2 : 0;
  const lx = bxL - 2, rx = bxL + bw + 1, hy = -lh - 1 + bob;
  const L = R.lilac, RD = R.red;
  const strich = (p, x0, y0, w, h) => p.rect(X(x0), Y(y0), w * 2, h * 2, L[2]);
  s.part((p) => {
    if (ph) {                                              // Seil unter den Füßen (Bogen auf dem Boden)
      strich(p, lx, hy + 1, 1, -hy);
      strich(p, rx, hy + 1, 1, -hy);
      strich(p, lx + 1, 1, rx - lx - 1, 1);
      p.set(X(lx) + 1, Y(1), L[2]); p.set(X(rx), Y(1), L[2]);
      p.rect(X(lx) + 2, Y(1) + 1, (rx - lx - 1) * 2 - 2, 1, L[1]);
    } else {                                               // Seil über dem Kopf
      const top = -lh - bh - hh - 2;
      strich(p, lx - 1, top + 1, 1, hy - top - 1);
      strich(p, rx + 1, top + 1, 1, hy - top - 1);
      strich(p, lx, top, rx - lx + 1, 1);
      p.set(X(lx - 1) + 1, Y(top) + 1, L[2]); p.set(X(rx + 1), Y(top) + 1, L[2]);
      p.rect(X(lx), Y(top), (rx - lx + 1) * 2, 1, L[3]);
    }
  }, L[0]);
  for (const gx of [lx, rx - 1]) {                         // Griffe in den Händen
    s.part((p) => { p.rect(X(gx), Y(hy), 4, 2, RD[2]); p.rect(X(gx), Y(hy), 4, 1, RD[3]); p.set(X(gx), Y(hy), RD[4]); }, RD[0]);
  }
  return { s, pivot: { x: X(0) - 1 + 1, y: Y(0) - 1 + 1 } };
}

// ------------------------------------------------------------------ Turnen: Ganzkörper in Schlüsselfarben

// KEY kommt aus tools/pixel/lib.mjs (früher eigene makeRamp-Rampen: deren Schatten und Lichter färbte der Kern nicht um).
const WANGE = KEY.cheek[0];

/**
 * Logischer Zeichner für die Turn-Bilder: sammelt Rechtecke je Teil (wie R() im Pack-Code, Ursprung = Fußpunkt),
 * malt sie 2× auf eine große Fläche, gibt jedem Teil Volumen und Umriss und schneidet zu.
 */
class Turner {
  constructor() { this.parts = []; }
  teil(art) { const t = { art, ops: [] }; this.parts.push(t); return t; }
  render() {
    const O = 64, big = new Sprite(128, 128);
    const ramps = { bein: KEY.cloth2, rumpf: KEY.cloth1, arm: KEY.cloth1, kopf: KEY.skin };
    for (const t of this.parts) {
      big.part((p) => {
        for (const op of t.ops) if (op.k === 'r') p.rect(O + op.x * 2, O + op.y * 2, op.w * 2, op.h * 2, op.c);
        const ramp = ramps[t.art];
        if (ramp) p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });   // erst Volumen, dann Gesicht darauf
        if (t.art === 'kopf') p.shadeShape(KEY.hair[2], KEY.hair, { depth: 1, highlight: 1 });
        for (const op of t.ops) if (op.k === 'f') op.fn(p, (lx) => O + lx * 2, (ly) => O + ly * 2);
      }, 'ink');
    }
    const b = big.bounds();
    return { sprite: big.crop(b.x0, b.y0, b.w, b.h), pivot: { x: O - b.x0, y: O - b.y0 } };
  }
}
const r = (t, x, y, w, h, c) => { t.ops.push({ k: 'r', x, y, w, h, c }); };
const f = (t, fn) => { t.ops.push({ k: 'f', fn }); };
const SHIRT = KEY.cloth1[2], PANTS = KEY.cloth2[2], SKIN = KEY.skin[2], HAIR = KEY.hair[2], INK = 'ink';

function rumpf(T, x, y, w, h) { r(T.teil('rumpf'), x, y, w, h, SHIRT); }
function arm(T, ax, top, bh, up, side) {
  const t = T.teil('arm');
  if (up) { const ox = ax + side * 2; r(t, ax, top, 2, 2, SHIRT); r(t, ox, top - 4, 2, 5, SHIRT); r(t, ox, top - 6, 2, 2, SKIN); }
  else { r(t, ax, top + 1, 2, bh - 2, SHIRT); r(t, ax, top + bh - 1, 2, 2, SKIN); }
}
function beine(T, list) {        // list: [x, y, w, h] Beine, dann Füße [x, y, w, h, 'fuss']
  const t = T.teil('bein');
  for (const [x, y, w, h, fuss] of list) r(t, x, y, w, h, fuss ? INK : PANTS);
}
/** Kopf steht Kopf: Haare unten, Augen mit Glanz, Lächeln oben (auf dem Kopf stehend = fröhlich). */
function kopfUnten(T, x, y, m) {
  const { hw, hh } = m, hx = x - Math.floor(hw / 2), t = T.teil('kopf');
  r(t, hx, y, hw, hh, SKIN);
  r(t, hx, y + hh - 2, hw, 2, HAIR); r(t, hx - 1, y + hh - 4, 1, 3, HAIR); r(t, hx + hw, y + hh - 4, 1, 3, HAIR);
  const ey = y + Math.floor(hh / 2) - 1;
  f(t, (p, X, Y) => {
    p.rect(X(hx + 2), Y(ey), 2, 3, KEY.eye).set(X(hx + 2) + 1, Y(ey) + 2, 'eyeHi');            // Glanz „oben“ = unten
    p.rect(X(hx + hw - 3) - 1, Y(ey), 2, 3, KEY.eye).set(X(hx + hw - 3), Y(ey) + 2, 'eyeHi');
    const mx = X(hx + Math.floor(hw / 2) - 1) + 1, my = Y(ey - 3);                            // Lächeln (umgedreht)
    p.rect(mx, my + 2, 1, 1, KEY.mouth).rect(mx + 1, my + 1, 2, 1, KEY.mouth).rect(mx + 3, my + 2, 1, 1, KEY.mouth);
    p.rect(X(hx), Y(ey - 1) - 1, 2, 2, WANGE).rect(X(hx + hw) - 2, Y(ey - 1) - 1, 2, 2, WANGE);
  });
}

function stehend(m, armL, armR, kurz) {
  const T = new Turner(), { bw, bh } = m, lh = Math.max(1, m.lh - kurz);
  const legTop = -lh, bodyTop = legTop - bh, bx = -Math.floor(bw / 2);
  beine(T, [[bx + 1, legTop, 2, lh], [bx + bw - 3, legTop, 2, lh], [bx, -1, 3, 1, 1], [bx + bw - 3, -1, 3, 1, 1]]);
  rumpf(T, bx, bodyTop, bw, bh);
  arm(T, bx - 2, bodyTop, bh, armL, -1); arm(T, bx + bw, bodyTop, bh, armR, 1);
  return T.render();
}
function kugel(m, unten) {
  const T = new Turner(), bw = m.bw + 2, bh = Math.max(4, m.bh - 1), hh = m.hh, bx = -Math.floor(bw / 2);
  if (unten) {
    beine(T, [[bx + 1, -hh - 4 - bh, 3, 2], [bx + bw - 4, -hh - 4 - bh, 3, 2]]);
    rumpf(T, bx, -hh - 2 - bh, bw, bh);
    kopfUnten(T, 0, -hh - 1, m);
  } else {
    rumpf(T, bx, -bh - 1, bw, bh);
    beine(T, [[bx - 2, -bh, 3, 3], [bx + bw - 1, -bh, 3, 3]]);
  }
  return T.render();
}
function kopfueber(m, spreiz, wackel) {
  const T = new Turner(), { bw, bh, lh, hh, hw } = m, bx = -Math.floor(bw / 2);
  const headTop = -hh - 1, bodyTop = headTop - bh, legTop = bodyTop - lh;
  const al = -Math.floor(hw / 2) - 3, ar = al + hw + 4, aTop = bodyTop + bh - 1;
  beine(T, [[bx + 1 - spreiz, legTop + wackel, 2, lh - wackel], [bx + bw - 3 + spreiz, legTop, 2, lh],
    [bx - spreiz, legTop + wackel, 3, 1, 1], [bx + bw - 3 + spreiz, legTop, 3, 1, 1]]);
  rumpf(T, bx, bodyTop, bw, bh);
  const t = T.teil('arm');
  r(t, al, aTop, ar - al + 2, 1, SHIRT); r(t, al, aTop, 2, -aTop - 1, SHIRT); r(t, ar, aTop, 2, -aTop - 1, SHIRT);
  r(t, al, -2, 2, 2, SKIN); r(t, ar, -2, 2, 2, SKIN);
  kopfUnten(T, 0, headTop, m);
  return T.render();
}
function seitlich(m) {           // s = +1: Kopf rechts am Boden, Körper waagerecht nach links, Beine weiter links
  const T = new Turner(), { bw, bh, lh, hw, hh } = m;
  const cy = -hh - 2, bl = bh + 2, bx = -bl;
  const lx = bx - lh;
  beine(T, [[lx, cy - 3, lh, 2], [lx, cy + 2, lh, 2], [lx - 1, cy - 3, 1, 2, 1], [lx - 1, cy + 2, 1, 2, 1]]);
  rumpf(T, bx, cy - Math.floor(bw / 2), bl, bw);
  const ax = -3, aTop = cy + Math.ceil(bw / 2) + 1, ta = T.teil('arm');
  r(ta, ax, aTop, 2, -aTop - 1, SHIRT); r(ta, ax, -2, 2, 2, SKIN);
  const hx = 1, hy = -hh - 1, t = T.teil('kopf');
  r(t, hx, hy, hw, hh, SKIN); r(t, hx + hw - 2, hy, 2, hh, HAIR);
  f(t, (p, X, Y) => {           // Gesicht liegt auf der Seite: Augen übereinander, Mund zum Kinn (links)
    const ex = X(hx + Math.floor(hw / 2)) - 1;
    p.rect(ex, Y(hy + 2), 3, 2, KEY.eye).set(ex + 2, Y(hy + 2), 'eyeHi');
    p.rect(ex, Y(hy + hh - 3), 3, 2, KEY.eye).set(ex + 2, Y(hy + hh - 3), 'eyeHi');
    const my = Y(hy + Math.floor(hh / 2)) - 2, mx = X(hx + 1) + 1;
    p.rect(mx + 1, my, 1, 1, KEY.mouth).rect(mx, my + 1, 1, 2, KEY.mouth).rect(mx + 1, my + 3, 1, 1, KEY.mouth);
    p.rect(X(hx + 2) + 1, Y(hy) + 1, 2, 2, WANGE);
  });
  return T.render();
}

// ------------------------------------------------------------------ Blätter bauen

const sport = new SheetBuilder('sport');
const vorschau = [];
// sheet.mjs (hd/basis) lässt im Namen keinen Doppelpunkt zu, plan/04 §2.3 verlangt aber '<typeId>' samt Präfix
// ('sport:ball'). Darum hier dieselben Prüfungen wie SheetBuilder.add mit erlaubtem ':' und direktes Einreihen.
const NAME_OK = /^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/;
function add(sh, name, spr, { tag = null, pivot = null, duration = 100, logical = null } = {}) {
  if (!NAME_OK.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
  if (sh.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
  if (logical && (spr.w !== 2 * logical[0] || spr.h !== 2 * logical[1])) throw new Error(`Frame "${name}": ${spr.w}×${spr.h} statt 2× ${logical}`);
  if (tag) {
    const last = sh.items[sh.items.length - 1];
    if (sh.items.some((i) => i.tag === tag) && (!last || last.tag !== tag)) throw new Error(`Tag "${tag}" nicht zusammenhängend`);
  }
  for (const px of spr.px) if (px !== null && px.length !== 7) throw new Error(`Frame "${name}": Halbtransparenz ${px}`);
  sh.items.push({ name, sprite: spr, tag, pivot, duration });
  vorschau.push({ name, spr });
}

add(sport, 'sport:trampolin', trampolin(0), { logical: [34, 30] });
add(sport, 'sport:trampolin.leicht', trampolin(1), { logical: [34, 30] });
add(sport, 'sport:trampolin.tief', trampolin(2), { logical: [34, 30] });
add(sport, 'sport:trampolin.teddy', teddy(), { pivot: { x: 1, y: 13 } });
for (const [k, ramp] of MATTE_PUNKT) add(sport, `sport:turnmatte.${k}`, turnmatte(ramp), { pivot: { x: 0, y: 10 } });
const WACKEL = [0, 4, 0, -4];                     // HD-px (= sw ±2 logisch), Periode 2π/14 s ≈ 0,45 s
REIFEN.forEach(([name], i) => {
  add(sport, `sport:reifen.${name}`, reifen(i), { logical: [14, 22] });
  add(sport, `sport:reifen.${name}.benutzt`, reifen(i, { benutzt: true }), { logical: [14, 22] });
  WACKEL.forEach((sw, n) => add(sport, `sport:reifen.${name}.wackel.${n}`, reifen(i, { sw }),
    { logical: [14, 22], tag: `sport:reifen.${name}.wackel`, duration: 110 }));
});
add(sport, 'sport:springseil', springseil(), { logical: [12, 14] });
add(sport, 'sport:springseil.benutzt', springseil({ benutzt: true }), { logical: [12, 14] });
WACKEL.forEach((sw, n) => add(sport, `sport:springseil.wackel.${n}`, springseil({ sw, breit: true }),
  { tag: 'sport:springseil.wackel', duration: 130, pivot: { x: 4, y: 28 } }));
add(sport, 'sport:kletterwand', kletterwand(-1), { logical: [24, 40] });
for (let g = 0; g < 8; g++) add(sport, `sport:kletterwand.griff${g}`, kletterwand(g), { logical: [24, 40] });
for (const [name, ramp] of BALL) add(sport, `sport:ball.${name}`, ball(20, ramp), { logical: [10, 10] });
add(sport, 'sport:ball.schatten', ballSchatten(), { pivot: { x: -4, y: 2 } });   // Bild als Typ-Bild: links 2 px eingerückt
for (const [name, ramp] of BALL) add(sport, `sport:ball.flug.${name}`, ball(12, ramp), { pivot: { x: 6, y: 6 } });
add(sport, 'sport:yogamatte', yogamatte(false), { pivot: { x: 0, y: 10 } });
add(sport, 'sport:yogamatte.gerollt', yogamatte(true), { pivot: { x: 0, y: 10 } });
add(sport, 'item.sport:ball', ball(10, R.red, { band: false }), { pivot: { x: 2, y: 8 } });
add(sport, 'icon.sport:ball', iconBall());
add(sport, 'p.sport:federstrich', federstrich(), { pivot: { x: 0, y: 2 } });
add(sport, 'p.sport:puste', puste(), { pivot: { x: 0, y: 2 } });
add(sport, 'p.sport:kreide', kreide(), { pivot: { x: 1, y: 1 } });
for (const b of ['b7x5', 'b8x7', 'b8x8']) {
  const m = KLASSEN[b];
  for (const [name, ramp] of REIFEN) {
    for (let n = 0; n < 2; n++) {
      add(sport, `pose.sport:hullern.over.${b}.${name}.${n}`, hullernOver(m, ramp, n),
        { tag: `pose.sport:hullern.over.${b}.${name}`, duration: 167, pivot: { x: 15, y: 3 } });
    }
  }
  for (let n = 0; n < 2; n++) {
    const { s, pivot } = seilOver(m, n);
    add(sport, `pose.sport:seilspringen.over.${b}.${n}`, s, { tag: `pose.sport:seilspringen.over.${b}`, duration: 250, pivot });
  }
}
const a = sport.write(OUT);

const figur = new SheetBuilder('sport-figur');
for (const b of ['b6x4', 'b7x5', 'b8x7', 'b8x8']) {
  const m = KLASSEN[b], P = `pose.sport:turnen.${b}`;
  const bilder = [
    ['hocke', stehend(m, 0, 0, 2)], ['hocke.arme', stehend(m, 1, 1, 2)], ['arme', stehend(m, 1, 1, 0)],
    ['kugel', kugel(m, false)], ['kugel.unten', kugel(m, true)],
  ];
  for (const [bild, { sprite, pivot }] of bilder) add(figur, `${P}.${bild}`, sprite, { pivot });
  for (let n = 0; n < 2; n++) {
    const { sprite, pivot } = kopfueber(m, 0, n);
    add(figur, `${P}.handstand.${n}`, sprite, { pivot, tag: `${P}.handstand`, duration: 333 });
  }
  for (const [bild, { sprite, pivot }] of [['graetsche', kopfueber(m, 2, 0)], ['rad', seitlich(m)]]) add(figur, `${P}.${bild}`, sprite, { pivot });
}
const b2 = figur.write(OUT);

if (VORSCHAU) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const gruppen = { dinge: (n) => !n.startsWith('pose.'), posen: (n) => n.startsWith('pose.sport:h') || n.startsWith('pose.sport:s'), turnen: (n) => n.startsWith('pose.sport:turnen') };
  for (const [g, fn] of Object.entries(gruppen)) {
    const items = vorschau.filter((v) => fn(v.name)).map((v) => v.spr);
    console.log('Vorschau:', contactSheet(join(dir, `sport-${g}.png`), items, { scale: 4, cols: g === 'dinge' ? 8 : 8, night: true }));
  }
}
console.log(a.size, b2.size);
