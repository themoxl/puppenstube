// Ortsbild zweites Kinderzimmer (Pack ausbau), HD-Nachbau von kinderHintergrund() und geruest() in ../10-orte.js.
// Start: node src/packs/41-ausbau/art-src/ort-kinderzimmer.mjs [--vorschau]
//
// Frame-Name → Herkunft (Bestand, plan/04 H2 Schritt 1)
//   ort.ausbau:kinderzimmer          L.backdrop = kinderHintergrund (statisch, Themenfarben gras/grasDunkel/
//                                    boden/dach/laub), 704×528. Inhalt: Garten (Erde ab y 190, Grasnarbe), zwei
//                                    Büsche mit Tulpe bei x 274 und 316, Flachdach y 116..126 (x 0..260),
//                                    Außenwände x 2..8 und 252..258, Minz-Tapete x 8..252 mit Sternchen (Reihen alle
//                                    14 px ab y 134, versetzt um 9), Fußleiste y 186..190, Holzboden y 190..194
//                                    (x 4..256, Fugen alle 20 px).
//   ort.ausbau:kinderzimmer.geruest  L.backdropDyn → geruest(A, S, 2, 260), solange Anbau 2 nicht gebaut ist.
//                                    Teilbild logisch x 16..244, y 100..190, Slice mit Pivot unten
//                                    links = logischer Punkt (16, 190).
//   (kein .nacht)                    Nacht = Kern (Raum kinderzimmer2), zeigt nichts anderes.
// Geometrie: Z_W 260, Z_CY 126, Boden FY 190, walk [12, 248], Raum kinderzimmer2 x 8..252,
// isOutdoor x < 4, x > 256 oder y < 116, roofLine 116.
import { RAMPS } from '../../../../tools/pixel/lib.mjs';
import { B, FY, X, Y, R, ort, rnd, over, overRect, rand, umrissAus, hex, DACH, garten, busch, geruest, GERUEST_X0, GERUEST_Y0, schreibe } from './_ort.mjs';

const Z_W = 260, Z_CY = 126;
const BI = RAMPS.birch, WD = RAMPS.wood, TE = RAMPS.teal;
const WAND = 'wallOut', MINZE = TE[4], MINZE_D = TE[3];

const s = ort(B);

// --- Garten mit zwei Büschen
garten(s);
busch(s, Z_W + 14);
busch(s, Z_W + 56);

// --- Flachdach y 116..126 (Attika mit Lichtkante, Dachpappe-Bahnen, Tropfkante)
{
  const c1 = X(Z_W), r0 = Y(Z_CY - 10), r1 = Y(Z_CY);
  s.rect(0, r0, c1, r1 - r0, DACH[2]);
  s.rect(0, r0, c1, 1, DACH[4]).rect(0, r0 + 1, c1, 3, DACH[3]);
  s.rect(0, r0 + 4, c1, 1, DACH[1]);
  for (let c = 22; c < c1 - 4; c += 44) s.rect(c, r0 + 5, 1, 12, DACH[1]).rect(c + 1, r0 + 5, 1, 12, DACH[3]);
  s.rect(0, r1 - 3, c1, 1, DACH[1]).rect(0, r1 - 2, c1, 2, DACH[1]);
  s.rect(0, r1 - 3, c1, 1, DACH[2]);
}

// --- Außenwände und Tapete
R(s, 2, Z_CY, 6, FY - Z_CY, WAND);
R(s, 252, Z_CY, 6, FY - Z_CY, WAND);
for (const [x, innenRechts] of [[2, true], [252, false]]) {
  const c0 = X(x), r0 = Y(Z_CY), r1 = Y(FY);
  if (innenRechts) s.rect(c0 + 10, r0, 2, r1 - r0, BI[3]).rect(c0, r0, 1, r1 - r0, BI[4]);
  else s.rect(c0, r0, 2, r1 - r0, BI[4]).rect(c0 + 11, r0, 1, r1 - r0, BI[3]);
  for (let r = r0 + 8; r < r1; r += 8) s.rect(c0, r, 12, 1, BI[3]);   // Stülpschalung
}
R(s, 8, Z_CY, 244, FY - Z_CY, MINZE);
// Sternchen: Original 5-px-Kreuz in MINZE_D; HD wie die Grundhaus-Tapete: helles Kreuz mit dunkler Mitte
for (let y = Z_CY + 8; y < FY - 6; y += 14) {
  for (let x = 16 + (Math.floor(y / 14) % 2) * 9; x < 248; x += 18) {
    const c = X(x), r = Y(y);
    s.rect(c - 2, r, 6, 2, MINZE_D).rect(c, r - 2, 2, 6, MINZE_D);
    s.rect(c, r, 2, 2, 'white');
    s.set(c - 2, r, TE[4]).set(c + 3, r + 1, TE[4]).set(c, r - 2, TE[4]).set(c + 1, r + 3, TE[4]);
  }
}
// Schatten unter dem Dach
s.rect(X(8), Y(Z_CY), X(252) - X(8), 2, MINZE_D);
for (let c = X(8); c < X(252); c += 2) s.set(c, Y(Z_CY) + 2, MINZE_D);
// Fußleiste y 186..190
{
  const c0 = X(8), c1 = X(252), r0 = Y(FY - 4);
  s.rect(c0, r0, c1 - c0, 8, MINZE_D);
  s.rect(c0, r0, c1 - c0, 1, 'white').rect(c0, r0 + 1, c1 - c0, 1, TE[4]).rect(c0, r0 + 7, c1 - c0, 1, TE[2]);
}

// --- Holzboden y 190..194 (x 4..256), Fugen alle 20 px ab x 14
{
  const c0 = X(4), c1 = X(256), r0 = Y(FY);
  s.rect(c0, r0, c1 - c0, 8, WD[2]);
  s.rect(c0, r0, c1 - c0, 1, WD[4]).rect(c0, r0 + 1, c1 - c0, 1, WD[3]).rect(c0, r0 + 7, c1 - c0, 1, WD[1]);
  for (let x = 14; x < 252; x += 20) s.rect(X(x), r0 + 2, 1, 5, WD[1]).rect(X(x) + 1, r0 + 2, 1, 5, WD[3]);
  for (let c = c0 + 6; c < c1 - 10; c += 17) if (rnd(c, 301) < 0.5) s.rect(c, r0 + 3 + Math.floor(rnd(c, 302) * 3), 4 + Math.floor(rnd(c, 303) * 5), 1, WD[1]);
  s.rect(c0 - 1, r0, 1, 8, WD[0]).rect(c1, r0, 1, 8, WD[0]);
}

// --- Umriss gegen den Himmel: Dach dunkelrot, Wände im dunklen Birkenton
rand(s, (c) => (DACH.some((d) => hex(d) === c) ? DACH[0] : c === hex(WAND) || BI.some((d) => hex(d) === c) ? BI[0] : null), { y1: Y(FY) });

// --- Gerüst als Teilbild (backdropDyn)
const g = geruest(Z_W);

schreibe('ort-kinderzimmer', 'ausbau:kinderzimmer', s, [
  { name: 'geruest', sprite: g, pivot: { x: 0, y: g.h }, at: [X(GERUEST_X0), Y(GERUEST_Y0)] },
]);
console.log('ort-kinderzimmer: 2 Frames, ' + s.w + '×' + s.h + ' + Gerüst ' + g.w + '×' + g.h);
