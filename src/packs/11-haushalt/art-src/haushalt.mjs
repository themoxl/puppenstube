// HD-Grafik für das Pack „Blitzeblank“ (haushalt), Blatt art/haushalt.png + .json (plan/04 §2, H2 Teil 1).
// Start: node src/packs/11-haushalt/art-src/haushalt.mjs [--vorschau]
// Erste Fassung = HD-Nachbau der draw-Funktionen aus src/packs/11-haushalt.js (gleiche Silhouette, Farbe in
// Rampenmitte), mit Material-Rampen, farbigen Umrissen, Licht oben links und Glanz auf Augen und Glas.
//
// Bestand (Frame-Name -> Herkunft in 11-haushalt.js). Größen in HD-px; „Pivot“ = Slice mit dem Sprite-Pixel,
// das auf (x, y+h) des Typs fällt (bei Hand-Dingen/Overlays auf den Handpunkt, bei Partikeln auf (x, y)).
//   haushalt:waschmaschine.<z>[.nacht][.<n>]   drawMaschine, Typ 16×18 -> 32×40, Pivot (0,38): 2 px Luft oben
//       (Hüpfen beim Schleudern), Füßchen 2 px unter der Bodenlinie (R(x+1, y+h …)).
//       aus         s.lauf 0, nichts drin, Anzeige grau
//       voll        s.ladung > 0 ohne Lauf (rot + blau im Bullauge)
//       sauber.0-1  s.sauber > 0: Pastellwäsche, Glitzern blinkt (floor(S.time·1,5) % 2), Tag, 667 ms
//       waschen.0-3 s.lauf > SCHLEUDER oder S.time < s.drehBis: drei bunte Teile kreisen (ROT, 3 Hz), Schaum, Anzeige grün
//       schleudern.0-3  s.lauf ≤ SCHLEUDER: kreist mit 8 Hz, Gehäuse hüpft in .1/.3 um 2 px (y −= floor(t·8) % 2)
//       .nacht      night: Bullauge C.glassNight, Glanzpunkt lightWarm (alle Zustände, Tags mit .nacht)
//   haushalt:waeschekorb.<z>   drawKorb, 14×10 -> 28×26, Pivot (0,26) (Wäsche und Tropfen ragen 3 px nach oben)
//       leer (teile 0, sauber 0), wenig/halb/voll (s.teile 1/2/3, bunte Teile), sauber (s.sauber > 0, nass, Tropfen)
//   haushalt:waescheleine.<z>  drawLeine/drawStueck, 40×26 -> 80×52 (kein Pivot nötig)
//       leer                 s.stuecke 0
//       trocken<n>           n = s.stuecke 1-4, s.nass ≤ 0,4: Pastell (PASTELL[i])
//       trocken<n>.flattern.0-1   S.time < s.flatterBis: Stücke versetzt (floor(t·4)+i) % 2, Tag, 250 ms
//       nass<n>.0-2          s.nass > 0,4: bunt (BUNT[i]), Tropfen wandern (floor(t·2)+i) % 3, Tag, 500 ms
//       nass<n>.flattern.0-1 nass und flattert, Tag, 250 ms
//   haushalt:dusche.<z>        drawDusche, 16×40 -> 36×80, Pivot (2,80) (Duschwanne box(x−1 …, w+2) ragt 1 px seitlich)
//       aus, an.0-3 (s.on: Wasserstrahlen laufen, Wanne mit Wasser, Tag, 80 ms), je .nacht (Glaskante glassNight)
//   haushalt:staubsauger.<z>   drawSauger, 10×12 -> 24×26, Pivot (4,24) (Staubwölkchen links x−2, Rädchen unter y+h)
//       aus (Augen offen), blinzeln (floor(t·1,3 + o.x) % 7 === 0), an.0-5 (S.time < s.brummBis, gehalten oder
//       benutzt: Körper wippt 8 Hz, Staub pufft links, Tag, 125 ms)
//   haushalt:spuele.<z>[.wasser]   drawSpuele, 18×18 -> 36×48, Pivot (0,48) (Tellerstapel bis 6 px über dem Typ)
//       leer, teller1-4 (s.teller), .wasser = s.open > 0 (Hahn läuft, Glitzer)
//   haushalt:muelltonnen.<z>   drawTonnen, 24×14 -> 48×34, Pivot (0,32) (Deckel hoch 2 px, Rädchen unter y+h)
//       zu, offen0-2 (s.open > 0 und s.deckel === i: Deckel schwebt, Tonne lacht)
//   haushalt:schwamm, haushalt:schwamm.blasen   drawSchwamm, 10×10 -> 20×20 (.blasen = s.wiggle > 0, Seifenblasen)
//   haushalt:zahnbecher        drawBecher, 10×12 -> 20×24, Wandding, ein Bild
//   item.haushalt:schwamm      items[SCHWAMM].draw, 12×10, Pivot = Handpunkt (5,5)
//   pose.haushalt:wischen.over         poses[P_WISCHEN].overlay (Schwamm in F.handR), 8×6, Pivot = Handpunkt (3,1)
//   pose.haushalt:zaehneputzen.over.0-1   poses[P_ZAEHNE].overlay (Zahnbürste, wippt zweiHz), 6×14, Pivot = Handpunkt (2,6), Tag, 250 ms
//   fig.bart.k8|k9|k10.haushalt:schaumbart   charLayers schaumbart (Ebene über dem Kopf, wie Bart), 16×6,
//       Pivot (7, 1 − 2·(hh − 3)) = Kopfmitte oben (hx + hw/2, F.headTop) wie die Kopfteile des Kerns (plan/04 §6.2);
//       der Schaum liegt mittig unter dem Pivot auf Mundhöhe headTop + hh − 3 (hh = 7/8/9), bei dir < 0 gespiegelt
//   p.haushalt:socke.0-5       particles X_SOCKE, Farbe BUNT[floor(seed·6)], 8×8, Pivot (3,4)
//   p.haushalt:tropfen         particles X_TROPFEN, 2×4, Pivot (0,0)
//   p.haushalt:schaum          particles X_SCHAUM, 6×6, Pivot (2,4)
//   p.haushalt:waesche.0-3     particles X_WAESCHE, Farbe PASTELL[floor(seed·4)], 8×8, Pivot (3,3)
//   p.haushalt:kruemel, p.haushalt:pfote   Render-Hook drawFlecken (f.k 0/1), 8×4 bzw. 8×8, unten links = (f.x, floorY)
//   icon.haushalt:zahnbuerste, icon.haushalt:schwamm   icons (7×7) -> 14×14
// Keine Posen mit draw, keine species, looks, faces, Orte oder backdrop in diesem Pack.
import { Sprite, RAMPS, NIGHT, NIGHT_ALPHA, resolve, mix } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const T = (n) => 'haushalt:' + n;
const sheet = new SheetBuilder('haushalt');
const bogen = [];   // für die Vorschau: { gruppe, name, sprite, pivot }

/** Frame hinzufügen; pivot nur, wenn das Sprite vom Standard (unten links, 2w×2h) abweicht. */
function add(gruppe, name, s, { pivot = null, tag = null, duration = 100, logical = null } = {}) {
  let pv = pivot;
  if (logical && pv && pv.x === 0 && pv.y === s.h && s.w === 2 * logical[0] && s.h === 2 * logical[1]) pv = null;
  // sheet.mjs (NAME_RE) kennt noch keinen Doppelpunkt; plan/04 §2.3 erlaubt ihn (Typ-Id samt Präfix).
  sheet.add(name.replace(/:/g, '__'), s, { pivot: pv, tag, duration });
  sheet.items[sheet.items.length - 1].name = name;
  bogen.push({ gruppe, name, sprite: s, pivot: pv || { x: 0, y: s.h } });
}

/** Pixel aus src übernehmen, aber nur dort, wo mask deckend ist. */
function blitMask(target, src, mask) {
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
    const p = src.get(x, y);
    if (p !== null && mask.get(x, y) !== null) target.set(x, y, p);
  }
  return target;
}

const POR = RAMPS.porcelain, STEEL = RAMPS.steel, GL = RAMPS.glass;
const GN = ['night0', 'night1', 'glassNight', 'night3', 'night4'].map(resolve);  // Glas bei Nacht
const SLAB = ['stone0', 'slabDark', 'slab', 'stone4', 'cream3'].map(resolve);   // Arbeitsplatte (C.slab)
const KORB = ['wood1', 'wood3', 'wood4', 'sand3', 'sand4'].map(resolve);        // Weide (KORB_C)
const BUNT = [RAMPS.red, RAMPS.blue, RAMPS.yellow, RAMPS.green, RAMPS.pink, RAMPS.lilac];
const PASTELL = [RAMPS.pink, RAMPS.blue, RAMPS.yellow, RAMPS.green];            // Grundton = Index 3
const TONNE = [RAMPS.blue, RAMPS.yellow, RAMPS.green];
const ROT = [[0, 0], [3, 0], [3, 3], [0, 3]];

/** Ein Stück Stoff als weicher Klecks mit Licht oben links. */
function klecks(p, x, y, w, h, r, b = 2, rr = 1) {
  p.rrect(x, y, w, h, r[b], rr);
  p.shadeShape(r[b], r, { depth: 1, highlight: 1 });
  return p;
}

// ---------------------------------------------------------------- Waschmaschine
function maschine(z, f = 0, nacht = false) {
  const s = new Sprite(32, 40);
  const y0 = z === 'schleudern' && f % 2 === 1 ? 0 : 2;     // hüpft beim Schleudern
  // Füßchen (eine logische Zeile unter dem Gehäuse)
  for (const fx of [3, 24]) {
    s.rect(fx, y0 + 35, 5, 3, 'charcoal0').rect(fx + 1, y0 + 35, 3, 2, 'charcoal2').set(fx + 1, y0 + 35, 'charcoal3');
  }
  // Gehäuse
  s.part((p) => {
    p.rrect(1, y0 + 1, 30, 34, POR[2], 2);
    p.shadeShape(POR[2], POR, { depth: 2, highlight: 1 });
  }, 'steel0');
  s.rect(3, y0 + 9, 26, 1, POR[1]).rect(3, y0 + 10, 26, 1, POR[3]);           // Fuge unter der Bedienleiste
  const lauf = z === 'waschen' || z === 'schleudern';
  s.part((p) => {                                                               // Anzeige
    p.rect(4, y0 + 3, 9, 4, 'steel1');
    p.rect(5, y0 + 4, 7, 2, lauf ? 'green3' : 'steel3');
    p.rect(5, y0 + 4, 3, 1, lauf ? 'green4' : 'steel4');
  }, 'steel0');
  s.rect(15, y0 + 4, 2, 2, 'pink2').set(15, y0 + 4, 'pink4');                   // zwei Knöpfchen
  s.rect(18, y0 + 4, 2, 2, 'teal2').set(18, y0 + 4, 'teal4');
  s.part((p) => p.shadeEllipse(24.5, y0 + 4.5, 2.5, 2.5, STEEL), 'steel0');     // Drehknopf
  s.set(25, y0 + 3, 'steel0').set(25, y0 + 4, 'steel0');                        // Kerbe
  // Bullauge: Chromring, Glas, Inhalt, Glanz
  const cx = 15.5, cy = y0 + 21.5;
  s.part((p) => p.shadeEllipse(cx, cy, 9.5, 9.5, STEEL), 'steel0');
  const G = nacht ? GN : GL;
  const glas = new Sprite(32, 40);
  glas.circle(cx, cy, 6.5, G[1]);
  blitMask(glas, new Sprite(32, 40).circle(cx - 1, cy - 1, 6, G[2]), glas);
  const inh = new Sprite(32, 40);
  if (lauf) {
    for (let k = 0; k < 3; k++) {
      const q = ROT[(f + k) % 4], r = BUNT[k];
      inh.part((p) => klecks(p, 10 + q[0] * 2, y0 + 16 + q[1] * 2, 5, 5, r), r[0]);
    }
    inh.rect(8, y0 + 25, 16, 4, 'porcelain3');                                 // Schaum
    for (let x = 8; x < 24; x++) if ((x + f) % 3 === 0) inh.set(x, y0 + 24, 'porcelain4');
    for (let x = 9; x < 24; x += 4) inh.set(x + (f % 2), y0 + 26, 'porcelain1');
  } else if (z === 'sauber') {
    inh.part((p) => klecks(p, 9, y0 + 22, 14, 7, RAMPS.pink, 3, 2), 'pink1');
    inh.part((p) => klecks(p, 11, y0 + 19, 10, 4, RAMPS.blue, 3, 1), 'blue1');
    if (f === 1) inh.sparkle(19, y0 + 16, 'glint', 1, 'yellow3');
  } else if (z === 'voll') {
    inh.part((p) => klecks(p, 10, y0 + 22, 5, 5, RAMPS.red), RAMPS.red[0]);
    inh.part((p) => klecks(p, 16, y0 + 22, 5, 5, RAMPS.blue), RAMPS.blue[0]);
  }
  blitMask(glas, inh, glas);
  for (const [x, y] of [[10, 19], [10, 18], [11, 17], [12, 16], [13, 16]]) glas.set(x, y0 + y, G[3]);
  glas.set(12, y0 + 17, nacht ? 'lamp2' : 'glint');                            // Glanzpunkt
  glas.outline('steel0');
  s.blit(glas);
  return s;
}

const MP = { x: 0, y: 38 };
for (const nacht of [false, true]) {
  const nn = nacht ? '.nacht' : '';
  add('maschine', T('waschmaschine.aus' + nn), maschine('aus', 0, nacht), { pivot: MP });
  add('maschine', T('waschmaschine.voll' + nn), maschine('voll', 0, nacht), { pivot: MP });
  for (let f = 0; f < 2; f++) add('maschine', T(`waschmaschine.sauber${nn}.${f}`), maschine('sauber', f, nacht), { pivot: MP, tag: T('waschmaschine.sauber' + nn), duration: 667 });
  for (let f = 0; f < 4; f++) add('maschine', T(`waschmaschine.waschen${nn}.${f}`), maschine('waschen', f, nacht), { pivot: MP, tag: T('waschmaschine.waschen' + nn), duration: 333 });
  for (let f = 0; f < 4; f++) add('maschine', T(`waschmaschine.schleudern${nn}.${f}`), maschine('schleudern', f, nacht), { pivot: MP, tag: T('waschmaschine.schleudern' + nn), duration: 125 });
}

// ---------------------------------------------------------------- Wäschekorb
function tropfen(s, x, y) {
  s.set(x, y, 'water3').rect(x, y + 1, 2, 2, 'water2').set(x, y + 1, 'water4');
  return s;
}
function korb(z) {
  const s = new Sprite(28, 26);
  const oy = 6;
  const teile = { leer: 0, wenig: 1, halb: 2, voll: 3, sauber: 0 }[z];
  if (teile >= 1) s.part((p) => {                                               // rotes Hemd
    klecks(p, 4, oy, 9, 7, RAMPS.red, 2, 2);
    p.rect(7, oy + 1, 3, 1, RAMPS.red[1]);
  }, RAMPS.red[0]);
  if (teile >= 2) s.part((p) => {                                               // blaue Hose
    klecks(p, 14, oy - 2, 8, 9, RAMPS.blue, 2, 2);
    p.rect(17, oy + 1, 1, 4, RAMPS.blue[1]);
  }, RAMPS.blue[0]);
  if (teile >= 3) s.part((p) => klecks(p, 20, oy + 1, 6, 5, RAMPS.yellow, 2, 1), RAMPS.yellow[0]);  // gelbe Socke
  if (z === 'sauber') {
    s.part((p) => klecks(p, 4, oy, 10, 7, RAMPS.blue, 3, 2), RAMPS.blue[0]);
    s.part((p) => klecks(p, 14, oy - 2, 10, 9, RAMPS.pink, 3, 2), RAMPS.pink[0]);
    tropfen(s, 10, oy - 5);
    tropfen(s, 21, oy - 6);
  }
  s.part((p) => {                                                               // Weidenkorb
    p.rrect(1, oy + 5, 26, 14, KORB[2], 2);
    p.shadeShape(KORB[2], KORB, { depth: 2, highlight: 1 });
    p.rect(2, oy + 5, 24, 1, KORB[4]).rect(1, oy + 6, 26, 2, KORB[3]);          // gerollter Rand
    p.rect(1, oy + 8, 26, 1, KORB[1]);
    p.rect(3, oy + 6, 4, 2, 'walnut1').rect(21, oy + 6, 4, 2, 'walnut1');       // Grifflöcher
    p.set(3, oy + 6, 'walnut0').set(21, oy + 6, 'walnut0');
    for (let b = 0; b < 2; b++) {                                               // Flechtmuster
      const j = oy + 10 + b * 4;
      for (let i = 3 + b * 4; i < 24; i += 8) p.rect(i, j, 4, 2, KORB[1]).rect(i, j, 1, 1, KORB[3]);
    }
  }, 'wood0');
  return s;
}
for (const z of ['leer', 'wenig', 'halb', 'voll', 'sauber']) add('korb', T('waeschekorb.' + z), korb(z), { pivot: { x: 0, y: 26 } });

// ---------------------------------------------------------------- Wäscheleine
function stueck(p, k, x, y, r, b) {
  const c = r[b];
  if (k === 0) {                                     // Hemd
    p.rrect(x, y, 14, 5, c, 1).rect(x + 2, y + 4, 10, 10, c);
    p.shadeShape(c, r, { depth: 1, highlight: 1 });
    p.rect(x + 5, y, 4, 1, r[b - 1]).rect(x + 6, y + 1, 2, 1, r[b - 1]);       // Kragen
    p.set(x + 7, y + 6, r[b - 1]).set(x + 7, y + 9, r[b - 1]);                 // Knöpfe
  } else if (k === 1) {                              // Socke
    p.rect(x + 2, y, 4, 11, c).rrect(x + 2, y + 9, 9, 5, c, 1);
    p.shadeShape(c, r, { depth: 1, highlight: 1 });
    p.rect(x + 2, y, 4, 2, r[4]);                                               // Bündchen
    p.rect(x + 8, y + 10, 2, 3, r[b - 1]);                                      // Spitze
  } else if (k === 2) {                              // Hose
    p.rect(x, y, 12, 6, c).rect(x, y + 6, 4, 10, c).rect(x + 8, y + 6, 4, 10, c);
    p.shadeShape(c, r, { depth: 1, highlight: 1 });
    p.rect(x, y, 12, 1, r[b - 1]);                                              // Bund
  } else {                                           // Handtuch
    p.rect(x, y, 12, 16, c);
    p.shadeShape(c, r, { depth: 1, highlight: 1 });
    p.rect(x, y + 11, 12, 2, 'white').rect(x, y + 13, 12, 1, r[b - 1]);
  }
}
function leine(n, nass, { phase = 0, flatter = null } = {}) {
  const s = new Sprite(80, 52);
  s.rect(7, 6, 66, 1, 'steel2').rect(7, 7, 66, 1, 'steel1');                   // Leine
  for (const px of [0, 72]) {                                                   // Pfosten mit Fuß
    s.part((p) => {
      p.rect(px + 2, 5, 4, 44, 'wood2').rrect(px, 2, 8, 4, 'wood2', 1);
      p.shadeShape('wood2', RAMPS.wood, { depth: 1, highlight: 1 });
    }, 'wood0');
    s.part((p) => { p.rrect(px + 1, 48, 6, 3, 'walnut2', 1); p.rect(px + 2, 48, 4, 1, 'walnut3'); }, 'walnut0');
  }
  for (let i = 0; i < n; i++) {
    const dx = flatter === null ? 0 : 2 * ((flatter + i) % 2);
    const x = 10 + 16 * i + dx, r = nass ? BUNT[i] : PASTELL[i], b = nass ? 2 : 3;
    s.part((p) => stueck(p, i, x, 8, r, b), r[0]);
    if (nass) tropfen(s, x + 4, 25 + 2 * ((phase + i) % 3));
  }
  for (let i = 0; i < 4; i++) {                                                 // Klammern
    const r = BUNT[(i + 2) % 6], x = 14 + 16 * i;
    s.part((p) => p.rect(x, 4, 2, 6, r[2]).rect(x, 4, 1, 6, r[3]).set(x, 4, r[4]), r[0]);
  }
  return s;
}
add('leine', T('waescheleine.leer'), leine(0, false), { logical: [40, 26] });
for (let n = 1; n <= 4; n++) {
  add('leine', T(`waescheleine.trocken${n}`), leine(n, false), { logical: [40, 26] });
  for (let f = 0; f < 2; f++) add('leine', T(`waescheleine.trocken${n}.flattern.${f}`), leine(n, false, { flatter: f }), { tag: T(`waescheleine.trocken${n}.flattern`), duration: 250 });
  for (let f = 0; f < 3; f++) add('leine', T(`waescheleine.nass${n}.${f}`), leine(n, true, { phase: f }), { tag: T(`waescheleine.nass${n}`), duration: 500 });
  for (let f = 0; f < 2; f++) add('leine', T(`waescheleine.nass${n}.flattern.${f}`), leine(n, true, { phase: 0, flatter: f }), { tag: T(`waescheleine.nass${n}.flattern`), duration: 250 });
}

// ---------------------------------------------------------------- Dusche
function dusche(an, f = 0, nacht = false) {
  const s = new Sprite(36, 80);
  const ox = 2;
  // Fliesen (Rückwand, ohne Umriss), kleine Fliesen im Verband
  s.rect(ox + 2, 10, 28, 64, 'glass3');
  for (let r = 0, y = 10; y < 74; r++, y += 8) {
    s.rect(ox + 2, y + 7, 28, 1, 'glass2');
    for (let x = ox + 1 + (r % 2 ? 7 : 14); x < ox + 30; x += 14) s.rect(x, y, 1, 7, 'glass2');
    for (let x = ox + 2 + (r % 2 ? 0 : 7) + (r % 3 === 0 ? 0 : 7); x < ox + 29; x += 28) s.rect(x + 1, y + 1, 2, 1, 'glass4');
  }
  // Rahmen (Profil)
  s.rect(ox, 8, 2, 72, 'steel3').rect(ox, 8, 1, 72, 'steel0');
  s.rect(ox + 30, 8, 2, 72, 'steel2').rect(ox + 31, 8, 1, 72, 'steel0');
  s.rect(ox, 8, 32, 2, 'steel3').rect(ox, 8, 32, 1, 'steel0');
  // Rohr und Brause
  s.part((p) => {
    p.rect(ox + 4, 2, 2, 8, 'steel2').rect(ox + 4, 2, 16, 2, 'steel2');
    p.rect(ox + 4, 2, 16, 1, 'steel3').rect(ox + 4, 2, 1, 8, 'steel3');
  }, 'steel0');
  s.part((p) => {
    p.rrect(ox + 15, 3, 11, 5, 'steel2', 1);
    p.shadeShape('steel2', STEEL, { depth: 1, highlight: 1 });
    p.rect(ox + 17, 8, 7, 2, 'steel1');
    for (let x = ox + 17; x < ox + 24; x += 2) p.set(x, 9, 'steel0');
  }, 'steel0');
  // Wasser
  if (an) {
    for (let k = 0; k < 3; k++) {
      const x = ox + 18 + 2 * k;
      for (let y = 12 + ((f * 4 + k * 5) % 16) - 16; y < 72; y += 16) {
        for (let j = 0; j < 10; j++) if (y + j >= 12 && y + j < 72) s.set(x, y + j, j < 3 ? 'water3' : j < 8 ? 'water2' : 'water1');
      }
    }
    s.set(ox + 15 + (f % 2) * 2, 70 - (f % 2), 'water3').set(ox + 26 - (f % 2) * 2, 69 + (f % 2), 'water3');
  }
  // Glaskante
  const G = nacht ? GN : GL;
  s.part((p) => {
    p.rect(ox + 26, 14, 2, 56, G[2]).rect(ox + 26, 14, 1, 56, G[3]);
    p.rect(ox + 26, 18, 1, 3, nacht ? 'lamp2' : 'glint');
  }, G[0]);
  // Duschwanne
  s.part((p) => {
    p.rrect(1, 73, 34, 6, POR[2], 1);
    p.shadeShape(POR[2], POR, { depth: 1, highlight: 1 });
    p.rect(2, 73, 32, 1, POR[4]);
    p.rect(3, 74, 30, 2, an ? 'water3' : 'porcelain1');
    if (an) p.set(6 + f * 3, 74, 'water4').set(20 + f * 2, 74, 'water4');
  }, 'porcelain0');
  return s;
}
const DP = { x: 2, y: 80 };
for (const nacht of [false, true]) {
  const nn = nacht ? '.nacht' : '';
  add('dusche', T('dusche.aus' + nn), dusche(false, 0, nacht), { pivot: DP });
  for (let f = 0; f < 4; f++) add('dusche', T(`dusche.an${nn}.${f}`), dusche(true, f, nacht), { pivot: DP, tag: T('dusche.an' + nn), duration: 80 });
}

// ---------------------------------------------------------------- Staubsauger
function sauger(z, f = 0) {
  const s = new Sprite(24, 26);
  const ox = 4, T_ = RAMPS.teal;
  const b = z === 'an' ? 2 * (f % 2) : 0;
  for (const wx of [ox + 2, ox + 14]) {                                        // Rädchen (wippen nicht)
    s.rrect(wx, 22, 4, 4, 'charcoal1', 1).set(wx + 1, 22, 'charcoal3').rect(wx + 1, 23, 2, 2, 'charcoal2');
  }
  s.part((p) => {                                                               // Griff
    p.rect(ox + 16, b + 1, 2, 9, 'steel2').rect(ox + 12, b + 1, 6, 2, 'steel2');
    p.rect(ox + 12, b + 1, 6, 1, 'steel3').rect(ox + 16, b + 1, 1, 9, 'steel3');
  }, 'steel0');
  s.part((p) => {                                                               // runder Körper
    p.rrect(ox + 1, b + 9, 18, 14, T_[2], 3);
    p.shadeShape(T_[2], T_, { depth: 2, highlight: 1 });
    p.rect(ox + 1, b + 20, 18, 1, T_[1]);                                       // Stoßleiste
    p.rect(ox + 4, b + 10, 6, 1, T_[4]).set(ox + 3, b + 11, T_[4]);
  }, T_[0]);
  if (z === 'blinzeln') {                                                       // Augen zu (freundlich)
    for (const ex of [ox + 6, ox + 12]) s.set(ex - 1, b + 15, 'eye').rect(ex, b + 14, 2, 1, 'eye').set(ex + 2, b + 15, 'eye');
  } else {
    s.eye(ox + 6, b + 12, { w: 2, h: 4 }).eye(ox + 12, b + 12, { w: 2, h: 4 });
  }
  s.rect(ox + 3, b + 17, 2, 2, 'cheek').rect(ox + 15, b + 17, 2, 2, 'cheek');
  s.set(ox + 8, b + 18, 'eye').rect(ox + 9, b + 19, 2, 1, 'eye').set(ox + 11, b + 18, 'eye');   // Lächeln
  if (z === 'an') {                                                             // Staubwölkchen
    const ph = f % 3;
    s.rect(2, 21 - 2 * ph, 2, 2, 'steel3').set(2, 21 - 2 * ph, 'steel4');
    s.rect(0, 19, 2, 2, 'steel3');
    if (ph === 2) s.set(1, 16, 'steel3');
  }
  return s;
}
const SP = { x: 4, y: 24 };
add('sauger', T('staubsauger.aus'), sauger('aus'), { pivot: SP });
add('sauger', T('staubsauger.blinzeln'), sauger('blinzeln'), { pivot: SP });
for (let f = 0; f < 6; f++) add('sauger', T(`staubsauger.an.${f}`), sauger('an', f), { pivot: SP, tag: T('staubsauger.an'), duration: 125 });

// ---------------------------------------------------------------- Spüle
function spuele(n, wasser) {
  const s = new Sprite(36, 48);
  const oy = 12;
  // Unterschrank
  s.part((p) => {
    p.rect(1, oy + 11, 34, 24, 'wood2');
    p.shadeShape('wood2', RAMPS.wood, { depth: 1, highlight: 1 });
    for (const dx of [3, 19]) {                                                  // zwei Türen
      p.rect(dx, oy + 13, 14, 18, 'wood1').rect(dx + 1, oy + 14, 12, 16, 'wood3').rect(dx + 2, oy + 15, 11, 15, 'wood2');
    }
    p.rect(1, oy + 32, 34, 3, 'wood1');                                          // Sockel
    for (const kx of [14, 21]) p.rect(kx, oy + 20, 2, 2, 'gold2').set(kx, oy + 20, 'gold4');
  }, 'wood0');
  // Wasserhahn
  s.part((p) => {
    p.rect(8, oy - 4, 2, 10, 'steel2').rect(8, oy - 4, 8, 2, 'steel2').rect(14, oy - 2, 2, 2, 'steel2');
    p.rect(8, oy - 4, 8, 1, 'steel3').rect(8, oy - 4, 1, 10, 'steel3');
  }, 'steel0');
  // Arbeitsplatte mit Becken
  s.part((p) => {
    p.rect(1, oy + 7, 34, 4, SLAB[2]);
    p.rect(1, oy + 7, 34, 1, SLAB[3]).rect(1, oy + 10, 34, 1, SLAB[1]);
    p.rect(4, oy + 7, 18, 2, 'steel2').rect(4, oy + 7, 18, 1, 'steel1');
  }, SLAB[0]);
  if (wasser) {
    s.rect(14, oy, 2, 7, 'water2').rect(14, oy, 1, 7, 'water3');
    s.set(11, oy + 5, 'glint').set(18, oy + 4, 'glint').set(12, oy + 4, 'water3').set(17, oy + 5, 'water3');
  }
  // Tellerstapel
  if (n > 0) s.part((p) => {
    for (let i = 0; i < n; i++) {
      const r = oy + 2 - 4 * i;
      p.rect(22, r, 12, 1, POR[3]).rect(21, r + 1, 14, 1, POR[4]).rect(22, r + 2, 12, 1, POR[2]).rect(24, r + 3, 8, 1, POR[1]);
      for (let x = 23; x < 33; x += 3) p.set(x, r + 2, 'blue3');
    }
    const top = oy + 2 - 4 * (n - 1);
    p.rect(26, top, 3, 1, 'orange2').set(27, top, 'orange3');                   // Soßenpunkt
  }, 'porcelain0');
  return s;
}
for (let n = 0; n <= 4; n++) {
  const z = n ? 'teller' + n : 'leer';
  add('spuele', T('spuele.' + z), spuele(n, false), { pivot: { x: 0, y: 48 } });
  add('spuele', T(`spuele.${z}.wasser`), spuele(n, true), { pivot: { x: 0, y: 48 } });
}

// ---------------------------------------------------------------- Mülltonnen
function tonnen(offen) {
  const s = new Sprite(48, 34);
  const oy = 4;
  for (let i = 0; i < 3; i++) {
    const bx = 16 * i + (i === 2 ? 2 : 0), r = TONNE[i], auf = offen === i;
    for (const wx of [bx + 1, bx + 9]) s.rrect(wx, oy + 26, 4, 4, 'charcoal1', 1).set(wx + 1, oy + 26, 'charcoal3').rect(wx + 1, oy + 27, 2, 2, 'charcoal2');
    s.part((p) => {                                                             // Tonne
      p.rrect(bx + 1, oy + 7, 12, 20, r[2], 1);
      p.shadeShape(r[2], r, { depth: 1, highlight: 1 });
      const ry = auf ? oy + 19 : oy + 10, rh = auf ? 3 : 12;                   // Rillen (beim Lachen nur unten)
      p.rect(bx + 4, ry, 1, rh, r[1]).rect(bx + 9, ry, 1, rh, r[1]);
      p.rect(bx + 5, ry, 1, rh, r[3]).rect(bx + 10, ry, 1, rh, r[3]);
      p.rect(bx + 1, oy + 23, 12, 1, r[0]).rect(bx + 1, oy + 24, 12, 3, r[1]);    // Fuß
      if (auf) p.rect(bx + 2, oy + 7, 10, 2, r[0]);                              // Öffnung
    }, r[0]);
    if (auf) {
      s.part((p) => { p.rrect(bx + 1, oy - 3, 12, 2, r[1], 0); p.rect(bx + 1, oy - 3, 12, 1, r[2]); }, r[0]);  // Deckel hoch
      // Die Tonne freut sich: Augen mit Glanz, offenes Lachen, Wangen
      s.eye(bx + 4, oy + 11, { w: 2, h: 3 }).eye(bx + 8, oy + 11, { w: 2, h: 3 });
      s.rect(bx + 5, oy + 15, 4, 1, 'eye').set(bx + 5, oy + 16, 'eye').rect(bx + 6, oy + 16, 2, 1, 'mouth').set(bx + 8, oy + 16, 'eye').rect(bx + 6, oy + 17, 2, 1, 'eye');
      s.rect(bx + 2, oy + 14, 2, 1, 'cheek').rect(bx + 10, oy + 14, 2, 1, 'cheek');
    } else {
      s.part((p) => {                                                           // Deckel zu, Griff
        p.rrect(bx + 1, oy + 3, 12, 4, r[1], 1);
        p.rect(bx + 2, oy + 3, 10, 1, r[2]).set(bx + 2, oy + 3, r[3]);
      }, r[0]);
      s.part((p) => p.rect(bx + 5, oy + 1, 4, 1, r[1]), r[0]);
    }
  }
  return s;
}
const TP = { x: 0, y: 32 };
add('tonnen', T('muelltonnen.zu'), tonnen(-1), { pivot: TP });
for (let i = 0; i < 3; i++) add('tonnen', T('muelltonnen.offen' + i), tonnen(i), { pivot: TP });

// ---------------------------------------------------------------- Schwamm, Zahnbecher
function blase(s, x, y, r) {
  s.circle(x, y, r, 'glass4');
  const ring = new Sprite(s.w, s.h).circle(x, y, r, 'glass4');
  ring.outline('glass1');
  for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) if (ring.get(i, j) === resolve('glass1')) s.set(i, j, 'glass1');
  s.set(Math.floor(x - r / 2), Math.floor(y - r / 2), 'glint');
  return s;
}
function schwamm(blasen) {
  const s = new Sprite(20, 20);
  const Y = RAMPS.yellow, Gr = RAMPS.green;
  s.part((p) => {                                                               // Schwamm, Scheuerseite oben
    p.rect(1, 5, 18, 14, Y[2]);
    p.shadeShape(Y[2], Y, { depth: 1, highlight: 1 });
    p.rect(1, 5, 18, 4, Gr[2]).rect(1, 5, 18, 1, Gr[3]).rect(1, 8, 18, 1, Gr[1]);
    for (let x = 2; x < 18; x += 3) p.set(x + (x % 2), 6, Gr[1]).set(x + 1, 7, Gr[3]);
    p.set(1, 5, Gr[4]);
    for (const [x, y] of [[4, 12], [10, 15], [14, 11], [6, 16], [12, 12]]) p.rect(x, y, 2, 2, Y[1]).set(x + 1, y + 1, Y[0]).set(x, y - 1, Y[3]);
  }, Y[0]);
  if (blasen) { blase(s, 5.5, 2.5, 2.5); blase(s, 13, 2, 1.5); }
  return s;
}
add('klein', T('schwamm'), schwamm(false), { logical: [10, 10] });
add('klein', T('schwamm.blasen'), schwamm(true), { logical: [10, 10] });

function becher() {
  const s = new Sprite(20, 24);
  const Pk = RAMPS.pink, Gr = RAMPS.green, Tl = RAMPS.teal;
  s.part((p) => p.rect(6, 3, 2, 10, Pk[2]).rect(6, 3, 1, 10, Pk[3]), Pk[0]);   // Zahnbürsten
  s.part((p) => p.rect(4, 1, 4, 2, POR[3]).set(5, 2, POR[1]).set(7, 2, POR[1]), POR[0]);
  s.part((p) => p.rect(12, 5, 2, 8, Gr[2]).rect(12, 5, 1, 8, Gr[3]), Gr[0]);
  s.part((p) => p.rect(12, 3, 4, 2, POR[3]).set(13, 4, POR[1]).set(15, 4, POR[1]), POR[0]);
  s.part((p) => {                                                               // Becher
    p.rrect(4, 9, 12, 10, Tl[2], 1);
    p.shadeShape(Tl[2], Tl, { depth: 1, highlight: 1 });
    p.rect(4, 9, 12, 1, Tl[3]).rect(6, 11, 1, 6, Tl[4]);
    p.set(10, 13, 'white').set(12, 13, 'white').rect(10, 14, 3, 1, 'white').set(11, 15, 'white');   // Herzchen
  }, Tl[0]);
  s.part((p) => {                                                               // Brettchen
    p.rect(1, 19, 18, 3, 'wood2').rect(1, 19, 18, 1, 'wood3').rect(1, 21, 18, 1, 'wood1');
  }, 'wood0');
  return s;
}
add('klein', T('zahnbecher'), becher(), { logical: [10, 12] });

// ---------------------------------------------------------------- Hand-Ding, Posen-Overlays, Schaumbart
function schwammKlein(w, h, gruen) {
  // kleiner Schwamm, links oben bei (1,1)
  const s = new Sprite(w + 2, h + 2);
  s.part((p) => {
    p.rect(1, 1, w, gruen, 'green2').rect(1, 1, w, 1, 'green3');
    p.rect(1, 1 + gruen, w, h - gruen, 'yellow2').rect(1, 1 + gruen, w, 1, 'yellow3');
    p.rect(1, h, w, 1, 'yellow1').set(w, 1 + gruen, 'yellow1');
  }, 'yellow0');
  return s;
}
{
  const it = schwammKlein(10, 6, 2);
  it.set(5, 5, 'yellow1').set(8, 4, 'yellow1');
  add('klein', 'item.' + T('schwamm'), it, { pivot: { x: 5, y: 5 } });
  add('klein', 'pose.' + T('wischen') + '.over', schwammKlein(6, 4, 1), { pivot: { x: 3, y: 1 } });
  for (let f = 0; f < 2; f++) {
    const s = new Sprite(6, 14);
    const y = 1 + 2 * f;
    s.part((p) => p.rect(2, y + 3, 2, 7, 'pink2').rect(2, y + 3, 1, 7, 'pink3'), 'pink0');
    s.part((p) => p.rect(2, y, 3, 3, POR[3]).set(4, y + 1, POR[1]).set(4, y, POR[4]), POR[0]);
    add('klein', `pose.${T('zaehneputzen')}.over.${f}`, s, { pivot: { x: 2, y: 6 }, tag: `pose.${T('zaehneputzen')}.over`, duration: 250 });
  }
  for (const [k, w, hh] of [['k8', 10, 7], ['k9', 12, 8], ['k10', 14, 9]]) {
    const s = new Sprite(16, 6);
    const x0 = 7 - w / 2;
    s.rect(x0 + 1, 1, w - 2, 3, POR[3]);                                       // Schaum, weich ohne dunklen Umriss
    for (let x = x0 + 1; x < x0 + w - 1; x += 3) s.rect(x, 0, 2, 1, POR[4]);
    s.rect(x0, 2, 1, 2, POR[3]).rect(x0 + w - 1, 1, 1, 2, POR[3]);
    s.rect(x0 + 1, 4, w - 2, 1, POR[1]).set(x0 + 2, 1, 'glint').set(x0 + w - 3, 2, 'glass3');
    s.set(x0 - 1, 3, POR[3]).set(x0 + w, 0, 'glass3');                          // Bläschen
    add('klein', `fig.bart.${k}.${T('schaumbart')}`, s, { pivot: { x: 7, y: 1 - 2 * (hh - 3) } });   // Kopfmitte oben
  }
}

// ---------------------------------------------------------------- Partikel
BUNT.forEach((r, i) => {
  const s = new Sprite(8, 8);
  s.part((p) => {
    p.rect(1, 1, 3, 5, r[2]).rrect(1, 4, 5, 3, r[2], 1);
    p.rect(1, 1, 3, 1, r[4]).rect(1, 2, 1, 3, r[3]).set(5, 5, r[1]);
  }, r[0]);
  add('partikel', `p.${T('socke')}.${i}`, s, { pivot: { x: 3, y: 4 } });
});
add('partikel', 'p.' + T('tropfen'), new Sprite(2, 4).set(0, 0, 'water3').rect(0, 1, 2, 3, 'water2').set(0, 1, 'water4').set(1, 3, 'water1'), { pivot: { x: 0, y: 0 } });
{
  const s = new Sprite(6, 6);
  s.rrect(0, 2, 4, 4, POR[3], 1).rect(1, 5, 2, 1, POR[1]).set(1, 3, 'glint');
  s.rect(4, 0, 2, 2, 'glass3').set(4, 0, 'glint');
  add('partikel', 'p.' + T('schaum'), s, { pivot: { x: 2, y: 4 } });
}
PASTELL.forEach((r, i) => {
  const s = new Sprite(8, 8);
  s.part((p) => {
    p.rect(1, 1, 6, 3, r[3]).rect(2, 4, 4, 3, r[3]);
    p.rect(1, 1, 6, 1, r[4]).rect(5, 4, 1, 3, r[2]).set(3, 1, r[2]).set(4, 1, r[2]);
  }, r[1]);
  add('partikel', `p.${T('waesche')}.${i}`, s, { pivot: { x: 3, y: 3 } });
});
{
  const k = new Sprite(8, 4);
  for (const [x, y] of [[0, 2], [3, 0], [6, 2]]) k.rect(x, y, 2, 2, 'wood3').set(x, y, 'wood4').set(x + 1, y + 1, 'wood1');
  add('partikel', 'p.' + T('kruemel'), k);
  const pf = new Sprite(8, 8);
  const pfote = (x, y) => pf.set(x + 1, y, 'birch1').set(x + 3, y, 'birch1').set(x, y + 1, 'birch1').set(x + 4, y + 1, 'birch1')
    .rect(x + 1, y + 2, 3, 2, 'birch1').set(x + 1, y + 2, 'birch2');
  pfote(0, 0);
  pfote(3, 4);
  add('partikel', 'p.' + T('pfote'), pf);
}

// ---------------------------------------------------------------- Symbole (14×14)
{
  const s = new Sprite(14, 14);
  s.part((p) => {                                                               // Zahnbürste von der Seite
    p.rect(1, 10, 8, 2, 'pink2').rect(8, 9, 5, 3, 'pink2').rect(1, 10, 7, 1, 'pink3').rect(8, 9, 5, 1, 'pink3');
  }, 'pink0');
  s.part((p) => p.rect(8, 5, 5, 3, 'glint').rect(9, 6, 1, 2, 'porcelain1').rect(11, 6, 1, 2, 'porcelain1'), 'pink0');
  add('icon', 'icon.' + T('zahnbuerste'), s);
}
{
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(1, 2, 12, 3, 'green2').rect(1, 2, 12, 1, 'green3');
    p.rect(1, 5, 12, 8, 'yellow2');
    p.rect(3, 7, 2, 2, 'yellow1').rect(8, 9, 2, 2, 'yellow1').rect(10, 6, 1, 1, 'yellow1').rect(4, 11, 1, 1, 'yellow1');
  }, 'yellow0');
  add('icon', 'icon.' + T('schwamm'), s);
}

// ---------------------------------------------------------------- Schreiben, Vorschau
sheet.write(artDir(import.meta.url));

/** Prüfbogen je Gruppe: Pivot auf der Bodenlinie, daneben die Nachtfassung (nur zum Ansehen). */
function vorschau(gruppe, { scale = 4, cols = 8, namen = null } = {}) {
  const list = (namen ? namen.map((n) => bogen.find((b) => b.name === n)) : bogen.filter((b) => b.gruppe === gruppe)).flatMap((b) => [b, { ...b, sprite: b.sprite.night(), nacht: true }]);
  const gap = 4;
  const cw = Math.max(...list.map((b) => b.sprite.w)) + 4;
  const above = Math.max(...list.map((b) => b.pivot.y)) + 2;
  const below = Math.max(4, ...list.map((b) => b.sprite.h - b.pivot.y + 2));
  const ch = above + below;
  const rows = Math.ceil(list.length / cols);
  const out = new Sprite(cols * (cw + gap) + gap, rows * (ch + gap) + gap);
  out.rect(0, 0, out.w, out.h, '#f3e3cf');
  list.forEach((b, i) => {
    const cx = gap + (i % cols) * (cw + gap), cy = gap + Math.floor(i / cols) * (ch + gap);
    const n = (c) => (b.nacht ? mix(c, NIGHT, NIGHT_ALPHA) : c);
    const wand = (i >> 1) % 2 ? '#fde0ea' : '#f6ead8';                         // rosa und creme Tapete
    out.rect(cx, cy, cw, above, n(wand));
    out.rect(cx, cy + above, cw, 1, n('#dfa772')).rect(cx, cy + above + 1, cw, below - 1, n('#c98b55'));
    out.blit(b.sprite, cx + Math.floor((cw - b.sprite.w) / 2), cy + above - b.pivot.y);
  });
  const file = join(tmpdir(), 'puppenstube-pixel', `haushalt-${gruppe}.png`);
  out.toPNG(file, scale);
  console.log(`Vorschau: ${file}`);
}
if (process.argv.includes('--vorschau')) {
  vorschau('maschine', { scale: 4, cols: 8 });
  vorschau('korb', { scale: 5, cols: 10 });
  vorschau('leine', { scale: 2, cols: 8 });
  vorschau('dusche', { scale: 4, cols: 10 });
  vorschau('sauger', { scale: 5, cols: 8 });
  vorschau('spuele', { scale: 4, cols: 10 });
  vorschau('tonnen', { scale: 4, cols: 8 });
  vorschau('klein', { scale: 6, cols: 10 });
  vorschau('partikel', { scale: 8, cols: 14 });
  vorschau('icon', { scale: 8, cols: 4 });
  vorschau('uebersicht', { scale: 4, cols: 6, namen: ['dusche.aus', 'waescheleine.nass3.0', 'spuele.teller2', 'waschmaschine.waschen.0',
    'muelltonnen.offen1', 'staubsauger.aus', 'zahnbecher', 'schwamm', 'waeschekorb.halb'].map(T) });
}
