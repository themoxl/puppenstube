// HD-Sprites für das Pack „Planschen & Schaumbad“ (wasserspass), plan/04 H2 Teil 1 (nur Grafik).
// Start: node src/packs/15-wasserspass/art-src/wasserspass.mjs [--vorschau]
// Schreibt ../art/wasserspass.png + wasserspass.json (Aseprite „hash“). Vorschau nach %TEMP%/puppenstube-pixel/.
//
// Hinweis Doppelpunkt: sheet.mjs lässt ':' im Frame-Namen (noch) nicht zu, plan/04 §2.3 verlangt aber den
// Typnamen samt Präfix (z. B. 'wasserspass:becken'). Der Generator benutzt darum intern '__' und ersetzt es
// nach dem Schreiben im JSON durch ':'. Kein anderer Name enthält '__'.
//
// Pivot-Hinweis: sheet.mjs schreibt jeden Pivot als Slice mit dem Frame-Namen (keys[].pivot). Für Hand-Dinge
// (item.*) ist dieser Pivot der Griff (§2.4 „griff“), für alles andere der Anker (§2.4 „anchor“).
//
// ------------------------------------------------------------------------------------------------------
// Bestand (src/packs/15-wasserspass.js) → Frame-Name (Größe in HD-px, Pivot falls nicht unten links)
// ------------------------------------------------------------------------------------------------------
// Typen (draw(x, y, w, h, s, S, o)):
//   wasserspass:becken 34×10, drawBecken: s.wasser (0..1) → leer (≤ 0,05), halb (≤ 0,5), voll; Wellen
//     floor(S.time·2) % 4 (2 Hz); s.wiggle → zwei Spritzer (bleibt Code-Overlay mit p.wasserspass:tropfen).
//       wasserspass:becken.leer                              68×20
//       wasserspass:becken.halb.0-3   (Tag, 500 ms)          68×20
//       wasserspass:becken.voll.0-3   (Tag, 500 ms)          68×20   (thumbBecken = voll.0)
//   wasserspass:rasensprenger 10×10, drawSprenger: s.on → Düsen floor(S.time·4) % 2, Wasserbögen
//     (6 Tropfen je Seite auf Parabeln, Schwingen sin(S.time·1,3) fest auf 0,85), Sprühpunkt oben.
//       wasserspass:rasensprenger.aus                        20×20
//       wasserspass:rasensprenger.an.0-3 (Tag, 40 ms)        120×50, Pivot (50, 50): Bögen ragen über
//   wasserspass:wasserrutsche 44×8, drawRutsche: statisch; s.glanz → Glitzer läuft 1,2 s entlang
//     (Code-Overlay mit p.wasserspass:glitzer).
//       wasserspass:wasserrutsche                            88×16   (thumbRutsche = dasselbe Bild)
//   wasserspass:liegestuhl 22×12, drawLiege: s.zu → zusammengeklappt.
//       wasserspass:liegestuhl.offen / .zu                   44×24
//   wasserspass:sonnenschirm 20×28, drawSchirm: S.time < s.dreh → Bahnen drehen (floor(S.time·6) % 5);
//     Spitze 1 px über dem Rechteck.
//       wasserspass:sonnenschirm                             40×58, Pivot (0, 58)
//       wasserspass:sonnenschirm.dreh.0-4 (Tag, 167 ms)      40×58, Pivot (0, 58)
//   wasserspass:wanne 34×14, drawWanne: Hahn ragt 6 px hoch; voll = s.on || besetzt; s.farbe 0..3
//     (klar, rosa, lila, mint); s.schaum 0..3 (Schaumberg, besetzt → Mitte frei = BERG_FREI);
//     s.on && !besetzt → Wasserstrahl; aufsteigende Bläschen und Bomben-Sprudel (Code, Partikel-Frames);
//     s.ente → Ente schwimmt (Wippen ±1 px per Code). Alle Wannen-Frames gleich groß, gleicher Pivot,
//     damit das Overlay sie an derselben Stelle stapelt (Reihenfolge: Grund, Strahl, Schaum, Ente).
//       wasserspass:wanne.leer                               68×48, Pivot (0, 48)
//       wasserspass:wanne.voll.klar / .rosa / .lila / .mint  68×48, Pivot (0, 48)
//       wasserspass:wanne.strahl.0-1 (Tag, 120 ms)           68×48, Pivot (0, 48)   (Overlay)
//       wasserspass:wanne.schaum1 / schaum2 / schaum3        68×48, Pivot (0, 48)   (Overlay, BERG)
//       wasserspass:wanne.schaum1.frei / 2.frei / 3.frei     68×48, Pivot (0, 48)   (Overlay, BERG_FREI)
//       wasserspass:wanne.ente                               68×48, Pivot (0, 48)   (Overlay)
//   wasserspass:quietscheente 10×10, drawEnte: s.wiggle → zwei Tropfen darüber.
//       wasserspass:quietscheente                            20×20
//       wasserspass:quietscheente.wackel                     20×26, Pivot (0, 26)
//   wasserspass:badebombe 10×10, drawBomben: s.wiggle → Bläschen steigen (floor(S.time·8) % 3).
//       wasserspass:badebombe                                20×20
//       wasserspass:badebombe.wackel.0-2 (Tag, 125 ms)       20×26, Pivot (0, 26)
//   wasserspass:schaumbad 10×12, drawFlasche: s.wiggle → Schaum steigt (floor(S.time·8) % 3).
//       wasserspass:schaumbad                                20×24
//       wasserspass:schaumbad.wackel.0-2 (Tag, 125 ms)       20×34, Pivot (0, 34)
// Hand-Dinge (items.draw an F.handR, Pivot = Griff = Handpunkt, nach rechts gezeichnet):
//       item.wasserspass:quietscheente  (handEnte)           10×10, Pivot (2, 10)
//       item.wasserspass:badebombe      (handBombe)          6×6,   Pivot (2, 6)
//       item.wasserspass:schaumbad      (handFlasche)        6×12,  Pivot (2, 12)
// Partikel (particles):
//       p.wasserspass:tropfen      (X_TROPFEN 1×2)           4×6, Pivot (1, 1)
//       p.wasserspass:schaum       (X_SCHAUM 3×2 ab x−1)     6×5, Pivot (2, 0)
//       p.wasserspass:sprudel.0-2  (X_SPRUDEL, p.color = BOMBE_F rosa/lila/mint) 4×4, Pivot (0, 0)
//       p.wasserspass:blase        (Wannen-Bläschen aus drawWanne, für das Overlay) 4×4, Pivot (0, 0)
//       p.wasserspass:glitzer      (Rutschen-Glitzer aus drawRutsche, für das Overlay) 7×7, Pivot (3, 3)
// Symbole (icons):
//       icon.wasserspass:tropfen   (I_TROPFEN, Miteinander-Rad) 14×14
// Posen mit draw/overlay: nur wasserspass:baden (drawBaden: Schultern + Kopf aus dem Kern + Schaumfrisur).
//       pose.wasserspass:baden.k8 / k9 / k10                 16×28, Pivot (8, 28) = Fußpunkt (F.x, F.y);
//         Schultern 8×3 bei y − 14 (Wippen per Code); Haut in RAMPS.skin (Umfärben wie Kopf).
//       Schaumfrisur dazu: fig.kopf.<k>.wasserspass:schaum.<v> (siehe unten), an (hx + hw/2, hy) des Badekopfs.
// charLayers (Figurenteile, Pivot = Bezugspunkt aus F):
//   wasserspass:mantel (z koerper, drawMantel): Rumpf + Saum (lang = min(3, lh − 1), sitzend 0),
//     Kragen in Haut. Pivot = (F.bx, F.bodyTop).
//       fig.rumpf.<b6x3|b6x4|b7x5|b8x7|b8x8>.wasserspass:mantel        2(bw+2) × 2(bh+2+lang), Pivot (2, 2)
//       fig.rumpf.<b>.wasserspass:mantel.sitz                            2(bw+2) × 2(bh+2),      Pivot (2, 2)
//   wasserspass:aermel (z arme, drawAermel): je Seite unten (Arm 0) oder oben (Arm 1–3).
//       fig.arm.<b>.wasserspass:aermel.<0|1>.<l|r>        2(bw+8) × 2(bh+5), Pivot (8, 10) = (F.bx, F.bodyTop)
//   wasserspass:kopfschmuck (z ueber, sprite = kopfschmuckBild, Rückfall drawKopfschmuck): Handtuchturban
//     (mantel > 0) oder Schaumfrisur (0 Turm, 1 Hörnchen, 2 Krone, 3 Wolke). Pivot = Kopfmitte oben
//     (hx + hw/2, headTop), hx = F.x − floor(hw/2), wie alle Kopfteile, die der Kern setzt (plan/04 §6.2, hd-int);
//     nach rechts gezeichnet, bei dir < 0 spiegelt der Kern um die Kopfmitte (Rand links = rechts).
//       fig.kopf.<k8|k9|k10>.wasserspass:turban           2(hw+2) × 14,  Pivot (2 + hw, 10)
//       fig.kopf.<k>.wasserspass:schaum.0-3               2(hw+8) × 24,  Pivot (8 + hw, 24)
// Nicht im Pack: Orte/Kulissen, Tierarten, Gesichter, Frisuren (looks), Nacht-Varianten (nichts leuchtet).
// Bleibt Code (plan/04 §1): Spritzer am Becken (s.wiggle), Glitzer-Lauf der Rutsche, Bläschen und Sprudel
// über der Wanne, Wippen der Ente, Partikel-Bewegung.
// ------------------------------------------------------------------------------------------------------
import { Sprite, RAMPS, hd, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const COLON = '__';
const T = (n) => 'wasserspass' + COLON + n;   // Typ-, Item-, Partikel-Name mit Präfix

// ---------------------------------------------------------------- Farben (nur PAL/RAMPS)
const BLUE = RAMPS.blue, WAT = RAMPS.water, YEL = RAMPS.yellow, RED = RAMPS.red, WOOD = RAMPS.wood;
const STEEL = RAMPS.steel, POR = RAMPS.porcelain, GOLD = RAMPS.gold, PINK = RAMPS.pink, TEAL = RAMPS.teal;
const LIL = RAMPS.lilac, LAV = RAMPS.lavender, ORA = RAMPS.orange, GLASS = RAMPS.glass, CREAM = RAMPS.cream;
const SKIN = RAMPS.skin, SKY = RAMPS.sky, LAMP = RAMPS.lamp;
const WHITE = '#ffffff';
const STRIPE = [CREAM[0], CREAM[1], CREAM[3], WHITE, WHITE];          // weiße Stoffstreifen (STOFF_L)
const FOAM = [POR[0], GLASS[2], GLASS[3], WHITE, WHITE];              // Schaum: Umriss, tief, Schatten, Grund
const ROBE = [BLUE[0], BLUE[3], BLUE[4], GLASS[3], WHITE];            // Bademantel
// Wannenwasser: [dunkel, Grund, hell] je Farbe (klar, rosa, lila, mint wie WANNE_W)
const WANNE_W = {
  klar: [WAT[2], WAT[3], WAT[4]],
  rosa: [PINK[2], PINK[3], PINK[4]],
  lila: [LAV[1], LAV[2], LAV[3]],
  mint: [TEAL[2], TEAL[3], TEAL[4]],
};
const BOMBE_F = [PINK, LIL, TEAL];                                    // rosa, lila, mint

// ---------------------------------------------------------------- kleine Helfer
/** Maske (Sprite mit beliebiger Farbe) → Abfrage. */
const maskOf = (m) => (x, y) => m.get(x, y) !== null;

/** Stoff mit Streifen: je Pixel der Maske Rampe A oder B (stripeFn), Licht oben, Schatten unten/rechts. */
function stripedFabric(p, mask, stripeFn, A, B) {
  const M = maskOf(mask);
  for (let y = 0; y < mask.h; y++) for (let x = 0; x < mask.w; x++) {
    if (!M(x, y)) continue;
    const R = stripeFn(x, y) ? B : A;
    let i = 2;
    if (!M(x, y + 1) || !M(x + 1, y)) i = 1;
    else if (!M(x, y - 1) || !M(x - 1, y)) i = 3;
    p.set(x, y, R[i]);
  }
}

/** Schaumbausch: weiße Ellipse mit kühlem Halbmond unten rechts. */
function foamBlob(p, cx, cy, rx, ry) {
  p.ellipse(cx, cy, rx, ry, FOAM[2]);
  p.ellipse(cx - 0.8, cy - 0.9, Math.max(0.8, rx - 1), Math.max(0.6, ry - 1), FOAM[3]);
}

/** Schaum-Teil mit Umriss; Umrisspixel ab Zeile cutY (Wasser/Kopf) werden entfernt. */
function foamPart(s, draw, cutY = Infinity, deep = true) {
  const p = new Sprite(s.w, s.h);
  draw(p);
  if (deep) {   // tiefste Stellen unten rechts
    const M = (x, y) => p.get(x, y) !== null;
    const out = [];
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      if (M(x, y) && !M(x, y + 1) && !M(x + 1, y) && p.get(x, y) === FOAM[2]) out.push([x, y]);
    }
    for (const [x, y] of out) p.set(x, y, FOAM[1]);
  }
  p.outline(FOAM[0]);
  for (let y = Math.max(0, cutY); y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.get(x, y) === FOAM[0]) p.set(x, y, null);
  s.blit(p);
}

/** Kleiner Wassertropfen 2×3 (für Bögen und Spritzer). */
function drop(s, x, y) {
  s.set(x, y, WAT[4]).set(x + 1, y, WAT[3]);
  s.set(x, y + 1, WAT[3]).set(x + 1, y + 1, WAT[2]);
  s.set(x, y + 2, WAT[2]).set(x + 1, y + 2, WAT[1]);
}

/** Sprite in eine größere Leinwand setzen (für Frames mit Überhang). */
function pad(src, w, h, ox, oy) {
  const s = new Sprite(w, h);
  s.blit(src, ox, oy);
  return s;
}

// ---------------------------------------------------------------- Planschbecken 34×10
function fisch(s, x, y, R) {
  s.ascii([
    'a...bbbb..',
    'aa.bccccb.',
    '.abbcccebn',
    'aa.bbbbbb.',
    'a...dddd..',
  ], { a: R[1], b: R[2], c: R[3], d: R[1], e: 'eye', n: R[1] }, x, y);
}

function becken(level, k) {
  const s = hd(34, 10);
  // hinterer Ring (hinter dem Wasser)
  s.rrect(6, 0, 56, 4, BLUE[0], 1);
  s.rect(7, 1, 54, 1, BLUE[3]).rect(7, 2, 54, 1, BLUE[2]);
  // Innenraum: leer = heller Boden, halb = niedriges Wasser, voll = Wasser bis an den Ring
  if (level === 'leer') {
    s.rect(4, 4, 60, 1, BLUE[3]).rect(4, 5, 60, 1, BLUE[4]);
  } else {
    const top = level === 'voll' ? 2 : 4;
    s.rect(4, top, 60, 6 - top, WAT[2]);
    s.rect(4, top, 60, 1, WAT[3]);
    if (level === 'voll') s.rect(4, top + 1, 60, 1, WAT[3]);
    // Wellen: zwei Glanzstriche, die wandern (x+5+k·5 und x+25−k·3 im Original)
    for (const gx of [10 + k * 10, 50 - k * 6]) {
      s.rect(gx, top, 5, 1, WAT[4]).set(gx + 1, top, WHITE);
      s.rect(gx + 2, top + 1, 2, 1, WAT[3]);
    }
  }
  // vorderer Luftring und Wand
  s.rrect(0, 6, 68, 14, BLUE[0], 2);
  s.rrect(1, 7, 66, 12, BLUE[4], 1);
  s.rect(2, 7, 64, 1, BLUE[3]);
  s.rect(1, 8, 66, 1, BLUE[4]);
  s.rect(1, 9, 66, 2, BLUE[2]);
  s.rect(1, 11, 66, 1, BLUE[1]);
  s.rect(1, 12, 66, 1, BLUE[0]);                                        // Naht Ring/Wand
  for (let i = 8; i < 64; i += 16) {                                     // weiße Ringstreifen
    s.rect(i, 7, 8, 1, CREAM[3]).rect(i, 8, 8, 1, WHITE).rect(i, 9, 8, 2, POR[2]).rect(i, 11, 8, 1, POR[1]);
  }
  s.set(4, 8, WHITE).set(5, 8, WHITE);                                   // Glanz oben links
  s.rect(1, 13, 66, 5, BLUE[4]);
  s.rect(2, 17, 64, 1, BLUE[3]).rect(2, 18, 64, 1, BLUE[3]);
  s.rect(66, 13, 1, 5, BLUE[3]);                                         // Schatten rechts
  fisch(s, 8, 13, ORA); fisch(s, 28, 13, YEL); fisch(s, 48, 13, PINK);
  return s;
}

// ---------------------------------------------------------------- Rasensprenger 10×10
function sprengerBase(k) {
  const s = hd(10, 10);
  // Fuß (flache Platte)
  s.part((p) => {
    p.rrect(3, 16, 14, 3, YEL[1], 1);
    p.rect(4, 16, 12, 1, YEL[2]);
  }, YEL);
  // Stiel
  s.rect(8, 10, 4, 6, STEEL[1]).rect(8, 10, 1, 6, STEEL[2]).rect(11, 10, 1, 6, STEEL[0]);
  // Kreisel
  s.part((p) => {
    p.ellipse(9.5, 7, 7, 4, YEL[2]);
    p.rect(3, 7, 14, 4, YEL[2]);
    p.shadeShape(YEL[2], YEL, { depth: 1, highlight: 1 });
    p.rect(6, 4, 3, 1, YEL[4]).set(5, 5, YEL[4]);
    p.rect(3, 9, 14, 1, YEL[1]);                                          // Drehring
    p.set(7, 9, BLUE[2]).set(12, 9, BLUE[2]);                             // Düsenlöcher
  }, YEL);
  // roter Knauf
  s.part((p) => {
    p.rrect(8, 1, 4, 3, RED[2], 1);
    p.set(8, 1, RED[3]).set(9, 1, RED[4]);
  }, RED);
  // Düsen links/rechts, drehen sich (k)
  const ly = k ? 9 : 5, ry = k ? 5 : 9;
  for (const [x, y] of [[0, ly], [17, ry]]) {
    s.rect(x, y, 3, 2, BLUE[2]).set(x, y, BLUE[3]).set(x + 1, y, BLUE[3]).set(x + 2, y + 1, BLUE[1]);
  }
  return s;
}

const SPR_W = 120, SPR_H = 50, SPR_OX = 50, SPR_OY = 30;
function sprengerAn(f) {
  const s = pad(sprengerBase(f % 2), SPR_W, SPR_H, SPR_OX, SPR_OY);
  const sw = 0.85;
  const arc = (u, side) => [side > 0 ? SPR_OX + 19 + u * 48 * sw : SPR_OX - u * 48 * sw, SPR_OY + 5 - Math.sin(u * Math.PI) * 30];
  for (const side of [-1, 1]) {
    // feine Spur des Strahls (fest), alle 3 px ein Tröpfchen
    let last = null;
    for (let u = 0.04; u <= 1; u += 0.004) {
      const [x, y] = arc(u, side);
      if (last && Math.hypot(x - last[0], y - last[1]) < 3) continue;
      last = [x, y];
      s.set(Math.round(x), Math.round(y), WAT[3]);
    }
    // Tropfen wandern auf dem Bogen (8 je Seite, 4 Bilder = ein Abstand)
    for (let i = 0; i < 8; i++) {
      const u = (f / 32 + i / 8) % 1;
      if (u < 0.05) continue;
      const [x, y] = arc(u, side);
      const dx = side > 0 ? 0 : -1;
      if (u > 0.8) s.rect(Math.round(x) + dx, Math.round(y), 2, 2, WAT[2]).set(Math.round(x) + dx, Math.round(y), WAT[4]);
      else drop(s, Math.round(x) + dx, Math.round(y) - 1);
    }
  }
  // Sprühpunkt über dem Knauf
  drop(s, SPR_OX + 9, SPR_OY - 6 - 2 * (f % 3));
  return s;
}

// ---------------------------------------------------------------- Wasserrutsche 44×8
function rutsche() {
  const s = hd(44, 8);
  // nasser Glanz auf der Plane
  s.rect(4, 9, 68, 1, WAT[3]);
  for (let x = 6; x < 68; x += 14) s.rect(x, 8, 6, 1, WAT[4]);
  s.set(8, 8, WHITE);
  // Plane
  s.rect(0, 10, 88, 6, YEL[0]);
  s.rect(1, 10, 86, 1, YEL[4]);
  s.rect(1, 11, 86, 3, YEL[3]);
  s.rect(1, 14, 86, 1, YEL[2]);
  for (let x = 6; x < 72; x += 12) s.rect(x, 12, 6, 1, BLUE[3]).rect(x, 13, 6, 1, BLUE[2]);
  // Pfütze vor dem Polster
  s.rect(70, 8, 6, 2, WAT[2]).rect(71, 8, 3, 1, WAT[3]);
  // Prallkissen
  s.part((p) => {
    p.rrect(77, 5, 10, 10, RED[2], 2);
    p.shadeShape(RED[2], RED, { depth: 2, highlight: 1 });
    p.rect(79, 6, 5, 1, RED[4]).set(78, 7, RED[3]);
    p.rect(79, 10, 6, 1, RED[1]);                                          // Naht
  }, RED);
  return s;
}

// ---------------------------------------------------------------- Liegestuhl 22×12
function liegeOffen() {
  const s = hd(22, 12);
  // Holzgestell: drei Beine und Querholz (dünn, ohne Umriss)
  for (const [x, y0] of [[4, 12], [22, 18], [38, 16]]) s.rect(x, y0, 1, 24 - y0, WOOD[2]).rect(x + 1, y0, 1, 24 - y0, WOOD[0]);
  s.rect(4, 18, 36, 1, WOOD[3]).rect(4, 19, 36, 1, WOOD[1]);
  // Stoff: schräge Lehne + Sitz, rot-weiß gestreift
  const mask = new Sprite(44, 24);
  mask.poly([[2, 2], [9, 0], [19, 11], [19, 16], [13, 16]], RED[2]);
  mask.rect(14, 11, 27, 6, RED[2]);
  const ax = 10, ay = 12.5, al = Math.hypot(ax, ay);
  s.part((p) => {
    stripedFabric(p, mask, (x, y) => (x >= 16 && y >= 11
      ? ((x - 18) % 8 + 8) % 8 < 4
      : Math.floor((x * ax + y * ay) / al / 4) % 2 === 1), RED, STRIPE);
    p.rect(16, 15, 24, 1, RED[1]);                                           // Durchhang (STOFF_D)
    for (let x = 18; x < 40; x += 8) p.rect(x, 15, 4, 1, STRIPE[1]);
  }, RED);
  return s;
}

function liegeZu() {
  const s = hd(22, 12);
  for (const x of [0, 42]) s.rect(x, 15, 1, 9, WOOD[2]).rect(x + 1, 15, 1, 9, WOOD[0]).set(x, 15, WOOD[3]);
  const mask = new Sprite(44, 24);
  mask.rect(3, 17, 38, 6, RED[2]);
  s.part((p) => {
    stripedFabric(p, mask, (x) => ((x - 8) % 8 + 8) % 8 < 4 && x >= 8 && x < 36, RED, STRIPE);
    p.rect(4, 19, 36, 1, RED[1]);                                            // Faltkante
    for (let x = 8; x < 36; x += 8) p.rect(x, 19, 4, 1, STRIPE[1]);
  }, RED);
  return s;
}

// ---------------------------------------------------------------- Sonnenschirm 20×28 (+1 px Spitze)
function schirm(phase) {
  const s = new Sprite(40, 58);
  const oy = 2;
  // Stange
  s.rect(18, 12 + oy, 1, 40, STEEL[1]).rect(19, 12 + oy, 1, 40, STEEL[3]).rect(20, 12 + oy, 1, 40, STEEL[2]).rect(21, 12 + oy, 1, 40, STEEL[0]);
  // Ständer
  s.part((p) => {
    p.rrect(11, 51 + oy, 18, 4, STEEL[1], 1);
    p.rect(12, 51 + oy, 16, 1, STEEL[2]);
    p.set(12, 51 + oy, STEEL[3]);
    p.rect(12, 54 + oy, 16, 1, RAMPS.charcoal[3]);
  }, STEEL);
  // Dach: Kuppel mit Bahnen gelb / hellgelb, die beim Drehen wandern (5 Bilder = eine Bahnenbreite × 2)
  const cx = 19.5, base = 10 + oy;
  const halfW = (y) => {
    const t = (base + 1.5 - y) / 12;
    return t >= 1 ? 0 : 20 * Math.sqrt(1 - t * t);
  };
  s.part((p) => {
    for (let y = oy; y <= base; y++) {
      const hw = halfW(y);
      for (let x = 0; x < 40; x++) {
        const u = (x + 0.5 - cx) / hw;
        if (Math.abs(u) > 1) continue;
        const th = Math.asin(u) + Math.PI / 2 + (phase / 5) * (Math.PI / 3);
        const band = Math.floor(th / (Math.PI / 6)) % 2;
        const R = band ? [YEL[3], YEL[4], CREAM[3]] : [YEL[1], YEL[2], YEL[3]];
        let i = 1;
        if (u > 0.6 || y === base) i = 0;
        else if (u < -0.45 || y <= oy + 2) i = 2;
        p.set(x, y, R[i]);
      }
    }
    // Bogenkante (vier Bögen, SCH_D)
    for (const bx of [5, 15, 25, 35]) {
      p.ellipse(bx - 0.5, base + 0.5, 4, 1.6, YEL[1]);
    }
    p.set(9, oy + 3, WHITE);                                                  // Glanz
  }, YEL);
  // rote Spitze
  s.part((p) => { p.rrect(18, 0, 4, 3, RED[2], 1); p.set(18, 0, RED[4]); }, RED);
  return s;
}

// ---------------------------------------------------------------- Badewanne 34×14 (+10 px Überhang)
const WY = 20;                                    // Oberkante des logischen Rechtecks im Frame
const WANNE_W_PX = 68, WANNE_H_PX = 48;
function wanneGrund(farbe) {
  const s = new Sprite(WANNE_W_PX, WANNE_H_PX);
  // Wasserhahn (Chrom): Rohr rechts, Auslauf nach links
  s.part((p) => {
    p.rect(61, WY - 11, 4, 16, STEEL[2]);
    p.rect(55, WY - 12, 10, 3, STEEL[2]);
    p.rect(55, WY - 10, 3, 3, STEEL[2]);
    p.rect(56, WY - 12, 8, 1, STEEL[4]).rect(61, WY - 11, 1, 16, STEEL[3]);
    p.rect(64, WY - 10, 1, 15, STEEL[1]).rect(55, WY - 8, 3, 1, STEEL[1]);
    p.rect(58, WY - 10, 3, 1, STEEL[1]);
  }, STEEL);
  // Füße (Gold)
  for (const fx of [6, 56]) {
    s.part((p) => {
      p.rrect(fx, WY + 23, 6, 4, GOLD[2], 1);
      p.set(fx + 1, WY + 23, GOLD[4]).set(fx, WY + 24, GOLD[3]);
      p.rect(fx + 1, WY + 26, 4, 1, GOLD[1]);
    }, GOLD);
  }
  // Wanne (Porzellan)
  s.part((p) => {
    p.rrect(1, WY + 5, 66, 18, POR[2], 3);
    p.rect(2, WY + 5, 64, 1, WHITE);                                         // Rand oben
    p.rect(1, WY + 6, 66, 1, POR[3]);
    p.rect(1, WY + 7, 66, 1, POR[1]);                                        // Randlinie (tileDark)
    p.rect(2, WY + 8, 1, 11, POR[3]);                                        // Licht links
    p.rect(65, WY + 8, 1, 12, POR[1]);                                       // Schatten rechts
    p.rect(3, WY + 20, 62, 1, POR[1]).rect(4, WY + 21, 60, 1, POR[1]);       // Schatten unten (PORZ_S)
    p.set(5, WY + 9, WHITE).set(5, WY + 10, WHITE);
    // Bläschen-Muster
    for (const [bx, by] of [[15, WY + 11], [47, WY + 13]]) {                  // Bläschen-Ringe
      p.set(bx + 1, by, BLUE[3]).set(bx, by + 1, BLUE[3]).set(bx + 2, by + 1, BLUE[2]).set(bx + 1, by + 2, BLUE[2]);
      p.set(bx + 1, by + 1, WHITE);
    }
    p.set(20, WY + 15, GLASS[2]).set(52, WY + 11, GLASS[2]).set(30, WY + 10, GLASS[2]);
  }, POR);
  // Wasser bis an den Rand (Farbe der Badebombe)
  if (farbe) {
    const [d, b, l] = WANNE_W[farbe];
    s.rect(4, WY + 2, 60, 1, l);
    s.rect(3, WY + 3, 62, 2, b);
    s.rect(3, WY + 5, 62, 1, d);
    s.rect(3, WY + 3, 1, 2, d).rect(64, WY + 3, 1, 3, d);                    // Wasserkanten am Rand
    s.rect(10, WY + 3, 6, 1, l).rect(40, WY + 3, 4, 1, l);                   // kleine Wellen
    s.set(11, WY + 2, WHITE).set(41, WY + 2, WHITE);
  }
  return s;
}

function wanneStrahl(f) {
  const s = new Sprite(WANNE_W_PX, WANNE_H_PX);
  for (let y = WY - 7; y <= WY + 1; y++) {
    const on = (y + f) % 3 === 0;
    s.set(55, y, on ? WAT[4] : WAT[3]).set(56, y, on ? WAT[3] : WAT[2]).set(57, y, WAT[2]);
  }
  // kleiner Spritzer auf dem Wasser
  s.set(53, WY + 1, WAT[3]).set(59, WY + 1, WAT[3]);
  if (f) s.set(52, WY, WAT[4]).set(60, WY, WAT[4]);
  else s.set(54, WY, WAT[4]).set(58, WY, WAT[4]);
  return s;
}

// Schaumberg-Reihen (logisch, relativ zu x/y der Wanne) wie BERG / BERG_FREI im Pack
const BERG = [
  [[1, -1], [7, -1], [13, -1], [19, -1], [25, -1]],
  [[3, -3], [10, -3], [17, -3], [24, -3]],
  [[8, -6], [19, -6], [13, -9]],
];
const BERG_FREI = [
  [[1, -1], [7, -1], [13, -1], [19, -1], [25, -1]],
  [[1, -3], [25, -3], [28, -3]],
  [[0, -6], [26, -6], [27, -9]],
];
function wanneSchaum(stufe, frei) {
  const s = new Sprite(WANNE_W_PX, WANNE_H_PX);
  const berg = frei ? BERG_FREI : BERG;
  foamPart(s, (p) => {
    for (let j = stufe - 1; j >= 0; j--) {                                    // hinten (oben) zuerst
      for (const [bx, by] of berg[j]) foamBlob(p, 2 * bx + 4.5, WY + 2 * by + 3, 5, 2.8);
    }
    // kleine Glanzbläschen
    for (let j = 0; j < stufe; j++) {
      const [bx, by] = berg[j][0];
      p.set(2 * bx + 3, WY + 2 * by + 1, WHITE);
    }
  }, WY + 4);
  return s;
}

function wanneEnte() {
  const s = new Sprite(WANNE_W_PX, WANNE_H_PX);
  s.part((p) => {
    p.ellipse(14, WY - 1, 4.5, 2.2, YEL[2]);
    p.circle(17, WY - 4.5, 2.2, YEL[2]);
    p.shadeShape(YEL[2], YEL, { depth: 1, highlight: 1 });
    p.set(11, WY - 2, YEL[4]);
    p.rect(19, WY - 4, 2, 1, ORA[2]).set(19, WY - 3, ORA[1]);                 // Schnabel
    p.set(17, WY - 5, 'eye');
    p.rect(12, WY - 1, 3, 1, YEL[1]);                                         // Flügel
  }, YEL);
  return s;
}

// ---------------------------------------------------------------- Quietscheente 10×10
function ente() {
  const s = hd(10, 10);
  // Schwänzchen
  s.part((p) => { p.poly([[1, 6], [5, 10], [2, 12]], YEL[2]); p.set(2, 7, YEL[3]); }, YEL);
  // Körper
  s.part((p) => {
    p.ellipse(9, 13.5, 7.5, 4.5, YEL[2]);
    p.rect(2, 13, 15, 5, YEL[2]);
    p.shadeShape(YEL[2], YEL, { depth: 2, highlight: 1 });
    // Flügel
    p.rect(5, 12, 5, 1, YEL[1]).rect(4, 13, 1, 1, YEL[1]).rect(6, 13, 4, 1, YEL[3]).rect(10, 11, 1, 1, YEL[1]);
  }, YEL);
  // Kopf
  s.part((p) => {
    p.circle(12.5, 5, 4, YEL[2]);
    p.shadeShape(YEL[2], YEL, { depth: 1, highlight: 1 });
    p.set(11, 2, YEL[4]).set(10, 3, YEL[4]);
    p.eye(13, 3, { w: 2, h: 2 });
    p.set(12, 6, PINK[3]);                                                    // Bäckchen
  }, YEL);
  // Schnabel
  s.part((p) => { p.rrect(16, 5, 3, 3, ORA[2], 1); p.set(16, 5, ORA[3]).set(17, 7, ORA[1]); }, ORA);
  return s;
}

function enteWackel() {
  const s = pad(ente(), 20, 26, 0, 6);
  drop(s, 2, 1); drop(s, 16, 0);
  return s;
}

// ---------------------------------------------------------------- Badebomben 10×10
function bombe(s, cx, cy, r, R) {
  s.part((p) => {
    p.shadeEllipse(cx, cy, r, r, R);
    p.set(Math.round(cx + 1), Math.round(cy + 1), R[3]);
  }, R);
}
function badebombe() {
  const s = hd(10, 10);
  bombe(s, 11, 5, 3, LIL);                                                    // hinten: lila
  bombe(s, 5, 8.5, 3, PINK);                                                  // rosa
  bombe(s, 14.5, 8.5, 3, TEAL);                                               // mint
  // Holzschale
  s.part((p) => {
    for (let y = 11; y <= 18; y++) {
      const ins = y >= 16 ? y - 15 : 0;
      p.rect(1 + ins, y, 18 - 2 * ins, 1, WOOD[2]);
    }
    p.rect(1, 11, 18, 1, WOOD[4]);
    p.rect(1, 12, 18, 1, WOOD[3]);
    p.rect(3, 15, 14, 1, WOOD[1]);                                            // Holzring
    p.rect(4, 18, 12, 1, WOOD[1]);
    p.rect(17, 13, 1, 3, WOOD[1]);
  }, WOOD);
  return s;
}
function badebombeWackel(b) {
  const s = pad(badebombe(), 20, 26, 0, 6);
  const bub = (x, y, R) => { s.rect(x, y, 2, 2, R[3]).set(x, y, WHITE); };
  bub(6, 6 - 2 * b, PINK);
  bub(14, 4 - 2 * b, TEAL);
  return s;
}

// ---------------------------------------------------------------- Schaumbad-Flasche 10×12
function schaumbad() {
  const s = hd(10, 12);
  s.part((p) => {
    p.rrect(5, 6, 10, 17, PINK[2], 2);
    p.rect(7, 4, 6, 3, PINK[2]);
    p.shadeShape(PINK[2], PINK, { depth: 2, highlight: 1 });
    p.rect(7, 8, 1, 5, PINK[4]).rect(8, 8, 1, 3, PINK[3]);                    // Glanz (ROSA_L)
  }, PINK);
  // Etikett: Bläschen statt Schrift
  s.part((p) => {
    p.rect(7, 13, 6, 5, CREAM[3]);
    p.rect(7, 17, 6, 1, CREAM[1]);
    p.rect(8, 15, 2, 2, BLUE[2]).set(8, 15, BLUE[3]);
    p.rect(10, 13, 2, 1, BLUE[3]);
    p.set(12, 16, BLUE[2]);
  }, CREAM[1]);
  // Deckel
  s.part((p) => { p.rrect(7, 1, 6, 3, TEAL[2], 1); p.rect(8, 1, 3, 1, TEAL[3]).set(8, 1, TEAL[4]); p.rect(7, 3, 6, 1, TEAL[1]); }, TEAL);
  return s;
}
function schaumbadWackel(b) {
  const s = pad(schaumbad(), 20, 34, 0, 10);
  foamPart(s, (p) => { foamBlob(p, 9.5, 7.5 - 2 * b, 2.2, 1.8); });
  s.rect(14, 4 - 2 * b, 2, 2, GLASS[3]).set(14, 4 - 2 * b, WHITE);
  return s;
}

// ---------------------------------------------------------------- Hand-Dinge (nach rechts, Griff unten)
function itemEnte() {
  const s = new Sprite(10, 10);
  s.ascii([
    '....oooo..',
    '...oyhyyo.',
    '...oyyeyoo',
    '...oyyyybb',
    'oo.oyyyyoo',
    'oyooyyyyo.',
    'oyyyyhyyyo',
    'oyyyyyyyyo',
    'oddyyyyydo',
    '.oooooooo.',
  ], { o: YEL[0], y: YEL[2], h: YEL[4], d: YEL[1], e: 'eye', b: ORA[2] });
  return s;
}
function itemBombe() {
  const s = new Sprite(6, 6);
  s.ascii([
    '.oooo.',
    'ohpppo',
    'opppqo',
    'oppqqo',
    'odpqqo',
    '.oooo.',
  ], { o: PINK[1], p: PINK[2], h: WHITE, q: LIL[2], d: PINK[1] });
  return s;
}
function itemFlasche() {
  const s = new Sprite(6, 12);
  s.ascii([
    '.tTTt.',
    '.tttt.',
    '.oooo.',
    'ohpppo',
    'ohpppo',
    'oppppo',
    'owwwwo',
    'owbwwo',
    'oppppo',
    'oppppo',
    'oppddo',
    '.oooo.',
  ], { o: PINK[0], p: PINK[2], h: PINK[4], d: PINK[1], t: TEAL[1], T: TEAL[3], w: CREAM[3], b: BLUE[2] });
  return s;
}

// ---------------------------------------------------------------- Partikel und Symbol
function pTropfen() {
  return new Sprite(4, 6).ascii(['..b.', '.bb.', 'bwbb', 'bbbc', 'bbcc', '.cc.'], { b: WAT[2], w: WAT[4], c: WAT[1] });
}
function pSchaum() {
  return new Sprite(6, 5).ascii(['.www..', 'wWwwws', 'wwwwss', '.ssss.', '..dd..'], { w: WHITE, W: WHITE, s: GLASS[3], d: GLASS[2] });
}
function pSprudel(R) {
  return new Sprite(4, 4).ascii(['.cc.', 'cWcc', 'cccd', '.dd.'], { c: R[3], W: WHITE, d: R[2] });
}
function pBlase() {
  return new Sprite(4, 4).ascii(['.ss.', 'sWws', 'swws', '.ss.'], { s: GLASS[2], W: WHITE, w: GLASS[3] });
}
function pGlitzer() {
  return new Sprite(7, 7).sparkle(3, 3, WHITE, 2, LAMP[2]).set(3, 0, LAMP[1]).set(3, 6, LAMP[1]).set(0, 3, LAMP[1]).set(6, 3, LAMP[1]);
}
function iconTropfen() {
  return new Sprite(14, 14).ascii([
    '......oo......',
    '.....obbo.....',
    '.....obbo.....',
    '....obbbbo....',
    '....obbbbo....',
    '...obwbbbbo...',
    '...obwwbbbo...',
    '..obwwbbbbbo..',
    '..obwbbbbbbo..',
    '..obbbbbbbdo..',
    '..obbbbbbddo..',
    '...obbbbddo...',
    '....oddddo....',
    '.....oooo.....',
  ], { o: BLUE[0], b: BLUE[2], w: SKY[3], d: BLUE[1] });
}

// ---------------------------------------------------------------- Figurenteile (charLayers, Pose)
// Klassen aus plan/04 §6.1: Rumpf bw×bh und Saumlänge (lang = min(3, lh − 1)), Kopf hw.
const BODIES = [
  { b: 'b6x3', bw: 6, bh: 3, lang: 1 },   // baby (lh 2)
  { b: 'b6x4', bw: 6, bh: 4, lang: 2 },   // kleinkind (lh 3)
  { b: 'b7x5', bw: 7, bh: 5, lang: 3 },   // kind (lh 4)
  { b: 'b8x7', bw: 8, bh: 7, lang: 3 },   // teen (lh 5)
  { b: 'b8x8', bw: 8, bh: 8, lang: 3 },   // erwachsen (lh 6), senior (lh 5)
];
const HEADS = [{ k: 'k8', hw: 8 }, { k: 'k9', hw: 9 }, { k: 'k10', hw: 10 }];

/** Bademantel über dem Rumpf: Pivot (2, 2) = (F.bx, F.bodyTop). */
function mantel({ bw, bh }, lang) {
  const W = 2 * (bw + 2), H = 2 * (bh + 2 + lang);
  const s = new Sprite(W, H);
  s.part((p) => {
    p.rrect(1, 1, W - 2, H - 2, ROBE[3], 1);
    p.shadeShape(ROBE[3], [ROBE[0], ROBE[1], ROBE[2], ROBE[3], ROBE[4]], { depth: 1, highlight: 1 });
    // Kragen (V-Ausschnitt in Haut) mit Revers
    const c = 2 + 2 * Math.floor(bw / 2);
    p.rect(c - 2, 1, 4, 1, SKIN[2]).rect(c - 1, 2, 2, 1, SKIN[2]);
    p.set(c - 3, 1, ROBE[1]).set(c - 2, 2, ROBE[1]).set(c - 1, 3, ROBE[1]);
    p.set(c + 2, 1, ROBE[2]).set(c + 1, 2, ROBE[2]).set(c, 3, ROBE[2]);
    // Gürtel (MANTEL_D) mit Knoten
    const gy = 2 + 2 * Math.floor(bh / 2);
    p.rect(1, gy, W - 2, 2, BLUE[3]).rect(1, gy + 1, W - 2, 1, BLUE[2]);
    p.rect(c, gy, 2, 3, BLUE[3]).set(c + 1, gy + 2, BLUE[2]);
    // Vorderkante: übereinandergeschlagen bis zum Saum
    for (let y = 4; y < H - 2; y++) if (y < gy || y > gy + 2) p.set(y < gy ? c - 1 + Math.floor((y - 4) / 3) : c + 1, y, ROBE[1]);
    // Tasche bei großen Rümpfen
    if (bh >= 7) p.rect(W - 7, gy + 4, 4, 1, ROBE[1]);
  }, ROBE[0]);
  return s;
}

/** Ärmel einer Seite: Pivot (8, 10) = (F.bx, F.bodyTop), Rahmen von x −4 bis bw+4, y −5 bis bh. */
function aermel({ bw, bh }, up, side) {
  const s = new Sprite(2 * (bw + 8), 2 * (bh + 5));
  const X = (lx) => 8 + 2 * lx, Y = (ly) => 10 + 2 * ly;
  const ax = side < 0 ? -2 : bw;
  s.part((p) => {
    if (up) {
      p.rect(X(ax), Y(0), 4, 4, ROBE[3]);
      const ux = ax + side * 2;
      p.rect(X(ux), Y(-4), 4, 10, ROBE[3]);
      p.rect(X(ux), Y(-4), 4, 1, ROBE[1]);                                    // Bündchen oben
      p.rect(X(ux), Y(-4) + 1, 1, 9, ROBE[4]);
    } else {
      const h = Math.max(1, bh - 2);
      p.rect(X(ax), Y(1), 4, 2 * h, ROBE[3]);
      p.rect(X(ax), Y(1), 1, 2 * h, ROBE[4]);
      p.rect(X(ax) + 3, Y(1), 1, 2 * h, ROBE[2]);
      p.rect(X(ax), Y(1) + 2 * h - 1, 4, 1, ROBE[1]);                         // Bündchen unten
    }
  }, ROBE[0]);
  return s;
}

/** Handtuchturban: Pivot (2 + hw, 10) = Kopfmitte oben (hx + hw/2, headTop). */
function turban(hw) {
  const W = 2 * (hw + 2);
  const s = new Sprite(W, 14);
  // Wickelband um den Kopf
  s.part((p) => {
    p.rrect(1, 5, W - 2, 8, PINK[3], 2);
    p.shadeShape(PINK[3], PINK, { depth: 1, highlight: 1 });
    p.line(3, 11, W - 10, 6, PINK[2]).line(4, 11, W - 9, 6, PINK[4]);       // Wickelkante
    p.rect(2, 11, W - 4, 1, PINK[2]);                                         // Saum (TUCH_D)
    p.set(4, 7, WHITE);
  }, PINK);
  // gedrehter Knoten oben (Handtuchzipfel)
  s.part((p) => {
    p.ellipse(W / 2 + 0.5, 3.5, hw - 4, 2.6, PINK[3]);
    p.shadeShape(PINK[3], PINK, { depth: 1, highlight: 1 });
    p.line(W / 2 - 3, 5, W / 2 + 2, 2, PINK[2]);
    p.set(W / 2 - 2, 2, PINK[4]);
  }, PINK);
  return s;
}

/** Schaumfrisur v (0 Turm, 1 Hörnchen, 2 Krone, 3 Wolke): Pivot (8 + hw, 24) = Kopfmitte oben (hx + hw/2, headTop). */
function schaumFrisur(hw, v) {
  const s = new Sprite(2 * (hw + 8), 24);
  const X = (lx) => 8 + 2 * lx, Y = (ly) => 24 + 2 * ly, cx = 8 + hw;
  foamPart(s, (p) => {
    if (v === 0) {                                                            // Turm: oberste Lage hinten
      foamBlob(p, X(4) + 1.5, Y(-10) - 0.5, 2.2, 2);
      foamBlob(p, cx - 0.5, Y(-7.5), Math.max(2.5, hw - 6.5), 3);
      foamBlob(p, cx - 0.5, Y(-4.5), hw - 4.5, 3.2);
      foamBlob(p, cx - 0.5, Y(-1.5), hw - 2.5, 3.2);
    } else if (v === 1) {                                                     // Hörnchen
      foamBlob(p, cx - 0.5, Y(-1), hw - 2.5, 2.3);
      foamBlob(p, X(-1) - 0.5, Y(-2), 4, 4);
      foamBlob(p, X(hw + 1) + 0.5, Y(-2), 4, 4);
    } else if (v === 2) {                                                     // Krone
      const mid = X(Math.floor(hw / 2) - 1) + 1.5;
      for (const [x, y] of [[X(0) + 1.5, Y(-4)], [mid, Y(-5)], [X(hw - 2) + 1.5, Y(-4)]]) {
        foamBlob(p, x, y + 2, 2, 3.5);
        foamBlob(p, x, y - 1, 2.4, 2.2);
      }
      foamBlob(p, cx - 0.5, Y(-1), hw - 0.5, 2.3);
    } else {                                                                  // Wolke
      foamBlob(p, X(3) + 0.5, Y(-6), 4, 2.6);
      foamBlob(p, X(hw - 3) - 0.5, Y(-5.5), 4, 2.6);
      foamBlob(p, cx - 0.5, Y(-6.5), Math.max(3, hw - 5), 2.5);
      foamBlob(p, X(0), Y(-2), 5, 3.5);
      foamBlob(p, X(hw), Y(-2), 5, 3.5);
      foamBlob(p, cx - 0.5, Y(-2.5), hw - 1, 4);
    }
    p.set(X(1), Y(-2), WHITE);
  });
  return s;
}

/** Badepose: Schultern 8×3 bei (F.x − 4, F.y − 14); Pivot (8, 28) = Fußpunkt. */
function badenSchultern() {
  const s = new Sprite(16, 28);
  s.part((p) => {
    p.rrect(1, 1, 14, 5, SKIN[2], 2);
    p.rect(0, 4, 16, 2, SKIN[2]);
    p.shadeShape(SKIN[2], SKIN, { depth: 1, highlight: 1 });
    p.rect(0, 5, 16, 1, SKIN[2]).set(15, 5, SKIN[1]);
  }, SKIN);
  for (let x = 0; x < 16; x++) if (s.get(x, 6) !== null) s.set(x, 6, null);   // unten offen (Wasser)
  return s;
}

// ---------------------------------------------------------------- Blatt zusammenbauen
const sheet = new SheetBuilder('wasserspass');
const add = (name, sprite, opts = {}) => sheet.add(name, sprite, opts);

// Planschbecken
add(T('becken.leer'), becken('leer', 0), { logical: [34, 10] });
for (let k = 0; k < 4; k++) add(T(`becken.halb.${k}`), becken('halb', k), { tag: T('becken.halb'), duration: 500, logical: [34, 10] });
for (let k = 0; k < 4; k++) add(T(`becken.voll.${k}`), becken('voll', k), { tag: T('becken.voll'), duration: 500, logical: [34, 10] });
// Rasensprenger
add(T('rasensprenger.aus'), sprengerBase(0), { logical: [10, 10] });
for (let f = 0; f < 4; f++) add(T(`rasensprenger.an.${f}`), sprengerAn(f), { tag: T('rasensprenger.an'), duration: 40, pivot: { x: SPR_OX, y: SPR_H } });
// Rutsche, Liegestuhl, Schirm
add(T('wasserrutsche'), rutsche(), { logical: [44, 8] });
add(T('liegestuhl.offen'), liegeOffen(), { logical: [22, 12] });
add(T('liegestuhl.zu'), liegeZu(), { logical: [22, 12] });
add(T('sonnenschirm'), schirm(0), { pivot: { x: 0, y: 58 } });
for (let f = 0; f < 5; f++) add(T(`sonnenschirm.dreh.${f}`), schirm(f), { tag: T('sonnenschirm.dreh'), duration: 167, pivot: { x: 0, y: 58 } });
// Wanne
const WP = { x: 0, y: WANNE_H_PX };
add(T('wanne.leer'), wanneGrund(null), { pivot: WP });
for (const f of ['klar', 'rosa', 'lila', 'mint']) add(T(`wanne.voll.${f}`), wanneGrund(f), { pivot: WP });
for (let f = 0; f < 2; f++) add(T(`wanne.strahl.${f}`), wanneStrahl(f), { tag: T('wanne.strahl'), duration: 120, pivot: WP });
for (let n = 1; n <= 3; n++) add(T(`wanne.schaum${n}`), wanneSchaum(n, false), { pivot: WP });
for (let n = 1; n <= 3; n++) add(T(`wanne.schaum${n}.frei`), wanneSchaum(n, true), { pivot: WP });
add(T('wanne.ente'), wanneEnte(), { pivot: WP });
// Badedinge
add(T('quietscheente'), ente(), { logical: [10, 10] });
add(T('quietscheente.wackel'), enteWackel(), { pivot: { x: 0, y: 26 } });
add(T('badebombe'), badebombe(), { logical: [10, 10] });
for (let b = 0; b < 3; b++) add(T(`badebombe.wackel.${b}`), badebombeWackel(b), { tag: T('badebombe.wackel'), duration: 125, pivot: { x: 0, y: 26 } });
add(T('schaumbad'), schaumbad(), { logical: [10, 12] });
for (let b = 0; b < 3; b++) add(T(`schaumbad.wackel.${b}`), schaumbadWackel(b), { tag: T('schaumbad.wackel'), duration: 125, pivot: { x: 0, y: 34 } });
// Hand-Dinge
add('item.' + T('quietscheente'), itemEnte(), { pivot: { x: 2, y: 10 } });
add('item.' + T('badebombe'), itemBombe(), { pivot: { x: 2, y: 6 } });
add('item.' + T('schaumbad'), itemFlasche(), { pivot: { x: 2, y: 12 } });
// Partikel, Symbol
add('p.' + T('tropfen'), pTropfen(), { pivot: { x: 1, y: 1 } });
add('p.' + T('schaum'), pSchaum(), { pivot: { x: 2, y: 0 } });
BOMBE_F.forEach((R, i) => add('p.' + T(`sprudel.${i}`), pSprudel(R), { pivot: { x: 0, y: 0 } }));
add('p.' + T('blase'), pBlase(), { pivot: { x: 0, y: 0 } });
add('p.' + T('glitzer'), pGlitzer(), { pivot: { x: 3, y: 3 } });
add('icon.' + T('tropfen'), iconTropfen());
// Figurenteile
for (const B of BODIES) {
  add(`fig.rumpf.${B.b}.` + T('mantel'), mantel(B, B.lang), { pivot: { x: 2, y: 2 } });
  add(`fig.rumpf.${B.b}.` + T('mantel.sitz'), mantel(B, 0), { pivot: { x: 2, y: 2 } });
  for (const up of [0, 1]) for (const [side, sn] of [[-1, 'l'], [1, 'r']]) {
    add(`fig.arm.${B.b}.` + T(`aermel.${up}.${sn}`), aermel(B, up, side), { pivot: { x: 8, y: 10 } });
  }
}
for (const { k, hw } of HEADS) {
  add(`fig.kopf.${k}.` + T('turban'), turban(hw), { pivot: { x: 2 + hw, y: 10 } });   // Kopfmitte oben
  for (let v = 0; v < 4; v++) add(`fig.kopf.${k}.` + T(`schaum.${v}`), schaumFrisur(hw, v), { pivot: { x: 8 + hw, y: 24 } });
  add('pose.' + T(`baden.${k}`), badenSchultern(), { pivot: { x: 8, y: 28 } });
}

// Schreiben und Platzhalter '__' → ':' im JSON
const out = sheet.write(artDir(import.meta.url));
const jtxt = readFileSync(out.json, 'utf8');
writeFileSync(out.json, jtxt.split(COLON).join(':'));

// ---------------------------------------------------------------- Vorschau (nur mit --vorschau)
if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const it = sheet.items;
  const pick = (re) => it.filter((i) => re.test(i.name)).map((i) => i.sprite);
  // Zusammengesetzte Wannen wie im Spiel (Grund + Schaum + Ente)
  const stack = (...names) => {
    const s = new Sprite(WANNE_W_PX, WANNE_H_PX);
    for (const n of names) s.blit(it.find((i) => i.name === T(n)).sprite);
    return s;
  };
  const wannen = [
    stack('wanne.leer'), stack('wanne.voll.klar', 'wanne.strahl.0', 'wanne.schaum1'),
    stack('wanne.voll.rosa', 'wanne.schaum2', 'wanne.ente'), stack('wanne.voll.lila', 'wanne.schaum3'),
    stack('wanne.voll.mint', 'wanne.schaum3.frei', 'wanne.ente'), stack('wanne.voll.klar', 'wanne.schaum2.frei'),
  ];
  const files = [
    contactSheet(join(dir, 'wasserspass-dinge.png'), pick(/(becken|rasensprenger\.aus|rutsche|liegestuhl|sonnenschirm$|quietscheente$|badebombe$|schaumbad$)/).filter((s) => s.w <= 88), { scale: 4, cols: 4, night: true }),
    contactSheet(join(dir, 'wasserspass-anim.png'), [...pick(/rasensprenger\.an/), ...pick(/sonnenschirm\.dreh/)], { scale: 3, cols: 3, night: true }),
    contactSheet(join(dir, 'wasserspass-wanne.png'), wannen, { scale: 4, cols: 3, night: true }),
    contactSheet(join(dir, 'wasserspass-klein.png'), [...pick(/wackel/), ...pick(/^(item|p|icon)\./)], { scale: 6, cols: 6, night: true }),
    contactSheet(join(dir, 'wasserspass-figur.png'), [...pick(/^fig\.kopf/), ...pick(/^pose\./), ...pick(/^fig\.rumpf/), ...pick(/^fig\.arm\.b8x8/)], { scale: 6, cols: 6, night: false }),
  ];
  for (const f of files) console.log('Vorschau:', f);
}
