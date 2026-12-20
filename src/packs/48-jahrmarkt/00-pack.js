// Pack „Jahrmarkt“ (48, Welle 4, Größe L, Ordner-Pack). In plan/01 gibt es keinen Block für Welle 4: Der Entwurf
// steht hier, nach 01 §1/§2 und im Stil der Blöcke #10 `spielplatz` und #19 `stadt`.
//
// ---------------------------------------------------------------------------------------------------------------
// ENTWURF  `jahrmarkt` – Jahrmarkt (neuer Ort)
// *Ein sanfter, bunter Rummelplatz: Karussell, kleines Riesenrad, Zuckerwatte, Ballons, Entenangeln, weiche
//  Autoscooter, Dosenwerfen mit Stoffbällen und Lampions für den Abend.*
//
// Ort `jahrmarkt`: 540 px breit, Festwiese mit hellem Sägemehlweg, blasse Zeltdächer und Wimpelketten im Hintergrund,
//   ein paar Ballons ziehen fern über den Himmel. Erreichbar über Ortsleiste und Landkarte oder von selbst (Kern-Schalter
//   „Figuren machen allein Ausflüge“). Zurück durch den Torbogen oder abends gemeinsam über den Heimweg des Kerns
//   (kern:heimweg, Kleine nie allein). Wegweiser und Lampions bleiben für alte Spielstände, sind aber nicht mehr in
//   der Kiste (Lampions gibt es dort von feste).
// Erlebnis:
//   - Karussell: Antippen startet Spieluhr-Musik und Drehen, Pferdchen und ein Auto ziehen vorbei und wippen.
//     Mit Figur: mitfahren (2 Plätze), Noten steigen auf.
//   - Riesenrad: dreht sich langsam (16 s je Runde). Wer mitfährt, winkt ganz oben, Herzchen steigen.
//   - Zuckerwatte: die Maschine surrt, die Watte wächst. Jedes Mal eine andere Farbe (Durchwechseln) als Hand-Ding,
//     das die Figur gleich nascht.
//   - Ballonwagen: jedes Mal eine andere Farbe (Durchwechseln) als Hand-Ding. Ein Ballon kann draußen sanft davon-
//     fliegen (die Figur winkt ihm nach, Herzchen, nie traurig) und kommt am nächsten Morgen zurück (Elternschalter).
//     Figur mit Ballon auf den Wagen ziehen = Ballon zurückgeben (umkehrbar).
//   - Entenangeln: Angel ins Becken, jede Ente bringt einen kleinen Preis der Reihe nach (Windrad, Kuschelstern,
//     Mini-Teddy, Flummi). Kein Zufall, keine Münzen: kein Glücksspiel. Preise lassen sich abstellen, aufheben, geben.
//   - Autoscooter: runde, weiche Wagen ohne Lenkrad fahren von selbst und stupsen sich sanft an, Kichern und
//     Sternchen. Mit Figur: drin sitzen und mitfahren (2 Plätze), niemand lenkt (Entscheidung 17, 03 §6.1).
//   - Dosenwerfen: Stoffbälle, die Dosen purzeln weich und stehen gleich wieder. Übung Sport, macht stolz.
//   - Lampions: nachts von selbst an, Antippen schaltet. Karussell, Riesenrad, Torbogen und Autoscooter haben
//     Lämpchen, die nachts leuchten (Typ-Feld glow, Glanz-Durchgang des Kerns, Entscheidung 9, 03 §1.8).
//
// | Ding                    | Aussehen                         | Tippen                        | Mit Figur            | Bed. |
// |-------------------------|----------------------------------|-------------------------------|----------------------|------|
// | `karussell` 56×72       | gestreiftes Dach, Pferde, Auto   | dreht, Spieluhr, Noten        | mitfahren (2)        | S    |
// | `riesenrad` 68×86       | Lichterrad, 6 bunte Körbe        | dreht ein Stück, Glöckchen    | mitfahren, oben winken | S  |
// | `autoscooter` 76×52     | Bahn, Wimpel, 3 runde Wagen      | Wagen stupsen, Kichern        | drin sitzen (2)      | S    |
// | `zuckerwatte` 30×34     | rosa Markise, Maschine, Watte    | surrt, Watte wächst, Flusen   | Watte (Hand-Ding)    | H    |
// | `ballonwagen` 26×46     | Wagen mit 6 Ballons              | Ballons hüpfen, quietschen    | Ballon (Hand-Ding)   | S    |
// | `entenangeln` 56×22     | Becken, 5 Gummienten, Angeln     | Enten quietschen, Wellen      | angeln, Preis        | S    |
// | `dosenwerfen` 32×34     | Bude, Dosenpyramide, Stoffbälle  | Ball fliegt, Dosen purzeln    | werfen (Sport)       | S    |
// | `lampions` 40×46        | zwei Masten, 5 Papierlaternen    | an/aus                        | –                    | –    |
// | `torbogen` 40×48 (fest) | Bogen mit Wimpeln und Lämpchen   | Wimpel flattern, Fanfare      | Portal nach Hause    | –    |
// | `wegweiser` 12×28       | Schild mit Karussell-Bild        | wackelt, quietscht            | Portal zum Jahrmarkt | –    |
// | `bank` 26×10            | rote Bank                        | wackelt                       | sitzen               | E    |
// | Preise 10×10..12        | Windrad, Stern, Teddy, Flummi    | drehen, funkeln, hüpfen       | Ding (KW1)           | S    |
//
// Verhalten: Familien gehen tagsüber von selbst hin (`jahrmarkt:hingehen`, am Wochenende lieber; Kinder nur mit
//   Erwachsenen, niemand Kleines bleibt allein zurück; Schalter, Takt und „kein Kind allein“ prüft der Kern über
//   PS.Loc.excursionOk) und abends gemeinsam wieder heim (`kern:heimweg`). Wer einen Ballon hat, schenkt ihn gern
//   einem Kind ohne Hand-Ding (`jahrmarkt:ballon_schenken`, auch als Eintrag im Miteinander-Rad). Fahrgeschäfte und
//   Buden über `use` (kern:objekt).
// Töne: `carousel_music`, `organ_far`, `wheel_chime`, `floss_whirr`, `balloon_squeak`, `balloon_float`,
//   `duck_squeak`, `prize_ding`, `bumper_boing`, `can_clatter`, `ball_throw`, `gate_fanfare` (alle ≤ 0,20 bzw. 0,30).
// Systeme:
//   - `geld`: Fahrt, Zuckerwatte und Ballon kosten je 1 Münze. Reicht es nicht, ist es geschenkt (Herzchen), es gibt
//     kein „Nein“. Mit „Geld aus“ ist alles gratis. Entenangeln und Dosenwerfen sind immer gratis (kein Glücksspiel).
//   - `gefuehle`: verspielt (Fahrten), gluecklich (Ballon, Preis), aufgeregt (Ankunft, oben im Riesenrad),
//     stolz (Dosenwerfen), zufrieden (Zuckerwatte).
//   - `charakter`: Dosenwerfen übt Sport (type.skill). `miteinander`: Ring „Ballon schenken“. `album`: zwei Sticker.
// Bewusst nicht: Schießbude, Waffen, Geisterbahn, Clowns, Lose, Glücksräder, Preise nach Zufall, Lärm.
// Größe: L (Ordner). Spaß: 5. optional: geld, gefuehle, charakter, miteinander, album, wetter, fahrzeuge.
// ---------------------------------------------------------------------------------------------------------------
//
// Dateien: 00-pack.js (Anmeldung, Hand-Dinge, Logik, Aktionen, Posen ohne Gerät, Töne, Partikel, Symbole, Spielstand,
//   api), 10-ort.js (Ort, Hintergrund, fliegende Ballons), 20-buden.js (Typen mit Nachtleuchten, Geräte-Posen,
//   Aufstellung).
// Bietet: api = { ORT, TYP, daten, bezahlen, watteGeben, ballonGeben, ballonZurueck, enteFangen, ballonWeg,
//   imJahrmarkt, gruppe }; Ereignisse 'jahrmarkt:fahrt' {S, c, o}, 'jahrmarkt:ente' {S, c, o, item},
//   'jahrmarkt:ballon_weg' {S, c, item}, 'jahrmarkt:ballon_zurueck' {S, c, item}.
// Nutzt: PS.Loc (Ort, Portale, Reisen, excursionOk), PS.Sim (Cmd.travel, travelGroup, walkTo, busy, give, take,
//   useItem, puff, sfx, say, isVisible, later), PS.Render.glow (Typ-Feld glow), PS.Cal (phase, daylight, isWorkday), PS.Env.weather, PS.Wallet.sanft, PS.Feelings,
//   PS.Life (stage, bump), PS.Settings; Ereignisse dayStart, nightStart, locationEnter, activated;
//   weich PS.Packs.api('album') (registriere, gefunden).
// Kern-Wünsche (später): itemData in items.draw (K17 Nr. 8), dann reicht ein Ballon mit Farbe als itemData.
// Stil: Farben aus PS.C bzw. einmal gemischt, Umrisse über box(), höchstens 120 (meist ≤ 70) Rechtecke je Ding.
// HD (plan/04 §5.7, §6.4): Hand-Dinge haben sprite 'item.<name>' (Pivot = Handpunkt; gezeichnet vom Figuren-Kern,
//   sobald hd/figuren da ist, bis dahin weiter draw), Partikel zeichnen 'p.jahrmarkt:*' (Farbe p.color → Frame, fremde
//   Farbe → Rechtecke), Album-Sticker 'sticker.jahrmarkt:*' (+ .grau); draw bleibt jeweils als Rückfall.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'jahrmarkt', ORT = 'jahrmarkt';
  const N = (k) => ID + ':' + k;

  const TYP = {
    karussell: N('karussell'), riesenrad: N('riesenrad'), scooter: N('autoscooter'), watte: N('zuckerwatte'),
    ballon: N('ballonwagen'), enten: N('entenangeln'), dosen: N('dosenwerfen'), lampions: N('lampions'),
    tor: N('torbogen'), weiser: N('wegweiser'), bank: N('bank'),
    windrad: N('windrad_ding'), stern: N('stern_ding'), teddy: N('teddy_ding'), flummi: N('flummi_ding'),
  };
  const SND = {
    musik: N('carousel_music'), orgel: N('organ_far'), glocke: N('wheel_chime'), watte: N('floss_whirr'),
    quietsch: N('balloon_squeak'), flug: N('balloon_float'), ente: N('duck_squeak'), preis: N('prize_ding'),
    stups: N('bumper_boing'), dosen: N('can_clatter'), wurf: N('ball_throw'), fanfare: N('gate_fanfare'),
  };
  const POSE = {
    naschen: N('naschen'), tanzen: N('ballon_tanzen'), spielen: N('spielen'), schenken: N('schenken'),
    kaufen: N('kaufen'), sitzen: N('sitzen'),
  };
  const PT = { watte: N('watte'), ball: N('softball'), tropfen: N('tropfen'), muenze: N('muenze') };
  const HINGEHEN = N('hingehen'), SCHENKEN = N('ballon_schenken');

  // Zahlen, die der Integrator über 99-abstimmung anpassen darf
  const TUNE = { preisWatte: 1, preisBallon: 1, preisFahrt: 1, ausflugScore: 18, schenkScore: 24, ballonWegProSek: 0.0015 };

  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const KLEIN = { baby: 1, kleinkind: 1, kind: 1 };
  const GROSS = { erwachsen: 1, senior: 1 };

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt)
  const INK = C.ink, WHITE = C.white;
  const SCHNUR = U.mix(C.greyLight, C.white, 0.3);
  const STIEL = '#f3e6cf';
  const GOLD = C.yellow, GOLD_D = '#d9a93a', GLANZ = '#fff3b0';
  const BRAUN_H = U.mix(C.brown, C.white, 0.4);

  // Hand-Dinge: Zuckerwatte (3 Farben), Ballons (5 Farben), Preise (4). items.draw kennt itemData nicht, darum je Farbe
  // ein eigenes Ding. Höchstens 6 Rechtecke an der Hand (F.handR).
  const WATTE = [['rosa', '#f7b6d2'], ['blau', '#a8d8f0'], ['gelb', '#fbe7a1']].map(([n, col]) =>
    ({ item: N('watte_' + n), col, hell: U.mix(col, C.white, 0.55) }));
  const BALLON = [['rot', C.red], ['gelb', C.yellow], ['blau', C.blue], ['gruen', C.green], ['lila', C.purple]].map(([n, col]) =>
    ({ item: N('ballon_' + n), col, hell: U.mix(col, C.white, 0.55), dunkel: U.mix(col, C.ink, 0.3) }));
  const PREISE = [
    { item: N('windrad'), typ: TYP.windrad }, { item: N('kuschelstern'), typ: TYP.stern },
    { item: N('mini_teddy'), typ: TYP.teddy }, { item: N('flummi'), typ: TYP.flummi },
  ];
  const IST_WATTE = {}, IST_BALLON = {}, IST_PREIS = {}, BALLON_FARBE = {};
  for (const w of WATTE) IST_WATTE[w.item] = true;
  for (const b of BALLON) { IST_BALLON[b.item] = true; BALLON_FARBE[b.item] = b; }
  for (const p of PREISE) IST_PREIS[p.item] = true;

  function watteItem(w) {
    return {
      sprite: 'item.' + w.item,
      draw(x, y) {
        const A = PS.Art;
        x = Math.round(x); y = Math.round(y);
        A.R(x, y - 4, 1, 5, STIEL);
        A.R(x - 2, y - 9, 5, 5, w.col); A.R(x - 1, y - 10, 3, 1, w.col); A.P(x - 1, y - 8, w.hell);
      },
      use: { ads: { hunger: 10, fun: 6 }, need: 'hunger', rate: 4, dur: 4, pose: POSE.naschen, consume: true },
      wert: 1, stages: ALLE, tags: ['essen', 'jahrmarkt'],
    };
  }
  function ballonItem(b) {
    return {
      sprite: 'item.' + b.item,
      // Schnur von der Hand nach oben, Ballon über dem Kopf
      draw(x, y) {
        const A = PS.Art;
        x = Math.round(x); y = Math.round(y);
        A.R(x, y - 12, 1, 12, SCHNUR);
        A.R(x - 2, y - 18, 5, 6, b.col); A.R(x - 1, y - 19, 3, 1, b.col);
        A.P(x - 1, y - 17, b.hell); A.P(x, y - 12, b.dunkel);
      },
      use: { ads: { fun: 8 }, need: 'fun', rate: 6, dur: 4, pose: POSE.tanzen, consume: false },
      wert: 1, stages: ALLE, tags: ['spielzeug', 'ballon', 'jahrmarkt'],
    };
  }
  const PREIS_DRAW = {
    windrad(x, y) {
      const A = PS.Art;
      A.R(x, y - 6, 1, 7, C.woodDark);
      A.R(x - 2, y - 10, 2, 2, C.red); A.R(x + 1, y - 10, 2, 2, C.blue);
      A.R(x - 2, y - 7, 2, 2, C.yellow); A.R(x + 1, y - 7, 2, 2, C.green); A.P(x, y - 8, WHITE);
    },
    kuschelstern(x, y) {
      const A = PS.Art;
      A.R(x - 1, y - 9, 3, 6, GOLD); A.R(x - 3, y - 7, 7, 2, GOLD);
      A.P(x - 2, y - 3, GOLD); A.P(x + 2, y - 3, GOLD); A.P(x, y - 6, INK);
    },
    mini_teddy(x, y) {
      const A = PS.Art;
      A.R(x - 2, y - 9, 4, 3, C.brown); A.P(x - 2, y - 10, C.brown); A.P(x + 1, y - 10, C.brown);
      A.R(x - 2, y - 6, 4, 4, C.brown); A.P(x - 1, y - 8, BRAUN_H);
    },
    flummi(x, y) {
      const A = PS.Art;
      A.R(x - 2, y - 5, 4, 4, C.purple); A.R(x - 1, y - 6, 2, 1, C.purple);
      A.R(x - 2, y - 3, 4, 1, C.pink); A.P(x - 1, y - 5, GLANZ);
    },
  };
  function preisItem(p) {
    const f = PREIS_DRAW[p.item.slice(ID.length + 1)];
    return {
      sprite: 'item.' + p.item,
      draw(x, y) { f(Math.round(x), Math.round(y)); },
      use: { ads: { fun: 9 }, need: 'fun', rate: 7, dur: 4, pose: POSE.spielen, consume: false },
      wert: 1, stages: ALLE, objType: p.typ, tags: ['spielzeug', 'jahrmarkt'],
    };
  }
  const items = {};
  for (const w of WATTE) items[w.item] = watteItem(w);
  for (const b of BALLON) items[b.item] = ballonItem(b);
  for (const p of PREISE) items[p.item] = preisItem(p);

  // ---------------------------------------------------------------------------
  // Pack-Daten (S.ext.jahrmarkt). sanitize ist auch der Initialisierer.
  //   watte/ballon/preis: nächste Sorte (Durchwechseln); fahrten, enten, wuerfe: Zähler;
  //   weg: davongeflogene Ballons { item, an, loc, x, y, t0, bereit } (höchstens 6), kommen morgens zurück.
  const MAX_WEG = 6;
  const zahl = (v, max) => { const n = typeof v === 'number' ? v : NaN; return isFinite(n) ? U.clamp(Math.floor(n), 0, max) : 0; };
  const text = (v, max) => (typeof v === 'string' && v.length > 0 && v.length <= (max || 60) ? v : null);
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const weg = [];
    if (Array.isArray(d.weg)) {
      for (const e of d.weg) {
        if (!e || typeof e !== 'object' || weg.length >= MAX_WEG) continue;
        const item = text(e.item);
        if (!item || !IST_BALLON[item]) continue;
        const x = Number(e.x), y = Number(e.y), t0 = Number(e.t0);
        weg.push({ item, an: text(e.an), loc: text(e.loc) || ORT, x: isFinite(x) ? Math.round(x) : 100,
          y: isFinite(y) ? Math.round(y) : 150, t0: isFinite(t0) ? t0 : 0, bereit: e.bereit ? 1 : 0 });
      }
    }
    return { watte: zahl(d.watte, WATTE.length - 1), ballon: zahl(d.ballon, BALLON.length - 1), preis: zahl(d.preis, PREISE.length - 1),
      fahrten: zahl(d.fahrten, 1e6), enten: zahl(d.enten, 1e6), wuerfe: zahl(d.wuerfe, 1e6), weg };
  }
  const daten = (S) => S.ext[ID];

  // ---------------------------------------------------------------------------
  // Helfer
  const ortVon = (e) => (e && e.loc) || PS.Loc.home;
  const imJahrmarkt = (e) => !!e && e.loc === ORT;
  const stufe = (c) => PS.Life.stage(c);
  const sichtbar = (S, loc) => PS.Sim.isVisible(S, loc);
  function puff(S, loc, kind, x, y, n, opts) { if (sichtbar(S, loc)) PS.Sim.puff(S, loc, kind, x, y, n, opts); }
  function ton(S, loc, name, opts) { if (sichtbar(S, loc)) PS.Sim.sfx(name, opts); }
  const gefuehl = (S, c, art, staerke) => { if (c) PS.Feelings.cause(S, c, art, { staerke: staerke || 1, quelle: ID }); };
  function rechteck(o) {
    const r = PS.Loc.of(o).objRect(o);
    return { x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + Math.floor(r.w / 2) };
  }
  function figur(S, id) {
    for (let i = 0; i < S.chars.length; i++) if (S.chars[i].id === id) return S.chars[i];
    return null;
  }
  const muenzArt = () => (PS.R.particles && PS.R.particles['geld:muenze'] ? 'geld:muenze' : PT.muenze);
  const istBallon = (item) => !!item && IST_BALLON[item] === true;
  function album() { const a = PS.Packs.api('album'); return a && typeof a.gefunden === 'function' ? a : null; }

  /**
   * Sanft bezahlen über den Kern (PS.Wallet.sanft, K18): Geld aus oder Preis 0 → 'gratis'; reicht es → 'bezahlt'
   * (Münzen hüpfen zur Bude); reicht es nicht → 'geschenkt' (Herzchen). Nie negativ, nie ein „Nein“.
   * @returns {'gratis'|'bezahlt'|'geschenkt'}
   */
  function bezahlen(S, c, preis, o, why) {
    const bez = PS.Wallet.sanft(S, preis || 0, { why: why || ID });
    if (bez === 'gratis' || !c) return bez;
    const loc = ortVon(c);
    if (bez === 'bezahlt') {
      const r = o ? rechteck(o) : null, n = U.clamp(Math.round(preis), 1, 5);
      puff(S, loc, muenzArt(), c.x, c.y - 18, n, { vx: r ? (r.cx - c.x) * 1.5 : 0, vy: -40, g: 140, life: 0.6, spread: 2 });
    } else puff(S, loc, 'heart', c.x, c.y - 26, 2, { vy: -14 });
    return bez;
  }

  // ---------------------------------------------------------------------------
  // Zuckerwatte: nächste Farbe als Hand-Ding (danach nascht die Figur sie gleich); klappt das Geben nicht,
  // nascht sie sofort (Hunger +12, Spaß +6). Es geht nie etwas verloren.
  function watteGeben(S, c, o) {
    const d = daten(S);
    const w = WATTE[d.watte % WATTE.length];
    d.watte = (d.watte + 1) % WATTE.length;
    const inHand = PS.Sim.give(S, c, w.item, { from: o || null }) === true;
    if (inHand) {
      const x = c.ext && (c.ext[ID] || (c.ext[ID] = {}));
      if (x) x.naschen = true;
    } else {
      c.needs.hunger = Math.min(100, c.needs.hunger + 12);
      if (c.needs.fun != null) c.needs.fun = Math.min(100, c.needs.fun + 6);
    }
    const bez = bezahlen(S, c, TUNE.preisWatte, o, w.item);
    puff(S, ortVon(c), PT.watte, c.x, c.y - 22, 5, { spread: 5, vy: -16, color: w.col });
    ton(S, ortVon(c), 'pop', { pitch: 1.2 });
    gefuehl(S, c, 'zufrieden', 1);
    return { item: w.item, inHand, bezahlt: bez };
  }

  // Ballon: nächste Farbe als Hand-Ding. Hände voll (oder kein Kern-Geben): der Ballon bleibt am Wagen, es funkelt.
  function ballonGeben(S, c, o) {
    const d = daten(S);
    const b = BALLON[d.ballon % BALLON.length];
    const inHand = PS.Sim.give(S, c, b.item, { from: o || null }) === true;
    const loc = ortVon(c);
    if (!inHand) {
      puff(S, loc, 'sparkle', c.x, c.y - 24, 4, { spread: 6, color: b.col });
      return { item: null, inHand: false };
    }
    d.ballon = (d.ballon + 1) % BALLON.length;
    const bez = bezahlen(S, c, TUNE.preisBallon, o, b.item);
    puff(S, loc, 'sparkle', c.x, c.y - 34, 5, { spread: 5, color: b.col });
    ton(S, loc, SND.quietsch);
    gefuehl(S, c, 'gluecklich', 2);
    PS.Sim.say(c, 'excited', 2);
    return { item: b.item, inHand: true, bezahlt: bez };
  }

  // Figur mit Ballon auf den Wagen fallen lassen (type.receive): Ballon zurückgeben. true = erledigt.
  function ballonZurueck(S, o, c) {
    if (!c || !istBallon(c.item)) return false;
    const t = PS.Sim.take(S, c);
    if (!t) return false;
    const r = rechteck(o);
    o.state.open = 1.2;
    puff(S, ortVon(o), 'sparkle', r.cx, r.y + 4, 6, { spread: 8, color: BALLON_FARBE[t.id] ? BALLON_FARBE[t.id].col : null });
    ton(S, ortVon(o), SND.quietsch, { pitch: 1.1 });
    return true;
  }

  // Entenangeln: die Figur bekommt den nächsten Preis (der Reihe nach). Hände voll mit etwas ohne Ablage: kein Preis,
  // die Ente quietscht und schwimmt weiter. Liegen schon 4 Preise im Ort, wird nichts mehr abgestellt.
  function enteFangen(S, c, o) {
    const d = daten(S);
    d.enten = Math.min(1e6, d.enten + 1);
    const loc = ortVon(c);
    const r = o ? rechteck(o) : { x: c.x, y: c.y - 10, cx: c.x };
    puff(S, loc, PT.tropfen, r.cx, r.y + 8, 6, { spread: 10, vy: -40, g: 160, life: 0.8, floor: r.y + 12 });
    ton(S, loc, SND.ente, { pitch: U.rand(0.95, 1.08) });
    const p = PREISE[d.preis % PREISE.length];
    let item = null;
    if (!c.item || (IST_PREIS[c.item] && preiseImOrt(S, loc) < 4)) {
      if (PS.Sim.give(S, c, p.item, { from: o || null }) === true) {
        item = p.item;
        d.preis = (d.preis + 1) % PREISE.length;
        puff(S, loc, 'sparkle', c.x, c.y - 24, 8, { spread: 7 });
        PS.Sim.later(S, 0.25, SND.preis, { at: loc });
        gefuehl(S, c, 'gluecklich', 2);
        PS.Sim.say(c, 'excited', 2);
        const al = album();
        if (al) al.gefunden(S, N('ente'), { c });
      }
    }
    if (!item) puff(S, loc, 'star', c.x, c.y - 24, 1, { vy: -16 });
    PS.emit(N('ente'), { S, c, o: o || null, item });
    return item;
  }
  function preiseImOrt(S, loc) {
    let n = 0;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (ortVon(o) === loc && (o.type === TYP.windrad || o.type === TYP.stern || o.type === TYP.teddy || o.type === TYP.flummi)) n++;
    }
    return n;
  }

  // ---------------------------------------------------------------------------
  // Ballon fliegt davon (draußen, selten, bei Wind öfter). Die Figur winkt, Herzchen; morgens kommt er zurück.
  function ballonWeg(S, c) {
    if (!c || !istBallon(c.item)) return false;
    const t = PS.Sim.take(S, c);
    if (!t) return false;
    const d = daten(S);
    if (d.weg.length >= MAX_WEG) d.weg.shift();      // der älteste ist längst wieder am Ballonwagen
    d.weg.push({ item: t.id, an: c.id, loc: ortVon(c), x: Math.round(c.x), y: Math.round(c.y - 34), t0: S.time, bereit: 0 });
    c.emote = { kind: 'wave', t: 0, dur: 1.4 };
    puff(S, ortVon(c), 'heart', c.x, c.y - 28, 2, { vy: -12 });
    ton(S, ortVon(c), SND.flug);
    PS.Sim.say(c, 'happy', 2);
    PS.emit(N('ballon_weg'), { S, c, item: t.id });
    return true;
  }
  // Morgens: Ballons sinken zurück zu ihrer Figur (sobald sie die Hände frei hat und da ist)
  function ballonHeim(S) {
    const d = daten(S);
    for (let i = 0; i < d.weg.length; i++) {
      const e = d.weg[i];
      if (!e.bereit) continue;
      const c = e.an ? figur(S, e.an) : null;
      if (!c || c.item || c.mode === 'held' || c.mode === 'travel' || c.mode === 'carried') continue;
      if (PS.Sim.give(S, c, e.item, {}) !== true) continue;
      d.weg.splice(i, 1);
      i--;
      const col = BALLON_FARBE[e.item] ? BALLON_FARBE[e.item].col : null;
      puff(S, ortVon(c), 'sparkle', c.x, c.y - 34, 8, { spread: 6, color: col });
      puff(S, ortVon(c), 'heart', c.x, c.y - 26, 1, { vy: -12 });
      ton(S, ortVon(c), SND.quietsch, { pitch: 1.15 });
      PS.Sim.say(c, 'excited', 2);
      gefuehl(S, c, 'gluecklich', 2);
      PS.emit(N('ballon_zurueck'), { S, c, item: e.item });
    }
  }
  const draussen = (c) => PS.Loc.of(c).isOutdoor(c.x, c.y - 20);

  // ---------------------------------------------------------------------------
  // Ausflug: wer geht mit? Kinder nur mit Erwachsenen; niemand Kleines bleibt ohne Erwachsenen zurück.
  // Liefert Ids (erste ist c) oder null.
  function gruppe(S, c) {
    const wo = ortVon(c);
    const frei = (x) => x.mode === 'idle' && !(x.cmdT < 8);
    const hier = S.chars.filter((x) => x !== c && ortVon(x) === wo);
    const st = stufe(c);
    const mit = [c];
    if (st === 'baby') return null;
    if (KLEIN[st]) {
      const gross = hier.find((x) => GROSS[stufe(x)] && frei(x));
      if (!gross) return null;
      mit.push(gross);
    } else if (GROSS[st]) {
      for (const x of hier) if (mit.length < 3 && (stufe(x) === 'kind' || stufe(x) === 'kleinkind') && frei(x)) mit.push(x);
    }
    const rest = hier.filter((x) => mit.indexOf(x) < 0);
    if (rest.some((x) => KLEIN[stufe(x)] || stufe(x) === 'baby') && !rest.some((x) => GROSS[stufe(x)])) {
      if (rest.some((x) => stufe(x) === 'baby')) return null;
      for (const x of rest) {
        if (!KLEIN[stufe(x)]) continue;
        if (!frei(x) || mit.length >= 4) return null;
        mit.push(x);
      }
      if (!mit.some((x) => GROSS[stufe(x)])) return null;
    }
    return mit.map((x) => x.id);
  }

  // ---------------------------------------------------------------------------
  // Aktionen
  const actions = {
    // Von selbst auf den Jahrmarkt, tagsüber, nicht bei Regen; am Wochenende lieber. Schalter „allein Ausflüge“,
    // Ausflugs-Takt und „kein Kind allein zu Hause“ prüft der Kern (PS.Loc.excursionOk, Entscheidung 15).
    [HINGEHEN]: {
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 1200,
      plan(S, c, ctx) {
        if (imJahrmarkt(c) || ctx.phase !== 'tag' || PS.Env.weather(S) === 'regen') return null;
        if (c.needs.fun > 70 || c.needs.hunger < 30 || c.needs.energy < 35) return null;
        const ids = gruppe(S, c);
        if (!ids || !PS.Loc.excursionOk(S, ids.map((id) => figur(S, id)), ORT)) return null;
        const wochenende = !PS.Cal.isWorkday(S);
        return { score: TUNE.ausflugScore + (70 - c.needs.fun) * 0.3 + (wochenende ? 10 : 0), target: ids };
      },
      run(S, c, plan) {
        const ids = Array.isArray(plan.target) && plan.target.length ? plan.target : [c.id];
        const ok = ids.length > 1 ? PS.Sim.travelGroup(S, ids, ORT, {}) : PS.Sim.Cmd.travel(S, c, ORT, {});
        if (ok) PS.Sim.say(c, 'excited', 2);
        return !!ok;
      },
    },
    // Ballon verschenken: wer einen hat, bringt ihn einer Figur ohne Hand-Ding (am liebsten einem Kind)
    [SCHENKEN]: {
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 300,
      ring: { icon: N('ballon'), on: 'char', minHerzen: 0, when(S, a, b) { return istBallon(a.item) && !!b && !b.item; } },
      plan(S, c, ctx) {
        if (!istBallon(c.item)) return null;
        let best = null;
        for (const x of ctx.chars) {
          if (x === c || x.item || x.mode !== 'idle' || x.level !== c.level || stufe(x) === 'baby') continue;
          if (!best || (KLEIN[stufe(x)] && !KLEIN[stufe(best)])) best = x;
        }
        return best ? { score: TUNE.schenkScore + (KLEIN[stufe(best)] ? 8 : 0), target: best.id } : null;
      },
      run(S, c, plan) {
        const b = figur(S, plan.target);
        if (!b || b === c || b.item || !istBallon(c.item)) return false;
        const seite = c.x < b.x ? -9 : 9;
        return !!PS.Sim.walkTo(S, c, { loc: ortVon(b), level: b.level, x: b.x + seite }, { action: SCHENKEN, an: b.id, fromUser: !!plan.fromUser });
      },
      arrive(S, c, goal) {
        PS.Sim.busy(S, c, { dur: 1.2, pose: POSE.schenken, action: SCHENKEN, data: { an: goal.an } });
      },
      done(S, c, data, interrupted) {
        if (interrupted || !data) return;
        const b = figur(S, data.an);
        if (!b || b.item || !istBallon(c.item)) return;
        const t = PS.Sim.take(S, c);
        if (!t) return;
        if (PS.Sim.give(S, b, t.id, { data: t.data, from: c }) !== true) { PS.Sim.give(S, c, t.id, { data: t.data }); return; }
        if (PS.Life && PS.Life.bump) PS.Life.bump(S, c, b, 3);
        puff(S, ortVon(c), 'heart', (c.x + b.x) / 2, c.y - 28, 3, { vy: -14, spread: 6 });
        ton(S, ortVon(c), SND.quietsch);
        gefuehl(S, c, 'gluecklich', 2);
        gefuehl(S, b, 'gluecklich', 2);
        PS.Sim.say(b, 'excited', 2);
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Posen ohne Gerät (Hand-Dinge, Buden, Bank, Schenken)
  const poses = {
    [POSE.naschen]: {
      face: 'happy',
      arms(t) { return [0, Math.floor(t * 2.5) % 2]; },
      fx: { every: 1.5, run(S, c) { ton(S, ortVon(c), 'eat', { volume: 0.6, pitch: 1.2 }); } },
    },
    [POSE.tanzen]: {
      face: 'happy',
      arms(t) { return [Math.floor(t * 2) % 2, 1]; },
      bob(t) { return -Math.round(Math.abs(Math.sin(t * 5))); },
      fx: { every: 1.6, run(S, c) { puff(S, ortVon(c), 'heart', c.x + 2, c.y - 40, 1, { vy: -10 }); } },
    },
    [POSE.spielen]: {
      face: 'happy',
      arms(t) { const a = Math.floor(t * 3) % 2; return [a, 1 - a]; },
      fx: { every: 1.4, run(S, c) { puff(S, ortVon(c), 'star', c.x, c.y - 24, 1, { vy: -14 }); } },
    },
    [POSE.schenken]: { face: 'happy', arms() { return [1, 1]; } },
    [POSE.kaufen]: { face: 'happy', arms(t) { return [0, Math.floor(t * 2) % 2]; } },
    [POSE.sitzen]: { sitting: true, face: 'happy' },
  };

  // ---------------------------------------------------------------------------
  // Töne (03 §4.2: Umgebung ≤ 0,15, Höhepunkt ≤ 0,20, Gerät ≤ 0,30). Musik in C-Dur-Pentatonik, eigene Motive.
  const MOTIV = [659, 784, 880, 784, 659, 587, 523, 587];
  const MOTIV_FERN = [523, 659, 784, 659, 523];
  const sounds = {
    // Spieluhr: zarte Dreiecktöne mit leiser Oktave
    [SND.musik](A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < MOTIV.length; i++) {
        const s = t + i * 0.17, f = MOTIV[i] * p;
        A.T(c, d, s, { f: f * 2, a: 0.003, r: 0.16, v: 0.025 * v });
        end = A.T(c, d, s, { w: 'triangle', f, a: 0.004, r: 0.3, v: 0.12 * v });
      }
      return end;
    },
    // ferne Drehorgel für die Umgebung
    [SND.orgel](A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < MOTIV_FERN.length; i++) {
        end = A.T(c, d, t + i * 0.24, { w: 'triangle', f: MOTIV_FERN[i] * p, a: 0.03, h: 0.08, r: 0.2, v: 0.08 * v, lp: 1600, trem: [6, 0.2] });
      }
      return end;
    },
    // Riesenrad: zwei Glöckchen (G, C)
    [SND.glocke](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 784 * p, a: 0.004, r: 0.5, v: 0.12 * v });
      return A.T(c, d, t + 0.2, { f: 1047 * p, a: 0.004, r: 0.6, v: 0.1 * v });
    },
    // Zuckerwatte-Maschine: weiches Surren
    [SND.watte](A, c, d, t, p, v) {
      return A.N(c, d, t, { ft: 'bandpass', fc: [[0, 600 * p], [0.3, 1200 * p], [0.7, 800 * p]], q: 1.5, a: 0.08, h: 0.3, r: 0.3, v: 0.28 * v, trem: [14, 0.3] });
    },
    // Ballon: gummiges Quietschen
    [SND.quietsch](A, c, d, t, p, v) {
      return A.T(c, d, t, { w: 'triangle', f: 520 * p, f2: 780 * p, gl: 0.12, a: 0.01, h: 0.04, r: 0.1, v: 0.3 * v, vib: [28, 25 * p] });
    },
    // Ballon fliegt: leise steigendes Pfeifen
    [SND.flug](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 600 * p, f2: 1100 * p, gl: 0.6, a: 0.05, h: 0.2, r: 0.4, v: 0.16 * v });
      return A.T(c, d, t + 0.15, { f: 900 * p, f2: 1400 * p, gl: 0.5, a: 0.05, h: 0.1, r: 0.4, v: 0.08 * v });
    },
    // Gummiente: zweimal quietschen
    [SND.ente](A, c, d, t, p, v) {
      const q = (s) => A.T(c, d, s, { w: 'triangle', fc: [[0, 900 * p], [0.05, 1300 * p], [0.1, 1000 * p]], a: 0.005, h: 0.03, r: 0.06, v: 0.32 * v });
      q(t);
      return q(t + 0.16);
    },
    // Preis: Glöckchen
    [SND.preis](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 1047 * p, a: 0.003, r: 0.6, v: 0.22 * v });
      return A.T(c, d, t + 0.08, { f: 1568 * p, a: 0.003, r: 0.5, v: 0.1 * v });
    },
    // Autoscooter: weiches Gummi-Stupsen
    [SND.stups](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'lowpass', f: 500 * p, a: 0.003, r: 0.08, v: 0.15 * v });
      return A.T(c, d, t, { f: 180 * p, f2: 120 * p, gl: 0.12, a: 0.004, r: 0.18, v: 0.4 * v });
    },
    // Dosen purzeln: leises Blechklappern (kein Scheppern)
    [SND.dosen](A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 4; i++) end = A.T(c, d, t + i * 0.07, { w: 'triangle', f: (1400 + i * 230) * p, a: 0.002, r: 0.07, v: 0.16 * v });
      return end;
    },
    // Wurf: weiches Wusch
    [SND.wurf](A, c, d, t, p, v) {
      return A.N(c, d, t, { ft: 'bandpass', fc: [[0, 500 * p], [0.2, 1500 * p]], q: 1.2, a: 0.05, r: 0.15, v: 0.3 * v });
    },
    // Torbogen: kleine Fanfare (C, E, G, C)
    [SND.fanfare](A, c, d, t, p, v) {
      const f = [523, 659, 784, 1047];
      let end = t;
      for (let i = 0; i < f.length; i++) end = A.T(c, d, t + i * 0.12, { w: 'triangle', f: f[i] * p, a: 0.01, h: i === 3 ? 0.15 : 0.03, r: 0.2, v: 0.14 * v });
      return end;
    },
  };
  const ambients = {
    [N('rummel')]: { day: [[SND.orgel, 2], ['bird', 1], ['giggle', 1]], night: [['cricket', 1]], gap: [5, 12] },
  };

  // ---------------------------------------------------------------------------
  // Partikel (höchstens 3 Rechtecke) und Symbole (7×7)
  const WATTE_COL = '#f7b6d2', BALL_COL = '#f49ac1', TROPFEN_COL = '#cfefff';
  // HD: Frame je Farbe (p.color aus WATTE bzw. den Dosenfarben in 20-buden.js); Pivot im Bild = (x, y) wie unten
  const P_WATTE = 'p.' + PT.watte, P_BALL = 'p.' + PT.ball, P_TROPFEN = 'p.' + PT.tropfen, P_MUENZE = 'p.' + PT.muenze;
  const WATTE_F = { [WATTE[0].col]: P_WATTE, [WATTE[1].col]: P_WATTE + '.blau', [WATTE[2].col]: P_WATTE + '.gelb' };
  const BALL_F = { [BALL_COL]: P_BALL };
  for (const [col, n] of [[C.red, 'rot'], [C.blue, 'blau'], [C.yellow, 'gelb'], [C.green, 'gruen'], [C.orange, 'orange'], [C.purple, 'lila']]) BALL_F[col] = P_BALL + '.' + n;
  // Partikel-Bild auf Halbpixel (p.x, p.y); false = kein Bild (fremde Farbe, Bild fehlt oder lädt noch)
  function pBild(A, name, p, x, y) {
    if (!name || !PS.Sprites || !PS.Sprites.drawable(name)) return false;
    return A.spr(name, typeof p.x === 'number' ? p.x : x, typeof p.y === 'number' ? p.y : y);
  }
  const particles = {
    [PT.watte](A, p, x, y) { if (!pBild(A, WATTE_F[p.color || WATTE_COL], p, x, y)) A.R(x, y, 2, 2, p.color || WATTE_COL); },
    [PT.ball](A, p, x, y) {
      if (pBild(A, BALL_F[p.color || BALL_COL], p, x, y)) return;
      A.R(x - 1, y - 1, 3, 3, p.color || BALL_COL); A.P(x - 1, y - 1, WHITE);
    },
    [PT.tropfen](A, p, x, y) { if (!pBild(A, P_TROPFEN, p, x, y)) A.R(x, y, 1, 2, TROPFEN_COL); },
    [PT.muenze](A, p, x, y) {
      if (pBild(A, P_MUENZE, p, x, y)) return;
      A.R(x - 1, y - 1, 3, 3, GOLD); A.P(x - 1, y - 1, GLANZ); A.P(x + 1, y + 1, GOLD_D);
    },
  };
  const icons = {
    // Ring „Ballon schenken“: roter Ballon an der Schnur
    [N('ballon')]: { rows: ['..rrr..', '.rrwrr.', '.rrrrr.', '..rrr..', '...r...', '...s...', '....s..'],
      pal: { r: C.red, w: '#ffd0da', s: C.inkSoft } },
  };

  // Sticker für das Album (optional): Gummiente, Riesenrad
  // HD: Bild sticker.jahrmarkt:<name> (+ .grau, noch nicht gefunden), linke obere Ecke (x, y); sonst Rechtecke
  const stickerBild = (name, x, y, grau) => {
    const n = 'sticker.' + N(name) + (grau ? '.grau' : '');
    return !!PS.Sprites && PS.Sprites.drawable(n) && PS.Art.spr(n, x, y);
  };
  const STICKER = {
    ente(x, y, grau) {
      if (stickerBild('ente', x, y, grau)) return;
      const A = PS.Art, g = grau ? C.greyLight : null;
      A.R(x + 1, y + 6, 10, 5, g || C.yellow); A.R(x + 6, y + 2, 5, 5, g || C.yellow);
      A.R(x + 11, y + 4, 2, 2, g || C.orange); A.P(x + 8, y + 3, g ? C.grey : INK);
    },
    riesenrad(x, y, grau) {
      if (stickerBild('riesenrad', x, y, grau)) return;
      const A = PS.Art, g = grau ? C.greyLight : null;
      A.R(x + 2, y + 1, 9, 1, g || C.pink); A.R(x + 2, y + 9, 9, 1, g || C.pink);
      A.R(x + 1, y + 2, 1, 7, g || C.pink); A.R(x + 11, y + 2, 1, 7, g || C.pink);
      A.R(x + 6, y + 2, 1, 10, g || C.woodDark); A.R(x + 5, y + 4, 3, 3, g || C.yellow);
    },
  };

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Jahrmarkt', canDisable: true,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['jahrmarkt:fernballon', 'sticker.jahrmarkt:*'],
    requires: ['grundhaus'], optional: ['geld', 'gefuehle', 'charakter', 'miteinander', 'album', 'wetter', 'fahrzeuge'],

    items, actions, poses, sounds, ambients, particles, icons,

    on: {
      // Album-Sticker anmelden (nur wenn album da ist)
      activated() {
        const al = PS.Packs.api('album');
        if (!al || typeof al.registriere !== 'function') return;
        al.registriere({ id: N('ente'), draw: STICKER.ente });
        al.registriere({ id: N('riesenrad'), draw: STICKER.riesenrad });
      },
      // Lampions gehen abends an und morgens aus (das Kind kann sie jederzeit selbst schalten)
      nightStart(e) { for (const o of e.S.objects) if (o.type === TYP.lampions) o.state.on = true; },
      dayStart(e) {
        for (const o of e.S.objects) if (o.type === TYP.lampions) o.state.on = false;
        const d = daten(e.S);
        for (const w of d.weg) w.bereit = 1;          // davongeflogene Ballons kommen heute zurück
      },
      // Ankunft auf dem Jahrmarkt: Freude
      locationEnter(e) {
        const c = e.e;
        if (e.to !== ORT || !c || !c.needs) return;
        gefuehl(e.S, c, 'aufgeregt', 1);
        if (sichtbar(e.S, ORT)) {
          PS.Sim.puff(e.S, ORT, 'sparkle', c.x, c.y - 22, 4, { spread: 6 });
          PS.Sim.say(c, 'excited', 2);
        }
      },
    },

    // 1× je Spielsekunde: frische Zuckerwatte naschen, Ballons fliegen (selten) davon und kommen morgens zurück
    tickSlow(S) {
      const d = daten(S);
      const fliegt = PS.Settings.get(ID, 'ballonFliegt') !== false;
      const wind = PS.Env.weather(S) === 'wind' ? 3 : 1;
      for (const c of S.chars) {
        const x = c.ext && c.ext[ID];
        if (x && x.naschen) {
          if (!IST_WATTE[c.item]) x.naschen = false;
          else if (c.mode === 'idle') { x.naschen = false; PS.Sim.useItem(S, c); }
        }
        if (fliegt && istBallon(c.item) && (c.mode === 'idle' || c.mode === 'walk') && U.chance(TUNE.ballonWegProSek * wind) && draussen(c)) {
          ballonWeg(S, c);
        }
      }
      if (d.weg.length) ballonHeim(S);
    },

    ui: {
      settings: {
        ballonFliegt: { label: 'Ballons können davonfliegen (kommen am nächsten Morgen zurück)', type: 'toggle', default: true },
      },
    },

    save: { sanitize(d) { return sanitize(d); } },

    api: { ORT, TYP, WATTE, BALLON, PREISE, daten, bezahlen, watteGeben, ballonGeben, ballonZurueck, enteFangen, ballonWeg,
      ballonHeim, imJahrmarkt, gruppe, istBallon },
    tune: TUNE,
  });
})(globalThis.PS = globalThis.PS || {});
