// Pack grosseltern, Teil 3: der Ort 'grosseltern:omahaus' (02 §4.12). Ein Geschoss: Stube (Kachelofen,
// Schaukelstuhl, Strickkorb, Vogeluhr, Memorytisch, Keksdose) und Kammer (Bett, Waschtisch), links der Garten
// mit Gartentor, Apfelbaum, Gartenzwerg und Laterne, rechts die Hängematte. Hintergrund (Hügel, Zaun, Blumen,
// Fachwerkgiebel, Fenster mit Vorhängen), Rauch aus dem Schornstein, wenn der Kachelofen glimmt, warmer
// Nachtglanz von Laterne und Ofen, Töne und Umgebungsgeräusche. Platzierungen aller Dinge im Omahaus.
// HD (plan/04 §7, H2 Teil 2): backdropSprite 'ort.grosseltern:omahaus' (art/ort-omahaus.json, 800×528, Himmel
// durchsichtig; Themenfarben färbt der Kern um). hintergrund bleibt als Rückfall bis H3. Rauch und Nachtglanz
// bleiben Code, der Rauch steigt im Halbpixel-Raster (R2). Ortssymbol bleibt die 7×7-Karte (siehe ort.icon).
// HD-Fix (QA): Tür mit Zarge zwischen Stube und Kammer im Ortsbild; nachts Nachtglas mit Sternen über den Fenstern
// (backdropDyn, Teilbild ….fenster.nacht) und die Türöffnung so dunkel wie die Zimmer (Render-Hook tuer_nacht).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'grosseltern';
  const G = PS.Packs.def(ID).api;
  const NM = G.NAMEN, ORT = G.ORT;
  const N = (k) => ID + ':' + k;
  const mix = U.mix;

  // Maße (logische Pixel)
  const BREITE = 400, BODEN = 190, DECKE = 126, GIEBEL = 70;
  const HL = 120, HR = 316, TUER = [240, 244];
  const SCHORN = 144;

  // Farben (einmal gemischt)
  const HUEGEL = mix(C.grassLight, C.white, 0.55), HUEGEL2 = mix(C.grassLight, C.white, 0.4);
  const ZAUN = mix(C.white, C.wood, 0.2), ZAUN_D = mix(ZAUN, C.ink, 0.25);
  const PUTZ = '#fbf1dc', PUTZ_D = mix(PUTZ, C.ink, 0.12);
  const BALKEN = C.woodDark, BALKEN_D = mix(C.woodDark, C.ink, 0.3);
  const ZIEGEL = '#c9705a', ZIEGEL_D = mix(ZIEGEL, C.ink, 0.25);
  const STEIN = C.stone, STEIN_D = mix(C.stone, C.ink, 0.25);
  const VORHANG = '#e98a7a', VORHANG_L = mix(VORHANG, C.white, 0.35);
  const RAUCH = '#f4f1ec';
  const BLUMEN = [C.red, C.yellow, C.pink, C.purple, C.white];
  const GLANZ = C.lightWarm;

  const ZIMMER = [
    { id: N('stube'), level: 0, x0: HL + 4, x1: TUER[0], paper: '#fbe8c0', paper2: '#efcf94', pattern: 'blumen', floor: 'wood' },
    { id: N('kammer'), level: 0, x0: TUER[1], x1: HR - 4, paper: '#e3e0f6', paper2: '#cdc7ee', pattern: 'punkte', floor: 'wood' },
  ];

  // Dachlinie über dem Haus (für Schnee aufs Dach), sonst null
  function dachY(x) {
    const mid = (HL + HR) / 2, half = (HR - HL) / 2 + 10;
    const d = Math.abs(x - mid);
    if (d > half) return null;
    return Math.round(GIEBEL + (d / half) * (DECKE - 4 - GIEBEL));
  }

  // ---------------------------------------------------------------------------
  // Statischer Hintergrund (wird je Ort zwischengespeichert)
  function hintergrund(A, S) {
    const R = A.R, P = A.P, box = A.box;
    const gras = A.theme('gras', C.grass), grasD = A.theme('grasDunkel', C.grassDark), boden = A.theme('boden', C.soil);
    const dach = A.theme('dach', ZIEGEL);
    // ferne Hügel
    R(0, 166, 150, 24, HUEGEL); R(24, 158, 92, 8, HUEGEL); R(250, 162, 150, 28, HUEGEL2); R(296, 154, 76, 8, HUEGEL2);
    // Boden mit Gras und Steinchen
    R(0, BODEN, BREITE, 30, boden);
    R(0, BODEN, BREITE, 3, gras); R(0, BODEN + 3, BREITE, 2, grasD);
    for (let x = 2; x < BREITE; x += 9) {
      P(x, BODEN - 1, gras);
      if (x % 4 === 3) P(x + 3, BODEN - 1, grasD);
      if (x % 27 === 2) R(x + 2, BODEN + 10 + (x % 7), 3, 2, STEIN_D);
    }
    // Gartentor mit Rosenbogen (Eingang)
    R(1, 170, 2, 20, ZAUN_D); R(17, 170, 2, 20, ZAUN_D); R(1, 168, 18, 2, C.wood);
    for (let i = 0; i < 5; i++) P(2 + i * 4, 167 + (i % 2), i % 2 ? C.pink : C.red);
    // Zaun links und rechts mit Blumen davor
    for (const [a, b] of [[22, HL - 2], [HR + 2, BREITE]]) {
      R(a, 181, b - a, 1, ZAUN_D); R(a, 186, b - a, 1, ZAUN_D);
      for (let x = a + 1; x < b - 2; x += 6) { R(x, 178, 3, 12, ZAUN); P(x + 1, 177, ZAUN); }
      for (let x = a + 3, i = 0; x < b - 2; x += 11, i++) { P(x, BODEN - 3, BLUMEN[i % BLUMEN.length]); P(x, BODEN - 2, C.green); }
    }
    // Trittsteine vom Tor zum Haus
    for (let i = 0; i < 6; i++) R(24 + i * 16, BODEN + 1, 7, 2, STEIN);

    // Haus: Fundament, Boden, Tapeten, Wände, Decke
    box(HL - 2, BODEN + 2, HR - HL + 4, 5, STEIN);
    R(HL, BODEN, HR - HL, 3, C.woodDark); R(HL, BODEN, HR - HL, 1, C.wood);
    for (const r of ZIMMER) tapete(A, r);
    R(HL, DECKE - 4, 4, BODEN - DECKE + 4, PUTZ_D); R(HR - 4, DECKE - 4, 4, BODEN - DECKE + 4, PUTZ_D);
    R(TUER[0], DECKE, 4, 32, PUTZ_D); R(TUER[0], DECKE + 32, 4, 1, BALKEN);
    R(HL - 4, DECKE - 5, HR - HL + 8, 5, BALKEN); R(HL - 4, DECKE - 5, HR - HL + 8, 1, C.wood);
    // Giebel mit Fachwerk und rundem Fenster, Dach als Rand
    const mid = (HL + HR) / 2;
    for (let y = GIEBEL; y < DECKE - 5; y += 2) {
      const half = Math.round(((y - GIEBEL) / (DECKE - 4 - GIEBEL)) * ((HR - HL) / 2 + 10));
      R(mid - half, y, half * 2, 2, PUTZ);
      R(mid - half - 3, y, 5, 2, (y >> 1) % 2 ? dach : mix(dach, C.ink, 0.2));
      R(mid + half - 2, y, 5, 2, (y >> 1) % 2 ? dach : mix(dach, C.ink, 0.2));
    }
    R(mid - 3, GIEBEL - 3, 6, 3, mix(dach, C.ink, 0.25));
    R(HL + 20, DECKE - 18, HR - HL - 40, 2, BALKEN);
    for (let x = HL + 22; x < HR - 22; x += 16) R(x, DECKE - 16, 2, 11, BALKEN);
    A.map(mid - 3, GIEBEL + 16, ['..kkk..', '.kgggk.', 'kgglggk', 'kkkkkkk', 'kgggggk', '.kgggk.', '..kkk..'],
      { k: BALKEN, g: C.glass, l: C.white });
    // Schornstein über dem Kachelofen
    const sy = dachY(SCHORN + 4);
    R(SCHORN, GIEBEL + 6, 9, sy - GIEBEL - 4, ZIEGEL); R(SCHORN + 1, GIEBEL + 6, 2, sy - GIEBEL - 4, mix(ZIEGEL, C.white, 0.25));
    R(SCHORN - 1, GIEBEL + 3, 11, 3, ZIEGEL_D);
    // Fenster: Stube mit Vorhängen und Blumenkasten, Kammer mit Gardine
    fenster(A, 198, 146, 18, 16, true);
    fenster(A, 263, 146, 16, 14, false);
    // Bild an der Wand (Blumenstrauß)
    box(226, 144, 10, 10, C.woodDark, C.woodDark);
    R(227, 145, 8, 8, C.white); R(229, 147, 2, 2, C.red); R(232, 148, 2, 2, C.yellow); R(230, 150, 1, 3, C.green);
  }

  function tapete(A, r) {
    const R = A.R, P = A.P;
    const x0 = r.x0, y0 = DECKE, w = r.x1 - r.x0, h = BODEN - DECKE;
    R(x0, y0, w, h, r.paper);
    if (r.pattern === 'blumen') {
      for (let y = y0 + 5, k = 0; y < y0 + h - 8; y += 13, k++) {
        for (let x = x0 + (k % 2 ? 9 : 3); x < x0 + w - 3; x += 14) { P(x + 1, y, r.paper2); R(x, y + 1, 3, 1, r.paper2); P(x + 1, y + 2, r.paper2); }
      }
    } else {
      for (let y = y0 + 4, k = 0; y < y0 + h - 6; y += 9, k++) {
        for (let x = x0 + (k % 2 ? 6 : 2); x < x0 + w - 1; x += 9) R(x, y, 2, 2, r.paper2);
      }
    }
    R(x0, BODEN - 3, w, 3, mix(r.paper, C.inkSoft, 0.35));
  }

  function fenster(A, x, y, w, h, gross) {
    const R = A.R, box = A.box;
    box(x, y, w, h, C.glass, C.woodDark);
    R(x + 1, y + 1, w - 2, 1, mix(C.glass, C.white, 0.5));
    R(x + Math.floor(w / 2), y + 1, 1, h - 2, C.woodDark); R(x + 1, y + Math.floor(h / 2), w - 2, 1, C.woodDark);
    R(x - 2, y - 2, w + 4, 2, C.woodDark);
    R(x - 1, y, 3, h + 1, VORHANG); R(x + w - 2, y, 3, h + 1, VORHANG);
    R(x - 1, y, 1, h + 1, VORHANG_L);
    if (gross) {
      A.box(x - 1, y + h, w + 2, 4, C.wood);
      for (let i = 0; i < 4; i++) { A.P(x + 2 + i * 4, y + h - 1, BLUMEN[i]); A.P(x + 2 + i * 4, y + h, C.green); }
    }
  }

  // Bewegter Hintergrund: Rauch aus dem Schornstein, solange ein Kachelofen im Omahaus glimmt
  function rauch(A, S) {
    const objs = S.objects;
    let an = false;
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i];
      if (o.type === NM.kachelofen && o.loc === ORT && o.state.on) { an = true; break; }
    }
    if (!an) return;
    const g = A.g(), R2 = A.R2 || A.R;
    for (let i = 0; i < 3; i++) {
      const ph = (S.time * 0.22 + i / 3) % 1;
      g.globalAlpha = (1 - ph) * 0.55;
      const w = 3 + ph * 4;
      R2(SCHORN + 3 + Math.sin(ph * 6 + i) * 2, GIEBEL + 2 - ph * 30, w, 2 + ph * 2, RAUCH);
    }
    g.globalAlpha = 1;
  }

  // Nachtglas (QA hd): Die Fenster des Ortsbilds zeigen Taghimmel. Nachts liegt darüber das Teilbild
  // ort.grosseltern:omahaus.fenster.nacht (nur Glas, Sterne, Mond; Pivot oben links bei FENSTER_NACHT = NACHT_BOX
  // im Generator), mit 1 − Tageslicht: in der Dämmerung wird das Glas weich dunkel. Nur auf dem fertigen Ortsbild.
  const ORTSBILD = 'ort.' + ORT, GLAS_NACHT = ORTSBILD + '.fenster.nacht';
  const FENSTER_NACHT = [194, 82];
  function fensterNacht(A, S) {
    const dl = PS.Sim.daylight(S.clock), Sp = PS.Sprites;
    if (dl >= 1 || !Sp || !Sp.drawable(ORTSBILD) || !Sp.drawable(GLAS_NACHT)) return;
    const g = A.g();
    g.globalAlpha = 1 - dl;
    A.spr(GLAS_NACHT, FENSTER_NACHT[0], FENSTER_NACHT[1]);
    g.globalAlpha = 1;
  }
  function backdropDyn(A, S, view) {
    rauch(A, S);
    fensterNacht(A, S);
  }

  // Türöffnung bei Nacht (z NIGHT, gleich nach drawNight): Der Kern dunkelt nur die Zimmerrechtecke ab; die Tür
  // zwischen Stube und Kammer (TUER, in keinem Zimmer) blieb hell und leuchtete als Streifen bis zum Boden. Hier
  // bekommt sie dieselbe Abdunklung wie die Zimmer (43-himmel.js drawNight: 0,38 ohne Licht, warm 0,16 mit Licht),
  // gemittelt über die beiden Nachbarzimmer, damit keine Naht bleibt. Die Zimmer selbst bleiben unverändert.
  const NACHT = '#141838';
  function tuerNacht(A, S) {
    const dl = PS.Sim.daylight(S.clock);
    if (dl >= 1) return;
    let aus = 0;
    for (const r of ZIMMER) if (!PS.Sim.roomLit(S, r.id)) aus++;
    const g = A.g(), dark = 1 - dl, w = TUER[1] - TUER[0];
    g.globalAlpha = dark * 0.38 * (aus / ZIMMER.length);
    A.R(TUER[0], DECKE, w, BODEN - DECKE + 3, NACHT);
    if (aus < ZIMMER.length) {
      g.globalAlpha = dark * 0.16 * (1 - aus / ZIMMER.length);
      A.R(TUER[0], DECKE, w, BODEN - DECKE, GLANZ);
    }
    g.globalAlpha = 1;
  }

  // Nachtglanz (zwischen NIGHT und HELD): Laternen und glimmender Ofen bleiben warm
  function glanz(A, S, view) {
    const dl = PS.Sim.daylight(S.clock);
    if (dl >= 0.95) return;
    const L = PS.Loc.get(view.loc);
    if (!L) return;
    const g = A.g(), dark = 1 - dl, objs = S.objects;
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i];
      if (o.held || !o.state.on || (o.loc || PS.Loc.home) !== L.id) continue;
      const fy = L.floorY(o.level);
      // Schein in zwei Stufen um die Lichtquelle (Laternenkopf bzw. Ofentür), dann der helle Kern
      if (o.type === NM.laterne) {
        g.globalAlpha = 0.09 * dark;
        A.R(o.x - 7, fy - 30, 24, 16, GLANZ);
        g.globalAlpha = 0.13 * dark;
        A.R(o.x - 1, fy - 27, 12, 10, GLANZ);
        g.globalAlpha = 1;
        A.R(o.x + 3, fy - 23, 4, 4, '#fff3b0');
      } else if (o.type === NM.kachelofen) {
        g.globalAlpha = 0.07 * dark;
        A.R(o.x - 3, fy - 16, 20, 14, GLANZ);
        g.globalAlpha = 0.12 * dark;
        A.R(o.x + 2, fy - 13, 10, 8, GLANZ);
        g.globalAlpha = 1;
        A.R(o.x + 5, fy - 8, 4, 1, C.orange);
      }
    }
    g.globalAlpha = 1;
  }

  // ---------------------------------------------------------------------------
  const ort = {
    id: ORT, order: 50, group: null,
    // Ortsleiste: Omas Gesicht (Dutt, Brille, Lächeln), damit es sich vom Haus-Symbol von zuhause abhebt.
    // HD: Das Bild icon.grosseltern:omahaus liegt im Blatt; die Oberfläche nimmt für Ortssymbole (Karte) noch
    // keine Frames (Kern-Wunsch), darum bleibt die 7×7-Karte (Vertrag: Symbol 7×7).
    icon: { rows: ['..hhh..', '.hhhhh.', 'hsssssh', 'skkskks', 'sssssss', 'sksssks', '.skkks.'],
      pal: { h: C.greyLight, s: '#f6d0b1', k: C.ink } },
    width: BREITE, fitW: 320,
    levels: [{ floorY: BODEN, ceilY: DECKE, walk: [6, BREITE - 6] }],
    stairs: [],
    rooms: ZIMMER,
    entry: { level: 0, x: 9 },
    hotspots: [{ id: N('tor'), level: 0, x0: 0, x1: 19, y0: 166, y1: BODEN, tags: ['tor', 'eingang'] }],
    outdoor: true, sky: true,
    isOutdoor(x, y) { return x < HL || x > HR || y < DECKE - 5; },
    tapTarget(x, y) { return y >= 96 && y <= BODEN + 8 && x >= 0 && x <= BREITE ? { level: 0, x } : null; },
    ground() { return BODEN; },
    roofLine: dachY,
    backdrop: hintergrund,
    backdropSprite: 'ort.' + ORT,
    backdropDyn,
    ambient: N('garten'),
  };

  // Platzierungen (alle im Omahaus; der Ort gehört nur diesem Pack)
  const at = (name, type, x) => ({ id: N(name), type, loc: ORT, level: 0, x });
  const placements = [
    at('apfelbaum', NM.apfelbaum, 28), at('gartenzwerg', NM.gartenzwerg, 78), at('laterne', NM.laterne, 102),
    at('kachelofen', NM.kachelofen, 128), at('schaukelstuhl', NM.schaukelstuhl, 156), at('strickkorb', NM.strickkorb, 175),
    at('vogeluhr', NM.vogeluhr, 186), at('memorytisch', NM.memorytisch, 196), at('keksdose', NM.keksdose, 224),
    at('stubenlampe', NM.stubenlampe, 177), at('bett', NM.bett, 250), at('waschtisch', NM.waschtisch, 297),
    at('kammerlampe', NM.stubenlampe, 273), at('haengematte', NM.haengematte, 340), at('laterne2', NM.laterne, 384),
  ];

  // ---------------------------------------------------------------------------
  // Töne (03 §4: weich, kurz, Spitze ≤ 0,15 bei Uhr, ≤ 0,25 bei Geräten)
  const sounds = {};
  sounds[N('grand_clock_bird')] = (A, c, d, t, p, v) => {
    A.T(c, d, t, { w: 'triangle', f: 784 * p, a: 0.012, h: 0.07, r: 0.14, v: 0.13 * v, lp: 2400 });
    return A.T(c, d, t + 0.26, { w: 'triangle', f: 622 * p, a: 0.012, h: 0.09, r: 0.2, v: 0.12 * v, lp: 2400 });
  };
  sounds[N('grand_rocking')] = (A, c, d, t, p, v) => {
    A.N(c, d, t, { ft: 'bandpass', f: 520 * p, f2: 360 * p, gl: 0.25, q: 5, a: 0.04, h: 0.06, r: 0.2, v: 0.22 * v });
    return A.T(c, d, t + 0.02, { f: 170 * p, f2: 130 * p, gl: 0.2, a: 0.01, r: 0.18, v: 0.07 * v });
  };
  sounds[N('grand_knit')] = (A, c, d, t, p, v) => {
    let end = t;
    for (let i = 0; i < 3; i++) end = A.T(c, d, t + i * 0.085, { f: 2300 * p, f2: 2000 * p, gl: 0.02, a: 0.002, r: 0.03, v: 0.06 * v });
    return end;
  };
  sounds[N('grand_card')] = (A, c, d, t, p, v) => {
    A.N(c, d, t, { ft: 'highpass', f: 2200 * p, a: 0.003, r: 0.07, v: 0.16 * v });
    return A.T(c, d, t + 0.02, { f: 880 * p, f2: 1180 * p, gl: 0.05, a: 0.003, r: 0.05, v: 0.05 * v });
  };
  const ambients = {};
  ambients[N('garten')] = { day: [['bird', 3], ['leaves', 1]], night: [['cricket', 1]], gap: [5, 12] };

  PS.Packs.addTo(ID, {
    locations: [{ ...ort }], placements, sounds, ambients,
    render: [
      { id: N('tuer_nacht'), z: PS.Z.NIGHT, loc: ORT, draw: tuerNacht },   // Türöffnung wie die Zimmer abdunkeln
      { id: N('glanz'), z: 75, loc: ORT, draw: glanz },   // Laterne und Ofen gibt es nur hier
    ],
    on: {
      // Gartentor antippen: Glöckchen und Funkeln
      hotspotTapped(e) {
        if (!e.hotspot || e.hotspot.id !== N('tor')) return;
        PS.Sim.sfx('ding', { pitch: 1.4, volume: 0.5 });
        PS.Sim.puff(e.S, ORT, 'flower', 10, 170, 3, { spread: 6, vy: -16 });
      },
    },
    api: { dachY },
  });
})(globalThis.PS = globalThis.PS || {});
