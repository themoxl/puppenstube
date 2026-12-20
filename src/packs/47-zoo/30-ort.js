// Pack „Zoo“, Teil 4: Tal und Hochterrasse (760 px, zwei Ebenen), Aufstellung, Nachtschein.
// Kulisse: Hügel und Bäume in der Ferne (hell, ohne Umriss), Kiesweg, Gehegezäune, Akazie, Felsen.
// HD (plan/04 §7, art/ort-zoo.json): backdropSprite 'ort.zoo' (Wiese und Büsche in Themen-Rampen, der Kern färbt sie
// je Jahreszeit um); backdrop bleibt bis H3 als Rückfall. backdropDyn: Schmetterlinge als Bilder (frameTags
// ort.zoo.falter.gelb/.rosa), Glitzern auf dem Badeteich als R2.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'zoo', ORT = 'zoo';
  const N = (k) => ID + ':' + k;
  const BREITE = 760, BODEN = 190, TERRASSE = 98, LINKS = 100, RECHTS = 692;
  const TREPPEN = [
    { id: N('almsteig'), a: { level: 0, x: 104 }, b: { level: 1, x: 150 }, len: 103 },
    { id: N('eissteig'), a: { level: 0, x: 730 }, b: { level: 1, x: 684 }, len: 103 },
  ];
  const landing = (x, y) => x >= LINKS && x <= RECHTS && y < TERRASSE + 6
    ? { level: 1, x: U.clamp(x, LINKS + 5, RECHTS - 5) }
    : { level: 0, x: U.clamp(x, 6, BREITE - 6) };
  const dropRange = (level, w) => level === 1 ? [LINKS, RECHTS - w] : [0, BREITE - w];

  // Farben (fest gemischt); Themenfarben holt die Kulisse über A.theme
  const sh = (c, t) => U.mix(c, C.ink, t || 0.3);
  const KIES = '#eadcc0', KIES_D = sh('#eadcc0', 0.15);
  const ZAUN = C.wood, ZAUN_D = C.woodDark;
  const STEIN = '#cfc3b6', STEIN_D = sh('#cfc3b6', 0.2), FELS = '#c4b8ad', FELS_L = U.mix('#c4b8ad', C.white, 0.3);
  const TEICH = '#9fd6f2', TEICH_L = '#d4f0fb';
  const AKAZIE = '#7fae5a', AKAZIE_D = sh('#7fae5a', 0.2), STAMM = C.woodDark;
  const LICHT = C.lightWarm, LAMPE_AN = '#fff3b0';
  const FALTER = [C.yellow, C.pink];
  const FALTER_F = ['ort.zoo.falter.gelb', 'ort.zoo.falter.rosa'];   // frameTags, 250 ms je Bild (Flügel 4× je Sekunde)

  // Hellere Fassung einer Themenfarbe, zwischengespeichert (kein U.mix je Bild)
  const HELLER = {};
  const heller = (col) => HELLER[col] || (HELLER[col] = U.mix(col, C.white, 0.45));

  // Kulisse (statisch, wird je Ort zwischengespeichert)
  function huegel(A, cx, hw, top, col) {   // gestufter Hügel ohne Umriss
    for (let k = 0; k < 4; k++) {
      const w = Math.round(hw * (0.5 + k * 0.17)) * 2;
      A.R(cx - w / 2, top + k * 3, w, 3, col);
    }
    A.R(cx - hw * 1.2, top + 12, hw * 2.4, BODEN - top - 12, col);
  }
  function baum(A, cx, top, col, stamm) {   // runder Baum in der Ferne
    A.R(cx - 1, top + 10, 2, BODEN - top - 10, stamm);
    A.R(cx - 6, top + 2, 12, 8, col); A.R(cx - 4, top, 8, 12, col);
  }
  function holzzaun(A, x0, x1, hoch) {
    const y = BODEN - hoch;
    for (let x = x0; x <= x1; x += 10) A.R(x, y, 2, hoch, ZAUN_D);
    A.R(x0, y + 2, x1 - x0 + 2, 2, ZAUN);
    A.R(x0, y + Math.round(hoch * 0.6), x1 - x0 + 2, 2, ZAUN);
  }
  function steinmauer(A, x0, x1, hoch) {
    const y = BODEN - hoch;
    A.R(x0, y, x1 - x0, hoch, STEIN);
    A.R(x0, y, x1 - x0, 1, U.mix(STEIN, C.white, 0.3));
    for (let x = x0 + 3; x < x1 - 4; x += 9) { A.R(x, y + 3, 6, 1, STEIN_D); A.R(x + 4, y + 6, 6, 1, STEIN_D); }
  }

  function backdrop(A, S, view) {
    const gras = A.theme('gras', C.grass), grasD = A.theme('grasDunkel', C.grassDark), grasH = A.theme('grasHell', C.grassLight);
    const laub = A.theme('laub', C.green);
    const fern = heller(grasH), fern2 = heller(fern), fernLaub = heller(laub);
    A.R(LINKS, TERRASSE, RECHTS - LINKS, 58, FELS);
    A.R(LINKS, TERRASSE - 15, 194, 15, grasH);
    A.R(294, TERRASSE - 15, 126, 15, KIES);
    A.R(420, TERRASSE - 15, 272, 15, TEICH);
    A.R(LINKS, TERRASSE, RECHTS - LINKS, 6, ZAUN);
    for (const tr of TREPPEN) for (let i = 0; i < 18; i++) {
      A.R(Math.round(U.lerp(tr.b.x, tr.a.x, i / 17)) - 3, TERRASSE + i * 5, 6, 5, ZAUN_D);
    }
    for (const x of [342, 425, 540]) A.box(x, 67, 24, 21, C.yellow);
    // Hügel und Bäume in der Ferne
    huegel(A, 80, 90, 120, fern2); huegel(A, 330, 120, 112, fern2); huegel(A, 620, 110, 118, fern2);
    huegel(A, 200, 90, 134, fern); huegel(A, 520, 100, 130, fern); huegel(A, 740, 60, 138, fern);
    for (let i = 0; i < 9; i++) baum(A, 30 + i * 86 + (i % 3) * 7, 140 + (i % 2) * 6, fernLaub, heller(C.woodDark));
    // Wiese hinten und vorn
    A.R(0, 172, BREITE, 18, grasH);
    A.R(0, BODEN, BREITE, 80, gras);
    A.R(0, BODEN, BREITE, 1, grasD);
    // Kiesweg
    A.R(0, BODEN + 1, BREITE, 4, KIES);
    for (let x = 5; x < BREITE; x += 13) A.P(x, BODEN + 2 + (x % 3), KIES_D);
    for (let x = 9; x < BREITE; x += 29) { A.P(x, BODEN + 8 + (x % 4), grasD); A.P(x + 14, BODEN + 12 - (x % 3), C.pink); A.P(x + 20, BODEN + 10, C.yellow); }
    // Streichelgehege: niedriger Holzzaun, Heuraufe, Stroh
    holzzaun(A, 150, 262, 12);
    A.R(214, 178, 12, 8, U.mix(C.yellow, C.woodLight, 0.4)); A.R(214, 178, 12, 1, C.woodDark);
    A.R(156, BODEN - 2, 100, 2, U.mix(C.yellow, C.woodLight, 0.5));
    // Flamingos: Schilf hinter dem Teich
    for (let x = 266; x < 312; x += 5) A.R(x, 170 + (x % 3) * 2, 1, BODEN - 170 - (x % 3) * 2, grasD);
    // Giraffengehege: hoher Zaun und Schirmakazie
    holzzaun(A, 312, 366, 26);
    A.R(352, 120, 3, 70, STAMM); A.R(347, 132, 6, 2, STAMM); A.R(354, 128, 7, 2, STAMM);
    A.R(330, 116, 46, 6, AKAZIE); A.R(336, 112, 34, 4, AKAZIE); A.R(330, 121, 46, 2, AKAZIE_D);
    // Elefantenanlage: Steinmauer hinten, Badeteich, Fels
    steinmauer(A, 368, 444, 14);
    A.R(392, 182, 46, 6, TEICH); A.R(394, 182, 42, 1, TEICH_L);
    A.R(370, 168, 20, 16, FELS); A.R(372, 166, 14, 2, FELS); A.R(371, 168, 18, 1, FELS_L);
    // Hinter Robben und Pinguinen: blaue Wand mit Wellenband (Wasserwelt)
    A.R(494, 170, 150, 20, '#d6ecf6'); A.R(494, 170, 150, 1, '#bfe0f0');
    for (let x = 498; x < 640; x += 12) A.R(x, 175 + (x % 2), 6, 1, '#bfe0f0');
    // Affen: Felsen
    A.R(648, 176, 16, 14, FELS); A.R(650, 174, 10, 2, FELS); A.R(649, 176, 14, 1, FELS_L);
    A.R(684, 180, 10, 10, FELS);
    // Büsche
    A.R(102, 182, 12, 8, grasD); A.R(104, 180, 8, 2, grasD);
    A.R(452, 181, 8, 9, grasD); A.R(746, 180, 12, 10, grasD); A.R(748, 178, 8, 2, grasD);
  }

  // Bewegt: zwei Schmetterlinge (nur tagsüber) und Glitzern auf dem Badeteich (langsamer als 2 Hz). Falter als Bild
  // (Pivot = Körperpunkt, Phase i · 250 ms wie bisher Math.floor(t·4 + i)), ohne Bild wie bisher aus Rechtecken.
  function backdropDyn(A, S) {
    const t = S.time, Sp = PS.Sprites;
    for (let i = 0; i < 2 && PS.Cal.daylight(S) > 0.4; i++) {
      const x = Math.round(200 + i * 300 + Math.sin(t * 0.4 + i * 2) * 50);
      const y = Math.round(150 + Math.sin(t * 0.9 + i) * 10);
      const name = Sp ? Sp.anim(FALTER_F[i], t + i * 0.25) : null;
      if (name && Sp.drawable(name) && A.spr(name, x, y)) continue;
      const f = Math.floor(t * 4 + i) % 2;
      A.R(x - 1, y - f, 1, 1 + f, FALTER[i]); A.R(x + 1, y - f, 1, 1 + f, FALTER[i]); A.P(x, y, C.inkSoft);
    }
    A.R2(400 + (Math.floor(t * 1.5) % 4) * 8, 184, 4, 1, TEICH_L);
    // Versetzte Lichtreflexe lassen den Bach zum Badeplatz hinunterlaufen.
    for (let i = 0; i < 6; i++) A.R2(455 + 4*i, 35 + (Math.floor(44*t) + i*17)%43, 1, 5 + i%3, TEICH_L);
  }

  // Nachtschein: Laternen und Kioskfenster
  function glanz(A, S, view) {
    const dark = 1 - PS.Cal.daylight(S);
    if (dark < 0.05) return;
    const g = A.g();
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.held || o.loc !== ORT) continue;
      if (o.type === N('laterne') && o.state.on) {
        const r = PS.Loc.of(o).objRect(o), x = Math.round(r.x), y = Math.round(r.y);
        g.globalAlpha = 0.18 * dark;
        A.R(x - 7, y - 4, 24, 16, LICHT);
        A.R(x - 3, r.y + r.h - 2, 16, 3, LICHT);
        g.globalAlpha = 1;
        A.R(x + 2, y + 2, 6, 6, LAMPE_AN);
      } else if (o.type === N('kiosk')) {
        const r = PS.Loc.of(o).objRect(o), x = Math.round(r.x), y = Math.round(r.y);
        g.globalAlpha = 0.5 * dark;
        A.R(x + 4, y + 17, 18, 5, LICHT);
        g.globalAlpha = 0.12 * dark;
        A.R(x - 2, y + 12, 36, 20, LICHT);
        g.globalAlpha = 1;
      }
    }
  }

  // Aufstellung (der Ort gehört genau diesem Pack)
  const P = (kurz, typ, x) => ({ id: N(kurz), type: N(typ), loc: ORT, level: 0, x });
  const placements = [
    P('tor', 'tor', 4),
    P('karte', 'karte', 40),
    P('kiosk', 'kiosk', 70),
    P('bank1', 'bank', 108),
    P('laterne1', 'laterne', 138),
    P('futterautomat', 'futterautomat', 154),
    P('ziege1', 'ziege', 172), P('ziege2', 'ziege', 198),
    P('kaninchen1', 'kaninchen', 226), P('kaninchen2', 'kaninchen', 244),
    P('flamingos', 'flamingos', 268),
    P('giraffe', 'giraffe', 324),
    P('elefant', 'elefant', 380),
    P('laterne2', 'laterne', 446),
    P('pflegerhaus', 'pflegerhaus', 462),
    P('robben', 'robben', 498),
    P('bank2', 'bank', 560),
    P('pinguine', 'pinguine', 592),
    P('affen', 'affen', 646),
    P('schildkroeten', 'schildkroeten', 694),
    P('laterne3', 'laterne', 734),
    // kein Wegweiser im Garten (Belegungsplan Teil 2, 01 §4): den gibt es nur aus der Kiste
  ];

  // Zusätzliche Tiere sind echte Weltobjekte mit eigenen Plätzen, Hunger und Kunststücken.
  // Für das Nachrüsten alter Stände müssen keine Tiere auf dem Talweg umziehen.
  const oben = (id, type, x) => ({ ...P(id, type, x), level: 1 });
  const berge = [
    oben('panorama', 'karte', 108), oben('almfutter', 'futterautomat', 164),
    oben('almziege', 'ziege', 198), oben('almziege2', 'ziege', 238), oben('almhase', 'kaninchen', 276),
    oben('akazie1', 'giraffe', 308), oben('akazie2', 'giraffe', 378),
    oben('wasserfall', 'elefant', 472), oben('eisinsel', 'pinguine', 580),
    oben('felsinsel', 'schildkroeten', 640),
  ];

  // Die Schalen liegen oberhalb des Wegs zwischen den Tieren, frei von deren Trefferflächen.
  // Antippen genügt auch ohne ausgewählte Figur. Die Sättigung folgt derselben Regel wie beim Pflegen.
  const schalen = [
    { x: 354, tiere: [N('akazie1'), N('akazie2')] },
    { x: 437, tiere: [N('wasserfall')], dusche: true },
    { x: 552, tiere: [N('eisinsel')] },
  ];
  function tierpflege(e) {
    if (e.handled || e.loc !== ORT || e.y < 60 || e.y > 93) return;
    const schale = schalen.find(v => Math.abs(e.x - v.x) <= 16);
    if (!schale) return;
    const S = e.S, api = PS.Packs.api(ID);
    for (const id of schale.tiere) {
      const o = PS.Sim.findObj(S, id);
      if (!o || o.held || o.loc !== ORT || o.level !== 1) continue;
      e.handled = true;
      if (schale.dusche) {
        o.state.trick = Math.max(o.state.trick || 0, 3);
        PS.Sim.sfx(N('water_spray'), { at: o });
        PS.Sim.puff(S, ORT, 'bubble', schale.x, 70, 8, { spread: 10, vy: -22, g: 38, life: 1.2 });
      } else {
        api.fuettern(S, null, o);
        PS.Sim.puff(S, ORT, api.TIERE[o.type], schale.x, 70, 4,
          { spread: 4, vx: (o.x - schale.x) * 0.8, vy: -34, g: 70, life: 1.2 });
      }
    }
  }

  // Heimplätze setzen, Farben und Blickrichtungen mischen (newGame / added)
  function zooStart(S) {
    for (const o of S.objects) {
      if (!o.id || o.id.indexOf(ID + ':') !== 0 || !o.state) continue;
      if (typeof o.state.hx === 'number' && o.state.hx < 0) o.state.hx = o.x;
      if (o.id === N('ziege2') || o.id === N('kaninchen2') || o.id === N('almziege2')) { o.state.variant = 1; o.state.dir = -1; }
    }
  }

  PS.Packs.addTo(ID, {
    // Ort (02 §4.12); als Literal, damit build.py --budget ihn als Ort erkennt (Grenze 130 KB)
    locations: [{
      id: ORT, order: 47, group: null,
      icon: PS.Packs.def(ID).icons[N('giraffe')],
      width: BREITE, fitW: 352, focusX: 100,   // Tor, Tierkarte und Streichelhof zuerst
      levels: [{ floorY: BODEN, ceilY: null, walk: [6, BREITE - 6] },
        { floorY: TERRASSE, ceilY: null, walk: [LINKS + 5, RECHTS - 5] }],
      stairs: TREPPEN, rooms: [], hotspots: [],
      entry: { level: 0, x: 22 },
      outdoor: true, sky: true,
      isOutdoor() { return true; },
      landing,
      tapTarget(x, y) { return y >= 110 || (x >= LINKS && x <= RECHTS && y >= 34) ? landing(x, y) : null; },
      dropRange,
      placeX(level, x, w) { const r = dropRange(level, w); return U.clamp(Math.round(x), r[0], r[1]); },
      ground() { return BODEN; },
      roofLine: null,
      backdropSprite: 'ort.zoo', backdrop, backdropDyn,
      ambient: N('zoo'),
    }],
    placements: placements.concat(berge),
    on: { worldTapped: tierpflege },
    render: [{ id: N('glanz'), z: 75, loc: ORT, draw: glanz }],
    newGame: zooStart, added: zooStart,
    loaded(S) {
      if (PS.Sim.findObj(S, N('panorama'))) return;
      for (const p of berge) if (!PS.Sim.findObj(S, p.id)) PS.World.addObject(S, p);
      zooStart(S);
    },
  });
})(globalThis.PS = globalThis.PS || {});
