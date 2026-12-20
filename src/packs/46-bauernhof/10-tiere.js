// Pack bauernhof, Teil 2: die Hoftiere als Objekte (keine pets, 01 §3 Nr. 34). Von der Seite gezeichnet
// (03 §2.7), Umriss C.ink, Beine 1–2 px dunkel, Blickrichtung state.dir.
//   pony    28×24  bürsten · füttern · Schleife flechten · reiten (Durchwechseln bei jedem Benutzen);
//                  zweimal schnell antippen: neue Mähnenfarbe; Möhre in der Hand: Pony frisst sie
//   kuh     30×20  melken (wenn Milch da ist), sonst streicheln; Milch kommt in einem halben Tag nach
//   schaf   18×14  scheren (Erwachsene, wenn Wolle da ist), sonst bürsten; Wolle wächst in einem Tag nach
//   schwein 16×10  streicheln; läuft von selbst zur Matschpfütze und suhlt sich
//   huhn    10×10  Körner streuen; pickt; legt Eier in den Stall (20-hof.js)
//   kueken  10×8   piept, folgt der nächsten Henne, wird nach zwei Spieltagen ein Huhn
// Bewegung: type.tick läuft zum Ziel state.mx (−1 = keins), tickSlow wählt neue Ziele um state.hx.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'bauernhof';
  const PONY = ID + ':pony', KUH = ID + ':kuh', SCHAF = ID + ':schaf', SCHWEIN = ID + ':schwein';
  const HUHN = ID + ':huhn', KUEKEN = ID + ':kueken', PFUETZE = ID + ':matschpfuetze';
  const MOEHRE = ID + ':moehre';
  const P_PONY = ID + ':pony_pflegen', P_MELKEN = ID + ':melken', P_PFLEGEN = ID + ':pflegen', P_STREUEN = ID + ':streuen';
  const S_NEIGH = ID + ':farm_neigh', S_MOO = ID + ':farm_moo', S_BAA = ID + ':farm_baa', S_OINK = ID + ':farm_oink';
  const S_CLUCK = ID + ':farm_cluck', S_CHICK = ID + ':farm_chick', S_MILK = ID + ':farm_milk', S_MUD = ID + ':farm_mud';
  const GEHEN = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const GROSS = ['teen', 'erwachsen', 'senior'];

  // Farben (einmal gemischt)
  const sh = (c) => U.mix(c, C.ink, 0.3), li = (c) => U.mix(c, C.white, 0.35);
  const PONY_B = C.wood, PONY_D = sh(C.wood), PONY_L = li(C.wood);
  const MAENEN = ['#fffaf2', C.inkSoft, '#f2c14e', C.pink, C.purple];
  const SCHLEIFEN = [null, C.red, C.blue, C.pink, C.yellow];
  const SATTEL = C.red, SATTEL_D = sh(C.red);
  const KUH_W = C.white, KUH_D = U.mix(C.white, C.ink, 0.22), KUH_F = '#8a5a3c', EUTER = '#f7b3c3', EUTER_D = sh(EUTER);
  const WOLLE = '#f4efe6', WOLLE_D = U.mix(WOLLE, C.ink, 0.18), SCHAF_K = '#4a3d3d', SCHAF_N = '#e6d3c0', SCHAF_ND = sh(SCHAF_N);
  const SCHWEIN_B = C.pink, SCHWEIN_D = '#d97aa3', SCHWEIN_L = li(C.pink);
  const MATSCH = U.mix(C.soil, C.ink, 0.1);
  const HUHN_F = [C.white, '#c8642e'], HUHN_D = [U.mix(C.white, C.ink, 0.2), sh('#c8642e')];
  const KUEKEN_C = C.yellow, KUEKEN_D = U.mix(C.yellow, C.orange, 0.45);
  const HELL = '#ffffff';

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5.4; Frames in art/bauernhof.json, Herkunft im Kopf von art-src/bauernhof.mjs). Alle
  // Tiere schauen im Bild nach rechts. type.sprite liefert den Frame aus dem Zustand, type.spriteOpts die Lage
  // (hd-int): nach links (state.dir < 0) spiegelt der Kern das Bild im eigenen Rechteck, ein Hüpfer (Versatz im
  // Code) versetzt Bild und overlay. overlay legt die Zusätze darüber (Sattel, Schleife, Glanz), gleich gespiegelt.
  // Ist das Bild nicht da, zeichnet draw wie bisher mit Rechtecken (Mischbetrieb bis H3).
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag);
  const mod = (v, n) => (((v | 0) % n) + n) % n;
  const rechts = (s) => !(s.dir < 0);
  // Lage-Angaben für den Kern: ein Objekt für alle Tiere (der Kern liest es sofort aus, keine Zuteilung je Bild)
  const LAGE = { flip: false, dy: 0 };
  /** sprite/spriteOpts/overlay/draw eines Tiers: bild(o, S, night) → Frame, hop(s, S) → Versatz y,
   *  zusatz(x, y, h, s, S, flip), code = alte Zeichnung (Rückfall, solange das Bild fehlt) */
  function hdTier(bild, hop, zusatz, code) {
    const hd = {
      sprite: bild,
      spriteOpts(o, S) {
        const s = o.state;
        LAGE.flip = !rechts(s);
        LAGE.dy = hop ? hop(s, S) : 0;
        return LAGE;
      },
      draw: code,
    };
    if (zusatz) hd.overlay = function (x, y, w, h, s, S) { zusatz(x, y, h, s, S, !rechts(s)); };
    return hd;
  }
  // Frame-Namen einmal bauen (keine Zeichenketten je Bild)
  const namen = (base) => ({ steht: base + '.steht', nickt: base + '.nickt', grast: base + '.grast', lauf: base + '.lauf',
    pickt: base + '.pickt', flattert: base + '.flattert' });
  const PONY_N = [0, 1, 2, 3, 4].map((v) => namen(PONY + '.v' + v));
  const PONY_SATTEL = PONY + '.sattel', PONY_GLANZ = PONY + '.glanz';
  const PONY_SCHLEIFE = [null, 1, 2, 3, 4].map((k) => (k ? PONY + '.schleife.' + k : null));
  const KUH_N = { voll: namen(KUH + '.voll'), leer: namen(KUH + '.leer') };
  const SCHAF_B = { voll: namen(SCHAF + '.voll'), kurz: namen(SCHAF + '.kurz'), geschoren: namen(SCHAF + '.geschoren') };
  const SCHWEIN_N = { sauber: namen(SCHWEIN), matsch: namen(SCHWEIN + '.matsch'), suhlt: SCHWEIN + '.suhlt' };
  const HUHN_N = [namen(HUHN + '.v0'), namen(HUHN + '.v1')];
  const KUEKEN_N = namen(KUEKEN);

  // Pony: grast · läuft (auch beim Reiten) · nickt (Antippen, im Wechsel) · steht (Schweif pendelt, je Pony versetzt)
  function ponyBild(o, S) {
    const s = o.state, n = PONY_N[mod(s.variant, MAENEN.length)], t = S.time;
    if (s.gr && !s.gehen && !s.reiter) return n.grast;
    if (s.gehen) return anim(n.lauf, t);
    if (s.wiggle > 0 && Math.floor(t * 6) % 2) return n.nickt;
    return anim(n.steht, t + o.x * 0.0625);
  }
  function ponyZusatz(x, y, h, s, S, flip) {
    const yb = y + h;
    if (s.reiter) A.spr(PONY_SATTEL, x, yb, flip);
    const k = mod(s.schleife, SCHLEIFEN.length);
    if (k && !(s.gr && !s.gehen && !s.reiter)) A.spr(PONY_SCHLEIFE[k], x, yb, flip);
    if (s.glanz > 0 && Math.floor(S.time * 2) % 2 === 0) A.spr(PONY_GLANZ, x, yb, flip);
  }
  // Kuh: Euter voll (Milch ≥ 0,5) oder leer
  function kuhBild(o, S) {
    const s = o.state, n = s.milch >= 0.5 ? KUH_N.voll : KUH_N.leer, t = S.time;
    if (s.gr && !s.gehen) return n.grast;
    if (s.gehen) return anim(n.lauf, t);
    if (s.wiggle > 0 && Math.floor(t * 5) % 2) return n.nickt;
    return anim(n.steht, t + o.x * 0.043);
  }
  // Schaf: Wolle voll (≥ 0,5), kurz (> 0,2) oder geschoren; hüpft beim Antippen
  function schafBild(o, S) {
    const s = o.state, wo = s.wolle >= 0 ? s.wolle : 1;
    const n = wo >= 0.5 ? SCHAF_B.voll : wo > 0.2 ? SCHAF_B.kurz : SCHAF_B.geschoren;
    if (s.gr && !s.gehen) return n.grast;
    return s.gehen ? anim(n.lauf, S.time) : n.steht;
  }
  const schafHop = (s, S) => (s.wiggle > 0 ? -Math.round(Math.abs(Math.sin(S.time * 10)) * 2) : 0);
  // Schwein: suhlt sich · mit Matschflecken (> 0,05) · sauber
  function schweinBild(o, S) {
    const s = o.state;
    if (s.suhlen > 0) return SCHWEIN_N.suhlt;
    const n = s.matsch > 0.05 ? SCHWEIN_N.matsch : SCHWEIN_N.sauber;
    return s.gehen ? anim(n.lauf, S.time) : n.steht;
  }
  // Huhn: weiß (0) oder braun (1); läuft · flattert (Antippen) · pickt (je Huhn versetzt) · steht
  function huhnBild(o, S) {
    const s = o.state, n = HUHN_N[mod(s.variant, 2)], t = S.time;
    if (s.gehen) return anim(n.lauf, t);
    if (s.wiggle > 0) return n.flattert;
    return Math.floor(t * 1.2 + o.x * 0.37) % 3 === 0 ? n.pickt : n.steht;
  }
  // Küken: läuft oder steht; hüpft beim Antippen
  function kuekenBild(o, S) { return o.state.gehen ? anim(KUEKEN_N.lauf, S.time) : KUEKEN_N.steht; }
  const kuekenHop = (s, S) => (s.wiggle > 0 ? -Math.round(Math.abs(Math.sin(S.time * 12)) * 2) : 0);

  // ---------------------------------------------------------------------------
  // Gespiegelt zeichnen ohne Closures: Ursprung, Breite und Richtung einmal je Bild setzen
  let ox = 0, oy = 0, ow = 0, od = 1;
  function setM(x, y, w, d) { ox = Math.round(x); oy = Math.round(y); ow = w; od = d < 0 ? -1 : 1; }
  function M(dx, dy, w, h, col) { R(od > 0 ? ox + dx : ox + ow - dx - w, oy + dy, w, h, col); }
  function MB(dx, dy, w, h, col) { box(od > 0 ? ox + dx : ox + ow - dx - w, oy + dy, w, h, col); }
  function MP(dx, dy, col) { P(od > 0 ? ox + dx : ox + ow - 1 - dx, oy + dy, col); }

  // ---------------------------------------------------------------------------
  // Logik-Helfer
  const ortVon = (e) => e.loc || PS.Loc.home;
  const sichtbar = (S, o) => PS.Sim.isVisible(S, ortVon(o));
  function puff(S, o, kind, x, y, n, opts) { if (sichtbar(S, o)) PS.Sim.puff(S, ortVon(o), kind, x, y, n, opts); }
  function ton(S, o, name, opts) { if (sichtbar(S, o)) PS.Sim.sfx(name, opts); }
  function rect(o) { return PS.Loc.of(o).objRect(o); }
  const stufe = (c) => PS.Life.stage(c);
  function gross(c) { return GROSS.indexOf(stufe(c)) >= 0; }
  function belegt(o) {
    const q = o.occ;
    if (!q) return false;
    for (let i = 0; i < q.length; i++) if (q[i]) return true;
    return false;
  }
  // Tierliebe Figuren freuen sich mehr (charakter: Eigenschaft tierlieb); ohne gefuehle: nichts
  function freude(S, c, staerke) {
    const lieb = PS.Skills.has(S, c, 'tierlieb');
    PS.Feelings.cause(S, c, 'gluecklich', { staerke: lieb ? 3 : (staerke || 1), quelle: ID });
  }
  function herz(S, o, n) {
    const r = rect(o);
    puff(S, o, 'heart', r.x + r.w / 2, r.y - 2, n || 2, { spread: 6, vy: -16 });
  }

  // Zum Ziel state.mx laufen (type.tick; ohne Allokation)
  function laufen(o, dt, speed) {
    const s = o.state;
    if (o.held || o.fallY != null || !(s.mx >= 0) || belegt(o)) { s.gehen = 0; return; }
    const dx = s.mx - o.x, step = speed * Math.min(dt, 0.5);
    if (Math.abs(dx) <= step) { o.x = s.mx; s.mx = -1; s.gehen = 0; return; }
    s.dir = dx > 0 ? 1 : -1;
    o.x += s.dir * step;
    s.gehen = 1;
  }
  // Ziel x eines Tiers: ganz in einem Zimmer bzw. im Freien (L.placeX, wie beim Laden) und im selben Zimmer
  // wie jetzt, also nie durch eine Wand; sonst −1 (bleibt stehen)
  function zielX(o, x, w) {
    const L = PS.Loc.of(o), z = Math.round(L.placeX(o.level, x, w));
    return L.roomAt(o.level, o.x + w / 2) === L.roomAt(o.level, z + w / 2) ? z : -1;
  }
  // Neues Ziel in der Nähe des Heimplatzes (tickSlow)
  function bummeln(o, w, range, p) {
    const s = o.state;
    if (o.held || belegt(o) || s.reiter) return;
    if (!(s.hx >= 0) || (Math.abs(o.x - s.hx) > range + 30 && !(s.mx >= 0))) s.hx = Math.round(o.x);   // anderswo abgesetzt
    if (!(s.mx >= 0) && U.chance(p)) {
      const lv = PS.Loc.of(o).levels[o.level];
      s.mx = zielX(o, U.clamp(s.hx + U.rand(-range, range), lv.walk[0] - w / 2, lv.walk[1] - w / 2), w);
      s.gr = 0;
    } else if (!(s.mx >= 0) && U.chance(0.12)) s.gr = s.gr ? 0 : 1;
  }
  // Durchwechseln: Tätigkeit merkt sich die Figur zur Laufzeit (_bh, wird nie gespeichert)
  const akt = (c) => (c && c._bh) || 0;

  // ---------------------------------------------------------------------------
  // Pony
  function drawPony(x, y, w, h, s, S, o) {
    setM(x, y, w, s.dir);
    const t = S.time, walk = s.gehen ? Math.floor(t * 4) % 2 : 0;
    const mane = MAENEN[(s.variant | 0) % MAENEN.length];
    const sw = Math.floor(t * 0.8 + x * 0.05) % 2;
    // Schweif
    M(0, 9 + sw, 2, 7, mane); MP(2, 8, mane);
    // Beine (hinten, vorne) mit Hufen
    M(4, 17, 2, 6 - walk, PONY_D); M(4, 23 - walk, 2, 1, C.ink);
    M(8, 17, 2, 5 + walk, PONY_D); M(8, 22 + walk, 2, 1, C.ink);
    M(17, 17, 2, 5 + walk, PONY_D); M(17, 22 + walk, 2, 1, C.ink);
    M(21, 17, 2, 6 - walk, PONY_D); M(21, 23 - walk, 2, 1, C.ink);
    // Körper
    MB(3, 8, 20, 10, PONY_B);
    M(4, 9, 18, 1, PONY_L); M(4, 16, 18, 1, PONY_D);
    if (s.reiter) { M(9, 7, 8, 3, SATTEL); M(9, 9, 8, 1, SATTEL_D); M(12, 10, 1, 4, C.inkSoft); }
    if (s.glanz > 0 && Math.floor(t * 2) % 2 === 0) { MP(8, 10, HELL); MP(15, 11, HELL); MP(11, 13, HELL); }
    if (s.gr && !s.gehen && !s.reiter) {
      // grast: Kopf unten
      MB(19, 9, 5, 9, PONY_B);
      MB(21, 16, 7, 6, PONY_B); M(25, 19, 2, 2, PONY_D); MP(23, 17, C.ink);
      M(18, 9, 2, 7, mane);
    } else {
      const nod = s.wiggle > 0 ? Math.floor(t * 6) % 2 : 0;
      MB(18, 3, 6, 9, PONY_B);
      MB(21, 1 + nod, 7, 6, PONY_B);
      M(26, 4 + nod, 2, 2, PONY_D); MP(23, 3 + nod, C.ink);
      M(21, nod - 1, 1, 2, C.ink); M(22, nod - 1, 1, 1, PONY_D);
      M(17, 2, 2, 9, mane); M(20, 1 + nod, 2, 2, mane);
      const sch = SCHLEIFEN[(s.schleife | 0) % SCHLEIFEN.length];
      if (sch) { M(16, 4, 2, 2, sch); MP(15, 3, sch); MP(15, 6, sch); }
    }
  }

  function ponyTap(S, o, r) {
    const s = o.state;
    if (s.wiggle > 0.25) {   // zweimal schnell: neue Mähnenfarbe
      s.variant = ((s.variant | 0) + 1) % MAENEN.length;
      puff(S, o, 'sparkle', r.x + r.w - 8, r.y + 4, 6, { spread: 5, color: MAENEN[s.variant] });
      ton(S, o, 'sparkle');
    }
    s.wiggle = 1;
    s.gr = 0;
    ton(S, o, S_NEIGH, { pitch: U.rand(0.94, 1.06), volume: 0.8 });
    puff(S, o, 'heart', r.x + r.w - 6, r.y, 1, { vy: -14 });
  }

  const ponyUse = {
    need: 'fun', rate: 12, dur: 7, pose: P_PONY, slots: [-5], stages: GEHEN, sfx: S_NEIGH,
    appeal(S, c) { return gross(c) ? 0.9 : 1.5; },
    start(S, c, o) {
      const s = o.state;
      let a = ((s.akt | 0) + 1) % 4;       // 0 bürsten, 1 füttern, 2 flechten, 3 reiten
      if (a === 3 && gross(c) && stufe(c) !== 'teen') a = 0;   // Erwachsene sind zu groß zum Reiten
      if (c.item === MOEHRE) a = 1;        // wer eine Möhre hat, füttert
      s.akt = a; s.gr = 0; s.mx = -1;
      c._bh = a;
      if (a === 3) { s.reiter = 1; s.rx = o.x; s.rt = 0; }
    },
    end(S, c, o, interrupted) {
      const s = o.state, a = akt(c);
      c._bh = 0;
      if (s.reiter) { s.reiter = 0; o.x = s.rx; }
      if (interrupted) return;
      const r = rect(o);
      if (a === 0) { s.glanz = 90; puff(S, o, 'sparkle', r.x + 12, r.y + 10, 8, { spread: 9 }); }
      if (a === 1) {
        if (c.item === MOEHRE) PS.Sim.take(S, c);
        herz(S, o, 3);
        ton(S, o, S_NEIGH, { pitch: 1.1 });
      }
      if (a === 2) {
        s.schleife = ((s.schleife | 0) % 4) + 1;
        puff(S, o, 'sparkle', r.x + r.w - 10, r.y + 4, 6, { spread: 4, color: SCHLEIFEN[s.schleife] });
        ton(S, o, 'sparkle');
      }
      if (a === 3) PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });
      freude(S, c, 2);
    },
  };

  // Möhre in der Hand auf das Pony ziehen: Pony frisst sie (02 §4.20 receive)
  function ponyReceive(S, o, c) {
    if (c.item !== MOEHRE) return false;
    if (!PS.Sim.take(S, c)) return false;
    o.state.wiggle = 1;
    herz(S, o, 3);
    ton(S, o, 'eat', { pitch: 1.2 });
    ton(S, o, S_NEIGH, { pitch: 1.1, volume: 0.7 });
    freude(S, c, 2);
    return true;
  }

  // ---------------------------------------------------------------------------
  // Kuh
  function drawKuh(x, y, w, h, s, S) {
    setM(x, y, w, s.dir);
    const walk = s.gehen ? Math.floor(S.time * 4) % 2 : 0;
    const sw = Math.floor(S.time * 0.7 + x * 0.03) % 2;
    M(1, 4, 1, 8, KUH_D); M(0 + sw, 11, 2, 2, KUH_F);                       // Schwanz
    M(4, 14, 2, 5 - walk, KUH_D); M(4, 19 - walk, 2, 1, C.ink);
    M(8, 14, 2, 4 + walk, KUH_D); M(8, 18 + walk, 2, 1, C.ink);
    M(19, 14, 2, 4 + walk, KUH_D); M(19, 18 + walk, 2, 1, C.ink);
    M(23, 14, 2, 5 - walk, KUH_D); M(23, 19 - walk, 2, 1, C.ink);
    MB(2, 3, 23, 12, KUH_W);
    M(3, 4, 21, 1, HELL); M(3, 13, 21, 1, KUH_D);
    M(6, 6, 5, 4, KUH_F); M(14, 8, 4, 4, KUH_F); M(11, 4, 3, 2, KUH_F); M(19, 5, 3, 3, KUH_F);
    if (s.milch >= 0.5) M(12, 15, 6, 3, EUTER); else M(13, 15, 4, 2, EUTER);
    if (s.gr && !s.gehen) {
      MB(22, 10, 7, 8, KUH_W); M(25, 15, 4, 3, EUTER); MP(24, 12, C.ink); MP(23, 9, C.greyLight);
    } else {
      const nod = s.wiggle > 0 ? Math.floor(S.time * 5) % 2 : 0;
      MB(23, 1 + nod, 7, 8, KUH_W);
      M(24, 1 + nod, 2, 2, KUH_F);
      M(26, 5 + nod, 4, 3, EUTER); MP(28, 6 + nod, EUTER_D);
      MP(25, 3 + nod, C.ink);
      MP(24, nod, C.greyLight); MP(28, nod, C.greyLight);
      M(21, 2 + nod, 2, 1, KUH_W);
      M(23, 9, 2, 2, C.yellow);                                             // Glöckchen
    }
  }

  const kuhUse = {
    need: 'fun', rate: 9, dur: 6, pose: P_MELKEN, slots: [12], stages: GEHEN, sfx: S_MOO,
    start(S, c, o) { const s = o.state; s.mx = -1; s.gr = 0; c._bh = s.milch >= 0.5 ? 1 : 0; },
    end(S, c, o, interrupted) {
      const a = akt(c);
      c._bh = 0;
      if (interrupted) return;
      if (a === 1) {
        o.state.milch = 0;
        const hof = PS.Packs.def(ID).api;
        if (!PS.Sim.give(S, c, ID + ':milch', { from: o })) hof.liefern(S, 'milch', 1);
        const r = rect(o);
        puff(S, o, 'sparkle', r.x + r.w / 2, r.y + 8, 6, { spread: 8 });
        ton(S, o, 'sparkle');
      } else herz(S, o, 2);
      freude(S, c, 1);
    },
  };

  // ---------------------------------------------------------------------------
  // Schaf
  function drawSchaf(x, y, w, h, s, S) {
    const hop = s.wiggle > 0 ? -Math.round(Math.abs(Math.sin(S.time * 10)) * 2) : 0;
    setM(x, y + hop, w, s.dir);
    const walk = s.gehen ? Math.floor(S.time * 5) % 2 : 0;
    M(4, 10, 1, 4 - walk, SCHAF_K); M(6, 10, 1, 3 + walk, SCHAF_K);
    M(11, 10, 1, 3 + walk, SCHAF_K); M(13, 10, 1, 4 - walk, SCHAF_K);
    const wo = s.wolle >= 0 ? s.wolle : 1;
    if (wo >= 0.5) {
      MB(1, 2, 15, 9, WOLLE);
      M(3, 1, 3, 1, C.ink); M(8, 1, 3, 1, C.ink); M(3, 2, 3, 1, WOLLE); M(8, 2, 3, 1, WOLLE);
      M(2, 3, 4, 1, HELL); M(2, 9, 13, 1, WOLLE_D); M(0, 4, 1, 2, WOLLE);
    } else {
      MB(3, 4, 11, 7, SCHAF_N);
      if (wo > 0.2) { M(4, 5, 3, 1, WOLLE); M(9, 5, 3, 1, WOLLE); }
      M(4, 9, 9, 1, SCHAF_ND);
    }
    if (s.gr && !s.gehen) { MB(13, 6, 5, 6, SCHAF_K); MP(15, 8, C.white); }
    else { MB(13, 2, 5, 6, SCHAF_K); MP(15, 4, C.white); M(12, 3, 1, 1, SCHAF_K); MP(13, 1, WOLLE); }
  }

  const schafUse = {
    need: 'fun', rate: 10, dur: 6, pose: P_PFLEGEN, slots: [-4], stages: GEHEN, sfx: S_BAA,
    start(S, c, o) {
      const s = o.state;
      s.mx = -1; s.gr = 0;
      c._bh = s.wolle >= 0.6 && gross(c) ? 1 : 2;   // 1 scheren (nur Große), 2 bürsten
    },
    end(S, c, o, interrupted) {
      const a = akt(c);
      c._bh = 0;
      if (interrupted) return;
      const r = rect(o);
      if (a === 1) {
        o.state.wolle = 0;
        if (!PS.Sim.give(S, c, ID + ':wolle', { from: o })) PS.Packs.def(ID).api.liefern(S, 'wolle', 1);
        puff(S, o, ID + ':wolle', r.x + r.w / 2, r.y + 4, 8, { spread: 7, vy: -20, g: 60, life: 1.4 });
      } else herz(S, o, 2);
      o.state.wiggle = 1;
      ton(S, o, S_BAA, { pitch: 1.1 });
      freude(S, c, 1);
    },
  };

  // ---------------------------------------------------------------------------
  // Schwein
  function drawSchwein(x, y, w, h, s, S) {
    setM(x, y, w, s.dir);
    if (s.suhlen > 0) {
      // liegt gemütlich im Matsch
      MB(1, 4, 14, 6, SCHWEIN_B); M(2, 5, 10, 1, SCHWEIN_L);
      M(13, 6, 3, 3, SCHWEIN_D); MP(11, 6, C.ink); M(10, 3, 2, 2, SCHWEIN_D);
      M(3, 8, 3, 1, MATSCH); M(8, 7, 3, 2, MATSCH);
      return;
    }
    const walk = s.gehen ? Math.floor(S.time * 5) % 2 : 0;
    M(3, 8, 2, 2 - walk, SCHWEIN_D); M(5, 8, 2, 1 + walk, SCHWEIN_D);
    M(10, 8, 2, 1 + walk, SCHWEIN_D); M(12, 8, 2, 2 - walk, SCHWEIN_D);
    MB(1, 1, 14, 8, SCHWEIN_B);
    M(2, 2, 10, 1, SCHWEIN_L); M(2, 7, 12, 1, SCHWEIN_D);
    M(14, 4, 2, 3, SCHWEIN_D); MP(15, 5, C.inkSoft);
    MP(12, 3, C.ink);
    M(10, 0, 2, 2, SCHWEIN_D);
    MP(0, 2, SCHWEIN_D); MP(0, 1, SCHWEIN_D); MP(1, 0, SCHWEIN_D);
    if (s.matsch > 0.05) { M(4, 5, 2, 2, MATSCH); M(8, 3, 2, 1, MATSCH); M(6, 7, 3, 1, MATSCH); }
  }

  const schweinUse = {
    need: 'fun', rate: 10, dur: 5, pose: P_PFLEGEN, slots: [-4, 20], stages: GEHEN, sfx: S_OINK,
    start(S, c, o) { o.state.mx = -1; c._bh = 0; },
    end(S, c, o, interrupted) {
      if (interrupted) return;
      herz(S, o, 2);
      o.state.wiggle = 1;
      ton(S, o, S_OINK, { pitch: 1.15 });
      freude(S, c, 1);
    },
  };

  // ---------------------------------------------------------------------------
  // Huhn und Küken
  function drawHuhn(x, y, w, h, s, S, o) {
    setM(x, y, w, s.dir);
    const v = (s.variant | 0) % 2, col = HUHN_F[v], dk = HUHN_D[v];
    const peck = !s.gehen && Math.floor(S.time * 1.2 + x * 0.37) % 3 === 0;
    const walk = s.gehen ? Math.floor(S.time * 6) % 2 : 0;
    M(3, 9 - walk, 1, 1 + walk, C.orange); M(5, 8 + walk, 1, 2 - walk, C.orange);
    M(0, 1, 2, 4, dk);
    MB(1, 3, 8, 6, col);
    M(3, 5, 3, 2, dk);
    if (peck) {
      MB(6, 5, 4, 4, col); MP(7, 4, C.red); MP(8, 4, C.red); MP(9, 7, C.orange); MP(8, 6, C.ink);
    } else {
      MB(6, 0, 4, 4, col); MP(7, -1, C.red); MP(8, -1, C.red); MP(9, 2, C.orange); MP(8, 1, C.ink); MP(9, 3, C.red);
    }
    if (s.wiggle > 0) { MP(0, 0, HELL); MP(2, 1, HELL); }   // flattert
  }

  function drawKueken(x, y, w, h, s, S) {
    setM(x, y, w, s.dir);
    const hop = s.wiggle > 0 ? -Math.round(Math.abs(Math.sin(S.time * 12)) * 2) : 0;
    const walk = s.gehen ? Math.floor(S.time * 8) % 2 : 0;
    oy += hop;
    M(3, 7, 1, 1, C.orange); M(5 + walk, 7, 1, 1, C.orange);
    MB(2, 3, 6, 5, KUEKEN_C);
    MB(5, 1, 4, 4, KUEKEN_C);
    M(3, 5, 2, 1, KUEKEN_D);
    MP(9, 3, C.orange); MP(7, 2, C.ink);
  }

  const huhnUse = {
    need: 'fun', rate: 8, dur: 5, pose: P_STREUEN, slots: [-6], stages: GEHEN, sfx: S_CLUCK,
    start(S, c, o) { o.state.mx = -1; },
    end(S, c, o, interrupted) {
      if (interrupted) return;
      o.state.wiggle = 1;
      herz(S, o, 1);
      freude(S, c, 1);
    },
  };

  // ---------------------------------------------------------------------------
  // Posen (02 §4.5). arms liefert feste Listen (keine Allokation je Bild).
  const ARME = [[0, 0], [0, 1], [1, 0], [1, 1]];
  const arme = (l, r) => ARME[(l ? 2 : 0) + (r ? 1 : 0)];
  const ANKER = { x: 0, y: 0 };
  function boden(o) { return PS.Loc.of(o).floorY(o.level); }
  // Zusatz-Bilder der Posen (pose.<name>.over.<teil>, Pivot = Hand bzw. Fußpunkt), gespiegelt wie Hand-Dinge;
  // ohne Bild die alte Zeichnung
  const over = (pose, teil) => 'pose.' + pose + '.over' + (teil ? '.' + teil : '');
  const PONY_OVER = [over(P_PONY, 'buerste'), over(P_PONY, 'moehre'), over(P_PONY, 'schleife')];
  const MELK_SCHEMEL = over(P_MELKEN, 'schemel'), MELK_EIMER = over(P_MELKEN, 'eimer');
  const PFLEGE_OVER = [null, over(P_PFLEGEN, 'schere'), over(P_PFLEGEN, 'buerste')];
  const STREU_OVER = over(P_STREUEN);

  const poses = {
    [P_PONY]: {   // neben dem Pony hocken (bürsten, füttern, flechten) oder oben sitzen (reiten)
      sitting: true, face: 'happy',
      arms(t, c) {
        const a = akt(c);
        if (a === 3) return arme(1, 1);
        if (a === 1) return arme(0, 1);
        if (a === 2) { const k = Math.floor(t * 3) % 2; return arme(k, k); }
        return arme(0, Math.floor(t * 3) % 2);
      },
      bob(t, c) { return akt(c) === 3 ? Math.round(Math.sin(t * 6)) : 0; },
      anchor(S, c, o) {
        if (akt(c) !== 3 || !o) return null;
        ANKER.x = Math.round(o.x + 13);
        ANKER.y = boden(o) - 13;
        return ANKER;
      },
      overlay(S, c, F) {
        const a = akt(c), hx = F.handR.x, hy = F.handR.y;
        if (a < 3 && A.spr(PONY_OVER[a], hx, hy, c.dir < 0)) return;
        if (a === 0) { R(hx, hy - 1, 3, 2, C.blue); R(hx, hy + 1, 3, 1, C.woodLight); }
        else if (a === 1) { R(hx, hy - 3, 1, 4, C.orange); P(hx, hy - 4, C.green); }
        else if (a === 2) { R(hx, hy - 1, 2, 2, C.red); }
      },
      fx: { every: 1.4, run(S, c, o) {
        const a = akt(c), r = rect(o);
        if (a === 3) { if (U.chance(0.4)) ton(S, o, S_NEIGH, { volume: 0.5, pitch: U.rand(0.95, 1.1) }); puff(S, o, 'star', c.x, c.y - 30, 1, { vy: -12 }); }
        else if (a === 1) { ton(S, o, 'eat', { pitch: 1.2, volume: 0.5 }); }
        else puff(S, o, 'sparkle', r.x + 10 + U.randi(0, 8), r.y + 10, 2, { spread: 3 });
      } },
    },
    [P_MELKEN]: {   // auf dem Schemel an der Kuh
      sitting: true, face: 'happy',
      arms(t, c) {
        if (akt(c) === 1) { const k = Math.floor(t * 4) % 2; return arme(k, 1 - k); }
        return arme(0, Math.floor(t * 2) % 2);
      },
      overlay(S, c, F) {
        const mit = akt(c) === 1, flip = c.dir < 0;
        if (!A.spr(MELK_SCHEMEL, F.x, F.y, flip)) { R(F.x - 3, F.y - 2, 7, 1, C.wood); P(F.x - 2, F.y - 1, C.woodDark); P(F.x + 2, F.y - 1, C.woodDark); }
        if (mit && !A.spr(MELK_EIMER, F.handR.x, F.y, flip)) { box(F.handR.x + 1, F.y - 5, 5, 5, C.grey); R(F.handR.x + 2, F.y - 4, 3, 1, C.white); }
      },
      fx: { every: 0.8, run(S, c, o) {
        if (akt(c) === 1) {
          puff(S, o, ID + ':milch', c.x + 5, c.y - 5, 2, { vy: 10, vx: 0, life: 0.5, g: 80, floor: c.y - 2 });
          if (U.chance(0.5)) ton(S, o, S_MILK, { volume: 0.6, pitch: U.rand(0.9, 1.1) });
        } else if (U.chance(0.5)) herz(S, o, 1);
      } },
    },
    [P_PFLEGEN]: {   // Schaf scheren oder bürsten, Schwein streicheln
      face: 'happy',
      arms(t, c) { return arme(0, Math.floor(t * 3) % 2); },
      overlay(S, c, F) {
        const a = akt(c), hx = F.handR.x, hy = F.handR.y;
        if ((a === 1 || a === 2) && A.spr(PFLEGE_OVER[a], hx, hy, c.dir < 0)) return;
        if (a === 1) { R(hx, hy - 2, 1, 3, C.greyDark); R(hx + 1, hy - 2, 1, 3, C.grey); }
        else if (a === 2) { R(hx, hy - 1, 3, 2, C.blue); R(hx, hy + 1, 3, 1, C.woodLight); }
      },
      fx: { every: 1.0, run(S, c, o) {
        const r = rect(o);
        if (akt(c) === 1) puff(S, o, ID + ':wolle', r.x + r.w / 2, r.y + 3, 3, { spread: 6, vy: -16, g: 50, life: 1.2 });
        else if (U.chance(0.6)) herz(S, o, 1);
      } },
    },
    [P_STREUEN]: {   // Körner für die Hühner
      face: 'happy',
      arms(t) { return arme(0, Math.floor(t * 2) % 2); },
      overlay(S, c, F) {
        if (A.spr(STREU_OVER, F.handL.x, F.handL.y, c.dir < 0)) return;
        R(F.handL.x - 2, F.handL.y - 2, 3, 3, C.woodLight); P(F.handL.x - 1, F.handL.y - 3, '#e8c77f');
      },
      fx: { every: 0.9, run(S, c, o) {
        puff(S, o, ID + ':korn', c.x + 6, c.y - 12, 4, { spread: 4, vy: -10, g: 160, life: 0.9, floor: c.y });
        if (U.chance(0.35)) ton(S, o, S_CLUCK, { volume: 0.5, pitch: U.rand(0.95, 1.15) });
      } },
    },
  };

  // ---------------------------------------------------------------------------
  // Typen
  // hd: sprite/spriteOpts/overlay/draw aus hdTier (draw = die alte Zeichnung als Rückfall)
  const tier = (w, h, extra, hd) => Object.assign({
    w, h, movable: true, place: 'aussen', layer: PS.LAYER.SMALL, tags: ['tier', 'bauernhof'],
    persist: ['hx', 'variant'], resetOnLoad: { mx: -1, gehen: 0 },
  }, extra, hd);
  const st = (extra) => Object.assign({ hx: -1, mx: -1, dir: 1, gehen: 0, gr: 0, variant: 0 }, extra);

  const types = {
    [PONY]: tier(28, 24, {
      layer: PS.LAYER.FURN, tags: ['tier', 'pony', 'bauernhof'],
      state: st({ schleife: 0, akt: 0, glanz: 0, reiter: 0, rx: 0, rt: 0 }),
      persist: ['hx', 'variant', 'schleife', 'akt'], resetOnLoad: { mx: -1, gehen: 0, reiter: 0 },
      tap: ponyTap, use: ponyUse, receive: ponyReceive,
      tick(S, o, dt) {
        const s = o.state;
        if (s.glanz > 0) s.glanz = Math.max(0, s.glanz - dt);
        if (s.reiter) {   // sanfter Schritt hin und her, Reiterin oben (Pose anchor)
          s.rt += dt;
          o.x = PS.Loc.of(o).placeX(o.level, s.rx + Math.round(Math.sin(s.rt * 0.8) * 9), 28);
          s.dir = Math.cos(s.rt * 0.8) >= 0 ? 1 : -1;
          s.gehen = 1;
          return;
        }
        laufen(o, dt, 9);
      },
    }, hdTier(ponyBild, null, ponyZusatz, drawPony)),
    [KUH]: tier(30, 20, {
      layer: PS.LAYER.FURN, skill: 'gaertnern', tags: ['tier', 'kuh', 'bauernhof'],
      state: st({ milch: 1 }), persist: ['hx', 'variant', 'milch'],
      use: kuhUse,
      tap(S, o, r) { o.state.wiggle = 1; o.state.gr = 0; ton(S, o, S_MOO, { pitch: U.rand(0.95, 1.05) }); puff(S, o, 'flower', r.x + r.w - 4, r.y, 1, { vy: -14 }); },
      tick(S, o, dt) { laufen(o, dt, 5); },
    }, hdTier(kuhBild, null, null, drawKuh)),
    [SCHAF]: tier(18, 14, {
      skill: 'gaertnern', tags: ['tier', 'schaf', 'bauernhof'],
      state: st({ wolle: 1 }), persist: ['hx', 'variant', 'wolle'],
      use: schafUse,
      tap(S, o, r) { o.state.wiggle = 1; ton(S, o, S_BAA, { pitch: U.rand(0.95, 1.1) }); if (o.state.wolle >= 0.5) puff(S, o, ID + ':wolle', r.cx, r.y + 2, 2, { vy: -12, g: 40, life: 1.2 }); },
      tick(S, o, dt) { laufen(o, dt, 8); },
    }, hdTier(schafBild, schafHop, null, drawSchaf)),
    [SCHWEIN]: tier(16, 10, {
      tags: ['tier', 'schwein', 'bauernhof'],
      state: st({ matsch: 0, suhlen: 0, zp: 0 }), persist: ['hx', 'variant', 'matsch'], resetOnLoad: { mx: -1, gehen: 0, suhlen: 0, zp: 0 },
      use: schweinUse,
      tap(S, o, r) {
        const s = o.state;
        s.wiggle = 1;
        ton(S, o, S_OINK, { pitch: U.rand(0.95, 1.1) });
        if (s.matsch > 0.05) puff(S, o, ID + ':matsch', r.cx, r.y + 3, 5, { spread: 6, vy: -30, g: 160, life: 0.9, floor: r.y + r.h });
        else puff(S, o, 'heart', r.cx, r.y, 1, { vy: -14 });
      },
      tick(S, o, dt) {
        const s = o.state;
        if (s.suhlen > 0) { s.suhlen = Math.max(0, s.suhlen - dt); return; }
        const war = s.mx >= 0;
        laufen(o, dt, 10);
        if (war && !(s.mx >= 0) && s.zp) {   // an der Pfütze angekommen: suhlen
          s.zp = 0; s.suhlen = 12; s.matsch = 1;
          ton(S, o, S_MUD, { volume: 0.6 });
          const r = rect(o);
          puff(S, o, ID + ':matsch', r.cx || r.x + 8, r.y + 4, 6, { spread: 8, vy: -30, g: 160, life: 0.9, floor: r.y + r.h });
        }
      },
    }, hdTier(schweinBild, null, null, drawSchwein)),
    [HUHN]: tier(10, 10, {
      tags: ['tier', 'huhn', 'bauernhof'],
      catalog: { group: 'draussen', order: 60, price: 4 },
      use: huhnUse, state: st({}),
      tap(S, o, r) {
        o.state.wiggle = 1;
        ton(S, o, S_CLUCK, { pitch: U.rand(0.95, 1.12) });
        puff(S, o, ID + ':feder', r.cx, r.y + 2, 3, { spread: 4, vy: -24, g: 40, life: 1.6, floor: r.y + r.h });
      },
      tick(S, o, dt) { laufen(o, dt, 14); },
    }, hdTier(huhnBild, null, null, drawHuhn)),
    [KUEKEN]: tier(10, 8, {
      tags: ['tier', 'kueken', 'bauernhof'],
      state: st({ alter: 0 }), persist: ['hx', 'variant', 'alter'],
      tap(S, o, r) { o.state.wiggle = 1; ton(S, o, S_CHICK, { pitch: U.rand(0.95, 1.1) }); puff(S, o, 'sparkle', r.cx, r.y, 2, { spread: 3 }); },
      tick(S, o, dt) { laufen(o, dt, 16); },
    }, hdTier(kuekenBild, kuekenHop, null, drawKueken)),
  };

  // ---------------------------------------------------------------------------
  // Langsamer Takt (1×/Spielsekunde): Ziele wählen, Milch und Wolle wachsen, Schwein sucht die Pfütze,
  // Küken folgen der Henne. Schleifen über alle Objekte nur hier (02 §8).
  function naechste(S, o, type, maxD) {
    let best = null, bd = maxD;
    const loc = ortVon(o);
    for (const x of S.objects) {
      if (x.type !== type || x === o || x.held || ortVon(x) !== loc || x.level !== o.level) continue;
      const d = Math.abs(x.x - o.x);
      if (d < bd) { bd = d; best = x; }
    }
    return best;
  }

  function tickSlow(S) {
    for (const o of S.objects) {
      const s = o.state;
      switch (o.type) {
        case PONY: bummeln(o, 28, 22, 0.08); break;
        case KUH:
          if (s.milch < 1) s.milch = Math.min(1, (s.milch || 0) + 1 / 240);
          bummeln(o, 30, 12, 0.05);
          break;
        case SCHAF:
          if (s.wolle < 1) s.wolle = Math.min(1, (s.wolle || 0) + 1 / 480);
          bummeln(o, 18, 18, 0.08);
          break;
        case SCHWEIN:
          if (s.matsch > 0) s.matsch = Math.max(0, s.matsch - 1 / 240);
          if (s.suhlen > 0 || o.held || belegt(o)) break;
          if (!(s.mx >= 0) && U.chance(0.04)) {
            const pf = naechste(S, o, PFUETZE, 140);
            if (pf) { s.mx = zielX(o, pf.x + 7, 16); s.zp = s.mx >= 0 ? 1 : 0; if (s.zp) break; }
          }
          if (!s.zp) bummeln(o, 16, 20, 0.07);
          break;
        case HUHN: bummeln(o, 10, 22, 0.18); break;
        case KUEKEN: {
          s.alter = (s.alter || 0) + 1;
          if (o.held || belegt(o)) break;
          const henne = naechste(S, o, HUHN, 200);
          if (henne && Math.abs(henne.x - o.x) > 10 && U.chance(0.5)) s.mx = zielX(o, henne.x + (henne.x > o.x ? -8 : 8), 10);
          else bummeln(o, 10, 10, 0.1);
          break;
        }
        default:
      }
    }
  }

  PS.Packs.addTo(ID, { types, poses, tickSlow });
})(globalThis.PS = globalThis.PS || {});
