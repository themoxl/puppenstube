// HD-Grafik für das Pack „Berufe“ (src/packs/34-berufe.js), plan/04 H2 Teil 1: nur Grafik, kein Einbau.
// Start: node src/packs/34-berufe/art-src/berufe.mjs [--vorschau]   → ../art/berufe.png + berufe.json
// Alle Maße in HD-px (2 × logisch). Licht oben links, farbige Umrisse, nur PAL/RAMPS-Farben, Alpha 0/255.
//
// Bestand (Frame-Name → Herkunft im Pack-Code)
// ---------------------------------------------------------------------------------------------------
// Typ berufe:jobtafel (24×22, Wand, draw = zeichneTafel; Zustand s.sel 0..7 = hervorgehobenes Bild,
// s.tapT + S.time = Hüpfen des gewählten Bilds um 1 px für 0,8 s, hop = floor(alt·8) % 2):
//   berufe:jobtafel.<job>          48×44  Bild <job> gelb hervorgehoben (job = JOBS[sel].id:
//                                         baeckerei, laden, praxis, feuerwehr, gaertnerei, werkstatt, zoo, bau)
//   berufe:jobtafel.<job>.hoch     48×44  dasselbe, das gewählte Bild 1 px (2 HD-px) angehoben (hop = 1)
//   Neun Bilder (zeichneBild i = 0..8): Brezel, Obstkorb, Herz mit Pflaster, Helm, Blume im Topf, Hammer,
//   Pfote, Bagger, Häuschen (neuntes Feld, nie hervorgehoben). Nacht macht der Kern (kein eigenes Bild).
// Typ berufe:blumenvase (8×11, draw = zeichneVase, keine Zustände):
//   berufe:blumenvase              16×22
// charLayers berufe:kleidung (z 'koerper', zeichneKleidung, je Beruf j.kleid; F.sitting ändert Schürze,
// Kittel und Latzhose). Rumpfklassen b6x3, b6x4, b7x5, b8x7, b8x8 (PS.R.stages, §6.1). Pivot = (F.bx, F.bodyTop),
// also die linke obere Ecke des Rumpfs ohne Umriss; das Bild ragt 1 px nach links/oben und bis 4 px nach unten:
//   fig.rumpf.<b>.berufe:<job>        Schürze (baeckerei, laden, gaertnerei), Kittel (praxis), Jacke (feuerwehr,
//                                     bau), Weste (zoo), Latz der Latzhose (werkstatt) – stehend
//   fig.rumpf.<b>.berufe:<job>.sitz   nur wo es abweicht: Schürze und Kittel ohne Saum, Latzhose mit Band über
//                                     den Oberschenkeln (R(bx+1, legTop, bw-2, 2))
//   fig.bein.<len>.berufe:werkstatt   Latzhosenbein stehend, len = F.lh + legA bzw. legB (1..8), Bild 4 × 2·max(1,len-2);
//                                     Pivot (0,0) = (bx+1, legTop) links bzw. (bx+bw-3, legTop) rechts
//   fig.abzeichen.berufe:punkt        Abzeichen ab dem 1. Arbeitstag (P(bx+1, by+1, gelb)), Pivot (0,0) = (bx+1, by+1)
//   fig.abzeichen.berufe:stern        Abzeichen ab 5 Tagen (R(bx+1, by+1, 2, 2) + Glanz), Pivot (0,0) = (bx+1, by+1)
// charLayers berufe:hut (z 'ueber', sprite = hutName, Rückfall zeichneHut, j.hut). Kopfklassen k8, k9, k10. Nach rechts
// schauend gezeichnet (Kappe: Schirm in Blickrichtung), für dir < 0 spiegelt die Laufzeit um die Kopfmitte.
// Pivot = Kopfmitte oben (hx + hw/2, F.headTop), hx = F.x - floor(hw/2), im Bild (6 + hw, 16):
//   fig.kopf.<k>.berufe:<job>         baeckerei (Bäckermütze), feuerwehr (roter Helm), gaertnerei (Strohhut),
//                                     werkstatt (orange Kappe), zoo (grüne Kappe), bau (gelber Helm);
//                                     laden und praxis haben keinen Hut
// items (Hand-Dinge an F.handR, draw(x, y) mit x, y = Handpunkt). Pivot = Handpunkt (Slice „griff“ im Sinn von §2.4):
//   item.berufe:brezel, item.berufe:ball, item.berufe:sticker, item.berufe:autochen, item.berufe:blumen,
//   item.berufe:windrad, item.berufe:feder, item.berufe:schaufel
// particles: berufe:mehl (A.R(x, y, 2, 1, weiß)):
//   p.berufe:mehl                     4×3, Pivot (0,0) = (x, y)
// Ohne eigene Grafik: Posen berufe:zeigen/berufe:arbeiten (nur arms/face, kein draw/overlay), Partikel sparkle,
// heart, star, leaf, bubble (Kern), keine icons, species, looks, faces, Orte.
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Sprite, RAMPS, hd, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const R = RAMPS;
// Dunkles Blau für Feuerwehrjacke und Jeans (beide im Spiel ≈ #4a6fa5/#50739a): Mitte = blue1
const JEANS = ['#232a5a', '#2f3f78', '#3f73b0', '#5b9bd5', '#8dc2ef'];
// Weiß der Bäckermütze: Mitte = C.white (cream3)
const MUETZE = ['#9a8478', '#e2d2c0', '#fffaf2', '#ffffff', '#ffffff'];
// Kork: Mitte = wood3 (#dfa772 ≈ KORK #d9a86c)
const KORK = ['#5e3a3c', '#a8703f', '#c98b55', '#dfa772', '#f2c88e'];

// Berufe wie JOBS im Pack (Reihenfolge = Bildnummer auf der Tafel)
const JOBS = [
  { id: 'baeckerei', kleid: 'schuerze', ramp: R.cream, tasche: 'cream1', hut: 'baecker' },
  { id: 'laden', kleid: 'schuerze', ramp: R.lilac, tasche: 'cream3', hut: null },
  { id: 'praxis', kleid: 'kittel', ramp: R.porcelain, hut: null },
  { id: 'feuerwehr', kleid: 'jacke', ramp: JEANS, streifen: R.yellow, hut: 'helm', hr: R.red, zeichen: R.yellow },
  { id: 'gaertnerei', kleid: 'schuerze', ramp: R.green, tasche: 'green1', hut: 'stroh' },
  { id: 'werkstatt', kleid: 'latzhose', ramp: JEANS, hut: 'kappe', hr: R.orange },
  { id: 'zoo', kleid: 'weste', ramp: R.leaf, hut: 'kappe', hr: R.leaf },
  { id: 'bau', kleid: 'jacke', ramp: R.orange, streifen: R.yellow, hut: 'helm', hr: R.yellow, zeichen: R.orange },
];

// Rumpf- und Kopfklassen (PS.R.stages: bw×bh, hw×hh)
const RUMPF = { b6x3: [6, 3], b6x4: [6, 4], b7x5: [7, 5], b8x7: [8, 7], b8x8: [8, 8] };
const KOPF = { k8: [8, 7], k9: [9, 8], k10: [10, 9] };

// ===================================================================================== Kleidung
// Bild: (2bw + 4) × (2bh + 10), Rumpf ab (2, 2) → Pivot {x: 2, y: 2}.
const KM = 2;
function kleidBild(bw, bh) { return new Sprite(2 * bw + 2 * KM, 2 * bh + KM + 8); }

/** Volumen einer rechteckigen Stofffläche ohne Umriss: Licht oben/links, Schatten unten/rechts. */
function stoff(s, x, y, w, h, ramp, { licht = true, schatten = true } = {}) {
  s.rect(x, y, w, h, ramp[2]);
  if (licht) { s.rect(x, y, w, 1, ramp[3]); s.rect(x, y, 1, h, ramp[3]); }
  if (schatten) { s.rect(x + w - 1, y + 1, 1, h - 1, ramp[1]); s.rect(x + 1, y + h - 1, w - 1, 1, ramp[1]); }
}

function schuerze(job, bw, bh, sitz) {
  const s = kleidBild(bw, bh), r = job.ramp, BW = 2 * bw, BH = 2 * bh;
  const x0 = KM + 2, x1 = KM + BW - 3;                       // Schürze bx+1 .. bx+bw-2 (inkl. Umriss)
  const y0 = KM + 2, y1 = KM + BH - 1 + (sitz ? 0 : 4);      // by+1 .. Rumpfende (stehend + 2 logisch)
  const latz = bh >= 5 ? Math.max(y0 + 4, KM + Math.round(BH * 0.45)) : y0;   // Latz schmaler bis zur Taille
  s.part((p) => {
    p.rect(x0 + 1, latz, x1 - x0 - 1, y1 - latz, r[2]);
    p.rect(x0 + (latz > y0 ? 2 : 1), y0 + 1, x1 - x0 - (latz > y0 ? 3 : 1), Math.max(0, latz - y0 - 1), r[2]);
    p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
    if (latz > y0) p.rect(x0 + 1, latz, x1 - x0 - 1, 1, r[1]);       // Taillenband
    // Tasche (wie R(bx+2, by+bh-2, bw-4, 1, muster)), stehend etwas tiefer auf dem Rock
    const ty = KM + BH - 4 + (sitz ? 0 : 1);
    const tw = Math.max(2, BW - 8), tx = KM + 4;
    p.rect(tx, ty, tw, 2, job.tasche);
    p.rect(tx, ty - 1, tw, 1, r[1]);
    if (tw >= 6) p.rect(tx + Math.floor(tw / 2), ty, 1, 2, r[1]);    // Fächer
  }, r[0]);
  // Halsträger (dünn, ohne Umriss) vom Latz zum Kragen
  if (y0 > KM) { s.rect(x0 + 2, KM, 1, y0 - KM + 1, r[1]); s.rect(x1 - 2, KM, 1, y0 - KM + 1, r[1]); }
  return s;
}

function kittel(job, bw, bh, sitz) {
  const s = kleidBild(bw, bh), r = job.ramp, BW = 2 * bw, BH = 2 * bh;
  const ox = KM, oy = KM, cx = ox + 2 * Math.floor(bw / 2);   // Knopfleiste bei F.x
  stoff(s, ox, oy, BW, BH, r);
  if (!sitz) {   // Saum über die Knie, Außenkontur ink wie der Rumpf
    s.rect(ox - 1, oy + BH, BW + 2, 5, 'ink');
    stoff(s, ox, oy + BH, BW, 4, r, { licht: false });
    s.rect(ox, oy + BH, 1, 3, r[3]);
    s.rect(cx, oy + BH + 1, 1, 3, r[1]);                      // Schlitz hinten
  }
  // Knopfleiste (greyLight) mit zwei Knöpfen
  const unten = sitz ? oy + BH - 1 : oy + BH + 1;
  s.rect(cx, oy + 3, 1, unten - oy - 2, r[1]);
  for (let y = oy + 5; y < unten - 1; y += 5) s.set(cx + 1, y, 'steel2');
  // Kragen: V-Ausschnitt, Hemd schaut durch
  s.set(cx - 1, oy, null).set(cx, oy, null).set(cx - 2, oy, null).set(cx + 1, oy, null).set(cx, oy + 1, null).set(cx - 1, oy + 1, null);
  s.set(cx - 3, oy, r[1]).set(cx - 2, oy + 1, r[1]).set(cx - 1, oy + 2, r[1]);
  s.set(cx + 2, oy, r[1]).set(cx + 1, oy + 1, r[1]).set(cx, oy + 2, r[1]);
  // Hörrohr um den Hals (greyDark) mit Bruststück
  s.rect(ox + 1, oy, 1, Math.min(5, BH - 3), 'steel1');
  s.rect(ox + BW - 2, oy, 1, 2, 'steel1');
  const by = oy + Math.min(5, BH - 3);
  s.rect(ox + 1, by, 2, 2, 'steel2').set(ox + 1, by, 'steel4').set(ox + 2, by + 1, 'steel0');
  // Herz auf der Brusttasche (rosa)
  if (bw >= 7) {
    const hx = ox + BW - 6, hy = oy + 4;
    s.set(hx, hy, 'pink2').set(hx + 2, hy, 'pink2').rect(hx, hy + 1, 3, 1, 'pink2').set(hx + 1, hy + 2, 'pink1');
    s.set(hx, hy, 'pink3');
  } else s.rect(ox + BW - 4, oy + 3, 2, 2, 'pink2').set(ox + BW - 4, oy + 3, 'pink3');
  return s;
}

function jacke(job, bw, bh) {
  const s = kleidBild(bw, bh), r = job.ramp, BW = 2 * bw, BH = 2 * bh;
  const ox = KM, oy = KM, cx = ox + BW / 2 - (bw % 2 ? 0.5 : 1);
  stoff(s, ox, oy, BW, BH, r);
  // Leuchtstreifen (R(bx, by+bh-3, bw, 1, gelb))
  const sy = oy + 2 * Math.max(0, bh - 3);
  s.rect(ox, sy, BW, 1, job.streifen[3]).rect(ox, sy + 1, BW, 1, job.streifen[2]);
  s.set(ox + BW - 1, sy + 1, job.streifen[1]);
  // Kragen
  s.rect(ox + 1, oy, Math.floor(BW / 2) - 2, 1, r[3]).rect(Math.ceil(cx) + 2, oy, Math.floor(BW / 2) - 3, 1, r[3]);
  // Reißverschluss (Mitte): dunkle Naht, helle Kante links
  const zx = Math.floor(cx);
  s.rect(zx, oy, 1, BH, r[0]).rect(zx + 1, oy + 1, 1, BH - 1, r[3]);
  s.set(zx, oy + 2, 'steel3');                                // Zipper
  // Taschenklappen auf Brusthöhe (nur große Rümpfe)
  if (bw >= 7 && bh >= 5) {
    const ty = oy + 4;
    s.rect(ox + 2, ty, 3, 1, r[1]).rect(ox + BW - 5, ty, 3, 1, r[1]);
  }
  return s;
}

function weste(job, bw, bh) {
  const s = kleidBild(bw, bh), r = job.ramp, BW = 2 * bw, BH = 2 * bh;
  const ox = KM, oy = KM;
  for (const rechts of [false, true]) {
    s.part((p) => {
      // Seitenteil 2 logisch (4 HD) breit, oben 1 px schmaler (V-Ausschnitt)
      for (let y = 0; y < BH; y++) {
        const w = y < 3 ? 3 : 4;
        const x = rechts ? ox + BW - w : ox;
        p.rect(x, oy + y, w, 1, r[2]);
      }
      p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
    }, null);
    // Innenkante im dunkelsten Ton der Rampe
    for (let y = 0; y < BH; y++) {
      const w = y < 3 ? 3 : 4;
      s.set(rechts ? ox + BW - w - 1 : ox + w, oy + y, r[0]);
    }
  }
  // Abzeichen (gelb) rechts auf Brusthöhe, Tasche links unten
  const ax = ox + BW - 3, ay = oy + 3;
  s.rect(ax, ay, 2, 2, 'yellow2').set(ax, ay, 'yellow4').set(ax + 1, ay + 1, 'yellow1');
  if (bh >= 4) s.rect(ox, oy + BH - 4, 3, 1, r[0]);
  return s;
}

function latzhose(job, bw, bh, sitz) {
  const s = kleidBild(bw, bh), r = job.ramp, BW = 2 * bw, BH = 2 * bh;
  const ox = KM, oy = KM;
  const x0 = ox + 2, w = BW - 4;
  // Latz R(bx+1, by+2, bw-2, bh-2) mit Steppnaht oben
  const ly = oy + 4;
  if (BH - 4 > 0) {
    s.part((p) => {
      p.rect(x0 + 1, ly + 1, w - 2, BH - 5 + 1, r[2]);
      p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
    }, r[0]);
  }
  // unten offen zum Bein: Umrisszeile unten wieder Stoff
  s.rect(x0 + 1, oy + BH - 1, w - 2, 1, r[1]);
  s.rect(x0, oy + BH - 1, 1, 1, r[0]).rect(x0 + w - 1, oy + BH - 1, 1, 1, r[0]);
  // Träger R(bx+1, by, 1, 2) / R(bx+bw-2, by, 1, 2) bis zum Latz
  s.rect(x0, oy, 2, ly - oy + 1, r[2]).rect(x0, oy, 1, ly - oy + 1, r[3]);
  s.rect(x0 + w - 2, oy, 2, ly - oy + 1, r[2]).rect(x0 + w - 1, oy, 1, ly - oy + 1, r[1]);
  // gelbe Knöpfe
  for (const kx of [x0, x0 + w - 2]) s.rect(kx, ly, 2, 2, 'yellow2').set(kx, ly, 'yellow4').set(kx + 1, ly + 1, 'yellow1');
  // Brusttasche R(F.x-1, by+3, 2, 1)
  if (bh >= 4) {
    const tx = ox + 2 * Math.floor(bw / 2) - 2, ty = oy + 6;
    s.rect(tx, ty, 4, 2, r[1]).rect(tx, ty, 4, 1, r[0]);
  }
  if (sitz) {   // Band über die Oberschenkel R(bx+1, legTop, bw-2, 2)
    s.part((p) => stoff(p, x0, oy + BH, w, 4, r, { licht: false }), null);
    s.rect(x0, oy + BH, w, 1, r[3]).rect(x0, oy + BH + 3, w, 1, r[0]);
  }
  return s;
}

function latzBein(len) {
  const h = 2 * Math.max(1, len - 2), r = JEANS;
  const s = new Sprite(4, h);
  s.rect(0, 0, 4, h, r[2]).rect(0, 0, 1, h, r[3]).rect(3, 0, 1, h, r[1]);
  if (h >= 4) s.rect(0, h - 2, 4, 1, r[3]).rect(0, h - 1, 4, 1, r[1]);   // umgeschlagener Saum
  return s;
}

function abzeichen(stern) {
  if (!stern) {
    const s = new Sprite(2, 2);
    return s.rect(0, 0, 2, 2, 'gold2').set(0, 0, 'gold4').set(1, 1, 'gold1');
  }
  const s = new Sprite(5, 5);
  s.ascii([
    '..a..',
    '.bab.',
    'aawab',
    '.bab.',
    '.c.c.',
  ], { a: 'gold3', b: 'gold2', w: 'gold4', c: 'gold1' });
  return s;
}

function kleidung(job, bw, bh, sitz) {
  switch (job.kleid) {
    case 'schuerze': return schuerze(job, bw, bh, sitz);
    case 'kittel': return kittel(job, bw, bh, sitz);
    case 'jacke': return jacke(job, bw, bh);
    case 'weste': return weste(job, bw, bh);
    default: return latzhose(job, bw, bh, sitz);
  }
}
const SITZ_ANDERS = new Set(['schuerze', 'kittel', 'latzhose']);

// ===================================================================================== Hüte
// Bild (2hw + 12) × 16: Kopf ab x = 6, Unterkante = F.headTop. Pivot {x: 6 + hw, y: 16} = Kopfmitte oben
// (hx + hw/2, F.headTop), Konvention der Kopfteile, die der Kern setzt (plan/04 §6.2, hd-int); Rand links = rechts.
const HX = 6, HB = 16;
function hutBild(hw) { return new Sprite(2 * hw + 2 * HX, HB); }

function hut(job, hw) {
  const s = hutBild(hw), W = 2 * hw;
  const L = (lx) => HX + 2 * lx;                   // logisch relativ zu hx → HD-x
  const T = (ly) => HB + 2 * ly;                   // logisch relativ zu hy → HD-y
  if (job.hut === 'baecker') {
    // box(hx-1, hy-6, hw+2, 5): bauschige Mütze, Band unten (hy-2)
    const m = MUETZE;
    s.part((p) => {
      p.rect(L(0), T(-3), W, 3, m[2]);                                    // Band-Unterbau
      p.ellipse(L(-1) + 4.5, T(-5), 4.5, 3.5, m[2]);                       // drei Bäusche
      p.ellipse(L(0) + W / 2 - 0.5, T(-6) + 0.5, 4.5, 3.5, m[2]);
      p.ellipse(L(hw + 1) - 5.5, T(-5), 4.5, 3.5, m[2]);
      p.rect(L(-1) + 1, T(-5), W + 2, T(-3) - T(-5), m[2]);
      p.shadeShape(m[2], m, { depth: 1, highlight: 1 });
      p.rect(L(0), T(-2), W, 2, m[1]);                                     // Band (CREME_D)
      p.rect(L(0), T(-2), W, 1, 'cream2');
      p.rect(L(1), T(-5) - 1, 4, 1, 'cream4').set(L(1), T(-5), 'cream4');  // Glanz (PAPIER_AN-Stelle)
      const f1 = L(0) + Math.round(W * 0.4), f2 = L(0) + Math.round(W * 0.75);   // senkrechte Falten (keine „Augen“)
      p.rect(f1, T(-4), 1, 4, m[1]).rect(f2, T(-3), 1, 2, m[1]);
    }, m[0]);
  } else if (job.hut === 'helm') {
    const r = job.hr, z = job.zeichen;
    s.part((p) => {
      // Kuppel box(hx-1, hy-4, hw+2, 4)
      const cx = L(-1) + (W + 4) / 2 - 0.5;
      p.ellipse(cx, T(-1), (W + 4) / 2 - 0.5, 7, r[2]);
      p.rect(L(-1), T(-1), W + 4, 3, null);
      p.shadeShape(r[2], r, { depth: 2, highlight: 1 });
      p.rect(Math.round(cx) - 1, T(-4) + 1, 2, 5, r[3]);                   // Kamm
      p.set(Math.round(cx) - 1, T(-4) + 1, r[4]);
      p.rect(L(1), T(-3), 3, 1, r[4]).set(L(1) - 1, T(-3) + 1, r[3]);       // Glanz (j.hl)
    }, r[0]);
    s.part((p) => {   // Krempe R(hx-2, hy-1, hw+4, 1, j.hd)
      p.rect(L(-2) + 1, T(-1), W + 6, 2, r[1]);
      p.rect(L(-2) + 1, T(-1), W + 6, 1, r[2]);
    }, r[0]);
    // Abzeichen vorn P(F.x, hy-3)
    const ex = L(Math.floor(hw / 2)) - 1, ey = T(-3);
    s.rect(ex, ey, 3, 3, z[2]).set(ex, ey, z[4]).set(ex + 2, ey + 2, z[1]).set(ex + 1, ey + 1, z[3]);
  } else if (job.hut === 'stroh') {
    const r = R.sand;
    s.part((p) => {   // Krempe R(hx-3, hy-1, hw+6, 1, STROH_D)
      p.rect(L(-3) + 1, T(-1), W + 10, 2, r[1]);
      p.rect(L(-3) + 1, T(-1), W + 10, 1, r[2]);
    }, r[0]);
    s.part((p) => {   // Krone box(hx+1, hy-4, hw-2, 4)
      p.rrect(L(1), T(-4), W - 4, 7, r[2], 2);
      p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
      p.pattern(L(1) + 1, T(-4) + 1, W - 6, 3, r[1], { kind: 'dots', step: 3, only: r[2] });   // Geflecht
    }, r[0]);
    // grünes Band R(hx+2, hy-2, hw-4, 1) und rosa Blume P(hx+hw-3, hy-3)
    s.rect(L(1), T(-2), W - 4, 2, 'green2').rect(L(1), T(-1) - 1, W - 4, 1, 'green1');
    const bx = L(hw - 3), by = T(-3);
    s.set(bx, by - 1, 'pink2').set(bx - 1, by, 'pink2').set(bx + 1, by, 'pink1').set(bx, by + 1, 'pink1').set(bx, by, 'yellow2');
  } else {   // Kappe box(hx, hy-3, hw, 3) mit Schirm nach rechts R(hx+hw-1, hy-1, 3, 1)
    const r = job.hr;
    s.part((p) => {
      p.ellipse(L(0) + W / 2 - 0.5, T(-1) + 1, W / 2 - 0.5, 6.5, r[2]);
      p.rect(L(0), T(-1) + 1, W, 4, null);
      p.shadeShape(r[2], r, { depth: 2, highlight: 1 });
      p.rect(L(1), T(-2), 3, 1, r[4]).set(L(1) - 1, T(-2) + 1, r[3]);    // Glanz (j.hl)
      p.rect(L(0) + W / 2, T(-3), 1, 5, r[1]);                           // Naht
      p.set(L(0) + W / 2 - 1, T(-3) - 1, r[3]).set(L(0) + W / 2, T(-3) - 1, r[3]);   // Knopf
    }, r[0]);
    s.part((p) => {
      p.rect(L(hw - 1), T(-1), 6, 2, r[1]);
      p.rect(L(hw - 1), T(-1), 6, 1, r[2]);
    }, r[0]);
  }
  return s;
}

// ===================================================================================== Job-Tafel
const PIN = { r: 'red2', h: 'red4', d: 'red1' };
// Bilder 9×7 (HD) im Feld ab (1, 2) des Papiers
const BILD = [
  { // 0 Bäckerei: Brezel
    rows: ['.LB...LB.', 'L.BB.BB.D', 'L..BBB..D', 'BB.B.B.DD', '.BB...DD.', '..BsDDD..'],
    leg: { L: 'wood3', B: 'wood2', D: 'wood1', s: 'cream3' } },
  { // 1 Laden: Obstkorb
    rows: ['..hR..Gh.', '.RRRrGGGg', '.rRRrgGgg', 'kkkkkkkkk', '.MmMmMmM.', '.MmMmMmM.', '..MMMMM..'],
    leg: { h: 'red4', R: 'red2', r: 'red1', G: 'green2', g: 'green1', k: 'steel3', M: 'steel1', m: 'steel2' } },
  { // 2 Praxis: Herz mit Pflaster
    rows: ['.PPP.PPP.', 'PLLPPPPPD', 'PLPPPWwPD', '.PPPWwPD.', '..PPPPD..', '...PDD...', '....D....'],
    leg: { P: 'pink2', L: 'pink4', D: 'pink1', W: 'cream3', w: 'cream1' } },
  { // 3 Feuerwehr: Helm
    rows: ['...rRr...', '..rLRRr..', '.rLRRRRr.', '.RRRYRRR.', '.RRRRRRD.', 'ddddddddd', '.ooooooo.'],
    leg: { r: 'red3', L: 'red4', R: 'red2', D: 'red1', Y: 'yellow2', d: 'red1', o: 'red0' } },
  { // 4 Gärtnerei: Blume im Topf
    rows: ['..pPPp...', '.pPyYPp..', '..pPPp...', '..l.G....', '.llGG....', '.oOOOOo..', '..oooo...'],
    leg: { p: 'pink1', P: 'pink2', y: 'yellow3', Y: 'yellow2', l: 'leaf3', G: 'leaf1', o: 'orange1', O: 'orange2' } },
  { // 5 Werkstatt: Hammer
    rows: ['.kKKKKKk.', '.KKKKKKMm', '.MMMMMMm.', '....wW...', '....wW...', '....wW...', '....dd...'],
    leg: { k: 'steel3', K: 'steel2', M: 'steel1', m: 'steel0', w: 'wood3', W: 'wood2', d: 'wood1' } },
  { // 6 Zoo: Pfote
    rows: ['..tt.tt..', '..tT.tT..', 'tt.....tt', 'tT.PPP.tT', '..PPPPP..', '..PPPPD..', '...PD.D..'],
    leg: { t: 'walnut3', T: 'walnut2', P: 'walnut2', D: 'walnut1' } },
  { // 7 Baustelle: Bagger
    rows: ['......aa.', '.YYY.aa.a', '.YgYYa..a', '.YgYYY.bb', '.YYYYD.bb', '.TTTTT...', '.tTtTt...'],
    leg: { Y: 'yellow2', g: 'glass2', a: 'orange1', b: 'steel1', D: 'yellow1', T: 'charcoal2', t: 'charcoal1' } },
  { // 8 Häuschen (zu Hause bleiben)
    rows: ['...rrr...', '..rRRRr..', '.rRRRRRr.', 'ddddddddd', '.YYYYwYY.', '.YgYYwYY.', '.YYYYwYY.'],
    leg: { r: 'roof3', R: 'roof2', d: 'roof1', Y: 'yellow2', g: 'glass2', w: 'wood1' } },
];

function karte(s, i, x, y, an) {
  // Papier 12×10 wie R(px, py, 6, 5); Schatten 1 px nach rechts unten auf den Kork
  if (an) {   // gelber Rand R(px-1, py-1, 8, 7)
    s.rect(x - 2, y - 2, 16, 14, 'yellow2');
    s.rect(x - 1, y - 1, 14, 12, 'yellow3');
  } else s.rect(x + 1, y + 1, 12, 10, KORK[2]);
  const pap = an ? 'fire4' : 'cream3', kante = an ? 'yellow3' : 'cream2';
  s.rect(x, y, 12, 10, pap);
  s.rect(x, y + 9, 12, 1, kante).rect(x + 11, y, 1, 10, kante);
  const b = BILD[i];
  s.ascii(b.rows, b.leg, x + 1, y + 2);
  // Pinnnadel P(px+1, py)
  s.set(x + 2, y, PIN.h).set(x + 3, y, PIN.r).set(x + 2, y + 1, PIN.r).set(x + 3, y + 1, PIN.d);
}

function tafel(sel, hoch) {
  const s = hd(24, 22), W = 48, H = 44;
  // Rahmen (Holz): Umriss, Lichtkante oben/links, Schatten unten/rechts, Innenkante zum Kork
  s.rect(0, 0, W, H, KORK[0]);
  s.rect(1, 1, W - 2, H - 2, 'wood2');
  s.rect(1, 1, W - 2, 1, 'wood3').rect(1, 1, 1, H - 2, 'wood3');
  s.rect(W - 2, 2, 1, H - 3, 'wood1').rect(2, H - 2, W - 3, 1, 'wood1');
  s.set(2, 1, 'wood4');
  for (const [gx, gy, gw] of [[8, 2, 5], [30, 2, 4], [20, H - 3, 6], [38, H - 3, 3]]) s.rect(gx, gy, gw, 1, 'wood1');   // Maserung
  s.rect(1, 12, 1, 4, 'wood2').rect(W - 2, 26, 1, 4, 'wood2');
  // Kork (vertieft: Schatten oben/links)
  s.rect(4, 4, W - 8, H - 8, KORK[3]);
  s.rect(3, 3, W - 6, 1, 'wood1').rect(3, 3, 1, H - 6, 'wood1');
  s.rect(4, H - 4, W - 7, 1, 'wood3').rect(W - 4, 4, 1, H - 7, 'wood3');
  s.rect(4, 4, W - 8, 1, KORK[2]).rect(4, 4, 1, H - 8, KORK[2]);
  for (const [kx, ky] of [[16, 15], [31, 27], [6, 27], [44 - 3, 39 - 1], [24, 38], [10, 38], [17, 6]]) s.set(kx, ky, KORK[2]);
  for (const [kx, ky] of [[30, 15], [8, 26], [33, 38], [17, 27]]) s.set(kx, ky, KORK[4]);
  // Bilder 3×3, Feld (4 + col·14, 4 + row·12); das gewählte zuletzt (sein Rand liegt über den Nachbarn)
  const pos = (i) => [4 + (i % 3) * 14, 4 + Math.floor(i / 3) * 12];
  for (let i = 0; i <= 8; i++) if (i !== sel) { const [x, y] = pos(i); karte(s, i, x, y, false); }
  const [x, y] = pos(sel);
  if (hoch) s.rect(x + 1, y + 10, 12, 1, KORK[2]);   // Schatten unter dem gehobenen Bild
  karte(s, sel, x, y - (hoch ? 2 : 0), true);
  return s;
}

// ===================================================================================== Vase
function vase() {
  const s = hd(8, 11);   // 16×22
  // Stiele (grassDark) R(1,2,1,4), R(4,1,1,5), R(6,2,1,4)
  s.rect(2, 5, 2, 7, 'leaf1').rect(2, 5, 1, 7, 'leaf2');
  s.rect(8, 3, 2, 9, 'leaf1').rect(8, 3, 1, 9, 'leaf2');
  s.rect(12, 5, 2, 7, 'leaf1').rect(12, 5, 1, 7, 'leaf2');
  s.set(4, 8, 'leaf2').set(5, 7, 'leaf3').set(10, 7, 'leaf2').set(11, 6, 'leaf3');   // Blättchen
  // Blüten: rosa R(0,1,3,2), gelb R(3,0,3,2), rot R(5,1,3,2)
  const bluete = (cx, cy, r, mitte) => s.part((p) => {
    p.ellipse(cx, cy, 2.6, 1.8, r[2]);
    p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
    p.set(Math.round(cx), Math.round(cy), mitte).set(Math.round(cx) - 1, Math.round(cy), mitte);
  }, r[0]);
  bluete(3, 3.5, R.pink, 'yellow2');
  bluete(13, 3.5, R.red, 'yellow3');
  bluete(8.5, 1.8, R.yellow, 'orange2');
  // Vase box(1,5,6,6, blau) mit Hals und Bauch
  const v = R.blue;
  s.part((p) => {
    p.rect(3, 11, 10, 2, v[2]);
    p.rrect(2, 12, 12, 9, v[2], 2);
    p.rect(4, 10, 8, 2, v[2]);
    p.shadeShape(v[2], v, { depth: 2, highlight: 1 });
    p.rect(4, 13, 1, 5, 'blue4').rect(5, 13, 1, 6, 'blue3');            // Glanz (VASE_L)
    p.rect(4, 10, 8, 1, v[1]);                                         // Öffnung
  }, v[0]);
  return s;
}

// ===================================================================================== Mitbringsel
// it(lx, ly, lw, lh): logisches Kästchen relativ zum Handpunkt; Bild 2·lw+2 × 2·lh+2, Inhalt ab (1, 1).
function itemBild(lx, ly, lw, lh, fn) {
  const s = new Sprite(2 * lw + 2, 2 * lh + 2);
  fn(s, 1, 1);
  return { s, pivot: { x: 1 - 2 * lx, y: 1 - 2 * ly } };
}

/** Umriss nur außen: Löcher (von außen nicht erreichbare freie Pixel) bleiben durchsichtig. */
function aussenUmriss(s, farbe) {
  const W = s.w, H = s.h, aus = new Uint8Array(W * H), stack = [];
  for (let x = 0; x < W; x++) stack.push([x, 0], [x, H - 1]);
  for (let y = 0; y < H; y++) stack.push([0, y], [W - 1, y]);
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= W || y >= H || aus[y * W + x] || s.get(x, y) !== null) continue;
    aus[y * W + x] = 1;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  const neu = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!aus[y * W + x]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => s.get(x + dx, y + dy) !== null)) neu.push([x, y]);
  }
  for (const [x, y] of neu) s.set(x, y, farbe);
  return s;
}

const ITEMS = {
  brezel: () => itemBild(-2, -3, 5, 3, (s, ox, oy) => {
    s.ascii(['.LLB..LBB.', 'L..BBLB..D', 'L...BB...D', 'BB.B..B.DD', '.BB....DD.', '..BsDDDD..'],
      { L: 'wood3', B: 'wood2', D: 'wood1', s: 'cream3' }, ox, oy);
    aussenUmriss(s, 'wood0');                                 // Löcher bleiben frei
  }),
  ball: () => itemBild(-1, -3, 3, 3, (s, ox, oy) => s.part((p) => {
    p.shadeEllipse(ox + 2.5, oy + 2.5, 2.6, 2.6, R.red);
    p.rect(ox, oy + 2, 6, 2, 'cream3').rect(ox + 3, oy + 3, 3, 1, 'cream1');   // weißes Band
    p.set(ox + 1, oy + 1, 'red4');
  }, 'red0')),
  sticker: () => itemBild(-1, -3, 3, 3, (s, ox, oy) => s.part((p) => p.ascii(
    ['..ab..', '.aaab.', 'awaaab', '.aabb.', '.ab.bc', '.c..c.'],
    { a: 'yellow2', b: 'yellow1', w: 'yellow4', c: 'yellow1' }, ox, oy), 'yellow0')),
  autochen: () => itemBild(-2, -4, 5, 4, (s, ox, oy) => {
    s.part((p) => {
      p.rect(ox + 2, oy + 1, 4, 2, 'red2');                    // Führerhaus R(x-1, y-4, 2, 1)
      p.rect(ox, oy + 2, 10, 4, 'red2');                       // Wagen R(x-2, y-3, 5, 2)
      p.shadeShape('red2', R.red, { depth: 1, highlight: 1 });
      p.rect(ox + 3, oy + 1, 2, 2, 'glass2').set(ox + 3, oy + 1, 'glass4');   // Fenster
      p.rect(ox + 6, oy + 3, 4, 1, 'cream3');                  // Leiter
    }, 'red0');
    s.part((p) => p.rect(ox + 6, oy, 2, 2, 'yellow2').set(ox + 6, oy, 'yellow4'), 'yellow0');   // Blaulicht (gelb)
    for (const wx of [ox, ox + 7]) s.part((p) => p.rect(wx + 1, oy + 5, 2, 2, 'charcoal2').set(wx + 1, oy + 5, 'charcoal4'), 'charcoal0');
  }),
  blumen: () => itemBild(-1, -6, 3, 6, (s, ox, oy) => {
    s.rect(ox + 2, oy + 5, 2, 7, 'leaf1').rect(ox + 2, oy + 5, 1, 7, 'leaf2');   // Stiel R(x, y-3, 1, 3)
    s.set(ox + 1, oy + 8, 'leaf2').set(ox + 4, oy + 7, 'leaf3');
    const b = (x, y, r) => s.part((p) => p.rect(x, y, 2, 3, r[2]).set(x, y, r[3]).set(x + 1, y + 2, r[1]), r[0]);
    b(ox, oy + 2, R.pink);                                     // rosa R(x-1, y-5, 1, 2)
    b(ox + 4, oy + 2, R.yellow);                               // gelb R(x+1, y-5, 1, 2)
    s.part((p) => p.rect(ox + 2, oy, 2, 2, 'red2').set(ox + 2, oy, 'red3'), 'red0');   // rot P(x, y-6)
  }),
  windrad: () => itemBild(-1, -6, 3, 6, (s, ox, oy) => {
    s.part((p) => p.rect(ox + 2, oy + 5, 2, 7, 'wood1').rect(ox + 2, oy + 5, 1, 7, 'wood2'), 'wood0');   // Stab R(x, y-4, 1, 4)
    // vier Flügel um die Nabe: rot oben links, blau oben rechts, grün unten links, rosa unten rechts
    s.part((p) => p.ascii(['RR....', 'rRR.Bb', '.RYYBB', 'GGYYB.', 'Gg.PPp', '....PP'],
      { R: 'red2', r: 'red3', B: 'blue2', b: 'blue3', G: 'green2', g: 'green1', P: 'pink2', p: 'pink1', Y: 'yellow2' }, ox, oy), 'auto');
    s.set(ox + 2, oy + 2, 'yellow4');
  }),
  feder: () => itemBild(-1, -6, 3, 6, (s, ox, oy) => s.part((p) => {
    p.rect(ox + 1, oy + 2, 2, 6, 'pink2').rect(ox + 1, oy + 2, 1, 6, 'pink3');   // linke Fahne R(x-1, y-5, 1, 3)
    p.rect(ox + 3, oy, 2, 8, 'pink2').rect(ox + 4, oy + 1, 1, 7, 'pink1');       // rechte Fahne R(x+1, y-6, 1, 4)
    p.rect(ox + 2, oy, 1, 12, 'pink1');                                          // Kiel R(x, y-6, 1, 6)
    p.set(ox + 2, oy, 'pink3').set(ox + 3, oy, 'pink4');
  }, 'pink0')),
  schaufel: () => itemBild(-1, -6, 3, 6, (s, ox, oy) => {
    // D-Griff oben R(x-1, y-6, 3, 1), Stiel R(x, y-6, 1, 4), Blatt unten R(x-1, y-2, 3, 2)
    s.part((p) => p.ascii(['.wwww.', '.w..w.', '..ww..'], { w: 'walnut2' }, ox, oy).set(ox + 1, oy, 'walnut3'), 'walnut0');
    s.part((p) => p.rect(ox + 2, oy + 3, 2, 5, 'wood2').rect(ox + 2, oy + 3, 1, 5, 'wood3'), 'wood0');
    s.part((p) => p.ascii(['bbbbbb', 'bBBBBd', '.BBBd.', '..Bd..'], { b: 'blue3', B: 'blue2', d: 'blue1' }, ox, oy + 8)
      .set(ox, oy + 8, 'blue4'), 'blue0');
  }),
};

function mehl() {
  const s = new Sprite(4, 3);
  return s.ascii(['.ww.', 'wWWw', '.cc.'], { w: 'cream3', W: 'cream4', c: 'cream2' });
}

// ===================================================================================== Blatt
// plan/04 §2.3: Typ-Ids samt Präfix, „Doppelpunkte im Frame-Namen sind erlaubt“. sheet.mjs (NAME_RE) lässt ':'
// noch nicht zu; bis das im Werkzeug nachgezogen ist, prüft dieser Builder mit ':' (wie bauernhof, buecherei).
const NAME_OK = /^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/;
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (!NAME_OK.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '_'), sprite, opts);   // Größen-, Tag- und Folgeprüfung des Werkzeugs
    this.items[this.items.length - 1].name = name;
    return this;
  }
}
const sheet = new Blatt('berufe');
for (const j of JOBS) sheet.add(`berufe:jobtafel.${j.id}`, tafel(JOBS.indexOf(j), false), { logical: [24, 22] });
for (const j of JOBS) sheet.add(`berufe:jobtafel.${j.id}.hoch`, tafel(JOBS.indexOf(j), true), { logical: [24, 22] });
sheet.add('berufe:blumenvase', vase(), { logical: [8, 11] });

const kleider = [];
for (const [b, [bw, bh]] of Object.entries(RUMPF)) {
  for (const j of JOBS) {
    const st = kleidung(j, bw, bh, false);
    sheet.add(`fig.rumpf.${b}.berufe:${j.id}`, st, { pivot: { x: KM, y: KM } });
    kleider.push({ b, j, sitz: false, s: st });
    if (SITZ_ANDERS.has(j.kleid)) {
      const si = kleidung(j, bw, bh, true);
      sheet.add(`fig.rumpf.${b}.berufe:${j.id}.sitz`, si, { pivot: { x: KM, y: KM } });
      kleider.push({ b, j, sitz: true, s: si });
    }
  }
}
for (let len = 1; len <= 8; len++) sheet.add(`fig.bein.${len}.berufe:werkstatt`, latzBein(len), { pivot: { x: 0, y: 0 } });
sheet.add('fig.abzeichen.berufe:punkt', abzeichen(false), { pivot: { x: 0, y: 0 } });
sheet.add('fig.abzeichen.berufe:stern', abzeichen(true), { pivot: { x: 0, y: 0 } });

const huete = [];
for (const [k, [hw]] of Object.entries(KOPF)) {
  for (const j of JOBS) {
    if (!j.hut) continue;
    const h = hut(j, hw);
    sheet.add(`fig.kopf.${k}.berufe:${j.id}`, h, { pivot: { x: HX + hw, y: HB } });   // Kopfmitte oben
    huete.push({ k, j, s: h });
  }
}

const items = {};
for (const [name, fn] of Object.entries(ITEMS)) {
  const { s, pivot } = fn();
  items[name] = { s, pivot };
  sheet.add(`item.berufe:${name}`, s, { pivot });
}
sheet.add('p.berufe:mehl', mehl(), { pivot: { x: 0, y: 0 } });

sheet.write(artDir(import.meta.url));

// ===================================================================================== Vorschau
if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  sheet.preview(join(dir, 'berufe.png'), { scale: 3, cols: 6 });
  // Figuren-Probe: Kleidung und Hut auf einer einfachen Kern-Figur (wie 41-figuren.js, 2×), stehend und sitzend
  const STUFE = { kleinkind: ['k8', 'b6x4', 7, 3], kind: ['k9', 'b7x5', 8, 4], erwachsen: ['k10', 'b8x8', 9, 6] };
  const figuren = [];
  for (const [stufe, [k, b, hh, lh]] of Object.entries(STUFE)) {
    const [hw] = KOPF[k], [bw, bh] = RUMPF[b];
    for (const j of JOBS) for (const sitz of [false, true]) {
      if (sitz && stufe !== 'erwachsen') continue;
      figuren.push(probe(j, { hw, hh, bw, bh, lh, k, b }, sitz));
    }
  }
  console.log('Figuren:', contactSheet(join(dir, 'berufe-figuren.png'), figuren, { scale: 4, cols: 12, night: false }));
  const gross = [];
  for (let i = 0; i < 8; i++) gross.push(tafel(i, false));
  gross.push(tafel(3, true), vase());
  console.log('Tafel:', contactSheet(join(dir, 'berufe-tafel.png'), gross, { scale: 5, cols: 5, night: false }));
  const kl = Object.values(items).map((i) => i.s);
  kl.push(mehl(), abzeichen(false), abzeichen(true));
  console.log('Dinge:', contactSheet(join(dir, 'berufe-dinge.png'), kl, { scale: 8, cols: 6, night: true }));
}

/** Probe-Figur (nur Vorschau): Beine, Rumpf mit ink-Umriss, Arme, Kopf mit kurzen Haaren, dann Kleidung und Hut. */
function probe(j, m, sitz) {
  const s = new Sprite(48, 64);
  const x = 12, y = 31;                                       // Fußmitte logisch
  const legTop = y - m.lh + (sitz ? 2 : 0), by = legTop - m.bh, bx = x - Math.floor(m.bw / 2);
  const hy = by - m.hh + 1, hx = x - Math.floor(m.hw / 2);
  const P = (lx) => 2 * lx;
  const shirt = 'teal2', pants = 'blue1', skin = 'skin2', hair = 'hairBrown2';
  // Beine
  if (sitz) {
    for (const lx of [bx + 1, bx + m.bw - 3]) s.rect(P(lx), P(legTop), 4, 6, pants).rect(P(lx) - 1, P(legTop + 3), 6, 2, 'ink');
  } else {
    for (const lx of [bx + 1, bx + m.bw - 3]) s.rect(P(lx), P(legTop), 4, 2 * m.lh, pants).rect(P(lx) - 1, P(legTop + m.lh - 1), 6, 2, 'ink');
  }
  // Rumpf
  s.rect(P(bx) - 1, P(by) - 1, 2 * m.bw + 2, 2 * m.bh + 2, 'ink').rect(P(bx), P(by), 2 * m.bw, 2 * m.bh, shirt);
  for (const ax of [bx - 2, bx + m.bw]) s.rect(P(ax), P(by + 1), 4, 2 * (m.bh - 2), shirt).rect(P(ax), P(by + m.bh - 1), 4, 4, skin);
  // Kopf
  s.rect(P(hx) - 1, P(hy) - 1, 2 * m.hw + 2, 2 * m.hh + 2, 'ink').rect(P(hx), P(hy), 2 * m.hw, 2 * m.hh, skin);
  s.rect(P(hx), P(hy - 1), 2 * m.hw, 6, hair).rect(P(hx + 1), P(hy - 2), 2 * m.hw - 4, 2, hair);
  s.eye(P(hx) + 4, P(hy) + 8).eye(P(hx + m.hw) - 6, P(hy) + 8);
  s.rect(P(hx) + 2, P(hy) + 12, 2, 1, 'cheek').rect(P(hx + m.hw) - 4, P(hy) + 12, 2, 1, 'cheek');
  // Kleidung (Latzhose stehend: Beine laufen mit)
  const kl = kleidung(j, m.bw, m.bh, sitz);
  s.blit(kl, P(bx) - KM, P(by) - KM);
  if (j.kleid === 'latzhose' && !sitz) {
    const bein = latzBein(m.lh);
    s.blit(bein, P(bx + 1), P(legTop)).blit(bein, P(bx + m.bw - 3), P(legTop));
  }
  s.blit(abzeichen(j.id === 'praxis' || j.id === 'bau'), P(bx + 1), P(by + 1));
  if (j.hut) s.blit(hut(j, m.hw), P(hx) - HX, P(hy) - HB);
  // Mitbringsel an der rechten Hand
  const it = items[{ baeckerei: 'brezel', laden: 'ball', praxis: 'sticker', feuerwehr: 'autochen', gaertnerei: 'blumen', werkstatt: 'windrad', zoo: 'feder', bau: 'schaufel' }[j.id]];
  s.blit(it.s, P(bx + m.bw) + 2 - it.pivot.x, P(by + m.bh + 1) - it.pivot.y);
  return s;
}
