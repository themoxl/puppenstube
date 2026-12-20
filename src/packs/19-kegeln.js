// Pack „Kegelbahn“ (kegeln, Welle 4, Datei 19). In plan/01 gibt es keinen Block für Welle 4; dieser Entwurf folgt
// 01 §1 (Ursache und Wirkung, kein Scheitern, Miteinander) und §2.3 (Antippen, Durchwechseln, Zusammenbringen,
// Miteinander-Rad), vergleichbar mit #23 musik.
//
// Entwurf (was das Kind sieht und tut)
//   Dinge
//   | Ding                    | Aussehen                                         | Tippen (ohne Figur)              | Mit Figur        | Bed. |
//   |-------------------------|--------------------------------------------------|----------------------------------|------------------|------|
//   | `kegelbahn` 44×24 innen | Holzbahn, Kugelkasten links, 9 weiße Kegel in    | Kugel rollt, Kegel fallen mit    | kegeln, zu zweit | S    |
//   |                         | Rautenform (der König in der Mitte mit goldenem  | Klappern; liegen alle: neu       | abwechselnd      |      |
//   |                         | Krönchen), Kegelfang, grüner Kegelaufsteller mit | aufstellen; Haube des Aufstellers|                  |      |
//   |                         | Zugschnur und 5 Sternlampen (leuchten nachts)    | oder Zugschnur: jederzeit auf-   |                  |      |
//   |                         |                                                  | stellen; Kegel antippen: Wurf    |                  |      |
//   | `kegelspiel` 30×13      | bunte Holzkegel auf blauer Filzmatte, rote Kugel | wie oben; liegen alle, hüpfen    | kegeln (auch     | S    |
//   | drinnen und draußen     |                                                  | sie nacheinander wieder hoch     | Kleinkinder)     |      |
//   - Kein Scheitern: Jeder Wurf trifft mindestens einen Kegel. Es gibt kein Zählen, keine Ziffern, keinen Verlierer.
//   - „Alle Neune“ (alle auf einmal): Konfetti, Jubel, eine Sternlampe am Aufsteller geht an (bleibt an, bis 5).
//     Rest abgeräumt: kleiner Jubel. Versteckte Überraschung „Kranz“: alle außer dem König fallen → der König funkelt.
//   - Zwei Figuren an einer Bahn wechseln sich ab. Räumen sie ab, klatschen sie sich ab (Herzen, Freundschaft +1).
//     Zuschauer in der Nähe jubeln mit. Liegen alle Kegel, zieht die Figur, die dran ist, an der Schnur.
//   - Standort: Die Kegelbahn steht von selbst im Keller (Ort 'ausbau:keller', Vorratsraum x 238–282, Werferplätze
//     230 und 235, nur wenn frei; Regal von ausbau bei 298).
//     Ohne ausbau oder ohne Platz kommt sie wie das Kegelspiel über die Möbelkiste (einrichten, Reiter „spielen“).
//   - Autonomie: `kern:objekt` über need/rate (Spaß); dazu eigene Aktionen
//       kegeln:zusammen   zu zweit kegeln gehen (Band wunsch; auch Eintrag im Miteinander-Rad, Symbol Kegel)
//       kegeln:mitspielen bei einem laufenden Spiel mitmachen (freier Platz an der Bahn)
//       kegeln:anfeuern   neben der Bahn stehen und klatschen (Pose kegeln:jubeln)
//   - Systeme (alle weich): Können „sport“ (type.skill; ab Sternen etwas öfter alle Neune), Gefühle (verspielt, stolz,
//     glücklich, aufgeregt), Freundschaft (PS.Life.bump), Preise über catalog.price (ohne geld / „Geld aus“ gratis).
//   - Elternschalter: „Figuren kegeln von selbst“ (Standard an).
//   Töne (03 §4.3): ball_roll, pins_clatter, pinsetter, pins_pop, bowl_cheer, high_five. Partikel: konfetti.
//
// Technik
//   Zustand je Bahn in o.state: kegel (Bitmaske der stehenden Kegel, 511 = alle) und neun (alle Neune auf dieser
//   Bahn), beide gespeichert. Würfe und Aufstellen laufen als Animation über S.time (Echtzeit, auch in der Pause):
//   Laufzeitfelder _wurfT/_trifft/_klapper/_setzT/_alt/_dran (nie gespeichert). Das Ergebnis eines Wurfs steht beim
//   Antippen fest (seedbarer Zufall), Klappern und Jubel kommen beim Aufprall über type.tick (aufloesen); auch das
//   nächste Antippen oder fx holt einen ausstehenden Aufprall nach. Zeichnen liest nur, ruft nie den Zufall.
//   Pack-Daten S.ext.kegeln = { wuerfe, neuner, kraenze, spiele } (Statistik für Eltern/andere Packs).
// Bietet: Ereignisse 'kegeln:wurf' {S, o, c, kegel}, 'kegeln:alleneune' {S, o, c}, 'kegeln:abgeraeumt' {S, o, c},
//   'kegeln:kranz' {S, o, c}. API (PS.Packs.api('kegeln')): werfen(S, o, c), aufstellen(S, o, c), spielzug(S, c, o),
//   stehend(o), istKegelbahn(o), wirft(S, o), statistik(S).
// Nutzt: PS.Sim.Cmd.use/walkTo/busy/sfx/puff/say/findObj/findChar, PS.Loc.of (objRect, floorY, clampX),
//   PS.Life.bump/stage, PS.Skills.level, PS.Feelings.cause, PS.Settings, type.tick/hit/tap/glow/use.start/end,
//   Tipp-Punkt r.tx/r.ty im tap (Kernpflege K9), pose fx.
//   Optional (nur weich): ausbau (Ort Keller), miteinander (liest ring), einrichten (Katalog), geld, gefuehle, charakter.
// Kern-Wünsche (offen, K17): Kern-Hilfe „Objekt autonom benutzen“ ohne cmdT/Plappern (heute Cmd.use).
// Stil: Farben aus PS.C bzw. gemischt, Umriss C.ink über box(), Kegelbahn ≈ 65, Kegelspiel ≈ 40 Rechtecke, kein Text.
// HD (plan/04 §5, H2 Teil 2): Typen zeichnen über sprite (Gesamtbild bzw. Grundbild '.leer') und overlay (Kegel,
//   Kugel, Aufsteller als Teilbilder an den Code-Koordinaten), Konfetti und Symbol als Bild. drawBahn/drawSpiel
//   und die Pixelkarte bleiben bis H3 als Rückfall. Keine Orte, Posen-Bilder, Hand-Dinge oder Figurenteile.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'kegeln';
  const n = (k) => ID + ':' + k;

  // Typen, Posen, Aktionen
  const BAHN = n('kegelbahn'), SPIEL = n('kegelspiel');
  const P_WERFEN = n('werfen'), P_JUBELN = n('jubeln');
  const A_ZUSAMMEN = n('zusammen'), A_MITSPIELEN = n('mitspielen'), A_ANFEUERN = n('anfeuern');
  // Klänge (03 §4.3: englisch, thema_ding)
  const K_ROLL = n('ball_roll'), K_KLAPPER = n('pins_clatter'), K_SETZEN = n('pinsetter'), K_PLOPP = n('pins_pop');
  const K_JUBEL = n('bowl_cheer'), K_KLATSCH = n('high_five');
  // Partikel, Symbole, Ereignisse
  const T_KONFETTI = n('konfetti'), I_KEGEL = n('kegel');
  const E_WURF = n('wurf'), E_NEUNE = n('alleneune'), E_ABGERAEUMT = n('abgeraeumt'), E_KRANZ = n('kranz');

  const ALLE_STUFEN = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const GROSS = ['kind', 'teen', 'erwachsen', 'senior'];

  // Zahlen, die der Integrator abstimmen darf (99-abstimmung)
  const TUNE = {
    neunChance: 0.3,        // erster Wurf: alle Neune
    kranzChance: 0.06,      // erster Wurf: alle außer dem König
    abraeumChance: 0.45,    // weitere Würfe: der ganze Rest
    sportBonus: 0.04,       // je Können-Stern „sport“ (höchstens +0,2)
    rate: 12,               // Spaß pro Sekunde beim Kegeln
    appealMit: 1.6,         // spielt schon jemand, lockt der freie Platz
    scoreZusammen: 26,
    scoreMitspielen: 34,
    scoreAnfeuern: 20,
  };

  // ---------------------------------------------------------------------------
  // Kegel in Rautenform, von der Seite gesehen. u = Spalte entlang der Bahn (0 vorne beim Werfer), v = Tiefe
  // (+2 hinten, −2 vorne). Bildschirm: x = 3u − v, Fußpunkt y = Bahn + 2 − v. Index 4 ist der König.
  const KEGEL = [
    { u: 0, v: 0 }, { u: 1, v: 1 }, { u: 1, v: -1 }, { u: 2, v: 2 }, { u: 2, v: 0 },
    { u: 2, v: -2 }, { u: 3, v: 1 }, { u: 3, v: -1 }, { u: 4, v: 0 },
  ];
  for (const k of KEGEL) { k.x = 3 * k.u - k.v; k.dy = 2 - k.v; }
  const REIHE = [3, 1, 6, 0, 4, 8, 2, 7, 5];     // Zeichenfolge: hinten zuerst
  const ALLE = 511, KOENIG = 4, KOENIG_BIT = 1 << KOENIG;

  // Maße und Zeiten je Typ (relativ zur linken oberen Ecke)
  //   deck: x der Kegel, yb: hinterer Rand der Lauffläche, pinH: Kegelhöhe, ball0/ziel: Kugel von/bis (x),
  //   kugelY: oberste Zeile der rollenden Kugel, ruheY: Kugel im Kasten, roll/back/setz: Sekunden,
  //   lieg: Länge eines liegenden Kegels, auf: Tipp-Flächen des Aufstellers [x0, y0, x1, y1, …] (x1/y1 exklusiv):
  //   Haube oben rechts (über den Kegelköpfen, Kegel ab Zeile 8) und Zugschnur links davon. Die Kegel selbst sind
  //   das Wurfziel. Das Kegelspiel hat keinen Aufsteller (null): Antippen wirft immer, liegen alle, hüpfen sie hoch.
  const LAY = {
    [BAHN]: { deck: 26, yb: 15, pinH: 7, ball0: 1, ziel: 22, kugel: 4, kugelY: 13, ruheY: 10, roll: 0.9, grube: 0.25,
      back: 0.8, setz: 0.9, halb: 0.4, lieg: 5, haube: true, pitch: 1, auf: [21, -5, 47, 8, 19, 8, 26, 14] },
    [SPIEL]: { deck: 14, yb: 6, pinH: 5, ball0: 2, ziel: 11, kugel: 3, kugelY: 5, ruheY: 5, roll: 0.75, grube: 0,
      back: 0.6, setz: 0.7, halb: 0.15, lieg: 4, haube: false, pitch: 1.3, auf: null },
  };
  for (const k in LAY) LAY[k].fertig = LAY[k].roll + LAY[k].grube + LAY[k].back;

  // Farben (einmal gemischt, nie pro Bild)
  const mix = U.mix;
  const BAHNHOLZ = mix(C.woodLight, C.white, 0.4), BAHN_L = mix(BAHNHOLZ, C.white, 0.45), BAHN_D = mix(BAHNHOLZ, C.wood, 0.45);
  const FANG = mix(C.purple, C.ink, 0.4), FANG_L = mix(FANG, C.white, 0.18);
  const HAUBE = mix(C.green, C.ink, 0.18), HAUBE_L = mix(HAUBE, C.white, 0.35), HAUBE_D = mix(HAUBE, C.ink, 0.35);
  const STERN = mix(C.yellow, C.white, 0.35), STERN_HOF = C.lightWarm;
  const PIN = C.white, PIN_S = C.greyLight, PIN_R = C.red;
  const KUGEL = C.blue, KUGEL_L = mix(C.blue, C.white, 0.5), KUGEL_D = mix(C.blue, C.ink, 0.3);
  const ROT = C.red, ROT_L = mix(C.red, C.white, 0.45);
  const FILZ = mix(C.blue, C.white, 0.25), FILZ_L = mix(FILZ, C.white, 0.35), FILZ_D = mix(FILZ, C.ink, 0.3);
  const BUNT = [C.red, C.orange, C.yellow, C.green, C.purple, C.teal, C.blue, C.pink, C.orange];
  const BUNT_L = BUNT.map((c) => mix(c, C.white, 0.45));
  const BUNT_D = BUNT.map((c) => mix(c, C.ink, 0.3));
  const KONFETTI = [C.red, C.yellow, C.blue, C.green, C.pink, C.purple, C.orange];
  // Arme [links, rechts]: 0 unten, 1 oben (feste Listen, nichts wird pro Bild erzeugt)
  const ARME_RUHE = [0, 0], ARME_WURF = [0, 1], ARME_JUBEL_A = [1, 1], ARME_JUBEL_B = [1, 0], ARME_KLATSCH = [1, 1];

  // ---------------------------------------------------------------------------
  // Hilfen
  const lay = (o) => (o && LAY[o.type]) || null;
  const istBahn = (o) => !!(o && LAY[o.type]);
  const ortVon = (e) => (e && e.loc) || PS.Loc.home;
  const rect = (o) => PS.Loc.of(o).objRect(o);
  const bodenY = (o) => PS.Loc.of(o).floorY(o.level || 0);
  const zahl = (v) => { const x = Number(v); return isFinite(x) ? U.clamp(Math.floor(x), 0, 1e7) : 0; };
  function bits(m) { let k = 0; for (let i = 0; i < 9; i++) if (m & (1 << i)) k++; return k; }
  const stufe = (c) => PS.Life.stage(c);
  const typDef = (name) => PS.R.types[name] || null;
  function darf(c, o) {
    const t = typDef(o.type);
    const st = t && t.use && t.use.stages;
    return !st || st.indexOf(stufe(c)) >= 0;
  }
  const selbst = () => PS.Settings.get(ID, 'selbst') !== false;
  function niedrig(c) {
    for (const k in c.needs) if (c.needs[k] < 25) return true;
    return false;
  }
  // Töne, Partikel und Plappern prüft der Kern selbst (nur am angezeigten Ort)
  const ton = (S, at, name, vol, pitch) => PS.Sim.sfx(name, { volume: vol, pitch, at });
  const puff = (S, o, kind, x, y, k, opts) => PS.Sim.puff(S, ortVon(o), kind, x, y, k, opts);

  // Pack-Daten (S.ext.kegeln, legt der Kern über save.sanitize an)
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    return { wuerfe: zahl(d.wuerfe), neuner: zahl(d.neuner), kraenze: zahl(d.kraenze), spiele: zahl(d.spiele) };
  }
  const daten = (S) => S.ext[ID] || (S.ext[ID] = sanitize());

  // Wer benutzt die Bahn gerade?
  const spieltAn = (c, o) => !!(c && o && c.mode === 'use' && c.use && c.use.objId === o.id);
  function spieler(S, o, out) {
    out.length = 0;
    for (const c of S.chars) if (spieltAn(c, o)) out.push(c);
    return out;
  }
  const LISTE = [];
  function freiePlaetze(o) {
    const t = typDef(o.type);
    const k = (t && t.use && t.use.slots.length) || 0;
    let belegt = 0;
    if (Array.isArray(o.occ)) for (const x of o.occ) if (x) belegt++;
    return Math.max(0, k - belegt);
  }
  // nächste Bahn im eigenen Ort, die c benutzen darf und mindestens `frei` freie Plätze hat
  function naechsteBahn(S, c, frei, objects) {
    let best = null, bestD = 1e9;
    const loc = ortVon(c);
    for (const o of objects || S.objects) {
      if (!istBahn(o) || o.held || ortVon(o) !== loc || !darf(c, o) || freiePlaetze(o) < frei) continue;
      const d = Math.abs(o.x - c.x) + (o.level === c.level ? 0 : 120);
      if (d < bestD) { bestD = d; best = o; }
    }
    return best;
  }

  // ---------------------------------------------------------------------------
  // Zeit einer laufenden Animation (Echtzeit S.time); −1 = keine
  function seit(S, t0) {
    const now = S && typeof S.time === 'number' ? S.time : 0;
    return typeof t0 === 'number' && now >= t0 ? now - t0 : -1;
  }
  function wirft(S, o) { const t = seit(S, o.state._wurfT); return t >= 0 && t < lay(o).fertig; }
  function setzt(S, o) { const t = seit(S, o.state._setzT); return t >= 0 && t < lay(o).setz; }
  const beschaeftigt = (S, o) => wirft(S, o) || setzt(S, o);

  // Animations-Uhr einer Figur (c.anim); Ereigniszeiten stehen im Laufzeitfeld c._kegeln
  function merke(c, key) {
    if (!c) return;
    const k = c._kegeln || (c._kegeln = { w: -9, j: -9, z: -9 });
    k[key] = typeof c.anim === 'number' ? c.anim : 0;
  }
  function seitFigur(c, key) {
    const k = c && c._kegeln;
    if (!k || typeof c.anim !== 'number') return -1;
    const d = c.anim - k[key];
    return d >= 0 ? d : -1;
  }

  // ---------------------------------------------------------------------------
  // Würfeln: welche Kegel fallen? Mindestens einer, vorne eher als hinten.
  function wurfErgebnis(S, steh, c) {
    const anz = bits(steh);
    if (!anz) return 0;
    const bonus = c ? Math.min(0.2, (PS.Skills.level(S, c, 'sport') | 0) * TUNE.sportBonus) : 0;
    if (steh === ALLE) {
      if (U.chance(TUNE.neunChance + bonus)) return ALLE;
      if (U.chance(TUNE.kranzChance)) return ALLE & ~KOENIG_BIT;
    } else if (U.chance(TUNE.abraeumChance + bonus)) {
      return steh;
    }
    if (anz === 1) return steh;
    const k = U.randi(steh === ALLE ? 3 : 1, anz - 1);
    const kand = [];
    for (let i = 0; i < 9; i++) if (steh & (1 << i)) kand.push({ i, key: KEGEL[i].u + U.rand(0, 2.5) });
    kand.sort((a, b) => a.key - b.key);
    let m = 0;
    for (let j = 0; j < k; j++) m |= 1 << kand[j].i;
    return m;
  }

  // Ein Wurf (Kind tippt oder Figur ist dran). Das Ergebnis steht sofort fest, gezeigt wird es beim Aufprall.
  function werfen(S, o, c) {
    if (!istBahn(o)) return false;
    aufloesen(S, o);
    if (beschaeftigt(S, o)) return false;
    const s = o.state, L = lay(o);
    const steh = (s.kegel | 0) & ALLE;
    if (!steh) return aufstellen(S, o, c);
    const treffer = wurfErgebnis(S, steh, c);
    s._wurfT = S.time;
    s._trifft = treffer;
    s._klapper = false;
    s._von = c ? c.id : null;
    s._neune = steh === ALLE && treffer === ALLE;
    s._kranz = steh === ALLE && treffer === (ALLE & ~KOENIG_BIT);
    s.kegel = steh & ~treffer;
    s._ab = !s._neune && s.kegel === 0;
    const d = daten(S);
    d.wuerfe++;
    if (s._neune) { d.neuner++; s.neun = Math.min(99, (s.neun | 0) + 1); }
    if (s._kranz) d.kraenze++;
    if (c) {
      merke(c, 'w');
      c.dir = 1;
      if (U.chance(0.35)) PS.Sim.say(c, 'happy', 1);
    }
    ton(S, o, K_ROLL, 0.8, L.pitch);
    PS.emit(E_WURF, { S, o, c: c || null, kegel: bits(treffer) });
    return true;
  }

  // Aufprall: Klappern, Funken, bei alle Neune Konfetti und Jubel (einmal je Wurf)
  function aufloesen(S, o) {
    const s = o.state, L = lay(o);
    if (s._klapper !== false) return false;
    const t = seit(S, s._wurfT);
    if (t >= 0 && t < L.roll) return false;     // Kugel rollt noch
    s._klapper = true;
    const r = rect(o), px = r.x + L.deck + 6, py = r.y + L.yb - 2;
    const k = bits(s._trifft | 0);
    ton(S, o, K_KLAPPER, Math.min(1, 0.45 + 0.07 * k), L.pitch);
    puff(S, o, 'sparkle', px, py, Math.min(4, 1 + (k >> 1)), { spread: 6, color: C.lightWarm });
    const c = s._von ? PS.Sim.findChar(S, s._von) : null;
    if (s._neune) feiern(S, o, c, true);
    else if (s._ab) feiern(S, o, c, false);
    else if (s._kranz) {
      puff(S, o, 'sparkle', r.x + L.deck + KEGEL[KOENIG].x + 1, r.y + L.yb - L.pinH, 6, { spread: 5, color: C.yellow });
      ton(S, o, 'sparkle', 0.8, 1.2);
      if (c) PS.Feelings.cause(S, c, 'gluecklich', { staerke: 2, quelle: ID });
      PS.emit(E_KRANZ, { S, o, c: c || null });
    }
    return true;
  }

  // Alle Neune (gross) oder abgeräumt: Konfetti, Jubel, Abklatschen, Zuschauer freuen sich
  function feiern(S, o, c, gross) {
    const L = lay(o), r = rect(o), px = r.x + L.deck + 6;
    puff(S, o, T_KONFETTI, px, r.y + 2, gross ? 12 : 6, { spread: 12, vy: -55, g: 110, life: 1.6, floor: bodenY(o) - 1 });
    if (gross) puff(S, o, 'star', px, r.y, 3, { spread: 8, vy: -24 });
    ton(S, o, K_JUBEL, gross ? 1 : 0.6, 1);
    const mit = spieler(S, o, LISTE);
    if (c) {
      merke(c, 'j');
      PS.Feelings.cause(S, c, gross ? 'stolz' : 'gluecklich', { staerke: 2, quelle: ID });
      PS.Sim.say(c, 'excited', gross ? 3 : 2);
    }
    if (mit.length >= 2) abklatschen(S, o, mit[0], mit[1]);
    // Zuschauer in der Nähe (höchstens 3)
    let z = 0;
    for (const b of S.chars) {
      if (z >= 3 || b === c || spieltAn(b, o) || ortVon(b) !== ortVon(o) || Math.abs(b.x - r.x - r.w / 2) > 90) continue;
      if (b.mode === 'held' || b.mode === 'fall' || b.mode === 'travel') continue;
      z++;
      merke(b, 'j');
      PS.Feelings.cause(S, b, 'aufgeregt', { staerke: 1, quelle: ID });
      PS.Sim.say(b, 'excited', 2);
      PS.Sim.puff(S, ortVon(b), 'heart', b.x, b.y - 26, 1, { vy: -14 });
    }
    PS.emit(gross ? E_NEUNE : E_ABGERAEUMT, { S, o, c: c || null });
  }

  // Zwei Mitspieler klatschen sich ab
  function abklatschen(S, o, a, b) {
    merke(a, 'j');
    merke(b, 'j');
    a.dir = b.x >= a.x ? 1 : -1;
    b.dir = -a.dir;
    ton(S, o, K_KLATSCH, 0.9, 1);
    const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y);
    PS.Sim.puff(S, ortVon(a), 'heart', mx, my - 26, 2, { vy: -16, spread: 4 });
    PS.Sim.puff(S, ortVon(a), 'sparkle', mx, my - 20, 3, { spread: 3 });
    PS.Life.bump(S, a, b, 1);
    PS.Feelings.cause(S, a, 'gluecklich', { staerke: 1, quelle: ID });
    PS.Feelings.cause(S, b, 'gluecklich', { staerke: 1, quelle: ID });
  }

  // Kegel wieder aufstellen (Aufsteller bzw. hüpfende Kegel beim Kegelspiel)
  function aufstellen(S, o, c) {
    if (!istBahn(o)) return false;
    aufloesen(S, o);
    if (beschaeftigt(S, o)) return false;
    const s = o.state, L = lay(o);
    s._alt = (s.kegel | 0) & ALLE;
    s._setzT = S.time;
    s._wurfT = null;
    s._trifft = 0;
    s.kegel = ALLE;
    if (c) merke(c, 'z');
    ton(S, o, L.haube ? K_SETZEN : K_PLOPP, 0.9, 1);
    if (!L.haube) {
      const r = rect(o);
      puff(S, o, 'sparkle', r.x + L.deck + 6, r.y + 2, 3, { spread: 6 });
    }
    return true;
  }

  // Hat der Finger den Aufsteller getroffen? Tipp-Punkt r.tx/r.ty (Weltkoordinaten) liefert der Kern (K9);
  // ohne ihn (Cmd.tapObj ohne Punkt) zählt der Tipp als Wurf.
  function amAufsteller(o, r) {
    const z = lay(o).auf;
    if (!z || !r || typeof r.tx !== 'number' || typeof r.ty !== 'number') return false;
    const x = r.tx - r.x, y = r.ty - r.y;
    for (let i = 0; i < z.length; i += 4) if (x >= z[i] && x < z[i + 2] && y >= z[i + 1] && y < z[i + 3]) return true;
    return false;
  }

  // Antippen ohne Figur: Bahn und Kegel werfen, liegen alle, wird aufgestellt; Aufsteller stellt jederzeit auf
  function tippen(S, o, r) {
    const s = o.state, L = lay(o);
    aufloesen(S, o);
    if (!beschaeftigt(S, o)) {
      if ((amAufsteller(o, r) || !(s.kegel & ALLE)) ? aufstellen(S, o, null) : werfen(S, o, null)) return;
    }
    // die Kugel rollt noch: kurz wackeln, leiser Klick (jede Berührung antwortet)
    s.wiggle = 0.6;
    ton(S, o, 'tap', 0.5, L.haube ? 0.9 : 1.2);
  }

  // Großzügige Trefferfläche (die Haube ragt für den Finger etwas nach oben)
  function treffen(o, x, y, r) {
    return x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.y - 4 && y <= r.y + r.h + 3;
  }

  // ---------------------------------------------------------------------------
  // Mit Figur: abwechselnd werfen (pose fx). Wer dran ist, wirft; liegen alle, zieht sie an der Schnur.
  function spielzug(S, c, o) {
    if (!spieltAn(c, o)) return false;
    aufloesen(S, o);
    if (beschaeftigt(S, o)) return false;
    const s = o.state;
    const dran = s._dran ? PS.Sim.findChar(S, s._dran) : null;
    if (dran && dran !== c && spieltAn(dran, o)) return false;
    s._dran = c.id;
    if (!(s.kegel & ALLE)) return aufstellen(S, o, c);
    if (!werfen(S, o, c)) return false;
    for (const b of spieler(S, o, LISTE)) if (b !== c) { s._dran = b.id; break; }
    return true;
  }

  function spielBeginn(S, c, o) {
    const s = o.state;
    const dran = s._dran ? PS.Sim.findChar(S, s._dran) : null;
    if (!dran || !spieltAn(dran, o)) s._dran = c.id;
    c.dir = 1;
    merke(c, 'z');
  }

  function spielEnde(S, c, o, interrupted) {
    const s = o.state;
    if (s._dran === c.id) {
      s._dran = null;
      for (const b of spieler(S, o, LISTE)) if (b !== c) { s._dran = b.id; break; }
    }
    if (interrupted) return;
    daten(S).spiele++;
    PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });
    PS.Sim.puff(S, ortVon(c), 'star', c.x, c.y - 24, 1, { vy: -14 });
  }

  // Lockt mehr, wenn schon jemand spielt (so entsteht ein Spiel zu zweit); Elternschalter dämpft nur
  function lockt(S, c, o) {
    let f = selbst() ? 1 : 0.1;
    for (const b of S.chars) if (b !== c && spieltAn(b, o)) { f *= TUNE.appealMit; break; }
    return f;
  }

  // ---------------------------------------------------------------------------
  // Zeichnen (heißer Pfad: keine Listen, keine Closures, nur feste Farben)
  function kegelStehend(R, P, px, base, h, i, bunt) {
    const y = base - h;
    if (bunt) {
      R(px, y, 2, h, BUNT[i]);
      R(px + 1, y + 2, 1, h - 2, BUNT_D[i]);
      P(px, y, BUNT_L[i]);
    } else {
      R(px, y, 2, h, PIN);
      R(px + 1, y + 3, 1, h - 3, PIN_S);
      R(px, y + 2, 2, 1, PIN_R);
    }
    if (i === KOENIG) P(px + (bunt ? 1 : 0), y - 1, C.yellow);
  }
  function kegelKippt(R, px, base, h, i, bunt) {
    const col = bunt ? BUNT[i] : PIN;
    R(px, base - 3, 2, 3, col);
    R(px + 1, base - h + 1, 2, h - 3, col);
    R(px + 2, base - h + 2, 1, 1, bunt ? BUNT_D[i] : PIN_R);
  }
  function kegelLiegt(R, px, base, len, i, bunt) {
    R(px, base - 2, len, 2, bunt ? BUNT[i] : PIN);
    R(px + len - 2, base - 2, 1, 2, bunt ? BUNT_D[i] : PIN_R);
  }

  // Lage der neun Kegel nach Zustand und Animation in out[i]: 2 steht, 1 kippt, 0 liegt (Code und HD-Bild)
  const LAGE = [2, 2, 2, 2, 2, 2, 2, 2, 2];
  function lagen(s, S, L, out) {
    const tw = seit(S, s._wurfT), ts = seit(S, s._setzT);
    const inSetz = ts >= 0 && ts < L.setz;
    const inWurf = !inSetz && tw >= 0 && tw < L.roll + 0.5;
    const steh = typeof s.kegel === 'number' ? s.kegel & ALLE : ALLE;   // ohne Zustand (Kontaktbogen): alle stehen
    const alt = (s._alt | 0) & ALLE, trifft = (s._trifft | 0) & ALLE;
    for (let i = 0; i < 9; i++) {
      const b = 1 << i, p = KEGEL[i];
      let st = steh & b ? 2 : 0;
      if (inSetz) {
        if (L.haube) st = ts < L.halb ? (alt & b ? 2 : 0) : 2;
        else st = alt & b || ts >= L.halb + 0.05 * i ? 2 : 0;
      } else if (inWurf && trifft & b) {
        const f = L.roll + 0.04 * p.u;
        st = tw < f ? 2 : tw < f + 0.18 ? 1 : 0;
      }
      out[i] = st;
    }
    return out;
  }

  // Alle neun Kegel nach Zustand und Animation
  function zeichneKegel(R, P, x, y, s, S, L, bunt) {
    lagen(s, S, L, LAGE);
    const dx = x + L.deck, yb = y + L.yb;
    for (let k = 0; k < 9; k++) {
      const i = REIHE[k], p = KEGEL[i], st = LAGE[i];
      const px = dx + p.x, base = yb + p.dy;
      if (st === 2) kegelStehend(R, P, px, base, L.pinH, i, bunt);
      else if (st === 1) kegelKippt(R, px, base, L.pinH, i, bunt);
      else kegelLiegt(R, px, base, L.lieg, i, bunt);
    }
  }

  // Ort der Kugel (logisch, ungerundet; linke obere Ecke) in out: im Kasten bzw. auf der Matte (ruht), rollend
  // oder auf dem Rückweg (klein: Rücklauf vorn an der Bahn). false = in der Grube hinter dem Kegelfang.
  const KUGEL_ORT = { x: 0, y: 0, klein: false, ruht: true };
  function kugelOrt(x, y, s, S, L, gross, out) {
    const tw = seit(S, s._wurfT);
    out.x = x + L.ball0; out.y = y + L.ruheY; out.klein = false; out.ruht = true;
    if (tw < 0 || tw >= L.fertig) return true;
    out.ruht = false;
    if (tw < L.roll) {
      out.x = x + L.ball0 + (L.ziel - L.ball0) * (tw / L.roll);
      out.y = tw < 0.12 ? y + L.ruheY : y + L.kugelY;
    } else if (tw < L.roll + L.grube) {
      return false;
    } else {
      const q = (tw - L.roll - L.grube) / L.back;
      if (gross) { out.x = x + 40 - 38 * q; out.y = y + 20; out.klein = true; }   // Rücklauf vorne an der Bahn
      else { out.x = x + L.ziel - (L.ziel - L.ball0) * q; out.y = y + L.kugelY; } // kullert zurück zur Matte
    }
    return true;
  }

  // Kugel: im Kasten, rollend, in der Grube (unsichtbar) oder auf dem Rückweg
  function zeichneKugel(R, P, x, y, s, S, L, gross) {
    const k = KUGEL_ORT;
    if (!kugelOrt(x, y, s, S, L, gross, k)) return;
    const bx = k.ruht ? k.x : Math.round(k.x), by = k.y, klein = k.klein;
    const dreh = k.ruht ? 0 : Math.floor(bx / 2) % 2;
    if (gross && !klein) {
      R(bx, by + 1, 4, 2, KUGEL);
      R(bx + 1, by, 2, 4, KUGEL);
      P(bx + 1 + dreh, by + 1, KUGEL_L);
      P(bx + 2, by + 3, KUGEL_D);
    } else if (gross) {
      R(bx, by, 3, 3, KUGEL);
      P(bx + dreh, by, KUGEL_L);
    } else {
      R(bx, by, 3, 3, ROT);
      P(bx + dreh, by, ROT_L);
    }
  }

  // Haube beim Aufstellen: fährt bis 4 px herunter und wieder hoch (Zeichnen und Nachtleuchten)
  function haubeDy(S, s, L) {
    const ts = seit(S, s._setzT);
    if (ts < 0 || ts >= L.setz) return 0;
    return ts < L.halb ? Math.round((ts / L.halb) * 4) : Math.round((1 - (ts - L.halb) / (L.setz - L.halb)) * 4);
  }

  // Kegelbahn 44×24
  function drawBahn(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P, box = A.box;
    s = s || {};
    const L = LAY[BAHN];
    const dy = haubeDy(S, s, L), ts = seit(S, s._setzT), zug = ts >= 0 && ts < L.halb ? 1 : 0;
    // Kegelfang hinten rechts, dann die Bahn
    box(x + 40, y + 6, 4, 14, FANG);
    R(x + 41, y + 8, 2, 1, FANG_L);
    box(x + 5, y + 14, 39, 10, BAHNHOLZ);
    R(x + 6, y + 15, 37, 1, BAHN_L);
    R(x + 6, y + 17, 37, 1, BAHN_D);
    R(x + 6, y + 20, 37, 3, C.wood);
    R(x + 6, y + 20, 37, 1, C.woodDark);
    R(x + 8, y + 22, 32, 1, C.woodDark);           // Rinne für den Rücklauf
    // Pfosten des Aufstellers
    R(x + 22, y + 7, 1, 10, C.woodDark);
    // Kegel
    zeichneKegel(R, P, x, y, s, S, L, false);
    // Kugelkasten links und Kugel
    box(x, y + 13, 7, 11, C.wood);
    R(x + 1, y + 14, 5, 1, C.woodLight);
    R(x + 1, y + 21, 5, 1, C.woodDark);
    zeichneKugel(R, P, x, y, s, S, L, true);
    // Aufsteller mit Sternlampen und Zugschnur
    box(x + 22, y + dy, 22, 7, HAUBE);
    R(x + 23, y + dy + 1, 20, 1, HAUBE_L);
    const an = Math.min(5, s.neun | 0);
    for (let k = 0; k < 5; k++) R(x + 25 + k * 3, y + dy + 3, 2, 2, k < an ? C.yellow : HAUBE_D);
    R(x + 23, y + dy + 7, 1, 3 + zug, C.greyDark);
    R(x + 22, y + dy + 10 + zug, 3, 2, C.yellow);
  }

  // Nachtleuchten (type.glow, Kern-Durchgang nach der Abdunklung): die angegangenen Sternlampen strahlen.
  // Wackeln und Fallen wie beim Zeichnen im Kern, damit die Lampen auf der Haube bleiben.
  // HD: Leuchtsterne als Bild genau auf den Sternen des Aufsteller-Bildes (glowBild), sonst wie bisher als Code.
  function glowBahn(x, y, w, h, s, S, o) {
    const an = s ? lampen(s) : 0;
    if (!an) return;
    if (glowBild(x, y, s, S, o, an)) return;
    const A = PS.Art, R = A.R, g = A.g();
    if (s.wiggle > 0 && S) x += Math.round(Math.sin(S.time * 30) * Math.min(1, s.wiggle) * 1.5);
    if (o && o.fallY != null) y += o.fallY;
    const yl = y + haubeDy(S, s, LAY[BAHN]) + 3;
    g.globalAlpha = 0.3;
    R(x + 24, yl - 1, an * 3 + 1, 4, STERN_HOF);   // ein Schein über alle leuchtenden Lampen
    g.globalAlpha = 1;
    for (let k = 0; k < an; k++) R(x + 25 + k * 3, yl, 2, 2, STERN);
  }

  // Kegelspiel 30×13
  function drawSpiel(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P, box = A.box;
    s = s || {};
    const L = LAY[SPIEL];
    box(x, y + 4, 30, 9, FILZ);
    R(x + 1, y + 5, 28, 1, FILZ_L);
    R(x + 1, y + 10, 28, 2, FILZ_D);
    zeichneKegel(R, P, x, y, s, S, L, true);
    zeichneKugel(R, P, x, y, s, S, L, false);
  }

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5.4; Blatt src/packs/19-kegeln/art/kegeln.json, Herkunft im Kopf von art-src/kegeln.mjs)
  //   Ruhig (keine Wurf- oder Aufstell-Animation, alle Kegel stehen): das Gesamtbild '<typ>' (Kugel im Kasten bzw.
  //   auf der Matte; Bahn: Aufsteller ohne Sternlampen). Leuchten Sternlampen, legt overlay den Aufsteller darüber.
  //   Sonst: Grundbild '<typ>.leer' und im overlay die Teile an den Code-Koordinaten (A.spr, Halbpixel):
  //   9 Kegel (steht/kippt/liegt, Pivot = Fußpunkt (px, base)), Kugel (Drehstufe nach dem Weg, Pivot = linke obere
  //   Ecke), Bahn dazu der Aufsteller (Haube mit n Sternlampen und Zugschnur, '.aufsteller.<n>[.zug]', Pivot =
  //   (x+22, y+dy)). Keine Rechtecke; drawImage: ruhig 1–2, sonst Spiel ≤ 11, Bahn ≤ 12 (plan/04 §9.2).
  //   Nachts leuchten die Sternlampen über glow als Bild ('.schein.<n>' mit alpha, '.licht.<n>') am Aufsteller.
  //   draw bleibt bis H3 als Rückfall (fehlt das Bild, zeichnet der Kern draw).
  const LAGEN = ['liegt', 'kippt', 'steht'];                 // Index = Lage aus lagen()
  const zahlen = (k) => Array.from({ length: k }, (_, i) => i);
  const BILD = {
    [BAHN]: { ganz: BAHN, leer: BAHN + '.leer',
      kegel: KEGEL.map((_, i) => LAGEN.map((l) => BAHN + (i === KOENIG ? '.koenig.' : '.kegel.') + l)),
      kugel: zahlen(4).map((f) => BAHN + '.kugel.' + f), schritt: 2,
      klein: zahlen(2).map((f) => BAHN + '.ruecklauf.' + f),
      aufsteller: ['', '.zug'].map((z) => zahlen(6).map((k) => BAHN + '.aufsteller.' + k + z)) },
    [SPIEL]: { ganz: SPIEL, leer: SPIEL + '.leer',
      kegel: KEGEL.map((_, i) => LAGEN.map((l) => SPIEL + '.kegel.' + i + '.' + l)),
      kugel: zahlen(4).map((f) => SPIEL + '.kugel.' + f), schritt: 1.5, klein: null, aufsteller: null },
  };
  // Konfetti: Farbe k (KONFETTI[k]) × Lage (0 waagerecht 2×1, 1 senkrecht 1×2), Pivot = linke obere Ecke
  const KONFETTI_BILD = KONFETTI.map((_, k) => [0, 1].map((a) => 'p.' + T_KONFETTI + '.' + k + '.' + a));

  // keine Animation und alle Kegel stehen (ohne Zustand: alle stehen)
  function ruhig(s, S, L) {
    if (!s) return true;
    const tw = seit(S, s._wurfT), ts = seit(S, s._setzT);
    if ((ts >= 0 && ts < L.setz) || (tw >= 0 && tw < L.fertig)) return false;
    return typeof s.kegel !== 'number' || (s.kegel & ALLE) === ALLE;
  }
  const lampen = (s) => U.clamp(s.neun | 0, 0, 5);
  // Drehstufe der rollenden Kugel nach dem zurückgelegten Weg d (logisch), n Stufen
  const drehung = (d, schritt, n) => ((Math.floor(d / schritt) % n) + n) % n;

  function bildVon(o, S) {
    const B = BILD[o.type];
    return ruhig(o.state, S, LAY[o.type]) ? B.ganz : B.leer;
  }

  function teile(x, y, w, h, s, S, o) {
    const A = PS.Art, B = BILD[o.type], L = LAY[o.type];
    s = s || {};
    if (ruhig(s, S, L)) {
      if (B.aufsteller && lampen(s)) A.spr(B.aufsteller[0][lampen(s)], x + 22, y);
      return;
    }
    lagen(s, S, L, LAGE);
    const dx = x + L.deck, yb = y + L.yb;
    for (let k = 0; k < 9; k++) {
      const i = REIHE[k], p = KEGEL[i];
      A.spr(B.kegel[i][LAGE[i]], dx + p.x, yb + p.dy);
    }
    const kg = KUGEL_ORT;
    if (kugelOrt(x, y, s, S, L, !!B.aufsteller, kg)) {
      if (kg.klein) A.spr(B.klein[drehung(kg.x - x, 3, 2)], kg.x, kg.y);
      else A.spr(B.kugel[kg.ruht ? 0 : drehung(kg.x - x, B.schritt, 4)], kg.x, kg.y);
    }
    if (B.aufsteller) {
      const ts = seit(S, s._setzT), zug = ts >= 0 && ts < L.halb ? 1 : 0;
      A.spr(B.aufsteller[zug][lampen(s)], x + 22, y + haubeFein(S, s, L));
    }
  }

  // Haube beim Aufstellen für die Bilder: fährt bis 4 herunter und wieder hoch (Halbpixel, ungerundet)
  function haubeFein(S, s, L) {
    const ts = seit(S, s._setzT);
    if (ts < 0 || ts >= L.setz) return 0;
    return ts < L.halb ? (ts / L.halb) * 4 : (1 - (ts - L.halb) / (L.setz - L.halb)) * 4;
  }

  // Nachtleuchten mit Bildern (glow, Glanz-Durchgang nach der Abdunklung): erst der weiche Schein '.schein.<n>' mit
  // alpha, dann die Leuchtsterne '.licht.<n>' genau über den n Sternen des Aufsteller-Bildes, am selben Punkt wie in
  // teile (Pivot (1, 0) = (x+22, y+dy)), Wackeln auf Halbpixel wie drawObject, Fallen über o.fallY. Vorher legte der
  // Code eigene Quadrate neben die abgedunkelten Bild-Sterne (doppelte Lampen). false = kein Bild, Code zeichnet.
  const LICHT = zahlen(6).map((k) => BAHN + '.licht.' + k), SCHEIN = zahlen(6).map((k) => BAHN + '.schein.' + k);
  const SCHEIN_ALPHA = 0.35;
  const halb = (v) => Math.round(v * 2) / 2;
  function glowBild(x, y, s, S, o, an) {
    const Sp = PS.Sprites;
    if (!Sp || !Sp.drawable(LICHT[an])) return false;
    const A = PS.Art, g = A.g();
    if (s.wiggle > 0 && S) x += halb(Math.sin(S.time * 30) * Math.min(1, s.wiggle) * 1.5);
    if (o && o.fallY != null) y += o.fallY;
    const hx = x + 22, hy = y + haubeFein(S, s, LAY[BAHN]);
    if (Sp.drawable(SCHEIN[an])) {
      g.globalAlpha = SCHEIN_ALPHA;
      A.spr(SCHEIN[an], hx, hy);
      g.globalAlpha = 1;
    }
    A.spr(LICHT[an], hx, hy);
    return true;
  }

  // ---------------------------------------------------------------------------
  // Posen
  function armeWerfen(t, c) {
    const w = seitFigur(c, 'w');
    if (w >= 0 && w < 0.7) return w < 0.3 ? ARME_RUHE : ARME_WURF;
    const j = seitFigur(c, 'j');
    if (j >= 0 && j < 1.4) return Math.floor(j * 5) % 2 ? ARME_JUBEL_B : ARME_JUBEL_A;
    const z = seitFigur(c, 'z');
    if (z >= 0 && z < 0.5) return ARME_WURF;
    return ARME_RUHE;
  }

  const poses = {
    [P_WERFEN]: {
      face(c) { const j = seitFigur(c, 'j'); return j >= 0 && j < 1.4 ? 'wow' : 'happy'; },
      arms: armeWerfen,
      bob(t, c) { const w = seitFigur(c, 'w'); return w >= 0 && w < 0.3 ? 1 : 0; },
      fx: { every: 0.8, run(S, c, o) { if (o) spielzug(S, c, o); } },
    },
    [P_JUBELN]: {
      face: 'happy',
      arms(t) { return Math.floor(t * 4) % 2 ? ARME_KLATSCH : ARME_RUHE; },
      bob(t) { return Math.floor(t * 4) % 2; },
      fx: { every: 1.3, run(S, c) {     // der Kern ruft fx nur, wo jemand zuschaut
        PS.Sim.sfx(K_KLATSCH, { volume: 0.4, pitch: U.rand(0.9, 1.1), at: c });
        PS.Sim.puff(S, ortVon(c), 'star', c.x, c.y - 24, 1, { vy: -14 });
      } },
    },
  };

  // ---------------------------------------------------------------------------
  // Typen
  const nutzen = (stages, slots) => ({
    need: 'fun', rate: TUNE.rate, dur: 9, pose: P_WERFEN, slots, stages,
    appeal: lockt, start: spielBeginn, end: spielEnde,
  });

  const types = {
    [BAHN]: {
      w: 44, h: 24, movable: true, layer: PS.LAYER.FURN, place: 'innen', skill: 'sport',
      tags: ['spielzeug', 'sport', 'kegeln'], state: { kegel: ALLE, neun: 0 }, persist: ['kegel', 'neun'],
      catalog: { group: 'spielen', order: 70, price: 14 },
      sprite: bildVon, overlay: teile, draw: drawBahn, glow: glowBahn, hit: treffen, tap: tippen,
      tick(S, o) { if (o.state._klapper === false) aufloesen(S, o); },
      use: nutzen(GROSS, [-3, -8]),
    },
    [SPIEL]: {
      w: 30, h: 13, movable: true, layer: PS.LAYER.SMALL, place: 'beides', skill: 'sport',
      tags: ['spielzeug', 'sport', 'kegeln'], state: { kegel: ALLE, neun: 0 }, persist: ['kegel', 'neun'],
      catalog: { group: 'spielen', order: 71, price: 5 },
      sprite: bildVon, overlay: teile, draw: drawSpiel, hit: treffen, tap: tippen,
      tick(S, o) { if (o.state._klapper === false) aufloesen(S, o); },
      use: nutzen(ALLE_STUFEN, [-3, -8]),
    },
  };

  // ---------------------------------------------------------------------------
  // Eigene Aktionen (02 §4.7)
  // freie, selbständige Figur im selben Ort als Mitspieler
  function partnerFuer(S, c, o, chars) {
    let best = null, bestD = 1e9;
    for (const b of chars || S.chars) {
      if (b === c || b.mode !== 'idle' || ortVon(b) !== ortVon(c) || !darf(b, o) || niedrig(b)) continue;
      const d = Math.abs(b.x - o.x);
      if (d < bestD) { bestD = d; best = b; }
    }
    return best;
  }
  function frei(c) { return c.mode !== 'held' && c.mode !== 'fall' && c.mode !== 'travel' && c.mode !== 'carried'; }

  const actions = {
    // Zu zweit kegeln gehen (auch aus dem Miteinander-Rad)
    [A_ZUSAMMEN]: { band: 'wunsch', stages: ALLE_STUFEN, cooldown: 150, skill: 'sport',
      ring: { icon: I_KEGEL, on: 'char', minHerzen: 0,
        when(S, a, b) { return !!b && b !== a && !!naechsteBahn(S, a, 1) && stufe(b) !== 'baby'; } },
      plan(S, c, ctx) {
        if (!selbst() || (ctx && ctx.dl < 0.5) || niedrig(c) || c.needs.fun > 80) return null;
        const o = naechsteBahn(S, c, 2, ctx && ctx.objects);
        if (!o) return null;
        const b = partnerFuer(S, c, o, ctx && ctx.chars);
        return b ? { score: TUNE.scoreZusammen, target: b.id } : null;
      },
      run(S, a, plan) {
        const b = plan && plan.target ? PS.Sim.findChar(S, plan.target) : null;
        if (!b || b === a) return false;
        const o = naechsteBahn(S, a, 2) || naechsteBahn(S, a, plan.fromUser ? 0 : 1);
        if (!o || !PS.Sim.Cmd.use(S, a, o)) return false;
        if (frei(b) && darf(b, o) && freiePlaetze(o) > 0) PS.Sim.Cmd.use(S, b, o);
        return true;
      },
    },

    // Bei einem laufenden Spiel mitmachen
    [A_MITSPIELEN]: { band: 'wunsch', stages: ALLE_STUFEN, cooldown: 90, skill: 'sport',
      plan(S, c, ctx) {
        if (!selbst() || (ctx && ctx.dl < 0.5) || niedrig(c) || c.needs.fun > 85) return null;
        let best = null, bestD = 1e9;
        for (const o of (ctx && ctx.objects) || S.objects) {
          if (!istBahn(o) || ortVon(o) !== ortVon(c) || !darf(c, o) || freiePlaetze(o) < 1 || spieltAn(c, o)) continue;
          if (!spieler(S, o, LISTE).length) continue;
          const d = Math.abs(o.x - c.x);
          if (d < bestD) { bestD = d; best = o; }
        }
        return best ? { score: TUNE.scoreMitspielen, target: best.id } : null;
      },
      run(S, c, plan) {
        const o = plan && plan.target ? PS.Sim.findObj(S, plan.target) : null;
        return !!o && freiePlaetze(o) > 0 && PS.Sim.Cmd.use(S, c, o);
      },
    },

    // Danebenstehen und klatschen
    [A_ANFEUERN]: { band: 'wunsch', stages: ALLE_STUFEN, cooldown: 120,
      plan(S, c, ctx) {
        if (!selbst() || (ctx && ctx.dl < 0.5) || niedrig(c)) return null;
        for (const o of (ctx && ctx.objects) || S.objects) {
          if (!istBahn(o) || ortVon(o) !== ortVon(c) || spieltAn(c, o)) continue;
          if (spieler(S, o, LISTE).length) return { score: TUNE.scoreAnfeuern, target: o.id };
        }
        return null;
      },
      run(S, c, plan) {
        const o = plan && plan.target ? PS.Sim.findObj(S, plan.target) : null;
        if (!o) return false;
        const L = PS.Loc.of(o);
        const x = L.clampX(o.level, o.x - 18 - U.randi(0, 6));
        return PS.Sim.walkTo(S, c, { loc: ortVon(o), level: o.level, x }, { action: A_ANFEUERN, obj: o.id });
      },
      arrive(S, c, goal) {
        const o = goal && goal.obj ? PS.Sim.findObj(S, goal.obj) : null;
        if (o) c.dir = o.x >= c.x ? 1 : -1;
        PS.Sim.busy(S, c, { dur: 6, pose: P_JUBELN, action: A_ANFEUERN, data: { obj: o ? o.id : null } });
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        c.needs.fun = Math.min(100, c.needs.fun + 8);
        PS.Feelings.cause(S, c, 'aufgeregt', { staerke: 1, quelle: ID });
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Klänge (Spitzen nach 03 §4.2: Aktion ≤ 0,30, Höhepunkt ≤ 0,20; Grundton 150–3000 Hz)
  const sounds = {
    // Kugel rollt: weiches Grollen mit leichtem Rattern, so lang wie der Weg
    [K_ROLL](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'lowpass', f: 420 * p, q: 1.2, a: 0.06, h: 0.45, r: 0.3, v: 0.45 * v, trem: [14, 0.45] });
      return A.T(c, d, t, { w: 'triangle', f: 160 * p, f2: 130 * p, gl: 0.8, a: 0.05, h: 0.4, r: 0.3, v: 0.12 * v });
    },
    // Kegel fallen: hölzernes Klackern, dann ein kurzes Nachrollen
    [K_KLAPPER](A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 6; i++) {
        const s = t + i * 0.05 + A.rnd(0, 0.02), f = A.rnd(650, 1050) * p;
        A.T(c, d, s, { w: 'triangle', f, f2: f * 0.7, gl: 0.04, a: 0.002, r: 0.06, v: (i ? 0.16 : 0.24) * v });
        end = A.N(c, d, s, { f: A.rnd(1500, 2400) * p, q: 3, a: 0.002, r: 0.03, v: 0.2 * v });
      }
      return Math.max(end, A.N(c, d, t + 0.3, { ft: 'lowpass', f: 600 * p, a: 0.02, r: 0.2, v: 0.25 * v }));
    },
    // Aufsteller: Rattern nach unten, Klack, Rattern nach oben
    [K_SETZEN](A, c, d, t, p, v) {
      A.N(c, d, t, { fc: [[0, 500 * p], [0.35, 900 * p]], q: 2, a: 0.05, h: 0.15, r: 0.15, v: 0.3 * v, trem: [22, 0.6] });
      A.T(c, d, t + 0.38, { w: 'triangle', f: 520 * p, f2: 360 * p, gl: 0.05, a: 0.002, r: 0.08, v: 0.3 * v });
      return A.N(c, d, t + 0.45, { fc: [[0, 900 * p], [0.35, 500 * p]], q: 2, a: 0.05, h: 0.12, r: 0.15, v: 0.25 * v, trem: [22, 0.6] });
    },
    // Kegelspiel: Kegel hüpfen nacheinander hoch (C-Dur-Pentatonik)
    [K_PLOPP](A, c, d, t, p, v) {
      const fs = [523, 587, 659, 784, 880];
      let end = t;
      for (let i = 0; i < fs.length; i++) {
        end = A.T(c, d, t + i * 0.07, { f: fs[i] * 0.5 * p, f2: fs[i] * p, gl: 0.05, a: 0.003, r: 0.08, v: 0.26 * v });
      }
      return end;
    },
    // Alle Neune: helles Arpeggio und ein kleines „Juhu“
    [K_JUBEL](A, c, d, t, p, v) {
      const fs = [523, 659, 784, 1047];
      let end = t;
      for (let i = 0; i < fs.length; i++) {
        const s = t + i * 0.09;
        A.T(c, d, s, { w: 'triangle', f: fs[i] * 2 * p, a: 0.002, r: 0.05, v: 0.04 * v });
        end = A.T(c, d, s, { f: fs[i] * p, a: 0.003, r: i === fs.length - 1 ? 0.6 : 0.2, v: 0.2 * v });
      }
      A.VO(c, d, t + 0.05, { fc: [[0, 420 * p], [0.25, 620 * p], [0.45, 560 * p]], F: [[0, 700, 1300], [0.3, 900, 1700]],
        q: 4, a: 0.04, h: 0.15, r: 0.25, v: 0.25 * v, lp: 2400 });
      return end;
    },
    // Abklatschen: ein weicher Klatscher mit hellem Nachklang
    [K_KLATSCH](A, c, d, t, p, v) {
      A.N(c, d, t, { f: 1700 * p, q: 0.9, a: 0.002, r: 0.08, v: 0.5 * v });
      return A.T(c, d, t + 0.02, { f: 880 * p, f2: 1320 * p, gl: 0.06, a: 0.003, r: 0.12, v: 0.12 * v });
    },
  };

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Kegelbahn', canDisable: true,
    requires: ['grundhaus'], optional: ['ausbau', 'einrichten', 'miteinander', 'gefuehle', 'charakter', 'geld'],

    types,
    placements: [
      // Keller aus ausbau (Vorratsraum 224–322, links vom Regal bei 298); fehlt der Ort, entfällt sie still → Kiste
      { id: n('kellerbahn'), type: BAHN, loc: 'ausbau:keller', level: 0, x: 238, ifFree: true },
    ],
    poses, actions, sounds,

    particles: {
      // Konfetti: flatternde Streifen (Farbe aus seed, nie Zufall beim Zeichnen)
      // HD: Bild p.kegeln:konfetti.<k>.<0|1> auf Halbpixel; mit eigener Farbe (p.color) oder ohne Bild wie bisher
      [T_KONFETTI](A, p, x, y) {
        const k = Math.floor(p.seed * KONFETTI.length) % KONFETTI.length;
        const quer = Math.floor(p.t * 8 + p.seed * 4) % 2;
        const bild = KONFETTI_BILD[k][quer ? 0 : 1];
        if (!p.color && A.spr && PS.Sprites && PS.Sprites.drawable(bild)) { A.spr(bild, p.x, p.y); return; }
        const col = p.color || KONFETTI[k];
        if (quer) A.R(Math.round(x), Math.round(y), 2, 1, col);
        else A.R(Math.round(x), Math.round(y), 1, 2, col);
      },
    },

    // HD: A.icon nimmt das Bild icon.kegeln:kegel (14×14), die Karte bleibt Rückfall
    icons: {
      [I_KEGEL]: { rows: ['...r...', '..rrr..', '...w...', '..rrr..', '.lrrrr.', '.lrrrr.', '..rrr..'],
        pal: { r: C.red, w: C.white, l: ROT_L } },
    },

    ui: {
      settings: { selbst: { label: 'Figuren kegeln von selbst', type: 'toggle', default: true } },
    },

    save: { sanitize(d) { return sanitize(d); } },

    tune: TUNE,

    api: {
      werfen, aufstellen, spielzug, wirft,
      istKegelbahn: istBahn,
      stehend: (o) => (istBahn(o) ? bits((o.state.kegel | 0) & ALLE) : 0),
      statistik(S) { const d = daten(S); return { wuerfe: d.wuerfe, neuner: d.neuner, kraenze: d.kraenze, spiele: d.spiele }; },
      _intern: { LAY, KEGEL, ALLE, KOENIG_BIT, wurfErgebnis, aufloesen, tippen, treffen, seit },
    },
  });
})(globalThis.PS = globalThis.PS || {});
