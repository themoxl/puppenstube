// Pack bauernhof, Teil 4: der Ort 'bauernhof' (der Hof, 600 px breit, draußen mit Himmel).
//   Ebene 0: Hof und Wiesen (Boden y 190), Ebene 1: Heuboden in der Scheune (y 140), Leiter bei x 300.
//   Von links: Hofladen, Laterne, Hühnerstall mit Auslauf und drei Hühnern, Möhrenkiste, Ponykoppel,
//   Futtertrog, Heuballen, Scheune (Kuh unten, Heuhaufen oben), Laterne, Schafweide, Matschpfütze mit
//   Schwein, Traktor. Kulisse: Hügel, Felder, Bauernhaus und Windmühle in der Ferne (hell, ohne Umriss).
// Nachts leuchten Laternen und das Scheunenfenster (Render-Hook zwischen NIGHT und HELD, 03 §1.8).
// HD (plan/04 §7): Ortsbild 'ort.bauernhof' (backdropSprite, Themenfarben färbt der Kern um), Windmühle als
// Animation 'ort.bauernhof.muehle' (Pivot = Nabe), Fensterschein 'ort.bauernhof.fenster.licht', Laternenglas aus
// dem Bild 'bauernhof:laterne.an'. backdrop und die Rechtecke bleiben bis H3 als Rückfall (Bild fehlt/lädt).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'bauernhof', ORT = 'bauernhof';   // Orts-Id = Pack-Id (Namensregel 02 §4.1)
  const T = (n) => ID + ':' + n;
  const BREITE = 600, BODEN = 190, BX0 = 292, BX1 = 412, LOFT = 140, LOFT_DECKE = 102;
  const LOFT_WALK = [BX0 + 10, BX1 - 10];
  const LEITER_X = 298;   // Leiter senkrecht: Fuß und Kopf bei x 302, in beiden Wegen (Invariante „im Weg“)

  // Farben (fest gemischt); Themenfarben (Gras, Dach) holt die Kulisse über A.theme
  const sh = (c, t) => U.mix(c, C.ink, t || 0.3);
  const SCHEUNE = U.mix(C.red, C.ink, 0.12), SCHEUNE_D = sh(C.red, 0.35), SCHEUNE_L = U.mix(C.red, C.white, 0.25);
  const INNEN = U.mix(C.woodDark, C.ink, 0.35), INNEN_D = sh(C.woodDark, 0.5);
  const DACH = C.roofDark;
  const HEU = U.mix(C.yellow, C.woodLight, 0.4), HEU_D = sh(HEU, 0.25);
  const ZAUN = C.wood, ZAUN_D = C.woodDark, DRAHT = C.greyLight;
  const FELD_A = '#e9d79a', FELD_B = '#cfe3a8', WEG = U.mix(C.soil, C.white, 0.35), WEG_D = U.mix(C.soil, C.white, 0.15);
  const FERNE_WAND = '#f6e6d0', FERNE_DACH = U.mix(C.roof, C.white, 0.45), MUEHLE = '#efe7dc', MUEHLE_F = '#d9cbb8';
  const GLAS = C.glass, LICHT = C.lightWarm, LAMPE_AN = '#fff3b0';

  // Hellere Fassung einer Themenfarbe, zwischengespeichert (kein U.mix je Bild)
  const HELLER = {};
  const heller = (col) => HELLER[col] || (HELLER[col] = U.mix(col, C.white, 0.4));

  // ---------------------------------------------------------------------------
  // Kulisse (statisch, wird je Ort zwischengespeichert)
  function huegel(A, cx, hw, top, col) {   // gestufter Hügel ohne Umriss
    for (let k = 0; k < 5; k++) {
      const w = Math.round(hw * (0.45 + k * 0.14)) * 2;
      A.R(cx - w / 2, top + k * 3, w, 3, col);
    }
    A.R(cx - hw * 1.1, top + 15, hw * 2.2, BODEN - top - 15, col);
  }

  function zaun(A, x0, x1, y, holz) {
    for (let x = x0; x <= x1; x += 12) A.R(x, y, 2, BODEN - y, holz ? ZAUN_D : C.greyDark);
    if (holz) { A.R(x0, y + 2, x1 - x0 + 2, 2, ZAUN); A.R(x0, y + 8, x1 - x0 + 2, 2, ZAUN); }
    else {
      A.R(x0, y, x1 - x0 + 2, 1, C.greyDark);
      for (let x = x0 + 3; x < x1; x += 3) A.R(x, y + 1, 1, BODEN - y - 1, DRAHT);
    }
  }

  function scheune(A, S) {
    const dach = A.theme('dach', DACH);
    // Dach als Giebel aus Stufen
    for (let k = 0; k < 21; k++) {
      const w = 134 - k * 6;
      A.R(BX0 - 7 + k * 3, 99 - k * 2, w, 2, C.ink);
      A.R(BX0 - 6 + k * 3, 100 - k * 2, w - 2, 2, dach);
    }
    A.R(BX0 - 7, 100, 134, 2, C.ink);
    // Wetterhahn
    A.R(BX0 + 59, 48, 1, 12, C.greyDark); A.R(BX0 + 56, 46, 6, 3, C.greyDark); A.P(BX0 + 61, 45, C.greyDark);
    // Wand mit Brettern
    A.box(BX0, 101, BX1 - BX0, BODEN - 101, SCHEUNE);
    A.R(BX0 + 1, 102, 2, BODEN - 103, SCHEUNE_L);
    for (let x = BX0 + 8; x < BX1 - 2; x += 8) A.R(x, 102, 1, BODEN - 103, SCHEUNE_D);
    // Rundfenster im Giebel
    A.R(BX0 + 55, 76, 10, 10, C.white); A.R(BX0 + 57, 78, 6, 6, GLAS); A.R(BX0 + 59, 78, 1, 6, C.white); A.R(BX0 + 57, 80, 6, 1, C.white);
    // Heuboden: Öffnung, Ballen hinten, Bodenbalken
    A.R(BX0 + 7, LOFT_DECKE - 1, BX1 - BX0 - 14, LOFT - LOFT_DECKE + 1, C.white);
    A.R(BX0 + 8, LOFT_DECKE, BX1 - BX0 - 16, LOFT - LOFT_DECKE, INNEN);
    A.R(BX0 + 8, LOFT_DECKE, BX1 - BX0 - 16, 3, INNEN_D);
    A.box(BX0 + 14, LOFT - 14, 20, 14, HEU); A.R(BX0 + 15, LOFT - 9, 18, 1, HEU_D);
    A.box(BX0 + 86, LOFT - 14, 20, 14, HEU); A.R(BX0 + 87, LOFT - 9, 18, 1, HEU_D);
    A.box(BX0 + 92, LOFT - 26, 14, 12, HEU); A.R(BX0 + 93, LOFT - 21, 12, 1, HEU_D);
    A.R(BX0 + 6, LOFT, BX1 - BX0 - 12, 3, C.woodDark); A.R(BX0 + 6, LOFT, BX1 - BX0 - 12, 1, C.woodLight);
    // Großes Tor unten (offen), weißer Rahmen mit Andreaskreuz auf den Flügeln
    A.R(BX0 + 13, 147, BX1 - BX0 - 26, BODEN - 147, C.white);
    A.R(BX0 + 15, 149, BX1 - BX0 - 30, BODEN - 149, INNEN);
    A.R(BX0 + 15, 149, BX1 - BX0 - 30, 4, INNEN_D);
    const fx = BX1 - 12;   // rechter Torflügel (links steht die Leiter)
    A.R(fx, 150, 9, BODEN - 150, C.white); A.R(fx + 1, 151, 7, BODEN - 151, SCHEUNE);
    for (let k = 0; k < 7; k++) { A.P(fx + 1 + k, 152 + k * 5, C.white); A.P(fx + 7 - k, 152 + k * 5, C.white); }
    // Leiter zum Heuboden
    A.R(LEITER_X, LOFT - 2, 1, BODEN - LOFT + 2, C.woodDark); A.R(LEITER_X + 7, LOFT - 2, 1, BODEN - LOFT + 2, C.woodDark);
    for (let y = LOFT + 2; y < BODEN; y += 6) A.R(LEITER_X + 1, y, 6, 1, C.wood);
  }

  function backdrop(A, S, view) {
    const gras = A.theme('gras', C.grass), grasD = A.theme('grasDunkel', C.grassDark), grasH = A.theme('grasHell', C.grassLight);
    const fern = heller(grasH), fern2 = heller(fern);
    // Hügel in der Ferne
    huegel(A, 60, 70, 128, fern2); huegel(A, 250, 90, 120, fern2); huegel(A, 520, 80, 112, fern2);
    huegel(A, 150, 80, 140, fern); huegel(A, 430, 100, 136, fern);
    // Felder
    for (let i = 0; i < 6; i++) A.R(0, 160 + i * 3, BREITE, 3, i % 2 ? FELD_A : FELD_B);
    // Bauernhaus in der Ferne (hell, ohne Umriss)
    A.R(470, 136, 34, 20, FERNE_WAND); A.R(466, 128, 42, 8, FERNE_DACH); A.R(472, 122, 30, 6, FERNE_DACH);
    A.R(476, 142, 6, 6, GLAS); A.R(492, 142, 6, 6, GLAS); A.R(498, 116, 4, 8, FERNE_DACH);
    // Wiese vorn
    A.R(0, 176, BREITE, 14, grasH);
    A.R(0, BODEN, BREITE, 80, gras);
    A.R(0, BODEN, BREITE, 2, grasD);
    // Hofplatz vor der Scheune und Weg vom Eingang
    A.R(0, BODEN, 70, 3, WEG); A.R(BX0 - 20, BODEN, BX1 - BX0 + 40, 4, WEG); A.R(BX0 - 10, BODEN + 4, BX1 - BX0 + 20, 2, WEG_D);
    for (let x = 8; x < BREITE; x += 23) { A.P(x, BODEN + 5 + (x % 3), grasD); A.P(x + 11, BODEN + 9 - (x % 4), C.pink); }
    // Zäune: Hühnerauslauf (Draht), Ponykoppel und Schafweide (Holz)
    zaun(A, 92, 152, 178, false);
    zaun(A, 172, 248, 174, true);
    zaun(A, 428, 480, 176, true);
    scheune(A, S);
    // Büsche
    A.R(150, 182, 14, 8, grasD); A.R(152, 180, 10, 2, grasD); A.R(586, 180, 12, 10, grasD);
  }

  // Bewegt: Windmühle in der Ferne (2 Bilder, langsamer als 1 Hz)
  const MUEHLE_B = 'ort.' + ORT + '.muehle';
  function backdropDyn(A, S) {
    const x = 560, y = 104;
    if (PS.Sprites && A.spr(PS.Sprites.anim(MUEHLE_B, S.time), x, y)) return;
    A.R(x - 3, y, 6, 22, MUEHLE); A.R(x - 4, y + 22, 8, 4, MUEHLE_F); A.R(x - 2, y - 3, 4, 3, MUEHLE_F);
    if (Math.floor(S.time * 0.8) % 2) {
      A.R(x - 1, y - 14, 2, 26, MUEHLE_F); A.R(x - 13, y - 2, 26, 2, MUEHLE_F);
    } else {
      for (let k = -4; k <= 4; k++) { A.R(x + k * 2 - 1, y - 2 + k * 2, 2, 2, MUEHLE_F); A.R(x + k * 2 - 1, y - 2 - k * 2, 2, 2, MUEHLE_F); }
    }
    A.R(x - 1, y - 2, 2, 2, C.greyDark);
  }

  // ---------------------------------------------------------------------------
  // Nachtschein: Laternen (auch im Garten von zuhause) und das Scheunenfenster
  const FENSTER_B = 'ort.' + ORT + '.fenster.licht', LATERNE_AN = T('laterne.an');
  // Glas der Laterne aus ihrem HD-Bild (Quelle 6,7 8×9 Sprite-px = logisch 3; 3,5 4×4,5), sonst Rechteck
  function laternenGlas(A, g, x, y) {
    const Sp = PS.Sprites;
    if (Sp && Sp.drawable(LATERNE_AN) && Sp.part(g, LATERNE_AN, 6, 7, 8, 9, x + 3, y + 3.5, 4, 4.5)) return;
    A.R(x + 3, y + 2, 4, 6, LAMPE_AN);
  }
  function glanz(A, S, view) {
    const dark = 1 - PS.Cal.daylight(S);
    if (dark < 0.05) return;
    const g = A.g(), loc = view.loc || PS.Loc.home;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.type !== T('laterne') || !o.state.on || o.held || (o.loc || PS.Loc.home) !== loc) continue;
      const r = PS.Loc.of(o).objRect(o), x = Math.round(r.x), y = Math.round(r.y);
      g.globalAlpha = 0.18 * dark;
      A.R(x - 7, y - 4, 24, 16, LICHT);
      A.R(x - 3, r.y + r.h - 2, 16, 3, LICHT);
      g.globalAlpha = 1;
      laternenGlas(A, g, x, y);
    }
    if (loc === ORT) {
      g.globalAlpha = dark;
      if (!A.spr(FENSTER_B, BX0 + 57, 84)) { g.globalAlpha = 0.55 * dark; A.R(BX0 + 57, 78, 6, 6, LICHT); }
      g.globalAlpha = 0.12 * dark;
      A.R(BX0 + 50, 72, 20, 18, LICHT);
      g.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------------------
  // Ort
  const inScheune = (x) => x >= BX0 + 6 && x <= BX1 - 6;

  // Startaufstellung auf dem Hof (ein Ort gehört genau diesem Pack)
  const P = (kurz, typ, x, level) => ({ id: T(kurz), type: T(typ), loc: ORT, level: level || 0, x });
  const placements = [
    P('hofladen', 'hofladen', 22),
    P('laterne1', 'laterne', 50),
    P('huehnerstall', 'huehnerstall', 64),
    P('huhn1', 'huhn', 100), P('huhn2', 'huhn', 118), P('huhn3', 'huhn', 138),
    P('moehrenkiste', 'moehrenkiste', 158),
    P('pony', 'pony', 194),
    P('futtertrog', 'futtertrog', 252),
    P('heuballen', 'heuballen', 274),
    P('kuh', 'kuh', 334),
    P('heuhaufen', 'heuhaufen', 352, 1),
    P('laterne2', 'laterne', 416),
    P('schaf1', 'schaf', 434), P('schaf2', 'schaf', 456),
    P('matschpfuetze', 'matschpfuetze', 486),
    P('schwein', 'schwein', 522),
    P('traktor', 'traktor', 556),
  ];

  // Heimplätze setzen, Hühner verschieden färben, Blickrichtungen mischen
  function hofStart(S) {
    for (const o of S.objects) {
      if (!o.id || o.id.indexOf(ID + ':') !== 0 || !o.state) continue;
      if (o.state.hx != null && o.state.hx < 0) o.state.hx = o.x;
      if (o.id === T('huhn2')) o.state.variant = 1;
      if (o.id === T('huhn3') || o.id === T('schaf2') || o.id === T('schwein')) o.state.dir = -1;
    }
  }

  PS.Packs.addTo(ID, {
    // Ort (02 §4.12); als Literal, damit build.py --budget ihn als Ort erkennt (Ortsbudget)
    locations: [{
      id: ORT, order: 46, group: null,
      icon: PS.Packs.def(ID).icons[T('scheune')],   // 7×7 (Vertrag); HD-Bild icon.bauernhof:scheune: Kern-Wunsch
      width: BREITE, fitW: 352,
      levels: [
        { floorY: BODEN, ceilY: null, walk: [6, BREITE - 6] },
        { floorY: LOFT, ceilY: LOFT_DECKE, walk: LOFT_WALK },
      ],
      stairs: [{ id: T('leiter'), a: { level: 0, x: LOFT_WALK[0] }, b: { level: 1, x: LOFT_WALK[0] }, len: 56 }],
      rooms: [],
      hotspots: [],
      entry: { level: 0, x: 10 },
      outdoor: true, sky: true,
      isOutdoor(x, y) { return !(x >= BX0 && x <= BX1 && y >= LOFT_DECKE); },
      landing(x, y) {
        if (inScheune(x) && y <= LOFT + 3 && y >= LOFT_DECKE - 30) return { level: 1, x: U.clamp(x, LOFT_WALK[0], LOFT_WALK[1]) };
        return { level: 0, x: U.clamp(x, 6, BREITE - 6) };
      },
      tapTarget(x, y) {
        if (inScheune(x) && y >= LOFT_DECKE - 4 && y <= LOFT + 5) return { level: 1, x: U.clamp(x, LOFT_WALK[0], LOFT_WALK[1]) };
        if (y >= 120) return { level: 0, x: U.clamp(x, 6, BREITE - 6) };
        return null;
      },
      dropRange(level, w) { return level === 1 ? [BX0 + 8, BX1 - 8 - w] : [0, BREITE - w]; },
      placeX(level, x, w) {
        const r = level === 1 ? [BX0 + 8, BX1 - 8 - w] : [0, BREITE - w];
        return U.clamp(Math.round(x), r[0], r[1]);
      },
      ground() { return BODEN; },
      roofLine: null,
      backdrop, backdropDyn, backdropSprite: 'ort.' + ORT,
      ambient: T('hof'),
    }],
    placements,
    render: [{ id: T('glanz'), z: 75, loc: null, draw: glanz }],
    newGame: hofStart, added: hofStart,
  });
})(globalThis.PS = globalThis.PS || {});
