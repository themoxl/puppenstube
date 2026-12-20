// Ortsbild 'zuhause' (Grundhaus) in HD: Garten, Haus mit Dach, Tapeten, Böden, Treppe, Wände, Türen.
// Start: node src/packs/00-grundhaus/art-src/ort-zuhause.mjs [--vorschau]
// Schreibt art/ort-zuhause.png + .json (plan/04 §2.2, §7). Nur Grafik, kein Einbau in die Laufzeit.
//
// Bestand (Frame-Name → Herkunft in src/packs/00-grundhaus/30-haus.js):
//   ort.zuhause                  L.backdrop: drawGround (Erde, Grasstreifen, Halme, Steinchen), drawHouse (Dach mit
//                                Ziegelreihen und First, Schornstein, Giebelfenster, Traufe, Decken-/Bodenplatten,
//                                Tapeten je Zimmer W.ROOMS: tiles/plain/stripes/diamonds/dots/stars, Fußleiste,
//                                Boden wood/tile, Fundament, Treppe mit Geländer, Wände mit Türöffnungen und
//                                Türrahmen, Außenkontur), drawDoors (Haustür rot, Gartentür grün, geschlossen).
//                                Größe 2·L.width × 2·PS.MAX_H = 1108 × 528; logisch y = −48 (TOP) liegt auf Zeile 0,
//                                y = 0 auf Zeile 96. Himmel durchsichtig (L.sky). Offene Innentüröffnungen (heute
//                                durchsichtig, man sah den Himmel) sind jetzt Glastüren wie im HD-Muster.
//   ort.zuhause.tuer.zu          drawDoors: Haustür (rechte Außenwand EG, x 372–376, y 158–190), 8 × 64
//   ort.zuhause.tuer.offen       neu (plan/04 §7): Öffnung + nach außen geklappter Flügel, 28 × 68
//   ort.zuhause.gartentuer.zu    drawDoors: Gartentür (linke Außenwand EG, x 40–44, y 158–190), 8 × 64
//   ort.zuhause.gartentuer.offen neu: gespiegelt, Flügel nach links außen, 28 × 68
//   Anker der Türteile (Slice = Frame-Name, Pivot): das Sprite-Pixel, das auf die untere linke Ecke der
//   Türöffnung fällt, also (HOUSE_R − 4, FLOOR_Y[0]) bzw. (HOUSE_L, FLOOR_Y[0]) logisch.
//   ort.zuhause.rauch.klein/mittel/gross  Rauchwölkchen (6×5, 8×6, 10×8 logisch), Pivot = Mitte. Bewegung,
//                                Größe nach Alter und Durchsichtigkeit macht backdropDyn (drawSmoke, 30-haus.js).
// Nicht als Bild (bleibt Code): Bewegung des Rauchs (backdropDyn, halbdurchsichtig), Nacht
// (drawNight/L.night null: Standard-Abdunklung, kein eigenes Nachtbild nötig), Hotspots, Laufwege.
// Themenflächen (PS.Theme gras/grasDunkel/grasHell/boden/dach): Gras nur mit RAMPS.grass, Erde nur mit
// RAMPS.soil, Dach/Traufe/First nur mit RAMPS.roof (Mitte = PS.C-Farbe). Diese drei Rampen kommen sonst
// nirgends im Bild vor, der Kern kann sie also als Schlüsselrampen umfärben (plan/04 §3.3, §5.6).
// Tapetenfarben: nächste Palettentöne zu W.ROOMS (paper/paper2), Wohnzimmer-Mint gibt es in PAL nicht → teal4 mit hellen water4-Streifen.
import { Sprite, RAMPS, C } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// ---------------------------------------------------------------- Geometrie (aus 30-haus.js / 00-basis.js)
const WORLD_W = 554, MAX_H = 264, TOP = 48;
const HOUSE_L = 40, HOUSE_R = 376;
const FLOOR_Y = [190, 120], CEIL_Y = [126, 56];
const ROOF_BASE = 50, ROOF_TOP = 6, GROUND_Y = 190;
const STAIR = { bottomX: 142, topX: 186 };
const COLS = [[44, 132], [136, 192], [196, 296], [300, 372]];
const WALLS = [[40, 44], [132, 136], [192, 196], [296, 300], [372, 376]];
const DOOR_H = 32;

// logisch → HD-Pixel im Ortsbild
const X = (x) => Math.round(2 * x);
const Y = (y) => Math.round(2 * (y + TOP));
const SW = 2 * WORLD_W, SH = 2 * MAX_H;

const GRASS = RAMPS.grass, SOIL = RAMPS.soil, ROOF = RAMPS.roof;   // Themenrampen
const STONE = RAMPS.stone, BRICK = RAMPS.brick, WOOD = RAMPS.wood, BIRCH = RAMPS.birch;
const CREAM = RAMPS.cream, GLASS = RAMPS.glass;

// Zimmer: Palettentöne für Tapete (p), Muster (p2), Licht im Muster (p3) und Boden
const ROOMS = [
  { id: 'kueche', level: 0, col: 0, pattern: 'tiles', floor: 'tile', p: 'hairBlond4', p2: 'gold3', p3: 'yellow4', sh: 'sand2', rail: 'sand1' },
  { id: 'treppe0', level: 0, col: 1, pattern: 'plain', floor: 'wood', p: 'birch4', p2: 'birch3' },
  { id: 'wohnen', level: 0, col: 2, pattern: 'stripes', floor: 'wood', p: 'teal4', p2: 'water4', p3: 'teal4' },
  { id: 'flur', level: 0, col: 3, pattern: 'diamonds', floor: 'wood', p: 'blue4', p2: 'sky2', p3: 'sky1' },
  { id: 'eltern', level: 1, col: 0, pattern: 'dots', floor: 'wood', p: 'lavender3', p2: 'lavender2', p3: 'lavender4' },
  { id: 'treppe1', level: 1, col: 1, pattern: 'plain', floor: 'wood', p: 'birch4', p2: 'birch3' },
  { id: 'kinder', level: 1, col: 2, pattern: 'stars', floor: 'wood', p: 'pink4', p2: 'pink3', p3: 'cream3' },
  { id: 'bad', level: 1, col: 3, pattern: 'tiles', floor: 'tile', p: 'teal4', p2: 'water3', p3: 'water4', sh: 'tileDark', rail: 'teal3' },
].map((r) => ({ ...r, x0: X(COLS[r.col][0]), x1: X(COLS[r.col][1]), y0: Y(CEIL_Y[r.level]), y1: Y(FLOOR_Y[r.level]) }));

// ---------------------------------------------------------------- Garten
function drawGround(s) {
  const y = Y(GROUND_Y);                         // 476
  s.rect(0, y, SW, SH - y, SOIL[2]);
  // Grasstreifen: oben hell, unten dunkler mit kleinen Zacken in die Erde
  s.rect(0, y, SW, 8, GRASS[2]);
  s.rect(0, y, SW, 1, GRASS[3]);
  s.rect(0, y + 8, SW, 4, GRASS[1]);
  s.dither(0, y + 14, SW, 1, SOIL[1], { only: SOIL[2] });          // weicher Übergang Gras → Erde
  for (let x = 0; x < SW; x += 2) {
    const k = (x * 7) % 11;
    if (k < 4) s.set(x, y + 12, GRASS[1]);
    if (k === 0) s.set(x + 1, y + 12, GRASS[1]).set(x, y + 13, GRASS[1]);
    if (k === 5 || k === 9) s.set(x, y + 7, GRASS[1]);         // Schatten im Gras
    if (k === 2) s.set(x, y + 2, GRASS[3]);
  }
  // Grashalme und Steinchen an den Stellen von heute (alle 6 logische px)
  for (let lx = 0; lx < WORLD_W; lx += 6) {
    const h = (lx * 7) % 3;
    const bx = X(lx + 1);
    const tall = h > 1 ? 4 : 2;
    s.rect(bx, y - tall, 1, tall, GRASS[2]).set(bx + 1, y - 1, GRASS[1]);
    s.set(bx, y - tall, GRASS[3]);
    const cx = X(lx + 3);
    s.rect(cx, y - 2, 1, 2, GRASS[3]).set(cx, y - 3, GRASS[4]);
    if ((lx * 13) % 5 === 0) {                  // Erdklumpen
      const ex = X(lx + 2), ey = Y(GROUND_Y + 10 + ((lx * 3) % 9));
      s.rrect(ex, ey, 6, 4, SOIL[1], 1).rect(ex + 1, ey, 3, 1, SOIL[3]);
    }
    if ((lx * 11) % 7 === 0) {                  // Steinchen
      const px = X(lx), py = Y(GROUND_Y + 16 + ((lx * 5) % 6));
      s.rrect(px, py, 4, 4, STONE[2], 1).set(px + 1, py, STONE[4]).set(px, py + 1, STONE[3])
        .rect(px + 1, py + 3, 3, 1, STONE[1]).set(px + 3, py + 2, STONE[1]);
    }
  }
}

// ---------------------------------------------------------------- Dach, Schornstein, Giebelfenster, Traufe
const MID = X((HOUSE_L + HOUSE_R) / 2);          // 416
const FULL = (HOUSE_R - HOUSE_L) / 2 + 10;      // 178 logisch
function roofHalf(yHd) {                         // halbe Dachbreite (HD) in Zeile yHd
  const y = yHd / 2 - TOP;
  const t = Math.min(1, Math.max(0, (y - ROOF_TOP) / (ROOF_BASE - ROOF_TOP)));
  return 2 * (14 + t * (FULL - 14));
}

function drawChimney(s) {
  const x = X(HOUSE_R - 70), y = Y(8), w = 28, h = Y(34) - Y(8);   // 612, 112, 28 × 52
  s.part((p) => {
    p.rect(x, y, w, h, BRICK[2]);
    for (let r = 0, yy = y + 4; yy < y + h; yy += 7, r++) {
      p.rect(x, yy, w, 1, BRICK[1]);
      p.rect(x, yy + 1, w, 1, BRICK[3]);
      for (let xx = x + (r % 2 ? 4 : 11); xx < x + w; xx += 14) p.rect(xx, yy + 1, 1, 6, BRICK[1]).set(xx + 1, yy + 1, BRICK[4]);
    }
    p.rect(x, y, 2, h, BRICK[3]).rect(x + w - 2, y, 2, h, BRICK[1]);
  }, BRICK);
  // Kappe (heute Tinte mit dunklem Ziegelrot)
  s.part((p) => {
    p.rect(X(HOUSE_R - 72) + 1, Y(6) + 1, 34, 6, BRICK[1]);
    p.rect(X(HOUSE_R - 72) + 1, Y(6) + 1, 34, 1, BRICK[3]);
    p.rect(X(HOUSE_R - 72) + 1, Y(6) + 2, 2, 4, BRICK[2]);
    p.rect(X(HOUSE_R - 72) + 1, Y(6) + 6, 34, 1, BRICK[0]);
  }, BRICK);
}

function drawRoof(s) {
  const y0 = Y(ROOF_TOP), y1 = Y(ROOF_BASE) + 2;
  s.part((p) => {
    for (let y = y0; y < y1; y++) {
      const half = roofHalf(y);
      p.rect(Math.round(MID - half), y, Math.round(2 * half), 1, ROOF[2]);
    }
    // Ziegelreihen: 8 HD-px hoch (heute 4 logische), Ziegel 14 breit, versetzt
    for (let r = 0, ry = y0; ry < y1; ry += 8, r++) {
      const half = roofHalf(ry + 7);
      const xa = Math.round(MID - half), xb = Math.round(MID + half);
      const off = r % 2 ? 7 : 0;
      for (let tx = MID - 7 * 60 + off; tx < xb; tx += 14) {
        // eine Ziegelzunge: Licht oben, Fuge rechts, runde Unterkante
        for (let j = 0; j < 8; j++) {
          const yy = ry + j;
          for (let i = 0; i < 14; i++) {
            const xx = tx + i;
            if (xx < xa || xx >= xb || p.get(xx, yy) === null) continue;
            let c = ROOF[2];
            if (j === 0) c = i >= 2 && i <= 9 ? ROOF[3] : ROOF[2];
            if (i === 13) c = ROOF[1];
            if (j === 7) c = i >= 2 && i <= 11 ? ROOF[1] : ROOF[0];
            if (j === 6 && (i === 0 || i === 12)) c = ROOF[1];
            if (j === 1 && i === 2 && (r + Math.floor(tx / 14)) % 5 === 0) c = ROOF[4];   // Glanz auf manchen Ziegeln
            p.set(xx, yy, c);
          }
        }
      }
    }
  }, ROOF);
  // First (heute 28 × 2 Tinte)
  s.part((p) => {
    p.rrect(X(208 - 15), Y(ROOF_TOP) - 4, 60, 6, ROOF[1], 2);
    p.rect(X(208 - 15) + 2, Y(ROOF_TOP) - 4, 56, 1, ROOF[3]);
    p.rect(X(208 - 15) + 2, Y(ROOF_TOP) - 3, 6, 1, ROOF[4]);
  }, ROOF);
}

function drawGableWindow(s) {
  const x = X(208 - 7), y = Y(24), w = 28, h = 28;     // heute box(201, 24, 14, 14) + Kreuz
  s.part((p) => {
    p.rect(x, y, w, h, CREAM[2]);
    p.rect(x, y, w, 1, CREAM[3]).rect(x, y, 1, h, CREAM[3]).rect(x, y + h - 1, w, 1, CREAM[1]).rect(x + w - 1, y, 1, h, CREAM[1]);
    // vier Scheiben
    for (const [gx, gy] of [[x + 3, y + 3], [x + 16, y + 3], [x + 3, y + 16], [x + 16, y + 16]]) {
      p.rect(gx, gy, 9, 9, GLASS[2]);
      p.rect(gx, gy, 9, 1, GLASS[1]).rect(gx, gy, 1, 9, GLASS[1]);           // Laibung oben/links im Schatten
      p.rect(gx + 3, gy + 2, 1, 1, GLASS[4]).rect(gx + 2, gy + 3, 1, 1, GLASS[4]).set(gx + 4, gy + 2, GLASS[3]).set(gx + 2, gy + 4, GLASS[3]);
      p.rect(gx + 1, gy + 8, 8, 1, GLASS[3]);
    }
    p.set(x + 6, y + 6, 'glint');
  }, RAMPS.walnut);
}

function drawEave(s) {
  const x = X(HOUSE_L - 8), y = Y(ROOF_BASE), w = X(HOUSE_R + 8) - x;   // 64, 196, 704 × 6
  s.part((p) => {
    p.rect(x + 1, y + 1, w - 2, 4, ROOF[1]);
    p.rect(x + 1, y + 1, w - 2, 1, ROOF[2]);
    p.rect(x + 1, y + 4, w - 2, 1, ROOF[0]);
  }, ROOF);
}

// ---------------------------------------------------------------- Platten, Zimmer, Böden
function drawSlabs(s) {
  const x = X(HOUSE_L), w = X(HOUSE_R) - x;
  // Decke unter der Traufe (heute 53–56)
  const t = Y(ROOF_BASE + 3);
  s.rect(x, t, w, 6, 'slab').rect(x, t, w, 1, 'slabDark').rect(x, t + 1, w, 1, CREAM[3]).rect(x, t + 5, w, 1, 'slabDark');
  // Boden/Decke zwischen den Geschossen (heute 120–126)
  const m = Y(FLOOR_Y[1]);
  s.rect(x, m, w, 12, 'slab');
  s.rect(x, m, w, 1, 'slabDark').rect(x, m + 6, w, 1, CREAM[3]).rect(x, m + 11, w, 1, 'slabDark');
  for (let xx = x + 9; xx < x + w; xx += 24) s.rect(xx, m + 8, 2, 1, CREAM[1]);
}

function drawWallpaper(s, r) {
  const { x0, x1, y0, y1 } = r;
  const w = x1 - x0, h = y1 - y0 - 6;           // die letzten 6 Zeilen: Boden hinten (heute „Fußleiste“)
  s.rect(x0, y0, w, h, r.p);
  s.rect(x0, y0, w, 1, r.p2);                     // weicher Übergang unter der Decke
  s.dither(x0, y0 + 1, w, 1, r.p2, { only: r.p });
  switch (r.pattern) {
    case 'stripes':                               // heute alle 8 px ein 3 px breiter Streifen
      for (let x = x0 + 4; x < x1; x += 16) {
        s.rect(x, y0 + 2, 6, h - 2, r.p2);
        s.rect(x + 2, y0 + 2, 1, h - 2, r.p3);      // feine helle Linie im Streifen
      }
      break;
    case 'dots':                                  // 2×2-Tupfen alle 8 px → runde 4×4-Tupfen
      for (let y = y0 + 8; y + 4 < y0 + h; y += 16) for (let x = x0 + 4; x + 4 <= x1; x += 16) {
        s.rrect(x, y, 4, 4, r.p2, 1).set(x + 1, y + 1, r.p3);
      }
      break;
    case 'stars':                                 // kleine Plus-Sterne (heute 3×3)
      for (let y = y0 + 10; y < y0 + h - 8; y += 22) for (let x = x0 + 8; x < x1 - 4; x += 26) {
        s.rect(x + 2, y, 2, 6, r.p2).rect(x, y + 2, 6, 2, r.p2).set(x + 2, y + 2, r.p3);
      }
      break;
    case 'diamonds':                              // kleine Rauten (heute 3×3)
      for (let y = y0 + 6; y + 6 < y0 + h; y += 20) for (let x = x0 + 6; x + 6 <= x1; x += 20) {
        s.rect(x + 2, y, 2, 1, r.p2).rect(x + 1, y + 1, 4, 1, r.p2).rect(x, y + 2, 6, 2, r.p2)
          .rect(x + 1, y + 4, 4, 1, r.p2).rect(x + 2, y + 5, 2, 1, r.p2).set(x + 2, y + 1, r.p3);
      }
      break;
    case 'tiles': {                               // Fliesen ab 45 % Höhe, 12 × 12, versetzt
      const ty = y0 + 2 * Math.floor(64 * 0.45);
      s.rect(x0, ty - 3, w, 1, r.p3).rect(x0, ty - 2, w, 2, r.rail);
      for (let row = 0, y = ty; y < y0 + h; y += 12, row++) {
        const off = row % 2 ? 0 : 6;
        s.rect(x0, y, w, 1, r.p2);
        for (let x = x0 - 12 + off; x < x1; x += 12) {
          if (x >= x0) s.rect(x, y, 1, Math.min(12, y0 + h - y), r.p2);
          for (let i = Math.max(x0, x + 1); i < Math.min(x1, x + 12); i++) {
            if (y + 1 < y0 + h) s.set(i, y + 1, r.p3);
          }
          if (x + 1 >= x0 && x + 1 < x1) s.rect(x + 1, y + 1, 1, Math.min(11, y0 + h - y - 1), r.p3);
          // Schattenkante unten/rechts jeder Fliese (Licht oben links)
          if (y + 11 < y0 + h) for (let i = Math.max(x0, x + 2); i < Math.min(x1, x + 12); i++) s.set(i, y + 11, r.sh);
          if (x + 11 >= x0 && x + 11 < x1) s.rect(x + 11, y + 2, 1, Math.max(0, Math.min(9, y0 + h - y - 2)), r.sh);
          if (((x - x0) / 12 + row) % 3 === 1 && x + 4 < x1 && y + 4 < y0 + h && x + 3 >= x0) {
            s.set(x + 3, y + 3, 'glint').set(x + 4, y + 3, r.p3).set(x + 3, y + 4, r.p3);   // Glanz auf jeder dritten Fliese
          }
        }
      }
      break;
    }
    default:                                      // plain: Zierleiste 6 px über dem Boden
      s.rect(x0, y1 - 18, w, 2, r.p2).rect(x0, y1 - 16, w, 1, r.p);
  }
  // Boden hinten (6 Zeilen), mit Dielen bzw. Fliesen
  const fy = y1 - 6;
  if (r.floor === 'wood') {
    s.rect(x0, fy, w, 6, BIRCH[2]).rect(x0, fy, w, 1, BIRCH[1]).rect(x0, fy + 3, w, 1, BIRCH[1]);
    for (let x = x0 + 9; x < x1; x += 23) {
      s.rect(x, fy + 1, 1, 2, BIRCH[1]).rect(x + 11, fy + 4, 1, 2, BIRCH[1]);
      s.rect(x + 3, fy + 1, 4, 1, BIRCH[3]).rect(Math.min(x + 14, x1 - 5), fy + 4, 5, 1, BIRCH[3]);
    }
  } else {
    const t = r.id === 'bad' ? ['tile', 'tileDark', 'porcelain1'] : [STONE[4], STONE[3], STONE[2]];
    s.rect(x0, fy, w, 6, t[1]).rect(x0, fy, w, 1, t[2]);
    for (let x = x0 + 6; x < x1; x += 12) s.rect(x, fy + 1, 1, 5, t[0]);
  }
}

function drawFloorFront(s, r) {                   // Vorderkante des Bodens im Obergeschoss (heute 3 px)
  if (r.level !== 1) return;                     // im EG liegt das Fundament darüber (wie heute)
  const { x0, x1, y1 } = r, w = x1 - x0;
  if (r.floor === 'tile') {
    s.rect(x0, y1, w, 6, 'tileDark').rect(x0, y1, w, 1, 'tile').rect(x0, y1 + 5, w, 1, 'porcelain1');
    for (let x = x0; x < x1; x += 10) s.rect(x, y1 + 1, 1, 4, 'tile');
  } else {
    s.rect(x0, y1, w, 6, WOOD[2]).rect(x0, y1, w, 1, WOOD[4]).rect(x0, y1 + 1, w, 1, WOOD[3]).rect(x0, y1 + 5, w, 1, WOOD[1]);
    for (let x = x0 + 6; x < x1; x += 22) {
      s.rect(x, y1 + 2, 1, 3, WOOD[1]).set(x + 1, y1 + 2, WOOD[3]);
      s.rect(Math.min(x + 9, x1 - 4), y1 + 3, 4, 1, WOOD[3]);
    }
  }
}

function drawFoundation(s) {
  const x = X(HOUSE_L - 2), w = X(HOUSE_R + 2) - x, y = Y(FLOOR_Y[0]);   // 76, 476, 680 × 12
  s.rect(x, y, w, 12, STONE[2]);
  s.rect(x, y, w, 1, STONE[4]).rect(x, y + 1, w, 1, STONE[3]).rect(x, y + 11, w, 1, STONE[1]);
  // Steinquader (heute alle 9 px eine Fuge): Fuge dunkel, rechts daneben Licht, unten Schatten
  for (let xx = X(HOUSE_L); xx < X(HOUSE_R); xx += 18) {
    s.rect(xx, y + 2, 1, 9, STONE[1]).rect(xx + 1, y + 2, 1, 8, STONE[3]);
    s.rect(xx + 2, y + 10, 16, 1, STONE[1]);
    if ((xx / 18) % 3 === 1) s.set(xx + 4, y + 4, STONE[4]).set(xx + 5, y + 4, STONE[3]);
  }
  s.rect(x, y + 12, w, 2, 'inkSoft');
}

// ---------------------------------------------------------------- Treppe
function drawStairs(s) {
  const n = 8;
  const x0 = 2 * (STAIR.bottomX - 4), x1 = 2 * (STAIR.topX + 2);
  const y0 = Y(FLOOR_Y[0]), y1 = Y(FLOOR_Y[1]);
  const stepW = (x1 - x0) / n, stepH = (y0 - y1) / n;
  s.part((p) => {
    for (let i = 0; i < n; i++) {
      const sx = Math.round(x0 + i * stepW), ex = Math.round(x0 + (i + 1) * stepW) + 2;
      const sy = Math.round(y0 - (i + 1) * stepH);
      p.rect(sx, sy, ex - sx, y0 - sy, BIRCH[2]);
      p.rect(sx, sy + 5, 1, y0 - sy - 5, BIRCH[3]);                 // Licht an der linken Stufenkante
      p.rect(sx + 1, sy + 5, 1, y0 - sy - 5, BIRCH[4]);
      p.rect(sx, sy, ex - sx, 4, WOOD[2]).rect(sx, sy, ex - sx, 1, WOOD[4]).rect(sx, sy + 1, 2, 2, WOOD[3]);
      p.rect(sx, sy + 4, ex - sx, 1, WOOD[1]);                     // Trittkante
      p.dither(sx + 2, sy + 5, ex - sx - 2, 1, BIRCH[1], { only: BIRCH[2] });
    }
  }, BIRCH);
  // Geländer: Pfosten an jeder zweiten Stufe, Handlauf
  for (let i = 0; i <= n; i += 2) {
    const sx = Math.round(x0 + i * stepW) + 4;
    const sy = Math.round(y0 - i * stepH);
    s.rect(sx, sy - 32, 2, 32, WOOD[2]).rect(sx + 1, sy - 32, 1, 32, WOOD[1]);
  }
  const ax = x0 + 4, ay = y0 - 32, bx = x1, by = y1 - 32;
  s.line(ax - 2, ay, bx - 2, by, WOOD[3]);
  s.line(ax - 1, ay, bx - 1, by, WOOD[2]);
  s.line(ax, ay, bx, by, WOOD[2]);
  s.line(ax + 1, ay, bx + 1, by, WOOD[1]);
  s.line(ax + 2, ay + 1, bx + 2, by + 1, WOOD[0]);
  s.rect(ax - 2, ay, 2, 3, WOOD[1]).rect(bx - 2, by - 1, 4, 2, WOOD[2]);   // Enden des Handlaufs
}

// ---------------------------------------------------------------- Wände, Türrahmen, Glastüren, Außentüren
function glassDoor(p, x, y, w, h) {
  p.rect(x, y, w, h, GLASS[2]);
  p.rect(x, y, 1, h, GLASS[3]).rect(x + w - 1, y, 1, h, GLASS[1]).rect(x, y, w, 2, GLASS[1]);
  for (let k = 0; k < 6; k++) p.set(x + w - 2 - k, y + 14 + k * 2, GLASS[4]).set(x + w - 2 - k, y + 15 + k * 2, GLASS[3]);
  p.set(x + 2, y + 40, GLASS[4]).set(x + 2, y + 41, GLASS[3]);
}

/** Türrahmen um die Öffnung x0..x1, oben dt. side: 'both' (Innenwand), 'in-right'/'in-left' (Außenwand: nur innen). */
function doorFrame(p, x0, x1, dt, bot, side = 'both') {
  const l = side === 'in-right' ? x0 : x0 - 2, r = side === 'in-left' ? x1 : x1 + 2;
  p.rect(l, dt - 2, r - l, 4, WOOD[3]).rect(l, dt - 2, r - l, 1, WOOD[4]).rect(l, dt + 1, r - l, 1, WOOD[1]);
  if (side !== 'in-right') p.rect(x0 - 2, dt + 2, 2, bot - dt - 2, WOOD[3]).rect(x0 - 2, dt + 2, 1, bot - dt - 2, WOOD[4]);
  if (side !== 'in-left') p.rect(x1, dt + 2, 2, bot - dt - 2, WOOD[2]).rect(x1 + 1, dt + 2, 1, bot - dt - 2, WOOD[1]);
}

/** Außentür (geschlossen) in die Öffnung x..x+8, y..y+64: kind 'haus' (rot) oder 'garten' (grün). */
function outerDoor(p, x, y, kind) {
  const R = kind === 'haus' ? RAMPS.red : RAMPS.green;
  const base = kind === 'haus' ? R[1] : R[2];
  const light = kind === 'haus' ? R[2] : R[3];
  const dark = kind === 'haus' ? R[0] : R[1];
  p.rect(x, y, 8, 64, base);
  p.rect(x, y, 8, 2, R[0]);                     // heute: Tinte oben
  p.rect(x, y + 2, 1, 62, light).rect(x + 7, y + 2, 1, 62, dark);
  p.rect(x + 2, y + 6, 4, 10, GLASS[2]).rect(x + 2, y + 6, 4, 1, GLASS[1]).set(x + 3, y + 8, GLASS[4]);   // Fensterchen
  p.rect(x + 1, y + 20, 6, 1, dark).rect(x + 1, y + 21, 6, 1, light);
  p.rect(x + 1, y + 58, 6, 1, dark);
  const kx = kind === 'haus' ? x + 2 : x + 4;   // Knauf (heute HOUSE_R − 3 bzw. HOUSE_L + 2, y + 17)
  p.rect(kx, y + 34, 2, 2, RAMPS.gold[2]).set(kx, y + 34, RAMPS.gold[4]).set(kx + 1, y + 35, RAMPS.gold[1]);
}

function drawWalls(s) {
  WALLS.forEach(([lx0, lx1], i) => {
    const outer = i === 0 || i === WALLS.length - 1;
    const x0 = X(lx0), x1 = X(lx1);
    for (let lvl = 0; lvl < 2; lvl++) {
      const top = Y(CEIL_Y[lvl]), bot = Y(FLOOR_Y[lvl]);
      const dt = bot - 2 * DOOR_H;
      const B = outer ? ['inkSoft', BIRCH[3], 'wallOut', BIRCH[4]] : ['inkSoft', BIRCH[1], BIRCH[2], BIRCH[3]];
      const full = outer && lvl === 1;
      const wallBot = full ? bot : dt;
      // Wandpfeiler: Kante, Licht links, Grund, Schatten rechts, Kante
      s.rect(x0, top, x1 - x0, wallBot - top, B[2]);
      s.rect(x0 + 1, top, 1, wallBot - top, B[3]).rect(x1 - 2, top, 1, wallBot - top, B[1]);
      s.rect(x0, top, 1, bot - top, B[0]).rect(x1 - 1, top, 1, bot - top, B[0]);
      if (full) continue;
      s.part((p) => {
        doorFrame(p, x0, x1, dt, bot, !outer ? 'both' : i === 0 ? 'in-right' : 'in-left');
        if (!outer) glassDoor(p, x0, dt + 2, x1 - x0, bot - dt - 2);
        else outerDoor(p, x0, dt, i === 0 ? 'garten' : 'haus');
      }, WOOD);
    }
  });
  // Außenkontur (heute Tinte 1 logischer px)
  const t = Y(ROOF_BASE + 3), b = Y(FLOOR_Y[0]);
  s.rect(X(HOUSE_L - 1), t, 2, b - t, 'ink').rect(X(HOUSE_R), t, 2, b - t, 'ink');
}

// ---------------------------------------------------------------- Ortsbild
function zuhause() {
  const s = new Sprite(SW, SH);
  drawGround(s);
  drawChimney(s);
  drawRoof(s);
  drawGableWindow(s);
  drawEave(s);
  drawSlabs(s);
  for (const r of ROOMS) { drawWallpaper(s, r); drawFloorFront(s, r); }
  drawFoundation(s);
  drawStairs(s);
  drawWalls(s);
  return s;
}

// ---------------------------------------------------------------- Türteile (plan/04 §7)
function doorClosed(kind) {
  const s = new Sprite(8, 64);
  outerDoor(s, 0, 0, kind);
  return s;
}

/** Offene Tür: Öffnung (Laibung hell) + Flügel nach außen geklappt. right = Flügel rechts der Öffnung. */
function doorOpen(kind, right) {
  const s = new Sprite(28, 68);
  const R = kind === 'haus' ? RAMPS.red : RAMPS.green;
  const base = kind === 'haus' ? R[1] : R[2], light = kind === 'haus' ? R[2] : R[3];
  const ox = right ? 0 : 20;                      // Öffnung 8 × 64, Unterkante auf Zeile 66
  s.rect(ox, 2, 8, 64, BIRCH[3]).rect(ox, 2, 8, 3, BIRCH[1]).rect(right ? ox + 7 : ox, 5, 1, 61, BIRCH[2]);
  s.rect(ox, 62, 8, 4, STONE[3]).rect(ox, 62, 8, 1, STONE[4]);   // Schwelle
  const hx = right ? 8 : 20;                      // Scharnierkante
  const fx = right ? 26 : 2;                      // freie Kante
  s.part((p) => {
    p.poly([[hx, 3], [fx, 1], [fx, 67], [hx, 65]], base);   // perspektivisch: freie Kante etwas größer
    const l = Math.min(hx, fx), rr = Math.max(hx, fx);
    for (let y = 0; y < 68; y++) {                 // Licht links, Schatten rechts
      if (p.get(l, y) !== null) p.set(l, y, light);
      if (p.get(rr - 1, y) !== null) p.set(rr - 1, y, R[0]);
    }
    for (let x = l + 1; x < rr - 1; x++) {         // Querleisten wie an der geschlossenen Tür
      p.set(x, 24, R[0]).set(x, 25, light).set(x, 58, R[0]);
    }
    const wx = right ? 14 : 8;
    p.rect(wx, 9, 6, 10, GLASS[2]).rect(wx, 9, 6, 1, GLASS[1]).set(wx + 1, 11, GLASS[4]);
    p.rect(right ? 21 : 5, 38, 2, 2, RAMPS.gold[2]).set(right ? 21 : 5, 38, RAMPS.gold[4]);
  }, R);
  return s;
}

// Rauchwölkchen: runde Blasen, weich (heller Umriss), unten etwas grauer, oben ein Glanzpunkt
const SMOKE = [RAMPS.porcelain[4], RAMPS.porcelain[3], RAMPS.porcelain[2], RAMPS.porcelain[1]];   // Glanz, Licht, Grund, Schatten/Umriss
function smokePuff(w, h, blobs) {
  const s = new Sprite(w, h);
  s.part((p) => {
    for (const [x, y, r] of blobs) p.circle(x, y, r, SMOKE[2]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (p.get(x, y) === null) continue;
      if (p.get(x, y + 2) === null) p.set(x, y, SMOKE[3]);
      else if (p.get(x, y - 2) === null) p.set(x, y, SMOKE[1]);
    }
    const [x, y, r] = blobs[0];
    p.set(Math.round(x - r / 2), Math.round(y - r / 2), SMOKE[0]).set(Math.round(x - r / 2) + 1, Math.round(y - r / 2), SMOKE[0]);
  }, SMOKE[3]);
  return s;
}

const sheet = new SheetBuilder('ort-zuhause');
sheet.add('ort.zuhause', zuhause(), { logical: [WORLD_W, MAX_H] });
sheet.add('ort.zuhause.tuer.zu', doorClosed('haus'), { pivot: { x: 0, y: 64 } });
sheet.add('ort.zuhause.tuer.offen', doorOpen('haus', true), { pivot: { x: 0, y: 66 } });
sheet.add('ort.zuhause.gartentuer.zu', doorClosed('garten'), { pivot: { x: 0, y: 64 } });
sheet.add('ort.zuhause.gartentuer.offen', doorOpen('garten', false), { pivot: { x: 20, y: 66 } });
sheet.add('ort.zuhause.rauch.klein', smokePuff(12, 10, [[5, 5.5, 3.5], [7.5, 4.5, 3]]), { pivot: { x: 6, y: 5 } });
sheet.add('ort.zuhause.rauch.mittel', smokePuff(16, 12, [[6, 6.5, 4.5], [10, 5, 4], [11, 7.5, 3]]), { pivot: { x: 8, y: 6 } });
sheet.add('ort.zuhause.rauch.gross', smokePuff(20, 16, [[7, 9, 5.5], [12.5, 6.5, 5.5], [14, 10, 4]]), { pivot: { x: 10, y: 8 } });
sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 1, cols: 1, night: true });
