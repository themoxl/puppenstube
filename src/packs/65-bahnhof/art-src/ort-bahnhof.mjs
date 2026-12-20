// HD-Kulisse des Ortes 'bahnhof' (plan/04 §7). Start: node src/packs/65-bahnhof/art-src/ort-bahnhof.mjs [--vorschau]
// Schreibt art/ort-bahnhof.png + .json. Die Dinge des Packs (Zug, Automat, Schaffner, Bank, Uhr, Signal, Anzeiger,
// Laterne, Gepäckwagen, Ausgang, Hand-Dinge, Posen) zeichnet ein eigenes Blatt (bahnhof.*), nicht dieses hier.
//
// Bestand (10-ort.js), Frame-Name → Herkunft:
//   ort.bahnhof                 L.backdrop (statisch): ferne Hügel (3), ferne Häuser mit Bäumen (6), Wiese 176–184,
//                               Oberleitung (Masten x 178/274/370/466, Ausleger, Draht y 146), Bahnhofsgebäude x 4–150
//                               (Wand 116–190, Sockel 180–190, Dach 86–116 mit Giebelfenster 72–82×91–98, Fahnenmast
//                               x 76 y 72–86), Tür 12–34×156–190 (Fenster 16/24, 160, 6×9), 3 Fenster fx 46/80/114
//                               (Glas fx+2, 138, 12×26), Bahnhofsschild 48–106×117–128 (Zugbild, kein Text), Vordach
//                               4–194×128–133 mit Zackenkante und Strebe, Gleis 184–190 (Schotter, Schwellen, Schiene)
//                               über die ganze Breite (der Zug fährt nach links vor dem Gebäude hinaus), Bahnsteig
//                               0–486×190–196 mit weißer Kante, Mauer 196–216, Rampe 486–510, Gras 504–520, zwei
//                               Blumenkübel (x 134 rosa, x 452 gelb). 1040×528 (2·520 × 2·PS.MAX_H), Himmel durchsichtig,
//                               Sprite-Zeile 0 = logisch y −48 (TOP). Kein Nachtbild nötig: Abdunkeln macht der Kern,
//                               die Fenster leuchten über den Render-Hook 'bahnhof:licht'.
//   ort.bahnhof.fahne.0/.1      L.backdropDyn, Fahne (Tag 'ort.bahnhof.fahne', 1,5 Hz → 667 ms je Bild).
//                               Pivot (0, 2) → A.spr(name, 77, 73): Fahne hängt rechts am Mast x 76.
//   ort.bahnhof.taube           L.backdropDyn, Taube auf dem Vordach, schaut nach rechts (k < 1). Pivot (2, 10) =
//   ort.bahnhof.taube.pick      Fuß hinten links → A.spr(name, tx, 128); nach links: flip und A.spr(name, tx + 4, 128).
//                               .pick = pickt (Kopf unten, heute Math.floor(t·2) % 5 === 0).
//   ort.bahnhof.licht           Render-Hook licht (nach der Nacht): beleuchtete Scheiben des Gebäudes (3 Fenster
//                               glas fx+2..fx+14 × 138..164, Tür 16/24 × 160..169, Giebelfenster). Sprossen bleiben
//                               durchsichtig. Pivot (0, 0) → A.spr('ort.bahnhof.licht', 16, 91), Alpha wie heute 0,85.
// Themenfarben: Gras/Hügel nur aus RAMPS.grass, Laub (ferne Bäume, Kübelpflanzen) aus RAMPS.green, Dach und ferne
// Dächer aus RAMPS.roof. So kann der Kern sie je Jahreszeit Ton für Ton umfärben (§5.6).
import { Sprite, RAMPS } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const BREITE = 520, BODEN = 190, TOP = 48, MAX_H = 264;
const W = 2 * BREITE, H = 2 * MAX_H;
const X = (x) => Math.round(x * 2);
const Y = (y) => Math.round((y + TOP) * 2);
/** Rechteck in logischen px (x, y, Breite, Höhe) → HD. */
const R = (s, x, y, w, h, c) => s.rect(X(x), Y(y), X(x + w) - X(x), Y(y + h) - Y(y), c);
/** Fester Pseudo-Zufall 0..1 (gleiches Bild bei jedem Lauf). */
const rnd = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

const GR = RAMPS.grass, GN = RAMPS.green, RF = RAMPS.roof, ST = RAMPS.stone, SL = RAMPS.steel;
const WD = RAMPS.wood, BI = RAMPS.birch, GL = RAMPS.glass, BL = RAMPS.blue;

// ------------------------------------------------------------------ Ferne (ohne Umriss, hell)

function huegel(s) {
  const HUEGEL = [[110, 170], [300, 150], [470, 180]];
  HUEGEL.forEach(([cx, w], i) => {
    const p = new Sprite(W, H);
    const col = i === 1 ? GR[3] : GR[4];
    const base = Y(162);
    p.ellipse(X(cx), base, w, base - Y(132), col);
    p.rect(X(cx) - w, base, 2 * w, Y(184) - base, col);
    if (i === 1) {                                   // mittlerer Hügel: Lichtkante oben links
      p.bevel(col, { light: GR[4] });
      p.bevel(col, { light: GR[4] });
    } else {                                         // helle Hügel: sanfter Schatten rechts (gedithert)
      const q = p.clone();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (q.get(x, y) !== col) continue;
        if (q.get(x + 3, y) === null || q.get(x + 2, y + 2) === null) p.set(x, y, (x + y) % 2 ? GR[3] : col);
        if (q.get(x + 1, y) === null || q.get(x + 1, y + 1) === null) p.set(x, y, GR[3]);
      }
    }
    s.blit(p);
  });
}

function fernHaeuser(s) {
  for (let i = 0; i < 6; i++) {
    const hx = 200 + i * 52 + (i % 2) * 8, hy = 150 + (i % 3) * 4;
    // Haus: Wand, Schattenseite, Dach, zwei Fenster
    R(s, hx, hy + 6, 18, 184 - hy - 6, 'cream2');
    s.rect(X(hx + 18) - 3, Y(hy + 6), 3, Y(184) - Y(hy + 6), 'cream1');
    s.rect(X(hx), Y(hy + 6), 36, 2, 'cream1');                       // Traufschatten
    s.poly([[X(hx + 2), Y(hy)], [X(hx + 16), Y(hy)], [X(hx + 19), Y(hy + 6)], [X(hx - 1), Y(hy + 6)]], RF[4]);
    s.rect(X(hx + 2) + 1, Y(hy), X(hx + 16) - X(hx + 2) - 2, 2, 'coral4');  // First im Licht
    s.rect(X(hx - 1), Y(hy + 6) - 2, X(hx + 19) - X(hx - 1), 2, RF[3]);    // Traufkante
    for (const wx of [hx + 4.5, hx + 10.5]) {
      s.rect(X(wx), Y(hy + 10), 4, 4, GL[2]);
      s.rect(X(wx), Y(hy + 10), 4, 1, GL[1]);
    }
    s.rect(X(hx + 7.5), Y(hy + 18), 5, Y(184) - Y(hy + 18), 'birch2');    // Tür
    // Baum daneben: Stamm und runde Krone
    const bx = hx + 28;
    R(s, bx + 3, hy + 14, 2, 184 - hy - 14, 'birch2');
    s.rect(X(bx + 4) + 1, Y(hy + 14), 2, Y(184) - Y(hy + 14), 'birch1');
    const cx = X(bx + 4.5), cy = Y(hy + 10.5);
    s.circle(cx, cy, 9.5, GN[3]);
    s.circle(cx - 1.5, cy - 1.5, 8, GN[4]);
    s.circle(cx + 5, cy + 4, 3.5, GN[3]);
  }
}

function wiese(s) {
  R(s, 0, 176, BREITE, 8, GR[3]);
  s.rect(0, Y(176), W, 2, GR[2]);
  for (let x = 1; x < W; x += 5 + Math.floor(rnd(x) * 6)) {           // Grasbüschel über der Kante
    s.set(x, Y(176) - 1, GR[2]).set(x + 1, Y(176) - 1, GR[2]).set(x + 1, Y(176) - 2, GR[2]);
  }
  for (let x = 6; x < W; x += 26 + Math.floor(rnd(x + 3) * 30)) {     // ein paar Blümchen in der Wiese
    const y = Y(178) + Math.floor(rnd(x + 7) * 8);
    const c = ['pink3', 'cream3', 'yellow3'][Math.floor(rnd(x + 9) * 3)];
    s.rect(x, y, 2, 2, c);
    s.set(x + 2, y + 2, GR[2]);
  }
}

function oberleitung(s) {
  // Draht (an der Gebäudewand verankert) zuerst, Masten davor
  s.rect(X(150), Y(146), W - X(150), 1, SL[2]);
  s.rect(X(150), Y(146) + 1, W - X(150), 1, SL[1]);
  s.rect(X(150), Y(146) - 2, 3, 6, SL[1]);                             // Wandhalter
  for (let x = 178; x < BREITE; x += 96) {
    const mx = X(x), top = Y(140), bot = Y(184);
    s.rect(mx, top, 4, bot - top, SL[2]);
    s.rect(mx, top, 1, bot - top, SL[3]);
    s.rect(mx + 3, top, 1, bot - top, SL[1]);
    for (let y = top + 10; y < bot - 6; y += 12) s.rect(mx + 1, y, 2, 1, SL[1]);  // Gitterquerstreben
    s.rect(mx - 1, top - 2, 6, 2, SL[1]);                               // Kappe
    s.rect(X(x - 6), Y(142), X(x + 2) - X(x - 6), 2, SL[2]);            // Ausleger
    s.rect(X(x - 6), Y(142) + 2, X(x + 2) - X(x - 6), 1, SL[1]);
    s.line(mx - 1, Y(146), mx - 7, Y(142) + 3, SL[1]);                  // Stütze
    s.line(mx - 1, Y(146) + 1, mx - 7, Y(142) + 4, SL[1]);
    s.rect(X(x - 6) + 1, Y(142) + 3, 3, Y(146) - Y(142) - 3, 'cream3');  // Isolator
    s.rect(X(x - 6) + 3, Y(142) + 3, 1, Y(146) - Y(142) - 3, 'cream1');
    s.rect(mx - 2, bot - 3, 8, 3, ST[3]);                               // Fundament
    s.rect(mx - 2, bot - 3, 8, 1, ST[4]);
  }
}

// ------------------------------------------------------------------ Bahnhofsgebäude

function gebaeude(s) {
  const x0 = X(4), x1 = X(150), y0 = Y(116), y1 = Y(190);
  // Wand
  s.part((p) => {
    p.rect(x0, y0, x1 - x0, y1 - y0, 'wallOut');
    p.rect(x0, y0, 2, y1 - y0, 'sand3');                                 // Licht von links
    p.rect(x1 - 4, y0, 4, y1 - y0, 'wallOutDark');                       // Schattenseite
    p.rect(x0, y0, x1 - x0, 3, 'wallOutDark');                           // Schatten unter der Traufe
    p.rect(x0, Y(133) + 2, x1 - x0 - 4, 3, 'wallOutDark');               // Schatten unter dem Vordach
    // Eckquader links und rechts
    for (let k = 0, y = y0 + 4; y < Y(180) - 2; k++, y += 11) {
      const wl = k % 2 ? 9 : 14;
      for (const [qx, qw] of [[x0 + 2, wl], [x1 - 4 - wl, wl]]) {
        if (y > Y(127) && y < Y(135)) continue;                          // vom Vordach verdeckt
        p.rect(qx, y, qw, 9, 'sand3');
        p.rect(qx, y + 9, qw, 1, 'wallOutDark');
        p.rect(qx + qw - 1, y, 1, 9, 'wallOutDark');
        p.rect(qx, y, qw - 1, 1, 'sand4');
      }
    }
  }, BI[1]);
  // Sockel aus Steinquadern
  s.part((p) => {
    p.rect(x0, Y(180), x1 - x0, y1 - Y(180), ST[3]);
    p.rect(x0, Y(180), x1 - x0, 2, ST[4]);
    p.rect(x0, Y(180) + 2, x1 - x0, 1, ST[2]);
    for (let x = x0 + 22; x < x1 - 2; x += 24) p.rect(x, Y(180) + 3, 1, y1 - Y(180) - 3, ST[2]);
    p.rect(x1 - 3, Y(180) + 3, 3, y1 - Y(180) - 3, ST[2]);
  }, ST[1]);

  tuer(s);
  for (let i = 0; i < 3; i++) fenster(s, 46 + i * 34);
  schild(s);
  dach(s);
  vordach(s);
}

function tuer(s) {
  // Steinsturz mit Schlussstein über der Tür
  s.part((p) => {
    p.rect(X(10), Y(152), X(36) - X(10), 7, 'sand3');
    p.rect(X(10), Y(152), X(36) - X(10), 1, 'sand4');
    p.rect(X(10), Y(152) + 6, X(36) - X(10), 1, 'wallOutDark');
    p.rect(X(23) - 4, Y(151), 8, 9, 'sand4');
    p.rect(X(23) - 4, Y(151) + 8, 8, 1, 'wallOutDark');
    p.rect(X(23) + 3, Y(151) + 1, 1, 7, 'wallOutDark');
  }, BI[1]);
  // Flügeltür mit zwei Fenstern und Füllungen
  s.part((p) => {
    const tx = X(12), ty = Y(156), tw = X(34) - tx, th = Y(190) - ty;
    p.rect(tx, ty, tw, th, WD[1]);                                       // Zarge
    p.rect(tx, ty, tw, 1, WD[2]);
    for (const [lx, lw] of [[X(14), X(22) - X(14)], [X(24), X(32) - X(24)]]) {
      p.rect(lx, Y(158), lw, Y(190) - Y(158), WD[2]);                    // Flügel
      p.rect(lx, Y(158), lw, 1, WD[3]);
      p.rect(lx, Y(158), 1, Y(190) - Y(158), WD[3]);
      p.rect(lx + lw - 1, Y(158), 1, Y(190) - Y(158), WD[1]);
      // Füllung unten
      p.rect(lx + 3, Y(172), lw - 6, Y(187) - Y(172), WD[1]);
      p.rect(lx + 4, Y(172) + 1, lw - 8, Y(187) - Y(172) - 2, WD[2]);
      p.rect(lx + 4, Y(187) - 2, lw - 8, 1, WD[3]);
    }
    for (const wx of [16, 24]) {                                          // Scheiben (Nachtlicht: 16/24, 160, 6×9)
      p.rect(X(wx), Y(160), 12, 18, GL[2]);
      p.rect(X(wx), Y(160), 12, 2, GL[1]);
      p.rect(X(wx), Y(160), 1, 18, GL[1]);
      p.line(X(wx) + 9, Y(160) + 3, X(wx) + 3, Y(160) + 9, GL[3]);
      p.line(X(wx) + 10, Y(160) + 3, X(wx) + 4, Y(160) + 9, GL[3]);
      p.set(X(wx) + 9, Y(160) + 11, GL[4]);
    }
    p.rect(X(22), Y(158), X(24) - X(22), Y(190) - Y(158), WD[1]);         // Mittelpfosten
    p.rect(X(22), Y(158), 1, Y(190) - Y(158), WD[0]);
    p.rect(X(22) - 3, Y(174), 2, 3, 'gold2').set(X(22) - 3, Y(174), 'gold3');   // Griffe
    p.rect(X(24) + 1, Y(174), 2, 3, 'gold2').set(X(24) + 1, Y(174), 'gold3');
  }, WD[0]);
}

function fenster(s, fx) {
  s.part((p) => {
    const gx = X(fx + 2), gy = Y(138), gw = X(fx + 14) - gx, gh = Y(164) - gy;
    p.rect(X(fx), Y(136), 32, 60, BI[1]);                                // Rahmen
    p.rect(X(fx), Y(136), 32, 1, BI[2]);
    p.rect(X(fx), Y(136), 1, 60, BI[2]);
    p.rect(gx, gy, gw, gh, GL[2]);                                       // Glas
    p.rect(gx, gy, gw, 2, GL[1]);
    p.rect(gx, gy, 1, gh, GL[1]);
    const mx = gx + Math.floor(gw / 2) - 1;
    p.rect(gx, Y(150), gw, 2, BI[1]);                                    // Sprossen
    p.rect(gx, Y(150) + 2, gw, 1, GL[1]);
    p.rect(mx, gy, 2, gh, BI[1]);
    for (const [px0, py0] of [[gx + 3, gy + 9], [gx + 3, Y(150) + 12], [mx + 4, gy + 9], [mx + 4, Y(150) + 12]]) {
      p.line(px0, py0, px0 + 6, py0 - 6, GL[3]);                         // Spiegelung, schräg
      p.line(px0 + 1, py0, px0 + 6, py0 - 5, GL[3]);
    }
    p.set(gx + 3, gy + 3, GL[4]);
  }, BI[0]);
  s.part((p) => {                                                        // Fensterbank
    p.rect(X(fx) - 2, Y(166), 36, 2, 'cream3');
    p.rect(X(fx) - 2, Y(166) + 2, 36, 1, 'cream1');
  }, BI[1]);
}

function schild(s) {
  s.part((p) => {
    const bx = X(48) + 1, by = Y(117) + 1, bw = X(106) - X(48) - 2, bh = Y(128) - Y(117) - 2;
    p.rrect(bx, by, bw, bh, BL[2], 2);
    p.rect(bx + 2, by, bw - 4, 1, BL[3]);
    p.rect(bx, by + 2, 1, bh - 4, BL[3]);
    p.rect(bx + 2, by + bh - 1, bw - 4, 1, BL[1]);
    p.rect(bx + bw - 1, by + 2, 1, bh - 4, BL[1]);
    p.set(bx + 3, by + 1, BL[4]);
    // Zugbild statt Schrift: Lok mit rundem Bug, drei Fenstern, Rädern und Lämpchen
    const W1 = 'white', zx = X(60), zy = Y(120);
    p.rrect(zx + 6, zy, 48, 10, W1, 2);                                  // Wagenkasten
    p.rrect(zx, zy + 2, 12, 8, W1, 3);                                   // Bug
    for (const wx of [66, 72, 78]) p.rect(X(wx), zy + 2, 8, 4, BL[2]);
    p.rect(zx + 2, zy + 4, 3, 2, BL[2]);                                  // Bugfenster
    p.rect(zx + 6, zy + 7, 48, 1, BL[3]);                                 // Zierstreifen
    p.set(zx + 1, zy + 7, 'yellow2').set(zx + 2, zy + 7, 'yellow2');      // Lampe
    for (const rx of [X(66) + 1, X(72) + 2, X(80) + 2, X(86)]) {           // Räder
      p.rect(rx, zy + 11, 3, 2, W1);
      p.set(rx + 1, zy + 13, W1);
    }
  }, BL[0]);
  // kleiner Schatten unter dem Schild auf der Wand
  s.rect(X(48) + 1, Y(128), X(106) - X(48) - 1, 1, 'wallOutDark');
}

function dach(s) {
  s.part((p) => {
    const pts = [[40, 86], [26, 91], [14, 97], [5, 103], [1, 110], [153, 110], [149, 103], [140, 97], [128, 91], [114, 86]];
    p.poly(pts.map(([x, y]) => [X(x), Y(y)]), RF[2]);
    p.bevel(RF[2], { light: RF[3], dark: RF[1] });
    // Ziegelreihen: Fuge, versetzte Stoßfugen, Licht oben links an jedem Ziegel
    for (let r = 0, y = Y(86) + 5; y < Y(110) - 1; r++, y += 7) {
      for (let x = 0; x < W; x++) if (p.get(x, y) === RF[2]) p.set(x, y, RF[1]);
      for (let x = X(0) + (r % 2 ? 6 : 0); x < X(154); x += 12) {
        for (let k = 1; k <= 5; k++) if (p.get(x, y + k) === RF[2]) p.set(x, y + k, RF[1]);
        if (p.get(x + 1, y + 1) === RF[2]) p.set(x + 1, y + 1, RF[3]);
        if (p.get(x + 2, y + 1) === RF[2]) p.set(x + 2, y + 1, RF[3]);
      }
    }
    for (let x = 0; x < W; x++) for (let y = Y(86); y < Y(86) + 3; y++) if (p.get(x, y) === RF[2] || p.get(x, y) === RF[1]) p.set(x, y, RF[3]);
    // Traufe (vorn, dunkler) mit Dachrinne
    p.rect(X(0), Y(110), X(154) - X(0), Y(116) - Y(110), RF[1]);
    p.rect(X(0), Y(110), X(154) - X(0), 2, RF[2]);
    for (let x = X(0) + 3; x < X(154) - 2; x += 6) p.rect(x, Y(110) + 4, 3, 2, RF[2]);
    p.rect(X(0), Y(116) - 2, X(154) - X(0), 2, SL[2]);
    p.rect(X(0), Y(116) - 2, X(154) - X(0), 1, SL[3]);
  }, RF[0]);
  // Giebelfenster (rundbogig), Nachtlicht: (72, 92, 10, 6) und (74, 91, 6, 1)
  s.part((p) => {
    p.rrect(X(71), Y(90), X(83) - X(71), Y(99) - Y(90), BI[1], 3);
    p.rect(X(72), Y(92), X(82) - X(72), Y(98) - Y(92), GL[2]);
    p.rect(X(74), Y(91), X(80) - X(74), Y(92) - Y(91), GL[2]);
    p.rect(X(72), Y(92), X(82) - X(72), 1, GL[1]);
    p.rect(X(77) - 1, Y(91), 2, Y(98) - Y(91), BI[1]);
    p.rect(X(72), Y(95), X(82) - X(72), 1, BI[1]);
    p.set(X(73) + 1, Y(93), GL[4]).set(X(78) + 1, Y(93), GL[3]).set(X(79) + 1, Y(92) + 1, GL[3]);
    p.rect(X(71) + 2, Y(90), X(83) - X(71) - 4, 1, BI[2]);
  }, BI[0]);
  // Fahnenmast mit Goldknauf (die Fahne selbst ist bewegt: ort.bahnhof.fahne)
  s.rect(X(76), Y(72), 1, Y(86) - Y(72), SL[3]);
  s.rect(X(76) + 1, Y(72), 1, Y(86) - Y(72), SL[1]);
  s.rect(X(76) - 1, Y(72) - 3, 4, 3, 'gold2');
  s.set(X(76) - 1, Y(72) - 3, 'gold3');
  s.rect(X(76) - 1, Y(72) - 1, 4, 1, 'gold1');
}

function vordach(s) {
  const x0 = X(4), x1 = X(194), y0 = Y(128), y1 = Y(133);
  // Strebe unter dem überstehenden Teil: schräg von der Hauswand (x 150) zur Unterkante, der Behang deckt das obere Ende
  s.part((p) => {
    p.thickLine(X(150) + 2, Y(141), X(166), y1 + 1, 0.6, SL[2]);
    p.rect(X(150), Y(139), 2, 6, SL[2]);
    p.rect(X(150), y1, X(167) - X(150), 2, SL[2]);
  }, SL[0]);
  // Dach aus Blech
  s.part((p) => {
    p.rect(x0, y0, x1 - x0, y1 - y0, SL[2]);
    p.rect(x0, y0, x1 - x0, 2, SL[3]);
    p.rect(x0, y1 - 2, x1 - x0, 2, SL[1]);
    for (let x = x0 + 14; x < x1 - 4; x += 24) p.rect(x, y0 + 4, 2, 2, SL[3]);   // Nieten
  }, SL[0]);
  // Zackenkante (Holzbehang, hell)
  s.part((p) => {
    p.rect(x0, y1 + 1, x1 - x0, 2, 'cream3');
    for (let x = x0; x + 6 <= x1; x += 8) {
      p.poly([[x, y1 + 3], [x + 7, y1 + 3], [x + 3.5, y1 + 6]], 'cream3');
      p.set(x + 4, y1 + 4, 'cream1');
    }
  }, 'cream1');
}

// ------------------------------------------------------------------ Gleis, Bahnsteig, Mauer

function gleis(s) {
  const y0 = Y(184);
  s.rect(0, y0, W, 12, ST[2]);
  s.rect(0, y0, W, 2, ST[3]);
  for (let x = 1; x < W; x += 3 + Math.floor(rnd(x) * 4)) {              // Schottersteine
    const y = y0 + 2 + Math.floor(rnd(x + 1) * 9);
    s.rect(x, y, 2, 1, rnd(x + 2) < 0.5 ? ST[3] : ST[1]);
  }
  for (let x = 1; x < BREITE; x += 9) {                                   // Schwellen
    const sx = X(x), sy = Y(188);
    s.rect(sx, sy, 10, 4, WD[2]);
    s.rect(sx, sy, 10, 1, WD[3]);
    s.rect(sx + 9, sy + 1, 1, 3, WD[1]);
    s.rect(sx, sy + 3, 10, 1, WD[1]);
  }
  const ry = Y(186);                                                      // Schiene
  s.rect(0, ry, W, 1, SL[3]);
  s.rect(0, ry + 1, W, 1, SL[2]);
  s.rect(0, ry + 2, W, 2, SL[1]);
  for (let x = 1; x < BREITE; x += 9) s.rect(X(x) + 2, ry + 3, 6, 1, SL[0]);    // Klemmen
}

/** Mauerquader über die ganze Höhe in sprite p zeichnen (Zeilenstart y0, Fugen ST[2]). */
function quader(p, xa, xb, y0) {
  for (let r = 0, y = y0; y < H; r++, y += 10) {
    p.rect(xa, y, xb - xa, 8, ST[3]);
    p.rect(xa, y, xb - xa, 1, ST[4]);
    p.rect(xa, y + 8, xb - xa, 2, ST[2]);
    const off = r % 2 ? 12 : 0;
    for (let x = xa - 24 + off, n = 0; x < xb; x += 24, n++) {
      if (x >= xa) p.rect(x, y, 2, 8, ST[2]);
      const k = rnd(r * 97 + n);
      if (k < 0.1) p.rect(Math.max(xa, x + 3), y + 1, 19, 7, ST[4]);     // heller Stein
      else if (k > 0.9) p.rect(x + 8, y + 4, 2, 1, ST[2]);               // kleine Kerbe
    }
  }
}

function bahnsteig(s) {
  const pw = X(486);
  s.rect(0, Y(190), pw, Y(196) - Y(190), 'slab');
  s.rect(0, Y(190), pw, 2, 'cream2');
  s.rect(0, Y(192), pw, 2, 'white');                                      // weiße Kante
  for (let x = 10; x < 486; x += 16) s.rect(X(x), Y(193) + 1, 2, Y(196) - Y(193) - 1, 'slabDark');
  s.rect(0, Y(196) - 1, pw, 1, 'slabDark');
  // Mauer
  s.rect(0, Y(196), pw, 4, ST[3]);
  s.rect(0, Y(196), pw, 2, ST[2]);
  quader(s, 0, pw, Y(198));
  // Rampe rechts hinunter: Steinmauer unter einer schrägen Plattenbahn
  for (let y = Y(190); y < H; y++) for (let x = pw; x < W; x++) s.set(x, y, ST[2]);   // Schotterschulter dahinter
  for (let x = pw; x < W; x += 3) s.set(x + (x % 2), Y(190) + 2 + (x % 7), rnd(x) < 0.5 ? ST[3] : ST[1]);
  const m = new Sprite(W, H);
  quader(m, pw, W, Y(198));
  const r0 = [X(486), Y(190)], r1 = [X(511), Y(202)];
  const mask = new Sprite(W, H).poly([r0, r1, [X(511), H], [X(486), H]], 'white');
  for (let y = Y(190); y < H; y++) for (let x = pw; x < X(511); x++) if (mask.get(x, y)) s.set(x, y, m.get(x, y) || ST[3]);
  const slope = (r1[1] - r0[1]) / (r1[0] - r0[0]);
  for (let x = pw; x < X(511); x++) {
    const t = Math.round(r0[1] + (x - pw) * slope);
    s.rect(x, t, 1, 2, 'cream2').rect(x, t + 2, 1, 2, 'white').rect(x, t + 4, 1, 6, 'slab').rect(x, t + 10, 1, 2, ST[2]);
  }
  // Böschung neben der Rampe: Gras davor (die Schotterschulter liegt schon unter der Rampe)
  const g = new Sprite(W, H);
  g.poly([[X(503), H], [X(507), Y(205)], [X(511), Y(200)], [X(515), Y(196)], [W, Y(194)], [W, H]], GR[2]);
  g.ellipse(X(512), Y(200), 10, 6, GR[2]);
  for (let y = 0; y < H; y++) for (let x = X(500); x < W; x++) {
    if (g.get(x, y) !== GR[2]) continue;
    if (g.get(x, y - 1) === null || g.get(x, y - 2) === null) g.set(x, y, GR[3]);
    else if (y > Y(208) + ((x * 7) % 3)) g.set(x, y, GR[1]);
  }
  for (let x = X(504); x < W; x += 4) {                                    // Halme
    let t = 0;
    while (t < H && g.get(x, t) === null) t++;
    if (t < H) g.set(x, t - 1, GR[3]).set(x + 1, t - 2, GR[3]);
  }
  s.blit(g);
}

function kuebel(s) {
  for (const [kx, bl] of [[134, RAMPS.pink], [452, RAMPS.yellow]]) {
    s.part((p) => {                                                        // Pflanze mit Blüten
      p.ellipse(X(kx + 5), Y(180), 9, 5, GN[2]);
      p.circle(X(kx + 2), Y(179.5), 4, GN[2]);
      p.circle(X(kx + 8), Y(180), 4, GN[2]);
      p.shadeShape(GN[2], GN, { depth: 2, highlight: 1 });
      p.set(X(kx + 3), Y(178), GN[4]).set(X(kx + 3) + 1, Y(178), GN[4]);
      for (const [fx, fy] of [[kx + 2, 178], [kx + 5, 177], [kx + 7.5, 179]]) {
        const cx = X(fx) + 1, cy = Y(fy) + 1;
        p.set(cx, cy - 1, bl[2]).set(cx - 1, cy, bl[2]).set(cx + 1, cy, bl[1]).set(cx, cy + 1, bl[1]);
        p.set(cx, cy, bl === RAMPS.pink ? 'yellow3' : 'orange2');
        p.set(cx - 1, cy - 1, bl[3]);
      }
    }, 'auto');
    s.part((p) => {                                                        // Holzkübel
      const bx = X(kx), by = Y(183), bw = 20, bh = Y(190) - by;
      p.rect(bx, by + 1, bw, bh - 1, WD[1]);
      p.rect(bx - 1, by, bw + 2, 3, WD[3]);
      p.rect(bx - 1, by + 2, bw + 2, 1, WD[2]);
      p.rect(bx, by + 3, 1, bh - 3, WD[2]);
      for (const sx of [bx + 7, bx + 13]) p.rect(sx, by + 4, 1, bh - 5, WD[0]);
      p.rect(bx + 1, by + bh - 1, bw - 2, 1, WD[0]);
    }, WD[0]);
  }
}

// ------------------------------------------------------------------ Teile: Fahne, Taube, Nachtlicht

function fahne(n) {
  // Zwei Streifen (rot, gelb), 3 + 3 HD-px hoch; jede Spalte wellt um dy. n = 0 Welle hinten oben, n = 1 vorn oben.
  const s = new Sprite(16, 12);
  const len = n === 0 ? 14 : 13;
  const wave = (c) => Math.round(Math.sin(c * 0.55 + (n ? Math.PI : 0)) * Math.min(1, c / 4) * 1.2);
  for (let c = 0; c < len; c++) {
    const dy = wave(c), slope = wave(c + 1) - dy;
    const top = 2 + dy, tail = c >= len - 2 ? 1 : 0;
    const red = slope > 0 ? RAMPS.red[1] : slope < 0 ? RAMPS.red[3] : RAMPS.red[2];
    const yel = slope > 0 ? RAMPS.yellow[1] : slope < 0 ? RAMPS.yellow[3] : RAMPS.yellow[2];
    s.rect(c, top + tail, 1, 3 - tail, red);
    s.rect(c, top + 3, 1, 3 - tail, yel);
    s.set(c, top + 5 - tail, slope > 0 ? RAMPS.yellow[1] : yel);
  }
  s.rect(0, 2, 3, 1, RAMPS.red[3]);
  return s;
}

function taube(pick) {
  const s = new Sprite(14, 10);
  const G = SL, D = SL;
  s.part((p) => {
    p.ellipse(6, 6, 4, 2.5, G[3]);                                         // Körper
    p.rect(1, 5, 3, 2, D[2]);                                              // Schwanz
    p.rect(4, 5, 5, 1, D[3]).rect(4, 6, 5, 1, D[2]);                       // Flügel
    p.set(5, 4, G[4]).set(6, 4, G[4]);
    if (pick) {
      p.rect(9, 6, 3, 3, G[3]).set(10, 7, 'eye').set(12, 8, 'orange2');   // Kopf unten am Boden
      p.set(9, 7, 'teal3');
    } else {
      p.rect(9, 1, 3, 4, G[3]).set(10, 2, 'eye').set(12, 3, 'orange2');   // Kopf oben
      p.set(9, 4, 'teal3').set(10, 4, 'lilac3');
    }
  }, D[1]);
  s.set(5, 9, 'orange1').set(8, 9, 'orange1');                            // Füßchen
  return s;
}

function licht() {
  // Ausschnitt x 16..130, y 91..169 (logisch); nur Glas, warm, Licht oben links
  const ox = 16, oy = 91;
  const s = new Sprite(X(130) - X(16), (169 - oy) * 2);
  const L = RAMPS.lamp;
  const lx = (x) => X(x) - X(ox), ly = (y) => (y - oy) * 2;
  const scheibe = (x, y, w, h) => {
    s.rect(x, y, w, h, L[2]);
    s.rect(x, y, w, 1, L[1]);
    s.rect(x, y, 1, h, L[1]);
    if (w > 6 && h > 8) s.line(x + w - 4, y + 3, x + 3, y + Math.min(h - 3, w - 4), L[3]);
  };
  for (let i = 0; i < 3; i++) {
    const fx = 46 + i * 34, gx = lx(fx + 2), gw = 24, mx = gx + 11;
    scheibe(gx, ly(138), 11, ly(150) - ly(138));
    scheibe(mx + 2, ly(138), gw - 13, ly(150) - ly(138));
    scheibe(gx, ly(150) + 2, 11, ly(164) - ly(150) - 2);
    scheibe(mx + 2, ly(150) + 2, gw - 13, ly(164) - ly(150) - 2);
  }
  for (const wx of [16, 24]) scheibe(lx(wx), ly(160), 12, 18);
  // Giebelfenster mit Kreuzsprosse
  s.rect(lx(72), ly(92), 20, 12, L[2]);
  s.rect(lx(74), ly(91), 12, 2, L[2]);
  s.rect(lx(72), ly(92), 20, 1, L[1]);
  s.rect(lx(77) - 1, ly(91), 2, 14, null);
  s.rect(lx(72), ly(95), 20, 1, null);
  s.set(lx(73) + 1, ly(93), L[4]);
  return s;
}

// ------------------------------------------------------------------ Zusammenbau

function kulisse() {
  const s = new Sprite(W, H);
  huegel(s);
  fernHaeuser(s);
  wiese(s);
  oberleitung(s);
  gebaeude(s);
  gleis(s);
  bahnsteig(s);
  kuebel(s);
  return s;
}

const ort = kulisse();
const sheet = new SheetBuilder('ort-bahnhof');
sheet.add('ort.bahnhof', ort, { logical: [BREITE, MAX_H] });
sheet.add('ort.bahnhof.fahne.0', fahne(0), { tag: 'ort.bahnhof.fahne', duration: 667, pivot: { x: 0, y: 2 } });
sheet.add('ort.bahnhof.fahne.1', fahne(1), { tag: 'ort.bahnhof.fahne', duration: 667, pivot: { x: 0, y: 2 } });
sheet.add('ort.bahnhof.taube', taube(false), { pivot: { x: 2, y: 10 } });
sheet.add('ort.bahnhof.taube.pick', taube(true), { pivot: { x: 2, y: 10 } });
sheet.add('ort.bahnhof.licht', licht(), { pivot: { x: 0, y: 0 } });
sheet.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) vorschau();

/** Prüfbilder nach %TEMP%/puppenstube-pixel/: Tag und Nacht mit Himmel, Fahne, Taube, Licht; dazu Ausschnitte 2×. */
async function vorschau() {
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { mix, NIGHT, NIGHT_ALPHA } = await import('../../../../tools/pixel/lib.mjs');
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const himmel = (top, bot) => {
    const b = new Sprite(W, H);
    for (let y = 0; y < H; y++) b.rect(0, y, W, 1, mix(top, bot, Math.min(1, y / (H * 0.7))));
    return b;
  };
  const tag = himmel('#8fd3ff', '#d4f1ff');
  tag.blit(ort);
  tag.blit(fahne(0), X(77), Y(73) - 2);
  tag.blit(taube(false), X(60) - 2, Y(128) - 10);
  tag.blit(taube(true).flipX(), X(110) - 12 + 8, Y(128) - 10);
  const nacht = himmel('#141838', '#323a74');
  nacht.blit(ort.night(NIGHT_ALPHA * 1.6, NIGHT));
  nacht.blit(fahne(1).night(NIGHT_ALPHA * 1.6, NIGHT), X(77), Y(73) - 2);
  nacht.blit(licht(), X(16), Y(91));
  tag.toPNG(join(dir, 'ort-bahnhof-tag.png'));
  nacht.toPNG(join(dir, 'ort-bahnhof-nacht.png'));
  tag.crop(0, 140, 520, 388).toPNG(join(dir, 'ort-bahnhof-tag-links.png'), 2);
  tag.crop(520, 140, 520, 388).toPNG(join(dir, 'ort-bahnhof-tag-rechts.png'), 2);
  nacht.crop(0, 140, 520, 388).toPNG(join(dir, 'ort-bahnhof-nacht-links.png'), 2);
  const teile = new Sprite(120, 30);
  teile.blit(fahne(0), 2, 2).blit(fahne(1), 22, 2).blit(taube(false), 42, 2).blit(taube(true), 62, 2);
  teile.toPNG(join(dir, 'ort-bahnhof-teile.png'), 8, '#d4f1ff');
  console.log(`Vorschau: ${dir}\\ort-bahnhof-*.png`);
}
