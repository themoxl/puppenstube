// Pack „Krabbeln & Bauklötze“ (kleinkind, plan/01 §3 Block 22, Welle 2).
// Tut: Spielsachen für Kleinkinder (und die Kind-Figur): Bauklotzkiste (Turm wächst bei jedem Tippen, fällt
//      um, kurz grummelig, dann Lachen), Laufgitter mit hüpfendem Kuscheltier, Entchen-Töpfchen mit Fanfare
//      (abstrakt, nichts zu sehen), Bällebad, Steckspiel (übt Lernen), Kindertisch zum Essen und Spielen,
//      Messlatte an der Wand (je Figur und Lebensphase ein Strich mit Köpfchen, auch beim Wachsen).
//      Kleinkinder krabbeln von selbst los, ziehen sich hoch, machen wackelige Schritte und plumpsen lachend
//      auf den Po (Aktion kleinkind:krabbeln). Größere spielen mit Kleinkindern Guckguck (Aktion
//      kleinkind:guckguck, auch als Eintrag im Miteinander-Rad).
// Bietet: Ereignisse 'kleinkind:turmUm' {S, o, c}, 'kleinkind:toepfchen' {S, c}, 'kleinkind:strich' {S, c, mark};
//         api: klotzDazu(S, o, c), turmUmwerfen(S, o, c), messen(S, c, opts), striche(S), istKlein(c).
// Nutzt: charStageChanged, activated; PS.Life.stage/metrics/spawn/bump, PS.Sim.busy/walkTo/puff/sfx/say/later/locOf,
//        PS.Loc.of, PS.Feelings.cause (gefuehle, optional), Tag skill:lernen (charakter, optional),
//        Bedürfnis 'wachsen:kuscheln' (nur wenn wachsen es registriert), Ring-Eintrag (miteinander, optional),
//        catalog.price (geld/einrichten, optional; ohne Geld gratis).
// Daten: o.state.turm/form (persist), S.ext.kleinkind = { tuerme, toepfchen, marks: [{c, st, h, hair, skin}] }.
// Kern-Wünsche: fx der Pose während busy ohne Objekt (K9). Behelf: Krabbeln und Guckguck planen ihre Töne beim
//        Start über PS.Sim.later und zeichnen nach c.busy.t (F.t ist c.anim und läuft durch).
// Stil: Farben aus PS.C bzw. einmal gemischt, Umriss über box(), höchstens 60–90 Rechtecke je Objekt.
// HD (plan/04 §5, H2 Teil 2): Bilder in 31-kleinkind/art/kleinkind.json (Objekte, Partikel, Symbol, Löffel) und
//      kleinkind-figur.json (Krabbel-Körper, Guckguck-Hände; Schlüsselrampen, je Figur umgefärbt). Jeder Typ hat
//      sprite(o, S, night) → Frame; Bewegtes bleibt Code im overlay (Turmklötze mit Wackeln, Striche der Messlatte
//      mit Haut/Haar der Figur in R2). Partikel und Pose-Overlays zeichnen ihr Bild über A.spr bzw. PS.Sprites.draw,
//      Krabbeln den Körper als Bild und den Kopf über drawHead. Die alten draw-Funktionen bleiben bis H3 als
//      Rückfall (Bild fehlt oder lädt noch).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'kleinkind';

  // Typen
  const T_MESS = ID + ':messlatte', T_KISTE = ID + ':bauklotzkiste', T_GITTER = ID + ':laufgitter';
  const T_TOPF = ID + ':toepfchen', T_BAELLE = ID + ':baellebad', T_STECK = ID + ':steckspiel';
  const T_TISCH = ID + ':kindertisch';
  // Posen
  const P_BAUEN = ID + ':bauen', P_GITTER = ID + ':gitter', P_TOPF = ID + ':toepfchen', P_BAELLE = ID + ':baellebad';
  const P_STECK = ID + ':stecken', P_TISCH = ID + ':tischchen', P_MESSEN = ID + ':messen';
  const P_KRABBELN = ID + ':krabbeln', P_GUCK = ID + ':guckguck';
  // Aktionen
  const A_KRABBELN = ID + ':krabbeln', A_GUCK = ID + ':guckguck';
  // Partikel
  const PT_KLOTZ = ID + ':klotz', PT_BALL = ID + ':ball', PT_FORM = ID + ':form';
  // Töne (englisch, thema_ding, 03 §4.3)
  const S_BLOCKS = ID + ':toddler_blocks', S_TUMBLE = ID + ':toddler_tumble', S_FANFARE = ID + ':toddler_fanfare';
  const S_PEEK = ID + ':toddler_peekaboo', S_BALLS = ID + ':toddler_balls', S_SQUEAK = ID + ':toddler_squeak';
  const S_PLOP = ID + ':toddler_plop';
  // Bedürfnis Kuscheln gehört dem Pack wachsen (02 §4.6); wird nur benutzt, wenn es registriert ist
  const KUSCHELN = 'wachsen:kuscheln';

  const STAGES = ['baby', 'kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const KLEIN = ['kleinkind', 'kind'];                    // Spielsachen: Kleinkind und Kind-Figur
  const MAX_MARKS = 12;
  const KRABBEL_DUR = 6.5, KRABBEL_WEG = 16;                // Sekunden, Pixel (Krabbeln + Schritte)
  const GUCK_DUR = 4;

  const tune = { turmMax: 7, krabbelScore: 22, guckScore: 18, guckCooldown: 90, krabbelCooldown: 45 };

  // ---------------------------------------------------------------------------
  // Farben (einmal berechnet, nicht pro Bild)
  const HOLZ = C.woodLight, HOLZ_D = C.woodDark, HOLZ_L = U.mix(C.woodLight, C.white, 0.4);
  const KLOTZ = [C.red, C.yellow, C.blue, C.green, C.orange, C.purple, C.pink];
  const KLOTZ_L = KLOTZ.map((c) => U.mix(c, C.white, 0.45));
  const BALL = [C.red, C.yellow, C.blue, C.green, C.pink, C.orange];
  const POLSTER = U.mix(C.blue, C.white, 0.55), POLSTER_D = U.mix(C.blue, C.white, 0.3);
  const BAER = C.pink, BAER_L = U.mix(C.pink, C.white, 0.5);     // rosa Teddy: hebt sich vom Holz ab
  const ENTE = C.yellow, ENTE_D = U.mix(C.yellow, C.orange, 0.5), TOPF = C.white, TOPF_D = C.greyLight;
  const BECKEN = C.teal, BECKEN_L = U.mix(C.teal, C.white, 0.4), BECKEN_D = U.mix(C.teal, C.ink, 0.25);
  const TISCH = U.mix(C.red, C.white, 0.2), TISCH_L = U.mix(C.red, C.white, 0.5);
  const STRICH = U.mix(C.red, C.ink, 0.2);
  const GIRAFFE = C.yellow, GIRAFFE_D = C.orange;

  // Arm-Stellungen ohne Allokation in heißen Pfaden: [links, rechts], 0 unten, 1 hoch
  const ARMS_00 = [0, 0], ARMS_11 = [1, 1], ARMS_10 = [1, 0], ARMS_01 = [0, 1];
  const HAND = {};                                         // Handfarbe je Hautfarbe (Guckguck), einmal gemischt

  // ---------------------------------------------------------------------------
  // Hilfen
  const stage = (c) => PS.Life.stage(c);
  const istKlein = (c) => { const s = stage(c); return s === 'kleinkind' || s === 'baby'; };
  const loc = (e) => PS.Sim.locOf(e);
  // Zeit seit Beginn des eigenen busy (c.anim läuft durch und taugt nicht als Phase)
  const busyT = (c, pose) => (c.mode === 'busy' && c.busy && c.busy.pose === pose ? c.busy.t : 0);

  function data(S) {
    const ext = S.ext || (S.ext = {});
    if (!ext[ID] || typeof ext[ID] !== 'object') ext[ID] = sanitize(undefined);
    return ext[ID];
  }

  function rect(o) {
    const L = PS.Loc.of(o);
    const r = L.objRect(o);
    return { x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + r.w / 2, floor: L.floorY(o.level) };
  }

  const cause = (S, c, art, staerke, dauer) => PS.Feelings.cause(S, c, art, { staerke, dauer, quelle: ID });

  // Kleinkinder (und Kinder), die nah an einem Objekt sind oder es benutzen
  function nahe(S, o, maxD) {
    const out = [];
    for (const c of S.chars) {
      if (loc(c) !== loc(o) || c.level !== o.level) continue;
      if (KLEIN.indexOf(stage(c)) < 0) continue;
      const usesIt = c.use && c.use.objId === o.id;
      if (usesIt || Math.abs(c.x - (o.x + 8)) <= maxD) out.push(c);
    }
    return out;
  }

  // ---------------------------------------------------------------------------
  // Bauklötze: Turm wächst, fällt um
  function klotzDazu(S, o, c) {
    const s = o.state;
    const n = Math.max(0, Math.floor(s.turm || 0));
    if (n >= tune.turmMax) return turmUmwerfen(S, o, c);
    s.turm = n + 1;
    s.wiggle = 0.4;
    const r = rect(o);
    PS.Sim.sfx(S_BLOCKS, { pitch: 0.9 + s.turm * 0.06, at: o });
    PS.Sim.puff(S, loc(o), 'sparkle', r.x + 6, r.y - s.turm * 4, 2, { spread: 3, color: KLOTZ[(s.turm - 1) % KLOTZ.length] });
    if (c && s.turm >= 4 && s.turm === tune.turmMax) cause(S, c, 'stolz', 2, 20);
    return true;
  }

  function turmUmwerfen(S, o, c) {
    const s = o.state;
    const n = Math.max(1, Math.floor(s.turm || 0));
    const r = rect(o);
    s.turm = 0;
    s.fallT = S.time;
    s.wiggle = 1;
    PS.Sim.sfx(S_TUMBLE, { at: o });
    PS.Sim.puff(S, loc(o), PT_KLOTZ, r.x + 6, r.y - n * 2, Math.min(10, n + 2),
      { spread: 6, vy: -50, g: 300, life: 1.4, floor: r.floor - 1 });
    const d = data(S);
    d.tuerme = Math.min(1e6, d.tuerme + 1);
    // Wer mitgebaut hat, ist kurz grummelig und lacht dann (01 Block 22, E14: höchstens kurz)
    const wer = c ? [c] : nahe(S, o, 28);
    for (const k of wer) {
      if (KLEIN.indexOf(stage(k)) < 0) continue;
      cause(S, k, 'grummelig', 1, 4);
      k._kkLacht = S.time + 2;
    }
    PS.emit(ID + ':turmUm', { S, o, c: c || null });
    return true;
  }

  // Nach dem kurzen Grummeln: lachen (tickSlow, 1 Hz)
  function lachen(S, c) {
    c._kkLacht = null;
    PS.Sim.sfx('giggle', { pitch: 1.35, at: c });
    PS.Sim.say(c, 'excited', 2);
    c.emote = { kind: 'happy', t: 0, dur: 1.2 };
    PS.Sim.puff(S, loc(c), 'star', c.x, c.y - 18, 2, { vy: -16 });
    cause(S, c, 'verspielt', 2, 30);
  }

  // ---------------------------------------------------------------------------
  // Messlatte: je Figur und Lebensphase ein Strich mit Köpfchen
  const HEX = /^#[0-9a-fA-F]{6}$/;
  function messen(S, c, opts) {
    const d = data(S);
    const st = stage(c);
    const m = PS.Life.metrics(c);
    const h = Math.round((m && m.h) || (st === 'kind' ? 18 : 24));
    for (const k of d.marks) if (k.c === c.id && k.st === st) return null;   // schon gemessen
    const look = c.look || {};
    const mark = { c: String(c.id).slice(0, 40), st, h, hair: HEX.test(look.hair) ? look.hair : C.brown,
      skin: HEX.test(look.skin) ? look.skin : '#f6d0b1' };
    d.marks.push(mark);
    while (d.marks.length > MAX_MARKS) d.marks.shift();
    if (!(opts && opts.still)) {
      for (const o of S.objects) {
        if (o.type !== T_MESS || loc(o) !== loc(c)) continue;
        const r = rect(o);
        PS.Sim.puff(S, loc(o), 'sparkle', r.x + 5, r.floor - h, 8, { spread: 6, color: C.yellow });
        o.state.wiggle = 0.6;
      }
      PS.Sim.sfx(S_FANFARE, { volume: 0.7, at: c });
      cause(S, c, 'stolz', 2, 30);
    }
    PS.emit(ID + ':strich', { S, c, mark });
    return mark;
  }

  // ---------------------------------------------------------------------------
  // Zeichnen (heiße Pfade: keine Closures, kein map/filter, feste Farben)
  const A = () => PS.Art;

  function drawMesslatte(x, y, w, h, s, S) {
    const Ar = A(), R = Ar.R, P = Ar.P;
    const yb = y + h;                          // Unterkante = Boden
    // Leiste
    Ar.box(x + 2, y + 6, 6, h - 6, HOLZ);
    R(x + 3, y + 7, 1, h - 8, HOLZ_L);
    for (let k = 4; k < h - 6; k += 4) R(x + 5, yb - k, (k % 8 === 0) ? 3 : 2, 1, HOLZ_D);
    // Giraffenkopf oben
    Ar.box(x + 1, y, 8, 7, GIRAFFE);
    P(x + 3, y + 2, C.ink); P(x + 6, y + 2, C.ink);
    R(x + 3, y + 4, 4, 2, GIRAFFE_D);
    P(x + 2, y - 1, GIRAFFE_D); P(x + 7, y - 1, GIRAFFE_D);
    P(x + 2, y + 5, C.cheek);
    // Striche mit Köpfchen
    const d = S && S.ext && S.ext[ID];
    const marks = d && d.marks;
    if (!marks) return;
    const n = Math.min(marks.length, MAX_MARKS);
    for (let i = 0; i < n; i++) {
      const m = marks[i];
      const my = yb - m.h;
      if (my < y + 1) continue;
      R(x, my, 9, 1, STRICH);
      R(x + 9, my - 2, 4, 4, C.ink);
      R(x + 10, my - 1, 2, 2, m.skin);
      R(x + 10, my - 2, 2, 1, m.hair);
    }
  }

  function drawKiste(x, y, w, h, s, S) {
    const Ar = A(), R = Ar.R, P = Ar.P;
    // Klötze oben in der Kiste
    Ar.box(x + 2, y, 5, 4, KLOTZ[0]);
    Ar.box(x + 6, y + 1, 5, 4, KLOTZ[2]);
    Ar.box(x + 10, y, 5, 4, KLOTZ[1]);
    // Kiste
    Ar.box(x, y + 3, w, h - 3, HOLZ);
    R(x + 1, y + 4, w - 2, 1, HOLZ_L);
    R(x + 3, y + 6, 2, 2, KLOTZ[3]); R(x + 7, y + 6, 2, 2, KLOTZ[0]); R(x + 11, y + 6, 2, 2, KLOTZ[2]);
    // Turm auf der Kiste
    const n = Math.min(Math.max(0, Math.floor(s.turm || 0)), 10);
    const time = S ? S.time : 0;
    for (let i = 0; i < n; i++) {
      const sway = n >= 5 ? Math.round(Math.sin(time * 2.6 + i * 0.5) * (i / 6)) : 0;
      const bx = x + 3 + sway, by = y - 4 * (i + 1);
      Ar.box(bx, by, 6, 4, KLOTZ[i % KLOTZ.length]);
      P(bx + 1, by + 1, KLOTZ_L[i % KLOTZ.length]);
    }
    // gerade umgefallen: Klötze liegen daneben
    const ft = s.fallT != null ? time - s.fallT : 99;
    if (ft >= 0 && ft < 3) {
      const fy = y + h - 3;
      Ar.box(x - 7, fy, 5, 3, KLOTZ[1]);
      Ar.box(x - 12, fy, 4, 3, KLOTZ[4]);
      Ar.box(x + w + 2, fy, 5, 3, KLOTZ[2]);
      Ar.box(x + w + 7, fy, 4, 3, KLOTZ[5]);
    }
  }

  function drawGitter(x, y, w, h, s, S, o) {
    const Ar = A(), R = Ar.R, P = Ar.P;
    // Matte
    R(x + 1, y + h - 3, w - 2, 2, POLSTER);
    R(x + 1, y + h - 3, w - 2, 1, POLSTER_D);
    // Kuscheltier (Bär) hüpft nach dem Antippen
    const ht = s.hopT != null && S ? S.time - s.hopT : 99;
    const hop = ht >= 0 && ht < 0.7 ? Math.round(Math.sin(ht / 0.7 * Math.PI) * 5) : 0;
    const used = o && o.occ && (o.occ[0] || o.occ[1]);
    const bx = used ? x + w - 8 : x + 9, by = y + h - 9 - hop;
    R(bx, by + 3, 5, 4, BAER);
    R(bx, by - 1, 5, 4, BAER);
    P(bx, by - 2, BAER); P(bx + 4, by - 2, BAER);
    P(bx + 1, by, C.ink); P(bx + 3, by, C.ink);
    R(bx + 1, by + 4, 3, 2, BAER_L);
    // Gitter: Handlauf, Eckpfosten, dünne Stäbe (Kuscheltier und Kind bleiben zu sehen), Boden
    R(x, y, w, 2, C.ink); R(x + 1, y, w - 2, 1, HOLZ_L);
    R(x, y + h - 1, w, 1, C.ink);
    R(x, y + 2, 2, h - 3, HOLZ_D); R(x + w - 2, y + 2, 2, h - 3, HOLZ_D);
    for (let i = 4; i < w - 2; i += 3) R(x + i, y + 2, 1, h - 3, HOLZ);
  }

  function drawTopf(x, y, w, h, s) {
    const Ar = A(), R = Ar.R, P = Ar.P;
    // Schüssel
    Ar.box(x + 1, y + 3, w - 2, h - 3, TOPF);
    R(x + 2, y + 4, w - 4, 1, TOPF_D);
    R(x + 2, y + h - 2, w - 4, 1, TOPF_D);
    // Entchenkopf vorne
    Ar.box(x - 1, y, 5, 5, ENTE);
    P(x + 1, y + 1, C.ink);
    R(x - 3, y + 2, 2, 2, C.orange);
    P(x + 2, y + 3, C.cheek);
    // Schwänzchen
    R(x + w - 2, y + 2, 2, 2, ENTE_D);
    if (s.wiggle > 0.3) P(x - 4, y, C.white);
  }

  function drawBaelle(x, y, w, h, s, S, o) {
    const Ar = A(), R = Ar.R;
    const used = o && o.occ && (o.occ[0] || o.occ[1]);
    const bob = (s.wiggle > 0 || used) && S ? Math.floor(S.time * 4) % 2 : 0;
    // Bälle (hinten höher)
    for (let i = 0; i < 9; i++) R(x + 2 + i * 3, y + 1 - (i % 2) * bob, 2, 2, BALL[i % BALL.length]);
    for (let i = 0; i < 8; i++) R(x + 3 + i * 3, y + 3 + ((i + 1) % 2) * bob, 2, 2, BALL[(i + 3) % BALL.length]);
    // Becken
    Ar.box(x, y + 4, w, h - 4, BECKEN);
    R(x + 1, y + 5, w - 2, 1, BECKEN_L);
    R(x + 1, y + h - 2, w - 2, 1, BECKEN_D);
    for (let i = 0; i < 4; i++) R(x + 4 + i * 6, y + 7, 2, 1, BALL[(i * 2) % BALL.length]);
  }

  // Formen: 0 Stern, 1 Herz, 2 Viereck (je 3×3)
  function form(Ar, k, x, y) {
    const R = Ar.R, P = Ar.P;
    if (k === 0) { R(x, y + 1, 3, 1, C.yellow); R(x + 1, y, 1, 3, C.yellow); }
    else if (k === 1) { R(x, y, 3, 2, C.red); P(x + 1, y + 2, C.red); }
    else R(x, y, 3, 3, C.blue);
  }

  function drawSteck(x, y, w, h, s) {
    const Ar = A(), R = Ar.R;
    Ar.box(x, y + 2, w, h - 2, HOLZ);
    R(x + 1, y + 3, w - 2, 1, HOLZ_L);
    // Schlitze oben, bunte Formen vorne
    R(x + 2, y + 3, 2, 1, HOLZ_D); R(x + 6, y + 3, 2, 1, HOLZ_D);
    form(Ar, 1, x + 1, y + 5); form(Ar, 2, x + 6, y + 6);
    // nächste Form liegt oben drauf
    const k = Math.abs(Math.floor(s.form || 0)) % 3;
    form(Ar, k, x + 3, y - 1);
  }

  function drawTisch(x, y, w, h, s, S, o) {
    const Ar = A(), R = Ar.R, P = Ar.P;
    // Platte und Beine
    Ar.box(x, y + 1, w, 3, TISCH);
    R(x + 1, y + 2, w - 2, 1, TISCH_L);
    R(x + 2, y + 4, 2, h - 4, HOLZ_D); R(x + w - 4, y + 4, 2, h - 4, HOLZ_D);
    // Becher und Teller mit Apfel
    const used = o && o.occ && (o.occ[0] || o.occ[1]);
    const lift = used && S ? Math.floor(S.time * 3) % 2 : 0;
    R(x + 3, y - 2 - lift, 3, 3, C.blue); P(x + 4, y - 2 - lift, C.white);
    R(x + 9, y, 6, 1, C.white);
    R(x + 11, y - 2, 2, 2, C.red); P(x + 12, y - 3, C.green);
  }

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §2.3, §5.4): Frame-Namen einmal gebaut, Auswahl ohne Allokation
  const F_STRICH = T_MESS + '.strich';
  const F_KISTE = [T_KISTE, T_KISTE + '.umgefallen'];
  const F_KLOTZ = KLOTZ.map((_, k) => T_KISTE + '.klotz.' + k);
  const F_GITTER = [T_GITTER, T_GITTER + '.benutzt'];                       // [frei, belegt]
  const F_HOPS = [[0, 1, 2].map((n) => T_GITTER + '.hopsen.' + n), [0, 1, 2].map((n) => T_GITTER + '.benutzt.hopsen.' + n)];
  const F_TOPF = [T_TOPF, T_TOPF + '.quietschen'];
  const F_WACKELN = [T_BAELLE + '.wackeln.0', T_BAELLE + '.wackeln.1'];
  const F_STECK = ['stern', 'herz', 'viereck'].map((f) => T_STECK + '.' + f);
  const F_ESSEN = [T_TISCH + '.essen.0', T_TISCH + '.essen.1'];
  const F_LOEFFEL = 'pose.' + P_TISCH + '.over';
  const F_GUCK = 'pose.' + P_GUCK + '.over';                                // + .k9 | .k10 (Kopfklasse)
  const F_GUCK_K = { 9: F_GUCK + '.k9', 10: F_GUCK + '.k10' };
  const F_KR = 'pose.' + P_KRABBELN + '.k8';                                // nur Kleinkind (k8, b6x4, lh 3)
  const F_KR_VIER = [F_KR + '.vier.0', F_KR + '.vier.1'];
  const F_KR_HOCH = [F_KR + '.hoch.0', F_KR + '.hoch.1', F_KR + '.hoch.2'];  // pull 3, 2, 1
  const F_KR_LAUFEN = [F_KR + '.laufen.0', F_KR + '.laufen.1'];
  const F_KR_PLUMPS = F_KR + '.plumps';
  const F_PKLOTZ = KLOTZ.map((_, k) => 'p.' + PT_KLOTZ + '.' + k);
  const F_PBALL = BALL.map((_, k) => 'p.' + PT_BALL + '.' + k);
  const F_PFORM = [0, 1, 2].map((k) => 'p.' + PT_FORM + '.' + k);         // Stern gelb, Herz rot, Viereck blau

  // Bild da und dekodiert? (ohne PS.Sprites: nein, dann zeichnet der alte Code)
  const bild = (name) => !!PS.Sprites && PS.Sprites.drawable(name);
  const belegt = (o) => !!(o && o.occ && (o.occ[0] || o.occ[1]));
  const zeit = (S) => (S && S.time) || 0;

  // Typen: Zustand → Frame (gleiche Unterscheidungen wie die draw-Funktionen oben)
  function sprKiste(o, S) {
    const s = o.state, ft = s.fallT != null ? zeit(S) - s.fallT : 99;
    return F_KISTE[ft >= 0 && ft < 3 ? 1 : 0];
  }
  function sprGitter(o, S) {
    const s = o.state, b = belegt(o) ? 1 : 0;
    const ht = s.hopT != null && S ? zeit(S) - s.hopT : 99;
    return ht >= 0 && ht < 0.7 ? F_HOPS[b][Math.min(2, Math.floor((ht / 0.7) * 3))] : F_GITTER[b];
  }
  function sprTopf(o) { return F_TOPF[o.state.wiggle > 0.3 ? 1 : 0]; }
  function sprBaelle(o, S) {
    return (o.state.wiggle > 0 || belegt(o)) && S ? F_WACKELN[Math.floor(zeit(S) * 4) & 1] : T_BAELLE;
  }
  function formNr(s) {
    const k = Math.abs(Math.floor(s.form || 0)) % 3;
    return k === 1 || k === 2 ? k : 0;
  }
  function sprSteck(o) { return F_STECK[formNr(o.state)]; }
  function sprTisch(o, S) { return belegt(o) && S ? F_ESSEN[Math.floor(zeit(S) * 3) & 1] : T_TISCH; }

  // Messlatte: je Strich Haut und Haare der Figur als Code (Halbpixel), Ring, Augen und Mund als Bild darüber
  function overMess(x, y, w, h, s, S) {
    const d = S && S.ext && S.ext[ID];
    const marks = d && d.marks;
    if (!marks || !marks.length) return;
    const Ar = A(), R2 = Ar.R2, yb = y + h;
    const n = Math.min(marks.length, MAX_MARKS);
    for (let i = 0; i < n; i++) {
      const m = marks[i], my = yb - m.h;
      if (my < y + 1) continue;
      R2(x + 9.5, my - 1.5, 3, 3, m.skin);
      R2(x + 9.5, my - 1.5, 3, 1, m.hair);
      Ar.spr(F_STRICH, x, my);
    }
  }

  // Bauklotzkiste: Turm aus Einzelklötzen (Unterkante y − 4i), ab 5 Klötzen wackelt er (Halbpixel)
  function overKiste(x, y, w, h, s, S) {
    const n = Math.min(Math.max(0, Math.floor(s.turm || 0)), 10);
    if (!(n > 0)) return;
    const Ar = A(), time = zeit(S);
    for (let i = 0; i < n; i++) {
      const sway = n >= 5 ? Math.sin(time * 2.6 + i * 0.5) * (i / 6) : 0;
      Ar.spr(F_KLOTZ[i % F_KLOTZ.length], x + 3 + sway, y - 4 * i);
    }
  }

  // Figurenbilder umfärben (plan/04 §5.6): Schlüsselrampen wie figuren.mjs (Haut = Hautton 2, cloth1/cloth2 =
  // grelle Marker); mit hd/figuren kommen Rampen und Tabelle aus PS.Art.figRamp/figMap. Schlüssel je Farbsatz
  // einmal von PS.Sprites.recolor geholt und gemerkt (nie je Bild neu gerechnet).
  const KEY_HAUT = ['#a8604f', '#e3a98d', '#f6d0b1', '#fde3cc', '#fff4e8'];
  const KEY_C1 = '#c040b8', KEY_C2 = '#40b8c0';
  const isHex = (v) => typeof v === 'string' && HEX.test(v);
  function rampeVon(col) {
    const Ar = A();
    if (typeof Ar.figRamp === 'function') return Ar.figRamp(col);
    return String(col).toLowerCase() === KEY_HAUT[2] ? KEY_HAUT : PS.Sprites.ramp(col);
  }
  const PALS = new Map();
  function palVon(group, skin, shirt, pants) {
    const SP = PS.Sprites;
    if (!SP || typeof SP.recolor !== 'function') return null;
    const sig = group + '|' + skin + '|' + shirt + '|' + pants;
    if (PALS.has(sig)) return PALS.get(sig);
    if (PALS.size >= 64) PALS.clear();
    let map = {};
    const Ar = A();
    if (shirt != null && typeof Ar.figMap === 'function') map = Ar.figMap({ skin, hair: C.brown }, { shirt, pants });
    else {
      if (isHex(skin)) SP.rampMap(KEY_HAUT, rampeVon(skin), map);
      if (isHex(shirt)) SP.rampMap(KEY_C1, rampeVon(shirt), map);
      if (isHex(pants)) SP.rampMap(KEY_C2, rampeVon(pants), map);
    }
    const key = SP.recolor(group, map) || null;
    PALS.set(sig, key);
    return key;
  }
  const OPT_FIG = { flip: false, anchor: null, pal: null, alpha: null };
  function sprFig(name, x, y, flip, pal) {
    OPT_FIG.flip = !!flip;
    OPT_FIG.pal = pal || null;
    return PS.Sprites.draw(A().g(), name, x, y, OPT_FIG);
  }

  // Krabbeln: Körperbild je Phase (Kopf kommt aus drawHead). Versatz dx (Schwanken), Kopf oben links (hx, hy)
  // relativ zum Fußpunkt bei Blick nach rechts, Gesicht je Phase. Ein wiederverwendetes Ergebnis.
  const KB = { name: '', dx: 0, hx: 0, hy: 0, face: 'happy' };
  function krabbelBild(t, out) {
    out = out || KB;
    const step = Math.floor(t * 4) & 1;
    out.dx = 0;
    out.face = 'happy';
    if (t < 3) { out.name = F_KR_VIER[step]; out.hx = 1; out.hy = -11; }
    else if (t >= 5.5) { out.name = F_KR_PLUMPS; out.hx = -4; out.hy = -13; if (Math.floor(t * 5) & 1) out.face = 'open'; }
    else if (t < 4) {
      const pull = Math.min(3, Math.round((4 - t) * 3));
      out.name = pull > 0 ? F_KR_HOCH[3 - pull] : F_KR_LAUFEN[0];
      out.hx = -4; out.hy = -14 + pull;
    } else {
      out.dx = Math.round(Math.sin(t * 7));
      out.name = F_KR_LAUFEN[step]; out.hx = -4; out.hy = -14; out.face = 'wow';
    }
    return out;
  }

  // ---------------------------------------------------------------------------
  // Antippen (ohne ausgewählte Figur): jede Berührung bekommt Bild und Ton
  function tapMess(S, o, r) {
    const d = data(S);
    const R0 = rect(o);
    let n = 0;
    for (let i = d.marks.length - 1; i >= 0 && n < 4; i--, n++) {
      PS.Sim.puff(S, loc(o), 'sparkle', R0.x + 5, R0.floor - d.marks[i].h, 3, { spread: 5, color: C.yellow });
    }
    if (!n) PS.Sim.puff(S, loc(o), 'sparkle', R0.x + 5, R0.y + 4, 5, { spread: 4 });
    o.state.wiggle = 0.6;
    PS.Sim.sfx('sparkle', { at: o });
  }

  function tapKiste(S, o) { klotzDazu(S, o, null); }

  function tapGitter(S, o) {
    o.state.hopT = S.time;
    const r = rect(o);
    PS.Sim.sfx(S_SQUEAK, { at: o });
    PS.Sim.puff(S, loc(o), 'heart', r.x + 11, r.y - 2, 1, { vy: -14 });
  }

  function tapTopf(S, o) {
    o.state.wiggle = 1;
    const r = rect(o);
    PS.Sim.sfx(S_SQUEAK, { pitch: 1.15, at: o });
    PS.Sim.puff(S, loc(o), 'bubble', r.x, r.y, 2, { spread: 2, vy: -12 });
  }

  function tapBaelle(S, o) {
    o.state.wiggle = 1.2;
    const r = rect(o);
    PS.Sim.sfx(S_BALLS, { at: o });
    PS.Sim.puff(S, loc(o), PT_BALL, r.cx, r.y + 2, 8, { spread: 10, vy: -70, g: 260, life: 1.3, floor: r.floor - 1 });
  }

  function tapSteck(S, o) {
    const s = o.state;
    const k = Math.abs(Math.floor(s.form || 0)) % 3;
    const r = rect(o);
    PS.Sim.puff(S, loc(o), PT_FORM, r.x + 4, r.y - 2, 1, { spread: 0, vx: 0, vy: -20, g: 200, life: 0.6, floor: r.y + 3,
      color: k === 0 ? C.yellow : k === 1 ? C.red : C.blue });
    s.form = (k + 1) % 3;
    s.wiggle = 0.5;
    PS.Sim.sfx(S_PLOP, { at: o });
  }

  function tapTisch(S, o) {
    o.state.wiggle = 0.8;
    const r = rect(o);
    PS.Sim.sfx('tap', { pitch: 1.5, at: o });
    PS.Sim.puff(S, loc(o), 'apple', r.x + 12, r.y, 1, { vx: 0, vy: -50, g: 260, life: 1.1, floor: r.y + 1 });
  }

  // ---------------------------------------------------------------------------
  // Benutzen: Hooks (Kern ruft start/end/appeal, fx hängt an der Pose)
  const reizKlein = (S, c) => (stage(c) === 'kleinkind' ? 1.6 : 0.8);   // Kleinkinder lieben es, Kinder mögen es

  function endKiste(S, c, o, interrupted) {
    if (interrupted) return;
    if ((o.state.turm || 0) >= 3) turmUmwerfen(S, o, c);   // zum Schluss: umwerfen, grummeln, lachen
  }

  function endTopf(S, c, o, interrupted) {
    if (interrupted) return;
    const d = data(S);
    d.toepfchen = Math.min(1e6, d.toepfchen + 1);
    PS.Sim.sfx(S_FANFARE, { at: c });
    PS.Sim.puff(S, loc(c), 'star', c.x, c.y - 16, 4, { spread: 6, vy: -22 });
    if (d.toepfchen % 5 === 0) PS.Sim.puff(S, loc(c), 'sparkle', c.x, c.y - 20, 12, { spread: 12, color: C.pink });
    c.emote = { kind: 'happy', t: 0, dur: 1.2 };
    PS.Sim.say(c, 'excited', 2);
    cause(S, c, 'stolz', 2, 30);
    PS.emit(ID + ':toepfchen', { S, c });
  }

  function endMess(S, c, o, interrupted) {
    if (interrupted) return;
    if (!messen(S, c)) {
      // schon gemessen: trotzdem funkeln die Striche
      tapMess(S, o);
    }
  }

  function endBaelle(S, c, o, interrupted) {
    if (interrupted) return;
    PS.Sim.sfx('giggle', { pitch: 1.3, at: c });
    cause(S, c, 'verspielt', 2, 30);
  }

  function endSteck(S, c, o, interrupted) {
    if (interrupted) return;
    PS.Sim.puff(S, loc(c), 'star', c.x, c.y - 16, 2, { vy: -18 });
    cause(S, c, 'stolz', 1, 20);
  }

  // ---------------------------------------------------------------------------
  // Posen
  const fxNull = (o) => !o || !o.state;

  // Krabbeln, hochziehen, wackelige Schritte, auf den Po plumpsen (ganzer Körper selbst gezeichnet)
  function krabbelWeg(t) {
    if (t < 3) return (t / 3) * 12;
    if (t < 4) return 12;
    if (t < 5.5) return 12 + ((t - 4) / 1.5) * (KRABBEL_WEG - 12);
    return KRABBEL_WEG;
  }

  function drawKrabbeln(S, c, F) {
    const Ar = A(), R = Ar.R;
    const t = U.clamp(busyT(c, P_KRABBELN), 0, KRABBEL_DUR);
    const hw = F.hw, hh = F.hh, bw = F.bw, bh = F.bh, lh = F.lh;
    const look = F.look, skin = look.skin, out = F.out;
    const dir = c.dir >= 0 ? 1 : -1;
    const x = F.x + Math.round(krabbelWeg(t) * dir);
    const y = F.y;
    // HD: Rumpf, Arme und Beine als ein Bild (nach rechts gezeichnet, gespiegelt bei Blick nach links, umgefärbt),
    // der Kopf an derselben Stelle wie bisher über drawHead (mit hd/figuren aus den Kern-Frames)
    if (hw === 8 && hh === 7 && bw === 6 && bh === 4 && lh === 3) {
      const b = krabbelBild(t);
      if (bild(b.name)) {
        const flip = dir < 0, px = x + b.dx;
        sprFig(b.name, px, y, flip, palVon(F_KR, skin, out.shirt, out.pants));
        Ar.drawHead(c, flip ? px - b.hx - hw : px + b.hx, y + b.hy, hw, hh, b.face, look);
        return;
      }
    }
    const step = Math.floor(t * 4) % 2;
    if (t < 3) {
      // auf allen vieren: Rumpf waagerecht, Kopf vorne
      const tx = dir > 0 ? x - 7 : x - 1;
      Ar.box(tx, y - 7, 9, bh + 1, out.shirt);
      R(tx + 1, y - 3, 2, 3 - step, out.pants);              // Knie hinten
      R(tx + 6, y - 3, 2, 2 + step, skin);                   // Hand vorne
      R(tx + (dir > 0 ? 0 : 7), y - 2, 2, 2, out.pants);
      Ar.drawHead(c, dir > 0 ? x + 1 : x - hw - 1, y - 7 - hh + 3, hw, hh, 'happy', look);
      return;
    }
    if (t >= 5.5) {
      // plumps! sitzt auf dem Po und lacht
      const bx = x - Math.floor(bw / 2), by = y - bh - 2;
      R(bx - 1, y - 2, bw + 2, 2, out.pants);
      Ar.box(bx, by, bw, bh + 1, out.shirt);
      R(bx - 2, by - 3, 2, 3, skin); R(bx + bw, by - 3, 2, 3, skin);   // Arme hoch vor Freude
      Ar.drawHead(c, x - Math.floor(hw / 2), by - hh, hw, hh, Math.floor(t * 5) % 2 ? 'open' : 'happy', look);
      return;
    }
    // hochziehen (3–4 s) und wackelige Schritte (4–5,5 s)
    const pull = t < 4 ? Math.round((4 - t) * 3) : 0;
    const sway = t >= 4 ? Math.round(Math.sin(t * 7)) : 0;
    const xx = x + sway;
    const legTop = y - lh + pull;
    R(xx - 3, legTop, 2, y - legTop, out.pants);
    R(xx + 1, legTop + (t >= 4 ? step : 0), 2, Math.max(1, y - legTop - (t >= 4 ? step : 0)), out.pants);
    const bx = xx - Math.floor(bw / 2), by = legTop - bh;
    Ar.box(bx, by, bw, bh, out.shirt);
    // Arme zur Seite gestreckt (Gleichgewicht)
    R(bx - 2, by, 2, 2, skin); R(bx + bw, by, 2, 2, skin);
    Ar.drawHead(c, xx - Math.floor(hw / 2), by - hh, hw, hh, t >= 4 ? 'wow' : 'happy', look);
  }

  // Guckguck: Hände vors Gesicht, dann „da!“ (bei 0,8 s und 2,4 s; dazu passen die Rufe aus guckRufe)
  function guckZu(c) { return Math.floor(busyT(c, P_GUCK) * 1.25) % 2 === 0; }

  const poses = {
    [P_BAUEN]: {
      sitting: true,
      arms(t) { return Math.floor(t * 2) % 2 ? ARMS_01 : ARMS_00; },
      face(c, S) { return c._kkLacht && S && S.time < c._kkLacht ? 'sad' : 'happy'; },
      fx: { every: 1.3, run(S, c, o) { if (!fxNull(o)) klotzDazu(S, o, c); } },
    },
    [P_GITTER]: {
      sitting: true, behind: true, face: 'happy',
      arms(t) { return Math.floor(t * 2) % 2 ? ARMS_11 : ARMS_00; },
      fx: { every: 2.2, run(S, c, o) {
        if (fxNull(o)) return;
        o.state.hopT = S.time;
        PS.Sim.puff(S, loc(c), 'heart', c.x, c.y - 16, 1, { vy: -12 });
        if (U.chance(0.5)) PS.Sim.sfx(S_SQUEAK, { volume: 0.5, pitch: 0.9, at: c });
      } },
    },
    [P_TOPF]: {
      sitting: true, face: 'neutral',
      arms() { return ARMS_00; },
      fx: { every: 1.5, run(S, c) { if (U.chance(0.4)) PS.Sim.say(c, 'happy', 1); } },
    },
    [P_BAELLE]: {
      sitting: true, behind: true, face: 'happy',
      arms(t) { return Math.floor(t * 4) % 2 ? ARMS_10 : ARMS_01; },
      fx: { every: 1.1, run(S, c, o) {
        PS.Sim.puff(S, loc(c), PT_BALL, c.x, c.y - 10, 3, { spread: 6, vy: -60, g: 260, life: 1.1, floor: c.y });
        if (U.chance(0.6)) PS.Sim.sfx(S_BALLS, { volume: 0.5, pitch: U.rand(0.9, 1.1), at: c });
        if (!fxNull(o)) o.state.wiggle = 0.6;
      } },
    },
    [P_STECK]: {
      sitting: true, face: 'happy',
      arms(t) { return Math.floor(t * 1.5) % 2 ? ARMS_01 : ARMS_00; },
      fx: { every: 1.6, run(S, c, o) { if (!fxNull(o)) tapSteck(S, o); } },
    },
    [P_TISCH]: {
      sitting: true,
      face(c) { return Math.floor((c.anim || 0) * 5) % 2 ? 'open' : 'happy'; },
      arms(t) { return Math.floor(t * 3) % 2 ? ARMS_01 : ARMS_00; },
      overlay(S, c, F) {
        if (!(F.armR > 0)) return;
        const Ar = A();
        // Löffel in der rechten Hand (Pivot = Hand, zeigt wie bisher nach außen rechts)
        if (bild(F_LOEFFEL)) { Ar.spr(F_LOEFFEL, F.handR.x, F.handR.y); return; }
        Ar.R(F.handR.x, F.handR.y - 1, 2, 1, C.greyLight);
      },
      fx: { every: 1.5, run(S, c) { PS.Sim.sfx('eat', { pitch: 1.3, volume: 0.5, at: c }); } },
    },
    [P_MESSEN]: {
      face: 'wow',
      arms() { return ARMS_01; },              // Hand an den Kopf: so groß!
      bob() { return 0; },
    },
    [P_KRABBELN]: {
      face: 'happy',
      draw: drawKrabbeln,
      box(c) { return { x0: c.x - 10, x1: c.x + 10, y0: c.y - 15, y1: c.y + 3 }; },
    },
    [P_GUCK]: {
      face: 'happy',
      arms(t, c) { return guckZu(c) ? ARMS_11 : ARMS_00; },
      // Hände (etwas dunkler als das Gesicht) über den Augen (Augenlage wie PS.Art.face), der Mund lacht darunter
      overlay(S, c, F) {
        if (!guckZu(c)) return;
        // HD: Hände als Bild je Kopfklasse (k9, k10), Pivot = Kopf oben links, nach rechts gezeichnet; gespiegelt
        // liegt der Pivot rechts oben am Kopf. Hautton über die Schlüsselrampe.
        const name = F_GUCK_K[F.hw];
        if (name && bild(name)) {
          const hx0 = F.x - Math.floor(F.hw / 2), flip = !(c.dir > 0);
          sprFig(name, flip ? hx0 + F.hw : hx0, F.headTop, flip, palVon(F_GUCK, F.look.skin, null, null));
          return;
        }
        const R = A().R, narrow = F.hw <= 8, d = c.dir > 0 ? 1 : 0;
        const hand = HAND[F.look.skin] || (HAND[F.look.skin] = U.mix(F.look.skin, C.ink, 0.22));
        const hx = F.x - Math.floor(F.hw / 2), ey = F.headTop + Math.floor(F.hh / 2);
        const e1 = hx + (narrow ? 1 : 2) + d, e2 = hx + F.hw - (narrow ? 3 : 4) + d;
        R(e1 - 1, ey - 2, 3, 3, hand); R(e2 - 1, ey - 2, 3, 3, hand);
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Aktionen (02 §4.7): Krabbeln (Kleinkind) und Guckguck (Größere mit Kleinkind)
  function freiFuerSpiel(c) {
    return c.mode === 'idle' && !c.item;
  }

  const actions = {
    [A_KRABBELN]: {
      band: 'wunsch', stages: ['kleinkind'], cooldown: tune.krabbelCooldown,
      plan(S, c, ctx) {
        if (stage(c) !== 'kleinkind') return null;
        const dl = ctx && ctx.dl != null ? ctx.dl : PS.Sim.daylight(S.clock);
        if (dl < 0.5) return null;                       // nachts wird geschlafen, nicht getobt
        return { score: tune.krabbelScore + (c.needs.fun < 50 ? 10 : 0) };
      },
      run(S, c) {
        // Richtung mit Platz wählen, damit der Weg nicht an der Wand endet
        const L = PS.Loc.of(c);
        let dir = c.dir >= 0 ? 1 : -1;
        if (L.clampX(c.level, c.x + dir * (KRABBEL_WEG + 2)) !== c.x + dir * (KRABBEL_WEG + 2)) dir = -dir;
        c.dir = dir;
        if (!PS.Sim.busy(S, c, { dur: KRABBEL_DUR, pose: P_KRABBELN, action: A_KRABBELN, data: { dir } })) return false;
        for (const d of [0.4, 1.4, 2.4, 4.3, 4.9]) PS.Sim.later(S, d, 'step', { pitch: 1.5, volume: 0.4, at: c });
        PS.Sim.later(S, 5.5, S_PLOP, { pitch: 1.3, volume: 0.6, at: c });
        return true;
      },
      done(S, c, d, interrupted) {
        if (interrupted) return;
        const L = PS.Loc.of(c);
        const dir = d && d.dir < 0 ? -1 : 1;
        c.x = L.clampX(c.level, c.x + dir * KRABBEL_WEG);
        c.needs.fun = Math.min(100, c.needs.fun + 12);
        c.emote = { kind: 'happy', t: 0, dur: 1.0 };
        PS.Sim.sfx('giggle', { pitch: 1.4, at: c });
        PS.Sim.puff(S, loc(c), 'star', c.x, c.y - 14, 2, { vy: -16 });
        cause(S, c, 'verspielt', 2, 30);
      },
    },
    [A_GUCK]: {
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: tune.guckCooldown,
      plan(S, c, ctx) {
        if (istKlein(c)) return null;
        const list = (ctx && ctx.chars) || S.chars;
        let best = null, bestD = 1e9;
        for (const b of list) {
          if (b === c || stage(b) !== 'kleinkind' || loc(b) !== loc(c) || !freiFuerSpiel(b)) continue;
          const d = Math.abs(b.x - c.x) + (b.level !== c.level ? 200 : 0);
          if (d < bestD) { bestD = d; best = b; }
        }
        if (!best) return null;
        return { score: tune.guckScore + (best.needs.fun < 50 ? 8 : 0), target: best.id };
      },
      run(S, c, plan) {
        const b = PS.Sim.findChar(S, plan && plan.target);
        if (!b || b === c) return false;
        const side = b.x > c.x ? -10 : 10;
        const L = PS.Loc.of(b);
        const x = L.clampX(b.level, b.x + side);
        return PS.Sim.walkTo(S, c, { loc: loc(b), level: b.level, x }, { action: A_GUCK, target: b.id });
      },
      arrive(S, c, goal) {
        const b = PS.Sim.findChar(S, goal && goal.target);
        if (!b || b.level !== c.level || Math.abs(b.x - c.x) > 30) return;
        c.dir = b.x >= c.x ? 1 : -1;
        if (b.mode === 'idle') b.dir = -c.dir;
        if (!PS.Sim.busy(S, c, { dur: GUCK_DUR, pose: P_GUCK, action: A_GUCK, data: { target: b.id } })) return;
        const p = c.voice && c.voice.pitch > 0 ? U.clamp(c.voice.pitch / 260, 0.7, 1.4) : 1;
        PS.Sim.later(S, 0.75, S_PEEK, { pitch: p, at: c });
        PS.Sim.later(S, 2.35, S_PEEK, { pitch: p, at: c });
      },
      done(S, c, d, interrupted) {
        if (interrupted) return;
        const b = PS.Sim.findChar(S, d && d.target);
        if (!b) return;
        b.emote = { kind: 'happy', t: 0, dur: 1.2 };
        PS.Sim.sfx('giggle', { pitch: 1.45, at: b });
        PS.Sim.puff(S, loc(b), 'heart', (b.x + c.x) / 2, b.y - 18, 3, { spread: 6, vy: -14 });
        b.needs.fun = Math.min(100, b.needs.fun + 12);
        c.needs.fun = Math.min(100, c.needs.fun + 6);
        PS.Life.bump(S, c, b, 2);
        cause(S, b, 'gluecklich', 2, 30);
        cause(S, c, 'verspielt', 1, 20);
      },
      ring: { icon: ID + ':guckguck', on: 'char', minHerzen: 0,
        when(S, a, b) { return !!b && stage(b) === 'kleinkind' && !istKlein(a); } },
    },
  };

  // ---------------------------------------------------------------------------
  // Spielstand
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const int = (v) => { const n = Number(v); return isFinite(n) ? U.clamp(Math.floor(n), 0, 1e6) : 0; };
    const marks = [];
    if (Array.isArray(d.marks)) {
      for (const m of d.marks) {
        if (!m || typeof m !== 'object' || typeof m.c !== 'string' || !m.c || STAGES.indexOf(m.st) < 0) continue;
        const h = Number(m.h);
        if (!isFinite(h)) continue;
        marks.push({ c: m.c.slice(0, 40), st: m.st, h: U.clamp(Math.round(h), 6, 30),
          hair: HEX.test(m.hair) ? m.hair : C.brown, skin: HEX.test(m.skin) ? m.skin : '#f6d0b1' });
      }
    }
    while (marks.length > MAX_MARKS) marks.shift();
    return { tuerme: int(d.tuerme), toepfchen: int(d.toepfchen), marks };
  }

  // ---------------------------------------------------------------------------
  // Klänge (Spitze klein halten: Aktion ≤ 0,30, Höhepunkt ≤ 0,20; 03 §4.2)
  const sounds = {
    // Holzklotz klackt auf den Turm
    [S_BLOCKS](Au, c, d, t, p, v) {
      Au.N(c, d, t, { f: 1900 * p, q: 3, a: 0.002, r: 0.05, v: 0.45 * v });
      return Au.T(c, d, t + 0.005, { w: 'triangle', f: 720 * p, f2: 640 * p, gl: 0.05, a: 0.002, r: 0.09, v: 0.3 * v });
    },
    // Turm purzelt: mehrere Klacks, die tiefer werden
    [S_TUMBLE](Au, c, d, t, p, v) {
      const at = [0, 0.09, 0.17, 0.26, 0.37, 0.5];
      let end = t;
      for (let i = 0; i < at.length; i++) {
        Au.N(c, d, t + at[i], { f: (1700 - i * 150) * p, q: 3, a: 0.002, r: 0.05, v: (0.4 - i * 0.04) * v });
        end = Au.T(c, d, t + at[i], { w: 'triangle', f: (680 - i * 60) * p, f2: (560 - i * 50) * p, gl: 0.06, a: 0.002, r: 0.08, v: (0.28 - i * 0.03) * v });
      }
      return end;
    },
    // kleine Fanfare: drei Töne und ein heller Schluss
    [S_FANFARE](Au, c, d, t, p, v) {
      const f = [523, 659, 784];
      for (let i = 0; i < 3; i++) Au.T(c, d, t + i * 0.11, { w: 'triangle', f: f[i] * p, a: 0.006, h: 0.05, r: 0.1, v: 0.26 * v });
      return Au.T(c, d, t + 0.33, { w: 'triangle', f: 1047 * p, a: 0.008, h: 0.12, r: 0.35, v: 0.24 * v, vib: [6, 8 * p] });
    },
    // Guck-guck: zwei weiche Rufe, der zweite höher
    [S_PEEK](Au, c, d, t, p, v) {
      Au.T(c, d, t, { f: 520 * p, f2: 700 * p, gl: 0.1, a: 0.01, h: 0.04, r: 0.12, v: 0.32 * v });
      return Au.T(c, d, t + 0.26, { f: 700 * p, f2: 1040 * p, gl: 0.12, a: 0.01, h: 0.05, r: 0.16, v: 0.32 * v });
    },
    // Plastikbälle hüpfen
    [S_BALLS](Au, c, d, t, p, v) {
      const at = [0, 0.07, 0.15, 0.2, 0.31], fr = [900, 1250, 760, 1100, 980];
      let end = t;
      for (let i = 0; i < at.length; i++) {
        end = Au.T(c, d, t + at[i], { f: fr[i] * p, f2: fr[i] * 0.7 * p, gl: 0.04, a: 0.002, r: 0.06, v: 0.3 * v });
      }
      return end;
    },
    // Quietscheente / Kuscheltier
    [S_SQUEAK](Au, c, d, t, p, v) {
      return Au.T(c, d, t, { w: 'triangle', f: 1300 * p, f2: 1750 * p, gl: 0.12, a: 0.01, h: 0.03, r: 0.1, v: 0.26 * v, vib: [28, 70 * p] });
    },
    // Form plumpst ins Steckspiel
    [S_PLOP](Au, c, d, t, p, v) {
      Au.N(c, d, t + 0.08, { ft: 'lowpass', f: 420 * p, a: 0.003, r: 0.08, v: 0.4 * v });
      return Au.T(c, d, t, { f: 420 * p, f2: 160 * p, gl: 0.11, a: 0.003, r: 0.12, v: 0.42 * v });
    },
  };

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Krabbeln & Bauklötze',
    requires: ['grundhaus', 'wachsen'],
    optional: ['gefuehle', 'miteinander', 'charakter', 'geld', 'einrichten'],
    canDisable: true,

    types: {
      [T_MESS]: {
        w: 10, h: 34, wall: 0, movable: true, layer: PS.LAYER.WALL, place: 'innen',
        sprite: T_MESS, overlay: overMess,
        draw: drawMesslatte, tap: tapMess, tags: ['deko', 'messlatte'],
        catalog: { group: 'deko', order: 60, price: 2 },
        use: { ads: { fun: 2 }, dur: 3, pose: P_MESSEN, slots: [5], sfx: 'pop', end: endMess },
      },
      [T_KISTE]: {
        w: 16, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        state: { turm: 0, fallT: -99 }, persist: ['turm'],
        sprite: sprKiste, overlay: overKiste, spriteStates: ['umgefallen'],
        draw: drawKiste, tap: tapKiste, tags: ['spielzeug', 'kleinkind', 'bauen'],
        catalog: { group: 'spielen', order: 60, price: 3 },
        use: { ads: { fun: 12 }, dur: 8, pose: P_BAUEN, slots: [8], stages: KLEIN, sfx: S_BLOCKS,
          appeal: reizKlein, end: endKiste },
      },
      [T_GITTER]: {
        w: 24, h: 12, movable: true, layer: PS.LAYER.FURN, place: 'innen',
        state: { hopT: -99 },
        sprite: sprGitter, spriteStates: ['benutzt', 'hopsen', 'benutzt.hopsen'],
        draw: drawGitter, tap: tapGitter, tags: ['kleinkind', 'baby', 'spielzeug'],
        catalog: { group: 'spielen', order: 61 },                 // Babysachen sind gratis
        use: { ads: { fun: 8 }, dur: 9, pose: P_GITTER, slots: [8, 16], sitY: 1, stages: ['baby', 'kleinkind'],
          sfx: S_SQUEAK, appeal: reizKlein },
      },
      [T_TOPF]: {
        w: 10, h: 8, movable: true, layer: PS.LAYER.SMALL, place: 'innen',
        sprite: sprTopf, spriteStates: ['quietschen'],
        draw: drawTopf, tap: tapTopf, tags: ['kleinkind', 'bad'],
        catalog: { group: 'bad', order: 60 },                     // Grundbedarf: gratis
        use: { ads: { hygiene: 14 }, dur: 4, pose: P_TOPF, slots: [5], sitY: 3, stages: ['kleinkind'], end: endTopf },
      },
      [T_BAELLE]: {
        w: 28, h: 10, movable: true, layer: PS.LAYER.FURN, place: 'beides',
        sprite: sprBaelle, spriteStates: ['wackeln'],
        draw: drawBaelle, tap: tapBaelle, tags: ['spielzeug', 'kleinkind'],
        catalog: { group: 'spielen', order: 62, price: 6 },
        use: { ads: { fun: 15 }, dur: 7, pose: P_BAELLE, slots: [8, 20], sitY: 2, stages: KLEIN, sfx: S_BALLS,
          appeal: reizKlein, end: endBaelle },
      },
      [T_STECK]: {
        w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        state: { form: 0 }, persist: ['form'],
        sprite: sprSteck, spriteStates: ['stern', 'herz', 'viereck'],
        draw: drawSteck, tap: tapSteck, tags: ['spielzeug', 'kleinkind', 'skill:lernen'], skill: 'lernen',
        catalog: { group: 'spielen', order: 63, price: 2 },
        use: { ads: { fun: 9 }, dur: 6, pose: P_STECK, slots: [5], stages: KLEIN, appeal: reizKlein, end: endSteck },
      },
      [T_TISCH]: {
        w: 18, h: 8, movable: true, layer: PS.LAYER.FURN, place: 'beides',
        sprite: sprTisch, spriteStates: ['essen'],
        draw: drawTisch, tap: tapTisch, tags: ['tisch', 'kleinkind'],
        catalog: { group: 'essen', order: 60 },                   // Essen ist gratis
        use: { ads: { hunger: 10, fun: 3 }, dur: 6, pose: P_TISCH, slots: [2, 16], sitY: 3, stages: KLEIN,
          sfx: 'eat', appeal: reizKlein },
      },
    },

    // Belegungsplan Zuhause: nur die Messlatte im OG-Treppenhaus (Wand 180–190); alles andere über die Möbelkiste
    placements: [
      { id: ID + ':messlatte_oben', type: T_MESS, loc: 'zuhause', level: 1, x: 180, ifFree: true },
    ],

    poses,
    actions,

    // Partikel: Farbe bzw. Form aus seed/color (nicht aus der Lebenszeit), darum Funktionen mit A.spr (Pivot =
    // Mitte, Halbpixel) statt Frame-Namen; ohne Bild wie bisher mit Rechtecken
    particles: {
      [PT_KLOTZ](Ar, p, x, y) {
        const k = Math.floor((p.seed || 0) * KLOTZ.length) % KLOTZ.length;
        if (bild(F_PKLOTZ[k])) { Ar.spr(F_PKLOTZ[k], p.x, p.y); return; }
        Ar.R(x - 1, y - 1, 3, 3, KLOTZ[k]);
        Ar.P(x - 1, y - 1, KLOTZ_L[k]);
      },
      [PT_BALL](Ar, p, x, y) {
        const k = Math.floor((p.seed || 0) * BALL.length) % BALL.length;
        if (bild(F_PBALL[k])) { Ar.spr(F_PBALL[k], p.x, p.y); return; }
        const col = BALL[k];
        Ar.R(x - 1, y, 3, 1, col);
        Ar.R(x, y - 1, 1, 3, col);
      },
      [PT_FORM](Ar, p, x, y) {
        const col = p.color || C.yellow;
        const k = col === C.red ? 1 : col === C.blue ? 2 : 0;        // tapSteck: Stern gelb, Herz rot, Viereck blau
        if (bild(F_PFORM[k])) { Ar.spr(F_PFORM[k], p.x, p.y); return; }
        Ar.R(x - 1, y, 3, 1, col);
        Ar.R(x, y - 1, 1, 3, col);
      },
    },

    icons: {
      // Ring-Eintrag Guckguck: Gesicht hinter zwei Händen. HD: icon.kleinkind:guckguck (PS.Art.icon nimmt das Bild,
      // diese Karte bleibt Rückfall)
      [ID + ':guckguck']: {
        rows: ['..sss..', '.sssss.', 'ppp.ppp', 'ppp.ppp', '.sksks.', '.sssss.', '..sss..'],
        pal: { s: '#f6d0b1', p: '#f49ac1', k: '#3b2a2a' },
      },
    },

    sounds,

    on: {
      // Das Bedürfnis Kuscheln gibt es nur mit wachsen: dann tröstet das Laufgitter auch
      activated() {
        const t = PS.R.types[T_GITTER];
        if (t && t.use && PS.R.needs[KUSCHELN] && t.use.ads[KUSCHELN] == null) t.use.ads[KUSCHELN] = 10;
      },
      // Bei jedem Wachsen kommt ein Strich mit Köpfchen dazu (wenn eine Messlatte im Ort hängt)
      charStageChanged(e) {
        if (!e || !e.S || !e.c) return;
        const S = e.S;
        let hat = false;
        for (const o of S.objects) if (o.type === T_MESS) { hat = true; break; }
        if (hat) messen(S, e.c);
        if (e.to === 'kleinkind') {
          PS.Sim.puff(S, loc(e.c), 'sparkle', e.c.x, e.c.y - 12, 8, { spread: 8 });
          cause(S, e.c, 'aufgeregt', 2, 20);
        }
      },
    },

    // Lachen nach dem kurzen Grummeln (1 Hz; Schleife über die Figuren nur hier)
    tickSlow(S) {
      for (const c of S.chars) if (c._kkLacht && S.time >= c._kkLacht) lachen(S, c);
    },

    ui: {
      parentMenu: [{
        id: ID + ':dazu', label: 'Ein Kleinkind zieht ein', order: 60,
        run(S) {
          const skins = ['#f6d0b1', '#e2a982', '#c68b5e', '#8d5a3b'];
          const hairs = ['#3b2a2a', '#8a4b2a', '#f2c14e', '#d9544d'];
          const c = PS.Life.spawn(S, { stage: 'kleinkind', home: 'zuhause',
            look: { skin: U.pick(skins), hair: U.pick(hairs), hairStyle: 'short', outfit: U.randi(0, 9) } }, { loc: 'zuhause' });
          if (!c) return 'Gerade ist kein Platz mehr (zu viele Figuren).';
          PS.Sim.puff(S, loc(c), 'sparkle', c.x, c.y - 10, 10, { spread: 8 });
          return 'Ein Kleinkind ist eingezogen.';
        },
      }],
    },

    save: { sanitize },

    api: {
      klotzDazu, turmUmwerfen, messen, istKlein,
      /** Striche der Messlatte (Kopie) */
      striche(S) { return data(S).marks.slice(); },
      /** HD: Krabbel-Bild zur Zeit t (Kopie): { name, dx, hx, hy, face } (für Tests und den späteren pose.sprite) */
      krabbelBild(t) { return Object.assign({}, krabbelBild(U.clamp(Number(t) || 0, 0, KRABBEL_DUR), {})); },
    },

    tune,
  });
})(globalThis.PS = globalThis.PS || {});
