// Pack „Schwimmbad“, Teil 3: Ort 'schwimmbad' (780 px, eine Ebene, drinnen), Aufstellung, Nacht, Lampenschein.
// Kulisse: helle Fliesenhalle mit Dachbindern, großen Fenstern (Tag/Nacht in backdropDyn), Mosaikwelle, Fischen;
// Fliesenboden. Die Becken zeichnen sich selbst unter die Bodenlinie. Nachts: gemütlich, mit Lampen warm.
// HD: backdropSprite 'ort.schwimmbad' (Tagbild samt Fenstern); backdropDyn legt nur noch Teile und Wasserlicht darüber.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'schwimmbad', ORT = 'schwimmbad';
  const N = (k) => ID + ':' + k;
  const BREITE = 780, BODEN = 158, DECKE = 64;
  const LAMPE = N('lampe');
  const BECKEN = { [N('becken')]: 1, [N('wellenbecken')]: 1, [N('planschbecken')]: 1 };

  // Farben (fest gemischt)
  const DECKE_COL = '#eef3f6', BINDER = C.woodLight, BINDER_D = C.wood;
  const WAND = '#dff3f3', FUGE = '#cbe8ea', WAND2 = '#bfe3ef', FUGE2 = '#a9d6e6';
  const WARM = '#fbefd6', FUGE_W = '#f0dfbd';
  const BAND = '#7cc3e3', BAND_D = U.mix('#7cc3e3', C.blue, 0.4);
  const BODEN_COL = '#eaf1f2', BODEN_D = '#c9dadd', BODEN_FUGE = '#d9e6e8';
  const RAHMEN = '#f6fbfc', RAHMEN_D = '#c2d6da', HIMMEL = '#cdeeff';
  const LICHT = C.lightWarm, LAMPE_AN = '#fff3b0', UNTERWASSER = '#9fe8ff', NACHT = '#141838';
  const FISCH = [C.orange, C.yellow, C.pink], FISCH_D = FISCH.map((c) => U.mix(c, C.ink, 0.25));
  const TOPF = C.orange, PALME = '#6cb86a', PALME_D = U.mix('#6cb86a', C.ink, 0.25), STAMM = C.woodDark;
  const WASSERLICHT = '#f4fdff';
  const FENSTER = [150, 286, 430, 566, 702];
  const WIMPEL = [C.red, C.yellow, C.blue, C.green, C.pink, C.orange];
  const OBERLICHT = '#d9f1fb';

  // Mosaikfisch (map, 7×4) an der Wand
  const FISCH_ROWS = ['..aa..b', '.aaaabb', 'awaaabb', '..aa..b'];
  function fisch(A, x, y, i) { A.map(x, y, FISCH_ROWS, { a: FISCH[i], b: FISCH_D[i], w: C.white }); }
  function palme(A, x) {   // Topfpalme ohne Umriss (Natur)
    A.R(x - 4, BODEN - 8, 9, 8, TOPF); A.R(x - 4, BODEN - 8, 9, 1, U.mix(TOPF, C.white, 0.3));
    A.R(x, BODEN - 24, 2, 16, STAMM);
    A.R(x - 8, BODEN - 27, 8, 2, PALME); A.R(x + 2, BODEN - 27, 8, 2, PALME); A.R(x - 6, BODEN - 30, 14, 3, PALME_D);
    A.R(x - 10, BODEN - 25, 3, 3, PALME); A.R(x + 9, BODEN - 25, 3, 3, PALME);
  }

  // Kulisse (statisch, wird je Ort zwischengespeichert); reicht nach oben für 4:3 (V.extra)
  function backdrop(A, S, view) {
    A.R(0, -60, BREITE, 124, DECKE_COL);
    // Decke: Querbalken, darunter eine bunte Wimpelkette (Oberlichter in backdropDyn)
    A.R(0, 40, BREITE, 3, BINDER); A.R(0, 43, BREITE, 1, BINDER_D);
    A.R(0, 47, BREITE, 1, C.greyLight);
    for (let x = 3, i = 0; x < BREITE; x += 10, i++) {
      const col = WIMPEL[i % WIMPEL.length];
      A.R(x, 48, 6, 2, col); A.R(x + 1, 50, 4, 1, col); A.R(x + 2, 51, 2, 1, col);
    }
    A.R(0, 61, BREITE, 3, BINDER_D);
    // Wand oben: helle Fliesen
    A.R(0, DECKE, BREITE, 86, WAND);
    for (let y = DECKE + 8; y < 150; y += 8) A.R(0, y, BREITE, 1, FUGE);
    for (let x = 4; x < BREITE; x += 8) A.R(x, DECKE, 1, 86, FUGE);
    // Wand unten: blaue Fliesen, darüber eine Mosaikwelle
    A.R(0, 150, BREITE, 40, WAND2);
    for (let y = 158; y < BODEN; y += 8) A.R(0, y, BREITE, 1, FUGE2);
    for (let x = 4; x < BREITE; x += 8) A.R(x, 150, 1, 40, FUGE2);
    for (let x = 0; x < BREITE; x += 16) { A.R(x, 146, 8, 2, BAND); A.R(x + 8, 144, 8, 2, BAND); A.R(x + 7, 145, 2, 1, BAND_D); }
    // Umkleidebereich: warme Fliesen
    A.R(66, DECKE, 74, 126, WARM);
    for (let y = DECKE + 8; y < BODEN; y += 8) A.R(66, y, 74, 1, FUGE_W);
    for (let x = 70; x < 140; x += 8) A.R(x, DECKE, 1, 126, FUGE_W);
    // Mosaikfische, Palmen
    fisch(A, 236, 124, 0); fisch(A, 252, 130, 1); fisch(A, 360, 120, 2); fisch(A, 470, 128, 0); fisch(A, 598, 118, 1);
    palme(A, 738); palme(A, 764);
    // Boden: Fliesen
    A.R(0, BODEN, BREITE, PS.H - BODEN, BODEN_COL);
    A.R(0, BODEN, BREITE, 1, BODEN_D);
    for (let x = 6; x < BREITE; x += 12) A.R(x, BODEN + 1, 1, PS.H - BODEN, BODEN_FUGE);
    for (let y = BODEN + 10; y < PS.H; y += 11) A.R(0, y, BREITE, 1, BODEN_FUGE);
  }

  // HD-Ortsbild (plan/04 §7, Blatt art/ort-schwimmbad.json): ort.schwimmbad enthält die Kulisse samt Oberlichtern und
  // Fenstern bei Tag. Bewegtes setzt backdropDyn darüber: Wolken hinter den Fensterkreuzen, nachts Nachtglas mit
  // Sternen (Teile ort.schwimmbad.*), Wasserlicht als Code (R2). Ohne geladenes Bild läuft backdrop wie bisher.
  const BILD = 'ort.' + ORT;
  const OBERLICHT_N = BILD + '.oberlicht.nacht', SPROSSEN_N = BILD + '.fenster.sprossen', WOLKE_N = BILD + '.wolke';
  const FENSTER_N = FENSTER.map((x, i) => BILD + '.fenster.nacht.' + i);
  const wolkeX = (t, i) => FENSTER[i] + (Math.floor(t * 1.5 + i * 13) % 38);
  function bewegtHD(A, S, nacht) {
    const t = S.time;
    if (nacht) {
      for (let x = 12; x < BREITE; x += 80) A.spr(OBERLICHT_N, Math.min(x, BREITE - 60) - 1, 37);
      for (let i = 0; i < FENSTER.length; i++) A.spr(FENSTER_N[i], FENSTER[i] - 2, 114);
    } else {
      for (let i = 0; i < FENSTER.length; i++) {
        A.spr(WOLKE_N, wolkeX(t, i), 81 + (i % 2) * 14);                       // Wolke zieht hinter dem Kreuz vorbei
        A.spr(SPROSSEN_N, FENSTER[i], 112);
      }
    }
    for (let i = 0; i < 8; i++) A.R2(170 + i * 66 + Math.sin(t * 0.9 + i * 1.7) * 4, 156 + (i % 3) * 7, 3, 1, WASSERLICHT);
  }

  // Bewegt: Fenster (Tag hellblau mit Wolke, Nacht nachtblau mit Sternen) und Wasserlicht an der Wand (< 2 Hz)
  function backdropDyn(A, S) {
    const t = S.time, nacht = PS.Cal.daylight(S) < 0.5;
    if (PS.Sprites && PS.Sprites.drawable(BILD)) { bewegtHD(A, S, nacht); return; }
    for (let i = 12; i < BREITE; i += 80) {                     // Oberlichter
      const x = Math.min(i, BREITE - 60);
      A.R(x - 1, 9, 58, 28, RAHMEN_D);
      A.R(x, 10, 56, 26, nacht ? C.glassNight : OBERLICHT);
      A.R(x + 27, 10, 2, 26, RAHMEN);
    }
    for (let i = 0; i < FENSTER.length; i++) {
      const fx = FENSTER[i];
      A.R(fx - 2, 70, 52, 44, RAHMEN_D);
      A.R(fx - 1, 71, 50, 42, RAHMEN);
      A.R(fx, 72, 48, 40, nacht ? C.glassNight : HIMMEL);
      if (nacht) { A.P(fx + 7 + i * 3, 78, LAMPE_AN); A.P(fx + 36 - i * 2, 98, LAMPE_AN); A.P(fx + 30, 80, C.white); }
      else {
        const wx = wolkeX(t, i);
        A.R(wx, 78 + (i % 2) * 14, 9, 3, C.white); A.R(wx + 2, 77 + (i % 2) * 14, 5, 1, C.white);
      }
      A.R(fx + 23, 72, 2, 40, RAHMEN); A.R(fx, 91, 48, 2, RAHMEN);
    }
    // Wasserlicht: helle Flecken wandern langsam über die blauen Fliesen
    for (let i = 0; i < 8; i++) {
      const x = 170 + i * 66 + Math.round(Math.sin(t * 0.9 + i * 1.7) * 4);
      A.R(x, 156 + (i % 3) * 7, 3, 1, WASSERLICHT);
    }
  }

  // Nacht: ohne Licht gedämpft, mit Lampen warm (nie schwarz, 03 §1.8)
  function nacht(A, S, view, dark) {
    const g = A.g();
    let licht = false;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.type === LAMPE && o.loc === ORT && o.state.on) { licht = true; break; }
    }
    const ex = (view && view.extra) || 0, x0 = view && typeof view.camX === 'number' ? view.camX : 0;
    const w = view && view.viewW ? view.viewW : BREITE, h = (view && view.H) || PS.H;
    g.globalAlpha = dark * (licht ? 0.14 : 0.38);
    A.R(x0, -ex, w, h + ex, NACHT);
    if (licht) { g.globalAlpha = dark * 0.12; A.R(x0, -ex, w, h + ex, LICHT); }
    g.globalAlpha = 1;
  }

  // Lampenschein (HD-Fix glow): fünf runde Scheiben außen → Kern (Pivot Mitte, art schein.lampe.*) mit steigendem
  // Alpha unter der Kuppel, zusammen in der Mitte ≈ 0,4·dark; ohne Bild das alte Rechteck
  const SCHEIN_LAMPE = ['aussen', 'weit', 'mitte', 'nah', 'kern'].map((k) => N('schein.lampe.' + k));
  const SCHEIN_ALPHA = [0.06, 0.07, 0.09, 0.11, 0.13];
  function schein(A, g, namen, cx, cy, k) {
    if (!PS.Sprites || !PS.Sprites.drawable(namen[0])) return false;
    for (let i = 0; i < namen.length; i++) { g.globalAlpha = SCHEIN_ALPHA[i] * k; A.spr(namen[i], cx, cy); }
    g.globalAlpha = 1;
    return true;
  }

  // Glanz (z 75, nach der Nacht): Lampenschein und Unterwasserlicht der Becken
  function glanz(A, S) {
    const dark = 1 - PS.Cal.daylight(S);
    if (dark < 0.05) return;
    const g = A.g();
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.held || o.loc !== ORT) continue;
      if (o.type === LAMPE && o.state.on) {
        const r = PS.Loc.of(o).objRect(o), x = Math.round(r.x), y = Math.round(r.y);
        if (!schein(A, g, SCHEIN_LAMPE, x + 6, y + 11, dark)) {
          g.globalAlpha = 0.16 * dark;
          A.R(x - 8, y + r.h, 28, 22, LICHT);
          g.globalAlpha = 1;
        }
        if (PS.Sprites && PS.Sprites.drawable(LAMPE + '.an')) { A.R2(x + 2, y + 5.5, 8, 1, LAMPE_AN); A.R2(x + 4, y + 6.5, 4, 1, LAMPE_AN); }
        else A.R(x + 2, y + 6, 8, 1, LAMPE_AN);
      } else if (BECKEN[o.type]) {
        const r = PS.Loc.of(o).objRect(o), x = Math.round(r.x), fy = Math.round(r.y + r.h);
        g.globalAlpha = 0.3 * dark;
        A.R(x + 4, fy + 2, r.w - 8, 6, UNTERWASSER);
        g.globalAlpha = 1;
        for (let k = x + 12; k < x + r.w - 8; k += 30) A.R(k, fy + 5, 2, 2, LAMPE_AN);
      }
    }
    g.globalAlpha = 1;
  }

  // Aufstellung (der Ort gehört genau diesem Pack)
  const P = (kurz, typ, x) => ({ id: N(kurz), type: N(typ), loc: ORT, level: 0, x });
  const placements = [
    P('eingang', 'eingang', 4),
    P('kiosk', 'kiosk', 32),
    P('kabine1', 'kabine', 70),
    P('kabine2', 'kabine', 94),
    P('dusche', 'dusche', 118),
    P('elefant', 'elefant', 136),
    P('planschbecken', 'planschbecken', 164),
    P('rutsche', 'rutsche', 222),
    P('becken', 'becken', 262),
    P('hochstuhl', 'hochstuhl', 522),
    P('wellenbecken', 'wellenbecken', 544),
    P('sprungbrett', 'sprungbrett', 544),
    P('liege1', 'liege', 658),
    P('liege2', 'liege', 694),
    P('lampe1', 'lampe', 60),
    P('lampe2', 'lampe', 216),
    P('lampe3', 'lampe', 380),
    P('lampe4', 'lampe', 618),
  ];

  // Farben der zweiten Kabine und Liege (o.state.variant), Ringe am Grund (newGame / added)
  function badStart(S) {
    S.ext[ID].bahnen = 1;
    for (const o of S.objects) {
      if (!o.id || o.id.indexOf(ID + ':') !== 0 || !o.state) continue;
      if (o.id === N('kabine2') || o.id === N('liege2')) o.state.variant = 1;
      if (o.id === N('kabine2')) o.state.farbe = 3;
    }
  }

  // Das Wasser unter der Bodenlinie treffen die Becken selbst (type.hit in 10-dinge): Antippen wirkt wie auf das
  // Becken, eine ausgewählte Figur geht hinein.

  PS.Packs.addTo(ID, {
    // Ort (02 §4.12); als Literal, damit build.py --budget ihn als Ort erkennt (Grenze 90 KB)
    locations: [{
      id: ORT, order: 63, group: null,
      icon: PS.Packs.def(ID).icons[N('schwimmring')],
      width: BREITE, fitW: 352, focusX: 390,
      levels: [{ floorY: BODEN, ceilY: DECKE, walk: [6, BREITE - 6] }],
      stairs: [],
      rooms: [{ id: N('halle'), level: 0, x0: 0, x1: BREITE, y0: DECKE, y1: BODEN, paper: WAND, paper2: FUGE, pattern: 'tiles', floor: 'tile' }],
      entry: { level: 0, x: 18 },
      outdoor: false, sky: false,
      isOutdoor() { return false; },
      landing(x) { return { level: 0, x: U.clamp(x, 6, BREITE - 6) }; },
      tapTarget(x, y) { return y >= DECKE - 4 ? { level: 0, x: U.clamp(x, 6, BREITE - 6) } : null; },
      dropRange(level, w) { return [0, BREITE - w]; },
      placeX(level, x, w) { return U.clamp(Math.round(x), 0, BREITE - w); },
      ground() { return BODEN; },
      roofLine: null,
      backdrop, backdropDyn, night: nacht,
      backdropSprite: 'ort.schwimmbad',
      ambient: N('halle'),
    }],
    placements,
    render: [{ id: N('glanz'), z: 75, loc: ORT, draw: glanz }],
    newGame: badStart, added: badStart,
  });
})(globalThis.PS = globalThis.PS || {});
