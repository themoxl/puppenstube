// HD-Grafik für das Pack „Kegelbahn“ (src/packs/19-kegeln.js), plan/04 H2 Teil 1. Nur Bilder, kein Einbau.
// Start: node src/packs/19-kegeln/art-src/kegeln.mjs [--vorschau]  -> art/kegeln.png + art/kegeln.json
//
// Bestand (19-kegeln.js) und Frames
//   Typen: kegeln:kegelbahn 44×24 (drawBahn), kegeln:kegelspiel 30×13 (drawSpiel). Zustand o.state.kegel
//   (Bitmaske der 9 stehenden Kegel, 512 Fälle) und o.state.neun (Sternlampen 0–5) plus Wurf-/Aufstell-Animation
//   über S.time (_wurfT, _setzT, _trifft, _alt). Kein o.variant, keine eigene Nachtfassung; glow = Sternlampen nachts.
//   Weil die Kegel frei kombiniert fallen, gibt es je Typ ein Gesamtbild (Katalog, Rückfall, alle stehen), ein
//   Grundbild ohne bewegliche Teile (`.leer`) und Teile, die der Einbau (Teil 2) im overlay mit A.spr an den
//   Code-Koordinaten aufsetzt. Pivot = Sprite-Pixel, das auf den genannten logischen Punkt fällt.
//
//   Frame                                   Herkunft (19-kegeln.js)                         Anker (logisch, x/y = objRect)
//   kegeln:kegelbahn                         drawBahn, alle stehen, Kugel im Kasten, neun=0   unten links (Standard)
//   kegeln:kegelbahn.leer                    drawBahn ohne Kegel/Kugel/Aufsteller/Schnur:       unten links (Standard)
//                                            Kegelfang, Bahn, Rinne, Pfosten, Kugelkasten
//   kegeln:kegelbahn.kegel.steht|kippt|liegt kegelStehend/kegelKippt/kegelLiegt (weiß, i≠4)     (px, base) = (x+26+K.x, y+15+K.dy)
//   kegeln:kegelbahn.koenig.steht|kippt|liegt dieselben für den König (i=4, goldenes Krönchen)  wie oben
//   kegeln:kegelbahn.kugel.0–3 (Tag)         zeichneKugel gross (4×4), dreh -> 4 Drehstufen      (bx, by) linke obere Ecke
//   kegeln:kegelbahn.ruecklauf.0–1 (Tag)     zeichneKugel gross+klein (3×3, Rücklauf vorn)      (bx, by)
//   kegeln:kegelbahn.aufsteller.0–5[.zug]    Aufsteller box(x+22, y+dy, 22, 7) mit n Sternlampen   (x+22, y+dy), Pivot (1, 0)
//                                            und Zugschnur + Griff (zug), ein Bild (Einbau: Bahn ≤ 12 drawImage)
//   kegeln:kegelbahn.licht.1–5               glowBahn: n leuchtende Sternlampen genau auf denen   wie der Aufsteller,
//   kegeln:kegelbahn.schein.1–5              des Aufstellers; Schein = weich geweitet (Code: alpha) Pivot (1, 0)
//   kegeln:kegelspiel                        drawSpiel, alle stehen, rote Kugel auf der Matte     unten links (Standard)
//   kegeln:kegelspiel.leer                   drawSpiel nur Filzmatte                             unten links (Standard)
//   kegeln:kegelspiel.kegel.<i>.steht|kippt|liegt  bunte Kegel i=0–8 (BUNT[i]), i=4 König mit Krone (px, base) = (x+14+K.x, y+6+K.dy)
//   kegeln:kegelspiel.kugel.0–3 (Tag)        zeichneKugel klein, rot (3×3)                       (bx, by)
//   p.kegeln:konfetti.<k>.<0|1> (ohne Tag) particles kegeln:konfetti, Farbe KONFETTI[k], 0 = 2×1 waagerecht, 1 = 1×2 senkrecht; (x, y)
//   icon.kegeln:kegel                        icons kegeln:kegel (7×7, auch Miteinander-Rad)       14×14
//   Posen kegeln:werfen/jubeln haben nur face/arms/bob (kein draw/overlay) -> keine Frames.
//   Keine items, species, looks, faces, charLayers, Orte (placements nutzen ausbau:keller).
import { Sprite, RAMPS, hd, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

// plan/04 §2.3: Typ-IDs samt Präfix ('kegeln:kegelbahn'), Doppelpunkt erlaubt. sheet.mjs prüft noch ohne ':',
// darum prüft Blatt selbst und reicht einen Platzhalter durch.
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (!/^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '-'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}

// ---------------------------------------------------------------- Maße aus 19-kegeln.js
const KEGEL = [
  { u: 0, v: 0 }, { u: 1, v: 1 }, { u: 1, v: -1 }, { u: 2, v: 2 }, { u: 2, v: 0 },
  { u: 2, v: -2 }, { u: 3, v: 1 }, { u: 3, v: -1 }, { u: 4, v: 0 },
];
for (const k of KEGEL) { k.x = 3 * k.u - k.v; k.dy = 2 - k.v; }
const REIHE = [3, 1, 6, 0, 4, 8, 2, 7, 5];
const ALLE = 511, KOENIG = 4;
const LAY = {
  bahn: { deck: 26, yb: 15, ball0: 1, ruheY: 10, kugelY: 13 },
  spiel: { deck: 14, yb: 6, ball0: 2, ruheY: 5, kugelY: 5 },
};

// ---------------------------------------------------------------- Farben (nur RAMPS)
const WOOD = RAMPS.wood, BIRCH = RAMPS.birch, WAL = RAMPS.walnut;
const PORZ = RAMPS.porcelain, RED = RAMPS.red, GOLD = RAMPS.gold, GREEN = RAMPS.green;
const LIL = RAMPS.lilac, BLUE = RAMPS.blue, STEEL = RAMPS.steel, YEL = RAMPS.yellow;
// BUNT aus dem Code: red, orange, yellow, green, purple, teal, blue, pink, orange
const BUNT = [RAMPS.red, RAMPS.orange, RAMPS.yellow, RAMPS.green, RAMPS.lilac, RAMPS.teal, RAMPS.blue, RAMPS.pink, RAMPS.orange];
// KONFETTI aus dem Code: red, yellow, blue, green, pink, purple, orange
const KONF = [RAMPS.red, RAMPS.yellow, RAMPS.blue, RAMPS.green, RAMPS.pink, RAMPS.lilac, RAMPS.orange];

// Ton-Legende für die Kegel-Schablonen: L Licht, B Grund, M Halbschatten, S Schatten, G Glanz, R/r Ring
function toene(ramp, weiss) {
  return weiss
    ? { G: ramp[4], L: ramp[3], B: ramp[3], M: ramp[2], S: ramp[1], R: RED[2], r: RED[1], H: RED[3] }
    : { G: ramp[4], L: ramp[3], B: ramp[2], M: ramp[2], S: ramp[1], R: ramp[3], r: ramp[2], H: ramp[4] };
}

// ---------------------------------------------------------------- Kegel
// Schablonen (Körper ohne Umriss). Bahnkegel 2×7 logisch = 4×14, Spielkegel 2×5 = 4×10.
const STEHT = {
  bahn: ['.BM.', 'LGBS', 'LBMS', '.BM.', '.Rr.', '.Rr.', '.BM.', 'LBMS', 'LBMS', 'LBMS', 'LBMS', 'LBMS', 'LBMS', '.MS.'],
  spiel: ['.BM.', 'LGBS', 'LBMS', '.BM.', '.RM.', 'LBMS', 'LBMS', 'LBMS', 'LBMS', '.MS.'],
};
// liegend, Kopf rechts (vom Werfer weg): Bahn 5×2 logisch = 10×4, Spiel 4×2 = 8×4
const LIEGT = {
  bahn: ['.LLLLL.LL.', 'LBBBBBRBGB', 'BMMMMMrMMS', '.SSSSS.SS.'],
  spiel: ['.LLLL.L.', 'LBBBBRGB', 'BMMMMrMS', '.SSSS.S.'],
};

/**
 * Gekippter Kegel: die Steh-Schablone als Profil (Breite je Zeile) um den Fußpunkt gedreht (theta, nach rechts =
 * vom Werfer weg) und neu gerastert. Liefert Schablonen-Zeilen wie STEHT (Tonbuchstaben), Fuß unten links bei
 * (fx, Zeilenzahl). Ring und Glanz bleiben an ihrer Höhe.
 */
function gekippt(rows, theta) {
  const L = rows.length;
  const prof = rows.slice().reverse().map((r) => ({ w: r.replace(/\./g, '').length, ring: /[Rr]/.test(r), glanz: /G/.test(r) }));
  const W = 12, H = L + 1, fx = 2, bcx = fx + 2, bcy = H;
  const sn = Math.sin(theta), cs = Math.cos(theta);
  const out = [];
  for (let y = 0; y < H; y++) {
    let row = '';
    for (let x = 0; x < W; x++) {
      const dx = x + 0.5 - bcx, dy = y + 0.5 - bcy;
      const t = -dy * cs + dx * sn, q = dx * cs + dy * sn;
      const k = Math.floor(t);
      if (k < 0 || k >= L) { row += '.'; continue; }
      const hw = prof[k].w / 2 + (prof[k].w <= 2 ? 0.45 : 0.1);   // schmaler Hals: nicht abreißen
      if (Math.abs(q) >= hw) { row += '.'; continue; }
      let c = q < -hw + 1 ? 'L' : q > hw - 1 ? 'S' : q < 0 ? 'B' : 'M';
      if (prof[k].ring) c = q < 0 ? 'R' : 'r';
      else if (prof[k].glanz && c === 'B') c = 'G';
      row += c;
    }
    out.push(row);
  }
  while (out.length && !/[^.]/.test(out[0])) out.shift();
  return { rows: out, fx };
}

/** Krönchen (gold, 6 breit) über dem Kopf: Zacken außen und Mitte. */
function krone(p, x, y) {
  p.ascii(['L.LB.B', 'LGBBBS'], { L: GOLD[3], B: GOLD[2], S: GOLD[1], G: GOLD[4] }, x, y);
}
/** Krönchen liegend (Zacken nach rechts), x/y = linke obere Ecke, 2 breit × 6 hoch. */
function kroneLiegt(p, x, y) {
  p.ascii(['LL', 'G.', 'BB', 'BB', 'B.', 'SS'], { L: GOLD[3], B: GOLD[2], S: GOLD[1], G: GOLD[4] }, x, y);
}

/**
 * Ein Kegel als eigenes Sprite mit Umriss. art = 'bahn' | 'spiel', lage = 'steht' | 'kippt' | 'liegt'.
 * Rückgabe { s, pivot }: pivot = linke untere Ecke des Körpers (logisch (px, base)).
 */
function kegel(art, ramp, lage, koenig) {
  const weiss = art === 'bahn';
  const T = toene(ramp, weiss);
  let rows, fx = 0;
  if (lage === 'steht') rows = STEHT[art];
  else if (lage === 'kippt') ({ rows, fx } = gekippt(STEHT[art], 0.42));
  else rows = LIEGT[art];
  const bw = rows[0].length, bh = rows.length;
  const ox = 3, oy = 4;                           // Platz für Umriss und Krone
  const s = new Sprite(bw + 8, bh + 8);
  s.part((p) => p.ascii(rows, T, ox, oy), weiss ? PORZ : ramp);
  if (koenig) {
    s.part((p) => {
      if (lage === 'steht') krone(p, ox - 1, oy - 2);
      else if (lage === 'kippt') {                // Krone sitzt schräg auf dem Kopf
        const top = rows.findIndex((r) => /[^.]/.test(r));
        const kx = rows[top].search(/[^.]/);
        krone(p, ox + kx - 1, oy + top - 2);
      } else kroneLiegt(p, ox + bw, oy - 1);
    }, GOLD);
  }
  const b = s.bounds();
  return { s: s.crop(b.x0, b.y0, b.w, b.h), pivot: { x: ox + fx - b.x0, y: oy + bh - b.y0 } };
}

// ---------------------------------------------------------------- Kugeln
const RUND = {
  8: ['..####..', '.######.', '########', '########', '########', '########', '.######.', '..####..'],
  6: ['.####.', '######', '######', '######', '######', '.####.'],
};
// Drehstufen (Uhrzeigersinn = rollt nach rechts), Körper-Koordinaten
const LOECHER = [[[3, 1], [5, 1], [4, 3]], [[6, 3], [6, 5], [4, 4]], [[4, 6], [2, 6], [3, 4]], [[1, 4], [1, 2], [3, 3]]];
const LOCH = [[3, 1], [4, 4]];
const PUNKT = [[2, 0], [4, 2], [2, 4], [0, 2]];

/** Kugel d×d (HD) mit Umriss; Löcher/Punkt drehen sich je Frame f im Uhrzeigersinn. Pivot (1, 1) = (bx, by). */
function kugel(ramp, d, f, art) {
  const s = new Sprite(d + 2, d + 2);
  s.part((p) => {
    p.ascii(RUND[d], { '#': ramp[2] }, 1, 1);
    p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });
    if (d > 6) p.rect(6, 7, 2, 1, ramp[1]).set(7, 6, ramp[1]);   // Schatten unten rechts etwas breiter
    p.set(3, 2, ramp[4]).set(2, 3, ramp[4]);       // Glanz oben links (fest)
    if (d > 6) p.set(3, 3, ramp[3]);
    if (art === 'loecher') for (const [x, y] of LOECHER[f]) p.set(1 + x, 1 + y, ramp[0]);
    else if (art === 'loch') p.set(1 + LOCH[f][0], 1 + LOCH[f][1], ramp[0]);
    else if (art === 'punkt') {
      const [x, y] = PUNKT[f];
      p.rect(1 + x, 1 + y, 2, 2, YEL[2]).set(1 + x, 1 + y, YEL[3]);
    }
  }, ramp);
  return { s, pivot: { x: 1, y: 1 } };
}

// ---------------------------------------------------------------- Kegelbahn: Grund, Haube, Schnur
function bahnLeer() {
  const s = hd(44, 24);   // 88×48

  // Kegelfang hinten rechts: gepolsterter Vorhang (lila), logisch box(40, 6, 4, 14)
  s.part((p) => {
    p.rrect(81, 13, 6, 26, LIL[1], 1);
    p.rect(81, 14, 1, 24, LIL[2]).rect(83, 14, 1, 24, LIL[2]).rect(85, 14, 1, 24, LIL[2]);
    p.rect(82, 13, 4, 1, LIL[3]).set(82, 14, LIL[3]);
    p.rect(84, 15, 1, 22, LIL[0]).rect(86, 15, 1, 23, LIL[0]);
  }, LIL);

  // Bahn: Lauffläche (helles Ahornholz) und Vorderseite mit Rücklaufrinne, logisch box(5, 14, 39, 10)
  s.part((p) => {
    p.rect(11, 29, 76, 11, BIRCH[3]);
    p.rect(11, 29, 76, 1, BIRCH[4]);                       // Lichtkante oben
    p.rect(11, 30, 76, 1, BIRCH[4]);
    p.rect(11, 34, 76, 1, BIRCH[2]);                       // Brettfuge (BAHN_D)
    p.rect(11, 39, 76, 1, BIRCH[2]);                       // Vorderkante
    for (const [fx, fy] of [[30, 31], [52, 32], [41, 36], [66, 37], [22, 36], [74, 31]]) p.rect(fx, fy, 1, 2, BIRCH[2]); // Brettstöße
    p.rect(18, 30, 1, 9, BIRCH[1]);                        // Wurflinie
    for (const ax of [28, 34, 40]) p.set(ax, 35, BIRCH[1]).set(ax + 1, 36, BIRCH[1]).set(ax, 37, BIRCH[1]); // Pfeile
    // Vorderseite (C.wood) mit Rinne (woodDark) für den Rücklauf
    p.rect(11, 40, 76, 7, WOOD[2]);
    p.rect(11, 40, 76, 1, WOOD[1]);                        // Schatten unter der Lippe
    p.rect(11, 41, 76, 1, WOOD[3]);
    p.rect(15, 42, 66, 1, WOOD[0]);                        // Rinne (woodDark)
    p.rect(15, 43, 66, 2, WOOD[1]);
    p.rect(15, 45, 66, 1, WOOD[3]);
    p.set(14, 43, WOOD[1]).set(14, 44, WOOD[1]).set(81, 43, WOOD[1]).set(81, 44, WOOD[1]);
    p.rect(11, 46, 76, 1, WOOD[1]);
  }, WOOD);

  // Pfosten des Aufstellers (dünn, ohne Umriss), logisch R(22, 7, 1, 10)
  s.rect(44, 14, 1, 20, WOOD[2]).rect(45, 14, 1, 20, WOOD[1]);
  s.rect(43, 32, 4, 2, WOOD[1]).rect(43, 32, 3, 1, WOOD[2]);

  // Kugelkasten links, logisch box(0, 13, 7, 11)
  s.part((p) => {
    p.rect(1, 27, 12, 20, WOOD[2]);
    p.rect(1, 27, 12, 1, WOOD[4]).rect(1, 28, 12, 1, WOOD[3]);   // Deckel im Licht
    p.rect(3, 27, 8, 2, WAL[1]).rect(4, 27, 6, 1, WAL[0]);          // Mulde für die Kugel
    p.rect(1, 29, 1, 17, WOOD[3]).rect(12, 29, 1, 17, WOOD[1]);
    p.rect(3, 31, 8, 10, WOOD[1]).rect(4, 32, 6, 8, WOOD[2]).rect(4, 32, 6, 1, WOOD[3]).rect(4, 33, 1, 7, WOOD[3]); // Füllung
    p.rect(1, 43, 12, 1, WOOD[1]).rect(1, 44, 12, 3, WOOD[2]).rect(1, 46, 12, 1, WOOD[1]);                          // Sockel
  }, WOOD);
  return s;
}

/** Stern 5×5 */
const STERN = ['..#..', '.###.', '#####', '.###.', '.#.#.'];

/** Aufsteller-Haube 22×7 logisch = 44×14, an = Zahl der leuchtenden Sternlampen (0–5). */
function haube(an) {
  const s = new Sprite(44, 14);
  s.part((p) => {
    p.rrect(1, 1, 42, 12, GREEN[2], 1);
    p.rect(2, 1, 40, 1, GREEN[4]).rect(1, 2, 42, 1, GREEN[3]);    // Deckel im Licht
    p.rect(1, 3, 1, 8, GREEN[3]);
    p.rect(42, 3, 1, 8, GREEN[1]);
    p.rect(1, 11, 42, 1, GREEN[1]).rect(2, 12, 40, 1, GREEN[1]);  // Unterkante (HAUBE_D)
    p.rect(3, 10, 38, 1, GREEN[3]);                               // Zierleiste
  }, GREEN);
  for (let k = 0; k < 5; k++) {
    const x = 6 + 6 * k, y = 4;
    if (k < an) {
      s.part((p) => {
        p.ascii(STERN, { '#': YEL[2] }, x, y);
        p.set(x + 2, y + 2, YEL[4]).set(x + 1, y + 2, YEL[3]).set(x + 2, y + 1, YEL[3]);
        p.set(x + 1, y + 4, YEL[1]).set(x + 3, y + 4, YEL[1]).set(x + 3, y + 3, YEL[1]);
      }, YEL);
    } else {
      s.ascii(STERN, { '#': GREEN[1] }, x, y);
      s.set(x + 2, y + 1, GREEN[0]).set(x + 2, y + 2, GREEN[0]).set(x + 1, y + 2, GREEN[0]);
    }
  }
  return s;
}

/**
 * Nachtleuchten der Sternlampen (type.glow, Glanz-Durchgang nach der Abdunklung). Gleiches Raster wie haube(), im
 * Aufsteller-Rahmen 45×14 mit Pivot (1, 0) = logisch (x+22, y+dy): Die leuchtenden Sterne liegen genau auf den Sternen
 * des Aufstellers, samt Umriss, damit nichts Abgedunkeltes hervorschaut (vorher Code-Quadrate daneben = doppelt).
 * licht: helle Sterne (Lampenlicht, weißer Kern, gelber Rand). schein: dieselben Sterne weich geweitet, eine Farbe;
 * der Code legt ihn mit alpha darunter (plan/04: Halbtransparenz nur im Code).
 */
const LAMP = RAMPS.lamp;
function lichtSterne(an) {
  const s = new Sprite(45, 14);
  for (let k = 0; k < an; k++) {
    const x = 7 + 6 * k, y = 4;
    s.part((p) => {
      p.ascii(STERN, { '#': LAMP[3] }, x, y);
      p.set(x + 2, y + 1, LAMP[4]).set(x + 1, y + 2, LAMP[4]).set(x + 2, y + 2, LAMP[4]).set(x + 3, y + 2, LAMP[4]);
      p.set(x + 1, y + 4, LAMP[2]).set(x + 3, y + 4, LAMP[2]).set(x + 3, y + 3, LAMP[2]);
    }, YEL[2]);
  }
  return s;
}
function scheinSterne(an) {
  const s = lichtSterne(an).glow(LAMP[2], { radius: 3.5, dither: true });
  for (let i = 0; i < s.px.length; i++) if (s.px[i] !== null) s.px[i] = LAMP[2];
  return s;
}

/** Zugschnur mit gelbem Griff; zug = 1: um 1 logischen px gezogen. Pivot (1, 0) = logisch (x+22, y+dy+7). */
function schnur(zug) {
  const s = new Sprite(8, 13);
  const len = 6 + 2 * zug;
  s.rect(3, 0, 1, len, STEEL[2]).rect(4, 0, 1, len, STEEL[1]);
  s.part((p) => {
    p.rrect(1, len, 6, 4, YEL[2], 1);
    p.rect(2, len, 3, 1, YEL[3]).set(2, len + 1, YEL[4]);
    p.rect(2, len + 3, 4, 1, YEL[1]).set(6, len + 2, YEL[1]).set(6, len + 1, YEL[1]);
  }, YEL);
  return { s, pivot: { x: 1, y: 0 } };
}

// ---------------------------------------------------------------- Kegelspiel: Filzmatte
function spielLeer() {
  const s = hd(30, 13);   // 60×26, logisch box(0, 4, 30, 9)
  s.part((p) => {
    p.rrect(1, 9, 58, 16, BLUE[3], 2);
    p.rect(2, 9, 56, 1, BLUE[4]);                         // Lichtkante (FILZ_L)
    p.rect(1, 10, 1, 9, BLUE[4]);
    // Ziernaht auf der Matte (gestrichelt)
    for (let x = 5; x < 55; x += 4) p.rect(x, 11, 2, 1, BLUE[4]);
    for (let x = 5; x < 55; x += 4) p.rect(x, 18, 2, 1, BLUE[2]);
    // Vorderkante (FILZ_D)
    p.rect(1, 20, 58, 1, BLUE[1]);
    p.rect(2, 21, 56, 3, BLUE[2]).rect(1, 21, 1, 2, BLUE[2]).rect(58, 21, 1, 2, BLUE[2]);
    p.rect(2, 21, 56, 1, BLUE[3]);
    p.rect(3, 24, 54, 1, BLUE[1]);
  }, BLUE);
  return s;
}

// ---------------------------------------------------------------- Frames bauen
const F = {};   // name -> { s, pivot }
const put = (name, part) => { F[name] = part; return part; };

for (const lage of ['steht', 'kippt', 'liegt']) {
  put(`kegeln:kegelbahn.kegel.${lage}`, kegel('bahn', PORZ, lage, false));
  put(`kegeln:kegelbahn.koenig.${lage}`, kegel('bahn', PORZ, lage, true));
}
for (let f = 0; f < 4; f++) put(`kegeln:kegelbahn.kugel.${f}`, kugel(BLUE, 8, f, 'loecher'));
for (let f = 0; f < 2; f++) put(`kegeln:kegelbahn.ruecklauf.${f}`, kugel(BLUE, 6, f, 'loch'));
/**
 * Aufsteller = Haube (an Sternlampen) und Zugschnur (zug 0/1) in einem Bild, damit die Bahn im Spiel höchstens
 * 12 Bilder zeichnet (plan/04 §9.2). Pivot (1, 0) = logisch (x+22, y+dy); die Schnur hängt wie in drawBahn an
 * (x+22, y+dy+7), ihr Pivot (1, 0) fällt also auf Sprite-Pixel (1, 14).
 */
function aufsteller(an, zug) {
  const s = new Sprite(45, 27);
  s.blit(haube(an), 1, 0);
  const sn = schnur(zug);
  s.blit(sn.s, 1 - sn.pivot.x, 14 - sn.pivot.y);
  return { s, pivot: { x: 1, y: 0 } };
}
for (let n = 0; n <= 5; n++) {
  put(`kegeln:kegelbahn.aufsteller.${n}`, aufsteller(n, 0));
  put(`kegeln:kegelbahn.aufsteller.${n}.zug`, aufsteller(n, 1));
}
for (let n = 1; n <= 5; n++) {
  put(`kegeln:kegelbahn.licht.${n}`, { s: lichtSterne(n), pivot: { x: 1, y: 0 } });
  put(`kegeln:kegelbahn.schein.${n}`, { s: scheinSterne(n), pivot: { x: 1, y: 0 } });
}
for (let i = 0; i < 9; i++) {
  for (const lage of ['steht', 'kippt', 'liegt']) put(`kegeln:kegelspiel.kegel.${i}.${lage}`, kegel('spiel', BUNT[i], lage, i === KOENIG));
}
for (let f = 0; f < 4; f++) put(`kegeln:kegelspiel.kugel.${f}`, kugel(RED, 6, f, 'punkt'));

/** Teil an logischem Punkt (lx, ly) auf ein Bild kleben (wie A.spr im overlay). */
function setze(bild, name, lx, ly) {
  const { s, pivot } = F[name];
  bild.blit(s, Math.round(lx * 2) - pivot.x, Math.round(ly * 2) - pivot.y);
}

/**
 * Kegelbahn wie drawBahn zusammensetzen. steh/kippt = Bitmasken, kugel = {x, y, f, klein} logisch (relativ) oder
 * null, dy = Haube unten (0–4), zug = 0/1, an = Sternlampen.
 */
function bahnBild({ steh = ALLE, kippt = 0, kugel: k = { x: LAY.bahn.ball0, y: LAY.bahn.ruheY, f: 0 }, dy = 0, zug = 0, an = 0 } = {}) {
  const s = bahnLeer();
  const L = LAY.bahn;
  for (const i of REIHE) {
    const b = 1 << i, p = KEGEL[i];
    const lage = steh & b ? 'steht' : kippt & b ? 'kippt' : 'liegt';
    setze(s, `kegeln:kegelbahn.${i === KOENIG ? 'koenig' : 'kegel'}.${lage}`, L.deck + p.x, L.yb + p.dy);
  }
  if (k) setze(s, k.klein ? `kegeln:kegelbahn.ruecklauf.${k.f % 2}` : `kegeln:kegelbahn.kugel.${k.f % 4}`, k.x, k.y);
  setze(s, `kegeln:kegelbahn.aufsteller.${an}${zug ? '.zug' : ''}`, 22, dy);
  return s;
}

function spielBild({ steh = ALLE, kippt = 0, kugel: k = { x: LAY.spiel.ball0, y: LAY.spiel.ruheY, f: 0 } } = {}) {
  const s = spielLeer();
  const L = LAY.spiel;
  for (const i of REIHE) {
    const b = 1 << i, p = KEGEL[i];
    const lage = steh & b ? 'steht' : kippt & b ? 'kippt' : 'liegt';
    setze(s, `kegeln:kegelspiel.kegel.${i}.${lage}`, L.deck + p.x, L.yb + p.dy);
  }
  if (k) setze(s, `kegeln:kegelspiel.kugel.${k.f % 4}`, k.x, k.y);
  return s;
}

// ---------------------------------------------------------------- Partikel und Symbol
/** Konfetti-Streifen: a = 0 waagerecht 2×1 logisch (4×2), a = 1 senkrecht 1×2 (2×4). Ohne Umriss. */
function konfetti(ramp, a) {
  if (a === 0) return new Sprite(4, 2).ascii(['LLBB', 'BBSS'], { L: ramp[3], B: ramp[2], S: ramp[1] });
  return new Sprite(2, 4).ascii(['LB', 'LB', 'BS', 'BS'], { L: ramp[3], B: ramp[2], S: ramp[1] });
}

/** Symbol Kegel 14×14: roter Kegel mit weißem Ring (wie die 7×7-Karte). */
function icon() {
  const s = new Sprite(14, 14);
  s.part((p) => p.ascii([
    '.....LB.....',
    '....LGBS....',
    '....LBBS....',
    '.....BS.....',
    '.....WW.....',
    '.....BS.....',
    '....LBBS....',
    '...LBBBBS...',
    '...LBBBBS...',
    '...LBBBSS...',
    '....BBSS....',
  ], { L: RED[3], B: RED[2], S: RED[1], G: RED[4], W: PORZ[3] }, 1, 1), RED);
  return s;
}

// ---------------------------------------------------------------- Blatt schreiben
const sheet = new Blatt('kegeln');
sheet.add('kegeln:kegelbahn', bahnBild(), { logical: [44, 24] });
sheet.add('kegeln:kegelbahn.leer', bahnLeer(), { logical: [44, 24] });
sheet.add('kegeln:kegelspiel', spielBild(), { logical: [30, 13] });
sheet.add('kegeln:kegelspiel.leer', spielLeer(), { logical: [30, 13] });
const TAG = /^(kegeln:kegel(?:bahn|spiel)\.(?:kugel|ruecklauf))\.\d$/;
for (const [name, { s, pivot }] of Object.entries(F)) {
  const m = TAG.exec(name);
  sheet.add(name, s, { pivot, tag: m ? m[1] : null, duration: m ? 90 : 100 });
}
for (let k = 0; k < KONF.length; k++) {
  for (let a = 0; a < 2; a++) {
    // ohne frameTag: die beiden Lagen sind verschieden groß (Vertrag 14); der Einbau wählt den Frame nach p.t
    sheet.add(`p.kegeln:konfetti.${k}.${a}`, konfetti(KONF[k], a), { duration: 125, pivot: { x: 0, y: 0 } });
  }
}
sheet.add('icon.kegeln:kegel', icon());
sheet.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  sheet.preview(join(dir, 'kegeln.png'), { scale: 4, cols: 6 });
  // Szenen wie im Spiel (Teile an Code-Koordinaten): Zustände, Wurf, Aufstellen, Kranz
  const KRANZ = 1 << KOENIG;
  const szenen = [
    bahnBild(),
    bahnBild({ steh: 0b101100100, kippt: 0b000010010, kugel: { x: 1, y: 10, f: 0 }, an: 2 }),
    bahnBild({ steh: KRANZ, kugel: { x: 30, y: 20, f: 1, klein: true }, an: 3 }),
    bahnBild({ steh: 0, kugel: { x: 12, y: 13, f: 1 }, dy: 4, zug: 1, an: 5 }),
    bahnBild({ steh: ALLE, kugel: { x: 16, y: 13, f: 2 }, an: 1 }),
    spielBild(),
    spielBild({ steh: 0b100010001, kippt: 0b000100010, kugel: { x: 8, y: 5, f: 1 } }),
    spielBild({ steh: 0, kugel: { x: 11, y: 5, f: 2 } }),
    spielBild({ steh: KRANZ, kugel: null }),
  ];
  console.log('Szenen: ' + contactSheet(join(dir, 'kegeln-szenen.png'), szenen, { scale: 4, cols: 3, night: true }));
}
