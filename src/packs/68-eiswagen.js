// Pack „Eiswagen & Straßenbesuch“ (eiswagen, Welle 5, M). Kein neuer Ort: Besuch im Garten von zuhause.
//
// ENTWURF (01 hat für Welle 5 keinen Block; aufgebaut nach 01 §1/§2, vergleichbar mit #7 besuch und #2 geld)
// *An warmen Tagen bimmelt es auf der Straße: Der Eiswagen fährt vor und hält am Garten. Alle laufen hinaus,
//  das Kind wählt an der Sortentafel die Sorte, und jede Figur bekommt eine Waffel mit Kugel. Das Eis tropft
//  niedlich und wird gleich geschleckt. Manchmal kommt statt des Eiswagens der Ballonmann oder der
//  Seifenblasenmann vorbei.*
//
// Ablauf eines Besuchs (S.ext.eiswagen.besuch): kommt (fährt bzw. läuft von rechts herein, Glöckchen) → da
// (≈ 70 Spielsekunden, Gefühl „aufgeregt“ für alle im Haus) → geht (fährt nach rechts davon; wartet, bis niemand
// mehr am Wagen steht). Der Besucher ist ein Objekt, das der Kern über PS.World.addObject anlegt und am Ende über
// removeObject wieder abholt. Er steht bei x ≥ 430, also nie vor der Haustür (Belegungsplan: x 359–382 frei)
// und nie im Garagenstreifen 504–550. Er bleibt ein Objekt (eins für ≈ 75 s), solange der Kern für Render-Hooks
// keinen Treffertest hat: Antippen (Sorte) und Figur-auf-Wagen-Ziehen brauchen ihn.
// Wann: Frühling und Sommer (PS.Cal.season), trocken (PS.Env.weather klar/wolkig/wind), warm (PS.Env.temp ≥ 12),
// nur bei Tag. Jeden warmen Tag ein Besuch am Nachmittag (14–16 Uhr), dazu oft ein zweiter am Vormittag
// (10–11 Uhr). Eiswagen etwa jedes zweite Mal, sonst Ballon- oder Seifenblasenmann. Kein Besuch bei Regen,
// Schnee, im Herbst und Winter oder nachts; fängt es an zu regnen, fährt der Besucher freundlich weiter.
//
// Ding (B×H)            | Aussehen                                   | Tippen (ohne Figur)              | Mit Figur                      | Bed.
// wagen 44×30 (Besuch)  | Mint-Eiswagen, Markise, Verkäufer mit       | Sorte wechselt (Tafel + Dach-    | Eis holen: Waffel in die Hand   | H S
//                       | Papierhut in der Klappe, Sortentafel,      | eis), Glöckchen, Funkeln         | (1 Münze, sonst geschenkt)      |
//                       | großes Eis auf dem Dach                    |                                  |                                |
// ballonmann 24×44      | Verkäufer mit Sonnenhut und 4 Ballons      | Ballons hüpfen, nächste Farbe     | Ballon in der Farbe (1 Münze)   | S
// seifenmann 28×40      | Verkäufer mit Kappe, Pustering, Eimer;      | großer Schwall Seifenblasen       | hüpfen und Blasen fangen        | S
//                       | Blasen schweben                            |                                  |                                |
// ballon_rot/blau/gelb/gruen 8×26 | abgestellter Ballon mit Gewicht   | wippt, quietscht                  | mit dem Ballon tanzen; Ding     | S
// Hand-Dinge: eis_erdbeere, eis_schoko, eis_vanille, eis_regenbogen (Hunger + Spaß, wird gegessen, tropft),
// ballon_rot/blau/gelb/gruen (Spaß; abstellbar als gleichnamiges Objekt, Tag 'ding').
// Durchwechseln: Wagen antippen = nächste Sorte; Ballonmann antippen = nächste noch vorhandene Farbe.
// Aktionen: eiswagen:hinlaufen (alle laufen zum Besuch; Wunsch), eiswagen:eis_essen (Eis in der Hand wird gleich
// geschleckt; Routine), eiswagen:zusammen (nur Miteinander-Rad: „komm, wir holen Eis“).
// Posen: eiswagen:kaufen, eiswagen:schlecken (tropft), eiswagen:huepfen (Blasen fangen), eiswagen:ballon_tanzen.
// Töne (eiswagen:…): ice_bell, menu_flip, ice_scoop, ice_lick, van_engine, balloon_squeak, bubble_blow, bubble_pop.
// Partikel: eiswagen:tropfen, eiswagen:seifenblase, eiswagen:streusel. Symbol: eiswagen:eis (Rad).
// Geld sanft (PS.Wallet): Eis und Ballon je 1 Münze; reicht es nicht, schenkt es der Verkäufer (Herzchen,
// nie ein „Nein“). Geld „aus“ oder ohne Pack geld: alles gratis. Seifenblasen sind immer gratis.
// Gefühle (PS.Feelings, ohne gefuehle neutral): aufgeregt (Besuch kommt), gluecklich (Eis), verspielt (Ballon,
// Blasen). Elternmenü: „Eiswagen und Straßenbesuch“ (oft / ab und zu / aus), „Eiswagen jetzt kommen lassen“.
//
// Bietet: Ereignisse eiswagen:kommt {S, o, art}, eiswagen:geht {S, o, art}, eiswagen:eis {S, c, o, sorte, wie},
// eiswagen:ballon {S, c, o, farbe, wie}, eiswagen:ballonDavon {S, o, still}; api: rufen(S, art), besuch(S),
// istEis(item), istBallon(item), SORTEN, FARBEN, ARTEN, losfliegen(S, o), ballonKarten(S), filterAufraeumen, FLUG.
// Aufräumen (plan/07 §3): abgestellte Ballons fliegen ab dem nächsten Tag davon (siehe „Ballons fliegen davon“). Nutzt: PS.World.addObject/removeObject, PS.Sim (walkTo busy give useItem puff sfx say isVisible
// findObj findChar Cmd), PS.Loc.of/get/home, PS.Cal (season time daylight), PS.Env (weather temp), PS.Wallet,
// PS.Feelings, PS.Settings, PS.Life.stage; Ereignisse dayStart, weatherChange, nightStart.
// Optional (nur Dienste bzw. Rad): geld, gefuehle, wetter, miteinander.
// HD-Sprites (plan/04 §5, Blatt src/packs/68-eiswagen/art/eiswagen.*, Frame-Liste im Kopf von art-src/eiswagen.mjs):
// alle 7 Typen mit sprite. Besucher und abgestellte Ballons zeichnet der Kern, auch beim Fahren und Laufen
// (spriteOpts: Versatz fahrt·WEG, Wippen, Spiegeln beim Wegfahren); Ballonmann (Strauß) und Seifenmann (Blasen)
// setzen per overlay Teil-Frames darüber. Hand-Dinge (items.sprite, item.*; der Ballon wählt die Schnurlänge nach
// der Figurgröße, damit er über dem Kopf schwebt), Tropf-Overlay (pose.*.over), Partikel (p.*) und Rad-Symbol
// (icon.*) kommen aus Frames; die alten Rechtecke (draw) bleiben als Rückfall ohne Bilddaten, bis H3 sie löscht.
// Offene Kern-Wünsche: keine (später: Render-Hook mit Treffertest, K17 Nr. 3; PS.Wallet.sanft, K18).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'eiswagen';
  const N = (k) => ID + ':' + k;

  // Zahlen für den Integrator (99-abstimmung)
  const TUNE = {
    eisPreis: 1, ballonPreis: 1,
    dauer: 70,            // Spielsekunden, die ein Besucher bleibt
    fahrzeit: 3,          // Sekunden für Hereinfahren und Wegfahren
    hinScore: 70,         // eiswagen:hinlaufen (Eis, Kinder bei Ballon und Blasen)
    hinScoreGross: 20,    // Erwachsene bei Ballon und Blasen
    essenScore: 75,       // eiswagen:eis_essen
    zweiterBesuch: 0.25,  // Wahrscheinlichkeit für einen Vormittagsbesuch (Einstellung „oft“)
    seltenBesuch: 0.4,    // Wahrscheinlichkeit für einen Nachmittagsbesuch (Einstellung „ab und zu“)
  };

  const WAGEN = N('wagen'), BALLONMANN = N('ballonmann'), SEIFENMANN = N('seifenmann');
  const KAUFEN = N('kaufen'), SCHLECKEN = N('schlecken'), HUEPFEN = N('huepfen'), TANZEN = N('ballon_tanzen');
  const TROPFEN = N('tropfen'), BLASE = N('seifenblase'), STREUSEL = N('streusel');
  const HIN = N('hinlaufen');
  const S_BELL = N('ice_bell'), S_FLIP = N('menu_flip'), S_SCOOP = N('ice_scoop'), S_LICK = N('ice_lick');
  const S_ENGINE = N('van_engine'), S_SQUEAK = N('balloon_squeak'), S_BLOW = N('bubble_blow'), S_POP = N('bubble_pop');

  // Besucherarten → Typ, Halteplatz (nie vor der Haustür: x 359–382 bleibt frei), Weg beim Hereinfahren
  const ARTEN = ['eis', 'ballon', 'seifen'];
  const TYP = { eis: WAGEN, ballon: BALLONMANN, seifen: SEIFENMANN };
  const ART_VON = { [WAGEN]: 'eis', [BALLONMANN]: 'ballon', [SEIFENMANN]: 'seifen' };
  const STOP_X = { eis: 430, ballon: 440, seifen: 436 };
  const WEG = { [WAGEN]: 64, [BALLONMANN]: 44, [SEIFENMANN]: 44 };
  const PHASEN = ['kommt', 'da', 'geht'];
  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const KLEIN = { kleinkind: 1, kind: 1, teen: 1 };

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt, nie im Bild)
  const sh = (c, t) => U.mix(c, C.ink, t || 0.28);
  const li = (c, t) => U.mix(c, C.white, t || 0.4);
  const WAFFEL = '#e8b46a', WAFFEL_D = sh(WAFFEL);
  const MINT = U.mix(C.teal, C.white, 0.5), MINT_D = sh(MINT, 0.2), MINT_L = li(MINT, 0.5);
  const ROSA = C.pink, ROSA_D = sh(C.pink, 0.2);
  const INNEN = U.mix(C.lightWarm, C.inkSoft, 0.25);
  const GELB_HELL = '#fff3b0';
  const HAUT = ['#f6d0b1', '#c98e62', '#e2a982'];
  const BLASE_COL = [U.mix('#cfefff', C.pink, 0.25), '#cfefff', U.mix('#cfefff', C.yellow, 0.3)];
  const BLASE_IN = '#eef9ff';
  const STREU = [C.red, C.yellow, C.blue, C.green, C.pink];
  const MINZ = '#8fdcc0';

  // Eissorten (Durchwechseln an der Tafel); jede Sorte ist ein eigenes Hand-Ding
  const SORTEN = [
    { id: 'erdbeere', col: C.pink, dunkel: sh(C.pink, 0.22), hell: '#ffd0e4' },
    { id: 'schoko', col: '#a8744c', dunkel: sh('#a8744c', 0.25), hell: li('#a8744c', 0.35) },
    { id: 'vanille', col: '#fff0b8', dunkel: '#e8cf86', hell: C.white },
    { id: 'regenbogen', col: '#c9b6f2', dunkel: sh('#c9b6f2', 0.2), hell: C.white, bunt: true },
  ];
  for (const s of SORTEN) s.item = N('eis_' + s.id);
  // Ballonfarben: Bit i in state.n = Ballon i noch da
  const FARBEN = [
    { id: 'rot', col: C.red }, { id: 'blau', col: C.blue }, { id: 'gelb', col: C.yellow }, { id: 'gruen', col: C.green },
  ];
  for (const f of FARBEN) { f.item = N('ballon_' + f.id); f.hell = li(f.col, 0.5); f.dunkel = sh(f.col, 0.25); }
  const VOLL = (1 << FARBEN.length) - 1;

  // Nachschlagen ohne Allokation (Zeichnen, Posen)
  const EIS_VON = {}, BALLON_VON = {};
  for (const s of SORTEN) EIS_VON[s.item] = s;
  for (const f of FARBEN) BALLON_VON[f.item] = f;
  const istEis = (id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(EIS_VON, id);
  const istBallon = (id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(BALLON_VON, id);

  // ---------------------------------------------------------------------------
  // Spielstand S.ext.eiswagen (auch Initialisierer, 02 §4.14)
  function zahl(v, a, b, d) { return typeof v === 'number' && isFinite(v) ? U.clamp(Math.floor(v), a, b) : d; }
  function besuchOk(b) {
    if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
    if (ARTEN.indexOf(b.art) < 0 || typeof b.obj !== 'string' || !b.obj) return null;
    return {
      nr: zahl(b.nr, 0, 1e6, 0), art: b.art, obj: b.obj.slice(0, 80),
      phase: PHASEN.indexOf(b.phase) >= 0 ? b.phase : 'geht',
      t: typeof b.t === 'number' && isFinite(b.t) ? U.clamp(b.t, 0, 1e5) : 0,
    };
  }
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const plan = [];
    if (Array.isArray(d.plan)) {
      for (const p of d.plan) {
        if (plan.length >= 3) break;
        if (p && typeof p === 'object' && ARTEN.indexOf(p.art) >= 0) plan.push({ h: zahl(p.h, 0, 23, 15), art: p.art });
      }
    }
    return {
      besuche: zahl(d.besuche, 0, 1e6, 0), eis: zahl(d.eis, 0, 1e6, 0), ballons: zahl(d.ballons, 0, 1e6, 0),
      planTag: typeof d.planTag === 'number' && isFinite(d.planTag) ? Math.floor(d.planTag) : -1,
      plan, besuch: besuchOk(d.besuch),
      // Ballon-Postkarten (plan/07 §3): fällige Spieltage, höchstens 3
      karten: Array.isArray(d.karten) ? d.karten.filter((t) => typeof t === 'number' && isFinite(t)).slice(0, 3).map((t) => Math.floor(t)) : [],
    };
  }
  const daten = (S) => S.ext[ID];
  // Pro Figur: c.ext.eiswagen = { nr } (Besuch, bei dem sie schon etwas bekommen hat)
  function bedient(c, b) {
    const e = c && c.ext && c.ext[ID];
    return !!(b && e && e.nr === b.nr);
  }
  // c.ext fehlt bei der Startfamilie bis zum ersten Laden (core-v2, initChar legt es nicht an)
  function merken(c, b) { if (b) (c.ext || (c.ext = {}))[ID] = { nr: b.nr }; }

  // ---------------------------------------------------------------------------
  // Kleine Helfer
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const ortVon = (e) => (e && e.loc) || PS.Loc.home;
  const stufe = (c) => PS.Life.stage(c);
  const voll = (v) => Math.min(100, v);
  function rechteck(o) {
    const r = PS.Loc.of(o).objRect(o);
    return { x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + r.w / 2 };
  }
  function puff(S, loc, kind, x, y, n, opts) { if (PS.Sim.isVisible(S, loc)) PS.Sim.puff(S, loc, kind, x, y, n, opts); }
  const sorteIdx = (v) => (typeof v === 'number' && isFinite(v) ? ((Math.floor(v) % SORTEN.length) + SORTEN.length) % SORTEN.length : 0);
  const maske = (n) => (typeof n === 'number' && isFinite(n) ? Math.floor(n) & VOLL : VOLL);
  // nächste noch vorhandene Farbe ab i (einschließlich); -1 = alle weg
  function naechsteFarbe(mask, i) {
    for (let k = 0; k < FARBEN.length; k++) {
      const j = (((i + k) % FARBEN.length) + FARBEN.length) % FARBEN.length;
      if (mask & (1 << j)) return j;
    }
    return -1;
  }
  function gib(S, c, needs) { for (const n in needs) if (c.needs && typeof c.needs[n] === 'number') c.needs[n] = voll(c.needs[n] + needs[n]); }

  // Bezahlen, sanft: reicht es nicht, schenkt es der Verkäufer. Mit Geld „aus“ (oder ohne geld) gratis.
  // Liefert 'bezahlt' | 'geschenkt' | 'gratis'.
  function bezahlen(S, preis, why) {
    preis = Math.max(0, Math.round(preis));
    if (!PS.Wallet.enabled(S) || preis === 0) return 'gratis';
    if (PS.Wallet.canPay(S, preis) && PS.Wallet.pay(S, preis, { why }) === true) return 'bezahlt';
    return 'geschenkt';
  }
  function dankeschoen(S, o, r, wie) {
    if (wie === 'bezahlt') puff(S, o.loc, PS.R.particles['geld:muenze'] ? 'geld:muenze' : 'sparkle', r.cx, r.y + 8, 2, { spread: 4, color: C.yellow, vy: -24 });
    else if (wie === 'geschenkt') puff(S, o.loc, 'heart', r.cx, r.y + 4, 2, { spread: 4, vy: -14 });
  }

  // ---------------------------------------------------------------------------
  // Wann darf jemand kommen?
  function einstellung() { const v = PS.Settings.get(ID, 'kommt'); return v === 'selten' || v === 'aus' ? v : 'oft'; }
  function warm(S) {
    const s = PS.Cal.season(S);
    return (s === 'fruehling' || s === 'sommer') && PS.Env.temp(S) >= 12;
  }
  function trocken(S) { const w = PS.Env.weather(S); return w === 'klar' || w === 'wolkig' || w === 'wind'; }
  const hell = (S) => PS.Cal.daylight(S) >= 0.9;
  function kannKommen(S) { return einstellung() !== 'aus' && warm(S) && trocken(S) && hell(S); }

  function zufallsArt(ohne) {
    for (let k = 0; k < 4; k++) {
      const r = U.random();
      const a = r < 0.5 ? 'eis' : r < 0.75 ? 'ballon' : 'seifen';
      if (a !== ohne) return a;
    }
    return ohne === 'eis' ? 'ballon' : 'eis';
  }
  // Tagesplan: [{ h, art }] nach Uhrzeit sortiert
  function tagesplan(S) {
    const e = einstellung();
    if (e === 'aus') return [];
    if (e === 'selten') return U.chance(TUNE.seltenBesuch) ? [{ h: U.randi(14, 15), art: zufallsArt(null) }] : [];
    const nach = { h: U.randi(14, 15), art: zufallsArt(null) };
    if (!U.chance(TUNE.zweiterBesuch)) return [nach];
    return [{ h: U.randi(10, 11), art: zufallsArt(nach.art) }, nach];
  }
  function planen(S, d, tag) {
    d.planTag = tag;
    d.plan = warm(S) ? tagesplan(S) : [];
  }

  // ---------------------------------------------------------------------------
  // Besuch: kommen, dasein, gehen
  function besucherObj(S, d) {
    const b = d.besuch;
    if (!b) return null;
    const o = PS.Sim.findObj(S, b.obj);
    return o && o.type === TYP[b.art] ? o : null;
  }
  // Besucher, der gerade da ist und zu dem die Figur hinkann (gleicher Ort)
  function besucherDa(S, c) {
    const d = daten(S), b = d.besuch;
    if (!b || b.phase !== 'da') return null;
    const o = besucherObj(S, d);
    return o && ortVon(o) === ortVon(c) ? o : null;
  }

  /**
   * Besuch jetzt kommen lassen (Elternmenü, andere Packs wie feste oder party). Nur bei Tag, nur wenn
   * gerade niemand da ist. Braucht PS.World.addObject (core-v2).
   * @param {string} [art]  'eis' | 'ballon' | 'seifen' (Standard 'eis')
   * @returns {boolean} unterwegs
   */
  function rufen(S, art) {
    art = ARTEN.indexOf(art) >= 0 ? art : 'eis';
    const d = daten(S);
    if (besucherObj(S, d) || !hell(S)) return false;
    d.besuch = null;
    const type = TYP[art];
    const o = PS.World.addObject(S, {
      type, loc: PS.Loc.home, level: 0, x: STOP_X[art], reason: ID,
      state: { fahrt: 1, weg: 0, v: 0, n: VOLL, hops: 0, fx: 0 },
    });
    if (!o) return false;
    d.besuche = Math.min(1e6, d.besuche + 1);
    d.besuch = { nr: d.besuche, art, obj: o.id, phase: 'kommt', t: 0 };
    if (art === 'eis') { sfx(S_ENGINE, { at: o }); sfx(S_BELL, { at: o, volume: 0.7 }); } else sfx(art === 'ballon' ? S_SQUEAK : S_BLOW, { at: o });
    PS.emit(N('kommt'), { S, o, art });
    return true;
  }

  function ankunft(S, o, b) {
    b.phase = 'da';
    b.t = 0;
    o.state.fahrt = 0;
    const r = rechteck(o);
    sfx(b.art === 'eis' ? S_BELL : b.art === 'ballon' ? S_SQUEAK : S_BLOW, { at: o });
    puff(S, o.loc, 'sparkle', r.cx, r.y + 2, 6, { spread: 10, vy: -16 });
    for (const c of S.chars) {
      if (ortVon(c) !== ortVon(o) || stufe(c) === 'baby' || c.mode === 'use' && c.use && c.use.pose === 'lie') continue;
      PS.Feelings.cause(S, c, 'aufgeregt', { staerke: 1, quelle: ID });
    }
  }

  function abfahrt(S, o, b) {
    b.phase = 'geht';
    b.t = 0;
    o.state.weg = 1;
    if (b.art === 'eis') { sfx(S_BELL, { at: o, volume: 0.5 }); sfx(S_ENGINE, { at: o }); }
  }

  function wegDamit(S, d, o, b) {
    const art = b.art;
    d.besuch = null;
    if (o) {
      PS.World.removeObject(S, o.id, ID);
      PS.emit(N('geht'), { S, o, art });
    }
  }

  function besetzt(o) {
    const occ = o.occ;
    if (!occ) return false;
    for (let i = 0; i < occ.length; i++) if (occ[i]) return true;
    return false;
  }

  function pflegen(S, d) {
    const b = d.besuch, o = besucherObj(S, d);
    if (!o) { d.besuch = null; return; }
    b.t += 1;
    if (b.phase === 'kommt') {
      if (o.state.fahrt <= 0 || b.t > TUNE.fahrzeit + 6) ankunft(S, o, b);
    } else if (b.phase === 'da') {
      const leer = b.art === 'ballon' && maske(o.state.n) === 0;
      const ende = b.t >= TUNE.dauer || leer || !trocken(S) || !hell(S) || PS.Cal.time(S).h >= 18;
      if (ende && (!besetzt(o) || b.t >= TUNE.dauer + 15 || !hell(S))) abfahrt(S, o, b);
    } else if (o.state.fahrt >= 1 || b.t > TUNE.fahrzeit + 6) {
      wegDamit(S, d, o, b);
    }
  }

  function tickSlow(S) {
    const d = daten(S);
    if (d.besuch) return pflegen(S, d);
    const tag = typeof S.day === 'number' && isFinite(S.day) ? S.day : 0;
    if (d.planTag !== tag) planen(S, d, tag);
    if (!d.plan.length || !kannKommen(S)) return;
    const h = PS.Cal.time(S).h;
    for (let i = 0; i < d.plan.length; i++) {
      const p = d.plan[i];
      if (h >= p.h + 2) { d.plan.splice(i, 1); i--; continue; }     // verpasst (Regen, Pause …)
      if (h >= p.h) { d.plan.splice(i, 1); rufen(S, p.art); return; }
    }
  }

  // Spielstand aufräumen: Besuch ohne Objekt vergessen; Besucher ohne Besuch fahren weiter
  function aufraeumen(S) {
    const d = daten(S);
    if (d.besuch && !besucherObj(S, d)) d.besuch = null;
    for (let i = S.objects.length - 1; i >= 0; i--) {
      const o = S.objects[i];
      const art = ART_VON[o.type];
      if (!art || (d.besuch && d.besuch.obj === o.id)) continue;
      if (!d.besuch) {
        d.besuche = Math.min(1e6, d.besuche + 1);
        d.besuch = { nr: d.besuche, art, obj: o.id, phase: 'geht', t: 0 };
        o.state.weg = 1;
      } else {
        PS.World.removeObject(S, o.id, ID);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Kaufen und Bekommen (Wagen, Ballonmann) bzw. Blasen fangen (Seifenmann)
  function eisGeben(S, c, o) {
    const d = daten(S), r = rechteck(o);
    const sorte = SORTEN[sorteIdx(o.state.v)];
    const wie = bezahlen(S, TUNE.eisPreis, N('eis'));
    d.eis = Math.min(1e6, d.eis + 1);
    sfx(S_SCOOP, { at: o });
    puff(S, o.loc, sorte.bunt ? STREUSEL : 'sparkle', r.x + 22, r.y + 14, 5, { spread: 5, vy: -20, g: sorte.bunt ? 90 : 0, color: sorte.col });
    dankeschoen(S, o, r, wie);
    const inHand = PS.Sim.give(S, c, sorte.item, { data: null }) === true;
    if (!inHand) {   // Hand voll oder ohne Hand-Dinge: gleich am Wagen aufschlecken
      gib(S, c, { hunger: 14, fun: 10 });
      sfx('eat', { at: c });
      puff(S, ortVon(c), TROPFEN, c.x, c.y - 14, 3, { spread: 3, vy: 0, g: 160, life: 0.9, color: sorte.col, floor: c.y });
    }
    PS.Feelings.cause(S, c, 'gluecklich', { staerke: 2, quelle: ID });
    PS.emit(N('eis'), { S, c, o, sorte: sorte.id, wie });
  }

  function ballonGeben(S, c, o) {
    const d = daten(S), r = rechteck(o), mask = maske(o.state.n);
    const i = naechsteFarbe(mask, sorteIdx(o.state.v));
    if (i < 0) { puff(S, o.loc, 'sparkle', r.cx, r.y + 4, 4, { spread: 6 }); return; }
    const f = FARBEN[i];
    o.state.n = mask & ~(1 << i);
    const n = naechsteFarbe(o.state.n, i + 1);
    o.state.v = n < 0 ? 0 : n;
    o.state.hops = 1;
    const wie = bezahlen(S, TUNE.ballonPreis, N('ballon'));
    d.ballons = Math.min(1e6, d.ballons + 1);
    sfx(S_SQUEAK, { at: o, pitch: 0.9 + i * 0.08 });
    dankeschoen(S, o, r, wie);
    if (PS.Sim.give(S, c, f.item, { data: null }) !== true) {
      gib(S, c, { fun: 12 });
      puff(S, ortVon(c), 'sparkle', c.x, c.y - 26, 5, { spread: 6, color: f.col });
    }
    PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });
    PS.emit(N('ballon'), { S, c, o, farbe: f.id, wie });
  }

  function blasenSpass(S, c, o, ausUse) {
    if (!ausUse) gib(S, c, { fun: 16 });
    const r = rechteck(o);
    puff(S, o.loc, BLASE, r.x + 18, r.y + 8, 8, { spread: 10, vy: -14, life: 2 });
    sfx(S_POP, { at: o });
    PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });
  }

  function kaufen(S, c, o, ausUse) {
    const d = daten(S);
    merken(c, d.besuch && d.besuch.obj === o.id ? d.besuch : null);
    if (o.type === WAGEN) eisGeben(S, c, o);
    else if (o.type === BALLONMANN) ballonGeben(S, c, o);
    else if (o.type === SEIFENMANN) blasenSpass(S, c, o, ausUse);
  }

  // Figur zum Besucher schicken (Autonomie, Rad): hingehen, dann busy mit der passenden Pose
  function hinschicken(S, c, o, k) {
    const t = PS.R.types[o.type];
    const slots = (t.use && t.use.slots) || [0];
    const L = PS.Loc.of(o);
    const x = Math.round(o.x + slots[((k % slots.length) + slots.length) % slots.length]);
    const at = { loc: ortVon(o), level: o.level || 0, x: L.clampX ? L.clampX(o.level || 0, x) : x };
    return PS.Sim.walkTo(S, c, at, { action: HIN, obj: o.id }) === true;
  }

  // ---------------------------------------------------------------------------
  // HD-Sprites (plan/04 §5, Blatt src/packs/68-eiswagen/art/eiswagen.json). Besucher und Ballons zeichnet der Kern
  // über type.sprite und spriteOpts; Ballons am Strauß und Blasen setzt das overlay mit A.spr und R2 aus Frames
  // zusammen. Fehlt ein Bild (Seite noch nicht dekodiert, Pack ohne Bilddaten), zeichnet der alte Code (draw)
  // wie bisher (Mischbetrieb; die fillRect-Teile fallen in H3 weg).
  const bild = (name) => !!PS.Sprites && PS.Sprites.drawable(name);
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t || 0) : tag);
  const spr = (name, x, y, flip) => A.spr(name, x, y, flip);
  const zahlOder0 = (v) => (typeof v === 'number' && isFinite(v) ? v : 0);
  const unterwegs = (s) => zahlOder0(s.fahrt) > 0.001;
  // Eiswagen: eiswagen:wagen.<sorte>[.nacht], beim Fahren Tag eiswagen:wagen.<sorte>[.nacht].faehrt (Räder, 8/s)
  function wagenBild(s, S, night, faehrt) {
    const base = WAGEN + '.' + SORTEN[sorteIdx(s.v)].id + (night ? '.nacht' : '');
    return faehrt ? anim(base + '.faehrt', S && S.time) : base;
  }
  // Wagen-Zustände für den Vertragstest (spriteStates): jede Sorte Tag/Nacht, stehend und fahrend (frameTag)
  const WAGEN_STATES = [];
  for (const so of SORTEN) for (const n of ['', '.nacht']) WAGEN_STATES.push(so.id + n, so.id + n + '.faehrt');
  const MANN_LEER = BALLONMANN + '.leer';
  const BALLON_BILD = FARBEN.map((f) => N('ballon.' + f.id));   // Teil-Frame eiswagen:ballon.<farbe>, Anker = Knoten
  // Farbvarianten mit Farbnamen (keine Animation): p.eiswagen:seifenblase.<farbe>, p.eiswagen:streusel.<farbe>
  const BLASE_BILD = ['rosa', 'himmel', 'gelb'].map((n) => 'p.' + BLASE + '.' + n);
  const STREU_BILD = ['rot', 'gelb', 'blau', 'gruen', 'rosa'].map((n) => 'p.' + STREUSEL + '.' + n);
  // Tropfen nach Sortenfarbe (p.color): Vanille ist das Grundbild
  const TROPF_BILD = {};
  for (const so of SORTEN) TROPF_BILD[so.col] = 'p.' + TROPFEN + (so.id === 'vanille' ? '' : '.' + so.id);
  const tropfBild = (col) => (typeof col === 'string' && Object.prototype.hasOwnProperty.call(TROPF_BILD, col) ? TROPF_BILD[col] : 'p.' + TROPFEN);

  // Ballonstrauß (Ballonmann, stehend und laufend): Schnüre (R2) und Ballon-Teile eiswagen:ballon.<farbe>, deren
  // Anker der Knoten ist; die gewählte Farbe schwebt 2 px höher, alle wippen (S.time, hops). Danach zeichnet der
  // Aufrufer den Mann davor, wie im alten Bild: Er hält die Schnüre, der Kopf verdeckt ihre unteren Enden.
  function ballonStrauss(bx, by, s, S) {
    const mask = maske(s.n), wahl = naechsteFarbe(mask, sorteIdx(s.v));
    const hop = s.hops > 0 ? Math.round(s.hops * 2) : 0;
    const t = zahlOder0(S && S.time);
    for (let k = 0; k < FARBEN.length; k++) {
      if (!(mask & (1 << k))) continue;
      const p = BALLON_POS[k];
      const top = by + p[1] + Math.round(Math.sin(t * 2.2 + k * 1.7) * (1 + hop)) - (k === wahl ? 2 : 0);
      A.R2(bx + p[0], top + 9.5, 0.5, Math.max(0.5, by + 24 - top - 9.5), C.inkSoft);
      spr(BALLON_BILD[k], bx + p[0], top + 9);
    }
  }
  // Seifenblasen vor dem Ring (aus S.time, ohne Zufall), Bild p.eiswagen:seifenblase.<k>, Anker = Mitte
  function blasen(bx, by, S) {
    const t = zahlOder0(S && S.time);
    for (let k = 0; k < 3; k++) {
      const f = (t * 0.35 + k / 3) % 1;
      spr(BLASE_BILD[k], bx + 22.5 + Math.round(f * 10 + Math.sin(t * 2 + k * 2) * 2), by + 6.5 - Math.round(f * 26));
    }
  }

  // ---------------------------------------------------------------------------
  // Zeichnen. Spiegeln über Koordinaten (wegfahren = nach rechts), ohne Allokation: Ursprung in Modulvariablen.
  let QX = 0, QY = 0, QW = 0, QF = false;
  function q(dx, dy, w, h, col) { R(QF ? QX + QW - dx - w : QX + dx, QY + dy, w, h, col); }
  function qbox(dx, dy, w, h, fill) { q(dx, dy, w, h, C.ink); q(dx + 1, dy + 1, w - 2, h - 2, fill); }
  function rad(dx, dy, dreh) {
    q(dx + 1, dy, 5, 7, C.ink); q(dx, dy + 1, 7, 5, C.ink);
    q(dx + 1, dy + 1, 5, 5, C.greyDark); q(dx + 2, dy + 2, 3, 3, C.grey);
    q(dx + 2 + dreh * 2, dy + 2, 1, 1, C.white);
  }
  // kleines Eis (Tafel, Dach): Kugel w×h in der Sortenfarbe, Regenbogen gestreift
  function kugel(dx, dy, w, h, s) {
    if (s.bunt) { q(dx, dy, w, 1, C.pink); q(dx, dy + 1, w, h - 1, MINZ); if (h > 2) q(dx, dy + h - 1, w, 1, C.blue); } else q(dx, dy, w, h, s.col);
  }

  // Lage beim Fahren und Laufen (type.spriteOpts, der Kern versetzt Bild und overlay): Versatz fahrt·WEG, der Wagen
  // wippt 1 px und ist beim Wegfahren gespiegelt. Ein Objekt für alle Aufrufe (der Kern liest es sofort aus).
  const LAGE = { flip: false, dx: 0, dy: 0 };
  function lageWagen(o, S) {
    const s = (o && o.state) || {}, fahrt = zahlOder0(s.fahrt);
    LAGE.flip = s.weg === 1;
    LAGE.dx = fahrt * WEG[WAGEN];
    LAGE.dy = fahrt > 0.001 && Math.floor(zahlOder0(S && S.time) * 6) % 2 ? -1 : 0;
    return LAGE;
  }
  function lageMann(o) {
    const s = (o && o.state) || {};
    LAGE.flip = false;
    LAGE.dx = zahlOder0(s.fahrt) * WEG[o.type];
    LAGE.dy = 0;
    return LAGE;
  }

  // Eiswagen 44×30, Fahrerhaus links (fährt nach links herein), beim Wegfahren gespiegelt.
  // HD zeichnet der Kern (sprite + spriteOpts); draw ist nur der alte Rückfall ohne Bilddaten (fällt in H3 weg).
  function drawWagen(x, y, w, h, s, S, o, night) {
    const fahrt = typeof s.fahrt === 'number' ? s.fahrt : 0;
    const faehrt = fahrt > 0.001;
    QX = Math.round(x + fahrt * WEG[WAGEN]);
    QY = Math.round(y) - (faehrt && Math.floor(S.time * 6) % 2 ? 1 : 0);
    QW = w;
    QF = s.weg === 1;
    const dreh = faehrt ? Math.floor(S.time * 8) % 2 : 0;
    const sorte = SORTEN[sorteIdx(s.v)];
    // Aufbau hinten mit Lichtkante und Zierstreifen
    qbox(13, 6, 31, 20, MINT);
    q(14, 7, 29, 1, MINT_L);
    q(14, 21, 29, 2, ROSA);
    q(14, 24, 29, 1, MINT_D);
    // Fahrerhaus mit Fenster
    qbox(0, 12, 15, 14, MINT);
    q(1, 13, 13, 1, MINT_L);
    qbox(3, 14, 9, 6, night ? C.glassNight : C.glass);
    q(4, 15, 2, 1, night ? '#fff6c8' : C.white);
    q(1, 21, 13, 2, ROSA);
    q(0, 18, 1, 2, C.lightWarm);                 // Scheinwerfer
    q(0, 24, 3, 2, C.grey); q(41, 24, 3, 2, C.grey);
    // Verkaufsklappe mit Verkäufer (Papierhut)
    qbox(16, 9, 14, 10, INNEN);
    qbox(19, 11, 8, 7, HAUT[0]);
    q(19, 9, 8, 2, C.white); q(20, 8, 6, 1, C.white);
    q(21, 14, 1, 1, C.ink); q(24, 14, 1, 1, C.ink);
    q(20, 15, 1, 1, C.cheek); q(25, 15, 1, 1, C.cheek);
    q(22, 16, 2, 1, C.inkSoft);
    // Markise
    q(15, 5, 16, 3, ROSA);
    q(17, 5, 2, 3, C.white); q(21, 5, 2, 3, C.white); q(25, 5, 2, 3, C.white); q(29, 5, 2, 3, C.white);
    q(15, 8, 16, 1, ROSA_D);
    // Theke
    q(15, 19, 16, 1, C.woodLight); q(15, 20, 16, 1, C.woodDark);
    // Sortentafel: vier Kugeln, die gewählte gelb hinterlegt
    qbox(32, 9, 11, 12, C.white);
    const i = sorteIdx(s.v);
    q(33 + (i % 2) * 5, 10 + (i >> 1) * 5, 5, 5, GELB_HELL);
    for (let k = 0; k < SORTEN.length; k++) {
      const cx = 34 + (k % 2) * 5, cy = 11 + (k >> 1) * 5;
      kugel(cx, cy, 3, 2, SORTEN[k]);
      q(cx + 1, cy + 2, 1, 1, WAFFEL);
    }
    // großes Eis auf dem Dach (aktuelle Sorte)
    kugel(34, 0, 5, 3, sorte);
    q(35, 0, 1, 1, sorte.hell);
    q(35, 3, 3, 2, WAFFEL); q(36, 5, 1, 1, WAFFEL_D);
    // Räder
    rad(5, 23, dreh); rad(31, 23, dreh);
  }

  // Verkäufer (Erwachsene, 24 px, 03 §2.1): Fußpunkt (fx, fy); bein 0 steht, 1/2 Schritt; armHoch: rechter Arm hoch
  function leute(fx, fy, haut, haar, hemd, hose, armHoch, bein, hut) {
    const l1 = bein === 1 ? 1 : 0, l2 = bein === 2 ? 1 : 0;
    R(fx - 3, fy - 6, 2, 5 - l1, hose); R(fx - 3, fy - 1 - l1, 2, 1, C.ink);
    R(fx + 1, fy - 6, 2, 5 - l2, hose); R(fx + 1, fy - 1 - l2, 2, 1, C.ink);
    box(fx - 4, fy - 14, 8, 8, hemd);
    R(fx - 6, fy - 13, 2, 5, hemd); P(fx - 6, fy - 8, haut);
    if (armHoch) { R(fx + 4, fy - 18, 2, 5, hemd); R(fx + 4, fy - 20, 2, 2, haut); } else { R(fx + 4, fy - 13, 2, 5, hemd); P(fx + 5, fy - 8, haut); }
    box(fx - 5, fy - 23, 10, 9, haut);
    R(fx - 4, fy - 22, 8, 2, haar);
    P(fx - 2, fy - 19, C.ink); P(fx + 1, fy - 19, C.ink);
    P(fx - 4, fy - 17, C.cheek); P(fx + 3, fy - 17, C.cheek);
    R(fx - 1, fy - 17, 2, 1, C.inkSoft);
    if (hut) { R(fx - 6, fy - 23, 12, 1, hut); R(fx - 4, fy - 26, 8, 3, hut); }
  }

  // Ballon an (cx, top): 7×9 mit Umriss, Glanz oben links
  function ballon(cx, top, f) {
    R(cx - 2, top, 5, 9, C.ink); R(cx - 3, top + 1, 7, 7, C.ink);
    R(cx - 1, top + 1, 3, 7, f.col); R(cx - 2, top + 2, 5, 5, f.col);
    P(cx - 1, top + 2, f.hell);
  }

  // Ballonmann 24×44: hält vier Ballons (state.n), die gewählte Farbe (state.v) schwebt ein Stück höher.
  // HD: Bild eiswagen:ballonmann.leer bzw. .geht (sprite, Versatz über spriteOpts) + overlay (Strauß, Mann davor);
  // draw ist nur der alte Rückfall ohne Bilddaten.
  const BALLON_POS = [[7, 6], [13, 1], [19, 6], [13, 10]];
  const mannBild = (s, S) => (unterwegs(s) ? anim(BALLONMANN + '.geht', S && S.time) : MANN_LEER);
  function overlayBallonmann(x, y, w, h, s, S) {
    ballonStrauss(x, y, s, S);
    spr(mannBild(s, S), x, y + h);
  }
  function drawBallonmann(x, y, w, h, s, S, o) {
    const fahrt = typeof s.fahrt === 'number' ? s.fahrt : 0;
    const bx = Math.round(x + fahrt * WEG[BALLONMANN]), by = Math.round(y);
    const bein = fahrt > 0.001 ? 1 + (Math.floor(S.time * 8) % 2) : 0;
    const mask = maske(s.n), wahl = naechsteFarbe(mask, sorteIdx(s.v));
    const hop = s.hops > 0 ? Math.round(s.hops * 2) : 0;
    for (let k = 0; k < FARBEN.length; k++) {
      if (!(mask & (1 << k))) continue;
      const p = BALLON_POS[k];
      const wy = Math.round(Math.sin(S.time * 2.2 + k * 1.7) * (1 + hop)) - (k === wahl ? 2 : 0);
      const top = by + p[1] + wy;
      R(bx + p[0], top + 9, 1, Math.max(1, by + 25 - top - 9), C.inkSoft);
      ballon(bx + p[0], top, FARBEN[k]);
    }
    leute(bx + 8, by + h, HAUT[1], C.ink, C.orange, C.blue, true, bein, C.lightWarm);
  }

  // Seifenblasenmann 28×40: Pustering, Eimer mit Schaum, Blasen schweben (aus S.time, ohne Zufall).
  // HD: Bild eiswagen:seifenmann bzw. .geht (sprite, Versatz über spriteOpts) + overlay (drei Blasen, nur im Stehen);
  // draw ist nur der alte Rückfall ohne Bilddaten.
  function overlaySeifenmann(x, y, w, h, s, S) { if (!unterwegs(s)) blasen(x, y, S); }
  function drawSeifenmann(x, y, w, h, s, S) {
    const fahrt = typeof s.fahrt === 'number' ? s.fahrt : 0;
    const bx = Math.round(x + fahrt * WEG[SEIFENMANN]), by = Math.round(y);
    const bein = fahrt > 0.001 ? 1 + (Math.floor(S.time * 8) % 2) : 0;
    leute(bx + 9, by + h, HAUT[2], C.brown, C.purple, C.greyDark, true, bein, C.teal);
    // Stab und Ring
    R(bx + 14, by + 16, 1, 4, C.woodDark); R(bx + 15, by + 13, 1, 3, C.woodDark);
    R(bx + 16, by + 6, 5, 1, C.yellow); R(bx + 16, by + 11, 5, 1, C.yellow);
    R(bx + 15, by + 7, 1, 4, C.yellow); R(bx + 21, by + 7, 1, 4, C.yellow);
    R(bx + 16, by + 7, 5, 4, BLASE_IN);
    // Eimer
    box(bx + 19, by + 33, 7, 7, C.blue); R(bx + 20, by + 33, 5, 1, C.white);
    if (fahrt > 0.001) return;
    for (let k = 0; k < 3; k++) {
      const f = (S.time * 0.35 + k / 3) % 1;
      const qx = bx + 22 + Math.round(f * 10 + Math.sin(S.time * 2 + k * 2) * 2), qy = by + 6 - Math.round(f * 26);
      R(qx - 1, qy - 1, 3, 3, BLASE_COL[k]); P(qx, qy, BLASE_IN); P(qx - 1, qy - 1, C.white);
    }
  }

  // abgestellter Ballon 8×26 als Bild: eiswagen:ballon_<farbe>.wippen.<0|1|2> = Ballon 0/1/2 px tiefer, gewählt
  // nach der alten Wippbewegung (sin mit Phase aus o.x; nach dem Antippen, hops, weiter ausschlagend)
  function ballonObjBild(f) {
    const tag = f.item + '.wippen.', fliegt = f.item + '.fliegt';
    return function (o, S) {
      const s = (o && o.state) || {};
      if (s.flug > 0) return s.aus ? false : anim(fliegt, S && S.time);   // ohne Gewicht, Schnur schwingt (plan/07 §3)
      const hop = s.hops > 0 ? s.hops : 0;
      const wy = Math.round(Math.sin(zahlOder0(S && S.time) * 2 + zahlOder0(o && o.x) * 0.13) * (1 + hop * 2));
      return tag + U.clamp(wy + 1, 0, 2);
    };
  }
  // abgestellter Ballon 8×26: Gewicht unten, Schnur, Ballon wippt (alter Code, Rückfall ohne Bild)
  function drawBallonObj(f) {
    return function (x, y, w, h, s, S, o) {
      const bx = Math.round(x), by = Math.round(y);
      const hop = s.hops > 0 ? Math.round(s.hops * 2) : 0;
      const wy = Math.round(Math.sin(S.time * 2 + (o ? o.x : 0) * 0.13) * (1 + hop));
      box(bx + 1, by + 22, 6, 4, C.greyDark); R(bx + 2, by + 23, 2, 1, C.grey);
      R(bx + 4, by + 9 + wy, 1, 13 - wy, C.inkSoft);
      ballon(bx + 4, by + wy, f);
    };
  }

  // Hand-Dinge (an F.handR, höchstens 12 Rechtecke). HD: item.<name> (Anker = Handpunkt, gespiegelt bei dir < 0);
  // items.sprite trägt denselben Namen für die Figuren-Pipeline aus hd/figuren.
  function drawEis(s) {
    const name = 'item.' + s.item;
    return function (x, y, dir) {
      if (bild(name)) { spr(name, x, y, dir < 0); return; }
      x = Math.round(x); y = Math.round(y);
      R(x, y - 2, 3, 2, WAFFEL); R(x + 1, y, 1, 2, WAFFEL_D);
      if (s.bunt) {
        R(x, y - 7, 3, 1, C.blue); R(x - 1, y - 6, 5, 1, C.pink); R(x - 1, y - 5, 5, 1, C.yellow); R(x - 1, y - 4, 5, 1, MINZ);
      } else {
        R(x, y - 7, 3, 1, s.col); R(x - 1, y - 6, 5, 3, s.col);
      }
      R(x - 1, y - 3, 5, 1, s.dunkel);
      P(x, y - 6, s.hell);
      R(x + 3, y - 2, 1, 2, s.bunt ? C.pink : s.col);    // Tropfen läuft an der Waffel herunter
    };
  }
  // Ballon in der Hand (items.sprite(c, F)): Der Knoten soll gut über dem Scheitel schweben, nicht vor dem Gesicht.
  // Abstand Hand → Scheitel (F.handR.y − F.headTop, logisch): Arm hoch ≈ 0–2, Kleinkind 9, Kind 11, Teen 13,
  // Erwachsene 15. Gewählt wird die kürzeste Schnur mit Knoten ≥ Abstand + BALLON_LUFT (Frames .schnur<K>).
  const BALLON_LUFT = 4;
  const SCHNUR = [8, 14, 17, 20];
  const BALLON_HAND = {};
  for (const f of FARBEN) BALLON_HAND[f.item] = SCHNUR.map((k) => 'item.' + f.item + (k === 8 ? '' : '.schnur' + k));
  function ballonHandBild(id) {
    const namen = BALLON_HAND[id];
    return function (c, F) {
      const d = F && F.handR && typeof F.headTop === 'number' ? F.handR.y - F.headTop : 0;
      for (let i = 0; i < SCHNUR.length; i++) if (SCHNUR[i] >= d + BALLON_LUFT) return namen[i];
      return namen[namen.length - 1];
    };
  }
  function drawBallonItem(f) {
    const name = 'item.' + f.item;
    return function (x, y, dir) {
      if (bild(name)) { spr(name, x, y, dir < 0); return; }
      x = Math.round(x); y = Math.round(y);
      R(x, y - 8, 1, 8, C.inkSoft);
      ballon(x, y - 17, f);
    };
  }

  // ---------------------------------------------------------------------------
  // Antippen (ohne Figur): sofort Bild und Ton
  function tapWagen(S, o, r) {
    const s = o.state;
    s.v = (sorteIdx(s.v) + 1) % SORTEN.length;
    s.wiggle = 0.5;
    const sorte = SORTEN[s.v];
    sfx(S_FLIP, { at: o });
    sfx(S_BELL, { at: o, volume: 0.45 });
    const fx = s.weg === 1 ? r.x + 6 : r.x + 37;
    puff(S, o.loc, sorte.bunt ? STREUSEL : 'sparkle', fx, r.y + 12, 5, { spread: 5, vy: -18, color: sorte.col });
  }
  function tapBallonmann(S, o, r) {
    const s = o.state, mask = maske(s.n);
    const i = naechsteFarbe(mask, sorteIdx(s.v) + 1);
    s.v = i < 0 ? 0 : i;
    s.hops = 1;
    sfx(S_SQUEAK, { at: o, pitch: 0.9 + (i < 0 ? 0 : i) * 0.08 });
    puff(S, o.loc, 'sparkle', r.x + 13, r.y + 4, 4, { spread: 6, color: i < 0 ? C.yellow : FARBEN[i].col });
  }
  function tapSeifenmann(S, o, r) {
    o.state.wiggle = 0.3;
    sfx(S_BLOW, { at: o });
    puff(S, o.loc, BLASE, r.x + 19, r.y + 8, 10, { spread: 8, vx: 8, vy: -16, life: 2.2 });
  }
  function tapBallonObj(S, o, r) {
    o.state.hops = 1;
    sfx(S_SQUEAK, { at: o, pitch: 1.1 });
    puff(S, o.loc, 'sparkle', r.cx, r.y + 2, 3, { spread: 4 });
  }

  // je Objekt und Tick: hereinfahren/wegfahren, Abgas-Wölkchen, Seifenblasen, Wippen ausklingen
  function tickBesucher(S, o, dt) {
    const s = o.state;
    const f0 = typeof s.fahrt === 'number' && isFinite(s.fahrt) ? s.fahrt : 0;
    const v = dt / Math.max(0.5, TUNE.fahrzeit);
    s.fahrt = s.weg === 1 ? Math.min(1, f0 + v) : Math.max(0, f0 - v);
    if (s.hops > 0) s.hops = Math.max(0, s.hops - dt * 1.5);
    s.fx = (typeof s.fx === 'number' && isFinite(s.fx) ? s.fx : 0) - dt;
    if (s.fx > 0 || !PS.Sim.isVisible(S, o.loc)) return;
    const L = PS.Loc.of(o), boden = L.floorY(o.level || 0);
    const moving = s.fahrt > 0.001 && s.fahrt < 0.999;
    if (o.type === WAGEN && moving) {
      s.fx = 0.35;
      const off = Math.round(s.fahrt * WEG[WAGEN]);
      PS.Sim.puff(S, o.loc, 'steam', s.weg === 1 ? o.x + off - 2 : o.x + off + 45, boden - 4, 1, { vy: -8, life: 1 });
    } else if (o.type === SEIFENMANN && s.fahrt <= 0.001) {
      s.fx = 1.1;
      PS.Sim.puff(S, o.loc, BLASE, o.x + 19, boden - 32, 2, { spread: 4, vx: 6, vy: -10, life: 2.4 });
    } else {
      s.fx = 0.5;
    }
  }
  function tickBallonObj(S, o, dt) {
    const s = o.state;
    if (s.hops > 0) s.hops = Math.max(0, s.hops - dt * 1.5);
    if (!(s.flug > 0)) return;
    if (o.held) { s.flug = 0; s.tag = heute(S); s.innen = 0; s.aus = 0; s.fx1 = 0; return; }   // gefangen: bleibt noch einen Tag
    const t = S.time - s.flug;
    if (s.innen && !s.fx1 && t >= STEIG_INNEN + 0.3) { s.fx1 = 1; funkelnOben(S, o, 4); }   // unter der Decke: es funkelt
    if (t < (s.innen ? FLUG_INNEN : FLUG)) return;
    if (s.innen && !s.aus) {                                     // löst sich sanft in Funkeln auf
      s.aus = 1;
      funkelnOben(S, o, 10);
      sfx('sparkle', { at: o, volume: 0.4 });
    }
    (S._eisWeg || (S._eisWeg = [])).push(o.id);                  // entfernt im tick des Packs
  }
  // Funkeln dort, wo der aufgestiegene Ballon gerade ist (unter der Zimmerdecke)
  function funkelnOben(S, o, n) {
    const r = rechteck(o), lage = lageBallon(o, S) || { dx: 0, dy: 0 };
    puff(S, ortVon(o), 'sparkle', r.cx + lage.dx, r.y + lage.dy + 8, n, { spread: 6, vy: -6, life: 1.2 });
  }

  // ---------------------------------------------------------------------------
  // Ballons fliegen davon (plan/07 §3). Ein abgestellter Ballon merkt sich seinen Spieltag (state.tag, persist).
  // Ab dem nächsten Spieltag (8–18 Uhr) löst er sich, sobald er wirklich im Bild ist (Ort angezeigt und Ballon im
  // Kameraausschnitt PS.view, QA aufr-1): Das Gewicht funkelt weg, Figuren in der Nähe schauen hin und winken
  // (gluecklich, nie traurig). Draußen steigt er in FLUG Sekunden wippend aus dem Bild; drinnen nur bis unter die
  // Zimmerdecke (STEIG_INNEN), schwebt dort kurz und löst sich in Funkeln auf (nie durch Decke oder Dach). Laufzeit:
  // state.flug = Startzeit, innen, hoch, fx1, aus. Ist er nie im Bild, ist er am übernächsten Morgen still weg.
  // 1–3 Spieltage danach kommt eine Ballon-Postkarte (weich post.karteSchicken), höchstens eine je Tag.
  // Ballons in der Hand bleiben. Am Kern-Filter 'aufraeumen' liefert eiswagen für sie false (keine Kiste).
  const FLUG = 6, FLUG_HOCH = 240, MAX_KARTEN = 3, STEIG_INNEN = 3, FLUG_INNEN = 4.2;
  const BALLON_OBJ = {};
  for (const f of FARBEN) BALLON_OBJ[f.item] = true;
  const istBallonObj = (o) => !!o && Object.prototype.hasOwnProperty.call(BALLON_OBJ, o.type);
  const heute = (S) => PS.Cal.day(S);
  const belegt = (o) => !!(o.occ && o.occ.some(Boolean));
  function filterAufraeumen(v, e) { return e && istBallonObj(e.o) ? false : v; }
  function karteMerken(S) {
    const d = daten(S);
    if (d.karten.length < MAX_KARTEN) d.karten.push(heute(S) + U.randi(1, 3));
  }
  /** Ballon löst sich jetzt und steigt auf (sichtbar). @returns {boolean} */
  function losfliegen(S, o) {
    if (!istBallonObj(o) || o.held || o.state.flug > 0) return false;
    o.state.flug = Math.max(1e-3, S.time);
    const r = rechteck(o), loc = ortVon(o), L = PS.Loc.of(o);
    // drinnen (Zimmer im aufgeschnittenen Haus, Innenorte): nur bis unter die Decke
    const innen = !L.isOutdoor(r.cx, r.y + r.h / 2);
    o.state.innen = innen ? 1 : 0;
    o.state.hoch = innen ? Math.max(0, r.y - (L.ceilY(o.level | 0) + 1)) : FLUG_HOCH;
    o.state.aus = 0;
    o.state.fx1 = 0;
    puff(S, loc, 'sparkle', r.cx, r.y + r.h - 3, 5, { spread: 4, vy: -10 });   // das Gewicht funkelt weg
    sfx(S_SQUEAK, { at: o, pitch: 1.25, volume: 0.6 });
    for (let i = 0; i < S.chars.length; i++) {
      const c = S.chars[i];
      if (ortVon(c) !== loc || (c.level | 0) !== (o.level | 0) || Math.abs(c.x - r.cx) > 120) continue;
      if (c.mode !== 'idle' && c.mode !== 'walk') continue;
      c.dir = r.cx >= c.x ? 1 : -1;
      c.emote = { kind: 'wave', t: 0, dur: 2.4 };
      PS.Feelings.cause(S, c, 'gluecklich', { staerke: 1, quelle: ID });
    }
    karteMerken(S);
    PS.emit(N('ballonDavon'), { S, o, still: false });
    return true;
  }
  // Wirklich im Bild? Ort angezeigt und der ganze Ballon im Kameraausschnitt (PS.view); ohne Bedienung (Tests, kein
  // angezeigter Ort) genügt der Ort.
  function imBild(S, o) {
    const loc = ortVon(o);
    if (!PS.Sim.isVisible(S, loc)) return false;
    const V = PS.view;
    if (!S._viewLoc || !V || V.loc !== loc || typeof V.camX !== 'number' || !(V.viewW > 0)) return true;
    const r = rechteck(o);
    return r.x >= V.camX && r.x + r.w <= V.camX + V.viewW;
  }
  // je Spielsekunde: neue Ballons bekommen ihren Tag, alte fliegen bei Tag los, wenn man zusieht
  function ballonsPruefen(S) {
    const t = heute(S), h = PS.Cal.time(S).h, tagsueber = h >= 8 && h < 18;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (!istBallonObj(o) || o.held || o.state.flug > 0) continue;
      if (!(o.state.tag >= 0)) { o.state.tag = t; continue; }
      if (t > o.state.tag && tagsueber && !belegt(o) && o.fallY == null && imBild(S, o)) losfliegen(S, o);
    }
  }
  // morgens: ab dem übernächsten Tag still davon (nie gesehen); fällige Ballon-Postkarte, höchstens eine je Tag
  function ballonMorgen(S, tag) {
    const weg = [];
    for (const o of S.objects) {
      if (istBallonObj(o) && !o.held && !(o.state.flug > 0) && !belegt(o) && o.state.tag >= 0 && tag >= o.state.tag + 2) weg.push(o);
    }
    for (const o of weg) {
      if (!PS.World.removeObject(S, o.id, N('davon'))) continue;
      karteMerken(S);
      PS.emit(N('ballonDavon'), { S, o, still: true });
    }
    const d = daten(S);
    d.karten.sort((a, b) => a - b);
    if (!d.karten.length || d.karten[0] > tag) return;
    d.karten.shift();
    const post = PS.Packs.api('post');
    if (post && typeof post.karteSchicken === 'function') post.karteSchicken(S, 'ballon');
  }
  // Lage beim Aufsteigen: draußen langsam los, dann schneller; drinnen sanft bremsend bis unter die Decke (state.hoch);
  // leichtes Wippen (Halbpixel)
  function lageBallon(o, S) {
    const s = (o && o.state) || {};
    if (!(s.flug > 0) || !S) return null;
    const t = zahlOder0(S.time) - s.flug, dx = Math.round(Math.sin(zahlOder0(S.time) * 2.6) * 3) / 2;
    if (s.innen) {
      const u = U.clamp(t / STEIG_INNEN, 0, 1), k = 1 - (1 - u) * (1 - u);
      return { dx, dy: -Math.round(zahlOder0(s.hoch) * k * 2) / 2 };
    }
    const u = U.clamp(t / FLUG, 0, 1);
    return { dx, dy: -Math.round(FLUG_HOCH * (0.3 * u + 0.7 * u * u) * 2) / 2 };
  }

  // ---------------------------------------------------------------------------
  // Typen. Besucher vor allen Gartendingen (Ebene VORN zwischen SMALL und HELD): Der Garten ist mit allen Packs
  // voll (Sandkasten, Feentür, Strickleiter, Vase, Postkarte, abgestellte Ballons), auf LAYER.BACK war der Wagen
  // kaum zu sehen und die Leiter lag über der Sortentafel. Er bleibt nur ≈ 75 s; Figuren stehen weiter davor.
  const VORN = PS.LAYER.SMALL + 0.5;
  const types = {
    [WAGEN]: {
      w: 44, h: 30, movable: false, layer: VORN, place: 'aussen',
      state: { fahrt: 0, weg: 0, hops: 0, fx: 0 }, persist: ['v', 'fahrt', 'weg'], tags: ['eiswagen', 'besuch'],
      // Bild je Sorte, Tag/Nacht, fahrend mit drehenden Rädern; Versatz, Wippen und Spiegeln über spriteOpts
      sprite(o, S, night) { const s = o.state || {}; return wagenBild(s, S, night, unterwegs(s)); },
      spriteOpts: lageWagen,
      spriteStates: WAGEN_STATES,
      draw: drawWagen, tap: tapWagen, tick: tickBesucher,
      use: {
        ads: { fun: 4 }, dur: 2.5, pose: KAUFEN, slots: [17, 27], stages: ALLE, sfx: S_SCOOP,
        appeal(S, c, o) { const d = daten(S); return o.state.fahrt > 0.05 || bedient(c, d.besuch) ? 0 : 0.6; },
        end(S, c, o, interrupted) { if (!interrupted) kaufen(S, c, o, true); },
      },
    },
    [BALLONMANN]: {
      w: 24, h: 44, movable: false, layer: VORN, place: 'aussen',
      state: { fahrt: 0, weg: 0, n: VOLL, hops: 0, fx: 0 }, persist: ['v', 'n', 'fahrt', 'weg'], tags: ['besuch'],
      sprite(o, S) { return mannBild(o.state || {}, S); },
      spriteOpts: lageMann,
      spriteStates: ['leer', 'geht'],
      overlay: overlayBallonmann,
      draw: drawBallonmann, tap: tapBallonmann, tick: tickBesucher,
      use: {
        ads: { fun: 4 }, dur: 2.5, pose: KAUFEN, slots: [-6, 26], stages: ALLE, sfx: S_SQUEAK,
        appeal(S, c, o) { const d = daten(S); return o.state.fahrt > 0.05 || maske(o.state.n) === 0 || bedient(c, d.besuch) ? 0 : 0.6; },
        end(S, c, o, interrupted) { if (!interrupted) kaufen(S, c, o, true); },
      },
    },
    [SEIFENMANN]: {
      w: 28, h: 40, movable: false, layer: VORN, place: 'aussen',
      state: { fahrt: 0, weg: 0, hops: 0, fx: 0 }, persist: ['fahrt', 'weg'], tags: ['besuch'],
      sprite(o, S) { return unterwegs(o.state || {}) ? anim(SEIFENMANN + '.geht', S && S.time) : SEIFENMANN; },
      spriteOpts: lageMann,
      spriteStates: ['geht'],
      overlay: overlaySeifenmann,
      draw: drawSeifenmann, tap: tapSeifenmann, tick: tickBesucher,
      use: {
        ads: { fun: 14 }, dur: 6, pose: HUEPFEN, slots: [-6, 34], stages: ALLE, sfx: S_BLOW,
        appeal(S, c, o) { return o.state.fahrt > 0.05 ? 0 : KLEIN[stufe(c)] ? 1 : 0.4; },
        end(S, c, o, interrupted) { if (!interrupted) kaufen(S, c, o, true); },
      },
    },
  };
  // abgestellte Ballons: je Farbe ein Typ (Tag 'ding', gleiches Hand-Ding), wippen beim Antippen
  for (const f of FARBEN) {
    types[f.item] = {
      w: 8, h: 26, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['ding', 'spielzeug'], item: f.item,
      state: { hops: 0, tag: -1, flug: 0 }, persist: ['v', 'tag'],
      sprite: ballonObjBild(f), spriteOpts: lageBallon, spriteStates: ['wippen', 'fliegt'],
      draw: drawBallonObj(f), tap: tapBallonObj, tick: tickBallonObj,
      use: { ads: { fun: 9 }, dur: 5, pose: TANZEN, slots: [4], stages: ALLE, sfx: S_SQUEAK },
    };
  }

  // Hand-Dinge
  const items = {};
  for (const s of SORTEN) {
    items[s.item] = {
      sprite: 'item.' + s.item, draw: drawEis(s), stages: ALLE,
      use: { ads: { hunger: 14, fun: 8 }, dur: 4, pose: SCHLECKEN, consume: true, sfx: S_LICK },
    };
  }
  for (const f of FARBEN) {
    items[f.item] = {
      sprite: ballonHandBild(f.item), draw: drawBallonItem(f), stages: ALLE, objType: f.item, wert: 1,
      use: { ads: { fun: 10 }, dur: 5, pose: TANZEN, consume: false, sfx: S_SQUEAK },
    };
  }

  // ---------------------------------------------------------------------------
  // Posen
  // Tropfen an der Waffel: HD Tag pose.eiswagen:schlecken.over.<sorte> (4 Bilder, 4/s, Anker = F.handR), gespiegelt
  // wie das Eis in der Hand
  function tropfOverlay(S, c, F) {
    const s = EIS_VON[c.item];
    if (!s || !F || !F.handR) return;
    const n = anim('pose.' + SCHLECKEN + '.over.' + s.id, F.t || 0);
    if (bild(n)) { spr(n, F.handR.x, F.handR.y, c.dir < 0); return; }
    const k = Math.floor((F.t || 0) * 4) % 4;
    P(Math.round(F.handR.x) + 3, Math.round(F.handR.y) + k, s.bunt ? C.pink : s.col);
  }
  const poses = {
    [KAUFEN]: { face: 'happy', arms() { return [0, 1]; }, bob() { return 0; } },
    [SCHLECKEN]: {
      // Arm 3 (zur Seite, Brusthöhe): Das Eis ist seitlich am Mund, nicht hoch vor Auge und Bart (hd-fix)
      arms() { return [0, 3]; }, bob() { return 0; },
      face(c, S) { return S && Math.floor(S.time * 3) % 2 ? 'open' : 'happy'; },
      overlay: tropfOverlay,
      fx: {
        every: 1.0,
        run(S, c) {
          const s = EIS_VON[c.item], loc = ortVon(c);
          // unter der Waffel in der Hand (Arm 3: linkes oberes Hand-Pixel bei bx + bw + 4, bodyTop + 1)
          const m = PS.Sim.metricsOf(c), hx = Math.round(c.x) - Math.floor(m.bw / 2) + m.bw + 5, hy = Math.round(c.y) - m.lh - m.bh + 3;
          if (s) puff(S, loc, TROPFEN, hx, hy, 1, { vx: 0, vy: 0, g: 160, life: 0.9, color: s.bunt ? C.pink : s.col, floor: c.y });
          if (U.chance(0.5)) sfx(S_LICK, { at: c, volume: 0.6, pitch: U.rand(0.9, 1.1) });
        },
      },
    },
    [HUEPFEN]: {
      face: 'wow',
      arms(t) { const a = Math.floor(t * 4) % 2; return [a, 1 - a]; },
      bob(t) { return -Math.abs(Math.round(Math.sin(t * 6) * 2)); },
      fx: {
        every: 0.9,
        run(S, c) {
          puff(S, ortVon(c), BLASE, c.x, c.y - 26, 2, { spread: 6, vy: -8, life: 1.6 });
          if (U.chance(0.6)) sfx(S_POP, { at: c, pitch: U.rand(0.9, 1.15), volume: 0.6 });
        },
      },
    },
    [TANZEN]: {
      face: 'happy',
      arms(t) { return [Math.floor(t * 2) % 2, 1]; },
      bob(t) { return Math.round(Math.sin(t * 6)); },
    },
  };

  // ---------------------------------------------------------------------------
  // Töne (03 §4.2: Höhepunkt ≤ 0,20, Bedienklick ≤ 0,25, Gerät ≤ 0,15 beim Anfahren)
  const sounds = {
    [S_BELL](Y, c, d, t, p, v) {     // Glöckchen-Motiv, C-Dur-Pentatonik
      const f = [1047, 1319, 1568, 1319, 2093];
      let end = t;
      for (let i = 0; i < f.length; i++) {
        const s = t + i * 0.12;
        Y.T(c, d, s, { w: 'triangle', f: f[i] * p, a: 0.003, r: 0.2, v: 0.09 * v });
        end = Y.T(c, d, s, { f: f[i] * 2.76 * p, a: 0.002, r: 0.08, v: 0.02 * v });
      }
      return end + 0.15;
    },
    [S_FLIP](Y, c, d, t, p, v) {
      Y.N(c, d, t, { f: 1800 * p, q: 1.4, a: 0.003, r: 0.05, v: 0.3 * v });
      return Y.T(c, d, t + 0.03, { f: 880 * p, f2: 1180 * p, gl: 0.05, a: 0.003, r: 0.08, v: 0.16 * v });
    },
    [S_SCOOP](Y, c, d, t, p, v) {
      Y.N(c, d, t, { ft: 'lowpass', f: 600 * p, f2: 1500 * p, gl: 0.18, a: 0.02, r: 0.16, v: 0.35 * v });
      return Y.T(c, d, t + 0.16, { f: 380 * p, f2: 720 * p, gl: 0.06, a: 0.003, r: 0.08, v: 0.16 * v });
    },
    [S_LICK](Y, c, d, t, p, v) {
      const q = p * Y.rnd(0.92, 1.08);
      Y.N(c, d, t, { f: 2200 * q, q: 1.6, a: 0.01, r: 0.07, v: 0.22 * v });
      return Y.N(c, d, t + 0.11, { f: 2600 * q, q: 1.6, a: 0.01, r: 0.06, v: 0.16 * v });
    },
    [S_ENGINE](Y, c, d, t, p, v) {
      Y.N(c, d, t, { ft: 'lowpass', f: 320 * p, a: 0.15, h: 0.5, r: 0.4, v: 0.07 * v, trem: [9, 0.4] });
      return Y.T(c, d, t, { w: 'triangle', f: 120 * p, f2: 140 * p, gl: 0.6, a: 0.15, h: 0.45, r: 0.4, v: 0.07 * v, lp: 420 });
    },
    [S_SQUEAK](Y, c, d, t, p, v) {
      return Y.T(c, d, t, { f: 700 * p, f2: 1100 * p, gl: 0.14, a: 0.01, h: 0.04, r: 0.12, v: 0.13 * v, vib: [18, 40 * p] });
    },
    [S_BLOW](Y, c, d, t, p, v) {
      let end = Y.N(c, d, t, { f: 900 * p, q: 0.8, a: 0.05, h: 0.12, r: 0.2, v: 0.22 * v });
      for (let i = 0; i < 4; i++) end = Math.max(end, Y.T(c, d, t + 0.18 + i * 0.09, { f: Y.rnd(1000, 1500) * p, f2: Y.rnd(1600, 2000) * p, gl: 0.03, a: 0.002, r: 0.05, v: 0.07 * v }));
      return end;
    },
    [S_POP](Y, c, d, t, p, v) {
      return Y.T(c, d, t, { f: 1200 * p, f2: 1800 * p, gl: 0.03, a: 0.002, r: 0.05, v: 0.1 * v });
    },
  };

  // Partikel (höchstens 3 Rechtecke). HD: ein Bild je Partikel (p.eiswagen:…), Variante nach p.color bzw. p.seed;
  // ohne Bild die alten Rechtecke.
  const particles = {
    [TROPFEN](Y, p, x, y) {
      const n = tropfBild(p.color);
      if (bild(n)) Y.spr(n, x, y); else Y.R(x, y, 1, 2, p.color || '#fff0b8');
    },
    [BLASE](Y, p, x, y) {
      const k = Math.floor((p.seed || 0) * 3) % 3;
      if (bild(BLASE_BILD[k])) { Y.spr(BLASE_BILD[k], x + 0.5, y + 0.5); return; }
      Y.R(x - 1, y - 1, 3, 3, BLASE_COL[k]);
      Y.P(x, y, BLASE_IN); Y.P(x - 1, y - 1, C.white);
    },
    [STREUSEL](Y, p, x, y) {
      const k = Math.floor((p.seed || 0) * STREU.length) % STREU.length;
      if (bild(STREU_BILD[k])) Y.spr(STREU_BILD[k], x + 0.5, y + 0.5); else Y.P(x, y, STREU[k]);
    },
  };

  const icons = {
    [N('eis')]: { rows: ['..ppp..', '.ppwpp.', '.ppppp.', '..ooo..', '..ooo..', '...o...', '...o...'],
      pal: { p: C.pink, w: C.white, o: WAFFEL } },
  };

  // ---------------------------------------------------------------------------
  // Aktionen
  const actions = {
    [HIN]: {   // Besuch ist da: hinlaufen und Eis, Ballon oder Seifenblasen holen
      band: 'wunsch', stages: ALLE, cooldown: 20,
      plan(S, c, ctx) {
        if (ctx && ctx.dl < 0.5) return null;
        const o = besucherDa(S, c), d = daten(S);
        if (!o || bedient(c, d.besuch)) return null;
        const art = ART_VON[o.type], klein = !!KLEIN[stufe(c)];
        if (art === 'eis' && istEis(c.item)) return null;
        if (art === 'ballon' && (maske(o.state.n) === 0 || istBallon(c.item))) return null;
        let score = art === 'eis' || klein ? TUNE.hinScore : TUNE.hinScoreGross;
        if (c.item && art !== 'seifen') score *= 0.6;
        return { score, target: o.id };
      },
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target);
        return !!o && hinschicken(S, c, o, S.chars.indexOf(c));
      },
      arrive(S, c, goal) {
        const o = goal && PS.Sim.findObj(S, goal.obj);
        if (!o) return;
        c.dir = o.x + PS.R.types[o.type].w / 2 >= c.x ? 1 : -1;
        const seifen = o.type === SEIFENMANN;
        PS.Sim.busy(S, c, { dur: seifen ? 6 : 2.5, pose: seifen ? HUEPFEN : KAUFEN, action: HIN, data: { obj: o.id } });
      },
      done(S, c, data, interrupted) {
        const o = !interrupted && data && PS.Sim.findObj(S, data.obj);
        if (o) kaufen(S, c, o, false);
      },
    },
    [N('eis_essen')]: {   // Eis in der Hand schmilzt: gleich schlecken
      band: 'routine', stages: ALLE, cooldown: 4,
      plan(S, c) { return istEis(c.item) ? { score: TUNE.essenScore } : null; },
      run(S, c) { return PS.Sim.useItem(S, c) === true; },
    },
    [N('zusammen')]: {   // nur über das Miteinander-Rad: zusammen zum Besuch
      band: 'wunsch', stages: ALLE, cooldown: 30,
      ring: { icon: N('eis'), on: 'char', minHerzen: 0, when(S, a) { return !!besucherDa(S, a); } },
      plan() { return null; },
      run(S, a, plan) {
        const o = besucherDa(S, a);
        if (!o) return false;
        const ok = hinschicken(S, a, o, 0);
        const b = plan && plan.target ? PS.Sim.findChar(S, plan.target) : null;
        if (b && b !== a && ortVon(b) === ortVon(a)) hinschicken(S, b, o, 1);
        return ok;
      },
    },
  };

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Eiswagen & Straßenbesuch',
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['eiswagen:ballon'],
    requires: ['grundhaus'], optional: ['geld', 'gefuehle', 'wetter', 'miteinander'], canDisable: true,
    types, items, poses, sounds, particles, icons, actions,
    on: {
      dayStart(e) { planen(e.S, daten(e.S), e.day); ballonMorgen(e.S, heute(e.S)); },
      // abgestellter Ballon: merkt sich seinen Spieltag (aus der Hand abgestellt, gekauft, von Tests angelegt)
      objectAdded(e) { if (istBallonObj(e.o) && !(e.o.state.tag >= 0)) e.o.state.tag = heute(e.S); },
      weatherChange(e) {   // Regen oder Schnee: der Besucher fährt freundlich weiter
        if (trocken(e.S)) return;
        const d = daten(e.S), o = besucherObj(e.S, d);
        if (o && d.besuch.phase !== 'geht') abfahrt(e.S, o, d.besuch);
      },
      nightStart(e) {
        const d = daten(e.S), o = besucherObj(e.S, d);
        if (o && d.besuch.phase !== 'geht') abfahrt(e.S, o, d.besuch);
      },
    },
    tickSlow(S) { ballonsPruefen(S); tickSlow(S); },
    // fertig aufgestiegene Ballons (nicht während der Kern die Objekte durchläuft)
    tick(S) {
      const l = S._eisWeg;
      if (!l || !l.length) return;
      S._eisWeg = null;
      for (let i = 0; i < l.length; i++) PS.World.removeObject(S, l[i], N('davon'));
    },
    loaded(S) {
      aufraeumen(S);
      for (const o of S.objects) if (istBallonObj(o) && !(o.state.tag >= 0)) o.state.tag = heute(S);   // alte Spielstände
    },
    // Kern-Filter 'aufraeumen' (plan/07 §1.2, 52-kiste.js): eigene Dinge räumt das Pack selbst weg
    filters: { aufraeumen: filterAufraeumen },
    ui: {
      settings: {
        kommt: { label: 'Eiswagen und Straßenbesuch (warme Tage)', type: 'choice',
          choices: [['oft', 'Fast jeden warmen Tag'], ['selten', 'Ab und zu'], ['aus', 'Aus']], default: 'oft' },
      },
      parentMenu: [{
        id: N('rufen'), label: 'Eiswagen jetzt kommen lassen', order: 60,
        run(S) { return rufen(S, 'eis') ? 'Der Eiswagen ist unterwegs.' : 'Gerade nicht: Es ist Nacht oder schon jemand da.'; },
      }],
    },
    save: { sanitize(d) { return sanitize(d); } },
    api: {
      rufen,
      /** aktueller Besuch: { art, phase } oder null */
      besuch(S) { const d = daten(S), b = d.besuch; return b && besucherObj(S, d) ? { art: b.art, phase: b.phase } : null; },
      istEis, istBallon,
      SORTEN: SORTEN.map((s) => s.id), FARBEN: FARBEN.map((f) => f.id), ARTEN: ARTEN.slice(),
      // für Tests und andere Packs: Kaufen ohne Weg (z. B. Ladenpacks), Tagesplan
      kaufen(S, c, o) { kaufen(S, c, o, false); },
      tagesplan,
      // Aufräumen (plan/07 §3): Ballon jetzt losfliegen lassen, fällige Ballon-Postkarten, Filter für Tests
      losfliegen, ballonKarten: (S) => daten(S).karten.slice(), filterAufraeumen, FLUG, FLUG_INNEN, imBild,
    },
    tune: TUNE,
  });
})(globalThis.PS = globalThis.PS || {});
