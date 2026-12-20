// HD-Grafik „Traumreisen“ (Pack traeume, src/packs/67-traeume.js), Blatt traeume: Dinge, Traumbildchen,
// Sticker, Pose, Partikel, Symbol. Die Vollbild-Traumszenen stehen in szenen.mjs.
// Start: node src/packs/67-traeume/art-src/traeume.mjs [--vorschau]
//
// Frame-Name                              ← Herkunft im Pack-Code (logische Größe → HD)
// traeume:wolke                           ← types[traeume:wolke].draw → wolke(), alter ≥ 0.24 (voll), 22×16 + Schwänzchen
//                                            bis y+21 → 44×42, Pivot (0,32). Fenster leer: das Traumbild kommt als
//                                            Overlay traeume:bild.<motiv> an logisch (x+5, y+3). Wippen/wiggle = Code.
// traeume:wolke.halb                      ← wolke(), 0.12 ≤ alter < 0.24 (nur Blasen 0 und 1)
// traeume:wolke.klein                     ← wolke(), alter < 0.12 (kleiner Puff)
// traeume:bild.<motiv>.<n> + Tag          ← miniBild(m, x, y, t) 12×8 → 24×16, motiv = MOTIVE[m]:
//     schloss.0-1 (f = ⌊2t⌋%2: Fahne, Funkeln), meer.0-11 (k = ⌊4t⌋%12: Fisch hin und her, Seegras, Blase),
//     einhorn.0-1 (h = ⌊3t⌋%2: Hüpfen), ballons.0-3 (b = round(sin 1.5t): 0,1,0,-1), suesses.0-1 (Gummibär),
//     wal.0-1 (Schwanz, Fontäne), tiere.0-1 (Rüssel). Benutzt von Wolke, Traumlampe, Sticker, api.miniBild.
// traeume:wolkenkissen.<farbe>            ← kissenZeichnen(), 22×8 → 44×16, s.farbe 0-3 = weiss, rosa, mint, blau
// traeume:wolkenkissen.<farbe>.gedrueckt  ← dasselbe mit s.wiggle > 0.4 (q = 1: Kuppen 1 px tiefer)
// traeume:traumlampe                      ← types[traeume:traumlampe].draw → lampe(), 16×12; Stern ragt 2 px nach oben,
//                                            Quaste 2 px nach unten, Funkeln 3 px seitlich → 44×32, Pivot (6,28).
//                                            Fenster leer: Overlay traeume:bild.<motiv> an logisch (x+2, y+2).
// traeume:traumlampe.zeigen.0-1 + Tag     ← lampe() mit zeigT < 1.5 s (k = ⌊3(t−zeigT)⌋%2: Funkeln links/rechts)
//                                            Nachtschein (hookLeuchten, globalAlpha 0.1) bleibt Code.
// pose.traeume:doesen.k8|k9|k10           ← poses[traeume:doesen].draw: Decke 15×(hh−2) neben dem Kopf (Kopf = Kern-Ebenen
//                                            an hx = F.x−8, hy = F.y−hh+2). Frame beginnt bei F.x, Pivot = Fußpunkt (F.x, F.y).
// traeume:sticker.<motiv>                 ← sticker(m, x, y, false) 16×15 → 32×30 (Album, Bild bei t = 0 schon drin)
// traeume:sticker.grau                    ← sticker(m, x, y, true) (noch nicht gesehen)
// p.traeume:sternchen                     ← particles[traeume:sternchen] 3×3-Plus, Pivot = Mitte
// p.traeume:woelkchen                     ← particles[traeume:woelkchen] 4×3-Wölkchen
// icon.traeume:wolke                      ← icons[traeume:wolke] 7×7 → 14×14 (Miteinander-Rad „Traum erzählen“)
//
// Kein Frame nötig: Posen traeume:erzaehlen/lauschen (nur arms/bob/face), charLayers, items, species, looks,
// faces, Orte (das Pack hat keine). Die Erzähl-Wolke über Erzählenden ist traeume:wolke (voll).
import { Sprite, RAMPS as R } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { WOLKE, ROSA, MINT, HELLBLAU, GOLD, HAUT, RB, addFrame, stern } from './_gemeinsam.mjs';

export const MOTIVE = ['schloss', 'meer', 'einhorn', 'ballons', 'suesses', 'wal', 'tiere'];
export const BILD_FRAMES = { schloss: 2, meer: 12, einhorn: 2, ballons: 4, suesses: 2, wal: 2, tiere: 2 };
const BILD_MS = { schloss: 500, meer: 250, einhorn: 333, ballons: 1047, suesses: 500, wal: 500, tiere: 500 };

// ------------------------------------------------------------------ Traumbildchen 24×16

function kopf(s, x, y, haar = R.hairBrown) {          // Träumerkopf 4×4 HD mit Haaren und Auge
  s.rect(x, y, 4, 4, HAUT[2]).rect(x + 3, y + 1, 1, 3, HAUT[1]);
  s.rect(x, y, 4, 1, haar[2]).set(x, y + 1, haar[2]).set(x + 3, y, haar[1]);
  s.set(x + 2, y + 2, 'eye');
  return s;
}

function bild(motiv, n) {
  const s = new Sprite(24, 16);
  switch (motiv) {
    case 'meer': {
      const k = n, f = Math.floor(k / 2) % 2, p = k < 6 ? k : 11 - k, rechts = k < 6;
      s.rect(0, 0, 24, 16, R.water[3]).rect(0, 0, 24, 1, R.water[4]);
      s.rect(0, 14, 24, 2, R.sand[2]).rect(0, 14, 24, 1, R.sand[3]).set(4, 15, R.sand[1]).set(17, 15, R.sand[1]);
      // Seegras wiegt sich
      s.rect(2, 8 + 2 * f, 1, 6 - 2 * f, R.green[3]).rect(3, 8 + 2 * f, 1, 6 - 2 * f, R.green[1]);
      s.rect(20, 10 - 2 * f, 1, 4 + 2 * f, R.green[3]).rect(21, 10 - 2 * f, 1, 4 + 2 * f, R.green[1]);
      // Blase steigt
      const by = 2 * (5 - (Math.floor(k * 0.75) % 5)), bx = 2 * (8 - p);
      s.set(bx, by, '#ffffff').set(bx + 1, by + 1, R.glass[3]);
      // lächelnder Fisch
      const fx = 6 + 2 * p;
      s.ellipse(fx + 2.5, 7.5, 2.6, 1.6, R.orange[2]);
      s.rect(fx + 1, 6, 3, 1, R.orange[3]).rect(fx + 1, 9, 4, 1, R.orange[1]);
      if (rechts) { s.rect(fx - 2, 6 + f, 2, 3, R.orange[1]).set(fx + 4, 7, 'eye'); }
      else { s.rect(fx + 5, 6 + f, 2, 3, R.orange[1]).set(fx + 1, 7, 'eye'); }
      break;
    }
    case 'einhorn': {
      const h = n;
      s.rect(0, 0, 24, 16, R.sky[3]);
      for (let y = 0; y < 14; y++) for (let x = 0; x < 24; x++) {
        const d = Math.hypot(x + 0.5 - 12, y + 0.5 - 13);
        if (d >= 9 && d < 11) s.set(x, y, RB[0]);
        else if (d >= 7 && d < 9) s.set(x, y, RB[2]);
        else if (d >= 5 && d < 7) s.set(x, y, RB[4]);
      }
      s.rect(0, 14, 24, 2, R.grass[2]).rect(0, 14, 24, 1, R.grass[3]);
      const y0 = 8 - 2 * h;
      s.rect(4, y0, 2, 3, R.pink[2]).set(4, y0 + 2, R.lilac[2]);                  // Schweif
      s.rect(6, y0, 8, 4, R.cream[3]).rect(6, y0 + 3, 8, 1, R.porcelain[1]);      // Rumpf
      s.rect(6, y0 + 4, 2, 2, R.pink[2]).rect(12, y0 + 4, 2, 2, R.pink[2]);       // Beine
      s.rect(12, y0 - 2, 4, 4, R.cream[3]).rect(15, y0, 1, 2, R.pink[4]);         // Kopf
      s.rect(11, y0 - 2, 2, 4, R.pink[2]).set(11, y0 + 1, R.lilac[2]);            // Mähne
      s.set(14, y0 - 1, 'eye');
      s.set(15, y0 - 3, R.yellow[2]).set(16, y0 - 4, R.yellow[3]);                // Horn
      break;
    }
    case 'ballons': {
      const b = [0, 1, 0, -1][n], o = 2 * b;
      s.rect(0, 0, 24, 16, R.sky[2]);
      s.ellipse(5, 12.5, 3, 1.2, R.cream[3]).ellipse(19, 4.5, 3, 1.2, R.cream[3]);
      for (const [x, y] of [[8, 4], [12, 3], [16, 4]]) s.line(x, y + o, 12, 9 + o, R.steel[1]);
      [[8, 1.5, R.red], [12, 0.5, R.yellow], [16, 1.5, R.blue]].forEach(([x, y, r]) => {
        s.ellipse(x, y + o, 1.6, 1.8, r[2]).set(x - 1, Math.round(y + o) - 1, r[4]).set(x + 1, Math.round(y + o) + 1, r[1]);
      });
      kopf(s, 10, 8 + o);
      s.rect(10, 12 + o, 4, 3, R.pink[2]).rect(13, 12 + o, 1, 3, R.pink[1]);
      break;
    }
    case 'suesses': {
      const f = n;
      s.rect(0, 0, 24, 16, R.pink[4]);
      s.rect(0, 12, 24, 4, R.wood[3]).rect(0, 15, 24, 1, R.wood[2]);
      s.rect(0, 12, 24, 2, R.pink[3]).rect(3, 14, 2, 1, R.pink[3]).rect(15, 14, 2, 1, R.pink[3]);
      s.set(8, 12, R.yellow[2]).set(19, 13, R.teal[2]);
      s.rect(4, 6, 2, 6, R.cream[3]).rect(5, 6, 1, 6, R.cream[1]);               // Lolli
      s.ellipse(4.5, 3.5, 2.6, 2.4, R.red[2]).set(3, 2, '#ffffff').rect(5, 4, 2, 1, R.red[4]);
      s.rect(12, 8, 6, 4, R.wood[3]).set(13, 9, R.wood[1]).set(15, 9, R.wood[1]).set(13, 10, R.wood[1]).set(15, 10, R.wood[1]);
      s.ellipse(14.5, 7, 3.2, 1.4, R.pink[3]).rect(13, 6, 2, 1, R.pink[4]);       // Törtchen
      s.rect(14, 4, 2, 2, R.red[2]).set(14, 4, R.red[4]);
      const gy = 8 - 2 * f;                                                       // Gummibär hüpft
      s.rect(20, gy + 1, 4, 3, R.green[2]).rect(20, gy, 1, 1, R.green[2]).rect(23, gy, 1, 1, R.green[2]);
      s.set(21, gy + 1, R.green[4]).rect(20, gy + 3, 4, 1, R.green[1]);
      break;
    }
    case 'wal': {
      const f = n;
      s.rect(0, 0, 24, 16, R.glass[2]);
      s.rect(0, 12, 24, 4, R.water[3]).rect(0, 12, 24, 1, R.water[4]).set(3, 14, R.water[2]).set(17, 15, R.water[2]);
      s.rect(18, 6 + 2 * f, 2, 3, R.blue[3]).rect(20, 5 + 2 * f, 2, 2, R.blue[3]).rect(20, 8 + 2 * f, 2, 1, R.blue[2]);
      s.ellipse(11.5, 10, 7.2, 3.4, R.blue[3]);
      s.rect(6, 7, 9, 1, R.blue[4]).rect(6, 12, 11, 1, R.blue[2]).rect(7, 11, 8, 1, R.blue[4]);
      s.set(6, 9, 'eye').rect(5, 11, 2, 1, R.blue[1]);
      s.rect(8, 2 - 2 * f, 2, 4, '#ffffff').set(6, 2 * f, R.glass[3]).set(11, 2 * f, R.glass[3]);
      kopf(s, 12, 3);
      break;
    }
    case 'tiere': {
      const f = n;
      s.rect(0, 0, 24, 16, R.green[4]);
      s.rect(0, 14, 24, 2, R.grass[2]).rect(0, 14, 24, 1, R.grass[3]);
      s.rect(4, 2, 2, 10, R.hairBlond[2]).rect(5, 2, 1, 10, R.hairBlond[1]);     // Giraffe
      s.rect(4, 2, 4, 2, R.hairBlond[2]).set(6, 2, 'eye').set(4, 1, R.wood[2]);
      s.rect(2, 10, 6, 4, R.hairBlond[2]).rect(2, 13, 6, 1, R.hairBlond[1]);
      s.set(4, 6, R.wood[2]).set(3, 11, R.wood[2]).set(6, 11, R.wood[2]);
      s.rect(12, 8, 8, 6, R.hairGrey[2]).rect(12, 8, 8, 1, R.hairGrey[3]).rect(12, 13, 8, 1, R.hairGrey[1]); // Elefant
      s.rect(18, 6, 4, 6, R.hairGrey[2]).rect(17, 8, 2, 3, R.hairGrey[1]).set(19, 7, 'eye');
      s.rect(22, 9 - 2 * f, 2, 4 + 2 * f, R.hairGrey[2]).set(23, 9 - 2 * f, R.hairGrey[3]);
      kopf(s, 14, 4);
      break;
    }
    default: {   // Wolkenschloss
      const f = n;
      s.rect(0, 0, 24, 16, R.lavender[3]);
      for (const [x, y, r] of [[4, 14, 4], [13, 14.5, 5], [21, 14, 4]]) s.ellipse(x, y, r, 2, R.lavender[4]);
      s.rect(0, 15, 24, 1, R.lavender[4]);
      for (const tx of [4, 16]) {
        s.rect(tx, 5, 4, 9, R.pink[2]).rect(tx, 5, 1, 9, R.pink[3]).rect(tx + 3, 5, 1, 9, R.pink[1]);
        s.poly([[tx - 1, 5], [tx + 5, 5], [tx + 2, 1]], R.lilac[2]);
        s.set(tx + 1, 3, R.lilac[3]).rect(tx + 1, 7, 2, 2, R.yellow[3]);
      }
      s.rect(8, 8, 8, 6, R.pink[3]).rect(8, 8, 8, 1, R.pink[4]).rect(8, 7, 2, 1, R.pink[3]).rect(12, 7, 2, 1, R.pink[3]);
      s.rect(10, 11, 4, 3, R.wood[2]).rect(11, 10, 2, 1, R.wood[2]).set(12, 12, R.wood[3]);
      s.rect(19, 0, 1, 2, R.walnut[2]);
      if (f) s.rect(20, 0, 3, 1, R.yellow[2]).rect(20, 1, 2, 1, R.yellow[3]).set(22, 1, R.yellow[2]);
      else s.rect(20, 0, 3, 2, R.yellow[2]).rect(20, 0, 3, 1, R.yellow[3]);
      s.sparkle(f ? 2 : 21, 5, '#ffffff', 1, R.lavender[4]);
    }
  }
  return s;
}

// ------------------------------------------------------------------ Traumwolke 44×42 (22×16 + Schwänzchen)

function wolke(stufe) {
  const s = new Sprite(44, 42);
  s.part((p) => {                                       // Schwänzchen zum Kopf (Spiel: WOLKE_D ohne Umriss)
    p.ellipse(11, 32.5, 2.6, 1.8, WOLKE[2]).ellipse(5.5, 36.5, 1.6, 1.4, WOLKE[2]).rect(2, 40, 2, 2, WOLKE[2]);
    p.set(10, 32, WOLKE[3]).set(5, 36, WOLKE[3]);
  }, WOLKE[1]);
  if (stufe === 'klein') {
    s.part((p) => {
      p.ellipse(23, 19, 6, 4, WOLKE[3]).ellipse(20, 16.5, 3, 2.5, WOLKE[3]);
      p.shadeShape(WOLKE[3], WOLKE, { depth: 1, highlight: 1 });
    }, WOLKE[0]);
    return s;
  }
  s.part((p) => {
    p.ellipse(9.5, 19.5, 7.8, 7.8, WOLKE[3]);            // Blase 0 (0,5,9,9)
    p.ellipse(19, 11.5, 9.8, 9.8, WOLKE[3]);             // Blase 1 (4,0,11,11)
    if (stufe === 'voll') {
      p.ellipse(33.5, 14, 8.6, 8.8, WOLKE[3]);           // Blase 2 (12,2,10,10)
      p.rrect(4, 14, 36, 15, WOLKE[3], 4);               // Bauch (2,7,18,8)
    }
    p.shadeShape(WOLKE[3], WOLKE, { depth: 2, highlight: 1 });
    // Bögen zwischen den Blasen
    if (stufe === 'voll') {
      p.rect(5, 22, 3, 1, WOLKE[2]).rect(25, 6, 1, 3, WOLKE[2]).set(24, 9, WOLKE[2]);
      // Fenster fürs Traumbild (Overlay bei logisch 5,3 = HD 10,6, 24×16)
      p.rect(9, 5, 26, 18, WOLKE[1]).rect(10, 6, 24, 16, WOLKE[2]);
      p.rect(10, 6, 24, 1, WOLKE[1]).rect(10, 6, 1, 16, WOLKE[1]);
      p.rect(10, 23, 26, 1, WOLKE[2]).rect(11, 24, 24, 1, WOLKE[3]);   // Lippe unter dem Fenster
    }
    p.rect(12, 2, 8, 1, '#ffffff').rect(10, 4, 2, 1, '#ffffff');        // Glanz oben links
  }, WOLKE[0]);
  return s;
}

// ------------------------------------------------------------------ Wolkenkissen 44×16

const KISSEN = { weiss: WOLKE, rosa: ROSA, mint: MINT, blau: HELLBLAU };

function kissen(farbe, q) {
  const r = KISSEN[farbe], s = new Sprite(44, 16), d = 2 * q;
  s.part((p) => {
    p.ellipse(9.5, 6.5 + d, 4.6, 3.6, r[3]);
    p.ellipse(22.5, 5 + d, 5.6, 4.2, r[3]);
    p.ellipse(34.5, 6.5 + d, 4.2, 3.6, r[3]);
    p.rrect(1, 8, 42, 7, r[3], 3);
    p.shadeShape(r[3], r, { depth: 2, highlight: 1 });
    p.rect(19, 2 + d, 5, 1, '#ffffff').rect(7, 4 + d, 2, 1, '#ffffff');
    p.rect(14, 10, 1, 2, r[2]).rect(28, 10, 1, 2, r[2]);                       // Nähte zwischen den Kuppen
    for (const [x, y] of [[12, 9], [26, 11], [36, 9]]) p.sparkle(x, y, R.yellow[3], 1, R.yellow[2]);
  }, r[0]);
  return s;
}

// ------------------------------------------------------------------ Traumlampe 44×32 (16×12 bei 6,4)

function lampe(zeig) {
  const s = new Sprite(44, 32), X = 6, Y = 4;
  s.part((p) => {                                       // Quaste unten
    p.rect(X + 15, Y + 24, 1, 2, R.yellow[1]).rect(X + 14, Y + 26, 3, 2, R.yellow[2]).set(X + 14, Y + 26, R.yellow[3]);
  }, R.yellow[0]);
  s.part((p) => {
    p.rrect(X + 1, Y + 1, 30, 22, GOLD[2], 3);
    p.shadeShape(GOLD[2], GOLD, { depth: 2, highlight: 1 });
    p.rect(X + 3, Y + 3, 26, 18, GOLD[1]);                                    // Fensterkante
    p.rect(X + 4, Y + 4, 24, 16, GOLD[3]);                                    // Fenster (Overlay traeume:bild.*)
    p.rect(X + 4, Y + 2, 8, 1, GOLD[4]);
  }, R.lavender[0]);
  s.part((p) => {                                       // Stern oben rechts
    p.poly([[X + 27, Y - 1], [X + 33, Y - 1], [X + 30, Y - 4]], R.yellow[2]);
    p.poly([[X + 26, Y - 1], [X + 34, Y - 1], [X + 30, Y + 3]], R.yellow[2]);
    p.rect(X + 29, Y - 2, 2, 2, R.yellow[4]).set(X + 32, Y, R.yellow[1]);
  }, R.yellow[0]);
  if (zeig !== null) {
    const a = zeig === 0;
    s.sparkle(a ? 2 : 41, 8, '#ffffff', 2, R.lamp[3]);
    s.sparkle(a ? 41 : 2, 21, R.yellow[3], 2, R.yellow[2]);
  }
  return s;
}

// ------------------------------------------------------------------ Pose Dösen: Decke

const KOPF = { k8: [8, 7], k9: [9, 8], k10: [10, 9] };
function decke(k) {
  const [hw, hh] = KOPF[k], W = 2 * (hw + 8), H = 2 * (hh - 2), x0 = 2 * (hw - 7);
  const s = new Sprite(W, H), r = HELLBLAU;
  s.part((p) => {
    p.rrect(x0 + 1, 1, 28, H - 2, r[3], 3);
    p.shadeShape(r[3], r, { depth: 2, highlight: 1 });
    p.rect(x0 + 1, 2, 5, H - 4, R.cream[2]).rect(x0 + 1, 2, 5, 1, R.cream[3]).rect(x0 + 5, 2, 1, H - 4, R.cream[1]);  // Umschlag
    p.rect(x0 + 6, H - 3, 22, 1, r[1]);
    p.sparkle(x0 + 11, 5, R.yellow[3], 1, R.yellow[2]);
    p.sparkle(x0 + 21, Math.min(H - 5, 7), R.yellow[3], 1, R.yellow[2]);
  }, r[0]);
  return { s, pivot: { x: 0, y: 2 * (hh - 4) } };
}

// ------------------------------------------------------------------ Album-Sticker 32×30

function sticker(motiv) {
  const grau = motiv === null, s = new Sprite(32, 30);
  const r = grau ? R.hairGrey : WOLKE;
  const base = grau ? r[3] : r[3];
  s.part((p) => {
    p.rrect(3, 5, 26, 22, base, 3).ellipse(11, 5, 5, 3, base).ellipse(21, 4.5, 6, 3.4, base);
    p.shadeShape(base, r, { depth: 1, highlight: 1 });
    if (grau) {
      p.rect(4, 8, 24, 16, r[2]);
      p.ellipse(16, 17, 6, 3, r[3]).ellipse(13, 14.5, 3, 2.5, r[3]).ellipse(18.5, 14, 3.5, 3, r[3]);
    } else {
      p.blit(bild(motiv, 0), 4, 8);
    }
    p.rect(4, 24, 24, 1, r[2]);
  }, r[grau ? 1 : 0]);
  return s;
}

// ------------------------------------------------------------------ Partikel und Symbol

function sternchen() {
  const s = new Sprite(8, 8);
  s.part((p) => stern(p, 3, 3, R.lamp[3], '#ffffff', false), R.yellow[1]);
  return s;
}
function woelkchen() {
  const s = new Sprite(8, 6);
  s.ellipse(3.5, 3.5, 3.4, 2, WOLKE[3]).ellipse(3.5, 1.5, 1.5, 1.2, WOLKE[3]);
  s.rect(1, 5, 6, 1, WOLKE[2]).set(2, 1, '#ffffff');
  return s;
}
function icon() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.ellipse(4.5, 7.5, 2.6, 2.4, WOLKE[3]).ellipse(7.5, 6.5, 3, 3, WOLKE[3]).rrect(1, 8, 12, 4, WOLKE[3], 1);
    p.rect(2, 11, 10, 1, WOLKE[1]).rect(4, 5, 2, 1, '#ffffff');
  }, WOLKE[0]);
  s.part((p) => { p.rect(10, 0, 2, 6, R.yellow[2]).rect(8, 2, 6, 2, R.yellow[2]).rect(10, 2, 2, 2, R.yellow[4]); }, null);
  return s;
}

// ------------------------------------------------------------------ Blatt

const sheet = new SheetBuilder('traeume');
addFrame(sheet, 'traeume:wolke', wolke('voll'), { pivot: { x: 0, y: 32 } });
addFrame(sheet, 'traeume:wolke.halb', wolke('halb'), { pivot: { x: 0, y: 32 } });
addFrame(sheet, 'traeume:wolke.klein', wolke('klein'), { pivot: { x: 0, y: 32 } });
for (const m of MOTIVE) {
  for (let i = 0; i < BILD_FRAMES[m]; i++) {
    addFrame(sheet, `traeume:bild.${m}.${i}`, bild(m, i), { tag: `traeume:bild.${m}`, duration: BILD_MS[m], logical: [12, 8] });
  }
}
for (const f of Object.keys(KISSEN)) {
  addFrame(sheet, `traeume:wolkenkissen.${f}`, kissen(f, 0), { logical: [22, 8] });
  addFrame(sheet, `traeume:wolkenkissen.${f}.gedrueckt`, kissen(f, 1), { logical: [22, 8] });
}
addFrame(sheet, 'traeume:traumlampe', lampe(null), { pivot: { x: 6, y: 28 } });
addFrame(sheet, 'traeume:traumlampe.zeigen.0', lampe(0), { pivot: { x: 6, y: 28 }, tag: 'traeume:traumlampe.zeigen', duration: 333 });
addFrame(sheet, 'traeume:traumlampe.zeigen.1', lampe(1), { pivot: { x: 6, y: 28 }, tag: 'traeume:traumlampe.zeigen', duration: 333 });
for (const k of Object.keys(KOPF)) { const d = decke(k); addFrame(sheet, `pose.traeume:doesen.${k}`, d.s, { pivot: d.pivot }); }
for (const m of MOTIVE) addFrame(sheet, `traeume:sticker.${m}`, sticker(m));
addFrame(sheet, 'traeume:sticker.grau', sticker(null));
addFrame(sheet, 'p.traeume:sternchen', sternchen(), { pivot: { x: 3, y: 3 } });
addFrame(sheet, 'p.traeume:woelkchen', woelkchen(), { pivot: { x: 4, y: 2 } });
addFrame(sheet, 'icon.traeume:wolke', icon());

sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 5, cols: 6 });
