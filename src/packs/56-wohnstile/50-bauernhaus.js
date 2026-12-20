// Pack „wohnstile“, Stil Bauernhaus: bemaltes Bett, Bauernschrank, Bauerntisch, Kachelofen mit Ofenbank (ohne Feuer),
// Bauernlampe, Kuckucksuhr. Karo = Vichy-Karo (werkzeug.karo).
// HD: sprite je Typ (Frames wohnstile:<name>[.<zustand>]); Kuckucksuhr: Pendel als Bildfolge, Lichtschein der
// Bauernlampe bleibt overlay, draw = Rückfall.
(function (PS) {
  'use strict';
  const W = PS.Packs.def('wohnstile').api.werkzeug, STIL = 'bauernhaus', NR = 4, karo = W.karo;
  const { U, C, R, P, box, K, sfx, puff, L } = W.basis;

  const BEMALT = W.drei(U.mix(C.teal, C.white, 0.3)), HOLZ = W.drei(C.wood);
  const KACHEL = W.drei(U.mix(C.green, C.white, 0.3)), KACHEL_W = U.mix(C.green, C.orange, 0.25);
  const KARO_R = U.mix(C.red, C.white, 0.1), BROT = '#d9a05b', BROT_L = '#f0c27f';
  const LICHT = '#fff3b0', VOGEL = C.yellow;
  const KLEID = [C.red, C.blue, C.green];
  const PENDEL = [0, 1, 1, 0, -1, -1];

  function blume(x, y, col) { R(x, y, 3, 3, col); P(x + 1, y + 1, C.yellow); R(x + 1, y + 3, 1, 4, C.green); P(x, y + 5, C.green); }
  function hocker(sx, y, h) {
    R(sx - 3, y + 5, 7, 2, HOLZ[0]); R(sx - 3, y + 5, 7, 1, HOLZ[2]); P(sx, y + 6, KARO_R);
    R(sx - 2, y + 7, 1, h - 7, HOLZ[1]); R(sx + 2, y + 7, 1, h - 7, HOLZ[1]);
  }

  // Farben der Formen F (a = FARBE[0], b = FARBE[1] …)
  const FARBE = [C.ink, BEMALT[0], BEMALT[2], C.red, C.yellow, HOLZ[1], C.white, C.greyLight, KARO_R, HOLZ[2], BEMALT[1], HOLZ[0], BROT, BROT_L, U.mix(BROT, C.ink, 0.3), KACHEL[2], KACHEL[1], C.greyDark, C.green];
  const F = (x, y, f) => W.F(x, y, f, FARBE), T = (k, g, p, tags, def) => W.typ(STIL, NR, k, g, p, tags, def);

  const types = {
    // Bemaltes Holzbett mit Karo-Decke
    [K('bauernbett')]: T(0, 'schlafen', 8, ['bett', 'schlafen'], {
      w: 44, h: 20, layer: L.FURN, sprite: K('bauernbett'),
      draw(x, y, w, h) {
        F(x, y, 'a1,-1,5,1 a0,0,7,20 b1,1,5,18 c1,1,1,18');
        blume(x + 2, y + 3, C.red);
        F(x, y, 'a38,6,6,14 b39,7,4,12 d40,9 e41,10 f6,13,32,4 c6,14,32,1 g6,10,32,3 g7,7,7,4 h7,7,7,1 g23,7,7,4 i13,8,25,1');
        karo(x + 13, y + 9, w - 19, 4);
        F(x, y, 'f7,17,2,3 f35,17,2,3');
      },
      tap: W.tipp('wackeln', 'pop', 0.7, 'flower', 3, { spread: 4, vy: -16, life: 1.2 }, 4, +2),
      use: W.use.bett2(),
    }),

    // Bauernschrank mit Blumen, drinnen Karo-Wäsche
    [K('bauernschrank')]: T(1, 'schlafen', 7, ['kleiderschrank', 'schlafen'], {
      w: 22, h: 36, layer: L.TALL,
      sprite: (o) => K(o.state.open > 0 ? 'bauernschrank.offen' : 'bauernschrank'),
      draw(x, y, w, h, s) {
        F(x, y, 'a-1,0,24,3 j0,1,22,1 a0,2,22,32 b1,3,20,30 c1,3,20,1 i9,4,2,1 i12,4,2,1 i9,5,5,1 i11,6 c3,8,7,22 c12,8,7,22');
        blume(x + 5, y + 12, C.red); blume(x + 14, y + 12, C.red);
        F(x, y, 'e7,22 e15,22 k11,4,1,28 f10,19 f12,19 f1,34,3,2 f18,34,3,2');
        if (s.open > 0) {
          F(x, y, 'f1,7,20,25 l2,12,18,1');
          karo(x + 3, y + 8, 7, 4);
          F(x, y, 'g12,9,7,3 b12,10,7,1');
          for (let i = 0; i < 3; i++) { R(x + 4 + i * 5, y + 14, 3, 3, KLEID[i]); R(x + 3 + i * 5, y + 17, 5, 9, KLEID[i]); }
          F(x, y, 'b-5,6,5,26 a-5,6,1,26 b22,6,5,26 a26,6,1,26');
        }
      },
      tap: W.tipp('auf', 'door', 0.7, 'flower', 2, { spread: 6, vy: -14, life: 1.2 }, null, +8),
      use: W.use.schrank(11),
    }),

    // Bauerntisch: Karo-Tuch, Brot, Kakaokanne
    [K('bauerntisch')]: T(2, 'essen', 6, ['tisch', 'essen', 'sitzen'], {
      w: 40, h: 12, layer: L.FURN, sprite: K('bauerntisch'),
      draw(x, y, w, h) {
        hocker(x + 4, y, h); hocker(x + 36, y, h);
        F(x, y, 'a8,0,24,2 j9,0,22,1');
        karo(x + 9, y + 2, 22, 4);
        F(x, y, 'f10,6,2,6 f28,6,2,6 m12,-3,7,3 n13,-3,5,1 o14,-2 o16,-2 g23,-5,4,5 b23,-5,4,1 g27,-4 g27,-2');
      },
      tap: W.tipp('wackeln', 'pop', { volume: 0.6, pitch: 1.2 }, 'steam', 2, { spread: 1, vy: -10, life: 1.4 }, 25, -6),
      use: W.use.tisch(),
    }),

    // Kachelofen mit Ofenbank: warm, ohne Feuer
    [K('kachelofen')]: T(3, 'spielen', 6, ['ofenbank', 'sitzen'], {
      w: 30, h: 28, layer: L.FURN,
      sprite: (o) => K(o.state.open > 0 ? 'kachelofen.warm' : 'kachelofen'),
      draw(x, y, w, h, s) {
        F(x, y, 'a0,0,30,3 p1,1,28,1');
        box(x + 2, y + 2, w - 4, 18, s.open > 0 ? KACHEL_W : KACHEL[0]);
        F(x, y, 'p3,3,24,1');
        for (let i = 1; i < 4; i++) R(x + 2 + i * 6, y + 3, 1, 16, KACHEL[1]);
        F(x, y, 'q3,8,24,1 q3,14,24,1 a12,10,6,4 r13,11,4,2 h14,11 a-1,19,32,3 j0,20,30,1 i4,17,7,2 g6,17 g9,18 i18,17,7,2 g20,17 g23,18 f1,22,2,6 f14,22,2,6 f27,22,2,6');
      },
      tap(S, o, r) {
        o.state.open = 1.6;
        sfx(K('stove_warm'));
        puff(S, o, 'steam', r.cx, r.y, 3, { spread: 8, vy: -8, life: 1.6 });
        puff(S, o, 'heart', r.cx, r.y + 6, 1, { vy: -12, life: 1.2 });
      },
      use: W.use.sofa([9, 21], 8),
    }),

    // Bauernlampe mit Karo-Schirm
    [K('bauernlampe')]: T(4, 'deko', 4, ['lampe', 'licht'], {
      w: 10, h: 26, layer: L.TALL, light: 'room',
      sprite: (o) => K(o.state.on ? 'bauernlampe.an' : 'bauernlampe.aus'),
      overlay(x, y, w, h, s) { if (s.on) W.schein2(x - 6, y + 8, 22); },
      draw(x, y, w, h, s) {
        F(x, y, 'f4,9,2,15 l3,13,4,2 l3,19,4,1 f1,24,8,2 j2,24,6,1 a2,0,6,1 a0,1,10,8');
        if (s.on) { R(x + 1, y + 1, 8, 7, LICHT); R(x + 3, y + 1, 1, 7, '#ffd9a0'); R(x + 6, y + 1, 1, 7, '#ffd9a0'); R(x + 1, y + 4, 8, 1, '#ffd9a0'); }
        else karo(x + 1, y + 1, 8, 7);
        if (s.on) W.schein(x - 6, y + 8, 22);
      },
      tap(S, o) {
        o.state.on = !o.state.on;
        sfx('lamp');
      },
    }),

    // Kuckucksuhr: Pendel; Antippen: Kuckuck
    [K('kuckucksuhr')]: T(5, 'deko', 3, ['kuckucksuhr', 'deko', 'wand'], {
      w: 14, h: 20, wall: 30, layer: L.WALL,
      // Pendel im Takt S.time·3 (6 Bilder); nach dem Antippen schaut der Kuckuck heraus
      sprite: (o, S) => K('kuckucksuhr' + (o.state.open > 0 ? '.offen.' : '.') + W.schritt(S, 3, 6)),
      draw(x, y, w, h, s, S) {
        F(x, y, 'f5,0,4,1 f2,1,10,1 f-1,2,16,2 j-1,2,16,1 s1,1 s12,1 s7,-1 a1,4,12,10 l2,5,10,8');
        if (s.open > 0) { R(x + 5, y + 5, 4, 3, C.ink); R(x + 4, y + 2, 5, 3, VOGEL); P(x + 8, y + 2, C.ink); P(x + 9, y + 3, C.orange); P(x + 4, y + 4, C.orange); }
        else { R(x + 5, y + 5, 4, 3, HOLZ[1]); P(x + 6, y + 6, HOLZ[2]); }
        F(x, y, 'g4,9,6,4 a7,10,1,2 a7,11,2,1');
        const k = PENDEL[Math.floor((S ? S.time : 0) * 3) % 6], px = x + 7 + k;
        R(px, y + 14, 1, 4, HOLZ[1]); R(px - 1, y + 18, 3, 2, C.yellow);
        F(x, y, 'r3,14,1,2 f2,16,3,3 r10,14 f9,15,3,3');
      },
      tap: W.tipp('auf', K('cuckoo'), null, 'note', 1, { vy: -12, life: 1.4 }),
    }),
  };

  PS.Packs.addTo('wohnstile', { types });
})(globalThis.PS = globalThis.PS || {});
