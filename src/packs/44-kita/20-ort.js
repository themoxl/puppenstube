// Pack „Kita & Schule“: Ort 'kita' (Geometrie, Hintergrund, Hotspots), Startaufstellung.
// Die vier bisherigen Räume und der Hof bleiben unten. Oben liegen die Lesehöhle,
// das Puppentheater und der Bewegungsraum. Ein- und Ausgang links (entry).
// HD (plan/04 §7): Ortsbild 'ort.kita' (art/ort-kita.json, 1320×528) über backdropSprite; backdrop bleibt Rückfall,
// bis das Bild dekodiert ist (und bis H3). Fenster (backdropDyn) als Bild ort.kita.fenster bzw. .nacht. Der Schein
// der Laterne bei Nacht steht am Typ (glowSprite + glow, 10-moebel.js), nicht mehr in einem eigenen Render-Haken.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const K = PS.Packs.def('kita').api._k;
  const T = K.T, ID = K.ID;

  // Maße (logische Pixel)
  const W = 660, FLOOR = 190, CEIL = 126, BL = 36, BR = 480, DOOR_H = 34;
  const OBEN = 116, DECKE = 46;
  const ROOMS = [
    { id: 'kita:garderobe', level: 0, x0: 40, x1: 104, y0: CEIL, y1: FLOOR, paper: '#fde4cc', paper2: '#f6cfab', pattern: 'dots' },
    { id: 'kita:gruppenraum', level: 0, x0: 108, x1: 292, y0: CEIL, y1: FLOOR, paper: '#dcf3c8', paper2: '#c6e9ad', pattern: 'stripes' },
    { id: 'kita:ruheraum', level: 0, x0: 296, x1: 360, y0: CEIL, y1: FLOOR, paper: '#e2dcf7', paper2: '#cdc3ef', pattern: 'stars' },
    { id: 'kita:schulzimmer', level: 0, x0: 364, x1: 476, y0: CEIL, y1: FLOOR, paper: '#d6ecf8', paper2: '#bedff1', pattern: 'grid' },
    { id: 'kita:lesehoehle', level: 1, x0: 40, x1: 155, y0: DECKE, y1: OBEN, paper: '#ffead6', paper2: '#ffe1c1', pattern: 'dots' },
    { id: 'kita:puppentheater', level: 1, x0: 159, x1: 296, y0: DECKE, y1: OBEN, paper: '#e5ddfa', paper2: '#cab8ed', pattern: 'stars' },
    { id: 'kita:bewegung', level: 1, x0: 300, x1: 476, y0: DECKE, y1: OBEN, paper: '#cff3ec', paper2: '#b8ece2', pattern: 'stripes' },
  ];
  const INNER = [104, 292, 360];                          // Innenwände (4 px) mit Durchgang
  const WINDOWS = [[82, FLOOR], [268, FLOOR], [170, FLOOR], [318, FLOOR], [368, FLOOR],
    [125, OBEN], [305, OBEN], [441, OBEN]];

  // Farben einmal berechnen
  const WALL = '#f6e7d2', WALL_D = U.mix('#f6e7d2', C.ink, 0.2), GANG = U.mix('#f6e7d2', C.inkSoft, 0.35);
  const SLAB = C.slab, SLAB_D = C.slabDark;
  const FLOORW = '#d9a86c', FLOORW_L = U.mix('#d9a86c', C.white, 0.3);
  const DOOR = '#5bb4a8', DOOR_D = U.mix('#5bb4a8', C.ink, 0.3);
  const FENCE = '#e8c79a', FENCE_D = U.mix('#e8c79a', C.ink, 0.25);
  const HILL = U.mix(C.grassLight, C.white, 0.45);
  const PAVE = C.stone, PAVE_D = U.mix(C.stone, C.ink, 0.2);
  const GLAS_NACHT = C.glassNight;
  const FUSS = ROOMS.map((r) => U.mix(r.paper, C.inkSoft, 0.35));

  const theme = (k, f) => PS.Art.theme(k, f);

  function wallpaper(A, r, i) {
    const R = A.R, x0 = r.x0, y0 = r.y0, w = r.x1 - r.x0, h = r.y1 - r.y0, p2 = r.paper2;
    R(x0, y0, w, h, r.paper);
    if (r.pattern === 'stripes') for (let x = x0 + 3; x < x0 + w; x += 9) R(x, y0, 3, h, p2);
    else if (r.pattern === 'dots') {
      for (let y = y0 + 5; y < y0 + h - 6; y += 9) for (let x = x0 + ((y - y0) % 18 ? 7 : 3); x < x0 + w - 2; x += 10) R(x, y, 2, 2, p2);
    } else if (r.pattern === 'stars') {
      for (let y = y0 + 6; y < y0 + h - 8; y += 13) for (let x = x0 + ((y - y0) % 26 ? 11 : 4); x < x0 + w - 3; x += 15) {
        A.P(x + 1, y, p2); R(x, y + 1, 3, 1, p2); A.P(x + 1, y + 2, p2);
      }
    } else {
      for (let y = y0 + 8; y < y0 + h - 4; y += 10) R(x0, y, w, 1, p2);
      for (let x = x0 + 6; x < x0 + w; x += 12) R(x, y0, 1, h - 4, p2);
    }
    R(x0, y0 + h - 3, w, 3, FUSS[i]);
  }

  function backdrop(A, S, view) {
    const R = A.R, P = A.P, box = A.box;
    const H = (view && view.H) || PS.H, ex = (view && view.extra) || 0;
    const gras = theme('gras', C.grass), grasD = theme('grasDunkel', C.grassDark), grasL = theme('grasHell', C.grassLight);
    const laub = theme('laub', C.green), laubD = theme('laubDunkel', C.grassDark), laubL = theme('laubHell', C.grassLight);
    const boden = theme('boden', C.soil), dach = theme('dach', C.roof);
    // Boden und Gras
    R(0, FLOOR, W, H - FLOOR + ex, boden);
    R(0, FLOOR, W, 4, gras);
    R(0, FLOOR + 4, W, 2, grasD);
    for (let x = 2; x < W; x += 9) {
      P(x, FLOOR - 1, gras); P(x + 3, FLOOR - 1 - ((x * 7) % 3 === 0 ? 1 : 0), grasL);
      if ((x * 13) % 5 === 0) R(x + 2, FLOOR + 10 + ((x * 3) % 9), 3, 2, C.soilDark);
    }
    // ferne Hecke hinter dem Hof, Weg zum Eingang
    R(BR, FLOOR - 16, W - BR, 16, HILL);
    for (let x = 2; x < BL - 2; x += 8) { R(x, FLOOR, 6, 2, PAVE); P(x + 5, FLOOR + 1, PAVE_D); }
    // Dach mit Schild aus Bauklötzen
    box(BL - 6, DECKE - 12, BR - BL + 12, 8, dach);
    R(BL - 5, DECKE - 11, BR - BL + 10, 1, U.mix(dach, C.white, 0.3));
    R(BL, DECKE - 4, BR - BL, 4, SLAB);
    R(BL, DECKE - 1, BR - BL, 1, SLAB_D);
    const sx = 236;
    box(sx, DECKE - 24, 12, 12, C.red); box(sx + 12, DECKE - 24, 12, 12, C.yellow); box(sx + 24, DECKE - 24, 12, 12, C.blue);
    box(sx + 6, DECKE - 34, 12, 10, C.green); box(sx + 18, DECKE - 34, 12, 10, C.orange);
    R(sx + 16, DECKE - 38, 4, 4, C.purple); R(sx + 15, DECKE - 35, 6, 1, C.purple);
    // Räume
    for (let i = 0; i < ROOMS.length; i++) wallpaper(A, ROOMS[i], i);
    for (const x of [BL, 155, 296, BR - 4]) R(x, DECKE, 4, OBEN - DECKE - (x === BL || x === BR - 4 ? 0 : DOOR_H), WALL);
    R(BL, OBEN, BR - BL, CEIL - OBEN, SLAB);
    for (let i = 0; i < 15; i++) {
      R(144 - i * 3, OBEN + i * 5, 6, 5, C.wood);
      R(386 + i * 3, OBEN + i * 5, 6, 5, C.wood);
    }
    // Fundament und Boden
    R(BL - 2, FLOOR, BR - BL + 4, 5, C.stone);
    R(BL - 2, FLOOR + 5, BR - BL + 4, 1, C.inkSoft);
    R(BL, FLOOR, BR - BL, 1, FLOORW);
    R(BL, FLOOR + 1, BR - BL, 1, FLOORW_L);
    // Außenwände mit Türöffnung (links Eingang, rechts zum Hof)
    // Durchgänge in Außen- und Innenwänden: Laibung statt Himmel
    for (const wx of [BL - 4, BR - 4].concat(INNER)) R(wx, FLOOR - DOOR_H, 4, DOOR_H, GANG);
    for (const wx of [BL - 4, BR - 4]) {
      R(wx, CEIL, 4, FLOOR - CEIL - DOOR_H, WALL);
      R(wx + 3, CEIL, 1, FLOOR - CEIL - DOOR_H, WALL_D);
      R(wx, FLOOR - DOOR_H, 4, 1, C.inkSoft);
    }
    box(BL - 11, FLOOR - DOOR_H + 1, 7, DOOR_H - 1, DOOR);
    R(BL - 10, FLOOR - DOOR_H + 2, 1, DOOR_H - 3, U.mix(DOOR, C.white, 0.3));
    P(BL - 6, FLOOR - 16, C.yellow);
    R(BL - 9, FLOOR - DOOR_H + 6, 3, 4, C.glass);
    box(BR + 1, FLOOR - DOOR_H + 1, 7, DOOR_H - 1, DOOR);
    P(BR + 2, FLOOR - 16, C.yellow);
    R(BR + 6, FLOOR - DOOR_H + 2, 1, DOOR_H - 3, DOOR_D);
    // Innenwände über dem Durchgang
    for (const wx of INNER) {
      R(wx, CEIL, 4, FLOOR - CEIL - DOOR_H, WALL);
      R(wx, FLOOR - DOOR_H, 4, 1, C.inkSoft);
      R(wx + 3, CEIL, 1, FLOOR - CEIL - DOOR_H, WALL_D);
    }
    // Zaun ums Außengelände
    R(BR + 8, FLOOR - 11, W - BR - 10, 1, FENCE_D);
    R(BR + 8, FLOOR - 5, W - BR - 10, 1, FENCE_D);
    for (let x = BR + 10; x < W - 2; x += 10) { R(x, FLOOR - 14, 2, 14, FENCE); P(x, FLOOR - 15, FENCE_D); }
    // Baum im Hof (Kulisse, ohne Umriss)
    R(640, FLOOR - 48, 6, 48, C.woodDark);
    R(624, FLOOR - 80, 36, 28, laub);
    R(628, FLOOR - 86, 28, 6, laub);
    R(620, FLOOR - 72, 4, 14, laub);
    R(630, FLOOR - 84, 10, 3, laubL); R(626, FLOOR - 76, 6, 3, laubL);
    R(624, FLOOR - 56, 36, 4, laubD);
    P(634, FLOOR - 66, C.red); P(648, FLOOR - 72, C.red); P(642, FLOOR - 60, C.red);
  }

  // Fenster (bewegt: nachts nachtblau mit Sternpunkt). HD: ein Bild je Fenster, Pivot = logische Ecke unten links.
  const FENSTER = 'ort.kita.fenster', FENSTER_NACHT = 'ort.kita.fenster.nacht';
  function backdropDyn(A, S) {
    const R = A.R, night = PS.Sim.daylight(S.clock) < 0.5;
    const f = night ? FENSTER_NACHT : FENSTER;
    if (PS.Sprites && PS.Sprites.drawable(f)) {
      for (const [x, y] of WINDOWS) A.spr(f, x, y - 24);
      return;
    }
    const glas = night ? GLAS_NACHT : C.glass;
    for (let i = 0; i < WINDOWS.length; i++) {
      const x = WINDOWS[i][0], y = WINDOWS[i][1] - 24 - 16;
      A.box(x, y, 18, 16, glas, C.inkSoft);
      R(x + 8, y + 1, 2, 14, C.white);
      R(x + 1, y + 7, 16, 2, C.white);
      if (night) A.P(x + 4, y + 3, C.lightWarm);
      else A.P(x + 3, y + 3, C.white);
    }
  }

  const ICON = { rows: ['...r...', '..rrr..', '.rrrrr.', '.yyyyy.', '.yyyyy.', 'bbb.bbb', 'bbb.bbb'], pal: { r: C.red, y: C.yellow, b: C.blue } };
  const landing = (x, y) => x >= BL && x <= BR && y < OBEN + 5
    ? { level: 1, x: U.clamp(x, BL + 6, BR - 6) } : { level: 0, x: U.clamp(x, 6, W - 6) };

  // Ortsdefinition (02 §4.12); als Literal unter locations, damit build.py --budget den Ort erkennt (≤ 90 KB)
  const ORT = { locations: [{
    id: ID, icon: ICON, order: 44, group: null,
    width: W, fitW: 352, focusX: 185,
    levels: [{ floorY: FLOOR, ceilY: CEIL, walk: [6, W - 6] },
      { floorY: OBEN, ceilY: DECKE, walk: [BL + 6, BR - 6] }],
    stairs: [
      { id: 'kita:lesetreppe', a: { level: 0, x: 104 }, b: { level: 1, x: 146 }, len: 85 },
      { id: 'kita:spieltreppe', a: { level: 0, x: 430 }, b: { level: 1, x: 388 }, len: 85 },
    ],
    rooms: ROOMS,
    entry: { level: 0, x: 12 },
    hotspots: [
      { id: 'kita:tuer', level: 0, x0: BL - 12, x1: BL + 2, y0: FLOOR - DOOR_H, y1: FLOOR, tags: ['eingang'] },
      { id: 'kita:fenster', level: 0, x0: 82, x1: 100, y0: FLOOR - 40, y1: FLOOR - 24, tags: ['fenster'] },
    ],
    outdoor: false, sky: true,
    isOutdoor(x, y) { return x < BL || x > BR || y < DECKE - 12; },
    landing,
    tapTarget(x, y) { return y >= (x < BL || x > BR ? FLOOR - 70 : DECKE - 4) && y <= FLOOR + 8 ? landing(x, y) : null; },
    dropRange(level, w) { return level ? [BL + 4, BR - 4 - w] : [0, W - w]; },
    ground() { return FLOOR; },
    roofLine(x) { return x >= BL && x <= BR ? DECKE - 12 : null; },
    backdrop, backdropDyn, backdropSprite: 'ort.kita',
    ambient: 'kita:hof',
  }] };

  // Startaufstellung im eigenen Ort (Plätze sind frei, der Ort gehört nur diesem Pack)
  const at = (id, type, x) => ({ id: 'kita:' + id, type, loc: ID, level: 0, x });
  const placements = [
    at('glocke', T.glocke, 14),
    at('garderobe1', T.garderobe, 43), at('waschrinne1', T.waschrinne, 80), at('lampe_garderobe', T.lampe, 67),
    at('morgenkreis1', T.morgenkreis, 112), at('bauecke1', T.bauecke, 156), at('puppenecke1', T.puppenecke, 190),
    at('maltisch1', T.maltisch, 218), at('bilderwand1', T.bilderwand, 216), at('essenswagen1', T.essenswagen, 268),
    at('lampe_gruppe', T.lampe, 195),
    at('matte1', T.matten, 298), at('matte2', T.matten, 329), at('lampe_ruhe', T.lampe, 323),
    at('perlenrahmen1', T.perlen, 366), at('turnmatte1', T.turnmatte, 392), at('schultafel1', T.tafel, 436),
    at('lampe_schule', T.lampe, 415),
    at('matschkueche1', T.matsch, 488), at('klettergeruest1', T.kletter, 518), at('sandkasten1', T.sand, 560),
    at('laterne1', T.laterne, 604),
  ];

  // Zwei Kinder können gemeinsam blättern oder das Stück bis zur Zugabe anschauen.
  const THEATER = 'kita:theater', BUCH = 'kita:lesesofa';
  function geschichte(theater) {
    function weiter(S, o) {
      o.state.szene = (U.clamp(o.state.szene | 0, 0, 2) + 1) % 3;
      K.sfx(S, theater ? K.SND.puppe : K.SND.perle, K.locOf(o));
      K.puffObj(S, o, theater ? 'star' : 'sparkle', 4, { spread: 10, vy: -12 }, 4);
    }
    return {
      w: 60, h: theater ? 45 : 30, movable: false, layer: PS.LAYER.FURN, place: 'innen',
      tags: [theater ? 'spielzeug' : 'lernen'], state: { szene: 0 }, persist: ['szene'],
      sprite: o => o.type + '.' + U.clamp(o.state.szene | 0, 0, 2),
      draw(x, y, w, h, s) {
        PS.Art.box(x, y, w, h, theater ? C.red : C.teal);
        PS.Art.box(x + 12, y + 6, w - 24, h - 12, [C.yellow, C.blue, C.pink][s.szene | 0] || C.yellow);
      },
      tap: weiter,
      use: {
        ads: theater ? { fun: 12 } : { fun: 8, energy: 3 }, dur: 10,
        stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
        pose: theater ? K.POSE.klatschen : 'sit', slots: theater ? [-8, 68] : [12, 48], sitY: theater ? 1 : 7,
        start(S, c, o) {
          c.dir = c.x < o.x + 30 ? 1 : -1;
          weiter(S, o);
        },
        end(S, c, o, interrupted) { if (!interrupted) weiter(S, o); },
      },
    };
  }
  const oben = (id, type, x) => ({ ...at(id, type, x), level: 1 });
  const spielraeume = [
    oben('theater', THEATER, 198), oben('lesesofa', BUCH, 48),
    oben('kissen', T.matten, 111), oben('lichtlesen', T.lampe, 96),
    oben('lichtbuehne', T.lampe, 224), oben('lichtturnen', T.lampe, 356),
    oben('tanz', T.morgenkreis, 305), oben('weichboden', T.turnmatte, 349),
    oben('bauturm', T.bauecke, 404), oben('puppenstube', T.puppenecke, 444),
  ];
  PS.Packs.addTo('kita', {
    locations: ORT.locations, placements: placements.concat(spielraeume),
    types: { [THEATER]: geschichte(true), [BUCH]: geschichte(false) },
  });
  K.spielraeume = spielraeume;
  K.GEO = { W, FLOOR, CEIL, BL, BR, ROOMS };
})(globalThis.PS = globalThis.PS || {});
