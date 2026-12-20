// Ortsbild „Kita & Schule“ (Ort 'kita', 44-kita/20-ort.js) in HD: 2 × 660 × 264 logisch = 1320 × 528 Sprite-px.
// Start: node src/packs/44-kita/art-src/ort-kita.mjs [--vorschau]   → ../art/ort-kita.png + .json
//
// Frame-Name → Herkunft (20-ort.js)
//   ort.kita                 backdrop(): Boden/Gras (Thema gras/boden), Weg, ferne Hecke, Dach mit Bauklotz-Schild
//                            (Thema dach), vier Tapeten (ROOMS: Garderobe Tupfen, Gruppenraum Streifen, Ruheraum
//                            Sterne, Schulzimmer Karos) mit Fußleisten, Fundament und Boden, Außen- und Innenwände mit
//                            Durchgängen (INNER, BL-4, BR-4), offene Türflügel links/rechts, Zaun, Baum (Thema laub).
//                            Himmel durchsichtig (sky: true). Statisch, keine Nachtfassung nötig.
//   ort.kita.fenster         backdropDyn() bei Tag: Fenster 18×16 logisch an WINDOWS[i], y = FLOOR-40
//                            (Glas, weißes Kreuz, Glanzpunkt), mit Fensterbank; Slice-Pivot = logische Ecke unten links.
//   ort.kita.fenster.nacht   backdropDyn() nachts (daylight < 0.5): Nachtglas mit warmem Sternpunkt.
// Nicht hier: Laterne-Schein (render-Hook, Code), Möbel/Dinge (Objektblatt des Packs, anderer Agent).
//
// Koordinaten: logisch (x, y) → Sprite (2x, 2(y + TOP)), TOP = 48 (Bereich über y = 0, nur auf 4:3 sichtbar).
// Themenflächen (02 §4.13) stehen in den Rampen GRAS/LAUB/BODEN/DACH unten. Sobald tools/pixel KEY-Rampen hat
// (plan/04 §3.3), hier gegen KEY.gras/laub/boden/dach tauschen; sonst nutzt nichts im Bild diese Rampen-Mitten.
import { Sprite, RAMPS } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// ---------------------------------------------------------------- Maße (wie 20-ort.js)
const W = 660, FLOOR = 190, CEIL = 126, BL = 36, BR = 480, DOOR_H = 34, TOP = 48, MAX_H = 264;
const INNER = [104, 292, 360];
const ROOMS = [
  { x0: 40, x1: 104, pattern: 'dots' },      // Garderobe
  { x0: 108, x1: 292, pattern: 'stripes' },  // Gruppenraum
  { x0: 296, x1: 360, pattern: 'stars' },    // Ruheraum
  { x0: 364, x1: 476, pattern: 'grid' },     // Schulzimmer
];
const X = (lx) => 2 * lx;
const Y = (ly) => 2 * (ly + TOP);

// ---------------------------------------------------------------- Farben (nur PAL/RAMPS)
const GRAS = RAMPS.grass, LAUB = RAMPS.green, BODEN = RAMPS.soil, DACH = RAMPS.roof;   // Themen
const WOOD = RAMPS.wood, BIRCH = RAMPS.birch, WALNUT = RAMPS.walnut, STONE = RAMPS.stone;
const CREAM = RAMPS.cream, TEAL = RAMPS.teal, GLASS = RAMPS.glass, NIGHTR = RAMPS.night, LAMP = RAMPS.lamp;
// Tapeten: [Grund, Muster/Schatten, Muster-Licht]
const PAPER = [
  ['orange4', 'orange3', 'sand4'],           // Garderobe: Pfirsich mit Tupfen
  ['green4', 'leaf4', 'green4'],             // Gruppenraum: hellgrün gestreift
  ['lavender3', 'lavender2', 'lavender4'],   // Ruheraum: Lavendel mit Sternchen
  ['glass3', 'blue4', 'glass4'],             // Schulzimmer: hellblau kariert (Rechenheft)
];
const HEDGE = ['green4', 'leaf4'];            // ferne Hecke (heute HILL = grassLight + Weiß), ohne Umriss

// ---------------------------------------------------------------- Helfer
/** Kleines Teil mit eigenem Umriss zeichnen und aufkleben (statt part() über das ganze Bild). */
function piece(s, x, y, w, h, fn, outline = null) {
  const p = new Sprite(w, h);
  fn(p);
  if (outline) p.outline(outline);
  s.blit(p, x, y);
}

const ICON = {
  heart: ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'],
  star: ['...x...', '..xxx..', 'xxxxxxx', '.xxxxx.', '.xx.xx.', '.x...x.'],
  ball: ['..xxx..', '.xxxxx.', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..'],
  tri: ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx'],
  diamond: ['...x...', '..xxx..', '.xxxxx.', '..xxx..', '...x...'],
};
const STAR_W = ['...x...', '..xxx..', 'xxxxxxx', '.xxxxx.', '.xx.xx.'];

/** Bauklotz: Kiste mit farbigem Umriss, eingelassenem Feld und erhabenem Zeichen. */
function block(s, x, y, w, h, ramp, icon) {
  piece(s, x, y, w, h, (p) => {
    p.box(0, 0, w, h, ramp, { r: 1 });
    // eingelassenes Feld
    p.rect(3, 3, w - 6, 1, ramp[1]).rect(3, 3, 1, h - 6, ramp[1]);
    p.rect(3, h - 4, w - 6, 1, ramp[3]).rect(w - 4, 3, 1, h - 6, ramp[3]);
    // Zeichen mit Schatten unten rechts
    const rows = ICON[icon], iw = rows[0].length, ih = rows.length;
    const ix = Math.floor((w - iw) / 2), iy = Math.floor((h - ih) / 2);
    p.ascii(rows, { x: ramp[1] }, ix + 1, iy + 1);
    p.ascii(rows, { x: ramp[4] }, ix, iy);
  });
}

// Die Treppen verbinden die freien Bodenstellen neben der Garderobe und der
// Turnmatte mit den Absätzen neben der Lesehöhle und dem Weichboden.
function spielraeume(s) {
  const y = Y(46), gy = Y(116), c = [RAMPS.pink, RAMPS.orange, RAMPS.yellow, RAMPS.teal, RAMPS.blue, RAMPS.lilac];
  for (const [a, b, tapete, saum] of [[40,155,'sand4','orange3'], [159,296,'lavender4','lavender3'], [300,476,'glass4','teal3']]) {
    const x = X(a), w = X(b - a);
    s.rect(x,y,w,gy-y,tapete).rect(x,y,w,4,saum);
    for (let i = 0; i < 7; i++) for (let j = x + 7 + (i % 2) * 11; j < x + w - 5; j += 23) {
      s.set(j,y + 14 + i*16,saum).set(j+1,y+14+i*16,saum);
    }
    s.rect(x,gy-7,w,7,BIRCH[2]).rect(x,gy-7,w,1,BIRCH[0]);
    for (let i = 0; i < 13; i++) {
      const sx = x + 7 + Math.round((w-14)*i/12), sy = y+6+Math.round(13*Math.sin(i*Math.PI/12));
      s.line(sx,y+3,sx,sy,'cream2');
      s.ellipse(sx,sy,4,5,c[i%6][2]).rect(sx-2,sy-2,2,2,c[i%6][4]);
    }
  }
  for (const a of [36,155,296,476]) {
    const x = X(a), h = (a === 36 || a === 476) ? 140 : 72;
    s.rect(x,y,8,gy-y,CREAM[1]).box(x,y,8,h,CREAM);
    s.box(x-1,y+h-5,10,5,BIRCH);
  }
  // Baldachin und Bücherregal über dem Lesesofa, Kissen vor dem Fenster.
  const cx = X(78);
  s.poly([[X(43),Y(81)],[cx,Y(54)],[X(113),Y(81)]],'pink3');
  for (let i = 0; i < 7; i++) {
    const x = X(43) + 20*i;
    if (i%2) s.poly([[x,Y(81)],[cx,Y(54)],[x+20,Y(81)]],'red4');
    s.ellipse(x+10,Y(81),10,5,i%2 ? 'red3' : 'pink2');
  }
  s.ascii(STAR_W,{x:'yellow2'},cx-3,Y(58));
  s.box(X(47),Y(65),37,24,BIRCH,{r:2});
  for (let i = 0; i < 6; i++) {
    const x = X(47)+4+5*i, h = 12+(i*3)%7;
    s.rect(x,Y(75)-h,4,h,c[i][2]).rect(x,Y(75)-h+3,4,1,CREAM[3]);
  }
  s.ellipse(X(126),gy-3,36,7,'pink2').ellipse(X(126),gy-4,32,5,'pink3');
  // Gepolsterte Bänke und gerahmte Plakate im kleinen Theater.
  for (const a of [175,280]) {
    const x = X(a);
    s.box(x-18,Y(68),36,44,WOOD,{r:2}).rect(x-15,Y(68)+3,30,38,'cream4');
    s.ellipse(x,Y(77),11,11,'yellow3');
    s.ascii(ICON[a===175 ? 'heart' : 'star'],{x:'red2'},x-3,Y(76));
    for (let j=0; j<3; j++) s.rect(x-9,Y(85)+3*j,18,1,'orange2');
  }
  for (const a of [190,266]) s.ellipse(X(a),gy-2,18,5,'lilac2').ellipse(X(a),gy-4,16,4,'lilac3');
  s.ellipse(X(227),gy-2,118,5,'pink3');
  // Zwei Holzringe und ein Sternenbogen über den Turnmatten.
  for (const lx of [345,363]) {
    const x = X(lx);
    s.rect(x-1,y,3,44,WOOD[1]).ellipse(x,y+47,9,10,WOOD[1]).ellipse(x,y+47,7,8,WOOD[3]).ellipse(x,y+47,5,6,'glass4');
  }
  for (let i = 0; i < 6; i++) {
    const x = X(396)+i*14, sy = Y(76)-Math.round(12*Math.sin(i*Math.PI/5));
    s.ascii(STAR_W,{x:c[i][2]},x,sy);
  }
  for (const a of [320,367,421,454]) s.ellipse(X(a),gy-1,39,4,'teal3');
  s.box(X(BL),gy,X(BR-BL),13,WOOD).rect(X(BL)+1,gy+2,X(BR-BL)-2,2,BIRCH[3]);
  // Treppenwangen, Stufen und griffiges Holzgeländer.
  for (const [oben, unten] of [[146,104], [388,430]]) {
    for (let i = 0; i < 15; i++) {
      const sx = X(oben)+Math.sign(unten-oben)*6*i-5, sy = gy+Math.round(i*148/15);
      s.box(sx,sy,14,10,BIRCH).rect(sx+1,sy+1,12,2,CREAM[3]);
      if (i%3===0) s.rect(sx+4,sy-22,3,22,WOOD[1]);
    }
    for (let i=0;i<5;i++) s.line(X(oben)-1,gy-25+i,X(unten),Y(FLOOR)-25+i,TEAL[i]);
  }
}

// ---------------------------------------------------------------- Ortsbild
function ortKita() {
  const s = new Sprite(X(W), 2 * MAX_H);
  const gy = Y(FLOOR);                                    // 476: Bodenlinie (Füße)

  // --- Erde und Gras (Themen boden/gras)
  s.rect(0, gy, s.w, s.h - gy, BODEN[2]);
  s.rect(0, gy, s.w, 1, GRAS[3]);
  s.rect(0, gy + 1, s.w, 7, GRAS[2]);
  s.rect(0, gy + 8, s.w, 4, GRAS[1]);
  s.dither(0, gy + 12, s.w, 2, GRAS[1], { phase: 1 });
  s.dither(0, gy + 14, s.w, 1, BODEN[1]);
  for (let x = 2; x < W; x += 9) {
    if ((x * 13) % 5 === 0) {                             // Steinchen in der Erde
      const px = X(x + 2), py = Y(FLOOR + 10 + ((x * 3) % 9));
      s.rrect(px, py, 6, 4, BODEN[1], 1).rect(px + 1, py, 3, 1, BODEN[3]).set(px, py + 1, BODEN[3]);
    }
    if ((x * 7) % 4 === 1) s.rect(X(x + 5), Y(FLOOR + 17 + (x % 5)), 2, 1, BODEN[3]);   // Krümel
  }

  // --- ferne Hecke hinter dem Hof (Kulisse, ohne Umriss)
  {
    const x0 = X(BR), top = Y(FLOOR - 16);
    s.rect(x0 + 6, top + 8, s.w - x0 - 6, gy - top - 8, HEDGE[0]);
    for (let i = 0, cx = x0 + 8; cx < s.w + 12; i++, cx += 22) s.ellipse(cx, top + 8, 12, 7 + (i % 2), HEDGE[0]);
    for (let i = 0, cx = x0 + 18; cx < s.w; i++, cx += 22) {   // Blätterbögen
      s.rect(cx - 2, top + 12 + (i % 3) * 3, 4, 1, HEDGE[1]).set(cx - 3, top + 11 + (i % 3) * 3, HEDGE[1]);
    }
    s.dither(x0 + 4, gy - 6, s.w - x0 - 4, 2, HEDGE[1], { phase: 0, only: HEDGE[0] });
    s.rect(x0 + 4, gy - 4, s.w - x0 - 4, 4, HEDGE[1]);
  }

  // --- Weg zum Eingang (Trittsteine)
  for (let x = 2; x < BL - 2; x += 8) {
    piece(s, X(x) - 1, gy - 2, 14, 7, (p) => {
      p.rrect(1, 1, 12, 5, STONE[2], 1);
      p.rect(2, 1, 10, 1, STONE[3]).set(2, 1, STONE[4]);
      p.rect(2, 5, 10, 1, STONE[1]).rect(12, 2, 1, 3, STONE[1]);
    }, STONE[1]);
  }

  // --- Dach (Thema dach) mit Paneelfugen
  {
    const x0 = X(BL - 6), y0 = Y(46 - 12), w = X(BR - BL + 12), h = 16;
    s.box(x0, y0, w, h, DACH, { r: 1, light: 2, dark: 2 });
    for (let x = x0 + 22; x < x0 + w - 12; x += 24) s.rect(x, y0 + 3, 1, h - 5, DACH[1]).rect(x + 1, y0 + 3, 1, h - 5, DACH[3]);
    s.rect(x0 + 4, y0 + 1, 3, 1, DACH[4]);
  }
  // Deckenplatte (Sims) unter dem Dach
  {
    const x0 = X(BL), y0 = Y(46 - 4), w = X(BR - BL);
    s.rect(x0, y0, w, 8, 'slab');
    s.rect(x0, y0, w, 1, CREAM[3]);
    s.rect(x0, y0 + 6, w, 2, 'slabDark');
    for (let x = x0 + 4; x < x0 + w - 4; x += 10) s.rect(x, y0 + 4, 5, 2, 'slabDark');   // Zahnfries
  }
  // Schild aus Bauklötzen auf dem Dach
  {
    const sx = 236, CEIL = 46;
    block(s, X(sx), Y(CEIL - 24), 25, 24, RAMPS.red, 'heart');
    block(s, X(sx + 12), Y(CEIL - 24), 25, 24, RAMPS.yellow, 'star');
    block(s, X(sx + 24), Y(CEIL - 24), 24, 24, RAMPS.blue, 'ball');
    block(s, X(sx + 6), Y(CEIL - 34), 25, 21, RAMPS.teal, 'tri');
    block(s, X(sx + 18), Y(CEIL - 34), 24, 21, RAMPS.orange, 'diamond');
    const L = RAMPS.lilac;                                    // Dachstein obenauf
    piece(s, X(sx + 15) - 1, Y(CEIL - 38) - 3, 16, 13, (p) => {
      p.poly([[1, 11], [15, 11], [8, 1]], L[2]);
      p.poly([[8, 1], [8, 11], [15, 11]], L[1]);
      p.rect(7, 3, 1, 2, L[4]).rect(5, 6, 2, 1, L[3]);
    }, L[0]);
  }

  // --- Tapeten mit Deckenschatten und Fußleiste
  ROOMS.forEach((r, i) => {
    const [base, pat, hi] = PAPER[i];
    const lx0 = i === 0 ? BL : r.x0;                        // Spalt BL..x0 der Garderobe schließen
    const x0 = X(lx0), x1 = X(r.x1), y0 = Y(CEIL), y1 = Y(FLOOR);
    const w = x1 - x0, h = y1 - y0;
    s.rect(x0, y0, w, h, base);
    const lw = r.x1 - r.x0, lh = FLOOR - CEIL;
    if (r.pattern === 'dots') {
      for (let y = CEIL + 5; y < CEIL + lh - 6; y += 9) {
        for (let x = r.x0 + ((y - CEIL) % 18 ? 7 : 3); x < r.x0 + lw - 2; x += 10) {
          s.rrect(X(x), Y(y), 4, 4, pat, 1).set(X(x) + 1, Y(y) + 1, hi);
        }
      }
    } else if (r.pattern === 'stripes') {
      for (let x = r.x0 + 3; x < r.x0 + lw; x += 9) {
        s.rect(X(x) + 1, y0, 3, h, pat);
        s.rect(X(x) + 6, y0, 1, h, pat);                    // feine Begleitlinie
      }
    } else if (r.pattern === 'stars') {
      for (let y = CEIL + 6; y < CEIL + lh - 8; y += 13) {
        for (let x = r.x0 + ((y - CEIL) % 26 ? 11 : 4); x < r.x0 + lw - 3; x += 15) {
          s.ascii(STAR_W, { x: pat }, X(x) - 1, Y(y));
          s.set(X(x) + 2, Y(y) + 2, hi);
        }
        // kleine Punkte zwischen den Sternen
        for (let x = r.x0 + ((y - CEIL) % 26 ? 4 : 11); x < r.x0 + lw - 3; x += 15) s.rect(X(x) + 2, Y(y) + 2, 2, 2, pat);
      }
    } else {
      for (let y = CEIL + 8; y < CEIL + lh - 4; y += 10) s.rect(x0, Y(y), w, 2, pat);
      for (let x = r.x0 + 6; x < r.x0 + lw; x += 12) s.rect(X(x), y0, 2, Y(FLOOR - 4) - y0, pat);
      for (let y = CEIL + 8; y < CEIL + lh - 4; y += 10) {   // Kreuzungspunkte etwas heller
        for (let x = r.x0 + 6; x < r.x0 + lw; x += 12) s.set(X(x), Y(y), hi);
      }
    }
    // Schatten unter der Decke
    s.rect(x0, y0, w, 1, pat);
    s.dither(x0, y0 + 1, w, 1, pat);
    // Fußleiste (Holz)
    s.rect(x0, y1 - 7, w, 1, BIRCH[1]);
    s.rect(x0, y1 - 6, w, 1, BIRCH[3]);
    s.rect(x0, y1 - 5, w, 4, BIRCH[2]);
    s.rect(x0, y1 - 1, w, 1, BIRCH[1]);
  });

  // --- Fundament und Fußboden
  {
    const fx0 = X(BL - 2), fw = X(BR - BL + 4);
    s.rect(fx0, gy, fw, 10, STONE[2]);
    s.rect(fx0, gy, fw, 1, STONE[3]);
    for (let x = fx0 + 10, k = 0; x < fx0 + fw - 4; x += 16, k++) {   // Steinfugen
      s.rect(x, gy + 5, 1, 5, STONE[1]).rect(x + 1, gy + 5, 1, 5, STONE[3]);
    }
    s.rect(fx0, gy + 9, fw, 1, STONE[1]);
    s.rect(fx0, gy + 10, fw, 2, 'inkSoft');
    s.rect(fx0, gy + 12, fw, 2, BODEN[2]);
    s.dither(fx0, gy + 12, fw, 2, BODEN[1]);                // Schatten des Fundaments auf der Erde
    // Bodendiele vorn
    const x0 = X(BL), w = X(BR - BL);
    s.rect(x0, gy, w, 1, WOOD[4]);
    s.rect(x0, gy + 1, w, 2, WOOD[3]);
    s.rect(x0, gy + 3, w, 1, WOOD[2]);
    s.rect(x0, gy + 4, w, 1, WOOD[1]);
    for (let x = x0 + 30; x < x0 + w; x += 46) s.rect(x, gy + 1, 1, 3, WOOD[2]);
  }

  // --- Wände: Durchgänge (Laibung), Wandstücke darüber, Sturz
  const yTop = Y(CEIL), yDoor = Y(FLOOR - DOOR_H);
  for (const wx of [BL - 4, BR - 4].concat(INNER)) {
    const x = X(wx);
    s.rect(x, yDoor, 8, gy - yDoor, 'slabDark');            // Laibung (heute GANG)
    s.rect(x, yDoor + 1, 8, 2, STONE[2]);                   // Schatten unter dem Sturz
    s.rect(x + 7, yDoor + 3, 1, gy - yDoor - 3, STONE[3]);
    s.rect(x, yTop, 8, yDoor - yTop, CREAM[2]);             // Wandstück
    s.rect(x, yTop, 1, yDoor - yTop, CREAM[3]);
    s.rect(x + 6, yTop, 2, yDoor - yTop, STONE[3]);         // heute WALL_D
    s.rect(x, yDoor, 8, 1, 'inkSoft');                      // Sturz
  }

  // --- offene Türflügel (links mit Fenster, rechts ohne)
  for (const [lx, win] of [[BL - 11, true], [BR + 1, false]]) {
    const x = X(lx), y = Y(FLOOR - DOOR_H + 1), w = 14, h = gy - y;
    piece(s, x, y, w, h, (p) => {
      p.box(0, 0, w, h, TEAL, { r: 1 });
      p.rect(2, 1, 1, h - 3, TEAL[3]);
      if (win) {
        p.rect(4, 9, 6, 8, TEAL[0]);
        p.rect(5, 10, 4, 6, GLASS[2]).rect(5, 10, 4, 1, GLASS[1]).set(5, 11, GLASS[4]);
      }
      // Füllung unten
      p.rect(4, 22, 7, 1, TEAL[1]).rect(4, 22, 1, 38, TEAL[1]);
      p.rect(4, 60, 7, 1, TEAL[3]).rect(10, 23, 1, 37, TEAL[3]);
    });
    const kx = win ? x + 10 : x + 2;                          // Klinke zur Mitte des Hauses hin
    s.rect(kx, Y(FLOOR - 16), 2, 2, RAMPS.gold[2]).set(kx, Y(FLOOR - 16), RAMPS.gold[4]).set(kx + 1, Y(FLOOR - 16) + 1, RAMPS.gold[1]);
  }

  // --- Zaun ums Außengelände
  {
    const fx = X(BR + 8), fw = X(W - BR - 10), oy = Y(FLOOR - 16);
    piece(s, fx - 2, oy - 2, fw + 8, gy - oy + 3, (p) => {
      const ox = 2, o = 2;                                   // Versatz im Teil
      for (const ry of [FLOOR - 11, FLOOR - 5]) {
        const yy = Y(ry) - oy + o;
        p.rect(ox, yy, fw, 2, BIRCH[2]).rect(ox, yy, fw, 1, BIRCH[3]);
      }
      for (let x = BR + 10; x < W - 2; x += 10) {
        const px = X(x) - fx + ox, top = Y(FLOOR - 14) - oy + o;
        p.rect(px, top, 4, gy - Y(FLOOR - 14), BIRCH[3]);
        p.rect(px + 1, top - 1, 2, 1, BIRCH[3]);              // Spitze
        p.rect(px, top, 1, gy - Y(FLOOR - 14), BIRCH[4]);
        p.rect(px + 3, top, 1, gy - Y(FLOOR - 14), BIRCH[2]);
      }
    }, BIRCH[1]);
  }

  // --- Baum im Hof (Thema laub, Kulisse ohne Umriss)
  {
    const tx = X(640), ty = Y(FLOOR - 48) - 24;               // Stamm reicht in die Krone (heute 4 px Lücke)
    s.thickLine(tx + 4, ty + 20, tx - 12, ty + 4, 2, WOOD[1]);    // Äste
    s.thickLine(tx + 8, ty + 16, tx + 18, ty + 2, 2, WOOD[1]);
    s.rect(tx, ty, 12, gy - ty, WOOD[1]);
    s.rect(tx, ty, 3, gy - ty, WOOD[2]);
    s.rect(tx + 10, ty, 2, gy - ty, WALNUT[1]);
    s.rect(tx - 3, gy - 4, 18, 4, WOOD[1]).rect(tx - 3, gy - 4, 3, 4, WOOD[2]).rect(tx + 13, gy - 4, 2, 4, WALNUT[1]);
    for (const [bx, by, bh] of [[tx + 5, ty + 26, 6], [tx + 7, ty + 52, 5], [tx + 4, ty + 70, 4]]) s.rect(bx, by, 1, bh, WALNUT[1]);
    // Krone: Schattenmasse unten rechts, darüber beleuchtete Ballen
    const blobs = [[1282, 342, 36, 24], [1262, 326, 20, 15], [1294, 318, 22, 14], [1250, 346, 12, 12], [1308, 340, 16, 18]];
    for (const [cx, cy, rx, ry] of blobs) s.ellipse(cx + 2, cy + 3, rx, ry, LAUB[1]);
    for (const [cx, cy, rx, ry] of blobs) s.shadeEllipse(cx, cy, rx - 2, ry - 2, LAUB, { min: 1 });
    s.dither(1240, 366, 80, 2, LAUB[1], { only: LAUB[2] });
    for (const [lx, ly] of [[1262, 312], [1290, 306], [1250, 338], [1300, 330], [1274, 350], [1306, 352], [1286, 360]]) {
      s.rect(lx, ly, 3, 1, LAUB[1]).set(lx - 1, ly - 1, LAUB[1]);   // Blattbögen
    }
    for (const [ax, ay] of [[1268, 344], [1296, 332], [1284, 356]]) {   // Äpfel
      s.circle(ax + 2, ay + 2, 2, RAMPS.red[2]);
      s.set(ax + 3, ay + 4, RAMPS.red[1]).set(ax + 4, ay + 3, RAMPS.red[1]).set(ax + 1, ay + 1, RAMPS.red[4]);
      s.set(ax + 2, ay - 1, WALNUT[1]);
    }
  }

  // --- Weiche Spielecken, Lichterkette, Regenbogen und Sterne über den Schlafmatten.
  const stoff = [RAMPS.pink, RAMPS.orange, RAMPS.yellow, RAMPS.teal, RAMPS.blue, RAMPS.lilac];
  for (let i=0; i<18; i++) {
    const x = X(110 + 10*i), y = Y(129) + Math.round(8*Math.abs(Math.sin(i*Math.PI/9)));
    const y2 = Y(129) + Math.round(8*Math.abs(Math.sin((i+1)*Math.PI/9)));
    s.line(x,y,x+20,y2,BIRCH[1]);
    for (let j=0; j<10; j++) s.rect(x+3+Math.floor(j/2),y+1+j,12-j,1,stoff[i%6][j<2?3:2]);
  }
  for (let i=0; i<6; i++) {
    const r = 30-i*4;
    for (let j=0; j<=r; j++) {
      const dx = Math.round(Math.sqrt(r*r-j*j));
      s.rect(X(157)-dx,Y(163)-j,dx*2+1,1,stoff[i][3]);
    }
  }
  for (const x of [140,167]) {
    s.ellipse(X(x),Y(164),8,4,CREAM[4]).ellipse(X(x+4),Y(162),6,5,CREAM[4]).ellipse(X(x+7),Y(164),6,3,CREAM[4]);
  }
  // Regenbogenteppich mit kurzen Fransen und Sitzkissen im Morgenkreis.
  s.ellipse(X(132),gy-3,46,9,'pink1').ellipse(X(132),gy-5,46,8,'pink3').ellipse(X(132),gy-5,41,6,'orange4');
  for (let i = 0; i < 8; i++) s.rect(X(118+i*4),gy+2,3,2,stoff[i%6][2]);
  for (let i=0; i<3; i++) s.box(X(113+i*14),gy-17,21,11,stoff[3+i],{r:4});
  // Setzkasten mit vielen kleinen Büchern über der Puppenecke.
  s.box(X(192),Y(153),44,23,BIRCH,{r:2}).rect(X(193),Y(154),40,19,WOOD[1]);
  for (let i=0; i<7; i++) {
    const x=X(194)+i*5, y=Y(155)+i%3*3;
    s.rect(x,y,5,16-i%3*3,stoff[i%6][2]).rect(x,y,1,16-i%3*3,stoff[i%6][3]).rect(x+1,y+3,3,2,CREAM[3]);
  }
  // Ein kleiner Halbmond, geraffte Vorhänge und ein Sternenmobile.
  s.ellipse(X(306),Y(144),13,13,'yellow3').ellipse(X(309),Y(142),11,11,'lavender3');
  s.box(X(314),Y(148),52,4,BIRCH,{r:1});
  for(const x of [X(314),X(336)]) {
    for (let i=0; i<40; i++) {
      const w=4+Math.floor(Math.abs(20-i)/5);
      s.rect(x+Math.floor((8-w)/2),Y(150)+i,w,1,'lilac2').rect(x+3,Y(150)+i,2,1,'lilac3');
    }
    s.rect(x+1,Y(160),6,3,'yellow3');
  }
  for (let j=0; j<3; j++) {
    const x=X(345+j*5), y=Y(145+j%2*8);
    s.line(x,Y(126),x,y,'cream3'); s.ascii(STAR_W,{x:'yellow2'},x-3,y);
  }
  for (let j=0; j<4; j++) {
    const x=X(366+j*7), y=Y(137+(j%2)*3);
    s.box(x,y,11,13,CREAM,{r:1}).rect(x+1,y+1,9,10,CREAM[4]);
    s.ascii(ICON[['tri','ball','diamond','heart'][j]],{x:stoff[j][2]},x+2,y+3);
  }
  spielraeume(s);
  // --- Grashalme und Blümchen draußen (vor Zaun und Stamm)
  for (let x = 2; x < W; x += 9) {
    if (x + 4 > BL - 4 && x < BR + 2) continue;               // innen deckt die Tapete die Halme
    const bx = X(x);
    s.rect(bx, gy - 2, 1, 2, GRAS[2]).rect(bx + 1, gy - 1, 1, 1, GRAS[2]);
    const tall = (x * 7) % 3 === 0 ? 4 : 3;
    s.rect(bx + 6, gy - tall, 1, tall, GRAS[3]).rect(bx + 7, gy - 2, 1, 2, GRAS[1]).rect(bx + 5, gy - 1, 1, 1, GRAS[1]);
  }
  for (const [lx, c] of [[16, 'pink'], [497, 'yellow3'], [533, 'cream3'], [575, 'pink'], [619, 'lilac3'], [653, 'yellow3']]) {
    const fx = X(lx), fy = gy - 6;
    s.rect(fx + 1, fy + 3, 1, 3, GRAS[1]);
    s.set(fx + 1, fy, c).set(fx, fy + 1, c).set(fx + 2, fy + 1, c).set(fx + 1, fy + 2, c).set(fx + 1, fy + 1, 'yellow2');
  }
  return s;
}

// ---------------------------------------------------------------- Fenster (backdropDyn)
// Logisch 18×16, Sprite 40×36: 2 px Rand links/rechts für die Fensterbank, 4 px darunter.
// Pivot (2, 32) = Sprite-Pixel auf der logischen Ecke unten links (x, y + 16).
function fenster(night) {
  const s = new Sprite(40, 36);
  const ox = 2;
  // Fensterbank zuerst (eigener Umriss), der Rahmen liegt darüber
  piece(s, 0, 0, 40, 36, (p) => {
    p.rect(1, 32, 38, 2, CREAM[2]).rect(1, 32, 38, 1, CREAM[3]).set(2, 32, CREAM[4]);
  }, CREAM[0]);
  s.rect(ox, 0, 36, 32, 'inkSoft');                         // Außenrahmen (heute box mit inkSoft)
  s.rect(ox + 1, 1, 34, 30, CREAM[2]);                      // Fensterrahmen hell
  s.rect(ox + 1, 1, 34, 1, CREAM[3]).rect(ox + 1, 1, 1, 30, CREAM[3]);
  s.rect(ox + 1, 30, 34, 1, CREAM[1]).rect(ox + 34, 1, 1, 30, CREAM[1]);
  const body = night ? 'glassNight' : GLASS[2];
  const shade = night ? NIGHTR[1] : GLASS[1];
  const refl = night ? NIGHTR[3] : GLASS[3];
  // vier Scheiben, dazwischen das helle Kreuz (heute 2 px logisch breit)
  for (const [gx, gy, gw, gh] of [[3, 3, 13, 11], [20, 3, 13, 11], [3, 18, 13, 11], [20, 18, 13, 11]]) {
    s.rect(ox + gx, gy, gw, gh, body);
    s.rect(ox + gx, gy, gw, 1, shade).rect(ox + gx + gw - 1, gy + 1, 1, gh - 1, shade);   // Schatten unter dem Rahmen
    s.line(ox + gx + 2, gy + 6, ox + gx + 6, gy + 2, refl);                               // Spiegelung
    s.line(ox + gx + 4, gy + 8, ox + gx + 9, gy + 3, refl);
  }
  if (night) {
    s.sparkle(ox + 8, 6, LAMP[2], 1, LAMP[1]);              // warmer Sternpunkt (heute lightWarm)
    s.set(ox + 27, 22, LAMP[3]);
  } else {
    s.sparkle(ox + 6, 6, GLASS[4], 1);
  }
  return s;
}

// ---------------------------------------------------------------- Blatt schreiben
const sheet = new SheetBuilder('ort-kita');
sheet.add('ort.kita', ortKita(), { logical: [W, MAX_H] });
sheet.add('ort.kita.fenster', fenster(false), { pivot: { x: 2, y: 32 } });
sheet.add('ort.kita.fenster.nacht', fenster(true), { pivot: { x: 2, y: 32 } });
sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 1, cols: 1, night: true });
