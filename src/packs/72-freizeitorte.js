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
  const types = {}, placements = [], locations = [], items = {}, poses = {};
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
        // Dauer 0 aktiviert den Schlafrhythmus des Kerns bis zum Morgengrauen.
        dur: opts.dur == null ? 4 : opts.dur, ads: opts.manual ? {} : (opts.ads || { fun: 7 }), sitY: opts.sitY || 0,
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

  // Ein Mitbringsel kann überreicht, zu Hause abgestellt und wieder aufgehoben werden.
  const VASE = N('vase'), BLUMEN = N('strauss'), ZUG = N('holzzug');
  for (const id of [VASE, BLUMEN, ZUG]) {
    const w = 12, h = 12;
    types[id] = {
      w, h, place: 'beides', movable: true, layer: PS.LAYER.FURN, tags: ['ding'], item: id,
      persist: ['itemData'],
      sprite: o => id === VASE && o.state.itemData && o.state.itemData.voll ? VASE + '.voll' : id,
      draw(x, y) { B(x + 2, y + 5, 8, 7, id === ZUG ? C.red : C.teal); R(x + 4, y + 2, 4, 4, C.pink); },
      tap(S, o) { effect(S, o, 'happy', 'heart'); },
    };
    items[id] = {
      objType: id, wert: id === BLUMEN ? 1 : 2, stages: STUFEN,
      sprite: c => 'item.' + id + (id === VASE && c.itemData && c.itemData.voll ? '.voll' : ''),
      draw(x, y) { types[id].draw(x - 6, y - 10); },
      use: { ads: { fun: 4 }, dur: 2, pose: 'sit', consume: false },
    };
  }
  types[VASE].receive = (S, o, c) => {
    if ((o.state.itemData && o.state.itemData.voll) || c.item !== BLUMEN) return false;
    PS.Sim.take(S, c);
    o.state.itemData = { voll: true };
    effect(S, o, 'sparkle', 'heart');
    return true;
  };
  types[VASE].tap = (S, o) => {
    const c = PS.Sim.findChar(S, S.selectedId);
    if (c && PS.Sim.locOf(c) === PS.Sim.locOf(o) && c.level === o.level && c.mode === 'idle' &&
        Math.abs(c.x - o.x - 6) < 24 && types[VASE].receive(S, o, c)) return;
    effect(S, o, 'happy', 'heart');
  };
  // Ein Tipp auf den freien Boden direkt neben der Figur stellt ihr Mitbringsel zu Hause ab.
  function abstellen(e) {
    if (e.handled || e.loc !== PS.Loc.home) return;
    const c = PS.Sim.findChar(e.S, e.S.selectedId);
    if (!c || PS.Sim.locOf(c) !== e.loc || c.mode !== 'idle' || ![VASE, BLUMEN, ZUG].includes(c.item) ||
        Math.abs(c.x - e.x) > 24 || Math.abs(c.y - e.y) > 10 || PS.Loc.hotspotAt(e.loc, e.x, e.y)) return;
    const dir = c.dir;
    c.dir = e.x < c.x ? -1 : 1;
    if (PS.Sim.putDown(e.S, c)) e.handled = true;
    else c.dir = dir;
  }
  function mitnehmen(S, c, id) {
    if (!c.item && PS.Sim.give(S, c, id)) {
      PS.Sim.say(c, 'excited', 2);
      PS.Feelings.cause(S, c, 'stolz', { staerke: 1, quelle: ID });
    }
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
  }, { pose: N('schlafsack'), ads: { energy: 7 }, slots: [13, 32, 51, 70], dur: 0, sitY: 1, initial: 1,
    start(S, c, o) { if (!o.state.phase) o.state.phase = 1; },
    end(S, c, o) { o.state.phase = 2; effect(S, o, 'yawn', 'star'); },
  });
  // Vier kurze Schlafsäcke nebeneinander, damit niemand auf der Decke des Nachbarn liegt.
  poses[N('schlafsack')] = {
    sleep: true, face: () => 'sleep',
    box: c => ({ x0: c.x - 8, x1: c.x + 8, y0: c.y - 23, y1: c.y }),
    draw(S, c, F) {
      const x = F.x - 8, y = F.y - 23, farbe = palette[(c.use && c.use.slot) || 0] || C.teal;
      B(x, y, 16, 23, dark(farbe, 0.26));
      R(x + 1, y + 1, 14, 11, C.lightWarm);
      A.drawHead(c, F.x - Math.floor(F.hw / 2), y + 11 - F.hh, F.hw, F.hh, F.face, F.look);
      R(x + 1, y + 11, 14, 10, farbe);
      R(x + 1, y + 11, 14, 2, tint(farbe, 0.55));
      R(x + 12, y + 13, 1, 8, dark(farbe, 0.27));
      R(x + 11, y + 13, 2, 2, C.white);
      R(x + 3, y + 16, 7, 1, tint(farbe, 0.25));
    },
    fx: { every: 2, run(S, c) { PS.Sim.puff(S, c.loc, 'zzz', c.x + 5, c.y - 24, 1, { vy: -9, life: 1.8 }); } },
  };
  function decken(S, o) {
    choose(S, o, 3, 'tap');
    for (const id of ['camping-picknick', 'camping-picknick-hinten']) {
      const decke = PS.Sim.findObj(S, N(id));
      if (!decke || !o.state.phase) continue;
      decke.state.phase = 1;
      effect(S, decke, 'happy', 'star');
    }
    return true;
  }
  station('camping', 'picknickkorb', 137, 33, 25, basket, {
    pose: 'eat', ads: { hunger: 8 }, tap: decken, end(S, c, o) { decken(S, o); },
  });
  station('camping', 'picknick', 184, 70, 18, (x, y, w, h, s) => {
    B(x, y + 3, w, h - 3, C.pink);
    for (let i = 0; i < 8; i++) R(x + 2 + i * 8, y + 4, 3, h - 5, C.white);
    if (phase(s, 3)) {
      B(x + 22, y, 12, 9, C.white); snack(x + 24, y + 2, C.yellow);
      B(x + 41, y + 1, 12, 9, C.white); snack(x + 43, y + 2, C.red);
    }
  }, { pose: 'sit_eat', slots: [8, 26, 44, 62], sitY: 2, ads: { hunger: 6, fun: 5 }, sound: 'eat',
    start(S, c, o) { o.state.phase = 1; },
    end(S, c, o) { if (!PS.Sim.occupied(o)) o.state.phase = 0; effect(S, o, 'eat', 'heart'); },
  });
  station('camping', 'lagerfeuer', 255, 19, 21, (x, y, w, h, s) => {
    B(x + 1, y + 16, 17, 5, C.wood); if (s.phase) R(x + 6, y + 7, 7, 10, C.orange);
  }, { count: 2, sound: 'pop', pose: 'sit', sitY: 1, slots: [-3, 21], manual: true,
    start(S, c, o) { o.state.phase = 1; c.dir = c.x < o.x ? 1 : -1; },
    end(S, c, o) { effect(S, o, 'happy', 'note'); },
  });
  types[N('camping-lagerfeuer')].sprite = (o, S) => N('feuer.') + (o.state.phase ? 1 + (Math.floor(S.time * 4) % 3) : 0);
  types[N('camping-lagerfeuer')].glow = (x, y, w, h, s) => {
    if (s.phase) A.spr(N('feuer.schein'), x + 9, y + h);
  };
  station('camping', 'sterne', 275, 51, 42, (x, y, w, h, s) => {
    const p = phase(s, 3);
    R(x + 23, y + 13, 4, 29, C.woodDark);
    R(x + 10, y + 36, 31, 4, C.woodDark);
    B(x + 4, y + 8 - p * 3, 37, 13, C.blue);
    R(x + 5, y + 10 - p * 3, 34, 2, C.glass);
    B(x + 38, y + 8 - p * 3, 7, 13, C.inkSoft);
    P(x + 47, y + 4, C.yellow);
    if (p) { P(x + 44, y + 1, C.yellow); P(x + 49, y + 10, C.white); }
  }, { manual: true, sound: 'sparkle', particle: 'star', skill: 'lernen', slots: [5, 44],
    tap: sternbild, start(S, c, o) { sternbild(S, o); }, end(S, c, o) { effect(S, o, 'sparkle', 'star'); },
  });
  function sternbild(S, o) {
    o.state._himmel = S.time + 8;
    return choose(S, o, 3, 'sparkle', 'star');
  }
  // HD (plan/04, hd-8): Bilder aus art/ort-camping.* (Generator art-src/ort-camping.mjs). Kulisse und Dinge liegen auf
  // der Ortsseite und laden erst mit dem Ort; bis dahin und als Rückfall zeichnen die Funktionen oben. Bodenschatten im
  // Rasen folgen der Jahreszeit (spriteTheme). Nachts leuchtet der Eingang des gemütlichen Zelts (glowSprite).
  {
    const B = 'ort.freizeitorte:camping', L = locations.find((l) => l.id === N('camping'));
    const bild = (key, namen) => Object.assign(types[N('camping-' + key)], {
      sprite: (o) => B + '.' + namen[phase(o.state, namen.length)], spriteTheme: true,
    });
    L.backdropSprite = B;
    L.backdropDyn = (A2, S) => {          // Glitzern auf dem See (nur mit HD-Kulisse; dort ist er zwischen den Tannen frei)
      const rohr = PS.Sim.findObj(S, N('camping-sterne'));
      if (rohr && rohr.state._himmel > S.time && PS.Sprites && PS.Sprites.drawable(N('sterne.0'))) {
        A2.spr(N('sterne.') + phase(rohr.state, 3), 257, 117);
      }
      if (!PS.Sprites || !PS.Sprites.drawable(B)) return;
      for (let i = 0; i < 3; i++) {
        const t = (S.time * 0.3 + i * 0.37) % 1, w = 5 * Math.sin(t * Math.PI);
        if (w > 0.5) A2.R2([84, 172, 268][i] + t * 8 - w / 2, 141 + (i % 2) * 3, w, 0.5, C.white);
      }
    };
    types[N('camping-eingang')].sprite = B + '.eingang';
    bild('zelt', ['zelt.flach', 'zelt.auf', 'zelt.warm']).glowSprite = (o) => (phase(o.state, 3) === 2 ? B + '.zelt.schein' : '');
    bild('picknickkorb', ['korb.zu', 'korb.offen', 'korb.voll']);
    bild('picknick', ['decke.leer', 'decke.gedeckt', 'decke.gedeckt']);
    bild('sterne', ['fernrohr.tief', 'fernrohr.mitte', 'fernrohr.hoch']);
  }

  // 2. Tierheim: das konkret ausgewählte Tier füttern/bürsten, danach auf Wunsch einziehen lassen.
  field('tierheim', false, '#e8f4e3', C.green);
  const animals = ['katze', 'hund', 'hase'];
  // Das Tier behält seinen Napf als Pflegeplatz. Sein Laufweg und seine Trefferfläche
  // gehören zur selben Box, ohne die Plätze für Haustiere der Familie zu verbrauchen.
  const auslauf = new WeakMap();
  function tierSchritt(S, o, n, dt) {
    if (!PS.Sim.isVisible(S, o.loc)) return;
    let p = auslauf.get(o);
    if (!p) {
      p = { x: o.x + 29, y: FLOOR - 7, dir: 1, ruf: 0, schritt: 0, gruppe: animals.map(t => PS.Sim.findObj(S, N('tierheim-' + t))) };
      auslauf.set(o, p);
    }
    if (S.ext[ID] && S.ext[ID].adoptiert.includes(n)) { p.weg = true; return; }
    const besetzt = o.occ && o.occ[0], nacht = PS.Sim.daylight(S.clock) < 0.5;
    p.ruf = Math.max(0, p.ruf - dt);
    // Abwechselnd auf den Teppich, zur Familie und für ein Nickerchen zurück.
    const t = (S.time + n * 4) % 18;
    let x = o.x + 29, y = FLOOR - 7;
    if (besetzt) {
      x = o.x + 23;
      y = FLOOR + 2;
    } else if (p.ruf || (!nacht && t < 15)) {
      y = FLOOR + 8 + n * 3;
      x = U.clamp(x + 43 * Math.sin(S.time * 0.6 + n * 0.55), 45, 230);
      if (p.ruf || (t >= 11 && S.time % 12 < 4)) {
        let nah = Infinity;
        for (const c of S.chars) {
          if (c.loc !== o.loc || c.mode === 'travel' || c.mode === 'held') continue;
          const d = Math.abs(c.x - p.x);
          if (d >= nah) continue;
          nah = d;
          x = U.clamp(c.x + (c.x < 140 ? 1 : -1) * (21 + (p.ruf ? 0 : n * 31)), 45, 230);
        }
      }
    }
    const dx = x - p.x, dy = y - p.y, dist = Math.hypot(dx, dy);
    const weg = Math.min(dist, dt * (besetzt ? 84 : p.ruf ? 48 : 22 + n * 3));
    if (weg > 0) {
      p.x += dx * weg / dist; p.y += dy * weg / dist;
      if (Math.abs(dx) > 1) p.dir = Math.sign(dx);
    }
    p.schritt = weg > 0 ? Math.abs(Math.sin(S.time * (n === 2 ? 7 : 10))) * (n === 2 ? 5 : 2) : 0;
  }
  function tierTreffer(o, x, y, r) {
    const p = auslauf.get(o);
    if (p && y > FLOOR - 50) {
      // Vor den Boxen und den übrigen Tieren gewinnt stets das vorderste sichtbare Tier.
      for (let i = p.gruppe.length - 1; i >= 0; i--) {
        const q = auslauf.get(p.gruppe[i]);
        if (q && !q.weg && Math.abs(q.x - x) <= 16 && y > q.y - 36 - q.schritt && y <= q.y + 3) return p === q;
      }
    }
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }
  function auslaufBild(A, S, view) {
    if (view.loc !== N('tierheim')) return;
    const d = S.ext[ID];
    for (let n = 0; n < animals.length; n++) {
      const tier = animals[n], o = PS.Sim.findObj(S, N('tierheim-' + tier)), p = auslauf.get(o);
      if (!p || p.weg || (d && d.adoptiert.includes(n))) continue;
      const x = Math.round(p.x), y = Math.round(p.y);
      const aktiv = o.occ && o.occ[0], wach = aktiv || p.ruf || p.schritt || !view.night;
      const art = !wach ? 'schlaf' : aktiv || p.ruf || o.state.phase ? 'froh' : 'wach';
      const boden = y - Math.round(p.schritt || (aktiv ? Math.abs(Math.sin(S.time * 5)) * 2 : 0));
      R(x - 9, y - 1, 18, 2, '#c39780');
      if (p.schritt) R(x - 6 + (Math.sin(S.time * 10) > 0 ? 8 : 0), y - 3, 5, 3, fur[n]);
      const bild = 'ort.' + N('tierheim.') + tier + '.' + art;
      if (PS.Sprites && PS.Sprites.drawable(bild)) A.spr(bild, x - 16, boden, p.dir < 0);
      else animal(x - 16, boden - 38, n, o.state.phase);
      if (p.ruf || aktiv) A.icon('heart', x - 4, boden - 41);
    }
  }
  // Das Ziel gehört zur laufenden Übergabe. Beim nächsten Start wird es neu vorgemerkt.
  const vermittlung = new WeakMap(), einzug = new WeakMap();
  // Das Bild an der Tafel bleibt auf dem beim Losschicken gezeigten Tier, auch wenn
  // eine zweite Figur währenddessen an einen anderen Napf geht.
  function tierWaehlen(S, n) {
    const tafel = PS.Sim.findObj(S, N('tierheim-adoption'));
    const person = tafel && tafel.occ && tafel.occ[0] && PS.Sim.findChar(S, tafel.occ[0]);
    const weg = person && (person.goal || person.dropUse);
    if (!weg || weg.objId !== tafel.id) datum(S).tier = n;
  }
  const urlaubsPosen = {
    [N('tierpflege')]: {
      sitting: true, face: 'happy',
      arms(t) { return [0, Math.sin(t * 5) > 0 ? 1 : 3]; },
      overlay(S, c, f) {
        const x = f.x + 7, y = f.bodyTop - 1 + Math.round(2 * Math.sin(f.t * 5));
        R(x - 2, y + 1, 4, 2, C.woodDark); B(x + 1, y - 1, 5, 5, C.pink);
        R(x + 5, y, 2, 1, C.woodLight); R(x + 5, y + 2, 2, 1, C.woodLight);
      },
      fx: { every: 1.5, run(S, c) {
        PS.Sim.puff(S, c.loc, 'heart', c.x + 11, c.y - 20, 1, { vy: -11, life: 0.9 });
      } },
    },
    [N('abholen')]: { face: 'happy', arms() { return [3, 3]; }, bob(t) { return Math.round(Math.sin(t * 4)); } },
  };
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
      if (datum(S).adoptiert.includes(n)) { B(x + 16, y + 17, 26, 21, C.white); A.icon('heart', x + 24, y + 22, 2); }
      else if (!auslauf.has(PS.Sim.findObj(S, N('tierheim-' + animals[n])))) animal(x + 13, y + 18, n, phase(s, 3));
      const active = datum(S).tier === n;
      if (active) {
        R(x + 2, y + 5, w - 4, 2, C.yellow); R(x + 2, y + 8, 2, h - 10, C.yellow);
        R(x + w - 4, y + 8, 2, h - 10, C.yellow); R(x + 2, y + h - 3, w - 4, 2, C.yellow);
      }
      B(x + w - 16, y + h - 9, 13, 6, C.blue);
      if (phase(s, 3)) R(x + w - 14, y + h - 8, 9, 2, C.woodLight);
    }, { slots: [6], pose: N('tierpflege'), dur: 3.2,
      tap(S, o) {
        const d = datum(S);
        if (d.adoptiert.includes(n)) { effect(S, o, 'happy', 'heart'); return true; }
        tierWaehlen(S, n);
        const p = auslauf.get(o);
        if (p) {
          p.ruf = 5;
          PS.Sim.puff(S, o.loc, 'heart', p.x, p.y - 30, 3, { vy: -11, life: 0.9 });
        }
        return choose(S, o, 3, n === 0 ? 'meow' : 'happy', 'heart', C.pink);
      },
      start(S, c) {
        c.dir = 1;
        if (datum(S).adoptiert.includes(n)) c.use.pose = N('abholen');
        else tierWaehlen(S, n);
      },
      end(S, c, o) {
        if (datum(S).adoptiert.includes(n)) return;
        o.state.phase = o.state.phase === 1 ? 2 : 1;
        effect(S, o, n === 0 ? 'meow' : 'happy', 'heart', C.pink);
      },
    });
  }
  station('tierheim', 'adoption', 254, 67, 45, (x, y, w, h, s, S) => {
    B(x, y + 4, w, h - 4, C.woodLight); B(x + 4, y + 7, w - 8, h - 11, C.white);
    animal(x + 5, y + 6, datum(S).tier, 0);
    // Tier -> Zuhause: deutlich grösser als ein einzelnes Menüsymbol.
    R(x + 35, y + 21, 7, 3, C.teal); R(x + 39, y + 18, 3, 9, C.teal); R(x + 42, y + 20, 2, 5, C.teal);
    for (let i = 0; i < 4; i++) R(x + 52 - i * 2, y + 10 + i * 2, 4 + i * 4, 2, C.roofDark);
    B(x + 47, y + 18, 14, 15, C.woodLight); B(x + 52, y + 25, 5, 8, C.wood);
    A.icon('heart', x + 51, y + 34);
  }, { manual: true, pose: N('abholen'), slots: [5],
    tap(S, o) {
      const d = datum(S);
      for (let i = 1; i <= animals.length; i++) {
        const idx = (d.tier + i) % animals.length;
        if (!d.adoptiert.includes(idx)) { tierWaehlen(S, idx); break; }
      }
      effect(S, o, 'tap'); return true;
    },
    start(S, c) { c.dir = -1; vermittlung.set(c, datum(S).tier); },
    end(S, c, o) {
      const n = vermittlung.get(c);
      vermittlung.delete(c);
      if (n != null && adopt(S, o, n)) {
        einzug.set(o, { start: S.time, n });
        PS.Sim.say(c, 'excited', 2);
      }
    },
  });
  function adopt(S, o, n = datum(S).tier) {
    const d = datum(S);
    if (!Number.isInteger(n) || !animals[n]) return false;
    if (d.adoptiert.indexOf(n) >= 0) { effect(S, o, 'tap', 'heart', C.pink); return false; }
    let pet = null;
    if (!n) pet = PS.Pets.spawn(S, 'katze', { loc: PS.Loc.home, look: { color: fur[n] } });
    else {
      const haustiere = PS.Packs.api('haustiere');
      if (haustiere && haustiere.einziehen) pet = haustiere.einziehen(S, animals[n], { color: fur[n] });
    }
    if (!pet) { effect(S, o, 'tap'); return false; }
    d.adoptiert.push(n);
    const p = auslauf.get(PS.Sim.findObj(S, N('tierheim-' + animals[n])));
    if (p) p.weg = true;
    effect(S, o, 'happy', 'heart', C.pink);
    PS.emit(N('adoptiert'), { S, pet });
    return true;
  }
  // HD (plan/04, hd-8): Bilder aus art/ort-tierheim.* (Generator art-src/ort-tierheim.mjs), alle auf der Ortsseite.
  // Die Kuschelbox ist das Typ-Bild; Tier (froh ab phase 1, nachts schlafend), Futter, Zuhause-Karte und der goldene
  // Rand des gewählten Tiers kommen im overlay dazu. Die Tafel zeigt das Foto des gewählten Tiers. Rückfall wie oben.
  {
    const B = 'ort.freizeitorte:tierheim', L = locations.find((l) => l.id === N('tierheim'));
    const lese = (S) => (S && S.ext && S.ext[ID]) || { tier: 0, adoptiert: [] };   // liest nur (Bild-Funktionen)
    L.backdropSprite = B;
    L.backdropDyn = (A2, S) => {          // nachts Nachthimmel im Glas, im mittleren Fenster der Mond
      if (PS.Sim.daylight(S.clock) >= 0.5 || !PS.Sprites || !PS.Sprites.drawable(B + '.fenster.nacht')) return;
      for (let i = 0; i < 3; i++) A2.spr(B + (i === 1 ? '.fenster.mond' : '.fenster.nacht'), 39 + i * 105, 75);
    };
    types[N('tierheim-eingang')].sprite = B + '.eingang';
    animals.forEach((tier, n) => Object.assign(types[N('tierheim-' + tier)], {
      sprite: B + '.box.' + tier,
      tick(S, o, dt, rdt) { tierSchritt(S, o, n, rdt); },
      hit: tierTreffer,
      overlay(x, y, w, h, s, S, o, night) {
        const d = lese(S), p = phase(s, 3);
        if (d.adoptiert.indexOf(n) >= 0) A.spr(B + '.zuhause', x + 16, y + 54);
        else if (!auslauf.has(o)) {
          const c = o.occ && o.occ[0] && PS.Sim.findChar(S, o.occ[0]);
          const aktiv = c && c.mode === 'use' && c.use && c.use.objId === o.id;
          const art = aktiv || (p && !night) ? 'froh' : night ? 'schlaf' : 'wach';
          const huepfen = aktiv ? Math.round(3 * Math.abs(Math.sin(c.use.t * 5))) : 0;
          A.spr(B + '.' + tier + '.' + art, x + 13, y + 54 - huepfen);
        }
        if (p) A.spr(B + '.futter.' + tier, x + 43, y + 54);
        if (d.tier === n) A.spr(B + '.auswahl', x, y + h);
      },
    }));
    Object.assign(types[N('tierheim-adoption')], {
      sprite: B + '.tafel',
      overlay(x, y, w, h, s, S, o) {
        const person = o.occ && o.occ[0] && PS.Sim.findChar(S, o.occ[0]);
        const aktiv = person && person.mode === 'use' && person.use && person.use.objId === o.id;
        const abholen = aktiv ? vermittlung.get(person) : null;
        const neu = einzug.get(o), dt = neu ? S.time - neu.start : -1;
        const fort = dt >= 0 && dt < 1.5 && !aktiv;
        const tier = abholen != null ? abholen : fort ? neu.n : U.clamp(lese(S).tier | 0, 0, 2);
        const weg = fort ? Math.floor(dt * 25) : 0;
        A.spr(B + '.bild.' + animals[tier], x + 6 + weg, y + 33 - (fort ? 5 * Math.sin(dt * 4) : 0));
        if (aktiv) R(x + 6, y + 35, Math.floor(52 * person.use.t / person.use.dur), 2, C.yellow);
      },
    });
  }

  // 3. Ferienhotel: Rezeption, Familienzimmer und Frühstücksraum mit Pool.
  field('hotel', false, '#f3e5f6', C.purple);
  const HOTEL = N('hotel'), SCHLUESSEL = N('zimmerschluessel');
  const hotel = locations.find((l) => l.id === HOTEL);
  hotel.width = 620;
  hotel.focusX = 162;
  hotel.levels[0].walk = [4, hotel.width - 4];
  hotel.rooms = [['lobby', 0, 159], ['familie', 159, 403], ['fruehstueck', 403, 505], ['pool', 505, 620]]
    .map(([id, x0, x1]) => ({ id: N('hotel-' + id), level: 0, x0, x1, y0: 52, y1: FLOOR, tags: ['innen'] }));
  const lobby = hotel.backdrop;
  hotel.backdrop = (a, S) => {
    lobby(a, S);
    R(W, 43, hotel.width - W, FLOOR - 43, '#f3e5f6');
    R(W, FLOOR, hotel.width - W, 38, '#edd4b3');
    for (const x of [355, 436, 532]) windowGlass(x, 73, 41, 57, '#d6bcac');
    for (const x of [159, 403, 505]) R(x - 2, 55, 4, 95, '#d1b3d2');
  };
  function hotelAbreise(e) {
    if (e.from === HOTEL && e.e && e.e.item === SCHLUESSEL) PS.Sim.take(e.S, e.e);
  }
  // Wegweiser über dem Pool. Das Strand-Pack bleibt optional.
  const zumMeer = new WeakSet();
  const schildY = S => PS.Sim.findObj(S, N('hotel-pool-hinten')) ? 72 : 117;
  function strandSchild(S) {
    if (!PS.Loc.get('strand')) return;
    const y = schildY(S);
    B(579, y, 34, 22, '#207e96');
    R(581, y + 2, 30, 18, '#fcf2d5');
    R(582, y + 3, 17, 15, '#9eddf9'); R(582, y + 11, 17, 4, '#38b8c5');
    R(582, y + 15, 17, 3, '#ffdc8a'); R(594, y + 4, 3, 3, C.yellow);
    R(587, y + 9, 1, 8, C.woodDark); R(583, y + 8, 9, 2, '#ec6359');
    R(585, y + 7, 5, 1, '#ec6359'); R(586, y + 8, 2, 2, C.white);
    R(601, y + 10, 6, 2, '#207e96');
    for (let i = 0; i < 5; i++) R(605 + i, y + 6 + i, 1, 10 - 2 * i, '#207e96');
  }
  function strandAusflug(e) {
    if (e.handled || e.loc !== HOTEL || e.x < 577 || e.x >= 616 || !PS.Loc.get('strand')) return;
    const y = schildY(e.S);
    if (e.y < y - 2 || e.y >= y + 25) return;
    e.handled = true;
    const S = e.S, c = PS.Sim.findChar(S, S.selectedId);
    if (c && c.loc === HOTEL && !['carried', 'held', 'fall', 'travel'].includes(c.mode)) {
      const gruppe = familieVorOrt(S, c);
      if (gruppe && PS.Loc.travelGroup(S, gruppe.map(k => k.id), 'strand', { fromUser: true })) {
        zumMeer.add(c.travel);
        PS.Sim.sfx('door');
        return;
      }
    }
    PS.Sim.puff(S, HOTEL, 'star', 596, y + 9, 4, { vy: -11 });
  }
  function schluessel(x, y, farbe) {
    B(x - 2, y - 3, 5, 5, C.yellow);
    P(x, y - 1, C.white); R(x - 1, y + 2, 2, 5, C.yellow); R(x + 1, y + 4, 2, 1, C.yellow);
    B(x + 2, y, 4, 5, farbe);
  }
  items[SCHLUESSEL] = {
    stages: STUFEN,
    draw(x, y) { schluessel(x, y, C.pink); },
    use: { dur: 1.5, pose: 'item', sfx: 'ding', consume: true },
  };
  urlaubsPosen[N('einchecken')] = {
    face: 'happy', arms() { return [0, 1]; },
    overlay(S, c, f) {
      const desk = PS.Sim.findObj(S, N('hotel-rezeption'));
      if (!desk || !c.use || c.item) return;
      const n = phase(desk.state, 3), t = U.clamp(c.use.t / c.use.dur, 0, 1);
      const x = desk.x + 15 + n * 8, y = FLOOR - 27;
      schluessel(Math.round(x + t * (f.handR.x - x)), Math.round(y + t * (f.handR.y - y) - 6 * Math.sin(t * Math.PI)), palette[n]);
    },
  };
  station('hotel', 'koffer', 41, 23, 23, suitcase, { sound: 'tap', pose: 'wash', dur: 2 });
  station('hotel', 'rezeption', 86, 65, 36, (x, y, w, h, s) => {
    workbench(x, y, w, h, s, C.purple); B(x + 9, y + 2, 29, 22, C.inkSoft);
    R(x + 12, y + 5, 23, 16, C.glass);
    for (let i = 0; i < 3; i++) {
      B(x + 14 + i * 7, y + 8, 5, 9, palette[i]);
      if (i === phase(s, 3)) R(x + 14 + i * 7, y + 18, 5, 2, C.yellow);
    }
    B(x + 45, y + 13, 11, 8, C.yellow); P(x + 50, y + 12, C.ink);
  }, { manual: true, sound: 'ding', pose: N('einchecken'), slots: [48], dur: 2,
    start(S, c) { c.dir = -1; },
    end(S, c, o) {
      const z = PS.Sim.findObj(S, N('hotel-zimmer')), farbe = phase(o.state, 3);
      if (!z) return;
      if (!c.item) PS.Sim.give(S, c, SCHLUESSEL, { data: { farbe } });
      z.state.phase = c.item === SCHLUESSEL && c.itemData ? phase({ phase: c.itemData.farbe }, 3) : farbe;
      effect(S, o, 'ding', 'star');
      PS.emit(N('checkin'), { S, c, zimmer: z, farbe: z.state.phase });
      if (c.item === SCHLUESSEL) PS.Sim.use(S, c, z);
    },
  });
  station('hotel', 'zimmer', 169, 60, 53, (x, y, w, h, s) => {
    const col = palette[phase(s, 5)];
    B(x, y, w, h, tint(col, 0.65)); B(x + 18, y + 8, 27, h - 8, col);
    B(x + 24, y + 14, 15, 12, C.glass); P(x + 38, y + 35, C.yellow);
    for (let i = 0; i < 3; i++) P(x + 5, y + 9 + i * 10, C.white);
  }, { count: 5, sound: 'door', manual: true, pose: 'wash', slots: [40], dur: 1.3,
    end(S, c, o) {
      if (c.item !== SCHLUESSEL) return choose(S, o, 5, 'door');
      const key = PS.Sim.take(S, c);
      if (key && key.data) o.state.phase = phase({ phase: key.data.farbe }, 3);
      effect(S, o, 'door', 'star');
      PS.Sim.walkTo(S, c, { loc: HOTEL, level: 0, x: 235 });
    },
  });
  function hotelBett(x, y, w, h, s, S) {
    const z = PS.Sim.findObj(S, N('hotel-zimmer')), col = palette[z ? phase(z.state, 5) : 0];
    B(x, y, 14, h, C.wood); B(x + 11, y + 12, w - 13, h - 16, col);
    B(x + 12, y + 7, 16, 12, C.white); R(x + 31, y + 14, w - 35, 2, tint(col, 0.4));
    R(x + 10, y + h - 4, w - 10, 4, C.woodDark);
  }
  for (const [bett, x] of [['bett', 244], ['kinderbett', 325]]) {
    const typ = station('hotel', bett, x, 72, 30, hotelBett, {
      pose: 'lie', tags: ['bett', 'freizeit'], ads: { energy: 10 }, slots: [21, 49], dur: 0, sitY: 15, sound: 'yawn',
    });
    types[typ].use.lie = { blanket: [18, 18] };
    types[typ].use.prefer = bett === 'kinderbett' ? ['kleinkind', 'kind'] : ['teen', 'erwachsen', 'senior'];
  }
  station('hotel', 'fruehstueck', 410, 88, 30, (x, y, w, h, s) => {
    workbench(x, y, w, h, s, C.wood);
    for (let i = 0; i < 4; i++) {
      B(x + 5 + i * 22, y + 10, 12, 5, C.white);
      R(x + 7 + i * 22, y + 9, 8, 3, palette[(i + phase(s, 3)) % 5]);
    }
  }, { pose: 'sit_eat', slots: [11, 33, 55, 77], sitY: 4, dur: 6, ads: { hunger: 10, fun: 2 }, sound: 'eat' });
  urlaubsPosen[N('planschen')] = {
    behind: true, face: 'happy',
    bob(t) { return Math.round(1.5 * Math.sin(t * 3)); },
    arms(t) { const i = Math.sin(t * 3) > 0 ? 1 : 0; return [i ? 1 : 3, i ? 3 : 1]; },
    fx: { every: 1, run(S, c) {
      PS.Sim.puff(S, c.loc, 'bubble', c.x, FLOOR - 11, 3, { spread: 7, vy: -15, life: 0.9 });
    } },
  };
  station('hotel', 'pool', 511, 101, 34, (x, y, w, h) => {
    B(x, y + 20, w, 14, C.blue); R(x + 2, y + 21, w - 4, 2, C.glass);
    B(x + 2, y, 4, 24, C.greyLight); B(x + 10, y, 4, 24, C.greyLight);
  }, { pose: N('planschen'), slots: [24, 45, 66, 87], dur: 9, sitY: 6, ads: { fun: 8, hygiene: 5 },
    start(S, c, o) { effect(S, o, 'splash', 'bubble'); },
    tap(S, o) { return choose(S, o, 3, 'splash', 'bubble'); },
    end(S, c, o) { effect(S, o, 'splash', 'bubble'); },
  });
  {
    // HD (plan/04, art/ort-hotel.*, Generator art-src/ort-hotel.mjs): Ortsbild und Dinge liegen auf der Ortsseite
    // (Namen ort.freizeitorte:hotel.*), laden also mit dem Ort. Nachts kommt das Nachtglas über Fenster und Gauben.
    // Die Zeichenfunktionen oben bleiben Rückfall, solange das Bild noch lädt.
    const HB = 'ort.' + N('hotel'), FN = ['rosa', 'tuerkis', 'gelb', 'blau', 'lila'];
    const empfang = { skin: '#bd7650', hair: '#442a26', hairStyle: 'long', stage: 'erwachsen' };
    function begruessen(A2, S) {
      const desk = PS.Sim.findObj(S, N('hotel-rezeption'));
      if (!desk) return;
      const x = desk.x + 45, y = FLOOR - 17;
      const winkt = desk.state.wiggle > 0 || (desk.occ && desk.occ.some(Boolean)) || S.time % 12 < 1.6;
      const hand = winkt ? -15 + Math.round(2 * Math.sin(S.time * 12)) : -6;
      B(x - 6, y - 10, 12, 12, '#5e4188');
      R(x - 2, y - 10, 4, 3, '#fcf2d3'); R(x, y - 8, 1, 3, '#e0697d');
      R(x - 5, y - 6, 3, 2, '#ffc659');
      R(x + 6, y + hand + 2, 2, Math.max(2, -hand - 3), '#5e4188');
      B(x + 5, y + hand, 4, 4, empfang.skin);
      A2.drawHead(empfang, x - 5, y - 20, 10, 10, 'happy', empfang);
    }
    hotel.backdropSprite = HB;
    hotel.backdropDyn = (A2, S) => {
      strandSchild(S);
      if (PS.Cal.daylight(S) < 0.5) {
        for (let i = 0; i < 4; i++) A2.spr(HB + '.fenster' + (i + 1) + '.nacht', 36 + i * 81, 75);
        for (const x of [352, 433, 538]) A2.spr(HB + '.anbau.nacht', x + 2, 75);
        for (const gx of [150, 222, 294, 366, 438, 510, 582]) A2.spr(HB + '.gaube.nacht', gx + 5, 23);
      }
      begruessen(A2, S);
    };
    types[N('hotel-eingang')].sprite = HB + '.eingang';
    types[N('hotel-koffer')].sprite = (o) => HB + '.koffer.' + ['rosa', 'blau', 'tuerkis'][phase(o.state, 3)];
    types[N('hotel-rezeption')].sprite = (o) => HB + '.rezeption.' + FN[phase(o.state, 3)];
    types[N('hotel-zimmer')].sprite = (o) => HB + '.zimmer.' + FN[phase(o.state, 5)];
    types[N('hotel-kinderbett')].sprite = types[N('hotel-bett')].sprite = (o, S) => {
      const z = PS.Sim.findObj(S, N('hotel-zimmer'));
      return HB + '.bett.' + FN[z ? phase(z.state, 5) : 0];
    };
    types[N('hotel-fruehstueck')].sprite = (o) => HB + '.fruehstueck.' + phase(o.state, 3);
    types[N('hotel-pool')].sprite = HB + '.pool';
    types[N('hotel-pool')].overlay = (x, y, w, h, s, S) => {
      for (let i = 0; i < 6; i++) {
        const t = S.time * 2.4 + i * 1.8;
        R(x + 17 + 13 * i + Math.round(2 * Math.sin(t)), y + 21 + Math.round(Math.cos(t)), 6, 1, C.white);
      }
      const bx = x + 22 + phase(s, 3) * 29;
      A.spr(HB + '.ball', bx, y + 23 + Math.round(1.5 * Math.sin(S.time * 2.4)));
    };
  }

  // 4. Atelier: echte Maloberfläche (Basteln-Pack), freie Farbgestaltung und kleine Ausstellung.
  field('atelier', false, '#fff0d9', C.orange);
  station('atelier', 'staffelei', 39, 62, 56, (x, y, w, h, s) => {
    const p = phase(s, 5), col = palette[p];
    R(x + 12, y + 8, 4, h - 8, C.woodDark); R(x + w - 15, y + 8, 4, h - 8, C.woodDark);
    B(x + 4, y + 1, w - 8, h - 18, C.white);
    R(x + 8, y + 22, w - 16, 9, C.grassLight); R(x + 29, y + 7, 9, 9, C.yellow);
    B(x + 15, y + 13, 12, 15, col); R(x + 17, y + 19, 8, 2, tint(col, 0.4));
    R(x, y + h - 15, w, 4, C.wood);
  }, { manual: true, count: 5, skill: 'malen', pose: N('malen'),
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
  }, { sound: 'paint', skill: 'malen', pose: N('formen'), manual: true, slots: [17],
    start(S, c) { c.dir = 1; },
    end(S, c, o) {
      choose(S, o, 3, 'paint', 'paint');
      mitnehmen(S, c, VASE);
    },
  });
  poses[N('malen')] = {
    face: 'happy', arms: () => [0, 1],
    overlay(S, c, F) {
      const x = F.handR.x, y = F.handR.y - 7 + Math.round(2 * Math.sin(S.time * 4));
      R(x, y, 2, F.handR.y - y, C.woodDark); R(x, y - 2, 2, 3, C.white);
      R(x - 1, y - 3, 3, 2, palette[Math.floor(S.time) % 5]);
    },
    fx: { every: 0.8, run(S, c) { PS.Sim.puff(S, c.loc, 'paint', c.x + 5, c.y - 23, 2); } },
  };
  poses[N('formen')] = {
    face: 'happy', arms: t => [Math.floor(t * 3) % 2, 3],
    overlay(S, c, F) {
      const x = F.x + 12, y = F.handR.y;
      R(x - 5, y + 2, 11, 2, C.greyDark);
      B(x - 3, y - 3, 7, 5, C.wood); R(x - 2, y - 5, 5, 2, C.woodDark);
      R(x - 2 + Math.floor(S.time * 12) % 5, y - 2, 1, 3, C.woodLight);
    },
  };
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
  {
    // HD (plan/04, art/ort-atelier.*, Generator art-src/ort-atelier.mjs): Ortsbild und Dinge auf der Ortsseite
    // (ort.freizeitorte:atelier.*). Die Ausstellung zeigt ihre Bilder als overlay: eigene Bilder aus dem Basteln-Pack
    // (16×12 Felder zu 1,5 px, einmal je Bild zwischengespeichert), sonst die Motive der Staffelei.
    const AB = 'ort.' + N('atelier'), FN = ['rosa', 'tuerkis', 'gelb', 'blau', 'lila'];
    const MOTIV = ['haus', 'boot', 'sonne', 'ballon', 'schloss'], ZELLEN = new Uint8Array(32 * 24);
    const LA = locations.find((l) => l.id === N('atelier'));
    LA.backdropSprite = AB;
    LA.backdropDyn = (A2, S) => {
      if (PS.Cal.daylight(S) >= 0.5) return;
      for (let i = 0; i < 3; i++) A2.spr(AB + '.fenster' + (i + 1) + '.nacht', 36 + i * 109, 68);
    };
    types[N('atelier-eingang')].sprite = AB + '.eingang';
    types[N('atelier-staffelei')].sprite = (o) => AB + '.staffelei.' + FN[phase(o.state, 5)];
    types[N('atelier-malkasten')].sprite = AB + '.malkasten';
    types[N('atelier-toepfern')].sprite = (o) => AB + '.toepfern.' + ['roh', 'gelb', 'blau'][phase(o.state, 3)];
    // Feld (bx, by) des 16×12-Rasters: häufigste gemalte Farbe im 2×2-Block (Papier nur, wenn nichts gemalt ist)
    const feld = (cells, bx, by) => {
      const i = by * 64 + bx * 2, a = cells[i], b = cells[i + 1], c = cells[i + 32], d = cells[i + 33];
      if (a && (a === b || a === c || a === d)) return a;
      if (b && (b === c || b === d)) return b;
      if (c && c === d) return c;
      return a || b || c || d;
    };
    const mini = (basteln, bild, x, y) => {
      const cells = basteln.zellen(bild, ZELLEN);
      for (let by = 0; by < 12; by++) {
        for (let bx = 0; bx < 16;) {
          const v = feld(cells, bx, by);
          let e = bx + 1;
          while (e < 16 && feld(cells, e, by) === v) e++;
          if (v) A.R2(x + bx * 1.5, y + by * 1.5, (e - bx) * 1.5, 1.5, basteln.FARBEN[v] || C.white);
          bx = e;
        }
      }
    };
    types[N('atelier-ausstellung')].sprite = AB + '.ausstellung';
    types[N('atelier-ausstellung')].overlay = (x, y, w, h, s, S) => {
      const p = phase(s, 5), basteln = PS.Packs.api('basteln');
      const bilder = basteln && basteln.bilder && basteln.zellen && basteln.FARBEN
        ? basteln.bilder(S).filter((b) => typeof b.px === 'string') : [];
      for (let i = 0; i < 3; i++) {
        const bx = x + 10 + i * 36, by = y + 12;
        if (!bilder.length) { A.spr(AB + '.bild.' + MOTIV[(p + i) % MOTIV.length], bx, by); continue; }
        const bild = bilder[(p * 3 + i) % bilder.length];
        const cv = PS.Render && PS.Render.cached
          ? PS.Render.cached(N('atelier-bild:' + bild.id), 24, 18, () => mini(basteln, bild, 0, 0), { sig: bild.px }) : null;
        if (cv) A.g().drawImage(cv, 0, 0, cv.width, cv.height, Math.round(bx * 2) / 2, Math.round(by * 2 + 2) / 2, 24, 18);
        else mini(basteln, bild, bx, by + 1);
      }
    };
  }

  // 5. Wochenmarkt: Frisches Gemüse holen oder einen mitgebrachten Gegenstand freiwillig verkaufen.
  field('markt', true, null, C.red);
  const KORB = N('einkaufskorb'), APFEL = N('marktapfel'), KORBREGAL = N('markt-koerbe');
  const einkauf = new WeakMap();
  function waren(d) {
    return d && Array.isArray(d.waren) ? d.waren.slice(0, 3).filter(w => w === APFEL || w === BLUMEN) : [];
  }
  function korbBild(x, y) {
    R(x + 2, y + 1, 2, 6, '#915039'); R(x + 3, y, 7, 2, '#915039'); R(x + 9, y + 1, 2, 6, '#915039');
    B(x + 1, y + 6, 11, 6, '#dd9346'); B(x, y + 5, 13, 3, '#ffd57b');
    R(x + 2, y + 9, 9, 1, '#ac5f38');
    for (let i = 3; i <= 9; i += 3) R(x + i, y + 8, 1, 3, '#f8bf5e');
  }
  function korbInhalt(x, y, d) {
    waren(d).forEach((w, i) => {
      const xx = x + 1 + i * 4, yy = y + (i === 1 ? 1 : 2);
      if (w === BLUMEN) {
        R(xx + 1, yy, 1, 3, C.green); R(xx, yy - 3, 3, 3, C.pink); P(xx + 1, yy - 2, C.yellow);
      } else {
        R(xx, yy, 3, 3, C.red); R(xx + 1, yy - 1, 2, 1, C.green); P(xx, yy, C.white);
      }
    });
  }
  function marktApfel(x, y) {
    R(x + 4, y, 1, 3, C.woodDark); R(x + 5, y, 3, 2, C.green);
    B(x, y + 3, 9, 5, '#d3354a'); R(x + 1, y + 2, 7, 7, C.red);
    R(x + 2, y + 3, 2, 2, '#ffd2b3'); R(x + 2, y + 8, 5, 1, '#a7364d');
  }
  types[APFEL] = {
    w: 9, h: 9, movable: true, place: 'beides', layer: PS.LAYER.SMALL, tags: ['ding', 'essen', 'zutat:apfel'],
    item: APFEL, draw: marktApfel, tap(S, o) { effect(S, o, 'pop', 'heart'); },
  };
  items[APFEL] = { objType: APFEL, stages: STUFEN, wert: 0, zutat: 'apfel',
    draw(x, y) { marktApfel(x - 4, y - 5); },
    use: { pose: 'eat', ads: { hunger: 9 }, sfx: 'eat', dur: 2, consume: true } };
  items[KORB] = { objType: KORB, stages: STUFEN, wert: 0, draw(x, y) { korbBild(x - 6, y); } };
  types[KORB] = {
    w: 13, h: 12, movable: true, place: 'beides', layer: PS.LAYER.SMALL, tags: ['ding'], item: KORB,
    persist: ['itemData'],
    draw(x, y, w, h, s) { korbBild(x, y); korbInhalt(x, y, s.itemData); },
    tap(S, o) {
      const liste = waren(o.state.itemData), c = PS.Sim.findChar(S, S.selectedId);
      const hand = c && !c.item && c.mode === 'idle' && c.loc === o.loc && c.level === o.level && Math.abs(c.x - o.x - 6) < 30;
      if (!liste.length) {
        if (hand && PS.Sim.give(S, c, KORB, { data: { waren: [] } })) PS.World.removeObject(S, o.id, KORB);
        else effect(S, o, 'tap');
        return;
      }
      const type = liste[0], w = types[type].w;
      let ok = hand && PS.Sim.give(S, c, type);
      // Erst beim erfolgreichen Auspacken entnehmen. Auch im vollen Haus bleibt die Ware erhalten.
      if (!ok) for (let d = 0; d < 50 && !ok; d++) for (const x of [o.x + 15 + d, o.x - w - 2 - d]) {
        if (x < 0 || x + w > PS.Loc.of(o).width || !PS.World.isFree(o.loc, o.level, x, w, S, null, type)) continue;
        ok = PS.World.addObject(S, { type, loc: o.loc, level: o.level, x, reason: KORB });
        if (ok) break;
      }
      if (ok) o.state.itemData = { waren: liste.slice(1) };
      effect(S, o, ok ? 'pop' : 'tap');
    },
  };
  // Auf einen freien Platz neben der Figur tippen, auch unterwegs im Urlaub.
  function marktTipp(e) {
    const c = !e.handled && PS.Sim.findChar(e.S, e.S.selectedId);
    if (!c || c.item !== KORB || c.loc !== e.loc || c.mode !== 'idle' ||
        Math.abs(c.x - e.x) > 28 || Math.abs(c.y - e.y) > 12 || PS.Loc.hotspotAt(e.loc, e.x, e.y)) return;
    const dir = c.dir;
    c.dir = e.x < c.x ? -1 : 1;
    if (PS.Sim.putDown(e.S, c)) e.handled = true;
    else c.dir = dir;
  }
  function marktAuftrag({ c, o, fromUser }) {
    if (o.loc !== N('markt')) return;
    einkauf.delete(c);
    if (!fromUser || c.item !== KORB || (o.type !== N('markt-obst') && o.type !== N('markt-blumen'))) return;
    einkauf.set(c, { o, korb: c.itemData });
    c.use.pose = 'idle';
  }
  function einpacken(S, c, o, ware) {
    const kauf = einkauf.get(c);
    einkauf.delete(c);
    if (!kauf || kauf.o !== o) return false;
    if (c.item !== KORB || kauf.korb !== c.itemData) return true;
    const liste = waren(c.itemData);
    if (liste.length >= 3) { effect(S, o, 'tap'); return true; }
    liste.push(ware);
    c.itemData = { waren: liste };
    const preis = PS.Wallet.sanft(S, 1, { why: KORB });
    effect(S, o, 'ding', preis === 'bezahlt' ? 'sparkle' : 'heart');
    PS.Sim.say(c, 'happy', 1);
    return true;
  }
  station('markt', 'koerbe', 316, 22, 33, (x, y, w, h, s) => {
    B(x, y + 16, w, 17, '#ab6d4a'); B(x, y + 15, w, 4, C.woodLight);
    korbBild(x + 4, y + 4); korbBild(x + 5, y + (s.phase ? 0 : 2));
    R(x + 9, y + 21, 4, 9, C.lightWarm); R(x + 7, y + 23, 8, 5, C.lightWarm);
    R(x + 6, y + 25, 10, 1, C.lightWarm);
  }, { manual: true, slots: [-3], dur: 1.25, pose: 'idle',
    end(S, c, o) {
      if (!c.item) PS.Sim.give(S, c, KORB, { data: { waren: [] } });
      else if (c.item === KORB && !waren(c.itemData).length) PS.Sim.take(S, c);
      choose(S, o, 2, 'pop');
    },
  });
  function koerbeNachruesten(S) {
    if (!PS.Sim.findObj(S, KORBREGAL)) PS.World.addObject(S, {
      id: KORBREGAL, type: KORBREGAL, loc: N('markt'), level: 0, x: 316, reason: KORB,
    });
  }
  // Eine Kundin mit Korb und ein Kind gehen von Stand zu Stand, halten an und kaufen ein.
  const kunden = [
    { skin: '#9e6748', hair: '#493546', hairStyle: 'long', farbe: '#6761af' },
    { skin: '#ffcb9b', hair: '#a24f36', hairStyle: 'short', farbe: '#208889' },
  ];
  function marktBild(A, S, view) {
    if (view.loc !== N('markt')) return;
    const c = PS.Sim.findChar(S, S.selectedId);
    if (c && c.loc === view.loc && c.item === KORB) {
      const inhalt = waren(c.itemData);
      // Drei Fächer über der Ausgabe und je eine Münze über den verfügbaren Waren.
      B(307, 132, 40, 16, C.lightWarm);
      for (let i = 0; i < 3; i++) {
        const x = 310 + i * 12;
        if (inhalt[i] === APFEL) marktApfel(x, 135);
        else if (inhalt[i] === BLUMEN) A.icon('heart', x + 1, 136);
        else B(x + 2, 137, 6, 6, C.white);
      }
      if (inhalt.length < 3) for (const x of [65, 148]) {
        B(x - 3, 125, 13, 13, C.lightWarm);
        A.icon(PS.Wallet.canPay(S, 1) && PS.Wallet.enabled(S) ? 'coin' : 'heart', x, 128);
      }
    }
    if (view.dl < 0.3) return;
    const t = S.time % 32, hin = t < 16, weg = hin ? t : 32 - t;
    const strecke = Math.min(weg, 4) + U.clamp(weg - 7, 0, 4) + Math.max(0, weg - 14);
    const schritt = weg < 4 || (weg > 7 && weg < 11) || weg > 14;
    for (let i = 0; i < 2; i++) {
      const c = kunden[i], x = Math.round(32 + 22 * strecke + (hin ? -1 : 1) * i * 16);
      const y = FLOOR + 14 + i * 4, h = i ? 8 : 11, b = schritt ? Math.round(2 * Math.sin(S.time * 10)) : 0;
      R(x - 6, y, 13, 1, '#b8af72');
      for (const j of [-1, 1]) {
        R(x + j * 2 - 1, y - 5, 3, 5, '#405182');
        R(x + j * (2 + b) - 2, y - 1, 4, 2, C.woodDark);
      }
      B(x - 5, y - h - 4, 10, h, c.farbe);
      R(x - 4, y - 7, 8, 1, C.lightWarm);
      A.drawHead(c, x - 5, y - h - 13, 10, 10, 'happy', c);
      R(x + 4, y - h, 3, 4, c.skin);
      if (!i) {
        korbBild(x + 2, y - 9);
        if (t > 5 && t < 30) korbInhalt(x + 2, y - 9, { waren: t > 12 ? [APFEL, BLUMEN] : [APFEL] });
      }
    }
  }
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
    { pose: 'eat', ads: { hunger: 8 }, sound: 'eat',
      end(S, c, o) { if (!einpacken(S, c, o, APFEL)) choose(S, o, 3, 'eat'); } });
  station('markt', 'blumen', 119, 65, 46, (x, y, w, h, s) => {
    stall(x, y, w, h, s, [C.pink, C.yellow, C.purple]);
    for (let i = 0; i < 3; i++) {
      const xx = x + 14 + i * 17;
      R(xx, y + 16, 1, 14, C.grassDark);
      B(xx - 4, y + 11, 9, 7, palette[(phase(s, 3) + i) % palette.length]);
      P(xx, y + 14, C.yellow);
    }
  }, { sound: 'happy', manual: true, pose: 'idle',
    end(S, c, o) { if (!einpacken(S, c, o, BLUMEN)) { choose(S, o, 3, 'happy', 'heart'); mitnehmen(S, c, BLUMEN); } },
  });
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
  // HD (plan/04 §5.4, §7): Ortsbild, Tür und Stände aus art/ort-markt.* (Ortsseite, kommt mit dem Ort; Namen und
  // Herkunft im Kopf von art-src/ort-markt.mjs). Bis die Seite dekodiert ist, zeichnen Kulisse und draw (Rückfall).
  const MARKT = 'ort.' + N('markt');
  locations.find((l) => l.id === N('markt')).backdropSprite = MARKT;
  // Händler stehen in den Gängen, ohne Plätze der Familien oder ihrer Gäste zu belegen.
  const haendler = [
    { x: 109, skin: '#9c6440', hair: '#321f26', hairStyle: 'short', farbe: C.teal },
    { x: 193, skin: '#fbe3cf', hair: '#b55a36', hairStyle: 'long', farbe: C.pink },
    { x: 343, skin: '#e2a982', hair: '#574240', hairStyle: 'short', farbe: C.blue },
  ];
  locations.find(l => l.id === N('markt')).backdropDyn = (a, S) => {
    if (PS.Cal.daylight(S) < 0.3) return;
    for (const h of haendler) {
      const x = h.x, y = FLOOR - 2, winken = ((S.time + x) % 8) < 2;
      for (const dx of [-4, 1]) {
        R(x + dx, y - 5, 3, 5, '#49517a');
        R(x + dx - 1, y - 1, 5, 1, C.woodDark);
      }
      B(x - 5, y - 13, 10, 9, h.farbe);
      R(x - 3, y - 12, 1, 5, C.white); R(x + 2, y - 12, 1, 5, C.white);
      R(x - 3, y - 10, 6, 5, C.white); R(x - 2, y - 8, 4, 2, tint(h.farbe, 0.6));
      R(x - 5, y - 5, 10, 1, dark(h.farbe, 0.24));
      a.drawHead(h, x - 5, y - 22, 10, 9, 'happy', h);
      R(x - 6, y - 10, 2, 5, h.skin);
      R(x + 5, y - (winken ? 13 : 10), 2, 5, h.skin);
      if (winken) R(x + 5 + Math.floor(S.time * 3) % 2, y - 15, 2, 3, h.skin);
    }
  };
  types[N('markt-eingang')].sprite = MARKT + '.eingang';
  for (const k of ['obst', 'blumen', 'verkaufsstand']) types[N('markt-' + k)].sprite = (o) => MARKT + '.' + k + '.p' + phase(o.state, 3);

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
  }, { sound: 'tap', pose: N('schrauben'), skill: 'lernen', slots: [56], dur: 6,
    start(S, c, o) { c.dir = 1; },
    end(S, c, o) {
      o.state.phase = Math.min(2, phase(o.state, 3) + 1);
      effect(S, o, 'ding', 'star');
    },
  });
  poses[N('schrauben')] = {
    face: 'happy', arms: () => [0, 1],
    overlay(S, c, F) {
      const x = F.handR.x, y = F.handR.y - 6 + Math.floor(S.time * 4) % 2;
      R(x, y, 2, 7, C.greyDark); R(x - 1, y, 4, 2, C.grey);
      P(x - 1, y - 1, C.greyDark); P(x + 2, y - 1, C.greyDark);
    },
    fx: { every: 1.1, run(S, c) { PS.Sim.puff(S, c.loc, 'star', c.x + 6, c.y - 21, 1); } },
  };
  station('werkstatt', 'spielzeug', 136, 68, 44, (x, y, w, h, s) => {
    const p = phase(s, 3); workbench(x, y, w, h, s);
    B(x + 8, y + 19, 43, 13, C.woodLight); B(x + 10, y + 20, 12, 9, C.blue);
    B(x + 24, y + 20, 12, 9, C.yellow);
    if (p) B(x + 39, y + 20, 12, 9, C.red);
    else B(x + 49, y + 8, 12, 9, C.red);
    if (p === 2) { R(x + 13, y + 29, 7, 5, C.inkSoft); R(x + 43, y + 29, 7, 5, C.inkSoft); }
  }, { sound: 'tap', skill: 'basteln', pose: N('schrauben'), tags: ['freizeit', 'arbeitsplatz:werkstatt'],
    end(S, c, o) {
      choose(S, o, 3, 'tap');
      if (o.state.phase === 2) mitnehmen(S, c, ZUG);
    },
  });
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
  // HD (plan/04 §5.4, §7): Ortsbild, Tür, Werkbänke und Waschanlage aus art/ort-werkstatt.* (Ortsseite, kommt mit dem
  // Ort; Namen im Kopf von art-src/ort-werkstatt.mjs). Waschen (Phase 1) als Bildfolge statt der fallenden Flocken.
  const WERKSTATT = 'ort.' + N('werkstatt');
  locations.find((l) => l.id === N('werkstatt')).backdropSprite = WERKSTATT;
  types[N('werkstatt-eingang')].sprite = WERKSTATT + '.eingang';
  for (const k of ['fahrrad', 'spielzeug']) types[N('werkstatt-' + k)].sprite = (o) => WERKSTATT + '.' + k + '.p' + phase(o.state, 3);
  types[N('werkstatt-waschanlage')].sprite = (o, S) => {
    const p = phase(o.state, 3), tag = WERKSTATT + '.waschanlage.p1';
    return p !== 1 ? WERKSTATT + '.waschanlage.p' + p : PS.Sprites ? PS.Sprites.anim(tag, S.time) : tag;
  };

  // 7. Kino: Film direkt am Plakat wählen, Popcorn mitnehmen, zusammen schauen.
  field('kino', false, '#e8dcf0', C.red);
  const KINO_ORT = N('kino'), SAAL = locations.find((l) => l.id === KINO_ORT);
  const POPCORN = N('popcorntuete'), vorstellung = new WeakMap();
  items[POPCORN] = {
    stages: STUFEN,
    draw(x, y) {
      B(x - 3, y - 3, 7, 7, C.white);
      R(x - 2, y - 2, 1, 5, C.red); R(x + 1, y - 2, 1, 5, C.red);
      R(x - 3, y - 4, 7, 2, C.lightWarm); R(x - 2, y - 5, 2, 1, C.yellow); P(x + 1, y - 5, C.white);
    },
    use: { ads: { hunger: 5 }, pose: 'eat', dur: 3, sfx: 'eat', consume: true },
  };
  function kinoPlakat(e) {
    if (!e || e.handled || e.loc !== KINO_ORT || e.y < 83 || e.y > 127) return;
    const film = Math.round((e.x - 193) / 54);
    if (film < 0 || film > 2 || Math.abs(e.x - 193 - film * 54) > 17) return;
    const o = PS.Sim.findObj(e.S, N('kino-leinwand'));
    if (!o) return;
    e.handled = true;
    o.state.phase = film;
    vorstellung.set(e.S, e.S.time);
    effect(e.S, o, 'tv_on', 'star');
    PS.emit(N('gespielt'), { S: e.S, o, phase: film });
  }
  SAAL.backdropDyn = (a, S) => {
    const film = PS.Sim.findObj(S, N('kino-leinwand'));
    if (!film) return;
    const seit = S.time - vorstellung.get(S);
    const publikum = S.chars.some((c) => c.mode === 'use' && c.use &&
      (c.use.objId === N('kino-sessel') || c.use.objId === N('kino-sessel-hinten')));
    // Das Saallicht liegt unter Leinwand, Figuren und Bedienelementen.
    const licht = publikum ? 1 : seit >= 0 && seit < 12 ? Math.min(1, 12 - seit) : 0;
    if (licht) {
      const g = a.g(), alt = g.globalAlpha;
      g.globalAlpha = alt * 0.39 * licht;
      R(0, 55, W, 161, '#261934');
      g.globalAlpha = alt;
    }
    const x = 179 + phase(film.state, 3) * 54;
    R(x - 1, 84, 30, 2, C.yellow); R(x - 1, 124, 30, 2, C.yellow);
    R(x - 2, 85, 2, 40, C.yellow); R(x + 28, 85, 2, 40, C.yellow);
    R(x + 11, 126, 6, 2, C.yellow); R(x + 13, 128, 2, 1, C.yellow);
  };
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
  }, { noUse: true, tap(S, o) {
    vorstellung.set(S, S.time);
    return choose(S, o, 3, 'tv_on');
  } });
  station('kino', 'sessel', 160, 101, 27, (x, y, w, h, s) => {
    for (let i = 0; i < 4; i++) {
      const a = x + i * 25;
      B(a, y, 24, 21, C.red); R(a + 3, y + 2, 18, 3, C.roofLight);
      B(a + 2, y + 16, 20, 8, C.red); R(a + 4, y + 24, 3, 3, C.woodDark);
    }
  }, { pose: 'sit', slots: [12, 37, 62, 87], sitY: 8, ads: { fun: 7, energy: 2 }, dur: 18,
    start(S, c) {
      c.dir = -1;
      if (c.item === POPCORN) c.use.pose = N('knabbern');
    },
    end(S, c) {
      if (c.item === POPCORN) {
        PS.Sim.take(S, c);
        PS.Sim.setNeed(S, c, 'hunger', c.needs.hunger + 16);
      }
      PS.Sim.say(c, 'happy', 2);
    },
  });
  urlaubsPosen[N('knabbern')] = {
    sitting: true, face: 'happy',
    arms(t) { return [Math.sin(t * 3) > 0.3 ? 1 : 0, 2]; },
    fx: { every: 2.4, run(S, c) {
      PS.Sim.puff(S, c.loc, 'star', c.x - 3, c.y - 12, 1, { vy: -7, life: 0.5 });
    } },
  };
  station('kino', 'popcorn', 268, 56, 49, (x, y, w, h, s) => {
    B(x, y, w, h, C.red); B(x + 5, y + 6, w - 10, 28, C.glass);
    for (let i = 0; i < 15; i++) {
      const yy = y + 18 + (i * 5) % 12;
      B(x + 7 + (i * 9) % (w - 17), yy, 6, 6, C.lightWarm);
    }
    R(x + 4, y + 35, w - 8, 2, C.white); B(x + 20, y + 38, 17, 11, C.white);
    R(x + 24, y + 39, 3, 9, C.red); R(x + 31, y + 39, 3, 9, C.red);
  }, { pose: 'eat', dur: 2, ads: { hunger: 5 },
    end(S, c, o) {
      if (!c.item) PS.Sim.give(S, c, POPCORN);
      effect(S, o, 'eat', 'star');
    },
  });
  // Kino in HD (plan/04, art/ort-kino.json, Generator art-src/ort-kino.mjs): Ortsbild und Dinge liegen als
  // ort.freizeitorte:kino.* auf der Ortsseite und laden mit dem Ort; bis dahin zeichnen die draw-Funktionen oben.
  // Die Darsteller der drei Filme bewegen sich im overlay hin und her (statt des Sprungs von dx = S.time·5 mod 15).
  const KINO = 'ort.' + N('kino'), FILME = ['wiese', 'weltall', 'meer'], FISCHE = ['rosa', 'tuerkis', 'gelb'];
  const animHD = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag + '.0');
  SAAL.backdropSprite = KINO;
  types[N('kino-eingang')].sprite = KINO + '.eingang';
  Object.assign(types[N('kino-leinwand')], {
    sprite: (o) => KINO + '.leinwand.' + FILME[phase(o.state, 3)],
    overlay(x, y, w, h, s, S) {
      const p = phase(s, 3), t = Number(S.time) || 0;
      if (!p) {                       // Hase hoppelt über die Wiese
        const hop = Math.abs(Math.sin(t * 3.2));
        A.spr(KINO + '.hase.' + (hop > 0.4 ? 1 : 0), x + 30 + (1 - Math.cos(t * 0.7)) * 29, y + 60 - Math.round(hop * 10) / 2,
          Math.sin(t * 0.7) < 0);
      } else if (p === 1) {           // Rakete schwebt zwischen den Sternen
        A.spr(animHD(KINO + '.rakete', t), x + 40 + (1 - Math.cos(t * 0.5)) * 20, y + 34 + Math.round(Math.sin(t * 1.3) * 10) / 2);
      } else {                        // drei Fische schwimmen hin und her
        for (let i = 0; i < 3; i++) {
          const k = t * (0.45 + i * 0.12) + i * 2.1;
          A.spr(animHD(KINO + '.fisch.' + FISCHE[i], t + i * 0.3), x + 20 + (1 - Math.cos(k)) * 36, y + 36 + i * 9 + Math.round(Math.sin(k * 2) * 3) / 2,
            Math.sin(k) < 0);
        }
      }
    },
  });
  types[N('kino-sessel')].sprite = KINO + '.sessel';
  types[N('kino-popcorn')].sprite = (o, S) => animHD(KINO + '.popcorn', Number(S.time) || 0);

  // Ab fünf Personen steht eine zweite Reihe bereit. Jede Reihe ist ein eigenes
  // Ziel mit eigenen Reservierungen. Die Wandhöhe legt Bild UND Trefferfläche
  // höher, sitY hebt die Figuren genau um denselben Betrag an.
  const reihen = [];
  function zweiteReihe(name, hoehe, versatz, ab = 5) {
    const basis = N(name), id = basis + '-hinten', t = types[basis];
    const p = placements.find(o => o.id === basis);
    types[id] = Object.assign({}, t, {
      wall: hoehe,
      use: Object.assign({}, t.use, { sitY: (t.use.sitY || 0) + hoehe }),
      overlay(x, y, w, h, s, S, o, nacht) {
        if (t.overlay) t.overlay(x, y, w, h, s, S, o, nacht);
        // Holzpodest und Leiter am Hochbett, grüne Liegewiese auf dem Zeltplatz.
        const camping = p.loc === N('camping'), bett = t.tags.includes('bett');
        const rand = camping ? '#619957' : p.loc === KINO_ORT ? '#674568' : '#ad735d';
        R(x - 1, y + h, w + 2, 3, rand);
        R(x, y + h, w, 1, camping ? '#aaca6d' : '#efbb8c');
        if (bett) {
          R(x + 1, y + h + 3, 3, hoehe - 3, C.woodDark);
          R(x + w - 3, y + h + 3, 2, hoehe - 3, C.woodDark);
          for (let i = 6; i < hoehe; i += 6) R(x + w - 9, y + h + i, 7, 2, C.wood);
          R(x + w - 10, y + h + 2, 2, hoehe - 2, C.woodDark);
        }
      },
    });
    reihen.push({ id, type: id, level: p.level, loc: p.loc, x: p.x + versatz, ab });
  }
  // Links oben bleibt das Gepäckband (x 32–116) nach dem Flug antippbar.
  zweiteReihe('camping-zelt', 54, 82);
  zweiteReihe('camping-picknick', 38, 20);
  zweiteReihe('hotel-bett', 37, -3);
  zweiteReihe('hotel-kinderbett', 37, -3, 7);
  zweiteReihe('hotel-fruehstueck', 36, 3);
  zweiteReihe('hotel-pool', 40, -3);
  zweiteReihe('kino-sessel', 31, 4);

  function familienPlaetze(S) {
    // Zwei getrennte Haushalte mit je drei Personen brauchen erst bei einem
    // gemeinsamen Ausflug acht Plätze. Auch noch anreisende Gäste mitzählen.
    const groesste = PS.Haushalt.groessteFamilie(S), bedarf = new Map();
    for (const p of reihen) {
      if (!bedarf.has(p.loc)) bedarf.set(p.loc, Math.max(groesste, PS.Loc.count(S, p.loc, 'chars')));
      const o = PS.Sim.findObj(S, p.id);
      if (bedarf.get(p.loc) >= p.ab) {
        if (!o && PS.World.isFree(p.loc, 0, p.x, types[p.type].w, S, null, p.type)) PS.World.addObject(S, p);
      } else if (o && o.type === p.type && !o.held && !(o.occ && o.occ.some(Boolean))) {
        PS.World.removeObject(S, p.id, N('reihe-frei'));
      }
    }
  }

  // Ein Baby kann nicht zum Bett laufen. Zum Ablegen bekommt es die echte
  // Wiege des Wachsen-Pakets neben dem Familienzimmer bzw. am Rand der Wiese.
  function reiseWiege(S, loc) {
    if ((loc !== HOTEL && loc !== N('camping')) || !PS.R.types['wachsen:wiege']) return;
    // Beim Eintritt des Elternteils wird der Ort eines getragenen Babys erst
    // im nächsten Simulationsschritt abgeglichen.
    if (!S.chars.some(c => c.stage === 'baby' && (PS.Life.holderOf(S, c) || c).loc === loc) ||
        S.objects.some(o => o.loc === loc && o.type === 'wachsen:wiege')) return;
    const x = loc === HOTEL ? 64 : 327, id = loc + '-reisebett';
    if (!PS.Sim.findObj(S, id) && PS.World.isFree(loc, 0, x, 22, S, null, 'wachsen:wiege'))
      PS.World.addObject(S, { id, type: 'wachsen:wiege', loc, level: 0, x });
  }

  // Vom Abend bis nach dem Frühstück bleibt die Familie am Übernachtungsort.
  // Der aktuelle Ort genügt auch nach dem Laden. Wer das Hotel oder den Platz
  // selbst verlässt, nimmt keine Übernachtungsmarkierung zu anderen Orten mit.
  function feriennacht(S, c) {
    if (c.loc !== HOTEL && c.loc !== N('camping')) return false;
    const heim = PS.Life.homeOf(c);
    if (heim == null || PS.Cal.phase(S) === 'tag' || PS.Loc.kleineAllein(S, PS.Loc.groupOf(heim))) return false;
    // Ein allein reisendes Kind muss weiterhin abgeholt werden können.
    return S.chars.some(x => x.loc === c.loc && !x._leave && x.mode !== 'travel' &&
      ['teen', 'erwachsen', 'senior'].includes(PS.Life.stage(x)) && PS.Life.homeOf(x) === heim);
  }

  // Ein zugewiesenes Bett daheim oder ein reserviertes Doppelbett kann die
  // normale Bettsuche ausschließen. Freie Ferienbetten gehen der Notdecke vor.
  const ferienbett = {
    band: 'routine', stages: STUFEN,
    plan(S, c, ctx) {
      // Nach dem Laden sind auch zuvor Schlafende kurz untätig und oft ausgeruht.
      if (ctx.dl >= 0.35 || !feriennacht(S, c) || !PS.Sim.needApplies(c, 'energy')) return null;
      const bett = ctx.nearest(c, o => {
        const u = types[o.type] && types[o.type].use;
        return u && (u.pose === N('schlafsack') || u.pose === 'lie');
      });
      return bett ? { score: 38 + ctx.urgency(c, 'energy') / 2, target: bett.id } : null;
    },
    run(S, c, plan) { return PS.Sim.Autonomy.runAction(S, c, 'kern:schlafen', plan.target); },
  };

  // 8. Flughafen: Gepäck aufgeben, Maschinen beobachten, Ziel auf der Bildtafel wählen und losfliegen.
  const DEST = ['camping', 'hotel', 'markt', 'atelier'];
  const AIRPORT = N('flughafen'), GATE = N('flughafen-flugzeug'), FLUGMODUS = N('flugreise');
  const FLUGDAUER = 12.5, TREPPE = 2, KABINE = 4, LANDUNG = 10.1;
  const buchungen = new Map(), gepaeck = new WeakMap();
  const weiterfliegen = new WeakSet();
  let reise = null;
  const BAND = N('flughafen-gepaeck');
  const LACK = [C.pink, C.blue, C.teal];
  // Ein Band pro Flugziel. Die Familie kann ihren Koffer auch nach dem Laden abholen.
  function flugDaten(d) {
    const data = sanitize(d);
    for (const key of ['fracht', 'unterwegs']) if (Array.isArray(d && d[key])) {
      data[key] = d[key].filter(b => b && DEST.some(n => N(n) === b.loc) &&
        Number.isInteger(b.farbe) && b.farbe >= 0 && b.farbe < 3 && Array.isArray(b.ids))
        .slice(0, PS.LIMITS.chars).map(b => ({ loc: b.loc, farbe: b.farbe,
          ids: [...new Set(b.ids.filter(id => typeof id === 'string' && id.length <= 100))].slice(0, 8) })).filter(b => b.ids.length);
    }
    return data;
  }
  function gepaeckAufgeben(S, c, farbe) {
    const o = PS.Sim.findObj(S, BAND);
    if (!o || !c || c.loc !== AIRPORT || !Number.isInteger(farbe) || farbe < 0 || farbe >= 3) return false;
    o.state.phase = farbe;
    effect(S, o, 'ding', 'star', LACK[farbe]);
    return true;
  }
  function rollkoffer(x, y, farbe) {
    const col = LACK[farbe];
    B(x + 4, y, 5, 5, C.greyLight);
    B(x, y + 3, 13, 9, col);
    R(x + 2, y + 4, 1, 7, C.white);
    R(x + 8, y + 4, 3, 4, C.lightWarm);
    R(x + 1, y + 12, 2, 2, C.inkSoft); R(x + 10, y + 12, 2, 2, C.inkSoft);
  }
  // Auch ohne das Pack „Reisekoffer“ kann das Kind den Koffer vom Band nehmen.
  const ROLLER = LACK.map((_, i) => N('rollkoffer' + i));
  ROLLER.forEach((name, i) => {
    items[name] = { objType: name, stages: STUFEN, wert: 0,
      draw(x, y, dir) { rollkoffer(x + (dir < 0 ? -10 : -3), y - 3, i); } };
    types[name] = { w: 13, h: 14, movable: true, place: 'beides', layer: PS.LAYER.SMALL,
      tags: ['ding', 'koffer'], item: name, draw(x, y) { rollkoffer(x, y, i); },
      tap(S, o) { effect(S, o, 'tap'); } };
  });
  function ausgabe(S, loc) {
    const d = S.ext && S.ext[ID];
    if (!d || !d.fracht) return null;
    return d.fracht.find(b => b.loc === loc && S.chars.some(c => c.loc === loc && b.ids.includes(c.id)));
  }
  function abholen(e, b) {
    const { S, loc } = e;
    const gruppe = S.chars.filter(c => c.loc === loc && b.ids.includes(c.id) && STUFEN.includes(c.stage) &&
      !['carried', 'travel', 'held', 'fall'].includes(c.mode));
    const c = gruppe.find(k => k.id === S.selectedId && !k.item) || gruppe.find(k => !k.item) || gruppe[0];
    e.handled = true;
    if (!c) return;
    const pack = PS.Packs.api('reisekoffer');
    if (!(pack && pack.dabei && pack.dabei(S, loc, b.ids)) && (c.item || !PS.Sim.give(S, c, ROLLER[b.farbe]))) {
      PS.Sim.say(c, 'happy', 1); return;
    }
    const liste = datum(S).fracht;
    liste.splice(liste.indexOf(b), 1);
    PS.Sim.sfx('ding', { at: c });
    PS.Sim.puff(S, loc, 'star', c.x, c.y - 28, 4, { color: LACK[b.farbe], vy: -17 });
    PS.emit(N('abgeholt'), { S, c, loc, farbe: b.farbe, ids: b.ids.slice() });
  }
  for (const loc of locations.filter(l => DEST.some(n => l.id === N(n)))) {
    const alt = loc.backdropDyn;
    loc.backdropDyn = function (a, S, v) {
      if (alt) alt.call(this, a, S, v);
      const b = ausgabe(S, loc.id);
      if (!b) return;
      const t = S.time, k = Math.round(69 - Math.cos(t * 1.4) * 21);
      B(32, 71, 84, 37, '#263d61');
      R(34, 73, 80, 31, '#dff3fa');
      R(34, 96, 80, 8, '#5c7e9b');
      for (let i = 0; i < 10; i++) R(35 + i * 8 + Math.floor(t * 16) % 8, 97, 2, 6, '#abc6d9');
      rollkoffer(k, 82, b.farbe);
      R(k + 5, 74, 3, 4, '#177657');
      for (let j = 0; j < 4; j++) R(k + 3 + j, 78 + j, 7 - 2 * j, 1, '#177657');
      A.map(36, 76, ICONS.flughafen.rows, ICONS.flughafen.pal);
    };
  }
  // Die Galerie liegt hinter den Schaltern. Statisten belegen keine der acht Reisepositionen.
  const passagiere = [
    { skin: '#bd7650', hair: '#4d3025', hairStyle: 'short' },
    { skin: '#ffcb9c', hair: '#c05a36', hairStyle: 'long' },
    { skin: '#905338', hair: '#392939', hairStyle: 'short' },
  ];
  const warten = new WeakMap();
  function galerie(a, S) {
    const t = S.time, ruf = warten.get(S);
    B(94, 120, 122, 8, '#849ebc');
    R(96, 121, 118, 3, '#e1eff4');
    R(96, 126, 118, 1, C.yellow);
    for (let i = 0; i < 3; i++) {
      const x = 106 + i * 17;
      B(x - 7, 105, 15, 13, '#547bac');
      R(x - 5, 118, 2, 3, C.inkSoft); R(x + 4, 118, 2, 3, C.inkSoft);
    }
    const f = (t * 13) % 86, geht = f < 43, schritt = Math.floor(t * 5) % 2;
    for (let i = 0; i < 3; i++) {
      const x = i < 2 ? 106 + i * 17 : 151 + Math.floor(geht ? f : 86 - f);
      const y = i < 2 ? 116 : 118 + schritt, c = passagiere[i], winkt = ruf != null && t - ruf < 2;
      for (const dx of [-3, 1]) R(x + dx, y - 3, 3, i < 2 ? 5 : 4 + ((dx < 0) === !!schritt ? 1 : 0), '#344268');
      B(x - 4, y - 10, 9, 8, LACK[i]);
      R(x - 5, y - 8, 2, 4, c.skin); R(x + 5, y - (winkt ? 12 + schritt : 8), 2, 5, c.skin);
      a.drawHead(c, x - 5, y - 20, 10, 10, 'happy', c);
      if (winkt) A.map(x - 3, y - 30 + schritt, HEART.rows, HEART.pal);
      if (i !== 2) continue;
      const kx = x + (geht ? 6 : -23);
      R(kx, 116, 18, 2, C.inkSoft);
      R(kx + (geht ? 0 : 16), 109, 2, 8, C.greyDark);
      rollkoffer(kx + 3, 105, 2);
      for (const d of [1, 14]) R(kx + d, 118, 3, 3, C.inkSoft);
    }
    rollkoffer(133, 107, 0);
  }
  function flugSchalter(e) {
    if (e.handled) return;
    if (e.loc !== AIRPORT) {
      const b = ausgabe(e.S, e.loc);
      if (b && e.x >= 30 && e.x <= 118 && e.y >= 69 && e.y <= 110) return abholen(e, b);
      const c = PS.Sim.findChar(e.S, e.S.selectedId);
      if (c && c.loc === e.loc && c.mode === 'idle' && ROLLER.includes(c.item) &&
          Math.abs(c.x - e.x) < 22 && Math.abs(c.y - e.y) < 10 && !PS.Loc.hotspotAt(e.loc, e.x, e.y))
        e.handled = PS.Sim.putDown(e.S, c);
      return;
    }
    if (e.x >= 94 && e.x <= 216 && e.y >= 86 && e.y <= 128) {
      warten.set(e.S, e.S.time);
      e.handled = true;
      PS.Sim.sfx('happy', { volume: 0.4 });
      return;
    }
    if (e.handled || e.loc !== AIRPORT || e.x < 43 || e.x > 92 || e.y < 118 || e.y >= 152) return;
    const band = PS.Sim.findObj(e.S, N('flughafen-gepaeck'));
    if (!band) return;
    e.handled = true;
    PS.Sim.Cmd.tapObj(e.S, band);
    PS.Sim.puff(e.S, AIRPORT, 'heart', 68, 128, 2, { vy: -10 });
  }
  function flugBuchen(S, c, auftrag) {
    const alt = buchungen.get(c);
    if (!alt || alt.auftrag !== auftrag) buchungen.set(c, { auftrag, ziel: zielVon(S) });
  }
  function flugZiel(S, o, r) {
    // Bei einer neuen Wahl bleiben bereits zum Gate geschickte Reisende auf dem alten Flug.
    for (const c of S.chars) {
      const weg = c.goal || c.dropUse;
      if (weg && weg.objId === GATE) flugBuchen(S, c, weg);
    }
    // HD-Tafel: Mitte zwischen den Spalten bei 30,5 und den Zeilen bei 28,5.
    // Ohne Koordinaten (Tastatur, alte Aufrufe) wie bisher durch die Ziele schalten.
    const d = r && Number.isFinite(r.px) && Number.isFinite(r.py)
      ? (r.px - r.x >= r.w / 2 ? 1 : 0) + (r.py - r.y >= 28.5 ? 2 : 0)
      : (zielVon(S) + 1) % DEST.length;
    datum(S).reiseziel = d;
    effect(S, o, 'tap');
    return true;
  }
  // Nur die bereits am selben Ort anwesende Familie reist zusammen.
  function familieVorOrt(S, c) {
    const home = PS.Life.homeOf(c);
    const mit = [c];
    if (home) for (const k of S.chars) {
      if (k === c || k.loc !== c.loc || PS.Life.homeOf(k) !== home || k.mode === 'travel' || k.mode === 'carried') continue;
      if (k.mode === 'held' || k.mode === 'fall') return null;
      mit.push(k);
    }
    return mit;
  }
  function einsteigen(S, c, o) {
    const b = buchungen.get(c);
    const to = N(DEST[b ? b.ziel : zielVon(S)]);
    buchungen.delete(c);
    const mit = familieVorOrt(S, c);
    if (!mit) { PS.Sim.say(c, 'happy', 1); return; }
    const ids = mit.map((k) => k.id);
    if (!PS.Loc.travelGroup(S, ids, to, { fromUser: true, via: o.id, dur: FLUGDAUER })) return;
    const band = PS.Sim.findObj(S, BAND);
    const beleg = { loc: to, ids, farbe: band ? phase(band.state, 3) : 0 };
    for (const k of mit) gepaeck.set(k.travel, beleg);
    o.state.phase = 1;
    effect(S, o, 'door');
    PS.emit(N('flug'), { S, c, to, ids });
  }
  field('flughafen', false, '#e2f0f9', C.blue);
  locations.find(l => l.id === AIRPORT).backdropDyn = galerie;
  station('flughafen', 'gepaeck', 36, 64, 34, (x, y, w, h, s) => {
    B(x, y + 12, w, 22, C.greyDark); R(x + 2, y + 14, w - 4, 9, C.greyLight);
    for (let i = 0; i < 8; i++) R(x + 3 + i * 7, y + 15, 1, 7, C.inkSoft);
    suitcase(x + 3 + phase(s, 3) * 17, y + 1, 23, 20, s);
  }, { sound: 'tap', pose: 'idle', dur: 2 });
  station('flughafen', 'flugtafel', 116, 61, 54, (x, y, w, h, s, S) => {
    B(x, y, w, h - 5, C.blue); R(x + 3, y + 4, w - 6, h - 13, '#dceffc');
    const d = datum(S).reiseziel;
    for (let i = 0; i < DEST.length; i++) {
      const xx = x + 6 + i % 2 * 26, yy = y + 8 + Math.floor(i / 2) * 20;
      if (d === i) R(xx - 2, yy - 2, 23, 19, C.yellow);
      drawIcon(ICONS[DEST[i]], xx, yy, 2);
    }
  }, { noUse: true, tap: flugZiel });
  // Freiwillige Kontrolle. Jeder darf durch, die grünen Lampen reagieren auch ohne Figur.
  station('flughafen', 'kontrolle', 178, 16, 36, (x, y, w, h, s) => {
    B(x, y, w, 5, s.phase ? C.green : C.blue);
    R(x, y + 5, 2, h - 5, C.greyDark); R(x + w - 2, y + 5, 2, h - 5, C.greyDark);
  }, { pose: 'idle', dur: 1.5, count: 2, sound: 'sparkle', start(S, c, o) {
    o.state.phase = 0;
    PS.Sim.sfx('tap', { at: o });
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
  }, { manual: true, pose: 'idle', dur: 1.8, sound: 'door', end: einsteigen,
    start(S, c, o) {
      const b = buchungen.get(c);
      buchungen.set(c, { auftrag: c.use, ziel: b ? b.ziel : zielVon(S) });
      o.state.phase = 0;
      effect(S, o, 'tap');
    },
  });
  // Flughafen in HD (art/ort-flughafen.json, Generator art-src/ort-flughafen.mjs), Bilder auf der Ortsseite wie beim
  // Kino. Hinter dem Panoramafenster zeigt der Kern den echten Himmel. Das Gate-Fenster hat ein Tag- und ein Nachtbild,
  // Flugzeug, Treppe und Zielanzeige kommen im overlay (phase 2: das Flugzeug rollt sanft hin und her).
  const FLUG = 'ort.' + N('flughafen'), KOFFER = ['rosa', 'blau', 'tuerkis'];
  const zielVon = (S) => {        // gewähltes Ferienziel lesen, ohne S.ext anzulegen (sprite/overlay ändern nichts)
    const d = S && S.ext && S.ext[ID];
    return d ? U.clamp(Math.floor(Number(d.reiseziel) || 0), 0, DEST.length - 1) : 0;
  };
  locations.find((l) => l.id === N('flughafen')).backdropSprite = FLUG;
  types[N('flughafen-eingang')].sprite = FLUG + '.eingang';
  types[N('flughafen-gepaeck')].sprite = (o) => FLUG + '.gepaeck.' + KOFFER[phase(o.state, 3)];
  types[N('flughafen-gepaeck')].overlay = (x, y, w, h, s, S) => {
    A.spr(FLUG + '.schalter', x + 7, y);
    if (s.wiggle > 0 || phase(s, 3)) {
      const top = y - 11 - Math.round(3 * (s.wiggle || 0));
      B(x + 41, top, 7, 5, C.white);
      R(x + 42, top + 1, 5, 1, C.teal);
      R(x + 42, top + 3, 3, 1, C.blue);
    }
  };
  types[N('flughafen-kontrolle')].sprite = (o) => FLUG + (phase(o.state, 2) ? '.kontrolle.gruen' : '.kontrolle');
  types[N('flughafen-kontrolle')].overlay = (x, y, w, h, s, S, o) => {
    const c = o && o.occ && PS.Sim.findChar(S, o.occ[0]);
    if (c && c.use) R(x + 2, y + 9 + Math.round(24 * c.use.t / c.use.dur), 12, 1, C.teal);
  };
  types[N('flughafen-flugtafel')].sprite = (o, S) => FLUG + '.flugtafel.' + DEST[zielVon(S)];
  Object.assign(types[N('flughafen-flugzeug')], {
    sprite: (o, S, night) => FLUG + (night ? '.flugzeug.nacht' : '.flugzeug'),
    overlay(x, y, w, h, s, S, o, night) {
      const p = phase(s, 3), rollt = p === 2 ? Math.round((1 - Math.cos((Number(S.time) || 0) * 0.9)) * 14) / 2 : 0;
      A.spr(FLUG + (night ? '.jet.nacht' : '.jet'), x + 50 + rollt, y + 45);
      if (p < 2) A.spr(FLUG + '.treppe', x + 57, y + 46);
      const c = o && o.occ && PS.Sim.findChar(S, o.occ[0]), b = c && buchungen.get(c);
      A.spr(FLUG + '.ziel.' + DEST[b ? b.ziel : zielVon(S)], x + 102, y + 7);
    },
  });

  // Das letzte Familienmitglied am Gate löst die gemeinsame Abreise aus. Die Reise selbst gehört
  // dem Kern und läuft auch ohne sichtbares Zwischenspiel, z. B. wenn man inzwischen woanders spielt.
  function flugStart({ S, e, from, to, via }) {
    if (via !== GATE || from !== AIRPORT || !e.travel) return;
    // Reisen selbst stehen nicht im Spielstand. Ab dem Abheben bleibt ein Flugschein
    // gespeichert, damit nach einem Neuladen alle am selben Ziel ankommen.
    const beleg = gepaeck.get(e.travel);
    if (beleg && beleg.ids[0] === e.id) {
      const d = datum(S);
      for (const k of S.chars) if (k.mode === 'carried') {
        const traeger = PS.Life.holderOf(S, k);
        if (traeger && beleg.ids.includes(traeger.id) && !beleg.ids.includes(k.id)) beleg.ids.push(k.id);
      }
      d.unterwegs = (d.unterwegs || []).filter(b => !b.ids.some(id => beleg.ids.includes(id))).concat(beleg);
    }
    if (reise || !PS.UI || PS.UI.loc() !== AIRPORT || PS.UI.mode()) return;
    const gruppe = e.travel.group;
    const leute = S.chars.filter((k) => k.travel && k.travel.group === gruppe && k.travel.via === GATE && k.travel.to === to);
    for (const k of S.chars) if (k.mode === 'carried' && leute.includes(PS.Life.holderOf(S, k))) leute.push(k);
    // Sitzende Bildfiguren verändern weder die Reise noch die getragenen Kinder.
    const sitze = leute.slice(0, 8).map(c => Object.assign({}, c, {
      x: 0, y: 0, mode: 'busy', busy: { pose: 'sit' }, travel: null, route: [], use: null, emote: null,
    }));
    const gaeste = sitze.map((figur, platz) => ({ figur, platz, gang: false, los: -1, dauer: 0 }));
    const einstieg = gaeste.filter(a => !a.figur.carrier);
    for (const a of gaeste) {
      const k = a.figur.carrier;
      if (!k) continue;
      const by = einstieg.find(b => b.figur.id === k.id);
      if (by) by.kind = Object.assign({}, a.figur, { mode: 'carried', x: k.dx, y: k.dy, dir: 1 });
    }
    reise = { S, ziel: to, gruppe, leute, gaeste, einstieg, t: 0, uhr: 0, gruss: -5, auswahl: 0, bis: 0, nacht: PS.Loc.nachts(S) };
    if (!PS.UI.pushMode(FLUGMODUS)) reise = null;
  }
  function flugAnkunft({ S, e, from, to, via }) {
    if (via !== GATE || from !== AIRPORT || !gepaeck.has(e.travel)) return;
    // Beim Vorspulen landet die Gruppe innerhalb eines Tastendrucks. Vor dem ersten
    // Bild und der Bettenprüfung auch Kinder auf dem Arm an den Zielort mitnehmen.
    for (const k of S.chars) if (k.mode === 'carried' && PS.Life.holderOf(S, k) === e) PS.Life.tickCarried(S, k);
    const b = gepaeck.get(e.travel);
    gepaeck.delete(e.travel);
    if (b.loc !== to) return;
    const d = datum(S);
    if (d.fracht && d.fracht.includes(b)) return;
    if (d.unterwegs) {
      d.unterwegs = d.unterwegs.filter(x => x !== b);
      if (!d.unterwegs.length) delete d.unterwegs;
    }
    // Ein Beleg je Familie, auch wenn ihre Mitglieder nacheinander ankommen.
    d.fracht = (d.fracht || []).filter(alt => !alt.ids.some(id => b.ids.includes(id))).slice(1 - PS.LIMITS.chars);
    d.fracht.push(b);
    const koffer = to === HOTEL && PS.Sim.findObj(S, N('hotel-koffer'));
    if (koffer) {
      koffer.state.phase = b.farbe;
      koffer.state.wiggle = 1;
    }
  }
  function flugTick(S, dt, realDt) {
    if (weiterfliegen.delete(S)) {
      const d = datum(S), tickets = d.unterwegs;
      delete d.unterwegs;
      for (const b of tickets || []) {
        const gruppe = b.ids.map(id => PS.Sim.findChar(S, id));
        if (!gruppe.every(c => c && c.loc === AIRPORT && !c.travel && PS.Life.homeOf(c) === PS.Life.homeOf(gruppe[0]))) continue;
        const leute = gruppe.filter(c => c.mode !== 'carried');
        if (!leute.length || !PS.Loc.travelGroup(S, leute.map(c => c.id), b.loc, { fromUser:true, via:GATE, dur:FLUGDAUER })) continue;
        for (const c of leute) gepaeck.set(c.travel, b);
      }
    }
    if (buchungen.size) for (const [k, b] of buchungen) {
      if (!S.chars.includes(k) || (k.goal !== b.auftrag && k.dropUse !== b.auftrag && k.use !== b.auftrag)) buchungen.delete(k);
    }
    if (reise && reise.S !== S) reise = null;
    if (!reise || PS.UI.mode() !== FLUGMODUS) return;
    const vorher = reise.t, schritt = realDt > 0 ? realDt : dt;
    reise.uhr += schritt;
    // Nach einer Berührung gibt es immer genug Zeit zum Hinsetzen. Die Wolken ziehen weiter.
    if (reise.uhr >= reise.bis || reise.t < LANDUNG - 1) reise.t += schritt;
    if (reise.t >= LANDUNG - 1 && reise.uhr >= reise.bis - 1) {
      // Vor der Landung hat jedes Familienmitglied wieder einen eigenen Sitz.
      for (const a of reise.gaeste) {
        if (!a.gang) continue;
        const belegt = i => reise.gaeste.some(b => !b.gang && b.platz === i);
        a.vomGang = true; a.von = a.platz;
        if (belegt(a.platz)) {
          for (let i = 0; i < plaetze(reise); i++) if (!belegt(i)) { a.platz = i; break; }
        }
        a.gang = false; a.los = reise.uhr; a.dauer = 0.8;
      }
    }
    // Der Kern läuft auch bei 2× und 4× weiter. Bis zur Landung bleiben alle auf derselben Reise.
    for (const c of reise.leute) {
      const tr = c.travel;
      if (tr && tr.group === reise.gruppe && tr.via === GATE && tr.phase === 'away' && tr.dur < tr.t + 1)
        tr.dur = tr.t + 1;
    }
    if (vorher < TREPPE && reise.t >= TREPPE) PS.Sim.sfx('sparkle', { volume: 0.4 });
    if (reise.t >= FLUGDAUER) PS.UI.popMode();
  }
  function flugEnde(S) {
    const z = reise;
    reise = null;
    if (!z || S !== z.S) return;
    let ankunft = null;
    for (const k of z.leute) {
      const tr = k.travel;
      // Auch beim Überspringen den regulären Ankunftsweg mit Ereignissen und Aufsicht nutzen.
      if (tr && tr.group === z.gruppe && tr.via === GATE && tr.phase === 'away' && tr.to === z.ziel)
        PS.Loc.tickTravel(S, k, tr.dur, 0);
      if (!ankunft && k.loc === z.ziel) ankunft = k;
    }
    if (ankunft) {
      PS.UI.showLocation(z.ziel, { target: { x: ankunft.x, y: ankunft.y - 8, arrival: true } });
      PS.Sim.sfx('happy', { volume: 0.5 });
    }
  }
  const innen = z => z.t >= KABINE && z.t < LANDUNG;
  const bankY = h => Math.round(h * 0.69);
  const plaetze = z => Math.min(8, Math.max(4, z.gaeste.length + 1));
  const abstand = (z, w) => Math.min(68, Math.floor((w - 48) / plaetze(z)));
  const sitzX = (z, w, i) => Math.round(w / 2 - 14 + (i - (plaetze(z) - 1) / 2) * abstand(z, w));
  const unterwegs = (z, a) => z.uhr < a.los + a.dauer;
  function kabinenTipp(z, p) {
    if (!innen(z) || !p || !z.w) return false;
    const bank = bankY(z.h), gang = p.sy > bank + 8;
    if (p.sy < bank - 60 || p.sy >= z.h - 28) return false;
    const platz = Math.round((p.sx - sitzX(z, z.w, 0)) / abstand(z, z.w));
    if (platz < 0 || platz >= plaetze(z)) return false;
    z.bis = z.uhr + 8;
    const index = z.gaeste.findIndex(a => a.platz === platz && a.gang === gang);
    if (index >= 0) {
      z.auswahl = index;
      z.gruss = z.uhr;
      PS.Sim.sfx('happy', { volume: 0.4 });
      return true;
    }
    const a = z.gaeste[z.auswahl];
    if (!a || unterwegs(z, a)) return true;
    if (!PS.Sim.metricsOf(a.figur).walk) {
      z.gruss = z.uhr;
      return true;
    }
    a.von = a.platz; a.vomGang = a.gang; a.platz = platz; a.gang = gang;
    a.los = z.uhr; a.dauer = 0.6 + Math.abs(a.platz - a.von) * 0.21;
    PS.Sim.sfx('tap');
    PS.emit(N('kabine'), { S: z.S, c: z.leute[z.auswahl], platz, gang });
    return true;
  }
  function reisender(g, S, c, x, y, k, kind) {
    g.save();
    try {
      g.translate(Math.round(x), Math.round(y)); g.scale(k, k); A.drawChar(S, c);
      if (kind) { A.drawChar(S, kind); A.drawCarryArms(S, c); }
    }
    finally { g.restore(); }
  }
  // Während des Reiseflugs sieht man durch die Bullaugen denselben vorbeiziehenden Himmel.
  function kabine(g, S, z, w, h) {
    const bank = bankY(h), oben = bank - 95, unten = bank - 34;
    const wand = z.nacht ? '#8898b7' : '#e4eff7', kante = '#60759a', sitz = '#2c5591';
    const anzahl = plaetze(z), schritt = abstand(z, w);
    const mitte = i => sitzX(z, w, i);
    R(0, 0, w, oben, wand); R(0, unten, w, h - unten, wand);
    R(0, 0, w, oben - 12, '#a4bbd4'); R(0, oben - 14, w, 2, kante);
    R(0, oben - 10, w, 3, z.nacht ? '#c1d9ff' : '#fff8d3');
    R(0, unten + 6, w, 2, '#c1cee1'); R(0, bank + 13, w, h - bank - 13, '#526b98');
    R(0, bank + 13, w, 3, '#374f7e'); R(0, bank + 30, w, 2, '#86add5');
    const radius = Math.max(9, Math.min(19, Math.floor(schritt / 2) - 4));
    for (let i = 0; i < anzahl; i++) {
      const x = mitte(i), links = x - radius, rechts = x + radius;
      const rand = i === 0 ? 0 : mitte(i - 1) + radius;
      R(rand, oben, links - rand, unten - oben, wand);
      if (i === anzahl - 1) R(rechts, oben, w - rechts, unten - oben, wand);
      for (let k = 0; k < 2; k++) {
        const y = k === 0 ? oben : unten - 3;
        R(links, y, radius * 2, 3, kante);
        for (const j of [0, 1, 2]) {
          const d = 10 - j * 3, yy = k === 0 ? y + 3 + j * 3 : y - 3 - j * 3;
          R(links, yy, d, 3, kante); R(rechts - d, yy, d, 3, kante);
        }
      }
      R(links, oben, 3, unten - oben, kante); R(rechts - 3, oben, 3, unten - oben, kante);
      R(links + 4, oben + 14, 1, 12, C.white);
      // Gepäckklappen, Griff und Leselicht.
      R(x - Math.floor(schritt / 2), 0, 1, oben - 13, '#849ebc');
      R(x - 9, oben - 23, 18, 4, kante);
      R(x - 7, oben - 22, 14, 1, '#e4eff7');
      R(x - 11, oben - 9, 22, 3, '#fcfaef');
      R(x - 7, bank, 14, 13, '#384965');
      B(x - radius - 1, bank - 42, radius * 2 + 2, 44, sitz);
      R(x - radius + 1, bank - 40, radius * 2 - 2, 9, '#bdebf4');
      R(x - 6, bank - 36, 12, 1, '#739bc0');
      R(x - 1, bank - 38, 2, 5, '#739bc0');
      R(x - radius + 1, bank - 8, radius * 2 - 2, 6, '#4889c1');
      for (const dx of [-radius - 2, radius - 3]) {
        R(x + dx, bank - 11, 5, 11, kante);
        R(x + dx, bank - 12, 5, 2, '#c2d4e5');
      }
      if (!z.gaeste.some(a => !a.gang && a.platz === i)) {
        B(x - 7, bank - 29, 15, 15, '#258465');
        R(x - 4, bank - 23, 9, 3, C.white); R(x - 1, bank - 26, 3, 9, C.white);
      }
      for (let d = 0; d < 2; d++) {
        const fx = x + d * 6 - 4, fy = bank + 17 + d * 4;
        R(fx, fy, 3, 5, '#a4bfda'); R(fx, fy + 6, 3, 2, '#a4bfda');
      }
    }
    // Freier Gang vor der Sitzreihe, mit eigenem Haltepunkt vor jedem Sitz.
    for (const vorn of [false, true]) for (const a of z.gaeste) {
      const geht = unterwegs(z, a), vorne = geht || a.gang;
      if (vorne !== vorn) continue;
      const c = a.figur, u = geht ? (z.uhr - a.los) / a.dauer : 1;
      const v = U.clamp((u - 0.17) / 0.66, 0, 1);
      const x = Math.round(geht ? mitte(a.von) * (1 - v) + mitte(a.platz) * v : mitte(a.platz));
      const y = bank + 2 + Math.round(27 * Math.min(1, a.vomGang ? 1 : u * 6, a.gang ? 1 : (1 - u) * 6));
      c.mode = geht ? 'walk' : a.gang ? 'idle' : 'busy';
      c.anim = z.uhr * (geht ? 1.6 : 1); c.dir = geht && a.platz !== a.von ? Math.sign(a.platz - a.von) : a.platz % 2 ? -1 : 1;
      const aktiv = a === z.gaeste[z.auswahl], winkt = aktiv && z.uhr - z.gruss < 1.4;
      c.emote = winkt && Math.floor(z.uhr * 5) % 2 ? { kind: 'wave', t: z.uhr - z.gruss } : null;
      reisender(g, S, c, x, y, 2);
      if (!vorne) {
        const m = PS.Sim.metricsOf(c), gurt = bank + 3 - m.lh * 2;
        R(x - m.bw, gurt, 2 * m.bw, 3, '#283862');
        R(x - 2, gurt, 4, 3, '#cbdaec'); R(x, gurt + 1, 2, 1, kante);
      }
      if (aktiv) {
        const top = y - 64 - Math.round(2 * Math.sin(z.uhr * 4));
        if (winkt) A.map(x - 3, top, HEART.rows, HEART.pal);
        else for (let j = 0; j < 5; j++) {
          R(x - 6 + j, top + j, 13 - j * 2, 2, C.inkSoft);
          R(x - 5 + j, top + j, 11 - j * 2, 1, C.yellow);
        }
      }
    }
  }
  // Auf dem Vorfeld gehen die Reisenden über die Treppe bis zur Flugzeugtür.
  function treppe(g, S, z, x, y) {
    const tx = x + 192, ty = y + 64, n = z.einstieg.length;
    B(tx - 8, ty - 27, 16, 29, '#3a5478');
    R(tx - 6, ty - 25, 12, 3, '#f7d384');
    for (let i = 0; i < 7; i++) {
      R(tx - 6 - i * 6, ty + i * 4, 8, 28 - i * 4, '#76899e');
      R(tx - 6 - i * 6, ty + i * 4, 8, 2, '#fff3c6');
      R(tx - 6 - i * 6, ty - 10 + i * 4, 7, 2, '#e58f3a');
      if (!(i % 3)) R(tx - 5 - i * 6, ty - 9 + i * 4, 2, 10, '#b4773b');
    }
    for (const dx of [-37, -8]) B(tx + dx, ty + 27, 6, 4, C.inkSoft);
    for (let i = 0; i < n; i++) {
      const c = z.einstieg[i].figur, d = (1 - z.t / TREPPE) * (45 + (n - 1) * 16) - (n - 1 - i) * 16;
      if (d < 0) continue;
      c.mode = 'walk'; c.dir = 1; c.anim = z.t * 1.7 + i;
      reisender(g, S, c, tx - d, ty + Math.min(28, Math.floor(d / 6) * 4), 1, z.einstieg[i].kind);
    }
  }
  // Start und Landung von außen, dazwischen eine begehbare Sitzreihe.
  function flugBild(g, S, V) {
    const z = reise;
    if (!z || z.S !== S) return;
    const w = V.viewW, h = V.H, t = z.t, nacht = z.nacht;
    const u = U.clamp(t / FLUGDAUER, 0, 1);
    const a = U.clamp((Math.min(t - TREPPE, FLUGDAUER - t) - 0.25) / 1.75, 0, 1);
    const hoehe = a * a * (3 - 2 * a), boden = Math.round(h * (0.78 + 0.4 * hoehe));
    const x = Math.round((w - 240) * (0.15 + 0.7 * Math.max(0, t - TREPPE) / (FLUGDAUER - TREPPE)));
    const y = Math.round(h * (0.78 - hoehe * 0.14) - 84 + 2 * Math.sin(t * 3) * hoehe);
    const hell = nacht ? C.skyNightBot : C.skyDayBot, dunkel = nacht ? C.skyNightTop : C.skyDayTop;
    for (let i = 0; i < 16; i++) R(0, Math.floor(i * h / 16), w, Math.ceil(h / 16) + 1, U.mix(dunkel, hell, i / 15));
    if (nacht) for (let i = 0; i < 34; i++) P((37 + i * 73) % w, (7 + i * 47) % h, C.white);
    g.globalAlpha = nacht ? 0.23 : 0.8;
    for (let i = 0; i < 8; i++) {
      const dx = (i * 103 + w + 64 - (15 + (i % 3) * 8) * z.uhr % (w + 64)) % (w + 64) - 64;
      A.spr(FLUG + '.wolke', Math.round(dx), Math.round((i * 61) % (h - 25) + hoehe * 31));
    }
    g.globalAlpha = 1;
    if (boden - 28 < h) {
      R(0, boden - 20, w, 10, nacht ? C.grassDark : C.grass);
      R(0, boden - 10, w, h, nacht ? C.inkSoft : C.greyDark);
      R(0, boden - 10, w, 1, C.greyLight);
      for (let i = -Math.floor(Math.max(0, t - TREPPE) * 53) % 40; i < w; i += 40) {
        R(i, boden + 5, 23, 2, C.white);
        R(i, boden - 12, 2, 2, C.yellow);
      }
    }
    if (innen(z)) kabine(g, S, z, w, h);
    else {
      flugzeug(z, x, y, t, u, hoehe);
      if (t < TREPPE) treppe(g, S, z, x, y);
    }
    flugLeiste(z, w, h, u);
  }
  function flugzeug(z, x, y, t, u, hoehe) {
    if (hoehe < 0.38) for (const dx of [152, 203]) {
      R(x + dx, y + 65, 2, 17, C.greyDark);
      B(x + dx - 3, y + 77, 8, 7, C.inkSoft);
      R(x + dx, y + 79, 2, 3, C.greyLight);
    }
    if (!A.spr(FLUG + '.reise', x, y)) {
      B(x + 14, y + 29, 216, 37, C.white); R(x + 16, y + 56, 211, 4, C.blue);
      R(x + 14, y + 10, 14, 23, C.blue); R(x + 207, y + 40, 20, 6, C.blue);
    }
    for (let i = 0; i < z.gaeste.length; i++) {
      if (t < TREPPE) continue;
      const c = z.leute[i], m = PS.Sim.metricsOf(c);
      const cx = x + 45 + (z.gaeste[i].platz + Math.floor((8 - plaetze(z)) / 2)) * 19;
      const winkt = z.uhr - z.gruss < 1.3 || t < TREPPE + 1.2 || u > 0.82;
      A.drawHead(c, cx - Math.floor(m.hw / 2), y + 49 - m.hh - (winkt ? Math.floor(t * 4) % 2 : 0), m.hw, m.hh, 'happy', c.look);
      if (winkt) {
        R(cx + 4, y + 47, 2, 3, c.look.skin);
        R(cx + 4 + Math.floor(t * 6) % 2, y + 45, 2, 3, c.look.skin);
      }
    }
    if (z.uhr - z.gruss < 1.3) A.map(x + 118, y + 20 - Math.floor((z.uhr - z.gruss) * 13), HEART.rows, HEART.pal);
  }
  // Fluglinie, Zielbild und separater Vorspulknopf sind auch ohne Text lesbar.
  function flugLeiste(z, w, h, u) {
    const sx = Math.round(w / 2) - 57, sy = h - 24;
    B(sx, sy - 3, 114, 20, '#193759');
    R(sx + 5, sy + 7, 80, 1, C.greyLight); R(sx + 5, sy + 7, Math.floor(80 * u), 1, C.yellow);
    drawIcon(ICONS.flughafen, sx + 3 + Math.floor(77 * u), sy + 4, 1);
    A.spr(FLUG + '.ziel.' + z.ziel.slice(ID.length + 1), sx + 90, sy);
    B(w - 32, Math.round(h / 2) - 12, 25, 24, C.white);
    for (let i = 0; i < 6; i++) for (const dx of [26, 19])
      R(w - dx + i, Math.round(h / 2) - 5 + i, 1, 11 - i * 2, '#244674');
    z.w = w; z.h = h;
  }
  const flugModus = {
    blocksWorld: true, vollbild: true,
    exit: flugEnde,
    down(p) {
      const z = reise;
      if (!z) return true;
      if (p && p.sx >= z.w - 36 && Math.abs(p.sy - z.h / 2) < 17) PS.UI.popMode();
      else if (kabinenTipp(z, p)) return true;
      else if (z.uhr - z.gruss > 0.45) {
        z.gruss = z.uhr;
        PS.Sim.sfx('happy', { volume: 0.4 });
      }
      return true;
    },
    move() {}, up() {}, draw: flugBild,
  };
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
    types, placements, locations: locations, items,
    poses: Object.assign(poses, urlaubsPosen),
    charLayers: [{ id: N('korbware'), z: 'ueber', when: c => c.item === KORB,
      draw(S, c, f) { korbInhalt(f.handR.x - 6, f.handR.y, c.itemData); } }],
    loaded(S) {
      koerbeNachruesten(S); familienPlaetze(S); reiseWiege(S, HOTEL); reiseWiege(S, N('camping'));
      if (S.ext[ID] && S.ext[ID].unterwegs && S.ext[ID].unterwegs.length) weiterfliegen.add(S);
    },
    render: [
      { id: N('auslauf'), loc: N('tierheim'), z: PS.Z.OBJECTS, draw: auslaufBild },
      { id: N('kundschaft'), loc: N('markt'), z: PS.Z.OBJECTS, draw: marktBild },
    ],
    on: {
      worldTapped(e) { kinoPlakat(e); flugSchalter(e); abstellen(e); strandAusflug(e); marktTipp(e); },
      charSpawned({ S, c }) { familienPlaetze(S); if (c.stage === 'baby') reiseWiege(S, c.loc); },
      charRemoved({ S }) { familienPlaetze(S); },
      homeChanged({ S }) { familienPlaetze(S); },
      dayStart({ S }) { familienPlaetze(S); },
      objectUseStart(e) {
        marktAuftrag(e);
        const { S, c, o } = e;
        // Der Rollkoffer kommt an der Rezeption zum Gepäck. Die Hand nimmt den Zimmerschlüssel.
        if (o.type !== N('hotel-rezeption') || !ROLLER.includes(c.item)) return;
        const koffer = PS.Sim.findObj(S, N('hotel-koffer'));
        if (!koffer) return;
        koffer.state.phase = ROLLER.indexOf(c.item);
        PS.Sim.take(S, c);
        effect(S, koffer, 'drop');
      },
      locationLeave(e) { hotelAbreise(e); flugStart(e); },
      locationEnter(e) {
        flugAnkunft(e);
        if (e.to === HOTEL || e.to === KINO_ORT || e.to === N('camping')) {
          familienPlaetze(e.S); reiseWiege(e.S, e.to);
        }
        if (e.to === 'strand' && zumMeer.delete(e.e.travel) && PS.UI.loc() === HOTEL)
          PS.UI.showLocation(e.to, { target: { x: e.e.x, y: e.e.y - 8, arrival: true } });
      },
    },
    actions: { [N('ferienbett')]: ferienbett },
    filters: {
      bleibtUeberNacht(v, { S, c }) { return v || feriennacht(S, c); },
      ausflugErlaubt(v, { S, c }) {
        return v && c.loc !== HOTEL && c.loc !== AIRPORT && c.loc !== N('camping') && !ausgabe(S, c.loc);
      },
    },
    tick: flugTick,
    ui: { modes: { [FLUGMODUS]: flugModus } },
    save: { sanitize: flugDaten },
    api: { adopt, datum, destinations: DEST.slice(), gepaeck: gepaeckAufgeben },
  });
})(globalThis.PS = globalThis.PS || {});
