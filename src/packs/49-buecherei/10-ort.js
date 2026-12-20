// Pack „Bücherei & Museum“, Teil 2: Ort 'buecherei' (02 §4.12), ein altes Haus im Schnitt. Links Lesesaal, rechts
// durch den Torbogen das Museum, oben Giebel mit Buch-Fenster und Kupferdach ('dach'). Kulisse hell, ohne Umriss.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'buecherei', ORT = 'buecherei';
  const BREITE = 560, BODEN = 190, DECKE = 110, DACH = 104;
  const LINKS = 16, RECHTS = 544, BOGEN = 290;          // Außenwände (4 px) und Innenwand mit Torbogen

  const PAPIER_L = '#fbe6c4', PAPIER_L2 = '#f3d8ad', PAPIER_M = '#e4e7f7', PAPIER_M2 = '#d2d8ef';
  const WAND = '#efe2c8', WAND_D = U.mix('#efe2c8', C.ink, 0.15), WAND_H = U.mix('#efe2c8', C.white, 0.5);
  const KUPFER = '#7fb8a8';
  const VERTAEF = U.mix(C.woodLight, C.white, 0.35), VERTAEF_D = U.mix(C.woodLight, C.ink, 0.1);
  const FLIESE = U.mix(C.slab, C.white, 0.2), FLIESE_D = C.slabDark;
  const WIMPEL = [C.red, C.yellow, C.blue, C.green, C.pink, C.orange, C.purple];
  const RAHMEN = C.woodDark, GLAS_TAG = C.glass, GLAS_NACHT = C.glassNight, STERN = '#fff3b0';
  const STAUB = '#fff6d8', WEG = '#e9dcc4', WEG_D = U.mix('#e9dcc4', C.ink, 0.15);
  const FENSTER = [[58, 118], [216, 118], [512, 118]];   // links oben, 16×30, oben gerundet

  // Theme-abhängige Farben (Jahreszeit): nur neu rechnen, wenn sie sich ändern
  let farbKey = '', F = null;
  function farben(A) {
    const gras = A.theme('gras', C.grass), dach = A.theme('dach', KUPFER);
    if (gras + dach !== farbKey) {
      farbKey = gras + dach;
      F = { gras, grasD: A.theme('grasDunkel', C.grassDark), grasH: A.theme('grasHell', C.grassLight),
        laub: A.theme('laub', C.green), dach, dachD: U.mix(dach, C.ink, 0.25), dachH: U.mix(dach, C.white, 0.35) };
    }
    return F;
  }

  // ---------------------------------------------------------------------------
  // Statischer Hintergrund (vom Kern je Ort zwischengespeichert)
  function backdrop(A, S) {
    const R = A.R, P = A.P, f = farben(A);
    // Wiese und Weg draußen, Erde unter dem Haus
    R(0, BODEN, BREITE, 26, f.gras); R(0, BODEN, BREITE, 1, f.grasH); R(0, 206, BREITE, 14, f.grasD);
    R(0, 197, LINKS, 4, WEG); R(RECHTS, 197, BREITE - RECHTS, 4, WEG); R(0, 201, LINKS, 1, WEG_D);
    for (let i = 0; i < 24; i++) { const x = 9 + i * 23, y = 208 + (i * 5) % 7; P(x, y, f.grasH); P(x + 1, y - 1, f.grasH); }
    // Büsche draußen
    R(2, 180, 12, 10, f.laub); R(4, 177, 8, 3, f.laub); R(546, 180, 12, 10, f.laub); R(548, 177, 8, 3, f.laub);
    P(5, 182, C.pink); P(10, 184, C.yellow); P(550, 183, C.pink); P(555, 181, C.white);

    // Lesesaal: Streifentapete, Vertäfelung
    R(LINKS, DECKE, BOGEN - LINKS, BODEN - DECKE, PAPIER_L);
    for (let x = LINKS + 8; x < BOGEN - 2; x += 8) R(x, DECKE, 2, BODEN - DECKE - 14, PAPIER_L2);
    R(LINKS + 4, BODEN - 14, BOGEN - LINKS - 4, 14, VERTAEF);
    R(LINKS + 4, BODEN - 14, BOGEN - LINKS - 4, 1, VERTAEF_D);
    for (let x = LINKS + 14; x < BOGEN; x += 22) R(x, BODEN - 12, 1, 10, VERTAEF_D);
    // Museum: Rautenpunkte, Bilderleiste, Sockel
    R(BOGEN, DECKE, RECHTS - BOGEN - 4, BODEN - DECKE, PAPIER_M);
    for (let y = DECKE + 8, k = 0; y < BODEN - 8; y += 14, k++) {
      for (let x = BOGEN + 10 + (k % 2) * 8; x < RECHTS - 4; x += 16) { P(x, y, PAPIER_M2); P(x - 1, y + 1, PAPIER_M2); P(x + 1, y + 1, PAPIER_M2); P(x, y + 2, PAPIER_M2); }
    }
    R(BOGEN + 4, 134, RECHTS - BOGEN - 4, 1, VERTAEF_D);
    R(BOGEN + 4, BODEN - 6, RECHTS - BOGEN - 4, 6, PAPIER_M2);

    // Böden: Holzdielen im Lesesaal, Steinfliesen im Museum
    R(LINKS, BODEN, BOGEN - LINKS + 4, 3, C.wood); R(LINKS, BODEN, BOGEN - LINKS + 4, 1, C.woodLight);
    for (let x = LINKS + 12; x < BOGEN; x += 18) P(x, BODEN + 1, C.woodDark);
    R(BOGEN, BODEN, RECHTS - BOGEN, 3, FLIESE);
    for (let x = BOGEN + 10; x < RECHTS; x += 12) R(x, BODEN, 1, 3, FLIESE_D);
    R(LINKS, BODEN + 3, RECHTS - LINKS, 1, C.slabDark);

    // Wände: außen links mit Eingang, außen rechts, Innenwand mit Torbogen
    R(LINKS, DACH, 4, BODEN - DACH - 34, WAND); R(LINKS, DACH, 1, BODEN - DACH - 34, WAND_D);
    R(LINKS - 1, BODEN - 34, 6, 2, WAND_D);
    R(RECHTS - 4, DACH, 4, BODEN - DACH, WAND); R(RECHTS - 1, DACH, 1, BODEN - DACH, WAND_D);
    R(BOGEN, DECKE, 4, BODEN - DECKE - 34, WAND); R(BOGEN + 3, DECKE, 1, BODEN - DECKE - 34, WAND_D);
    P(BOGEN - 1, BODEN - 34, WAND); P(BOGEN + 4, BODEN - 34, WAND);   // Bogen gerundet
    R(BOGEN - 2, BODEN - 35, 8, 1, WAND_H);

    // Wimpelkette im Lesesaal
    R(LINKS + 6, DECKE + 4, BOGEN - LINKS - 10, 1, C.inkSoft);
    for (let i = 0, x = LINKS + 8; x < BOGEN - 8; x += 13, i++) {
      const col = WIMPEL[i % WIMPEL.length];
      R(x, DECKE + 5, 5, 1, col); R(x + 1, DECKE + 6, 3, 1, col); P(x + 2, DECKE + 7, col);
    }

    // Decke, Gesims mit Zahnfries, Giebel mit rundem Fenster, Kupferdach
    R(LINKS, DACH, RECHTS - LINKS, DECKE - DACH, C.slab); R(LINKS, DECKE - 1, RECHTS - LINKS, 1, C.slabDark);
    R(LINKS - 6, DACH - 4, RECHTS - LINKS + 12, 4, WAND); R(LINKS - 6, DACH - 4, RECHTS - LINKS + 12, 1, WAND_H);
    for (let x = LINKS - 2; x < RECHTS + 4; x += 12) R(x, DACH - 2, 3, 2, WAND_D);
    // Kupferdach als gestuftes Dreieck (Reihen mit heller Kante), davor das helle Giebelfeld
    const cx = Math.round((LINKS + RECHTS) / 2);
    for (let i = 0; i < 9; i++) {
      const hw = 280 - i * 31, y = DACH - 8 - i * 4;
      R(cx - hw, y, hw * 2, 4, f.dach); R(cx - hw, y, hw * 2, 1, f.dachH); R(cx + hw - 3, y + 1, 3, 3, f.dachD);
      if (i > 0 && i < 7) R(cx - hw + 26, y, hw * 2 - 52, 4, WAND);
    }
    R(cx - 8, DACH - 46, 16, 2, f.dachD);
    // rundes Giebelfenster mit Buch-Zeichen
    R(cx - 7, DACH - 33, 14, 18, RAHMEN); R(cx - 9, DACH - 30, 18, 12, RAHMEN);
    R(cx - 6, DACH - 32, 12, 16, WAND_H); R(cx - 8, DACH - 29, 16, 10, WAND_H);
    A.map(cx - 3, DACH - 28, ICON.rows, ICON.pal);
  }

  // Bewegter Hintergrund: Fenster (Glas tagsüber hell, nachts dunkelblau mit Sternen), Sonnenstäubchen.
  // HD (plan/04 §7): Ist das Ortsbild ort.buecherei da, enthält es die Tagfenster; nachts kommt je Fenster das Teil
  // ort.buecherei.fenster.nacht darüber (Pivot = Fensterecke FENSTER[i]). Ohne Ortsbild zeichnet der Code wie bisher.
  const BILD = 'ort.' + ORT, FENSTER_NACHT = BILD + '.fenster.nacht';
  const bildDa = (name) => !!PS.Sprites && PS.Sprites.drawable(name);
  function backdropDyn(A, S) {
    const R = A.R, P = A.P, dl = PS.Cal.daylight(S), nacht = dl < 0.5, t = S.time;
    const hd = bildDa(BILD), hdNacht = hd && nacht && bildDa(FENSTER_NACHT);
    for (let i = 0; i < FENSTER.length; i++) {
      const x = FENSTER[i][0], y = FENSTER[i][1];
      if (hdNacht) { A.spr(FENSTER_NACHT, x, y); continue; }
      if (hd && !nacht) continue;
      R(x, y + 2, 16, 28, RAHMEN); R(x + 2, y, 12, 2, RAHMEN);
      const glas = nacht ? GLAS_NACHT : GLAS_TAG;
      R(x + 1, y + 3, 14, 26, glas); R(x + 3, y + 1, 10, 2, glas);
      R(x + 7, y + 1, 2, 28, RAHMEN); R(x + 1, y + 14, 14, 1, RAHMEN);
      if (nacht) { P(x + 3, y + 5, STERN); P(x + 12, y + 9, STERN); P(x + 4, y + 20, STERN); }
      else { P(x + 3, y + 4, C.white); R(x + 2, y + 5, 1, 3, C.white); }
      R(x - 1, y + 30, 18, 2, WAND_D);
    }
    if (nacht) return;
    // Stäubchen tanzen langsam im Licht vor den Fenstern des Lesesaals (Halbpixel-Raster, plan/04 §5.3)
    for (let i = 0; i < 4; i++) {
      const x = 70 + i * 46 + Math.sin(t * 0.3 + i * 1.7) * 10;
      const y = 140 + Math.sin(t * 0.5 + i * 2.1) * 12 + i * 3;
      A.R2(x, y, 1, 1, STAUB);
    }
  }

  // Ortssymbol für die Ortsleiste: aufgeschlagenes Bilderbuch
  const ICON = {
    rows: ['.......', 'rr...rr', 'rwwrwwr', 'rwbrgwr', 'rwwrwwr', 'rrrrrrr', '.......'],
    pal: { r: C.red, w: '#fff3b0', b: C.blue, g: C.green },
  };

  PS.Packs.addTo(ID, {
    locations: [{
      id: ORT, icon: ICON, order: 49, group: null, hotspots: [],
      width: BREITE, fitW: 352,
      levels: [{ floorY: BODEN, ceilY: DECKE, walk: [6, BREITE - 6] }],
      stairs: [],
      rooms: [
        { id: ID + ':lesesaal', level: 0, x0: LINKS + 4, x1: BOGEN, y0: DECKE, y1: BODEN, paper: PAPIER_L, paper2: PAPIER_L2, pattern: 'stripes', floor: 'wood' },
        { id: ID + ':museum', level: 0, x0: BOGEN + 4, x1: RECHTS - 4, y0: DECKE, y1: BODEN, paper: PAPIER_M, paper2: PAPIER_M2, pattern: 'diamonds', floor: 'tile' },
      ],
      entry: { level: 0, x: 8 },
      outdoor: false, sky: true,
      isOutdoor(x, y) { return x < LINKS || x > RECHTS || y < DACH; },
      ground() { return BODEN; },
      roofLine: null,
      backdrop, backdropDyn, backdropSprite: BILD,
      ambient: ID + ':lesesaal',
    }],
  });
})(globalThis.PS = globalThis.PS || {});
