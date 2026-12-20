// Pack „Jahrmarkt“, Teil 2: der Ort 'jahrmarkt' (02 §4.12). Kulisse hell und ohne Umriss (03 §1.2/§1.3): ferne Hügel,
// blasse Zeltdächer mit Fähnchen, eine Wimpelkette, Hecke, Festwiese mit hellem Sägemehlweg. Bewegt: drei ferne
// Ballons am Tageshimmel (backdropDyn). Die Nachtlichter (Lampions, Lämpchen) sind Typ-Feld glow in 20-buden.js.
// Davonfliegende Ballons zeichnet ein eigener Hook (z 55) aus S.ext.jahrmarkt.weg. Gras und Laub über A.theme
// (Jahreszeiten).
// HD (plan/04 §7): Ortsbild 'ort.jahrmarkt' (art/ort-jahrmarkt.json, Gras/Laub färbt der Kern je Jahreszeit um),
// backdrop bleibt Rückfall, bis das Bild dekodiert ist. Ferne Ballons 'jahrmarkt:fernballon.<i>', Lichter
// '<typ>.licht' im Glanz-Durchgang (glow in 20-buden.js; der Schein bleibt Code mit globalAlpha), davonfliegende
// Ballons 'item.jahrmarkt:ballon_<farbe>' (an der Schnur, wie in der Hand) – alles auf Halbpixel, sonst Rechtecke.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'jahrmarkt', ORT = 'jahrmarkt';
  const N = (k) => ID + ':' + k;
  const API = (PS.Packs.def(ID) || {}).api || {};
  const BREITE = 540, BODEN = 190;

  const SAND = '#f3e2bd', SAND_D = U.mix(SAND, C.ink, 0.16), SAND_L = U.mix(SAND, C.white, 0.5);
  const ZELT = [U.mix(C.red, C.white, 0.62), U.mix(C.blue, C.white, 0.62), U.mix(C.yellow, C.white, 0.55), U.mix(C.teal, C.white, 0.62)];
  const ZELT_W = U.mix(C.white, C.skyDayBot, 0.25), ZELT_S = U.mix(C.greyLight, C.white, 0.4);
  const WIMPEL = [C.red, C.yellow, C.blue, C.green, C.pink].map((c) => U.mix(c, C.white, 0.5));
  const FERN_B = [C.red, C.yellow, C.purple].map((c) => U.mix(c, C.white, 0.45));
  const SCHNUR = U.mix(C.greyLight, C.white, 0.3);
  const BLUETEN = [C.pink, C.yellow, C.white, C.purple];
  const HUEGEL = [[60, 140], [270, 150], [470, 130]];
  // HD-Frames (art/jahrmarkt.json): ferne Ballons (Lichter je Typ: glow in 20-buden.js)
  const FERN_F = [ID + ':fernballon.0', ID + ':fernballon.1', ID + ':fernballon.2'];
  const bild = (A, name, x, y) => !!PS.Sprites && PS.Sprites.drawable(name) && A.spr(name, x, y);
  const ZELTE = [[40, 0], [150, 1], [330, 2], [430, 3], [520, 1]];

  // Ballonfarben je Hand-Ding (aus 00-pack.js)
  const FARBE = {};
  for (const b of API.BALLON || []) FARBE[b.item] = { col: b.col, hell: b.hell, frame: 'item.' + b.item };

  // Theme-abhängige Mischfarben: nur neu rechnen, wenn sich die Themenfarben ändern (Jahreszeit)
  let farbKey = '', F = null;
  function farben(A) {
    const gras = A.theme('gras', C.grass), laub = A.theme('laub', C.green);
    const key = gras + laub;
    if (key !== farbKey) {
      farbKey = key;
      F = {
        gras, grasD: A.theme('grasDunkel', C.grassDark), grasH: A.theme('grasHell', C.grassLight),
        laub, laubD: A.theme('laubDunkel', C.grassDark),
        huegel: U.mix(gras, C.white, 0.58), huegel2: U.mix(gras, C.white, 0.45),
      };
    }
    return F;
  }

  // ---------------------------------------------------------------------------
  // Statischer Hintergrund (vom Kern je Ort zwischengespeichert)
  function backdrop(A, S, view) {
    const R = A.R, P = A.P, f = farben(A);
    // ferne Hügel
    for (let i = 0; i < HUEGEL.length; i++) {
      const cx = HUEGEL[i][0], w = HUEGEL[i][1], col = i === 1 ? f.huegel2 : f.huegel;
      for (let k = 0; k < 5; k++) {
        const rw = Math.round((w * (k + 2)) / 7);
        R(cx - Math.round(rw / 2), 140 + k * 6, rw, 6, col);
      }
      R(cx - Math.round(w / 2), 170, w, BODEN - 170, col);
    }
    // blasse Zeltdächer mit Streifen und Fähnchen (Kulisse, ohne Umriss)
    for (let i = 0; i < ZELTE.length; i++) {
      const zx = ZELTE[i][0], col = ZELT[ZELTE[i][1]];
      R(zx - 1, 146, 1, 6, ZELT_S); R(zx, 146, 4, 2, col);
      for (let k = 0; k < 4; k++) R(zx - 3 - k * 4, 151 + k * 4, 6 + k * 8, 4, k % 2 ? ZELT_W : col);
      R(zx - 18, 167, 36, BODEN - 167, ZELT_W);
      for (let k = 0; k < 4; k++) R(zx - 15 + k * 9, 167, 4, BODEN - 167, col);
    }
    // Wimpelkette quer über den Platz (hinten)
    R(0, 136, BREITE, 1, SCHNUR);
    for (let x = 6, i = 0; x < BREITE; x += 15, i++) {
      R(x, 137, 4, 2, WIMPEL[i % WIMPEL.length]); P(x + 1, 139, WIMPEL[i % WIMPEL.length]);
    }
    // Hecke
    R(0, 182, BREITE, 8, f.laubD);
    for (let x = 0; x < BREITE; x += 22) R(x + 3, 179, 14, 4, f.laubD);
    for (let x = 0; x < BREITE; x += 22) R(x + 6, 181, 8, 2, f.laub);
    // Festwiese mit Sägemehlweg
    R(0, BODEN, BREITE, 30, f.gras);
    R(0, BODEN, BREITE, 1, f.grasH);
    R(0, BODEN + 1, BREITE, 10, SAND);
    R(0, BODEN + 1, BREITE, 1, SAND_L);
    R(0, BODEN + 11, BREITE, 1, SAND_D);
    for (let x = 5; x < BREITE; x += 13) P(x, BODEN + 4 + (x % 5), SAND_D);
    R(0, 208, BREITE, 12, f.grasD);
    for (let i = 0; i < 24; i++) {
      const x = 9 + i * 22, y = 204 + (i * 5) % 6;
      P(x, y, f.grasH); P(x + 1, y - 1, f.grasH);
      if (i % 3 === 0) P(x + 5, y - 2, BLUETEN[i % BLUETEN.length]);
    }
  }

  // Bewegter Hintergrund: drei ferne Ballons steigen langsam am Tageshimmel (Form, nicht Helligkeit)
  function backdropDyn(A, S) {
    if (PS.Cal.daylight(S) < 0.5) return;
    const t = S.time;
    for (let i = 0; i < 3; i++) {
      const fx = (80 + i * 180 + t * 2.5) % BREITE, fy = 70 + i * 14 + Math.sin(t * 0.25 + i * 2) * 12;
      if (bild(A, FERN_F[i], fx, fy)) continue;            // Pivot (2, 2) = (x, y) wie die Rechtecke
      const x = Math.round(fx), y = Math.round(fy);
      A.R(x, y + 4, 1, 4, SCHNUR);
      A.R(x - 1, y, 3, 4, FERN_B[i]);
      A.P(x, y - 1, FERN_B[i]);
    }
  }

  // Davonfliegende Ballons: steigen sanft schaukelnd auf, bis sie aus dem Bild sind (höchstens 6, je 4 Rechtecke)
  function ballons(A, S, view) {
    const d = S.ext && S.ext[ID];
    if (!d || !d.weg || !d.weg.length) return;
    const here = view.loc || PS.Loc.home;
    for (let i = 0; i < d.weg.length; i++) {
      const e = d.weg[i], b = FARBE[e.item];
      if (!b || e.loc !== here) continue;
      const age = S.time - e.t0;
      if (age < 0 || age > 40) continue;
      const fy = e.y - age * 9, fx = e.x + Math.sin(age * 1.3) * 3;
      if (fy < -70) continue;
      if (bild(A, b.frame, fx, fy + 12)) continue;        // Hand-Ding-Bild: Handpunkt = Schnurende (x, y+12)
      const y = Math.round(fy), x = Math.round(fx);
      A.R(x, y + 6, 1, 6, SCHNUR);
      A.R(x - 2, y, 5, 6, b.col); A.R(x - 1, y - 1, 3, 1, b.col); A.P(x - 1, y + 1, b.hell);
    }
  }

  // Ortssymbol für die Ortsleiste: Karussell mit gestreiftem Dach
  const ICON = {
    rows: ['...y...', '..rwr..', '.rwrwr.', 'rwrwrwr', '.k.k.k.', '.k.k.k.', 'bbbbbbb'],
    pal: { y: C.yellow, r: C.red, w: C.white, k: C.woodDark, b: C.blue },
  };

  const Z = PS.Z;
  PS.Packs.addTo(ID, {
    locations: [{
      id: ORT, icon: ICON, order: 48, group: null, hotspots: [],
      width: BREITE, fitW: 320, focusX: 160,   // Kamera zeigt zuerst Torbogen und Ankunft (entry x 22)
      levels: [{ floorY: BODEN, ceilY: null, walk: [6, BREITE - 6] }],
      stairs: [], rooms: [],
      entry: { level: 0, x: 22 },
      outdoor: true, sky: true,
      backdrop, backdropDyn, backdropSprite: 'ort.' + ORT,
      ambient: N('rummel'),
    }],
    render: [
      { id: N('ballons'), z: Z.ACTORS + 5, loc: null, draw: ballons },
    ],
  });
})(globalThis.PS = globalThis.PS || {});
