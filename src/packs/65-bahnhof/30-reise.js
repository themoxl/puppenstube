// Pack „Bahnhof“, Teil 4: die Zugfahrt als ruhiges Zwischenspiel (UI-Modus 'bahnhof:reise', blocksWorld).
// Außenansicht und Abteile. Die Kamera folgt am Ziel dem ersten Fahrgast.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'bahnhof';
  const API = (PS.Packs.def(ID) || {}).api || {};
  const K = API._ || {};
  const SND = K.SND, TUNE = K.TUNE;
  const MODUS = ID + ':reise';
  const TEMPO = 55;              // nahe Ebene höchstens 55 px/s (03 §2.8)
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  /** Dauer der Fahrt in Sekunden (tune.fahrt, 99-abstimmung darf kürzen) */
  const dauer = () => U.clamp(+TUNE.fahrt || 8, 4, 20);

  // Strecke (Weg der nahen Ebene unter der Zugmitte): Brücke, Tunnel, Ziel-Bahnsteig. Gerechnet für 12 s (≈ 545 px);
  // kürzere Fahrten stauchen Brücke und Tunnel, der Bahnsteig liegt immer gleich zum Ende.
  const BRUECKE = [60, 176], TUNNEL = [236, 396], STEIG = [500, 1400];
  let SCHILD_R = 645, stDauer = 0;
  function strecke() {
    const D = dauer();
    if (D === stDauer) return;
    stDauer = D;
    const ende = weg(D), k = ende / 545;
    BRUECKE[0] = Math.round(60 * k); BRUECKE[1] = Math.round(176 * k);
    TUNNEL[0] = Math.round(236 * k); TUNNEL[1] = Math.round(396 * k);
    STEIG[0] = Math.round(ende - 44); STEIG[1] = STEIG[0] + 900;
    SCHILD_R = Math.round(ende + 101);
  }
  // Kühe auf den Feldern (mittlere Ebene, Faktor 0,45): Lage und Fleckenmuster
  const KUEHE = [[54, 0], [84, 1], [196, 0], [228, 1], [330, 0]];
  const MITTE = 0.45;

  // Farben (einmal gemischt)
  const sh = (c, t) => U.mix(c, C.ink, t == null ? 0.3 : t);
  const li = (c, t) => U.mix(c, C.white, t == null ? 0.35 : t);
  const WOLKE = li(C.white, 0.2), WOLKE_N = U.mix(C.skyNightBot, C.white, 0.18);
  const WEIZEN = '#f3d77a', WEIZEN_D = sh('#f3d77a', 0.15), ACKER = li(C.soil, 0.3), ACKER_D = C.soil;
  const ZAUN = li(C.wood, 0.25);
  const KUH = C.white, KUH_F = C.brown, KUH_D = sh(C.white, 0.2), KUH_N = C.pink;
  const HOF_W = C.wallOut, HOF_D = C.roof;
  const SCHOTTER = li(C.stone, 0.15), SCHIENE = C.greyDark, SCHIENE_L = C.greyLight, SCHWELLE = li(C.woodDark, 0.1);
  const MAST = li(C.woodDark, 0.15), DRAHT = li(C.greyDark, 0.3);
  const WASSER = '#7fc8f0', WASSER_L = li('#7fc8f0', 0.45), WASSER_D = sh('#7fc8f0', 0.15);
  const BRUECKE_C = li(C.stone, 0.1), BRUECKE_D = sh(C.stone, 0.2);
  const BERG = '#a7b59a', BERG_D = sh('#a7b59a', 0.2), BERG_L = li('#a7b59a', 0.3), FELS = C.stone, FELS_D = sh(C.stone, 0.25);
  const ROHR = '#4a4f78', ROHR_L = '#5d6290', LAMPE = C.lightWarm;
  const STEIG_C = C.slab, STEIG_L = li(C.slab, 0.5), MAUER = li(C.stone, 0.3);
  const NACHT_F = C.skyNightTop;

  // HD-Bilder: Frame da und dekodiert?; Nacht-Umfärbung je Gruppe (Farben der Frames → 45 % Richtung Nachthimmel)
  const bild = (n) => !!PS.Sprites && PS.Sprites.drawable(n);
  const KUH_B = ID + ':reise.kuh', HOF_B = ID + ':reise.hof', SCHILD_B = ID + ':reise.schild';
  const LAND = ID + ':reise.land', LB = LAND + '.';
  const NACHT_FARBEN = {
    [KUH_B]: ['#8e8aa6', '#ffffff', '#fffaf2', '#9a6a44', '#eeeef4', '#3b2a2a', '#ffbfd8', '#cf6c9c', '#6e4434'],
    [HOF_B]: ['#7a2a3a', '#ea7a6c', '#b23e3a', '#d9544d', '#7a5048', '#f1d9b5', '#d9bb92', '#ffffff', '#bfe8ff',
      '#c98b55', '#5e3a3c', '#a8703f'],
  };
  const nachtPals = {};
  function nachtPal(group) {
    if (nachtPals[group] !== undefined) return nachtPals[group];
    const map = {};
    for (const c of NACHT_FARBEN[group]) map[c] = U.mix(c, C.skyNightBot, 0.45);
    return (nachtPals[group] = PS.Sprites.recolor(group, map));
  }
  // Landschaft: genau die Rampen aus art-src/bahnhof.mjs LAND_RAMPEN (der Generator prüft, dass die Bilder nur diese
  // Töne nutzen). grass folgt dem Thema gras, green dem Thema laub (wie PS.Render.themePal), nachts alles 45 % zum
  // Nachthimmel wie n().
  const LAND_GRAS = ['#2f6a45', '#5aa845', '#7cc95a', '#9fdc7a', '#d2f29a'];
  const LAND_LAUB = ['#2c6648', '#459458', '#6cc46a', '#9ee08a', '#d6f6b4'];
  const LAND_REST = [
    '#4a2c2c', '#6e4630', '#8b5a3c', '#ad7a52', '#cf9e72',   // soil
    '#5e5466', '#8a7d80', '#b5a596', '#d4c8b8', '#efe6d8',   // stone
    '#2f5f9a', '#3f8fc8', '#6cc0e8', '#a3e3f4', '#e2fbfb',   // water
    '#141838', '#232a5a', '#323a74', '#4a5296', '#6a6fb6',   // night
    '#d9922a', '#f7c95a', '#ffe9a8', '#fff3cf', '#fffaf2',   // lamp
    '#5e3a3c', '#a8703f', '#c98b55', '#dfa772', '#f2c88e',   // wood
    '#a86e2a', '#dea23a', '#f7d354', '#ffe98e', '#fff8cf',   // yellow
    '#9e4373', '#cf6c9c', '#f49ac1', '#ffbfd8', '#ffe2ee',   // pink
    '#9a8478', '#e2d2c0', '#f6ead8', '#ffffff',              // cream
    '#454760', '#6f6f7c', '#a3a3ad', '#d6d6de',              // steel
  ];
  // Zielrampe für eine Themenfarbe (Mitte, dunkel, hell); bleibt die Mitte, bleiben die ungenannten Töne (Sommer = Bild)
  function themaRampe(src, mid, dk, lt, into) {
    const Sp = PS.Sprites, same = mid.toLowerCase() === src[2], r = Sp.ramp(mid);
    const t1 = dk || (same ? src[1] : r[1]), t3 = lt || (same ? src[3] : r[3]);
    const t0 = t1.toLowerCase() === src[1] ? src[0] : Sp.ramp(t1)[1];
    const t4 = t3.toLowerCase() === src[3] ? src[4] : Sp.ramp(t3)[3];
    const to = [t0, t1, mid, t3, t4];
    for (let i = 0; i < 5; i++) into[src[i]] = to[i];
  }
  let landKey = '', landPalV = null;
  function landPal(A, nacht) {
    const th = [A.theme('gras', C.grass), A.theme('grasDunkel', C.grassDark), A.theme('grasHell', C.grassLight),
      A.theme('laub', C.green), A.theme('laubDunkel', null), A.theme('laubHell', null)];
    const key = th.join('|') + (nacht ? 'n' : 't');
    if (key === landKey) return landPalV;
    const map = {};
    themaRampe(LAND_GRAS, th[0], th[1], th[2], map);
    themaRampe(LAND_LAUB, th[3], th[4], th[5], map);
    for (const c of LAND_REST) map[c] = c;
    if (nacht) for (const c in map) map[c] = U.mix(map[c], C.skyNightBot, 0.45);
    landKey = key;
    return (landPalV = PS.Sprites.recolor(LAND, map));
  }
  // Kachelband: Frame name (Breite kw logisch) lückenlos von x0 bis x1, Oberkante y, Phase ph; Ränder per part
  const OPT_L = { anchor: 'oben', flip: false, pal: null, alpha: null };
  function band(A, name, x0, x1, y, ph, kw, pal) {
    const Sp = PS.Sprites, g = A.g(), sz = Sp.size(name), k = PS.RES || 2;
    if (!sz || x1 <= x0) return;
    OPT_L.pal = pal; OPT_L.flip = false;
    for (let x = x0 - (((Math.floor(ph) % kw) + kw) % kw); x < x1; x += kw) {
      const a = Math.max(x, x0), b = Math.min(x + kw, x1);
      if (b <= a) continue;
      if (a === x && b === x + kw) Sp.draw(g, name, x, y, OPT_L);
      else Sp.part(g, name, (a - x) * k, 0, (b - a) * k, sz.h, a, y, b - a, sz.h / k, pal);
    }
  }
  // Einzelteil oben links verankert (flip: im eigenen Rechteck gespiegelt)
  function teil(A, name, x, y, pal, flip) {
    OPT_L.pal = pal; OPT_L.flip = !!flip;
    PS.Sprites.draw(A.g(), name, x, y, OPT_L);
    OPT_L.flip = false;
  }
  const OPT_B = { anchor: null, flip: false, pal: null, alpha: null };
  function sprN(A, name, x, y, group, nacht) {
    OPT_B.pal = nacht ? nachtPal(group) : null;
    PS.Sprites.draw(A.g(), name, x, y, OPT_B);
  }

  // Theme-abhängige Mischfarben, nur bei Wechsel neu
  let farbKey = '', F = null;
  function farben(A, nacht) {
    const gras = A.theme('gras', C.grass), laub = A.theme('laub', C.green);
    const key = gras + laub + (nacht ? 'n' : 't');
    if (key !== farbKey) {
      farbKey = key;
      const n = (c) => (nacht ? U.mix(c, C.skyNightBot, 0.45) : c);
      F = {
        oben: nacht ? C.skyNightTop : A.theme('himmelOben', C.skyDayTop),
        unten: nacht ? C.skyNightBot : A.theme('himmelUnten', C.skyDayBot),
        huegel: n(U.mix(gras, C.white, 0.5)), huegel2: n(U.mix(gras, C.white, 0.32)),
        gras: n(gras), grasD: n(A.theme('grasDunkel', C.grassDark)), grasH: n(A.theme('grasHell', C.grassLight)),
        laub: n(laub), weizen: n(WEIZEN), weizenD: n(WEIZEN_D), acker: n(ACKER), ackerD: n(ACKER_D),
        zaun: n(ZAUN), kuh: n(KUH), kuhF: n(KUH_F), kuhD: n(KUH_D), hofW: n(HOF_W), hofD: n(HOF_D),
        schotter: n(SCHOTTER), mast: n(MAST), wasser: n(WASSER), wasserL: n(WASSER_L), wasserD: n(WASSER_D),
        bruecke: n(BRUECKE_C), brueckeD: n(BRUECKE_D), berg: n(BERG), bergD: n(BERG_D), bergL: n(BERG_L),
        fels: n(FELS), felsD: n(FELS_D), steig: n(STEIG_C), steigL: n(STEIG_L), mauer: n(MAUER),
        wolke: nacht ? WOLKE_N : WOLKE,
      };
    }
    return F;
  }

  // Zurückgelegter Weg der nahen Ebene: sanft anfahren, gleichmäßig fahren, sanft bremsen
  function weg(t) {
    const T1 = 1, T2 = dauer() - 2.6, TD = 2;
    if (t <= 0) return 0;
    if (t < T1) return (TEMPO * t * t) / (2 * T1);
    const d1 = (TEMPO * T1) / 2;
    if (t < T2) return d1 + TEMPO * (t - T1);
    const d2 = d1 + TEMPO * (T2 - T1);
    const u = Math.min(TD, t - T2);
    return d2 + TEMPO * (u - (u * u) / (2 * TD));
  }

  // ---------------------------------------------------------------------------
  let szene = null;
  const OPTS = { tuer: 0, nacht: false, t: 0, fahrt: true, winken: false, ziel: '', bob: 0 };

  /**
   * Zwischenspiel starten. info: { ziel, ids (Fahrgäste, deren Köpfe in den Fenstern sitzen), nr }.
   * @returns {boolean} läuft
   */
  function reiseZeigen(S, info) {
    info = info || {};
    if (szene) return true;
    strecke();
    const koepfe = [];
    const ids = Array.isArray(info.ids) ? info.ids : [];
    for (let i = 0; i < 4; i++) {
      const c = i < ids.length ? K.findChar(S, ids[i]) : null;
      if (c && c.look) koepfe.push({ an: true, skin: c.look.skin || '#f6d0b1', hair: c.look.hair || C.ink });
      else if ((((info.nr | 0) + i * 3) % 4) === 0) koepfe.push({ an: true, skin: '#e2a982', hair: '#8a4b2a' });
      else koepfe.push({ an: false, skin: '', hair: '' });
    }
    const gaeste = [];
    for (const id of ids.slice(0, 8)) {
      const e = K.einer(S, id);
      if (!e) continue;
      const platz = gaeste.length;
      gaeste.push({ figur: Object.assign({}, e, { x: 0, y: 0, travel: null, route: [], busy: { pose: 'sit' } }),
        tier: !K.findChar(S, id), platz, von: platz, los: -5, dauer: 1 });
    }
    szene = { t: 0, ziel: typeof info.ziel === 'string' ? info.ziel : '', koepfe, ids: ids.slice(0, 8), tipp: -9, gruss: -9,
      gaeste, innen: false, auswahl: 0,
      klack: 0.8, muh: false, tunnel: false, bremse: false, gong: false };
    if (!PS.UI.pushMode(MODUS)) { szene = null; return false; }
    return true;
  }
  function szeneTick(dt) {
    const z = szene;
    if (!z || !(dt > 0)) return;
    z.t += dt;
    const t = z.t, D = dauer();
    if (t >= z.klack && t < D - 1.5) { z.klack = t + 1.1; sfx(SND.roll, { volume: 0.4, pitch: U.rand(0.95, 1.05) }); }
    if (!z.muh && t > D * 0.15) { z.muh = true; sfx(SND.muh, { volume: 0.7 }); }
    if (!z.tunnel && weg(t) > TUNNEL[0] - 40) { z.tunnel = true; sfx(SND.horn, { volume: 0.6 }); }
    if (!z.bremse && t > D - 2.6) { z.bremse = true; sfx(SND.bremse, { volume: 0.7 }); }
    if (!z.gong && t > D - 1.2) { z.gong = true; sfx(SND.gong, { volume: 0.8 }); }
    if (t >= D) ende();
  }
  function ende() {
    if (!szene) return;
    if (PS.UI.mode() === MODUS) PS.UI.popMode();
    else szene = null;
  }

  // Treffer in derselben Geometrie, in der die Fahrt gezeichnet wird. Große Fingerflächen
  // erweitern kleine Kühe; der Zug liegt vor der Landschaft und gewinnt im Überlappungsfall.
  function reiseTreffer(z, p, V) {
    strecke();
    const W = Math.round((V && V.viewW) || z.w || 352), H = Math.round((V && V.H) || z.h || 216);
    const mitte = W >> 1, ry = Math.round(H * 0.72), d = weg(z.t), dm = d * MITTE;
    const x = p.sx, y = p.sy;
    if (x >= mitte - 80 && x <= mitte + 80 && y >= ry - 39 && y <= ry + 2) return { art: 'zug' };
    for (let i = 0; i < KUEHE.length; i++) {
      const kx = Math.round(mitte + KUEHE[i][0] - dm), ky = ry - 23 + (i % 2) * 2;
      if (x >= kx - 9 && x <= kx + 17 && y >= ky - 9 && y <= ky + 12) return { art: 'kuh', i };
    }
    const r = x - mitte + d;
    if (r >= BRUECKE[0] - 6 && r <= BRUECKE[1] + 6 && y >= ry - 2) return { art: 'fluss', r, y };
    if (r >= TUNNEL[0] - 10 && r <= TUNNEL[1] + 10 && y >= ry - 90 && y < ry) return { art: 'tunnel', r, y };
    return { art: 'landschaft', r: x - mitte + dm, y };
  }

  // ---------------------------------------------------------------------------
  // Ankunft im Bild (zug-4): Die Ansicht wechselt zum Ziel, die Kamera steht auf der ersten Figur, die dort angekommen
  // ist (wie Reisen über die Landkarte, nicht auf der Standardstelle des Ortes). Wer noch unterwegs ist (Zurück-Pfeil
  // vor dem Ende), kommt sofort an; die Kamera folgt bei der Ankunft (kameraNach, höchstens 15 s).
  let kameraNach = null;         // { ziel, ids, bis }
  /** Kamera des Ortes loc auf die Stelle x (Mitte der Ansicht); gilt sofort bzw. beim nächsten Ortswechsel dorthin */
  function kameraAuf(loc, x) {
    const V = PS.view;
    if (!V || !PS.UI || typeof x !== 'number' || !isFinite(x)) return;
    const want = Math.round(x - (V.viewW || 320) / 2);
    V.cams[loc] = want;
    if (PS.UI.loc() === loc) { PS.UI.setZoom(false); V.camX = want; V.camV = 0; PS.UI.clampCam(); }
  }
  function ankunftZeigen(S, z) {
    let x = null;
    for (const id of z.ids || []) {
      const e = K.einer ? K.einer(S, id) : K.findChar(S, id);
      if (!e) continue;
      const tr = e.mode === 'travel' ? e.travel : null;
      if (tr && tr.to === z.ziel && tr.phase === 'away') { tr.t = Math.max(tr.t, tr.dur); continue; }   // gleich da
      if (x == null && !tr && K.locOf(e) === z.ziel) x = e.x;
    }
    if (x != null) kameraAuf(z.ziel, x);
    else kameraNach = { ziel: z.ziel, ids: (z.ids || []).slice(), bis: (S.time || 0) + 15 };
    PS.UI.showLocation(z.ziel, x == null ? undefined : { target: { x, arrival: true } });
  }
  function angekommen(e) {
    const k = kameraNach;
    if (!k || !e || !e.e) return;
    if ((e.S.time || 0) > k.bis) { kameraNach = null; return; }
    if (e.to !== k.ziel || k.ids.indexOf(e.e.id) < 0) return;
    kameraNach = null;
    kameraAuf(k.ziel, e.e.x);
  }

  // ---------------------------------------------------------------------------
  // Zeichnen (Bildschirmkoordinaten). Ein Bild höchstens ≈ 300 Rechtecke.
  function kuh(A, x, y, art, t, f, nacht) {
    const kopfAb = Math.floor(t * 0.7 + art) % 3 === 0 ? 1 : 0;
    const name = KUH_B + '.v' + art + (kopfAb ? '.grasen' : '');
    if (bild(name)) { sprN(A, name, x, y, KUH_B, nacht); return; }   // Pivot = (x, y) des Rumpfs
    A.R(x, y, 11, 5, f.kuh);
    A.R(x + 2 + art * 4, y + 1, 3, 2, f.kuhF);
    A.R(x + 7 - art * 3, y + 3, 2, 2, f.kuhF);
    A.R(x - 3, y + 1 + kopfAb, 4, 3, f.kuh);
    A.P(x - 3, y + 3 + kopfAb, KUH_N);
    A.R(x + 1, y + 5, 1, 2, f.kuhD);
    A.R(x + 9, y + 5, 1, 2, f.kuhD);
  }
  function zeichneSzene(A, S, V, z) {
    const W = Math.round((V && (V.viewW || V.W)) || 352), H = Math.round((V && V.H) || 216);
    z.w = W; z.h = H;
    strecke();
    const t = z.t, d = weg(t), D = dauer();
    const nacht = PS.Cal.daylight(S) < 0.5;
    const f = farben(A, nacht);
    const R = A.R, P = A.P;
    const mitte = W >> 1;
    const hy = Math.round(H * 0.5), ry = Math.round(H * 0.72);
    const hd = bild(LB + 'boden'), lp = hd ? landPal(A, nacht) : null;
    const himmel = bild('sky.wolke.0');
    // Himmel
    R(0, 0, W, hy, f.oben);
    R(0, hy >> 1, W, hy - (hy >> 1), f.unten);
    if (nacht && himmel) {
      for (let i = 0; i < 7; i++) A.spr('sky.stern.' + (i % 3 === 0 ? 1 : 0), (i * 53 + 21) % W, 6 + ((i * 29) % (hy >> 1)), false, 'mitte');
      A.spr('sky.mond', W - 37, 15, false, 'mitte');
    } else if (nacht) {
      for (let i = 0; i < 7; i++) P((i * 53 + 21) % W, 6 + ((i * 29) % (hy >> 1)), C.white);
      R(W - 40, 12, 6, 6, C.lightWarm);
      R(W - 38, 12, 4, 4, f.oben);
    }
    // Wolken (6 px/s)
    const ow = Math.floor(t * 6) % 170;
    for (let x0 = -ow, n = 0; x0 < W + 170; x0 += 170, n++) {
      if (himmel) {
        const nw = 'sky.wolke.' + ((n * 2 + 1) % 4), nw2 = 'sky.wolke.' + ((n * 2) % 4);
        A.spr(nacht && bild(nw + '.nacht') ? nw + '.nacht' : nw, x0 + 20, 12, false, 'oben');
        A.spr(nacht && bild(nw2 + '.nacht') ? nw2 + '.nacht' : nw2, x0 + 100, 29, false, 'oben');
        continue;
      }
      R(x0 + 20, 18, 26, 5, f.wolke); R(x0 + 26, 14, 14, 4, f.wolke);
      R(x0 + 100, 34, 20, 4, f.wolke); R(x0 + 104, 31, 10, 3, f.wolke);
    }
    const dm = d * MITTE;
    if (hd) {
      // ferne Hügel (10 px/s), Felder mit Hecke und Bäumen (mittlere Ebene), Zaun
      band(A, LB + 'huegel', 0, W, hy - 24, t * 10, 130, lp);
      band(A, LB + 'feld', 0, W, hy - 20, dm, 144, lp);
      band(A, LB + 'zaun', 0, W, ry - 15, dm, 64, lp);
    } else {
      // ferne Hügel (10 px/s)
      const oh = Math.floor(t * 10) % 130;
      for (let x0 = -oh - 130; x0 < W + 130; x0 += 130) {
        R(x0, hy - 8, 90, 8, f.huegel); R(x0 + 14, hy - 14, 60, 6, f.huegel); R(x0 + 30, hy - 19, 28, 5, f.huegel);
        R(x0 + 76, hy - 6, 60, 6, f.huegel2); R(x0 + 88, hy - 10, 34, 4, f.huegel2);
      }
      // Felder (mittlere Ebene): Weizen, Wiese, Acker im Wechsel, Zaun, Bäume, ein Hof
      const of = Math.floor(dm) % 144;
      for (let x0 = -of - 144; x0 < W + 144; x0 += 144) {
        R(x0, hy, 48, ry - hy, f.weizen);
        for (let k = 4; k < 46; k += 8) R(x0 + k, hy + 2, 1, ry - hy - 4, f.weizenD);
        R(x0 + 48, hy, 48, ry - hy, f.gras);
        R(x0 + 96, hy, 48, ry - hy, f.acker);
        for (let k = hy + 4; k < ry - 2; k += 7) R(x0 + 97, k, 46, 1, f.ackerD);
        R(x0 + 60, hy - 10, 2, 10, MAST);
        R(x0 + 56, hy - 18, 10, 9, f.laub);
      }
      R(0, ry - 12, W, 1, f.zaun);
      const oz = Math.floor(dm) % 16;
      for (let x0 = -oz; x0 < W; x0 += 16) R(x0, ry - 14, 1, 5, f.zaun);
    }
    const hofX = Math.round(mitte + 170 - dm);
    if (hofX > -40 && hofX < W && bild(HOF_B)) sprN(A, HOF_B, hofX, hy, HOF_B, nacht);   // Pivot = (hofX, hy)
    else if (hofX > -40 && hofX < W) {
      R(hofX, hy - 6, 26, 14, f.hofW); R(hofX - 2, hy - 10, 30, 4, f.hofD); R(hofX + 4, hy - 13, 18, 3, f.hofD);
      R(hofX + 11, hy + 2, 5, 6, f.ackerD); P(hofX + 4, hy, C.glass); P(hofX + 20, hy, C.glass);
    }
    for (let i = 0; i < KUEHE.length; i++) {
      const kx = Math.round(mitte + KUEHE[i][0] - dm);
      if (kx > -14 && kx < W + 4) {
        const jubel = z.reaktion && z.reaktion.art === 'kuh' && z.reaktion.i === i && t - z.reaktion.t < 1.2;
        const ky = ry - 23 + (i % 2) * 2;
        kuh(A, kx, ky - (jubel ? Math.round(Math.abs(Math.sin((t - z.reaktion.t) * 6)) * 3) : 0), KUEHE[i][1], t, f, nacht);
        if (jubel) A.icon('heart', kx, ky - 10);
      }
    }
    // Bahndamm, Schotter, Schienen (nahe Ebene), Brücke mit Fluss
    const bx0 = Math.round(mitte + BRUECKE[0] - d), bx1 = Math.round(mitte + BRUECKE[1] - d);
    const tx0 = Math.round(mitte + TUNNEL[0] - d), tx1 = Math.round(mitte + TUNNEL[1] - d);
    const imTunnel = tx1 > 0 && tx0 < W;
    if (hd) {
      band(A, LB + 'boden', 0, W, ry, d, 64, lp);
      if (bx1 + 8 > 0 && bx0 - 8 < W) {
        band(A, LB + 'fluss', Math.max(bx0, -32), Math.min(bx1, W + 32), ry, t * 8, 32, lp);
        band(A, LB + 'bruecke', bx0, bx1, ry - 2, 0, 40, lp);
        teil(A, LB + 'widerlager', bx0 - 8, ry - 2, lp, false);
        teil(A, LB + 'widerlager', bx1, ry - 2, lp, true);
      }
      band(A, LB + 'gleis', 0, W, ry - 4, d, 20, lp);
      // Masten (nicht auf der Brücke, nicht am Berg), Fahrdraht
      const om = Math.floor(d) % 70;
      for (let x0 = W - om + 70; x0 > -10; x0 -= 70) {
        const r = x0 - mitte + d;
        if ((r > BRUECKE[0] - 10 && r < BRUECKE[1] + 10) || (r > TUNNEL[0] - 60 && r < TUNNEL[1] + 60) || r > STEIG[0]) continue;
        teil(A, LB + 'mast', x0 - 4, ry - 58, lp, false);
      }
      R(0, ry - 52, W, 1, DRAHT);
      // Tunnel innen und Bergflanken hinter dem Zug
      if (tx1 + 56 > 0 && tx0 - 56 < W) {
        band(A, LB + 'tunnel', tx0, tx1, ry - 47, 0, 36, lp);
        teil(A, LB + 'berg.l', tx0 - 56, ry - 87, lp, false);
        teil(A, LB + 'berg.r', tx1 + 8, ry - 87, lp, false);
      }
    } else {
      R(0, ry, W, H - ry, f.gras);
      R(0, ry + 6, W, H - ry - 6, f.grasD);
    }
    if (!hd && bx1 > 0 && bx0 < W) {
      R(bx0, ry, bx1 - bx0, H - ry, f.wasser);
      for (let k = 0; k < 4; k++) R(bx0 + 8 + ((k * 37 + Math.floor(t * 12)) % Math.max(1, bx1 - bx0 - 16)), ry + 8 + k * 5, 8, 1, f.wasserL);
      R(bx0, ry + 4, bx1 - bx0, 1, f.wasserD);
      R(bx0 - 4, ry - 2, bx1 - bx0 + 8, 4, f.bruecke);
      R(bx0 - 4, ry + 2, bx1 - bx0 + 8, 1, f.brueckeD);
      for (let x = bx0 + 18; x < bx1 - 10; x += 40) { R(x, ry + 2, 4, H - ry, f.bruecke); R(x + 4, ry + 2, 1, H - ry, f.brueckeD); }
      R(bx0 - 6, ry - 2, 3, H - ry + 2, f.brueckeD);
      R(bx1 + 3, ry - 2, 3, H - ry + 2, f.brueckeD);
    }
    if (!hd) {
      R(0, ry - 2, W, 2, f.schotter);
      const os = Math.floor(d) % 10;
      for (let x0 = -os; x0 < W; x0 += 10) R(x0, ry - 1, 4, 1, SCHWELLE);
      R(0, ry - 3, W, 1, SCHIENE);
      R(0, ry - 4, W, 1, SCHIENE_L);
      // Masten mit Draht (nahe Ebene), nicht auf der Brücke und nicht im Tunnel
      const om = Math.floor(d) % 70;
      for (let x0 = W - om + 70; x0 > -10; x0 -= 70) {
        const r = x0 - mitte + d;
        if ((r > BRUECKE[0] - 6 && r < BRUECKE[1] + 6) || (r > TUNNEL[0] - 6 && r < TUNNEL[1] + 6) || r > STEIG[0]) continue;
        R(x0, ry - 56, 2, 52, f.mast);
        R(x0 - 5, ry - 54, 8, 1, f.mast);
      }
      R(0, ry - 52, W, 1, DRAHT);
    }
    // Tunnel: Innenraum hinter dem Zug, mit Lampen
    if (imTunnel && !hd) {
      R(tx0, ry - 46, tx1 - tx0, 43, ROHR);
      R(tx0, ry - 14, tx1 - tx0, 2, ROHR_L);
    }
    // Ziel-Bahnsteig hinten (Dach), dann der Zug
    const sx0 = Math.round(mitte + STEIG[0] - d);
    if (sx0 < W) {
      const dx = Math.round(mitte + SCHILD_R + 40 - d);
      R(dx + 6, ry - 62, 2, 58, MAST);
      R(dx + 70, ry - 62, 2, 58, MAST);
      R(dx - 4, ry - 68, 86, 5, f.hofD);
      R(dx - 4, ry - 68, 86, 1, li(f.hofD, 0.3));
      R(dx - 4, ry - 63, 86, 1, sh(f.hofD, 0.25));
      R(dx + 20, ry - 30, 28, 26, f.hofW);
      R(dx + 24, ry - 26, 8, 8, C.glass);
      R(dx + 36, ry - 26, 8, 22, f.ackerD);
    }
    // Zug in der Mitte
    const zx = mitte - 75, zy = ry - 37;
    const zm = Math.abs(d - (TUNNEL[0] + TUNNEL[1]) / 2) < (TUNNEL[1] - TUNNEL[0]) / 2;
    OPTS.nacht = nacht || zm;
    OPTS.t = t;
    OPTS.fahrt = t < D - 0.6;
    OPTS.bob = OPTS.fahrt ? Math.floor(t * 6) % 2 : 0;
    OPTS.winken = t - z.gruss < 2.5 || (t > 1.2 && t < 3.4) || t > D - 1.6;
    OPTS.ziel = z.ziel;
    OPTS.tuer = t > D - 0.5 ? (t - D + 0.5) * 2 : 0;
    if (!z.innen && API.zeichneZug) API.zeichneZug(zx, zy, OPTS, z.koepfe);
    // Tunnel vorne: Schatten über dem Zugteil im Berg, Lampen, Berg darüber, Portale
    if (imTunnel) {
      const a = Math.max(tx0, zx), b = Math.min(tx1, zx + 150);
      const g = A.g();
      if (b > a) {
        g.globalAlpha = 0.4;
        R(a, zy, b - a, 37, NACHT_F);
        g.globalAlpha = 1;
      }
    }
    const e = z.reaktion;
    if (e && e.art !== 'zug' && e.art !== 'kuh' && t - e.t < 1.15) {
      const a = t - e.t, ex = Math.round(mitte + e.r - (e.art === 'landschaft' ? dm : d));
      const ey = Math.round(e.y - a * (e.art === 'fluss' ? 1 : 7));
      if (e.art === 'fluss') {
        for (let i = 0; i < 3; i++) R(ex - 5 - i * 2, ey + i * 3, 11 + i * 4, 1, f.wasserL);
        P(ex - 2, ey - 2, C.white);
      } else {
        // Warmes kleines Leuchten, keine blinkende Tunnelbeleuchtung.
        const g = A.g(); g.globalAlpha = Math.min(1, (1.15 - a) * 2);
        const col = e.art === 'tunnel' ? LAMPE : C.white;
        R(ex - 1, ey, 3, 1, col); R(ex, ey - 1, 1, 3, col);
        P(ex + 6, ey - 5, col); P(ex - 7, ey - 4, col);
        g.globalAlpha = 1;
      }
    }
    if (hd && tx1 + 56 > 0 && tx0 - 56 < W) {
      // Berg über dem Tunnel (Kachel), Gipfel je nach Tunnelbreite, Portale vor dem Zug
      band(A, LB + 'berg.mitte', tx0 - 8, tx1 + 8, ry - 87, 0, 48, lp);
      const bw = tx1 - tx0 + 16, n = Math.max(1, Math.floor(bw / 64)), k = PS.RES || 2;
      for (let i = 0; i < n; i++) {
        const name = LB + 'gipfel.' + (i % 2), sz = PS.Sprites.size(name);
        if (!sz) continue;
        teil(A, name, Math.round(tx0 - 8 + (bw * (i + 0.5)) / n - sz.w / k / 2), ry - 85 - sz.h / k, lp, false);
      }
      teil(A, LB + 'portal', tx0 - 10, ry - 54, lp, false);
      teil(A, LB + 'portal', tx1 - 2, ry - 54, lp, true);
    }
    if (imTunnel && !hd) {
      for (let x0 = tx0 + 18; x0 < tx1 - 2; x0 += 36) R(x0, ry - 44, 2, 2, LAMPE);
      const bw = tx1 - tx0;
      R(tx0 - 8, ry - 84, bw + 16, 38, f.berg);
      R(tx0 + 6, ry - 96, bw - 12, 12, f.berg);
      R(tx0 + 28, ry - 106, bw - 56, 10, f.berg);
      R(tx0 + 52, ry - 112, bw - 104, 6, f.berg);
      R(tx0 - 8, ry - 84, 14, 1, f.bergL); R(tx0 + 6, ry - 96, 22, 1, f.bergL); R(tx0 + 28, ry - 106, 24, 1, f.bergL);
      R(tx0 + 52, ry - 112, bw - 104, 1, f.bergL);
      R(tx1 + 6, ry - 84, 2, 37, f.bergD); R(tx1 - 8, ry - 96, 2, 12, f.bergD); R(tx1 - 30, ry - 106, 2, 10, f.bergD);
      R(tx0 - 8, ry - 47, bw + 16, 1, f.bergD);
      R(tx0, ry - 46, 3, 2, f.berg); R(tx1 - 3, ry - 46, 3, 2, f.berg); P(tx0, ry - 44, f.berg); P(tx1 - 1, ry - 44, f.berg);
      for (let k = 0; k < 3; k++) {
        const bx = tx0 + 34 + k * 44, by = ry - 106 + (k === 1 ? -6 : 8);
        R(bx + 3, by + 6, 2, 5, MAST); R(bx, by, 8, 7, f.laub);
      }
      for (let k = 0; k < 5; k++) R(tx0 + 4 + k * 32, ry - 70 + (k % 2) * 10, 5, 2, f.bergL);
      R(tx0 - 8, ry - 50, 8, 47, f.fels);
      R(tx0 - 8, ry - 50, 8, 1, f.felsD);
      R(tx1, ry - 50, 8, 47, f.fels);
      R(tx1 + 7, ry - 50, 1, 47, f.felsD);
      R(tx0 - 10, ry - 54, 12, 4, f.felsD);
      R(tx1 - 2, ry - 54, 12, 4, f.felsD);
    }
    // Ziel-Bahnsteig vorne und Ortsschild
    if (sx0 < W) {
      R(sx0, ry - 4, W - sx0 + 2, 5, f.steig);
      R(sx0, ry - 4, W - sx0 + 2, 1, f.steigL);
      R(sx0, ry - 2, W - sx0 + 2, 1, C.white);
      R(sx0, ry + 1, W - sx0 + 2, 8, f.mauer);
      for (let x = sx0 + 6; x < W; x += 12) R(x, ry + 2, 1, 6, f.felsD);
      const px = Math.round(mitte + SCHILD_R - d);
      if (px < W + 10 && bild(SCHILD_B) && K.zielBild) {
        A.spr(SCHILD_B, px, ry - 4);                // Pivot = Pfostenfuß (px, ry − 4), Ziel-Symbol im Feld
        K.zielBild(A, px + 4, ry - 46, z.ziel);
      } else if (px < W + 10) {
        R(px + 6, ry - 34, 2, 30, MAST);
        A.box(px, ry - 50, 15, 15, C.white);
        const ic = API.ortsBild ? API.ortsBild(z.ziel) : null;
        if (ic) A.map(px + 4, ry - 46, ic.rows, ic.pal);
      }
    }
  }

  // Zwei Abteile mit je vier Plätzen. Die Ansicht trägt nur Kopien der Figuren.
  // Beim Platzwechsel läuft der Gast vor den Sitzreihen durch den Gang.
  const sitzX = (w, i) => Math.round(8 + (w - 16) * (i + 0.5) / 8);
  const sitzY = (h) => Math.round(h * 0.74);
  function abteilTippen(z, p) {
    if (!p || !z.w || !z.gaeste.length) return false;
    if (Math.abs(p.sx - z.w + 23) < 17 && Math.abs(p.sy - 45) < 16) {
      z.innen = !z.innen;
      sfx(SND.tuer, { volume: 0.45 });
      return true;
    }
    if (!z.innen) return false;
    const y = sitzY(z.h);
    if (p.sy < y - 51) { z.innen = false; sfx('tap'); return true; }
    const platz = U.clamp(Math.floor((p.sx - 8) * 8 / (z.w - 16)), 0, 7);
    const gast = z.gaeste.findIndex((a) => a.platz === platz);
    if (gast >= 0) {
      z.auswahl = gast; z.gruss = z.t;
      sfx('happy', { volume: 0.5 });
    } else {
      const a = z.gaeste[z.auswahl];
      if (z.t - a.los < a.dauer) return true;
      a.von = a.platz; a.platz = platz; a.los = z.t;
      a.dauer = 0.42 + Math.abs(a.platz - a.von) * 0.16;
      sfx(SND.knips, { volume: 0.45 });
    }
    return true;
  }
  function abteilZeigen(A, S, z) {
    const w = z.w, h = z.h, y = sitzY(h), R = A.R, B = A.box, g = A.g();
    const ink = '#4c3241', rot = '#b7424c', holz = '#d59a70', wand = '#ffe5ba', licht = '#fff8d5';
    const sitz = Math.min(42, Math.floor((w - 16) / 8) - 5);
    const holm = (i) => Math.round(8 + i * (w - 16) / 4);
    // Die vorbeiziehende Landschaft wird durch die vier Fenster sichtbar.
    R(0, 0, w, 52, wand); R(0, y - 26, w, h - y + 26, wand);
    R(0, 0, w, 29, rot); R(0, 28, w, 2, ink);
    R(0, y, w, h - y, '#ac6859'); R(0, y + 2, w, h - y - 2, holz);
    for (let k = y + 8; k < h; k += 9) R(0, k, w, 1, '#b6745e');
    R(0, y + 18, w, 16, '#964352'); R(0, y + 20, w, 1, '#fab471'); R(0, y + 31, w, 1, '#fab471');
    R(0, 51, w, 3, ink); R(0, y - 27, w, 3, ink);
    for (let j = 0; j < 5; j++) {
      const x = holm(j);
      B(x - 7, 51, 14, y - 75, wand, ink);
      R(x - 5, 52, 4, y - 77, licht); R(x + 4, 52, 2, y - 77, holz);
      if (j === 4) continue;
      const mitte = Math.round((x + holm(j + 1)) / 2);
      B(mitte - 18, 30, 36, 6, licht, holz); R(mitte - 14, 31, 26, 2, C.white);
      const kx = x + 11, farbe = [C.teal, C.pink, C.orange, C.blue][j];
      B(kx + 7, 35, 7, 5, wand, ink); B(kx, 38, 21, 12, farbe, ink);
      R(kx + 2, 39, 17, 1, licht); R(kx + 4, 39, 2, 10, ink); R(kx + 15, 39, 2, 10, ink);
      B(kx + 24, 42, 13, 8, j % 2 ? C.yellow : C.red, ink);
    }
    B(0, 48, w, 5, holz, ink); B(0, y - 26, w, 5, holz, ink);
    R(w / 2 - 7, 53, 14, y - 53, rot); R(w / 2 - 4, 54, 2, y - 54, '#ee806f');
    for (let i = 0; i < 8; i++) {
      const x = sitzX(w, i), l = x - Math.floor(sitz / 2);
      const aktiv = z.gaeste[z.auswahl].platz === i;
      const polster = i < 4 ? '#438087' : '#635985', rand = aktiv ? C.yellow : ink;
      B(l + 1, y - 40, sitz - 2, 35, polster, rand);
      R(l + 3, y - 38, sitz - 6, 2, i < 4 ? '#83c3be' : '#938ac4');
      B(l + 5, y - 39, sitz - 10, 9, licht, holz);
      R(l + 4, y - 8, 3, 10, ink); R(l + sitz - 7, y - 8, 3, 10, ink);
      B(l, y - 14, sitz, 8, polster, rand);
      R(l + 2, y - 13, sitz - 4, 2, i < 4 ? '#83c3be' : '#938ac4');
      if (aktiv) A.uiIcon('heart', x - 3, y - 65);
    }
    // Erst Sitzende zeichnen, dann Laufende. Keine Position in der Spielwelt ändert sich.
    for (const gang of [false, true]) for (const a of z.gaeste) {
      const u = U.clamp((z.t - a.los) / a.dauer, 0, 1);
      if ((u < 1) !== gang) continue;
      const c = a.figur, v = U.clamp((u - 0.15) / 0.7, 0, 1);
      const x = Math.round(sitzX(w, a.von) * (1 - v) + sitzX(w, a.platz) * v);
      const fuss = y - (a.tier ? 13 : 4) + Math.round(Math.min(1, u * 6, (1 - u) * 6) * (a.tier ? 35 : 26));
      c.mode = gang ? 'walk' : a.tier ? 'sit' : 'busy';
      c.dir = gang ? Math.sign(a.platz - a.von) : a.platz % 2 ? -1 : 1;
      c.anim = z.t * (gang ? 1.6 : 1);
      c.emote = !gang && z.t - z.gruss < 1.5 && Math.floor(z.t * 5) % 2 ? { kind: 'wave', t: z.t - z.gruss } : null;
      g.save();
      try {
        g.translate(x, fuss); g.scale(2, 2);
        if (a.tier) PS.Pets.draw(S, c);
        else A.drawChar(S, c);
      } finally { g.restore(); }
    }
  }
  function reiseBild(A, S, V, z) {
    zeichneSzene(A, S, V, z);
    if (!z.gaeste.length) return;
    if (z.innen) abteilZeigen(A, S, z);
    A.box(z.w - 35, 33, 24, 24, C.white);
    A.uiIcon(z.innen ? 'zoomOut' : 'zoomIn', z.w - 26, 42);
  }

  PS.Packs.addTo(ID, {
    // Zeit des Zwischenspiels in echter Zeit (läuft auch in der Pause weiter)
    tick(S, dt, realDt) { if (szene) szeneTick(realDt > 0 ? realDt : dt); },
    on: { locationEnter: angekommen },
    ui: {
      modes: {
        [MODUS]: {
          blocksWorld: true,
          enter() { sfx(SND.horn, { volume: 0.7 }); },
          exit(S) {
            const z = szene;
            szene = null;
            if (z && z.ziel) ankunftZeigen(S || PS.state, z);
          },
          down(p) {
            if (szene && abteilTippen(szene, p)) return true;
            if (szene && szene.t - szene.tipp >= 0.6) {
              szene.tipp = szene.t;
              if (!p || !Number.isFinite(p.sx) || !Number.isFinite(p.sy)) return true;
              const e = reiseTreffer(szene, p);
              e.t = szene.t; szene.reaktion = e;
              if (e.art === 'zug') {
                szene.gruss = szene.t;
                sfx(SND.horn, { volume: 0.7, pitch: U.rand(0.97, 1.03) });
                if (szene.gaeste.length && p.sx >= szene.w / 2 - 29) szene.innen = true;
              }
              else if (e.art === 'kuh') sfx(SND.muh, { volume: 0.6 });
              else if (e.art === 'fluss') sfx('splash', { volume: 0.35 });
              else if (e.art === 'tunnel') sfx(SND.gong, { volume: 0.35 });
              else sfx('sparkle', { volume: 0.3 });
            }
            return true;
          },
          move() {},
          up() {},
          draw(g, S, V) { if (szene) reiseBild(PS.Art, S, V, szene); },
        },
      },
    },
  });

  Object.assign(API, { reiseZeigen });
  // Für Tests und Prüfungen: Szene ohne Modus-Stapel zeichnen, Wegfunktion
  Object.assign(K, { zeichneSzene, reiseTreffer, weg, dauer, reiseAktiv: () => !!szene, reiseEnde: ende, kameraAuf });
})(globalThis.PS = globalThis.PS || {});
