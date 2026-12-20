// Pack „Bühne & Puppentheater“ (buehne, Datei 62, Welle 4). In plan/01 gibt es keinen Block für Welle 4;
// der Entwurf steht hier, gebaut nach 01 §1/§2 und vergleichbar mit musik (23), verkleiden (24), party (25).
//
// ENTWURF
// Erlebnis: Theater spielen und zuschauen. Ursache und Wirkung (tippen → Puppe hüpft und erzählt), Rollenspiel
//   (Figur spielt Puppentheater oder tritt auf) und „Mama, guck mal!“ (die anderen setzen sich, klatschen,
//   Vorhang, Verbeugung, Konfetti). Kein Scheitern, kein Text, keine Ziffern, keine Punkte.
//   Kein eigener Ort: alles kommt über die Möbelkiste (einrichten, catalog.group 'spielen') ins Kinderzimmer
//   oder in den Garten. Gibt es den Ort 'kita', steht dort ein Puppentheater im Hof (Platzierung mit ifFree).
//
//   | Ding | Maße | Tippen (ohne Figur) | Mit Figur |
//   |-|-|-|-|
//   | `puppentheater` | 30×40 | Vorhang auf, die nächste Puppe hüpft hoch, winkt und erzählt mit Bildblase (Durchwechseln) | Figur verschwindet hinter der Bude, zwei Puppen spielen ein Stück aus Bildblasen |
//   | `buehne` | 44×40 | Vorhang auf/zu, Rampenlichter | Auftritt: tanzen, singen, zaubern, hampeln (Durchwechseln je Auftritt) |
//   | `scheinwerfer` | 10×20 | an, Farbe wechseln: warm, rosa, türkis, lila, aus | – (Lichtkegel auf die nächste Bühne) |
//   | `zuschauerbank` | 28×10 | Kissen hüpfen, neue Kissenfarbe | zuschauen (viel Spaß, wenn gespielt wird) |
//   | `puppenkorb` | 16×11 | eine Puppe schaut heraus und winkt (Durchwechseln) | Figur darauf ziehen: Handpuppe in die Hand; sonst mit einer Puppe spielen |
//
//   Handpuppen (Hand-Dinge, 02 §4.20): lieber Drache (ohne Feuer, mag Herzen), Prinzessin (Krone),
//   Froschkönig (goldener Ball), Oma (Kuchen), Igel (Blume). Mit der Puppe in der Hand plappert die Figur in
//   Puppenstimme; verschenken geht wie jedes Hand-Ding. Wer mit einer Puppe in der Hand ins Puppentheater geht,
//   spielt mit genau dieser Puppe. Keine Krokodile, Teufel, Hexen oder Gespenster.
//
//   Vorstellung (Bude oder Bühne in Benutzung):
//   1. Beginn: Vorhang auf, kleine Fanfare, Scheinwerfer in der Nähe gehen von selbst an (warm).
//   2. Stück (Bude): 8 Takte, je Takt erzählt eine Puppe mit Bildblase (Sonne, Kuchen, Krone, Ball, Mond,
//      Geschenk, Herz, Stern, Blume, Note), hüpft beim Sprechen, kleine Effekte (Herz, Funkeln, Note …).
//      Fünf Stücke wechseln sich ab (Picknick, goldener Ball, Gute Nacht, Geburtstag, Ausflug), danach
//      verbeugen sich die Puppen.
//      Auftritt (Bühne): Nummer nach Kostüm (verkleiden, weich), sonst Tanzen bei Musik im Ort (Radio, musik),
//      sonst der Reihe nach tanzen → singen → zaubern → hampeln. Kostüme: Fee/Held schweben, Dino/Bär/Ritter
//      stampfen, Krone winkt königlich, Raumanzug/Tiere hampeln. Wer von selbst auftritt, zieht manchmal
//      vorher ein Kostüm an (nur mit verkleiden).
//   3. Publikum: Freie Figuren im Ort kommen (Aktion buehne:zuschauen, Elternschalter), setzen sich davor
//      oder auf die Bank, klatschen zwischendurch.
//   4. Ende: Vorhang fällt und geht wieder auf, die Spielerin/der Spieler verbeugt sich, das Publikum jubelt
//      (Herzen, Applaus), Konfetti. Freundschaft +2, Gefühle stolz (Bühne) bzw. glücklich (Publikum).
//   Miteinander-Rad (weich, KW9): „Vorführen“ – eine Figur führt einer anderen ein Kunststück vor, die
//   setzt sich und klatscht. Im Rad nur mit Bühne/Puppentheater in der Nähe oder im Kostüm; autonom selten.
//
// Systeme: gef (stolz, glücklich, verspielt), geld (Preise 2–8 Münzen; ohne geld oder mit „Geld aus“
//   gratis über PS.Wallet), ring (vorfuehren), Handpuppen haben einen wert (Verkaufsstand). Keine Bedürfnisse,
//   keine Zustände. Ein Elternschalter: „Figuren schauen Vorstellungen von selbst zu“.
//
// Bietet: Ereignis 'buehne:vorstellung' { S, o, c, art: 'start' | 'ende', zuschauer };
//   api: puppen(), laeuft(S, o), vorstellung(S, loc), schautZu(S, c), puppeGeben(S, c, i), vorfuehren(S, a, b),
//   vorstellungen(S).
// Nutzt: use.start/end/appeal/rateMod, Posen (hidden, arms, bob, face, overlay, fx, fx.noObj für Vorführen und
//   Zuschauen ohne Objekt), type.receive, type.glow (Kegel, Linse und Rampenlicht nachts), Hand-Dinge
//   (PS.Sim.give/take, itemUsed), PS.Sim.walkTo/busy/say/sfx/puff/isVisible/findObj/findChar,
//   PS.Sim.Autonomy.runAction, PS.Loc.of, PS.Life.bump, PS.Feelings.cause, PS.Settings, Render-Hooks
//   (Lichtkegel bei Tag, Bildblasen), tickSlow (Scheinwerfer ausrichten, aufräumen).
//   Weich über PS.Packs.api: verkleiden (kostuem, kostueme, anziehen), musik (spielt) und Ereignis
//   'musik:konzert' (Vorhang auf, Scheinwerfer an), kita (nur Platzierung im Ort 'kita').
// Daten: S.ext.buehne = { vorstellungen }; o.state mit persist (figur, stueck, nummer, farbe, variant);
//   Laufzeit nur in Feldern mit _ (o.state._spiel …, c._buehne).
// Kern-Wünsche (offen, K17 Nr. 4/6): Pose-Funktionen arms/bob mit S (Klatschen und Verbeugen hängen sonst an
//   c.anim).
// Stil: Farben aus PS.C bzw. einmal gemischt, Umriss C.ink über box(), höchstens ~75 Rechtecke je Ding,
//   kein Text, Licht von oben links, Lichtkegel als Überblendung (14 %, nachts additiv 10 %), nichts blinkt
//   schneller als 2 Hz.
// Stand HD (plan/04 §5, H2 Teil 2): Bilder aus art/buehne.json (Generator art-src/buehne.mjs, dort steht je
//   Frame die Herkunft). Alle fünf Dinge haben sprite (Vorhang-, Licht- und Kissenstufen), Bude und Korb zeichnen
//   ihre hüpfenden Puppen im overlay (buehne:puppe.*, danach die Vorderseite der Bude bzw. der Korb noch einmal).
//   Bühne und Scheinwerfer leuchten nachts über glowSprite (Rampenlichter, Linse); Kegel und Schimmer bleiben Code
//   (Alpha, R2). Bildblase buehne:blase + icon.buehne:bild_*, Handpuppen item.buehne:*, Posen-Zusätze
//   pose.buehne:auftritt.over.*, Konfetti p.buehne:konfetti.<farbe>.<0|1>. Die alten Zeichenfunktionen bleiben bis
//   H3 als Rückfall, wenn ein Bild fehlt oder noch lädt (Mischbetrieb).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'buehne';
  const n = (k) => ID + ':' + k;

  // Typen
  const BUDE = n('puppentheater'), BUEHNE = n('buehne'), LICHT = n('scheinwerfer');
  const BANK = n('zuschauerbank'), KORB = n('puppenkorb');
  // Posen (eigene Namen, getrennt von den Aktionen)
  const P_SPIELER = n('puppenspielen'), P_AUFTRITT = n('auftritt'), P_SITZ = n('sitzschauen');
  const P_VERBEUGUNG = n('verbeugung'), P_HANDPUPPE = n('handpuppe');
  // Aktionen
  const A_ZUSCHAUEN = n('zuschauen'), A_VORFUEHREN = n('vorfuehren'), A_VERBEUGEN = n('verbeugen');
  // Klänge (03 §4.3: englisch, thema_ding)
  const K_VORHANG = n('stage_curtain'), K_FANFARE = n('stage_fanfare'), K_APPLAUS = n('stage_applause');
  const K_KLATSCH = n('stage_clap'), K_POP = n('puppet_pop'), K_STIMME = n('puppet_voice');
  const K_LICHT = n('stage_spotlight'), K_STAMPF = n('stage_stomp');
  // Partikel, Ereignis
  const KONFETTI = n('konfetti');
  const EV_VORSTELLUNG = n('vorstellung');

  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const DAUER_BUDE = 10, DAUER_BUEHNE = 10, TAKT = 0.9;

  // ---
  // Farben (einmal gemischt, nie pro Bild)
  const mix = U.mix;
  const HOLZ = C.wood, HOLZ_H = C.woodLight, HOLZ_D = C.woodDark;
  const ROT = C.red, ROT_H = mix(C.red, C.white, 0.35), ROT_D = mix(C.red, C.ink, 0.3);
  const GOLD = C.yellow, GOLD_D = '#d9a93a';
  const VORHANG = mix(C.red, C.purple, 0.25), VORHANG_D = mix(VORHANG, C.ink, 0.3), VORHANG_H = mix(VORHANG, C.white, 0.25);
  const TUCH = mix(C.purple, C.ink, 0.5), TUCH_STERN = mix(C.yellow, TUCH, 0.35);
  const KULISSE = mix(C.purple, C.ink, 0.45), KULISSE_STERN = mix(C.yellow, KULISSE, 0.3);
  const FRONT = C.blue, FRONT_H = mix(C.blue, C.white, 0.35), FRONT_D = mix(C.blue, C.ink, 0.3);
  const RAMPE_AUS = C.greyLight, RAMPE_AN = '#fff3b0';
  const STAHL = C.greyDark, STAHL_H = C.grey, STAHL_D = mix(C.greyDark, C.ink, 0.3);
  const KORBF = mix(C.wood, C.yellow, 0.3), KORB_H = mix(KORBF, C.white, 0.35), KORB_D = mix(KORBF, C.ink, 0.3);
  const MUND = '#a3443f';
  // Scheinwerfer-Farben: 0 aus, 1 warm, 2 rosa, 3 türkis, 4 lila
  const FARBEN = [C.glass, C.lightWarm, mix(C.pink, C.white, 0.35), mix(C.teal, C.white, 0.4), mix(C.purple, C.white, 0.45)];
  // Kissen der Bank (variant)
  const KISSEN = [C.pink, C.blue, C.yellow, C.teal];
  const KISSEN_H = KISSEN.map((k) => mix(k, C.white, 0.35));
  const KISSEN_D = KISSEN.map((k) => mix(k, C.ink, 0.3));
  // Konfetti
  const KONF = [C.red, C.yellow, C.blue, C.pink, C.green, C.purple];

  // Puppenfarben
  const HAUT = '#f6d0b1', HAAR_GELB = '#f2c14e', GRAU = '#d6d6de';
  const DRACHE = C.green, DRACHE_H = mix(C.green, C.white, 0.35), BAUCH = mix(C.yellow, C.white, 0.3);
  const HORN = mix(C.yellow, C.white, 0.2), FLUEGEL = mix(C.purple, C.white, 0.3);
  const FROSCH = mix(C.green, C.teal, 0.35);
  const IGEL_GESICHT = '#e8c9a0', STACHEL = C.brown;

  // ---
  // Bilder für die Blasen und das Rad (7×7, ohne Umriss, höchstens 3 Farben)
  const BILD = {
    herz: { rows: ['.rr.rr.', 'rrrrrrr', 'rrwrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], pal: { r: '#f25f7a', w: '#ffd0da' } },
    stern: { rows: ['...y...', '..yyy..', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', '.y...y.'], pal: { y: C.yellow } },
    blume: { rows: ['..p.p..', '.ppppp.', 'pppyppp', '.ppppp.', '..p.p..', '...g...', '..gg...'], pal: { p: C.pink, y: C.yellow, g: C.green } },
    note: { rows: ['...kkk.', '...k.k.', '...k.k.', '...k.k.', '.kkk.k.', 'kkkkkk.', '.kk....'], pal: { k: '#6b4a9a' } },
    krone: { rows: ['.......', 'y..y..y', 'yy.y.yy', 'yyyyyyy', 'yryyyry', 'ddddddd', '.......'], pal: { y: C.yellow, r: C.red, d: GOLD_D } },
    kuchen: { rows: ['...r...', '..www..', '.wwwww.', 'ppppppp', 'bbbbbbb', 'ppppppp', 'bbbbbbb'], pal: { r: C.red, w: C.white, p: C.pink, b: C.woodLight } },
    sonne: { rows: ['y..y..y', '.yyyyy.', '.yoooy.', 'yyoooyy', '.yoooy.', '.yyyyy.', 'y..y..y'], pal: { y: C.yellow, o: C.orange } },
    mond: { rows: ['..yyy..', '.yy....', 'yy....w', 'yy.....', 'yy...w.', '.yy....', '..yyy..'], pal: { y: C.yellow, w: C.white } },
    ball: { rows: ['..ggg..', '.gwggg.', 'gwggggg', 'ggggggg', 'gggggdg', '.gggdd.', '..ddd..'], pal: { g: C.yellow, w: C.white, d: GOLD_D } },
    geschenk: { rows: ['.r...r.', '..r.r..', 'bbbrbbb', 'bbbrbbb', 'rrrrrrr', 'bbbrbbb', 'bbbrbbb'], pal: { b: C.blue, r: C.red } },
  };
  const BILDER = Object.keys(BILD);
  const BILD_NR = {};
  BILDER.forEach((b, i) => { BILD_NR[b] = i; });
  const VORHANG_ICON = { rows: ['ggggggg', 'rrr.rrr', 'rrr.rrr', 'rr...rr', 'rr.y.rr', 'rr...rr', 'wwwwwww'],
    pal: { g: C.yellow, r: C.red, y: C.yellow, w: C.wood } };

  // Kleine Effekte je Bild beim Erzählen: [Partikel, Anzahl, Farbe]
  const EFFEKT = {
    herz: ['heart', 1, null], stern: ['sparkle', 4, null], blume: ['flower', 1, null], note: ['note', 1, null],
    krone: ['sparkle', 3, C.yellow], kuchen: ['sparkle', 2, C.pink], sonne: ['sparkle', 3, C.orange],
    mond: ['star', 1, null], ball: ['toy', 1, null], geschenk: ['sparkle', 3, C.pink],
  };

  // Stücke für das Puppentheater: 8 Takte, abwechselnd erzählen Puppe A und B
  const STUECKE = [
    ['sonne', 'blume', 'kuchen', 'kuchen', 'herz', 'stern', 'note', 'herz'],          // Picknick
    ['krone', 'ball', 'ball', 'stern', 'geschenk', 'herz', 'krone', 'stern'],         // goldener Ball
    ['mond', 'stern', 'note', 'note', 'mond', 'stern', 'herz', 'herz'],               // Gute Nacht
    ['geschenk', 'kuchen', 'note', 'blume', 'stern', 'geschenk', 'herz', 'stern'],    // Geburtstag
    ['ball', 'sonne', 'blume', 'herz', 'note', 'stern', 'sonne', 'herz'],             // Ausflug
  ].map((st) => st.map((b) => BILD_NR[b]));
  const HERZ = BILD_NR.herz;

  // ---
  // Handpuppen. stimme = Tonhöhe der Puppenstimme, lieb = Lieblingsbild
  const PUPPEN = [
    { kurz: 'drache', stimme: 0.72, lieb: 'herz', kopf: DRACHE, kleid: DRACHE, kleidH: BAUCH, hand: FLUEGEL },
    { kurz: 'prinzessin', stimme: 1.35, lieb: 'krone', kopf: HAUT, kleid: C.pink, kleidH: mix(C.pink, C.white, 0.35), hand: HAUT },
    { kurz: 'froschkoenig', stimme: 0.95, lieb: 'ball', kopf: FROSCH, kleid: C.red, kleidH: C.yellow, hand: FROSCH },
    { kurz: 'oma', stimme: 1.12, lieb: 'kuchen', kopf: HAUT, kleid: C.purple, kleidH: mix(C.purple, C.white, 0.35), hand: HAUT },
    { kurz: 'igel', stimme: 1.6, lieb: 'blume', kopf: IGEL_GESICHT, kleid: STACHEL, kleidH: mix(STACHEL, C.white, 0.3), hand: IGEL_GESICHT },
  ];
  PUPPEN.forEach((p) => {
    p.id = n(p.kurz); p.liebNr = BILD_NR[p.lieb];
    p.spr = n('puppe.' + p.kurz); p.sprMund = p.spr + '.mund'; p.sprHand = 'item.' + p.id;   // HD-Bilder
  });
  const PUPPE_NR = {};
  PUPPEN.forEach((p, i) => { PUPPE_NR[p.id] = i; });
  const istPuppe = (item) => typeof item === 'string' && PUPPE_NR[item] != null;

  // Bühnennummern
  const TANZEN = 0, SINGEN = 1, ZAUBERN = 2, HAMPELN = 3, STAMPFEN = 4, SCHWEBEN = 5, WINKEN = 6;
  const NORMAL = 4;   // Durchwechseln über die ersten vier
  const ROLLE = { krone: WINKEN, fee: SCHWEBEN, held: SCHWEBEN, dino: STAMPFEN, baer: STAMPFEN, ritter: STAMPFEN,
    raumanzug: HAMPELN, katze: HAMPELN, hase: HAMPELN, pirat: TANZEN, flosse: TANZEN };
  const KOSTUEM_GRATIS = ['krone', 'fee', 'ritter', 'raumanzug', 'pirat', 'katze', 'hase', 'dino'];

  // Arme [links, rechts] fest vorberechnet (keine Listen pro Bild)
  const ARME = [[0, 0], [1, 0], [0, 1], [1, 1]];
  const arme = (l, r) => ARME[(l ? 1 : 0) + (r ? 2 : 0)];

  // ---
  // HD-Bilder (plan/04 §2.3): Frame-Namen fest vorberechnet (keine Texte pro Bild)
  // Puppentheater: Vorhang 0 zu, 1 halb, 2 offen; .vorn = nur was vor den Puppen liegt
  const SPR_BUDE = [BUDE, BUDE + '.halb', BUDE + '.offen'];
  const SPR_BUDE_VORN = [null, BUDE + '.halb.vorn', BUDE + '.offen.vorn'];
  // Bühne: Vorhang 0 zu, 1 halbzu, 2 halboffen, 3 offen; je [Rampenlicht aus, an]
  const SPR_BUEHNE = ['', '.halbzu', '.halboffen', '.offen'].map((st, i) => [i ? BUEHNE + st : BUEHNE, (i ? BUEHNE + st : BUEHNE + '.zu') + '.an']);
  const SPR_BUEHNE_GLANZ = BUEHNE + '.glanz';
  // Scheinwerfer: Farbe 0 aus, 1 warm, 2 rosa, 3 türkis, 4 lila; je [Linse rechts, links]
  const FARB_NAMEN = ['', '.warm', '.rosa', '.tuerkis', '.lila'];
  const SPR_LICHT = FARB_NAMEN.map((f) => [LICHT + f, LICHT + f + '.links']);
  const SPR_LICHT_GLANZ = FARB_NAMEN.map((f) => (f ? [LICHT + '.glanz' + f, LICHT + '.glanz' + f + '.links'] : null));
  const LICHT_ZUSTAENDE = ['links'];                  // für spriteStates (Vertragstest 11)
  FARB_NAMEN.slice(1).forEach((f) => { const k = f.slice(1); LICHT_ZUSTAENDE.push(k, k + '.links', 'glanz.' + k, 'glanz.' + k + '.links'); });
  // Zuschauerbank: Kissenfarbe (variant)
  const SPR_BANK = [BANK, BANK + '.v1', BANK + '.v2', BANK + '.v3'];
  // Bildblase, Bilder darin (icon.<name>, Rückfall PS.R.icons), Posen-Zusätze, Konfetti je Farbe [hochkant, quer]
  const SPR_BLASE = n('blase');
  const BILD_ICON = BILDER.map((b) => n('bild_' + b));
  const SPR_ZAUBERSTAB = 'pose.' + P_AUFTRITT + '.over.zaubern', SPR_MIKRO = 'pose.' + P_AUFTRITT + '.over.singen';
  const SPR_KONF = ['rot', 'gelb', 'blau', 'rosa', 'gruen', 'lila'].map((f) => ['p.' + KONFETTI + '.' + f + '.0', 'p.' + KONFETTI + '.' + f + '.1']);
  /** Gibt es das Bild und ist seine Seite geladen? Sonst zeichnet der alte Code (Mischbetrieb). */
  const bildDa = (name) => !!name && !!PS.Sprites && PS.Sprites.drawable(name);

  // ---
  // Hilfen
  const ring = (v, k) => (((v | 0) % k) + k) % k;              // Durchwechseln: Index im Kreis
  const ort = (e) => (e && e.loc) || PS.Loc.home;
  const jetzt = (S) => PS.Sim.gameNow(S);
  const rect = (o) => PS.Loc.of(o).objRect(o);
  const boden = (o) => PS.Loc.of(o).floorY(o.level);
  const istShow = (o) => !!o && (o.type === BUDE || o.type === BUEHNE);
  function besetzt(o) {
    const occ = o.occ;
    if (!occ) return false;
    for (let i = 0; i < occ.length; i++) if (occ[i]) return true;
    return false;
  }
  function sichtbar(S, o) { return PS.Sim.isVisible(S, ort(o)); }
  function sfx(S, o, name, opts) {
    if (!sichtbar(S, o)) return;
    const op = opts || {};
    op.at = o;
    PS.Sim.sfx(name, op);
  }
  function puff(S, o, kind, x, y, k, opts) {
    if (sichtbar(S, o)) PS.Sim.puff(S, o.loc, kind, x, y, k, opts);
  }
  function rolle(c) { return c._buehne || (c._buehne = { nummer: 0, klatsch: 0, schaut: null }); }

  // Pack-Daten (S.ext[ID], angelegt über save.sanitize)
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const v = Number(d.vorstellungen);
    return { vorstellungen: isFinite(v) ? U.clamp(Math.floor(v), 0, 1e6) : 0 };
  }
  const daten = (S) => S.ext[ID] || (S.ext[ID] = sanitize());
  // Restliche Spielzeit einer Vorstellung (Sekunden Spielzeit)
  function rest(S, o) {
    const s = o.state;
    if (!s._spiel) return 0;
    const dauer = o.type === BUDE ? DAUER_BUDE : DAUER_BUEHNE;
    return Math.max(0, dauer - (jetzt(S) - (s._t0 || 0)));
  }
  // Läuft Musik in der Nähe? (Radio an oder jemand spielt ein Instrument; musik weich)
  function musikDa(S, o) {
    const loc = ort(o);
    for (const x of S.objects) {
      if (ort(x) !== loc || !x.state || !x.state.on) continue;
      if (PS.World.hasTag(x, 'radio') && Math.abs(x.x - o.x) < 220) return true;
    }
    const m = PS.Packs.api('musik');
    if (m && typeof m.spielt === 'function') {
      for (const c of S.chars) if (ort(c) === loc && m.spielt(S, c)) return true;
    }
    return false;
  }
  // Schaut diese Figur gerade bei o zu? (Aktion zuschauen oder auf einer Bank in der Nähe)
  function schautZu(S, z, o) {
    const b = z._buehne;
    if (b && b.schaut === o.id) return true;
    if (z.mode === 'use' && z.use) {
      const bank = PS.Sim.findObj(S, z.use.objId);
      if (bank && bank.type === BANK && ort(bank) === ort(o) && bank.level === o.level && Math.abs(bank.x - o.x) < 110) return true;
    }
    return false;
  }
  // Wer spielt die Puppe auf Seite w (0/1)? Die Figur auf diesem Platz, sonst die erste
  function spielerFuer(S, o, w) {
    const occ = o.occ;
    if (!occ) return null;
    const id = occ[w] || occ[0] || occ[1];
    return id ? PS.Sim.findChar(S, id) : null;
  }

  // ---
  // Puppen zeichnen. (x, y) = linke obere Ecke des Kopfes (7×6), Körper 7×6 darunter.
  function puppe(i, x, y, mund) {
    const A = PS.Art, R = A.R, P = A.P, box = A.box;
    const p = PUPPEN[i];
    box(x, y + 6, 7, 6, p.kleid);
    R(x + 2, y + 7, 3, i === 0 ? 4 : 1, p.kleidH);
    P(x - 1, y + 8, p.hand); P(x + 7, y + 8, p.hand);
    box(x, y, 7, 6, p.kopf);
    let ey = y + 2;
    switch (i) {
      case 0:   // Drache: weiche Hörnchen, helle Schnauze
        P(x + 1, y - 1, HORN); P(x + 5, y - 1, HORN);
        R(x + 2, y + 4, 3, 1, DRACHE_H);
        break;
      case 1:   // Prinzessin: Krone, lange Haare
        R(x + 1, y + 1, 5, 1, HAAR_GELB); R(x - 1, y + 1, 1, 5, HAAR_GELB); R(x + 7, y + 1, 1, 5, HAAR_GELB);
        R(x + 1, y - 1, 5, 1, GOLD); P(x + 1, y - 2, GOLD); P(x + 3, y - 2, GOLD); P(x + 5, y - 2, GOLD);
        ey = y + 3;
        break;
      case 2:   // Froschkönig: Augenhügel, kleine Krone
        box(x, y - 2, 3, 3, FROSCH); box(x + 4, y - 2, 3, 3, FROSCH);
        R(x + 2, y - 3, 3, 1, GOLD); P(x + 3, y - 4, GOLD);
        ey = y - 1;
        break;
      case 3:   // Oma: grauer Dutt, Tuch mit Punkten
        R(x + 1, y + 1, 5, 1, GRAU); R(x + 2, y - 2, 3, 2, GRAU);
        P(x + 1, y + 9, C.white); P(x + 5, y + 9, C.white);
        ey = y + 3;
        break;
      default:  // Igel: Stacheln rundherum, Stupsnase
        R(x - 1, y - 1, 9, 2, STACHEL); P(x, y - 2, STACHEL); P(x + 3, y - 2, STACHEL); P(x + 6, y - 2, STACHEL);
        R(x - 1, y + 1, 1, 3, STACHEL); R(x + 7, y + 1, 1, 3, STACHEL);
        P(x + 3, y + 3, C.ink);
    }
    // Augen, Bäckchen, Mund
    if (i === 2) { P(x + 1, ey, C.ink); P(x + 5, ey, C.ink); } else { P(x + 2, ey, C.ink); P(x + 4, ey, C.ink); }
    P(x + 1, y + 4, C.cheek); P(x + 5, y + 4, C.cheek);
    if (mund) R(x + 2, y + 4, 3, 1, MUND);
    else if (i === 2) R(x + 2, y + 4, 3, 1, C.ink);
    else P(x + 3, y + 5 - (i === 4 ? 1 : 0), C.ink);
  }

  // Kleine Handpuppe an der Hand (x, y = Hand, 2×2), höchstens 9 Rechtecke
  function mini(i, x, y) {
    const A = PS.Art, R = A.R, P = A.P, box = A.box;
    const p = PUPPEN[i];
    R(x - 1, y - 1, 5, 3, p.kleid);
    box(x - 1, y - 6, 5, 5, p.kopf);
    if (i === 0) { P(x - 1, y - 7, HORN); P(x + 3, y - 7, HORN); }
    else if (i === 1) { R(x - 1, y - 7, 5, 1, GOLD); P(x + 1, y - 8, GOLD); }
    else if (i === 2) { R(x, y - 7, 3, 1, GOLD); R(x, y - 3, 3, 1, C.ink); }
    else if (i === 3) R(x, y - 8, 3, 2, GRAU);
    else { R(x - 2, y - 7, 7, 2, STACHEL); P(x + 1, y - 3, C.ink); }
    P(x, y - 4, C.ink); P(x + 2, y - 4, C.ink);
  }

  // HD: große Puppe als Bild (Anker = linke obere Ecke des Kopfes, wie puppe())
  function puppeBild(i, x, y, mund) {
    const p = PUPPEN[i];
    PS.Art.spr(mund ? p.sprMund : p.spr, x, y);
  }
  // Kleine Handpuppe an der Hand: Bild item.buehne:<kurz> (Anker = Handpunkt, gespiegelt nach links), sonst mini()
  function miniBild(i, x, y, links) {
    const name = PUPPEN[i].sprHand;
    if (bildDa(name)) PS.Art.spr(name, x, y, !!links);
    else mini(i, x, y);
  }

  // Bildblase (11×10 mit Schwänzchen unten) mit einem Bild; HD: buehne:blase + icon.buehne:bild_<b>
  function blase(A, bx, by, nr) {
    if (bildDa(SPR_BLASE)) {
      A.spr(SPR_BLASE, bx, by);
      A.icon(BILD_ICON[nr] || BILD_ICON[HERZ], bx + 2, by + 1);
      return;
    }
    const R = A.R, b = BILD[BILDER[nr]] || BILD.herz;
    R(bx - 1, by - 1, 13, 12, C.ink);
    R(bx, by, 11, 10, C.white);
    R(bx + 4, by + 10, 2, 1, C.white);
    R(bx + 4, by + 11, 2, 1, C.ink);
    A.map(bx + 2, by + 1, b.rows, b.pal);
  }

  // ---
  // Zeichnen der Dinge
  // Wie weit ist der Vorhang der Bude offen? 0 zu … 1 offen (im Stück ganz offen); Stufe für das Bild: 0 zu,
  // 1 halb, 2 offen
  function budeOffen(s) { return s._spiel ? 1 : s.open > 0 ? U.clamp(s.open * 3, 0, 1) : 0; }
  function budeStufe(s) { const k = budeOffen(s); return k < 0.25 ? 0 : k < 0.75 ? 1 : 2; }
  // Puppen in der Bude (x, y = Ecke der Bude): im Stück zwei, nach dem Antippen eine, die hochhüpft und winkt.
  // z(i, px, py, mund) zeichnet eine Puppe (puppe als Rechtecke oder puppeBild)
  function budePuppen(x, y, s, S, z) {
    const brett = y + 22, t = S.time;
    if (s._spiel) {
      const auf = U.clamp((t - (s._startZ || 0)) * 3, 0, 1);
      const dt = t - (s._beatZ || 0), frisch = dt >= 0 && dt < 0.6;
      for (let k = 0; k < 2; k++) {
        const i = (k ? s._b : s._a) | 0;
        let dy = 0, mund = false;
        if (s._wer === 2) dy = frisch ? 2 : 0;                                  // Verbeugung
        else if (s._wer === k && frisch) { const f = Math.floor(dt * 8) % 2; dy = -1 - f; mund = !f; }
        else dy = Math.round(Math.sin(t * 3 + k * 2) * 0.6);
        z(ring(i, PUPPEN.length), x + 7 + k * 9, brett - Math.round(auf * 12) + dy, mund);
      }
    } else if (s.open > 0) {
      const hoch = U.clamp((1.6 - s.open) * 4, 0, 1) * U.clamp(s.open * 2.5, 0, 1);
      const winkt = Math.floor(t * 4) % 2;
      z(ring(s.figur, PUPPEN.length), x + 11, brett - Math.round(hoch * 12) - winkt, !!winkt);
    }
  }

  // Puppentheater 30×40: Pfosten, Giebel mit Zacken, Öffnung mit Tuch, Puppen, Vorhänge, Spielbrett, Vorderwand
  // (Rückfall ohne Bild, H3 löscht es)
  function zeichneBude(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P, box = A.box;
    const brett = y + 22;
    box(x, y + 5, 4, h - 5, HOLZ);
    box(x + w - 4, y + 5, 4, h - 5, HOLZ);
    R(x + 4, y + 6, w - 8, 16, TUCH);
    P(x + 9, y + 9, TUCH_STERN); P(x + 20, y + 11, TUCH_STERN);
    const offen = budeOffen(s);
    budePuppen(x, y, s, S, puppe);
    // Vorhänge (zu: 11 px je Seite, offen: 3 px)
    const hv = Math.round(11 - offen * 8);
    R(x + 4, y + 6, hv, 16, VORHANG); R(x + w - 4 - hv, y + 6, hv, 16, VORHANG);
    R(x + 3 + hv, y + 6, 1, 16, VORHANG_D); R(x + w - 4 - hv, y + 6, 1, 16, VORHANG_D);
    // Giebel mit goldenen Zacken und Stern
    box(x - 1, y, w + 2, 7, ROT);
    R(x, y + 1, w, 1, ROT_H);
    for (let i = 0; i < 6; i++) R(x + 1 + i * 5, y + 6, 3, 1, GOLD);
    R(x + 14, y - 2, 2, 2, GOLD);
    // Spielbrett und Vorderwand mit Sternen
    box(x - 1, brett, w + 2, 3, HOLZ_H);
    box(x + 1, brett + 3, w - 2, h - 25, FRONT);
    R(x + 2, brett + 4, w - 4, 1, FRONT_H);
    for (let k = 0; k < 3; k++) {
      const cx = x + 7 + k * 8, cy = brett + 9 + (k % 2) * 3;
      R(cx - 1, cy, 3, 1, GOLD); R(cx, cy - 1, 1, 3, GOLD);
    }
    R(x + 2, y + h - 3, w - 4, 1, FRONT_D);
  }

  // Wie weit ist der Bühnenvorhang zu? 0 offen … 1 zu (Finale: zu und wieder auf)
  function vorhangZu(s, S) {
    const t = S.time;
    if (s._finZ != null && t >= s._finZ && t - s._finZ < 1.8) {
      const p = (t - s._finZ) / 1.8;
      return p < 0.3 ? p / 0.3 : p < 0.6 ? 1 : Math.max(0, 1 - (p - 0.6) / 0.4);
    }
    if (s._spiel) return 0;
    const ziel = s.on ? 0 : 1;
    if (s._tapZ != null && t >= s._tapZ && t - s._tapZ < 0.5) {
      const p = (t - s._tapZ) / 0.5;
      return ziel ? p : 1 - p;
    }
    return ziel;
  }
  // Vorhangstufe der Bühne für das Bild (höchstens 4 Stufen, plan/04 §2.3): 0 zu, 1 halbzu, 2 halboffen, 3 offen
  const buehneStufe = (k) => (k >= 0.84 ? 0 : k >= 0.5 ? 1 : k >= 0.17 ? 2 : 3);

  function vorhangHaelfte(x0, y0, bw, bh, rechts) {
    const R = PS.Art.R;
    R(x0, y0, bw, bh, VORHANG);
    for (let f = x0 + 2; f < x0 + bw - 1; f += 3) R(f, y0, 1, bh, VORHANG_D);
    R(rechts ? x0 : x0 + bw - 1, y0, 1, bh, VORHANG_H);      // Lichtkante zur Mitte
  }

  // Bühne 44×40: Kulisse mit Sternen, rote Säulen, Vorhang, Volant mit Zacken, Podest mit Rampenlicht
  function zeichneBuehne(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P, box = A.box;
    const fl = y + h - 8;
    R(x + 3, y + 5, w - 6, fl - y - 5, KULISSE);
    P(x + 9, y + 11, KULISSE_STERN); P(x + 22, y + 9, KULISSE_STERN); P(x + 34, y + 14, KULISSE_STERN);
    box(x, y + 3, 4, fl - y - 3, ROT_D); R(x + 1, y + 4, 1, fl - y - 5, ROT);
    box(x + w - 4, y + 3, 4, fl - y - 3, ROT_D); R(x + w - 3, y + 4, 1, fl - y - 5, ROT);
    const k = vorhangZu(s, S);
    const half = Math.round(4 + k * 14);
    vorhangHaelfte(x + 4, y + 6, half, fl - y - 6, false);
    vorhangHaelfte(x + w - 4 - half, y + 6, half, fl - y - 6, true);
    if (k < 0.5) { R(x + 4, y + 18, half, 1, GOLD); R(x + w - 4 - half, y + 18, half, 1, GOLD); }   // Raffbänder
    box(x - 1, y, w + 2, 6, ROT);
    R(x, y + 1, w, 1, ROT_H);
    for (let i = 0; i < 7; i++) R(x + 3 + i * 6, y + 6, 3, 1, GOLD);
    box(x, fl, w, 8, HOLZ);
    R(x + 1, fl + 1, w - 2, 1, HOLZ_H);
    R(x + 1, fl + 5, w - 2, 1, HOLZ_D);
    const an = !!(s._spiel || s.on);
    for (let i = 0; i < 5; i++) R(x + 5 + i * 8, fl + 2, 2, 2, an ? RAMPE_AN : RAMPE_AUS);
  }

  // Scheinwerfer 10×20 auf Dreibein; die Linse zeigt zur nächsten Bühne (s._seite aus tickSlow)
  function zeichneLicht(x, y, w, h, s) {
    const A = PS.Art, R = A.R, box = A.box;
    const links = s._seite === -1;
    R(x + 4, y + 8, 2, 10, STAHL_D);
    R(x + 1, y + 17, 2, 1, STAHL_D); R(x + 7, y + 17, 2, 1, STAHL_D);
    R(x, y + 18, 2, 2, C.ink); R(x + 8, y + 18, 2, 2, C.ink); R(x + 4, y + 18, 2, 2, C.ink);
    R(x + 3, y, 4, 1, STAHL_D);
    box(links ? x + 2 : x + 1, y + 1, 7, 7, STAHL);
    R(links ? x + 3 : x + 2, y + 2, 5, 1, STAHL_H);
    const lx = links ? x : x + 8;
    R(lx, y + 2, 2, 5, C.ink);
    R(links ? x : x + 9, y + 3, 1, 3, s.on ? FARBEN[(s.farbe | 0) % FARBEN.length || 1] : C.glass);
  }

  // Zuschauerbank 28×10 mit zwei Kissen (variant = Kissenfarbe)
  function zeichneBank(x, y, w, h, s) {
    const A = PS.Art, R = A.R, P = A.P, box = A.box;
    const v = ring(s.variant, KISSEN.length);
    R(x + 2, y + 6, 2, 4, HOLZ_D); R(x + w - 4, y + 6, 2, 4, HOLZ_D);
    box(x, y + 3, w, 4, HOLZ);
    R(x + 1, y + 4, w - 2, 1, HOLZ_H);
    box(x + 2, y, 11, 4, KISSEN[v]); box(x + 15, y, 11, 4, KISSEN[v]);
    R(x + 3, y + 1, 9, 1, KISSEN_H[v]); R(x + 16, y + 1, 9, 1, KISSEN_H[v]);
    P(x + 7, y + 2, KISSEN_D[v]); P(x + 20, y + 2, KISSEN_D[v]);
  }

  // Puppe, die beim Antippen aus dem Korb hüpft und winkt (x, y = Ecke des Korbs); z wie bei budePuppen.
  // Liefert true, wenn eine Puppe gezeichnet wurde.
  function korbPuppe(x, y, s, S, z) {
    if (!(s.open > 0)) return false;
    const hoch = U.clamp((1.5 - s.open) * 4, 0, 1) * U.clamp(s.open * 2.5, 0, 1);
    const winkt = Math.floor(S.time * 4) % 2;
    z(ring(s.figur, PUPPEN.length), x + 4, y + 4 - Math.round(hoch * 9) - winkt, !!winkt);
    return true;
  }

  // Puppenkorb 16×11: drei Köpfchen schauen heraus; beim Antippen hüpft eine Puppe hoch (Rückfall ohne Bild)
  function zeichneKorb(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P, box = A.box;
    korbPuppe(x, y, s, S, puppe);
    R(x + 2, y + 2, 3, 3, DRACHE); P(x + 3, y + 3, C.ink);
    R(x + 6, y + 1, 4, 4, HAUT); R(x + 6, y + 1, 4, 1, HAAR_GELB); P(x + 7, y + 3, C.ink);
    R(x + 11, y + 2, 3, 3, STACHEL); P(x + 12, y + 3, C.ink);
    box(x, y + 4, w, h - 4, KORBF);
    R(x + 1, y + 5, w - 2, 1, KORB_H);
    R(x + 1, y + 7, w - 2, 1, KORB_D); R(x + 1, y + 9, w - 2, 1, KORB_D);
    for (let i = x + 3; i < x + w - 2; i += 4) R(i, y + 6, 1, 4, KORB_D);
  }

  // ---
  // HD: Bild je Ding (type.sprite), Bewegtes im overlay (plan/04 §5.4), Leucht-Bilder nachts (glowSprite).
  // Bude: Vorhangstufe; die Puppen hüpfen zwischen Tuch und Vorderseite: Bude → Puppen → Bude.<stufe>.vorn
  const budeBild = (o) => SPR_BUDE[budeStufe(o.state)];
  function budeOverlay(x, y, w, h, s, S) {
    const st = budeStufe(s);
    if (!st) return;                                   // Vorhang zu: die Puppen sind dahinter
    budePuppen(x, y, s, S, puppeBild);
    PS.Art.spr(SPR_BUDE_VORN[st], x, y + h);
  }
  // Bühne: Vorhangstufe aus vorhangZu, Rampenlichter an, solange der Vorhang offen sein soll oder gespielt wird
  const rampeAn = (s) => !!(s._spiel || s.on);
  const buehneBild = (o, S) => SPR_BUEHNE[buehneStufe(vorhangZu(o.state, S))][rampeAn(o.state) ? 1 : 0];
  const buehneGlanz = (o) => (rampeAn(o.state) ? SPR_BUEHNE_GLANZ : null);
  // Scheinwerfer: Farbe (aus = 0) und Seite der Linse (s._seite aus tickSlow)
  const lichtFarbe = (s) => (s.on ? ring(s.farbe, FARBEN.length) || 1 : 0);
  const lichtSeite = (s) => (s._seite === -1 ? 1 : 0);
  const lichtBild = (o) => SPR_LICHT[lichtFarbe(o.state)][lichtSeite(o.state)];
  function lichtGlanz(o) {
    const f = lichtFarbe(o.state);
    return f ? SPR_LICHT_GLANZ[f][lichtSeite(o.state)] : null;
  }
  // Bank: Kissenfarbe
  const bankBild = (o) => SPR_BANK[ring(o.state.variant, KISSEN.length)];
  // Korb: hüpft eine Puppe heraus, liegt sie hinter dem Korb: Korb → Puppe → Korb noch einmal darüber
  function korbOverlay(x, y, w, h, s, S) {
    if (korbPuppe(x, y, s, S, puppeBild)) PS.Art.spr(KORB, x, y + h);
  }

  // ---
  // Vorstellung: Beginn, Takt, Ende
  // Lichtpunkt eines Scheinwerfers: Bühne → Oberkörper der Auftretenden (allein: genau auf sie), Puppentheater
  // → Puppenköpfe
  function zielSetzen(S, l, o) {
    const r = rect(o), s = l.state, occ = o.occ || [];
    const solo = o.type === BUEHNE && (occ[0] ? !occ[1] : occ[1]) ? PS.Sim.findChar(S, occ[0] || occ[1]) : null;
    s._zx = solo ? solo.x : r.x + r.w / 2;
    s._zy = o.type === BUEHNE ? r.y + r.h - 22 : r.y + 13;
    s._seite = s._zx < l.x + 5 ? -1 : 1;
  }
  function scheinwerferAn(S, o) {
    const loc = ort(o);
    for (const l of S.objects) {
      if (l.type !== LICHT || ort(l) !== loc || l.level !== o.level || l.held) continue;
      if (Math.abs(l.x - o.x) > 170) continue;
      const s = l.state;
      if (!s.on) { s.on = true; s.farbe = 1; s._auto = 1; }
      s._autoAus = 0;
      zielSetzen(S, l, o);
    }
  }

  function beginn(S, o, c) {
    const s = o.state;
    s._spiel = 1;
    s._t0 = jetzt(S);
    s._startZ = S.time;
    s._finZ = null;
    scheinwerferAn(S, o);
    const r = rect(o);
    puff(S, o, 'sparkle', r.x + r.w / 2, r.y + 6, 6, { spread: r.w / 2 - 2 });
    sfx(S, o, K_FANFARE, { volume: 0.8 });
    PS.emit(EV_VORSTELLUNG, { S, o, c, art: 'start', zuschauer: 0 });
  }

  // Puppentheater: ein Takt des Stücks (aus der fx der Spieler-Pose; zwei Spieler machen es nicht schneller)
  function takt(S, o, c) {
    const s = o.state;
    if (!s._spiel) return;
    const now = jetzt(S);
    if (now - (typeof s._beatT === 'number' ? s._beatT : -1e9) < TAKT - 0.05) return;
    s._beat = typeof s._beat === 'number' ? s._beat + 1 : 0;
    s._beatT = now;
    s._beatZ = S.time;
    const st = STUECKE[ring(s._stueck, STUECKE.length)];
    if (s._beat < st.length) { s._bild = st[s._beat]; s._wer = s._beat % 2; }
    else { s._bild = HERZ; s._wer = 2; }
    if (!sichtbar(S, o)) return;
    const r = rect(o);
    const px = s._wer === 2 ? r.x + r.w / 2 : r.x + 10 + s._wer * 9;
    const p = PUPPEN[(s._wer === 1 ? s._b : s._a) | 0] || PUPPEN[0];
    if (s._wer === 2) {
      sfx(S, o, K_POP, { volume: 0.6, pitch: 0.9 });
      puff(S, o, 'heart', px, r.y + 6, 2, { spread: 8, vy: -16 });
    } else {
      sfx(S, o, K_STIMME, { pitch: p.stimme, volume: 0.7 });
      const sp = spielerFuer(S, o, s._wer) || c;
      if (sp) sp.talkT = Math.max(sp.talkT || 0, 0.6);
      const e = EFFEKT[BILDER[s._bild]];
      if (e) PS.Sim.puff(S, o.loc, e[0], px, r.y + 8, e[1], { spread: 3, vy: -14, life: 1.3, color: e[2] || undefined });
    }
  }

  // Bühne: Nummer für einen Auftritt wählen
  function nummerFuer(S, o, c) {
    if (musikDa(S, o)) return TANZEN;
    const v = PS.Packs.api('verkleiden');
    if (v && typeof v.kostuem === 'function') {
      const k = v.kostuem(S, c);
      if (k && ROLLE[k] != null) return ROLLE[k];
    }
    return ring(o.state.nummer, NORMAL);
  }

  // Wer von selbst auftritt, zieht manchmal vorher ein Kostüm an (nur mit verkleiden)
  function kostuemAnziehen(S, c) {
    const v = PS.Packs.api('verkleiden');
    if (!v || typeof v.anziehen !== 'function' || typeof v.kostuem !== 'function' || v.kostuem(S, c)) return;
    if (!((c.cmdT || 0) > 3) || !U.chance(0.35)) return;
    const alle = typeof v.kostueme === 'function' ? v.kostueme() : KOSTUEM_GRATIS;
    const frei = KOSTUEM_GRATIS.filter((k) => alle.indexOf(k) >= 0);
    if (frei.length) v.anziehen(S, c, U.pick(frei), { auto: true });
  }

  // Bühne: ein Takt des Auftritts (fx der Auftritt-Pose). o = Bühne; beim Vorführen ohne Bühne null
  function auftrittTakt(S, o, c) {
    const wo = o || c;
    if (!sichtbar(S, wo)) return;
    const s = o ? o.state : rolle(c), loc = c.loc, nr = rolle(c).nummer, x = c.x, y = c.y - 26;
    switch (nr) {
      case SINGEN:
        PS.Sim.puff(S, loc, 'note', x + 5, y, 1, { vy: -16, life: 1.4 });
        PS.Sim.say(c, 'happy', 2);
        break;
      case ZAUBERN:
        PS.Sim.puff(S, loc, 'sparkle', x + 7, y + 4, 5, { spread: 4, color: C.yellow });
        if (U.chance(0.4)) PS.Sim.puff(S, loc, 'flower', x + 7, y + 2, 1, { vy: -14 });
        PS.Sim.sfx('sparkle', { volume: 0.5, at: wo });
        break;
      case HAMPELN: case STAMPFEN:
        PS.Sim.sfx(K_STAMPF, { volume: 0.5, pitch: nr === STAMPFEN ? 0.8 : 1.1, at: wo });
        PS.Sim.puff(S, loc, 'star', x, y, 1, { vy: -14 });
        break;
      case SCHWEBEN:
        PS.Sim.puff(S, loc, 'sparkle', x, c.y - 4, 3, { spread: 5, vy: -8, color: C.pink });
        break;
      case WINKEN:
        PS.Sim.puff(S, loc, 'sparkle', x, y - 2, 2, { spread: 4, color: C.yellow });
        if (U.chance(0.4)) PS.Sim.say(c, 'excited', 2);
        break;
      default:
        PS.Sim.puff(S, loc, 'note', x, y, 1, { vy: -16, life: 1.4 });
    }
    // Das Publikum klatscht zwischendurch (höchstens alle 2,5 s)
    const now = jetzt(S);
    if (now - (s._klatschT || -99) < 2.5) return;
    let k = 0;
    for (const z of S.chars) {
      if (z === c || !(o ? schautZu(S, z, o) : z._buehne && z._buehne.schaut === 'figur:' + c.id)) continue;
      rolle(z).klatsch = (z.anim || 0) + 0.9; k++;
    }
    if (k) { s._klatschT = now; PS.Sim.sfx(K_KLATSCH, { volume: 0.5, at: wo }); }
  }

  // Ende einer Vorstellung: Vorhang fällt und geht auf, Verbeugung, Jubel, Konfetti
  function jubeln(S, z, c) {
    const b = rolle(z);
    b.klatsch = (z.anim || 0) + 2.4;
    z.needs.fun = Math.min(100, z.needs.fun + 6);
    if (c) PS.Life.bump(S, z, c, 2);
    PS.Feelings.cause(S, z, 'gluecklich', { staerke: 1, quelle: ID });
    if (PS.Sim.isVisible(S, ort(z))) PS.Sim.puff(S, z.loc, 'heart', z.x, z.y - 20, 1, { vy: -14 });
  }

  function finale(S, o, c) {
    const s = o.state, d = daten(S);
    s._finZ = S.time;
    d.vorstellungen = Math.min(1e6, d.vorstellungen + 1);
    let n = 0;
    for (const z of S.chars) {
      if (z === c || ort(z) !== ort(o)) continue;
      if (schautZu(S, z, o)) { n++; jubeln(S, z, c); }
    }
    const r = rect(o);
    puff(S, o, KONFETTI, r.x + r.w / 2, r.y + 4, 12, { spread: r.w / 2, vy: -36, g: 70, life: 2.2, floor: boden(o) - 1 });
    sfx(S, o, n ? K_APPLAUS : K_FANFARE, { volume: n ? 0.9 : 0.7 });
    if (c) {
      verbeugen(S, c, o);
      PS.Feelings.cause(S, c, o.type === BUEHNE ? 'stolz' : 'verspielt', { staerke: n ? 3 : 2, quelle: ID });
      c.needs.fun = Math.min(100, c.needs.fun + 4);
    }
    // Scheinwerfer, die die Vorstellung angemacht hat, gehen nach der Verbeugung wieder aus
    for (const l of S.objects) if (l.type === LICHT && l.state._auto) l.state._autoAus = jetzt(S) + 3;
    PS.emit(EV_VORSTELLUNG, { S, o, c, art: 'ende', zuschauer: n });
  }

  // use.start/end der beiden Bühnen-Dinge
  function budeStart(S, c, o) {
    const s = o.state;
    const eigene = istPuppe(c.item) ? PUPPE_NR[c.item] : -1;
    if (!s._spiel) {
      s.stueck = ((s.stueck | 0) + 1) % STUECKE.length;          // Durchwechseln: jedes Mal ein anderes Stück
      s._stueck = s.stueck;
      s._a = eigene >= 0 ? eigene : ring(s.figur, PUPPEN.length);
      s._b = (s._a + 1) % PUPPEN.length;                          // zwei verschiedene, gut unterscheidbare Puppen
      s._beat = -1;
      s._beatT = -1e9;
      s._wer = 0;
      s._bild = PUPPEN[s._a].liebNr;
      beginn(S, o, c);
      sfx(S, o, K_POP, { volume: 0.7 });
    } else if (eigene >= 0 && eigene !== s._a) {
      s._b = eigene;                                              // zweite Spielerin bringt ihre Puppe mit
    }
  }
  // Wer fertig ist, verbeugt sich; die letzte Figur beendet die Vorstellung (Finale)
  function verbeugen(S, c, o) {
    PS.Sim.busy(S, c, { dur: 1.8, pose: P_VERBEUGUNG, action: A_VERBEUGEN, data: { obj: o.id, n: 0 } });
  }
  function budeEnde(S, c, o, interrupted) {
    const s = o.state;
    if (besetzt(o) || !s._spiel) { if (!interrupted && s._spiel) verbeugen(S, c, o); return; }   // die andere spielt weiter
    s._spiel = 0;
    if (!interrupted) finale(S, o, c);
  }
  function buehneStart(S, c, o) {
    const s = o.state;
    if (!s._spiel) {
      kostuemAnziehen(S, c);
      s._nummer = nummerFuer(S, o, c);
      s.nummer = ((s.nummer | 0) + 1) % NORMAL;                   // nächster Auftritt: nächste Nummer
      s.on = true;                                                // Vorhang bleibt danach offen
      beginn(S, o, c);
    }
    rolle(c).nummer = s._nummer == null ? TANZEN : s._nummer;
    c.dir = 1;
  }
  function buehneEnde(S, c, o, interrupted) {
    const s = o.state;
    if (besetzt(o) || !s._spiel) { if (!interrupted && s._spiel) verbeugen(S, c, o); return; }
    s._spiel = 0;
    if (!interrupted) finale(S, o, c);
  }

  // ---
  // Antippen (ohne Figur): jedes Ding antwortet sofort mit Bild und Ton
  function tapBude(S, o, r) {
    const s = o.state;
    if (s._spiel) {                                               // während des Stücks: Puppen hüpfen, Funkeln
      s.wiggle = 0.6;
      sfx(S, o, K_POP, { volume: 0.6, pitch: 1.2 });
      puff(S, o, 'sparkle', r.cx, r.y + 8, 4, { spread: 8 });
      return;
    }
    s.figur = ring(s.figur + 1, PUPPEN.length);   // Durchwechseln
    s.open = 1.6;
    s._tapZ = S.time;
    sfx(S, o, K_POP, { volume: 0.8 });
    sfx(S, o, K_STIMME, { pitch: PUPPEN[s.figur].stimme, volume: 0.7 });
    puff(S, o, 'sparkle', r.cx, r.y + 8, 4, { spread: 6 });
  }
  function tapBuehne(S, o, r) {
    const s = o.state;
    if (s._spiel) {
      sfx(S, o, K_KLATSCH, { volume: 0.6 });
      puff(S, o, KONFETTI, r.cx, r.y + 6, 6, { spread: 14, vy: -30, g: 70, life: 1.6, floor: r.y + r.h - 8 });
      return;
    }
    s.on = !s.on;
    s._tapZ = S.time;
    sfx(S, o, K_VORHANG, { volume: 0.8 });
    if (s.on) puff(S, o, 'sparkle', r.cx, r.y + 10, 5, { spread: 14 });
  }
  function tapLicht(S, o, r) {
    const s = o.state;
    s.farbe = ring(s.farbe + 1, FARBEN.length);   // aus → warm → rosa → türkis → lila
    s.on = s.farbe > 0;
    s._auto = 0;
    s._autoAus = 0;
    sfx(S, o, s.on ? K_LICHT : 'lamp', { volume: 0.8 });
    if (s.on) puff(S, o, 'sparkle', s._seite === -1 ? r.x : r.x + r.w, r.y + 4, 3, { spread: 2, color: FARBEN[s.farbe] });
  }
  function tapBank(S, o, r) {
    const s = o.state;
    s.variant = ring(s.variant + 1, KISSEN.length);
    s.wiggle = 1;
    sfx(S, o, 'pop', { volume: 0.7, pitch: 0.9 });
    puff(S, o, 'sparkle', r.cx, r.y, 4, { spread: 10, color: KISSEN[s.variant] });
  }
  function tapKorb(S, o, r) {
    const s = o.state;
    s.figur = ring(s.figur + 1, PUPPEN.length);
    s.open = 1.5;
    sfx(S, o, K_POP, { volume: 0.7, pitch: 1.1 });
    sfx(S, o, K_STIMME, { pitch: PUPPEN[s.figur].stimme, volume: 0.6 });
    puff(S, o, 'sparkle', r.cx, r.y, 3, { spread: 5 });
  }

  // Figur auf den Korb ziehen: sie bekommt die nächste Handpuppe (eine Puppe in der Hand wird getauscht)
  function puppeGeben(S, c, i) {
    if (!c) return false;
    i = ring(i, PUPPEN.length);
    if (c.item && istPuppe(c.item)) PS.Sim.take(S, c);
    if (c.item) return false;
    if (!PS.Sim.give(S, c, PUPPEN[i].id, { data: null })) return false;
    if (PS.Sim.isVisible(S, ort(c))) {
      PS.Sim.puff(S, c.loc, 'sparkle', c.x, c.y - 16, 6, { spread: 6 });
      PS.Sim.sfx(K_STIMME, { pitch: PUPPEN[i].stimme, volume: 0.7, at: c });
    }
    PS.Feelings.cause(S, c, 'verspielt', { staerke: 1, quelle: ID });
    return true;
  }
  function korbNimmt(S, o, c) {
    const s = o.state;
    if (c.item && !istPuppe(c.item)) return false;                 // andere Hand-Dinge: wie sonst benutzen
    const i = ring(s.figur + 1, PUPPEN.length);
    if (!puppeGeben(S, c, i)) return false;
    s.figur = i;
    s.open = 1.5;
    return true;
  }

  // ---
  // Lichtkegel (bei Tag als Render-Hook hinter den Figuren, nachts über glow nach der Abdunklung), Bildblasen.
  // Nachts addiert der Kegel Licht ('lighter'), statt wie Nebel über den Figuren zu liegen.
  function kegel(A, g, S, o, nacht) {
    const s = o.state, r = rect(o);
    const links = s._seite === -1;
    const lx = links ? r.x : r.x + r.w, ly = r.y + 4;
    const ziel = typeof s._zx === 'number';
    const tx = ziel ? s._zx : lx + (links ? -40 : 40);
    const ty = ziel && typeof s._zy === 'number' ? s._zy : boden(o) - 12;
    const col = FARBEN[(s.farbe | 0) % FARBEN.length || 1];
    g.globalAlpha = nacht ? 0.1 : 0.14;
    if (nacht) g.globalCompositeOperation = 'lighter';
    try {
      // HD: auf Halbpixel (R2), der Kegel bleibt Code (Überblendung)
      const N = 8, dx = (tx - lx) / N, sw = Math.max(2, Math.ceil(Math.abs(dx)) + 1);
      for (let k = 1; k < N; k++) {
        const cx = lx + dx * k, cy = ly + (ty - ly) * k / N, hh = 1 + k * 1.1;
        A.R2(cx - sw / 2, cy - hh, sw, hh * 2, col);
      }
      // Lichtpunkt: zwei überlappende Rechtecke wirken rund und in der Mitte heller
      A.R2(tx - 6, ty - 10, 12, 20, col);
      A.R2(tx - 9, ty - 7, 18, 14, col);
    } finally {
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';   // der Kern setzt nur globalAlpha zurück
    }
  }

  // Selbstleuchtendes bleibt nachts hell (03 §1.8): Typ-Feld glow, das der Kern nachts in seinem Glanz-Durchgang
  // (PS.Z.GLOW, nach der Abdunklung) nur für sichtbare Dinge aufruft. Alpha und Mischmodus setzt der Kern zurück.
  function glanzLicht(x, y, w, h, s, S, o) {
    if (!s.on) return;
    const A = PS.Art, g = A.g(), lx = s._seite === -1 ? x : x + 9;
    kegel(A, g, S, o, true);
    if (!bildDa(lichtGlanz(o))) A.R(lx, y + 3, 1, 3, FARBEN[(s.farbe | 0) % FARBEN.length || 1]);   // HD: glowSprite
    g.globalAlpha = 0.18;
    A.R(lx - 3, y, 7, 9, C.lightWarm);
    g.globalAlpha = 1;
  }
  function glanzBuehne(x, y, w, h, s) {
    if (!s.on && !s._spiel) return;
    const A = PS.Art, g = A.g(), fl = y + h - 8;
    if (!bildDa(SPR_BUEHNE_GLANZ)) for (let k = 0; k < 5; k++) A.R(x + 5 + k * 8, fl + 2, 2, 2, RAMPE_AN);   // HD: glowSprite
    g.globalAlpha = 0.15;
    A.R(x + 2, fl - 6, w - 4, 6, C.lightWarm);
    g.globalAlpha = 1;
  }

  const render = [
    {
      // hinter den Figuren: der Lichtfleck liegt auf Vorhang und Wand, die Auftretenden bleiben klar
      id: n('kegel'), z: PS.Z.ACTORS - 1, loc: null,
      draw(A, S, view) {
        if (PS.Sim.daylight(S.clock) < 0.5) return;                  // nachts zeichnet glow den Kegel
        const g = A.g(), list = S.objects, loc = view.loc;
        for (let i = 0; i < list.length; i++) {
          const o = list[i];
          if (o.type !== LICHT || !o.state.on || o.held || ort(o) !== loc) continue;
          kegel(A, g, S, o);
        }
        g.globalAlpha = 1;
      },
    },
    {
      // Bildblasen der Puppen: im Stück je Takt, beim Antippen das Lieblingsbild
      id: n('blasen'), z: PS.Z.BUBBLES, loc: null,
      draw(A, S, view) {
        const list = S.objects, loc = view.loc, t = S.time;
        for (let i = 0; i < list.length; i++) {
          const o = list[i];
          if ((o.type !== BUDE && o.type !== KORB) || o.held || ort(o) !== loc) continue;
          const s = o.state, r = rect(o);
          if (o.type === BUDE && s._spiel && s._bild != null) {
            const dt = t - (s._beatZ || 0);
            if (dt < 0.08 || dt > 0.85) continue;
            const bx = s._wer === 2 ? r.x + 9 : s._wer === 1 ? r.x + 21 : r.x - 3;
            blase(A, bx, r.y - 14, s._bild | 0);
          } else if (s.open > 0.35 && s.open < 1.35) {
            const p = PUPPEN[ring(s.figur, PUPPEN.length)];
            if (o.type === BUDE) blase(A, r.x + 19, r.y - 14, p.liebNr);
            else blase(A, r.x + 12, r.y - 22, p.liebNr);
          }
        }
      },
    },
  ];

  // ---
  // Posen
  const KLATSCH = [ARME[3], ARME[0]];
  function klatscht(c) { const b = c._buehne; return !!(b && b.klatsch > (c.anim || 0)); }

  const poses = {
    // Hinter der Bude: die Figur ist versteckt, ihre Puppen spielen (Takt über fx)
    [P_SPIELER]: {
      hidden: true, face: 'happy',
      fx: { every: TAKT, run(S, c, o) { takt(S, o, c); } },
    },
    // Auf der Bühne: Bewegung je Nummer (c._buehne.nummer)
    [P_AUFTRITT]: {
      arms(t, c) {
        const nr = c._buehne ? c._buehne.nummer : TANZEN;
        if (nr === SINGEN || nr === WINKEN) return ARME[2];
        if (nr === ZAUBERN) return arme(0, Math.floor(t * 1.5) % 2);
        if (nr === HAMPELN) { const k = Math.floor(t * 3) % 2; return arme(k, k); }
        if (nr === STAMPFEN || nr === SCHWEBEN) return ARME[3];
        const a = Math.floor(t * 3) % 2;
        return arme(a, 1 - a);
      },
      bob(t, c) {
        const nr = c._buehne ? c._buehne.nummer : TANZEN;
        if (nr === HAMPELN) return Math.floor(t * 3) % 2 ? -2 : 0;
        if (nr === STAMPFEN) return Math.floor(t * 2) % 2;
        if (nr === SCHWEBEN) return -2 - Math.round(Math.sin(t * 2));
        if (nr === TANZEN) return Math.round(Math.sin(t * 9));
        return 0;
      },
      face(c) {
        const nr = c._buehne ? c._buehne.nummer : TANZEN;
        if (nr === SINGEN) return Math.floor((c.anim || 0) * 4) % 2 ? 'open' : 'happy';
        return 'happy';
      },
      // Zauberstab bzw. Mikrofon in der Hand: HD-Bild pose.buehne:auftritt.over.* (Anker = Handpunkt)
      overlay(S, c, F) {
        const nr = c._buehne ? c._buehne.nummer : TANZEN, A = PS.Art, R = A.R, h = F.handR;
        if (nr === ZAUBERN) {
          if (bildDa(SPR_ZAUBERSTAB)) A.spr(SPR_ZAUBERSTAB, h.x, h.y);
          else { R(h.x + 1, h.y - 4, 1, 4, C.woodDark); R(h.x, h.y - 6, 3, 2, C.yellow); }
        } else if (nr === SINGEN) {
          if (bildDa(SPR_MIKRO)) A.spr(SPR_MIKRO, h.x, h.y);
          else { R(h.x, h.y - 3, 2, 2, STAHL); R(h.x + 1, h.y - 1, 1, 2, STAHL_D); }
        }
      },
      // Beim Vorführen gibt es kein Objekt: noObj, dann ruft der Kern run mit o = null
      fx: { every: 0.8, noObj: true, run(S, c, o) { auftrittTakt(S, o, c); } },
    },
    // Zuschauen (auf dem Boden oder der Bank), klatscht bei Applaus; beim Vorführen ohne Objekt (noObj)
    [P_SITZ]: {
      sitting: true, face: 'happy', emote: false,
      arms(t, c) { return klatscht(c) ? KLATSCH[Math.floor(t * 6) % 2] : ARME[0]; },
      bob(t, c) { return klatscht(c) ? -(Math.floor(t * 6) % 2) : 0; },
      fx: { every: 2.4, noObj: true, run(S, c) { if (klatscht(c) && PS.Sim.isVisible(S, ort(c))) PS.Sim.puff(S, c.loc, 'heart', c.x, c.y - 18, 1, { vy: -12 }); } },
    },
    // Verbeugen nach der Vorstellung
    [P_VERBEUGUNG]: {
      face: 'happy', emote: false,
      arms() { return ARME[0]; },
      bob(t) { return 1 + (Math.floor(t * 2) % 2); },
    },
    // Mit einer Handpuppe spielen: die Hand mit der Puppe geht auf und ab
    [P_HANDPUPPE]: {
      face(c) { return Math.floor((c.anim || 0) * 3) % 2 ? 'open' : 'happy'; },
      arms(t) { return arme(0, Math.floor(t * 1.5) % 2 === 0); },
      overlay(S, c, F) {
        if (c.item || !c.use) return;                             // Hand-Ding zeichnet der Kern
        const o = PS.Sim.findObj(S, c.use.objId);
        if (o && o.type === KORB) miniBild(ring(o.state.figur, PUPPEN.length), F.handR.x, F.handR.y, c.dir < 0);
      },
      fx: { every: 1.6, run(S, c, o) {
        if (!PS.Sim.isVisible(S, ort(c))) return;
        const i = o && o.type === KORB ? (o.state.figur | 0) % PUPPEN.length : 0;
        PS.Sim.sfx(K_STIMME, { pitch: PUPPEN[i].stimme, volume: 0.5, at: c });
        if (U.chance(0.5)) PS.Sim.puff(S, c.loc, 'heart', c.x + 5, c.y - 30, 1, { vy: -12 });
      } },
    },
  };

  // ---
  // Hand-Dinge: die fünf Handpuppen. HD: sprite item.buehne:<kurz> (Anker = Handpunkt) für die Figuren-Ebenen
  // (hd/figuren); bis dahin ruft der Kern draw, das dasselbe Bild zeichnet (Rückfall: mini)
  const items = {};
  PUPPEN.forEach((p, i) => {
    items[p.id] = {
      sprite: p.sprHand,
      draw(x, y, dir) { miniBild(i, Math.round(x), Math.round(y), dir < 0); },
      use: { ads: { fun: 9 }, dur: 4, pose: P_HANDPUPPE },
      wert: 2, stages: ALLE, tags: ['spielzeug', 'puppe'],
    };
  });

  // ---
  // Aktionen
  function zuschauPlatz(S, o, c) {
    const L = PS.Loc.of(o), r = L.objRect(o);
    let k = 0;
    for (const z of S.chars) if (z !== c && z._buehne && z._buehne.schaut === o.id) k++;
    const seite = (c.x < r.x + r.w / 2) === (k % 2 === 0) ? -1 : 1;
    const ab = 9 + (k >> 1) * 11;
    return L.clampX(o.level, seite < 0 ? r.x - ab : r.x + r.w + ab);
  }

  const actions = {
    // Läuft im Ort eine Vorstellung, kommen freie Figuren und schauen zu
    [A_ZUSCHAUEN]: {
      band: 'wunsch', stages: ALLE, cooldown: 25,
      plan(S, c, ctx) {
        if (PS.Settings.get(ID, 'zuschauen') === false) return null;
        const list = (ctx && ctx.objects) || S.objects, loc = ort(c);
        let best = null, bd = 1e9;
        for (const o of list) {
          if (!istShow(o) || !o.state._spiel || ort(o) !== loc || o.held) continue;
          if (o.occ && o.occ.indexOf(c.id) >= 0) continue;
          if (rest(S, o) < 3) continue;
          const d = Math.abs(o.x - c.x) + (o.level !== c.level ? 120 : 0);
          if (d < bd) { bd = d; best = o; }
        }
        return best ? { score: Math.max(40, 64 - bd / 25), target: best.id } : null;
      },
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target);
        if (!o) return false;
        const x = zuschauPlatz(S, o, c);
        return PS.Sim.walkTo(S, c, { loc: ort(o), level: o.level, x }, { action: A_ZUSCHAUEN, obj: o.id });
      },
      arrive(S, c, goal) {
        const o = PS.Sim.findObj(S, goal.obj);
        if (!o) return;
        const r = rect(o);
        c.dir = c.x < r.x + r.w / 2 ? 1 : -1;
        const b = rolle(c);
        b.schaut = o.id;
        const dur = o.state._spiel ? rest(S, o) + 2.5 : 2;
        if (!o.state._spiel) b.klatsch = (c.anim || 0) + 1.5;                       // zu spät: Nachklatschen
        PS.Sim.busy(S, c, { dur: Math.max(2, Math.min(16, dur)), pose: P_SITZ, action: A_ZUSCHAUEN, data: { obj: o.id } });
      },
      done(S, c, data, interrupted) {
        const b = rolle(c);
        b.schaut = null;
        if (interrupted) return;
        c.needs.fun = Math.min(100, c.needs.fun + 8);
        PS.Feelings.cause(S, c, 'verspielt', { staerke: 1, quelle: ID });
      },
    },

    // Miteinander-Rad (weich): a führt b ein Kunststück vor; autonom selten
    [A_VORFUEHREN]: {
      band: 'wunsch', stages: ALLE, cooldown: 300,
      ring: { icon: n('vorhang'), on: 'char', minHerzen: 0, when: (S, a) => vorfuehrenPasst(S, a) },
      plan(S, c, ctx) {
        const list = (ctx && ctx.chars) || S.chars;
        let best = null, bd = 1e9;
        for (const b of list) {
          if (b === c || ort(b) !== ort(c) || b.level !== c.level || b.mode !== 'idle') continue;
          const d = Math.abs(b.x - c.x);
          if (d < bd && d < 140) { bd = d; best = b; }
        }
        return best ? { score: 14, target: best.id } : null;
      },
      run(S, a, plan) {
        const b = PS.Sim.findChar(S, plan.target);
        if (!b || b === a || ort(b) !== ort(a)) return false;
        const L = PS.Loc.of(b);
        const x = L.clampX(b.level, b.x + (a.x < b.x ? -16 : 16));
        return PS.Sim.walkTo(S, a, { loc: ort(b), level: b.level, x }, { action: A_VORFUEHREN, zu: b.id });
      },
      arrive(S, a, goal) {
        const b = PS.Sim.findChar(S, goal.zu);
        if (!b) return;
        a.dir = b.x >= a.x ? 1 : -1;
        rolle(a).nummer = U.randi(0, NORMAL - 1);
        if (PS.Sim.isVisible(S, ort(a))) PS.Sim.sfx(K_FANFARE, { volume: 0.6, at: a });
        PS.Sim.busy(S, a, { dur: 5, pose: P_AUFTRITT, action: A_VORFUEHREN, data: { zu: b.id } });
        if (b.mode === 'idle') {
          b.dir = -a.dir;
          rolle(b).schaut = 'figur:' + a.id;
          PS.Sim.busy(S, b, { dur: 5.5, pose: P_SITZ, action: A_ZUSCHAUEN, data: { figur: a.id } });
        }
      },
      done(S, a, data, interrupted) {
        if (interrupted) return;
        const b = PS.Sim.findChar(S, data.zu);
        a.needs.fun = Math.min(100, a.needs.fun + 8);
        PS.Feelings.cause(S, a, 'stolz', { staerke: 2, quelle: ID });
        if (!b || !b._buehne || b._buehne.schaut !== 'figur:' + a.id) return;
        jubeln(S, b, a);
        PS.Life.bump(S, a, b, 1);
        if (PS.Sim.isVisible(S, ort(a))) {
          PS.Sim.puff(S, a.loc, KONFETTI, a.x, a.y - 28, 6, { spread: 6, vy: -30, g: 70, life: 1.8, floor: a.y - 1 });
          PS.Sim.sfx(K_KLATSCH, { volume: 0.7, at: a });
        }
      },
    },

    // Verbeugen nach der Vorstellung (nur über busy, nie autonom gewählt)
    [A_VERBEUGEN]: {
      band: 'wunsch', cooldown: 0,
      plan() { return null; },
      run() { return false; },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        c.emote = { kind: 'happy', t: 0, dur: 1 };
        PS.Sim.say(c, 'excited', 2);
      },
    },
  };

  // Im Rad nur, wenn es hier passt: Bühne oder Puppentheater bis 160 px entfernt, oder a trägt ein Kostüm
  function vorfuehrenPasst(S, a) {
    for (const o of S.objects) {
      if (istShow(o) && !o.held && ort(o) === ort(a) && o.level === a.level && Math.abs(o.x - a.x) <= 160) return true;
    }
    const v = PS.Packs.api('verkleiden');
    return !!(v && typeof v.kostuem === 'function' && v.kostuem(S, a));
  }

  // ---
  // Klänge (alle weich; Spitzen unter den Grenzen aus 03 §4.2)
  const sounds = {
    // Stoffrascheln des Vorhangs
    [K_VORHANG](A, c, d, t, p, v) {
      return A.N(c, d, t, { ft: 'bandpass', f: 1900 * p, f2: 700 * p, gl: 0.4, q: 0.9, a: 0.06, h: 0.1, r: 0.25, v: 0.35 * v });
    },
    // kleine eigene Fanfare in C-Dur (C E G C)
    [K_FANFARE](A, c, d, t, p, v) {
      const f = [523, 659, 784, 1047];
      let end = t;
      for (let i = 0; i < 4; i++) {
        const last = i === 3;
        A.T(c, d, t + i * 0.1, { f: f[i] * 2 * p, a: 0.005, r: 0.08, v: 0.04 * v });
        end = A.T(c, d, t + i * 0.1, { w: 'triangle', f: f[i] * p, a: 0.006, h: last ? 0.12 : 0.03, r: last ? 0.4 : 0.1, v: 0.26 * v });
      }
      return end;
    },
    // weicher Applaus: viele leise Klatscher in gut einer Sekunde
    [K_APPLAUS](A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 16; i++) {
        const s = t + i * 0.07 + A.rnd(0, 0.05), leise = i < 11 ? 1 : 0.55;
        end = Math.max(end, A.N(c, d, s, { ft: 'bandpass', f: A.rnd(1300, 2300) * p, q: 1.3, a: 0.003, r: 0.05, v: 0.45 * v * leise }));
      }
      return end;
    },
    // zweimal klatschen
    [K_KLATSCH](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'bandpass', f: 1700 * p, q: 1.3, a: 0.003, r: 0.05, v: 0.5 * v });
      return A.N(c, d, t + 0.18, { ft: 'bandpass', f: 1850 * p, q: 1.3, a: 0.003, r: 0.05, v: 0.45 * v });
    },
    // Puppe springt hoch: weiches Boing nach oben
    [K_POP](A, c, d, t, p, v) {
      return A.T(c, d, t, { w: 'triangle', f: 280 * p, f2: 760 * p, gl: 0.09, a: 0.004, h: 0.02, r: 0.12, v: 0.4 * v });
    },
    // Puppenstimme: zwei Plapper-Silben (Tonhöhe je Puppe über pitch)
    [K_STIMME](A, c, d, t, p, v) {
      const f = 300 * p;
      A.VO(c, d, t, { fc: [[0, f], [0.09, f * 1.15]], F: [[0, 650, 1500]], q: 4, a: 0.008, h: 0.04, r: 0.06, v: 0.55 * v });
      return A.VO(c, d, t + 0.15, { fc: [[0, f * 1.1], [0.1, f * 0.9]], F: [[0, 480, 2000]], q: 4, a: 0.008, h: 0.05, r: 0.08, v: 0.5 * v });
    },
    // Scheinwerfer: Klick und kurzes, leises Summen
    [K_LICHT](A, c, d, t, p, v) {
      A.N(c, d, t, { f: 2400 * p, q: 1.5, a: 0.001, r: 0.02, v: 0.5 * v });
      return A.T(c, d, t + 0.01, { w: 'triangle', f: 440 * p, f2: 660 * p, gl: 0.15, a: 0.02, h: 0.05, r: 0.2, v: 0.12 * v });
    },
    // weicher Stampfer (Hampeln, Dino), kein Knall
    [K_STAMPF](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'lowpass', f: 320 * p, a: 0.004, r: 0.1, v: 0.4 * v });
      return A.T(c, d, t, { f: 170 * p, f2: 90 * p, gl: 0.12, a: 0.004, r: 0.16, v: 0.35 * v });
    },
  };

  // ---
  const types = {
    [BUDE]: {
      w: 30, h: 40, movable: true, layer: PS.LAYER.TALL, place: 'beides',
      state: { figur: 0, stueck: 0 }, persist: ['figur', 'stueck'],
      tags: ['spielzeug', 'theater'], catalog: { group: 'spielen', order: 60, price: 6 },
      sprite: budeBild, overlay: budeOverlay, spriteStates: ['halb', 'offen', 'halb.vorn', 'offen.vorn'],
      draw: zeichneBude, tap: tapBude,
      use: {
        need: 'fun', rate: 11, dur: DAUER_BUDE, pose: P_SPIELER, slots: [9, 21], stages: ALLE,
        start: budeStart, end: budeEnde,
      },
    },
    [BUEHNE]: {
      w: 44, h: 40, movable: true, layer: PS.LAYER.BACK, place: 'beides',
      state: { nummer: 0 }, persist: ['on', 'nummer'],
      tags: ['spielzeug', 'theater', 'buehne'], catalog: { group: 'spielen', order: 61, price: 8 },
      sprite: buehneBild, glowSprite: buehneGlanz,
      spriteStates: ['zu.an', 'halbzu', 'halbzu.an', 'halboffen', 'halboffen.an', 'offen', 'offen.an', 'glanz'],
      draw: zeichneBuehne, tap: tapBuehne, glow: glanzBuehne,
      use: {
        need: 'fun', rate: 10, dur: DAUER_BUEHNE, pose: P_AUFTRITT, slots: [15, 29], sitY: 8, stages: ALLE,
        start: buehneStart, end: buehneEnde,
      },
    },
    [LICHT]: {
      w: 10, h: 20, movable: true, layer: PS.LAYER.SMALL, place: 'beides', light: 'room',
      state: { farbe: 0 }, persist: ['on', 'farbe'],
      tags: ['licht', 'theater'], catalog: { group: 'spielen', order: 62, price: 3 },
      sprite: lichtBild, glowSprite: lichtGlanz,
      spriteStates: LICHT_ZUSTAENDE,
      draw: zeichneLicht, tap: tapLicht, glow: glanzLicht,
    },
    [BANK]: {
      w: 28, h: 10, movable: true, layer: PS.LAYER.FURN, place: 'beides',
      state: { variant: 0 }, persist: ['variant'],
      tags: ['sitz', 'theater'], catalog: { group: 'spielen', order: 63, price: 2 },
      sprite: bankBild, spriteStates: ['v1', 'v2', 'v3'],
      draw: zeichneBank, tap: tapBank,
      use: {
        need: 'fun', rate: 4, dur: 8, pose: P_SITZ, slots: [7, 21], sitY: 8, stages: ALLE,
        // Zuschauen macht Spaß, wenn in der Nähe gespielt wird; sonst ist die Bank nur zum Ausruhen
        appeal(S, c, o) { return showNah(S, o) ? 3 : 0.3; },
        rateMod(S, c, o) { return showNah(S, o) ? 2.5 : 1; },
      },
    },
    [KORB]: {
      w: 16, h: 11, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { figur: 0 }, persist: ['figur'],
      tags: ['spielzeug', 'puppe'], catalog: { group: 'spielen', order: 64, price: 3 },
      sprite: KORB, overlay: korbOverlay,
      draw: zeichneKorb, tap: tapKorb, receive: korbNimmt,
      use: {
        need: 'fun', rate: 9, dur: 6, pose: P_HANDPUPPE, slots: [-4], stages: ALLE,
        start(S, c, o) { o.state.figur = ring(o.state.figur + 1, PUPPEN.length); sfx(S, o, K_POP, { volume: 0.6 }); },
      },
    },
  };
  // Läuft in der Nähe einer Bank eine Vorstellung? (ohne Allokation)
  function showNah(S, o) {
    const loc = ort(o), list = S.objects;
    for (let i = 0; i < list.length; i++) {
      const x = list[i];
      if (istShow(x) && x.state._spiel && ort(x) === loc && x.level === o.level && Math.abs(x.x - o.x) < 110) return true;
    }
    return false;
  }

  // ---
  PS.Packs.register({
    id: ID, version: 1,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['buehne:blase', 'buehne:puppe'],
    coreApi: 2,
    title: 'Bühne & Puppentheater',
    requires: ['grundhaus'], optional: ['kita', 'verkleiden', 'musik'],
    canDisable: true,

    types,
    // Im Haus ist kein Platz frei: alles kommt über die Möbelkiste. In der Kita (falls es sie gibt) im Hof.
    placements: [
      { id: n('kita-theater'), type: BUDE, loc: 'kita', level: 0, x: 620, ifFree: true },
    ],
    poses, items, actions, sounds, render,
    particles: {
      // Farbe nach seed, Flattern hochkant/quer nach Zeit; HD: p.buehne:konfetti.<farbe>.<0|1> (Anker oben links)
      [KONFETTI](A, p, x, y) {
        const k = ring(Math.floor(p.seed * KONF.length), KONF.length);
        const f = ring(Math.floor(p.t * 8 + p.seed * 8), 2);
        const name = SPR_KONF[k][f];
        if (bildDa(name)) { A.spr(name, x, y); return; }
        A.R(x, y, f ? 2 : 1, f ? 1 : 2, KONF[k]);
      },
    },
    icons: Object.assign({ [n('vorhang')]: VORHANG_ICON }, (() => {
      const out = {};
      for (const b of BILDER) out[n('bild_' + b)] = BILD[b];
      return out;
    })()),

    on: {
      // Konzert im Ort (musik, weich): Bühnenvorhang auf, Scheinwerfer an
      'musik:konzert'(e) {
        const S = e.S, loc = e.loc || PS.Loc.home;
        for (const o of S.objects) {
          if (o.type !== BUEHNE || ort(o) !== loc || o.held) continue;
          if (!o.state.on) { o.state.on = true; o.state._tapZ = S.time; sfx(S, o, K_VORHANG, { volume: 0.6 }); }
          scheinwerferAn(S, o);
        }
      },
      // Mit der Handpuppe gespielt: Herz, Puppenstimme, verspielt
      itemUsed(e) {
        const c = e.c;
        if (!c || !istPuppe(e.item)) return;
        const p = PUPPEN[PUPPE_NR[e.item]];
        if (PS.Sim.isVisible(e.S, ort(c))) {
          PS.Sim.puff(e.S, c.loc, 'heart', c.x + 4, c.y - 30, 2, { spread: 4, vy: -12 });
          PS.Sim.sfx(K_STIMME, { pitch: p.stimme, volume: 0.6, at: c });
        }
        PS.Feelings.cause(e.S, c, 'verspielt', { staerke: 1, quelle: ID });
      },
    },

    // 1× je Spielsekunde: Scheinwerfer zur nächsten Bühne drehen, automatisches Licht aus, Vorstellungen aufräumen
    tickSlow(S) {
      const now = jetzt(S), list = S.objects;
      for (let i = 0; i < list.length; i++) {
        const o = list[i], s = o.state;
        if (o.type === LICHT) {
          if (s._auto && s._autoAus && now >= s._autoAus) { s.on = false; s.farbe = 0; s._auto = 0; s._autoAus = 0; }
          let best = null, bd = 170;
          for (let j = 0; j < list.length; j++) {
            const z = list[j];
            if (!istShow(z) || z.held || ort(z) !== ort(o) || z.level !== o.level) continue;
            const d = Math.abs(z.x + 15 - o.x);
            if (d < bd) { bd = d; best = z; }
          }
          if (best) zielSetzen(S, o, best); else s._zx = s._zy = null;
        } else if (istShow(o) && s._spiel && !besetzt(o)) {
          s._spiel = 0;                                            // niemand spielt mehr (z. B. weggetragen)
        }
      }
    },

    ui: { settings: { zuschauen: { label: 'Figuren schauen Vorstellungen von selbst zu', type: 'toggle', default: true } } },

    save: { sanitize },

    api: {
      /** Ids der Handpuppen (Hand-Dinge) */
      puppen: () => PUPPEN.map((p) => p.id),
      /** Läuft an diesem Ding gerade eine Vorstellung? */
      laeuft: (S, o) => !!(o && o.state && o.state._spiel),
      /** Id des Dings mit laufender Vorstellung in einem Ort, sonst null */
      vorstellung(S, loc) {
        for (const o of S.objects) if (istShow(o) && o.state._spiel && ort(o) === (loc || PS.Loc.home)) return o.id;
        return null;
      },
      /** Schaut die Figur gerade irgendwo zu? */
      schautZu(S, c) {
        for (const o of S.objects) if (istShow(o) && o.state._spiel && schautZu(S, c, o)) return true;
        return !!(c && c._buehne && c._buehne.schaut);
      },
      /** Handpuppe i (0..4) geben; eine Puppe in der Hand wird getauscht */
      puppeGeben,
      /** a führt b ein Kunststück vor (wie im Miteinander-Rad) */
      vorfuehren: (S, a, b) => !!(a && b && PS.Sim.Autonomy.runAction(S, a, A_VORFUEHREN, b.id, { fromUser: true })),
      /** Zahl der Vorstellungen bisher (nur für Eltern/Album) */
      vorstellungen: (S) => daten(S).vorstellungen,
      // für Tests und das eigene Pack
      _k: { BUDE, BUEHNE, LICHT, BANK, KORB, PUPPEN, STUECKE, BILDER, A_ZUSCHAUEN, A_VORFUEHREN, takt, finale, nummerFuer, musikDa },
    },
  });
})(globalThis.PS = globalThis.PS || {});
