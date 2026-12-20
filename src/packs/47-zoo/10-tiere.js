// Pack „Zoo“, Teil 2: Tiere und Gehege (Objekte, keine pets). Kunststücke: state.trick/tv (gesetzt in tap und
// tickSlow), Bewegung im Bild aus S.time; Zeichnen ohne Zufall und ohne Allokation, ≤ 60 Rechtecke je Ding.
// HD (plan/04 §5.4, Bilder art/zoo.json): Gehege und Automat haben sprite (Grundbild ohne bewegte Teile) und
// overlay (bewegte Teile als eigene Frames über A.spr, Wasserwellen als R2). Ziege und Kaninchen schauen in
// Laufrichtung: ihr sprite liefert { name, flip, dx } (hd-int, drawObject spiegelt). Der Affenbaum hat spriteTheme
// (Krone in den Laubfarben der Jahreszeit). Die alten draw-Funktionen bleiben bis H3 als Rückfall.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'zoo';
  const N = (k) => ID + ':' + k;
  const API = (PS.Packs.def(ID) || {}).api || {};

  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const KINDER = ['kleinkind', 'kind'];
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const sichtbar = (S, o) => PS.Sim.isVisible(S, o.loc);
  function puff(S, o, kind, x, y, n, opts) { if (sichtbar(S, o)) PS.Sim.puff(S, o.loc, kind, x, y, n, opts); }
  // Ton etwas später, nur wo jemand zuschaut (tap läuft auch aus use.end, etwa die Karte)
  function spaeter(S, o, d, name, opts) { if (PS.Sim.isVisible(S, o.loc)) PS.Sim.later(S, d, name, opts); }

  // Farben (einmal gemischt)
  const sh = (c, t) => U.mix(c, C.ink, t || 0.3);
  const li = (c, t) => U.mix(c, C.white, t || 0.35);
  const ZIEGE = ['#f4efe6', '#c99a6b'], ZIEGE_D = [sh('#f4efe6', 0.2), sh('#c99a6b')], ZIEGE_L = ['#ffffff', li('#c99a6b')];
  const HORN = '#d9cbb8';
  const HASE = ['#e8d8c8', '#b9b4c2'], HASE_D = [sh('#e8d8c8', 0.25), sh('#b9b4c2')];
  const GIR = '#f2c063', GIR_D = sh(GIR, 0.25), GIR_L = li(GIR), GIR_F = '#b8763a', MAEHNE = C.brown;
  const ELE = C.grey, ELE_D = C.greyDark, ELE_L = C.greyLight, OHR = '#e8b8c8';
  const ROBBE = '#7f8aa3', ROBBE_D = sh('#7f8aa3'), ROBBE_L = '#c3cada';
  const FELS = '#d8cfc4', FELS_L = li('#d8cfc4', 0.4);
  const PING = '#4a3d3d', PING_L = '#6e6070';
  const AFFE = C.brown, AFFE_D = sh(C.brown), GESICHT = '#e8c4a0';
  const FLAM = C.pink, FLAM_D = '#e0779f', FLAM_L = li(C.pink, 0.4);
  const PANZER = '#4f9a5a', PANZER_D = sh('#4f9a5a'), PANZER_L = li('#4f9a5a'), HAUT = '#a8c66c';
  const WASSER = '#7fc8f0', WASSER_D = U.mix('#7fc8f0', C.blue, 0.45), WASSER_L = '#cfefff';
  const EIS_W = '#e6f4fb', EIS_D = U.mix('#e6f4fb', C.blue, 0.25);
  const STEIN = C.stone, STEIN_D = sh(C.stone), STEIN_L = li(C.stone);
  const SAND = '#f5dc9b', SAND_D = sh(SAND, 0.2);
  const ROT = C.red, ROT_D = sh(C.red), ROT_L = li(C.red), KORN = '#e8c77f';
  const SEIL = '#f1e2c0', HOLZ = C.wood, HOLZ_D = C.woodDark, HOLZ_L = C.woodLight;
  const SCHILF = C.grassDark;

  // Helfer
  // gespiegelt: d > 0 schaut nach rechts, dx ab der linken Kante (Breite w)
  function rr(x0, w, d, dx, y, ww, hh, col) { R(d > 0 ? x0 + dx : x0 + w - dx - ww, y, ww, hh, col); }
  function bb(x0, w, d, dx, y, ww, hh, col) { box(d > 0 ? x0 + dx : x0 + w - dx - ww, y, ww, hh, col); }
  const tri = (t, n) => { const k = t - Math.floor(t / (2 * n)) * 2 * n; return k < n ? k : 2 * n - k; };   // Zickzack 0..n

  // HD-Bilder: Frame-Namen einmal gebaut (kein String je Bild), Animationen über frameTags
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag);
  const spr = A.spr;
  // Tiere schauen im Bild nach rechts; dir < 0 spiegelt (sprite → { name, flip, dx }, hd-int). Das gespiegelte Bild
  // endet an der rechten Kante x + w (der Rand für Halm und Umriss liegt dann links, wie bei den gespiegelten
  // Rechtecken). Ohne Anker-Slice spiegelt drawObject im eigenen Rechteck: dx = w − Bildbreite schiebt es dorthin;
  // mit Anker-Slice setzt der Kern selbst bei x + w an (dx = 0). Je Frame einmal gerechnet, ohne Allokation.
  const VERSATZ = {};
  function versatz(name, w) {
    let v = VERSATZ[name];
    if (v == null) {
      const fr = PS.Sprites && PS.Sprites.frame(name);
      if (!fr) return 0;
      v = VERSATZ[name] = fr.pivot ? 0 : w - fr.sw / PS.RES;
    }
    return v;
  }
  const LAGE = { name: '', flip: true, dx: 0 };
  function blick(name, s, w) {
    if (!(s.dir < 0)) return name;
    LAGE.name = name; LAGE.dx = versatz(name, w);
    return LAGE;
  }
  function tierNamen(pre) {
    return { ruhig: pre, lauf: pre + '.lauf', lauf1: pre + '.lauf.1', mampf: pre + '.mampf', nicken: pre + '.nicken',
      hops: pre + '.hops', ohr: pre + '.ohr' };
  }
  const ZIEGE_F = [tierNamen(N('ziege.v0')), tierNamen(N('ziege.v1'))];
  const HASE_F = [tierNamen(N('kaninchen.v0')), tierNamen(N('kaninchen.v1'))];
  const KUSCHEL_F = ['pose.zoo:kuscheln.over.v0', 'pose.zoo:kuscheln.over.v1'];
  const AUTOMAT_F = N('futterautomat'), AUTOMAT_OFFEN = N('futterautomat.offen');
  // Flamingo: [angelegt | flattern | beide Beine][hoch | mittig | tief] (bob −1/0/1)
  const VOGEL_F = ['', '.flattern', '.beide'].map((p) => ['.hoch', '', '.tief'].map((b) => N('flamingos.vogel' + p + b)));
  const VOEGEL = [[3, 0], [15, 1], [27, 0]];
  // Giraffenkopf: Stufe 0 (oben, wiegt), Stufe 1–3 (gesenkt 5/10/14 px), je mit Zwinkern bzw. Mampfen
  const GIR_K = (k) => N('giraffe.kopf' + (k ? '.senken.' + k : ''));
  const GIR_KOPF = {
    ruhig: GIR_K(0), oben: N('giraffe.kopf.wiegen.oben'), unten: N('giraffe.kopf.wiegen.unten'), zwinkern: N('giraffe.kopf.zwinkern'),
    senken: [0, 1, 2, 3].map(GIR_K), mampf: [0, 1, 2, 3].map((k) => GIR_K(k) + '.mampf'), zwinkern1: GIR_K(1) + '.zwinkern',
  };
  const ELE_OHR = [N('elefant.ohr.0'), N('elefant.ohr.1')];
  const PING_F = [[N('pinguine.pinguin'), N('pinguine.pinguin.arme')], [N('pinguine.pinguin.watscheln'), N('pinguine.pinguin.watscheln.arme')]];
  const AFFE2_F = [[N('affen.affe2.ruhig'), N('affen.affe2.winkt')], [N('affen.affe2.kratzt'), N('affen.affe2.hoch')]];   // [armL][armR]

  // Wer benutzt o gerade (Modus use)? Ohne Allokation.
  function nutzer(S, o) {
    const list = S && S.chars;
    if (!list) return null;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (c.mode === 'use' && c.use && c.use.objId === o.id) return c;
    }
    return null;
  }
  function belegt(o) {
    const occ = o.occ;
    if (!occ) return false;
    for (let i = 0; i < occ.length; i++) if (occ[i]) return true;
    return false;
  }
  // Lust: draußen bei Regen und nachts weniger, Kinder lieber
  function lust(S, c) {
    let f = 1;
    if (PS.Env.weather(S) === 'regen') f *= 0.35;
    if (PS.Cal.daylight(S) < 0.4) f *= 0.2;
    const st = PS.Life.stage(c);
    if (st === 'erwachsen' || st === 'senior') f *= 0.7;
    return f;
  }
  function freude(S, c, art, interrupted) { if (!interrupted) PS.Feelings.cause(S, c, art || 'gluecklich', { staerke: 1, quelle: ID }); }
  function trick(S, o, tv) { o.state.trick = 1.6; o.state.tv = tv; }
  function weiter(s, n) { s.tv = ((Math.floor(s.tv || 0) + 1) % n + n) % n; s.trick = 1.6; }
  // Tipp-Punkt (K17.2, Feature-Abfrage r.tx): Index des nächsten Tiers (Mitten xs ab der linken Kante), sonst -1
  function getippt(r, xs) {
    if (typeof r.tx !== 'number') return -1;
    let best = 0;
    for (let i = 1; i < xs.length; i++) if (Math.abs(r.tx - r.x - xs[i]) < Math.abs(r.tx - r.x - xs[best])) best = i;
    return best;
  }
  // Kunststück am angetippten Tier: k = Index aus getippt, dann Kunststück aus wahl[k] (nächstes davon), sonst weiter
  function tippTrick(s, r, xs, wahl, n) {
    const k = getippt(r, xs);
    if (k < 0) return weiter(s, n);
    const w = wahl[k], i = w.indexOf(s.trick > 0 ? s.tv : -1);
    s.tv = w[(i + 1) % w.length];
    s.trick = 1.6;
  }

  // Gemeinsame Zustandsfelder der Tiere
  const TIER_STATE = { hx: -1, zx: -1, satt: 1, variant: 0, trick: 0, tv: 0, mampf: 0, dir: 1, mv: 0, show: 0 };
  const TIER_PERSIST = ['on', 'v', 'hx', 'satt', 'variant'];
  const TAGS = ['zoo', 'tier', 'draussen'];

  // Uhren der Kunststücke (type.tick): ohne Allokation
  function uhren(o, dt) {
    const s = o.state;
    if (s.trick > 0) s.trick = Math.max(0, s.trick - dt);
    if (s.mampf > 0) s.mampf = Math.max(0, s.mampf - dt);
    if (s.show > 0) s.show = Math.max(0, s.show - dt);
  }
  function tickUhren(S, o, dt) { uhren(o, dt); }
  // Ziegen und Kaninchen laufen in ganzen Pixeln zu zx (nicht benutzt, nicht getragen), über PS.World.moveObject
  // (Ortsgrenzen, objectMoved). Kommt das Tier nicht weiter (Rand), bleibt es stehen.
  function laufen(S, o, dt, tempo) {
    uhren(o, dt);
    const s = o.state;
    if (o.held || o.fallY != null || belegt(o) || !(s.zx >= 0)) return;
    const dx = s.zx - o.x;
    if (Math.abs(dx) < 1) { s.zx = -1; s.mv = 0; return; }
    s.dir = dx > 0 ? 1 : -1;
    s.mv = (s.mv || 0) + tempo * dt;
    if (s.mv < 1) return;
    const k = Math.min(Math.floor(s.mv), Math.ceil(Math.abs(dx)));
    s.mv -= Math.floor(s.mv);
    if (!PS.World.moveObject(S, o, { x: Math.round(o.x) + s.dir * k, reason: N('laufen') })) { s.zx = -1; s.mv = 0; }
  }

  // Ziege 16×14. Bild: Variante, Mampfen > Nicken > Sprung (nach Höhe) > Laufen > ruhig
  function ziegeBild(s, S) {
    const f = ZIEGE_F[s.variant === 1 ? 1 : 0];
    if (s.mampf > 0) return anim(f.mampf, S.time);
    if (s.trick > 0 && s.tv === 1) return f.nicken;
    if (s.trick > 0 && (s.tv || 0) === 0) {
      const hop = Math.round(Math.abs(Math.sin(s.trick * 6)) * 3);
      return hop >= 2 ? f.hops : hop === 1 ? f.lauf1 : f.ruhig;
    }
    return s.zx >= 0 ? anim(f.lauf, S.time) : f.ruhig;
  }
  function drawZiege(x, y, w, h, s, S) {
    const v = s.variant === 1 ? 1 : 0, col = ZIEGE[v], dk = ZIEGE_D[v], lt = ZIEGE_L[v];
    const d = s.dir < 0 ? -1 : 1;
    let hop = 0;
    if (s.trick > 0 && (s.tv || 0) === 0) hop = -Math.round(Math.abs(Math.sin(s.trick * 6)) * 3);
    else if (s.zx >= 0) hop = -(Math.floor(S.time * 6) % 2);
    x = Math.round(x); y = Math.round(y) + hop;
    const step = s.zx >= 0 ? Math.floor(S.time * 6) % 2 : 0;
    // Beine
    rr(x, w, d, 3, y + 10, 1, 4 - step, dk); rr(x, w, d, 5, y + 10, 1, 3 + step, dk);
    rr(x, w, d, 10, y + 10, 1, 4 - step, dk); rr(x, w, d, 12, y + 10, 1, 3 + step, dk);
    // Körper
    bb(x, w, d, 1, y + 5, 12, 6, col);
    rr(x, w, d, 2, y + 6, 10, 1, lt);
    rr(x, w, d, 0, y + 5, 2, 1, col);                       // Schwänzchen
    // Kopf (beim Mampfen und „Kopfnicken“ tiefer)
    const nick = s.mampf > 0 ? Math.floor(S.time * 6) % 2 : (s.trick > 0 && s.tv === 1 ? 2 : 0);
    const hy = y + 1 + nick;
    bb(x, w, d, 10, hy, 6, 5, col);
    rr(x, w, d, 11, hy - 1, 1, 1, HORN); rr(x, w, d, 13, hy - 1, 1, 1, HORN);
    rr(x, w, d, 9, hy + 1, 2, 1, dk);                       // Ohr
    rr(x, w, d, 13, hy + 1, 1, 1, C.ink);                   // Auge
    rr(x, w, d, 15, hy + 3, 1, 1, C.cheek);                 // Nase
    rr(x, w, d, 13, hy + 5, 1, 2, lt);                      // Bärtchen
    if (s.mampf > 0) rr(x, w, d, 16, hy + 3 + (Math.floor(S.time * 8) % 2), 1, 1, C.grassDark);
  }

  // Kaninchen 10×8. Bild: Kunststück (Sprung, Ohrwackeln) > Mampfen > Hoppeln > ruhig
  function haseBild(s, S) {
    const f = HASE_F[s.variant === 1 ? 1 : 0];
    if (s.trick > 0) {
      if (Math.round(Math.abs(Math.sin(s.trick * 7)) * 3) >= 2) return f.hops;
      return Math.floor(S.time * 6) % 2 ? f.ohr : f.ruhig;
    }
    if (s.mampf > 0) return anim(f.mampf, S.time);
    return s.zx >= 0 ? anim(f.lauf, S.time) : f.ruhig;
  }
  function drawHase(x, y, w, h, s, S, o) {
    if (o && nutzer(S, o)) return;            // im Arm (Pose zoo:kuscheln zeichnet es)
    const v = s.variant === 1 ? 1 : 0, col = HASE[v], dk = HASE_D[v];
    const d = s.dir < 0 ? -1 : 1;
    let hop = 0;
    if (s.trick > 0) hop = -Math.round(Math.abs(Math.sin(s.trick * 7)) * 3);
    else if (s.zx >= 0) hop = -(Math.floor(S.time * 5) % 2) * 2;
    x = Math.round(x); y = Math.round(y) + hop;
    const ohr = s.trick > 0 && Math.floor(S.time * 6) % 2 ? 1 : 0;
    drawHaseAn(x, y, w, d, col, dk, ohr, s.mampf > 0 && Math.floor(S.time * 8) % 2);
  }
  function drawHaseAn(x, y, w, d, col, dk, ohr, kau) {
    rr(x, w, d, 2, y + 7, 2, 1, dk); rr(x, w, d, 6, y + 7, 2, 1, dk);   // Pfoten
    bb(x, w, d, 1, y + 3, 7, 5, col);
    rr(x, w, d, 0, y + 3, 2, 2, C.white);                    // Puschelschwanz
    bb(x, w, d, 6, y + 1, 4, 4, col);
    rr(x, w, d, 6, y - 3 + ohr, 1, 4 - ohr, col); rr(x, w, d, 8, y - 3, 1, 4, col);
    rr(x, w, d, 8, y - 2, 1, 2, C.cheek);
    rr(x, w, d, 8, y + 2, 1, 1, C.ink);
    rr(x, w, d, 9, y + 3 + (kau ? 1 : 0), 1, 1, C.cheek);
  }
  // Für die Pose zoo:kuscheln (20-dinge.js): Kaninchen im Arm an (x, y) = Hand
  API.haseImArm = function (x, y, variant) {
    const v = variant === 1 ? 1 : 0;
    if (PS.Sprites && PS.Sprites.drawable(KUSCHEL_F[v]) && spr(KUSCHEL_F[v], Math.round(x), Math.round(y))) return;   // Pivot = Hand
    drawHaseAn(Math.round(x) - 5, Math.round(y) - 6, 10, -1, HASE[v], HASE_D[v], 0, false);
  };

  function tickZiege(S, o, dt) { laufen(S, o, dt, 7); }
  function tickHase(S, o, dt) { laufen(S, o, dt, 6); }

  // Futterautomat 10×22
  const KURBEL = [[10, 5], [11, 7], [10, 9], [9, 7]];
  function drawAutomat(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    R(x + 4, y + 13, 2, 9, C.greyDark);
    R(x + 2, y + 21, 6, 1, C.ink);
    R(x - 1, y + 1, 12, 1, ROT_D);
    box(x, y + 2, 10, 11, ROT);
    R(x + 1, y + 3, 8, 1, ROT_L);
    R(x + 2, y + 5, 6, 3, C.glass);
    R(x + 2, y + 7, 6, 1, KORN); P(x + 3, y + 6, KORN); P(x + 6, y + 6, KORN);
    R(x + 3, y + 10, 4, 1, C.ink);
    const k = s.open > 0 ? KURBEL[Math.floor(S.time * 8) % 4] : KURBEL[0];
    R(x + 10, y + 6, 1, 2, C.greyDark);
    R(x + k[0], y + k[1], 2, 2, C.yellow);
    if (s.open > 0) { P(x + 4, y + 11 + (Math.floor(S.time * 10) % 3), KORN); P(x + 5, y + 12, KORN); }
  }
  // HD: Kurbel dreht sich (frameTag, 8 Bilder je Sekunde wie KURBEL), Körner fallen
  function automatBild(o, S) { return o.state.open > 0 ? anim(AUTOMAT_OFFEN, S.time) : AUTOMAT_F; }
  function tapAutomat(S, o, r) {
    o.state.open = 1.6;
    sfx(N('feed_rattle'));
    puff(S, o, N('korn'), r.cx, r.y + 12, 6, { spread: 3, vy: -20, g: 160, life: 1.2, floor: r.y + r.h });
    // Ziegen und Kaninchen schauen und kommen näher
    for (const t of S.objects) {
      if ((t.type !== N('ziege') && t.type !== N('kaninchen')) || t.held || t.loc !== o.loc) continue;
      if (Math.abs(t.x - o.x) > 110) continue;
      t.state.zx = Math.round(o.x + 12 + Math.abs(t.x - o.x) * 0.25);
      if (U.chance(0.5)) trick(S, t, 1);
    }
    if (U.chance(0.5)) spaeter(S, o, 0.3, N('goat_bleat'), { pitch: U.rand(0.95, 1.15), volume: 0.6 });
  }

  // Flamingos 40×24
  function drawFlamingo(fx, y, S, s, i, mit) {
    const flatter = (s.trick > 0 && s.tv === i) || (mit && Math.floor(S.time * 1.5 + i) % 3 === 0);
    const beide = s.trick > 0 && s.tv === i;
    const bob = mit ? Math.round(Math.sin(S.time * 2 + i)) : 0;
    const yy = y + bob;
    R(fx + 4, yy + 12, 1, 9 - bob, FLAM_D);                           // Standbein
    if (beide) R(fx + 6, yy + 12, 1, 9 - bob, FLAM_D);
    else { R(fx + 5, yy + 13, 2, 1, FLAM_D); R(fx + 6, yy + 14, 1, 2, FLAM_D); }   // angezogenes Bein
    box(fx + 1, yy + 7, 8, 6, FLAM);
    R(fx + 2, yy + 8, 5, 1, FLAM_L);
    if (flatter) { R(fx, yy + 4, 5, 3, FLAM); R(fx, yy + 4, 4, 1, FLAM_L); }
    else R(fx + 3, yy + 10, 4, 1, FLAM_D);
    R(fx + 7, yy + 3, 1, 5, FLAM); R(fx + 8, yy + 1, 1, 3, FLAM);   // Hals
    R(fx + 8, yy, 3, 2, FLAM);
    P(fx + 9, yy, C.ink);
    R(fx + 11, yy + 1, 1, 2, C.inkSoft); P(fx + 10, yy + 1, C.white);   // Schnabel
  }
  function drawFlamingos(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const mit = !!nutzer(S, o);
    R(x + 1, y + 21, 38, 3, WASSER); R(x + 3, y + 21, 34, 1, WASSER_L);
    R(x + 4 + (Math.floor(S.time) % 3) * 6, y + 22, 4, 1, WASSER_D);
    R(x, y + 13, 1, 9, SCHILF); R(x + 2, y + 15, 1, 7, SCHILF); P(x, y + 12, C.brown);
    R(x + 39, y + 14, 1, 8, SCHILF); P(x + 39, y + 13, C.brown);
    drawFlamingo(x + 3, y, S, s, 0, mit);
    drawFlamingo(x + 15, y + 1, S, s, 1, mit);
    drawFlamingo(x + 27, y, S, s, 2, mit);
  }
  // HD: Teich und Schilf (sprite), darüber Welle und die drei Vögel (Wander-Teile, Pivot = Ursprung wie drawFlamingo)
  function flamingosOben(x, y, w, h, s, S, o) {
    const mit = !!nutzer(S, o);
    A.R2(x + 4 + (Math.floor(S.time) % 3) * 6, y + 22, 4, 1, WASSER_D);
    for (let i = 0; i < 3; i++) {
      const beide = s.trick > 0 && s.tv === i;
      const flatter = beide || (mit && Math.floor(S.time * 1.5 + i) % 3 === 0);
      const bob = mit ? Math.round(Math.sin(S.time * 2 + i)) : 0;
      spr(VOGEL_F[beide ? 2 : flatter ? 1 : 0][bob + 1], x + VOEGEL[i][0], y + VOEGEL[i][1]);
    }
  }
  function tapFlamingos(S, o, r) {
    tippTrick(o.state, r, [8, 20, 32], [[0], [1], [2]], 3);
    sfx(N('flamingo_honk'), { pitch: U.rand(0.95, 1.1) });
    puff(S, o, N('feder'), r.x + 6 + o.state.tv * 12, r.y + 8, 2, { spread: 3, vy: -12, g: 30, life: 1.8 });
    sfx('splash', { volume: 0.25, pitch: 1.4 });
  }

  // Giraffe 24×46, schaut nach links
  function drawGiraffe(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const d = -1;
    const nutzt = !!nutzer(S, o);
    const low = nutzt ? 14 : s.trick > 0 ? Math.round(Math.min(1, s.trick) * 10) : 0;
    const wieg = Math.round(Math.sin(S.time * 0.8) * 0.6);
    // Beine (hinten / vorn), Hufe
    rr(x, w, d, 4, y + 32, 2, 14, GIR_D); rr(x, w, d, 7, y + 32, 2, 14, GIR);
    rr(x, w, d, 15, y + 32, 2, 14, GIR_D); rr(x, w, d, 18, y + 32, 2, 14, GIR);
    rr(x, w, d, 4, y + 45, 2, 1, C.ink); rr(x, w, d, 7, y + 45, 2, 1, C.ink);
    rr(x, w, d, 15, y + 45, 2, 1, C.ink); rr(x, w, d, 18, y + 45, 2, 1, C.ink);
    // Körper mit Flecken, Schwanz
    bb(x, w, d, 3, y + 22, 18, 11, GIR);
    rr(x, w, d, 4, y + 23, 16, 1, GIR_L);
    rr(x, w, d, 5, y + 25, 3, 2, GIR_F); rr(x, w, d, 10, y + 24, 3, 3, GIR_F); rr(x, w, d, 15, y + 25, 2, 2, GIR_F);
    rr(x, w, d, 7, y + 29, 2, 2, GIR_F); rr(x, w, d, 12, y + 29, 3, 2, GIR_F); rr(x, w, d, 18, y + 28, 2, 2, GIR_F);
    rr(x, w, d, 2, y + 23, 1, 8, GIR_D); rr(x, w, d, 1, y + 30, 2, 2, MAEHNE);
    // Hals (wird kürzer, wenn der Kopf sich senkt) mit Mähne und Flecken
    const kopfY = y + 2 + low + wieg, kx = 15 + Math.round(low * 0.5);
    const halsTop = kopfY + 5;
    rr(x, w, d, 15, halsTop, 4, y + 23 - halsTop, GIR);
    if (low > 0) rr(x, w, d, 16, halsTop - 1, kx - 13, 3, GIR);
    rr(x, w, d, 15, halsTop, 1, y + 23 - halsTop, MAEHNE);
    if (y + 23 - halsTop > 6) { rr(x, w, d, 16, halsTop + 3, 2, 2, GIR_F); rr(x, w, d, 17, halsTop + 8, 2, 2, GIR_F); }
    // Kopf
    bb(x, w, d, kx, kopfY, 7, 5, GIR);
    rr(x, w, d, kx + 6, kopfY + 2, 2, 3, GIR_L);              // Maul
    rr(x, w, d, kx + 1, kopfY - 2, 1, 2, GIR_D); rr(x, w, d, kx + 3, kopfY - 2, 1, 2, GIR_D);   // Hörnchen
    rr(x, w, d, kx + 1, kopfY - 3, 1, 1, C.ink); rr(x, w, d, kx + 3, kopfY - 3, 1, 1, C.ink);
    rr(x, w, d, kx - 1, kopfY + 1, 2, 1, GIR_D);              // Ohr
    const zwinker = s.trick > 0 && s.trick < 0.5;
    rr(x, w, d, kx + 4, kopfY + 1, 1, zwinker ? 0 : 1, C.ink);
    if (s.mampf > 0 || nutzt) rr(x, w, d, kx + 7, kopfY + 3 + (Math.floor(S.time * 6) % 2), 1, 1, C.grassDark);
  }
  // HD: Beine und Körper (sprite), Hals und Kopf als Teil an derselben Stelle (Senken 0/5/10/14 px → Stufe 0–3)
  function giraffeKopf(s, S, o) {
    const nutzt = !!nutzer(S, o);
    const low = nutzt ? 14 : s.trick > 0 ? Math.round(Math.min(1, s.trick) * 10) : 0;
    const zwinker = s.trick > 0 && s.trick < 0.5;
    const k = low >= 12 ? 3 : low >= 8 ? 2 : low >= 3 ? 1 : 0;
    const K = GIR_KOPF;
    if (k === 0) {
      if (zwinker) return K.zwinkern;
      const wieg = Math.round(Math.sin(S.time * 0.8) * 0.6);
      return wieg < 0 ? K.oben : wieg > 0 ? K.unten : K.ruhig;
    }
    if (s.mampf > 0 || nutzt) return anim(K.mampf[k], S.time);
    return zwinker && k === 1 ? K.zwinkern1 : K.senken[k];
  }
  function giraffeOben(x, y, w, h, s, S, o) { spr(giraffeKopf(s, S, o), x, y + h); }
  function tapGiraffe(S, o, r) {
    trick(S, o, 0);
    o.state.mampf = 1.2;
    sfx(N('giraffe_munch'), { pitch: 0.9 });
    puff(S, o, N('blatt'), r.x + 2, r.y + 14, 3, { spread: 4, vy: -10, g: 60, life: 1.4, floor: r.y + r.h });
  }

  // Elefant 42×30, schaut nach links
  const SPRITZ = [[44, -6], [47, -9], [50, -8], [53, -4], [55, 1], [57, 7]];
  function drawElefant(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const d = -1;
    const nutzt = !!nutzer(S, o);
    const hoch = nutzt || s.trick > 0;
    const ohr = Math.floor(S.time * 1.5) % 2;
    // Beine
    rr(x, w, d, 5, y + 23, 5, 7, ELE); rr(x, w, d, 12, y + 23, 5, 7, ELE_D);
    rr(x, w, d, 20, y + 23, 5, 7, ELE_D); rr(x, w, d, 27, y + 23, 5, 7, ELE);
    rr(x, w, d, 5, y + 29, 5, 1, ELE_L); rr(x, w, d, 27, y + 29, 5, 1, ELE_L);
    // Körper, Schwanz
    bb(x, w, d, 2, y + 7, 30, 17, ELE);
    rr(x, w, d, 3, y + 8, 28, 1, ELE_L);
    rr(x, w, d, 3, y + 21, 28, 2, ELE_D);
    rr(x, w, d, 1, y + 9, 1, 7, ELE_D); rr(x, w, d, 0, y + 15, 2, 2, C.inkSoft);
    // Kopf und Ohr
    bb(x, w, d, 27, y + 3, 12, 14, ELE);
    rr(x, w, d, 28, y + 4, 10, 1, ELE_L);
    bb(x, w, d, 23 - ohr, y + 5, 9, 12, ELE);
    rr(x, w, d, 24 - ohr, y + 7, 6, 8, OHR);
    rr(x, w, d, 34, y + 8, 1, 1, C.ink);                     // Auge
    rr(x, w, d, 33, y + 6, 2, 1, ELE_D);                      // Braue (freundlich)
    rr(x, w, d, 36, y + 15, 3, 1, C.white);                   // Stoßzähnchen
    // Rüssel: unten eingerollt oder hoch mit Wasser
    if (!hoch) {
      rr(x, w, d, 37, y + 15, 3, 10, ELE);
      rr(x, w, d, 37, y + 15, 1, 10, ELE_D);
      rr(x, w, d, 38, y + 25, 4, 2, ELE); rr(x, w, d, 41, y + 23, 1, 2, ELE);
    } else {
      rr(x, w, d, 37, y + 9, 3, 7, ELE);
      rr(x, w, d, 39, y + 3, 3, 7, ELE);
      rr(x, w, d, 41, y, 3, 4, ELE);
      rr(x, w, d, 43, y - 1, 1, 2, ELE_D);
      // Fontäne (feste Bahn, Phase aus der Zeit)
      const ph = Math.floor(S.time * 8);
      for (let i = 0; i < SPRITZ.length; i++) {
        if ((ph + i) % 3 === 0) continue;
        rr(x, w, d, SPRITZ[i][0], y + SPRITZ[i][1], 1, 2, WASSER);
      }
    }
  }
  // HD: Körper und Kopf (sprite), darüber Ohr, Rüssel und Fontäne (Teile an derselben Stelle)
  const ELE_HOCH = N('elefant.ruessel.hoch'), ELE_UNTEN = N('elefant.ruessel.unten'), ELE_FONTAENE = N('elefant.fontaene');
  function elefantOben(x, y, w, h, s, S, o) {
    const hoch = !!nutzer(S, o) || s.trick > 0;
    spr(ELE_OHR[Math.floor(S.time * 1.5) % 2], x, y + h);
    spr(hoch ? ELE_HOCH : ELE_UNTEN, x, y + h);
    if (hoch) spr(anim(ELE_FONTAENE, S.time), x, y + h);
  }
  function tapElefant(S, o, r) {
    trick(S, o, 0);
    sfx(N('elephant_toot'), { pitch: U.rand(0.95, 1.05) });
    spaeter(S, o, 0.35, N('water_spray'), { volume: 0.6 });
    puff(S, o, N('tropfen'), r.x - 10, r.y - 4, 8, { spread: 6, vx: -14, vy: -30, g: 140, life: 1.2, floor: r.y + r.h });
  }

  // Robbenbecken 56×22; Show (state.show): Sprung durch den Reifen, Ball auf der Nase
  const SPRUNG = [[14, 10], [17, 4], [21, 0], [25, -2], [29, 0], [32, 5]];
  function drawRobben(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const show = s.show > 0;
    const tv = s.trick > 0 ? (s.tv || 0) : -1;
    // Becken
    box(x, y + 12, 56, 10, STEIN);
    R(x + 1, y + 13, 54, 1, STEIN_L);
    R(x + 2, y + 14, 52, 6, WASSER);
    R(x + 2, y + 14, 52, 1, WASSER_L);
    R(x + 6 + (Math.floor(S.time * 1.2) % 4) * 5, y + 17, 6, 1, WASSER_D);
    // Fels
    box(x + 33, y + 8, 20, 6, FELS);
    R(x + 34, y + 9, 18, 1, FELS_L);
    // Robbe 1 auf dem Fels (aufrecht bei Ball und Klatschen, sonst liegend mit erhobenem Kopf)
    if (show || tv === 0 || tv === 1) {
      box(x + 39, y - 3, 8, 12, ROBBE);
      R(x + 41, y, 4, 7, ROBBE_L);
      box(x + 41, y - 8, 7, 6, ROBBE);
      P(x + 45, y - 6, C.ink); R(x + 47, y - 5, 2, 1, C.ink); P(x + 48, y - 4, ROBBE_L);
      const kl = (show || tv === 1) && Math.floor(S.time * 6) % 2 ? 3 : 0;
      R(x + 37, y + 2 - kl, 2, 4, ROBBE_D); R(x + 47, y + 2 - kl, 2, 4, ROBBE_D);
      if (show || tv === 0) {
        const by = y - 14 - (Math.floor(S.time * 4) % 2);
        box(x + 44, by, 6, 6, ROT); R(x + 45, by + 2, 4, 1, C.white); P(x + 45, by + 1, ROT_L);
      }
    } else {
      box(x + 35, y + 3, 14, 6, ROBBE);
      R(x + 37, y + 7, 9, 1, ROBBE_L);
      box(x + 46, y - 1, 6, 5, ROBBE);
      P(x + 49, y, C.ink); P(x + 51, y + 2, C.ink); P(x + 52, y + 2, ROBBE_L);
      R(x + 33, y + 6, 3, 2, ROBBE_D); R(x + 44, y + 8, 2, 2, ROBBE_D);
    }
    // Robbe 2: im Wasser oder im Sprung (Show / Kunststück 2)
    if (show || tv === 2) {
      const ph = show ? S.time * 1.6 : 1 - s.trick / 1.6;
      const k = Math.floor((ph - Math.floor(ph)) * SPRUNG.length);
      const p = SPRUNG[k];
      box(x + p[0], y + p[1], 9, 5, ROBBE);
      R(x + p[0] + 1, y + p[1] + 3, 6, 1, ROBBE_L);
      P(x + p[0] + 6, y + p[1] + 1, C.ink); P(x + p[0] + 9, y + p[1] + 2, C.ink);
      if (show) {   // Reifen über dem Wasser
        R(x + 22, y - 5, 6, 1, C.orange); R(x + 22, y + 4, 6, 1, C.orange);
        R(x + 21, y - 4, 1, 8, C.orange); R(x + 28, y - 4, 1, 8, C.orange);
      }
    } else {
      const bob = Math.floor(S.time * 1.4) % 2;
      box(x + 10, y + 7 + bob, 8, 8, ROBBE);
      R(x + 12, y + 11 + bob, 4, 2, ROBBE_L);
      P(x + 15, y + 8 + bob, C.ink); R(x + 17, y + 9 + bob, 2, 1, C.ink);
      R(x + 9, y + 14, 10, 2, WASSER); R(x + 8, y + 14, 12, 1, WASSER_L);
    }
  }
  // HD: Becken und Fels (sprite), darüber Welle, Robbe 1 (+ Ball), Robbe 2 im Wasser oder im Sprung (+ Reifen)
  const ROB = { liegt: N('robben.robbe1.liegt'), sitzt: N('robben.robbe1.sitzt'), klatscht: N('robben.robbe1.klatscht'),
    ball: N('robben.ball'), robbe2: N('robben.robbe2'), springer: N('robben.springer'), reifen: N('robben.reifen') };
  function robbenOben(x, y, w, h, s, S) {
    const show = s.show > 0, tv = s.trick > 0 ? (s.tv || 0) : -1, yb = y + h;
    A.R2(x + 6 + (Math.floor(S.time * 1.2) % 4) * 5, y + 17, 6, 1, WASSER_D);
    if (show || tv === 0 || tv === 1) {
      const kl = (show || tv === 1) && Math.floor(S.time * 6) % 2;
      spr(kl ? ROB.klatscht : ROB.sitzt, x, yb);
      if (show || tv === 0) spr(anim(ROB.ball, S.time), x, yb);
    } else spr(ROB.liegt, x, yb);
    if (show || tv === 2) {
      const ph = show ? S.time * 1.6 : 1 - s.trick / 1.6;
      const p = SPRUNG[Math.min(SPRUNG.length - 1, Math.floor((ph - Math.floor(ph)) * SPRUNG.length))];
      spr(ROB.springer, x + p[0], y + p[1]);
      if (show) spr(ROB.reifen, x, yb);
    } else spr(anim(ROB.robbe2, S.time), x, yb);
  }
  function tapRobben(S, o, r) {
    tippTrick(o.state, r, [14, 44], [[2], [0, 1]], 3);
    sfx(N('seal_bark'), { pitch: U.rand(0.95, 1.1) });
    if (o.state.tv === 1) spaeter(S, o, 0.3, N('show_clap'), { volume: 0.7 });
    if (o.state.tv === 2) {
      spaeter(S, o, 0.9, 'splash', { volume: 0.5 });
      puff(S, o, N('tropfen'), r.x + 30, r.y + 12, 6, { spread: 8, vy: -40, g: 160, life: 0.9, floor: r.y + 14 });
    }
  }

  // Pinguine 46×22
  function drawPinguin(px, y, wackel, arme) {
    R(px + 1 + wackel, y + 10, 2, 1, C.orange); R(px + 4 + wackel, y + 10, 2, 1, C.orange);
    box(px, y, 7, 10, PING);
    R(px + 3, y + 4, 3, 5, C.white);
    P(px + 4, y + 2, C.white);
    R(px + 6, y + 3, 2, 1, C.orange);
    if (arme) { R(px - 1, y + 3, 1, 3, PING); R(px + 7, y + 4, 1, 2, PING); }
    else R(px + 1, y + 4, 1, 4, PING_L);
  }
  function drawPinguine(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const mit = !!nutzer(S, o);
    R(x, y + 16, 46, 6, WASSER);
    R(x, y + 16, 46, 1, WASSER_L);
    R(x + 30 + (Math.floor(S.time) % 3) * 4, y + 18, 5, 1, WASSER_D);
    box(x + 1, y + 10, 28, 7, EIS_W);
    R(x + 2, y + 15, 26, 1, EIS_D);
    R(x + 3, y + 11, 8, 1, C.white);
    const w0 = mit ? Math.floor(S.time * 3) % 2 : 0;
    drawPinguin(x + 3, y, w0, mit && Math.floor(S.time * 4) % 2);
    drawPinguin(x + 12, y, mit ? 1 - w0 : 0, mit && Math.floor(S.time * 4 + 1) % 2);
    // Der dritte rutscht beim Kunststück auf dem Bauch über die Scholle ins Wasser
    if (s.trick > 0) {
      const q = 1 - s.trick / 1.6;
      const sx = x + 20 + Math.round(q * 20), sy = y + (q < 0.55 ? 6 : 12);
      box(sx, sy, 10, 5, PING);
      R(sx + 1, sy + 3, 7, 1, C.white);
      R(sx + 10, sy + 1, 2, 1, C.orange); P(sx + 8, sy + 1, C.white);
    } else drawPinguin(x + 21, y, 0, false);
  }
  // HD: Wasser und Scholle (sprite), darüber Welle, zwei Pinguine und der dritte (steht oder rutscht)
  const RUTSCHER = N('pinguine.rutscher');
  function pinguineOben(x, y, w, h, s, S, o) {
    const mit = !!nutzer(S, o);
    A.R2(x + 30 + (Math.floor(S.time) % 3) * 4, y + 18, 5, 1, WASSER_D);
    const w0 = mit ? Math.floor(S.time * 3) % 2 : 0;
    spr(PING_F[w0][mit && Math.floor(S.time * 4) % 2 ? 1 : 0], x + 3, y);
    spr(PING_F[mit ? 1 - w0 : 0][mit && Math.floor(S.time * 4 + 1) % 2 ? 1 : 0], x + 12, y);
    if (s.trick > 0) {
      const q = 1 - s.trick / 1.6;
      spr(RUTSCHER, x + 20 + Math.round(q * 20), y + (q < 0.55 ? 6 : 12));
    } else spr(PING_F[0][0], x + 21, y);
  }
  function tapPinguine(S, o, r) {
    trick(S, o, 0);
    sfx(N('penguin_honk'), { pitch: U.rand(0.95, 1.12) });
    spaeter(S, o, 0.9, 'splash', { volume: 0.45, pitch: 1.2 });
    puff(S, o, N('tropfen'), r.x + 38, r.y + 16, 5, { spread: 4, vy: -34, g: 160, life: 0.9, floor: r.y + 18 });
  }

  // Affen 40×48: Kletterbaum, Seil, Plattform
  function drawAffe(mx, my, armL, armR, schwanzL) {
    R(mx + (schwanzL ? -2 : 6), my + 5, 2, 1, AFFE_D); R(mx + (schwanzL ? -2 : 7), my + 3, 1, 2, AFFE_D);
    box(mx, my + 4, 7, 5, AFFE);
    box(mx, my - 1, 7, 6, AFFE);
    R(mx + 1, my + 1, 5, 3, GESICHT);
    P(mx + 2, my + 1, C.ink); P(mx + 4, my + 1, C.ink);
    P(mx - 1, my + 1, GESICHT); P(mx + 7, my + 1, GESICHT);
    R(mx - 1, my + (armL ? 0 : 5), 1, 3, AFFE_D);
    R(mx + 7, my + (armR ? 0 : 5), 1, 3, AFFE_D);
  }
  function drawAffen(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const laub = A.theme('laub', C.green), laubD = A.theme('laubDunkel', C.grassDark), laubH = A.theme('laubHell', C.grassLight);
    const mit = !!nutzer(S, o);
    const tv = s.trick > 0 ? (s.tv || 0) : -1;
    // Stamm, Ast, Plattform
    R(x + 18, y + 10, 5, 38, HOLZ); R(x + 18, y + 10, 1, 38, HOLZ_L); R(x + 22, y + 10, 1, 38, HOLZ_D);
    R(x + 4, y + 14, 34, 2, HOLZ_D);
    box(x + 1, y + 32, 17, 3, HOLZ); R(x + 2, y + 33, 15, 1, HOLZ_L);
    R(x + 3, y + 35, 1, 13, HOLZ_D);
    // Krone
    R(x + 4, y + 2, 32, 9, laub); R(x + 8, y - 1, 22, 3, laub);
    R(x + 4, y + 9, 32, 2, laubD); R(x + 10, y - 1, 12, 1, laubH); R(x + 6, y + 3, 6, 1, laubH);
    // Seil (schwingt beim Kunststück 0 und beim Mitmachen)
    const sw = tv === 0 || mit ? Math.round(Math.sin(S.time * 4) * 3) : 0;
    R(x + 31, y + 16, 1, 10, SEIL); R(x + 31 + sw, y + 26, 1, 8, SEIL);
    // Affe 1 am Seil
    const hu1 = mit ? -(Math.floor(S.time * 4) % 2) : 0;
    drawAffe(x + 28 + sw, y + 35 + hu1, 1, 1, false);
    // Affe 2 auf der Plattform: winkt / kratzt sich / hüpft mit
    const hu2 = mit ? -(Math.floor(S.time * 4 + 1) % 2) * 2 : 0;
    const wink = tv === 1 ? Math.floor(S.time * 4) % 2 : 0;
    drawAffe(x + 6, y + 23 + hu2, tv === 2 || (mit && Math.floor(S.time * 3) % 2) ? 1 : 0, wink || mit ? 1 : 0, true);
  }
  // HD: Baum, Ast, Plattform, Seil oben (sprite), darüber das schwingende Seilende und die zwei Affen. Die Krone
  // (RAMPS.leaf) färbt der Kern über spriteTheme in die Laubfarben der Jahreszeit, wie A.theme('laub') in drawAffen.
  const SEIL_F = N('affen.seil'), AFFE1_F = N('affen.affe1');
  function affenOben(x, y, w, h, s, S, o) {
    const mit = !!nutzer(S, o);
    const tv = s.trick > 0 ? (s.tv || 0) : -1;
    const sw = tv === 0 || mit ? Math.round(Math.sin(S.time * 4) * 3) : 0;
    spr(SEIL_F, x + 31 + sw, y + 26);
    spr(AFFE1_F, x + 28 + sw, y + 35 + (mit ? -(Math.floor(S.time * 4) % 2) : 0));
    const hu2 = mit ? -(Math.floor(S.time * 4 + 1) % 2) * 2 : 0;
    const armL = tv === 2 || (mit && Math.floor(S.time * 3) % 2) ? 1 : 0;
    const armR = (tv === 1 && Math.floor(S.time * 4) % 2) || mit ? 1 : 0;
    spr(AFFE2_F[armL][armR], x + 6, y + 23 + hu2);
  }
  function tapAffen(S, o, r) {
    tippTrick(o.state, r, [10, 31], [[1, 2], [0]], 3);
    sfx(N('monkey_ooh'), { pitch: U.rand(0.95, 1.12) });
    if (o.state.tv === 0) sfx('swing', { volume: 0.4, pitch: 1.3 });
    if (o.state.tv === 1) puff(S, o, 'heart', r.x + 10, r.y + 18, 1, { vy: -12 });
    if (o.state.tv === 2) puff(S, o, N('banane'), r.x + 10, r.y + 20, 1, { vy: -20, g: 120, life: 1, floor: r.y + 32 });
  }

  // Schildkröten 32×10
  function drawKroete(tx, y, d, kopf, schritt) {
    const fuss = schritt ? 1 : 0;
    R(tx + 1 + fuss, y + 8, 2, 1, HAUT); R(tx + 7 - fuss, y + 8, 2, 1, HAUT);
    R(tx + 2, y + 2, 6, 1, C.ink);
    box(tx, y + 3, 10, 6, PANZER);
    R(tx + 2, y + 3, 6, 1, PANZER);
    R(tx + 2, y + 4, 4, 1, PANZER_L);
    R(tx + 1, y + 7, 8, 1, PANZER_D);
    const kx = d > 0 ? tx + 9 : tx - (kopf ? 3 : 1);
    R(kx, y + 4, kopf ? 4 : 2, 3, HAUT);
    if (kopf) P(d > 0 ? kx + 2 : kx + 1, y + 4, C.ink);
  }
  function drawSchildkroeten(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const mit = !!nutzer(S, o);
    R(x, y + 8, 32, 2, SAND); R(x + 3, y + 9, 26, 1, SAND_D);
    R(x + 27, y + 6, 4, 2, '#8fd16a'); P(x + 28, y + 5, '#8fd16a');   // Salatblatt
    const k1 = tri(S.time * 0.5, 6);
    drawKroete(x + 1 + Math.floor(k1), y - 1, 1, true, Math.floor(S.time * 2) % 2);
    const kopf2 = s.trick > 0 || mit || s.mampf > 0;
    drawKroete(x + 17, y, -1, kopf2, 0);
  }
  // HD: Sandbett und Salat (sprite), darüber die wandernde und die ruhende Schildkröte
  const KROETE = { rechts: N('schildkroeten.kroete.rechts'), links: N('schildkroeten.kroete.links'), kopf: N('schildkroeten.kroete.links.kopf') };
  function kroetenOben(x, y, w, h, s, S, o) {
    const mit = !!nutzer(S, o);
    spr(anim(KROETE.rechts, S.time), x + 1 + Math.floor(tri(S.time * 0.5, 6)), y - 1);
    spr(s.trick > 0 || mit || s.mampf > 0 ? KROETE.kopf : KROETE.links, x + 17, y);
  }
  function tapSchildkroeten(S, o, r) {
    trick(S, o, 0);
    sfx(N('turtle_blub'), { pitch: U.rand(0.9, 1.1) });
    puff(S, o, 'sparkle', r.x + 18, r.y + 2, 3, { spread: 4 });
  }

  // Benutzen: gemeinsame Teile
  function endeFuettern(art) {
    return function (S, c, o, interrupted) {
      if (interrupted) return;
      if (API.fuettern) API.fuettern(S, c, o);
      else freude(S, c, art, false);
    };
  }

  // Tier-Typ mit gemeinsamen Feldern; u = Benutzen-Teil (Standard: alle Phasen, Kinder zuerst, Lust)
  function tier(t, u) {
    t.movable = !!t.movable; t.place = 'aussen'; t.state = TIER_STATE; t.persist = TIER_PERSIST;
    if (!t.tags) t.tags = TAGS;
    if (!t.tick) t.tick = tickUhren;
    t.use = Object.assign({ stages: ALLE, prefer: KINDER, appeal: lust }, u);
    if (!t.use.prefer) delete t.use.prefer;
    return t;
  }

  // Futtertüte in der Hand: füttern statt streicheln (Benutzen-Ende oder Figur auf das Tier fallen lassen)
  function mitTuete(S, c, o) {
    if (!API.FUTTER || c.item !== API.FUTTER) return false;
    PS.Sim.take(S, c);
    return API.fuettern(S, c, o);
  }
  const streichelEnde = (S, c, o, interrupted) => {
    if (interrupted || mitTuete(S, c, o)) return;
    puff(S, o, 'heart', o.x + 6, PS.Loc.of(o).floorY(o.level || 0) - 16, 2, { vy: -14 });
    freude(S, c, 'gluecklich', false);
  };
  const verspielt = (S, c, o, interrupted) => freude(S, c, 'verspielt', interrupted);
  const receive = (S, o, c) => mitTuete(S, c, o);   // Signatur receive(S, o, c)

  const types = {
    [N('ziege')]: tier({
      w: 16, h: 14, movable: true, stimme: N('goat_bleat'), sprite: (o, S) => blick(ziegeBild(o.state, S), o.state, 16),
      draw: drawZiege, tick: tickZiege, receive,
      tap(S, o) { trick(S, o, U.chance(0.7) ? 0 : 1); sfx(N('goat_bleat'), { pitch: U.rand(0.9, 1.15) }); },
    }, { need: 'fun', rate: 13, dur: 6, pose: N('streicheln'), slots: [-5, 21], sfx: N('goat_bleat'),
      start(S, c, o) { o.state.zx = -1; }, end: streichelEnde }),
    [N('kaninchen')]: tier({
      w: 10, h: 8, movable: true, stimme: N('rabbit_hop'), draw: drawHase, tick: tickHase, receive,
      // im Arm (Pose zoo:kuscheln zeichnet es): bewusst nichts
      sprite: (o, S) => (nutzer(S, o) ? false : blick(haseBild(o.state, S), o.state, 10)),
      tap(S, o) {
        trick(S, o, 0);
        sfx(N('rabbit_hop'), { pitch: U.rand(0.95, 1.15) });
        const hx = typeof o.state.hx === 'number' && o.state.hx >= 0 ? o.state.hx : o.x;
        o.state.zx = Math.round(hx + U.rand(-10, 10));
      },
    }, { need: 'fun', rate: 12, dur: 6, pose: N('kuscheln'), slots: [-4, 14],
      start(S, c, o) { o.state.zx = -1; const e = c.ext || (c.ext = {}); (e[ID] || (e[ID] = {})).hase = o.state.variant === 1 ? 1 : 0; },
      end: streichelEnde }),
    [N('futterautomat')]: {
      w: 10, h: 22, movable: false, layer: PS.LAYER.FURN, place: 'aussen', tags: ['zoo', 'futter'],
      sprite: automatBild, draw: drawAutomat, tap: tapAutomat,
      use: {
        need: 'fun', rate: 8, dur: 2.5, pose: N('kurbeln'), slots: [-4, 14], stages: ALLE, prefer: KINDER,
        sfx: N('feed_rattle'), appeal: lust,
        start(S, c, o) { o.state.open = 2.5; },
        end(S, c, o, interrupted) { if (!interrupted && API.futterGeben) API.futterGeben(S, c, o); },
      },
    },
    [N('flamingos')]: tier({ w: 40, h: 24, layer: PS.LAYER.BACK, tags: TAGS.concat(['wasser']), stimme: N('flamingo_honk'),
      sprite: N('flamingos.grund'), overlay: flamingosOben, draw: drawFlamingos, tap: tapFlamingos },
    { need: 'fun', rate: 11, dur: 6, pose: N('flamingo'), slots: [-6, 46], sfx: N('flamingo_honk'), end: verspielt }),
    [N('giraffe')]: tier({ w: 24, h: 46, layer: PS.LAYER.TALL, sprite: N('giraffe.grund'), overlay: giraffeOben,
      draw: drawGiraffe, tap: tapGiraffe },
      { need: 'fun', rate: 12, dur: 7, pose: N('fuettern_hoch'), slots: [-4], sfx: N('giraffe_munch'), end: endeFuettern('gluecklich') }),
    [N('elefant')]: tier({ w: 42, h: 30, layer: PS.LAYER.FURN, tags: TAGS.concat(['wasser', 'dusche']), stimme: N('elephant_toot'),
      sprite: N('elefant.grund'), overlay: elefantOben, draw: drawElefant, tap: tapElefant },
    { need: 'hygiene', rate: 10, dur: 6, pose: N('dusche'), slots: [-8], sfx: N('water_spray'),
      appeal(S, c) {
        const jz = PS.Cal.season(S), w = PS.Env.weather(S);
        return lust(S, c) * (jz === 'winter' || w === 'schnee' ? 0.3 : jz === 'sommer' ? 1.5 : 1);
      },
      start(S, c, o) { o.state.trick = 6; },
      end(S, c, o, interrupted) {
        o.state.trick = 0;
        if (interrupted) return;
        if (c.needs.fun != null) c.needs.fun = Math.min(100, c.needs.fun + 8);
        freude(S, c, 'verspielt', false);
      } }),
    [N('robben')]: tier({ w: 56, h: 22, layer: PS.LAYER.BACK, tags: TAGS.concat(['wasser', 'show']), stimme: N('seal_bark'),
      sprite: N('robben.grund'), overlay: robbenOben, draw: drawRobben, tap: tapRobben },
    { need: 'fun', rate: 13, dur: 7, pose: N('werfen'), slots: [-6, 62], sfx: N('seal_bark'), prefer: null,
      start(S, c, o) { if (!(o.state.show > 0)) o.state.show = 6; }, end: endeFuettern('verspielt') }),
    [N('pinguine')]: tier({ w: 46, h: 22, layer: PS.LAYER.BACK, tags: TAGS.concat(['wasser']), stimme: N('penguin_honk'),
      sprite: N('pinguine.grund'), overlay: pinguineOben, draw: drawPinguine, tap: tapPinguine },
    { need: 'fun', rate: 12, dur: 6, pose: N('fuettern'), slots: [-5, 50], sfx: N('penguin_honk'), end: endeFuettern('gluecklich') }),
    [N('affen')]: tier({ w: 40, h: 48, layer: PS.LAYER.TALL, stimme: N('monkey_ooh'),
      sprite: N('affen.grund'), spriteTheme: true, overlay: affenOben, draw: drawAffen, tap: tapAffen },
      { need: 'fun', rate: 14, dur: 7, pose: N('affe'), slots: [-6, 46], sfx: N('monkey_ooh'), end: verspielt }),
    [N('schildkroeten')]: tier({ w: 32, h: 10, layer: PS.LAYER.BACK, stimme: N('turtle_blub'),
      sprite: N('schildkroeten.grund'), overlay: kroetenOben, draw: drawSchildkroeten, tap: tapSchildkroeten },
      { need: 'fun', rate: 9, dur: 7, pose: N('streicheln'), slots: [-4, 36], end: endeFuettern('zufrieden') }),
  };

  PS.Packs.addTo(ID, { types });
})(globalThis.PS = globalThis.PS || {});
