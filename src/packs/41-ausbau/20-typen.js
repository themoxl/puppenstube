// Pack ausbau – Objekttypen (02 §4.2/4.8): Portale (Klappleiter, Dachluke, Kellertür, Kellertreppe, Glastüren),
// Baustelle, neue Möbel (Hochbett, Etagenbett, Hängesessel, Sitzsack, Werkbank, Vorratsregal, Gerümpelkiste,
// Glühbirne, Kübelpflanze), Fenster und das Vogelhaus (Ding, Hand-Ding mit Wert). Zeichnen nur mit R/P/box auf
// ganzen Pixeln, Farben aus PS.C bzw. gemischt, Licht von links oben, höchstens ~45 Rechtecke je Ding.
// Jedes Ding hat ein tap mit Bild und Ton; Möbel mit use erfüllen Bedürfnisse über use.ads (kern:objekt).
// HD (plan/04 §5.4, H2 Teil 2): Jeder Typ hat sprite (Name oder Funktion (o, S, night) → Frame aus art/ausbau.json).
// Die Funktionen rechnen dieselben Zustände wie draw (Wackeln, Pendeln, Baggerarm über S.time) und wählen den
// passenden Frame direkt, ohne Zufall und ohne PS.Sprites. draw bleibt bis H3 als Rückfall (Mischbetrieb).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box, R2 = A.R2;
  const DEF = PS.Packs.def('ausbau'), API = DEF.api, I = API._intern;
  const ID = I.ID;
  const T = (n) => ID + ':' + n;
  const GEHER = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const GROSS = ['kind', 'teen', 'erwachsen', 'senior'];

  // Farben (einmal gemischt, nicht je Bild)
  const HOLZ = C.wood, HOLZ_D = C.woodDark, HOLZ_L = C.woodLight;
  const TUER = '#b8794a', TUER_D = U.mix(TUER, C.ink, 0.3), TUER_L = U.mix(TUER, C.white, 0.3);
  const WARM = C.lightWarm, WARM_D = U.mix(C.lightWarm, C.orange, 0.35);
  const KISTE = '#a87448', KISTE_D = U.mix(KISTE, C.ink, 0.3), KISTE_L = U.mix(KISTE, C.white, 0.3);
  const STAUB = U.mix(C.stone, C.white, 0.45);
  const KORB = '#d9a35f', KORB_D = U.mix(KORB, C.ink, 0.3), KORB_L = U.mix(KORB, C.white, 0.35);
  const SACK = [C.pink, C.teal, C.purple, C.orange];
  const SACK_D = SACK.map((c) => U.mix(c, C.ink, 0.3)), SACK_L = SACK.map((c) => U.mix(c, C.white, 0.35));
  const SAND = '#e8c77f', SAND_L = U.mix(SAND, C.white, 0.4);
  const ZIEGEL = '#d9785b', ZIEGEL_D = U.mix(ZIEGEL, C.ink, 0.3);
  const LOCHWAND = U.mix(C.woodLight, C.white, 0.45);
  const REGAL = U.mix(C.woodLight, C.white, 0.3);
  const FUELLUNG = [C.red, C.orange, C.yellow, C.purple, C.pink, C.green];
  const DECKEL = [C.red, C.blue, C.green];
  const BIRNE_AN = '#fff3b0', BIRNE_AUS = '#ece4d4';
  const TERRA = '#e09a6b', TERRA_D = U.mix(TERRA, C.ink, 0.25);
  const DECKE_O = '#b99be6', SEIL = U.mix(C.woodDark, C.white, 0.2);
  const BUNT = C.pink, BUNT_D = U.mix(C.pink, C.ink, 0.3);
  const ARM = [0, -2, -1];   // Baggerarm je Takt

  const floorOf = (o, fallback) => (o ? I.floorOf(o) : fallback);
  const offen = (s) => s.open > 0;

  // HD-Frames (einmal gebildet, im Bild nur nachschlagen). wk wie im alten draw: round(sin(t·f)·Stärke) ∈ {−1, 0, 1};
  // die Animations-Frames .0–.3 sind [0, +1, 0, −1] (Tags im Blatt), also +1 → .1, −1 → .3, sonst Ruhe.
  const BILD = {
    leiterZu: T('dachleiter.zu'), leiterAuf: T('dachleiter.offen'),
    luke: T('dachluke'), lukeWk: [T('dachluke.offen.0'), T('dachluke.offen.1'), T('dachluke.offen.3')],
    treppe: T('kellertreppe'),
    bau: T('baustelle'), bauNacht: T('baustelle.nacht'),
    bauReihe: [1, 2, 3].map((r) => [0, 1, 2].map((ph) => T('baustelle.bau' + r + '.' + ph))),
    kisteZu: T('geruempelkiste.zu'), kisteAuf: T('geruempelkiste.offen'),
    bank: T('werkbank'), bankHammer: [T('werkbank.offen.0'), T('werkbank.offen.1')], bankVogel: T('werkbank.benutzt'),
    hochbett: T('hochbett'), etagenbett: T('etagenbett'),
    sessel: T('haengesessel'), sesselAus: [0, 1, 2, 5, 6].map((n) => T('haengesessel.schaukeln.' + n)),
    seil: T('haengesessel.seil'),
    sack: [0, 1, 2, 3].map((v) => T('sitzsack.v' + v)), sackPlatt: [0, 1, 2, 3].map((v) => T('sitzsack.v' + v + '.benutzt')),
    regal: T('vorratsregal'), regalWk: [T('vorratsregal.offen.0'), T('vorratsregal.offen.3'), T('vorratsregal.offen.1')],
    birneAn: T('gluehbirne.an'), birneAus: T('gluehbirne.aus'),
    rund: [[T('rundfenster'), T('rundfenster.nacht')], [T('rundfenster.offen'), T('rundfenster.offen.nacht')]],
    kfenster: T('kellerfenster'), kfensterNacht: T('kellerfenster.nacht'),
    kfensterWk: [T('kellerfenster.wackeln.0'), T('kellerfenster.wackeln.1'), T('kellerfenster.wackeln.3')],
    pflanze: T('kuebelpflanze'), vogel: T('vogelhaus'), vogelAuf: T('vogelhaus.offen'),
  };
  const LEITER_LANG = 64;   // ausbau:dachleiter.offen: 128 HD-px hoch, Pivot (6, 40) = (x, y + h)
  // Frame zu wk ∈ {−1, 0, 1} aus einer Liste [Ruhe, +1, −1]
  const nachWk = (list, wk) => (wk > 0 ? list[1] : wk < 0 ? list[2] : list[0]);
  // Türen: <typ>.zu (nachts .zu.nacht mit Nachtglas), <typ>.offen (warmes Licht, gleich bei Tag und Nacht)
  const tuerBild = (typ) => {
    const zu = T(typ + '.zu'), zuNacht = T(typ + '.zu.nacht'), auf = T(typ + '.offen');
    return (o, S, night) => (offen(o.state) ? auf : night ? zuNacht : zu);
  };

  // ---------------------------------------------------------------------------
  // Türen: Keller (Holz, Bullauge), Glas (weißer Rahmen), bunt (zweites Kinderzimmer); Garten mit Vordach
  function tuer(x, y, w, h, s, night, art, vordach) {
    x = Math.round(x); y = Math.round(y);
    const rahmen = art === 'keller' ? TUER_D : art === 'bunt' ? BUNT_D : C.greyLight;
    const blatt = art === 'keller' ? TUER : art === 'bunt' ? BUNT : C.white;
    const glas = night ? C.glassNight : C.glass;
    R(x - 1, y - 1, w + 2, h + 1, C.ink);
    R(x, y, w, h, rahmen);
    if (vordach) { R(x - 3, y - 3, w + 6, 2, C.roof); R(x - 3, y - 1, w + 6, 1, C.roofDark); }
    if (offen(s)) {   // offen: warmes Licht von drinnen, Türblatt zur Seite
      R(x + 1, y + 1, w - 2, h - 1, WARM);
      R(x + 2, y + h - 5, w - 4, 2, WARM_D);
      R(x + w - 3, y + 1, 3, h - 1, blatt);
      R(x + w - 3, y + 1, 1, h - 1, C.ink);
      return;
    }
    R(x + 1, y + 1, w - 2, h - 1, blatt);
    R(x + 1, y + 1, 1, h - 1, art === 'keller' ? TUER_L : C.white);
    if (art === 'keller') {
      R(x + 5, y + 1, 1, h - 1, TUER_D); R(x + 9, y + 1, 1, h - 1, TUER_D);
      R(x + 5, y + 4, 4, 6, C.ink); R(x + 4, y + 5, 6, 4, C.ink); R(x + 5, y + 5, 4, 4, glas);
      P(x + 5, y + 5, C.white);
    } else {
      R(x + 3, y + 3, w - 6, h - 9, glas);
      R(x + Math.floor(w / 2), y + 3, 1, h - 9, blatt);
      R(x + 3, y + 12, w - 6, 1, blatt);
      if (art === 'bunt') { P(x + 5, y + 7, C.yellow); P(x + 4, y + 8, C.yellow); P(x + 6, y + 8, C.yellow); P(x + 5, y + 9, C.yellow); }
      else if (!night) { P(x + 4, y + 4, C.white); P(x + 5, y + 5, C.white); }
    }
    P(x + w - 3, y + Math.floor(h / 2) + 2, C.yellow);
  }
  function tuerTap(S, o) {
    o.state.open = 1.6;
    I.ton(S, 'door', o, { pitch: o.type === T('kellertuer') ? 1.05 : 1.3, volume: 0.6 });
    I.effekt(S, o, 'sparkle', 3, { spread: 5, color: WARM });
  }
  const tuerTyp = (typ, art, vordach, portal, extra) => Object.assign({
    w: 14, h: art === 'keller' ? 28 : 32, movable: false, layer: PS.LAYER.BACK, place: 'beides', tags: ['tuer', 'portal'],
    portal, tap: tuerTap,
    sprite: tuerBild(typ),
    draw(x, y, w, h, s, S, o, night) { tuer(x, y, w, h, s, night, art, vordach); },
  }, extra || {});

  // ---------------------------------------------------------------------------
  const types = {};

  // Klappleiter an der Decke im Treppenhaus: Klappe auf/zu, offen reicht die Leiter bis zum Boden
  types[T('dachleiter')] = {
    w: 12, h: 20, ceiling: true, movable: false, place: 'innen', tags: ['leiter', 'portal'],
    portal: { to: I.DACH, arriveAt: T('dachluke'), dur: 0.8 },
    sprite(o) { const s = o.state; return s.on || offen(s) ? BILD.leiterAuf : BILD.leiterZu; },
    // Das Bild der offenen Leiter ist 64 logisch lang (Treppenhaus Ebene 1: Decke 56 → Boden 120). Liegt der Boden
    // tiefer (andere Hausform), verlängert der Code die Holme bis zum Boden (Halbpixel, höchstens 8 Rechtecke).
    overlay(x, y, w, h, s, S, o) {
      if (!(s.on || offen(s)) || !o) return;
      const ende = y + LEITER_LANG, unten = floorOf(o, ende);
      if (unten - ende < 1) return;
      R2(x + 1, ende, 2, unten - ende, HOLZ_D); R2(x + w - 3, ende, 2, unten - ende, HOLZ_D);
      for (let yy = ende + 4, n = 0; yy < unten - 1 && n < 6; yy += 6, n++) R2(x + 3, yy, w - 6, 1, HOLZ);
    },
    draw(x, y, w, h, s, S, o) {
      x = Math.round(x); y = Math.round(y);
      R(x - 1, y, w + 2, 3, C.ink);
      R(x, y, w, 2, HOLZ_D);
      if (s.on || offen(s)) {
        const unten = Math.max(y + h, floorOf(o, y + h + 40));
        R(x - 3, y + 2, 2, 12, HOLZ); R(x - 3, y + 2, 1, 12, HOLZ_L);
        R(x + 1, y + 2, 2, unten - y - 2, HOLZ_D);
        R(x + w - 3, y + 2, 2, unten - y - 2, HOLZ_D);
        for (let yy = y + 6; yy < unten - 1; yy += 6) R(x + 3, yy, w - 6, 1, HOLZ);
        R(x + 1, y + 2, w - 2, 1, WARM);
      } else {
        R(x, y + 2, w, 2, HOLZ);
        R(x, y + 2, w, 1, HOLZ_L);
        R(x + 6, y + 4, 1, h - 8, SEIL);   // Zugschnur mit Griff
        R(x + 4, y + h - 4, 5, 3, C.ink); R(x + 5, y + h - 3, 3, 2, C.yellow);
      }
    },
    tap(S, o) {
      o.state.on = !o.state.on;
      I.ton(S, I.T_LUKE, o);
      if (o.state.on) I.effekt(S, o, ID + ':staub', 3, { spread: 4, vy: 10, g: 40, life: 1 });
    },
  };

  // Dachluke im Dachboden: Leiter schaut aus dem Boden, Deckel lehnt daneben
  types[T('dachluke')] = {
    w: 16, h: 10, movable: false, layer: PS.LAYER.BACK, place: 'innen', tags: ['leiter', 'portal'],
    portal: { to: 'zuhause', arriveAt: T('dachleiter'), dur: 0.8 },
    sprite(o, S) { return offen(o.state) ? nachWk(BILD.lukeWk, Math.round(Math.sin(S.time * 20))) : BILD.luke; },
    draw(x, y, w, h, s, S) {
      x = Math.round(x); y = Math.round(y);
      const wk = offen(s) ? Math.round(Math.sin(S.time * 20)) : 0;
      R(x, y + h - 1, w - 3, 2, C.ink);
      R(x + 2, y, 2, h, HOLZ_D); R(x + 9, y, 2, h, HOLZ_D);
      R(x + 4, y + 3, 5, 1, HOLZ); R(x + 4, y + 7, 5, 1, HOLZ);
      P(x + 2, y - 1, HOLZ_L); P(x + 9, y - 1, HOLZ_L);
      R(x + w - 3 + wk, y - 4, 4, h + 4, C.ink); R(x + w - 2 + wk, y - 3, 2, h + 2, HOLZ);
    },
    tap(S, o) { o.state.open = 1.6; I.ton(S, I.T_LUKE, o); I.effekt(S, o, ID + ':staub', 3, { spread: 6, vy: -16, life: 1 }); },
  };

  types[T('kellertuer')] = tuerTyp('kellertuer', 'keller', false, { to: I.KELLER, arriveAt: T('kellertreppe'), dur: 0.8 }, { place: 'innen' });

  // Kellertreppe: Stufen hinauf zu einer hellen Tür
  types[T('kellertreppe')] = {
    w: 24, h: 34, movable: false, layer: PS.LAYER.BACK, place: 'innen', tags: ['treppe', 'portal'],
    portal: { to: 'zuhause', arriveAt: T('kellertuer'), dur: 0.8 },
    sprite: BILD.treppe,
    draw(x, y, w, h) {
      x = Math.round(x); y = Math.round(y);
      R(x, y, 9, 13, C.ink); R(x + 1, y + 1, 7, 12, WARM);
      for (let i = 0; i < 6; i++) {
        const sx = x + w - 6 - i * 3, sy = y + h - 4 - i * 4;
        R(sx, sy, 6, y + h - sy, i % 2 ? HOLZ : HOLZ_L);
        R(sx, sy, 6, 1, HOLZ_D);
      }
      for (let i = 0; i < 8; i++) P(x + w - 2 - i * 2, y + h - 14 - i * 2, HOLZ_D);
    },
    tap(S, o) { o.state.wiggle = 0.8; I.ton(S, I.T_LEITER, o); },
  };

  // Baustelle: Schild mit Helm, gelber Bagger, Sandhaufen. Antippen: Bauarbeiten (oder Wunschzettel)
  types[I.BAUSTELLE] = {
    w: 24, h: 20, movable: true, layer: PS.LAYER.SMALL, place: 'aussen', tags: ['baustelle'],
    catalog: { group: 'garten', order: 95, price: 0 },
    // Bauen: ceil(bau·3) Ziegelreihen, Baggerarm im Takt floor(t·3) % 3 (Frames bau<r>.<takt>, nur Tagglas)
    sprite(o, S, night) {
      const b = o.state.bau || 0;
      if (!(b > 0)) return night ? BILD.bauNacht : BILD.bau;
      const r = Math.min(3, Math.max(1, Math.ceil(b * 3)));
      return BILD.bauReihe[r - 1][Math.floor(S.time * 3) % 3];
    },
    // nachts beim Bauen: Kabinenfenster als Nachtglas (Bild: Scheibe 6×7 HD-px bei (20, 13), Pivot (2, 40))
    overlay(x, y, w, h, s, S, o, night) {
      if (night && s.bau > 0) R2(x + 9, y + 6.5, 3, 3.5, C.glassNight);
      if (!(s.bau > 0) || !PS.Packs.has('wohnraum')) return;
      // Vorhandener freundlicher HD-Handwerker des Baustellen-Packs, wenn dessen Bilder aktiv sind.
      const frame = 'baustelle:bauarbeiter.v1' + (Math.floor(s.bau * 12) % 2 ? '.hau' : '');
      if (PS.Sprites && PS.Sprites.drawable(frame)) A.spr(frame, x + w + 2, y + h);
    },
    draw(x, y, w, h, s, S, o, night) {
      x = Math.round(x); y = Math.round(y);
      const b = s.bau || 0, ph = b > 0 ? Math.floor(S.time * 3) % 3 : 0, by = y + h;
      // Ziegel wachsen beim Bauen
      for (let r = 0; r < Math.ceil(b * 3); r++) { R(x + 13, by - 3 - r * 3, 10, 3, ZIEGEL_D); R(x + 14, by - 3 - r * 3, 8, 2, ZIEGEL); }
      // Schild auf Pfosten
      R(x + 18, y + 8, 2, h - 8, HOLZ_D);
      box(x + 13, y, 11, 9, C.yellow);
      R(x + 14, y + 7, 9, 1, C.orange);
      R(x + 16, y + 2, 5, 2, C.orange); R(x + 15, y + 4, 7, 1, C.orange);
      // Sandhaufen
      R(x - 1, by - 3, 10, 3, SAND); R(x + 1, by - 5, 6, 2, SAND); P(x + 3, by - 6, SAND_L);
      // Bagger
      R(x + 3, by - 3, 11, 3, C.greyDark); P(x + 5, by - 2, C.grey); P(x + 11, by - 2, C.grey);
      box(x + 4, by - 9, 9, 6, C.yellow);
      box(x + 8, by - 14, 5, 6, C.yellow);
      R(x + 9, by - 13, 3, 3, night ? C.glassNight : C.glass);
      const ay = by - 13 + ARM[ph];
      R(x + 1, ay, 4, 2, C.orange);
      R(x - 1, ay + 1, 3, 3, C.greyDark);
      R(x + 5, by - 9, 1, 1, C.ink);
    },
    tap(S, o) {
      const wohnraum = PS.Packs.api('wohnraum');
      if (wohnraum && wohnraum.bauPanel(S, o)) return;
      const r = API.bauen(S, 0, o);
      if (r === true) return;
      o.state.wiggle = 1;
      if (r === 'wunsch') { I.ton(S, 'pop', o); I.effekt(S, o, 'sparkle', 4, { spread: 8, color: C.yellow }); }
      else I.ton(S, 'tap', o);
    },
  };

  // Türen in den Anbau (Garten) und zurück (im Anbau)
  types[T('anbautuer')] = tuerTyp('anbautuer', 'glas', true, { to: I.ANBAU, arriveAt: T('glastuer'), dur: 0.8 }, { movable: true, place: 'aussen' });
  types[T('anbautuer2')] = tuerTyp('anbautuer2', 'bunt', true, { to: I.KINDER, arriveAt: T('glastuer2'), dur: 0.8 }, { movable: true, place: 'aussen' });
  types[T('glastuer')] = tuerTyp('glastuer', 'glas', false, { to: 'zuhause', arriveAt: T('anbautuer'), dur: 0.8 });
  types[T('glastuer2')] = tuerTyp('glastuer2', 'bunt', false, { to: 'zuhause', arriveAt: T('anbautuer2'), dur: 0.8 });

  // Gerümpelkiste: staubige Truhe mit Überraschungen
  types[T('geruempelkiste')] = {
    w: 18, h: 12, movable: true, layer: PS.LAYER.FURN, place: 'innen', tags: ['spielzeug', 'truhe'],
    catalog: { group: 'spielzeug', order: 60, price: 5 },
    sprite(o) { return offen(o.state) ? BILD.kisteAuf : BILD.kisteZu; },
    draw(x, y, w, h, s) {
      x = Math.round(x); y = Math.round(y);
      box(x, y + 4, w, h - 4, KISTE);
      R(x + 1, y + 5, w - 2, 1, KISTE_L);
      R(x + 4, y + 4, 2, h - 4, C.greyDark); R(x + w - 6, y + 4, 2, h - 4, C.greyDark);
      R(x + 8, y + 6, 2, 3, C.yellow);
      if (offen(s)) {
        R(x + 1, y + 3, w - 2, 2, KISTE_D);
        R(x + 5, y + 1, 3, 3, C.pink); R(x + 10, y + 2, 3, 2, C.blue); P(x + 13, y + 1, C.yellow);
        box(x - 2, y - 5, 4, 9, KISTE);
      } else {
        box(x, y + 1, w, 4, KISTE);
        R(x + 1, y, w - 2, 1, C.ink);
        R(x + 1, y + 2, w - 2, 1, KISTE_L);
        P(x + 3, y + 2, STAUB); P(x + 12, y + 3, STAUB);
      }
      P(x + 15, y + 8, STAUB); P(x + 2, y + 9, STAUB);
      R(x + 1, y + h, 2, 1, C.ink); R(x + w - 3, y + h, 2, 1, C.ink);
    },
    tap(S, o) { API.fund(S, o, null); },
    use: {
      ads: { fun: 12 }, dur: 5, pose: 'play', slots: [9], stages: GEHER, sfx: I.T_KISTE,
      start(S, c, o) { o.state.open = 1.6; },
      end(S, c, o, interrupted) { if (!interrupted) API.fund(S, o, c); },
    },
  };

  // Werkbank mit Werkzeugwand: hämmern übt Basteln, am Ende steht ein Vogelhaus da
  types[T('werkbank')] = {
    w: 24, h: 18, movable: true, layer: PS.LAYER.FURN, place: 'innen', tags: ['werkbank', 'basteln', 'skill:basteln'],
    skill: 'basteln', catalog: { group: 'basteln', order: 20, price: 8 },
    // Wer hämmert, baut ein Vogelhaus (benutzt); sonst hebt Antippen den Hammer im Takt floor(t·6) % 2.
    // (Das alte draw zeigte beides zugleich; Bilder gibt es je einzeln, der Bau geht vor.)
    sprite(o, S) {
      if (o.occ && o.occ[0]) return BILD.bankVogel;
      return offen(o.state) ? BILD.bankHammer[Math.floor(S.time * 6) % 2] : BILD.bank;
    },
    draw(x, y, w, h, s, S, o) {
      x = Math.round(x); y = Math.round(y);
      R(x + 2, y, w - 4, 7, LOCHWAND);
      R(x + 2, y, w - 4, 1, HOLZ_L);
      R(x + 4, y + 2, 6, 2, C.greyLight); R(x + 3, y + 1, 2, 4, HOLZ);           // Säge
      R(x + 13, y + 1, 1, 5, C.greyDark); P(x + 12, y + 1, C.greyDark); P(x + 14, y + 1, C.greyDark);   // Schlüssel
      R(x + 18, y + 1, 1, 3, C.red); R(x + 18, y + 4, 1, 2, C.greyDark);         // Schraubenzieher
      box(x, y + 7, w, 4, HOLZ);
      R(x + 1, y + 8, w - 2, 1, HOLZ_L);
      R(x + 2, y + 11, 2, h - 11, HOLZ_D); R(x + w - 4, y + 11, 2, h - 11, HOLZ_D);
      R(x + 2, y + 14, w - 4, 2, HOLZ_D);
      R(x + 6, y + 12, 5, 2, C.red);
      const auf = offen(s) ? Math.floor(S.time * 6) % 2 : 0;
      R(x + 14, y + 6 - auf * 2, 5, 1, HOLZ_D); R(x + 18, y + 4 - auf * 2, 2, 3, C.greyDark);
      if (o && o.occ && o.occ[0]) { R(x + 5, y + 4, 5, 3, HOLZ_L); R(x + 4, y + 3, 7, 1, C.red); P(x + 7, y + 5, C.ink); }
    },
    tap(S, o) {
      o.state.open = 1.2;
      I.ton(S, I.T_HAMMER, o);
      I.effekt(S, o, ID + ':span', 3, { spread: 4, vy: -24, g: 120, life: 0.9, floor: I.floorOf(o) - 1 });
    },
    use: {
      ads: { fun: 10 }, dur: 8, pose: I.HAEMMERN, slots: [12], stages: GROSS, sfx: I.T_HAMMER,
      end(S, c, o, interrupted) { if (!interrupted) API.vogelhaus(S, o, c); },
    },
  };

  // Hochbett: oben schlafen, unten eine Kuschelecke mit Lichterkette
  types[T('hochbett')] = {
    w: 32, h: 34, movable: true, layer: PS.LAYER.TALL, place: 'innen', tags: ['bett', 'schlafen'],
    catalog: { group: 'schlafen', order: 40, price: 12 },
    sprite: BILD.hochbett,
    draw(x, y, w, h) {
      x = Math.round(x); y = Math.round(y);
      R(x, y, 3, h, HOLZ_D); R(x + 1, y, 1, h, HOLZ_L);
      R(x + w - 3, y, 3, h, HOLZ_D); R(x + w - 2, y, 1, h, HOLZ_L);
      box(x, y + 11, w, 4, HOLZ);
      R(x + 3, y + 8, w - 6, 3, C.white);
      R(x + 4, y + 6, 6, 3, C.white); R(x + 4, y + 6, 6, 1, C.greyLight);
      R(x + 11, y + 7, w - 14, 4, DECKE_O);
      for (let i = x + 13; i < x + w - 4; i += 5) P(i, y + 8, C.white);
      R(x + 3, y + 3, w - 14, 2, HOLZ); R(x + 8, y + 5, 1, 2, HOLZ_D); R(x + 14, y + 5, 1, 2, HOLZ_D);
      for (let yy = y + 17; yy < y + h; yy += 4) R(x + w - 10, yy, 6, 1, HOLZ);
      R(x + w - 10, y + 15, 1, h - 15, HOLZ_D); R(x + w - 5, y + 15, 1, h - 15, HOLZ_D);
      R(x + 4, y + h - 4, 11, 4, C.teal); R(x + 4, y + h - 4, 11, 1, U.mix(C.teal, C.white, 0.35));
      P(x + 5, y + 17, C.yellow); P(x + 9, y + 18, C.pink); P(x + 13, y + 17, C.yellow); P(x + 17, y + 18, C.teal);
    },
    tap(S, o) { o.state.wiggle = 1; I.ton(S, I.T_LEITER, o); },
    use: { ads: { energy: 7 }, dur: 0, pose: 'lie', slots: [12], sitY: 22, stages: GROSS, prefer: ['kind', 'teen'] },
  };

  // Etagenbett: zwei Betten übereinander (Platz 0 unten, Platz 1 oben)
  types[T('etagenbett')] = {
    w: 30, h: 32, movable: true, layer: PS.LAYER.TALL, place: 'innen', tags: ['bett', 'schlafen'],
    catalog: { group: 'schlafen', order: 41, price: 10 },
    sprite: BILD.etagenbett,
    draw(x, y, w, h) {
      x = Math.round(x); y = Math.round(y);
      R(x, y, 3, h, HOLZ_D); R(x + 1, y, 1, h, HOLZ_L);
      R(x + w - 3, y, 3, h, HOLZ_D); R(x + w - 2, y, 1, h, HOLZ_L);
      for (let k = 0; k < 2; k++) {
        const by = k ? y + h - 10 : y + 8, decke = k ? C.blue : C.yellow;
        R(x + 3, by + 3, w - 6, 3, HOLZ);
        R(x + 3, by, w - 6, 3, C.white);
        R(x + 4, by - 2, 5, 3, C.white);
        R(x + 10, by - 1, w - 13, 4, decke);
      }
      R(x + 3, y + 3, w - 12, 2, HOLZ);
      R(x + w - 9, y + 3, 1, h - 13, HOLZ_D); R(x + w - 5, y + 3, 1, h - 13, HOLZ_D);
      for (let yy = y + 6; yy < y + h - 10; yy += 4) R(x + w - 9, yy, 5, 1, HOLZ);
    },
    tap(S, o) { o.state.wiggle = 1; I.ton(S, I.T_LEITER, o, { pitch: 1.1 }); },
    use: {
      ads: { energy: 7 }, dur: 0, pose: 'lie', slots: [7, 7], sitY: 6, stages: GROSS, prefer: ['kind', 'teen'],
      start(S, c, o) { if (c.use && c.use.slot === 1) c.y = I.floorOf(o) - 20; },   // oben liegen (Kern-Wunsch: sitY je Platz)
    },
  };

  // Hängesessel: Korbei an einem Seil, schaukelt
  const EI = [6, 10, 12, 14, 14, 14, 12, 8];
  // Seil von der Decke (L.ceilY der Ebene) bis zum Drehring oben am Bild: ausbau:haengesessel.seil (8 HD-px breit,
  // Deckenplatte und Öse in den ersten SEIL_KOPF Zeilen, Drall alle 3 px), auf die Länge zugeschnitten; ist ein Raum
  // höher als das Bild, wiederholt es das Seil ab einer Zeile mit gleichem Drall. Seilspalte 3 = Sesselspalte 19,
  // also x + 5 logisch. Nur für Dinge an ihrem Platz in einem Ort (nicht getragen, nicht fallend, nicht im Kontaktbogen).
  const SEIL_KOPF = 6, SEIL_X = 5;
  function seil(o, x, unten) {
    if (!o || typeof o.loc !== 'string' || o.held || o.fallY != null) return 0;
    const oben = PS.Loc.of(o).ceilY(o.level || 0);
    let rest = Math.round((unten - oben) * 2);                 // Sprite-px
    if (!(rest > 0) || rest > 400) return 0;
    const Sp = PS.Sprites, sz = Sp && Sp.size(BILD.seil);
    if (!sz || !Sp.drawable(BILD.seil)) { R2(x + SEIL_X + 1.5, oben, 1, unten - oben, SEIL); return 1; }
    const wdh = SEIL_KOPF + ((sz.h - SEIL_KOPF) % 3);
    let y = oben, sy = 0, n = 0;
    while (rest > 0 && n < 8) {
      const k = Math.min(rest, sz.h - sy);
      Sp.part(A.g(), BILD.seil, 0, sy, sz.w, k, x + SEIL_X, y, sz.w / 2, k / 2);
      y += k / 2; rest -= k; sy = wdh; n++;
    }
    return n;
  }
  types[T('haengesessel')] = {
    w: 14, h: 26, movable: true, layer: PS.LAYER.TALL, place: 'innen', tags: ['sitz'],
    catalog: { group: 'wohnen', order: 50, price: 8 },
    // Ausschlag wie im alten draw (sin(t·3)·1,5 logisch, mit s.v abklingend), in HD-px: Frames der Tags mit
    // 0, ±2, ±3 HD-px; der nächstliegende wird gewählt (schaukeln.1/.2 rechts, .5/.6 links, sonst Ruhe).
    sprite(o, S) {
      const v = o.state.v;
      if (!(v > 0)) return BILD.sessel;
      const d = Math.sin(S.time * 3) * 3 * Math.min(1, v), a = BILD.sesselAus;
      return d >= 2.5 ? a[2] : d >= 1 ? a[1] : d > -1 ? a[0] : d > -2.5 ? a[3] : a[4];
    },
    draw(x, y, w, h, s, S) {
      x = Math.round(x); y = Math.round(y);
      const sw = s.v > 0 ? Math.round(Math.sin(S.time * 3) * 1.5 * Math.min(1, s.v)) : 0;
      const cx = x + 7 + sw;
      R(x + 5, y, 4, 1, C.greyDark);
      R(x + 7, y + 1, 1, 7, SEIL);
      for (let i = 0; i < EI.length; i++) R(cx - EI[i] / 2 - 1, y + 8 + i * 2, EI[i] + 2, 2, C.ink);
      R(cx - 2, y + 24, 4, 2, C.ink);
      for (let i = 0; i < EI.length; i++) R(cx - EI[i] / 2, y + 8 + i * 2, EI[i], 2, KORB);
      R(cx - 2, y + 9, 3, 1, KORB_L);
      R(cx - 4, y + 13, 8, 7, KORB_D);
      R(cx - 4, y + 18, 8, 2, C.pink);
      P(cx - 6, y + 14, KORB_D); P(cx + 5, y + 16, KORB_D); P(cx - 5, y + 20, KORB_D); P(cx + 4, y + 21, KORB_D);
    },
    overlay(x, y, w, h, s, S, o) { seil(o, x, y); },
    tick(S, o, dt) { if (o.state.v > 0) o.state.v = Math.max(0, o.state.v - dt * 0.35); },
    tap(S, o) { o.state.v = 1; I.ton(S, 'swing', o, { pitch: 1.25, volume: 0.7 }); },
    use: {
      ads: { fun: 9, energy: 3 }, dur: 7, pose: 'sit', slots: [7], sitY: 9, stages: GEHER,
      start(S, c, o) { o.state.v = 1; },
      tick(S, c, o) { o.state.v = 1; },
    },
  };

  // Sitzsack: plumpst; noch einmal antippen = andere Farbe (Durchwechseln, o.state.variant)
  types[T('sitzsack')] = {
    w: 14, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['sitz'],
    state: { variant: 0 }, persist: ['on', 'v', 'variant'],
    catalog: { group: 'wohnen', order: 51, price: 4, hidden: true },   // Dublette: der Sitzsack von einrichten bleibt
    sprite(o) {
      const s = o.state, v = ((s.variant | 0) % 4 + 4) % 4;
      return (s.wiggle > 0.3 || (o.occ && o.occ[0]) ? BILD.sackPlatt : BILD.sack)[v];
    },
    draw(x, y, w, h, s, S, o) {
      x = Math.round(x); y = Math.round(y);
      const v = ((s.variant | 0) % 4 + 4) % 4;
      const col = SACK[v], d = SACK_D[v], l = SACK_L[v];
      const p = s.wiggle > 0.3 || (o && o.occ && o.occ[0]) ? 1 : 0;
      R(x + 3, y + 1 + p, 8, h - 1 - p, C.ink); R(x + 1, y + 3 + p, 12, h - 3 - p, C.ink); R(x, y + 5 + p, w, h - 5 - p, C.ink);
      R(x + 4, y + 2 + p, 6, h - 3 - p, col); R(x + 2, y + 4 + p, 10, h - 5 - p, col); R(x + 1, y + 6 + p, 12, h - 7 - p, col);
      R(x + 4, y + 3 + p, 3, 1, l);
      R(x + 2, y + h - 2, 10, 1, d);
      P(x + 8, y + 4 + p, d);
    },
    tap(S, o) {
      o.state.variant = ((o.state.variant | 0) + 1) % 4;
      o.state.wiggle = 1;
      I.ton(S, I.T_PLOPP, o);
      I.effekt(S, o, 'sparkle', 3, { spread: 5, color: SACK[o.state.variant] });
    },
    use: {
      ads: { fun: 7, energy: 4 }, dur: 7, pose: 'sit', slots: [7], sitY: 3, stages: GEHER, sfx: I.T_PLOPP,
      start(S, c, o) { o.state.wiggle = 0.6; },
    },
  };

  // Vorratsregal: Gläser mit Marmelade, unten eine Kiste Äpfel
  types[T('vorratsregal')] = {
    w: 22, h: 30, movable: true, layer: PS.LAYER.TALL, place: 'innen', tags: ['vorrat', 'regal'],
    catalog: { group: 'kueche', order: 70, price: 6 },
    // Gläser hüpfen wie im alten draw um round(sin(t·24)) (offen.1 = hoch, offen.3 = runter)
    sprite(o, S) { return offen(o.state) ? nachWk(BILD.regalWk, Math.round(Math.sin(S.time * 24))) : BILD.regal; },
    draw(x, y, w, h, s, S) {
      x = Math.round(x); y = Math.round(y);
      box(x, y, w, h, HOLZ);
      R(x + 1, y + 1, w - 2, h - 2, REGAL);
      const wk = offen(s) ? Math.round(Math.sin(S.time * 24)) : 0;
      for (let k = 0; k < 2; k++) {
        const sy = y + 9 + k * 9;
        R(x + 1, sy, w - 2, 2, HOLZ_D);
        for (let j = 0; j < 3; j++) {
          const jx = x + 3 + j * 6, jy = sy - 6 + ((j + k) % 2 ? wk : 0);
          R(jx, jy, 4, 1, DECKEL[(j + k) % 3]);
          R(jx, jy + 1, 4, 5, C.glass);
          R(jx, jy + 3, 4, 3, FUELLUNG[(k * 3 + j) % FUELLUNG.length]);
          P(jx, jy + 1, C.white);
        }
      }
      R(x + 1, y + h - 3, w - 2, 2, HOLZ_D);
      R(x + 3, y + h - 8, 16, 5, HOLZ_L); R(x + 3, y + h - 8, 16, 1, HOLZ_D);
      P(x + 5, y + h - 9, C.red); P(x + 8, y + h - 9, C.green); P(x + 11, y + h - 9, C.red); P(x + 15, y + h - 9, C.yellow);
    },
    tap(S, o) {
      o.state.open = 1.2;
      I.ton(S, I.T_GLAS, o);
      I.effekt(S, o, 'sparkle', 2, { spread: 6 });
    },
  };

  // Glühbirne an der Decke: Licht im Zimmer (light: 'room'), warmes Glimmen
  types[T('gluehbirne')] = {
    w: 10, h: 10, ceiling: true, movable: false, place: 'innen', tags: ['lampe', 'licht'], light: 'room', tap: 'light',
    catalog: { group: 'licht', order: 30, price: 2 },
    sprite(o) { return o.state.on ? BILD.birneAn : BILD.birneAus; },
    draw(x, y, w, h, s) {
      x = Math.round(x); y = Math.round(y);
      const col = s.on ? BIRNE_AN : BIRNE_AUS;
      R(x + 4, y, 2, 3, C.greyDark);
      R(x + 3, y + 3, 4, 2, C.greyDark);
      R(x + 3, y + 5, 4, 4, col); R(x + 2, y + 6, 6, 2, col);
      P(x + 3, y + 6, C.white);
      if (s.on) { P(x, y + 7, WARM); P(x + 9, y + 7, WARM); P(x + 5, y + 10, WARM); P(x + 1, y + 4, WARM); P(x + 8, y + 4, WARM); }
    },
  };

  // Rundes Giebelfenster: nachts dunkelblau mit Stern; Antippen: ein Vögelchen schaut herein
  types[T('rundfenster')] = {
    w: 14, h: 14, wall: 40, movable: false, place: 'innen', tags: ['fenster'],
    sprite(o, S, night) { return BILD.rund[offen(o.state) ? 1 : 0][night ? 1 : 0]; },
    draw(x, y, w, h, s, S, o, night) {
      x = Math.round(x); y = Math.round(y);
      const g = night ? C.glassNight : C.glass;
      R(x + 4, y, 6, 14, C.ink); R(x + 2, y + 1, 10, 12, C.ink); R(x + 1, y + 2, 12, 10, C.ink); R(x, y + 4, 14, 6, C.ink);
      R(x + 4, y + 1, 6, 12, HOLZ); R(x + 2, y + 2, 10, 10, HOLZ); R(x + 1, y + 4, 12, 6, HOLZ);
      R(x + 4, y + 3, 6, 8, g); R(x + 3, y + 4, 8, 6, g);
      R(x + 6, y + 3, 2, 8, HOLZ); R(x + 3, y + 6, 8, 2, HOLZ);
      if (night) P(x + 9, y + 4, '#fff6c8'); else P(x + 4, y + 4, C.white);
      if (offen(s)) { R(x + 8, y + 8, 3, 2, C.blue); P(x + 9, y + 7, C.blue); P(x + 11, y + 8, C.orange); P(x + 9, y + 8, C.ink); }
    },
    tap(S, o) { o.state.open = 1.6; I.ton(S, 'bird', o); I.effekt(S, o, 'sparkle', 2, { spread: 4 }); },
  };

  // Kellerfenster oben an der Wand, draußen Gras und ein Blümchen
  types[T('kellerfenster')] = {
    w: 16, h: 10, wall: 46, movable: false, place: 'innen', tags: ['fenster'],
    // Blümchen wippt round(sin(t·20)·wiggle) (wackeln.1/.3); nachts das ruhige Nachtbild (Nachtglas, dunkles Gras).
    // Das Gras im Bild (RAMPS.grass) folgt über spriteTheme der Themenfarbe gras wie die Grasnarbe im Ortsbild.
    spriteTheme: true,
    sprite(o, S, night) {
      const s = o.state;
      if (night) return BILD.kfensterNacht;
      return s.wiggle > 0 ? nachWk(BILD.kfensterWk, Math.round(Math.sin(S.time * 20) * s.wiggle)) : BILD.kfenster;
    },
    draw(x, y, w, h, s, S, o, night) {
      x = Math.round(x); y = Math.round(y);
      box(x, y, w, h, night ? C.glassNight : C.glass, C.woodDark);
      const gras = A.theme('gras', C.grass);
      for (let i = 0; i < 7; i++) R(x + 1 + i * 2, y + h - 3 - (i % 2), 1, 2 + (i % 2), gras);
      const wk = s.wiggle > 0 ? Math.round(Math.sin(S.time * 20) * s.wiggle) : 0;
      R(x + 11, y + 4, 1, 4, C.grassDark); P(x + 11 + wk, y + 3, C.pink); P(x + 10 + wk, y + 4, C.pink); P(x + 12 + wk, y + 4, C.pink);
      R(x + 8, y + 1, 1, h - 2, C.woodDark);
      R(x - 1, y + h, w + 2, 1, C.slabDark);
    },
    tap(S, o) { o.state.wiggle = 1.2; I.ton(S, 'pop', o); I.effekt(S, o, 'flower', 2, { spread: 4, vy: -18 }); },
  };

  // Kübelpflanze für den Wintergarten
  types[T('kuebelpflanze')] = {
    w: 12, h: 22, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['pflanze'], tap: 'bloom',
    catalog: { group: 'pflanzen', order: 52, price: 3 },
    sprite: BILD.pflanze,
    draw(x, y, w, h) {
      x = Math.round(x); y = Math.round(y);
      R(x + 5, y + 5, 2, h - 12, C.grassDark);
      R(x, y + 4, 5, 2, C.green); R(x + 7, y + 3, 5, 2, C.green);
      R(x + 1, y + 9, 4, 2, C.grassDark); R(x + 7, y + 8, 4, 2, C.grassDark);
      R(x + 3, y, 6, 3, C.green); R(x + 4, y + 1, 4, 1, C.grassLight);
      P(x + 9, y + 1, C.pink); P(x + 1, y + 3, C.yellow);
      box(x + 2, y + h - 7, 8, 7, TERRA);
      R(x + 1, y + h - 8, 10, 2, TERRA_D);
    },
  };

  // Vogelhaus: entsteht an der Werkbank; ein Ding (Hand-Ding mit Wert 3), Antippen: Piep
  types[T('vogelhaus')] = {
    w: 10, h: 12, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['ding', 'deko', 'vogel'],
    item: T('vogelhaus'),
    sprite(o) { return offen(o.state) ? BILD.vogelAuf : BILD.vogel; },
    draw(x, y, w, h, s) {
      x = Math.round(x); y = Math.round(y);
      R(x + 4, y + 9, 2, 3, HOLZ_D);
      box(x + 1, y + 4, 8, 6, HOLZ_L);
      R(x, y + 2, 10, 2, C.red); R(x + 2, y + 1, 6, 1, C.red);
      R(x + 4, y + 6, 2, 2, C.ink); P(x + 5, y + 8, HOLZ_D);
      if (offen(s)) { R(x + 6, y - 1, 3, 2, C.blue); P(x + 9, y - 1, C.orange); P(x + 7, y - 1, C.ink); }
    },
    tap(S, o) { o.state.open = 1.6; I.ton(S, 'bird', o, { pitch: 1.2 }); I.effekt(S, o, 'note', 1, { vy: -16 }); },
  };

  const items = {
    [T('vogelhaus')]: {
      wert: 3, objType: T('vogelhaus'), stages: GEHER,
      // HD: Bild in der Hand (Pivot = Handpunkt); 41-figuren.js nimmt es mit hd/figuren, bis dahin draw
      sprite: 'item.' + T('vogelhaus'),
      draw(x, y) {
        x = Math.round(x); y = Math.round(y);
        R(x - 3, y - 4, 7, 5, HOLZ_L); R(x - 4, y - 6, 9, 2, C.red); R(x - 1, y - 3, 2, 2, C.ink); R(x - 4, y - 4, 1, 5, C.ink);
      },
    },
  };

  PS.Packs.addTo(ID, { types, items });
})(globalThis.PS = globalThis.PS || {});
