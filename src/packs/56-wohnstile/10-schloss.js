// Pack „wohnstile“, Stil Schloss: Himmelbett (Vorhänge), Schlossschrank, Festtafel, Thron (Fanfare),
// Kronleuchter, Wandbehang (Durchwechseln). Glühbirnchen statt Kerzen.
// HD: sprite je Typ (Frames wohnstile:<name>[.<zustand>]); Kronleuchter-Schein bleibt overlay (Code), draw = Rückfall.
(function (PS) {
  'use strict';
  const W = PS.Packs.def('wohnstile').api.werkzeug, STIL = 'schloss', NR = 0;
  const { U, C, R, P, R2, box, K, sfx, puff, L } = W.basis;

  const GOLD = C.yellow, GOLD_D = U.mix(C.yellow, C.ink, 0.3), GOLD_L = '#fff3b0';
  const CREME = U.mix(C.white, C.pink, 0.15), CREME_D = U.mix(CREME, C.ink, 0.25);
  const LILA = W.drei(C.purple), ROSA = W.drei(C.pink), ROT = W.drei(U.mix(C.red, C.purple, 0.3));
  const KLEID = [C.pink, C.purple, U.mix(C.blue, C.white, 0.2), C.yellow];
  const KRISTALL = U.mix(C.glass, C.white, 0.4), BIRNE = U.mix(C.lightWarm, C.white, 0.3), BIRNE_AUS = C.greyLight;
  const BANNER = [LILA, ROT, W.drei(C.blue), W.drei(C.teal)], EMBLEM_P = [GOLD, GOLD_L, C.white];
  const EMBLEM = ['a4,7,6,3 a4,6 a6,5 a7,5 a9,6', 'b4,6,2,1 b7,6,2,1 b4,7,5,1 b5,8,3,1 b6,9', 'a6,5,2,6 a4,7,6,2 a5,10 a8,10',
    'a6,6,2,2 b4,8,2,2 b8,8,2,2 b6,10,2,2 c6,8'];   // Krone, Herz, Stern, Blume

  // Hocker mit hoher Lehne (Festtafel); dir: Lehne links (-1) oder rechts (1)
  function stuhl(sx, y, h, dir) {
    const lx = dir < 0 ? sx - 3 : sx + 2;
    R(lx, y - 4, 2, 9, GOLD_D); R(lx, y - 5, 2, 1, GOLD);
    R(sx - 3, y + 5, 7, 2, ROT[0]); R(sx - 3, y + 5, 7, 1, ROT[2]);
    R(sx - 2, y + 7, 1, h - 7, GOLD_D); R(sx + 2, y + 7, 1, h - 7, GOLD_D);
  }
  // kleines Herz, 5 breit
  function herz(x, y, col) { R(x, y, 2, 1, col); R(x + 3, y, 2, 1, col); R(x, y + 1, 5, 1, col); R(x + 1, y + 2, 3, 1, col); P(x + 2, y + 3, col); }

  // Farben der Formen F (a = FARBE[0], b = FARBE[1] …)
  const FARBE = [GOLD_D, GOLD, C.ink, LILA[0], LILA[2], C.red, CREME, C.white, C.greyLight, ROSA[0], ROSA[2], GOLD_L, CREME_D, LILA[1], C.purple, C.green, ROT[0], ROT[2], ROT[1]];
  const F = (x, y, f) => W.F(x, y, f, FARBE), T = (k, g, p, tags, def) => W.typ(STIL, NR, k, g, p, tags, def);

  const types = {
    // Himmelbett: Baldachin mit Krone, Antippen zieht die Vorhänge
    [K('himmelbett')]: T(0, 'schlafen', 8, ['bett', 'schlafen'], {
      w: 44, h: 34, layer: L.FURN, persist: ['on', 'v'],
      sprite: (o) => K(o.state.on ? 'himmelbett.an' : 'himmelbett'),
      draw(x, y, w, h, s) {
        F(x, y, 'a0,4,2,30 a42,4,2,30 b0,5 b42,5');
        const vw = s.on ? 12 : 4, vh = s.on ? 18 : 14;
        R(x + 2, y + 6, vw, vh, ROSA[0]); R(x + 2, y + 6, 1, vh, ROSA[2]); R(x + w - 2 - vw, y + 6, vw, vh, ROSA[0]);
        R(x + w - 3, y + 6, 1, vh, ROSA[1]);
        if (!s.on) { P(x + 3, y + 14, GOLD); P(x + w - 4, y + 14, GOLD); }
        F(x, y, 'c-1,1,46,5 d0,2,44,3 e0,2,44,1');
        for (let i = x + 1; i < x + w - 3; i += 6) R(i, y + 6, 4, 1, LILA[1]);
        F(x, y, 'b19,-1,6,2 b19,-2 b21,-3 b24,-2 f21,-1 c0,16,6,18 g1,17,4,16');
        herz(x + 1, y + 19, ROSA[0]);
        F(x, y, 'c38,22,6,12 g39,23,4,10 h6,24,32,3 a6,27,32,4 b6,27,32,1 h7,21,7,4 i7,21,7,1 h23,21,7,4 j13,23,25,4 k13,23,25,1');
        for (let i = x + 15; i < x + w - 7; i += 5) P(i, y + 25, GOLD);
        F(x, y, 'a7,31,2,3 a35,31,2,3');
      },
      tap: W.tipp('an', 'wardrobe', null, 'sparkle', 5, { spread: 16, vy: -8, life: 0.9, color: GOLD_L }, null, +6),
      use: W.use.bett2(),
    }),

    // Schlossschrank mit Herzfeldern, drinnen Ballkleider
    [K('schlossschrank')]: T(1, 'schlafen', 7, ['kleiderschrank', 'schlafen'], {
      w: 24, h: 38, layer: L.TALL,
      sprite: (o) => K(o.state.open > 0 ? 'schlossschrank.offen' : 'schlossschrank'),
      draw(x, y, w, h, s) {
        F(x, y, 'b9,-2,6,2 b9,-3 b11,-4 b14,-3 c2,0,20,4 b3,1,18,2 l3,1,18,1 c0,4,24,32 g1,5,22,30 h1,5,22,1 k3,8,7,22 k14,8,7,22 b3,8,7,1 b14,8,7,1');
        herz(x + 4, y + 15, ROSA[0]); herz(x + 15, y + 15, ROSA[0]);
        F(x, y, 'm12,5,1,29 a10,21 a14,21 a1,35,22,1 a1,36,3,2 a20,36,3,2');
        if (s.open > 0) {
          F(x, y, 'n1,5,22,29 a2,8,20,1');
          for (let i = 0; i < 4; i++) { R(x + 4 + i * 5, y + 9, 3, 4, KLEID[i]); R(x + 3 + i * 5, y + 13, 5, 12, KLEID[i]); }
          F(x, y, 'g-6,4,6,32 c-6,4,1,32 k-5,8,4,22 g24,4,6,32 c29,4,1,32 k25,8,4,22');
        }
      },
      tap: W.tipp('auf', 'wardrobe', 0.8, 'sparkle', 4, { spread: 8, vy: -10, life: 0.8, color: GOLD_L }, null, +10),
      use: W.use.schrank(12),
    }),

    // Festtafel mit Goldpokal und Trauben, zwei Lehnhocker
    [K('festtafel')]: T(2, 'essen', 6, ['tisch', 'essen', 'sitzen'], {
      w: 40, h: 12, layer: L.FURN,
      sprite: (o) => K(o.state.wiggle > 0 ? 'festtafel.wackeln' : 'festtafel'),
      draw(x, y, w, h, s) {
        stuhl(x + 4, y, h, -1); stuhl(x + 36, y, h, 1);
        F(x, y, 'c8,0,24,3 h9,1,22,1 h9,3,22,3 b9,5,22,1 i30,3,1,2 a11,6,2,6 a27,6,2,6');
        const glanz = s.wiggle > 0 ? GOLD_L : GOLD;
        R(x + 12, y - 4, 3, 2, glanz);
        F(x, y, 'a13,-2 a12,-1,3,1 h20,-1,8,1 h21,-2,6,1 o22,-3 o24,-3 o23,-4 f25,-3 p26,-4');
      },
      tap: W.tipp('wackeln', 'ding', { volume: 0.4, pitch: 1.3 }, 'sparkle', 4, { spread: 3, vy: -10, life: 0.8, color: GOLD_L }, 13, -3),
      use: W.use.tisch(),
    }),

    // Thron mit Samtlehne; Antippen: Fanfare
    [K('thron')]: T(3, 'spielen', 6, ['sessel', 'sitzen'], {
      w: 18, h: 26, layer: L.FURN, sprite: K('thron'),
      draw(x, y, w, h) {
        F(x, y, 'b4,-2,10,2 b4,-3 b8,-4 b9,-4 b13,-3 f8,-2 b1,0,16,2 l1,0,16,1 c2,2,14,16 q3,2,12,15 r3,2,12,1 s14,3,1,14');
        herz(x + 6, y + 7, GOLD_L);
        F(x, y, 'c0,17,18,4 q1,18,16,2 r1,18,16,1 a-1,12,3,7 a16,12,3,7 b-1,12 b16,12 a1,21,2,5 a15,21,2,5 c1,25 c16,25');
      },
      tap: W.tipp('wackeln', K('castle_fanfare'), null, 'star', 3, { spread: 6, vy: -18, life: 1.2 }),
      use: W.use.sofa([9], 8),
    }),

    // Kronleuchter: Glühbirnchen und Kristalle, Zimmerlicht
    [K('kronleuchter')]: T(4, 'deko', 4, ['lampe', 'licht'], {
      w: 16, h: 10, ceiling: true, layer: L.WALL, light: 'room',
      sprite: (o) => K(o.state.on ? 'kronleuchter.an' : 'kronleuchter.aus'),
      overlay(x, y, w, h, s) {
        if (!s.on) return;
        const g = PS.Art.g(); g.globalAlpha = 0.2; R2(x - 6, y + 7, 28, 12, C.lightWarm); g.globalAlpha = 1;
      },
      draw(x, y, w, h, s) {
        F(x, y, 'a7,0,2,3');
        for (let i = 0; i < 4; i++) { const bx = x + 1 + i * 4 + (i > 1 ? 2 : 0); R(bx, y + 1, 2, 2, s.on ? BIRNE : BIRNE_AUS); R(bx, y + 3, 2, 1, GOLD_D); }
        F(x, y, 'c1,4,14,2 b2,4,12,1 a3,6,10,1');
        for (let i = 0; i < 4; i++) P(x + 3 + i * 3, y + 7 + (i % 2), s.on ? C.white : KRISTALL);
        R(x + 7, y + 8, 2, 2, s.on ? C.white : KRISTALL);
        if (s.on) { const g = PS.Art.g(); g.globalAlpha = 0.2; R(x - 6, y + 7, 28, 12, C.lightWarm); g.globalAlpha = 1; }
      },
      tap(S, o, r) {
        o.state.on = !o.state.on;
        sfx('lamp');
        if (o.state.on) puff(S, o, 'sparkle', r.cx, r.y + r.h, 4, { spread: 6, vy: 6, life: 0.8, color: KRISTALL });
      },
    }),

    // Wandbehang: Antippen wechselt Farbe und Zeichen
    [K('wandbehang')]: T(5, 'deko', 3, ['deko', 'wand'], {
      w: 14, h: 20, wall: 30, layer: L.WALL,
      state: { variant: 0 }, persist: ['on', 'v', 'variant'],
      sprite: (o) => K('wandbehang.v' + W.vari(o.state, 4)),
      draw(x, y, w, h, s) {
        const v = W.vari(s, 4);
        F(x, y, 'a-1,0,16,2 b-1,0 b14,0');
        W.F(x, y, 'a1,2,12,14 c1,2,1,14 b12,2,1,14 a1,16,5,2 a1,18,3,2 a8,16,5,2 b10,18,3,2', BANNER[v]);
        F(x, y, 'b2,14,10,1');
        W.F(x, y, EMBLEM[v], EMBLEM_P);
      },
      tap(S, o, r) {
        W.weiter(o, 4);
        o.state.wiggle = 1;
        sfx('wardrobe', { volume: 0.6 });
        puff(S, o, 'sparkle', r.cx, r.y + 8, 3, { spread: 5, vy: -8, life: 0.7, color: GOLD_L });
      },
    }),
  };

  PS.Packs.addTo('wohnstile', { types });
})(globalThis.PS = globalThis.PS || {});
