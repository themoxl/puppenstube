// Figurenblatt des Packs „verkleiden“ (13-verkleiden.js): Kostüm-Schichten (charLayers), Frisuren (looks.hairStyle),
// Schminke, Schleife, Föhn-Wuschel, Papagei. Alles nach rechts schauend (c.dir > 0), die Laufzeit spiegelt.
// Start: node src/packs/13-verkleiden/art-src/figur.mjs [--vorschau]   → ../art/figur.png + .json
//   --vorschau legt zusätzlich %TEMP%/puppenstube-pixel/figur-probe.png an: alle Teile auf einer Probefigur.
//
// Klassen (plan/04 §6.1): Rumpf b6x3 (lh 2) b6x4 (3) b7x5 (4) b8x7 (5) b8x8 (6; senior lh 5 nimmt dieselben Frames),
// Kopf k8 (8×7) k9 (9×8) k10 (10×9).
// Anker (Pivot-Slice):  Rumpf-Ebenen (hinten/beine/rumpf)  → Pixel, das auf (F.bx, F.bodyTop) fällt = (12, 8)
//                       Kopf-Ebenen (kopf)                 → Pixel, das auf (hx = F.x − (hw>>1), F.headTop) fällt = (10, 18)
//                       Schminke, Frisuren (Kern zeichnet) → Kopfmitte oben (hx + hw/2, F.headTop) = (10 + hw, 18)
//                       Papagei                            → Pixel auf (F.bx, F.bodyTop) = (10, 10)
//
// Frame-Name → Herkunft in 13-verkleiden.js
//   fig.hinten.<b>.verkleiden:<k>          CHAR_LAYERS 'hinten' (z unter) → zeichneHinten: krone held (Umhang), raumanzug
//                                          (Rucksack), katze hase baer dino (Schwanz hinten)
//   fig.hinten.<b>.verkleiden:held.lauf    dasselbe beim Gehen (F.pose 'walk', fl = floor(t*8)%2 = 1: Umhang flattert)
//   fig.hinten.<b>.verkleiden:fee.0–1      Flügel, fl = floor(t*4)%2 (Tag fig.hinten.<b>.verkleiden:fee)
//   fig.beine.<b>.verkleiden:<k>[.sitz]    'beine' (z beine) → zeichneBeine: katze hase baer dino raumanzug (Beinfarbe,
//                                          stehend lh−1 Reihen, .sitz F.sitting 2 Reihen); flosse (Fischschwanz, ein Bild)
//   fig.rumpf.<b>.verkleiden:<k>           'anzug' (z koerper) → zeichneAnzug: alle 11 Kostüme
//   fig.kopf.<k>.verkleiden:<k>            'kopf' (z ueber) → zeichneKopf: krone fee ritter raumanzug pirat flosse,
//                                          Hauben katze hase baer dino (Hand-Dinge: verkleiden.png item.*)
//   fig.schulter.verkleiden:papagei        zeichneKopf 'pirat': Papagei auf der hinteren Schulter (bx−3, bodyTop−3)
//   fig.kopf.<k>.verkleiden:foehn          zeichneWuschel (Föhn-Wuschel, d.w) in Haarfarbe → Schlüsselrampe Haar
//   fig.kopf.<k>.verkleiden:schleife-<f>   zeichneSchleife (d.b = 0–5: rot rosa blau gelb lila gruen)
//   fig.schminke.<k>.verkleiden:<motiv>    'schminke' (z ueber) → zeichneSchminke: schnurrhaare tiger schmetterling
//                                          sternchen herz blume
//   fig.haar.<k>.verkleiden:<stil>.vorn    FRISUREN (looks.hairStyle): wuschel locken dutt zoepfe bob igel pferdeschwanz
//                                          prinzessin, Haarfarbe → Schlüsselrampe Haar (RAMPS.hairBrown, Mitte #8a4b2a)
// Posen des Packs (anprobieren frisieren schminken drehen rolle malen) haben kein draw/overlay → keine Pose-Frames.
// Wann nichts gezeichnet wird (ohne(F): Posen mit draw oder sleep) bleibt Laufzeit-Logik.
import { Sprite, RAMPS, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { P, R, add, SCHLEIFEN, KEY_HAIR } from './_gemeinsam.mjs';

const BODIES = { b6x3: [6, 3, 2], b6x4: [6, 4, 3], b7x5: [7, 5, 4], b8x7: [8, 7, 5], b8x8: [8, 8, 6] };
const HEADS = { k8: [8, 7], k9: [9, 8], k10: [10, 9] };
const BP = { x: 12, y: 8 }, HP = { x: 10, y: 18 };
const H = KEY_HAIR;
const FELL = { katze: [R.katze, R.katzeBauch], hase: [R.hase, R.haseBauch], baer: [R.baer, R.baerBauch], dino: [R.dino, R.dinoBauch] };
const BEIN = { katze: R.katze, hase: R.hase, baer: R.baer, dino: R.dino, raumanzug: R.anzug };

// Leinwand für Rumpf-Ebenen: logisch x ∈ [−6, bw+6), y ∈ [−4, bh+lh+1)
function bodyCanvas(bw, bh, lh) {
  const s = new Sprite(2 * (bw + 12), 2 * (bh + lh + 5));
  return { s, X: (x) => BP.x + 2 * x, Y: (y) => BP.y + 2 * y };
}
// Leinwand für Kopf-Ebenen: logisch x ∈ [−5, hw+5), y ∈ [−9, hh+8)
function headCanvas(hw, hh) {
  const s = new Sprite(2 * (hw + 10), 2 * (hh + 17));
  return { s, X: (x) => HP.x + 2 * x, Y: (y) => HP.y + 2 * y };
}

// ------------------------------------------------------------------ hinten (z unter)
function umhang(bw, bh, lh, ramp, len, lauf, saum) {
  const { s, X, Y } = bodyCanvas(bw, bh, lh);
  const yb = Y(len) - 1;
  s.part((p) => {
    const l = lauf ? 2 : 0;
    p.poly([[X(-2), Y(0)], [X(bw + 2) - 1, Y(0)], [X(bw + 4) - 1 - l, yb], [X(-4) - l * 2, yb - l]], ramp[2]);
    p.shadeShape(ramp[2], ramp, { depth: 2, highlight: 1 });
    const fx = [X(-1), X(bw + 1) - 2];
    for (const f of fx) p.rect(f, Y(2), 1, yb - Y(2) - 2, ramp[1]);
    p.rect(X(-3) - l * 2, yb - 1, X(bw + 3) - X(-3) + l, 2, ramp[1]);   // Saum (UMHANG_D)
    if (saum) p.rect(X(-3), yb - 2, X(bw + 3) - X(-3), 1, saum);
  }, ramp);
  return s;
}
function fluegel(bw, bh, lh, fl) {
  const { s, X, Y } = bodyCanvas(bw, bh, lh);
  const dy = fl ? 2 : 0;
  for (const [cx, sgn] of [[X(-3), -1], [X(bw + 3) - 1, 1]]) {
    s.part((p) => {
      p.ellipse(cx, Y(-0.5) + dy, 3.6, 4.6, R.fluegel[3]);
      p.shadeEllipse(cx, Y(-0.5) + dy, 3.6, 4.6, R.fluegel, { min: 2 });
      p.set(cx - 1, Y(-2) + dy, '#ffffff');
    }, R.fluegel[1]);
    s.part((p) => {
      p.ellipse(cx + sgn * -0.5, Y(3.5) + dy, 2.6, 2.6, R.fluegel2[3]);
      p.shadeEllipse(cx + sgn * -0.5, Y(3.5) + dy, 2.6, 2.6, R.fluegel2, { min: 2 });
    }, R.fluegel2[1]);
  }
  return s;
}
function rucksack(bw, bh, lh) {
  const { s, X, Y } = bodyCanvas(bw, bh, lh);
  s.part((p) => { p.rect(X(-1), Y(1), X(bw + 1) - X(-1), 2 * (bh - 1), R.anzug[1]); p.rect(X(-1), Y(1), X(bw + 1) - X(-1), 1, R.anzug[2]); }, R.anzug);
  return s;
}
function schwanz(bw, bh, lh, k) {
  const { s, X, Y } = bodyCanvas(bw, bh, lh);
  const yb = Y(bh);
  if (k === 'katze') {
    const C = R.katze;
    s.part((p) => {
      p.thickLine(X(0), yb - 1, X(-2.5), yb - 1, 0.9, C[2]);
      p.thickLine(X(-2.5), yb - 1, X(-2.5), Y(bh - 4), 0.9, C[2]);
      p.set(X(-2.5) - 1, Y(bh - 4), C[3]).rect(X(-2.5) - 1, Y(bh - 2.5), 3, 1, C[1]).rect(X(-1), yb - 2, 1, 3, C[1]);
      p.set(X(-2.5) - 1, yb - 2, C[3]);
    }, C);
  } else if (k === 'hase') {
    s.part((p) => { p.circle(X(-1) - 0.5, Y(bh - 1), 2.2, R.hase[3]); p.set(X(-1) - 2, Y(bh - 1) - 1, '#ffffff').set(X(-1), Y(bh - 1) + 1, R.hase[1]); }, R.hase);
  } else if (k === 'baer') {
    s.part((p) => { p.circle(X(-0.5) - 0.5, Y(bh - 1.5), 1.6, R.baer[2]); p.set(X(-0.5) - 1, Y(bh - 1.5) - 1, R.baer[3]); }, R.baer);
  } else {   // dino
    s.part((p) => {
      for (const [sx, sy] of [[X(-2), yb - 6], [X(-4), yb - 3]]) p.poly([[sx - 2, sy + 3], [sx, sy - 1], [sx + 2, sy + 3]], R.zacken[2]);
    }, R.zacken);
    s.part((p) => {
      p.poly([[X(0), Y(bh - 2.5)], [X(0), yb + 1], [X(-5), Y(bh + 1)]], R.dino[2]);
      p.shadeShape(R.dino[2], R.dino, { depth: 1, highlight: 1 });
    }, R.dino);
  }
  return s;
}

// ------------------------------------------------------------------ beine (z beine)
function beine(bw, bh, lh, k, sitz) {
  const { s, X, Y } = bodyCanvas(bw, bh, lh);
  if (k === 'flosse') {
    const F = R.flosse;
    s.part((p) => {
      for (const fx of [X(-2), X(bw - 2)]) p.poly([[fx + 4, Y(bh + lh - 1.5)], [fx, Y(bh + lh) - 1], [fx + 8, Y(bh + lh) - 1]], F[3]);
    }, F);
    s.part((p) => {
      p.poly([[X(0), Y(bh)], [X(bw), Y(bh)], [X(bw) - 2, Y(bh + lh - 1)], [X(0) + 2, Y(bh + lh - 1)]], F[2]);
      p.shadeShape(F[2], F, { depth: 1, highlight: 1 });
      for (let y = Y(bh) + 2; y < Y(bh + lh - 1) - 1; y += 3) for (let x = X(0) + 2 + (y % 2); x < X(bw) - 3; x += 3) p.set(x, y, F[3]);
      p.set(X(2), Y(bh + 1), F[4]);
    }, F);
    return s;
  }
  const C = BEIN[k], hh = sitz ? 2 : lh - 1;
  for (const lx of [1, bw - 3]) {
    s.rect(X(lx), Y(bh), 4, 2 * hh, C[2]);
    s.rect(X(lx), Y(bh), 1, 2 * hh, C[3]).rect(X(lx) + 3, Y(bh), 1, 2 * hh, C[1]);
  }
  return s;
}

// ------------------------------------------------------------------ rumpf (z koerper)
function rumpf(bw, bh, lh, k) {
  const { s, X, Y } = bodyCanvas(bw, bh, lh);
  const x0 = X(0), y0 = Y(0), W = 2 * bw, Hh = 2 * bh, cx = X(bw >> 1);
  const flaeche = (C) => {
    s.rect(x0, y0, W, Hh, C[2]);
    s.rect(x0, y0, W, 1, C[3]).rect(x0, y0, 1, Hh, C[3]).set(x0, y0, C[4]);
    s.rect(x0 + W - 1, y0 + 1, 1, Hh - 1, C[1]).rect(x0 + 1, y0 + Hh - 1, W - 1, 1, C[1]);
  };
  if (FELL[k]) {
    const [C, B] = FELL[k];
    flaeche(C);
    if (bh > 3) {
      s.rrect(X(2), Y(1), 2 * (bw - 4), 2 * (bh - 2), B[2], 1);
      s.rect(X(2) + 1, Y(1), 2 * (bw - 4) - 2, 1, B[3]);
      if (k === 'dino') for (let y = Y(1) + 3; y < Y(bh - 1) - 1; y += 3) s.rect(X(2) + 1, y, 2 * (bw - 4) - 2, 1, B[1]);
    }
    if (k === 'katze') for (let y = y0 + 3; y < y0 + Hh - 2; y += 4) { s.rect(x0 + 1, y, 2, 1, C[1]); s.rect(x0 + W - 3, y, 2, 1, C[1]); }
    return s;
  }
  switch (k) {
    case 'ritter': {
      const C = R.stahl;
      flaeche(C);
      s.rect(x0 + 2, y0 + 2, W - 4, 1, C[3]);                    // STAHL_L
      if (bh > 4) s.rect(x0 + 1, y0 + (Hh >> 1) - 2, W - 2, 1, C[1]);
      s.set(x0 + 2, y0 + 4, C[4]).set(x0 + W - 3, y0 + 4, C[4]);
      if (bh > 3) { s.rect(x0, Y(bh - 2), W, 2, 'walnut2').rect(x0, Y(bh - 2), W, 1, 'walnut3'); s.rect(cx - 1, Y(bh - 2), 2, 2, 'gold2'); }
      break;
    }
    case 'raumanzug': {
      flaeche(R.anzug);
      if (bh > 3) s.rect(x0, Y(bh - 3), W, 2, 'blue2').rect(x0, Y(bh - 3), W, 1, 'blue3');
      s.rect(X(1), Y(1), 2, 2, 'red2').set(X(1), Y(1), 'red4');
      s.rect(X(bw - 2), Y(1), 2, 2, 'yellow2').set(X(bw - 2), Y(1), 'yellow4');
      break;
    }
    case 'pirat':
      for (let i = 1; i < bh - 1; i += 2) s.rect(x0, Y(i), W, 2, 'cream3');
      s.rect(x0, Y(bh - 1), W, 2, 'red2').rect(x0, Y(bh - 1), W, 1, 'red3').rect(cx + 2, Y(bh - 1), 2, 2, 'red1');
      break;
    case 'fee':
      s.part((p) => {
        const yt = Y(bh - 2), yb = Y(bh) - 1;
        p.rect(X(-2), yt + 1, 2 * (bw + 4), yb - yt, 'pink3');
        for (let x = X(-2); x < X(bw + 2); x += 3) p.set(x + 1, yb + 1, 'pink3');
        p.rect(X(-2), yt + 1, 2 * (bw + 4), 1, 'pink4');
        p.set(X(0), yb - 1, '#ffffff').set(X(bw - 1), yt + 2, '#ffffff').set(X(3), yt + 3, '#ffffff');
      }, RAMPS.pink[1]);
      break;
    case 'held': {
      flaeche(R.held);
      // Abzeichen: gelber Stern (wie das Plus aus R(cx−1, 2, 3, 1), P(cx, 1), P(cx, 3))
      const ey = Y(2) + 1, sx = cx;
      s.rect(sx - 3, ey - 1, 7, 2, 'yellow2').rect(sx - 1, ey - 3, 3, 7, 'yellow2').set(sx - 2, ey + 2, 'yellow2').set(sx + 2, ey + 2, 'yellow2');
      s.set(sx - 1, ey - 2, 'yellow4').set(sx, ey - 3, 'yellow3').rect(sx - 1, ey + 3, 3, 1, 'yellow1');
      break;
    }
    case 'krone':
      s.rect(x0, y0, W, 2, 'cream3').rect(x0, y0 + 1, W, 1, 'cream2');
      for (let x = x0 + 2; x < x0 + W - 1; x += 4) s.set(x, y0 + 1, 'walnut1');
      s.rect(X(bw >> 1), Y(2), 2, 2, 'gold2').set(X(bw >> 1), Y(2), 'gold4');
      break;
    case 'flosse': {
      const F = R.flosse;
      flaeche(F);
      for (let y = y0 + 2; y < y0 + Hh - 1; y += 3) for (let x = x0 + 1 + ((y >> 1) % 2) * 2; x < x0 + W - 1; x += 4) s.set(x, y, F[3]).set(x + 1, y + 1, F[1]);
      s.set(X(1), Y(1), F[4]).set(X(bw - 2), Y(2), F[4]);
      break;
    }
    default:
  }
  return s;
}

// ------------------------------------------------------------------ kopf (z ueber)
function kopf(hw, hh, k) {
  const { s, X, Y } = headCanvas(hw, hh);
  const cx = hw >> 1;
  if (FELL[k]) {
    const [C, B] = FELL[k];
    // Ohren / Zacken hinter der Haube
    if (k === 'katze') s.part((p) => {
      for (const ex of [X(0) - 1, X(hw - 2) - 1]) { p.poly([[ex, Y(-1)], [ex + 2, Y(-4) - 1], [ex + 5, Y(-1)]], C[2]); p.set(ex + 2, Y(-3), 'pink2').rect(ex + 2, Y(-2), 2, 1, 'pink2'); }
    }, C);
    if (k === 'hase') s.part((p) => {
      for (const ex of [X(1), X(hw - 3)]) { p.rrect(ex, Y(-8), 4, 14, C[2], 2); p.rect(ex + 1, Y(-7), 2, 9, 'pink3').rect(ex + 2, Y(-6), 1, 6, 'pink2'); p.set(ex, Y(-8) + 1, C[3]); }
    }, C);
    if (k === 'baer') s.part((p) => {
      for (const ex of [X(0) + 0.5, X(hw - 1) + 0.5]) { p.circle(ex, Y(-3), 2.6, C[2]); p.circle(ex, Y(-3) + 0.5, 1.2, B[3]); }
    }, C);
    if (k === 'dino') s.part((p) => {
      for (const [zx, zh] of [[X(2), 4], [X(cx), 6], [X(hw - 3), 4]]) p.poly([[zx - 2, Y(-2)], [zx + 1, Y(-2) - zh], [zx + 3, Y(-2)]], R.zacken[2]);
    }, R.zacken);
    // Haube: oben über den Kopf, an den Seiten herab
    s.part((p) => {
      p.rrect(X(-1), Y(-2), 2 * (hw + 2), 5, C[2], 2);
      p.rect(X(-1), Y(-1), 2, 2 * (hh - 1), C[2]).rect(X(hw), Y(-1), 2, 2 * (hh - 1), C[2]);
      p.shadeShape(C[2], C, { depth: 1, highlight: 1 });
      p.rect(X(0), Y(-2) + 1, 2 * hw - 2, 1, C[3]);
    }, C);
    if (k === 'dino') for (const ex of [X(1), X(hw - 2)]) s.rect(ex, Y(-2) + 1, 2, 2, '#ffffff').set(ex + 1, Y(-2) + 2, 'eye');
    return s;
  }
  switch (k) {
    case 'krone':
      s.part((p) => {
        p.poly([[X(1), Y(-1)], [X(1), Y(-4)], [X(3), Y(-2.5)], [X(cx) + 1, Y(-5)], [X(hw - 3), Y(-2.5)], [X(hw - 1), Y(-4)], [X(hw - 1), Y(-1)]], G2());
        p.shadeShape(G2(), R.gold, { depth: 1, highlight: 1 });
        p.rect(X(1) + 1, Y(-2), 2 * (hw - 2) - 2, 1, R.gold[3]);
        p.rect(X(cx), Y(-2), 2, 2, 'red2').set(X(cx), Y(-2), 'red4');
        p.set(X(1), Y(-4) - 1, R.gold[4]).set(X(hw - 1) - 1, Y(-4) - 1, R.gold[4]).set(X(cx) + 1, Y(-5) - 1, R.gold[4]);
      }, R.gold);
      break;
    case 'fee':
      s.part((p) => {
        p.rect(X(cx - 1), Y(-2) + 1, 6, 1, 'cream3').rect(X(cx) - 1, Y(-2), 4, 1, 'cream3');
        p.rect(X(cx), Y(-3), 2, 2, 'pink2').set(X(cx), Y(-3), 'pink4');
      }, RAMPS.cream[0]);
      break;
    case 'ritter': {
      const C = R.stahl;
      s.part((p) => { p.poly([[X(cx) - 1, Y(-2)], [X(cx) - 2, Y(-5)], [X(cx) + 3, Y(-6)], [X(cx) + 2, Y(-4)], [X(cx) + 2, Y(-2)]], 'red2'); p.set(X(cx), Y(-5), 'red3'); }, RAMPS.red);
      s.part((p) => {
        p.rrect(X(-1), Y(-3), 2 * (hw + 2), 7, C[2], 3);
        p.rect(X(-1), Y(-1), 2, 2 * (hh - 2), C[2]).rect(X(hw), Y(-1), 2, 2 * (hh - 2), C[2]);
        p.shadeShape(C[2], C, { depth: 1, highlight: 1 });
        p.rect(X(0), Y(-3) + 1, 5, 1, C[4]);              // Glanz (STAHL_L)
        p.set(X(-1) + 1, Y(1), C[4]).set(X(hw), Y(1), C[3]);
      }, C);
      break;
    }
    case 'raumanzug': {
      const G = R.rand;
      s.part((p) => {
        p.rect(X(hw) + 1, Y(-5), 1, 5, R.chrom[1]).rect(X(hw), Y(-6) - 1, 3, 3, 'red2');
      }, null);
      s.part((p) => {
        p.rrect(X(-3), Y(-3), 2 * (hw + 6), 2 * (hh + 4), G[2], 5);
        p.rrect(X(-2), Y(-2), 2 * (hw + 4), 2 * (hh + 2), null, 4);
        p.rect(X(-2), Y(-2), 3, 1, '#ffffff').rect(X(-2) - 1, Y(-1), 1, 3, '#ffffff');
        p.rect(X(hw + 2), Y(2), 1, 2 * (hh - 3), G[1]);
      }, G);
      s.part((p) => { p.rrect(X(-2), Y(hh), 2 * (hw + 4), 3, R.anzug[1], 1); p.rect(X(-2) + 1, Y(hh), 2 * (hw + 4) - 2, 1, R.anzug[2]); }, R.anzug);
      break;
    }
    case 'pirat': {
      const C = R.hut;
      s.part((p) => {
        p.rrect(X(0), Y(-4), 2 * hw, 5, C[2], 2);
        p.poly([[X(-2), Y(-2) - 1], [X(hw + 2) - 1, Y(-2) - 1], [X(hw + 2) - 1, Y(0) - 1], [X(-2), Y(0) - 1]], C[2]);
        p.shadeShape(C[2], C, { depth: 1, highlight: 1 });
        p.rect(X(-2), Y(-2), 2 * (hw + 4), 1, C[3]);      // Krempe (HUT_L)
        p.set(X(-2), Y(-2) - 2, C[2]).set(X(hw + 2) - 1, Y(-2) - 2, C[2]);
        p.rect(X(cx) - 1, Y(-3) - 1, 3, 3, 'yellow2').set(X(cx), Y(-3), 'yellow4');
      }, C);
      break;
    }
    case 'flosse':
      s.part((p) => {
        const sx = X(hw - 2) + 1, sy = Y(-2) + 1;
        p.rect(sx - 3, sy, 7, 2, R.koralle[3]).rect(sx, sy - 3, 2, 8, R.koralle[3]);
        p.set(sx, sy, R.koralle[4]).set(sx + 1, sy + 1, R.koralle[2]);
      }, R.koralle);
      break;
    default:
  }
  return s;
}
const G2 = () => R.gold[2];

function papagei() {
  const s = new Sprite(10, 12);   // (F.bx, F.bodyTop) → (10, 10); Papagei bei (bx−3 … bx−1, bodyTop−4 … bodyTop)
  s.part((p) => {
    p.rrect(4, 4, 4, 6, 'green2', 1).rect(4, 4, 1, 4, 'green3').rect(7, 6, 1, 4, 'green1');
    p.rect(4, 2, 4, 3, 'red2').set(5, 2, 'red3');
    p.rect(2, 4, 2, 2, 'yellow2');                         // Schnabel
    p.set(5, 3, 'eye');
    p.rect(6, 10, 2, 1, 'green1');
  }, RAMPS.green);
  return s;
}

// ------------------------------------------------------------------ Föhn-Wuschel, Schleife, Schminke (Kopf)
function foehn(hw, hh) {
  const { s, X, Y } = headCanvas(hw, hh);
  s.part((p) => {
    p.rrect(X(-2), Y(-3), 2 * (hw + 4), 4, H[2], 1);
    for (let x = X(-1); x < X(hw + 1); x += 4) p.circle(x + 1, Y(-3), 1.6, H[2]);
    p.rrect(X(-3), Y(-1), 4, 8, H[2], 1).rrect(X(hw + 1), Y(-1), 4, 8, H[2], 1);
    p.circle(X(-3) + 1, Y(3), 1.6, H[2]).circle(X(hw + 3) - 2, Y(3), 1.6, H[2]);
    p.shadeShape(H[2], H, { depth: 1, highlight: 1 });
    p.rect(X(0), Y(-3), 4, 1, H[4]);
  }, H);
  return s;
}
function schleife(hw, hh, C) {
  const { s, X, Y } = headCanvas(hw, hh);
  const x0 = X(hw - 2), y0 = Y(-3);
  s.part((p) => {
    p.poly([[x0, y0 + 2], [x0 - 4, y0], [x0 - 4, y0 + 5], [x0, y0 + 4]], C[2]);
    p.poly([[x0 + 2, y0 + 2], [x0 + 6, y0], [x0 + 6, y0 + 5], [x0 + 2, y0 + 4]], C[2]);
    p.shadeShape(C[2], C, { depth: 1, highlight: 1 });
    p.rect(x0, y0 + 1, 2, 3, C[1]).set(x0, y0 + 1, C[3]);
  }, C);
  return s;
}
// Wangenplatz für Herz und Blume in HD-px ab der linken oberen Kopfecke. Bezug: Gesichter des Kerns (src/core-art/art-src/
// figuren.mjs faceGeo, nach rechts schauend): k8 Auge 11–12/6–7, Mundwinkel x 10 (y 9–10); k9 Auge 12–13/6–8 (^-Auge bis
// (14, 8)), Mundwinkel (12, 10); k10 Auge 13–14/7–9 (^-Auge bis (15, 9)), Mundwinkel (13, 11). Lange Haare und Bob decken bei k10
// die äußeren 2 Spalten (18–19) ab. Mindestens 1 px Luft zu Auge und Mund, nichts auf Haar oder Kopfrand.
const WANGE = {
  k8: { herz: { x: 12, y: 9 }, blume: { x: 12, y: 9 } },
  k9: { herz: { x: 15, y: 10 }, blume: { x: 14, y: 10 } },
  k10: { herz: { x: 15, y: 11 }, blume: { x: 15, y: 11, klein: true } },
};
function schminke(hw, hh, m) {
  const { s, X, Y } = headCanvas(hw, hh);
  const ey = hh >> 1, cx = hw >> 1, rx = hw - 2;
  const ry = Y(ey + 1);
  switch (m) {
    case 'schnurrhaare':
      for (const [a, b] of [[X(-2), X(1) - 1], [X(hw - 1), X(hw + 2) - 1]]) {
        s.line(a, ry - 1, b, ry, 'inkSoft').line(a, ry + 2, b, ry + 1, 'inkSoft');
      }
      s.rect(X(cx), ry - 1, 2, 2, 'pink2').set(X(cx), ry - 1, 'pink3');
      break;
    case 'tiger':
      for (const [x, y, h] of [[X(1), Y(2), 3], [X(hw - 2) + 1, Y(2), 3], [X(cx), Y(1) - 1, 3]]) s.rect(x, y, 1, h, 'orange2').set(x, y + h, 'orange1');
      s.rect(X(0), ry, 3, 1, 'orange2').set(X(0) + 3, ry + 1, 'orange1');
      s.rect(X(hw - 2) + 1, ry, 3, 1, 'orange2').set(X(hw - 2), ry + 1, 'orange1');
      break;
    case 'schmetterling':
      s.rect(X(rx - 1), Y(ey), 2, 3, 'pink2').set(X(rx - 1), Y(ey), 'pink4');
      s.rect(X(rx + 1), Y(ey), 2, 3, 'blue2').set(X(rx + 1) + 1, Y(ey), 'blue4');
      s.rect(X(rx) + 0, Y(ey) + 1, 1, 3, 'lilac1').rect(X(rx) + 1, Y(ey) + 1, 1, 3, 'lilac2');
      break;
    case 'sternchen':
      s.sparkle(X(rx) + 1, ry + 1, 'yellow4', 2, 'yellow2');
      s.rect(X(1), ry, 2, 2, 'yellow2');
      break;
    case 'herz': {
      // klein auf der rechten Wange, mit Abstand zu Mundwinkel und Auge (sonst liest es sich wie ein Kratzer)
      const w = WANGE['k' + hw].herz, hx = X(0) + w.x, hy = Y(0) + w.y;
      s.set(hx, hy, 'red3').set(hx + 2, hy, 'red2').rect(hx, hy + 1, 3, 1, 'red2').set(hx + 1, hy + 2, 'red1');   // 3×3
      break;
    }
    case 'blume': {
      // runde Blüte 4×4 (gelbe Mitte, Ecken frei) statt eines Pluszeichens; ganz auf der Wange, nicht über Haar oder Mund
      const w = WANGE['k' + hw].blume, fx = X(0) + w.x, fy = Y(0) + w.y;
      if (w.klein) {                                                 // 3×3, helle Ecken lesen sich rund
        s.rect(fx, fy, 3, 3, 'pink2').set(fx, fy, 'pink4').set(fx + 2, fy, 'pink3').set(fx, fy + 2, 'pink3').set(fx + 2, fy + 2, 'pink3');
        s.set(fx + 1, fy + 1, 'yellow2');
        break;
      }
      s.rect(fx + 1, fy, 2, 1, 'pink2').rect(fx, fy + 1, 4, 2, 'pink2').rect(fx + 1, fy + 3, 2, 1, 'pink1');
      s.rect(fx + 1, fy + 1, 2, 2, 'yellow2').set(fx + 1, fy + 1, 'yellow3');
      s.set(fx + 1, fy, 'pink3').set(fx, fy + 1, 'pink3');
      break;
    }
    default:
  }
  return s;
}

// ------------------------------------------------------------------ Frisuren (looks.hairStyle), Schlüsselrampe Haar
// Rechtecke wie in FRISUREN (logisch, relativ zu hx/hy), dazu HD-Volumen, Strähnen, Glanz und Umriss im dunkelsten Haarton.
function frisurRects(stil, hw, hh) {
  const r = [];
  const add = (x, y, w, h) => r.push([x, y, w, h]);
  const kappe = () => { add(0, -1, hw, 3); add(1, -2, hw - 2, 1); };
  switch (stil) {
    case 'wuschel': add(-1, -2, hw + 2, 4); add(-2, 0, 2, 5); add(hw, 0, 2, 5); break;
    case 'locken': add(0, -1, hw, 3); add(-2, 1, 2, 4); add(hw, 1, 2, 4); add(-1, 0, 1, 1); add(hw, 0, 1, 1); break;
    case 'dutt': add(0, -1, hw, 2); add(1, -2, hw - 2, 1); add(-1, 1, 1, 2); add(hw, 1, 1, 2); break;
    case 'zoepfe': kappe(); add(-2, 1, 2, hh + 3); add(hw, 1, 2, hh + 3); break;
    case 'bob': add(-1, -1, hw + 2, 3); add(1, -2, hw - 2, 1); add(-1, 1, 2, hh - 2); add(hw - 1, 1, 2, hh - 2); break;
    case 'igel': add(0, -1, hw, 2); add(-1, 1, 1, 2); add(hw, 1, 1, 2); break;
    case 'pferdeschwanz': kappe(); add(hw, -1, 2, 2); add(hw + 1, 1, 2, 6); break;
    case 'prinzessin': kappe(); add(-2, 1, 2, hh + 6); add(hw, 1, 2, hh + 6); break;
    default:
  }
  return r;
}
function frisur(hw, hh, stil) {
  const { s, X, Y } = headCanvas(hw, hh);
  s.part((p) => {
    for (const [x, y, w, h] of frisurRects(stil, hw, hh)) p.rect(X(x), Y(y), 2 * w, 2 * h, H[2]);
    if (stil === 'wuschel') { p.circle(X(2) + 1, Y(-2), 1.6, H[2]); p.circle(X(hw - 3) + 1, Y(-2), 1.6, H[2]); p.circle(X(cxOf(hw)), Y(-2) - 1, 1.6, H[2]); }
    if (stil === 'locken') for (let i = 1; i < hw - 1; i += 3) p.circle(X(i) + 1, Y(-1), 1.6, H[2]);
    if (stil === 'locken') for (const lx of [X(-2), X(hw)]) for (let y = Y(1) + 1; y < Y(5); y += 3) p.circle(lx + 1.5, y, 1.5, H[2]);
    if (stil === 'dutt') p.circle(X(hw / 2), Y(-3.5), 3.6, H[2]);
    if (stil === 'igel') for (let i = 0; i < hw; i += 2) p.poly([[X(i) - 1, Y(-1)], [X(i) + 1, Y(-3) - 1], [X(i) + 3, Y(-1)]], H[2]);
    if (stil === 'zoepfe' || stil === 'prinzessin') {
      const l = stil === 'zoepfe' ? hh + 3 : hh + 6;
      for (const lx of [X(-2), X(hw)]) p.rect(lx, Y(1 + l) - 1, 4, 1, H[2]).set(lx, Y(1 + l) - 1, null);
    }
    p.shadeShape(H[2], H, { depth: 1, highlight: 1 });
    // Strähnen im Pony und Glanzstreifen oben links
    for (let x = X(1); x < X(hw - 1); x += 4) p.set(x + 2, Y(1), H[1]).set(x + 2, Y(1) + 1, H[1]);
    p.rect(X(1), Y(-1), Math.max(3, hw - 2), 1, H[4]);
    if (stil === 'zoepfe' || stil === 'prinzessin') {
      const l = stil === 'zoepfe' ? hh + 3 : hh + 6;
      for (const lx of [X(-2), X(hw)]) for (let y = Y(2); y < Y(l); y += 4) p.rect(lx, y, 4, 1, H[1]).set(lx, y + 1, H[3]);
    }
    if (stil === 'pferdeschwanz') for (let y = Y(2); y < Y(7); y += 3) p.set(X(hw + 1) + 1, y, H[1]);
  }, H);
  // Zierrat (feste Farben, nicht umgefärbt)
  if (stil === 'zoepfe') {
    const l = hh + 3;
    s.part((p) => { p.rect(X(-2), Y(l), 4, 2, 'red2').rect(X(hw), Y(l), 4, 2, 'red2').set(X(-2), Y(l), 'red4').set(X(hw), Y(l), 'red4'); }, RAMPS.red);
  }
  if (stil === 'pferdeschwanz') s.part((p) => { p.rect(X(hw), Y(0), 2, 3, 'pink2').set(X(hw), Y(0), 'pink4'); }, RAMPS.pink);
  if (stil === 'prinzessin') s.part((p) => { p.rect(X(2), Y(-2), 2, 2, 'yellow2').set(X(2), Y(-2), 'yellow4'); }, RAMPS.yellow);
  return s;
}
const cxOf = (hw) => hw >> 1;

// ------------------------------------------------------------------ Blatt
const sheet = new SheetBuilder('figur');
const HINTEN = ['krone', 'held', 'fee', 'raumanzug', 'katze', 'hase', 'baer', 'dino'];
const BEINE = ['katze', 'hase', 'baer', 'dino', 'raumanzug'];
const KOSTUEME = ['krone', 'fee', 'ritter', 'raumanzug', 'pirat', 'katze', 'hase', 'dino', 'held', 'baer', 'flosse'];
const KOEPFE = ['krone', 'fee', 'ritter', 'raumanzug', 'pirat', 'katze', 'hase', 'dino', 'baer', 'flosse'];
const MOTIVE = ['schnurrhaare', 'tiger', 'schmetterling', 'sternchen', 'herz', 'blume'];
const STILE = ['wuschel', 'locken', 'dutt', 'zoepfe', 'bob', 'igel', 'pferdeschwanz', 'prinzessin'];

const FR = {};   // für die Probe: name -> { sprite, pivot }
function put(name, sprite, opts) { add(sheet, name, sprite, opts); FR[name] = { s: sprite, pv: opts.pivot }; }

for (const [b, [bw, bh, lh]] of Object.entries(BODIES)) {
  for (const k of HINTEN) {
    const base = `fig.hinten.${b}.${P}${k}`;
    if (k === 'krone') put(base, umhang(bw, bh, lh, R.umhang, bh + lh - 1, false, R.gold[2]), { pivot: BP });
    else if (k === 'held') {
      put(base, umhang(bw, bh, lh, R.held, bh + lh - 2, false), { pivot: BP });
      put(base + '.lauf', umhang(bw, bh, lh, R.held, bh + lh - 2, true), { pivot: BP });
    } else if (k === 'fee') {
      for (let f = 0; f < 2; f++) put(`${base}.${f}`, fluegel(bw, bh, lh, f), { tag: base, duration: 250, pivot: BP });
    } else if (k === 'raumanzug') put(base, rucksack(bw, bh, lh), { pivot: BP });
    else put(base, schwanz(bw, bh, lh, k), { pivot: BP });
  }
  for (const k of BEINE) {
    put(`fig.beine.${b}.${P}${k}`, beine(bw, bh, lh, k, false), { pivot: BP });
    put(`fig.beine.${b}.${P}${k}.sitz`, beine(bw, bh, lh, k, true), { pivot: BP });
  }
  put(`fig.beine.${b}.${P}flosse`, beine(bw, bh, lh, 'flosse', false), { pivot: BP });
  for (const k of KOSTUEME) put(`fig.rumpf.${b}.${P}${k}`, rumpf(bw, bh, lh, k), { pivot: BP });
}
put(`fig.schulter.${P}papagei`, papagei(), { pivot: { x: 10, y: 10 } });
for (const [kc, [hw, hh]] of Object.entries(HEADS)) {
  for (const k of KOEPFE) put(`fig.kopf.${kc}.${P}${k}`, kopf(hw, hh, k), { pivot: HP });
  put(`fig.kopf.${kc}.${P}foehn`, foehn(hw, hh), { pivot: HP });
  for (const [n, C] of SCHLEIFEN) put(`fig.kopf.${kc}.${P}schleife-${n}`, schleife(hw, hh, C), { pivot: HP });
  // Schminke zeichnet der Kern über charLayers.sprite: Pivot = Kopfmitte oben wie die Frisuren (partAt 'schminke', nicht gespiegelt)
  for (const m of MOTIVE) put(`fig.schminke.${kc}.${P}${m}`, schminke(hw, hh, m), { pivot: { x: HP.x + hw, y: HP.y } });
  // Frisuren zeichnet der Kern (looks.hairStyle): Pivot = Kopfmitte oben (hx + hw/2, headTop), Konvention der Kopfteile, die der Kern setzt (plan/04 §6.2, hd-int)
  for (const st of STILE) put(`fig.haar.${kc}.${P}${st}.vorn`, frisur(hw, hh, st), { pivot: { x: HP.x + hw, y: HP.y } });
}
sheet.write(artDir(import.meta.url));

// ------------------------------------------------------------------ Probe (nur --vorschau): Teile auf einer Probefigur
if (process.argv.includes('--vorschau')) {
  const STUFEN = [['b6x3', 'k8'], ['b6x4', 'k8'], ['b7x5', 'k9'], ['b8x7', 'k9'], ['b8x8', 'k10']];
  const SKIN = RAMPS.skin;
  function figur({ b, kc, kostuem, haar = 'short', schm = null, extra = [], sitz = false, lauf = false, fl = 0 }) {
    const [bw, bh, lh] = BODIES[b], [hw, hh] = HEADS[kc];
    const s = new Sprite(64, 80);
    const fx = 32, fy = 76;                                     // Fußpunkt (HD)
    const legTop = fy - 2 * lh + (sitz ? 4 : 0), bodyTop = legTop - 2 * bh, headTop = bodyTop - 2 * hh + 2;
    const bx = fx - 2 * (bw >> 1), hx = fx - 2 * (hw >> 1);
    const stamp = (name, ax, ay) => { const f = FR[name]; if (f) s.blit(f.s, ax - f.pv.x, ay - f.pv.y); };
    if (kostuem) stamp(`fig.hinten.${b}.${P}${kostuem}${kostuem === 'fee' ? '.' + fl : kostuem === 'held' && lauf ? '.lauf' : ''}`, bx, bodyTop);
    s.part((p) => { p.rect(bx + 2, legTop, 4, 2 * (sitz ? 2 : lh), 'blue1'); p.rect(bx + 2 * bw - 6, legTop, 4, 2 * (sitz ? 2 : lh), 'blue1'); }, 'ink');
    if (kostuem) stamp(`fig.beine.${b}.${P}${kostuem}${sitz && kostuem !== 'flosse' ? '.sitz' : ''}`, bx, bodyTop);
    s.part((p) => { p.rect(bx, bodyTop, 2 * bw, 2 * bh, 'yellow2'); p.rect(bx - 4, bodyTop + 2, 4, 2 * bh - 2, 'yellow2').rect(bx + 2 * bw, bodyTop + 2, 4, 2 * bh - 2, 'yellow2'); }, 'ink');
    if (kostuem) stamp(`fig.rumpf.${b}.${P}${kostuem}`, bx, bodyTop);
    s.part((p) => { p.rect(hx, headTop, 2 * hw, 2 * hh, SKIN[2]); }, 'ink');
    const ey = headTop + 2 * (hh >> 1);
    s.eye(hx + 4 + 2, ey, { w: 2, h: 2 }).eye(hx + 2 * hw - 8 + 2, ey, { w: 2, h: 2 });
    s.set(hx + 2, ey + 3, 'cheek').set(hx + 2 * hw - 3, ey + 3, 'cheek').rect(fx, ey + 4, 2, 1, 'mouth');
    if (haar) stamp(`fig.haar.${kc}.${P}${haar}.vorn`, hx + hw, headTop);        // Pivot Kopfmitte
    if (schm) stamp(`fig.schminke.${kc}.${P}${schm}`, hx + hw, headTop);
    if (kostuem && KOEPFE.includes(kostuem)) stamp(`fig.kopf.${kc}.${P}${kostuem}`, hx, headTop);
    for (const e of extra) stamp(`fig.kopf.${kc}.${P}${e}`, hx, headTop);
    if (kostuem === 'pirat') stamp(`fig.schulter.${P}papagei`, bx, bodyTop);
    return s;
  }
  const items = [];
  for (const k of KOSTUEME) for (const [b, kc] of STUFEN) items.push(figur({ b, kc, kostuem: k, haar: k === 'fee' || k === 'krone' ? 'prinzessin' : 'bob' }));
  for (const st of STILE) for (const [b, kc] of [STUFEN[1], STUFEN[2], STUFEN[4]]) items.push(figur({ b, kc, haar: st }));
  for (const m of MOTIVE) items.push(figur({ b: 'b8x8', kc: 'k10', haar: 'bob', schm: m }));
  items.push(figur({ b: 'b7x5', kc: 'k9', haar: 'locken', extra: ['foehn'] }));
  for (const [n] of SCHLEIFEN) items.push(figur({ b: 'b7x5', kc: 'k9', haar: 'zoepfe', extra: [`schleife-${n}`] }));
  items.push(figur({ b: 'b8x8', kc: 'k10', kostuem: 'held', lauf: true }), figur({ b: 'b7x5', kc: 'k9', kostuem: 'fee', fl: 1 }));
  items.push(figur({ b: 'b7x5', kc: 'k9', kostuem: 'katze', sitz: true }), figur({ b: 'b8x8', kc: 'k10', kostuem: 'dino', sitz: true }));
  const file = join(tmpdir(), 'puppenstube-pixel', 'figur-probe.png');
  console.log('Probe:', contactSheet(file, items, { scale: 3, cols: 10, night: false }));
  console.log('Vorschau:', sheet.preview(undefined, { scale: 3, cols: 12, night: false }));
}
