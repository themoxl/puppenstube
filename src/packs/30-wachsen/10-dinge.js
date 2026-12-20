// Pack wachsen, Teil 2: Babysachen (gratis), Hand-Dinge, Symbole, Partikel. Jedes Ding: Antippen mit Ton.
// wiege (schaukelt, Spieluhr, leuchtet; leuchtend tippen = Stoffhimmel wechseln; Erwachsene hinein = Kugelbauch),
// wickeltisch (Mobile), kinderwagen, spieldecke (Figürchen klimpern), hochstuhl (Löffel), flasche/rassel/schnuller.
// HD (plan/04 §5.4): Jeder Typ hat sprite (Frames in art/wachsen.json, Generator art-src/wachsen.mjs); die alten
// draw-Funktionen bleiben bis H3 als Rückfall (fehlendes oder noch nicht dekodiertes Bild). Animationen laufen über
// die frameTags (PS.Sprites.anim), damit in Aseprite geänderte Dauern gelten. Hand-Dinge haben sprite (item.*,
// Slice-Pivot = Handpunkt) für die HD-Figuren (hd/figuren), draw bleibt für die heutige Figuren-Zeichnung.
// Schaukeln der Wiege: spriteOpts → dx aus s.v (wie wiege(), auf Halbpixel), der Kern versetzt Bild samt overlay.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box, map = A.map;
  const ID = 'wachsen', KUS = ID + ':kuscheln';
  const api = () => PS.Packs.def(ID).api;
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const puff = (S, o, kind, x, y, n, opts) => PS.Sim.puff(S, o.loc, kind, x, y, n, opts);

  // Farben (einmal gemischt)
  const WOOD = C.wood, WOOD_D = C.woodDark, WOOD_L = C.woodLight;
  const SEIDE = [C.pink, C.blue, C.yellow, C.teal, C.purple]; // Stoffhimmel der Wiege
  const SEIDE_L = SEIDE.map((c) => U.mix(c, C.white, 0.4));
  const SEIDE_D = SEIDE.map((c) => U.mix(c, C.ink, 0.25));
  const KOMMODE = U.mix(C.blue, C.white, 0.55), KOMMODE_D = U.mix(C.blue, C.white, 0.25), KOMMODE_L = U.mix(C.blue, C.white, 0.75);
  const POLSTER = U.mix(C.yellow, C.white, 0.45);
  const WAGEN = U.mix(C.teal, C.white, 0.25), WAGEN_D = U.mix(C.teal, C.ink, 0.25), WAGEN_L = U.mix(C.teal, C.white, 0.55);
  const MATTE = U.mix(C.green, C.white, 0.45), MATTE_D = U.mix(C.green, C.white, 0.15);
  const MILCH = '#f4efe6', SAUGER = '#e8c27a', GLAS = U.mix(C.glass, C.white, 0.5);
  const GLOW = C.lightWarm, GLOW_L = U.mix(C.lightWarm, C.white, 0.5), BAUCH_HAUT = '#f6d0b1';
  const ROT_L = U.mix(C.red, C.white, 0.4), GELB_D = U.mix(C.yellow, C.ink, 0.25), BLAU_L = U.mix(C.blue, C.white, 0.45);
  const POLSTER_L = U.mix(U.mix(C.yellow, C.white, 0.45), C.white, 0.5);

  // Symbole (7×7, ≤ 3 Farben): Bedürfnis, Rad-Einträge
  const icons = {
    [KUS]: { rows: ['bb...bb', 'bbbbbbb', 'bkbbbkb', 'bbbsbbb', '.bsssb.', '..bbb..', '.......'],
      pal: { b: C.brown, k: C.ink, s: '#e8c9a0' } }, // Teddy
    [ID + ':bauch']: { rows: ['..sss..', '.sssss.', 'ssrsrss', 'ssrrrss', 'sssrsss', '.sssss.', '..sss..'],
      pal: { s: BAUCH_HAUT, r: C.red } }, // Bauch mit Herz
    [ID + ':flasche']: { rows: ['...y...', '..ppp..', '..www..', '..www..', '..www..', '..www..', '..www..'],
      pal: { y: SAUGER, p: C.pink, w: C.white } },
    [ID + ':guckguck']: { rows: ['.......', 'hh...hh', 'hhh.hhh', 'hhk.khh', 'hhh.hhh', '.h...h.', '.......'],
      pal: { h: BAUCH_HAUT, k: C.ink } }, // Hände vor den Augen
    [ID + ':herzschlag']: { rows: ['.....b.', '.rr.rb.', 'rrrrr.b', 'rrrrr.b', '.rrr.b.', '..r....', '.......'],
      pal: { r: C.red, b: C.blue } },
    [ID + ':wiege']: { rows: ['pp.....', 'ppp....', 'ppwwwww', 'pwwwwww', '.wwwww.', '..w.w..', '.wwwww.'],
      pal: { p: C.pink, w: WOOD } },
    [ID + ':windel']: { rows: ['.......', 'wwwwwww', 'wwwbwww', '.wwwww.', '..www..', '...w...', '.......'],
      pal: { w: C.white, b: C.blue } },
  };
  // Leuchtende Wiege zeigt dieses Bild als Einladung (Bauch mit Herz)
  const BAUCH_ICON = icons[ID + ':bauch'];

  // HD-Bilder (plan/04 §2.3): Namen einmal bilden, im Bild keine Zeichenketten zusammensetzen
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag + '.0');
  const WIEGE = [], WIEGE_AN = [];
  for (let i = 0; i < SEIDE.length; i++) { WIEGE.push(ID + ':wiege.v' + i); WIEGE_AN.push(ID + ':wiege.v' + i + '.leuchten'); }
  const WIEGE_STATES = [];
  for (let i = 0; i < SEIDE.length; i++) WIEGE_STATES.push('v' + i, 'v' + i + '.leuchten');
  const WICKEL = ID + ':wickeltisch', WICKEL_DREHT = WICKEL + '.dreht';
  const WAGEN_FR = ID + ':kinderwagen', WAGEN_FAEHRT = [WAGEN_FR + '.faehrt.0', WAGEN_FR + '.faehrt.1'];
  const DECKE_FR = ID + ':spieldecke', DECKE_DREHT = DECKE_FR + '.dreht';
  const STUHL = ID + ':hochstuhl', STUHL_KLAPPERT = STUHL + '.klappert';
  // Stoffhimmel s.variant 0-4; leuchtend: Tag v<n>.leuchten (blinkt 1× je Sekunde wie wiege())
  function wiegeBild(o, S) {
    const s = o.state || {}, v = (s.variant | 0) % SEIDE.length;
    return s.glow > 0 ? anim(WIEGE_AN[v < 0 ? 0 : v], S.time || 0) : WIEGE[v < 0 ? 0 : v];
  }
  // Schaukeln (s.v > 0.05 wie wiege()): x-Versatz ±v logische px, Takt sin(t·3), auf Halbpixel; ein Objekt, keine Allokation
  const SCHAUKEL = { dx: 0 };
  function wiegeLage(o, S) {
    const v = (o.state && o.state.v) || 0;
    SCHAUKEL.dx = v > 0.05 ? Math.round(Math.sin((S.time || 0) * 3) * v * 2) / 2 : 0;
    return SCHAUKEL;
  }
  // Mobile schwingt nach dem Antippen (s.v > 0.05 wie wickeltisch())
  function wickelBild(o, S) { return (o.state && o.state.v > 0.05) ? anim(WICKEL_DREHT, S.time || 0) : WICKEL; }
  // Fahren: Wippen dy 0/−1 im Takt floor(t·6) % 2 wie kinderwagen() (Frame .1 = oben)
  function wagenBild(o, S) {
    const s = o.state || {}, v = Math.max(s.v || 0, s.wiggle > 0 ? 0.6 : 0);
    return v > 0.05 ? WAGEN_FAEHRT[Math.floor((S.time || 0) * 6) % 2 ? 1 : 0] : WAGEN_FR;
  }
  function deckeBild(o, S) { return (o.state && o.state.v > 0.05) ? anim(DECKE_DREHT, S.time || 0) : DECKE_FR; }
  // Löffel klappert, solange gewackelt wird (das Wackeln selbst versetzt drawObject)
  function stuhlBild(o, S) { return (o.state && o.state.wiggle > 0) ? anim(STUHL_KLAPPERT, S.time || 0) : STUHL; }

  // Zeichnen. draw(x, y, w, h, s, S, o, night); keine Allokation, kein Zufall.
  function wiege(x, y, w, h, s, S) {
    const t = S.time || 0;
    const v = s.v || 0, var_ = (s.variant | 0) % SEIDE.length;
    x += v > 0.05 ? Math.round(Math.sin(t * 3) * v) : 0;
    if (s.glow > 0) { // sanftes Leuchten, wechselt 1× pro Sekunde
      const on = Math.floor(t * 2) % 2 === 0;
      R(x + 1, y + 5, 20, 9, on ? GLOW : GLOW_L); // warmer Rand um den Korb
      P(x + 21, y + 2 + (on ? 0 : 1), GLOW); P(x + 18, y + (on ? 1 : 0), GLOW_L);
      const by = y - 10 - (on ? 1 : 0);
      map(x + 8, by, BAUCH_ICON.rows, BAUCH_ICON.pal);
    }
    // Kufen und Beine
    R(x + 2, y + 15, 18, 1, WOOD_D); P(x + 1, y + 14, WOOD_D); P(x + 20, y + 14, WOOD_D);
    R(x + 4, y + 12, 2, 3, WOOD_D); R(x + 16, y + 12, 2, 3, WOOD_D);
    // Korb
    box(x + 2, y + 6, 18, 7, WOOD);
    R(x + 3, y + 7, 16, 1, WOOD_L);
    for (let i = 0; i < 4; i++) R(x + 8 + i * 3, y + 9, 1, 3, WOOD_D);
    R(x + 3, y + 11, 16, 1, WOOD_D);
    // Stoffhimmel am Kopfende
    box(x, y, 7, 9, SEIDE[var_]);
    R(x + 1, y + 1, 5, 1, SEIDE_L[var_]);
    P(x + 1, y + 8, SEIDE_D[var_]); P(x + 3, y + 8, SEIDE_D[var_]); P(x + 5, y + 8, SEIDE_D[var_]);
    P(x + 3, y - 1, C.ink); P(x + 3, y - 2, C.yellow);
  }

  function wickeltisch(x, y, w, h, s, S) {
    const t = S.time || 0, v = s.v || 0;
    // Mobile: Stange rechts, Arm nach links, drei Anhänger (drehen sich, wenn angetippt)
    R(x + 19, y, 1, 8, WOOD_D);
    R(x + 7, y, 13, 1, WOOD_D);
    const sw = v > 0.05 ? Math.round(Math.sin(t * 5) * 1.5 * v) : 0;
    R(x + 9 + sw, y + 1, 1, 1, C.inkSoft); R(x + 8 + sw, y + 2, 3, 2, C.yellow); // Stern
    R(x + 13 - sw, y + 1, 1, 2, C.inkSoft); R(x + 12 - sw, y + 3, 3, 2, C.pink); // Herz
    R(x + 17 + sw, y + 1, 1, 1, C.inkSoft); P(x + 16 + sw, y + 2, C.blue); P(x + 17 + sw, y + 3, C.blue); // Mond
    // Polster
    box(x, y + 6, 22, 3, POLSTER);
    R(x + 1, y + 6, 20, 1, POLSTER_L);
    // Kommode mit zwei Schubladen
    box(x + 1, y + 8, 20, 12, KOMMODE);
    R(x + 2, y + 9, 18, 1, KOMMODE_L);
    R(x + 2, y + 13, 18, 1, KOMMODE_D);
    P(x + 11, y + 11, C.ink); P(x + 11, y + 16, C.ink);
    R(x + 2, y + 19, 2, 1, C.ink); R(x + 18, y + 19, 2, 1, C.ink);
    // Puderdose
    R(x + 2, y + 4, 3, 2, C.white); P(x + 3, y + 3, C.pink);
  }

  function rad(x, y, t, drehen) {
    R(x + 1, y, 3, 5, C.ink); R(x, y + 1, 5, 3, C.ink);
    R(x + 1, y + 1, 3, 3, C.greyDark);
    P(x + 2, y + 2, drehen && Math.floor(t * 8) % 2 ? C.grey : C.greyLight);
  }
  function kinderwagen(x, y, w, h, s, S) {
    const t = S.time || 0, v = Math.max(s.v || 0, s.wiggle > 0 ? 0.6 : 0);
    const dy = v > 0.05 && Math.floor(t * 6) % 2 ? -1 : 0;
    // Schiebegriff
    R(x + 1, y + 3 + dy, 1, 6, C.greyDark); R(x, y + 2 + dy, 3, 1, C.ink);
    // Gestell und Räder
    R(x + 4, y + 13, 13, 1, C.greyDark);
    rad(x + 3, y + 13, t, v > 0.05);
    rad(x + 13, y + 13, t, v > 0.05);
    // runder Korb
    const by = y + 5 + dy;
    R(x + 4, by, 13, 1, C.ink); R(x + 3, by + 1, 15, 6, C.ink); R(x + 4, by + 7, 13, 1, C.ink);
    R(x + 4, by + 1, 13, 6, WAGEN);
    R(x + 4, by + 1, 13, 1, WAGEN_L);
    R(x + 4, by + 5, 13, 1, WAGEN_D);
    P(x + 7, by + 3, C.white); P(x + 10, by + 3, C.white); P(x + 13, by + 3, C.white);
    // Verdeck (Kopfende rechts)
    R(x + 11, y + dy, 7, 1, C.ink); R(x + 10, y + 1 + dy, 9, 5, C.ink);
    R(x + 11, y + 1 + dy, 7, 4, WAGEN_D);
    R(x + 11, y + 1 + dy, 7, 1, WAGEN);
    P(x + 13, y + 2 + dy, WAGEN_L); P(x + 16, y + 2 + dy, WAGEN_L);
  }

  function spieldecke(x, y, w, h, s, S) {
    const t = S.time || 0, v = s.v || 0;
    // Spielbogen
    R(x + 2, y + 1, 1, 7, WOOD_D); R(x + 21, y + 1, 1, 7, WOOD_D);
    R(x + 2, y, 20, 1, WOOD); R(x + 3, y, 18, 1, WOOD_L);
    const sw = v > 0.05 ? Math.round(Math.sin(t * 6) * 1.5 * v) : 0;
    P(x + 7 + sw, y + 1, C.inkSoft); R(x + 6 + sw, y + 2, 3, 2, C.yellow); // Stern
    P(x + 12 - sw, y + 1, C.inkSoft); R(x + 11 - sw, y + 2, 3, 3, C.red); P(x + 12 - sw, y + 3, C.white); // Ring
    P(x + 17 + sw, y + 1, C.inkSoft); R(x + 16 + sw, y + 2, 2, 2, C.blue); // Ball
    // Decke
    box(x, y + 7, 24, 3, MATTE);
    for (let i = 0; i < 5; i++) P(x + 3 + i * 4, y + 8, (i % 2) ? C.white : MATTE_D);
  }

  function hochstuhl(x, y, w, h, s, S) {
    const t = S.time || 0;
    // Beine (gespreizt) und Querstrebe
    R(x + 1, y + 13, 1, 9, WOOD_D); R(x + 10, y + 13, 1, 9, WOOD_D);
    R(x, y + 20, 2, 2, WOOD_D); R(x + 10, y + 20, 2, 2, WOOD_D);
    R(x + 2, y + 18, 8, 1, WOOD_D);
    // Lehne und Sitz
    box(x + 2, y + 1, 8, 10, WOOD);
    R(x + 3, y + 2, 6, 1, WOOD_L);
    R(x + 5, y + 4, 2, 4, WOOD_D);
    box(x + 1, y + 10, 10, 3, WOOD);
    // Tablett mit Löffel und Schälchen
    box(x, y + 8, 12, 2, WOOD_L);
    const kl = s.wiggle > 0 ? Math.round(Math.sin(t * 30) * s.wiggle) : 0;
    R(x + 7 + kl, y + 7, 4, 1, C.grey); P(x + 10 + kl, y + 6, C.grey);
    R(x + 1, y + 6, 4, 2, C.white); P(x + 2, y + 6, C.orange);
  }

  function flasche(x, y, w, h, s) {
    R(x + 2, y, 3, 2, SAUGER);
    R(x + 1, y + 2, 5, 1, C.pink);
    box(x + 1, y + 3, 5, 8, GLAS);
    R(x + 2, y + 6, 3, 4, MILCH);
    P(x + 2, y + 4, C.white);
    P(x + 4, y + 5, C.inkSoft); P(x + 4, y + 7, C.inkSoft);
  }
  function rassel(x, y) {
    box(x + 1, y, 6, 6, C.red);
    R(x + 2, y + 1, 4, 1, ROT_L);
    P(x + 3, y + 3, C.white); P(x + 5, y + 2, C.yellow);
    R(x + 3, y + 6, 2, 4, C.yellow); R(x + 3, y + 9, 2, 1, GELB_D);
  }
  function schnuller(x, y) {
    R(x + 3, y, 4, 1, C.ink); P(x + 2, y + 1, C.ink); P(x + 7, y + 1, C.ink); R(x + 3, y + 2, 4, 1, C.ink); // Ring
    P(x + 3, y + 1, C.yellow); P(x + 6, y + 1, C.yellow);
    box(x, y + 3, 10, 4, C.blue);
    R(x + 1, y + 4, 8, 1, BLAU_L);
    R(x + 4, y + 7, 2, 3, SAUGER);
  }

  // Hand-Dinge an F.handR (dir 1/-1), höchstens 12 Rechtecke
  const items = {
    [ID + ':flasche']: {
      sprite: 'item.' + ID + ':flasche',
      draw(x, y) { R(x, y - 5, 1, 1, SAUGER); R(x - 1, y - 4, 3, 1, C.pink); R(x - 1, y - 3, 3, 4, GLAS); R(x - 1, y - 1, 3, 2, MILCH); },
      use: { ads: { hunger: 24, [KUS]: 4 }, dur: 4, pose: ID + ':trinken' },
      objType: ID + ':flasche', stages: ['baby', 'kleinkind'], wert: 0,
    },
    [ID + ':rassel']: {
      sprite: 'item.' + ID + ':rassel',
      draw(x, y) { R(x - 1, y - 5, 3, 3, C.red); P(x, y - 4, C.white); R(x, y - 2, 1, 3, C.yellow); },
      use: { ads: { fun: 16, [KUS]: 3 }, dur: 4, pose: ID + ':rasseln', sfx: ID + ':baby_rattle' },
      objType: ID + ':rassel', stages: ['baby', 'kleinkind', 'kind'], wert: 0,
    },
    [ID + ':schnuller']: {
      sprite: 'item.' + ID + ':schnuller',
      draw(x, y) { R(x - 1, y - 2, 3, 2, C.blue); P(x, y - 3, C.yellow); },
      use: { ads: { [KUS]: 14, energy: 4 }, dur: 5, pose: ID + ':nuckeln' },
      objType: ID + ':schnuller', stages: ['baby', 'kleinkind'], wert: 0,
    },
  };

  // Antippen (ohne ausgewählte Figur)
  function rect(S, o) { return PS.Loc.of(o).objRect(o); }
  // Möbel: beweglich, gratis im Katalog (Gruppen wie im Grundhaus)
  const T = (w, h, layer, place, tags, group, order, more) =>
    Object.assign({ w, h, movable: true, layer, place, tags, catalog: { group, order } }, more);
  const types = {
    [ID + ':wiege']: T(22, 16, PS.LAYER.FURN, 'innen', ['wiege', 'baby', 'schlafen'], 'schlafen', 60, {
      state: { variant: 0, glow: 0 }, persist: ['variant'], resetOnLoad: { glow: 0, v: 0 },
      sprite: wiegeBild, spriteStates: WIEGE_STATES, spriteOpts: wiegeLage,
      draw: wiege,
      tap(S, o, r) {
        const s = o.state;
        s.v = 1;
        if (s.glow > 0) { // Durchwechseln: Stoffhimmel
          s.variant = ((s.variant | 0) + 1) % SEIDE.length;
          puff(S, o, 'sparkle', r.x + 3, r.y + 2, 5, { spread: 4, color: SEIDE[s.variant] });
          sfx('sparkle');
          return;
        }
        sfx(ID + ':baby_musicbox', { volume: 0.8 });
        const a = api();
        if (a && a.kannBabyKommen(S, o) && !(o.occ && o.occ[0])) {
          s.glow = 12;
          puff(S, o, 'sparkle', r.cx, r.y, 6, { spread: 9 });
        } else if (o.occ && o.occ[0]) {
          puff(S, o, 'heart', r.cx, r.y - 2, 1, { vy: -12 });
        } else {
          puff(S, o, 'note', r.cx, r.y - 2, 1, { vy: -14 });
        }
      },
      // Erwachsene auf die leuchtende Wiege ziehen: Kugelbauch
      receive(S, o, c) {
        if (!(o.state.glow > 0)) return false;
        const a = api();
        return !!(a && a.startBauch(S, c, o));
      },
      tick(S, o, dt) {
        const s = o.state;
        if (s.glow > 0) s.glow = Math.max(0, s.glow - dt);
        if (o.occ && o.occ[0]) { if (s.v < 0.4) s.v = 0.4; }
        else if (s.v > 0) s.v = Math.max(0, s.v - dt * 0.35);
      },
      // dur 0 wie ein Bett: nachts bis zum Morgen, tagsüber ein Nickerchen (≥ 10 s, bis alles bei 90 ist)
      use: { ads: { energy: 9, [KUS]: 3 }, dur: 0, pose: ID + ':wiege', slots: [12], sitY: 3, stages: ['baby'],
        sfx: ID + ':baby_musicbox' },
    }),
    [ID + ':wickeltisch']: T(22, 20, PS.LAYER.FURN, 'innen', ['wickeltisch', 'baby', 'waschen'], 'bad', 60, {
      sprite: wickelBild, spriteStates: ['dreht'],
      draw: wickeltisch,
      tap(S, o, r) { o.state.v = 1; sfx(ID + ':baby_mobile'); puff(S, o, 'sparkle', r.x + 13, r.y + 3, 3, { spread: 5 }); },
      tick(S, o, dt) { if (o.state.v > 0) o.state.v = Math.max(0, o.state.v - dt * 0.3); },
      use: { ads: { hygiene: 30, [KUS]: 4 }, dur: 4, pose: ID + ':gewickelt', slots: [11], sitY: 14, stages: ['baby', 'kleinkind'],
        sfx: ID + ':baby_powder',
        start(S, c, o) { o.state.v = 1; },
        end(S, c, o, unterbrochen) {
          if (unterbrochen) return;
          const r = rect(S, o);
          puff(S, o, 'sparkle', r.x + 11, r.y + 2, 8, { spread: 7 });
          sfx('sparkle');
        } },
    }),
    [ID + ':kinderwagen']: T(20, 18, PS.LAYER.FURN, 'beides', ['kinderwagen', 'baby'], 'spielen', 60, {
      sprite: wagenBild, spriteStates: ['faehrt'],
      draw: kinderwagen,
      tap(S, o, r) { o.state.wiggle = 1; o.state.v = 0.8; sfx('rock', { pitch: 1.4, volume: 0.6 }); if (o.occ && o.occ[0]) puff(S, o, 'heart', r.cx, r.y, 1, { vy: -12 }); },
      tick(S, o, dt) { if (o.state.v > 0) o.state.v = Math.max(0, o.state.v - dt * 0.4); },
      use: { ads: { energy: 6, [KUS]: 8 }, dur: 8, pose: ID + ':im_wagen', slots: [7], sitY: 7, stages: ['baby', 'kleinkind'] },
    }),
    [ID + ':spieldecke']: T(24, 10, PS.LAYER.SMALL, 'beides', ['spieldecke', 'baby', 'spielzeug'], 'spielen', 61, {
      sprite: deckeBild, spriteStates: ['dreht'],
      draw: spieldecke,
      tap(S, o, r) { o.state.v = 1; sfx(ID + ':baby_mobile', { pitch: 1.2 }); puff(S, o, 'star', r.cx, r.y, 1, { vy: -12 }); },
      tick(S, o, dt) { if (o.state.v > 0) o.state.v = Math.max(0, o.state.v - dt * 0.4); },
      use: { ads: { fun: 10, [KUS]: 5 }, dur: 7, pose: ID + ':strampeln', slots: [13], sitY: 2, stages: ['baby', 'kleinkind'],
        start(S, c, o) { o.state.v = 1; } },
    }),
    [ID + ':hochstuhl']: T(12, 22, PS.LAYER.FURN, 'innen', ['hochstuhl', 'baby', 'essen'], 'essen', 60, {
      sprite: stuhlBild, spriteStates: ['klappert'],
      draw: hochstuhl,
      tap(S, o) { o.state.wiggle = 1; sfx(ID + ':baby_spoon'); },
      use: { ads: { hunger: 14 }, dur: 6, pose: ID + ':hochstuhl', slots: [6], sitY: 11, stages: ['baby', 'kleinkind'],
        sfx: ID + ':baby_spoon' },
    }),
    // Dinge zum Geben (Tag 'ding'): auf eine Figur ziehen = Hand-Ding gleichen Namens
    [ID + ':flasche']: T(7, 11, PS.LAYER.SMALL, 'beides', ['ding', 'baby', 'essen'], 'essen', 61, {
      sprite: ID + ':flasche',
      draw: flasche,
      tap(S, o, r) { o.state.wiggle = 1; sfx('pop', { pitch: 1.3, volume: 0.6 }); puff(S, o, 'bubble', r.cx, r.y + 4, 2, { vy: -8, spread: 1 }); },
    }),
    [ID + ':rassel']: T(8, 10, PS.LAYER.SMALL, 'beides', ['ding', 'baby', 'spielzeug'], 'spielen', 62, {
      sprite: ID + ':rassel',
      draw: rassel,
      tap(S, o) { o.state.wiggle = 1.4; sfx(ID + ':baby_rattle'); },
    }),
    [ID + ':schnuller']: T(10, 10, PS.LAYER.SMALL, 'beides', ['ding', 'baby'], 'spielen', 63, {
      sprite: ID + ':schnuller',
      draw: schnuller,
      tap(S, o) { o.state.wiggle = 1; sfx('pop', { pitch: 1.5, volume: 0.5 }); },
    }),
  };

  // Partikel: Bild p.wachsen:puder (Pivot = Partikelpunkt), sonst wie bisher zwei Rechtecke
  const PUDER = 'p.' + ID + ':puder';
  const particles = {
    // Puder beim Wickeln: weiche, helle Wölkchen
    [ID + ':puder'](A2, p, x, y) {
      const Sp = PS.Sprites;
      if (Sp && Sp.drawable(PUDER) && A2.spr(PUDER, p.x, p.y, false, 'mitte')) return;
      A2.R(x, y, 2, 1, C.white); A2.P(x + 1, y - 1, '#f3e6f0');
    },
  };

  PS.Packs.addTo(ID, { types, items, icons, particles });
})(globalThis.PS = globalThis.PS || {});
