// Pack „besuch“ – Es klingelt! (plan/01 §3 Block 7, Welle 1a, Datei 52)
//
// Tut:
// - Klingel im Flur neben der Haustür: Antippen spielt ding-dang-dong, und ein Gast kommt (höchstens alle
//   30 s). Ab und zu klingelt es auch von selbst (tagsüber, Elterneinstellung „Besuch: oft/manchmal/aus“).
//   Gäste sind gewürfelte, immer freundliche Figuren, kommen aus der Ablage zurück (frühere Gäste) oder
//   kommen über Quellen anderer Packs (Großeltern, Nachbarn, Freunde). Sie bringen manchmal Blumen mit.
//   Die Familie läuft hin und begrüßt sie (Aktion besuch:begruessen, auch im Miteinander-Rad).
// - Abends einen Gast auf Bett, Sofa oder Schlafsack ziehen: Er übernachtet (oder über das Rad).
//   Morgens steht sein Koffer da: Koffer antippen = er packt aus und wohnt jetzt hier (KW5),
//   stehen lassen = er geht mittags mit Koffer winkend heim (Ablage, KW7).
// - Übernachten (Welle B2, Schalter „Übernachten“): Vom Kind in ein anderes Zuhause Geschickte bleiben abends dort
//   (Kinder nur bei einer Großen), schlafen in einem Bett, das kein Bewohner braucht, sonst im Schlafsack, frühstücken
//   mit und gehen tagsüber heim (Kinder mit einer Großen). Koffer = noch eine Nacht (höchstens 3).
// - Paketdienst: Morgens kommt eine freundliche Figur mit Bollerwagen und stellt ein Paket vor die Tür.
//   Paket antippen (oder eine Figur auspacken lassen, oder es einer Figur geben): Die Schnur reißt, der
//   Inhalt fliegt in die Kiste (Reiter „Neu“, Dinge aus neu dazugekommenen Packs) oder es ist eine
//   Überraschung (Teddy, Ball, Blumen, Schlafsack). Elternmenü: „Pakete täglich/selten/aus“,
//   „Alles sofort freischalten“, „Paketdienst jetzt“, „Besuch kommen lassen“.
// Dinge: klingel (Wand 25), paket, schlafsack, koffer, teddy, ball, strauss.
// Hand-Dinge: paket (auspacken), koffer, blumen, teddy, ball.
//
// Bietet (PS.Packs.api('besuch')):
//   klingeln(S, { wer?, spec?, quelle? }) → Gast|null   istGast(S, c)   gaeste(S)
//   bleibenLassen(S, c)   einziehen(S, c)   verabschieden(S, c)
//   paketBringen(S)   paketOeffnen(S, o, c?)   quelle({ id, gewicht(S), waehle(S) → Figur|spec|Ablage-Id })
//   neu(S) → Typ-Ids aus Paketen   gesperrt(S, typ)   freischalten(S) → Anzahl   zufallsGast(S) → spec
//   uebernachten(S, c, ort?)   kannUebernachten(S, c, ort?)   bleibtIn(S, ort) → Figuren   uebernachtet(S, c) → Ort|null
// Ereignisse: besuch:angekommen {S,c,quelle}, besuch:uebernachtet {S,c,ort}, besuch:eingezogen {S,c},
//   besuch:gegangen {S,rec,reason}, besuch:paketDa {S,o}, besuch:paketAuf {S,o,inhalt,c}.
// Nutzt: PS.Life.spawn/recall/away/leave/setHome/bump, PS.World.addObject/removeObject/isFree,
//   PS.Sim.walkTo/busy/give/take/puff/sfx/say/use/Cmd.use/Cmd.travel, PS.Cal.phase/time, PS.Feelings.cause,
//   PS.Settings, PS.Loc.get. Abos: dayStart, charPickedUp, objectUseStart, charDropped (Gast auf die
//   Haustür = Tschüss), charAway, travelStart, locationEnter, hotspotTapped (Haustür = klingeln), itemUsed.
//   Filter actionScore (kern:heimweg), bleibtUeberNacht (Kern, kein Abholen) und objectAvailable (Betten, Schlafsack).
// Daten: S.ext.besuch (packweit), c.ext.besuch (je Figur), o.state (farbe, weg, gast; Schlafsack leih = 1: vom Gast).
// Aufräumen (plan/07 §4): Gäste-Schlafsäcke funkeln weg, sobald kein Übernachtungsgast mehr da ist; geschenkte und
//   gekaufte Schlafsäcke sind Kram (kiste: true, Spielzeugkiste des Kerns; Filter aufraeumen); ein Paket-
//   Geschenk ohne Platz geht in eine freie Hand, sonst bleibt das Paket zu und wackelt (nie still verloren).
// Kern-API 2. Offene Kern-Wünsche: keine. Nach core/pflege: catalog.hidden (Ball ist Dublette zu haustiere).
// HD (plan/04 H2 Teil 2): Alle 7 Typen haben sprite (Frames aus art/besuch.json, Zustände wie die alten draw:
// Klingel ruht/klingelt/gedrückt, Paket und Schlafsack je Farbe .v0–3, Paket offen, Koffer offen, Ball hüpft
// .hupf.0–3, Strauß wiegt .wackeln.0–1). Paketbote mit Bollerwagen über A.spr (frameTags, gespiegelt bei „kommt“/
// „winkt“), Partikel p.besuch:* nach p.seed, Symbole icon.besuch:* (A.icon), Hand-Dinge sprite item.besuch:*
// (zeichnet die HD-Figur). Die alten draw-Funktionen bleiben als Rückfall, solange ein Bild fehlt (H3: weg).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'besuch';

  // Namen (Typen und Hand-Dinge deutsch, Töne englisch nach 03 §4.3)
  const T_KLINGEL = ID + ':klingel', T_PAKET = ID + ':paket', T_SCHLAFSACK = ID + ':schlafsack';
  const T_KOFFER = ID + ':koffer', T_TEDDY = ID + ':teddy', T_BALL = ID + ':ball', T_STRAUSS = ID + ':strauss';
  const I_PAKET = ID + ':paket', I_KOFFER = ID + ':koffer', I_BLUMEN = ID + ':blumen';
  const I_TEDDY = ID + ':teddy', I_BALL = ID + ':ball';
  const S_KLINGEL = ID + ':visit_doorbell', S_RIP = ID + ':visit_paper_rip', S_BYE = ID + ':visit_bye';
  const S_RASCHELN = ID + ':visit_rustle', S_KOFFER = ID + ':visit_unpack', S_WAGEN = ID + ':visit_cart';
  const S_QUIETSCH = ID + ':visit_squeak';
  const P_WINKEN = ID + ':winken', P_AUSPACKEN = ID + ':auspacken';
  const PT_PAPIER = ID + ':papier', PT_KLEID = ID + ':kleid', PT_KONFETTI = ID + ':konfetti';
  const A_BEGRUESSEN = ID + ':begruessen', A_UEBERNACHTEN = ID + ':uebernachten', A_TSCHUESS = ID + ':tschuess';
  const A_REIN = ID + ':reinkommen', A_FRUEHSTUECK = ID + ':fruehstueck', A_HEIMBRINGEN = ID + ':heimbringen';
  const IC_WINKEN = ID + ':winken', IC_SCHLAFSACK = ID + ':schlafsack', IC_TUER = ID + ':tuer';
  const IC_KLINGEL = ID + ':klingel', IC_PAKET = ID + ':paket';
  const MEINE = [T_PAKET, T_KOFFER, T_SCHLAFSACK]; // Dinge, die (nach dem Öffnen bzw. Abschied) funkelnd verschwinden

  // Farben: einmal gemischt, nie pro Bild
  const hell = (c) => U.mix(c, C.white, 0.35), dunkel = (c) => U.mix(c, C.ink, 0.3);
  const KARTON = '#d9a86c', KARTON_L = hell(KARTON), KARTON_D = dunkel(KARTON);
  const MESSING = '#e8b84a', MESSING_L = '#fff3b0', MESSING_D = dunkel(MESSING);
  const BAND = [C.red, C.blue, C.pink, C.teal], BAND_D = BAND.map(dunkel);
  const SACK = ['#f49ac1', '#8fd9b6', '#c3a6ec', '#f7d354'], SACK_L = SACK.map(hell), SACK_D = SACK.map(dunkel);
  const KOFFER = C.red, KOFFER_L = hell(KOFFER), KOFFER_D = dunkel(KOFFER);
  const TEDDY = '#b9804f', TEDDY_L = hell(TEDDY), TEDDY_D = dunkel(TEDDY);
  const VASE = C.teal, VASE_L = hell(VASE);
  const JACKE = '#4fc0b5', JACKE_L = hell(JACKE), MUETZE = '#2f8f86', MUETZE_D = dunkel(MUETZE);
  const HOSE = '#3b4a6b', HAUT_BOTE = '#e2a982', HAAR_BOTE = '#3b2a2a';
  const KLEID = [C.red, C.blue, C.yellow, C.green, C.pink, C.purple];
  const KONFETTI = [C.pink, C.blue, C.yellow, C.green, C.orange];
  const SCHATTEN = U.mix(C.grass, C.ink, 0.35);

  // HD-Bilder (plan/04 §5, Blatt src/packs/52-besuch/art/besuch.json): Frame-Namen einmal gebildet, damit das
  // Zeichnen nichts zusammensetzt. Die Zustände folgen den alten draw-Funktionen (Kopf des Generators besuch.mjs).
  const reihe = (pre, n, post) => { const a = []; for (let i = 0; i < n; i++) a.push(pre + i + (post || '')); return a; };
  const F_KLINGEL = T_KLINGEL, F_KLINGEL_RING = T_KLINGEL + '.klingelt', F_KLINGEL_DRUCK = T_KLINGEL + '.gedrueckt';
  const F_PAKET = reihe(T_PAKET + '.v', 4), F_PAKET_AUF = reihe(T_PAKET + '.v', 4, '.offen');   // s.farbe & 3
  const F_SACK = reihe(T_SCHLAFSACK + '.v', 4);                                                  // s.farbe & 3
  const F_KOFFER = T_KOFFER, F_KOFFER_AUF = T_KOFFER + '.offen';
  const F_BALL = T_BALL, F_BALL_HUPF = reihe(T_BALL + '.hupf.', 4);                              // Sprunghöhe 1–4
  const F_STRAUSS = T_STRAUSS, F_STRAUSS_WACKELN = reihe(T_STRAUSS + '.wackeln.', 2);            // sw = +1 / −1
  const TAG_BOTE_LAUF = ID + ':bote.lauf', TAG_BOTE_WINKT = ID + ':bote.winkt';
  const F_BOTE_STEHT = TAG_BOTE_LAUF + '.0';
  const TAG_WAGEN_VOLL = ID + ':bote.wagen.voll', TAG_WAGEN_HALB = ID + ':bote.wagen.halb';
  const F_WAGEN_VOLL = TAG_WAGEN_VOLL + '.0', F_WAGEN_HALB = TAG_WAGEN_HALB + '.0';
  const F_PAPIER = reihe('p.' + PT_PAPIER + '.', 2), F_KLEID = reihe('p.' + PT_KLEID + '.', KLEID.length);
  const F_KONFETTI = reihe('p.' + PT_KONFETTI + '.', KONFETTI.length);
  const F_BLUMEN = 'item.' + I_BLUMEN, F_BLUMEN_TIEF = F_BLUMEN + '.tief';      // Hand-Ding: lang / tief gehalten
  // Bild zeichnen, wenn es geladen ist (A.spr, Pivot aus dem Blatt); false = Rückfall auf den alten Code
  function bild(A, name, x, y, flip) {
    const Sp = PS.Sprites;
    return !!(Sp && A.spr && Sp.drawable(name)) && A.spr(name, x, y, flip);
  }

  // Gäste würfeln (03 §2.3, §2.4): Hauttöne, Haarfarben; Listen aus PS.R.looks gehen vor
  const HAUT = ['#fbe3cf', '#f6d0b1', '#e2a982', '#c68a5c', '#9c6440', '#6e4430'];
  const HAAR = ['#3b2a2a', '#2e2326', '#8a4b2a', '#c8642e', '#f2c14e', '#f7e3a1'];
  const HAAR_ALT = ['#b8b2bf', '#eeeae4'];
  const FRISUREN = ['short', 'long', 'pigtails'];
  const STUFEN = [['kind', 4], ['erwachsen', 3], ['teen', 2], ['senior', 2]];
  const STIMME = { kind: [290, 340], teen: [230, 280], erwachsen: [140, 250], senior: [150, 230] };
  // Überraschungen im Paket: Hand-Ding für eine Figur oder Ding zum Hinstellen
  const GESCHENKE = [{ item: I_TEDDY, obj: T_TEDDY }, { item: I_BALL, obj: T_BALL },
    { item: I_BLUMEN, obj: T_STRAUSS }, { item: null, obj: T_SCHLAFSACK }];
  const BOTE_PHASEN = ['warten', 'kommt', 'winkt', 'geht'];
  const ALLE_STUFEN = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];

  const TUNE = { maxGaeste: 3, klingelPause: 30, besuchProTag: 1, boteTempo: 28, abholSek: 110, maxNaechte: 3, maxSaecke: 4 };
  const QUELLEN = [];                              // Laufzeit: Gast-Quellen anderer Packs (api.quelle)

  // ---------------------------------------------------------------------------
  // Helfer
  const heim = () => PS.Loc.home;
  const now = (S) => PS.Sim.gameNow(S);
  const tag = (S) => PS.Cal.day(S);
  const typ = (o) => (o && PS.R.types[o.type]) || null;
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const num = (v, a, b, d) => (isNum(v) ? U.clamp(v, a, b) : d);
  const int0 = (v) => (isNum(v) && v > 0 ? Math.floor(Math.min(v, 1e9)) : 0);
  const strs = (a, max) => {
    const out = [];
    if (!Array.isArray(a)) return out;
    for (let i = 0; i < a.length && out.length < max; i++) {
      if (typeof a[i] === 'string' && a[i].length > 0 && a[i].length < 80 && out.indexOf(a[i]) < 0) out.push(a[i]);
    }
    return out;
  };

  const hatTag = (o, t) => PS.World.hasTag(o, t);

  // Liegt man dort gut? Bett, Sofa, Schlafsack (Tags), sonst alles, was Energie gibt oder Liegepose hat
  function schlafplatz(o) {
    const t = typ(o);
    if (!t || !t.use) return false;
    if (hatTag(o, 'bett') || hatTag(o, 'sofa') || hatTag(o, 'schlafplatz')) return true;
    const u = t.use;
    return u.pose === 'lie' || u.need === 'energy' || !!(u.ads && u.ads.energy > 0);
  }

  // Ding ganz in ein Zimmer bzw. in den Garten stellen (nie in eine Wand; so bleibt es nach dem Laden dort).
  // frei: nur auf freien Boden in der Nähe, sonst null; ohne frei notfalls vor andere Möbel.
  const NAH = [0, 12, -12, 24, -24, 36, -36];
  function hinstellen(S, type, loc, level, x, frei) {
    const L = PS.Loc.get(loc), w = PS.R.types[type].w;
    let px = L.placeX(level, Math.round(x), w);
    for (let i = 0; i < NAH.length; i++) {
      const q = L.placeX(level, Math.round(x) + NAH[i], w);
      if (PS.World.isFree(loc, level, q, w, S)) { px = q; break; }
      if (i === NAH.length - 1 && frei) return null;
    }
    return PS.World.addObject(S, { type, loc, level, x: px });
  }

  // Ein Paket wartet draußen: die Haustür funkelt (die Kamera zeigt anfangs nur das Haus)
  function tuerFunkeln(S) {
    const L = PS.Loc.get(heim()), hs = L.hotspots || [];
    for (let i = 0; i < hs.length; i++) {
      if (!istTuer(hs[i])) continue;
      PS.Sim.puff(S, L.id, 'sparkle', (hs[i].x0 + hs[i].x1) / 2, hs[i].y0 + 8, 3, { spread: 5, vy: -10, life: 0.9 });
      return;
    }
  }

  function rect(o) {
    const L = PS.Loc.of(o);
    const r = L.objRect(o);
    return { x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + r.w / 2 };
  }

  function findeTyp(S, type, loc) {
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.type === type && (o.loc || heim()) === loc && !(o.state && o.state.weg)) return o;
    }
    return null;
  }

  function zaehleTyp(S, type, loc) {
    let n = 0;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.type === type && (o.loc || heim()) === loc && !(o.state && o.state.weg)) n++;
    }
    return n;
  }

  const istTuer = (h) => h.id === 'haustuer' || (Array.isArray(h.tags) && h.tags.indexOf('haustuer') >= 0);
  const abends = (S) => { const p = PS.Cal.phase(S); return p === 'abend' || p === 'nacht'; };
  const gefuehl = (S, c, art, staerke) => PS.Feelings.cause(S, c, art, { staerke: staerke, quelle: ID });
  const winken = (c) => { c.emote = { kind: 'wave', t: 0, dur: 1.2 }; };
  const freuen = (c) => { c.emote = { kind: 'happy', t: 0, dur: 1.0 }; };

  // ---------------------------------------------------------------------------
  // Daten
  function sanitize(raw) {
    const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const z = r.zaehler && typeof r.zaehler === 'object' ? r.zaehler : {};
    let bote = null;
    const b = r.bote;
    if (b && typeof b === 'object' && BOTE_PHASEN.indexOf(b.phase) >= 0) {
      bote = { phase: b.phase, t: num(b.t, 0, 600, 0), x: num(b.x, -100, 5000, 0), ziel: num(b.ziel, 0, 5000, 0) };
    }
    return {
      init: r.init === true,
      klingelAb: num(r.klingelAb, -1e9, 1e12, 0),
      letzte: num(r.letzte, -1e12, 1e12, -1000),
      tag: Math.floor(num(r.tag, -1e6, 1e6, 0)),
      neu: strs(r.neu, 30),
      offen: strs(r.offen, 200),
      bekannt: strs(r.bekannt, 400),
      bote,
      zaehler: { gaeste: int0(z.gaeste), pakete: int0(z.pakete), einzuege: int0(z.einzuege) },
    };
  }

  // packweite Daten; der Kern legt sie über sanitize an, hier nur zur Sicherheit
  function dat(S) {
    if (!S.ext) S.ext = {};
    let d = S.ext.besuch;
    if (!d || typeof d !== 'object') d = S.ext.besuch = sanitize(undefined);
    return d;
  }

  const kurz = (v) => (typeof v === 'string' && v.length > 0 && v.length < 80 ? v : null);
  function saneGast(x) {
    const r = x && typeof x === 'object' ? x : {};
    return {
      gast: r.gast === true, war: r.war === true, seit: num(r.seit, -1e12, 1e12, 0),
      quelle: typeof r.quelle === 'string' ? r.quelle.slice(0, 40) : 'zufall',
      heim: typeof r.heim === 'string' ? r.heim : null,
      bleibt: r.bleibt === true, morgen: r.morgen === true, klingelt: r.klingelt === true,
      nacht: Math.floor(num(r.nacht, -1, 1e6, -1)), eingezogen: Math.floor(num(r.eingezogen, -1, 1e6, -1)),
      koffer: typeof r.koffer === 'string' ? r.koffer : null,
      begruesst: strs(r.begruesst, 8),
      ort: kurz(r.ort), bis: num(r.bis, 0, 1e12, 0), essen: r.essen === true,
      naechte: Math.floor(num(r.naechte, 0, 99, 0)), geschickt: kurz(r.geschickt),
      hinweis: Math.floor(num(r.hinweis, -1, 1e6, -1)),
    };
  }

  const cx = (c) => (c && c.ext && c.ext.besuch) || null;
  function cxNeu(c) {
    if (!c.ext) c.ext = {};
    if (!c.ext.besuch || typeof c.ext.besuch !== 'object') c.ext.besuch = saneGast(null);
    return c.ext.besuch;
  }

  const istGast = (S, c) => { const x = cx(c); return !!(x && x.gast === true); };

  function gaesteIn(S, loc) {
    let n = 0;
    for (let i = 0; i < S.chars.length; i++) if (istGast(S, S.chars[i]) && (S.chars[i].loc || heim()) === loc) n++;
    return n;
  }

  function gaeste(S) {
    const out = [];
    for (let i = 0; i < S.chars.length; i++) if (istGast(S, S.chars[i])) out.push(S.chars[i]);
    return out;
  }

  // Wohnt die Figur hier (Ort zuhause oder ein Unterraum davon)?
  function wohntHier(c) {
    if (c.home == null) return false;
    if (c.home === heim()) return true;
    const L = PS.Loc.get(c.home);
    return !!(L && L.group === heim());
  }

  // ---------------------------------------------------------------------------
  // Klingel
  function klingelTon(S, bell) {
    const loc = bell ? bell.loc || heim() : heim();
    sfx(S_KLINGEL, { at: bell || loc });
    if (!bell) return;
    bell.state.wiggle = 1;
    const r = rect(bell);
    PS.Sim.puff(S, loc, 'note', r.cx, r.y - 2, 2, { vy: -16, spread: 5, life: 1.3 });
  }

  // Ein Tippen auf Klingel oder Haustür: immer Ton, höchstens alle 30 s ein Gast
  function klingelAntippen(S, bell) {
    const d = dat(S);
    const pause = TUNE.klingelPause;
    if (d.klingelAb > S.time + pause) d.klingelAb = 0;      // Uhr nach dem Laden zurückgesprungen
    if (S.time < d.klingelAb) {
      klingelTon(S, bell);
      return null;
    }
    d.klingelAb = S.time + pause;
    return klingeln(S, { quelle: 'kind', bell: bell });
  }

  function ankunftsOrt() {
    const L = PS.Loc.get(heim());
    const e = (L && L.entry) || { level: 0, x: 8 };
    return { loc: heim(), level: e.level || 0, x: e.x };
  }

  // Zufälliger, immer freundlicher Gast. opts.stage/opts.geschlecht ('w'|'m') bleiben, sonst gewürfelt.
  function zufallsGast(S, opts) {
    opts = opts && typeof opts === 'object' ? opts : {};
    let sum = 0;
    for (let i = 0; i < STUFEN.length; i++) sum += STUFEN[i][1];
    let r = U.rand(0, sum), stage = 'erwachsen';
    for (let i = 0; i < STUFEN.length; i++) { r -= STUFEN[i][1]; if (r <= 0) { stage = STUFEN[i][0]; break; } }
    if (typeof opts.stage === 'string' && PS.R.stages[opts.stage]) stage = opts.stage;
    if (!PS.R.stages[stage]) stage = 'erwachsen';
    const a = gastAussehen(S, stage, opts.geschlecht);
    return { stage, look: a.look, voice: a.voice, name: null, fam: { partner: null, parents: [] }, home: null };
  }

  // Aussehen eines Gastes (wuerfel-6): über das Familienbuch (familien-editor.zufallsFigur, Alterstabelle ALTER und
  // Mädchen/Junge an einer Stelle); ohne Familienbuch oder bei Unsinn die eigenen Listen, passend zum Alter: graues
  // Haar und Oma-Dutt nur für Senioren, Dutt ab Teen, Babys kurzes Haar, Bart nur für Große (nie bei 'w'),
  // Brille ab Kind (Schlüssel über /brille/, die Packs melden sie mit Präfix an). → { look, voice }
  const GAST_GRAU = (col) => {
    const v = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(col)), x = v ? [1, 2, 3].map((i) => parseInt(v[i], 16)) : [0, 99];
    return Math.max(...x) >= 120 && Math.max(...x) - Math.min(...x) <= 28;
  };
  const GAST_KURZ = ['short', 'locken', 'igel', 'wuschel'];
  function gastPasst(stage, k, v) {
    const alt = stage === 'senior', gross = alt || stage === 'erwachsen', kurz = String(v).slice(String(v).indexOf(':') + 1);
    if (k === 'hair') return alt || !GAST_GRAU(v);
    if (v === 'grosseltern:dutt') return alt;
    if (kurz === 'dutt') return gross || stage === 'teen';
    return stage !== 'baby' || GAST_KURZ.indexOf(kurz) >= 0;
  }
  function gastAussehen(S, stage, geschlecht) {
    const gs = geschlecht === 'w' || geschlecht === 'm' ? geschlecht : null;
    const fe = PS.Packs.api('familien-editor');
    if (fe && typeof fe.zufallsFigur === 'function') {
      let z = null;
      try { z = fe.zufallsFigur(S, gs ? { stage, geschlecht: gs } : { stage }); } catch (err) { z = null; }
      const l = z && z.look;
      if (l && typeof l === 'object' && typeof l.skin === 'string' && typeof l.hair === 'string' && typeof l.hairStyle === 'string') {
        const p = z.voice && z.voice.pitch;
        return { look: l, voice: { pitch: isNum(p) ? Math.round(p) : 235 } };
      }
    }
    const looks = PS.R.looks || {};
    const skins = Array.isArray(looks.skin) && looks.skin.length ? looks.skin : HAUT;
    const farbe = (v) => (typeof v === 'string' ? v : v && typeof v.col === 'string' ? v.col : null);
    const haare = (stage === 'senior' ? HAAR_ALT.concat(HAAR) : (Array.isArray(looks.hair) ? looks.hair : []).map(farbe)
      .filter((h) => h && gastPasst(stage, 'hair', h)));
    const reg = looks.hairStyle && typeof looks.hairStyle === 'object' ? Object.keys(looks.hairStyle) : [];
    const styles = (reg.length ? reg : FRISUREN).filter((f) => gastPasst(stage, 'hairStyle', f));
    const outfits = Array.isArray(looks.outfits) && looks.outfits.length ? looks.outfits : (PS.OUTFITS || []);
    const tags = [];
    for (let i = 0; i < outfits.length; i++) if (!outfits[i] || outfits[i].style !== 'pyjama') tags.push(i);
    const pitch = STIMME[stage] || (stage === 'baby' || stage === 'kleinkind' ? [320, 360] : STIMME.erwachsen);
    const look = {
      skin: farbe(U.pick(skins)) || HAUT[1],
      hair: stage === 'senior' && U.chance(0.6) ? U.pick(HAAR_ALT) : (haare.length ? U.pick(haare) : U.pick(HAAR)),
      hairStyle: styles.length ? U.pick(styles) : 'short',
      outfit: tags.length ? U.pick(tags) : 0,
      beard: gs !== 'w' && (stage === 'erwachsen' || stage === 'senior') && U.chance(0.2) && U.pick(PS.Art.BEARDS),   // Bart-Stil (41-figuren.js)
      accessories: [],
    };
    if (gs) look.geschlecht = gs;
    const brillen = looks.accessory && typeof looks.accessory === 'object' ? Object.keys(looks.accessory).filter((k) => /brille/.test(k)) : [];
    const brilleOk = stage !== 'baby' && stage !== 'kleinkind';
    if (brillen.length && brilleOk && U.chance(stage === 'senior' ? 0.4 : 0.1)) look.accessories.push(U.pick(brillen));
    return { look, voice: { pitch: Math.round(U.rand(pitch[0], pitch[1])) } };
  }

  function spawnGast(S, spec) {
    return PS.Life.spawn(S, Object.assign({ home: null }, spec), Object.assign(ankunftsOrt(), { reason: 'besuch' })) || null;
  }

  // frühere Gäste in der Ablage (nicht ausgezogene Familie)
  function ablageGaeste(S) {
    const out = [];
    const list = PS.Life.away(S) || [];
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      const x = e && e.rec && e.rec.ext && e.rec.ext.besuch;
      if (x && (x.gast || x.war) && e.reason !== 'auszug' && typeof e.rec.id === 'string') out.push(e.rec.id);
    }
    return out;
  }

  function quelleFragen(q, fn, S) {
    try { return typeof q[fn] === 'function' ? q[fn](S) : null; } catch (err) { return null; }
  }

  // Woher kommt der nächste Gast? Quellen anderer Packs, Ablage, Zufall (gewichtet)
  function gastHolen(S) {
    const wahl = [];
    let sum = 0;
    for (let i = 0; i < QUELLEN.length; i++) {
      const w = Number(quelleFragen(QUELLEN[i], 'gewicht', S));
      if (isNum(w) && w > 0) { wahl.push({ q: QUELLEN[i], w }); sum += w; }
    }
    const ablage = ablageGaeste(S);
    if (ablage.length) { wahl.push({ ablage, w: 1 }); sum += 1; }
    wahl.push({ zufall: true, w: 1.5 }); sum += 1.5;
    let r = U.rand(0, sum), pick = wahl[wahl.length - 1];
    for (let i = 0; i < wahl.length; i++) { r -= wahl[i].w; if (r <= 0) { pick = wahl[i]; break; } }
    if (pick.q) {
      const v = quelleFragen(pick.q, 'waehle', S);
      const quelle = pick.q.id;
      if (typeof v === 'string') return { c: PS.Life.recall(S, v, ankunftsOrt()), quelle };
      if (v && typeof v === 'object' && typeof v.id === 'string' && v.needs) return { wer: v, quelle };
      if (v && typeof v === 'object' && typeof v.stage === 'string') return { c: spawnGast(S, v), quelle };
    }
    if (pick.ablage) {
      const c = PS.Life.recall(S, U.pick(pick.ablage), ankunftsOrt());
      if (c) return { c, quelle: 'ablage' };
    }
    return { c: spawnGast(S, zufallsGast(S)), quelle: 'zufall' };
  }

  /**
   * Es klingelt: ein Gast kommt (Klingel-Ton immer). opts.wer: Figur aus einem anderen Ort (kommt
   * herübergereist und klingelt bei Ankunft), opts.spec: diese Figur erzeugen, sonst Quelle würfeln.
   * @returns {object|null} der Gast (bei wer: unterwegs) oder null (Grenze, nichts möglich)
   */
  function klingeln(S, opts) {
    opts = opts || {};
    const home = heim();
    const bell = opts.bell || findeTyp(S, T_KLINGEL, home);
    if (opts.wer) return besucherHolen(S, opts.wer, opts.quelle || 'besucher', bell);
    klingelTon(S, bell);
    if (gaesteIn(S, home) >= TUNE.maxGaeste) return null;
    let c = null, quelle = opts.quelle || 'zufall';
    if (opts.spec) c = spawnGast(S, opts.spec);
    else {
      const g = gastHolen(S);
      if (g.wer) return besucherHolen(S, g.wer, g.quelle, bell);
      c = g.c;
      if (g.quelle) quelle = g.quelle;
    }
    if (!c) return null;
    ankommen(S, c, quelle);
    return c;
  }

  // Figur aus einem anderen Ort besucht uns (Großeltern, Nachbarn …): reist her und klingelt
  function besucherHolen(S, c, quelle, bell) {
    if (!c || wohntHier(c)) return null;
    const x = cxNeu(c);
    if ((c.loc || heim()) === heim()) {
      klingelTon(S, bell || findeTyp(S, T_KLINGEL, heim()));
      ankommen(S, c, quelle);
      return c;
    }
    x.klingelt = true;
    x.quelle = quelle;
    if (PS.Sim.Cmd.travel(S, c, heim(), {})) return c;
    x.klingelt = false;
    return null;
  }

  function ankommen(S, c, quelle) {
    const d = dat(S), x = cxNeu(c);
    x.gast = true;
    x.war = true;
    x.seit = now(S);
    x.quelle = quelle || 'zufall';
    x.heim = typeof c.home === 'string' && c.home !== heim() ? c.home : null;
    x.bleibt = false;
    x.morgen = false;
    x.klingelt = false;
    x.nacht = -1;
    x.koffer = null;
    x.begruesst = [];
    if (c.item === I_KOFFER) PS.Sim.take(S, c);
    if (!c.item && U.chance(0.45)) PS.Sim.give(S, c, I_BLUMEN, {});      // Mitbringsel
    winken(c);
    PS.Sim.say(c, 'excited', 3);
    const loc = c.loc || heim();
    PS.Sim.puff(S, loc, PT_KONFETTI, c.x, c.y - 20, 8, { spread: 8, vy: -26, g: 40, life: 1.6 });
    PS.Sim.puff(S, loc, 'sparkle', c.x, c.y - 10, 5, { spread: 6 });
    gefuehl(S, c, 'aufgeregt', 2);
    for (let i = 0; i < S.chars.length; i++) {
      const o = S.chars[i];
      if (o !== c && (o.loc || heim()) === loc && !istGast(S, o)) gefuehl(S, o, 'aufgeregt', 1);
    }
    const a = ankunftsOrt();
    PS.Sim.walkTo(S, c, { loc: loc, level: a.level, x: a.x - U.randi(28, 60) }, { action: A_REIN });
    d.zaehler.gaeste++;
    d.letzte = now(S);
    PS.emit(ID + ':angekommen', { S, c, quelle: x.quelle });
  }

  // Gast und Familienmitglied begrüßen sich: Herzen, Blumen werden verschenkt
  function gruss(S, a, b) {
    const loc = a.loc || heim();
    PS.Sim.puff(S, loc, 'heart', (a.x + b.x) / 2, Math.min(a.y, b.y) - 26, 3, { spread: 6, vy: -14 });
    PS.Life.bump(S, a, b, 3);
    gefuehl(S, a, 'gluecklich', 2);
    gefuehl(S, b, 'gluecklich', 2);
    freuen(a);
    winken(b);
    PS.Sim.say(a, 'happy', 2);
    const gast = istGast(S, b) ? b : istGast(S, a) ? a : null;
    const wirt = gast === b ? a : b;
    if (gast) {
      const x = cx(gast);
      if (x.begruesst.indexOf(wirt.id) < 0 && x.begruesst.length < 8) x.begruesst.push(wirt.id);
      if (gast.item === I_BLUMEN && !wirt.item) {
        const t = PS.Sim.take(S, gast);
        if (t && PS.Sim.give(S, wirt, t.id, { data: t.data, from: gast })) {
          PS.Sim.puff(S, loc, 'sparkle', wirt.x, wirt.y - 14, 5, { spread: 5 });
        } else if (t) PS.Sim.give(S, gast, t.id, { data: t.data });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Übernachten, Koffer, Einziehen, Abschied
  // Klingel-Gast bleibt über Nacht, aber Gast (kein setHome, uebernachten-3)
  function bleibenLassen(S, c) {
    if (!istGast(S, c)) return false;
    return uebernachten(S, c, gruppe(ortVon(c)));
  }

  // Schlafsack vor dem nächsten Bett ausrollen (volles Haus: vor Möbel), hineinlegen
  function schlafsackAusrollen(S, c) {
    const loc = c.loc || heim();
    let o = eigenerSack(S, c);
    if (!o) {
      if (S.objects.filter((x) => leihSack(x) && !x.state.weg && ortVon(x) === loc).length >= TUNE.maxSaecke) return null;
      const b = naechstesBett(S, c);
      o = hinstellen(S, T_SCHLAFSACK, loc, b ? b.level : c.level || 0, b ? b.x - 23 : c.x - 9);
      if (!o) return null;
      o.state.farbe = U.randi(0, 3);
      o.state.leih = 1;                              // gehört dem Gast: geht mit ihm wieder weg (plan/07 §4)
      o.state.gast = c.id;
      sfx(S_RASCHELN, { at: o });
      const r = rect(o);
      PS.Sim.puff(S, loc, 'sparkle', r.cx, r.y, 6, { spread: 10 });
    }
    if (!(c.mode === 'use' && c.use && c.use.objId === o.id)) PS.Sim.use(S, c, o, { action: 'kern:schlafen' });
    return o;
  }

  function kofferHin(S, c) {
    const loc = c.loc || heim();
    const o = hinstellen(S, T_KOFFER, loc, c.level || 0, c.x + 8);
    if (!o) return null;
    o.state.gast = c.id;
    cx(c).koffer = o.id;
    const r = rect(o);
    PS.Sim.puff(S, loc, 'sparkle', r.cx, r.y, 6, { spread: 8 });
    return o;
  }

  function wegfunkeln(S, o) {
    o.state.weg = 1;
    o.state.wegAb = S.time;
    const r = rect(o);
    PS.Sim.puff(S, o.loc || heim(), 'sparkle', r.cx, r.y + 2, 6, { spread: 7 });
  }

  // Aufräumen (plan/07 §4): Ausgerollte Schlafsäcke der Gäste (state.leih) funkeln weg, sobald kein Gast mehr über
  // Nacht bleibt (er geht mittags heim oder zieht ein; spätestens am nächsten Morgen). Wer gerade darin liegt, darf
  // fertig schlafen. Gekaufte und geschenkte Schlafsäcke (leih 0) bleiben.
  const belegt = (o) => !!(o.occ && o.occ.some(Boolean));
  function uebernachtet(S) {
    for (let i = 0; i < S.chars.length; i++) { const x = cx(S.chars[i]); if (x && x.bleibt) return true; }
    return false;
  }
  // Gäste-Schlafsack gebraucht, solange sein Gast dort übernachtet
  function sackGebraucht(S, o) {
    if (typeof o.state.gast !== 'string') return uebernachtet(S);
    const g = PS.Sim.findChar(S, o.state.gast), x = g && cx(g);
    return !!(x && x.bleibt && x.ort === gruppe(ortVon(o)));
  }
  function schlafsaeckeWeg(S) {
    let n = 0;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.type !== T_SCHLAFSACK || o.state.leih !== 1 || o.state.weg || o.held || belegt(o) || sackGebraucht(S, o)) continue;
      wegfunkeln(S, o);
      n++;
    }
    return n;
  }
  // Geschenkte und gekaufte Schlafsäcke (leih 0) sind Kram: morgens wandern sie wie alles andere in die Spielzeugkiste
  // (sonst sammeln sich aus Paketen viele im Haus, Dauertest). Die der Gäste (leih 1) räumt besuch selbst weg.
  function filterAufraeumen(v, e) { return e && e.o && e.o.type === T_SCHLAFSACK && e.o.state && e.o.state.leih === 1 ? false : v; }
  // Paket-Geschenk ohne Platz: einer Figur mit freien Händen in der Nähe geben (Hand-Dinge). → true
  function inDieHand(S, item, loc, x) {
    let best = null, bd = 1e9;
    for (let i = 0; i < S.chars.length; i++) {
      const c = S.chars[i];
      if (c.item || (c.loc || heim()) !== loc || c.mode === 'held' || c.mode === 'travel' || ALLE_STUFEN.indexOf(PS.Life.stage(c)) < 0) continue;
      const dd = Math.abs(c.x - x);
      if (dd < bd) { bd = dd; best = c; }
    }
    if (!best || PS.Sim.give(S, best, item, {}) !== true) return false;
    freuen(best);
    return true;
  }

  /** Gast packt aus und wohnt jetzt hier (KW5). @returns {boolean} */
  function einziehen(S, c) {
    if (!istGast(S, c) || PS.Settings.get(ID, 'einziehen') === false) return false;
    const x = cx(c);
    if (x.heim) return false;                                  // hat ein eigenes Zuhause (Nachbarn, Großeltern)
    const d = dat(S), loc = c.loc || heim();
    x.gast = false;
    schlafEnde(x);
    x.geschickt = null;
    x.eingezogen = tag(S);
    if (x.koffer) {
      const o = PS.Sim.findObj(S, x.koffer);
      if (o && !o.state.weg) { o.state.open = 1.5; wegfunkeln(S, o); }
      x.koffer = null;
    }
    if (c.home !== heim()) PS.Life.setHome(S, c, heim());
    if (c.item === I_KOFFER) PS.Sim.take(S, c);
    freuen(c);
    PS.Sim.say(c, 'excited', 3);
    sfx('happy', { at: c });
    PS.Sim.puff(S, loc, 'heart', c.x, c.y - 26, 3, { spread: 6, vy: -16 });
    gefuehl(S, c, 'gluecklich', 3);
    for (let i = 0; i < S.chars.length; i++) {
      const o = S.chars[i];
      if (o === c || (o.loc || heim()) !== loc || istGast(S, o)) continue;
      PS.Sim.puff(S, loc, 'heart', o.x, o.y - 26, 1, { vy: -14 });
      PS.Life.bump(S, c, o, 5);
      gefuehl(S, o, 'gluecklich', 2);
      freuen(o);
    }
    d.zaehler.einzuege++;
    PS.emit(ID + ':eingezogen', { S, c });
    return true;
  }

  /** Gast geht winkend heim (Ablage oder eigener Ort); von selbst nur, wenn PS.Loc.excursionOk. @returns {boolean} */
  function verabschieden(S, c, vomKind) {
    if (!istGast(S, c)) return false;
    const x = cx(c);
    const zuhause = x.heim;
    if (!vomKind && zuhause && PS.Loc.excursionOk && !PS.Loc.excursionOk(S, [c], zuhause)) return false;
    kofferNehmen(S, c);
    schlafEnde(x);
    x.geschickt = null;
    if (c.home !== zuhause) PS.Life.setHome(S, c, zuhause);
    winken(c);
    PS.Sim.say(c, 'happy', 2);
    sfx(S_BYE, { at: c });
    if (zuhause) return !!PS.Sim.Cmd.travel(S, c, zuhause, vomKind ? { fromUser: true } : {});
    return !!PS.Life.leave(S, c, 'besuch-ende', {});
  }

  // Koffer weg, wer übernachtet hat, nimmt ihn in die Hand
  function kofferNehmen(S, c) {
    const x = cx(c);
    if (!x) return;
    if (x.koffer) {
      const o = PS.Sim.findObj(S, x.koffer);
      if (o) PS.World.removeObject(S, o.id);
      x.koffer = null;
    }
    if (x.bleibt && !c.item) PS.Sim.give(S, c, I_KOFFER, {});
  }

  function kofferAuf(S, o, wer) {
    if (o.state.weg) { o.state.wiggle = 1; sfx('tap', { at: o }); return false; }
    const r = rect(o), loc = o.loc || heim();
    o.state.open = 1.5;
    sfx(S_KOFFER, { at: o });
    PS.Sim.puff(S, loc, PT_KLEID, r.cx, r.y + 2, 6, { spread: 4, vy: -50, g: 150, life: 1.4, floor: r.y + r.h });
    const c = typeof o.state.gast === 'string' ? PS.Sim.findChar(S, o.state.gast) : null;
    const x = c && cx(c);
    if (x && x.koffer === o.id && (istGast(S, c) || x.bleibt)) {
      // Zufallsgast zieht ein, wer ein Zuhause hat, bleibt noch eine Nacht
      if (istGast(S, c) && !x.heim && einziehen(S, c)) return true;
      if (nochEineNacht(S, c)) return true;
      winken(c);                                     // geht nicht: winkt und bleibt bis mittags
      PS.Sim.say(c, 'happy', 2);
      return false;
    }
    if (!c || !istGast(S, c)) {                      // niemand gehört dazu: funkelt weg
      wegfunkeln(S, o);
      if (wer) freuen(wer);
    }
    return false;
  }

  // ---------------------------------------------------------------------------
  // Übernachten (Welle B2). Zuhause = Ortsgruppe, in der Figuren wohnen; Gast = wer dort nicht wohnt.
  const KLEIN = ['baby', 'kleinkind', 'kind'];
  const klein = (c) => KLEIN.indexOf(PS.Life.stage(c)) >= 0;
  const gruppe = (loc) => PS.Life.groupOf(loc);
  const ortVon = (e) => PS.Life.locOf(e);
  const heimGruppe = (c) => { const h = PS.Life.homeOf(c); return h == null ? null : gruppe(h); };
  const wohntIn = (c, H) => H != null && heimGruppe(c) === H;
  const an = () => PS.Settings.get(ID, 'uebernachten') !== false;
  const leihSack = (o) => o.type === T_SCHLAFSACK && !!o.state && o.state.leih === 1;
  const istEssen = (o) => { const t = typ(o); return !!(t && t.use) && PS.Sim.adsOf(t.use).names.indexOf('hunger') >= 0; };
  const hier = (c, H) => gruppe(ortVon(c)) === H;
  const unterwegs = (c) => c.mode === 'travel' || c.mode === 'held' || c.mode === 'carried';
  /** Schlafplatz: Tag bett oder Schlafpose (auch Schlafsäcke) */
  let bettTypen = null, bettReg = null;       // je Typ gemerkt (Filter objectAvailable läuft sehr oft)
  function istBett(o) {
    if (bettReg !== PS.R.types) { bettReg = PS.R.types; bettTypen = new Map(); }
    let v = bettTypen.get(o.type);
    if (v === undefined) {
      const t = typ(o);
      v = !!(t && t.use) && (hatTag(o, 'bett') || !!PS.Sim.poseDef(t.use.pose).sleep);
      bettTypen.set(o.type, v);
    }
    return v;
  }
  function schlafEnde(x) { Object.assign(x, { bleibt: false, morgen: false, ort: null, bis: 0, essen: false }); }
  function neueNacht(S, x, n) { Object.assign(x, { morgen: false, nacht: tag(S), bis: 0, essen: false, naechte: Math.min(99, n) }); }
  const schlaeftWoanders = (c, H) => { const x = cx(c); return !!(x && x.bleibt && x.ort && x.ort !== H); };
  function nachtFreude(S, c) {
    freuen(c);
    c.bubble = { icon: IC_SCHLAFSACK, t: 0 };
    PS.Sim.puff(S, ortVon(c), 'star', c.x, c.y - 22, 3, { spread: 6, vy: -14 });
    gefuehl(S, c, 'gluecklich', 2);
  }

  function istZuhause(S, H) {
    if (H == null || H === gruppe(heim())) return H != null;
    for (let i = 0; i < S.chars.length; i++) if (wohntIn(S.chars[i], H)) return true;
    return false;
  }
  function grosseDa(S, H, ohne) {
    for (const c of S.chars) {
      if (c === ohne || klein(c) || !wohntIn(c, H) || schlaeftWoanders(c, H)) continue;
      if (hier(c, H) || (c.mode === 'travel' && c.travel && gruppe(c.travel.to) === H)) return true;
    }
    return false;
  }
  // blieben ohne c Kleine allein zu Hause (03 §6.1)?
  function kleineAllein(S, c) {
    const H0 = heimGruppe(c);
    let k = 0, g = 0;
    if (H0 == null || klein(c)) return false;
    for (const x of S.chars) if (x !== c && wohntIn(x, H0) && !schlaeftWoanders(x, H0)) { if (klein(x)) k++; else g++; }
    return k > 0 && g === 0;
  }
  /** Darf c heute Nacht in H (Standard: wo c ist) bleiben? */
  function kannUebernachten(S, c, H) {
    if (!an() || !c || !c.needs || S.chars.indexOf(c) < 0 || PS.Life.stage(c) === 'baby') return false;
    if (H === undefined) H = gruppe(ortVon(c));
    if (H == null || heimGruppe(c) === H || !istZuhause(S, H) || (klein(c) && !grosseDa(S, H, c))) return false;
    return !kleineAllein(S, c);
  }
  /** c bleibt heute Nacht in H (Standard: wo c ist). @returns {boolean} */
  function uebernachten(S, c, H) {
    if (H === undefined) H = gruppe(ortVon(c));
    const alt = cx(c);
    if (alt && alt.bleibt && alt.ort === H) return true;
    if (!kannUebernachten(S, c, H)) return false;
    const x = cxNeu(c);
    x.bleibt = true;
    x.ort = H;
    neueNacht(S, x, 1);
    nachtFreude(S, c);
    PS.Sim.say(c, 'happy', 2);
    sfx(S_RASCHELN, { at: c });
    PS.emit(ID + ':uebernachtet', { S, c, ort: H });
    return true;
  }
  // Koffer antippen = noch eine Nacht (höchstens TUNE.maxNaechte am Stück)
  function nochEineNacht(S, c) {
    const x = cx(c);
    if (!x || !x.bleibt || !x.morgen || x.naechte >= TUNE.maxNaechte || !an()) return false;
    neueNacht(S, x, x.naechte + 1);
    const o = x.koffer && PS.Sim.findObj(S, x.koffer);
    if (o && !o.state.weg) { o.state.open = 1.5; wegfunkeln(S, o); }
    x.koffer = null;
    nachtFreude(S, c);
    return true;
  }

  function eigenerSack(S, c) {
    for (const o of S.objects) if (leihSack(o) && o.state.gast === c.id && !o.state.weg && !o.held && ortVon(o) === ortVon(c)) return o;
    return null;
  }
  // nächstes Bett im Ort (kein Schlafsack); mit list (betten): nur freie
  function naechstesBett(S, c, list) {
    let best = null, bd = 1e9;
    for (const e of list || S.objects) {
      const o = e.o || e;
      if (o.held || o.type === T_SCHLAFSACK || ortVon(o) !== ortVon(c) || !istBett(o)) continue;
      if (e.o && (e.leer - e.anspruch <= 0 || (e.u.stages && e.u.stages.indexOf(PS.Life.stage(c)) < 0))) continue;
      const d = Math.abs(o.x - c.x) + (o.level === c.level ? 0 : 200);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }

  // Betten der Gruppe H { o, u, leer, gast, anspruch }: Bewohner ohne Bett beanspruchen Plätze (erst use.prefer, dann
  // ohne prefer, dann jedes); wer fremd liegt oder woanders schläft, nur sein eigenes. anwesend: nur wer in H ist.
  function betten(S, H, anwesend) {
    const list = [], wer = [], eigen = [];
    for (const o of S.objects) {
      if (o.held || leihSack(o) || !istBett(o) || gruppe(ortVon(o)) !== H) continue;
      const u = typ(o).use, n = (Array.isArray(u.slots) && u.slots.length) || 1;
      let leer = 0, gast = 0;
      for (let k = 0; k < n; k++) {
        const w = o.occ && o.occ[k] && PS.Sim.findChar(S, o.occ[k]);
        if (!o.occ || !o.occ[k]) leer++; else if (!w || !wohntIn(w, H)) gast++;
      }
      list.push({ o, u, leer, gast, anspruch: 0 });
    }
    for (const c of list.length ? S.chars : []) {
      if (!wohntIn(c, H) || !PS.Sim.needApplies(c, 'energy') || (anwesend && (c.mode === 'travel' || !hier(c, H)))) continue;
      if (schlaeftWoanders(c, H)) { eigen.push(c); continue; }
      const b = list.find((e) => e.o.occ && e.o.occ.indexOf(c.id) >= 0);
      if (!b) wer.push(c);
      else if (Array.isArray(b.u.prefer) && b.u.prefer.indexOf(PS.Life.stage(c)) < 0) eigen.push(c);
    }
    for (let pass = 0; pass < 3; pass++) {
      for (const c of pass ? wer.slice() : wer.concat(eigen)) {
        const st = PS.Life.stage(c);
        const b = list.find((e) => e.anspruch < e.leer + e.gast && !(e.u.stages && e.u.stages.indexOf(st) < 0) &&
          (pass === 0 ? Array.isArray(e.u.prefer) && e.u.prefer.indexOf(st) >= 0 : pass === 1 ? !e.u.prefer : true));
        if (!b) continue;
        b.anspruch++;
        if (wer.indexOf(c) >= 0) wer.splice(wer.indexOf(c), 1);
      }
    }
    return list;
  }
  let bettCache = null;
  // Filter objectAvailable: kein Bett, das ein Bewohner braucht; Gäste-Schlafsack nur für seinen Gast
  function filterFrei(v, e) {
    if (!v || !e || !e.o || !e.c || !e.S) return v;
    const o = e.o, S = e.S;
    if (leihSack(o)) return typeof o.state.gast === 'string' ? o.state.gast === e.c.id : v;
    const H = istBett(o) ? gruppe(ortVon(o)) : null;
    if (H == null || wohntIn(e.c, H) || !istZuhause(S, H)) return v;
    let k = bettCache;
    if (!k || k.S !== S || k.t !== S.time || k.H !== H) k = bettCache = { S, t: S.time, H, list: betten(S, H, false) };
    const b = k.list.find((x) => x.o === o);
    return !b || b.leer - b.anspruch > 0;
  }
  // Filter actionScore: wer übernachtet oder abends geschickt da ist, geht nicht heim (Kinder nur mit einer Großen)
  function bleibtHier(S, c) {
    const x = cx(c), H = gruppe(ortVon(c));
    if (!x) return false;
    if (x.bleibt && x.ort === H) return klein(c) || !x.morgen || now(S) < x.bis;
    return x.geschickt === H && abends(S) && kannUebernachten(S, c, H);
  }
  function filterHeimweg(v, e) {
    if (!e || e.action !== 'kern:heimweg' || !(v > 0) || !e.c || !e.S || !an()) return v;
    return bleibtHier(e.S, e.c) ? 0 : v;
  }
  // Kern-Filter bleibtUeberNacht (B5): kein Abendheimweg und kein Abholen (kern:abholen) für Übernachtende
  function filterBleibt(v, e) { return v || (!!e && !!e.c && !!e.S && an() && bleibtHier(e.S, e.c)); }

  // Nachts ins Bett: ein Bett, das kein Bewohner braucht, sonst der eigene Schlafsack
  function schlafenGehen(S, c) {
    const b = !eigenerSack(S, c) && naechstesBett(S, c, betten(S, gruppe(ortVon(c)), false));
    return (b && PS.Sim.use(S, c, b, { action: 'kern:schlafen' })) || !!schlafsackAusrollen(S, c);
  }
  function imBett(S, c) {
    const id = c.mode === 'use' && c.use ? c.use.objId : c.goal && c.goal.type === 'use' ? c.goal.objId : null;
    const o = id != null && PS.Sim.findObj(S, id);
    return !!o && istBett(o);
  }
  // Gäste in Betten, die Bewohner brauchen, machen Platz; Verdrängte legen sich nachts wieder hin (alltag-6)
  function platzMachen(S, nachts) {
    let H = null;
    for (const g of S.chars) {
      const o = g.mode === 'use' && g.use && PS.Sim.findObj(S, g.use.objId);
      const h = o && !leihSack(o) && istBett(o) ? gruppe(ortVon(o)) : null;
      if (h != null && !wohntIn(g, h) && istZuhause(S, h)) { H = h; break; }
    }
    if (H == null) return;
    for (const b of betten(S, H, true)) {
      let zuviel = b.anspruch - b.leer, raus = 0;
      for (let s = 0; zuviel > 0 && s < b.o.occ.length; s++) {
        const g = b.o.occ[s] && PS.Sim.findChar(S, b.o.occ[s]), x = g && cx(g);
        if (!g || wohntIn(g, H) || !(g.mode === 'use' && g.use.objId === b.o.id)) continue;
        PS.Sim.cancel(S, g);
        if (x && x.bleibt && x.ort === H) schlafsackAusrollen(S, g); else winken(g);
        zuviel--;
        raus++;
      }
      for (const r of nachts ? S.chars : []) {
        const pr = b.u.prefer;
        if (raus <= 0) break;
        if (wohntIn(r, H) && r.mode === 'idle' && ortVon(r) === ortVon(b.o) && !imBett(S, r) && PS.Sim.needApplies(r, 'energy') &&
          !(Array.isArray(pr) && pr.indexOf(PS.Life.stage(r)) < 0) && PS.Sim.use(S, r, b.o, { action: 'kern:schlafen' })) raus--;
      }
    }
  }

  // Morgens heim (uebernachten-7): Kinder nie allein, sondern mit einer Großen ihres Zuhauses oder der Gastgeberin
  // (Oma bringt das Enkelkind, klingelt bei uns); keine frei: später. runAction fromUser = Folge des Kind-Wunsches.
  function heimgehen(S, c) {
    const H = gruppe(ortVon(c)), Hk = heimGruppe(c), ziel = PS.Life.homeOf(c);
    if (istGast(S, c) && (!klein(c) || ziel == null)) return !kleineHier(S, H, [c.id]) && verabschieden(S, c, false);
    if (ziel == null) { schlafEnde(cx(c)); return false; }
    let gross = klein(c) ? null : c, rang = 3;
    for (const a of gross ? [] : S.chars) {
      const r = a !== c && !klein(a) && hier(a, H) && (a.mode === 'idle' || a.mode === 'walk') ? (wohntIn(a, Hk) ? 2 : wohntIn(a, H) ? 1 : 0) : 0;
      if (r > (gross ? rang : 0)) { rang = r; gross = a; }
    }
    if (!gross) return false;
    const mit = [c];
    for (const k of S.chars) {
      const kx = cx(k);
      if (k !== c && klein(k) && kx && kx.bleibt && kx.ort === H && heimGruppe(k) === Hk && hier(k, H) && !unterwegs(k)) mit.push(k);
    }
    const ids = [gross.id].concat(mit.filter((k) => k !== gross).map((k) => k.id));
    if (kleineHier(S, H, ids)) return false;
    const gx = rang === 1 && gruppe(ziel) === gruppe(heim()) ? cxNeu(gross) : null;
    if (gx) { gx.klingelt = true; gx.quelle = 'heimbringen'; }
    if (!PS.Sim.Autonomy.runAction(S, gross, A_HEIMBRINGEN, { ids, ziel }, { fromUser: true })) {
      if (gx) gx.klingelt = false;
      return false;
    }
    for (const k of mit) { kofferNehmen(S, k); schlafEnde(cx(k)); cx(k).geschickt = null; winken(k); }
    sfx(S_BYE, { at: gross });
    return true;
  }

  // blieben hier Kleine ohne Große, wenn ids gehen (03 §6.1)?
  function kleineHier(S, H, ids) {
    let k = 0, g = 0;
    for (const x of S.chars) if (ids.indexOf(x.id) < 0 && hier(x, H) && !unterwegs(x)) { if (klein(x)) k++; else g++; }
    return k > 0 && g === 0;
  }

  // Frühstück: Herzen mit den Bewohnern (uebernachten-6)
  function fruehstuecken(S, c) {
    const x = cx(c);
    x.essen = true;
    PS.Sim.puff(S, ortVon(c), 'heart', c.x, c.y - 26, 2, { spread: 6, vy: -14 });
    gefuehl(S, c, 'gluecklich', 2);
    for (const r of S.chars) if (r !== c && ortVon(r) === ortVon(c) && wohntIn(r, x.ort)) PS.Life.bump(S, c, r, 2);
  }

  // je Spielsekunde: abends bleiben bzw. Hinweis, nachts ins Bett, morgens heim (sonst noch eine Nacht)
  function schlafTick(S, h) {
    const p = PS.Cal.phase(S), abend = p === 'abend' || p === 'nacht', nachts = PS.Cal.daylight(S) < 0.35;
    for (const c of S.chars) {
      const x = cx(c), H = gruppe(ortVon(c));
      if (!x || unterwegs(c)) continue;
      if (!x.bleibt) {
        if (!an() || !abend) continue;
        if (x.geschickt && x.geschickt === H) uebernachten(S, c, H);
        else if (p === 'abend' && x.gast && x.hinweis !== tag(S) && kannUebernachten(S, c, H)) {
          x.hinweis = tag(S);
          c.bubble = { icon: IC_SCHLAFSACK, t: 0 };
          sfx('yawn', { at: c });
        }
        continue;
      }
      if (x.ort !== H) continue;
      if (x.morgen && abend && tag(S) > x.nacht) neueNacht(S, x, x.naechte + 1);
      const frei = c.mode === 'idle' || (c.mode === 'walk' && !(c.goal && c.goal.fromUser));
      if (nachts && !x.morgen && frei && !(c.cmdT < 8) && !imBett(S, c)) schlafenGehen(S, c);
      else if (x.morgen && frei && h >= 7 && h < 18 && (now(S) >= x.bis || h >= 12)) heimgehen(S, c);
    }
    if (abend) platzMachen(S, nachts);
  }

  /** Wer übernachtet dort (oder wartet als Geschickter auf den Abend)? */
  function bleibtIn(S, ort) {
    const H = gruppe(ort);
    return S.chars.filter((c) => { const x = cx(c); return !!x && hier(c, H) && ((x.bleibt && x.ort === H) || (an() && x.geschickt === H)); });
  }

  // Kissen über dem Kopf: bleibt heute Nacht (uebernachten-9)
  function drawBleibt(A, S, view) {
    for (let i = 0; i < S.chars.length; i++) {
      const c = S.chars[i], x = c.ext && c.ext.besuch;
      if (!x || !x.bleibt || x.morgen || c.mode === 'travel' || !PS.Loc.visibleIn(c, view && view.loc, S)) continue;
      const pd = PS.Sim.poseDef(PS.Sim.poseName(c)), m = PS.Sim.metricsOf(c);
      if (!pd.hidden && !pd.sleep) A.icon(IC_SCHLAFSACK, c.x - 15, c.y - ((m && m.h) || 26) - 8 - (Math.floor(S.time * 2) % 2));
    }
  }

  // ---------------------------------------------------------------------------
  // Pakete und Paketbote
  function katalogTypen() {
    const out = [];
    const T = PS.R.types;
    for (const n of Object.keys(T)) if (T[n] && T[n].catalog && !T[n].catalog.hidden) out.push(n);
    return out;
  }

  // Neue Katalog-Typen (Pack dazugekommen) warten auf ein Paket; beim ersten Mal ist alles bekannt
  function katalogPruefen(S) {
    const d = dat(S), ids = katalogTypen();
    if (!d.init) {
      d.bekannt = ids.slice(0, 400);
      d.init = true;
      return;
    }
    for (let i = 0; i < ids.length; i++) {
      if (d.bekannt.indexOf(ids[i]) >= 0) continue;
      if (d.bekannt.length < 400) d.bekannt.push(ids[i]);
      if (d.offen.indexOf(ids[i]) < 0 && d.offen.length < 200) d.offen.push(ids[i]);
    }
  }

  function naechsterInhalt(S) {
    const d = dat(S);
    while (d.offen.length) {
      const t = d.offen.shift();
      if (PS.R.types[t]) return { typ: t };
    }
    return { geschenk: U.pick(GESCHENKE) };
  }

  // Steht an [x, x + w) schon ein (ungeöffnetes) Paket? Mit Luft dazwischen, damit man jedes einzeln sieht.
  function paketDort(S, loc, level, x, w) {
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.type !== T_PAKET || o.held || o.level !== level || (o.loc || heim()) !== loc || (o.state && o.state.weg)) continue;
      if (o.x < x + w + 3 && o.x + w + 3 > x) return true;
    }
    return false;
  }

  function paketPlatz(S) {
    const home = heim(), L = PS.Loc.get(home);
    const e = (L && L.entry) || { level: 0, x: 8 };
    const level = e.level || 0;
    const w = typ({ type: T_PAKET }).w, maxX = L.width - w;
    const offs = [10, 22, 34, 46, 58];             // rechts vor der Tür, nie im Haustür-Hotspot (Ziehen auf die Tür)
    for (let i = 0; i < offs.length; i++) {
      const x = U.clamp(e.x + offs[i], 0, maxX);
      if (PS.World.isFree(home, level, x, w, S)) return x;
    }
    // Garten voll (Blumen, Schaukel, Sandkasten …): das Paket darf davor stehen, aber nie auf einem anderen Paket
    for (let x = e.x + 10; x <= maxX; x += 2) {
      const px = U.clamp(x, 0, maxX);
      if (!paketDort(S, home, level, px, w)) return px;
    }
    return U.clamp(e.x + 10, 0, maxX);
  }

  /** Paket mit Inhalt öffnen (Objekt o oder Hand-Ding von c). @returns {string|null} Typ-Id oder Hand-Ding */
  function paketOeffnen(S, o, c) {
    if (o && o.state.weg) return null;
    const d = dat(S);
    const loc = o ? o.loc || heim() : (c && c.loc) || heim();
    const r = o ? rect(o) : { x: c.x - 4, y: c.y - 18, w: 8, h: 6, cx: c.x };
    const level = o ? o.level : (c && c.level) || 0;
    const inhalt = naechsterInhalt(S);
    // Geschenk zuerst unterbringen (plan/07 §4: nie still scheitern): hinstellen (im vollen Zuhause macht
    // PS.World.addObject selbst Platz über die Spielzeugkiste), sonst in eine freie Hand. Klappt nichts, bleibt das
    // Paket zu und wackelt.
    let neuDa = null, gegeben = false;
    if (inhalt.geschenk) {
      const g = inhalt.geschenk;
      if (c && g.item && !c.item) gegeben = PS.Sim.give(S, c, g.item, {}) === true;
      if (!gegeben) {
        neuDa = hinstellen(S, g.obj, loc, level, r.cx + 4);
        if (!neuDa && g.item) gegeben = inDieHand(S, g.item, loc, r.cx);
      }
      if (!neuDa && !gegeben) {
        if (o) { o.state.wiggle = 1; PS.Sim.puff(S, loc, 'sparkle', r.cx, r.y - 2, 2, { spread: 4 }); }
        else if (c && !c.item) PS.Sim.give(S, c, I_PAKET, {});     // Hand-Paket: wieder in die Hand
        sfx('tap', { at: o || c });
        return null;
      }
    }
    if (o) { o.state.auf = 1; wegfunkeln(S, o); }
    sfx(S_RIP, { at: o || c });
    PS.Sim.puff(S, loc, PT_PAPIER, r.cx, r.y + 2, 8, { spread: 6, vy: -46, g: 150, life: 1.5, floor: r.y + r.h });
    let was = null;
    if (inhalt.typ) {
      // Neues fliegt in die Kiste (Reiter „Neu“ des Packs einrichten)
      was = inhalt.typ;
      d.neu.unshift(was);
      if (d.neu.length > 30) d.neu.length = 30;
      PS.Sim.puff(S, loc, 'sparkle', r.cx, r.y - 4, 10, { spread: 4, vx: -70, vy: -34, life: 1.3, color: C.yellow });
      sfx('sparkle', { at: o || c });
    } else {
      const g = inhalt.geschenk;
      was = g.item || g.obj;
      if (neuDa) {
        if (g.obj === T_SCHLAFSACK) neuDa.state.farbe = U.randi(0, 3);
        was = g.obj;
      }
      PS.Sim.puff(S, loc, 'sparkle', r.cx, r.y - 2, 8, { spread: 8 });
      PS.Sim.puff(S, loc, 'star', r.cx, r.y - 6, 2, { spread: 4, vy: -18 });
      sfx('sparkle', { at: o || c });
    }
    if (c) {
      gefuehl(S, c, 'aufgeregt', 2);
      freuen(c);
      PS.Sim.say(c, 'excited', 2);
    }
    d.zaehler.pakete++;
    PS.emit(ID + ':paketAuf', { S, o: o || null, inhalt: was, c: c || null });
    return was;
  }

  /** Paketbote jetzt losschicken (Elternmenü, andere Packs). @returns {boolean} */
  function paketBringen(S) {
    const d = dat(S);
    if (d.bote) return false;
    d.bote = { phase: 'warten', t: 0.5, x: 0, ziel: 0 };
    return true;
  }

  function paketAbstellen(S, x) {
    const home = heim();
    const L = PS.Loc.get(home);
    const level = L && L.entry ? L.entry.level || 0 : 0;
    const w = typ({ type: T_PAKET }).w;
    // inzwischen hat jemand ein Paket genau dorthin gestellt: neuen Platz suchen
    if (paketDort(S, home, level, L.placeX(level, Math.round(x), w), w)) x = paketPlatz(S);
    const o = PS.World.addObject(S, { type: T_PAKET, loc: home, level, x: L.placeX(level, Math.round(x), w) });
    klingelTon(S, findeTyp(S, T_KLINGEL, home));
    if (!o) return null;
    o.state.farbe = U.randi(0, 3);
    o.state.wiggle = 0.6;
    const r = rect(o);
    PS.Sim.puff(S, home, 'sparkle', r.cx, r.y, 5, { spread: 7 });
    for (let i = 0; i < S.chars.length; i++) {
      const c = S.chars[i];
      if ((c.loc || heim()) === home && !(c.mode === 'use' && c.use && c.use.pose === 'lie')) gefuehl(S, c, 'aufgeregt', 1);
    }
    PS.emit(ID + ':paketDa', { S, o });
    return o;
  }

  // Paketbote bewegt sich (Spielzeit; in der Pause steht er)
  function boteTick(S, dt) {
    const d = S.ext && S.ext.besuch;
    const b = d && d.bote;
    if (!b || !(dt > 0)) return;
    const breite = PS.Loc.get(heim()).width;
    if (b.phase === 'warten') {
      b.t -= dt;
      if (b.t <= 0) {
        b.phase = 'kommt';
        b.t = 0;                                   // Spielstand: t bleibt im gesäuberten Bereich
        b.x = breite + 24;
        b.ziel = paketPlatz(S);
        sfx(S_WAGEN, { at: heim(), volume: 0.8 });
      }
    } else if (b.phase === 'kommt') {
      b.x -= TUNE.boteTempo * dt;
      if (b.x <= b.ziel + 20) {
        b.x = b.ziel + 20;
        paketAbstellen(S, b.ziel);
        b.phase = 'winkt';
        b.t = 2;
      }
    } else if (b.phase === 'winkt') {
      b.t -= dt;
      if (b.t <= 0) { b.phase = 'geht'; b.t = 0; sfx(S_WAGEN, { at: heim(), volume: 0.7 }); }
    } else {
      b.x += TUNE.boteTempo * dt;
      if (b.x > breite + 40) d.bote = null;
    }
  }

  // ---------------------------------------------------------------------------
  // Morgens und jede Spielsekunde
  function morgen(S, day) {
    const d = dat(S);
    d.tag = day;
    schlafsaeckeWeg(S);
    for (let i = 0; i < S.chars.length; i++) {
      const c = S.chars[i], x = cx(c);
      if (!x || !x.bleibt || x.morgen || x.nacht >= day) continue;
      x.morgen = true;                               // Frühstück, gegen 11 Uhr heim
      x.bis = now(S) + TUNE.abholSek;
      if (!x.koffer) kofferHin(S, c);
    }
    const p = PS.Settings.get(ID, 'pakete');
    if (p !== 'aus' && !d.bote && zaehleTyp(S, T_PAKET, heim()) < 2 && (p !== 'selten' || U.chance(0.35))) {
      d.bote = { phase: 'warten', t: U.rand(15, 50), x: 0, ziel: 0 };
    }
  }

  function aufraeumen(S, sofort) {
    let ids = null;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (MEINE.indexOf(o.type) < 0 || !o.state || !o.state.weg) continue;
      if (sofort || !isNum(o.state.wegAb) || S.time - o.state.wegAb > 1.2 || S.time < o.state.wegAb) (ids || (ids = [])).push(o.id);
    }
    if (ids) for (let i = 0; i < ids.length; i++) PS.World.removeObject(S, ids[i]);
  }

  function tickSlow(S) {
    const d = dat(S), home = heim();
    aufraeumen(S, false);
    schlafsaeckeWeg(S);
    if (U.chance(0.25) && findeTyp(S, T_PAKET, home)) tuerFunkeln(S);
    const h = PS.Cal.time(S).h;
    schlafTick(S, h);
    // Besuch von selbst, tagsüber
    const mode = PS.Settings.get(ID, 'besuch');
    if (mode === 'aus' || mode === false) return;
    if (h < 9 || h >= 17 || now(S) - d.letzte < 60) return;
    if (gaesteIn(S, home) >= (mode === 'oft' ? TUNE.maxGaeste : Math.min(2, TUNE.maxGaeste))) return;
    const proTag = (mode === 'oft' ? 2.5 : 1.2) * TUNE.besuchProTag;
    if (U.chance(proTag / 224)) {
      d.letzte = now(S);
      klingeln(S, { quelle: 'selbst' });
    }
  }

  // ---------------------------------------------------------------------------
  // HD: Bild je Zustand (type.sprite, plan/04 §5.4). Ohne geladenes Bild zeichnet die alte draw-Funktion
  // darunter (Mischbetrieb, fällt in H3 weg). Wackeln versetzt der Kern; Hüpfen und Wiegen sind eigene Frames.
  const wackelt = (s) => s.wiggle > 0;
  // Ball: Sprunghöhe 0–4 logische px wie drawBall (|sin(t·9)|·4·wiggle, gerundet)
  const hupf = (s, S) => (wackelt(s) ? Math.round(Math.abs(Math.sin(S.time * 9)) * 4 * Math.min(1, s.wiggle)) : 0);
  // Strauß: Blüten wiegen sich um sw = −1, 0, +1 wie drawStrauss
  const wiegen = (s, S) => (wackelt(s) ? Math.round(Math.sin(S.time * 20) * Math.min(1, s.wiggle)) : 0);

  function spriteKlingel(o) {
    const w = o.state.wiggle;
    return w > 0.4 ? F_KLINGEL_DRUCK : w > 0 ? F_KLINGEL_RING : F_KLINGEL;
  }
  function spritePaket(o) {
    const s = o.state, k = (s.farbe | 0) & 3;
    return s.auf > 0 || s.weg ? F_PAKET_AUF[k] : F_PAKET[k];
  }
  function spriteSchlafsack(o) { return F_SACK[(o.state.farbe | 0) & 3]; }
  function spriteKoffer(o) { return o.state.open > 0 ? F_KOFFER_AUF : F_KOFFER; }
  function spriteBall(o, S) {
    const h = hupf(o.state, S);
    return h > 0 ? F_BALL_HUPF[Math.min(4, h) - 1] : F_BALL;
  }
  function spriteStrauss(o, S) {
    const sw = wiegen(o.state, S);
    return sw > 0 ? F_STRAUSS_WACKELN[0] : sw < 0 ? F_STRAUSS_WACKELN[1] : F_STRAUSS;
  }

  // ---------------------------------------------------------------------------
  // Zeichnen (heiße Pfade: keine Allokation, kein Zufall). Rückfall, solange ein Bild fehlt (plan/04 H3: weg)
  function drawKlingel(x, y, w, h, s) {
    const A = PS.Art, R = A.R, P = A.P;
    A.box(x + 1, y, 8, 10, C.wood);                       // Holzplatte
    R(x + 2, y + 1, 6, 1, C.woodLight);
    R(x + 2, y + 8, 6, 1, C.woodDark);
    const dn = s.wiggle > 0.4 ? 1 : 0;                    // gedrückt
    R(x + 3, y + 3 + dn, 4, 2, MESSING_D);                // runder Messingring
    R(x + 4, y + 2 + dn, 2, 4, MESSING_D);
    R(x + 4, y + 3 + dn, 2, 2, dn ? MESSING_D : MESSING);
    P(x + 4, y + 3 + dn, dn ? MESSING : MESSING_L);
    R(x + 3, y + 7, 4, 1, C.white);                       // leeres Namensschild
    if (s.wiggle > 0) {                                   // Schallbögen
      P(x - 1, y + 3, MESSING); P(x - 2, y + 2, MESSING); P(x - 2, y + 4, MESSING);
      P(x + 10, y + 3, MESSING); P(x + 11, y + 2, MESSING); P(x + 11, y + 4, MESSING);
    }
  }

  function drawPaket(x, y, w, h, s) {
    const A = PS.Art, R = A.R, P = A.P;
    const k = (s.farbe | 0) & 3, band = BAND[k], bandD = BAND_D[k];
    if (s.auf > 0 || s.weg) {
      A.box(x, y + 3, 12, 7, KARTON);
      R(x + 1, y + 4, 10, 2, KARTON_D);                   // innen
      R(x + 1, y + 7, 10, 1, KARTON_L);
      R(x - 3, y + 1, 4, 3, C.ink); R(x - 2, y + 2, 3, 1, KARTON_L);     // Laschen offen
      R(x + 11, y + 1, 4, 3, C.ink); R(x + 11, y + 2, 3, 1, KARTON_L);
      R(x + 5, y + 7, 2, 2, band); P(x + 4, y + 9, bandD); P(x + 7, y + 9, bandD);   // gerissene Schnur
      return;
    }
    A.box(x, y + 1, 12, 9, KARTON);
    R(x + 1, y + 2, 10, 1, KARTON_L);
    R(x + 1, y + 8, 10, 1, KARTON_D);
    R(x + 1, y + 5, 10, 1, band);                         // Schnur quer
    R(x + 5, y + 2, 2, 7, band);                          // Schnur längs
    P(x + 6, y + 8, bandD);
    R(x + 3, y - 1, 2, 2, band); R(x + 7, y - 1, 2, 2, band);   // Schleife
    R(x + 5, y, 2, 1, bandD);
    P(x + 3, y - 1, bandD); P(x + 8, y - 1, bandD);
  }

  function drawSchlafsack(x, y, w, h, s) {
    const A = PS.Art, R = A.R, P = A.P;
    const k = (s.farbe | 0) & 3, f = SACK[k], fl = SACK_L[k], fd = SACK_D[k];
    A.box(x, y + 1, w, h - 1, f);                         // gesteppter Sack
    R(x + 1, y + 2, w - 2, 1, fl);
    R(x + 1, y + h - 2, w - 2, 1, fd);
    for (let i = x + 11; i < x + w - 1; i += 4) R(i, y + 2, 1, h - 3, fd);   // Steppnähte
    A.box(x + 1, y, 8, 4, C.white);                       // Kissen
    R(x + 2, y + 1, 6, 1, '#ffffff');
    P(x + w - 3, y + 3, C.greyLight);                     // Reißverschluss
  }

  function drawKoffer(x, y, w, h, s) {
    const A = PS.Art, R = A.R, P = A.P;
    if (s.open > 0) {                                     // Deckel auf, Kleider schauen heraus
      A.box(x, y - 4, 14, 4, KOFFER_D);
      R(x + 2, y, 3, 3, C.blue); R(x + 6, y - 1, 3, 4, C.yellow); R(x + 10, y, 2, 3, C.pink);
    } else {
      R(x + 5, y, 4, 1, C.ink); P(x + 5, y + 1, C.ink); P(x + 8, y + 1, C.ink);   // Griff
    }
    A.box(x, y + 2, 14, 8, KOFFER);
    R(x + 1, y + 3, 12, 1, KOFFER_L);
    R(x + 1, y + 8, 12, 1, KOFFER_D);
    R(x + 3, y + 3, 1, 6, C.brown); R(x + 10, y + 3, 1, 6, C.brown);   // Riemen
    R(x + 5, y + 5, 3, 2, C.yellow); P(x + 6, y + 4, C.yellow);         // Stern-Aufkleber
    P(x + 8, y + 6, C.teal);
    R(x + 1, y + 10, 2, 1, C.ink); R(x + 11, y + 10, 2, 1, C.ink);     // Füßchen
  }

  function drawTeddy(x, y, w, h, s) {
    const A = PS.Art, R = A.R, P = A.P;
    A.box(x + 1, y, 3, 3, TEDDY); A.box(x + 6, y, 3, 3, TEDDY);        // Ohren
    A.box(x + 1, y + 5, 8, 5, TEDDY);                                    // Körper
    R(x + 3, y + 6, 4, 3, TEDDY_L);
    R(x, y + 6, 2, 3, TEDDY_D); R(x + 8, y + 6, 2, 3, TEDDY_D);          // Arme
    A.box(x + 2, y + 1, 6, 5, TEDDY);                                    // Kopf
    P(x + 3, y + 2, C.ink); P(x + 6, y + 2, C.ink);
    R(x + 4, y + 3, 2, 2, TEDDY_L); P(x + 4, y + 3, C.ink);
    R(x + 4, y + 6, 2, 1, C.red);                                        // Schleife
  }

  function drawBall(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P;
    const hop = hupf(s, S);
    const by = y + 1 - hop;
    if (hop > 0) R(x + 3, y + 9, 4, 1, SCHATTEN);
    R(x + 2, by + 1, 6, 8, C.ink); R(x + 1, by + 2, 8, 6, C.ink);
    R(x + 3, by + 2, 4, 6, C.red); R(x + 2, by + 3, 6, 4, C.red);
    R(x + 2, by + 5, 6, 1, C.white);
    R(x + 3, by + 3, 4, 1, C.yellow);
    P(x + 3, by + 2, C.white);
  }

  function drawStrauss(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P;
    const sw = wiegen(s, S);
    R(x + 4, y + 3, 1, 5, C.grassDark); R(x + 6, y + 2, 1, 6, C.grassDark); P(x + 3, y + 5, C.grassDark);
    R(x + 1 + sw, y + 3, 3, 2, C.red); P(x + 2 + sw, y + 3, C.yellow);
    R(x + 4 - sw, y, 3, 2, C.purple); P(x + 5 - sw, y, C.white);
    R(x + 7 + sw, y + 2, 2, 2, C.pink); P(x + 7 + sw, y + 2, C.yellow);
    P(x + 2, y + 6, C.green); P(x + 8, y + 5, C.green);
    A.box(x + 2, y + 7, 6, 6, VASE);
    R(x + 3, y + 8, 4, 1, VASE_L);
    P(x + 3, y + 10, C.white);
  }

  // Paketbote als Bild (plan/04 §5.5 A.spr): Wagen hinter, Figur vor; beide Frames schauen nach rechts
  // (Phase „geht“), für „kommt“/„winkt“ gespiegelt um den Fußpunkt (Pivot). Laufen, Winken und Räder über die
  // frameTags des Blatts (Dauern aus der Datei). false = Bild fehlt noch, der Code-Bote zeichnet.
  function boteBild(A, S, b, x, y, laeuft, dir) {
    const t = S.time;
    const voll = b.phase === 'kommt', Sp = PS.Sprites;
    if (!Sp) return false;
    const wagen = laeuft ? Sp.anim(voll ? TAG_WAGEN_VOLL : TAG_WAGEN_HALB, t) : voll ? F_WAGEN_VOLL : F_WAGEN_HALB;
    const figur = b.phase === 'winkt' ? Sp.anim(TAG_BOTE_WINKT, t) : laeuft ? Sp.anim(TAG_BOTE_LAUF, t) : F_BOTE_STEHT;
    if (!Sp.drawable(wagen) || !Sp.drawable(figur)) return false;
    bild(A, wagen, x, y, dir < 0);
    bild(A, figur, x, y, dir < 0);
    return true;
  }

  // Paketbote mit Bollerwagen (Render-Hook, z ACTORS)
  function drawBote(A, S, view) {
    const d = S.ext && S.ext.besuch;
    const b = d && d.bote;
    if (!b || b.phase === 'warten') return;
    const R = A.R, P = A.P, box = A.box;
    const L = PS.Loc.get(heim());
    const y = L ? L.floorY(0) : 190;
    const x = Math.round(b.x);
    const laeuft = b.phase === 'kommt' || b.phase === 'geht';
    const dir = b.phase === 'geht' ? 1 : -1;
    if (boteBild(A, S, b, x, y, laeuft, dir)) return;
    const ph = laeuft ? Math.floor(S.time * 8) % 4 : 0;
    const bob = ph % 2 ? -1 : 0;
    // Bollerwagen hinter der Figur
    const wx = dir < 0 ? x + 8 : x - 26;
    R(dir < 0 ? x + 3 : x - 8, y - 9, 6, 1, C.woodDark);          // Deichsel
    if (b.phase === 'kommt') {                                       // Pakete im Wagen
      box(wx + 2, y - 15, 7, 6, KARTON); R(wx + 5, y - 14, 1, 4, C.red);
      box(wx + 9, y - 14, 6, 5, KARTON); R(wx + 9, y - 12, 6, 1, C.blue);
    } else {
      box(wx + 9, y - 14, 6, 5, KARTON); R(wx + 9, y - 12, 6, 1, C.blue);
    }
    box(wx, y - 10, 18, 6, C.wood);
    R(wx + 1, y - 9, 16, 1, C.woodLight);
    R(wx + 6, y - 8, 1, 3, C.woodDark); R(wx + 11, y - 8, 1, 3, C.woodDark);
    const sp = laeuft ? Math.floor(S.time * 6) % 2 : 0;              // Räder drehen sich
    box(wx + 1, y - 5, 5, 5, C.red); P(wx + 2 + sp * 2, y - 3, C.white);
    box(wx + 12, y - 5, 5, 5, C.red); P(wx + 13 + sp * 2, y - 3, C.white);
    // Beine
    const la = ph === 1 ? 1 : 0, lb = ph === 3 ? 1 : 0;
    R(x - 3, y - 6, 2, 6 - la, HOSE); R(x + 1, y - 6, 2, 6 - lb, HOSE);
    R(x - 3, y - 1 - la, 2, 1, C.ink); R(x + 1, y - 1 - lb, 2, 1, C.ink);
    // Körper mit Jacke und Umhängetasche
    box(x - 4, y - 14 + bob, 8, 9, JACKE);
    R(x - 3, y - 13 + bob, 6, 1, JACKE_L);
    R(x - 3, y - 9 + bob, 6, 1, C.yellow);
    R(dir < 0 ? x - 4 : x + 2, y - 10 + bob, 2, 3, C.brown);
    // Arme: einer hält die Deichsel, der andere winkt beim Abstellen
    R(dir < 0 ? x + 4 : x - 5, y - 12 + bob, 1, 4, JACKE);
    if (b.phase === 'winkt') {
      const up = Math.floor(S.time * 4) % 2;
      R(dir < 0 ? x - 5 : x + 4, y - 19 + bob - up, 1, 6, JACKE);
      P(dir < 0 ? x - 5 : x + 4, y - 20 + bob - up, HAUT_BOTE);
    } else {
      R(dir < 0 ? x - 5 : x + 4, y - 12 + bob, 1, 5, JACKE);
    }
    // Kopf mit Mütze
    box(x - 5, y - 23 + bob, 10, 9, HAUT_BOTE);
    R(x - 5, y - 21 + bob, 1, 3, HAAR_BOTE); R(x + 4, y - 21 + bob, 1, 3, HAAR_BOTE);
    R(x - 5, y - 25 + bob, 10, 3, MUETZE); R(x - 4, y - 26 + bob, 8, 1, MUETZE);
    R(dir < 0 ? x - 7 : x + 5, y - 22 + bob, 3, 1, MUETZE_D);
    P(x, y - 24 + bob, C.yellow);
    P(x - 2, y - 19 + bob, C.ink); P(x + 2, y - 19 + bob, C.ink);
    P(x - 3, y - 17 + bob, C.cheek); P(x + 3, y - 17 + bob, C.cheek);
    R(x - 1, y - 17 + bob, 2, 1, b.phase === 'winkt' ? '#a3443f' : C.ink);
  }

  // ---------------------------------------------------------------------------
  // Antippen
  function tapKlingel(S, o) { klingelAntippen(S, o); }

  function tapPaket(S, o) {
    if (o.state.weg) { o.state.wiggle = 1; sfx('tap', { at: o }); return; }
    paketOeffnen(S, o, null);
  }

  function tapSchlafsack(S, o, r) {
    o.state.farbe = ((o.state.farbe | 0) + 1) & 3;              // Durchwechseln: nächste Bonbonfarbe
    o.state.wiggle = 1;
    sfx(S_RASCHELN, { at: o });
    const q = r || rect(o);
    PS.Sim.puff(S, o.loc || heim(), 'sparkle', q.cx, q.y + 1, 3, { spread: 8, color: SACK[o.state.farbe] });
  }

  function tapKoffer(S, o) { kofferAuf(S, o, null); }

  function tapTeddy(S, o, r) {
    o.state.wiggle = 1;
    sfx(S_QUIETSCH, { at: o });
    const q = r || rect(o);
    PS.Sim.puff(S, o.loc || heim(), 'heart', q.cx, q.y - 2, 1, { vy: -14 });
  }

  function tapBall(S, o, r) {
    o.state.wiggle = 1.6;
    sfx('pop', { at: o, pitch: 1.2 });
    const q = r || rect(o);
    PS.Sim.puff(S, o.loc || heim(), 'star', q.cx, q.y - 4, 1, { vy: -16 });
  }

  function tapStrauss(S, o, r) {
    o.state.wiggle = 1.4;
    sfx('pop', { at: o });
    const q = r || rect(o);
    PS.Sim.puff(S, o.loc || heim(), 'flower', q.cx, q.y, 3, { spread: 5, vy: -18 });
  }

  // ---------------------------------------------------------------------------
  // Klänge (03 §4.2: Höhepunkt ≤ 0,20, Aktion ≤ 0,30; Rückgabe: Endzeit)
  const SOUNDS = {
    [S_KLINGEL](A, c, d, t, p, v) {                       // ding-dang-dong, weich wie eine Hausglocke
      const fs = [784, 659, 523];
      let end = t;
      for (let i = 0; i < 3; i++) {
        const s = t + i * 0.26;
        A.T(c, d, s, { f: fs[i] * 2 * p, a: 0.003, r: 0.3, v: 0.05 * v });
        end = Math.max(end, A.T(c, d, s, { f: fs[i] * p, a: 0.004, h: 0.03, r: i === 2 ? 0.8 : 0.4, v: 0.26 * v }));
      }
      return end;
    },
    [S_RIP](A, c, d, t, p, v) {                           // Schnur reißt, Papier ratscht
      A.N(c, d, t, { ft: 'bandpass', fc: [[0, 2200 * p], [0.12, 900 * p]], q: 1.2, a: 0.004, h: 0.05, r: 0.08, v: 0.55 * v });
      return A.N(c, d, t + 0.13, { ft: 'bandpass', fc: [[0, 1800 * p], [0.16, 700 * p]], q: 1.2, a: 0.004, h: 0.06, r: 0.1, v: 0.5 * v });
    },
    [S_BYE](A, c, d, t, p, v) {                           // freundliches Tschüss: zwei Töne abwärts
      A.T(c, d, t, { w: 'triangle', f: 784 * p, f2: 698 * p, gl: 0.12, a: 0.006, h: 0.06, r: 0.18, v: 0.24 * v });
      return A.T(c, d, t + 0.2, { w: 'triangle', f: 659 * p, f2: 523 * p, gl: 0.2, a: 0.006, h: 0.05, r: 0.35, v: 0.24 * v });
    },
    [S_RASCHELN](A, c, d, t, p, v) {                      // Schlafsack raschelt
      return A.N(c, d, t, { ft: 'bandpass', f: 3000 * p, q: 0.8, a: 0.02, h: 0.12, r: 0.16, v: 0.35 * v, trem: [18, 0.7] });
    },
    [S_KOFFER](A, c, d, t, p, v) {                        // Schnallen klicken, Kleider wuschen heraus
      A.T(c, d, t, { w: 'square', f: 1700 * p, a: 0.002, r: 0.02, v: 0.06 * v });
      A.T(c, d, t + 0.07, { w: 'square', f: 1500 * p, a: 0.002, r: 0.02, v: 0.06 * v });
      return A.N(c, d, t + 0.12, { ft: 'bandpass', fc: [[0, 600 * p], [0.25, 1700 * p]], q: 1, a: 0.05, r: 0.25, v: 0.35 * v });
    },
    [S_WAGEN](A, c, d, t, p, v) {                         // Bollerwagen rumpelt leise
      return A.N(c, d, t, { ft: 'lowpass', f: 520 * p, a: 0.06, h: 0.5, r: 0.3, v: 0.32 * v, trem: [13, 0.8] });
    },
    [S_QUIETSCH](A, c, d, t, p, v) {                      // Teddy quietscht
      A.T(c, d, t, { f: 900 * p, f2: 1350 * p, gl: 0.08, a: 0.005, r: 0.08, v: 0.22 * v });
      return A.T(c, d, t + 0.13, { f: 1000 * p, f2: 1450 * p, gl: 0.08, a: 0.005, r: 0.09, v: 0.2 * v });
    },
  };

  // ---------------------------------------------------------------------------
  // Registrierung
  const use = (o) => Object.assign({ stages: ALLE_STUFEN }, o);

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Es klingelt! (Besuch und Pakete)',
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['besuch:bote'],
    requires: ['grundhaus'],
    optional: ['familien-editor', 'nachbarn', 'grosseltern', 'freunde', 'wachsen'],
    canDisable: true,

    types: {
      [T_KLINGEL]: {
        w: 10, h: 10, wall: 25, movable: false, layer: PS.LAYER.WALL, place: 'innen',
        tags: ['klingel', 'wand'], sprite: spriteKlingel, draw: drawKlingel, tap: tapKlingel,
      },
      [T_PAKET]: {
        w: 12, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        tags: ['ding', 'paket', 'geschenk'], item: I_PAKET,
        state: { farbe: 0, auf: 0, weg: 0, wegAb: 0 }, persist: ['farbe', 'weg'],
        sprite: spritePaket, draw: drawPaket, tap: tapPaket,
        use: use({
          ads: { fun: 12 }, dur: 2.5, pose: P_AUSPACKEN, slots: [6], sfx: S_RIP,
          appeal(S, c, o) { return o.state.weg ? 0 : 0.3; },   // das Kind soll selbst auspacken dürfen
          end(S, c, o, interrupted) { if (!interrupted) paketOeffnen(S, o, c); },
        }),
      },
      [T_SCHLAFSACK]: {
        w: 22, h: 6, movable: true, layer: PS.LAYER.FURN, place: 'beides',
        tags: ['bett', 'schlafplatz', 'schlafsack', 'schlafen'],
        kiste: true,                    // geschenkte/gekaufte sind Kram (Spielzeugkiste); die der Gäste: Filter → false
        state: { farbe: 0, leih: 0, gast: null, weg: 0, wegAb: 0 }, persist: ['farbe', 'leih', 'gast'],
        catalog: { group: 'schlafen', order: 60, price: 4 },
        sprite: spriteSchlafsack, draw: drawSchlafsack, tap: tapSchlafsack,
        use: use({
          ads: { energy: 6 }, dur: 0, pose: 'lie', slots: [9], sitY: 2, sfx: S_RASCHELN,
          appeal(S, c) { return istGast(S, c) ? 1.6 : 0.8; },
          // nachts durchschlafen, wer übernachtet auch abends (uebernachten-5)
          done(S, c, o, dl) {
            if (dl < 0.35) return false;
            const x = cx(c);
            if (x && x.bleibt && !x.morgen && abends(S)) return false;
            return (dl >= 0.9 && c.needs.energy >= 60) || c.needs.energy >= 98;
          },
        }),
      },
      [T_KOFFER]: {
        w: 14, h: 11, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['koffer'],
        state: { gast: null, weg: 0, wegAb: 0 }, persist: ['gast', 'weg'],
        sprite: spriteKoffer, draw: drawKoffer, tap: tapKoffer,
        use: use({ dur: 1.5, pose: P_AUSPACKEN, slots: [7],
          end(S, c, o, interrupted) { if (!interrupted) kofferAuf(S, o, c); } }),
      },
      [T_TEDDY]: {
        w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        tags: ['ding', 'spielzeug', 'kuscheltier'], item: I_TEDDY,
        catalog: { group: 'spielen', order: 90, price: 2 },
        sprite: T_TEDDY, draw: drawTeddy, tap: tapTeddy,
        use: use({ ads: { fun: 10 }, dur: 5, pose: 'play', slots: [5], sfx: S_QUIETSCH }),
      },
      [T_BALL]: {
        w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        tags: ['ding', 'spielzeug', 'ball'], item: I_BALL, skill: 'sport',
        catalog: { group: 'spielen', order: 91, price: 1, hidden: true },   // Dublette zu haustiere:ball
        sprite: spriteBall, draw: drawBall, tap: tapBall,
        use: use({ ads: { fun: 14 }, dur: 5, pose: 'play', slots: [5] }),
      },
      [T_STRAUSS]: {
        w: 10, h: 13, movable: true, layer: PS.LAYER.SMALL, place: 'innen',
        tags: ['ding', 'blumen', 'deko'], item: I_BLUMEN,
        catalog: { group: 'deko', order: 60, price: 2 },
        sprite: spriteStrauss, draw: drawStrauss, tap: tapStrauss,
      },
    },

    placements: [
      { id: T_KLINGEL, type: T_KLINGEL, loc: 'zuhause', level: 0, x: 359, ifFree: true },   // Flur, neben der Haustür
    ],

    // Hand-Dinge: sprite = Frame item.<name> (Pivot = Handpunkt), gezeichnet von den HD-Figuren (hd/figuren,
    // 41-figuren.js drawItem); bis dahin und ohne Bild zeichnet draw an F.handR.
    items: {
      [I_PAKET]: {
        sprite: 'item.' + I_PAKET,
        draw(x, y) {
          const A = PS.Art;
          A.box(x - 3, y - 5, 7, 6, KARTON);
          A.R(x - 2, y - 3, 5, 1, C.red); A.R(x, y - 4, 1, 4, C.red); A.P(x - 1, y - 6, C.red); A.P(x + 1, y - 6, C.red);
        },
        use: { ads: { fun: 12 }, dur: 2, pose: P_AUSPACKEN, consume: true },
        objType: T_PAKET,
      },
      [I_KOFFER]: {
        sprite: 'item.' + I_KOFFER,
        draw(x, y) {
          const A = PS.Art;
          A.R(x - 1, y - 4, 3, 1, C.ink);
          A.box(x - 3, y - 3, 7, 5, KOFFER);
          A.R(x - 2, y - 2, 5, 1, KOFFER_L); A.P(x, y - 1, C.yellow);
        },
        objType: T_KOFFER,
      },
      [I_BLUMEN]: {
        // Kinder (kurzer Rumpf, die Hand liegt dicht unter dem Kinn) und Sitzende halten den Strauß tief über der
        // Faust, sonst lägen die Blüten auf Mund und Wangen; hochgereckt oder zur Seite bleibt der lange Strauß.
        sprite(c, F) {
          const unten = F.armR === 0 || F.armR === 2;
          return unten && (F.sitting || F.handR.y - F.bodyTop < 7) ? F_BLUMEN_TIEF : F_BLUMEN;
        },
        draw(x, y) {
          const A = PS.Art;
          A.R(x, y - 4, 1, 4, C.grassDark); A.P(x - 1, y - 3, C.grassDark);
          A.P(x - 1, y - 5, C.red); A.P(x + 1, y - 6, C.yellow); A.P(x, y - 6, C.pink); A.P(x + 1, y - 4, C.purple);
          A.P(x - 2, y - 6, C.pink);
        },
        wert: 2, objType: T_STRAUSS,
      },
      [I_TEDDY]: {
        sprite: 'item.' + I_TEDDY,
        draw(x, y) {
          const A = PS.Art;
          A.P(x - 2, y - 6, TEDDY); A.P(x + 2, y - 6, TEDDY);
          A.R(x - 2, y - 5, 5, 5, TEDDY); A.R(x - 1, y - 2, 3, 2, TEDDY_L);
          A.P(x - 1, y - 4, C.ink); A.P(x + 1, y - 4, C.ink);
        },
        use: { ads: { fun: 8 }, dur: 3, pose: 'play' },
        wert: 2, objType: T_TEDDY,
      },
      [I_BALL]: {
        sprite: 'item.' + I_BALL,
        draw(x, y) {
          const A = PS.Art;
          A.R(x - 2, y - 4, 4, 4, C.red); A.R(x - 2, y - 2, 4, 1, C.white); A.P(x - 1, y - 4, C.white);
        },
        use: { ads: { fun: 12 }, dur: 3, pose: 'play' },
        wert: 1, skill: 'sport', objType: T_BALL,
      },
    },

    poses: {
      [P_WINKEN]: {
        face: 'happy',
        arms(t) { return [Math.floor(t * 4) % 2, 1]; },     // rechte Hand oben, linke winkt mit (2 Hz)
        bob(t) { return Math.floor(t * 4) % 2 ? -1 : 0; },
      },
      [P_AUSPACKEN]: {
        sitting: true, face: 'wow',
        arms(t) { const a = Math.floor(t * 4) % 2; return [a, 1 - a]; },
        fx: { every: 1.1, run(S, c, o) {
          PS.Sim.puff(S, c.loc || heim(), PT_PAPIER, c.x, c.y - 10, 2, { spread: 4, vy: -30, g: 140, life: 1, floor: c.y });
          if (U.chance(0.5)) sfx(S_RIP, { at: c, volume: 0.5 });
        } },
      },
    },

    // Partikel: Frame p.<name>.<n> nach p.seed (Pivot = Punkt der alten Rechtecke), sonst wie bisher Rechtecke
    particles: {
      [PT_PAPIER](A, p, x, y) {
        const k = p.seed > 0.5 ? 1 : 0;
        if (!bild(A, F_PAPIER[k], x, y)) { A.R(x, y, 2, 1, KARTON); A.P(x + k, y + 1, KARTON_D); }
      },
      [PT_KLEID](A, p, x, y) {
        const k = Math.floor(p.seed * KLEID.length) % KLEID.length;
        if (!bild(A, F_KLEID[k], x, y)) A.R(x - 1, y - 1, 3, 2, KLEID[k]);
      },
      [PT_KONFETTI](A, p, x, y) {
        const k = Math.floor(p.seed * KONFETTI.length) % KONFETTI.length;
        if (!bild(A, F_KONFETTI[k], x, y)) A.R(x, y, 2, 1, KONFETTI[k]);
      },
    },

    // Symbole: A.icon nimmt icon.<name> aus dem Blatt, sobald es geladen ist; rows/pal bleiben der Rückfall
    icons: {
      [IC_WINKEN]: { rows: ['.s.s.s.', '.s.s.s.', 'ssssss.', 'sssssss', '.sssss.', '..ddd..', '..ddd..'],
        pal: { s: '#f0b98d', d: C.teal } },
      [IC_SCHLAFSACK]: { rows: ['....yy.', '.....y.', '....yy.', '.......', 'wwppppp', 'wwpdpdp', '.ppppp.'],
        pal: { y: C.yellow, w: C.white, p: '#f49ac1', d: '#d97aa3' } },
      [IC_TUER]: { rows: ['.rrrrr.', '.rrrrr.', '.rdrdr.', '.rrrry.', '.rrrrr.', '.rdrdr.', '.rrrrr.'],
        pal: { r: '#c0504d', d: '#9a3a38', y: C.yellow } },
      [IC_KLINGEL]: { rows: ['...y...', '..yyy..', '.yyyyy.', '.yyyyy.', 'yyyyyyy', '.......', '...o...'],
        pal: { y: MESSING, o: C.orange } },
      [IC_PAKET]: { rows: ['..r.r..', '...r...', 'bbbrbbb', 'bbbrbbb', 'rrrrrrr', 'bbbrbbb', 'bbbrbbb'],
        pal: { b: KARTON, r: C.red } },
    },

    sounds: SOUNDS,

    render: [{ id: ID + ':bote', z: PS.Z.ACTORS, loc: 'zuhause', draw: drawBote },
      { id: ID + ':bleibt', z: PS.Z.BUBBLES, loc: null, draw: drawBleibt }],

    actions: {
      [A_BEGRUESSEN]: {   // Familie läuft zum neuen Gast und begrüßt ihn (Herzen, Blumen)
        band: 'wunsch', stages: ALLE_STUFEN, cooldown: 40,
        plan(S, c, ctx) {
          if (istGast(S, c)) return null;
          const list = (ctx && ctx.chars) || S.chars, t = now(S);
          for (let i = 0; i < list.length; i++) {
            const g = list[i], x = cx(g);
            if (g === c || !x || !x.gast || (g.loc || heim()) !== (c.loc || heim())) continue;
            if (t - x.seit > 60 || x.begruesst.indexOf(c.id) >= 0) continue;
            return { score: 55, target: g.id };
          }
          return null;
        },
        run(S, c, plan) {
          const g = plan && PS.Sim.findChar(S, plan.target);
          if (!g || g === c) return false;
          return PS.Sim.walkTo(S, c, { loc: g.loc || heim(), level: g.level, x: g.x + (c.x < g.x ? -10 : 10) },
            { action: A_BEGRUESSEN, gast: g.id });
        },
        arrive(S, c, goal) {
          PS.Sim.busy(S, c, { dur: 1.6, pose: P_WINKEN, action: A_BEGRUESSEN, data: { gast: goal.gast } });
        },
        done(S, c, data, interrupted) {
          const g = !interrupted && data ? PS.Sim.findChar(S, data.gast) : null;
          if (g) gruss(S, c, g);
        },
        ring: { icon: IC_WINKEN, on: 'char', minHerzen: 0, when(S, a, b) { return istGast(S, b) || istGast(S, a); } },
      },
      [A_UEBERNACHTEN]: {   // nur über das Rad: der Gast bleibt über Nacht (und rollt den Schlafsack aus)
        band: 'wunsch',
        plan() { return null; },
        run(S, a, plan) {
          const b = plan && PS.Sim.findChar(S, plan.target);
          if (!b || !uebernachten(S, b)) return false;
          if (abends(S)) schlafenGehen(S, b);
          freuen(a);
          return true;
        },
        ring: { icon: IC_SCHLAFSACK, on: 'char', minHerzen: 0,
          when(S, a, b) { const x = cx(b); return !(x && x.bleibt) && kannUebernachten(S, b); } },
      },
      [A_FRUEHSTUECK]: {   // morgens frühstückt der Gast mit einer Bewohnerin
        band: 'routine', cooldown: 30,
        plan(S, c, ctx) {
          const x = cx(c);
          if (!x || !x.bleibt || x.essen || !ctx || ctx.phase !== 'morgen' || gruppe(ctx.loc) !== x.ort) return null;
          const o = ctx.nearest(c, istEssen, { free: true });
          return o ? { score: 80, target: o.id } : null;
        },
        run(S, c, plan, ctx) {
          const o = plan && PS.Sim.findObj(S, plan.target);
          if (!o || !PS.Sim.use(S, c, o, { action: A_FRUEHSTUECK })) return false;
          const x = cx(c);
          S.chars.some((r) => r.mode === 'idle' && ortVon(r) === ortVon(c) && wohntIn(r, x.ort) &&
            PS.Sim.use(S, r, ctx.nearest(r, istEssen, { free: true }), { action: A_FRUEHSTUECK }));
          return true;
        },
      },
      [A_HEIMBRINGEN]: {   // nur aus heimgehen (runAction): eine Große reist mit den Kindern heim
        band: 'wunsch', stages: ['teen', 'erwachsen', 'senior'],
        plan() { return null; },
        run(S, a, plan) {
          const t = plan && plan.target;
          if (!t || !Array.isArray(t.ids) || typeof t.ziel !== 'string') return false;
          return !!PS.Loc.travelGroup(S, t.ids, t.ziel, {});
        },
      },
      [A_TSCHUESS]: {   // nur über das Rad: der Gast geht winkend heim
        band: 'wunsch',
        plan() { return null; },
        run(S, a, plan) {
          const b = plan && PS.Sim.findChar(S, plan.target);
          if (!b || !istGast(S, b)) return false;
          winken(a);
          PS.Sim.say(a, 'happy', 2);
          verabschieden(S, b, true);
          return true;
        },
        ring: { icon: IC_TUER, on: 'char', minHerzen: 0, when(S, a, b) { return istGast(S, b); } },
      },
      [A_REIN]: {   // Gast kommt durch die Tür herein und winkt (nur über walkTo aus ankommen)
        band: 'wunsch',
        plan() { return null; },
        run() { return false; },
        arrive(S, c) {
          PS.Sim.busy(S, c, { dur: 1.4, pose: P_WINKEN, action: A_REIN });
          PS.Sim.say(c, 'happy', 2);
        },
      },
    },

    on: {
      dayStart(e) { morgen(e.S, isNum(e.day) ? e.day : tag(e.S)); },
      // Ein Gast zieht anders ein (Familienwand im Familienbuch): ist dann kein Gast mehr, sonst setzte das Laden
      // (alte Stände mit setHome der Nacht) sein Zuhause zurück
      homeChanged(e) {
        const x = e && cx(e.c);
        if (!x || !x.gast || e.to !== heim() || x.heim === heim()) return;
        x.gast = false;
        schlafEnde(x);
        x.geschickt = null;
      },
      charPickedUp(e) { if (e.c) e.c._besuchGehoben = e.S.time; },
      // Abends Gast auf Bett, Sofa, Schlafsack ziehen: übernachtet (in jedem Zuhause)
      objectUseStart(e) {
        const S = e.S, c = e.c, o = e.o;
        if (!c || !o) return;
        const x = cx(c);
        if (x && x.bleibt && !x.essen && (x.morgen || PS.Cal.phase(S) === 'morgen') && istEssen(o)) { fruehstuecken(S, c); return; }
        if ((x && x.bleibt) || !abends(S) || !schlafplatz(o)) return;
        const H = gruppe(ortVon(o));
        if (heimGruppe(c) === H || !istZuhause(S, H)) return;
        // nachts bei Besuch eingeschlafen: übernachtet
        if (PS.Cal.daylight(S) < 0.35 && istBett(o)) { uebernachten(S, c, H); return; }
        const gehoben = c._besuchGehoben, gast = istGast(S, c);
        if (!(e.fromUser || (isNum(gehoben) && S.time - gehoben < 8) || (gast && o.type === T_SCHLAFSACK))) return;
        if (!uebernachten(S, c, H) && klein(c) && an()) winken(c);
      },
      // Vom Kind in ein anderes Zuhause geschickt: merken (uebernachten-1); woandershin: Übernachtung vorbei
      travelStart(e) {
        const S = e.S, c = e.e;
        if (!e.fromUser || !S || !c || !c.needs || S.chars.indexOf(c) < 0) return;
        const H = gruppe(e.to), x = cx(c);
        if (x && x.bleibt && x.ort !== H) schlafEnde(x);
        if (H !== heimGruppe(c) && istZuhause(S, H)) cxNeu(c).geschickt = H;
        else if (x) x.geschickt = null;
      },
      // Gast auf die Haustür ziehen: Tschüss (statt Auszug). Erst vor der Tür absetzen wie der Kern beim
      // Portal, denn aus der Hand (Modus held) lehnen leave und travel ab.
      charDropped(e) {
        const h = e.onHotspot, c = e.c;
        if (e.handled || !h || !istGast(e.S, c) || !istTuer(h)) return;
        e.handled = true;
        if (c.mode === 'held') {
          const L = PS.Loc.of(c);
          c.level = isNum(h.level) ? h.level : L.entry.level;
          c.x = L.clampX(c.level, c.x);
          c.y = L.floorY(c.level);
          c.vy = 0;
          c.mode = 'idle';
          c.cmdT = 0;
        }
        verabschieden(e.S, c, true);
      },
      charAway(e) {
        const rec = e.rec, x = rec && rec.ext && rec.ext.besuch;
        if (!x || !x.gast) return;
        if (typeof x.koffer === 'string') {
          const o = PS.Sim.findObj(e.S, x.koffer);
          if (o) PS.World.removeObject(e.S, o.id);
        }
        schlafEnde(x);
        x.geschickt = null;
        x.klingelt = false;
        x.koffer = null;
        x.war = true;
        sfx(S_BYE, { at: heim() });
        PS.emit(ID + ':gegangen', { S: e.S, rec, reason: e.reason });
      },
      locationEnter(e) {
        const c = e.e, x = cx(c), S = e.S;
        if (!x || !c.needs || !S) return;
        const H = gruppe(e.to);
        if (e.to === heim() && x.klingelt) {
          x.klingelt = false;
          klingelTon(S, findeTyp(S, T_KLINGEL, heim()));
          ankommen(S, c, x.quelle);
        } else if (H === gruppe(heim()) && x.geschickt === H && !x.gast && !wohntHier(c)) {
          klingelTon(S, findeTyp(S, T_KLINGEL, heim()));   // vom Kind geschickt
          ankommen(S, c, 'kind');
        } else if (H !== gruppe(heim()) && x.gast && x.heim && e.to === x.heim) {
          x.gast = false;                                  // wieder daheim (Nachbarn, Großeltern)
        }
        if (H != null && H === heimGruppe(c)) {             // daheim: Übernachtung vorbei, Koffer weg
          if (x.bleibt) schlafEnde(x);
          x.geschickt = null;
          if (c.item === I_KOFFER) PS.Sim.take(S, c);
          if (H !== gruppe(heim())) x.gast = false;
        } else if (x.geschickt === H && abends(S)) uebernachten(S, c, H);
      },
      hotspotTapped(e) {
        const h = e.hotspot;
        if (e.loc !== heim() || !h) return;
        if (istTuer(h)) klingelAntippen(e.S, findeTyp(e.S, T_KLINGEL, heim()));
      },
      itemUsed(e) {
        if (e.item === I_PAKET && e.c) paketOeffnen(e.S, null, e.c);
        else if ((e.item === I_TEDDY || e.item === I_BALL) && e.c) {
          PS.Sim.puff(e.S, e.c.loc || heim(), e.item === I_TEDDY ? 'heart' : 'star', e.c.x, e.c.y - 24, 2, { vy: -14 });
        }
      },
    },

    tick(S, dt) { boteTick(S, dt); },
    tickSlow,
    // Kern-Filter 'aufraeumen' (plan/07 §1.2, §4): Schlafsäcke der Gäste räumt besuch selbst weg (schlafsaeckeWeg)
    filters: { aufraeumen: filterAufraeumen, actionScore: filterHeimweg, objectAvailable: filterFrei, bleibtUeberNacht: filterBleibt },
    loaded(S) {
      dat(S);
      katalogPruefen(S);
      aufraeumen(S, true);
      for (let i = 0; i < S.chars.length; i++) {
        const c = S.chars[i];
        if (!c.ext || !c.ext.besuch) continue;
        const x = c.ext.besuch = saneGast(c.ext.besuch);
        if (!x.bleibt) continue;
        // alte Stände: setHome der Nacht still zurück
        if (x.gast && c.home === heim() && x.heim !== heim()) c.home = x.heim;
        if (!x.ort) x.ort = gruppe(ortVon(c));
        if (x.morgen && !x.bis) x.bis = now(S);
        if (!x.naechte) x.naechte = 1;
      }
    },

    ui: {
      settings: {
        besuch: { label: 'Besuch klingelt von selbst', type: 'choice',
          choices: [['oft', 'Oft'], ['manchmal', 'Manchmal'], ['aus', 'Aus']], default: 'manchmal' },
        pakete: { label: 'Paketdienst', type: 'choice',
          choices: [['taeglich', 'Täglich'], ['selten', 'Selten'], ['aus', 'Aus']], default: 'taeglich' },
        einziehen: { label: 'Gäste dürfen einziehen (Koffer antippen)', type: 'toggle', default: true },
        uebernachten: { label: 'Übernachten (Oma bei uns, Kinder bei Oma)', type: 'toggle', default: true },
      },
      parentMenu: [
        { id: ID + ':freischalten', label: 'Alles sofort freischalten (Paketinhalte)', order: 60,
          run(S) { const n = freischalten(S); return n ? 'Freigeschaltet: ' + n + ' Dinge sind in der Kiste.' : 'Es war schon alles frei.'; } },
        { id: ID + ':paket', label: 'Paketdienst jetzt schicken', order: 61,
          run(S) { return paketBringen(S) ? 'Der Paketdienst ist unterwegs.' : 'Der Paketdienst ist schon unterwegs.'; } },
        { id: ID + ':klingeln', label: 'Besuch kommen lassen', order: 62,
          run(S) { return klingeln(S, { quelle: 'eltern' }) ? 'Es klingelt!' : 'Gerade kann niemand kommen.'; } },
      ],
    },

    save: { sanitize },

    api: {
      klingeln, istGast, gaeste, bleibenLassen, einziehen, paketBringen, paketOeffnen, zufallsGast,
      /** Gast geht winkend heim (wie die Haustür: immer). @returns {boolean} */
      verabschieden(S, c) { return verabschieden(S, c, true); },
      // Übernachten (Welle B2)
      uebernachten, kannUebernachten, bleibtIn, istBett,
      /** Ortsgruppe, in der c heute übernachtet, sonst null */
      uebernachtet(S, c) { const x = cx(c); return x && x.bleibt ? x.ort : null; },
      /** Gast-Quelle eines anderen Packs: { id, gewicht(S) → Zahl ≥ 0, waehle(S) → Figur | spec | Ablage-Id } */
      quelle(def) {
        if (!def || typeof def.id !== 'string' || typeof def.waehle !== 'function') return false;
        for (let i = 0; i < QUELLEN.length; i++) if (QUELLEN[i].id === def.id) { QUELLEN[i] = def; return true; }
        QUELLEN.push(def);
        return true;
      },
      /** Typ-Ids, die zuletzt per Paket kamen (Reiter „Neu“ in der Kiste), neueste zuerst */
      neu(S) { return dat(S).neu.slice(); },
      /** wartet dieser Typ noch auf sein Paket? (nur neu dazugekommene Packs; „Pakete aus“ = nichts gesperrt) */
      gesperrt(S, typId) { return PS.Settings.get(ID, 'pakete') !== 'aus' && dat(S).offen.indexOf(typId) >= 0; },
      freischalten,
    },
    tune: TUNE,
  });

  /** Elternmenü: alles, was noch auf ein Paket wartet, sofort in die Kiste. @returns {number} */
  function freischalten(S) {
    const d = dat(S), n = d.offen.length;
    if (!n) return 0;
    d.neu = d.offen.concat(d.neu).slice(0, 30);
    d.offen = [];
    return n;
  }
})(globalThis.PS = globalThis.PS || {});
