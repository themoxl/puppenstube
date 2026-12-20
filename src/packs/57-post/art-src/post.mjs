// HD-Grafik für das Pack „post“ (src/packs/57-post.js): ein Blatt post.png + post.json.
// Start: node src/packs/57-post/art-src/post.mjs [--vorschau]
// Erste Fassung = HD-Nachbau der heutigen draw-Funktionen (gleiche Silhouette, Farben in Rampenmitte),
// mit Material-Rampen, farbigen Umrissen, Licht oben links, Augenglanz. Keine Buchstaben, keine Ziffern.
//
// Bestand (Frame-Name -> Herkunft im Code). Lage = logische Stelle der linken oberen Frame-Ecke; ohne Angabe
// gilt der Standard-Anker unten links = (x, y+h) des Typs. Zeitwerte aus S.time stehen als frameTag.
//
// Typ post:botin 22×32 (drawBotin; Fahrrad + Postbotin, rechts schauend, für dir<0 spiegeln).
//   Frames 46×68 (23×34 logisch): linke Kante = base (x + s.p - o.x), Unterkante = Fußlinie y+h, Pivot (0,68).
//   Spiegelachse = Bildmitte (base + 11,5 wie RR() im Code), also einfach das ganze Bild spiegeln.
//   post:botin                     steht, Post im Korb (Katalog, !s.live)
//   post:botin.winkt.0-1           steht, Post im Korb, winkt (S.time < s.wink), Tag 250 ms
//   post:botin.halt                steht am Briefkasten (s.ph === 1), Korb leer
//   post:botin.halt.winkt.0-1      dto. winkend (s.ph === 1 && s.pt > 0.6, oder Antippen)
//   post:botin.hin.0-3             fährt hin (live, ph 0), Post im Korb; Wippen bob + Pedal/Speiche sp, Tag 125 ms
//   post:botin.hin.winkt.0-3       dto. winkend
//   post:botin.weg.0-3             fährt weg (live, ph 2), Korb leer
//   post:botin.weg.winkt.0-3       dto. winkend
//   (s.weg -> nichts zeichnen)
// Typ post:karte 12×10 (drawKarte). Ebenen statt 13 Motive × 8 Farben:
//   post:karte                     Karte ohne Motiv und ohne Marke (Rahmen, Papier, Füßchen), 24×20
//   post:karte.offen               s.open > 0: hochgeklappte große Karte + Stiel + kleine Karte, 48×58,
//                                  Lage (x-6, y-19), Pivot (12,58)
//   post:motiv.<id>                Motiv klein 20×12, Lage (x+1, y+2); große Karte: post:motiv.<id>.gross 40×24,
//                                  Lage (x-4, y-17). id = oma strand berge zoo wald ballon regenbogen schneemann
//                                  leuchtturm blumen danke eigen oma_danke (MOTIVE-Reihenfolge, m = Index).
//                                  'eigen' hat die Kinderfarbe f: post:motiv.eigen.f0-7 (+ .gross); post:motiv.eigen = f0
//   post:marke.<n>                 Briefmarke (Papier + Farbe MARKE[f % 4]) 8×8, Lage (x+8, y)
//   post:marke.<n>.gross           große Marke mit Poststempel-Wellen 20×12, Lage (x+8, y-18)
// Typ post:paeckchen 14×11 (drawPaket): post:paeckchen (= Farbe 0), post:paeckchen.v0-5 (s.farbe = BAND rot blau
//   rosa türkis lila grün), post:paeckchen.offen (s.auf, Klappen ragen 2 px seitlich und 1 px hoch: 36×24,
//   Lage (x-2, y-1), Pivot (4,24)). Zappeln = Versatz im Code. s.auf && S.time >= s.bis -> nichts.
// Typ post:kartenstaender 14×24 (drawStaender): post:kartenstaender (= k 0), post:kartenstaender.v0-7 (s.k, die
//   Kärtchen rücken je Stufe weiter), post:kartenstaender.dreht.0-7 (S.time < s.bis: k = floor(t·6), Funkeln
//   wechselt die Seite), Tag 167 ms.
// Typ post:kreisel 10×10 (drawKreisel): post:kreisel (= v0), post:kreisel.v0-3 (s.f: rot/gelb, blau/weiß, lila/rosa,
//   türkis/gelb), post:kreisel.v<f>.dreht.0-7 (Lichtstreifen wandert, 100 ms). Wackeln = Versatz im Code.
// Typ post:schneekugel 10×12 (drawKugel): post:schneekugel (= v0), .v0 Häuschen, .v1 Tanne (s.motiv % 2),
//   .v0.nacht/.v1.nacht (night: dunkles Glas), Schneien (S.time < s.bis): .v<m>.schneit.0-3 und
//   .v<m>.schneit.nacht.0-3, Tag 250 ms.
// Render-Schicht RD_KASTEN (drawKasten, am Briefkasten eines anderen Packs und an Kühlschränken):
//   post:kasten.fahne              rotes Fähnchen, 10×16, Lage (x + r.w, y - 5)
//   post:kasten.karte.<id>         Karte im Schlitz mit Mini-Motiv, 12×8, Lage (x+1, y-3+wv)
//   post:kasten.paket              Päckchen im Schlitz, 12×8, Lage (x+1, y-3+wv)
//   post:pin.<id>                  Karte am Kühlschrank 10×8, Lage (px, py)
//   post:pin.magnet.<n>            Magnet MARKE[n] 4×4, Mitte auf (px+2,5, py+0,5), Pivot (2,2)
// Album (album.registriere draw(x, y, grau), 12×8): post:album.<id> 24×16 (eigen mit f0), post:album.grau.
// Album-Seite „Postkarten“ (plan/07 §2, Kacheln im Code): post:sammelkarte 60×40 (Motiv .gross bei (2,4), Marke bei
//   (24,2) logisch), post:sammelkarte.hinten (Stapel), post:sammelkarte.leer (grau), post:sammelkarte.perle.<farbe>.
// Hand-Ding item.post:karte (items[I_KARTE].draw): 12×10, Pivot = Handpunkt (2,10).
// Posen-Overlays: pose.post:anschauen.over, pose.post:anpinnen.over (Karte in der Hand, wenn c.item keine
//   Karte ist; 12×10, Pivot (2,10)); pose.post:malen.over (Kärtchen + Stift, 12×16, Pivot (4,6)).
//   Posen einwerfen, auspacken, kreiseln, schuetteln haben kein Bild (nur Arme/Gesicht aus dem Kern).
// Partikel: p.post:schnipsel.0-4 (Farbe = SCHNIPSEL[seed·5], 4×2, Pivot (0,0)), p.post:kaertchen (10×8, Pivot (4,2)).
// Symbole: icon.post:karte, icon.post:paket (14×14).
// Keine Orte, keine Tierarten, keine looks/faces/charLayers.
import { Sprite, RAMPS, hd } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// ---------------------------------------------------------------- Farben (nur PAL/RAMPS)
const PAPER = RAMPS.cream;                                               // Karte, Papier
const KARTON = ['#5e3a3c', '#a8703f', '#dfa772', '#f2c88e', '#f7e6c6']; // wood0, wood1, wood3, wood4, birch4
const STEEL = RAMPS.steel, WOOD = RAMPS.wood, WALNUT = RAMPS.walnut;
const BAND = ['red', 'blue', 'pink', 'teal', 'lilac', 'green'];         // BAND (Päckchen)
const MARKE = ['red', 'blue', 'green', 'lilac'];                        // MARKE (Briefmarke, Magnet)
const KINDER = ['red', 'blue', 'yellow', 'green', 'lilac', 'orange', 'pink', 'teal'];
const SCHNIPSEL = ['red', 'yellow', 'blue', 'pink', 'cream'];
const KREISEL = [['red', 'yellow'], ['blue', 'cream'], ['lilac', 'pink'], ['teal', 'yellow']];
const HOSE = ['#232a5a', '#323a74', '#2f3f78', '#3f73b0', '#5b9bd5'];   // night1 night2 blue0 blue1 blue2
const R = (n) => RAMPS[n];

// ---------------------------------------------------------------- kleine Helfer
/** Stift im Motiv-Raster (10×6 Einheiten), Maßstab k (kx, ky), Ursprung (ox, oy). */
function pen(s, k, ox = 0, oy = 0, ky = k) {
  const X = (u) => ox + Math.round(u * k), Y = (u) => oy + Math.round(u * ky);
  return {
    k, s, X, Y,
    r(x, y, w, h, c) { const x0 = X(x), y0 = Y(y); s.rect(x0, y0, Math.max(1, X(x + w) - x0), Math.max(1, Y(y + h) - y0), c); return this; },
    o(x, y, w, h, c) {
      const x0 = X(x), y0 = Y(y), x1 = Math.max(x0 + 1, X(x + w)), y1 = Math.max(y0 + 1, Y(y + h));
      s.ellipse((x0 + x1 - 1) / 2, (y0 + y1 - 1) / 2, (x1 - x0 - 1) / 2, (y1 - y0 - 1) / 2, c); return this;
    },
    poly(pts, c) { s.poly(pts.map(([x, y]) => [ox + x * k, oy + y * ky]), c); return this; },
    p(x, y, c) { s.set(X(x), Y(y), c); return this; },
  };
}

/** Herz in die Box (x, y, w, h) in HD-px. */
function heart(s, x, y, w, h, c, gloss = null) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = ((i + 0.5) / w - 0.5) * 2.35, Y = (0.5 - (j + 0.5) / h) * 2.3 + 0.12;
    const a = X * X + Y * Y - 1;
    if (a * a * a - X * X * Y * Y * Y <= 0) s.set(x + i, y + j, c);
  }
  if (gloss && w >= 4) s.set(x + Math.floor(w * 0.25), y + Math.max(1, Math.floor(h * 0.25)), gloss);
}

// ---------------------------------------------------------------- Kartenmotive (10×6 Einheiten)
const MOTIVE = {
  oma: { bg: 'pink4', draw(P) {
    const big = P.k >= 4;
    P.o(1.6, 4.5, 6.8, 2.6, 'lilac2').r(1.6, 5.4, 6.8, 0.6, 'lilac2');                // Strickjacke
    if (big) P.r(4.6, 4.6, 0.8, 1.4, 'lilac3').p(3, 5, 'lilac3');
    P.o(1.9, 0.5, 6.2, 4.3, 'hairGrey3');                                              // Haar hinten
    P.o(3.9, -0.3, 2.2, 1.5, 'hairGrey2');                                             // Dutt
    P.o(2.8, 1.0, 4.4, 4.0, 'skin2');                                                  // Gesicht
    P.o(2.8, 0.6, 4.4, 1.3, 'hairGrey3');                                              // Pony
    if (big) {
      P.o(3.0, 1.4, 4.0, 3.6, 'skin2').o(2.8, 0.6, 4.4, 1.2, 'hairGrey3').p(3.6, 0.9, 'hairGrey4').p(3.85, 0.9, 'hairGrey4');
      for (const ex of [3.55, 5.45]) {                                                 // Brille + Augen
        const x0 = P.X(ex), y0 = P.Y(2.05);
        P.s.rect(x0 - 1, y0 - 1, 5, 1, 'walnut1').rect(x0 - 1, y0 + 3, 5, 1, 'walnut1')
          .rect(x0 - 1, y0, 1, 3, 'walnut1').rect(x0 + 3, y0, 1, 3, 'walnut1');
        P.s.eye(x0 + 1, y0, { w: 2, h: 2 });
      }
      P.s.rect(P.X(4.55) + 2, P.Y(2.05), P.X(5.45) - P.X(4.55) - 2, 1, 'walnut1');
      P.s.rect(P.X(3.3), P.Y(3.2), 3, 2, 'cheek').rect(P.X(6.0), P.Y(3.2), 3, 2, 'cheek');
      P.s.rect(P.X(4.5), P.Y(3.95), 4, 1, 'mouth').set(P.X(4.5) - 1, P.Y(3.95) - 1, 'mouth').set(P.X(4.5) + 4, P.Y(3.95) - 1, 'mouth');
    } else if (P.k >= 2) {
      P.s.rect(P.X(3.7), P.Y(2), 1, 2, 'eye').rect(P.X(5.6), P.Y(2), 1, 2, 'eye').set(P.X(4.65), P.Y(2), 'walnut1');
      P.r(3.0, 3.0, 0.5, 0.5, 'cheek').r(6.5, 3.0, 0.5, 0.5, 'cheek').r(4.5, 3.5, 1, 0.5, 'mouth');
    } else { P.p(3.5, 2, 'eye').p(5.5, 2, 'eye').p(4.5, 3.5, 'mouth'); }
    heart(P.s, P.X(7.9), P.Y(0.7), P.X(9.9) - P.X(7.9), P.Y(2.6) - P.Y(0.7), 'red', 'pink3');
  } },
  strand: { bg: 'glass2', draw(P) {
    P.o(7, 0, 2, 2, 'yellow2'); if (P.k >= 4) P.o(7.25, 0.25, 1, 1, 'yellow3').p(7.4, 0.4, 'yellow4');
    if (P.k >= 4) P.o(0.6, 0.6, 2.2, 0.9, 'cream3').o(1.6, 0.3, 1.4, 1, 'cream3');
    P.r(0, 2.8, 10, 1.4, 'blue2');
    P.r(0, 2.8, 10, 0.25, 'blue3');
    if (P.k >= 2) { P.r(2.6, 3.3, 1.6, 0.25, 'blue4').r(6.4, 3.6, 1.4, 0.25, 'blue3'); }
    P.o(-1, 3.9, 12, 3, 'sand2').r(0, 4.6, 10, 1.4, 'sand2');
    if (P.k >= 4) { P.r(0, 5.6, 10, 0.4, 'sand1').p(1, 4.7, 'sand3').p(8.5, 4.9, 'sand3'); }
    P.r(1.8, 4.3, 2.2, 1, 'pink2');                                                     // Handtuch
    if (P.k >= 2) P.r(1.8, 4.3 + 0.5 * (P.k >= 4 ? 1 : 0), 2.2, 0.25, 'cream3').r(1.8, 4.3, 2.2, 0.25, 'pink3');
    // Seestern
    if (P.k >= 4) {
      const cx = P.X(6.5), cy = P.Y(5.2);
      P.s.rect(cx - 1, cy - 2, 2, 5, 'orange2').rect(cx - 3, cy - 1, 6, 2, 'orange2').set(cx - 2, cy + 2, 'orange2').set(cx + 1, cy + 2, 'orange2');
      P.s.set(cx - 1, cy - 1, 'orange3').set(cx, cy, 'orange1');
    } else P.r(6, 5, 1, 1, 'orange2');
  } },
  berge: { bg: 'sky3', draw(P) {
    P.poly([[4.2, 5.2], [6.8, 0.8], [10.4, 5.2]], 'lavender1');                         // hinterer Berg
    P.poly([[6.8, 0.8], [7.9, 2.6], [5.7, 2.6]], 'cream3');
    if (P.k >= 4) P.poly([[6.8, 0.8], [7.9, 2.6], [7.2, 2.6], [6.8, 1.6]], 'porcelain2');
    P.poly([[0.2, 5.2], [3.1, 1.0], [6.2, 5.2]], 'steel2');                             // vorderer Berg
    P.poly([[3.1, 1.0], [4.2, 2.6], [2.0, 2.6]], 'cream3');
    if (P.k >= 4) { P.poly([[3.1, 1.0], [4.2, 2.6], [3.5, 2.6], [3.1, 1.8]], 'porcelain2'); P.poly([[3.6, 2.6], [6.2, 5.2], [4.6, 5.2]], 'steel1'); }
    P.r(0, 5, 10, 1, 'green2'); if (P.k >= 2) P.r(0, 5, 10, 0.25, 'green3');
    if (P.k >= 4) { P.p(1.5, 5.6, 'green1').p(4, 5.5, 'green1').p(7.5, 5.6, 'green1').p(9, 5.4, 'green1'); }
  } },
  zoo: { bg: 'hairBlond4', draw(P) {
    const big = P.k >= 4;
    P.r(0, 5, 10, 1, 'green2'); if (P.k >= 2) P.r(0, 5, 10, 0.25, 'green3');
    if (big) P.o(7.8, 3.6, 2.4, 1.8, 'green3').o(-0.3, 3.8, 2.2, 1.6, 'green3');
    // Beine
    for (const lx of [3.2, 4.1, 5.6, 6.4]) P.r(lx, 4.4, 0.5, 1, 'gold1');
    P.o(3, 2.9, 4.1, 1.9, 'gold2');                                                     // Bauch
    P.r(6.1, 0.8, 0.9, 2.8, 'gold2');                                                   // Hals
    P.o(5.9, -0.1, 2.1, 1.2, 'gold2');                                                  // Kopf
    if (big) {
      P.r(6.1, 0.8, 0.25, 2.6, 'gold3').o(3.2, 3.0, 2, 0.7, 'gold3');
      P.o(3.6, 3.3, 0.9, 0.7, 'gold1').o(5.1, 3.1, 0.8, 0.6, 'gold1').o(4.4, 3.9, 0.7, 0.5, 'gold1').o(6.2, 1.6, 0.5, 0.6, 'gold1');
      P.r(6.1, -0.5, 0.25, 0.5, 'walnut2').r(6.6, -0.5, 0.25, 0.5, 'walnut2');
      P.s.eye(P.X(6.9), P.Y(0.15), { w: 1, h: 2 });
      P.p(7.85, 0.6, 'gold1');
    } else if (P.k >= 2) { P.p(7, 0.3, 'eye').r(4, 3.2, 0.5, 0.5, 'gold1').r(5.5, 3.5, 0.5, 0.5, 'gold1'); }
    else P.p(4, 3, 'gold1');
  } },
  wald: { bg: 'green4', draw(P) {
    const big = P.k >= 4;
    P.r(0, 5, 10, 1, 'grass1'); if (P.k >= 2) P.r(0, 5, 10, 0.25, 'grass2');
    P.r(2.1, 3.6, 0.8, 1.6, 'walnut2'); P.r(6.1, 3.6, 0.8, 1.6, 'walnut2');            // Stämme
    P.o(0.9, 0.9, 3.2, 3.2, 'green2');                                                  // Laubbaum
    if (big) P.o(1.3, 1.2, 1.6, 1.4, 'green3').p(1.6, 1.5, 'green4').o(2.6, 2.8, 1.3, 1.1, 'green1');
    P.poly([[6.5, -0.1], [8.3, 2.3], [4.7, 2.3]], 'leaf2');                             // Tanne
    P.poly([[6.5, 1.0], [8.6, 4.0], [4.4, 4.0]], 'leaf2');
    if (big) P.poly([[6.5, -0.1], [6.5, 4.0], [5.2, 4.0], [6.0, 2.3], [5.4, 2.3]], 'leaf3');
    // Pilz
    P.r(8.3, 4.0, 0.7, 1.1, 'cream3');
    P.o(7.7, 3.2, 1.9, 1.1, 'red2');
    if (big) P.p(8.2, 3.45, 'cream3').p(8.95, 3.6, 'cream3').r(7.8, 3.95, 1.7, 0.25, 'red1');
  } },
  ballon: { bg: 'glass2', draw(P) {
    const big = P.k >= 4;
    P.o(-0.2, 0.9, 2.4, 1, 'cream3'); P.o(6.9, 4.0, 3.3, 1.1, 'cream3').o(7.6, 3.6, 1.6, 1, 'cream3');   // Wolken
    P.o(2.9, -0.2, 4.2, 3.6, 'red2');                                                    // Ballon
    P.poly([[3.6, 2.6], [6.4, 2.6], [5.4, 3.4], [4.6, 3.4]], 'red2');
    for (const sx of [4.2, 5.8]) { const x0 = P.X(sx); P.s.replace('red2', 'yellow2', [x0, 0, Math.max(1, P.X(sx + 0.8) - x0), P.Y(3.4)]); }
    // Streifen nur innerhalb des Ballons: Ränder neu
    if (big) { P.o(3.3, 0.2, 1.0, 1.0, 'red3'); P.p(3.6, 0.45, 'red4'); }
    P.r(4.6, 3.3, 0.25, 0.9, 'inkSoft').r(5.2, 3.3, 0.25, 0.9, 'inkSoft');              // Seile
    P.r(4.3, 4.1, 1.4, 0.9, 'wood2'); if (P.k >= 2) P.r(4.3, 4.1, 1.4, 0.25, 'wood3');   // Korb
    if (big) P.r(4.3, 4.85, 1.4, 0.25, 'wood1');
  } },
  regenbogen: { bg: 'glass2', draw(P) {
    const cx = 4.95, cy = 5.4;
    const band = [[4.3, 'red2'], [3.4, 'yellow2'], [2.5, 'blue2'], [1.6, null]];
    for (const [r, c] of band) P.o(cx - r, cy - r * 0.95, 2 * r, 2 * r * 0.95, c || 'glass2');
    P.o(-0.6, 4.4, 3.6, 2, 'cream3').o(7.0, 4.4, 3.6, 2, 'cream3');                     // Wolken
    if (P.k >= 2) P.o(0.6, 3.9, 1.8, 1.4, 'cream3').o(7.5, 3.9, 1.8, 1.4, 'cream3');
    P.r(0, 5.4, 10, 0.6, 'glass2'); P.r(-1, 5.4, 3.5, 0.6, 'cream3'); P.r(7.5, 5.4, 3.5, 0.6, 'cream3');
    if (P.k >= 4) { P.r(0, 5.7, 2.5, 0.3, 'porcelain1').r(7.5, 5.7, 2.5, 0.3, 'porcelain1'); }
  } },
  schneemann: { bg: 'glass3', draw(P) {
    const big = P.k >= 4;
    P.o(-1, 4.6, 12, 3, 'cream3').r(0, 5.2, 10, 0.8, 'cream3');                          // Schnee
    if (big) P.r(0, 5.7, 10, 0.3, 'porcelain1');
    P.o(2.9, 2.8, 4.2, 2.6, 'cream3');                                                   // Bauch
    P.o(3.8, 0.9, 2.4, 2.2, 'cream3');                                                   // Kopf
    if (big) { P.o(5.2, 3.6, 1.8, 1.6, 'porcelain1').o(5.4, 1.6, 0.8, 1.2, 'porcelain1').o(5.0, 4.2, 1.8, 1.0, 'cream3'); }
    P.r(4.0, 0.0, 2.0, 1.0, 'inkSoft').r(3.6, 0.85, 2.8, 0.3, 'inkSoft');               // Hut
    P.r(3.8, 2.8, 2.4, 0.6, 'red2');                                                    // Schal
    if (P.k >= 2) P.r(5.4, 2.8, 0.6, 1.3, 'red2');
    P.r(6.0, 2.0, 0.9, 0.4, 'orange2');                                                  // Rübennase
    if (big) {
      P.s.eye(P.X(4.5), P.Y(1.4), { w: 2, h: 2 }); P.s.eye(P.X(5.5), P.Y(1.4), { w: 2, h: 2 });
      P.r(3.8, 2.8, 2.4, 0.25, 'red3').p(4.95, 3.7, 'inkSoft').p(4.95, 4.3, 'inkSoft');
    } else if (P.k >= 2) P.p(4.5, 1.5, 'eye').p(5.5, 1.5, 'eye');
    for (const [fx, fy] of [[1.2, 1.2], [8.4, 2.2], [1.8, 3.4], [8.8, 0.4]]) {           // Flocken
      if (big) P.s.sparkle(P.X(fx), P.Y(fy), 'cream4', 1, 'porcelain1'); else P.p(fx, fy, 'cream4');
    }
  } },
  leuchtturm: { bg: 'glass2', draw(P) {
    const big = P.k >= 4;
    P.o(6.6, 0.8, 2.6, 0.8, 'cream3').o(7.2, 0.5, 1.4, 0.8, 'cream3');                    // Wolke
    P.r(0, 4.9, 10, 1.1, 'blue2'); if (P.k >= 2) P.r(0, 4.9, 10, 0.25, 'blue3');          // Meer
    if (big) P.r(0.8, 5.5, 1.4, 0.25, 'blue3').r(7.6, 5.4, 1.4, 0.25, 'blue3');
    P.o(2.6, 4.5, 4.8, 1.8, 'stone2');                                                   // Fels
    if (big) P.o(3.0, 4.6, 2.0, 0.6, 'stone3');
    P.poly([[4.15, 1.1], [5.85, 1.1], [6.1, 5.0], [3.9, 5.0]], 'cream3');                 // Turm
    for (const sy of [1.9, 3.5]) P.poly([[4.05, sy], [5.95, sy], [6.02, sy + 0.8], [3.98, sy + 0.8]], 'red2');
    if (big) { P.r(4.15, 1.1, 0.25, 3.9, 'porcelain4'); P.r(5.65, 1.1, 0.25, 3.9, 'porcelain1'); }
    P.r(4.2, 0.35, 1.6, 0.75, 'lamp2');                                                  // Laterne
    P.poly([[3.9, 0.45], [6.1, 0.45], [5.0, -0.3]], 'red1');
    if (big) { P.r(3.9, 1.0, 2.2, 0.25, 'red1'); P.s.sparkle(P.X(5) - 1, P.Y(0.7), 'yellow4', 1, 'lamp1'); P.o(2.2, 0.2, 1.5, 0.8, 'lamp3'); }
  } },
  blumen: { bg: 'glass2', draw(P) {
    const big = P.k >= 4;
    P.o(-0.4, -0.4, 2.4, 2.4, 'yellow2'); if (big) P.p(0.5, 0.4, 'yellow4');             // Sonne
    P.r(0, 4, 10, 2, 'grass2'); if (P.k >= 2) P.r(0, 4, 10, 0.25, 'grass3');
    if (big) P.p(0.6, 5.2, 'grass1').p(2.8, 5.5, 'grass1').p(6.3, 5.3, 'grass1').p(9.1, 5.6, 'grass1');
    const blume = (x, top, c) => {
      P.r(x + 0.35, top + 0.8, 0.3, 4.4 - top - 0.8 + 0.4, 'leaf2');
      if (big) P.o(x + 0.6, top + 1.4, 0.8, 0.45, 'leaf3');
      P.o(x - 0.2, top, 1.4, 1.2, c);
      if (P.k >= 2) P.p(x + 0.45, top + 0.5, 'yellow3');
    };
    blume(1, 2.8, 'pink2'); blume(3, 1.9, 'yellow2'); blume(5, 2.9, 'red2'); blume(7, 1.8, 'lilac2'); blume(8.3, 2.9, 'pink2');
  } },
  danke: { bg: 'pink4', draw(P) {
    heart(P.s, P.X(0.9), P.Y(0.8), P.X(7.1) - P.X(0.9), P.Y(5.9) - P.Y(0.8), 'red2');
    if (P.k >= 4) { heart(P.s, P.X(1.7), P.Y(1.5), P.X(3.0) - P.X(1.7), P.Y(2.6) - P.Y(1.5), 'red3'); P.p(1.95, 1.75, 'pink3'); P.p(2.25, 1.7, 'pink3'); P.p(1.95, 2.0, 'pink3'); }
    else P.p(1.9, 2, 'pink3');
    heart(P.s, P.X(7.9), P.Y(0.1), P.X(9.6) - P.X(7.9), P.Y(1.5) - P.Y(0.1), 'pink2');
    heart(P.s, P.X(7.7), P.Y(3.7), P.X(9.0) - P.X(7.7), P.Y(4.9) - P.Y(3.7), 'pink2');
    if (P.k >= 4) P.s.sparkle(P.X(0.6), P.Y(4.8), 'pink3', 1);
  } },
  eigen: { bg: 'cream3', draw(P, f) {
    const big = P.k >= 4, c = KINDER[f % KINDER.length];
    P.o(-0.5, -0.5, 2.4, 2.4, 'yellow2');                                                // Sonne
    if (big) for (const [a, b] of [[2.2, 0.4], [2.0, 1.4], [1.3, 2.1], [0.3, 2.2]]) P.r(a, b, 0.3, 0.3, 'yellow2');
    P.r(0, 5, 10, 1, 'green2');                                                          // Wiese, krakelig
    if (big) P.r(0, 4.8, 1, 0.25, 'green2').r(3, 4.75, 1.5, 0.25, 'green2').r(7.5, 4.8, 1.2, 0.25, 'green2');
    P.r(3, 2, 4, 3, `${c}2`);                                                            // Haus in Kinderfarbe
    P.poly([[2.6, 2.1], [5, 0.7], [7.4, 2.1]], 'walnut2');                               // Dach
    P.r(5, 3, 1, 2, 'walnut2');                                                          // Tür
    if (big) P.r(3.5, 2.6, 0.9, 0.8, 'glass2').r(3.5, 2.6, 0.9, 0.25, `${c}1`);
    // Strichmännchen
    P.o(7.6, 0.6, 1.0, 1.0, 'inkSoft'); if (big) P.o(7.85, 0.85, 0.5, 0.5, 'cream3');
    P.r(8, 1.6, 0.25, 2.4, 'inkSoft').r(7, 2.5, 2.4, 0.25, 'inkSoft');
    P.poly([[8, 3.9], [8.25, 3.9], [7.6, 5], [7.35, 5]], 'inkSoft').poly([[8, 3.9], [8.25, 3.9], [8.9, 5], [8.65, 5]], 'inkSoft');
  } },
  oma_danke: { bg: 'pink4', draw(P) {
    MOTIVE.oma.draw(P);
    P.r(7.6, 0, 2.4, 3, 'pink4');
    for (const [hx, hy, c] of [[0.0, 0.6, 'red2'], [8.0, 0.6, 'red2'], [-0.1, 3.8, 'pink2'], [8.9, 3.8, 'pink2']]) {
      const w = c === 'red2' ? 2 : 1.2;
      heart(P.s, P.X(hx), P.Y(hy), P.X(hx + w) - P.X(hx), P.Y(hy + w * 0.9) - P.Y(hy), c, c === 'red2' ? 'pink3' : null);
    }
  } },
};
const MOTIV_IDS = ['oma', 'strand', 'berge', 'zoo', 'wald', 'ballon', 'regenbogen', 'schneemann', 'leuchtturm', 'blumen', 'danke', 'eigen', 'oma_danke'];
const STAENDER_MOTIVE = ['strand', 'berge', 'zoo', 'wald', 'ballon', 'regenbogen', 'leuchtturm', 'blumen'];

/** Motiv als eigenes Sprite (10·kx × 6·ky). */
function motiv(id, k, f = 0, ky = k) {
  const w = Math.round(10 * k), h = Math.round(6 * ky);
  const s = new Sprite(w, h);
  s.rect(0, 0, w, h, MOTIVE[id].bg);
  MOTIVE[id].draw(pen(s, k, 0, 0, ky), f);
  return s;
}

// ---------------------------------------------------------------- Karte
/** Karte ohne Motiv: Füßchen + Rahmen (24×20). */
function karteBody(s = hd(12, 10), ox = 0, oy = 0) {
  s.part((p) => {
    p.rect(ox + 4, oy + 17, 2, 3, 'wood1').rect(ox + 18, oy + 17, 2, 3, 'wood1');
  }, WOOD);
  s.part((p) => {
    p.rect(ox + 1, oy + 3, 22, 14, PAPER[3]);
    p.rect(ox + 1, oy + 16, 22, 1, PAPER[1]).rect(ox + 22, oy + 3, 1, 14, PAPER[1]);
    p.set(ox + 1, oy + 3, PAPER[4]);
  }, PAPER);
  return s;
}

/** Briefmarke klein 8×8: gezacktes Papier + Farbfeld. */
function marke(c) {
  const s = new Sprite(8, 8);
  s.rect(0, 0, 8, 8, PAPER[3]);
  for (let i = 0; i < 8; i += 2) { s.set(i, 0, null).set(i + 1, 7, null).set(0, i + 1, null).set(7, i, null); }
  s.rect(2, 2, 4, 4, `${c}2`).rect(2, 2, 4, 1, `${c}3`).rect(5, 3, 1, 3, `${c}1`);
  s.set(2, 2, `${c}4`);
  return s;
}
/** Briefmarke groß mit Stempelwellen 20×12. */
function markeGross(c) {
  const s = new Sprite(20, 12);
  for (let i = 0; i < 6; i++) {                                                         // Poststempel-Wellen
    const y = [0, 0, 1, 1, 0, 0][i];
    s.set(2 + i, 3 + y, 'inkSoft').set(2 + i, 6 + y, 'inkSoft');
  }
  const m = new Sprite(10, 10);
  m.rect(0, 0, 10, 10, PAPER[3]);
  for (let i = 0; i < 10; i += 2) { m.set(i, 0, null).set(i + 1, 9, null).set(0, i + 1, null).set(9, i, null); }
  m.rect(2, 2, 6, 6, `${c}2`).rect(2, 2, 6, 1, `${c}3`).rect(2, 3, 1, 4, `${c}3`).rect(7, 3, 1, 5, `${c}1`).rect(3, 7, 4, 1, `${c}1`);
  m.set(3, 3, `${c}4`);
  m.rect(4, 4, 2, 2, 'cream3');                                                          // kleines Herz-Motiv
  m.set(4, 4, `${c}2`);
  s.blit(m, 8, 0);
  return s;
}

/** Hochgeklappte Karte: große Karte + Stiel + kleine Karte (48×58, Pivot 12,58). */
function karteOffen() {
  const s = new Sprite(48, 58);
  karteBody(s, 12, 38);
  s.part((p) => p.rect(22, 31, 4, 8, 'steel2').rect(22, 31, 1, 8, 'steel3'), STEEL);    // Stiel
  s.part((p) => {
    p.rect(1, 1, 46, 30, PAPER[3]);
    p.rect(1, 30, 46, 1, PAPER[1]).rect(46, 1, 1, 30, PAPER[1]).rect(1, 1, 46, 1, PAPER[4]);
    p.rect(3, 3, 42, 26, PAPER[1]);                                                     // Bildrand (Prägung)
    p.rect(4, 4, 40, 24, PAPER[2]);
  }, PAPER);
  return s;
}

// ---------------------------------------------------------------- Päckchen
function paket(f, offen = false) {
  const s = offen ? new Sprite(36, 24) : hd(14, 11);
  const ox = offen ? 4 : 0, oy = offen ? 2 : 0;
  const band = f == null ? null : BAND[f];
  if (offen) {
    // Klappen hinten (aufgeklappt, nach außen)
    s.part((p) => {
      p.poly([[ox + 1, oy + 5], [ox - 3, oy - 1], [ox + 3, oy - 2], [ox + 6, oy + 5]], KARTON[3]);
      p.poly([[ox + 27, oy + 5], [ox + 31, oy - 1], [ox + 25, oy - 2], [ox + 22, oy + 5]], KARTON[3]);
    }, KARTON);
  }
  s.part((p) => {
    p.rect(ox, oy + 4, 28, 18, KARTON[2]);
    p.shadeShape(KARTON[2], KARTON, { depth: 1, highlight: 1 });
    p.rect(ox + 1, oy + 5, 26, 2, KARTON[3]);                                           // Deckelkante
    p.rect(ox + 1, oy + 7, 26, 1, KARTON[1]);
    if (offen) { p.rect(ox + 2, oy + 4, 24, 3, KARTON[0]).rect(ox + 3, oy + 5, 22, 2, KARTON[1]); }
  }, KARTON);
  if (!offen) {
    s.part((p) => {
      p.rect(12, 4, 4, 18, `${band}2`).rect(12, 4, 1, 18, `${band}3`).rect(15, 4, 1, 18, `${band}1`);
      p.rect(0, 12, 28, 2, `${band}2`).rect(0, 12, 28, 1, `${band}3`);
      p.rect(12, 12, 4, 2, `${band}2`);
    }, null);
    s.part((p) => {                                                                     // Schleife
      p.ellipse(9.5, 2, 2.5, 1.8, `${band}2`).ellipse(18.5, 2, 2.5, 1.8, `${band}2`);
      p.set(8, 1, `${band}3`).set(17, 1, `${band}3`).set(10, 2, `${band}1`).set(19, 2, `${band}1`);
      p.rect(12, 2, 4, 3, `${band}1`).rect(13, 2, 2, 1, `${band}2`);
    }, R(band));
    s.part((p) => {                                                                     // Adresszettel + Marke
      p.rect(20, 15, 6, 5, PAPER[3]).rect(23, 16, 2, 2, `${MARKE[f % 4]}2`);
      p.rect(21, 18, 2, 1, PAPER[1]);
    }, PAPER);
    s.rect(3, 16, 4, 1, 'red2').rect(3, 16, 1, 3, 'red2').rect(4, 18, 2, 1, 'red1');    // rotes Klebeband
  } else {
    s.part((p) => {                                                                     // vordere Klappen
      p.poly([[ox, oy + 4], [ox - 4, oy + 9], [ox, oy + 9]], KARTON[3]);
      p.poly([[ox + 28, oy + 4], [ox + 32, oy + 9], [ox + 28, oy + 9]], KARTON[1]);
    }, KARTON);
    s.rect(ox + 12, oy + 8, 4, 14, KARTON[1]).rect(ox + 12, oy + 8, 1, 14, KARTON[2]);   // Klebestreifen
  }
  return s;
}

// ---------------------------------------------------------------- Kartenständer
function staender(k, funkel = -1) {
  const s = hd(14, 24);
  s.part((p) => {                                                                       // Fuß
    p.rrect(5, 44, 18, 4, STEEL[2], 1);
    p.rect(6, 44, 16, 1, STEEL[3]).rect(6, 47, 16, 1, STEEL[1]);
  }, STEEL);
  s.part((p) => { p.rect(13, 3, 3, 41, STEEL[2]).rect(13, 3, 1, 41, STEEL[3]).rect(15, 3, 1, 41, STEEL[1]); }, STEEL);
  s.part((p) => { p.ellipse(14, 2, 3.5, 2, 'red2'); p.set(12, 1, 'red4').set(13, 1, 'red3'); }, R('red'));
  for (let row = 0; row < 3; row++) {
    const yy = 6 + row * 14;
    s.part((p) => { p.rect(1, yy + 10, 26, 2, STEEL[2]).rect(1, yy + 10, 26, 1, STEEL[3]); }, STEEL);
    for (let col = 0; col < 2; col++) {
      const id = STAENDER_MOTIVE[(k + row * 2 + col) % STAENDER_MOTIVE.length];
      const xx = 1 + col * 14;
      s.part((p) => {
        p.rect(xx + 1, yy + 1, 10, 8, PAPER[3]);
        p.blit(motiv(id, 1), xx + 1, yy + 1);
        p.rect(xx + 1, yy + 7, 10, 2, PAPER[3]).rect(xx + 2, yy + 8, 5, 1, PAPER[1]);
      }, PAPER);
    }
  }
  if (funkel === 0) s.sparkle(2, 2, 'cream4', 1, 'yellow3');
  if (funkel === 1) s.sparkle(25, 2, 'cream4', 1, 'yellow3');
  return s;
}

// ---------------------------------------------------------------- Kreisel
function kreisel(v, st = 3) {
  const [ca, cb] = KREISEL[v];
  const A = R(ca), B = R(cb);
  const s = hd(10, 10);
  s.part((p) => { p.rect(8, 0, 4, 5, WALNUT[2]).rect(8, 0, 1, 5, WALNUT[3]).rect(11, 0, 1, 5, WALNUT[1]); p.set(9, 0, WALNUT[4]); }, WALNUT);
  // Körper: halbe Breite je Zeile ab y = 4
  const half = [5, 7, 8, 9, 10, 10, 10, 10, 8, 7, 6, 5, 4, 3];
  const zone = (y) => (y < 8 ? A : y < 12 ? B : A);
  s.part((p) => {
    half.forEach((hw, i) => {
      const y = 4 + i, ramp = zone(y);
      for (let x = 10 - hw; x < 10 + hw; x++) {
        const t = (x + 0.5 - 10) / hw;
        let c = ramp[2];
        if (t < -0.62) c = ramp[3];
        else if (t > 0.55) c = ramp[1];
        if (y === 4 || y === 8) c = t < 0.4 ? ramp[3] : ramp[2];
        p.set(x, y, c);
      }
    });
    p.set(6, 5, A[4]).set(4, 9, B[4]);
    // wandernder Lichtstreifen (Drehen)
    const sx = 2 + st * 2;
    const L1 = cb === 'cream' ? A[4] : B[4], L2 = cb === 'cream' ? A[3] : B[3];   // auf Weiß: Streifen in Körperfarbe
    for (let y = 8; y < 12; y++) p.set(sx, y, L1).set(sx + 1, y, L1).set(sx + 2, y, L2);
    if (st > 0 && st < 7) p.set(sx, 5, A[4]).set(sx, 6, A[3]);
  }, A);
  s.part((p) => p.rect(9, 18, 2, 2, STEEL[2]).set(9, 18, STEEL[3]), STEEL);             // Spitze
  return s;
}

// ---------------------------------------------------------------- Schneekugel
function kugel(m, nacht = false, schnee = -1) {
  const s = hd(10, 12);
  const G = nacht ? ['#5a8cc0', 'night2', 'glassNight', 'night3', 'night4'] : RAMPS.glass;
  s.part((p) => {
    p.ellipse(9.5, 9, 9.3, 9, nacht ? 'glassNight' : 'sky3');
    p.rect(0, 16, 20, 4, null);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 20; x++) {                          // Rand unten rechts kühler
      if (p.get(x, y) === null) continue;
      if ((x - 9.5) ** 2 / 81 + (y - 9) ** 2 / 81 > 0.62 && x + y > 18) p.set(x, y, nacht ? 'night2' : 'glass3');
    }
    // Schneeboden im Glas
    p.ellipse(9.5, 16.5, 8, 3, 'cream3'); p.rect(0, 17, 20, 3, null);
    p.rect(3, 15, 14, 1, 'porcelain1');
    if (m % 2) {                                                                         // Tanne
      p.rect(9, 12, 2, 3, 'walnut2');
      p.poly([[10, 2], [14, 8], [6, 8]], 'leaf2').poly([[10, 5], [15, 12.5], [5, 12.5]], 'leaf2');
      p.poly([[10, 2], [10, 12.5], [6, 12.5], [8.2, 8], [7.5, 8]], 'leaf3');
      p.set(10, 2, 'yellow3').rect(7, 11, 3, 1, 'cream3').rect(11, 7, 2, 1, 'cream3');
    } else {                                                                             // Häuschen
      p.rect(6, 9, 8, 6, 'red2').rect(6, 9, 1, 6, 'red3').rect(13, 9, 1, 6, 'red1');
      p.poly([[5, 9.5], [10, 5], [15, 9.5]], 'roof2'); p.rect(5, 9, 10, 1, 'roof1');
      p.rect(8, 6, 4, 1, 'cream3');
      p.rect(9, 11, 2, 2, nacht ? 'lamp2' : 'lightWarm').set(9, 11, 'lamp3');
    }
    if (schnee >= 0) {                                                                   // Flocken
      for (let i = 0; i < 6; i++) {
        const fx = 2 + ((i * 6 + schnee * 3 + i * i) % 15), fy = 2 + ((i * 5 + schnee * 3 + i) % 12);
        if (p.get(fx, fy) !== null) p.set(fx, fy, 'cream4');
      }
    }
    // Glanz
    p.rect(4, 3, 1, 3, nacht ? 'night4' : 'cream4').rect(5, 2, 2, 1, nacht ? 'night4' : 'cream4');
    if (!nacht) p.set(3, 6, 'glass4');
  }, G);
  s.part((p) => {                                                                        // Holzfuß
    p.rrect(1, 16, 18, 8, WOOD[2], 1);
    p.rect(2, 16, 16, 2, WOOD[3]).rect(2, 21, 16, 2, WOOD[1]).rect(17, 17, 1, 5, WOOD[1]);
    p.rect(2, 19, 16, 1, 'gold2').set(3, 19, 'gold3');
    p.set(2, 17, WOOD[4]);
  }, WOOD);
  return s;
}

// ---------------------------------------------------------------- Postbotin
const SKIN = RAMPS.skinBrown, HAIR = RAMPS.hairBlack, JACKE = RAMPS.blue, GELB = RAMPS.yellow;
/** o = { bob, sp, post, winkt, up } -> 46×68, Fußlinie = Unterkante, cx = 22. */
function botin({ bob = 0, sp = 0, post = true, winkt = false, up = 0 } = {}) {
  const s = new Sprite(46, 68);
  const b = 2 * bob, u = 2 * up;
  // hinterer Arm (hängend), nur ohne Winken
  if (!winkt) s.part((p) => { p.rect(10, 28 - b, 3, 9, JACKE[1]).rect(10, 28 - b, 1, 9, JACKE[2]); p.rect(10, 37 - b, 3, 3, SKIN[2]); }, JACKE);
  // Posttasche hinten an der Hüfte
  s.part((p) => {
    p.rrect(5, 34 - b, 11, 10, WOOD[2], 1);
    p.rect(6, 34 - b, 9, 1, WOOD[3]).rect(5, 37 - b, 11, 1, WOOD[1]).rect(5, 38 - b, 11, 1, WOOD[3]);
    p.rect(14, 38 - b, 1, 5, WOOD[1]).rect(6, 43 - b, 9, 1, WOOD[1]);
    p.rect(9, 37 - b, 3, 2, 'gold2');
    if (post) p.rect(7, 32 - b, 5, 3, PAPER[3]).set(10, 32 - b, 'red2');
  }, WOOD);
  // Räder
  for (const cx of [8.5, 34.5]) {
    s.part((p) => {
      p.circle(cx, 60.5, 6.6, RAMPS.charcoal[2]);
      p.circle(cx, 60.5, 4.6, STEEL[3]);
      p.circle(cx, 60.5, 3.6, 'glass2');
      p.set(Math.floor(cx) - 5, 56, RAMPS.charcoal[3]).set(Math.floor(cx) - 4, 55, RAMPS.charcoal[3]);
      const c0 = Math.round(cx - 0.5), r = 3;
      if (sp) { for (let d = -r; d <= r; d++) { p.set(c0 + d, 60 + d, STEEL[1]); p.set(c0 + d, 61 - d, STEEL[1]); } }
      else { p.rect(c0 - r, 60, 2 * r + 2, 1, STEEL[1]).rect(c0, 57, 1, 2 * r + 1, STEEL[1]); }
      p.rect(c0, 60, 2, 2, STEEL[2]);
    }, RAMPS.charcoal);
  }
  // Rahmen (gelbes Damenrad)
  s.part((p) => {
    const Y = GELB[2];
    p.thickLine(8.5, 60.5, 19, 59, 0.6, GELB[1]);                                      // Kettenstrebe
    p.thickLine(8.5, 60.5, 16.5, 47, 0.6, Y);                                          // Sattelstrebe
    p.thickLine(16.5, 46, 19, 59, 0.8, Y);                                             // Sitzrohr
    p.thickLine(17, 51, 33.5, 50.5, 0.8, Y);                                           // Oberrohr
    p.thickLine(19, 58, 34, 52, 0.8, GELB[1]);                                         // Unterrohr
    p.thickLine(34, 45, 34.5, 60.5, 0.8, Y);                                           // Gabel
    p.rect(18, 58, 3, 3, GELB[1]);
  }, GELB);
  // Lenker, Sattel, Korb
  s.part((p) => { p.rect(30, 42, 8, 2, STEEL[2]).rect(30, 42, 8, 1, STEEL[3]); p.rect(33, 44, 2, 2, STEEL[1]); }, STEEL);
  s.part((p) => { p.rrect(11, 43, 9, 3, RAMPS.charcoal[3], 1); p.rect(12, 43, 5, 1, RAMPS.charcoal[4]); }, RAMPS.charcoal);
  s.part((p) => {
    p.rect(37, 44, 8, 8, RAMPS.birch[2]);
    p.pattern(37, 45, 8, 7, RAMPS.birch[1], { kind: 'check', step: 2 });
    p.rect(37, 44, 8, 1, RAMPS.birch[3]).rect(37, 51, 8, 1, RAMPS.birch[1]);
  }, RAMPS.birch);
  if (post) s.part((p) => { p.rect(39, 39, 4, 6, PAPER[3]).rect(39, 39, 4, 1, PAPER[4]); p.rect(43, 41, 2, 4, 'pink2'); p.set(40, 41, 'red2'); }, PAPER);
  // Beine: Oberschenkel waagerecht, Unterschenkel zum Pedal
  s.part((p) => {
    p.rect(14, 40 - b, 10, 4, HOSE[2]).rect(14, 40 - b, 10, 1, HOSE[3]);
    if (sp) p.rect(21, 44 - b, 4, 12 + b, HOSE[2]).rect(21, 44 - b, 1, 12 + b, HOSE[3]);
    else p.rect(18, 44 - b, 4, 10 + b, HOSE[2]).rect(18, 44 - b, 1, 10 + b, HOSE[3]);
  }, HOSE);
  s.part((p) => {                                                                        // Schuhe
    if (sp) p.rrect(21, 55, 7, 3, WALNUT[1], 1).rect(22, 55, 4, 1, WALNUT[2]);
    else p.rrect(17, 53, 7, 3, WALNUT[1], 1).rect(18, 53, 4, 1, WALNUT[2]);
  }, WALNUT);
  // Rumpf mit Jacke, Riemen
  s.part((p) => {
    p.rrect(13, 25 - b, 14, 16, JACKE[2], 2);
    p.shadeShape(JACKE[2], JACKE, { depth: 1, highlight: 1 });
    p.rect(14, 38 - b, 12, 2, JACKE[1]);                                                // Bund
    p.rect(20, 27 - b, 1, 10, JACKE[1]);                                                // Reißverschluss
    p.thickLine(24, 26 - b, 15, 37 - b, 0.6, WOOD[1]);                                  // Taschenriemen
    p.set(22, 27 - b, 'yellow2').set(23, 27 - b, 'yellow2');                            // Abzeichen
  }, JACKE);
  // vorderer Arm zum Lenker
  s.part((p) => {
    p.thickLine(26, 28 - b, 29, 37 - b * 0.5, 1.2, JACKE[2]);
    p.rect(27, 26 - b, 2, 2, JACKE[3]);
    p.rect(29, 39, 3, 3, SKIN[2]).set(29, 39, SKIN[3]);
  }, JACKE);
  // Zopf (hinten)
  s.part((p) => { p.rrect(7, 12 - b, 5, 7, HAIR[2], 1); p.set(8, 13 - b, HAIR[3]); p.rect(10, 11 - b, 3, 2, 'yellow2'); }, HAIR);
  // Kopf
  s.part((p) => {
    p.rrect(13, 7 - b, 18, 16, SKIN[2], 3);
    p.shadeShape(SKIN[2], SKIN, { depth: 1, highlight: 1 });
    p.rect(13, 13 - b, 1, 3, SKIN[1]);                                                  // Ohr
    // Haare: Pony + Seite
    p.rect(14, 8 - b, 16, 3, HAIR[2]).rect(14, 11 - b, 3, 5, HAIR[2]).rect(20, 11 - b, 4, 1, HAIR[2]);
    p.rect(15, 8 - b, 6, 1, HAIR[3]);
    // Gesicht (Blick nach rechts)
    p.eye(19, 13 - b, { w: 2, h: 3 }); p.eye(26, 13 - b, { w: 2, h: 3 });
    p.rect(17, 17 - b, 2, 2, 'cheek').rect(28, 17 - b, 2, 1, 'cheek');
    if (winkt) { p.rect(22, 18 - b, 4, 2, 'mouth').rect(23, 20 - b, 2, 1, 'mouth'); }
    else { p.rect(22, 19 - b, 4, 1, 'mouth').set(21, 18 - b, 'mouth').set(26, 18 - b, 'mouth'); }
  }, SKIN);
  // winkender Arm (vor Zopf und Kopf, Hand links neben dem Kopf)
  if (winkt) {
    s.part((p) => { p.thickLine(13, 28 - b, 7, 13 - b - u, 1.2, JACKE[2]); p.thickLine(12, 28 - b, 6, 13 - b - u, 0.5, JACKE[3]); }, JACKE);
    s.part((p) => { p.rrect(4, 6 - b - u, 6, 6, SKIN[2], 1); p.rect(4, 4 - b - u, 2, 3, SKIN[2]); p.set(5, 7 - b - u, SKIN[3]); }, SKIN);
  }
  // Mütze mit Schirm und gelbem Abzeichen
  s.part((p) => {
    p.rrect(13, 2 - b, 18, 7, JACKE[2], 2);
    p.rect(13, 7 - b, 19, 2, JACKE[1]);
    p.rect(30, 8 - b, 8, 2, JACKE[1]).rect(30, 8 - b, 8, 1, JACKE[0]);                  // Schirm
    p.rect(15, 3 - b, 8, 1, JACKE[3]).set(16, 3 - b, JACKE[4]);
    p.rect(22, 4 - b, 3, 2, 'yellow2').set(22, 4 - b, 'yellow4');
  }, JACKE);
  return s;
}

// ---------------------------------------------------------------- Rest: Kasten, Pins, Album, Hand, Partikel, Symbole
function kastenFahne() {
  const s = new Sprite(10, 16);
  s.part((p) => p.rect(0, 0, 2, 16, STEEL[2]).rect(0, 0, 1, 16, STEEL[3]), STEEL);
  s.part((p) => { p.rect(2, 0, 7, 6, 'red2'); p.rect(2, 0, 7, 1, 'red3'); p.rect(2, 5, 7, 1, 'red1'); p.set(3, 1, 'red4'); }, null);
  s.rect(9, 0, 1, 6, 'red0');
  return s;
}
function kastenKarte(id) {
  const s = new Sprite(12, 8);
  s.part((p) => { p.rect(1, 1, 10, 6, PAPER[3]); if (id) p.blit(motiv(id, 1, 0, 1).crop(0, 0, 10, 6), 1, 1); }, PAPER);
  return s;
}
function kastenPaket() {
  const s = new Sprite(12, 8);
  s.part((p) => { p.rect(1, 1, 10, 6, KARTON[2]).rect(1, 1, 10, 1, KARTON[3]); p.rect(5, 1, 2, 6, 'red2'); p.rect(1, 4, 10, 1, 'red2'); }, KARTON);
  return s;
}
function pin(id) {
  const s = new Sprite(10, 8);
  s.part((p) => p.blit(motiv(id, 0.8, 0, 1), 1, 1).rect(1, 1, 8, 6, null).blit(motiv(id, 0.8, 0, 1).crop(0, 0, 8, 6), 1, 1), PAPER);
  return s;
}
function magnet(c) {
  const s = new Sprite(4, 4);
  s.part((p) => { p.rect(1, 1, 2, 2, `${c}2`); p.set(1, 1, `${c}4`); }, R(c));
  return s;
}
function album(id) {
  const s = hd(12, 8);
  s.part((p) => {
    p.rect(1, 1, 22, 14, PAPER[3]).rect(1, 14, 22, 1, PAPER[1]).rect(22, 1, 1, 14, PAPER[1]);
    if (id) p.blit(motiv(id, 2), 2, 2);
  }, PAPER);
  return s;
}
function albumGrau() {
  const s = hd(12, 8);
  const G = RAMPS.hairGrey;
  s.part((p) => {
    p.rect(1, 1, 22, 14, G[3]).rect(1, 14, 22, 1, G[2]).rect(22, 1, 1, 14, G[2]);
    p.rect(3, 3, 18, 10, G[2]).rect(3, 3, 18, 1, G[1]).rect(3, 3, 1, 10, G[1]);
    p.poly([[4, 12], [9, 7], [13, 11], [16, 8], [20, 12]], G[3]);                         // Berg-Silhouette
    p.circle(16.5, 5.5, 1.5, G[3]);
  }, G);
  return s;
}
// Album-Seite „Postkarten“ (plan/07 §2): Sammelkarte 30×20 logisch (60×40), Motiv post:motiv.<id>.gross liegt im Code
// bei (2, 4) im Fotofeld, Marke post:marke.<n> bei (24, 2), rechts drei Wellenlinien (keine Schrift). Stapel dahinter
// (.hinten), leere Seite (.leer, grau), Perlen statt Ziffern (.perle.<farbe>, 4×4).
function sammelkarte({ hinten = false } = {}) {
  const s = hd(30, 20);
  s.part((p) => {
    p.rect(1, 1, 58, 38, PAPER[hinten ? 2 : 3]);
    p.rect(1, 37, 58, 2, PAPER[1]).rect(57, 1, 2, 38, PAPER[1]);                     // Schatten unten rechts
    p.rect(1, 1, 56, 1, PAPER[4]).rect(1, 1, 1, 36, PAPER[4]);                       // Lichtkante oben links
    if (hinten) return;
    p.rect(3, 7, 42, 26, PAPER[1]).rect(3, 7, 42, 1, PAPER[0]);                      // Fotofeld (Motiv kommt im Code)
    for (const y of [18, 24, 30]) for (let x = 48; x < 56; x++) p.set(x, y + ((x >> 1) % 2), 'blue3');   // Wellenlinien
  }, PAPER);
  return s;
}
function sammelkarteLeer() {
  const s = hd(30, 20);
  const G = RAMPS.hairGrey;
  s.part((p) => {
    p.rect(1, 1, 58, 38, G[3]).rect(1, 37, 58, 2, G[2]).rect(57, 1, 2, 38, G[2]);
    p.rect(4, 8, 40, 24, G[2]).rect(4, 8, 40, 1, G[1]).rect(4, 8, 1, 24, G[1]);
    p.poly([[6, 31], [16, 18], [24, 27], [31, 20], [42, 31]], G[3]);                  // Berg-Silhouette wie albumGrau
    p.circle(34.5, 14.5, 3, G[3]);
    p.rect(48, 4, 8, 8, G[2]);
  }, G);
  return s;
}
function perle(c) {
  const s = hd(4, 4);
  s.part((p) => { p.shadeEllipse(3.5, 3.5, 3, 3, R(c), { min: 1 }); p.set(2, 2, `${c}4`).set(3, 2, `${c}4`); }, R(c)[0]);
  return s;
}

/** Karte in der Hand (item und Posen-Overlay), 12×10, Pivot (2,10). */
function handKarte() {
  const s = new Sprite(12, 10);
  s.part((p) => {
    p.rect(1, 1, 10, 8, PAPER[3]);
    p.rect(1, 1, 10, 4, 'glass2').rect(1, 5, 10, 2, 'blue2').rect(1, 5, 10, 1, 'blue3').rect(1, 7, 10, 2, 'sand2');
    p.rect(7, 1, 3, 3, PAPER[3]).rect(8, 2, 2, 1, 'red2').set(8, 3, 'red2');
    p.rect(2, 2, 2, 1, 'cream4');
  }, PAPER);
  return s;
}
/** Malen: Kärtchen unter der Hand und Buntstift, 12×16, Pivot (4,6). */
function malen() {
  const s = new Sprite(12, 16);
  s.part((p) => { p.rect(1, 9, 10, 6, PAPER[3]).rect(1, 14, 10, 1, PAPER[1]); p.rect(2, 10, 2, 2, 'red2').rect(4, 11, 3, 1, 'yellow2').rect(3, 12, 4, 1, 'green2'); }, PAPER);
  s.part((p) => { p.rect(6, 0, 2, 5, 'orange2').rect(6, 0, 1, 5, 'orange3'); p.rect(6, 5, 2, 1, 'wood3'); p.set(6, 6, 'inkSoft').set(7, 6, 'wood3'); p.rect(6, 0, 2, 1, 'orange1'); }, R('orange'));
  return s;
}
function schnipsel(c) {
  const s = new Sprite(4, 2);
  s.rect(0, 0, 4, 1, `${c}3`).rect(0, 1, 4, 1, `${c}2`).set(3, 1, `${c}1`);
  return s;
}
function kaertchen() {
  const s = new Sprite(10, 8);
  s.part((p) => { p.rect(1, 1, 8, 6, PAPER[3]); p.rect(1, 4, 8, 3, 'blue2').rect(1, 4, 8, 1, 'blue3'); p.rect(6, 1, 2, 2, 'red2'); }, PAPER);
  return s;
}
function iconKarte() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(1, 2, 12, 10, PAPER[3]);
    p.rect(2, 3, 10, 5, 'glass2');
    p.poly([[2, 8], [6, 5], [9, 7], [12, 6], [12, 8]], 'green2');
    p.rect(2, 8, 10, 3, 'green2').rect(2, 8, 10, 1, 'green3');
    p.rect(9, 3, 3, 3, 'red2').set(9, 3, 'red3');
    p.set(3, 4, 'yellow2').set(4, 4, 'yellow2').set(3, 5, 'yellow2').set(4, 5, 'yellow3');
  }, 'inkSoft');
  return s;
}
function iconPaket() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(1, 4, 12, 9, KARTON[2]).rect(1, 4, 12, 2, KARTON[3]).rect(12, 6, 1, 7, KARTON[1]);
    p.rect(6, 4, 2, 9, 'red2').rect(1, 8, 12, 2, 'red2').rect(6, 4, 1, 9, 'red3');
  }, KARTON);
  s.part((p) => { p.ellipse(4.5, 2, 2, 1.2, 'red2'); p.ellipse(9.5, 2, 2, 1.2, 'red2'); p.rect(6, 2, 2, 2, 'red1'); }, R('red'));
  return s;
}

// ---------------------------------------------------------------- Blatt
const sheet = new SheetBuilder('post');
const BOTIN = { pivot: { x: 0, y: 68 } };
// plan/04 §2.3 erlaubt ':' im Frame-Namen (Typ-Präfix 'post:'), NAME_RE in sheet.mjs noch nicht: mit Platzhalter
// prüfen lassen, danach den echten Namen und Tag eintragen (Reihenfolge, Tags, Pivots bleiben).
const add = (name, sprite, opts = {}) => {
  const ersatz = (n) => n && n.replace(/:/g, '__');
  if (sheet.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
  const last = sheet.items[sheet.items.length - 1];
  if (opts.tag && sheet.items.some((i) => i.tag === opts.tag) && (!last || last.tag !== opts.tag)) throw new Error(`Tag "${opts.tag}" nicht am Stück`);
  sheet.add(ersatz(name), sprite, { ...opts, tag: ersatz(opts.tag) || null });
  const it = sheet.items[sheet.items.length - 1];
  it.name = name;
  if (opts.tag) it.tag = opts.tag;
};

// Postbotin
add('post:botin', botin({ post: true }), BOTIN);
for (let n = 0; n < 2; n++) add(`post:botin.winkt.${n}`, botin({ post: true, winkt: true, up: n }), { ...BOTIN, tag: 'post:botin.winkt', duration: 250 });
add('post:botin.halt', botin({ post: false }), BOTIN);
for (let n = 0; n < 2; n++) add(`post:botin.halt.winkt.${n}`, botin({ post: false, winkt: true, up: n }), { ...BOTIN, tag: 'post:botin.halt.winkt', duration: 250 });
for (const [st, post] of [['hin', true], ['weg', false]]) {
  for (const w of [false, true]) {
    const tag = `post:botin.${st}${w ? '.winkt' : ''}`;
    for (let n = 0; n < 4; n++) add(`${tag}.${n}`, botin({ post, winkt: w, sp: n % 2, bob: [0, 1, 1, 0][n], up: n >> 1 }), { ...BOTIN, tag, duration: 125 });
  }
}
// Karte, Motive, Marken
add('post:karte', karteBody(), { logical: [12, 10] });
add('post:karte.offen', karteOffen(), { pivot: { x: 12, y: 58 } });
for (const id of MOTIV_IDS) {
  if (id === 'eigen') {
    add('post:motiv.eigen', motiv('eigen', 2, 0));
    for (let f = 0; f < 8; f++) add(`post:motiv.eigen.f${f}`, motiv('eigen', 2, f));
  } else add(`post:motiv.${id}`, motiv(id, 2));
}
for (const id of MOTIV_IDS) {
  if (id === 'eigen') {
    add('post:motiv.eigen.gross', motiv('eigen', 4, 0));
    for (let f = 0; f < 8; f++) add(`post:motiv.eigen.f${f}.gross`, motiv('eigen', 4, f));
  } else add(`post:motiv.${id}.gross`, motiv(id, 4));
}
MARKE.forEach((c, n) => add(`post:marke.${n}`, marke(c)));
MARKE.forEach((c, n) => add(`post:marke.${n}.gross`, markeGross(c)));
// Päckchen
add('post:paeckchen', paket(0), { logical: [14, 11] });
for (let f = 0; f < BAND.length; f++) add(`post:paeckchen.v${f}`, paket(f), { logical: [14, 11] });
add('post:paeckchen.offen', paket(null, true), { pivot: { x: 4, y: 24 } });
// Kartenständer
add('post:kartenstaender', staender(0), { logical: [14, 24] });
for (let k = 0; k < 8; k++) add(`post:kartenstaender.v${k}`, staender(k), { logical: [14, 24] });
for (let n = 0; n < 8; n++) add(`post:kartenstaender.dreht.${n}`, staender(n, n % 2), { logical: [14, 24], tag: 'post:kartenstaender.dreht', duration: 167 });
// Kreisel
add('post:kreisel', kreisel(0), { logical: [10, 10] });
for (let v = 0; v < 4; v++) add(`post:kreisel.v${v}`, kreisel(v), { logical: [10, 10] });
for (let v = 0; v < 4; v++) for (let n = 0; n < 8; n++) add(`post:kreisel.v${v}.dreht.${n}`, kreisel(v, n), { logical: [10, 10], tag: `post:kreisel.v${v}.dreht`, duration: 100 });
// Schneekugel
add('post:schneekugel', kugel(0), { logical: [10, 12] });
for (let m = 0; m < 2; m++) {
  add(`post:schneekugel.v${m}`, kugel(m), { logical: [10, 12] });
  add(`post:schneekugel.v${m}.nacht`, kugel(m, true), { logical: [10, 12] });
  for (let n = 0; n < 4; n++) add(`post:schneekugel.v${m}.schneit.${n}`, kugel(m, false, n), { logical: [10, 12], tag: `post:schneekugel.v${m}.schneit`, duration: 250 });
  for (let n = 0; n < 4; n++) add(`post:schneekugel.v${m}.schneit.nacht.${n}`, kugel(m, true, n), { logical: [10, 12], tag: `post:schneekugel.v${m}.schneit.nacht`, duration: 250 });
}
// Briefkasten-Schicht, Kühlschrank-Karten, Album
add('post:kasten.fahne', kastenFahne());
for (const id of MOTIV_IDS) add(`post:kasten.karte.${id}`, kastenKarte(id));
add('post:kasten.paket', kastenPaket());
for (const id of MOTIV_IDS) add(`post:pin.${id}`, pin(id));
MARKE.forEach((c, n) => add(`post:pin.magnet.${n}`, magnet(c), { pivot: { x: 2, y: 2 } }));
for (const id of MOTIV_IDS) add(`post:album.${id}`, album(id), { logical: [12, 8] });
add('post:album.grau', albumGrau(), { logical: [12, 8] });
add('post:sammelkarte', sammelkarte(), { logical: [30, 20] });
add('post:sammelkarte.hinten', sammelkarte({ hinten: true }), { logical: [30, 20] });
add('post:sammelkarte.leer', sammelkarteLeer(), { logical: [30, 20] });
for (const [n, c] of [['rot', 'red'], ['gelb', 'yellow'], ['blau', 'blue'], ['gruen', 'green'], ['lila', 'lilac']]) add(`post:sammelkarte.perle.${n}`, perle(c), { logical: [4, 4] });
// Hand, Posen, Partikel, Symbole
add('item.post:karte', handKarte(), { pivot: { x: 2, y: 10 } });
add('pose.post:anschauen.over', handKarte(), { pivot: { x: 2, y: 10 } });
add('pose.post:anpinnen.over', handKarte(), { pivot: { x: 2, y: 10 } });
add('pose.post:malen.over', malen(), { pivot: { x: 4, y: 6 } });
SCHNIPSEL.forEach((c, n) => add(`p.post:schnipsel.${n}`, schnipsel(c), { pivot: { x: 0, y: 0 } }));
add('p.post:kaertchen', kaertchen(), { pivot: { x: 4, y: 2 } });
add('icon.post:karte', iconKarte());
add('icon.post:paket', iconPaket());

sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview();
