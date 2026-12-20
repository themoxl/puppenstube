// Pack „Freunde & Übernachtung“ (01 §3 Nr. 26, Welle 2, Aufwand M).
//
// Tut:
// - Drei feste Freundeskinder (immer dasselbe Aussehen) kommen zu Besuch: über die Pinnwand aus der Kiste
//   (Antippen = Bildtafel mit drei Gesichtern; kein fester Wandplatz, Belegungsplan), über die eigene Aktion
//   'freunde:einladen' (Kinder laden tagsüber ein, am Wochenende öfter), über das Elternmenü oder über das
//   Pack besuch (api.gastSpec / api.aufnehmen).
//   Nach einer Weile (oder am Morgen nach einer Zeltnacht) verabschieden sie sich fröhlich und gehen heim
//   (PS.Life.leave → Ablage). Beim nächsten Mal holt PS.Life.recall dieselbe Figur zurück.
// - Kissenburg: Antippen, Kissen hineinziehen oder Kinder bauen sie in Stufen auf (Kissenhaufen → Wände →
//   Deckendach → Fahne). Fertig: Antippen lässt es drinnen kichern, dreimal antippen lässt sie umplumpsen.
//   Kinder kriechen hinein (Spaß, etwas Energie).
// - Kissenschlacht mit Federn und Geheimnis flüstern: eigene Aktionen mit Ring-Eintrag (miteinander).
// - Popcornmaschine (Popcorn springt; benutzen gibt eine Schüssel als Hand-Ding) und Kinoleinwand
//   (Filmabend: vier ruhige Filmbilder, Wechsel alle 2 s, alle gleich hell).
// - Taschenlampe als Ding/Hand-Ding: Lichtkegel, beim Benutzen Schattentiere an der Wand (Durchwechseln:
//   Hase, Hund, Vogel, Schnecke).
// - Zelt im Garten: Reißverschluss, Laterne statt Feuer, Kinder schlafen darin (Aktion 'freunde:zeltnacht',
//   nicht bei Regen, Schnee oder im Winter). Freundeskinder übernachten im Zelt statt heimzugehen.
//
// Bietet:
// - Ereignisse 'freunde:besuch' { S, c, gast, freund, gastgeber }, 'freunde:abschied' { S, c, freund },
//   'freunde:burg_fertig' { S, o, c }.
// - api: freundeskinder(), gastSpec(S), aufnehmen(S, c, k), einladen(S, k?, { host }), verabschieden(S, c),
//   istFreund(S, c), hier(S), bauen(S, o, c), zeltFrei(S, c).
// Nutzt: PS.Life.spawn/recall/leave/remove/bump/stage/away, PS.Sim.walkTo/busy/give/Cmd.use/puff/sfx/say/
//   isVisible/gameNow/poseName, PS.Cal.phase/season/isWorkday, PS.Env.weather, PS.Loc.get/of, PS.Feelings.cause,
//   PS.Wallet (über catalog.price), PS.Settings; Ereignisse dayStart, itemUsed; Filter actionScore (kern:heimweg).
//   Optional: charakter (Wunsch „Freund treffen“ über api.wunsch), miteinander (ring), besuch, kochen.
// Stil: Farben aus PS.C bzw. gemischt, Umriss über box(), höchstens 60 Rechtecke je Objekt.
// Offene Kern-Wünsche: PS.Sim.use(S, c, o) für Aktionen (Benutzen ohne fromUser/cmdT); bis dahin Cmd.use in
//   'freunde:zeltnacht'. fx der Posen Kissenschlacht/Flüstern laufen erst, wenn busy fx auch ohne Objekt kann (K9).
// Stand HD (plan/04 §10 H2 Teil 2): Grafik in 32-freunde/art/freunde.* (Generator art-src/freunde.mjs). Jeder Typ
//   hat sprite (Zustand → Frame, Animationen über frameTags) und spriteStates; Bewegtes bleibt Code über A.spr:
//   Filmbild der Leinwand (Hintergrund + Fisch/Blase/Rakete/Hase), Herzen der Pinnwand, Lichtkegel der
//   Taschenlampe (alpha), Zeltschein (alpha) im Glanz-Durchgang; die Laterne leuchtet über glowSprite.
//   Hand-Dinge (item.*), Pose-Overlays (pose.*) und die Feder zeichnen ihr Bild über A.spr, Popkorn ist ein
//   Frame-Name (p.freunde:popcorn), Symbole kommen als icon.freunde:* (A.icon). Die alten draw-Funktionen und
//   Rechteck-Wege bleiben als Rückfall, solange ein Bild fehlt (Mischbetrieb), und gehen in H3.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box, spr = A.spr;

  const ID = 'freunde';
  // Typen (deutsch), Hand-Dinge, Posen, Aktionen, Klänge (englisch, thema_ding), Partikel, Symbole
  const T_BURG = ID + ':kissenburg', T_POPCORN = ID + ':popcornmaschine', T_ZELT = ID + ':zelt';
  const T_LEINWAND = ID + ':leinwand', T_PINNWAND = ID + ':pinnwand';
  const T_KISSEN = ID + ':kissen', T_LAMPE = ID + ':taschenlampe', T_SCHUESSEL = ID + ':schuessel';
  const I_KISSEN = ID + ':kissen', I_LAMPE = ID + ':taschenlampe', I_POPCORN = ID + ':popcorn';
  const P_BURG = ID + ':burg', P_SCHLACHT = ID + ':kissenschlacht', P_FLUESTERN = ID + ':fluestern';
  const P_LAUSCHEN = ID + ':lauschen', P_SCHATTEN = ID + ':schattenspiel', P_BAUEN = ID + ':bauen';
  const P_POPCORN = ID + ':popcorn_machen';
  const A_EINLADEN = ID + ':einladen', A_SCHLACHT = ID + ':kissenschlacht', A_FLUESTERN = ID + ':fluestern';
  const A_BAUEN = ID + ':burg_bauen', A_ZELT = ID + ':zeltnacht';
  const S_POPCORN = ID + ':friends_popcorn', S_PILLOW = ID + ':friends_pillow';
  const S_ZIP = ID + ':friends_zip', S_WHISPER = ID + ':friends_whisper';
  const FEDER = ID + ':feder', POPKORN = ID + ':popcorn';
  const IC_KISSEN = ID + ':kissen', IC_FLUESTERN = ID + ':fluestern', IC_FREUND = ID + ':freund';
  const E_BESUCH = ID + ':besuch', E_ABSCHIED = ID + ':abschied', E_BURG = ID + ':burg_fertig';

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §2.3): Frame-Namen einmal gebildet, nie pro Bild. Index 0 frei, 1 benutzt, 2 kichert.
  const BURG_SPR = [T_BURG + '.haufen', T_BURG + '.waende'];
  const BURG_DACH = [T_BURG + '.dach', T_BURG + '.dach.benutzt', T_BURG + '.dach.kichern'];
  const BURG_FAHNE = [T_BURG + '.fertig', T_BURG + '.fertig.benutzt', T_BURG + '.fertig.kichern'];   // frameTags
  const POP_AUS = T_POPCORN + '.aus', POP_AN = T_POPCORN + '.an';                                       // an: frameTag
  const ZELT_ZU = T_ZELT + '.zu', ZELT_NACHT = T_ZELT + '.zu.nacht', ZELT_OFFEN = T_ZELT + '.offen';
  const ZELT_LEUCHTEN = T_ZELT + '.leuchten', ZELT_SCHEIN = T_ZELT + '.schein';
  const LW_AUS = T_LEINWAND + '.aus', LW_AN = T_LEINWAND + '.an';
  const FILME = ['meer', 'all', 'regenbogen', 'wiese'].map((n) => T_LEINWAND + '.film.' + n);
  const FISCH = T_LEINWAND + '.fisch', BLASE = T_LEINWAND + '.blase', RAKETE = T_LEINWAND + '.rakete', HASE = T_LEINWAND + '.hase';
  const PIN_DA = [T_PINNWAND + '.da0', T_PINNWAND + '.da1', T_PINNWAND + '.da2'];
  const KISSEN_SPR = [0, 1, 2, 3, 4].map((v) => T_KISSEN + '.v' + v);
  const LAMPE_AUS = T_LAMPE + '.aus', LAMPE_AN = T_LAMPE + '.an', KEGEL = T_LAMPE + '.kegel';
  const ITEM_SPR = {};
  ITEM_SPR[I_KISSEN] = 'item.' + I_KISSEN; ITEM_SPR[I_LAMPE] = 'item.' + I_LAMPE; ITEM_SPR[I_POPCORN] = 'item.' + I_POPCORN;
  const OVER_SCHLACHT = 'pose.' + P_SCHLACHT + '.over', OVER_FLUESTERN = 'pose.' + P_FLUESTERN + '.over';   // frameTag
  const FLECK = 'pose.' + P_SCHATTEN + '.fleck';
  const TIERE = ['hase', 'hund', 'vogel', 'schnecke'].map((n) => 'pose.' + P_SCHATTEN + '.over.' + n);   // frameTags
  const P_FEDER = 'p.' + FEDER, P_POPKORN = 'p.' + POPKORN;                                              // Feder: frameTag
  // Frame eines frameTags zur Zeit t (ohne PS.Sprites der Name selbst)
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag);
  // Bild mit Deckkraft (Lichtkegel, Schein, Lichtfleck: Code-Effekt, plan/04 §5.1 alpha); true = gezeichnet
  function sprAlpha(name, x, y, a, anchor) {
    const g = A.g(), a0 = g.globalAlpha;
    g.globalAlpha = a0 * a;
    const ok = spr(name, x, y, false, anchor);
    g.globalAlpha = a0;
    return ok;
  }

  // ---------------------------------------------------------------------------
  // Farben: einmal gemischt, nie pro Bild
  const mixW = (c, t) => U.mix(c, C.white, t), mixI = (c, t) => U.mix(c, C.ink, t);
  const KISSEN_FARBEN = [C.pink, C.teal, C.yellow, C.purple, C.blue];
  const KF = KISSEN_FARBEN.map((c) => ({ c, l: mixW(c, 0.4), d: mixI(c, 0.3) }));
  const DECKE = '#8fb8e8', DECKE_L = mixW(DECKE, 0.4), DECKE_D = mixI(DECKE, 0.25);
  const INNEN = U.mix('#5a3c50', C.ink, 0.3);              // dunkles Innere (Burg, Zelt), kein Schwarz
  const ZELT = '#6cc46a', ZELT_L = mixW(ZELT, 0.35), ZELT_D = mixI(ZELT, 0.3);
  const ROT_L = mixW(C.red, 0.35), ROT_D = mixI(C.red, 0.3);
  const POP = '#fff1c4', POP_D = '#f2d27a';
  const KORK = '#d9a86c', KORK_D = mixI(KORK, 0.2);
  const SCHATTEN = '#5a4a6a', LICHTFLECK = '#fff3b0';
  const LEIN = '#f3eee6', LAMPE_B = '#5b9bd5';
  // Filmbilder: alle mittelhell, damit beim Wechsel nichts aufblitzt (03 §3.4)
  const FILM_MEER = '#8fd3ff', FILM_MEER_D = '#5b9bd5', FILM_ALL = '#9aa7e0', FILM_HIMMEL = '#bfe8ff', FILM_WIESE = '#c4e8cd';

  // ---------------------------------------------------------------------------
  // Die drei Freundeskinder. Namen nur für Eltern (Elternmenü, Logs). Aussehen bleibt immer gleich.
  const FREUNDE = [
    { name: 'Mila', stage: 'kind', look: { skin: '#8d5a3b', hair: '#4a2e22', hairStyle: 'short', outfit: 1 }, voice: { pitch: 345 } },
    { name: 'Jona', stage: 'kind', look: { skin: '#f6d0b1', hair: '#d9733b', hairStyle: 'long', outfit: 8 }, voice: { pitch: 305 } },
    { name: 'Ayla', stage: 'kind', look: { skin: '#c98e65', hair: '#6b4a3a', hairStyle: 'pigtails', outfit: 2 }, voice: { pitch: 365 } },
  ];
  const N_FREUNDE = FREUNDE.length;

  // ---------------------------------------------------------------------------
  // Kleine Helfer
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const now = (S) => PS.Sim.gameNow(S);
  const locOf = (e) => (e && e.loc) || PS.Loc.home;
  const findChar = (S, id) => (id ? PS.Sim.findChar(S, id) : null) || null;
  const findObj = (S, id) => (id ? PS.Sim.findObj(S, id) : null) || null;
  const stageOf = (c) => PS.Life.stage(c);
  const KIND = { kleinkind: true, kind: true, teen: true };
  const isKid = (c) => !!KIND[stageOf(c)];
  const visible = (S, loc) => PS.Sim.isVisible(S, loc);
  const setting = (key) => PS.Settings.get(ID, key);
  const occupied = (o) => { const l = o.occ; if (!l) return false; for (let i = 0; i < l.length; i++) if (l[i]) return true; return false; };
  const freeSlot = (o) => { const l = o.occ; if (!l) return true; for (let i = 0; i < l.length; i++) if (!l[i]) return true; return false; };
  const stufe = (s) => U.clamp(Math.floor(Number(s.stufe) || 0), 0, 3);

  function rectOf(o) {
    const r = PS.Loc.of(o).objRect(o);
    return { x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + r.w / 2 };
  }

  // Pack-Daten in S.ext[ID] (legt der Kern über save.sanitize an)
  const D = (S) => S.ext[ID];
  // Markierung an der Figur: c.ext[ID] = { freund?, bis?, tier? }
  function mark(c) {
    const e = c.ext || (c.ext = {});
    return e[ID] || (e[ID] = {});
  }
  const markOf = (c) => (c && c.ext && c.ext[ID]) || null;

  // ---------------------------------------------------------------------------
  // Freundeskinder: wer ist hier, wer kommt als Nächstes, einladen, verabschieden
  function istFreund(S, c) {
    const m = markOf(c);
    if (m && typeof m.freund === 'number') return true;
    if (!c) return false;
    const d = D(S);
    for (let k = 0; k < N_FREUNDE; k++) if (d.kinder[k].id === c.id) return true;
    return false;
  }

  function freundIndex(S, c) {
    const m = markOf(c);
    if (m && typeof m.freund === 'number') return m.freund;
    const d = D(S);
    for (let k = 0; k < N_FREUNDE; k++) if (d.kinder[k].id === c.id) return k;
    return -1;
  }

  function hier(S) {
    const d = D(S), out = [];
    for (let k = 0; k < N_FREUNDE; k++) {
      const c = findChar(S, d.kinder[k].id);
      if (c) out.push(c.id);
    }
    return out;
  }

  // Laufzeit-Merker für Zeichnen und appeal (in tickSlow erneuert; _ = nie gespeichert)
  function hierFlags(S) {
    if (!S._freundeHier) {
      const d = D(S), f = [];
      for (let k = 0; k < N_FREUNDE; k++) f.push(!!findChar(S, d.kinder[k].id));
      S._freundeHier = f;
    }
    return S._freundeHier;
  }
  function hierAnzahl(S) {
    const f = hierFlags(S);
    let n = 0;
    for (let k = 0; k < f.length; k++) if (f[k]) n++;
    return n;
  }

  function naechsterFreund(S) {
    const d = D(S);
    let best = -1, bestN = 1e9;
    for (let k = 0; k < N_FREUNDE; k++) {
      if (findChar(S, d.kinder[k].id)) continue;
      if (d.kinder[k].besuche < bestN) { best = k; bestN = d.kinder[k].besuche; }   // wer lange nicht da war
    }
    return best;
  }

  /** Spawn-Spezifikation eines Freundeskindes (frische Kopie, JSON-rein). Gast: home null. */
  function spec(k) {
    const f = FREUNDE[k];
    return { stage: f.stage, name: f.name, home: null, look: JSON.parse(JSON.stringify(f.look)), voice: { pitch: f.voice.pitch } };
  }

  /** Für besuch: Spezifikation des nächsten Freundeskindes, das gerade nicht da ist (sonst null). */
  function gastSpec(S) {
    const k = naechsterFreund(S);
    if (k < 0) return null;
    const s = spec(k);
    s.freund = k;
    return s;
  }

  /** Eine (schon erzeugte) Figur als Freundeskind k führen: Merker, Besuchszeit, Zähler. */
  function aufnehmen(S, c, k) {
    if (!c || !(k >= 0 && k < N_FREUNDE)) return false;
    const d = D(S), m = mark(c);
    m.freund = k;
    m.bis = now(S) + tune.besuchSek;
    d.kinder[k].id = c.id;
    d.kinder[k].besuche = Math.min(1e6, d.kinder[k].besuche + 1);
    S._freundeHier = null;
    return true;
  }

  function inAblage(S, id) {
    const list = PS.Life.away(S) || [];
    for (let i = 0; i < list.length; i++) if (list[i] && list[i].rec && list[i].rec.id === id) return true;
    return false;
  }

  // Dieselbe Figur kann die Kita besuchen und nachmittags als Gast wiederkommen. Bei einem
  // Kita-Besuch läuft keine Besuchsuhr; die Kita selbst kümmert sich um den Feierabend.
  const inKita = (c) => !!c && (locOf(c) === 'kita' || locOf(c) === 'kita:schule');
  function kitaAnkommen(S, k, at) {
    const rec = D(S).kinder[k];
    if (!rec) return null;
    const vorhanden = findChar(S, rec.id);
    if (vorhanden) return inKita(vorhanden) ? vorhanden : null;
    const c = (rec.id && inAblage(S, rec.id) && PS.Life.recall(S, rec.id, at)) || PS.Life.spawn(S, spec(k), at);
    if (!c) return null;
    rec.id = c.id;
    const m = mark(c);
    m.freund = k;
    m.bis = null;
    S._freundeHier = null;
    return c;
  }

  /**
   * Freundeskind k (oder das nächste) kommt zu Besuch: aus der Ablage zurück oder neu an der Tür.
   * @param {{host?: object}} [opts]  Gastgeber-Figur: das Freundeskind läuft zu ihr, beide freuen sich
   * @returns {object|null} die Figur; null, wenn alle da sind oder eine Grenze erreicht ist
   */
  function einladen(S, k, opts) {
    if (k == null || k < 0) k = naechsterFreund(S);
    if (!(k >= 0 && k < N_FREUNDE)) return null;
    const d = D(S), rec = d.kinder[k];
    if (findChar(S, rec.id)) return null;
    // kommt dort durch die Tür, wo der Gastgeber ist (Nachbarskind lädt ein: nicht allein von uns hinüber, B5)
    const ho = opts && opts.host, hL = ho && PS.Loc.get(locOf(ho));
    const L = hL && hL.entry ? hL : PS.Loc.get(PS.Loc.home);
    if (!L) return null;
    let c = null;   // aus der Ablage: kommt winkend durch die Tür herein
    if (rec.id && inAblage(S, rec.id)) c = PS.Life.recall(S, rec.id, { loc: L.id, level: L.entry.level });
    if (!c) c = PS.Life.spawn(S, spec(k), { loc: L.id, level: L.entry.level, x: L.entry.x, reason: 'besuch' });
    if (!c) return null;
    aufnehmen(S, c, k);
    PS.Sim.say(c, 'excited', 3);
    if (visible(S, locOf(c))) {
      PS.Sim.puff(S, locOf(c), 'sparkle', c.x, c.y - 20, 8, { spread: 8 });
      sfx('happy', { at: c });
    }
    PS.Feelings.cause(S, c, 'aufgeregt', { staerke: 2, quelle: ID });
    const host = opts && opts.host;
    if (host && host !== c) {
      PS.Feelings.cause(S, host, 'gluecklich', { staerke: 2, quelle: ID });
      const x = PS.Loc.of(host).clampX(host.level, host.x + (host.x > c.x ? -12 : 12));
      PS.Sim.walkTo(S, c, { loc: locOf(host), level: host.level, x }, { action: A_EINLADEN, host: host.id });
    }
    PS.emit(E_BESUCH, { S, c, gast: c, freund: k, gastgeber: host ? host.id : null });
    return c;
  }

  // Gezielte Einladung: ein bereits an einem anderen Ort spielender Freund bleibt dieselbe Figur.
  // Nur ein ausdrückliches Antippen (nicht die Autonomie) darf ihn von dort herüberrufen.
  function gezielt(S, k, loc) {
    const rec = D(S).kinder[k];
    if (!rec) return false;
    const c = findChar(S, rec.id);
    const ziel = PS.Loc.get(loc || PS.Loc.home);
    if (!ziel) return false;
    if (c && locOf(c) === ziel.id) {
      PS.Sim.say(c, 'happy', 2);
      if (visible(S, ziel.id)) PS.Sim.puff(S, ziel.id, 'heart', c.x, c.y - 20, 4, { vy: -14 });
      return true;
    }
    // Außerhalb des eigenen Hauses nur mit einer großen Figur in der Zielszene einladen.
    if (ziel.id !== PS.Loc.home && !S.chars.some((a) => locOf(a) === ziel.id && ['erwachsen', 'senior', 'teen'].includes(stageOf(a)))) return false;
    if (c) {
      if (!PS.Sim.Cmd.travel(S, c, ziel.id, { fromUser: true })) return false;
      aufnehmen(S, c, k);
      return true;
    }
    if (ziel.id === PS.Loc.home) return !!einladen(S, k, null);
    const at = { loc: ziel.id, level: ziel.entry.level, x: ziel.entry.x, reason: 'besuch' };
    const neu = (rec.id && inAblage(S, rec.id) && PS.Life.recall(S, rec.id, at)) || PS.Life.spawn(S, spec(k), at);
    if (!neu) return false;
    aufnehmen(S, neu, k);
    PS.Sim.say(neu, 'excited', 3);
    PS.emit(E_BESUCH, { S, c: neu, gast: neu, freund: k, gastgeber: null });
    return true;
  }

  function einladungsTafel(S, loc) {
    return { id: ID + ':einladungen', pack: ID, rows: 1, tabs: [{ icon: IC_FREUND, items: FREUNDE.map((f, k) => ({
      id: ID + ':freund_' + k,
      draw(A, x, y, w, h) {
        const c = findChar(S, D(S).kinder[k].id);
        const vorlage = c || { look: f.look, dir: 1, stage: f.stage, voice: f.voice, id: 'freund_vorschau_' + k };
        const cx = x + (w >> 1), cy = y + (h >> 1);
        // Deutlich größer als die winzigen Pinnwandbilder; die Köpfe benutzen die echten Figurenframes.
        A.box(cx - 11, cy + 6, 22, 10, KISSEN_FARBEN[k]);
        A.drawHead(vorlage, cx - 5, cy - 8, 10, 10, 'happy', vorlage.look);
        if (c && locOf(c) === loc) A.icon('heart', x + w - 12, y + 5);
        else A.icon(IC_FREUND, x + w - 12, y + 5);
      },
      tap(S) { return gezielt(S, k, loc); },
    })) }] };
  }

  /** Fröhlicher Abschied: Herzen, Winken, dann zur Tür und heim (Ablage). Nie traurig. */
  function verabschieden(S, c) {
    const m = mark(c), k = freundIndex(S, c);
    m.bis = null;
    PS.Sim.say(c, 'happy', 3);
    if (visible(S, locOf(c))) {
      PS.Sim.puff(S, locOf(c), 'heart', c.x, c.y - 24, 3, { vy: -14 });
      sfx('happy', { at: c, volume: 0.7 });
    }
    for (let i = 0; i < S.chars.length; i++) {
      const o = S.chars[i];
      if (o !== c && locOf(o) === locOf(c) && !istFreund(S, o)) PS.Feelings.cause(S, o, 'gluecklich', { staerke: 1, quelle: ID });
    }
    PS.emit(E_ABSCHIED, { S, c, freund: k });
    S._freundeHier = null;
    return PS.Life.leave(S, c, 'heimweg') || PS.Life.remove(S, c.id, 'heimweg');
  }

  // ---------------------------------------------------------------------------
  // Kissenburg aufbauen (eine Stufe; bei 3 mit Fahne und Funkeln)
  function bauen(S, o, c) {
    const s = o.state;
    const st = stufe(s);
    const r = rectOf(o);
    s.wiggle = 0.8;
    s.v = 0;
    if (st >= 3) return false;
    s.stufe = st + 1;
    sfx(S_PILLOW, { at: o });
    PS.Sim.puff(S, o.loc, FEDER, r.cx, r.y + 6, 5, { spread: 12, vy: -22, g: 30, life: 1.8 });
    if (s.stufe === 3) {
      PS.Sim.puff(S, o.loc, 'sparkle', r.cx, r.y - 6, 8, { spread: 10, color: C.yellow });
      sfx('happy', { at: o, volume: 0.7 });
      D(S).burgen = Math.min(1e6, D(S).burgen + 1);
      if (c) PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
      PS.emit(E_BURG, { S, o, c: c || null });
    }
    return true;
  }

  // Kissenschlacht-Federn und Kichern am Ende (beide Figuren)
  function federn(S, c, n) {
    if (visible(S, locOf(c))) PS.Sim.puff(S, locOf(c), FEDER, c.x, c.y - 18, n, { spread: 8, vy: -26, g: 24, life: 2 });
  }

  // Schläft man heute im Zelt? (Freundeskinder gehen dann nicht heim)
  function zeltWetter(S) {
    const w = PS.Env.weather(S);
    return w !== 'regen' && w !== 'schnee' && PS.Cal.season(S) !== 'winter';
  }
  function zeltFrei(S, c) {
    if (setting('zelt') === false || !zeltWetter(S)) return false;
    const objs = S.objects, loc = locOf(c);
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i];
      if (o.type === T_ZELT && !o.held && locOf(o) === loc && freeSlot(o)) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------------------
  // Zeichnen (keine Allokation, kein Zufall, ganze Pixel)
  function kissen(x, y, w, h, i) {
    const f = KF[i % KF.length];
    box(x, y, w, h, f.c);
    R(x + 1, y + 1, w - 2, 1, f.l);
    P(x + (w >> 1), y + (h >> 1) + 1, f.d);
  }

  // Ein Filmbild (26×15); Bildwechsel alle 2 s, ruhige Bewegung
  function film(x, y, w, h, t) {
    const k = Math.floor(t / 2) % 4;
    if (k === 0) {            // Meer mit Fisch und Blubberblasen
      R(x, y, w, h, FILM_MEER);
      R(x, y + h - 4, w, 4, FILM_MEER_D);
      const fx = x + 1 + Math.floor(t * 6) % (w - 8);
      R(fx, y + 6, 5, 3, C.orange); P(fx - 1, y + 6, C.orange); P(fx - 1, y + 8, C.orange); P(fx + 3, y + 7, C.ink);
      P(fx + 6, y + 4 - (Math.floor(t * 3) % 2), C.white);
    } else if (k === 1) {     // Rakete zwischen Sternen
      R(x, y, w, h, FILM_ALL);
      P(x + 3, y + 3, LICHTFLECK); P(x + 20, y + 2, LICHTFLECK); P(x + 7, y + 10, LICHTFLECK); P(x + 23, y + 9, LICHTFLECK);
      const ry = y + h - 6 - Math.floor(t * 5) % (h - 6);
      R(x + 12, ry, 3, 5, C.white); P(x + 13, ry - 1, C.red); P(x + 11, ry + 4, C.red); P(x + 15, ry + 4, C.red);
      P(x + 13, ry + 5, C.orange);
    } else if (k === 2) {     // Regenbogen und Sonne
      R(x, y, w, h, FILM_HIMMEL);
      R(x + 5, y + 5, 16, 2, C.red); R(x + 4, y + 7, 2, 6, C.red); R(x + 20, y + 7, 2, 6, C.red);
      R(x + 7, y + 7, 12, 2, C.yellow); R(x + 6, y + 9, 2, 4, C.yellow); R(x + 18, y + 9, 2, 4, C.yellow);
      R(x + w - 5, y + 1, 4, 4, C.yellow);
      R(x, y + h - 2, w, 2, C.green);
    } else {                  // Hase hüpft über die Wiese
      R(x, y, w, h, FILM_WIESE);
      R(x, y + h - 4, w, 4, C.green);
      const bx = x + 2 + Math.floor(t * 5) % (w - 9), hop = Math.floor(t * 4) % 2;
      R(bx, y + h - 8 - hop, 5, 4, C.white); R(bx + 4, y + h - 10 - hop, 3, 3, C.white);
      P(bx + 5, y + h - 12 - hop, C.white); P(bx + 6, y + h - 13 - hop, C.white); P(bx + 6, y + h - 9 - hop, C.ink);
      P(x + 4, y + h - 5, C.pink); P(x + 19, y + h - 5, C.yellow);
    }
  }

  // Filmbild als HD-Bilder: Hintergrund je Film, darüber die bewegten Teile (gleiche Wege wie film()).
  // (x, y) = linke obere Ecke der Bildfläche (26×14). false = Bild fehlt (dann film() mit Rechtecken).
  function filmBild(x, y, w, h, t) {
    const k = Math.floor(t / 2) % 4;
    if (!spr(FILME[k], x, y, false, 'oben')) return false;
    if (k === 0) {
      const fx = x + 1 + Math.floor(t * 6) % (w - 8);
      spr(FISCH, fx, y + 6);
      spr(BLASE, fx + 6, y + 4 - (Math.floor(t * 3) % 2));
    } else if (k === 1) {
      spr(RAKETE, x + 12, y + h - 6 - Math.floor(t * 5) % (h - 6));
    } else if (k === 3) {
      const bx = x + 2 + Math.floor(t * 5) % (w - 9), hop = Math.floor(t * 4) % 2;
      spr(HASE, bx, y + h - 13 - hop);
    }
    return true;
  }

  // Schattentier (Durchwechseln 0..3): Hase, Hund, Vogel, Schnecke; (x, y) = Mitte des Lichtflecks
  function schattentier(x, y, k, t) {
    const b = Math.floor(t * 3) % 2;   // wackelt mit 1,5 Hz
    if (k === 0) { R(x - 2, y, 4, 3, SCHATTEN); R(x + 1, y - 2, 3, 3, SCHATTEN); R(x + 1, y - 5 + b, 1, 3, SCHATTEN); R(x + 3, y - 5, 1, 3, SCHATTEN); }
    else if (k === 1) {
      R(x - 3, y, 6, 2, SCHATTEN); R(x + 2, y - 2, 3, 3, SCHATTEN); P(x + 2, y - 3, SCHATTEN); P(x + 5, y - 1, SCHATTEN);
      P(x - 4, y - 1 - b, SCHATTEN); P(x - 3, y + 2, SCHATTEN); P(x + 1, y + 2, SCHATTEN);
    }
    else if (k === 2) { R(x - 1, y - 1, 3, 2, SCHATTEN); R(x - 4, y - 2 - b, 3, 1, SCHATTEN); R(x + 2, y - 2 - b, 3, 1, SCHATTEN); P(x + 2, y - 1, SCHATTEN); }
    else { R(x - 3, y + 1, 6, 2, SCHATTEN); R(x - 1, y - 2, 3, 3, SCHATTEN); P(x + 3, y - 1 - b, SCHATTEN); P(x + 4, y - 2 - b, SCHATTEN); }
  }

  // Lichtfleck an der Wand mit Schattentier (Pose-Overlay und Glanz-Durchgang)
  function lichtfleck(S, c, x, y) {
    const m = markOf(c), k = m && m.tier ? m.tier % 4 : 0;
    if (!sprAlpha(FLECK, x, y, 0.55)) {                                   // HD: Fleck (Pivot = Mitte), sonst Rechtecke
      const g = A.g();
      g.globalAlpha = 0.55;
      R(x - 6, y - 4, 13, 9, LICHTFLECK); R(x - 5, y - 5, 11, 1, LICHTFLECK); R(x - 5, y + 5, 11, 1, LICHTFLECK);
      g.globalAlpha = 1;
    }
    if (!spr(anim(TIERE[k], S.time), x, y)) schattentier(x, y, k, S.time);   // Tier wackelt (frameTag, 333 ms)
  }

  // ---------------------------------------------------------------------------
  // Objekttypen
  const types = {};

  types[T_BURG] = {
    w: 36, h: 20, movable: true, layer: PS.LAYER.FURN, place: 'beides',
    state: { stufe: 0 }, persist: ['stufe'], tags: ['kissenburg', 'spielzeug', 'spielen'], skill: 'basteln',
    catalog: { group: 'spielen', order: 60, price: 8 },
    // Stufe 0/1 ein Bild, ab 2 frei/benutzt/kichert, Stufe 3 mit wehender Fahne (frameTag, 500 ms)
    spriteStates: ['haufen', 'waende', 'dach', 'dach.benutzt', 'dach.kichern', 'fertig', 'fertig.benutzt', 'fertig.kichern'],
    sprite(o, S) {
      const s = o.state, st = stufe(s);
      if (st < 2) return BURG_SPR[st];
      const k = occupied(o) ? 1 : s.open > 0 ? 2 : 0;
      return st === 2 ? BURG_DACH[k] : anim(BURG_FAHNE[k], S.time);
    },
    draw(x, y, w, h, s, S, o) {
      const st = stufe(s), used = occupied(o);
      R(x + 1, y + h - 2, w - 2, 2, DECKE_D);                       // Decke als Unterlage
      if (st === 0) {                                               // Kissenhaufen
        kissen(x + 3, y + 12, 11, 6, 1); kissen(x + 22, y + 11, 11, 7, 3); kissen(x + 11, y + 9, 13, 7, 2);
      }
      if (st >= 1) {                                                // Wände links und rechts
        kissen(x, y + 9, 9, 7, 0); kissen(x + 1, y + 3, 8, 6, 2);
        kissen(x + 27, y + 9, 9, 7, 1); kissen(x + 27, y + 3, 8, 6, 3);
        if (st === 1) { box(x + 10, y + 12, 16, 4, DECKE); R(x + 11, y + 13, 14, 1, DECKE_L); }   // Decke liegt bereit
      }
      if (st >= 2) {                                                // Deckendach mit Karos und Fransen
        if (!used) R(x + 9, y + 6, 18, 10, INNEN);                  // darunter ist es gemütlich dunkel
        box(x + 1, y + 1, 34, 6, DECKE);
        R(x + 2, y + 2, 32, 1, DECKE_L);
        for (let i = 0; i < 4; i++) R(x + 5 + i * 8, y + 4, 3, 2, DECKE_D);
        for (let i = 0; i < 9; i++) P(x + 2 + i * 4, y + 7, DECKE_D);
        if (s.open > 0 && !used) {                                  // Kichern: Augen im Dunkeln
          P(x + 13, y + 11, C.white); P(x + 15, y + 11, C.white); P(x + 21, y + 12, C.white); P(x + 23, y + 12, C.white);
        }
      }
      kissen(x + 1, y + 15, 10, 5, 4); kissen(x + 25, y + 15, 10, 5, 0);   // vorne
      if (st >= 3) {                                                // Fahne (Form wechselt mit 1 Hz)
        const wv = Math.floor(S.time * 2) % 2;
        R(x + 17, y - 8, 1, 10, C.woodDark); P(x + 17, y - 9, C.yellow);
        R(x + 18, y - 8, 5 - wv, 2, C.red); R(x + 18, y - 6, 3 + wv, 2, C.red); P(x + 18, y - 8, ROT_L);
      }
    },
    tap(S, o, r) {
      const s = o.state;
      if (stufe(s) < 3) { bauen(S, o, null); return; }
      s.v = (Number(s.v) || 0) + 1;
      if (s.v >= 3) {                                               // dreimal: plumps, alles fällt um
        s.stufe = 0; s.v = 0; s.wiggle = 1.5;
        sfx(S_PILLOW, { pitch: 0.8 }); sfx('giggle', { pitch: 1.2 });
        PS.Sim.puff(S, o.loc, FEDER, r.cx, r.y + 4, 10, { spread: 16, vy: -30, g: 30, life: 2.2 });
        return;
      }
      s.open = 1.5; s.wiggle = 0.6;                                // drinnen kichert es
      sfx('giggle', { pitch: 1.25, volume: 0.8 });
      PS.Sim.puff(S, o.loc, 'heart', r.cx, r.y - 2, 1, { vy: -12 });
    },
    // Kissen (Hand-Ding) auf die Burg ziehen baut weiter
    receive(S, o, c) {
      if (c.item !== I_KISSEN || stufe(o.state) >= 3) return false;
      if (!PS.Sim.take(S, c)) return false;
      return bauen(S, o, c);
    },
    use: {
      ads: { fun: 12, energy: 3 }, need: 'fun', rate: 12, dur: 8, pose: P_BURG, slots: [13, 23], sitY: 0,
      stages: ['kleinkind', 'kind', 'teen'], sfx: 'giggle',
      appeal(S, c, o) { return (0.5 + stufe(o.state) * 0.4) * (hierAnzahl(S) ? 1.5 : 1); },
      end(S, c, o, interrupted) {
        if (interrupted) return;
        PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });
      },
    },
  };

  types[T_POPCORN] = {
    w: 10, h: 16, movable: true, layer: PS.LAYER.FURN, place: 'beides',
    tags: ['popcorn', 'essen', 'kueche'], skill: 'kochen',
    catalog: { group: 'essen', order: 60, price: 5 },
    spriteStates: ['aus', 'an'],
    sprite(o, S) { return o.state.open > 0 ? anim(POP_AN, S.time) : POP_AUS; },   // Körner hüpfen (frameTag, 166 ms)
    draw(x, y, w, h, s, S) {
      const pops = s.open > 0;
      R(x + 1, y + 14, 2, 2, C.ink); R(x + 7, y + 14, 2, 2, C.ink);            // Räder
      box(x, y + 8, w, 6, C.red);                                               // Wagen
      R(x + 1, y + 9, w - 2, 1, ROT_L); R(x + 1, y + 12, w - 2, 1, ROT_D);
      P(x + 4, y + 11, C.yellow); P(x + 5, y + 11, C.yellow);
      box(x + 1, y + 1, w - 2, 8, C.glass);                                     // Glaskasten
      P(x + 2, y + 2, C.white);
      R(x + 2, y + 5, w - 4, 3, POP); P(x + 3, y + 5, POP_D); P(x + 6, y + 6, POP_D);
      if (pops) {                                                               // Körner hüpfen
        const b = Math.floor(S.time * 6) % 3;
        P(x + 3 + b, y + 3 - (b & 1), POP); P(x + 6 - b, y + 2 + (b & 1), POP); P(x + 4, y + 4 - b, C.white);
      }
      R(x, y, w, 1, C.red); P(x + 4, y - 1, C.yellow); P(x + 5, y - 1, C.yellow);   // Dach mit Knauf
    },
    tap(S, o, r) {
      o.state.open = 1.6;
      sfx(S_POPCORN);
      PS.Sim.puff(S, o.loc, POPKORN, r.cx, r.y + 2, 6, { spread: 3, vy: -55, g: 150, life: 1.4, floor: r.y + r.h });
    },
    use: {
      ads: { hunger: 8, fun: 4 }, need: 'hunger', rate: 8, dur: 4, pose: P_POPCORN, slots: [-5],
      stages: ['kind', 'teen', 'erwachsen', 'senior'], sfx: S_POPCORN, open: 4,
      appeal(S) { return S._freundeFilm ? 1.6 : 1; },
      end(S, c, o, interrupted) {                                               // Schüssel in die Hand
        if (interrupted || c.item) return;
        PS.Sim.give(S, c, I_POPCORN, { from: o });
      },
    },
  };

  types[T_ZELT] = {
    w: 30, h: 18, movable: true, layer: PS.LAYER.FURN, place: 'aussen',
    state: { on: false }, persist: ['on'], tags: ['zelt', 'schlafen', 'garten'],
    catalog: { group: 'draussen', order: 60, price: 10 },
    spriteStates: ['zu', 'zu.nacht', 'offen'],
    sprite(o, S, night) { return o.state.on ? ZELT_OFFEN : night ? ZELT_NACHT : ZELT_ZU; },   // Laterne an: offen oder Nacht
    glowSprite: ZELT_LEUCHTEN,                                                                // Laterne leuchtet nachts
    draw(x, y, w, h, s, S, o, night) {
      const cx = x + 15;
      for (let j = 0; j < 8; j++) R(cx - 2 - j * 2, y + 1 + j * 2, 4 + j * 4, 2, C.ink);   // Umriss
      for (let j = 0; j < 8; j++) {
        const half = 1 + j * 2;
        R(cx - half, y + 2 + j * 2, half * 2, 2, ZELT);
        P(cx - half, y + 2 + j * 2, ZELT_L);                                          // Licht von links oben
      }
      R(x, y + h - 1, w, 1, ZELT_D);
      if (s.on) {                                                                     // Eingang offen
        for (let j = 3; j < 8; j++) { const d = j - 2; R(cx - d, y + 2 + j * 2, d * 2, 2, INNEN); }
        P(cx - 6, y + 12, ZELT_D); P(cx + 5, y + 12, ZELT_D);
      } else {
        R(cx, y + 7, 1, 11, ZELT_D);                                                   // Reißverschluss
        P(cx + 1, y + 11, C.yellow);
      }
      P(cx, y, C.woodDark);                                                           // Stange
      R(x - 1, y + h - 1, 1, 1, C.woodDark); R(x + w, y + h - 1, 1, 1, C.woodDark);  // Heringe
      R(cx - 1, y + 3, 3, 4, C.ink);                                                 // Laterne
      R(cx, y + 4, 1, 2, night || s.on ? C.yellow : POP_D);
    },
    tap(S, o, r) {
      o.state.on = !o.state.on;
      o.state.wiggle = 0.5;
      sfx(S_ZIP, { pitch: o.state.on ? 1.1 : 0.9 });
      if (o.state.on) PS.Sim.puff(S, o.loc, 'sparkle', r.cx, r.y + 6, 3, { spread: 4 });
    },
    use: {
      ads: { energy: 7 }, need: 'energy', rate: 7, dur: 0, pose: 'lie', slots: [9, 21], sitY: 1,
      stages: ['kind', 'teen', 'erwachsen', 'senior'], prefer: ['kind', 'teen'], sfx: S_ZIP,
      appeal(S, c) {
        let a = zeltWetter(S) ? 1 : 0.2;
        if (PS.Cal.season(S) === 'sommer') a *= 1.5;
        if (isKid(c) && hierAnzahl(S)) a *= 1.8;
        return a;
      },
      start(S, c, o) { o.state.on = true; },
      end(S, c, o, interrupted) {
        if (interrupted) return;
        D(S).naechte = Math.min(1e6, D(S).naechte + 1);
        PS.Feelings.cause(S, c, 'gluecklich', { staerke: 2, quelle: ID });
        if (visible(S, locOf(c))) PS.Sim.puff(S, locOf(c), 'sparkle', c.x, c.y - 14, 5, { spread: 6 });
      },
    },
  };

  types[T_LEINWAND] = {
    w: 30, h: 26, movable: true, layer: PS.LAYER.TALL, place: 'beides',
    state: { on: false }, persist: ['on'], resetOnLoad: { on: false }, tags: ['film', 'spielen'],
    catalog: { group: 'spielen', order: 61, price: 8 },
    spriteStates: ['aus', 'an'],
    sprite(o) { return o.state.on ? LW_AN : LW_AUS; },
    overlay(x, y, w, h, s, S) { if (s.on && !filmBild(x + 2, y + 3, w - 4, 14, S.time)) film(x + 2, y + 3, w - 4, 14, S.time); },
    draw(x, y, w, h, s, S) {
      R(x + 3, y + 18, 1, 8, C.greyDark); R(x + 26, y + 18, 1, 8, C.greyDark); R(x + 14, y + 18, 1, 6, C.greyDark);
      R(x + 2, y + h - 1, 3, 1, C.ink); R(x + 25, y + h - 1, 3, 1, C.ink);
      R(x - 1, y - 1, w + 2, 2, C.greyDark);
      box(x, y + 1, w, 18, C.white);
      if (s.on) film(x + 2, y + 3, w - 4, 14, S.time);
      else { R(x + 2, y + 3, w - 4, 14, LEIN); P(x + 3, y + 4, C.white); }
      box(x + 17, y + 21, 8, 5, C.greyDark);                                         // Beamer am Boden
      P(x + 17, y + 23, s.on ? C.yellow : C.grey);
    },
    tap(S, o, r) {
      o.state.on = !o.state.on;
      sfx(o.state.on ? 'tv_on' : 'tv_off');
      if (o.state.on) PS.Sim.puff(S, o.loc, 'star', r.cx, r.y, 2, { vy: -14 });
    },
    use: {
      ads: { fun: 10 }, need: 'fun', rate: 10, dur: 8, pose: 'floor', slots: [5, 15, 25], turnOn: true,
      appeal(S) {
        const p = PS.Cal.phase(S);
        return (p === 'abend' ? 1.8 : 1) * (hierAnzahl(S) ? 1.3 : 1);
      },
      rateMod(S, c) { return c.item === I_POPCORN ? 1.5 : 1; },               // Filmabend mit Popcorn
    },
  };

  types[T_PINNWAND] = {
    w: 24, h: 14, wall: 30, movable: true, layer: PS.LAYER.WALL, place: 'innen',
    tags: ['deko', 'wand'],
    catalog: { group: 'deko', order: 60, price: 4 },
    sprite: T_PINNWAND,
    overlay(x, y, w, h, s, S) {                     // Herz über dem Foto, wer gerade da ist (gleich großes Bild)
      const f = S._freundeHier;
      if (f) for (let k = 0; k < N_FREUNDE; k++) if (f[k]) spr(PIN_DA[k], x, y, false, 'oben');
    },
    draw(x, y, w, h, s, S) {
      box(x, y, w, h, KORK, C.woodDark);
      R(x + 1, y + h - 2, w - 2, 1, KORK_D);
      const f = S._freundeHier;
      for (let k = 0; k < N_FREUNDE; k++) {
        const px = x + 2 + k * 7, fr = FREUNDE[k].look;
        R(px, y + 3, 6, 8, C.white);
        R(px + 1, y + 5, 4, 4, fr.skin);
        R(px + 1, y + 4, 4, 2, fr.hair);
        P(px + 2, y + 7, C.ink); P(px + 4, y + 7, C.ink);
        P(px + 2, y + 2, C.red);                                                     // Pinnnadel
        if (f && f[k]) { P(px + 4, y + 1, C.pink); P(px + 5, y + 2, C.pink); P(px + 3, y + 2, C.pink); }   // ist da
      }
    },
    tap(S, o, r) {
      o.state.wiggle = 0.8;
      if (PS.UI && PS.UI.panel) PS.UI.panel.open(einladungsTafel(S, locOf(o)));
      PS.Sim.puff(S, o.loc, 'sparkle', r.cx, r.y + 4, 4, { spread: 8 });
    },
  };

  types[T_KISSEN] = {
    w: 10, h: 6, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
    state: { variant: 0 }, persist: ['variant'], tags: ['ding', 'kissen', 'spielzeug'], item: I_KISSEN,
    catalog: { group: 'spielen', order: 62, price: 2 },
    spriteStates: ['v0', 'v1', 'v2', 'v3', 'v4'],
    sprite(o) { return KISSEN_SPR[U.clamp(Math.floor(Number(o.state.variant) || 0), 0, KISSEN_SPR.length - 1)]; },
    draw(x, y, w, h, s) {
      const v = U.clamp(Math.floor(Number(s.variant) || 0), 0, KF.length - 1);
      kissen(x, y + 1, w, h - 1, v);
      P(x - 1, y + 1, KF[v].d); P(x + w, y + 1, KF[v].d); P(x - 1, y + h - 1, KF[v].d); P(x + w, y + h - 1, KF[v].d);
    },
    tap(S, o, r) {                                   // plumps! Federn, und die nächste Farbe (Durchwechseln)
      o.state.variant = ((Number(o.state.variant) || 0) + 1) % KF.length;
      o.state.wiggle = 0.8;
      sfx(S_PILLOW);
      PS.Sim.puff(S, o.loc, FEDER, r.cx, r.y, 5, { spread: 6, vy: -24, g: 24, life: 1.8 });
    },
  };

  types[T_LAMPE] = {
    w: 8, h: 5, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
    state: { on: false }, persist: ['on'], resetOnLoad: { on: false }, tags: ['ding', 'licht', 'spielzeug'], item: I_LAMPE,
    catalog: { group: 'spielen', order: 63, price: 3 },
    spriteStates: ['aus', 'an'],
    sprite(o) { return o.state.on ? LAMPE_AN : LAMPE_AUS; },
    overlay(x, y, w, h, s) {                         // Lichtkegel (Code-Effekt mit alpha)
      if (!s.on || sprAlpha(KEGEL, x + 8, y - 3, 0.35, 'oben')) return;
      const g = A.g();
      g.globalAlpha = 0.35;
      R(x + 8, y - 1, 4, 7, C.lightWarm); R(x + 12, y - 3, 4, 11, C.lightWarm);
      g.globalAlpha = 1;
    },
    draw(x, y, w, h, s) {
      box(x, y + 1, 6, 4, LAMPE_B);
      R(x + 1, y + 2, 4, 1, mixW(LAMPE_B, 0.4));
      box(x + 5, y, 3, h, C.grey);
      P(x + 6, y + 2, s.on ? C.yellow : C.greyLight);
      if (s.on) {                                    // Lichtkegel
        const g = A.g();
        g.globalAlpha = 0.35;
        R(x + 8, y - 1, 4, 7, C.lightWarm); R(x + 12, y - 3, 4, 11, C.lightWarm);
        g.globalAlpha = 1;
      }
    },
    tap(S, o, r) {
      o.state.on = !o.state.on;
      sfx('lamp');
      if (o.state.on) PS.Sim.puff(S, o.loc, 'sparkle', r.x + r.w + 4, r.y + 2, 3, { spread: 3, color: C.lightWarm });
    },
  };

  types[T_SCHUESSEL] = {
    w: 8, h: 5, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
    tags: ['ding', 'essen'], item: I_POPCORN,
    sprite: T_SCHUESSEL,
    draw(x, y, w, h) {
      box(x, y + 2, w, 3, C.teal);
      R(x + 1, y, 6, 2, POP); P(x + 2, y - 1, POP); P(x + 5, y - 1, POP); P(x + 3, y, POP_D);
    },
    tap(S, o, r) {
      o.state.wiggle = 0.6;
      sfx(S_POPCORN, { volume: 0.6 });
      PS.Sim.puff(S, o.loc, POPKORN, r.cx, r.y, 3, { spread: 2, vy: -40, g: 150, life: 1.2, floor: r.y + r.h });
    },
  };

  // ---------------------------------------------------------------------------
  // Hand-Dinge (an F.handR, höchstens 12 Rechtecke). HD: item.<name> (Pivot = Handpunkt, nach rechts gezeichnet,
  // dir < 0 gespiegelt) über A.spr; sprite steht für die Figuren-Ebenen (hd/figuren) schon da.
  const items = {};
  const handDing = (name, x, y, dir) => spr(ITEM_SPR[name], x, y, dir < 0);
  items[I_KISSEN] = {
    sprite: ITEM_SPR[I_KISSEN],
    draw(x, y, dir) {
      if (handDing(I_KISSEN, x, y, dir)) return;
      R(x - 2, y - 3, 6, 4, C.ink); R(x - 1, y - 2, 4, 2, C.pink); P(x, y - 2, KF[0].l);
    },
    use: { ads: { fun: 10 }, dur: 4, pose: P_SCHLACHT }, wert: 1, objType: T_KISSEN,
    stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
  };
  items[I_LAMPE] = {
    sprite: ITEM_SPR[I_LAMPE],
    draw(x, y, dir) {
      if (handDing(I_LAMPE, x, y, dir)) return;
      R(x - 1, y - 1, 4, 2, LAMPE_B); P(dir < 0 ? x - 2 : x + 3, y - 1, C.yellow);
    },
    use: { ads: { fun: 10 }, dur: 6, pose: P_SCHATTEN }, wert: 1, objType: T_LAMPE,
    stages: ['kind', 'teen', 'erwachsen', 'senior'],
  };
  items[I_POPCORN] = {
    sprite: ITEM_SPR[I_POPCORN],
    draw(x, y, dir) {
      if (handDing(I_POPCORN, x, y, dir)) return;
      R(x - 2, y - 1, 5, 3, C.teal); R(x - 1, y - 3, 3, 2, POP); P(x - 2, y - 2, POP); P(x + 2, y - 2, POP);
    },
    use: { ads: { hunger: 14, fun: 4 }, dur: 4, pose: 'eat', consume: true }, wert: 1, objType: T_SCHUESSEL,
    stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
  };

  // ---------------------------------------------------------------------------
  // Posen
  const poses = {};
  poses[P_BURG] = {                                   // drinnen sitzen, oben schaut der Kopf heraus
    sitting: true, behind: true, face: 'happy',
    arms(t) { return [0, Math.floor(t * 2) % 4 === 0 ? 1 : 0]; },
    fx: { every: 2.6, run(S, c, o) {
      PS.Sim.puff(S, locOf(c), 'heart', c.x, c.y - 22, 1, { vy: -12 });
      if (U.chance(0.4)) sfx('giggle', { pitch: c.voice.pitch / 300, volume: 0.5, at: c });
    } },
  };
  poses[P_SCHLACHT] = {                               // Kissen schwingen, abwechselnd links und rechts
    face: 'happy',
    arms(t) { const a = Math.floor(t * 4) % 2; return [a, 1 - a]; },
    bob(t) { return Math.floor(t * 4) % 2 ? -1 : 0; },
    overlay(S, c, F) {
      if (!F || !F.handR || !F.handL) return;
      const h = F.armR ? F.handR : F.handL;
      if (spr(OVER_SCHLACHT, h.x, h.y, c.dir < 0)) return;                        // Pivot = Hand
      R(h.x - 3, h.y - 4, 7, 5, C.ink); R(h.x - 2, h.y - 3, 5, 3, C.pink); P(h.x - 1, h.y - 3, KF[0].l);
    },
    fx: { every: 0.9, run(S, c) {
      federn(S, c, 3);
      sfx(S_PILLOW, { pitch: U.rand(0.9, 1.1), volume: 0.6, at: c });
    } },
  };
  poses[P_FLUESTERN] = {                              // Hand am Mund, kleine Flüsterbögen
    face: 'happy',
    arms() { return [0, 1]; },
    overlay(S, c, F) {
      if (!F || F.headTop == null) return;
      const d = c.dir < 0 ? -1 : 1, x = Math.round(F.x + d * 7), y = F.headTop + 5;
      if (spr(anim(OVER_FLUESTERN, S.time), x, y, d < 0)) return;                 // Bögen (frameTag, 333 ms)
      const b = Math.floor(S.time * 3) % 2;
      P(x, y - 1, LAMPE_B); P(x + d, y, LAMPE_B); P(x, y + 1, LAMPE_B);
      if (b) { P(x + d * 2, y - 2, LAMPE_B); P(x + d * 3, y, LAMPE_B); P(x + d * 2, y + 2, LAMPE_B); }
    },
    fx: { every: 1.2, run(S, c) { sfx(S_WHISPER, { pitch: c.voice.pitch / 300, volume: 0.6, at: c }); } },
  };
  poses[P_LAUSCHEN] = {                               // zuhören: Hand am Ohr, staunen
    face: 'wow',
    arms() { return [1, 0]; },
  };
  poses[P_SCHATTEN] = {                               // Taschenlampe hoch, Schattentier an der Wand
    face: 'wow',
    arms(t) { return [1, Math.floor(t * 1.5) % 2]; },
    overlay(S, c, F) {
      if (!F || F.headTop == null) return;
      const d = c.dir < 0 ? -1 : 1;
      lichtfleck(S, c, Math.round(F.x + d * 16), F.headTop - 6);
    },
    fx: { every: 2, run(S, c) { if (U.chance(0.5)) sfx('giggle', { pitch: c.voice.pitch / 300, volume: 0.5, at: c }); } },
  };
  poses[P_BAUEN] = {                                  // Kissen stapeln
    face: 'happy',
    arms(t) { const a = Math.floor(t * 3) % 2; return [a, a]; },
    fx: { every: 1, run(S, c) { federn(S, c, 1); sfx(S_PILLOW, { volume: 0.4, at: c }); } },
  };
  poses[P_POPCORN] = {                                // Kurbel drehen, Popcorn springt
    face: 'happy',
    arms(t) { return [0, Math.floor(t * 3) % 2]; },
    fx: { every: 0.8, run(S, c, o) {
      if (!o) return;
      const r = rectOf(o);
      PS.Sim.puff(S, o.loc, POPKORN, r.cx, r.y + 2, 2, { spread: 2, vy: -45, g: 150, life: 1.2, floor: r.y + r.h });
    } },
  };

  // ---------------------------------------------------------------------------
  // Aktionen
  const near = (a, b, d) => locOf(a) === locOf(b) && a.level === b.level && Math.abs(a.x - b.x) <= d;
  const free = (c) => c.mode === 'idle';
  const canWalk = (c) => { const m = PS.Life.metrics(c); return !!(m && m.walk); };
  // Ring (miteinander): nur, wenn ein Kind dabei ist und beide laufen können (hält das Rad für Erwachsene kurz)
  const mitKind = (S, a, b) => canWalk(a) && canWalk(b) && (isKid(a) || isKid(b));

  // nächstes freies Gegenüber im selben Ort (Kinder bevorzugt Freundeskinder)
  function partner(S, c, list, maxD) {
    let best = null, bestD = 1e9;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b === c || !free(b) || !canWalk(b) || locOf(b) !== locOf(c)) continue;
      let d = Math.abs(b.x - c.x) + (b.level === c.level ? 0 : 90);
      if (istFreund(S, b) !== istFreund(S, c)) d -= 60;
      if (d < bestD && d <= maxD) { best = b; bestD = d; }
    }
    return best;
  }

  function zuZweit(S, a, b, poseA, poseB, dur, action) {
    a.dir = Math.sign(b.x - a.x) || 1;
    b.dir = -a.dir;
    const ok = PS.Sim.busy(S, a, { dur, pose: poseA, action, data: { partner: b.id, lead: true } });
    if (ok) PS.Sim.busy(S, b, { dur, pose: poseB, action, data: { partner: a.id } });
    return ok;
  }

  function hinZu(S, a, b, action, fromUser) {
    const x = PS.Loc.of(b).clampX(b.level, b.x + (b.x > a.x ? -12 : 12));
    return PS.Sim.walkTo(S, a, { loc: locOf(b), level: b.level, x }, { action, partner: b.id, fromUser: !!fromUser });
  }

  const actions = {};

  actions[A_EINLADEN] = {                             // ein Kind lädt ein Freundeskind ein
    band: 'wunsch', stages: ['kind', 'teen'], cooldown: 900,
    plan(S, c, ctx) {
      const k = setting('kommen');
      if (k === 'aus' || ctx.phase !== 'tag' || istFreund(S, c)) return null;
      if (locOf(c) !== (c.home || PS.Loc.home) || hierAnzahl(S) >= 2) return null;
      const next = naechsterFreund(S);
      if (next < 0) return null;
      const score = (PS.Cal.isWorkday(S) ? tune.kommenWerktag : tune.kommenWochenende) * (k === 'oft' ? 1.6 : 1);
      return { score, target: next };
    },
    run(S, c, plan) { return !!einladen(S, plan.target, { host: c }); },
    arrive(S, c, goal) {                              // Freundeskind ist beim Gastgeber: Freude, Herzen
      const host = findChar(S, goal.host);
      if (!host || !near(c, host, 40)) return;
      c.dir = Math.sign(host.x - c.x) || 1;
      PS.Sim.say(c, 'happy', 2); PS.Sim.say(host, 'excited', 2);
      PS.Life.bump(S, c, host, 2);
      if (visible(S, locOf(c))) PS.Sim.puff(S, locOf(c), 'heart', (c.x + host.x) / 2, c.y - 26, 3, { vy: -14 });
    },
  };

  actions[A_SCHLACHT] = {                             // Kissenschlacht mit Federn
    band: 'wunsch', stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'], cooldown: 240,
    ring: { icon: IC_KISSEN, on: 'char', minHerzen: 1, when: mitKind },
    plan(S, c, ctx) {
      if (!isKid(c) || c.needs.fun > 80 || ctx.phase === 'nacht') return null;
      const b = partner(S, c, ctx.chars, 160);
      if (!b || !isKid(b)) return null;
      const score = 18 + (istFreund(S, b) || istFreund(S, c) ? 16 : 0) + ctx.urgency(c, 'fun') / 6;
      return { score, target: b.id };
    },
    run(S, a, plan) {
      const b = findChar(S, plan.target);
      if (!b || b === a) return false;
      return hinZu(S, a, b, A_SCHLACHT, plan.fromUser);
    },
    arrive(S, a, goal) {
      const b = findChar(S, goal.partner);
      if (b && near(a, b, 30) && (free(b) || b.mode === 'walk' || goal.fromUser)) {
        if (zuZweit(S, a, b, P_SCHLACHT, P_SCHLACHT, 5, A_SCHLACHT)) { sfx(S_PILLOW, { at: a }); return; }
      }
      PS.Sim.busy(S, a, { dur: 3, pose: P_SCHLACHT, action: A_SCHLACHT, data: {} });   // allein toben
    },
    done(S, c, data, interrupted) {
      if (interrupted) return;
      c.needs.fun = Math.min(100, c.needs.fun + 18);
      federn(S, c, 4);
      PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });
      if (!data || !data.lead) return;
      const b = findChar(S, data.partner);
      if (b) PS.Life.bump(S, c, b, 2);
      D(S).schlachten = Math.min(1e6, D(S).schlachten + 1);
      if (visible(S, locOf(c))) sfx('giggle', { pitch: c.voice.pitch / 300, at: c });
    },
  };

  actions[A_FLUESTERN] = {                            // Geheimnis flüstern
    band: 'wunsch', stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'], cooldown: 300,
    ring: { icon: IC_FLUESTERN, on: 'char', minHerzen: 2, when: mitKind },
    plan(S, c, ctx) {
      if (!isKid(c) || ctx.phase === 'nacht') return null;
      const b = partner(S, c, ctx.chars, 120);
      if (!b || !isKid(b)) return null;
      return { score: 12 + (istFreund(S, b) || istFreund(S, c) ? 12 : 0), target: b.id };
    },
    run(S, a, plan) {
      const b = findChar(S, plan.target);
      if (!b || b === a) return false;
      return hinZu(S, a, b, A_FLUESTERN, plan.fromUser);
    },
    arrive(S, a, goal) {
      const b = findChar(S, goal.partner);
      if (b && near(a, b, 30) && (free(b) || b.mode === 'walk' || goal.fromUser)) zuZweit(S, a, b, P_FLUESTERN, P_LAUSCHEN, 3, A_FLUESTERN);
    },
    done(S, c, data, interrupted) {
      if (interrupted) return;
      c.needs.fun = Math.min(100, c.needs.fun + 8);
      PS.Feelings.cause(S, c, 'gluecklich', { staerke: 1, quelle: ID });
      if (!data || !data.lead) return;
      const b = findChar(S, data.partner);
      if (b) PS.Life.bump(S, c, b, 2);
      if (visible(S, locOf(c))) {
        sfx('giggle', { pitch: c.voice.pitch / 280, volume: 0.8, at: c });
        PS.Sim.puff(S, locOf(c), 'heart', c.x, c.y - 26, 2, { vy: -12 });
      }
    },
  };

  actions[A_BAUEN] = {                                // Kinder bauen die Kissenburg weiter
    band: 'wunsch', stages: ['kleinkind', 'kind', 'teen'], cooldown: 180, skill: 'basteln',
    plan(S, c, ctx) {
      if (ctx.phase === 'nacht') return null;
      const o = ctx.nearest(c, (x) => x.type === T_BURG && stufe(x.state) < 3, { free: false });
      return o ? { score: 24 + (hierAnzahl(S) ? 10 : 0), target: o.id } : null;
    },
    run(S, c, plan) {
      const o = findObj(S, plan.target);
      return !!o && PS.Sim.walkTo(S, c, o, { action: A_BAUEN, obj: o.id });
    },
    arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: 2.5, pose: P_BAUEN, action: A_BAUEN, data: { obj: goal.obj } }); },
    done(S, c, data, interrupted) {
      const o = data && findObj(S, data.obj);
      if (o && !interrupted) bauen(S, o, c);
    },
  };

  actions[A_ZELT] = {                                 // Kinder (und Freundeskinder) schlafen im Zelt
    band: 'routine', stages: ['kind', 'teen'], cooldown: 480,
    plan(S, c, ctx) {
      if (ctx.phase !== 'abend' && ctx.phase !== 'nacht') return null;
      if (setting('zelt') === false || !zeltWetter(S) || c.needs.energy > 85) return null;
      const o = ctx.nearest(c, (x) => x.type === T_ZELT, { free: true });
      if (!o) return null;
      const friends = hierAnzahl(S) > 0;
      return { score: 45 + (friends ? 30 : 0) + (PS.Cal.season(S) === 'sommer' ? 10 : 0), target: o.id };
    },
    run(S, c, plan) {
      const o = findObj(S, plan.target);
      return !!o && !!PS.Sim.Cmd.use(S, c, o);
    },
  };

  // ---------------------------------------------------------------------------
  // Klänge (Spitzen nach 03 §4.2: Aktion ≤ 0,30, Hintergrund ≤ 0,15)
  const sounds = {};
  sounds[S_POPCORN] = function (A, c, d, t, p, v) {             // vier kleine Plopps
    let end = t;
    for (let i = 0; i < 4; i++) {
      const s = t + i * 0.07 + A.rnd(0, 0.03), q = p * A.rnd(0.9, 1.15);
      A.N(c, d, s, { ft: 'bandpass', f: 2100 * q, q: 2.5, a: 0.003, r: 0.03, v: 0.45 * v });
      end = A.T(c, d, s, { f: 900 * q, f2: 1500 * q, gl: 0.03, a: 0.002, r: 0.04, v: 0.12 * v });
    }
    return end;
  };
  sounds[S_PILLOW] = function (A, c, d, t, p, v) {              // weiches Plumps
    A.N(c, d, t, { ft: 'lowpass', f: 520 * p, a: 0.01, r: 0.16, v: 0.55 * v });
    return A.T(c, d, t, { f: 150 * p, f2: 90 * p, gl: 0.12, a: 0.006, r: 0.12, v: 0.22 * v });
  };
  sounds[S_ZIP] = function (A, c, d, t, p, v) {                 // Reißverschluss
    return A.N(c, d, t, { ft: 'bandpass', f: 1300 * p, f2: 2600 * p, gl: 0.3, q: 1.6, a: 0.01, h: 0.22, r: 0.06, v: 0.4 * v, trem: [38, 0.7] });
  };
  sounds[S_WHISPER] = function (A, c, d, t, p, v) {             // „pss-pss“
    A.N(c, d, t, { ft: 'bandpass', f: 3000 * p, q: 0.9, a: 0.04, h: 0.08, r: 0.12, v: 0.3 * v });
    return A.N(c, d, t + 0.28, { ft: 'bandpass', f: 2700 * p, q: 0.9, a: 0.04, h: 0.1, r: 0.16, v: 0.26 * v });
  };

  // ---------------------------------------------------------------------------
  // Partikel (höchstens 3 Rechtecke) und Symbole (7×7)
  // HD: Feder schaukelt im Code (Halbpixel) und kippt über ihren frameTag; Popkorn ist ein Frame-Name (§5.7)
  const particles = {};
  particles[FEDER] = function (A, p, x, y) {
    const sw = Math.sin(p.t * 5 + p.seed * 6);
    if (A.spr && A.spr(anim(P_FEDER, p.t), p.x + sw, p.y, p.seed > 0.5)) return;
    const s = Math.round(sw);
    A.R(x + s, y, 2, 1, C.white); A.P(x + s + (p.seed > 0.5 ? 2 : -1), y, C.greyLight);
  };
  particles[POPKORN] = P_POPKORN;

  const icons = {};
  icons[IC_KISSEN] = { rows: ['.......', 'd.....d', '.ppppp.', '.plpcp.', '.ppppp.', 'd.....d', '.......'],
    pal: { p: C.pink, l: KF[0].l, c: KF[0].d, d: KF[0].d } };
  icons[IC_FLUESTERN] = { rows: ['....b..', '.....b.', '.rr..b.', 'rwwr.b.', '.rr..b.', '.....b.', '....b..'],
    pal: { r: C.red, w: '#ffd0da', b: LAMPE_B } };
  icons[IC_FREUND] = { rows: ['hh...hh', 'ss...ss', 'ss.r.ss', '..rrr..', '...r...', 'bb...tt', 'bb...tt'],
    pal: { h: C.inkSoft, s: '#f6d0b1', r: '#f25f7a', b: C.blue, t: C.teal } };

  // ---------------------------------------------------------------------------
  // Glanz-Durchgang (zwischen PS.Z.NIGHT und PS.Z.HELD): Leinwand, Laterne, Taschenlampen bleiben nachts hell
  const LEUCHTET = {};
  LEUCHTET[T_LEINWAND] = 1; LEUCHTET[T_ZELT] = 1; LEUCHTET[T_LAMPE] = 1;
  function glanz(A2, S, view) {
    if (!view.night) return;
    const g = A.g(), loc = view.loc, objs = S.objects;
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i];
      if (!LEUCHTET[o.type] || o.held || locOf(o) !== loc) continue;
      const r = PS.Loc.of(o).objRect(o);
      if (o.type === T_LEINWAND) {
        if (o.state.on && !filmBild(r.x + 2, r.y + 3, r.w - 4, 14, S.time)) film(r.x + 2, r.y + 3, r.w - 4, 14, S.time);
      } else if (o.type === T_ZELT) {               // offen oder bewohnt glüht der Stoff warm (Zeltform, kein Kasten)
        const cx = r.x + 15;
        if ((o.state.on || occupied(o)) && !sprAlpha(ZELT_SCHEIN, r.x, r.y + r.h, 0.22)) {
          g.globalAlpha = 0.22;
          for (let j = 1; j < 8; j++) { const half = 1 + j * 2; R(cx - half, r.y + 2 + j * 2, half * 2, 2, C.lightWarm); }
          g.globalAlpha = 1;
        }
        // Laterne: als Bild über glowSprite im Glanz-Durchgang des Kerns, sonst hier
        if (!PS.Sprites || !PS.Sprites.drawable(ZELT_LEUCHTEN)) R(cx, r.y + 4, 1, 2, C.yellow);
      } else if (o.state.on && !sprAlpha(KEGEL, r.x + 8, r.y - 3, 0.3, 'oben')) {
        g.globalAlpha = 0.3; R(r.x + 8, r.y - 1, 4, 7, C.lightWarm); R(r.x + 12, r.y - 3, 4, 11, C.lightWarm); g.globalAlpha = 1;
      }
    }
    const cs = S.chars;
    for (let i = 0; i < cs.length; i++) {
      const c = cs[i];
      if (locOf(c) !== loc || c.item !== I_LAMPE) continue;
      const d = c.dir < 0 ? -1 : 1, x = Math.round(c.x), y = Math.round(c.y);
      g.globalAlpha = 0.25; R(d > 0 ? x + 4 : x - 12, y - 16, 8, 7, C.lightWarm); g.globalAlpha = 1;
      if (PS.Sim.poseName(c) === P_SCHATTEN) lichtfleck(S, c, x + d * 16, y - 30);
    }
  }

  // ---------------------------------------------------------------------------
  // Spielstand (S.ext.freunde): wer welches Freundeskind ist, kleine Zähler
  function int0(v) { const n = Number(v); return isFinite(n) ? U.clamp(Math.floor(n), 0, 1e6) : 0; }
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const src = Array.isArray(d.kinder) ? d.kinder : [];
    const kinder = [];
    for (let k = 0; k < N_FREUNDE; k++) {
      const e = src[k] && typeof src[k] === 'object' ? src[k] : {};
      const id = typeof e.id === 'string' && e.id.length > 0 && e.id.length <= 64 ? e.id : null;
      kinder.push({ id, besuche: int0(e.besuche) });
    }
    return { kinder, burgen: int0(d.burgen), naechte: int0(d.naechte), schlachten: int0(d.schlachten) };
  }

  const tune = { besuchSek: 300, morgenSek: 90, kommenWerktag: 12, kommenWochenende: 26 };

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Freunde & Übernachtung',
    requires: ['grundhaus'], optional: ['besuch', 'miteinander', 'gefuehle', 'charakter', 'kochen', 'geld', 'wetter'],
    canDisable: true,

    types, items, poses, actions, sounds, particles, icons,

    // keine Platzierung: im Kinderzimmer ist die Wand belegt (Belegungsplan), die Pinnwand kommt aus der Kiste
    // z 74: nach der Nacht, vor dem Glanz-Durchgang des Kerns (glowSprite der Laterne liegt so über dem Zeltschein)
    render: [{ id: ID + ':glanz', z: 74, loc: null, draw: glanz }],

    on: {
      // Morgens nach der Übernachtung: frühstücken, dann fröhlich heim. Und manchmal der Wunsch „Freund treffen“.
      dayStart(e) {
        const S = e.S, d = D(S), t = now(S);
        let da = 0;
        for (let k = 0; k < N_FREUNDE; k++) {
          const c = findChar(S, d.kinder[k].id);
          if (!c || inKita(c)) continue;
          da++;
          mark(c).bis = t + tune.morgenSek + k * 15;
        }
        const ch = PS.Packs.api('charakter');
        if (da || !ch || typeof ch.wunsch !== 'function' || setting('kommen') === 'aus' || !U.chance(0.3)) return;
        for (let i = 0; i < S.chars.length; i++) {
          const c = S.chars[i];
          if (stageOf(c) !== 'kind' || istFreund(S, c)) continue;
          try { ch.wunsch(S, c, { icon: IC_FREUND, doneOn: E_BESUCH }); } catch (err) { /* fremdes Pack: still */ }
          break;
        }
      },
      // Taschenlampe: jedes Benutzen zeigt das nächste Schattentier (Durchwechseln)
      itemUsed(e) {
        if (!e.c) return;
        if (e.item === I_LAMPE) {
          const m = mark(e.c);
          m.tier = ((Number(m.tier) || 0) + 1) % 4;
          PS.Feelings.cause(e.S, e.c, 'verspielt', { staerke: 1, quelle: ID });
        } else if (e.item === I_KISSEN) federn(e.S, e.c, 4);
        else if (e.item === I_POPCORN) PS.Feelings.cause(e.S, e.c, 'gluecklich', { staerke: 1, quelle: ID });
      },
    },

    filters: {
      // Freundeskinder gehen abends nicht heim, wenn im Zelt Platz ist (Übernachtung)
      actionScore(v, e) {
        if (e.action !== 'kern:heimweg' || !e.c || !e.S || !istFreund(e.S, e.c)) return v;
        const p = PS.Cal.phase(e.S);
        return (p === 'abend' || p === 'nacht') && zeltFrei(e.S, e.c) ? v * 0.15 : v;
      },
    },

    // 1× je Spielsekunde: wer ist da (Pinnwand, appeal), Filmabend, Besuchsende am Tag
    tickSlow(S) {
      const d = D(S), t = now(S), f = S._freundeHier || (S._freundeHier = [false, false, false]);
      const p = PS.Cal.phase(S), tags = p === 'morgen' || p === 'tag';
      for (let k = 0; k < N_FREUNDE; k++) {
        const c = findChar(S, d.kinder[k].id);
        f[k] = !!c;
        if (!c || !tags || inKita(c)) continue;
        const m = markOf(c);
        if (m && typeof m.bis === 'number' && t >= m.bis && free(c)) verabschieden(S, c);
      }
      let kino = false;
      for (let i = 0; i < S.objects.length; i++) if (S.objects[i].type === T_LEINWAND && S.objects[i].state.on) { kino = true; break; }
      S._freundeFilm = kino;
    },

    loaded(S) { S._freundeHier = null; },

    ui: {
      settings: {
        kommen: { label: 'Freundeskinder kommen von selbst', type: 'choice',
          choices: [['oft', 'Oft'], ['selten', 'Selten'], ['aus', 'Aus']], default: 'selten' },
        zelt: { label: 'Übernachten im Zelt', type: 'toggle', default: true },
      },
      parentMenu: [
        { id: ID + ':einladen', label: 'Freundeskinder einladen', order: 60,
          run(S) {
            let n = 0;
            for (let k = 0; k < N_FREUNDE; k++) if (einladen(S, k, null)) n++;
            return n ? 'Es kommt Besuch.' : 'Alle sind schon da, oder gerade ist kein Platz.';
          } },
        { id: ID + ':heim', label: 'Freundeskinder nach Hause bringen', order: 61,
          run(S) {
            const ids = hier(S);
            for (let i = 0; i < ids.length; i++) { const c = findChar(S, ids[i]); if (c && !inKita(c)) verabschieden(S, c); }
            return ids.length ? 'Sie winken und gehen heim.' : 'Gerade ist niemand zu Besuch.';
          } },
      ],
    },

    save: { sanitize },

    api: {
      /** die drei Freundeskinder: [{ name, stage, look, voice }] (Kopien) */
      freundeskinder() { const out = []; for (let k = 0; k < N_FREUNDE; k++) { const s = spec(k); out.push(s); } return out; },
      gastSpec, aufnehmen, einladen, gezielt, einladungsTafel, kitaAnkommen,
      freundId(S, k) { const r = D(S).kinder[k]; return r ? r.id : null; },
      verabschieden, istFreund, hier, bauen, zeltFrei,
    },

    tune,
  });
})(globalThis.PS = globalThis.PS || {});
