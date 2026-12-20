// Pack „Stadt“ (43, plan/01 §3 Block 19): Laden, Bäckerei, Praxis & Feuerwache als neuer Ort 'stadt'.
//
// Tut: Eine kleine Straße mit vier offenen Häusern wie Puppenstuben (Kaufladen, Bäckerei mit Café, Praxis für
//   Kinder und Tiere, Feuerwache), dazu Bushaltestelle, Laternen, ein Baum (manchmal sitzt ein Kätzchen oben) und
//   ein kleines Lagerfeuer, das die Feuerwehr löscht (Elternentscheid „etwas realistischer“).
//   - Laden: Ware aus dem Regal nehmen (Durchwechseln), an der Kasse piepen und bezahlen (Grundlebensmittel gratis,
//     reicht es nicht: Wunschzettel, die Ware hüpft funkelnd zurück ins Regal). Wer hinter Kasse oder Vitrine steht,
//     trägt eine Schürze und verkauft an Kundschaft → Münzen. Beim Antippen eines Gastes wird er zu einer
//     wiedererkennbaren, echten Figur, die man ebenso wie die Familie begrüßen und mit der man spielen kann.
//   - Bäckerei: Teig kneten (jedes Tippen eine neue Form), großer Ofen backt Brezel, Brötchen oder Kuchen
//     (Hand-Ding), Cafétisch mit Kuchen.
//   - Praxis: nur Vorsorge-Spiel (03 §6.1): abhören, messen, Ohren und Mund anleuchten, Sternpflaster; Teddy auf der
//     Liege zum Durchwechseln. Eine schniefige Figur bekommt Tee und ist danach wieder fit (keine Medizin, kein
//     Fieber). Tiere auf Liege oder Waage: Bürste und Leckerli.
//   - Feuerwache: Rutschstange, Feuerwehrauto mit Leiter (holt das Kätzchen vom Baum), Blaulicht 3×2 ≤ 2 Hz,
//     leises kurzes Tatütata (≤ 1,2 s, höchstens alle 20 s, nie nachts von selbst), Schlauch gießt Blumen,
//     Regenbogen im Sprühnebel, löscht das Lagerfeuer (Flammen schrumpfen in 3 Stufen, Dampf, Funkeln).
// Dateien: 00-pack.js (Logik, Hand-Dinge, Aktionen, Posen, Töne, Spielstand), 10-moebel.js (Objekttypen,
//   Platzierungen), 20-ort.js (Ort 'stadt': Geometrie, Hintergrund, Nacht, Lichter).
// HD (plan/04): Bilder in 43-stadt/art (stadt.json: Typen, Hand-Dinge, Kleidung, Partikel, Symbole; ort-stadt.json:
//   Ortsbild und Nachtfenster), erzeugt von art-src/*.mjs. Hand-Dinge und Partikel nehmen das Bild, sobald es dekodiert
//   ist; Schürze und Helm zeichnet der Figuren-Kern über sprite (Helm-Anker = Kopfmitte oben), draw ist der Rückfall.
//   Der Album-Sticker (16er-Feld) bleibt Code wie in spielbar-3.
// Bietet: PS.Packs.api('stadt') = { waren, ware, arbeitsplatz, arbeiten, kassieren, verkaufen, nimmWare, loeschen,
//   rettungStarten, backen, untersuchen, katzeHoch } und Ereignisse 'stadt:gekauft' {S, c, item, preis},
//   'stadt:verkauft' {S, c, o}, 'stadt:geloescht' {S, o, c?}, 'stadt:gerettet' {S, o}.
//   Tags für berufe: arbeitsplatz:laden (Kasse), arbeitsplatz:baeckerei (Ofen, Vitrine), arbeitsplatz:praxis
//   (Liege), arbeitsplatz:feuerwache (Feuerwehrauto). Haltestelle als Hotspot 'stadt:haltestelle' (Tag
//   haltestelle) für fahrzeuge.
//   Hand-Ding stadt:apfel trägt zutat: 'apfel' (für kochen).
// Nutzt: dayStart, petDropped (übernehmbar), PS.Wallet (pay/earn/wish, ohne geld alles gratis), PS.Feelings.cause,
//   PS.Skills über type.skill, PS.Sim.give/take/walkTo/busy/puff/sfx/say/isVisible, PS.Life.conditions/
//   cureCondition, PS.Loc, PS.Cal, PS.Settings; weich PS.Packs.api('album') (registriere/gefunden).
// Ausflüge: kein eigener Schalter (Entscheidung 15). Bis der Kern Ausflüge zentral regelt, prüft einkaufen selbst
//   den Kern-Schalter kern.ausfluege und lässt keine Kind-Figur ohne große Figur zu Hause.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'stadt', LOC = 'stadt';

  // Typnamen (10-moebel.js), hier gebraucht für Logik und Aktionen
  const T = {
    regal: ID + ':ladenregal', kasse: ID + ':kasse', wagen: ID + ':einkaufswagen', knet: ID + ':knettisch',
    ofen: ID + ':backofen', vitrine: ID + ':vitrine', cafe: ID + ':cafetisch', liege: ID + ':liege', waage: ID + ':waage',
    auto: ID + ':feuerwehrauto', stange: ID + ':rutschstange', feuer: ID + ':lagerfeuer', baum: ID + ':baum',
    laterne: ID + ':laterne', bank: ID + ':bank', blumen: ID + ':blumenkasten', ball: ID + ':ball_ding', teddy: ID + ':teddy_ding',
  };
  // Töne (englisch, thema_ding, 03 §4.3)
  const SND = {
    beep: ID + ':shop_beep', bell: ID + ':shop_bell', knead: ID + ':bake_knead', steth: ID + ':doc_stethoscope',
    pole: ID + ':fire_pole', ladder: ID + ':fire_ladder', siren: ID + ':fire_siren', cup: ID + ':cup_clink',
    paper: ID + ':paper_rustle', oven: ID + ':oven_whoosh', crackle: ID + ':fire_crackle', scale: ID + ':scale_boing',
  };
  const POSE = {
    verkaufen: ID + ':verkaufen', spritzen: ID + ':spritzen', rutschen: ID + ':rutschen', schieben: ID + ':schieben',
    greifen: ID + ':greifen', stehen: ID + ':stehen', leiter: ID + ':leiter', kneten: ID + ':kneten',
  };
  const P_MEHL = ID + ':mehl', P_WASSER = ID + ':wasser', P_MUENZE = ID + ':muenze';

  // Waren im Regal (Durchwechseln). preis 0 = Grundlebensmittel, immer gratis (01 §1, 03 §6.1).
  const WAREN = [
    { item: ID + ':apfel', preis: 0 }, { item: ID + ':brot', preis: 0 }, { item: ID + ':lolli', preis: 1 },
    { item: ID + ':ball', preis: 2 }, { item: ID + ':teddy', preis: 3 },
  ];
  const PREIS = {};
  for (const w of WAREN) PREIS[w.item] = w.preis;
  PREIS[ID + ':kuchen'] = 1;
  // Gebäck aus dem Ofen (Durchwechseln): selbst gebacken ist gratis
  const GEBAECK = [ID + ':brezel', ID + ':broetchen', ID + ':kuchen'];
  const STUFEN_ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const STUFEN_GROSS = ['teen', 'erwachsen', 'senior'];
  const SIRENE_ABSTAND = 20;       // Sekunden (03 §4.6)

  // ---------------------------------------------------------------------------
  // Helfer (laufen zur Spielzeit, nie beim Laden)
  const locOf = (e) => (e && e.loc) || 'zuhause';
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const visible = (S, loc) => PS.Sim.isVisible(S, loc);
  const has = (o, tag) => { const t = PS.R.types[o.type]; return !!(t && t.tags && t.tags.indexOf(tag) >= 0); };
  function rectOf(o) {
    const r = PS.Loc.of(o).objRect(o);
    return { x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + Math.floor(r.w / 2) };
  }
  function puff(S, o, kind, x, y, n, opts) {
    if (visible(S, locOf(o))) PS.Sim.puff(S, locOf(o), kind, x, y, n, opts);
  }
  function ton(S, at, name, opts) {
    if (visible(S, locOf(at))) sfx(name, opts);
  }
  // Objekt eines Typs im Ort (Standard: Stadt), nicht getragen
  function finde(S, type, loc) {
    const want = loc || LOC;
    for (const o of S.objects) if (o.type === type && !o.held && locOf(o) === want) return o;
    return null;
  }
  function findeTag(S, tag, loc) {
    const want = loc || LOC;
    for (const o of S.objects) if (!o.held && locOf(o) === want && has(o, tag)) return o;
    return null;
  }
  function frei(o) {
    if (!o.occ) return true;
    for (let i = 0; i < o.occ.length; i++) if (!o.occ[i]) return true;
    return false;
  }
  // Pack-Daten (S.ext.stadt), vom Kern über sanitize angelegt
  const daten = (S) => S.ext[ID];
  function sanitize(d) {
    d = d && typeof d === 'object' ? d : {};
    const zahl = (v) => { const n = Number(v); return isFinite(n) ? U.clamp(Math.floor(n), 0, 1e6) : 0; };
    const out = { verkauft: zahl(d.verkauft), gekauft: zahl(d.gekauft), gebacken: zahl(d.gebacken),
      untersucht: zahl(d.untersucht), geloescht: zahl(d.geloescht), gerettet: zahl(d.gerettet) };
    if (Array.isArray(d.kunden)) {
      const k = [0, 1, 2, 3].map(i => typeof d.kunden[i] === 'string' && d.kunden[i].length <= 64 && d.kunden[i] ? d.kunden[i] : null);
      if (k.some(Boolean)) out.kunden = k;
    }
    return out;
  }
  const gefuehl = (S, c, art, staerke) => { if (c) PS.Feelings.cause(S, c, art, { staerke: staerke || 2, quelle: ID }); };
  const muenzArt = () => (PS.R.particles && PS.R.particles['geld:muenze'] ? 'geld:muenze' : P_MUENZE);
  function muenzen(S, o, x, y, n) {
    puff(S, o, muenzArt(), x, y, Math.min(5, n), { vy: -46, g: 150, life: 0.6, spread: 3 });
  }
  const istWare = (c) => !!(c && c.item && c.itemData && c.itemData.laden);
  const nacht = (S) => PS.Cal.daylight(S) < 0.5;

  // ---------------------------------------------------------------------------
  // Laden: Ware nehmen, bezahlen, verkaufen
  /**
   * Aktuelle Ware des Regals (Durchwechseln) als Hand-Ding geben, noch unbezahlt.
   * @param {boolean} [heim]  Figur ist allein einkaufen gekommen: nach dem Bezahlen geht sie wieder heim
   * @returns {boolean}
   */
  function nimmWare(S, c, regal, heim) {
    const s = regal.state;
    const i = ((s.ware | 0) % WAREN.length + WAREN.length) % WAREN.length;
    const w = WAREN[i];
    const ok = PS.Sim.give(S, c, w.item, { data: heim ? { laden: 1, heim: 1 } : { laden: 1 } });
    const r = rectOf(regal);
    if (ok) {
      s.ware = (i + 1) % WAREN.length;
      s.wiggle = 0.8;
      ton(S, regal, 'pop');
      puff(S, regal, 'sparkle', r.cx, r.y + 8, 4, { spread: 6 });
    } else {
      puff(S, regal, 'sparkle', c.x, c.y - 20, 5, { spread: 6 });   // Hände voll: freundlich funkeln
      ton(S, regal, 'sparkle');
    }
    return ok;
  }

  /**
   * An der Kasse bezahlen, falls die Figur eine unbezahlte Ware trägt. Grundlebensmittel gratis, ohne geld alles.
   * Reicht es nicht: Wunschzettel, die Ware hüpft funkelnd zurück ins Regal (kein Fehlerton).
   * @returns {boolean} bezahlt (oder gratis)
   */
  function kassieren(S, c, kasse) {
    if (!istWare(c)) return false;
    const item = c.item, preis = PREIS[item] || 0;
    const r = rectOf(kasse);
    kasse.state.open = 1.5;
    ton(S, kasse, SND.beep, { pitch: U.rand(0.95, 1.05) });
    if (preis > 0 && !PS.Wallet.pay(S, preis, { why: ID + ':laden' })) {
      PS.Wallet.wish(S, { item });
      PS.Sim.take(S, c);
      const regal = finde(S, T.regal, locOf(kasse));
      ton(S, kasse, 'pop');
      ton(S, kasse, SND.paper);
      if (regal) { const rr = rectOf(regal); puff(S, regal, 'sparkle', rr.cx, rr.y + 6, 6, { spread: 8 }); }
      return false;
    }
    c.itemData = null;                    // bezahlt: die Ware gehört jetzt der Figur
    if (preis > 0) muenzen(S, kasse, c.x, c.y - 16, preis);
    ton(S, kasse, 'ding', { volume: 0.6 });
    puff(S, kasse, 'sparkle', r.cx, r.y, 4, { spread: 5 });
    daten(S).gekauft++;
    gefuehl(S, c, preis > 1 ? 'aufgeregt' : 'zufrieden', 2);
    PS.emit(ID + ':gekauft', { S, c, item, preis });
    return true;
  }

  /** Eine Kundin oder ein Kunde kauft bei c (Kasse oder Vitrine): Münze, Stolz. */
  function verkaufen(S, c, o) {
    const s = o.state;
    s.kv = ((s.kv | 0) + 1) % 4;          // nächste Kundschaft
    s.kunde = 0;
    s.open = 1.2;
    const r = rectOf(o);
    ton(S, o, SND.beep, { pitch: U.rand(0.95, 1.08) });
    ton(S, o, SND.bell, { volume: 0.5 });
    PS.Wallet.earn(S, 1, { at: o, why: ID + ':verkauf' });
    muenzen(S, o, r.x - 6, r.y, 1);
    const d = daten(S);
    d.verkauft++;
    if (c) {
      gefuehl(S, c, 'stolz', 2);
      if (U.chance(0.5)) PS.Sim.say(c, 'happy', 2);
    }
    PS.emit(ID + ':verkauft', { S, c, o });
  }

  // Ein bisher nur gezeichneter Kunde wird auf Wunsch zu einer echten Figur. Seine Identität
  // bleibt in der Ablage und wird bei der nächsten Begegnung wiederverwendet. Nie wird ein
  // zusätzlicher NPC ungefragt erzeugt; PS.Life prüft die Ort- und Gesamtgrenzen.
  const KUNDEN = [
    { skin: '#f6d0b1', hair: '#3b2a2a', hairStyle: 'short', outfit: 2 },
    { skin: '#c98e6a', hair: '#f2c14e', hairStyle: 'short', outfit: 5 },
    { skin: '#e2a982', hair: '#8a4b2a', hairStyle: 'short', outfit: 3 },
    { skin: '#8d5a3b', hair: '#a3a3ad', hairStyle: 'short', outfit: 1 },
  ];
  const kundeIndex = (s) => ((s.kv | 0) % 4 + 4) % 4;
  function kundeAktiv(S, i) {
    const d = daten(S), id = d && d.kunden && d.kunden[i];
    const c = id && PS.Sim.findChar(S, id);
    return c && locOf(c) === LOC ? c : null;
  }
  function kundeTreffen(S, o, i, x) {
    const d = daten(S), list = d.kunden || [null, null, null, null], id = list[i];
    const live = id && PS.Sim.findChar(S, id);
    if (live) return locOf(live) === LOC ? live : null;
    const at = { loc: LOC, level: o.level, x, reason: 'besuch' };
    const c = (id && PS.Life.away(S).some(a => a && a.rec && a.rec.id === id) && PS.Life.recall(S, id, at)) ||
      PS.Life.spawn(S, { stage: i === 3 ? 'senior' : 'erwachsen', home: null, look: Object.assign({}, KUNDEN[i]) }, at);
    if (!c) return null;
    list[i] = c.id;
    d.kunden = list;
    PS.Sim.say(c, 'happy', 2);
    gefuehl(S, c, 'gluecklich', 1);
    PS.emit(ID + ':kunde_begruesst', { S, c, o });
    return c;
  }

  // ---------------------------------------------------------------------------
  // Bäckerei
  /** Ofen fertig: Gebäck (Durchwechseln) für die Figur. @returns {boolean} */
  function backen(S, c, ofen) {
    const s = ofen.state;
    const i = ((s.form | 0) % GEBAECK.length + GEBAECK.length) % GEBAECK.length;
    s.form = (i + 1) % GEBAECK.length;
    const r = rectOf(ofen);
    puff(S, ofen, 'steam', r.cx, r.y + 6, 3, { vy: -14, life: 1.4 });
    ton(S, ofen, SND.oven);
    daten(S).gebacken++;
    const ok = !!c && PS.Sim.give(S, c, GEBAECK[i]);
    if (ok) {
      puff(S, ofen, 'sparkle', c.x, c.y - 20, 5, { spread: 6 });
      gefuehl(S, c, 'stolz', 2);
    }
    return ok;
  }

  // ---------------------------------------------------------------------------
  // Praxis (nur Vorsorge)
  const UNTERSUCHUNGEN = 5;             // abhören, messen, Ohren, Mund, Sternpflaster
  function untersuchungsTon(S, o, step) {
    ton(S, o, step === 0 ? SND.steth : step === 1 ? SND.scale : step === 4 ? 'sparkle' : 'lamp', { volume: 0.7 });
  }
  /** Vorsorge fertig: Sticker, bei Schnupfen Tee und gesund (Funkeln). */
  function untersuchen(S, c, liege) {
    const r = rectOf(liege);
    puff(S, liege, 'sparkle', c.x, c.y - 16, 6, { spread: 8 });
    ton(S, liege, 'sparkle');
    daten(S).untersucht++;
    const al = PS.Packs.api('album');
    if (al && typeof al.gefunden === 'function') al.gefunden(S, ID + ':pflaster');
    const conds = PS.Life.conditions(S, c);
    if (conds && conds.length) {
      for (let i = 0; i < conds.length; i++) PS.Life.cureCondition(S, c, conds[i]);
      if (!c.item) PS.Sim.give(S, c, ID + ':tee');
      puff(S, liege, 'steam', r.cx, r.y - 4, 2, { vy: -12, life: 1.2 });
    }
    gefuehl(S, c, 'zufrieden', 2);
  }

  // ---------------------------------------------------------------------------
  // Feuerwache
  // Martinshorn: leise, kurz, nur sichtbar, höchstens alle 20 s, nie nachts von selbst (03 §4.6)
  function sirene(S, auto, vomKind) {
    if (!auto || !visible(S, locOf(auto))) return false;
    if (!vomKind && nacht(S)) return false;
    const s = auto.state;
    if (s._sirene != null && S.time - s._sirene < SIRENE_ABSTAND && S.time >= s._sirene) return false;
    s._sirene = S.time;
    sfx(SND.siren);
    return true;
  }
  // Wasserbogen von (x0, y0) nach (x1, y1) aus Tropfen
  function wasserBogen(S, o, x0, y0, x1) {
    const dx = x1 - x0;
    puff(S, o, P_WASSER, x0, y0, 8, { vx: dx * 1.1, vy: -70, g: 150, life: 1.0, spread: 2, floor: PS.Loc.of(o).floorY(o.level || 0) });
    ton(S, o, 'splash', { volume: 0.5 });
  }
  /**
   * Lagerfeuer löschen: Wasser, Flammen schrumpfen in 1 s über 3 Stufen, dann Dampf, Funkeln, Regenbogen.
   * @param {object} [von]  Figur (Schlauch) oder Feuerwehrauto, von dem das Wasser kommt
   * @returns {boolean}
   */
  function loeschen(S, feuer, von) {
    if (!feuer || !feuer.state.brennt) return false;
    const r = rectOf(feuer);
    const auto = finde(S, T.auto, locOf(feuer));
    if (von) {
      const vr = von.type ? rectOf(von) : { x: von.x, y: von.y - 16, w: 0, cx: von.x };
      wasserBogen(S, feuer, von.type ? vr.x + vr.w - 4 : vr.cx, von.type ? vr.y + 8 : vr.y, r.cx);
    }
    feuer.state.brennt = 0;
    feuer.state.aus = 1;                  // Schrumpfen, im Typ-tick weitergezählt
    if (auto) auto.state.rb = 3;          // Regenbogen im Sprühnebel
    puff(S, feuer, 'bubble', r.cx, r.y + 4, 5, { spread: 6, vy: -10 });
    const d = daten(S);
    d.geloescht++;
    if (von && !von.type) gefuehl(S, von, 'stolz', 2);
    PS.emit(ID + ':geloescht', { S, o: feuer, c: von && !von.type ? von : null });
    return true;
  }
  /** Leiter fährt zum Baum, das Kätzchen klettert herunter (nach 1,6 s, im Typ-tick des Baums). */
  function rettungStarten(S, baum, auto) {
    if (!baum || !baum.state.katze || baum.state.rettung > 0) return false;
    baum.state.rettung = 1.6;
    if (auto) auto.state.leiter = 3;
    ton(S, baum, SND.ladder);
    return true;
  }
  function gerettet(S, baum) {
    baum.state.katze = 0;
    baum.state.rettung = 0;
    const r = rectOf(baum);
    puff(S, baum, 'heart', r.x + 6, r.y + r.h - 20, 3, { vy: -14 });
    ton(S, baum, 'meow', { pitch: 1.4 });
    daten(S).gerettet++;
    PS.emit(ID + ':gerettet', { S, o: baum });
  }
  /** Morgens klettert manchmal ein Kätzchen auf den Baum (kein echtes Tier, gehört zum Baum). */
  function katzeHoch(S, baum) {
    if (!baum || baum.state.katze) return false;
    baum.state.katze = 1;
    return true;
  }

  // ---------------------------------------------------------------------------
  // Arbeitsplätze für berufe (weich, über Tags arbeitsplatz:*)
  /** Objekt mit Tag 'arbeitsplatz:<beruf>' in der Stadt oder null */
  function arbeitsplatz(S, beruf) { return findeTag(S, 'arbeitsplatz:' + beruf, LOC); }
  /** Figur geht zum Arbeitsplatz und benutzt ihn (auch aus einem anderen Ort). @returns {boolean} */
  function arbeiten(S, c, beruf) {
    const o = arbeitsplatz(S, beruf);
    if (!o) return false;
    return !!PS.Sim.walkTo(S, c, o, { action: ID + ':arbeiten', obj: o.id });
  }

  const api = {
    LOC, TYPEN: T, TOENE: SND, POSEN: POSE, waren: () => WAREN.map((w) => ({ item: w.item, preis: w.preis })),
    ware: (o) => WAREN[((o.state.ware | 0) % WAREN.length + WAREN.length) % WAREN.length].item,
    preis: (item) => PREIS[item] || 0,
    arbeitsplatz, arbeiten, kassieren, verkaufen, nimmWare, backen, untersuchen, untersuchungsTon, UNTERSUCHUNGEN,
    loeschen, rettungStarten, gerettet, katzeHoch, sirene, wasserBogen, istWare, finde, daten, rectOf, puff, ton,
    gefuehl, muenzen, kundeAktiv, kundeTreffen,
  };

  // ---------------------------------------------------------------------------
  // Hand-Dinge (02 §4.20): an F.handR, höchstens 12 Rechtecke
  const A = () => PS.Art;
  const ROT_D = U.mix(C.red, C.ink, 0.3), BROT = '#d9a066', BROT_D = U.mix(BROT, C.ink, 0.3), BROT_H = '#f0c58c';
  const TEE = '#c98b55';
  const iss = (h, f, dur) => ({ ads: f ? { hunger: h, fun: f } : { hunger: h }, dur: dur || 3, pose: 'eat', consume: true });
  const items = {
    [ID + ':apfel']: { wert: 0, zutat: 'apfel', stages: STUFEN_ALLE, use: iss(18),
      draw(x, y) { const a = A(); a.R(x - 1, y - 2, 4, 4, C.red); a.P(x, y - 2, '#ff9a90'); a.P(x + 1, y - 3, C.woodDark); a.P(x + 2, y - 4, C.green); } },
    [ID + ':brot']: { wert: 0, stages: STUFEN_ALLE, use: iss(22, 0, 3.5),
      draw(x, y) { const a = A(); a.R(x - 2, y - 2, 6, 4, BROT_D); a.R(x - 1, y - 2, 4, 2, BROT_H); a.P(x, y - 1, BROT_D); } },
    [ID + ':lolli']: { wert: 1, stages: STUFEN_ALLE, use: iss(6, 10),
      draw(x, y) { const a = A(); a.R(x, y - 1, 1, 3, C.white); a.R(x - 1, y - 5, 3, 4, C.pink); a.P(x, y - 4, C.white); a.P(x - 1, y - 2, C.purple); } },
    [ID + ':ball']: { wert: 2, stages: STUFEN_ALLE, objType: T.ball, use: { ads: { fun: 14 }, dur: 4, pose: 'play', consume: false },
      draw(x, y) { const a = A(); a.R(x - 2, y - 3, 5, 5, C.blue); a.R(x - 2, y - 1, 5, 1, C.white); a.P(x - 1, y - 3, '#9cc4ec'); } },
    [ID + ':teddy']: { wert: 3, stages: STUFEN_ALLE, objType: T.teddy, use: { ads: { fun: 12 }, dur: 4, pose: 'play', consume: false },
      draw(x, y) { const a = A(); a.R(x - 2, y - 2, 5, 4, C.brown); a.R(x - 2, y - 5, 5, 3, C.brown); a.P(x - 2, y - 6, C.brown); a.P(x + 2, y - 6, C.brown); a.P(x, y - 4, C.ink); a.P(x, y - 1, '#d9b08c'); } },
    [ID + ':brezel']: { wert: 1, stages: STUFEN_ALLE, use: iss(20),
      draw(x, y) { const a = A(); a.R(x - 3, y - 3, 7, 1, BROT_D); a.R(x - 3, y - 3, 1, 4, BROT_D); a.R(x + 3, y - 3, 1, 4, BROT_D); a.R(x - 2, y, 5, 1, BROT_D); a.P(x, y - 2, BROT_D); a.P(x, y - 1, BROT_D); a.P(x - 1, y - 3, C.white); } },
    [ID + ':broetchen']: { wert: 1, stages: STUFEN_ALLE, use: iss(18),
      draw(x, y) { const a = A(); a.R(x - 2, y - 2, 5, 3, BROT); a.R(x - 1, y - 3, 3, 1, BROT_H); a.P(x, y - 2, BROT_D); } },
    [ID + ':kuchen']: { wert: 2, stages: STUFEN_ALLE, use: iss(16, 5),
      draw(x, y) { const a = A(); a.R(x - 2, y - 3, 5, 4, '#f6e3b4'); a.R(x - 2, y - 3, 5, 1, C.pink); a.R(x - 2, y - 1, 5, 1, C.pink); a.P(x, y - 4, C.red); } },
    [ID + ':tee']: { wert: 0, stages: STUFEN_ALLE, tags: ['tee', 'getraenk'], use: { ads: { energy: 6 }, dur: 3, pose: 'eat', consume: true },
      draw(x, y) { const a = A(); a.R(x - 2, y - 3, 4, 4, C.white); a.R(x - 1, y - 2, 2, 1, TEE); a.P(x + 2, y - 2, C.white); a.P(x - 1, y - 5, C.greyLight); } },
  };
  // HD (plan/04 §6.4): Bild item.<name> (Pivot = Handpunkt, nach rechts gezeichnet, gespiegelt bei dir < 0). sprite für
  // den Figuren-Kern (hd/figuren); draw nimmt das Bild schon jetzt, sonst die Rechtecke (Mischbetrieb).
  const spr = (name, x, y, flip, anchor) => !!PS.Sprites && PS.Sprites.drawable(name) && PS.Art.spr(name, x, y, flip, anchor);
  for (const n of Object.keys(items)) {
    const it = items[n], rects = it.draw, name = 'item.' + n;
    it.sprite = name;
    it.draw = function (x, y, dir) { if (!spr(name, x, y, dir < 0)) rects.call(this, x, y, dir); };
  }

  // ---------------------------------------------------------------------------
  // Posen (02 §4.5)
  const armsWechsel = (hz) => function (t) { const a = Math.floor(t * hz) % 2; return [a, 1 - a]; };
  const poses = {
    [POSE.verkaufen]: { face: 'happy', arms: armsWechsel(1.5) },
    [POSE.greifen]: { arms(t) { return [0, 1]; } },
    [POSE.stehen]: { face: 'happy' },
    [POSE.schieben]: { arms() { return [1, 1]; }, bob(t) { return Math.floor(t * 4) % 2; } },
    [POSE.kneten]: { arms: armsWechsel(3),
      fx: { every: 1.3, run(S, c, o) { const r = rectOf(o); puff(S, o, P_MEHL, r.cx, r.y, 3, { vy: -20, g: 60, life: 0.9, spread: 5 }); ton(S, o, SND.knead, { pitch: U.rand(0.9, 1.1), volume: 0.6 }); } } },
    [POSE.spritzen]: { face: 'happy', arms() { return [1, 1]; },
      fx: { every: 1.0, run(S, c, o) {
        const dir = c.dir >= 0 ? 1 : -1;
        puff(S, o, P_WASSER, c.x + dir * 6, c.y - 14, 4, { vx: dir * 60, vy: -40, g: 150, life: 0.9, floor: c.y });
      } } },
    [POSE.leiter]: { arms: armsWechsel(2), face: 'happy' },
    [POSE.rutschen]: { face: 'happy', arms() { return [1, 1]; },
      // Von oben die Stange herunter: die Figur folgt der Stange (Objekt o)
      anchor(S, c, o) {
        if (!o) return null;
        const t = PS.R.types[o.type];
        const dur = (t.use && t.use.dur) || 2.4;
        const k = c.use && typeof c.use.t === 'number' ? U.clamp(c.use.t / dur, 0, 1) : 1;
        const r = PS.Loc.of(o).objRect(o);
        const fall = k < 0.35 ? 0 : (k - 0.35) / 0.65;
        return { x: r.x + Math.floor(r.w / 2) + 3, y: Math.round(r.y + 22 + fall * (r.h - 22)) };
      } },
  };

  // Kleidung beim Arbeiten (charLayers): Schürze beim Verkaufen und Backen, Helm bei der Feuerwehr
  const istPose = (c, p) => c.mode === 'use' && !!c.use && c.use.pose === p;
  const SCHUERZE = C.white, HELM = C.red, HELM_H = U.mix(C.red, C.white, 0.35);
  // HD (plan/04 §6.2/§6.4): Teil-Frames fig.rumpf.<b>.stadt:schuerze (Pivot = F.bx, F.bodyTop) und
  // fig.kopf.<k>.stadt:helm (Pivot = Kopfmitte oben, bei dir < 0 gespiegelt); der Figuren-Kern setzt sie über
  // sprite(c, S, F) an (partAt), draw bleibt der Rückfall ohne Bild.
  const SCHUERZE_BILD = {}, HELM_BILD = {};
  const charLayers = [
    { id: ID + ':schuerze', z: 'koerper',
      when(c) { return istPose(c, POSE.verkaufen) || istPose(c, POSE.kneten); },
      sprite(c, S, F) {
        if (!F || F.bw == null) return null;
        const k = F.bw * 100 + F.bh;
        return SCHUERZE_BILD[k] || (SCHUERZE_BILD[k] = 'fig.rumpf.b' + F.bw + 'x' + F.bh + '.' + ID + ':schuerze');
      },
      draw(S, c, F) {
        if (!F || F.bw == null) return;
        const a = PS.Art;
        a.R(F.bx + 1, F.bodyTop + 2, F.bw - 2, F.bh - 2, SCHUERZE);
        a.P(F.bx + 1, F.bodyTop + 1, SCHUERZE); a.P(F.bx + F.bw - 2, F.bodyTop + 1, SCHUERZE);
      } },
    { id: ID + ':helm', z: 'ueber',
      when(c) { return istPose(c, POSE.spritzen) || istPose(c, POSE.rutschen) || istPose(c, POSE.leiter); },
      sprite(c, S, F) {
        if (!F || F.hw == null) return null;
        return HELM_BILD[F.hw] || (HELM_BILD[F.hw] = 'fig.kopf.k' + F.hw + '.' + ID + ':helm');
      },
      draw(S, c, F) {
        if (!F || F.hw == null) return;
        const a = PS.Art, x0 = Math.round(F.x - F.hw / 2) - 1, y0 = F.headTop - 2;
        a.R(x0, y0, F.hw + 2, 3, HELM); a.R(x0 - 1, y0 + 2, F.hw + 4, 1, HELM);
        a.R(x0 + 2, y0, 2, 1, HELM_H); a.P(x0 + (F.hw >> 1) + 1, y0 + 1, C.yellow);
      } },
  ];

  // ---------------------------------------------------------------------------
  // Partikel (je höchstens 3 Rechtecke). HD (plan/04 §5.7): Bilder p.<name>.<n> (Variante nach p.seed, Münze dreht
  // sich über den frameTag) auf Halbpixel; ohne Bild die Rechtecke.
  const P_BILD = { mehl: ['p.' + P_MEHL + '.0', 'p.' + P_MEHL + '.1'], wasser: ['p.' + P_WASSER + '.0', 'p.' + P_WASSER + '.1'],
    muenze: 'p.' + P_MUENZE };
  const pSpr = (name, p) => spr(name, Math.round(p.x * 2) / 2, Math.round(p.y * 2) / 2);
  const particles = {
    [P_MEHL](a, p, x, y) {
      if (pSpr(P_BILD.mehl[p.seed > 0.5 ? 1 : 0], p)) return;
      a.P(x, y, C.white); if (p.seed > 0.5) a.P(x + 1, y, '#f3eee4');
    },
    [P_WASSER](a, p, x, y) {
      if (pSpr(P_BILD.wasser[p.seed > 0.6 ? 1 : 0], p)) return;
      a.R(x, y, 1, 2, '#7fc8f0'); if (p.seed > 0.6) a.P(x, y - 1, C.white);
    },
    [P_MUENZE](a, p, x, y) {
      if (PS.Sprites && pSpr(PS.Sprites.anim(P_BILD.muenze, p.t), p)) return;
      a.R(x - 1, y - 1, 3, 3, C.yellow); a.P(x - 1, y - 1, '#fff3b0'); a.P(x + 1, y + 1, '#d9a93a');
    },
  };

  // ---------------------------------------------------------------------------
  // Töne (03 §4.2/§4.6): Spitzen klein halten, Sirene ≤ 0,25 und ≤ 1,5 s
  const sounds = {
    // Kasse: Sinus 1 kHz, 0,08 s (≤ 0,12)
    [SND.beep](A, c, d, t, p, v) { return A.T(c, d, t, { f: 1000 * p, a: 0.003, h: 0.05, r: 0.03, v: 0.16 * v }); },
    // Ladenglocke: zwei helle Glöckchen (≤ 0,15)
    [SND.bell](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 1318 * p, a: 0.003, r: 0.4, v: 0.1 * v });
      return A.T(c, d, t + 0.12, { f: 1046 * p, a: 0.003, r: 0.5, v: 0.1 * v });
    },
    // Teig kneten: weiches Patschen
    [SND.knead](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'lowpass', f: 600 * p, a: 0.004, r: 0.09, v: 0.35 * v });
      return A.T(c, d, t + 0.01, { f: 220 * p, f2: 140 * p, gl: 0.08, a: 0.004, r: 0.08, v: 0.18 * v });
    },
    // Stethoskop: zwei leise Herztöne
    [SND.steth](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 110 * p, f2: 80 * p, gl: 0.08, a: 0.005, r: 0.1, v: 0.3 * v, lp: 400 });
      return A.T(c, d, t + 0.22, { f: 100 * p, f2: 75 * p, gl: 0.08, a: 0.005, r: 0.12, v: 0.24 * v, lp: 400 });
    },
    // Rutschstange: kurzes Gleiten nach unten, weiches Aufkommen
    [SND.pole](A, c, d, t, p, v) {
      A.T(c, d, t, { w: 'triangle', f: 900 * p, f2: 300 * p, gl: 0.6, a: 0.02, h: 0.1, r: 0.3, v: 0.12 * v });
      return A.N(c, d, t + 0.62, { ft: 'lowpass', f: 300 * p, a: 0.004, r: 0.1, v: 0.35 * v });
    },
    // Leiter: drei Klacker aufwärts
    [SND.ladder](A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 3; i++) end = A.T(c, d, t + i * 0.13, { w: 'triangle', f: (420 + i * 90) * p, a: 0.003, r: 0.06, v: 0.16 * v });
      return end;
    },
    // Martinshorn: leises Tatütata, Dreieck 587/440 Hz mit Tiefpass, 2 Zyklen = 1,2 s
    [SND.siren](A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 4; i++) {
        end = A.T(c, d, t + i * 0.3, { w: 'triangle', f: (i % 2 ? 440 : 587) * p, a: 0.02, h: 0.2, r: 0.06, v: 0.14 * v, lp: 1400 });
      }
      return end;
    },
    // Tasse klirrt
    [SND.cup](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 2100 * p, a: 0.002, r: 0.12, v: 0.06 * v });
      return A.T(c, d, t + 0.05, { f: 2600 * p, a: 0.002, r: 0.1, v: 0.05 * v });
    },
    // Papier raschelt (Liege, Wunschzettel)
    [SND.paper](A, c, d, t, p, v) { return A.N(c, d, t, { f: 2400 * p, q: 0.8, a: 0.01, h: 0.08, r: 0.12, v: 0.22 * v, trem: [18, 0.6] }); },
    // Ofen: warmes Wusch
    [SND.oven](A, c, d, t, p, v) { return A.N(c, d, t, { ft: 'lowpass', f: 700 * p, f2: 300 * p, gl: 0.4, a: 0.08, h: 0.1, r: 0.3, v: 0.3 * v }); },
    // Lagerfeuer: kurzes Knistern (< 1 s, kein Loop)
    [SND.crackle](A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 5; i++) end = A.N(c, d, t + i * 0.09 + 0.02 * (i % 2), { f: (1800 + i * 160) * p, q: 2, a: 0.002, r: 0.03, v: 0.2 * v });
      return end;
    },
    // Waage: Zeiger federt
    [SND.scale](A, c, d, t, p, v) { return A.T(c, d, t, { f: 300 * p, f2: 520 * p, gl: 0.12, a: 0.004, r: 0.18, v: 0.16 * v, vib: [9, 30 * p] }); },
  };

  // ---------------------------------------------------------------------------
  // Aktionen (02 §4.7)
  const AUSFLUG = ID + ':einkaufen', BEZAHLEN = ID + ':bezahlen', LOESCHEN = ID + ':loeschen', RETTEN = ID + ':katze_retten';
  const tag = (ctx) => !ctx || ctx.dl == null || ctx.dl >= 0.5;
  const findObj = (S, id) => PS.Sim.findObj(S, id);
  const darf = (key) => PS.Settings.get(ID, key) !== false;
  const KLEIN = { baby: 1, kleinkind: 1, kind: 1 };
  // Übergang bis zur Kernregel (Entscheidung 15): Kern-Schalter aus oder bliebe ein Kind ohne große Figur zu Hause?
  function ausflugVerboten(S, c) {
    if (PS.Settings.get('kern', 'ausfluege') === false) return true;
    const g = PS.Loc.groupOf(locOf(c));
    let klein = 0, gross = 0;
    for (const x of S.chars) {
      if (x === c || PS.Loc.groupOf(locOf(x)) !== g) continue;
      if (KLEIN[PS.Life.stage(x)]) klein++; else if (x.mode !== 'travel') gross++;   // wer schon geht, zählt nicht
    }
    return klein > 0 && gross === 0;
  }

  // Heim zum Eingang des Zuhauses (kern:heimweg greift für die Startfamilie ohne Feld home nicht, Kern-Wunsch
  // plan/core-requests/stadt-heimweg.md)
  function heimgehen(S, c) {
    const home = PS.Life.homeOf(c), L = home != null && PS.Loc.get(home);
    if (L) PS.Sim.walkTo(S, c, { loc: home, level: L.entry.level, x: L.entry.x }, { action: 'kern:heimweg' });
  }

  const actions = {
    // Erwachsene und Große gehen von selbst einkaufen: zum Regal, Ware nehmen, bezahlen; wer dafür von zu Hause
    // kam, geht danach wieder heim (sonst blieben sie bis zum Abend in der Stadt)
    [AUSFLUG]: {
      band: 'wunsch', stages: STUFEN_GROSS, cooldown: 600,
      plan(S, c, ctx) {
        if (!tag(ctx) || c.item) return null;
        const hier = locOf(c) === LOC;
        if (!hier && ausflugVerboten(S, c)) return null;
        const regal = finde(S, T.regal);
        if (!regal || !frei(regal)) return null;
        return { score: hier ? 26 : 14, target: regal.id };
      },
      run(S, c, plan) {
        const o = findObj(S, plan.target);
        return !!o && !!PS.Sim.walkTo(S, c, o, { action: AUSFLUG, obj: o.id, heim: locOf(c) !== LOC ? 1 : 0 });
      },
      arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: 1.6, pose: POSE.greifen, action: AUSFLUG, data: { obj: goal.obj, heim: goal.heim } }); },
      done(S, c, data, interrupted) {
        const o = findObj(S, data.obj);
        if (o && !interrupted && !c.item) nimmWare(S, c, o, data.heim);
      },
    },
    // Wer eine unbezahlte Ware trägt, geht zur Kasse (auch die Kind-Figur, die das Kind ans Regal geschickt hat)
    [BEZAHLEN]: {
      band: 'routine', cooldown: 8,
      plan(S, c) {
        if (!istWare(c) || locOf(c) !== LOC) return null;
        const k = finde(S, T.kasse);
        return k ? { score: 60, target: k.id } : null;
      },
      run(S, c, plan) {
        const o = findObj(S, plan.target);
        return !!o && !!PS.Sim.walkTo(S, c, o, { action: BEZAHLEN, obj: o.id });
      },
      arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: 1.8, pose: POSE.stehen, action: BEZAHLEN, data: { obj: goal.obj } }); },
      done(S, c, data, interrupted) {
        const o = findObj(S, data.obj);
        if (!o || interrupted) return;
        const heim = istWare(c) && c.itemData.heim;
        kassieren(S, c, o);
        if (heim) heimgehen(S, c);
      },
    },
    // Feuerwehr: Große in der Stadt löschen das Lagerfeuer (Abstand ≥ 12 px über den Platz am Feuer)
    [LOESCHEN]: {
      band: 'routine', stages: STUFEN_GROSS, cooldown: 20,
      plan(S, c) {
        if (locOf(c) !== LOC) return null;
        const f = finde(S, T.feuer);
        return f && f.state.brennt ? { score: 55, target: f.id } : null;
      },
      run(S, c, plan) {
        const f = findObj(S, plan.target);
        if (!f) return false;
        const ok = !!PS.Sim.walkTo(S, c, { loc: locOf(f), level: f.level || 0, x: f.x - 16 }, { action: LOESCHEN, obj: f.id });
        if (ok) sirene(S, finde(S, T.auto), false);
        return ok;
      },
      arrive(S, c, goal) {
        c.dir = 1;
        PS.Sim.busy(S, c, { dur: 2.4, pose: POSE.spritzen, action: LOESCHEN, data: { obj: goal.obj } });
      },
      done(S, c, data, interrupted) {
        const f = findObj(S, data.obj);
        if (f && !interrupted) loeschen(S, f, c);
      },
    },
    // Kätzchen vom Baum holen (Große in der Stadt)
    [RETTEN]: {
      band: 'routine', stages: STUFEN_GROSS, cooldown: 30,
      plan(S, c) {
        if (locOf(c) !== LOC) return null;
        const b = finde(S, T.baum);
        return b && b.state.katze && !(b.state.rettung > 0) ? { score: 45, target: b.id } : null;
      },
      run(S, c, plan) {
        const b = findObj(S, plan.target);
        return !!b && !!PS.Sim.walkTo(S, c, { loc: locOf(b), level: b.level || 0, x: b.x + 8 }, { action: RETTEN, obj: b.id });
      },
      arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: 2.6, pose: POSE.leiter, action: RETTEN, data: { obj: goal.obj } }); },
      done(S, c, data, interrupted) {
        const b = findObj(S, data.obj);
        if (b && !interrupted && b.state.katze) { rettungStarten(S, b, finde(S, T.auto)); }
      },
    },
    // Für berufe (api.arbeiten): am Arbeitsplatz angekommen, benutzen. Nie autonom.
    [ID + ':arbeiten']: {
      band: 'wunsch',
      plan() { return null; },
      run(S, c, plan) {
        const o = findObj(S, plan.target);
        return !!o && !!PS.Sim.walkTo(S, c, o, { action: ID + ':arbeiten', obj: o.id });
      },
      arrive(S, c, goal) {
        const o = findObj(S, goal.obj);
        if (o) PS.Sim.Cmd.use(S, c, o);
      },
    },
  };

  // Album-Sticker Sternpflaster (16×16-Feld). Das Album ruft draw(x, y, grau), grau = noch nicht gefunden.
  function stickerPflaster(x, y, grau) {
    const A = PS.Art;
    const rand = grau ? '#a9a3b8' : C.white;
    A.R(x + 1, y + 4, 13, 8, rand); A.R(x, y + 5, 15, 6, rand);   // Stickerrand, runde Enden
    A.R(x + 1, y + 5, 13, 6, grau ? '#ddd8e6' : '#f2c6a0');    // Pflaster
    A.R(x + 4, y + 5, 7, 6, grau ? '#ddd8e6' : '#fae0c4');     // Kissen
    const loch = grau ? '#c4bed2' : '#d9a982';
    A.P(x + 2, y + 7, loch); A.P(x + 2, y + 9, loch); A.P(x + 12, y + 7, loch); A.P(x + 12, y + 9, loch);
    const st = grau ? '#a9a3b8' : C.yellow;
    A.P(x + 7, y + 6, st); A.R(x + 5, y + 7, 5, 1, st); A.R(x + 6, y + 8, 3, 1, st); A.P(x + 6, y + 9, st); A.P(x + 8, y + 9, st);
  }

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['stadt:kunde'],
    title: 'Stadt: Laden, Bäckerei, Praxis & Feuerwache',
    requires: ['grundhaus'],
    optional: ['geld', 'gefuehle', 'charakter', 'kochen', 'haustiere', 'berufe', 'fahrzeuge', 'album', 'wetter'],
    canDisable: true,
    items, poses, charLayers, particles, sounds, actions,
    ambients: { [ID]: { day: [['bird', 2], [SND.bell, 1]], night: [['cricket', 1]], gap: [6, 14] } },

    on: {
      charSpawned({ S }) { api.cafePlaetze(S); },
      charRemoved({ S }) { api.cafePlaetze(S); },
      homeChanged({ S }) { api.cafePlaetze(S); },
      locationEnter({ S, to }) { if (to === LOC) api.cafePlaetze(S); },
      // Morgens: Lagerfeuer glimmt wieder (Elternschalter), manchmal sitzt ein Kätzchen im Baum
      dayStart(e) {
        const S = e.S;
        api.cafePlaetze(S);
        for (const o of S.objects) {
          if (o.type === T.feuer && darf('lagerfeuer')) o.state.brennt = 1;
          if (o.type === T.baum && U.chance(0.5)) katzeHoch(S, o);
        }
      },
      worldTapped(e) {
        if (!e || e.handled || e.loc !== LOC) return;
        const S = e.S;
        if (api.strasseTippen(e)) { e.handled = true; return; }
        for (const o of S.objects) {
          if (locOf(o) !== LOC || (o.type !== T.kasse && o.type !== T.vitrine) || !(o.state.kz > 0 || o.state.open > 0)) continue;
          const s = o.state, r = rectOf(o), i = kundeIndex(s), k = s.kunde || 0;
          const off = s.kz > 0 && k < 0.5 ? Math.round((0.5 - k) * 24) : 0;
          const x = r.x - 9 - off, fy = r.y + r.h;
          if (kundeAktiv(S, i) || Math.abs(e.x - x) > 8 || e.y > fy + 3 || e.y < fy - 23) continue;
          e.handled = true;
          kundeTreffen(S, o, i, x);
          puff(S, o, 'heart', x, fy - 24, 4, { vy: -14 });
          ton(S, o, 'happy', { volume: 0.65 });
          break;
        }
      },
      // Tier auf Liege oder Waage: Bürste und Leckerli (übernehmbar)
      petDropped(e) {
        const o = e.onObject;
        if (e.handled || !o || (o.type !== T.liege && o.type !== T.waage)) return;
        e.handled = true;
        const r = rectOf(o);
        const S = e.S;
        o.state.open = 1.6;
        puff(S, o, 'heart', r.cx, r.y - 6, 3, { vy: -14 });
        puff(S, o, 'sparkle', r.cx, r.y, 4, { spread: 8 });
        ton(S, o, o.type === T.waage ? SND.scale : 'purr');
        daten(S).untersucht++;
      },
    },

    loaded(S) {
      api.erneuern(S);
      api.cafePlaetze(S);
      // Sticker der Praxis beim Album anmelden (weich, nur wenn es das Album gibt)
      const al = PS.Packs.api('album');
      if (al && typeof al.registriere === 'function') {
        // Sticker im 16er-Feld des Albums (spielbar-3) bleibt Code, bunt und grau (kein Bild sticker.stadt:pflaster)
        al.registriere({ id: ID + ':pflaster', draw: stickerPflaster });
      }
    },

    ui: {
      settings: {
        lagerfeuer: { label: 'Kleines Lagerfeuer, das die Feuerwehr löscht', type: 'toggle', default: true },
      },
    },

    save: { sanitize },
    api,
    tune: { kundeSek: 3.2, verkaufMax: 3 },
  });
})(globalThis.PS = globalThis.PS || {});
