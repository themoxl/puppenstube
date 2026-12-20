// Ortsbild Dachboden (Pack ausbau), HD-Nachbau von dachbodenHintergrund() in ../10-orte.js.
// Start: node src/packs/41-ausbau/art-src/ort-dachboden.mjs [--vorschau]
//
// Frame-Name → Herkunft (Bestand, plan/04 H2 Schritt 1)
//   ort.ausbau:dachboden   L.backdrop = dachbodenHintergrund (statisch, liest nur Themenfarbe 'dach'),
//                          704×528 (L.width 352 = PS.FIT_W, Höhe 2·PS.MAX_H). Inhalt: Hauswand außen unter der
//                          Traufe, Dach im Schnitt (Ziegelreihen, Firstkappe), Sparren, Bretterwand innen mit Fugen,
//                          Kniestöcke x 7..10 / 310..313, Kehlbalken y 112..118 (x 72..248), Stützen x 98 / 222,
//                          Wimpelkette y 119..123 (Lücke bei x 146..172 für die Glühbirne), Dielenboden ab y 190,
//                          darunter Deckenbalken und Hauswand mit Leisten.
//   (kein .nacht)          L.night = nacht(...) bleibt Code (Zimmer folgt der Dachform), zeigt nichts anderes.
//   (kein backdropDyn)     Der Dachboden hat nichts Bewegtes.
// Geometrie: D_RY 58, D_EY 154, D_MID 160, D_K0 10, D_K1 310, dHalb(y) = 8 + (y-58)·142/96, Boden FY 190,
// walk [16, 304], Raum dachkammer x 10..310 y 54..190. Himmel außerhalb des Daches durchsichtig.
import { RAMPS } from '../../../../tools/pixel/lib.mjs';
import { B, FY, X, Y, ly, R, ort, rnd, over, overRect, rand, umrissAus, hex, DACH, schreibe } from './_ort.mjs';

const D_RY = 58, D_EY = 154, D_MID = 160, D_K0 = 10, D_K1 = 310;
const dHalb = (y) => 8 + ((y - D_RY) * (D_MID - D_K0 - 8)) / (D_EY - D_RY);
const WD = RAMPS.wood, BI = RAMPS.birch;
const BRETT = 'wallOut', WAND = 'wallOut';
const WIMPEL = [RAMPS.red, RAMPS.yellow, RAMPS.blue, RAMPS.green, RAMPS.pink];

const s = ort(B);
const M = X(D_MID);   // Mitte in HD (320)

// --- Hauswand außen unter der Traufe (links bis x 7, rechts ab x 313)
R(s, 0, D_EY, D_K0 - 3, FY - D_EY, WAND);
R(s, D_K1 + 3, D_EY, B - D_K1 - 3, FY - D_EY, WAND);

// --- Dach im Schnitt, Sparren und Bretterwand, Zeile für Zeile (glatte Schräge statt 2-px-Treppe)
const innen = [];   // je HD-Zeile: [links, rechts) der Bretterwand
for (let r = Y(50); r < Y(D_EY); r++) {
  const y = ly(r), t = dHalb(y);
  const a = Math.max(12, t + 11);
  const xl = Math.round(M - 2 * a), xr = Math.round(M + 2 * a);
  // Ziegelreihen: alle 8 HD-Zeilen ein Schattenstrich, darunter eine Lichtzeile (Original: 4-px-Bänder)
  const rr = (((r - Y(D_RY)) % 8) + 8) % 8;
  const band = Math.floor((r - Y(D_RY)) / 8);
  const base = rr === 0 ? DACH[1] : rr === 1 ? DACH[3] : DACH[2];
  s.rect(xl, r, xr - xl, 1, base);
  // Ziegelstöße in jeder Reihe, versetzt
  if (rr >= 2 && rr <= 6) {
    const off = band % 2 ? 5 : 0;
    for (let x = xl + 3 + off; x < xr - 3; x += 10) if (Math.abs(x - M) > 2 * Math.max(0, t + 3) + 2) s.set(x, r, DACH[1]);
  }
  // Oberseite im Licht (2 px an der Außenkante)
  s.rect(xl, r, 2, 1, rr === 0 ? DACH[2] : DACH[3]).rect(xr - 2, r, 2, 1, rr === 0 ? DACH[2] : DACH[3]);
  if (y < D_RY) { innen.push(null); continue; }
  const sp = t + 3;
  const sl = Math.round(M - 2 * sp), sr = Math.round(M + 2 * sp);
  const hl = Math.round(M - 2 * t), hr = Math.round(M + 2 * t);
  // Sparren: Fuge zum Dach, Lichtkante, Holz, Umriss zur Wand
  s.rect(sl, r, sr - sl, 1, WD[1]);
  s.set(sl, r, WD[0]).set(sr - 1, r, WD[0]);
  s.set(sl + 1, r, WD[2]).set(sr - 2, r, WD[2]);
  s.set(hl - 1, r, WD[0]).set(hr, r, WD[0]);
  s.rect(hl, r, hr - hl, 1, BRETT);
  innen.push([hl, hr]);
}

// --- Kniestock: Bretterwand unter der Traufe, Pfosten links und rechts
R(s, D_K0, D_EY, D_K1 - D_K0, FY - D_EY, BRETT);
for (const px of [D_K0 - 3, D_K1]) {
  const x0 = X(px), y0 = Y(D_EY), y1 = Y(FY);
  s.rect(x0, y0, 6, y1 - y0, WD[1]);
  s.rect(x0, y0, 1, y1 - y0, WD[0]).rect(x0 + 5, y0, 1, y1 - y0, WD[0]);
  s.rect(x0 + 1, y0, 1, y1 - y0, WD[2]);
}

// --- Schatten der Sparren auf den Brettern (links 2 px, rechts 1 px: Licht von oben links)
const wandFarben = [BRETT];
for (let r = Y(D_RY); r < Y(D_EY); r++) {
  const e = innen[r - Y(50)];
  if (!e) continue;
  overRect(s, e[0], r, 2, 1, BI[3], wandFarben);
  over(s, e[1] - 1, r, BI[3], wandFarben);
}
// Schatten unter der Firstkappe
overRect(s, M - 16, Y(D_RY), 32, 2, BI[3], wandFarben);

// --- Fugen der Bretter (alle 12 px ab x 16), Maserung und Astlöcher
for (let x = 16; x < D_K1; x += 12) {
  const d = Math.abs(x - D_MID);
  const top = Math.round(d <= 8 ? D_RY : Math.min(D_EY, D_RY + ((d - 8) * (D_EY - D_RY)) / (D_MID - D_K0 - 8)));
  const c = X(x);
  for (let r = Y(top + 1); r < Y(FY); r++) {
    over(s, c, r, BI[2], [BRETT, BI[3]]);
    over(s, c + 1, r, BI[3], [BRETT]);
    over(s, c + 2, r, BI[4], [BRETT]);
  }
}
for (let i = 0; i < 60; i++) {
  const x = X(D_K0) + 4 + Math.floor(rnd(i, 41) * (X(D_K1) - X(D_K0) - 8));
  const y0 = Y(D_RY) + Math.floor(rnd(i, 42) * (Y(FY) - Y(D_RY) - 20));
  const len = 6 + Math.floor(rnd(i, 43) * 18);
  if (rnd(i, 44) < 0.2) {   // Astloch
    if ([[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]].every(([dx, dy]) => s.get(x + dx, y0 + dy) === hex(BRETT))) {
      s.rect(x, y0, 3, 2, BI[3]).set(x + 1, y0, BI[2]).set(x + 1, y0 + 1, BI[2]);
    }
    continue;
  }
  for (let k = 0; k < len; k++) over(s, x, y0 + k, BI[3], [BRETT]);
}

// --- Kehlbalken y 112..118 und zwei Stützen
const kb = Math.round(dHalb(112));
{
  const x0 = X(D_MID - kb), x1 = X(D_MID + kb), y0 = Y(112), y1 = Y(118);
  // Stützen zuerst (der Balken liegt darüber)
  for (const px of [98, 222]) {
    const c = X(px), top = y1, bot = Y(FY);
    s.rect(c, top, 8, bot - top, WD[2]);
    s.rect(c, top, 1, bot - top, WD[0]).rect(c + 7, top, 1, bot - top, WD[0]);
    s.rect(c + 1, top, 2, bot - top, WD[3]).rect(c + 6, top, 1, bot - top, WD[1]);
    for (let r = top + 10; r < bot - 6; r += 23) s.rect(c + 3, r, 1, 6, WD[1]).set(c + 4, r + 5, WD[3]);   // Maserung
    overRect(s, c + 8, top, 2, bot - top, BI[3], [BRETT, BI[2], BI[4]]);                              // Schatten rechts
  }
  s.rect(x0, y0, x1 - x0, y1 - y0, WD[2]);
  s.rect(x0, y0, x1 - x0, 1, WD[0]).rect(x0, y1 - 1, x1 - x0, 1, WD[0]);
  s.rect(x0, y0, 1, y1 - y0, WD[0]).rect(x1 - 1, y0, 1, y1 - y0, WD[0]);
  s.rect(x0 + 1, y0 + 1, x1 - x0 - 2, 2, WD[3]).set(x0 + 2, y0 + 1, WD[4]);
  s.rect(x0 + 1, y1 - 3, x1 - x0 - 2, 2, WD[1]);
  for (let x = x0 + 12; x < x1 - 20; x += 46) s.rect(x, y0 + 5, 14, 1, WD[1]).rect(x + 18, y0 + 6, 9, 1, WD[3]);   // Maserung
  for (const px of [98, 222]) s.set(X(px) + 3, y0 + 7, WD[0]).set(X(px) + 4, y0 + 7, WD[1]);                    // Holznagel
  overRect(s, x0 + 2, y1, x1 - x0 - 2, 2, BI[3], [BRETT, BI[2], BI[4]]);                                         // Schatten
}

// --- Wimpelkette unter dem Balken (Schnur mit leichtem Durchhang, Wimpel wie im Original)
{
  const wimpel = [];
  for (let x = D_MID - kb + 10, k = 0; x < D_MID + kb - 10; x += 18) {
    if (x > 146 && x < 172) continue;
    wimpel.push([x, WIMPEL[k++ % WIMPEL.length]]);
  }
  const ry = Y(119) - 1;
  for (let i = 0; i + 1 < wimpel.length; i++) {
    const a = X(wimpel[i][0]) + 5, b = X(wimpel[i + 1][0]) + 5;
    if (b - a > 60) continue;   // keine Schnur über die Glühbirne
    for (let x = a; x <= b; x++) {
      const t = (x - a) / (b - a), sag = Math.round(Math.sin(t * Math.PI) * 2);
      s.set(x, ry + sag, 'cream0');
    }
  }
  for (const [x, ramp] of wimpel) {
    const x0 = X(x), y0 = Y(119);
    s.part((p) => {
      p.poly([[x0, y0], [x0 + 10, y0], [x0 + 5, y0 + 8]], ramp[2]);
      p.rect(x0, y0, 10, 1, ramp[2]);
      for (let j = 0; j < 7; j++) p.set(x0 + 1 + Math.floor(j / 2), y0 + j, ramp[3]);
      p.set(x0 + 1, y0, ramp[4]);
      for (let j = 1; j < 6; j++) over(p, x0 + 9 - Math.floor(j / 2), y0 + j - 1, ramp[1]);
    }, ramp[0]);
  }
}

// --- Dielenboden, Deckenbalken, Hauswand darunter
{
  const y0 = Y(FY);
  s.rect(0, y0, s.w, 10, WD[2]);
  s.rect(0, y0, s.w, 1, WD[4]).rect(0, y0 + 1, s.w, 1, WD[3]);
  for (let x = 6; x < B; x += 24) {
    const c = X(x + (Math.floor(x / 24) % 2 ? 12 : 0));
    s.rect(c, y0 + 2, 1, 8, WD[1]).rect(c + 1, y0 + 2, 1, 8, WD[3]);
  }
  for (let x = 0; x < s.w; x += 13) if (rnd(x, 51) < 0.5) s.rect(x + 3, y0 + 4 + Math.floor(rnd(x, 52) * 4), 5 + Math.floor(rnd(x, 53) * 6), 1, WD[1]);
  s.rect(0, y0 + 10, s.w, 6, WD[1]);
  s.rect(0, y0 + 10, s.w, 1, WD[0]).rect(0, y0 + 15, s.w, 1, WD[0]);
  s.rect(0, y0 + 11, s.w, 1, WD[2]);
  R(s, 0, FY + 8, B, 216 - FY - 8, WAND);
  s.rect(0, Y(FY + 8), s.w, 2, BI[3]);                       // Schatten unter dem Balken
  for (let x = 0; x < B; x += 40) {                           // Leisten (Original: WAND_D 14×2)
    const c = X(x + 8), r = Y(FY + 12);
    s.rect(c, r, 28, 4, BI[2]).rect(c, r, 28, 1, BI[1]).rect(c, r + 4, 28, 1, BI[4]);
  }
}

// --- Hauswand außen: feine Stülpschalung, Schatten unter der Traufe, Lichtkante oben, wo Himmel darüber ist
const aussen = (c) => c < X(D_K0 - 3) || c >= X(D_K1 + 3);
for (let c = 0; c < s.w; c++) {
  if (!aussen(c)) continue;
  for (let r = Y(D_EY) + 8; r < Y(FY); r += 8) over(s, c, r, BI[3], [WAND]);
}
for (let c = 0; c < s.w; c++) {
  const r = Y(D_EY);
  if (!aussen(c) || s.get(c, r) !== hex(WAND)) continue;
  const oben = s.get(c, r - 1);
  if (oben && DACH.some((d) => hex(d) === oben)) {
    s.set(c, r, BI[2]).set(c, r + 1, BI[3]);
    if ((c + r) % 2) s.set(c, r + 2, BI[3]);
  } else s.set(c, r, BI[4]);
}

// --- Umriss gegen den Himmel: Dach dunkelrot, Wand im dunklen Birkenton
rand(s, umrissAus([DACH, BI, WD]));

schreibe('ort-dachboden', 'ausbau:dachboden', s);
console.log('ort-dachboden: 1 Frame, ' + s.w + '×' + s.h);
