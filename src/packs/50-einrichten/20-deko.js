// Pack „einrichten“, Teil Deko: eigene Möbel und Deko für die Kiste (Wohnstile aus 01 §6, „Dream Home“).
// Teppich, Sitzsack, Sessel, Kommode, Lichterkette, Wandbild, Blumenvase, Hängepflanze, Wandregal (drinnen),
// Gartenbank, Gartenzwerg, Laterne (draußen). Jedes Ding hat ein Antippen mit Ton; Teppich, Sitzsack, Wandbild
// und Vase wechseln beim Antippen durch ihre Varianten (o.state.variant, gespeichert). Sitzsack, Sessel und
// Gartenbank kann man benutzen (use.ads). Lichterkette und Laterne leuchten nachts (Render-Hook nach der Nacht).
// Stil: Farben aus PS.C bzw. gemischt, Umriss C.ink, Licht von oben links, höchstens ≈ 30 Rechtecke je Ding.
// HD (plan/04 §5.4, H2 Teil 2): Jeder Typ hat sprite (Frames in art/einrichten.json, Namen nach art-src/
// einrichten.mjs): Varianten '.v<n>', Zustände (kommode .zu/.offen, laterne .aus/.aus.nacht/.an, sitzsack .platt),
// Animationen über frameTags (lichterkette.an, wandregal.huepfen, gartenzwerg.huepfen). Lichterkette und Laterne
// leuchten nachts über glowSprite (Kern-Glanz-Durchgang); der Render-Hook leuchten() zeichnet nur noch, wenn das
// Bild fehlt. Die alten draw-Funktionen bleiben als Rückfall (Mischbetrieb), sie fallen in H3 weg.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R;
  const ID = 'einrichten';
  const K = (n) => ID + ':' + n;
  const SQUISH = K('deco_squish'), CHIME = K('deco_chime');
  const KETTE = K('lichterkette'), LATERNE = K('laterne');
  const home = () => PS.Loc.home;

  // Farben: [Grund, Schatten, Licht], einmal vorgerechnet (03 §1.3)
  const drei = (c) => [c, U.mix(c, C.ink, 0.3), U.mix(c, C.white, 0.35)];
  const TEPPICH = [C.red, C.blue, C.green, C.purple].map((c) => drei(U.mix(c, C.white, 0.15)));
  const SACK = [C.orange, C.teal, C.pink, C.purple].map(drei);
  const SESSEL = [C.teal, U.mix(C.yellow, C.orange, 0.4), U.mix(C.pink, C.red, 0.3)].map(drei);
  const BLUETEN = [[C.pink, C.red], [C.yellow, C.orange], [C.purple, C.blue]];
  const BANK = drei(C.teal), TOPF = drei(U.mix(C.orange, C.brown, 0.4)), VASE = drei(C.blue);
  const BIRNE = [C.red, C.yellow, C.green, C.blue];
  const BIRNE_HELL = BIRNE.map((c) => U.mix(c, C.white, 0.55));
  const BIRNE_AUS = BIRNE.map((c) => U.mix(c, C.grey, 0.55));
  const LICHT = '#fff3b0', LICHT_W = C.lightWarm;
  const BILD_HG = '#e9f6ff', HAUT = '#f6c9a0', ZIPFEL = U.mix(C.red, C.ink, 0.25);
  const SAG = [0, 1, 2, 2, 1, 0];

  // Variante aus dem Zustand (nach Antippen) oder aus der id (03 §1.7: nie aus dem Zufall beim Zeichnen)
  function idHash(o) {
    const s = o && o.id;
    let h = 7;
    if (typeof s === 'string') for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return h < 0 ? -h : h;
  }
  function variante(s, o, n) {
    const v = s && s.variant;
    return typeof v === 'number' && v >= 0 ? Math.floor(v) % n : idHash(o) % n;
  }
  function weiter(o, n) { o.state.variant = (variante(o.state, o, n) + 1) % n; }
  const sfx = (n, opts) => PS.Sim.sfx(n, opts);
  // HD: Frame eines frameTags zur Spielzeit (ohne PS.Sprites der erste Frame)
  const anim = (tag, S) => (PS.Sprites ? PS.Sprites.anim(tag, S && S.time ? S.time : 0) : tag + '.0');
  const glowKette = (o, S) => (o.state.on ? anim(K('lichterkette.schein'), S) : '');
  const glowLaterne = (o) => (o.state.on ? K('laterne.schein') : '');
  const puff = (S, o, kind, x, y, n, opts) => PS.Sim.puff(S, o.loc || home(), kind, x, y, n, opts);
  const boden = (o) => PS.Loc.of(o).floorY(o.level);

  const types = {
    // Teppich: flach auf dem Boden, hinter allem; Antippen: nächste Farbe
    [K('teppich')]: {
      w: 30, h: 5, movable: true, layer: PS.LAYER.BACK, place: 'innen', state: { variant: -1 }, persist: ['variant'],
      tags: ['teppich', 'deko'], catalog: { group: 'deko', order: 60, price: 3 },
      sprite(o) { return K('teppich.v') + variante(o.state, o, 4); },
      draw(x, y, w, h, s, S, o) {
        const T = TEPPICH[variante(s, o, 4)];
        R(x + 1, y + 1, w - 2, 4, C.ink);
        R(x + 2, y + 2, w - 4, 2, T[0]);
        R(x + 2, y + 2, w - 4, 1, T[2]);
        for (let i = x + 5; i < x + w - 6; i += 6) R(i, y + 3, 3, 1, T[1]);
        R(x, y + 2, 1, 1, T[2]); R(x, y + 4, 1, 1, T[2]); R(x + w - 1, y + 2, 1, 1, T[2]); R(x + w - 1, y + 4, 1, 1, T[2]);
      },
      hit(o, x, y, r) { return x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.y - 9 && y <= r.y + r.h + 3; },
      tap(S, o, r) {
        weiter(o, 4);
        o.state.wiggle = 0.6;
        sfx('pop', { volume: 0.6 });
        puff(S, o, 'sparkle', r.cx, r.y, 4, { spread: 10, vy: -10, life: 0.8 });
      },
    },

    // Sitzsack: plumpst beim Antippen zusammen; Kinder lümmeln darauf
    [K('sitzsack')]: {
      w: 16, h: 11, movable: true, layer: PS.LAYER.FURN, place: 'innen', state: { variant: -1 }, persist: ['variant'],
      tags: ['sitzsack', 'sitzen', 'deko'], catalog: { group: 'spielen', order: 90, price: 4 },
      sprite(o) { return K('sitzsack.v') + variante(o.state, o, 4) + (o.state.wiggle > 0.3 ? '.platt' : ''); },
      draw(x, y, w, h, s, S, o) {
        const T = SACK[variante(s, o, 4)], t = s.wiggle > 0.3 ? 1 : 0;
        R(x + 4, y + 1 + t, 8, 1, C.ink); R(x + 2, y + 2 + t, 12, 1, C.ink);
        R(x + 1, y + 3 + t, 14, 7 - t, C.ink); R(x, y + 5 + t, 16, 5 - t, C.ink); R(x + 1, y + 10, 14, 1, C.ink);
        R(x + 4, y + 2 + t, 8, 1, T[2]);
        R(x + 2, y + 3 + t, 12, 6 - t, T[0]); R(x + 1, y + 5 + t, 14, 4 - t, T[0]);
        R(x + 2, y + 9, 12, 1, T[1]); R(x + 4, y + 4 + t, 3, 1, T[2]); R(x + 10, y + 3 + t, 1, 3, T[1]);
      },
      tap(S, o, r) {
        o.state.wiggle = 1;
        sfx(SQUISH);
        puff(S, o, 'star', r.cx, r.y, 1, { vy: -16, life: 1 });
      },
      use: { ads: { fun: 6, energy: 3 }, dur: 7, pose: 'sit', slots: [8], sitY: 5, sfx: SQUISH },
    },

    // Sessel: gemütlich ausruhen
    [K('sessel')]: {
      w: 18, h: 18, movable: true, layer: PS.LAYER.FURN, place: 'innen', state: { variant: -1 }, persist: ['variant'],
      tags: ['sessel', 'sitzen'], catalog: { group: 'spielen', order: 95, price: 6 },
      sprite(o) { return K('sessel.v') + variante(o.state, o, 3); },
      draw(x, y, w, h, s, S, o) {
        const T = SESSEL[variante(s, o, 3)];
        R(x + 2, y, w - 4, 11, C.ink); R(x + 3, y + 1, w - 6, 9, T[0]); R(x + 3, y + 1, w - 6, 1, T[2]);
        R(x + 6, y + 5, 1, 1, T[1]); R(x + 11, y + 5, 1, 1, T[1]);
        R(x + 2, y + 9, w - 4, 6, C.ink); R(x + 3, y + 10, w - 6, 3, T[2]); R(x + 3, y + 13, w - 6, 1, T[1]);
        R(x, y + 6, 5, 10, C.ink); R(x + 1, y + 7, 3, 8, T[0]); R(x + 1, y + 7, 3, 1, T[2]);
        R(x + w - 5, y + 6, 5, 10, C.ink); R(x + w - 4, y + 7, 3, 8, T[0]); R(x + w - 4, y + 7, 3, 1, T[2]); R(x + w - 2, y + 8, 1, 7, T[1]);
        R(x + 1, y + 16, 2, 2, C.woodDark); R(x + w - 3, y + 16, 2, 2, C.woodDark);
      },
      tap: 'wiggle',
      use: { ads: { energy: 5, fun: 3 }, dur: 8, pose: 'sit', slots: [9], sitY: 9 },
    },

    // Kommode: Antippen zieht eine Schublade auf, Socken schauen heraus
    [K('kommode')]: {
      w: 22, h: 18, movable: true, layer: PS.LAYER.FURN, place: 'innen',
      tags: ['kommode', 'schlafen'], catalog: { group: 'schlafen', order: 40, price: 5 },
      sprite(o) { return o.state.open > 0 ? K('kommode.offen') : K('kommode.zu'); },
      spriteStates: ['zu', 'offen'],
      draw(x, y, w, h, s) {
        R(x, y + 2, w, h - 4, C.ink); R(x + 1, y + 3, w - 2, h - 6, C.wood);
        R(x, y, w, 3, C.ink); R(x + 1, y + 1, w - 2, 1, C.woodLight);
        for (let i = 0; i < 3; i++) {
          const dy = y + 4 + i * 4;
          R(x + 2, dy, w - 4, 3, C.woodDark); R(x + 3, dy, w - 6, 2, C.woodLight); R(x + 10, dy + 1, 2, 1, C.ink);
        }
        if (s.open > 0) {
          const dy = y + 8;
          R(x + 1, dy - 1, w - 2, 5, C.ink); R(x + 2, dy, w - 4, 3, C.woodLight); R(x + 2, dy + 2, w - 4, 1, C.woodDark);
          R(x + 4, dy - 2, 3, 2, C.red); R(x + 8, dy - 3, 2, 3, C.blue); R(x + 12, dy - 2, 4, 2, C.yellow); R(x + 17, dy - 2, 2, 2, C.pink);
        }
        R(x + 1, y + h - 2, 2, 2, C.ink); R(x + w - 3, y + h - 2, 2, 2, C.ink);
      },
      tap(S, o, r) {
        o.state.open = 1.6;
        sfx('door', { volume: 0.7 });
        puff(S, o, 'toy', r.cx, r.y + 6, 2, { vy: -40, g: 140, life: 1.2, floor: boden(o) - 1, spread: 4 });
      },
    },

    // Lichterkette an der Wand: Antippen schaltet sie an; leuchtet nachts, Birnchen blinken langsam (1 Hz)
    [KETTE]: {
      w: 30, h: 6, wall: 46, movable: true, place: 'innen', persist: ['on'],
      tags: ['lichterkette', 'licht', 'deko', 'wand'], catalog: { group: 'deko', order: 70, price: 5 },
      // Birnchen blinken 1 Hz: Tag lichterkette.an (4 × 250 ms) = floor(2·t + i/2) % 2 der alten draw
      sprite(o, S) { return o.state.on ? anim(K('lichterkette.an'), S) : K('lichterkette.aus'); },
      spriteStates: ['aus'],
      glowSprite: glowKette,
      draw(x, y, w, h, s, S) {
        R(x, y, 1, 2, C.inkSoft); R(x + w - 1, y, 1, 2, C.inkSoft);
        for (let i = 0; i < 6; i++) R(x + i * 5, y + SAG[i], 5, 1, C.inkSoft);
        const t = S && S.time ? S.time : 0;
        for (let i = 0; i < 6; i++) {
          const bx = x + 2 + i * 5, by = y + SAG[i] + 1, k = i % 4;
          R(bx, by, 2, 3, s.on ? (Math.floor(t * 2 + i * 0.5) % 2 ? BIRNE_HELL[k] : BIRNE[k]) : BIRNE_AUS[k]);
        }
      },
      tap(S, o, r) {
        o.state.on = !o.state.on;
        sfx(o.state.on ? CHIME : 'lamp');
        if (o.state.on) puff(S, o, 'sparkle', r.cx, r.y + 3, 5, { spread: 12, vy: -6, life: 0.8 });
      },
    },

    // Wandbild: Antippen zeigt das nächste Bild (Sonne, Haus, Katze, Blume, Regenbogen)
    [K('wandbild')]: {
      w: 16, h: 13, wall: 30, movable: true, place: 'innen', state: { variant: -1 }, persist: ['variant'],
      tags: ['bild', 'deko', 'wand'], catalog: { group: 'deko', order: 80, price: 2 },
      sprite(o) { return K('wandbild.v') + variante(o.state, o, 5); },
      draw(x, y, w, h, s, S, o) {
        R(x, y, w, h, C.woodDark); R(x + 1, y + 1, w - 2, h - 2, C.wood); R(x + 1, y + 1, w - 2, 1, C.woodLight);
        const ix = x + 2, iy = y + 2;
        R(ix, iy, 12, 9, BILD_HG);
        switch (variante(s, o, 5)) {
          case 0:
            R(ix, iy + 6, 12, 3, C.grass); R(ix + 2, iy + 5, 5, 1, C.grass); R(ix + 8, iy + 1, 3, 3, C.yellow); R(ix + 9, iy, 1, 1, C.yellow);
            break;
          case 1:
            R(ix, iy + 8, 12, 1, C.grass); R(ix + 3, iy + 4, 6, 4, C.wallOut); R(ix + 2, iy + 3, 8, 1, C.roof);
            R(ix + 3, iy + 2, 6, 1, C.roof); R(ix + 5, iy + 1, 2, 1, C.roof); R(ix + 5, iy + 5, 2, 3, C.woodDark);
            break;
          case 2:
            R(ix, iy + 8, 12, 1, C.green); R(ix + 2, iy + 5, 6, 3, C.orange); R(ix + 7, iy + 3, 3, 3, C.orange);
            R(ix + 7, iy + 2, 1, 1, C.orange); R(ix + 9, iy + 2, 1, 1, C.orange); R(ix + 8, iy + 4, 1, 1, C.ink); R(ix + 1, iy + 3, 1, 3, C.orange);
            break;
          case 3:
            R(ix + 5, iy + 4, 1, 5, C.green); R(ix + 6, iy + 6, 2, 1, C.green); R(ix + 4, iy + 1, 3, 3, C.pink); R(ix + 5, iy + 2, 1, 1, C.yellow);
            break;
          default:
            R(ix + 1, iy + 2, 10, 1, C.red); R(ix + 1, iy + 3, 1, 5, C.red); R(ix + 10, iy + 3, 1, 5, C.red);
            R(ix + 2, iy + 3, 8, 1, C.yellow); R(ix + 2, iy + 4, 1, 4, C.yellow); R(ix + 9, iy + 4, 1, 4, C.yellow);
            R(ix + 3, iy + 4, 6, 1, C.blue); R(ix + 3, iy + 5, 1, 3, C.blue); R(ix + 8, iy + 5, 1, 3, C.blue);
        }
      },
      tap(S, o, r) {
        weiter(o, 5);
        o.state.wiggle = 0.6;
        sfx('paint', { volume: 0.7 });
        puff(S, o, 'paint', r.cx, r.y + r.h, 3, { spread: 4, vy: -10, g: 120, life: 0.9, floor: boden(o) - 1 });
      },
    },

    // Blumenvase: Antippen bringt andere Blumen
    [K('vase')]: {
      w: 10, h: 14, movable: true, place: 'innen', state: { variant: -1 }, persist: ['variant'],
      tags: ['vase', 'blumen', 'pflanze', 'deko'], catalog: { group: 'deko', order: 65, price: 2 },
      sprite(o) { return K('vase.v') + variante(o.state, o, 3); },
      draw(x, y, w, h, s, S, o) {
        const B = BLUETEN[variante(s, o, 3)];
        R(x + 3, y + 3, 1, 5, C.green); R(x + 5, y + 2, 1, 6, C.green); R(x + 7, y + 4, 1, 4, C.green);
        R(x + 2, y + 1, 3, 2, B[0]); R(x + 4, y, 3, 2, B[1]); R(x + 6, y + 2, 3, 2, B[0]); R(x + 5, y + 1, 1, 1, C.yellow);
        R(x + 3, y + 6, 4, 2, C.ink); R(x + 1, y + 7, 8, 7, C.ink);
        R(x + 2, y + 8, 6, 5, VASE[0]); R(x + 2, y + 8, 1, 4, VASE[2]); R(x + 6, y + 9, 1, 4, VASE[1]);
      },
      tap(S, o, r) {
        weiter(o, 3);
        o.state.wiggle = 1;
        sfx('pop');
        puff(S, o, 'flower', r.cx, r.y, 3, { spread: 5, vy: -18 });
      },
    },

    // Hängepflanze an der Decke: schaukelt beim Antippen, ein Blatt segelt herunter
    [K('haengepflanze')]: {
      w: 12, h: 14, ceiling: true, movable: true, place: 'innen',
      tags: ['pflanze', 'deko'], catalog: { group: 'deko', order: 75, price: 3 },
      sprite: K('haengepflanze'),             // Schaukeln = Kern-wiggle
      draw(x, y) {
        R(x + 5, y, 1, 3, C.woodDark); R(x + 3, y + 2, 6, 1, C.woodDark);
        R(x + 2, y + 3, 8, 5, C.ink); R(x + 3, y + 4, 6, 3, TOPF[0]); R(x + 3, y + 4, 6, 1, TOPF[2]);
        R(x + 1, y + 5, 2, 5, C.green); R(x + 9, y + 5, 2, 6, C.green); R(x + 1, y + 9, 1, 4, C.grassDark);
        R(x + 10, y + 10, 1, 4, C.grassDark); R(x + 5, y + 7, 2, 4, C.green); R(x + 6, y + 10, 1, 3, C.grassDark);
        R(x + 3, y + 2, 2, 1, C.grassLight); R(x + 7, y + 2, 2, 1, C.grassLight);
      },
      tap(S, o, r) {
        o.state.wiggle = 1.5;
        sfx('leaves', { volume: 0.7 });
        puff(S, o, 'leaf', r.cx, r.y + r.h, 3, { spread: 6, vy: 4, g: 10, life: 2.2 });
      },
    },

    // Wandregal mit Büchern, Ball und Pflänzchen: alles hüpft beim Antippen
    [K('wandregal')]: {
      w: 24, h: 10, wall: 36, movable: true, place: 'innen',
      tags: ['regal', 'buecher', 'deko', 'wand'], catalog: { group: 'deko', order: 85, price: 3 },
      // Hüpfen: Tag wandregal.huepfen (2 × 125 ms) = floor(t·8) % 2 der alten draw
      sprite(o, S) { return o.state.wiggle > 0 ? anim(K('wandregal.huepfen'), S) : K('wandregal'); },
      draw(x, y, w, h, s, S) {
        const hop = s.wiggle > 0 && S ? Math.floor(S.time * 8) % 2 : 0;
        R(x + 2, y + 1 - hop, 2, 6 + hop, C.red); R(x + 4, y + 2, 2, 5, C.blue); R(x + 6, y + 1 - hop, 2, 6 + hop, C.green);
        R(x + 8, y + 3, 2, 4, C.yellow); R(x + 2, y + 2 - hop, 2, 1, U.mix(C.red, C.white, 0.4));
        R(x + 12, y + 4 - hop, 3, 3, C.orange); R(x + 12, y + 4 - hop, 1, 1, C.white);
        R(x + 18, y + 4, 4, 3, TOPF[0]); R(x + 19, y + 1 - hop, 2, 3, C.green); R(x + 18, y + 2 - hop, 1, 1, C.grassLight);
        R(x, y + 7, w, 3, C.ink); R(x + 1, y + 8, w - 2, 1, C.wood); R(x + 1, y + 7, w - 2, 1, C.woodLight);
      },
      tap(S, o, r) {
        o.state.wiggle = 1.2;
        sfx('toys', { volume: 0.6 });
        puff(S, o, 'star', r.cx, r.y, 1, { vy: -14, life: 1 });
      },
    },

    // Gartenbank: draußen ausruhen, zu zweit
    [K('gartenbank')]: {
      w: 28, h: 13, movable: true, layer: PS.LAYER.FURN, place: 'aussen',
      tags: ['bank', 'sitzen', 'garten'], catalog: { group: 'draussen', order: 60, price: 5 },
      sprite: K('gartenbank'),
      draw(x, y, w) {
        R(x + 1, y, w - 2, 4, C.ink); R(x + 2, y + 1, w - 4, 2, BANK[0]); R(x + 2, y + 1, w - 4, 1, BANK[2]);
        R(x + 3, y + 4, 2, 2, C.woodDark); R(x + w - 5, y + 4, 2, 2, C.woodDark);
        R(x, y + 6, w, 4, C.ink); R(x + 1, y + 7, w - 2, 2, BANK[0]); R(x + 1, y + 7, w - 2, 1, BANK[2]); R(x + 1, y + 8, w - 2, 1, BANK[1]);
        R(x + 2, y + 10, 2, 3, C.woodDark); R(x + w - 4, y + 10, 2, 3, C.woodDark);
      },
      tap: 'wiggle',
      use: { ads: { energy: 4, fun: 3 }, dur: 8, pose: 'sit', slots: [8, 20], sitY: 7 },
    },

    // Gartenzwerg: hüpft beim Antippen, Blümchen fliegen
    [K('gartenzwerg')]: {
      w: 10, h: 14, movable: true, place: 'aussen',
      tags: ['zwerg', 'garten', 'deko'], catalog: { group: 'draussen', order: 70, price: 2 },
      // Hüpfen: Tag gartenzwerg.huepfen (2 × 167 ms, Anker-Slice: ragt 1 px nach oben) = floor(t·6) % 2
      sprite(o, S) { return o.state.wiggle > 0 ? anim(K('gartenzwerg.huepfen'), S) : K('gartenzwerg'); },
      draw(x, y, w, h, s, S) {
        const j = s.wiggle > 0 && S ? Math.floor(S.time * 6) % 2 : 0, yy = y - j;
        R(x + 4, yy, 2, 2, C.red); R(x + 3, yy + 2, 4, 2, C.red); R(x + 2, yy + 4, 6, 1, ZIPFEL);
        R(x + 3, yy + 5, 4, 2, HAUT); R(x + 3, yy + 5, 1, 1, C.ink); R(x + 6, yy + 5, 1, 1, C.ink); R(x + 4, yy + 6, 2, 1, C.cheek);
        R(x + 2, yy + 8, 6, 4, C.blue); R(x + 3, yy + 7, 4, 3, C.white); R(x + 4, yy + 10, 2, 1, C.white);
        R(x + 2, yy + 11, 6, 1, C.woodDark); R(x + 1, yy + 8, 1, 3, HAUT); R(x + 8, yy + 8, 1, 3, HAUT);
        R(x + 2, y + 12, 6, 1, C.blue); R(x + 1, y + 13, 3, 1, C.ink); R(x + 6, y + 13, 3, 1, C.ink);
      },
      tap(S, o, r) {
        o.state.wiggle = 1.4;
        sfx('pop', { pitch: 1.4, volume: 0.8 });
        puff(S, o, 'flower', r.cx, r.y, 2, { spread: 4, vy: -20 });
      },
    },

    // Laterne: Antippen macht Licht; leuchtet nachts warm
    [LATERNE]: {
      w: 10, h: 26, movable: true, place: 'aussen', persist: ['on'],
      tags: ['laterne', 'licht', 'garten'], catalog: { group: 'draussen', order: 80, price: 4 },
      sprite(o, S, night) { return o.state.on ? K('laterne.an') : night ? K('laterne.aus.nacht') : K('laterne.aus'); },
      spriteStates: ['aus', 'an'],
      glowSprite: glowLaterne,
      draw(x, y, w, h, s, S, o, night) {
        R(x + 2, y, 6, 2, C.greyDark); R(x + 4, y, 2, 1, C.grey);
        R(x + 1, y + 2, 8, 8, C.ink);
        R(x + 2, y + 3, 6, 6, s.on ? LICHT_W : night ? C.glassNight : C.glass);
        if (s.on) R(x + 4, y + 4, 2, 4, LICHT); else R(x + 2, y + 3, 2, 1, C.white);
        R(x + 2, y + 10, 6, 1, C.greyDark);
        R(x + 4, y + 11, 2, h - 13, C.greyDark); R(x + 4, y + 11, 1, h - 13, C.grey);
        R(x + 2, y + h - 2, 6, 2, C.ink); R(x + 3, y + h - 2, 4, 1, C.greyDark);
      },
      tap(S, o, r) {
        o.state.on = !o.state.on;
        sfx('lamp');
        if (o.state.on) puff(S, o, 'sparkle', r.cx, r.y + 5, 3, { spread: 4, vy: -8, life: 0.7 });
      },
    },
  };

  // Nachts leuchten Lichterkette und Laterne über dem Nachtschleier (03 §1.8: Selbstleuchtendes).
  // HD: Das Leucht-Bild (glowSprite) zeichnet der Kern im Glanz-Durchgang; hier nur noch der Rückfall ohne Bild.
  const hatSchein = (o, S) => {
    const Sp = PS.Sprites, n = o.type === KETTE ? glowKette(o, S) : glowLaterne(o);
    return !!Sp && !!n && Sp.drawable(n);
  };
  function leuchten(A2, S, view) {
    if (!view.night) return;
    const g = A.g(), objs = S.objects, loc = view.loc || home();
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i];
      if (!o.state.on || o.held || (o.loc || home()) !== loc || (o.type !== KETTE && o.type !== LATERNE)) continue;
      if (hatSchein(o, S)) continue;
      const r = PS.Loc.of(o).objRect(o), x = Math.round(r.x), y = Math.round(r.y);
      if (o.type === KETTE) {
        for (let k = 0; k < 6; k++) {
          const bx = x + 2 + k * 5, by = y + SAG[k] + 1;
          g.globalAlpha = 0.3;
          R(bx - 1, by - 1, 4, 5, BIRNE_HELL[k % 4]);
          g.globalAlpha = 1;
          R(bx, by, 2, 3, Math.floor(S.time * 2 + k * 0.5) % 2 ? BIRNE_HELL[k % 4] : BIRNE[k % 4]);
        }
      } else {
        g.globalAlpha = 0.12;
        R(x - 4, y - 1, 18, 15, LICHT); R(x - 6, y + r.h - 2, 22, 2, LICHT);
        g.globalAlpha = 0.2;
        R(x - 1, y + 1, 12, 11, LICHT);
        g.globalAlpha = 1;
        R(x + 2, y + 3, 6, 6, LICHT_W); R(x + 4, y + 4, 2, 4, LICHT);
      }
    }
    g.globalAlpha = 1;
  }

  const sounds = {
    // Sitzsack: weiches Plumpsen
    [SQUISH](A2, c, d, t, p, v) {
      A2.N(c, d, t, { ft: 'lowpass', f: 600 * p, f2: 250 * p, gl: 0.2, a: 0.01, r: 0.22, v: 0.5 * v });
      return A2.T(c, d, t, { w: 'triangle', f: 180 * p, f2: 120 * p, gl: 0.15, a: 0.005, r: 0.16, v: 0.35 * v });
    },
    // Lichterkette an: drei kleine Glöckchen
    [CHIME](A2, c, d, t, p, v) {
      const fs = [1319, 1760, 2093];
      let end = t;
      for (let i = 0; i < fs.length; i++) end = A2.T(c, d, t + i * 0.07, { f: fs[i] * p, a: 0.003, r: 0.3, v: 0.16 * v });
      return end;
    },
  };

  PS.Packs.addTo(ID, {
    types, sounds,
    render: [{ id: K('leuchten'), z: PS.Z.NIGHT + 2, loc: null, draw: leuchten }],
  });
})(globalThis.PS = globalThis.PS || {});
