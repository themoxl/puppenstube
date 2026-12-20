// Pack „Kita & Schule“: Möbel und Dinge (Typen mit Zeichnen, Antippen, Benutzen). Teil von 44-kita.
// Stil: Farben aus PS.C bzw. gemischt, Umriss über box(), Licht von oben links, höchstens ~60 Rechtecke je Ding.
// Jedes Ding hat ein tap (ohne Figur) und meist ein use (mit Figur). Varianten stehen in o.state (persist).
// HD (plan/04 §5.4): Jeder Typ hat sprite (Frames aus art/kita.json, Generator art-src/kita.mjs), die Bilderwand
// dazu ein overlay (angepinnte Blätter), die Laterne glowSprite + glow (Schein nachts). draw bleibt Rückfall bis H3.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const K = PS.Packs.def('kita').api._k;
  const T = K.T, POSE = K.POSE, SND = K.SND, PART = K.PART;
  const A = PS.Art;
  const R = (x, y, w, h, c) => A.R(x, y, w, h, c), P = (x, y, c) => A.P(x, y, c);
  const box = (x, y, w, h, f, i) => A.box(x, y, w, h, f, i);

  // Farben einmal berechnen
  const lite = (c) => U.mix(c, C.white, 0.35), dark = (c) => U.mix(c, C.ink, 0.3);
  const WOOD = C.wood, WOOD_L = C.woodLight, WOOD_D = C.woodDark;
  const PINE = '#e7c48f', PINE_L = lite('#e7c48f'), PINE_D = dark('#e7c48f');
  const RUG = '#f2a65a', RUG_L = lite('#f2a65a'), RUG_D = dark('#f2a65a');
  const CUSH = [C.red, C.blue, C.yellow];
  const PINK_L = lite(C.pink), PINK_D = dark(C.pink);
  const TEAL_L = lite(C.teal), TEAL_D = dark(C.teal);
  const BLUE_L = lite(C.blue), BLUE_D = dark(C.blue);
  const RED_D = dark(C.red), YEL_D = dark(C.yellow), GREEN_D = dark(C.green);
  const MAT = [C.blue, C.pink, C.yellow], MAT_L = MAT.map(lite);
  const TILE = C.tile, TILE_D = C.tileDark, WATER = '#7fc8f0';
  const BOARD = '#4f7a62', BOARD_L = lite('#4f7a62');
  const MUD = '#8a5a3a', MUD_L = lite('#8a5a3a');
  const SAND = '#f0d28c', SAND_L = lite('#f0d28c'), SAND_D = dark('#f0d28c');
  const CORK = '#d8a96b', CORK_D = dark('#d8a96b'), CORK_L = lite('#d8a96b');
  const RED_L = lite(C.red), ORANGE_L = lite(C.orange);
  const TURM = [C.yellow, C.red, C.blue, C.green], PERLE = [C.red, C.yellow, C.blue, C.green, C.pink];
  const METAL = C.greyLight, METAL_D = C.grey;
  const SKIN = '#f6d0b1', BROT = '#f3d29a';
  const LAMP_OFF = '#f2c6a0', LAMP_ON = '#fff3b0';
  const BACKPACK = [C.red, C.blue, C.green, C.purple];

  // Tierzeichen der Garderobe (3×3, je höchstens 5 Punkte): Ente, Fisch, Käfer, Schnecke
  const TIERE = [
    { rows: ['.y.', 'yyo', '.y.'], pal: { y: C.yellow, o: C.orange } },
    { rows: ['b.b', 'bbb', 'b.b'], pal: { b: C.blue } },
    { rows: ['.r.', 'rkr', '.r.'], pal: { r: C.red, k: C.ink } },
    { rows: ['.t.', 't.t', 'bbb'], pal: { t: C.teal, b: C.brown } },
  ];

  // Bildmotive (6×5 bei k = 1): 0 Sonne, 1 Katze, 2 Haus, 3 Blume, 4 Regenbogen. pal: bunt oder Kreide.
  const BUNT = { y: C.yellow, o: C.orange, r: C.red, b: C.blue, g: C.green, p: C.pink, k: C.ink };
  const KREIDE = { y: '#fff3b0', o: '#ffd9b0', r: '#ffc7c2', b: '#d2eaff', g: '#d8f5c8', p: '#ffd8ea', k: '#fffaf2' };
  function q(x, y, k, dx, dy, w, h, c) { R(x + dx * k, y + dy * k, w * k, h * k, c); }
  function motiv(i, x, y, pal, k) {
    switch (i) {
      case 1: q(x, y, k, 1, 2, 4, 3, pal.o); q(x, y, k, 1, 1, 1, 1, pal.o); q(x, y, k, 4, 1, 1, 1, pal.o); q(x, y, k, 2, 3, 1, 1, pal.k); q(x, y, k, 5, 3, 1, 1, pal.o); break;
      case 2: q(x, y, k, 1, 2, 4, 3, pal.b); q(x, y, k, 0, 1, 6, 1, pal.r); q(x, y, k, 2, 0, 2, 1, pal.r); q(x, y, k, 2, 3, 1, 2, pal.y); break;
      case 3: q(x, y, k, 2, 3, 1, 2, pal.g); q(x, y, k, 2, 0, 1, 3, pal.p); q(x, y, k, 1, 1, 3, 1, pal.p); q(x, y, k, 2, 1, 1, 1, pal.y); q(x, y, k, 3, 4, 1, 1, pal.g); break;
      case 4: q(x, y, k, 1, 1, 4, 1, pal.r); q(x, y, k, 0, 2, 1, 3, pal.r); q(x, y, k, 5, 2, 1, 3, pal.r); q(x, y, k, 2, 2, 2, 1, pal.y); q(x, y, k, 1, 3, 1, 2, pal.y); q(x, y, k, 4, 3, 1, 2, pal.y); break;
      default: q(x, y, k, 2, 1, 2, 3, pal.y); q(x, y, k, 1, 2, 4, 1, pal.y); q(x, y, k, 2, 0, 2, 1, pal.o); q(x, y, k, 0, 2, 1, 1, pal.o); q(x, y, k, 5, 2, 1, 1, pal.o); q(x, y, k, 2, 4, 2, 1, pal.o);
    }
  }
  K.motivZeichnen = motiv;

  const cxOf = (r) => (r.cx != null ? r.cx : r.x + r.w / 2);
  const wig = (S, s, f) => (s.wiggle > 0 ? Math.round(Math.sin(S.time * (f || 30)) * Math.min(1, s.wiggle) * 1.5) : 0);
  const draussen = (S) => (PS.Env.weather(S) === 'regen' || PS.Env.weather(S) === 'schnee' ? 0.4 : 1);
  // Hofpause am Nachmittag: draußen lockt in der Kita doppelt
  const hof = (S, c) => { const h = K.hours(S); return c && K.atKita(c) && h >= 14.5 && h < 16.5 ? 2 : 1; };
  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];

  // HD-Bilder (plan/04 §5.4, Blatt art/kita.json): sprite(o, S, night) → Frame-Name je Zustand, wie die alte draw
  // unterscheidet; Animationen über frameTags nach S.time. Wackeln (wiggle) versetzt der Kern das ganze Bild; das
  // Hüpfen einzelner Teile (Tierzeichen der Garderobe, Turm der Bauecke) entfällt im Bild. draw bleibt als Rückfall
  // (Bild fehlt oder lädt noch) bis H3. S kann fehlen (Katalog), o.state ebenso: nie werfen, immer einen Namen.
  const MOT = ['sonne', 'katze', 'haus', 'blume', 'regenbogen'];   // Motiv-Nummer → Frame-Teil (wie motiv())
  const NO_STATE = {}, NO_LIST = [];
  const st = (o) => (o && o.state) || NO_STATE;
  const anim = (tag, S) => (PS.Sprites ? PS.Sprites.anim(tag, (S && S.time) || 0) : tag + '.0');
  const motivFrame = (base, v) => { const m = MOT[v]; return m && m !== MOT[0] ? base + '.' + m : base; };
  const bilderOf = (S) => { const d = S && S.ext && S.ext.kita; return d && Array.isArray(d.bilder) ? d.bilder : NO_LIST; };
  const nums = (pre, list) => list.map((n) => pre + n);
  const range = (a, b) => { const out = []; for (let i = a; i <= b; i++) out.push(i); return out; };
  const LEUCHTEN = T.laterne + '.leuchten';

  const types = {
    // --- Garderobe: Fächer mit Tierzeichen, Rucksack ablegen -------------------------------------------
    [T.garderobe]: {
      w: 30, h: 24, movable: true, layer: PS.LAYER.FURN, place: 'innen', tags: ['garderobe'],
      state: { zeichen: 0, haken: 0 }, persist: ['zeichen', 'haken'],
      sprite(o) { const n = (st(o).haken | 0) & 15; return n ? T.garderobe + '.haken' + n : T.garderobe; },
      spriteStates: nums('haken', range(1, 15)),
      draw(x, y, w, h, s, S) {
        box(x, y, w, h - 6, PINE);
        R(x + 1, y + 1, w - 2, 1, PINE_L);
        for (let i = 0; i < 4; i++) {
          const fx = x + 2 + i * 7;
          R(fx, y + 3, 5, 8, PINE_D);
          if ((s.haken | 0) & (1 << i)) { R(fx, y + 5, 5, 6, BACKPACK[i]); R(fx + 1, y + 4, 3, 1, C.ink); P(fx + 2, y + 7, C.white); }
          const up = (s.zeichen | 0) % 4 === i ? wig(S, s, 24) : 0;
          A.map(fx + 1, y + 12 + up, TIERE[i].rows, TIERE[i].pal);
        }
        box(x, y + h - 7, w, 3, WOOD);
        R(x + 1, y + h - 4, 2, 4, WOOD_D); R(x + w - 3, y + h - 4, 2, 4, WOOD_D);
      },
      tap(S, o, r) {
        o.state.zeichen = ((o.state.zeichen | 0) + 1) % 4;
        o.state.wiggle = 1.2;
        K.sfx(S, 'pop', o.loc, { pitch: 1.2 + 0.1 * o.state.zeichen });
        if (PS.Sim.isVisible(S, o.loc)) PS.Sim.puff(S, o.loc, 'sparkle', r.x + 4 + o.state.zeichen * 7, r.y + 12, 3, { spread: 3 });
      },
      use: { ads: { fun: 3 }, dur: 2, pose: POSE.haengen, slots: [15], stages: ['kleinkind', 'kind', 'teen'],
        end(S, c, o, interrupted) {
          if (interrupted) return;
          let h = 0;
          const id = String(c.id);
          for (let i = 0; i < id.length; i++) h = (h + id.charCodeAt(i)) % 4;
          o.state.haken = (o.state.haken | 0) | (1 << h);
          K.kd(c).rucksack = K.heute(S);
          K.sfx(S, 'pop', o.loc);
        } },
    },

    // --- Waschrinne: niedrig, zwei Hähne --------------------------------------------------------------
    [T.waschrinne]: {
      w: 20, h: 14, movable: true, layer: PS.LAYER.FURN, place: 'innen', tags: ['waschbecken'], tap: 'water',
      sprite(o, S) { return st(o).open > 0 ? anim(T.waschrinne + '.an', S) : T.waschrinne; },
      draw(x, y, w, h, s) {
        R(x + 5, y, 1, 4, C.greyDark); R(x + 5, y, 3, 1, C.greyDark);
        R(x + 14, y, 1, 4, C.greyDark); R(x + 14, y, 3, 1, C.greyDark);
        if (s.open > 0) { R(x + 7, y + 1, 1, 5, WATER); R(x + 16, y + 1, 1, 5, WATER); }
        box(x, y + 4, w, 6, TILE);
        R(x + 1, y + 5, w - 2, 1, C.white);
        R(x + 2, y + 6, w - 4, 2, s.open > 0 ? WATER : TILE_D);
        R(x + 2, y + 10, 2, 4, C.greyDark); R(x + w - 4, y + 10, 2, 4, C.greyDark);
      },
      use: { ads: { hygiene: 9 }, dur: 4, pose: 'wash', slots: [6, 15], sfx: 'wash' },
    },

    // --- Morgenkreis: Teppich mit drei Kissen -------------------------------------------------------
    [T.morgenkreis]: {
      w: 40, h: 4, movable: true, layer: PS.LAYER.BACK, place: 'innen', tags: ['teppich'],
      catalog: { group: 'spielen', order: 72, price: 4 },
      sprite(o, S) { return st(o).wiggle > 0 ? anim(T.morgenkreis + '.hopsen', S) : T.morgenkreis; },
      draw(x, y, w, h, s, S) {
        box(x, y + 1, w, 3, RUG);
        R(x + 1, y + 1, w - 2, 1, RUG_L);
        for (let i = 3; i < w - 3; i += 6) P(x + i, y + 2, RUG_D);
        for (let i = 0; i < 3; i++) {
          const hop = s.wiggle > 0 ? Math.round(Math.abs(Math.sin(S.time * 10 + i * 1.3)) * Math.min(1, s.wiggle) * 3) : 0;
          const cx = x + 4 + i * 14;
          R(cx, y - 1 - hop, 5, 2, CUSH[i]);
          P(cx + 1, y - 1 - hop, C.white);
        }
      },
      tap(S, o, r) {
        o.state.wiggle = 1.5;
        K.sfx(S, 'pop', o.loc, { pitch: 1.1 });
        K.sfx(S, SND.klatsch, o.loc, { volume: 0.5 });
        if (PS.Sim.isVisible(S, o.loc)) PS.Sim.puff(S, o.loc, 'star', cxOf(r), r.y - 4, 3, { spread: 12, vy: -16 });
      },
      use: { ads: { fun: 9 }, dur: 8, pose: POSE.klatschen, slots: [6, 20, 34], sitY: 1, stages: ALLE, sfx: SND.lied,
        appeal(S, c) { const h = K.hours(S); return h >= 8.5 && h < 10 && K.atKita(c) ? 3 : 1; },
        end(S, c, o, interrupted) { if (!interrupted) PS.Feelings.cause(S, c, 'gluecklich', { staerke: 1, quelle: 'kita' }); } },
    },

    // --- Bauecke: Kiste und Klötzchenturm ------------------------------------------------------------
    [T.bauecke]: {
      w: 30, h: 16, movable: true, layer: PS.LAYER.FURN, place: 'innen', tags: ['spielzeug'], skill: 'basteln',
      state: { turm: 2 }, persist: ['turm'], catalog: { group: 'spielen', order: 73, price: 5 },
      sprite(o) { const n = U.clamp(st(o).turm | 0, 0, 4); return n === 2 ? T.bauecke : T.bauecke + '.turm' + n; },
      spriteStates: nums('turm', [0, 1, 3, 4]),
      draw(x, y, w, h, s, S) {
        box(x, y + 9, 14, 7, WOOD);
        R(x + 1, y + 10, 12, 1, WOOD_L);
        R(x + 2, y + 7, 3, 3, C.red); R(x + 6, y + 6, 3, 4, C.blue); R(x + 10, y + 8, 3, 2, C.green);
        const n = U.clamp(s.turm | 0, 0, 4), sway = wig(S, s, 18);
        for (let i = 0; i < n; i++) {
          const by = y + h - 4 - i * 3, bx = x + 18 + (i % 2) + Math.round(sway * i * 0.5);
          box(bx, by, 6, 4, TURM[i]);
        }
        if (n > 0) {
          const tx = x + 19 + (n % 2) + Math.round(sway * n * 0.5), ty = y + h - 5 - n * 3;
          R(tx + 1, ty, 2, 1, C.orange); R(tx, ty + 1, 4, 1, C.orange);
        }
        box(x + 26, y + h - 3, 4, 3, C.purple);
      },
      tap(S, o, r) {
        o.state.wiggle = 1.3;
        const n = o.state.turm | 0;
        if (n >= 3) {
          o.state.turm = 0;
          K.sfx(S, SND.kloetze, o.loc);
          if (PS.Sim.isVisible(S, o.loc)) PS.Sim.puff(S, o.loc, PART.klotz, r.x + 21, r.y + 2, 5, { spread: 6, vy: -40, g: 160, life: 1.2, floor: r.y + r.h });
        } else {
          o.state.turm = n + 1;
          K.sfx(S, 'pop', o.loc, { pitch: 1 + n * 0.15 });
        }
      },
      use: { ads: { fun: 12 }, dur: 7, pose: POSE.bauen, slots: [7, 22], sitY: 0, sfx: SND.kloetze,
        end(S, c, o, interrupted) {
          if (interrupted) return;
          o.state.turm = Math.min(4, (o.state.turm | 0) + 1);
          if (o.state.turm >= 4) { PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: 'kita' }); K.puffObj(S, o, 'sparkle', 6, { spread: 6 }); }
        } },
    },

    // --- Puppenecke: Puppenbett mit Himmel, die Puppe winkt ------------------------------------------
    [T.puppenecke]: {
      w: 24, h: 20, movable: true, layer: PS.LAYER.FURN, place: 'innen', tags: ['spielzeug', 'puppe'],
      catalog: { group: 'spielen', order: 74, price: 5 },
      sprite(o, S) { return st(o).open > 0 ? anim(T.puppenecke + '.winken', S) : T.puppenecke; },
      draw(x, y, w, h, s, S) {
        R(x + 1, y, 2, 13, WOOD_D);
        box(x + 1, y, 13, 4, C.pink);
        R(x + 2, y + 1, 11, 1, PINK_L);
        for (let i = 3; i < 13; i += 3) P(x + 1 + i, y + 4, PINK_D);
        box(x + 2, y + 12, 20, 6, C.pink);
        R(x + 3, y + 13, 18, 1, PINK_L);
        R(x + 3, y + 18, 2, 2, PINK_D); R(x + 19, y + 18, 2, 2, PINK_D);
        R(x + 3, y + 10, 12, 3, C.white);
        R(x + 4, y + 11, 10, 1, C.blue);
        box(x + 15, y + 8, 5, 5, SKIN);
        R(x + 15, y + 8, 5, 1, C.orange);
        P(x + 16, y + 10, C.ink); P(x + 18, y + 10, C.ink);
        if (s.open > 0) {
          const up = Math.floor(S.time * 6) % 2;
          R(x + 20, y + 6 - up, 1, 3, SKIN);
        }
      },
      tap(S, o, r) {
        o.state.open = 1.5;
        K.sfx(S, SND.puppe, o.loc);
        if (PS.Sim.isVisible(S, o.loc)) PS.Sim.puff(S, o.loc, 'heart', r.x + 18, r.y + 4, 1, { vy: -12 });
      },
      use: { ads: { fun: 11 }, dur: 7, pose: POSE.wiegen, slots: [10], stages: ['kleinkind', 'kind', 'teen', 'erwachsen'], sfx: SND.puppe },
    },

    // --- Maltisch: Papier, Stifte, zwei Hocker; jedes Bild kommt an die Bilderwand ---------------------
    [T.maltisch]: {
      w: 36, h: 12, movable: true, layer: PS.LAYER.FURN, place: 'innen', tags: ['tisch', 'malen'], skill: 'malen',
      catalog: { group: 'spielen', order: 75, price: 6 },
      sprite: T.maltisch,
      draw(x, y, w, h, s) {
        box(x + 30, y - 3, 5, 5, C.blue);
        P(x + 31, y - 4, C.red); P(x + 32, y - 5, C.yellow); P(x + 33, y - 4, C.green);
        box(x, y + 2, w, 3, PINE);
        R(x + 1, y + 2, w - 2, 1, PINE_L);
        R(x + 6, y + 1, 9, 1, C.white); R(x + 19, y + 1, 9, 1, C.white);
        P(x + 9, y + 1, C.red); P(x + 23, y + 1, C.blue);
        R(x + 2, y + 5, 2, 7, WOOD_D); R(x + w - 4, y + 5, 2, 7, WOOD_D);
        R(x + 3, y + 8, 6, 1, C.red); R(x + 4, y + 9, 1, 3, RED_D); R(x + 7, y + 9, 1, 3, RED_D);
        R(x + 27, y + 8, 6, 1, C.yellow); R(x + 28, y + 9, 1, 3, YEL_D); R(x + 31, y + 9, 1, 3, YEL_D);
      },
      tap(S, o, r) {
        o.state.wiggle = 1;
        K.sfx(S, 'paint', o.loc);
        if (PS.Sim.isVisible(S, o.loc)) PS.Sim.puff(S, o.loc, 'paint', r.x + 32, r.y, 4, { spread: 3, vy: -24, g: 120, life: 1, floor: r.y + 3 });
      },
      use: { ads: { fun: 11 }, dur: 7, pose: POSE.malen, slots: [6, 30], sitY: 4, stages: ['kleinkind', 'kind', 'teen', 'erwachsen'], sfx: 'paint',
        end(S, c, o, interrupted) {
          if (interrupted) return;
          const m = K.motiv(S, c), d = K.dat(S);
          if (K.atKita(c)) {
            d.bilder.push(m);
            while (d.bilder.length > K.BILDER_MAX) d.bilder.shift();
            K.kd(c).bild = m;                    // kommt beim Abholen mit nach Hause
          }
          PS.Feelings.cause(S, c, 'stolz', { staerke: 1, quelle: 'kita' });
          K.puffObj(S, o, 'sparkle', 4, { spread: 8 });
        } },
    },

    // --- Bilderwand: Korkleiste mit den gemalten Bildern --------------------------------------------
    [T.bilderwand]: {
      w: 40, h: 12, wall: 30, movable: false, layer: PS.LAYER.WALL, place: 'innen', tags: ['bild'],
      // Korkleiste (mit Bildern) bzw. .leer (Pins); die angepinnten Bilder kommen als Overlay-Blätter (8×8)
      sprite(o, S) { return bilderOf(S).length ? T.bilderwand : T.bilderwand + '.leer'; },
      overlay(x, y, w, h, s, S) {
        const list = bilderOf(S), n = Math.min(4, list.length);
        for (let i = 0; i < n; i++) {
          const py = y + 2 + (s.wiggle > 0 && i % 2 ? wig(S, s, 20) : 0);
          A.spr(T.bilderwand + '.blatt.' + (MOT[list[i] | 0] || MOT[0]), x + 2 + i * 9, py + 8);
        }
      },
      draw(x, y, w, h, s, S) {
        box(x, y, w, h, CORK);
        R(x + 1, y + 1, w - 2, 1, CORK_L);
        const d = S && S.ext && S.ext.kita, list = d && Array.isArray(d.bilder) ? d.bilder : null;
        const n = list ? Math.min(4, list.length) : 0;
        for (let i = 0; i < n; i++) {
          const px = x + 2 + i * 9, py = y + 2 + (s.wiggle > 0 && i % 2 ? wig(S, s, 20) : 0);
          R(px, py, 8, 8, C.white);
          motiv(list[i] | 0, px + 1, py + 2, BUNT, 1);
          P(px + 3, py, C.red);
        }
        if (!n) { P(x + 6, y + 3, C.red); P(x + 20, y + 3, C.blue); P(x + 33, y + 3, C.green); R(x + 3, y + h - 3, w - 6, 1, CORK_D); }
      },
      tap(S, o, r) {
        o.state.wiggle = 1.2;
        K.sfx(S, 'sparkle', o.loc);
        if (PS.Sim.isVisible(S, o.loc)) PS.Sim.puff(S, o.loc, 'sparkle', cxOf(r), r.y + 4, 6, { spread: 16 });
      },
    },

    // --- Essenswagen: Topf mit Deckel, Obst unten -----------------------------------------------------
    [T.essenswagen]: {
      w: 18, h: 16, movable: true, layer: PS.LAYER.FURN, place: 'innen', tags: ['essen'],
      sprite(o) { return st(o).open > 0 ? T.essenswagen + '.offen' : T.essenswagen; },
      draw(x, y, w, h, s) {
        const lid = s.open > 0 ? 3 : 0;
        box(x + 4, y + 2, 10, 5, C.orange);
        R(x + 5, y + 3, 8, 1, ORANGE_L);
        R(x + 3, y + 1 - lid, 12, 2, C.greyDark);
        P(x + 8, y - lid, C.greyDark);
        if (lid) R(x + 6, y + 2, 6, 1, '#f7e3a1');
        box(x, y + 7, w, 3, METAL);
        R(x + 1, y + 10, 1, 4, METAL_D); R(x + w - 2, y + 10, 1, 4, METAL_D);
        R(x + 1, y + 12, w - 2, 1, METAL_D);
        R(x + 4, y + 10, 3, 2, C.red); R(x + 8, y + 10, 3, 2, C.yellow); R(x + 12, y + 10, 2, 2, C.green);
        R(x, y + 14, 3, 2, C.ink); R(x + w - 3, y + 14, 3, 2, C.ink);
      },
      tap(S, o, r) {
        o.state.open = 1.5;
        K.sfx(S, 'pop', o.loc, { pitch: 0.9 });
        if (PS.Sim.isVisible(S, o.loc)) PS.Sim.puff(S, o.loc, 'steam', cxOf(r), r.y, 3, { spread: 3, vy: -14, life: 1.4 });
      },
      use: { ads: { hunger: 12 }, dur: 5, pose: 'eat', slots: [9], sfx: 'eat',
        appeal(S, c) { const h = K.hours(S); return h >= 11.5 && h < 13 ? 2 : 1; },
        start(S, c, o) { o.state.open = 1.5; } },
    },

    // --- Schlafmatten: bunt, Kissen plustert sich ---------------------------------------------------
    [T.matten]: {
      w: 30, h: 4, movable: true, layer: PS.LAYER.BACK, place: 'innen', tags: ['matte'],
      sprite(o) { return st(o).wiggle > 0 ? T.matten + '.plustern' : T.matten; },
      draw(x, y, w, h, s, S) {
        for (let i = 0; i < 3; i++) { R(x + i * 10, y + 1, 10, 3, MAT[i]); R(x + i * 10, y + 1, 10, 1, MAT_L[i]); }
        R(x, y + 1, 1, 3, C.ink); R(x + w - 1, y + 1, 1, 3, C.ink); R(x, y + 4, w, 1, C.ink);
        const big = s.wiggle > 0 ? 1 : 0;
        R(x + 1, y - 1 - big, 7 + big, 2 + big, C.white);
        R(x + 21, y - 1 - big, 7 + big, 2 + big, C.white);
        P(x + 2, y - 1 - big, C.greyLight); P(x + 22, y - 1 - big, C.greyLight);
      },
      tap(S, o, r) {
        o.state.wiggle = 1.4;
        K.sfx(S, 'pop', o.loc, { pitch: 0.8, volume: 0.6 });
        if (PS.Sim.isVisible(S, o.loc)) PS.Sim.puff(S, o.loc, 'sparkle', r.x + 5, r.y - 2, 3, { spread: 4 });
      },
      // Mittagsschlaf: eine Figur je Matte, Kopf links auf dem Kissen (slot 11), liegt auf der Matte (sitY 6)
      use: { ads: { energy: 9 }, dur: 18, pose: POSE.schlafen, slots: [11], sitY: 6, stages: ['kleinkind', 'kind'], sfx: SND.nap,
        appeal(S, c) { const h = K.hours(S); return h >= 12.75 && h < 14.5 ? 3 : 0.6; } },
    },

    // --- Perlenrahmen: Zählen mit Perlen, ohne Ziffern ------------------------------------------------
    [T.perlen]: {
      w: 20, h: 22, movable: true, layer: PS.LAYER.FURN, place: 'innen', tags: ['lernen'], skill: 'lernen',
      state: { perlen: 0 }, persist: ['perlen'], catalog: { group: 'spielen', order: 76, price: 3 },
      sprite(o) { const n = U.clamp(st(o).perlen | 0, 0, 15); return n ? T.perlen + '.perlen' + n : T.perlen; },
      spriteStates: nums('perlen', range(1, 15)),
      draw(x, y, w, h, s) {
        box(x, y, w, h - 3, WOOD);
        R(x + 1, y + 1, w - 2, 1, WOOD_L);
        R(x + 2, y + 2, w - 4, h - 7, '#fdf3dc');
        const moved = U.clamp(s.perlen | 0, 0, 15);
        for (let r = 0; r < 5; r++) {
          const ry = y + 3 + r * 3;
          R(x + 2, ry + 1, w - 4, 1, C.greyDark);
          for (let i = 0; i < 3; i++) {
            const n = r * 3 + i, right = n < moved;
            R(right ? x + w - 9 + i * 2 : x + 3 + i * 2, ry, 2, 2, PERLE[r]);
          }
        }
        R(x + 2, y + h - 3, 2, 3, WOOD_D); R(x + w - 4, y + h - 3, 2, 3, WOOD_D);
      },
      tap(S, o) {
        o.state.perlen = ((o.state.perlen | 0) + 1) % 16;
        K.sfx(S, SND.perle, o.loc, { pitch: 0.9 + (o.state.perlen % 5) * 0.06 });
      },
      use: { ads: { fun: 9 }, dur: 6, pose: POSE.zaehlen, slots: [-4], stages: ['kleinkind', 'kind', 'teen', 'erwachsen'] },
    },

    // --- Turnmatte: federt, Purzelbaum -----------------------------------------------------------------
    [T.turnmatte]: {
      w: 34, h: 5, movable: true, layer: PS.LAYER.BACK, place: 'beides', tags: ['sport'], skill: 'sport',
      catalog: { group: 'spielen', order: 77, price: 4, hidden: true },   // Turnmatte: Kiste von sport
      // gedrückt im selben Takt wie draw (Ausschlag 0/1)
      sprite(o, S) {
        const s = st(o), t = (S && S.time) || 0;
        return s.wiggle > 0 && Math.round(Math.abs(Math.sin(t * 14)) * Math.min(1, s.wiggle)) ? T.turnmatte + '.federn' : T.turnmatte;
      },
      draw(x, y, w, h, s, S) {
        const b = s.wiggle > 0 ? Math.round(Math.abs(Math.sin(S.time * 14)) * Math.min(1, s.wiggle)) : 0;
        box(x, y + 1 + b, w, h - 1 - b, C.blue);
        R(x + 1, y + 2 + b, w - 2, 1, BLUE_L);
        for (let i = 8; i < w - 2; i += 8) R(x + i, y + 2 + b, 1, h - 3 - b, BLUE_D);
      },
      tap(S, o, r) {
        o.state.wiggle = 1.5;
        K.sfx(S, SND.matte, o.loc);
        if (PS.Sim.isVisible(S, o.loc)) PS.Sim.puff(S, o.loc, 'star', cxOf(r), r.y - 2, 2, { spread: 10, vy: -18 });
      },
      use: { ads: { fun: 12 }, dur: 6, pose: POSE.turnen, slots: [9, 25], stages: ['kleinkind', 'kind', 'teen', 'erwachsen'], sfx: SND.matte },
    },

    // --- Schultafel: Kreidebilder (Sonne, Katze, Haus, Blume, Regenbogen), nie Buchstaben ---------------
    [T.tafel]: {
      w: 30, h: 18, wall: 24, movable: false, layer: PS.LAYER.WALL, place: 'innen', tags: ['lernen'], skill: 'lernen',
      state: { bild: 0 }, persist: ['bild'],
      sprite(o) { return motivFrame(T.tafel, (st(o).bild | 0) % K.MOTIVE); },
      spriteStates: MOT.slice(1),
      draw(x, y, w, h, s) {
        box(x, y, w, h, WOOD_D);
        R(x + 2, y + 2, w - 4, h - 5, BOARD);
        R(x + 2, y + 2, w - 4, 1, BOARD_L);
        motiv((s.bild | 0) % K.MOTIVE, x + 9, y + 4, KREIDE, 2);
        R(x + 2, y + h - 3, w - 4, 1, WOOD_L);
        R(x + 5, y + h - 4, 2, 1, C.white); R(x + 9, y + h - 4, 2, 1, '#ffd8ea');
      },
      tap(S, o, r) {
        o.state.bild = ((o.state.bild | 0) + 1) % K.MOTIVE;
        K.sfx(S, SND.kreide, o.loc);
        if (PS.Sim.isVisible(S, o.loc)) PS.Sim.puff(S, o.loc, PART.kreide, cxOf(r), r.y + 8, 5, { spread: 8, vy: 6, g: 20, life: 1.1 });
      },
      use: { ads: { fun: 10 }, dur: 6, pose: POSE.tafel, slots: [15], stages: ['kind', 'teen', 'erwachsen', 'senior'],
        end(S, c, o, interrupted) {
          if (interrupted) return;
          o.state.bild = ((o.state.bild | 0) + 1) % K.MOTIVE;
          PS.Feelings.cause(S, c, 'stolz', { staerke: 1, quelle: 'kita' });
          K.puffObj(S, o, 'sparkle', 4, { spread: 10 }, 6);
        } },
    },

    // --- Außengelände ----------------------------------------------------------------------------------
    [T.matsch]: {
      w: 22, h: 16, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['spielzeug'], skill: 'kochen',
      state: { kuchen: 1 }, persist: ['kuchen'], catalog: { group: 'draussen', order: 78, price: 6 },
      sprite(o) { const n = U.clamp(st(o).kuchen | 0, 0, 3); return n === 1 ? T.matsch : T.matsch + '.kuchen' + n; },
      spriteStates: nums('kuchen', [0, 2, 3]),
      draw(x, y, w, h, s) {
        R(x + 1, y, 2, 6, WOOD_D);
        box(x, y + 5, w, 4, WOOD);
        R(x + 1, y + 6, w - 2, 1, WOOD_L);
        box(x + 3, y + 2, 7, 4, C.grey);
        R(x + 4, y + 3, 5, 1, MUD);
        R(x + 10, y + 1, 4, 1, C.greyDark);
        const n = U.clamp(s.kuchen | 0, 0, 3);
        for (let i = 0; i < n; i++) { R(x + 12 + i * 3, y + 3, 3, 2, MUD); P(x + 12 + i * 3, y + 3, MUD_L); }
        R(x + 1, y + 9, 2, 7, WOOD_D); R(x + w - 3, y + 9, 2, 7, WOOD_D);
        box(x + 7, y + 11, 6, 5, C.red);
        R(x + 8, y + 11, 4, 1, MUD);
      },
      tap(S, o, r) {
        o.state.wiggle = 1;
        K.sfx(S, SND.mud, o.loc);
        if (PS.Sim.isVisible(S, o.loc)) PS.Sim.puff(S, o.loc, PART.matsch, r.x + 6, r.y + 2, 6, { spread: 5, vy: -40, g: 150, life: 1, floor: r.y + r.h });
      },
      use: { ads: { fun: 13 }, dur: 7, pose: POSE.matschen, slots: [11], stages: ['kleinkind', 'kind', 'teen'], sfx: SND.mud,
        appeal(S, c) { return (PS.Env.weather(S) === 'regen' ? 1.3 : 1) * hof(S, c); },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          o.state.kuchen = ((o.state.kuchen | 0) % 3) + 1;
          PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: 'kita' });
        } },
    },

    [T.kletter]: {
      w: 34, h: 34, movable: true, layer: PS.LAYER.TALL, place: 'aussen', tags: ['spielzeug', 'sport'], skill: 'sport',
      catalog: { group: 'draussen', order: 79, price: 9, hidden: true },  // Klettergerüst: Kiste von spielplatz
      sprite(o, S) { return st(o).wiggle > 0 ? anim(T.kletter + '.flattern', S) : T.kletter; },
      draw(x, y, w, h, s, S) {
        const fl = s.wiggle > 0 ? Math.floor(S.time * 4) % 2 : 0;
        R(x + 16, y, 1, 8, C.greyDark);
        R(x + 17, y + fl, 5, 3, C.yellow); P(x + 21, y + 1 + fl, YEL_D);
        box(x + 1, y + 7, 32, 3, WOOD);
        R(x + 2, y + 8, 30, 1, WOOD_L);
        R(x + 2, y + 10, 2, h - 10, C.red); R(x + 16, y + 10, 2, h - 10, C.blue); R(x + 30, y + 10, 2, h - 10, C.red);
        R(x + 2, y + 10, 1, h - 10, RED_L); R(x + 16, y + 10, 1, h - 10, BLUE_L); R(x + 30, y + 10, 1, h - 10, RED_L);
        for (let i = 0; i < 3; i++) R(x + 4, y + 15 + i * 7, 26, 1, C.greyDark);
        R(x + 1, y + h - 1, 4, 1, C.ink); R(x + 15, y + h - 1, 4, 1, C.ink); R(x + 29, y + h - 1, 4, 1, C.ink);
      },
      tap(S, o, r) {
        o.state.wiggle = 2;
        K.sfx(S, 'swing', o.loc, { pitch: 1.2, volume: 0.7 });
        if (PS.Sim.isVisible(S, o.loc)) PS.Sim.puff(S, o.loc, 'sparkle', r.x + 20, r.y + 1, 3, { spread: 4 });
      },
      use: { ads: { fun: 14 }, dur: 7, pose: POSE.klettern, slots: [17], stages: ['kleinkind', 'kind', 'teen'], sfx: 'whee',
        appeal(S, c) { return draussen(S) * hof(S, c); } },
    },

    [T.sand]: {
      w: 34, h: 8, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['spielzeug', 'sand'], tap: 'dig',
      sprite: T.sand,
      draw(x, y, w, h) {
        box(x, y + 2, w, 6, WOOD);
        R(x + 1, y + 3, w - 2, 3, SAND);
        R(x + 2, y + 3, w - 4, 1, SAND_L);
        P(x + 8, y + 4, SAND_D); P(x + 19, y + 5, SAND_D); P(x + 27, y + 4, SAND_D);
        box(x + 24, y - 2, 5, 5, C.red);
        R(x + 25, y - 2, 3, 1, SAND);
        R(x + 6, y - 3, 1, 5, WOOD_D); R(x + 5, y + 1, 3, 2, C.blue);
      },
      use: { ads: { fun: 11 }, dur: 7, pose: 'dig', slots: [9, 25], stages: ['kleinkind', 'kind', 'teen'], sfx: 'dig',
        appeal(S, c) { return draussen(S) * hof(S, c); } },
    },

    // --- Licht ---------------------------------------------------------------------------------------
    [T.laterne]: {
      w: 10, h: 28, movable: true, layer: PS.LAYER.TALL, place: 'aussen', tags: ['licht'], tap: 'light',
      state: { on: true }, persist: ['on'],
      sprite(o) { return st(o).on ? T.laterne : T.laterne + '.aus'; },
      // Nachts (Glanz-Durchgang des Kerns, PS.Z.GLOW): leuchtendes Glas als Bild, darüber der weiche Schein
      // (zwei Rechtecke als Kreuz statt Kasten); ohne Bild das Glas als Rechteck wie bisher
      glowSprite(o) { return st(o).on ? LEUCHTEN : ''; },
      glow(x, y, w, h, s) {
        if (!s.on) return;
        if (!(PS.Sprites && PS.Sprites.drawable(LEUCHTEN))) R(x + 2, y + 3, 6, 5, LAMP_ON);
        const g = A.g();
        g.globalAlpha = 0.12;
        R(x - 7, y, 24, 10, C.lightWarm);
        R(x - 3, y - 4, 16, 18, C.lightWarm);
        g.globalAlpha = 1;
      },
      draw(x, y, w, h, s) {
        R(x + 4, y + 9, 2, h - 11, C.greyDark);
        R(x + 2, y + h - 2, 6, 2, C.greyDark);
        box(x + 1, y + 1, 8, 8, C.grey);
        R(x + 2, y + 3, 6, 5, s.on ? LAMP_ON : C.glass);
        R(x + 3, y, 4, 1, C.greyDark);
      },
    },
    [T.lampe]: {
      w: 10, h: 7, ceiling: true, movable: false, layer: PS.LAYER.WALL, place: 'innen', tags: ['licht'], tap: 'light', light: 'room',
      sprite(o) { return st(o).on ? T.lampe : T.lampe + '.aus'; },
      draw(x, y, w, h, s) {
        R(x + 4, y, 2, 3, C.inkSoft);
        box(x, y + 3, w, 4, s.on ? LAMP_ON : LAMP_OFF);
        R(x + 1, y + 4, w - 2, 1, C.white);
      },
    },

    // --- Glocke am Eingang ---------------------------------------------------------------------------
    [T.glocke]: {
      w: 10, h: 30, movable: false, layer: PS.LAYER.TALL, place: 'aussen', tags: ['glocke'],
      sprite(o, S) { return st(o).wiggle > 0 ? anim(T.glocke + '.laeuten', S) : T.glocke; },
      draw(x, y, w, h, s, S) {
        R(x + 4, y + 4, 2, h - 6, WOOD_D);
        R(x + 1, y + 3, 8, 2, WOOD_D);
        R(x + 1, y + h - 2, 8, 2, C.stone);
        const sw = wig(S, s, 12);
        box(x + 2 + sw, y + 5, 6, 5, C.yellow);
        R(x + 3 + sw, y + 6, 1, 2, '#fff3b0');
        P(x + 4 + sw, y + 10, YEL_D);
      },
      tap(S, o, r) {
        o.state.wiggle = 2;
        K.sfx(S, SND.bell, o.loc);
          if (o.loc === K.SCHULE) K.klingeln(S);
        if (PS.Sim.isVisible(S, o.loc)) PS.Sim.puff(S, o.loc, 'note', r.x + 5, r.y + 2, 1, { vy: -14 });
      },
    },

    // --- Dinge zum Mitnehmen (Tag 'ding': auf eine Figur ziehen → Hand-Ding gleichen Namens) --------------
    [T.dose]: {
      w: 10, h: 7, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['ding', 'essen'],
      catalog: { group: 'essen', order: 70 },
      sprite(o) { return st(o).open > 0 ? T.dose + '.offen' : T.dose; },
      draw(x, y, w, h, s) {
        const lid = s.open > 0 ? 2 : 0;
        box(x, y + 2, w, 5, C.teal);
        R(x + 1, y + 3, w - 2, 1, TEAL_L);
        if (lid) { R(x + 2, y + 2, 6, 1, BROT); P(x + 4, y + 2, C.green); }
        R(x + 1, y + 1 - lid, w - 2, 2, TEAL_D);
        P(x + 4, y + 4, C.white);
      },
      tap(S, o, r) {
        o.state.open = 1.4;
        K.sfx(S, 'pop', o.loc, { pitch: 1.3 });
        if (PS.Sim.isVisible(S, o.loc)) PS.Sim.puff(S, o.loc, 'sparkle', cxOf(r), r.y, 3, { spread: 4 });
      },
    },
    [T.bild]: {
      w: 12, h: 10, wall: 30, movable: true, layer: PS.LAYER.WALL, place: 'beides', tags: ['ding', 'bild'],
      state: { motiv: 0 }, persist: ['motiv'],
      sprite(o) { return motivFrame(T.bild, (st(o).motiv | 0) % K.MOTIVE); },
      spriteStates: MOT.slice(1),
      draw(x, y, w, h, s) {
        box(x, y, w, h, C.white, WOOD_D);
        motiv((s.motiv | 0) % K.MOTIVE, x + 3, y + 3, BUNT, 1);
      },
      tap(S, o, r) {
        o.state.wiggle = 1.2;
        K.sfx(S, 'sparkle', o.loc);
        if (PS.Sim.isVisible(S, o.loc)) PS.Sim.puff(S, o.loc, 'sparkle', cxOf(r), r.y + 2, 5, { spread: 6 });
      },
    },
  };

  PS.Packs.addTo('kita', { types });
})(globalThis.PS = globalThis.PS || {});
