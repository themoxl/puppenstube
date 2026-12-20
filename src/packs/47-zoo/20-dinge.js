// Pack „Zoo“, Teil 3: Dinge, Hand-Dinge (Eis, Futtertüte), Posen, Pflegerkleidung (charLayers). Kein Text im Bild.
// HD (plan/04 §5.4, §6.4, Bilder art/zoo.json): Dinge mit sprite (Zustand → Frame), Bewegtes im overlay (Funkeln,
// Markise, Mütze am Haken). Hand-Dinge: sprite 'item.zoo:…' (Pivot = Hand) und draw zeichnet dasselbe Bild, bis die
// Figuren-Ebenen (hd/figuren) Hand-Dinge selbst zeichnen. Pflegerkleidung: sprite(c, S, F) → fig.rumpf.<b>.zoo:weste
// bzw. fig.kopf.<k>.zoo:muetze für die Figuren-Ebenen; bis dahin zeichnet draw wie bisher. Alte draw bleiben bis H3.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'zoo';
  const N = (k) => ID + ':' + k;
  const API = (PS.Packs.def(ID) || {}).api || {};
  const EIS = API.EIS || [];

  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  function puff(S, o, kind, x, y, n, opts) { if (PS.Sim.isVisible(S, o.loc)) PS.Sim.puff(S, o.loc, kind, x, y, n, opts); }
  // Ton etwas später, nur wo jemand zuschaut (tap läuft auch aus use.end, etwa die Karte)
  function spaeter(S, o, d, name, opts) { if (PS.Sim.isVisible(S, o.loc)) PS.Sim.later(S, d, name, opts); }

  // Farben (einmal gemischt)
  const sh = (c, t) => U.mix(c, C.ink, t || 0.3);
  const li = (c, t) => U.mix(c, C.white, t || 0.35);
  const HOLZ = C.wood, HOLZ_D = C.woodDark, HOLZ_L = C.woodLight;
  const GRUEN = '#5fae63', GRUEN_D = sh('#5fae63'), GRUEN_L = li('#5fae63');
  const ROT = C.red, ROT_L = li(C.red), WEISS = C.white;
  const GIR = '#f2c063', GIR_F = '#b8763a';
  const TAFEL = '#f6ecd6', TAFEL_D = sh('#f6ecd6', 0.2);
  const WAFFEL = '#e0a75e', WAFFEL_D = sh('#e0a75e');
  const LAMPE_AUS = '#e8d6f0', LAMPE_AN = '#fff3b0';
  const TUETE = '#d9b48a', TUETE_D = sh('#d9b48a'), KORN = '#e8c77f';
  const FISCH = '#9fb6d6';
  const WASSER = '#7fc8f0';
  const EIS_COL = [], EIS_L = [];
  for (let i = 0; i < EIS.length; i++) { EIS_COL.push(EIS[i].col); EIS_L.push(li(EIS[i].col, 0.45)); }

  // HD-Bilder: Namen einmal gebaut, Animationen über frameTags
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag);
  const spr = A.spr;
  const bildDa = (name) => !!PS.Sprites && PS.Sprites.drawable(name);
  const TOR_F = N('tor'), TOR_OFFEN = N('tor.offen');
  const KARTE_F = ['giraffe', 'elefant', 'robben', 'pinguine', 'affen', 'flamingos', 'schildkroeten', 'ziege'].map((n) => N('karte.' + n));
  const SORTEN = ['banane', 'erdbeere', 'minze', 'schoko'];
  const KIOSK_F = SORTEN.map((n) => [N('kiosk.' + n), N('kiosk.' + n + '.nacht')]);   // [sorte][nacht]
  const PFLEGER_F = [[N('pflegerhaus'), N('pflegerhaus.nacht')], [N('pflegerhaus.offen'), N('pflegerhaus.offen.nacht')]];   // [offen][nacht]
  const LATERNE_F = [N('laterne.aus'), N('laterne.an')];
  const KARTE_FUNKELN = N('karte.funkeln'), KIOSK_FUNKELN = N('kiosk.funkeln');

  // Zootor 30×36: Holzbogen mit Giraffenbild und Fähnchen. Portal nach Hause. Antippen: Glöckchen, Fähnchen.
  // HD: Fähnchen flattern über den frameTag zoo:tor.offen (6 Bilder je Sekunde wie bisher)
  function torBild(o, S) { return o.state.open > 0 ? anim(TOR_OFFEN, S.time) : TOR_F; }
  function drawTor(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    R(x + 1, y + 8, 4, 28, HOLZ); R(x + 1, y + 8, 1, 28, HOLZ_L);
    R(x + 25, y + 8, 4, 28, HOLZ); R(x + 25, y + 8, 1, 28, HOLZ_L);
    box(x - 1, y + 4, 32, 8, GRUEN);
    R(x, y + 5, 30, 1, GRUEN_L);
    // Giraffe und Elefant als Bildchen auf dem Schild
    R(x + 6, y + 6, 2, 4, GIR); R(x + 7, y + 5, 3, 2, GIR); P(x + 6, y + 7, GIR_F);
    R(x + 19, y + 7, 6, 3, C.grey); R(x + 18, y + 8, 1, 3, C.grey); P(x + 24, y + 7, C.cheek);
    R(x + 12, y + 7, 4, 3, C.yellow); P(x + 13, y + 6, C.yellow);   // Sonne in der Mitte
    // Fähnchen (flattern beim Antippen)
    const f = s.open > 0 ? Math.floor(S.time * 6) % 2 : 0;
    R(x + 2, y - 3, 1, 7, C.greyDark); R(x + 3, y - 3 + f, 4, 3, ROT);
    R(x + 27, y - 3, 1, 7, C.greyDark); R(x + 28, y - 3 + (1 - f), 4, 3, C.blue);
    // Glöckchen
    R(x + 14, y + 12, 1, 2, C.greyDark); box(x + 13, y + 14, 3, 3, C.yellow);
  }

  // Zookarte 24×28: Tafel mit 8 Tierbildchen; das gewählte (state.bild; v ist im Kern 0..1) hat einen gelben Rahmen.
  const KARTE = [N('giraffe'), N('elefant'), N('robben'), N('pinguine'), N('affen'), N('flamingos'), N('schildkroeten'), N('ziege')];
  function bildchen(k, x, y) {
    switch (k) {
      case 0: R(x + 1, y + 1, 2, 4, GIR); R(x + 2, y, 2, 2, GIR); P(x + 1, y + 3, GIR_F); break;
      case 1: R(x, y + 1, 4, 3, C.grey); R(x + 3, y + 2, 1, 3, C.grey); P(x, y + 1, C.cheek); break;
      case 2: R(x, y + 2, 4, 3, '#8e93a6'); P(x + 3, y + 1, '#8e93a6'); P(x + 3, y, ROT); break;
      case 3: R(x + 1, y, 3, 5, '#4a3d3d'); R(x + 2, y + 1, 1, 3, WEISS); P(x + 4, y + 1, C.orange); break;
      case 4: R(x + 1, y + 1, 3, 4, C.brown); R(x + 1, y + 1, 3, 2, '#e8c4a0'); P(x, y + 2, '#e8c4a0'); break;
      case 5: R(x + 1, y + 1, 3, 2, C.pink); R(x + 3, y, 1, 2, C.pink); R(x + 2, y + 3, 1, 2, '#e0779f'); break;
      case 6: R(x, y + 2, 4, 2, '#4f9a5a'); P(x + 4, y + 3, '#a8c66c'); P(x + 1, y + 4, '#a8c66c'); break;
      default: R(x, y + 1, 4, 3, '#f4efe6'); P(x + 3, y, '#d9cbb8'); P(x + 1, y + 4, C.greyDark); break;
    }
  }
  function drawKarte(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    R(x + 5, y + 18, 2, 10, HOLZ_D); R(x + 17, y + 18, 2, 10, HOLZ_D);
    box(x, y, 24, 20, HOLZ);
    R(x + 2, y + 2, 20, 16, TAFEL);
    R(x + 2, y + 10, 20, 1, TAFEL_D); R(x + 12, y + 2, 1, 16, TAFEL_D);   // Wege auf der Karte
    const sel = ((Math.floor(s.bild || 0) % 8) + 8) % 8;
    for (let k = 0; k < 8; k++) {
      const bx = x + 3 + (k % 4) * 5, by = y + 3 + (k < 4 ? 0 : 8);
      if (k === sel) { R(bx - 1, by - 1, 6, 7, C.yellow); R(bx, by, 4, 5, TAFEL); }
      bildchen(k, bx, by);
    }
    if (s.open > 0 && Math.floor(S.time * 3) % 2) P(x + 21, y + 1, C.yellow);   // „Du bist hier“-Funkeln
    P(x + 2, y + 17, ROT);
  }
  // HD: je gewähltem Bildchen ein Frame, darüber das „Du bist hier“-Funkeln
  const kartenBild = (o) => KARTE_F[((Math.floor(o.state.bild || 0) % 8) + 8) % 8];
  function karteOben(x, y, w, h, s, S) {
    if (s.open > 0 && Math.floor(S.time * 3) % 2) spr(KARTE_FUNKELN, x, y + h);
  }
  // Die acht kleinen Bilder auf der Tafel bekommen beim Antippen je eine große Kachel.
  // Die Karte bewegt nur die Kamera. Besucher bleiben am Ort und können selbst weiterlaufen.
  const kartenbesucher = new WeakSet();
  const BERG = { rows: ['....w..','...www.','..wwwww','..sgggg','.sggggg','sgggggg','sssssss'],
    pal: { w: C.white, g: C.green, s: C.woodDark } };
  const BERGTIERE = [7, 0, 1, 3, 6];
  function tierkarte(S, o, c) {
    if (!PS.UI || !PS.UI.panel || PS.UI.loc() !== ID || o.loc !== ID) return false;
    const kachel = (name, idx, level) => ({
      id: level ? N('berg-' + idx) : name,
      draw(A, x, y, w, h) {
        const bild = name === N('ziege') ? N('ziege.v0') : name;
        const sp = PS.Sprites, f = sp && sp.frame(bild);
        const grund = idx === 2 || idx === 3 || idx === 5 ? '#d4f1fa' : idx < 2 ? '#fcebc5' : '#dcf2c4';
        A.R(x + 2, y + 2, w - 4, h - 4, grund);
        if (f && sp.drawable(bild)) {
          const scale = Math.min((w - 8) / f.sw, (h - 8) / f.sh, 1);
          const tw = Math.round(f.sw * scale), th = Math.round(f.sh * scale);
          sp.part(A.g(), bild, 0, 0, f.sw, f.sh, x + Math.floor((w - tw) / 2), y + Math.floor((h - th) / 2), tw, th);
        } else bildchen(idx, x + w / 2 - 2, y + h / 2 - 2);
      },
      tap(st) {
        if (PS.UI.loc() !== ID || !st.objects.includes(o)) return false;
        const ziel = st.objects.find((a) => a.type === name && a.loc === ID && a.level === level && !a.held);
        if (!ziel) return false;
        const r = PS.Loc.of(ziel).objRect(ziel);
        PS.UI.panel.close();
        if (PS.view.zoom < 1.5) PS.UI.setZoom(1.5);
        PS.UI.centerWorld(r.x + r.w / 2, r.y + r.h / 2, true);
        tapKarte(st, o, PS.Loc.of(o).objRect(o), idx, ziel);
        return true;
      },
    });
    const tabs = [
      { icon: N('giraffe'), items: KARTE.map((name, idx) => kachel(name, idx, 0)) },
      { icon: BERG, items: BERGTIERE.map(idx => kachel(KARTE[idx], idx, 1)) },
    ];
    const offen = PS.UI.panel.open({ id: N('tierkarte'), pack: ID, rows: 2, tabs, tab: o.level === 1 ? 1 : 0 });
    if (offen && c) kartenbesucher.add(c);
    return offen;
  }
  API.tierkarte = tierkarte;
  function tapKarte(S, o, r, idx, ziel) {
    if (Number.isFinite(r.tx) && Number.isFinite(r.ty) && tierkarte(S, o)) return;
    const s = o.state;
    s.bild = idx == null ? ((Math.floor(s.bild || 0) + 1) % 8 + 8) % 8 : idx;
    s.open = 1.4;
    sfx(N('map_ding'), { pitch: 1 + s.bild * 0.04 });
    // das Tier auf dem Bildchen meldet sich (Stimme und Kunststück, falls es hier wohnt)
    const typ = KARTE[s.bild], t = PS.R.types[typ];
    if (t && t.stimme) spaeter(S, o, 0.25, t.stimme, { volume: 0.7 });
    for (const x of S.objects) {
      if (x.type !== typ || x.loc !== o.loc || x.held || (ziel ? x !== ziel : x.level !== o.level)) continue;
      x.state.trick = 1.6;
      const rx = PS.Loc.of(x).objRect(x);
      puff(S, x, 'sparkle', rx.x + rx.w / 2, rx.y, 5, { spread: 6 });
      break;
    }
    puff(S, o, 'sparkle', r.x + r.w / 2, r.y + 4, 3, { spread: 6 });   // r auch aus use.end (ohne cx)
  }

  // Kiosk 32×32: Bude mit rot-weißer Markise, großem Eis-Schild (Farbe = Sorte state.sorte), Glöckchen.
  function drawKiosk(x, y, w, h, s, S, o, night) {
    x = Math.round(x); y = Math.round(y);
    const k = ((Math.floor(s.sorte || 0) % 4) + 4) % 4;
    const col = EIS_COL[k] || C.pink, lt = EIS_L[k] || C.white;
    // Bude
    box(x + 1, y + 14, 30, 18, '#f3d9b4');
    R(x + 2, y + 15, 28, 1, '#fbeed8');
    R(x + 4, y + 17, 18, 7, night ? C.glassNight : C.glass);   // Fenster mit Eistheke
    R(x + 5, y + 22, 3, 2, EIS_COL[0] || C.yellow); R(x + 9, y + 22, 3, 2, EIS_COL[1] || C.pink);
    R(x + 13, y + 22, 3, 2, EIS_COL[2] || C.teal); R(x + 17, y + 22, 3, 2, EIS_COL[3] || C.brown);
    box(x + 2, y + 25, 21, 3, HOLZ);                          // Theke
    box(x + 24, y + 17, 6, 15, HOLZ_D); P(x + 25, y + 24, C.yellow);   // Tür
    // Markise (rot-weiß, wackelt beim Antippen)
    const wk = s.wiggle > 0 ? Math.round(Math.sin(S.time * 20) * s.wiggle) : 0;
    for (let i = 0; i < 8; i++) R(x + i * 4, y + 10, 4, 4, i % 2 ? WEISS : ROT);
    R(x, y + 14 + wk, 32, 1, sh(ROT, 0.2));
    R(x, y + 9, 32, 1, C.ink);
    // Eis-Schild auf dem Dach
    R(x + 12, y + 3, 8, 1, WAFFEL); R(x + 13, y + 4, 6, 1, WAFFEL); R(x + 14, y + 5, 4, 2, WAFFEL);
    R(x + 15, y + 7, 2, 2, WAFFEL_D); P(x + 14, y + 4, WAFFEL_D); P(x + 17, y + 5, WAFFEL_D);
    R(x + 12, y - 4, 8, 1, C.ink); box(x + 11, y - 3, 10, 7, col);
    R(x + 12, y - 3, 8, 1, col); R(x + 13, y - 2, 3, 1, lt); P(x + 19, y + 3, col);
    if (s.open > 0) P(x + 22, y - 4, C.yellow);
  }
  // HD: Sorte auf dem Schild und Fenster (Tag/Nacht) im Bild; Markisensaum wackelt (Code), Funkeln beim Antippen
  const kioskBild = (o, S, night) => KIOSK_F[((Math.floor(o.state.sorte || 0) % 4) + 4) % 4][night ? 1 : 0];
  const MARKISE = sh(ROT, 0.2);
  function kioskOben(x, y, w, h, s, S) {
    const wk = s.wiggle > 0 ? Math.round(Math.sin(S.time * 20) * s.wiggle) : 0;
    if (wk) A.R2(x, y + 14 + wk, 32, 1, MARKISE);
    if (s.open > 0) spr(KIOSK_FUNKELN, x, y + h);
  }
  function tapKiosk(S, o, r) {
    const s = o.state;
    s.sorte = ((Math.floor(s.sorte || 0) + 1) % 4 + 4) % 4;   // Durchwechseln: nächste Sorte auf dem Schild
    s.wiggle = 1;
    s.open = 1.2;
    sfx(N('kiosk_bell'));
    puff(S, o, 'sparkle', r.x + 16, r.y - 2, 5, { spread: 5, color: EIS_COL[s.sorte] || C.pink });
  }

  // Pflegerhaus 28×30: Holzhütte mit grünem Dach, Mütze am Haken, Eimer mit Fischen hinter der Tür.
  function drawPfleger(x, y, w, h, s, S, o, night) {
    x = Math.round(x); y = Math.round(y);
    // Dach
    for (let k = 0; k < 4; k++) R(x - 1 + k * 3, y + k * 2, 30 - k * 6, 2, k % 2 ? GRUEN_D : GRUEN);
    R(x - 1, y + 8, 30, 1, C.ink);
    // Wand
    box(x + 1, y + 9, 26, 21, HOLZ);
    R(x + 2, y + 10, 24, 1, HOLZ_L);
    for (let i = 0; i < 4; i++) R(x + 6 + i * 6, y + 11, 1, 18, HOLZ_D);
    // Fenster
    box(x + 3, y + 13, 7, 6, WEISS); R(x + 4, y + 14, 5, 4, night ? C.glassNight : C.glass);
    // Tür (offen: Eimer mit Fischen, Besen)
    if (s.open > 0) {
      R(x + 14, y + 14, 9, 16, sh(HOLZ_D, 0.35));
      box(x + 15, y + 24, 6, 6, C.blue); R(x + 16, y + 23, 4, 1, FISCH); P(x + 17, y + 22, FISCH);
      R(x + 22, y + 15, 1, 15, HOLZ_D); R(x + 23, y + 14, 3, 16, HOLZ);   // Türflügel
    } else {
      box(x + 14, y + 14, 9, 16, HOLZ_D); P(x + 21, y + 22, C.yellow);
    }
    // Mütze am Haken (hüpft beim Antippen)
    const hp = s.wiggle > 0 ? -1 : 0;
    P(x + 25, y + 12, C.greyDark);
    R(x + 23, y + 13 + hp, 5, 2, GRUEN); R(x + 22, y + 15 + hp, 3, 1, GRUEN_D); P(x + 25, y + 13 + hp, C.yellow);
  }
  // HD: Tür offen/zu und Fenster (Tag/Nacht) im Bild; die Mütze am Haken hüpft beim Antippen (Code, 2 Rechtecke)
  const pflegerBild = (o, S, night) => PFLEGER_F[o.state.open > 0 ? 1 : 0][night ? 1 : 0];
  function pflegerOben(x, y, w, h, s) {
    if (!(s.wiggle > 0)) return;
    A.R2(x + 23, y + 12, 5, 1, GRUEN_L);
    A.R2(x + 25, y + 12.5, 1, 0.5, C.yellow);
  }
  function tapPfleger(S, o, r) {
    o.state.open = 1.6;
    o.state.wiggle = 1;
    sfx('door');
    spaeter(S, o, 0.25, N('seal_bark'), { volume: 0.4, pitch: 1.2 });
  }

  // Bank 26×10, Laterne 10×30, Wegweiser 14×28
  function drawBank(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    R(x + 2, y + 6, 2, 4, C.greyDark); R(x + 22, y + 6, 2, 4, C.greyDark);
    box(x, y + 4, 26, 3, GRUEN); R(x + 1, y + 5, 24, 1, GRUEN_L);
    box(x + 1, y, 24, 3, GRUEN); R(x + 2, y + 1, 22, 1, GRUEN_L);
    R(x + 3, y + 3, 1, 1, C.greyDark); R(x + 22, y + 3, 1, 1, C.greyDark);
  }
  function drawLaterne(x, y, w, h, s, S, o, night) {
    x = Math.round(x); y = Math.round(y);
    R(x + 4, y + 9, 2, 20, C.greyDark); R(x + 4, y + 9, 1, 20, C.grey);
    R(x + 2, y + 29, 6, 1, C.ink);
    box(x + 1, y + 1, 8, 8, C.greyDark);
    R(x + 2, y + 2, 6, 6, s.on ? LAMPE_AN : LAMPE_AUS);
    R(x + 2, y + 2, 2, 1, WEISS);
    R(x + 3, y, 4, 1, C.greyDark); P(x + 4, y - 1, C.greyDark);
  }
  function drawWegweiser(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    R(x + 5, y + 8, 3, 20, HOLZ_D); R(x + 5, y + 8, 1, 20, HOLZ_L);
    box(x, y + 1, 12, 9, GRUEN);
    R(x + 12, y + 3, 1, 5, GRUEN_D); R(x + 13, y + 4, 1, 3, GRUEN_D);   // Pfeilspitze
    R(x + 1, y + 2, 10, 1, GRUEN_L);
    // Giraffe
    R(x + 3, y + 5, 3, 3, GIR); R(x + 5, y + 3, 1, 3, GIR); R(x + 5, y + 2, 2, 1, GIR); P(x + 4, y + 6, GIR_F);
    R(x + 8, y + 4, 3, 3, C.grey); P(x + 7, y + 6, C.grey);           // Elefant
  }

  // Hand-Dinge: Eis (vier Sorten) und Futtertüte (höchstens 6 Rechtecke)
  const items = {};
  const STUFEN = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  for (let i = 0; i < EIS.length; i++) {
    const col = EIS[i].col, hell = li(col, 0.5), dunkel = sh(col, 0.25);
    const bild = 'item.' + EIS[i].item;
    items[EIS[i].item] = {
      sprite: bild,
      draw(x, y) {
        x = Math.round(x); y = Math.round(y);
        if (bildDa(bild) && spr(bild, x, y)) return;   // Pivot = Hand
        R(x - 1, y - 3, 3, 3, WAFFEL); P(x, y, WAFFEL); P(x + 1, y - 2, WAFFEL_D);
        R(x - 2, y - 6, 5, 3, col); P(x - 1, y - 6, hell); P(x + 2, y - 4, dunkel);
      },
      use: { ads: { hunger: 14, fun: 5 }, dur: 4, pose: N('eis_essen'), consume: true },
      wert: 1, stages: STUFEN,
    };
  }
  const TUETE_F = 'item.' + N('futtertuete');
  items[N('futtertuete')] = {
    sprite: TUETE_F,
    draw(x, y) {
      x = Math.round(x); y = Math.round(y);
      if (bildDa(TUETE_F) && spr(TUETE_F, x, y)) return;
      R(x - 2, y - 4, 4, 5, TUETE); R(x - 2, y - 4, 4, 1, TUETE_D); P(x + 1, y - 2, TUETE_D);
      P(x - 1, y - 5, KORN); P(x + 1, y - 5, KORN);
    },
    use: { ads: { fun: 8 }, dur: 3, pose: N('fuettern'), consume: true },
    wert: 0, stages: STUFEN,
  };

  // Posen (02 §4.5). fx nur im sichtbaren Ort (der Kern ruft sie dort), Partikel über PS.Sim.puff(S, loc, …).
  const ort = (c) => c.loc || PS.Loc.home;
  const poses = {
    [N('streicheln')]: {
      face: 'happy',
      arms(t) { return [0, Math.floor(t * 2) % 2]; },
      bob(t) { return Math.floor(t * 2) % 2; },
      fx: { every: 1.4, run(S, c) { PS.Sim.puff(S, ort(c), 'heart', c.x + c.dir * 6, c.y - 16, 1, { vy: -14 }); } },
    },
    [N('kuscheln')]: {
      face: 'happy',
      arms() { return [1, 1]; },
      overlay(S, c, F) {
        const v = c.ext && c.ext[ID] && c.ext[ID].hase === 1 ? 1 : 0;
        if (API.haseImArm) API.haseImArm(F.x, F.bodyTop + 4, v);
      },
      fx: { every: 1.2, run(S, c) { PS.Sim.puff(S, ort(c), 'heart', c.x, c.y - 24, 1, { vy: -14 }); } },
    },
    [N('fuettern')]: {
      face: 'happy',
      arms(t) { return [0, Math.floor(t * 3) % 2]; },
      fx: { every: 1.0, run(S, c) {
        PS.Sim.puff(S, ort(c), N('korn'), c.x + c.dir * 7, c.y - 12, 3, { spread: 2, vx: c.dir * 12, vy: -10, g: 160, life: 0.9, floor: c.y });
      } },
    },
    [N('fuettern_hoch')]: {
      face: 'happy',
      arms(t) { return [1, Math.floor(t * 2) % 2 ? 1 : 0]; },
      fx: { every: 1.5, run(S, c) { PS.Sim.puff(S, ort(c), N('blatt'), c.x, c.y - 26, 1, { vy: -6, g: 30, life: 1.2 }); } },
    },
    [N('dusche')]: {
      face: 'happy',
      arms() { return [1, 1]; },
      bob(t) { return -(Math.floor(t * 4) % 2); },
      fx: { every: 0.5, run(S, c) {
        PS.Sim.puff(S, ort(c), N('tropfen'), c.x, c.y - 30, 3, { spread: 6, vx: 0, vy: 20, g: 140, life: 0.8, floor: c.y });
        if (U.chance(0.25)) PS.Sim.sfx('giggle', { at: c, volume: 0.6 });
      } },
    },
    [N('flamingo')]: {
      face: 'happy',
      arms(t) { return [1, 1 - (Math.floor(t * 1.5) % 2)]; },
      bob(t) { return Math.round(Math.sin(t * 2)); },
    },
    [N('affe')]: {
      face: 'happy',
      arms(t) { const a = Math.floor(t * 3) % 2; return [a, 1 - a]; },
      bob(t) { return -Math.floor(Math.abs(Math.sin(t * 6)) * 2); },
      fx: { every: 1.6, run(S, c) { if (U.chance(0.4)) PS.Sim.sfx('giggle', { at: c, volume: 0.6 }); } },
    },
    [N('klatschen')]: {
      face: 'happy',
      arms(t) { const a = Math.floor(t * 4) % 2; return [a, a]; },
      bob(t) { return -(Math.floor(t * 2) % 2); },
      fx: { every: 1.3, run(S, c) { PS.Sim.sfx(N('show_clap'), { at: c, volume: 0.5, pitch: U.rand(0.9, 1.1) }); } },
    },
    [N('werfen')]: {
      face: 'happy',
      arms(t) { return [0, Math.floor(t * 2) % 2]; },
      fx: { every: 1.1, run(S, c) {
        PS.Sim.puff(S, ort(c), N('fisch'), c.x + c.dir * 6, c.y - 20, 1, { vx: c.dir * 40, vy: -50, g: 150, life: 1, floor: c.y - 6 });
      } },
    },
    [N('zeigen')]: { face: 'happy', arms() { return [0, 1]; } },
    [N('kurbeln')]: { face: 'happy', arms(t) { return [Math.floor(t * 4) % 2, 0]; } },
    [N('eis_holen')]: { face: 'happy', arms() { return [0, 1]; } },
    [N('eis_essen')]: {
      face: 'happy',
      arms(t) { return [0, Math.floor(t * 2.5) % 2]; },
      fx: { every: 1.5, run() { PS.Sim.sfx('eat', { volume: 0.6 }); } },
    },
    [N('umziehen')]: { hidden: true },
  };

  // Pflegerkleidung: grüne Mütze mit gelbem Abzeichen und grüne Weste (Rolle c.ext.zoo.pfleger), nur im Zoo gezeigt:
  // zu Hause liegt sonst die Weste über Kostüm, Arbeitskleidung oder Schlafanzug. Die Rolle bleibt gespeichert.
  const pfleger = (c) => !!(c.ext && c.ext[ID] && c.ext[ID].pfleger === true) && c.loc === ID;
  // Frames für die Figuren-Ebenen (plan/04 §6.4): Weste je Rumpfklasse b<bw>x<bh>, Mütze je Kopfklasse k<hw>
  const WESTE_F = {}, MUETZE_F = {};
  const westeBild = (F) => WESTE_F[F.bw * 100 + F.bh] || (WESTE_F[F.bw * 100 + F.bh] = 'fig.rumpf.b' + F.bw + 'x' + F.bh + '.' + N('weste'));
  const muetzeBild = (F) => MUETZE_F[F.hw] || (MUETZE_F[F.hw] = 'fig.kopf.k' + F.hw + '.' + N('muetze'));
  const charLayers = [
    {
      id: N('weste'), z: 'koerper', when: pfleger,
      sprite(c, S, F) { return westeBild(F); },
      draw(S, c, F) {
        const bx = Math.round(F.bx), by = Math.round(F.bodyTop), bw = F.bw, bh = F.bh;
        R(bx, by, 2, bh, GRUEN); R(bx + bw - 2, by, 2, bh, GRUEN);
        P(bx + bw - 2, by + 2, C.yellow);
      },
    },
    {
      id: N('muetze'), z: 'ueber', when: pfleger,
      sprite(c, S, F) { return muetzeBild(F); },
      draw(S, c, F) {
        const hx = Math.round(F.x - Math.floor(F.hw / 2)), top = Math.round(F.headTop);
        R(hx - 1, top - 1, F.hw + 2, 3, GRUEN);
        R(hx, top - 2, F.hw, 1, GRUEN_L);
        R(c.dir < 0 ? hx - 3 : hx + F.hw, top + 1, 3, 1, GRUEN_D);
        P(hx + Math.floor(F.hw / 2), top, C.yellow);
      },
    },
  ];

  const types = {
    [N('tor')]: {
      w: 30, h: 36, movable: false, layer: PS.LAYER.BACK, place: 'aussen', tags: ['zoo', 'tor'],
      portal: { to: 'zuhause' },
      sprite: torBild, draw: drawTor,
      tap(S, o, r) {
        o.state.open = 1.6;
        sfx(N('gate_bell'));
        puff(S, o, 'sparkle', r.cx, r.y + 6, 4, { spread: 8 });
      },
    },
    [N('karte')]: {
      w: 24, h: 28, movable: false, layer: PS.LAYER.BACK, place: 'aussen', tags: ['zoo', 'karte'], skill: 'lernen',
      state: { bild: 0 }, persist: ['bild'],
      sprite: kartenBild, overlay: karteOben, draw: drawKarte, tap: tapKarte,
      use: {
        need: 'fun', rate: 6, dur: 5, pose: N('zeigen'), slots: [-4, 28], stages: ALLE,
        sfx: N('map_ding'),
        end(S, c, o, interrupted) {
          if (kartenbesucher.delete(c) || interrupted) return;
          tapKarte(S, o, PS.Loc.of(o).objRect(o));
          PS.Feelings.cause(S, c, 'zufrieden', { staerke: 1, quelle: ID });
        },
      },
    },
    [N('kiosk')]: {
      w: 32, h: 32, movable: false, layer: PS.LAYER.FURN, place: 'aussen', tags: ['zoo', 'essen', 'eis'],
      state: { sorte: 0 }, persist: ['sorte'],
      sprite: kioskBild, overlay: kioskOben, draw: drawKiosk, tap: tapKiosk,
      use: {
        need: 'hunger', rate: 5, dur: 3, pose: N('eis_holen'), slots: [6, 16], stages: ALLE,
        sfx: N('kiosk_bell'),
        appeal(S) { return PS.Cal.daylight(S) < 0.4 ? 0.3 : 1; },
        end(S, c, o, interrupted) { if (!interrupted && API.eisGeben) API.eisGeben(S, c, o); },
      },
    },
    [N('pflegerhaus')]: {
      w: 28, h: 30, movable: false, layer: PS.LAYER.TALL, place: 'aussen', tags: ['zoo', 'arbeitsplatz:zoo'],
      sprite: pflegerBild, overlay: pflegerOben, draw: drawPfleger, tap: tapPfleger,
      use: {
        need: null, dur: 1.6, pose: N('umziehen'), slots: [18], stages: ALLE, sfx: 'wardrobe',
        start(S, c, o) { o.state.open = 1.6; },
        end(S, c, o, interrupted) {
          if (interrupted || !API.setzePfleger) return;
          API.setzePfleger(S, c, !API.istPfleger(S, c));
        },
      },
    },
    [N('bank')]: {
      w: 26, h: 10, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['zoo', 'sitz'],
      sprite: N('bank'), draw: drawBank,
      tap(S, o) { o.state.wiggle = 1; sfx('tap', { pitch: 0.9 }); },
      use: { need: 'energy', rate: 6, dur: 8, pose: 'sit', slots: [8, 18], sitY: 7, stages: ALLE },
    },
    [N('laterne')]: {
      w: 10, h: 30, movable: false, layer: PS.LAYER.TALL, place: 'aussen', tags: ['zoo', 'licht'],
      sprite(o) { return LATERNE_F[o.state.on ? 1 : 0]; },
      draw: drawLaterne,
      tap(S, o, r) {
        o.state.on = !o.state.on;
        sfx('lamp');
        if (o.state.on) puff(S, o, 'sparkle', r.cx, r.y + 4, 3, { spread: 4 });
      },
    },
    [N('wegweiser')]: {
      w: 14, h: 28, movable: true, layer: PS.LAYER.SMALL, place: 'aussen', tags: ['zoo', 'tor'],
      catalog: { group: 'garten', order: 70, price: 3 },
      portal: { to: 'zoo', arriveAt: N('tor') },
      sprite: N('wegweiser'), draw: drawWegweiser,
      tap(S, o, r) {
        o.state.wiggle = 1.2;
        sfx(N('elephant_toot'), { volume: 0.5, pitch: 1.15 });
        puff(S, o, 'sparkle', r.cx, r.y + 4, 3, { spread: 5 });
      },
    },
  };

  PS.Packs.addTo(ID, { types, items, poses, charLayers });
})(globalThis.PS = globalThis.PS || {});
