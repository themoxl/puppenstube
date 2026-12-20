// Acht neue Freizeit-Orte: kleine, frei spielbare Szenen ohne Aufgaben, Timer oder Gewinnzwang.
// Die acht Orte haben eigene Kulissen, erkennbare Bilder und zusammenhängende Tätigkeiten.
// Zeichenregeln und Pack-API: plan/02 und plan/03, Pixel-Art-Rückfallzeichnung ohne externe Bilder.
(function (PS) {
  'use strict';
  const ID = 'freizeitorte', N = (s) => ID + ':' + s;
  const C = PS.C, U = PS.U, A = PS.Art;
  const R = A.R, P = A.P, B = A.box;
  const W = 350, FLOOR = 186;
  const STUFEN = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const tint = (c, a) => U.mix(c, C.white, a);
  const dark = (c, a) => U.mix(c, C.ink, a);
  const palette = [C.pink, C.teal, C.yellow, C.blue, C.purple];
  const types = {}, placements = [], locations = [], items = {};
  const icon = (rows, pal) => ({ rows, pal });
  const HEART = icon(['.hh.hh.', 'hhhhhhh', 'hhhhhhh', '.hhhhh.', '..hhh..', '...h...', '.......'], { h: C.pink });
  const STAR = icon(['...s...', '...s...', 'sssssss', '.sssss.', '..sss..', '..s.s..', '.s...s.'], { s: C.yellow });
  const ICONS = {
    camping: icon(['...d...', '..dyd..', '.dyayd.', 'dya.ayd', 'dy.a.yd', 'dy.a.yd', 'ddddddd'], { d: C.woodDark, y: C.yellow, a: C.orange }),
    tierheim: icon(['.a...a.', 'aaa.aaa', '.a...a.', '..ddd..', '.ddddd.', '.ddddd.', '..ddd..'], { a: C.brown, d: C.woodDark }),
    hotel: icon(['..bbb..', '.bbbbb.', 'bbbbbbb', 'bwbwbwb', 'bbbbbbb', 'bwbwbwb', 'bbbwbbb'], { b: C.purple, w: C.glass }),
    atelier: icon(['..ppp..', '.pyrgp.', 'pbppyp.', 'ppp.pp.', '.ppp...', '..ppp..', '...p...'], { p: C.woodLight, y: C.yellow, r: C.red, g: C.green, b: C.blue }),
    markt: icon(['rrrrrrr', 'rwrwrwr', 'rrrrrrr', 'b.y.g.b', 'bbbbbbb', 'b.....b', 'bbbbbbb'], { r: C.red, w: C.white, b: C.woodDark, y: C.yellow, g: C.green }),
    werkstatt: icon(['....b.b', '...bb.b', '...bbbb', '..bb...', '.bb....', 'bb.....', 'b......'], { b: C.blue }),
    kino: icon(['bbbbbbb', 'bwwwwwb', 'bwygywb', 'bwwwwwb', 'bbbbbbb', '.r.r.r.', '.r.r.r.'], { b: C.inkSoft, w: C.white, y: C.yellow, g: C.green, r: C.red }),
    flughafen: icon(['...b...', '..bbb..', '...b...', '.bbbbb.', 'bbwbwbb', '...b...', '..bbb..'], { w: C.glass, b: C.blue }),
  };
  function datum(S) {
    if (!S.ext[ID]) S.ext[ID] = { tier: 0, adoptiert: [], reiseziel: 0 };
    return S.ext[ID];
  }
  function sanitize(d) {
    d = d && typeof d === 'object' ? d : {};
    return {
      tier: U.clamp(Math.floor(Number(d.tier) || 0), 0, 2),
      adoptiert: Array.isArray(d.adoptiert) ? [0, 1, 2].filter((i) => d.adoptiert.indexOf(i) >= 0) : [],
      reiseziel: U.clamp(Math.floor(Number(d.reiseziel) || 0), 0, 3),
    };
  }
  const phase = (s, n) => U.clamp(Math.floor(Number(s.phase) || 0), 0, n - 1);
  function effect(S, o, sound, kind, color) {
    const r = PS.Loc.of(o).objRect(o);
    PS.Sim.sfx(sound || 'sparkle', { at: o, volume: 0.6 });
    PS.Sim.puff(S, o.loc, kind || 'sparkle', r.x + r.w / 2, r.y + r.h / 3, 5,
      { color: color || C.yellow, vy: -16, spread: 10, life: 0.7 });
    o.state.wiggle = 0.4;
  }
  function choose(S, o, count, sound, kind, color) {
    o.state.phase = (phase(o.state, count) + 1) % count;
    effect(S, o, sound, kind, color);
    PS.emit(N('gespielt'), { S, o, phase: o.state.phase });
    return true;
  }
  function station(loc, key, x, w, h, draw, opts) {
    opts = opts || {};
    const type = N(loc + '-' + key), count = opts.count || 3;
    const tap = opts.tap || ((S, o) => choose(S, o, count, opts.sound, opts.particle, opts.color));
    const t = {
      w, h, draw, place: 'beides', movable: false, layer: PS.LAYER.FURN,
      state: { phase: opts.initial || 0, wiggle: 0 }, persist: ['phase'],
      tags: opts.tags || ['freizeit'], tap,
    };
    if (opts.portal) t.portal = { to: opts.portal };
    if (!opts.noUse && !opts.portal) {
      t.use = {
        slots: opts.slots || [Math.round(w / 2)], pose: opts.pose || 'sit', stages: opts.stages || STUFEN,
        dur: opts.dur || 4, ads: opts.manual ? {} : (opts.ads || { fun: 7 }), sitY: opts.sitY || 0,
        appeal: opts.manual ? () => 0 : () => 0.8,
        start: opts.start || undefined,
        end(S, c, o, interrupted) {
          if (interrupted) return;
          if (opts.end) opts.end(S, c, o);
          else choose(S, o, count, opts.sound, opts.particle, opts.color);
          PS.Feelings.cause(S, c, 'verspielt', { staerke: 1, quelle: ID });
        },
      };
    }
    if (opts.skill) t.skill = opts.skill;
    types[type] = t;
    placements.push({ id: type, type, loc: N(loc), level: 0, x });
    return type;
  }
  function door(x, y, w, h) {
    B(x + 2, y + 3, w - 4, h - 3, C.wood);
    R(x, y, w, 5, C.roofDark); R(x + 1, y + 1, w - 2, 2, C.roofLight);
    B(x + 6, y + 9, w - 12, 8, C.glass); P(x + w - 6, y + h - 6, C.yellow);
    R(x + 4, y + h - 2, w - 8, 1, C.woodDark);
  }
  // Kulissen sind ruhiger als die anfassbaren Spielobjekte: wenig Umriss, eigene Architektur und Böden.
  function windowGlass(x, y, w, h, frame) {
    R(x, y, w, h, frame); R(x + 2, y + 2, w - 4, h - 4, C.glass);
    R(x + 4, y + 4, w - 8, 2, C.white);
    R(x + Math.floor(w / 2) - 1, y + 2, 2, h - 4, tint(frame, 0.5));
    R(x + 2, y + Math.floor(h / 2), w - 4, 2, tint(frame, 0.5));
    R(x - 2, y + h, w + 4, 3, frame);
  }
  function pine(x, y, w, h, col) {
    R(x + Math.floor(w / 2) - 1, y + h - 8, 3, 8, tint(C.wood, 0.28));
    for (let i = 0; i < 4; i++) {
      const ww = Math.round(w * (0.25 + 0.25 * i));
      const xx = Math.round(x + (w - ww) / 2);
      R(xx, y + i * Math.floor((h - 8) / 4), ww, Math.ceil((h - 8) / 3), col);
      R(xx + 2, y + i * Math.floor((h - 8) / 4), Math.max(1, ww - 4), 2, tint(col, 0.22));
    }
  }
  function checkerFloor(base, line, step) {
    R(0, FLOOR, W, 38, base);
    for (let y = FLOOR + 7, i = 0; y < FLOOR + 38; y += 8, i++) {
      R(0, y, W, 1, line);
      for (let x = (i % 2) * Math.floor(step / 2); x < W; x += step) R(x, y - 7, 1, 7, line);
    }
  }
  function lamp(cx, y, frame) {
    R(cx, y, 1, 10, frame); R(cx - 5, y + 10, 11, 3, frame);
    R(cx - 8, y + 13, 17, 3, tint(C.lightWarm, 0.18)); R(cx - 6, y + 16, 13, 2, C.lightWarm);
  }
  function outdoorBackdrop(loc) {
    if (loc === 'camping') {
      const grass = A.theme('gras', C.grass), leaves = A.theme('laub', C.green);
      const mountain = '#bfd4da', peak = '#ecf2f5';
      // Stufenförmige Bergkette, ruhiger See am Horizont und Kiefern am Waldrand.
      for (let i = 0; i < 4; i++) {
        const x = i * 95 - 22, y = 73 + (i % 2) * 13;
        for (let j = 0; j < 8; j++) R(x + j * 6, y + (7 - j) * 6, 112 - j * 12, 9 + j * 6, mountain);
        R(x + 42, y, 28, 8, peak); R(x + 36, y + 8, 41, 5, peak);
      }
      R(0, 130, W, 56, tint(grass, 0.45)); R(0, 140, W, 11, '#b7e0e6');
      for (let i = 0; i < 11; i++) R(4 + i * 31, 142 + i % 3 * 3, 15, 1, '#e3f2f4');
      for (let i = 0; i < 9; i++) pine(i * 42 - 12, 102 + i % 3 * 7, 32, 54 + i % 2 * 11, tint(leaves, 0.32));
      R(0, 173, W, 13, tint(grass, 0.22)); R(0, FLOOR, W, 40, grass);
      R(0, FLOOR + 10, W, 11, '#ebd6b3'); R(0, FLOOR + 10, W, 1, '#f4e3c9');
      for (let i = 0; i < 26; i++) {
        const x = i * 13 + 4; P(x, FLOOR + 4 + i % 3, tint(grass, 0.45));
        if (i % 4 === 0) { P(x + 2, FLOOR + 3, C.white); P(x + 1, FLOOR + 4, C.yellow); }
      }
      return;
    }
    // Wochenmarkt: Stadtplatz statt derselben Waldkulisse. Häuser und Markisen bleiben im Hintergrund blass.
    const houses = ['#e9d8c6', '#ead1cf', '#d2e3e3', '#e4daf1'];
    for (let i = 0; i < 5; i++) {
      const x = i * 71 - 3, y = 87 + i % 3 * 9, c = houses[i % houses.length];
      R(x, y, 70, FLOOR - y, c); R(x - 3, y - 5, 76, 6, dark(c, 0.12));
      R(x + 22, y - 10, 9, 5, dark(c, 0.12));
      for (let j = 0; j < 3; j++) {
        const xx = x + 7 + j * 20;
        R(xx, y + 11, 13, 17, tint(C.glass, 0.52)); R(xx + 6, y + 11, 1, 17, C.white);
        R(xx - 1, y + 29, 15, 2, tint(dark(c, 0.1), 0.25));
      }
      R(x + 4, y + 41, 62, 3, dark(c, 0.09));
    }
    R(0, 163, W, FLOOR - 163, '#e5ddd5'); R(0, 162, W, 2, '#c9b8a8');
    R(26, 123, W - 44, 1, '#b49c83');
    for (let i = 0; i < 16; i++) {
      const x = 26 + i * 19, c = tint(palette[i % palette.length], 0.43);
      R(x, 124, 9, 3, c); R(x + 2, 127, 5, 3, c); P(x + 4, 130, c);
    }
    checkerFloor('#d9cbbd', '#c4b5a7', 22); R(0, FLOOR + 33, W, 3, '#eedfd1');
  }
  function indoorBackdrop(loc, wall, col) {
    const trim = tint(dark(col, 0.24), 0.42), soft = dark(wall, 0.12);
    const ceiling = tint(wall, 0.25);
    R(0, 43, W, 11, ceiling); R(0, 52, W, 3, trim);
    R(0, 55, W, FLOOR - 55, wall);
    R(0, FLOOR - 5, W, 5, soft);
    if (loc === 'tierheim') {
      const tile = '#e2eee7';
      R(0, 112, W, FLOOR - 117, tile);
      for (let y = 113; y < FLOOR - 5; y += 12) R(0, y, W, 1, '#c5dcd0');
      for (let x = 0; x < W; x += 16) R(x, 112, 1, FLOOR - 117, '#c5dcd0');
      R(0, 111, W, 3, trim);
      for (let i = 0; i < 3; i++) windowGlass(36 + i * 105, 72, 67, 35, '#bed4c4');
      // Pfotenmuster als ruhige Friese zwischen Fenstern.
      for (let i = 0; i < 3; i++) { const x = 119 + i * 105; R(x, 91, 8, 5, '#acc7bb'); P(x - 1, 87, '#acc7bb'); P(x + 3, 85, '#acc7bb'); P(x + 8, 87, '#acc7bb'); }
      checkerFloor('#e1e9e3', '#bfcfc7', 23);
    } else if (loc === 'hotel') {
      // Warme Hotellobby mit hohen Fenstern, Vorhängen und Läufer.
      R(0, 59, W, 7, '#ead3cb'); R(0, 150, W, 31, '#e8d4c6');
      for (let i = 0; i < 4; i++) {
        const x = 34 + i * 81;
        windowGlass(x, 73, 41, 57, '#d6bcac');
        R(x - 6, 73, 7, 58, '#d1b3d2'); R(x + 40, 73, 7, 58, '#d1b3d2');
        R(x - 7, 70, 55, 3, '#baa0bf'); R(x - 4, 107, 5, 4, '#e4cbaa'); R(x + 42, 107, 5, 4, '#e4cbaa');
      }
      checkerFloor('#edd4b3', '#d9ba92', 26);
      R(22, FLOOR + 5, W - 44, 23, '#c9a7ce'); R(24, FLOOR + 7, W - 48, 2, '#efdfc6');
      R(24, FLOOR + 24, W - 48, 2, '#efdfc6');
      for (let x = 32; x < W - 20; x += 23) { R(x, FLOOR + 14, 4, 5, '#e9cce0'); R(x - 2, FLOOR + 16, 8, 1, '#e9cce0'); }
    } else if (loc === 'atelier') {
      // Atelier: Oberlicht, Kunstpostkarten und Farbproben; Holzdielen mit wenigen Farbtupfern.
      for (let i = 0; i < 3; i++) windowGlass(34 + i * 109, 66, 72, 37, '#d8c8aa');
      R(16, 112, W - 32, 3, '#d6bd90');
      for (let i = 0; i < 9; i++) {
        const x = 29 + i * 34, c = tint(palette[i % palette.length], 0.42);
        R(x, 105, 9, 7, c); R(x + 1, 104, 7, 2, tint(c, 0.4));
      }
      for (let i = 0; i < 4; i++) {
        const x = 32 + i * 89;
        R(x, 124, 24, 21, '#d6c1a0'); R(x + 2, 126, 20, 17, '#fff9ef');
        R(x + 5, 138, 14, 3, tint(palette[i], 0.52)); R(x + 10, 130, 5, 7, tint(palette[i + 1], 0.5));
      }
      checkerFloor('#ebd6b8', '#d4bb9c', 35);
      for (let i = 0; i < 6; i++) P(19 + i * 51, FLOOR + 16 + i % 3 * 5, tint(palette[i % palette.length], 0.45));
    } else if (loc === 'werkstatt') {
      // Werkzeugwand und großes Rolltor; klare, kühle Werkstatt statt Wohnung.
      R(0, 61, W, 12, '#b7c8db'); R(0, 75, W, 4, '#cbd5e0');
      R(210, 78, 124, 99, '#c5ceda'); R(214, 81, 116, 95, '#dce4ec');
      for (let y = 87; y < 176; y += 8) R(214, y, 116, 1, '#b6c3d2');
      R(220, 92, 104, 18, '#b2c8da'); R(222, 94, 100, 14, '#d8ecf7');
      for (let x = 238; x < 322; x += 22) R(x, 94, 2, 14, '#b2c8da');
      for (let i = 0; i < 2; i++) {
        const x = 34 + i * 89;
        R(x, 82, 70, 53, '#d0d5df');
        for (let y = 85; y < 134; y += 7) for (let xx = x + 3; xx < x + 70; xx += 9) P(xx, y, '#b9c3cf');
        // Silhouetten: Zange, Schraubenzieher und Ringschlüssel.
        R(x + 12, 92, 3, 28, '#a9b5c3'); R(x + 7, 90, 13, 4, '#a9b5c3');
        R(x + 32, 90, 4, 25, '#a9b5c3'); R(x + 30, 113, 9, 8, '#b6a8a4');
        R(x + 52, 98, 3, 23, '#a9b5c3'); R(x + 48, 91, 11, 9, '#a9b5c3'); R(x + 51, 93, 5, 4, '#d0d5df');
      }
      checkerFloor('#d1d6dd', '#bbc3ce', 30); R(0, FLOOR + 6, W, 3, '#e7daa8');
    } else if (loc === 'kino') {
      // Samtige Kino-Wand, Vorhang und Teppich; keine Tageslicht-Fenster hinter der Leinwand.
      R(0, 55, W, FLOOR - 60, '#c4b2cb');
      R(0, 58, 161, FLOOR - 63, '#b99ab5');
      for (let x = 0; x < 163; x += 14) { R(x, 59, 5, FLOOR - 64, '#c9a9c0'); R(x + 5, 59, 3, FLOOR - 64, '#ad8ba8'); }
      R(0, 58, 164, 9, '#a47c99'); R(0, 67, 164, 2, '#e1c49e');
      R(164, 134, W - 164, 47, '#c7a6b0'); R(164, 133, W - 164, 3, '#b795a5');
      for (let i = 0; i < 3; i++) {
        const x = 179 + i * 54;
        R(x, 86, 28, 38, '#ab93b7'); R(x + 3, 89, 22, 32, '#e2cedf');
        // Leise Filmplakate mit Motiven (Stern, Hügel, Mond).
        if (i === 0) { R(x + 11, 95, 4, 14, '#e2bfa5'); R(x + 6, 100, 14, 4, '#e2bfa5'); }
        else if (i === 1) { R(x + 7, 105, 14, 11, '#b8ccba'); R(x + 11, 99, 7, 6, '#b8ccba'); }
        else { R(x + 9, 94, 13, 14, '#ecd8aa'); R(x + 15, 94, 7, 9, '#e2cedf'); }
      }
      R(0, FLOOR, W, 40, '#b88eaa'); R(0, FLOOR + 23, W, 2, '#d3b1c6');
      for (let x = 13; x < W; x += 34) { R(x, FLOOR + 12, 3, 3, '#d3b1c6'); R(x + 12, FLOOR + 30, 3, 3, '#d3b1c6'); }
    } else if (loc === 'flughafen') {
      // Panorama auf das Rollfeld und den Tower, terminaltypische Glas-/Metall-Architektur.
      R(14, 63, W - 28, 106, '#a8c6da');
      R(18, 67, W - 36, 98, '#cae7f2'); R(18, 116, W - 36, 30, '#c3ddb9');
      R(18, 141, W - 36, 24, '#bac7d0');
      for (let x = 22; x < W - 18; x += 29) R(x, 151, 14, 2, '#eff7fa');
      const tower = '#a0b7c8'; R(278, 91, 9, 50, tower); R(273, 84, 19, 12, tower); R(275, 86, 15, 6, '#dce9ef');
      // Silhouette eines Flugzeugs auf der anderen Seite der weißen Fensterpfosten.
      R(44, 124, 98, 9, '#e9f1f3'); R(48, 120, 87, 5, '#e9f1f3'); R(75, 120, 20, 19, '#d3e2e8');
      R(46, 113, 13, 13, '#d3e2e8'); R(48, 134, 87, 2, '#a0b7c8');
      for (let x = 48; x < W - 19; x += 49) R(x, 64, 3, 104, '#dceaf0');
      R(14, 112, W - 28, 3, '#dceaf0'); R(0, 169, W, 12, '#d1e4ec');
      checkerFloor('#e0ecf1', '#c5d8e2', 30); R(0, FLOOR + 19, W, 2, tint(col, 0.65));
    } else checkerFloor('#eddac2', '#d8c1a6', 24);
    // Sparsame Deckenleuchten; Kino hat nur Wand-/Wegeleuchten.
    if (loc !== 'kino') for (const x of [24, 110, 196, 282, 328]) lamp(x, 54, trim);
    else for (const x of [171, 238, 326]) { R(x, 73, 8, 9, '#a994ad'); R(x + 1, 75, 6, 5, '#e7d3af'); }
  }
  function field(loc, outdoor, wall, accent) {
    const col = accent || C.teal;
    locations.push({
      id: N(loc), icon: ICONS[loc], order: 120 + locations.length, width: W, fitW: 326,
      levels: [{ floorY: FLOOR, ceilY: outdoor ? null : 52, walk: [4, W - 4] }],
      entry: { level: 0, x: 25 }, sky: true, outdoor,
      rooms: outdoor ? [] : [{ id: loc, level: 0, x0: 0, x1: W, y0: 52, y1: FLOOR, tags: ['innen'] }],
      backdrop(_a, S) {
        if (outdoor) outdoorBackdrop(loc);
        else indoorBackdrop(loc, wall, col);
      },
    });
    station(loc, 'eingang', 3, 20, 32, door, {
      portal: 'zuhause', tap(S, o) { effect(S, o, 'door'); },
    });
  }
  function workbench(x, y, w, h, s, color) {
    const c = color || C.wood;
    B(x, y + h - 15, w, 8, c);
    R(x + 3, y + h - 7, 4, 7, C.woodDark); R(x + w - 7, y + h - 7, 4, 7, C.woodDark);
    R(x + 2, y + h - 13, w - 4, 2, tint(c, 0.35));
  }
  function suitcase(x, y, w, h, s) {
    const p = phase(s, 3), c = p === 2 ? C.teal : p === 1 ? C.blue : C.pink;
    B(x + w / 2 - 5, y, 10, 5, C.woodDark);
    B(x + 2, y + 4, w - 4, h - 4, c);
    R(x + 6, y + 5, 3, h - 7, dark(c, 0.3)); R(x + w - 9, y + 5, 3, h - 7, dark(c, 0.3));
    R(x + 3, y + h - 5, w - 6, 2, tint(c, 0.35));
    if (p === 1) { B(x + 7, y + 7, w - 14, 9, C.lightWarm); P(x + w / 2, y + 9, C.red); }
    if (p === 2) { B(x + w - 13, y + 6, 8, 8, C.white); R(x + w - 11, y + 10, 4, 2, C.green); }
  }
  function snack(x, y, col) { B(x, y, 8, 6, col); R(x + 1, y + 1, 5, 1, tint(col, 0.4)); }
  function basket(x, y, w, h, s) {
    const p = phase(s, 3);
    B(x + 5, y + 1, w - 10, 15, C.woodDark); R(x + 7, y + 3, w - 14, 11, p ? C.lightWarm : C.glass);
    B(x, y + 9, w, h - 9, C.woodLight);
    for (let i = 1; i < 4; i++) R(x + 2, y + 10 + i * 3, w - 4, 1, C.woodDark);
    if (p) { snack(x + 4, y + 7, C.red); snack(x + w - 12, y + 6, C.yellow); }
    if (p === 2) snack(x + w / 2 - 4, y + 4, C.green);
  }

  // 1. Campingplatz. Zelt ausrollen → aufrichten → schlafen, Picknick vorbereiten und Sternensuche.
  field('camping', true, null, C.grass);
  station('camping', 'zelt', 40, 82, 50, (x, y, w, h, s) => {
    const p = phase(s, 3), col = p === 2 ? C.teal : C.orange;
    if (!p) {
      B(x + 13, y + 35, w - 26, 15, C.teal); R(x + 17, y + 37, w - 34, 2, C.white);
      R(x + 25, y + 34, 3, 16, C.woodDark); R(x + w - 28, y + 34, 3, 16, C.woodDark);
      return;
    }
    for (let i = 0; i < 12; i++) {
      const a = i * 3, tw = w - 4 - 2 * a;
      R(x + 2 + a, y + h - 4 - (i + 1) * 3, tw, 4, i % 2 ? col : dark(col, 0.09));
    }
    R(x + 2, y + h - 4, w - 4, 4, C.woodDark);
    B(x + w / 2 - 10, y + h - 26, 20, 22, dark(col, 0.35));
    R(x + w / 2 - 5, y + h - 21, 10, 17, p === 2 ? C.lightWarm : C.inkSoft);
    P(x + w / 2, y + 7, C.white);
  }, { pose: 'lie', ads: { energy: 7 }, slots: [27, 55], dur: 7, sitY: 3, initial: 1,
    start(S, c, o) { if (!o.state.phase) o.state.phase = 1; },
    end(S, c, o) { o.state.phase = 2; effect(S, o, 'yawn', 'star'); },
  });
  station('camping', 'picknickkorb', 137, 33, 25, basket, { pose: 'eat', ads: { hunger: 8 }, sound: 'eat' });
  station('camping', 'picknick', 184, 70, 18, (x, y, w, h, s) => {
    B(x, y + 3, w, h - 3, C.pink);
    for (let i = 0; i < 8; i++) R(x + 2 + i * 8, y + 4, 3, h - 5, C.white);
    if (phase(s, 3)) {
      B(x + 22, y, 12, 9, C.white); snack(x + 24, y + 2, C.yellow);
      B(x + 41, y + 1, 12, 9, C.white); snack(x + 43, y + 2, C.red);
    }
  }, { pose: 'sit_eat', slots: [10, 59], sitY: 2, ads: { hunger: 6, fun: 5 }, sound: 'eat' });
  station('camping', 'sterne', 275, 51, 42, (x, y, w, h, s) => {
    const p = phase(s, 3);
    R(x + 23, y + 13, 4, 29, C.woodDark);
    R(x + 10, y + 36, 31, 4, C.woodDark);
    B(x + 4, y + 8 - p * 3, 37, 13, C.blue);
    R(x + 5, y + 10 - p * 3, 34, 2, C.glass);
    B(x + 38, y + 8 - p * 3, 7, 13, C.inkSoft);
    P(x + 47, y + 4, C.yellow);
    if (p) { P(x + 44, y + 1, C.yellow); P(x + 49, y + 10, C.white); }
  }, { manual: true, sound: 'sparkle', particle: 'star', skill: 'lernen' });

  // 2. Tierheim: das konkret ausgewählte Tier füttern/bürsten, danach auf Wunsch einziehen lassen.
  field('tierheim', false, '#e8f4e3', C.green);
  const animals = ['katze', 'hund', 'hase'];
  const fur = [C.grey, '#c89b73', '#eee2d1'];
  function animal(x, y, n, p) {
    const col = fur[n];
    if (n === 2) {
      B(x + 7, y, 6, 16, col); B(x + 18, y, 6, 16, col);
      R(x + 9, y + 2, 2, 12, C.pink); R(x + 20, y + 2, 2, 12, C.pink);
    } else if (n === 0) {
      // Spitze Katzenohren und helle Ohrmuscheln.
      R(x + 5, y + 5, 3, 10, C.inkSoft); R(x + 8, y + 8, 5, 7, col);
      R(x + 24, y + 5, 3, 10, C.inkSoft); R(x + 19, y + 8, 5, 7, col);
      R(x + 7, y + 9, 3, 6, C.pink); R(x + 22, y + 9, 3, 6, C.pink);
    }
    B(x + 9, y + 28, 19, 10, col);
    B(x + 4, y + 13, 24, 21, col);
    if (n === 1) {
      B(x + 2, y + 12, 6, 16, C.brown); B(x + 24, y + 12, 6, 16, C.brown);
    }
    R(x + 11, y + 25, 10, 5, tint(col, 0.6));
    R(x + 10, y + 21, 2, 2, C.ink); R(x + 21, y + 21, 2, 2, C.ink);
    R(x + 14, y + 26, 4, 2, n === 1 ? C.inkSoft : C.pink);
    if (!n) {
      R(x + 2, y + 25, 8, 1, C.inkSoft); R(x + 22, y + 25, 8, 1, C.inkSoft);
      R(x + 3, y + 28, 7, 1, C.inkSoft); R(x + 22, y + 28, 7, 1, C.inkSoft);
    } else if (n === 2) R(x + 15, y + 29, 3, 2, C.white);
    R(x + 11, y + 35, 5, 2, tint(col, 0.4)); R(x + 21, y + 35, 5, 2, tint(col, 0.4));
    if (p) { P(x + 1, y + 13, C.pink); P(x + 31, y + 12, C.pink); }
  }
  for (let n = 0; n < animals.length; n++) {
    station('tierheim', animals[n], 35 + n * 68, 58, 61, (x, y, w, h, s, S) => {
      B(x, y + 4, w, h - 4, tint(fur[n], 0.55));
      R(x + 3, y + 7, w - 6, 2, C.white);
      B(x + 5, y + h - 13, w - 10, 10, palette[n]);
      if (!datum(S).adoptiert.includes(n)) animal(x + 13, y + 18, n, phase(s, 3));
      else { B(x + 16, y + 17, 26, 21, C.white); A.icon('heart', x + 24, y + 22, 2); }
      const active = datum(S).tier === n;
      if (active) {
        R(x + 2, y + 5, w - 4, 2, C.yellow); R(x + 2, y + 8, 2, h - 10, C.yellow);
        R(x + w - 4, y + 8, 2, h - 10, C.yellow); R(x + 2, y + h - 3, w - 4, 2, C.yellow);
      }
      B(x + w - 16, y + h - 9, 13, 6, C.blue);
      if (phase(s, 3)) R(x + w - 14, y + h - 8, 9, 2, C.woodLight);
    }, { sound: n === 0 ? 'meow' : 'happy', tap(S, o) {
      datum(S).tier = n; return choose(S, o, 3, n === 0 ? 'meow' : 'happy', 'heart', C.pink);
    }, end(S, c, o) { datum(S).tier = n; choose(S, o, 3, n === 0 ? 'meow' : 'happy', 'heart', C.pink); }, pose: 'wash' });
  }
  station('tierheim', 'adoption', 254, 67, 45, (x, y, w, h, s, S) => {
    B(x, y + 4, w, h - 4, C.woodLight); B(x + 4, y + 7, w - 8, h - 11, C.white);
    animal(x + 5, y + 6, datum(S).tier, 0);
    // Tier -> Zuhause: deutlich grösser als ein einzelnes Menüsymbol.
    R(x + 35, y + 21, 7, 3, C.teal); R(x + 39, y + 18, 3, 9, C.teal); R(x + 42, y + 20, 2, 5, C.teal);
    for (let i = 0; i < 4; i++) R(x + 52 - i * 2, y + 10 + i * 2, 4 + i * 4, 2, C.roofDark);
    B(x + 47, y + 18, 14, 15, C.woodLight); B(x + 52, y + 25, 5, 8, C.wood);
    A.icon('heart', x + 51, y + 34);
  }, { manual: true, pose: 'sit', tap(S, o) {
    datum(S).tier = (datum(S).tier + 1) % animals.length; effect(S, o, 'tap'); return true;
  }, end(S, c, o) { adopt(S, o); } });
  function adopt(S, o) {
    const d = datum(S), n = d.tier;
    if (d.adoptiert.indexOf(n) >= 0) { effect(S, o, 'tap', 'heart', C.pink); return false; }
    let pet = null;
    if (!n) pet = PS.Pets.spawn(S, 'katze', { loc: PS.Loc.home, look: { color: fur[n] } });
    else {
      const haustiere = PS.Packs.api('haustiere');
      if (haustiere && haustiere.einziehen) pet = haustiere.einziehen(S, animals[n], { color: fur[n] });
    }
    if (!pet) { effect(S, o, 'tap'); return false; }
    d.adoptiert.push(n);
    effect(S, o, 'happy', 'heart', C.pink);
    PS.emit(N('adoptiert'), { S, pet });
    return true;
  }

  // 3. Ferienhotel: Koffer, Rezeption, wechselnde Zimmerfarbe und ein kuscheliges Bett.
  field('hotel', false, '#f3e5f6', C.purple);
  station('hotel', 'koffer', 37, 32, 33, suitcase, { sound: 'tap' });
  station('hotel', 'rezeption', 86, 65, 36, (x, y, w, h, s) => {
    workbench(x, y, w, h, s, C.purple); B(x + 9, y + 2, 29, 22, C.inkSoft);
    R(x + 12, y + 5, 23, 16, C.glass);
    for (let i = 0; i < 3; i++) {
      B(x + 14 + i * 7, y + 8, 5, 9, palette[i]);
      if (i === phase(s, 3)) R(x + 14 + i * 7, y + 18, 5, 2, C.yellow);
    }
    B(x + 45, y + 13, 11, 8, C.yellow); P(x + 50, y + 12, C.ink);
  }, { manual: true, sound: 'ding' });
  station('hotel', 'zimmer', 169, 60, 53, (x, y, w, h, s) => {
    const col = palette[phase(s, 5)];
    B(x, y, w, h, tint(col, 0.65)); B(x + 18, y + 8, 27, h - 8, col);
    B(x + 24, y + 14, 15, 12, C.glass); P(x + 38, y + 35, C.yellow);
    for (let i = 0; i < 3; i++) P(x + 5, y + 9 + i * 10, C.white);
  }, { count: 5, sound: 'door', manual: true });
  station('hotel', 'bett', 248, 72, 30, (x, y, w, h, s, S) => {
    const z = PS.Sim.findObj(S, N('hotel-zimmer')), col = palette[z ? phase(z.state, 5) : 0];
    B(x, y, 14, h, C.wood); B(x + 11, y + 12, w - 13, h - 16, col);
    B(x + 12, y + 7, 16, 12, C.white); R(x + 31, y + 14, w - 35, 2, tint(col, 0.4));
    R(x + 10, y + h - 4, w - 10, 4, C.woodDark);
  }, { pose: 'lie', tags: ['bett', 'freizeit'], ads: { energy: 12 }, slots: [22, 50], dur: 8, sitY: 7, sound: 'yawn' });

  // 4. Atelier: echte Maloberfläche (Basteln-Pack), freie Farbgestaltung und kleine Ausstellung.
  field('atelier', false, '#fff0d9', C.orange);
  station('atelier', 'staffelei', 39, 62, 56, (x, y, w, h, s) => {
    const p = phase(s, 5), col = palette[p];
    R(x + 12, y + 8, 4, h - 8, C.woodDark); R(x + w - 15, y + 8, 4, h - 8, C.woodDark);
    B(x + 4, y + 1, w - 8, h - 18, C.white);
    R(x + 8, y + 22, w - 16, 9, C.grassLight); R(x + 29, y + 7, 9, 9, C.yellow);
    B(x + 15, y + 13, 12, 15, col); R(x + 17, y + 19, 8, 2, tint(col, 0.4));
    R(x, y + h - 15, w, 4, C.wood);
  }, { manual: true, count: 5, skill: 'malen',
    tap(S, o) { const basteln = PS.Packs.api('basteln'); if (basteln && basteln.oeffnen(S)) return true;
      return choose(S, o, 5, 'paint'); },
    end(S, c, o) { choose(S, o, 5, 'paint'); },
  });
  station('atelier', 'malkasten', 102, 17, 16, (x, y, w, h) => {
    B(x, y, w, h, C.wood);
    B(x + 2, y + 2, w - 4, h - 4, C.white);
    for (let i = 0; i < 6; i++) R(x + 3 + i % 3 * 4, y + 3 + Math.floor(i / 3) * 5, 3, 4, palette[i % palette.length]);
  }, { noUse: true, tap(S, o) {
    const basteln = PS.Packs.api('basteln');
    if (basteln && basteln.oeffnen(S)) return true;
    return choose(S, o, 3, 'paint');
  } });
  station('atelier', 'toepfern', 120, 60, 40, (x, y, w, h, s) => {
    const p = phase(s, 3), col = palette[p + 1]; workbench(x, y, w, h, s);
    B(x + 14, y + 23, 32, 7, C.greyDark);
    B(x + 17, y + 8, 26, 16, p ? col : C.brown);
    R(x + 22, y + 6, 16, 6, dark(p ? col : C.brown, 0.18));
    if (p === 2) R(x + 19, y + 15, 22, 3, C.white);
  }, { sound: 'paint', skill: 'malen', pose: 'cook' });
  station('atelier', 'ausstellung', 200, 116, 68, (x, y, w, h, s, S) => {
    const p = phase(s, 5);
    const basteln = PS.Packs.api('basteln');
    const bilder = basteln && basteln.bilder ? basteln.bilder(S).filter((b) => typeof b.px === 'string') : [];
    B(x, y, w, h, tint(C.woodLight, 0.65));
    for (let i = 0; i < 3; i++) {
      const lx = x + 6 + i * 36;
      B(lx, y + 8, 31, 28, C.wood); B(lx + 3, y + 11, 25, 22, C.white);
      if (bilder.length && basteln.zellen && basteln.FARBEN) {
        const cells = basteln.zellen(bilder[(p * 3 + i) % bilder.length], new Uint8Array(32 * 24));
        // 6×4 Miniatur: jedes Feld übernimmt eine tatsächlich gemalte Farbe des Originals.
        for (let by = 0; by < 4; by++) for (let bx = 0; bx < 6; bx++) {
          let farbe = 0;
          for (let yy = by * 6; yy < by * 6 + 6 && !farbe; yy++)
            for (let xx = Math.floor(bx * 32 / 6); xx < Math.floor((bx + 1) * 32 / 6); xx++)
              if (cells[yy * 32 + xx]) { farbe = cells[yy * 32 + xx]; break; }
          R(lx + 3 + bx * 4, y + 12 + by * 5, 4, 5, basteln.FARBEN[farbe] || C.white);
        }
      } else {
        R(lx + 5, y + 24, 21, 7, C.grassLight);
        B(lx + 12, y + 14, 11, 13, palette[(p + i) % palette.length]);
        P(lx + 6, y + 14, C.yellow);
      }
    }
    R(x + 3, y + 43, w - 6, 2, C.woodDark);
    drawIcon(HEART, x + 14, y + 49, 2); drawIcon(STAR, x + 51, y + 49, 2); drawIcon(HEART, x + 88, y + 49, 2);
  }, { count: 5, sound: 'happy', particle: 'heart', pose: 'sit', slots: [25, 90], manual: true });

  // 5. Wochenmarkt: Frisches Gemüse holen oder einen mitgebrachten Gegenstand freiwillig verkaufen.
  field('markt', true, null, C.red);
  function stall(x, y, w, h, s, cols) {
    const p = phase(s, 3);
    R(x + 4, y + 3, 3, h - 3, C.woodDark); R(x + w - 7, y + 3, 3, h - 3, C.woodDark);
    B(x, y, w, 13, cols[0]);
    for (let i = 0; i < 5; i++) R(x + 2 + i * Math.floor((w - 4) / 5), y + 2, 4, 10, C.white);
    B(x + 2, y + h - 19, w - 4, 15, C.woodLight);
    for (let i = 0; i < 4; i++) snack(x + 7 + i * 11, y + h - 25, cols[(i + p) % cols.length]);
    R(x + 6, y + h - 3, 4, 3, C.woodDark); R(x + w - 10, y + h - 3, 4, 3, C.woodDark);
  }
  station('markt', 'obst', 35, 67, 46, (x, y, w, h, s) => stall(x, y, w, h, s, [C.red, C.yellow, C.green]),
    { pose: 'eat', ads: { hunger: 8 }, sound: 'eat' });
  station('markt', 'blumen', 119, 65, 46, (x, y, w, h, s) => {
    stall(x, y, w, h, s, [C.pink, C.yellow, C.purple]);
    for (let i = 0; i < 3; i++) {
      const xx = x + 14 + i * 17;
      R(xx, y + 16, 1, 14, C.grassDark);
      B(xx - 4, y + 11, 9, 7, palette[(phase(s, 3) + i) % palette.length]);
      P(xx, y + 14, C.yellow);
    }
  }, { sound: 'happy' });
  station('markt', 'verkaufsstand', 203, 111, 48, (x, y, w, h, s) => {
    stall(x, y, w, h, s, [C.teal, C.yellow, C.pink]);
    B(x + w - 31, y + 14, 20, 20, C.greyDark);
    R(x + w - 28, y + 17, 14, 6, C.glass);
    for (let i = 0; i < 4; i++) P(x + w - 27 + i * 3, y + 26, C.white);
    A.icon('coin', x + 63, y + 8, 2);
  }, { manual: true, pose: 'sit', end(S, c, o) {
    // Verkauft nur ein tatsächlich mitgebrachtes, vom Spiel als verkäuflich bezeichnetes Ding.
    const it = PS.Sim.itemDef(c.item);
    if (it && it.wert > 0) { const sold = PS.Sim.take(S, c); if (sold) {
      PS.Wallet.earn(S, it.wert, { why: N('markt') }); effect(S, o, 'ding', 'star');
      PS.emit(N('verkauft'), { S, c, item: sold.id }); return;
    } }
    choose(S, o, 3, 'tap');
  } });

  // 6. Werkstatt: Fahrrad reparieren, Spielzeug zusammenbauen und das Auto abwechselnd waschen.
  field('werkstatt', false, '#e6e9f4', C.blue);
  station('werkstatt', 'fahrrad', 35, 83, 47, (x, y, w, h, s) => {
    const p = phase(s, 3);
    workbench(x, y, w, h, s, C.grey);
    B(x + 12, y + 14, 18, 18, C.inkSoft); B(x + 16, y + 18, 10, 10, C.glass);
    if (p) { B(x + 51, y + 14, 18, 18, C.inkSoft); B(x + 55, y + 18, 10, 10, C.glass); }
    else B(x + 61, y + 2, 17, 17, C.greyDark);
    const col = p === 2 ? C.teal : C.red;
    R(x + 21, y + 22, 35, 4, col); R(x + 32, y + 11, 17, 4, col); R(x + 41, y + 14, 5, 12, col);
    R(x + 21, y + 11, 4, 12, col); R(x + 53, y + 5, 4, 17, C.greyDark);
    B(x + 48, y + 3, 16, 4, C.greyDark); B(x + 17, y + 8, 13, 4, C.inkSoft);
  }, { sound: 'tap', pose: 'cook', skill: 'lernen' });
  station('werkstatt', 'spielzeug', 136, 68, 44, (x, y, w, h, s) => {
    const p = phase(s, 3); workbench(x, y, w, h, s);
    B(x + 8, y + 19, 43, 13, C.woodLight); B(x + 10, y + 20, 12, 9, C.blue);
    B(x + 24, y + 20, 12, 9, C.yellow);
    if (p) B(x + 39, y + 20, 12, 9, C.red);
    else B(x + 49, y + 8, 12, 9, C.red);
    if (p === 2) { R(x + 13, y + 29, 7, 5, C.inkSoft); R(x + 43, y + 29, 7, 5, C.inkSoft); }
  }, { sound: 'tap', skill: 'basteln', pose: 'cook' });
  station('werkstatt', 'waschanlage', 224, 99, 61, (x, y, w, h, s, S) => {
    const p = phase(s, 3); B(x, y, w, h, tint(C.blue, 0.4));
    R(x + 7, y + 7, w - 14, h - 7, '#cbe5ee');
    B(x + 12, y + 35, w - 24, 18, C.red);
    B(x + 29, y + 24, w - 55, 17, C.red); R(x + 32, y + 27, w - 61, 8, C.glass);
    B(x + 21, y + 49, 11, 10, C.inkSoft); B(x + w - 32, y + 49, 11, 10, C.inkSoft);
    if (!p) { R(x + 15, y + 39, 12, 4, C.brown); R(x + 53, y + 43, 13, 4, C.brown); }
    if (p === 1) for (let i = 0; i < 12; i++) {
      const yy = y + 15 + Math.floor((S.time * 12 + i * 5) % 34);
      B(x + 10 + i * 6, yy, 5, 5, C.white);
    }
    if (p === 2) { P(x + 15, y + 32, C.white); P(x + w - 14, y + 30, C.yellow); }
  }, { sound: 'wash', pose: 'wash', ads: { fun: 6, hygiene: 3 } });

  // 7. Kino: Film aus drei Bildern auswählen, auf Sitzplätzen zuschauen und Popcorn holen.
  field('kino', false, '#e8dcf0', C.red);
  station('kino', 'leinwand', 37, 115, 77, (x, y, w, h, s, S) => {
    const p = phase(s, 3);
    B(x, y, w, h - 5, C.inkSoft); R(x + 4, y + 4, w - 8, h - 13, p === 1 ? '#253768' : C.glass);
    const dx = Math.floor((S.time * 5) % 15);
    if (!p) {
      R(x + 4, y + 46, w - 8, 14, C.grassLight);
      R(x + 24 + dx, y + 25, 25, 25, C.pink); R(x + 28 + dx, y + 27, 17, 14, C.white);
      P(x + 37 + dx, y + 32, C.ink); P(x + 43 + dx, y + 32, C.ink);
    } else if (p === 1) {
      for (let i = 0; i < 14; i++) P(x + 8 + i * 7, y + 10 + (i * 13) % 41, C.yellow);
      B(x + 25 + dx, y + 22, 18, 28, C.white); B(x + 30 + dx, y + 28, 8, 8, C.blue);
      R(x + 28 + dx, y + 50, 13, 7, C.orange);
    } else {
      R(x + 4, y + 27, w - 8, h - 36, '#65b9dc');
      for (let i = 0; i < 3; i++) {
        B(x + 16 + i * 30 + dx / 3, y + 30 + i * 6, 14, 10, palette[i]);
        P(x + 26 + i * 30 + dx / 3, y + 33 + i * 6, C.ink);
      }
    }
    R(x + 4, y + 4, w - 8, 1, C.white); R(x + 14, y + h - 5, w - 28, 5, C.inkSoft);
  }, { manual: true, sound: 'tv_on' });
  station('kino', 'sessel', 174, 76, 27, (x, y, w, h, s) => {
    for (let i = 0; i < 3; i++) {
      const a = x + i * 25;
      B(a, y, 24, 21, C.red); R(a + 3, y + 2, 18, 3, C.roofLight);
      B(a + 2, y + 16, 20, 8, C.red); R(a + 4, y + 24, 3, 3, C.woodDark);
    }
  }, { pose: 'sit', slots: [11, 36, 61], sitY: 8, ads: { fun: 12, energy: 4 }, dur: 9, sound: 'happy' });
  station('kino', 'popcorn', 268, 56, 49, (x, y, w, h, s) => {
    B(x, y, w, h, C.red); B(x + 5, y + 6, w - 10, 28, C.glass);
    for (let i = 0; i < 15; i++) {
      const yy = y + 18 + (i * 5) % 12;
      B(x + 7 + (i * 9) % (w - 17), yy, 6, 6, C.lightWarm);
    }
    R(x + 4, y + 35, w - 8, 2, C.white); B(x + 20, y + 38, 17, 11, C.white);
    R(x + 24, y + 39, 3, 9, C.red); R(x + 31, y + 39, 3, 9, C.red);
  }, { pose: 'eat', ads: { hunger: 8 }, sound: 'eat' });

  // 8. Flughafen: Gepäck aufgeben, Maschinen beobachten, Ziel auf der Bildtafel wählen und losfliegen.
  const DEST = ['camping', 'hotel', 'markt', 'atelier'];
  field('flughafen', false, '#e2f0f9', C.blue);
  station('flughafen', 'gepaeck', 36, 64, 34, (x, y, w, h, s) => {
    B(x, y + 12, w, 22, C.greyDark); R(x + 2, y + 14, w - 4, 9, C.greyLight);
    for (let i = 0; i < 8; i++) R(x + 3 + i * 7, y + 15, 1, 7, C.inkSoft);
    suitcase(x + 3 + phase(s, 3) * 17, y + 1, 23, 20, s);
  }, { sound: 'tap' });
  station('flughafen', 'flugtafel', 116, 61, 54, (x, y, w, h, s, S) => {
    B(x, y, w, h - 5, C.blue); R(x + 3, y + 4, w - 6, h - 13, '#dceffc');
    const d = datum(S).reiseziel;
    for (let i = 0; i < DEST.length; i++) {
      const xx = x + 6 + i % 2 * 26, yy = y + 8 + Math.floor(i / 2) * 20;
      if (d === i) R(xx - 2, yy - 2, 23, 19, C.yellow);
      drawIcon(ICONS[DEST[i]], xx, yy, 2);
    }
  }, { noUse: true, tap(S, o) {
    datum(S).reiseziel = (datum(S).reiseziel + 1) % DEST.length; effect(S, o, 'tap'); return true;
  } });
  station('flughafen', 'flugzeug', 195, 129, 59, (x, y, w, h, s, S) => {
    const p = phase(s, 3), d = datum(S).reiseziel;
    B(x, y, w, 49, '#c9e6f4');
    R(x + 2, y + 36, w - 4, 11, C.greyLight);
    R(x + 7, y + 41, w - 14, 1, C.white);
    const ax = x + 10 + (p === 2 ? Math.floor((S.time * 4) % 15) : 0), ay = y + 8;
    R(ax + 6, ay + 8, 81, 17, C.white); R(ax, ay + 12, 87, 11, C.white);
    R(ax + 77, ay + 7, 15, 11, C.white); R(ax + 50, ay + 2, 18, 24, C.blue);
    R(ax + 7, ay + 8, 7, 18, C.blue);
    for (let i = 0; i < 6; i++) B(ax + 17 + i * 9, ay + 11, 5, 5, C.glassNight);
    R(ax + 2, ay + 22, 85, 2, C.blue); B(ax + 22, ay + 26, 10, 8, C.inkSoft); B(ax + 65, ay + 26, 10, 8, C.inkSoft);
    B(x + 98, y + 5, 26, 24, C.white); drawIcon(ICONS[DEST[d]], x + 103, y + 9, 2);
  }, { manual: true, pose: 'sit', dur: 4, sound: 'door', end(S, c, o) {
    choose(S, o, 3, 'door');
    const to = N(DEST[datum(S).reiseziel]);
    if (PS.Loc.travel(S, c, to, { fromUser: true, dur: 6 })) PS.emit(N('flug'), { S, c, to });
  } });
  function drawIcon(ic, x, y, k) {
    for (let yy = 0; yy < ic.rows.length; yy++) {
      const row = ic.rows[yy];
      for (let xx = 0; xx < row.length;) {
        const col = ic.pal[row[xx]];
        let end = xx + 1;
        while (end < row.length && ic.pal[row[end]] === col) end++;
        if (col) R(x + xx * k, y + yy * k, (end - xx) * k, k, col);
        xx = end;
      }
    }
  }

  PS.Packs.register({
    id: 'freizeitorte', version: 1, coreApi: 2, title: 'Freizeit-Orte', canDisable: true,
    requires: ['grundhaus'], optional: ['haustiere', 'basteln', 'garten', 'gefuehle', 'geld'],
    types, placements, locations, items,
    save: { sanitize },
    api: { adopt, datum, destinations: DEST.slice() },
  });
})(globalThis.PS = globalThis.PS || {});
