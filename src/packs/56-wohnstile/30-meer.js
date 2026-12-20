// Pack „wohnstile“, Stil Meer: Muschelbett (Perle), Bootsregal, Ankertisch (Schiffsglocke), Wellensofa, Fischlampe,
// Bullauge (Durchwechseln: Fisch, Boot, Wal). Keine Quallen oder Haie.
// HD: sprite je Typ (Frames wohnstile:<name>[.<zustand>]); Bullauge: Bild je Platz von Fisch/Boot/Wal (Tag und Nacht),
// Lichtschein der Fischlampe bleibt overlay, draw = Rückfall.
(function (PS) {
  'use strict';
  const W = PS.Packs.def('wohnstile').api.werkzeug, STIL = 'meer', NR = 2;
  const { U, C, R, P, box, K, sfx, puff, L } = W.basis;

  const BLAU = W.drei(C.blue), TUERKIS = W.drei(C.teal), MUSCHEL = W.drei('#f7c6b0');
  const SAND = '#f5dc9b', SAND_D = U.mix(SAND, C.ink, 0.25), SEIL = '#d9b77e';
  const BOOT = W.drei(U.mix(C.blue, C.white, 0.15)), PLANKE = C.woodDark;
  const FISCH = W.drei(C.orange), FISCH_AN = U.mix(C.orange, '#fff3b0', 0.6);
  const MESSING = U.mix(C.yellow, C.orange, 0.35), MESSING_D = U.mix(MESSING, C.ink, 0.3);
  const WASSER = U.mix(C.blue, C.white, 0.45), WASSER_T = U.mix(C.blue, C.white, 0.2), HIMMEL = C.glass;
  const TANG = C.green, STERN = C.yellow;
  const FISCH_X = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

  function fass(sx, y, h) {
    R(sx - 3, y + 5, 7, h - 5, C.ink); R(sx - 2, y + 5, 5, h - 6, C.wood); R(sx - 2, y + 5, 5, 1, C.woodLight);
    R(sx - 2, y + 7, 5, 1, C.greyDark); R(sx - 2, y + 10, 5, 1, C.greyDark);
  }
  function seestern(x, y, col) { R(x, y + 1, 5, 1, col); R(x + 2, y - 1, 1, 5, col); P(x + 1, y + 3, col); P(x + 3, y + 3, col); }

  // Farben der Formen F (a = FARBE[0], b = FARBE[1] …)
  const FARBE = [C.ink, MUSCHEL[0], MUSCHEL[1], MUSCHEL[2], '#ffffff', C.white, C.greyLight, BLAU[0], BLAU[2], BOOT[0], BOOT[2], C.red, SAND, PLANKE, C.yellow, TUERKIS[0], C.glass, C.woodDark, C.brown, SEIL, C.woodLight, C.greyDark, BLAU[1], TANG, C.grassLight, SAND_D, FISCH[1], MESSING, MESSING_D];
  const F = (x, y, f) => W.F(x, y, f, FARBE), T = (k, g, p, tags, def) => W.typ(STIL, NR, k, g, p, tags, def);

  const types = {
    // Muschelbett; Antippen: die Perle glänzt
    [K('muschelbett')]: T(0, 'schlafen', 8, ['bett', 'kinderbett', 'schlafen'], {
      w: 34, h: 22, layer: L.FURN,
      sprite: (o) => K(o.state.open > 0 ? 'muschelbett.offen' : 'muschelbett'),
      draw(x, y, w, h, s) {
        F(x, y, 'a3,0,7,1 a1,1,11,2 a0,3,13,19 b4,1,5,1 b2,2,9,1 b1,3,11,18 c3,3,1,12 c6,2,1,13 c9,3,1,12 d2,3,1,7 c1,15,11,1');
        const pr = s.open > 0 ? 3 : 2;
        R(x + 5, y + 17, pr, pr, C.white);
        F(x, y, 'e5,17 a12,16,22,6 f13,17,20,4');
        for (let i = x + 14; i < x + w - 3; i += 5) R(i, y + 19, 3, 1, BLAU[0]);
        F(x, y, 'f12,13,19,3 f13,10,6,4 g13,10,6,1 h18,11,13,5 i18,11,13,1');
        for (let i = x + 20; i < x + w - 5; i += 5) { R(i, y + 13, 2, 1, C.white); P(i + 2, y + 14, C.white); }
        F(x, y, 'a30,9,4,13 b31,10,2,11');
        seestern(x + w - 6, y + 5, C.orange);
      },
      tap(S, o, r) {
        o.state.open = 1.6;
        sfx(K('shell_chime'));
        puff(S, o, K('perle'), r.x + 6, r.y + r.h - 5, 3, { spread: 4, vy: -16, life: 1 });
        puff(S, o, 'sparkle', r.x + 6, r.y + r.h - 5, 4, { spread: 3, vy: -8, life: 0.8 });
      },
      use: W.use.bett1(17),
    }),

    // Bootsregal: Muscheln, Leuchtturm, Bücher, Flaschenschiff
    [K('bootsregal')]: T(1, 'spielen', 7, ['regal', 'buecher'], {
      w: 24, h: 30, layer: L.TALL, skill: 'lernen', sprite: K('bootsregal'),
      draw(x, y, w, h) {
        F(x, y, 'a9,0,6,2 a6,2,12,2 a3,4,18,26 j10,1,4,1 j7,3,10,1 j4,4,16,25 k4,4,1,25 l4,14,16,1 m6,5,12,23 n6,11,12,1 n6,19,12,1 n6,27,12,1 b7,9,3,2 c8,9 f13,6,2,5 l13,7,2,1 l13,9,2,1 o13,5 l7,14,2,5 o9,15,2,4 p11,14,2,5 b14,16,3,3 q8,22,8,4 r16,23,1,2 f10,23,3,2 s9,25,5,1 t11,1 t12,0');
      },
      tap: W.tipp('wackeln', 'bubbles', 0.7, 'bubble', 4, { spread: 6, vy: -14, life: 1.4 }, null, +10),
      use: W.use.regal(12),
    }),

    // Ankertisch mit Seilrand, zwei Fasshocker; Schiffsglocke
    [K('ankertisch')]: T(2, 'essen', 6, ['tisch', 'essen', 'sitzen'], {
      w: 40, h: 12, layer: L.FURN, sprite: K('ankertisch'),
      draw(x, y, w, h) {
        fass(x + 4, y, h); fass(x + 36, y, h);
        F(x, y, 'a8,0,24,3 u9,1,22,1');
        for (let i = 0; i < 6; i++) P(x + 10 + i * 4, y + 2, SEIL);
        F(x, y, 'v19,3,2,7 v16,5,8,1 v14,8,2,2 v24,8,2,2 v15,10,10,2 b14,-2,5,2 b15,-3 c16,-2');
        seestern(x + 22, y - 4, C.orange);
      },
      tap: W.tipp('wackeln', K('ship_bell'), null, 'note', 1, { vy: -14, life: 1.2 }, null, -4),
      use: W.use.tisch(),
    }),

    // Wellensofa mit Seesternkissen
    [K('wellensofa')]: T(3, 'spielen', 6, ['sofa', 'sitzen'], {
      w: 36, h: 17, layer: L.FURN, sprite: K('wellensofa'),
      draw(x, y, w, h) {
        for (let i = 0; i < 5; i++) { R(x + 3 + i * 6, y, 5, 1, C.ink); R(x + 2 + i * 6, y + 1, 7, 3, C.ink); R(x + 3 + i * 6, y + 1, 5, 3, BLAU[0]); P(x + 4 + i * 6, y + 1, C.white); }
        F(x, y, 'a0,3,36,12 h1,4,34,10 i1,4,34,1 a-1,7,6,8 p0,8,4,6 a31,7,6,8 p32,8,4,6 i4,9,28,4 w17,9,1,4');
        seestern(x + 6, y + 5, C.orange); seestern(x + w - 11, y + 5, STERN);
        F(x, y, 'r3,15,2,2 r31,15,2,2');
      },
      tap: W.tipp('wackeln', 'splash', 0.5, 'bubble', 5, { spread: 12, vy: -12, life: 1.2 }, null, +4),
      use: W.use.sofa([11, 25], 7),
    }),

    // Fischlampe: Seetang-Ständer, an leuchtet der Fisch
    [K('fischlampe')]: T(4, 'deko', 4, ['lampe', 'licht'], {
      w: 12, h: 26, layer: L.TALL, light: 'room',
      sprite: (o) => K(o.state.on ? 'fischlampe.an' : 'fischlampe.aus'),
      overlay(x, y, w, h, s) { if (s.on) W.schein2(x - 6, y + 9, 24, FISCH_AN); },
      draw(x, y, w, h, s) {
        F(x, y, 'x5,10,2,4 x6,14,2,4 x5,18,2,6 y4,16 z2,24,8,2 m3,23,6,1');
        const col = s.on ? FISCH_AN : FISCH[0];
        F(x, y, 'a0,2,9,8 a9,3,3,6 a3,1,4,1');
        R(x + 1, y + 3, 7, 6, col); R(x + 9, y + 4, 2, 4, s.on ? FISCH_AN : FISCH[1]);
        F(x, y, 'A3,2,3,1');
        R(x + 1, y + 3, 3, 1, s.on ? '#fff3b0' : FISCH[2]);
        F(x, y, 'a2,5');
        R(x + 5, y + 5, 1, 3, s.on ? FISCH[0] : FISCH[1]);
        if (s.on) W.schein(x - 6, y + 9, 24, FISCH_AN);
      },
      tap: W.tipp('an', 'lamp', null, 'bubble', 2, { spread: 2, vy: -10, life: 1 }, 2, +2),
    }),

    // Bullauge: draußen Fisch, Segelboot oder Wal (Durchwechseln)
    [K('bullauge')]: T(5, 'deko', 3, ['fenster', 'deko', 'wand'], {
      w: 16, h: 16, wall: 24, layer: L.WALL,
      state: { variant: 0 }, persist: ['on', 'v', 'variant'],
      // Fisch: Platz FISCH_X >> 1 (0–5, hin und zurück), Boot: >> 2 (0–2), Wal wippt (0–1); nachts Nachtglas mit Sternen
      sprite(o, S, night) {
        const v = W.vari(o.state, 3), k = FISCH_X[W.schritt(S, 2, 20)];
        const i = v === 0 ? k >> 1 : v === 1 ? k >> 2 : W.schritt(S, 2, 2);
        return K('bullauge.v' + v + (night ? '.nacht.' : '.') + i);
      },
      draw(x, y, w, h, s, S, o, night) {
        F(x, y, 'a3,0,10,16 a0,3,16,10 a1,1,14,14 B3,1,10,14 B1,3,14,10 B2,2,12,12 C2,7 C13,7 C7,1 C7,14');
        const v = W.vari(s, 3);
        R(x + 4, y + 3, 8, 10, night ? C.glassNight : WASSER); R(x + 3, y + 4, 10, 8, night ? C.glassNight : WASSER);
        const k = FISCH_X[Math.floor((S ? S.time : 0) * 2) % 20];
        if (v === 0) {
          R(x + 3 + (k >> 1) * 1, y + 7, 3, 2, C.orange); P(x + 6 + (k >> 1), y + 7, C.orange);
          P(x + 2 + (k >> 1) + 1, y + 6, C.orange);
          F(x, y, 'x8,11 x9,10');
        } else if (v === 1) {
          R(x + 3, y + 4, 10, 5, night ? C.glassNight : HIMMEL);
          R(x + 3, y + 9, 10, 3, night ? C.glassNight : WASSER_T);
          const bx = x + 4 + (k >> 2);
          R(bx, y + 8, 4, 1, C.brown); R(bx + 1, y + 5, 1, 3, C.white); R(bx + 2, y + 6, 1, 2, C.white);
        } else {
          const by = y + 7 + (Math.floor((S ? S.time : 0) * 2) % 2);
          R(x + 4, by, 7, 3, BLAU[0]); R(x + 4, by + 2, 7, 1, C.white); P(x + 10, by - 1, BLAU[0]);
          P(x + 5, by, C.ink); P(x + 6, by - 2, C.white);
        }
        if (night) { P(x + 5, y + 5, '#fff6c8'); P(x + 10, y + 6, '#fff6c8'); }
        else R(x + 4, y + 4, 2, 1, C.white);
      },
      tap(S, o, r) {
        W.weiter(o, 3);
        o.state.wiggle = 0.6;
        sfx('bubbles', { volume: 0.7 });
        puff(S, o, 'bubble', r.cx, r.y + 4, 3, { spread: 4, vy: -10, life: 1 });
      },
    }),
  };

  PS.Packs.addTo('wohnstile', { types });
})(globalThis.PS = globalThis.PS || {});
