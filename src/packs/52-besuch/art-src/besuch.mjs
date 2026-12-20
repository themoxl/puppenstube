// HD-Grafik für das Pack „besuch“ (src/packs/52-besuch.js), plan/04 H2 Teil 1. Nur Bilder, kein Einbau.
// Start: node src/packs/52-besuch/art-src/besuch.mjs [--vorschau]  -> art/besuch.png + art/besuch.json
// Mit --vorschau zusätzlich Prüfbögen (Tag + Nacht, 4×) nach %TEMP%/puppenstube-pixel/besuch-*.png.
//
// Bestand (Frame-Name -> Herkunft im Pack-Code). Größen in HD-px (= 2× logisch). Ohne Angabe gilt der
// Anker unten links (Konvention 2); „Pivot“ steht als Slice im JSON.
//
// Typen
//   besuch:klingel                   drawKlingel, s.wiggle = 0 (Holzplatte, Messingknopf, leeres Schild)   20×20
//   besuch:klingel.klingelt          drawKlingel, 0 < s.wiggle ≤ 0,4: Schallbögen links/rechts             28×20, Pivot (4,20)
//   besuch:klingel.gedrueckt         drawKlingel, s.wiggle > 0,4: Knopf 1 px tiefer + Schallbögen          28×20, Pivot (4,20)
//   besuch:paket.v<0-3>              drawPaket zu, s.farbe & 3 = Schnurfarbe rot/blau/rosa/türkis, Schleife ragt 1 px hoch
//                                                                                                       24×22, Pivot (0,22)
//   besuch:paket.v<0-3>.offen        drawPaket, s.auf > 0 || s.weg: Laschen offen (3 px Überstand je Seite), gerissene Schnur
//                                                                                                       36×20, Pivot (6,20)
//   besuch:schlafsack.v<0-3>         drawSchlafsack, s.farbe & 3 = rosa/mint/flieder/gelb (SACK)            44×12
//   besuch:koffer                    drawKoffer, s.open = 0 (zu, Griff oben)                               28×22
//   besuch:koffer.offen              drawKoffer, s.open > 0 (Deckel 4 px hoch, Kleider schauen heraus)    28×30, Pivot (0,30)
//   besuch:teddy                     drawTeddy                                                             20×20
//   besuch:ball                      drawBall, liegt (s.wiggle = 0)                                        20×20
//   besuch:ball.hupf.<0-3>           drawBall, hop = n + 1 logische px (|sin(t·9)|·4·wiggle, gerundet), mit Bodenschatten;
//                                    Tag besuch:ball.hupf; der Code wählt n = hop − 1                      20×24, Pivot (0,24)
//   besuch:strauss                   drawStrauss, sw = 0                                                   20×26
//   besuch:strauss.wackeln.<0-1>     drawStrauss, sw = +1 / −1 (Blüten wiegen sich, s.wiggle > 0), Tag besuch:strauss.wackeln
// Hand-Dinge (Slice-Pivot = Handpunkt (x, y) der alten draw(x, y))
//   item.besuch:paket                items[paket].draw   16×16, Pivot (7,13)
//   item.besuch:koffer               items[koffer].draw  16×14, Pivot (7,9)
//   item.besuch:blumen               items[blumen].draw  10×16, Pivot (4,13): Stängel mittig in der HD-Hand
//   item.besuch:blumen.tief          items[blumen].sprite, Kinder und Sitzende: flacher Bogen über der Faust
//                                                        14×14, Pivot (5,6)
//   item.besuch:teddy                items[teddy].draw   12×14, Pivot (5,13)
//   item.besuch:ball                 items[ball].draw    10×10, Pivot (5,9)
// Partikel (Pivot = Punkt (x, y) der alten Funktion)
//   p.besuch:papier.<0-1>            particles[papier], p.seed > 0,5 -> 1        4×4, Pivot (0,0)
//   p.besuch:kleid.<0-5>             particles[kleid], KLEID[seed·6]             6×4, Pivot (2,2)
//   p.besuch:konfetti.<0-4>          particles[konfetti], KONFETTI[seed·5]       4×2, Pivot (0,0)
// Symbole (14×14)
//   icon.besuch:winken, icon.besuch:schlafsack (Mond statt „z“: keine Buchstaben), icon.besuch:tuer,
//   icon.besuch:klingel, icon.besuch:paket                                           icons{rows,pal}
// Render-Haken drawBote (Paketbote mit Bollerwagen, z ACTORS). Alle Frames schauen nach rechts (= Phase „geht“, dir +1);
// für dir −1 („kommt“, „winkt“) spiegeln. Pivot = Fußpunkt (b.x, Boden).
//   besuch:bote.lauf.<0-3>           ph = floor(t·8) % 4 (Beine, Wippen), Tag besuch:bote.lauf, 125 ms; .0 = Stehen
//   besuch:bote.winkt.<0-1>          Phase „winkt“, up = floor(t·4) % 2, Tag besuch:bote.winkt, 250 ms     36×58, Pivot (18,58)
//   besuch:bote.wagen.voll.<0-1>     Phase „kommt“: zwei Pakete im Wagen, Räder sp = floor(t·6) % 2
//   besuch:bote.wagen.halb.<0-1>     Phasen „winkt“/„geht“: ein Paket übrig                                  54×32, Pivot (54,32)
//                                    (Wagen samt Deichsel liegt links hinter dem Boten; gespiegelt rechts davon)
// Posen besuch:winken / besuch:auspacken haben nur arms/bob/face, kein draw/overlay -> keine Frames.
// Keine Orte, looks, faces, charLayers oder species in diesem Pack.
import { Sprite, RAMPS, PAL, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const R = RAMPS;

// ------------------------------------------------------------------ Farben (nur PAL/RAMPS)
// Rampen wie überall: [Umriss, Schatten, Grund, Licht, Glanz]
const KARTON = [R.wood[0], R.wood[2], R.wood[3], R.wood[4], R.birch[4]];      // '#d9a86c' -> wood3
const BAND = [R.red, R.blue, R.pink, R.teal];                                  // Schnur je s.farbe
const SACK = [                                                                  // '#f49ac1' '#8fd9b6' '#c3a6ec' '#f7d354'
  R.pink,
  [R.teal[0], R.teal[2], R.teal[3], R.teal[4], PAL.white],
  [R.lilac[0], R.lilac[2], R.lilac[3], R.lilac[4], R.lavender[4]],
  R.yellow,
];
const KISSEN = [R.cream[0], R.cream[1], R.cream[3], R.cream[4], R.cream[4]];  // weißes Kissen
const TEDDY = [R.walnut[0], R.walnut[2], R.walnut[3], R.walnut[4], R.birch[4]]; // '#b9804f'
const HELL = R.birch;                                                           // Bauch, Schnauze
const HAUT = R.skinTan;                                                         // '#e2a982' (Bote)
const HAAR = R.hairBlack;
const JACKE = R.teal;                                                           // '#4fc0b5'
const MUETZE = [R.teal[0], R.teal[0], R.teal[1], R.teal[2], R.teal[3]];        // '#2f8f86'
const HOSE = [R.charcoal[1], R.charcoal[2], R.blue[0], R.blue[1], R.blue[2]];  // '#3b4a6b'
const SCHUH = R.charcoal;
const KLEID = [R.red, R.blue, R.yellow, R.green, R.pink, R.lilac];
const KONFETTI = [R.pink, R.blue, R.yellow, R.green, R.orange];

// ------------------------------------------------------------------ Klingel
// drawKlingel: Holzplatte x+1..x+8, Messingring um (x+5, y+4), Schild y+7, Schallbögen bei x−2 und x+11.
function klingel({ gedrueckt = false, ringt = false } = {}) {
  const ox = ringt ? 4 : 0;
  const s = new Sprite(20 + 2 * ox, 20);
  const dn = gedrueckt ? 2 : 0;
  s.part((p) => {                                                    // Holzplatte, oben/unten abgerundet
    p.rrect(ox + 3, 1, 14, 18, R.wood[2], 2);
    p.shadeShape(R.wood[2], R.wood, { depth: 1, highlight: 1 });
    p.rect(ox + 5, 3, 3, 1, R.wood[4]);                             // Glanzkante oben links
    p.set(ox + 5, 17, R.wood[1]).set(ox + 14, 17, R.wood[1]);       // Schrauben unten
    p.set(ox + 14, 2, R.wood[1]).set(ox + 5, 2, R.wood[1]);         // Schrauben oben
  }, R.wood);
  s.part((p) => {                                                    // leeres Namensschild
    p.rect(ox + 6, 14, 8, 2, R.cream[3]);
    p.rect(ox + 6, 15, 8, 1, R.cream[2]).set(ox + 6, 14, R.cream[4]);
  }, R.cream);
  const cx = ox + 9.5, cy = 7.5 + dn;
  s.part((p) => {                                                    // Messingring mit Knopf
    p.circle(cx, cy, 3.3, R.gold[2]);
    p.shadeEllipse(cx, cy, 3.3, 3.3, R.gold, { bands: 0.9 });
    p.circle(cx, cy, 2, R.gold[1]);                                  // Vertiefung
    if (gedrueckt) {
      p.circle(cx, cy + 0.3, 1.3, R.gold[1]);
      p.set(cx - 0.5, cy - 0.5, R.gold[2]);
    } else {
      p.circle(cx - 0.3, cy - 0.3, 1.4, R.gold[2]);
      p.set(cx - 1, cy - 1, R.gold[4]).set(cx, cy - 1, R.gold[3]);  // Glanz oben links
    }
  }, R.gold);
  if (ringt) {                                                       // Schallbögen ( ( Klingel ) )
    const arcs = [
      [[5, 5], [4, 6], [4, 7], [4, 8], [4, 9], [5, 10]],
      [[2, 3], [1, 4], [0, 5], [0, 6], [0, 7], [0, 8], [0, 9], [0, 10], [1, 11], [2, 12]],
    ];
    arcs.forEach((arc, i) => {
      const c = i === 0 ? R.gold[1] : R.gold[2];
      for (const [x, y] of arc) s.set(x, y, c).set(s.w - 1 - x, y, c);
    });
  }
  return s;
}

// ------------------------------------------------------------------ Paket
// drawPaket zu: box(x, y+1, 12, 9), Schnur quer y+5 und längs x+5..x+6, Schleife bei y−1 (ragt 1 px hoch).
function paket(k) {
  const s = new Sprite(24, 22), B = BAND[k];
  s.part((p) => {                                                    // Karton mit Deckel
    p.rect(2, 10, 20, 11, KARTON[2]);
    p.rect(1, 5, 22, 5, KARTON[2]);
    p.shadeShape(KARTON[2], KARTON, { depth: 1, highlight: 1 });
    p.rect(2, 10, 20, 1, KARTON[1]);                                // Schatten unter dem Deckel
    p.rect(1, 9, 22, 1, KARTON[1]);
    p.rect(2, 6, 3, 1, KARTON[4]);                                  // Glanz
  }, KARTON);
  // Schnur längs und quer (dünn, ohne Umriss)
  s.rect(10, 5, 4, 16, B[2]).rect(10, 5, 1, 16, B[3]).rect(13, 5, 1, 16, B[1]);
  s.rect(2, 13, 20, 1, B[3]).rect(2, 14, 20, 1, B[2]).rect(2, 15, 20, 1, KARTON[1]).set(1, 13, B[1]).set(1, 14, B[1]);
  s.set(22, 13, B[1]).set(22, 14, B[1]);
  s.rect(10, 13, 4, 2, B[2]).set(10, 13, B[3]).rect(13, 13, 1, 2, B[1]);
  s.part((p) => {                                                    // Schleife
    p.ellipse(7, 3, 2.6, 1.8, B[2]);
    p.ellipse(16, 3, 2.6, 1.8, B[2]);
    p.shadeShape(B[2], B, { depth: 1, highlight: 1 });
    p.set(7, 3, B[1]).set(16, 3, B[1]);                             // Schlaufen-Loch
    p.rect(10, 2, 4, 4, B[2]).set(10, 2, B[3]).set(11, 2, B[4]).rect(13, 3, 1, 3, B[1]);   // Knoten
    p.set(9, 6, B[2]).set(8, 7, B[1]).set(14, 6, B[2]).set(15, 7, B[1]);                   // Enden
  }, B);
  return s;
}

// drawPaket offen: box(x, y+3, 12, 7), Laschen x−3..x und x+11..x+14, gerissene Schnur vorn.
function paketOffen(k) {
  const s = new Sprite(36, 20), B = BAND[k], o = 6, W = 36;
  s.part((p) => {                                                    // hintere Lasche steht hoch
    p.rect(o + 4, 2, 16, 5, KARTON[2]);
    p.rect(o + 4, 2, 16, 1, KARTON[3]).rect(o + 4, 2, 1, 5, KARTON[3]).rect(o + 19, 3, 1, 4, KARTON[1]);
  }, KARTON);
  for (const m of [false, true]) {                                  // Seitenlaschen, flach nach außen geklappt
    const lasche = new Sprite(W, 20);
    lasche.part((p) => {
      p.poly([[1, 3], [o + 3, 6], [o + 3, 10], [1, 7]], KARTON[3]);
      for (let x = 1; x < o + 3; x++) {                             // Lichtkante oben, Unterseite dunkler
        const yTop = Math.round(3 + (x - 1) * (3 / (o + 2)));
        p.set(x, yTop, KARTON[4]).set(x, yTop + 3, KARTON[2]);
      }
    }, KARTON);
    s.blit(m ? lasche.flipX() : lasche);
  }
  s.part((p) => {                                                    // Kasten
    p.rect(o + 1, 6, 22, 13, KARTON[2]);
    p.shadeShape(KARTON[2], KARTON, { depth: 1, highlight: 1 });
    p.rect(o + 1, 6, 22, 1, KARTON[3]);                             // hintere Kante
    p.rect(o + 1, 7, 22, 2, R.walnut[2]);                           // innen, tief
    p.rect(o + 1, 9, 22, 2, R.wood[1]);
    p.rect(o + 1, 11, 22, 1, KARTON[4]);                            // vordere Kante im Licht
    p.rect(o + 1, 12, 22, 1, KARTON[3]);
    p.rect(o + 22, 11, 1, 7, KARTON[1]);
  }, KARTON);
  // gerissene Schnur: hängt über die Vorderkante, unten zwei lose Enden
  s.rect(o + 10, 10, 4, 6, B[2]).rect(o + 10, 10, 1, 6, B[3]).rect(o + 13, 10, 1, 6, B[1]);
  s.rect(o + 10, 12, 4, 1, B[1]);                                   // Knick an der Kante
  s.set(o + 9, 16, B[2]).set(o + 8, 17, B[2]).set(o + 7, 17, B[1]);
  s.set(o + 14, 16, B[2]).set(o + 15, 17, B[2]).set(o + 16, 17, B[1]);
  s.rect(o + 11, 16, 2, 1, B[1]);
  return s;
}

// ------------------------------------------------------------------ Schlafsack
// drawSchlafsack: gesteppter Sack box(x, y+1, 22, 5), Kissen box(x+1, y, 8, 4), Nähte ab x+11 alle 4 px.
function schlafsack(k) {
  const s = new Sprite(44, 12), F = SACK[k];
  s.part((p) => {
    p.rrect(1, 3, 42, 8, F[2], 2);
    p.shadeShape(F[2], F, { depth: 1, highlight: 1 });
    for (const c of [21, 28, 35]) p.rect(c, 4, 1, 6, F[1]).rect(c + 1, 4, 1, 6, F[3]);   // Steppnähte
    p.rect(19, 4, 21, 1, F[4]);                                    // Glanz auf der Wölbung
    p.rect(18, 4, 1, 6, F[1]);                                     // Kante der Öffnung
    p.rect(39, 6, 1, 2, R.steel[3]).set(40, 7, R.steel[1]);        // Reißverschluss-Zipper
  }, F);
  s.part((p) => {                                                  // Kissen
    p.rrect(3, 1, 14, 6, KISSEN[2], 2);
    p.shadeShape(KISSEN[2], KISSEN, { depth: 1, highlight: 1 });
    p.rect(8, 3, 4, 1, KISSEN[1]);                                 // Delle
  }, KISSEN);
  return s;
}

// ------------------------------------------------------------------ Koffer
// drawKoffer: box(x, y+2, 14, 8) rot, Riemen x+3/x+10, Stern-Aufkleber, Füßchen; offen: Deckel y−4, Kleider.
function koffer(offen) {
  const oy = offen ? 8 : 0, s = new Sprite(28, 22 + oy);
  if (offen) {
    s.part((p) => {                                                // Deckel (Innenseite)
      p.rrect(1, 1, 26, 8, R.red[1], 2);
      p.rect(3, 3, 22, 4, R.red[0]);
      p.rect(4, 4, 20, 2, R.red[1]).rect(4, 4, 20, 1, R.red[2]);  // Innentasche
      p.rect(3, 1, 20, 1, R.red[2]);
    }, R.red);
    const kl = (x, y, w, h, ramp) => s.part((p) => {
      p.rrect(x, y, w, h, ramp[2], 1);
      p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });
    }, ramp);
    kl(3, 8, 7, 8, R.blue);                                         // Hemd
    s.rect(5, 8, 3, 1, R.blue[1]);                                  // Kragen
    kl(11, 6, 7, 10, R.yellow);                                     // Pulli
    s.rect(12, 9, 5, 1, R.yellow[1]);
    kl(19, 8, 5, 8, R.pink);                                        // Söckchen
  }
  s.rect(2, 19 + oy, 4, 3, SCHUH[0]).rect(3, 19 + oy, 2, 2, SCHUH[2]);   // Füßchen
  s.rect(22, 19 + oy, 4, 3, SCHUH[0]).rect(23, 19 + oy, 2, 2, SCHUH[2]);
  if (!offen) {
    s.part((p) => {                                                // Griff
      p.rect(11, 1, 6, 1, R.walnut[2]);
      p.rect(10, 2, 1, 3, R.walnut[2]).rect(17, 2, 1, 3, R.walnut[2]);
    }, R.walnut);
  }
  s.part((p) => {                                                  // Koffer
    p.rrect(1, 5 + oy, 26, 14, R.red[2], 2);
    p.shadeShape(R.red[2], R.red, { depth: 1, highlight: 1 });
    p.rect(3, 6 + oy, 4, 1, R.red[4]);                             // Glanz
    p.rect(2, 11 + oy, 24, 1, R.red[1]);                           // Naht in der Mitte
    for (const x of [6, 20]) {                                     // Riemen mit Schnalle
      p.rect(x, 5 + oy, 2, 14, R.walnut[2]).rect(x, 5 + oy, 1, 14, R.walnut[3]);
      p.rect(x - 1, 8 + oy, 4, 3, R.gold[1]).rect(x, 9 + oy, 2, 1, R.gold[3]);
    }
  }, R.red);
  s.part((p) => {                                                  // Stern-Aufkleber
    p.ascii(['..yy..', '..yy..', 'yyyyyy', '.yyyy.', '.yyyy.', 'yy..yy'], { y: R.yellow[2] }, 10, 9 + oy);
    p.set(12, 9 + oy, R.yellow[4]).set(11, 11 + oy, R.yellow[3]).set(10, 11 + oy, R.yellow[3]);
  }, R.yellow);
  s.part((p) => {                                                  // runder Aufkleber
    p.circle(16.5, 14.5 + oy, 1.4, R.teal[2]);
    p.set(16, 14 + oy, R.teal[4]);
  }, R.teal);
  return s;
}

// ------------------------------------------------------------------ Teddy
// drawTeddy: Ohren x+1/x+6, Kopf box(x+2, y+1, 6, 5), Körper box(x+1, y+5, 8, 5), Arme dunkel, rote Schleife.
function teddy() {
  const s = new Sprite(20, 20), T = TEDDY;
  s.part((p) => {                                                  // Ohren
    p.circle(4.5, 3, 2.2, T[2]).circle(14.5, 3, 2.2, T[2]);
    p.shadeShape(T[2], T, { depth: 1, highlight: 1 });
    p.set(4, 3, HELL[2]).set(5, 3, HELL[2]).set(14, 3, HELL[2]).set(15, 3, HELL[2]);
  }, T);
  s.part((p) => {                                                  // Körper
    p.ellipse(9.5, 14.5, 6, 3.8, T[2]);
    p.shadeShape(T[2], T, { depth: 1, highlight: 1 });
    p.ellipse(9.5, 15, 2.8, 2.4, HELL[3]);                         // Bauch
    p.set(8, 13, HELL[4]);
  }, T);
  for (const x of [2.5, 16.5]) {                                   // Arme
    s.part((p) => {
      p.ellipse(x, 14.5, 1.6, 2.6, T[1]);
      p.set(Math.floor(x) - (x < 9 ? 0 : -1), 13, T[2]);
    }, T);
  }
  for (const x of [6, 13]) {                                       // Füße mit Tatzen
    s.part((p) => {
      p.ellipse(x, 17, 2, 1.5, T[2]);
      p.ellipse(x, 17, 1, 0.8, HELL[3]);
    }, T);
  }
  s.part((p) => {                                                  // Kopf
    p.ellipse(9.5, 7, 5.2, 4.2, T[2]);
    p.shadeShape(T[2], T, { depth: 1, highlight: 1 });
    p.rect(6, 3, 2, 1, T[4]);                                      // Glanz
    p.ellipse(9.5, 8.6, 2.4, 1.7, HELL[3]);                        // Schnauze
    p.rect(9, 7, 2, 2, R.walnut[0]).set(9, 7, R.walnut[1]);        // Nase
    p.set(8, 10, R.walnut[1]).set(11, 10, R.walnut[1]).rect(9, 10, 2, 1, HELL[2]);   // Lächeln
    p.eye(6, 5, { w: 2, h: 2 }).eye(12, 5, { w: 2, h: 2 });
  }, T);
  s.part((p) => {                                                  // Schleife am Hals
    p.ascii(['rr..rr', 'rrrrrr', 'rr..rr'], { r: R.red[2] }, 7, 11);
    p.set(7, 11, R.red[3]).rect(9, 12, 2, 1, R.red[1]).set(12, 13, R.red[1]);
  }, R.red);
  return s;
}

// ------------------------------------------------------------------ Ball
// drawBall: roter Ball (8×8 mit Umriss), weißer Streifen by+5, gelber by+3; hüpfend mit Schatten y+9.
function ball(hop = 0) {
  const H = hop ? 24 : 20, s = new Sprite(20, H);
  const top = hop ? 8 - 2 * hop : 4, cx = 9.5, cy = top + 7.5;
  if (hop) {                                                       // Bodenschatten (wird kleiner, je höher)
    const rx = [0, 4, 3.5, 3, 2.5][hop];
    s.ellipse(cx, 22.5, rx, 0.6, R.stone[1]);
  }
  s.part((p) => {
    p.shadeEllipse(cx, cy, 6.5, 6.5, R.red, { bands: 1.1 });
    for (let x = 3; x <= 16; x++) {                                // weißer Streifen, leicht gebogen
      const d = (x - cx) / 6.5, off = Math.round(1.2 * d * d);
      const c = p.get(x, top + 8 - off);
      if (c === null) continue;
      const tone = x < 8 ? R.cream[4] : x < 13 ? R.cream[3] : R.cream[1];
      p.set(x, top + 8 - off, tone).set(x, top + 9 - off, x < 13 ? R.cream[2] : R.cream[1]);
    }
    for (let x = 6; x <= 13; x++) {                                // gelber Streifen oben
      const d = (x - cx) / 4.5, off = Math.round(0.8 * d * d);
      p.set(x, top + 4 - off, x < 11 ? R.yellow[3] : R.yellow[2]);
    }
    p.set(5, top + 3, PAL.glint).set(6, top + 2, PAL.glint);       // Glanz
  }, R.red);
  return s;
}

// ------------------------------------------------------------------ Blumenstrauß
// drawStrauss: Stängel x+4/x+6, rote, lila, rosa Blüte (sw wiegt), Vase box(x+2, y+7, 6, 6) türkis.
function strauss(sw = 0) {
  const s = new Sprite(20, 26);
  const rot = [4.5 + 2 * sw, 7.5], lila = [10.5 - 2 * sw, 2.5], rosa = [Math.min(16, 15.5 + 2 * sw), 5.5];
  const stiel = (x0, [x1, y1]) => {                                // Stängel: 2 px, ohne Umriss
    s.line(x0, 15, x1, y1 + 1, R.leaf[2]);
    s.line(x0 + 1, 15, x1 + 1, y1 + 1, R.leaf[1]);
  };
  stiel(8, rot); stiel(9, lila); stiel(11, rosa);
  const blatt = (x, y, m) => s.ascii(m ? ['gg.', '.Gg', '..G'] : ['.gg', 'gG.', 'G..'], { g: R.leaf[3], G: R.leaf[1] }, x, y);
  blatt(3, 11, false); blatt(14, 9, true); blatt(6, 9, false);
  const bluete = ([x, y], ramp, mitte, rx = 2.6, ry = 1.9) => s.part((p) => {
    p.ellipse(x, y, rx, ry, ramp[2]);
    p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });
    p.rect(Math.round(x - 0.5), Math.round(y - 0.5), 2, 2, mitte[2]).set(Math.round(x - 0.5), Math.round(y - 0.5), mitte[3]);
  }, ramp);
  bluete(rot, R.red, R.yellow);
  bluete(lila, R.lilac, R.cream);
  bluete(rosa, R.pink, R.yellow, 1.8, 1.7);
  s.part((p) => {                                                  // Vase
    p.rect(6, 14, 8, 2, R.teal[2]);                                // Rand
    p.rect(7, 16, 6, 1, R.teal[2]);                                // Hals
    p.ellipse(9.5, 20.5, 4.5, 3.8, R.teal[2]);                     // Bauch
    p.shadeShape(R.teal[2], R.teal, { depth: 1, highlight: 1 });
    p.rect(6, 14, 8, 1, R.teal[3]);
    p.rect(7, 21, 6, 1, R.teal[3]).set(12, 21, R.teal[1]);         // Zierband
    p.rect(6, 19, 1, 2, R.teal[4]).set(7, 18, PAL.glint);          // Glanz
  }, R.teal);
  return s;
}

// ------------------------------------------------------------------ Hand-Dinge (1 px Rand für den Umriss)
// items[paket]: box(x−3, y−5, 7, 6) mit roter Schnur und Schleife y−6
function itemPaket() {
  const s = new Sprite(16, 16);
  s.part((p) => {
    p.rect(2, 4, 12, 10, KARTON[2]);
    p.shadeShape(KARTON[2], KARTON, { depth: 1, highlight: 1 });
    p.rect(2, 7, 12, 2, R.red[2]).rect(2, 7, 12, 1, R.red[3]);
    p.rect(7, 4, 2, 10, R.red[2]).set(7, 4, R.red[3]).rect(8, 9, 1, 5, R.red[1]);
  }, KARTON);
  s.part((p) => {
    p.rect(4, 1, 3, 3, R.red[2]).rect(9, 1, 3, 3, R.red[2]).rect(7, 2, 2, 2, R.red[1]);
    p.set(5, 2, R.red[1]).set(10, 2, R.red[1]).set(4, 1, R.red[3]).set(9, 1, R.red[3]);
  }, R.red);
  return s;
}

// items[koffer]: Griff y−4, box(x−3, y−3, 7, 5) rot, gelber Punkt
function itemKoffer() {
  const s = new Sprite(16, 14);
  s.part((p) => { p.rect(6, 1, 4, 1, R.walnut[2]).rect(5, 2, 1, 2, R.walnut[2]).rect(10, 2, 1, 2, R.walnut[2]); }, R.walnut);
  s.part((p) => {
    p.rect(2, 4, 12, 8, R.red[2]);
    p.shadeShape(R.red[2], R.red, { depth: 1, highlight: 1 });
    p.rect(4, 4, 1, 8, R.walnut[2]).rect(11, 4, 1, 8, R.walnut[2]);
    p.rect(7, 7, 2, 2, R.yellow[2]).set(7, 7, R.yellow[3]);
  }, R.red);
  return s;
}

// items[blumen]: Stängel x, Blüten rot/gelb/rosa/lila um y−5
function itemBlumen() {
  const s = new Sprite(10, 16);
  s.rect(5, 6, 1, 9, R.leaf[2]).rect(6, 6, 1, 9, R.leaf[1]);
  s.ascii(['gg', '.g'], { g: R.leaf[3] }, 2, 8);
  const b = (x, y, ramp, mitte) => s.part((p) => {
    p.rect(x, y, 3, 3, ramp[2]).set(x, y, ramp[3]).set(x + 2, y + 2, ramp[1]);
    p.set(x + 1, y + 1, mitte);
  }, ramp);
  b(1, 4, R.red, R.yellow[2]);
  b(5, 1, R.pink, R.yellow[3]);
  b(1, 1, R.yellow, R.orange[2]);
  b(6, 5, R.lilac, R.cream[3]);
  return s;
}

// items[blumen] tief gehalten (Kinder mit kurzem Rumpf, Sitzende): dieselben vier Blüten als flacher Bogen direkt
// über der Faust, Schleife über der Hand, die Stängel laufen durch die Hand und schauen unten heraus. Pivot (5,6):
// Die HD-Hand (6×4 px) liegt in den Spalten 4..9 und Zeilen 7..10, die Stängel (Spalten 6/7) genau in ihrer Mitte.
// Spiegelsymmetrisch um die Stängel, damit dir < 0 nicht schief aussieht.
function itemBlumenTief() {
  const s = new Sprite(14, 14);
  s.rect(6, 4, 1, 10, R.leaf[2]).rect(7, 4, 1, 10, R.leaf[1]);
  s.set(5, 12, R.leaf[2]).set(5, 13, R.leaf[2]).set(8, 12, R.leaf[1]).set(8, 13, R.leaf[1]);   // Stängelenden gespreizt
  s.ascii(['.g', 'gg', '.h'], { g: R.leaf[3], h: R.leaf[2] }, 2, 5);           // Blätter links und rechts der Schleife
  s.ascii(['g.', 'gg', 'h.'], { g: R.leaf[2], h: R.leaf[1] }, 10, 5);
  const b = (x, y, ramp, mitte) => s.part((p) => {
    p.rect(x, y, 3, 3, ramp[2]).set(x, y, ramp[3]).set(x + 2, y + 2, ramp[1]);
    p.set(x + 1, y + 1, mitte);
  }, ramp);
  b(1, 2, R.red, R.yellow[2]);
  b(10, 2, R.lilac, R.cream[3]);
  b(4, 1, R.yellow, R.orange[2]);
  b(7, 1, R.pink, R.yellow[3]);
  // Schleife über der Faust (Zeile 6), Knoten in der Mitte
  s.rect(5, 6, 4, 1, R.blue[2]).set(6, 6, R.blue[3]).set(7, 6, R.blue[1]);
  s.set(4, 6, R.blue[0]).set(9, 6, R.blue[0]);
  return s;
}

// items[teddy]: Ohren y−6, Kopf/Körper R(x−2, y−5, 5, 5), heller Bauch, Augen
function itemTeddy() {
  const s = new Sprite(12, 14), T = TEDDY;
  s.part((p) => {
    p.circle(2.5, 2.5, 1.3, T[2]).circle(8.5, 2.5, 1.3, T[2]);
    p.ellipse(5.5, 5, 3.6, 2.8, T[2]);
    p.ellipse(5.5, 10, 3.6, 2.6, T[2]);
    p.shadeShape(T[2], T, { depth: 1, highlight: 1 });
    p.ellipse(5.5, 10, 1.8, 1.6, HELL[3]);
    p.rect(5, 6, 2, 1, R.walnut[0]);
    p.eye(3, 4, { w: 1, h: 2, hi: null }).eye(8, 4, { w: 1, h: 2, hi: null });
    p.rect(4, 8, 4, 1, R.red[2]);
  }, T);
  return s;
}

// items[ball]: R(x−2, y−4, 4, 4) rot, weißer Streifen y−2, Glanz
function itemBall() {
  const s = new Sprite(10, 10);
  s.part((p) => {
    p.shadeEllipse(4.5, 4.5, 3.6, 3.6, R.red);
    p.rect(1, 5, 8, 1, R.cream[3]).rect(6, 5, 3, 1, R.cream[1]);
    p.set(3, 2, PAL.glint);
  }, R.red);
  return s;
}

// ------------------------------------------------------------------ Partikel
function papier(n) {
  const s = new Sprite(4, 4);
  s.rect(0, 0, 4, 2, KARTON[2]).set(0, 0, KARTON[3]).set(3, 1, KARTON[1]);
  s.rect(n ? 2 : 0, 2, 2, 2, KARTON[1]).set(n ? 2 : 0, 2, KARTON[2]);
  return s;
}
function kleid(ramp) {                                             // kleines Hemdchen
  const s = new Sprite(6, 4);
  s.ascii(['ab..ab', 'aabbbc', '.abbc.', '.bbcc.'], { a: ramp[3], b: ramp[2], c: ramp[1] });
  return s;
}
function konfetti(ramp) {
  const s = new Sprite(4, 2);
  s.rect(0, 0, 4, 1, ramp[3]).rect(0, 1, 4, 1, ramp[2]).set(3, 1, ramp[1]);
  return s;
}

// ------------------------------------------------------------------ Symbole (14×14)
function iconWinken() {
  const s = new Sprite(14, 14), H = [R.skinTan[0], R.skinTan[2], R.skinTan[3], R.skinTan[4], R.skinPale[3]];
  s.part((p) => {
    p.rect(3, 2, 2, 5, H[2]).rect(6, 1, 2, 6, H[2]).rect(9, 2, 2, 5, H[2]);    // Finger
    p.rrect(3, 6, 8, 5, H[2], 1);                                              // Handfläche
    p.rect(10, 6, 2, 2, H[2]).rect(11, 5, 1, 1, H[2]);                         // Daumen
    p.rect(3, 2, 1, 2, H[3]).rect(6, 1, 1, 2, H[3]).rect(9, 2, 1, 2, H[3]);
    p.rect(9, 9, 2, 2, H[1]).rect(4, 7, 1, 1, H[3]);
    p.set(5, 6, H[1]).set(8, 6, H[1]);                                         // Fingeransätze
  }, H);
  s.set(5, 2, H[0]).set(5, 3, H[0]).set(5, 4, H[0]).set(5, 5, H[0]);          // Fugen zwischen den Fingern
  s.set(8, 2, H[0]).set(8, 3, H[0]).set(8, 4, H[0]).set(8, 5, H[0]);
  s.part((p) => { p.rect(4, 11, 6, 2, R.teal[2]).rect(4, 11, 6, 1, R.teal[3]); }, R.teal);
  return s;
}
function iconSchlafsack() {
  const s = new Sprite(14, 14), F = SACK[0];
  s.part((p) => {                                                  // Mond (statt „z“)
    p.circle(9.5, 3.5, 2.6, R.yellow[2]);
    p.circle(11, 2.5, 2.1, null);
    p.set(8, 2, R.yellow[3]);
  }, R.yellow);
  s.part((p) => {
    p.rrect(1, 8, 12, 4, F[2], 1);
    p.shadeShape(F[2], F, { depth: 1, highlight: 1 });
    p.rect(7, 9, 1, 2, F[1]).rect(10, 9, 1, 2, F[1]);
  }, F);
  s.part((p) => { p.rrect(1, 7, 5, 4, KISSEN[2], 1); p.set(2, 8, KISSEN[3]).set(4, 10, KISSEN[1]); }, KISSEN);
  return s;
}
function iconTuer() {
  const s = new Sprite(14, 14), D = R.red;
  s.part((p) => {
    p.rrect(3, 1, 8, 12, D[1], 1);
    p.rect(3, 1, 8, 1, D[2]).rect(3, 1, 1, 12, D[2]);
    p.rect(4, 3, 2, 3, D[0]).rect(7, 3, 2, 3, D[0]).rect(4, 8, 2, 3, D[0]).rect(7, 8, 2, 3, D[0]);   // Felder
    p.rect(9, 6, 1, 2, R.gold[2]).set(9, 6, R.gold[3]);                                             // Klinke
  }, D);
  return s;
}
function iconKlingel() {
  const s = new Sprite(14, 14), G = R.gold;
  s.part((p) => {
    p.rect(6, 1, 2, 2, G[2]);                                      // Öse
    p.ellipse(6.5, 5.5, 3.2, 2.6, G[2]);                           // Kuppel
    p.rect(3, 5, 8, 4, G[2]);
    p.rect(2, 9, 10, 2, G[2]);                                     // Rand
    p.shadeShape(G[2], G, { depth: 1, highlight: 1 });
    p.rect(4, 5, 1, 3, G[4]);                                      // Glanz
  }, G);
  s.part((p) => { p.rect(6, 11, 2, 2, R.orange[2]).set(6, 11, R.orange[3]); }, R.orange);   // Klöppel
  return s;
}
function iconPaket() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(1, 5, 12, 8, KARTON[2]);
    p.shadeShape(KARTON[2], KARTON, { depth: 1, highlight: 1 });
    p.rect(1, 8, 12, 2, R.red[2]).rect(1, 8, 12, 1, R.red[3]);
    p.rect(6, 5, 2, 8, R.red[2]).set(6, 5, R.red[3]);
  }, KARTON);
  s.part((p) => {
    p.rect(3, 2, 3, 3, R.red[2]).rect(8, 2, 3, 3, R.red[2]).rect(6, 3, 2, 2, R.red[1]);
    p.set(4, 3, R.red[1]).set(9, 3, R.red[1]).set(3, 2, R.red[3]).set(8, 2, R.red[3]);
  }, R.red);
  return s;
}

// ------------------------------------------------------------------ Paketbote (Render-Haken drawBote)
// Figur schaut nach rechts. Fußpunkt (x, y) liegt bei Sprite-Pixel (18, 58). X(dx)/Y(dy) = logische Versätze.
function bote({ lauf = 0, winkt = null }) {
  const s = new Sprite(36, 58), X = (d) => 18 + 2 * d, Y = (d) => 58 + 2 * d;
  const ph = winkt === null ? lauf : 0;
  const bob = ph % 2 ? -2 : 0, la = ph === 1 ? 2 : 0, lb = ph === 3 ? 2 : 0;
  // hinterer Arm hält die Deichsel (bei y−9)
  s.part((p) => {
    p.rect(X(-5) - 1, Y(-12) + bob, 3, 7 - bob, JACKE[1]);
    p.rect(X(-5) - 1, Y(-9) - 1, 3, 2, HAUT[1]);
  }, JACKE);
  // Beine (die Hose wippt nicht mit), Schuhe vorn spitz
  for (const [lx, lift, back] of [[-3, la, true], [1, lb, false]]) {
    const H = back ? [HOSE[0], HOSE[0], HOSE[1], HOSE[2], HOSE[3]] : HOSE;
    s.part((p) => {
      p.rect(X(lx), Y(-6), 4, 10 - lift, H[2]);
      p.rect(X(lx), Y(-6), 1, 10 - lift, H[3]).rect(X(lx) + 3, Y(-6), 1, 10 - lift, H[1]);
    }, HOSE);
    s.part((p) => {
      p.rect(X(lx), Y(-1) - lift - 1, 5, 2, SCHUH[2]).rect(X(lx), Y(-1) - lift - 1, 3, 1, SCHUH[3]);
    }, SCHUH);
  }
  // Jacke mit Reflexstreifen und Umhängetasche
  s.part((p) => {
    p.rrect(X(-4) + 1, Y(-14) + 1 + bob, 14, 16, JACKE[2], 2);
    p.shadeShape(JACKE[2], JACKE, { depth: 1, highlight: 1 });
    p.rect(X(-4) + 2, Y(-13) + bob, 11, 1, JACKE[3]);
    p.rect(X(-4) + 1, Y(-9) + bob, 14, 2, R.yellow[2]).rect(X(-4) + 1, Y(-9) + bob, 14, 1, R.yellow[3]);
    p.rect(X(0) - 1, Y(-14) + 2 + bob, 1, 7, JACKE[1]);            // Reißverschluss
    p.line(X(-3), Y(-14) + 2 + bob, X(2), Y(-10) + bob, R.walnut[1]);   // Taschenriemen
  }, JACKE);
  s.part((p) => {
    p.rrect(X(2) - 1, Y(-10) + bob, 6, 7, R.walnut[2], 1);
    p.rect(X(2) - 1, Y(-10) + bob, 6, 3, R.walnut[3]).set(X(2) + 1, Y(-8) + bob, R.gold[2]);
  }, R.walnut);
  // vorderer Arm: hängt oder winkt
  if (winkt === null) {
    s.part((p) => {
      p.rect(X(4) - 1, Y(-12) + bob, 3, 8, JACKE[2]).rect(X(4) - 1, Y(-12) + bob, 1, 8, JACKE[3]);
      p.rect(X(4) - 1, Y(-8) + bob, 3, 2, HAUT[2]);
    }, JACKE);
  }
  // Kopf
  s.part((p) => {
    p.rrect(X(-5) + 1, Y(-23) + 1 + bob, 18, 16, HAUT[2], 3);
    p.shadeShape(HAUT[2], HAUT, { depth: 1, highlight: 1 });
    p.rect(X(-5) + 1, Y(-22) + bob, 3, 6, HAAR[2]).rect(X(-5) + 2, Y(-22) + 6 + bob, 1, 1, HAAR[2]).set(X(-5) + 3, Y(-22) + bob, HAAR[3]);   // Haar hinten
    p.rect(X(4) - 1, Y(-21) + bob, 2, 4, HAAR[2]);                                            // Koteletten
    p.eye(X(-2), Y(-19) - 1 + bob).eye(X(2), Y(-19) - 1 + bob);
    p.rect(X(-3) - 1, Y(-17) + bob, 2, 1, PAL.cheek).rect(X(3) + 1, Y(-17) + bob, 2, 1, PAL.cheek);
    if (winkt !== null) {
      p.rect(X(-1) + 1, Y(-17) + bob, 2, 2, PAL.mouth).set(X(-1), Y(-17) + bob, R.skinTan[0]).set(X(1) - 1, Y(-17) + bob, R.skinTan[0]);
    } else {
      p.set(X(-1), Y(-17) + bob, R.skinTan[0]).rect(X(-1) + 1, Y(-17) + 1 + bob, 2, 1, R.skinTan[0]).set(X(1) - 1, Y(-17) + bob, R.skinTan[0]);
    }
  }, HAUT);
  // Mütze mit Schirm nach vorn und gelbem Abzeichen
  s.part((p) => {
    p.rrect(X(-5) + 1, Y(-26) + 1 + bob, 18, 7, MUETZE[2], 3);
    p.rect(X(-5) + 1, Y(-23) + bob, 18, 2, MUETZE[2]);
    p.shadeShape(MUETZE[2], MUETZE, { depth: 1, highlight: 1 });
    p.rect(X(-3), Y(-26) + 2 + bob, 4, 1, MUETZE[4]);
    p.rect(X(5) - 2, Y(-22) - 1 + bob, 7, 2, MUETZE[1]).rect(X(5) - 2, Y(-22) - 1 + bob, 7, 1, MUETZE[2]);   // Schirm
    p.rect(X(0), Y(-24) + bob, 2, 2, R.yellow[2]).set(X(0), Y(-24) + bob, R.yellow[4]);
  }, MUETZE);
  if (winkt !== null) {                                            // erhobener Arm neben dem Kopf, winkt
    const up = winkt ? 2 : 0, ax = X(5);
    s.part((p) => {
      p.rect(X(4) - 1, Y(-14) + 2, 5, 4, JACKE[2]);                // Schulter
      p.rect(ax, Y(-19) - up + 2, 3, 13 + up, JACKE[2]).rect(ax, Y(-19) - up + 2, 1, 13 + up, JACKE[3]);
      p.rect(ax + 2, Y(-19) - up + 2, 1, 13 + up, JACKE[1]);
    }, JACKE);
    s.part((p) => {                                                // Hand mit Fingern
      const hx = ax - 1 + (winkt ? 1 : 0), hy = Y(-20) - up;
      p.rect(hx, hy + 2, 5, 3, HAUT[2]);
      p.rect(hx, hy, 1, 2, HAUT[2]).rect(hx + 2, hy, 1, 2, HAUT[2]).rect(hx + 4, hy + 1, 1, 1, HAUT[2]);
      p.set(hx, hy, HAUT[3]).set(hx + 2, hy, HAUT[3]).rect(hx + 1, hy + 4, 4, 1, HAUT[1]);
    }, HAUT);
  }
  return s;
}

// Bollerwagen samt Deichsel, links hinter dem Boten. Pivot (54, 32) = Fußpunkt des Boten (dir +1).
// Spalte = 2·(dx + 27), Zeile = 2·(dy + 16) mit dx, dy relativ zum Fußpunkt.
function wagen(voll, sp) {
  const s = new Sprite(54, 32), X = (d) => 2 * (d + 27), Y = (d) => 2 * (d + 16), wx = -26;
  const kiste = (x, y, w, h, band, quer) => s.part((p) => {
    p.rect(x + 1, y + 1, w - 2, h - 2, KARTON[2]);
    p.shadeShape(KARTON[2], KARTON, { depth: 1, highlight: 1 });
    if (quer) p.rect(x + 1, y + 4, w - 2, 2, band[2]).rect(x + 1, y + 4, w - 2, 1, band[3]);
    else p.rect(x + Math.floor(w / 2) - 1, y + 1, 2, h - 2, band[2]).set(x + Math.floor(w / 2) - 1, y + 1, band[3]);
  }, KARTON);
  if (voll) kiste(X(wx + 2), Y(-15), 14, 12, R.red, false);
  kiste(X(wx + 9), Y(-14), 12, 10, R.blue, true);
  // Deichsel (dünn, ohne Umriss) mit Griff
  s.rect(X(-8), Y(-9), 12, 1, R.walnut[3]).rect(X(-8), Y(-9) + 1, 12, 1, R.walnut[1]);
  s.rect(X(-3) - 1, Y(-9) - 2, 2, 6, R.walnut[2]).set(X(-3) - 1, Y(-9) - 2, R.walnut[3]);
  s.part((p) => {                                                  // Wagenkasten aus Holz
    p.rect(X(wx) + 1, Y(-10) + 1, 34, 10, R.wood[2]);
    p.shadeShape(R.wood[2], R.wood, { depth: 1, highlight: 1 });
    p.rect(X(wx) + 1, Y(-9), 34, 1, R.wood[4]);
    for (const dx of [6, 11]) p.rect(X(wx + dx), Y(-8), 2, 6, R.wood[1]).rect(X(wx + dx), Y(-8), 1, 6, R.wood[3]);
  }, R.wood);
  for (const wxo of [1, 12]) {                                     // Räder mit Speichen (sp dreht)
    const cx = X(wx + wxo) + 4.5, cy = Y(-5) + 4.5;
    s.circle(cx, cy, 4.6, R.red[0]);
    s.part((p) => {
      p.shadeEllipse(cx, cy, 3.6, 3.6, R.red, { bands: 0.9 });
      const c = R.red[1];
      if (sp === 0) p.rect(Math.floor(cx), cy - 3, 1, 7, c).rect(cx - 3, Math.floor(cy), 7, 1, c);
      else for (let i = -2; i <= 2; i++) p.set(Math.floor(cx) + i, Math.floor(cy) + i, c).set(Math.floor(cx) + i, Math.floor(cy) - i, c);
      p.rect(Math.floor(cx), Math.floor(cy), 1, 1, R.cream[3]);
    }, null);
  }
  return s;
}

// ------------------------------------------------------------------ Blatt

/** sheet.mjs lässt in Frame-Namen keinen Doppelpunkt zu (NAME_RE), plan/04 §2.3 verlangt ihn
 *  (Typ-Ids samt Präfix). Daher: unter Ersatznamen prüfen lassen, dann den echten Namen eintragen. */
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '__'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}

const sheet = new Blatt('besuch');
const gruppen = { typen: [], dinge: [], bote: [] };
const add = (g, name, sprite, opts) => { sheet.add(name, sprite, opts); gruppen[g].push(sprite); };

add('typen', 'besuch:klingel', klingel(), { logical: [10, 10] });
add('typen', 'besuch:klingel.klingelt', klingel({ ringt: true }), { pivot: { x: 4, y: 20 } });
add('typen', 'besuch:klingel.gedrueckt', klingel({ ringt: true, gedrueckt: true }), { pivot: { x: 4, y: 20 } });
for (let k = 0; k < 4; k++) add('typen', `besuch:paket.v${k}`, paket(k), { pivot: { x: 0, y: 22 } });
for (let k = 0; k < 4; k++) add('typen', `besuch:paket.v${k}.offen`, paketOffen(k), { pivot: { x: 6, y: 20 } });
for (let k = 0; k < 4; k++) add('typen', `besuch:schlafsack.v${k}`, schlafsack(k), { logical: [22, 6] });
add('typen', 'besuch:koffer', koffer(false), { logical: [14, 11] });
add('typen', 'besuch:koffer.offen', koffer(true), { pivot: { x: 0, y: 30 } });
add('typen', 'besuch:teddy', teddy(), { logical: [10, 10] });
add('typen', 'besuch:ball', ball(0), { logical: [10, 10] });
for (let n = 0; n < 4; n++) add('typen', `besuch:ball.hupf.${n}`, ball(n + 1), { tag: 'besuch:ball.hupf', duration: 60, pivot: { x: 0, y: 24 } });
add('typen', 'besuch:strauss', strauss(0), { logical: [10, 13] });
add('typen', 'besuch:strauss.wackeln.0', strauss(1), { tag: 'besuch:strauss.wackeln', duration: 80, logical: [10, 13] });
add('typen', 'besuch:strauss.wackeln.1', strauss(-1), { tag: 'besuch:strauss.wackeln', duration: 80, logical: [10, 13] });

add('dinge', 'item.besuch:paket', itemPaket(), { pivot: { x: 7, y: 13 } });
add('dinge', 'item.besuch:koffer', itemKoffer(), { pivot: { x: 7, y: 9 } });
add('dinge', 'item.besuch:blumen', itemBlumen(), { pivot: { x: 4, y: 13 } });   // Stängel (Spalten 5/6) mittig in der Hand
add('dinge', 'item.besuch:blumen.tief', itemBlumenTief(), { pivot: { x: 5, y: 6 } });
add('dinge', 'item.besuch:teddy', itemTeddy(), { pivot: { x: 5, y: 13 } });
add('dinge', 'item.besuch:ball', itemBall(), { pivot: { x: 5, y: 9 } });
for (let n = 0; n < 2; n++) add('dinge', `p.besuch:papier.${n}`, papier(n), { pivot: { x: 0, y: 0 } });
KLEID.forEach((r, n) => add('dinge', `p.besuch:kleid.${n}`, kleid(r), { pivot: { x: 2, y: 2 } }));
KONFETTI.forEach((r, n) => add('dinge', `p.besuch:konfetti.${n}`, konfetti(r), { pivot: { x: 0, y: 0 } }));
add('dinge', 'icon.besuch:winken', iconWinken());
add('dinge', 'icon.besuch:schlafsack', iconSchlafsack());
add('dinge', 'icon.besuch:tuer', iconTuer());
add('dinge', 'icon.besuch:klingel', iconKlingel());
add('dinge', 'icon.besuch:paket', iconPaket());

for (let n = 0; n < 4; n++) add('bote', `besuch:bote.lauf.${n}`, bote({ lauf: n }), { tag: 'besuch:bote.lauf', duration: 125, pivot: { x: 18, y: 58 } });
for (let n = 0; n < 2; n++) add('bote', `besuch:bote.winkt.${n}`, bote({ winkt: n }), { tag: 'besuch:bote.winkt', duration: 250, pivot: { x: 18, y: 58 } });
for (const [st, voll] of [['voll', true], ['halb', false]]) {
  for (let n = 0; n < 2; n++) add('bote', `besuch:bote.wagen.${st}.${n}`, wagen(voll, n), { tag: `besuch:bote.wagen.${st}`, duration: 166, pivot: { x: 54, y: 32 } });
}

sheet.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  for (const [g, list] of Object.entries(gruppen)) {
    const f = contactSheet(join(dir, `besuch-${g}.png`), list, { scale: g === 'dinge' ? 6 : 4, cols: g === 'bote' ? 8 : 10, night: true });
    console.log(`Vorschau: ${f}`);
  }
}
