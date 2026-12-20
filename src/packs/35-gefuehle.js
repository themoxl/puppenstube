// Pack „Gefühle“ (gefuehle, Nr. 35, Welle 1a, plan/01 §3 Block 3)
//
// Tut:
// - Elf Gefühle mit Gesicht (faces), 7×7-Symbol (icons) und Stimmung (moods): glücklich, zufrieden, verspielt,
//   stolz, inspiriert, aufgeregt, müde, gelangweilt, traurig (kurz), grummelig (kurz), verlegen.
//   Der Kern zeigt Gesicht und Symbol (oben links, 2,6 s über dem Kopf); dieses Pack entscheidet, welches
//   Gefühl gewinnt: Nur der Test der Siegerstimmung liefert true.
// - Anlässe je Figur in c.ext.gefuehle = { a: [{ art, staerke 1–3, bis, t, g }], z, ruhe }, höchstens 5.
//   bis/t in Spielzeit (S.gameTime, ohne sie S.time), g = Bild des Anlasses (Symbolname) für die Anzeige.
//   Es gewinnt der stärkste Anlass, bei Gleichstand der neueste; ohne Anlass gilt die Grundstimmung des Kerns.
//   Traurig, grummelig und gelangweilt halten höchstens 60 s und weichen sofort jedem positiven Anlass ab
//   Stärke 2. Von selbst entstehen sie selten (Ruhezeit je Figur). Elternschalter „schwierige Gefühle“.
// - Dienst PS.Feelings (provides.feelings): cause(S, c, art, { staerke, dauer, quelle, grund }) und current.
// - Anlässe aus Kern-Ereignissen (Benutzen, Plaudern, Herzen, Hochheben, Besuch, Ausflug, Aufwecken, Abschied,
//   dreimal Antippen = kitzeln …), Wirkung über die Filter actionScore und walkSpeed (Elternschalter).
// - Eigene Aktionen: troesten, angeben, freudensprung, kichern, schmollen. Dinge: Kuschelkissen, Gefühlebild.
// - Anzeige oben links (ui.selHud): Bild des Anlasses mit 1–3 Stärke-Punkten.
//
// Bietet: Dienst feelings; api: anlass, aktuell, symbol, liste, beruhigen, zaehler, ARTEN;
//         Ereignisse 'gefuehle:anlass' {S, c, art, staerke, grund} und 'gefuehle:wechsel' {S, c, from, to}.
// Nutzt:  objectUseEnd, chatEnd, charPickedUp, charSelected, relChanged, itemGiven, itemUsed, petPetted,
//         petDropped, charSpawned, charRemoved, charReturned, conditionEnd, locationEnter, weatherChange,
//         needFull, dayStart; PS.Sim.walkTo/busy/puff/sfx/say/findChar/findObj/gameNow/locOf/metricsOf/isSleeping,
//         PS.Life.stage/bump/groupOf/homeOf, PS.Settings, PS.R.types (Tags, skill, use.pose). Optionale Packs: keine.
// Offene Kern-Wünsche (K9, Kernpflege): Ziel des Plans als e.target im Filter actionScore. Bis dahin wirken nur
//         die Faktoren je Aktion (umarmen, plaudern, schlafen …); „verspielt → Spielzeug ×1,5“ greift erst mit e.target.
//         Den Gesamtdeckel ×3 setzt der Kern (Entscheidung 7), gefuehle selbst bleibt bei höchstens ×2.
// Stil: Farben aus PS.C bzw. einmal gemischt, Umriss C.ink, Bilderrahmen C.woodDark, kein Text.
// HD (plan/04 §5, H2 Teil 2): Bilder in 35-gefuehle/art/ (Generator art-src/gefuehle.mjs, Kopfkommentar = Frame-Liste).
//   Typen über sprite (Kissen normal/gedrückt, Gefühlebild je Gesicht), die Funken des Bildes als overlay.
//   Partikel und Posen-Overlays zeichnen ihr Bild, wenn es dekodiert ist (Posen umgefärbt auf Haut und Hemd der
//   Figur), sonst wie bisher. Symbole icon.gefuehle:* nimmt der Kern selbst (A.icon, uiIcon). Gesichter bleiben
//   Funktionen: 41-figuren.js (hd/figuren) nimmt fig.gesicht.<k>.gefuehle:* von selbst, sobald es die Frames gibt.
//   Die alten draw-Funktionen bleiben als Rückfall bis H3.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'gefuehle';

  // Töne (03 §4.3: englisch, Thema_Ding)
  const S_UP = ID + ':mood_up', S_POUT = ID + ':mood_pout', S_SHY = ID + ':mood_shy', S_WOW = ID + ':mood_wow';
  const S_IDEA = ID + ':mood_idea', S_SIGH = ID + ':mood_sigh', S_HOP = ID + ':mood_hop', S_SQUISH = ID + ':pillow_squish';
  // Partikel
  const P_KONF = ID + ':konfetti', P_FUNKE = ID + ':funke', P_IDEE = ID + ':idee', P_BLATT = ID + ':blatt';
  // Typen
  const T_KISSEN = ID + ':kuschelkissen', T_BILD = ID + ':gefuehlebild';
  // Posen
  const PO_UMARMEN = ID + ':umarmen', PO_HUEPFEN = ID + ':huepfen', PO_KICHERN = ID + ':haende_vors_gesicht';
  const PO_STOLZ = ID + ':haende_in_die_huefte', PO_SCHMOLLEN = ID + ':arme_verschraenkt';
  const PO_KUSCHELN = ID + ':kuscheln', PO_SCHAUEN = ID + ':schauen';
  // Aktionen
  const A_TROST = ID + ':troesten', A_UMARMT = ID + ':umarmt', A_ANGEBEN = ID + ':angeben';
  const A_SPRUNG = ID + ':freudensprung', A_KICHERN = ID + ':kichern', A_SCHMOLLEN = ID + ':schmollen';

  const MAX_ANLAESSE = 5;       // je Figur (plan/01)
  const MAX_SCHWER = 60;        // traurig, grummelig, gelangweilt höchstens so lange (03 §3.3)
  const MAX_DAUER = 180;        // alle anderen
  const RUHE = 150;             // nach einem schwierigen Gefühl von selbst so lange keins mehr

  // ---------------------------------------------------------------------------
  // Die elf Gefühle. prio: Rang unter allen Stimmungen (Zustand „schniefig“ hat 25), dauer: Standard in s.
  // gut: positiver Anlass (ab Stärke 2 vertreibt er die schwierigen), schwer: kurz und selten.
  const GEF = {
    gluecklich: { icon: 'sonne', face: 'happy', babble: 'happy', prio: 36, dauer: 40, gut: true },
    zufrieden: { icon: 'tasse', face: ID + ':laecheln', babble: 'happy', prio: 20, dauer: 30, gut: true },
    verspielt: { icon: 'ball', face: 'happy', babble: 'excited', prio: 30, dauer: 35, gut: true },
    stolz: { icon: 'glanzstern', face: ID + ':proud', babble: 'excited', prio: 38, dauer: 40, gut: true },
    inspiriert: { icon: 'gluehbirne', face: ID + ':inspired', babble: 'happy', prio: 31, dauer: 40, gut: true },
    aufgeregt: { icon: 'konfetti', face: 'wow', babble: 'excited', prio: 40, dauer: 25, gut: true },
    muede: { icon: 'mond', face: ID + ':muede', babble: 'sleepy', prio: 21, dauer: 30 },
    gelangweilt: { icon: 'kreisel', face: ID + ':bored', babble: 'neutral', prio: 22, dauer: 30, schwer: true },
    traurig: { icon: 'bluemchen', face: 'sad', babble: 'sad', prio: 32, dauer: 25, schwer: true },
    grummelig: { icon: 'igel', face: ID + ':pout', babble: 'neutral', prio: 33, dauer: 20, schwer: true },
    verlegen: { icon: 'baeckchen', face: ID + ':shy', babble: 'happy', prio: 34, dauer: 12 },
  };
  const ARTEN = Object.keys(GEF);
  // Was andere Packs vielleicht schreiben (Umlaute, englische Gesichtsnamen)
  const ALIAS = {
    'glücklich': 'gluecklich', happy: 'gluecklich', froh: 'gluecklich', content: 'zufrieden', playful: 'verspielt',
    proud: 'stolz', inspired: 'inspiriert', excited: 'aufgeregt', wow: 'aufgeregt', 'müde': 'muede', tired: 'muede',
    sleepy: 'muede', bored: 'gelangweilt', sad: 'traurig', pout: 'grummelig', sauer: 'grummelig', shy: 'verlegen',
  };
  // Aktuelles Gefühl für den Dienst (feste Objekte: current wird jedes Bild gefragt, ohne neue Objekte)
  const CUR = {};
  for (const a of ARTEN) CUR[a] = Object.freeze({ art: a, icon: ID + ':' + GEF[a].icon });
  const ZUST = {};              // dasselbe für Zustände mit mood (Id → { art, icon }), einmal je Zustand

  // Bild des Anlasses (für die Anzeige oben links). Kernsymbole: hunger energy fun hygiene heart note star flower.
  const GRUND = {
    umarmung: 'heart', herz: 'heart', baby: 'heart', geschenk: ID + ':geschenk', essen: 'hunger', hunger: 'hunger',
    kuchen: 'hunger', spiel: ID + ':ball', fun: ID + ':ball', schlaf: 'energy', energy: 'energy', geweckt: 'energy',
    bad: 'hygiene', hygiene: 'hygiene', pfuetze: 'hygiene', plaudern: ID + ':sprechblase', tier: ID + ':pfote',
    hoch: ID + ':konfetti', ausflug: ID + ':koffer', besuch: ID + ':glocke', tschuess: ID + ':winken',
    kitzeln: ID + ':feder', gesund: ID + ':pflaster', bild: ID + ':bild', musik: 'note', buch: ID + ':buch',
    stern: 'star', stolz: ID + ':glanzstern', langweile: ID + ':kreisel', schnee: ID + ':schneeflocke',
    heim: ID + ':haus', sofa: ID + ':tasse', kissen: ID + ':kissen', natur: 'flower',
  };
  // Packs ohne eigenen Grund: Bild nach Herkunft (opts.quelle)
  const QUELLE = {
    kochen: 'essen', haushalt: 'bad', musik: 'musik', haustiere: 'tier', bauernhof: 'tier', garten: 'natur',
    zauber: 'stern', sternenhimmel: 'stern', charakter: 'stern', geld: 'stern', verkleiden: 'stern', party: 'geschenk',
    feste: 'geschenk', besuch: 'besuch', 'familien-editor': 'besuch', grosseltern: 'besuch', nachbarn: 'besuch',
    basteln: 'bild', album: 'bild', miteinander: 'herz', freunde: 'herz', wachsen: 'baby', kleinkind: 'spiel',
    spielplatz: 'spiel', kita: 'spiel', baumhaus: 'spiel', wasserspass: 'spiel', planschbecken: 'spiel',
    strand: 'ausflug', stadt: 'ausflug', fahrzeuge: 'ausflug', berufe: 'heim', ausbau: 'heim', einrichten: 'heim',
    wetter: 'schnee', schnupfen: 'gesund',
  };
  const KERN_ICONS = { hunger: 1, energy: 1, fun: 1, hygiene: 1, heart: 1, note: 1, star: 1, flower: 1 };
  const SPIELPOSEN = { play: 1, ride: 1, swing: 1, dig: 1, dance: 1 };
  const TEMPO = { aufgeregt: 1.25, verspielt: 1.1, muede: 0.85, gelangweilt: 0.9 };

  // Farben (einmal gemischt, nie pro Bild)
  const PINK = C.pink, PINK_L = U.mix(C.pink, C.white, 0.4), PINK_D = U.mix(C.pink, C.ink, 0.3);
  const SKIN = '#f6d0b1', MUND = '#a3443f';
  const BILD_BG = [U.mix(C.yellow, C.white, 0.6), U.mix(C.blue, C.white, 0.6), U.mix(C.pink, C.white, 0.6),
    U.mix(C.purple, C.white, 0.65), U.mix(C.green, C.white, 0.6)];
  // Gesicht im Gefühlebild → Gefühl, das es beim Anschauen weitergibt
  const BILD_GEF = ['gluecklich', 'inspiriert', 'verlegen', 'muede', 'stolz'];
  const BILD_TON = [S_UP, S_IDEA, S_SHY, 'yawn', S_UP];
  const KONF = [C.pink, C.blue, C.yellow, C.green, C.purple];
  // Arme: 0 unten, 1 hoch, 2 vor dem Bauch, 3 zur Seite (Kern, 41-figuren.js)
  const ARME_HOCH = [1, 1], ARME_UNTEN = [0, 0], ARME_L = [1, 0], ARME_R = [0, 1], ARME_BAUCH = [2, 2];
  const UMARM = [[3, 0], [0, 3]];  // wie die Kern-Pose hug: der Arm zur anderen Figur hin
  const DUNKLER = {};           // Hemdfarbe → etwas dunkler (verschränkte Arme), wächst nur einmal je Farbe

  // ---------------------------------------------------------------------------
  // HD-Bilder (Frame-Namen nach plan/04 §2.3, einmal gebaut: kein Zusammensetzen von Namen beim Zeichnen)
  const SP_KISSEN = T_KISSEN, SP_KISSEN_DRUCK = T_KISSEN + '.gedrueckt';
  const SP_BILD = BILD_GEF.map((n) => T_BILD + '.' + n), SP_FUNKELN = T_BILD + '.funkeln';
  // Konfetti: je Farbe aus KONF [liegend 2×1, stehend 1×2]; Blütenblatt [schmal, breit]
  const SP_KONF = KONF.map((_, i) => [0, 1].map((n) => 'p.' + P_KONF + '.v' + i + '.' + n));
  const SP_FUNKE = 'p.' + P_FUNKE, SP_IDEE = 'p.' + P_IDEE, SP_BLATT = ['p.' + P_BLATT + '.0', 'p.' + P_BLATT + '.1'];
  // Posen-Overlays je Kopfklasse (Hände vors Gesicht, 2 Bilder) bzw. Rumpfklasse (Hüfte, verschränkt)
  const KLASSEN_K = ['k8', 'k9', 'k10'], KLASSEN_B = ['b6x4', 'b7x5', 'b8x7', 'b8x8'];
  const SP_HVG = {}, SP_HVG_GRUPPE = {}, SP_HUEFTE = {}, SP_VERSCHR = {};
  for (const k of KLASSEN_K) {
    SP_HVG_GRUPPE[k] = 'pose.' + PO_KICHERN + '.over.' + k;
    SP_HVG[k] = [SP_HVG_GRUPPE[k] + '.0', SP_HVG_GRUPPE[k] + '.1'];
  }
  for (const b of KLASSEN_B) { SP_HUEFTE[b] = 'pose.' + PO_STOLZ + '.over.' + b; SP_VERSCHR[b] = 'pose.' + PO_SCHMOLLEN + '.over.' + b; }
  // Schlüsselrampen der Overlays (wie FIG_KEY in 41-figuren.js bzw. KEY in art-src/gefuehle.mjs)
  const KEY_SKIN = ['#a8604f', '#e3a98d', '#f6d0b1', '#fde3cc', '#fff4e8'];
  const KEY_HEMD = ['#652f6e', '#a13ea7', '#c040b8', '#d67ec0', '#ecc2e1'];
  const OPT_BILD = { flip: false, anchor: null, pal: null, alpha: null };
  const PALS = new Map();       // Gruppe|Haut|Hemd → Umfärbe-Schlüssel (PS.Sprites.recolor), höchstens 64

  /** Frame zeichnen, wenn er dekodiert ist (x, y = Anker, logisch); false = nicht da, dann zeichnet der Code. */
  function hdBild(name, x, y, flip, anchor, pal) {
    const Sp = PS.Sprites;
    if (!name || !Sp || !Sp.drawable(name)) return false;
    OPT_BILD.flip = !!flip; OPT_BILD.anchor = anchor || null; OPT_BILD.pal = pal || null;
    return Sp.draw(PS.Art.g(), name, x, y, OPT_BILD);
  }
  // Umfärbe-Schlüssel eines Overlays: mit dem Satz der Figur (F.pal aus 41-figuren.js, hd/figuren), sonst Rampen
  // aus Haut und Hemd (PS.Sprites.ramp). Einmal je Figurenfarbe gebaut.
  function overlayPal(group, F) {
    const Sp = PS.Sprites;
    if (!Sp || typeof Sp.recolor !== 'function') return null;
    const satz = F.pal && F.pal.map && typeof F.pal.sig === 'string' ? F.pal : null;
    const look = F.look || {}, out = F.out || {};
    const sig = group + '|' + (satz ? satz.sig : look.skin + '|' + out.shirt);
    let key = PALS.get(sig);
    if (key !== undefined) return key;
    let map = satz ? satz.map : null;
    if (!map) {
      map = {};
      const haut = Sp.ramp(look.skin), hemd = Sp.ramp(out.shirt);
      if (haut) Sp.rampMap(KEY_SKIN, haut, map);
      if (hemd) Sp.rampMap(KEY_HEMD, hemd, map);
    }
    key = Sp.recolor(group, map);
    if (PALS.size >= 64) PALS.clear();
    PALS.set(sig, key == null ? null : key);
    return key;
  }
  const kopfKlasse = (F) => F.k || 'k' + F.hw;
  const rumpfKlasse = (F) => F.b || 'b' + F.bw + 'x' + F.bh;

  // ---------------------------------------------------------------------------
  // Helfer
  const jetzt = (S) => PS.Sim.gameNow(S);
  const isNum = (n) => typeof n === 'number' && isFinite(n);
  const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);   // nie 'constructor' & Co.
  function ganz(v, a, b, d) { const n = Number(v); return isFinite(n) ? U.clamp(Math.round(n), a, b) : d; }
  function zahl(v, a, b, d) { const n = Number(v); return v != null && v !== '' && isFinite(n) ? U.clamp(n, a, b) : d; }

  function normal(art) {
    if (typeof art !== 'string') return null;
    const k = art.toLowerCase();
    if (own(GEF, k)) return k;
    return own(ALIAS, k) ? ALIAS[k] : null;
  }
  function figur(S, x) {
    if (typeof x === 'string') return (S && PS.Sim.findChar(S, x)) || null;
    return x && typeof x === 'object' && x.needs ? x : null;
  }
  const typOf = (o) => (o && own(PS.R.types, o.type) ? PS.R.types[o.type] : null);
  const hatTag = (t, tag) => !!(t && Array.isArray(t.tags) && t.tags.indexOf(tag) >= 0);
  function skillVon(t, s) {
    const k = t && t.skill;
    return k === s || (Array.isArray(k) && k.indexOf(s) >= 0) || hatTag(t, 'skill:' + s);
  }
  const poseVon = (t) => (t && t.use && t.use.pose) || '';
  function adsVon(t, need) {
    const u = t && t.use;
    if (!u) return 0;
    if (u.ads && isNum(u.ads[need])) return u.ads[need];
    return u.need === need ? u.rate || 1 : 0;
  }
  const istBett = (t) => hatTag(t, 'bett') || poseVon(t) === 'lie' || !!(t && t.use && t.use.dur === 0 && adsVon(t, 'energy') > 0);
  const ortVon = (c) => PS.Sim.locOf(c);
  const gleicherOrt = (a, b) => ortVon(a) === ortVon(b);
  const hoehe = (c) => PS.Sim.metricsOf(c).h;
  function tonhoehe(c) {
    const p = c && c.voice && isNum(c.voice.pitch) ? c.voice.pitch / 220 : 1;
    return U.clamp(p, 0.75, 1.6);
  }
  const schlaeft = (c) => PS.Sim.isSleeping(c);
  // Figur kann gerade jemanden umarmen oder angesprochen werden
  const ansprechbar = (b) => b.mode === 'idle' || b.mode === 'walk';
  function minNeed(c) {
    let m = 100;
    for (const k in c.needs) if (isNum(c.needs[k]) && c.needs[k] < m) m = c.needs[k];
    return m;
  }

  // ---------------------------------------------------------------------------
  // Anlässe je Figur
  function daten(S, c) {
    const ext = c.ext || (c.ext = {});
    let d = ext[ID];
    if (!d || typeof d !== 'object' || !Array.isArray(d.a)) d = ext[ID] = { a: [], z: jetzt(S), ruhe: 0 };
    return d;
  }
  const lesen = (c) => {
    const d = c && c.ext && c.ext[ID];
    return d && Array.isArray(d.a) ? d : null;
  };
  const gueltig = (e) => !!e && typeof e === 'object' && own(GEF, e.art) && isNum(e.bis);

  // Abgelaufene oder kaputte Einträge entfernen (an Ort und Stelle)
  function aufraeumen(d, now) {
    let j = 0;
    for (let i = 0; i < d.a.length; i++) {
      const e = d.a[i];
      if (gueltig(e) && e.bis > now) d.a[j++] = e;
    }
    d.a.length = j;
  }

  /** Stärkster gültiger Anlass (Gleichstand: der neueste) oder null. Ändert nichts. */
  function sieger(S, c) {
    const d = lesen(c);
    if (!d || !d.a.length) return null;
    const now = jetzt(S);
    let best = null;
    for (let i = 0; i < d.a.length; i++) {
      const e = d.a[i];
      if (!gueltig(e) || !(e.bis > now)) continue;
      if (!best || e.staerke > best.staerke || (e.staerke === best.staerke && (e.t || 0) >= (best.t || 0))) best = e;
    }
    return best;
  }
  function siegerArt(S, c) {
    const e = sieger(S, c);
    return e ? e.art : null;
  }
  function hat(d, art, now, rest) {
    if (!d) return false;
    for (let i = 0; i < d.a.length; i++) if (d.a[i].art === art && d.a[i].bis - now > rest) return true;
    return false;
  }

  function grundIcon(g) {
    if (typeof g !== 'string' || !g || g.length > 40) return '';
    if (own(GRUND, g)) return GRUND[g];
    if (own(KERN_ICONS, g) || own(PS.R.icons, g)) return g;     // ein Symbolname direkt
    return '';
  }

  function zaehlen(S, art) {
    const pd = S.ext && S.ext[ID];
    if (pd && pd.zaehler && typeof pd.zaehler === 'object') pd.zaehler[art] = (pd.zaehler[art] || 0) + 1;
  }

  /**
   * Anlass melden (auch Dienst PS.Feelings.cause).
   * @param {object|string} c  Figur oder ihre id
   * @param {string} art  eines der elf Gefühle (ARTEN)
   * @param {{staerke?: number, dauer?: number, quelle?: string, grund?: string, leise?: boolean}} [opts]
   *   staerke 1–3, dauer in Spielsekunden, grund: Schlüssel aus GRUND oder Symbolname, quelle: Pack-Id,
   *   leise: nur Bild, kein Ton (wenn der Auslöser selbst schon klingt, höchstens 3 Töne je Antippen)
   * @returns {boolean} angenommen
   */
  function anlass(S, c, art, opts) {
    c = figur(S, c);
    art = normal(art);
    if (!S || !c || !art) return false;
    opts = opts || {};
    const g = GEF[art];
    if (g.schwer && PS.Settings.get(ID, 'schwierige') === false) return false;
    const now = jetzt(S);
    const st = ganz(opts.staerke, 1, 3, 1);
    const dauer = zahl(opts.dauer, 2, g.schwer ? MAX_SCHWER : MAX_DAUER, g.dauer);
    const grund = grundIcon(opts.grund) || (own(QUELLE, opts.quelle) ? grundIcon(QUELLE[opts.quelle]) : '');
    const d = daten(S, c);
    aufraeumen(d, now);
    const vorher = siegerArt(S, c);
    // Ein positiver Anlass ab Stärke 2 vertreibt die schwierigen Gefühle sofort
    if (g.gut && st >= 2) {
      let j = 0;
      for (let i = 0; i < d.a.length; i++) if (!GEF[d.a[i].art].schwer) d.a[j++] = d.a[i];
      d.a.length = j;
    }
    let e = null;
    for (let i = 0; i < d.a.length; i++) if (d.a[i].art === art) e = d.a[i];
    if (e) {
      e.staerke = Math.max(e.staerke, st);
      e.bis = Math.max(e.bis, now + dauer);
      if (g.schwer) e.bis = Math.min(e.bis, e.t + MAX_SCHWER);   // insgesamt höchstens 60 s
      else e.t = now;
      if (grund) e.g = grund;
    } else {
      e = { art, staerke: st, bis: now + dauer, t: now, g: grund };
      d.a.push(e);
      if (d.a.length > MAX_ANLAESSE) {
        // der schwächste, bald endende fällt weg
        let w = 0;
        for (let i = 1; i < d.a.length; i++) {
          const x = d.a[i], y = d.a[w];
          if (x.staerke < y.staerke || (x.staerke === y.staerke && x.bis < y.bis)) w = i;
        }
        d.a.splice(w, 1);
      }
    }
    if (g.gut) d.z = now;
    zaehlen(S, art);
    const nach = siegerArt(S, c);
    c._gefW = nach;
    PS.emit(ID + ':anlass', { S, c, art, staerke: st, grund: e.g || '' });
    if (nach !== vorher) PS.emit(ID + ':wechsel', { S, c, from: vorher, to: nach });
    if (nach === art && (nach !== vorher || st >= 2)) rueckmeldung(S, c, art, st, !!opts.leise);
    return true;
  }

  // Sichtbar und hörbar machen, dass ein Gefühl kommt (nie öfter als alle 1,2 s je Figur)
  function rueckmeldung(S, c, art, st, leise) {
    const t = S.time || 0;
    if (isNum(c._gefFx) && t >= c._gefFx && t - c._gefFx < 1.2) return;
    c._gefFx = t;
    const loc = ortVon(c), x = Math.round(c.x), y = Math.round(c.y) - hoehe(c) - 4, pitch = tonhoehe(c);
    const Sim = PS.Sim;
    if (leise) {                                       // nur Bild: Herzen, Sterne, Funken, Konfetti
      const k = art === 'gluecklich' ? 'heart' : art === 'verspielt' ? 'star' : art === 'stolz' ? P_FUNKE
        : art === 'inspiriert' ? P_IDEE : art === 'aufgeregt' ? P_KONF : null;
      if (k) Sim.puff(S, loc, k, x, y, k === P_KONF ? 5 : 2, { vy: -24, g: k === P_KONF ? 60 : 0, spread: 6, life: 1.2 });
      return;
    }
    switch (art) {
      case 'gluecklich':
        Sim.puff(S, loc, 'heart', x, y, Math.min(3, st), { vy: -16, spread: 5 });
        if (st >= 2) { Sim.sfx(S_UP, { at: c, pitch }); Sim.say(c, 'happy', 2); }
        break;
      case 'verspielt':
        Sim.puff(S, loc, 'star', x, y, 2, { vy: -18, spread: 6 });
        if (st >= 2) Sim.say(c, 'excited', 2);
        break;
      case 'stolz':
        Sim.puff(S, loc, P_FUNKE, x, y, 4, { vy: -14, spread: 7, life: 1.2 });
        Sim.sfx(S_UP, { at: c, pitch: pitch * 1.12 });
        break;
      case 'inspiriert':
        Sim.puff(S, loc, P_IDEE, x, y - 2, 4, { vy: -20, spread: 4, life: 1.1 });
        Sim.sfx(S_IDEA, { at: c, pitch });
        break;
      case 'aufgeregt':
        Sim.puff(S, loc, P_KONF, x, y, 6, { vy: -36, g: 70, spread: 6, life: 1.3 });
        Sim.sfx(S_WOW, { at: c, pitch });
        Sim.say(c, 'excited', 2);
        break;
      case 'muede':
        Sim.sfx('yawn', { at: c, pitch: pitch * 0.9, volume: 0.6 });
        break;
      case 'traurig':
        Sim.puff(S, loc, P_BLATT, x + 2, y + 2, 2, { vy: -6, vx: 4, g: 22, life: 2, floor: Math.round(c.y) });
        Sim.sfx(S_SIGH, { at: c, pitch, volume: 0.7 });
        break;
      case 'grummelig':
        Sim.sfx(S_POUT, { at: c, pitch });       // ein „hmpf“, keine Wolke, kein Schimpfen
        break;
      case 'verlegen':
        Sim.puff(S, loc, 'sparkle', x, y + 6, 3, { spread: 5, color: C.cheek, life: 0.9 });
        Sim.sfx(S_SHY, { at: c, pitch });
        break;
      default:
        break;   // zufrieden, gelangweilt: das Gesicht reicht
    }
  }

  function aktuell(S, c) {
    c = figur(S, c);
    const e = c ? sieger(S, c) : null;
    if (!e) return null;
    return { art: e.art, icon: ID + ':' + GEF[e.art].icon, staerke: e.staerke, grund: e.g || '', bis: e.bis };
  }
  function liste(S, c) {
    c = figur(S, c);
    const d = c ? lesen(c) : null, now = jetzt(S), out = [];
    if (d) for (const e of d.a) if (gueltig(e) && e.bis > now) out.push({ art: e.art, staerke: e.staerke, bis: e.bis, grund: e.g || '' });
    return out;
  }
  function beruhigen(S, c) {
    const list = c ? [figur(S, c)] : S.chars;
    for (const x of list) {
      const d = x && lesen(x);
      if (!d) continue;
      d.a.length = 0;
      d.ruhe = jetzt(S) + RUHE;
      x._gefW = null;
    }
  }

  // Spielstand: Anlässe einer Figur säubern (loaded, auch für die Ablage). Liefert null bei Unsinn. Gültige Werte
  // bleiben unverändert, auch abgelaufene Anlässe (die Ablage räumt nicht auf).
  // Der Spielstand rundet gameTime auf 3 Stellen (bis zu 0,0005 s früher), die Zeitpunkte hier nicht. Jede Grenze
  // relativ zu now lässt deshalb 0,001 s Spielraum (sonst kappt das Laden Werte von eben: t, z, bis = now + 180,
  // ruhe = now + 150), und was darüber liegt, wird genau auf die Grenze gekappt (bleibt beim nächsten Laden gleich).
  const SPIEL = 0.001;
  function hoechstens(v, grenze, d) {
    const n = zahl(v, -1e12, 1e12, d);
    return n > grenze + SPIEL ? grenze : n;
  }
  function saeubern(raw, now) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const out = { a: [], z: hoechstens(raw.z, now, now), ruhe: hoechstens(raw.ruhe, now + RUHE, 0) };
    const a = Array.isArray(raw.a) ? raw.a : [];
    for (let i = 0; i < a.length && out.a.length < MAX_ANLAESSE; i++) {
      const e = a[i];
      if (!e || typeof e !== 'object') continue;
      const art = normal(e.art);
      if (!art) continue;
      const max = GEF[art].schwer ? MAX_SCHWER : MAX_DAUER;
      const bis = hoechstens(e.bis, now + max, NaN);
      if (!isNum(bis)) continue;                 // abgelaufene bleiben (Spielstand hin und zurück gleich), tickSlow räumt
      const t = Math.max(hoechstens(e.t, now, now), bis - max - SPIEL);   // nicht vor bis − max; (t + max) − max ≠ t
      out.a.push({ art, staerke: ganz(e.staerke, 1, 3, 1), bis, t, g: typeof e.g === 'string' && e.g.length <= 40 ? e.g : '' });
    }
    return out;
  }

  // ---------------------------------------------------------------------------
  // Gefühle, die von selbst entstehen (tickSlow, 1 Hz): müde, selten traurig oder gelangweilt
  function vonSelbst(S, c, now) {
    if (!c.needs || c.mode === 'held' || c.mode === 'travel') return;
    let d = lesen(c);
    const schlaf = schlaeft(c);
    if (isNum(c.needs.energy) && c.needs.energy < 25 && !schlaf && !hat(d, 'muede', now, 5)) {
      anlass(S, c, 'muede', { staerke: 1, dauer: 20, grund: 'energy' });
      d = lesen(c);
    }
    if (schlaf || (d && d.ruhe > now) || PS.Settings.get(ID, 'schwierige') === false) return;
    const tief = minNeed(c);
    if (tief < 12) {
      let welches = 'hunger';
      for (const k in c.needs) if (c.needs[k] === tief) welches = k;
      if (anlass(S, c, 'traurig', { staerke: 1, dauer: 20, grund: welches })) daten(S, c).ruhe = now + RUHE;
      return;
    }
    if (d && now - d.z > 240 && isNum(c.needs.fun) && c.needs.fun < 55 && c.mode === 'idle' && U.chance(0.06)) {
      if (anlass(S, c, 'gelangweilt', { staerke: 1, dauer: 30, grund: 'langweile' })) d.ruhe = now + RUHE;
    }
  }

  // Ein schwieriges Gefühl, das andere auslösen (Besuch geht): nur außerhalb der Ruhezeit
  function selten(S, c, art, opts) {
    const d = lesen(c), now = jetzt(S);
    if (d && d.ruhe > now) return false;
    if (!anlass(S, c, art, opts)) return false;
    daten(S, c).ruhe = now + RUHE;
    return true;
  }

  // Alle anderen Figuren am Ort von c
  function amOrt(S, c, fn) {
    for (const b of S.chars) if (b !== c && b.needs && gleicherOrt(b, c)) fn(b);
  }

  // ---------------------------------------------------------------------------
  // Wirkung auf den eigenen Willen (Filter actionScore): Faktor je Gefühl wie in plan/01 Block 3
  function ziel(S, e) {
    const tg = e.target != null ? e.target : e.plan ? e.plan.target : e.o;
    if (!tg) return null;
    if (typeof tg === 'object') return tg.type ? tg : null;
    return (typeof tg === 'string' && PS.Sim.findObj(S, tg)) || null;
  }
  function faktor(S, art, e) {
    const id = typeof e.action === 'string' ? e.action : (e.action && e.action.id) || '';
    const o = ziel(S, e), t = typOf(o);
    switch (art) {
      case 'gluecklich': return 1.1;                                   // alles etwas lieber
      case 'verspielt': return t && (hatTag(t, 'spielzeug') || own(SPIELPOSEN, poseVon(t))) ? 1.5 : 1;
      case 'inspiriert':
        return t && (skillVon(t, 'malen') || skillVon(t, 'musik') || skillVon(t, 'basteln') || hatTag(t, 'musik') ||
          hatTag(t, 'buecher') || poseVon(t) === 'paint') ? 1.5 : 1;
      case 'muede': return id === 'kern:schlafen' || (t && (istBett(t) || hatTag(t, 'sofa'))) ? 1.5 : 1;
      case 'gelangweilt': return o && !(o._gefZ > jetzt(S) - 300) ? 1.5 : 1;   // lange nicht benutzt
      case 'traurig': return id === 'kern:umarmen' ? 2 : id === 'kern:plaudern' || id === A_TROST || (o && o.type === T_KISSEN) ? 1.5 : 1;
      case 'grummelig':
        return id === 'kern:umarmen' || (t && (hatTag(t, 'kuchen') || hatTag(t, 'suess'))) || (o && o.type === T_KISSEN) ? 2 : 1;
      case 'stolz': return id === 'kern:plaudern' || id === A_ANGEBEN ? 1.5 : 1;
      default: return 1;
    }
  }
  const wirkt = () => PS.Settings.get(ID, 'wirkung') !== false;

  // ---------------------------------------------------------------------------
  // Eigene Aktionen
  // Nächste andere Figur am selben Ort, die pred erfüllt: { b, d } oder null
  function andere(S, c, ctx, pred) {
    const list = (ctx && ctx.chars) || S.chars;
    let best = null, bd = 1e9;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b === c || !b.needs || !gleicherOrt(b, c) || !ansprechbar(b)) continue;
      if (pred && !pred(b)) continue;
      const dd = Math.abs(b.x - c.x) + (b.level !== c.level ? 120 : 0);
      if (dd < bd) { bd = dd; best = b; }
    }
    return best ? { b: best, d: bd } : null;
  }
  const schwierig = (S, b) => { const a = siegerArt(S, b); return a === 'traurig' || a === 'grummelig'; };
  const nah = (c, b, r) => gleicherOrt(c, b) && c.level === b.level && Math.abs(c.x - b.x) <= r;
  function hingehen(S, c, b, action) {
    const x = Math.round(b.x + (c.x <= b.x ? -10 : 10));
    return PS.Sim.walkTo(S, c, { loc: ortVon(b), level: b.level, x }, { action, who: b.id });
  }
  function zugewandt(c, b) { c.dir = b.x >= c.x ? 1 : -1; }

  const actions = {
    [A_TROST]: {
      band: 'wunsch', cooldown: 45, stages: ['kind', 'teen', 'erwachsen', 'senior'],
      plan(S, c, ctx) {
        if (schwierig(S, c)) {                     // selbst traurig: sucht eine Umarmung
          const r = andere(S, c, ctx, null);
          return r ? { score: 60 / (1 + r.d / 200), target: r.b.id } : null;
        }
        const r = andere(S, c, ctx, (b) => schwierig(S, b));
        return r ? { score: 70 / (1 + r.d / 250), target: r.b.id } : null;
      },
      run(S, c, plan) {
        const b = PS.Sim.findChar(S, plan.target);
        return !!b && b !== c && hingehen(S, c, b, A_TROST);
      },
      arrive(S, c, goal) {
        const b = PS.Sim.findChar(S, goal.who);
        if (!b || !nah(c, b, 40)) return;
        zugewandt(c, b);
        PS.Sim.busy(S, c, { dur: 2.4, pose: PO_UMARMEN, action: A_TROST, data: { who: b.id } });
        if (b.mode === 'idle') {
          zugewandt(b, c);
          PS.Sim.busy(S, b, { dur: 2.4, pose: PO_UMARMEN, action: A_UMARMT, data: { who: c.id } });
        }
        PS.Sim.sfx(S_UP, { at: c, volume: 0.7 });
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        const b = PS.Sim.findChar(S, data && data.who);
        anlass(S, c, 'gluecklich', { staerke: 2, grund: 'umarmung' });
        if (b) {
          anlass(S, b, 'gluecklich', { staerke: 3, grund: 'umarmung', leise: true });
          PS.Life.bump(S, c, b, 2);
        }
      },
    },
    // Nur das Etikett der umarmten Figur (busy braucht eine Aktion); wird nie selbst gewählt
    [A_UMARMT]: {
      band: 'wunsch',
      plan() { return null; },
      run() { return false; },
    },
    [A_ANGEBEN]: {
      band: 'wunsch', cooldown: 60, stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
      plan(S, c, ctx) {
        if (siegerArt(S, c) !== 'stolz') return null;
        const r = andere(S, c, ctx, null);
        return r ? { score: 45 / (1 + r.d / 200), target: r.b.id } : null;
      },
      run(S, c, plan) {
        const b = PS.Sim.findChar(S, plan.target);
        return !!b && b !== c && hingehen(S, c, b, A_ANGEBEN);
      },
      arrive(S, c, goal) {
        const b = PS.Sim.findChar(S, goal.who);
        if (!b || !nah(c, b, 40)) return;
        zugewandt(c, b);
        if (b.mode === 'idle') zugewandt(b, c);
        PS.Sim.busy(S, c, { dur: 2.2, pose: PO_STOLZ, action: A_ANGEBEN, data: { who: b.id } });
        PS.Sim.say(c, 'excited', 3);
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        const b = PS.Sim.findChar(S, data && data.who);
        if (b) anlass(S, b, 'gluecklich', { staerke: 1, grund: 'stolz' });   // freut sich mit
        anlass(S, c, 'stolz', { staerke: 1, dauer: 20 });
      },
    },
    [A_SPRUNG]: {
      band: 'wunsch', cooldown: 40, stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
      plan(S, c) {
        const e = sieger(S, c);
        return e && (e.art === 'aufgeregt' || (e.art === 'gluecklich' && e.staerke >= 3)) ? { score: 40 } : null;
      },
      run(S, c) {
        const ok = PS.Sim.busy(S, c, { dur: 1.8, pose: PO_HUEPFEN, action: A_SPRUNG, data: {} });
        if (ok) PS.Sim.say(c, 'excited', 2);
        return ok;
      },
    },
    [A_KICHERN]: {
      band: 'wunsch', cooldown: 30, stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
      plan(S, c) { return siegerArt(S, c) === 'verlegen' ? { score: 50 } : null; },
      run(S, c) {
        const ok = PS.Sim.busy(S, c, { dur: 1.6, pose: PO_KICHERN, action: A_KICHERN, data: {} });
        if (ok) PS.Sim.sfx(S_SHY, { at: c, pitch: tonhoehe(c) });
        return ok;
      },
    },
    [A_SCHMOLLEN]: {
      band: 'wunsch', cooldown: 45, stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
      plan(S, c) { return siegerArt(S, c) === 'grummelig' ? { score: 30 } : null; },
      run(S, c) { return PS.Sim.busy(S, c, { dur: 3, pose: PO_SCHMOLLEN, action: A_SCHMOLLEN, data: {} }); },
    },
  };

  // ---------------------------------------------------------------------------
  // Ereignisse → Anlässe
  function nachBenutzen(e) {
    const S = e.S, c = figur(S, e.c), o = e.o;
    if (!c || !o) return;
    o._gefZ = jetzt(S);                                   // für „gelangweilt: lange nicht benutzt“
    if (typeof o.type === 'string' && o.type.indexOf(ID + ':') === 0) return;   // eigene Dinge: use.end
    const t = typOf(o);
    if (!t || !t.use) return;
    const pose = poseVon(t);
    if (e.interrupted) {
      if (istBett(t)) anlass(S, c, 'grummelig', { staerke: 1, dauer: 12, grund: 'geweckt' });   // aufgeweckt
      return;
    }
    if (istBett(t)) anlass(S, c, 'zufrieden', { staerke: 1, grund: 'schlaf' });
    else if (hatTag(t, 'kuchen') || hatTag(t, 'suess')) anlass(S, c, 'gluecklich', { staerke: 2, grund: 'kuchen' });
    else if (skillVon(t, 'malen') || skillVon(t, 'basteln') || pose === 'paint') anlass(S, c, 'inspiriert', { staerke: 2, grund: 'bild' });
    else if (skillVon(t, 'musik') || hatTag(t, 'musik')) anlass(S, c, 'inspiriert', { staerke: 2, grund: 'musik' });
    else if (hatTag(t, 'buecher') || pose === 'read') anlass(S, c, 'inspiriert', { staerke: 1, grund: 'buch' });
    else if (hatTag(t, 'spielzeug') || own(SPIELPOSEN, pose)) anlass(S, c, 'verspielt', { staerke: 2, grund: 'spiel' });
    else if (hatTag(t, 'essen') || pose === 'eat' || pose === 'sit_eat' || pose === 'cook' || adsVon(t, 'hunger') > 0) {
      anlass(S, c, 'zufrieden', { staerke: 1, grund: 'essen' });
    } else if (hatTag(t, 'bad') || hatTag(t, 'waschen') || pose === 'bath' || pose === 'wash' || adsVon(t, 'hygiene') > 0) {
      anlass(S, c, 'zufrieden', { staerke: 1, grund: 'bad' });
    } else if (hatTag(t, 'sofa') || hatTag(t, 'sitzen')) anlass(S, c, 'zufrieden', { staerke: 1, grund: 'sofa' });
    else anlass(S, c, 'zufrieden', { staerke: 1 });
  }

  const KINDER = { kleinkind: 1, kind: 1, teen: 1 };
  const istKind = (c) => own(KINDER, PS.Life.stage(c));

  const on = {
    objectUseEnd: nachBenutzen,
    chatEnd(e) {
      const a = figur(e.S, e.a), b = figur(e.S, e.b);
      if (a) anlass(e.S, a, 'gluecklich', { staerke: 1, grund: 'plaudern' });
      if (b) anlass(e.S, b, 'gluecklich', { staerke: 1, grund: 'plaudern' });
    },
    charPickedUp(e) {
      const c = figur(e.S, e.c);
      if (c) anlass(e.S, c, 'aufgeregt', { staerke: 2, dauer: 12, grund: 'hoch', leise: true });   // Kern quiekt schon
    },
    // Dreimal schnell auf dieselbe Figur tippen = kitzeln → verlegen (Kichern, rote Bäckchen)
    charSelected(e) {
      const S = e.S, c = figur(S, e.c);
      if (!c) return;
      const t = S.time || 0;
      if (!isNum(c._gefTippT) || t < c._gefTippT || t - c._gefTippT > 1.2) c._gefTipp = 0;
      c._gefTipp = (c._gefTipp || 0) + 1;
      c._gefTippT = t;
      if (c._gefTipp >= 3) {
        c._gefTipp = 0;
        anlass(S, c, 'verlegen', { staerke: 2, dauer: 10, grund: 'kitzeln' });
      }
    },
    relChanged(e) {
      const S = e.S, a = figur(S, e.a), b = figur(S, e.b), f = Number(e.f), p = Number(e.prev);
      if (!(f > p)) return;
      const st = Math.floor(f / 20) > Math.floor(p / 20) ? 3 : 2;      // ein Herz dazu: ganz glücklich
      if (a) anlass(S, a, 'gluecklich', { staerke: st, grund: 'herz' });
      if (b) anlass(S, b, 'gluecklich', { staerke: st, grund: 'herz', leise: true });   // ein Ton für beide reicht
    },
    itemGiven(e) {
      const S = e.S, to = figur(S, e.to || e.c), by = figur(S, e.by);
      if (to) anlass(S, to, 'gluecklich', { staerke: 2, grund: 'geschenk' });
      if (by && by !== to) anlass(S, by, 'gluecklich', { staerke: 1, grund: 'geschenk' });
    },
    itemUsed(e) {
      const c = figur(e.S, e.c);
      if (!c) return;
      const it = PS.R.items && PS.R.items[e.item];
      const satt = it && it.use && it.use.ads && it.use.ads.hunger > 0;
      anlass(e.S, c, 'zufrieden', { staerke: 1, grund: satt ? 'essen' : '' });
    },
    petPetted(e) {
      const c = figur(e.S, e.c);
      if (c) anlass(e.S, c, 'gluecklich', { staerke: 2, grund: 'tier' });
    },
    petDropped(e) {
      const c = figur(e.S, e.onChar);
      if (c) anlass(e.S, c, 'gluecklich', { staerke: 1, grund: 'tier' });
    },
    charSpawned(e) {
      const S = e.S, c = figur(S, e.c);
      if (!c) return;
      if (e.reason === 'besuch' || e.reason === 'editor') {
        anlass(S, c, 'aufgeregt', { staerke: 1, grund: 'besuch' });
        amOrt(S, c, (b) => anlass(S, b, 'aufgeregt', { staerke: 2, grund: 'besuch', leise: true }));
      } else if (e.reason === 'geburt') {
        amOrt(S, c, (b) => anlass(S, b, 'gluecklich', { staerke: 3, grund: 'baby', leise: true }));
      } else if (e.reason === 'zurueck') {
        anlass(S, c, 'gluecklich', { staerke: 2, grund: 'heim' });
      }
    },
    // Zurück von Arbeit oder Reise (die Figur selbst: charSpawned 'zurueck'); die anderen freuen sich leise mit
    charReturned(e) {
      const S = e.S, c = figur(S, e.c);
      if (c) amOrt(S, c, (b) => anlass(S, b, 'gluecklich', { staerke: 1, grund: 'heim', leise: true }));
    },
    // Besuch geht: kurz traurig, selten (Ruhezeit), keine Trennungsschmerzen bei Arbeit und Kita
    charRemoved(e) {
      const S = e.S, c = e.c;
      if (!c || (e.reason !== 'besuch-ende' && e.reason !== 'heimweg')) return;
      amOrt(S, c, (b) => selten(S, b, 'traurig', { staerke: 1, dauer: 15, grund: 'tschuess' }));
    },
    conditionEnd(e) {
      const c = figur(e.S, e.c);
      if (c && e.reason === 'geheilt') anlass(e.S, c, 'gluecklich', { staerke: 2, grund: 'gesund' });
    },
    locationEnter(e) {
      const S = e.S, c = figur(S, e.e);
      if (!c || !e.to) return;
      const home = PS.Life.homeOf(c);                     // null: Gast, nirgends daheim
      const daheim = home != null && PS.Life.groupOf(e.to) === PS.Life.groupOf(home);
      if (!daheim) anlass(S, c, 'aufgeregt', { staerke: 2, dauer: 20, grund: 'ausflug' });
      else if (e.from) anlass(S, c, 'zufrieden', { staerke: 1, grund: 'heim' });
    },
    weatherChange(e) {
      const S = e.S;
      if (e.weather !== 'schnee' && e.weather !== 'regen') return;
      for (const c of S.chars) {
        if (!c.needs || !istKind(c)) continue;
        if (e.weather === 'schnee') anlass(S, c, 'aufgeregt', { staerke: 2, grund: 'schnee', leise: true });
        else anlass(S, c, 'verspielt', { staerke: 1, grund: 'pfuetze', leise: true });
      }
    },
    needFull(e) {
      const c = figur(e.S, e.c);
      if (c && typeof e.need === 'string') anlass(e.S, c, 'zufrieden', { staerke: 1, grund: e.need });
    },
    // Neuer Morgen: schwierige Gefühle und Müdigkeit sind weg
    dayStart(e) {
      for (const c of e.S.chars) {
        const d = lesen(c);
        if (!d) continue;
        let j = 0;
        for (let i = 0; i < d.a.length; i++) {
          const x = d.a[i];
          if (gueltig(x) && !GEF[x.art].schwer && x.art !== 'muede') d.a[j++] = x;
        }
        d.a.length = j;
      }
    },
  };

  // ---------------------------------------------------------------------------
  // Gesichter (03 §2.6): Augen, Wangen und Mund im Kopf (hx, hy, hw, hh). Keine Brauen, keine Tränen.
  // Gleiche Lage wie PS.Art.face im Kern: Augen auf halber Kopfhöhe in Laufrichtung, bei schmalen Köpfen (hw ≤ 8,
  // Baby und Kleinkind) weiter außen, Mund 2 darunter; Farben aus look (faceInk, cheek, mouthOpen).
  // Lage einmal je Aufruf in ein festes Objekt rechnen (keine neuen Objekte beim Zeichnen); zeichnet die Wangen.
  const G = { x1: 0, x2: 0, ey: 0, mx: 0, my: 0, ink: '', mo: '' };
  function geo(hx, hy, hw, hh, c, seit, ohneWangen) {
    const lk = c.look || {}, k = c.dir > 0 ? 1 : 0, n = hw <= 8, s = seit ? (k ? 1 : -1) : 0;
    G.x1 = hx + (n ? 1 : 2) + k + s; G.x2 = hx + hw - (n ? 3 : 4) + k + s;
    G.ey = hy + (hh >> 1); G.mx = hx + (hw >> 1) - 1 + k; G.my = G.ey + 2;
    G.ink = lk.faceInk || C.ink; G.mo = lk.mouthOpen || MUND;
    if (!ohneWangen) { const ch = lk.cheek || C.cheek; PS.Art.R(hx + 1, G.ey + 1, 1, 1, ch); PS.Art.R(hx + hw - 2, G.ey + 1, 1, 1, ch); }
    return G;
  }
  const faces = {
    // zufrieden: normale Augen, Lächeln
    [ID + ':laecheln'](hx, hy, hw, hh, c) {
      const R = PS.Art.R, g = geo(hx, hy, hw, hh, c), k = g.ink;
      R(g.x1, g.ey - 1, 1, 2, k); R(g.x2 + 1, g.ey - 1, 1, 2, k);
      R(g.mx, g.my, 1, 1, k); R(g.mx + 1, g.my + 1, 1, 1, k); R(g.mx + 2, g.my, 1, 1, k);
    },
    // stolz: Lachaugen und breites Lächeln
    [ID + ':proud'](hx, hy, hw, hh, c) {
      const R = PS.Art.R, g = geo(hx, hy, hw, hh, c), k = g.ink;
      R(g.x1, g.ey, 1, 1, k); R(g.x1 + 1, g.ey - 1, 1, 1, k); R(g.x2, g.ey - 1, 1, 1, k); R(g.x2 + 1, g.ey, 1, 1, k);
      R(g.mx - 1, g.my, 1, 1, k); R(g.mx, g.my + 1, 3, 1, k); R(g.mx + 3, g.my, 1, 1, k);
    },
    // inspiriert: große Augen mit Glanz, kleines o
    [ID + ':inspired'](hx, hy, hw, hh, c) {
      const R = PS.Art.R, g = geo(hx, hy, hw, hh, c);
      R(g.x1, g.ey - 1, 2, 2, g.ink); R(g.x2, g.ey - 1, 2, 2, g.ink);
      R(g.x1, g.ey - 1, 1, 1, C.white); R(g.x2, g.ey - 1, 1, 1, C.white);
      R(g.mx, g.my, 2, 2, g.mo);
    },
    // gelangweilt: beide Augen 1 px zur Seite, halb zu, Mund schief
    [ID + ':bored'](hx, hy, hw, hh, c) {
      const R = PS.Art.R, g = geo(hx, hy, hw, hh, c, true), k = g.ink;
      R(g.x1, g.ey, 1, 1, k); R(g.x2 + 1, g.ey, 1, 1, k);
      R(g.x1, g.ey - 1, 1, 1, C.inkSoft); R(g.x2 + 1, g.ey - 1, 1, 1, C.inkSoft);
      R(g.mx, g.my + 1, 1, 1, k); R(g.mx + 1, g.my, 1, 1, k);
    },
    // grummelig: Schmollmund vorn, die Backen daneben aufgeblasen, keine Brauen
    [ID + ':pout'](hx, hy, hw, hh, c) {
      const R = PS.Art.R, g = geo(hx, hy, hw, hh, c);
      R(g.x1, g.ey - 1, 1, 2, g.ink); R(g.x2 + 1, g.ey - 1, 1, 2, g.ink);
      R(g.mx, g.my, 2, 1, g.mo); R(g.mx - 1, g.my, 1, 1, C.cheek); R(g.mx + 2, g.my, 1, 1, C.cheek);
    },
    // verlegen: Augen tiefer und klein, Bäckchen 2×1 (statt der normalen Wangen), kleines Lächeln
    [ID + ':shy'](hx, hy, hw, hh, c) {
      const R = PS.Art.R, g = geo(hx, hy, hw, hh, c, false, true), ch = (c.look && c.look.cheek) || C.cheek;
      R(g.x1, g.ey + 1, 1, 1, g.ink); R(g.x2 + 1, g.ey + 1, 1, 1, g.ink);
      R(hx + 1, g.ey + 2, 2, 1, ch); R(hx + hw - 3, g.ey + 2, 2, 1, ch);
      R(g.mx, g.my + 1, 2, 1, g.ink);
    },
    // müde: halbe Augen, ab und zu ein Gähnen (aus c.anim, ohne Zufall)
    [ID + ':muede'](hx, hy, hw, hh, c) {
      const R = PS.Art.R, g = geo(hx, hy, hw, hh, c);
      R(g.x1, g.ey, 2, 1, g.ink); R(g.x2, g.ey, 2, 1, g.ink);
      if (isNum(c.anim) && Math.floor(c.anim * 0.5) % 5 === 0) R(g.mx, g.my, 2, 2, g.mo);
      else R(g.mx, g.my, 2, 1, g.ink);
    },
  };

  // ---------------------------------------------------------------------------
  // Posen der eigenen Aktionen und Dinge. Arme: [links, rechts] aus festen Listen (keine neuen Objekte).
  function herzchen(S, c) {
    PS.Sim.puff(S, ortVon(c), 'heart', Math.round(c.x), Math.round(c.y) - hoehe(c) - 4, 1, { vy: -14, spread: 4 });
  }
  function dunkler(col) {
    let d = DUNKLER[col];
    if (!d) d = DUNKLER[col] = /^#[0-9a-f]{6}$/i.test(col) ? U.mix(col, C.ink, 0.22) : C.inkSoft;
    return d;
  }

  const poses = {
    [PO_UMARMEN]: {
      face: 'happy', emote: false,
      arms(t, c) { return UMARM[c.dir > 0 ? 1 : 0]; },
      bob() { return 0; },
      fx: { every: 0.8, run(S, c) { herzchen(S, c); } },
    },
    [PO_HUEPFEN]: {
      face: 'wow',
      arms(t) { return Math.floor(t * 4) % 2 ? ARME_HOCH : ARME_L; },
      bob(t) { return -Math.round(Math.abs(Math.sin(t * 6)) * 3); },
      fx: { every: 0.6, run(S, c) {
        PS.Sim.puff(S, ortVon(c), P_KONF, Math.round(c.x), Math.round(c.y) - hoehe(c) - 2, 3, { vy: -30, g: 70, spread: 6, life: 1.1 });
        PS.Sim.sfx(S_HOP, { at: c, pitch: tonhoehe(c), volume: 0.6 });
      } },
    },
    // Hände vors Gesicht, kichern; alle 0,5 s gucken die Augen kurz durch
    [PO_KICHERN]: {
      face: ID + ':shy',
      arms() { return ARME_HOCH; },
      bob(t) { return Math.floor(t * 4) % 2 ? -1 : 0; },
      overlay(S, c, F) {
        const R = PS.Art.R, hw = F.hw, hh = F.hh, k = F.dir > 0 ? 1 : 0;
        const hx = F.x - (hw >> 1), ey = F.headTop + (hh >> 1), dy = Math.floor(F.t * 2) % 2;
        // HD: Bild (hw+2)×(hh+2) ab der Kopfecke mit Umriss, nach links gespiegelt im eigenen Rechteck
        const kl = kopfKlasse(F), list = own(SP_HVG, kl) ? SP_HVG[kl] : null;
        if (list && hdBild(list[Math.floor(F.t * 2) & 1], hx - 1, F.headTop - 1, F.dir < 0, 'oben', overlayPal(SP_HVG_GRUPPE[kl], F))) return;
        const skin = F.look.skin;
        R(hx + 1 + k, ey - 1 + dy, 3, 2, skin); R(hx + hw - 4 + k, ey - 1 + dy, 3, 2, skin);
        R(hx + 1 + k, ey + 1 + dy, 3, 1, C.ink); R(hx + hw - 4 + k, ey + 1 + dy, 3, 1, C.ink);
      },
    },
    // Hände in die Hüften: Ellbogen stehen seitlich ab
    [PO_STOLZ]: {
      face: ID + ':proud',
      arms() { return ARME_UNTEN; },
      bob() { return 0; },
      overlay(S, c, F) {
        // HD: Pivot = linke obere Rumpfecke (Ellbogen ragen 5 px seitlich hinaus); symmetrisch, nie gespiegelt
        const bk = rumpfKlasse(F), hn = own(SP_HUEFTE, bk) ? SP_HUEFTE[bk] : null;
        if (hn && hdBild(hn, F.bx, F.bodyTop, false, null, overlayPal(hn, F))) return;
        const R = PS.Art.R, shirt = F.out.shirt, skin = F.look.skin, top = F.bodyTop, bh = F.bh;
        R(F.bx - 4, top + 1, 2, 3, C.ink); R(F.bx - 3, top + 2, 1, 1, shirt);
        R(F.bx + F.bw + 2, top + 1, 2, 3, C.ink); R(F.bx + F.bw + 2, top + 2, 1, 1, shirt);
        R(F.bx - 1, top + bh - 3, 1, 2, skin); R(F.bx + F.bw, top + bh - 3, 1, 2, skin);
      },
      fx: { every: 0.9, run(S, c) {
        PS.Sim.puff(S, ortVon(c), P_FUNKE, Math.round(c.x), Math.round(c.y) - hoehe(c) - 4, 2, { vy: -12, spread: 8, life: 1 });
      } },
    },
    // Arme verschränkt (grummelig): Unterarme vor dem Bauch (Arm 2 des Kerns) überkreuzt, je eine Hand schaut vor
    [PO_SCHMOLLEN]: {
      face: ID + ':pout',
      arms() { return ARME_BAUCH; },
      bob() { return 0; },
      overlay(S, c, F) {
        // HD: Pivot = linke obere Rumpfecke; wie bisher unabhängig von der Blickrichtung
        const bk = rumpfKlasse(F), vn = own(SP_VERSCHR, bk) ? SP_VERSCHR[bk] : null;
        if (vn && hdBild(vn, F.bx, F.bodyTop, false, null, overlayPal(vn, F))) return;
        const R = PS.Art.R, y = F.bodyTop + Math.max(1, F.bh - 2), mid = F.bx + (F.bw >> 1), skin = F.look.skin;
        R(mid - 2, y, 4, 2, dunkler(F.out.shirt));
        R(mid - 3, y + 1, 1, 1, skin); R(mid + 2, y, 1, 1, skin);
      },
    },
    // auf dem Kuschelkissen sitzen und sich selbst drücken
    [PO_KUSCHELN]: {
      sitting: true, face: 'happy',
      arms() { return ARME_BAUCH; },
      bob(t) { return Math.floor(t * 2) % 2; },
      fx: { every: 1.2, run(S, c) { herzchen(S, c); } },
    },
    // das Gefühlebild anschauen, ab und zu zeigen
    [PO_SCHAUEN]: {
      face: ID + ':inspired',
      arms(t) { return Math.floor(t * 1.5) % 2 ? ARME_R : ARME_UNTEN; },
      bob() { return 0; },
    },
  };

  // ---------------------------------------------------------------------------
  // Dinge
  function kissenZeichnen(x, y, w, h, s) {
    const A = PS.Art, R = A.R;
    const q = s && s.wiggle > 0 ? 1 : 0;                 // gedrückt: flacher und breiter
    const x0 = x - q, ww = w + 2 * q, y0 = y + q, hh = h - q;
    R(x0 + 1, y0, ww - 2, 1, C.ink);
    R(x0, y0 + 1, ww, hh - 2, C.ink);
    R(x0 + 1, y0 + hh - 1, ww - 2, 1, C.ink);
    R(x0 + 1, y0 + 1, ww - 2, hh - 2, PINK);
    R(x0 + 2, y0 + 1, ww - 4, 1, PINK_L);                // Licht oben
    R(x0 + 1, y0 + hh - 3, ww - 2, 2, PINK_D);           // Schatten unten
    R(x0 + 1, y0 + 2, 1, hh - 5, PINK_L);                // Licht links
    // Herz in der Mitte (5×4)
    const hx = x0 + (ww >> 1) - 2, hy = y0 + 2;
    R(hx, hy, 2, 1, C.red); R(hx + 3, hy, 2, 1, C.red); R(hx, hy + 1, 5, 1, C.red);
    R(hx + 1, hy + 2, 3, 1, C.red); R(hx + 2, hy + 3, 1, 1, C.red);
    R(hx, hy, 1, 1, PINK_L);
    // Quasten an den Ecken
    R(x0 - 1, y0, 1, 1, PINK_D); R(x0 + ww, y0, 1, 1, PINK_D);
    R(x0 - 1, y0 + hh - 1, 1, 1, PINK_D); R(x0 + ww, y0 + hh - 1, 1, 1, PINK_D);
  }

  // Gesicht im Wandbild: 0 glücklich, 1 staunend (inspiriert), 2 verlegen, 3 müde, 4 stolz
  const bildNr = (s) => (((s && s.bild) | 0) % 5 + 5) % 5;
  function bildZeichnen(x, y, w, h, s) {
    const A = PS.Art, R = A.R;
    const k = bildNr(s);
    R(x, y, w, h, C.woodDark);                          // Rahmen mit Holzumriss (03 §1.2)
    R(x + 1, y + 1, w - 2, h - 2, C.wood);
    R(x + 1, y + 1, w - 2, 1, C.woodLight);
    R(x + 2, y + 2, w - 4, h - 4, BILD_BG[k]);
    // runder Kopf 8×7 ohne Umriss (gemalt), Haare oben
    const fx = x + ((w - 8) >> 1), fy = y + 3;
    R(fx + 1, fy, 6, 7, SKIN);
    R(fx, fy + 1, 8, 5, SKIN);
    R(fx + 1, fy - 1, 6, 1, C.brown);
    R(fx, fy, 8, 1, C.brown);
    R(fx, fy + 4, 1, 1, C.cheek); R(fx + 7, fy + 4, 1, 1, C.cheek);
    if (k === 0 || k === 4) {                          // Lachaugen
      R(fx + 1, fy + 3, 1, 1, C.ink); R(fx + 2, fy + 2, 1, 1, C.ink);
      R(fx + 5, fy + 2, 1, 1, C.ink); R(fx + 6, fy + 3, 1, 1, C.ink);
      if (k === 0) { R(fx + 2, fy + 5, 1, 1, C.ink); R(fx + 3, fy + 6, 2, 1, C.ink); R(fx + 5, fy + 5, 1, 1, C.ink); }
      else { R(fx + 1, fy + 5, 1, 1, C.ink); R(fx + 2, fy + 6, 4, 1, C.ink); R(fx + 6, fy + 5, 1, 1, C.ink);
        R(x + w - 4, y + 2, 2, 2, C.yellow); R(x + w - 4, y + 2, 1, 1, C.white); }   // Glanzstern-Aufkleber
    } else if (k === 1) {                              // staunen: große Augen mit Glanz, o-Mund
      R(fx + 1, fy + 2, 2, 2, C.ink); R(fx + 5, fy + 2, 2, 2, C.ink);
      R(fx + 1, fy + 2, 1, 1, C.white); R(fx + 5, fy + 2, 1, 1, C.white);
      R(fx + 3, fy + 5, 2, 2, MUND);
    } else if (k === 2) {                              // verlegen: kleine Augen tief, Bäckchen
      R(fx + 2, fy + 3, 1, 1, C.ink); R(fx + 5, fy + 3, 1, 1, C.ink);
      R(fx + 1, fy + 4, 2, 1, C.cheek); R(fx + 5, fy + 4, 2, 1, C.cheek);
      R(fx + 3, fy + 5, 2, 1, C.ink);
    } else {                                           // müde: Strichaugen, gähnt, kleiner Mond
      R(fx + 1, fy + 3, 2, 1, C.ink); R(fx + 5, fy + 3, 2, 1, C.ink);
      R(fx + 3, fy + 5, 2, 2, MUND);
      R(x + w - 5, y + 2, 2, 1, C.yellow); R(x + w - 5, y + 3, 1, 2, C.yellow);
    }
    funkeln(x, y, w, h, s);
  }
  // Zwei Funken neben dem Rahmen nach dem Antippen (HD: Zusatzbild, Pivot = linke untere Ecke des Rahmens)
  function funkeln(x, y, w, h, s) {
    if (!(s && s.wiggle > 0.3) || hdBild(SP_FUNKELN, x, y + h)) return;
    const R = PS.Art.R;
    R(x - 1, y + 2, 1, 1, C.yellow); R(x + w, y + h - 4, 1, 1, C.yellow);
  }

  const types = {
    [T_KISSEN]: {
      w: 14, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'innen',
      tags: ['kissen', 'kuscheln', 'gefuehle'],
      catalog: { group: 'spielen', order: 90 },          // erfüllt Spaß, daher gratis (plan/01 geld)
      // HD: normal bzw. gedrückt (flacher, breiter); die Quasten ragen über das Rechteck (Anker-Slice)
      sprite(o) { return o.state && o.state.wiggle > 0 ? SP_KISSEN_DRUCK : SP_KISSEN; },
      spriteStates: ['gedrueckt'],
      draw: kissenZeichnen,
      tap(S, o, r) {
        o.state.wiggle = 1.2;
        PS.Sim.sfx(S_SQUISH, { at: o });
        PS.Sim.puff(S, o.loc, 'heart', r.cx, r.y, 2, { vy: -18, spread: 5 });
      },
      use: {
        ads: { fun: 8 }, dur: 5, pose: PO_KUSCHELN, slots: [7], sitY: 3, sfx: S_SQUISH,
        // Wer traurig oder grummelig ist, sucht das Kissen; Müde kuscheln auch gern
        appeal(S, c) {
          const a = siegerArt(S, c);
          return a === 'traurig' || a === 'grummelig' ? 4 : a === 'muede' ? 1.5 : 1;
        },
        start(S, c, o) { o.state.wiggle = 0.8; },
        end(S, c, o, interrupted) {
          if (!interrupted) anlass(S, c, 'gluecklich', { staerke: 2, grund: 'kissen' });
        },
      },
    },
    [T_BILD]: {
      w: 16, h: 13, wall: 30, movable: true, layer: PS.LAYER.WALL, place: 'innen',
      state: { bild: 0 }, persist: ['bild'],
      tags: ['bild', 'deko', 'gefuehle'],
      catalog: { group: 'deko', order: 60, price: 4 },
      // HD: ein Bild je Gesicht (Zustand = Gefühl aus BILD_GEF), Funken nach dem Antippen als overlay
      sprite(o) { return SP_BILD[bildNr(o.state)]; },
      spriteStates: BILD_GEF.concat('funkeln'),
      overlay(x, y, w, h, s) { funkeln(x, y, w, h, s); },
      draw: bildZeichnen,
      // Durchwechseln: jedes Antippen zeigt das nächste Gesicht
      tap(S, o, r) {
        const s = o.state;
        s.bild = ((s.bild | 0) + 1) % 5;
        s.wiggle = 1;
        PS.Sim.sfx(BILD_TON[s.bild], { at: o, volume: 0.8 });
        PS.Sim.puff(S, o.loc, 'sparkle', r.cx, r.y + 2, 4, { spread: 7 });
      },
      use: {
        ads: { fun: 5 }, dur: 4, pose: PO_SCHAUEN, slots: [8],
        stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
        appeal(S, c) { return siegerArt(S, c) === 'gelangweilt' ? 2 : 1; },
        // Anschauen steckt an: das Gefühl des Bildes kommt zur Figur
        end(S, c, o, interrupted) {
          if (interrupted) return;
          const k = (((o.state.bild | 0) % 5) + 5) % 5, art = BILD_GEF[k];
          anlass(S, c, art, { staerke: art === 'muede' ? 1 : 2, grund: 'bild' });
        },
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Symbole 7×7 (ohne Umriss, höchstens 3 Farben, lesbar auf Creme und Nachtblau; 03 §5.12)
  const icons = {
    [ID + ':sonne']: { rows: ['...o...', '.o.y.o.', '..yyy..', 'oyyyyyo', '..yyy..', '.o.y.o.', '...o...'], pal: { y: C.yellow, o: C.orange } },
    [ID + ':tasse']: { rows: ['.g..g..', '..g..g.', '.g..g..', 'tttttt.', 'twttt.t', 'tttttt.', '.tttt..'], pal: { t: C.teal, g: C.grey, w: C.white } },
    [ID + ':ball']: { rows: ['..rrr..', '.rwrrr.', 'rrrrrrr', 'wwwwwww', 'rrrrrrr', '.rrrrr.', '..rrr..'], pal: { r: C.red, w: C.white } },
    [ID + ':glanzstern']: { rows: ['w..y...', '..yyy..', 'yyywyyy', '.yyyyy.', '..yyy..', '.yy.yy.', '.y...yw'], pal: { y: C.yellow, w: C.white } },
    [ID + ':gluehbirne']: { rows: ['y.....y', '..yyy..', '.yllly.', '.yllly.', '..yly..', '..ggg..', '...g...'], pal: { y: C.yellow, l: C.lightWarm, g: C.grey } },
    [ID + ':konfetti']: { rows: ['p....b.', 'p..y.b.', '...y...', '.b....p', '.b..y.p', '....y..', 'p......'], pal: { p: C.pink, b: C.blue, y: C.yellow } },
    [ID + ':mond']: { rows: ['..yyy..', '.yy....', 'yy...y.', 'yy..yyy', 'yy...y.', '.yy....', '..yyy..'], pal: { y: C.yellow } },
    [ID + ':kreisel']: { rows: ['.......', '...u...', '..uuu..', 'gguuuug', '..uuu..', '...u...', '.ggggg.'], pal: { u: C.purple, g: C.grey } },
    [ID + ':bluemchen']: { rows: ['..ggg..', '.g...g.', 'pp...g.', 'pyp..g.', '.pp..g.', '.....g.', '....ggg'], pal: { p: C.pink, y: C.yellow, g: C.grassDark } },
    [ID + ':igel']: { rows: ['..b.b..', '.bbbbb.', 'bbbbbbs', 'bbbbsks', '.ssssss', '..s..s.', '.......'], pal: { b: C.brown, s: '#d9b08c', k: C.ink } },
    [ID + ':baeckchen']: { rows: ['.......', '.c...c.', 'ccc.ccc', 'crc.crc', 'ccc.ccc', '.c...c.', '.......'], pal: { c: C.cheek, r: C.red } },
    // Bilder der Anlässe
    [ID + ':geschenk']: { rows: ['..y.y..', '...y...', 'rrryrrr', 'rrryrrr', 'yyyyyyy', 'rrryrrr', 'rrryrrr'], pal: { r: C.red, y: C.yellow } },
    [ID + ':pfote']: { rows: ['.b.b.b.', '.b.b.b.', '.......', '..ppp..', '.ppppp.', '.ppppp.', '..p.p..'], pal: { b: C.brown, p: C.pink } },
    [ID + ':buch']: { rows: ['bbbbbb.', 'bbbbbbw', 'byyybbw', 'bbbbbbw', 'bbbbbbw', 'bbbbbbw', '.wwwwww'], pal: { b: C.blue, y: C.yellow, w: C.white } },
    [ID + ':bild']: { rows: ['ddddddd', 'dbbbbbd', 'dbbbbbd', 'dbbgbbd', 'dbgggbd', 'dgggggd', 'ddddddd'], pal: { d: C.woodDark, b: C.glass, g: C.green } },
    [ID + ':feder']: { rows: ['.....uu', '....uuu', '...uuu.', '..uuu..', '.uuu...', '.k.....', 'k......'], pal: { u: C.purple, k: C.inkSoft } },
    [ID + ':winken']: { rows: ['..s.s.s', 'b.s.s.s', '..sssss', 'b.sssss', '...ssss', '....ss.', '.......'], pal: { s: '#e2a982', b: C.blue } },
    [ID + ':koffer']: { rows: ['..bbb..', '..b.b..', 'bbbbbbb', 'bbybybb', 'bbbbbbb', 'bbbbbbb', '.b...b.'], pal: { b: C.brown, y: C.yellow } },
    [ID + ':glocke']: { rows: ['...o...', '..yyy..', '.yyyyy.', '.yyyyy.', '.yyyyy.', 'yyyyyyy', '...o...'], pal: { y: C.yellow, o: C.orange } },
    [ID + ':schneeflocke']: { rows: ['b..b..b', '.b.b.b.', '..bbb..', 'bbbtbbb', '..bbb..', '.b.b.b.', 'b..b..b'], pal: { b: C.blue, t: C.teal } },
    [ID + ':kissen']: { rows: ['.......', 'p.....p', '.ppppp.', '.prprp.', '.prrrp.', '.pprpp.', 'p.....p'], pal: { p: C.pink, r: C.red } },
    [ID + ':sprechblase']: { rows: ['.ttttt.', 'ttttttt', 'twtwtwt', 'ttttttt', '.ttttt.', '.tt....', 't......'], pal: { t: C.teal, w: C.white } },
    [ID + ':pflaster']: { rows: ['oo...oo', 'ooo.ooo', '.owwwo.', '..www..', '.owwwo.', 'ooo.ooo', 'oo...oo'], pal: { o: C.orange, w: C.white } },
    [ID + ':haus']: { rows: ['...r...', '..rrr..', '.rrrrr.', 'rrrrrrr', '.ccccc.', '.ccbcc.', '.ccbcc.'], pal: { r: C.red, c: C.wallOut, b: C.brown } },
  };

  // ---------------------------------------------------------------------------
  // Partikel (höchstens 3 Rechtecke). HD: je Partikel ein Bild (Pivot = (x, y) des alten Rechtecks), Funktion statt
  // Frame-Name, weil Farbe (seed bzw. p.color) und Purzeln das Bild wählen; ohne dekodiertes Bild wie bisher.
  const particles = {
    [P_KONF](A, p, x, y) {
      const i = p.color ? KONF.indexOf(p.color) : Math.floor((p.seed || 0) * 5) % 5;
      const liegt = Math.floor(p.t * 4 + (p.seed || 0) * 4) % 2;               // purzelt mit 2 Hz
      if (i >= 0 && SP_KONF[i] && hdBild(SP_KONF[i][liegt ? 0 : 1], x, y)) return;
      const col = p.color || KONF[Math.floor((p.seed || 0) * 5) % 5];
      if (liegt) A.R(x, y, 2, 1, col);
      else A.R(x, y, 1, 2, col);
    },
    [P_FUNKE](A, p, x, y) {
      if (hdBild(SP_FUNKE, x, y)) return;
      A.R(x - 1, y, 3, 1, C.yellow); A.R(x, y - 1, 1, 3, C.yellow); A.R(x, y, 1, 1, C.white);
    },
    [P_IDEE](A, p, x, y) {
      if (hdBild(SP_IDEE, x, y)) return;
      A.R(x, y, 1, 1, C.yellow); A.R(x, y + 1, 1, 1, C.lightWarm);
    },
    [P_BLATT](A, p, x, y) {
      const breit = Math.floor(p.t * 2) % 2;
      if (hdBild(SP_BLATT[breit ? 1 : 0], x, y)) return;
      A.R(x, y, breit ? 2 : 1, 1, C.pink);
    },
  };

  // ---------------------------------------------------------------------------
  // Töne (03 §4.2: Freude hell statt laut, ≤ 0,20; Spitze nie über 0,35; weich einsetzen)
  const sounds = {
    // zwei Töne aufwärts mit leichtem Glanz
    [S_UP](A, c, d, t, p, v) {
      A.T(c, d, t, { w: 'triangle', f: 660 * p, a: 0.004, h: 0.03, r: 0.12, v: 0.22 * v });
      A.T(c, d, t + 0.09, { f: 1980 * p, a: 0.004, r: 0.18, v: 0.04 * v });
      return A.T(c, d, t + 0.09, { w: 'triangle', f: 990 * p, a: 0.004, h: 0.04, r: 0.26, v: 0.24 * v });
    },
    // „hmpf“: eine nasale Silbe und ein kleiner Luftstoß, nicht laut
    [S_POUT](A, c, d, t, p, v) {
      A.VO(c, d, t, { fc: [[0, 250 * p], [0.12, 190 * p]], F: [[0, 320, 1100]], q: 4, a: 0.01, h: 0.05, r: 0.08, v: 0.42 * v, lp: 1500 });
      return A.N(c, d, t + 0.11, { ft: 'lowpass', f: 900 * p, a: 0.004, r: 0.09, v: 0.22 * v });
    },
    // leises Kichern, drei Silben
    [S_SHY](A, c, d, t, p, v) {
      const shape = [1.12, 1.2, 1.06];
      let end = t;
      for (let i = 0; i < 3; i++) {
        const f = 640 * p * shape[i] * A.rnd(0.97, 1.03);
        end = A.VO(c, d, t + i * 0.09, { fc: [[0, f], [0.07, f * 0.84]], F: [[0, 520, 2100]], q: 3, a: 0.006, h: 0.012, r: 0.05, v: 0.4 * v, lp: 2600 });
      }
      return end;
    },
    // „oh!“: ein Pfiff nach oben und ein Funkeln
    [S_WOW](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 520 * p, f2: 1040 * p, gl: 0.16, a: 0.01, h: 0.04, r: 0.12, v: 0.22 * v });
      return A.T(c, d, t + 0.17, { f: 2093 * p, a: 0.003, r: 0.2, v: 0.07 * v, vib: [12, 8] });
    },
    // kleines Glöckchen: eine Idee
    [S_IDEA](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 2637 * p, a: 0.003, r: 0.3, v: 0.05 * v });
      return A.T(c, d, t, { w: 'triangle', f: 1318 * p, a: 0.003, h: 0.02, r: 0.45, v: 0.22 * v });
    },
    // weicher Seufzer nach unten (traurig ist kurz und leise)
    [S_SIGH](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'lowpass', f: 700 * p, f2: 380 * p, gl: 0.4, a: 0.08, h: 0.08, r: 0.3, v: 0.18 * v });
      return A.T(c, d, t + 0.02, { f: 330 * p, f2: 262 * p, gl: 0.3, a: 0.04, h: 0.05, r: 0.25, v: 0.08 * v });
    },
    // kleines Hüpfen
    [S_HOP](A, c, d, t, p, v) {
      return A.T(c, d, t, { f: 320 * p, f2: 640 * p, gl: 0.08, a: 0.003, r: 0.1, v: 0.22 * v });
    },
    // weiches Kissen-Plumpsen
    [S_SQUISH](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'lowpass', f: 600 * p, a: 0.01, r: 0.12, v: 0.4 * v });
      return A.T(c, d, t, { f: 200 * p, f2: 130 * p, gl: 0.1, a: 0.006, r: 0.12, v: 0.18 * v });
    },
  };

  // ---------------------------------------------------------------------------
  // Spielstand des Packs (S.ext.gefuehle): wie oft welches Gefühl kam (für Album und Eltern)
  function sanitize(d) {
    const raw = d && typeof d === 'object' && !Array.isArray(d) && d.zaehler && typeof d.zaehler === 'object' ? d.zaehler : {};
    const zaehler = {};
    for (const a of ARTEN) {
      const n = Number(raw[a]);
      zaehler[a] = isFinite(n) && n > 0 ? Math.min(Math.floor(n), 1e9) : 0;
    }
    return { zaehler };
  }

  // Stimmungen: nur das Siegergefühl besteht seinen Test
  const moods = {};
  for (const a of ARTEN) {
    const g = GEF[a];
    moods[ID + ':' + a] = {
      priority: g.prio, face: g.face, babble: g.babble, icon: ID + ':' + g.icon,
      test(S, c) { return siegerArt(S, c) === a; },
    };
  }

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Gefühle',
    requires: ['grundhaus'], optional: [],
    canDisable: true,

    types, faces, poses, moods, icons, particles, sounds, actions, on,
    placements: [
      { id: ID + ':kissen', type: T_KISSEN, loc: 'zuhause', level: 0, x: 141, ifFree: true },      // unter der Treppe, vor der Kellertür (155)
      { id: ID + ':bild', type: T_BILD, loc: 'zuhause', level: 1, x: 272, ifFree: true },          // Kinderzimmer, über Puppenhaus
    ],

    provides: {
      feelings: {
        cause(S, c, art, opts) { anlass(S, c, art, opts); },
        // { art, icon } des Siegers; ohne Anlass undefined → der Dienst liefert die Kern-Stimmung. Gewinnt ein
        // Zustand mit mood (Schnupfen) die Stimmung, gilt er auch hier (Gesicht und Symbol oben links passen).
        current(S, c) {
          c = figur(S, c);
          const m = c && c._mood;
          if (typeof m === 'string' && own(PS.R.conditions, m)) {
            return ZUST[m] || (ZUST[m] = Object.freeze({ art: m, icon: PS.Sim.moodIcon(c) }));
          }
          const e = sieger(S, c);
          return e ? CUR[e.art] : undefined;
        },
      },
    },

    filters: {
      actionScore(v, e) {
        if (typeof v !== 'number' || !e || !e.c || !wirkt()) return v;
        const w = sieger(e.S, e.c);
        return w ? v * faktor(e.S, w.art, e) : v;
      },
      walkSpeed(v, e) {
        if (typeof v !== 'number' || !e || !e.c || !wirkt()) return v;
        const a = siegerArt(e.S, e.c);
        return a && TEMPO[a] ? v * TEMPO[a] : v;
      },
    },

    tickSlow(S) {
      const now = jetzt(S);
      for (let i = 0; i < S.chars.length; i++) {
        const c = S.chars[i];
        const d = lesen(c);
        if (d) aufraeumen(d, now);
        vonSelbst(S, c, now);
        const w = siegerArt(S, c);
        if (c._gefW !== undefined && w !== c._gefW) PS.emit(ID + ':wechsel', { S, c, from: c._gefW, to: w });
        c._gefW = w;
      }
    },

    loaded(S) {
      const now = jetzt(S);
      const fix = (c) => {
        if (!c || !c.ext || c.ext[ID] === undefined) return;
        const d = saeubern(c.ext[ID], now);
        if (d) c.ext[ID] = d;
        else delete c.ext[ID];
      };
      for (const c of S.chars) fix(c);
      for (const r of Array.isArray(S.away) ? S.away : []) fix(r && r.rec);
    },

    save: { sanitize },

    ui: {
      // oben links neben den Bedürfnissen: Bild des Anlasses und 1–3 Stärke-Punkte
      selHud: [{
        id: ID + ':anlass', w: 9, order: 10,
        draw(A, S, c, x, y) {
          const e = sieger(S, c);
          if (!e) return;
          if (e.g) A.uiIcon(e.g, x + 1, y + 1);
          const col = GEF[e.art].schwer ? C.grey : C.orange;
          for (let i = 0; i < e.staerke; i++) A.R(x + 1 + i * 3, y + 10, 2, 2, col);
        },
      }],
      parentMenu: [{
        id: ID + ':zuruecksetzen', label: 'Gefühle aller Figuren zurücksetzen', order: 60,
        run(S) { beruhigen(S, null); return 'Erledigt.'; },
      }],
      settings: {
        schwierige: { label: 'Auch kurze schwierige Gefühle (grummelig, traurig, gelangweilt)', type: 'toggle', default: true },
        wirkung: { label: 'Gefühle beeinflussen, was Figuren von selbst tun', type: 'toggle', default: true },
      },
    },

    api: {
      ARTEN: ARTEN.slice(),
      anlass,
      aktuell,
      /** Symbolname eines Gefühls (z. B. 'gefuehle:igel') oder null */
      symbol(art) { const a = normal(art); return a ? ID + ':' + GEF[a].icon : null; },
      liste,
      beruhigen,
      /** Wie oft kam welches Gefühl (Kopie) */
      zaehler(S) { const pd = S && S.ext && S.ext[ID]; return sanitize(pd).zaehler; },
    },
  });
})(globalThis.PS = globalThis.PS || {});
