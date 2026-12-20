// Pack „wohnstile“, Stil Weltraum: Raketenbett (Wölkchen statt Flammen), Kapselschrank, Mondtisch, Sternensofa,
// Planetenlampe (Durchwechseln), Sternenbild (leuchtet nachts). Keine Außerirdischen.
// HD: sprite je Typ (Frames wohnstile:<name>[.<zustand>]), Leuchtbilder als glowSprite; Lichtschein der Planetenlampe
// und die Sternschnuppe bleiben overlay (Code, R2), draw und glow = Rückfall.
(function (PS) {
  'use strict';
  const W = PS.Packs.def('wohnstile').api.werkzeug, STIL = 'weltraum', NR = 3;
  const { U, C, R, P, R2, box, K, sfx, puff, L } = W.basis;

  const NACHT = W.drei(U.mix(C.blue, C.ink, 0.3)), SILBER = W.drei(C.greyLight), ROT = W.drei(C.red);
  const RAUM = U.mix(U.mix(C.blue, C.purple, 0.45), C.ink, 0.35);
  const STERN = C.yellow, STERN_L = '#fff6c8', STERN_D = U.mix(C.yellow, C.ink, 0.25);
  const MOND = W.drei('#e9e4d4');
  const PLANET = [W.drei(C.purple), W.drei(C.orange), W.drei(C.teal)];
  const PLANET_AN = [U.mix(C.purple, C.white, 0.55), U.mix(C.orange, C.white, 0.55), U.mix(C.teal, C.white, 0.55)];
  const KLEID = [C.white, C.orange, C.teal, C.yellow];
  // Sterne des Sternenbilds (feste Plätze, 03 §1.1: keine Zufallswerte beim Zeichnen)
  const STERNE = [3, 3, 8, 6, 15, 2, 4, 12, 11, 15, 17, 10, 21, 15, 9, 9];
  const BAHN = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

  function planetHocker(sx, y, h, T, ring) {
    R(sx - 2, y + 2, 5, 1, C.ink); R(sx - 3, y + 3, 7, 4, C.ink); R(sx - 2, y + 3, 5, 3, T[0]); R(sx - 2, y + 3, 2, 1, T[2]);
    if (ring) R(sx - 4, y + 5, 9, 1, STERN_D);
    R(sx, y + 7, 1, h - 8, C.greyDark); R(sx - 2, y + h - 1, 5, 1, C.greyDark);
  }
  function stern(x, y, col) { R(x, y + 1, 3, 1, col); R(x + 1, y, 1, 3, col); }

  // Farben der Formen F (a = FARBE[0], b = FARBE[1] …)
  const FARBE = [C.ink, ROT[0], ROT[2], C.glass, C.greyDark, SILBER[0], C.white, C.greyLight, NACHT[0], NACHT[2], STERN, SILBER[2], SILBER[1], NACHT[1], MOND[0], MOND[2], MOND[1], STERN_L, STERN_D, RAUM, C.orange];
  const F = (x, y, f) => W.F(x, y, f, FARBE), T = (k, g, p, tags, def) => W.typ(STIL, NR, k, g, p, tags, def);

  const types = {
    // Raketenbett; Antippen: ruckeln, Wölkchen und Sterne
    [K('raketenbett')]: T(0, 'schlafen', 8, ['bett', 'kinderbett', 'schlafen'], {
      w: 38, h: 22, layer: L.FURN, sprite: K('raketenbett'),
      draw(x, y, w, h) {
        F(x, y, 'a0,2,7,20 b1,3,5,18 c1,3,1,17 a2,6,3,3 d3,7 e-2,16,2,4 a6,15,26,7 f7,16,24,5 g7,16,24,1 b7,18,24,1 a18,17,4,3 d19,18,2,1 g7,13,24,3 g8,10,6,4 h8,10,6,1 i13,11,18,5 j13,11,18,1');
        stern(x + 16, y + 12, STERN);
        F(x, y, 'k22,13');
        stern(x + 26, y + 12, STERN);
        F(x, y, 'a31,9,3,13 a34,11,2,9 a36,15 b31,10,2,11 b33,12,2,7 c31,10,1,4');
      },
      tap(S, o, r) {
        o.state.wiggle = 1.5;
        sfx(K('rocket_whoosh'));
        puff(S, o, 'steam', r.x - 2, r.y + r.h - 4, 3, { spread: 2, vx: -12, vy: -6, life: 1.4 });
        puff(S, o, 'star', r.cx, r.y, 3, { spread: 12, vy: -18, life: 1.2 });
      },
      use: W.use.bett1(17),
    }),

    // Kapselschrank mit Bullauge und Antenne, drinnen Anzüge
    [K('kapselschrank')]: T(1, 'schlafen', 7, ['kleiderschrank', 'schlafen'], {
      w: 22, h: 36, layer: L.TALL,
      // Antennenlicht blinkt im Takt S.time·1,5; nachts dunkles Bullauge mit Stern
      sprite: (o, S, night) => K('kapselschrank' + (o.state.open > 0 ? '.offen' : '.zu') + (night ? '.nacht.' : '.') + W.schritt(S, 1.5, 2)),
      draw(x, y, w, h, s, S, o, night) {
        F(x, y, 'e10,-4,1,4');
        P(x + 10, y - 5, S && Math.floor(S.time * 1.5) % 2 ? C.red : ROT[1]);
        F(x, y, 'a4,0,14,2 a1,2,20,3 a0,5,22,29 f5,1,12,1 f2,3,18,2 f1,5,20,27 l2,4,1,27 m20,5,1,27 a7,7,8,6');
        R(x + 8, y + 8, 6, 4, night ? C.glassNight : C.glass); P(x + 9, y + 9, night ? STERN_L : C.white);
        F(x, y, 'j3,16,6,14 j13,16,6,14 m11,15,1,17 k5,19 k16,24 m9,23 m13,23 e2,34,4,2 e16,34,4,2');
        if (s.open > 0) {
          F(x, y, 'n1,15,20,17 m2,17,18,1');
          for (let i = 0; i < 4; i++) { R(x + 3 + i * 4, y + 18, 3, 3, KLEID[i]); R(x + 3 + i * 4, y + 21, 3, 8, KLEID[i]); }
          F(x, y, 'f-5,15,5,17 a-5,15,1,17 f22,15,5,17 a26,15,1,17');
        }
      },
      tap: W.tipp('auf', K('space_beep'), null, 'star', 2, { spread: 6, vy: -14, life: 1 }, null, +4),
      use: W.use.schrank(11),
    }),

    // Mondtisch mit Kratern, Planetenhocker
    [K('mondtisch')]: T(2, 'essen', 6, ['tisch', 'essen', 'sitzen'], {
      w: 40, h: 12, layer: L.FURN, sprite: K('mondtisch'),
      draw(x, y, w, h) {
        planetHocker(x + 4, y, h, PLANET[0], true); planetHocker(x + 36, y, h, PLANET[1], false);
        F(x, y, 'a9,-1,22,1 a8,0,24,4 o9,0,22,3 p9,0,22,1 q13,2,3,1 q22,1,2,1 q27,2 e19,4,2,6 a15,10,10,2 m16,10,8,1 g12,-4,3,3 g15,-3');
        stern(x + 24, y - 4, STERN);
      },
      tap: W.tipp('wackeln', K('space_beep'), { pitch: 0.9 }, 'star', 2, { spread: 8, vy: -14, life: 1 }, null, -2),
      use: W.use.tisch(),
    }),

    // Sternensofa mit Mondsichel-Armlehne
    [K('sternensofa')]: T(3, 'spielen', 6, ['sofa', 'sitzen'], {
      w: 36, h: 18, layer: L.FURN, sprite: K('sternensofa'),
      draw(x, y, w, h) {
        F(x, y, 'a0,2,36,14 i1,3,34,12 j1,3,34,1');
        stern(x + 8, y + 4, STERN);
        F(x, y, 'r15,6');
        stern(x + 21, y + 4, STERN);
        F(x, y, 'r28,5 a-2,0,7,16 k-1,1,5,14 i1,2,3,11 r-1,1,1,13 a31,6,6,10 i32,7,4,8 j32,7,4,1 j5,9,26,4 n18,9,1,4 m3,16,2,2 m31,16,2,2');
      },
      tap: W.tipp('wackeln', 'sparkle', 0.8, 'star', 3, { spread: 12, vy: -16, life: 1.2 }, null, +2),
      use: W.use.sofa([11, 25], 7),
    }),

    // Planetenlampe: jedes Einschalten ein anderer Planet
    [K('planetenlampe')]: T(4, 'deko', 4, ['lampe', 'licht'], {
      w: 14, h: 26, layer: L.TALL, light: 'room',
      state: { variant: 0 }, persist: ['on', 'v', 'variant'],
      sprite: (o) => K('planetenlampe.v' + W.vari(o.state, 3) + (o.state.on ? '.an' : '.aus')),
      glowSprite: (o) => (o.state.on ? K('planetenlampe.v' + W.vari(o.state, 3) + '.an.glanz') : null),
      overlay(x, y, w, h, s) { if (s.on) W.schein2(x - 5, y + 9, 24, PLANET_AN[W.vari(s, 3)]); },
      draw(x, y, w, h, s) {
        const v = W.vari(s, 3), T = PLANET[v], col = s.on ? PLANET_AN[v] : T[0];
        F(x, y, 'm6,10,2,14 l6,10,1,14 a3,24,8,2 f4,24,6,1 a3,0,8,1 a2,1,10,8 a3,9,8,1');
        R(x + 3, y + 1, 8, 8, col); R(x + 3, y + 4, 8, 1, s.on ? T[0] : T[1]);
        R(x + 4, y + 2, 2, 1, s.on ? C.white : T[2]);
        F(x, y, 's-1,6,16,1 s0,5 s13,7');
        if (s.on) W.schein(x - 5, y + 9, 24, PLANET_AN[v]);
      },
      glow(x, y, w, h, s) {
        if (!s.on) return;
        const v = W.vari(s, 3);
        if (W.bildDa(K('planetenlampe.v' + v + '.an.glanz'))) return;   // glowSprite hat gezeichnet
        R(x + 3, y + 1, 8, 8, PLANET_AN[v]);
        F(x, y, 'g4,2,2,1 s-1,6,16,1');
      },
      tap(S, o, r) {
        o.state.on = !o.state.on;
        if (o.state.on) W.weiter(o, 3);
        sfx(o.state.on ? K('space_beep') : 'lamp');
        if (o.state.on) puff(S, o, 'star', r.cx, r.y + 2, 2, { spread: 6, vy: -12, life: 1 });
      },
    }),

    // Sternenbild: kreisende Rakete; Antippen: Sternschnuppe
    [K('sternenbild')]: T(5, 'deko', 3, ['bild', 'deko', 'wand'], {
      w: 26, h: 20, wall: 26, layer: L.WALL,
      // Rakete kreist: Bahnplatz BAHN[S.time·1,5] (16 Bilder); nachts leuchten Sterne und Mond (glowSprite)
      sprite: (o, S) => K('sternenbild.' + BAHN[W.schritt(S, 1.5, 16)]),
      glowSprite: K('sternenbild.glanz'),
      overlay(x, y, w, h, s) {   // Sternschnuppe nach dem Antippen (3 Rechtecke wie draw, Halbpixel)
        if (!(s.open > 0)) return;
        const sx = x + 4 + Math.min(14, Math.floor((1.6 - s.open) * 12));
        R2(sx, y + 4, 2, 1, STERN_L); R2(sx - 2, y + 3, 1, 1, STERN); R2(sx - 4, y + 2, 1, 1, STERN_D);
      },
      draw(x, y, w, h, s, S) {
        F(x, y, 'm0,0,26,20 t1,1,24,18 l0,0,26,1');
        for (let i = 0; i < STERNE.length; i += 2) P(x + 1 + STERNE[i], y + 1 + STERNE[i + 1], i % 4 ? STERN_L : STERN);
        F(x, y, 'o20,2,2,1 o19,3,2,3 o20,6,2,1 u4,13,4,4 s3,15,6,1');
        const k = BAHN[Math.floor((S ? S.time : 0) * 1.5) % 16], rx = x + 3 + k, ry = y + 9 + (k % 4 < 2 ? 0 : 1);
        R(rx, ry, 3, 2, C.white); P(rx + 3, ry, C.red); P(rx - 1, ry + 1, C.orange);
        if (s.open > 0) {
          const sx = x + 4 + Math.min(14, Math.floor((1.6 - s.open) * 12));
          R(sx, y + 4, 2, 1, STERN_L); P(sx - 2, y + 3, STERN); P(sx - 4, y + 2, STERN_D);
        }
      },
      glow(x, y, w, h) {
        if (W.bildDa(K('sternenbild.glanz'))) return;                 // glowSprite hat gezeichnet
        for (let i = 0; i < STERNE.length; i += 2) P(x + 1 + STERNE[i], y + 1 + STERNE[i + 1], STERN_L);
        F(x, y, 'p19,3,1,3 p20,2,2,1 p20,6,2,1');
      },
      tap: W.tipp('auf', 'sparkle', null, 'sparkle', 4, { spread: 6, vx: 12, vy: -4, life: 0.9, color: STERN_L }, 8, +4),
    }),
  };

  PS.Packs.addTo('wohnstile', { types });
})(globalThis.PS = globalThis.PS || {});
