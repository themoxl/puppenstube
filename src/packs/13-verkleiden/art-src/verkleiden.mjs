// Objektblatt des Packs „verkleiden“ (13-verkleiden.js): Möbel, Hand-Dinge, Symbole, Partikel, Bildtafel-Kacheln.
// Start: node src/packs/13-verkleiden/art-src/verkleiden.mjs [--vorschau]   → ../art/verkleiden.png + .json
//
// Frame-Name → Herkunft in 13-verkleiden.js (Typ w×h logisch, Sprite 2×; Pivot nur bei Überhang)
//   verkleiden:kostuemkiste.zu                 kisteZeichnen, s.open <= 0 (18×12, Deckel ragt 1 px seitlich, Füße 1 px unter
//                                              die Bodenlinie, offener Deckel 5 px hoch → 40×36, Pivot (2,34))
//   verkleiden:kostuemkiste.offen.<kostuem>    kisteZeichnen, s.open > 0, ZEIGT[s.v % 8]: krone fee ritter raumanzug
//                                              pirat katze hase dino (das gezeigte Kostüm guckt heraus)
//   verkleiden:frisierstuhl                    stuhlZeichnen, Lehne von vorn (14×20)
//   verkleiden:frisierstuhl.dreh               stuhlZeichnen, phase 1 beim Drehen (s._dreh < 1,2 s): Lehne schmal von der Seite
//   verkleiden:salonspiegel.aus / .an          spiegelZeichnen, s.on (14×18 Wand, Birnen ragen 1 px heraus → 32×38, Pivot (2,38))
//   verkleiden:salonspiegel.licht              render-Haken „spiegellicht“ (z 75, nachts): nur die leuchtenden Birnen (glowSprite)
//   verkleiden:schminktisch.topf<v>            tischZeichnen, s.v 0–2 wählt das offene Töpfchen (18×22, Töpfchen 3 ragt 1 px
//                                              rechts heraus → 38×44, Pivot (0,44))
//   verkleiden:schminktisch.topf<v>.hops       dasselbe beim Klimpern (s._klimper < 0,6 s, hop): offenes Töpfchen 1 px hoch
//   verkleiden:kostuemstaender                 staenderZeichnen in Ruhe (20×28, Füße ragen 1 px heraus → 44×56, Pivot (2,56))
//   verkleiden:kostuemstaender.schwingt.0–3    dasselbe nach Tippen/Empfangen (s._schwing < 1,6 s), Tag …schwingt (Schaukeln)
//   item.verkleiden:zauberstab                 zeichneKopf 'fee': Stab an F.handR (Pivot = Handpunkt)
//   item.verkleiden:schild                     zeichneKopf 'ritter': Schild an F.handL (Pivot = Handpunkt)
//   item.verkleiden:fahne.0–1                  zeichneKopf 'ritter': Fahne an F.handR, w = floor(t*3)%2 (Tag item.verkleiden:fahne)
//   icon.verkleiden:krone/schere/farbe/schleife/pinsel   icons (7×7 → 14×14)
//   p.verkleiden:stoff.0–5                     Partikel STOFF, Farbe STOFF_FARBEN[seed] (rot rosa lila gold türkis grün)
//   p.verkleiden:wirbel (+ .<kostuem>)         Partikel WIRBEL, Farbe GOLD bzw. K[id].farbe beim Anziehen
//   p.verkleiden:haar                          Partikel HAAR, Farbe = Haarfarbe → Schlüsselrampe Haar (hairBrown) umfärben
//   p.verkleiden:puder.0–4                     Partikel PUDER, PUDER_FARBEN[seed] (rot blau gelb rosa grün)
//   ui.verkleiden:foehn / ui.verkleiden:kamm   kachelFoehn / kachelKamm (Bildtafel Salon, ohne Hintergrund-Klecks)
//   ui.verkleiden:schleife-<farbe>             kachelSchleife(i), große Schleife (rot rosa blau gelb lila gruen)
// Nicht als Bild: rund() (Klecks hinter den Kacheln, Code), Seifenbläschen in kachelGesicht (4 Punkte, Code),
//   Puppen- und Kopf-Kacheln (setzen sich zur Laufzeit aus den Figurenteilen und figur.png zusammen).
import { Sprite, RAMPS, hd } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { P, R, add, lp, SCHLEIFEN, KEY_HAIR } from './_gemeinsam.mjs';

const T = R.truhe, G = R.gold;
const LID = [T[0], T[2], T[3], T[4], '#ffffff'];   // heller Deckel (TRUHE_L)

// ------------------------------------------------------------------ Kostümkiste (18×12)
const ZEIGT = ['krone', 'fee', 'ritter', 'raumanzug', 'pirat', 'katze', 'hase', 'dino'];

function kisteKorpus(s) {
  const L = lp(s, 2, 10);
  // Füßchen (1 px unter der Bodenlinie wie bisher)
  s.part((p) => { p.rect(4, 34, 4, 2, 'walnut1').rect(32, 34, 4, 2, 'walnut1').rect(4, 34, 4, 1, 'walnut2').rect(32, 34, 4, 1, 'walnut2'); }, null);
  // Korpus
  s.part((p) => {
    p.rrect(2, 16, 36, 18, T[2], 1);
    p.shadeShape(T[2], T, { depth: 2, highlight: 1 });
    p.rect(4, 18, 32, 1, T[3]);                     // Lichtkante oben (TRUHE_L)
    p.rect(4, 30, 32, 2, T[1]);                     // Schattenleiste unten (TRUHE_D)
    // Goldbeschläge (GOLD_D)
    for (const bx of [8, 30]) {
      p.rect(bx, 18, 2, 12, G[1]).rect(bx, 18, 1, 12, G[2]);
      p.set(bx, 19, G[4]).set(bx, 28, G[3]);
    }
    // Sticker: Stern gelb, Punkte rosa und weiß
    p.sparkle(15, 25, 'yellow2', 1, 'yellow3');
    p.rect(26, 22, 2, 2, 'pink2').set(26, 22, 'pink4');
    p.rect(28, 28, 2, 2, 'cream3');
    p.rect(12, 28, 2, 2, 'pink2');
  }, T);
  // Schild in der Mitte (GOLD)
  s.part((p) => { p.rect(18, 22, 4, 4, G[2]).set(18, 22, G[4]).rect(21, 23, 1, 3, G[1]).rect(18, 25, 4, 1, G[1]); }, G);
  return L;
}

function kisteZu() {
  const s = new Sprite(40, 36);
  kisteKorpus(s);
  // Deckel (box(x-1, y, w+2, 4), TRUHE_L) leicht gewölbt
  s.part((p) => {
    p.rrect(0, 10, 40, 8, LID[2], 2);
    p.shadeShape(LID[2], LID, { depth: 1, highlight: 1 });
    p.rect(3, 12, 34, 1, T[4]);                     // Glanzstreifen
    p.rect(2, 16, 36, 1, T[1]);
  }, T);
  // Schloss
  s.part((p) => { p.rect(18, 14, 4, 4, G[2]).set(18, 14, G[4]).set(20, 16, G[0]); }, G);
  return s;
}

function kisteInhalt(s, z) {
  const cx = 20;
  switch (z) {
    case 'krone':
      s.part((p) => {
        p.poly([[13, 13], [13, 7], [16, 10], [20, 5], [24, 10], [27, 7], [27, 13]], G[2]);
        p.shadeShape(G[2], G, { depth: 1, highlight: 1 });
        p.rect(14, 11, 13, 1, G[3]);
        p.rect(19, 10, 3, 3, 'red2').set(19, 10, 'red4');
        p.set(13, 6, G[4]).set(20, 4, G[4]).set(27, 6, G[4]);
      }, G);
      break;
    case 'fee':
      for (const ex of [12.5, 27.5]) s.part((p) => {
        p.ellipse(ex, 10, 4, 3.5, R.fluegel[3]);
        p.shadeEllipse(ex, 10, 4, 3.5, R.fluegel, { min: 2 });
        p.set(ex - 2, 8, '#ffffff');
      }, R.fluegel[1]);
      break;
    case 'ritter':
      s.part((p) => { p.rect(cx - 1, 2, 4, 5, 'red2').rect(cx + 1, 2, 2, 2, 'red3'); }, R.umhang);
      s.part((p) => {
        p.rrect(cx - 6, 6, 12, 8, R.stahl[2], 3);
        p.shadeShape(R.stahl[2], R.stahl, { depth: 2, highlight: 1 });
        p.rect(cx - 5, 10, 10, 1, R.stahl[1]);       // Sehschlitz
        p.set(cx - 3, 7, R.stahl[4]);
      }, R.stahl);
      break;
    case 'raumanzug':
      s.part((p) => {
        p.ellipse(cx, 9, 8, 6, R.rand[1]);
        p.ellipse(cx, 9.5, 6, 4.5, R.glas[2]);
        p.rect(cx - 4, 7, 2, 2, '#ffffff').set(cx - 2, 6, R.glas[4]);
      }, R.rand);
      break;
    case 'pirat':
      s.part((p) => {
        p.rrect(cx - 6, 6, 12, 5, R.hut[2], 2);
        p.rrect(cx - 10, 10, 20, 4, R.hut[2], 2);
        p.rect(cx - 9, 10, 18, 1, R.hut[3]);         // Krempe im Licht (HUT_L)
        p.rect(cx - 5, 7, 10, 1, R.hut[3]);
        p.rect(cx - 1, 8, 2, 2, 'yellow2');          // Schnalle
      }, R.hut);
      break;
    case 'katze':
      s.part((p) => {
        p.poly([[12, 12], [12, 5], [17, 9], [23, 9], [28, 5], [28, 12]], R.katze[2]);
        p.shadeShape(R.katze[2], R.katze, { depth: 1, highlight: 1 });
        p.rect(13, 8, 2, 2, 'pink2').rect(26, 8, 2, 2, 'pink2');
        p.rect(16, 11, 2, 1, R.katze[1]).rect(22, 11, 2, 1, R.katze[1]);   // Streifen
      }, R.katze);
      break;
    case 'hase':
      for (const ex of [cx - 5, cx + 2]) s.part((p) => {
        p.rrect(ex, 0, 4, 13, R.hase[2], 2);
        p.shadeShape(R.hase[2], R.hase, { depth: 1, highlight: 1 });
        p.rect(ex + 1, 2, 2, 8, 'pink3').rect(ex + 1, 3, 1, 6, 'pink2');
      }, R.hase);
      break;
    default: // dino
      s.part((p) => {
        for (const [sx, sy] of [[cx - 5, 9], [cx - 1, 7], [cx + 3, 9]]) p.poly([[sx, sy + 4], [sx + 2, sy], [sx + 4, sy + 4]], R.zacken[2]);
      }, R.zacken);
      s.part((p) => {
        p.rrect(cx - 8, 11, 16, 4, R.dino[2], 1);
        p.shadeShape(R.dino[2], R.dino, { depth: 1, highlight: 1 });
        p.rect(cx - 6, 12, 2, 1, '#ffffff');
      }, R.dino);
  }
}

function kisteOffen(z) {
  const s = new Sprite(40, 36);
  // aufgeklappter Deckel (box(x, y-4, w, 5, TRUHE_D)) als dunkle Innenseite
  s.part((p) => {
    p.rrect(2, 2, 36, 16, T[1], 2);
    p.rect(4, 4, 32, 2, T[2]);                      // Deckelrand im Licht (TRUHE_L)
    p.set(5, 4, T[3]);
    p.rect(4, 12, 32, 5, T[0]);                     // Innenraum
  }, T);
  kisteInhalt(s, z);
  kisteKorpus(s);
  return s;
}

// ------------------------------------------------------------------ Frisierstuhl (14×20)
const ROSA = R.rosa, CH = R.chrom;
function stuhl(dreh) {
  const s = hd(14, 20);
  // Fuß, Säule, Fußstütze (Chrom)
  s.part((p) => {
    p.rrect(4, 36, 20, 4, CH[2], 1);
    p.rect(6, 36, 16, 1, CH[3]).set(7, 36, CH[4]).rect(5, 39, 18, 1, CH[1]);
    p.rect(12, 22, 4, 14, CH[2]).rect(12, 22, 1, 14, CH[3]).rect(15, 22, 1, 14, CH[1]);
    p.rect(8, 30, 12, 2, CH[3]).rect(8, 31, 12, 1, CH[2]);
  }, CH);
  // Lehne (vorn: gepolstert mit Knöpfen; drehend: schmal von der Seite)
  if (dreh) {
    s.part((p) => {
      p.rrect(10, 2, 8, 22, ROSA[1], 2);
      p.rect(11, 4, 2, 18, ROSA[2]).set(11, 4, ROSA[3]);
    }, ROSA);
  } else {
    s.part((p) => {
      p.rrect(4, 2, 20, 22, ROSA[2], 3);
      p.shadeShape(ROSA[2], ROSA, { depth: 2, highlight: 1 });
      p.rect(7, 4, 13, 1, ROSA[4]);
      for (const [bx, by] of [[10, 10], [17, 10], [10, 16], [17, 16]]) p.set(bx, by, ROSA[1]).set(bx, by + 1, ROSA[3]);
      p.dither(6, 19, 16, 2, ROSA[1], { only: ROSA[2] });
    }, ROSA);
  }
  // Sitz
  s.part((p) => {
    p.rrect(2, 18, 24, 8, ROSA[2], 2);
    p.shadeShape(ROSA[2], ROSA, { depth: 2, highlight: 1 });
    p.rect(5, 20, 18, 1, ROSA[4]);
    p.rect(6, 23, 16, 1, ROSA[3]);
  }, ROSA);
  // Armlehnen (Chromrohr)
  s.part((p) => {
    p.rect(0, 14, 6, 2, CH[2]).rect(22, 14, 6, 2, CH[2]);
    p.rect(0, 14, 6, 1, CH[3]).rect(22, 14, 6, 1, CH[3]);
    p.rect(0, 16, 2, 4, CH[2]).rect(26, 16, 2, 4, CH[1]);
  }, CH);
  return s;
}

// ------------------------------------------------------------------ Salonspiegel (14×18, Wand)
const BIRNEN = [[2, -1], [6, -1], [10, -1], [-1, 4], [-1, 10], [13, 4], [13, 10]];
function birne(p, bx, by, an) {
  const L = R.birne;
  if (an) p.rrect(bx, by, 4, 4, L[2], 1).set(bx + 1, by + 1, L[4]).set(bx + 2, by + 1, L[3]).rect(bx + 1, by + 3, 2, 1, L[1]);
  else p.rrect(bx, by, 4, 4, CH[3], 1).set(bx + 1, by + 1, CH[4]).rect(bx + 1, by + 3, 2, 1, CH[2]);
}
function spiegel(an, nurLicht) {
  const s = new Sprite(32, 38);
  if (!nurLicht) {
    s.part((p) => {
      p.rrect(2, 2, 28, 36, G[2], 1);
      p.shadeShape(G[2], G, { depth: 2, highlight: 1 });
      p.rect(4, 4, 24, 1, G[4]);                   // GOLD_L
      p.rect(5, 5, 22, 30, G[0]);
    }, G);
    s.part((p) => {
      p.rect(6, 6, 20, 28, R.glas[2]);
      p.rect(6, 30, 20, 4, R.glas[1]);
      p.dither(6, 28, 20, 2, R.glas[1], { only: R.glas[2] });
      // Spiegelungen (weiß) und heller Strich (GLAS_L)
      p.rect(8, 10, 2, 8, '#ffffff').rect(10, 8, 2, 2, '#ffffff').rect(10, 10, 1, 4, R.glas[4]);
      p.rect(20, 22, 2, 6, R.glas[3]).set(22, 21, R.glas[3]);
    }, null);
  }
  s.part((p) => { for (const [bx, by] of BIRNEN) birne(p, 2 + 2 * bx, 2 + 2 * by, an); }, an ? R.birne : CH);
  return s;
}

// ------------------------------------------------------------------ Schminktisch (18×22)
const TOPF = [RAMPS.red, RAMPS.blue, RAMPS.yellow, RAMPS.green, RAMPS.pink];
function tisch(v, hop) {
  const s = new Sprite(38, 44);
  const CR = RAMPS.cream, H = R.holz;
  // Beinchen (HOLZ_D)
  s.part((p) => { for (const lx of [4, 28]) p.rect(lx, 34, 4, 10, H[1]).rect(lx, 34, 1, 10, H[2]).rect(lx + 3, 34, 1, 10, H[0]); }, H);
  // Spiegelchen mit Hals
  s.part((p) => { p.rect(16, 16, 4, 6, ROSA[1]).rect(16, 16, 1, 6, ROSA[2]); }, ROSA);
  s.part((p) => {
    p.rrect(8, 0, 20, 18, ROSA[2], 3);
    p.shadeShape(ROSA[2], ROSA, { depth: 1, highlight: 1 });
    p.rrect(10, 2, 16, 14, R.glas[2], 2);
    p.rect(10, 13, 16, 3, R.glas[1]);
    p.rect(12, 4, 2, 2, '#ffffff').rect(12, 6, 1, 4, '#ffffff');
    p.set(23, 11, R.glas[3]).set(22, 12, R.glas[3]);
  }, ROSA);
  // Pinsel im Becher
  s.part((p) => { p.rect(30, 8, 2, 10, H[3]).rect(31, 8, 1, 10, H[2]); p.rect(30, 6, 2, 2, ROSA[2]).set(30, 6, ROSA[3]); }, null);
  // Tischplatte (weiß, Kante ROSA_L)
  s.part((p) => {
    p.rect(0, 20, 36, 8, CR[2]);
    p.rect(0, 20, 36, 2, CR[3]).set(1, 20, CR[4]);
    p.rect(0, 22, 36, 2, ROSA[3]);
    p.rect(0, 26, 36, 2, CR[1]);
  }, CR);
  // Schublade (ROSA) mit Goldknopf
  s.part((p) => {
    p.rect(4, 26, 28, 8, ROSA[2]);
    p.shadeShape(ROSA[2], ROSA, { depth: 1, highlight: 1 });
    p.rect(16, 29, 4, 2, G[2]).set(16, 29, G[4]);
  }, ROSA);
  // Farbtöpfchen: v wählt das offene (Farbe TOPF[(i+v)%5]); hop hebt es 2 HD-px
  for (let i = 0; i < 3; i++) {
    const tx = 2 + i * 6 + (i === 2 ? 18 : 0), up = i === v && hop ? 2 : 0, ty = 14 - up;
    const col = TOPF[(i + v) % TOPF.length];
    const PO = RAMPS.porcelain;
    s.part((p) => {
      p.rrect(tx, ty, 6, 6, PO[2], 1);
      p.rect(tx + 4, ty + 1, 1, 4, PO[1]).set(tx + 1, ty + 2, PO[4]);
      p.rect(tx, ty, 6, 2, col[2]).set(tx + 1, ty, col[4]).set(tx + 5, ty + 1, col[1]);   // Farbe im Töpfchen
      if (i === v) p.rrect(tx + 1, ty - 3, 4, 3, col[2], 1).set(tx + 2, ty - 3, col[4]);
    }, PO);
  }
  return s;
}

// ------------------------------------------------------------------ Kostümständer (20×28)
const HAENGT = [[3, RAMPS.red, 'umhang'], [9, RAMPS.pink, 'kleid'], [15, RAMPS.green, 'dino']];
function staender(phase) {
  const s = new Sprite(44, 56);
  const H = R.holz, X0 = 2;
  // Pfosten, Querstange, Füße
  s.part((p) => {
    for (const px of [X0 + 2, X0 + 36]) p.rect(px, 4, 2, 50, H[1]).rect(px, 4, 1, 50, H[2]);
    p.rect(0, 53, 11, 3, H[1]).rect(33, 53, 11, 3, H[1]).rect(1, 53, 9, 1, H[2]).rect(34, 53, 9, 1, H[2]);
  }, H);
  s.part((p) => {
    p.rrect(X0, 2, 40, 4, H[2], 1);
    p.rect(X0 + 1, 2, 38, 1, H[3]).set(X0 + 2, 2, H[4]).rect(X0 + 1, 5, 38, 1, H[1]);
  }, H);
  // Kleider an Bügeln (schaukeln mit phase)
  HAENGT.forEach(([off, col, art], i) => {
    const sw = phase == null ? 0 : Math.round(Math.sin(phase * Math.PI / 2 + i * 1.7) * 3);
    const hx = X0 + 2 * off + sw;
    s.part((p) => {
      p.rect(hx + 2, 6, 2, 2, CH[1]);
      p.rect(hx - 2, 8, 10, 2, CH[2]).rect(hx - 2, 8, 10, 1, CH[3]);
    }, null);
    s.part((p) => {
      const lang = art === 'kleid' ? 28 : 22;
      p.rrect(hx - 2, 10, 10, lang, col[2], 1);
      if (art === 'kleid') p.poly([[hx - 4, 38], [hx - 1, 30], [hx + 5, 30], [hx + 9, 38]], col[2]);
      p.shadeShape(col[2], col, { depth: 2, highlight: 1 });
      p.rect(hx, 12, 2, 16, col[1]);                // Falte (HAENGT[i][2])
      if (art === 'kleid') p.rect(hx - 3, 34, 12, 4, col[3]).rect(hx - 3, 37, 12, 1, col[1]);   // Saum ROSA_L
      if (art === 'umhang') p.rect(hx - 1, 10, 8, 2, 'cream3');                                 // Kragen
      if (art === 'dino') p.rect(hx + 1, 16, 4, 8, 'yellow3');                                  // Bauch
    }, col);
    if (art === 'dino') s.part((p) => {
      for (const zy of [10, 16, 22]) p.poly([[hx + 8, zy], [hx + 11, zy + 2], [hx + 8, zy + 4]], R.zacken[2]);
    }, R.zacken);
  });
  return s;
}

// ------------------------------------------------------------------ Hand-Dinge (Pivot = Handpunkt F.hand)
function zauberstab() {
  const s = new Sprite(16, 22);   // Hand (h.x,h.y) liegt bei (6,16)
  s.part((p) => { p.rect(6, 8, 2, 10, R.holz[3]).rect(7, 8, 1, 10, R.holz[2]); }, R.holz);
  s.part((p) => {
    p.poly([[7, 0], [9, 4], [13, 4], [10, 7], [11, 11], [7, 9], [3, 11], [4, 7], [1, 4], [5, 4]], 'yellow2');
    p.shadeShape('yellow2', RAMPS.yellow, { depth: 1, highlight: 1 });
    p.set(6, 4, '#ffffff');
  }, RAMPS.yellow);
  return s;
}
function schild() {
  const s = new Sprite(16, 18);   // Hand (l.x,l.y) liegt bei (8,10)
  s.part((p) => {
    p.poly([[1, 1], [14, 1], [14, 9], [8, 16], [7, 16], [1, 9]], 'blue2');
    p.shadeShape('blue2', RAMPS.blue, { depth: 2, highlight: 1 });
    // Herz in der Mitte (statt Wappen)
    p.rect(5, 5, 2, 2, 'yellow2').rect(9, 5, 2, 2, 'yellow2').rect(5, 6, 6, 2, 'yellow2').rect(6, 8, 4, 1, 'yellow2').rect(7, 9, 2, 1, 'yellow2');
    p.set(5, 5, 'yellow4');
  }, RAMPS.blue);
  s.part((p) => { p.rect(1, 1, 14, 1, R.stahl[3]); }, null);
  return s;
}
function fahne(w) {
  const s = new Sprite(18, 30);   // Hand (r.x,r.y) liegt bei (2,26)
  s.part((p) => { p.rect(2, 4, 2, 26, R.holzDunkel[2]).rect(2, 4, 1, 26, R.holzDunkel[3]); p.rect(1, 2, 4, 3, G[2]).set(2, 2, G[4]); }, R.holzDunkel);
  s.part((p) => {
    if (w) p.poly([[4, 5], [12, 4], [17, 7], [12, 9], [4, 10]], 'yellow2');
    else p.poly([[4, 5], [10, 6], [15, 5], [12, 8], [15, 11], [9, 10], [4, 10]], 'yellow2');
    p.shadeShape('yellow2', RAMPS.yellow, { depth: 1, highlight: 1 });
    p.rect(6, 7, 3, 1, 'red2');
  }, RAMPS.yellow);
  return s;
}

// ------------------------------------------------------------------ Symbole (14×14)
function icon(fn, ramp) { const s = new Sprite(14, 14); s.part(fn, ramp); return s; }
const ICONS = {
  krone: () => icon((p) => {
    p.poly([[1, 3], [4, 7], [7, 2], [10, 7], [12, 3], [12, 11], [1, 11]], G[2]);
    p.shadeShape(G[2], G, { depth: 1, highlight: 1 });
    p.rect(2, 9, 10, 1, G[3]).rect(5, 8, 3, 3, 'red2').set(5, 8, 'red4');
    p.set(1, 2, G[4]).set(7, 1, G[4]).set(12, 2, G[4]);
  }, G),
  schere: () => {
    const s = new Sprite(14, 14);
    s.part((p) => { p.thickLine(2, 1, 8, 8, 0.8, R.stahl[3]); p.thickLine(11, 1, 5, 8, 0.8, R.stahl[2]); p.set(3, 2, '#ffffff'); }, R.stahl);
    s.part((p) => {
      for (const hx of [3.5, 9.5]) { p.circle(hx, 10, 2.5, 'pink2'); p.circle(hx, 10, 1, null); }
    }, RAMPS.pink);
    return s;
  },
  farbe: () => icon((p) => {
    p.ellipse(6.5, 8.5, 4.5, 3.8, 'pink2');
    p.poly([[6, 1], [7, 1], [11, 7], [2, 7]], 'pink2');
    p.shadeShape('pink2', RAMPS.pink, { depth: 1, highlight: 1 });
    p.rect(4, 7, 1, 3, '#ffffff').set(5, 6, 'pink4');
  }, RAMPS.pink),
  schleife: () => icon((p) => {
    p.poly([[1, 2], [6, 5], [6, 8], [1, 11]], 'red2');
    p.poly([[12, 2], [7, 5], [7, 8], [12, 11]], 'red2');
    p.shadeShape('red2', RAMPS.red, { depth: 1, highlight: 1 });
    p.rect(5, 5, 4, 4, 'red1').set(6, 5, 'red3');
  }, RAMPS.red),
  pinsel: () => {
    const s = new Sprite(14, 14);
    s.part((p) => { p.thickLine(2, 12, 7, 7, 0.8, R.holzDunkel[2]); p.set(2, 11, R.holzDunkel[3]); }, R.holzDunkel);
    s.part((p) => { p.rect(7, 5, 3, 3, R.stahl[3]).set(9, 7, R.stahl[2]); }, R.stahl);
    s.part((p) => { p.poly([[9, 2], [12, 1], [11, 4], [9, 5]], 'pink2'); p.set(10, 2, 'pink4'); }, RAMPS.pink);
    return s;
  },
};

// ------------------------------------------------------------------ Partikel (≤ 8×8)
const STOFF = [RAMPS.red, RAMPS.pink, RAMPS.lilac, G, RAMPS.teal, RAMPS.green];
function stoff(c) {
  const s = new Sprite(4, 4);
  s.rect(0, 0, 4, 4, c[2]).set(0, 0, c[4]).rect(1, 3, 3, 1, c[1]).rect(3, 1, 1, 2, c[1]);
  return s;
}
const WIRBEL = {   // Kostümfarben K[id].farbe
  '': G, fee: RAMPS.pink, ritter: R.stahl, raumanzug: R.anzug, pirat: RAMPS.red, katze: R.katze,
  hase: R.hase, dino: R.dino, held: R.held, baer: R.baer, flosse: R.flosse,
};
function wirbel(c) {
  const s = new Sprite(6, 6);   // Mitte (x, y) bei (2,2)… zentriert auf 3×3 logisch
  s.rect(0, 2, 6, 2, c[2]).rect(2, 0, 2, 6, c[2]).rect(2, 2, 2, 2, c[4]).set(0, 2, c[3]).set(2, 0, c[3]);
  return s;
}
function haar() { const s = new Sprite(2, 4); s.rect(0, 0, 2, 4, KEY_HAIR[2]).set(0, 0, KEY_HAIR[3]).set(1, 3, KEY_HAIR[1]); return s; }
const PUDER = [RAMPS.red, RAMPS.blue, RAMPS.yellow, RAMPS.pink, RAMPS.green];
function puder(c) { const s = new Sprite(2, 2); s.rect(0, 0, 2, 2, c[2]).set(0, 0, c[3]); return s; }

// ------------------------------------------------------------------ Kacheln der Bildtafel
function foehn() {
  const s = new Sprite(46, 32);   // kachelFoehn: (cx-8, cy-5) … (cx+11, cy+10) → 2×
  s.part((p) => { p.rect(10, 12, 7, 18, ROSA[1]).rect(10, 12, 2, 18, ROSA[2]); p.rect(10, 26, 7, 2, ROSA[0]); }, ROSA);
  s.part((p) => {
    p.rrect(1, 1, 24, 14, ROSA[2], 4);
    p.shadeShape(ROSA[2], ROSA, { depth: 2, highlight: 1 });
    p.rect(5, 3, 10, 1, ROSA[4]);
    p.circle(8, 8, 2, ROSA[1]);
  }, ROSA);
  s.part((p) => { p.rect(25, 4, 7, 7, CH[2]).rect(25, 4, 7, 1, CH[3]).rect(25, 10, 7, 1, CH[1]); }, CH);
  for (const [ax, ay] of [[38, 2], [41, 8], [38, 14]]) s.rect(ax, ay, 2, 2, 'cream3');
  return s;
}
function kamm() {
  const s = new Sprite(40, 16);   // kachelKamm: Rücken 20×3, Zinken 1×4 je 2 px → 2×
  s.part((p) => {
    p.rrect(1, 1, 38, 6, 'lilac2', 2);
    for (let i = 0; i < 9; i++) p.rect(3 + i * 4, 7, 2, 8, 'lilac2');
    p.shadeShape('lilac2', RAMPS.lilac, { depth: 1, highlight: 1 });
    p.rect(4, 2, 30, 1, 'lilac4');
  }, RAMPS.lilac);
  return s;
}
function schleifeGross(c) {
  const s = new Sprite(32, 18);   // kachelSchleife: zwei Schlaufen 6×8 und Knoten 3×4 → 2×
  s.part((p) => {
    p.poly([[1, 1], [13, 6], [13, 11], [1, 16]], c[2]);
    p.poly([[30, 1], [18, 6], [18, 11], [30, 16]], c[2]);
    p.shadeShape(c[2], c, { depth: 2, highlight: 1 });
    p.rect(3, 4, 1, 9, c[3]).rect(26, 5, 2, 7, c[1]);
  }, c);
  s.part((p) => { p.rrect(12, 4, 7, 9, c[1], 1).rect(13, 5, 2, 2, c[2]); }, c);
  return s;
}

// ------------------------------------------------------------------ Blatt
const sheet = new SheetBuilder('verkleiden');
const KISTE = P + 'kostuemkiste', STUHL = P + 'frisierstuhl', SPIEGEL = P + 'salonspiegel';
const TISCH = P + 'schminktisch', STAENDER = P + 'kostuemstaender';

add(sheet, KISTE + '.zu', kisteZu(), { pivot: { x: 2, y: 34 } });
for (const z of ZEIGT) add(sheet, `${KISTE}.offen.${z}`, kisteOffen(z), { pivot: { x: 2, y: 34 } });
add(sheet, STUHL, stuhl(false), { logical: [14, 20] });
add(sheet, STUHL + '.dreh', stuhl(true), { logical: [14, 20] });
add(sheet, SPIEGEL + '.aus', spiegel(false), { pivot: { x: 2, y: 38 } });
add(sheet, SPIEGEL + '.an', spiegel(true), { pivot: { x: 2, y: 38 } });
add(sheet, SPIEGEL + '.licht', spiegel(true, true), { pivot: { x: 2, y: 38 } });
for (let v = 0; v < 3; v++) {
  add(sheet, `${TISCH}.topf${v}`, tisch(v, false), { pivot: { x: 0, y: 44 } });
  add(sheet, `${TISCH}.topf${v}.hops`, tisch(v, true), { pivot: { x: 0, y: 44 } });
}
add(sheet, STAENDER, staender(null), { pivot: { x: 2, y: 56 } });
for (let k = 0; k < 4; k++) add(sheet, `${STAENDER}.schwingt.${k}`, staender(k), { tag: STAENDER + '.schwingt', duration: 110, pivot: { x: 2, y: 56 } });

add(sheet, 'item.' + P + 'zauberstab', zauberstab(), { pivot: { x: 6, y: 16 } });
add(sheet, 'item.' + P + 'schild', schild(), { pivot: { x: 8, y: 10 } });
for (let w = 0; w < 2; w++) add(sheet, `item.${P}fahne.${w}`, fahne(w), { tag: `item.${P}fahne`, duration: 333, pivot: { x: 2, y: 26 } });

for (const [n, fn] of Object.entries(ICONS)) add(sheet, `icon.${P}${n}`, fn());

STOFF.forEach((c, i) => add(sheet, `p.${P}stoff.${i}`, stoff(c), { pivot: { x: 0, y: 0 } }));
for (const [k, c] of Object.entries(WIRBEL)) add(sheet, `p.${P}wirbel${k ? '.' + k : ''}`, wirbel(c), { pivot: { x: 2, y: 2 } });
add(sheet, `p.${P}haar`, haar(), { pivot: { x: 0, y: 0 } });
PUDER.forEach((c, i) => add(sheet, `p.${P}puder.${i}`, puder(c), { pivot: { x: 0, y: 0 } }));

add(sheet, `ui.${P}foehn`, foehn());
add(sheet, `ui.${P}kamm`, kamm());
for (const [n, c] of SCHLEIFEN) add(sheet, `ui.${P}schleife-${n}`, schleifeGross(c));

sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) console.log(sheet.preview(undefined, { scale: 4, cols: 6 }));
