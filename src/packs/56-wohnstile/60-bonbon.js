// Pack „wohnstile“, Stil Bonbon: Zuckerwattebett, Bonbonregal, Törtchentisch, Bonbon-Sofa (Durchwechseln),
// Lutscherlampe, Bonbon-Girlande; Antippen lässt Bonbons purzeln.
// HD: sprite je Typ (Frames wohnstile:<name>[.<zustand>]), Leuchtbild der Lutscherlampe als glowSprite; Lichtschein
// bleibt overlay, draw und glow = Rückfall.
(function (PS) {
  'use strict';
  const W = PS.Packs.def('wohnstile').api.werkzeug, STIL = 'bonbon', NR = 5;
  const { U, C, R, P, box, K, sfx, puff, L } = W.basis;

  const ROSA = W.drei(C.pink), MINZ = W.drei(U.mix(C.green, C.white, 0.45)), ZITRON = W.drei(U.mix(C.yellow, C.white, 0.3));
  const FLIEDER = W.drei(U.mix(C.purple, C.white, 0.35)), SCHOKO = W.drei(U.mix(C.brown, C.ink, 0.15));
  const SAHNE = C.white, KIRSCHE = C.red, GLAS = U.mix(C.glass, C.white, 0.4);
  const SOFA = [ROSA, MINZ, ZITRON], AKZENT = [MINZ, FLIEDER, ROSA];
  const STREUSEL = [C.pink, C.yellow, C.purple, C.teal];
  const SOFA_F = 'f0,2,36,13 a1,3,34,11 c1,3,34,1 c5,4,2,4 c11,4,2,4 c17,4,2,4 c23,4,2,4 c29,4,2,4 g8,5 h20,6 g26,5 c4,8,28,4 b17,8,1,4 ' +
    'f-1,6,6,7 d0,7,4,5 e0,7,4,1 d-3,6,2,2 d-3,11,2,2 f31,6,6,7 d32,7,4,5 e32,7,4,1 d37,6,2,2 d37,11,2,2 i3,15,2,2 i31,15,2,2';
  const SOFA_P = SOFA.map((T, v) => [T[0], T[1], T[2], AKZENT[v][0], AKZENT[v][2], C.ink, STREUSEL[v], STREUSEL[v + 1], SCHOKO[0]]);
  const LOLLI_AN = U.mix(C.pink, '#fff3b0', 0.55);
  const SAG = [0, 1, 2, 2, 1, 0];
  const GIRLANDE = [C.pink, MINZ[0], C.yellow, FLIEDER[0], C.orange];

  function bonbon(cx, cy, col) { R(cx - 1, cy, 3, 2, col); P(cx - 2, cy, col); P(cx + 2, cy + 1, col); }
  function cupcake(sx, y, h, T) {
    R(sx - 3, y + 3, 7, 3, C.ink); R(sx - 2, y + 2, 5, 1, C.ink); R(sx - 2, y + 3, 5, 2, SAHNE); P(sx, y + 2, KIRSCHE);
    R(sx - 2, y + 6, 5, h - 6, T[0]); R(sx - 1, y + 6, 1, h - 6, T[1]); R(sx + 1, y + 6, 1, h - 6, T[1]);
  }

  // Farben der Formen F (a = FARBE[0], b = FARBE[1] …)
  const FARBE = [SAHNE, ROSA[0], C.ink, ROSA[2], FLIEDER[2], C.white, MINZ[0], MINZ[2], ROSA[1], FLIEDER[0], FLIEDER[1], C.pink, ZITRON[0], C.red, SCHOKO[0], C.greyLight, LOLLI_AN, '#fff3b0', C.inkSoft];
  const F = (x, y, f) => W.F(x, y, f, FARBE), T = (k, g, p, tags, def) => W.typ(STIL, NR, k, g, p, tags, def);

  const types = {
    // Zuckerwattebett mit Lutscher-Pfosten
    [K('zuckerwattebett')]: T(0, 'schlafen', 8, ['bett', 'kinderbett', 'schlafen'], {
      w: 34, h: 18, layer: L.FURN, sprite: K('zuckerwattebett'),
      draw(x, y, w, h) {
        F(x, y, 'a3,9,3,9 b3,11 b4,13 b5,15 c2,0,4,1 c0,1,10,8 c6,2,4,1 d1,2,8,6 d3,1,2,1 e6,3,3,3 f2,2 c6,12,26,4 a7,13,24,2');
        for (let i = x + 8; i < x + w - 4; i += 4) R(i, y + 13, 2, 2, ROSA[0]);
        F(x, y, 'f7,9,23,3 e8,6,6,4 f8,6,6,1 g13,7,16,5 h13,7,16,1');
        for (let i = 0; i < 5; i++) P(x + 15 + i * 3, y + 9 + (i % 2), STREUSEL[i % 4]);
        F(x, y, 'a31,6,2,12 c28,0,6,6 b29,1,4,4 f30,2,2,1 f31,3 i7,16,2,2 i27,16,2,2');
      },
      tap: W.tipp('wackeln', K('candy_pop'), null, K('bonbon'), 4, { spread: 10, vy: -40, g: 140, life: 1.4, boden: 1 }),
      use: W.use.bett1(17),
    }),

    // Bonbonregal: Gläser, bunte Bücher, Zuckerstange
    [K('bonbonregal')]: T(1, 'spielen', 7, ['regal', 'buecher'], {
      w: 22, h: 32, layer: L.TALL, skill: 'lernen',
      sprite: (o) => K(o.state.open > 0 ? 'bonbonregal.offen' : 'bonbonregal'),
      draw(x, y, w, h, s) {
        F(x, y, 'c0,2,22,30 j1,3,20,28 e2,4,18,25 c-1,0,24,3 a0,1,22,1 a3,3 a10,3 a16,3,1,2 k2,12,18,1 k2,21,18,1');
        const auf = s.open > 0 ? 2 : 0;
        for (let j = 0; j < 2; j++) {
          const jx = x + 3 + j * 9;
          R(jx, y + 5, 7, 7, C.ink); R(jx + 1, y + 6, 5, 5, GLAS); R(jx, y + 4 - auf, 7, 1, j ? MINZ[0] : ROSA[0]);
          P(jx + 2, y + 9, STREUSEL[j]); P(jx + 4, y + 8, STREUSEL[j + 1]); P(jx + 3, y + 10, STREUSEL[j + 2]);
          P(jx + 1, y + 6, C.white);
        }
        F(x, y, 'l3,14,2,7 g5,15,2,6 m7,14,2,7 k9,16,2,5 b13,17,5,4 b4,23,5,5 f5,24,3,1 f6,26 a6,28,1,2 a13,23,2,7 a13,22,4,1 a16,23 n13,24 n14,26 n13,28 n15,22');
      },
      tap: W.tipp('auf', K('candy_pop'), { pitch: 1.2 }, K('bonbon'), 3, { spread: 6, vy: -36, g: 140, life: 1.4, boden: 1 }, null, +4),
      use: W.use.regal(11),
    }),

    // Törtchentisch mit Kirsche, zwei Cupcake-Hocker
    [K('toertchentisch')]: T(2, 'essen', 6, ['tisch', 'essen', 'sitzen'], {
      w: 40, h: 12, layer: L.FURN,
      // Kirsche hüpft beim Wackeln im Takt S.time·8 (wie draw)
      sprite: (o, S) => K(o.state.wiggle > 0 && S ? 'toertchentisch.wackeln.' + W.schritt(S, 8, 2) : 'toertchentisch'),
      draw(x, y, w, h, s, S) {
        cupcake(x + 4, y, h, MINZ); cupcake(x + 36, y, h, FLIEDER);
        F(x, y, 'c8,0,24,3 a9,1,22,1 b10,3,20,7 d10,3,1,7 o10,7,20,1 a11,3,2,1 a17,3,1,2 a25,3,2,1 c9,10,22,2 a10,10,20,1');
        const hop = s.wiggle > 0 && S ? Math.floor(S.time * 8) % 2 : 0;
        R(x + 19, y - 3 - hop, 3, 3, KIRSCHE); P(x + 20, y - 4 - hop, C.green); P(x + 19, y - 3 - hop, C.white);
      },
      tap: W.tipp('wackeln', 'pop', { pitch: 1.3, volume: 0.7 }, 'sparkle', 4, { spread: 4, vy: -10, life: 0.8, color: C.pink }, null, -3),
      use: W.use.tisch(),
    }),

    // Bonbon-Sofa: Antippen wechselt Rosa, Minze, Zitrone
    [K('bonbonsofa')]: T(3, 'spielen', 6, ['sofa', 'sitzen'], {
      w: 36, h: 17, layer: L.FURN,
      state: { variant: 0 }, persist: ['on', 'v', 'variant'],
      sprite: (o) => K('bonbonsofa.v' + W.vari(o.state, 3)),
      draw(x, y, w, h, s) {
        W.F(x, y, SOFA_F, SOFA_P[W.vari(s, 3)]);
      },
      tap(S, o, r) {
        W.weiter(o, 3);
        o.state.wiggle = 1;
        sfx(K('candy_pop'));
        puff(S, o, K('bonbon'), r.cx, r.y + 2, 3, { spread: 10, vy: -34, g: 140, life: 1.3, floor: W.boden(o) - 1 });
      },
      use: W.use.sofa([11, 25], 7),
    }),

    // Lutscherlampe: an hell und rosig
    [K('lutscherlampe')]: T(4, 'deko', 4, ['lampe', 'licht'], {
      w: 12, h: 28, layer: L.TALL, light: 'room',
      sprite: (o) => K(o.state.on ? 'lutscherlampe.an' : 'lutscherlampe.aus'),
      glowSprite: (o) => (o.state.on ? K('lutscherlampe.an.glanz') : null),
      overlay(x, y, w, h, s) { if (s.on) W.schein2(x - 6, y + 10, 24, LOLLI_AN); },
      draw(x, y, w, h, s) {
        F(x, y, 'a5,11,2,15 p6,11,1,15 c2,26,8,2 b3,26,6,1 c2,0,8,11 c0,2,12,7 c1,1,10,9');
        const col = s.on ? LOLLI_AN : ROSA[0], sw = s.on ? '#fff3b0' : C.white;
        R(x + 2, y + 1, 8, 9, col); R(x + 1, y + 2, 10, 7, col); R(x + 3, y + 3, 6, 1, sw); R(x + 8, y + 4, 1, 3, sw);
        R(x + 4, y + 7, 5, 1, sw); R(x + 3, y + 5, 1, 2, sw); R(x + 5, y + 5, 2, 1, sw);
        if (s.on) W.schein(x - 6, y + 10, 24, LOLLI_AN);
      },
      glow(x, y, w, h, s) {
        if (!s.on || W.bildDa(K('lutscherlampe.an.glanz'))) return;   // sonst hat glowSprite gezeichnet
        F(x, y, 'q2,1,8,9 r3,3,6,1 r4,7,5,1');
      },
      tap: W.tipp('an', 'lamp', null, 'sparkle', 3, { spread: 5, vy: -8, life: 0.8, color: C.pink }, null, +5),
    }),

    // Bonbon-Girlande: Antippen, Bonbons hüpfen und purzeln
    [K('bonbongirlande')]: T(5, 'deko', 3, ['deko', 'wand'], {
      w: 30, h: 8, wall: 44, layer: L.WALL,
      // Bonbons hüpfen beim Wackeln im Takt S.time·8 (wie draw)
      sprite: (o, S) => K(o.state.wiggle > 0 && S ? 'bonbongirlande.wackeln.' + W.schritt(S, 8, 2) : 'bonbongirlande'),
      draw(x, y, w, h, s, S) {
        F(x, y, 's0,0,1,2 s29,0,1,2');
        for (let i = 0; i < 6; i++) R(x + i * 5, y + SAG[i], 5, 1, C.inkSoft);
        const hop = s.wiggle > 0 && S ? Math.floor(S.time * 8) % 2 : 0;
        for (let i = 0; i < 5; i++) bonbon(x + 5 + i * 5, y + SAG[i + 1] + 2 - (i % 2 ? hop : 0), GIRLANDE[i]);
      },
      tap: W.tipp('wackeln', K('candy_pop'), { pitch: 1.3, volume: 0.8 }, K('bonbon'), 2, { spread: 10, vy: -10, g: 140, life: 1.6, boden: 1 }, null, +4),
    }),
  };

  PS.Packs.addTo('wohnstile', { types });
})(globalThis.PS = globalThis.PS || {});
