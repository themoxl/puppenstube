// Puppenstube – Grundhaus: Ort 'zuhause' (02 §4.12) mit Geometrie, Zimmern, Treppe, Hotspots haustuer/gartentuer
// und Hintergrund (Garten, Haus mit Dach, Tapeten, Treppe, Türen: PS.Art.drawGround, drawHouse, drawDoors). Spur D.
// PS.W ist ein Alias auf die Maße dieses Ortes (Konstanten + PS.W.route === L.route usw.);
// außer dem Grundhaus benutzt niemand PS.W (Vertragstest 7), alle anderen nehmen PS.Loc.get/of.
//
// Hintergrund-Zwischenspeicher (PS.Render.cached): backdrop ist unbewegt und wird je Ort einmal offscreen
// gezeichnet; den Rauch aus dem Schornstein (bewegt, hängt an S.time) malt backdropDyn in jedem Bild
// (seit R-Ende immer, Kern-Wunsch spur-C-hintergrund; das Bild ist pixelgleich, nur die Reihenfolge ist neu).
// focusX: Hausmitte, dorthin schaut die Kamera beim Start und nach dem Drehen.
// Themenfarben (PS.Theme): gras, grasDunkel, grasHell, boden, dach.
// HD (plan/04 §7, H2 Teil 2): backdropSprite 'ort.zuhause' (art/ort-zuhause.json: Garten, Haus, Tapeten, Treppe,
// geschlossene Türen; Gras/Erde/Dach in den Themenrampen, die der Kern umfärbt). backdrop bleibt, bis das Bild
// dekodiert ist (Mischbetrieb), und wird in H3 gelöscht. Der Rauch bewegt backdropDyn (Wölkchen ort.zuhause.rauch.*).
// Türen (hd-int): geschlossen im Ortsbild; geht oder reist jemand (Figur oder Tier) durch Haus- oder Gartentür,
// legt backdropDyn das Bild ort.zuhause.tuer.offen bzw. gartentuer.offen darüber (Anker = untere linke Ecke der
// Türöffnung). Der Zustand wird nur aus den Figuren abgelesen, nichts wird gespeichert.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const W = PS.W;      // Objekt aus 10-orte.js; andere Dateien haben es sich beim Laden gemerkt
  const theme = (key, fallback) => PS.Theme.get(key, fallback);

  // ---------------------------------------------------------------------------
  // Geometrie (logische Pixel). Ebene 0 = Erdgeschoss + Garten, Ebene 1 = Obergeschoss.
  Object.assign(W, {
    HOUSE_L: 40,
    HOUSE_R: 376,
    FLOOR_Y: [190, 120],     // Fußlinie je Ebene
    CEIL_Y: [126, 56],       // Unterkante der Decke je Ebene
    ROOF_BASE: 50,           // Traufe
    ROOF_TOP: 6,
    GROUND_Y: 190,
    WALK: [[6, 548], [48, 368]],   // Kernpflege: Garten bis 554 (Garagenstreifen x 504–550)
    STAIR: { bottomX: 142, topX: 186 },   // unten links (Ebene 0) → oben rechts (Ebene 1)
    // Innenräume je Spalte (x0..x1), Wände dazwischen 4 px
    COLS: [[44, 132], [136, 192], [196, 296], [300, 372]],
    WALLS: [[40, 44], [132, 136], [192, 196], [296, 300], [372, 376]],
    DOOR_H: 32,              // Höhe der Türöffnungen in Innenwänden
  });

  // Zimmer: Tapete und Boden je Raum; Licht per Deckenlampe/Stehlampe.
  W.ROOMS = [
    { id: 'kueche', level: 0, col: 0, paper: '#fff0b8', paper2: '#ffe48a', pattern: 'tiles', floor: 'tile' },
    { id: 'treppe0', level: 0, col: 1, paper: '#f3e3cf', paper2: '#e8d2b6', pattern: 'plain', floor: 'wood' },
    { id: 'wohnen', level: 0, col: 2, paper: '#c4e8cd', paper2: '#aedbb9', pattern: 'stripes', floor: 'wood' },
    { id: 'flur', level: 0, col: 3, paper: '#d3e6f6', paper2: '#bcd6ee', pattern: 'diamonds', floor: 'wood' },
    { id: 'eltern', level: 1, col: 0, paper: '#ddd0f2', paper2: '#cbb9ea', pattern: 'dots', floor: 'wood' },
    { id: 'treppe1', level: 1, col: 1, paper: '#f3e3cf', paper2: '#e8d2b6', pattern: 'plain', floor: 'wood' },
    { id: 'kinder', level: 1, col: 2, paper: '#ffd6e0', paper2: '#ffbfd0', pattern: 'stars', floor: 'wood' },
    { id: 'bad', level: 1, col: 3, paper: '#bff0f0', paper2: '#a3e3e4', pattern: 'tiles', floor: 'tile' },
  ];
  W.ROOMS.forEach((r) => {
    r.x0 = W.COLS[r.col][0];
    r.x1 = W.COLS[r.col][1];
    r.y0 = W.CEIL_Y[r.level];
    r.y1 = W.FLOOR_Y[r.level];
  });

  const insideHouse = (x) => x >= W.HOUSE_L && x <= W.HOUSE_R;

  // Wo landet etwas, das bei (x, y) losgelassen wird?
  function landing(x, y) {
    let level = 0;
    if (insideHouse(x) && y <= W.FLOOR_Y[1] + 3) level = 1;
    const [a, b] = W.WALK[level];
    return { level, x: U.clamp(x, a, b) };
  }

  // Boden-Tipp (Hintergrund): wohin geht die ausgewählte Figur? {level, x} oder null (Himmel)
  function tapTarget(x, y) {
    const inRow = (lvl) => y >= W.CEIL_Y[lvl] - 4 && y <= W.FLOOR_Y[lvl] + 6;
    if (insideHouse(x) && inRow(1)) return { level: 1, x };
    if ((insideHouse(x) && inRow(0)) || (!insideHouse(x) && y >= W.FLOOR_Y[0] - 50)) return { level: 0, x };
    return null;
  }

  // Möbel so hinstellen, dass sie ganz in einem Zimmer bzw. ganz im Garten stehen (nie in einer Wand)
  function placeX(level, x, w) {
    const cx = x + w / 2;
    if (level === 0 && !insideHouse(cx)) {
      // zu breit für den schmalen linken Garten → ins nächste Zimmer
      if (cx < W.HOUSE_L && w <= W.HOUSE_L) return U.clamp(x, 0, W.HOUSE_L - w);
      if (cx > W.HOUSE_R && w <= PS.WORLD_W - W.HOUSE_R) return U.clamp(x, W.HOUSE_R, PS.WORLD_W - w);
    }
    let best = W.COLS[0], bestD = 1e9;
    for (const col of W.COLS) {
      const d = cx < col[0] ? col[0] - cx : cx > col[1] ? cx - col[1] : 0;
      if (d < bestD) { bestD = d; best = col; }
    }
    return U.clamp(x, best[0], Math.max(best[0], best[1] - w));
  }

  // Möbelbereich je Ebene: unten ganze Welt, oben nur im Haus
  const dropRange = (level, w) => (level === 1 ? [W.COLS[0][0], W.COLS[3][1] - w] : [0, PS.WORLD_W - w]);

  // Dachkante über x (für Schnee aufs Dach), außerhalb des Dachs null
  function roofLine(x) {
    const midX = (W.HOUSE_L + W.HOUSE_R) / 2, full = (W.HOUSE_R - W.HOUSE_L) / 2 + 10;
    const d = Math.abs(x - midX);
    if (d > full) return null;
    if (d <= 14) return W.ROOF_TOP;
    return W.ROOF_TOP + ((d - 14) / (full - 14)) * (W.ROOF_BASE - W.ROOF_TOP);
  }

  // ---------------------------------------------------------------------------
  // Garten und Haus
  function drawGround(S, camX, viewW) {
    const y = W.GROUND_Y;
    const grass = theme('gras', C.grass), grassLight = theme('grasHell', C.grassLight);
    R(camX, y, viewW, PS.H - y, theme('boden', C.soil));
    R(camX, y, viewW, 4, grass);
    R(camX, y + 4, viewW, 2, theme('grasDunkel', C.grassDark));
    // Grashalme und Steinchen
    for (let x = Math.floor(camX / 6) * 6; x < camX + viewW; x += 6) {
      const h = (x * 7) % 3;
      P(x + 1, y - 1 - (h > 1 ? 1 : 0), grass);
      P(x + 3, y - 1, grassLight);
      if ((x * 13) % 5 === 0) R(x + 2, y + 10 + ((x * 3) % 9), 3, 2, C.soilDark);
      if ((x * 11) % 7 === 0) R(x, y + 16 + ((x * 5) % 6), 2, 2, C.stone);
    }
  }

  function wallpaper(r) {
    const x0 = r.x0, y0 = r.y0, w = r.x1 - r.x0, h = r.y1 - r.y0;
    R(x0, y0, w, h, r.paper);
    const p2 = r.paper2;
    switch (r.pattern) {
      case 'stripes':
        for (let x = x0 + 2; x < x0 + w; x += 8) R(x, y0, 3, h, p2);
        break;
      case 'dots':
        for (let y = y0 + 4; y < y0 + h; y += 8) for (let x = x0 + ((y / 8) % 2 ? 2 : 6); x < x0 + w; x += 8) R(x, y, 2, 2, p2);
        break;
      case 'stars':
        for (let y = y0 + 5; y < y0 + h - 4; y += 11) for (let x = x0 + ((y / 11) % 2 ? 4 : 10); x < x0 + w - 2; x += 13) {
          P(x + 1, y, p2); R(x, y + 1, 3, 1, p2); P(x + 1, y + 2, p2);
        }
        break;
      case 'diamonds':
        for (let y = y0 + 3; y < y0 + h; y += 10) for (let x = x0 + ((y / 10) % 2 ? 3 : 8); x < x0 + w; x += 10) {
          P(x + 1, y, p2); R(x, y + 1, 3, 1, p2); P(x + 1, y + 2, p2);
        }
        break;
      case 'tiles': {
        const ty = y0 + Math.floor(h * 0.45);
        for (let y = ty; y < y0 + h; y += 6) R(x0, y, w, 1, p2);
        for (let y = ty; y < y0 + h; y += 6) for (let x = x0 + ((y - ty) / 6 % 2 ? 0 : 3); x < x0 + w; x += 6) R(x, y, 1, 6, p2);
        R(x0, ty - 1, w, 1, U.mix(p2, C.ink, 0.25));
        break;
      }
      default:
        R(x0, y0 + h - 6, w, 1, p2);
    }
    // Fußleiste
    R(x0, y0 + h - 3, w, 3, U.mix(r.paper, C.inkSoft, 0.35));
  }

  // Dachfarben: ohne Themenfarbe die Palette, sonst daraus gemischt (zwischengespeichert)
  let roofKey = null, roofCols = null;
  function roofColors() {
    const t = theme('dach', null);
    if (!t) return null;
    if (t !== roofKey) { roofKey = t; roofCols = { roof: t, dark: U.mix(t, C.ink, 0.2), light: U.mix(t, C.white, 0.25) }; }
    return roofCols;
  }

  // Rauch aus dem Schornstein (der einzige bewegte Teil des Hintergrunds). HD: runde Wölkchen
  // ort.zuhause.rauch.klein/mittel/gross (wachsen mit dem Alter t, Pivot = Mitte); ohne Bild wie bisher Rechtecke.
  const SMOKE = ['ort.zuhause.rauch.klein', 'ort.zuhause.rauch.mittel', 'ort.zuhause.rauch.gross'];
  function drawSmoke(S) {
    const g = A.g();
    const Rr = W.HOUSE_R;
    const hd = !!PS.Sprites && PS.Sprites.drawable(SMOKE[2]);
    for (let i = 0; i < 3; i++) {
      const t = ((S.time * 0.4 + i / 3) % 1);
      const x = Rr - 66 + Math.sin(t * 6 + i) * 3 - t * 4, y = 2 - t * 18, w = 5 + t * 4, h = 4 + t * 3;
      g.globalAlpha = 0.5 * (1 - t);
      if (!hd || !A.spr(SMOKE[Math.min(2, Math.floor(t * 3))], x + w / 2, y + h / 2)) A.R2(x, y, w, h, '#eeeeee');
    }
    g.globalAlpha = 1;
  }

  function drawHouse(S, view) {
    const L = W.HOUSE_L, Rr = W.HOUSE_R;
    const rc = roofColors();
    const roof = rc ? rc.roof : C.roof, roofDark = rc ? rc.dark : C.roofDark, roofLight = rc ? rc.light : C.roofLight;
    // Dach
    const eave = W.ROOF_BASE;
    const midX = (L + Rr) / 2;
    for (let y = W.ROOF_TOP; y <= eave; y++) {
      const t = (y - W.ROOF_TOP) / (eave - W.ROOF_TOP);
      const half = 14 + t * ((Rr - L) / 2 + 10 - 14);
      const row = Math.floor((y - W.ROOF_TOP) / 4);
      R(midX - half, y, half * 2, 1, row % 2 ? roof : roofDark);
      R(midX - half, y, 1, 1, C.ink);
      R(midX + half - 1, y, 1, 1, C.ink);
    }
    // Dachziegel-Kanten
    for (let y = W.ROOF_TOP + 4; y < eave; y += 4) {
      const t = (y - W.ROOF_TOP) / (eave - W.ROOF_TOP);
      const half = 14 + t * ((Rr - L) / 2 + 10 - 14);
      for (let x = Math.ceil(midX - half + 3); x < midX + half - 3; x += 7) R(x, y, 4, 1, roofLight);
    }
    R(midX - 14, W.ROOF_TOP - 1, 28, 2, C.ink);
    // Schornstein
    box(Rr - 70, 8, 14, 26, '#b8664a');
    R(Rr - 72, 6, 18, 4, C.ink);
    R(Rr - 71, 7, 16, 2, '#9a5038');
    // Rauch: malt backdropDyn (bewegt)
    // Rundfenster im Giebel
    box(midX - 7, 24, 14, 14, C.glass);
    R(midX - 1, 25, 2, 12, C.ink);
    R(midX - 6, 30, 12, 2, C.ink);
    // Traufe
    R(L - 8, eave, Rr - L + 16, 3, C.ink);
    R(L - 7, eave + 1, Rr - L + 14, 1, roofDark);

    // Decken-/Bodenplatten
    R(L, eave + 3, Rr - L, W.CEIL_Y[1] - eave - 3, C.slab);
    R(L, W.FLOOR_Y[1], Rr - L, W.CEIL_Y[0] - W.FLOOR_Y[1], C.slab);
    R(L, W.FLOOR_Y[1], Rr - L, 1, C.slabDark);
    R(L, W.CEIL_Y[0] - 1, Rr - L, 1, C.slabDark);

    // Zimmer
    for (const r of W.ROOMS) {
      wallpaper(r);
      drawFloor(r);
    }
    // Fundament
    R(L - 2, W.FLOOR_Y[0], Rr - L + 4, 6, C.stone);
    R(L - 2, W.FLOOR_Y[0] + 6, Rr - L + 4, 1, C.inkSoft);
    for (let x = L; x < Rr; x += 9) R(x, W.FLOOR_Y[0] + 2, 1, 3, U.mix(C.stone, C.ink, 0.25));

    // Treppe (hinten an der Wand)
    drawStairs();

    // Wände
    for (let i = 0; i < W.WALLS.length; i++) {
      const [x0, x1] = W.WALLS[i];
      const outer = i === 0 || i === W.WALLS.length - 1;
      for (let lvl = 0; lvl < 2; lvl++) {
        const top = W.CEIL_Y[lvl], bot = W.FLOOR_Y[lvl];
        const doorTop = bot - W.DOOR_H;
        const col = outer ? C.wallOut : C.wallOutDark;
        if (outer && lvl === 1) {
          R(x0, top, x1 - x0, bot - top, col);
        } else {
          R(x0, top, x1 - x0, doorTop - top, col);
          // Türrahmen
          R(x0 - 1, doorTop - 1, x1 - x0 + 2, 2, C.woodDark);
          R(x0 - 1, doorTop, 1, bot - doorTop, C.woodDark);
          R(x1, doorTop, 1, bot - doorTop, C.woodDark);
        }
        R(x0, top, 1, bot - top, C.inkSoft);
        R(x1 - 1, top, 1, bot - top, C.inkSoft);
      }
    }
    // Außenkontur
    R(L - 1, eave + 3, 1, W.FLOOR_Y[0] - eave - 3, C.ink);
    R(Rr, eave + 3, 1, W.FLOOR_Y[0] - eave - 3, C.ink);
  }

  function drawFloor(r) {
    const y = r.y1;
    if (r.floor === 'tile') {
      R(r.x0, y, r.x1 - r.x0, 3, C.tileDark);
      for (let x = r.x0; x < r.x1; x += 5) R(x, y, 1, 3, C.tile);
    } else {
      R(r.x0, y, r.x1 - r.x0, 3, C.wood);
      for (let x = r.x0 + (r.level ? 3 : 0); x < r.x1; x += 11) R(x, y, 1, 3, C.woodDark);
      R(r.x0, y, r.x1 - r.x0, 1, C.woodLight);
    }
  }

  function drawStairs() {
    const n = 8;
    const x0 = W.STAIR.bottomX - 4, x1 = W.STAIR.topX + 2;
    const y0 = W.FLOOR_Y[0], y1 = W.FLOOR_Y[1];
    const stepW = (x1 - x0) / n, stepH = (y0 - y1) / n;
    // Treppenwange (dunkel, hinten)
    for (let i = 0; i < n; i++) {
      const sx = x0 + i * stepW;
      const sy = y0 - (i + 1) * stepH;
      R(sx, sy, stepW + 1, y0 - sy, i % 2 ? '#d7b48c' : '#cfa97f');
      R(sx, sy, stepW + 1, 2, C.wood);
      R(sx, sy + 2, stepW + 1, 1, C.woodDark);
    }
    // Geländer
    for (let i = 0; i <= n; i += 2) {
      const sx = x0 + i * stepW + 2;
      const sy = y0 - i * stepH;
      R(sx, sy - 16, 1, 16, C.woodDark);
    }
    for (let i = 0; i < 40; i++) {
      const t = i / 39;
      P(U.lerp(x0 + 2, x1, t), U.lerp(y0 - 16, y1 - 16, t), C.woodDark);
      P(U.lerp(x0 + 2, x1, t), U.lerp(y0 - 15, y1 - 15, t), C.wood);
    }
  }

  // Haustür und Gartentür (hinter den Figuren)
  function drawDoors(S) {
    // rechte Außenwand EG: Haustür
    const y = W.FLOOR_Y[0] - W.DOOR_H;
    R(W.HOUSE_R - 4, y, 4, W.DOOR_H, '#c0504d');
    R(W.HOUSE_R - 4, y, 4, 1, C.ink);
    P(W.HOUSE_R - 3, y + 17, C.yellow);
    // linke Außenwand: Gartentür
    R(W.HOUSE_L, y, 4, W.DOOR_H, '#6aa36f');
    R(W.HOUSE_L, y, 4, 1, C.ink);
    P(W.HOUSE_L + 2, y + 17, C.yellow);
  }

  // Offene Tür (HD): jemand auf Ebene 0 ist höchstens 9 px von der Türmitte entfernt und läuft oder reist
  const TUEREN = [
    { x: () => W.HOUSE_R - 4, mitte: () => W.HOUSE_R - 2, bild: 'ort.zuhause.tuer.offen' },
    { x: () => W.HOUSE_L, mitte: () => W.HOUSE_L + 2, bild: 'ort.zuhause.gartentuer.offen' },
  ];
  function durchDieTuer(S, e, cx) {
    if (!e || e.level !== 0 || Math.abs(e.x - cx) > 9) return false;
    if ((e.loc || PS.Loc.home) !== 'zuhause') return false;
    return e.mode === 'walk' || e.mode === 'travel' || !!e.travel;
  }
  function tuerOffen(S, cx) {
    const chars = S.chars || [];
    for (let i = 0; i < chars.length; i++) if (durchDieTuer(S, chars[i], cx)) return true;
    const pets = S.pets || [];
    for (let i = 0; i < pets.length; i++) if (durchDieTuer(S, pets[i], cx)) return true;
    return false;
  }
  function drawDoorsOpen(S) {
    if (!PS.Sprites) return;
    for (let i = 0; i < TUEREN.length; i++) {
      const t = TUEREN[i];
      if (tuerOffen(S, t.mitte()) && PS.Sprites.drawable(t.bild)) A.spr(t.bild, t.x(), W.FLOOR_Y[0]);
    }
  }

  Object.assign(A, { drawGround, drawHouse, drawDoors });

  // ---------------------------------------------------------------------------
  // Ort 'zuhause'
  const DOOR_Y = W.FLOOR_Y[0] - W.DOOR_H;
  const ZUHAUSE = {
    id: 'zuhause',
    order: 0,
    group: null,
    // 7×7 Symbol für die Ortsleiste: Haus mit rotem Dach und Tür
    icon: {
      rows: ['...r...', '..rrr..', '.rrrrr.', 'rrrrrrr', '.wwwww.', '.wwdww.', '.wwdww.'],
      pal: { r: C.roof, w: C.wallOut, d: '#c0504d' },
    },
    width: PS.WORLD_W,
    fitW: PS.FIT_W,
    focusX: (W.HOUSE_L + W.HOUSE_R) / 2,
    levels: [0, 1].map((l) => ({ floorY: W.FLOOR_Y[l], ceilY: W.CEIL_Y[l], walk: W.WALK[l] })),
    // cost 90: Gewicht der Treppe in distance (wie früher), len 82: Weglänge fürs Tempo auf der Treppe
    stairs: [{ id: 'treppe', a: { level: 0, x: W.STAIR.bottomX }, b: { level: 1, x: W.STAIR.topX }, len: 82, cost: 90 }],
    rooms: W.ROOMS,
    entry: { level: 0, x: W.HOUSE_R + 8 },      // vor der Haustür
    hotspots: [
      { id: 'haustuer', level: 0, x0: W.HOUSE_R - 8, x1: W.HOUSE_R + 6, y0: DOOR_Y - 2, y1: W.FLOOR_Y[0], tags: ['haustuer', 'tuer'] },
      { id: 'gartentuer', level: 0, x0: W.HOUSE_L - 6, x1: W.HOUSE_L + 8, y0: DOOR_Y - 2, y1: W.FLOOR_Y[0], tags: ['gartentuer', 'tuer'] },
    ],
    outdoor: true,           // der Garten ist draußen (Wetter), das Haus selbst über isOutdoor
    sky: true,
    isOutdoor: (x, y) => !insideHouse(x) || y < W.ROOF_BASE,
    landing,
    tapTarget,
    dropRange,
    placeX,
    ground: () => W.GROUND_Y,
    roofLine,
    // Statischer Hintergrund (Naht C → D: PS.Render.frame ruft L.backdrop), Rauch in backdropDyn
    backdrop(A, S, view) {
      const camX = Math.round(view.camX);
      A.drawGround(S, camX, view.viewW);
      A.drawHouse(S, view);
      A.drawDoors(S);
    },
    backdropSprite: 'ort.zuhause',
    backdropDyn(A, S, view) { drawSmoke(S); drawDoorsOpen(S); },
    night: null,             // Standard: Zimmer ohne Licht dunkel, draußen abgedunkelt (43-himmel.js)
    ambient: null,
  };
  // Kern-Ort (PS.Loc.define statt Pack-Feld locations): zählt nicht zur Grenze der Pack-Orte (PS.LIMITS.locs, seit Kernpflege 24), so wie
  // test/core/packs.test.js (Fundament) es prüft. Entschieden in R-Ende: PS.LIMITS.locs Orte aus Packs, dazu zuhause (02 §4.19).
  const L = PS.Loc.define(ZUHAUSE, 'grundhaus');

  // Übergangs-Alias: dieselben Funktionen wie das Ortsobjekt
  Object.assign(W, {
    route: L.route,
    distance: L.distance,
    clampX: L.clampX,
    objRect: L.objRect,
    roomAt: L.roomAt,
    landing: L.landing,
    placeX: L.placeX,
    stairPos: (t) => L.stairPos(L.stairs[0], t),     // heutige Form: t = 0 unten, 1 oben
    insideHouse,
  });
})(globalThis.PS = globalThis.PS || {});
