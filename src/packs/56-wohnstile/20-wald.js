// Pack „wohnstile“, Stil Wald: Baumstammbett, Höhlenregal (Vogel), Baumstumpftisch mit Pilzhockern (nur Sitze),
// Moosbank (Schmetterlinge), Blattlampe, Vogelhaus.
// HD: sprite je Typ (Frames wohnstile:<name>[.<zustand>]); Lichtschein der Blattlampe bleibt overlay, draw = Rückfall.
(function (PS) {
  'use strict';
  const W = PS.Packs.def('wohnstile').api.werkzeug, STIL = 'wald', NR = 1;
  const { U, C, R, P, box, K, sfx, puff, L } = W.basis;

  const RINDE = W.drei(C.brown), RING = C.woodLight, RING_D = C.wood;
  const HOEHLE = U.mix(C.brown, C.ink, 0.55);
  const BLATT = C.green, BLATT_D = C.grassDark, BLATT_L = C.grassLight;
  const MOOS = U.mix(C.green, C.grassDark, 0.4), MOOS_L = U.mix(C.green, C.white, 0.3);
  const PILZ = W.drei(C.red), STIEL = '#f3e3c3', STIEL_D = U.mix(STIEL, C.ink, 0.2);
  const VOGEL = C.orange, VOGEL_K = C.brown;
  const LICHT = U.mix(C.grassLight, '#fff3b0', 0.6), LICHT_D = U.mix(C.grassLight, C.green, 0.3);

  // Pilzhocker (Deko am Tisch, nur zum Sitzen)
  function pilz(sx, y, h) {
    R(sx - 3, y + 2, 7, 1, C.ink); R(sx - 4, y + 3, 9, 3, C.ink); R(sx - 3, y + 3, 7, 2, PILZ[0]); R(sx - 3, y + 3, 7, 1, PILZ[2]);
    P(sx - 2, y + 4, C.white); P(sx + 2, y + 3, C.white);
    R(sx - 1, y + 6, 3, h - 6, STIEL); R(sx + 1, y + 6, 1, h - 6, STIEL_D);
  }
  function vogel(x, y) { R(x, y, 4, 3, VOGEL); R(x, y - 1, 3, 1, VOGEL_K); P(x + 2, y, C.ink); P(x + 4, y + 1, C.orange); }

  // Farben der Formen F (a = FARBE[0], b = FARBE[1] …)
  const FARBE = [C.ink, RINDE[0], RING, RING_D, RINDE[1], RINDE[2], PILZ[0], C.white, STIEL, MOOS_L, BLATT, BLATT_L, BLATT_D, C.red, C.blue, C.yellow, C.green, C.wood, C.woodDark, C.purple, MOOS, C.pink, C.roofDark, C.roof, C.woodLight, HOEHLE];
  const F = (x, y, f) => W.F(x, y, f, FARBE), T = (k, g, p, tags, def) => W.typ(STIL, NR, k, g, p, tags, def);

  const types = {
    // Baumstammbett mit Jahresringen und Blätterdecke
    [K('baumstammbett')]: T(0, 'schlafen', 8, ['bett', 'kinderbett', 'schlafen'], {
      w: 34, h: 18, layer: L.FURN, sprite: K('baumstammbett'),
      draw(x, y, w, h) {
        F(x, y, 'a0,0,7,18 b1,1,5,16 c1,1,5,2 d2,1,3,1 e2,5,1,9 e4,8,1,7 f1,3,1,14 a28,6,6,12 b29,7,4,10 c29,6,4,1 g29,2,4,2 h30,2 i30,4,2,2 a7,12,21,5 b7,13,21,3 f7,13,21,1 e12,14,4,1 e21,15,5,1 h7,9,21,3 j8,6,6,4 h8,6,6,1 k13,7,15,4 l13,7,15,1');
        for (let i = x + 15; i < x + w - 8; i += 4) { P(i, y + 9, BLATT_D); P(i + 1, y + 8, BLATT_D); }
      },
      tap: W.tipp('wackeln', 'leaves', 0.7, 'leaf', 5, { spread: 12, vy: 4, g: 10, life: 2.2 }),
      use: W.use.bett1(17),
    }),

    // Höhlenregal: Antippen, der Vogel hüpft aufs Dach
    [K('hoehlenregal')]: T(1, 'spielen', 7, ['regal', 'buecher'], {
      w: 22, h: 34, layer: L.TALL, skill: 'lernen',
      sprite: (o) => K(o.state.open > 0 ? 'hoehlenregal.offen' : 'hoehlenregal'),
      draw(x, y, w, h, s) {
        F(x, y, 'a1,5,20,29 b2,6,18,27 f2,6,1,26 e19,7,1,25 e-1,32,4,2 e19,32,4,2 m-1,1,24,6 k2,0,18,4 l5,-1,7,2 l16,2');
        for (let i = 0; i < 3; i++) R(x + 4, y + 9 + i * 8, w - 8, 6, HOEHLE);
        if (s.open > 0) vogel(x + 14, y - 3); else vogel(x + 8, y + 11);
        F(x, y, 'n5,18,2,5 o7,19,2,4 p9,18,2,5 q12,20,4,3 r6,28,3,3 e6,27,3,1 r11,28,3,3 e11,27,3,1');
      },
      tap: W.tipp('auf', 'bird', null, 'leaf', 3, { spread: 8, vy: 4, g: 10, life: 2 }, null, +2),
      use: W.use.regal(11),
    }),

    // Baumstumpftisch, zwei Pilzhocker (nur zum Sitzen)
    [K('baumstumpftisch')]: T(2, 'essen', 6, ['tisch', 'essen', 'sitzen'], {
      w: 40, h: 12, layer: L.FURN,
      // Pilzhocker hüpft beim Wackeln im Takt S.time·8 (wie draw)
      sprite: (o, S) => K(o.state.wiggle > 0 && S ? 'baumstumpftisch.wackeln.' + W.schritt(S, 8, 2) : 'baumstumpftisch'),
      draw(x, y, w, h, s, S) {
        const hop = s.wiggle > 0 && S ? Math.floor(S.time * 8) % 2 : 0;
        pilz(x + 4, y - hop, h + hop); pilz(x + 36, y, h);
        F(x, y, 'a12,0,16,3 c13,1,14,1 d16,1,8,1 b13,3,14,9 f13,3,1,9 e18,5,1,5 e23,4,1,6 e11,10,3,2 e26,10,3,2 r16,-2,8,2 s17,-1,6,1 n17,-3 t19,-3 n21,-3 t20,-4');
      },
      tap: W.tipp('wackeln', 'pop', { pitch: 0.8, volume: 0.7 }, 'leaf', 3, { spread: 10, vy: -10, g: 30, life: 1.6 }),
      use: W.use.tisch(),
    }),

    // Moosbank; Antippen: Schmetterlinge
    [K('moosbank')]: T(3, 'spielen', 6, ['sofa', 'sitzen'], {
      w: 34, h: 14, layer: L.FURN, sprite: K('moosbank'),
      draw(x, y, w, h) {
        F(x, y, 'a1,0,32,5 b2,1,30,3 u2,1,30,1 e9,3,6,1 a0,5,34,5 b1,6,32,3 u1,6,32,1 j1,7,32,1 k5,3,6,3 l6,3,4,1 k23,3,6,3 l24,3,4,1 v15,6 p19,5 v24,6 e2,10,4,4 e28,10,4,4 c2,10,4,1');
      },
      tap: W.tipp('wackeln', 'leaves', 0.5, K('falter'), 2, { spread: 10, vy: -14, vx: 0, life: 2.2 }),
      use: W.use.sofa([10, 24], 7),
    }),

    // Blattlampe: an hellgrün, Glühwürmchen
    [K('blattlampe')]: T(4, 'deko', 4, ['lampe', 'licht'], {
      w: 12, h: 26, layer: L.TALL, light: 'room',
      sprite: (o) => K(o.state.on ? 'blattlampe.an' : 'blattlampe.aus'),
      overlay(x, y, w, h, s) { if (s.on) W.schein2(x - 6, y + 8, 24, LICHT); },
      draw(x, y, w, h, s) {
        F(x, y, 'b5,8,2,16 b7,14,2,1 k8,13,2,1 e2,24,8,2 f3,24,6,1 a4,0,4,1 a2,1,8,1 a1,2,10,6 a3,8,6,1');
        const col = s.on ? LICHT : BLATT;
        R(x + 4, y + 1, 4, 1, col); R(x + 2, y + 2, 8, 6, col); R(x + 2, y + 2, 3, 1, s.on ? '#fff3b0' : BLATT_L);
        R(x + 6, y + 2, 1, 6, s.on ? LICHT_D : BLATT_D); P(x + 4, y + 4, s.on ? LICHT_D : BLATT_D);
        P(x + 8, y + 5, s.on ? LICHT_D : BLATT_D);
        if (s.on) W.schein(x - 6, y + 8, 24, LICHT);
      },
      tap: W.tipp('an', 'lamp', null, 'sparkle', 3, { spread: 8, vy: -6, life: 1.4, color: LICHT }, null, +4),
    }),

    // Vogelhaus: Antippen, ein Vögelchen singt
    [K('vogelhaus')]: T(5, 'deko', 3, ['deko', 'wand'], {
      w: 12, h: 16, wall: 28, layer: L.WALL,
      sprite: (o) => K(o.state.open > 0 ? 'vogelhaus.offen' : 'vogelhaus'),
      draw(x, y, w, h, s) {
        F(x, y, 'w4,0,4,1 w2,1,8,1 x0,2,12,2 w0,3,12,1 k2,1 l9,2 a1,4,10,9 r2,5,8,7 y2,5,8,1 z4,6,4,4');
        if (s.open > 0) { R(x + 4, y + 7, 4, 3, VOGEL); R(x + 4, y + 6, 3, 1, VOGEL_K); P(x + 6, y + 7, C.ink); P(x + 8, y + 8, C.orange); }
        F(x, y, 's5,11,2,1 s5,13,2,3');
      },
      tap(S, o, r) {
        o.state.open = 1.6;
        sfx('bird');
        puff(S, o, 'note', r.cx + 4, r.y + 4, 1, { vy: -12, life: 1.4 });
      },
    }),
  };

  PS.Packs.addTo('wohnstile', { types });
})(globalThis.PS = globalThis.PS || {});
