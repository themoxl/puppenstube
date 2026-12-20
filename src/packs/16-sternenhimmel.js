// Pack „Gute Nacht & Sterne“ (sternenhimmel, 01 §3 Block 30, Welle 3).
// Tut: - Abendritual (Kleinkind, Kind; 18–22 Uhr): Zähne putzen (Schaumbart), Schlafanzug mit Mütze,
//        Bilderbuch mit Bilderblasen, Umarmung, Licht aus; dann dreht sich der Sternenprojektor, das Nachtlicht
//        leuchtet, die Spieluhr spielt, ab ins Bett (kern:schlafen). Morgens Mütze ab, Tag-Anzug zurück.
//      - Vorlesen (Große, auch im Miteinander-Rad) mit Bilderblasen, danach Herzen.
//      - Traumblasen über Schlafenden: Motive vom Tag (Teleskop, Spielzeug, Essen, Katze …) oder Stern, Mond, Schaf.
//      - Sternschnuppe in manchen Nächten; morgens liegt eine Überraschung im Haus: Sternenregen, Sticker (album),
//        2 Münzen (geld; „Geld aus“: nichts). Leer noch einmal antippen: zerfällt funkelnd.
//      - Teleskop: Himmelsausschnitt (Mond, Ringplanet, Sternbilder Herz/Boot/Katze; Durchwechseln), mit Figur
//        schauen (Spaß, Können lernen, inspiriert), nachts Sternbild-Sticker.
//      - Nachtlicht (Mond an der Wand), Spieluhr auf dem Wandbrett (Schläfer erholen sich ×1,25, Filter useRate).
//      - Nachts draußen: Eule auf dem Baum (Augen nie leuchtend), ruft beim Antippen des Baums; Glühwürmchen.
// Bietet: Ereignisse 'sternenhimmel:sterne' {S, o, an}, 'sternenhimmel:schnuppe' {S},
//   'sternenhimmel:ueberraschung' {S, o, c}, 'sternenhimmel:gutenacht' {S, c};
//   api: schlaeft(c), istNacht(S), schnuppe(S), gutenacht(S, c), schlafanzugAn(S, c), schlafanzugAus(S, c),
//   ueberraschungAblegen(S), oeffnen(S, o, c), traumMotiv(c, k).
// Nutzt: dayStart, nightStart, objectTapped (Baum → Eule), objectUseEnd/petPetted (Traummotive),
//   'haushalt:zaehne' (Zähne schon geputzt), activated (Sticker bei album anmelden); PS.Sim.walkTo/busy/puff/
//   sfx/say/isVisible/findObj/findChar, PS.Sim.Autonomy.runAction ('kern:schlafen'), PS.Loc (floorY, roomAt,
//   isOutdoor, ground, distance), PS.Cal (daylight, time, season), PS.Env.weather, PS.Life (stage, metrics,
//   bump), PS.World (addObject, removeObject, isFree, hasTag), PS.Sim.isSleeping/metricsOf/outfits/poseDef,
//   PS.Wallet.earn, PS.Feelings.cause, PS.Settings; weich: PS.Packs.api('album') (registriere, gefunden),
//   PS.Packs.api('traeume') (Entscheidung 19: ist es an, zeigt es die Traumwolken, hier keine Traumblasen).
//   Typen anderer Packs nur über Tags (waschbecken, bett, kinderbett, lampe, deckenlampe, baum, spielzeug …).
// Kern-Wünsche (offen): fx der Pose bei PS.Sim.busy auch ohne data.obj (bis dahin treibt tickSlow die
//   Bilderblasen); Wandgegenstände bei ifFree nur gegen Wandgegenstände prüfen (K3, core/pflege).
// Stil: Farben aus PS.C bzw. gemischt, Umriss C.ink, höchstens ~70 Rechtecke je Ding, kein Text, keine
//   Ziffern. Selbstleuchtendes (Nachtlicht, Sterne, Glühwürmchen) im Glanz-Durchgang zwischen NIGHT und HELD.
// Stand HD (plan/04 §5, H2 Teil 2): Bilder aus 16-sternenhimmel/art/sternenhimmel.* (Generator art-src/).
//   Alle 6 Typen haben sprite (Zustand, Tag/Nacht, frameTags an/zu über PS.Sprites.anim) und spriteStates;
//   Bilderblase am Nachttisch und Himmelsausschnitt am Teleskop im overlay. Hooks zeichnen Sternschnuppe, Eule,
//   Bilder-/Traumblasen mit Motiven, Nachtlicht-Mond und Glühwürmchen mit A.spr; Posen-Overlays, Schlafmütze
//   (charLayers.sprite stehend für hd/figuren, liegend über draw), Sternchen-Partikel und Album-Sticker ebenso.
//   Nachtlicht-Schein aus fünf runden Schein-Scheiben (schein.aussen … kern, globalAlpha im Code).
//   Code bleibt für Bewegtes und Schein: Sterne im Zimmer, Glühwürmchen-Hof (R2),
//   Nacht-Funkel der Überraschung (R2/P2), Wippen und Alpha. Alle alten draw-Wege bleiben bis H3 als Rückfall
//   (Bild fehlt oder Seite noch nicht dekodiert).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C, A = PS.Art;
  const ID = 'sternenhimmel';
  const n = (k) => ID + ':' + k;

  // Typen
  const PROJEKTOR = n('sternenprojektor'), NACHTTISCH = n('nachttisch'), SPIELUHR = n('spieluhr');
  const TELESKOP = n('teleskop'), NACHTLICHT = n('nachtlicht'), UEBERRASCHUNG = n('ueberraschung');
  // Posen
  const P_LESEN = n('lesen'), P_LAUSCHEN = n('lauschen'), P_SCHAUEN = n('schauen'), P_PUTZEN = n('zaehneputzen');
  const P_UMZIEHEN = n('umziehen'), P_DRUECKEN = n('druecken'), P_AUSPACKEN = n('auspacken');
  // Aktionen
  const A_RITUAL = n('abendritual'), A_VORLESEN = n('vorlesen'), A_ZUHOEREN = n('zuhoeren');
  // Klänge (03 §4.3: englisch, thema_ding)
  const K_LIED = n('night_lullaby'), K_SCHNUPPE = n('night_shooting_star'), K_EULE = n('night_owl_hoo'), K_SEITE = n('night_page');
  // Partikel, Symbole
  const T_STERN = n('sternchen'), I_BUCH = n('buch');

  const GEHER = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const KINDER = ['kleinkind', 'kind'];
  const GROSSE = ['teen', 'erwachsen', 'senior'];
  const TUNE = { schnuppeChance: 0.6, ritualScore: 60, vorleseScore: 45, eulenRuf: 0.02, muenzen: 2 };
  const SCHNUPPE_DAUER = 1.6;     // Sekunden über den Himmel

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt, nicht pro Bild)
  const mix = U.mix;
  const KUGEL = mix(C.blue, C.purple, 0.5), KUGEL_H = mix(KUGEL, C.white, 0.35), KUGEL_D = mix(KUGEL, C.ink, 0.3);
  const LICHT = '#fff3b0';
  const MESSING = '#d9a93a', MESSING_H = '#f2cd6b', MESSING_D = mix(MESSING, C.ink, 0.25);
  const MOND = LICHT, MOND_RAND = '#f2cd6b', MOND_AUS = mix(LICHT, C.grey, 0.35), MOND_AUS_RAND = mix(MOND_RAND, C.grey, 0.4);
  const PAKET = mix(C.blue, C.purple, 0.3), PAKET_H = mix(PAKET, C.white, 0.3), PAKET_D = mix(PAKET, C.ink, 0.35);
  const UHR = mix(C.pink, C.white, 0.25), HAUT = '#f6d0b1';
  const MUETZE = mix(C.blue, C.white, 0.3), MUETZE_D = mix(C.blue, C.ink, 0.1);
  const TRAUM = mix(C.white, C.purple, 0.14), BUCH_H = mix(C.red, C.white, 0.35);
  const HIMMEL_NACHT = mix(C.skyNightTop, C.skyNightBot, 0.4), HIMMEL_TAG = mix(C.skyDayTop, C.white, 0.15);
  const STERN_FARBEN = [C.white, LICHT, '#ffd6e0', '#cfe6ff'];
  const SCHWEIF = mix('#cfe6ff', C.skyNightBot, 0.3);
  const GLUEH = '#e8ff9a', GLUEH_KERN = '#f8ffd0';
  const EULE = '#a07a5a', EULE_D = mix(EULE, C.ink, 0.35), EULE_H = '#d9c2a0', EULE_AUGE = '#e9dfc4';
  const LINIE = mix(C.skyNightBot, C.white, 0.35);
  // Arme [links, rechts] fest vorberechnet (keine Listen pro Bild)
  const ARME_HOCH = [1, 1], ARME_SCHAUEN = [0, 1], ARME_L = [1, 0], ARME_R = [0, 1], ARME_UNTEN = [0, 0];
  // Funkelpunkt der Überraschung (wandert um das Paket)
  const FUNKEL_X = [1, 8, 9, 0], FUNKEL_Y = [2, 2, 8, 8];
  // Sternlöcher im Projektor: Reihe und Startspalte (Spalte dreht sich)
  const LOCH_Y = [2, 3, 4, 5, 3], LOCH_X = [0, 3, 1, 4, 5];
  // Spieluhr: drei Tonlagen des Schlafmotivs (C, D, F) zum Durchwechseln
  const LIED_TON = [1, 1.1225, 1.3348];

  // ---------------------------------------------------------------------------
  // Pixelbilder → waagerechte Läufe [dx, dy, w, farbe, …] (einmal beim Laden, beim Zeichnen nur R)
  function bild(rows, pal) {
    const out = [];
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      let i = 0;
      while (i < row.length) {
        const col = pal[row[i]];
        if (!col) { i++; continue; }
        let k = i + 1;
        while (k < row.length && row[k] === row[i]) k++;
        out.push(i, j, k - i, col);
        i = k;
      }
    }
    return out;
  }
  function malen(B, x, y) {
    const R = A.R;
    for (let i = 0; i < B.length; i += 4) R(x + B[i], y + B[i + 1], B[i + 2], 1, B[i + 3]);
  }

  // Motive 5×5 für Traum- und Bilderblasen
  const M = { y: C.yellow, w: C.white, k: C.ink, o: C.orange, r: C.red, g: C.green, p: C.pink, b: C.blue, m: MOND_RAND, d: C.brown, c: C.cheek };
  const MOTIV = [
    bild(['..y..', '.yyy.', 'yyyyy', '.yyy.', '.y.y.'], M),            // 0 Stern
    bild(['.mmm.', 'mm...', 'mm...', 'mm...', '.mmm.'], M),            // 1 Mond
    bild(['.www.', 'wwwwk', 'wwwwk', '.www.', '.k.k.'], M),            // 2 Schäfchen
    bild(['o...o', 'ooooo', 'okoko', 'oocoo', '.ooo.'], M),            // 3 Katze
    bild(['.rrr.', 'rrwrr', 'wwwww', 'rrwrr', '.rrr.'], M),            // 4 Ball
    bild(['..g..', '.rrr.', 'rrwrr', 'rrrrr', '.r.r.'], M),            // 5 Apfel
    bild(['.yy..', 'yykoo', '.yy..', 'yyyyy', '.yyy.'], M),            // 6 Ente
    bild(['.....', 'wwkww', 'wwkww', 'wwkww', 'rrrrr'], M),            // 7 Buch
    bild(['.p.p.', 'ppypp', '.p.p.', '..g..', '.gg..'], M),            // 8 Blume
    bild(['..r..', '.rrr.', 'rrrrr', '.wbw.', '.wdw.'], M),            // 9 Haus
    bild(['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'], M),            // 10 Herz
    bild(['.....', '.d..d', 'ddddd', '.ddd.', '.d.d.'], M),            // 11 Pferdchen
  ];
  const M_STERN = 0, M_MOND = 1, M_SCHAF = 2, M_KATZE = 3, M_BALL = 4, M_APFEL = 5, M_ENTE = 6, M_BUCH = 7;
  const M_BLUME = 8, M_HAUS = 9, M_HERZ = 10, M_PFERD = 11;
  const TRAUM_STD = [M_STERN, M_MOND, M_SCHAF];
  const BUCH_BILDER = [M_KATZE, M_HAUS, M_BLUME, M_ENTE, M_BALL, M_SCHAF, M_STERN, M_HERZ, M_PFERD, M_APFEL];

  // Himmelsausschnitte 7×7 im Teleskop
  const H = { m: MOND, c: MOND_RAND, o: C.orange, h: LICHT, p: C.pink, y: LICHT, l: LINIE, w: C.white };
  const BLICK = [
    bild(['..mmm..', '.mmc...', 'mmm....', 'mmm....', 'mmc....', '.mmm...', '..mmm..'], H),   // Mond
    bild(['.......', '..ooo..', '.ohooo.', 'ppppppp', '.ooooo.', '..ooo..', '.......'], H),   // Ringplanet
    bild(['.y.l.y.', 'y.....y', 'l.....l', '.y...y.', '..l.l..', '...y...', '.......'], H),   // Sternbild Herz
    bild(['...y...', '...l...', '..yly..', '...l...', 'y.lll.y', '.y...y.', '..lll..'], H),   // Sternbild Boot
    bild(['y.....y', 'll...ll', '.y.l.y.', 'l.....l', '.l...l.', '..yly..', '.......'], H),   // Sternbild Katze
  ];
  const BLICK_NAME = ['mond', 'ringplanet', 'herz', 'boot', 'katze'];
  const STICKER = ['sternschnuppe', 'mond', 'ringplanet', 'herz', 'boot', 'katze'];

  // Nachtlicht: Mond mit schlafendem Gesicht (an/aus)
  const MOND_ROWS = ['..rrr.....', '.rmmr.....', 'rmmr......', 'rmmr......', 'rmkmr.....',
    'rmmmr.....', 'rmcmmr....', '.rmmmmrrr.', '..rmmmmmmr', '...rrrrrr.'];
  const MOND_AN = bild(MOND_ROWS, { r: MOND_RAND, m: MOND, k: C.inkSoft, c: C.cheek });
  const MOND_DUNKEL = bild(MOND_ROWS, { r: MOND_AUS_RAND, m: MOND_AUS, k: C.inkSoft, c: mix(C.cheek, C.grey, 0.4) });

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5, Blatt 16-sternenhimmel/art/sternenhimmel.*): Frame-Namen einmal gebildet (keine Strings
  // pro Bild). Ist ein Bild nicht da (Seite noch nicht dekodiert, Pack ohne Bilddaten), zeichnet der alte Code.
  const da = (name) => !!PS.Sprites && PS.Sprites.drawable(name);
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag);
  const stufen = (pre, k) => Array.from({ length: k }, (_, i) => pre + '.' + i);
  const F_PROJ_AUS = PROJEKTOR + '.aus', F_PROJ_AN = PROJEKTOR + '.an';                // an: frameTag (6 Bilder, 667 ms)
  const F_TISCH_ZU = NACHTTISCH + '.zu', F_TISCH_OFFEN = stufen(NACHTTISCH + '.offen', 4);
  const F_UHR_AUS = SPIELUHR + '.aus', F_UHR_AN = SPIELUHR + '.an';                    // an: frameTag (4 Bilder, 333 ms)
  const F_TELE = TELESKOP, F_TELE_NACHT = TELESKOP + '.nacht';
  const F_BLICK = BLICK_NAME.map((m) => TELESKOP + '.blick.' + m), F_BLICK_NACHT = F_BLICK.map((f) => f + '.nacht');
  const F_LICHT_AN = NACHTLICHT + '.an', F_LICHT_AUS = NACHTLICHT + '.aus';
  // Nachtlicht-Schein: fünf runde Scheiben (außen → Kern, Pivot Mitte) mit steigendem Alpha übereinander; Mitte
  // leicht links unten (Masse der Mondsichel). In der Mitte zusammen ≈ 0,36 wie der alte Rechteck-Schein.
  const F_SCHEIN = ['aussen', 'weit', 'mitte', 'nah', 'kern'].map((k) => n('schein.' + k));
  const SCHEIN_ALPHA = [0.06, 0.07, 0.08, 0.10, 0.12], SCHEIN_MX = 4.5, SCHEIN_MY = 5.5;
  const F_UE_ZU = stufen(UEBERRASCHUNG + '.zu', 4), F_UE_LEER = UEBERRASCHUNG + '.leer';
  const F_SCHNUPPE = n('schnuppe');
  const F_EULE_WACH = n('eule.wach'), F_EULE_ZU = n('eule.zu'), F_EULE_RUFT = stufen(n('eule.ruft'), 2);
  const F_BLASE_BILD = stufen(n('blase.bild'), 2), F_BLASE_TRAUM = stufen(n('blase.traum'), 3);
  const MOTIV_NAME = ['stern', 'mond', 'schaf', 'katze', 'ball', 'apfel', 'ente', 'buch', 'blume', 'haus', 'herz', 'pferd'];
  const F_MOTIV = MOTIV_NAME.map((m) => n('motiv.' + m));
  const F_STERNCHEN = 'p.' + T_STERN, F_GLUEH = 'p.' + n('gluehwuermchen');
  const F_LESEN = 'pose.' + P_LESEN + '.over', F_PUTZEN = 'pose.' + P_PUTZEN + '.over';
  const F_MUETZE = {}, F_MUETZE_LIEGEN = {};
  for (const k of ['k8', 'k9', 'k10']) {
    F_MUETZE[k] = 'fig.kopf.' + k + '.' + n('schlafmuetze');           // Pivot: Kopfmitte, F.headTop
    F_MUETZE_LIEGEN[k] = F_MUETZE[k] + '.liegen';                       // Pivot: (F.x − 8, F.y − F.hh + 2)
  }
  // Funkelpunkt im Bild ueberraschung.zu.<k> (logisch, Halbpixel) für den Nacht-Funkel über dem Schleier
  const UE_FX = [1.5, 8.5, 8.5, 1], UE_FY = [2.5, 2.5, 7.5, 7.5];
  const funkelStufe = (S) => Math.floor(S.time * 2) % 4;
  const blaetterStufe = (open) => U.clamp(Math.floor((1.6 - open) * 5), 0, 3);
  const blickIndex = (s) => ((s.motiv | 0) % BLICK.length + BLICK.length) % BLICK.length;
  const buchMotiv = (s) => BUCH_BILDER[(s.seite | 0) % BUCH_BILDER.length];

  // ---------------------------------------------------------------------------
  // Hilfen
  const ort = (e) => (e && e.loc ? e.loc : PS.Loc.home);
  const typ = (name) => PS.R.types[name] || null;
  const heute = (S) => PS.Cal.day(S);
  const jetzt = (S) => S.gameTime;
  const istNacht = (S) => PS.Cal.daylight(S) < 0.5;
  const sichtbar = (S, e) => PS.Sim.isVisible(S, ort(e));
  const an = (k) => PS.Settings.get(ID, k) !== false;
  const stufe = (c) => PS.Life.stage(c);
  function tune() { const d = PS.Packs.def(ID); return (d && d.tune) || TUNE; }
  function abends(S) { const h = PS.Cal.time(S).h; return h >= 18 && h < 22; }
  function hashId(s) {
    let h = 0;
    s = String(s);
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
    return h;
  }
  // Größe einer Figur (Lebensphase)
  const groesse = (c) => PS.Sim.metricsOf(c).h;

  // Tags (02 §4.18)
  const hatTag = (o, tag) => !!o && PS.World.hasTag(o, tag);
  const BAUM = {};                // Typname → ist Baum (Zwischenspeicher fürs Zeichnen)
  function istBaum(name) {
    let v = BAUM[name];
    if (v === undefined) v = BAUM[name] = PS.World.hasTag(name, 'baum');
    return v;
  }
  function istLampe(o) {
    const t = typ(o.type);
    return !!(t && t.light === 'room') || hatTag(o, 'lampe') || hatTag(o, 'deckenlampe');
  }
  // Schlafpose (sleep: true, z. B. 'lie' im Bett)
  const liegtPose = (name) => !!PS.Sim.poseDef(name).sleep;
  const schlaeft = (c) => !!c && PS.Sim.isSleeping(c);
  const wach = (c) => !schlaeft(c) && c.mode !== 'held' && c.mode !== 'fall' && c.mode !== 'travel' && c.mode !== 'carried';

  // Rechteck eines Objekts (r aus dem Kern, sonst selbst gerechnet)
  function rechteck(o, r) {
    if (r && typeof r.cx === 'number') return r;
    const q = PS.Loc.of(o).objRect(o);
    q.cx = q.x + q.w / 2;
    return q;
  }
  const raumAt = (L, level, x) => (L ? L.roomAt(level, x) : null);
  function raumVon(L, e) {
    if (!e) return null;
    const t = e.type ? typ(e.type) : null;
    return raumAt(L, e.level, t ? e.x + t.w / 2 : e.x);
  }
  // Nächstes Objekt im eigenen Ort, für das pred gilt (selten: nur in Aktionen)
  function naechstes(S, c, pred) {
    const loc = ort(c), L = PS.Loc.get(loc);
    let best = null, bd = 1e9;
    for (const o of S.objects) {
      if (o.held || ort(o) !== loc || !pred(o)) continue;
      const d = L ? L.distance(c.level, c.x, o.level, o.x) : Math.abs(o.x - c.x);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }

  // ---------------------------------------------------------------------------
  // Daten: packweit S.ext[ID], je Figur c.ext[ID], Laufzeit S._sh (nie gespeichert)
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const z = Number(d.schnuppen);
    const sterne = [];
    if (Array.isArray(d.sterne)) for (const s of d.sterne) if (typeof s === 'string' && STICKER.indexOf(s) >= 0 && sterne.indexOf(s) < 0) sterne.push(s);
    return { schnuppen: isFinite(z) ? U.clamp(Math.floor(z), 0, 1e6) : 0, wunsch: d.wunsch === true, sterne };
  }
  function daten(S) {
    const e = S.ext || (S.ext = {});
    let d = e[ID];
    if (!d || typeof d !== 'object' || !Array.isArray(d.sterne)) d = e[ID] = sanitize(d);
    return d;
  }
  function cpeek(c) {
    const d = c && c.ext && c.ext[ID];
    return d && typeof d === 'object' ? d : null;
  }
  function cdaten(c) {
    const e = c.ext || (c.ext = {});
    let d = e[ID];
    if (!d || typeof d !== 'object' || Array.isArray(d)) d = e[ID] = {};
    return d;
  }
  function rt(S) {
    return S._sh || (S._sh = { schnuppeAt: 0, schnuppe: null, eulT: 0, uhrBis: 0, uhrLoc: null });
  }

  // ---------------------------------------------------------------------------
  // Album (weich): Sticker anmelden und finden
  function album() {
    const al = PS.Packs.api('album');
    return al && typeof al === 'object' ? al : null;
  }
  function stickerBild(name) {
    if (name === 'sternschnuppe') return MOTIV[M_STERN];
    const i = BLICK_NAME.indexOf(name);
    return i >= 0 ? BLICK[i] : MOTIV[M_STERN];
  }
  function stickerFinden(S, name) {
    const d = daten(S);
    if (d.sterne.indexOf(name) < 0) d.sterne.push(name);
    const al = album();
    if (al && typeof al.gefunden === 'function') al.gefunden(S, n('sticker_' + name));
  }

  // ---------------------------------------------------------------------------
  // Blasen (Bilderblase beim Lesen, Traumblase beim Schlafen)
  function blase(x, y, m, fill, rand) {
    const R = A.R;
    R(x + 1, y, 9, 9, rand);
    R(x, y + 1, 11, 7, rand);
    R(x + 1, y + 1, 9, 7, fill);
    malen(MOTIV[m], x + 3, y + 2);
  }
  function bildblase(S, c) {
    const R = A.R;
    const x = Math.round(c.x + 4), y = Math.round(c.y - groesse(c) - 14);
    const alt = 2.2 - (c._sbT - S.time);
    const m = ((c._sb | 0) % MOTIV.length + MOTIV.length) % MOTIV.length;
    if (da(F_BLASE_BILD[1])) {                    // Bild: Pivot = linke obere Ecke der Blase
      if (alt < 0.12) { A.spr(F_BLASE_BILD[0], x, y); return; }
      A.spr(F_BLASE_BILD[1], x, y);
      A.spr(F_MOTIV[m], x + 3, y + 2);
      return;
    }
    R(x - 2, y + 10, 2, 2, C.ink);
    if (alt < 0.12) return;                       // springt auf: erst das Schwänzchen
    blase(x, y, m, C.white, C.ink);
    A.P(x - 1, y + 10, C.white);
  }
  function traumMotiv(c, k) {
    const cd = cpeek(c);
    const tr = cd && Array.isArray(cd.tr) ? cd.tr : null;
    const nt = tr ? tr.length : 0, all = nt + TRAUM_STD.length;
    const j = ((k % all) + all) % all;
    if (j < nt) { const m = tr[j] | 0; return m >= 0 && m < MOTIV.length ? m : M_STERN; }
    return TRAUM_STD[j - nt];
  }
  function traumblase(S, c) {
    const R = A.R;
    const h = hashId(c.id) * 0.37, per = 8;
    const ph = (S.time + h) % per;
    if (ph > 5.6) return;                         // Pause zwischen zwei Träumen
    const x = Math.round(c.x - 2), y = Math.round(c.y - 34);
    if (da(F_BLASE_TRAUM[2])) {                   // Bild: Punkt, zwei Punkte, Wolke (Pivot = Ecke der Wolke)
      const st = ph < 0.25 ? 0 : ph < 0.45 ? 1 : 2;
      A.spr(F_BLASE_TRAUM[st], x, y);
      if (st === 2) A.spr(F_MOTIV[traumMotiv(c, Math.floor((S.time + h) / per) + (hashId(c.id) % 5))], x + 3, y + 2);
      return;
    }
    R(x - 4, y + 14, 2, 2, C.inkSoft);
    if (ph < 0.25) return;
    R(x - 2, y + 10, 3, 3, C.inkSoft); A.P(x - 1, y + 11, TRAUM);
    if (ph < 0.45) return;
    blase(x, y, traumMotiv(c, Math.floor((S.time + h) / per) + (hashId(c.id) % 5)), TRAUM, C.inkSoft);
  }

  // ---------------------------------------------------------------------------
  // Zeichnen der Dinge (Signatur draw(x, y, w, h, s, S, o, night))
  function drawProjektor(x, y, w, h, s, S) {
    const R = A.R, P = A.P;
    x = Math.round(x); y = Math.round(y);
    R(x + 2, y + 9, 6, 1, C.woodDark);            // Fuß
    R(x + 3, y + 8, 4, 1, C.wood);
    R(x + 2, y, 6, 8, C.ink);                     // Kugel mit Umriss
    R(x + 1, y + 1, 8, 6, C.ink);
    R(x + 2, y + 1, 6, 6, KUGEL);
    R(x + 2, y + 1, 3, 1, KUGEL_H); P(x + 2, y + 2, KUGEL_H);
    R(x + 3, y + 6, 5, 1, KUGEL_D); P(x + 7, y + 5, KUGEL_D);
    // Sternlöcher: drehen sich, wenn er an ist (1,5 Bilder/s)
    const f = s.on ? Math.floor(S.time * 1.5) % 6 : 0;
    const col = s.on ? LICHT : KUGEL_D;
    for (let i = 0; i < LOCH_Y.length; i++) P(x + 2 + ((LOCH_X[i] + f) % 6), y + LOCH_Y[i], col);
    if (s.on) P(x + 4, y - 1, LICHT);             // kleiner Lichtpunkt oben
  }

  function drawNachttisch(x, y, w, h, s) {
    const R = A.R, P = A.P;
    x = Math.round(x); y = Math.round(y);
    A.box(x, y + 3, 10, 7, C.wood);               // Schränkchen
    R(x + 1, y + 4, 8, 1, C.woodLight);
    R(x + 1, y + 6, 8, 1, C.woodDark);
    R(x + 4, y + 7, 2, 1, C.yellow);              // Knauf
    if (s.open > 0) {
      // aufgeschlagenes Bilderbuch, die Seite blättert
      R(x + 1, y + 2, 8, 1, C.red);
      R(x + 1, y + 1, 8, 1, C.white);
      P(x + 5, y + 1, C.inkSoft);
      const k = Math.min(3, Math.floor((1.6 - s.open) * 5));
      P(x + 8 - k, y, C.white);
      blase(x - 1, y - 13, BUCH_BILDER[(s.seite | 0) % BUCH_BILDER.length], C.white, C.ink);
      R(x + 3, y - 4, 2, 2, C.ink);
    } else {
      R(x + 2, y + 1, 6, 2, C.red);               // Buch zu
      R(x + 2, y + 1, 6, 1, BUCH_H);
      P(x + 7, y + 2, C.white);
    }
  }

  function drawSpieluhr(x, y, w, h, s, S) {
    const R = A.R, P = A.P;
    x = Math.round(x); y = Math.round(y);
    const spielt = s.bis > S.time;
    R(x - 1, y + 8, 12, 1, C.wood);               // Wandbrett
    R(x - 1, y + 9, 12, 1, C.woodDark);
    A.box(x + 1, y + 4, 8, 4, UHR);               // Kästchen
    R(x + 2, y + 5, 6, 1, C.yellow);
    P(x + 9, y + 5, C.greyDark);                  // Kurbel
    if (spielt && Math.floor(S.time * 2) % 2) P(x + 9, y + 6, C.greyDark);
    // Figürchen dreht sich
    const f = spielt ? Math.floor(S.time * 3) % 4 : 0;
    P(x + 5, y, HAUT);
    R(x + 4, y + 1, 2, 2, C.purple);
    R(x + 3, y + 3, 4, 1, C.pink);
    P(f < 2 ? x + 3 : x + 6, y + 1, HAUT);        // Arm wechselt die Seite
    P(x + 3 + f, y + 3, C.white);                 // Rock glänzt reihum
  }

  function ausschnitt(x, y, m, night) {
    const R = A.R, P = A.P;
    R(x + 3, y, 10, 14, C.ink);
    R(x + 1, y + 2, 14, 10, C.ink);
    R(x, y + 4, 16, 6, C.ink);
    const bg = night ? HIMMEL_NACHT : HIMMEL_TAG;
    R(x + 4, y + 1, 8, 12, bg);
    R(x + 2, y + 3, 12, 8, bg);
    R(x + 1, y + 5, 14, 4, bg);
    if (night) { P(x + 3, y + 5, C.white); P(x + 12, y + 4, LICHT); P(x + 11, y + 10, C.white); }
    malen(BLICK[m], x + 5, y + 4);
  }

  function drawTeleskop(x, y, w, h, s, S, o, night) {
    const R = A.R, P = A.P;
    x = Math.round(x); y = Math.round(y);
    // Dreibein (dünn, ohne Umriss)
    R(x + 6, y + 12, 1, 4, C.woodDark); R(x + 5, y + 16, 1, 4, C.woodDark);
    R(x + 8, y + 12, 1, 8, C.woodDark);
    R(x + 10, y + 12, 1, 4, C.woodDark); R(x + 11, y + 16, 1, 4, C.woodDark);
    A.box(x + 5, y + 11, 4, 3, C.greyDark);
    // ein Messingrohr schräg vom Okular (unten links) zum Objektiv (oben rechts): erst der Umriss, dann die Füllung
    for (let k = 0; k < 4; k++) R(x + k * 3, y + 9 - k * 2, 5, 5, C.ink);
    for (let k = 0; k < 4; k++) {
      const rx = x + 1 + k * 3, ry = y + 10 - k * 2;
      R(rx, ry, 3, 3, MESSING);
      R(rx, ry, 3, 1, MESSING_H);
      R(rx, ry + 2, 3, 1, MESSING_D);
    }
    R(x + 12, y + 4, 1, 3, night ? C.glassNight : C.glass);   // Linse
    if (night) P(x + 12, y + 4, C.white);
    R(x + 1, y + 10, 1, 3, C.greyDark);           // Okular
    if (s.zeig > S.time) ausschnitt(x - 1, y - 16, ((s.motiv | 0) % BLICK.length + BLICK.length) % BLICK.length, night);
  }

  function drawNachtlicht(x, y, w, h, s) {
    malen(s.on ? MOND_AN : MOND_DUNKEL, Math.round(x), Math.round(y));
  }

  function drawUeberraschung(x, y, w, h, s, S) {
    const R = A.R, P = A.P;
    x = Math.round(x); y = Math.round(y);
    if (s.leer) {
      A.box(x, y + 4, 10, 5, PAKET);             // offen und leer, Deckel daneben
      R(x + 1, y + 5, 8, 1, PAKET_D);
      R(x + 4, y + 4, 2, 5, C.pink);
      R(x + 6, y + 2, 4, 1, PAKET_H);
      P(x + 3, y + 7, C.yellow);
      return;
    }
    A.box(x, y + 3, 10, 6, PAKET);
    R(x + 1, y + 4, 8, 1, PAKET_H);
    P(x + 2, y + 6, C.yellow); P(x + 7, y + 5, C.yellow); P(x + 8, y + 7, C.yellow);
    R(x + 4, y + 3, 2, 6, C.pink);                // Band
    R(x + 2, y, 2, 2, C.pink); R(x + 6, y, 2, 2, C.pink);   // Schleife
    R(x + 4, y + 1, 2, 2, C.pink);
    const k = Math.floor(S.time * 2) % 4;
    P(x + FUNKEL_X[k], y + FUNKEL_Y[k], C.white);
  }

  // HD (plan/04 §5.4): Bild je Zustand (sprite(o, S, night) → Frame-Name), Bewegtes danach im overlay.
  // Die draw-Funktionen oben bleiben bis H3 als Rückfall (Bild fehlt oder Seite noch nicht dekodiert).
  function spriteProjektor(o, S) { return o.state.on ? anim(F_PROJ_AN, S.time) : F_PROJ_AUS; }
  function spriteNachttisch(o) { const s = o.state; return s.open > 0 ? F_TISCH_OFFEN[blaetterStufe(s.open)] : F_TISCH_ZU; }
  function spriteSpieluhr(o, S) { return o.state.bis > S.time ? anim(F_UHR_AN, S.time) : F_UHR_AUS; }
  function spriteTeleskop(o, S, night) { return night ? F_TELE_NACHT : F_TELE; }
  function spriteNachtlicht(o) { return o.state.on ? F_LICHT_AN : F_LICHT_AUS; }
  function spriteUeberraschung(o, S) { return o.state.leer ? F_UE_LEER : F_UE_ZU[funkelStufe(S)]; }

  // Bilderblase über dem aufgeschlagenen Buch (x, y = Ecke des Nachttischs, Halbpixel beim Wackeln)
  function overlayNachttisch(x, y, w, h, s) {
    if (!(s.open > 0)) return;
    const bx = x - 1, by = y - 13, m = buchMotiv(s);
    if (da(F_BLASE_BILD[1])) {
      A.spr(F_BLASE_BILD[1], bx, by);
      A.spr(F_MOTIV[m], bx + 3, by + 2);
      return;
    }
    x = Math.round(x); y = Math.round(y);
    blase(x - 1, y - 13, m, C.white, C.ink);
    A.R(x + 3, y - 4, 2, 2, C.ink);
  }
  // Himmelsausschnitt über dem Teleskop, solange s.zeig läuft (unten links bei x − 1, y − 2)
  function overlayTeleskop(x, y, w, h, s, S, o, night) {
    if (!(s.zeig > S.time)) return;
    const m = blickIndex(s), f = night ? F_BLICK_NACHT[m] : F_BLICK[m];
    if (da(f)) A.spr(f, x - 1, y - 2);
    else ausschnitt(Math.round(x) - 1, Math.round(y) - 16, m, night);
  }

  // ---------------------------------------------------------------------------
  // Antippen und Wirkungen
  function projektorTippen(S, o, r) {
    const s = o.state;
    s.on = !s.on;
    s.seit = S.time;
    const q = rechteck(o, r);
    PS.Sim.sfx('lamp', { pitch: s.on ? 1.25 : 0.9, volume: 0.6, at: o });
    if (s.on) {
      PS.Sim.sfx('sparkle', { at: o });
      PS.Sim.puff(S, ort(o), T_STERN, q.cx, q.y, 6, { spread: 5, vy: -24, life: 1.4, color: LICHT });
    }
    PS.emit(n('sterne'), { S, o, an: !!s.on });
  }

  function seiteBlaettern(S, o, r) {
    const s = o.state;
    s.open = 1.6;
    s.seite = ((s.seite | 0) + 1) % BUCH_BILDER.length;
    const q = rechteck(o, r);
    PS.Sim.sfx(K_SEITE, { at: o });
    PS.Sim.puff(S, ort(o), 'sparkle', q.cx, q.y - 8, 2, { spread: 4 });
  }

  function spieluhrSpielen(S, o, lange) {
    const s = o.state;
    const neu = !(s.bis > S.time - 0.4);
    s.bis = Math.max(s.bis > S.time ? s.bis : 0, S.time + (lange ? 8 : 2.8));
    s.naechst = S.time + 2.6;
    const r = rt(S);
    r.uhrBis = Math.max(r.uhrBis || 0, s.bis);
    r.uhrLoc = ort(o);
    if (!sichtbar(S, o)) return;
    PS.Sim.sfx(neu ? K_LIED : 'tap', { pitch: LIED_TON[(s.lied | 0) % LIED_TON.length], volume: 0.9, at: o });
    const q = rechteck(o);
    PS.Sim.puff(S, ort(o), 'note', q.cx, q.y - 2, 2, { vy: -16, spread: 4, life: 1.6 });
  }
  function spieluhrTippen(S, o) {
    const s = o.state;
    if (!(s.bis > S.time)) s.lied = ((s.lied | 0) + 1) % LIED_TON.length;
    spieluhrSpielen(S, o, false);
    PS.emit(n('spieluhr'), { S, o });
  }

  function teleskopBlick(S, o, leise) {
    if (!o || !o.state) return;
    const s = o.state;
    s.motiv = ((s.motiv | 0) + 1) % BLICK.length;
    s.zeig = S.time + 3;
    if (!sichtbar(S, o)) return;
    const q = rechteck(o);
    PS.Sim.sfx('sparkle', { pitch: 0.85 + s.motiv * 0.08, volume: leise ? 0.35 : 0.7, at: o });
    PS.Sim.puff(S, ort(o), T_STERN, q.x + q.w - 2, q.y - 2, leise ? 1 : 3, { spread: 4, vy: -18, life: 1.2 });
  }
  function teleskopTippen(S, o) {
    teleskopBlick(S, o, false);
    if (istNacht(S) && o.state.motiv >= 2) stickerFinden(S, BLICK_NAME[o.state.motiv]);
  }

  function nachtlichtTippen(S, o, r) {
    const s = o.state;
    s.on = !s.on;
    s.seit = S.time;
    PS.Sim.sfx('lamp', { pitch: 1.4, volume: 0.5, at: o });
    if (s.on) {
      const q = rechteck(o, r);
      PS.Sim.puff(S, ort(o), T_STERN, q.cx, q.y + 2, 3, { spread: 6, vy: -10, life: 1.2, color: LICHT });
    }
  }

  // Überraschung auspacken (Antippen oder Figur). Leer noch einmal antippen: funkelnd weg.
  function oeffnen(S, o, c) {
    const s = o.state;
    const q = rechteck(o);
    if (s.leer) {
      if (c) return false;
      if (PS.World.removeObject(S, o.id)) {
        PS.Sim.puff(S, ort(o), 'sparkle', q.cx, q.y + 4, 8, { spread: 6 });
        PS.Sim.sfx('sparkle', { at: o });
      } else {
        s.wiggle = 1;
        PS.Sim.sfx('tap', { at: o });
      }
      return false;
    }
    s.leer = true;
    s.open = 1.6;
    if (sichtbar(S, o)) {
      PS.Sim.sfx('pop', { at: o });
      PS.Sim.sfx('sparkle', { pitch: 1.2, at: o });
      PS.Sim.puff(S, ort(o), T_STERN, q.cx, q.y, 10, { spread: 6, vy: -36, life: 1.8, color: LICHT });
      PS.Sim.puff(S, ort(o), 'star', q.cx, q.y - 4, 3, { spread: 5, vy: -20 });
    }
    PS.Wallet.earn(S, tune().muenzen, { at: o, why: UEBERRASCHUNG });
    stickerFinden(S, 'sternschnuppe');
    for (const x of S.chars) {
      if (ort(x) !== ort(o) || !wach(x)) continue;
      const nah = x.level === o.level && Math.abs(x.x - o.x) < 90;
      if (x === c || nah) {
        PS.Feelings.cause(S, x, 'aufgeregt', { staerke: x === c ? 3 : 2, quelle: ID });
        if (sichtbar(S, x)) PS.Sim.say(x, 'excited', 2);
      }
    }
    PS.emit(n('ueberraschung'), { S, o, c: c || null });
    return true;
  }

  // ---------------------------------------------------------------------------
  // Schlafanzug und Mütze
  function pyjamaIndex() {
    const list = PS.Sim.outfits();
    for (let i = 0; i < list.length; i++) if (list[i] && list[i].style === 'pyjama') return i;
    return -1;
  }
  const traegtMuetze = (c) => !!(c && c.ext && c.ext[ID] && c.ext[ID].muetze === true);
  function funkelnAn(S, c, farbe) {
    if (!sichtbar(S, c)) return;
    PS.Sim.puff(S, ort(c), 'sparkle', c.x, c.y - 14, 8, { spread: 7, color: farbe });
    PS.Sim.sfx('wardrobe', { volume: 0.7, at: c });
  }
  function schlafanzugAn(S, c) {
    const cd = cdaten(c);
    if (cd.muetze === true) return false;
    const pj = pyjamaIndex();
    if (pj >= 0 && c.look && typeof c.look.outfit === 'number' && c.look.outfit !== pj) {
      cd.tagOutfit = c.look.outfit;
      c.look.outfit = pj;
    } else cd.tagOutfit = null;
    cd.muetze = true;
    funkelnAn(S, c, MUETZE);
    return true;
  }
  function schlafanzugAus(S, c) {
    const cd = cpeek(c);
    if (!cd || cd.muetze !== true) return false;
    cd.muetze = false;
    const pj = pyjamaIndex();
    if (typeof cd.tagOutfit === 'number' && c.look && c.look.outfit === pj && pj >= 0) c.look.outfit = cd.tagOutfit;
    cd.tagOutfit = null;
    funkelnAn(S, c, C.yellow);
    return true;
  }
  // HD: fig.kopf.<k>.sternenhimmel:schlafmuetze (Pivot Kopfmitte/F.headTop, wie die Kopf-Frames in hd/figuren);
  // liegend .liegen (Pivot auf (F.x − 8, F.y − F.hh + 2), nur über draw, weil der Kopf dort nicht an F.headTop liegt)
  const KLASSE = { 8: 'k8', 9: 'k9', 10: 'k10' };
  const kopfKlasse = (F) => F.k || KLASSE[F.hw];
  function spriteMuetze(c, S, F) {
    return liegtPose(F.pose) ? null : F_MUETZE[kopfKlasse(F)] || null;
  }
  function drawMuetze(S, c, F) {
    const R = A.R, P = A.P;
    const k = kopfKlasse(F);
    if (liegtPose(F.pose)) {
      if (F_MUETZE_LIEGEN[k] && da(F_MUETZE_LIEGEN[k])) { A.spr(F_MUETZE_LIEGEN[k], F.x - 8, F.y - F.hh + 2); return; }
    } else if (F_MUETZE[k] && da(F_MUETZE[k])) {
      A.spr(F_MUETZE[k], F.x - Math.floor(F.hw / 2) + F.hw / 2, F.headTop);
      return;
    }
    if (liegtPose(F.pose)) {                      // Kopf liegt auf dem Kissen (wie die Schlafpose)
      const hx = F.x - 8, hy = F.y - F.hh + 2;
      R(hx - 3, hy + 1, 4, Math.max(2, F.hh - 3), MUETZE);
      R(hx - 3, hy + 1, 1, Math.max(2, F.hh - 3), MUETZE_D);
      P(hx - 4, hy + 2, C.white);
      return;
    }
    const hw = F.hw, hx = F.x - Math.floor(hw / 2), top = F.headTop;
    R(hx, top - 1, hw, 2, MUETZE);                // Rand über der Stirn
    R(hx + 1, top - 3, hw - 3, 2, MUETZE);
    R(hx + hw - 3, top - 4, 3, 1, MUETZE_D);      // Zipfel hängt zur Seite
    P(hx + hw, top - 3, C.white);                 // Bommel
    P(hx + 2, top - 2, LICHT);                    // Sternchen
  }

  // ---------------------------------------------------------------------------
  // Gute Nacht: Licht aus im Zimmer, Projektor und Nachtlicht an, Spieluhr spielt
  function gutenacht(S, c) {
    const loc = ort(c), L = PS.Loc.get(loc);
    const bett = naechstes(S, c, (o) => hatTag(o, 'kinderbett')) || naechstes(S, c, (o) => hatTag(o, 'bett'));
    const raum = raumVon(L, bett || c);
    let licht = false, projektor = null;
    for (const o of S.objects) {
      if (o.held || ort(o) !== loc) continue;
      const rr = raumVon(L, o);
      if (raum ? !rr || rr.id !== raum.id : o.level !== c.level || Math.abs(o.x - c.x) > 60) continue;
      if (o.type === PROJEKTOR) { if (!o.state.on) { o.state.on = true; o.state.seit = S.time; } projektor = o; }
      else if (o.type === NACHTLICHT) { if (!o.state.on) { o.state.on = true; o.state.seit = S.time; } }
      else if (o.type === SPIELUHR) spieluhrSpielen(S, o, true);
      else if (o.state.on && istLampe(o)) { o.state.on = false; licht = true; }
    }
    if (sichtbar(S, c)) {
      if (licht) PS.Sim.sfx('lamp', { pitch: 0.9, at: c });
      if (projektor) {
        const q = rechteck(projektor);
        PS.Sim.puff(S, loc, T_STERN, q.cx, q.y, 6, { spread: 5, vy: -24, life: 1.4, color: LICHT });
        PS.Sim.sfx('sparkle', { volume: 0.6, at: projektor });
      }
    }
    PS.emit(n('gutenacht'), { S, c });
    return true;
  }

  // ---------------------------------------------------------------------------
  // Abendritual (Kette über walkTo/busy; geht ein Schritt nicht, wirkt er sofort und es geht weiter)
  const NAECHSTER = { zaehne: 'schlafanzug', schlafanzug: 'buch', buch: 'umarmen', umarmen: 'licht' };

  function zaehneFertig(S, c) {
    cdaten(c).zaehne = heute(S);
    if (sichtbar(S, c)) PS.Sim.puff(S, ort(c), 'bubble', c.x + 2, c.y - groesse(c) + 4, 4, { spread: 3, vy: -10 });
  }
  function buchFertig(S, c) {
    const cd = cdaten(c);
    cd.geschichte = heute(S);
    c._shLesen = 0;
    PS.Feelings.cause(S, c, 'zufrieden', { staerke: 2, quelle: ID });
  }
  function umarmung(S, c) {
    let a = null, bd = 1e9;
    for (const x of S.chars) {
      if (x === c || ort(x) !== ort(c) || x.level !== c.level || !wach(x) || GROSSE.indexOf(stufe(x)) < 0) continue;
      const d = Math.abs(x.x - c.x);
      if (d < 140 && d < bd) { bd = d; a = x; }
    }
    if (!a) return false;
    c.dir = a.x < c.x ? -1 : 1;
    PS.Life.bump(S, a, c, 2);
    PS.Feelings.cause(S, c, 'gluecklich', { staerke: 2, quelle: ID });
    if (sichtbar(S, c)) {
      PS.Sim.puff(S, ort(c), 'heart', c.x, c.y - groesse(c) - 4, 2, { vy: -14, spread: 3 });
      PS.Sim.puff(S, ort(a), 'heart', a.x, a.y - groesse(a) - 4, 1, { vy: -14 });
      PS.Sim.say(a, 'happy', 2);
    }
    return true;
  }
  // obj: fx der Pose läuft im busy nur an einem Objekt (Schaum am Waschbecken)
  function ritualBusy(S, c, schritt, dur, pose, obj) {
    return PS.Sim.busy(S, c, { dur, pose, action: A_RITUAL, data: obj ? { schritt, obj } : { schritt } });
  }
  // Wirkung eines Schritts (nach busy oder sofort)
  function ritualWirkung(S, c, schritt) {
    if (schritt === 'zaehne') zaehneFertig(S, c);
    else if (schritt === 'schlafanzug') schlafanzugAn(S, c);
    else if (schritt === 'buch') buchFertig(S, c);
  }
  // Schritt beginnen; true = die Figur ist damit beschäftigt oder fertig
  function ritualWeiter(S, c, schritt) {
    const cd = cdaten(c), tag = heute(S);
    if (schritt === 'zaehne') {
      if (cd.zaehne === tag) return ritualWeiter(S, c, 'schlafanzug');
      const o = naechstes(S, c, (x) => hatTag(x, 'waschbecken'));
      if (o && PS.Sim.walkTo(S, c, o, { action: A_RITUAL, schritt, obj: o.id })) return true;
      if (ritualBusy(S, c, schritt, 3.5, P_PUTZEN)) return true;
    } else if (schritt === 'schlafanzug') {
      if (cd.muetze === true) return ritualWeiter(S, c, 'buch');
      if (ritualBusy(S, c, schritt, 1.4, P_UMZIEHEN)) return true;
    } else if (schritt === 'buch') {
      if (cd.geschichte === tag) return ritualWeiter(S, c, 'umarmen');
      const L = PS.Loc.get(ort(c));
      const bett = naechstes(S, c, (x) => hatTag(x, 'kinderbett')) || naechstes(S, c, (x) => hatTag(x, 'bett'));
      const raum = raumVon(L, bett);
      const tisch = raum ? naechstes(S, c, (x) => x.type === NACHTTISCH && (raumVon(L, x) || {}).id === raum.id) : null;
      const ziel = tisch || bett;
      if (ziel && PS.Sim.walkTo(S, c, ziel, { action: A_RITUAL, schritt })) return true;
      c._shLesen = S.time + 5;
      if (ritualBusy(S, c, schritt, 5, P_LESEN)) return true;
    } else if (schritt === 'umarmen') {
      if (umarmung(S, c) && ritualBusy(S, c, schritt, 1.2, P_DRUECKEN)) return true;
    } else if (schritt === 'licht') {
      gutenacht(S, c);
      PS.Sim.Autonomy.runAction(S, c, 'kern:schlafen', null, { fromUser: false });
      return true;
    } else return false;
    ritualWirkung(S, c, schritt);
    return ritualWeiter(S, c, NAECHSTER[schritt]);
  }

  // ---------------------------------------------------------------------------
  // Vorlesen (Großer → Kind)
  function vorlesenStart(S, a, b) {
    if (b) a.dir = b.x < a.x ? -1 : 1;
    a._shLesen = S.time + 7.5;
    if (!PS.Sim.busy(S, a, { dur: 7, pose: P_LESEN, action: A_VORLESEN, data: { zu: b ? b.id : null } })) {
      vorlesenEnde(S, a, b);
      return true;
    }
    PS.Sim.say(a, 'happy', 2);
    if (b && b.mode === 'idle') {
      b.dir = -a.dir;
      PS.Sim.busy(S, b, { dur: 7, pose: P_LAUSCHEN, action: A_ZUHOEREN, data: { von: a.id } });
    }
    return true;
  }
  function vorlesenEnde(S, a, b) {
    a._shLesen = 0;
    if (!b) return;
    cdaten(b).geschichte = heute(S);
    PS.Life.bump(S, a, b, 3);
    PS.Feelings.cause(S, b, 'zufrieden', { staerke: 2, quelle: ID });
    PS.Feelings.cause(S, a, 'zufrieden', { staerke: 1, quelle: ID });
    if (sichtbar(S, b)) {
      PS.Sim.say(b, 'happy', 2);
      PS.Sim.puff(S, ort(b), 'heart', b.x, b.y - groesse(b) - 4, 2, { vy: -14, spread: 4 });
    }
  }
  // Neue Bilderblase über einer lesenden Figur
  function neueBilderblase(S, c) {
    c._sb = ((c._sb | 0) + U.randi(1, 4)) % MOTIV.length;
    c._sbT = S.time + 2.2;
    if (sichtbar(S, c)) PS.Sim.sfx(K_SEITE, { volume: 0.35, at: c });
  }

  // ---------------------------------------------------------------------------
  // Sternschnuppe und Überraschung
  function schnuppe(S) {
    const r = rt(S);
    r.schnuppe = { t0: S.time, fx: U.rand(0.35, 0.85), fy: U.rand(6, 30) };
    const d = daten(S);
    d.schnuppen = Math.min(1e6, (d.schnuppen | 0) + 1);
    d.wunsch = true;
    // zu hören nur, wo jemand zuschaut und es einen Himmel gibt (dort zeichnet hookSchnuppe sie)
    const v = PS.UI ? PS.UI.loc() : PS.Loc.home, L = PS.Loc.get(v);
    if (L && L.sky !== false) PS.Sim.sfx(K_SCHNUPPE, { volume: 0.8, at: v });
    for (const c of S.chars) {
      if (!wach(c) || !sichtbar(S, c)) continue;
      PS.Feelings.cause(S, c, 'aufgeregt', { staerke: 1, quelle: ID });
      if (U.chance(0.5)) PS.Sim.say(c, 'excited', 2);
    }
    PS.emit(n('schnuppe'), { S });
    return true;
  }
  // Morgens: Überraschung im Haus ablegen (neben ein Kinderbett, sonst irgendwo frei im Haus)
  function ueberraschungAblegen(S) {
    for (const o of S.objects) if (o.type === UEBERRASCHUNG && !o.state.leer) return true;   // liegt schon eine da
    const loc = PS.Loc.home, L = PS.Loc.get(loc), t = typ(UEBERRASCHUNG);
    if (!L || !t) return false;
    // ganz in einem Zimmer (nicht über einer Wand), nicht vor einer Tür (Hotspot), Boden frei
    const frei = (level, x) => {
      const walk = L.levels[level].walk, r = raumAt(L, level, x + 1);
      if (x < walk[0] || x + t.w > walk[1] || !r || r !== raumAt(L, level, x + t.w - 2)) return false;
      for (const h of L.hotspots || []) if (h.level === level && x < h.x1 && x + t.w > h.x0) return false;
      return PS.World.isFree(loc, level, x, t.w, S);
    };
    let ziel = null;
    for (const tag of ['kinderbett', 'bett']) {
      for (const o of S.objects) {
        if (ziel || o.held || ort(o) !== loc || !hatTag(o, tag)) continue;
        const bt = typ(o.type);
        if (frei(o.level, o.x + bt.w + 1)) ziel = { level: o.level, x: o.x + bt.w + 1 };
        else if (frei(o.level, o.x - t.w - 1)) ziel = { level: o.level, x: o.x - t.w - 1 };
      }
    }
    for (let level = L.levels.length - 1; level >= 0 && !ziel; level--) {
      const walk = L.levels[level].walk;
      for (let x = walk[0]; x + t.w <= walk[1] && !ziel; x += 6) if (frei(level, x)) ziel = { level, x };
    }
    if (!ziel) return false;
    const o = PS.World.addObject(S, { type: UEBERRASCHUNG, loc, level: ziel.level, x: ziel.x });
    if (!o) return false;
    if (PS.Sim.isVisible(S, loc)) {
      const q = rechteck(o);
      PS.Sim.puff(S, loc, 'sparkle', q.cx, q.y, 8, { spread: 6 });
      PS.Sim.sfx('sparkle', { at: o });
    }
    return true;
  }

  function euleRuft(S, at) {
    rt(S).eulT = S.time + 1.4;
    PS.Sim.sfx(K_EULE, { volume: 0.7, at });
  }

  // Traummotive vom Tag merken (höchstens 3, jüngstes zuerst)
  function merke(c, m) {
    const cd = cdaten(c);
    let tr = Array.isArray(cd.tr) ? cd.tr.filter((x) => Number.isInteger(x) && x >= 0 && x < MOTIV.length && x !== m) : [];
    tr.unshift(m);
    if (tr.length > 3) tr = tr.slice(0, 3);
    cd.tr = tr;
  }
  function motivFuer(o) {
    if (o.type === TELESKOP) return M_MOND;
    if (o.type === NACHTTISCH) return M_BUCH;
    if (hatTag(o, 'wanne')) return M_ENTE;
    if (hatTag(o, 'schaukelpferd')) return M_PFERD;
    if (hatTag(o, 'spielzeug')) return M_BALL;
    if (hatTag(o, 'essen')) return M_APFEL;
    if (hatTag(o, 'blumen') || hatTag(o, 'pflanze')) return M_BLUME;
    if (hatTag(o, 'musik')) return M_HERZ;
    return -1;
  }

  // ---------------------------------------------------------------------------
  // Render-Hooks (heiße Pfade: keine Listen, keine Closures, globalAlpha zurück auf 1)
  function objY(L, o, t) { return L.floorY(o.level) - (t.wall || 0) - t.h; }
  function einblenden(S, s) { return typeof s.seit === 'number' && s.seit <= S.time ? Math.min(1, (S.time - s.seit) / 0.6) : 1; }

  // Sternschnuppe am Himmel (hinter dem Haus)
  function hookSchnuppe(Ax, S, view) {
    const r = S._sh;
    if (!r || !r.schnuppe) return;
    const sp = r.schnuppe, t = S.time - sp.t0;
    if (!(t >= 0 && t <= SCHNUPPE_DAUER)) return;
    if (view.L.sky === false) return;
    const g = A.g(), R = A.R;
    const k = t / SCHNUPPE_DAUER;
    const fx = view.camX + sp.fx * view.viewW - k * 80, fy = sp.fy + k * 34;
    g.globalAlpha = U.clamp(Math.min(t * 5, (SCHNUPPE_DAUER - t) * 3), 0, 1);
    if (da(F_SCHNUPPE)) {                         // Bild (Pivot = Kopf), gleitet auf Halbpixeln
      A.spr(F_SCHNUPPE, fx, fy);
      g.globalAlpha = 1;
      return;
    }
    const x = Math.round(fx), y = Math.round(fy);
    for (let i = 1; i <= 5; i++) R(x + i * 2, y - i, 2, 1, i < 3 ? LICHT : SCHWEIF);
    R(x - 1, y, 3, 1, C.white);
    R(x, y - 1, 1, 3, C.white);
    g.globalAlpha = 1;
  }

  // Eule auf dem Baum (unter der Nacht: Augen hell, aber nie leuchtend)
  function zeichneEule(x, y, S, dl) {
    const R = A.R, P = A.P;
    const r = S._sh, ruft = !!(r && r.eulT > S.time);
    if (ruft) y -= Math.floor(S.time * 4) % 2;
    const zu = dl > 0.45 || Math.floor(S.time * 4) % 19 === 0;
    const f = ruft ? F_EULE_RUFT[Math.floor(S.time * 6) % 2] : zu ? F_EULE_ZU : F_EULE_WACH;
    if (da(f)) { A.spr(f, x + 3, y + 9); return; }        // Bild: Pivot = (x + 3, y + 9), Wippen bleibt Code
    P(x + 1, y, EULE_D); P(x + 5, y, EULE_D);              // Federohren
    R(x + 1, y + 1, 5, 7, C.ink);
    R(x, y + 2, 7, 5, C.ink);
    R(x + 1, y + 2, 5, 5, EULE);
    R(x + 2, y + 5, 3, 2, EULE_H);                          // Bauch
    if (zu) { R(x + 1, y + 3, 2, 1, EULE_D); R(x + 4, y + 3, 2, 1, EULE_D); } else {
      R(x + 1, y + 2, 2, 2, EULE_AUGE); R(x + 4, y + 2, 2, 2, EULE_AUGE);
      P(x + 2, y + 3, C.ink); P(x + 4, y + 3, C.ink);
    }
    P(x + 3, y + 4, C.orange);                              // Schnabel
    if (ruft) {
      P(x + 3, y + 5, C.orange);
      if (Math.floor(S.time * 6) % 2) { R(x - 1, y + 3, 1, 3, EULE); R(x + 7, y + 3, 1, 3, EULE); }
    }
    P(x + 2, y + 8, C.orange); P(x + 4, y + 8, C.orange);  // Füße
  }
  function hookEule(Ax, S, view) {
    const dl = view.dl;
    if (dl > 0.6 || !an('draussen')) return;
    const loc = view.loc, L = view.L;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.held || ort(o) !== loc || !istBaum(o.type)) continue;
      const t = typ(o.type);
      const top = objY(L, o, t);
      if (t.w === 40 && t.h === 76) zeichneEule(o.x + 22, top + 36, S, dl);   // Ast des Grundhaus-Baums
      else zeichneEule(o.x + Math.round(t.w / 2), top + Math.round(t.h * 0.45), S, dl);
      return;
    }
  }

  // Sternenhimmel im Zimmer (Projektor), Nachtlicht-Schein, Glühwürmchen
  function projizieren(S, L, o, dark, g) {
    const R = A.R, P = A.P;
    const cx = o.x + 5, boden = L.floorY(o.level);
    const raum = raumAt(L, o.level, cx);
    let x0, x1, y0, y1;
    if (raum) {
      x0 = raum.x0; x1 = raum.x1;
      y0 = raum.y0;
      y1 = boden - 8;
    } else { x0 = cx - 44; x1 = cx + 44; y0 = boden - 72; y1 = boden - 16; }
    const rw = Math.round(x1 - x0), rh = Math.round(y1 - y0 - 4);
    if (!(rw > 8 && rh > 8)) return;
    const off = Math.floor(S.time * 3);
    g.globalAlpha = (0.22 + 0.68 * dark) * einblenden(S, o.state);
    for (let i = 0; i < 16; i++) {
      const sx = x0 + (((i * 29 + 11 + off) % rw) + rw) % rw;
      const sy = y0 + 2 + ((i * 17 + (i % 3) * 5) % rh);
      const col = STERN_FARBEN[i & 3];
      if (i % 4 === 0) { R(sx - 1, sy, 3, 1, col); R(sx, sy - 1, 1, 3, col); } else P(sx, sy, col);
    }
    g.globalAlpha = 1;
  }
  function nachtlichtGlanz(S, L, o, dark, g) {
    const R = A.R;
    const t = typ(NACHTLICHT), x = o.x, y = objY(L, o, t);
    const k = dark * einblenden(S, o.state);
    if (da(F_SCHEIN[0])) {                       // runder, weicher Schein: Scheiben übereinander, Mitte heller
      const cx = x + SCHEIN_MX, cy = y + SCHEIN_MY;
      for (let i = 0; i < F_SCHEIN.length; i++) {
        g.globalAlpha = SCHEIN_ALPHA[i] * k;
        A.spr(F_SCHEIN[i], cx, cy);
      }
    } else {
      g.globalAlpha = 0.12 * k;
      R(x - 6, y - 3, 22, 16, C.lightWarm);
      R(x - 3, y - 6, 16, 22, C.lightWarm);
      g.globalAlpha = 0.18 * k;
      R(x - 2, y - 1, 14, 12, C.lightWarm);
    }
    g.globalAlpha = 1;
    if (da(F_LICHT_AN)) A.spr(F_LICHT_AN, x, y + t.h);   // Mond leuchtet über dem Nacht-Schleier
    else malen(MOND_AN, x, y);
  }
  function gluehwuermchen(S, L, view, dark, g) {
    if (!an('draussen') || PS.Cal.season(S) === 'winter') return;
    const w = PS.Env.weather(S);
    if (w === 'regen' || w === 'schnee') return;
    const R = A.R, P = A.P, breite = L.width;
    const hd = da(F_GLUEH);                                   // Bild: Punkt mit Schein, schwebt auf Halbpixeln
    // je 18 px ein Platz über die ganze Breite; im Haus (nicht draußen) bleibt er leer
    const i0 = Math.max(0, Math.floor((view.camX - 12) / 18)), i1 = Math.min(Math.ceil(breite / 18), Math.ceil((view.camX + view.viewW + 12) / 18));
    for (let i = i0; i < i1; i++) {
      const b = Math.sin(S.time * 1.1 + i * 2.7);            // langsames An und Aus (≈ 0,2 Hz)
      if (b <= -0.45) continue;
      const k = (b + 0.45) / 1.45;
      const fx = i * 18 + 9 + Math.sin(S.time * 0.45 + i * 1.9) * 7;
      const x = Math.round(fx);
      const boden = L.ground(x);
      const fy = boden - 8 - ((i * 13) % 26) + Math.sin(S.time * 0.7 + i * 2.3) * 4;
      const y = Math.round(fy);
      if (!L.isOutdoor(x, y)) continue;
      g.globalAlpha = 0.35 * dark * k;
      if (hd) A.R2(fx - 1, fy - 1, 3, 3, GLUEH); else R(x - 1, y - 1, 3, 3, GLUEH);
      g.globalAlpha = Math.min(1, (0.45 + 0.55 * k) * dark * 1.3);
      if (hd) A.spr(F_GLUEH, fx + 0.5, fy + 0.5); else P(x, y, GLUEH_KERN);
    }
    g.globalAlpha = 1;
  }
  function hookLeuchten(Ax, S, view) {
    const dark = 1 - view.dl;
    const loc = view.loc, L = view.L;
    const g = A.g();
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.held || ort(o) !== loc) continue;
      const ty = o.type;
      if (ty === PROJEKTOR) { if (o.state.on) projizieren(S, L, o, dark, g); }
      else if (ty === NACHTLICHT) { if (o.state.on && dark > 0.05) nachtlichtGlanz(S, L, o, dark, g); }
      else if (ty === UEBERRASCHUNG && !o.state.leer && dark > 0.3) {
        const k = funkelStufe(S), y = objY(L, o, typ(ty));
        if (da(F_UE_ZU[k])) {                     // Funkel des Bildes (Plus-Stern, Sprite-Pixel) über dem Schleier
          const cx = o.x + UE_FX[k], cy = y + UE_FY[k];
          A.R2(cx - 0.5, cy, 1.5, 0.5, LICHT);
          A.R2(cx, cy - 0.5, 0.5, 1.5, LICHT);
          A.P2(cx, cy, C.white);
        } else A.P(o.x + FUNKEL_X[k], y + FUNKEL_Y[k], C.white);
      }
    }
    if (dark > 0.35) gluehwuermchen(S, L, view, dark, g);
    g.globalAlpha = 1;
  }

  // Bilder- und Traumblasen. Traumblasen nur ohne traeume (Entscheidung 19: dort gibt es Traumwolken).
  function hookBlasen(Ax, S, view) {
    const loc = view.loc;
    const traum = !PS.Packs.api('traeume') || PS.Settings.get('traeume', 'wolken') === false;
    for (let i = 0; i < S.chars.length; i++) {
      const c = S.chars[i];
      if (ort(c) !== loc || c.mode === 'travel') continue;
      if (c._sbT > S.time) bildblase(S, c);
      else if (traum && schlaeft(c)) traumblase(S, c);
    }
  }

  // ---------------------------------------------------------------------------
  // Typen
  const types = {
    [PROJEKTOR]: {
      w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { on: false }, persist: ['on'], tags: ['nacht', 'spielzeug', 'sternenprojektor'],
      catalog: { group: 'schlafen', order: 60, price: 6 },
      sprite: spriteProjektor, spriteStates: ['aus', 'an'],
      draw: drawProjektor, tap: projektorTippen,
    },
    [NACHTTISCH]: {
      w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'innen',
      state: { seite: 0 }, persist: ['seite'], tags: ['nachttisch', 'buecher', 'schlafen'],
      catalog: { group: 'schlafen', order: 61, price: 4 },
      sprite: spriteNachttisch, spriteStates: ['zu', 'offen'], overlay: overlayNachttisch,
      draw: drawNachttisch, tap: seiteBlaettern,
      use: {
        need: 'energy', rate: 3, dur: 8, pose: P_LESEN, slots: [-4, 14], stages: GEHER, sfx: K_SEITE,
        appeal(S) { return abends(S) ? 2.5 : istNacht(S) ? 0.5 : 0.6; },
        start(S, c, o) { c._shLesen = S.time + 60; o.state.open = 1.6; },
        end(S, c, o, interrupted) {
          c._shLesen = 0;
          if (interrupted) return;
          PS.Feelings.cause(S, c, 'zufrieden', { staerke: 2, quelle: ID });
          if (abends(S)) cdaten(c).geschichte = heute(S);
        },
      },
    },
    [SPIELUHR]: {
      w: 10, h: 10, wall: 14, movable: true, layer: PS.LAYER.WALL, place: 'innen',
      state: { lied: 0, bis: 0 }, persist: ['lied'], tags: ['spieluhr', 'musik', 'nacht'],
      catalog: { group: 'schlafen', order: 62, price: 5 },
      sprite: spriteSpieluhr, spriteStates: ['aus', 'an'],
      draw: drawSpieluhr, tap: spieluhrTippen,
    },
    [TELESKOP]: {
      w: 14, h: 20, movable: true, layer: PS.LAYER.SMALL, place: 'beides', skill: 'lernen',
      state: { motiv: 0, zeig: 0 }, persist: ['motiv'], tags: ['teleskop', 'nacht'],
      catalog: { group: 'spielen', order: 70, price: 12 },
      sprite: spriteTeleskop, spriteStates: ['nacht'], overlay: overlayTeleskop,
      draw: drawTeleskop, tap: teleskopTippen,
      use: {
        need: 'fun', rate: 8, dur: 7, pose: P_SCHAUEN, slots: [-2], stages: GEHER,
        appeal(S) { return istNacht(S) ? 2.2 : 0.8; },
        start(S, c, o) { c.dir = 1; o.state.zeig = S.time + 3; },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          PS.Feelings.cause(S, c, 'inspiriert', { staerke: 2, quelle: ID });
          if (istNacht(S) && (o.state.motiv | 0) >= 2) stickerFinden(S, BLICK_NAME[o.state.motiv | 0]);
          if (sichtbar(S, c)) PS.Sim.say(c, 'excited', 2);
        },
      },
    },
    [NACHTLICHT]: {
      w: 10, h: 10, wall: 12, movable: true, layer: PS.LAYER.WALL, place: 'innen',
      state: { on: true }, persist: ['on'], tags: ['nachtlicht', 'nacht'],
      catalog: { group: 'schlafen', order: 63, price: 3 },
      sprite: spriteNachtlicht, spriteStates: ['an', 'aus'],
      draw: drawNachtlicht, tap: nachtlichtTippen,
    },
    [UEBERRASCHUNG]: {
      w: 10, h: 9, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { leer: false }, persist: ['leer'], tags: ['geschenk', 'ueberraschung'],
      sprite: spriteUeberraschung, spriteStates: ['zu', 'leer'],
      draw: drawUeberraschung,
      tap(S, o) { oeffnen(S, o, null); },
      use: {
        need: 'fun', rate: 10, dur: 2.5, pose: P_AUSPACKEN, slots: [-3, 13], stages: GEHER, prefer: KINDER,
        appeal(S, c, o) { return o && o.state && o.state.leer ? 0 : 3; },
        end(S, c, o, interrupted) { if (!interrupted && o) oeffnen(S, o, c); },
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Posen
  const poses = {
    // Lesen / Vorlesen: aufgeschlagenes Bilderbuch vor dem Bauch
    [P_LESEN]: {
      arms() { return ARME_HOCH; },
      face: 'happy',
      overlay(S, c, F) {
        const R = A.R, x = F.x, y = F.bodyTop;
        if (da(F_LESEN)) { A.spr(F_LESEN, x, y); return; }     // Bild: Pivot = (F.x, F.bodyTop)
        R(x - 5, y, 11, 6, C.red);
        R(x - 4, y, 4, 5, C.white);
        R(x + 1, y, 4, 5, C.white);
        A.P(x - 3, y + 2, C.blue); A.P(x + 2, y + 1, C.yellow); A.P(x + 3, y + 3, C.green);
      },
      fx: { every: 2.6, run(S, c) { if (sichtbar(S, c)) PS.Sim.sfx(K_SEITE, { volume: 0.3, at: c }); } },
    },
    // Zuhören: sitzt und wippt leise
    [P_LAUSCHEN]: { sitting: true, face: 'happy', arms() { return ARME_UNTEN; }, bob(t) { return Math.floor(t * 1.2) % 2; } },
    // Durchs Teleskop schauen
    [P_SCHAUEN]: {
      arms() { return ARME_SCHAUEN; }, face: 'wow',
      fx: { every: 2.4, run(S, c, o) { teleskopBlick(S, o, true); } },
    },
    // Zähneputzen mit Schaumbart
    [P_PUTZEN]: {
      arms(t) { return Math.floor(t * 6) % 2 ? ARME_L : ARME_SCHAUEN; },
      face: 'happy',
      overlay(S, c, F) {
        const P = A.P, my = F.headTop + F.hh - 2, x = F.x;
        if (da(F_PUTZEN)) { A.spr(F_PUTZEN, x, my); return; }  // Bild: Pivot = (F.x, F.headTop + F.hh − 2)
        A.R(x + 2, my, 3, 1, C.teal);
        P(x + 2, my - 1, C.white);
        P(x - 1, my, C.white); P(x, my + 1, C.white); P(x + 1, my + 1, C.white);
      },
      fx: { every: 1.2, run(S, c) {
        if (!sichtbar(S, c)) return;
        PS.Sim.puff(S, ort(c), 'bubble', c.x + 2, c.y - groesse(c) + 4, 1, { spread: 2, vy: -8 });
        PS.Sim.sfx('wash', { pitch: 1.6, volume: 0.3, at: c });
      } },
    },
    // Schlafanzug anziehen: Arme hoch, hüpft
    [P_UMZIEHEN]: { arms() { return ARME_HOCH; }, face: 'happy', bob(t) { return Math.floor(t * 4) % 2; } },
    // Gute-Nacht-Umarmung
    [P_DRUECKEN]: { arms() { return ARME_HOCH; }, face: 'happy' },
    // Überraschung auspacken
    [P_AUSPACKEN]: { sitting: true, face: 'wow', arms(t) { return Math.floor(t * 4) % 2 ? ARME_L : ARME_R; } },
  };

  // ---------------------------------------------------------------------------
  // Aktionen
  const actions = {
    // Abendritual der Kinder: Zähne, Schlafanzug, Buch, Umarmung, Licht aus, schlafen
    [A_RITUAL]: {
      band: 'routine', stages: KINDER, cooldown: 120,
      plan(S, c) {
        if (!an('ritual') || KINDER.indexOf(stufe(c)) < 0 || !abends(S) || schlaeft(c)) return null;
        const cd = cpeek(c);
        if (cd && cd.abend === heute(S)) return null;
        return { score: tune().ritualScore };
      },
      run(S, c) {
        cdaten(c).abend = heute(S);
        if (sichtbar(S, c)) PS.Sim.say(c, 'sleepy', 2);
        return ritualWeiter(S, c, 'zaehne');
      },
      arrive(S, c, goal) {
        const schritt = goal && goal.schritt;
        if (schritt === 'zaehne') {
          if (ritualBusy(S, c, schritt, 3.5, P_PUTZEN, goal.obj)) return;
        } else if (schritt === 'buch') {
          c._shLesen = S.time + 5;
          if (ritualBusy(S, c, schritt, 5, P_LESEN)) return;
        } else return;
        ritualWirkung(S, c, schritt);
        ritualWeiter(S, c, NAECHSTER[schritt]);
      },
      done(S, c, data, interrupted) {
        c._shLesen = 0;
        const schritt = data && data.schritt;
        if (interrupted || !NAECHSTER[schritt]) return;
        ritualWirkung(S, c, schritt);
        ritualWeiter(S, c, NAECHSTER[schritt]);
      },
    },
    // Vorlesen: ein Großer liest einem Kind vor (auch im Miteinander-Rad)
    [A_VORLESEN]: {
      band: 'wunsch', stages: GROSSE, cooldown: 240,
      ring: { icon: I_BUCH, on: 'char', minHerzen: 0, when(S, a, b) {   // nur zur Gute-Nacht-Zeit, für Kinder
        const ph = PS.Cal.phase(S);
        return !!b && b !== a && (ph === 'abend' || ph === 'nacht') && KINDER.indexOf(stufe(b)) >= 0;
      } },
      plan(S, a, ctx) {
        if (!an('ritual') || !abends(S) || GROSSE.indexOf(stufe(a)) < 0) return null;
        const list = (ctx && ctx.chars) || S.chars;
        for (const b of list) {
          if (b === a || ort(b) !== ort(a) || b.mode !== 'idle' || KINDER.indexOf(stufe(b)) < 0) continue;
          const cd = cpeek(b);
          if (cd && cd.geschichte === heute(S)) continue;
          return { score: tune().vorleseScore, target: b.id };
        }
        return null;
      },
      run(S, a, plan) {
        const b = plan && plan.target ? PS.Sim.findChar(S, plan.target) : null;
        if (!b || b === a) return false;
        const x = Math.round(b.x + (a.x < b.x ? -12 : 12));
        if (PS.Sim.walkTo(S, a, { loc: ort(b), level: b.level, x }, { action: A_VORLESEN, zu: b.id, fromUser: !!plan.fromUser })) return true;
        return vorlesenStart(S, a, b);
      },
      arrive(S, a, goal) { vorlesenStart(S, a, goal && goal.zu ? PS.Sim.findChar(S, goal.zu) : null); },
      done(S, a, data, interrupted) {
        a._shLesen = 0;
        if (!interrupted) vorlesenEnde(S, a, data && data.zu ? PS.Sim.findChar(S, data.zu) : null);
      },
    },
    // Zuhören (nur als Besitzer von busy beim Vorlesen; nie selbst gewählt)
    [A_ZUHOEREN]: {
      band: 'wunsch', stages: GEHER.concat(['baby']), cooldown: 0,
      plan() { return null; },
      run() { return false; },
      done(S, c, data, interrupted) { if (!interrupted && sichtbar(S, c)) PS.Sim.say(c, 'happy', 1); },
    },
  };

  // ---------------------------------------------------------------------------
  // Klänge (02 §4.15): fn(A, ctx, dest, t, pitch, volume) → Endzeit. Spitzen ≤ 0,20 (03 §4.2).
  const pv = (p) => (typeof p === 'number' && p > 0 ? p : 1);
  const vv = (v) => (typeof v === 'number' ? v : 1);
  const LIED = [0, 4, 7, 9, 7, 4, 2, 0];   // C-Dur-Pentatonik, eigenes Schlafmotiv
  const sounds = {
    [K_LIED](S_, c, d, t, p, v) {           // Spieluhr: gläserne Töne, ≈ 2,1 s
      p = pv(p); v = vv(v);
      let end = t;
      for (let i = 0; i < LIED.length; i++) {
        const f = 1046.5 * Math.pow(2, LIED[i] / 12) * p, ti = t + i * 0.22;
        S_.T(c, d, ti, { f: f * 2, a: 0.002, r: 0.12, v: 0.015 * v });
        end = Math.max(end, S_.T(c, d, ti, { f, a: 0.003, r: i === LIED.length - 1 ? 0.55 : 0.4, v: 0.07 * v }));
      }
      return end;
    },
    [K_SCHNUPPE](S_, c, d, t, p, v) {       // glitzernder Bogen nach unten
      p = pv(p); v = vv(v);
      const e1 = S_.T(c, d, t, { f: 2300 * p, f2: 1100 * p, gl: 0.5, a: 0.02, r: 0.55, v: 0.045 * v, vib: [9, 25] });
      S_.T(c, d, t + 0.05, { f: 1568 * p, a: 0.003, r: 0.3, v: 0.04 * v });
      S_.T(c, d, t + 0.18, { f: 2093 * p, a: 0.003, r: 0.3, v: 0.035 * v });
      const e2 = S_.T(c, d, t + 0.32, { f: 1318.5 * p, a: 0.004, r: 0.5, v: 0.04 * v });
      return Math.max(e1, e2);
    },
    [K_EULE](S_, c, d, t, p, v) {           // weiches „hu-huu“
      p = pv(p); v = vv(v);
      S_.T(c, d, t, { f: 392 * p, f2: 370 * p, gl: 0.2, a: 0.04, h: 0.06, r: 0.18, v: 0.1 * v, lp: 900 });
      return S_.T(c, d, t + 0.42, { f: 392 * p, f2: 330 * p, gl: 0.45, a: 0.05, h: 0.15, r: 0.35, v: 0.11 * v, lp: 900, vib: [5, 4] });
    },
    [K_SEITE](S_, c, d, t, p, v) {          // Papier blättert
      p = pv(p); v = vv(v);
      return S_.N(c, d, t, { ft: 'bandpass', f: 1800 * p, f2: 3000 * p, gl: 0.12, q: 1.2, a: 0.01, r: 0.14, v: 0.12 * v });
    },
  };

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['sternenhimmel:blase', 'sternenhimmel:eule', 'sternenhimmel:motiv', 'sternenhimmel:schein', 'sternenhimmel:schnuppe', 'sternenhimmel:sticker_*'],
    coreApi: 2,
    title: 'Gute Nacht & Sterne',
    requires: ['grundhaus'], optional: ['haushalt', 'ausbau', 'album'],
    canDisable: true,

    types, poses, actions, sounds,

    // Belegungsplan Zuhause: nur wenn frei, sonst über die Kiste (Nachttisch und Teleskop nur aus der Kiste).
    // Wandsachen zuerst, solange isFree sie noch gegen Bodenobjekte prüft (K3).
    placements: [
      { id: n('spieluhr_kinder'), type: SPIELUHR, loc: 'zuhause', level: 1, x: 252, ifFree: true },
      { id: n('nachtlicht_treppe'), type: NACHTLICHT, loc: 'zuhause', level: 1, x: 150, ifFree: true },
      { id: n('projektor_kinder'), type: PROJEKTOR, loc: 'zuhause', level: 1, x: 252, ifFree: true },
    ],

    // sprite: für die Figuren-Ebenen aus hd/figuren (stehend); liegend und ohne Bild zeichnet draw (A.spr oder Code)
    charLayers: [{ id: n('schlafmuetze'), z: 'ueber', when(c) { return traegtMuetze(c); }, sprite: spriteMuetze, draw: drawMuetze }],

    particles: {
      [T_STERN](Ax, p, x, y) {           // Bild p.sternenhimmel:sternchen (Pivot Mitte, Halbpixel), sonst Plus aus Code
        if (da(F_STERNCHEN) && (!p.color || p.color === LICHT)) { A.spr(F_STERNCHEN, p.x, p.y); return; }
        const col = p.color || LICHT;
        A.R(x - 1, y, 3, 1, col);
        A.R(x, y - 1, 1, 3, col);
      },
    },

    icons: {
      [I_BUCH]: { rows: ['.......', '.ww.ww.', 'wbwkwyw', 'wwwkwww', 'wgwkwww', 'rrrkrrr', '.......'],
        pal: { w: C.white, k: C.inkSoft, r: C.red, b: C.blue, y: C.yellow, g: C.green } },
    },

    render: [
      { id: n('schnuppe'), z: PS.Z.SKY + 2, loc: null, draw: hookSchnuppe },
      { id: n('eule'), z: PS.Z.ACTORS - 1, loc: null, draw: hookEule },
      { id: n('leuchten'), z: PS.Z.NIGHT + 4, loc: null, draw: hookLeuchten },
      { id: n('blasen'), z: PS.Z.BUBBLES + 1, loc: null, draw: hookBlasen },
    ],

    on: {
      activated() {   // Sticker beim Album anmelden (weich)
        const al = album();
        if (!al || typeof al.registriere !== 'function') return;
        for (const name of STICKER) {
          const B = stickerBild(name), F = n('sticker_' + name);   // Bild 14×14, Pivot = linke obere Ecke
          al.registriere({ id: F, draw(a, b, c) {
            const x = typeof a === 'number' ? a : b, y = typeof a === 'number' ? b : c;
            if (typeof x !== 'number' || typeof y !== 'number') return;
            if (da(F)) A.spr(F, Math.round(x), Math.round(y));
            else malen(B, Math.round(x), Math.round(y));
          } });
        }
      },
      dayStart(e) {
        const S = e.S;
        for (const c of S.chars) schlafanzugAus(S, c);
        for (const o of S.objects.slice()) if (o.type === UEBERRASCHUNG && o.state.leer) PS.World.removeObject(S, o.id);
        const d = daten(S);
        if (d.wunsch && an('schnuppen') && ueberraschungAblegen(S)) d.wunsch = false;
        rt(S).schnuppeAt = 0;
      },
      nightStart(e) {
        const S = e.S, r = rt(S);
        if (!an('schnuppen') || r.schnuppeAt > 0) return;
        if (U.chance(tune().schnuppeChance)) r.schnuppeAt = jetzt(S) + U.rand(10, 90);
      },
      objectTapped(e) {   // Baum antippen in der Nacht: die Eule ruft
        if (e && e.o && istBaum(e.o.type) && PS.Cal.daylight(e.S) <= 0.6 && an('draussen')) euleRuft(e.S, e.o);
      },
      objectUseEnd(e) {
        if (!e || e.interrupted || !e.c || !e.o) return;
        const m = motivFuer(e.o);
        if (m >= 0) merke(e.c, m);
      },
      petPetted(e) { if (e && e.c) merke(e.c, M_KATZE); },
      'haushalt:zaehne'(e) { if (e && e.c && e.S && abends(e.S)) cdaten(e.c).zaehne = heute(e.S); },
    },

    filters: {
      // Spieluhr spielt: wer im selben Ort schläft, erholt sich etwas schneller
      useRate(v, e) {
        if (!e || e.need !== 'energy' || !e.S || !e.c) return v;
        const r = e.S._sh;
        return r && r.uhrBis > e.S.time && r.uhrLoc === ort(e.c) && schlaeft(e.c) ? v * 1.25 : v;
      },
    },

    tickSlow(S) {
      const r = rt(S);
      if (r.schnuppeAt > 0 && jetzt(S) >= r.schnuppeAt) { r.schnuppeAt = 0; schnuppe(S); }
      const tag = PS.Cal.phase(S) === 'tag';
      for (const c of S.chars) {
        if (c._shLesen > S.time && !(c._sbT > S.time - 0.4)) neueBilderblase(S, c);
        if (tag && traegtMuetze(c) && !schlaeft(c)) schlafanzugAus(S, c);
      }
      for (const o of S.objects) {
        if (o.type !== SPIELUHR || !(o.state.bis > S.time) || !sichtbar(S, o)) continue;
        const q = rechteck(o);
        PS.Sim.puff(S, ort(o), 'note', q.cx, q.y - 2, 1, { vy: -14, spread: 4, life: 1.6 });
        if (o.state.naechst <= S.time && o.state.bis - S.time > 1.5) {
          o.state.naechst = S.time + 2.6;
          PS.Sim.sfx(K_LIED, { pitch: LIED_TON[(o.state.lied | 0) % LIED_TON.length], volume: 0.7, at: o });
        }
      }
      if (istNacht(S) && an('draussen') && U.chance(tune().eulenRuf)) euleRuft(S, PS.Loc.home);
    },

    ui: {
      settings: {
        ritual: { label: 'Abendritual der Kinder (Zähne, Schlafanzug, Geschichte, Licht aus)', type: 'toggle', default: true },
        schnuppen: { label: 'Sternschnuppen mit Überraschung am Morgen', type: 'toggle', default: true },
        draussen: { label: 'Eule und Glühwürmchen in der Nacht', type: 'toggle', default: true },
      },
    },

    save: { sanitize },

    api: {
      schlaeft, istNacht, schnuppe, gutenacht, schlafanzugAn, schlafanzugAus, ueberraschungAblegen, oeffnen, traumMotiv,
    },
    tune: TUNE,
  });
})(globalThis.PS = globalThis.PS || {});
