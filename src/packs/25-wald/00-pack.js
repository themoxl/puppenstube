// Pack „Wald“ (Welle 4, Nr. 25, Ordner-Pack, kein Block in 01 – eigener Entwurf nach 01 §1/§2, ähnlich
// spielplatz und zauber).
//   00-pack.js    Entwurf, Anmeldung, Farben je Jahreszeit, Hand-Dinge (Fundstücke), Aktionen, Posen, Töne,
//                 Umgebung, Partikel, Symbole, Ereignisse, Spielstand, api
//   10-ort.js     Ort 'wald': Kulisse (ferne und nahe Bäume, Lichtung, Waldweg, Farn, Moos), bewegter Hintergrund
//                 (Sonnenstrahlen, Schmetterlinge, fallende Blätter, sanfte Überblendung beim Jahreszeitwechsel),
//                 nach der Nacht-Schicht Laternenlicht und Glühwürmchen
//   20-dinge.js   Bach mit Trittsteinen, umgefallener Baumstamm, Waldsofa, Vogelhaus, Laubhaufen, Laterne,
//                 Wegweiser (Garten → Wald) und Heimweg (Wald → Garten), Sammelkorb, Basteleien, Fundstücke
//   30-tiere.js   Igel, Eichhörnchen, Reh, Specht, Eule im Baum (Tier-Objekte, keine pets: Grenze 12/6 bleibt frei)
//
// ENTWURF (für eine Fünfjährige; freundlicher Tageswald, nie dunkel oder unheimlich)
// Ort 'wald': 560 px breit, draußen mit Himmel, eine Ebene. Erreichbar über Ortsleiste bzw. Landkarte oder von
//   selbst; zurück über den Heimweg-Wegweiser oder abends mit kern:heimweh. Kein fester Platz im Zuhause.
//   Aufstellung von links: Heimweg, Laterne, Laubhaufen, Igel, Eulenbaum, Waldsofa, Vogelhaus, Eichhörnchen,
//   Baumstamm, Bach, Reh, Specht, Laubhaufen, Laterne, Sammelkorb. In der Mitte eine Lichtung (Himmel, Sterne).
// Erlebnis (Tippen ohne Figur | mit Figur):
//   Igel 12×8         läuft schnuppernd hin und her | rollt sich zur Stachelkugel, schnuff | zuschauen (Spaß).
//                     Im Winter hält er Winterschlaf im Blätternest (schläft, Zzz – nie weg).
//   Eichhörnchen      flitzt am Birkenstamm hoch und runter und versteckt Nüsse (sichtbare Häufchen, höchstens 4;
//   20×34             sind alle versteckt, findet es sie wieder) | beim Verstecken helfen (Spaß). Im Frühling wächst
//                     aus einer vergessenen Nuss ein Bäumchen (höchstens 3).
//   Reh 36×44         scheu hinter seinem Baum: Es kommt näher, wenn die Figuren leise sind (niemand läuft in der
//                     Nähe), und guckt wieder zurück, wenn jemand herumläuft. Tippen: Ohrenwackeln, es kommt ein
//                     Stück näher | leise beobachten (Hocke): das Reh kommt ganz heraus, Herzen.
//   Specht 14×70      klopft von selbst (nur tagsüber, nur sichtbar) | Tippen: klopf-klopf, Holzspäne.
//   Eulenbaum 40×84   die Eule schläft tagsüber in der Baumhöhle (Zzz), in der Dämmerung wacht sie auf und ruft
//                     „huhu“ | Tippen: tags blinzelt sie verschlafen, nachts dreht sie den Kopf und ruft.
//   Bach 64×8         plätschert, ein Blätterboot schwimmt vorbei | über die Trittsteine hüpfen (Spaß, Sport).
//   Baumstamm 44×10   ein Marienkäfer krabbelt | balancieren (Spaß, Sport, stolz).
//   Waldsofa 40×16    jedes Tippen baut es schöner (Moos, Blumen, Zapfen; Durchwechseln) | sitzen (Energie).
//   Vogelhaus 14×30   eine Meise fliegt heraus und eine Runde | Futter streuen: Vögel picken auf dem Dach.
//   Laubhaufen 22×7   Blätter wirbeln, manchmal schaut ein Zapfen heraus | sammeln: Zapfen, Blatt (im Herbst
//                     bunt), Stock als Hand-Ding (durchgewechselt). Fundstücke reisen mit nach Hause.
//   Laterne 10×26     an/aus (nachts von selbst an, leuchtet im Glanz-Durchgang). Im Katalog ausgeblendet.
//   Sammelkorb 14×9   (auch daheim, Kiste) Figur mit Fundstück darauf fallen lassen → es kommt in den Korb.
//                     Tippen bei vollem Korb (Zapfen + Blatt + Stock) oder „basteln“ mit Figur → eine Bastelei
//                     (Zapfen-Igel, Blätterkranz, Stockmännchen; durchgewechselt) steht daneben. Sanftes Basteln
//                     ohne Pack basteln; Fundstücke tragen die Tags 'natur'/'basteln' für andere Packs.
//   Nachts: Glühwürmchen (langsames Glimmen < 2 Hz), ruhige Sterne über der Lichtung, Laternen, Eule wach.
//   Jahreszeiten (PS.Cal.season, Farben über A.theme gemischt): Frühling hellgrün mit Blüten, Sommer sattgrün mit
//   Schmetterlingen, Herbst bunt mit fallenden Blättern, Winter mit Schneehauben; Wechsel blendet 3 s über.
// Bewusst NICHT: Pilze oder Beeren essen (Nachahmung), Wölfe, Bären, Füchse, Jagen, Verlaufen, dunkle Ecken,
//   leuchtende Augen, Spinnen, Wespen. Tiere fliehen nie panisch, das Reh ist nur schüchtern.
//
// Autonomie: Möbel über use.ads (kern:objekt). Eigene Aktionen: 'wald:ausflug' (in den Wald, nur tagsüber und
//   ohne Regen; Kinder nur mit Erwachsenem; kein Rad-Eintrag, Ausflüge gehen über Ortsleiste und Landkarte; die
//   Kern-Regel PS.Loc.excursionOk – Schalter kern.ausfluege, kein Kind allein zu Hause, Ausflugs-Takt – prüft schon
//   plan, kein eigener Schalter), 'wald:heimgehen' (nach einer Weile heim, Gruppe wie kern:heimweg: Große nehmen
//   alle Kleinen ihres Zuhauses mit, kein Kind bleibt im Wald zurück) und 'wald:heimbringen' (Fundstück in den
//   Korb im selben Ort, ohne Reise).
// Systeme: gef (verspielt, stolz, zufrieden, aufgeregt), skill sport (Bach, Baumstamm) und basteln (Korb),
//   geld (Fundstücke wert 1; Gartenmöbel mit Preis, ohne geld bzw. „Geld aus“ gratis).
//
// Bietet: Ereignisse 'wald:gebastelt' {S, o, form}, 'wald:gefunden' {S, c, item}.
//   api: ORT, FUNDE (Hand-Dinge), istFund(item), daten(S), farben(S), sammeln(S, c, o?), inKorb(S, korb, c),
//        basteln(S, korb, c?), gruppe(S, c), heimGruppe(S, c, home), imWald(e).
// Nutzt: PS.Loc (Ort, Portale, objRect, groupOf, excursionOk), PS.Sim (Cmd.travel, travelGroup, walkTo, busy,
//   give, take, puff, sfx, say, isVisible, findObj, findChar), PS.Cal (season, daylight), PS.Env.weather,
//   PS.World (addObject, moveObject für den laufenden Igel), PS.Render.invalidate, PS.Feelings, PS.Life (stage,
//   homeOf); Ereignisse dayStart, nightStart, seasonChange, travelStart, locationEnter.
// Optional: wetter (Themenfarben, Regen), basteln, gefuehle, geld – nur über Kern-Dienste.
// HD (plan/04 §5, H2 Teil 2): Alle Typen zeichnen ihr Bild aus art/wald.json über type.sprite (Jahreszeit,
//   Zustand, Animation nach S.time), bewegliche Teile (Boot, Käfer, Meise, Eichhörnchen, Reh, Specht, Eule) im
//   overlay mit A.spr. Hand-Dinge (item.wald:*) und Partikel (p.wald:*) nehmen ihr Bild, sobald es geladen ist.
//   Ort: backdropSprite 'ort.wald' (Sommer); backdropDyn legt das Jahreszeit-Bild darüber (gleiche Deckung) und
//   blendet beim Wechsel über, Falter und Herbstblätter sind Bilder. Die alten draw-Funktionen bleiben als
//   Rückfall (ohne Bilddaten), bis H3 sie löscht.
// Kern-Wünsche: keine. Der Igel läuft über PS.World.moveObject (K7/K16); das Reh bleibt stehen (nur state.mut).
// Stil: Farben aus PS.C bzw. einmal gemischt, Tiere mit Umriss, Natur ohne, höchstens 90 Rechtecke je Ding.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'wald', ORT = 'wald';
  const N = (k) => ID + ':' + k;

  // Töne (englisch, thema_ding; 03 §4.3)
  const SND = {
    eule: N('owl_hoo'), specht: N('woodpecker_knock'), igel: N('hedgehog_sniff'), hoernchen: N('squirrel_chatter'),
    reh: N('deer_peep'), bach: N('brook_babble'), meise: N('bird_tit'), bauen: N('build_clack'), fertig: N('craft_done'),
  };
  const POSE = {
    huepfen: N('huepfen'), balancieren: N('balancieren'), leise: N('leise'), sammeln: N('sammeln'),
    streuen: N('streuen'), zeigen: N('zeigen'), basteln: N('basteln'),
  };
  const PT = { blatt: N('blatt'), span: N('span'), tropfen: N('tropfen'), korn: N('korn'), nuss: N('nuss') };
  const AUSFLUG = N('ausflug'), HEIMBRINGEN = N('heimbringen'), HEIMGEHEN = N('heimgehen');
  const KORB = N('sammelkorb');

  // dauer: so viele Spielsekunden bleibt eine Gruppe im Wald, dann geht sie zusammen heim (Tag = 480 s); wen das
  // Kind selbst hingeschickt hat, der bleibt dreimal so lange
  const TUNE = { ausflugScore: 20, heimbringenScore: 30, heimgehenScore: 55, dauer: 120 };

  // ---------------------------------------------------------------------------
  // Farben je Jahreszeit: Themenfarben (wetter) mit einem Hauch Jahreszeit gemischt, einmal je Wechsel gerechnet
  const SAISON = {
    fruehling: { tint: '#a8e07a', k: 0.3, akzent: [C.white, C.pink, C.yellow], haufen: ['#b88a55', '#c9a06a', '#9fbf6a'] },
    sommer: { tint: '#3f8f3a', k: 0.2, akzent: [C.yellow, C.white, C.purple], haufen: ['#b88a55', '#c9a06a', '#8fae5a'] },
    herbst: { tint: '#f0962e', k: 0.72, akzent: [C.orange, C.red, C.yellow], haufen: [C.orange, C.red, C.yellow] },
    winter: { tint: '#d3dbe2', k: 0.55, akzent: [C.white, '#dfe9f3', C.white], haufen: ['#a88a6a', '#b89a7a', '#9a8a7a'] },
  };
  const STAMM = C.brown, STAMM_D = U.mix(C.brown, C.ink, 0.3), STAMM_H = U.mix(C.brown, C.white, 0.25);
  const STAMM_F = U.mix(C.brown, C.white, 0.5), BIRKE = '#efe9df', BIRKE_D = U.mix('#efe9df', C.ink, 0.45);
  const MOOS = U.mix(C.green, C.grassDark, 0.4), WEG = '#dcc59c', WEG_D = U.mix('#dcc59c', C.ink, 0.15);
  let fS = null, fL = null, fG = null, fB = null, F = null;

  /** Farben für Ort und Dinge (zwischengespeichert; neu nur bei anderer Jahreszeit oder Themenfarbe) */
  function farben(S) {
    const A = PS.Art;
    const sz = S ? PS.Cal.season(S) : 'sommer';
    const laub0 = A.theme('laub', C.green), gras0 = A.theme('gras', C.grass), boden0 = A.theme('boden', C.soil);
    if (F && sz === fS && laub0 === fL && gras0 === fG && boden0 === fB) return F;
    fS = sz; fL = laub0; fG = gras0; fB = boden0;
    const z = SAISON[sz] || SAISON.sommer;
    const laub = U.mix(laub0, z.tint, z.k), gras = U.mix(U.mix(gras0, C.grassDark, 0.25), z.tint, z.k * 0.5);
    const winter = sz === 'winter';
    F = {
      saison: sz, winter, akzent: z.akzent, haufen: z.haufen,
      laub, laubD: U.mix(laub, C.ink, 0.25), laubH: U.mix(laub, C.white, 0.3),
      fern: U.mix(laub, C.white, 0.55), fern2: U.mix(laub, C.white, 0.4), fernStamm: STAMM_F,
      gras, grasD: U.mix(gras, C.ink, 0.2), grasH: U.mix(gras, C.white, 0.3),
      busch: U.mix(U.mix(laub, C.grassDark, 0.35), C.white, 0.15), buschH: U.mix(laub, C.white, 0.35),
      boden: boden0, bodenD: U.mix(boden0, C.ink, 0.25), bodenH: U.mix(boden0, C.white, 0.3),
      stamm: STAMM, stammD: STAMM_D, stammH: STAMM_H, birke: BIRKE, birkeD: BIRKE_D,
      moos: winter ? U.mix(MOOS, C.white, 0.5) : MOOS, weg: winter ? U.mix(WEG, C.white, 0.5) : WEG, wegD: WEG_D,
      farn: winter ? U.mix(C.grassDark, C.white, 0.45) : U.mix(C.grassDark, laub, 0.3),
      wasser: winter ? '#cfe6f2' : '#7fc8f0', wasserH: '#e6f6ff', wasserD: winter ? '#a9cbe0' : '#5fa8d8',
      schnee: C.white,
    };
    return F;
  }

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5): Jahreszeit für Bildnamen, Bild zeichnen nur wenn es da ist (sonst false → alter Code)
  const saison = (S) => (S ? PS.Cal.season(S) : 'sommer');
  /** Frame eines frameTags zur Zeit t (ohne PS.Sprites der erste Frame) */
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag + '.0');
  /** Bild zeichnen, wenn es geladen ist (Anker: Pivot, sonst unten links). @returns {boolean} gezeichnet */
  const bild = (A, name, x, y, flip, anchor) => !!PS.Sprites && PS.Sprites.drawable(name) && A.spr(name, x, y, flip, anchor);
  /** Name je Jahreszeit: { fruehling: pre + '.fruehling', … } (einmal gebaut, keine Zeichenketten im Bild) */
  function jeSaison(pre, map) {
    const out = {};
    for (const sz of ['fruehling', 'sommer', 'herbst', 'winter']) out[sz] = map && map[sz] != null ? map[sz] : pre + '.' + sz;
    return out;
  }

  // ---------------------------------------------------------------------------
  // Pack-Daten (S.ext.wald). sanitize ist auch der Initialisierer.
  const ZAHL = ['besuche', 'gesammelt', 'gebastelt', 'nuesse', 'fund', 'form'];
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const out = {};
    for (const k of ZAHL) {
      const n = typeof d[k] === 'number' ? d[k] : NaN;
      out[k] = isFinite(n) ? U.clamp(Math.floor(n), 0, 1e6) : 0;
    }
    return out;
  }
  const daten = (S) => S.ext[ID];

  const ortVon = (e) => (e && e.loc) || PS.Loc.home;
  const imWald = (e) => !!e && e.loc === ORT;
  const stufe = (c) => PS.Life.stage(c);
  const sichtbar = (S, e) => PS.Sim.isVisible(S, ortVon(e));
  function rechteck(o) {
    const r = PS.Loc.of(o).objRect(o);
    r.cx = r.x + r.w / 2;
    return r;
  }

  // ---------------------------------------------------------------------------
  // Fundstücke: Hand-Dinge (an F.handR, höchstens 8 Rechtecke), als Objekt gleichen Namens abstellbar
  const ZAPFEN = N('zapfen'), BLATT = N('blatt'), HERBSTBLATT = N('herbstblatt'), STOCK = N('stock');
  const FUNDE = [ZAPFEN, BLATT, STOCK];
  const ART = {};          // Hand-Ding → Fach im Sammelkorb
  ART[ZAPFEN] = 'zapfen'; ART[BLATT] = 'blatt'; ART[HERBSTBLATT] = 'blatt'; ART[STOCK] = 'stock';
  const istFund = (item) => !!item && Object.prototype.hasOwnProperty.call(ART, item);
  const ZAPFEN_C = '#a8703f', ZAPFEN_D = U.mix('#a8703f', C.ink, 0.35), ZAPFEN_H = U.mix('#a8703f', C.white, 0.3);
  const BLATT_C = '#6cc46a', BLATT_D = U.mix('#6cc46a', C.ink, 0.3);
  const HBLATT_C = C.orange, HBLATT_D = U.mix(C.orange, C.red, 0.5);
  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const zeigen = { ads: { fun: 5 }, need: 'fun', rate: 5, dur: 2.5, pose: POSE.zeigen };
  // Hand-Ding zeichnen: Bild item.<name> (Pivot = Handpunkt, nach links gespiegelt), sonst die alten Rechtecke
  const ITEM_BILD = {};
  for (const n of [ZAPFEN, BLATT, HERBSTBLATT, STOCK]) ITEM_BILD[n] = 'item.' + n;
  const handBild = (name, x, y, dir) => bild(PS.Art, ITEM_BILD[name], x, y, dir < 0, 'griff');
  const items = {
    [ZAPFEN]: {
      sprite: 'item.' + ZAPFEN,
      draw(x, y, dir) {
        if (handBild(ZAPFEN, x, y, dir)) return;
        const A = PS.Art;
        x = Math.round(x); y = Math.round(y);
        A.R(x - 1, y - 5, 3, 5, ZAPFEN_C); A.P(x, y - 6, ZAPFEN_D);
        A.P(x - 1, y - 4, ZAPFEN_H); A.P(x + 1, y - 2, ZAPFEN_D); A.P(x - 1, y - 1, ZAPFEN_D);
      },
      use: zeigen, wert: 1, objType: ZAPFEN, stages: ALLE, tags: ['natur', 'basteln'],
    },
    [BLATT]: {
      sprite: 'item.' + BLATT,
      draw(x, y, dir) {
        if (handBild(BLATT, x, y, dir)) return;
        const A = PS.Art;
        x = Math.round(x); y = Math.round(y);
        A.R(x - 1, y - 5, 3, 3, BLATT_C); A.P(x, y - 6, BLATT_C); A.P(x, y - 4, BLATT_D); A.P(x, y - 2, BLATT_D);
      },
      use: zeigen, wert: 1, objType: BLATT, stages: ALLE, tags: ['natur', 'basteln'],
    },
    [HERBSTBLATT]: {
      sprite: 'item.' + HERBSTBLATT,
      draw(x, y, dir) {
        if (handBild(HERBSTBLATT, x, y, dir)) return;
        const A = PS.Art;
        x = Math.round(x); y = Math.round(y);
        A.R(x - 2, y - 5, 5, 2, HBLATT_C); A.R(x - 1, y - 6, 3, 4, HBLATT_C); A.P(x, y - 5, HBLATT_D); A.P(x, y - 2, HBLATT_D);
      },
      use: zeigen, wert: 1, objType: HERBSTBLATT, stages: ALLE, tags: ['natur', 'basteln'],
    },
    [STOCK]: {
      sprite: 'item.' + STOCK,
      draw(x, y, dir) {
        if (handBild(STOCK, x, y, dir)) return;
        const A = PS.Art;
        x = Math.round(x); y = Math.round(y);
        A.R(x, y - 7, 1, 7, STAMM_D); A.P(x + 1, y - 5, STAMM_D); A.P(x + 2, y - 6, BLATT_C);
      },
      use: zeigen, wert: 1, objType: STOCK, stages: ALLE, tags: ['natur', 'basteln'],
    },
  };

  // ---------------------------------------------------------------------------
  // Sammeln: nächstes Fundstück (durchgewechselt; im Herbst ist das Blatt bunt). Geht give nicht (Ort voll), kommt
  // es in den nächsten Sammelkorb des Ortes, sonst zählt es nur: nichts geht verloren.
  function naechsterFund(S) {
    const d = daten(S);
    const item = FUNDE[d.fund % FUNDE.length];
    d.fund = (d.fund + 1) % FUNDE.length;
    return item === BLATT && PS.Cal.season(S) === 'herbst' ? HERBSTBLATT : item;
  }

  function naechsterKorb(S, e) {
    let best = null, bestD = 1e9;
    for (const o of S.objects) {
      if (o.type !== KORB || o.held || ortVon(o) !== ortVon(e)) continue;
      const dd = Math.abs(o.x - e.x);
      if (dd < bestD) { bestD = dd; best = o; }
    }
    return best;
  }

  /** Figur findet etwas (Laubhaufen). @returns {{item: string, inHand: boolean}} */
  function sammeln(S, c, o) {
    const item = naechsterFund(S);
    const d = daten(S);
    d.gesammelt = Math.min(1e6, d.gesammelt + 1);
    // volle Hand: das alte Fundstück stellt der Kern ab (objType); geht give nicht, kommt es in den Korb
    const inHand = PS.Sim.give(S, c, item, {}) === true;
    if (!inHand) {
      const korb = naechsterKorb(S, c);
      if (korb) legeInKorb(korb, item);
    }
    if (sichtbar(S, c)) {
      PS.Sim.puff(S, ortVon(c), 'sparkle', c.x, c.y - 20, 5, { spread: 5 });
      PS.Sim.sfx('pop', { pitch: 1.3 });
      PS.Sim.say(c, 'excited', 2);
    }
    if (o) o.state.open = 1.4;
    PS.Feelings.cause(S, c, 'stolz', { staerke: 1, quelle: ID });
    PS.emit(N('gefunden'), { S, c, item });
    return { item, inHand };
  }

  // Sammelkorb: Fächer zapfen, blatt, stock (je höchstens 9)
  function legeInKorb(korb, item) {
    const fach = ART[item];
    if (!fach) return false;
    const s = korb.state;
    s[fach] = Math.min(9, (s[fach] || 0) + 1);
    s.wiggle = 1;
    return true;
  }

  /** Fundstück aus der Hand einer Figur in den Korb. @returns {boolean} */
  function inKorb(S, korb, c) {
    if (!korb || !c || !istFund(c.item)) return false;
    const item = c.item;
    PS.Sim.take(S, c);
    legeInKorb(korb, item);
    if (sichtbar(S, korb)) {
      const r = rechteck(korb);
      PS.Sim.puff(S, ortVon(korb), 'sparkle', r.cx, r.y, 4, { spread: 5 });
      PS.Sim.sfx('pop', { pitch: 1.1 });
    }
    PS.Feelings.cause(S, c, 'zufrieden', { staerke: 1, quelle: ID });
    return true;
  }

  // ---------------------------------------------------------------------------
  // Ausflug: wer geht mit? Kinder nur mit Erwachsenem; niemand Kleines bleibt ohne Erwachsenen zurück.
  const KLEIN = { baby: 1, kleinkind: 1, kind: 1 };
  const GROSS = { erwachsen: 1, senior: 1 };
  function gruppe(S, c) {
    const wo = ortVon(c);
    const frei = (x) => x.mode === 'idle' && !(x.cmdT < 8);
    const st = stufe(c);
    if (st === 'baby') return null;
    const g = [c], hier = [];
    for (const x of S.chars) if (x !== c && ortVon(x) === wo) hier.push(x);
    if (KLEIN[st]) {
      let gross = null;
      for (const x of hier) if (GROSS[stufe(x)] && frei(x)) { gross = x; break; }
      if (!gross) return null;
      g.push(gross);
    } else if (GROSS[st]) {
      for (const x of hier) {
        if (g.length >= 3) break;
        if ((stufe(x) === 'kind' || stufe(x) === 'kleinkind') && frei(x)) g.push(x);
      }
    }
    let grossBleibt = false;
    for (const x of hier) if (g.indexOf(x) < 0 && GROSS[stufe(x)]) grossBleibt = true;
    if (!grossBleibt) {
      for (const x of hier) {
        if (g.indexOf(x) >= 0) continue;
        if (stufe(x) === 'baby') return null;
        if (KLEIN[stufe(x)]) { if (!frei(x) || g.length >= 4) return null; g.push(x); }
      }
      let mitGross = false, mitKlein = false;
      for (const x of g) { if (GROSS[stufe(x)]) mitGross = true; if (KLEIN[stufe(x)]) mitKlein = true; }
      if (mitKlein && !mitGross) return null;
    }
    return g.map((x) => x.id);
  }

  // Heimweg wie kern:heimweg (03 §6.1, kein Kind allein): Wer heimgeht, nimmt die Kleinen seines Zuhauses aus dem
  // Wald mit, auch wenn sie gerade etwas tun; ein Kleines nimmt eine Große seines Zuhauses mit, sonst geht es allein.
  // Hält das Kind gerade ein Kleines fest (oder es fällt noch), wartet die Gruppe. @returns {string[]|null}
  function heimGruppe(S, c, home) {
    const hg = PS.Loc.groupOf(home), ids = [c.id];
    let gross = !KLEIN[stufe(c)];
    for (const x of S.chars) {
      if (x === c || !imWald(x) || x.mode === 'travel' || x.mode === 'carried') continue;
      const h = PS.Life.homeOf(x);
      if (h == null || PS.Loc.groupOf(h) !== hg) continue;
      if (KLEIN[stufe(x)]) {
        if (x.mode === 'held' || x.mode === 'fall') return null;
        ids.push(x.id);
      } else if (!gross && x.mode !== 'held' && x.mode !== 'fall') { ids.push(x.id); gross = true; }
    }
    return ids;
  }

  // Beginn des Waldbesuchs je Figur (Spielzeit; Laufzeitfeld, nach dem Laden beginnt der Besuch neu)
  const ankunft = (S) => S._waldDa || (S._waldDa = {});

  // ---------------------------------------------------------------------------
  // Aktionen
  const actions = {
    // Von selbst in den Wald, tagsüber, nicht bei Regen. Die Kern-Regel (Schalter kern.ausfluege, kein Kind allein
    // zu Hause, Ausflugs-Takt; Entscheidung 15) fragt schon plan ab: Sonst wählt die Figur den Ausflug, der Kern
    // lehnt die Reise ab, und sie winkt nur.
    [AUSFLUG]: {
      band: 'wunsch', stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'], cooldown: 1200,
      plan(S, c, ctx) {
        if (imWald(c) || ctx.phase !== 'tag' || PS.Env.weather(S) === 'regen') return null;
        if (c.needs.fun > 75 || c.needs.hunger < 65 || c.needs.energy < 45 || c.needs.hygiene < 45) return null;
        const ids = gruppe(S, c);
        if (!ids || !PS.Loc.excursionOk(S, ids.map((id) => PS.Sim.findChar(S, id)), ORT, {})) return null;
        return { score: TUNE.ausflugScore + (75 - c.needs.fun) * 0.3, target: ids };
      },
      run(S, c, plan) {
        let ids = [c.id];
        if (Array.isArray(plan.target) && plan.target.length) ids = plan.target;
        else if (typeof plan.target === 'string' && plan.target !== c.id) ids = [c.id, plan.target];
        const ok = ids.length > 1 ? PS.Sim.travelGroup(S, ids, ORT, { fromUser: !!plan.fromUser })
          : PS.Sim.Cmd.travel(S, c, ORT, { fromUser: !!plan.fromUser });
        if (ok) PS.Sim.say(c, 'excited', 2);
        return !!ok;
      },
    },
    // Nach einer Weile im Wald gehen alle zusammen heim, früher als kern:heimweg (nachts oder unter 25)
    [HEIMGEHEN]: {
      band: 'routine', stages: ALLE, cooldown: 20,
      plan(S, c, ctx) {
        const home = PS.Life.homeOf(c);
        if (!imWald(c) || home == null || PS.Loc.groupOf(home) === ORT) return null;
        const da = ankunft(S), jetzt = PS.Sim.gameNow(S);
        if (!(da[c.id] >= 0)) da[c.id] = jetzt;
        // Essen und Waschen gibt es im Wald nicht: dann früher heim, ebenso vor der Dämmerung (satt ins Bett)
        const n = c.needs;
        if (jetzt - da[c.id] < TUNE.dauer && n.hunger >= 50 && n.hygiene >= 35 && n.energy >= 30 && ctx.dl >= 0.7) return null;
        const ids = heimGruppe(S, c, home);
        return ids ? { score: TUNE.heimgehenScore, target: home, ids } : null;
      },
      run(S, c, plan) {
        const ids = plan.ids || [c.id];
        return !!(ids.length > 1 ? PS.Sim.travelGroup(S, ids, plan.target, {}) : PS.Sim.Cmd.travel(S, c, plan.target, {}));
      },
    },
    // Fundstück in einen Sammelkorb im selben Ort legen (auch daheim, wenn dort einer steht; ctx.nearest sucht nur
    // im Ort der Figur, es gibt also keine Reise und nichts für die Ausflugsregel)
    [HEIMBRINGEN]: {
      band: 'wunsch', stages: ALLE, cooldown: 60,
      plan(S, c, ctx) {
        if (!istFund(c.item)) return null;
        const korb = ctx.nearest(c, (o) => o.type === KORB && !o.held, { free: false });
        return korb ? { score: TUNE.heimbringenScore, target: korb.id } : null;
      },
      run(S, c, plan) {
        const korb = PS.Sim.findObj(S, plan.target);
        return !!korb && !!PS.Sim.walkTo(S, c, korb, { action: HEIMBRINGEN, obj: korb.id, fromUser: !!plan.fromUser });
      },
      arrive(S, c, goal) {
        PS.Sim.busy(S, c, { dur: 1.2, pose: POSE.zeigen, action: HEIMBRINGEN, data: { obj: goal.obj } });
      },
      done(S, c, data, interrupted) {
        if (interrupted || !data) return;
        inKorb(S, PS.Sim.findObj(S, data.obj), c);
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Posen (Figur wird vom Kern gezeichnet; hier Arme, Wippen, Gesicht und kleine Effekte)
  const BAL = { x: 0, y: 0 };      // wiederverwendet: anchor ohne Allokation
  const poses = {
    [POSE.huepfen]: {
      face: 'happy',
      arms(t) { const a = Math.floor(t * 3) % 2; return [1 - a, a]; },
      bob(t) { return -Math.round(Math.abs(Math.sin(t * 5)) * 3); },
      fx: { every: 1.3, run(S, c) {
        if (!sichtbar(S, c)) return;
        PS.Sim.puff(S, ortVon(c), PT.tropfen, c.x, c.y - 1, 3, { vy: -30, g: 160, life: 0.8, floor: c.y + 3 });
        if (U.chance(0.4)) PS.Sim.sfx(SND.bach, { volume: 0.5 });
      } },
    },
    [POSE.balancieren]: {
      face: 'happy',
      arms() { return [1, 1]; },
      bob(t) { return Math.round(Math.sin(t * 4)); },
      // Die Figur läuft auf dem Stamm hin und her (nur Zeichnung; der Platz bleibt der Slot)
      anchor(S, c, o) {
        if (!o) return null;
        const L = PS.Loc.of(o);
        const p = (S.time * 0.35) % 2;
        BAL.x = Math.round(o.x + 8 + (p < 1 ? p : 2 - p) * 28);
        BAL.y = L.floorY(o.level) - 8;
        return BAL;
      },
      fx: { every: 2.2, run(S, c) { if (sichtbar(S, c)) PS.Sim.puff(S, ortVon(c), 'star', c.x, c.y - 22, 1, { vy: -14 }); } },
    },
    [POSE.leise]: {
      sitting: true, face: 'happy',
      arms(t) { return [0, Math.floor(t * 0.7) % 2]; },
      fx: { every: 2.6, run(S, c, o) {
        if (!o || !sichtbar(S, c) || (o.state.mut || 0) < 0.6) return;
        const r = rechteck(o);
        PS.Sim.puff(S, ortVon(c), 'heart', r.x + 10, r.y + 16, 1, { vy: -12 });
      } },
    },
    [POSE.sammeln]: {
      sitting: true, face: 'happy',
      arms(t) { const a = Math.floor(t * 4) % 2; return [a, 1 - a]; },
      fx: { every: 1.1, run(S, c) {
        if (!sichtbar(S, c)) return;
        const f = farben(S);
        PS.Sim.puff(S, ortVon(c), PT.blatt, c.x + 4, c.y - 4, 2, { vy: -26, g: 60, life: 1.4, color: f.haufen[0] });
      } },
    },
    [POSE.streuen]: {
      face: 'happy',
      arms(t) { return [0, 1 - (Math.floor(t * 3) % 2)]; },
      fx: { every: 0.9, run(S, c) {
        if (sichtbar(S, c)) PS.Sim.puff(S, ortVon(c), PT.korn, c.x + 4, c.y - 16, 3, { vy: -10, g: 140, life: 1, floor: c.y });
      } },
    },
    [POSE.zeigen]: {
      face: 'happy',
      arms() { return [0, 1]; },
      bob(t) { return -Math.round(Math.abs(Math.sin(t * 4))); },
    },
    [POSE.basteln]: {
      sitting: true, face: 'happy',
      arms(t) { const a = Math.floor(t * 3) % 2; return [a, 1 - a]; },
      fx: { every: 1.6, run(S, c) { if (sichtbar(S, c)) PS.Sim.puff(S, ortVon(c), 'sparkle', c.x + 5, c.y - 10, 2, { spread: 3 }); } },
    },
  };

  // ---------------------------------------------------------------------------
  // Töne (Spitzen nach 03 §4.2: Umgebung ≤ 0,15, Tier/Aktion ≤ 0,30)
  const sounds = {
    // Eule: weiches „huu … hu-huu“
    [SND.eule](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'lowpass', f: 500 * p, a: 0.05, h: 0.1, r: 0.2, v: 0.04 * v });
      A.T(c, d, t, { f: 430 * p, f2: 390 * p, gl: 0.3, a: 0.06, h: 0.14, r: 0.25, v: 0.2 * v, vib: [5, 6 * p] });
      A.T(c, d, t + 0.62, { f: 450 * p, f2: 420 * p, gl: 0.1, a: 0.03, h: 0.03, r: 0.08, v: 0.15 * v });
      return A.T(c, d, t + 0.8, { f: 440 * p, f2: 370 * p, gl: 0.35, a: 0.05, h: 0.16, r: 0.32, v: 0.2 * v, vib: [5, 6 * p] });
    },
    // Specht: fünf schnelle Holzklopfer
    [SND.specht](A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 5; i++) {
        const s = t + i * 0.075;
        A.N(c, d, s, { ft: 'bandpass', f: 1500 * p, q: 3, a: 0.001, r: 0.03, v: 0.32 * v });
        end = A.T(c, d, s, { w: 'triangle', f: 900 * p, f2: 620 * p, gl: 0.02, a: 0.001, r: 0.03, v: 0.1 * v });
      }
      return end;
    },
    // Igel: drei Schnüffler und ein winziges Quieken
    [SND.igel](A, c, d, t, p, v) {
      for (let i = 0; i < 3; i++) A.N(c, d, t + i * 0.11, { ft: 'bandpass', f: 3000 * p, q: 2, a: 0.01, h: 0.02, r: 0.04, v: 0.22 * v });
      return A.T(c, d, t + 0.36, { f: 1700 * p, f2: 2000 * p, gl: 0.04, a: 0.005, r: 0.05, v: 0.05 * v });
    },
    // Eichhörnchen: schnelles Keckern
    [SND.hoernchen](A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 6; i++) end = A.T(c, d, t + i * 0.06, { fc: [[0, 2600 * p], [0.03, 2100 * p]], a: 0.003, r: 0.03, v: 0.1 * v });
      return end;
    },
    // Reh: leises Fiepen
    [SND.reh](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 1300 * p, f2: 1050 * p, gl: 0.12, a: 0.01, h: 0.03, r: 0.1, v: 0.12 * v });
      return A.T(c, d, t + 0.2, { f: 1250 * p, f2: 1000 * p, gl: 0.1, a: 0.01, h: 0.02, r: 0.1, v: 0.08 * v });
    },
    // Bach: Blubbern über leisem Rauschen
    [SND.bach](A, c, d, t, p, v) {
      let end = A.N(c, d, t, { ft: 'lowpass', f: 1100 * p, a: 0.1, h: 0.3, r: 0.3, v: 0.05 * v });
      for (let i = 0; i < 6; i++) {
        const f = A.rnd(500, 1100) * p;
        const e = A.T(c, d, t + i * 0.09 + A.rnd(0, 0.04), { f, f2: f * 1.4, gl: 0.05, a: 0.004, r: 0.05, v: 0.08 * v });
        if (e > end) end = e;
      }
      return end;
    },
    // Meise: „zi-zi-bä“
    [SND.meise](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 2800 * p, a: 0.004, h: 0.02, r: 0.03, v: 0.09 * v });
      A.T(c, d, t + 0.1, { f: 2800 * p, a: 0.004, h: 0.02, r: 0.03, v: 0.09 * v });
      return A.T(c, d, t + 0.2, { f: 2100 * p, f2: 1900 * p, gl: 0.06, a: 0.006, h: 0.04, r: 0.06, v: 0.1 * v });
    },
    // Waldsofa bauen: Holz klappert
    [SND.bauen](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'bandpass', f: 900 * p, q: 4, a: 0.001, r: 0.05, v: 0.42 * v });
      A.T(c, d, t, { w: 'triangle', f: 520 * p, f2: 420 * p, gl: 0.04, a: 0.002, r: 0.06, v: 0.16 * v });
      A.N(c, d, t + 0.12, { ft: 'bandpass', f: 1100 * p, q: 4, a: 0.001, r: 0.04, v: 0.3 * v });
      return A.T(c, d, t + 0.12, { w: 'triangle', f: 620 * p, f2: 500 * p, gl: 0.04, a: 0.002, r: 0.05, v: 0.12 * v });
    },
    // Bastelei fertig: C-E-G-C (C-Dur-Pentatonik), hell statt laut
    [SND.fertig](A, c, d, t, p, v) {
      const n = [523, 659, 784, 1047];
      let end = t;
      for (let i = 0; i < 4; i++) end = A.T(c, d, t + i * 0.09, { w: 'triangle', f: n[i] * p, a: 0.004, h: 0.03, r: i === 3 ? 0.4 : 0.12, v: 0.12 * v });
      return end;
    },
  };

  const ambients = {
    [N('wald')]: {
      day: [['bird', 3], [SND.meise, 2], [SND.specht, 1], [SND.bach, 1]],
      night: [['cricket', 2], [SND.eule, 1]],
      gap: [5, 14],
    },
  };

  // ---------------------------------------------------------------------------
  // Partikel (höchstens 3 Rechtecke bzw. ein Bild p.wald:*, Pivot = Partikelpunkt, auf Halbpixel)
  const SPAN = U.mix(C.wood, C.white, 0.35), TROPFEN = '#bfe6fb', KORN = '#d9b36a', NUSS = '#9a6a44';
  // Blatt-Partikel: p.color (Laub, Laubhaufen je Jahreszeit, Blattgrün) → nächste der 7 Blattfarben im Bild
  const BLATT_FARBEN = [['gruen', '#6cc46a'], ['hell', '#7cc95a'], ['orange', '#f29b4a'], ['rot', '#e5534b'],
    ['gelb', '#f7d354'], ['braun', '#c98b55'], ['grau', '#d9bb92']];
  const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const BLATT_RGB = BLATT_FARBEN.map(([n, h]) => ['p.' + PT.blatt + '.' + n, rgb(h)]);
  let blattTags = Object.create(null), blattN = 0;
  function blattTag(col) {
    const key = typeof col === 'string' ? col : '';          // Merker nach der Farbe, wie sie kommt (je Bild)
    const hit = blattTags[key];
    if (hit) return hit;
    if (++blattN > 64) { blattTags = Object.create(null); blattN = 1; }
    const c = rgb(/^#[0-9a-f]{6}/i.test(key) ? key : '#6cc46a');
    let best = BLATT_RGB[0][0], bd = Infinity;
    for (const [tag, r] of BLATT_RGB) {
      const d = (c[0] - r[0]) * (c[0] - r[0]) + (c[1] - r[1]) * (c[1] - r[1]) + (c[2] - r[2]) * (c[2] - r[2]);
      if (d < bd) { bd = d; best = tag; }
    }
    return (blattTags[key] = best);
  }
  const P_BILD = { span: 'p.' + PT.span, tropfen: 'p.' + PT.tropfen, korn: 'p.' + PT.korn, nuss: 'p.' + PT.nuss };
  const px = (p, x) => (typeof p.x === 'number' ? p.x : x);
  const py = (p, y) => (typeof p.y === 'number' ? p.y : y);
  const particles = {
    [PT.blatt](A, p, x, y) {
      if (bild(A, anim(blattTag(p.color), p.t + (p.seed || 0)), px(p, x), py(p, y))) return;
      const col = p.color || C.green;
      const k = Math.floor(p.t * 3 + p.seed * 4) % 2;
      A.R(x, y, 2, 1, col); A.P(x + k, y - 1, col);
    },
    [PT.span](A, p, x, y) { if (!bild(A, P_BILD.span, px(p, x), py(p, y))) A.R(x, y, 2, 1, SPAN); },
    [PT.tropfen](A, p, x, y) { if (!bild(A, P_BILD.tropfen, px(p, x), py(p, y))) A.R(x, y, 1, 2, TROPFEN); },
    [PT.korn](A, p, x, y) { if (!bild(A, P_BILD.korn, px(p, x), py(p, y))) A.P(x, y, KORN); },
    [PT.nuss](A, p, x, y) { if (!bild(A, P_BILD.nuss, px(p, x), py(p, y))) { A.R(x, y, 2, 2, NUSS); A.P(x, y - 1, STAMM_D); } },
  };

  // ---------------------------------------------------------------------------
  const api = {
    ORT, FUNDE: FUNDE.concat([HERBSTBLATT]), SND, POSE, PT, KORB,
    istFund, daten, farben, sammeln, inKorb, legeInKorb, gruppe, heimGruppe, imWald, ortVon, sichtbar, rechteck, stufe,
    naechsterFund, naechsterKorb,
    saison, anim, bild, jeSaison, blattTag,
  };

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Wald', canDisable: true,
    requires: ['grundhaus'], optional: ['wetter', 'basteln', 'gefuehle', 'geld'],

    items, actions, poses, sounds, ambients, particles,

    on: {
      // Laternen gehen abends an und morgens aus (das Kind kann sie jederzeit selbst schalten)
      nightStart(e) { for (const o of e.S.objects) if (o.type === N('laterne')) o.state.on = true; },
      dayStart(e) { for (const o of e.S.objects) if (o.type === N('laterne')) o.state.on = false; },
      // Jahreszeit: Kulisse neu zeichnen und 3 s weich überblenden (10-ort.js)
      seasonChange(e) {
        e.S._waldFade = { von: e.prev || null, t0: e.S.time };
        PS.Render.invalidate('backdrop:' + ORT);
      },
      // Aufbruch in den Wald: Besuch beginnt (länger, wenn das Kind es wollte)
      travelStart(e) {
        if (e.to === ORT && e.e) ankunft(e.S)[e.e.id] = PS.Sim.gameNow(e.S) + (e.fromUser ? 2 * TUNE.dauer : 0);
      },
      // Ankunft im Wald: Freude
      locationEnter(e) {
        const c = e.e;
        if (e.to !== ORT || !c || !c.needs) return;
        const d = daten(e.S);
        d.besuche = Math.min(1e6, d.besuche + 1);
        PS.Feelings.cause(e.S, c, 'aufgeregt', { staerke: 1, quelle: ID });
        if (PS.Sim.isVisible(e.S, ORT)) {
          PS.Sim.puff(e.S, ORT, 'sparkle', c.x, c.y - 22, 4, { spread: 6 });
          PS.Sim.say(c, 'happy', 2);
        }
      },
    },

    save: { sanitize(d) { return sanitize(d); } },

    api,
    tune: TUNE,
  });
})(globalThis.PS = globalThis.PS || {});
