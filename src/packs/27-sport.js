// Pack „Turnen & Toben“ (sport, Welle 4, Größe M, kein neuer Ort). Entwurf nach 01 §1/§2 (wie #10 spielplatz, #23 musik).
//
// ERLEBNIS (was das Kind sieht und tut)
// - Trampolin mit Sicherheitsnetz (Garten): Figuren springen bei jedem Hüpfer höher, kichern, ganz oben staunen sie.
//   Mit 3 Sternen Können „sport“ machen sie ganz oben einen Hocksprung-Salto (Sternenkranz, Ereignis 'sport:salto').
//   Ohne Figur: Antippen lässt ein Kuscheltier auf dem Tuch hüpfen; schnell hintereinander getippt hüpft es höher
//   (4 Stufen, Ton steigt), auf der 4. Stufe gibt es Funkeln und ein Ta-da.
// - Turnmatte (Kinderzimmer, überall): Purzelbaum, Rad schlagen, Handstand an der Wand, ab 3 Sternen Salto.
//   Durchwechseln: Jedes Benutzen und jedes Antippen wählt das nächste Kunststück (Klebepunkt an der Matte wechselt
//   die Farbe). Antippen: die Matte macht „flump“, Staubwölkchen.
// - Hula-Hoop-Ständer: drei bunte Reifen. Antippen dreht den vorderen Reifen und holt die nächste Farbe nach vorn.
//   Mit Figur: Reifen kreist um die Hüfte, manchmal rutscht er runter und alle lachen.
// - Springseil am Ständer: Antippen lässt es schwingen und ticken. Mit Figur: Seilspringen, Seil über Kopf und unter
//   den Füßen im Takt (2 Hz).
// - Kletterwand (innen, mit weicher Matte): Antippen lässt einen Griff aufleuchten (Kreidestaub, Klack). Mit Figur:
//   hochklettern, oben winken (Ereignis 'sport:gipfel', stolz), wieder herunter. Niemand fällt.
// - Ball (Ding, Tag 'ding', Hand-Ding 'sport:ball'): Antippen lässt ihn hüpfen und wechselt die Farbe. Auf eine Figur
//   ziehen = sie hält ihn und wirft ihn hoch. Wirft eine Figur einem anderen den Ball zu (Geschenk, itemGiven), spielen
//   beide Fangen (statt der Umarmung). Liegt ein Ball im Ort oder hat eine Figur ihn in der Hand, spielen zwei auch
//   über das Miteinander-Rad (ring) und von selbst; der Ball ist dann im Spiel. Jeder 4. Wurf geht daneben: alle
//   lachen, der Ball kullert, und wen er berührt, der spielt mit (höchstens 4). Eine Figur, die das Kind auf einen
//   Mitspieler fallen lässt, spielt ebenfalls mit (charDropped, übernommen).
// - Yogamatte: Antippen rollt sie auf/aus (leiser Gong). Mit Figur: Dehnen, Baum, Seitbeuge im langsamen Wechsel.
//   Eltern (teen bis senior) machen morgens von selbst Gymnastik (Aktion 'sport:morgengymnastik', Elternschalter),
//   auf der Yogamatte, wenn eine da ist, sonst im Stehen.
// - Kinder schlagen tagsüber manchmal von selbst ein Rad (Aktion 'sport:radschlagen'), wenn sie fit sind.
//
// BEDÜRFNISSE UND SYSTEME
// - Alle Geräte: Spaß steigt (use.need 'fun'/rate, Kurzform von ads). Energie sinkt beim Toben schneller
//   (Filter needDecay × tune.energieFaktor), nur nicht bei Yoga und Dehnen. Werte fallen nie unter min (Kern).
// - Können: type.skill 'sport' (Geräte), action.skill 'sport' (Gymnastik, Rad, Ballspiel), items.skill (Ball).
//   Hinweis: 01 nennt die Fähigkeit „sport“ (Pack charakter); gemeint ist das Turnen.
// - Gefühle: verspielt (Trampolin, Ball, Reifen, Seil), stolz (Gipfel, Salto, Kunststück), zufrieden (Yoga).
// - Geld: nur catalog.price; ohne Pack geld oder mit „Geld aus“ ist alles gratis. Nichts kostet laufend.
// - Rad (miteinander): 'sport:ballspielen' mit Symbol 'sport:ball'.
//
// SICHERHEIT: Niemand fällt hart, niemand verletzt sich. Daneben gefangen heißt: Ball kullert, alle lachen.
// Kein Wettkampf, keine Punkte, kein Zähler für das Kind (S.ext.sport zählt nur für Eltern/Album).
//
// TECHNIK
// Bietet: Ereignisse 'sport:salto' {S, c}, 'sport:gipfel' {S, c, o}, 'sport:ballspiel' {S, ids, fromUser};
//   api: sprunghoehe(S, c), kunststueck(S, c), imSpiel(S, c), ballspiel(S, a, b, fromUser), spiele(S), zaehler(S).
// Nutzt: PS.Sim.walkTo/busy/endBusy/cancel/give/take/puff/sfx/say/later/findObj/findChar/poseName/isSleeping/metricsOf/
//   locOf, c.busy.t/dur (Fortschritt beim Rad), fx.noObj (Funken und Töne bei Rad, Fangen und Dehnen ohne Gerät),
//   c.dropAct (Zuwurf statt Umarmung), PS.Loc.of/get, PS.Life.stage, PS.Cal.phase/daylight, PS.Env.weather,
//   PS.Skills.level/practice (über skill-Felder), PS.Feelings.cause, PS.World.addObject/removeObject (Ball ins Spiel
//   und zurück), PS.Settings; Ereignisse itemGiven, charDropped (übernehmbar); Filter needDecay. Keine optional-Packs
//   nötig. Kein fester Platz im Zuhause: alles über die Kiste.
// Daten: S.ext.sport = { huepfer, kunststuecke, gipfel, wuerfe, gym, naechstes, spiele: [{ id, wer, loc, level, x,
//   t, wurf, pause, miss, seed, warte, ok, ende, ball, ding, rest }], zuwurf (Laufzeit) }; c.ext.sport = { k
//   (Kunststück), f (Reifenfarbe), s (Salto erlaubt), g (Gipfel erreicht) }; o.state: hops/tapT (Laufzeit), v
//   (Kunststück der Matte), farbe (Reifen, Ball), griff (Kletterwand), rolled (Yogamatte).
// Kern-Wunsch (offen, nicht blockierend): itemGiven mit e.handled (statt c.dropAct zu ersetzen).
// Stil: Farben aus PS.C bzw. einmal gemischt, Umriss C.ink über box(), ≤ 60 Rechtecke je Ding, kein Text.
// HD (plan/04 §5, H2 Teil 2): Bilder in src/packs/27-sport/art (sport.json: Dinge, Hand-Ding, Symbol, Partikel,
//   Overlays; sport-figur.json: Turn-Bilder in Schlüsselfarben). Alle 7 Typen haben sprite(o, S) → Name je Zustand,
//   Trampolin (Kuscheltier) und Ball (Hüpfen über dem Schatten) dazu overlay mit A.spr. Pose-Overlays (Reifen, Seil),
//   die Turn-Pose (Ganzkörper-Bild je Rumpfklasse, umgefärbt, Rad gespiegelt, Kopf aus dem Kern), Hand-Ding,
//   Partikel und der fliegende Ball zeichnen ihr Bild, sobald es geladen ist, sonst die alten Rechtecke. Die alten
//   draw-Funktionen bleiben bis H3 als Rückfall.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'sport';
  const n = (k) => ID + ':' + k;

  // Typen
  const T_TRAMP = n('trampolin'), T_MATTE = n('turnmatte'), T_REIFEN = n('reifen'), T_SEIL = n('springseil');
  const T_WAND = n('kletterwand'), T_BALL = n('ball'), T_YOGA = n('yogamatte');
  // Hand-Ding (eigene Registry, gleicher Name wie der Typ: Standard aus 02 §4.2 „item“)
  const I_BALL = n('ball');
  // Posen
  const P_TRAMP = n('trampolin'), P_TURNEN = n('turnen'), P_HULLERN = n('hullern'), P_SEIL = n('seilspringen');
  const P_KLETTERN = n('klettern'), P_YOGA = n('yoga'), P_DEHNEN = n('dehnen'), P_FANGEN = n('fangen');
  const P_WERFEN = n('hochwerfen');
  // Aktionen
  const A_GYM = n('morgengymnastik'), A_BALL = n('ballspielen'), A_RAD = n('radschlagen');
  // Klänge (03 §4.3: englisch, thema_ding)
  const K_BOING = n('tramp_boing'), K_HUEPF = n('ball_bounce'), K_FANG = n('ball_catch'), K_REIFEN = n('hoop_whirr');
  const K_SEIL = n('rope_tick'), K_MATTE = n('mat_flump'), K_GRIFF = n('wall_grip'), K_GONG = n('yoga_chime');
  const K_TADA = n('trick_tada');
  // Partikel, Symbole
  const PT_FEDER = n('federstrich'), PT_PUSTE = n('puste'), PT_KREIDE = n('kreide');
  const S_BALL = n('ball');

  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const AB_KIND = ['kind', 'teen', 'erwachsen', 'senior'];
  const GROSSE = ['teen', 'erwachsen', 'senior'];
  const KINDER = ['kleinkind', 'kind', 'teen'];

  // Zahlen, die der Integrator über 99-abstimmung ändern darf
  const TUNE = {
    rateTramp: 14, rateMatte: 12, rateReifen: 11, rateSeil: 12, rateWand: 13, rateYoga: 7, rateBall: 10,
    energieFaktor: 2.5,      // Energie sinkt beim Toben so viel schneller
    gymScore: 42, ballScore: 22, radScore: 14,
    fehlwurf: 4,             // jeder n-te Wurf geht daneben
    ballDauer: 12,           // Sekunden je Ballspiel
    wurfZeit: 1.0,           // Sekunden je Wurf
  };

  // Laufzeiten
  const SPRUNG = 0.6;        // Sekunden je Trampolin-Hüpfer
  const TRICK = 2.4;         // Sekunden je Kunststück
  const KLETTER_HOCH = 4.5, KLETTER_OBEN = 2, KLETTER_RUNTER = 3.5;
  const KLETTER_DAUER = KLETTER_HOCH + KLETTER_OBEN + KLETTER_RUNTER;
  const MAX_SPIELER = 4, MAX_SPIELE = 6;
  const WARTEN = 20;         // so lange (s) warten die Ersten auf die anderen

  // Arme/Beine als feste Paare (kein Anlegen von Arrays im Zeichnen)
  const AUF = [1, 1], AB = [0, 0], LI = [1, 0], RE = [0, 1];
  const BEINE_0 = [0, 0], HOCKE = [-2, -2], BAUM = [0, -3], KL_A = [0, -2], KL_B = [-2, 0];

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt, nie im Bild)
  const mix = U.mix;
  const INK = C.ink;
  const TUCH = C.blue, TUCH_L = mix(C.blue, C.white, 0.35), TUCH_D = mix(C.blue, C.ink, 0.35);
  const STANGE = C.greyDark, STANGE_L = C.grey;
  const NETZ = mix(C.greyLight, C.white, 0.45), NETZ_D = C.greyLight;
  const POLSTER = C.orange;
  const MATTE = C.teal, MATTE_L = mix(C.teal, C.white, 0.35), MATTE_D = mix(C.teal, C.ink, 0.3);
  const WANDMATTE = mix(C.blue, C.white, 0.15), WANDMATTE_L = mix(C.blue, C.white, 0.45);
  const BRETT = C.woodLight, BRETT_L = mix(C.woodLight, C.white, 0.35), FUGE = C.wood;
  const YOGA = C.purple, YOGA_L = mix(C.purple, C.white, 0.35), YOGA_D = mix(C.purple, C.ink, 0.3);
  const SEIL = C.purple, SEIL_D = mix(C.purple, C.ink, 0.3);   // kräftig: auch vor hellen Wänden zu sehen
  const TEDDY = C.brown, TEDDY_D = mix(C.brown, C.ink, 0.3);
  const SCHATTEN = mix(C.grassDark, C.ink, 0.25);
  const PUSTE = mix(C.white, C.greyLight, 0.4), KREIDE = '#f4f1ea';
  const REIFEN_F = [C.red, C.yellow, C.teal, C.pink];
  const BALL_F = [C.red, C.blue, C.yellow, C.green];
  const PUNKT_F = [C.yellow, C.pink, C.orange, C.white];   // Klebepunkt an der Matte je Kunststück
  const GRIFF_F = [C.red, C.yellow, C.green, C.blue, C.pink, C.orange, C.purple, C.red];
  const GRIFF_D = GRIFF_F.map((f) => mix(f, C.ink, 0.35));
  const GRIFF_POS = [[4, 3], [15, 6], [8, 10], [17, 14], [5, 18], [14, 22], [7, 26], [16, 29]];

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5, Blätter art/sport.json und art/sport-figur.json, Kopfkommentar in art-src/sport.mjs).
  // Jeder Typ hat sprite (Name je Zustand); Bewegtes (Teddy, Ballhüpfen) zeichnet overlay mit A.spr. Pose-Overlays,
  // Hand-Ding, Partikel und der fliegende Ball nehmen ihr Bild, sobald es geladen ist, sonst die alten Rechtecke.
  // Die alten draw-Funktionen bleiben bis H3 als Rückfall (Mischbetrieb).
  const REIFEN_N = ['rot', 'gelb', 'tuerkis', 'rosa'];        // = REIFEN_F
  const BALL_N = ['rot', 'blau', 'gelb', 'gruen'];            // = BALL_F
  const MATTE_N = ['purzelbaum', 'rad', 'handstand', 'salto']; // = PUNKT_F (Klebepunkt: nächstes Kunststück)
  const TRAMP_F = [T_TRAMP, T_TRAMP + '.leicht', T_TRAMP + '.tief'];
  const MATTE_F = MATTE_N.map((k) => T_MATTE + '.' + k);
  const REIFEN_B = REIFEN_N.map((f) => T_REIFEN + '.' + f);
  const BALL_B = BALL_N.map((f) => T_BALL + '.' + f);
  const FLUG_B = BALL_N.map((f) => T_BALL + '.flug.' + f);
  const WAND_B = GRIFF_POS.map((p, i) => T_WAND + '.griff' + i);
  // Rumpfklassen (plan/04 §6.1) aus F.bw/F.bh; Bildnamen einmal anlegen (kein Zusammensetzen im Bild)
  const KLASSE = { 64: 'b6x4', 117: 'b7x5', 135: 'b8x7', 136: 'b8x8' };   // bw·16 + bh
  const klasse = (F) => KLASSE[F.bw * 16 + F.bh] || null;
  const HULL_B = {}, SEIL_B = {}, TURN_B = {};
  for (const k in KLASSE) {
    const b = KLASSE[k];
    HULL_B[b] = REIFEN_N.map((f) => [0, 1].map((ph) => 'pose.' + P_HULLERN + '.over.' + b + '.' + f + '.' + ph));
    SEIL_B[b] = [0, 1].map((ph) => 'pose.' + P_SEIL + '.over.' + b + '.' + ph);
    TURN_B[b] = {};
    for (const bild of ['hocke', 'hocke.arme', 'arme', 'kugel', 'kugel.unten', 'handstand.0', 'handstand.1', 'graetsche', 'rad']) {
      TURN_B[b][bild] = 'pose.' + P_TURNEN + '.' + b + '.' + bild;
    }
  }
  const PT_BILD = { [PT_FEDER]: 'p.' + PT_FEDER, [PT_PUSTE]: 'p.' + PT_PUSTE, [PT_KREIDE]: 'p.' + PT_KREIDE };

  /** Bild zeichnen, wenn es da und geladen ist (Anker: Pivot, sonst unten links); false = der alte Code zeichnet */
  function bild(name, x, y, flip) {
    const SP = PS.Sprites;
    return !!SP && SP.drawable(name) && PS.Art.spr(name, x, y, flip);
  }
  /** Frame eines frameTags zur Zeit t (ohne PS.Sprites der erste Frame) */
  const anim = (tag, t) => (PS.Sprites && PS.Sprites.anim ? PS.Sprites.anim(tag, t) : tag + '.0');

  // Turn-Bilder in Schlüsselfarben (Blatt sport-figur, KEY aus tools/pixel/lib.mjs = PS.Art.FIG_KEY) → Farben der
  // Figur über PS.Art.figMap (dieselbe Umfärbe-Tabelle wie die Kern-Figuren: alle fünf Töne von Haut, Haar, Hemd,
  // Hose, dazu Wange, Augen, Mund je Hautton). Kleid: die Beine bekommen die Haut (hose(F)), wie der alte Code.
  const palCache = new Map();
  const OUT_TURN = { shirt: '', pants: '' };
  function figurPal(F, b) {
    const SP = PS.Sprites, look = F.look, unten = hose(F);
    const sig = b + '|' + look.skin + '|' + look.hair + '|' + F.out.shirt + '|' + unten + '|' + (look.cheek || '') + '|' +
      (look.faceInk || '') + '|' + (look.mouthOpen || '');
    let key = palCache.get(sig);
    if (key === undefined) {
      OUT_TURN.shirt = F.out.shirt; OUT_TURN.pants = unten;
      key = SP.recolor('pose.' + P_TURNEN + '.' + b, PS.Art.figMap(look, OUT_TURN));
      if (palCache.size >= 64) palCache.clear();
      palCache.set(sig, key == null ? null : key);
    }
    return key;
  }
  const OPT_FIG = { flip: false, anchor: null, pal: null, alpha: null };
  /** Ganzkörper-Bild der Turn-Pose an (x, y) = Fußpunkt; false, wenn es fehlt oder nicht umgefärbt werden kann
   *  (dann zeichnet der alte Code – nie ein Bild in den Schlüsselfarben) */
  function turnBild(F, was, x, y, flip) {
    const SP = PS.Sprites, b = klasse(F), name = b ? TURN_B[b][was] : null;
    if (!name || !SP || !SP.drawable(name)) return false;
    if (typeof SP.recolor !== 'function' || typeof PS.Art.figMap !== 'function' || !F.look || !F.out) return false;
    OPT_FIG.flip = !!flip;
    OPT_FIG.pal = figurPal(F, b);
    return SP.draw(PS.Art.g(), name, x, y, OPT_FIG);
  }

  // ---------------------------------------------------------------------------
  // Hilfen
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const zahl = (v, a, b, d) => { const x = Number(v); return isFinite(x) ? U.clamp(Math.floor(x), a, b) : d; };
  const locOf = (e) => PS.Sim.locOf(e);
  const stufe = (c) => PS.Life.stage(c);
  const hoeheFigur = (c) => PS.Sim.metricsOf(c).h || 24;
  const darf = (c, list) => list.indexOf(stufe(c)) >= 0;
  const cext = (c) => { const e = c.ext || (c.ext = {}); return e[ID] || (e[ID] = {}); };
  const cextLesen = (c) => (c.ext && c.ext[ID]) || null;
  const fx = (S, at) => PS.Sim.isVisible(S, locOf(at));

  function figur(S, id) {
    const list = S.chars;
    for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  const poseVon = (c) => PS.Sim.poseName(c);
  const istSportPose = (p) => typeof p === 'string' && p.indexOf(ID + ':') === 0 && p !== P_YOGA && p !== P_DEHNEN;

  function puff(S, at, kind, x, y, k, opts) { if (fx(S, at)) PS.Sim.puff(S, locOf(at), kind, x, y, k, opts); }
  function ton(S, at, name, opts) { if (fx(S, at)) PS.Sim.sfx(name, opts); }
  function rechteck(o) { const r = PS.Loc.of(o).objRect(o); r.cx = r.x + r.w / 2; return r; }
  function freude(S, c, art, staerke) { PS.Feelings.cause(S, c, art, { staerke: staerke || 2, quelle: ID }); }

  // Pack-Daten (legt sie an, falls sanitize noch nicht lief)
  function daten(S) {
    const x = S.ext || (S.ext = {});
    return x.sport || (x.sport = sanitize(undefined));
  }

  // ---------------------------------------------------------------------------
  // Trampolin: Sprunghöhe aus der Zeit auf dem Tuch (gleich in Logik und Bild, ohne Zufall)
  function maxSprung(c) {
    const s = stufe(c);
    return s === 'kleinkind' ? 8 : s === 'kind' ? 18 : s === 'teen' ? 20 : s === 'senior' ? 9 : 15;
  }
  function sprunghoehe(S, c) {
    if (!c || !c.use || c.use.pose !== P_TRAMP) return 0;
    const t = c.use.t || 0, k = Math.floor(t / SPRUNG);
    const amp = Math.min(maxSprung(c), 3 + k * 3);
    const q = (t - k * SPRUNG) / SPRUNG;
    return Math.round(amp * 4 * q * (1 - q));
  }
  const ganzOben = (c) => !!c.use && Math.floor((c.use.t || 0) / SPRUNG) >= Math.ceil((maxSprung(c) - 3) / 3);

  // Kletterwand: Höhe über dem Boden
  function kletterhoehe(c) {
    if (!c || !c.use || c.use.pose !== P_KLETTERN) return 0;
    const t = c.use.t || 0, top = Math.max(6, 34 - hoeheFigur(c));
    if (t < KLETTER_HOCH) return Math.round(top * t / KLETTER_HOCH);
    if (t < KLETTER_HOCH + KLETTER_OBEN) return top;
    if (t < KLETTER_DAUER) return Math.round(top * (1 - (t - KLETTER_HOCH - KLETTER_OBEN) / KLETTER_RUNTER));
    return 0;
  }
  const istOben = (c) => !!c.use && c.use.t >= KLETTER_HOCH && c.use.t < KLETTER_HOCH + KLETTER_OBEN;

  // Kunststück und Fortschritt 0..1 (Matte: Wiederholung je TRICK s; Rad aus der Aktion: c.busy.t/dur)
  function kunststueck(S, c) { const e = cextLesen(c); return e && e.k >= 0 && e.k <= 3 ? e.k : 0; }
  function fortschritt(S, c) {
    if (c.use && c.use.pose === P_TURNEN) return ((c.use.t || 0) % TRICK) / TRICK;
    const b = c.mode === 'busy' ? c.busy : null;
    if (b && b.dur > 0) return U.clamp(b.t / b.dur, 0, 1);
    return ((c.anim || 0) % TRICK) / TRICK;
  }
  function wiederholung(c) { return c.use && c.use.pose === P_TURNEN ? Math.floor((c.use.t || 0) / TRICK) : 0; }
  // Seitlicher Versatz beim Purzelbaum (k 0) und Rad (k 1), gleich in Bild und Effekt
  function turnVersatz(c, k, p) {
    const d = (wiederholung(c) % 2 ? -1 : 1) * (c.dir < 0 ? -1 : 1);
    if (k === 0) return d * Math.round(12 * U.clamp((p - 0.2) / 0.55, 0, 1));
    if (k === 1) return d * Math.round(16 * U.clamp((p - 0.15) / 0.7, 0, 1));
    return 0;
  }
  function naechstesKunststueck(S, c, o) {
    const salto = PS.Skills.level(S, c, 'sport') >= 3;
    const v = zahl(o.state.v, 0, 3, 0);
    const k = stufe(c) === 'kleinkind' ? 0 : v === 3 && !salto ? 0 : v;
    o.state.v = (k + 1) % (salto ? 4 : 3);
    return k;
  }

  // ---------------------------------------------------------------------------
  // Figuren selbst zeichnen (nur Posen mit draw: Turnen). Höchstens ~40 Rechtecke je Bild.
  const A = () => PS.Art;
  function hose(F) { return F.out.style === 'dress' ? F.look.skin : F.out.pants; }
  function rumpf(x, y, w, h, F) { const a = A(); a.R(x - 1, y - 1, w + 2, h + 2, INK); a.R(x, y, w, h, F.out.shirt); }

  // Stehend (auch Hocke: kurz = 1..3), Arme 0 unten / 1 hoch
  function stehend(S, c, F, x, y, armL, armR, kurz) {
    const a = A(), R = a.R, bw = F.bw, bh = F.bh, lh = Math.max(1, F.lh - kurz);
    const legTop = y - lh, bodyTop = legTop - bh, bx = x - Math.floor(bw / 2), col = hose(F);
    // HD: Körper aus dem Bild (hocke / hocke.arme / arme), Kopf aus dem Kern an derselben Stelle
    if (turnBild(F, kurz ? (armL ? 'hocke.arme' : 'hocke') : armL ? 'arme' : '', x, y, false)) {
      a.drawHead(c, x - Math.floor(F.hw / 2), bodyTop - F.hh + 1, F.hw, F.hh, F.face || 'happy', F.look);
      return;
    }
    R(bx + 1, legTop, 2, lh, col); R(bx + bw - 3, legTop, 2, lh, col);
    R(bx, y - 1, 3, 1, INK); R(bx + bw - 3, y - 1, 3, 1, INK);
    rumpf(bx, bodyTop, bw, bh, F);
    arm(F, bx - 2, bodyTop, bh, armL, -1); arm(F, bx + bw, bodyTop, bh, armR, 1);
    a.drawHead(c, x - Math.floor(F.hw / 2), bodyTop - F.hh + 1, F.hw, F.hh, F.face || 'happy', F.look);
  }
  function arm(F, ax, top, bh, up, side) {
    const R = A().R;
    if (up) { const ox = ax + side * 2; R(ax, top, 2, 2, F.out.shirt); R(ox, top - 4, 2, 5, F.out.shirt); R(ox, top - 6, 2, 2, F.look.skin); }
    else { R(ax, top + 1, 2, bh - 2, F.out.shirt); R(ax, top + bh - 1, 2, 2, F.look.skin); }
  }
  // Kopf auf dem Kopf stehend: Haare unten, fröhliche Augen, Lächeln oben
  function kopfUnten(x, y, F) {
    const R = A().R, P = A().P, hw = F.hw, hh = F.hh, hx = x - Math.floor(hw / 2);
    R(hx - 1, y - 1, hw + 2, hh + 2, INK); R(hx, y, hw, hh, F.look.skin);
    R(hx, y + hh - 2, hw, 2, F.look.hair); R(hx - 1, y + hh - 4, 1, 3, F.look.hair); R(hx + hw, y + hh - 4, 1, 3, F.look.hair);
    const ey = y + Math.floor(hh / 2) - 1;
    P(hx + 2, ey, INK); P(hx + 3, ey + 1, INK); P(hx + hw - 4, ey + 1, INK); P(hx + hw - 3, ey, INK);
    const mx = hx + Math.floor(hw / 2) - 1;
    P(mx, ey - 2, INK); P(mx + 1, ey - 3, INK); P(mx + 2, ey - 2, INK);
    P(hx + 1, ey - 1, C.cheek); P(hx + hw - 2, ey - 1, C.cheek);
  }
  // Handstand-Bild: Hände am Boden, Kopf unten, Rumpf darüber, Beine nach oben (spreiz: 0 zu, 1..2 gegrätscht)
  function kopfueber(S, c, F, x, y, spreiz, wackel) {
    if (turnBild(F, spreiz ? 'graetsche' : wackel ? 'handstand.1' : 'handstand.0', x, y, false)) return;   // Kopf im Bild
    const R = A().R, bw = F.bw, bh = F.bh, lh = F.lh, hh = F.hh, bx = x - Math.floor(bw / 2);
    const headTop = y - hh - 1, bodyTop = headTop - bh, legTop = bodyTop - lh, col = hose(F);
    const al = x - Math.floor(F.hw / 2) - 3, ar = al + F.hw + 4, aTop = bodyTop + bh - 1;   // Arme neben dem Kopf
    R(al, aTop, ar - al + 2, 1, F.out.shirt);
    R(al, aTop, 2, y - aTop - 1, F.out.shirt); R(ar, aTop, 2, y - aTop - 1, F.out.shirt);
    R(al, y - 2, 2, 2, F.look.skin); R(ar, y - 2, 2, 2, F.look.skin);
    kopfUnten(x, headTop, F);
    rumpf(bx, bodyTop, bw, bh, F);
    R(bx + 1 - spreiz, legTop + wackel, 2, lh - wackel, col); R(bx + bw - 3 + spreiz, legTop, 2, lh, col);
    R(bx - spreiz, legTop + wackel, 3, 1, INK); R(bx + bw - 3 + spreiz, legTop, 3, 1, INK);
  }
  // Seitlich beim Rad: Kopf zur Seite s (−1/1) am Boden, Körper waagerecht, Beine gegrätscht nach oben
  function seitlich(S, c, F, x, y, s) {
    if (turnBild(F, 'rad', x, y, s < 0)) return;          // Bild für s = +1, sonst gespiegelt; Kopf im Bild
    const R = A().R, P = A().P, bw = F.bw, bh = F.bh, lh = F.lh, hw = F.hw, hh = F.hh, col = hose(F);
    const cy = y - hh - 2, bl = bh + 2;                   // Körper liegt waagerecht in Kopfhöhe
    const bx = s > 0 ? x - bl : x;
    R(bx - 1, cy - Math.floor(bw / 2) - 1, bl + 2, bw + 2, INK); R(bx, cy - Math.floor(bw / 2), bl, bw, F.out.shirt);
    const hx = s > 0 ? x + 1 : x - hw - 1, hy = y - hh - 1;
    R(hx - 1, hy - 1, hw + 2, hh + 2, INK); R(hx, hy, hw, hh, F.look.skin);
    R(s > 0 ? hx + hw - 2 : hx, hy, 2, hh, F.look.hair);
    P(hx + Math.floor(hw / 2), hy + 2, INK); P(hx + Math.floor(hw / 2), hy + hh - 3, INK); P(hx + 2, hy + Math.floor(hh / 2), C.cheek);
    const ax = s > 0 ? x - 3 : x + 1, aTop = cy + Math.ceil(bw / 2) + 1;   // Arm vom Körper zum Boden
    R(ax, aTop, 2, y - aTop - 1, F.out.shirt); R(ax, y - 2, 2, 2, F.look.skin);
    const lx = s > 0 ? bx - lh : bx + bl;
    R(lx, cy - 3, lh, 2, col); R(lx, cy + 2, lh, 2, col);
    R(s > 0 ? lx - 1 : lx + lh, cy - 3, 1, 2, INK); R(s > 0 ? lx - 1 : lx + lh, cy + 2, 1, 2, INK);
  }
  // Hocke in der Luft (Purzelbaum, Salto): kugelig; unten = Kopf unten
  function kugel(S, c, F, x, y, unten) {
    const R = A().R, bw = F.bw + 2, bh = Math.max(4, F.bh - 1), hh = F.hh, col = hose(F), bx = x - Math.floor(bw / 2);
    if (turnBild(F, unten ? 'kugel.unten' : 'kugel', x, y, false)) {
      if (!unten) A().drawHead(c, x - Math.floor(F.hw / 2), y - bh - hh - 1, F.hw, hh, 'happy', F.look);   // kugel.unten: Kopf im Bild
      return;
    }
    if (unten) {
      kopfUnten(x, y - hh - 1, F);
      rumpf(bx, y - hh - 2 - bh, bw, bh, F);
      R(bx + 1, y - hh - 4 - bh, 3, 2, col); R(bx + bw - 4, y - hh - 4 - bh, 3, 2, col);
    } else {
      rumpf(bx, y - bh - 1, bw, bh, F);
      R(bx - 2, y - bh, 3, 3, col); R(bx + bw - 1, y - bh, 3, 3, col);
      A().drawHead(c, x - Math.floor(F.hw / 2), y - bh - hh - 1, F.hw, hh, 'happy', F.look);
    }
  }

  // Kunststück zeichnen (Pose P_TURNEN.draw). p = Fortschritt, Richtung wechselt je Wiederholung.
  function zeichneTurnen(S, c, F) {
    const k = kunststueck(S, c), p = fortschritt(S, c);
    const d = (wiederholung(c) % 2 ? -1 : 1) * (c.dir < 0 ? -1 : 1);
    const x = F.x, y = F.y;
    if (k === 0) {            // Purzelbaum
      if (p < 0.2) return stehend(S, c, F, x, y, 0, 0, 2);
      const sx = x + turnVersatz(c, 0, p);
      if (p < 0.75) return kugel(S, c, F, sx, y, Math.floor((p - 0.2) * 14) % 2 === 0);
      return stehend(S, c, F, sx, y, 1, 1, 0);
    }
    if (k === 1) {            // Rad schlagen
      const sx = x + turnVersatz(c, 1, p);
      if (p < 0.15 || p >= 0.85) return stehend(S, c, F, sx, y, 1, 1, 0);
      if (p < 0.35) return seitlich(S, c, F, sx, y, d);
      if (p < 0.65) return kopfueber(S, c, F, sx, y, 2, 0);
      return seitlich(S, c, F, sx, y, -d);
    }
    if (k === 2) {            // Handstand an der Wand
      if (p < 0.2) return stehend(S, c, F, x, y, 1, 1, p < 0.1 ? 0 : 2);
      if (p < 0.85) return kopfueber(S, c, F, x, y, 0, Math.floor(F.t * 3) % 2);
      return stehend(S, c, F, x, y, 1, 1, 0);
    }
    // Salto (ab 3 Sternen)
    if (p < 0.25) return stehend(S, c, F, x, y, 0, 0, 2);
    if (p < 0.75) {
      const q = (p - 0.25) / 0.5;
      return kugel(S, c, F, x, y - Math.round(Math.sin(Math.PI * q) * 12), Math.floor(q * 4) % 2 === 1);
    }
    return stehend(S, c, F, x, y, 1, 1, 0);
  }

  // ---------------------------------------------------------------------------
  // Ballspiel: Daten in S.ext.sport.spiele, Würfe im tick, Ball im Render-Hook
  function spielVon(S, c) {
    const list = daten(S).spiele;
    for (let i = 0; i < list.length; i++) if (!list[i].ende && list[i].wer.indexOf(c.id) >= 0) return list[i];
    return null;
  }
  function spielNr(S, id) {
    const list = daten(S).spiele;
    for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  const imSpiel = (S, c) => !!(c && spielVon(S, c));
  const spielbereit = (S, c) => !!c && c.mode !== 'held' && c.mode !== 'fall' && c.mode !== 'travel' && c.mode !== 'carried' &&
    darf(c, ALLE) && !imSpiel(S, c) && !PS.Sim.isSleeping(c);
  // Ein Ball (Ding) im Ort der Figur, der nicht gerade getragen wird
  function ballImOrt(S, c) {
    const loc = locOf(c), list = S.objects;
    for (let i = 0; i < list.length; i++) if (list[i].type === T_BALL && !list[i].held && locOf(list[i]) === loc) return list[i];
    return null;
  }
  const hatBall = (S, a, b) => a.item === I_BALL || (!!b && b.item === I_BALL) || !!ballImOrt(S, a);

  // Platz des i-ten Spielers: nebeneinander um die Mitte, 28 px Abstand
  function spielPlatz(S, g, i) {
    const L = PS.Loc.get(g.loc) || PS.Loc.of(null);
    const nn = g.wer.length;
    return L.clampX(g.level, Math.round(g.x + (i - (nn - 1) / 2) * 28));
  }
  function hinZumSpiel(S, c, g, i, fromUser) {
    return !!PS.Sim.walkTo(S, c, { loc: g.loc, level: g.level, x: spielPlatz(S, g, i) },
      { action: A_BALL, spiel: g.id, fromUser: !!fromUser });
  }

  /**
   * Ballspiel zwischen a und b starten (beide gehen hin, dann werfen sie sich den Ball zu). Braucht einen Ball: in
   * der Hand von a oder b oder als Ding im Ort. Er ist dann im Spiel und kommt am Ende zurück.
   */
  function ballspiel(S, a, b, fromUser) {
    if (!spielbereit(S, a) || !spielbereit(S, b) || a === b || locOf(a) !== locOf(b)) return false;
    const d = daten(S);
    const halter = a.item === I_BALL ? a : b.item === I_BALL ? b : null, ding = halter ? null : ballImOrt(S, a);
    if (d.spiele.length >= MAX_SPIELE || (!halter && !ding)) return false;
    const L = PS.Loc.of(a);
    const walk = (L.levels && L.levels[a.level] && L.levels[a.level].walk) || [20, 480];
    const mitte = U.clamp(Math.round((a.x + (b.level === a.level ? b.x : a.x + 30)) / 2), walk[0] + 20, walk[1] - 20);
    const links = a.x <= b.x ? a : b, rechts = links === a ? b : a;
    const g = { id: d.naechstes++, wer: [links.id, rechts.id], loc: locOf(a), level: a.level, x: mitte, t: 0, wurf: 0,
      pause: 0, miss: false, seed: U.randi(0, 3), warte: 0, ok: false, ende: false, ball: null, ding: false, farbe: 0, rest: TUNE.ballDauer };
    d.spiele.push(g);
    const okA = hinZumSpiel(S, links, g, 0, fromUser), okB = hinZumSpiel(S, rechts, g, 1, fromUser);
    if (!okA || !okB) {
      if (okA) PS.Sim.cancel(S, links);
      if (okB) PS.Sim.cancel(S, rechts);
      d.spiele.splice(d.spiele.indexOf(g), 1);
      return false;
    }
    if (halter) { PS.Sim.take(S, halter); g.ball = halter.id; }      // der Ball ist jetzt im Spiel
    else { g.farbe = zahl(ding.state.farbe, 0, 3, 0); g.ding = PS.World.removeObject(S, ding.id, ID); }
    g.miss = ((g.wurf + g.seed) % TUNE.fehlwurf) === TUNE.fehlwurf - 1;
    ton(S, a, 'pop');
    PS.emit(ID + ':ballspiel', { S, ids: g.wer.slice(), fromUser: !!fromUser });
    return true;
  }

  // Wer mitspielen will, stellt sich ans Ende der Reihe
  function mitspielen(S, g, c, fromUser) {
    if (!g || g.ende || g.wer.length >= MAX_SPIELER || !spielbereit(S, c) || locOf(c) !== g.loc) return false;
    g.wer.push(c.id);
    if (!hinZumSpiel(S, c, g, g.wer.length - 1, fromUser)) { g.wer.pop(); return false; }
    g.rest = Math.max(g.rest, TUNE.ballDauer * 0.6);
    PS.Sim.say(c, 'excited', 2);
    return true;
  }

  function spielerRaus(S, g, id) {
    const i = g.wer.indexOf(id);
    if (i >= 0) g.wer.splice(i, 1);
    if (g.wer.length < 2) g.ende = true;
  }

  // Spiel zu Ende: Wer noch fängt, hört auf (fertig, nicht unterbrochen). Kam der Ball aus einer Hand, hält ihn der
  // letzte Fänger; lag er im Ort, liegt er danach vor dessen Füßen.
  function spielEnde(S, g) {
    if (g.ende) return;
    g.ende = true;
    const c = figur(S, g.wer[g.wurf % Math.max(1, g.wer.length)]) || figur(S, g.ball);
    const wer = g.wer.slice();
    for (let i = 0; i < wer.length; i++) {
      const p = figur(S, wer[i]), b = p && p.mode === 'busy' ? p.busy : null;
      if (!b || b.action !== A_BALL || !b.data || b.data.spiel !== g.id) continue;
      PS.Sim.endBusy(S, p);
    }
    if (!g.ball && !g.ding) return;
    if (!g.ding && c && !c.item && PS.Sim.give(S, c, I_BALL)) return;
    const at = c && locOf(c) === g.loc ? c : { loc: g.loc, level: g.level, x: g.x };
    PS.World.addObject(S, { type: T_BALL, loc: g.loc, level: at.level, x: Math.round(at.x) - 5, state: { farbe: g.farbe } });
  }

  // Zugeworfener Ball: Umarmung nach dem Aufkommen durch das Ballspiel ersetzen (nur einmal, höchstens 2 s danach)
  function zuwurf(S) {
    const d = S.ext && S.ext.sport, z = d && d.zuwurf;
    if (!z) return;
    const a = figur(S, z.a);
    if (a && a.dropAct && figur(S, z.b)) {
      a.dropAct = { action: A_BALL, target: z.b };
      d.zuwurf = null;
    } else if (!(S.time - z.t < 2)) d.zuwurf = null;
  }

  // Würfe weiterzählen (heißer Pfad: ohne Anlegen von Objekten)
  function tickSpiele(S, dt) {
    const ext = S.ext && S.ext.sport;
    if (!ext || !ext.spiele.length) return;
    for (let i = 0; i < ext.spiele.length; i++) {
      const g = ext.spiele[i];
      if (g.ende || !g.ok) continue;
      g.rest -= dt;
      if (g.pause > 0) { g.pause = Math.max(0, g.pause - dt); continue; }   // nie negativ (Spielstand klemmt auf 0)
      g.t += dt;
      if (g.t >= TUNE.wurfZeit) { g.t -= TUNE.wurfZeit; wurfFertig(S, ext, g); }
    }
  }

  function wurfFertig(S, ext, g) {
    const nn = g.wer.length;
    const faenger = figur(S, g.wer[(g.wurf + 1) % nn]);
    ext.wuerfe++;
    if (g.miss) {
      // daneben: Ball kullert, alle lachen; wen er berührt, der spielt mit
      g.pause = 0.9;
      const dir = (g.wurf % 2) ? -1 : 1;
      const rollX = faenger ? faenger.x + dir * 14 : g.x;
      for (let i = 0; i < nn; i++) {
        const c = figur(S, g.wer[i]);
        if (!c) continue;
        ton(S, c, 'giggle', { pitch: (c.voice && c.voice.pitch ? c.voice.pitch : 220) / 220 });
        freude(S, c, 'verspielt', 2);
      }
      if (faenger) puff(S, faenger, 'star', rollX, faenger.y - 4, 3, { spread: 6 });
      for (let i = 0; i < S.chars.length && g.wer.length < MAX_SPIELER; i++) {
        const c = S.chars[i];
        if (c.mode === 'idle' && locOf(c) === g.loc && c.level === g.level && Math.abs(c.x - rollX) < 16 && spielbereit(S, c)) {
          if (mitspielen(S, g, c, false)) break;
        }
      }
    } else if (faenger) {
      ton(S, faenger, K_FANG, { pitch: U.rand(0.92, 1.08), volume: 0.6 });
    }
    g.wurf++;
    g.miss = ((g.wurf + g.seed) % TUNE.fehlwurf) === TUNE.fehlwurf - 1;
  }

  // 1×/s: wer ist da, welche Spiele sind vorbei
  function pruefeSpiele(S) {
    const ext = S.ext && S.ext.sport;
    if (!ext) return;
    for (let i = ext.spiele.length - 1; i >= 0; i--) {
      const g = ext.spiele[i];
      if (!g.ende) {
        let da = 0;
        for (let j = g.wer.length - 1; j >= 0; j--) {
          const c = figur(S, g.wer[j]);
          if (!c || locOf(c) !== g.loc) { g.wer.splice(j, 1); continue; }
          if (poseVon(c) === P_FANGEN) da++;
        }
        g.ok = g.wer.length >= 2 && da === g.wer.length;
        if (!g.ok) g.warte++;
        else g.warte = 0;
        if (g.wer.length < 2 || g.warte > WARTEN || g.rest <= 0) spielEnde(S, g);
      }
      if (g.ende) ext.spiele.splice(i, 1);
    }
  }

  // Ball zeichnen (Render-Hook): fliegt im Bogen von Hand zu Hand, nach einem Fehlwurf liegt er kurz am Boden
  function zeichneBaelle(A, S, view) {
    const ext = S.ext && S.ext.sport;
    if (!ext || !ext.spiele.length) return;
    for (let i = 0; i < ext.spiele.length; i++) {
      const g = ext.spiele[i];
      if (!g.ok || g.ende || g.loc !== ((view && view.loc) || PS.Loc.home)) continue;
      const nn = g.wer.length;
      const a = figur(S, g.wer[g.wurf % nn]), b = figur(S, g.wer[(g.wurf + 1) % nn]);
      if (!a || !b) continue;
      const ha = hoeheFigur(a), hb = hoeheFigur(b);
      let x, y;
      if (g.pause > 0) {
        const dir = ((g.wurf - 1) % 2) ? -1 : 1;
        x = a.x + dir * Math.round(14 - g.pause * 6);
        y = a.y - 3;
      } else {
        const q = U.clamp(g.t / TUNE.wurfZeit, 0, 1);
        const ax = a.x, ay = a.y - ha + 4;
        let bx = b.x, by = b.y - hb + 4;
        if (g.miss) { bx = b.x + (g.wurf % 2 ? -14 : 14); by = b.y - 3; }
        x = ax + (bx - ax) * q;
        y = ay + (by - ay) * q - Math.sin(Math.PI * q) * (16 + Math.abs(bx - ax) * 0.2);
      }
      if (!bild(FLUG_B[g.farbe & 3], x, y)) zeichneBall(A, Math.round(x) - 2, Math.round(y) - 2, BALL_F[g.farbe & 3]);   // Pivot = Ballmitte
    }
  }
  function zeichneBall(A, x, y, col) {
    A.R(x - 1, y, 6, 4, INK); A.R(x, y - 1, 4, 6, INK);
    A.R(x, y, 4, 4, col); A.R(x, y + 2, 4, 1, C.white); A.P(x + 1, y, C.white);
  }

  // ---------------------------------------------------------------------------
  // Antippen ohne Figur
  function tapTrampolin(S, o, r) {
    const s = o.state;
    s.hops = typeof s.tapT === 'number' && S.time - s.tapT < 1.5 ? Math.min(4, (s.hops || 0) + 1) : 1;
    s.tapT = S.time;
    s.wiggle = 1.6;
    ton(S, o, K_BOING, { pitch: 0.85 + 0.12 * s.hops });
    puff(S, o, PT_FEDER, r.cx, r.y + r.h - 12, 3, { spread: 8, vy: -22, life: 0.8 });
    if (s.hops >= 4) {
      puff(S, o, 'sparkle', r.cx, r.y + 4, 8, { spread: 12 });
      PS.Sim.later(S, 0.15, K_TADA);
      daten(S).huepfer++;
    }
  }
  function tapMatte(S, o, r) {
    o.state.v = (zahl(o.state.v, 0, 3, 0) + 1) % 3;
    o.state.wiggle = 1;
    ton(S, o, K_MATTE);
    puff(S, o, PT_PUSTE, r.cx, r.y + 1, 5, { spread: 12, vy: -8, life: 0.9 });
    puff(S, o, 'star', r.x + r.w - 4, r.y - 2, 1);
  }
  function tapReifen(S, o, r) {
    o.state.farbe = (zahl(o.state.farbe, 0, 3, 0) + 1) % 4;
    o.state.wiggle = 1.5;
    ton(S, o, K_REIFEN, { volume: 0.7 });
    puff(S, o, 'sparkle', r.cx, r.y + 6, 4, { spread: 6, color: REIFEN_F[o.state.farbe] });
  }
  function tapSeil(S, o, r) {
    o.state.wiggle = 1.5;
    ton(S, o, K_SEIL);
    PS.Sim.later(S, 0.25, K_SEIL, { pitch: 1.1 });
    PS.Sim.later(S, 0.5, K_SEIL, { pitch: 1.2 });
    puff(S, o, PT_PUSTE, r.cx, r.y + r.h - 1, 3, { spread: 6, vy: -6, life: 0.7 });
  }
  function tapWand(S, o, r) {
    const s = o.state;
    s.griff = (zahl(s.griff, 0, 7, 0) + 1 + U.randi(0, 5)) % 8;
    s.open = 1.4;
    const p = GRIFF_POS[s.griff];
    ton(S, o, K_GRIFF, { pitch: U.rand(0.9, 1.15) });
    puff(S, o, PT_KREIDE, r.x + p[0] + 1, r.y + p[1] + 2, 5, { spread: 3, vy: 6, g: 30, life: 1.2 });
    puff(S, o, 'sparkle', r.x + p[0] + 1, r.y + p[1], 3, { spread: 3, color: GRIFF_F[s.griff] });
  }
  function tapBall(S, o, r) {
    o.state.farbe = (zahl(o.state.farbe, 0, 3, 0) + 1) % 4;
    o.state.wiggle = 1.4;
    ton(S, o, K_HUEPF);
    PS.Sim.later(S, 0.3, K_HUEPF, { pitch: 1.1, volume: 0.6 });
    PS.Sim.later(S, 0.55, K_HUEPF, { pitch: 1.2, volume: 0.35 });
    puff(S, o, 'star', r.cx, r.y - 6, 2, { spread: 5 });
  }
  function tapYoga(S, o, r) {
    o.state.rolled = !o.state.rolled;
    o.state.wiggle = 0.6;
    ton(S, o, K_GONG, { volume: 0.8 });
    puff(S, o, 'flower', r.cx, r.y - 2, 2, { spread: 8, vy: -14 });
  }

  // ---------------------------------------------------------------------------
  // Zeichnen der Dinge: draw(x, y, w, h, s, S, o, night)
  // Mattenbauch: unter jemandem, der gerade landet, oder beim Antippen (0 Ruhe, 1 leicht, 2 tief)
  function dipVon(s, S, o) {
    let dip = s.wiggle > 0 ? Math.round(Math.min(1, s.wiggle) * 2) : 0;
    if (o.occ) {
      for (let i = 0; i < o.occ.length; i++) {
        const c = o.occ[i] ? figur(S, o.occ[i]) : null;
        if (c && c.use && c.use.objId === o.id && sprunghoehe(S, c) <= 1) dip = 2;
      }
    }
    return dip;
  }
  // Kuscheltier hüpft, wenn das Kind ohne Figur tippt: Höhe in px, −1 = kein Kuscheltier
  function teddyHop(s, S, o) {
    if (!(s.wiggle > 0) || (o.occ && (o.occ[0] || o.occ[1]))) return -1;
    return Math.round(Math.abs(Math.sin(S.time * 9)) * (3 + (s.hops || 1) * 3) * Math.min(1, s.wiggle));
  }
  function teddyFlach(tx, ty) {
    const a = PS.Art, R = a.R;
    R(tx, ty + 1, 5, 5, TEDDY); a.P(tx, ty, TEDDY); a.P(tx + 4, ty, TEDDY);
    a.P(tx + 1, ty + 2, INK); a.P(tx + 3, ty + 2, INK); R(tx + 1, ty + 4, 3, 1, TEDDY_D);
  }
  // HD: Bild je Mattenbauch, Kuscheltier als eigenes Bild darüber (Höhe = Code-Versatz)
  function spriteTrampolin(o, S) { return TRAMP_F[dipVon(o.state, S, o)]; }
  function overlayTrampolin(x, y, w, h, s, S, o) {
    const hop = teddyHop(s, S, o);
    if (hop < 0) return;
    const tx = x + Math.floor(w / 2) - 2, ty = y + h - 15 - hop;
    if (!bild(T_TRAMP + '.teddy', tx, ty + 6)) teddyFlach(tx, ty);
  }
  function drawTrampolin(x, y, w, h, s, S, o) {
    const a = PS.Art, R = a.R, base = y + h, mY = base - 9;
    const dip = dipVon(s, S, o);
    // Beine (W-Form)
    R(x + 2, mY + 4, 2, 5, STANGE); R(x + 9, mY + 4, 2, 5, STANGE); R(x + w - 11, mY + 4, 2, 5, STANGE); R(x + w - 4, mY + 4, 2, 5, STANGE);
    R(x + 2, base - 1, 9, 1, STANGE); R(x + w - 11, base - 1, 9, 1, STANGE);
    if (dip) R(x + 8, mY + 4, w - 16, dip, TUCH_D);
    // Netzstangen, oberer Ring, Polster
    R(x + 1, y + 3, 1, mY - y - 3, STANGE); R(x + w - 2, y + 3, 1, mY - y - 3, STANGE);
    R(x + 2, y + 2, w - 4, 1, STANGE_L);
    R(x, y + 1, 3, 2, POLSTER); R(x + w - 3, y + 1, 3, 2, POLSTER);
    // Netz (hell, weit): liegt über der springenden Figur (Pose behind)
    for (let i = x + 6; i < x + w - 3; i += 6) R(i, y + 3, 1, mY - y - 3, NETZ);
    R(x + 2, y + 10, w - 4, 1, NETZ); R(x + 2, mY - 6, w - 4, 1, NETZ_D);
    // Rand mit Polster
    a.box(x, mY, w, 4, TUCH); R(x + 1, mY + 1, w - 2, 1, TUCH_L);
    // Kuscheltier hüpft, wenn das Kind ohne Figur tippt
    const hop = teddyHop(s, S, o);
    if (hop >= 0) teddyFlach(x + Math.floor(w / 2) - 2, mY - 6 - hop);
  }

  function drawMatte(x, y, w, h, s) {
    const a = PS.Art, R = a.R;
    a.box(x, y + 1, w, h - 1, MATTE);
    R(x + 1, y + 2, w - 2, 1, MATTE_L);
    R(x + 10, y + 2, 1, h - 3, MATTE_D); R(x + 20, y + 2, 1, h - 3, MATTE_D);
    R(x + w - 6, y + 2, 3, 2, PUNKT_F[zahl(s.v, 0, 3, 0)]);   // Klebepunkt: nächstes Kunststück
    R(x + 2, y + h, 2, 1, INK); R(x + w - 4, y + h, 2, 1, INK);
  }

  // Benutzt gerade jemand das Ding (nicht nur unterwegs dorthin)? Dann fehlt am Ständer, was die Figur hält.
  function inBenutzung(S, o) {
    const c = o && o.occ && o.occ[0] ? figur(S, o.occ[0]) : null;
    return !!(c && c.mode === 'use' && c.use && c.use.objId === o.id);
  }

  function drawReifen(x, y, w, h, s, S, o) {
    const a = PS.Art, R = a.R, P = a.P, base = y + h, f = zahl(s.farbe, 0, 3, 0);
    R(x + 6, y + 2, 2, h - 3, C.woodDark); R(x + 2, base - 2, 10, 2, C.woodDark); R(x + 3, y + 1, 8, 2, C.wood);
    const sw = s.wiggle > 0 ? Math.round(Math.sin(S.time * 14) * 2 * Math.min(1, s.wiggle)) : 0;
    for (let i = 2, bis = inBenutzung(S, o) ? 1 : 0; i >= bis; i--) {
      const col = REIFEN_F[(f + i) % 4], hx = x + 2 - i + (i === 0 ? sw : 0), hy = y + 3 + i;
      R(hx + 2, hy, 6, 1, col); R(hx + 2, hy + 11, 6, 1, col); R(hx, hy + 2, 1, 8, col); R(hx + 9, hy + 2, 1, 8, col);
      P(hx + 1, hy + 1, col); P(hx + 8, hy + 1, col); P(hx + 1, hy + 10, col); P(hx + 8, hy + 10, col);
    }
  }

  function drawSeil(x, y, w, h, s, S, o) {
    const a = PS.Art, R = a.R, P = a.P, base = y + h;
    R(x + 5, y + 1, 2, h - 2, C.woodDark); R(x + 2, base - 2, 8, 2, C.woodDark); R(x + 4, y, 4, 2, C.wood);
    if (inBenutzung(S, o)) return;                       // das Seil hat gerade jemand in der Hand
    const sw = s.wiggle > 0 ? Math.round(Math.sin(S.time * 12) * 2 * Math.min(1, s.wiggle)) : 0;
    R(x + 2 + sw, y + 2, 8, 1, SEIL); R(x + 1 + sw, y + 3, 1, 5, SEIL); R(x + 10 + sw, y + 3, 1, 5, SEIL);
    R(x + 2 + sw, y + 8, 8, 1, SEIL); R(x + 3 + sw, y + 5, 6, 1, SEIL_D);
    R(x + sw, y + 8, 2, 4, C.red); R(x + 10 + sw, y + 8, 2, 4, C.red);
    P(x + sw, y + 8, mix(C.red, C.white, 0.35)); P(x + 10 + sw, y + 8, mix(C.red, C.white, 0.35));
  }

  function drawWand(x, y, w, h, s) {
    const a = PS.Art, R = a.R, P = a.P, base = y + h;
    a.box(x + 1, y, w - 2, h - 3, BRETT);
    R(x + 2, y + 1, w - 4, 1, BRETT_L);
    R(x + 2, y + 12, w - 4, 1, FUGE); R(x + 2, y + 24, w - 4, 1, FUGE);
    const lit = s.open > 0 ? zahl(s.griff, 0, 7, 0) : -1;
    for (let i = 0; i < GRIFF_POS.length; i++) {
      const p = GRIFF_POS[i];
      R(x + p[0], y + p[1] + 1, 3, 2, GRIFF_D[i]); R(x + p[0], y + p[1], 3, 2, GRIFF_F[i]);
      if (i === lit) { P(x + p[0] + 1, y + p[1] - 1, C.white); P(x + p[0] + 3, y + p[1], C.white); }
    }
    a.box(x, base - 4, w, 4, WANDMATTE); R(x + 1, base - 3, w - 2, 1, WANDMATTE_L);
  }

  // Ball hüpft nach dem Antippen (px über dem Boden)
  const ballHop = (s, S) => (s.wiggle > 0 ? Math.round(Math.abs(Math.sin(S.time * 10)) * 6 * Math.min(1, s.wiggle)) : 0);
  function drawBall(x, y, w, h, s, S) {
    const a = PS.Art, R = a.R, col = BALL_F[zahl(s.farbe, 0, 3, 0)];
    const hop = ballHop(s, S);
    const t = y - hop;
    if (hop > 1) R(x + 2, y + h - 1, 6, 1, SCHATTEN);
    R(x + 2, t, 6, 10, INK); R(x + 1, t + 1, 8, 8, INK); R(x, t + 2, 10, 6, INK);
    R(x + 3, t + 1, 4, 8, col); R(x + 2, t + 2, 6, 6, col); R(x + 1, t + 3, 8, 4, col);
    R(x + 1, t + 4, 8, 2, C.white);
    a.P(x + 3, t + 2, C.white);
  }

  function drawYoga(x, y, w, h, s) {
    const a = PS.Art, R = a.R, P = a.P, base = y + h;
    if (s.rolled) {
      a.box(x + w - 9, base - 5, 9, 5, YOGA); R(x + w - 8, base - 4, 7, 1, YOGA_L);
      R(x + w - 6, base - 5, 1, 5, YOGA_D); P(x + w - 4, base - 3, YOGA_D);
      return;
    }
    a.box(x, base - 3, w - 4, 3, YOGA); R(x + 1, base - 2, w - 6, 1, YOGA_L);
    a.box(x + w - 6, base - 5, 6, 5, YOGA); P(x + w - 4, base - 3, YOGA_D); R(x + w - 5, base - 4, 4, 1, YOGA_L);
  }

  // HD: Bildname je Zustand (plan/04 §5.4; Namen und Herkunft im Kopf von art-src/sport.mjs)
  function spriteMatte(o) { return MATTE_F[zahl(o.state.v, 0, 3, 0)]; }
  function spriteReifen(o, S) {
    const s = o.state, b = REIFEN_B[zahl(s.farbe, 0, 3, 0)];
    if (inBenutzung(S, o)) return b + '.benutzt';                // vorderer Reifen ist bei der Figur
    return s.wiggle > 0.25 ? anim(b + '.wackel', S.time) : b;   // schwingt nach dem Antippen (≈ sin(t·14))
  }
  function spriteSeil(o, S) {
    if (inBenutzung(S, o)) return T_SEIL + '.benutzt';           // das Seil hat gerade jemand in der Hand
    return o.state.wiggle > 0.25 ? anim(T_SEIL + '.wackel', S.time) : T_SEIL;
  }
  function spriteWand(o) { const s = o.state; return s.open > 0 ? WAND_B[zahl(s.griff, 0, 7, 0)] : T_WAND; }
  // Ball: Hüpft er, liegt nur der Schatten am Boden (Typ-Bild) und overlay zeichnet den Ball darüber
  function spriteBall(o, S) { return ballHop(o.state, S) > 1 ? T_BALL + '.schatten' : BALL_B[zahl(o.state.farbe, 0, 3, 0)]; }
  function overlayBall(x, y, w, h, s, S) {
    const hop = ballHop(s, S);
    if (hop > 1) bild(BALL_B[zahl(s.farbe, 0, 3, 0)], x, y + h - hop);
  }
  function spriteYoga(o) { return o.state.rolled ? T_YOGA + '.gerollt' : T_YOGA; }

  // Flache Dinge: großzügige Trefferfläche (03 §1.5: mindestens 12 px)
  function hitFlach(o, x, y, r) { return x >= r.x - 3 && x <= r.x + r.w + 3 && y >= r.y - 10 && y <= r.y + r.h + 4; }

  // ---------------------------------------------------------------------------
  // Benutzen: start/end gemeinsam
  function zaehle(S, feld) { const d = daten(S); d[feld] = (d[feld] || 0) + 1; }
  function startTramp(S, c, o) {
    const e = cext(c);
    e.s = PS.Skills.level(S, c, 'sport') >= 3;
    e.salto = false;
  }
  function endeTramp(S, c, o, interrupted) {
    if (interrupted) return;
    zaehle(S, 'huepfer');
    freude(S, c, 'verspielt', 2);
  }
  function startMatte(S, c, o) { cext(c).k = naechstesKunststueck(S, c, o); }
  function endeMatte(S, c, o, interrupted) {
    if (interrupted) return;
    zaehle(S, 'kunststuecke');
    freude(S, c, kunststueck(S, c) >= 2 ? 'stolz' : 'verspielt', 2);
  }
  function startReifen(S, c, o) { cext(c).f = zahl(o.state.farbe, 0, 3, 0); }
  function endeSpass(S, c, o, interrupted) { if (!interrupted) freude(S, c, 'verspielt', 2); }
  function startWand(S, c, o) { cext(c).g = false; }
  function endeYoga(S, c, o, interrupted) {
    if (interrupted) return;
    zaehle(S, 'gym');
    freude(S, c, 'zufrieden', 2);
  }
  function startYoga(S, c, o) { if (o.state.rolled) { o.state.rolled = false; ton(S, o, K_GONG, { volume: 0.5 }); } }

  // Locken: Kinder toben lieber, Große machen lieber Yoga; draußen bei Regen oder Schnee lieber nicht
  function lockKind(S, c) { const s = stufe(c); return s === 'kind' || s === 'kleinkind' || s === 'teen' ? 1.4 : 0.6; }
  function lockDraussen(S, c, o) {
    const w = PS.Env.weather(S);
    return lockKind(S, c) * (w === 'regen' || w === 'schnee' ? 0.3 : 1) * (PS.Cal.daylight(S) < 0.5 ? 0.3 : 1);
  }
  function lockYoga(S, c) {
    const s = stufe(c), morgens = PS.Cal.phase(S) === 'morgen';
    return (s === 'erwachsen' || s === 'senior' || s === 'teen' ? 1.3 : 0.6) * (morgens ? 1.8 : 1);
  }

  // ---------------------------------------------------------------------------
  // Posen
  const POSES = {
    [P_TRAMP]: {
      behind: true,           // das Netz liegt vor der springenden Figur
      face(c) { return sprunghoehe(null, c) > 10 ? 'wow' : 'happy'; },
      anchor(S, c, o) { return o && c.use ? { x: c.x, y: c.y - sprunghoehe(S, c) } : null; },
      arms(t, c) { const h = sprunghoehe(null, c); return h > 6 ? AUF : h > 2 ? LI : AB; },
      legs(t, c) { const e = cextLesen(c); return e && e.s && ganzOben(c) && sprunghoehe(null, c) > 8 ? HOCKE : BEINE_0; },
      fx: { every: SPRUNG, run(S, c, o) {
        const k = c.use ? Math.floor((c.use.t || 0) / SPRUNG) : 0;
        ton(S, c, K_BOING, { pitch: 0.8 + 0.07 * Math.min(6, k), volume: 0.7 });
        puff(S, c, PT_FEDER, c.x, c.y, 2, { spread: 6, vy: -10, life: 0.6 });
        if (k % 3 === 2) ton(S, c, 'giggle', { pitch: (c.voice && c.voice.pitch ? c.voice.pitch : 220) / 220 });
        const e = cext(c);
        if (e.s && !e.salto && ganzOben(c)) {
          e.salto = true;
          puff(S, c, 'star', c.x, c.y - 30, 8, { spread: 12 });
          ton(S, c, K_TADA);
          freude(S, c, 'stolz', 3);
          PS.emit(ID + ':salto', { S, c });
        }
      } },
    },
    [P_TURNEN]: {
      face: 'happy',
      draw(S, c, F) { zeichneTurnen(S, c, F); },
      // Matte (o) und Rad aus der Aktion (busy ohne Objekt, o = null): Plumps beim Aufsetzen, Sterne bei der Landung
      fx: { every: TRICK / 4, noObj: true, run(S, c, o) {
        const p = fortschritt(S, c);
        if (p < 0.3 || p > 0.95) return;
        const x = c.x + turnVersatz(c, kunststueck(S, c), p);
        if (p > 0.7) {
          if (o) ton(S, c, K_TADA, { volume: 0.7 });       // beim Rad aus der Aktion kommt das Ta-da in done
          puff(S, c, 'star', x, c.y - 24, 2, { spread: 6 });
        } else {
          ton(S, c, K_MATTE, o ? { pitch: U.rand(0.95, 1.1) } : { pitch: U.rand(0.95, 1.1), volume: 0.7 });
          puff(S, c, PT_PUSTE, x, c.y - 1, 3, { spread: 8, vy: -6, life: 0.8 });
        }
      } },
    },
    [P_HULLERN]: {
      face: 'happy',
      arms() { return AUF; },
      bob(t) { return Math.round(Math.sin(t * 8)); },
      overlay(S, c, F) {
        const e = cextLesen(c), f = e && e.f >= 0 && e.f <= 3 ? e.f : 0, col = REIFEN_F[f];
        const ph = Math.floor(F.t * 6) % 2, sx = ph ? 1 : -1, wy = F.bodyTop + F.bh - 2;
        const b = klasse(F);
        if (b && bild(HULL_B[b][f][ph], F.bx, wy)) return;     // HD: Reifen um die Hüfte, Pivot = (F.bx, wy)
        const R = PS.Art.R;
        R(F.bx - 5 + sx, wy, 4, 1, col); R(F.bx + F.bw + 1 + sx, wy, 4, 1, col);
        R(F.bx - 6 + sx, wy - 1, 1, 1, col); R(F.bx + F.bw + 5 + sx, wy - 1, 1, 1, col);
        if (ph) R(F.bx - 1 + sx, wy + 1, F.bw + 2, 1, col);
      },
      fx: { every: 0.8, run(S, c, o) {
        ton(S, c, K_REIFEN, { volume: 0.45, pitch: U.rand(0.95, 1.05) });
        if (U.chance(0.12)) {          // Reifen rutscht runter: alle lachen
          ton(S, c, 'giggle', { pitch: (c.voice && c.voice.pitch ? c.voice.pitch : 220) / 220 });
          puff(S, c, 'star', c.x, c.y - 6, 2, { spread: 8 });
        }
      } },
    },
    [P_SEIL]: {
      face: 'happy',
      arms() { return AB; },
      bob(t) { return Math.floor(t * 4) % 2 ? -2 : 0; },
      overlay(S, c, F) {
        const R = PS.Art.R, ph = Math.floor(F.t * 4) % 2;
        const b = klasse(F);
        if (b && bild(SEIL_B[b][ph], F.x, F.y)) return;        // HD: Seil mit Griffen, Pivot = Fußpunkt
        const lx = F.handL.x, rx = F.handR.x + 1, hy = F.handL.y;
        R(lx, hy, 2, 1, C.red); R(rx - 1, hy, 2, 1, C.red);
        if (ph) {               // in der Luft: Seil unter den Füßen
          R(lx, hy + 1, 1, F.y - hy, SEIL); R(rx, hy + 1, 1, F.y - hy, SEIL); R(lx, F.y + 1, rx - lx + 1, 1, SEIL);
        } else {                // am Boden: Seil über dem Kopf
          const top = F.headTop - 3;
          R(lx - 1, top, 1, hy - top, SEIL); R(rx + 1, top, 1, hy - top, SEIL); R(lx - 1, top, rx - lx + 3, 1, SEIL);
        }
      },
      fx: { every: 0.5, run(S, c, o) {
        ton(S, c, K_SEIL, { pitch: U.rand(0.92, 1.08), volume: 0.6 });
        if (U.chance(0.25)) puff(S, c, PT_PUSTE, c.x, c.y, 2, { spread: 5, vy: -5, life: 0.6 });
      } },
    },
    [P_KLETTERN]: {
      face(c) { return istOben(c) ? 'happy' : 'neutral'; },
      anchor(S, c, o) { return o && c.use ? { x: c.x, y: c.y - kletterhoehe(c) } : null; },
      arms(t, c) { return istOben(c) ? AUF : Math.floor(t * 3) % 2 ? LI : RE; },
      legs(t, c) { return istOben(c) || kletterhoehe(c) === 0 ? BEINE_0 : Math.floor(t * 3) % 2 ? KL_A : KL_B; },
      fx: { every: 0.75, run(S, c, o) {
        const h = kletterhoehe(c);
        if (!istOben(c) && h > 0) {
          ton(S, c, K_GRIFF, { pitch: U.rand(0.9, 1.2), volume: 0.6 });
          puff(S, c, PT_KREIDE, c.x, c.y - h - 14, 2, { spread: 4, vy: 6, g: 30, life: 1 });
        }
        const e = cext(c);
        if (istOben(c) && !e.g) {
          e.g = true;
          zaehle(S, 'gipfel');
          puff(S, c, 'sparkle', c.x, c.y - h - hoeheFigur(c) - 4, 8, { spread: 10 });
          ton(S, c, 'happy', { pitch: (c.voice && c.voice.pitch ? c.voice.pitch : 220) / 220 });
          PS.Sim.say(c, 'excited', 2);
          freude(S, c, 'stolz', 3);
          PS.emit(ID + ':gipfel', { S, c, o });
        }
      } },
    },
    [P_YOGA]: {
      face: 'happy',
      arms(t) { const ph = Math.floor(t / 2.5) % 3; return ph === 2 ? LI : AUF; },
      legs(t) { return Math.floor(t / 2.5) % 3 === 1 ? BAUM : BEINE_0; },
      bob(t) { return Math.floor(t / 2.5) % 3 === 2 ? Math.round(Math.sin(t * 2)) : 0; },
      fx: { every: 2.5, run(S, c, o) {
        ton(S, c, K_GONG, { volume: 0.4, pitch: U.pick([1, 1.125, 1.25]) });
        puff(S, c, 'flower', c.x, c.y - 28, 1, { vy: -10 });
      } },
    },
    [P_DEHNEN]: {
      face: 'happy',
      arms(t) { const ph = Math.floor(t * 0.8) % 3; return ph === 0 ? AUF : ph === 1 ? LI : RE; },
      bob(t) { return Math.round(Math.sin(t * 2)); },
      // ruhig wie Yoga: leiser, tiefer Gong und Funkeln über dem Kopf (Gymnastik im Stehen, busy ohne Objekt)
      fx: { every: 2.5, noObj: true, run(S, c, o) {
        ton(S, c, K_GONG, { volume: 0.3, pitch: U.pick([0.75, 0.84, 1]) });
        puff(S, c, 'sparkle', c.x, c.y - hoeheFigur(c) - 4, 3, { spread: 8 });
      } },
    },
    [P_FANGEN]: {
      face: 'happy',
      arms(t) { return Math.floor(t * 2) % 2 ? AUF : RE; },
      // Gefangen: Funken an den Händen, einmal je Wurf (der Fangton kommt im Takt aus wurfFertig).
      // Merker im busy-data (Laufzeit, nicht im Spielstand).
      fx: { every: 0.2, noObj: true, run(S, c, o) {
        const b = c.busy, g = b && b.data ? spielVon(S, c) : null;
        if (!g || !g.ok || g.pause > 0 || g.t > 0.5 || g.wer[g.wurf % g.wer.length] !== c.id || b.data.funke === g.wurf) return;
        b.data.funke = g.wurf;
        puff(S, c, 'sparkle', c.x, c.y - hoeheFigur(c) + 4, 3, { spread: 5 });
      } },
    },
    [P_WERFEN]: {
      face: 'happy',
      arms(t) { return Math.floor(t * 3) % 2 ? RE : AB; },
    },
  };

  // ---------------------------------------------------------------------------
  // Aktionen
  const einstellung = (k) => PS.Settings.get(ID, k) !== false;

  const ACTIONS = {
    // Eltern turnen morgens: auf der Yogamatte, wenn eine frei ist, sonst Dehnen im Stehen
    [A_GYM]: {
      band: 'routine', stages: GROSSE, cooldown: 400, skill: 'sport',
      plan(S, c, ctx) {
        const phase = (ctx && ctx.phase) || PS.Cal.phase(S);
        if (phase !== 'morgen' || !darf(c, GROSSE) || !einstellung('morgengymnastik')) return null;
        const o = ctx && ctx.nearest ? ctx.nearest(c, (x) => x.type === T_YOGA, { free: true }) : null;
        return o ? { score: TUNE.gymScore, target: o.id } : { score: TUNE.gymScore * 0.8, target: null };
      },
      run(S, c, plan) {
        const o = plan.target ? PS.Sim.findObj(S, plan.target) : null;
        if (o && PS.Sim.walkTo(S, c, o, { action: A_GYM, obj: o.id })) return true;
        return !!PS.Sim.busy(S, c, { dur: 8, pose: P_DEHNEN, action: A_GYM, data: { obj: null } });
      },
      arrive(S, c, goal) {
        const o = goal.obj ? PS.Sim.findObj(S, goal.obj) : null;
        if (o) startYoga(S, c, o);
        PS.Sim.busy(S, c, { dur: 10, pose: o ? P_YOGA : P_DEHNEN, action: A_GYM, data: { obj: o ? o.id : null } });
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        zaehle(S, 'gym');
        freude(S, c, 'zufrieden', 2);
        puff(S, c, 'sparkle', c.x, c.y - hoeheFigur(c) - 4, 4, { spread: 6 });
      },
    },
    // Ballspiel zu zweit (auch im Miteinander-Rad)
    [A_BALL]: {
      band: 'wunsch', stages: ALLE, cooldown: 150, skill: 'sport',
      // Im Rad nur, wenn ein Ball da ist (in der Hand oder im Ort)
      ring: { icon: S_BALL, on: 'char', minHerzen: 0, when(S, a, b) { return spielbereit(S, a) && spielbereit(S, b) && hatBall(S, a, b); } },
      plan(S, c, ctx) {
        if (PS.Cal.daylight(S) < 0.5 || !einstellung('ballspiel') || !spielbereit(S, c)) return null;
        if (c.item !== I_BALL && !ballImOrt(S, c)) return null;
        const chars = (ctx && ctx.chars) || S.chars;
        let best = null, bestD = 1e9;
        for (let i = 0; i < chars.length; i++) {
          const b = chars[i];
          if (b === c || b.mode !== 'idle' || locOf(b) !== locOf(c) || !spielbereit(S, b)) continue;
          const dd = Math.abs(b.x - c.x) + (b.level === c.level ? 0 : 120);
          if (dd < bestD && dd < 200) { best = b; bestD = dd; }
        }
        if (!best) return null;
        const lust = (100 - c.needs.fun) / 100;
        return { score: TUNE.ballScore * (0.6 + lust), target: best.id };
      },
      run(S, c, plan) {
        const b = figur(S, plan.target);
        return ballspiel(S, c, b, !!plan.fromUser);
      },
      arrive(S, c, goal) {
        const g = spielNr(S, goal.spiel);
        if (!g || g.ende) return;
        c.dir = c.x <= g.x ? 1 : -1;
        // Dauer mit Wartezeit; das Spiel beendet das Fangen selbst (spielEnde)
        if (!PS.Sim.busy(S, c, { dur: Math.max(3, g.rest) + WARTEN + 3, pose: P_FANGEN, action: A_BALL, data: { spiel: g.id } })) spielerRaus(S, g, c.id);
      },
      done(S, c, data, interrupted) {
        const g = data ? spielNr(S, data.spiel) : null;
        if (g) spielerRaus(S, g, c.id);
        if (!interrupted) freude(S, c, 'verspielt', 2);
      },
    },
    // Kinder schlagen von selbst ein Rad, wenn sie fit sind
    [A_RAD]: {
      band: 'wunsch', stages: ['kind', 'teen'], cooldown: 90, skill: 'sport',
      plan(S, c) {
        if (PS.Cal.daylight(S) < 0.5 || !darf(c, ['kind', 'teen'])) return null;
        if (c.needs.energy < 55 || c.needs.fun > 95) return null;
        return { score: TUNE.radScore, target: null };
      },
      run(S, c) {
        cext(c).k = 1;
        if (!PS.Sim.busy(S, c, { dur: TRICK, pose: P_TURNEN, action: A_RAD, data: { x0: c.x } })) return false;
        ton(S, c, 'whee', { pitch: (c.voice && c.voice.pitch ? c.voice.pitch : 220) / 220, volume: 0.7 });
        return true;
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        const L = PS.Loc.of(c), d = c.dir < 0 ? -1 : 1;
        c.x = L.clampX(c.level, c.x + d * 16);
        ton(S, c, K_TADA, { volume: 0.7 });
        puff(S, c, 'star', c.x, c.y - hoeheFigur(c), 3, { spread: 6 });
        zaehle(S, 'kunststuecke');
        freude(S, c, 'verspielt', 2);
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Spielstand: S.ext.sport (auch Initialisierer)
  function sanitize(d) {
    d = isObj(d) ? d : {};
    const out = {
      huepfer: zahl(d.huepfer, 0, 1e7, 0), kunststuecke: zahl(d.kunststuecke, 0, 1e7, 0), gipfel: zahl(d.gipfel, 0, 1e7, 0),
      wuerfe: zahl(d.wuerfe, 0, 1e7, 0), gym: zahl(d.gym, 0, 1e7, 0), naechstes: zahl(d.naechstes, 1, 1e9, 1), spiele: [],
    };
    const list = Array.isArray(d.spiele) ? d.spiele : [];
    for (let i = 0; i < list.length && out.spiele.length < MAX_SPIELE; i++) {
      const g = list[i];
      if (!isObj(g) || !Array.isArray(g.wer) || typeof g.loc !== 'string') continue;
      const wer = g.wer.filter((x, j) => typeof x === 'string' && x.length < 64 && g.wer.indexOf(x) === j).slice(0, MAX_SPIELER);
      if (wer.length < 2) continue;
      const num = (v, a, b, dd) => { const x = Number(v); return isFinite(x) ? U.clamp(x, a, b) : dd; };
      out.spiele.push({
        id: zahl(g.id, 0, 1e9, 0), wer, loc: g.loc, level: zahl(g.level, 0, 9, 0), x: num(g.x, 0, 4000, 100),
        t: num(g.t, 0, 10, 0), wurf: zahl(g.wurf, 0, 1e6, 0), pause: num(g.pause, 0, 5, 0), miss: g.miss === true,
        seed: zahl(g.seed, 0, 3, 0), warte: zahl(g.warte, 0, 100, 0), ok: g.ok === true, ende: g.ende === true,
        ball: typeof g.ball === 'string' && g.ball.length < 64 ? g.ball : null, ding: g.ding === true, farbe: zahl(g.farbe, 0, 3, 0), rest: num(g.rest, -10, 120, 0),
      });
      out.naechstes = Math.max(out.naechstes, out.spiele[out.spiele.length - 1].id + 1);
    }
    return out;
  }

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Turnen & Toben', canDisable: true,
    requires: ['grundhaus'],

    types: {
      [T_TRAMP]: {
        w: 34, h: 30, movable: true, layer: PS.LAYER.TALL, place: 'aussen',
        tags: ['trampolin', 'sport', 'spielzeug', 'skill:sport'], skill: 'sport',
        catalog: { group: 'garten', order: 50, price: 8 },
        sprite: spriteTrampolin, overlay: overlayTrampolin, draw: drawTrampolin, tap: tapTrampolin,
        use: { need: 'fun', rate: TUNE.rateTramp, dur: 8, pose: P_TRAMP, slots: [11, 23], sitY: 8, stages: ALLE,
          prefer: KINDER, sfx: K_BOING, appeal: lockDraussen, start: startTramp, end: endeTramp },
      },
      [T_MATTE]: {
        w: 30, h: 5, movable: true, place: 'beides', state: { v: 0 }, persist: ['v'],
        tags: ['turnmatte', 'sport', 'skill:sport'], skill: 'sport',
        catalog: { group: 'sport', order: 10, price: 4 },
        sprite: spriteMatte, draw: drawMatte, tap: tapMatte, hit: hitFlach,
        use: { need: 'fun', rate: TUNE.rateMatte, dur: TRICK * 3, pose: P_TURNEN, slots: [8, 22], sitY: 3, stages: ALLE,
          prefer: KINDER, sfx: K_MATTE, appeal: lockKind, start: startMatte, end: endeMatte },
      },
      [T_REIFEN]: {
        w: 14, h: 22, movable: true, place: 'beides', state: { farbe: 0 }, persist: ['farbe'],
        tags: ['reifen', 'sport', 'spielzeug', 'skill:sport'], skill: 'sport',
        catalog: { group: 'sport', order: 20, price: 3 },
        sprite: spriteReifen, draw: drawReifen, tap: tapReifen,
        use: { need: 'fun', rate: TUNE.rateReifen, dur: 7, pose: P_HULLERN, slots: [-6], stages: AB_KIND,
          sfx: K_REIFEN, appeal: lockKind, start: startReifen, end: endeSpass },
      },
      [T_SEIL]: {
        w: 12, h: 14, movable: true, place: 'beides',
        tags: ['springseil', 'sport', 'spielzeug', 'skill:sport'], skill: 'sport',
        catalog: { group: 'sport', order: 30, price: 2 },
        sprite: spriteSeil, draw: drawSeil, tap: tapSeil,
        use: { need: 'fun', rate: TUNE.rateSeil, dur: 7, pose: P_SEIL, slots: [-6], stages: ['kind', 'teen', 'erwachsen'],
          prefer: KINDER, sfx: K_SEIL, appeal: lockKind, end: endeSpass },
      },
      [T_WAND]: {
        w: 24, h: 40, movable: true, layer: PS.LAYER.TALL, place: 'innen', state: { griff: 0 }, persist: ['griff'],
        tags: ['kletterwand', 'sport', 'skill:sport'], skill: 'sport',
        catalog: { group: 'sport', order: 40, price: 7 },
        sprite: spriteWand, draw: drawWand, tap: tapWand,
        use: { need: 'fun', rate: TUNE.rateWand, dur: KLETTER_DAUER, pose: P_KLETTERN, slots: [12], stages: ['kind', 'teen', 'erwachsen'],
          prefer: KINDER, sfx: K_GRIFF, appeal: lockKind, start: startWand, end: endeSpass },
      },
      [T_BALL]: {
        w: 10, h: 10, movable: true, place: 'beides', state: { farbe: 0 }, persist: ['farbe'],
        tags: ['ding', 'ball', 'sport', 'spielzeug'], item: I_BALL,
        catalog: { group: 'sport', order: 5, price: 2 },
        sprite: spriteBall, overlay: overlayBall, draw: drawBall, tap: tapBall,
      },
      [T_YOGA]: {
        w: 26, h: 4, movable: true, place: 'beides', state: { rolled: false }, persist: ['rolled'],
        tags: ['yogamatte', 'sport', 'skill:sport'], skill: 'sport',
        catalog: { group: 'sport', order: 50, price: 3 },
        sprite: spriteYoga, draw: drawYoga, tap: tapYoga, hit: hitFlach,
        use: { need: 'fun', rate: TUNE.rateYoga, dur: 10, pose: P_YOGA, slots: [12], sitY: 2, stages: AB_KIND,
          prefer: GROSSE, sfx: K_GONG, appeal: lockYoga, start: startYoga, end: endeYoga },
      },
    },

    // Keine Platzierungen: Das Haus ist voll (Belegungsplan Teil 2), alles kommt über die Kiste.

    items: {
      [I_BALL]: {
        // HD: Bild mit Pivot = Handpunkt (hd/figuren nimmt sprite und spiegelt nach Blickrichtung); draw bis dahin
        sprite: 'item.' + I_BALL,
        draw(x, y) {
          if (bild('item.' + I_BALL, x, y)) return;
          const R = PS.Art.R; R(x - 1, y - 4, 5, 5, INK); R(x, y - 3, 3, 3, C.red); PS.Art.P(x, y - 3, C.white);
        },
        use: { ads: { fun: TUNE.rateBall }, dur: 5, pose: P_WERFEN, consume: false },
        skill: 'sport', objType: T_BALL, wert: 1, stages: ALLE,
      },
    },

    poses: POSES,
    actions: ACTIONS,

    particles: {
      // HD: Bild p.<name> (Pivot = Punkt des Partikels, Halbpixel), sonst die alten Pixel
      [PT_FEDER](A, p, x, y) { if (!bild(PT_BILD[PT_FEDER], p.x, p.y)) { A.P(x, y, C.white); A.P(x + 1, y - 1, C.yellow); A.P(x + 2, y, C.white); } },
      [PT_PUSTE](A, p, x, y) { if (!bild(PT_BILD[PT_PUSTE], p.x, p.y)) { A.R(x, y, 2, 1, PUSTE); A.P(x + 1, y - 1, PUSTE); } },
      [PT_KREIDE](A, p, x, y) { if (!bild(PT_BILD[PT_KREIDE], p.x, p.y)) A.P(x, y, KREIDE); },
    },

    icons: {
      [S_BALL]: { rows: ['..rrr..', '.rwwrr.', 'rwrrrrr', 'wwwwwww', 'rrrrrrr', '.rrrrr.', '..rrr..'], pal: { r: C.red, w: C.white } },
    },

    sounds: {
      [K_BOING](A, c, d, t, p, v) { return A.T(c, d, t, { f: 180 * p, f2: 520 * p, gl: 0.18, a: 0.004, h: 0.03, r: 0.22, v: 0.42 * v, vib: [18, 30 * p] }); },
      [K_HUEPF](A, c, d, t, p, v) {
        A.N(c, d, t, { ft: 'lowpass', f: 420 * p, a: 0.003, r: 0.08, v: 0.45 * v });
        return A.T(c, d, t, { w: 'triangle', f: 330 * p, f2: 170 * p, gl: 0.08, a: 0.003, r: 0.12, v: 0.38 * v });
      },
      [K_FANG](A, c, d, t, p, v) {
        A.N(c, d, t, { f: 900 * p, q: 1.2, a: 0.003, r: 0.06, v: 0.4 * v });
        return A.T(c, d, t, { f: 520 * p, f2: 640 * p, gl: 0.05, a: 0.003, r: 0.08, v: 0.18 * v });
      },
      [K_REIFEN](A, c, d, t, p, v) { return A.N(c, d, t, { f: 700 * p, f2: 1100 * p, gl: 0.5, q: 2, a: 0.08, h: 0.25, r: 0.25, v: 0.32 * v, trem: [9, 0.6] }); },
      [K_SEIL](A, c, d, t, p, v) {
        A.N(c, d, t, { f: 2200 * p, q: 1.5, a: 0.002, r: 0.03, v: 0.22 * v });
        return A.T(c, d, t, { w: 'triangle', f: 1300 * p, f2: 900 * p, gl: 0.03, a: 0.002, r: 0.04, v: 0.22 * v });
      },
      [K_MATTE](A, c, d, t, p, v) {
        A.N(c, d, t, { ft: 'lowpass', f: 340 * p, a: 0.006, r: 0.18, v: 0.6 * v });
        return A.T(c, d, t, { f: 130 * p, f2: 90 * p, gl: 0.12, a: 0.005, r: 0.16, v: 0.3 * v });
      },
      [K_GRIFF](A, c, d, t, p, v) {
        A.N(c, d, t, { f: 1800 * p, q: 2, a: 0.002, r: 0.03, v: 0.25 * v });
        return A.T(c, d, t, { w: 'triangle', f: 620 * p, f2: 480 * p, gl: 0.04, a: 0.002, r: 0.06, v: 0.32 * v });
      },
      [K_GONG](A, c, d, t, p, v) {
        A.T(c, d, t, { f: 1176 * p, a: 0.01, r: 0.8, v: 0.07 * v });
        return A.T(c, d, t, { f: 784 * p, a: 0.01, r: 1.1, v: 0.16 * v });
      },
      [K_TADA](A, c, d, t, p, v) {
        A.T(c, d, t, { w: 'triangle', f: 523 * p, a: 0.004, r: 0.12, v: 0.2 * v });
        A.T(c, d, t + 0.09, { w: 'triangle', f: 659 * p, a: 0.004, r: 0.12, v: 0.2 * v });
        return A.T(c, d, t + 0.18, { w: 'triangle', f: 784 * p, a: 0.004, h: 0.05, r: 0.3, v: 0.22 * v });
      },
    },

    render: [{ id: n('baelle'), z: PS.Z.ACTORS + 2, loc: null, draw: zeichneBaelle }],

    on: {
      // Ball zuwerfen (Figur mit Ball auf eine andere gezogen = Geschenk): Nach dem Aufkommen spielen beide Fangen
      // statt sich zu umarmen. Der Kern setzt c.dropAct (Umarmung) erst nach diesem Ereignis, deshalb ersetzt tick
      // es im nächsten Schritt.
      itemGiven(e) {
        if (!e || e.item !== I_BALL || !e.by || !e.to || !e.by.id) return;
        daten(e.S).zuwurf = { a: e.by.id, b: e.to.id, t: e.S.time };
      },
      // Figur auf einen Mitspieler fallen lassen: spielt mit
      charDropped(e) {
        if (!e || e.handled || !e.onChar || !e.c) return;
        const g = spielVon(e.S, e.onChar);
        if (g && !imSpiel(e.S, e.c) && mitspielen(e.S, g, e.c, true)) e.handled = true;
      },
    },

    filters: {
      // Toben macht müde: Energie sinkt schneller (nie unter min, das regelt der Kern)
      needDecay(v, e) {
        if (!e || e.need !== 'energy' || !e.c) return v;
        return istSportPose(poseVon(e.c)) ? v * TUNE.energieFaktor : v;
      },
    },

    tick(S, dt) { zuwurf(S); tickSpiele(S, dt); },
    tickSlow(S) { pruefeSpiele(S); },

    ui: {
      settings: {
        morgengymnastik: { label: 'Erwachsene turnen morgens von selbst', type: 'toggle', default: true },
        ballspiel: { label: 'Figuren spielen von selbst Ball', type: 'toggle', default: true },
      },
    },

    save: { sanitize },

    api: {
      sprunghoehe, kunststueck, imSpiel, ballspiel,
      spiele: (S) => daten(S).spiele.map((g) => ({ id: g.id, wer: g.wer.slice(), ok: g.ok, wurf: g.wurf })),
      zaehler: (S) => { const d = daten(S); return { huepfer: d.huepfer, kunststuecke: d.kunststuecke, gipfel: d.gipfel, wuerfe: d.wuerfe, gym: d.gym }; },
      _intern: { tickSpiele, pruefeSpiele, wurfFertig, zeichneTurnen, zeichneBaelle, fortschritt, kletterhoehe, naechstesKunststueck },
    },

    tune: TUNE,
  });
})(globalThis.PS = globalThis.PS || {});
