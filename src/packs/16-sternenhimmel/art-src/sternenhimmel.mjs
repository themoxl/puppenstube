// HD-Grafik für das Pack „Gute Nacht & Sterne“ (sternenhimmel), plan/04 H2 Teil 1 (nur Grafik).
// Start: node src/packs/16-sternenhimmel/art-src/sternenhimmel.mjs [--vorschau]
// Schreibt art/sternenhimmel.png + .json (Aseprite „hash“). Quelle: src/packs/16-sternenhimmel.js.
//
// Frame-Name → Herkunft im Pack-Code (logische Größe → HD-px; Pivot nur, wo abweichend)
// Typen (draw(x, y, w, h, s, S, o, night)):
//   sternenhimmel:sternenprojektor.aus         drawProjektor, s.on = false (10×10 → 20×20)
//   sternenhimmel:sternenprojektor.an.0-5      drawProjektor, s.on: Sternlöcher drehen (floor(S.time·1,5) % 6),
//                                              Tag …an, 667 ms; 20×22, Pivot {0,22} (Lichtpunkt über der Kugel, y−1)
//   sternenhimmel:nachttisch.zu                drawNachttisch, s.open ≤ 0: Buch zu (10×10 → 20×20)
//   sternenhimmel:nachttisch.offen.0-3         drawNachttisch, s.open > 0: Seite blättert, k = min(3, floor((1,6−open)·5));
//                                              Stufen, Tag …offen. Die Bilderblase darüber kommt aus blase.bild + motiv.*
//   sternenhimmel:spieluhr.aus                 drawSpieluhr, s.bis ≤ S.time (10×10, Wandbrett x−1…x+10 → 24×22,
//                                              Pivot {2,22}: Brett ragt 1 px links/rechts über, Figürchen-Kopf oben)
//   sternenhimmel:spieluhr.an.0-3              drawSpieluhr, spielt: Figürchen dreht sich (floor(S.time·3) % 4),
//                                              Kurbel wechselt; Tag …an, 333 ms
//   sternenhimmel:teleskop                     drawTeleskop, Tag (14×20 → 28×40)
//   sternenhimmel:teleskop.nacht               drawTeleskop, night: Linse glassNight mit Glanz
//   sternenhimmel:nachtlicht.an / .aus         drawNachtlicht (MOND_AN / MOND_DUNKEL) (10×10 → 20×20);
//                                              .an wird auch im Glanz-Durchgang (nachtlichtGlanz) gezeichnet
//   sternenhimmel:schein.<aussen|weit|mitte|nah|kern>  nachtlichtGlanz: warmer Schein um den Mond, fünf runde
//                                              Scheiben (Radius 12,5 … 4,5 logisch, Rand gedithert), Pivot Mitte;
//                                              der Code legt sie mit globalAlpha übereinander (Bild voll deckend)
//   sternenhimmel:ueberraschung.zu.0-3         drawUeberraschung, !s.leer: Funkelpunkt wandert (floor(S.time·2) % 4),
//                                              Tag …zu, 500 ms (10×9 → 20×18)
//   sternenhimmel:ueberraschung.leer           drawUeberraschung, s.leer: offen, Deckel daneben
// Teleskop-Ausschnitt (drawTeleskop → ausschnitt(x−1, y−16), solange s.zeig > S.time):
//   sternenhimmel:teleskop.blick.<m>[.nacht]   m = mond, ringplanet, herz, boot, katze (BLICK, BLICK_NAME);
//                                              16×14 → 32×28, unten links bei (x−1, y−2) des Teleskops
// Render-Hooks:
//   sternenhimmel:schnuppe                     hookSchnuppe (Sternschnuppe, Alpha im Code); 26×14, Pivot {2,10} = Kopf (x, y)
//   sternenhimmel:eule.wach / .zu              hookEule → zeichneEule (Augen auf / zu bei dl > 0,45 oder Blinzeln)
//   sternenhimmel:eule.ruft.0-1                zeichneEule, ruft: Schnabel offen, Flügel schlagen (floor(S.time·6) % 2),
//                                              Tag …ruft, 167 ms; Wippen bleibt Code (y−1). 20×20, Pivot {8,20} = (x+3, y+9)
//   sternenhimmel:blase.bild.0 / .1            bildblase: erst nur das Schwänzchen, dann die Blase (weiß, Rand ink)
//   sternenhimmel:blase.traum.0-2              traumblase: Punkt, zwei Punkte, Wolke (TRAUM, Rand inkSoft)
//                                              alle Blasen 30×32, Pivot {8,0} = linke obere Ecke der Blase (x, y)
//   sternenhimmel:motiv.<m>                    MOTIV 5×5 → 10×10, in der Blase bei (x+3, y+2): stern, mond, schaf,
//                                              katze, ball, apfel, ente, buch, blume, haus, herz, pferd
//   (projizieren: Sterne im Zimmer und Glühwürmchen-Bewegung bleiben Code, R2/P2 + Alpha)
//   p.sternenhimmel:gluehwuermchen             Glühwürmchen-Punkt für gluehwuermchen() (optional, 6×6, Pivot Mitte)
// Posen mit overlay:
//   pose.sternenhimmel:lesen.over              Bilderbuch vor dem Bauch (11×6 → 24×14 mit Rand), Pivot {11,1} = (F.x, F.bodyTop)
//   pose.sternenhimmel:zaehneputzen.over       Zahnbürste + Schaum (6×3 → 14×8 mit Rand), Pivot {3,3} = (F.x, F.headTop+F.hh−2)
//   (lauschen, schauen, umziehen, druecken, auspacken: nur Arme/Gesicht/Wippen, keine eigenen Frames)
// charLayers:
//   fig.kopf.<k8|k9|k10>.sternenhimmel:schlafmuetze           drawMuetze stehend; Pivot = Kopfmitte (hx + hw/2, F.headTop),
//                                                              hx = F.x − floor(hw/2) (wie die Kopf-Frames in hd/figuren)
//   fig.kopf.<k8|k9|k10>.sternenhimmel:schlafmuetze.liegen    drawMuetze bei Schlafpose (liegt auf dem Kissen);
//                                                              Pivot = (F.x − 8, F.y − F.hh + 2)
// Partikel / Symbole / Album:
//   p.sternenhimmel:sternchen                  particles[T_STERN] (Plus-Stern in LICHT), 6×6, Pivot {3,3}
//   icon.sternenhimmel:buch                    icons[I_BUCH] (Miteinander-Rad „Vorlesen“), 14×14
//   sternenhimmel:sticker_<name>               Album-Sticker (STICKER: sternschnuppe, mond, ringplanet, herz, boot,
//                                              katze), 14×14, linke obere Ecke = (x, y) der alten draw(x, y)
// Keine items, species, looks, faces, Orte (backdrop) in diesem Pack.
import { Sprite, RAMPS, hd } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const ID = 'sternenhimmel';
const n = (k) => `${ID}:${k}`;

// Rampen [Umriss, Schatten, Grund, Licht, Glanz]
const WOOD = RAMPS.wood, WALNUT = RAMPS.walnut, GOLD = RAMPS.gold, STEEL = RAMPS.steel;
const RED = RAMPS.red, PINK = RAMPS.pink, BLUE = RAMPS.blue, LILAC = RAMPS.lilac, CREAM = RAMPS.cream;
const YEL = RAMPS.yellow, ORA = RAMPS.orange, GRN = RAMPS.green, NIGHTR = RAMPS.night, SKY = RAMPS.sky;
const KUGEL = ['#2f3f78', '#4a5296', '#6a6fb6', '#a596cc', '#cdbfe8'];   // blau-lila Kugel (KUGEL des Codes)
const MOND = ['#dea23a', '#f7c95a', '#fff3b0', '#fffaf2', '#ffffff'];    // Mond an: Rand gelb, Grund LICHT
const MOND_AUS = RAMPS.birch;                                              // Mond aus: gedämpft
const PAKET = BLUE;
const LICHT = '#fff3b0';                                                   // = fire4
const LINIE = 'lavender1';
const TRAUM = 'lavender4';

// ---------------------------------------------------------------------------------------------
// Sternenprojektor
function projektor(on, f) {
  const oy = on ? 2 : 0;
  const s = new Sprite(20, 20 + oy);
  // Hals (Messing), dann Kugel, dann Fuß (Holz)
  s.part((p) => {
    p.rect(7, oy + 14, 6, 3, GOLD[2]).rect(7, oy + 14, 2, 3, GOLD[3]).rect(11, oy + 14, 2, 3, GOLD[1]);
  }, GOLD);
  s.part((p) => {
    p.shadeEllipse(9.5, oy + 7.5, 6.5, 6.5, KUGEL, { bands: 1.1 });
    // Band um den Äquator (Messingring der Lampe)
    for (let x = 3; x <= 16; x++) {
      const y = oy + 8 + Math.round(Math.abs(x - 9.5) < 5 ? 1 : 0);
      if (p.get(x, y) !== null) p.set(x, y, GOLD[x < 8 ? 3 : 2]);
    }
    p.rect(6, oy + 2, 2, 1, KUGEL[4]).set(5, oy + 3, KUGEL[4]);          // Glanz oben links
  }, KUGEL);
  // Sternlöcher (LOCH_Y/LOCH_X, Spalte dreht sich)
  const LY = [2, 3, 4, 5, 3], LX = [0, 3, 1, 4, 5];
  for (let i = 0; i < 5; i++) {
    const x = 4 + 2 * ((LX[i] + f) % 6) - 1, y = oy + 2 * LY[i] - 1;
    if (on) {
      s.set(x, y, LICHT).set(x + 1, y, 'white').set(x, y + 1, LICHT).set(x + 1, y + 1, LICHT);
    } else {
      s.set(x, y, KUGEL[0]).set(x + 1, y, KUGEL[1]).set(x, y + 1, KUGEL[1]).set(x + 1, y + 1, KUGEL[3]);
    }
  }
  s.part((p) => {
    p.rect(4, oy + 17, 12, 2, WOOD[2]).rect(4, oy + 17, 12, 1, WOOD[3]).rect(14, oy + 17, 2, 2, WOOD[1]);
    p.set(5, oy + 17, WOOD[4]);
  }, WOOD);
  if (on) s.rect(9, 0, 2, 1, LICHT).set(9, 1, 'white').set(10, 1, LICHT);   // Lichtpunkt oben
  return s;
}

// ---------------------------------------------------------------------------------------------
// Nachttisch mit Bilderbuch
function schraenkchen(s) {
  s.part((p) => {
    p.rect(1, 18, 3, 2, WALNUT[2]).rect(16, 18, 3, 2, WALNUT[2]);       // Füßchen
  }, null);
  s.part((p) => {
    p.rect(1, 8, 18, 10, WOOD[2]);
    p.rect(1, 8, 18, 1, WOOD[3]).rect(1, 8, 1, 10, WOOD[3]).rect(18, 8, 1, 10, WOOD[1]).rect(1, 17, 18, 1, WOOD[1]);
    // Schublade
    p.rect(3, 11, 14, 5, WOOD[1]).rect(4, 12, 12, 3, WOOD[2]).rect(4, 12, 12, 1, WOOD[3]);
    p.rect(8, 13, 4, 2, YEL[2]).set(8, 13, YEL[4]).set(11, 14, YEL[1]); // Knauf
  }, WOOD);
  s.part((p) => {                                                        // Deckplatte, steht über
    p.rect(1, 6, 18, 2, WOOD[3]).rect(1, 6, 18, 1, WOOD[4]).rect(17, 7, 2, 1, WOOD[2]);
  }, WOOD);
}
function nachttisch(offen, k) {
  const s = hd(10, 10);
  schraenkchen(s);
  if (!offen) {
    s.part((p) => {
      p.rect(4, 2, 12, 3, RED[2]).rect(4, 2, 12, 1, RED[3]).set(5, 2, RED[4]);
      p.rect(5, 4, 10, 1, CREAM[3]).rect(14, 3, 1, 2, CREAM[2]);       // Seitenschnitt vorn
      p.rect(4, 4, 1, 1, RED[1]).rect(15, 2, 1, 3, RED[1]);
    }, RED);
    return s;
  }
  s.part((p) => {
    p.rect(2, 4, 16, 1, RED[2]).rect(2, 4, 16, 1, RED[1]);               // Deckel unten
    p.rect(2, 2, 8, 2, CREAM[3]).rect(10, 2, 8, 2, CREAM[2]);           // Seiten
    p.rect(9, 2, 2, 2, CREAM[1]);                                         // Falz
    p.set(4, 2, BLUE[2]).set(13, 2, YEL[2]).set(15, 3, GRN[2]);          // kleine Bilder
  }, RED);
  // Seite blättert von rechts zur Mitte (k 0…3)
  const tip = 16 - 2 * k;
  s.part((p) => {
    p.line(10, 1, tip, 0, CREAM[3]);
    p.line(10, 2, tip + (k < 3 ? 1 : 0), 1, CREAM[3]);
  }, null);
  return s;
}

// ---------------------------------------------------------------------------------------------
// Spieluhr auf dem Wandbrett
function spieluhr(spielt, f) {
  const s = new Sprite(24, 22);
  const oy = 2;
  // Wandbrett (x−1 … x+10), Kante ohne extra Umriss
  s.rect(0, oy + 16, 24, 4, WOOD[2]).rect(0, oy + 16, 24, 1, WOOD[3]).rect(0, oy + 18, 24, 1, WOOD[1]).rect(0, oy + 19, 24, 1, WOOD[0]);
  s.rect(0, oy + 16, 1, 4, WOOD[0]).rect(23, oy + 16, 1, 4, WOOD[0]).set(1, oy + 16, WOOD[4]);
  // Kurbel (rechts am Kästchen), beim Spielen abwechselnd oben/unten
  const unten = spielt && f % 2 === 1;
  s.part((p) => {                                                        // goldener Aufziehschlüssel
    p.rect(20, oy + 11, 2, 2, GOLD[2]).set(20, oy + 11, GOLD[3]);
    p.rect(21, unten ? oy + 12 : oy + 8, 2, 4, GOLD[3]).set(22, unten ? oy + 15 : oy + 11, GOLD[1]);
    p.set(21, unten ? oy + 12 : oy + 8, GOLD[4]);
  }, GOLD);
  // Kästchen
  s.part((p) => {
    p.rect(4, oy + 8, 16, 8, PINK[3]);
    p.rect(4, oy + 8, 16, 2, PINK[4]).rect(4, oy + 10, 16, 1, PINK[2]);  // Deckel
    p.rect(18, oy + 8, 2, 8, PINK[2]).rect(4, oy + 15, 16, 1, PINK[2]);
    p.rect(6, oy + 11, 12, 2, YEL[2]).rect(6, oy + 11, 12, 1, YEL[3]).rect(16, oy + 12, 2, 1, YEL[1]); // Goldband
    p.set(11, oy + 13, PINK[1]).set(12, oy + 13, PINK[1]);              // Schlüsselloch-Herz
    p.set(5, oy + 8, 'white');
  }, PINK);
  // Figürchen dreht sich: Arm links (f < 2) oder rechts, Rock glänzt reihum
  // (Zeilen 0…8 über dem Deckel, Deckel ab Zeile 10)
  s.part((p) => {
    p.rect(11, 0, 2, 1, 'hairBlond1');                                   // Haarknoten
    p.rect(10, 1, 4, 3, 'skinPale2');                                    // Kopf
    p.rect(10, 1, 4, 1, 'hairBlond2').set(10, 2, 'hairBlond2').set(13, 2, 'hairBlond1');
    p.set(11, 3, 'cheek');
    p.rect(11, 4, 2, 2, LILAC[2]).set(11, 4, LILAC[3]);                 // Leibchen
    p.rect(9, 6, 6, 1, PINK[3]).rect(8, 7, 8, 1, PINK[2]).rect(9, 8, 6, 1, PINK[1]);   // Tutu
    p.set(8 + 2 * f, 7, 'white').set(9 + 2 * f, 7, PINK[4]);             // Glanz wandert reihum
  }, 'auto');
  const arm = 'skinPale0';
  if (f < 2) s.set(9, 4, arm).set(8, 3, arm).set(7, 2, 'skinPale1').set(13, 5, arm).set(14, 5, 'skinPale1');
  else s.set(14, 4, arm).set(15, 3, arm).set(16, 2, 'skinPale1').set(10, 5, arm).set(9, 5, 'skinPale1');
  return s;
}

// ---------------------------------------------------------------------------------------------
// Teleskop
/** Schräges Rohr mit Rampe: Pixel quer zur Achse bekommen Licht oben, Schatten unten. */
function rohr(p, x0, y0, x1, y1, hw, ramp, ringe = []) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
  const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;          // n zeigt nach unten rechts
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const px = x + 0.5 - x0, py = y + 0.5 - y0;
    const t = px * ux + py * uy, u = px * nx + py * ny;
    if (t < 0 || t > L) continue;
    const w = hw + (t > L - 4 ? 1 : 0);                        // Objektiv etwas dicker
    if (Math.abs(u) > w) continue;
    let c = ramp[2];
    if (u < -w + 1.2) c = ramp[4];
    else if (u < -w + 2.4) c = ramp[3];
    else if (u > w - 1.6) c = ramp[1];
    for (const r of ringe) if (Math.abs(t - r) < 0.8) c = u < 0 ? ramp[2] : ramp[1];
    p.set(x, y, c);
  }
}
function teleskop(night) {
  const s = hd(14, 20);
  // Dreibein (dünn, ohne Umriss)
  for (const [ax, bx] of [[12, 8], [17, 17], [21, 24]]) {
    s.thickLine(ax, 25, bx, 38, 0.6, WOOD[1]);
    s.line(ax, 25, bx, 38, WOOD[2]);
    s.set(bx, 39, WOOD[0]).set(bx + 1, 39, WOOD[0]);
  }
  s.line(13, 31, 22, 31, WOOD[1]);                                        // Querstrebe
  // Halter
  s.part((p) => p.box(10, 21, 10, 6, STEEL, { outline: false }).set(14, 24, STEEL[1]), STEEL);
  // Rohr vom Okular (unten links) zum Objektiv (oben rechts)
  s.part((p) => rohr(p, 4, 22, 23, 9, 2.6, GOLD, [9, 16]), GOLD);
  // Okular
  s.part((p) => p.rect(2, 21, 3, 5, STEEL[2]).rect(2, 21, 1, 5, STEEL[3]).rect(4, 21, 1, 5, STEEL[1]), STEEL);
  // Linse
  const L = night ? ['#141838', '#2b3566', '#2b3566', '#4a5296', '#ffffff'] : RAMPS.glass;
  s.rect(24, 6, 2, 6, L[2]).rect(24, 6, 1, 2, L[3]).rect(25, 10, 1, 2, L[1]);
  if (night) s.set(24, 7, 'white');
  else s.set(24, 7, L[4]);
  return s;
}

// ---------------------------------------------------------------------------------------------
// Himmelsmotive (14×14) für Teleskop-Ausschnitt und Sticker
let TAG = false;   // Sternbild auf Taghimmel: kräftigere Sterne und Linien (sonst blass auf Hellblau)
function stern(p, x, y, big = false) {
  const arm = TAG ? YEL[2] : LICHT, tip = TAG ? YEL[1] : 'lamp1';
  p.set(x, y, 'white');
  p.set(x - 1, y, arm).set(x + 1, y, arm).set(x, y - 1, arm).set(x, y + 1, arm);
  if (big) p.set(x - 2, y, tip).set(x + 2, y, tip).set(x, y - 2, tip).set(x, y + 2, tip);
}
function sternbild(p, ox, oy, pts, edges, big) {
  for (const [a, b] of edges) p.line(ox + pts[a][0], oy + pts[a][1], ox + pts[b][0], oy + pts[b][1], TAG ? 'lavender0' : LINIE);
  pts.forEach(([x, y], i) => stern(p, ox + x, oy + y, big.includes(i)));
}
const BLICK = {
  mond(p, ox, oy) {
    const m = new Sprite(14, 14);
    m.shadeEllipse(6, 7, 5.5, 5.5, MOND);
    m.ellipse(9.5, 4.5, 4.5, 4.5, null);
    for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) {          // Rand innen dunkler
      const c = m.get(x, y);
      if (c && (m.get(x + 1, y) === null || m.get(x, y - 1) === null) && x > 4) m.set(x, y, MOND[1]);
    }
    m.set(3, 6, MOND[1]).set(4, 9, MOND[1]).set(3, 8, MOND[1]);           // Krater
    m.outline(MOND[0]);
    p.blit(m, ox, oy);
  },
  ringplanet(p, ox, oy) {
    const m = new Sprite(14, 14);
    const ring = (vorn) => {                                              // flache Ellipse, hinten/vorn getrennt
      for (let x = 0; x <= 13; x++) {
        const dx = (x + 0.5 - 7) / 6.8;
        if (Math.abs(dx) > 1) continue;
        const dy = Math.sqrt(1 - dx * dx) * 2.2;
        if (vorn) m.set(x, Math.round(7.5 + dy), PINK[2]).set(x, Math.round(7.5 + dy) - 1, PINK[3]);
        else m.set(x, Math.round(7.5 - dy), PINK[1]);
      }
    };
    ring(false);
    m.part((q) => {
      q.shadeEllipse(6.5, 7, 4, 4, ORA);
      q.rect(4, 6, 6, 1, ORA[1]).rect(4, 8, 6, 1, ORA[3]);                // Streifen
      q.set(4, 4, ORA[4]);
    }, ORA);
    ring(true);
    p.blit(m, ox, oy);
  },
  herz(p, ox, oy) {
    sternbild(p, ox, oy, [[3, 2], [7, 4], [11, 2], [13, 7], [7, 12], [1, 7]],
      [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]], [4]);
  },
  boot(p, ox, oy) {
    sternbild(p, ox, oy, [[7, 1], [11, 7], [1, 8], [13, 8], [4, 12], [10, 12], [7, 8]],
      [[0, 6], [0, 1], [1, 6], [2, 3], [2, 4], [4, 5], [5, 3]], [0]);
  },
  katze(p, ox, oy) {
    sternbild(p, ox, oy, [[2, 1], [5, 5], [9, 5], [12, 1], [12, 8], [9, 12], [5, 12], [2, 8]],
      [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]], [0, 3]);
  },
};
const BLICK_NAME = ['mond', 'ringplanet', 'herz', 'boot', 'katze'];

function ausschnitt(m, night) {
  const s = new Sprite(32, 28);
  s.ellipse(15.5, 13.5, 15, 13, 'ink');
  s.ellipse(15.5, 13.5, 14, 12, GOLD[2]);
  s.ellipse(15.5, 13.5, 13, 11, night ? NIGHTR[1] : SKY[2]);
  if (night) {
    s.ditherEllipse(15.5, 13.5, 13, 11, NIGHTR[2], { only: NIGHTR[1] });
    s.ellipse(15.5, 13.5, 10.5, 8.5, NIGHTR[1]);
    for (const [x, y] of [[6, 10], [25, 8], [23, 20], [8, 19]]) s.set(x, y, 'white');
  } else {
    s.ellipse(11, 8, 5, 3, SKY[3]);
    s.ellipse(15.5, 13.5, 13, 11, null);  // nur innen zeichnen: neu füllen
    s.ellipse(15.5, 13.5, 13, 11, SKY[2]);
    s.rect(7, 6, 5, 1, SKY[3]).rect(6, 7, 3, 1, SKY[3]);
  }
  // Messingrand: Licht oben links, Schatten unten rechts
  for (let y = 0; y < 28; y++) for (let x = 0; x < 32; x++) {
    if (s.get(x, y) !== GOLD[2]) continue;
    const ux = x + 0.5 - 15.5, uy = y + 0.5 - 13.5;
    if (ux + uy < -8) s.set(x, y, GOLD[3]);
    else if (ux + uy > 8) s.set(x, y, GOLD[1]);
  }
  TAG = !night;
  BLICK[m](s, 9, 7);
  TAG = false;
  return s;
}

// ---------------------------------------------------------------------------------------------
// Nachtlicht: Mond mit schlafendem Gesicht
function nachtlicht(on) {
  const R = on ? MOND : MOND_AUS;
  const s = hd(10, 10);
  s.part((p) => {
    p.shadeEllipse(9.5, 9.5, 8.6, 8.6, R, { bands: 1.15 });
    p.ellipse(14, 5.5, 7.4, 7.4, null);
    p.set(3, 6, R[4]).set(4, 5, R[4]);                                   // Glanz
  }, on ? 'yellow1' : RAMPS.birch[1]);
  // schlafendes Auge und Wange
  const ink = 'inkSoft';
  s.set(4, 10, ink).set(5, 11, ink).set(6, 11, ink).set(7, 10, ink);
  s.rect(4, 13, 2, 1, on ? 'cheek' : 'coral3');
  s.set(7, 14, ink).set(8, 15, ink);                                      // kleines Lächeln
  return s;
}

// Nachtlicht-Schein: runde Scheibe mit weichem Rand (Bayer-Dither nach außen dünner), voll deckend. nachtlichtGlanz
// legt fünf davon (außen → Kern) mit globalAlpha übereinander, so wird der Schein zur Mitte hin stetig heller.
// r = Radius in HD-px (Bild 2r × 2r, Pivot Mitte), weich = Breite des gedithert auslaufenden Randes.
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
function schein(r, weich, c) {
  const s = new Sprite(2 * r, 2 * r);
  const m = r - 0.5;
  for (let y = 0; y < 2 * r; y++) {
    for (let x = 0; x < 2 * r; x++) {
      const d = Math.hypot(x - m, y - m);
      const k = (r - 0.5 - d) / weich;                                    // 0 am Rand, 1 innen
      if (k >= 1 || (k > 0 && k > (BAYER[y & 3][x & 3] + 0.5) / 16)) s.set(x, y, c);
    }
  }
  return s;
}
const SCHEIN = [['aussen', 25, 2.5, RAMPS.lamp[2]], ['weit', 21, 2.5, RAMPS.lamp[2]], ['mitte', 17, 2, RAMPS.lamp[2]],
  ['nah', 13, 2, RAMPS.lamp[3]], ['kern', 9, 2, RAMPS.lamp[3]]];

// ---------------------------------------------------------------------------------------------
// Überraschung (Geschenk)
const FUNKEL = [[3, 5], [17, 5], [17, 15], [2, 15]];
function geschenk(k) {
  const s = hd(10, 9);
  s.part((p) => {                                                        // Karton
    p.rect(1, 9, 18, 8, PAKET[2]).rect(1, 9, 1, 8, PAKET[3]).rect(17, 9, 2, 8, PAKET[1]).rect(1, 16, 18, 1, PAKET[1]);
    for (const [x, y] of [[4, 12], [14, 11], [15, 15]]) p.set(x, y, YEL[2]).set(x + 1, y, YEL[3]);
  }, PAKET);
  s.part((p) => {                                                        // Deckel
    p.rect(0, 6, 20, 4, PAKET[3]).rect(0, 6, 20, 1, PAKET[4]).rect(0, 9, 20, 1, PAKET[2]).rect(18, 7, 2, 2, PAKET[2]);
  }, PAKET);
  s.rect(8, 6, 4, 11, PINK[2]).rect(8, 6, 1, 11, PINK[3]).rect(11, 6, 1, 11, PINK[1]);   // Band
  s.part((p) => {                                                        // Schleife
    p.ellipse(5.5, 3, 2.5, 2, PINK[2]).ellipse(14.5, 3, 2.5, 2, PINK[2]);
    p.set(5, 3, PINK[1]).set(14, 3, PINK[1]).set(4, 2, PINK[4]).set(13, 2, PINK[4]);
    p.rect(8, 3, 4, 3, PINK[3]).set(8, 3, PINK[4]).rect(11, 4, 1, 2, PINK[1]);
  }, PINK);
  const [fx, fy] = FUNKEL[k];
  s.sparkle(fx, fy, 'white', 1, LICHT);
  return s;
}
function geschenkLeer() {
  const s = hd(10, 9);
  s.part((p) => {                                                        // Deckel lehnt schräg hinten rechts
    p.poly([[9, 7], [16, 0.5], [20, 4.5], [13, 11]], PAKET[3]);
    p.line(10, 7, 16, 1, PAKET[4]);
    p.line(14, 10, 19, 5, PAKET[2]);
    p.line(12, 4, 16, 8, PINK[2]).line(13, 4, 17, 8, PINK[3]);           // Band auf dem Deckel
  }, PAKET);
  s.part((p) => {
    p.rect(1, 9, 18, 8, PAKET[2]).rect(1, 9, 1, 8, PAKET[3]).rect(17, 9, 2, 8, PAKET[1]).rect(1, 16, 18, 1, PAKET[1]);
    p.rect(1, 8, 18, 3, PAKET[0]).rect(2, 9, 16, 2, PAKET[1]);            // Öffnung, innen dunkel
    p.rect(8, 9, 4, 8, PINK[2]).rect(8, 9, 1, 8, PINK[3]).rect(11, 9, 1, 8, PINK[1]);
    p.set(6, 14, YEL[2]).set(7, 14, YEL[3]);
  }, PAKET);
  return s;
}

// ---------------------------------------------------------------------------------------------
// Sternschnuppe (Kopf unten links, Schweif nach oben rechts)
function schnuppe() {
  const s = new Sprite(26, 14);
  for (let i = 0; i < 22; i++) {
    const x = 4 + i, y = 9 - Math.round(i * 0.45);
    const c = i < 6 ? LICHT : i < 13 ? 'lavender3' : 'lavender1';
    s.set(x, y, c);
    if (i < 12) s.set(x, y + 1, i < 5 ? 'lamp3' : 'lavender2');
    if (i > 16 && i % 2) s.set(x, y, null);
  }
  s.rect(2, 10, 2, 2, 'white');
  s.set(1, 10, LICHT).set(0, 11, LICHT).set(1, 11, LICHT).set(4, 11, LICHT).set(5, 10, LICHT);
  s.set(2, 9, LICHT).set(3, 8, LICHT).set(2, 12, LICHT).set(3, 13, LICHT).set(3, 12, LICHT);
  return s;
}

// ---------------------------------------------------------------------------------------------
// Eule (hookEule)
function eule(augen, ruft, flug) {
  const s = new Sprite(20, 20);
  if (flug) {                                                            // Flügel ausgebreitet
    s.part((p) => {
      p.ellipse(2.5, 11, 1.8, 3.5, WALNUT[2]).ellipse(15.5, 11, 1.8, 3.5, WALNUT[2]);
      p.set(2, 9, WALNUT[3]).set(15, 9, WALNUT[3]);
    }, WALNUT);
  }
  s.part((p) => {
    p.ellipse(8.5, 11, 5.6, 6.2, WALNUT[2]);
    p.shadeShape(WALNUT[2], WALNUT, { depth: 1, highlight: 1 });
    p.poly([[3, 2], [6, 5], [3, 6]], WALNUT[1]).poly([[14, 2], [11, 5], [14, 6]], WALNUT[1]);   // Federohren
    p.ellipse(8.5, 13.5, 3, 2.6, 'birch2');                              // Bauch
    p.set(7, 13, 'birch1').set(10, 13, 'birch1').set(8, 15, 'birch1').set(9, 15, 'birch1');
    if (!flug) {                                                         // angelegte Flügel
      p.rect(3, 10, 2, 5, WALNUT[1]).rect(13, 10, 2, 5, WALNUT[1]);
    }
  }, WALNUT);
  if (augen) {
    s.ellipse(6, 8, 1.8, 1.8, 'cream2').ellipse(11, 8, 1.8, 1.8, 'cream2');
    s.eye(6, 8, { w: 2, h: 2 }).eye(10, 8, { w: 2, h: 2 });
  } else {
    s.rect(4, 8, 4, 1, WALNUT[0]).set(4, 7, WALNUT[0]);
    s.rect(10, 8, 4, 1, WALNUT[0]).set(13, 7, WALNUT[0]);
  }
  s.rect(8, 10, 2, 1, ORA[2]).set(8, 11, ORA[1]).set(9, 11, ORA[1]);    // Schnabel
  if (ruft) s.rect(8, 12, 2, 1, 'mouth').rect(8, 13, 2, 1, ORA[1]);
  s.rect(6, 18, 2, 2, ORA[2]).rect(10, 18, 2, 2, ORA[2]).set(7, 19, ORA[1]).set(11, 19, ORA[1]);   // Füße
  return s;
}

// ---------------------------------------------------------------------------------------------
// Blasen (Pivot = linke obere Ecke der Blase, Frame beginnt 4 logische px links davon)
function bildblase(mitBlase) {
  const s = new Sprite(30, 32);
  s.part((p) => p.ellipse(5.5, 21.5, 1.6, 1.6, CREAM[3]), 'ink');       // Schwänzchen
  if (mitBlase) {
    s.part((p) => {
      p.rrect(9, 1, 20, 16, CREAM[3], 3);
      p.rect(10, 15, 18, 1, CREAM[2]).rect(27, 3, 1, 12, CREAM[2]);
    }, 'ink');
  }
  return s;
}
function traumblase(stufe) {
  const s = new Sprite(30, 32);
  const rand = 'inkSoft';
  s.part((p) => p.ellipse(1.5, 29.5, 1.2, 1.2, TRAUM), rand);
  if (stufe >= 1) s.part((p) => p.ellipse(6, 22, 2.2, 2.2, TRAUM), rand);
  if (stufe >= 2) {
    s.part((p) => {                                                      // Wolke aus Kreisen
      p.rrect(10, 3, 16, 12, TRAUM, 3);
      for (const [cx, cy, r] of [[12, 6, 3], [17, 4.5, 3.4], [22.5, 5, 3.2], [24, 9.5, 3.4], [22.5, 13.5, 2.8], [17, 14, 3], [12, 12.5, 3]]) {
        p.circle(cx, cy, r, TRAUM);
      }
      p.rect(13, 15, 11, 1, 'lavender3');
      p.set(13, 4, 'white').set(14, 3, 'white');
    }, rand);
  }
  return s;
}

// Motive 10×10 (MOTIV), mit Innenumriss
function motiv(fn, outline = 'auto') {
  const s = new Sprite(10, 10);
  s.part(fn, outline);
  return s;
}
const MOTIVE = {
  stern: () => {
    const s = new Sprite(10, 10);
    return s.ascii([
      '....oo....',
      '...ohyo...',
      'ooolhyyooo',
      'olllyyyydo',
      '.olyyyyyo.',
      '..oyyyydo.',
      '..oyyyydo.',
      '.oyyooydo.',
      '.oyo..odo.',
      '.oo....oo.',
    ], { o: YEL[0], d: YEL[1], y: YEL[2], l: YEL[3], h: YEL[4] });
  },
  mond: () => motiv((p) => {
    p.shadeEllipse(4.5, 5, 3.6, 3.6, MOND);
    p.ellipse(6.5, 3.5, 2.8, 2.8, null);
  }, 'yellow1'),
  schaf: () => motiv((p) => {
    p.rect(2, 8, 1, 1, 'charcoal2').rect(5, 8, 1, 1, 'charcoal2');
    for (const [cx, cy] of [[2.5, 4.5], [4.5, 3.5], [3.5, 6], [5.5, 6]]) p.circle(cx, cy, 1.6, CREAM[3]);
    p.set(2, 3, 'white').set(4, 2, 'white');
    p.ellipse(7.5, 4.5, 1.3, 1.6, 'charcoal3');
    p.set(8, 4, 'white');
  }, 'cream0'),
  katze: () => motiv((p) => {
    p.ellipse(4.5, 5.5, 3.6, 2.8, ORA[2]);
    p.poly([[1, 1], [3, 3], [1, 4]], ORA[2]).poly([[8, 1], [6, 3], [8, 4]], ORA[2]);
    p.shadeShape(ORA[2], ORA, { depth: 1, highlight: 1 });
    p.eye(3, 4, { w: 1, h: 2, hi: null }).eye(6, 4, { w: 1, h: 2, hi: null });
    p.set(4, 6, 'cheek').set(5, 6, 'cheek');
  }, ORA),
  ball: () => motiv((p) => {
    p.shadeEllipse(4.5, 4.5, 3.6, 3.6, RED);
    p.rect(1, 4, 8, 1, CREAM[3]).rect(4, 1, 1, 8, CREAM[3]);
    p.set(3, 2, RED[4]);
  }, RED),
  apfel: () => motiv((p) => {
    p.shadeEllipse(4.5, 5.6, 3.4, 3.2, RED);
    p.set(4, 3, RED[1]).set(2, 4, RED[4]).set(3, 4, RED[3]);
    p.rect(4, 1, 1, 2, WALNUT[2]).rect(5, 1, 2, 1, GRN[2]);
  }, RED),
  ente: () => motiv((p) => {
    p.ellipse(4.5, 6.5, 3.6, 2, YEL[2]).ellipse(3.5, 3, 1.8, 1.8, YEL[2]);
    p.shadeShape(YEL[2], YEL, { depth: 1, highlight: 1 });
    p.rect(5, 3, 2, 1, ORA[2]).set(3, 2, 'eye');
  }, YEL),
  buch: () => motiv((p) => {
    p.rect(1, 2, 8, 5, CREAM[3]).rect(5, 2, 3, 5, CREAM[2]);
    p.rect(4, 2, 1, 5, 'inkSoft');
    p.rect(1, 7, 8, 1, RED[2]);
    p.set(2, 4, BLUE[2]).set(6, 3, YEL[2]);
  }, 'cream0'),
  blume: () => motiv((p) => {
    p.rect(4, 6, 1, 3, GRN[1]).rect(2, 7, 2, 1, GRN[2]);
    for (const [cx, cy] of [[4.5, 1.8], [2, 4], [7, 4], [3.2, 6], [5.8, 6]]) p.circle(cx, cy, 1.2, PINK[2]);
    p.circle(4.5, 4.2, 1.2, YEL[2]);
    p.set(4, 3, YEL[4]);
  }, 'auto'),
  haus: () => motiv((p) => {
    p.rect(2, 5, 6, 4, CREAM[3]).rect(7, 5, 1, 4, CREAM[1]);
    p.poly([[0.5, 5], [4.5, 0.5], [8.5, 5]], RED[2]);
    p.rect(3, 6, 2, 2, BLUE[3]).rect(5, 6, 1, 3, WALNUT[2]);
  }, 'auto'),
  herz: () => new Sprite(10, 10).ascii([
    '..........',
    '.ooo..ooo.',
    'ohlroorrdo',
    'olrrrrrrdo',
    'olrrrrrrdo',
    '.orrrrrdo.',
    '..orrrdo..',
    '...ordo...',
    '....oo....',
    '..........',
  ], { o: RED[0], d: RED[1], r: RED[2], l: RED[3], h: RED[4] }),
  pferd: () => motiv((p) => {
    p.ellipse(4, 5, 3, 1.6, WALNUT[2]);
    p.rect(6, 2, 2, 3, WALNUT[2]).rect(7, 2, 2, 1, WALNUT[2]);
    p.rect(2, 6, 1, 3, WALNUT[2]).rect(5, 6, 1, 3, WALNUT[2]);
    p.rect(5, 1, 1, 3, WALNUT[0]).set(1, 4, WALNUT[0]);
    p.set(7, 3, 'eye');
  }, WALNUT),
};
const MOTIV_NAMEN = ['stern', 'mond', 'schaf', 'katze', 'ball', 'apfel', 'ente', 'buch', 'blume', 'haus', 'herz', 'pferd'];

// ---------------------------------------------------------------------------------------------
// Posen-Overlays
function lesenOver() {
  const s = new Sprite(24, 14);
  s.part((p) => {
    p.rect(1, 1, 22, 11, RED[2]).rect(1, 11, 22, 1, RED[1]);           // Einband
    p.rect(3, 1, 8, 9, CREAM[3]).rect(13, 1, 8, 9, CREAM[2]);          // Seiten
    p.rect(10, 1, 1, 9, CREAM[1]).rect(13, 1, 1, 9, CREAM[1]);
    p.rect(4, 4, 3, 3, BLUE[2]).set(4, 4, BLUE[3]);                    // Bildchen
    p.circle(16, 3, 1, YEL[2]);
    p.rect(14, 7, 6, 2, GRN[2]).rect(15, 6, 3, 1, GRN[2]);
  }, RED);
  return s;
}
function putzenOver() {
  const s = new Sprite(14, 8);
  s.part((p) => {                                                        // Zahnbürste
    p.rect(5, 3, 7, 2, RAMPS.teal[2]).rect(5, 3, 7, 1, RAMPS.teal[3]);
    p.rect(4, 2, 2, 2, 'porcelain2');
  }, RAMPS.teal);
  s.part((p) => {                                                        // Schaum
    p.circle(2, 3.5, 1.2, 'white').circle(4, 5.5, 1.2, 'white').circle(6, 1, 0.9, 'white');
    p.set(1, 3, '#ffffff').set(3, 5, '#ffffff');
  }, 'porcelain1');
  return s;
}

// ---------------------------------------------------------------------------------------------
// Schlafmütze (charLayer), je Kopfklasse k8/k9/k10 (hw 8/9/10)
const M = BLUE;
function muetze(hw) {
  const W = 2 * hw;                                                     // Kopfbreite in HD-px, Rand 1 px
  const s = new Sprite(W + 4, 12);
  s.part((p) => {
    // spitze Zipfelmütze: steigt von links an, Spitze oben rechts, kippt nach rechts
    p.poly([[2, 8], [4, 4], [8, 2], [W - 4, 1], [W + 1, 1], [W + 1, 3], [W - 3, 4], [W - 1, 8]], M[3]);
    p.shadeShape(M[3], M, { depth: 1, highlight: 1 });
    p.rect(W - 4, 1, 4, 1, M[2]).rect(W - 3, 2, 4, 1, M[1]);            // Zipfel liegt im Schatten
    p.set(6, 5, 'white').set(5, 5, LICHT).set(7, 5, LICHT).set(6, 4, LICHT).set(6, 6, LICHT);   // Sternchen
    p.set(W - 7, 4, LICHT);
  }, M[1]);
  s.part((p) => {                                                        // Umschlag über der Stirn
    p.rect(1, 7, W, 3, M[4]).rect(1, 9, W, 1, M[3]).set(2, 7, 'white');
  }, M[1]);
  s.part((p) => p.circle(W + 1.5, 4.5, 1.4, CREAM[3]).set(W + 1, 4, 'white'), CREAM[0]);   // Bommel
  return s;
}
function muetzeLiegend(hh) {
  const H = Math.max(2, hh - 3);
  const s = new Sprite(12, 2 * H + 4);
  const unten = 2 + 2 * H;
  s.part((p) => {                                                        // Mütze liegt: Zipfel zeigt nach links
    p.poly([[8, 3], [8, unten], [5, unten], [3, 5], [3, 3]], M[3]);
    p.shadeShape(M[3], M, { depth: 1, highlight: 1 });
    p.set(6, 5, LICHT);
  }, M[1]);
  s.part((p) => p.rect(8, 3, 2, 2 * H, M[4]).set(8, 3, 'white'), M[1]); // Umschlag zum Gesicht
  s.part((p) => p.circle(2, 4.5, 1.3, CREAM[3]).set(2, 4, 'white'), CREAM[0]);
  return s;
}

// ---------------------------------------------------------------------------------------------
// Partikel, Symbol, Sticker
function sternchen() {
  const s = new Sprite(6, 6);
  s.set(3, 3, 'white');
  s.set(2, 3, LICHT).set(4, 3, LICHT).set(3, 2, LICHT).set(3, 4, LICHT);
  s.set(1, 3, 'lamp1').set(5, 3, 'lamp1').set(3, 1, 'lamp1').set(3, 5, 'lamp1');
  return s;
}
function gluehwuermchen() {
  const s = new Sprite(6, 6);
  s.set(2, 1, 'grass4').set(3, 1, 'grass4').rect(1, 2, 4, 2, 'grass4').set(2, 4, 'grass4').set(3, 4, 'grass4');
  s.rect(2, 2, 2, 2, 'yellow4').set(2, 2, '#ffffff');
  return s;
}
function iconBuch() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(1, 10, 12, 2, RED[2]).rect(1, 11, 12, 1, RED[1]);
    p.rect(1, 3, 6, 8, CREAM[3]).rect(7, 3, 6, 8, CREAM[2]);
    p.rect(2, 2, 4, 1, CREAM[3]).rect(8, 2, 4, 1, CREAM[2]);
    p.rect(6, 3, 2, 8, 'inkSoft');
    p.rect(2, 4, 3, 2, BLUE[2]).rect(9, 4, 2, 2, YEL[2]).rect(2, 8, 3, 2, GRN[2]);
  }, 'ink');
  return s;
}
function sticker(name) {
  const s = new Sprite(14, 14);
  s.circle(6.5, 6.5, 6.6, NIGHTR[0]);
  s.circle(6.5, 6.5, 5.6, NIGHTR[2]);
  s.ditherEllipse(6.5, 6.5, 5.6, 5.6, NIGHTR[3], { only: NIGHTR[2] });
  s.circle(6.5, 6.5, 4.2, NIGHTR[2]);
  if (name === 'sternschnuppe') {
    for (let i = 0; i < 6; i++) s.set(7 + i, 5 - Math.round(i * 0.6), i < 3 ? LICHT : 'lavender2').set(7 + i, 6 - Math.round(i * 0.6), i < 2 ? 'lamp3' : 'lavender1');
    s.blit(MOTIVE.stern(), 0, 4);
  } else {
    const m = new Sprite(14, 14);
    BLICK[name](m, 0, 0);
    s.blit(m, 0, 0);
  }
  return s;
}

// ---------------------------------------------------------------------------------------------
// plan/04 §2.3 erlaubt Doppelpunkte im Frame-Namen (Typ-Id samt Präfix), NAME_RE in tools/pixel/sheet.mjs
// (Stand hd/basis) noch nicht. Bis die Werkzeugkiste das kann: ':' für die Prüfung maskieren, danach zurück.
class PackSheet extends SheetBuilder {
  add(name, sprite, opts = {}) {
    const mask = (s) => (s ? s.replace(/:/g, '_KOLON_') : s);
    super.add(mask(name), sprite, { ...opts, tag: mask(opts.tag) });
    const it = this.items[this.items.length - 1];
    it.name = name;
    if (opts.tag) it.tag = opts.tag;
    return this;
  }
}
const sheet = new PackSheet(ID);
const PROJ = n('sternenprojektor');
sheet.add(`${PROJ}.aus`, projektor(false, 0), { logical: [10, 10] });
for (let f = 0; f < 6; f++) sheet.add(`${PROJ}.an.${f}`, projektor(true, f), { tag: `${PROJ}.an`, duration: 667, pivot: { x: 0, y: 22 } });

const NT = n('nachttisch');
sheet.add(`${NT}.zu`, nachttisch(false, 0), { logical: [10, 10] });
for (let k = 0; k < 4; k++) sheet.add(`${NT}.offen.${k}`, nachttisch(true, k), { tag: `${NT}.offen`, duration: 125, logical: [10, 10] });

const SU = n('spieluhr');
sheet.add(`${SU}.aus`, spieluhr(false, 0), { pivot: { x: 2, y: 22 } });
for (let f = 0; f < 4; f++) sheet.add(`${SU}.an.${f}`, spieluhr(true, f), { tag: `${SU}.an`, duration: 333, pivot: { x: 2, y: 22 } });

const TS = n('teleskop');
sheet.add(TS, teleskop(false), { logical: [14, 20] });
sheet.add(`${TS}.nacht`, teleskop(true), { logical: [14, 20] });
for (const m of BLICK_NAME) {
  sheet.add(`${TS}.blick.${m}`, ausschnitt(m, false));
  sheet.add(`${TS}.blick.${m}.nacht`, ausschnitt(m, true));
}

const NL = n('nachtlicht');
sheet.add(`${NL}.an`, nachtlicht(true), { logical: [10, 10] });
sheet.add(`${NL}.aus`, nachtlicht(false), { logical: [10, 10] });
for (const [k, r, weich, c] of SCHEIN) sheet.add(n(`schein.${k}`), schein(r, weich, c), { pivot: { x: r, y: r } });

const UE = n('ueberraschung');
for (let k = 0; k < 4; k++) sheet.add(`${UE}.zu.${k}`, geschenk(k), { tag: `${UE}.zu`, duration: 500, logical: [10, 9] });
sheet.add(`${UE}.leer`, geschenkLeer(), { logical: [10, 9] });

sheet.add(n('schnuppe'), schnuppe(), { pivot: { x: 2, y: 10 } });
const EU = n('eule');
sheet.add(`${EU}.wach`, eule(true, false, false), { pivot: { x: 8, y: 20 } });
sheet.add(`${EU}.zu`, eule(false, false, false), { pivot: { x: 8, y: 20 } });
sheet.add(`${EU}.ruft.0`, eule(true, true, false), { tag: `${EU}.ruft`, duration: 167, pivot: { x: 8, y: 20 } });
sheet.add(`${EU}.ruft.1`, eule(true, true, true), { tag: `${EU}.ruft`, duration: 167, pivot: { x: 8, y: 20 } });

sheet.add(n('blase.bild.0'), bildblase(false), { pivot: { x: 8, y: 0 } });
sheet.add(n('blase.bild.1'), bildblase(true), { pivot: { x: 8, y: 0 } });
for (let k = 0; k < 3; k++) sheet.add(n(`blase.traum.${k}`), traumblase(k), { pivot: { x: 8, y: 0 } });
for (const m of MOTIV_NAMEN) sheet.add(n(`motiv.${m}`), MOTIVE[m](), { pivot: { x: 0, y: 0 } });
sheet.add('p.sternenhimmel:gluehwuermchen', gluehwuermchen(), { pivot: { x: 3, y: 3 } });

sheet.add('pose.sternenhimmel:lesen.over', lesenOver(), { pivot: { x: 11, y: 1 } });
sheet.add('pose.sternenhimmel:zaehneputzen.over', putzenOver(), { pivot: { x: 3, y: 3 } });

for (const [k, hw, hh] of [['k8', 8, 7], ['k9', 9, 8], ['k10', 10, 9]]) {
  sheet.add(`fig.kopf.${k}.sternenhimmel:schlafmuetze`, muetze(hw), { pivot: { x: 1 + hw, y: 9 } });   // Kopfmitte (hd/figuren partAt)
  sheet.add(`fig.kopf.${k}.sternenhimmel:schlafmuetze.liegen`, muetzeLiegend(hh), { pivot: { x: 9, y: 1 } });
}

sheet.add('p.sternenhimmel:sternchen', sternchen(), { pivot: { x: 3, y: 3 } });
sheet.add('icon.sternenhimmel:buch', iconBuch());
for (const name of ['sternschnuppe', ...BLICK_NAME]) sheet.add(n(`sticker_${name}`), sticker(name), { pivot: { x: 0, y: 0 } });

const res = sheet.write(artDir(import.meta.url));
console.log(res && res.png ? `${res.png}  ${sheet.items.length} Frames` : 'geschrieben');
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 5, cols: 6 });
