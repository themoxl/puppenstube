// Pack grosseltern, Teil 2: Dinge im Omahaus (Objekttypen mit Zeichnen, Antippen, Benutzen), Hand-Dinge
// (Schal, Kuchen, Kuchenstück, Apfel, Bratapfel, Keks), Posen, Schal am Hals (charLayers), Brille und Dutt
// (looks), Partikel und Symbole. Registriert über PS.Packs.addTo; gemeinsame Helfer aus api (00-pack.js).
// Stil: Farben aus PS.C bzw. gemischt (einmal berechnet), Umriss über box(), Licht von oben links,
// jedes Ding unter 60 Rechtecken. Zeichnen ruft nie den Zufall auf.
// HD (plan/04 §5.4, H2 Teil 2): Jeder Typ hat sprite (Frame aus art/grosseltern.json je Zustand; Wippen, Pendel
// und Schaukeln wählen den Frame aus derselben Formel wie draw). Code-Teil als overlay: Stundenzeiger der
// Vogeluhr (Frame .zeiger.<n>). Den Apfelbaum färbt der Kern nach den Themenfarben um (spriteTheme, Laub und Gras).
// draw bleibt als Rückfall bis H3. Partikel und Pose-Overlays zeichnen ihre Frames über A.spr (Rückfall: Rechtecke),
// Hand-Dinge haben sprite (item.<name>). Figurenteile aus dem Blatt: Brille (fig.zub.<k>.…) und Dutt
// (fig.haar.<k>.….vorn) nimmt der Kern selbst (Pivot = Kopfmitte oben), den Schal am Hals charLayers.sprite
// (fig.hals.<b>.….v<farbe>, Pivot = (F.x, F.bodyTop)); die Code-Fassungen (looks, charLayers.draw) bleiben Rückfall.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'grosseltern';
  const G = PS.Packs.def(ID).api;          // Helfer aus 00-pack.js (dasselbe Objekt wie die öffentliche api)
  const NM = G.NAMEN;
  const N = (k) => ID + ':' + k;
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const puff = (S, loc, kind, x, y, n, opts) => PS.Sim.puff(S, loc, kind, x, y, n, opts);
  const locOf = (e) => (e && e.loc) || PS.Loc.home;
  const bodenY = (o) => PS.Loc.of(o).floorY(o.level);

  // Töne (20-ort.js registriert sie), Posen, Partikel
  const ROCK = N('grand_rocking'), KNIT = N('grand_knit'), BIRD = N('grand_clock_bird'), CARD = N('grand_card');
  const P_WIPPEN = N('wippen'), P_STRICKEN = N('stricken'), P_OFENBANK = N('ofenbank'), P_DOESEN = N('doesen');
  const P_MEMORY = N('memory'), P_PFLUECKEN = N('pfluecken'), P_ANZIEHEN = N('anziehen');
  const KNAEUEL = N('knaeuel'), KEKS_P = N('keks'), MUENZE_P = N('muenze'), BILD_P = N('bild');

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt)
  const mix = U.mix;
  const WOOD = C.wood, WOOD_D = C.woodDark, WOOD_L = C.woodLight;
  const KISSEN = '#e98a7a', KISSEN_L = mix(KISSEN, C.white, 0.35);
  const KACHEL = mix(C.green, C.teal, 0.35), KACHEL_D = mix(KACHEL, C.ink, 0.3), KACHEL_L = mix(KACHEL, C.white, 0.35);
  const GLUT_L = mix(C.orange, C.white, 0.45);   // warme Kachel-Lichter, wenn der Ofen glimmt
  const EISEN = C.greyDark, EISEN_D = mix(C.greyDark, C.ink, 0.35), STEIN = C.stone, STEIN_D = mix(C.stone, C.ink, 0.25);
  const GLAS = mix(C.glass, C.white, 0.35), GLAS_D = mix(C.glass, C.ink, 0.12);
  const KEKS = '#d9a05b', KEKS_D = mix(KEKS, C.ink, 0.3);
  const APFEL = [C.red, mix(C.red, C.brown, 0.35), mix(C.red, C.brown, 0.65)];
  const APFEL_L = mix(C.red, C.white, 0.4);
  const WOLLE = [C.red, C.blue, C.yellow, C.purple];
  const WOLLE_L = WOLLE.map((c) => mix(c, C.white, 0.4));
  const STOFF = [C.red, '#fff3d6', C.blue];
  const STOFF_D = mix(C.red, C.ink, 0.3), SEIL = '#e8dcc0';
  const PATCH = [C.pink, C.yellow, C.teal, C.purple];
  const KUCHEN = '#e9c48e', GUSS = '#ffd6e0', SAHNE = '#fff3e6';
  const ZWERG_HAUT = '#f6d0b1';
  const SCHIRM = '#f2c6a0', SCHIRM_D = mix(SCHIRM, C.ink, 0.25), SCHIRM_AN = '#fff3b0';
  const LICHT = '#fff3b0';
  const PORZELLAN = '#ffffff';
  const PATCH_D = mix(C.purple, C.ink, 0.3);

  // Laub, Stamm und Boden über Themenfarben (Jahreszeiten-Pack), sonst Standard
  const laub = () => A.theme('laub', C.green);
  const laubD = () => A.theme('laubDunkel', C.grassDark);
  const laubH = () => A.theme('laubHell', C.grassLight);

  // Wird das Objekt gerade benutzt? (ohne Allokation)
  function besetzt(o) {
    const occ = o.occ;
    if (!occ) return 0;
    let n = 0;
    for (let i = 0; i < occ.length; i++) if (occ[i]) n++;
    return n;
  }
  const findChar = (S, id) => (id ? PS.Sim.findChar(S, id) || null : null);

  // ---------------------------------------------------------------------------
  // HD-Bilder: Frame-Wahl je Zustand (Namen nach art-src/grosseltern.mjs). Die Phasen der Animationen
  // .<zustand>.0-3 sind 0, +1, 0, -1; der Ausschlag k aus derselben Formel wie in draw wählt den Frame,
  // bei k = 0 die Richtung (Kosinus): aufwärts .0, abwärts .2.
  const phase = (k, a) => (k > 0 ? 1 : k < 0 ? 3 : Math.cos(a) >= 0 ? 0 : 2);
  const zahl = (v) => (typeof v === 'number' && isFinite(v) ? v : 0);
  const time = (S) => zahl(S && S.time);
  /** Sprite-Partikel (Pivot = Partikelpunkt, Halbpixel); false = kein Bild (Rückfall Rechtecke) */
  const sprP = (A2, name, p) => !!A2.spr && A2.spr(name, Math.round(zahl(p.x) * 2) / 2, Math.round(zahl(p.y) * 2) / 2);

  // ---------------------------------------------------------------------------
  // Sonderregeln, die auch Aktionen in 00-pack.js brauchen
  function keksdoseFuellen(S, o) {
    o.state.v = 1;
    o.state.wiggle = 1;
    const r = PS.Loc.of(o).objRect(o);
    puff(S, locOf(o), 'sparkle', r.x + r.w / 2, r.y, 6, { spread: 5 });
    puff(S, locOf(o), 'steam', r.x + r.w / 2, r.y - 2, 2, { vy: -12, life: 1.2 });
    sfx('sparkle');
  }
  function bratapfelNehmen(S, o, c) {
    o.state.bake = 0;
    const loc = locOf(o), y = bodenY(o) - 20;
    puff(S, loc, 'steam', o.x + 7, y, 3, { vy: -14, life: 1.4, spread: 3 });
    sfx('pop', { pitch: 0.9 });
    G.daten(S);
    const gegeben = c && !c.item && PS.Sim.give(S, c, NM.bratapfel);
    if (!gegeben) puff(S, loc, 'apple', o.x + 7, y, 1, { vy: -40, g: 200, life: 1.6, floor: bodenY(o) - 1 });
    return !!gegeben;
  }
  function stricken(S, c, o) {
    const s = o.state;
    s.v = Math.min(1, (s.v || 0) + 0.34);
    puff(S, locOf(o), 'star', c.x, c.y - 18, 1, { vy: -14 });
    if (s.v < 0.99) return false;
    s.v = 0;
    const d = G.daten(S);
    const farbe = d.schals % WOLLE.length;
    d.schals++;
    puff(S, locOf(c), 'sparkle', c.x, c.y - 16, 8, { spread: 7, color: WOLLE[farbe] });
    sfx('sparkle');
    PS.Sim.say(c, 'excited', 2);
    PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
    // Der fertige Schal ist ein Geschenk: in die Hand (zum Verschenken), sonst gleich selbst umlegen
    if (!c.item && PS.Sim.give(S, c, NM.schal, { data: { f: farbe } })) return true;
    G.schalUmlegen(S, c, farbe);
    return true;
  }
  // Katze (oder ein anderes Tier) in der Nähe springt auf den Schoß
  function katzeAufSchoss(S, c, o) {
    const pets = PS.Pets.list(S) || [];
    for (let i = 0; i < pets.length; i++) {
      const p = pets[i];
      if (locOf(p) !== locOf(o) || p.level !== o.level || Math.abs(p.x - (o.x + 8)) > 48) continue;
      if (p.mode !== 'sit' && p.mode !== 'sleep' && p.mode !== 'walk') continue;
      if (PS.Sim.attach(S, p, c, { dx: 0, dy: -9 })) {
        c._schossTier = p.id;
        sfx('purr');
        puff(S, locOf(c), 'heart', c.x, c.y - 20, 2, { vy: -12 });
      }
      return;
    }
  }
  function schossFrei(S, c) {
    if (!c._schossTier) return;
    const p = PS.Pets.find(S, c._schossTier);
    if (p) PS.Sim.detach(S, p);
    c._schossTier = null;
  }

  // ---------------------------------------------------------------------------
  // Objekttypen (02 §4.2). draw(x, y, w, h, s, S, o, night)
  const types = {};

  // Schaukelstuhl 16×20: Holz mit Kissen; wippt
  types[NM.schaukelstuhl] = {
    w: 16, h: 20, movable: true, layer: PS.LAYER.FURN, place: 'innen',
    tags: ['sitzen', 'stuhl', 'schaukelstuhl'], state: { v: 0 },
    catalog: { group: 'deko', order: 60, price: 6 },
    sprite(o, S) {
      const v = zahl(o.state.v);
      return v > 0.05 ? NM.schaukelstuhl + '.wippen.' + phase(Math.round(Math.sin(time(S) * 5) * Math.min(1, v)), time(S) * 5) : NM.schaukelstuhl;
    },
    draw(x, y, w, h, s, S) {
      const k = s.v > 0.05 ? Math.round(Math.sin(S.time * 5) * Math.min(1, s.v)) : 0;
      // Lehne mit Sprossen (wippt mit)
      R(x + 3, y - 1 + k, 10, 1, WOOD_D);
      box(x + 2, y + k, 12, 12 - k, WOOD);
      R(x + 3, y + 1 + k, 10, 1, WOOD_L);
      R(x + 5, y + 2 + k, 1, 9 - k, WOOD_D); R(x + 8, y + 2 + k, 1, 9 - k, WOOD_D); R(x + 11, y + 2 + k, 1, 9 - k, WOOD_D);
      R(x + 6, y + 4 + k, 4, 4, KISSEN); P(x + 6, y + 4 + k, KISSEN_L);
      // Armlehnen
      R(x, y + 8, 3, 1, WOOD_L); R(x, y + 9, 2, 5, WOOD_D);
      R(x + 13, y + 8, 3, 1, WOOD_L); R(x + 14, y + 9, 2, 5, WOOD_D);
      // Sitz mit Kissen
      box(x + 1, y + 11, 14, 4, WOOD);
      R(x + 2, y + 10, 12, 2, KISSEN); R(x + 3, y + 10, 10, 1, KISSEN_L);
      // Beine und Kufen (die Enden heben sich beim Wippen)
      R(x + 2, y + 15, 2, 3, WOOD_D); R(x + 12, y + 15, 2, 3, WOOD_D);
      R(x + 1, y + 18, 14, 2, WOOD_D);
      R(x - 1, y + 17 - (k < 0 ? 1 : 0), 2, 1, WOOD_D); R(x + 15, y + 17 - (k > 0 ? 1 : 0), 2, 1, WOOD_D);
    },
    tick(S, o, dt) {
      const s = o.state;
      if (besetzt(o)) { if (s.v < 0.6) s.v = 0.6; } else if (s.v > 0) s.v = Math.max(0, s.v - dt * 0.4);
    },
    tap(S, o) { o.state.v = 1; sfx(ROCK); },
    use: {
      ads: { energy: 6, fun: 4 }, dur: 8, pose: P_WIPPEN, slots: [8], sitY: 9, prefer: ['senior'], sfx: ROCK,
      appeal(S, c) { return PS.Life.stage(c) === 'senior' ? 1.5 : 1; },
      start(S, c, o) { o.state.v = 1; katzeAufSchoss(S, c, o); },
      end(S, c) { schossFrei(S, c); },
    },
  };

  // Strickkorb 10×10: Korb mit Wolle; ein Knäuel rollt; stricken → Schal (Geschenk)
  types[NM.strickkorb] = {
    w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'innen',
    tags: ['basteln', 'wolle'], skill: 'basteln', state: { v: 0 }, persist: ['on', 'v'],
    catalog: { group: 'spielen', order: 60, price: 4 },
    sprite(o) {
      const len = Math.round(zahl(o.state.v) * 5);
      return len >= 3 ? NM.strickkorb + '.voll' : len > 0 ? NM.strickkorb + '.halb' : NM.strickkorb;
    },
    draw(x, y, w, h, s) {
      // Stricknadeln und Wollknäuel
      R(x + 6, y - 3, 1, 5, C.greyLight); R(x + 8, y - 2, 1, 4, C.greyLight);
      R(x + 1, y + 1, 4, 4, WOLLE[0]); P(x + 2, y + 1, WOLLE_L[0]);
      R(x + 4, y + 2, 4, 3, WOLLE[1]); P(x + 5, y + 2, WOLLE_L[1]);
      // Korb mit Flechtmuster
      box(x, y + 4, w, 6, WOOD);
      R(x + 1, y + 5, w - 2, 1, WOOD_L);
      R(x + 2, y + 7, 1, 2, WOOD_D); R(x + 5, y + 7, 1, 2, WOOD_D); R(x + 8, y + 7, 1, 2, WOOD_D);
      // angefangenes Strickstück hängt über den Rand (wächst)
      const len = Math.round((s.v || 0) * 5);
      if (len > 0) {
        R(x + w - 1, y + 4, 2, len + 1, WOLLE[2]);
        if (len > 2) R(x + w - 1, y + 6, 2, 1, WOLLE[0]);
      }
    },
    tap(S, o, r) {
      o.state.wiggle = 0.8;
      const i = U.randi(0, WOLLE.length - 1);
      puff(S, locOf(o), KNAEUEL, r.cx, r.y + 2, 1, { vx: U.chance(0.5) ? 34 : -34, vy: -30, g: 220, life: 1.8,
        floor: bodenY(o) - 1, color: WOLLE[i] });
      sfx(KNIT);
    },
    use: {
      ads: { fun: 8 }, dur: 7, pose: P_STRICKEN, slots: [-5], prefer: ['senior'], sfx: KNIT,
      stages: ['kind', 'teen', 'erwachsen', 'senior'],
      end(S, c, o, interrupted) { if (!interrupted) stricken(S, c, o); },
    },
  };

  // Keksdose 10×10: Glas mit Keksen; ein Keks fliegt; essen
  const KEKS_POS = [[2, 7], [5, 7], [3, 5], [6, 5], [4, 3]];
  types[NM.keksdose] = {
    w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'innen',
    tags: ['essen', 'keksdose'], state: { v: 1 }, persist: ['on', 'v'],
    catalog: { group: 'essen', order: 60 },
    sprite(o) {
      const v = zahl(o.state.v), n = v > 0 ? Math.ceil(Math.min(1, v) * 5 - 0.01) : 0;
      return NM.keksdose + (n >= 5 ? '' : n >= 3 ? '.halb' : n >= 1 ? '.wenig' : '.leer');
    },
    draw(x, y, w, h, s) {
      box(x + 1, y + 2, 8, 8, GLAS);
      R(x + 2, y + 3, 1, 5, PORZELLAN);
      const n = Math.ceil(Math.max(0, Math.min(1, s.v)) * 5 - 0.01);
      for (let i = 0; i < n; i++) { const p = KEKS_POS[i]; R(x + p[0], y + p[1], 2, 2, KEKS); P(x + p[0], y + p[1] + 1, KEKS_D); }
      R(x + 2, y + 9, 6, 1, GLAS_D);
      // Deckel mit Tupfen
      box(x, y, 10, 3, C.red);
      P(x + 3, y + 1, C.white); P(x + 6, y + 1, C.white);
      R(x + 4, y - 1, 2, 1, C.ink);
    },
    tap(S, o, r) {
      if (!(o.state.v > 0.05)) return keksdoseFuellen(S, o);
      o.state.wiggle = 1;
      puff(S, locOf(o), KEKS_P, r.cx, r.y, 1, { vx: U.rand(-24, 24), vy: -70, g: 260, life: 1.4, floor: bodenY(o) - 1 });
      sfx('pop', { pitch: 1.2 });
    },
    use: {
      ads: { hunger: 12, fun: 2 }, dur: 4, pose: 'eat', slots: [5], sfx: 'eat',
      stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
      appeal(S, c, o) { return o.state.v > 0.05 ? 1 : 0.05; },
      rateMod(S, c, o) { return o.state.v > 0.05 ? 1 : 0.3; },
      end(S, c, o) { o.state.v = Math.max(0, (o.state.v || 0) - 0.2); },
    },
  };

  // Vogeluhr 10×14 an der Wand (36): Häuschen mit Pendel; das Vögelchen ruft
  const ZEIGER = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
  types[NM.vogeluhr] = {
    w: 10, h: 14, wall: 36, movable: true, layer: PS.LAYER.WALL, place: 'innen',
    tags: ['uhr', 'wand', 'deko'],
    catalog: { group: 'deko', order: 61, price: 5 },
    sprite(o, S) {
      return NM.vogeluhr + (o.state.open > 0 ? '.offen.' : '.zu.') + phase(Math.round(Math.sin(time(S) * 3) * 1.4), time(S) * 3);
    },
    // Stundenzeiger (zwei Runden am Tag) als eigener Frame, Pivot = Uhrmitte (x + 5, y + 8)
    overlay(x, y, w, h, s, S) {
      const i = Math.floor(((zahl(S.clock) * 16) % 8 + 8) % 8);
      if (A.spr(NM.vogeluhr + '.zeiger.' + i, x + 5, y + 8)) return;
      const z = ZEIGER[i];
      P(x + 5, y + 8, C.ink); P(x + 5 + z[0], y + 8 + z[1], C.ink);
    },
    draw(x, y, w, h, s, S) {
      // Dach
      R(x + 4, y, 2, 1, WOOD_D); R(x + 2, y + 1, 6, 1, WOOD_D); R(x, y + 2, 10, 1, WOOD_D);
      // Häuschen
      box(x + 1, y + 3, 8, 8, WOOD);
      R(x + 2, y + 4, 6, 1, WOOD_L);
      // Türchen oder Vögelchen
      if (s.open > 0) {
        R(x + 3, y + 4, 4, 2, C.yellow); P(x + 7, y + 5, C.orange); P(x + 5, y + 4, C.ink);
      } else R(x + 4, y + 4, 2, 2, WOOD_D);
      // Zifferblatt ohne Ziffern; Stundenzeiger aus einer Tabelle (zwei Runden am Tag)
      R(x + 3, y + 6, 5, 4, C.white);
      const z = ZEIGER[Math.floor((((S.clock || 0) * 16) % 8 + 8) % 8)];
      P(x + 5, y + 8, C.ink); P(x + 5 + z[0], y + 8 + z[1], C.ink);
      // Pendel und Gewichte (Tannenzapfen)
      const px = Math.round(Math.sin(S.time * 3) * 1.4);
      P(x + 5, y + 11, WOOD_D); R(x + 4 + px, y + 12, 2, 2, C.yellow);
      R(x + 2, y + 11, 1, 3, C.brown); R(x + 8, y + 11, 1, 2, C.brown);
    },
    tap(S, o, r) {
      o.state.open = 1.5;
      sfx(BIRD);
      puff(S, locOf(o), 'note', r.cx, r.y, 1, { vy: -16 });
    },
  };

  // Kachelofen 20×34: grüne Kacheln, Ofenbank, Bratapfelröhre; geschlossen, ohne Flamme. Kacheln glimmen.
  const OFEN_W = 14;
  types[NM.kachelofen] = {
    w: 20, h: 34, movable: true, layer: PS.LAYER.TALL, place: 'innen',
    tags: ['ofen', 'waerme', 'sitzen', 'kachelofen'], state: { bake: 0 }, persist: ['on', 'v', 'bake'],
    sprite(o) {
      const s = o.state, b = zahl(s.bake);
      return NM.kachelofen + (s.on ? '.an' : '') + (b >= 1 ? '.fertig' : b > 0.5 ? '.halb' : '');
    },
    draw(x, y, w, h, s) {
      const warm = !!s.on;
      const K = KACHEL, KD = KACHEL_D, KL = warm ? GLUT_L : KACHEL_L;
      // Kranz oben
      box(x - 1, y + 1, OFEN_W + 2, 4, KD);
      R(x, y + 1, OFEN_W, 1, KL);
      // Kachelkörper mit Fugen und Lichtpunkt je Kachel
      box(x, y + 4, OFEN_W, h - 7, K);
      for (let yy = y + 9, row = 0; yy < y + h - 4; yy += 5, row++) {
        R(x + 1, yy, OFEN_W - 2, 1, KD);
        const off = row % 2 ? 3 : 6;
        R(x + off, yy - 4, 1, 4, KD);
        P(x + off + 2, yy - 3, KL);
      }
      // Bratapfelröhre mit zwei Äpfeln (werden braun)
      const a = APFEL[s.bake >= 1 ? 2 : s.bake > 0.5 ? 1 : 0];
      box(x + 3, y + 11, 8, 5, EISEN);
      R(x + 4, y + 12, 6, 3, EISEN_D);
      R(x + 4, y + 13, 2, 2, a); R(x + 7, y + 13, 2, 2, a);
      // Feuertür (zu) mit Griff; an: nur ein warmer Schlitz
      box(x + 4, y + h - 12, 6, 6, EISEN);
      P(x + 8, y + h - 9, C.greyLight);
      if (warm) R(x + 5, y + h - 8, 4, 1, C.orange);
      // Sockel
      box(x - 1, y + h - 3, OFEN_W + 2, 3, STEIN);
      R(x, y + h - 3, OFEN_W, 1, STEIN_D);
      // Ofenbank (Holz) mit Kissen
      box(x + 12, y + h - 10, 8, 3, WOOD);
      R(x + 13, y + h - 10, 6, 1, WOOD_L);
      R(x + 14, y + h - 11, 5, 1, KISSEN);
      R(x + 18, y + h - 7, 2, 7, WOOD_D);
    },
    tick(S, o, dt) {
      const s = o.state;
      if (s.on && s.bake < 1) s.bake = Math.min(1, (s.bake || 0) + dt / 45);
    },
    tap(S, o, r) {
      const s = o.state;
      s.on = !s.on;
      sfx(s.on ? 'stove' : 'tap', { pitch: 0.7, volume: 0.6 });
      if (s.on) puff(S, locOf(o), 'steam', r.x + 7, r.y + 2, 2, { vy: -12, life: 1.3, spread: 3 });
      if (s.bake >= 1) puff(S, locOf(o), 'sparkle', r.x + 7, r.y + 12, 4, { spread: 4 });
    },
    use: {
      ads: { energy: 7, fun: 3 }, dur: 8, pose: P_OFENBANK, slots: [16], sitY: 8, turnOn: true,
      appeal(S) {
        const p = PS.Cal.phase(S);
        return (PS.Cal.season(S) === 'winter' ? 1.6 : 1) * (p === 'abend' ? 1.3 : 1);
      },
      end(S, c, o, interrupted) { if (!interrupted && o.state.bake >= 1) bratapfelNehmen(S, o, c); },
    },
  };

  // Hängematte 36×14 (draußen): gestreift; schaukelt; dösen
  const SAG = [0, 1, 2, 3, 3, 2, 1];
  types[NM.haengematte] = {
    w: 36, h: 14, movable: true, layer: PS.LAYER.FURN, place: 'aussen',
    tags: ['liegen', 'garten', 'haengematte'], state: { v: 0 },
    catalog: { group: 'draussen', order: 60, price: 6 },
    sprite(o, S) {
      const v = zahl(o.state.v);
      return v > 0.05 ? NM.haengematte + '.schaukeln.' + phase(Math.round(Math.sin(time(S) * 2.5) * Math.min(1, v) * 1.4), time(S) * 2.5) : NM.haengematte;
    },
    draw(x, y, w, h, s, S) {
      R(x, y, 2, h, WOOD_D); R(x + w - 2, y, 2, h, WOOD_D);
      P(x, y, WOOD_L); P(x + w - 2, y, WOOD_L);
      const dx = s.v > 0.05 ? Math.round(Math.sin(S.time * 2.5) * Math.min(1, s.v) * 1.4) : 0;
      R(x + 2, y + 2, 3, 1, SEIL); R(x + w - 5, y + 2, 3, 1, SEIL);
      for (let i = 0; i < SAG.length; i++) {
        const yy = y + 3 + SAG[i];
        R(x + 4 + i * 4 + dx, yy, 4, 3, STOFF[i % 3]);
        R(x + 4 + i * 4 + dx, yy + 3, 4, 1, STOFF_D);
      }
    },
    tick(S, o, dt) {
      const s = o.state;
      if (besetzt(o)) { if (s.v < 0.5) s.v = 0.5; } else if (s.v > 0) s.v = Math.max(0, s.v - dt * 0.3);
    },
    tap(S, o) { o.state.v = 1; sfx(ROCK, { pitch: 1.25, volume: 0.8 }); },
    use: {
      ads: { energy: 7, fun: 5 }, dur: 10, pose: P_DOESEN, slots: [18], sitY: 6,
      appeal(S) {
        const w = PS.Env.weather(S);
        return (PS.Cal.season(S) === 'sommer' ? 1.5 : 1) * (w === 'regen' || w === 'schnee' ? 0.2 : 1);
      },
      start(S, c, o) { o.state.v = 0.7; },
    },
  };

  // Memorytisch 20×12: Tisch mit Karten; eine Karte dreht sich; Memory spielen (zu zweit)
  const BILDER = [C.red, C.yellow, C.green, C.red, C.yellow, C.green];
  // Ohne ausgewählte Figur dürfen die Kinder die sechs Karten selbst umdrehen.
  // Ein Fehlversuch bleibt bis zum nächsten Tipp sichtbar, ganz ohne Zeitdruck.
  function kartenRunde(S, o) {
    const panel = PS.UI && PS.UI.panel;
    if (!panel || panel.isOpen()) return;
    const karten = [0, 0, 1, 1, 2, 2];
    for (let i = 5; i > 0; i--) {
      const j = U.randi(0, i);
      [karten[i], karten[j]] = [karten[j], karten[i]];
    }
    const gefunden = new Set(), offen = [];
    const symbole = [
      ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'],
      ['...r...', '..rrr..', '.rrrrr.', 'rrrrrrr', '..rrr..', '..r.r..'],
      ['..rrr..', '.rrrrr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..'],
    ];
    const felder = karten.map((wert, i) => ({
      id: N('paar_' + i),
      draw(a, x, y, w, h) {
        const fertig = gefunden.has(i), auf = fertig || offen.includes(i);
        const cx = x + Math.floor(w / 2), cy = y + Math.floor(h / 2);
        a.box(cx - 16, cy - 18, 32, 36, fertig ? '#d4f1c0' : auf ? '#fff4da' : '#6693c8');
        if (auf) {
          symbole[wert].forEach((reihe, dy) => {
            for (let dx = 0; dx < 7; dx++) if (reihe[dx] === 'r') a.R(cx - 10 + dx * 3, cy - 9 + dy * 3, 3, 3, BILDER[wert]);
          });
          if (fertig) { a.R(cx + 7, cy + 10, 3, 3, C.grassDark); a.R(cx + 10, cy + 7, 3, 4, C.grassDark); }
        } else {
          for (let n = -1; n <= 1; n++) for (let m = -1; m <= 1; m++) a.R(cx + 8 * n - 2, cy + 9 * m - 2, 4, 4, '#d6efff');
        }
      },
      tap() {
        if (gefunden.size === 6) { panel.close(); return; }
        if (gefunden.has(i)) return;
        if (offen.length === 2) offen.length = 0;
        if (offen.includes(i)) return;
        offen.push(i);
        sfx(CARD);
        o.state.karte = i; o.state.open = 1.4;
        if (offen.length !== 2 || karten[offen[0]] !== wert) return;
        for (const index of offen) gefunden.add(index);
        offen.length = 0;
        sfx('happy');
        if (gefunden.size === 6) {
          const d = G.daten(S);
          if (++d.spiele === 5) G.sticker(S, 'memory');
          for (const c of S.chars) if (locOf(c) === locOf(o) && Math.abs(c.x - o.x) < 70) {
            puff(S, locOf(c), 'heart', c.x, c.y - 20, 3, { vy: -16 });
          }
        }
      },
    }));
    panel.open({ id: N('karten'), pack: ID, stay: true, tabs: [{ icon: N('kuchen'), items: felder }] });
  }
  types[NM.memorytisch] = {
    w: 20, h: 12, movable: true, layer: PS.LAYER.FURN, place: 'beides',
    tags: ['tisch', 'spielen', 'lernen'], skill: 'lernen', state: { karte: 0 },   // karte 0..5 (nur Bild)
    catalog: { group: 'spielen', order: 61, price: 5 },
    sprite(o) {
      const s = o.state;
      return s.open > 0 ? NM.memorytisch + '.karte' + (((Math.floor(zahl(s.karte)) % 6) + 6) % 6) : NM.memorytisch;
    },
    draw(x, y, w, h, s) {
      const zeig = s.open > 0 ? Math.floor(s.karte || 0) % 6 : -1;
      for (let i = 0; i < 6; i++) {
        const cx = x + 2 + i * 3;
        if (i === zeig) { R(cx, y, 2, 3, C.white); P(cx, y + 1, BILDER[i]); }
        else { R(cx, y + 1, 2, 2, C.blue); P(cx, y + 1, C.white); }
      }
      box(x, y + 3, w, 3, WOOD);
      R(x + 1, y + 3, w - 2, 1, WOOD_L);
      R(x + 2, y + 6, 2, 6, WOOD_D); R(x + w - 4, y + 6, 2, 6, WOOD_D);
      R(x + 4, y + 9, w - 8, 1, WOOD_D);
    },
    tap(S, o, r) {
      o.state.karte = (Math.floor(o.state.karte || 0) + 1) % 6;
      o.state.open = 1.4;
      kartenRunde(S, o);
      sfx(CARD);
      puff(S, locOf(o), 'sparkle', r.cx, r.y, 2, { spread: 6 });
    },
    use: {
      ads: { fun: 10 }, dur: 8, pose: P_MEMORY, slots: [-3, 23],
      stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
      end(S, c, o, interrupted) {
        if (interrupted) return;
        const d = G.daten(S);
        d.spiele++;
        puff(S, locOf(c), 'star', c.x, c.y - 20, 3, { vy: -16 });
        PS.Feelings.cause(S, c, 'stolz', { staerke: 1, quelle: ID });
        if (d.spiele === 5) G.sticker(S, 'memory');
      },
    },
  };

  // Gartenzwerg 10×12: rote Mütze; zwinkert
  types[NM.gartenzwerg] = {
    w: 10, h: 12, movable: true, layer: PS.LAYER.SMALL, place: 'aussen',
    tags: ['deko', 'garten'],
    catalog: { group: 'draussen', order: 61, price: 2, hidden: true },   // Dublette: einrichten behält ihn
    sprite(o) { return o.state.open > 0 ? NM.gartenzwerg + '.zwinkern' : NM.gartenzwerg; },
    draw(x, y, w, h, s) {
      // Körper (Jacke), Gürtel, Stiefel
      box(x + 2, y + 6, 6, 5, C.blue);
      R(x + 2, y + 9, 6, 1, C.brown);
      R(x + 2, y + 11, 2, 1, C.brown); R(x + 6, y + 11, 2, 1, C.brown);
      // Gesicht und Bart
      R(x + 3, y + 4, 4, 2, ZWERG_HAUT);
      R(x + 3, y + 6, 4, 2, C.white); P(x + 4, y + 8, C.white); P(x + 5, y + 8, C.white);
      P(x + 4, y + 4, C.ink);
      if (s.open > 0) R(x + 6, y + 4, 2, 1, C.ink); else P(x + 6, y + 4, C.ink);
      P(x + 5, y + 5, C.cheek);
      // Zipfelmütze
      P(x + 6, y, C.red); R(x + 4, y + 1, 3, 1, C.red); R(x + 3, y + 2, 4, 1, C.red); R(x + 2, y + 3, 6, 1, C.red);
      P(x + 4, y + 2, APFEL_L);
    },
    tap(S, o, r) {
      o.state.open = 1.2;
      sfx('pop', { pitch: 1.7, volume: 0.6 });
      puff(S, locOf(o), 'sparkle', r.x + 7, r.y + 4, 2, { spread: 2 });
    },
  };

  // Apfelbaum 40×64 (draußen): schütteln → Äpfel fallen; pflücken → Apfel in die Hand
  const AEPFEL = [[8, 14], [27, 10], [16, 22], [31, 20], [11, 27], [22, 15]];
  // Bild je Apfelzahl (n = round(s.v·6) wie in draw); im Winter ohne Äpfel
  function apfelBild(o, S) {
    if (PS.Cal.season(S) === 'winter') return NM.apfelbaum + '.leer';
    const n = Math.round(Math.max(0, Math.min(1, zahl(o.state.v))) * AEPFEL.length);
    return NM.apfelbaum + (n >= 5 ? '' : n >= 3 ? '.halb' : n >= 1 ? '.wenig' : '.leer');
  }
  types[NM.apfelbaum] = {
    w: 40, h: 64, movable: false, layer: PS.LAYER.BACK, place: 'aussen',
    tags: ['baum', 'garten', 'apfelbaum'], state: { v: 1 }, persist: ['on', 'v'],
    sprite: apfelBild,
    // Laub (RAMPS.green) und Gras in der Themenfarbe (Jahreszeiten): der Kern färbt das Bild um (ein drawImage)
    spriteTheme: true,
    draw(x, y, w, h, s, S) {
      R(x + 15, y + 61, 10, 3, WOOD_D);
      R(x + 17, y + 32, 6, 30, WOOD_D); R(x + 18, y + 32, 2, 30, WOOD);
      R(x + 12, y + 36, 6, 2, WOOD_D);
      const L = laub(), LD = laubD(), LH = laubH();
      R(x + 4, y + 26, 32, 8, LD);
      R(x + 2, y + 10, 36, 18, L); R(x + 6, y + 4, 28, 26, L); R(x + 11, y, 18, 6, L);
      R(x + 9, y + 3, 10, 2, LH); R(x + 4, y + 11, 6, 2, LH); R(x + 20, y + 6, 6, 2, LH);
      R(x + 26, y + 22, 7, 3, LD); R(x + 8, y + 20, 5, 2, LD);
      if (PS.Cal.season(S) === 'winter') return;
      const n = Math.round(Math.max(0, Math.min(1, s.v)) * AEPFEL.length);
      for (let i = 0; i < n; i++) { const p = AEPFEL[i]; R(x + p[0], y + p[1], 3, 3, C.red); P(x + p[0], y + p[1], APFEL_L); }
    },
    tap(S, o, r) {
      const s = o.state;
      s.wiggle = 1.5;
      sfx('leaves');
      puff(S, locOf(o), 'leaf', r.cx, r.y + 16, 6, { spread: 16, vy: 4, g: 10, life: 2.6 });
      if (s.v > 0.1 && PS.Cal.season(S) !== 'winter') {
        s.v = Math.max(0, s.v - 0.17);
        puff(S, locOf(o), 'apple', r.cx + U.rand(-12, 12), r.y + 24, 1, { vy: 0, vx: 0, g: 260, life: 3, floor: bodenY(o) - 1 });
      }
      if (U.chance(0.5)) PS.Sim.later(S, 0.25, 'bird');
    },
    use: {
      ads: { fun: 4, hunger: 3 }, dur: 3, pose: P_PFLUECKEN, slots: [12, 28],
      stages: ['kind', 'teen', 'erwachsen', 'senior'],
      appeal(S, c, o) { return o.state.v > 0.1 && PS.Cal.season(S) !== 'winter' ? 1 : 0.1; },
      end(S, c, o, interrupted) {
        if (interrupted || !(o.state.v > 0.05)) return;
        o.state.v = Math.max(0, o.state.v - 0.17);
        if (!(!c.item && PS.Sim.give(S, c, NM.apfel))) {
          puff(S, locOf(c), 'apple', c.x, c.y - 26, 1, { vy: -20, g: 260, life: 2, floor: bodenY(o) - 1 });
        }
        sfx('pop', { pitch: 1.1 });
      },
    },
  };

  // Bett der Großeltern 44×16: Holzbett mit Flickendecke
  types[NM.bett] = {
    w: 44, h: 16, movable: true, layer: PS.LAYER.FURN, place: 'innen',
    tags: ['bett', 'schlafen'], tap: 'wiggle',
    sprite: NM.bett,
    draw(x, y, w, h) {
      box(x, y, 5, 16, WOOD); R(x + 1, y - 1, 3, 1, WOOD_D); R(x + 1, y + 1, 3, 1, WOOD_L);
      box(x + 39, y + 5, 5, 11, WOOD); R(x + 40, y + 6, 3, 1, WOOD_L);
      box(x + 4, y + 8, 36, 5, WOOD);
      R(x + 5, y + 13, 2, 3, WOOD_D); R(x + 37, y + 13, 2, 3, WOOD_D);
      R(x + 5, y + 5, 7, 3, PORZELLAN); R(x + 5, y + 7, 7, 1, C.greyLight);
      for (let i = 0; i < 7; i++) R(x + 12 + i * 4, y + 5, 4, 4, PATCH[i % 4]);
      R(x + 12, y + 9, 27, 1, PATCH_D);
    },
    use: { ads: { energy: 6 }, dur: 0, pose: 'lie', slots: [14, 30], sitY: 9, prefer: ['senior'] },
  };

  // Waschtisch 14×20: Kommode mit Waschschüssel und Krug
  types[NM.waschtisch] = {
    w: 14, h: 20, movable: true, layer: PS.LAYER.FURN, place: 'innen',
    tags: ['waschen', 'waschbecken', 'bad'], tap: 'water',
    catalog: { group: 'bad', order: 60 },
    sprite(o) { return o.state.open > 0 ? NM.waschtisch + '.offen' : NM.waschtisch; },
    draw(x, y, w, h, s) {
      box(x, y + 8, w, 12, WOOD);
      R(x + 1, y + 9, w - 2, 1, WOOD_L); R(x + 6, y + 10, 1, 9, WOOD_D); P(x + 4, y + 14, C.ink); P(x + 8, y + 14, C.ink);
      R(x - 1, y + 7, w + 2, 2, C.greyLight);
      R(x + 1, y + 5, 7, 2, PORZELLAN); R(x + 1, y + 6, 7, 1, C.blue);
      R(x + 9, y + 1, 3, 6, PORZELLAN); R(x + 9, y + 3, 3, 1, C.blue); P(x + 12, y + 2, PORZELLAN); P(x + 8, y + 1, PORZELLAN);
      if (s.open > 0) R(x + 7, y + 2, 1, 4, '#7fc8f0');
    },
    use: { ads: { hygiene: 8 }, dur: 4, pose: 'wash', slots: [7], sfx: 'wash' },
  };

  // Stubenlampe 10×7 an der Decke: Stoffschirm mit Fransen; Licht im Zimmer
  types[NM.stubenlampe] = {
    w: 10, h: 7, ceiling: true, movable: false, layer: PS.LAYER.WALL, place: 'innen',
    tags: ['licht', 'deckenlampe', 'lampe'], tap: 'light', light: 'room',
    sprite(o) { return o.state.on ? NM.stubenlampe + '.an' : NM.stubenlampe; },
    draw(x, y, w, h, s) {
      R(x + 5, y, 1, 2, C.inkSoft);
      const sch = s.on ? SCHIRM_AN : SCHIRM;
      R(x + 3, y + 2, 5, 1, SCHIRM_D);
      R(x + 1, y + 3, 9, 3, sch);
      R(x + 2, y + 3, 7, 1, s.on ? C.white : mix(SCHIRM, C.white, 0.3));
      P(x + 1, y + 6, SCHIRM_D); P(x + 4, y + 6, SCHIRM_D); P(x + 6, y + 6, SCHIRM_D); P(x + 9, y + 6, SCHIRM_D);
    },
  };

  // Laterne 10×26 (draußen): leuchtet nachts, antippen schaltet
  types[NM.laterne] = {
    w: 10, h: 26, movable: true, layer: PS.LAYER.SMALL, place: 'aussen',
    tags: ['licht', 'laterne', 'garten'], tap: 'light',
    catalog: { group: 'draussen', order: 62, price: 3, hidden: true },   // Dublette: einrichten, feste behalten
    sprite(o, S, night) { return NM.laterne + (o.state.on ? '.an' : night ? '.aus.nacht' : ''); },
    draw(x, y, w, h, s, S, o, night) {
      R(x + 4, y + 8, 2, 17, C.greyDark);
      R(x + 2, y + 24, 6, 2, C.greyDark);
      R(x + 3, y, 4, 1, C.greyDark); R(x + 1, y + 1, 8, 1, C.greyDark);
      box(x + 2, y + 2, 6, 6, s.on ? LICHT : night ? C.glassNight : C.glass, C.greyDark);
      if (s.on) R(x + 4, y + 4, 2, 2, C.white);
      R(x + 2, y + 8, 6, 1, C.greyDark);
    },
  };

  // ---------------------------------------------------------------------------
  // Hand-Dinge (02 §4.20): draw(x, y, dir) an der rechten Hand, höchstens 12 Rechtecke.
  // HD: sprite = Frame item.<name> (Pivot = Handpunkt); die Figuren-Pipeline (hd/figuren) nimmt ihn, sonst draw.
  const items = {};
  items[NM.schal] = {
    sprite: 'item.' + NM.schal,
    wert: 3,
    draw(x, y) { R(x - 1, y - 3, 3, 7, WOLLE[0]); R(x - 1, y - 1, 3, 1, WOLLE[2]); R(x - 1, y + 2, 3, 1, WOLLE[2]); P(x - 1, y + 4, WOLLE[1]); P(x + 1, y + 4, WOLLE[1]); },
    use: { ads: { fun: 6 }, dur: 1.5, pose: P_ANZIEHEN, consume: true },
  };
  items[NM.kuchen] = {
    sprite: 'item.' + NM.kuchen,
    wert: 3,
    draw(x, y) {
      R(x - 4, y, 9, 1, PORZELLAN);
      R(x - 3, y - 4, 7, 4, KUCHEN); R(x - 3, y - 4, 7, 1, GUSS); R(x - 3, y - 2, 7, 1, SAHNE);
      P(x, y - 5, C.red); P(x - 2, y - 4, C.white);
    },
    use: { ads: { hunger: 20, fun: 4 }, dur: 3, pose: 'eat', consume: true },
  };
  items[NM.stueck] = {
    sprite: 'item.' + NM.stueck,
    wert: 1,
    draw(x, y) { R(x - 2, y, 5, 1, PORZELLAN); R(x - 1, y - 3, 3, 3, KUCHEN); R(x - 1, y - 3, 3, 1, GUSS); P(x, y - 4, C.red); },
    use: { ads: { hunger: 12, fun: 3 }, dur: 2.5, pose: 'eat', consume: true },
  };
  items[NM.apfel] = {
    sprite: 'item.' + NM.apfel,
    wert: 1, zutat: 'apfel',                     // Zutaten-Kette (kochen.zutatVon)
    draw(x, y) { R(x - 1, y - 2, 3, 3, C.red); P(x - 1, y - 2, APFEL_L); P(x, y - 3, C.green); },
    use: { ads: { hunger: 8 }, dur: 2, pose: 'eat', consume: true },
  };
  items[NM.bratapfel] = {
    sprite: 'item.' + NM.bratapfel,
    wert: 2,
    draw(x, y) { R(x - 2, y, 5, 1, PORZELLAN); R(x - 1, y - 3, 3, 3, APFEL[2]); P(x, y - 4, WOOD_D); P(x + 1, y - 5, C.white); },
    use: { ads: { hunger: 14, fun: 3 }, dur: 3, pose: 'eat', consume: true },
  };
  items[NM.keks] = {
    sprite: 'item.' + NM.keks,
    wert: 1,
    draw(x, y) { R(x - 1, y - 2, 3, 3, KEKS); P(x, y - 1, KEKS_D); },
    use: { ads: { hunger: 6, fun: 4 }, dur: 1.5, pose: 'eat', consume: true },
  };

  // ---------------------------------------------------------------------------
  // Posen (02 §4.5)
  const nummer = (v) => typeof v === 'number' && isFinite(v);
  const hand = (h) => !!h && nummer(h.x) && nummer(h.y);
  const poses = {};
  const OVER_STRICK = 'pose.' + P_STRICKEN + '.over', OVER_NADEL = OVER_STRICK + '.nadel', OVER_BUCH = 'pose.' + NM.pVorlesen + '.over';
  poses[P_WIPPEN] = {
    sitting: true, face: 'happy',
    arms() { return [0, 0]; },
    fx: { every: 2.6, run(S, c, o) { o.state.v = 1; if (U.chance(0.4)) sfx(ROCK, { volume: 0.5 }); } },
  };
  poses[P_STRICKEN] = {
    sitting: true, face: 'happy',
    arms(t) { const a = Math.floor(t * 3) % 2; return [a, 1 - a]; },
    overlay(S, c, F) {
      if (!hand(F.handL) || !hand(F.handR)) return;
      // HD: Nadel je Hand (Pivot = Handpunkt), Strickstück an der unteren inneren Ecke
      if (A.spr(OVER_NADEL, F.handL.x, F.handL.y)) {
        A.spr(OVER_NADEL, F.handR.x, F.handR.y);
        A.spr(OVER_STRICK, Math.min(F.handL.x, F.handR.x) + 1, Math.max(F.handL.y, F.handR.y));
        return;
      }
      R(F.handL.x, F.handL.y - 3, 1, 4, C.greyLight); R(F.handR.x, F.handR.y - 3, 1, 4, C.greyLight);
      R(Math.min(F.handL.x, F.handR.x) + 1, Math.max(F.handL.y, F.handR.y), 3, 2, WOLLE[2]);
    },
    fx: { every: 1.6, run(S, c, o) {
      sfx(KNIT, { volume: 0.6 });
      if (U.chance(0.3)) puff(S, locOf(c), KNAEUEL, o.x + 5, bodenY(o) - 6, 1, { vx: 20, vy: -20, g: 220, life: 1.4, floor: bodenY(o) - 1, color: WOLLE[1] });
    } },
  };
  poses[P_OFENBANK] = {
    sitting: true, face: 'happy',
    arms() { return [0, 0]; },
    fx: { every: 3, run(S, c, o) { puff(S, locOf(o), 'steam', o.x + 7, bodenY(o) - 36, 1, { vy: -10, life: 1.4, spread: 3 }); } },
  };
  poses[P_DOESEN] = {
    sitting: true, behind: true, face: 'sleep',
    arms() { return [0, 0]; },
    fx: { every: 3.2, run(S, c) {
      puff(S, locOf(c), 'zzz', c.x + 4, c.y - 14, 1, { vx: 6, vy: -10, life: 2.4 });
      sfx('snore', { pitch: c.voice.pitch / 220, volume: 0.4 });
    } },
  };
  poses[P_MEMORY] = {
    face: 'happy',
    arms(t) { return [0, Math.floor(t * 2) % 2]; },
    fx: { every: 1.3, run(S, c, o) {
      o.state.karte = U.randi(0, 5);
      o.state.open = 1;
      sfx(CARD, { volume: 0.5 });
      if (besetzt(o) > 1 && U.chance(0.35)) { puff(S, locOf(o), 'star', o.x + 10, bodenY(o) - 16, 2, { vy: -14 }); sfx('pop', { volume: 0.6 }); }
    } },
  };
  poses[P_PFLUECKEN] = {
    face: 'happy',
    arms(t) { return [1, Math.floor(t * 2) % 2]; },
    fx: { every: 1, run(S, c, o) { o.state.wiggle = 0.5; puff(S, locOf(o), 'leaf', c.x, c.y - 26, 1, { vy: 4, g: 10, life: 2 }); } },
  };
  poses[NM.pVorlesen] = {
    sitting: true, face: 'happy',
    arms() { return [1, 1]; },
    overlay(S, c, F) {
      if (!hand(F.handL) || !hand(F.handR)) return;
      const x0 = Math.min(F.handL.x, F.handR.x), x1 = Math.max(F.handL.x, F.handR.x);
      const y0 = Math.min(F.handL.y, F.handR.y) - 3;
      if (A.spr(OVER_BUCH, x0, y0)) return;            // HD: offenes Bilderbuch, Pivot = (x0, y0)
      R(x0, y0, x1 - x0 + 1, 4, C.red); R(x0 + 1, y0, Math.max(1, x1 - x0 - 1), 3, C.white);
      R(Math.round((x0 + x1) / 2), y0, 1, 4, C.red);
    },
    fx: { every: 1.8, run(S, c) {
      puff(S, locOf(c), BILD_P, c.x + c.dir * 4, c.y - 30, 1, { vx: 0, vy: -8, life: 1.6, spread: 2 });
      PS.Sim.say(c, 'neutral', 2);
    } },
  };
  poses[NM.pZuhoeren] = {
    sitting: true, face: 'happy',
    arms() { return [0, 0]; },
    fx: { every: 2.5, run(S, c) { if (U.chance(0.35)) puff(S, locOf(c), 'heart', c.x, c.y - 20, 1, { vy: -12 }); } },
  };
  poses[NM.pGeben] = { face: 'happy', arms() { return [0, 1]; } };
  poses[NM.pBacken] = {
    face: 'happy',
    arms(t) { const a = Math.floor(t * 3) % 2; return [a, 1 - a]; },
    fx: { every: 1.2, run(S, c) { puff(S, locOf(c), 'steam', c.x + (c.dir || 1) * 6, c.y - 14, 1, { vy: -12, life: 1.2 }); } },
  };
  poses[P_ANZIEHEN] = { face: 'wow', arms() { return [1, 1]; } };

  // ---------------------------------------------------------------------------
  // Schal am Hals (Geschenk der Großeltern), Brille, Dutt
  const charLayers = [{
    id: N('schal'), z: 'arme',
    when(c) { return G.schal(c) != null; },
    // Bild je Rumpfklasse und Wollfarbe; fehlt es (andere Rumpfklasse), zeichnet draw
    sprite(c, S, F) { return 'fig.hals.' + F.b + '.' + N('schal') + '.v' + (G.schal(c) % WOLLE.length); },
    draw(S, c, F) {
      if (!nummer(F.x) || !nummer(F.bodyTop) || !nummer(F.bw)) return;
      const f = G.schal(c) % WOLLE.length, x = Math.round(F.x), y = Math.round(F.bodyTop);
      const half = Math.floor(F.bw / 2);
      R(x - half - 1, y, F.bw + 2, 2, WOLLE[f]);
      R(x - half, y, 2, 1, WOLLE_L[f]);
      R(x + 1, y + 2, 2, 4, WOLLE[f]); R(x + 1, y + 4, 2, 1, WOLLE_L[f]);
    },
  }];
  const looks = {
    hairStyle: {
      [N('dutt')](hx, hy, hw, col) {
        R(hx, hy - 1, hw, 3, col); R(hx + 1, hy - 2, hw - 2, 1, col);
        R(hx - 1, hy + 1, 1, 3, col); R(hx + hw, hy + 1, 1, 3, col);
        R(hx + Math.floor(hw / 2) - 2, hy - 5, 4, 3, col);
      },
    },
    accessory: {
      [N('brille')](F, c) {
        if (!nummer(F.x) || !nummer(F.headTop) || !nummer(F.hw) || !nummer(F.hh)) return;
        const hx = Math.round(F.x) - Math.floor(F.hw / 2), look1 = c && c.dir > 0 ? 1 : 0;
        const ey = Math.round(F.headTop) + Math.floor(F.hh / 2);
        const e1 = hx + 2 + look1, e2 = hx + F.hw - 4 + look1;
        R(e1 - 1, ey - 2, 3, 1, C.inkSoft); P(e1 - 1, ey - 1, C.inkSoft);
        R(e2 - 1, ey - 2, 3, 1, C.inkSoft); P(e2 + 1, ey - 1, C.inkSoft);
        R(e1 + 2, ey - 2, e2 - e1 - 3, 1, C.inkSoft);
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Partikel (höchstens 3 Rechtecke) und Symbole (7×7, höchstens 3 Farben)
  const particles = {};
  // HD: Frames p.<name>[.<n>] über A.spr (Pivot = Partikelpunkt, 1 drawImage); ohne Bild die Rechtecke
  particles[KNAEUEL] = (A2, p, x, y) => {
    if (sprP(A2, 'p.' + KNAEUEL + '.' + Math.max(0, WOLLE.indexOf(p.color)), p)) return;
    const c = p.color || WOLLE[0]; A2.R(x - 1, y - 1, 3, 3, c); A2.P(x - 1, y - 1, C.white); A2.P(x - 3, y + 1, c); };
  particles[KEKS_P] = (A2, p, x, y) => { if (sprP(A2, 'p.' + KEKS_P, p)) return; A2.R(x - 1, y - 1, 3, 3, KEKS); A2.P(x, y, KEKS_D); };
  particles[MUENZE_P] = (A2, p, x, y) => { if (sprP(A2, 'p.' + MUENZE_P, p)) return; A2.R(x - 1, y - 1, 3, 3, C.yellow); A2.P(x - 1, y - 1, C.white); };
  particles[BILD_P] = (A2, p, x, y) => {   // Bilderblase beim Vorlesen: Apfel, Sonne oder Blatt
    const k = Math.max(0, Math.min(2, Math.floor(zahl(p.seed) * 3)));
    if (sprP(A2, 'p.' + BILD_P + '.' + k, p)) return;
    A2.R(x - 2, y - 2, 5, 5, C.white);
    A2.R(x - 1, y - 1, 3, 3, k === 0 ? C.red : k === 1 ? C.yellow : C.green);
  };

  const icons = {};
  icons[N('muenze')] = { rows: ['..yyy..', '.yyyyy.', 'yywyyoy', 'yywyyoy', 'yyyyyoy', '.yyyoo.', '..ooo..'],
    pal: { y: C.yellow, o: C.orange, w: C.white } };
  icons[N('buch')] = { rows: ['.......', 'rrr.rrr', 'rww.wwr', 'rww.wwr', 'rwwrwwr', 'rrrrrrr', '.......'],
    pal: { r: C.red, w: C.white } };
  icons[N('kuchen')] = { rows: ['...p...', '..ppp..', '.ppppp.', '.kkkkk.', '.ppppp.', '.kkkkk.', 'wwwwwww'],
    pal: { p: GUSS, k: KUCHEN, w: C.white } };

  // Bild eines Stickers für das Album (draw(x, y) in Pixeln, 7×7). HD: icon.grosseltern:<name> (14×14), sonst Karte
  const hdIcon = (name) => !!PS.Sprites && PS.Sprites.drawable('icon.' + N(name));
  function stickerBild(name) {
    const alt = stickerAlt(name);
    return (x, y) => { if (hdIcon(name)) A.icon(N(name), x, y); else alt(x, y); };
  }
  function stickerAlt(name) {
    const ic = icons[N(name === 'schal' ? 'kuchen' : name)] || icons[N('kuchen')];
    if (name === 'schal') return (x, y) => { R(x, y + 2, 7, 3, WOLLE[0]); R(x + 2, y + 2, 1, 3, WOLLE[2]); R(x + 5, y + 4, 2, 3, WOLLE[0]); };
    if (name === 'memory') return (x, y) => { R(x, y, 3, 4, C.blue); R(x + 4, y + 2, 3, 4, C.white); P(x + 5, y + 4, C.red); };
    return (x, y) => A.map(x, y, ic.rows, ic.pal);
  }

  PS.Packs.addTo(ID, {
    types, items, poses, charLayers, looks, particles, icons,
    api: { keksdoseFuellen, bratapfelNehmen, stricken, stickerBild },
  });
})(globalThis.PS = globalThis.PS || {});
