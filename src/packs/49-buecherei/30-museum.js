// Pack „Bücherei & Museum“, Teil 4: das Museum (02 §4.2/§4.3/§4.8). Nichts Unheimliches: keine Waffen, keine
// Rüstungen, keine aufgespießten Tiere; der Dino ist ein lächelndes Skelett mit rosigem Bäckchen.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'buecherei', ORT = 'buecherei';
  const API = (PS.Packs.def(ID) || {}).api || {};
  const TYP = API.TYP, POSE = API.POSE, SND = API.SND;
  const N = (k) => ID + ':' + k;
  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const puff = (S, o, kind, x, y, n, opts) => API.puffAn(S, o, kind, x, y, n, opts);
  const seit = (S, v) => (typeof v === 'number' ? S.time - v : 99);
  const staunen = (S, c, art) => PS.Feelings.cause(S, c, art || 'inspiriert', { staerke: 1, quelle: ID });

  // Farben (einmal gemischt)
  const GOLD = '#e8c25a', GOLD_H = U.mix('#e8c25a', C.white, 0.45), GOLD_D = U.mix('#e8c25a', C.ink, 0.3);
  const STEIN = C.stone, STEIN_H = U.mix(C.stone, C.white, 0.4), STEIN_D = U.mix(C.stone, C.ink, 0.3);
  const KNOCHEN = '#f7efda', KNOCHEN_D = '#ad9670', KNOCHEN_S = '#e2d4b2';
  const MUSCHEL = '#f6c3c8', MUSCHEL_D = U.mix('#f6c3c8', C.ink, 0.25), MUSCHEL_IN = '#f39aab';
  const LILA = '#b48ae6', LILA_D = U.mix('#b48ae6', C.ink, 0.3), LILA_H = U.mix('#b48ae6', C.white, 0.5);
  const TUERKIS = '#5fd0c4', TUERKIS_D = U.mix('#5fd0c4', C.ink, 0.3), TUERKIS_H = U.mix('#5fd0c4', C.white, 0.5);
  const ROSA = '#f49ac1', ROSA_D = U.mix('#f49ac1', C.ink, 0.3), ROSA_H = U.mix('#f49ac1', C.white, 0.5);
  const MEER = '#7fc8f0', LAND = C.green, MESSING = '#d9b25a', MESSING_D = U.mix('#d9b25a', C.ink, 0.3);
  const HIMMEL = '#c9ecff', NACHTBLAU = '#34407a', WIRBEL = '#6f86d6', DORF = '#2a3160', HELL = '#fff3b0';
  const SAND = '#f5dc9b', SAND_D = U.mix('#f5dc9b', C.ink, 0.18), FOSSIL = '#c4b089', FOSSIL_D = U.mix('#c4b089', C.ink, 0.4);
  const POLSTER = '#4f8f9a', POLSTER_H = U.mix('#4f8f9a', C.white, 0.35), POLSTER_D = U.mix('#4f8f9a', C.ink, 0.3);
  const HOLZ = C.wood, HOLZ_D = C.woodDark, HOLZ_H = C.woodLight, WEISS = C.white;

  // ---------------------------------------------------------------------------
  // Gemälde 22×18 (Wand 30): Goldrahmen, Leinwand 16×12, Motiv aus o.state.variant (gespeichert).
  // bewegt: die ersten 3 s nach dem Antippen (oder solange jemand davorsteht)
  const MOTIVE = [
    // 0 Sonnenblumen in der Vase
    function (x, y, t, b) {
      const d = b ? Math.floor(t * 3) % 2 : 0;
      R(x, y, 16, 12, '#f3e6c8'); R(x, y + 10, 16, 2, HOLZ_H);
      R(x + 6, y + 6, 4, 4, C.blue); P(x + 7, y + 7, HIMMEL); R(x + 7, y + 3, 1, 3, C.grassDark); R(x + 9, y + 4, 1, 2, C.grassDark);
      R(x + 4, y + 1 + d, 3, 3, C.yellow); P(x + 5, y + 2 + d, C.brown); R(x + 9, y + 2 - d, 3, 3, C.yellow); P(x + 10, y + 3 - d, C.brown);
      R(x + 7, y, 2, 2, C.orange);
    },
    // 1 Meer mit Segelboot
    function (x, y, t, b) {
      const d = b ? Math.floor(t * 2) % 2 : 0;
      R(x, y, 16, 7, HIMMEL); R(x, y + 7, 16, 5, MEER); R(x + 1, y + 1, 2, 2, C.yellow);
      R(x + 5, y + 6 + d, 6, 2, C.brown); R(x + 8, y + 1 + d, 1, 5, HOLZ_D); R(x + 9, y + 2 + d, 3, 4, WEISS);
      P(x + 2 + d, y + 9, WEISS); P(x + 12 - d, y + 10, WEISS);
    },
    // 2 Sternennacht über dem Dorf (Wirbel ziehen beim Antippen)
    function (x, y, t, b) {
      const d = b ? Math.floor(t * 2) % 4 : 0, k = b ? Math.floor(t * 2) % 2 : 0;
      R(x, y, 16, 12, NACHTBLAU); R(x + 1 + d, y + 3, 6, 1, WIRBEL); R(x + 5 - d, y + 5, 7, 1, WIRBEL);
      R(x + 12, y + 1, 3, 3, HELL); P(x + 3, y + 1, k ? WEISS : HELL); P(x + 9, y + 2, k ? HELL : WEISS); P(x + 7, y + 7, WEISS);
      R(x, y + 9, 16, 3, DORF); P(x + 5, y + 10, C.yellow); P(x + 10, y + 10, C.yellow); R(x + 2, y + 5, 2, 7, C.grassDark);
    },
    // 3 Bildnis einer Katze (zwinkert beim Antippen)
    function (x, y, t, b) {
      const zu = b && Math.floor(t * 2) % 2;
      R(x, y, 16, 12, '#fbd9e4'); R(x + 4, y + 3, 8, 6, C.orange); P(x + 4, y + 2, C.orange); P(x + 11, y + 2, C.orange);
      if (zu) { R(x + 5, y + 5, 2, 1, C.ink); R(x + 9, y + 5, 2, 1, C.ink); } else { P(x + 6, y + 5, C.ink); P(x + 9, y + 5, C.ink); }
      P(x + 8, y + 6, C.pink); R(x + 5, y + 9, 6, 3, C.orange); R(x + 12, y + 8 - (zu ? 1 : 0), 1, 3, C.orange);
    },
    // 4 Berge mit aufgehender Sonne und Wolke
    function (x, y, t, b) {
      const s = b ? 1 : 0, w = b ? Math.floor(t * 2) % 5 : 0;
      R(x, y, 16, 12, HIMMEL); R(x + 10, y + 3 - s, 3, 3, C.yellow);
      R(x + 1, y + 6, 7, 6, C.grey); R(x + 2, y + 4, 5, 2, C.grey); R(x + 3, y + 3, 3, 1, WEISS);
      R(x + 7, y + 7, 8, 5, STEIN); R(x + 9, y + 6, 4, 1, WEISS);
      R(x, y + 10, 16, 2, C.grass); R(x + 1 + w, y + 1, 4, 1, WEISS);
    },
    // 5 Obstschale (der Apfel hüpft)
    function (x, y, t, b) {
      const h = b ? Math.round(Math.abs(Math.sin(t * 8)) * 2) : 0;
      R(x, y, 16, 12, '#e9f2d8'); R(x, y + 10, 16, 2, HOLZ_H);
      R(x + 3, y + 7, 10, 2, C.blue); R(x + 4, y + 9, 8, 1, U.mix(C.blue, C.ink, 0.3));
      R(x + 4, y + 4 - h, 3, 3, C.red); P(x + 5, y + 3 - h, C.grassDark); R(x + 7, y + 5, 3, 2, C.orange);
      R(x + 10, y + 4, 2, 3, C.yellow); P(x + 9, y + 6, C.purple); P(x + 11, y + 6, C.purple);
    },
  ];
  function variante(s, o) {
    if (typeof s.variant === 'number' && s.variant >= 0 && s.variant < 6) return s.variant;
    let h = 0;
    const id = (o && o.id) || '';
    for (let i = 0; i < id.length; i++) h = (h + id.charCodeAt(i)) % 6;
    return h;
  }
  function drawGemaelde(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    box(x, y, 22, 18, GOLD, HOLZ_D);
    R(x + 1, y + 1, 20, 1, GOLD_H); R(x + 2, y + 2, 18, 14, GOLD_D);
    const bewegt = seit(S, s._ab) < 3 || (S.chars && !!API.nutzer(S, o));
    MOTIVE[variante(s, o)](x + 3, y + 3, S.time, bewegt);
  }

  // Riesenmuschel 20×18 auf einem Steinsockel
  function drawMuschel(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    box(x + 4, y + 10, 12, 8, STEIN); R(x + 5, y + 11, 10, 1, STEIN_H); R(x + 3, y + 9, 14, 2, STEIN_D);
    R(x + 6, y + 5, 9, 4, MUSCHEL); R(x + 8, y + 3, 6, 2, MUSCHEL); R(x + 11, y + 1, 3, 2, MUSCHEL); P(x + 13, y, MUSCHEL_D);
    R(x + 6, y + 6, 3, 3, MUSCHEL_IN); P(x + 10, y + 5, MUSCHEL_D); P(x + 12, y + 4, MUSCHEL_D); P(x + 13, y + 2, MUSCHEL_D);
    R(x + 8, y + 8, 7, 1, MUSCHEL_D); P(x + 9, y + 3, WEISS);
    if (seit(S, s._ab) < 1.5) { const k = Math.floor(S.time * 4) % 2; P(x + 4 + k, y + 4, MEER); P(x + 3, y + 2 + k, MEER); }
  }

  // Kristalle 18×22: lila, türkis und rosa Spitzen auf einem Stein; ein Glanzpunkt wandert langsam
  function drawKristalle(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const hell = seit(S, s._ab) < 1.5;
    box(x + 1, y + 16, 16, 6, STEIN); R(x + 2, y + 17, 14, 1, STEIN_H);
    R(x + 3, y + 8, 3, 8, LILA); R(x + 4, y + 6, 1, 2, LILA); R(x + 5, y + 9, 1, 7, LILA_D); P(x + 3, y + 9, hell ? WEISS : LILA_H);
    R(x + 7, y + 3, 4, 13, TUERKIS); R(x + 8, y + 1, 2, 2, TUERKIS); R(x + 10, y + 4, 1, 12, TUERKIS_D);
    R(x + 8, y + 4, 1, 9, hell ? WEISS : TUERKIS_H);
    R(x + 12, y + 9, 3, 7, ROSA); R(x + 13, y + 7, 1, 2, ROSA); R(x + 14, y + 10, 1, 6, ROSA_D); P(x + 12, y + 10, hell ? WEISS : ROSA_H);
    const g = Math.floor(S.time) % 3;
    P(g === 0 ? x + 4 : g === 1 ? x + 9 : x + 13, g === 0 ? y + 7 : g === 1 ? y + 2 : y + 8, WEISS);
  }

  // Langhals-Dino 64×44: lächelndes Skelett auf einem Sockel. Antippen: Hals und Schwanz wackeln 2,2 s.
  // Knochen mit Umriss: erst alle Umrisse, dann alle Füllungen (so verschmelzen die Wirbel zu einer Linie).
  const BEINE = [17, 23, 39, 45];
  function drawDino(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const a = seit(S, s._ab), k = a < 2.2 ? (2.2 - a) / 2.2 : 0;
    const sway = Math.round(Math.sin(a * 7) * 3 * k), wag = Math.round(Math.sin(a * 9) * 3 * k);
    const hx = x + 49 + sway, hy = y + 1;
    box(x + 6, y + 40, 52, 4, STEIN); R(x + 7, y + 41, 50, 1, STEIN_H);
    // Umrisse: Beine, Wirbelsäule, Schwanz, Hals
    for (let i = 0; i < 4; i++) { R(x + BEINE[i] - 1, y + 24, 4, 14, KNOCHEN_D); R(x + BEINE[i] - 1, y + 37, 5, 3, KNOCHEN_D); }
    R(x + 10, y + 17, 10, 4, KNOCHEN_D); R(x + 18, y + 15, 26, 4, KNOCHEN_D); R(x + 42, y + 16, 8, 4, KNOCHEN_D);
    for (let i = 1; i <= 6; i++) R(x + 10 - i * 2 - 1, y + 18 + i + Math.round((wag * i) / 6) - 1, 4, 4, KNOCHEN_D);
    for (let i = 0; i < 8; i++) R(x + 48 + i + Math.round((sway * i) / 7) - 1, y + 15 - Math.floor(i * 1.5) - 1, 4, 4, KNOCHEN_D);
    // Füllungen
    for (let i = 0; i < 4; i++) { R(x + BEINE[i], y + 24, 2, 14, KNOCHEN); R(x + BEINE[i], y + 38, 3, 1, KNOCHEN); }
    R(x + 11, y + 18, 8, 2, KNOCHEN); R(x + 19, y + 16, 24, 2, KNOCHEN); R(x + 43, y + 17, 6, 2, KNOCHEN);
    for (let i = 1; i <= 6; i++) R(x + 10 - i * 2, y + 18 + i + Math.round((wag * i) / 6), 2, 2, KNOCHEN);
    for (let i = 0; i < 8; i++) R(x + 48 + i + Math.round((sway * i) / 7), y + 15 - Math.floor(i * 1.5), 2, 2, KNOCHEN);
    for (let i = 0; i < 8; i++) P(x + 13 + i * 4, y + (i > 1 && i < 7 ? 16 : 18), KNOCHEN_S);
    // Becken und Schulter, Rippen dazwischen
    box(x + 13, y + 19, 13, 7, KNOCHEN, KNOCHEN_D); box(x + 35, y + 19, 13, 7, KNOCHEN, KNOCHEN_D);
    P(x + 19, y + 22, KNOCHEN_D); P(x + 41, y + 22, KNOCHEN_D);
    for (let i = 0; i < 4; i++) R(x + 28 + i * 2, y + 18, 1, i === 0 || i === 3 ? 7 : 8, KNOCHEN_D);
    // Kopf: rundlich, großes Auge mit Glanz, Lächeln, rosiges Bäckchen
    box(hx, hy, 12, 7, KNOCHEN, KNOCHEN_D); R(hx + 1, hy + 1, 10, 1, WEISS);
    R(hx + 3, hy + 2, 2, 2, C.ink); P(hx + 3, hy + 2, WEISS); P(hx + 10, hy + 2, KNOCHEN_D);
    P(hx + 6, hy + 4, C.inkSoft); R(hx + 7, hy + 5, 2, 1, C.inkSoft); P(hx + 9, hy + 4, C.inkSoft);
    R(hx + 2, hy + 4, 2, 1, C.cheek);
  }

  // Globus 16×22: Kugel 12×12 mit Meer und Land, das vorbeizieht; Messingbogen, Holzfuß
  const KUGEL = [4, 8, 10, 10, 12, 12, 12, 12, 10, 10, 8, 4];
  const LAND_ROWS = [
    '......##..............##', '.....####......###...###', '....######....#####..###', '.....#####....######..##',
    '......###......#####....', '#......##.......###.....', '##......#........#....##', '###.............###..###',
    '.##..##.........####..##', '.....###..........##....', '......##................', '........................',
  ].map((r) => r.split('').map((ch) => ch === '#'));
  const extra = (u) => (u < 4 ? 8 * u - u * u : 16);
  function globusPhase(S, s) { return S.time * 0.8 + (typeof s._off === 'number' ? s._off : 0) + extra(seit(S, s._ab)); }
  /** Globus anschubsen: dreht 4 s schneller, ohne zu springen (Phase läuft stetig weiter). */
  function globusSchwung(S, o) {
    const s = o.state;
    s._off = ((typeof s._off === 'number' ? s._off : 0) + extra(seit(S, s._ab))) % 24;
    s._ab = S.time;
  }
  function drawGlobus(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    R(x + 4, y + 20, 8, 2, HOLZ_D); R(x + 5, y + 19, 6, 1, HOLZ); R(x + 7, y + 14, 2, 5, MESSING);
    R(x + 14, y + 3, 1, 10, MESSING); P(x + 13, y + 2, MESSING); P(x + 13, y + 13, MESSING); R(x + 7, y, 2, 2, MESSING_D);
    const off = ((Math.floor(globusPhase(S, s)) % 24) + 24) % 24;
    const gx = x + 1, gy = y + 2;
    for (let r = 0; r < 12; r++) {
      const wr = KUGEL[r], l = 6 - (wr >> 1), row = LAND_ROWS[r];
      R(gx + l, gy + r, wr, 1, MEER);
      let start = -1;
      for (let i = 0; i <= wr; i++) {
        const land = i < wr && row[(l + i + off) % 24];
        if (land && start < 0) start = i;
        else if (!land && start >= 0) { R(gx + l + start, gy + r, i - start, 1, LAND); start = -1; }
      }
    }
    P(gx + 3, gy + 2, WEISS); P(gx + 2, gy + 3, WEISS);
  }

  // Ausgrabungskiste 30×8: Sand im Holzrahmen; ein Fund schaut heraus (Muschel, Schnecke, Blatt, Kristall)
  function drawAusgrabung(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const neu = seit(S, s._ab) < 1.4, f = ((s.fund | 0) % 4 + 4) % 4;
    box(x, y + 2, 30, 6, HOLZ); R(x + 1, y + 3, 28, 4, SAND); R(x + 1, y + 3, 28, 1, U.mix(SAND, C.white, 0.4));
    P(x + 4, y + 5, SAND_D); P(x + 20, y + 4, SAND_D); P(x + 26, y + 6, SAND_D);
    const fx = x + 11, fy = y + (neu ? 2 : 3);
    if (f === 0) { R(fx, fy, 6, 3, FOSSIL); P(fx + 1, fy + 1, FOSSIL_D); P(fx + 3, fy + 1, FOSSIL_D); P(fx + 5, fy + 1, FOSSIL_D); }
    else if (f === 1) { R(fx + 1, fy, 4, 3, FOSSIL); P(fx + 2, fy + 1, FOSSIL_D); P(fx + 5, fy + 2, FOSSIL); }
    else if (f === 2) { R(fx, fy + 1, 6, 2, '#a8c49a'); P(fx + 2, fy, '#a8c49a'); R(fx + 1, fy + 1, 4, 1, FOSSIL_D); }
    else { R(fx + 2, fy, 2, 3, TUERKIS); P(fx + 1, fy + 1, LILA); P(fx + 4, fy + 1, ROSA); }
    if (neu) { P(fx - 2, fy - 1, HELL); P(fx + 7, fy, HELL); }
    R(x + 24, y - 2, 1, 5, HOLZ_D); R(x + 23, y + 2, 3, 1, C.red);
  }

  // Planeten-Mobile 30×14 (Decke): Sonne, Ringplanet, blauer und roter Planet schaukeln leise
  const PL_X = [4, 11, 18, 25], PL_L = [5, 8, 4, 7];
  function drawPlaneten(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const amp = seit(S, s._ab) < 2.5 ? 2 : 1;
    R(x + 14, y, 2, 2, MESSING_D); R(x + 2, y + 2, 26, 1, MESSING);
    for (let i = 0; i < 4; i++) {
      const px = x + PL_X[i] + Math.round(Math.sin(S.time * 0.9 + i * 1.7) * amp), py = y + 3 + PL_L[i];
      R(x + PL_X[i] + 1, y + 3, 1, PL_L[i], C.greyLight);
      if (i === 0) { R(px - 1, py, 4, 4, C.yellow); P(px, py + 1, HELL); }
      else if (i === 1) { R(px, py, 3, 3, C.orange); R(px - 1, py + 1, 5, 1, SAND); }
      else if (i === 2) { R(px, py, 3, 3, C.blue); P(px + 1, py + 1, C.green); }
      else R(px, py, 2, 2, C.red);
    }
  }

  // Polsterbank 26×10: Hocker-Bank mit türkisem Polster
  function drawBank(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    R(x + 2, y + 6, 2, 4, HOLZ_D); R(x + 22, y + 6, 2, 4, HOLZ_D); R(x + 12, y + 6, 2, 4, HOLZ_D);
    box(x, y + 2, 26, 5, POLSTER); R(x + 1, y + 3, 24, 1, POLSTER_H);
    P(x + 7, y + 4, POLSTER_D); P(x + 13, y + 4, POLSTER_D); P(x + 19, y + 4, POLSTER_D);
  }

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5.4): sprite(o, S, night) → Frame-Name aus art/buecherei.json (Bestand im Kopf von
  // art-src/buecherei.mjs). Dieselben Bedingungen wie die draw-Funktionen oben; die bleiben bis H3 als Rückfall.
  // Animationen über frameTags (Dauern im Blatt = Takt der alten Zeichnung), Globus und Mobile über ihre Phase.
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag + '.0');
  function spriteGemaelde(o, S) {
    const s = o.state, v = N('gemaelde.v' + variante(s, o));
    return seit(S, s._ab) < 3 || (S.chars && API.nutzer(S, o)) ? anim(v + '.bewegt', S.time) : v;
  }
  const spriteMuschel = (o, S) => (seit(S, o.state._ab) < 1.5 ? anim(N('muschel.rauschen'), S.time) : N('muschel'));
  // Glanzpunkt wandert je Sekunde (floor(S.time) % 3); nach dem Antippen leuchten die Kanten
  const spriteKristalle = (o, S) => N((seit(S, o.state._ab) < 1.5 ? 'kristalle.hell.' : 'kristalle.funkeln.') + (Math.floor(S.time) % 3));
  function spriteDino(o, S) {
    const a = seit(S, o.state._ab);
    return a >= 0 && a < 2.2 ? anim(N('dino.wackeln'), a) : N('dino');
  }
  const spriteGlobus = (o, S) => N('globus.dreh.' + (((Math.floor(globusPhase(S, o.state)) % 24) + 24) % 24));
  const FUND = ['fossil', 'schnecke', 'blatt', 'kristall'];
  function spriteAusgrabung(o, S) {
    const s = o.state, f = FUND[((s.fund | 0) % 4 + 4) % 4];
    return N('ausgrabung.' + f + (seit(S, s._ab) < 1.4 ? '.neu' : ''));
  }
  // Mobile: Phase S.time·0,9 (wie drawPlaneten), 8 Bilder je Umlauf; nach dem Antippen 2,5 s doppelt so weit
  const RUND = Math.PI * 2;
  function spritePlaneten(o, S) {
    const ph = ((S.time * 0.9) % RUND + RUND) % RUND, k = Math.min(7, Math.floor(ph / (RUND / 8)));
    return N((seit(S, o.state._ab) < 2.5 ? 'planeten.schaukeln.' : 'planeten.ruhe.') + k);
  }

  const types = {
    [TYP.gemaelde]: {
      w: 22, h: 18, wall: 30, movable: true, layer: PS.LAYER.WALL, place: 'innen', skill: 'malen',
      tags: ['bild', 'deko', 'kunst'], catalog: { group: 'deko', order: 80, price: 4 },
      state: { variant: -1 }, persist: ['variant'],
      sprite: spriteGemaelde, draw: drawGemaelde,
      tap(S, o, r) {
        o.state._ab = S.time;
        sfx(SND.bild);
        puff(S, o, 'sparkle', r.cx, r.y + 2, 3, { spread: 8 });
      },
      use: {
        need: 'fun', rate: 6, dur: 5, pose: POSE.staunen, slots: [11], stages: ALLE,
        end(S, c, o, interrupted) { if (!interrupted) staunen(S, c, 'inspiriert'); },
      },
    },
    [TYP.muschel]: {
      w: 20, h: 18, movable: true, layer: PS.LAYER.FURN, place: 'innen', skill: 'lernen',
      tags: ['muschel', 'meer', 'deko'], catalog: { group: 'deko', order: 81, price: 4 },
      sprite: spriteMuschel, draw: drawMuschel,
      tap(S, o, r) {
        o.state._ab = S.time;
        o.state.wiggle = 0.8;
        sfx(SND.meer);
        puff(S, o, N('welle'), r.x + 8, r.y + 6, 4, { spread: 5, vy: -12, life: 1.3 });
      },
      use: {
        need: 'fun', rate: 8, dur: 6, pose: POSE.lauschen, slots: [-3], stages: ALLE,
        end(S, c, o, interrupted) { if (!interrupted) staunen(S, c, 'zufrieden'); },
      },
    },
    [TYP.kristalle]: {
      w: 18, h: 22, movable: true, layer: PS.LAYER.FURN, place: 'innen', skill: 'lernen',
      tags: ['kristall', 'glitzer', 'deko'], catalog: { group: 'deko', order: 82, price: 5 },
      sprite: spriteKristalle, draw: drawKristalle,
      tap(S, o, r) {
        o.state._ab = S.time;
        sfx(SND.kristall);
        puff(S, o, N('glitzer'), r.cx, r.y + 6, 8, { spread: 8, vy: -18, life: 1.4 });
      },
      use: {
        need: 'fun', rate: 8, dur: 6, pose: POSE.staunen, slots: [9], stages: ALLE,
        start(S, c, o) { o.state._ab = S.time; },
        end(S, c, o, interrupted) { if (!interrupted) staunen(S, c, 'inspiriert'); },
      },
    },
    [TYP.dino]: {
      w: 64, h: 44, movable: false, layer: PS.LAYER.TALL, place: 'innen', skill: 'lernen',
      tags: ['dino', 'museum'],
      sprite: spriteDino, draw: drawDino,
      tap(S, o, r) {
        o.state._ab = S.time;
        sfx(SND.dino);
        puff(S, o, 'heart', r.x + 57, r.y, 2, { spread: 3, vy: -16 });
      },
      use: {
        need: 'fun', rate: 10, dur: 7, pose: POSE.staunen, slots: [12, 50], stages: ALLE, prefer: ['kind', 'kleinkind'],
        start(S, c, o) { o.state._ab = S.time; },
        end(S, c, o, interrupted) { if (!interrupted) staunen(S, c, 'aufgeregt'); },
      },
    },
    [TYP.globus]: {
      w: 16, h: 22, movable: true, layer: PS.LAYER.FURN, place: 'innen', skill: 'lernen',
      tags: ['globus', 'lernen'], catalog: { group: 'spielen', order: 83, price: 6 },
      sprite: spriteGlobus, draw: drawGlobus,
      tap(S, o, r) {
        globusSchwung(S, o);
        sfx(SND.globus);
        puff(S, o, 'star', r.cx, r.y, 1, { vy: -14 });
      },
      use: {
        need: 'fun', rate: 9, dur: 6, pose: POSE.drehen, slots: [-3], stages: ALLE,
        sfx: SND.globus,
        start(S, c, o) { globusSchwung(S, o); },
        end(S, c, o, interrupted) { if (!interrupted) staunen(S, c, 'inspiriert'); },
      },
    },
    [TYP.ausgrabung]: {
      w: 30, h: 8, movable: true, layer: PS.LAYER.SMALL, place: 'beides', skill: 'lernen',
      tags: ['sand', 'ausgrabung'], catalog: { group: 'draussen', order: 84, price: 6 },
      state: { fund: 0 }, persist: ['fund'],
      sprite: spriteAusgrabung, draw: drawAusgrabung,
      tap(S, o, r) { fund(S, o, null); },
      use: {
        need: 'fun', rate: 11, dur: 7, pose: 'dig', slots: [8, 22], stages: ALLE, prefer: ['kind', 'kleinkind'],
        end(S, c, o, interrupted) {
          if (interrupted) return;
          fund(S, o, c);
          staunen(S, c, 'stolz');
        },
      },
    },
    [TYP.planeten]: {
      w: 30, h: 14, ceiling: true, movable: true, layer: PS.LAYER.WALL, place: 'innen',
      tags: ['deko', 'sterne'], catalog: { group: 'deko', order: 85, price: 4 },
      sprite: spritePlaneten, draw: drawPlaneten,
      tap(S, o, r) {
        o.state._ab = S.time;
        sfx(SND.kristall, { pitch: 0.75, volume: 0.7 });
        puff(S, o, 'sparkle', r.cx, r.y + r.h, 3, { spread: 10 });
      },
    },
    [TYP.bank]: {
      w: 26, h: 10, movable: true, layer: PS.LAYER.FURN, place: 'innen',
      tags: ['sitz', 'bank'], catalog: { group: 'deko', order: 86, price: 3, hidden: true },
      sprite: N('bank'), draw: drawBank,
      tap: 'wiggle',
      use: { need: 'energy', rate: 5, dur: 8, pose: 'sit', slots: [7, 19], sitY: 5 },
    },
  };

  // Ausgrabung: nächster Fund (Durchwechseln), Sand fliegt, Funkeln
  function fund(S, o, c) {
    const s = o.state;
    s.fund = ((s.fund | 0) + 1) % 4;
    s._ab = S.time;
    const r = API.rechteck(o);
    sfx('dig');
    puff(S, o, 'sand', r.cx, r.y + 2, 6, { vy: -36, g: 130, life: 1, floor: r.y + r.h, spread: 8 });
    puff(S, o, 'sparkle', r.x + 14, r.y, 3, { spread: 4 });
    const d = API.daten(S);
    d.funde = Math.min(1e6, d.funde + 1);
    if (o.loc === ORT) {
      d.vitrine = (d.vitrine | 0) | (1 << s.fund);
      S._museumFund = { x: r.cx, y: r.y, ab: S.time, wert: s.fund };
    }
    PS.emit(N('fund'), { S, c, o, fund: s.fund });
    return s.fund;
  }

  // ---------------------------------------------------------------------------
  // Aufstellung im Museum (x 294…540)
  const P_ = (id, type, x) => ({ id: N(id), type, loc: ORT, level: 0, x });
  const placements = [
    P_('globus', TYP.globus, 298),
    P_('muschel', TYP.muschel, 318),
    P_('dino', TYP.dino, 342),
    P_('kristalle', TYP.kristalle, 410),
    P_('ausgrabung', TYP.ausgrabung, 432),
    P_('bank', TYP.bank, 466),
    P_('museumslampe', TYP.lampe, 496),
    P_('bild_links', TYP.gemaelde, 300),
    P_('bild_mitte', TYP.gemaelde, 410),
    P_('bild_rechts', TYP.gemaelde, 468),
    P_('planeten', TYP.planeten, 360),
  ];

  API.globusSchwung = globusSchwung;
  API.fund = fund;
  // Über der Ausgrabung füllt sich eine Vitrine, ohne Bodenfläche zu belegen.
  const fundBilder = [
    ['..ooo..', '.ooooo.', 'ooaoaoo', 'ooaoaoo', '.oaoao.', '..ooo..'],
    ['..oooo.', '.oaaooo', '.oaooao', '.ooaaoo', 'aoooooa', 'aaaaaaa'],
    ['.....gg', '...ggag', '..ggagg', '.ggagg.', '.gagg..', '.a.....'],
    ['...b...', '..bbb..', '.pbbb.r', '.ppbbrr', '.ppbbrr', '.ppbbrr'],
  ];
  const fundFarben = { o: '#f8d6a1', a: '#8a6345', g: '#639c67', b: TUERKIS, p: LILA, r: ROSA };
  function vitrine(a, S) {
    const maske = S.ext[ID] && S.ext[ID].vitrine || 0;
    const f = S._museumFund, t = f ? (S.time - f.ab) / 0.9 : 1;
    a.box(426, 116, 48, 16, HOLZ);
    a.R(427, 117, 46, 13, '#52687d');
    a.R(426, 130, 48, 1, GOLD_H);
    for (let i = 0; i < 4; i++) {
      const x = 429 + 11 * i;
      a.R(x - 1, 128, 9, 1, '#e1c387');
      if (!(maske & (1 << i))) { a.R(x + 2, 123, 3, 2, '#8296a6'); continue; }
      if (f && i === f.wert && t >= 0 && t < 1) {
        a.map(Math.round(f.x + (x - f.x) * t), Math.round(f.y + (122 - f.y) * t - 10 * Math.sin(t * Math.PI)), fundBilder[i], fundFarben);
      } else a.map(x, 122, fundBilder[i], fundFarben);
    }
  }
  PS.Packs.addTo(ID, { types, placements, render: [{ id: N('vitrine'), loc: ORT, z: 55, draw: vitrine }] });
})(globalThis.PS = globalThis.PS || {});
