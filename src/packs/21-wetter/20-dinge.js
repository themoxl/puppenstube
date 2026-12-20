// Pack „wetter“ – Dinge (Wetterhäuschen, Wandkalender, Wolke, Pfütze, Schneemann, Laubhaufen, Schlitten, Vogelhaus,
// Drachen, Kakao, Schirm), Hand-Dinge, Posen, Partikel, Symbole, Kleidung (charLayers) und eigene Aktionen.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C, A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'wetter';
  const namen = (o) => { for (const k of Object.keys(o)) o[k] = ID + ':' + (o[k] || k); return o; };
  const T = namen({ haeuschen: 'wetterhaeuschen', kalender: 'wandkalender', wolke: 0, pfuetze: 0, schneemann: 0, laub: 'laubhaufen',
    schlitten: 0, vogelhaus: 0, drachen: 0, kakao: 0, schirm: 0 });
  const POSE = namen({ huepfen: 0, bauen: 0, rodeln: 0, drachen: 0, schirm: 0, engel: 'schneeengel', staunen: 0 });
  const SFX = (n) => ID + ':' + n;
  const TROPFEN = ID + ':tropfen', FLOCKE = ID + ':flocke', BLATT = ID + ':blatt';
  const KIDS = ['kleinkind', 'kind', 'teen'];
  const ALL = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const BIG = ['kind', 'teen', 'erwachsen', 'senior'];

  // Farben (einmal berechnet)
  const SNOW = C.white, SNOW_SH = U.mix(C.white, C.blue, 0.2), SNOW_INK = U.mix(C.ink, C.blue, 0.25);
  const WATER = U.mix(C.glass, C.blue, 0.4), WATER_D = U.mix(C.blue, C.ink, 0.15), WATER_L = U.mix(C.glass, C.white, 0.5);
  const RAIN = '#7fb2e0';
  const LEAF = [C.orange, C.red, C.yellow, U.mix(C.orange, C.brown, 0.4)];
  const RED_L = U.mix(C.red, C.white, 0.35);
  const BLUE_L = U.mix(C.blue, C.white, 0.35), BLUE_D = U.mix(C.blue, C.ink, 0.3);
  const SKIN = '#f6d0b1', HAT = '#4a3d3d', STRAW = '#f2d98a', STRAW_D = U.mix(STRAW, C.ink, 0.25);
  const CLOUD = C.white, CLOUD_SH = U.mix(C.white, C.skyDayTop, 0.45), CLOUD_RAIN = U.mix(C.grey, C.white, 0.5), CLOUD_RAIN_SH = U.mix(C.grey, C.white, 0.2);
  const STEAM = U.mix(C.white, C.greyLight, 0.4), COCOA = U.mix(C.brown, C.ink, 0.15);
  const JACKE = [C.red, C.blue, C.teal, C.purple], SCHAL = [C.yellow, C.red, C.pink, C.yellow];
  const JACKE_L = JACKE.map((c) => U.mix(c, C.white, 0.3)), JACKE_D = JACKE.map((c) => U.mix(c, C.ink, 0.3));
  const REGEN = C.yellow, REGEN_L = U.mix(C.yellow, C.white, 0.4), REGEN_D = U.mix(C.yellow, C.ink, 0.25);
  const STIEFEL_R = U.mix(C.green, C.ink, 0.2), STIEFEL_W = C.brown;

  const api = () => PS.Packs.def(ID).api;
  const own = (S) => (S.ext && S.ext[ID]) || null;
  const wetter = (S) => PS.Env.weather(S);
  const schneeDa = (S) => (own(S) ? own(S).schnee : 0);
  const nass = (S) => (own(S) ? own(S).pfuetze : 0);
  const rect = (o) => PS.Loc.of(o).objRect(o);
  const locOf = (e) => PS.Sim.locOf(e);
  const fuehlen = (S, c, art, st) => PS.Feelings.cause(S, c, art, { staerke: st, quelle: ID });
  // HD-Bilder (plan/04 §5): Frame zeichnen, falls er da und geladen ist (sonst false: alte Zeichnung als Rückfall);
  // anim: Frame eines frameTags zur Zeit t (Dauern aus art/wetter.json)
  const bild = (name, x, y, flip, anchor) => !!PS.Sprites && PS.Sprites.drawable(name) && A.spr(name, x, y, flip, anchor);
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag);

  // Zeichnen
  function drawHaeuschen(x, y, w, h, s, S) {
    R(x + 6, y, 2, 1, C.ink);
    R(x + 4, y + 1, 6, 1, C.roof); R(x + 2, y + 2, 10, 1, C.roof); R(x, y + 3, 14, 2, C.roofDark);
    box(x + 1, y + 5, 12, 11, C.wood);
    R(x + 2, y + 6, 10, 1, C.woodLight);
    R(x + 2, y + 8, 4, 6, C.woodDark); R(x + 8, y + 8, 4, 6, C.woodDark);
    P(x + 6, y + 7, C.red); P(x + 7, y + 7, C.red);
    const art = wetter(S), bad = art === 'regen' || art === 'schnee';
    const hop = s.open > 0 ? -(Math.floor(S.time * 8) % 2) : 0;
    if (bad) {   // Figürchen mit Schirm kommt heraus
      const fx = x + 9, fy = y + 8 + hop;
      R(fx - 1, fy - 1, 4, 1, C.blue); P(fx + 1, fy, C.inkSoft);
      R(fx, fy + 1, 2, 2, SKIN); R(fx, fy + 3, 2, 3, C.yellow);
    } else {     // Figürchen mit Sonnenhut kommt heraus
      const fx = x + 3, fy = y + 8 + hop;
      R(fx - 1, fy, 4, 1, C.yellow);
      R(fx, fy + 1, 2, 2, SKIN); R(fx, fy + 3, 2, 3, C.red);
    }
    R(x + 1, y + 14, 12, 1, C.woodDark);
  }

  // 3×3-Bildchen für den Kalender
  function bildchen(kind, fx, fy) {
    switch (kind) {
      case 'klar': R(fx, fy, 3, 3, C.yellow); P(fx + 1, fy + 1, '#fff3b0'); break;
      case 'wolkig': R(fx, fy + 1, 3, 2, C.greyLight); P(fx + 1, fy, C.grey); break;
      case 'regen': R(fx, fy, 3, 1, C.grey); P(fx, fy + 2, C.blue); P(fx + 2, fy + 2, C.blue); break;
      case 'schnee': P(fx + 1, fy, BLUE_L); P(fx, fy + 2, BLUE_L); P(fx + 2, fy + 2, BLUE_L); break;
      case 'wind': R(fx, fy, 3, 1, C.teal); R(fx + 1, fy + 2, 2, 1, C.teal); break;
      case 'fest': P(fx + 1, fy, C.yellow); R(fx, fy + 1, 3, 1, C.yellow); P(fx + 1, fy + 2, C.orange); break;
      default: R(fx, fy + 1, 3, 2, C.pink); P(fx + 1, fy, C.red);   // Torte
    }
  }
  // Aufgeschlagenes Blatt 0–6 (eigenes Feld state.blatt, state.v bleibt nach 02 §4.2 in 0–1); Unsinn landet wieder in 0–6
  const blatt = (b) => { const n = Math.floor(Number(b)); return Number.isFinite(n) ? ((n % 7) + 7) % 7 : 0; };
  function drawKalender(x, y, w, h, s, S) {
    box(x, y + 1, 18, 13, C.white);
    R(x + 1, y + 2, 16, 2, C.red);
    P(x + 5, y, C.ink); P(x + 12, y, C.ink);
    const d = own(S), heute = S.day || 0;
    const start = d && d.woche ? d.woche.start : heute;
    const mark = s.open > 0 ? blatt(s.blatt) : heute - start;
    for (let i = 0; i < 7; i++) {
      const fx = i < 4 ? x + 2 + i * 4 : x + 4 + (i - 4) * 4, fy = i < 4 ? y + 5 : y + 10;
      const bild = d && d.marken ? d.marken[start + i] : null;
      const kind = bild ? (bild.indexOf('fest') >= 0 || bild.indexOf('stern') >= 0 ? 'fest' : 'torte') : d && d.woche ? d.woche.plan[i] : 'klar';
      bildchen(kind, fx, fy);
      if (i === mark) { R(fx - 1, fy + 3, 5, 1, C.red); if (i >= 5) P(fx + 1, fy - 1, C.pink); }
    }
    if (s.open > 0) R(x + 13, y + 11, 4, 2, C.greyLight);
  }

  // Wolke schwebt als Ganzes (Halbpixel-Versatz über spriteOpts.dy, s. HD unten); draw ist der Rückfall ohne Bild
  function wolkeBild(S) {
    const art = wetter(S);
    return art === 'regen' || art === 'schnee' ? anim(T.wolke + '.' + art, S.time) : T.wolke;
  }
  const wolkeDy = (s, S) => Math.round(Math.sin(S.time * (s.open > 0 ? 14 : 0.8)) * 2) / 2;
  function drawWolke(x, y, w, h, s, S) {
    const art = wetter(S), bad = art === 'regen' || art === 'schnee';
    const col = bad ? CLOUD_RAIN : CLOUD, sh = bad ? CLOUD_RAIN_SH : CLOUD_SH;
    const b = s.open > 0 ? Math.round(Math.sin(S.time * 14) * 1) : Math.round(Math.sin(S.time * 0.8));
    const yy = y + b;
    R(x + 1, yy + 6, 24, 4, sh);
    R(x, yy + 5, 26, 4, col);
    R(x + 2, yy + 3, 22, 3, col);
    R(x + 5, yy + 1, 8, 3, col); R(x + 12, yy, 8, 4, col);
    R(x + 6, yy + 1, 4, 1, C.white);
    // freundliches Gesicht
    P(x + 9, yy + 5, C.inkSoft); P(x + 16, yy + 5, C.inkSoft);
    if (bad) R(x + 12, yy + 7, 2, 1, C.inkSoft);
    else { P(x + 11, yy + 7, C.inkSoft); R(x + 12, yy + 8, 2, 1, C.inkSoft); P(x + 14, yy + 7, C.inkSoft); }
    P(x + 8, yy + 6, C.cheek); P(x + 17, yy + 6, C.cheek);
    if (art === 'regen') for (let i = 0; i < 4; i++) R(x + 4 + i * 6, yy + 10 + ((Math.floor(S.time * 6) + i) % 3), 1, 2, RAIN);
    else if (art === 'schnee') for (let i = 0; i < 4; i++) P(x + 5 + i * 5, yy + 10 + ((Math.floor(S.time * 3) + i) % 3), SNOW_SH);
  }

  function drawPfuetze(x, y, w, h, s, S) {
    const k = U.clamp(nass(S), 0, 1);
    const ww = Math.max(8, Math.round(w * (0.55 + 0.45 * k))), cx = x + ((w - ww) >> 1);
    R(cx + 2, y, ww - 4, 1, WATER_D);
    R(cx, y + 1, ww, 2, WATER);
    R(cx + 2, y + 1, 3, 1, WATER_L);
    if (wetter(S) === 'regen') P(cx + 3 + (Math.floor(S.time * 5) % (ww - 6)), y + 2, WATER_L);
    if (s.wiggle > 0) { P(cx + 3, y - 2, RAIN); P(cx + ww - 4, y - 3, RAIN); P(cx + (ww >> 1), y - 4, RAIN); }
  }

  function ball(cx, top, w, h) {
    const l = cx - (w >> 1);
    R(l + 1, top, w - 2, h, C.ink);
    R(l, top + 1, w, h - 2, C.ink);
    R(l + 1, top + 1, w - 2, h - 2, SNOW);
    R(l + 2, top + h - 2, w - 3, 1, SNOW_SH);
    R(l + 2, top + 1, 2, 1, C.white);
  }
  function drawSchneemann(x, y, w, h, s, S) {
    const st = s.stufe | 0, cx = x + 7;
    if (st <= 0) {   // Schneehaufen mit Hut und Möhre: hier entsteht ein Schneemann
      const b = y + h;
      R(x + 1, b - 6, 12, 6, SNOW_INK); R(x + 4, b - 8, 6, 2, SNOW_INK);
      R(x + 2, b - 5, 10, 5, SNOW); R(x + 5, b - 7, 4, 3, SNOW); R(x + 3, b - 2, 8, 1, SNOW_SH); P(x + 5, b - 6, C.white);
      R(x + 4, b - 9, 7, 1, HAT); R(x + 5, b - 12, 5, 3, HAT); R(x + 5, b - 10, 5, 1, C.red);
      R(x, b - 4, 3, 1, C.orange);
      return;
    }
    ball(cx, y + 15, 14, 9);
    if (st >= 2) { ball(cx, y + 9, 10, 8); P(cx, y + 12, C.ink); P(cx, y + 14, C.ink); }
    if (st >= 3) {
      ball(cx, y + 3, 8, 7);
      P(cx - 2, y + 5, C.ink); P(cx + 1, y + 5, C.ink);
      R(cx, y + 6, 3, 1, C.orange);
      R(cx - 3, y + 9, 7, 1, C.red); P(cx + 2, y + 10, C.red);
      R(x - 1, y + 11, 3, 1, C.woodDark); R(x + 12, y + 10, 3, 1, C.woodDark); P(x - 1, y + 10, C.woodDark); P(x + 14, y + 9, C.woodDark);
      const hop = s.open > 0 ? -Math.round(Math.abs(Math.sin(S.time * 12)) * 3) : 0;
      R(cx - 4, y + 3 + hop, 8, 1, HAT);
      R(cx - 3, y - 1 + hop, 6, 4, HAT);
      R(cx - 3, y + 2 + hop, 6, 1, C.red);
    }
  }

  function drawLaub(x, y, w, h, s) {
    R(x, y + 7, w, 3, LEAF[3]);
    R(x + 2, y + 4, w - 4, 4, C.orange);
    R(x + 5, y + 2, w - 10, 3, C.red);
    R(x + 8, y + 1, 4, 1, LEAF[3]);
    P(x + 4, y + 5, C.yellow); P(x + 9, y + 3, C.yellow); P(x + 14, y + 6, C.yellow); P(x + 6, y + 8, C.red); P(x + 16, y + 8, C.yellow);
    if (s.wiggle > 0) { R(x + 3, y - 2, 2, 1, C.orange); R(x + 13, y - 3, 2, 1, C.yellow); R(x + 9, y - 5, 2, 1, C.red); }
  }

  // Schlitten schaukelt als Ganzes mit dem Kind (rodeln.anchor), im HD-Bild über spriteOpts.dx
  function schlittenDx(s, S, o) {
    const used = o && o.occ && o.occ.some(Boolean);
    return used ? Math.round(Math.sin(S.time * 2.2) * 3) : s.open > 0 ? Math.round(Math.sin(S.time * 10) * 2) : 0;
  }
  function drawSchlitten(x, y, w, h, s, S, o) {
    x += schlittenDx(s, S, o);
    box(x + 1, y + 3, 14, 4, C.red);
    R(x + 2, y + 4, 12, 1, RED_L);
    R(x + 3, y + 7, 1, 2, C.woodDark); R(x + 12, y + 7, 1, 2, C.woodDark);
    R(x, y + 9, 15, 1, C.woodDark); P(x + 15, y + 8, C.woodDark); P(x + 15, y + 7, C.woodDark);
    R(x + 15, y + 3, 1, 1, C.yellow); P(x + 16, y + 4, C.yellow);
  }

  function drawVogelhaus(x, y, w, h, s, S) {
    R(x + 4, y + 8, 2, 8, C.woodDark);
    R(x + 2, y + 15, 6, 1, C.woodDark);
    box(x + 1, y + 3, 8, 6, C.wood);
    R(x, y + 2, 10, 2, C.roof); R(x + 2, y + 1, 6, 1, C.roofDark);
    R(x + 4, y + 5, 2, 2, C.ink);
    R(x + 1, y + 9, 8, 1, C.woodDark);
    if (schneeDa(S) > 0.15) R(x, y + 1, 10, 1, SNOW);
    if (s.open > 0) {
      const hop = Math.floor(S.time * 6) % 2;
      R(x + 1, y - 1 - hop, 3, 2, C.blue); P(x, y - 1 - hop, C.orange);
      R(x + 6, y + 7 + hop - 1, 3, 2, C.red); P(x + 9, y + 7 + hop - 1, C.orange);
    }
  }

  function drawDrachen(x, y, w, h, s, S) {
    const up = s.open > 0 ? -2 - (Math.floor(S.time * 6) % 2) : 0;
    const yy = y + up;
    R(x + 5, yy, 2, 1, C.red); R(x + 3, yy + 1, 6, 2, C.red); R(x + 1, yy + 3, 10, 2, C.yellow);
    R(x + 3, yy + 5, 6, 2, C.blue); R(x + 5, yy + 7, 2, 1, C.blue);
    R(x + 6, yy + 1, 1, 6, U.mix(C.red, C.ink, 0.1));
    P(x + 6, yy + 9, C.inkSoft); P(x + 5, yy + 10, C.pink); P(x + 7, yy + 12, C.inkSoft); P(x + 8, yy + 13, C.yellow);
    R(x + 4, y + 15, 4, 1, C.woodDark);
  }

  function drawKakao(x, y, w, h, s, S) {
    R(x, y + 9, 10, 1, C.greyLight);
    box(x + 1, y + 3, 7, 7, C.white);
    R(x + 8, y + 4, 2, 1, C.ink); R(x + 9, y + 5, 1, 3, C.ink); R(x + 8, y + 7, 1, 1, C.ink);
    P(x + 4, y + 6, C.pink);
    if (s.leer) return;
    R(x + 2, y + 4, 5, 1, COCOA);
    const k = Math.floor(S.time * 2) % 2;
    P(x + 3 + k, y + 2, STEAM); P(x + 5 - k, y + 1, STEAM); P(x + 4, y - k, STEAM);
  }

  function drawSchirmZu(x, y, w, h, s, S) {
    if (s.open > 0) {
      R(x + 2, y + 1, 6, 1, C.blue); R(x, y + 2, 10, 3, C.blue);
      R(x + 4, y + 2, 2, 3, C.white); P(x, y + 5, BLUE_D); P(x + 9, y + 5, BLUE_D);
      R(x + 5, y + 5, 1, 9, C.inkSoft);
    } else {
      P(x + 5, y + 1, C.inkSoft);
      box(x + 3, y + 2, 4, 10, C.blue);
      R(x + 4, y + 3, 1, 8, BLUE_L);
      R(x + 5, y + 12, 1, 3, C.woodDark);
    }
    R(x + 3, y + 15, 3, 1, C.woodDark); P(x + 3, y + 14, C.woodDark);
  }

  // Antippen: Bild und Ton im selben Augenblick
  function reiz(S, o, r, ton, art, n, dy, opts, open) {
    if (open) o.state.open = open;
    if (ton) PS.Sim.sfx(ton, { at: o });
    PS.Sim.puff(S, locOf(o), art, r.cx, r.y + dy, n, opts);
  }
  const FUNK = (col) => ({ spread: 6, color: col });
  const F_GELB = FUNK(C.yellow), F_ROT = FUNK(C.red), F_BLAU = FUNK(C.blue), F_WEISS = FUNK(C.white);
  const SPRITZ = { spread: 7, vy: -50, g: 200, life: 0.8 }, WIRBEL = { spread: 9, vy: -45, g: 60, life: 1.8 };
  const STAUB = { spread: 8, vy: -20, g: 40, life: 0.8 }, DAMPF = { vy: -12, life: 1.2 };

  function tapHaeuschen(S, o, r) {
    const art = api().naechstes(S);
    o.state.wiggle = 0.6;
    if (art === 'schnee') PS.Sim.sfx(SFX('icicle_ting'), { volume: 0.7 });
    reiz(S, o, r, SFX('house_click'), 'sparkle', 5, 4, art === 'klar' ? F_GELB : art === 'regen' ? F_BLAU : art === 'schnee' ? F_WEISS : F_ROT, 1.5);
  }
  function tapKalender(S, o, r) {
    o.state.blatt = (blatt(o.state.blatt) + 1) % 7;
    reiz(S, o, r, SFX('page_flip'), 'sparkle', 3, 6, F_GELB, 1.6);
  }
  function tapWolke(S, o, r) {
    const w = api().wetter(S);
    if (w === 'regen' || w === 'schnee') {
      api().setzen(S, 'klar');
      return reiz(S, o, r, SFX('sun_shine'), 'sparkle', 8, 4, F_GELB, 1.2);
    }
    const kalt = PS.Cal.season(S) === 'winter' || PS.Env.temp(S) < 3;
    api().setzen(S, kalt ? 'schnee' : 'regen', { staerke: 0.85 });
    reiz(S, o, r, SFX('cloud_puff'), kalt ? FLOCKE : TROPFEN, 8, r.h, kalt ? STAUB : SPRITZ, 1.2);
  }
  function tapPfuetze(S, o, r) { o.state.wiggle = 1; reiz(S, o, r, SFX('puddle_splash'), TROPFEN, 8, 0, SPRITZ); }

  function schneemannStufe(S, o, c) {
    const s = o.state, r = rect(o);
    if ((s.stufe | 0) >= 3) return false;
    s.stufe = (s.stufe | 0) + 1;
    s.wiggle = 0.6;
    r.cx = r.x + 7;
    reiz(S, o, r, SFX('snow_step'), FLOCKE, 6, 14, STAUB);
    if (s.stufe === 3) {   // fertig: album macht ein Foto, charakter erfüllt den Wunsch
      reiz(S, o, r, SFX('rainbow_chime'), 'sparkle', 8, 2, FUNK(C.orange));
      if (c) fuehlen(S, c, 'stolz', 3);
      PS.emit(ID + ':schneemann', { S, o, c, loc: o.loc });
    }
    return true;
  }
  function tapSchneemann(S, o, r) {
    if (!schneemannStufe(S, o, null)) { PS.Sim.sfx('pop', { pitch: 1.3, volume: 0.6 }); reiz(S, o, r, null, FLOCKE, 3, 2, STAUB, 1); }
  }
  function tapLaub(S, o, r) { o.state.wiggle = 1.2; reiz(S, o, r, 'leaves', BLATT, 10, 2, WIRBEL); }
  function tapSchlitten(S, o, r) {
    if (schneeDa(S) > 0.1) reiz(S, o, r, SFX('sled_whoosh'), FLOCKE, 5, r.h - 1, STAUB, 1.2);
    else reiz(S, o, r, SFX('sled_whoosh'), 'sparkle', 3, 2, F_ROT, 1.2);
  }
  function tapVogelhaus(S, o, r) { PS.Sim.sfx('bird', { volume: 0.7 }); reiz(S, o, r, null, 'sparkle', 3, 0, F_BLAU, 3); }
  function tapDrachen(S, o, r) { reiz(S, o, r, SFX('kite_flutter'), 'sparkle', 3, 0, F_ROT, 1.5); }
  function tapKakao(S, o, r) {
    PS.Sim.sfx(o.state.leer ? 'pop' : 'tap', { pitch: 1.4, volume: 0.6 });
    o.state.leer = 0;
    reiz(S, o, r, null, 'steam', 2, 2, DAMPF);
  }
  function tapSchirm(S, o, r) { reiz(S, o, r, SFX('umbrella_pop'), 'sparkle', 3, 2, F_BLAU, 1.6); }

  // Typen (Hand-Dinge KW1: Tag 'ding' + item)
  const LY = PS.LAYER;
  const spass = (art, st) => function (S, c, o, i) { if (!i) fuehlen(S, c, art, st || 2); };
  const types = {
    [T.haeuschen]: { w: 14, h: 16, wall: 36, movable: false, layer: LY.WALL, place: 'innen', tags: ['wetter', 'wand', 'deko'],
      catalog: { group: 'deko', order: 40, price: 8 }, draw: drawHaeuschen, tap: tapHaeuschen },
    [T.kalender]: { w: 18, h: 14, wall: 30, movable: false, layer: LY.WALL, place: 'innen', tags: ['kalender', 'wand', 'deko'],
      state: { blatt: 0 }, persist: ['on', 'blatt'], catalog: { group: 'deko', order: 41, price: 4 }, draw: drawKalender, tap: tapKalender },
    [T.wolke]: { w: 26, h: 14, wall: 104, movable: true, layer: LY.WALL, place: 'aussen', tags: ['wetter', 'himmel'],
      catalog: { group: 'garten', order: 5 }, draw: drawWolke, tap: tapWolke },
    [T.pfuetze]: { w: 20, h: 3, movable: false, layer: LY.BACK, place: 'aussen', tags: ['wasser', 'pfuetze'], draw: drawPfuetze, tap: tapPfuetze,
      use: { ads: { fun: 14 }, dur: 4, pose: POSE.huepfen, slots: [10], stages: KIDS, sfx: SFX('puddle_splash'),
        appeal(S) { return nass(S) > 0.15 ? (PS.Cal.season(S) === 'sommer' ? 1.3 : 1.1) : 0.1; },
        end(S, c, o, i) { if (i) return; fuehlen(S, c, 'verspielt', 2); if (U.chance(0.5)) api().regenbogen(S, 25); } } },
    [T.schneemann]: { w: 14, h: 24, movable: true, layer: LY.FURN, place: 'aussen', tags: ['schneemann', 'schnee', 'spielzeug', 'garten'],
      state: { stufe: 0 }, persist: ['stufe'], catalog: { group: 'garten', order: 60, price: 4 }, draw: drawSchneemann, tap: tapSchneemann,
      use: { ads: { fun: 12 }, dur: 6, pose: POSE.bauen, slots: [-5, 19], stages: ALL, sfx: SFX('snow_step'),
        appeal(S) { return PS.Cal.season(S) === 'winter' || schneeDa(S) > 0.2 ? 1.5 : 0.6; },
        end(S, c, o, i) {   // bauen; ist er fertig: umarmen
          if (i || schneemannStufe(S, o, c)) return;
          const r = rect(o);
          PS.Sim.puff(S, locOf(o), 'heart', r.x + 7, r.y, 2, { vy: -14 });
          fuehlen(S, c, 'gluecklich', 2);
        } } },
    [T.laub]: { w: 20, h: 10, movable: true, layer: LY.SMALL, place: 'aussen', tags: ['laub', 'spielzeug', 'garten'],
      catalog: { group: 'garten', order: 61, price: 3 }, draw: drawLaub, tap: tapLaub,
      use: { ads: { fun: 13 }, dur: 4, pose: POSE.huepfen, slots: [10], stages: KIDS, sfx: 'leaves',
        appeal(S) { return PS.Cal.season(S) === 'herbst' ? 1.6 : 0.9; }, end: spass('verspielt') } },
    [T.schlitten]: { w: 17, h: 10, movable: true, layer: LY.SMALL, place: 'beides', tags: ['schnee', 'spielzeug', 'skill:sport'],
      catalog: { group: 'garten', order: 62, price: 6 }, draw: drawSchlitten, tap: tapSchlitten,
      use: { ads: { fun: 14 }, dur: 6, pose: POSE.rodeln, slots: [8], sitY: 4, stages: KIDS, sfx: SFX('sled_whoosh'),
        appeal(S) { return schneeDa(S) > 0.3 ? 1.8 : 0.5; }, end: spass('verspielt') } },
    [T.vogelhaus]: { w: 10, h: 16, movable: true, layer: LY.SMALL, place: 'aussen', tags: ['garten', 'tiere'],
      catalog: { group: 'garten', order: 63, price: 5 }, draw: drawVogelhaus, tap: tapVogelhaus },
    [T.drachen]: { w: 12, h: 16, movable: true, layer: LY.SMALL, place: 'aussen', tags: ['ding', 'spielzeug'], item: T.drachen,
      catalog: { group: 'garten', order: 64, price: 4 }, draw: drawDrachen, tap: tapDrachen,
      use: { ads: { fun: 13 }, dur: 7, pose: POSE.drachen, slots: [6], stages: BIG, sfx: SFX('kite_flutter'),
        appeal(S) { const w = wetter(S); return w === 'wind' ? 2 : w === 'regen' || w === 'schnee' ? 0.3 : PS.Cal.season(S) === 'herbst' ? 1.3 : 0.8; },
        end: spass('verspielt') } },
    [T.kakao]: { w: 10, h: 10, movable: true, layer: LY.SMALL, place: 'beides', tags: ['ding', 'essen', 'warm'], item: T.kakao,
      state: { leer: 0 }, persist: ['leer'], catalog: { group: 'kueche', order: 70 }, draw: drawKakao, tap: tapKakao,
      use: { ads: { hunger: 8, fun: 5 }, dur: 4, pose: 'eat', slots: [5], stages: ALL, sfx: 'eat',
        appeal(S, c, o) { return o && o.state.leer ? 0 : PS.Env.temp(S) < 8 ? 1.5 : 1; },
        end(S, c, o, i) { if (!i && o) { o.state.leer = 1; fuehlen(S, c, 'zufrieden', 2); } } } },
    [T.schirm]: { w: 10, h: 16, movable: true, layer: LY.SMALL, place: 'beides', tags: ['ding'], item: T.schirm,
      catalog: { group: 'garten', order: 65, price: 3 }, draw: drawSchirmZu, tap: tapSchirm,
      use: { ads: { fun: 7 }, dur: 5, pose: POSE.schirm, slots: [5], stages: ALL, sfx: SFX('umbrella_pop'),
        appeal(S) { return wetter(S) === 'regen' ? 1.6 : 0.5; } } },
  };

  // HD-Bilder je Typ (plan/04 §5.4): sprite wählt den Frame nach Zustand, Wetter und S.time (Animationen über
  // frameTags), overlay zeichnet, was Daten zeigt oder wandert (Kalenderbildchen, Regenkringel, Spritzer).
  // draw bleibt bis H3 als Rückfall. Wolke (schwebt) und Schlitten (schaukelt) versetzen ihr Bild über spriteOpts
  // (ein wiederverwendetes Objekt, keine Allokation im Bild).
  const schlecht = (S) => { const w = wetter(S); return w === 'regen' || w === 'schnee'; };
  const PF = ['klein', 'mittel', 'gross', 'voll'], PF_W = [12, 14, 17, 20];   // Pfützenbreite nach Nässe
  const pfStufe = (S) => Math.min(3, Math.floor(U.clamp(nass(S), 0, 1) * 4));
  // aufgeschlagenes Blatt 0–6: state.blatt (Hauptzweig), sonst state.v wie drawKalender auf diesem Stand
  const seite = (s) => { const n = Math.floor(Number(s.blatt != null ? s.blatt : s.v || 0)); return Number.isFinite(n) ? ((n % 7) + 7) % 7 : 0; };
  const KAL_BILD = {};
  for (const k of ['klar', 'wolkig', 'regen', 'schnee', 'wind', 'fest', 'torte']) KAL_BILD[k] = T.kalender + '.bild.' + k;
  function kalenderBilder(x, y, w, h, s, S) {
    const d = own(S), heute = S.day || 0;
    const start = d && d.woche ? d.woche.start : heute;
    const mark = s.open > 0 ? seite(s) : heute - start;
    for (let i = 0; i < 7; i++) {
      const fx = i < 4 ? x + 2 + i * 4 : x + 4 + (i - 4) * 4, fy = i < 4 ? y + 5 : y + 10;
      const b = d && d.marken ? d.marken[start + i] : null;
      const kind = b ? (b.indexOf('fest') >= 0 || b.indexOf('stern') >= 0 ? 'fest' : 'torte') : d && d.woche ? d.woche.plan[i] : 'klar';
      A.spr(KAL_BILD[kind] || KAL_BILD.klar, fx, fy);
      if (i === mark) { A.spr(T.kalender + '.heute', fx - 1, fy + 3); if (i >= 5) A.spr(T.kalender + '.punkt', fx + 1, fy - 1); }
    }
  }
  function pfuetzeWellen(x, y, w, h, s, S) {
    const ww = PF_W[pfStufe(S)], cx = x + ((w - ww) >> 1);
    if (wetter(S) === 'regen') A.spr(anim(T.pfuetze + '.welle', S.time), cx + 3.5 + (Math.floor(S.time * 5) % (ww - 6)), y + 2.5);
    if (s.wiggle > 0) { A.R2(cx + 3, y - 2, 1, 1, RAIN); A.R2(cx + ww - 4, y - 3, 1, 1, RAIN); A.R2(cx + (ww >> 1), y - 4, 1, 1, RAIN); }
  }
  const VERSATZ = { dx: 0, dy: 0 };
  const HD = {
    [T.haeuschen]: { sprite(o, S) { const b = T.haeuschen + (schlecht(S) ? '.regen' : '.sonne'); return o.state.open > 0 ? anim(b + '.huepf', S.time) : b; } },
    [T.kalender]: { sprite(o) { return o.state.open > 0 ? T.kalender + '.offen' : T.kalender; }, overlay: kalenderBilder },
    [T.pfuetze]: { sprite(o, S) { return T.pfuetze + '.' + PF[pfStufe(S)]; }, overlay: pfuetzeWellen },
    [T.schneemann]: { sprite(o, S) {
      const st = U.clamp(o.state.stufe | 0, 0, 3);
      return st === 3 && o.state.open > 0 ? anim(T.schneemann + '.stufe3.huepf', S.time) : T.schneemann + '.stufe' + st;
    } },
    [T.laub]: { sprite(o, S) { return o.state.wiggle > 0 ? anim(T.laub + '.wackeln', S.time) : T.laub; } },
    [T.vogelhaus]: { sprite(o, S) { const b = T.vogelhaus + (schneeDa(S) > 0.15 ? '.schnee' : ''); return o.state.open > 0 ? anim(b + '.voegel', S.time) : b; } },
    [T.drachen]: { sprite(o, S) { return o.state.open > 0 ? anim(T.drachen + '.flattern', S.time) : T.drachen; } },
    [T.kakao]: { sprite(o, S) { return o.state.leer ? T.kakao + '.leer' : anim(T.kakao + '.voll', S.time); } },
    [T.schirm]: { sprite(o) { return o.state.open > 0 ? T.schirm + '.offen' : T.schirm + '.zu'; } },
    [T.wolke]: { sprite(o, S) { return wolkeBild(S); }, spriteOpts(o, S) { VERSATZ.dx = 0; VERSATZ.dy = wolkeDy(o.state, S); return VERSATZ; } },
    [T.schlitten]: { sprite: T.schlitten, spriteOpts(o, S) { VERSATZ.dx = schlittenDx(o.state, S, o); VERSATZ.dy = 0; return VERSATZ; } },
  };
  for (const k of Object.keys(HD)) Object.assign(types[k], HD[k]);

  function schirm(x, y, tw) {
    R(x, y - 16, 1, 16, C.inkSoft);
    R(x - 4, y - 20, 9, 1, C.blue); R(x - 6, y - 19, 13, 3, C.blue); R(x - 1 + tw * 2, y - 19, 3, 3, C.white);
  }
  const items = {
    [T.drachen]: { draw(x, y) { R(x, y - 5, 1, 5, C.inkSoft); R(x - 1, y - 9, 3, 1, C.red); R(x - 2, y - 8, 5, 2, C.yellow); R(x - 1, y - 6, 3, 1, C.blue); },
      use: { ads: { fun: 12 }, dur: 6, pose: POSE.drachen }, objType: T.drachen, stages: BIG, wert: 3 },
    [T.kakao]: { draw(x, y) { R(x - 1, y - 3, 3, 3, C.white); R(x - 1, y - 3, 3, 1, COCOA); P(x + 2, y - 2, C.ink); },
      use: { ads: { hunger: 10, fun: 5 }, dur: 4, pose: 'eat', consume: true }, objType: T.kakao, stages: ALL, tags: ['warm', 'getraenk'], wert: 1 },
    [T.schirm]: { draw(x, y) { schirm(x, y, 0); }, use: { ads: { fun: 6 }, dur: 3, pose: POSE.schirm }, objType: T.schirm, stages: ALL, wert: 2 },
  };
  // HD: item.<name> (Pivot = Handpunkt); hd/figuren zeichnet sprite selbst, bis dahin das draw hier (sonst alt)
  for (const k of Object.keys(items)) {
    const it = items[k], name = 'item.' + k, alt = it.draw;
    it.sprite = name;
    it.draw = function (x, y, dir) { if (!bild(name, x, y, dir < 0)) alt.call(this, x, y, dir); };
  }

  // Posen (02 §4.5)
  const HUEPF = { spread: 7, vy: -45, g: 200, life: 0.7 }, SCHNEE_FX = { spread: 4, vy: -18, g: 40, life: 0.8 };
  const leise = (n) => PS.Sim.sfx(SFX(n), { volume: 0.5, pitch: U.rand(0.9, 1.1) });
  const DRACHEN_OVER = 'pose.' + POSE.drachen + '.over', SCHIRM_OVER = 'pose.' + POSE.schirm + '.over';
  const ENGEL_K8 = 'pose.' + POSE.engel + '.k8', ENGEL_K9 = 'pose.' + POSE.engel + '.k9';
  const poses = {
    [POSE.huepfen]: { face: 'happy', arms() { return [1, 1]; }, bob(t) { return -Math.round(Math.abs(Math.sin(t * 5)) * 3); },
      fx: { every: 0.8, run(S, c, o) {
        if (!o) return;
        const r = rect(o), laub = o.type === T.laub;
        PS.Sim.puff(S, locOf(o), laub ? BLATT : TROPFEN, c.x, r.y + (laub ? 2 : 0), 5, laub ? WIRBEL : HUEPF);
        if (!laub && U.chance(0.5)) leise('puddle_splash');
      } } },
    [POSE.bauen]: { face: 'happy', arms(t) { const a = Math.floor(t * 3) % 2; return [a, 1 - a]; },
      fx: { every: 1.4, run(S, c) {
        PS.Sim.puff(S, locOf(c), FLOCKE, c.x + 5, c.y - 6, 3, SCHNEE_FX);
        if (U.chance(0.5)) leise('snow_step');
      } } },
    [POSE.rodeln]: { sitting: true, face: 'happy', arms() { return [1, 1]; },
      anchor(S, c, o) { if (!o) return null; const r = rect(o); return { x: r.x + 8 + Math.round(Math.sin(S.time * 2.2) * 3), y: r.y + r.h - 3 }; },
      fx: { every: 1.6, run() { leise('sled_whoosh'); } } },
    [POSE.drachen]: { face: 'happy', arms() { return [0, 1]; },
      overlay(S, c, F) {   // Schnur in 5 Punkten, Drachen schaukelt im Wind (HD: pose.wetter:drachen.over, 6 Bilder)
        if (bild(anim(DRACHEN_OVER, S.time), F.handR.x, F.handR.y)) return;
        const hx = Math.round(F.handR.x), hy = Math.round(F.handR.y), sway = Math.round(Math.sin(S.time * 1.6) * 3);
        const kx = hx + 12 + sway, ky = hy - 30 + Math.round(Math.sin(S.time * 2.3) * 2);
        for (let i = 0; i < 5; i++) P(hx + Math.round(((kx - hx) * i) / 5), hy - Math.round(((hy - ky - 4) * i) / 5), C.inkSoft);
        R(kx, ky, 2, 1, C.red); R(kx - 1, ky + 1, 4, 2, C.red); R(kx - 2, ky + 3, 6, 1, C.yellow); R(kx - 1, ky + 4, 4, 1, C.blue);
        R(kx, ky + 5, 2, 1, C.blue); P(kx + 1 - sway % 2, ky + 7, C.pink);
      },
      fx: { every: 2.2, run() { leise('kite_flutter'); } } },
    [POSE.schirm]: { face: 'happy', arms() { return [0, 1]; },
      overlay(S, c, F) {   // offener Schirm über der Hand, dreht sich (HD: pose.wetter:schirm.over); mit Hand-Ding zeichnet das
        if (c.item === T.schirm || bild(anim(SCHIRM_OVER, S.time), F.handR.x, F.handR.y)) return;
        schirm(Math.round(F.handR.x), Math.round(F.handR.y), Math.floor(S.time * 3) % 2);
      } },
    [POSE.staunen]: { face: 'wow', arms(t) { return [1, Math.floor(t * 2) % 2]; }, bob() { return 0; } },
    [POSE.engel]: { sitting: true, face: 'happy',
      // HD für hd/figuren (plan/04 §6.2): Ganzkörper-Frame (Pivot = Fußpunkt, umgefärbt mit KEY.cloth1/cloth2/skin),
      // Kopf und Gesicht aus den Kern-Ebenen an head(); bis dahin zeichnet draw wie bisher
      sprite(c, S, F) { return anim(F.hw > 8 ? ENGEL_K9 : ENGEL_K8, S.time); },
      head(c, F) { const k9 = F.hw > 8; return { x: Math.round(F.x) - (k9 ? 12 : 11), y: Math.round(F.y) - (k9 ? 10 : 9) }; },
      draw(S, c, F) {   // liegt rücklings im Schnee und wedelt mit Armen und Beinen
        const x = Math.round(F.x), y = Math.round(F.y), a = Math.floor(S.time * 2) % 2, lk = F.look || {}, out = F.out || {};
        const shirt = out.shirt || C.blue, pants = out.pants || BLUE_D;
        R(x - 9, y - 7 - a, 18, 6 + a * 2, SNOW_SH);
        R(x - 12, y - 7 - a * 2, 4, 2, shirt); R(x + 8, y - 7 - a * 2, 4, 2, shirt); R(x - 2, y - 5, 9, 4, shirt);
        R(x + 7, y - 5 + a, 4, 1, pants); R(x + 7, y - 3 - a, 4, 1, pants);
        R(x - 11, y - 9, 9, 8, C.ink); R(x - 10, y - 8, 7, 6, lk.skin || SKIN); R(x - 10, y - 8, 2, 6, lk.hair || C.brown);
        P(x - 6, y - 6, C.ink); P(x - 6, y - 4, C.ink); P(x - 4, y - 5, C.cheek);
      } },
  };

  // Partikel (≤ 3 Rechtecke) und Symbole 7×7. HD: p.wetter:tropfen, p.wetter:flocke.<0|1> (nach p.seed),
  // p.wetter:blatt.<0-3> (Farbe nach p.seed) auf Halbpixel; ohne Bild die alten Rechtecke
  const P_TROPFEN = 'p.' + TROPFEN, P_FLOCKE = ['p.' + FLOCKE + '.0', 'p.' + FLOCKE + '.1'];
  const P_BLATT = [0, 1, 2, 3].map((i) => 'p.' + BLATT + '.' + i);
  const particles = {
    [TROPFEN](A2, p, x, y) { if (!bild(P_TROPFEN, p.x, p.y)) A2.R(x, y, 1, 2, RAIN); },
    [FLOCKE](A2, p, x, y) {
      if (bild(P_FLOCKE[p.seed > 0.5 ? 1 : 0], p.x, p.y)) return;
      A2.P(x, y, C.white); if (p.seed > 0.5) A2.P(x + 1, y + 1, SNOW_SH);
    },
    [BLATT](A2, p, x, y) { const i = Math.floor(p.seed * 4) % 4; if (!bild(P_BLATT[i], p.x, p.y)) A2.R(x, y, 2, 1, LEAF[i]); },
  };
  const ic = (rows, pal) => ({ rows, pal });
  const icons = {
    [ID + ':sonne']: ic(['...y...', '.y.y.y.', '..yyy..', 'yyyhyyy', '..yyy..', '.y.y.y.', '...y...'], { y: C.yellow, h: '#fff3b0' }),
    [ID + ':wolke']: ic(['.......', '..ww...', '.wwwww.', 'wwwwwww', 'ggggggg', '.......', '.......'], { w: C.white, g: C.greyLight }),
    [ID + ':regen']: ic(['..ggg..', '.ggggg.', 'ggggggg', '.......', '.b.b.b.', 'b.b.b..', '.......'], { g: C.grey, b: C.blue }),
    [ID + ':schnee']: ic(['...b...', '.b.b.b.', '..bbb..', 'bbbwbbb', '..bbb..', '.b.b.b.', '...b...'], { b: BLUE_L, w: C.white }),
    [ID + ':wind']: ic(['.......', 'tttttt.', '.....t.', '.tttt..', '.......', 'ttttt..', '....t..'], { t: C.teal }),
  };

  // Kleidung (charLayers, 03 §2.5, Rahmen F nach 02 §4.5); c.ext.wetter = { k, f } setzt 00-pack.js
  const tracht = (c) => (c.ext && c.ext[ID] && typeof c.ext[ID].k === 'string' ? c.ext[ID] : null);
  const liegt = (F) => F.pose === 'lie' || F.pose === 'bath' || F.pose === 'hidden';
  const jacke = (c) => { const k = tracht(c); return !!k && k.k !== 'sonne'; };
  // HD-Frames der Kleidung (art/figur.json): Rumpf- und Kopfklasse aus F (hd/figuren: F.b, F.k), sonst aus den Maßen
  const rumpfKl = (F) => (typeof F.b === 'string' ? F.b : 'b' + F.bw + 'x' + F.bh);
  const kopfKl = (F) => (typeof F.k === 'string' ? F.k : 'k' + F.hw);
  const jackeBild = (c, F) => { const k = tracht(c); return 'fig.rumpf.' + rumpfKl(F) + '.' + ID + (k.k === 'regen' ? ':regenjacke' : ':winterjacke.v' + ((k.f | 0) % 4)); };
  function muetzeBild(c, F) {
    const k = tracht(c), pre = 'fig.kopf.' + kopfKl(F) + '.' + ID;
    return k.k === 'regen' ? pre + ':kapuze' : k.k === 'winter' ? pre + ':bommelmuetze.v' + ((k.f | 0) % 4) : pre + ':sonnenhut';
  }
  const HANDSCHUH = [0, 1, 2, 3].map((f) => 'fig.hand.' + ID + ':handschuh.v' + f);
  const charLayers = [
    { id: ID + ':stiefel', z: 'beine', when: jacke,
      // Stiefel sitzen am Fuß (Pivot = F.bx, Fußsohle), nicht am Beinanfang wie fig.bein.* des Kerns: darum draw mit A.spr
      draw(S, c, F) {
        if (liegt(F) || F.sitting) return;
        const regen = tracht(c).k === 'regen', bot = F.legTop + F.lh;
        if (bild('fig.bein.' + rumpfKl(F) + '.' + ID + (regen ? ':gummistiefel' : ':winterstiefel'), F.bx, bot)) return;
        const col = regen ? STIEFEL_R : STIEFEL_W;
        R(F.bx + 1, bot - 2, 2, 2, col); R(F.bx + F.bw - 3, bot - 2, 2, 2, col);
      } },
    { id: ID + ':jacke', z: 'koerper', when: jacke,
      sprite(c, S, F) { return liegt(F) ? null : jackeBild(c, F); },     // hd/figuren: an (F.bx, F.bodyTop)
      draw(S, c, F) {
        if (liegt(F) || bild(jackeBild(c, F), F.bx, F.bodyTop)) return;
        const k = tracht(c), f = (k.f | 0) % 4, regen = k.k === 'regen', x = Math.round(F.bx), y = Math.round(F.bodyTop), cx = Math.round(F.x);
        const dunkel = regen ? REGEN_D : JACKE_D[f];
        R(x, y, F.bw, F.bh, regen ? REGEN : JACKE[f]);
        R(x, y, F.bw, 1, regen ? REGEN_L : JACKE_L[f]);
        P(cx, y + 2, dunkel); if (F.bh > 5) P(cx, y + 4, dunkel);
        if (!regen) { R(x - 1, y + F.bh - 1, F.bw + 2, 1, dunkel); R(x, y, F.bw, 2, SCHAL[f]); R(x + F.bw - 2, y + 2, 2, 3, SCHAL[f]); }
      } },
    { id: ID + ':handschuhe', z: 'arme', when(c) { const k = tracht(c); return !!k && k.k === 'winter'; },
      draw(S, c, F) {   // fig.hand.* mit Pivot = Handpunkt, je Hand einmal (kein Kern-Platz für Hände: draw mit A.spr)
        if (liegt(F) || !F.handL || !F.handR) return;
        const f = (tracht(c).f | 0) % 4;
        if (bild(HANDSCHUH[f], F.handL.x, F.handL.y)) { bild(HANDSCHUH[f], F.handR.x, F.handR.y); return; }
        const col = SCHAL[f];
        R(Math.round(F.handL.x), Math.round(F.handL.y), 2, 2, col); R(Math.round(F.handR.x), Math.round(F.handR.y), 2, 2, col);
      } },
    { id: ID + ':muetze', z: 'kopf', when(c) { return !!tracht(c); },
      sprite(c, S, F) { return liegt(F) ? null : muetzeBild(c, F); },    // hd/figuren: Kopf oben Mitte
      draw(S, c, F) {   // Kapuze, Bommelmütze oder Sonnenhut
        if (liegt(F) || bild(muetzeBild(c, F), F.x - Math.floor(F.hw / 2) + F.hw / 2, F.headTop)) return;
        const k = tracht(c), hw = F.hw, hh = F.hh, hx = Math.round(F.x) - (hw >> 1), hy = Math.round(F.headTop);
        if (k.k === 'regen') { R(hx - 1, hy - 2, hw + 2, 2, REGEN); R(hx - 1, hy, 1, hh - 3, REGEN); R(hx + hw, hy, 1, hh - 3, REGEN); return; }
        if (k.k === 'winter') {
          const col = SCHAL[(k.f | 0) % 4];
          R(hx, hy - 2, hw, 3, col); R(hx - 1, hy, hw + 2, 1, C.white); R(hx + (hw >> 1) - 1, hy - 4, 2, 2, C.white);
          return;
        }
        R(hx - 2, hy, hw + 4, 1, STRAW_D); R(hx + 1, hy - 3, hw - 2, 3, STRAW); R(hx + 1, hy - 1, hw - 2, 1, C.red);
      } },
  ];

  // Eigene Aktionen nur ohne passendes Möbel (02 §4.7): Schneeengel, Regenbogen bestaunen
  const draussen = (c, L) => !!(L && L.sky !== false && L.isOutdoor(c.x, c.y - 12));
  const actions = {
    [ID + ':schneeengel']: { band: 'wunsch', stages: KIDS, cooldown: 240,
      plan(S, c, ctx) {
        const L = ctx.L;
        if (schneeDa(S) < 0.3 || ctx.dl < 0.5 || !L || L.sky === false) return null;
        const fy = L.floorY(0);
        let best = -1, bd = 1e9;
        for (let x = 12; x < L.width - 12; x += 17) {
          const dd = Math.abs(x - c.x) + (c.level ? 80 : 0);
          if (dd < bd && L.isOutdoor(x, fy - 10)) { bd = dd; best = x; }
        }
        return best < 0 ? null : { score: 18 + ctx.urgency(c, 'fun') * 0.35, target: { loc: ctx.loc, level: 0, x: best } };
      },
      run(S, c, plan) { return PS.Sim.walkTo(S, c, plan.target, { action: ID + ':schneeengel' }); },
      arrive(S, c) { PS.Sim.busy(S, c, { dur: 5, pose: POSE.engel, action: ID + ':schneeengel' }); },
      done(S, c, data, i) {
        if (i) return;
        if (c.needs && typeof c.needs.fun === 'number') c.needs.fun = Math.min(100, c.needs.fun + 12);
        fuehlen(S, c, 'verspielt', 2);
        PS.Sim.puff(S, locOf(c), 'sparkle', c.x, c.y - 6, 6, { spread: 10, color: C.white });
        PS.Sim.sfx(SFX('snow_step'), { pitch: 1.2 });
      } },
    [ID + ':regenbogen']: { band: 'wunsch', stages: ALL, cooldown: 200,
      plan(S, c, ctx) { return api().bogenSichtbar(S) && draussen(c, ctx.L) ? { score: 45 } : null; },
      run(S, c) { PS.Sim.say(c, 'happy', 3); return PS.Sim.busy(S, c, { dur: 3, pose: POSE.staunen, action: ID + ':regenbogen' }); },
      done(S, c, data, i) {
        if (i) return;
        fuehlen(S, c, 'gluecklich', 2);
        PS.Sim.puff(S, locOf(c), 'heart', c.x, c.y - 26, 1, { vy: -12 });
      } },
  };

  PS.Packs.addTo(ID, {
    types, items, poses, particles, icons, charLayers, actions,
    placements: [
      { id: ID + ':haeuschen', type: T.haeuschen, loc: 'zuhause', level: 0, x: 306, ifFree: true },
      { id: ID + ':kalender', type: T.kalender, loc: 'zuhause', level: 0, x: 276, ifFree: true },   // Wohnzimmer, über der Spielkiste
      { id: ID + ':wolke', type: T.wolke, loc: 'zuhause', level: 0, x: 414, ifFree: true },
    ],
  });
})(globalThis.PS = globalThis.PS || {});
