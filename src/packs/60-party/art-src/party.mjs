// HD-Grafik für das Pack „Geburtstagsfest“ (src/packs/60-party.js), plan/04 H2 Teil 1.
// Start: node src/packs/60-party/art-src/party.mjs [--vorschau]   -> ../art/party.png + party.json
// Alle Frames 2× logisch, nur PAL/RAMPS-Farben, Alpha 0/255, Licht oben links, farbige Umrisse.
//
// Bestand (Frame-Name -> Herkunft in 60-party.js). Koordinaten in logischen px, „Pivot“ = Sprite-Pixel,
// das auf den genannten logischen Punkt fällt. Ohne Pivot gilt unten links = (x, y+h) des Typs.
//
// Typen
//   party:torte.kerzen<n>.biss<b>          drawTorte, Typ 14×13, n = s.n ∈ {1,3,5} (kerzenFuer: Baby 1, Kleinkind 3,
//                                          sonst 5; 2/4 kommen nicht vor -> auf 1/3/5 runden), b = s.biss 0–3.
//                                          Kerzen unangezündet (Docht). 32×30, Pivot {2,28} = (x, y+h)
//                                          (Teller ragt 1 px links/rechts/unten über, oben 1 px Platz für Flammen).
//   party:tischtorte.kerzen<n>.biss<b>     dieselbe drawTorte mit w = TT_W 12 (Esstisch-Torte). 28×30, Pivot {2,28}.
//   party:torte.flamme.0–2 (Tag party:torte.flamme, 333 ms)
//                                          brennende Kerze (s.kerzen = lit > i): Flammenform (S.time·3 + i) % 3.
//                                          6×4, Pivot {2,4} = (kx, y+1), kx = x + (w>>1) − (n−1) + 2i (wie kerzenX).
//                                          Auch für drawKerzenlicht (Nacht, über dem Schleier); der Schein bleibt Code.
//   party:girlande                         drawGirlande, Typ 40×8 (Wand), Ruhebild. 80×18, Pivot {0,16}.
//   party:girlande.ruhe.0–3 (Tag, 400 ms)  Wimpel wiegen sich (S.time·0,8), s.wiggle = 0.
//   party:girlande.wackeln.0–3 (Tag, 90 ms) s.wiggle > 0 (Antippen): Wimpel flattern.
//   party:luftballons.weg<k>.0–3 (Tag party:luftballons.weg<k>, 650 ms), k = s.weg 0–4
//                                          drawBallons, Typ 10×30: Ballons i ≥ weg (TRAUBE), wippen (S.time·1,2).
//                                          24×62, Pivot {2,62} (Traube ragt 1 px links/rechts/oben über).
//   party:luftballons.weg5                 alle fünf weg: nur Gewicht mit Schnurresten (Einzelbild).
//   party:geschenke.v<v>.tipp<t>           drawGeschenke, Typ 16×10, zu: v = s.variant 0–3 (Papierfarben PAPIER_F[v]
//                                          und kleines Päckchen PAPIER_F[(v+1)%4]), t = s.tipp 0–2 (Glanzpunkte).
//                                          36×20, Pivot {4,20}. s.wiggle (Schleife wackelt) = Kern-Wackeln.
//   party:geschenke.v<v>.offen             s.auf > 0: Schachtel offen, Deckel links daneben (ragt 2 px über).
//   party:geschenke.was<k>                 drawUeberraschung k = s.was 0 Teddy, 1 Ball, 2 Stern, 3 Auto, 4 Blume.
//                                          14×12, unten links an (x+2, y+5 − (s.auf > 2,6 ? 2 : 0)), über .offen zeichnen.
//   party:seifenblasenmaschine.aus         drawBlasen, Typ 10×10, s.on = false. 20×24, Pivot {0,24} (Blasen oben).
//   party:seifenblasenmaschine.an.0–3 (Tag party:seifenblasenmaschine.an, 250 ms)
//                                          s.on: Rad dreht (S.time·4, RAD), Lämpchen gelb, Bläschen an der Düse.
//   party:partykiste.aus.0–1 (Tag party:partykiste.aus, 700 ms)
//                                          drawKiste, Typ 14×20, !s.on && !(s.open > 0): Deckel zu, Ballon wippt.
//                                          32×42, Pivot {2,42}.
//   party:partykiste.aus.offen             !s.on && s.open > 0 (gerade abgebaut): Ballon + Deckel offen.
//   party:partykiste.an                    s.on: Deckel offen, Konfetti schaut heraus, kein Ballon.
// Hand-Dinge (Pivot = Handpunkt F.handR, „griff“)
//   item.party:ballon                      items[party:ballon].draw (rot, Schnur 10 px). 12×33, Pivot {5,33}.
//   item.party:ballon.v0–4                 dieselbe Form in BALLON_F[f] (rot, gelb, blau, grün, rosa) für itemData.f
//                                          (offener Kern-Wunsch: draw bekommt keine itemData).
//   item.party:geschenk                    items[party:geschenk].draw (lila mit gelbem Band). 14×12, Pivot {6,12}.
// Posen (Overlays; Ganzkörper-Posen mit draw hat das Pack nicht)
//   pose.party:ballon_halten.over          drawBallonInHand (gelber Ballon, nur wenn c.item ≠ party:ballon).
//                                          12×29, Pivot {5,29} = F.handR.
//   pose.party:topfschlagen.over.k8|k9|k10 drawAugenbinde: rote Augenbinde je Kopfklasse (hw 8/9/10, hh 7/8/9),
//                                          Knoten mit Bändern hinten (Blick nach rechts gezeichnet). Pivot = (F.x, F.headTop).
//   pose.party:topfschlagen.over.loeffel   Kochlöffel in der Hand. 8×15, Pivot {3,15} = F.handR.
//   pose.party:topfschlagen.over.topf      umgedrehter Topf vor der Figur, 14×8, unten links an (F.x + 9·dir − 3, F.y).
// Gesicht
//   fig.gesicht.k8|k9|k10.party:pusten     drawPustenGesicht: Augen zu, Pausbacken, spitzer Mund. Größe = Kopf
//                                          (2hw × 2hh), Pivot {0,0} = (hx, hy) linke obere Ecke des Kopfes.
//                                          Farben eye/cheek/mouth (Umfärben wie die Kern-Gesichter).
// charLayers
//   fig.kopf.k8|k9|k10.party:hut.<v>       partyHut (z 'ueber'), v = c.id.charCodeAt(0) % 4 (HUT_A/HUT_B).
//                                          16×13, Pivot {7,13} = Kopfmitte oben (hx + hw/2, Kopf oben; bei
//                                          Ganzkörper-Posen der Kopf aus pose.head). Für alle Klassen gleich groß.
// Partikel (Pivot {0,0} = (x, y) wie a.R(x, y, …))
//   p.party:konfetti.<n>                   n = Farbe·2 + Lage, Farbe = floor(seed·7) % 7 (KONF), Lage 0 = liegend
//                                          (2×1), 1 = stehend (1×2), Wechsel floor(t·6 + seed·4) % 2. 4×4.
//   p.party:ballonflug.<f>                 davonfliegender Ballon, f = Farbindex BALLON_F (p.color). 8×16,
//                                          Pivot {3,5} = (sx, y).
//   p.party:papier.<n>                     Geschenkpapier-Schnipsel, n = k·2 + (seed > 0,5), k = floor(seed·4) % 4. 4×2.
// Symbole (14×14)
//   icon.party:torte, icon.party:ballon, icon.party:geschenk, icon.party:konfetti
// Nicht als Bild: drawKerzenlicht-Schein (globalAlpha, Code), Kern-Partikel steam/sparkle/bubble/note.
import { Sprite, RAMPS, PAL } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { contactSheet } from '../../../../tools/pixel/lib.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const R = RAMPS;
const BUNT = [R.red, R.orange, R.yellow, R.green, R.blue, R.lilac, R.pink];
const BALLON = [R.red, R.yellow, R.blue, R.green, R.pink];
const PAPIER = [[R.red, R.yellow], [R.blue, R.cream], [R.green, R.pink], [R.lilac, R.yellow]];
const KONF = [R.red, R.yellow, R.blue, R.green, R.pink, R.orange, R.lilac];
const HUT = [[R.pink, R.yellow], [R.blue, R.cream], [R.yellow, R.red], [R.green, R.pink]];
const CAKE = R.pink;            // Tortenrosa: Grundton pink3 (ROSA #f7b6c9)
const SCHNUR = 'inkSoft';

// ------------------------------------------------------------------ kleine Helfer

/** Ballon: Umriss-Kasten 10×11 ab (bx, by), Knoten darunter (Zeilen by+10, by+11). */
function ballon(s, bx, by, ramp) {
  s.part((p) => {
    p.ellipse(bx + 4.5, by + 5, 3.5, 4.5, ramp[2]);
    p.shadeEllipse(bx + 4.5, by + 5, 3.5, 4.5, ramp, { min: 1 });
    p.set(bx + 2, by + 3, 'white').set(bx + 2, by + 4, ramp[4]).set(bx + 3, by + 2, ramp[4]);
  }, ramp);
  s.rect(bx + 4, by + 10, 2, 1, ramp[1]);
  s.set(bx + 3, by + 11, ramp[0]).rect(bx + 4, by + 11, 2, 1, ramp[1]).set(bx + 6, by + 11, ramp[0]);
}

/** Schnur als sanfte Kurve (quadratisch) von a nach b, Bauch bend px zur Seite. */
function schnur(s, ax, ay, bx, by, bend = 0, c = SCHNUR) {
  const mx = (ax + bx) / 2 + bend, my = (ay + by) / 2;
  const pt = (t) => [(1 - t) * (1 - t) * ax + 2 * (1 - t) * t * mx + t * t * bx, (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * my + t * t * by];
  const steep = Math.abs(by - ay) >= Math.abs(bx - ax);
  const n = 400, done = new Set();
  for (let i = 0; i <= n; i++) {               // je Zeile (steil) bzw. Spalte (flach) genau ein Pixel
    const [x, y] = pt(i / n);
    const key = steep ? Math.round(y) : Math.round(x);
    if (done.has(key)) continue;
    done.add(key);
    s.set(Math.round(x), Math.round(y), c);
  }
}

/** Polka-Tupfen 4×4 mit Glanz. */
function tupfen(s, x, y, ramp) {
  s.rrect(x, y, 4, 4, ramp[2], 1);
  s.set(x + 1, y + 1, ramp[4]).set(x + 2, y + 3, ramp[1]).set(x + 3, y + 2, ramp[1]);
}

// ------------------------------------------------------------------ Torte

function torte(w, n, biss) {
  const W = 2 * (w + 2), H = 30;
  const s = new Sprite(W, H);
  const bw = w - biss * 3;
  // Teller (Zeilen h−1 und h)
  s.part((p) => {
    p.rect(1, 27, W - 2, 1, 'porcelain3').rect(1, 28, W - 2, 1, 'porcelain1');
    p.rect(3, 27, 3, 1, 'porcelain4');
  }, R.porcelain);
  // unteres Stockwerk (Bisse schneiden rechts ab)
  const x1 = 2 + 2 * bw - 2; // letzte Füllspalte
  s.part((p) => {
    p.rect(3, 17, x1 - 2, 9, CAKE[3]);
    p.shadeShape(CAKE[3], CAKE, { depth: 1, highlight: 1 });
    // Sahneschicht mit Tropfen
    p.rect(3, 22, x1 - 2, 1, 'cream4').rect(3, 23, x1 - 2, 1, 'cream3');
    for (let dx = 5; dx <= x1 - 1; dx += 5) p.set(dx, 24, 'cream2');
    // Streusel (wie heute jede 3. Spalte, Farben BUNT[(i) % 7])
    for (let i = 2; i < bw - 2; i += 3) {          // Streusel wie heute (Spalte i, Farbe BUNT[i % 7]) …
      const ramp = BUNT[i % 7], hx = 2 + 2 * i;
      if ((i / 3) % 2 < 1) p.rect(hx, 19, 2, 1, ramp[1]);
      else p.rect(hx, 18, 1, 2, ramp[1]);
    }
    for (let i = 3; i < bw - 2; i += 3) {          // … und kleine dazwischen
      const ramp = BUNT[(i + 3) % 7], hx = 2 + 2 * i + 1;
      p.set(hx, 20 - (i % 2), ramp[2]);
    }
    if (biss > 0) { // Schnittfläche: Biskuit, Sahne, Biskuit
      p.rect(x1 - 2, 17, 3, 5, 'sand3').rect(x1 - 2, 22, 3, 2, 'cream3').rect(x1 - 2, 24, 3, 2, 'sand3');
      p.set(x1, 18, 'sand2').set(x1 - 1, 20, 'sand2').set(x1, 25, 'sand2').rect(x1 - 2, 17, 3, 1, 'sand4');
      p.rect(x1 - 3, 17, 1, 9, CAKE[2]);
    }
  }, CAKE);
  // oberes Stockwerk (Sahne) mit Kirschen
  s.part((p) => {
    p.rrect(7, 11, 2 * w - 10, 6, 'cream3', 1);
    for (let dx = 8; dx < 2 * w - 4; dx += 2) p.set(dx, 10, 'cream3');     // Spritzrand oben
    p.shadeShape('cream3', R.cream, { depth: 1, highlight: 1 });
    for (let dx = 9; dx < 2 * w - 4; dx += 2) p.set(dx, 11, 'cream2');
    for (const cx of [10, 2 * w - 8]) {
      p.rect(cx, 14, 2, 2, 'red2').set(cx, 14, 'red4').set(cx + 1, 15, 'red1');
    }
  }, R.cream);
  // Kerzen (unangezündet, Docht)
  const k0 = (w >> 1) - (n - 1);
  for (let i = 0; i < n; i++) {
    const ramp = BUNT[i], kx = 2 + 2 * (k0 + 2 * i);
    s.rect(kx, 4, 1, 6, ramp[3]).rect(kx + 1, 4, 1, 6, ramp[2]);
    s.set(kx, 6, ramp[2]).set(kx + 1, 5, ramp[1]).set(kx, 8, ramp[2]).set(kx + 1, 7, ramp[1]);
    s.set(kx + 1, 9, ramp[1]);
    s.set(kx, 3, SCHNUR);
  }
  return s;
}

function flamme(f) {
  const s = new Sprite(6, 4);
  if (f === 0) s.set(2, 0, 'fire3').rect(2, 1, 2, 1, 'fire3').set(2, 1, 'fire4');
  if (f === 1) s.set(4, 0, 'fire4').set(3, 1, 'fire3').set(2, 1, 'fire3');
  if (f === 2) s.set(3, 1, 'fire3');
  s.set(2, 2, 'fire4').set(3, 2, 'fire3');
  s.set(2, 3, 'fire2').set(3, 3, 'fire1');
  return s;
}

// ------------------------------------------------------------------ Girlande

function girlande(mode, frame) {
  const W = 80, H = 18;
  const s = new Sprite(W, H);
  const ropeY = (x) => 2 + Math.round(3 * (1 - ((x - 40) / 39) ** 2));
  // Wimpel (hinter der Schnur)
  for (let i = 0; i < 7; i++) {
    const ramp = BUNT[i], xl = 4 + 10 * i, cx = xl + 4;
    let sway = 0, bounce = 0;
    if (mode === 'ruhe') sway = Math.round(Math.sin(frame * Math.PI / 2 + i * 1.3) * 1);
    if (mode === 'wackeln') {
      sway = Math.round(Math.sin(frame * Math.PI / 2 + i * 1.3) * 2);
      bounce = Math.round(Math.cos(frame * Math.PI / 2 + i * 1.3) * 0.6);
    }
    const yt = ropeY(cx) + 2 + bounce;
    s.part((p) => {
      p.poly([[cx - 3, yt], [cx + 3, yt], [cx + sway + 0.5, yt + 8], [cx + sway - 0.5, yt + 8]], ramp[2]);
      p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });
      if (i % 2 === 0) p.set(cx - 1, yt + 2, ramp[4]).set(cx + 1, yt + 4, ramp[4]);
      else p.set(cx, yt + 3, ramp[3]);
    }, ramp);
  }
  // Schnur, leicht durchhängend
  for (let x = 2; x <= 77; x++) {
    const y = ropeY(x);
    s.set(x, y, 'walnut2').set(x, y + 1, 'walnut1');
    if (ropeY(x + 1) > y && x < 40) s.set(x, y + 2, 'walnut1');      // Stufe weich
    if (ropeY(x - 1) > y && x > 40) s.set(x, y + 2, 'walnut1');
  }
  // Nägel an den Enden
  for (const nx of [0, 78]) {
    s.part((p) => {
      p.rect(nx, 1, 2, 5, 'steel2').set(nx, 1, 'steel3');
    }, R.steel);
  }
  return s;
}

// ------------------------------------------------------------------ Luftballons

const TRAUBE = [[-1, 4], [4, 0], [1, 9], [6, 7], [3, 13]];

function luftballons(weg, frame) {
  const s = new Sprite(24, 62);
  const X = (lx) => 2 + 2 * lx, Y = (ly) => 2 + 2 * ly;
  const knot = [12, 53];
  const pos = [];
  for (let i = 4; i >= weg; i--) {
    const t = TRAUBE[i];
    const bob = Math.round(Math.sin(frame * Math.PI / 2 + i * 1.7));
    pos[i] = [X(t[0]), Y(t[1]) + bob];
  }
  for (let i = 4; i >= weg; i--) {
    const [bx, by] = pos[i];
    schnur(s, bx + 4 + (i % 2), by + 12, knot[0], knot[1], (bx + 4 - knot[0]) * 0.3);
  }
  if (weg >= 5) { // Schnurreste
    schnur(s, 11, 54, 9, 48, 2);
    schnur(s, 12, 54, 14, 49, -2);
  }
  // Gewicht
  s.part((p) => {
    p.rrect(9, 55, 6, 6, 'lilac2', 1);
    p.shadeShape('lilac2', R.lilac, { depth: 1, highlight: 1 });
    p.set(10, 56, 'lilac4');
  }, R.lilac);
  s.rect(10, 54, 4, 1, 'yellow2').set(11, 53, 'yellow3').set(12, 53, 'yellow1');
  for (let i = 4; i >= weg; i--) ballon(s, pos[i][0], pos[i][1], BALLON[i]);
  return s;
}

// ------------------------------------------------------------------ Geschenke

function band(p, x, y, w, h, r, vertical) {
  if (vertical) p.rect(x, y, 1, h, r[3]).rect(x + 1, y, w - 2, h, r[2]).rect(x + w - 1, y, 1, h, r[1]);
  else p.rect(x, y, w, 1, r[3]).rect(x, y + 1, w, h - 1, r[2]);
}

const MUSTER = ['dots', 'stripes', 'dots', 'diamonds'];

function geschenke(v, tipp, offen) {
  const s = new Sprite(36, 20);
  const [f, fb] = PAPIER[v], [f2, f2b] = PAPIER[(v + 1) % 4];
  // kleines Päckchen rechts
  s.part((p) => {
    p.rect(25, 11, 10, 8, f2[2]);
    p.shadeShape(f2[2], f2, { depth: 1, highlight: 1 });
    band(p, 28, 11, 4, 8, f2b, true);
    p.set(29, 10, f2b[2]).set(30, 10, f2b[1]);
  }, f2);
  if (offen) {
    s.part((p) => {
      p.rect(5, 11, 18, 8, f[2]);
      p.shadeShape(f[2], f, { depth: 1, highlight: 1 });
      p.pattern(6, 13, 16, 5, f[3], { kind: MUSTER[v], step: 4, only: f[2] });
      p.rect(5, 11, 18, 1, f[0]).rect(5, 12, 18, 1, f[3]);           // Öffnung: Innenwand dunkel, Vorderkante hell
      band(p, 12, 12, 4, 7, fb, true);
      p.set(8, 10, 'cream3').set(9, 10, 'cream4').set(18, 10, 'cream3').set(19, 9, 'cream4').set(19, 10, 'cream3'); // Seidenpapier
    }, f);
    // Deckel liegt links daneben
    s.part((p) => {
      p.rect(1, 16, 8, 3, f[1]).rect(1, 16, 8, 1, f[2]);
      p.rect(4, 16, 2, 3, fb[1]).set(4, 16, fb[2]);
    }, f);
    return s;
  }
  s.part((p) => {
    p.rect(5, 7, 18, 12, f[2]);
    p.shadeShape(f[2], f, { depth: 1, highlight: 1 });
    p.pattern(6, 9, 16, 9, f[3], { kind: MUSTER[v], step: 4, only: f[2] });
    band(p, 12, 7, 4, 12, fb, true);
    band(p, 5, 12, 18, 2, fb, false);
    p.rect(12, 12, 4, 2, fb[2]).set(12, 12, fb[3]);
  }, f);
  // Schleife
  s.part((p) => {
    p.ascii([
      '.ll......ll.',
      'l..l....l..d',
      'l..mkkkkm..d',
      '.mmdkkkkdmd.',
    ], { l: fb[3], m: fb[2], d: fb[1], k: fb[2] }, 8, 2);
    p.set(12, 4, fb[4]);
  }, fb);
  if (tipp > 0) s.sparkle(20, 9, 'white', 1, 'cream3');
  if (tipp > 1) s.sparkle(7, 15, 'white', 1, 'cream3');
  return s;
}

function ueberraschung(k) {
  const s = new Sprite(14, 12);
  if (k === 0) { // Teddy
    s.part((p) => {
      p.circle(3, 3, 2, 'walnut2').circle(10, 3, 2, 'walnut2');
      p.ellipse(6.5, 6.5, 5, 4, 'walnut2');
      p.shadeShape('walnut2', R.walnut, { depth: 1, highlight: 1 });
      p.set(3, 3, 'walnut4').set(10, 3, 'walnut4');
      p.ellipse(6.5, 8, 2, 1.2, 'walnut4');
      p.rect(6, 7, 2, 1, 'eye');
      p.eye(4, 5, { w: 1, h: 2 }).eye(9, 5, { w: 1, h: 2 });
      p.set(3, 8, 'cheek').set(10, 8, 'cheek');
    }, R.walnut);
  } else if (k === 1) { // Ball
    s.part((p) => {
      p.circle(6.5, 6, 4.5, 'red2');
      p.shadeEllipse(6.5, 6, 4.5, 4.5, R.red, { min: 1 });
      for (let x = 2; x <= 11; x++) p.set(x, 6 + (x > 3 && x < 10 ? 1 : 0), 'cream3').set(x, 5 + (x > 3 && x < 10 ? 1 : 0), 'cream4');
      p.set(4, 3, 'white');
    }, R.red);
  } else if (k === 2) { // Stern
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 2.4 : 5.6;
      pts.push([7 + Math.cos(a) * r, 6.3 + Math.sin(a) * r]);
    }
    s.part((p) => {
      p.poly(pts, 'yellow2');
      p.shadeShape('yellow2', R.yellow, { depth: 1, highlight: 1 });
      p.set(6, 4, 'yellow4');
    }, R.yellow);
  } else if (k === 3) { // Auto
    s.part((p) => {
      p.rrect(4, 2, 6, 4, 'blue2', 1);
      p.rrect(1, 5, 12, 4, 'blue2', 1);
      p.shadeShape('blue2', R.blue, { depth: 1, highlight: 1 });
      p.rect(5, 3, 2, 2, 'glass2').rect(8, 3, 1, 2, 'glass2').set(5, 3, 'glass4');
      p.set(12, 6, 'yellow3');
    }, R.blue);
    for (const wx of [2, 9]) {
      s.part((p) => { p.rect(wx + 1, 9, 2, 2, 'charcoal2').set(wx + 1, 9, 'steel3'); }, R.charcoal);
    }
  } else { // Blume
    s.part((p) => {
      p.rect(6, 6, 2, 5, 'green2').set(6, 6, 'green3');
      p.ellipse(9.5, 8.5, 1.5, 1, 'green2');
      p.shadeShape('green2', R.green, { depth: 1, highlight: 0 });
    }, R.green);
    s.part((p) => {
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        p.circle(7 + Math.cos(a) * 2.4, 4 + Math.sin(a) * 2.2, 1.4, 'pink2');
      }
      p.shadeShape('pink2', R.pink, { depth: 1, highlight: 1 });
      p.rect(6, 3, 2, 2, 'yellow2').set(6, 3, 'yellow4');
    }, R.pink);
  }
  return s;
}

// ------------------------------------------------------------------ Seifenblasenmaschine

const RAD = [[6, 5], [9, 8], [6, 11], [3, 8]];

function blasen(on, ph) {
  const s = new Sprite(20, 24);
  s.part((p) => {
    p.rrect(1, 11, 18, 12, 'teal2', 1);
    p.shadeShape('teal2', R.teal, { depth: 1, highlight: 1 });
    p.rect(2, 20, 16, 2, 'teal1').rect(2, 20, 16, 1, 'teal3');
    // Bläschen-Verzierung vorn
    for (const [cx, cy] of [[5, 16], [8, 14]]) {
      p.set(cx, cy - 1, 'teal4').set(cx - 1, cy, 'teal4').set(cx + 1, cy, 'teal3').set(cx, cy + 1, 'teal3');
    }
    // Lämpchen
    p.rrect(13, 13, 4, 4, 'teal0', 1);
    p.rect(14, 14, 2, 2, on ? 'yellow2' : 'teal1');
    p.set(14, 14, on ? 'yellow4' : 'teal2');
  }, R.teal);
  // Düse
  s.part((p) => { p.rect(14, 6, 2, 5, 'steel2').set(14, 6, 'steel3').set(14, 7, 'steel3').set(15, 10, 'steel1'); }, R.steel);
  // Rad mit Ring
  s.part((p) => {
    p.circle(6.5, 8.5, 4, 'porcelain3');
    p.shadeShape('porcelain3', R.porcelain, { depth: 1, highlight: 1 });
    p.circle(6.5, 8.5, 2, 'glass2');
    p.set(5, 7, 'glass4');
    const [mx, my] = RAD[ph];
    p.rect(mx, my, 2, 2, 'lilac2').set(mx, my, 'lilac3');
  }, R.porcelain);
  if (on) {
    const small = [[16, 3], [16, 2], [17, 3], [16, 2]][ph];
    s.rect(small[0], small[1], 2, 2, 'glass3').set(small[0], small[1], 'white');
    if (ph % 2 === 0) {
      s.rect(17, 0, 2, 1, 'glass1').rect(16, 1, 1, 2, 'glass1').rect(19, 1, 1, 2, 'glass1').rect(17, 3, 2, 1, 'glass1');
      s.set(17, 1, 'white');
    }
  }
  return s;
}

// ------------------------------------------------------------------ Partykiste

function kiste(offen, ballonBob) {
  const s = new Sprite(32, 42);
  // Körper
  s.part((p) => {
    p.rect(3, 27, 26, 14, 'blue3');
    p.shadeShape('blue3', R.blue, { depth: 1, highlight: 1 });
    p.rect(3, 37, 26, 3, 'blue2').rect(3, 37, 26, 1, 'blue4');   // Sockelstreifen
    tupfen(p, 6, 31, R.yellow);
    tupfen(p, 14, 31, R.pink);
    tupfen(p, 22, 31, R.green);
  }, R.blue);
  if (offen) {
    // Innenwand hinten, Konfetti und eine Luftschlange schauen heraus
    s.rect(3, 24, 26, 3, 'blue0').rect(3, 26, 26, 1, 'blue1');
    const bits = [[14, 23, R.yellow, 0], [20, 21, R.pink, 1], [24, 23, R.green, 0], [9, 22, R.red, 1], [17, 19, R.blue, 0], [27, 22, R.orange, 1]];
    for (const [bx, by, r, lage] of bits) {
      if (lage) s.rect(bx, by, 2, 3, r[2]).set(bx + 1, by + 2, r[1]);
      else s.rect(bx, by, 3, 2, r[2]).set(bx + 2, by + 1, r[1]);
    }
    schnur(s, 12, 25, 6, 16, 4, 'pink2');
    schnur(s, 13, 25, 7, 16, 4, 'pink3');
    // Deckel steht schräg offen (Scharnier links)
    s.part((p) => {
      p.poly([[1, 21], [10, 14], [13, 18], [4, 25]], 'blue1');
      p.poly([[1, 21], [10, 14], [11, 15], [2, 22]], 'blue2');
      p.rect(8, 17, 2, 2, 'yellow2').set(8, 17, 'yellow3');
    }, R.blue);
  } else {
    s.part((p) => {
      p.rect(1, 23, 30, 4, 'blue1');
      p.rect(1, 23, 30, 1, 'blue2').set(2, 23, 'blue4');
      p.rect(12, 24, 8, 2, 'yellow2').rect(12, 24, 8, 1, 'yellow3').set(19, 25, 'yellow1');
    }, R.blue);
  }
  if (ballonBob !== null) {
    const by = 2 + ballonBob;
    schnur(s, 20, by + 12, 20, 22, -1);
    ballon(s, 16, by, R.red);
  }
  return s;
}

// ------------------------------------------------------------------ Hand-Dinge, Posen

/** Ballon an der Schnur: Sprite 12 breit, Handpunkt bei x = 5, y = h. */
function ballonAnSchnur(ramp, schnurLen) {
  const H = 13 + 2 * schnurLen;                 // Ballon 12 + Schnur + 1 px Rand
  const s = new Sprite(12, H);
  schnur(s, 5, 12, 5, H - 1, 1);
  ballon(s, 1, 0, ramp);
  return s;
}

function geschenkItem() {
  const s = new Sprite(14, 12);
  s.part((p) => {
    p.rect(1, 3, 12, 8, 'lilac2');
    p.shadeShape('lilac2', R.lilac, { depth: 1, highlight: 1 });
    band(p, 5, 3, 4, 8, R.yellow, true);
    band(p, 1, 6, 12, 2, R.yellow, false);
    p.rect(5, 6, 4, 2, 'yellow2');
  }, R.lilac);
  s.part((p) => {
    p.rect(3, 1, 3, 2, 'yellow2').rect(8, 1, 3, 2, 'yellow2').rect(6, 2, 2, 1, 'yellow2');
    p.set(3, 1, 'yellow3').set(8, 1, 'yellow3').set(4, 2, 'yellow1').set(9, 2, 'yellow1');
  }, R.yellow);
  return s;
}

const KOPF = { k8: [8, 7], k9: [9, 8], k10: [10, 9] };

function augenbinde(k) {
  const [hw, hh] = KOPF[k];
  const e = Math.floor(hh / 2) - 1;             // Bandzeile relativ zu headTop
  const left = Math.floor(hw / 2) + 3;          // logische px links von F.x bis Sprite-Rand
  const W = 2 * (hw + 4) + 2, H = 2 * e + 9;
  const s = new Sprite(W, H);
  const bx = 1 + 4, by = 2 * e;                 // Band beginnt bei logisch x = F.x − floor(hw/2) − 1
  s.part((p) => {
    p.rect(bx, by, 2 * (hw + 2), 4, 'red2');
    p.rect(bx, by, 2 * (hw + 2), 1, 'red3').rect(bx, by + 3, 2 * (hw + 2), 1, 'red1');
    for (let x = bx + 3; x < bx + 2 * (hw + 2) - 1; x += 4) p.set(x, by + 1 + ((x >> 2) & 1), 'red4');
    // Knoten hinten (links) mit zwei Bändern
    p.rect(bx - 2, by + 1, 3, 3, 'red2').set(bx - 2, by + 1, 'red3');
    p.rect(bx - 4, by + 4, 2, 3, 'red2').set(bx - 4, by + 6, 'red1');
    p.rect(bx - 1, by + 4, 2, 3, 'red1').set(bx - 1, by + 4, 'red2');
  }, R.red);
  return { s, pivot: { x: 1 + 2 * left, y: 0 } };
}

function loeffel() {
  const s = new Sprite(8, 15);
  s.part((p) => {
    p.rect(3, 5, 2, 10, 'wood2').rect(3, 5, 1, 10, 'wood3');
    p.ellipse(3.5, 3, 2, 2, 'wood2');
    p.set(2, 2, 'wood4').set(4, 4, 'wood1');
  }, R.wood);
  return s;
}

function topf() {
  const s = new Sprite(14, 8);
  s.part((p) => {
    p.rrect(2, 2, 10, 4, 'steel2', 1);          // Boden (oben, Topf steht kopfüber)
    p.rect(1, 6, 12, 1, 'steel1');              // Rand
    p.shadeShape('steel2', R.steel, { depth: 1, highlight: 1 });
    p.rect(4, 3, 4, 1, 'steel4');
    p.rect(1, 3, 1, 2, 'steel1').rect(12, 3, 1, 2, 'steel1');   // Griffe
  }, R.steel);
  return s;
}

function pustenGesicht(k) {
  const [hw, hh] = KOPF[k];
  const s = new Sprite(2 * hw, 2 * hh);
  const ey = 2 * Math.floor(hh / 2);
  // zugekniffene Augen (^ ^)
  for (const ex of [4, 2 * hw - 8]) s.rect(ex + 1, ey, 2, 1, 'eye').set(ex, ey + 1, 'eye').set(ex + 3, ey + 1, 'eye');
  // Pausbacken
  for (const cx of [0, 2 * hw - 4]) s.rrect(cx, ey + 2, 4, 4, 'cheek', 1);
  // spitzer Mund
  const mx = hw;                                  // Kopfmitte (HD), auch bei ungerader Breite
  s.rect(mx - 1, ey + 4, 2, 2, 'mouth');
  return s;
}

function hut(v) {
  const [A, B] = HUT[v];
  const s = new Sprite(16, 13);
  s.part((p) => {
    for (let y = 4; y <= 12; y++) {
      const half = 1 + (y - 4) * 0.75;
      const x0 = Math.round(8 - half), x1 = Math.round(8 + half) - 1;
      for (let x = x0; x <= x1; x++) {
        const stripe = ((x + y) % 6 + 6) % 6 < 3;
        const ramp = stripe ? B : A;
        let c = ramp[2];
        if (x === x0) c = ramp[3];
        else if (x >= x1 - 1) c = ramp[1];
        p.set(x, y, c);
      }
    }
  }, A);
  s.part((p) => {
    p.circle(7.5, 2.5, 1.6, 'cream3');
    p.set(7, 2, 'cream4').set(8, 3, 'cream1');
  }, R.cream);
  return s;
}

// ------------------------------------------------------------------ Partikel, Symbole

function konfetti(ci, lage) {
  const s = new Sprite(4, 4), r = KONF[ci];
  if (lage === 0) s.rect(0, 0, 4, 1, r[3]).rect(0, 1, 4, 1, r[2]).set(3, 1, r[1]);
  else s.rect(0, 0, 1, 4, r[3]).rect(1, 0, 1, 4, r[2]).set(1, 3, r[1]);
  return s;
}

function ballonflug(f) {
  // Ballon mit Knoten und gewellter Schnur (6 px): Schnur und Knoten machen ihn auch klein als Luftballon kenntlich
  const s = new Sprite(8, 16), r = BALLON[f];
  s.part((p) => {
    p.ellipse(3.5, 4.5, 2.5, 3.5, r[2]);
    p.shadeEllipse(3.5, 4.5, 2.5, 3.5, r, { min: 1 });
    p.set(2, 2, 'white');
  }, r);
  s.rect(3, 9, 2, 1, r[1]);
  s.set(3, 10, SCHNUR).set(4, 11, SCHNUR).set(4, 12, SCHNUR).set(3, 13, SCHNUR).set(3, 14, SCHNUR).set(4, 15, SCHNUR);
  return s;
}

function papier(n) {
  const k = n >> 1, r = PAPIER[k][n & 1];
  const s = new Sprite(4, 2);
  s.rect(0, 0, 4, 1, r[3]).rect(0, 1, 4, 1, r[2]).set(3, 1, r[1]).set(0, 0, r[2]);
  return s;
}

function iconTorte() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(1, 8, 12, 5, 'pink3');                       // unten
    p.rect(1, 10, 12, 1, 'cream3');
    p.rect(3, 5, 8, 3, 'cream3');                       // oben
    p.set(5, 6, 'red2').set(9, 6, 'red2');
    p.rect(4, 2, 2, 3, 'red2').rect(9, 2, 2, 3, 'red2');   // Kerzen
  }, R.pink);
  for (const kx of [4, 9]) s.set(kx + 1, 0, 'yellow2').rect(kx, 1, 2, 1, 'yellow2');
  return s;
}

function iconBallon() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.ellipse(6, 4.5, 3.5, 4, 'red2');
    p.rect(5, 9, 2, 1, 'red2');
    p.set(4, 2, 'red4').set(4, 3, 'red4').set(5, 2, 'red4');
  }, R.red);
  schnur(s, 6, 11, 8, 13, 1, SCHNUR);
  return s;
}

function iconGeschenk() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(2, 5, 10, 7, 'lilac2');
    p.rect(6, 5, 2, 7, 'yellow2').rect(2, 7, 10, 1, 'yellow2');
    p.rect(2, 11, 4, 1, 'lilac1').rect(8, 11, 4, 1, 'lilac1');
  }, R.lilac);
  s.part((p) => {
    p.rect(4, 2, 2, 2, 'yellow2').rect(8, 2, 2, 2, 'yellow2').rect(6, 3, 2, 1, 'yellow2');
  }, R.yellow);
  return s;
}

function iconKonfetti() {
  const s = new Sprite(14, 14);
  const bits = [[0, 1, 'red1', 0], [6, 0, 'yellow1', 1], [11, 1, 'blue1', 0], [3, 5, 'green1', 1], [8, 5, 'red1', 0],
    [0, 10, 'yellow1', 0], [6, 9, 'blue1', 1], [12, 7, 'green1', 1], [10, 12, 'red1', 0], [3, 12, 'blue1', 1]];
  for (const [x, y, c, lage] of bits) { if (lage) s.rect(x, y, 2, 3, c); else s.rect(x, y, 3, 2, c); }
  return s;
}

// ------------------------------------------------------------------ Blatt bauen

const sheet = new SheetBuilder('party');
const seen = new Set();
const groups = {};
/** add() mit Doppelpunkt im Namen (Typ-Präfix): SheetBuilder prüft Namen ohne ':'. */
function add(name, sprite, opts = {}, group = 'typen') {
  if (seen.has(name)) throw new Error(`Frame ${name} doppelt`);
  seen.add(name);
  sheet.add(name.replace(/:/g, '__'), sprite, opts);
  sheet.items[sheet.items.length - 1].name = name;
  (groups[group] || (groups[group] = [])).push(sprite);
}

for (const n of [1, 3, 5]) for (let b = 0; b <= 3; b++) add(`party:torte.kerzen${n}.biss${b}`, torte(14, n, b), { pivot: { x: 2, y: 28 } }, 'torte');
for (const n of [1, 3, 5]) for (let b = 0; b <= 3; b++) add(`party:tischtorte.kerzen${n}.biss${b}`, torte(12, n, b), { pivot: { x: 2, y: 28 } }, 'torte');
for (let f = 0; f < 3; f++) add(`party:torte.flamme.${f}`, flamme(f), { tag: 'party:torte.flamme', duration: 333, pivot: { x: 2, y: 4 } }, 'klein');

add('party:girlande', girlande('ruhe', 0), { pivot: { x: 0, y: 16 } }, 'girlande');
for (let f = 0; f < 4; f++) add(`party:girlande.ruhe.${f}`, girlande('ruhe', f), { tag: 'party:girlande.ruhe', duration: 400, pivot: { x: 0, y: 16 } }, 'girlande');
for (let f = 0; f < 4; f++) add(`party:girlande.wackeln.${f}`, girlande('wackeln', f), { tag: 'party:girlande.wackeln', duration: 90, pivot: { x: 0, y: 16 } }, 'girlande');

for (let k = 0; k < 5; k++) for (let f = 0; f < 4; f++) {
  add(`party:luftballons.weg${k}.${f}`, luftballons(k, f), { tag: `party:luftballons.weg${k}`, duration: 650, pivot: { x: 2, y: 62 } }, 'ballons');
}
add('party:luftballons.weg5', luftballons(5, 0), { pivot: { x: 2, y: 62 } }, 'ballons');

for (let v = 0; v < 4; v++) {
  for (let t = 0; t < 3; t++) add(`party:geschenke.v${v}.tipp${t}`, geschenke(v, t, false), { pivot: { x: 4, y: 20 } }, 'geschenke');
  add(`party:geschenke.v${v}.offen`, geschenke(v, 0, true), { pivot: { x: 4, y: 20 } }, 'geschenke');
}
for (let k = 0; k < 5; k++) add(`party:geschenke.was${k}`, ueberraschung(k), {}, 'klein');

add('party:seifenblasenmaschine.aus', blasen(false, 0), { pivot: { x: 0, y: 24 } }, 'geschenke');
for (let f = 0; f < 4; f++) add(`party:seifenblasenmaschine.an.${f}`, blasen(true, f), { tag: 'party:seifenblasenmaschine.an', duration: 250, pivot: { x: 0, y: 24 } }, 'geschenke');

for (let f = 0; f < 2; f++) add(`party:partykiste.aus.${f}`, kiste(false, -f), { tag: 'party:partykiste.aus', duration: 700, pivot: { x: 2, y: 42 } }, 'kiste');
add('party:partykiste.aus.offen', kiste(true, 0), { pivot: { x: 2, y: 42 } }, 'kiste');
add('party:partykiste.an', kiste(true, null), { pivot: { x: 2, y: 42 } }, 'kiste');

add('item.party:ballon', ballonAnSchnur(R.red, 10), { pivot: { x: 5, y: 33 } }, 'figur');
for (let f = 0; f < 5; f++) add(`item.party:ballon.v${f}`, ballonAnSchnur(BALLON[f], 10), { pivot: { x: 5, y: 33 } }, 'figur');
add('item.party:geschenk', geschenkItem(), { pivot: { x: 6, y: 12 } }, 'figur');

add('pose.party:ballon_halten.over', ballonAnSchnur(R.yellow, 8), { pivot: { x: 5, y: 29 } }, 'figur');
for (const k of ['k8', 'k9', 'k10']) {
  const { s, pivot } = augenbinde(k);
  add(`pose.party:topfschlagen.over.${k}`, s, { pivot }, 'figur');
}
add('pose.party:topfschlagen.over.loeffel', loeffel(), { pivot: { x: 3, y: 15 } }, 'figur');
add('pose.party:topfschlagen.over.topf', topf(), {}, 'figur');

for (const k of ['k8', 'k9', 'k10']) add(`fig.gesicht.${k}.party:pusten`, pustenGesicht(k), { pivot: { x: 0, y: 0 } }, 'figur');
for (const k of ['k8', 'k9', 'k10']) for (let v = 0; v < 4; v++) add(`fig.kopf.${k}.party:hut.${v}`, hut(v), { pivot: { x: 7, y: 13 } }, 'figur');

for (let c = 0; c < 7; c++) for (let l = 0; l < 2; l++) add(`p.party:konfetti.${c * 2 + l}`, konfetti(c, l), { pivot: { x: 0, y: 0 } }, 'klein');
for (let f = 0; f < 5; f++) add(`p.party:ballonflug.${f}`, ballonflug(f), { pivot: { x: 3, y: 5 } }, 'klein');
for (let n = 0; n < 8; n++) add(`p.party:papier.${n}`, papier(n), { pivot: { x: 0, y: 0 } }, 'klein');

add('icon.party:torte', iconTorte(), {}, 'icons');
add('icon.party:ballon', iconBallon(), {}, 'icons');
add('icon.party:geschenk', iconGeschenk(), {}, 'icons');
add('icon.party:konfetti', iconKonfetti(), {}, 'icons');

// Prüfen: Farben nur aus PAL, Alpha nur 0/255
const PALSET = new Set(Object.values(PAL).map((c) => c.toLowerCase()));
for (const it of sheet.items) {
  for (const c of it.sprite.colours()) {
    if (c.length !== 7) throw new Error(`${it.name}: Alpha in ${c}`);
    if (!PALSET.has(c)) console.warn(`Warnung: ${it.name} nutzt fremde Farbe ${c}`);
  }
}

sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  for (const [g, list] of Object.entries(groups)) {
    const cols = { torte: 4, girlande: 3, ballons: 6, geschenke: 5, kiste: 4, figur: 6, klein: 8, icons: 4 }[g] || 4;
    const out = contactSheet(join(dir, `party-${g}.png`), list, { scale: g === 'klein' || g === 'icons' ? 8 : 4, cols: cols * 2, night: true });
    console.log(`Vorschau: ${out}`);
  }
}
