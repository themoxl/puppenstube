// Pack „Stadt“ – Objekttypen und Platzierungen im Ort 'stadt' (02 §4.2, §4.3, §4.8). Teil des Ordner-Packs.
// Jeder Typ hat draw, tap mit Ton und meist use. Die Logik (Kasse, Backen, Löschen …) liegt in 00-pack.js
// und wird zur Laufzeit über die Pack-Definition (api) aufgerufen. Zeichnen ohne Zufall, ohne Allokation,
// Farben vorberechnet, höchstens 120 Rechtecke je Objekt (meist unter 60).
// Zustandsfelder (state): ware (Regal), form (Teig, Ofen), unters/pflaster (Liege), kz/kv/kunde/vk (Kundschaft an
// Kasse und Vitrine), leiter/blau/rb/spritz (Feuerwehrauto), brennt/aus (Lagerfeuer), katze/rettung (Baum).
// HD (plan/04 §5.4): Jeder Typ hat sprite (Frame aus art/stadt.json, Zustand → Name, Animationen über frameTags);
// overlay legt Bewegtes darüber (Kundschaft, Leiter, Strahl, Regenbogen, Kätzchen); den Baum färbt spriteTheme nach
// den Themenfarben. draw bleibt als Rückfall, bis H3 aufräumt.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const Art = PS.Art, R = Art.R, P = Art.P, box = Art.box;
  const ID = 'stadt', LOC = 'stadt';
  const K = () => PS.Packs.def(ID).api;          // Logik aus 00-pack.js (zur Laufzeit)
  const tune = () => PS.Packs.def(ID).tune;
  const LAYER = PS.LAYER;

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt)
  const WOOD = C.wood, WOOD_D = C.woodDark, WOOD_L = C.woodLight;
  const REGAL_BACK = U.mix(C.woodLight, C.white, 0.55);
  const GREY = C.grey, GREY_D = C.greyDark, GREY_L = C.greyLight;
  const BROT = '#d9a066', BROT_D = U.mix(BROT, C.ink, 0.3), BROT_H = '#f0c58c';
  const TEIG = '#f6e3c4', TEIG_D = U.mix(TEIG, C.ink, 0.18), MEHL = '#fbf6ea';
  const STEIN = C.stone, STEIN_D = U.mix(C.stone, C.ink, 0.3), STEIN_L = U.mix(C.stone, C.white, 0.35);
  const OFEN_INNEN = U.mix(C.ink, C.stone, 0.3);
  const GLUT = C.orange, GLUT_K = C.yellow;
  const GLAS = C.glass, GLAS_N = C.glassNight;
  const LIEGE = '#e8f0f0', LIEGE_D = U.mix(LIEGE, C.ink, 0.2), PAPIER = C.white;
  const FW = C.red, FW_D = U.mix(C.red, C.ink, 0.3), FW_L = U.mix(C.red, C.white, 0.3);
  const BLAU_AN = '#7ab8ff', BLAU_AUS = U.mix(C.blue, C.ink, 0.35);
  const MESSING = '#d9a93a', MESSING_L = '#fff3b0';
  const TEDDY = C.brown, TEDDY_L = '#d9b08c';
  const KATZE = C.orange, KATZE_D = U.mix(C.orange, C.ink, 0.35);
  const WASSER = '#7fc8f0';
  const REGENBOGEN = [C.red, C.orange, C.yellow, C.green, C.blue];
  // Kundschaft (gezeichnete Gäste, nur in diesem Ort): Haut, Haare, Shirt, Hose je Variante
  const K_HAUT = ['#f6d0b1', '#c98e6a', '#e2a982', '#8d5a3b'];
  const K_HAAR = ['#3b2a2a', '#f2c14e', '#8a4b2a', '#a3a3ad'];
  const K_SHIRT = [C.teal, C.purple, C.orange, C.green];
  const K_HOSE = ['#4a6fa5', '#6b4a3a', '#3b4a6b', '#8a5a3c'];
  // Gebäck-Bildchen (Vitrine, Ofen): 0 Brezel, 1 Brötchen, 2 Kuchen
  const STUFEN_ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const STUFEN_KIND = ['kind', 'teen', 'erwachsen', 'senior'];
  const STUFEN_GROSS = ['teen', 'erwachsen', 'senior'];

  // ---------------------------------------------------------------------------
  // Kleine Zeichenhelfer (ohne Allokation)
  function kunde(x, fy, v, S) {
    const i = ((v | 0) % 4 + 4) % 4;
    const bob = Math.floor(S.time * 2 + i) % 2;
    R(x - 3, fy - 5, 2, 5, K_HOSE[i]); R(x + 1, fy - 5, 2, 5, K_HOSE[i]);
    P(x - 3, fy - 1, C.ink); P(x + 2, fy - 1, C.ink);
    box(x - 4, fy - 11 + bob, 8, 7, K_SHIRT[i]);
    box(x - 5, fy - 19 + bob, 10, 9, K_HAUT[i]);
    R(x - 4, fy - 18 + bob, 8, 2, K_HAAR[i]); R(x - 4, fy - 16 + bob, 2, 2, K_HAAR[i]);
    P(x + 1, fy - 15 + bob, C.ink); P(x + 3, fy - 15 + bob, C.ink); P(x + 3, fy - 13 + bob, C.cheek);
  }
  function teddy(x, y) {   // sitzender Teddy 8×9, (x, y) oben links
    R(x + 1, y, 2, 2, TEDDY); R(x + 5, y, 2, 2, TEDDY);
    box(x + 1, y + 1, 6, 5, TEDDY, U.mix(TEDDY, C.ink, 0.45));
    P(x + 3, y + 3, C.ink); P(x + 5, y + 3, C.ink); P(x + 4, y + 4, TEDDY_L);
    box(x, y + 5, 8, 4, TEDDY, U.mix(TEDDY, C.ink, 0.45)); R(x + 3, y + 6, 2, 2, TEDDY_L);
  }
  function brezel(x, y, col, dark) {   // 7×5
    R(x, y, 7, 1, col); R(x, y, 1, 4, col); R(x + 6, y, 1, 4, col); R(x + 1, y + 4, 5, 1, col);
    P(x + 3, y + 1, dark); P(x + 3, y + 2, dark); P(x + 2, y + 3, col); P(x + 4, y + 3, col);
  }
  function gebaeck(i, x, y) {   // Bildchen 0..2, ca. 7×5
    if (i === 0) brezel(x, y, BROT, BROT_D);
    else if (i === 1) { R(x + 1, y + 1, 5, 4, BROT); R(x + 2, y, 3, 1, BROT_H); P(x + 3, y + 2, BROT_D); }
    else { R(x, y + 1, 7, 4, '#f6e3b4'); R(x, y + 1, 7, 1, C.pink); R(x, y + 3, 7, 1, C.pink); P(x + 3, y, C.red); }
  }
  function rad(x, y, t) {   // Rad 7×7 (03 §2.8), zwei Nabenbilder
    R(x + 1, y, 5, 7, C.ink); R(x, y + 1, 7, 5, C.ink);
    R(x + 1, y + 1, 5, 5, GREY_D);
    R(x + 2, y + 2, 3, 3, GREY);
    P(x + (t ? 2 : 4), y + 2, GREY_L);
  }
  const occupied = (o, notId) => {
    if (!o.occ) return false;
    for (let i = 0; i < o.occ.length; i++) if (o.occ[i] && o.occ[i] !== notId) return true;
    return false;
  };
  const rectOf = (o) => K().rectOf(o);

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5.4, Blatt art/stadt.json): Frame-Namen einmal gebaut, im Bild keine neuen Strings.
  // Jeder Typ hat sprite(o, S, night) → Name; Bewegtes (Kundschaft, Leiter, Strahl, Regenbogen, Kätzchen) zeichnet
  // overlay mit den Teil-Frames. draw bleibt als Rückfall, solange ein Bild fehlt (Mischbetrieb).
  const N = (s) => ID + ':' + s;
  const reihe = (n, f) => { const a = []; for (let i = 0; i < n; i++) a.push(f(i)); return a; };
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag);
  // Teil-Bild zeichnen, wenn es dekodiert ist; false = nicht gezeichnet (dann Code wie bisher)
  const bild = (name, x, y, flip, anchor) => !!PS.Sprites && PS.Sprites.drawable(name) && Art.spr(name, x, y, flip, anchor);
  const BILD = {
    regal: N('ladenregal'), regalHop: reihe(5, (i) => [N('ladenregal.ware' + i + '.0'), N('ladenregal.ware' + i + '.1')]),
    kasse: [[N('kasse'), N('kasse.nacht')], [N('kasse.offen'), N('kasse.offen.nacht')]],
    kunde: reihe(4, (i) => [N('kunde.v' + i + '.0'), N('kunde.v' + i + '.1')]),
    wagen: N('einkaufswagen'), wagenFaehrt: N('einkaufswagen.faehrt'), wagenRuckelt: N('einkaufswagen.ruckelt'),
    knet: ['kugel', 'brezel', 'hoernchen', 'herz'].map((f) => [N('knettisch.' + f), N('knettisch.' + f + '.wabbelt')]),
    ofen: N('backofen'), ofenHeiss: N('backofen.heiss'), ofenAn: ['brezel', 'broetchen', 'kuchen'].map((f) => N('backofen.an.' + f)),
    vitrine: [N('vitrine'), N('vitrine.nacht')],
    vitrineHop: reihe(3, (f) => reihe(2, (n) => [N('vitrine.form' + f + '.' + n), N('vitrine.form' + f + '.' + n + '.nacht')])),
    cafe: ['', '.kuchen', '.broetchen'].map((k) => [N('cafetisch' + k), N('cafetisch' + k + '.klirrt')]),
    liege: [N('liege'), N('liege.pflaster')],
    liegeZeig: ['abhoeren', 'messen', 'ohren', 'mund'].map((u) => [N('liege.' + u), N('liege.' + u + '.pflaster')]),
    liegeSticker: N('liege.sticker'), liegeBelegt: N('liege.belegt'),
    liegeBelegtZeig: ['abhoeren', 'messen', 'ohren', 'mund', 'sticker'].map((u) => N('liege.belegt.' + u)),
    waage: ['waage.links2', 'waage.links1', 'waage', 'waage.rechts1', 'waage.rechts2'].map(N),
    auto: [N('feuerwehrauto'), N('feuerwehrauto.nacht')], autoBlau: [N('feuerwehrauto.blau'), N('feuerwehrauto.blau.nacht')],
    leiter: [null, N('feuerwehrauto.leiter.1'), N('feuerwehrauto.leiter.2'), N('feuerwehrauto.leiter.3')],
    strahl: N('feuerwehrauto.strahl'), regenbogen: N('feuerwehrauto.regenbogen'),
    stange: N('rutschstange'), stangeGlanz: reihe(4, (n) => N('rutschstange.glanz.' + n)),
    // Flammen nach Stufe (0 aus, 1 klein, 2 mittel, 3 brennt) und Form (3 Hz)
    feuer: [[N('lagerfeuer.aus'), N('lagerfeuer.aus'), N('lagerfeuer.aus')]].concat(['klein', 'mittel', 'brennt']
      .map((st) => reihe(3, (n) => N('lagerfeuer.' + st + '.' + n)))),
    baum: N('baum'), baumKatze: N('baum.katze'), baumWiegt: [N('baum.wiegt.0'), N('baum.wiegt.1')],
    kaetzchen: N('baum.kaetzchen'), rettung: reihe(4, (n) => N('baum.rettung.' + n)),
    laterne: [N('laterne.aus'), N('laterne')], bank: N('bank'), blumen: [N('blumenkasten'), N('blumenkasten.gegossen')],
    ball: N('ball_ding'), ballHop: reihe(4, (n) => N('ball_ding.huepft.' + n)), teddy: N('teddy_ding'),
  };
  const mod = (v, n) => ((v | 0) % n + n) % n;
  // Hüpfen 0..2 px (Regal, Vitrine) wie in draw
  const hupf = (s, S, k) => (s.wiggle > 0 ? Math.round(Math.abs(Math.sin(S.time * 20)) * 2 * (k ? Math.min(1, s.wiggle) : 1)) : 0);
  // Kundschaft als Bild (Pivot = Fußmitte), sonst gezeichnet
  function kundschaftBild(x, y, h, s, S) {
    if (!(s.kz > 0 || s.open > 0)) return;
    const k = s.kunde || 0;
    const off = s.kz > 0 && k < 0.5 ? Math.round((0.5 - k) * 24) : 0;
    const i = mod(s.kv, 4), bob = Math.floor(S.time * 2 + i) % 2;
    if (K().kundeAktiv && K().kundeAktiv(S, i)) return;    // echte Figur wird im Figuren-Durchgang gezeichnet
    if (!bild(BILD.kunde[i][bob], x - 9 - off, y + h)) kunde(x - 9 - off, y + h, s.kv, S);
  }
  // Leiterstufe 0 (liegt) bis 3 aus s.leiter (gleiche Rechnung wie draw: n = 0..17 Sprossen)
  function leiterStufe(s) {
    const ext = s.leiter > 0 ? Math.min(1, (3 - s.leiter) * 1.5, s.leiter * 1.5) : 0;
    const n = Math.round(ext * 17);
    return n < 2 ? 0 : n < 9 ? 1 : n < 15 ? 2 : 3;
  }
  const OPT_RB = { alpha: 1, anchor: null, flip: false, pal: null };
  // Baum: das Laub (tools/pixel RAMPS.green) folgt der Themenfarbe 'laub' (Jahreszeit, 02 §4.13) über spriteTheme
  // im Kern (PS.Render.themePal), ein Bild je Zustand; das Kätzchen (orange) bleibt wie gemalt.
  const baumSway = (S) => Math.round(Math.sin(S.time * 0.8) * 0.6);
  function baumBild(s, S) {
    const sw = baumSway(S);
    if (sw) return BILD.baumWiegt[sw < 0 ? 0 : 1];
    return s.katze && !(s.rettung > 0) ? BILD.baumKatze : BILD.baum;
  }

  // Verkaufen an Kasse und Vitrine: Kundschaft kommt alle kundeSek, höchstens verkaufMax je Schicht (Typ-tick)
  function verkaufStart(S, c, o) {
    const k = K();
    // Wer mit seiner Ware kommt, bezahlt und behält den Einkauf. Die Person
    // startet dabei keine Verkaufsschicht und setzt keine laufende zurück.
    if (k.istWare(c)) {
      k.kassieren(S, c, o);
      if (c.use) { c.use.dur = 1.6; c.use.pose = ID + ':greifen'; }
      return;
    }
    o.state.kz = 1; o.state.kunde = 0; o.state.vk = 0;
  }
  // Wer gerade verkauft (erste Figur auf einem Platz des Tresens), sonst null
  function verkaeufer(S, o, ohne) {
    if (!o.occ) return null;
    for (let i = 0; i < o.occ.length; i++) {
      const c = o.occ[i] ? PS.Sim.findChar(S, o.occ[i]) : null;
      if (c && c !== ohne && c.mode === 'use' && (!c.use || c.use.pose === ID + ':verkaufen')) return c;
    }
    return null;
  }
  // Typ-tick (läuft je Spielschritt, ohne Allokation außer beim Verkauf selbst)
  function verkaufTick(S, o, dt) {
    const s = o.state;
    if (!(s.kz > 0)) return;
    const tu = tune();
    s.kunde = (s.kunde || 0) + dt;
    if (s.kunde >= tu.kundeSek && (s.vk | 0) < tu.verkaufMax) {
      s.vk = (s.vk | 0) + 1;
      K().verkaufen(S, verkaeufer(S, o), o);
    }
  }
  function verkaufEnde(S, c, o) { if (!verkaeufer(S, o, c)) o.state.kz = 0; }
  // Kundschaft links vom Tresen (gleitet herein, sobald sie kommt)
  function kundschaft(x, y, h, s, S) {
    if (!(s.kz > 0 || s.open > 0)) return;
    const k = s.kunde || 0;
    const off = s.kz > 0 && k < 0.5 ? Math.round((0.5 - k) * 24) : 0;
    if (K().kundeAktiv && K().kundeAktiv(S, mod(s.kv, 4))) return;
    kunde(x - 9 - off, y + h, s.kv, S);
  }

  // ---------------------------------------------------------------------------
  const types = {
    // Regal mit Obst, Brot und Spielzeug. Tippen: die nächste Ware wackelt (Durchwechseln).
    [ID + ':ladenregal']: {
      w: 22, h: 30, movable: false, layer: LAYER.TALL, place: 'beides', tags: ['laden', 'einkaufen'],
      state: { ware: 0 }, persist: ['ware'],
      sprite(o, S) { const s = o.state, d = hupf(s, S, true); return d ? BILD.regalHop[mod(s.ware, 5)][d - 1] : BILD.regal; },
      draw(x, y, w, h, s, S) {
        box(x, y, w, h, WOOD);
        R(x + 2, y + 2, w - 4, h - 4, REGAL_BACK);
        R(x + 1, y + 1, w - 2, 1, WOOD_L);
        const cur = ((s.ware | 0) % 5 + 5) % 5;
        const hop = s.wiggle > 0 ? Math.round(Math.abs(Math.sin(S.time * 20)) * 2 * Math.min(1, s.wiggle)) : 0;
        // Bretter
        R(x + 1, y + 10, w - 2, 1, WOOD_D); R(x + 1, y + 19, w - 2, 1, WOOD_D); R(x + 1, y + 28, w - 2, 1, WOOD_D);
        // oben: Äpfel (Ware 0)
        let d = cur === 0 ? hop : 0;
        R(x + 3, y + 6 - d, 4, 4, C.red); P(x + 3, y + 6 - d, '#ff9a90'); P(x + 5, y + 5 - d, C.green);
        R(x + 8, y + 6, 4, 4, C.red); R(x + 13, y + 6, 4, 4, C.green); P(x + 15, y + 5, C.woodDark);
        // Mitte: Brote (Ware 1)
        d = cur === 1 ? hop : 0;
        R(x + 3, y + 15 - d, 7, 4, BROT_D); R(x + 4, y + 15 - d, 5, 2, BROT_H);
        R(x + 12, y + 15, 7, 4, BROT_D); R(x + 13, y + 15, 5, 2, BROT_H);
        // unten: Lolli (2), Ball (3), Teddy (4)
        d = cur === 2 ? hop : 0;
        R(x + 4, y + 24 - d, 1, 4, C.white); R(x + 3, y + 21 - d, 3, 3, C.pink); P(x + 4, y + 22 - d, C.white);
        d = cur === 3 ? hop : 0;
        R(x + 8, y + 23 - d, 5, 5, C.blue); R(x + 8, y + 25 - d, 5, 1, C.white);
        d = cur === 4 ? hop : 0;
        R(x + 14, y + 21 - d, 2, 2, TEDDY); R(x + 18, y + 21 - d, 2, 2, TEDDY); R(x + 14, y + 22 - d, 6, 6, TEDDY); P(x + 16, y + 24 - d, C.ink);
      },
      tap(S, o, r) {
        const s = o.state;
        s.ware = (((s.ware | 0) + 1) % 5 + 5) % 5;
        s.wiggle = 1;
        PS.Sim.sfx('pop', { pitch: U.rand(0.9, 1.1) });
      },
      use: { need: null, dur: 1.6, pose: ID + ':greifen', slots: [11], stages: STUFEN_ALLE,
        end(S, c, o, interrupted) { if (!interrupted && !c.item) K().nimmWare(S, c, o); } },
    },

    // Kassentisch mit Kasse und Schublade. Tippen: piepen und ding. Mit Figur: bezahlen bzw. verkaufen.
    [ID + ':kasse']: {
      w: 26, h: 18, movable: false, layer: LAYER.FURN, place: 'beides',
      tags: ['laden', 'kasse', 'arbeitsplatz:laden'], state: { kz: 0, kv: 0, kunde: 0, vk: 0 }, resetOnLoad: { kz: 0 },
      sprite(o, S, night) { return BILD.kasse[o.state.open > 0 ? 1 : 0][night ? 1 : 0]; },
      overlay(x, y, w, h, s, S) { kundschaftBild(x, y, h, s, S); },
      draw(x, y, w, h, s, S, o, night) {
        kundschaft(x, y, h, s, S);
        box(x, y + 7, w, h - 7, WOOD);
        R(x + 1, y + 8, w - 2, 1, WOOD_L);
        R(x + 3, y + 11, 8, 5, WOOD_D); R(x + 14, y + 11, 9, 5, WOOD_D);
        // Kasse
        box(x + 12, y, 13, 8, GREY);
        R(x + 13, y + 1, 11, 1, GREY_L);
        R(x + 14, y + 2, 7, 2, night ? GLAS_N : '#bfe8c8');
        P(x + 14, y + 5, C.red); P(x + 16, y + 5, C.yellow); P(x + 18, y + 5, C.green); P(x + 20, y + 5, C.blue); P(x + 22, y + 5, GREY_D);
        // Schublade
        const out = s.open > 0 ? 4 : 0;
        box(x + 12 - out, y + 7, 13, 3, GREY_D);
        if (out) { P(x + 9, y + 8, C.yellow); P(x + 11, y + 8, C.yellow); P(x + 10, y + 8, '#fff3b0'); }
      },
      tap(S, o, r) {
        o.state.open = 1.5;
        o.state.kv = ((o.state.kv | 0) + 1) % 4;
        PS.Sim.sfx(ID + ':shop_beep');
        PS.Sim.sfx('ding', { volume: 0.6 });
      },
      tick: verkaufTick,
      use: { need: 'fun', rate: 5, dur: 9, pose: ID + ':verkaufen', slots: [30, -6], stages: STUFEN_KIND,
        start: verkaufStart, end: verkaufEnde },
    },

    // Einkaufswagen: Tippen rollt ihn, mit Figur schieben
    [ID + ':einkaufswagen']: {
      w: 14, h: 14, movable: true, layer: LAYER.SMALL, place: 'beides', tags: ['laden', 'spielzeug'],
      catalog: { group: 'spielen', order: 90, price: 4 },
      sprite(o, S) { return o.state.open > 0 ? anim(BILD.wagenRuckelt, S.time) : occupied(o) ? anim(BILD.wagenFaehrt, S.time) : BILD.wagen; },
      draw(x, y, w, h, s, S, o) {
        const fahrt = s.open > 0 || occupied(o);
        const sh = s.open > 0 ? Math.round(Math.sin(S.time * 16)) : 0;
        x += sh;
        R(x, y, 1, 6, GREY_D); R(x, y, 3, 1, GREY_D);                    // Griff
        R(x + 2, y + 3, 12, 1, GREY_D);                                  // Rand
        R(x + 3, y + 4, 10, 6, GREY_L);                                  // Korb
        R(x + 5, y + 4, 1, 6, GREY); R(x + 8, y + 4, 1, 6, GREY); R(x + 11, y + 4, 1, 6, GREY);
        R(x + 3, y + 7, 10, 1, GREY);
        R(x + 4, y + 1, 3, 3, C.red); R(x + 8, y + 1, 4, 3, BROT); P(x + 9, y + 1, BROT_H);   // Einkäufe
        R(x + 3, y + 10, 10, 1, GREY_D);
        const t = fahrt ? Math.floor(S.time * 8) % 2 : 0;
        R(x + 3, y + 11, 3, 3, C.ink); P(x + 4 + t, y + 12, GREY);
        R(x + 10, y + 11, 3, 3, C.ink); P(x + 11 - t, y + 12, GREY);
      },
      tap(S, o) { o.state.open = 1.2; PS.Sim.sfx('rock', { pitch: 1.4, volume: 0.6 }); },
      use: { need: 'fun', rate: 8, dur: 6, pose: ID + ':schieben', slots: [-4], stages: STUFEN_ALLE },
    },

    // Knettisch: der Teig wabbelt; jedes Tippen eine neue Form (Kugel, Brezel, Hörnchen, Herz)
    [ID + ':knettisch']: {
      w: 24, h: 12, movable: false, layer: LAYER.FURN, place: 'beides', skill: 'kochen', tags: ['baeckerei', 'teig'],
      state: { form: 0 }, persist: ['form'],
      sprite(o, S) { const s = o.state, f = BILD.knet[mod(s.form, 4)]; return s.wiggle > 0 ? anim(f[1], S.time) : f[0]; },
      draw(x, y, w, h, s, S) {
        R(x + 2, y + 5, 2, h - 5, WOOD_D); R(x + w - 4, y + 5, 2, h - 5, WOOD_D);
        box(x, y + 3, w, 3, WOOD); R(x + 1, y + 3, w - 2, 1, WOOD_L);
        R(x + 3, y + 2, 4, 1, MEHL); P(x + 17, y + 2, MEHL); P(x + 20, y + 2, MEHL);
        const wb = s.wiggle > 0 ? Math.round(Math.sin(S.time * 24) * Math.min(1, s.wiggle)) : 0;
        const f = ((s.form | 0) % 4 + 4) % 4, cx = x + 12;
        if (f === 0) { R(cx - 4 - wb, y - 1 + wb, 8 + wb * 2, 3 - wb, TEIG); R(cx - 2, y - 2 + wb, 4, 1, TEIG); P(cx - 2, y - 1, C.white); }
        else if (f === 1) brezel(cx - 3, y - 3 + wb, TEIG, TEIG_D);
        else if (f === 2) { R(cx - 4, y - 1 + wb, 8, 2, TEIG); R(cx - 5, y - 2 + wb, 2, 2, TEIG); R(cx + 3, y - 2 + wb, 2, 2, TEIG); P(cx, y - 1 + wb, TEIG_D); }
        else { R(cx - 3, y - 3 + wb, 2, 2, C.pink); R(cx + 1, y - 3 + wb, 2, 2, C.pink); R(cx - 3, y - 2 + wb, 6, 2, C.pink); R(cx - 2, y, 4, 1, C.pink); P(cx - 2, y - 3 + wb, C.white); }
      },
      tap(S, o, r) {
        const s = o.state;
        s.form = (((s.form | 0) + 1) % 4 + 4) % 4;
        s.wiggle = 1;
        PS.Sim.sfx(ID + ':bake_knead', { pitch: U.rand(0.9, 1.1) });
        K().puff(S, o, ID + ':mehl', r.cx, r.y, 4, { vy: -24, g: 60, life: 0.9, spread: 5 });
      },
      use: { need: 'fun', rate: 9, dur: 6, pose: ID + ':kneten', slots: [12], stages: STUFEN_KIND,
        end(S, c, o, interrupted) {
          if (interrupted) return;
          o.state.form = (((o.state.form | 0) + 1) % 4 + 4) % 4;
          const r = rectOf(o);
          K().puff(S, o, 'sparkle', r.cx, r.y - 2, 4, { spread: 5 });
          K().gefuehl(S, c, 'stolz', 1);
        } },
    },

    // Großer Steinofen: glüht beim Antippen; mit Figur backen → Brezel, Brötchen oder Kuchen
    [ID + ':backofen']: {
      w: 30, h: 30, movable: false, layer: LAYER.TALL, place: 'beides', skill: 'kochen',
      tags: ['baeckerei', 'ofen', 'arbeitsplatz:baeckerei'], state: { form: 0 }, persist: ['form'], resetOnLoad: { on: false },
      sprite(o, S) {
        const s = o.state;
        return s.on ? anim(BILD.ofenAn[mod(s.form, 3)], S.time) : s.open > 0 ? anim(BILD.ofenHeiss, S.time) : BILD.ofen;
      },
      draw(x, y, w, h, s, S, o, night) {
        // Kamin
        R(x + 20, y - 4, 5, 8, STEIN_D); R(x + 21, y - 4, 3, 1, STEIN_L);
        // Kuppel mit Umriss (Rundes aus gestapelten Rechtecken)
        R(x + 8, y, w - 16, 3, C.ink); R(x + 4, y + 2, w - 8, 4, C.ink); R(x + 1, y + 5, w - 2, 14, C.ink);
        R(x + 9, y + 1, w - 18, 2, STEIN); R(x + 5, y + 3, w - 10, 3, STEIN); R(x + 2, y + 6, w - 4, 13, STEIN);
        R(x + 9, y + 1, 5, 1, STEIN_L); R(x + 5, y + 3, 3, 1, STEIN_L); R(x + 2, y + 6, 2, 3, STEIN_L);
        // Fugen
        P(x + 7, y + 9, STEIN_D); P(x + 13, y + 8, STEIN_D); P(x + 20, y + 9, STEIN_D); P(x + 25, y + 12, STEIN_D); P(x + 4, y + 14, STEIN_D);
        // Sockel
        box(x, y + 18, w, h - 18, STEIN_D);
        R(x + 1, y + 19, w - 2, 1, STEIN);
        // Öffnung, glüht an oder nach dem Antippen
        const heiss = s.on || s.open > 0;
        R(x + 9, y + 11, 12, 10, C.ink); R(x + 11, y + 10, 8, 1, C.ink);
        R(x + 10, y + 12, 10, 8, heiss ? GLUT : OFEN_INNEN);
        if (heiss) { R(x + 11, y + 15, 8, 4, GLUT_K); P(x + 12 + (Math.floor(S.time * 2) % 2) * 5, y + 14, C.lightWarm); }
        if (s.on) gebaeck(((s.form | 0) % 3 + 3) % 3, x + 11, y + 14);
        // Schieber
        R(x + 24, y + 20, 1, 8, WOOD_D); R(x + 22, y + 26, 5, 2, WOOD);
      },
      tap(S, o, r) {
        o.state.open = 1.6;
        PS.Sim.sfx(ID + ':oven_whoosh');
        K().puff(S, o, 'steam', r.x + 22, r.y - 4, 2, { vy: -14, life: 1.4 });
      },
      use: { need: 'hunger', rate: 6, dur: 6, pose: 'cook', slots: [-6], stages: STUFEN_GROSS, turnOn: true,
        sfx: ID + ':oven_whoosh',
        end(S, c, o, interrupted) {
          if (!occupied(o, c.id)) o.state.on = false;
          if (!interrupted) K().backen(S, c, o);
        } },
    },

    // Vitrine mit Gebäck: Tippen lässt ein Gebäck hüpfen und die Glocke klingeln; dahinter verkaufen
    [ID + ':vitrine']: {
      w: 30, h: 18, movable: false, layer: LAYER.FURN, place: 'beides',
      tags: ['baeckerei', 'theke', 'arbeitsplatz:baeckerei'], state: { kz: 0, kv: 1, kunde: 0, vk: 0, form: 0 },
      persist: ['form'], resetOnLoad: { kz: 0 },
      sprite(o, S, night) {
        const s = o.state, d = hupf(s, S, false), n = night ? 1 : 0;
        return d ? BILD.vitrineHop[mod(s.form, 3)][d - 1][n] : BILD.vitrine[n];
      },
      overlay(x, y, w, h, s, S) { kundschaftBild(x, y, h, s, S); },
      draw(x, y, w, h, s, S, o, night) {
        kundschaft(x, y, h, s, S);
        box(x, y + 9, w, h - 9, WOOD);
        R(x + 1, y + 10, w - 2, 1, WOOD_L);
        R(x + 3, y + 12, w - 6, 4, WOOD_D);
        box(x, y, w, 10, night ? GLAS_N : GLAS);
        R(x + 1, y + 1, w - 2, 1, C.white);
        R(x + 1, y + 6, w - 2, 1, GREY_L);
        const hop = s.wiggle > 0 ? Math.round(Math.abs(Math.sin(S.time * 20)) * 2) : 0;
        const f = ((s.form | 0) % 3 + 3) % 3;
        gebaeck(0, x + 2, y + 1 - (f === 0 ? hop : 0));
        gebaeck(1, x + 11, y + 1 - (f === 1 ? hop : 0));
        gebaeck(2, x + 20, y + 1 - (f === 2 ? hop : 0));
      },
      tap(S, o) {
        const s = o.state;
        s.form = (((s.form | 0) + 1) % 3 + 3) % 3;
        s.wiggle = 1; s.open = 1.4; s.kv = ((s.kv | 0) + 1) % 4;
        PS.Sim.sfx(ID + ':shop_bell');
      },
      tick: verkaufTick,
      use: { need: 'fun', rate: 5, dur: 9, pose: ID + ':verkaufen', slots: [34, -6], stages: STUFEN_KIND,
        start: verkaufStart, end: verkaufEnde },
    },

    // Cafétisch mit zwei Hockern: Tasse klirrt; mit Figur Kuchen essen (Kuchen 1 Münze, sonst gratis Brötchen)
    [ID + ':cafetisch']: {
      w: 30, h: 12, movable: true, layer: LAYER.FURN, place: 'beides', tags: ['tisch', 'essen', 'baeckerei', 'cafe'],
      catalog: { group: 'essen', order: 60, price: 5 }, state: { kuchen: 1 }, persist: ['kuchen'],
      sprite(o) { const s = o.state; return BILD.cafe[occupied(o) ? (s.kuchen ? 1 : 2) : 0][s.open > 0 ? 1 : 0]; },
      draw(x, y, w, h, s, S, o) {
        // Hocker
        box(x + 1, y + 6, 7, 2, C.red); R(x + 4, y + 8, 1, 4, WOOD_D);
        box(x + 22, y + 6, 7, 2, C.red); R(x + 25, y + 8, 1, 4, WOOD_D);
        // Tisch
        box(x + 8, y + 2, 14, 3, C.white); R(x + 9, y + 2, 12, 1, '#fff3e0');
        R(x + 14, y + 5, 2, 6, WOOD_D); R(x + 11, y + 11, 8, 1, WOOD_D);
        // Tasse
        const hb = s.open > 0 ? 1 : 0;
        R(x + 10, y - 1 - hb, 3, 3, C.white); P(x + 13, y - hb, C.white); P(x + 11, y - 1 - hb, '#c98b55');
        // Kuchen oder Brötchen, wenn jemand sitzt
        if (occupied(o)) gebaeck(s.kuchen ? 2 : 1, x + 15, y - 3);
      },
      tap(S, o) { o.state.open = 0.6; PS.Sim.sfx(ID + ':cup_clink'); },
      use: { need: 'hunger', rate: 11, dur: 6, pose: 'sit_eat', slots: [6, 24], sitY: 6, stages: STUFEN_ALLE, sfx: 'eat',
        start(S, c, o) {
          // Kuchen ist eine Leckerei (1 Münze); reicht es nicht, gibt es freundlich ein Brötchen (gratis)
          const k = K();
          o.state.kuchen = PS.Wallet.pay(S, k.preis(ID + ':kuchen'), { why: ID + ':cafe' }) ? 1 : 0;
          if (o.state.kuchen && PS.Wallet.enabled(S)) k.muenzen(S, o, c.x, c.y - 16, 1);
        },
        end(S, c, o, interrupted) { if (!interrupted) K().gefuehl(S, c, 'zufrieden', 2); } },
    },

    // Liege mit Papierrolle und Praxis-Teddy. Tippen: Untersuchung am Teddy durchwechseln (raschelt).
    [ID + ':liege']: {
      w: 30, h: 14, movable: false, layer: LAYER.FURN, place: 'beides', skill: 'lernen',
      tags: ['praxis', 'liege', 'arbeitsplatz:praxis'], state: { unters: 0, pflaster: 0 }, persist: ['unters', 'pflaster'],
      sprite(o) {
        const s = o.state, step = mod(s.unters, 5), zeig = s.open > 0;
        if (occupied(o)) return zeig ? BILD.liegeBelegtZeig[step] : BILD.liegeBelegt;
        if (!zeig) return BILD.liege[s.pflaster ? 1 : 0];
        return step === 4 ? BILD.liegeSticker : BILD.liegeZeig[step][s.pflaster ? 1 : 0];
      },
      draw(x, y, w, h, s, S, o) {
        R(x + 2, y + 9, 2, 5, GREY_D); R(x + w - 4, y + 9, 2, 5, GREY_D);
        box(x, y + 5, w, 5, LIEGE, LIEGE_D);
        R(x + 1, y + 5, w - 2, 1, C.white);
        R(x + 4, y + 4, w - 8, 2, PAPIER);                       // Papier
        box(x + w - 4, y + 3, 4, 4, PAPIER, GREY);               // Rolle
        box(x + 1, y + 2, 7, 4, '#f7e6ee');                      // Kissen
        const step = ((s.unters | 0) % 5 + 5) % 5;
        const zeig = s.open > 0;
        if (!occupied(o)) {
          const tx = x + 15, ty = y - 4;
          teddy(tx, ty);
          if (s.pflaster || (zeig && step === 4)) { P(tx + 1, ty + 6, C.yellow); R(tx, ty + 7, 3, 1, C.yellow); P(tx + 1, ty + 8, C.yellow); }
          if (zeig) {
            if (step === 0) { R(tx + 9, ty - 2, 1, 6, GREY_D); R(tx + 6, ty - 2, 3, 1, GREY_D); R(tx + 4, ty + 6, 2, 2, GREY); }
            else if (step === 1) { R(tx - 3, ty - 2, 2, 11, C.yellow); P(tx - 2, ty, C.ink); P(tx - 2, ty + 3, C.ink); P(tx - 2, ty + 6, C.ink); }
            else if (step === 2) { R(tx + 9, ty + 1, 3, 2, GREY); P(tx + 8, ty + 1, C.lightWarm); P(tx + 7, ty + 1, '#fff3b0'); }
            else if (step === 3) { R(tx + 10, ty + 4, 3, 2, GREY); P(tx + 9, ty + 4, C.lightWarm); P(tx + 8, ty + 4, '#fff3b0'); }
          }
        } else if (zeig) {
          // Werkzeug über der liegenden Figur
          const px = x + 10, py = y - 3;
          if (step === 0) { R(px, py - 4, 1, 5, GREY_D); R(px, py - 4, 3, 1, GREY_D); R(px + 2, py, 2, 2, GREY); }
          else if (step === 1) R(px - 6, py + 1, 12, 2, C.yellow);
          else if (step === 4) { P(px + 1, py - 1, C.yellow); R(px, py, 3, 1, C.yellow); P(px + 1, py + 1, C.yellow); }
          else { R(px - 2, py - 3, 3, 2, GREY); P(px - 2, py - 1, C.lightWarm); }
        }
      },
      tap(S, o, r) {
        const s = o.state;
        s.unters = (((s.unters | 0) + 1) % 5 + 5) % 5;
        s.open = 1.6;
        if (s.unters === 4) s.pflaster = 1;
        PS.Sim.sfx(ID + ':paper_rustle', { volume: 0.6 });
        K().untersuchungsTon(S, o, s.unters);
        if (s.unters === 4) K().puff(S, o, 'sparkle', r.x + 18, r.y, 4, { spread: 4 });
      },
      use: { need: 'energy', rate: 5, dur: 8, pose: 'lie', slots: [15], sitY: 9, stages: STUFEN_ALLE,
        sfx: ID + ':paper_rustle',
        fx: { every: 1.6, run(S, c, o) {
          const s = o.state;
          s.unters = (((s.unters | 0) + 1) % 5 + 5) % 5;
          s.open = 1.5;
          K().untersuchungsTon(S, o, s.unters);
        } },
        end(S, c, o, interrupted) { if (!interrupted) K().untersuchen(S, c, o); } },
    },

    // Waage ohne Zahl: der Zeiger wippt
    [ID + ':waage']: {
      w: 12, h: 10, movable: true, layer: LAYER.SMALL, place: 'beides', skill: 'lernen', tags: ['praxis', 'waage'],
      sprite(o, S) {
        const s = o.state;
        let k = 0;
        if (s.open > 0) k = Math.round(Math.sin(S.time * 9) * 2 * Math.min(1, s.open));
        else if (occupied(o)) k = 1;
        return BILD.waage[Math.max(-2, Math.min(2, k)) + 2];
      },
      draw(x, y, w, h, s, S, o) {
        box(x, y + 7, w, 3, GREY);
        R(x + 1, y + 7, w - 2, 1, GREY_L);
        R(x + 5, y + 4, 2, 3, GREY_D);
        box(x + 2, y - 2, 8, 7, C.white);
        // Zeiger aus fester Tabelle (kein Drehen): -2..2
        let k = 0;
        if (s.open > 0) k = Math.round(Math.sin(S.time * 9) * 2 * Math.min(1, s.open));
        else if (occupied(o)) k = 1;
        P(x + 6, y + 2, C.red);
        P(x + 6 + (k > 0 ? 1 : k < 0 ? -1 : 0), y + 1, C.red);
        P(x + 6 + k, y, C.red);
        P(x + 3, y, C.inkSoft); P(x + 8, y, C.inkSoft);
      },
      tap(S, o) { o.state.open = 1.4; PS.Sim.sfx(ID + ':scale_boing'); },
      use: { need: null, dur: 2.5, pose: ID + ':stehen', slots: [6], sitY: 3, stages: STUFEN_ALLE,
        start(S, c, o) { o.state.open = 2.5; K().ton(S, o, ID + ':scale_boing'); },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          const r = rectOf(o);
          K().puff(S, o, 'sparkle', r.cx, r.y - 4, 4, { spread: 5 });
          K().ton(S, o, 'ding', { volume: 0.4, pitch: 1.3 });
        } },
    },

    // Feuerwehrauto: Leiter fährt aus, Blaulicht, leises Tatütata; löscht das Lagerfeuer, holt das Kätzchen
    // vom Baum oder gießt die Blumen (Regenbogen im Sprühnebel)
    [ID + ':feuerwehrauto']: {
      w: 44, h: 30, movable: false, layer: LAYER.FURN, place: 'beides',
      tags: ['feuerwache', 'fahrzeug', 'arbeitsplatz:feuerwache'], state: { leiter: 0, blau: 0, rb: 0, spritz: 0 },
      resetOnLoad: { leiter: 0, blau: 0, rb: 0, spritz: 0 },
      sprite(o, S, night) { return o.state.blau > 0 ? anim(BILD.autoBlau[night ? 1 : 0], S.time) : BILD.auto[night ? 1 : 0]; },
      // Auflagen am Auto-Anker (x, y+h): Regenbogen (eingeblendet), Wasserstrahl, ausgefahrene Leiter
      overlay(x, y, w, h, s, S) {
        const Sp = PS.Sprites, g = Art.g();
        if (s.rb > 0 && Sp && Sp.drawable(BILD.regenbogen)) {
          OPT_RB.alpha = Math.min(1, s.rb) * 0.7;
          Sp.draw(g, BILD.regenbogen, x, y + h, OPT_RB);
        }
        if (s.spritz > 0) bild(BILD.strahl, x, y + h);
        const st = leiterStufe(s);
        if (st) bild(BILD.leiter[st], x, y + h);
      },
      tick(S, o, dt) {
        const s = o.state;
        if (s.leiter > 0) s.leiter = Math.max(0, s.leiter - dt);
        if (s.blau > 0) s.blau = Math.max(0, s.blau - dt);
        if (s.rb > 0) s.rb = Math.max(0, s.rb - dt);
        if (s.spritz > 0) s.spritz = Math.max(0, s.spritz - dt);
      },
      draw(x, y, w, h, s, S, o, night) {
        const g = Art.g();
        // Regenbogen im Sprühnebel (rechts vom Auto)
        if (s.rb > 0 && g) {
          g.globalAlpha = Math.min(1, s.rb) * 0.7;
          for (let i = 0; i < 5; i++) {
            const bx = x + w + 2 + i, by = y + 2 + i, bw = 22 - i * 2;
            R(bx, by, bw, 1, REGENBOGEN[i]); R(bx, by, 1, 12 - i, REGENBOGEN[i]); R(bx + bw - 1, by, 1, 12 - i, REGENBOGEN[i]);
          }
          g.globalAlpha = 1;
        }
        // Wasserstrahl (feste Punkte eines Bogens)
        if (s.spritz > 0) {
          for (let i = 0; i < 8; i++) {
            const t = i / 7;
            P(x + w - 2 + Math.round(t * 22), y + 12 - Math.round(t * (1 - t) * 24) + Math.round(t * 10), WASSER);
          }
        }
        // Aufbau hinten, Fahrerhaus vorn links
        box(x + 12, y + 10, w - 12, 16, FW);
        R(x + 13, y + 11, w - 14, 1, FW_L);
        R(x + 15, y + 14, 8, 8, FW_D); R(x + 25, y + 14, 8, 8, FW_D); R(x + 16, y + 15, 6, 1, FW_L); R(x + 26, y + 15, 6, 1, FW_L);
        R(x + 35, y + 14, 6, 6, GREY); R(x + 37, y + 16, 2, 2, GREY_D);   // Schlauchrolle
        box(x, y + 8, 14, 18, FW);
        R(x + 1, y + 9, 12, 1, FW_L);
        box(x + 2, y + 10, 8, 6, night ? GLAS_N : GLAS);
        P(x + 3, y + 11, C.white);
        R(x + 1, y + 22, 3, 2, C.lightWarm);                              // Scheinwerfer
        R(x, y + 25, w, 1, FW_D);
        // Blaulicht 3×2, höchstens 2 Hz
        const an = s.blau > 0 && Math.floor(S.time * 4) % 2 === 0;
        R(x + 5, y + 6, 3, 2, an ? BLAU_AN : BLAU_AUS);
        // Leiter: liegend oder schräg ausgefahren zum Baum
        const ext = s.leiter > 0 ? Math.min(1, (3 - s.leiter) * 1.5, s.leiter * 1.5) : 0;
        const n = Math.round(ext * 17);
        if (n < 2) {
          R(x + 14, y + 7, 28, 2, GREY_L); for (let i = 0; i < 6; i++) P(x + 16 + i * 4, y + 7, GREY);
        } else {
          for (let i = 0; i < n; i++) R(x + 38 + i * 2, y + 8 - i * 2, 3, 2, GREY_L);
          for (let i = 1; i < n; i += 3) P(x + 39 + i * 2, y + 8 - i * 2, GREY);
          R(x + 36, y + 7, 6, 3, GREY);
        }
        // Räder
        const t = Math.floor(S.time * 8) % 2 && s.blau > 0 ? 1 : 0;
        rad(x + 4, y + 23, t); rad(x + 32, y + 23, t);
      },
      tap(S, o) {
        const k = K(), s = o.state;
        s.blau = 4;
        k.sirene(S, o, true);
        const loc = o.loc || 'zuhause';
        const feuer = k.finde(S, ID + ':lagerfeuer', loc), baum = k.finde(S, ID + ':baum', loc);
        if (feuer && feuer.state.brennt) { s.spritz = 1.2; k.loeschen(S, feuer, o); }
        else if (baum && baum.state.katze) k.rettungStarten(S, baum, o);
        else {
          s.leiter = 3; s.spritz = 1.2; s.rb = 2.5;
          PS.Sim.sfx(ID + ':fire_ladder');
          const bl = k.finde(S, ID + ':blumenkasten', loc);
          if (bl) { bl.state.wiggle = 1.2; bl.state.open = 1.6; const r = rectOf(bl); k.puff(S, bl, 'flower', r.cx, r.y, 2, { spread: 5, vy: -16 }); }
        }
      },
      use: { need: 'fun', rate: 9, dur: 6, pose: ID + ':spritzen', slots: [48], stages: STUFEN_KIND,
        start(S, c, o) {
          const k = K(), s = o.state, loc = o.loc || 'zuhause';
          s.blau = 4; s.spritz = 2; c.dir = 1;
          const feuer = k.finde(S, ID + ':lagerfeuer', loc), baum = k.finde(S, ID + ':baum', loc);
          const gross = PS.Life.stage(c) !== 'kind';
          if (feuer && feuer.state.brennt && gross) { k.sirene(S, o, false); k.loeschen(S, feuer, c); }
          else if (baum && baum.state.katze && gross) k.rettungStarten(S, baum, o);
          else { s.rb = 3; const bl = k.finde(S, ID + ':blumenkasten', loc); if (bl) { bl.state.wiggle = 1.5; bl.state.open = 3; } }
        },
        end(S, c, o, interrupted) { if (!interrupted) { o.state.rb = Math.max(o.state.rb, 2); K().gefuehl(S, c, 'stolz', 2); } } },
    },

    // Rutschstange aus Messing (vom Loch in der Decke bis zum Boden): Glanz läuft hinunter; mit Figur rutschen
    [ID + ':rutschstange']: {
      w: 10, h: 72, movable: false, layer: LAYER.TALL, place: 'beides', tags: ['feuerwache'],
      sprite(o) {
        const s = o.state;
        return s.open > 0 ? BILD.stangeGlanz[Math.max(0, Math.min(3, Math.floor((1 - s.open / 1.2) * 4)))] : BILD.stange;
      },
      draw(x, y, w, h, s) {
        R(x + 4, y, 2, h - 2, MESSING);
        R(x + 4, y, 1, h - 2, MESSING_L);
        if (s.open > 0) R(x + 4, y + Math.round((1 - s.open / 1.2) * (h - 6)), 2, 3, C.white);
        box(x, y + h - 3, w, 3, C.red);
      },
      tap(S, o) { o.state.open = 1.2; PS.Sim.sfx(ID + ':fire_pole', { volume: 0.6 }); },
      use: { need: 'fun', rate: 12, dur: 2.4, pose: ID + ':rutschen', slots: [5], stages: STUFEN_KIND, sfx: ID + ':fire_pole' },
    },

    // Kleines Lagerfeuer (03 §1.10): Steinkreis, Flammen höchstens 8×8, flackert nur in der Form.
    // Kann nichts entzünden. Links ein Löscheimer und Abstand: Wer löscht, steht ≥ 12 px vor den Flammen.
    [ID + ':lagerfeuer']: {
      w: 24, h: 14, movable: false, layer: LAYER.SMALL, place: 'aussen', tags: ['feuer', 'lagerfeuer'],
      state: { brennt: 1, aus: 0 }, persist: ['brennt'], resetOnLoad: { aus: 0 },
      sprite(o, S) {
        const s = o.state;
        const st = s.brennt ? 3 : s.aus > 0 ? Math.min(3, Math.ceil(s.aus * 3)) : 0;
        return BILD.feuer[st][Math.floor(S.time * 3) % 3];
      },
      tick(S, o, dt) {
        const s = o.state;
        if (s.aus > 0) {
          s.aus = Math.max(0, s.aus - dt);
          if (s.aus === 0) {
            const k = K(), r = rectOf(o);
            k.puff(S, o, 'steam', r.x + 17, r.y + 6, 3, { vy: -12, life: 1.6 });
            k.puff(S, o, 'sparkle', r.x + 17, r.y + 4, 5, { spread: 6 });
            k.ton(S, o, 'stove', { volume: 0.4 });
            k.ton(S, o, 'sparkle');
          }
        } else if (s.brennt) {
          s._rauch = (s._rauch || 0) - dt;
          if (s._rauch <= 0) {
            s._rauch = 0.7;
            const r = rectOf(o);
            K().puff(S, o, 'steam', r.x + 17, r.y, 1, { vy: -10, vx: 2, life: 1.8 });
          }
        }
      },
      draw(x, y, w, h, s, S) {
        // Löscheimer
        box(x + 1, y + 8, 6, 6, C.blue); R(x + 2, y + 9, 4, 1, WASSER); P(x + 1, y + 7, GREY_D); P(x + 6, y + 7, GREY_D);
        const fx = x + 10;
        // Holz und Steine
        R(fx + 3, y + 10, 8, 2, C.brown); R(fx + 5, y + 9, 4, 1, U.mix(C.brown, C.ink, 0.3));
        R(fx, y + 11, 3, 3, STEIN); R(fx + 4, y + 12, 3, 2, STEIN_D); R(fx + 8, y + 12, 3, 2, STEIN); R(fx + 11, y + 11, 3, 3, STEIN_D);
        P(fx, y + 11, STEIN_L); P(fx + 8, y + 12, STEIN_L);
        // Flammen: Form wechselt (1 Formzyklus/s), Größe nach Stufe (Löschen: 3 → 1)
        let st = s.brennt ? 3 : s.aus > 0 ? Math.ceil(s.aus * 3) : 0;
        if (st > 3) st = 3;
        if (st > 0) {
          const f = Math.floor(S.time * 3) % 3, cx = fx + 7, base = y + 10;
          const hgt = st === 3 ? 8 : st === 2 ? 5 : 3, wd = st === 3 ? 8 : st === 2 ? 6 : 4;
          const lean = f === 0 ? 0 : f === 1 ? -1 : 1;
          R(cx - (wd >> 1), base - hgt + 2, wd, hgt - 2, C.red);
          R(cx - (wd >> 1) + 1 + (lean < 0 ? -1 : 0), base - hgt, wd - 2, 2, C.red);
          R(cx - (wd >> 1) + 1, base - hgt + 2, wd - 2, hgt - 3, C.orange);
          if (hgt > 3) R(cx - 1 + lean, base - hgt + 1, 2, hgt - 2, C.orange);
          R(cx - 1, base - (hgt >> 1), 2, (hgt >> 1) - 1, C.yellow);
        } else {
          P(fx + 6, y + 9, '#8a8a95'); P(fx + 8, y + 9, '#8a8a95');
        }
      },
      tap(S, o, r) {
        const k = K(), s = o.state;
        if (s.brennt) {
          k.ton(S, o, ID + ':fire_crackle', { volume: 0.7 });
          // Tippen ruft die Feuerwehr: Blaulicht, kurzes Tatütata, Wasser vom Auto
          const auto = k.finde(S, ID + ':feuerwehrauto', o.loc || 'zuhause');
          if (auto) { auto.state.blau = 4; auto.state.spritz = 1.2; k.sirene(S, auto, true); k.loeschen(S, o, auto); }
          else s.wiggle = 1;
        } else {
          s.wiggle = 1;
          PS.Sim.sfx('tap', { pitch: 0.8 });
          K().puff(S, o, 'sparkle', r.x + 17, r.y + 8, 2, { spread: 3 });
        }
      },
      use: { need: 'fun', rate: 6, dur: 2.4, pose: ID + ':spritzen', slots: [-6], stages: STUFEN_GROSS,
        start(S, c, o) { c.dir = 1; },
        end(S, c, o, interrupted) { if (!interrupted) K().loeschen(S, o, c); } },
    },

    // Baum am Platz (03 §1.5: 40×76). Tippen schüttelt Blätter; manchmal sitzt ein Kätzchen oben.
    [ID + ':baum']: {
      w: 40, h: 76, movable: false, layer: LAYER.TALL, place: 'aussen', tags: ['baum', 'feuerwache'],
      state: { katze: 0, rettung: 0 }, persist: ['katze'], resetOnLoad: { rettung: 0 },
      sprite(o, S) { return baumBild(o.state, S); }, spriteTheme: true,
      overlay(x, y, w, h, s, S) {
        if (!s.katze) return;
        if (s.rettung > 0) bild(BILD.rettung[Math.max(0, Math.min(3, Math.floor((1.6 - s.rettung) / 1.6 * 4)))], x, y + h);
        else if (baumSway(S)) bild(BILD.kaetzchen, x, y + h);
      },
      tick(S, o, dt) {
        const s = o.state;
        if (s.rettung > 0) {
          s.rettung = Math.max(0, s.rettung - dt);
          if (s.rettung === 0 && s.katze) K().gerettet(S, o);
        }
      },
      draw(x, y, w, h, s, S) {
        const laub = Art.theme('laub', C.green), laubD = Art.theme('laubDunkel', C.grassDark), laubH = Art.theme('laubHell', C.grassLight);
        const sway = Math.round(Math.sin(S.time * 0.8) * 0.6);
        R(x + 17, y + 40, 6, h - 40, C.woodDark); R(x + 17, y + 40, 2, h - 40, C.wood);
        R(x + 12, y + 46, 6, 2, C.woodDark);                       // Ast links
        const cx = x + sway;
        R(cx + 4, y + 10, 32, 30, laubD);
        R(cx + 8, y + 4, 24, 8, laubD); R(cx + 1, y + 16, 38, 18, laubD);
        R(cx + 6, y + 8, 26, 26, laub); R(cx + 3, y + 18, 33, 12, laub); R(cx + 12, y + 3, 16, 6, laub);
        R(cx + 9, y + 8, 8, 4, laubH); R(cx + 6, y + 16, 5, 3, laubH); P(cx + 26, y + 12, laubH); P(cx + 30, y + 22, laubH);
        if (s.katze) {
          // Kätzchen auf dem Ast; bei der Rettung klettert es herunter
          const k = s.rettung > 0 ? (1.6 - s.rettung) / 1.6 : 0;
          const kx = x + 4 - Math.round(k * 8), ky = y + 39 + Math.round(k * 30);
          R(kx, ky, 6, 4, KATZE); R(kx + 1, ky + 1, 4, 1, KATZE_D);
          R(kx + 4, ky - 3, 4, 4, KATZE); P(kx + 4, ky - 4, KATZE); P(kx + 7, ky - 4, KATZE);
          P(kx + 5, ky - 2, C.ink); P(kx + 7, ky - 1, C.cheek); R(kx - 1, ky - 2, 1, 4, KATZE);
        }
      },
      tap(S, o, r) {
        const s = o.state;
        s.wiggle = 1.5;
        PS.Sim.sfx('leaves');
        K().puff(S, o, 'leaf', r.cx, r.y + 20, 6, { spread: 16, vy: 4, g: 10, life: 2.4 });
        if (s.katze) PS.Sim.sfx('meow', { pitch: 1.5, volume: 0.7 });
      },
    },

    // Laterne (neue Orte brauchen ein antippbares Licht, 03 §1.8); leuchtet nachts im Glanz-Durchgang
    [ID + ':laterne']: {
      w: 10, h: 30, movable: false, layer: LAYER.TALL, place: 'aussen', tags: ['licht', 'laterne'],
      state: { on: true },
      sprite(o) { return BILD.laterne[o.state.on ? 1 : 0]; },
      draw(x, y, w, h, s, S, o, night) {
        R(x + 4, y + 8, 2, h - 10, GREY_D); R(x + 2, y + h - 2, 6, 2, GREY_D);
        box(x + 1, y + 1, 8, 7, s.on ? C.lightWarm : GREY_L, GREY_D);
        R(x + 2, y, 6, 1, GREY_D); P(x + 4, y - 1, GREY_D);
        if (s.on) P(x + 3, y + 3, C.white);
      },
      tap: 'light',
    },

    // Bank an der Bushaltestelle
    [ID + ':bank']: {
      w: 26, h: 10, movable: false, layer: LAYER.FURN, place: 'beides', tags: ['sitzen', 'bank'],
      sprite: BILD.bank,
      draw(x, y, w, h) {
        box(x, y, w, 3, C.green); R(x + 1, y, w - 2, 1, '#9be29a');
        box(x, y + 4, w, 3, C.green);
        R(x + 3, y + 7, 2, 3, GREY_D); R(x + w - 5, y + 7, 2, 3, GREY_D);
      },
      tap: 'wiggle',
      use: { need: 'energy', rate: 5, dur: 6, pose: 'sit', slots: [7, 19], sitY: 4, stages: STUFEN_ALLE },
    },

    // Blumenkasten vor der Feuerwache: der Schlauch gießt ihn
    [ID + ':blumenkasten']: {
      w: 16, h: 10, movable: true, layer: LAYER.SMALL, place: 'beides', tags: ['blumen', 'deko'],
      sprite(o) { return BILD.blumen[o.state.open > 0 ? 1 : 0]; },
      draw(x, y, w, h, s) {
        const up = s.open > 0 ? 1 : 0;
        R(x + 3, y + 2 - up, 1, 3, C.grassDark); R(x + 8, y + 1 - up, 1, 4, C.grassDark); R(x + 12, y + 2 - up, 1, 3, C.grassDark);
        R(x + 2, y + 1 - up, 3, 2, C.pink); R(x + 7, y - up, 3, 2, C.yellow); R(x + 11, y + 1 - up, 3, 2, C.red);
        P(x + 3, y + 1 - up, C.white); P(x + 8, y - up, C.white);
        box(x, y + 5, w, 5, WOOD); R(x + 1, y + 5, w - 2, 1, WOOD_L);
        if (s.open > 0) { P(x + 5, y + 4, WASSER); P(x + 10, y + 3, WASSER); }
      },
      tap: 'bloom',
    },

    // Gekauftes Spielzeug, abgestellt als Ding (Tag 'ding'): auf eine Figur ziehen = in die Hand
    [ID + ':ball_ding']: {
      w: 8, h: 8, movable: true, layer: LAYER.SMALL, place: 'beides', tags: ['ding', 'spielzeug'], item: ID + ':ball',
      sprite(o, S) {
        const s = o.state;
        const hop = s.open > 0 ? Math.round(Math.abs(Math.sin(S.time * 10)) * 4 * Math.min(1, s.open)) : 0;
        return hop ? BILD.ballHop[Math.min(4, hop) - 1] : BILD.ball;
      },
      draw(x, y, w, h, s, S) {
        const hop = s.open > 0 ? Math.round(Math.abs(Math.sin(S.time * 10)) * 4 * Math.min(1, s.open)) : 0;
        R(x + 1, y - hop, 6, 8, C.blue); R(x, y + 1 - hop, 8, 6, C.blue);
        R(x, y + 3 - hop, 8, 2, C.white); P(x + 2, y + 1 - hop, '#9cc4ec');
      },
      tap(S, o) { o.state.open = 1; PS.Sim.sfx('pop', { pitch: 1.2 }); },
    },
    [ID + ':teddy_ding']: {
      w: 10, h: 12, movable: true, layer: LAYER.SMALL, place: 'beides', tags: ['ding', 'spielzeug'], item: ID + ':teddy',
      sprite: BILD.teddy,
      draw(x, y) { teddy(x + 1, y + 3); },
      tap(S, o) { o.state.wiggle = 1; PS.Sim.sfx('giggle', { pitch: 1.4, volume: 0.6 }); },
    },
  };

  // ---------------------------------------------------------------------------
  // Platzierungen im eigenen Ort (Lage passt zu 20-ort.js)
  const at = (name, type, x) => ({ id: ID + ':' + name, type: ID + ':' + type, loc: LOC, level: 0, x });
  // Auf der kleinen Empore bleiben die tatsächlich benutzten Tische und
  // Sitzplätze getrennt von den verschiebbaren Tischen im Erdgeschoss.
  const tisch = types[ID + ':cafetisch'], empore = ID + ':cafegalerie';
  types[empore] = Object.assign({}, tisch, {
    wall: 30, movable: false, catalog: null, use: Object.assign({}, tisch.use, { sitY: tisch.use.sitY + 30 }),
  });
  K().cafePlaetze = function (S) {
    const bedarf = Math.max(PS.Haushalt.groessteFamilie(S), PS.Loc.count(S, LOC, 'chars'));
    for (let i = 0; i < 2; i++) {
      const x = 296 + 30 * i, id = empore + (i + 1), o = PS.Sim.findObj(S, id);
      if (bedarf > 4 + 2 * i) {
        if (!o && PS.World.isFree(LOC, 0, x, tisch.w, S, null, empore))
          PS.World.addObject(S, { id, type: empore, loc: LOC, level: 0, x });
      } else if (o && o.type === empore && !o.held && !(o.occ && o.occ.some(Boolean))) {
        PS.World.removeObject(S, id, ID + ':galerie-frei');
      }
    }
  };
  const placements = [
    at('bank', 'bank', 6), at('laterne1', 'laterne', 34),
    // Kaufladen (Innenraum 52–196)
    at('regal1', 'ladenregal', 54), at('regal2', 'ladenregal', 80), at('wagen', 'einkaufswagen', 112), at('kasse', 'kasse', 152),
    // Bäckerei (Innenraum 212–356)
    at('knettisch', 'knettisch', 212), at('backofen', 'backofen', 236), at('vitrine', 'vitrine', 266),
    at('cafetisch', 'cafetisch', 326), at('familientisch', 'cafetisch', 296),
    // Praxis (Innenraum 372–504)
    at('liege', 'liege', 392), at('waage', 'waage', 446), at('wartebank', 'bank', 464),
    // Feuerwache (Innenraum 520–652)
    at('rutschstange', 'rutschstange', 528), at('feuerwehrauto', 'feuerwehrauto', 600),
    // Platz rechts: Blumen, Baum, Laterne, Lagerfeuer
    at('blumen', 'blumenkasten', 660), at('baum', 'baum', 680), at('laterne2', 'laterne', 724), at('lagerfeuer', 'lagerfeuer', 742),
  ];

  // Bei älteren Spielständen nur die unveränderte Aufstellung verschieben.
  // Eigene Möbel und verschobene Cafétische bleiben immer am bisherigen Platz.
  K().erneuern = function (S) {
    const alt = [216, 248, 292, 324];
    const auslage = placements.filter(p => ['knettisch', 'backofen', 'vitrine', 'cafetisch'].includes(p.id.slice(6)));
    const altMoebel = auslage.map(p => PS.Sim.findObj(S, p.id));
    if (!PS.Sim.findObj(S, ID + ':familientisch') &&
        altMoebel.every((o, i) => o && o.loc === LOC && o.type === auslage[i].type && o.x === alt[i]) &&
        !S.objects.some(o => o.loc === LOC && !altMoebel.includes(o) && o.x < 356 && o.x + (PS.R.types[o.type] || { w: 1 }).w > 212)) {
      const neu = PS.World.addObject(S, placements.find(p => p.id === ID + ':familientisch'));
      if (neu) altMoebel.forEach((o, i) => { o.x = auslage[i].x; });
    }
    const bank = placements.find(p => p.id === ID + ':wartebank');
    if (!PS.Sim.findObj(S, bank.id) && PS.World.isFree(LOC, 0, bank.x, 26, S, null, bank.type)) PS.World.addObject(S, bank);
  };
  PS.Packs.addTo(ID, { types, placements });
})(globalThis.PS = globalThis.PS || {});
