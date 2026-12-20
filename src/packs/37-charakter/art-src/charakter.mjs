// HD-Grafik des Packs „charakter“ (plan/04 H2 Teil 1, nur Bilder, kein Einbau).
// Start: node src/packs/37-charakter/art-src/charakter.mjs [--vorschau]
// Schreibt art/charakter.png + art/charakter.json (ein Blatt, Aseprite-„hash“).
//
// Bestand (10-bild.js) → Frame-Name → Herkunft
// ---------------------------------------------------------------------------------------------
// Typen
//   charakter:sternenglas (10×13 → 20×26)
//     charakter:sternenglas                  types.sternenglas.draw, Tag, keine Sterne (g.glas = 0)
//     charakter:sternenglas.nacht            dito, night = true (Glas C.glassNight, Glanz #4a5590)
//     charakter:sternenglas.wenig.0-2        1–4 Sterne (3 gezeichnet), Funkeln (tw + i) % 5 → 3er-Takt, 667 ms
//     charakter:sternenglas.halb.0-2         5–8 Sterne (7 gezeichnet), dito
//     charakter:sternenglas.voll.0-2         9–12 Sterne (12 gezeichnet), dito
//     charakter:sternenglas.<stufe>.nacht.0-2   dieselben Stufen mit Nacht-Glas
//         (Füllstand g.glas 0–12 auf 4 Stufen gerundet, plan/04 §2.3; Tags = Name ohne .<n>)
//     charakter:sternenglas.schein.<stufe>   render „charakter:glasschein“ (NIGHT + 2): helle Sterne
//                                            für glowSprite (Glanz-Durchgang, alpha 1); der weiche
//                                            Schein (globalAlpha 0,16) bleibt Code
//     charakter:sternenglas.funkeln          s.wiggle > 0: drei Funkel-Punkte über dem Deckel
//                                            (Overlay, 24×34, Pivot {2,34} = unten links des Glases)
//   charakter:turnmatte (26×5 → 52×10)
//     charakter:turnmatte                    types.turnmatte.draw, s.wiggle <= 0.3
//     charakter:turnmatte.gedrueckt          s.wiggle > 0.3 (Matte 1 px eingedrückt)
// Symbole (ICONS 7×7 → 14×14, ≤ 5 Farben, farbiger Umriss)
//   icon.charakter:<name>                    ICONS.<name>, registriert als icons['charakter:<name>']
//     Eigenschaften: herz buch ball pinsel kreisel besen zunge teddy pfote note
//     Fähigkeiten:   topf palette trommel schuh lupe giesskanne flieger
//     Wünsche:       pfannkuchen ente freund schneemann muschel rutsche geschenk wunschstern torte
// Partikel
//   p.charakter:stern                        particles['charakter:stern'] (Salto-Stern), 7×7, Pivot Mitte
//   p.charakter:wunschstern.<farbe>          particles['charakter:wunschstern'], Farbe BUNT[seed·4]: gelb, rosa,
//                                            tuerkis, glanz (Farbnamen statt .0–3: keine Animation), 7×7, Pivot Mitte
// Oberfläche (api: Familienbuch, Stern-Anzeige, Wunschblase)
//   ui.charakter:plakette                    zeichnePlakette: runde Plakette 11×11 → 22×22 (Symbol bei +4,+4)
//   ui.charakter:kachel                      zeichneKachel: eckige Kachel 11×11 → 22×22 (Symbol bei +4,+4)
//   ui.charakter:stern.voll / .leer          zeichneStern 5×5 → 10×10
//   ui.charakter:wunschblase                 blase(): Blase 13×12 + Zipfel, Pivot {8,4} = Innenecke (x, y)
//   ui.charakter:wunschblase.funkeln         dito mit dem Wunsch-Funkeln oben rechts (1 Hz)
// Ohne eigene Frames (nichts zu zeichnen): Posen jubel/huepfen/summen/kichern/staunen/turnen (nur
// arms/bob/face/fx), selHud (setzt Symbole zusammen), Sticker (Symbole), Klänge. Keine charLayers,
// items, species, looks, faces, Orte.
import { Sprite, RAMPS, PAL, hd, contactSheet, mix } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// plan/04 §2.3: Frame-Namen tragen den Typ-Präfix („charakter:…“), Doppelpunkt erlaubt. SheetBuilder.add
// (hd/basis) prüft noch ohne „:“; Blatt prüft selbst und reicht einen Platzhalter durch.
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (!/^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '-'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}

const R = RAMPS;
const GLANZ = 'fire4';           // '#fff3b0' wie GLANZ im Pack

// ------------------------------------------------------------------------------------------
// Symbole 14×14: 12×12-Pixelkarte (Grundtöne), danach Volumen und farbiger Umriss
function icon(rows, legend, { outline = 'auto', shade = [], post = null, pre = null } = {}) {
  const s = new Sprite(14, 14);
  if (pre) pre(s);
  const oy = 1 + Math.floor((12 - rows.length) / 2);
  const ox = 1 + Math.floor((12 - Math.max(...rows.map((r) => r.length))) / 2);
  s.ascii(rows, legend, ox, oy);
  for (const [base, ramp, opts] of shade) s.shadeShape(base, ramp, { depth: 1, highlight: 1, ...(opts || {}) });
  if (outline) s.outline(outline);
  if (post) post(s, ox, oy);
  return s;
}

const ICONS = {};

// --- Eigenschaften ---
ICONS.herz = icon([
  '.bbb....bbb.',
  'bbbbb..bbbbb',
  'bbbbbbbbbbbb',
  'bbbbbbbbbbbb',
  'bbbbbbbbbbbb',
  '.bbbbbbbbbb.',
  '..bbbbbbbb..',
  '...bbbbbb...',
  '....bbbb....',
  '.....bb.....',
], { b: 'red2' }, {
  shade: [['red2', R.red]],
  post: (s, ox, oy) => s.set(ox + 1, oy + 1, 'red4').set(ox + 2, oy + 1, 'red4').set(ox + 1, oy + 2, 'red4'),
});

ICONS.buch = icon([
  '.bbbb..bbbb.',
  'bwwwwbbwwwwb',
  'bwllwbbwllwb',
  'bwwwwbbwwwwb',
  'bwlllbblllwb',
  'bwwwwbbwwwwb',
  'bwllwbbwllwb',
  'bwwwwbbwwwwb',
  'bbbbbbbbbbbb',
  '.....rr.....',
  '.....r.r....',
], { b: 'blue2', w: 'cream3', l: 'blue3', r: 'red2' }, { outline: 'blue0' });

ICONS.ball = (() => {
  const s = new Sprite(14, 14);
  s.shadeEllipse(6.5, 6.5, 5.5, 5.5, R.orange);
  s.line(2, 7, 11, 7, 'orange0');                       // Naht waagerecht
  for (const [x, y] of [[7, 2], [8, 3], [8, 4], [9, 5], [9, 6], [9, 8], [9, 9], [8, 10], [8, 11]]) s.set(x, y, 'orange0');   // Naht gebogen
  for (const [x, y] of [[4, 2], [3, 3], [3, 4], [2, 5], [2, 6]]) s.set(x, y, 'orange1');
  s.set(5, 3, 'orange4').set(4, 4, 'orange4').set(5, 4, 'orange3');
  return s.outline('orange0');
})();

ICONS.pinsel = icon([
  '.........ww.',
  '........www.',
  '.......www..',
  '......www...',
  '.....www....',
  '....ssw.....',
  '...sss......',
  '..ppss......',
  '.pppp.......',
  'ppqp........',
  'pqp.........',
  'pp..........',
], { w: 'wood2', s: 'steel2', p: 'pink2', q: 'pink4' }, { outline: 'ink' });

ICONS.kreisel = icon([
  '.....dd.....',
  '.....dd.....',
  '...pppppp...',
  '..pppppppp..',
  '.yyyyyyyyyy.',
  'yyyyyyyyyyyy',
  '.pppppppppp.',
  '..pppppppp..',
  '...pppppp...',
  '....pppp....',
  '.....pp.....',
  '.....dd.....',
], { p: 'lilac2', y: 'yellow2', d: 'lilac0' }, {
  shade: [['lilac2', R.lilac]],
  outline: 'lilac0',
});

ICONS.besen = icon([
  '.....ww.....',
  '.....ww.....',
  '.....ww.....',
  '.....ww.....',
  '.....ww.....',
  '....oooo....',
  '...yyyyyy...',
  '..yyyyyyyy..',
  '.yyyyyyyyyy.',
  'yyyyyyyyyyyy',
  'yyyyyyyyyyyy',
  'y.yy.yy.yy.y',
], { w: 'walnut2', o: 'yellow0', y: 'yellow2' }, {
  post: (s, ox, oy) => {
    for (const x of [2, 5, 8]) s.rect(ox + x, oy + 8, 1, 3, 'yellow1');
    for (const x of [4, 7]) s.rect(ox + x, oy + 7, 1, 2, 'yellow1');
  },
});

ICONS.zunge = (() => {
  const s = new Sprite(14, 14);
  s.circle(6.5, 6.5, 5.6, 'yellow2');
  s.outline('yellow0');
  s.eye(4, 4, { w: 2, h: 2 }).eye(8, 4, { w: 2, h: 2 });
  s.rect(3, 8, 8, 1, 'ink').set(2, 7, 'ink').set(11, 7, 'ink');   // breites Grinsen
  s.rect(6, 9, 3, 3, 'red3').rect(7, 12, 1, 1, 'red3');          // Zunge raus
  s.set(7, 9, 'ink');                                             // Mittelfurche
  return s;
})();

ICONS.teddy = icon([
  '.bbb....bbb.',
  '.btb....btb.',
  '.bbbbbbbbbb.',
  'bbbbbbbbbbbb',
  'bbbbbbbbbbbb',
  'bbbbbttbbbbb',
  '.bbbttttbbb.',
  '..bbbbbbbb..',
  '.bbbbttbbbb.',
  'bbbbttttbbbb',
  '.bbbttttbbb.',
  '.bbb....bbb.',
], { b: 'walnut2', t: 'walnut4' }, {
  outline: 'walnut0',
  post: (s, ox, oy) => {
    s.eye(ox + 3, oy + 3, { w: 2, h: 2 }).eye(ox + 7, oy + 3, { w: 2, h: 2 });
    s.rect(ox + 5, oy + 5, 2, 1, 'ink');                          // Nase
  },
});

ICONS.pfote = (() => {
  const s = new Sprite(14, 14);
  const b = 'walnut2';
  const ballen = [[4.5, 2.5, 1.3, 1.6], [8.5, 2.5, 1.3, 1.6], [1.8, 6, 1.1, 1.5], [11.2, 6, 1.1, 1.5], [6.5, 10, 3.3, 2.4]];
  for (const [cx, cy, rx, ry] of ballen) {
    s.part((p) => {
      p.ellipse(cx, cy, rx, ry, b);
      p.shadeShape(b, R.walnut, { depth: 1, highlight: 1 });
    }, 'walnut0');
  }
  return s;
})();

ICONS.note = icon([
  '....bbbbbbbb',
  '...bbbbbbbbb',
  '...bb....bb.',
  '...bb....bb.',
  '...bb....bb.',
  '...bb....bb.',
  '.bbbb..bbbb.',
  'bbbbb.bbbbb.',
  'bbbbb.bbbbb.',
  '.bbb...bbb..',
], { b: 'lilac1' }, {
  outline: 'lilac0',
  post: (s, ox, oy) => s.set(ox + 1, oy + 7, 'lilac3').set(ox + 7, oy + 7, 'lilac3').rect(ox + 5, oy + 0, 4, 1, 'lilac2'),
});

// --- Fähigkeiten ---
ICONS.topf = icon([
  '............',
  '............',
  '............',
  '.....dd.....',
  '.dddddddddd.',
  'rrrrrrrrrrrr',
  '.rrrrrrrrrr.',
  '.rrrrrrrrrr.',
  '.rrrrrrrrrr.',
  '.rrrrrrrrrr.',
  '..rrrrrrrr..',
], { r: 'red2', d: 'red1' }, {
  shade: [['red2', R.red]],
  outline: 'red0',
  post: (s) => {
    for (const [x, y] of [[4, 1], [5, 2], [4, 3], [8, 0], [9, 1], [8, 2]]) s.set(x, y, 'steel3');   // Dampf
  },
});

ICONS.palette = icon([
  '...wwwwww...',
  '.wwwwwwwwww.',
  'wwrrwwwwwwww',
  'wwrrwwwbbwww',
  'wwwwwwwbbwww',
  'www..wwwwwww',
  'www..wwwwwww',
  'wwwwwwwwwrrw',
  'wwwwwwwwwrrw',
  '.wwwwbbwwww.',
  '..wwwbbwww..',
], { w: 'wood3', r: 'red2', b: 'blue2' }, {
  shade: [['wood3', R.wood, { highlight: 0 }]],
  outline: 'wood0',
});

ICONS.trommel = icon([
  's..........s',
  '.s........s.',
  '..s......s..',
  '...hhhhhh...',
  '.hhhhhhhhhh.',
  'rhhhhhhhhhhr',
  'rdhhhhhhhhdr',
  'rrddddddddrr',
  'rhrrhhrrhhrr',
  'rrhhrrhhrrhr',
  'rrrrrrrrrrrr',
  '.dddddddddd.',
], { s: 'wood2', h: 'cream2', r: 'red2', d: 'red1' }, { outline: 'red0' });

ICONS.schuh = icon([
  '..bbbb......',
  '..bwwbb.....',
  '..bbwwbb....',
  '..bbbwwbbb..',
  '.bbbbbbbbbb.',
  'bbbbbbbbbbbw',
  'bbbbbbbbbwww',
  'ssssssssssss',
  '.gggggggggg.',
], { b: 'blue2', w: 'cream3', s: 'steel3', g: 'steel1' }, { outline: 'blue0' });

ICONS.lupe = (() => {
  const s = new Sprite(14, 14);
  s.thickLine(8.5, 8.5, 11.5, 11.5, 1, 'walnut2');
  s.circle(5.5, 5.5, 4.6, 'walnut2');
  s.circle(5.5, 5.5, 3.2, 'glass2');
  s.set(4, 3, 'glass4').set(3, 4, 'glass4').set(4, 4, 'glass3').set(7, 8, 'glass3').set(8, 7, 'glass3');
  return s.outline('walnut0');
})();

ICONS.giesskanne = (() => {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rect(7, 2, 5, 1, 'green2').rect(7, 2, 1, 3, 'green2').rect(11, 2, 1, 3, 'green2');   // Henkel
    p.rrect(5, 5, 8, 7, 'green2', 1);                                                       // Bauch
    p.thickLine(5.5, 8.5, 2.5, 4.5, 0.6, 'green2');                                         // Tülle
    p.rect(1, 3, 3, 2, 'green2');                                                           // Brause
    p.shadeShape('green2', R.green, { depth: 1, highlight: 1 });
  }, 'green0');
  for (const [x, y] of [[1, 7], [0, 9], [2, 10], [1, 12]]) s.set(x, y, 'blue2');           // Tropfen
  return s;
})();

ICONS.flieger = icon([
  '...........t',
  '.........ttt',
  '.......tttt.',
  '.....ttttt..',
  '...tttttfu..',
  'tttttttfuu..',
  '....uufuuu..',
  '.....fuuu...',
  '.....fuu....',
  '.....fu.....',
  '.....f......',
], { t: 'blue4', u: 'blue3', f: 'blue1' }, { outline: 'blue0' });

// --- Wünsche ---
ICONS.pfannkuchen = icon([
  '....yyyy....',
  '....yhyy....',
  '.oooooooooo.',
  'oooooooooooo',
  'kkkkkkkkkkkk',
  'oooooooooooo',
  'kkkkkkkkkkkk',
  'oooooooooooo',
  '.kkkkkkkkkk.',
], { y: 'yellow2', h: 'yellow4', o: 'wood3', k: 'wood1' }, { outline: 'wood0' });

ICONS.ente = icon([
  '......yyyy..',
  '.....yyyyyy.',
  '.....yyyyyy.',
  '.....yyyyyoo',
  '......yyyyo.',
  'y.....yyyy..',
  'yy..yyyyyyy.',
  'yyyyyyyyyyy.',
  'yyyyyyyyyyy.',
  '.yyyyyyyyyy.',
  '..yyyyyyyy..',
], { y: 'yellow2', o: 'orange2' }, {
  shade: [['yellow2', R.yellow, { highlight: 0 }]],
  outline: 'yellow0',
  post: (s, ox, oy) => {
    s.rect(ox + 8, oy + 2, 1, 2, 'ink');                          // Auge
    s.rect(ox + 3, oy + 7, 4, 1, 'yellow1').rect(ox + 4, oy + 8, 3, 1, 'yellow1');   // Flügel
  },
});

ICONS.freund = (() => {
  const s = new Sprite(14, 14);
  for (const [cx, body] of [[3.5, 'red2'], [9.5, 'blue2']]) {
    s.part((p) => {
      p.rrect(Math.round(cx) - 2, 8, 5, 5, body, 1);             // Rumpf
    }, 'ink');
    s.part((p) => {
      p.circle(cx, 4.5, 2.6, 'skinTan2');                         // Kopf
    }, 'ink');
    const hx = Math.round(cx);
    s.rect(hx - 2, 2, 4, 1, 'hairBrown2').rect(hx - 1, 2, 2, 1, 'hairBrown2');   // Haare
    s.set(hx - 2, 3, 'hairBrown2').set(hx + 1, 3, 'hairBrown2').set(hx - 1, 2, 'hairBrown2');
    s.set(hx - 1, 4, 'ink').set(hx + 1, 4, 'ink');
  }
  s.rect(6, 10, 2, 1, 'skinTan2');                                // Hand in Hand
  return s;
})();

ICONS.schneemann = (() => {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.circle(6.5, 9.5, 3.6, 'glass3');
    p.circle(6.5, 4.8, 2.6, 'glass3');
    p.shadeShape('glass3', R.glass, { depth: 1, highlight: 0 });
  }, 'glass0');
  s.rect(4, 1, 6, 1, 'charcoal2').rect(5, 0, 4, 1, 'charcoal2');   // Hut
  s.set(5, 4, 'charcoal2').set(8, 4, 'charcoal2');                 // Augen
  s.set(7, 5, 'orange2').set(8, 5, 'orange2').set(9, 6, 'orange2'); // Möhre
  s.set(6, 9, 'charcoal2').set(6, 11, 'charcoal2');                // Knöpfe
  return s;
})();

ICONS.muschel = icon([
  '...pppppp...',
  '.pppppppppp.',
  'pppppppppppp',
  'pppppppppppp',
  'pppppppppppp',
  '.pppppppppp.',
  '..pppppppp..',
  '...pppppp...',
  '..pppppppp..',
  '..pppppppp..',
], { p: 'coral3' }, {
  outline: 'coral0',
  post: (s, ox, oy) => {
    const hx = ox + 5.5, hy = oy + 8;
    for (const tx of [0.5, 3, 5.5, 8, 10.5]) {
      for (let t = 0; t <= 1; t += 0.05) {
        const x = Math.round(hx + (ox + tx - hx) * t), y = Math.round(hy + (oy + 0.5 - hy) * t);
        if (s.get(x, y) === PAL.coral3) s.set(x, y, 'coral1');
      }
    }
    s.rect(ox + 2, oy + 8, 8, 1, 'coral1');
    s.set(ox + 2, oy + 1, 'coral4').set(ox + 1, oy + 2, 'coral4');
  },
});

ICONS.rutsche = (() => {
  const s = new Sprite(14, 14);
  s.rect(1, 2, 1, 11, 'steel1').rect(4, 2, 1, 11, 'steel1');       // Leiter
  for (let y = 4; y <= 12; y += 3) s.rect(2, y, 2, 1, 'steel2');
  s.rect(1, 1, 5, 1, 'steel1');                                    // Podest
  s.part((p) => {
    const bahn = [[5.5, 2.5], [7, 4], [8.5, 7], [10, 9.5], [12, 11]];
    for (let i = 0; i + 1 < bahn.length; i++) p.thickLine(...bahn[i], ...bahn[i + 1], 1, 'red2');
    for (let i = 0; i + 1 < bahn.length; i++) p.line(bahn[i][0] - 0.5, bahn[i][1] - 1, bahn[i + 1][0] - 0.5, bahn[i + 1][1] - 1, 'red3');
  }, 'red0');
  return s;
})();

ICONS.geschenk = icon([
  '..rrr..rrr..',
  '.rr.rrrr.rr.',
  '..rrrrrrrr..',
  'bbbbbrrbbbbb',
  'bbbbbrrbbbbb',
  '.bbbbrrbbbb.',
  '.bbbbrrbbbb.',
  '.bbbbrrbbbb.',
  '.bbbbrrbbbb.',
  '.bbbbrrbbbb.',
], { r: 'red2', b: 'blue2' }, {
  shade: [['blue2', R.blue]],
  outline: 'blue0',
});

// Geburtstag (charakter-Wunsch 'geburtstag', icon 'torte', seit spielbar-3): Torte mit Kerze
ICONS.torte = icon([
  '.....y......',
  '.....o......',
  '.....c......',
  '..pppppppp..',
  '.pppppppppp.',
  '.bbbbbbbbbb.',
  '.bbbbbbbbbb.',
  '.pppppppppp.',
  '.bbbbbbbbbb.',
  '.bbbbbbbbbb.',
], { y: 'yellow3', o: 'orange2', c: 'cream2', p: 'pink2', b: 'wood3' }, {
  outline: 'wood0',
});

ICONS.wunschstern = (() => {
  const s = new Sprite(14, 14);
  s.ascii([
    '......yy......',
    '.....yyyy.....',
    '.....yyyy.....',
    '....yyyyyy....',
    'yyyyyyyyyyyyyy',
    '.yyyyyyyyyyyy.',
    '..yyyyyyyyyy..',
    '...yyyyyyyy...',
    '...yyyyyyyy...',
    '..yyyyyyyyyy..',
    '..yyyyy.yyyy..',
    '.yyyy....yyyy.',
    '.yyy......yyy.',
    '.y..........y.',
  ], { y: 'yellow2' }, 0, 0);
  s.shadeShape('yellow2', R.yellow, { depth: 1, highlight: 1 });
  s.set(6, 3, 'yellow4').set(5, 4, 'yellow4').set(6, 4, 'yellow4');
  // Umriss nach innen (14×14 ist voll): Randpixel dunkel
  const edge = [];
  for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) {
    if (!s.get(x, y)) continue;
    if (!s.get(x - 1, y) || !s.get(x + 1, y) || !s.get(x, y - 1) || !s.get(x, y + 1)) edge.push([x, y]);
  }
  for (const [x, y] of edge) s.set(x, y, 'yellow0');
  return s;
})();

// ------------------------------------------------------------------------------------------
// Sternenglas 10×13 → 20×26
const GLAS_STUFEN = { wenig: 3, halb: 7, voll: 12 };
// Sternplätze (Mitte eines kleinen Plus-Sterns), unten zuerst wie GLAS_STERNE
const STERN_PLATZ = [[5, 21], [9, 22], [13, 21], [7, 18], [11, 18], [15, 18], [3, 18],
  [5, 15], [9, 15], [13, 15], [7, 12], [11, 12]];

// Plus-Stern 3×3, Licht oben links; „hell“ = Funkeln (Mitte Glanz)
function sternchen(s, x, y, hell) {
  s.set(x, y - 1, 'yellow3').set(x - 1, y, 'yellow3').set(x + 1, y, 'yellow2').set(x, y + 1, 'yellow1');
  s.set(x, y, hell ? GLANZ : 'yellow2');
  s.set(x + 1, y + 1, 'yellow1');
}

function sternenglas({ nacht = false, n = 0, takt = -1 } = {}) {
  const s = hd(10, 13);
  // Glas (Körper mit runden Schultern)
  s.part((p) => {
    const g = nacht ? 'glassNight' : 'glass3';
    p.rrect(1, 9, 18, 16, g, 3);
    if (nacht) {
      p.rimShade('glassNight', 'night1', { dx: 1, dy: 1, depth: 2 });
      p.rect(3, 11, 1, 6, 'night3').rect(4, 10, 2, 1, 'night3');
    } else {
      p.rimShade('glass3', 'glass2', { dx: 1, dy: 1, depth: 2 });
      p.rect(2, 21, 16, 1, 'glass2');                              // Boden-Kante
      p.rect(3, 11, 1, 6, 'glass4').rect(4, 10, 2, 1, 'glass4');    // Glanz oben links
      p.set(16, 12, 'glass4');
    }
    for (let i = 0; i < n; i++) {
      const [x, y] = STERN_PLATZ[i];
      sternchen(p, x, y, takt >= 0 && i % 3 === takt);
    }
  }, 'glass0');
  // Hals (Gewinde)
  s.part((p) => {
    p.rect(4, 6, 12, 2, nacht ? 'night2' : 'glass2');
  }, 'glass0');
  // Deckel
  s.part((p) => {
    p.rrect(3, 1, 14, 4, 'red2', 1);
    p.rect(3, 1, 14, 1, 'red3').rect(4, 4, 12, 1, 'red1');
    for (let x = 5; x < 16; x += 2) p.set(x, 3, 'red1');        // Riffel
    p.set(4, 1, 'red4');
  }, 'red0');
  return s;
}

function glasSchein(n) {
  const s = hd(10, 13);
  for (let i = 0; i < n; i++) {
    const [x, y] = STERN_PLATZ[i];
    s.set(x, y - 1, 'yellow3').set(x - 1, y, 'yellow3').set(x + 1, y, 'yellow3').set(x, y + 1, 'yellow3').set(x, y, GLANZ);
  }
  s.rect(3, 11, 1, 6, 'night4');
  return s;
}

function glasFunkeln() {
  const s = new Sprite(24, 34);   // 2 px links, 8 px über dem Glas; Pivot {2, 34}
  s.sparkle(2 + 10, 3, GLANZ, 2, 'yellow2');
  s.sparkle(2 + 2, 6, 'yellow3', 1, 'yellow2');
  s.sparkle(2 + 18, 5, 'yellow3', 1, 'yellow2');
  return s;
}

// ------------------------------------------------------------------------------------------
// Turnmatte 26×5 → 52×10 (Schaumstoff, Nähte alle 7 px)
function turnmatte(gedrueckt) {
  const s = hd(26, 5);
  const top = gedrueckt ? 5 : 3;
  s.part((p) => {
    p.rrect(1, top, 50, 9 - top, 'blue2', 2);
    p.rect(2, top, 48, 1, 'blue4');                                 // Oberkante im Licht
    if (!gedrueckt) p.rect(1, top + 1, 50, 1, 'blue3');
    p.rect(2, 8, 48, 1, 'blue1');                                   // Unterkante im Schatten
    for (const x of [12, 26, 40]) {
      p.rect(x, top + 1, 1, 8 - top - 1, 'blue1');
      p.rect(x + 1, top + 1, 1, 8 - top - 1, 'blue3');
    }
    if (gedrueckt) p.rect(18, top, 16, 1, 'blue3');                 // Delle in der Mitte
  }, 'blue0');
  return s;
}

// ------------------------------------------------------------------------------------------
// Partikel
function stern() {
  const s = new Sprite(7, 7);
  s.ascii([
    '...d...',
    '.d.y.d.',
    '..yhy..',
    'dyhwhyd',
    '..yhy..',
    '.d.y.d.',
    '...d...',
  ], { d: 'yellow1', y: 'yellow2', h: 'yellow3', w: GLANZ });
  return s;
}

const BUNT = [R.yellow, R.pink, R.teal, R.lamp];
const BUNT_NAME = ['gelb', 'rosa', 'tuerkis', 'glanz'];   // Frame-Namen der Farbvarianten (10-bild.js SPR.pWunsch)
function wunschstern(i) {
  const r = BUNT[i];
  const s = new Sprite(7, 7);
  s.ascii([
    '...d...',
    '...c...',
    '..clc..',
    'dclwlcd',
    '..clc..',
    '...c...',
    '...d...',
  ], { d: i === 3 ? 'yellow2' : r[1], c: r[2], l: r[3], w: 'eyeHi' });
  return s;
}

// ------------------------------------------------------------------------------------------
// Oberfläche
function plakette() {
  const s = new Sprite(22, 22);
  s.part((p) => {
    p.circle(10.5, 10.5, 10, 'cream3');
    p.rimShade('cream3', 'cream2', { dx: 1, dy: 1, depth: 2 });
  }, 'ink');
  return s;
}

function kachel() {
  const s = new Sprite(22, 22);
  s.rrect(0, 0, 22, 22, 'ink', 2);
  s.rrect(1, 1, 20, 20, 'cream3', 1);
  s.rect(2, 20, 19, 1, 'cream2').rect(20, 2, 1, 19, 'cream2');
  return s;
}

function uiStern(voll) {
  const s = new Sprite(10, 10);
  s.ascii([
    '....oo....',
    '...oyyo...',
    '...oyyo...',
    'oooyyyyooo',
    'oyyyyyyyyo',
    '.oyyyyyyo.',
    '..oyyyyo..',
    '.oyyyyyyo.',
    '.oyyooyyo.',
    '.ooo..ooo.',
  ], voll ? { o: 'yellow0', y: 'yellow2' } : { o: 'steel2', y: 'steel3' });
  if (voll) {
    s.set(4, 1, 'yellow4').set(4, 2, 'yellow3').set(4, 3, 'yellow4').set(3, 4, 'yellow3').set(2, 4, 'yellow3');
    s.set(7, 5, 'yellow1').set(6, 6, 'yellow1').set(7, 8, 'yellow1').set(6, 7, 'yellow1');
  } else {
    s.set(4, 4, 'cream3').set(5, 4, 'cream3').set(4, 5, 'cream3').set(5, 5, 'cream3');
  }
  return s;
}

// Blase: Innenfläche logisch x..x+10, y..y+9 → HD 8..29, 4..23 (Pivot {8,4} = Punkt (x, y))
function wunschblase(funkeln) {
  const s = new Sprite(34, 32);
  s.part((p) => {
    p.rrect(8, 4, 22, 20, 'cream3', 3);
    p.rect(9, 22, 20, 1, 'cream2').rect(28, 6, 1, 16, 'cream2');
  }, 'ink');
  s.part((p) => p.circle(5, 26, 1.6, 'cream3'), 'ink');
  s.part((p) => p.rect(1, 29, 2, 2, 'cream3'), 'ink');
  if (funkeln) s.sparkle(31, 2, 'yellow3', 2, 'yellow2');
  return s;
}

// ------------------------------------------------------------------------------------------
const sheet = new Blatt('charakter');
const GLAS = 'charakter:sternenglas';
sheet.add(GLAS, sternenglas(), { logical: [10, 13] });
sheet.add(GLAS + '.nacht', sternenglas({ nacht: true }), { logical: [10, 13] });
for (const nacht of [false, true]) {
  for (const [stufe, n] of Object.entries(GLAS_STUFEN)) {
    const tag = `${GLAS}.${stufe}${nacht ? '.nacht' : ''}`;
    for (let k = 0; k < 3; k++) sheet.add(`${tag}.${k}`, sternenglas({ nacht, n, takt: k }), { tag, duration: 667, logical: [10, 13] });
  }
}
for (const [stufe, n] of Object.entries(GLAS_STUFEN)) sheet.add(`${GLAS}.schein.${stufe}`, glasSchein(n), { logical: [10, 13] });
sheet.add(GLAS + '.funkeln', glasFunkeln(), { pivot: { x: 2, y: 34 } });

sheet.add('charakter:turnmatte', turnmatte(false), { logical: [26, 5] });
sheet.add('charakter:turnmatte.gedrueckt', turnmatte(true), { logical: [26, 5] });

for (const [name, spr] of Object.entries(ICONS)) {
  const cols = spr.colours().length;
  if (cols > 5) console.warn(`Hinweis: icon.charakter:${name} hat ${cols} Farben (Ziel ≤ 5)`);
  sheet.add(`icon.charakter:${name}`, spr);
}

sheet.add('p.charakter:stern', stern(), { pivot: { x: 3, y: 3 } });
BUNT_NAME.forEach((n, i) => sheet.add(`p.charakter:wunschstern.${n}`, wunschstern(i), { pivot: { x: 3, y: 3 } }));

sheet.add('ui.charakter:plakette', plakette());
sheet.add('ui.charakter:kachel', kachel());
sheet.add('ui.charakter:stern.voll', uiStern(true));
sheet.add('ui.charakter:stern.leer', uiStern(false));
sheet.add('ui.charakter:wunschblase', wunschblase(false), { pivot: { x: 8, y: 4 } });
sheet.add('ui.charakter:wunschblase.funkeln', wunschblase(true), { pivot: { x: 8, y: 4 } });

sheet.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  sheet.preview();
  // eigene Bögen: Symbole auf Creme und Nachtblau, Glas-Stufen, UI
  const icons = Object.values(ICONS);
  contactSheet(join(dir, 'charakter-icons.png'), icons, { scale: 8, cols: 10, floor: false, bg: '#fffaf2', night: true });
  const ui = [plakette().blit(ICONS.herz, 4, 4), kachel().blit(ICONS.topf, 4, 4), uiStern(true), uiStern(false),
    wunschblase(true).blit(ICONS.pfannkuchen, 12, 6), stern(), ...[0, 1, 2, 3].map(wunschstern)];
  contactSheet(join(dir, 'charakter-ui.png'), ui, { scale: 8, cols: 5, floor: false, bg: '#f3e3cf', night: true });
  const glas = [sternenglas(), sternenglas({ n: 3, takt: 0 }), sternenglas({ n: 7, takt: 1 }), sternenglas({ n: 12, takt: 2 }),
    sternenglas({ nacht: true }), sternenglas({ nacht: true, n: 12, takt: 0 }), glasSchein(12), turnmatte(false), turnmatte(true)];
  contactSheet(join(dir, 'charakter-typen.png'), glas, { scale: 8, cols: 5, night: true });
  console.log(`Vorschau: ${dir}`);
}
