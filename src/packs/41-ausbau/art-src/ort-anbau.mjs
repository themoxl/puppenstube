// Ortsbild Anbau / Wintergarten (Pack ausbau), HD-Nachbau von anbauHintergrund() und geruest() in ../10-orte.js.
// Start: node src/packs/41-ausbau/art-src/ort-anbau.mjs [--vorschau]
//
// Frame-Name → Herkunft (Bestand, plan/04 H2 Schritt 1)
//   ort.ausbau:anbau          L.backdrop = anbauHintergrund (statisch, Themenfarben gras/grasDunkel/boden/laub),
//                             704×528. Inhalt: Garten (Erde ab y 190, Grasnarbe), Busch + Tulpe bei x 308, Hecke
//                             hinter dem Glas (y 153..174), Brüstung y 174..190 mit Fugen, Terrakotta-Fliesen
//                             y 190..194 (x 6..294), weiße Rahmen: Pfosten alle 48 px ab x 6, Zug- und
//                             Traufbalken y 118..124, Dachsprossen entlang aDach(x) = 96 + |x-150|·28/144, Firstkappe
//                             x 148..153; Glas bleibt durchsichtig (Himmel des Kerns), Glanzstriche wie im Original.
//   ort.ausbau:anbau.geruest  L.backdropDyn → geruest(A, S, 1, 300), solange Anbau 1 nicht gebaut ist (bewegt sich
//                             nicht, hängt nur an S.ext.ausbau.gebaut[0]). Teilbild logisch x 16..284, y 100..190,
//                             Slice mit Pivot unten links = logischer Punkt (16, 190).
//   (kein .nacht)             L.night = nacht(...) bleibt Code (Glashaus-Form), zeigt nichts anderes.
// Geometrie: A_W 300, A_RID 96, A_EAVE 124, A_MID 150, A_X0 6, A_X1 294, Boden FY 190, walk [12, 288],
// Raum wintergarten x 6..294 y 96..190, isOutdoor außerhalb x 6..294 oder über aDach(x) - 2.
import { RAMPS } from '../../../../tools/pixel/lib.mjs';
import { B, FY, X, Y, R, ort, rnd, over, overRect, rand, umrissAus, hex, garten, busch, geruest, GERUEST_X0, GERUEST_Y0, schreibe } from './_ort.mjs';

const A_W = 300, A_RID = 96, A_EAVE = 124, A_MID = 150, A_X0 = 6, A_X1 = 294;
const aDach = (x) => A_RID + (Math.abs(x - A_MID) * (A_EAVE - A_RID)) / (A_MID - A_X0);
const PO = RAMPS.porcelain, ST = RAMPS.steel, BI = RAMPS.birch, BR = RAMPS.brick, GR = RAMPS.green;
const RAHMEN = 'white', RAHMEN_D = ST[3], RAHMEN_U = PO[0];
const WAND = 'wallOut';

const s = ort(B);

// --- Garten
garten(s);
busch(s, A_X1 + 14);

// --- Hecke hinter dem Glas (hell und leise, nicht themenabhängig wie im Original)
{
  const c0 = X(A_X0), c1 = X(A_X1), r0 = Y(156), r1 = Y(174);
  // Körper und Wölbungen oben in einem Ton, die Wölbungen mit dunklerem Rand (Original: dunklere Buckel)
  const hecke = new (s.constructor)(s.w, s.h);
  hecke.rect(c0, r0, c1 - c0, r1 - r0, GR[4]);
  for (let x = A_X0 + 4; x < A_X1 - 4; x += 9) hecke.ellipse(X(x) + 7, Y(155) + 2, 7.5, 5, GR[4]);
  hecke.outline(GR[3]);
  for (let x = A_X0 + 4; x < A_X1 - 4; x += 9) {
    const cx = X(x) + 7, cy = Y(155) + 2;
    for (let a = 0.15; a < 1.45; a += 0.05) over(hecke, Math.round(cx + Math.cos(a) * 6.5), Math.round(cy + Math.sin(a) * 4.5), GR[3], [GR[4]]);
    hecke.rect(cx - 4, cy - 4, 4, 1, 'white').set(cx - 5, cy - 3, 'white');   // Licht oben links
  }
  for (let c = 0; c < s.w; c++) for (let r = r0 - 14; r < r1 + 2; r++) {
    const v = hecke.get(c, r);
    if (v && (r < r1 || c < c0 || c >= c1)) { if (c >= c0 && c < c1) s.set(c, r, v); }
  }
  // Blattbüschel im Heckenkörper
  for (let i = 0; i < 90; i++) {
    const c = c0 + 2 + Math.floor(rnd(i, 201) * (c1 - c0 - 6)), r = r0 + 4 + Math.floor(rnd(i, 202) * (r1 - r0 - 8));
    over(s, c, r, GR[3], [GR[4]]); over(s, c + 1, r - 1, GR[3], [GR[4]]); over(s, c + 2, r, GR[3], [GR[4]]);
  }
  s.rect(c0, r1 - 2, c1 - c0, 2, GR[3]);
}

// --- Brüstung y 174..190: Abdeckung, Mauerfugen (Original: senkrechte Fugen alle 12 px, Reihen versetzt)
{
  const c0 = X(A_X0), c1 = X(A_X1), r0 = Y(174), r1 = Y(FY);
  s.rect(c0, r0, c1 - c0, r1 - r0, WAND);
  s.rect(c0, r0, c1 - c0, 1, BI[1]).rect(c0, r0 + 1, c1 - c0, 1, BI[4]).rect(c0, r0 + 2, c1 - c0, 1, BI[2]);
  for (const y of [178, 183, 188]) s.rect(c0, Y(y) - 1, c1 - c0, 1, BI[3]);
  for (let y = 178; y < FY; y += 5) {
    for (let x = A_X0 + (Math.floor(y / 5) % 2) * 6; x < A_X1; x += 12) {
      const c = X(x), r = Y(y);
      for (let k = 0; k < 8 && r + k < r1; k++) { s.set(c, r + k, BI[2]); s.set(c + 1, r + k, BI[4]); }
    }
  }
  s.rect(c0, r1 - 1, c1 - c0, 1, BI[2]);
}

// --- Terrakotta-Fliesen y 190..194
{
  const c0 = X(A_X0), c1 = X(A_X1), r0 = Y(FY);
  s.rect(c0, r0, c1 - c0, 8, BR[3]);
  s.rect(c0, r0, c1 - c0, 1, BR[4]).rect(c0, r0 + 7, c1 - c0, 1, BR[1]);
  for (let x = A_X0 + 8; x < A_X1; x += 10) s.rect(X(x), r0 + 1, 1, 6, BR[1]).rect(X(x) + 1, r0 + 1, 1, 6, BR[4]);
  s.rect(c0 - 1, r0, 1, 8, BR[0]).rect(c1, r0, 1, 8, BR[0]);
}

// --- Rahmen: Pfosten, Zug- und Traufbalken, Dachsprossen, Firstkappe (alles weiß, Schatten rechts/unten)
const rahmen = [];   // Rechtecke der Rahmenteile (für den Umriss)
for (let x = A_X0; x <= A_X1; x += 48) {
  const top = Math.round(aDach(x)), c = X(x - 1), r0 = Y(top), r1 = Y(FY);
  s.rect(c, r0, 6, r1 - r0, RAHMEN);
  s.rect(c + 4, r0, 2, r1 - r0, RAHMEN_D);
  s.rect(c, r0, 1, r1 - r0, PO[4]);
}
{
  const c0 = X(A_X0 - 1), c1 = X(A_X1 + 2);
  s.rect(c0, Y(118), c1 - c0, Y(124) - Y(118), RAHMEN);
  s.rect(c0, Y(118), c1 - c0, 1, PO[4]);
  s.rect(c0, Y(120), c1 - c0, 2, RAHMEN_D);
  s.rect(c0, Y(121), c1 - c0, 1, PO[4]);
  s.rect(c0, Y(124) - 1, c1 - c0, 1, RAHMEN_D);
}
// Dachsprossen: glatte Schräge, 6 HD dick (Original: 4-px-Treppe, 3 px dick)
for (let c = X(A_X0 - 2); c < X(A_X1 + 2); c++) {
  const xl = (c + 0.5) / 2, top = Y(aDach(xl) - 1);
  s.rect(c, top, 1, 6, RAHMEN);
  s.set(c, top, PO[4]).set(c, top + 5, RAHMEN_D).set(c, top + 4, RAHMEN_D);
}
{
  const c0 = X(A_MID - 2), r0 = Y(A_RID - 3);
  s.rect(c0, r0, 10, 6, RAHMEN_D).rect(c0, r0, 10, 1, PO[4]).rect(c0 + 8, r0 + 1, 2, 5, ST[2]);
}

// --- Umriss der Rahmen gegen Himmel und Glas (kühles Grau), dann Glanzstriche im Glas
rand(s, (c) => ([RAHMEN, RAHMEN_D, PO[4], ST[2]].some((k) => hex(k) === c) ? RAHMEN_U : null), { y1: Y(FY) });
for (let x = A_X0 + 12; x < A_X1; x += 48) {
  const c = X(x), r = Y(132) + 1;
  for (let k = 0; k < 6; k++) s.set(c + k, r - k, 'white');
  for (let k = 0; k < 3; k++) s.set(c + 4 + k, r + 1 - k, 'white');
}
for (let x = A_X0 + 30; x < A_X1 - 20; x += 96) {   // ein paar Glanzpunkte im Dachglas
  const c = X(x), r = Y(aDach(x) + 9);
  s.set(c, r, 'white').set(c + 1, r - 1, 'white').set(c + 2, r - 2, 'white');
}

// --- Gerüst als Teilbild (backdropDyn)
const g = geruest(A_W);

schreibe('ort-anbau', 'ausbau:anbau', s, [
  { name: 'geruest', sprite: g, pivot: { x: 0, y: g.h }, at: [X(GERUEST_X0), Y(GERUEST_Y0)] },
]);
console.log('ort-anbau: 2 Frames, ' + s.w + '×' + s.h + ' + Gerüst ' + g.w + '×' + g.h);
