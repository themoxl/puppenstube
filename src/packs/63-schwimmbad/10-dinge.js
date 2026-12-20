// Pack „Schwimmbad“, Teil 2: Dinge (02 §4.2), Hand-Dinge (§4.20), Posen (§4.5) und Badezeug (charLayers).
// Becken liegen im Boden: gezeichnet wird unter der Bodenlinie (Wasser von der Bodenlinie abwärts); Figuren im
// Wasser haben Posen mit behind und anchor, das Wasser davor verdeckt Beine und Bauch. Kein Text im Bild.
// Animationen hängen an S.time und kurzen state-Feldern (open, wiggle, welle, _ws …), nie am Zufall.
// HD (plan/04 H2 Teil 2): alle 13 Typen haben sprite (Frames aus art/schwimmbad.json), Bewegtes im overlay (A.spr,
// Glitzern R2); Hand-Dinge item.*, Posen-Zusätze pose.*.over; Badezeug (charLayers) zeichnet noch mit draw, die Namen
// der fig.*-Teile liefert badeFrames für hd/figuren. Die alten draw-Funktionen sind Rückfall bis H3.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box, map = A.map;
  const ID = 'schwimmbad';
  const N = (k) => ID + ':' + k;
  const API = (PS.Packs.def(ID) || {}).api || {};
  const T = API.T || {};
  const TUNE = API.TUNE || { tauchSek: 3, nassSek: 24 };
  const BADEZEUG = API.BADEZEUG || [C.red, C.blue];
  const RINGE = API.RINGE || [C.red];

  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const KLEINE = ['kleinkind', 'kind'];
  const GROSSE = ['teen', 'erwachsen', 'senior'];
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const ortVon = (e) => (e && e.loc) || PS.Loc.home;
  function puff(S, loc, kind, x, y, n, opts) { if (PS.Sim.isVisible(S, loc)) PS.Sim.puff(S, loc, kind, x, y, n, opts); }
  const boden = (o) => PS.Loc.of(o).floorY(o.level || 0);
  const useT = (c) => (c.use && typeof c.use.t === 'number' ? c.use.t : 0);
  const zyklus = (c, len) => { const t = useT(c); return t - Math.floor(t / len) * len; };
  const AN = { x: 0, y: 0 };          // anchor liefert ohne Allokation
  const A00 = [0, 0], A10 = [1, 0], A01 = [0, 1], A11 = [1, 1];
  const badeAn = (c) => !!(c && c.ext && c.ext[ID] && c.ext[ID].an === 1);
  const v6 = (v, n) => { const i = Math.floor(typeof v === 'number' && isFinite(v) ? v : 0); return ((i % n) + n) % n; };

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt)
  const sh = (c, t) => U.mix(c, C.ink, t == null ? 0.3 : t);
  const li = (c, t) => U.mix(c, C.white, t == null ? 0.35 : t);
  const WEISS = C.white, ROT = C.red, ROT_L = li(C.red), ROT_D = sh(C.red);
  const BLAU = C.blue, BLAU_L = li(C.blue), BLAU_D = sh(C.blue);
  const FLIESE = '#e6f4f6', FLIESE_D = '#b9d9e0', FLIESE_L = '#f6fcfd';
  const WASSER = '#7fd0ea', WASSER_L = '#c9f0fb', WASSER_D = U.mix('#7fd0ea', C.blue, 0.35);
  const PLANSCH = '#a6e3f5', PLANSCH_D = U.mix('#a6e3f5', C.blue, 0.25);
  const BAHN = U.mix(C.blue, C.ink, 0.2);
  const CHROM = C.greyLight, CHROM_D = C.grey;
  const GRAU = U.mix(C.grey, C.blue, 0.2), GRAU_L = li(GRAU), GRAU_D = sh(GRAU, 0.2), OHR = U.mix(C.pink, C.white, 0.3);
  const GELB = C.yellow, GELB_L = '#fff3b0';
  const STRAHL = '#bfeaf8';
  const KIOSK_W = '#f6e7cc', KIOSK_L = li('#f6e7cc', 0.5);
  const HOLZ = C.wood, HOLZ_D = C.woodDark;
  const TUCH = C.teal, FRIES = '#f7d96b', BREZEL = '#b9783f', BREZEL_L = '#d79a5c';
  const LAMPE_AUS = '#e8e4f0', LAMPE_AN = '#fff3b0';
  const KABINE = [C.pink, C.blue, C.yellow], KABINE_D = KABINE.map((c) => sh(c, 0.2)), KABINE_L = KABINE.map((c) => li(c, 0.4));
  const VORHANG = KABINE.map((c) => li(c, 0.15)), VORHANG_D = KABINE.map((c) => sh(c, 0.1));
  const INNEN = '#f3eadb';
  const BADE_L = BADEZEUG.map((c) => li(c, 0.45)), BADE_D = BADEZEUG.map((c) => sh(c, 0.25));
  const FLUEGEL = C.orange, FLUEGEL_L = li(C.orange, 0.5);
  const RING_ROSA = C.pink, RING_HELL = li(C.pink, 0.5);
  const SKIN = '#f6d0b1';

  // Tiefen unter der Bodenlinie
  const TB = 52, TW = 48, TP = 40, RING_Y = 36;
  const BAHNSTART = [42, 52, 96, 106, 150, 160, 204, 214];
  // Treffer (type.hit, 02 §4.2): das Rechteck und das Wasser unter der Bodenlinie samt Rand (tiefe + 2 px)
  const wasserTreffer = (tiefe) => (o, x, y, r) =>
    x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.y - 2 && y <= r.y + r.h + tiefe + 2;

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5.4, Blatt art/schwimmbad.json): sprite wählt den Frame aus Zustand, Variante und Nacht,
  // overlay setzt bewegte Teile (Enten, Ringe, Ball, Fähnchen …) mit A.spr an die Stellen der alten draw-Funktion.
  // Die alten draw-Funktionen bleiben als Rückfall (Bild noch nicht geladen), H3 löscht sie.
  const spr = A.spr, R2 = A.R2;
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag);
  const hat = (n) => !!PS.Sprites && PS.Sprites.drawable(n);
  const nr = (name) => { const n = parseInt(name.slice(name.lastIndexOf('.') + 1), 10); return n >= 0 ? n : 0; };
  const SCHILD_N = ['handtuch', 'pommes', 'eis', 'brezel'];          // Reihenfolge wie SCHILD/KIOSK
  const besetzt = (o) => !!(o && o.occ && o.occ[0]);
  const kabineZu = (s, o) => (besetzt(o) ? 'besetzt' : s.open > 0 ? 'offen' : 'zu');
  const ringeVon = (s) => (typeof s.ringe === 'number' ? s.ringe : 0);
  const HD = {
    eingang: (o, S, night) => N('eingang.' + (o.state.open > 0 ? 'offen' : 'zu') + (night ? '.nacht' : '')),
    kiosk: (o, S, night) => N('kiosk.' + SCHILD_N[v6(o.state.schild, SCHILD_N.length)] + (night ? '.nacht' : '')),
    kabine: (o) => N('kabine.v' + v6(o.state.variant, 3) + '.' + kabineZu(o.state, o)),
    dusche: (o, S) => (o.state.on ? anim(N('dusche.an'), S.time) : N('dusche.aus')),
    elefant: (o) => N('elefant.' + (o.state.open > 0 ? 'offen' : 'zu')),
    becken: (o) => N(ringeVon(o.state) === 0 ? 'becken.korb' : 'becken'),
    hochstuhl: (o, S) => (o.state.wiggle > 0 ? anim(N('hochstuhl.wackeln'), S.time) : N('hochstuhl')),
    wellenbecken: (o, S) => (o.state.welle > 0 ? anim(N('wellenbecken.welle'), S.time) : N('wellenbecken')),
    liege: (o) => N('liege.v' + v6(o.state.variant, 3)),
    lampe: (o) => N('lampe.' + (o.state.on ? 'an' : 'aus')),
  };
  // Zusätze über dem Bild (x, y = linke obere Ecke des Typs, Halbpixel)
  const OVER = {
    kiosk(x, y, w, h, s) { if (s.open > 0) spr(N('kiosk.klingeln'), x + 23.5, y - 1.5); },
    kabine(x, y, w, h, s, S, o) {
      const f = v6(s.farbe, BADEZEUG.length);
      spr(N('kabine.fahne.' + f), x + 7, y);                                  // nächste Farbe als Fähnchen
      if (kabineZu(s, o) === 'offen') spr(N('kabine.badezeug.' + f), x + 10, y + 15);   // Badezeug am Haken
    },
    planschbecken(x, y, w, h, s, S) {                                        // zwei Gummienten schaukeln
      const fy = y + h, t = S.time;
      const hop = s.wiggle > 0 ? Math.abs(Math.sin(t * 10)) * 3 * Math.min(1, s.wiggle) : 0;
      for (let i = 0; i < 2; i++) {
        spr(N('planschbecken.ente'), x + 14 + i * 22 + Math.sin(t * 0.8 + i * 2) * 3, fy - 3 - hop + (Math.floor(t * 1.5 + i) % 2));
      }
    },
    rutsche(x, y, w, h, s, S, o) {                                           // Gummiente saust die Röhre hinunter
      if (s.open > 0) {
        const q = U.clamp(1 - s.open / 1.6, 0, 1) * (KURVE.length - 1), i = Math.min(KURVE.length - 2, Math.floor(q)), fr = q - i;
        spr(N('planschbecken.ente'), x + 10 + q * 3, y + 3 + KURVE[i] + (KURVE[i + 1] - KURVE[i]) * fr);
      }
      kletterVorn(S, o);
    },
    becken(x, y, w, h, s, S) {
      const fy = y + h, t = S.time, ringe = ringeVon(s);
      const k = Math.floor(t * 1.5);                                         // Glitzern auf dem Wasser (Code)
      for (let i = 0; i < 4; i++) R2(x + 6 + ((i * 61 + k * 5) % (w - 12)), fy + 3 + (i % 2) * 20, 1, 0.5, WASSER_L);
      for (let i = 0; i < RINGE.length && i < 5; i++) if ((ringe >> i) & 1) {
        spr(N('becken.ring.' + i), x + API.ringX(i) - 4.5, fy + RING_Y + Math.sin(t * 1.6 + i) * 1.5, false, 'oben');
      }
      const hop = s.wiggle > 0 ? Math.abs(Math.sin(t * 9)) * 6 * Math.min(1, s.wiggle) : 0;   // Wasserball
      spr(N('becken.ball'), x + 46 + Math.sin(t * 0.5) * 14, fy - 4 - hop + (Math.floor(t * 1.2) % 2), false, 'oben');
    },
    wellenbecken(x, y, w, h, s, S) {                                         // Schwimmring reitet auf der Welle
      const t = S.time, rx = x + w - 30 + Math.sin(t * 0.6) * 8;
      let a = 0;
      if (s.welle > 0) {                                                     // gleiche Wellenform wie das Bild (HD-px)
        const n = nr(anim(N('wellenbecken.welle'), t)), hx = (rx - x) * 2;
        a = Math.round((Math.sin(n * Math.PI / 2 - ((hx - 4) / 16) * 0.8) + 1) * 4) / 2;
      }
      spr(N('wellenbecken.ring'), rx, y + h - a);
    },
  };

  // Wasser lockt tagsüber, Kinder mehr; nachts kaum
  function wasserLust(S, c) {
    const dl = PS.Cal.daylight(S);
    const st = API.stufe ? API.stufe(c) : 'erwachsen';
    return (dl < 0.35 ? 0.3 : 1) * (st === 'kind' || st === 'kleinkind' ? 1.4 : 0.9);
  }
  function insWasser(S, c) { if (API.badezeugAn) API.badezeugAn(S, c, null, false); }
  function ausDemWasser(S, c, interrupted, art) {
    if (API.nassMachen) API.nassMachen(c);
    if (!interrupted) PS.Feelings.cause(S, c, art || 'verspielt', { staerke: 2, quelle: ID });
  }

  // ---------------------------------------------------------------------------
  // Glastür 26×36: Portal nach Hause. Antippen: Türen gleiten auf, Gong.
  function drawEingang(x, y, w, h, s, S, o, night) {
    x = Math.round(x); y = Math.round(y);
    box(x, y + 6, 26, 30, BLAU_D);
    const sp = s.open > 0 ? 4 : 0, glas = night ? C.glassNight : C.glass;
    R(x + 2, y + 8, 11 - sp, 28, glas);
    R(x + 13 + sp, y + 8, 11 - sp, 28, glas);
    if (sp) R(x + 13 - sp, y + 8, sp * 2, 28, '#f8e2b8');
    R(x + 3, y + 9, 1, 8, WEISS); R(x + 14 + sp, y + 9, 1, 8, WEISS);           // Glanz
    R(x + 11 - sp, y + 20, 1, 4, CHROM_D); R(x + 14 + sp, y + 20, 1, 4, CHROM_D);  // Griffe
    // Schild mit Welle und Schwimmring
    box(x + 2, y, 22, 7, WEISS);
    R(x + 4, y + 4, 3, 1, BLAU); R(x + 7, y + 3, 3, 1, BLAU); R(x + 10, y + 4, 3, 1, BLAU);
    R(x + 16, y + 2, 4, 1, RING_ROSA); R(x + 15, y + 3, 1, 2, RING_ROSA); R(x + 20, y + 3, 1, 2, RING_ROSA); R(x + 16, y + 5, 4, 1, RING_ROSA);
  }

  // Kiosk 34×30: Bude mit Markise, Auslage, Handtuchstapel; das Schild zeigt das Ding (state.schild).
  const SCHILD = [
    { rows: ['ttttt', 'wwwww', 'ttttt', 'wwwww', 'ttttt'], pal: { t: TUCH, w: WEISS } },
    { rows: ['y.y.y', 'yyyyy', 'rrrrr', '.rwr.', '..r..'], pal: { y: FRIES, r: ROT, w: WEISS } },
    { rows: ['.ppp.', 'pwppp', 'ppppp', '.ppp.', '..h..'], pal: { p: C.pink, w: WEISS, h: HOLZ } },
    { rows: ['.b.b.', 'b.b.b', 'bbbbb', '.b.b.', '.....'], pal: { b: BREZEL } },
  ];
  function drawKiosk(x, y, w, h, s, S, o, night) {
    x = Math.round(x); y = Math.round(y);
    box(x + 1, y + 12, 32, 18, KIOSK_W);
    R(x + 2, y + 13, 30, 1, KIOSK_L);
    R(x + 4, y + 15, 18, 7, night ? C.glassNight : C.glass);
    R(x + 5, y + 19, 3, 3, ROT); R(x + 5, y + 18, 3, 1, FRIES);                 // Pommes
    R(x + 10, y + 17, 2, 4, C.pink); P(x + 10, y + 21, HOLZ);                    // Eis
    R(x + 14, y + 19, 3, 2, BREZEL);                                            // Brezel
    box(x + 2, y + 22, 21, 3, HOLZ);                                            // Theke
    R(x + 17, y + 20, 5, 2, TUCH); R(x + 17, y + 19, 5, 1, WEISS);              // Handtuchstapel
    box(x + 24, y + 15, 7, 15, HOLZ_D); P(x + 25, y + 22, GELB);               // Tür
    const wk = s.wiggle > 0 ? Math.round(Math.sin(S.time * 20) * Math.min(1, s.wiggle)) : 0;
    for (let i = 0; i < 8; i++) R(x + 1 + i * 4, y + 8, 4, 4, i % 2 ? WEISS : BLAU);
    R(x, y + 12 + wk, 34, 1, BLAU_D);
    R(x, y + 7, 34, 1, C.ink);
    // Schild mit dem Ding zum Durchwechseln
    box(x + 10, y - 1, 13, 8, WEISS);
    const sch = SCHILD[v6(s.schild, SCHILD.length)];
    map(x + 14, y, sch.rows, sch.pal);
    if (s.open > 0) P(x + 23, y - 2, GELB);
  }
  function tapKiosk(S, o, r) {
    const s = o.state;
    s.schild = (v6(s.schild, SCHILD.length) + 1) % SCHILD.length;    // Durchwechseln: nächstes Ding aufs Schild
    s.wiggle = 1;
    s.open = 1.2;
    sfx(N('kiosk_bell'));
    puff(S, ortVon(o), 'sparkle', r.x + 16, r.y, 5, { spread: 5 });
  }

  // Umkleidekabine 20×36: Vorhang in der Kabinenfarbe (state.variant), am Haken das Badezeug (state.farbe)
  function drawKabine(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const k = v6(s.variant, KABINE.length), fy = y + h;
    box(x, y, w, 4, KABINE[k]); R(x + 1, y + 1, w - 2, 1, KABINE_L[k]);
    R(x, y + 4, 2, h - 4, KABINE_D[k]); R(x + w - 2, y + 4, 2, h - 4, KABINE_D[k]);
    R(x + 2, y + 4, w - 4, h - 4, INNEN);
    R(x + 2, y + 4, w - 4, 1, CHROM_D);                                        // Vorhangstange
    const besetzt = !!(o && o.occ && o.occ[0]);
    const bade = BADEZEUG[v6(s.farbe, BADEZEUG.length)];
    if (s.open > 0 && !besetzt) {
      R(x + 2, y + 5, 3, h - 8, VORHANG[k]); P(x + 3, y + 6, VORHANG_D[k]);     // Vorhang zur Seite
      R(x + 6, fy - 9, 12, 2, HOLZ); R(x + 7, fy - 7, 1, 7, HOLZ_D); R(x + 16, fy - 7, 1, 7, HOLZ_D);   // Bank
      R(x + 12, y + 8, 1, 2, CHROM_D);                                         // Haken mit Badezeug
      R(x + 10, y + 10, 5, 5, bade); R(x + 11, y + 10, 3, 1, INNEN);
    } else {
      R(x + 2, y + 5, w - 4, h - 8, VORHANG[k]);
      for (let i = x + 4; i < x + w - 3; i += 3) R(i, y + 6, 1, h - 10, VORHANG_D[k]);
      if (besetzt) { R(x + 6, fy - 2, 3, 2, C.ink); R(x + 11, fy - 2, 3, 2, C.ink); }   // Füße unterm Vorhang
    }
    box(x + 7, y - 4, 6, 4, bade);                                             // nächste Farbe als Fähnchen
  }

  // Dusche 16×40: Stange, Brausekopf, Hähne; an: drei Strahlen
  function drawDusche(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const fy = y + h;
    R(x + 3, y + 4, 2, h - 4, CHROM_D); R(x + 3, y + 4, 1, h - 4, CHROM);
    R(x + 3, y + 2, 9, 2, CHROM_D);
    box(x + 9, y + 3, 6, 3, CHROM);
    R(x + 1, y + 22, 2, 2, ROT); R(x + 5, y + 22, 2, 2, BLAU);
    R(x + 7, fy - 1, 9, 1, FLIESE_D);
    if (s.on) {
      const k = Math.floor(S.time * 12);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) R(x + 10 + j * 2, y + 7 + ((i * 9 + k * 2 + j * 3) % 32), 1, 3, STRAHL);
    }
  }
  function tickDusche(S, o, dt) {
    const s = o.state;
    if (!s.on) return;
    if (s.aus > 0) {
      s.aus -= dt;
      if (s.aus <= 0 && !(API.nutzerZahl && API.nutzerZahl(S, o) > 0)) s.on = false;
    }
    s._d = (s._d || 0) - dt;
    if (s._d <= 0) {
      s._d = 0.8;
      const fy = boden(o);
      puff(S, ortVon(o), 'steam', o.x + 12, fy - 30, 1, { vy: -10, life: 1.4 });
    }
  }

  // Elefant 30×20: Rüssel als kleine Rutsche ins Planschbecken; Antippen: Rüssel hoch, Fontäne
  function drawElefant(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    const fy = y + h;
    box(x, fy - 4, 5, 4, FLIESE); box(x + 2, fy - 8, 5, 4, FLIESE);           // Stufen hinten
    box(x + 4, y + 6, 14, 10, GRAU); R(x + 5, y + 7, 12, 1, GRAU_L);          // Körper
    R(x + 6, fy - 4, 3, 4, GRAU_D); R(x + 13, fy - 4, 3, 4, GRAU_D);           // Beine
    P(x + 3, y + 8, GRAU_D); P(x + 2, y + 9, GRAU_D);                          // Schwanz
    box(x + 14, y + 2, 9, 9, GRAU); R(x + 15, y + 3, 7, 1, GRAU_L);           // Kopf
    box(x + 11, y + 3, 5, 7, GRAU); R(x + 12, y + 4, 3, 5, OHR);              // Ohr
    P(x + 19, y + 5, C.ink); P(x + 20, y + 7, C.cheek);
    if (s.open > 0) {                                                          // Rüssel hoch
      R(x + 22, y + 3, 3, 6, GRAU); R(x + 24, y - 1, 3, 5, GRAU); P(x + 25, y - 1, GRAU_L);
    } else {
      for (let i = 0; i < 5; i++) { R(x + 21 + i * 2, y + 8 + i * 2, 3, 3, GRAU); P(x + 21 + i * 2, y + 8 + i * 2, GRAU_L); }
    }
  }

  // Planschbecken 56×8 (+8 unter dem Boden): flach, zwei Gummienten
  function drawPlansch(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const fy = y + h, t = S.time;
    R(x, fy, w, TP + 2, FLIESE_D);
    R(x + 2, fy, w - 4, TP, PLANSCH);
    R(x + 2, fy + TP - 2, w - 4, 2, PLANSCH_D);
    R(x + 2, fy, w - 4, 1, WASSER_L);
    const hop = s.wiggle > 0 ? Math.round(Math.abs(Math.sin(t * 10)) * 3 * Math.min(1, s.wiggle)) : 0;
    for (let i = 0; i < 2; i++) {
      const ex = x + 14 + i * 22 + Math.round(Math.sin(t * 0.8 + i * 2) * 3);
      const ey = fy - 3 - hop + (Math.floor(t * 1.5 + i) % 2);
      R(ex, ey + 1, 5, 2, GELB); R(ex + 3, ey - 1, 2, 2, GELB); P(ex + 5, ey, C.orange); P(ex + 4, ey - 1, C.ink);
      P(ex, ey, GELB_L);
    }
  }

  // Große Rutsche 46×62: Leiter links, blaue Röhre bis ins Schwimmerbecken
  const KURVE = [0, 6, 12, 18, 24, 30, 35, 40, 44, 47, 50, 52];
  function drawRutsche(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const fy = y + h;
    R(x + 1, y + 4, 1, h - 4, CHROM_D); R(x + 7, y + 4, 1, h - 4, CHROM_D);
    for (let k = y + 10; k < fy; k += 6) R(x + 2, k, 5, 1, CHROM);
    R(x, y - 2, 1, 6, CHROM_D); R(x, y - 2, 7, 1, CHROM_D);                    // Geländer
    box(x, y + 4, 12, 3, BLAU); R(x + 1, y + 5, 10, 1, BLAU_L);                // Plattform
    R(x + 30, y + 36, 2, h - 36, CHROM_D);                                     // Stütze
    for (let i = 0; i < KURVE.length; i++) {                                  // Röhre ohne Lücken
      const sx = x + 10 + i * 3, sy = y + 6 + KURVE[i];
      const hh = 4 + (i + 1 < KURVE.length ? KURVE[i + 1] - KURVE[i] : 0);
      R(sx, sy, 3, hh, BLAU); R(sx, sy, 3, 1, BLAU_L); R(sx, sy + hh, 3, 1, BLAU_D);
    }
    if (s.open > 0) {                                                          // Gummiente saust herunter
      const q = U.clamp(1 - s.open / 1.6, 0, 1), i = Math.min(KURVE.length - 1, Math.floor(q * KURVE.length));
      const dx = x + 10 + i * 3, dy = y + 4 + KURVE[i];
      R(dx, dy, 4, 2, GELB); R(dx + 2, dy - 2, 2, 2, GELB); P(dx + 4, dy - 1, C.orange);
    }
    kletterVorn(S, o);
  }
  // Die Pose rutschen liegt hinter der Rutsche (behind: Röhre und Becken liegen beim Rutschen und Platschen davor).
  // Beim Hochklettern und oben auf der Plattform gehört die Figur aber davor, sonst verdecken Plattform und Sprossen
  // ihr Gesicht (QA). Darum zeichnet die Rutsche sie in dieser Phase nach dem eigenen Bild noch einmal.
  const RUTSCH_OBEN = 1.5;            // bis hier klettern und oben stehen (rutschAnchor), dann rutschen
  function kletterVorn(S, o) {
    const id = o && o.occ ? o.occ[0] : null;
    if (id == null || !S || !S.chars || !PS.Art.drawChar) return;
    for (let i = 0; i < S.chars.length; i++) {
      const c = S.chars[i];
      if (c.id !== id) continue;
      if (c.mode === 'use' && c.use && c.use.objId === o.id && PS.Sim.poseName(c) === N('rutschen') &&
          zyklus(c, RUTSCH_T) < RUTSCH_OBEN) PS.Art.drawChar(S, c);
      return;
    }
  }

  // Schwimmerbecken mit zwei Bahnen, Ringen am Grund, Wasserball, Leiter und Ringkorb am Rand
  function drawBecken(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const fy = y + h, t = S.time;
    R(x, fy, w, TB + 2, FLIESE_D);
    R(x + 2, fy, w - 4, TB, WASSER);
    R(x + 2, fy + 14, w - 4, TB - 14, WASSER_D);
    R(x + 2, fy + 31, w - 4, TB - 31, BLAU);
    R(x + 3, fy + 7, w - 6, 1, WEISS);
    for (let i = 6; i < w - 8; i += 16) R(x + i, fy + 7, 7, 1, ROT);
    R(x + 10, fy + TB - 2, w - 20, 1, BAHN);
    R(x + 2, fy, w - 4, 1, WASSER_L);
    const k = Math.floor(t * 1.5);
    for (let i = 0; i < 4; i++) P(x + 6 + ((i * 31 + k * 5) % (w - 12)), fy + 3 + (i % 2) * 4, WASSER_L);
    const ringe = typeof s.ringe === 'number' ? s.ringe : 0;
    for (let i = 0; i < RINGE.length; i++) {
      if (!((ringe >> i) & 1)) continue;
      const rx = x + API.ringX(i) - 2, ry = fy + RING_Y, col = RINGE[i];
      R(rx, ry, 4, 1, col); P(rx, ry + 1, col); P(rx + 3, ry + 1, col); R(rx + 1, ry + 2, 2, 1, col);
    }
    // Rand rechts mit Leiter und Ringkorb
    R(x + w - 18, fy - 2, 18, 2, FLIESE); R(x + w - 18, fy - 2, 18, 1, FLIESE_L);
    R(x + w - 6, fy - 9, 1, 12, CHROM_D); R(x + w - 3, fy - 9, 1, 12, CHROM_D); R(x + w - 6, fy - 9, 4, 1, CHROM);
    box(x + w - 16, fy - 7, 8, 5, WEISS);
    if (ringe === 0) for (let i = 0; i < 3; i++) R(x + w - 15 + i * 2, fy - 9 + (i % 2), 2, 2, RINGE[i]);
    // Wasserball treibt (hüpft beim Antippen)
    const hop = s.wiggle > 0 ? Math.round(Math.abs(Math.sin(t * 9)) * 6 * Math.min(1, s.wiggle)) : 0;
    const bx = x + 46 + Math.round(Math.sin(t * 0.5) * 14), by = fy - 4 - hop + (Math.floor(t * 1.2) % 2);
    R(bx, by, 4, 4, ROT); R(bx + 1, by, 2, 4, WEISS); P(bx + 3, by + 1, BLAU); P(bx, by, ROT_L);
  }
  function tapBecken(S, o, r) {
    const loc = ortVon(o), fy = r.y + r.h;
    if (!(o.state.ringe > 0) && API.ringeWerfen) { API.ringeWerfen(S, o, null); return; }
    o.state.wiggle = 1.2;                                                     // Wasserball hüpft
    sfx('splash', { pitch: U.rand(0.95, 1.1) });
    puff(S, loc, N('tropfen'), r.cx, fy - 2, 8, { spread: 10, vy: -45, g: 170, life: 0.9, floor: fy + 1 });
    puff(S, loc, 'bubble', r.cx, fy + 6, 3, { spread: 10, vy: -10 });
  }

  // Wellenbecken 108×6 (+16): Wasser in Spalten, die als Welle auf und ab laufen (state.welle)
  function drawWellen(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const fy = y + h, t = S.time;
    const amp = s.welle > 0 ? Math.min(2, s.welle) : 0;
    R(x, fy, w, TW + 2, FLIESE_D);
    R(x + 2, fy + TW - 4, w - 4, 4, WASSER_D);
    const n = Math.floor((w - 4) / 8);
    for (let i = 0; i < n; i++) {
      const a = amp > 0 ? Math.round((Math.sin(t * 2.4 - i * 0.8) + 1) * amp) : 0;
      const cx = x + 2 + i * 8;
      R(cx, fy - a, 8, TW - 4 + a, WASSER);
      R(cx, fy - a, 8, 1, a > 2 ? WEISS : WASSER_L);
    }
    R(x + 3, fy + 4, 4, 8, CHROM_D); R(x + 4, fy + 5, 2, 1, CHROM); R(x + 4, fy + 8, 2, 1, CHROM);   // Wellengitter
    // Schwimmring treibt
    const rx = x + w - 30 + Math.round(Math.sin(t * 0.6) * 8);
    const ry = fy - 2 - (amp > 0 ? Math.round((Math.sin(t * 2.4 - (rx - x) / 8 * 0.8) + 1) * amp) : 0);
    R(rx, ry, 7, 2, RING_ROSA); R(rx + 2, ry, 3, 1, RING_HELL);
  }
  function tickWellen(S, o, dt) { if (o.state.welle > 0) o.state.welle = Math.max(0, o.state.welle - dt); }

  // Bademeister-Hochstuhl 18×42: weißer Hochsitz, rote Sitzfläche, Rettungsring
  function drawHochstuhl(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const fy = y + h;
    R(x + 2, y + 14, 2, h - 14, WEISS); R(x + 14, y + 14, 2, h - 14, WEISS);
    R(x + 3, y + 14, 1, h - 14, CHROM); R(x + 15, y + 14, 1, h - 14, CHROM);
    for (let k = y + 20; k < fy - 2; k += 6) R(x + 4, k, 10, 1, CHROM_D);
    box(x + 1, y + 10, 16, 4, ROT); R(x + 2, y + 11, 14, 1, ROT_L);           // Sitz
    box(x + 1, y + 1, 3, 10, ROT);                                            // Lehne
    const wob = s.wiggle > 0 ? Math.round(Math.sin(S.time * 18) * Math.min(1, s.wiggle)) : 0;
    const rx = x + 12 + wob, ry = y + 17;
    R(rx, ry - 1, 1, 1, CHROM_D);
    R(rx - 2, ry, 5, 1, ROT); R(rx - 3, ry + 1, 1, 3, WEISS); R(rx + 3, ry + 1, 1, 3, WEISS);
    R(rx - 2, ry + 4, 5, 1, ROT); P(rx - 3, ry + 2, ROT); P(rx + 3, ry + 2, ROT);
  }

  // Liege 26×10, Deckenlampe 12×8, Wegweiser 14×28 (beide nicht in der Möbelkiste)
  function drawLiege(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    const k = v6(s.variant, KABINE.length);
    R(x + 4, y + 7, 2, 3, CHROM_D); R(x + 21, y + 7, 2, 3, CHROM_D);
    box(x + 4, y + 5, 22, 3, WEISS);
    box(x, y, 6, 8, WEISS); R(x + 1, y + 1, 4, 1, FLIESE_L);
    R(x + 10, y + 5, 10, 2, KABINE[k]); R(x + 10, y + 5, 10, 1, KABINE_L[k]);   // Handtuch
  }
  function drawLampe(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    R(x + 5, y, 2, 2, CHROM_D);
    box(x + 1, y + 2, 10, 5, WEISS);
    R(x + 2, y + 6, 8, 1, s.on ? LAMPE_AN : LAMPE_AUS);
    R(x + 2, y + 3, 2, 1, FLIESE_L);
  }
  function drawWegweiser(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    R(x + 5, y + 8, 3, 20, HOLZ_D); R(x + 5, y + 8, 1, 20, C.woodLight);
    box(x, y + 1, 12, 9, BLAU);
    R(x + 12, y + 3, 1, 5, BLAU_D); R(x + 13, y + 4, 1, 3, BLAU_D);          // Pfeilspitze
    R(x + 1, y + 2, 10, 1, BLAU_L);
    R(x + 3, y + 3, 5, 1, RING_ROSA); R(x + 2, y + 4, 1, 3, RING_ROSA); R(x + 8, y + 4, 1, 3, RING_ROSA);
    R(x + 3, y + 7, 5, 1, RING_ROSA); P(x + 4, y + 3, RING_HELL);
  }

  // ---------------------------------------------------------------------------
  // Posen
  function tiefe(c) { const m = PS.Life.metrics(c); return m ? m.lh + m.bh : 14; }
  function taucht(c, o) {
    if (!o || o.type !== T.becken || !(o.state.ringe > 0)) return false;
    const f = c.ext && c.ext[ID];
    return !!f && f.tz >= TUNE.tauchSek - 1;
  }
  function schwimmAnchor(S, c, o) {
    if (!o) return null;
    const fy = boden(o), m = PS.Life.metrics(c);
    let y = fy - 4 + tiefe(c);                                 // Schultern, Träger und Schwimmflügel schauen heraus
    const welle = o.state && o.state.welle > 0;
    y += Math.round(Math.sin(S.time * 2.4 - (c.x - o.x) * 0.1) * (welle ? 2 : 0.6));
    if (taucht(c, o)) y += (m ? m.hh : 9) - 3;                  // kurz eintauchen: Haarschopf bleibt oben
    AN.x = Math.round(c.x + Math.sin(S.time * 0.7 + c.x * 0.13) * 2);
    AN.y = y;
    return AN;
  }
  // Zwei Bahnen mit gegenläufigen Schwimmzügen. Die Figur selbst bewegt
  // sich, damit Antippen, Kamera und das Auftauchen mit dem Ring ihr folgen.
  function bahnSchwimmen(S, c, o) {
    const i = c.use.slot, vorn = i % 2, t = useT(c);
    const q = U.clamp(Math.min(t, c.use.dur - t), 0, 1);
    const x = o.x + BAHNSTART[i] + (vorn ? -20 : 20) * Math.sin(t * Math.PI / 3) * q;
    if (Math.abs(x - c.x) > 0.001) c.dir = x > c.x ? 1 : -1;
    c.x = x;
    c.y = boden(o) + (5 + vorn * 24 + (taucht(c, o) ? 7 : 0)) * q;
  }
  const RUTSCH_T = 3.4;
  // Aufstieg, Anlauf, nachgebende Brettspitze, Bogen und kurzes Auftauchen.
  const ABSPRUNG = 1.7, LANDUNG = 2.65;
  function sprungAnchor(S, c, o) {
    if (!o) return null;
    const fy = boden(o), t = useT(c), top = fy - 19, wasser = fy - 4 + tiefe(c);
    if (t < 0.8) {
      AN.x = o.x + 5; AN.y = fy - 19 * t / 0.8;
    } else if (t < ABSPRUNG) {
      AN.x = o.x + 5 + 19 * Math.min(1, (t - 0.8) / 0.65);
      AN.y = top + (t >= 1.45 ? 2 : 0);
    } else if (t < LANDUNG) {
      const q = (t - ABSPRUNG) / (LANDUNG - ABSPRUNG);
      AN.x = o.x + 24 + 24 * q;
      AN.y = top + (wasser - top) * q - 104 * q * (1 - q);
    } else {
      AN.x = o.x + 48 + Math.min(6, (t - LANDUNG) * 5);
      AN.y = wasser + Math.cos((t - LANDUNG) * 6) * Math.max(0, 3 - (t - LANDUNG) * 3);
    }
    AN.x = Math.round(AN.x); AN.y = Math.round(AN.y);
    return AN;
  }
  function rutschAnchor(S, c, o) {
    if (!o) return null;
    const t0 = PS.R.types[o.type] || { w: 46, h: 62 };
    const fy = boden(o), top = fy - t0.h, k = zyklus(c, RUTSCH_T);
    if (k < 1.2) { AN.x = o.x + 4; AN.y = Math.round(fy - (fy - top - 4) * (k / 1.2)); }
    else if (k < RUTSCH_OBEN) { AN.x = o.x + 9; AN.y = top + 4; }           // steht oben auf der Plattform (vorn)
    else if (k < 2.3) {
      const q = ((k - RUTSCH_OBEN) / 0.8) * (KURVE.length - 1), i = Math.min(KURVE.length - 2, Math.floor(q)), fr = q - i;
      AN.x = Math.round(o.x + 11 + q * 3);
      AN.y = Math.round(top + 8 + KURVE[i] + (KURVE[i + 1] - KURVE[i]) * fr);
    } else { AN.x = o.x + t0.w + 8; AN.y = fy - 4 + tiefe(c); }
    return AN;
  }
  const ELE_T = 2.4;
  function elefantAnchor(S, c, o) {
    if (!o) return null;
    const t0 = PS.R.types[o.type] || { w: 30, h: 20 };
    const fy = boden(o), top = fy - t0.h, k = zyklus(c, ELE_T);
    if (k < 0.8) { const q = k / 0.8; AN.x = Math.round(o.x + 1 + q * 7); AN.y = Math.round(fy - q * 14); }
    else if (k < 1.0) { AN.x = o.x + 17; AN.y = top + 4; }
    else if (k < 1.5) { const q = (k - 1.0) / 0.5; AN.x = Math.round(o.x + 22 + q * 9); AN.y = Math.round(top + 9 + q * 10); }
    else { AN.x = o.x + t0.w + 8; AN.y = fy + 4; }
    return AN;
  }
  function planschAnchor(S, c, o) {
    if (!o) return null;
    AN.x = Math.round(c.x); AN.y = boden(o) + 4 + (Math.floor(S.time * 2 + c.x) % 2);
    return AN;
  }
  // Wasserspritzer um eine Figur (nur im sichtbaren Ort; fx läuft nur dort)
  function spritzen(S, c, o, n) {
    const fy = o ? boden(o) : c.y;
    PS.Sim.puff(S, ortVon(c), N('tropfen'), c.x, fy - 3, n, { spread: 5, vy: -36, g: 170, life: 0.8, floor: fy + 1 });
  }

  // Sicherheitsnetz: Kleine im Wasser tragen immer Schwimmflügel, auch falls das Badezeug fehlt
  const FLUEGEL_N = 'pose.' + N('schwimmen') + '.over';
  function fluegelImmer(S, c, F) {
    if (badeAn(c) || !(API.braucht && API.braucht(c))) return;
    const top = F.bodyTop, n = FLUEGEL_N, bild = hat(n);
    for (let k = 0; k < 2; k++) {
      const up = k ? F.armR : F.armL, ax = k ? F.bx + F.bw : F.bx - 2, ox = ax + (k ? 2 : -2);
      if (bild) spr(n, up ? ox - 1 : ax - 1, up ? top - 1 : top + 3);   // Pivot = Ecke unten links des alten 4×2
      else if (up) R(ox - 1, top - 3, 4, 2, FLUEGEL); else R(ax - 1, top + 1, 4, 2, FLUEGEL);
    }
  }

  const poses = {
    [N('bahnschwimmen')]: {
      stages: ALLE, face: 'happy',
      anchor(S, c) { AN.x = c.x; AN.y = c.y - 9 + tiefe(c); return AN; },
      box(c, m) { return { x0: c.x - 9, x1: c.x + 9, y0: c.y - 11 - m.hh, y1: c.y - 3 }; },
      arms(t) { return Math.floor(t * 2.5) % 2 ? A10 : A01; },
      bob(t) { return Math.round(Math.sin(t * 3)); },
      draw(S, c, F) {
        // Nur Kopf und Schultern über Wasser. Beim Tauchen schimmert
        // die Figur durch das Wasser, die Schwimmflügel bleiben sichtbar.
        const x = F.bx, y = F.bodyTop, w = F.bw, skin = haut(F);
        const farbe = badeAn(c) ? BADEZEUG[v6(c.ext[ID].f, BADEZEUG.length)] : BLAU;
        const g = A.g(), alpha = g.globalAlpha;
        const tief = c.use && taucht(c, PS.Sim.findObj(S, c.use.objId));
        if (tief) g.globalAlpha = alpha * 0.62;
        try {
          R(x, y, w, 4, farbe);
          R(x + 2, y, w - 4, 1, skin);
          const fl = API.braucht(c);
          armHaut(F, x - 2, F.armL, -1, skin, fl);
          armHaut(F, x + w, F.armR, 1, skin, fl);
          A.drawHead(c, F.x - Math.floor(F.hw / 2), F.headTop, F.hw, F.hh, F.face, F.look);
        } finally { g.globalAlpha = alpha; }
        R(F.x - 8, y + 4, 16, 1, WASSER_L);
        R(F.x - F.dir * 10 - 2, y + 3, 4, 1, WEISS);
      },
      fx: { every: 1.3, run(S, c, o) {
        PS.Sim.puff(S, ortVon(c), taucht(c, o) ? 'bubble' : N('tropfen'), c.x, c.y - 6, 2,
          { spread: 5, vy: -28, g: 130, life: 0.6, floor: c.y - 4 });
      } },
    },
    [N('springen')]: {
      behind: true, face: 'happy', anchor: sprungAnchor, overlay: fluegelImmer,
      arms(t) { return t < 0.8 ? (Math.floor(t * 7) % 2 ? A10 : A01) : t >= ABSPRUNG && t < LANDUNG ? A11 : A00; },
    },
    [N('schwimmen')]: {
      behind: true, face: 'happy',
      arms(t) { return Math.floor(t * 2.5) % 2 ? A10 : A01; },
      anchor: schwimmAnchor, overlay: fluegelImmer,
      fx: { every: 1.3, run(S, c, o) {
        spritzen(S, c, o, 2);
        if (U.chance(0.25)) sfx('splash', { volume: 0.3, pitch: U.rand(1.1, 1.3), at: c });
        if (o && taucht(c, o)) PS.Sim.puff(S, ortVon(c), 'bubble', c.x, boden(o) - 2, 2, { spread: 3, vy: -12 });
      } },
    },
    [N('planschen')]: {
      sitting: true, behind: true, face: 'happy',
      arms(t) { return Math.floor(t * 4) % 2 ? A11 : A00; },
      anchor: planschAnchor, overlay: fluegelImmer,
      fx: { every: 0.9, run(S, c, o) {
        spritzen(S, c, o, 3);
        if (U.chance(0.3)) sfx(U.chance(0.5) ? 'giggle' : 'splash', { volume: 0.35, at: c });
      } },
    },
    [N('rutschen')]: {
      behind: true, face: 'happy',
      anchor: rutschAnchor,
      arms(t, c) {
        const k = zyklus(c, RUTSCH_T);
        if (k < 1.2) return Math.floor(t * 4) % 2 ? A10 : A01;
        return k < 2.3 ? A11 : A10;
      },
      fx: { every: 0.2, run(S, c, o) {
        if (!o) return;
        const n = Math.floor(useT(c) / RUTSCH_T), k = zyklus(c, RUTSCH_T);
        if (k >= 1.5 && k < 2.3 && o.state._ws !== n) {
          o.state._ws = n;
          sfx(N('slide_whoosh'), { at: c });
          sfx('whee', { pitch: c.voice && c.voice.pitch ? c.voice.pitch / 220 : 1, volume: 0.7, at: c });
        }
        if (k >= 2.3 && o.state._sp !== n) {
          o.state._sp = n;
          sfx(N('big_splash'), { at: c });
          const t0 = PS.R.types[o.type] || { w: 46 }, fy = boden(o);
          PS.Sim.puff(S, ortVon(c), N('tropfen'), o.x + t0.w + 8, fy - 2, 10, { spread: 8, vy: -55, g: 180, life: 1, floor: fy + 1 });
          PS.Sim.puff(S, ortVon(c), N('spritzer'), o.x + t0.w + 8, fy - 4, 4, { spread: 10, vy: -30, g: 120, life: 0.8, floor: fy + 1 });
        }
      } },
    },
    [N('elefantenrutsche')]: {
      sitting: true, behind: true, face: 'happy',
      anchor: elefantAnchor,
      arms(t, c) { const k = zyklus(c, ELE_T); return k < 0.8 ? (Math.floor(t * 4) % 2 ? A10 : A01) : A11; },
      fx: { every: 0.2, run(S, c, o) {
        if (!o) return;
        const n = Math.floor(useT(c) / ELE_T), k = zyklus(c, ELE_T);
        if (k >= 1.5 && o.state._sp !== n) {
          o.state._sp = n;
          sfx('splash', { pitch: 1.3, volume: 0.6, at: c });
          sfx('giggle', { volume: 0.5, at: c });
          const t0 = PS.R.types[o.type] || { w: 30 }, fy = boden(o);
          PS.Sim.puff(S, ortVon(c), N('tropfen'), o.x + t0.w + 8, fy - 2, 6, { spread: 6, vy: -40, g: 170, life: 0.8, floor: fy + 1 });
        }
      } },
    },
    [N('duschen')]: {
      face: 'happy',
      arms(t) { return Math.floor(t * 3) % 2 ? A11 : A10; },
      fx: { every: 0.7, run(S, c) {
        PS.Sim.puff(S, ortVon(c), 'steam', c.x, c.y - 24, 1, { vy: -10, life: 1.4 });
        PS.Sim.puff(S, ortVon(c), N('tropfen'), c.x + 3, c.y - 20, 2, { spread: 4, vy: 20, g: 120, life: 0.6, floor: c.y });
        if (U.chance(0.2)) sfx(N('shower_rain'), { volume: 0.5, at: c });
      } },
    },
    [N('umziehen')]: { hidden: true },
    [N('aufpassen')]: {
      sitting: true, face: 'happy',
      arms(t) { const k = t - Math.floor(t / 5) * 5; return k < 1.2 ? (Math.floor(t * 4) % 2 ? A01 : A00) : A00; },
      fx: { every: 6, run(S, c, o) {
        if (o && API.kinderImWasser && API.kinderImWasser(S, ortVon(o)) && U.chance(0.35)) {
          sfx(N('whistle_soft'), { at: c });
          PS.Sim.puff(S, ortVon(c), 'heart', c.x, c.y - 30, 1, { vy: -12 });
        }
      } },
    },
    [N('kiosk_holen')]: { face: 'happy', arms() { return A01; } },
    [N('essen')]: {
      face: 'happy',
      arms(t) { return Math.floor(t * 2.5) % 2 ? A01 : A00; },
      fx: { every: 1.5, run(S, c) { sfx('eat', { volume: 0.6, at: c }); } },
    },
    [N('abtrocknen')]: {
      face: 'happy',
      arms(t) { return Math.floor(t * 3) % 2 ? A11 : A00; },
      overlay(S, c, F) {
        const n = 'pose.' + N('abtrocknen') + '.over.b' + F.bw + 'x' + F.bh;   // Handtuch je Rumpfklasse
        if (hat(n)) { spr(n, F.bx, F.bodyTop); return; }
        R(F.bx - 1, F.bodyTop - 1, F.bw + 2, 3, TUCH);
        R(F.bx - 1, F.bodyTop, F.bw + 2, 1, WEISS);
      },
    },
    [N('werfen')]: {
      face: 'happy',
      arms(t) { return Math.floor(t * 2) % 2 ? A01 : A00; },
      fx: { every: 0.6, run(S, c) {
        PS.Sim.puff(S, ortVon(c), N('ring'), c.x + c.dir * 5, c.y - 22, 1, { vx: c.dir * 30, vy: -40, g: 150, life: 0.9, floor: c.y + 8, color: U.pick(RINGE) });
      } },
    },
  };

  // ---------------------------------------------------------------------------
  // Badezeug: Badeanzug (für alle gleich bedeckt), Arme und Beine in Hautfarbe, Schwimmflügel für Kleine
  const haut = (F) => (F.look && F.look.skin) || SKIN;
  function armHaut(F, ax, up, side, skin, fluegel) {
    const top = F.bodyTop;
    if (up) {
      const ox = ax + side * 2;
      R(ax, top, 2, 2, skin);
      R(ox, top - 4, 2, 5, skin);
      if (fluegel) { R(ox - 1, top - 3, 4, 2, FLUEGEL); P(ox - 1, top - 3, FLUEGEL_L); }
    } else {
      R(ax, top + 1, 2, Math.max(1, F.bh - 2), skin);
      if (fluegel) { R(ax - 1, top + 1, 4, 2, FLUEGEL); P(ax - 1, top + 1, FLUEGEL_L); }
    }
  }
  const charLayers = [
    {
      id: N('badebeine'), z: 'beine', when: badeAn,
      draw(S, c, F) {
        const skin = haut(F), bx = F.bx, bw = F.bw, top = F.legTop;
        if (F.sitting) { R(bx + 1, top, 2, 2, skin); R(bx + bw - 3, top, 2, 2, skin); return; }
        const la = typeof F.legA === 'number' ? F.legA : 0, lb = typeof F.legB === 'number' ? F.legB : 0;
        R(bx + 1, top, 2, Math.max(1, F.lh + la - 1), skin);
        R(bx + bw - 3, top, 2, Math.max(1, F.lh + lb - 1), skin);
      },
    },
    {
      id: N('badeanzug'), z: 'koerper', when: badeAn,
      draw(S, c, F) {
        const k = v6(c.ext[ID].f, BADEZEUG.length), col = BADEZEUG[k], skin = haut(F);
        const bx = F.bx, bw = F.bw, bh = F.bh, top = F.bodyTop;
        if (F.out && F.out.style === 'dress') {   // Rocksaum wird zur Rüsche des Badekleids
          R(bx - 2, top + bh - 2, bw + 4, 2, col); R(bx - 2, top + bh, bw + 4, 1, BADE_D[k]);
        }
        R(bx, top, bw, bh, col);
        R(bx, top, bw, 1, skin); P(bx + 1, top, col); P(bx + bw - 2, top, col);   // Schultern mit Trägern
        for (let i = 2; i < bh - 1; i += 2) P(bx + 1 + (i % 4), top + i, BADE_L[k]);
      },
    },
    {
      id: N('schwimmfluegel'), z: 'arme', when: badeAn,
      draw(S, c, F) {
        const skin = haut(F), fl = API.braucht ? API.braucht(c) : false;
        armHaut(F, F.bx - 2, F.armL, -1, skin, fl);
        armHaut(F, F.bx + F.bw, F.armR, 1, skin, fl);
      },
    },
  ];

  // HD-Figurenteile (Blatt art/schwimmbad-figur.json), vorbereitet für hd/figuren: Frame-Namen je Rumpfklasse und
  // Armstellung. Noch nicht eingebaut (die charLayers zeichnen weiter mit draw): charLayers.sprite bekäme die
  // Umfärbung der Figur (Hemdfarbe statt Badezeug-Farbe), die Armbilder haben den Schulterpunkt als Pivot statt
  // (F.bx, F.bodyTop), und das Figurenblatt nutzt noch eigene Schlüsselrampen statt PS.Art.FIG_KEY.
  function badeFrames(c, F) {
    const b = 'b' + F.bw + 'x' + F.bh;
    // Schwimmflügel-Arme gibt es nur für die Klassen der Kleinen (b6x3, b6x4, b7x5), sonst nackte Arme
    const fl = API.braucht && API.braucht(c) && !!PS.Sprites && PS.Sprites.has('fig.arm.' + b + '.0.l.' + N('fluegel'));
    const arm = N(fl ? 'fluegel' : 'haut');
    return {
      rumpf: 'fig.rumpf.' + b + '.' + N('badeanzug') + (F.out && F.out.style === 'dress' ? '.kleid' : ''),
      armL: 'fig.arm.' + b + '.' + (F.armL ? 1 : 0) + '.l.' + arm,
      armR: 'fig.arm.' + b + '.' + (F.armR ? 1 : 0) + '.r.' + arm,
    };
  }

  // ---------------------------------------------------------------------------
  // Hand-Dinge (höchstens 6 Rechtecke)
  const STUFEN = ALLE;
  const items = {
    [N('handtuch')]: {
      sprite: 'item.' + N('handtuch'),
      draw(x, y) { x = Math.round(x); y = Math.round(y); R(x - 1, y - 4, 4, 5, TUCH); R(x - 1, y - 3, 4, 1, WEISS); R(x - 1, y - 1, 4, 1, WEISS); },
      use: { ads: { energy: 5, hygiene: 5 }, dur: 3, pose: N('abtrocknen'), consume: true }, wert: 1, stages: STUFEN,
    },
    [N('pommes')]: {
      sprite: 'item.' + N('pommes'),
      draw(x, y) {
        x = Math.round(x); y = Math.round(y);
        R(x - 1, y - 3, 4, 4, ROT); P(x, y - 2, WEISS);
        R(x - 1, y - 5, 1, 2, FRIES); R(x + 1, y - 6, 1, 3, FRIES); R(x + 2, y - 5, 1, 2, FRIES);
      },
      use: { ads: { hunger: 18 }, dur: 4, pose: N('essen'), consume: true }, wert: 1, stages: STUFEN,
    },
    [N('eis')]: {
      sprite: 'item.' + N('eis'),
      draw(x, y) { x = Math.round(x); y = Math.round(y); R(x, y - 1, 1, 2, HOLZ); R(x - 1, y - 5, 3, 4, C.pink); P(x - 1, y - 5, WEISS); },
      use: { ads: { hunger: 10, fun: 6 }, dur: 4, pose: N('essen'), consume: true }, wert: 1, stages: STUFEN,
    },
    [N('brezel')]: {
      sprite: 'item.' + N('brezel'),
      draw(x, y) {
        x = Math.round(x); y = Math.round(y);
        R(x - 2, y - 4, 5, 1, BREZEL); R(x - 2, y - 3, 1, 2, BREZEL); R(x + 2, y - 3, 1, 2, BREZEL);
        R(x - 1, y - 1, 3, 1, BREZEL); P(x, y - 3, BREZEL_L);
      },
      use: { ads: { hunger: 16 }, dur: 4, pose: N('essen'), consume: true }, wert: 1, stages: STUFEN,
    },
  };

  // ---------------------------------------------------------------------------
  // Typen
  const types = {
    [T.eingang]: {
      w: 26, h: 36, movable: false, layer: PS.LAYER.BACK, place: 'innen', tags: ['schwimmbad', 'tuer'],
      portal: { to: 'zuhause' },
      draw: drawEingang, sprite: HD.eingang,
      tap(S, o, r) {
        o.state.open = 1.6;
        sfx(N('door_chime'));
        puff(S, ortVon(o), 'sparkle', r.cx, r.y + 8, 4, { spread: 8 });
      },
    },
    [T.kiosk]: {
      w: 34, h: 30, movable: false, layer: PS.LAYER.FURN, place: 'innen', tags: ['schwimmbad', 'essen'],
      state: { schild: 0 }, persist: ['schild'],
      draw: drawKiosk, sprite: HD.kiosk, overlay: OVER.kiosk, tap: tapKiosk,
      use: {
        need: 'hunger', rate: 8, ads: { hunger: 8, fun: 1 }, dur: 3, pose: N('kiosk_holen'), slots: [10, 20], stages: ALLE,
        sfx: N('kiosk_bell'),
        appeal(S) { return PS.Cal.daylight(S) < 0.4 ? 0.4 : 1; },
        end(S, c, o, interrupted) { if (!interrupted && API.kioskGeben) API.kioskGeben(S, c, o); },
      },
    },
    [T.kabine]: {
      w: 20, h: 36, movable: false, layer: PS.LAYER.TALL, place: 'innen', tags: ['schwimmbad', 'umkleide'],
      state: { variant: 0, farbe: 0 }, persist: ['variant', 'farbe'],
      draw: drawKabine, sprite: HD.kabine, overlay: OVER.kabine,
      tap(S, o, r) {
        o.state.open = 1.5;
        o.state.farbe = (v6(o.state.farbe, BADEZEUG.length) + 1) % BADEZEUG.length;   // Durchwechseln: nächste Farbe
        sfx(N('curtain_swish'));
        puff(S, ortVon(o), 'sparkle', r.cx, r.y - 2, 4, { spread: 4, color: BADEZEUG[o.state.farbe] });
      },
      use: {
        need: null, dur: 1.6, pose: N('umziehen'), slots: [10], stages: ALLE, sfx: N('curtain_swish'),
        start(S, c, o) { o.state.open = 0; },
        end(S, c, o, interrupted) {
          o.state.open = 1.2;
          if (interrupted || !API.badezeugAn) return;
          if (API.traegtBadezeug(c)) API.badezeugAus(S, c, false);
          else {
            API.badezeugAn(S, c, v6(o.state.farbe, BADEZEUG.length), false);
            o.state.farbe = (v6(o.state.farbe, BADEZEUG.length) + 1) % BADEZEUG.length;
          }
        },
      },
    },
    [T.dusche]: {
      w: 16, h: 40, movable: false, layer: PS.LAYER.TALL, place: 'innen', tags: ['schwimmbad', 'dusche', 'waschen'],
      state: { aus: 0 }, persist: [], resetOnLoad: { on: false },
      draw: drawDusche, sprite: HD.dusche, tick: tickDusche,
      tap(S, o, r) {
        const s = o.state;
        s.on = !s.on;
        s.aus = s.on ? 8 : 0;
        sfx(s.on ? N('shower_rain') : 'tap');
        if (s.on) puff(S, ortVon(o), 'steam', r.x + 12, r.y + 8, 2, { vy: -10, life: 1.4 });
      },
      use: {
        need: 'hygiene', rate: 12, ads: { hygiene: 12, energy: 2 }, dur: 5, pose: N('duschen'), slots: [11], stages: ALLE,
        sfx: N('shower_rain'), turnOn: true,
        appeal(S, c) { const f = c.ext && c.ext[ID]; return f && f.nass > 0 ? 2 : 1; },
        start(S, c, o) { o.state.on = true; o.state.aus = 0; },
        end(S, c, o, interrupted) {
          o.state.aus = 1.5;
          if (!interrupted) PS.Feelings.cause(S, c, 'zufrieden', { staerke: 1, quelle: ID });
        },
      },
    },
    [T.elefant]: {
      w: 30, h: 20, movable: false, layer: PS.LAYER.FURN, place: 'innen', tags: ['schwimmbad', 'wasser', 'rutsche'],
      draw: drawElefant, sprite: HD.elefant,
      tap(S, o, r) {
        o.state.open = 1.6;
        sfx(N('elephant_toot'));
        PS.Sim.later(S, 0.35, 'splash', { volume: 0.4, pitch: 1.4 });
        puff(S, ortVon(o), N('tropfen'), r.x + 25, r.y - 2, 10, { spread: 3, vx: 18, vy: -55, g: 160, life: 1.1, floor: r.y + r.h + 1 });
      },
      use: {
        need: 'fun', rate: 12, ads: { fun: 12 }, dur: 7, pose: N('elefantenrutsche'), slots: [4], stages: KLEINE, prefer: ['kleinkind'],
        appeal: wasserLust,
        start(S, c) { insWasser(S, c); },
        end(S, c, o, interrupted) { ausDemWasser(S, c, interrupted, 'verspielt'); },
      },
    },
    [T.planschbecken]: {
      w: 56, h: 8, movable: false, layer: PS.LAYER.FURN, place: 'innen', tags: ['schwimmbad', 'wasser', 'becken'],
      draw: drawPlansch, sprite: N('planschbecken'), overlay: OVER.planschbecken, hit: wasserTreffer(TP),
      tap(S, o, r) {
        o.state.wiggle = 1.4;
        sfx(N('duck_squeak'), { pitch: U.rand(0.9, 1.15) });
        PS.Sim.later(S, 0.2, N('duck_squeak'), { pitch: 1.25, volume: 0.8 });
        puff(S, ortVon(o), N('tropfen'), r.cx, r.y + r.h - 2, 6, { spread: 12, vy: -30, g: 160, life: 0.8, floor: r.y + r.h + 1 });
      },
      use: {
        need: 'fun', rate: 10, ads: { fun: 10, hygiene: 2 }, dur: 7, pose: N('planschen'), slots: [14, 30, 46], stages: KLEINE,
        prefer: ['kleinkind'], sfx: 'splash',
        appeal: wasserLust,
        start(S, c) { insWasser(S, c); },
        end(S, c, o, interrupted) { ausDemWasser(S, c, interrupted, 'verspielt'); },
      },
    },
    [T.rutsche]: {
      w: 46, h: 62, movable: false, layer: PS.LAYER.TALL, place: 'innen', tags: ['schwimmbad', 'wasser', 'rutsche'],
      skill: 'sport',
      draw: drawRutsche, sprite: N('rutsche'), overlay: OVER.rutsche,
      tap(S, o, r) {
        o.state.open = 1.6;
        sfx(N('slide_whoosh'), { pitch: 1.2 });
        PS.Sim.later(S, 0.9, N('big_splash'), { volume: 0.7 });
        PS.Sim.later(S, 0.95, N('duck_squeak'), { volume: 0.6 });
      },
      use: {
        need: 'fun', rate: 15, ads: { fun: 15 }, dur: 6.8, pose: N('rutschen'), slots: [4], stages: ['kind', 'teen', 'erwachsen', 'senior'],
        prefer: ['kind'],
        appeal: wasserLust,
        start(S, c) { insWasser(S, c); },
        // Wunschblase, Auswahlherz und Trefferfläche hängen an (c.x, c.y), nicht am anchor der Pose: die Figur
        // wandert darum mit Leiter, Röhre und Becken mit (QA: die Blase blieb sonst auf halber Höhe stehen).
        // finishUse stellt sie danach wieder auf den Boden.
        tick(S, c, o) {
          const a = rutschAnchor(S, c, o);
          if (a) { c.x = a.x; c.y = a.y; }
        },
        end(S, c, o, interrupted) {
          ausDemWasser(S, c, interrupted, 'aufgeregt');
          if (!interrupted && API.daten) { const d = API.daten(S); d.rutschen = Math.min(1e6, d.rutschen + 1); }
        },
      },
    },
    [T.becken]: {
      w: 248, h: 8, movable: false, layer: PS.LAYER.FURN, place: 'innen', tags: ['schwimmbad', 'wasser', 'becken'],
      skill: 'sport',
      state: { ringe: API.ALLE_RINGE || 31 }, persist: ['ringe'],
      draw: drawBecken, sprite: HD.becken, overlay: OVER.becken, tap: tapBecken, hit: wasserTreffer(TB),
      use: {
        need: 'fun', rate: 11, ads: { fun: 11, hygiene: 3 }, dur: 12, pose: N('bahnschwimmen'), slots: BAHNSTART, stages: ALLE,
        tick: bahnSchwimmen,
        prefer: ['kind', 'kleinkind'], sfx: 'splash',
        appeal(S, c, o) { return wasserLust(S, c) * (o.state.ringe > 0 && API.braucht && API.braucht(c) ? 1.3 : 1); },
        // Ringe tauchen: tickSlow (00-pack) holt alle tauchSek Spielsekunden einen Ring vom Grund
        start(S, c) { insWasser(S, c); if (API.figur) API.figur(c).tz = 0; },
        end(S, c, o, interrupted) { if (API.figur) API.figur(c).tz = 0; ausDemWasser(S, c, interrupted, 'verspielt'); },
      },
    },
    [T.sprungbrett]: {
      w: 28, h: 20, movable: false, layer: PS.LAYER.TALL, place: 'innen', tags: ['schwimmbad', 'wasser', 'sport'],
      skill: 'sport',
      sprite(o) { return o.state.wiggle > 0 ? N('sprungbrett.feder') : T.sprungbrett; },
      draw(x, y, w, h, s) {
        R(x + 1, y + 3, 2, h - 3, CHROM_D); R(x + 6, y + 3, 2, h - 3, CHROM_D);
        for (let i = 6; i < h; i += 4) R(x + 3, y + i, 3, 1, CHROM);
        box(x, y, w, 3, BLAU); R(x + w - 4, y + (s.wiggle > 0 ? 2 : 1), 4, 2, ROT);
      },
      hit(o, x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y - 2 && y <= r.y + (x <= r.x + 9 ? r.h : 9); },
      tap(S, o, r) {
        o.state.wiggle = 0.28;
        sfx(N('duck_squeak'), { at: o.loc, pitch: 0.8 });
        puff(S, o.loc, N('tropfen'), r.x + 25, r.y + 1, 5, { vy: -22, g: 110, floor: r.y + r.h });
      },
      use: {
        need: 'fun', rate: 14, ads: { fun: 14 }, dur: 4.2, pose: N('springen'), slots: [5],
        stages: ['kind', 'teen', 'erwachsen', 'senior'], prefer: ['kind', 'teen'], appeal: wasserLust,
        start(S, c) { insWasser(S, c); c.dir = 1; },
        tick(S, c, o) {
          const a = sprungAnchor(S, c, o), t = useT(c);
          c.x = a.x; c.y = a.y;
          if (t >= 1.45 && t < ABSPRUNG) o.state.wiggle = ABSPRUNG - t;
          if (t >= ABSPRUNG && !c.use.abgesprungen) {
            c.use.abgesprungen = true;
            sfx(N('slide_whoosh'), { at: c, pitch: 1.3, volume: 0.55 });
          }
          if (t >= LANDUNG && !c.use.gelandet) {
            c.use.gelandet = true;
            sfx(N('big_splash'), { at: c });
            puff(S, o.loc, N('tropfen'), a.x, boden(o), 15, { spread: 10, vy: -60, g: 145, floor: boden(o) + 1 });
          }
        },
        end(S, c, o, interrupted) { ausDemWasser(S, c, interrupted, 'aufgeregt'); },
      },
    },
    [T.hochstuhl]: {
      w: 18, h: 42, movable: false, layer: PS.LAYER.TALL, place: 'innen', tags: ['schwimmbad', 'sitz'],
      draw: drawHochstuhl, sprite: HD.hochstuhl,
      tap(S, o, r) {
        o.state.wiggle = 1.4;
        sfx(N('whistle_soft'));
        puff(S, ortVon(o), 'sparkle', r.x + 13, r.y + 18, 3, { spread: 4 });
      },
      use: {
        need: 'energy', rate: 4, ads: { energy: 4, fun: 3 }, dur: 14, pose: N('aufpassen'), slots: [9], sitY: 31, stages: GROSSE,
        appeal(S, c, o) { return API.kinderImWasser && API.kinderImWasser(S, ortVon(o)) ? 3 : 0.4; },
        end(S, c, o, interrupted) { if (!interrupted) PS.Feelings.cause(S, c, 'zufrieden', { staerke: 1, quelle: ID }); },
      },
    },
    [T.wellenbecken]: {
      w: 108, h: 6, movable: false, layer: PS.LAYER.FURN, place: 'innen', tags: ['schwimmbad', 'wasser', 'becken'],
      skill: 'sport',
      state: { welle: 0 }, persist: [], resetOnLoad: { welle: 0 },
      draw: drawWellen, sprite: HD.wellenbecken, overlay: OVER.wellenbecken, tick: tickWellen, hit: wasserTreffer(TW),
      tap(S, o, r) {
        if (o.state.welle > 2) {                                              // läuft schon: großer Platsch
          sfx('splash', { pitch: 0.9 });
          puff(S, ortVon(o), N('spritzer'), r.cx, r.y + r.h - 4, 6, { spread: 20, vy: -30, g: 120, life: 0.8, floor: r.y + r.h + 1 });
          return;
        }
        if (API.welleStarten) API.welleStarten(S, o, false);
      },
      use: {
        need: 'fun', rate: 12, ads: { fun: 12, hygiene: 2 }, dur: 9, pose: N('schwimmen'), slots: [16, 40, 64, 88], stages: ALLE,
        sfx: 'splash',
        appeal(S, c, o) { return wasserLust(S, c) * (o.state.welle > 0 ? 1.4 : 1); },
        start(S, c) { insWasser(S, c); },
        end(S, c, o, interrupted) { ausDemWasser(S, c, interrupted, 'verspielt'); },
      },
    },
    [T.liege]: {
      w: 26, h: 10, movable: true, layer: PS.LAYER.FURN, place: 'beides', tags: ['schwimmbad', 'sitz'],
      state: { variant: 0 }, persist: ['variant'],
      catalog: { group: 'draussen', order: 72, price: 4, hidden: true },   // wasserspass hat den Liegestuhl
      draw: drawLiege, sprite: HD.liege,
      tap(S, o) { o.state.wiggle = 1; sfx('tap', { pitch: 0.9 }); },
      use: { need: 'energy', rate: 6, ads: { energy: 6 }, dur: 8, pose: 'sit', slots: [9, 18], sitY: 6, stages: ALLE },
    },
    [T.lampe]: {
      w: 12, h: 8, ceiling: true, movable: false,
      layer: PS.LAYER.WALL, place: 'innen', tags: ['schwimmbad', 'licht'],
      light: 'room',
      draw: drawLampe, sprite: HD.lampe,
      tap(S, o, r) {
        o.state.on = !o.state.on;
        sfx('lamp');
        if (o.state.on) puff(S, ortVon(o), 'sparkle', r.cx, r.y + r.h, 3, { spread: 4 });
      },
    },
    [T.wegweiser]: {
      w: 14, h: 28, movable: true, layer: PS.LAYER.SMALL, place: 'aussen', tags: ['schwimmbad', 'tuer'],
      catalog: { group: 'draussen', order: 71, price: 3, hidden: true },   // die Landkarte ersetzt Wegweiser
      portal: { to: 'schwimmbad', arriveAt: T.eingang },
      draw: drawWegweiser, sprite: N('wegweiser'),
      tap(S, o, r) {
        o.state.wiggle = 1.2;
        sfx('splash', { volume: 0.5, pitch: 1.3 });
        puff(S, ortVon(o), N('tropfen'), r.cx, r.y + 2, 4, { spread: 5, vy: -30, g: 160, life: 0.8, floor: r.y + r.h });
      },
    },
  };

  Object.assign(API, { KURVE, RUTSCH_T, ELE_T, schwimmAnchor, rutschAnchor, elefantAnchor, taucht, HD, badeFrames });
  PS.Packs.addTo(ID, { types, items, poses, charLayers });
})(globalThis.PS = globalThis.PS || {});
