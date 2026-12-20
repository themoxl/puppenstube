// Pack „Wald“, Teil 3: Dinge im Wald und für den Garten. Bach mit Trittsteinen, umgefallener Baumstamm,
// Waldsofa (Durchwechseln: wird schöner), Vogelhaus, Laubhaufen (Fundstücke), Laterne, Wegweiser (Garten → Wald)
// und Heimweg (Wald → Garten), Sammelkorb mit Basteleien, Fundstücke als abstellbare Dinge.
// Zeichnen: Natur ohne Umriss, Gebautes mit Umriss (box), höchstens etwa 40 Rechtecke je Ding, kein Zufall.
// HD (plan/04 §5.4): type.sprite wählt das Bild aus art/wald.json (Jahreszeit, Zustand, Animation nach S.time),
// overlay setzt bewegliche Teile (Blätterboot, Marienkäfer, fliegende Meise) mit A.spr an die Punkte, die draw
// heute rechnet, auf Halbpixel. draw bleibt als Rückfall ohne Bilddaten (H3 löscht es).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'wald', ORT = 'wald';
  const N = (k) => ID + ':' + k;
  const api = PS.Packs.def(ID).api;
  const SND = api.SND, POSE = api.POSE, PT = api.PT;
  const KORB = api.KORB, BASTELEI = N('bastelei');

  const STEIN = C.stone, STEIN_H = U.mix(C.stone, C.white, 0.35);
  const BOOT = C.orange, BOOT_D = U.mix(C.orange, C.ink, 0.3);
  const HOLZ = '#e9c48f', HOLZ_R = U.mix('#e9c48f', C.wood, 0.6);
  const ZAPFEN_C = '#a8703f', ZAPFEN_D = U.mix('#a8703f', C.ink, 0.35), ZAPFEN_H = U.mix('#a8703f', C.white, 0.3);
  const BLATT_C = '#6cc46a', BLATT_D = U.mix('#6cc46a', C.ink, 0.3);
  const HBLATT_C = C.orange, HBLATT_D = U.mix(C.orange, C.red, 0.5);
  const STAMM = C.brown, STAMM_D = U.mix(C.brown, C.ink, 0.3);
  const MOOS_H = U.mix(C.green, C.white, 0.2);
  const BLUETE = [C.pink, C.yellow, C.white];
  const DACH = '#7a9a5a', DACH_D = U.mix('#7a9a5a', C.ink, 0.3), LOCH = '#4a3328';
  const MEISE_G = C.yellow, MEISE_B = C.blue, MEISE_W = C.white;
  const GLAS_AN = '#fff3b0', GLAS_AUS = '#dfe9ec', FUNKE = '#fffbe0';
  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const GROESSER = ['kind', 'teen', 'erwachsen', 'senior'];

  const ortVon = (o) => api.ortVon(o);
  const sichtbar = (S, o) => api.sichtbar(S, o);
  const saison = api.saison, anim = api.anim, bild = api.bild;

  // Bildnamen (einmal gebaut; Frames siehe art-src/wald.mjs)
  const B = {
    bach: N('bach.fliesst'), bachWinter: N('bach.winter'), boot: N('bach.boot'),
    stamm: api.jeSaison(N('baumstamm'), { fruehling: N('baumstamm'), sommer: N('baumstamm') }),
    kaefer: N('baumstamm.kaefer'),
    sofa: [0, 1, 2, 3].map((d) => N('waldsofa.deko' + d)), sofaWinter: [0, 1, 2, 3].map((d) => N('waldsofa.deko' + d + '.winter')),
    haus: N('vogelhaus'), hausWinter: N('vogelhaus.winter'),
    futter: N('vogelhaus.futter'), futterWinter: N('vogelhaus.futter.winter'), meise: N('vogelhaus.meise'),
    haufen: api.jeSaison(N('laubhaufen')), haufenZapfen: api.jeSaison(null, {
      fruehling: N('laubhaufen.fruehling.zapfen'), sommer: N('laubhaufen.sommer.zapfen'),
      herbst: N('laubhaufen.herbst.zapfen'), winter: N('laubhaufen.winter.zapfen') }),
    laterneAus: N('laterne.aus'), laterneNacht: N('laterne.aus.nacht'), laterneAn: N('laterne.an'), glanz: N('laterne.an.glanz'),
    // Sammelkorb: Index z·6 + b·2 + s (z Zapfen 0/1, b Blätter 0/1/2+, s Stock 0/1); leer = wald:sammelkorb
    korb: [],
    bastelei: [N('bastelei.igel'), N('bastelei.kranz'), N('bastelei.maennchen')],
  };
  for (const z of [0, 1]) for (const b of [0, 1, 2]) for (const st of [0, 1]) {
    B.korb.push(z || b || st ? KORB + '.z' + z + 'b' + b + 's' + st : KORB);
  }
  const korbStufe = (s) => ((s.zapfen || 0) > 0 ? 6 : 0) + ((s.blatt || 0) > 1 ? 4 : (s.blatt || 0) > 0 ? 2 : 0) + ((s.stock || 0) > 0 ? 1 : 0);
  const winterIn = (S) => saison(S) === 'winter';
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const feel = (S, c, art, n) => { if (c) PS.Feelings.cause(S, c, art, { staerke: n || 1, quelle: ID }); };

  // kleine Meise (höchstens 4 Rechtecke)
  function meise(A, x, y, flap) {
    A.R(x, y, 3, 2, MEISE_G);
    A.P(x, y - 1, MEISE_B);
    A.P(x + 1, y - 1 - flap, MEISE_W);
    A.P(x - 1, y, C.ink);
  }

  // ---------------------------------------------------------------------------
  // Sammelkorb und Basteln
  const voll = (s) => (s.zapfen || 0) > 0 && (s.blatt || 0) > 0 && (s.stock || 0) > 0;

  /**
   * Aus Zapfen, Blatt und Stock eine Bastelei machen (Zapfen-Igel, Blätterkranz, Stockmännchen; durchgewechselt).
   * Sie steht neben dem Korb. Ohne Platz (Ort voll) bleibt alles im Korb: nichts geht verloren.
   * @returns {object|null} die Bastelei
   */
  function basteln(S, korb, c) {
    const s = korb && korb.state;
    if (!s || !voll(s)) return null;
    const L = PS.Loc.of(korb);
    const form = (s.form || 0) % 3;
    let x = korb.x + 16;
    if (x + 12 > L.width) x = korb.x - 14;
    x = U.clamp(Math.round(x), 0, L.width - 12);
    const neu = PS.World.addObject(S, { type: BASTELEI, loc: ortVon(korb), level: korb.level, x });
    if (!neu) {
      s.wiggle = 1;
      if (sichtbar(S, korb)) sfx('pop', { pitch: 0.9 });
      return null;
    }
    neu.state.form = form;
    s.zapfen--; s.blatt--; s.stock--;
    s.form = (form + 1) % 3;
    s.wiggle = 1;
    const d = api.daten(S);
    d.gebastelt = Math.min(1e6, d.gebastelt + 1);
    if (sichtbar(S, korb)) {
      const r = api.rechteck(neu);
      PS.Sim.puff(S, ortVon(korb), 'sparkle', r.cx, r.y, 10, { spread: 8 });
      PS.Sim.puff(S, ortVon(korb), 'star', r.cx, r.y - 4, 2, { vy: -16 });
      sfx(SND.fertig);
    }
    feel(S, c, 'stolz', 2);
    PS.emit(N('gebastelt'), { S, o: neu, form });
    return neu;
  }
  api.basteln = basteln;
  api.BASTELEI = BASTELEI;

  // Fundstück-Objekte zeichnen (auch für die Bildtafel): x, y = links oben in 10×8
  const FUND_ZEICHNEN = {
    zapfen(A, x, y) {
      A.R(x + 3, y + 1, 4, 7, ZAPFEN_C); A.R(x + 2, y + 3, 6, 3, ZAPFEN_C);
      A.P(x + 4, y, ZAPFEN_D); A.P(x + 3, y + 3, ZAPFEN_D); A.P(x + 6, y + 4, ZAPFEN_D); A.P(x + 4, y + 6, ZAPFEN_D);
      A.P(x + 3, y + 2, ZAPFEN_H); A.P(x + 5, y + 5, ZAPFEN_H);
    },
    blatt(A, x, y) {
      A.R(x + 1, y + 3, 8, 3, BLATT_C); A.R(x + 3, y + 1, 4, 6, BLATT_C);
      A.R(x + 2, y + 4, 6, 1, BLATT_D); A.P(x + 9, y + 4, BLATT_D);
    },
    herbstblatt(A, x, y) {
      A.R(x + 1, y + 2, 8, 4, HBLATT_C); A.R(x + 3, y, 4, 7, HBLATT_C); A.P(x, y + 2, HBLATT_C); A.P(x + 9, y + 2, HBLATT_C);
      A.R(x + 4, y + 1, 1, 6, HBLATT_D); A.P(x + 4, y + 7, HBLATT_D);
    },
    stock(A, x, y) {
      A.R(x, y + 6, 10, 1, STAMM_D); A.R(x + 2, y + 5, 5, 1, STAMM);
      A.P(x + 6, y + 4, STAMM_D); A.P(x + 7, y + 3, STAMM_D); A.P(x + 8, y + 2, BLATT_C);
    },
  };

  function fundTyp(kurz) {
    return {
      w: 10, h: 8, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      tags: ['ding', 'natur', 'basteln'], item: N(kurz),
      sprite: N(kurz),
      draw(x, y) { FUND_ZEICHNEN[kurz](PS.Art, x, y); },
      tap(S, o, r) {
        o.state.wiggle = 1;
        sfx('pop', { pitch: 1.4 });
        PS.Sim.puff(S, ortVon(o), 'sparkle', r.cx, r.y, 3, { spread: 4 });
      },
    };
  }

  // ---------------------------------------------------------------------------
  const types = {
    // Bach mit drei Trittsteinen: plätschert, ein Blätterboot schwimmt vorbei | über die Steine hüpfen
    [N('bach')]: {
      w: 64, h: 8, movable: false, layer: PS.LAYER.BACK, place: 'aussen', tags: ['wasser', 'natur'], skill: 'sport',
      spriteStates: ['winter', 'boot', 'fliesst'],
      sprite(o, S) { return winterIn(S) ? B.bachWinter : anim(B.bach, S.time); },
      // Blätterboot treibt den Bach hinunter: Pivot = (bx, wy + 3), wy = y + 5
      overlay(x, y, w, h, s) {
        if (!(s.open > 0)) return;
        const p = 1 - Math.min(1, s.open / 1.6);
        bild(PS.Art, B.boot, x + 2 + p * (w - 10), y + 8);
      },
      draw(x, y, w, h, s, S) {
        const A = PS.Art, R = A.R, P = A.P, f = api.farben(S);
        const wy = y + 5;
        R(x + 2, wy, w - 4, 7, f.wasser);
        R(x, wy + 1, 2, 5, f.wasser); R(x + w - 2, wy + 1, 2, 5, f.wasser);
        R(x + 2, wy + 7, w - 4, 1, f.wasserD);
        if (f.winter) { R(x + 6, wy + 2, 10, 1, f.wasserH); R(x + 30, wy + 4, 14, 1, f.wasserH); P(x + 50, wy + 2, f.wasserH); }
        else {
          const k0 = Math.floor(S.time * 10);
          for (let i = 0; i < 4; i++) R(x + 4 + ((i * 17 + k0) % 54), wy + 2 + (i % 2) * 3, 3, 1, f.wasserH);
        }
        for (let i = 0; i < 3; i++) {
          const sx = x + 9 + i * 20;
          A.box(sx, wy - 1, 9, 4, STEIN);
          R(sx + 1, wy, 7, 1, STEIN_H);
          if (f.winter) R(sx + 1, wy - 1, 7, 1, C.white);
        }
        R(x + 1, y, 1, 6, f.farn); R(x + 3, y + 2, 1, 4, f.farn);
        R(x + w - 2, y + 1, 1, 5, f.farn); R(x + w - 4, y + 3, 1, 3, f.farn);
        if (s.open > 0) {
          const p = 1 - Math.min(1, s.open / 1.6);
          const bx = Math.round(x + 2 + p * (w - 10));
          R(bx, wy + 1, 6, 2, BOOT); P(bx + 1, wy + 2, BOOT_D); R(bx + 3, wy - 2, 1, 3, STAMM_D); P(bx + 4, wy - 2, C.white);
        }
      },
      tap(S, o, r) {
        o.state.open = 1.6;
        sfx(SND.bach);
        PS.Sim.puff(S, ortVon(o), PT.tropfen, r.cx, r.y + 5, 6, { spread: 20, vy: -34, g: 160, life: 0.9, floor: r.y + 10 });
        if (api.farben(S).winter) PS.Sim.puff(S, ortVon(o), 'sparkle', r.cx, r.y + 6, 4, { spread: 18 });
      },
      use: {
        ads: { fun: 12 }, need: 'fun', rate: 12, dur: 6, pose: POSE.huepfen, slots: [13, 33, 53], sitY: 2,
        stages: ['kleinkind', 'kind', 'teen', 'erwachsen'], prefer: ['kind'], sfx: SND.bach,
        end(S, c, o, interrupted) { if (!interrupted) feel(S, c, 'verspielt', 2); },
      },
    },

    // Umgefallener Baumstamm: ein Marienkäfer krabbelt | balancieren
    [N('baumstamm')]: {
      w: 44, h: 10, movable: false, layer: PS.LAYER.FURN, place: 'aussen', tags: ['natur'], skill: 'sport',
      spriteStates: ['herbst', 'winter', 'kaefer'],
      sprite(o, S) { return B.stamm[saison(S)] || B.stamm.sommer; },
      // Marienkäfer krabbelt über den Stamm: Pivot = (lx, y + 2)
      overlay(x, y, w, h, s, S) {
        if (!(s.open > 0)) return;
        const p = 1 - Math.min(1, s.open / 1.6);
        bild(PS.Art, anim(B.kaefer, S.time), x + 4 + p * 30, y + 2);
      },
      draw(x, y, w, h, s, S) {
        const A = PS.Art, R = A.R, P = A.P, f = api.farben(S);
        A.box(x, y + 2, 38, 8, f.stamm);
        R(x + 1, y + 3, 36, 1, f.stammH);
        R(x + 6, y + 6, 7, 1, f.stammD); R(x + 18, y + 5, 9, 1, f.stammD); R(x + 28, y + 7, 6, 1, f.stammD);
        A.box(x + 37, y + 1, 7, 9, HOLZ); R(x + 39, y + 4, 3, 3, HOLZ_R); P(x + 40, y + 5, HOLZ);
        R(x + 3, y + 2, 7, 1, f.moos); R(x + 22, y + 2, 5, 1, f.moos); P(x + 4, y + 9, f.moos);
        R(x + 13, y, 1, 2, f.stammD); P(x + 14, y - 1, f.laub);
        if (f.winter) R(x + 2, y + 1, 34, 1, C.white);
        if (s.open > 0) {
          const p = 1 - Math.min(1, s.open / 1.6);
          const lx = Math.round(x + 4 + p * 30);
          R(lx, y + 1, 3, 1, C.red); P(lx + 1, y, C.red); P(lx + 1, y + 1, C.ink); P(lx + 3, y + 1, C.ink);
        }
      },
      tap(S, o, r) {
        o.state.open = 1.6;
        sfx('pop', { pitch: 1.4, volume: 0.6 });
        PS.Sim.puff(S, ortVon(o), 'sparkle', r.x + 6, r.y + 1, 3, { spread: 3 });
      },
      use: {
        ads: { fun: 13 }, need: 'fun', rate: 13, dur: 7, pose: POSE.balancieren, slots: [22], sitY: 8,
        stages: GROESSER, prefer: ['kind'],
        end(S, c, o, interrupted) { if (!interrupted) feel(S, c, 'stolz', 2); },
      },
    },

    // Waldsofa aus Ästen: jedes Tippen baut es schöner (Moos, Blüten, Zapfen, dann von vorn) | sitzen
    [N('waldsofa')]: {
      w: 40, h: 16, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['sitzen', 'natur'],
      state: { deko: 0 }, persist: ['deko'], catalog: { group: 'draussen', order: 70, price: 4 },
      spriteStates: ['deko0', 'deko1', 'deko2', 'deko3', 'deko0.winter', 'deko1.winter', 'deko2.winter', 'deko3.winter'],
      sprite(o, S) {
        const d = Math.max(0, Math.min(3, o.state.deko | 0));
        return (winterIn(S) ? B.sofaWinter : B.sofa)[d];
      },
      draw(x, y, w, h, s, S) {
        const A = PS.Art, R = A.R, P = A.P, f = api.farben(S);
        const deko = s.deko || 0;
        R(x + 2, y + 1, 36, 2, f.stamm); R(x + 3, y + 4, 34, 2, f.stammH); R(x + 2, y + 7, 36, 2, f.stamm);
        P(x + 12, y + 1, f.stammD); P(x + 27, y + 7, f.stammD);
        R(x, y, 3, 16, f.stammD); R(x + 37, y, 3, 16, f.stammD);
        A.box(x + 1, y + 9, 38, 5, f.stamm);
        R(x + 2, y + 10, 36, 1, f.stammH);
        R(x + 3, y + 14, 4, 2, f.stammD); R(x + 33, y + 14, 4, 2, f.stammD);
        if (deko >= 1) { R(x + 5, y + 8, 13, 2, f.moos); R(x + 22, y + 8, 13, 2, f.moos); P(x + 7, y + 8, MOOS_H); P(x + 25, y + 8, MOOS_H); }
        if (deko >= 2) for (let i = 0; i < 6; i++) P(x + 5 + i * 6, y + 4, BLUETE[i % 3]);
        if (deko >= 3) for (let i = 0; i < 4; i++) { R(x + 6 + i * 9, y - 2, 2, 3, ZAPFEN_C); P(x + 6 + i * 9, y - 3, ZAPFEN_D); }
        if (f.winter) R(x + 2, y, 36, 1, C.white);
      },
      tap(S, o, r) {
        const s = o.state;
        s.deko = ((s.deko || 0) + 1) % 4;
        s.wiggle = 0.6;
        sfx(SND.bauen);
        const f = api.farben(S);
        PS.Sim.puff(S, ortVon(o), PT.blatt, r.cx, r.y, 5, { spread: 14, vy: -24, g: 60, life: 1.4, color: f.laub });
        if (s.deko === 0) PS.Sim.puff(S, ortVon(o), 'sparkle', r.cx, r.y + 4, 6, { spread: 14 });
      },
      use: {
        ads: { energy: 6, fun: 4 }, need: 'energy', rate: 6, dur: 8, pose: 'sit', slots: [12, 28], sitY: 6,
        appeal(S, c, o) { return 1 + (o.state.deko || 0) * 0.1; },
        end(S, c, o, interrupted) { if (!interrupted) feel(S, c, 'zufrieden', 1); },
      },
    },

    // Vogelhaus: eine Meise fliegt eine Runde | Futter streuen, dann picken Vögel auf dem Dach
    [N('vogelhaus')]: {
      w: 14, h: 30, movable: true, layer: PS.LAYER.TALL, place: 'aussen', tags: ['natur', 'vogel'],
      state: { futter: 0 }, persist: ['futter'], catalog: { group: 'draussen', order: 71, price: 3, hidden: true },
      spriteStates: ['winter', 'futter', 'futter.winter', 'meise'],
      sprite(o, S) {
        const w = winterIn(S);
        if ((o.state.futter || 0) > 0.02) return anim(w ? B.futterWinter : B.futter, S.time);
        return w ? B.hausWinter : B.haus;
      },
      // Meise fliegt eine Runde: Pivot = (bx, by) wie meise(A, bx, by)
      overlay(x, y, w, h, s, S) {
        if (!(s.open > 0)) return;
        const p = 1 - Math.min(1, s.open / 1.6);
        bild(PS.Art, anim(B.meise, S.time), x + 6 + Math.sin(p * 6.283) * 12, y + 7 - Math.sin(p * 3.1416) * 14);
      },
      draw(x, y, w, h, s, S) {
        const A = PS.Art, R = A.R, f = api.farben(S);
        R(x + 6, y + 13, 2, 15, C.woodDark); R(x + 4, y + 28, 6, 2, C.woodDark);
        A.box(x + 2, y + 4, 10, 10, C.wood); R(x + 3, y + 5, 8, 1, C.woodLight);
        R(x, y + 2, 7, 2, DACH); R(x + 7, y + 2, 7, 2, DACH_D); R(x + 2, y + 1, 10, 1, DACH);
        R(x + 6, y + 7, 2, 3, LOCH); R(x + 5, y + 11, 4, 1, C.woodDark);
        if (f.winter) R(x + 1, y + 1, 12, 1, C.white);
        if ((s.futter || 0) > 0.02) {
          for (let i = 0; i < 2; i++) {
            const pk = Math.floor(S.time * 2.5 + i * 1.5) % 2;
            meise(PS.Art, x + 2 + i * 8, y - 1 + pk, 0);
          }
          A.P(x + 4, y + 1, '#d9b36a'); A.P(x + 9, y + 1, '#d9b36a');
        }
        if (s.open > 0) {
          const p = 1 - Math.min(1, s.open / 1.6);
          const bx = Math.round(x + 6 + Math.sin(p * 6.283) * 12);
          const by = Math.round(y + 7 - Math.sin(p * 3.1416) * 14);
          meise(PS.Art, bx, by, Math.floor(S.time * 8) % 2);
        }
      },
      tap(S, o, r) {
        o.state.open = 1.6;
        sfx(SND.meise);
        PS.Sim.puff(S, ortVon(o), 'sparkle', r.cx, r.y + 6, 2, { spread: 3 });
      },
      tick(S, o, dt) {
        const s = o.state;
        if (s.futter > 0) s.futter = Math.max(0, s.futter - dt / 240);
      },
      use: {
        ads: { fun: 10 }, need: 'fun', rate: 10, dur: 5, pose: POSE.streuen, slots: [-4],
        end(S, c, o, interrupted) {
          if (interrupted) return;
          o.state.futter = 1;
          if (sichtbar(S, o)) {
            const r = api.rechteck(o);
            PS.Sim.puff(S, ortVon(o), 'sparkle', r.cx, r.y, 4, { spread: 6 });
            sfx(SND.meise, { pitch: 1.1 });
          }
          feel(S, c, 'zufrieden', 1);
        },
      },
    },

    // Laubhaufen: Blätter wirbeln, manchmal schaut ein Zapfen heraus | sammeln (Fundstück in die Hand)
    [N('laubhaufen')]: {
      w: 22, h: 7, movable: false, layer: PS.LAYER.SMALL, place: 'aussen', tags: ['natur', 'laub'],
      spriteStates: ['fruehling', 'sommer', 'herbst', 'winter', 'fruehling.zapfen', 'sommer.zapfen', 'herbst.zapfen', 'winter.zapfen'],
      sprite(o, S) {
        const t = o.state.open > 0 ? B.haufenZapfen : B.haufen;
        return t[saison(S)] || t.sommer;
      },
      draw(x, y, w, h, s, S) {
        const A = PS.Art, R = A.R, P = A.P, f = api.farben(S), hf = f.haufen;
        R(x + 1, y + 4, 20, 3, hf[0]); R(x + 4, y + 2, 14, 2, hf[1]); R(x + 7, y + 1, 8, 1, hf[2]);
        P(x + 3, y + 4, hf[2]); P(x + 9, y + 3, hf[0]); P(x + 15, y + 3, hf[2]); P(x + 18, y + 5, hf[1]);
        P(x + 6, y + 6, hf[1]); P(x + 12, y + 5, hf[2]);
        R(x + 1, y + 6, 20, 1, f.bodenD);
        if (f.winter) { R(x + 5, y + 1, 12, 1, C.white); R(x + 3, y + 3, 4, 1, C.white); R(x + 15, y + 3, 4, 1, C.white); }
        if (s.open > 0) { R(x + 10, y - 3, 3, 4, ZAPFEN_C); P(x + 11, y - 4, ZAPFEN_D); P(x + 10, y - 2, ZAPFEN_H); }
      },
      tap(S, o, r) {
        const f = api.farben(S), loc = ortVon(o);
        for (let i = 0; i < 3; i++) {
          PS.Sim.puff(S, loc, PT.blatt, r.cx, r.y + 2, 4, { spread: 9, vy: -46, g: 70, life: 1.8, color: f.haufen[i], floor: r.y + r.h });
        }
        sfx('leaves');
        if (U.chance(0.35)) {
          o.state.open = 1.4;
          PS.Sim.puff(S, loc, 'sparkle', r.cx, r.y - 3, 3, { spread: 3 });
          sfx('pop', { pitch: 1.3 });
        }
      },
      use: {
        ads: { fun: 6 }, need: 'fun', rate: 6, dur: 3.5, pose: POSE.sammeln, slots: [11], stages: ALLE,
        appeal(S, c) { return c.item ? 0.3 : 1.2; },
        end(S, c, o, interrupted) { if (!interrupted) api.sammeln(S, c, o); },
      },
    },

    // Laterne (nachts von selbst an; Licht im Glanz-Durchgang, 10-ort.js)
    [N('laterne')]: {
      w: 10, h: 26, movable: true, layer: PS.LAYER.TALL, place: 'aussen', tap: 'light', tags: ['licht'],
      catalog: { group: 'draussen', order: 72, price: 2, hidden: true },
      spriteStates: ['aus', 'aus.nacht', 'an', 'an.glanz'],
      sprite(o, S, night) { return o.state.on ? B.laterneAn : night ? B.laterneNacht : B.laterneAus; },
      // Leuchtendes Glas nach der Nacht-Schicht (Glanz-Durchgang); Lichtkegel bleibt Code (10-ort.js licht)
      glowSprite(o) { return o.state.on ? B.glanz : null; },
      draw(x, y, w, h, s, S, o, night) {
        const A = PS.Art, R = A.R;
        R(x + 4, y + 8, 2, 16, C.woodDark); R(x + 2, y + 24, 6, 2, C.woodDark);
        R(x + 1, y, 8, 1, C.ink);
        A.box(x + 2, y + 1, 6, 7, s.on ? GLAS_AN : night ? C.glassNight : GLAS_AUS);
        R(x + 3, y + 8, 4, 1, C.ink);
        if (s.on) A.P(x + 4, y + 3, FUNKE);
        else if (night) A.P(x + 5, y + 3, C.white);
      },
    },

    // Wegweiser in den Wald (Portal). Kein Startplatz und im Katalog ausgeblendet: die Landkarte ersetzt ihn.
    [N('wegweiser')]: {
      w: 12, h: 28, movable: true, layer: PS.LAYER.TALL, place: 'aussen', tags: ['weg'],
      portal: { to: ORT }, catalog: { group: 'draussen', order: 5, price: 0, hidden: true },
      sprite: N('wegweiser'),
      draw(x, y) {
        const A = PS.Art, R = A.R, P = A.P;
        R(x + 5, y + 4, 2, 24, C.woodDark);
        A.box(x, y + 2, 12, 8, C.woodLight);
        R(x + 3, y + 4, 3, 3, C.grassDark); P(x + 4, y + 3, C.grassDark); P(x + 4, y + 7, C.brown);
        R(x + 7, y + 5, 3, 1, C.ink); P(x + 9, y + 4, C.ink); P(x + 9, y + 6, C.ink);
      },
      tap(S, o, r) {
        o.state.wiggle = 1;
        sfx(SND.meise);
        PS.Sim.puff(S, ortVon(o), PT.blatt, r.cx, r.y + 2, 3, { spread: 6, vy: -20, g: 50, life: 1.4, color: C.green });
      },
    },

    // Heimweg im Wald: bringt nach Hause (Portal)
    [N('heimweg')]: {
      w: 12, h: 28, movable: false, layer: PS.LAYER.TALL, place: 'aussen', tags: ['weg'],
      portal: { to: 'zuhause' },
      sprite: N('heimweg'),
      draw(x, y) {
        const A = PS.Art, R = A.R, P = A.P;
        R(x + 5, y + 4, 2, 24, C.woodDark);
        A.box(x, y + 2, 12, 8, C.woodLight);
        R(x + 6, y + 5, 3, 3, C.wallOut); R(x + 5, y + 4, 5, 1, C.roof); P(x + 7, y + 3, C.roof);
        R(x + 2, y + 5, 3, 1, C.ink); P(x + 2, y + 4, C.ink); P(x + 2, y + 6, C.ink);
      },
      tap(S, o, r) {
        o.state.wiggle = 1;
        sfx('tap');
        PS.Sim.puff(S, ortVon(o), 'sparkle', r.cx, r.y + 4, 3, { spread: 4 });
      },
    },

    // Sammelkorb: Fundstücke hinein (Figur darauf fallen lassen); voll → basteln (Tippen oder mit Figur)
    [KORB]: {
      w: 14, h: 9, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['korb', 'natur', 'basteln'],
      skill: 'basteln', state: { zapfen: 0, blatt: 0, stock: 0, form: 0 }, persist: ['zapfen', 'blatt', 'stock', 'form'],
      catalog: { group: 'deko', order: 90, price: 2 },
      sprite(o) { return B.korb[korbStufe(o.state)]; },
      draw(x, y, w, h, s) {
        const A = PS.Art, R = A.R, P = A.P;
        R(x + 3, y, 1, 4, C.woodDark); R(x + 3, y, 8, 1, C.woodDark); R(x + 10, y, 1, 4, C.woodDark);
        if ((s.zapfen || 0) > 0) { R(x + 2, y + 1, 2, 3, ZAPFEN_C); P(x + 2, y, ZAPFEN_D); }
        if ((s.blatt || 0) > 0) { R(x + 5, y + 2, 3, 2, BLATT_C); if (s.blatt > 1) P(x + 7, y + 1, HBLATT_C); }
        if ((s.stock || 0) > 0) { R(x + 9, y + 1, 1, 3, STAMM_D); P(x + 10, y + 1, BLATT_C); }
        A.box(x, y + 3, 14, 6, C.wood);
        R(x + 1, y + 4, 12, 1, C.woodLight);
        for (let i = 3; i < 12; i += 3) R(x + i, y + 5, 1, 3, C.woodDark);
        if (voll(s)) P(x + 12, y + 2, C.yellow);
      },
      // Figur mit Fundstück darauf fallen lassen: es kommt in den Korb (§4.20)
      receive(S, o, c) { return api.inKorb(S, o, c); },
      tap(S, o, r) {
        if (voll(o.state) && basteln(S, o, null)) return;
        o.state.wiggle = 1;
        sfx('leaves', { volume: 0.5, pitch: 1.3 });
        PS.Sim.puff(S, ortVon(o), PT.blatt, r.cx, r.y + 2, 3, { spread: 4, vy: -22, g: 80, life: 1, color: BLATT_C, floor: r.y + r.h });
      },
      use: {
        ads: { fun: 10 }, need: 'fun', rate: 10, dur: 6, pose: POSE.basteln, slots: [-4], stages: GROESSER,
        appeal(S, c, o) { return voll(o.state) ? 1.4 : 0.15; },
        end(S, c, o, interrupted) { if (!interrupted) basteln(S, o, c); },
      },
    },

    // Bastelei: Zapfen-Igel, Blätterkranz oder Stockmännchen
    [BASTELEI]: {
      w: 12, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['deko', 'basteln', 'natur'],
      state: { form: 0 }, persist: ['form'],
      spriteStates: ['igel', 'kranz', 'maennchen'],
      sprite(o) { return B.bastelei[(((o.state.form | 0) % 3) + 3) % 3]; },
      draw(x, y, w, h, s) {
        const A = PS.Art, R = A.R, P = A.P;
        const form = (s.form || 0) % 3;
        if (form === 0) {
          R(x + 3, y + 5, 8, 5, ZAPFEN_C);
          P(x + 4, y + 4, ZAPFEN_D); P(x + 6, y + 3, ZAPFEN_D); P(x + 8, y + 4, ZAPFEN_D); P(x + 10, y + 5, ZAPFEN_D);
          P(x + 5, y + 6, ZAPFEN_H); P(x + 8, y + 7, ZAPFEN_H);
          R(x, y + 7, 3, 3, ZAPFEN_H); P(x, y + 8, C.ink); P(x + 2, y + 7, C.ink); P(x + 3, y + 4, BLATT_C);
        } else if (form === 1) {
          R(x + 3, y, 6, 2, BLATT_C); R(x + 1, y + 2, 2, 5, HBLATT_C); R(x + 9, y + 2, 2, 5, C.yellow);
          R(x + 3, y + 7, 6, 2, BLATT_D); P(x + 2, y + 1, C.yellow); P(x + 9, y + 1, HBLATT_C);
          P(x + 2, y + 7, BLATT_C); P(x + 9, y + 7, HBLATT_D); P(x + 6, y + 8, C.red); R(x + 5, y + 9, 3, 1, STAMM_D);
        } else {
          R(x + 5, y + 2, 1, 6, STAMM_D); R(x + 2, y + 4, 7, 1, STAMM_D);
          P(x + 4, y + 8, STAMM_D); P(x + 6, y + 8, STAMM_D); P(x + 3, y + 9, STAMM_D); P(x + 7, y + 9, STAMM_D);
          R(x + 4, y - 1, 3, 3, ZAPFEN_C); P(x + 4, y, C.ink); P(x + 6, y, C.ink);
          R(x + 3, y + 6, 5, 2, HBLATT_C);
        }
      },
      tap(S, o, r) {
        o.state.wiggle = 1;
        sfx('pop', { pitch: 1.1 + ((o.state.form || 0) % 3) * 0.15 });
        PS.Sim.puff(S, ortVon(o), 'sparkle', r.cx, r.y, 4, { spread: 5 });
      },
    },

    [N('zapfen')]: fundTyp('zapfen'),
    [N('blatt')]: fundTyp('blatt'),
    [N('herbstblatt')]: fundTyp('herbstblatt'),
    [N('stock')]: fundTyp('stock'),
  };

  // Aufstellung im Wald (Tiere: 30-tiere.js). Im Zuhause kein fester Platz (Belegungsplan Teil 2).
  const placements = [
    { id: N('heimweg'), type: N('heimweg'), loc: ORT, level: 0, x: 4 },
    { id: N('laterne1'), type: N('laterne'), loc: ORT, level: 0, x: 22 },
    { id: N('laubhaufen1'), type: N('laubhaufen'), loc: ORT, level: 0, x: 40 },
    { id: N('waldsofa'), type: N('waldsofa'), loc: ORT, level: 0, x: 140 },
    { id: N('vogelhaus'), type: N('vogelhaus'), loc: ORT, level: 0, x: 188 },
    { id: N('baumstamm'), type: N('baumstamm'), loc: ORT, level: 0, x: 244 },
    { id: N('bach'), type: N('bach'), loc: ORT, level: 0, x: 300 },
    { id: N('laubhaufen2'), type: N('laubhaufen'), loc: ORT, level: 0, x: 444 },
    { id: N('laterne2'), type: N('laterne'), loc: ORT, level: 0, x: 476 },
    { id: N('korb'), type: KORB, loc: ORT, level: 0, x: 520 },
  ];

  PS.Packs.addTo(ID, { types, placements });
  api.voll = voll;
  api.bilder = B;
})(globalThis.PS = globalThis.PS || {});
