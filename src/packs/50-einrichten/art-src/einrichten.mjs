// HD-Grafik des Packs „einrichten“ (plan/04 H2 Teil 1): Deko-Typen, Symbole, Partikel, Tafel-Zeichen.
// Start: node src/packs/50-einrichten/art-src/einrichten.mjs [--vorschau]  -> art/einrichten.png + .json
// Die Tapeten (Malerrolle) baut tapeten.mjs in ein eigenes Blatt.
//
// Bestand (Frame-Name -> Herkunft im Code). Alle Typen 2× ihrer logischen Größe, Anker unten links,
// wenn nicht anders angegeben. Varianten = o.state.variant bzw. idHash(o) % n (20-deko.js variante()).
//
// 20-deko.js types
//   einrichten:teppich.v0..v3            teppich 30×5, TEPPICH[variante 4] (rot, blau, grün, lila)
//   einrichten:sitzsack.v0..v3           sitzsack 16×11, SACK[variante 4] (orange, türkis, rosa, lila)
//   einrichten:sitzsack.v0..v3.platt     dito, s.wiggle > 0.3 (zusammengeplumpst, t = 1)
//   einrichten:sessel.v0..v2             sessel 18×18, SESSEL[variante 3] (türkis, goldgelb, rosa)
//   einrichten:kommode.zu / .offen       kommode 22×18, s.open > 0: mittlere Schublade auf, Socken
//   einrichten:lichterkette.aus          lichterkette 30×6 (Wand), s.on false: Birnchen BIRNE_AUS
//   einrichten:lichterkette.an.0..3      s.on, Tag einrichten:lichterkette.an (4 × 250 ms): Birnchen i hell,
//                                        wenn floor(2·t + i/2) ungerade, d. h. (n + i) mod 4 ∈ {2, 3}
//   einrichten:lichterkette.schein.0..3  render-Hook leuchten() bei Nacht über dem Schleier (glowSprite):
//                                        Schein um die Birnchen, 64×16, Slice-Pivot (2, 14); blinkt im
//                                        Gleichtakt mit .an.n (Tag lichterkette.schein, 4 × 250 ms): helle
//                                        Birnchen großer Schein, dunkle nur ein Hauch
//   einrichten:wandbild.v0..v4           wandbild 16×13 (Wand), variante 5: Sonne, Haus, Katze, Blume, Regenbogen
//   einrichten:vase.v0..v2               vase 10×14, BLUETEN[variante 3] (rosa/rot, gelb/orange, lila/blau)
//   einrichten:haengepflanze             haengepflanze 12×14 (Decke), ein Bild (Schaukeln = Kern-wiggle)
//   einrichten:wandregal                 wandregal 24×10 (Wand), Ruhe
//   einrichten:wandregal.huepfen.0..1    s.wiggle > 0: floor(t·8) % 2 hebt Bücher, Ball und Pflanze 1 px
//                                        (Tag einrichten:wandregal.huepfen, 2 × 125 ms; .0 = Ruhe)
//   einrichten:gartenbank                gartenbank 28×13, BANK (türkis)
//   einrichten:gartenzwerg               gartenzwerg 10×14, Ruhe
//   einrichten:gartenzwerg.huepfen.0..1  s.wiggle > 0: floor(t·6) % 2 hebt den Zwerg 1 px (Beine bleiben);
//                                        20×30, Slice-Pivot (0, 30) (ragt 2 HD-px nach oben)
//   einrichten:laterne.aus               laterne 10×26, s.on false, Tag (Glas C.glass)
//   einrichten:laterne.aus.nacht         s.on false, night (Glas C.glassNight)
//   einrichten:laterne.an                s.on (Glas C.lightWarm, Flamme LICHT)
//   einrichten:laterne.schein            render-Hook leuchten() bei Nacht: Schein + Lichtfleck am Boden,
//                                        44×54, Slice-Pivot (12, 54)
// 00-pack.js icons (7×7 -> icon.<name> 14×14)
//   icon.einrichten:kiste, :schlafen, :essen, :bad, :spielen, :draussen, :deko, :malerrolle, :neu, :neu2, :stile
// 00-pack.js Bildtafel (Code-Zeichnungen muenzen(), zettel(), kistchen())
//   ui.einrichten:muenzen.1..5 (+ .blass)   Münzstapel, Pivot = Bezugspunkt (x, y) von muenzen()
//   ui.einrichten:sack (+ .blass)           Preis ≥ 10, Pivot (x, y)
//   ui.einrichten:truhe (+ .blass)          Preis ≥ 100, Pivot (x, y)
//   ui.einrichten:zettel                    Wunschzettel 7×9, oben links = (x, y)
//   ui.einrichten:kistchen                  Kistenzeichen 7×5, oben links = (x, y)
// 10-tapeten.js (Malmodus, Kacheln der Malerrolle)
//   ui.einrichten:ecke                      helle Zimmer-Ecke oben links (ecken(), 5×5); rechts = gespiegelt
//   ui.einrichten:rahmen                    16×16-Rahmen über dem Kiste-Knopf (Muster innen: Tapeten-Kachel)
//   ui.einrichten:kachelrahmen              42×30-Rahmen der Malerrolle-Kacheln
//   ui.einrichten:haus                      hausBild() 40×28 (Kachel „erste Tapete“)
// Partikel
//   p.einrichten:farbe.0..7                 Farbspritzer der Malerrolle (FARBEN[f][6]); Index = Tapetenfarbe f
// Keine Frames nötig: Pose einrichten:staunen (nur face/arms/bob/fx), Klänge, Kern-Partikel (sparkle,
// star, flower, toy, paint, leaf, heart), Kern-wiggle/Fallen.
import { Sprite, RAMPS, hd } from '../../../../tools/pixel/lib.mjs';
import { artDir } from '../../../../tools/pixel/sheet.mjs';
import { Blatt, clip, rahmen, vorschau } from './_gemeinsam.mjs';

const K = (n) => 'einrichten:' + n;
const WOOD = RAMPS.wood, WAL = RAMPS.walnut, STEEL = RAMPS.steel, CREAM = RAMPS.cream;

// ------------------------------------------------------------ Teppich 30×5

const TEPPICH = [RAMPS.red, RAMPS.blue, RAMPS.green, RAMPS.lilac];
function teppich(R) {
  const s = hd(30, 5);                                   // 60×10
  for (const fx of [0, 58]) for (const fy of [3, 5, 7]) s.rect(fx, fy, 2, 1, CREAM[1]);   // Fransen
  s.part((p) => {
    p.rect(3, 3, 54, 6, R[2]);
    p.rect(3, 3, 54, 1, R[3]);                           // Lichtkante
    p.rect(3, 8, 54, 1, R[1]);                           // Schattenkante
    p.rect(5, 4, 50, 1, R[3]).rect(5, 7, 50, 1, R[1]);   // Bordüre
    for (let x = 9; x <= 49; x += 8) {                   // kleine Rauten
      p.set(x + 1, 4, R[1]).rect(x, 5, 3, 2, R[1]).set(x + 1, 7, R[1]);
      p.set(x + 1, 5, R[4]).set(x + 1, 6, R[3]);
    }
  }, R);
  return s;
}

// ------------------------------------------------------------ Sitzsack 16×11

const SACK = [RAMPS.orange, RAMPS.teal, RAMPS.pink, RAMPS.lilac];
function sitzsack(R, platt) {
  const s = hd(16, 11);                                  // 32×22
  s.part((p) => {
    if (!platt) {
      p.ellipse(15.5, 13, 14, 10.5, R[2]);
      p.rect(2, 16, 28, 5, R[2]);
    } else {
      p.ellipse(15.5, 15, 14.5, 7.5, R[2]);
      p.rect(1, 17, 30, 4, R[2]);
    }
    clip(p, 1, 1, 30, 20);
    p.shadeShape(R[2], R, { depth: 2, highlight: 1 });
    const top = platt ? 7 : 2;
    p.rect(9, top + 2, 4, 1, R[4]).rect(8, top + 3, 2, 1, R[4]);          // Glanz oben links
    p.line(21, top + 2, 23, top + 7, R[1]);                               // Falte
    p.line(22, top + 2, 24, top + 7, R[3]);
    p.rect(6, platt ? 15 : 14, 20, 1, R[3]);                              // Sitzmulde (Licht)
    p.rect(7, platt ? 16 : 15, 18, 1, R[1]);
  }, R);
  return s;
}

// ------------------------------------------------------------ Sessel 18×18

const SESSEL = [RAMPS.teal, RAMPS.gold, RAMPS.pink];
function sessel(R) {
  const s = hd(18, 18);                                  // 36×36
  for (const lx of [3, 31]) s.part((p) => p.rect(lx, 31, 2, 4, WAL[2]).set(lx, 31, WAL[3]), WAL);   // Beine
  s.part((p) => {                                        // Rückenlehne
    p.rrect(5, 1, 26, 21, R[2], 3);
    p.shadeShape(R[2], R, { depth: 2, highlight: 1 });
    p.rect(9, 2, 14, 1, R[4]);
    for (const bx of [12, 23]) p.set(bx, 10, R[1]).set(bx + 1, 10, R[1]).set(bx, 11, R[3]).set(bx + 1, 11, R[3]);
    p.dither(7, 17, 22, 3, R[1], { only: R[2] });
  }, R);
  s.part((p) => {                                        // Sitzkissen
    p.rrect(5, 19, 26, 10, R[3], 2);
    p.rect(6, 19, 24, 2, R[4]);
    p.rect(5, 24, 26, 3, R[2]).rect(6, 27, 24, 1, R[1]);
    p.rect(8, 25, 20, 1, R[3]);                          // Naht vorn
  }, R);
  for (const [ax, rechts] of [[1, false], [27, true]]) {  // Armlehnen
    s.part((p) => {
      p.rrect(ax, 13, 8, 18, R[2], 2);
      p.shadeShape(R[2], R, { depth: 1, highlight: 1 });
      p.rect(ax + 2, 13, 4, 1, R[4]);
      p.rect(ax + 1, 18, 6, 1, R[1]);                    // Falte unter der Rolle
      if (rechts) p.rect(ax, 15, 1, 14, R[3]);
    }, R);
  }
  return s;
}

// ------------------------------------------------------------ Kommode 22×18

function kommode(offen) {
  const s = hd(22, 18);                                  // 44×36
  for (const fx of [3, 37]) s.part((p) => p.rect(fx, 32, 4, 3, WAL[2]).rect(fx, 32, 1, 3, WAL[3]), WAL);
  s.part((p) => {                                        // Korpus
    p.rect(2, 5, 40, 26, WOOD[2]);
    p.rect(2, 5, 1, 26, WOOD[3]).rect(41, 5, 1, 26, WOOD[1]).rect(2, 30, 40, 1, WOOD[1]);
  }, WOOD);
  s.part((p) => {                                        // Deckplatte mit Überstand
    p.rect(1, 1, 42, 4, WOOD[3]);
    p.rect(1, 1, 42, 1, WOOD[4]).rect(1, 4, 42, 1, WOOD[1]);
  }, WOOD);
  for (let i = 0; i < 3; i++) {
    if (offen && i === 1) continue;
    const dy = 8 + i * 8;
    s.part((p) => {
      p.rect(5, dy, 34, 6, WOOD[3]);
      p.rect(5, dy, 34, 1, WOOD[4]).rect(5, dy + 5, 34, 1, WOOD[2]).rect(38, dy, 1, 6, WOOD[2]);
      p.rect(20, dy + 2, 4, 2, RAMPS.gold[2]).set(20, dy + 2, RAMPS.gold[4]).set(23, dy + 3, RAMPS.gold[1]);
    }, WOOD);
  }
  if (offen) {
    const dy = 15;
    s.rect(3, dy + 1, 38, 2, WOOD[0]);                   // dunkle Öffnung hinter der Lade
    // Socken schauen oben heraus (Bündchen mit Ringel) …
    const oben = (x, y, R) => s.part((p) => {
      p.rrect(x, y, 5, 18 - y, R[2], 1);
      p.rect(x, y + 1, 5, 1, CREAM[3]).rect(x, y + 3, 5, 1, CREAM[3]).rect(x, y + 1, 1, 17 - y, R[3]);
    }, R);
    oben(15, 9, RAMPS.yellow);
    oben(22, 11, RAMPS.pink);
    s.part((p) => {                                      // herausgezogene Lade (näher, größer)
      p.rect(3, dy + 2, 38, 8, WOOD[3]);
      p.rect(3, dy + 2, 38, 1, WOOD[4]).rect(3, dy + 8, 38, 2, WOOD[2]).rect(40, dy + 2, 1, 8, WOOD[2]);
      p.rect(20, dy + 4, 4, 2, RAMPS.gold[2]).set(20, dy + 4, RAMPS.gold[4]).set(23, dy + 5, RAMPS.gold[1]);
    }, WOOD);
    // … und zwei hängen vorn über die Kante, Fuß zur Seite
    const haengt = (x, rechts, R) => s.part((p) => {
      p.rect(x, 13, 4, 10, R[2]).rect(x, 13, 1, 10, R[3]);
      const fx = rechts ? x : x - 4;
      p.rrect(fx, 20, 8, 4, R[2], 1);
      p.rect(rechts ? fx + 6 : fx, 20, 2, 4, CREAM[3]);   // Spitze
      p.rect(x, 15, 4, 1, CREAM[3]).rect(x, 17, 4, 1, CREAM[3]);
    }, R);
    haengt(8, true, RAMPS.red);
    haengt(32, false, RAMPS.blue);
  }
  return s;
}

// ------------------------------------------------------------ Lichterkette 30×6

const BIRNE = [RAMPS.red, RAMPS.yellow, RAMPS.green, RAMPS.blue];
const SAG = (x) => Math.round(1 + 4 * Math.sin((Math.PI * x) / 59));     // Durchhang wie SAG [0,1,2,2,1,0]
const birneX = (i) => 4 + i * 10;
function kette(mode, n) {          // mode 'aus' | 'an' | 'schein'
  const glow = mode === 'schein';
  const s = new Sprite(glow ? 64 : 60, glow ? 16 : 12);
  const ox = glow ? 2 : 0, oy = glow ? 2 : 0;
  if (!glow) {
    s.rect(0, 0, 1, 3, WAL[1]).rect(59, 0, 1, 3, WAL[1]);                 // Nägel
    for (let x = 0; x < 60; x++) s.set(x, SAG(x), WAL[1]);                // Draht
  }
  for (let i = 0; i < 6; i++) {
    const R = BIRNE[i % 4], bx = ox + birneX(i), by = oy + SAG(birneX(i) + 1) + 1;
    // Blinken wie die alte draw/leuchten(): Birnchen i hell, wenn (n + i) mod 4 ∈ {2, 3}, auch im Schein
    // (sonst läge nachts über dem blinkenden .an-Bild ein immer gleich heller Schein und die Kette stünde still)
    const hell = mode !== 'aus' && (n + i) % 4 >= 2;
    if (glow && hell) {                                                    // großer Schein um helle Birnchen
      s.ditherEllipse(bx + 1.5, by + 4, 4, 5, R[4], { phase: 1 });
      s.ellipse(bx + 1.5, by + 4, 3, 3.5, R[3]);
    } else if (glow) {                                                     // dunkle Birnchen: nur ein Hauch
      s.ditherEllipse(bx + 1.5, by + 3.5, 2.5, 3, R[3], { phase: (n + i) % 2 });
    }
    s.rect(bx + 1, by, 2, 1, STEEL[1]);                                    // Fassung
    s.part((p) => {
      p.rrect(bx, by + 1, 4, 5, mode === 'aus' ? R[1] : hell ? R[3] : R[2], 1);
      if (mode !== 'aus') p.set(bx + 1, by + 2, hell ? 'eyeHi' : R[4]);
      if (hell) p.set(bx + 2, by + 3, R[4]).set(bx + 1, by + 3, R[4]);
    }, glow ? null : R);
  }
  return s;
}

// ------------------------------------------------------------ Wandbild 16×13

const PAPIER = 'glass3';
function wandbild(v) {
  const s = hd(16, 13);                                  // 32×26
  s.part((p) => {                                        // Rahmen
    p.rect(1, 1, 30, 24, WOOD[2]);
    p.rect(1, 1, 30, 1, WOOD[3]).rect(1, 1, 1, 24, WOOD[3]).set(2, 1, WOOD[4]);
    p.rect(1, 24, 30, 1, WOOD[1]).rect(30, 1, 1, 24, WOOD[1]);
    p.rect(3, 3, 26, 20, WOOD[1]);                       // Innenkante (Schatten oben/links)
  }, WOOD);
  const ix = 4, iy = 4;                                  // Bildfläche 24×18
  s.rect(ix, iy, 24, 18, PAPIER);
  const G = RAMPS.grass;
  switch (v) {
    case 0: {                                            // Wiese mit Sonne
      s.rect(ix, iy + 12, 24, 6, G[2]).rect(ix + 3, iy + 10, 11, 2, G[2]).rect(ix + 5, iy + 9, 7, 1, G[2]);
      s.rect(ix + 5, iy + 9, 5, 1, G[3]).rect(ix + 3, iy + 10, 2, 1, G[3]).rect(ix, iy + 12, 3, 1, G[3]);
      s.rect(ix, iy + 16, 24, 2, G[1]);
      s.circle(ix + 18.5, iy + 4.5, 3, RAMPS.yellow[2]).rect(ix + 17, iy + 3, 2, 2, RAMPS.yellow[4]);
      s.set(ix + 18, iy, RAMPS.yellow[3]).set(ix + 23, iy + 4, RAMPS.yellow[3]).set(ix + 14, iy + 5, RAMPS.yellow[3]);
      s.set(ix + 7, iy + 14, RAMPS.pink[2]).set(ix + 15, iy + 13, RAMPS.yellow[2]);
      break;
    }
    case 1: {                                            // Haus
      s.rect(ix, iy + 16, 24, 2, G[2]).rect(ix, iy + 16, 24, 1, G[3]);
      s.part((p) => {
        p.rect(ix + 7, iy + 9, 10, 7, 'wallOut');
        p.rect(ix + 16, iy + 9, 1, 7, 'wallOutDark');
        p.rect(ix + 11, iy + 12, 3, 4, WOOD[1]);
        p.rect(ix + 8, iy + 11, 2, 2, 'glass2');
      }, 'wood0');
      s.part((p) => p.poly([[ix + 12, iy + 1], [ix + 20, iy + 8], [ix + 4, iy + 8]], RAMPS.roof[2]).rect(ix + 6, iy + 7, 13, 1, RAMPS.roof[1]).set(ix + 11, iy + 3, RAMPS.roof[3]), RAMPS.roof);
      break;
    }
    case 2: {                                            // Katze
      const O = RAMPS.orange;
      s.rect(ix, iy + 16, 24, 2, RAMPS.green[2]);
      s.part((p) => {
        p.thickLine(ix + 3, iy + 14, ix + 2, iy + 7, 1, O[2]);            // Schwanz
        p.ellipse(ix + 9, iy + 12.5, 5, 3.5, O[2]);                       // Körper
        p.ellipse(ix + 15.5, iy + 8.5, 3.5, 3, O[2]);                     // Kopf
        p.poly([[ix + 12.5, iy + 7], [ix + 13, iy + 3.5], [ix + 15, iy + 6]], O[2]);
        p.poly([[ix + 16, iy + 6], [ix + 18.5, iy + 3.5], [ix + 19, iy + 7]], O[2]);
        p.shadeShape(O[2], O, { depth: 1, highlight: 1 });
        p.rect(ix + 7, iy + 11, 4, 1, O[1]).rect(ix + 10, iy + 10, 1, 1, O[1]);   // Streifen
        p.eye(ix + 16, iy + 8, { w: 1, h: 2, hi: null }).set(ix + 17, iy + 9, 'cheek');
        p.set(ix + 13, iy + 4, 'pink3').set(ix + 18, iy + 4, 'pink3');
      }, O);
      break;
    }
    case 3: {                                            // Blume
      const L = RAMPS.leaf;
      s.rect(ix + 11, iy + 8, 2, 10, L[2]).rect(ix + 11, iy + 8, 1, 10, L[3]);
      s.part((p) => p.ellipse(ix + 15.5, iy + 12.5, 3, 1.5, L[3]).set(ix + 17, iy + 13, L[2]), L);
      s.part((p) => p.ellipse(ix + 7.5, iy + 14, 3, 1.5, L[3]).set(ix + 6, iy + 14, L[2]), L);
      s.part((p) => {
        for (const [dx, dy] of [[0, -3], [3, -1], [2, 2.5], [-2, 2.5], [-3, -1]]) p.circle(ix + 12 + dx, iy + 5.5 + dy, 2, RAMPS.pink[2]);
        p.shadeShape(RAMPS.pink[2], RAMPS.pink, { depth: 1, highlight: 1 });
        p.circle(ix + 12, iy + 5.5, 1.3, RAMPS.yellow[2]).set(ix + 11, iy + 4, RAMPS.yellow[4]);
      }, RAMPS.pink);
      break;
    }
    default: {                                           // Regenbogen
      const bands = [RAMPS.red[2], RAMPS.orange[2], RAMPS.yellow[2], RAMPS.green[2], RAMPS.blue[2]];
      for (let k = 0; k < 5; k++) {
        const r = 10 - k * 1.6;
        for (let y = iy; y < iy + 18; y++) for (let x = ix; x < ix + 24; x++) {
          const d = Math.hypot(x + 0.5 - (ix + 12), y + 0.5 - (iy + 16));
          if (d <= r && d > r - 1.6 && y < iy + 16) s.set(x, y, bands[k]);
        }
      }
      s.part((p) => p.ellipse(ix + 4, iy + 15.5, 3.5, 1.5, CREAM[3]).ellipse(ix + 20, iy + 15.5, 3.5, 1.5, CREAM[3]), 'porcelain1');
    }
  }
  s.rect(ix, iy, 24, 1, 'porcelain1').rect(ix, iy, 1, 18, 'porcelain1');  // Schatten des Rahmens aufs Bild
  return s;
}

// ------------------------------------------------------------ Vase 10×14

const BLUETEN = [[RAMPS.pink, RAMPS.red], [RAMPS.yellow, RAMPS.orange], [RAMPS.lilac, RAMPS.blue]];
function vase(B) {
  const s = hd(10, 14);                                  // 20×28
  const L = RAMPS.leaf, V = RAMPS.blue;
  s.line(7, 6, 7, 15, L[1]).line(10, 3, 10, 15, L[2]).line(14, 8, 13, 15, L[1]);   // Stängel
  s.part((p) => p.ellipse(5.5, 11, 2, 1, L[3]), L);
  s.part((p) => p.ellipse(15, 12, 2, 1, L[3]), L);
  const bluete = (cx, cy, R) => s.part((p) => {
    for (const [dx, dy] of [[0, -1.6], [1.6, 0], [0, 1.6], [-1.6, 0]]) p.circle(cx + dx, cy + dy, 1.4, R[2]);
    p.shadeShape(R[2], R, { depth: 1, highlight: 1 });
    p.set(Math.round(cx), Math.round(cy), RAMPS.yellow[3]);
  }, R);
  bluete(6, 4.5, B[0]);
  bluete(14, 6.5, B[0]);
  bluete(10, 3, B[1]);
  s.part((p) => {                                        // Vase: Hals + bauchiger Körper
    p.rect(7, 14, 6, 3, V[2]);
    p.ellipse(9.5, 21.5, 6.5, 5, V[2]);
    p.rect(4, 24, 12, 3, V[2]);
    clip(p, 1, 14, 18, 26);
    p.shadeShape(V[2], V, { depth: 2, highlight: 1 });
    p.rect(7, 14, 6, 1, V[3]);                           // Rand
    p.rect(5, 19, 1, 4, V[4]).set(6, 18, V[4]);          // Glasur-Glanz
    p.rect(6, 22, 8, 1, V[3]);                           // Streifen
  }, V);
  return s;
}

// ------------------------------------------------------------ Hängepflanze 12×14 (Decke)

function haengepflanze() {
  const s = hd(12, 14);                                  // 24×28
  const T = RAMPS.brick, L = RAMPS.leaf;
  s.rect(11, 0, 2, 2, WAL[1]);                           // Haken
  s.line(11, 2, 5, 8, CREAM[0]).line(12, 2, 18, 8, CREAM[0]).line(11, 2, 11, 8, CREAM[0]);   // Schnüre
  // Ranken hinter dem Topf
  const blatt = (x, y, links) => s.part((p) => {
    p.ellipse(x, y, 1.5, 1, L[3]);
    p.set(links ? x - 1 : x + 1, y, L[4]);
  }, L);
  s.line(3, 12, 2, 24, L[1]).line(20, 12, 21, 26, L[1]).line(12, 14, 13, 23, L[1]);
  for (const [x, y, l] of [[2, 14, 1], [4, 17, 0], [1, 20, 1], [3, 23, 0], [21, 15, 0], [19, 18, 1], [22, 21, 0], [20, 24, 1], [12, 18, 1], [14, 21, 0]]) blatt(x, y, l);
  s.part((p) => {                                        // Topf (Terrakotta)
    p.poly([[4, 8], [19, 8], [17, 15], [6, 15]], T[3]);
    p.shadeShape(T[3], T, { depth: 1, highlight: 1 });
    p.rect(4, 8, 16, 2, T[4]).rect(4, 10, 16, 1, T[2]);  // Rand
  }, T);
  for (const [x, y, l] of [[7, 6, 1], [16, 6, 0], [11, 5, 1]]) blatt(x, y, l);   // Blätter oben
  return s;
}

// ------------------------------------------------------------ Wandregal 24×10 (Wand)

function wandregal(hop) {
  const s = hd(24, 10);                                  // 48×20
  const h = hop ? 2 : 0;
  const buch = (x, y, w, R) => s.part((p) => {
    p.rect(x, y, w, 14 - (y - 0), R[2]);
    p.rect(x, y, 1, 14 - y, R[3]).rect(x + w - 1, y, 1, 14 - y, R[1]);
    p.rect(x, y + 2, w, 1, R[4]).rect(x, 11, w, 1, R[3]);                 // Bänder
  }, R);
  buch(4, 3 - h, 4, RAMPS.red);
  buch(8, 5, 4, RAMPS.blue);
  buch(12, 3 - h, 4, RAMPS.green);
  buch(16, 7, 3, RAMPS.yellow);
  s.part((p) => {                                        // Ball
    p.shadeEllipse(27.5, 10.5 - h, 3, 3, RAMPS.orange);
    p.set(26, 9 - h, 'eyeHi');
  }, RAMPS.orange);
  s.part((p) => {                                        // Pflänzchen
    p.ellipse(38, 5 - h, 1.5, 2.5, RAMPS.leaf[3]).ellipse(41, 5 - h, 1.5, 2.5, RAMPS.leaf[2]);
    p.rect(39, 7 - h, 2, 2, RAMPS.leaf[1]);
  }, RAMPS.leaf);
  s.part((p) => {
    p.rect(37, 9, 7, 5, RAMPS.brick[3]).rect(37, 9, 7, 1, RAMPS.brick[4]).rect(43, 10, 1, 4, RAMPS.brick[2]);
  }, RAMPS.brick);
  s.part((p) => {                                        // Brett
    p.rect(1, 15, 46, 4, WOOD[2]);
    p.rect(1, 15, 46, 1, WOOD[4]).rect(1, 16, 46, 1, WOOD[3]).rect(1, 18, 46, 1, WOOD[1]);
  }, WOOD);
  return s;
}

// ------------------------------------------------------------ Gartenbank 28×13

function gartenbank() {
  const s = hd(28, 13);                                  // 56×26
  const B = RAMPS.teal;
  const pfosten = (x) => s.part((p) => p.rect(x, 6, 4, 8, WOOD[1]).rect(x, 6, 1, 8, WOOD[2]), WOOD);
  pfosten(6); pfosten(46);
  for (const lx of [4, 48]) s.part((p) => p.rect(lx, 19, 4, 6, WOOD[1]).rect(lx, 19, 1, 6, WOOD[2]), WOOD);
  s.part((p) => {                                        // Lehne (zwei Latten)
    p.rrect(3, 1, 50, 6, B[2], 1);
    p.rect(4, 1, 48, 1, B[3]).rect(3, 3, 50, 1, B[1]).rect(4, 4, 48, 1, B[3]).rect(4, 6, 48, 1, B[1]);
    p.set(6, 1, B[4]);
  }, B);
  s.part((p) => {                                        // Sitz (zwei Latten)
    p.rrect(1, 13, 54, 6, B[2], 1);
    p.rect(2, 13, 52, 1, B[4]).rect(1, 14, 54, 1, B[3]).rect(1, 16, 54, 1, B[1]).rect(2, 18, 52, 1, B[1]);
  }, B);
  return s;
}

// ------------------------------------------------------------ Gartenzwerg 10×14

function zwerg(lift, hoch) {       // lift: Oberkörper um lift HD-px gehoben; hoch: Bildhöhe (28 oder 30)
  const s = new Sprite(20, hoch);
  const y0 = hoch - 28;                                  // Bodenlinie wie hd(10,14)
  const u = y0 - lift;                                   // Oberkörper
  const H = RAMPS.skinTan, M = RAMPS.blue, Z = RAMPS.red;
  // Beine und Stiefel (bleiben am Boden; beim Hüpfen länger)
  s.part((p) => p.rect(5, u + 23, 10, 3 + lift, M[1]).rect(5, u + 23, 10, 1, M[2]), M);
  for (const bx of [3, 12]) s.part((p) => p.rrect(bx, y0 + 25, 5, 2, WAL[2], 1).set(bx + 1, y0 + 25, WAL[3]), WAL);
  // Arme
  for (const ax of [2, 16]) s.part((p) => p.rect(ax, u + 16, 2, 6, M[2]).rect(ax, u + 21, 2, 1, H[3]), M);
  s.part((p) => {                                        // Rock
    p.rrect(4, u + 15, 12, 9, M[2], 1);
    p.shadeShape(M[2], M, { depth: 1, highlight: 1 });
  }, M);
  s.part((p) => p.rect(4, u + 21, 12, 2, WAL[2]).rect(9, u + 21, 2, 2, RAMPS.gold[3]), WAL);   // Gürtel
  s.part((p) => {                                        // Bart
    p.ellipse(9.5, u + 16, 4.5, 3.5, CREAM[3]);
    p.poly([[6, u + 17], [13, u + 17], [9.5, u + 22]], CREAM[3]);
    p.rect(7, u + 18, 2, 1, CREAM[2]).rect(11, u + 19, 1, 2, CREAM[2]);
  }, CREAM);
  s.part((p) => {                                        // Gesicht
    p.rrect(6, u + 10, 8, 5, H[3], 1);
    p.eye(7, u + 11, { w: 1, h: 2 }).eye(12, u + 11, { w: 1, h: 2 });
    p.set(7, u + 13, 'cheek').set(12, u + 13, 'cheek');
    p.rect(9, u + 12, 2, 2, H[2]).set(9, u + 12, H[4]);                   // Knubbelnase
  }, H);
  s.part((p) => {                                        // Zipfelmütze
    p.poly([[9, u + 1], [11, u + 1], [16, u + 9], [3, u + 9]], Z[2]);
    p.shadeShape(Z[2], Z, { depth: 1, highlight: 1 });
    p.rect(3, u + 9, 14, 2, Z[1]).rect(4, u + 9, 4, 1, Z[2]);             // Krempe (ZIPFEL)
    p.set(9, u + 3, Z[4]).set(8, u + 5, Z[3]);
  }, Z);
  return s;
}

// ------------------------------------------------------------ Laterne 10×26

function laterne(mode) {          // 'aus' | 'nacht' | 'an'
  const s = hd(10, 26);                                  // 20×52
  const D = STEEL;
  s.part((p) => {                                        // Fuß und Mast
    p.rect(8, 22, 4, 26, D[2]).rect(8, 22, 1, 26, D[3]).rect(11, 22, 1, 26, D[1]);
    p.rect(5, 47, 10, 4, D[1]).rect(5, 47, 10, 1, D[2]).rect(6, 47, 2, 1, D[3]);
    p.rect(6, 20, 8, 2, D[1]);
  }, D);
  s.part((p) => {                                        // Gehäuse
    p.rect(3, 5, 14, 15, D[1]);
    p.rect(3, 5, 1, 15, D[2]);
  }, D);
  const glas = mode === 'an' ? RAMPS.lamp[2] : mode === 'nacht' ? 'glassNight' : RAMPS.glass[2];
  s.rect(5, 7, 10, 11, glas);
  if (mode === 'an') {
    s.ellipse(9.5, 12.5, 2, 3, RAMPS.lamp[3]).rect(9, 11, 2, 3, RAMPS.fire[4]).set(9, 10, RAMPS.lamp[4]);
  } else if (mode === 'aus') {
    s.rect(5, 7, 3, 1, 'glass4').rect(5, 8, 1, 2, 'glass4').rect(13, 15, 2, 3, RAMPS.glass[1]);
  } else {
    s.set(5, 7, RAMPS.night[4]).set(6, 7, RAMPS.night[3]);
  }
  s.rect(9, 7, 2, 11, D[1]);                             // Sprosse
  s.part((p) => {                                        // Dach mit Knauf
    p.poly([[5, 2], [14, 2], [17.5, 6], [1.5, 6]], D[1]);
    p.rect(2, 5, 16, 1, D[1]).rect(5, 2, 9, 1, D[2]).rect(4, 3, 4, 1, D[3]);
    p.rect(8, 1, 4, 1, D[2]).set(8, 1, D[3]);
  }, D);
  return s;
}

function laterneSchein() {
  const s = new Sprite(44, 54);                          // Typ bei (12, 2) innerhalb
  const ox = 12, oy = 2;
  const L = RAMPS.lamp;
  s.ditherEllipse(ox + 10, oy + 12, 15, 13, L[4], { phase: 0 });
  s.ellipse(ox + 10, oy + 12, 9, 8.5, L[3]);
  s.ditherEllipse(ox + 10, oy + 12, 11, 10.5, L[3], { phase: 1 });
  s.ditherEllipse(ox + 10, 52, 21, 1.5, L[3], { phase: 0 });              // Lichtfleck am Boden
  s.rect(ox + 5, oy + 7, 10, 11, L[2]);                                    // Glas (über dem Schleier)
  s.ellipse(ox + 9.5, oy + 12.5, 2, 3, L[3]).rect(ox + 9, oy + 11, 2, 3, RAMPS.fire[4]).set(ox + 9, oy + 10, L[4]);
  s.rect(ox + 9, oy + 7, 2, 11, STEEL[1]);
  return s;
}

// ------------------------------------------------------------ Symbole 14×14

function icon(fn) {
  const s = new Sprite(14, 14);
  fn(s);
  return s;
}
const ICONS = {
  kiste: (s) => {                                        // Spielzeugkiste mit Ball und Würfel
    s.part((p) => { p.shadeEllipse(4.5, 4.5, 3, 3, RAMPS.red); p.set(3, 3, 'eyeHi'); }, RAMPS.red);
    s.part((p) => p.rect(8, 2, 4, 4, RAMPS.blue[2]).rect(8, 2, 4, 1, RAMPS.blue[3]).set(9, 4, RAMPS.yellow[2]), RAMPS.blue);
    s.part((p) => {
      p.rect(1, 7, 12, 6, WOOD[2]);
      p.rect(1, 7, 12, 1, WOOD[4]).rect(1, 8, 12, 1, WOOD[3]).rect(1, 10, 12, 1, WOOD[1]).rect(1, 12, 12, 1, WOOD[1]);
      p.rect(6, 9, 2, 2, RAMPS.gold[2]).set(6, 9, RAMPS.gold[4]);
    }, WOOD);
  },
  schlafen: (s) => {                                     // Bett
    s.part((p) => p.rect(1, 3, 2, 10, WOOD[2]).set(1, 3, WOOD[4]).rect(11, 7, 2, 6, WOOD[2]), WOOD);
    s.part((p) => p.rrect(3, 6, 3, 3, RAMPS.sky[1], 1).set(3, 6, RAMPS.sky[3]), RAMPS.blue);
    s.part((p) => p.rect(5, 7, 6, 3, RAMPS.pink[2]).rect(5, 7, 6, 1, RAMPS.pink[3]).rect(3, 9, 8, 1, RAMPS.pink[1]), RAMPS.pink);
    s.part((p) => p.rect(3, 10, 8, 2, WOOD[1]).rect(3, 10, 8, 1, WOOD[2]), WOOD);
  },
  essen: (s) => {                                        // Suppenschüssel mit Dampf
    for (const x of [4, 8]) s.line(x, 1, x + 1, 2, 'steel3').line(x + 1, 3, x, 4, 'steel3');
    s.part((p) => {
      p.ellipse(6.5, 7.5, 5.5, 1.5, RAMPS.orange[3]);
      p.poly([[1, 7.5], [12, 7.5], [10, 11], [3, 11]], RAMPS.red[2]);
      p.rect(1, 8, 12, 1, RAMPS.red[3]).rect(3, 10, 8, 1, RAMPS.red[1]);
      p.ellipse(6.5, 7, 5, 0.8, RAMPS.orange[3]);
    }, RAMPS.red);
    s.part((p) => p.rect(2, 12, 10, 1, RAMPS.blue[2]), RAMPS.blue);
  },
  bad: (s) => {                                          // Quietscheente
    const Y = RAMPS.yellow;
    s.part((p) => {
      p.ellipse(7, 9, 5, 3, Y[2]);
      p.circle(5.5, 4.5, 2.6, Y[2]);
      p.poly([[11, 8], [13, 6], [12.5, 9]], Y[2]);
      p.shadeShape(Y[2], Y, { depth: 1, highlight: 1 });
      p.eye(5, 4, { w: 1, h: 2, hi: null }).set(5, 3, 'eyeHi');
    }, Y);
    s.part((p) => p.rect(1, 4, 2, 2, RAMPS.orange[2]).set(1, 4, RAMPS.orange[3]), RAMPS.orange);
  },
  spielen: (s) => {                                      // Ball
    s.part((p) => {
      p.shadeEllipse(6.5, 6.5, 5.5, 5.5, RAMPS.red);
      for (let x = 1; x < 13; x++) for (let y = 5; y <= 7; y++) if (p.get(x, y)) p.set(x, y, y === 5 ? RAMPS.blue[3] : RAMPS.blue[2]);
      p.rect(4, 2, 2, 1, 'eyeHi').set(3, 3, 'eyeHi');
    }, RAMPS.red);
  },
  draussen: (s) => {                                     // Baum
    s.part((p) => p.rect(6, 9, 2, 4, WOOD[1]).set(6, 9, WOOD[2]), WOOD);
    s.part((p) => {
      p.circle(7, 5.5, 4.5, RAMPS.leaf[3]).circle(4, 7, 2.5, RAMPS.leaf[3]).circle(10, 7, 2.5, RAMPS.leaf[3]);
      p.shadeShape(RAMPS.leaf[3], RAMPS.leaf, { depth: 1, highlight: 1 });
      p.set(9, 6, RAMPS.red[2]).set(5, 4, RAMPS.red[2]);
    }, RAMPS.leaf);
  },
  deko: (s) => {                                         // Blume im Topf
    s.line(7, 5, 7, 9, RAMPS.leaf[1]);
    s.part((p) => p.ellipse(5, 8, 1.5, 0.8, RAMPS.leaf[3]), RAMPS.leaf);
    s.part((p) => {
      for (const [dx, dy] of [[0, -1.6], [1.6, 0], [0, 1.6], [-1.6, 0]]) p.circle(7 + dx, 3.5 + dy, 1.3, RAMPS.pink[2]);
      p.set(7, 3, RAMPS.yellow[2]).set(6, 2, RAMPS.pink[4]);
    }, RAMPS.pink);
    s.part((p) => p.poly([[3, 10], [11, 10], [10, 13], [4, 13]], RAMPS.blue[2]).rect(3, 10, 8, 1, RAMPS.blue[3]), RAMPS.blue);
  },
  malerrolle: (s) => {                                   // Malerrolle
    s.part((p) => {
      p.rect(1, 1, 9, 4, RAMPS.pink[2]);
      for (let x = 2; x < 10; x += 3) p.rect(x, 1, 1, 4, RAMPS.yellow[2]);
      p.rect(1, 1, 9, 1, RAMPS.pink[3]).rect(1, 4, 9, 1, RAMPS.pink[1]);
    }, RAMPS.pink);
    s.line(11, 3, 11, 7, 'inkSoft').line(11, 7, 7, 7, 'inkSoft').line(7, 7, 7, 9, 'inkSoft');
    s.part((p) => p.rect(6, 10, 3, 3, RAMPS.red[2]).set(6, 10, RAMPS.red[3]), RAMPS.red);
  },
  neu: (s) => {                                          // Funkelstern
    const Y = RAMPS.yellow;
    s.part((p) => {
      p.poly([[7, 0.5], [8.6, 5.4], [13.5, 7], [8.6, 8.6], [7, 13.5], [5.4, 8.6], [0.5, 7], [5.4, 5.4]], Y[2]);
      p.shadeShape(Y[2], Y, { depth: 1, highlight: 1 });
      p.set(6, 6, 'eyeHi').set(7, 6, Y[4]).set(6, 7, Y[4]);
    }, Y);
  },
  neu2: (s) => {                                         // Funkelstern, zweites Bild (kleiner, Funken außen)
    const Y = RAMPS.yellow;
    s.part((p) => {
      p.poly([[7, 2.5], [8.2, 5.8], [11.5, 7], [8.2, 8.2], [7, 11.5], [5.8, 8.2], [2.5, 7], [5.8, 5.8]], Y[2]);
      p.set(6, 6, 'eyeHi').set(7, 6, Y[4]);
    }, Y);
    for (const [x, y] of [[1, 1], [12, 1], [1, 12], [12, 12]]) s.set(x, y, Y[3]);
  },
  kuerzlich: (s) => {                                    // Uhr – zuletzt aufgestellte Dinge
    s.part((p) => p.circle(6.5, 6.5, 6, RAMPS.blue[2]).circle(6.5, 6.5, 4.5, 'cream1'), RAMPS.blue);
    s.line(6, 3, 6, 7, 'inkSoft').line(6, 7, 10, 7, 'inkSoft');
    s.set(6, 7, RAMPS.red[2]);
  },
  favoriten: (s) => {
    s.part((p) => p.poly([[1, 4], [3, 1], [6.5, 3], [10, 1], [13, 4], [12, 7], [6.5, 12], [1, 7]], RAMPS.red[2])
      .set(4, 3, RAMPS.pink[4]), RAMPS.red);
  },
  herzLeer: (s) => {
    s.part((p) => p.poly([[1, 4], [3, 1], [6.5, 3], [10, 1], [13, 4], [12, 7], [6.5, 12], [1, 7]], 'cream1'), 'inkSoft');
  },
  hier: (s) => {
    s.part((p) => p.rect(3, 5, 8, 8, 'cream1').rect(6, 9, 3, 4, RAMPS.blue[2]), WOOD);
    s.part((p) => p.poly([[0, 6], [7, 0], [13, 6]], RAMPS.red[2]), RAMPS.red);
    s.rect(4, 7, 2, 2, RAMPS.blue[2]).rect(9, 7, 2, 2, RAMPS.blue[2]);
  },
  stile: (s) => {                                        // Krone
    const G = RAMPS.gold;
    s.part((p) => {
      p.poly([[1, 3], [4.5, 7], [7, 2], [9.5, 7], [13, 3], [12, 11], [2, 11]], G[2]);
      p.shadeShape(G[2], G, { depth: 1, highlight: 1 });
      p.rect(2, 11, 10, 2, RAMPS.orange[2]).rect(2, 11, 10, 1, RAMPS.orange[3]);
      p.set(4, 8, RAMPS.pink[2]).set(7, 8, RAMPS.teal[2]).set(10, 8, RAMPS.pink[2]);
    }, G);
  },
};

function herzecke(an) {
  const s = new Sprite(32, 32);
  s.rect(0, 0, 32, 32, an ? RAMPS.pink[2] : 'inkSoft').rect(2, 2, 28, 28, 'cream1');
  s.part((p) => p.poly([[8, 12], [12, 8], [16, 10], [21, 8], [25, 12], [24, 16], [16, 23], [8, 16]],
    an ? RAMPS.red[2] : 'cream1'), an ? RAMPS.red : 'inkSoft');
  if (an) s.rect(11, 11, 2, 2, RAMPS.pink[4]);
  return s;
}

// ------------------------------------------------------------ Tafel-Zeichen (00-pack.js)

// blass = Preis reicht nicht (heute 60 % Richtung Creme): Sand statt Gold, heller Umriss
const BLASS = { gold: RAMPS.sand, kante: 'stone2', holz: ['birch1', 'birch2', 'birch3', 'birch4', 'cream3'] };
function muenzen(n, blass) {
  const s = new Sprite(18, 4 * n + 4);
  const G = blass ? BLASS.gold : RAMPS.gold;
  for (let i = 0; i < n; i++) {
    const y = s.h - 7 - i * 4;
    s.part((p) => {
      p.rrect(1, y, 16, 5, G[2], 2);
      p.rect(2, y + 3, 14, 1, G[1]);
      p.rect(3, y, 12, 1, G[3]).set(4, y + 1, G[4]);
    }, blass ? BLASS.kante : G[0]);
  }
  return s;
}
function sack(blass) {
  const s = new Sprite(18, 18);
  const B = blass ? BLASS.holz : WAL;
  const G = blass ? BLASS.gold : RAMPS.gold;
  s.part((p) => {
    p.ellipse(8.5, 11.5, 6.5, 5, B[2]);
    p.rect(6, 4, 6, 3, B[2]);
    p.shadeShape(B[2], B, { depth: 1, highlight: 1 });
    p.rect(5, 6, 8, 1, B[1]);                            // Schnur
  }, B);
  s.part((p) => p.rrect(6, 1, 6, 3, G[2], 1).set(7, 1, G[4]), blass ? BLASS.kante : G[0]);   // Münzen oben
  return s;
}
function truhe(blass) {
  const s = new Sprite(26, 20);
  const B = blass ? BLASS.holz : WAL;
  const G = blass ? BLASS.gold : RAMPS.gold;
  s.part((p) => {
    p.rrect(1, 1, 24, 8, B[3], 2);
    p.rect(1, 9, 24, 9, B[2]);
    p.rect(2, 1, 22, 1, B[4]).rect(1, 16, 24, 2, B[1]);
    p.rect(1, 8, 24, 1, G[2]);                           // Goldkante
  }, B);
  s.part((p) => p.rect(11, 6, 4, 5, G[2]).set(11, 6, G[4]).set(13, 9, G[1]), blass ? BLASS.kante : G[0]);
  return s;
}
function zettel() {
  const s = new Sprite(14, 18);
  s.part((p) => {
    p.rect(1, 3, 12, 14, CREAM[3]);
    p.rect(12, 4, 1, 13, CREAM[1]).rect(1, 16, 12, 1, CREAM[1]);
    p.rect(3, 7, 7, 1, 'steel3').rect(3, 10, 8, 1, 'steel3').rect(3, 13, 5, 1, 'steel3');
  }, CREAM);
  s.part((p) => p.circle(6.5, 2, 1.5, RAMPS.red[2]).set(6, 1, RAMPS.red[4]), RAMPS.red);
  return s;
}
function kistchen() {
  const s = new Sprite(14, 10);
  s.part((p) => {
    p.rect(1, 1, 12, 8, WOOD[2]);
    p.rect(1, 1, 12, 2, WOOD[3]).rect(1, 3, 12, 1, WOOD[1]).rect(1, 8, 12, 1, WOOD[1]);
    p.rect(6, 4, 2, 2, RAMPS.gold[2]);
  }, WOOD);
  return s;
}

// ------------------------------------------------------------ Malmodus (10-tapeten.js)

function ecke() {                // 5×5 logisch: weißer Winkel mit Schatten, oben links
  const s = new Sprite(10, 10);
  s.rect(2, 2, 8, 2, 'steel3').rect(2, 2, 2, 8, 'steel3');
  s.rect(0, 0, 8, 2, CREAM[4]).rect(0, 0, 2, 8, CREAM[4]);
  s.set(0, 0, CREAM[3]);
  return s;
}
function hohlrahmen(w, h) {      // logische Außengröße w×h, 1 px Rand (ink) -> HD 2 px: Umriss + Schatten
  const s = new Sprite(2 * w, 2 * h);
  s.rect(0, 0, 2 * w, 2 * h, 'ink');
  s.rect(1, 1, 2 * w - 2, 2 * h - 2, 'inkSoft');
  s.rect(2, 2, 2 * w - 4, 2 * h - 4, null);
  for (let y = 2; y < 2 * h - 2; y++) for (let x = 2; x < 2 * w - 2; x++) s.set(x, y, null);
  return s;
}
function haus() {                // hausBild() 40×28
  const s = new Sprite(80, 56);
  s.rect(0, 0, 80, 56, CREAM[3]);
  s.rect(0, 44, 80, 12, RAMPS.grass[2]).rect(0, 44, 80, 2, RAMPS.grass[3]).rect(0, 54, 80, 2, RAMPS.grass[1]);
  s.part((p) => {
    p.rect(27, 19, 26, 25, 'pink4');
    p.rect(27, 19, 13, 25, 'green4');
    p.rect(27, 30, 26, 2, 'slabDark');
    p.rect(28, 20, 12, 1, 'green3').rect(41, 20, 11, 1, 'pink3');
  }, 'ink');
  s.part((p) => {
    p.poly([[40, 7], [57, 19], [23, 19]], RAMPS.roof[2]);
    p.shadeShape(RAMPS.roof[2], RAMPS.roof, { depth: 1, highlight: 1 });
    p.rect(36, 8, 8, 2, RAMPS.roof[1]);
  }, RAMPS.roof);
  s.rect(48, 9, 4, 6, RAMPS.brick[2]).rect(48, 9, 1, 6, RAMPS.brick[3]);  // Kamin
  return s;
}

// ------------------------------------------------------------ Partikel

// Tapetenfarben f = 0..7 (10-tapeten.js FARBEN, Ton [6] = Spritzer), gleiche Zuordnung wie tapeten.mjs
const SPRITZER = [RAMPS.pink, RAMPS.blue, RAMPS.green, RAMPS.yellow, RAMPS.lavender, RAMPS.teal, RAMPS.skinTan, RAMPS.birch];
function farbe(R) {
  const s = new Sprite(4, 6);
  s.ascii(['.a..', 'aab.', 'abbb', 'abbb', 'bbbc', '.bc.'], { a: R[3], b: R[2], c: R[1] });
  return s;
}

// ------------------------------------------------------------ Blatt

const sheet = new Blatt('einrichten');
TEPPICH.forEach((R, i) => sheet.add(K(`teppich.v${i}`), teppich(R), { logical: [30, 5] }));
SACK.forEach((R, i) => sheet.add(K(`sitzsack.v${i}`), sitzsack(R, false), { logical: [16, 11] }));
SACK.forEach((R, i) => sheet.add(K(`sitzsack.v${i}.platt`), sitzsack(R, true), { logical: [16, 11] }));
SESSEL.forEach((R, i) => sheet.add(K(`sessel.v${i}`), sessel(R), { logical: [18, 18] }));
sheet.add(K('kommode.zu'), kommode(false), { logical: [22, 18] });
sheet.add(K('kommode.offen'), kommode(true), { logical: [22, 18] });
sheet.add(K('lichterkette.aus'), kette('aus', 0), { logical: [30, 6] });
for (let n = 0; n < 4; n++) sheet.add(K(`lichterkette.an.${n}`), kette('an', n), { logical: [30, 6], tag: K('lichterkette.an'), duration: 250 });
for (let n = 0; n < 4; n++) sheet.add(K(`lichterkette.schein.${n}`), kette('schein', n), { tag: K('lichterkette.schein'), duration: 250, pivot: { x: 2, y: 14 } });
for (let v = 0; v < 5; v++) sheet.add(K(`wandbild.v${v}`), wandbild(v), { logical: [16, 13] });
BLUETEN.forEach((B, i) => sheet.add(K(`vase.v${i}`), vase(B), { logical: [10, 14] }));
sheet.add(K('haengepflanze'), haengepflanze(), { logical: [12, 14] });
sheet.add(K('wandregal'), wandregal(false), { logical: [24, 10] });
sheet.add(K('wandregal.huepfen.0'), wandregal(false), { logical: [24, 10], tag: K('wandregal.huepfen'), duration: 125 });
sheet.add(K('wandregal.huepfen.1'), wandregal(true), { logical: [24, 10], tag: K('wandregal.huepfen'), duration: 125 });
sheet.add(K('gartenbank'), gartenbank(), { logical: [28, 13] });
sheet.add(K('gartenzwerg'), zwerg(0, 28), { logical: [10, 14] });
sheet.add(K('gartenzwerg.huepfen.0'), zwerg(0, 30), { tag: K('gartenzwerg.huepfen'), duration: 167, pivot: { x: 0, y: 30 } });
sheet.add(K('gartenzwerg.huepfen.1'), zwerg(2, 30), { tag: K('gartenzwerg.huepfen'), duration: 167, pivot: { x: 0, y: 30 } });
sheet.add(K('laterne.aus'), laterne('aus'), { logical: [10, 26] });
sheet.add(K('laterne.aus.nacht'), laterne('nacht'), { logical: [10, 26] });
sheet.add(K('laterne.an'), laterne('an'), { logical: [10, 26] });
sheet.add(K('laterne.schein'), laterneSchein(), { pivot: { x: 12, y: 54 } });
for (const [n, fn] of Object.entries(ICONS)) sheet.add(`icon.${K(n)}`, icon(fn));
sheet.add(`ui.${K('herzecke.an')}`, herzecke(true), { pivot: { x: 0, y: 0 } });
sheet.add(`ui.${K('herzecke.aus')}`, herzecke(false), { pivot: { x: 0, y: 0 } });
for (let n = 1; n <= 5; n++) {
  sheet.add(`ui.${K('muenzen')}.${n}`, muenzen(n, false), { pivot: { x: 2, y: 4 * n - 2 } });
  sheet.add(`ui.${K('muenzen')}.${n}.blass`, muenzen(n, true), { pivot: { x: 2, y: 4 * n - 2 } });
}
sheet.add(`ui.${K('sack')}`, sack(false), { pivot: { x: 2, y: 14 } });
sheet.add(`ui.${K('sack')}.blass`, sack(true), { pivot: { x: 2, y: 14 } });
sheet.add(`ui.${K('truhe')}`, truhe(false), { pivot: { x: 8, y: 16 } });
sheet.add(`ui.${K('truhe')}.blass`, truhe(true), { pivot: { x: 8, y: 16 } });
sheet.add(`ui.${K('zettel')}`, zettel(), { pivot: { x: 0, y: 0 } });
sheet.add(`ui.${K('kistchen')}`, kistchen(), { pivot: { x: 0, y: 0 } });
sheet.add(`ui.${K('ecke')}`, ecke(), { pivot: { x: 0, y: 0 } });
sheet.add(`ui.${K('rahmen')}`, hohlrahmen(16, 16), { pivot: { x: 0, y: 0 } });
sheet.add(`ui.${K('kachelrahmen')}`, hohlrahmen(42, 30), { pivot: { x: 0, y: 0 } });
sheet.add(`ui.${K('haus')}`, haus(), { pivot: { x: 0, y: 0 } });
SPRITZER.forEach((R, f) => sheet.add(`p.${K('farbe')}.${f}`, farbe(R), { pivot: { x: 0, y: 0 } }));

sheet.write(artDir(import.meta.url));
if (vorschau) sheet.preview(undefined, { scale: 4, cols: 5 });
export { sheet, rahmen };
