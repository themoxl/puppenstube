// HD-Grafik für das Pack „Freunde & Übernachtung“ (src/packs/32-freunde.js), plan/04 H2 Teil 1.
// Start: node src/packs/32-freunde/art-src/freunde.mjs [--vorschau]   -> ../art/freunde.png + .json
//
// Alles 2× (logisch w×h -> 2w×2h HD-px). Anker ohne pivot: unten links = (x, y+h) des Typs.
// Frames mit Überstand haben einen pivot (Sprite-Pixel, das auf (x, y+h) fällt).
// Hand-Dinge: pivot = Handpunkt (F.handR). Pose-Overlays und Film-Teile: pivot = Bezugspunkt aus dem Code.
//
// Frame-Name                                   Herkunft (32-freunde.js)                          Größe / pivot
// --- Typen ---------------------------------------------------------------------------------------------------
// freunde:kissenburg.haufen                     types[T_BURG].draw, stufe 0 (Kissenhaufen)       72×40
// freunde:kissenburg.waende                     stufe 1 (Wände + Decke liegt bereit)             72×40
// freunde:kissenburg.dach                       stufe 2, frei (dunkles Innere)                   72×40
// freunde:kissenburg.dach.benutzt               stufe 2, occupied(o) (kein Innen-Dunkel)         72×40
// freunde:kissenburg.dach.kichern               stufe 2, s.open > 0 && frei (Augen im Dunkeln)   72×40
// freunde:kissenburg.fertig.0-1 (Tag)           stufe 3, Fahne wv = floor(S.time*2)%2 (500 ms)   72×58, pivot {0,58}
// freunde:kissenburg.fertig.benutzt.0-1 (Tag)   stufe 3, occupied                                72×58, pivot {0,58}
// freunde:kissenburg.fertig.kichern.0-1 (Tag)   stufe 3, s.open > 0 && frei                      72×58, pivot {0,58}
// freunde:popcornmaschine.aus                   types[T_POPCORN].draw, s.open <= 0               20×34, pivot {0,34}
// freunde:popcornmaschine.an.0-2 (Tag)          s.open > 0, Körner b = floor(S.time*6)%3 (166 ms) 20×34, pivot {0,34}
// freunde:zelt.zu                               types[T_ZELT].draw, !s.on, Tag (Laterne aus)     64×36, pivot {2,36}
// freunde:zelt.zu.nacht                         !s.on, night (Laterne an)                        64×36, pivot {2,36}
// freunde:zelt.offen                            s.on (Eingang offen, Laterne an)                 64×36, pivot {2,36}
// freunde:zelt.leuchten                         glanz(): Laterne nachts (glowSprite, nur Laterne) 64×36, pivot {2,36}
// freunde:zelt.schein                           glanz(): warmer Zeltschein (Code zeichnet mit alpha 0.22) 64×36, pivot {2,36}
// freunde:leinwand.aus                          types[T_LEINWAND].draw, !s.on                    64×54, pivot {2,54}
// freunde:leinwand.an                           s.on (Beamer-Licht an; Film kommt darüber)       64×54, pivot {2,54}
// freunde:leinwand.film.meer                    film() k=0 Hintergrund                           52×28 (bei x+2, y+3 oben links)
// freunde:leinwand.film.all                     film() k=1 Hintergrund (Sterne)                  52×28
// freunde:leinwand.film.regenbogen              film() k=2 (Regenbogen, Sonne, Wiese)            52×28
// freunde:leinwand.film.wiese                   film() k=3 Hintergrund (Blumen)                  52×28
// freunde:leinwand.fisch                        film() k=0 Fisch, pivot = (fx, y+6) Körper oben links  14×8, pivot {2,1}
// freunde:leinwand.blase                        film() k=0 Blubberblase, pivot = (fx+6, by)      4×4, pivot {1,1}
// freunde:leinwand.rakete                       film() k=1 Rakete, pivot = (x+12, ry) Rumpf oben links 12×16, pivot {3,3}
// freunde:leinwand.hase                         film() k=3 Hase, pivot = (bx, y+h-13-hop)        16×20, pivot {1,1}
// freunde:pinnwand                              types[T_PINNWAND].draw (Kork, drei Fotos)        48×28
// freunde:pinnwand.da0 / .da1 / .da2            S._freundeHier[k]: Herz über Foto k (Overlay, gleiche Größe) 48×28
// freunde:kissen.v0 … .v4                       types[T_KISSEN].draw, s.variant 0-4 (pink, teal, gelb, lila, blau) 24×12, pivot {2,12}
// freunde:taschenlampe.aus / .an                types[T_LAMPE].draw, s.on                        16×10
// freunde:taschenlampe.kegel                    Lichtkegel (Code zeichnet mit alpha 0.35/0.3), bei (x+8, y-3) oben links 16×22
// freunde:schuessel                             types[T_SCHUESSEL].draw                          16×12, pivot {0,12}
// --- Hand-Dinge (pivot = Handpunkt) ------------------------------------------------------------------------
// item.freunde:kissen                           items[I_KISSEN].draw                             12×8, pivot {4,6}
// item.freunde:taschenlampe                     items[I_LAMPE].draw (nach rechts, Licht vorn)    12×6, pivot {3,3}
// item.freunde:popcorn                          items[I_POPCORN].draw (Schüssel)                 10×10, pivot {4,6}
// --- Posen (nach rechts gezeichnet, Laufzeit spiegelt) ------------------------------------------------------
// pose.freunde:kissenschlacht.over              poses[P_SCHLACHT].overlay, Kissen an der Hand    14×10, pivot {6,8} = Hand
// pose.freunde:fluestern.over.0-1 (Tag)         poses[P_FLUESTERN].overlay, b = floor(S.time*3)%2 (333 ms), pivot = (F.x+7, headTop+5) 8×10, pivot {0,4}
// pose.freunde:schattenspiel.fleck              lichtfleck(): Lichtfleck (Code zeichnet mit alpha 0.55), pivot = Mitte 26×22, pivot {12,10}
// pose.freunde:schattenspiel.over.hase.0-1      schattentier() k=0, b = floor(S.time*3)%2 (333 ms)  20×16, pivot {8,10} = Fleckmitte
// pose.freunde:schattenspiel.over.hund.0-1      schattentier() k=1                               20×16, pivot {8,10}
// pose.freunde:schattenspiel.over.vogel.0-1     schattentier() k=2                               20×16, pivot {8,10}
// pose.freunde:schattenspiel.over.schnecke.0-1  schattentier() k=3                               20×16, pivot {8,10}
// (P_BURG, P_LAUSCHEN, P_BAUEN, P_POPCORN haben weder draw noch overlay.)
// --- Partikel und Symbole -------------------------------------------------------------------------------------
// p.freunde:feder.0-1 (Tag, 300 ms)             particles[FEDER] (Schaukeln: Code; Frames kippen) 8×6, pivot {4,3}
// p.freunde:popcorn                             particles[POPKORN]                               6×6, pivot {3,3}
// icon.freunde:kissen / :fluestern / :freund    icons[IC_*]                                      14×14
//
// Nicht in diesem Pack: Orte/backdrop, species, looks, faces, charLayers (die Freundeskinder sind Kernfiguren).
// Bleibt Code: Lichtkegel- und Schein-Transparenz, Bewegung der Filmteile, Federn-Schaukeln, Glanz-Durchgang.
import { Sprite, RAMPS, hd } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const R = RAMPS;
const KF = [R.pink, R.teal, R.yellow, R.lilac, R.blue];                  // Kissenfarben wie KISSEN_FARBEN
const DECKE = [R.blue[0], R.blue[2], R.blue[3], R.blue[4], R.cream[3]];  // hellblaue Decke (#8fb8e8 -> blue3)
const INNEN = R.walnut[0], INNEN2 = R.walnut[1];                          // gemütlich dunkel, kein Schwarz
const POP = [R.yellow[1], R.yellow[3], R.yellow[4], R.cream[3], R.cream[4]]; // Popcorn (#fff1c4 / #f2d27a)
const BEAMER = [R.steel[0], R.charcoal[3], R.steel[1], R.steel[2], R.steel[3]];
const LICHT = R.fire[4];                                                   // LICHTFLECK #fff3b0
const SCHATTEN = 'shade';                                                  // Schattentiere (#5a4a6a -> shade)

// ---------------------------------------------------------------- Bausteine

/** Abgerundetes Rechteck als Superellipse (|dx|^n + |dy|^n <= 1): weicher als rrect. */
function squircle(p, x, y, w, h, c, n = 3) {
  const cx = x + w / 2, cy = y + h / 2;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const dx = (x + i + 0.5 - cx) / (w / 2), dy = (y + j + 0.5 - cy) / (h / 2);
    if (Math.abs(dx) ** n + Math.abs(dy) ** n <= 1.02) p.set(x + i, y + j, c);
  }
  return p;
}

/** Kissen in der Box (x, y, w, h) inklusive Umriss: weich, Licht oben links, Delle in der Mitte. */
function kissen(s, x, y, w, h, ramp, { delle = true, zipfel = false } = {}) {
  s.part((p) => {
    squircle(p, x + 1, y + 1, w - 2, h - 2, ramp[2], w > 16 ? 3.2 : 2.8);
    if (zipfel) for (const [qx, qy] of [[x + 1, y + 1], [x + w - 2, y + 1], [x + 1, y + h - 2], [x + w - 2, y + h - 2]]) p.set(qx, qy, ramp[2]);
    p.shadeShape(ramp[2], ramp, { depth: 2, highlight: 1 });
    const gw = Math.max(2, Math.round(w / 4));
    p.rect(x + 3, y + 2, gw, 1, ramp[4]).rect(x + 2, y + 3, 2, 1, ramp[4]);
    if (delle) {
      const cx = x + (w >> 1), cy = y + (h >> 1);
      p.rect(cx - 1, cy - 1, 2, 1, ramp[1]).rect(cx - 1, cy, 2, 1, ramp[3]);
    }
  }, ramp);
  if (zipfel) {                                   // Quasten an den Ecken
    for (const [qx, qy] of [[x - 1, y], [x + w - 1, y], [x - 1, y + h - 2], [x + w - 1, y + h - 2]]) {
      s.rect(qx, qy, 2, 2, ramp[1]).set(qx + (qx < x ? 0 : 1), qy + (qy > y ? 1 : 0), ramp[0]);
    }
  }
  return s;
}

/** Herz (7×6) mit Umriss, oben links bei (x, y). */
function herz(s, x, y, ramp = R.pink) {
  s.ascii([
    '.oo.oo.',
    'oPLoPPo',
    'oLPPPPo',
    '.oPPPo.',
    '..oPo..',
    '...o...',
  ], { o: ramp[0], P: ramp[2], L: ramp[4] }, x, y);
  return s;
}

// ---------------------------------------------------------------- Kissenburg (36×20)

function burg(st, { used = false, kichern = false, wv = 0 } = {}) {
  const top = st >= 3 ? 18 : 0;                  // Fahne ragt 9 logische px über den Typ
  const s = new Sprite(72, 40 + top);
  const Y = (v) => v + top;

  // Decke als Unterlage (R(x+1, y+h-2, w-2, 2, DECKE_D))
  s.part((p) => {
    p.rect(3, Y(35), 66, 4, DECKE[2]);
    p.rect(3, Y(35), 66, 1, DECKE[3]);
    p.rect(3, Y(38), 66, 1, DECKE[1]);
    p.pattern(6, Y(36), 60, 2, DECKE[1], { kind: 'stripes', step: 8, only: DECKE[2] });
  }, DECKE);

  if (st === 0) {                                // Kissenhaufen
    kissen(s, 6, Y(24), 22, 12, KF[1]);
    kissen(s, 44, Y(22), 22, 14, KF[3]);
    kissen(s, 22, Y(18), 26, 14, KF[2]);
  }
  if (st >= 2 && !used) {                         // darunter ist es gemütlich dunkel
    s.rect(18, Y(12), 36, 23, INNEN);
    s.rect(18, Y(31), 36, 4, INNEN2).dither(18, Y(29), 36, 2, INNEN2, { only: INNEN });
  }
  if (st >= 1) {                                  // Wände links und rechts
    kissen(s, 0, Y(18), 18, 14, KF[0]); kissen(s, 2, Y(6), 16, 13, KF[2]);
    kissen(s, 54, Y(18), 18, 14, KF[1]); kissen(s, 54, Y(6), 16, 13, KF[3]);
  }
  if (st === 1) {                                 // Decke liegt bereit (zusammengelegt)
    s.part((p) => {
      p.rect(21, Y(25), 30, 6, DECKE[2]);
      p.rect(21, Y(25), 30, 1, DECKE[3]).rect(21, Y(28), 30, 1, DECKE[1]).rect(21, Y(29), 30, 1, DECKE[3]);
      p.rect(21, Y(30), 30, 1, DECKE[1]);
      for (let i = 0; i < 3; i++) p.rect(25 + i * 9, Y(26), 4, 2, DECKE[1]);
      p.set(22, Y(25), DECKE[4]);
    }, DECKE);
  }
  if (st >= 2) {                                  // Deckendach mit Karos und Fransen
    s.part((p) => {
      p.rrect(3, Y(3), 66, 10, DECKE[2], 2);
      p.rect(4, Y(3), 64, 1, DECKE[3]).rect(3, Y(4), 1, 7, DECKE[3]);
      p.rect(5, Y(4), 20, 1, DECKE[4]);
      p.rect(4, Y(12), 64, 1, DECKE[1]).rect(68, Y(5), 1, 7, DECKE[1]);
      p.pattern(4, Y(6), 64, 6, DECKE[1], { kind: 'check', step: 3, only: DECKE[2] });   // Karos
    }, DECKE);
    for (let i = 0; i < 9; i++) s.rect(4 + i * 8, Y(14), 2, 2, DECKE[1]).rect(4 + i * 8, Y(16), 2, 1, DECKE[0]);
    if (kichern && !used) {                       // Kichern: fröhliche Augen im Dunkeln
      for (const [ex, ey] of [[25, 22], [30, 22], [41, 24], [46, 24]]) {
        s.set(ex, Y(ey) + 1, 'cream3').set(ex + 1, Y(ey), 'cream3').set(ex + 2, Y(ey) + 1, 'cream3');
      }
      s.set(28, Y(26), R.pink[2]).set(44, Y(28), R.pink[2]);
    }
  }
  // vorne
  kissen(s, 2, Y(30), 20, 10, KF[4]);
  kissen(s, 50, Y(30), 20, 10, KF[0]);

  if (st >= 3) {                                  // Fahne (Form wechselt)
    s.rect(34, 3, 1, 20, R.wood[3]).rect(35, 3, 1, 20, R.wood[1]);
    s.rect(34, 0, 2, 1, R.gold[3]).rect(33, 1, 4, 2, R.gold[2]).set(34, 1, R.gold[4]).rect(35, 2, 2, 1, R.gold[1]);
    s.part((p) => {
      const pts = wv ? [[36, 3], [45, 5], [47, 8], [36, 10]] : [[36, 3], [48, 5], [43, 7], [36, 10]];
      p.poly(pts, R.red[2]);
      p.shadeShape(R.red[2], R.red, { depth: 1, highlight: 1 });
      p.set(39, 6, R.yellow[3]).set(40, 6, R.yellow[2]).set(39, 7, R.yellow[2]);
    }, R.red);
  }
  return s;
}

// ---------------------------------------------------------------- Popcornmaschine (10×16, Knauf +1 oben)

const POP_AN = [
  [[3, 3, 'p'], [6, 2, 'p'], [4, 4, 'w']],
  [[4, 2, 'p'], [5, 3, 'p'], [4, 3, 'w']],
  [[5, 3, 'p'], [4, 2, 'p'], [4, 2, 'w']],
];

function korn(s, x, y, gross = true) {           // ein Popcornkorn (3×3 bzw. 2×2)
  if (gross) s.rect(x, y + 1, 3, 1, POP[2]).rect(x + 1, y, 1, 3, POP[2]).set(x, y + 1, POP[3]).set(x + 2, y + 1, POP[1]).set(x + 1, y + 2, POP[1]);
  else s.rect(x, y, 2, 2, POP[2]).set(x + 1, y + 1, POP[1]);
  return s;
}

function popcornmaschine(b = -1) {
  const s = new Sprite(20, 34);
  // Wagen
  s.part((p) => {
    p.rect(1, 19, 18, 10, R.red[2]);
    p.shadeShape(R.red[2], R.red, { depth: 2, highlight: 1 });
    p.rect(1, 21, 18, 1, R.red[3]);
    p.rect(1, 26, 18, 1, R.red[1]);
    p.rect(8, 23, 4, 2, R.gold[2]).set(8, 23, R.gold[4]).rect(9, 22, 2, 4, R.gold[2]).set(9, 22, R.gold[3]).set(11, 24, R.gold[1]);
  }, R.red);
  // Räder
  for (const wx of [3.5, 15.5]) {
    s.part((p) => {
      p.shadeEllipse(wx, 31, 1.6, 1.6, R.charcoal);
      p.set(Math.round(wx), 31, R.steel[3]);
    }, R.charcoal);
  }
  // Glaskasten mit Popcorn
  s.part((p) => {
    p.rect(3, 5, 14, 13, R.glass[2]);
    p.rect(3, 5, 14, 1, R.glass[3]).rect(3, 5, 1, 13, R.glass[3]);
    p.line(12, 6, 15, 9, R.glass[3]).line(13, 6, 16, 9, R.glass[3]);
    // Haufen
    p.rect(4, 14, 12, 4, POP[2]);
    for (const [cx, cy] of [[5, 14], [8, 13], [11, 13], [14, 14]]) p.circle(cx, cy, 1.5, POP[2]);
    for (const [kx, ky] of [[6, 14], [12, 16], [9, 16], [4, 17], [14, 15]]) p.set(kx, ky, POP[1]);
    for (const [kx, ky] of [[7, 13], [10, 12], [13, 13], [5, 15]]) p.set(kx, ky, POP[3]);
    p.rect(4, 17, 12, 1, POP[1]);
    if (b >= 0) for (const [lx, ly, c] of POP_AN[b]) korn(p, lx * 2, ly * 2 + 2, c === 'p');
    p.set(4, 6, R.glass[4]).set(5, 6, R.glass[4]).set(4, 7, R.glass[4]);
  }, R.red);
  if (b >= 0) for (const [lx, ly, c] of POP_AN[b]) if (c === 'w') s.set(lx * 2 + 1, ly * 2 + 3, R.cream[4]);
  // Dach mit Knauf
  s.part((p) => {
    p.rect(1, 2, 18, 2, R.red[2]);
    p.rect(1, 2, 18, 1, R.red[3]).set(2, 2, R.red[4]);
    p.rect(1, 4, 18, 1, R.red[1]);
  }, R.red);
  s.rect(9, 0, 2, 1, R.gold[3]).rect(8, 1, 4, 1, R.gold[2]).set(9, 1, R.gold[4]);
  return s;
}

// ---------------------------------------------------------------- Zelt (30×18, Heringe ±1)

function zelt({ offen = false, licht = false, nur = null } = {}) {
  const s = new Sprite(64, 36);
  if (nur === 'schein') {                         // Zeltform für den warmen Schein (Code: alpha 0.22)
    s.poly([[32, 4], [60, 35], [4, 35]], 'lightWarm');
    return s;
  }
  if (nur !== 'leuchten') {
    // Heringe
    s.rect(0, 33, 2, 3, R.wood[1]).set(0, 33, R.wood[3]).rect(62, 33, 2, 3, R.wood[1]).set(62, 33, R.wood[3]);
    // Stange
    s.rect(31, 0, 1, 4, R.wood[3]).rect(32, 0, 1, 4, R.wood[1]);
    // Zeltplane
    s.part((p) => {
      p.poly([[32, 2], [61.5, 35], [2.5, 35]], R.green[2]);
      p.shadeShape(R.green[2], R.green, { depth: 2, highlight: 2 });
      p.rect(3, 33, 58, 1, R.green[1]);
      // Nähte vom First zu den Ecken
      p.line(31, 6, 16, 32, R.green[3]);
      p.line(32, 6, 47, 32, R.green[1]);
    }, R.green);
    s.rect(2, 35, 60, 1, R.green[0]);
    if (offen) {                                  // Eingang offen, Planen seitlich gerafft
      s.part((p) => {
        p.poly([[32, 13], [44, 35], [20, 35]], INNEN);
        p.rect(24, 33, 16, 2, INNEN2);
        p.dither(26, 31, 12, 2, INNEN2, { only: INNEN });
      }, null);
      for (const [fx, d] of [[19, -1], [42, 1]]) {
        s.part((p) => {
          p.rrect(fx, 22, 4, 10, R.green[3], 1);
          p.rect(fx + (d > 0 ? 3 : 0), 23, 1, 8, R.green[1]);
          p.rect(fx, 26, 4, 1, R.yellow[2]);
        }, R.green);
      }
    } else {                                      // Reißverschluss mit gelbem Zipper
      s.rect(31, 13, 2, 22, R.green[1]);
      for (let yy = 14; yy < 35; yy += 2) s.set(31, yy, R.green[0]).set(32, yy + 1, R.green[0]);
      s.rect(33, 21, 2, 3, R.yellow[2]).set(33, 21, R.yellow[4]).set(34, 23, R.yellow[1]);
    }
  }
  // Laterne
  const an = licht || offen;
  if (nur === 'leuchten') {
    s.rect(31, 9, 4, 4, R.lamp[2]).rect(32, 10, 2, 2, R.lamp[4]);
    return s;
  }
  s.set(32, 5, R.steel[1]).set(32, 6, R.steel[1]);
  s.part((p) => {
    p.rect(31, 7, 4, 2, R.steel[2]).set(31, 7, R.steel[3]);
    p.rect(31, 9, 4, 4, an ? R.lamp[2] : R.cream[1]);
    if (an) p.rect(32, 10, 2, 2, R.lamp[4]); else p.set(31, 9, R.cream[3]).set(34, 12, R.steel[2]);
    p.rect(31, 13, 4, 1, R.steel[1]);
  }, R.steel);
  return s;
}

// ---------------------------------------------------------------- Leinwand (30×26, Stange ±1)

function leinwand(an) {
  const s = new Sprite(64, 54);
  // Beine, Füße
  for (const lx of [8, 54]) s.rect(lx, 38, 1, 14, R.steel[2]).rect(lx + 1, 38, 1, 14, R.steel[1]);
  s.rect(30, 38, 1, 12, R.steel[2]).rect(31, 38, 1, 12, R.steel[1]);
  for (const fx of [6, 52]) s.part((p) => p.rect(fx + 1, 52, 4, 1, R.charcoal[3]).set(fx + 1, 52, R.charcoal[4]), R.charcoal);
  // Tuch
  s.part((p) => {
    p.rect(3, 4, 58, 34, R.cream[3]);
    p.rect(3, 36, 58, 2, R.cream[1]);
    p.rect(60, 4, 1, 34, R.cream[1]);
    p.rect(6, 8, 52, 28, R.cream[2]);                       // Bildfläche (LEIN)
    p.rect(6, 8, 52, 1, R.cream[1]).rect(6, 8, 1, 28, R.cream[1]);
    if (!an) p.rect(9, 11, 3, 1, R.cream[4]).set(9, 12, R.cream[4]).line(48, 33, 54, 27, R.cream[3]);
  }, R.cream);
  s.rect(2, 38, 60, 1, R.steel[1]);                          // Zugleiste unten
  // Rolle oben
  s.part((p) => {
    p.rect(1, 1, 62, 2, R.steel[2]);
    p.rect(1, 1, 62, 1, R.steel[3]).set(3, 1, R.steel[4]);
  }, R.steel);
  s.rect(0, 0, 2, 4, R.charcoal[2]).rect(62, 0, 2, 4, R.charcoal[2]);
  // Beamer am Boden
  s.part((p) => {
    p.rect(39, 45, 12, 8, BEAMER[2]);
    p.rect(39, 45, 12, 1, BEAMER[3]).rect(39, 52, 12, 1, BEAMER[1]);
    for (let i = 0; i < 3; i++) p.rect(44 + i * 2, 47, 1, 4, BEAMER[1]);
  }, BEAMER);
  s.part((p) => {
    p.circle(38, 48.5, 2, an ? R.lamp[2] : R.steel[3]);
    p.set(37, 47, an ? R.lamp[4] : R.cream[4]);
    if (an) p.set(39, 50, R.lamp[1]);
  }, R.steel);
  return s;
}

// Filmbilder 52×28, alle mittelhell (kein Aufblitzen beim Wechsel)
function film(k) {
  const s = new Sprite(52, 28);
  if (k === 0) {                                  // Meer
    s.rect(0, 0, 52, 28, R.sky[1]);
    for (const [x, y, w] of [[4, 3, 6], [22, 5, 8], [38, 2, 6]]) s.rect(x, y, w, 1, R.sky[3]);
    s.rect(0, 20, 52, 8, R.blue[2]).rect(0, 20, 52, 1, R.blue[3]);
    for (const [x, y] of [[10, 24], [30, 25], [44, 23]]) s.rect(x, y, 3, 2, R.sand[2]).set(x, y, R.sand[3]);
    for (const [sx, h] of [[6, 10], [46, 8]]) {
      for (let j = 0; j < h; j++) s.set(sx + ((j >> 1) % 2), 21 - j, j % 2 ? R.green[3] : R.green[2]);
    }
  } else if (k === 1) {                           // Weltall mit Sternen
    s.rect(0, 0, 52, 28, R.lavender[1]);
    for (const [x, y] of [[6, 6], [40, 4], [14, 20], [46, 18]]) s.sparkle(x, y, LICHT, 1, R.lamp[2]);
    for (const [x, y] of [[26, 3], [3, 14], [34, 24], [49, 9]]) s.set(x, y, R.lamp[3]);
    s.shadeEllipse(9, 9, 3, 3, R.pink);
    s.rect(4, 9, 11, 1, R.yellow[3]).set(4, 9, R.yellow[1]).set(14, 9, R.yellow[1]);
  } else if (k === 2) {                           // Regenbogen und Sonne
    s.rect(0, 0, 52, 28, R.glass[2]);
    const bands = [R.red[2], R.orange[2], R.yellow[2], R.green[2]];
    for (let y = 0; y < 28; y++) for (let x = 0; x < 52; x++) {
      const d = Math.hypot(x + 0.5 - 26, (y + 0.5 - 26) * 1.0);
      const i = Math.floor((17 - d) / 2);
      if (d <= 17 && i >= 0 && i < 4 && y < 25) s.set(x, y, bands[i]);
    }
    for (const cx of [10, 42]) { s.ellipse(cx, 23, 4, 2, R.cream[3]); s.rect(cx - 3, 24, 7, 1, R.cream[1]); }
    s.shadeEllipse(46, 5, 3, 3, R.yellow);
    for (const [x, y] of [[46, 0], [41, 5], [50, 9], [42, 9]]) s.set(x, y, R.yellow[3]);
    s.rect(0, 25, 52, 3, R.green[2]).rect(0, 25, 52, 1, R.green[3]);
  } else {                                        // Wiese
    s.rect(0, 0, 52, 28, R.teal[4]);
    s.ellipse(9, 5, 4, 2, R.cream[3]).ellipse(13, 4, 3, 2, R.cream[3]).rect(6, 7, 10, 1, R.cream[1]);
    s.rect(0, 20, 52, 8, R.green[2]).rect(0, 20, 52, 1, R.green[3]);
    for (const x of [3, 15, 27, 33, 47]) s.set(x, 19, R.green[2]).set(x + 1, 18, R.green[3]);
    for (const x of [6, 21, 41]) s.set(x, 23, R.green[1]).set(x + 1, 22, R.green[1]);
    for (const [fx, c] of [[8, R.pink], [38, R.yellow]]) {
      s.rect(fx + 1, 17, 1, 3, R.green[1]);
      s.rect(fx, 15, 3, 1, c[2]).rect(fx + 1, 14, 1, 3, c[2]).set(fx + 1, 15, R.yellow[4] === c[4] ? R.orange[2] : R.yellow[2]);
    }
  }
  return s;
}

function fisch() {                                // nach rechts schwimmend, Schwanz links
  const s = new Sprite(14, 8);
  s.part((p) => {                                  // Schwanz und Rückenflosse
    p.poly([[1, 1], [4.5, 4], [1, 7]], R.orange[1]);
    p.rect(1, 3, 1, 2, null);
    p.poly([[6, 2], [8.5, 0.5], [9.5, 2]], R.orange[1]);
  }, R.orange);
  s.part((p) => {
    p.ellipse(8, 4, 4.4, 2.4, R.orange[2]);
    p.shadeShape(R.orange[2], R.orange, { depth: 1, highlight: 1 });
    p.set(6, 3, R.orange[4]).set(7, 3, R.orange[4]);
    p.rect(7, 4, 1, 2, R.orange[3]);
    p.eye(10, 3, { w: 1, h: 2 });
  }, R.orange);
  return s;
}

function blase() {
  const s = new Sprite(4, 4);
  s.rect(1, 0, 2, 1, R.water[4]).rect(0, 1, 1, 2, R.water[4]).rect(3, 1, 1, 2, R.water[3]).rect(1, 3, 2, 1, R.water[3]).set(1, 1, R.cream[4]);
  return s;
}

function rakete() {
  const s = new Sprite(12, 16);
  s.part((p) => {
    p.rect(1, 9, 2, 4, R.red[2]).rect(9, 9, 2, 4, R.red[1]);       // Flossen
  }, R.red);
  s.part((p) => {
    p.rect(3, 3, 6, 10, R.porcelain[2]);
    p.rect(3, 3, 1, 10, R.porcelain[3]).rect(8, 3, 1, 10, R.porcelain[1]);
    p.rect(4, 1, 4, 2, R.red[2]).rect(5, 0, 2, 1, R.red[3]);          // Spitze
    p.circle(5.5, 6.5, 1.2, R.blue[2]); p.set(5, 6, R.blue[4]);      // Fenster
  }, R.porcelain);
  s.rect(4, 13, 4, 1, R.orange[2]).rect(5, 14, 2, 1, R.yellow[2]).set(5, 15, R.yellow[3]);
  return s;
}

function hase() {                                 // nach rechts, Ohren hoch
  const s = new Sprite(16, 20);
  s.part((p) => {
    p.ellipse(6, 14.5, 4.6, 3.6, R.cream[3]);                       // Körper
    p.ellipse(11.5, 9.5, 3, 2.7, R.cream[3]);                       // Kopf
    p.ellipse(10, 4, 1, 3, R.cream[3]).ellipse(13, 4.5, 1, 2.6, R.cream[3]); // Ohren
    p.shadeShape(R.cream[3], R.cream, { depth: 1, highlight: 0 });
    p.set(10, 3, R.pink[3]).set(10, 4, R.pink[3]).set(13, 4, R.pink[3]);
    p.eye(12, 8, { w: 1, h: 2 });
    p.set(14, 10, R.pink[2]).set(12, 11, 'cheek');
    p.rect(8, 17, 3, 1, R.cream[4]);
  }, R.cream);
  s.part((p) => p.circle(1.5, 13.5, 1.1, R.cream[4]), R.cream);    // Schwänzchen
  return s;
}

// ---------------------------------------------------------------- Pinnwand (24×14)

const FREUNDE = [                                  // Mila, Jona, Ayla (Haut, Haar, Frisur, Hemd)
  { skin: R.skinDeep, hair: R.hairBlack, stil: 'short', hemd: R.green },
  { skin: R.skin, hair: R.hairRed, stil: 'long', hemd: R.blue },
  { skin: R.skinBrown, hair: R.hairBrown, stil: 'pigtails', hemd: R.yellow },
];

function pinnwand(da = -1) {
  const s = new Sprite(48, 28);
  if (da >= 0) return herz(s, 4 + da * 14 + 5, 0);
  s.part((p) => {
    p.rect(1, 1, 46, 26, R.wood[2]);
    p.rect(1, 1, 46, 1, R.wood[3]).rect(1, 1, 1, 26, R.wood[3]);
    p.rect(1, 26, 46, 1, R.wood[1]).rect(46, 1, 1, 26, R.wood[1]);
    p.rect(3, 3, 42, 22, R.wood[3]);                          // Kork
    p.rect(3, 3, 42, 1, R.wood[1]).rect(3, 3, 1, 22, R.wood[1]);
    p.rect(4, 23, 41, 2, R.wood[2]);
    p.pattern(5, 5, 39, 17, R.wood[2], { kind: 'dots', step: 4, only: R.wood[3] });
    p.set(2, 2, R.wood[4]);
  }, R.wood);
  for (let k = 0; k < 3; k++) {
    const f = FREUNDE[k], x = 4 + k * 14;
    s.rect(x + 1, 7, 12, 16, R.wood[1]);                       // kleiner Schatten auf dem Kork
    s.rect(x, 6, 12, 16, R.cream[3]).rect(x + 1, 7, 10, 11, R.glass[3]);
    s.rect(x, 21, 12, 1, R.cream[1]).rect(x + 11, 6, 1, 16, R.cream[1]);
    // Hemd
    s.rect(x + 2, 16, 8, 2, f.hemd[2]).set(x + 2, 16, f.hemd[3]);
    // Haare hinten (lang)
    if (f.stil === 'long') s.rect(x + 2, 9, 8, 9, f.hair[1]);
    // Gesicht
    s.rect(x + 3, 9, 6, 7, f.skin[2]).rect(x + 2, 10, 8, 5, f.skin[2]);
    s.rect(x + 8, 11, 1, 4, f.skin[1]).set(x + 3, 10, f.skin[3]);
    s.set(x + 4, 12, 'eye').set(x + 4, 13, 'eye').set(x + 7, 12, 'eye').set(x + 7, 13, 'eye');
    s.set(x + 4, 12, 'eyeHi').set(x + 7, 12, 'eyeHi');
    s.set(x + 3, 14, f.skin === R.skinDeep ? 'cheekDeep' : 'cheek').set(x + 8, 14, f.skin === R.skinDeep ? 'cheekDeep' : 'cheek');
    s.rect(x + 5, 15, 2, 1, 'mouth');
    // Haare vorn
    s.rect(x + 3, 8, 6, 1, f.hair[2]).rect(x + 2, 9, 8, 2, f.hair[2]).set(x + 3, 8, f.hair[3]).set(x + 4, 9, f.hair[3]);
    s.rect(x + 7, 10, 3, 1, f.hair[2]);
    if (f.stil === 'pigtails') for (const px of [x + 1, x + 9]) s.rect(px, 11, 2, 3, f.hair[2]).set(px, 11, f.hair[3]).set(px + 1, 13, f.hair[1]);
    if (f.stil === 'long') s.rect(x + 2, 11, 1, 6, f.hair[2]).rect(x + 9, 11, 1, 6, f.hair[1]);
    // Pinnnadel
    s.rect(x + 4, 3, 3, 3, R.red[2]).set(x + 4, 3, R.red[4]).set(x + 6, 5, R.red[1]).set(x + 5, 6, R.steel[1]);
  }
  return s;
}

// ---------------------------------------------------------------- Kleinkram

function kissenTyp(v) {                           // 10×6, Quasten ragen 1 logisch heraus
  const s = new Sprite(24, 12);
  return kissen(s, 2, 2, 20, 10, KF[v], { zipfel: true });
}

function taschenlampe(an) {
  const s = new Sprite(16, 10);
  s.part((p) => {
    p.rrect(1, 3, 10, 6, R.blue[2], 1);
    p.shadeShape(R.blue[2], R.blue, { depth: 1, highlight: 1 });
    for (const gx of [3, 5, 7]) p.rect(gx, 5, 1, 3, R.blue[1]);
    p.rect(8, 3, 2, 1, an ? R.yellow[2] : R.red[2]);              // Schalter
  }, R.blue);
  s.part((p) => {
    p.rect(11, 1, 4, 8, R.steel[2]);
    p.rect(11, 1, 4, 1, R.steel[3]).rect(11, 8, 4, 1, R.steel[1]);
    p.rect(13, 2, 2, 6, an ? R.lamp[2] : R.glass[3]);
    p.set(13, 2, an ? R.lamp[4] : R.cream[4]);
  }, R.steel);
  return s;
}

function kegel() {                                // Lichtkegel, Code zeichnet ihn halbdurchsichtig
  const s = new Sprite(16, 22);
  s.poly([[0, 4], [16, 0], [16, 22], [0, 18]], 'lightWarm');
  return s;
}

function schuessel() {                            // 8×5, Popcorn ragt 1 logisch heraus
  const s = new Sprite(16, 12);
  s.part((p) => {                                  // Popcornberg
    p.rect(3, 3, 10, 4, POP[2]);
    for (const [cx, cy] of [[4, 3], [7, 2], [10, 2], [12, 4], [5, 1], [10, 1]]) p.circle(cx, cy, 1.3, POP[2]);
    for (const [kx, ky] of [[6, 4], [9, 3], [11, 5], [4, 5]]) p.set(kx, ky, POP[1]);
    for (const [kx, ky] of [[4, 2], [7, 1], [10, 1]]) p.set(kx, ky, POP[3]);
  }, POP);
  s.part((p) => {                                  // Schüssel
    p.rect(1, 6, 14, 3, R.teal[2]).rect(2, 9, 12, 1, R.teal[2]).rect(4, 10, 8, 1, R.teal[2]);
    p.rect(1, 6, 14, 1, R.teal[3]).set(2, 6, R.teal[4]);
    p.rect(2, 8, 12, 1, R.teal[4]);
    p.rect(13, 7, 2, 1, R.teal[1]).rect(11, 9, 3, 1, R.teal[1]).rect(5, 10, 7, 1, R.teal[1]);
  }, R.teal);
  return s;
}

// Hand-Dinge
function itemKissen() {
  const s = new Sprite(12, 8);
  return kissen(s, 0, 0, 12, 8, R.pink, { delle: false });
}
function itemLampe() {
  const s = new Sprite(12, 6);
  s.part((p) => { p.rect(1, 2, 7, 3, R.blue[2]); p.rect(1, 2, 7, 1, R.blue[3]); p.rect(5, 2, 1, 1, R.yellow[2]); }, R.blue);
  s.part((p) => { p.rect(8, 1, 2, 4, R.steel[2]); p.set(8, 1, R.steel[3]); p.rect(10, 1, 1, 4, R.lamp[2]); p.set(10, 2, R.lamp[4]); }, R.steel);
  return s;
}
function itemPopcorn() {
  const s = new Sprite(10, 10);
  s.part((p) => {
    p.rect(2, 2, 6, 3, POP[2]);
    for (const [cx, cy] of [[3, 2], [6, 2], [2, 4], [8, 4], [5, 1]]) p.circle(cx, cy, 1, POP[2]);
    p.set(4, 3, POP[1]).set(6, 4, POP[1]).set(3, 2, POP[3]).set(6, 1, POP[3]);
  }, POP);
  s.part((p) => {
    p.rect(1, 5, 8, 2, R.teal[2]).rect(2, 7, 6, 1, R.teal[2]);
    p.rect(1, 5, 8, 1, R.teal[3]).set(1, 5, R.teal[4]).rect(3, 7, 5, 1, R.teal[1]);
  }, R.teal);
  return s;
}

// Pose-Overlays
function schlachtKissen() {
  const s = new Sprite(14, 10);
  return kissen(s, 0, 0, 14, 10, R.pink, { delle: true });
}

function fluestern(b) {                           // Flüsterbögen nach rechts, Bezugspunkt (0,4)
  const s = new Sprite(8, 10);
  const c = R.blue[2], c2 = R.blue[3];
  s.set(0, 2, c2).set(1, 3, c).set(2, 4, c).set(2, 5, c).set(1, 6, c).set(0, 7, c2);
  if (b) s.set(3, 0, c2).set(4, 1, c).set(5, 2, c).set(6, 3, c).set(6, 4, c).set(6, 5, c).set(6, 6, c).set(5, 7, c).set(4, 8, c).set(3, 9, c2);
  return s;
}

function lichtfleck() {                           // 13×11 logisch, Mitte bei (12,10)
  const s = new Sprite(26, 22);
  s.rrect(0, 2, 26, 18, LICHT, 4).rrect(2, 0, 22, 22, LICHT, 4);
  return s;
}

// Schattentiere: Bezugspunkt (Fleckmitte) bei (8, 10); flach, ohne Umriss
function schattentier(k, b) {
  const s = new Sprite(20, 16);
  const c = SCHATTEN;
  if (k === 0) {                                  // Hase
    s.ellipse(9, 11, 4, 2.5, c);
    s.ellipse(12.5, 7.5, 2.5, 2.2, c);
    s.rect(11, 1 + b * 2, 2, 6 - b * 2, c).rect(14, 1, 2, 5, c);
    s.circle(5, 10, 1.2, c);
  } else if (k === 1) {                           // Hund
    s.rrect(3, 10, 12, 4, c, 1);
    s.rrect(13, 6, 6, 6, c, 1);
    s.rect(13, 4, 2, 3, c).rect(18, 8, 2, 2, c);
    s.rect(1, 8 - b * 2, 2, 3, c).set(2, 11 - b, c);
    s.rect(3, 14, 2, 2, c).rect(11, 14, 2, 2, c);
  } else if (k === 2) {                           // Vogel
    s.ellipse(9.5, 9, 3, 2, c);
    s.rect(2, 6 - b * 2, 6, 2, c).rect(12, 6 - b * 2, 6, 2, c);
    s.set(13, 9, c).set(14, 9, c);
  } else {                                        // Schnecke
    s.rrect(4, 12, 13, 4, c, 1);
    s.circle(9.5, 9, 3.2, c);
    s.rect(15, 8 - b * 2, 1, 4 + b * 2, c).rect(17, 6 - b * 2, 1, 6 + b * 2, c).rect(16, 11, 2, 2, c);
  }
  return s;
}

// Partikel
function feder(n) {
  const s = new Sprite(8, 6);
  const pts = n ? [[1, 4], [2, 3], [3, 3], [4, 2], [5, 2], [6, 1]] : [[1, 1], [2, 2], [3, 2], [4, 3], [5, 3], [6, 4]];
  for (const [x, y] of pts) s.set(x, y, 'cream3').set(x, y + (n ? -1 : 1), R.cream[4]);
  s.set(n ? 0 : 0, n ? 5 : 0, R.steel[2]);
  s.set(n ? 7 : 7, n ? 0 : 5, R.cream[1]);
  return s;
}

function popkorn() {
  const s = new Sprite(6, 6);
  s.part((p) => {
    p.rect(1, 2, 4, 2, POP[2]).rect(2, 1, 2, 4, POP[2]);
    p.set(1, 2, POP[3]).set(2, 1, POP[4]).set(4, 3, POP[1]).set(3, 4, POP[1]);
  }, POP);
  return s;
}

// Symbole 14×14
function iconKissen() {
  const s = new Sprite(14, 14);
  return kissen(s, 2, 3, 10, 8, R.pink, { zipfel: true });
}

function iconFluestern() {
  const s = new Sprite(14, 14);
  s.part((p) => {                                  // Mund
    p.ellipse(4, 7, 3.4, 2.4, R.red[2]);
    p.shadeShape(R.red[2], R.red, { depth: 1, highlight: 1 });
    p.rect(2, 7, 5, 1, R.pink[4]);
  }, R.red);
  const c = R.blue[2], c0 = R.blue[1];
  s.set(9, 4, c0).set(10, 5, c).set(10, 6, c).set(10, 7, c).set(10, 8, c).set(9, 9, c0);
  s.set(11, 2, c0).set(12, 3, c).set(12, 4, c).set(13, 5, c).set(13, 6, c).set(13, 7, c).set(13, 8, c).set(12, 9, c).set(12, 10, c).set(11, 11, c0);
  return s;
}

function iconFreund() {
  const s = new Sprite(14, 14);
  const kopf = (p, x0) => {                        // 5×5-Kopf, Haare oben
    p.rect(x0, 5, 5, 4, R.skin[2]).rect(x0 + 1, 9, 3, 1, R.skin[2]);
    p.rect(x0, 4, 5, 2, R.hairBrown[1]).set(x0 + 1, 4, R.hairBrown[2]).set(x0, 6, R.hairBrown[1]).set(x0 + 4, 6, R.hairBrown[1]);
    p.set(x0 + 1, 7, 'eye').set(x0 + 3, 7, 'eye');
  };
  s.part((p) => { p.rect(1, 11, 5, 3, R.blue[2]); p.rect(1, 11, 5, 1, R.blue[3]); }, R.blue);
  s.part((p) => { p.rect(8, 11, 5, 3, R.teal[2]); p.rect(8, 11, 5, 1, R.teal[3]); }, R.teal);
  s.part((p) => kopf(p, 1), R.skin);
  s.part((p) => kopf(p, 8), R.skin);
  s.ascii(['r.r', 'rrr', '.r.'], { r: R.red[2] }, 6, 1).set(6, 1, R.red[3]);
  return s;
}

// ---------------------------------------------------------------- Blatt

const sheet = new SheetBuilder('freunde');
const T = 'freunde:';
// tools/pixel/sheet.mjs (NAME_RE) lehnt ':' noch ab, plan/04 §2.3 verlangt aber die Typ-Id samt Präfix.
// Darum: mit Platzhalter hinzufügen, danach den echten Namen eintragen (Tags prüft add() nicht).
const add = (name, sprite, opts = {}) => {
  sheet.add(name.replace(/:/g, '_C_'), sprite, opts);
  sheet.items[sheet.items.length - 1].name = name;
};
const BURG_PIV = { x: 0, y: 58 };

add(T + 'kissenburg.haufen', burg(0), { logical: [36, 20] });
add(T + 'kissenburg.waende', burg(1), { logical: [36, 20] });
add(T + 'kissenburg.dach', burg(2), { logical: [36, 20] });
add(T + 'kissenburg.dach.benutzt', burg(2, { used: true }), { logical: [36, 20] });
add(T + 'kissenburg.dach.kichern', burg(2, { kichern: true }), { logical: [36, 20] });
for (const [suffix, opts] of [['', {}], ['.benutzt', { used: true }], ['.kichern', { kichern: true }]]) {
  for (let n = 0; n < 2; n++) {
    add(`${T}kissenburg.fertig${suffix}.${n}`, burg(3, { ...opts, wv: n }), { tag: `${T}kissenburg.fertig${suffix}`, duration: 500, pivot: BURG_PIV });
  }
}
add(T + 'popcornmaschine.aus', popcornmaschine(-1), { pivot: { x: 0, y: 34 } });
for (let n = 0; n < 3; n++) add(`${T}popcornmaschine.an.${n}`, popcornmaschine(n), { tag: T + 'popcornmaschine.an', duration: 166, pivot: { x: 0, y: 34 } });
const ZELT_PIV = { x: 2, y: 36 };
add(T + 'zelt.zu', zelt(), { pivot: ZELT_PIV });
add(T + 'zelt.zu.nacht', zelt({ licht: true }), { pivot: ZELT_PIV });
add(T + 'zelt.offen', zelt({ offen: true }), { pivot: ZELT_PIV });
add(T + 'zelt.leuchten', zelt({ nur: 'leuchten' }), { pivot: ZELT_PIV });
add(T + 'zelt.schein', zelt({ nur: 'schein' }), { pivot: ZELT_PIV });
const LW_PIV = { x: 2, y: 54 };
add(T + 'leinwand.aus', leinwand(false), { pivot: LW_PIV });
add(T + 'leinwand.an', leinwand(true), { pivot: LW_PIV });
['meer', 'all', 'regenbogen', 'wiese'].forEach((n, k) => add(`${T}leinwand.film.${n}`, film(k)));
add(T + 'leinwand.fisch', fisch(), { pivot: { x: 2, y: 1 } });
add(T + 'leinwand.blase', blase(), { pivot: { x: 1, y: 1 } });
add(T + 'leinwand.rakete', rakete(), { pivot: { x: 3, y: 3 } });
add(T + 'leinwand.hase', hase(), { pivot: { x: 1, y: 1 } });
add(T + 'pinnwand', pinnwand(), { logical: [24, 14] });
for (let k = 0; k < 3; k++) add(`${T}pinnwand.da${k}`, pinnwand(k), { logical: [24, 14] });
for (let v = 0; v < 5; v++) add(`${T}kissen.v${v}`, kissenTyp(v), { pivot: { x: 2, y: 12 } });
add(T + 'taschenlampe.aus', taschenlampe(false), { logical: [8, 5] });
add(T + 'taschenlampe.an', taschenlampe(true), { logical: [8, 5] });
add(T + 'taschenlampe.kegel', kegel());
add(T + 'schuessel', schuessel(), { pivot: { x: 0, y: 12 } });

add('item.freunde:kissen', itemKissen(), { pivot: { x: 4, y: 6 } });
add('item.freunde:taschenlampe', itemLampe(), { pivot: { x: 3, y: 3 } });
add('item.freunde:popcorn', itemPopcorn(), { pivot: { x: 4, y: 6 } });

add('pose.freunde:kissenschlacht.over', schlachtKissen(), { pivot: { x: 6, y: 8 } });
for (let n = 0; n < 2; n++) add(`pose.freunde:fluestern.over.${n}`, fluestern(n), { tag: 'pose.freunde:fluestern.over', duration: 333, pivot: { x: 0, y: 4 } });
add('pose.freunde:schattenspiel.fleck', lichtfleck(), { pivot: { x: 12, y: 10 } });
['hase', 'hund', 'vogel', 'schnecke'].forEach((name, k) => {
  for (let n = 0; n < 2; n++) {
    add(`pose.freunde:schattenspiel.over.${name}.${n}`, schattentier(k, n), { tag: `pose.freunde:schattenspiel.over.${name}`, duration: 333, pivot: { x: 8, y: 10 } });
  }
});

for (let n = 0; n < 2; n++) add(`p.freunde:feder.${n}`, feder(n), { tag: 'p.freunde:feder', duration: 300, pivot: { x: 4, y: 3 } });
add('p.freunde:popcorn', popkorn(), { pivot: { x: 3, y: 3 } });

add('icon.freunde:kissen', iconKissen());
add('icon.freunde:fluestern', iconFluestern());
add('icon.freunde:freund', iconFreund());

sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 4, cols: 4 });
