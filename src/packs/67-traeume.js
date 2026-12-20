// Pack „Traumreisen“ (traeume, Nr. 67, Welle 5; kein Block in plan/01: Entwurf nach 01 §1/§2, vgl. #30).
// Erlebnis: Wer schläft (jede Schlafpose) oder auf dem Wolkenkissen döst, bekommt nach 2 s eine weiche
//   Traumwolke mit winzigem bewegtem Traumbild: Wolkenschloss, Unterwasserwelt mit lächelnden Fischen, Einhorn
//   auf der Regenbogenwiese, Fliegen mit Ballons, Süßigkeitenland, Ritt auf dem Wal, Tierparade. Das Bild kommt
//   vom Tag (Zoo/Tiere → Tierparade, Strand → Wal, Baden → Meer, Kochen → Süßes, Feste/Spielplatz → Ballons,
//   Zauber/Garten/Malen → Einhorn, Spielzeug/Bücher/Musik → Schloss), sonst Zufall; nach ~2 min der nächste.
//   Wolke antippen: ruhige Vollbild-Traumszene (UI-Modus) mit Parallaxe, Funkeln und dem Träumer. Tippen
//   zaubert passende kleine Reaktionen; der Zurück-Pfeil des Kerns beendet den Traum. Morgens wachen Träumer froh auf
//   (Spaß +8, Gefühl „glücklich“) und erzählen den Traum
//   (Aktion und Miteinander-Rad, Herzen für beide). Dinge: Wolkenkissen (Nickerchen; Antippen: Farbe),
//   Traumlampe (Nachtlicht; Antippen wählt den Traum aller Schläfer im Zimmer). Erste Szene je Bild:
//   Album-Sticker. Elternschalter „Traumwolken“. Nie Albträume, nichts Dunkles; Töne sehr leise.
// Bietet: Ereignisse traeume:start, traeume:aufgewacht, traeume:angeschaut {S, c, motiv}, traeume:erzaehlt
//   {S, a, b, motiv}; api MOTIVE, traeumt(c) bzw. traeumt(S, c), traumVon(c), erzaehlbar(c), zeigen(S, motiv, c),
//   miniBild(x, y, motiv, t), letzte(S).
// Nutzt: tickSlow, tick, objectUseEnd, petPetted, locationEnter, itemUsed, actionChosen, dayStart, nightStart,
//   activated; weich Ereignisse von zoo, strand, party, jahrmarkt, zauber, wasserspass, kochen, feste,
//   spielplatz, musik, basteln, schloss, buehne, schwimmbad, ausflug, kegeln, bahnhof, wald; PS.World (die Wolke
//   ist ein Wandobjekt zum Antippen und rückt mit moveObject nach), Typ-Feld glow (Traumlampe nachts), PS.UI
//   (pushMode, popMode, mode), PS.Sim, PS.Loc, PS.Cal, PS.Life, PS.Feelings, PS.Settings, PS.Art;
//   weich PS.Packs.api('album').
//   Traumblasen gehören diesem Pack (Entscheidung 19): sternenhimmel lässt seine weg, solange traeumt(S, c) gilt.
// Kern-Wünsche: Antippen von Render-Hooks (K17, dann kein Wandobjekt mehr); S in ui.modes.down(p).
// HD (plan/04, Blätter art/traeume.json und art/szenen.json): Wolke, Kissen und Lampe haben sprite (Traumbild im
//   Fenster als overlay traeume:bild.<motiv> mit frameTag), die Hooks (Wolken über der Nacht, Lampenschein), die
//   Erzähl-Wolke, die Album-Sticker, api.miniBild, die Partikel und die Dösen-Decke zeichnen Bilder, die sieben
//   Traumszenen Kacheln und Figuren traeume:szene.*. Code bleibt: Wippen der Wolke (nur im Hook), Lampenschein,
//   Himmelsbänder, Böden, Funkeln, Luftblasen, springender Fisch, Regenbogen- und Rüsselsterne, Blasenfüllung,
//   der Träumer (Aussehen der Figur). Fehlt ein Bild, zeichnet der alte Code (Mischbetrieb, draw bleibt bis H3).
//   Zeichnet der Hook eine Wolke über der Nacht, liefert ihr sprite false (kein Doppelbild, kein draw-Umweg).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C, A = PS.Art, R = A.R, P = A.P, R2 = A.R2, box = A.box, Sim = PS.Sim, INK = C.ink;
  const rd = Math.round, fl = Math.floor, sin = Math.sin;
  const ID = 'traeume';
  const n = (k) => ID + ':' + k;

  const T_WOLKE = n('wolke'), T_KISSEN = n('wolkenkissen'), T_LAMPE = n('traumlampe');
  const P_DOESEN = n('doesen'), P_ERZAEHLEN = n('erzaehlen'), P_LAUSCHEN = n('lauschen');
  const A_ERZAEHLEN = n('erzaehlen');
  const MODUS = n('traum');
  const K_WOLKE = n('dream_chime'), K_AUF = n('dream_open'), K_ZU = n('dream_close'), K_WACH = n('dream_wake');
  const K_KISSEN = n('cloud_squish'), K_LAMPE = n('lamp_twinkle'), K_ERZ = n('dream_tell');
  const T_STERN = n('sternchen'), T_PUSTE = n('woelkchen');
  const I_WOLKE = n('wolke');

  const MOTIVE = ['schloss', 'meer', 'einhorn', 'ballons', 'suesses', 'wal', 'tiere'];
  const NM = MOTIVE.length;
  const M_SCHLOSS = 0, M_MEER = 1, M_EINHORN = 2, M_BALLONS = 3, M_SUESS = 4, M_WAL = 5, M_TIERE = 6;
  const GEHER = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const TUNE = { einschlafen: 2, wechsel: 110, mindest: 10, spass: 8, erzaehlScore: 32, erzaehlSpass: 6 };
  const AUF = 0.6, ZU = 0.4;              // Überblenden der Szene (s)
  const STEH = 0, SITZ = 1, HAENG = 2;    // Haltung des Träumers in der Szene

  // ---- Farben (einmal gemischt, nie pro Bild)
  const mix = U.mix;
  const WEISS = C.white, GOLD = '#fff3b0', HAUT = '#f6d0b1', MUND = '#a3443f';
  const WOLKE = mix(C.white, C.purple, 0.08), WOLKE_D = mix(C.white, C.purple, 0.26), WOLKE_R = mix(C.inkSoft, C.purple, 0.3);
  const ROSA = mix(C.pink, C.white, 0.3), ROSA_H = mix(C.pink, C.white, 0.6), ROSA_D = mix(C.pink, C.purple, 0.25);
  const LILA = mix(C.purple, C.white, 0.25), MINT = mix(C.teal, C.white, 0.45);
  const SAND = '#f2dca0', SAND_D = '#e3c47f', SEEGRAS = mix(C.green, C.teal, 0.4), SEEGRAS_D = mix(SEEGRAS, INK, 0.2);
  const WAL = '#7aa8de', WAL_D = mix(WAL, INK, 0.25), WAL_H = mix(WAL, C.white, 0.4), BAUCH = '#e8f1fb';
  const ELE = '#bcb8cc', ELE_D = mix(ELE, INK, 0.22), GIR = '#f2c75c', GIR_D = '#c98b55', PINGU = '#4a5a7e';
  const KARAMELL = '#e8b07a', GLASUR = '#ffd6e8', WAFFEL = '#e9c08a', WAFFEL_D = mix(WAFFEL, INK, 0.2);
  const HOSE = '#5a6f9e', RING = '#e8f8ff', FB = '#fbf6ff', FBD = '#efe6fb';
  const MINI_BG = ['#f3dcf7', '#9fd8ea', '#cfeeff', '#bfe4ff', '#ffe0ee', '#a8d8f0', '#d6f0c8'];
  const KISSEN = [WOLKE, ROSA_H, mix(C.teal, C.white, 0.6), mix(C.blue, C.white, 0.6)];
  const KISSEN_D = KISSEN.map((k) => mix(k, C.purple, 0.22));
  const DECKE = mix(C.blue, C.white, 0.55);
  const HELL = {};                         // Farbe → Lichtton, wächst nur einmal je Farbe
  const hell = (col) => HELL[col] || (HELL[col] = mix(col, C.white, 0.45));
  const HIMMEL = [['#c9b8f0', '#ffe0d6'], ['#b8eef5', '#5aa9c9'], ['#bfe6ff', '#ffe1ef'], ['#9fd4ff', '#e6f5ff'],
    ['#ffd1e6', '#fff3d6'], ['#d9c4f2', '#ffd9c7'], ['#c8e8ff', '#fff0c4']];
  const BAENDER = HIMMEL.map((p) => { const out = []; for (let i = 0; i < 8; i++) out.push(mix(p[0], p[1], i / 7)); return out; });
  const SEE = []; for (let i = 0; i < 8; i++) SEE.push(mix('#8fd0ea', '#5a9fcc', i / 7));
  const RB_COL = ['#f4a0a0', '#f9c98a', '#f7e59a', '#b5e3a6', '#a9cdf2', '#c9b3ec'];
  const BALL = [C.red, C.yellow, C.blue, C.green, C.pink], BALL_X = [-15, -4, 7, -10, 3], BALL_Y = [-44, -52, -46, -32, -34];
  const GUMMI = [C.green, C.orange, C.purple];
  const BUNT = [GOLD, C.white, '#ffd6e0', '#cfe6ff'];
  const ARME_A = [1, 0], ARME_B = [0, 1], ARME_0 = [0, 0];
  const STD_LOOK = { skin: HAUT, hair: '#8a4b2a', hairStyle: 'short', outfit: 0 };

  // ---- Helfer
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const ganz = (v, a, b, d) => (isNum(v) ? U.clamp(rd(v), a, b) : d);
  const motivZahl = (v) => ganz(v, 0, NM - 1, 0);
  const jetzt = (S) => (isNum(S.gameTime) ? S.gameTime : S.time || 0);
  const ortVon = (e) => (e && typeof e.loc === 'string' ? e.loc : PS.Loc.home);
  const sichtbar = (S, e) => Sim.isVisible(S, ortVon(e));
  const aktiv = () => PS.Settings.get(ID, 'wolken') !== false;
  function findChar(S, id) {
    for (let i = 0; i < S.chars.length; i++) if (S.chars[i].id === id) return S.chars[i];
    return null;
  }
  const groesse = (c) => Sim.metricsOf(c).h;

  // ---- HD-Bilder (plan/04 §5): Namen einmal gebildet; kann(name) = Frame da und Seite dekodiert
  const kann = (name) => !!PS.Sprites && PS.Sprites.drawable(name);
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag);
  const W_VOLL = T_WOLKE, W_HALB = T_WOLKE + '.halb', W_KLEIN = T_WOLKE + '.klein';
  const L_ZEIG = T_LAMPE + '.zeigen';
  const KFARBE = ['weiss', 'rosa', 'mint', 'blau'];
  const K_NAME = KFARBE.map((f) => T_KISSEN + '.' + f), K_DRUCK = K_NAME.map((k) => k + '.gedrueckt');
  const BILD = MOTIVE.map((m) => n('bild.' + m));                  // frameTags der Traumbildchen 12×8
  const STICKER = MOTIVE.map((m) => n('sticker.' + m)), STICKER_GRAU = n('sticker.grau');
  const PN_STERN = 'p.' + n('sternchen'), PN_PUSTE = 'p.' + n('woelkchen');
  const SZ = (k) => n('szene.' + k);
  const SZ_SCHLOSS = SZ('schloss'), SZ_BLASE = SZ('blase'), SZ_EINHORN = SZ('einhorn'), SZ_BALLONS = SZ('ballons');
  const SZ_FAHNE = ['gelb', 'rosa', 'mint'].map((f) => SZ('fahne.' + f)), SZ_VOGEL = SZ('vogel'), SZ_CUPCAKE = SZ('cupcake');
  const SZ_FISCH = ['orange', 'rosa', 'gelb', 'lila'].map((f) => SZ('fisch.' + f));
  const SZ_GUMMI = ['gruen', 'orange', 'lila'].map((f) => SZ('gummi.' + f));
  const SZ_WAL = SZ('wal'), SZ_FONTAENE = SZ('fontaene'), SZ_GIRAFFE = SZ('giraffe'), SZ_ELEFANT = SZ('elefant');
  const SZ_PINGUIN = SZ('pinguin'), SZ_HASE = SZ('hase');
  // Bildchen (frameTag) an der linken oberen Ecke; false = kein Bild (dann der alte Code)
  function bildSpr(name, x, y) {
    if (!kann(name)) return false;
    A.spr(name, x, y, false, 'oben');
    return true;
  }

  function rechteck(o, r) {
    if (r && isNum(r.cx)) return r;
    const q = PS.Loc.of(o).objRect(o);
    q.cx = q.x + q.w / 2;
    return q;
  }
  function plus(c, need, v) {
    if (c && c.needs && isNum(c.needs[need])) c.needs[need] = Math.min(100, c.needs[need] + v);
  }

  // Schläft die Figur (Schlafpose) oder döst sie auf dem Wolkenkissen? (Dösen ohne sleep: das Kissen ist kein Bett)
  const schlaeft = (c) => !!c && ((c.mode === 'use' && c.use && c.use.pose === P_DOESEN) || Sim.isSleeping(c));

  // ---- Daten: packweit S.ext[ID], je Figur c.ext[ID], Laufzeit S._traeume (nie gespeichert)
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const zuletzt = [], gesehen = [];
    if (Array.isArray(d.zuletzt)) for (const m of d.zuletzt) if (Number.isInteger(m) && m >= 0 && m < NM && zuletzt.length < NM) zuletzt.push(m);
    for (let i = 0; i < NM; i++) gesehen.push(Array.isArray(d.gesehen) && d.gesehen[i] === 1 ? 1 : 0);
    return { traeume: ganz(d.traeume, 0, 1e6, 0), angeschaut: ganz(d.angeschaut, 0, 1e6, 0), zuletzt, gesehen };
  }
  function daten(S) {
    const e = S.ext || (S.ext = {});
    let d = e[ID];
    if (!d || typeof d !== 'object' || !Array.isArray(d.zuletzt) || !Array.isArray(d.gesehen)) d = e[ID] = sanitize(d);
    return d;
  }
  function cNorm(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const tag = [];
    for (let i = 0; i < NM; i++) tag.push(Array.isArray(d.tag) ? ganz(d.tag[i], 0, 9, 0) : 0);
    return { tag, traum: ganz(d.traum, -1, NM - 1, -1), seit: isNum(d.seit) ? d.seit : 0, ein: isNum(d.ein) ? d.ein : 0,
      erzaehlen: ganz(d.erzaehlen, -1, NM - 1, -1), n: ganz(d.n, 0, 1e6, 0) };
  }
  function cpeek(c) {
    const d = c && c.ext && c.ext[ID];
    return d && typeof d === 'object' && Array.isArray(d.tag) ? d : null;
  }
  function cdaten(c) {
    const e = c.ext && typeof c.ext === 'object' ? c.ext : (c.ext = {});
    let d = e[ID];
    if (!d || typeof d !== 'object' || !Array.isArray(d.tag) || d.tag.length !== NM) d = e[ID] = cNorm(d);
    return d;
  }
  const traumVon = (c) => { const d = cpeek(c); return d ? ganz(d.traum, -1, NM - 1, -1) : -1; };
  const erzaehlbar = (c) => { const d = cpeek(c); return d ? ganz(d.erzaehlen, -1, NM - 1, -1) : -1; };
  function rt(S) {
    return S._traeume || (S._traeume = { ein: {}, erz: {}, szene: null });
  }

  // ---- Was hat die Figur heute erlebt? Namen (Typ, Tag, Ort, Aktion, Ereignis) → Traumbild
  // Reihenfolge = Vorrang (Tiere vor Wal vor Meer …); je Zeile: Traumbild und Wortteile
  const STAEMME = [];
  for (const z of ['6 zoo haustier bauernhof streichel tier pony huhn hund katze pfote futter fuetter stall giraffe elefant pinguin hase pet',
    '5 strand meer boot muschel welle insel schatz segel wal',
    '1 wasser wanne bad tub bath pool plansch becken fisch aquarium dusche schaum ente schwimm splash',
    '2 zauber fee garten blume flower regenbogen malen paint easel basteln verkleid kostuem einhorn pferd rockinghorse glitzer beet',
    '3 party fest jahrmarkt ballon schaukel swing spielplatz rutsche karussell drachen sport trampolin fahrzeug auto bus fahrrad stern mond teleskop himmel salto',
    '4 koch kuchen torte eis keks back baecker bonbon suess fridge stove table essen muffin eat obst apfel herd tisch kerzen gegessen',
    '0 schloss krone turm puppenhaus minihouse toybox spielzeug kloetz klotz bookshelf buch buecher book lesen buehne theater musik radio tanz dance konzert kegel bau']) {
    const w = z.split(' ');
    for (let i = 1; i < w.length; i++) STAEMME.push([w[i], +w[0]]);
  }
  // Wortteil passt: gleich; ab 4 Buchstaben am Anfang; ab 6 Buchstaben irgendwo („planschbecken“)
  function passt(t, s) { return t === s || (s.length >= 4 && t.indexOf(s) === 0) || (s.length >= 6 && t.indexOf(s) > 0); }
  function suche(name) {
    const tok = name.toLowerCase().split(/[^a-z]+/);
    for (const [s, m] of STAEMME) for (const t of tok) if (t && passt(t, s)) return m;
    return -1;
  }
  const MCACHE = Object.create(null), TCACHE = Object.create(null);
  function motivVon(name) {
    if (typeof name !== 'string' || !name) return -1;
    let v = MCACHE[name];
    if (v === undefined) v = MCACHE[name] = suche(name);
    return v;
  }
  function motivVonTyp(name) {
    if (typeof name !== 'string') return -1;
    let v = TCACHE[name];
    if (v !== undefined) return v;
    v = name === T_KISSEN || name === T_LAMPE || name === T_WOLKE ? -1 : motivVon(name);
    const t = PS.R.types[name];
    if (v < 0 && t && Array.isArray(t.tags)) for (const tag of t.tags) { v = motivVon(tag); if (v >= 0) break; }
    return (TCACHE[name] = v);
  }
  function merke(c, m, w) {
    if (!c || !c.needs || !(m >= 0)) return;
    const d = cdaten(c);
    d.tag[m] = Math.min(9, ganz(d.tag[m], 0, 9, 0) + (w || 1));
  }
  // Ereignis eines anderen Packs: Figur (c/a) merkt es sich, sonst alle ein bisschen
  function fremd(m) {
    return function (e) {
      if (!e || !e.S || !Array.isArray(e.S.chars)) return;
      const wer = e.c || e.a || null;
      if (wer && wer.needs) merke(wer, m, 2);
      else for (const c of e.S.chars) merke(c, m, 1);
    };
  }
  const FREMD = ['6 zoo:gefuettert zoo:show zoo:pfleger wald:gefunden', '5 strand:angekommen strand:muschel strand:welle strand:schatz',
    '3 party:geburtstag party:fest party:geschenk jahrmarkt:fahrt jahrmarkt:ballon_zurueck feste:fest feste:geschenke',
    '3 spielplatz:salto kegeln:alleneune bahnhof:angekommen', '4 party:kerzen kochen:gekocht kochen:gegessen',
    '1 jahrmarkt:ente wasserspass:gebadet schwimmbad:ringe ausflug:fang',
    '2 zauber:fee zauber:verwandelt zauber:wunsch wasserspass:regenbogen basteln:verwandelt',
    '0 musik:konzert schloss:ball schloss:gekroent buehne:vorstellung'];

  // ---- Träume beginnen, wechseln, enden
  function lampeNahe(S, c) {
    const L = PS.Loc.of(c), loc = ortVon(c);
    const raum = L.roomAt(c.level, c.x);
    let best = null, bd = 1e9;
    for (const o of S.objects) {
      if (o.type !== T_LAMPE || o.held || ortVon(o) !== loc || o.level !== c.level) continue;
      const mx = o.x + 8, d = Math.abs(mx - c.x);
      const r2 = L.roomAt(o.level, mx);
      if (raum && r2 ? raum.id !== r2.id : d > 64) continue;
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  function motivWaehlen(S, c, alt) {
    const lampe = lampeNahe(S, c);
    if (lampe) return motivZahl(lampe.state.motiv);
    const d = cpeek(c);
    let sum = 0;
    if (d) for (let i = 0; i < NM; i++) if (i !== alt) { const k = ganz(d.tag[i], 0, 9, 0); sum += k * k; }
    if (sum > 0) {
      let x = U.random() * sum;
      for (let i = 0; i < NM; i++) {
        if (i === alt) continue;
        const k = ganz(d.tag[i], 0, 9, 0);
        x -= k * k;
        if (x < 0) return i;
      }
    }
    let m = U.randi(0, NM - 1);
    if (m === alt) m = (m + 1) % NM;
    return m;
  }
  function wolkeVon(S, id) {
    for (const o of S.objects) if (o.type === T_WOLKE && o.state.wer === id) return o;
    return null;
  }
  // Wolke als Wandobjekt über dem Kopf (x = Kopf − 8), neben der Wolke des Nachbarn im selben Bett;
  // rückt mit PS.World.moveObject nach (gleiche Wolke, wächst nicht neu); null, wenn der Kern keins anlegt (Objektgrenze)
  function wolkeX(S, c, loc) {
    let x = rd(c.x) - 8;
    for (const o of S.objects) {
      if (o.type === T_WOLKE && o.state.wer !== c.id && o.level === c.level && ortVon(o) === loc && Math.abs(o.x - x) < 24) x = o.x + (x >= o.x ? 24 : -24);
    }
    return U.clamp(x, 0, PS.Loc.of(c).width - 22);
  }
  function wolkeSichern(S, c, m) {
    let o = wolkeVon(S, c.id);
    const loc = ortVon(c), x = wolkeX(S, c, loc);
    const daneben = () => ortVon(o) !== loc || o.level !== c.level || o.x !== x;
    if (o && daneben()) {
      PS.World.moveObject(S, o, { loc, level: c.level, x, reason: 'traum' });
      if (daneben()) { PS.World.removeObject(S, o.id, 'traum'); o = null; }   // Ziel-Ort voll: nicht am alten Platz lassen
    }
    if (!o) {
      o = PS.World.addObject(S, { type: T_WOLKE, loc, level: c.level, x, reason: 'traum' });
      if (!o) return null;
      o.state.wer = c.id;
      o.state.seit = S.time;
    }
    o.state.motiv = m;
    return o;
  }
  function traumBeginnen(S, c, alt, k) {
    const m = motivWaehlen(S, c, alt);
    const cd = cdaten(c);
    if (alt < 0) cd.ein = jetzt(S) - (k || 0);       // eingeschlafen vor k Sekunden
    cd.traum = m;
    cd.seit = jetzt(S);
    cd.n = ganz(cd.n, 0, 1e6, 0) + 1;
    const d = daten(S);
    d.traeume = Math.min(1e6, d.traeume + 1);
    d.zuletzt.unshift(m);
    if (d.zuletzt.length > NM) d.zuletzt.length = NM;
    const o = wolkeSichern(S, c, m);
    if (o) o.state.seit = S.time;
    if (sichtbar(S, c)) {
      Sim.sfx(K_WOLKE, { at: c, volume: 0.8 });
      Sim.puff(S, ortVon(c), T_STERN, c.x + 3, c.y - 30, 3, { spread: 8, vy: -10, life: 1.4 });
    }
    PS.emit(n('start'), { S, c, motiv: m });
    return m;
  }
  function aufwachen(S, c, m) {
    const cd = cdaten(c);
    const dauer = jetzt(S) - (isNum(cd.ein) ? cd.ein : jetzt(S));
    cd.traum = -1;
    const o = wolkeVon(S, c.id);
    if (o) PS.World.removeObject(S, o.id, 'traum');
    if (dauer < TUNE.mindest || !aktiv()) return;
    cd.erzaehlen = m;
    plus(c, 'fun', TUNE.spass);
    PS.Feelings.cause(S, c, 'gluecklich', { staerke: 2, dauer: 60, quelle: ID, grund: 'schlaf' });
    if (sichtbar(S, c)) {
      Sim.say(c, 'happy', 2);
      Sim.sfx(K_WACH, { at: c });
      const y = c.y - groesse(c) - 4;
      Sim.puff(S, ortVon(c), 'heart', c.x, y, 2, { vy: -14, life: 1.4 });
      Sim.puff(S, ortVon(c), T_STERN, c.x, y, 4, { spread: 8, vy: -12, life: 1.2 });
    }
    PS.emit(n('aufgewacht'), { S, c, motiv: m });
  }
  function wolkenAufraeumen(S) {
    let weg = null;
    for (const o of S.objects) {
      if (o.type !== T_WOLKE) continue;
      const c = findChar(S, o.state.wer);
      if (!c || !aktiv() || !schlaeft(c) || traumVon(c) < 0 || wolkeVon(S, c.id) !== o) (weg || (weg = [])).push(o.id);
    }
    if (weg) for (const id of weg) PS.World.removeObject(S, id, 'traum');
  }
  // 1× je Spielsekunde: Schlaf erkennen, Träume starten, wechseln, beenden
  function tickSlow(S) {
    const r = rt(S), an = aktiv();
    for (let i = 0; i < S.chars.length; i++) {
      const c = S.chars[i];
      const zzz = an && c.mode !== 'travel' && schlaeft(c);
      const tr = traumVon(c);
      if (zzz) {
        const k = (r.ein[c.id] || 0) + 1;
        r.ein[c.id] = k;
        if (tr < 0) { if (k >= TUNE.einschlafen) traumBeginnen(S, c, -1, k); }
        else if (jetzt(S) - cpeek(c).seit >= TUNE.wechsel) traumBeginnen(S, c, tr);
        else wolkeSichern(S, c, tr);
      } else {
        r.ein[c.id] = 0;
        if (tr >= 0) aufwachen(S, c, tr);
      }
    }
    wolkenAufraeumen(S);
  }

  // ---- Traumszene öffnen und schließen (UI-Modus)
  function angeschaut(S, m, c) {
    const d = daten(S);
    d.angeschaut = Math.min(1e6, d.angeschaut + 1);
    if (!d.gesehen[m]) {
      d.gesehen[m] = 1;
      const al = PS.Packs.api('album');
      if (al && typeof al.gefunden === 'function') al.gefunden(S, n(MOTIVE[m]), c ? { c } : {});
    }
    PS.emit(n('angeschaut'), { S, c: c || null, motiv: m });
  }
  function zeigen(S, m, c) {
    const r = rt(S);
    r.szene = { m: motivZahl(m), wer: c ? c.id : null, t0: S.time, zu: -1, effekte: [] };
    if (PS.UI.pushMode(MODUS)) return true;
    r.szene = null;
    return false;
  }
  const modus = {
    blocksWorld: true,
    enter(S) {
      const r = rt(S);
      if (!r.szene) r.szene = { m: daten(S).zuletzt.length ? daten(S).zuletzt[0] : 0, wer: null, t0: S.time, zu: -1 };
      r.szene.t0 = S.time;
      r.szene.zu = -1;
      r.szene.effekte = [];
      Sim.sfx(K_AUF);
      angeschaut(S, r.szene.m, r.szene.wer ? findChar(S, r.szene.wer) : null);
    },
    exit(S) { rt(S).szene = null; },
    down(p) {
      const S = PS.state;
      const sz = S && S._traeume ? S._traeume.szene : null;
      if (!sz) { PS.UI.popMode(); return true; }
      if (S.time - sz.t0 < 0.35) return true;          // gerade erst aufgegangen
      if (!p || !isNum(p.sx) || !isNum(p.sy)) return true;
      const e = sz.effekte || (sz.effekte = []);
      if (e.length && S.time - e[e.length - 1].t < 0.22) return true;
      if (e.length >= 5) e.shift();                  // nur Laufzeit, nie im Spielstand
      e.push({ x: rd(p.sx), y: rd(p.sy), t: S.time });
      Sim.sfx(sz.m === M_MEER || sz.m === M_WAL ? K_KISSEN : K_LAMPE,
        { volume: 0.5, pitch: 0.85 + (sz.m % 4) * 0.09 });
      return true;
    },
    draw(g, S, V) { szene(g, S, V); },
  };

  // ---- Mini-Traumbilder 12×8 (in der Wolke, an der Lampe, als Sticker): Bild traeume:bild.<motiv> (frameTag
  // mit denselben Schritten wie der Code), sonst Rechtecke
  function miniBild(m, x, y, t) {
    if (bildSpr(anim(BILD[m] || BILD[0], t), x, y)) return;
    miniBildCode(m, x, y, t);
  }
  function miniBildCode(m, x, y, t) {
    R(x, y, 12, 8, MINI_BG[m] || MINI_BG[0]);
    const f = fl(t * 2) % 2;
    switch (m) {
      case M_MEER: {
        R(x, y + 7, 12, 1, SAND);
        R(x + 1, y + 4 + f, 1, 3 - f, SEEGRAS); R(x + 10, y + 5 - f, 1, 2 + f, SEEGRAS);
        const k = fl(t * 4) % 12, p = k < 6 ? k : 11 - k, fx = x + 3 + p;
        R(fx, y + 3, 3, 2, C.orange);
        P(k < 6 ? fx - 1 : fx + 3, y + 3 + f, C.orange);
        P(k < 6 ? fx + 2 : fx, y + 3, INK);
        P(x + 8 - p, y + 5 - (fl(t * 3) % 5), WEISS);
        break;
      }
      case M_EINHORN: {
        R(x + 2, y + 1, 8, 1, RB_COL[0]); R(x + 1, y + 2, 10, 1, RB_COL[2]); R(x + 1, y + 3, 2, 1, RB_COL[4]); R(x + 9, y + 3, 2, 1, RB_COL[4]);
        R(x, y + 7, 12, 1, C.grass);
        const h = fl(t * 3) % 2;
        R(x + 3, y + 4 - h, 4, 2, WEISS); R(x + 6, y + 3 - h, 2, 2, WEISS);
        P(x + 8, y + 2 - h, C.yellow); P(x + 3, y + 3 - h, C.pink);
        P(x + 3, y + 6 - h, ROSA_D); P(x + 6, y + 6 - h, ROSA_D);
        break;
      }
      case M_BALLONS: {
        const b = rd(sin(t * 1.5));
        R(x + 1, y + 6, 3, 1, WEISS); R(x + 8, y + 2, 3, 1, WEISS);
        R(x + 3, y + b, 2, 2, C.red); R(x + 5, y - 1 + b + 1, 2, 2, C.yellow); R(x + 7, y + b, 2, 2, C.blue);
        P(x + 5, y + 2 + b, C.inkSoft); P(x + 6, y + 3 + b, C.inkSoft);
        R(x + 5, y + 4 + b, 2, 2, HAUT); P(x + 5, y + 6 + b, C.pink); P(x + 6, y + 6 + b, C.pink);
        break;
      }
      case M_SUESS: {
        R(x, y + 6, 12, 2, KARAMELL); R(x, y + 6, 12, 1, GLASUR);
        R(x + 2, y + 3, 1, 3, WEISS); R(x + 1, y + 1, 3, 2, C.red); P(x + 2, y + 1, WEISS);
        R(x + 6, y + 4, 3, 2, WAFFEL); R(x + 6, y + 3, 3, 1, ROSA_H); P(x + 7, y + 2, C.red);
        R(x + 10, y + 4 - f, 2, 2, C.green);
        break;
      }
      case M_WAL: {
        R(x, y + 6, 12, 2, MINI_BG[M_MEER]);
        R(x + 2, y + 4, 7, 3, WAL); R(x + 3, y + 3, 5, 1, WAL); R(x + 9, y + 3 + f, 2, 2, WAL);
        P(x + 3, y + 5, INK); P(x + 4, y + 6, BAUCH);
        R(x + 4, y + 1 - f, 1, 2, WEISS); P(x + 3, y + f, WEISS); P(x + 5, y + f, WEISS);
        R(x + 6, y + 1, 2, 2, HAUT);
        break;
      }
      case M_TIERE: {
        R(x, y + 7, 12, 1, C.grass);
        R(x + 2, y + 1, 1, 5, GIR); R(x + 2, y + 1, 2, 1, GIR); R(x + 1, y + 5, 3, 2, GIR); P(x + 2, y + 3, GIR_D);
        R(x + 6, y + 4, 4, 3, ELE); R(x + 9, y + 3, 2, 3, ELE); P(x + 11, y + 5 - f, ELE); P(x + 9, y + 4, INK);
        R(x + 7, y + 2, 2, 2, HAUT);
        break;
      }
      default: {   // Wolkenschloss
        R(x, y + 7, 12, 1, WEISS);
        R(x + 3, y + 4, 6, 3, ROSA); R(x + 2, y + 2, 2, 5, ROSA_D); R(x + 8, y + 2, 2, 5, ROSA_D);
        R(x + 2, y + 1, 2, 1, C.purple); R(x + 8, y + 1, 2, 1, C.purple);
        R(x + 5, y + 5, 2, 2, C.wood); P(x + 9, y, C.inkSoft); R(x + 10, y + f, 2, 1, C.yellow);
        P(f ? x + 1 : x + 11, y + 2, WEISS);
      }
    }
  }

  // ---- Traumwolke 22×16 (Fenster 12×8 bei 5,3), Schwänzchen zum Kopf. Deckt die Traumblase von sternenhimmel ab.
  const BLOB = [0, 5, 9, 9, 4, 0, 11, 11, 12, 2, 10, 10, 2, 7, 18, 8];
  // Stufe nach dem Alter der Wolke: kleiner Puff, zwei Blasen, voll (mit Traumbild)
  const wolkeName = (alter) => (alter < 0.12 ? W_KLEIN : alter < 0.24 ? W_HALB : W_VOLL);
  const wolkeAlter = (s, t) => t - (isNum(s.seit) ? s.seit : -99);
  function wolke(x, y, m, t, alter) {
    const name = wolkeName(alter);
    if (kann(name)) {                       // Bild 44×42, Pivot = (x, y + 16), Traumbild im Fenster bei (5, 3)
      A.spr(name, x, y + 16);
      if (name === W_VOLL) miniBild(m, x + 5, y + 3, t);
      return;
    }
    R(x + 4, y + 15, 3, 2, WOLKE_D); R(x + 2, y + 17, 2, 2, WOLKE_D); P(x + 1, y + 20, WOLKE_D);
    if (alter < 0.12) { R(x + 8, y + 7, 7, 5, WOLKE_R); R(x + 9, y + 8, 5, 3, WOLKE); return; }
    const voll = alter >= 0.24, a = voll ? 0 : 4, b = voll ? 16 : 8;
    for (let i = a; i < b; i += 4) {
      const bx = x + BLOB[i], by = y + BLOB[i + 1], bw = BLOB[i + 2], bh = BLOB[i + 3];
      R(bx + 1, by, bw - 2, bh, WOLKE_R); R(bx, by + 1, bw, bh - 2, WOLKE_R);
    }
    for (let i = a; i < b; i += 4) R(x + BLOB[i] + 1, y + BLOB[i + 1] + 1, BLOB[i + 2] - 2, BLOB[i + 3] - 2, WOLKE);
    if (!voll) return;
    R(x + 5, y + 12, 13, 1, WOLKE_D);
    R(x + 6, y + 1, 5, 1, WEISS); P(x + 5, y + 2, WEISS);
    miniBild(m, x + 5, y + 3, t);
  }
  const wippen = (t, x) => rd(sin(t * 1.2 + x * 0.37));
  let hookS = null, hookT = -9;            // Render-Hook lief zuletzt (dann zeichnet der Typ nicht doppelt)
  const GEZ = [];                          // Wolken, die er dabei gezeichnet hat (Kontaktbogen: nicht dabei)
  function wolkeObjekt(S, o) {
    const r = PS.Loc.of(o).objRect(o), s = o.state;
    const wig = s.wiggle > 0 ? rd(sin(S.time * 30) * Math.min(1, s.wiggle) * 1.5) : 0;
    wolke(r.x + wig, r.y + wippen(S.time, o.x), motivZahl(s.motiv), S.time, wolkeAlter(s, S.time));
  }
  // Hat der Hook diese Wolke gerade gezeichnet (über der Nacht)? Dann zeichnet der Typ sie nicht noch einmal
  // (sprite → false).
  const hookHat = (S, o) => !!S && hookS === S && S.time - hookT < 0.5 && S.time >= hookT && GEZ.indexOf(o) >= 0;
  function hookWolken(Ax, S, view) {
    hookS = S;
    hookT = S.time;
    GEZ.length = 0;
    const loc = (view && view.loc) || PS.Loc.home, list = S.objects;
    for (let i = 0; i < list.length && GEZ.length < 7; i++) {
      const o = list[i];
      if (o.type !== T_WOLKE || o.held || ortVon(o) !== loc) continue;
      GEZ.push(o);
      wolkeObjekt(S, o);
    }
    const r = S._traeume;
    if (!r) return;
    for (let i = 0; i < S.chars.length; i++) {
      const c = S.chars[i], e = r.erz[c.id];
      if (!e || e.bis <= S.time || ortVon(c) !== loc || c.mode === 'travel') continue;
      wolke(rd(c.x) - 4, rd(c.y - groesse(c)) - 28 + wippen(S.time, c.x), e.m, S.time, 9);
    }
  }

  // ---- Dinge zeichnen (Signatur draw(x, y, w, h, s, S, o, night))
  // Traumlampe: nach dem Antippen 1,5 s Funkeln (frameTag traeume:traumlampe.zeigen), sonst das ruhige Bild
  const zeigt = (s, t) => isNum(s.zeigT) && t >= s.zeigT && t - s.zeigT < 1.5;
  const lampeName = (s, t) => (zeigt(s, t) ? anim(L_ZEIG, t - s.zeigT) : T_LAMPE);
  function lampe(x, y, s, t) {
    const name = lampeName(s, t);
    if (kann(name)) {                       // Bild 44×32, Pivot = (x, y + 12), Fenster bei (2, 2)
      A.spr(name, x, y + 12);
      miniBild(motivZahl(s.motiv), x + 2, y + 2, t);
      return;
    }
    x = rd(x); y = rd(y);
    R(x + 1, y, 14, 12, WOLKE_R); R(x, y + 1, 16, 10, WOLKE_R);
    R(x + 1, y + 1, 14, 10, GOLD);
    R(x + 2, y + 1, 4, 1, WEISS);
    miniBild(motivZahl(s.motiv), x + 2, y + 2, t);
    R(x + 12, y - 2, 3, 3, GOLD); P(x + 12, y - 2, WEISS); P(x + 14, y, C.yellow);
    P(x + 7, y + 12, C.yellow); P(x + 8, y + 13, C.yellow);
    if (zeigt(s, t)) {
      const k = fl((t - s.zeigT) * 3) % 2;
      P(k ? x - 2 : x + 17, y + 2, WEISS); P(k ? x + 17 : x - 2, y + 8, GOLD);
    }
  }
  // Nachtlicht: Typ-Feld glow, der Kern ruft es nachts nach der Abdunklung nur für sichtbare Lampen (Entscheidung 9)
  function lampeLeuchtet(x, y, w, h, s, S) {
    const g = A.g();
    g.globalAlpha = 0.1;                            // runder Schein: zwei Rechtecke, Mitte heller
    R(x - 5, y - 1, w + 10, h + 2, C.lightWarm);
    R(x - 2, y - 4, w + 4, h + 8, C.lightWarm);
    g.globalAlpha = 1;
    lampe(x, y, s, S ? S.time : 0);
  }
  // Wolkenkissen: Farbe s.farbe 0–3, eingedrückt beim Wackeln (wiggle > 0,4)
  const kissenName = (s) => (s.wiggle > 0.4 ? K_DRUCK : K_NAME)[ganz(s.farbe, 0, 3, 0)];
  function kissenZeichnen(x, y, w, h, s) {
    x = rd(x); y = rd(y);
    const i = ganz(s.farbe, 0, 3, 0), F = KISSEN[i], D = KISSEN_D[i], q = s.wiggle > 0.4 ? 1 : 0;
    R(x + 2, y + 1 + q, 6, 3, INK); R(x + 8, y + q, 7, 4, INK); R(x + 15, y + 1 + q, 5, 3, INK);
    R(x + 1, y + 3, 20, 5, INK); R(x, y + 4, 22, 3, INK);
    R(x + 3, y + 2 + q, 4, 2, F); R(x + 9, y + 1 + q, 5, 3, F); R(x + 16, y + 2 + q, 3, 2, F);
    R(x + 1, y + 4, 20, 3, F); R(x + 2, y + 3, 18, 1, F);
    R(x + 9, y + 1 + q, 3, 1, WEISS); P(x + 3, y + 2 + q, WEISS);
    R(x + 2, y + 6, 18, 1, D);
    P(x + 6, y + 4, C.yellow); P(x + 13, y + 5, C.yellow); P(x + 18, y + 4, C.yellow);
  }

  // ---- Antippen
  function wolkeTippen(S, o, r) {
    r = rechteck(o, r);
    o.state.wiggle = 1;
    if (zeigen(S, motivZahl(o.state.motiv), findChar(S, o.state.wer))) return;
    Sim.sfx(K_WOLKE, { at: o });                // ohne Modus-Stapel: freundliches Funkeln
    Sim.puff(S, ortVon(o), T_STERN, r.cx, r.y + 4, 5, { spread: 8, vy: -14, life: 1.2 });
  }
  function kissenTippen(S, o, r) {
    r = rechteck(o, r);
    o.state.farbe = (ganz(o.state.farbe, 0, 3, 0) + 1) % 4;
    o.state.wiggle = 1;
    Sim.sfx(K_KISSEN, { at: o });
    Sim.puff(S, ortVon(o), T_PUSTE, r.cx, r.y + 2, 3, { spread: 8, vy: -12, life: 1.1 });
    Sim.puff(S, ortVon(o), T_STERN, r.cx, r.y, 2, { spread: 6, vy: -16, life: 1 });
  }
  // Traumlampe: nächstes Bild; wer im selben Zimmer träumt, träumt es sofort mit
  function lampeTippen(S, o, r) {
    r = rechteck(o, r);
    const m = (motivZahl(o.state.motiv) + 1) % NM;
    o.state.motiv = m;
    o.state.wiggle = 0.6;
    o.state.zeigT = S.time;
    Sim.sfx(K_LAMPE, { at: o });
    Sim.puff(S, ortVon(o), T_STERN, r.cx, r.y, 3, { spread: 7, vy: -12, life: 1 });
    for (const c of S.chars) {
      if (traumVon(c) < 0 || !schlaeft(c) || lampeNahe(S, c) !== o) continue;
      cdaten(c).traum = m;
      const w = wolkeSichern(S, c, m);
      if (w) w.state.seit = S.time;
    }
  }

  // ---- Traum erzählen (Aktion, Miteinander-Rad)
  function zuhoerer(S, c, chars) {
    const list = Array.isArray(chars) ? chars : S.chars, loc = ortVon(c);
    let best = null, bd = 1e9;
    for (const p of list) {
      if (p === c || ortVon(p) !== loc || (p.mode !== 'idle' && p.mode !== 'walk') || schlaeft(p)) continue;
      const d = Math.abs(p.x - c.x) + (p.level !== c.level ? 150 : 0);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }
  function erzaehlt(S, c, p, m) {
    const cd = cdaten(c);
    cd.erzaehlen = -1;
    const r = rt(S);
    if (!r.erz[c.id] || r.erz[c.id].bis <= S.time) r.erz[c.id] = { m, bis: S.time + 2.5 };
    plus(c, 'fun', TUNE.erzaehlSpass);
    PS.Feelings.cause(S, c, 'gluecklich', { staerke: 2, quelle: ID, grund: 'stern' });
    if (p) {
      plus(p, 'fun', TUNE.erzaehlSpass);
      PS.Life.bump(S, c, p, 2);
      PS.Feelings.cause(S, p, 'inspiriert', { staerke: 2, quelle: ID, grund: 'stern' });
    }
    if (sichtbar(S, c)) {
      Sim.puff(S, ortVon(c), 'heart', c.x, c.y - groesse(c) - 6, 2, { vy: -14, life: 1.4 });
      if (p) Sim.puff(S, ortVon(p), 'heart', p.x, p.y - groesse(p) - 6, 1, { vy: -14, life: 1.4 });
      Sim.sfx('happy', { at: c, volume: 0.5 });
    }
    PS.emit(n('erzaehlt'), { S, a: c, b: p || null, motiv: m });
  }
  const aktionErzaehlen = {
    band: 'wunsch', stages: GEHER, cooldown: 45,
    plan(S, c, ctx) {
      if (erzaehlbar(c) < 0 || schlaeft(c)) return null;
      const dl = ctx && isNum(ctx.dl) ? ctx.dl : Sim.daylight(S.clock);
      if (dl < 0.5) return null;
      const p = zuhoerer(S, c, ctx && ctx.chars);
      return p ? { score: TUNE.erzaehlScore, target: p.id } : null;
    },
    run(S, c, plan) {
      const p = findChar(S, plan && plan.target), m = erzaehlbar(c);
      if (!p || m < 0 || p === c) return false;
      const x = PS.Loc.of(p).clampX(p.level, p.x + (p.x > c.x ? -12 : 12));
      return Sim.walkTo(S, c, { loc: ortVon(p), level: p.level, x }, { action: A_ERZAEHLEN, mit: p.id, m, fromUser: !!plan.fromUser });
    },
    arrive(S, c, goal) {
      const p = findChar(S, goal && goal.mit), m = ganz(goal && goal.m, -1, NM - 1, -1);
      if (!p || m < 0 || schlaeft(p)) return;
      c.dir = p.x >= c.x ? 1 : -1;
      rt(S).erz[c.id] = { m, bis: S.time + 4.2 };
      if (!Sim.busy(S, c, { dur: 4, pose: P_ERZAEHLEN, action: A_ERZAEHLEN, data: { mit: p.id, m } })) { erzaehlt(S, c, p, m); return; }
      Sim.say(c, 'excited', 3);
      Sim.sfx(K_ERZ, { at: c });
      if (p.mode === 'idle') {
        p.dir = -c.dir;
        Sim.busy(S, p, { dur: 4, pose: P_LAUSCHEN, action: A_ERZAEHLEN, data: { hoerer: 1 } });
      }
    },
    done(S, c, data, interrupted) {
      if (!data || data.hoerer) return;
      if (interrupted) { const e = rt(S).erz[c.id]; if (e) e.bis = 0; return; }
      erzaehlt(S, c, findChar(S, data.mit), ganz(data.m, 0, NM - 1, 0));
    },
    ring: { icon: I_WOLKE, on: 'char', when(S, a, b) { return erzaehlbar(a) >= 0 && a !== b && !schlaeft(b); } },
  };

  // ---- Posen (Figuren-Pipeline, F aus 41-figuren.js)
  // Dösen: Kopf (Kern) und Decke daneben. HD: Decke pose.traeume:doesen.<k8|k9|k10> (Pivot = Fußpunkt); mit
  // hd/figuren zeichnet der Kern sie über sprite + head selbst, bis dahin nimmt draw das Bild, sonst Rechtecke.
  const DECKE_K = {}, DECKE_HW = {};
  for (const hw of [8, 9, 10]) DECKE_K['k' + hw] = DECKE_HW[hw] = 'pose.' + P_DOESEN + '.k' + hw;
  const deckeName = (F) => DECKE_K[F.k] || DECKE_HW[F.hw] || DECKE_HW[10];
  const posen = {
    [P_DOESEN]: {
      sitting: true, face: 'sleep',
      sprite(c, S, F) { return deckeName(F); },
      head(c, F) { return { x: rd(F.x) - 8, y: rd(F.y) - F.hh + 2 }; },
      draw(S, c, F) {
        const hx = rd(F.x) - 8, hy = rd(F.y) - F.hh + 2;
        A.drawHead(c, hx, hy, F.hw, F.hh, 'sleep', F.look);
        const d = DECKE_HW[F.hw];
        if (d && kann(d)) { A.spr(d, rd(F.x), rd(F.y)); return; }
        R(hx + F.hw + 1, hy + 2, 15, F.hh - 2, DECKE);
        R(hx + F.hw + 1, hy + 2, 15, 1, INK);
        P(hx + F.hw + 5, hy + 4, GOLD); P(hx + F.hw + 11, hy + 5, GOLD);
      },
      box(c) { return { x0: c.x - 10, x1: c.x + 8, y0: c.y - 14, y1: c.y + 4 }; },
      fx: { every: 3.4, run(S, c) {
        Sim.puff(S, ortVon(c), 'zzz', c.x + 4, c.y - 10, 1, { vx: 6, vy: -10, life: 2.4 });
        if (U.chance(0.5)) Sim.sfx('snore', { at: c, volume: 0.35 });
      } },
    },
    [P_ERZAEHLEN]: {
      face: 'happy',
      arms(t) { return fl(t * 2.5) % 2 ? ARME_A : ARME_B; },
      bob(t) { return fl(t * 2.5) % 2 ? -1 : 0; },
    },
    [P_LAUSCHEN]: { face: 'happy', arms() { return ARME_0; } },
  };

  // ---- Traumszenen (Bildschirmkoordinaten, ganze Pixel; heiße Pfade: keine Listen, keine Closures)
  let ALPHA = 1;
  function baender(cols, y0, y1, W) {
    const h = (y1 - y0) / 8;
    for (let i = 0; i < 8; i++) R(0, rd(y0 + i * h), W, Math.ceil(h) + 1, cols[i]);
  }
  function weich(x, y, w, hl, dk) {         // Wolke ohne Umriss
    const q = rd(w / 3);
    R(x + q - 2, y - 4, q + 4, 5, hl); R(x + 3, y, w - 6, 3, hl); R(x, y + 3, w, 6, hl); R(x + 2, y + 9, w - 4, 2, dk);
  }
  function kacheln(spr, off, y, W) {
    let x = -rd(off % spr.w);
    if (x > 0) x -= spr.w;
    for (; x < W; x += spr.w) spr.draw(x, y);
  }
  function dach(cx, top, half, col) {
    for (let k = 0; k <= half; k++) R(cx - k, top + k * 2, k * 2 + 1, 2, col);
  }
  function stern(x, y, col, gross) {
    if (gross) { R(x - 2, y, 5, 1, col); R(x, y - 2, 1, 5, col); P(x, y, WEISS); } else { R(x - 1, y, 3, 1, col); R(x, y - 1, 1, 3, col); }
  }
  function linie(x0, y0, x1, y1, col) {     // senkrechte Schnur in 4 Stücken
    for (let s = 0; s < 4; s++) {
      const xs = rd(x0 + ((x1 - x0) * s) / 4), ys = rd(y0 + ((y1 - y0) * s) / 4), ye = rd(y0 + ((y1 - y0) * (s + 1)) / 4);
      R(xs, ys, 1, Math.max(1, ye - ys + 1), col);
    }
  }
  // Funkeln: feste Plätze, wechselt höchstens 1,6× je Sekunde
  const FUNKEL = [0.08, 0.12, 0.22, 0.3, 0.35, 0.06, 0.5, 0.2, 0.64, 0.1, 0.78, 0.27, 0.9, 0.14, 0.15, 0.45,
    0.42, 0.38, 0.7, 0.42, 0.95, 0.36, 0.28, 0.18, 0.58, 0.31, 0.86, 0.05];
  function funkeln(W, H, t) {
    for (let i = 0; i < FUNKEL.length; i += 2) {
      const ph = fl(t * 1.6 + i * 0.61) % 3, x = rd(FUNKEL[i] * W), y = rd(FUNKEL[i + 1] * H * 0.6) + 4;
      const col = BUNT[(i >> 1) % 4];
      if (ph === 0) P(x, y, col); else stern(x, y, col, ph === 2);
    }
  }
  // Der Träumer (Füße bei x, y): Aussehen der Figur, fröhliches Gesicht
  function hemd(look) {
    const list = (typeof Sim.outfits === 'function' && Sim.outfits()) || PS.OUTFITS;
    const o = list && list.length ? list[(((look.outfit | 0) % list.length) + list.length) % list.length] : null;
    return (o && o.shirt) || C.pink;
  }
  function traeumer(c, x, y, t, art) {
    x = rd(x); y = rd(y);
    const look = (c && c.look) || STD_LOOK, skin = look.skin || HAUT, shirt = hemd(look);
    const legH = art === SITZ ? 2 : 4, top = y - legH - 5;
    if (art === SITZ) { R(x - 3, y - 2, 8, 2, HOSE); P(x + 5, y - 1, INK); }
    else { R(x - 3, y - legH, 2, legH, HOSE); R(x + 1, y - legH, 2, legH, HOSE); }
    box(x - 4, top, 8, 6, shirt);
    const w = fl(t * 2) % 2;
    if (art === HAENG) { R(x + 3, top - 5, 1, 6, skin); R(x - 4, top - 4, 1, 5, skin); }
    else { R(x - 5, top + 1, 1, 3, skin); if (w) R(x + 4, top - 3, 1, 4, skin); else R(x + 4, top + 1, 1, 3, skin); }
    const hx = x - 4, hy = top - 8;
    if (c) { A.drawHead(c, hx, hy, 9, 8, 'happy', look); return; }
    R(hx - 1, hy - 1, 11, 10, INK); R(hx, hy, 9, 8, skin); R(hx, hy - 1, 9, 3, look.hair || STD_LOOK.hair);
    P(hx + 2, hy + 4, INK); P(hx + 6, hy + 4, INK); R(hx + 3, hy + 6, 3, 1, MUND);
    P(hx + 1, hy + 5, C.cheek); P(hx + 7, hy + 5, C.cheek);
  }

  // -- Kacheln (sprite: einmal zeichnen, dann nur ausgeben; Größen unabhängig von der Bildbreite)
  function sprSchlossFern(x, y) { weich(x + 6, y + 24, 44, FB, FBD); weich(x + 60, y + 12, 56, FB, FBD); weich(x + 122, y + 28, 32, FB, FBD); }
  function sprSchlossMitte(x, y) {
    weich(x + 18, y + 40, 46, WEISS, WOLKE_D); box(x + 34, y + 20, 10, 20, ROSA_H); dach(x + 39, y + 8, 6, LILA); P(x + 38, y + 27, GOLD);
    weich(x + 122, y + 30, 54, WEISS, WOLKE_D); box(x + 142, y + 12, 10, 18, MINT); dach(x + 147, y + 0, 6, C.pink); P(x + 146, y + 18, GOLD);
  }
  function sprWolkenNah(x, y) { weich(x, y + 14, 64, WEISS, WOLKE_D); weich(x + 76, y + 8, 56, WEISS, WOLKE_D); }
  function koralle(x, y, col) { R(x, y - 18, 3, 18, col); R(x - 5, y - 13, 3, 9, col); R(x - 4, y - 6, 5, 2, col); R(x + 5, y - 15, 3, 10, col); R(x + 2, y - 8, 4, 2, col); }
  function sprMeerFern(x, y) {
    koralle(x + 20, y + 40, '#f3c6d3'); koralle(x + 70, y + 40, '#f6dbb4'); koralle(x + 120, y + 40, '#d2e2f6');
    R(x, y + 36, 160, 4, '#cfe9f0');
  }
  function sprMeerMitte(x, y) {
    for (let k = 0; k < 6; k++) { R(x + 8 + (k % 2), y + 46 - (k + 1) * 7, 3, 7, SEEGRAS); R(x + 96 + ((k + 1) % 2), y + 46 - (k + 1) * 6, 3, 6, SEEGRAS); }
    R(x + 50, y + 36, 26, 10, '#b9c7cf'); R(x + 54, y + 32, 18, 4, '#b9c7cf'); R(x + 56, y + 33, 6, 1, '#d6e0e6');
  }
  function sprMeerNah(x, y) {
    for (let k = 0; k < 4; k++) { R(x + 10 + (k % 2) * 2, y + 30 - (k + 1) * 7, 3, 7, SEEGRAS_D); R(x + 60 + ((k + 1) % 2) * 2, y + 30 - (k + 1) * 6, 3, 6, SEEGRAS_D); }
    R(x + 34, y + 26, 7, 3, C.pink); R(x + 35, y + 24, 5, 2, C.pink); P(x + 37, y + 25, ROSA_H);
    R(x + 82, y + 25, 5, 1, C.orange); R(x + 84, y + 23, 1, 5, C.orange);
  }
  const RB = [];                            // Regenbogen-Rechtecke: x, y, w, h, Farbe (einmal gerechnet)
  (function () {
    for (let b = 0; b < 6; b++) {
      const r = 72 - b * 5, ri = r - 5;
      for (let y = 72 - r; y < 64; y += 4) {
        const dy = 72 - y - 2, wo = rd(Math.sqrt(Math.max(0, r * r - dy * dy))), wi = dy < ri ? rd(Math.sqrt(ri * ri - dy * dy)) : 0;
        if (wi === 0) RB.push(75 - wo, y, wo * 2, 4, b);
        else RB.push(75 - wo, y, wo - wi, 4, b, 75 + wi, y, wo - wi, 4, b);
      }
    }
  })();
  function sprRegenbogen(x, y) { for (let i = 0; i < RB.length; i += 5) R(x + RB[i], y + RB[i + 1], RB[i + 2], RB[i + 3], RB_COL[RB[i + 4]]); }
  function huegel(x, base, w, col) { R(x, base - 6, w, 6, col); R(x + 6, base - 11, w - 12, 5, col); R(x + 14, base - 15, w - 28, 4, col); R(x + 24, base - 18, w - 48, 3, col); }
  function sprHuegel(x, y) {
    huegel(x, y + 40, 88, '#a9dc8f'); huegel(x + 70, y + 40, 90, '#bfe6a4');
    P(x + 20, y + 30, C.pink); P(x + 44, y + 27, C.yellow); P(x + 96, y + 31, WEISS); P(x + 130, y + 28, C.pink);
  }
  function blume(x, y, col) { R(x - 1, y, 3, 1, col); R(x, y - 1, 1, 3, col); P(x, y, C.yellow); R(x, y + 2, 1, 3, C.grassDark); }
  function sprBlumen(x, y) {
    R(x + 4, y + 9, 1, 5, C.grassDark); R(x + 6, y + 10, 1, 4, C.grass); R(x + 50, y + 9, 1, 5, C.grassDark); R(x + 52, y + 11, 1, 3, C.grass);
    blume(x + 20, y + 8, C.pink); blume(x + 36, y + 10, WEISS); blume(x + 70, y + 7, C.yellow); blume(x + 86, y + 9, LILA);
  }
  function sprFelder(x, y) {
    R(x, y + 6, 160, 4, '#d9eef9');
    R(x, y + 10, 40, 24, '#b9df9a'); R(x + 40, y + 10, 50, 24, '#e6e3a0'); R(x + 90, y + 10, 34, 24, '#a7d48f'); R(x + 124, y + 10, 36, 24, '#cfe7b0');
    R(x, y + 18, 160, 1, '#97c47d');
    R(x + 20, y + 15, 5, 4, WEISS); R(x + 19, y + 13, 7, 2, C.red); R(x + 104, y + 22, 5, 4, WEISS); R(x + 103, y + 20, 7, 2, C.blue);
    P(x + 60, y + 14, C.grassDark); P(x + 63, y + 26, C.grassDark); P(x + 140, y + 16, C.grassDark);
  }
  function sprWolkenMitte(x, y) { weich(x + 10, y + 20, 50, WEISS, FBD); weich(x + 100, y + 8, 64, WEISS, FBD); weich(x + 170, y + 30, 26, WEISS, FBD); }
  function kugel(x, base, w, col) {
    R(x, base - 8, w, 8, col); R(x + 3, base - 13, w - 6, 5, col); R(x + 8, base - 16, w - 16, 3, col);
    R(x + 4, base - 11, 3, 1, WEISS); P(x + 10, base - 6, C.red); P(x + w - 8, base - 9, C.blue); P(x + 14, base - 13, C.green);
    R(x + 5, base, 2, 3, col); R(x + w - 9, base, 2, 2, col);
  }
  function sprKugeln(x, y) { kugel(x + 4, y + 56, 52, '#f7b6cf'); kugel(x + 60, y + 50, 46, '#bdebd6'); kugel(x + 112, y + 56, 58, '#fbefc4'); }
  function lolli(x, y, col) { R(x, y + 9, 1, 22, WEISS); R(x - 3, y, 7, 9, col); R(x - 4, y + 1, 9, 7, col); R(x - 1, y + 3, 3, 1, WEISS); P(x + 1, y + 4, WEISS); }
  function sprLollis(x, y) {
    lolli(x + 16, y + 12, C.pink); lolli(x + 74, y + 8, C.orange); lolli(x + 120, y + 14, LILA);
    R(x + 40, y + 24, 2, 18, WEISS); R(x + 40, y + 22, 6, 2, WEISS); R(x + 44, y + 24, 2, 3, WEISS);
    P(x + 40, y + 28, C.red); P(x + 41, y + 33, C.red); P(x + 40, y + 38, C.red); P(x + 43, y + 22, C.red);
  }
  function sprBonbons(x, y) {
    R(x + 10, y + 6, 6, 4, C.red); R(x + 8, y + 7, 2, 2, ROSA_H); R(x + 16, y + 7, 2, 2, ROSA_H);
    R(x + 56, y + 8, 6, 4, C.green); R(x + 54, y + 9, 2, 2, MINT); R(x + 62, y + 9, 2, 2, MINT);
  }
  function sprInsel(x, y) {
    R(x + 30, y + 22, 50, 4, '#f7e6bf'); R(x + 40, y + 19, 30, 3, '#f7e6bf');
    R(x + 54, y + 6, 2, 14, '#d9b38c'); R(x + 48, y + 5, 14, 2, '#9fd6a0'); R(x + 46, y + 7, 4, 2, '#9fd6a0'); R(x + 60, y + 7, 4, 2, '#9fd6a0');
  }
  function sprWellen(x, y) { R(x + 4, y + 1, 10, 1, '#cfeefa'); R(x + 30, y, 12, 1, '#cfeefa'); R(x + 50, y + 2, 8, 1, '#b9e4f6'); }
  function sprKaemme(x, y) { R(x, y + 6, 96, 6, SEE[2]); R(x + 6, y + 4, 18, 2, WEISS); R(x + 4, y + 5, 3, 1, WEISS); R(x + 52, y + 3, 22, 3, WEISS); R(x + 76, y + 5, 2, 1, WEISS); }
  function baum(x, base, col) { R(x + 5, base - 8, 3, 8, '#d9b38c'); R(x, base - 20, 13, 12, col); R(x + 2, base - 23, 9, 3, col); }
  function sprBaeume(x, y) { huegel(x, y + 44, 120, '#c9e8b0'); baum(x + 20, y + 30, '#a8d890'); baum(x + 92, y + 28, '#b6e09c'); baum(x + 132, y + 44, '#a8d890'); }
  function sprZaun(x, y) { R(x, y + 4, 64, 2, C.woodLight); R(x, y + 9, 64, 2, C.woodLight); R(x + 6, y, 3, 14, C.wood); R(x + 38, y, 3, 14, C.wood); }
  function sprGras(x, y) { R(x + 8, y + 6, 1, 6, C.grassDark); R(x + 10, y + 8, 1, 4, C.grass); blume(x + 40, y + 6, C.pink); R(x + 70, y + 7, 1, 5, C.grassDark); blume(x + 82, y + 5, WEISS); }
  // Kachel-Tabelle: Name → [Schlüssel, Breite, Höhe, Zeichner] (Schlüssel einmal gebildet, nicht pro Bild)
  const SPR = {
    s_fern: [160, 44, sprSchlossFern], s_mitte: [200, 60, sprSchlossMitte], s_nah: [140, 30, sprWolkenNah],
    m_fern: [160, 40, sprMeerFern], m_mitte: [128, 48, sprMeerMitte], m_nah: [96, 30, sprMeerNah],
    e_bogen: [150, 64, sprRegenbogen], e_huegel: [160, 40, sprHuegel], e_nah: [96, 16, sprBlumen],
    b_felder: [160, 34, sprFelder], b_mitte: [200, 50, sprWolkenMitte],
    z_kugeln: [180, 60, sprKugeln], z_lollis: [140, 46, sprLollis], z_nah: [96, 14, sprBonbons],
    w_insel: [120, 28, sprInsel], w_wellen: [64, 3, sprWellen], w_nah: [96, 12, sprKaemme],
    t_baeume: [160, 44, sprBaeume], t_zaun: [64, 14, sprZaun], t_nah: [96, 12, sprGras],
  };
  for (const k of Object.keys(SPR)) SPR[k].unshift(n(k));
  // Kachel: Bild traeume:szene.<k> (Pivot oben links), sonst die gezeichnete Kachel (Zwischenspeicher wie bisher)
  const KACHEL = {};
  for (const k of Object.keys(SPR)) {
    const e = SPR[k], name = SZ(k);
    KACHEL[k] = { w: e[1], h: e[2], draw(x, y) { if (kann(name)) A.spr(name, x, y); else A.sprite(e[0], e[1], e[2], e[3]).draw(x, y); } };
  }
  function sp(k) { return KACHEL[k]; }

  // -- Hauptfiguren der Szenen (je Bild traeume:szene.<figur>, Pivot = der übergebene Punkt; sonst Rechtecke)
  function schloss(cx, by, t, c) {
    if (kann(SZ_SCHLOSS)) {
      A.spr(SZ_SCHLOSS, cx, by);
      A.spr(anim(SZ_FAHNE[0], t), cx - 35, by - 82);       // Fahnen wehen (frameTag), Pivot = Stange + 1 px
      A.spr(anim(SZ_FAHNE[1], t), cx + 37, by - 82);
      A.spr(anim(SZ_FAHNE[2], t), cx + 1, by - 92);
      traeumer(c, cx + 18, by - 3, t, STEH);
      return;
    }
    weich(cx - 70, by - 4, 140, WEISS, WOLKE_D);
    box(cx - 44, by - 56, 16, 54, ROSA_D); box(cx + 28, by - 56, 16, 54, ROSA_D);
    box(cx - 28, by - 38, 56, 36, ROSA); R(cx - 27, by - 37, 54, 1, ROSA_H);
    for (let i = 0; i < 4; i++) box(cx - 28 + i * 16, by - 43, 8, 6, ROSA);
    box(cx - 9, by - 64, 18, 28, ROSA_H);
    dach(cx - 36, by - 74, 8, LILA); dach(cx + 36, by - 74, 8, LILA); dach(cx, by - 84, 9, C.purple);
    box(cx - 39, by - 46, 6, 8, GOLD); box(cx + 33, by - 46, 6, 8, GOLD); box(cx - 20, by - 28, 6, 8, GOLD); box(cx + 14, by - 28, 6, 8, GOLD);
    box(cx - 3, by - 58, 6, 8, GOLD);
    box(cx - 7, by - 16, 14, 14, C.wood); R(cx - 3, by - 12, 2, 1, C.pink); R(cx + 1, by - 12, 2, 1, C.pink); R(cx - 3, by - 11, 6, 1, C.pink); R(cx - 2, by - 10, 4, 1, C.pink); P(cx - 1, by - 9, C.pink);
    const f = fl(t * 1.5) % 2;
    R(cx - 36, by - 82, 1, 8, C.inkSoft); R(cx - 35, by - 82 + f, 5, 3, C.yellow);
    R(cx + 36, by - 82, 1, 8, C.inkSoft); R(cx + 37, by - 81 - f, 5, 3, C.pink);
    R(cx, by - 92, 1, 8, C.inkSoft); R(cx + 1, by - 92 + f, 6, 3, MINT);
    traeumer(c, cx + 18, by - 3, t, STEH);
  }
  const FISCH_COL = [C.orange, C.pink, C.yellow, LILA], FISCH_X = [16, 36, 18, 46], FISCH_Y = [-26, -8, 12, 22];
  function fisch(x, y, i, t) {              // i = 0–3: Farbe und Takt des Schwanzes
    const name = anim(SZ_FISCH[i], t + i / 3);
    if (kann(name)) { A.spr(name, x, y); return; }
    const f = fl(t * 3 + i) % 2, col = FISCH_COL[i];
    R(x - 4, y + 1 + f, 4, 4 - f, col);
    R(x + 1, y, 9, 7, INK); R(x, y + 1, 11, 5, INK); R(x + 1, y + 1, 9, 5, col);
    R(x + 2, y + 1, 4, 1, hell(col)); P(x + 7, y + 2, INK); P(x + 8, y + 4, INK); P(x + 9, y + 4, INK); P(x + 4, y + 4, hell(col));
  }
  function blase(bx, by, t, c) {
    const g = A.g(), hd = kann(SZ_BLASE);
    g.globalAlpha = ALPHA * 0.25;           // Füllung bleibt Code; zum runden Ring eine runde Fläche ohne Überlappung
    if (hd) {
      R2(bx - 6, by - 13.5, 12, 3, WEISS); R2(bx - 10, by - 10.5, 20, 4.5, WEISS); R2(bx - 13.5, by - 6, 27, 12, WEISS);
      R2(bx - 10, by + 6, 20, 4.5, WEISS); R2(bx - 6, by + 10.5, 12, 3, WEISS);
    } else R(bx - 14, by - 14, 28, 28, WEISS);
    g.globalAlpha = ALPHA;
    traeumer(c, bx, by + 8, t, SITZ);
    if (hd) { A.spr(SZ_BLASE, bx, by); return; }
    R(bx - 8, by - 16, 16, 2, RING); R(bx - 8, by + 14, 16, 2, RING); R(bx - 16, by - 8, 2, 16, RING); R(bx + 14, by - 8, 2, 16, RING);
    R(bx - 12, by - 14, 4, 2, RING); R(bx + 8, by - 14, 4, 2, RING); R(bx - 12, by + 12, 4, 2, RING); R(bx + 8, by + 12, 4, 2, RING);
    R(bx - 14, by - 12, 2, 4, RING); R(bx + 12, by - 12, 2, 4, RING); R(bx - 14, by + 8, 2, 4, RING); R(bx + 12, by + 8, 2, 4, RING);
    R(bx - 9, by - 11, 3, 2, WEISS);
  }
  function einhorn(x, y, t, c) {          // 46×36, schaut nach rechts
    const name = anim(SZ_EINHORN, t);
    if (kann(name)) { A.spr(name, x, y); traeumer(c, x + 20, y + 14, t, SITZ); return; }
    const f = fl(t * 3) % 2;
    R(x + 1, y + 13 + f, 6, 3, C.pink); R(x, y + 16 + f, 5, 3, C.purple); R(x + 1, y + 19 + f, 4, 2, C.blue);
    box(x + 9 + f * 2, y + 24, 4, 10, WEISS); box(x + 15 - f * 2, y + 24, 4, 10, WOLKE);
    box(x + 26 - f * 2, y + 24, 4, 10, WEISS); box(x + 31 + f * 2, y + 24, 4, 10, WOLKE);
    box(x + 7, y + 12, 28, 14, WEISS); R(x + 8, y + 13, 26, 1, C.white); R(x + 9, y + 23, 24, 2, WOLKE_D);
    box(x + 28, y + 4, 9, 14, WEISS); box(x + 32, y, 13, 10, WEISS); R(x + 40, y + 5, 4, 4, ROSA_H);
    R(x + 37, y + 3, 2, 1, INK); P(x + 38, y + 6, C.cheek); P(x + 42, y + 6, INK);
    R(x + 29, y + 2, 3, 12, C.pink); R(x + 27, y + 6, 2, 8, C.purple); R(x + 32, y - 1, 3, 2, C.pink);
    R(x + 39, y - 5, 2, 5, C.yellow); P(x + 40, y - 7, C.yellow); P(x + 40, y - 6, GOLD); P(x + 36, y - 2, WEISS);
    traeumer(c, x + 20, y + 14, t, SITZ);
  }
  function ballons(hx, hy, t, c) {
    if (kann(SZ_BALLONS)) { A.spr(SZ_BALLONS, hx, hy); traeumer(c, hx - 3, hy + 14, t, HAENG); return; }
    for (let i = 0; i < 5; i++) linie(hx + BALL_X[i] + 4, hy + BALL_Y[i] + 12, hx, hy, C.inkSoft);
    for (let i = 0; i < 5; i++) {
      const bx = hx + BALL_X[i], by = hy + BALL_Y[i], col = BALL[i];
      R(bx + 1, by, 8, 12, INK); R(bx, by + 1, 10, 10, INK); R(bx + 1, by + 1, 8, 10, col); R(bx + 2, by + 2, 2, 3, hell(col)); P(bx + 4, by + 12, col);
    }
    traeumer(c, hx - 3, hy + 14, t, HAENG);
  }
  function vogel(x, y, t, i) {              // Flügelschlag f = ⌊2t + i⌋ % 2
    const name = anim(SZ_VOGEL, t + i / 2);
    if (kann(name)) { A.spr(name, x, y); return; }
    const f = fl(t * 2 + i) % 2;
    R(x - 3, y - 1 + f, 3, 1, C.inkSoft); R(x + 1, y - 1 + f, 3, 1, C.inkSoft); P(x, y, C.inkSoft);
  }
  function cupcake(cx, gy, t, c) {
    const h = fl(t * 2) % 2;
    if (kann(SZ_CUPCAKE)) { A.spr(SZ_CUPCAKE, cx, gy); traeumer(c, cx - 6, gy - 44 - h, t, SITZ); return; }
    box(cx - 20, gy - 20, 40, 20, WAFFEL);
    for (let i = 0; i < 6; i++) R(cx - 16 + i * 6, gy - 19, 2, 18, WAFFEL_D);
    box(cx - 24, gy - 30, 48, 11, ROSA); box(cx - 18, gy - 38, 36, 9, ROSA); box(cx - 11, gy - 44, 22, 7, ROSA);
    R(cx - 22, gy - 29, 20, 1, ROSA_H); R(cx - 16, gy - 37, 14, 1, ROSA_H);
    P(cx - 14, gy - 25, C.yellow); P(cx - 2, gy - 27, C.blue); P(cx + 10, gy - 24, C.green); P(cx + 4, gy - 34, C.yellow);
    P(cx - 8, gy - 33, C.green); P(cx + 12, gy - 33, C.red); P(cx - 4, gy - 41, C.blue);
    box(cx + 3, gy - 51, 7, 7, C.red); P(cx + 4, gy - 50, ROSA_H); R(cx + 6, gy - 54, 1, 3, C.green);
    traeumer(c, cx - 6, gy - 44 - h, t, SITZ);
  }
  function gummi(x, y, i) {                 // i = 0–2: grün, orange, lila
    if (kann(SZ_GUMMI[i])) { A.spr(SZ_GUMMI[i], x, y); return; }
    const col = GUMMI[i];
    box(x, y, 7, 6, col); R(x + 1, y + 1, 2, 1, hell(col));
  }
  function wal(x, y, t, c) {               // 72×30, schaut nach rechts
    const name = anim(SZ_WAL, t);
    if (kann(name)) {
      A.spr(name, x, y);
      A.spr(anim(SZ_FONTAENE, t), x + 44, y + 1);          // Fontäne (frameTag, f = ⌊1,5t⌋ % 3)
      traeumer(c, x + 28, y + 3, t, SITZ);
      return;
    }
    const f = fl(t * 1.5) % 3, sw = fl(t * 2) % 2;
    R(x - 6, y + 4 + sw * 2, 9, 4, WAL); R(x - 6, y + 15 - sw * 2, 9, 4, WAL); R(x, y + 9, 8, 6, WAL);
    R(x + 8, y + 2, 50, 24, INK); R(x + 4, y + 6, 58, 16, INK); R(x + 60, y + 8, 7, 12, INK);
    R(x + 9, y + 3, 48, 22, WAL); R(x + 5, y + 7, 56, 14, WAL); R(x + 60, y + 9, 6, 10, WAL);
    R(x + 14, y + 19, 44, 5, BAUCH); R(x + 56, y + 16, 9, 3, BAUCH);
    R(x + 14, y + 3, 30, 1, WAL_H); R(x + 10, y + 5, 3, 1, WAL_H);
    P(x + 50, y + 10, INK); R(x + 51, y + 9, 2, 1, INK); P(x + 53, y + 10, INK); R(x + 52, y + 13, 2, 1, C.cheek);
    R(x + 55, y + 15, 7, 1, WAL_D); P(x + 54, y + 14, WAL_D);
    R(x + 34, y + 22, 9, 4, WAL_D);
    R(x + 44, y - 4 - f * 3, 2, 5 + f * 3, WEISS); R(x + 41, y - 7 - f * 3, 8, 2, WEISS);
    P(x + 39, y - 4 - f * 3, WEISS); P(x + 50, y - 4 - f * 3, WEISS); P(x + 38, y - 1 - f * 2, RING); P(x + 51, y - 1 - f * 2, RING);
    traeumer(c, x + 28, y + 3, t, SITZ);
  }
  function giraffe(x, y, t) {
    const name = anim(SZ_GIRAFFE, t);
    if (kann(name)) { A.spr(name, x, y); return; }
    const f = fl(t * 2.5) % 2;
    box(x + 2 + f, y + 40, 3, 12, GIR); box(x + 8 - f, y + 40, 3, 12, GIR); box(x + 14 + f, y + 40, 3, 12, GIR); box(x + 19 - f, y + 40, 3, 12, GIR);
    box(x, y + 28, 24, 14, GIR); box(x + 17, y + 6, 6, 24, GIR); box(x + 15, y, 12, 8, GIR);
    R(x + 4, y + 31, 4, 3, GIR_D); R(x + 12, y + 34, 4, 3, GIR_D); R(x + 18, y + 14, 3, 3, GIR_D); R(x + 19, y + 22, 2, 3, GIR_D);
    R(x + 17, y - 3, 1, 3, GIR_D); R(x + 21, y - 3, 1, 3, GIR_D); R(x + 22, y + 2, 2, 1, INK); P(x + 26, y + 5, INK); P(x + 24, y + 5, C.cheek);
  }
  function elefant(x, y, t, c) {          // 50×32, Rüssel hoch: Funkeldusche
    const name = anim(SZ_ELEFANT, t);
    if (kann(name)) A.spr(name, x, y);
    else {
      const f = fl(t * 2.5) % 2;
      box(x + 4 + f, y + 24, 6, 9, ELE); box(x + 12 - f, y + 24, 6, 9, ELE); box(x + 24 + f, y + 24, 6, 9, ELE); box(x + 31 - f, y + 24, 6, 9, ELE);
      box(x, y + 8, 38, 20, ELE); R(x + 2, y + 9, 30, 1, hell(ELE)); P(x - 1, y + 12, ELE_D); P(x - 2, y + 13, ELE_D);
      box(x + 32, y + 2, 16, 18, ELE); R(x + 29, y + 5, 7, 12, ELE_D); R(x + 30, y + 6, 5, 10, ROSA_H);
      R(x + 40, y + 8, 2, 1, INK); P(x + 43, y + 12, C.cheek);
      R(x + 46, y + 12, 4, 6, ELE); R(x + 48, y + 6 - f, 3, 7, ELE); P(x + 47, y + 17, INK);
    }
    traeumer(c, x + 18, y + 9, t, SITZ);
    for (let k = 0; k < 4; k++) {
      const p = (t * 0.9 + k * 0.25) % 1;
      stern(rd(x + 50 + (k - 1.5) * 6 * p), rd(y + 3 - p * 22), BUNT[k], k % 2 === 0);
    }
  }
  function pinguin(x, y, t) {
    const w = rd(sin(t * 5));
    x += w;                                   // Watscheln = Versatz
    if (kann(SZ_PINGUIN)) { A.spr(SZ_PINGUIN, x, y); return; }
    R(x + 1, y, 8, 16, INK); R(x, y + 2, 10, 12, INK); R(x + 1, y + 1, 8, 14, PINGU); R(x + 2, y + 5, 6, 9, WEISS);
    P(x + 3, y + 3, WEISS); P(x + 6, y + 3, WEISS); R(x + 4, y + 5, 2, 1, C.orange); R(x + 1, y + 16, 3, 1, C.orange); R(x + 6, y + 16, 3, 1, C.orange);
  }
  function hase(x, y, t) {
    const h = rd(Math.abs(sin(t * 3)) * 5);
    y -= h;                                   // Hüpfen = Versatz
    if (kann(SZ_HASE)) { A.spr(SZ_HASE, x, y); return; }
    R(x + 1, y + 3, 9, 7, INK); R(x + 2, y + 4, 7, 5, WEISS); R(x + 6, y - 3, 2, 6, WEISS); R(x + 8, y - 2, 2, 5, WEISS); P(x + 7, y - 1, C.pink);
    P(x + 8, y + 5, INK); P(x + 9, y + 6, C.pink); P(x + 1, y + 4, WEISS);
  }

  // -- die sieben Szenen
  function traumHupfer(sz, t, x, y, w, h, hoehe) {
    if (!sz || !sz.effekte) return 0;
    for (let i = sz.effekte.length - 1; i >= 0; i--) {
      const e = sz.effekte[i], dt = sz.t0 + t - e.t;
      if (dt < 0 || dt > 1 || e.x < x - 6 || e.x > x + w + 6 || e.y < y - 6 || e.y > y + h + 6) continue;
      return rd(sin(dt * Math.PI) * hoehe);
    }
    return 0;
  }
  function szeneSchloss(W, H, t, c) {
    baender(BAENDER[M_SCHLOSS], 0, H, W);
    kacheln(sp('s_fern'), t * 3, rd(H * 0.36), W);
    kacheln(sp('s_mitte'), t * 7, rd(H * 0.12), W);
    schloss(rd(W / 2), H - 26 + rd(sin(t * 0.9) * 2), t, c);
    kacheln(sp('s_nah'), t * 16, H - 24, W);
  }
  function szeneMeer(W, H, t, c, sz) {
    const gy = H - 30;
    baender(BAENDER[M_MEER], 0, gy, W);
    kacheln(sp('m_fern'), t * 3, gy - 40, W);
    kacheln(sp('m_mitte'), t * 8, gy - 46, W);
    R(0, gy, W, H - gy, SAND); R(0, gy, W, 1, SAND_D);
    for (let i = 0; i < 10; i++) {
      const bx = rd(((i * 0.137 + 0.05) % 1) * W), by = rd(H - ((t * (10 + i * 2) + i * 37) % (H + 20)));
      R(bx, by, 2, 2, RING); P(bx, by, WEISS);
    }
    const cx = rd(W / 2), cy = rd(H * 0.46) + rd(sin(t * 1.1) * 2);
    blase(cx - 30, cy, t, c);
    for (let i = 0; i < 4; i++) {
      const fx = cx + FISCH_X[i], fy = cy + FISCH_Y[i] + rd(sin(t * 2 + i));
      fisch(fx, fy - traumHupfer(sz, t, fx - 4, fy, 15, 7, 9), i, t);
    }
    kacheln(sp('m_nah'), t * 18, H - 30, W);
  }
  function szeneEinhorn(W, H, t, c, sz) {
    const gy = H - 34;
    baender(BAENDER[M_EINHORN], 0, gy, W);
    kacheln(sp('e_bogen'), t * 2, rd(H * 0.1), W);
    kacheln(sp('e_huegel'), t * 6, gy - 40, W);
    R(0, gy, W, H - gy, C.grass); R(0, gy, W, 2, C.grassLight);
    const ux = rd(W / 2) - 22, uy = gy - 34 + rd(sin(t * 6));
    for (let k = 0; k < 6; k++) stern(ux - 4 - k * 9 - rd((t * 30) % 9), uy + 16 + rd(sin(t * 3 + k) * 3), RB_COL[k], k === 0);
    einhorn(ux, uy - traumHupfer(sz, t, ux, uy, 46, 36, 9), t, c);
    kacheln(sp('e_nah'), t * 20, H - 16, W);
  }
  function szeneBallons(W, H, t, c, sz) {
    baender(BAENDER[M_BALLONS], 0, H, W);
    kacheln(sp('b_felder'), t * 2, H - 34, W);
    kacheln(sp('b_mitte'), t * 6, rd(H * 0.5), W);
    for (let i = 0; i < 3; i++) {
      const bx = rd(((W * (0.2 + i * 0.3) - t * 14) % (W + 40) + W + 40) % (W + 40)) - 20;
      vogel(bx, rd(H * (0.18 + i * 0.09)), t, i);
    }
    const bx = rd(W / 2) + rd(sin(t * 1.1) * 3), by = rd(H * 0.5) + rd(sin(t * 0.8) * 2);
    ballons(bx, by - traumHupfer(sz, t, bx - 18, by - 52, 48, 65, 12), t, c);
    const g = A.g();
    g.globalAlpha = ALPHA * 0.85;
    kacheln(sp('s_nah'), t * 14, H - 22, W);
    g.globalAlpha = ALPHA;
  }
  function szeneSuess(W, H, t, c) {
    const gy = H - 30;
    baender(BAENDER[M_SUESS], 0, gy, W);
    kacheln(sp('z_kugeln'), t * 2, gy - 58, W);
    kacheln(sp('z_lollis'), t * 6, gy - 44, W);
    R(0, gy, W, H - gy, KARAMELL); R(0, gy, W, 3, GLASUR);
    for (let x = 6; x < W; x += 23) R(x, gy + 3, 2, 2 + (x % 3), GLASUR);
    const cx = rd(W / 2);
    cupcake(cx, gy + 2, t, c);
    for (let i = 0; i < 3; i++) {
      const h = rd(Math.abs(sin(t * 3 + i * 1.7)) * 7);
      gummi(cx - 52 + i * 40 + (i === 2 ? 30 : 0), gy - 6 - h, i);
    }
    kacheln(sp('z_nah'), t * 18, H - 14, W);
  }
  function szeneWal(W, H, t, c, sz) {
    const hy = rd(H * 0.5);
    baender(BAENDER[M_WAL], 0, hy, W);
    baender(SEE, hy, H, W);
    kacheln(sp('w_insel'), t * 2, hy - 25, W);
    for (let k = 0; k < 4; k++) kacheln(sp('w_wellen'), t * (6 + k * 4), hy + 8 + k * rd((H - hy) / 5), W);
    const p = (t % 5) / 1.2;
    if (p < 1) {
      const fx = rd(W * 0.78 + p * 30), fy = rd(hy + 22 - sin(p * Math.PI) * 24);
      R(fx, fy, 5, 3, C.orange); P(fx - 1, fy + 1, C.orange); P(fx + 4, fy, INK);
    }
    const wx = rd(W / 2) - 36, wy = hy + 12 + rd(sin(t * 1.2) * 2);
    wal(wx, wy - traumHupfer(sz, t, wx - 6, wy - 5, 80, 32, 7), t, c);
    R(0, wy + 22, W, 3, SEE[3]);
    kacheln(sp('w_wellen'), t * 16, wy + 22, W);
    kacheln(sp('w_nah'), t * 22, H - 12, W);
  }
  function szeneTiere(W, H, t, c, sz) {
    const gy = H - 30;
    baender(BAENDER[M_TIERE], 0, gy, W);
    kacheln(sp('t_baeume'), t * 2, gy - 44, W);
    kacheln(sp('t_zaun'), t * 7, gy - 14, W);
    R(0, gy, W, H - gy, C.grass); R(0, gy, W, 2, C.grassLight);
    const cx = rd(W / 2);
    giraffe(cx - 78, gy - 52 - traumHupfer(sz, t, cx - 78, gy - 52, 28, 52, 4), t);
    elefant(cx - 24, gy - 32 - traumHupfer(sz, t, cx - 24, gy - 32, 50, 32, 5), t, c);
    pinguin(cx + 36, gy - 17 - traumHupfer(sz, t, cx + 36, gy - 17, 10, 17, 8), t);
    hase(cx + 60, gy - 10 - traumHupfer(sz, t, cx + 60, gy - 18, 11, 18, 9), t);
    kacheln(sp('t_nah'), t * 20, H - 12, W);
  }
  const SZENEN = [szeneSchloss, szeneMeer, szeneEinhorn, szeneBallons, szeneSuess, szeneWal, szeneTiere];

  // Das Kind malt mit dem Finger eine kleine Reaktion IN die laufende Geschichte. Jede Welt
  // reagiert anders; keine Punkte, keine Pflicht, kein Verlassen durch versehentlichen Tipp.
  function traumEffekte(g, sz, m, zeit, alpha) {
    if (!sz || !sz.effekte) return;
    for (const e of sz.effekte) {
      const dt = zeit - e.t;
      if (dt < 0 || dt > 1.8) continue;
      g.globalAlpha = alpha * Math.min(1, (1.8 - dt) * 2.5);
      for (let i = 0; i < 5; i++) {
        const x = e.x + rd((i - 2) * (3 + dt * 3));
        const y = e.y - rd(dt * (10 + i * 2)) + (i % 2) * 5;
        if (m === M_MEER || m === M_WAL) {
          const r = 2 + i % 2;
          R(x - r, y - r, r * 2 + 1, 1, RING); R(x - r, y + r, r * 2 + 1, 1, RING);
          R(x - r, y - r + 1, 1, r * 2 - 1, RING); R(x + r, y - r + 1, 1, r * 2 - 1, RING);
          P(x - r + 1, y - r + 1, WEISS);
        } else if (m === M_BALLONS) {
          const col = BALL[i];
          R(x - 2, y - 3, 5, 6, col); P(x - 1, y - 2, WEISS); R(x, y + 3, 1, 4, WEISS);
        } else if (m === M_TIERE || m === M_EINHORN) {
          const col = m === M_EINHORN ? RB_COL[i] : C.pink;
          R(x - 2, y - 1, 2, 2, col); R(x + 1, y - 1, 2, 2, col);
          R(x - 2, y + 1, 5, 1, col); R(x - 1, y + 2, 3, 1, col); P(x, y + 3, col);
        } else {
          stern(x, y, m === M_SUESS ? RB_COL[i] : GOLD, i % 2 === 0);
        }
      }
    }
  }

  function szene(g, S, V) {
    const sz = S && S._traeume ? S._traeume.szene : null;
    const m = sz ? motivZahl(sz.m) : 0;
    const W = rd((V && V.viewW) || 352), H = rd((V && V.H) || PS.H);
    const t = sz ? Math.max(0, S.time - sz.t0) : 0;
    let a = U.clamp(t / AUF, 0, 1);
    if (sz && sz.zu >= 0) a = Math.min(a, U.clamp(1 - (S.time - sz.zu) / ZU, 0, 1));
    if (a <= 0) return;
    const c = sz && sz.wer ? findChar(S, sz.wer) : null;
    ALPHA = a;
    g.globalAlpha = a;
    SZENEN[m](W, H, t, c, sz);
    funkeln(W, H, t);
    traumEffekte(g, sz, m, S.time, a);
    g.globalAlpha = 1;
    ALPHA = 1;
  }

  // ---- Album-Sticker (weich): Wolke mit Traumbild, grau = noch nicht gesehen; Bild traeume:sticker.<motiv|grau>
  function sticker(m, x, y, grau) {
    x = rd(x); y = rd(y);
    if (bildSpr(grau ? STICKER_GRAU : STICKER[m] || STICKER[0], x, y)) return;
    R(x + 2, y + 1, 12, 13, grau ? '#a9a3b8' : WOLKE_R); R(x + 1, y + 2, 14, 11, grau ? '#a9a3b8' : WOLKE_R);
    R(x + 2, y + 2, 12, 11, grau ? '#ddd8e6' : WOLKE);
    if (!grau) miniBild(m, x + 2, y + 4, 0);
  }

  // ---- Klänge (sehr leise, C-Dur-Pentatonik, weich ein- und ausklingend)
  // Tonfolge: Frequenzen fs nacheinander im Abstand dt, o = Grundform (v wird mit der Lautstärke multipliziert)
  function folge(A2, c, d, t, fs, dt, p, v, o) {
    let end = t;
    for (let i = 0; i < fs.length; i++) end = A2.T(c, d, t + i * dt, { w: o.w, f: fs[i] * p, a: o.a, r: o.r, v: o.v * v, vib: o.vib });
    return end;
  }
  const SANFT = { a: 0.02, r: 0.55, v: 0.05, vib: [5, 4] }, HARFE = { w: 'triangle', a: 0.01, r: 0.55, v: 0.055 };
  const WACH = { a: 0.01, r: 0.35, v: 0.07, vib: [6, 5] }, KLING = { a: 0.004, r: 0.32, v: 0.045, vib: [10, 6] };
  const F_WOLKE = [784, 880, 1047], F_AUF = [523, 587, 659, 784, 880, 1047], F_ZU = [1047, 880, 784, 659];
  const F_WACH = [659, 784, 1047], F_LAMPE = [1568, 2093], F_ERZ = [523, 659, 784];
  const sounds = {
    [K_WOLKE]: (A2, c, d, t, p, v) => folge(A2, c, d, t, F_WOLKE, 0.14, p, v, SANFT),
    [K_AUF]: (A2, c, d, t, p, v) => folge(A2, c, d, t, F_AUF, 0.07, p, v, HARFE),
    [K_ZU]: (A2, c, d, t, p, v) => folge(A2, c, d, t, F_ZU, 0.08, p, v * 0.9, HARFE),
    [K_WACH]: (A2, c, d, t, p, v) => folge(A2, c, d, t, F_WACH, 0.12, p, v, WACH),
    [K_LAMPE]: (A2, c, d, t, p, v) => folge(A2, c, d, t, F_LAMPE, 0.08, p, v, KLING),
    [K_ERZ]: (A2, c, d, t, p, v) => folge(A2, c, d, t, F_ERZ, 0.11, p, v, SANFT),
    [K_KISSEN](A2, c, d, t, p, v) {
      A2.N(c, d, t, { ft: 'lowpass', f: 700 * p, q: 0.7, a: 0.01, r: 0.2, v: 0.3 * v });
      return A2.T(c, d, t, { f: 260 * p, f2: 180 * p, gl: 0.15, a: 0.01, r: 0.18, v: 0.07 * v });
    },
  };

  const on = {
    objectUseEnd(e) { if (e && e.c && e.o && !e.interrupted) merke(e.c, motivVonTyp(e.o.type), 1); },
    petPetted(e) { if (e && e.c) merke(e.c, e.pet && /fisch/.test(String(e.pet.species)) ? M_MEER : M_TIERE, 1); },
    locationEnter(e) { if (e && e.e && typeof e.to === 'string') merke(e.e, motivVon(e.to), 2); },
    itemUsed(e) { if (e && e.c) merke(e.c, motivVon(e.item), 1); },
    actionChosen(e) { if (e && e.c && e.action !== A_ERZAEHLEN) merke(e.c, motivVon(e.action), 1); },
    dayStart(e) {   // neuer Tag, neue Erlebnisse
      for (const c of e.S.chars) { const d = cpeek(c); if (d) for (let i = 0; i < NM; i++) d.tag[i] = 0; }
    },
    nightStart(e) {   // unerzählte Träume vom Vortag sind vergessen
      for (const c of e.S.chars) { const d = cpeek(c); if (d && !(traumVon(c) >= 0)) d.erzaehlen = -1; }
    },
    activated() {   // Sticker beim Album anmelden (weich)
      const al = PS.Packs.api('album');
      if (!al || typeof al.registriere !== 'function') return;
      for (let m = 0; m < NM; m++) al.registriere({ id: n(MOTIVE[m]), draw: stickerZeichner(m) });
    },
  };
  function stickerZeichner(m) { return function (x, y, grau) { sticker(m, x, y, grau); }; }
  for (const z of FREMD) { const w = z.split(' '); for (let i = 1; i < w.length; i++) on[w[i]] = fremd(+w[0]); }

  PS.Packs.register({
    id: ID, version: 1, title: 'Traumreisen', canDisable: true,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['traeume:bild', 'traeume:sticker', 'traeume:szene'],
    coreApi: 2,
    optional: ['album', 'gefuehle', 'miteinander', 'sternenhimmel'],

    types: {
      [T_WOLKE]: {
        w: 22, h: 16, wall: 30, movable: false, layer: PS.LAYER.SMALL, place: 'beides',
        state: { wer: '', motiv: 0, seit: -99 }, persist: ['wer', 'motiv', 'seit'], tags: ['traum'],
        // HD: Stufe nach Alter (klein, halb, voll), Traumbild als overlay. Zeichnet der Hook sie gerade über der
        // Nacht, liefert sprite false (plan/04: bewusst nichts zeichnen, auch kein draw; Wippen nur im Hook).
        sprite(o, S) { return hookHat(S, o) ? false : wolkeName(wolkeAlter(o.state, S ? S.time : 0)); },
        spriteStates: ['halb', 'klein'],
        overlay(x, y, w, h, s, S) {
          const t = S ? S.time : 0;
          if (wolkeName(wolkeAlter(s, t)) === W_VOLL) miniBild(motivZahl(s.motiv), x + 5, y + 3, t);
        },
        draw(x, y, w, h, s, S) {                   // Rückfall ohne Bild (bis H3); den Hook-Fall regelt sprite false
          const t = S ? S.time : 0;
          wolke(rd(x), rd(y) + wippen(t, x), motivZahl(s.motiv), t, wolkeAlter(s, t));
        },
        tap: wolkeTippen,
      },
      [T_KISSEN]: {
        w: 22, h: 8, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        state: { farbe: 0 }, persist: ['farbe'], tags: ['kissen', 'weich', 'schlafen'],
        catalog: { group: 'schlafen', order: 72, price: 5 },
        sprite(o) { return kissenName(o.state); },
        spriteStates: KFARBE.concat(KFARBE.map((f) => f + '.gedrueckt')),
        draw: kissenZeichnen, tap: kissenTippen,
        use: {
          ads: { energy: 6, fun: 2 }, dur: 14, pose: P_DOESEN, slots: [11], sitY: 5, stages: GEHER, sfx: K_KISSEN,
          appeal(S) { return PS.Cal.daylight(S) < 0.35 ? 0.2 : PS.Cal.phase(S) === 'tag' ? 1.2 : 0.8; },
        },
      },
      [T_LAMPE]: {
        w: 16, h: 12, wall: 34, movable: true, layer: PS.LAYER.WALL, place: 'innen',
        state: { motiv: 0 }, persist: ['motiv'], tags: ['nachtlicht', 'traum', 'schlafen'],
        catalog: { group: 'schlafen', order: 73, price: 4 },
        // HD: ruhig oder 1,5 s Funkeln nach dem Antippen (frameTag), Traumbild als overlay im Fenster bei (2, 2)
        sprite(o, S) { return lampeName(o.state, S ? S.time : 0); },
        spriteStates: ['zeigen'],
        overlay(x, y, w, h, s, S) { miniBild(motivZahl(s.motiv), x + 2, y + 2, S ? S.time : 0); },
        draw(x, y, w, h, s, S) { lampe(x, y, s, S ? S.time : 0); },
        glow: lampeLeuchtet,
        tap: lampeTippen,
      },
    },
    poses: posen,
    actions: { [A_ERZAEHLEN]: aktionErzaehlen },
    // Partikel: Bild p.traeume:<name> (Pivot = Mitte, Halbpixel), sonst Rechtecke; ein Sternchen mit eigener Farbe
    // (p.color) bleibt Code
    particles: {
      [T_STERN](Ax, p, x, y) {
        if (!p.color && kann(PN_STERN)) { A.spr(PN_STERN, p.x, p.y, false, 'mitte'); return; }
        const col = p.color || GOLD; R(x - 1, y, 3, 1, col); R(x, y - 1, 1, 3, col); P(x, y, WEISS);
      },
      [T_PUSTE](Ax, p, x, y) {
        if (kann(PN_PUSTE)) { A.spr(PN_PUSTE, p.x, p.y, false, 'mitte'); return; }
        R(x - 2, y, 4, 2, WOLKE); R(x - 1, y - 1, 2, 1, WOLKE);
      },
    },
    icons: {
      [I_WOLKE]: { rows: ['....y..', '...yyy.', '.ww.y..', 'wwwww..', 'wwwwwww', '.lllll.', '.......'],
        pal: { w: '#e6defa', l: '#a593e0', y: '#f7d354' } },
    },
    sounds,
    render: [
      { id: n('wolken'), z: PS.Z.BUBBLES + 2, loc: null, draw: hookWolken },
    ],
    ui: {
      modes: { [MODUS]: modus },
      settings: { wolken: { label: 'Traumwolken über Schlafenden', type: 'toggle', default: true } },
    },
    on,
    tick(S) {   // Szene nach dem Ausblenden schließen
      const r = S._traeume, sz = r && r.szene;
      if (sz && sz.zu >= 0 && S.time - sz.zu >= ZU && PS.UI.mode() === MODUS) PS.UI.popMode();
    },
    tickSlow,
    save: { sanitize(d) { return sanitize(d); } },
    tune: TUNE,
    api: {
      MOTIVE: MOTIVE.slice(),
      traeumt: (a, b) => traumVon(b && b.needs ? b : a) >= 0,   // (c) oder (S, c), wie sternenhimmel fragt
      traumVon: (c) => { const m = traumVon(c); return m >= 0 ? MOTIVE[m] : null; },
      erzaehlbar: (c) => { const m = erzaehlbar(c); return m >= 0 ? MOTIVE[m] : null; },
      zeigen(S, motiv, c) { const m = typeof motiv === 'string' ? MOTIVE.indexOf(motiv) : motiv; return zeigen(S, m >= 0 ? m : 0, c || null); },
      miniBild(x, y, motiv, t) { miniBild(typeof motiv === 'string' ? Math.max(0, MOTIVE.indexOf(motiv)) : motivZahl(motiv), rd(x), rd(y), t || 0); },
      letzte: (S) => daten(S).zuletzt.map((m) => MOTIVE[m]),
    },
  });
})(globalThis.PS = globalThis.PS || {});
