// HD-Grafik für das Pack „Malen & Basteln“ (src/packs/14-basteln.js), Blatt art/basteln.png + .json.
// Start: node src/packs/14-basteln/art-src/basteln.mjs [--vorschau]
// Erste Fassung = HD-Nachbau der heutigen draw-Funktionen (gleiche Silhouette, Farben in Rampenmitte),
// mit Material-Rampen, farbigen Umrissen, Licht von oben links, kleinen Schatten.
//
// Bestand (Frame-Name -> Herkunft im Pack-Code); Pivot = HD-Pixel, das auf den genannten Bezugspunkt fällt
// ---------------------------------------------------------------------------------------------------------
// Typen (logisch w×h -> Sprite 2w×2h, Anker unten links, sonst Pivot-Slice):
//   basteln:bildrahmen.leer      drawRahmen, s.bild = 0/unbekannt: Holzrahmen, Papier mit Farbspuren und Pinsel
//   basteln:bildrahmen.kind      drawRahmen, Bild mit px (vom Kind gemalt): Holzrahmen + rosa Schleife
//   basteln:bildrahmen.figur     drawRahmen, Bild einer Figur, q = 0: heller Holzrahmen
//   basteln:bildrahmen.gold      drawRahmen, Bild einer Figur, q > 0: Goldrahmen
//                                20×16 -> 40×36 (Aufhänger ragt 2 logische px nach oben), Pivot {0,36}.
//                                Das Papier (HD x 4..35, y 8..31 im Frame = logisch x+2, y+2, 16×12) bleibt
//                                leer: das Bild selbst (Kinderbild px oder Motiv m/f/q) ist dynamisch und
//                                bleibt Code-Overlay (32×24 Zellen = genau 32×24 HD-px, R2 je Zelle).
//   basteln:knetetisch.<form>    drawKnete, s.form 0..7 (Farbe hängt fest an der Form: neueForm zählt form +1
//                                und farbe +3, erreichbar ist nur farbe = 3·form mod 8):
//                                schnecke, katze, pilz, schneemann, herz, raupe, hase, blume.
//                                18×12 -> 36×26 (Knetfigur hat 1 logischen px Luft nach oben), Pivot {0,26}.
//   basteln:perlenkasten.zu      drawPerlen, s.open <= 0: Deckel zu (rosa Band, gelber Verschluss)
//   basteln:perlenkasten.offen.0 drawPerlen, s.open > 0: Deckel hinten aufgeklappt, Perlen hüpfen
//   basteln:perlenkasten.offen.1   (hop = floor(|sin(t·12)|·1,5) -> 0/1), frameTag basteln:perlenkasten.offen
//                                10×10 -> zu 20×20; offen 20×28 (Deckel ragt 4 logische px hoch), Pivot {0,28}.
//   basteln:pappkarton.<form>    drawKarton, s.form 0..5: karton, rakete, burg, auto, schiff, flugzeug
//   basteln:pappkarton.rakete.drin  o.occ[0] (Kind sitzt drin): ohne Raketenspitze, roter Rand
//   basteln:pappkarton.auto.drin    o.occ[0]: mit Lenkrad
//                                20×18 -> alle 60×50 (Klappen, Flügel, Mast, Fahne ragen über), Pivot {10,50}.
// Hand-Ding:
//   item.basteln:bild            items[basteln:bild].draw: Rähmchen 7×6 über der Hand -> 14×12,
//                                Pivot (Griff) {6,12} = Handpunkt (x, y).
// Figuren-Ebene (charLayer basteln:kette, z 'koerper', drawKette):
//   fig.koerper.<b>.basteln:kette.<m>   m = 1..4 (KETTEN), b = b7x5, b8x7, b8x8 (Stufen ab Kind; fädeln:
//                                AB_KIND). 7×4 logisch -> 14×8, Pivot {6,0} = (round(F.bx+F.bw/2), round(F.bodyTop)+1).
// Partikel (Farbe kam bisher aus p.color, deshalb je Farbe ein Frame):
//   p.basteln:perle.<n>          PT_PERLE, n = Index in PERLEN (rot, gelb, blau, grün, rosa, lila), 6×6, Pivot {1,1}
//   p.basteln:knete.<n>          PT_KNETE, n = Index in KNETE_FARBEN (rot, orange, gelb, grün, blau, lila,
//                                rosa, türkis), 6×4, Pivot {1,1}
//   p.basteln:klecks.<n>         PT_KLECKS, n = Farbtopf 1..8 -> 0..7 (rot, orange, gelb, grün, blau, lila,
//                                rosa, dunkel), 6×6, Pivot {1,1}
// Symbole (14×14):
//   icon.basteln:pinsel          icons[basteln:pinsel]
//   icon.basteln:knete           icons[basteln:knete] (Rad-Eintrag „zusammen kneten“)
// Malmodus-Oberfläche (ui.modes[basteln:malen].draw; Pivot = Punkt (x, y) des Aufrufs im Code):
//   ui.basteln:topf.<v>          topf(), Farbtopf v = 1..8, 14×14 -> 28×28, Pivot {0,0}
//   ui.basteln:topf.<v>.aktiv    topf(aktiv): mit Pinsel im Glas, 28×38, Pivot {0,10}
//                                (die gelbe Auswahlfläche AKTIV bleibt Code-Rechteck)
//   ui.basteln:wolke             wolke(): Radier-Wolke 32×18, Pivot {2,2}
//   ui.basteln:haken             haken(): Fertig-Häkchen 32×32, Pivot {0,0}
//   ui.basteln:klebe             Klebestreifen am Papier 9×3 -> 18×6, Pivot {0,0}
// Bleibt Code: Bild im Rahmen (Vorschau aus Zellen), Malfläche, Basteltisch-Hintergrund, Auswahlfläche,
//   Partikel-Bewegung. Posen (kneten, fädeln, imkarton, staunen, aufhaengen) haben weder draw noch
//   overlay. Keine Orte, Tierarten, Gesichter, Frisuren oder Outfits in diesem Pack.
import { Sprite, RAMPS } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const R = RAMPS;
const WOOD = R.wood;
const WOOD_HELL = ['#5e3a3c', '#c98b55', '#dfa772', '#f2c88e', '#fbecbf'];   // wood0, wood2, wood3, wood4, sand3
const GOLD = R.gold;
const PAPP = ['#5e3a3c', '#bd8a5a', '#dcae78', '#f2c88e', '#fbecbf'];        // wood0, walnut3, walnut4, wood4, sand3
const PAPP_FALZ = '#ad7a52';                                                   // soil3: Knick/Kante
const PAPIER = R.cream;                                                        // [2] cream, [3] = C.white
const DUNKEL = R.hairBlack;                                                    // Farbtopf 8 (C.ink)

// Farben wie im Pack (gleiche Reihenfolge)
const FARBEN = [null, R.red, R.orange, R.yellow, R.green, R.blue, R.lilac, R.pink, DUNKEL];  // Töpfe 1..8
const PERLEN = [R.red, R.yellow, R.blue, R.green, R.pink, R.lilac];
const KETTEN = [[R.red, R.yellow, R.blue], [R.pink, PAPIER, R.pink], [R.green, R.yellow, R.orange], [R.lilac, R.teal, R.blue]];
const KNETE = [R.red, R.orange, R.yellow, R.green, R.blue, R.lilac, R.pink, R.teal];
const FORM_NAMEN = ['schnecke', 'katze', 'pilz', 'schneemann', 'herz', 'raupe', 'hase', 'blume'];
const KARTON_NAMEN = ['karton', 'rakete', 'burg', 'auto', 'schiff', 'flugzeug'];

/** Helle Rampe (Knete „b“ = Grundton mit Weiß gemischt): verschoben um eins nach hell. */
const hell = (r) => [r[0], r[2], r[3], r[4], r[4]];

// ------------------------------------------------------------------------------------------- Bildrahmen
const RY = 4;   // Platz für den Aufhänger über dem Rahmen

function rahmen(art) {
  const s = new Sprite(40, 32 + RY);
  const ramp = art === 'gold' ? GOLD : art === 'figur' ? WOOD_HELL : WOOD;
  // Aufhänger: Draht von zwei Ösen zum Nagel
  for (const [x, y] of [[16, 3], [17, 2], [18, 1], [21, 1], [22, 2], [23, 3]]) s.set(x, y, 'inkSoft');
  s.rect(19, 0, 2, 2, 'steel2').set(19, 0, 'steel3').set(20, 1, 'steel1');
  // Leiste: 4 HD-px breit, Gehrung an den Ecken, außen Licht oben links, innen umgekehrt (geschnitzt)
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 40; x++) {
      const dl = x, dr = 39 - x, dt = y, db = 31 - y;
      const d = Math.min(dl, dr, dt, db);
      if (d >= 4) continue;
      let c;
      if (d === 0) c = ramp[0];
      else {
        const side = d === dt ? 't' : d === db ? 'b' : d === dl ? 'l' : 'r';
        const lit = side === 't' || side === 'l';
        c = d === 1 ? (lit ? ramp[3] : ramp[2]) : d === 2 ? (lit ? ramp[2] : ramp[1]) : (lit ? ramp[1] : ramp[3]);
      }
      s.set(x, RY + y, c);
    }
  }
  // Maserung (Holz) bzw. Glanz (Gold)
  if (art === 'gold') {
    s.rect(3, RY + 1, 8, 1, ramp[4]).rect(1, RY + 3, 1, 5, ramp[4]);
    s.sparkle(5, RY + 2, 'eyeHi', 1, ramp[4]);
    for (const x of [8, 16, 24, 32]) s.set(x, RY + 2, ramp[3]).set(x, RY + 29, ramp[2]);
  } else {
    s.rect(2, RY + 1, 5, 1, ramp[4]);
    s.rect(9, RY + 2, 4, 1, ramp[1]).rect(24, RY + 2, 5, 1, ramp[1]).rect(14, RY + 29, 5, 1, ramp[2]).rect(29, RY + 29, 3, 1, ramp[2]);
    s.rect(2, RY + 12, 1, 4, ramp[1]).rect(37, RY + 18, 1, 4, ramp[2]);
  }
  // Papier mit Schatten der Leiste oben und links
  s.rect(4, RY + 4, 32, 24, PAPIER[3]);
  s.rect(4, RY + 4, 32, 1, PAPIER[1]).rect(4, RY + 5, 1, 23, PAPIER[1]).rect(5, RY + 5, 31, 1, PAPIER[2]).rect(5, RY + 6, 1, 22, PAPIER[2]);
  if (art === 'leer') {
    // Farbspuren und Pinsel laden zum Malen ein
    strich(s, 8, RY + 18, 10, R.red);
    strich(s, 12, RY + 22, 12, R.blue);
    strich(s, 18, RY + 14, 6, R.yellow);
    s.rect(28, RY + 5, 2, 11, WOOD[2]).rect(28, RY + 5, 1, 11, WOOD[3]).set(28, RY + 5, WOOD[1]).set(29, RY + 5, WOOD[1]);
    s.rect(28, RY + 16, 2, 2, 'steel2').set(28, RY + 16, 'steel3').set(29, RY + 17, 'steel1');
    s.rect(28, RY + 18, 2, 3, R.red[2]).set(29, RY + 19, R.red[1]).set(29, RY + 20, R.red[1]).set(28, RY + 18, R.red[3]);
    s.set(28, RY + 21, R.red[1]);
  }
  if (art === 'kind') schleife(s, 0, RY - 3);
  return s;
}

/** Pinselstrich auf Papier: weiche Enden, Licht oben, Schatten unten rechts (ohne Umriss). */
function strich(s, x, y, len, ramp) {
  s.rect(x + 1, y, len - 2, 2, ramp[2]);
  s.set(x, y + 1, ramp[2]).set(x + len - 1, y, ramp[2]);
  s.rect(x + 2, y, Math.max(1, len - 5), 1, ramp[3]);
  s.set(x + len - 2, y + 1, ramp[1]).set(x + len - 1, y + 1, ramp[1]);
}

/** Rosa Schleife (Zeichen „vom Kind gemalt“), 9×8 ab (x, y). */
function schleife(s, x, y) {
  s.part((p) => {
    p.ascii([
      '.LL...LL.',
      'LhPP.PPhL',
      'LPPPkPPPL',
      '.PPPkPPP.',
      '...PkP...',
      '..PP.PP..',
      '..P...P..',
    ], { L: 'pink3', h: 'pink4', P: 'pink2', k: 'pink1' }, x, y);
  }, R.pink);
}

// ------------------------------------------------------------------------------------------- Knetetisch
const KY = 2;   // Luft über der Knetfigur

function knetetisch(form) {
  const s = new Sprite(36, 24 + KY);
  const farbe = (3 * form) % 8;
  const A = KNETE[farbe], Cz = KNETE[(farbe + 3) % 8];
  // Beine
  for (const lx of [2, 30]) {
    s.part((p) => {
      p.rect(lx, KY + 15, 4, 8, WOOD[2]).rect(lx, KY + 15, 1, 8, WOOD[3]).rect(lx + 3, KY + 15, 1, 8, WOOD[1]);
    }, WOOD);
  }
  // Tischplatte (helles Türkis), Oberseite im Licht, Vorderkante dunkler
  s.part((p) => {
    p.rrect(1, KY + 11, 34, 6, R.teal[3], 1);
    p.rect(2, KY + 11, 32, 1, R.teal[4]).rect(1, KY + 12, 34, 1, R.teal[4]);
    p.rect(1, KY + 13, 34, 1, R.teal[3]);
    p.rect(1, KY + 14, 34, 2, R.teal[2]);
    p.rect(2, KY + 16, 32, 1, R.teal[1]);
    p.rect(33, KY + 13, 2, 3, R.teal[1]);
    p.set(3, KY + 11, 'teal4');
  }, R.teal);
  // Knetbrett (helles Holz)
  s.part((p) => {
    p.rect(4, KY + 10, 18, 1, R.birch[4]).rect(4, KY + 11, 18, 1, R.birch[2]);
    p.set(21, KY + 10, R.birch[3]);
  }, R.birch);
  // zwei Knetkugeln rechts
  const k2 = KNETE[(farbe + 5) % 8], k3 = KNETE[(farbe + 2) % 8];
  s.part((p) => {
    p.rrect(24, KY + 6, 6, 4, k2[2], 1);
    p.rect(25, KY + 6, 3, 1, k2[3]).set(24, KY + 7, k2[3]).set(25, KY + 7, k2[4]);
    p.rect(25, KY + 9, 4, 1, k2[1]).set(29, KY + 8, k2[1]);
  }, 'auto');
  s.part((p) => {
    p.rect(30, KY + 8, 4, 2, k3[2]).set(30, KY + 8, k3[3]).set(31, KY + 8, k3[3]).set(33, KY + 9, k3[1]);
  }, 'auto');
  // Knetfigur auf dem Brett (Bereich HD x 6..19, y KY..KY+9)
  FIGUREN[form](s, 6, KY, A, Cz);
  return s;
}

const FIGUREN = [
  // Schnecke: grüner Fuß, roter Schneckenhaus-Wirbel, Fühler mit Auge links
  (s, x, y, A, Cz) => {
    s.part((p) => {
      p.rrect(x, y + 6, 14, 4, Cz[2], 1);
      p.rrect(x, y + 2, 4, 7, Cz[2], 1);
      p.shadeShape(Cz[2], Cz, { depth: 1, highlight: 1 });
      p.rect(x + 1, y, 1, 2, Cz[1]).rect(x + 3, y, 1, 2, Cz[1]);
      p.eye(x + 1, y + 3, { w: 1, h: 2 });
      p.set(x + 2, y + 6, R.coral[3]);
    }, 'auto');
    s.part((p) => {
      p.shadeEllipse(x + 8.5, y + 4.5, 4.5, 4.5, A);
      p.circle(x + 8.5, y + 4.5, 2.6, A[1]);
      p.circle(x + 8.5, y + 4.5, 1.6, A[3]);
      p.set(x + 8, y + 4, A[1]).set(x + 9, y + 4, A[1]).set(x + 11, y + 4, A[3]).set(x + 11, y + 5, A[2]);
      p.set(x + 6, y + 1, A[4]);
    }, 'auto');
  },
  // Katze: sitzend, Kopf links mit Ohren, Schwanz rechts hoch
  (s, x, y, A, Cz) => {
    s.part((p) => {
      p.thickLine(x + 11, y + 7, x + 13, y + 2, 0.6, A[2]);
      p.rrect(x + 1, y + 5, 11, 4, A[2], 1);
      p.rect(x + 1, y + 8, 2, 2, A[2]).rect(x + 5, y + 8, 2, 2, A[2]).rect(x + 9, y + 8, 2, 2, A[2]);
      p.shadeShape(A[2], A, { depth: 1, highlight: 1 });
    }, 'auto');
    s.part((p) => {
      p.ellipse(x + 3.5, y + 4, 3.5, 2.5, A[2]);
      p.poly([[x, y], [x + 3, y + 2], [x, y + 3]], A[2]);
      p.poly([[x + 7, y], [x + 4, y + 2], [x + 7, y + 3]], A[2]);
      p.shadeShape(A[2], A, { depth: 1, highlight: 1 });
      p.eye(x + 1, y + 3, { w: 2, h: 2 }).eye(x + 5, y + 3, { w: 2, h: 2 });
      p.set(x + 4, y + 5, Cz[2]).set(x + 3, y + 5, Cz[2]);
    }, 'auto');
  },
  // Pilz: oranger Hut mit hellen Tupfen, heller Stiel
  (s, x, y, A, Cz) => {
    const H = hell(A);
    s.part((p) => {
      p.rect(x + 4, y + 5, 6, 5, H[2]);
      p.rect(x + 4, y + 5, 1, 5, H[3]).rect(x + 9, y + 5, 1, 5, H[1]).rect(x + 4, y + 5, 6, 1, H[1]);
    }, 'auto');
    s.part((p) => {
      p.ellipse(x + 6.5, y + 5, 6.8, 5, Cz[2]);
      for (let j = y + 6; j < y + 12; j++) for (let i = x - 2; i < x + 16; i++) p.set(i, j, null);
      p.shadeShape(Cz[2], Cz, { depth: 1, highlight: 1 });
      p.rect(x + 2, y + 2, 2, 2, A[4]).rect(x + 8, y + 2, 2, 2, A[4]).rect(x + 11, y + 4, 1, 1, A[4]).set(x + 6, y + 1, A[4]);
    }, 'auto');
  },
  // Schneemann aus heller Knete (Grundton mit Weiß), Knöpfe und Möhrennase im Grundton, Schal in der 2. Farbe
  (s, x, y, A, Cz) => {
    const H = [A[1], A[3], A[4], PAPIER[3], PAPIER[4]];
    s.part((p) => {
      p.shadeEllipse(x + 6.5, y + 7.2, 4.2, 2.6, H);
      p.set(x + 6, y + 6, A[2]).set(x + 7, y + 6, A[1]).set(x + 6, y + 8, A[2]).set(x + 7, y + 8, A[1]);
    }, A[1]);
    s.part((p) => {
      p.shadeEllipse(x + 6.5, y + 2, 2.4, 2, H);
      p.set(x + 5, y + 1, 'eye').set(x + 8, y + 1, 'eye');
      p.set(x + 7, y + 2, A[2]).set(x + 8, y + 2, A[2]).set(x + 9, y + 2, A[1]);
    }, A[1]);
    s.part((p) => {
      p.rect(x + 4, y + 4, 6, 1, Cz[2]).set(x + 4, y + 4, Cz[3]);
      p.rect(x + 8, y + 5, 2, 2, Cz[1]).set(x + 8, y + 5, Cz[2]);
    }, null);
  },
  // Herz
  (s, x, y, A) => {
    s.part((p) => {
      p.circle(x + 3.5, y + 3, 3.3, A[2]).circle(x + 10, y + 3, 3.3, A[2]);
      p.poly([[x, y + 3], [x + 14, y + 3], [x + 7, y + 10]], A[2]);
      p.shadeShape(A[2], A, { depth: 2, highlight: 1 });
      p.rect(x + 2, y + 1, 2, 2, A[4]).set(x + 1, y + 3, A[4]);
    }, 'auto');
  },
  // Raupe: Ringe abwechselnd, Kopf rechts oben mit Auge, Füßchen
  (s, x, y, A, Cz) => {
    s.part((p) => {
      p.rect(x + 1, y + 8, 2, 2, 'ink').rect(x + 5, y + 8, 2, 2, 'ink').rect(x + 9, y + 8, 2, 2, 'ink');
    }, null);
    [[x + 2, A], [x + 5, Cz], [x + 8, A]].forEach(([cx, r]) => s.part((p) => p.shadeEllipse(cx, y + 6, 2.2, 2.2, r), 'auto'));
    s.part((p) => {
      p.shadeEllipse(x + 11, y + 3.5, 2.6, 2.6, A);
      p.eye(x + 11, y + 2, { w: 2, h: 2 });
      p.set(x + 13, y + 4, R.coral[3]);
      p.set(x + 10, y, A[1]).set(x + 12, y, A[1]);
    }, 'auto');
  },
  // Hase: Ohren hoch, Kopf links, Körper rechts, helles Puschelschwänzchen
  (s, x, y, A) => {
    s.part((p) => {
      p.ellipse(x + 8.5, y + 7.5, 4.5, 2.2, A[2]);
      p.shadeShape(A[2], A, { depth: 1, highlight: 1 });
    }, 'auto');
    s.part((p) => p.shadeEllipse(x + 13, y + 6.5, 1.3, 1.3, hell(A)), 'auto');
    s.part((p) => {
      p.rrect(x + 1, y, 2, 5, A[2], 1).rrect(x + 4, y, 2, 5, A[2], 1);
      p.ellipse(x + 3.5, y + 5.5, 3.3, 2.5, A[2]);
      p.shadeShape(A[2], A, { depth: 1, highlight: 1 });
      p.set(x + 1, y + 1, A[4]).set(x + 4, y + 1, A[4]).set(x + 1, y + 2, R.coral[3]).set(x + 4, y + 2, R.coral[3]);
      p.eye(x + 1, y + 5, { w: 2, h: 2 });
      p.set(x, y + 6, R.coral[3]);
    }, 'auto');
  },
  // Blume: rote Blütenblätter, heller Kern, Stiel und Töpfchen in Lila
  (s, x, y, A, Cz) => {
    s.part((p) => {
      p.rect(x + 6, y + 4, 2, 4, A[2]).rect(x + 6, y + 4, 1, 4, A[3]);
      p.ellipse(x + 3.5, y + 6, 1.8, 1, A[2]).ellipse(x + 10, y + 5.5, 1.8, 1, A[2]);
      p.rrect(x + 3, y + 7, 8, 3, A[2], 1);
      p.shadeShape(A[2], A, { depth: 1, highlight: 1 });
    }, 'auto');
    for (const [dx, dy] of [[0, -2.3], [-2.6, 0], [2.6, 0], [0, 2.3]]) {   // vier Blütenblätter im Kreuz
      s.part((p) => p.shadeEllipse(x + 6.5 + dx, y + 3.6 + dy, 1.7, 1.6, Cz), Cz);
    }
    s.part((p) => p.rect(x + 6, y + 3, 2, 2, A[4]).set(x + 7, y + 4, A[3]).set(x + 6, y + 3, 'eyeHi'), A);
  },
];

// ------------------------------------------------------------------------------------------- Perlenkasten
const PY = 8;   // offener Deckel ragt nach oben

function perle(p, x, y, ramp, w = 4, h = 4) {
  p.rrect(x, y, w, h, ramp[2], w >= 4 && h >= 4 ? 1 : 0);
  p.set(x + w - 1, y + h - 1, ramp[1]).set(x + w - 2, y + h - 1, ramp[1]).set(x + w - 1, y + h - 2, ramp[1]);
  p.set(x + (w >= 4 ? 1 : 0), y + (h >= 4 ? 1 : 0), 'eyeHi');
}

function perlenkasten(offen, hop) {
  const oy = offen ? PY : 0;
  const s = new Sprite(20, 20 + oy);
  const G = R.glass;
  if (offen) {
    // Deckel steht hinten offen: Innenseite hell, rosa Rand oben
    s.part((p) => {
      p.rect(2, oy - 4, 16, 10, G[3]);
      p.rect(2, oy - 4, 16, 2, R.pink[2]).rect(2, oy - 4, 16, 1, R.pink[3]);
      p.rect(3, oy - 2, 1, 7, G[4]).rect(16, oy - 2, 1, 7, G[2]);
    }, G);
  }
  // Kasten aus durchsichtigem Kunststoff mit vier Fächern
  s.part((p) => {
    p.rect(1, oy + 7, 18, 12, G[2]);
    p.rect(1, oy + 7, 18, 1, G[3]).rect(1, oy + 8, 1, 11, G[3]).rect(17, oy + 8, 2, 11, G[1]).rect(1, oy + 18, 18, 1, G[1]);
    p.rect(8, oy + 8, 1, 10, G[1]).rect(9, oy + 8, 1, 10, G[3]);
    p.rect(2, oy + 14, 15, 1, G[1]).rect(2, oy + 15, 15, 1, G[3]);
    perle(p, 3, oy + 9 - hop * 2, PERLEN[0]);
    perle(p, 10, oy + 10, PERLEN[1]);
    perle(p, 14, oy + 11 - hop * 2, PERLEN[2], 3, 3);
    perle(p, 3, oy + 16, PERLEN[3], 4, 2);
    perle(p, 10, oy + 16, PERLEN[4], 3, 2);
    perle(p, 13, oy + 16, PERLEN[5], 3, 2);
  }, G);
  if (!offen) {
    // Deckel zu: rosa Band, gelber Verschluss
    s.part((p) => {
      p.rect(1, 3, 18, 4, R.pink[2]);
      p.rect(1, 3, 18, 1, R.pink[3]).rect(1, 6, 18, 1, R.pink[1]).rect(2, 3, 3, 1, R.pink[4]);
    }, R.pink);
    s.part((p) => p.rect(8, 6, 4, 3, R.yellow[2]).set(8, 6, R.yellow[4]).rect(11, 7, 1, 2, R.yellow[1]), R.yellow);
  } else {
    // zwei Perlen springen heraus
    s.part((p) => perle(p, 5, oy - 7, PERLEN[4], 3, 3), 'auto');
    s.part((p) => perle(p, 12, oy - 8 + hop * 2, PERLEN[1], 3, 3), 'auto');
  }
  return s;
}

// ------------------------------------------------------------------------------------------- Pappkarton
const KX0 = 10, KY0 = 14;            // logisch (0, 0) liegt bei HD (10, 14); Bodenlinie = Unterkante
const BY = KY0 + 14;                 // Oberkante des Kastens (logisch y + 7)

function stern(p, x, y) {
  p.sparkle(x, y, R.yellow[2], 2, R.yellow[2]).set(x, y, R.yellow[4]).set(x - 1, y - 1, R.yellow[3]);
  p.set(x + 1, y + 1, R.yellow[1]).set(x, y + 2, R.yellow[1]).set(x + 2, y, R.yellow[1]);
}

function bullauge(s, cx, cy, r) {
  s.part((p) => {
    p.circle(cx, cy, r, 'steel3');
    p.circle(cx, cy, r - 1.2, R.glass[2]);
    p.shadeEllipse(cx, cy, r - 1.2, r - 1.2, [R.glass[0], R.glass[1], R.glass[2], R.glass[3], R.glass[3]]);
    p.set(Math.round(cx - r / 3), Math.round(cy - r / 3), 'eyeHi');
  }, R.steel);
}

function karton(form, drin) {
  const s = new Sprite(60, 50);
  // --- hinten (Hohes, das den Kopf nicht verdecken darf, nur ohne Insassen)
  if (form === 1 && !drin) {
    s.part((p) => {
      for (let j = 9; j < BY; j++) {
        const t = (j - 8) / (BY - 8), hw = 13.5 * Math.pow(Math.sin((t * Math.PI) / 2), 0.8);
        p.rect(Math.round(29.5 - hw), j, Math.round(29.5 + hw) - Math.round(29.5 - hw) + 1, 1, R.red[2]);
      }
      p.shadeShape(R.red[2], R.red, { depth: 2, highlight: 1 });
      for (let j = 13; j < BY - 2; j++) {
        const t = (j - 8) / (BY - 8), hw = 13.5 * Math.pow(Math.sin((t * Math.PI) / 2), 0.8);
        p.set(Math.round(29.5 - hw * 0.55), j, j < 20 ? R.red[4] : R.red[3]);
      }
      p.rect(14, BY - 3, 32, 2, PAPIER[3]).rect(14, BY - 2, 32, 1, PAPIER[1]).set(15, BY - 3, PAPIER[4]);
    }, R.red);
  } else if (form === 4) {
    s.part((p) => p.rect(40, 1, 2, BY - 1, R.walnut[2]).rect(40, 1, 1, BY - 1, R.walnut[3]), R.walnut);
    s.part((p) => {
      p.poly([[43, 4], [51, 18], [43, 18]], PAPIER[3]);
      p.rect(43, 16, 7, 2, PAPIER[2]).rect(44, 9, 1, 7, PAPIER[4]);
    }, PAPIER);
    s.part((p) => p.poly([[42, 0], [48, 1.5], [42, 3]], R.red[2]).set(42, 0, R.red[3]), R.red);
  } else if (form === 2) {
    s.part((p) => p.rect(44, BY - 20, 2, 20, R.walnut[2]).rect(44, BY - 20, 1, 20, R.walnut[3]), R.walnut);
    s.part((p) => {
      p.poly([[46, BY - 20], [54, BY - 19], [53, BY - 16], [54, BY - 13], [46, BY - 14]], R.pink[2]);
      p.rect(46, BY - 20, 2, 1, R.pink[4]).rect(47, BY - 15, 6, 1, R.pink[1]);
    }, R.pink);
  } else if (form === 5) {
    s.part((p) => {
      p.poly([[40, BY + 2], [42, BY - 10], [47, BY - 10], [48, BY + 2]], R.blue[2]);
      p.rect(42, BY - 10, 5, 1, R.blue[3]).rect(47, BY - 9, 1, 10, R.blue[1]);
    }, R.blue);
  } else if (form === 0) {
    // offene Klappen links und rechts
    s.part((p) => {
      p.poly([[3, BY - 7], [12, BY - 7], [19, BY], [10, BY]], PAPP[3]);
      p.poly([[56, BY - 7], [47, BY - 7], [40, BY], [49, BY]], PAPP[1]);
      p.rect(4, BY - 7, 8, 1, PAPP[4]).rect(48, BY - 7, 8, 1, PAPP[2]);
    }, PAPP);
  }
  if (form === 5) {   // Flügel hinter dem Kasten
    s.part((p) => {
      p.rrect(1, BY + 7, 58, 6, R.blue[2], 2);
      p.rect(2, BY + 7, 56, 1, R.blue[3]).rect(1, BY + 8, 58, 1, R.blue[3]).rect(2, BY + 12, 56, 1, R.blue[1]);
      p.set(3, BY + 7, R.blue[4]).set(56, BY + 8, R.blue[4]);
    }, R.blue);
  }
  // --- Kasten
  s.part((p) => {
    p.rect(11, BY + 1, 38, 21, PAPP[2]);
    p.rect(11, BY + 1, 38, 2, PAPP[3]).rect(12, BY + 1, 6, 1, PAPP[4]);
    p.rect(11, BY + 3, 1, 18, PAPP[3]);
    p.rect(44, BY + 3, 1, 19, PAPP_FALZ).rect(45, BY + 3, 4, 19, PAPP[1]);
    p.rect(12, 47, 32, 2, PAPP[1]).rect(45, BY + 1, 4, 2, PAPP[2]);
    p.rect(16, BY + 6, 1, 5, PAPP[1]).rect(38, BY + 9, 1, 4, PAPP[1]);
  }, PAPP);
  // --- vorn, je Form
  switch (form) {
    case 0:   // Klebeband längs über die Mitte
      s.part((p) => {
        p.rect(26, BY - 1, 8, 21, R.sand[2]);
        p.rect(27, BY - 1, 1, 21, R.sand[3]).rect(33, BY - 1, 1, 21, R.sand[1]).rect(26, BY - 1, 8, 1, R.sand[3]);
        p.set(26, BY + 19, null).set(33, BY + 19, null).rect(29, BY + 6, 2, 1, R.sand[3]);
      }, null);
      break;
    case 1:   // Rakete: Flossen, Bullauge, Sterne
      s.part((p) => {
        p.poly([[11, 36], [4, 44], [4, 50], [11, 50]], R.red[2]);
        p.poly([[48, 36], [55, 44], [55, 50], [48, 50]], R.red[2]);
        p.shadeShape(R.red[2], R.red, { depth: 1, highlight: 1 });
      }, R.red);
      bullauge(s, 29.5, BY + 9.5, 6);
      s.part((p) => { stern(p, 17, BY + 6); stern(p, 43, BY + 17); stern(p, 19, BY + 16); }, null);
      if (drin) s.part((p) => p.rect(11, BY + 1, 38, 2, R.red[2]).rect(11, BY + 1, 38, 1, R.red[3]), null);
      break;
    case 2: { // Burg: Zinnen, Tor, Fensterschlitze
      for (let i = 0; i < 5; i++) {
        const mx = 10 + 8 * i;
        s.part((p) => {
          p.rect(mx + 1, BY - 5, 4, 7, PAPP[2]);
          p.rect(mx + 1, BY - 5, 1, 7, PAPP[3]).rect(mx + 1, BY - 5, 4, 1, PAPP[3]).rect(mx + 4, BY - 4, 1, 6, PAPP[1]);
        }, PAPP);
        s.rect(mx + 1, BY, 4, 1, PAPP[3]).rect(mx + 4, BY, 1, 1, PAPP[1]);
      }
      s.part((p) => {
        p.rect(25, BY + 10, 10, 12, PAPP_FALZ);
        p.ellipse(29.5, BY + 10, 4.6, 3, PAPP_FALZ);
        p.rect(25, BY + 9, 2, 13, PAPP[1]).rect(29, BY + 9, 1, 13, PAPP[1]).rect(25, BY + 21, 10, 1, PAPP[1]);
      }, PAPP);
      for (const wx of [14, 40]) s.part((p) => p.rect(wx, BY + 7, 4, 5, 'ink').rect(wx + 1, BY + 6, 2, 1, 'ink').set(wx + 3, BY + 11, 'inkSoft'), PAPP);
      break;
    }
    case 3:   // Auto: Fenster, Pappteller-Räder, Licht
      for (const wx of [15, 33]) {
        s.part((p) => {
          p.rrect(wx, BY + 5, 11, 7, R.glass[2], 1);
          p.rect(wx + 1, BY + 5, 9, 1, R.glass[3]).rect(wx, BY + 11, 11, 1, R.glass[1]);
          p.set(wx + 2, BY + 7, R.glass[4]).set(wx + 3, BY + 6, R.glass[4]).set(wx + 7, BY + 9, R.glass[4]);
        }, PAPP);
      }
      for (const cx of [17.5, 41.5]) {
        s.part((p) => {
          p.circle(cx, 44, 5, R.porcelain[2]);
          p.shadeEllipse(cx, 44, 5, 5, R.porcelain);
          p.circle(cx, 44, 3, R.porcelain[3]);
          p.rect(Math.floor(cx), 43, 2, 2, 'steel2').set(Math.floor(cx), 43, 'steel3');
        }, R.porcelain);
      }
      s.part((p) => p.rect(46, BY + 9, 3, 4, R.yellow[2]).set(46, BY + 9, R.yellow[4]).rect(48, BY + 10, 1, 3, R.yellow[1]), R.yellow);
      if (drin) {
        s.part((p) => {
          p.ellipse(29.5, BY + 1, 5.5, 5, R.charcoal[2]);
          p.ellipse(29.5, BY + 1, 3.6, 3.2, null);
          for (let j = BY; j < BY + 8; j++) p.rect(20, j, 20, 1, null);
          p.rect(29, BY - 3, 2, 3, R.charcoal[3]).set(26, BY - 3, R.charcoal[4]).set(27, BY - 4, R.charcoal[4]);
        }, null);
      }
      break;
    case 4:   // Schiff: Wellen und Bullaugen
      s.part((p) => {
        p.rect(11, 41, 38, 5, R.blue[2]);
        for (let i = 11; i < 48; i += 8) { p.rect(i + 1, 40, 4, 1, R.blue[2]).rect(i + 2, 39, 2, 1, R.blue[2]); }
        for (let i = 11; i < 48; i += 8) { p.rect(i + 2, 39, 2, 1, R.blue[4]).set(i + 1, 40, R.blue[3]).set(i + 4, 40, R.blue[3]); }
        p.rect(11, 45, 38, 1, R.blue[1]);
        p.rect(11, 43, 38, 1, R.blue[3]);
        for (let i = 15; i < 48; i += 8) p.rect(i, 43, 3, 1, R.blue[2]);
      }, null);
      bullauge(s, 20.5, BY + 7.5, 3.5);
      bullauge(s, 36.5, BY + 7.5, 3.5);
      break;
    default:  // Flugzeug: Propeller vorn links, runde Fenster
      s.part((p) => {
        p.ellipse(6.5, BY + 10.5, 1.4, 9, 'steel2');
        p.rect(6, BY + 2, 1, 7, 'steel3').rect(7, BY + 12, 1, 7, 'steel1');
      }, R.steel);
      s.part((p) => {
        p.ellipse(8.5, BY + 10.5, 2.5, 2.5, R.red[2]);
        p.shadeEllipse(8.5, BY + 10.5, 2.5, 2.5, R.red);
      }, R.red);
      bullauge(s, 21, BY + 6.5, 3);
      bullauge(s, 38.5, BY + 6.5, 3);
  }
  return s;
}

// ------------------------------------------------------------------------------------------- Hand-Ding
function bildInHand() {
  const s = new Sprite(14, 12);
  s.part((p) => {
    p.rect(0, 0, 14, 12, WOOD[2]);
    p.rect(0, 0, 14, 1, WOOD[3]).rect(0, 0, 1, 12, WOOD[3]).rect(13, 1, 1, 11, WOOD[1]).rect(0, 11, 14, 1, WOOD[1]);
    p.rect(2, 2, 10, 8, PAPIER[3]).rect(2, 2, 10, 1, PAPIER[1]).rect(2, 3, 1, 7, PAPIER[2]);
    p.rect(3, 8, 9, 2, R.green[2]).rect(4, 8, 4, 1, R.green[3]);
    p.rect(9, 3, 2, 2, R.yellow[2]).set(9, 3, R.yellow[4]);
    p.rect(4, 4, 2, 2, R.red[2]).set(4, 4, R.red[3]).set(5, 6, R.green[1]).set(5, 7, R.green[1]);
  }, null);
  // Umriss nur außen (Rähmchen in Holz-Dunkel)
  const o = new Sprite(14, 12);
  o.rect(0, 0, 14, 1, WOOD[0]).rect(0, 11, 14, 1, WOOD[0]).rect(0, 0, 1, 12, WOOD[0]).rect(13, 0, 1, 12, WOOD[0]);
  s.blit(o);
  s.set(1, 1, WOOD[4]);
  return s;
}

// ------------------------------------------------------------------------------------------- Kette
function kette(m) {
  const s = new Sprite(14, 8);
  const cols = KETTEN[m - 1];
  const reihe = [cols[0], cols[1], cols[2], cols[0], cols[2], cols[1], cols[0]];
  const ys = [0, 2, 3, 4, 3, 2, 0];
  reihe.forEach((r, i) => {
    const x = i * 2, y = ys[i];
    s.rect(x, y, 2, 2, r[2]).set(x, y, r[3]).set(x + 1, y + 1, r[1]);
  });
  // Anhänger (gelb)
  s.rect(6, 6, 2, 2, R.yellow[2]).set(6, 6, R.yellow[4]).set(7, 7, R.yellow[1]);
  return s;
}

// ------------------------------------------------------------------------------------------- Partikel
function pPerle(ramp) {
  const s = new Sprite(6, 6);
  s.part((p) => {
    p.rrect(1, 1, 4, 4, ramp[2], 1);
    p.set(2, 1, ramp[3]).set(1, 2, ramp[3]).set(2, 2, 'eyeHi').set(4, 3, ramp[1]).set(3, 4, ramp[1]).set(4, 4, ramp[1]);
  }, ramp);
  return s;
}
function pKnete(ramp) {
  const s = new Sprite(6, 4);
  s.part((p) => {
    p.rect(1, 1, 4, 2, ramp[2]).set(1, 1, ramp[3]).set(2, 1, ramp[3]).set(4, 2, ramp[1]).set(3, 2, ramp[1]);
  }, ramp);
  return s;
}
function pKlecks(ramp) {
  const s = new Sprite(6, 6);
  s.part((p) => {
    p.rect(2, 1, 2, 1, ramp[3]).rect(1, 2, 4, 1, ramp[2]).rect(1, 3, 3, 1, ramp[2]);
    p.set(2, 2, ramp[4]).set(1, 2, ramp[3]).set(3, 3, ramp[1]).set(4, 2, ramp[1]);
    p.set(2, 4, ramp[2]).set(4, 4, ramp[1]);
  }, ramp);
  return s;
}

// ------------------------------------------------------------------------------------------- Symbole
function iconPinsel() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.thickLine(12, 1, 7, 6, 0.7, R.walnut[2]);
    p.set(12, 1, R.walnut[3]).set(11, 2, R.walnut[3]);
  }, R.walnut);
  s.part((p) => p.thickLine(7, 6, 5, 8, 0.8, 'steel2').set(6, 6, 'steel3'), R.steel);
  s.part((p) => {
    p.poly([[4, 7], [7, 10], [3, 12], [1, 13], [2, 11]], R.red[2]);
    p.set(4, 8, R.red[3]).set(3, 9, R.red[3]).set(5, 10, R.red[1]).set(3, 11, R.red[1]);
  }, R.red);
  return s;
}
function iconKnete() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.shadeEllipse(7, 8, 5.6, 4.2, R.pink);
    p.rect(4, 6, 2, 1, R.pink[4]).set(3, 7, R.pink[4]);
    p.set(9, 9, R.pink[1]).set(10, 8, R.pink[1]).set(8, 10, R.pink[3]);
  }, R.pink);
  return s;
}

// ------------------------------------------------------------------------------------------- Malmodus
function topf(v, aktiv) {
  const oy = aktiv ? 10 : 0;
  const s = new Sprite(28, 28 + oy);
  const F = FARBEN[v], G = R.glass;
  // Glas
  s.part((p) => {
    p.rrect(3, oy + 5, 22, 22, G[3], 2);
    p.rect(4, oy + 6, 1, 19, G[4]).rect(22, oy + 7, 2, 18, G[2]).rect(5, oy + 25, 18, 1, G[2]);
    // Farbe im Glas
    p.rrect(4, oy + 12, 20, 14, F[2], 2);
    p.rect(4, oy + 12, 20, 2, F[3]).rect(20, oy + 14, 3, 11, F[1]).rect(6, oy + 24, 15, 1, F[1]);
    p.set(6, oy + 12, F[4]).set(7, oy + 12, F[4]);
    p.rect(5, oy + 7, 1, 4, 'eyeHi');
  }, G);
  // Deckelrand
  s.part((p) => {
    p.rect(1, oy + 3, 26, 3, 'steel2');
    p.rect(1, oy + 3, 26, 1, 'steel3').rect(1, oy + 5, 26, 1, 'steel1').set(3, oy + 3, 'steel4');
  }, R.steel);
  if (aktiv) {
    s.part((p) => {
      p.rect(18, 1, 3, 12, WOOD[2]).rect(18, 1, 1, 12, WOOD[3]).rect(20, 1, 1, 12, WOOD[1]);
      p.rect(18, 13, 3, 3, 'steel2').set(18, 13, 'steel3');
      p.rect(18, 16, 3, 2, F[2]).set(18, 16, F[3]);
    }, WOOD);
  }
  return s;
}

function wolke() {
  const s = new Sprite(32, 18);
  const ZEILEN = [[4, 5], [2, 9], [1, 12], [0, 14], [0, 14], [1, 12], [3, 8]];
  s.part((p) => {
    ZEILEN.forEach(([o, w], j) => p.rect(2 + o * 2, 2 + j * 2, w * 2, 2, R.porcelain[3]));
    p.circle(13, 5, 4, R.porcelain[3]).circle(20, 6, 4, R.porcelain[3]);
    p.shadeShape(R.porcelain[3], [R.porcelain[0], R.porcelain[1], R.porcelain[2], R.porcelain[3], R.porcelain[4]], { depth: 2, highlight: 1 });
    p.rect(8, 10, 4, 2, R.blue[2]).set(8, 10, R.blue[3]);   // Radier-Spur
  }, R.porcelain);
  return s;
}

function haken() {
  const s = new Sprite(32, 32);
  s.part((p) => {
    p.rrect(0, 0, 32, 32, R.green[2], 3);
    p.shadeShape(R.green[2], R.green, { depth: 2, highlight: 1 });
    p.rect(4, 4, 8, 2, R.green[4]);
  }, R.green);
  s.part((p) => {
    p.thickLine(8, 17, 12, 21, 1.4, PAPIER[3]);
    p.thickLine(12, 21, 23, 9, 1.4, PAPIER[3]);
  }, R.green);
  return s;
}

function klebe() {
  const s = new Sprite(18, 6);
  s.rect(0, 0, 18, 6, R.sand[3]).rect(0, 5, 18, 1, R.sand[2]).rect(17, 0, 1, 6, R.sand[2]);
  s.rect(1, 1, 10, 1, R.sand[4]);
  for (const y of [0, 2, 4]) s.set(0, y, null).set(17, y + 1, null);
  return s;
}

// ------------------------------------------------------------------------------------------- Blatt
const sheet = new SheetBuilder('basteln');
// Plan 04 §2.3: Frame-Namen tragen die Typ-Id samt Präfix ('basteln:…', Doppelpunkt erlaubt). Die Namensprüfung
// in tools/pixel/sheet.mjs kennt den Doppelpunkt noch nicht; darum hier mit Platzhalter prüfen und den echten
// Namen danach eintragen (Reihenfolge, Tags und Pivots bleiben unverändert).
const echt = new Map();
const add0 = sheet.add.bind(sheet);
sheet.add = (name, sprite, opts = {}) => {
  const ersatz = (n) => n && n.replace(/:/g, '__');
  if (echt.has(ersatz(name))) throw new Error(`Frame "${name}" doppelt`);
  add0(ersatz(name), sprite, { ...opts, tag: ersatz(opts.tag) || null });
  const it = sheet.items[sheet.items.length - 1];
  echt.set(it.name, name);
  it.name = name;
  if (opts.tag) it.tag = opts.tag;
  return sheet;
};
for (const art of ['leer', 'kind', 'figur', 'gold']) sheet.add(`basteln:bildrahmen.${art}`, rahmen(art), { pivot: { x: 0, y: 32 + RY } });
FORM_NAMEN.forEach((n, i) => sheet.add(`basteln:knetetisch.${n}`, knetetisch(i), { pivot: { x: 0, y: 24 + KY } }));
sheet.add('basteln:perlenkasten.zu', perlenkasten(false, 0), { logical: [10, 10] });
sheet.add('basteln:perlenkasten.offen.0', perlenkasten(true, 0), { tag: 'basteln:perlenkasten.offen', duration: 140, pivot: { x: 0, y: 20 + PY } });
sheet.add('basteln:perlenkasten.offen.1', perlenkasten(true, 1), { tag: 'basteln:perlenkasten.offen', duration: 120, pivot: { x: 0, y: 20 + PY } });
KARTON_NAMEN.forEach((n, i) => sheet.add(`basteln:pappkarton.${n}`, karton(i, false), { pivot: { x: KX0, y: 50 } }));
sheet.add('basteln:pappkarton.rakete.drin', karton(1, true), { pivot: { x: KX0, y: 50 } });
sheet.add('basteln:pappkarton.auto.drin', karton(3, true), { pivot: { x: KX0, y: 50 } });
sheet.add('item.basteln:bild', bildInHand(), { pivot: { x: 6, y: 12 } });
for (const b of ['b7x5', 'b8x7', 'b8x8']) for (let m = 1; m <= 4; m++) sheet.add(`fig.koerper.${b}.basteln:kette.${m}`, kette(m), { pivot: { x: 6, y: 0 } });
PERLEN.forEach((r, i) => sheet.add(`p.basteln:perle.${i}`, pPerle(r), { pivot: { x: 1, y: 1 } }));
KNETE.forEach((r, i) => sheet.add(`p.basteln:knete.${i}`, pKnete(r), { pivot: { x: 1, y: 1 } }));
FARBEN.slice(1).forEach((r, i) => sheet.add(`p.basteln:klecks.${i}`, pKlecks(r), { pivot: { x: 1, y: 1 } }));
sheet.add('icon.basteln:pinsel', iconPinsel());
sheet.add('icon.basteln:knete', iconKnete());
for (let v = 1; v <= 8; v++) {
  sheet.add(`ui.basteln:topf.${v}`, topf(v, false), { pivot: { x: 0, y: 0 } });
  sheet.add(`ui.basteln:topf.${v}.aktiv`, topf(v, true), { pivot: { x: 0, y: 10 } });
}
sheet.add('ui.basteln:wolke', wolke(), { pivot: { x: 2, y: 2 } });
sheet.add('ui.basteln:haken', haken(), { pivot: { x: 0, y: 0 } });
sheet.add('ui.basteln:klebe', klebe(), { pivot: { x: 0, y: 0 } });
sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview();

