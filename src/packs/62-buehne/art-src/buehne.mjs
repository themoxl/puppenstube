// HD-Grafik für das Pack „Bühne & Puppentheater“ (src/packs/62-buehne.js), Blatt `buehne`.
// Start: node src/packs/62-buehne/art-src/buehne.mjs [--vorschau]
// Erste Fassung = HD-Nachbau der heutigen fillRect-Bilder (gleiche Silhouette, Farben in Rampenmitte),
// mit Material-Rampen, farbigen Umrissen, Licht von oben links und Augenglanz.
//
// BESTAND (Frame-Name -> Herkunft im Pack). Alle Koordinaten in HD-px (1 logischer px = 2 HD-px).
// Typen
//   buehne:puppentheater            zeichneBude, Vorhang zu (hv 11), ohne Puppen. 64×84, Pivot (2,84):
//                                   Giebel und Spielbrett ragen 1 log. px seitlich über, Giebelstern 2 log. px nach oben
//   buehne:puppentheater.halb       Vorhang halb (offen 0,5 -> hv 7), leere Öffnung mit Sternentuch
//   buehne:puppentheater.offen      Vorhang offen (hv 3)
//   buehne:puppentheater.halb.vorn  nur was VOR den Puppen liegt (ohne Sternentuch, Öffnung durchsichtig):
//   buehne:puppentheater.offen.vorn   Zeichenfolge: Bude.<stufe> -> Puppen (buehne:puppe.*) -> Bude.<stufe>.vorn
//                                   Stufen aus offen = clamp(s.open*3) bzw. 1 bei s._spiel: < 0,25 zu, < 0,75 halb, sonst offen
//   buehne:buehne                   zeichneBuehne, Vorhang zu (k 1, half 18), Rampenlichter aus. 92×80, Pivot (2,80):
//                                   Volant ragt 1 log. px seitlich über
//   buehne:buehne.zu.an             Vorhang zu, Rampenlichter an (Finale)
//   buehne:buehne.halbzu[.an]       k ≈ 2/3 (half 13), ohne Raffband
//   buehne:buehne.halboffen[.an]    k ≈ 1/3 (half 9), mit Raffband (k < 0,5)
//   buehne:buehne.offen[.an]        k 0 (half 4), mit Raffband; an = !!(s._spiel || s.on)
//                                   Stufe aus vorhangZu(s,S): k >= 0,84 zu, >= 0,5 halbzu, >= 0,17 halboffen, sonst offen
//   buehne:buehne.glanz             glowSprite nachts: nur die leuchtenden Rampenlichter (Hook n('glanz'))
//   buehne:scheinwerfer             zeichneLicht, aus, Linse rechts (s._seite !== -1). 20×40
//   buehne:scheinwerfer.links       aus, Linse links (s._seite === -1)
//   buehne:scheinwerfer.<farbe>[.links]   an, farbe = FARBEN[(s.farbe|0)%5 || 1]: 1 warm, 2 rosa, 3 tuerkis, 4 lila
//   buehne:scheinwerfer.glanz.<farbe>[.links]  glowSprite nachts: nur die leuchtende Linse
//   buehne:zuschauerbank            zeichneBank, variant 0 (Kissen rosa). 56×20
//   buehne:zuschauerbank.v1|v2|v3   variant 1 blau, 2 gelb, 3 türkis (ring(s.variant, 4))
//   buehne:puppenkorb               zeichneKorb: Korb mit drei Köpfchen (Drache, Prinzessin, Igel). 32×22
//                                   s.open > 0: Puppe hinter dem Korb -> overlay zeichnet buehne:puppe.* und danach
//                                   buehne:puppenkorb noch einmal darüber
// Teile, die der Code an berechneten Stellen zeichnet
//   buehne:puppe.<kurz>             puppe(i, x, y, false): große Handpuppe (Kopf 7×6 + Körper 7×6), kurz = drache,
//                                   prinzessin, froschkoenig, oma, igel. 22×34, Pivot (4,10) = (x, y) Kopf oben links
//   buehne:puppe.<kurz>.mund        puppe(i, x, y, true): Mund offen (Sprechen, Winken)
//   buehne:blase                    blase(A, bx, by, nr): Bildblase 13×12 + Zipfel. 26×26, Pivot (2,2) = (bx, by);
//                                   das Bild icon.buehne:bild_<b> liegt bei (bx+2, by+1)
// Hand-Dinge (items, 02 §4.20)
//   item.buehne:<kurz>              mini(i, x, y): kleine Handpuppe an der Hand. 16×22, Pivot (4,18) = Handpunkt (x, y)
//                                   (auch Overlay der Pose buehne:handpuppe mit Korb-Puppe)
// Posen
//   pose.buehne:auftritt.over.zaubern  overlay ZAUBERN: Zauberstab mit Stern an F.handR. 12×18, Pivot (4,16)
//   pose.buehne:auftritt.over.singen   overlay SINGEN: Mikrofon an F.handR. 8×12, Pivot (2,8)
//   (buehne:puppenspielen hidden, buehne:sitzschauen, buehne:verbeugung: nur Arme/Wippen, keine Bilder)
// Partikel
//   p.buehne:konfetti.<farbe>.<0|1>  particles[KONFETTI]: Farbe KONF[floor(seed*6)] = rot, gelb, blau, rosa, gruen,
//                                   lila; Frame f = floor(t*8 + seed*8) % 2 (0 hochkant 1×2, 1 quer 2×1).
//                                   Tag p.buehne:konfetti.<farbe>. 4×4, Pivot (0,0) = (x, y) wie A.R(x, y, …)
// Symbole (icons, 7×7 -> 14×14)
//   icon.buehne:vorhang             VORHANG_ICON
//   icon.buehne:bild_<b>            BILD[b] für herz, stern, blume, note, krone, kuchen, sonne, mond, ball, geschenk
//                                   (Bildblasen und Rad)
// Bleibt Code: Lichtkegel (kegel, Alpha), Glanz-Schimmer (Alpha), Puppen-Hüpfen und Vorhang-Fahrt (Versätze),
//   Klatschen/Verbeugen (Arme, Wippen). Keine charLayers, species, looks, faces, Orte.
import { Sprite, RAMPS, hd } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const WOOD = RAMPS.wood, RED = RAMPS.red, GOLD = RAMPS.yellow, BLUE = RAMPS.blue;
const STEEL = RAMPS.steel, CHAR = RAMPS.charcoal, LIL = RAMPS.lilac, LAV = RAMPS.lavender;
const GREEN = RAMPS.green, PINK = RAMPS.pink, WAL = RAMPS.walnut, BIRCH = RAMPS.birch;
const FACE = RAMPS.skinPale, BLOND = RAMPS.hairBlond, GREY = RAMPS.hairGrey, CREAM = RAMPS.cream;

// ---------------------------------------------------------------- Helfer

/**
 * Kiste genau im Rechteck (x, y, w, h) wie box() im Spiel: Umriss innen (ramp[0] oder oc),
 * Grund ramp[base], Licht oben/links, Schatten unten/rechts, ein Glanzpunkt oben links.
 */
function kiste(s, x, y, w, h, ramp, { base = 2, r = 0, light = 1, dark = 1, gloss = true, oc = null, fn = null } = {}) {
  const b = ramp[base];
  s.part((p) => {
    p.rrect(x + 1, y + 1, w - 2, h - 2, b, r);
    p.shadeShape(b, ramp, { depth: dark, highlight: light, min: 1 });
    if (gloss) p.set(x + 1 + Math.max(1, r), y + 1, ramp[Math.min(4, base + 2)]);
    if (fn) fn(p);
  }, oc || ramp[0]);
  return s;
}

/** Freundliches Auge 2×3 mit Glanz oben links (Blick nach rechts: Glanz links oben). */
function auge(s, x, y, h = 3) {
  s.rect(x, y, 2, h, 'eye');
  s.set(x, y, 'eyeHi');
}

/** Kleiner 4-Strahl-Stern (Plus mit hellem Kern). */
function sternchen(s, x, y, arm, kern, size = 1) {
  s.sparkle(x, y, kern, size, arm);
}

/** Fünfzackiger Stern als Vieleck (für Giebel, Zauberstab, Symbol). */
function sternPoly(cx, cy, ro, ri, rot = -Math.PI / 2, n = 5) {
  const pts = [];
  for (let i = 0; i < 2 * n; i++) {
    const a = rot + (i * Math.PI) / n, rr = i % 2 ? ri : ro;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return pts;
}

/**
 * Bühnenvorhang (Hälfte) mit Falten, Licht von links. seite 'L' hängt am linken Rand, 'R' am rechten.
 * tie = Zeile des Raffbands (relativ) oder null. kante = 'dunkel' (Bude) oder 'licht' (Bühne).
 */
function vorhang(s, x0, y0, W, H, seite, { tie = null, kante = 'dunkel' } = {}) {
  const p = new Sprite(s.w, s.h);
  const pinch = Math.max(4, Math.round(W * 0.5));
  const sm = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
  const breite = (r) => {
    if (tie == null) return W;
    if (r <= tie) return Math.round(W - (W - pinch) * sm((r - tie * 0.2) / (tie * 0.8)));
    return Math.round(pinch + (W - pinch) * sm((r - tie) / ((H - tie) * 0.9)));
  };
  const X = (c) => (seite === 'L' ? x0 + c : x0 + W - 1 - c);   // c von der Außenkante gezählt
  for (let r = 0; r < H; r++) {
    const w = breite(r), y = y0 + r;
    for (let c = 0; c < w; c++) p.set(X(c), y, RED[2]);
    // Falten: alle 6 px eine Rille (zum Raffband hin gestaucht), Licht von links: links der Rille
    // Schatten, rechts davon die Lichtkante der nächsten Falte
    for (let k = 0; k * 6 + 4 < W - 2; k++) {
      const xd = X(Math.round(((k * 6 + 4) * (w - 1)) / (W - 1)));
      p.set(xd, y, RED[0]);
      if (p.get(xd - 1, y) === RED[2]) p.set(xd - 1, y, RED[1]);
      if (p.get(xd + 1, y) === RED[2]) p.set(xd + 1, y, RED[3]);
    }
    if (r >= H - 2) for (let c = 0; c < w; c++) p.set(X(c), y, r === H - 1 ? RED[0] : RED[1]);   // Saum
    p.set(X(w - 1), y, RED[0]);                                                                     // Innenkante
    if (kante === 'licht' && w > 3 && r < H - 2) p.set(X(w - 2), y, RED[3]);
  }
  if (tie != null) {
    const w = breite(tie);
    for (let c = 0; c < w; c++) {
      const x = seite === 'L' ? x0 + c : x0 + W - 1 - c;
      p.set(x, y0 + tie - 1, GOLD[0]).set(x, y0 + tie, c < 2 ? GOLD[3] : GOLD[2]).set(x, y0 + tie + 1, GOLD[1]).set(x, y0 + tie + 2, GOLD[0]);
    }
    // Quaste an der Innenkante
    const qx = seite === 'L' ? x0 + w - 1 : x0 + W - w;
    p.rect(qx, y0 + tie + 3, 1, 3, GOLD[1]).set(qx, y0 + tie + 6, GOLD[0]);
  }
  s.blit(p);
}

// ---------------------------------------------------------------- Puppentheater (30×40)
// Frame 64×84, Ursprung logisch (x-1, y-2) -> HD-x = 2·lx + 2, HD-y = 2·ly + 4. Pivot (2, 84).
const BX = (lx) => 2 * lx + 2, BY = (ly) => 2 * ly + 4;
const BUDE_PIVOT = { x: 2, y: 84 };

function bude(hv, { tuch = true, pfosten = true } = {}) {
  const s = new Sprite(64, 84);
  // Pfosten box(0,5,4,35) und box(26,5,4,35)
  if (pfosten) {
    for (const lx of [0, 26]) {
      kiste(s, BX(lx), BY(5), 8, 70, WOOD, {
        fn: (p) => { p.rect(BX(lx) + 4, BY(5) + 20, 1, 6, WOOD[1]).rect(BX(lx) + 3, BY(5) + 44, 1, 5, WOOD[1]); },
      });
    }
  }
  // Sternentuch R(4,6,22,16)
  if (tuch) {
    const x = BX(4), y = BY(6);
    s.rect(x, y, 44, 32, LAV[0]);
    s.rect(x, y, 44, 3, LIL[0]);
    sternchen(s, BX(9), BY(9), GOLD[1], GOLD[3]);
    sternchen(s, BX(20) + 1, BY(11), GOLD[1], GOLD[3]);
    s.set(BX(14), BY(13), LAV[2]).set(BX(23), BY(8), LAV[2]).set(BX(6), BY(14), LAV[2]);
  }
  // Vorhänge: links (4,6,hv,16), rechts (26-hv,6,hv,16); Innenkante dunkel
  vorhang(s, BX(4), BY(6), 2 * hv, 32, 'L');
  vorhang(s, BX(26 - hv), BY(6), 2 * hv, 32, 'R');
  // Giebel box(-1,0,32,7) mit heller Leiste (R(0,1,w,1)) und goldenen Zacken (R(1+i*5,6,3,1))
  kiste(s, 0, BY(0), 64, 14, RED, {
    fn: (p) => {
      p.rect(2, BY(1), 60, 2, RED[3]).rect(4, BY(1), 6, 1, RED[4]);
      p.rect(2, BY(4), 60, 1, GOLD[1]).rect(2, BY(4) + 1, 60, 1, GOLD[2]);   // Goldkordel
    },
  });
  for (let i = 0; i < 6; i++) {
    const x = BX(1 + i * 5);
    s.rect(x, BY(6), 6, 2, GOLD[2]).set(x, BY(6), GOLD[3]).rect(x + 5, BY(6), 1, 2, GOLD[1]);
    s.rect(x + 1, BY(7), 4, 1, GOLD[1]).rect(x + 2, BY(7) + 1, 2, 1, GOLD[0]);
  }
  // Giebelstern R(14,-2,2,2)
  s.part((p) => {
    p.poly(sternPoly(32, 3.5, 3.9, 1.3, -Math.PI / 2, 4), GOLD[2]);
    p.set(31, 3, GOLD[4]).set(32, 4, GOLD[1]);
  }, GOLD[0]);
  // Spielbrett box(-1,22,32,3) in Hellholz
  kiste(s, 0, BY(22), 64, 6, WOOD, { base: 3, fn: (p) => { p.rect(1, BY(22) + 4, 62, 1, WOOD[2]); } });
  // Vorderwand box(1,25,28,15) blau mit heller Leiste, dunklem Sockel und drei Goldsternen
  kiste(s, BX(1), BY(25), 56, 30, BLUE, {
    light: 2,
    fn: (p) => {
      const x = BX(1), y = BY(25);
      p.rect(x + 4, y + 5, 48, 1, BLUE[1]).rect(x + 4, y + 21, 48, 1, BLUE[3]);   // Zierleiste innen
      p.rect(x + 4, y + 5, 1, 17, BLUE[1]).rect(x + 51, y + 5, 1, 17, BLUE[3]);
      p.rect(x + 1, y + 24, 54, 4, BLUE[1]).rect(x + 1, y + 24, 54, 1, BLUE[0]);   // Sockel (FRONT_D)
    },
  });
  for (let k = 0; k < 3; k++) {
    const cx = 2 * (7 + k * 8) + 3, cy = 2 * (31 + (k % 2) * 3) + 5;
    s.part((p) => {
      p.poly(sternPoly(cx + 0.5, cy + 0.5, 4.6, 1.5, -Math.PI / 2, 4), GOLD[2]);
      p.set(cx, cy, GOLD[4]).set(cx, cy - 1, GOLD[3]).set(cx - 1, cy, GOLD[3]);
      p.set(cx + 1, cy + 1, GOLD[1]).set(cx + 1, cy + 2, GOLD[1]).set(cx + 2, cy + 1, GOLD[1]);
    }, GOLD[0]);
  }
  return s;
}

// ---------------------------------------------------------------- Puppen (puppe, mini)
// Große Puppe: Frame 22×34, Ursprung logisch (x-2, y-5), Kopf oben links (x, y) = HD (4, 10).
const PUPPEN = [
  { kurz: 'drache', kopf: GREEN, kleid: GREEN, hand: LIL },
  { kurz: 'prinzessin', kopf: FACE, kleid: PINK, hand: FACE },
  { kurz: 'froschkoenig', kopf: GREEN, kleid: RED, hand: GREEN },
  { kurz: 'oma', kopf: FACE, kleid: LIL, hand: FACE },
  { kurz: 'igel', kopf: BIRCH, kleid: WAL, hand: BIRCH },
];
const KOPF_BASE = { drache: 2, prinzessin: 2, froschkoenig: 2, oma: 2, igel: 3 };

function krone(s, x, y, w) {
  // Goldkrone: Band (w×2) mit drei Zacken darüber, roter Stein
  s.part((p) => {
    p.rect(x, y + 2, w, 3, GOLD[2]).rect(x, y + 2, w, 1, GOLD[3]).rect(x, y + 4, w, 1, GOLD[1]);
    for (const zx of [x, x + (w >> 1) - 1, x + w - 2]) p.rect(zx, y, 2, 2, GOLD[2]).set(zx, y, GOLD[3]);
    p.set(x + (w >> 1) - 1, y + 3, RED[2]).set(x + (w >> 1), y + 3, RED[1]);
  }, GOLD[0]);
}

function puppe(i, mund) {
  const P = PUPPEN[i], s = new Sprite(22, 34), ox = 4, oy = 10;
  const kb = KOPF_BASE[P.kurz];
  // Haare hinten (Prinzessin: lange Haare seitlich R(x-1,y+1,1,5) / R(x+7,y+1,1,5))
  if (i === 1) {
    s.part((p) => {
      p.rrect(ox - 2, oy + 1, 18, 13, BLOND[2], 2);
      p.rect(ox - 2, oy + 9, 2, 4, BLOND[1]).rect(ox + 14, oy + 9, 2, 4, BLOND[1]);
    }, BLOND[0]);
  }
  // Körper box(x, y+6, 7, 6): Handschuh-Puppe, Hände P(x-1,y+8) / P(x+7,y+8)
  for (const hx of [ox - 3, ox + 13]) {
    s.part((p) => {
      p.rrect(hx + 1, oy + 15, 3, 4, P.hand[i === 0 ? 3 : 2], 1);
      p.set(hx + 1, oy + 15, P.hand[i === 0 ? 4 : 3]);
    }, P.hand[0]);
  }
  kiste(s, ox, oy + 11, 14, 13, P.kleid, {
    r: 1,
    dark: 2,
    fn: (p) => {
      const K = P.kleid;
      if (i === 0) {                                   // heller Bauch R(x+2,y+7,3,4) mit Schuppen
        p.rrect(ox + 4, oy + 13, 6, 9, GOLD[3], 1);
        p.rect(ox + 5, oy + 15, 4, 1, GOLD[2]).rect(ox + 5, oy + 18, 4, 1, GOLD[2]);
      } else if (i === 1) {                            // Prinzessin: Mieder und Spitzen
        p.rect(ox + 4, oy + 13, 6, 2, K[3]).rect(ox + 5, oy + 15, 4, 1, K[3]).rect(ox + 6, oy + 16, 2, 1, K[3]);
        p.set(ox + 3, oy + 21, K[4]).set(ox + 6, oy + 21, K[4]).set(ox + 9, oy + 21, K[4]);
      } else if (i === 2) {                            // Froschkönig: goldener Kragen
        p.rect(ox + 4, oy + 13, 6, 2, GOLD[2]).set(ox + 4, oy + 13, GOLD[3]).rect(ox + 5, oy + 15, 4, 1, GOLD[1]);
        p.set(ox + 6, oy + 18, GOLD[2]).set(ox + 7, oy + 19, GOLD[2]);
      } else if (i === 3) {                            // Oma: heller Kragen, weiße Tupfen P(x+1,y+9) / P(x+5,y+9)
        p.rect(ox + 4, oy + 13, 6, 2, K[3]).rect(ox + 5, oy + 15, 4, 1, K[3]);
        p.rect(ox + 2, oy + 18, 2, 2, CREAM[3]).rect(ox + 10, oy + 18, 2, 2, CREAM[3]).rect(ox + 6, oy + 20, 2, 1, CREAM[3]);
      } else {                                         // Igel: heller Latz
        p.rect(ox + 4, oy + 13, 6, 2, K[3]).rect(ox + 5, oy + 15, 4, 1, K[3]);
      }
    },
  });
  // Kopf box(x, y, 7, 6)
  const KR = P.kopf;
  // Froschkönig: Augenhügel box(x,y-2,3,3) / box(x+4,y-2,3,3) hinter dem Kopf
  if (i === 2) {
    for (const bx of [ox, ox + 8]) {
      s.part((p) => {
        p.ellipse(bx + 2.5, oy - 1, 2.5, 2.5, KR[2]);
        p.shadeShape(KR[2], KR, { depth: 1, highlight: 1 });
      }, KR[0]);
    }
  }
  s.part((p) => {
    p.rrect(ox + 1, oy + 1, 12, 10, KR[kb], 2);
    p.shadeShape(KR[kb], KR, { depth: 1, highlight: 1 });
    p.set(ox + 3, oy + 1, KR[Math.min(4, kb + 2)]);
  }, KR[0]);
  // Gesicht
  let ey = oy + 4;
  if (i === 0) {
    // Drache: helle Schnauze R(x+2,y+4,3,1), Hörnchen P(x+1,y-1) / P(x+5,y-1)
    s.part((p) => {
      p.rrect(ox + 3, oy + 7, 8, 4, KR[3], 1);
      p.set(ox + 5, oy + 8, KR[1]).set(ox + 8, oy + 8, KR[1]);
    }, null);
    for (const hx of [ox + 2, ox + 8]) {
      s.part((p) => {
        p.poly([[hx, oy + 1], [hx + 4, oy + 1], [hx + 2, oy - 3.5]], GOLD[3]);
        p.set(hx + 1, oy - 1, GOLD[4]).set(hx + 1, oy, GOLD[4]).set(hx + 3, oy, GOLD[2]);
      }, GOLD[0]);
    }
  } else if (i === 1) {
    // Prinzessin: Pony R(x+1,y+1,5,1), Krone R(x+1,y-1,5,1) mit drei Zacken
    s.part((p) => {
      p.rect(ox + 1, oy + 1, 12, 2, BLOND[2]).rect(ox + 1, oy + 3, 3, 1, BLOND[2]).rect(ox + 10, oy + 3, 3, 1, BLOND[2]);
      p.rect(ox + 2, oy + 1, 4, 1, BLOND[3]);
      p.set(ox + 6, oy + 3, BLOND[1]);
    }, null);
    krone(s, ox + 2, oy - 5, 10);
    ey = oy + 5;
  } else if (i === 2) {
    krone(s, ox + 4, oy - 8, 6);
    ey = oy - 2;
  } else if (i === 3) {
    // Oma: grauer Dutt R(x+2,y-2,3,2) und Pony R(x+1,y+1,5,1)
    s.part((p) => {
      p.ellipse(ox + 6.5, oy - 1.5, 3.5, 2.5, GREY[3]);
      p.shadeShape(GREY[3], GREY, { depth: 1, highlight: 1 });
      p.set(ox + 5, oy - 3, GREY[4]);
    }, GREY[0]);
    s.part((p) => {
      p.rect(ox + 1, oy + 1, 12, 2, GREY[3]).rect(ox + 1, oy + 3, 2, 1, GREY[3]).rect(ox + 11, oy + 3, 2, 1, GREY[3]);
      p.rect(ox + 2, oy + 1, 5, 1, GREY[4]).set(ox + 7, oy + 2, GREY[2]);
    }, null);
    ey = oy + 5;
  } else {
    // Igel: Stacheln rundherum R(x-1,y-1,9,2), Spitzen, Seiten; Stupsnase P(x+3,y+3)
    s.part((p) => {
      const pts = [[-1, 9], [-4, 7], [-1.5, 5.5], [-4, 3], [-1, 1.5], [-2.5, -2.5], [1.5, -1], [2, -4.5], [5, -1.5],
        [6.5, -5.5], [8, -1.5], [11, -4.5], [11.5, -1], [15.5, -2.5], [14, 1.5], [17, 3], [14.5, 5.5], [17, 7], [14, 9],
        [12.6, 8], [12.4, 3], [9.5, 2.6], [6.5, 1.8], [3.5, 2.6], [0.6, 3], [0.4, 8]].map(([px, py]) => [ox + px, oy + py]);
      p.poly(pts, WAL[2]);
      p.shadeShape(WAL[2], WAL, { depth: 1, highlight: 1 });
      for (const [sx, sy] of [[-2, 3], [-1, -1], [2, -3], [6, -4], [10, -3], [14, -1], [15, 3], [-2, 7], [15, 7]]) p.set(ox + sx, oy + sy, WAL[4]);
      for (const [sx, sy] of [[4, 0], [8, 0], [0, 2], [13, 2]]) p.set(ox + sx, oy + sy, WAL[1]);
    }, WAL[0]);
    ey = oy + 4;   // Augen unter dem Stachel-Pony
  }
  // Augen (Frosch in den Hügeln), Bäckchen P(x+1,y+4) / P(x+5,y+4), Mund
  const ex = i === 2 ? [ox + 2, ox + 10] : [ox + 4, ox + 8];
  for (const x of ex) auge(s, x, ey, 3);
  const cy = i === 2 ? oy + 6 : oy + 8;
  s.rect(ox + 2, cy, 2, 2, 'cheek').rect(ox + 10, cy, 2, 2, 'cheek');
  if (i === 4) s.rect(ox + 6, oy + 7, 2, 2, WAL[0]).set(ox + 6, oy + 7, WAL[3]);   // Stupsnase
  const my = oy + 9;
  if (mund) {
    s.rect(ox + 5, my - 1, 4, 2, 'mouth').rect(ox + 6, my + 1, 2, 1, 'mouth');
    s.rect(ox + 6, my, 2, 1, RED[3]);
  } else if (i === 2) {
    s.rect(ox + 4, oy + 8, 6, 1, GREEN[0]).set(ox + 3, oy + 7, GREEN[0]).set(ox + 10, oy + 7, GREEN[0]);   // breites Froschlächeln
  } else {
    const mc = i === 0 ? GREEN[0] : 'inkSoft';
    s.set(ox + 5, my, mc).rect(ox + 6, my + 1, 2, 1, mc).set(ox + 8, my, mc);
  }
  return s;
}

// Kleine Handpuppe (Hand-Ding): Frame 16×22, Ursprung logisch (x-2, y-9), Handpunkt (x, y) = HD (4, 18)
function mini(i) {
  const P = PUPPEN[i], s = new Sprite(16, 22);
  const KR = P.kopf, kb = KOPF_BASE[P.kurz];
  if (i === 1) s.part((p) => { p.rrect(2, 7, 10, 10, BLOND[2], 2); p.rect(2, 13, 2, 3, BLOND[1]).rect(10, 13, 2, 3, BLOND[1]); }, BLOND[0]);
  // Körper R(x-1, y-1, 5, 3)
  kiste(s, 2, 15, 10, 7, P.kleid, {
    fn: (p) => {
      if (i === 0) p.rect(5, 16, 4, 4, GOLD[3]);
      else if (i === 2) p.rect(5, 16, 4, 1, GOLD[2]);
      else if (i === 3) p.set(4, 18, CREAM[3]).set(9, 18, CREAM[3]);
      else p.rect(5, 16, 4, 1, P.kleid[3]);
    },
  });
  if (i === 2) for (const bx of [2, 8]) s.part((p) => { p.ellipse(bx + 2, 7, 1.5, 1.5, KR[2]); }, KR[0]);
  // Kopf box(x-1, y-6, 5, 5)
  s.part((p) => {
    p.rrect(3, 7, 8, 8, KR[kb], 2);
    p.shadeShape(KR[kb], KR, { depth: 1, highlight: 1 });
    p.set(4, 8, KR[Math.min(4, kb + 2)]);
  }, KR[0]);
  if (i === 0) {
    for (const hx of [3, 8]) s.part((p) => { p.poly([[hx, 7.5], [hx + 3, 7.5], [hx + 1.5, 3.5]], GOLD[3]); p.set(hx + 1, 6, GOLD[4]); }, GOLD[0]);
    s.rect(5, 12, 4, 2, KR[3]);
  } else if (i === 1) {
    s.rect(3, 7, 8, 1, BLOND[2]).rect(3, 8, 2, 1, BLOND[2]).rect(9, 8, 2, 1, BLOND[2]);
    s.part((p) => { p.rect(3, 4, 8, 2, GOLD[2]).rect(3, 3, 2, 1, GOLD[2]).rect(6, 2, 2, 2, GOLD[2]).rect(9, 3, 2, 1, GOLD[2]).set(6, 2, GOLD[3]).set(7, 5, RED[2]); }, GOLD[0]);
  } else if (i === 2) {
    s.part((p) => { p.rect(5, 4, 4, 2, GOLD[2]).set(5, 3, GOLD[2]).set(8, 3, GOLD[2]).set(5, 4, GOLD[3]); }, GOLD[0]);
  } else if (i === 3) {
    s.part((p) => { p.ellipse(7, 4, 2.5, 1.8, GREY[3]); p.set(6, 3, GREY[4]); }, GREY[0]);
    s.rect(4, 7, 6, 1, GREY[3]);
  } else {
    s.part((p) => {
      p.poly([[2, 12.5], [0.5, 10.5], [2.2, 9], [0.6, 6.5], [3, 6.2], [2.5, 3.2], [5, 4.8], [7, 1.8], [9, 4.8], [11.5, 3.2],
        [11, 6.2], [13.4, 6.5], [11.8, 9], [13.5, 10.5], [12, 12.5], [11, 8.4], [9, 7.6], [7, 8.2], [5, 7.6], [3, 8.4]], WAL[2]);
      p.set(3, 4, WAL[4]).set(7, 3, WAL[4]).set(1, 7, WAL[4]).set(5, 6, WAL[1]).set(9, 6, WAL[1]);
    }, WAL[0]);
  }
  // Augen P(x, y-4) / P(x+2, y-4), Mund
  const ey = i === 2 ? 9 : 10;
  for (const x of [4, 8]) { s.rect(x + 1, ey, 1, 2, 'eye'); s.set(x + 1, ey, 'eyeHi'); s.set(x + 1, ey + 2, 'eye'); }
  s.set(4, 12, 'cheek').set(9, 12, 'cheek');
  if (i === 2) s.rect(5, 13, 4, 1, GREEN[0]);
  else if (i === 4) s.rect(6, 12, 2, 1, WAL[0]).set(6, 13, 'inkSoft').set(7, 13, 'inkSoft');
  else s.rect(6, 13, 2, 1, i === 0 ? GREEN[0] : 'inkSoft');
  return s;
}

// ---------------------------------------------------------------- Bühne (44×40)
// Frame 92×80, Ursprung logisch (x-1, y) -> HD-x = 2·lx + 2. Pivot (2, 80).
const SX = (lx) => 2 * lx + 2;
const BUEHNE_PIVOT = { x: 2, y: 80 };
const STUFEN = { offen: 4, halboffen: 9, halbzu: 13, zu: 18 };   // half = round(4 + k·14)

function lampe(s, x, y, an) {
  // Rampenlicht (5+8i, fl+2) 2×2 -> 4×4: Kuppel auf dunklem Sockel
  const T = an ? [RAMPS.lamp[0], RAMPS.lamp[2], RAMPS.lamp[4], 'glint'] : [STEEL[1], STEEL[2], STEEL[3], STEEL[4]];
  s.rect(x + 1, y, 2, 1, T[1]).rect(x, y + 1, 4, 2, T[1]);
  s.set(x + 1, y + 1, T[3]).set(x + 2, y, T[2]).rect(x + 3, y + 1, 1, 2, T[0]).rect(x + 1, y + 2, 2, 1, T[an ? 2 : 0]);
  s.rect(x - 1, y + 3, 6, 2, CHAR[2]).rect(x, y + 3, 4, 1, CHAR[3]);
}

function buehne(stufe, an) {
  const s = new Sprite(92, 80), half = STUFEN[stufe];
  const fl = 64;                                         // y + h - 8
  // Kulisse R(3,5,38,27) mit Sternen P(9,11) P(22,9) P(34,14)
  s.rect(SX(3), 10, 76, 54, LAV[0]);
  s.rect(SX(3), 10, 76, 2, LIL[0]).dither(SX(3), 12, 76, 2, LIL[0], { only: LAV[0] });
  s.dither(SX(3), 60, 76, 2, LIL[0], { only: LAV[0] });
  s.rect(SX(3), 62, 76, 2, LIL[0]);
  sternchen(s, SX(9), 22, GOLD[1], GOLD[3]);
  sternchen(s, SX(22), 18, GOLD[1], GOLD[3], 2);
  sternchen(s, SX(34), 28, GOLD[1], GOLD[3]);
  s.set(SX(15), 34, LAV[2]).set(SX(29), 40, LAV[2]).set(SX(12), 46, LAV[2]).set(SX(37), 20, LAV[2]);
  // Säulen box(0,3,4,29) / box(40,3,4,29) in Dunkelrot mit Lichtstreifen, Goldfuß
  for (const lx of [0, 40]) {
    const x = SX(lx);
    kiste(s, x, 6, 8, 58, RED, {
      base: 1,
      fn: (p) => {
        p.rect(x + 2, 7, 2, 56, RED[2]).rect(x + 2, 7, 1, 56, RED[3]).rect(x + 6, 7, 1, 56, RED[0]);
        p.rect(x + 1, 56, 6, 2, GOLD[2]).rect(x + 1, 58, 6, 1, GOLD[1]).set(x + 1, 56, GOLD[3]);
        p.rect(x + 1, 14, 6, 1, GOLD[1]).rect(x + 1, 13, 6, 1, GOLD[2]);
      },
    });
  }
  // Vorhanghälften (x+4, y+6, half, fl-y-6), Raffband bei y+18, solange k < 0,5
  const tie = half <= 9 ? 36 - 12 : null;
  vorhang(s, SX(4), 12, 2 * half, 52, 'L', { tie, kante: 'licht' });
  vorhang(s, SX(40 - half), 12, 2 * half, 52, 'R', { tie, kante: 'licht' });
  // Volant box(-1,0,46,6) mit heller Leiste R(0,1,w,1) und goldenen Zacken R(3+i*6, 6, 3, 1)
  kiste(s, 0, 0, 92, 12, RED, {
    fn: (p) => {
      p.rect(2, 2, 88, 2, RED[3]).rect(4, 2, 8, 1, RED[4]);
      p.rect(1, 8, 90, 1, GOLD[1]).rect(1, 9, 90, 1, GOLD[2]);
      for (let i = 0; i < 8; i++) p.rect(6 + i * 11, 5, 2, 2, GOLD[2]).set(6 + i * 11, 5, GOLD[3]);
    },
  });
  for (let i = 0; i < 7; i++) {
    const x = SX(3 + i * 6);
    s.rect(x, 12, 6, 2, GOLD[2]).set(x, 12, GOLD[3]).rect(x + 5, 12, 1, 2, GOLD[1]);
    s.rect(x + 1, 14, 4, 1, GOLD[1]).rect(x + 2, 15, 2, 1, GOLD[0]);
  }
  // Podest box(0,32,44,8): Lichtkante R(1,33,42,1), dunkle Fuge R(1,37,42,1), Bretterfugen
  kiste(s, SX(0), fl, 88, 16, WOOD, {
    fn: (p) => {
      p.rect(SX(1), fl + 1, 84, 1, WOOD[4]).rect(SX(1), fl + 2, 84, 2, WOOD[3]);
      p.rect(SX(1), fl + 10, 84, 2, WOOD[1]);
      for (const bx of [24, 50, 72]) p.rect(bx, fl + 12, 1, 3, WOOD[1]);
      for (const bx of [14, 40, 62]) p.rect(bx, fl + 4, 1, 6, WOOD[1]);
    },
  });
  // Rampenlichter (5+8i, fl+2) 2×2
  for (let i = 0; i < 5; i++) lampe(s, SX(5 + i * 8), fl + 4, an);
  return s;
}

function buehneGlanz() {
  const s = new Sprite(92, 80);
  for (let i = 0; i < 5; i++) {
    const x = SX(5 + i * 8), y = 68;
    s.rect(x + 1, y, 2, 1, RAMPS.lamp[3]).rect(x, y + 1, 4, 2, RAMPS.lamp[3]);
    s.set(x + 1, y + 1, 'eyeHi').set(x + 2, y, RAMPS.lamp[4]).rect(x + 3, y + 1, 1, 2, RAMPS.lamp[1]).rect(x + 1, y + 2, 2, 1, RAMPS.lamp[4]);
  }
  return s;
}

// ---------------------------------------------------------------- Scheinwerfer (10×20)
// FARBEN: 0 aus (Glas), 1 warm, 2 rosa, 3 türkis, 4 lila -> [Rand, Grund, Glanz]
const LINSE = {
  aus: [RAMPS.glass[1], RAMPS.glass[2], RAMPS.glass[4]],
  warm: [RAMPS.lamp[1], RAMPS.lamp[2], RAMPS.lamp[4]],
  rosa: [PINK[2], PINK[3], PINK[4]],
  tuerkis: [RAMPS.teal[2], RAMPS.teal[3], RAMPS.teal[4]],
  lila: [LIL[2], LIL[3], LIL[4]],
};

function linse(s, links, L) {
  const lx = links ? 0 : 18;
  s.rect(lx, 5, 2, 8, L[1]);
  s.set(links ? 1 : 18, 6, L[2]).set(links ? 1 : 18, 7, L[2]).set(links ? 0 : 19, 6, L[2]);
  s.rect(links ? 0 : 19, 11, 1, 2, L[0]);
}

function scheinwerfer(farbe, links) {
  const s = hd(10, 20);
  const mx = (x, w = 1) => (links ? 20 - x - w : x);       // spiegeln, Licht bleibt oben links
  // Stativ: Beine R(1,17,2,1) / R(7,17,2,1), Füße R(0,18,2,2) R(8,18,2,2) R(4,18,2,2)
  s.part((p) => {
    p.thickLine(9.5, 30, 3, 35.5, 0.6, STEEL[1]);
    p.thickLine(10.5, 30, 17, 35.5, 0.6, STEEL[1]);
  }, STEEL[0]);
  for (const fx of [0, 8, 16]) kiste(s, fx, 36, 4, 4, CHAR, { base: 2, gloss: false });
  // Stange R(4,8,2,10)
  kiste(s, 8, 15, 4, 22, STEEL, { base: 1, gloss: false, fn: (p) => { p.rect(9, 16, 1, 20, STEEL[3]); } });
  // Bügel (Gabel) um den Kopf
  s.part((p) => {
    p.rect(3, 16, 14, 2, STEEL[1]).rect(3, 9, 2, 8, STEEL[1]).rect(15, 9, 2, 8, STEEL[1]);
    p.rect(3, 16, 14, 1, STEEL[2]);
  }, STEEL[0]);
  // Griff oben R(3,0,4,1)
  s.part((p) => { p.rect(mx(7, 6), 0, 6, 1, STEEL[1]).rect(mx(7), 1, 1, 2, STEEL[1]).rect(mx(12), 1, 1, 2, STEEL[1]); }, null);
  // Gehäuse box(1,1,7,7) (links: box(2,1,7,7)) mit Kühlrippen hinten
  const gx = links ? 4 : 2;
  kiste(s, gx, 2, 14, 14, STEEL, {
    base: 1, r: 2, dark: 1,
    fn: (p) => {
      p.rect(gx + 2, 4, 10, 2, STEEL[2]).rect(gx + 3, 4, 4, 1, STEEL[3]);
      const rx = links ? gx + 9 : gx + 2;
      for (let k = 0; k < 3; k++) p.rect(rx + k * 2 - (links ? 0 : 0), 7, 1, 6, STEEL[0]);
      p.set(gx + 3, 4, STEEL[4]);
    },
  });
  // Linsenring R(8,2,2,5) (ink) und Linse R(9,3,1,3)
  s.part((p) => {
    p.rect(mx(16, 3), 4, 3, 10, CHAR[2]).rect(mx(16), 4, 1, 10, CHAR[3]);
    p.rect(mx(19), 5, 1, 8, CHAR[2]);
  }, null);
  s.rect(mx(15), 3, 1, 12, CHAR[1]).rect(mx(16, 4), 3, 4, 1, CHAR[1]).rect(mx(16, 4), 14, 4, 1, CHAR[1]);
  linse(s, links, LINSE[farbe]);
  return s;
}

function scheinwerferGlanz(farbe, links) {
  const s = hd(10, 20);
  linse(s, links, LINSE[farbe]);
  return s;
}

// ---------------------------------------------------------------- Zuschauerbank (28×10)
const KISSEN = [PINK, BLUE, GOLD, RAMPS.teal];

function bank(v) {
  const s = hd(28, 10), K = KISSEN[v];
  // Beine R(2,6,2,4) / R(24,6,2,4) in Dunkelholz
  for (const x of [4, 48]) kiste(s, x, 11, 4, 9, WOOD, { base: 1, gloss: false });
  // Sitzbrett box(0,3,28,4) mit Lichtkante R(1,4,26,1)
  kiste(s, 0, 6, 56, 8, WOOD, { fn: (p) => { p.rect(1, 8, 54, 1, WOOD[3]).rect(1, 11, 54, 1, WOOD[1]); } });
  // Kissen box(2,0,11,4) / box(15,0,11,4) mit heller Kante und Knopf P(7,2) / P(20,2)
  for (const x of [4, 30]) {
    s.part((p) => {
      p.rrect(x + 1, 1, 20, 7, K[2], 2);
      p.shadeShape(K[2], K, { depth: 1, highlight: 1 });
      p.rect(x + 3, 2, 14, 1, K[3]).rect(x + 4, 2, 4, 1, K[4]);
      p.set(x + 10, 4, K[1]).set(x + 11, 4, K[1]).set(x + 10, 5, K[3]);
      p.set(x + 4, 4, K[1]).set(x + 17, 4, K[1]);
    }, K[0]);
  }
  return s;
}

// ---------------------------------------------------------------- Puppenkorb (16×11)
function korb() {
  const s = hd(16, 11);
  const W = WOOD;
  // Köpfchen: Drache R(2,2,3,3), Prinzessin R(6,1,4,4) mit Haaren, Igel R(11,2,3,3)
  s.part((p) => {
    p.ellipse(7.5, 6, 3.6, 3.4, GREEN[2]);
    p.shadeShape(GREEN[2], GREEN, { depth: 1, highlight: 1 });
    p.rect(5, 7, 5, 2, GREEN[3]);
  }, GREEN[0]);
  s.set(5, 1, GOLD[3]).set(5, 2, GOLD[2]).set(10, 1, GOLD[3]).set(10, 2, GOLD[2]);
  s.part((p) => {
    p.poly([[20.5, 8], [20.5, 2.5], [22.5, 3.5], [23.5, 0.5], [25, 2.5], [26.5, 0.5], [27.5, 3.5], [29.5, 2.5], [29.5, 8]], WAL[2]);
    p.set(23, 3, WAL[4]).set(26, 3, WAL[4]).set(22, 4, WAL[1]).set(27, 4, WAL[1]);
  }, WAL[0]);
  s.part((p) => { p.ellipse(25, 7, 3, 2.5, BIRCH[3]); p.set(23, 5, BIRCH[4]); }, BIRCH[0]);
  s.part((p) => {
    p.rrect(12, 1, 9, 9, FACE[2], 2);
    p.shadeShape(FACE[2], FACE, { depth: 1, highlight: 1 });
    p.rect(12, 1, 9, 2, BLOND[2]).rect(12, 3, 2, 3, BLOND[2]).rect(19, 3, 2, 3, BLOND[2]).rect(14, 1, 3, 1, BLOND[3]);
    p.rect(14, 0, 5, 1, GOLD[2]).set(14, -1, GOLD[2]);
  }, null);
  s.part((p) => { p.rect(13, 0, 7, 1, BLOND[0]).rect(14, 0, 5, 1, GOLD[2]); }, null);
  s.rect(11, 2, 1, 6, BLOND[0]).rect(21, 2, 1, 6, BLOND[0]).set(12, 1, BLOND[0]).set(20, 1, BLOND[0]);
  // Augen mit Glanz
  for (const [x, y] of [[6, 4], [9, 4], [14, 5], [18, 5], [23, 5], [26, 5]]) { s.rect(x, y, 1, 2, 'eye'); s.set(x, y, 'eyeHi'); s.set(x, y + 2, 'eye'); }
  s.set(13, 8, 'cheek').set(19, 8, 'cheek');
  s.set(24, 7, WAL[0]).set(25, 7, WAL[0]);
  // Korb box(0,4,16,7): Rand oben, Flechtwerk, Stäbe
  kiste(s, 0, 8, 32, 14, W, {
    base: 3,
    fn: (p) => {
      p.rect(1, 9, 30, 1, W[4]).rect(1, 10, 30, 1, W[3]).rect(1, 11, 30, 1, W[2]);   // Rand
      for (let row = 0; row < 3; row++) {
        const y = 12 + row * 3;
        for (let x = 1; x < 31; x++) {
          const on = (Math.floor((x + (row % 2) * 4) / 4) % 2) === 0;
          p.set(x, y, on ? W[3] : W[2]).set(x, y + 1, on ? W[2] : W[1]);
        }
        p.rect(1, y + 2, 30, 1, W[1]);
      }
      for (const x of [6, 14, 22]) p.rect(x, 12, 2, 9, W[2]).rect(x, 12, 1, 9, W[3]);
    },
  });
  return s;
}

// ---------------------------------------------------------------- Bildblase und Symbole
function blase() {
  // R(bx-1,by-1,13,12) ink, R(bx,by,11,10) weiß, Zipfel R(bx+4,by+10,2,1) weiß + R(bx+4,by+11,2,1) ink
  const s = new Sprite(26, 26);
  s.part((p) => {
    p.rrect(1, 1, 24, 22, CREAM[3], 3);
    p.rect(11, 23, 4, 1, CREAM[3]).rect(12, 24, 2, 1, CREAM[3]);
    p.rect(3, 21, 20, 1, CREAM[2]).rect(23, 4, 1, 17, CREAM[2]).set(22, 21, CREAM[2]);
    p.rect(4, 2, 4, 1, 'glint').set(3, 3, 'glint');
  }, 'ink');
  return s;
}

const ICON = 14;
function icon(fn) { const s = new Sprite(ICON, ICON); fn(s); return s; }

const SYMBOLE = {
  herz: () => icon((s) => s.part((p) => {
    p.circle(4.5, 5, 3.3, RED[2]).circle(9.5, 5, 3.3, RED[2]);
    p.poly([[1.5, 6], [12.5, 6], [7, 12.4]], RED[2]);
    p.shadeShape(RED[2], RED, { depth: 2, highlight: 0 });
    p.rect(3, 3, 2, 1, RED[4]).set(3, 4, RED[3]).set(4, 4, RED[3]);
  }, RED[0])),
  stern: () => icon((s) => s.part((p) => {
    p.poly(sternPoly(7, 7.4, 6.6, 2.9), GOLD[2]);
    p.shadeShape(GOLD[2], GOLD, { depth: 1, highlight: 1 });
    p.set(6, 4, GOLD[4]);
  }, GOLD[0])),
  blume: () => icon((s) => {
    s.part((p) => { p.rect(6, 9, 2, 4, GREEN[2]).rect(3, 10, 3, 2, GREEN[3]); }, GREEN[0]);
    s.part((p) => {
      for (const [dx, dy] of [[0, -3], [3, -1], [2, 2.6], [-2, 2.6], [-3, -1]]) p.circle(7 + dx, 5.5 + dy, 2.1, PINK[2]);
      p.shadeShape(PINK[2], PINK, { depth: 1, highlight: 1 });
    }, PINK[0]);
    s.part((p) => { p.circle(7, 5.5, 1.5, GOLD[2]); p.set(6, 5, GOLD[4]); }, GOLD[1]);
  }),
  note: () => icon((s) => s.part((p) => {
    p.ellipse(3.5, 10.5, 2.3, 1.7, LIL[1]).ellipse(10, 9.5, 2.3, 1.7, LIL[1]);
    p.rect(5, 2, 1, 9, LIL[1]).rect(11, 1, 1, 9, LIL[1]);
    p.poly([[5, 1.5], [12, 0.5], [12, 3.5], [5, 4.5]], LIL[1]);
    p.set(2, 10, LIL[3]).set(9, 9, LIL[3]).set(6, 2, LIL[2]);
  }, LIL[0])),
  krone: () => icon((s) => s.part((p) => {
    p.poly([[1, 4], [4.5, 7.5], [7, 2], [9.5, 7.5], [13, 4], [12, 11], [2, 11]], GOLD[2]);
    p.rect(2, 11, 10, 2, GOLD[1]).rect(2, 11, 10, 1, GOLD[3]);
    p.shadeShape(GOLD[2], GOLD, { depth: 1, highlight: 1 });
    p.rect(6, 8, 2, 2, RED[2]).set(6, 8, RED[4]).rect(3, 9, 1, 1, RED[2]).rect(10, 9, 1, 1, RED[2]);
  }, GOLD[0])),
  kuchen: () => icon((s) => {
    s.part((p) => {
      p.rect(1, 6, 12, 7, PINK[2]);
      p.rect(1, 8, 12, 2, BIRCH[3]).rect(1, 11, 12, 2, BIRCH[3]);
      p.rect(1, 6, 12, 1, PINK[3]).rect(12, 6, 1, 7, PINK[1]);
      p.set(12, 8, BIRCH[2]).set(12, 9, BIRCH[2]).set(12, 11, BIRCH[2]).set(12, 12, BIRCH[2]);
    }, PINK[0]);
    s.part((p) => { p.rrect(2, 3, 10, 4, CREAM[3], 1); p.rect(3, 6, 2, 2, CREAM[3]).rect(8, 6, 2, 1, CREAM[3]); p.rect(3, 3, 3, 1, 'glint'); }, CREAM[0]);
    s.part((p) => { p.circle(7, 1.5, 1.4, RED[2]); p.set(6, 1, RED[4]); }, RED[0]);
  }),
  sonne: () => icon((s) => {
    const O = RAMPS.orange;
    for (const [x, y] of [[6, 0], [6, 12], [0, 6], [12, 6]]) s.rect(x, y, 2, 2, O[2]);
    for (const [x, y] of [[1, 1], [2, 2], [12, 1], [11, 2], [1, 12], [2, 11], [12, 12], [11, 11]]) s.set(x, y, O[2]);
    s.part((p) => {
      p.circle(6.5, 6.5, 2.9, GOLD[2]);
      p.rect(5, 5, 4, 4, O[2]).set(5, 5, O[3]).set(8, 8, O[1]);
      p.set(4, 4, GOLD[4]).set(5, 4, GOLD[3]).set(4, 5, GOLD[3]);
    }, O[1]);
  }),
  mond: () => icon((s) => {
    s.part((p) => {
      p.circle(6.5, 7, 5.4, GOLD[2]);
      p.circle(9.5, 5.6, 4.6, null);
      p.shadeShape(GOLD[2], GOLD, { depth: 1, highlight: 1 });
    }, GOLD[0]);
    s.sparkle(11, 10, CREAM[4], 1, CREAM[2]);
  }),
  ball: () => icon((s) => s.part((p) => {
    p.shadeEllipse(7, 7, 5.6, 5.6, GOLD, { bands: 1.1 });
    p.set(4, 4, 'glint').set(5, 3, GOLD[4]).set(3, 5, GOLD[4]);
  }, GOLD[0])),
  geschenk: () => icon((s) => {
    s.part((p) => {
      p.rect(2, 7, 10, 6, BLUE[2]).rect(1, 5, 12, 3, BLUE[3]);
      p.rect(2, 7, 10, 1, BLUE[1]).rect(11, 8, 1, 5, BLUE[1]);
      p.rect(6, 5, 2, 8, RED[2]).set(6, 5, RED[3]);
    }, BLUE[0]);
    s.part((p) => {
      p.poly([[7, 4.5], [2.5, 1], [3, 4.5]], RED[2]).poly([[7, 4.5], [11.5, 1], [11, 4.5]], RED[2]);
      p.set(4, 2, RED[3]).set(10, 2, RED[3]);
    }, RED[0]);
  }),
};

function vorhangIcon() {
  // VORHANG_ICON: goldene Leiste, rote Vorhänge mit Öffnung, Licht in der Mitte, Holzboden
  const s = new Sprite(ICON, ICON);
  s.part((p) => {
    p.rect(0, 1, 14, 11, LAV[0]);
    p.sparkle(7, 7, RAMPS.lamp[3], 1, RAMPS.lamp[2]);
  }, null);
  for (const [x, side] of [[0, 'L'], [8, 'R']]) {
    s.part((p) => {
      p.poly(side === 'L' ? [[0, 2], [6, 2], [6, 4], [3, 8], [4, 12], [0, 12]] : [[8, 2], [14, 2], [14, 12], [10, 12], [11, 8], [8, 4]], RED[1]);
      for (const fx of side === 'L' ? [1, 3] : [10, 12]) p.rect(fx, 3, 1, 9, RED[2]);
    }, null);
  }
  s.rect(0, 0, 14, 3, GOLD[2]).rect(0, 0, 14, 1, GOLD[3]).rect(0, 2, 14, 1, GOLD[1]);
  s.rect(0, 12, 14, 2, WOOD[2]).rect(0, 12, 14, 1, WOOD[3]);
  s.set(3, 7, GOLD[2]).set(10, 7, GOLD[2]);
  s.outline(RED[0]);
  // Umriss rundum (Rahmen) im Rahmen des 14×14-Felds
  for (let i = 0; i < ICON; i++) { s.set(i, 0, GOLD[0]); s.set(0, i, s.get(0, i) && i < 12 ? (i < 3 ? GOLD[0] : RED[0]) : WOOD[0]); s.set(13, i, i < 3 ? GOLD[0] : i < 12 ? RED[0] : WOOD[0]); s.set(i, 13, WOOD[0]); }
  s.set(0, 0, null).set(13, 0, null).set(0, 13, null).set(13, 13, null);
  return s;
}

// ---------------------------------------------------------------- Posen, Partikel

function zauberstab() {
  // R(h.x+1, h.y-4, 1, 4) Holz dunkel + R(h.x, h.y-6, 3, 2) Gelb. Frame 12×18, Ursprung (h.x-2, h.y-8)
  const s = new Sprite(12, 18);
  s.part((p) => { p.rect(6, 8, 2, 9, WAL[2]).rect(6, 8, 1, 9, WAL[3]).rect(6, 8, 2, 2, CREAM[3]); }, WAL[0]);
  s.part((p) => {
    p.poly(sternPoly(6.5, 5.2, 4.8, 2.1), GOLD[2]);
    p.set(5, 4, GOLD[4]).set(6, 3, GOLD[3]);
  }, GOLD[0]);
  s.set(11, 1, GOLD[3]).set(1, 2, GOLD[3]);
  return s;
}

function mikrofon() {
  // R(h.x, h.y-3, 2, 2) Stahl + R(h.x+1, h.y-1, 1, 2) dunkel. Frame 8×12, Ursprung (h.x-1, h.y-4)
  const s = new Sprite(8, 12);
  s.part((p) => { p.rect(3, 6, 2, 5, CHAR[3]).set(3, 6, CHAR[4]); }, CHAR[0]);
  s.part((p) => {
    p.shadeEllipse(3.5, 3.5, 2.6, 2.6, STEEL);
    p.set(2, 2, 'glint').set(4, 3, STEEL[1]).set(3, 4, STEEL[1]).set(5, 4, STEEL[1]);
  }, STEEL[0]);
  return s;
}

const KONF = [['rot', RED], ['gelb', GOLD], ['blau', BLUE], ['rosa', PINK], ['gruen', GREEN], ['lila', LIL]];
function konfetti(ramp, f) {
  const s = new Sprite(4, 4);
  if (f) s.rect(0, 0, 4, 2, ramp[2]).set(0, 0, ramp[3]).set(1, 0, ramp[3]).set(3, 1, ramp[1]);
  else s.rect(0, 0, 2, 4, ramp[2]).set(0, 0, ramp[3]).set(0, 1, ramp[3]).set(1, 3, ramp[1]);
  return s;
}

// ---------------------------------------------------------------- Blatt
// plan/04 §2.3: Typ-IDs samt Präfix ('buehne:buehne'), Doppelpunkt erlaubt. sheet.mjs prüft noch ohne ':',
// darum prüft Blatt selbst und reicht einen Platzhalter durch (wie im Generator von kegeln).
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (!/^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    const tag = opts.tag ? opts.tag.replace(/:/g, '-') : opts.tag;
    super.add(name.replace(/:/g, '-'), sprite, { ...opts, tag });
    const it = this.items[this.items.length - 1];
    it.name = name;
    if (opts.tag) it.tag = opts.tag;
    return this;
  }
}

const T = 'buehne:';
const sheet = new Blatt('buehne');
const add = (name, sprite, opts) => sheet.add(name, sprite, opts);

// Puppentheater
add(T + 'puppentheater', bude(11), { pivot: BUDE_PIVOT });
add(T + 'puppentheater.halb', bude(7), { pivot: BUDE_PIVOT });
add(T + 'puppentheater.offen', bude(3), { pivot: BUDE_PIVOT });
add(T + 'puppentheater.halb.vorn', bude(7, { tuch: false }), { pivot: BUDE_PIVOT });
add(T + 'puppentheater.offen.vorn', bude(3, { tuch: false }), { pivot: BUDE_PIVOT });
// Bühne
add(T + 'buehne', buehne('zu', false), { pivot: BUEHNE_PIVOT });
add(T + 'buehne.zu.an', buehne('zu', true), { pivot: BUEHNE_PIVOT });
for (const st of ['halbzu', 'halboffen', 'offen']) {
  add(`${T}buehne.${st}`, buehne(st, false), { pivot: BUEHNE_PIVOT });
  add(`${T}buehne.${st}.an`, buehne(st, true), { pivot: BUEHNE_PIVOT });
}
add(T + 'buehne.glanz', buehneGlanz(), { pivot: BUEHNE_PIVOT });
// Scheinwerfer
add(T + 'scheinwerfer', scheinwerfer('aus', false), { logical: [10, 20] });
add(T + 'scheinwerfer.links', scheinwerfer('aus', true), { logical: [10, 20] });
for (const f of ['warm', 'rosa', 'tuerkis', 'lila']) {
  add(`${T}scheinwerfer.${f}`, scheinwerfer(f, false), { logical: [10, 20] });
  add(`${T}scheinwerfer.${f}.links`, scheinwerfer(f, true), { logical: [10, 20] });
}
for (const f of ['warm', 'rosa', 'tuerkis', 'lila']) {
  add(`${T}scheinwerfer.glanz.${f}`, scheinwerferGlanz(f, false), { logical: [10, 20] });
  add(`${T}scheinwerfer.glanz.${f}.links`, scheinwerferGlanz(f, true), { logical: [10, 20] });
}
// Zuschauerbank, Puppenkorb
add(T + 'zuschauerbank', bank(0), { logical: [28, 10] });
for (let v = 1; v < 4; v++) add(`${T}zuschauerbank.v${v}`, bank(v), { logical: [28, 10] });
add(T + 'puppenkorb', korb(), { logical: [16, 11] });
// Puppen (groß), Hand-Dinge
PUPPEN.forEach((p, i) => {
  add(`${T}puppe.${p.kurz}`, puppe(i, false), { pivot: { x: 4, y: 10 } });
  add(`${T}puppe.${p.kurz}.mund`, puppe(i, true), { pivot: { x: 4, y: 10 } });
});
PUPPEN.forEach((p, i) => add(`item.${T}${p.kurz}`, mini(i), { pivot: { x: 4, y: 18 } }));
// Bildblase, Symbole
add(T + 'blase', blase(), { pivot: { x: 2, y: 2 } });
add(`icon.${T}vorhang`, vorhangIcon());
for (const [b, fn] of Object.entries(SYMBOLE)) add(`icon.${T}bild_${b}`, fn());
// Posen
add(`pose.${T}auftritt.over.zaubern`, zauberstab(), { pivot: { x: 4, y: 16 } });
add(`pose.${T}auftritt.over.singen`, mikrofon(), { pivot: { x: 2, y: 8 } });
// Partikel
for (const [name, ramp] of KONF) {
  for (let f = 0; f < 2; f++) {
    add(`p.${T}konfetti.${name}.${f}`, konfetti(ramp, f), { tag: `p.${T}konfetti.${name}`, duration: 125, pivot: { x: 0, y: 0 } });
  }
}

const out = sheet.write(artDir(import.meta.url));
console.log(`${out.png}  ${out.size.w}×${out.size.h}, ${sheet.items.length} Frames`);

if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  sheet.preview(join(dir, 'buehne.png'), { scale: 3, cols: 6 });
  // Szenen: Bude mit Puppen (Mischbetrieb wie im overlay), Korb mit Puppe, Blase mit Bild
  const szene = [];
  {
    const s = new Sprite(64, 84);
    s.blit(bude(3));
    s.blit(puppe(0, false), 2 * 7 + 2 - 4, 2 * 10 + 4 - 10);
    s.blit(puppe(1, true), 2 * 16 + 2 - 4, 2 * 11 + 4 - 10);
    s.blit(bude(3, { tuch: false }));
    s.blit(blase(), 2 * 20 + 2 - 2, 0);
    s.blit(SYMBOLE.krone(), 2 * 20 + 2 + 4, 2);
    szene.push(s);
  }
  {
    const s = new Sprite(64, 84);
    s.blit(bude(7));
    s.blit(puppe(4, true), 2 * 11 + 2 - 4, 2 * 12 + 4 - 10);
    s.blit(bude(7, { tuch: false }));
    szene.push(s);
  }
  {
    const s = new Sprite(64, 84);
    s.blit(bude(3));
    s.blit(puppe(2, false), 2 * 7 + 2 - 4, 2 * 10 + 4 - 10);
    s.blit(puppe(3, false), 2 * 16 + 2 - 4, 2 * 10 + 4 - 10);
    s.blit(bude(3, { tuch: false }));
    szene.push(s);
  }
  {
    const s = new Sprite(40, 60);
    s.blit(puppe(1, false), 2 * 4 + 4 - 4, 30 + 2 * -5 - 10 + 4);
    s.blit(korb(), 4, 30);
    szene.push(s);
  }
  const { contactSheet } = await import('../../../../tools/pixel/lib.mjs');
  const f = contactSheet(join(dir, 'buehne-szenen.png'), szene, { scale: 4, cols: 4, night: true });
  console.log(`Szenen: ${f}`);
}
