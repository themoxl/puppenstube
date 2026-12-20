// Ortsbild Keller (Pack ausbau), HD-Nachbau von kellerHintergrund() in ../10-orte.js.
// Start: node src/packs/41-ausbau/art-src/ort-keller.mjs [--vorschau]
//
// Frame-Name → Herkunft (Bestand, plan/04 H2 Schritt 1)
//   ort.ausbau:keller   L.backdrop = kellerHintergrund (statisch, liest Themenfarben gras/grasDunkel/boden),
//                       704×528. Inhalt: Erde ab y 80 mit Grasnarbe (78..84) und Halmen, Erdkrümel und Steine
//                       (Positionen wie im Original), Betondecke y 120..126 (x 0..330), Außenwände x 2..8 und
//                       322..328, drei Räume: Waschküche x 8..112 (Fliesen 8 px), Werkstatt x 116..220
//                       (Bretter 10 px), Vorratsraum x 224..322 (Punkte); Innenwände x 112 / 220 bis y 158 mit
//                       Durchgang (32 px), Rohre in der Waschküche (y 128..131, senkrecht x 100 bis y 148),
//                       Steinboden ab y 190 (Platten 16 px, Fuge y 197).
//   (kein .nacht)       Nacht = Kern (drawNight, Räume nach roomLit), keine Fenster mit eigenem Nachtbild.
//   (kein backdropDyn)  Nichts Bewegtes.
// Geometrie: K_W 330, K_CY 126 (Decke innen), K_GY 80 (Erdoberfläche = ground()), Boden FY 190, walk [14, 316].
import { RAMPS } from '../../../../tools/pixel/lib.mjs';
import { B, FY, X, Y, R, ort, rnd, over, overRect, rand, hex, GRAS, BODEN, erde, kiesel, schreibe } from './_ort.mjs';

const K_W = 330, K_CY = 126, K_GY = 80;
const ST = RAMPS.stone, STL = RAMPS.steel, BI = RAMPS.birch, PO = RAMPS.porcelain, SA = RAMPS.sand;
const SLAB = 'slab', SLAB_D = 'slabDark';
const WASCH = 'tile', WASCH_D = 'tileDark';
const WERK = BI[4], WERK_D = BI[2];
const VORRAT = 'yellow4', VORRAT_D = SA[2];

const s = ort(B);

// --- Erde und Grasnarbe
R(s, 0, K_GY, B, 216 - K_GY, BODEN[2]);
{
  const g0 = Y(K_GY - 2);
  s.rect(0, g0, s.w, 8, GRAS[2]);
  s.rect(0, g0, s.w, 1, GRAS[3]);
  for (let x = 0; x < s.w; x += 6) s.rect(x + Math.floor(rnd(x, 61) * 3), g0 + 2 + Math.floor(rnd(x, 62) * 4), 2, 1, GRAS[3]);
  s.rect(0, Y(K_GY + 2), s.w, 4, GRAS[1]);
  for (let x = 0; x < s.w; x++) {
    if (rnd(x, 63) < 0.5) s.set(x, Y(K_GY + 4), GRAS[1]);
    if (rnd(x, 64) < 0.2) s.set(x, Y(K_GY + 4) + 1, GRAS[1]);
  }
  // Halme wie im Original (alle 7 px, abwechselnd 1 oder 2 hoch), dazu feine Zwischenhalme
  for (let x = -36; x < B + 40; x += 7) {
    const c = X(x + 2), h = (x * 7) & 1 ? 4 : 3;
    s.rect(c, g0 - h, 1, h, GRAS[2]).set(c, g0 - h, GRAS[3]);
    s.set(c - 1, g0 - 1, GRAS[2]).set(c + 1, g0 - 2, GRAS[2]).set(c + 1, g0 - 1, GRAS[2]);
  }
  for (let x = 1; x < s.w; x += 2) if (rnd(x, 65) < 0.18 && !s.get(x, g0 - 1)) s.set(x, g0 - 1, GRAS[2]);
}
erde(s, Y(K_GY + 5), Y(K_CY - 6) - 2, 71, 0.9);
// feine Würzelchen unter der Grasnarbe
for (let i = 0; i < 16; i++) {
  let c = 6 + Math.floor(rnd(i, 66) * (s.w - 12)), r = Y(K_GY + 4) + 1;
  const len = 4 + Math.floor(rnd(i, 67) * 7);
  for (let k = 0; k < len; k++) {
    over(s, c, r + k, BODEN[3], [BODEN[2], BODEN[1]]);
    if (rnd(i * 31 + k, 68) < 0.35) c += rnd(i * 31 + k, 69) < 0.5 ? -1 : 1;
  }
}
erde(s, Y(K_CY) , s.h, 72, 0.6);
// Krümel und Steine an den Original-Stellen
for (let x = -30; x < B + 40; x += 23) {
  const c = X(x + ((x * 13) % 9)), r = Y(K_GY + 12 + ((x * 5) % 17));
  s.rrect(c, r, 6, 4, BODEN[1], 1).rect(c + 1, r, 3, 1, BODEN[3]).set(c + 4, r + 3, BODEN[0]);
}
for (let x = -20; x < B + 40; x += 31) kiesel(s, X(x + ((x * 7) % 11)), Y(K_GY + 24 + ((x * 3) % 9)));

// --- Betondecke und Außenwände (Steinblöcke), Umriss zur Erde
{
  const y0 = Y(K_CY - 6), y1 = Y(K_CY);
  s.rect(0, y0, X(K_W), y1 - y0, SLAB);
  s.rect(0, y0, X(K_W), 1, ST[4]);
  s.rect(0, y1 - 2, X(K_W), 2, SLAB_D);
  for (let x = 30; x < X(K_W) - 8; x += 64) s.rect(x, y0 + 4, 1, 6, ST[3]).set(x + 1, y0 + 4, ST[4]);   // Schalung
  for (const wx of [2, 322]) {
    const c0 = X(wx), c1 = X(wx + 6);
    s.rect(c0, y1, c1 - c0, Y(FY) - y1, SLAB_D);
    s.rect(c0, y1, 1, Y(FY) - y1, SLAB);
    s.rect(c1 - 1, y1, 1, Y(FY) - y1, ST[2]);
    for (let r = y1 + 22; r < Y(FY) - 4; r += 24) {
      const off = ((r - y1) / 24) % 2 ? 6 : 0;
      s.rect(c0, r, c1 - c0, 1, ST[2]).rect(c0, r + 1, c1 - c0, 1, SLAB);
      s.set(c0 + 3 + off, r - 12, ST[2]);
    }
  }
}

// --- Räume
const raum = [[8, 112, WASCH], [116, 220, WERK], [224, 322, VORRAT]];
for (const [x0, x1, c] of raum) R(s, x0, K_CY, x1 - x0, FY - K_CY, c);
// Durchgänge zeigen die Tapete des nächsten Raumes
R(s, 112, FY - 32, 4, 32, WERK);
R(s, 220, FY - 32, 4, 32, VORRAT);

// Waschküche: Fliesen 8 px (16 HD), Fuge + Lichtkante, ab und zu ein Glanz
{
  const c0 = X(8), c1 = X(112), r0 = Y(K_CY), r1 = Y(FY);
  for (let x = 8 + 8; x < 112; x += 8) {
    for (let r = r0; r < r1; r++) { s.set(X(x), r, WASCH_D); s.set(X(x) + 1, r, PO[3]); s.set(X(x) - 1, r, PO[2]); }
  }
  for (let y = K_CY + 8; y < FY; y += 8) {
    for (let c = c0; c < c1; c++) { s.set(c, Y(y), WASCH_D); over(s, c, Y(y) + 1, PO[3], [WASCH, PO[2]]); over(s, c, Y(y) - 1, PO[2], [WASCH, PO[3]]); }
  }
  for (let i = 0; i < 14; i++) {
    const tx = 8 + 8 * Math.floor(rnd(i, 81) * 13), ty = K_CY + 8 * Math.floor(rnd(i, 82) * 8);
    const c = X(tx) + 4, r = Y(ty) + 4;
    if (s.get(c, r) !== hex(WASCH)) continue;
    s.set(c, r + 2, 'white').set(c + 1, r + 1, 'white').set(c + 2, r, 'white');
  }
}
// Werkstatt: senkrechte Bretter 10 px (20 HD), Maserung, Astlöcher
{
  const r0 = Y(K_CY), r1 = Y(FY);
  for (let x = 116 + 10; x < 220; x += 10) for (let r = r0; r < r1; r++) { s.set(X(x), r, WERK_D); s.set(X(x) + 1, r, BI[3]); s.set(X(x) + 2, r, 'white'); }
  for (let i = 0; i < 26; i++) {
    const c = X(116) + 4 + Math.floor(rnd(i, 91) * (X(220) - X(116) - 8)), r = r0 + 6 + Math.floor(rnd(i, 92) * (r1 - r0 - 30));
    if (rnd(i, 93) < 0.2) { if (s.get(c, r) === hex(WERK) && s.get(c + 2, r + 1) === hex(WERK)) s.rect(c, r, 3, 2, BI[3]).set(c + 1, r, BI[2]); continue; }
    for (let k = 0; k < 6 + Math.floor(rnd(i, 94) * 16); k++) over(s, c, r + k, BI[3], [WERK]);
  }
}
// Vorratsraum: Punktetapete (Original: Punkte alle 10 px, Reihen versetzt um 5)
for (let y = K_CY + 6; y < FY - 4; y += 10) {
  for (let x = 224 + 6 + (Math.floor(y / 10) % 2) * 5; x < 322 - 2; x += 10) {
    const c = X(x), r = Y(y);
    s.rect(c, r, 2, 2, VORRAT_D).set(c + 1, r + 1, SA[1]);
  }
}
// Schatten unter der Decke in allen Räumen
for (const [x0, x1, c] of raum) overRect(s, X(x0), Y(K_CY), X(x1) - X(x0), 2, c === WASCH ? WASCH_D : c === WERK ? BI[3] : SA[2], null);

// --- Innenwände mit Sturz über dem Durchgang
for (const wx of [112, 220]) {
  const c0 = X(wx), r0 = Y(K_CY), r1 = Y(FY - 32);
  s.rect(c0, r0, 8, r1 - r0, SLAB_D);
  s.rect(c0, r0, 1, r1 - r0, ST[1]).rect(c0 + 7, r0, 1, r1 - r0, ST[1]);
  s.rect(c0 + 1, r0, 1, r1 - r0, SLAB);
  s.rect(c0, r1 - 2, 8, 1, ST[2]).rect(c0, r1 - 1, 8, 1, ST[1]);
  for (let r = r0 + 22; r < r1 - 6; r += 24) s.rect(c0 + 1, r, 6, 1, ST[2]);
  // Schatten der Wand auf den rechten Raum
  overRect(s, c0 + 8, r0, 2, r1 - r0, ST[3], [WERK, VORRAT, BI[3], SA[2], 'white']);
}

// --- Rohre in der Waschküche
{
  const c0 = X(8), c1 = X(112), r = Y(K_CY + 2);
  s.rect(c0, r, c1 - c0, 1, STL[3]).rect(c0, r + 1, c1 - c0, 2, STL[2]).rect(c0, r + 3, c1 - c0, 1, STL[1]);
  s.rect(c0, r, c1 - c0, 1, STL[3]);
  for (let c = c0 + 3; c < c1 - 2; c += 9) s.set(c, r, 'white');
  s.rect(c0, r + 4, c1 - c0, 2, WASCH_D);                                         // Schatten (Original ROHR_D)
  for (let c = c0 + 14; c < c1 - 8; c += 34) s.rect(c, r - 1, 3, 6, STL[1]).rect(c, r - 1, 3, 1, STL[2]);   // Schellen
  const vx = X(100), v0 = r + 3, v1 = Y(K_CY + 22);
  s.rect(vx, v0, 4, v1 - v0, STL[2]).rect(vx, v0, 1, v1 - v0, STL[3]).rect(vx + 1, v0, 1, v1 - v0, 'white').rect(vx + 3, v0, 1, v1 - v0, STL[1]);
  s.rect(vx - 1, v0 + 1, 6, 2, STL[1]).rect(vx - 1, v0 + 1, 6, 1, STL[2]);               // Muffe
  s.rect(vx - 1, v1 - 1, 6, 3, STL[2]).rect(vx - 1, v1 - 1, 6, 1, STL[3]).rect(vx - 1, v1 + 1, 6, 1, STL[1]); // Endkappe
  s.rect(vx + 4, v0 + 3, 1, v1 - v0 - 3, PO[2]).rect(vx + 5, v0 + 3, 1, v1 - v0 - 3, PO[2]);           // Schatten
}

// --- Steinboden ab y 190 (Platten 16 px, Fuge bei y 197)
{
  const y0 = Y(FY);
  s.rect(0, y0, s.w, s.h - y0, SLAB);
  s.rect(0, y0, s.w, 1, ST[2]).rect(0, y0 + 1, s.w, 1, SLAB_D).rect(0, y0 + 2, s.w, 1, ST[4]);
  for (let x = 0; x < K_W; x += 16) s.rect(X(x), y0 + 2, 1, 12, SLAB_D).rect(X(x) + 1, y0 + 3, 1, 11, ST[4]);
  s.rect(0, Y(FY + 7), s.w, 1, SLAB_D).rect(0, Y(FY + 7) + 1, s.w, 1, ST[2]).rect(0, Y(FY + 7) + 2, s.w, 1, ST[3]);
  for (let i = 0; i < 140; i++) {   // Sprenkel im Beton
    const c = Math.floor(rnd(i, 101) * s.w), r = Y(FY + 8) + 2 + Math.floor(rnd(i, 102) * (s.h - Y(FY + 8) - 3));
    over(s, c, r, rnd(i, 103) < 0.6 ? ST[3] : SLAB_D, [SLAB]);
  }
}

// --- Umriss zwischen Beton und Erde (Erde ist Hintergrund, Beton ist Bauwerk)
{
  const beton = new Set([SLAB, SLAB_D, ST[2], ST[3], ST[4]].map(hex));
  const erdeC = new Set(BODEN.map(hex));
  const add = [];
  for (let r = Y(K_GY); r < Y(FY); r++) {
    for (let c = 0; c < s.w; c++) {
      if (!erdeC.has(s.get(c, r))) continue;
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (beton.has(s.get(c + dx, r + dy))) { add.push([c, r]); break; }
    }
  }
  for (const [c, r] of add) s.set(c, r, ST[1]);
}
rand(s, () => null);   // Grasnarbe bleibt ohne Umriss (Natur)

schreibe('ort-keller', 'ausbau:keller', s);
console.log('ort-keller: 1 Frame, ' + s.w + '×' + s.h);
