// Pack „Bahnhof & Zugfahrt“ (bahnhof, Welle 5, L, neuer Ort). Ordner-Pack; diese Datei registriert das Pack.
// ENTWURF (01 hat für Welle 5 keinen Block; Stil wie #10 spielplatz und #16 fahrzeuge):
// *Kleiner Bahnhof mit Fahrkartenautomat, freundlichem Schaffner, Bänken und Uhr. Ein roter Zug fährt ein, Türen
//  auf, Figuren steigen ein, der Schaffner pfeift, los geht's: Felder mit Kühen, Brücke, Tunnel mit Lichtern, Ankunft
//  am Ziel (zu Hause, Strand, Oma und Opa, Zoo … was es gibt).*
// Ort 'bahnhof' 520 px, eine Ebene (Bahnsteig, Boden 190), draußen; links Gebäude mit Vordach (Ankunft), Gleis mit
// Oberleitung, rechts Signal. Hin: Ortsleiste oder von selbst; zurück: Zug, Tür (Portal), Ortsleiste, kern:heimweh.
// Ding (B×H) | Tippen (ohne Figur) | Mit Figur | Bed.
// zug 150×34 fest | hupt, Fahrgäste winken; fehlt er: wird gerufen | Zieltafel, dann einsteigen (ziehen/antippen) | S
// automat 16×28 | Fahrkarte springt heraus | Fahrkarte (1 Münze, fehlt sie: geschenkt) | S
// schaffner 12×26 | pfeift, Kelle hoch: Zug fährt ab bzw. kommt | plaudern, bekommt Kelle | S
// bank 26×10 ×2 | wackelt | sitzen | E
// uhr 12×36 (zeigt die Spielzeit) | Gong | – ;  signal 10×34 fest | Klick, ruft den Zug | –
// anzeiger 30×14 Wand (Bild des Ziels) | Bildtafel der Ziele, sonst nächstes Ziel | –
// laterne 10×30 ×2 | Licht (nachts von selbst) | – ;  gepaeckwagen 22×14 | Koffer hüpfen | Kofferreiten | S
// ausgang 22×34 fest (Tür des Gebäudes, Portal nach Hause) | Tür wackelt | geht nach Hause | –
// Hand-Dinge: fahrkarte (zeigen; der Schaffner knipst sie beim Einsteigen), kelle (pfeifen: Zug fährt ab oder
// kommt; dazu Schaffnermütze über charLayers).
// Zug: alle ≈ 45 Spielsekunden (gerufen sofort), steht ≈ 22 s, fährt ab. Einsteigen = Reise mit dem Zug als
// via-Objekt (Cmd.travel/travelGroup, 02 §4.12): zur Tür, Kopf im Fenster, Abfahrt, Ankunft am Ziel. Hat das Kind
// jemanden geschickt, folgt das Zwischenspiel (UI-Modus 'bahnhof:reise', tune.fahrt s). Ziele: Hauptorte außer dem
// Bahnhof (PS.Loc.list), zu Hause zuerst; das Kind wählt an der Anzeigetafel, sonst wechselt das Ziel je Zug. Steht kein Zug
// da, wird er gerufen und die Figur steigt ein, sobald er hält. Fahren ist immer gratis. Kein Scheitern.
// Welle B (zug-1 … 11): Das Ziel gehört dem Zug (gilt bei der Abfahrt). Ziehen auf den Zug öffnet die Zieltafel
// (40-tafel), solange sie offen ist, wartet er. Reiseuhr ab der Abfahrt. Wartende stehen winkend neben der Tür (busy
// bahnhof:warten). Tiere wie Figuren. Nach einer Fahrt des Kindes zeigt der Zug „nach Hause“ (Rückfahrkarte).
// Aktionen: bahnhof:hinfahren (Kinder nur mit Erwachsenen), bahnhof:mitfahren (Erwachsene, Kinder kommen mit); beide
// nach der Ausflugsregel des Kerns (PS.Loc.excursionOk: Schalter kern.ausfluege, heim geht immer). bahnhof:winken,
// bahnhof:tschutschu (Eisenbahn spielen; im Miteinander-Rad nur für zwei Kinder am selben Ort).
// Töne (bahnhof:…): train_horn train_roll train_brake door_chime announce_chime whistle ticket_print ticket_punch
// clock_gong signal_click cow_moo cart_roll pigeon_coo. Partikel: karte, pfiff.
// Systeme: gef (aufgeregt, verspielt, stolz), geld (Fahrkarte), ring. Elternmenü: Fahrkarte (Ausflüge: Kern-Schalter).
// Dateien: 00-pack (Logik, Fahrplan, Einsteigen, Aktionen, Töne, Symbole, Spielstand, api), 10-ort (Ort, Kulisse,
// Nachtlichter), 20-dinge (Dinge, Hand-Dinge, Posen, Mütze, Aufstellung), 30-reise (Zugfahrt, Kamera am Ziel),
// 40-tafel (Zieltafel, Ablage-Hinweis beim Tragen).
// Bietet: Ereignisse bahnhof:einfahrt {S, o}, bahnhof:abfahrt {S, o, ziel, ids, tiere}, bahnhof:angekommen {S, c, ziel};
//   api: ORT, T, TAFEL, ziele, ziel, zielJetzt, zielSetzen, zielWeiter, zug, zugRufen, einsteigen(S, c, {vomKind, zug}),
//   tierEinsteigen(S, pet, {zug}), abfahren, fahrkartePreis, karteGeben, reiseZeigen(S, {ziel, ids}),
//   zielTafel(S, {zug, fahrer, tier, beiWahl}), zeichneZug, ortsBild, daten.
// Nutzt: PS.Loc, PS.Sim (Cmd.travel travelGroup walkTo busy give take puff sfx later say isVisible), PS.UI (panel,
//   pushMode, popMode, mode, showLocation), PS.Cal, PS.Env, PS.Wallet, PS.Feelings, PS.Life, PS.Settings;
//   Ereignisse locationEnter (mit via), itemUsed, petDropped, dayStart, nightStart.
// Optional (nur Dienste bzw. PS.Loc): geld gefuehle miteinander wetter strand grosseltern zoo bauernhof stadt.
// Kern-Wünsche: Portal mit pick als Rückfrage ans Pack (heute: use + receive); Ziel-Auswahl der Bildtafel bei
//   ausgewählter Figur. „Im Zug“ = Reise-Phase nach 'walk' (c.travel.phase, core-v2).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'bahnhof', ORT = 'bahnhof';
  const N = (k) => ID + ':' + k;

  // Namen
  const T = {
    zug: N('zug'), automat: N('automat'), schaffner: N('schaffner'), bank: N('bank'), uhr: N('uhr'),
    signal: N('signal'), anzeiger: N('anzeiger'), laterne: N('laterne'), wagen: N('gepaeckwagen'), ausgang: N('ausgang'),
  };
  const I = { karte: N('fahrkarte'), kelle: N('kelle') };
  const POSE = {
    einsteigen: N('einsteigen'), winken: N('zuwinken'), sitzen: N('sitzen'), automat: N('tippen'),
    plaudern: N('plaudern'), pfeifen: N('pfeifen'), karte: N('karte_zeigen'), koffer: N('kofferritt'),
    tschu: N('lokspiel'),
  };
  const SND = {
    horn: N('train_horn'), roll: N('train_roll'), bremse: N('train_brake'), tuer: N('door_chime'),
    gong: N('announce_chime'), pfiff: N('whistle'), druck: N('ticket_print'), knips: N('ticket_punch'),
    uhr: N('clock_gong'), signal: N('signal_click'), muh: N('cow_moo'), koffer: N('cart_roll'), taube: N('pigeon_coo'),
  };
  const PT = { karte: N('karte'), pfiff: N('pfiff') };
  const AK = { hin: N('hinfahren'), mit: N('mitfahren'), winken: N('winken'), tschu: N('tschutschu'), warten: N('warten') };
  const TAFEL = N('ziele');      // Bildtafel der Ziele (40-tafel)
  const IC = { ort: N('ort'), zug: N('zug'), tschu: N('tschutschu') };

  // Fahrplan des Zuges (Phasen in o.state.phase)
  const WEG = 0, EIN = 1, HALT = 2, AB = 3;
  const ZUG_W = 150, ZUG_H = 34;
  const RUF_ZEIT = 1.5;          // so lange nach dem Rufen, bis der Zug einfährt
  const HALT_MAX = 45;           // länger wartet der Zug nie auf Nachzügler
  const TAFEL_MAX = 60;          // so lange (über HALT_MAX hinaus) wartet er höchstens, solange die Zieltafel offen ist
  const TUER_ABSTAND = 14;       // Wartende stehen so weit neben der Tür (dort fällt die nächste Figur hin)

  // Zahlen für den Integrator (99-abstimmung). reise: Reisezeit ab der Abfahrt (höchstens fahrt − 0,5: wer mit dem
  // Kind fährt, ist am Ende der Zugfahrt schon da); rufDauer: Einfahrt eines gerufenen Zuges.
  const TUNE = {
    takt: 45, halt: 22, einDauer: 5, rufDauer: 3, abDauer: 5, reise: 7.5, abzug: 6, preis: 1, fahrt: 8,
    ausflugScore: 16, mitfahrScore: 34, winkScore: 28, tschuScore: 22,
  };

  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const KLEIN = { baby: 1, kleinkind: 1, kind: 1 };
  const KIND = { kleinkind: 1, kind: 1, teen: 1 };   // wer Eisenbahn spielt (stages von tschutschu)
  const GROSS = { erwachsen: 1, senior: 1, teen: 1 };
  // Bevorzugte Reihenfolge der Ziele (soweit vorhanden); alle anderen Hauptorte danach
  const VORZUG = ['zuhause', 'strand', 'grosseltern:omahaus', 'zoo', 'bauernhof', 'stadt', 'ausflug', 'spielplatz', 'wald', 'jahrmarkt', 'nachbarn', 'kita'];

  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const later = (S, delay, name, opts) => PS.Sim.later(S, delay, name, opts);
  const locOf = (e) => (e && e.loc) || PS.Loc.home;
  const stufe = (c) => PS.Life.stage(c);
  const sichtbar = (S, loc) => PS.Sim.isVisible(S, loc);
  const findObj = (S, id) => PS.Sim.findObj(S, id);
  const findChar = (S, id) => PS.Sim.findChar(S, id);
  const findPet = (S, id) => (PS.Pets && PS.Pets.find ? PS.Pets.find(S, id) || null : null);
  /** Figur oder Tier zu einer id (Fahrgäste in o.state._mit) */
  const einer = (S, id) => findChar(S, id) || findPet(S, id);
  const tafelOffen = () => !!(PS.UI && PS.UI.panel && PS.UI.panel.isOpen(TAFEL));
  function puff(S, loc, kind, x, y, n, opts) {
    if (sichtbar(S, loc)) PS.Sim.puff(S, loc, kind, x, y, n, opts);
  }

  // ---------------------------------------------------------------------------
  // Pack-Daten (S.ext.bahnhof). sanitize ist auch der Initialisierer.
  const ORT_ID = /^[a-z][a-z0-9:-]{0,40}$/;
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const int = (v) => (typeof v === 'number' && isFinite(v) ? U.clamp(Math.floor(v), 0, 1e6) : 0);
    return {
      ziel: typeof d.ziel === 'string' && ORT_ID.test(d.ziel) ? d.ziel : '',
      wahl: d.wahl === true,
      fahrten: int(d.fahrten), karten: int(d.karten), ankuenfte: int(d.ankuenfte),
    };
  }
  function daten(S) { return S.ext[ID] || (S.ext[ID] = sanitize(undefined)); }

  // ---------------------------------------------------------------------------
  // Ziele: Hauptorte (keine Unterräume) außer dem Bahnhof, zu Hause zuerst
  function ziele(S) {
    const da = PS.Loc.list({ groups: true });
    const i = da.indexOf(ORT);
    if (i >= 0) da.splice(i, 1);
    const out = [];
    for (const id of VORZUG) if (da.indexOf(id) >= 0) out.push(id);
    for (const id of da) if (out.indexOf(id) < 0) out.push(id);
    return out;
  }
  // Ist id gerade ein Ziel (Hauptort außer dem Bahnhof)? Wie ziele(S).indexOf(id) >= 0, aber ohne Liste.
  const istZiel = (id) => !!id && id !== ORT && !!PS.Loc.get(id) && PS.Loc.isMain(id);
  /**
   * Ziel des nächsten bzw. stehenden Zuges, ohne etwas zu ändern (auch fürs Zeichnen): das gespeicherte, solange
   * es den Ort gibt; ist sein Pack gerade aus, das Ersatzziel (zu Hause zuerst). Immer ein vorhandener Ort, sonst ''.
   */
  function zielJetzt(S) {
    const d = S.ext && S.ext[ID];
    if (d && istZiel(d.ziel)) return d.ziel;
    const list = ziele(S);
    return list.length ? list[0] : '';
  }
  /** Wie zielJetzt; legt beim ersten Mal das Ziel fest. Ein gespeichertes Ziel, dessen Pack aus ist, bleibt stehen. */
  function ziel(S) {
    const d = daten(S);
    if (!d.ziel || !ORT_ID.test(d.ziel)) d.ziel = zielJetzt(S);
    return zielJetzt(S);
  }
  function zielSetzen(S, id, vomKind) {
    const list = ziele(S);
    if (list.indexOf(id) < 0) return false;
    const d = daten(S);
    d.ziel = id;
    if (vomKind) d.wahl = true;
    return true;
  }
  function zielWeiter(S, vomKind) {
    const list = ziele(S);
    if (!list.length) return '';
    const i = list.indexOf(ziel(S));
    const id = list[(i + 1) % list.length];
    zielSetzen(S, id, vomKind);
    return id;
  }

  // ---------------------------------------------------------------------------
  // Der Zug
  function zugIn(S, loc) {
    const l = S.objects;
    for (let i = 0; i < l.length; i++) {
      const o = l[i];
      if (o.type === T.zug && !o.held && locOf(o) === loc) return o;
    }
    return null;
  }
  const tuerX = (o) => o.x + (ZUG_W >> 1);

  // Signale am selben Ort auf Grün/Rot stellen (nur bei Phasenwechseln)
  function signale(S, o, gruen) {
    const l = S.objects, loc = locOf(o);
    for (let i = 0; i < l.length; i++) if (l[i].type === T.signal && locOf(l[i]) === loc) l[i].state.on = !!gruen;
  }
  // Der Schaffner hebt die Kelle und pfeift
  function schaffnerPfeift(S, loc) {
    let da = false;
    const l = S.objects;
    for (let i = 0; i < l.length; i++) {
      const o = l[i];
      if (o.type !== T.schaffner || o.held || locOf(o) !== loc) continue;
      o.state.open = 1.6;
      if (!da) {
        da = true;
        const L = PS.Loc.of(o);
        puff(S, loc, PT.pfiff, o.x + 7, L.floorY(o.level) - 21, 3, { vx: 14, vy: -6, spread: 2, life: 0.8 });
      }
    }
    sfx(SND.pfiff, { at: loc });
    return da;
  }

  /** Zug rufen: Steht keiner da, fährt er gleich ein (Signal grün). @returns {boolean} */
  function zugRufen(S, o) {
    o = o || zugIn(S, ORT);
    if (!o) return false;
    const s = o.state;
    if ((s.phase | 0) !== WEG) return false;
    if (!s.ruf) {
      s.ruf = true;
      signale(S, o, true);
      sfx(SND.signal, { at: o });
      later(S, 0.3, SND.gong, { at: o });
    }
    return true;
  }

  /** Dauer der Einfahrt dieses Zuges (gerufen kürzer, zug-6) */
  const einDauer = (s) => (s.einD > 0 ? s.einD : TUNE.einDauer);
  /** Reisezeit ab der Abfahrt: höchstens Zugfahrt − 0,5 s, damit Fahrgäste am Ende des Zwischenspiels da sind */
  const reiseDauer = () => Math.max(1, Math.min(+TUNE.reise || 7.5, U.clamp(+TUNE.fahrt || 8, 4, 20) - 0.5));

  function einfahren(S, o) {
    const s = o.state;
    s.einD = s.ruf ? Math.max(1, Math.min(TUNE.einDauer, +TUNE.rufDauer || 3)) : TUNE.einDauer;
    s.phase = EIN; s.pt = 0; s.ruf = false; s.tuer = 0; s.abIn = -1; s._ziel = '';
    s.nr = ((s.nr | 0) + 1) % 1000;
    s._mit = []; s._kind = false;
    ziel(S);
    signale(S, o, true);
    sfx(SND.gong, { at: o });
    later(S, 1.2, SND.horn, { at: o, volume: 0.8 });
    later(S, 1.6, SND.roll, { at: o, volume: 0.7 });
    later(S, 3.2, SND.roll, { at: o, volume: 0.5, pitch: 0.92 });
    PS.emit(N('einfahrt'), { S, o });
  }
  function halten(S, o) {
    const s = o.state;
    s.phase = HALT; s.pt = 0; s.abIn = -1;
    if (!Array.isArray(s._mit)) s._mit = [];
    signale(S, o, false);
    sfx(SND.bremse, { at: o });
    later(S, 0.5, SND.tuer, { at: o });
  }
  // zug-1: wer drin sitzt, fährt zum Ziel bei der Abfahrt (passt es dort nicht, bleibt das alte); Reiseuhr ab jetzt
  function mitZiel(S, e, wohin) {
    const tr = e.travel;
    if (wohin && tr.to !== wohin && PS.Loc.canEnter(S, e, wohin)) {
      tr.to = wohin;
      tr.next = wohin;
      if (e._bahnhof) e._bahnhof.reist = wohin;
    }
    if (tr.phase === 'away') { tr.t = 0; tr.dur = reiseDauer(); }
  }
  // zug-10 Rückfahrkarte: nach einer Fahrt des Kindes „nach Hause“, bis es neu wählt; nach der Heimfahrt wieder reihum
  function rueckfahrt(S, wohin) {
    const d = daten(S), heim = PS.Loc.home;
    if (wohin !== heim && istZiel(heim)) { d.ziel = heim; d.wahl = true; } else d.wahl = false;
  }

  /** Türen zu, Schaffner pfeift, der Zug fährt ab (mit allen, die eingestiegen sind). */
  function abfahren(S, o) {
    o = o || zugIn(S, ORT);
    if (!o) return false;
    const s = o.state;
    if ((s.phase | 0) !== HALT) return false;
    s.phase = AB; s.pt = 0; s.abIn = -1;
    const d = daten(S);
    const wohin = ziel(S);
    s._ziel = wohin;                   // Zugschild beim Wegfahren (das gespeicherte Ziel kann gleich wechseln)
    const ids = [], tiere = [];
    const mit = Array.isArray(s._mit) ? s._mit : [];
    for (const id of mit) {
      const c = findChar(S, id), e = c || findPet(S, id);
      if (!e || e.mode !== 'travel' || !e.travel || e.travel.via !== o.id) continue;
      mitZiel(S, e, wohin);
      (c ? ids : tiere).push(id);
    }
    const alle = ids.length + tiere.length;
    if (alle) d.fahrten = Math.min(1e6, d.fahrten + 1);
    signale(S, o, true);
    schaffnerPfeift(S, locOf(o));
    later(S, 0.6, SND.tuer, { at: o, pitch: 0.9 });
    later(S, 1.3, SND.horn, { at: o, volume: 0.8 });
    later(S, 1.6, SND.roll, { at: o, volume: 0.6 });
    if (alle && s._kind && API.reiseZeigen) API.reiseZeigen(S, { ziel: wohin, ids: ids.concat(tiere), nr: s.nr | 0 });
    if (tafelOffen() && locOf(o) === ORT) PS.UI.panel.close();   // der Zug ist weg: die Tafel geht zu
    if (alle && s._kind) rueckfahrt(S, wohin);
    else if (s._kind) d.wahl = false;
    PS.emit(N('abfahrt'), { S, o, ziel: wohin, ids, tiere });
    if (!d.wahl && !s._kind) zielWeiter(S, false);
    return true;
  }
  function wegfahren(S, o) {
    const s = o.state;
    s.phase = WEG; s.pt = 0; s.tuer = 0; s.abIn = -1; s.ruf = false;
    s._mit = []; s._kind = false;
    signale(S, o, false);
  }

  // Ist die Figur schon im Wagen? (Reise mit dem Zug, Phase nach 'walk': wartet auf die Gruppe oder ist unterwegs)
  const imZug = (c, o) => !!(c && c.mode === 'travel' && c.travel && c.travel.via === o.id && c.travel.phase !== 'walk');
  // Sind alle, die einsteigen, schon im Wagen?
  function alleDrin(S, o) {
    const mit = o.state._mit;
    if (!Array.isArray(mit)) return true;
    for (let i = 0; i < mit.length; i++) {
      const c = einer(S, mit[i]);
      if (c && c.mode === 'travel' && c.travel && c.travel.via === o.id && c.travel.phase === 'walk') return false;
    }
    return true;
  }
  // Will noch jemand einsteigen (Merker gesetzt, noch nicht drin)? Figuren und Tiere
  function wartende(S, o) {
    for (let k = 0; k < 2; k++) {
      const l = k ? (PS.Pets ? PS.Pets.list(S) : []) : S.chars;
      for (let i = 0; i < l.length; i++) {
        const x = l[i]._bahnhof;
        if (x && x.einsteigen === o.id && S.time - x.seit < 30) return true;
      }
    }
    return false;
  }
  // zug-3: wer im Wagen sitzt (Reise-Phase away), dessen Reiseuhr steht, solange der Zug hält
  function fahrgaesteHalten(S, o) {
    const mit = o.state._mit;
    if (!Array.isArray(mit)) return;
    for (let i = 0; i < mit.length; i++) {
      const e = einer(S, mit[i]);
      const tr = e && e.mode === 'travel' ? e.travel : null;
      if (tr && tr.via === o.id && tr.phase === 'away') tr.t = 0;
    }
  }

  /** Fahrplan eines Zuges (type.tick, je Teilschritt; ohne Allokation außer bei Phasenwechseln). */
  function zugTick(S, o, dt) {
    if (!(dt > 0) || o.held) return;
    const s = o.state;
    s.pt = (s.pt || 0) + dt;
    const ph = s.phase | 0;
    if (ph === WEG) {
      if (s.pt >= (s.ruf ? RUF_ZEIT : TUNE.takt)) einfahren(S, o);
    } else if (ph === EIN) {
      if (s.pt >= einDauer(s)) halten(S, o);
    } else if (ph === HALT) {
      if (s.tuer < 1) s.tuer = Math.min(1, (s.tuer || 0) + dt * 2);
      fahrgaesteHalten(S, o);
      // Zieltafel offen: der Zug wartet, bis das Kind gewählt oder sie zugemacht hat (zug-2)
      if (tafelOffen() && locOf(o) === ORT && s.pt < HALT_MAX + TAFEL_MAX) {
        if (s.abIn > 0 && s.abIn < 3) s.abIn = 3;   // danach bleibt Zeit für weitere Fahrgäste
        return;
      }
      if (s.abIn > 0) {
        s.abIn -= dt;
        if (s.abIn <= 0) {
          if (alleDrin(S, o) || s.pt > HALT_MAX) abfahren(S, o);
          else s.abIn = 0.5;
        }
      } else if (s.pt >= TUNE.halt && (s.pt > HALT_MAX || !wartende(S, o))) {
        abfahren(S, o);
      }
    } else {
      if (s.tuer > 0) s.tuer = Math.max(0, s.tuer - dt * 2);
      if (s.pt >= TUNE.abDauer) wegfahren(S, o);
    }
  }

  // ---------------------------------------------------------------------------
  // Einsteigen
  function merker(c) {
    return c._bahnhof || (c._bahnhof = { einsteigen: null, kind: false, seit: 0, reist: null });
  }
  // Freundlich, wenn es (noch) nicht klappt: winken, Funkeln, nie ein Fehlerton
  function winkt(S, c) {
    c.emote = { kind: 'wave', t: 0, dur: 1 };
    if (sichtbar(S, locOf(c))) {
      PS.Sim.say(c, 'happy', 1);
      PS.Sim.puff(S, locOf(c), 'sparkle', c.x, c.y - 20, 3, { spread: 5 });
    }
  }

  function mitNehmen(S, o, c, vomKind, wohin) {
    const s = o.state;
    if (!Array.isArray(s._mit)) s._mit = [];
    if (s._mit.indexOf(c.id) < 0) s._mit.push(c.id);
    if (vomKind) s._kind = true;
    s.abIn = s.abIn > 0 ? Math.max(s.abIn, 3) : TUNE.abzug;
    const x = merker(c);
    x.einsteigen = null;
    x.reist = wohin;
    if (c.item === I.karte) knipsen(S, c);
    PS.Feelings.cause(S, c, 'aufgeregt', { staerke: 2, quelle: ID });
    if (sichtbar(S, locOf(o))) {
      PS.Sim.say(c, 'excited', 2);
      PS.Sim.puff(S, locOf(o), 'sparkle', tuerX(o), PS.Loc.of(o).floorY(o.level) - 24, 4, { spread: 6 });
    }
  }

  /**
   * Figur steigt jetzt ein (Zug muss stehen): Reise mit dem Zug als via-Objekt.
   * @returns {boolean} eingestiegen
   */
  function einsteigenJetzt(S, c, o, vomKind) {
    const s = o.state;
    if ((s.phase | 0) !== HALT || locOf(c) !== locOf(o) || c.mode === 'travel') return false;
    const wohin = ziel(S);
    if (!wohin) return false;
    const ok = PS.Sim.Cmd.travel(S, c, wohin, { via: o.id, dur: TUNE.reise, fromUser: !!vomKind });
    if (!ok) { winkt(S, c); return false; }
    mitNehmen(S, o, c, vomKind, wohin);
    return true;
  }

  /**
   * Figur will mitfahren. Steht der Zug, steigt sie (beim nächsten Tick) ein; sonst wird er gerufen und sie
   * steigt ein, sobald er hält. opts: { vomKind, zug }.
   * @returns {boolean} angenommen
   */
  function einsteigen(S, c, opts) {
    opts = opts || {};
    if (!c || !c.needs || stufe(c) === 'baby') return false;
    const o = opts.zug ? findObj(S, opts.zug) : zugIn(S, locOf(c));
    if (!o || locOf(o) !== locOf(c)) return false;
    const x = merker(c);
    x.einsteigen = o.id;
    x.kind = !!opts.vomKind;
    x.seit = S.time;
    if ((o.state.phase | 0) === WEG) zugRufen(S, o);
    if (sichtbar(S, locOf(c))) PS.Sim.say(c, 'excited', 2);
    return true;
  }

  // zug-6: auf den gerufenen Zug warten = neben der Tür winken (busy; die Autonomie unterbricht das nicht)
  const wartet = (c) => (c.mode === 'busy' && !!c.busy && c.busy.action === AK.warten) ||
    (c.mode === 'walk' && !!c.goal && c.goal.action === AK.warten);
  function warten(S, c, o) {
    c.dir = tuerX(o) >= c.x ? 1 : -1;
    return PS.Sim.busy(S, c, { dur: HALT_MAX, pose: POSE.winken, action: AK.warten, data: { zug: o.id } });
  }
  // neben die Tür, nicht wohin die nächste Figur fällt (zug-5); mehrere abwechselnd links und rechts
  function zurTuer(S, c, o) {
    let n = 0;
    for (const x of S.chars) if (x !== c && x._bahnhof && x._bahnhof.einsteigen === o.id && wartet(x)) n++;
    const tx = tuerX(o);
    const seite = (c.x <= tx ? -1 : 1) * (n % 2 ? -1 : 1);
    const wx = PS.Loc.of(o).clampX(o.level, tx + seite * (TUER_ABSTAND + (n >> 1) * 9));
    if (c.level === o.level && Math.abs(c.x - wx) < 2) return warten(S, c, o);
    const fromUser = !!(c._bahnhof && c._bahnhof.kind);
    return PS.Sim.walkTo(S, c, { loc: locOf(o), level: o.level, x: wx }, { action: AK.warten, zug: o.id, fromUser });
  }

  // Merker abarbeiten (1× je Spielsekunde): wer vor einem stehenden Zug wartet, steigt ein; steht keiner da, wird er
  // gerufen und man wartet neben der Tür
  function einsteigenAbarbeiten(S) {
    const l = S.chars;
    for (let i = 0; i < l.length; i++) {
      const c = l[i], x = c._bahnhof;
      if (!x || !x.einsteigen) continue;
      const o = findObj(S, x.einsteigen);
      const w = wartet(c);
      if (!o || locOf(o) !== locOf(c) || c.mode === 'held' || c.mode === 'travel' || S.time - x.seit > 60) {
        x.einsteigen = null;
        if (w) PS.Sim.cancel(S, c);
        continue;
      }
      const ph = o.state.phase | 0;
      if (ph === WEG) zugRufen(S, o);
      if (ph !== HALT) {
        if (c.mode === 'idle') zurTuer(S, c, o);
        continue;
      }
      if (w) PS.Sim.cancel(S, c);
      if (c.mode !== 'idle') continue;
      x.einsteigen = null;
      einsteigenJetzt(S, c, o, x.kind);
    }
    tiereAbarbeiten(S);
  }

  // ---------------------------------------------------------------------------
  // zug-7: Tiere steigen ein bzw. werden vorgemerkt wie Figuren (Fahrgäste in s._mit)
  function tierVormerken(S, pet, o) {
    pet._bahnhof = { einsteigen: o.id, kind: true, seit: S.time, reist: null };
    if ((o.state.phase | 0) === WEG) zugRufen(S, o);
    return true;
  }
  /**
   * Tier steigt jetzt ein (Zug muss stehen; auch direkt aus der Hand des Kindes).
   * @returns {boolean} eingestiegen
   */
  function tierEinsteigen(S, pet, opts) {
    const o = opts && opts.zug ? findObj(S, opts.zug) : zugIn(S, locOf(pet));
    if (!o || !pet) return false;
    const s = o.state;
    if ((s.phase | 0) !== HALT || locOf(pet) !== locOf(o) || pet.mode === 'travel' || pet.mode === 'carried') return false;
    const wohin = ziel(S);
    if (!wohin || !PS.Sim.Cmd.travel(S, pet, wohin, { via: o.id, dur: TUNE.reise, fromUser: true })) return false;
    if (!Array.isArray(s._mit)) s._mit = [];
    if (s._mit.indexOf(pet.id) < 0) s._mit.push(pet.id);
    s._kind = true;
    s.abIn = s.abIn > 0 ? Math.max(s.abIn, 3) : TUNE.abzug;
    if (pet._bahnhof) pet._bahnhof.einsteigen = null;
    sfx(SND.tuer, { at: o, pitch: 1.1 });
    return true;
  }
  function tiereAbarbeiten(S) {
    const l = PS.Pets ? PS.Pets.list(S) : [];
    for (let i = 0; i < l.length; i++) {
      const p = l[i], x = p._bahnhof;
      if (!x || !x.einsteigen) continue;
      const o = findObj(S, x.einsteigen);
      if (!o || locOf(o) !== locOf(p) || p.mode === 'held' || p.mode === 'travel' || p.mode === 'carried' || S.time - x.seit > 60) {
        x.einsteigen = null;
        continue;
      }
      const ph = o.state.phase | 0;
      if (ph === WEG) zugRufen(S, o);
      if (ph !== HALT || p.mode === 'fall') continue;
      tierEinsteigen(S, p, { zug: o.id });
    }
  }
  // Zug, zu dem b gerade will oder in den b gerade einsteigt (geht noch zur Tür); sonst null
  function zugVon(S, b) {
    if (!b) return null;
    const x = b._bahnhof;
    let o = x && x.einsteigen ? findObj(S, x.einsteigen) : null;
    if (!o && b.mode === 'travel' && b.travel && b.travel.via) o = findObj(S, b.travel.via);
    return o && o.type === T.zug && !o.held && locOf(o) === locOf(b) ? o : null;
  }

  // ---------------------------------------------------------------------------
  // Fahrkarte und Kelle
  /** Eigenes Hand-Ding geben; ein anderes eigenes Ding in der Hand wird dafür getauscht (Fremdes bleibt). */
  function handGeben(S, c, item) {
    if (c.item === item) return true;
    if (c.item === I.karte || c.item === I.kelle) PS.Sim.take(S, c);
    return PS.Sim.give(S, c, item, {}) === true;
  }
  /** Preis der Fahrkarte in Münzen (0 mit Geld „aus“ oder Elternschalter „gratis“). */
  function fahrkartePreis(S) {
    if (!PS.Wallet.enabled(S) || PS.Settings.get(ID, 'fahrkarte') === 'gratis') return 0;
    return Math.max(0, Math.round(TUNE.preis));
  }
  /**
   * Fahrkarte für eine Figur. Kostet sanft 1 Münze; reicht es nicht, schenkt sie der Automat.
   * @returns {{inHand: boolean, bezahlt: boolean, geschenkt: boolean}}
   */
  function karteGeben(S, c, o) {
    const d = daten(S);
    d.karten = Math.min(1e6, d.karten + 1);
    const preis = fahrkartePreis(S);
    let bezahlt = false;
    if (preis > 0 && PS.Wallet.canPay(S, preis)) bezahlt = PS.Wallet.pay(S, preis, { why: I.karte }) === true;
    const geschenkt = preis > 0 && !bezahlt;
    const inHand = handGeben(S, c, I.karte);
    const loc = locOf(c);
    if (sichtbar(S, loc)) {
      if (o) {
        const r = PS.Loc.of(o).objRect(o);
        PS.Sim.puff(S, loc, PT.karte, r.x + 8, r.y + 16, 1, { vx: -10, vy: -30, g: 140, life: 1, floor: r.y + r.h - 1 });
      }
      PS.Sim.puff(S, loc, 'sparkle', c.x, c.y - 18, 5, { spread: 5 });
      if (geschenkt) PS.Sim.puff(S, loc, 'heart', c.x, c.y - 22, 2, { vy: -14 });
      sfx('pop', { pitch: 1.15 });
    }
    PS.Feelings.cause(S, c, 'stolz', { staerke: 1, quelle: ID });
    return { inHand, bezahlt, geschenkt };
  }
  // Der Schaffner knipst die Fahrkarte (sie bleibt als Andenken in der Hand)
  function knipsen(S, c) {
    if (!sichtbar(S, locOf(c))) return;
    sfx(SND.knips, { at: c });
    PS.Sim.puff(S, locOf(c), 'sparkle', c.x + 3, c.y - 12, 3, { spread: 3, color: C.yellow });
  }
  // Mit der Kelle pfeifen: steht ein Zug, fährt er gleich ab; sonst kommt einer
  function kellePfeift(S, c) {
    const o = zugIn(S, locOf(c));
    PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
    if (!o) return false;
    const ph = o.state.phase | 0;
    if (ph === WEG) return zugRufen(S, o);
    if (ph === HALT) { o.state.abIn = o.state.abIn > 0 ? Math.min(o.state.abIn, 1.2) : 1.2; return true; }
    return false;
  }

  // ---------------------------------------------------------------------------
  // Ausflug: wer fährt mit? Kinder nur mit Erwachsenen; niemand Kleines bleibt ohne Erwachsenen zurück.
  function gruppe(S, c) {
    const wo = locOf(c), st = stufe(c);
    if (st === 'baby') return null;
    const frei = (x) => x !== c && locOf(x) === wo && x.mode === 'idle' && !(x.cmdT < 8);
    const ids = [c.id];
    const hier = [];
    for (const x of S.chars) if (x !== c && locOf(x) === wo) hier.push(x);
    if (KLEIN[st]) {
      let gross = null;
      for (const x of hier) if (GROSS[stufe(x)] && stufe(x) !== 'teen' && frei(x)) { gross = x; break; }
      if (!gross) return null;
      ids.push(gross.id);
    } else {
      for (const x of hier) {
        if (ids.length >= 3) break;
        if ((stufe(x) === 'kind' || stufe(x) === 'kleinkind') && frei(x)) ids.push(x.id);
      }
    }
    let grossBleibt = false, kleinBleibt = false;
    for (const x of hier) {
      if (ids.indexOf(x.id) >= 0) continue;
      if (GROSS[stufe(x)] && stufe(x) !== 'teen') grossBleibt = true;
      else if (KLEIN[stufe(x)]) kleinBleibt = true;
    }
    if (kleinBleibt && !grossBleibt) return null;
    return ids;
  }

  // Mitfahren am Bahnhof: die Figur und bis zu drei freie Kinder. null, wenn danach jemand Kleines ohne Erwachsenen am
  // Bahnhof bliebe (kein Kind allein; nicht, wenn das Kind es so will: egal).
  function mitfahrer(S, c, egal) {
    const ids = [c.id];
    let grossBleibt = false, kleinBleibt = false;
    for (const x of S.chars) {
      if (x === c || locOf(x) !== ORT || x.mode === 'travel' || x.mode === 'carried') continue;
      const st = stufe(x);
      if (ids.length < 4 && x.mode === 'idle' && KLEIN[st] && st !== 'baby') ids.push(x.id);
      else if (KLEIN[st]) kleinBleibt = true;
      else if (GROSS[st] && st !== 'teen') grossBleibt = true;
    }
    return kleinBleibt && !grossBleibt && !egal ? null : ids;
  }

  function lampen(S, an) { for (const o of S.objects) if (o.type === T.laterne) o.state.on = an; }

  // ---------------------------------------------------------------------------
  // Aktionen. Von selbst verreisen: die Regel setzt der Kern bei jeder Reise durch (Schalter kern.ausfluege, kein Kind
  // allein, Ausflugs-Takt; Entscheidung 15). hinfahren und mitfahren fragen sie nur vorab ab (PS.Loc.excursionOk),
  // damit niemand umsonst losläuft.
  const actions = {
    // Von selbst zum Bahnhof (Elternschalter), tagsüber, nicht bei Regen
    [AK.hin]: {
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 1200,
      plan(S, c, ctx) {
        if (locOf(c) === ORT) return null;
        if (ctx.phase !== 'tag' || PS.Env.weather(S) === 'regen') return null;
        if (c.needs.fun > 70 || c.needs.hunger < 35 || c.needs.energy < 35) return null;
        const ids = gruppe(S, c);
        if (!ids || !PS.Loc.excursionOk(S, ids.map((id) => findChar(S, id)), ORT)) return null;
        return { score: TUNE.ausflugScore + (70 - c.needs.fun) * 0.25, target: ids };
      },
      run(S, c, plan) {
        const ids = Array.isArray(plan.target) && plan.target.length ? plan.target : [c.id];
        const opts = { fromUser: !!plan.fromUser };
        const ok = ids.length > 1 ? PS.Sim.travelGroup(S, ids, ORT, opts) : PS.Sim.Cmd.travel(S, c, ORT, opts);
        if (ok) PS.Sim.say(c, 'excited', 2);
        return !!ok;
      },
    },
    // Am Bahnhof: Erwachsene steigen ein und nehmen Kinder mit, die gerade frei sind
    [AK.mit]: {
      band: 'wunsch', stages: ['teen', 'erwachsen', 'senior'], cooldown: 300,
      plan(S, c, ctx) {
        if (locOf(c) !== ORT || ctx.phase === 'nacht') return null;
        const o = zugIn(S, ORT);
        const wohin = o ? ziel(S) : '';
        const mit = wohin && (o.state.phase | 0) !== AB ? mitfahrer(S, c) : null;   // Kinder fahren mit (Kern-Regel B5)
        if (!mit || !PS.Loc.excursionOk(S, mit.map((id) => findChar(S, id)), wohin)) return null;
        return { score: TUNE.mitfahrScore + ((o.state.phase | 0) === HALT ? 10 : 0), target: o.id };
      },
      run(S, c, plan) {
        const o = findObj(S, plan.target);
        const vomKind = !!plan.fromUser;
        const ids = o ? mitfahrer(S, c, vomKind) : null;
        if (!ids) return false;
        if ((o.state.phase | 0) === HALT) {
          const wohin = ziel(S);
          const ok = ids.length > 1
            ? PS.Sim.travelGroup(S, ids, wohin, { via: o.id, dur: TUNE.reise, fromUser: vomKind })
            : PS.Sim.Cmd.travel(S, c, wohin, { via: o.id, dur: TUNE.reise, fromUser: vomKind });
          if (!ok) return false;
          for (const id of ids) { const x = findChar(S, id); if (x) mitNehmen(S, o, x, vomKind, wohin); }
          return true;
        }
        let ok = false;
        for (const id of ids) { const x = findChar(S, id); if (x && einsteigen(S, x, { zug: o.id, vomKind })) ok = true; }
        return ok;
      },
    },
    // Auf den gerufenen Zug warten (zug-6): nur aus dem Einsteigen (zurTuer), nie von selbst
    [AK.warten]: {
      band: 'wunsch', stages: ALLE, cooldown: 0,
      plan() { return null; },
      run() { return false; },
      arrive(S, c, goal) {
        const o = goal && goal.zug ? findObj(S, goal.zug) : null;
        if (o && c._bahnhof && c._bahnhof.einsteigen === o.id) warten(S, c, o);
      },
    },
    // Dem Zug zuwinken, wenn er kommt oder fährt
    [AK.winken]: {
      band: 'wunsch', stages: ALLE, cooldown: 40,
      plan(S, c) {
        if (locOf(c) !== ORT || c.needs.fun > 92) return null;
        const o = zugIn(S, ORT);
        if (!o) return null;
        const ph = o.state.phase | 0;
        if (!(ph === EIN || ph === AB || (ph === HALT && o.state.pt < 3))) return null;
        return { score: TUNE.winkScore + (KLEIN[stufe(c)] ? 8 : 0), target: o.id };
      },
      run(S, c, plan) {
        const o = findObj(S, plan.target);
        if (o) c.dir = tuerX(o) >= c.x ? 1 : -1;
        return !!PS.Sim.busy(S, c, { dur: 2.4, pose: POSE.winken, action: AK.winken, data: { zug: plan.target } });
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        c.needs.fun = Math.min(100, c.needs.fun + 6);
        PS.Feelings.cause(S, c, 'verspielt', { staerke: 1, quelle: ID });
        const o = data && data.zug ? findObj(S, data.zug) : null;
        if (sichtbar(S, locOf(c))) {
          PS.Sim.puff(S, locOf(c), 'heart', c.x, c.y - 26, 1, { vy: -14 });
          if (o && S.time - (o.state._hup || -9) > 3) { o.state._hup = S.time; sfx(SND.horn, { at: o, volume: 0.5, pitch: 1.05 }); }
        }
      },
    },
    // Eisenbahn spielen: eine Figur fährt vorne, die andere hält sich fest und fährt hinterher
    [AK.tschu]: {
      band: 'wunsch', stages: ['kleinkind', 'kind', 'teen'], cooldown: 300,
      ring: {
        icon: IC.tschu, on: 'char', minHerzen: 0,
        when(S, a, b) { return !!b && b !== a && KIND[stufe(a)] && KIND[stufe(b)] && locOf(a) === locOf(b); },
      },
      plan(S, c, ctx) {
        if (c.needs.fun > 85) return null;
        let b = null;
        for (const x of ctx.chars) {
          if (x === c || x.mode !== 'idle' || x.level !== c.level || (x.cmdT < 6)) continue;
          if (KIND[stufe(x)]) { b = x; break; }
        }
        if (!b) return null;
        return { score: locOf(c) === ORT ? TUNE.tschuScore + 8 : TUNE.tschuScore * 0.6, target: b.id };
      },
      run(S, c, plan) {
        const b = findChar(S, plan.target);
        if (!b || b === c || locOf(b) !== locOf(c)) return false;
        const L = PS.Loc.of(c);
        const lv = L.levels[c.level] || L.levels[0];
        const mitte = (lv.walk[0] + lv.walk[1]) / 2;
        const weg = c.x < mitte ? 1 : -1;
        const x = U.clamp(Math.round(c.x + weg * U.rand(70, 110)), lv.walk[0] + 12, lv.walk[1] - 12);
        const vomKind = !!plan.fromUser;
        const ok = PS.Sim.walkTo(S, c, { loc: locOf(c), level: c.level, x }, { action: AK.tschu, rolle: 'lok', partner: b.id, fromUser: vomKind });
        if (!ok) return false;
        PS.Sim.walkTo(S, b, { loc: locOf(b), level: b.level, x: x - weg * 10 }, { action: AK.tschu, rolle: 'wagen', partner: c.id, fromUser: vomKind });
        sfx(SND.horn, { at: c, pitch: 1.5, volume: 0.45 });
        PS.Sim.say(c, 'excited', 2);
        return true;
      },
      arrive(S, c, goal) {
        PS.Sim.busy(S, c, { dur: 1.8, pose: POSE.tschu, action: AK.tschu, data: { rolle: goal.rolle || 'lok', partner: goal.partner || null } });
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        c.needs.fun = Math.min(100, c.needs.fun + 12);
        PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });
        if (data && data.rolle === 'lok') {
          const b = data.partner ? findChar(S, data.partner) : null;
          if (b) PS.Life.bump(S, c, b, 2);
          if (sichtbar(S, locOf(c))) {
            PS.Sim.puff(S, locOf(c), 'steam', c.x + c.dir * 4, c.y - 24, 3, { vy: -16, spread: 3, life: 1.2 });
            PS.Sim.puff(S, locOf(c), 'heart', c.x, c.y - 28, 1, { vy: -14 });
            sfx('giggle', { at: c });
          }
        }
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Töne (Spitzen nach 03 §4.2: Umgebung/Glocken ≤ 0,15, Höhepunkt ≤ 0,20, Gerät/Hupe ≤ 0,30)
  const sounds = {
    // Freundliches Tuu-tüü, zwei weiche Dreiecktöne
    [SND.horn](A, c, d, t, p, v) {
      A.T(c, d, t, { w: 'triangle', f: 392 * p, a: 0.03, h: 0.16, r: 0.12, v: 0.3 * v, lp: 1800 });
      return A.T(c, d, t + 0.3, { w: 'triangle', f: 494 * p, a: 0.03, h: 0.2, r: 0.16, v: 0.28 * v, lp: 1800 });
    },
    // Ta-dam ta-dam über die Schienenstöße
    [SND.roll](A, c, d, t, p, v) {
      let e = t;
      const k = [0, 0.13, 0.46, 0.59];
      for (let i = 0; i < 4; i++) e = A.N(c, d, t + k[i], { ft: 'lowpass', f: 520 * p, q: 1.2, a: 0.004, r: 0.09, v: 0.5 * v });
      return e;
    },
    // Weiches Zischen der Bremse
    [SND.bremse](A, c, d, t, p, v) {
      return A.N(c, d, t, { ft: 'bandpass', fc: [[0, 2200 * p], [0.5, 1300 * p]], q: 1.4, a: 0.06, h: 0.25, r: 0.35, v: 0.32 * v });
    },
    // Tür-Gong: bim-bam, dazu ein leises Gleiten
    [SND.tuer](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 880 * p, a: 0.004, r: 0.28, v: 0.2 * v });
      A.N(c, d, t + 0.1, { ft: 'lowpass', f: 700 * p, a: 0.08, h: 0.1, r: 0.2, v: 0.12 * v });
      return A.T(c, d, t + 0.18, { f: 659 * p, a: 0.004, r: 0.36, v: 0.2 * v });
    },
    // Bahnhofs-Gong vor der Einfahrt: drei Glockentöne (C-Dur-Pentatonik G, E, C)
    [SND.gong](A, c, d, t, p, v) {
      const bell = (s, f) => {
        A.T(c, d, s, { f: f * 2, a: 0.004, r: 0.3, v: 0.05 * v });
        return A.T(c, d, s, { f, a: 0.005, r: 0.6, v: 0.2 * v });
      };
      bell(t, 784 * p);
      bell(t + 0.32, 659 * p);
      return bell(t + 0.64, 523 * p);
    },
    // Trillerpfeife, kurz und hell (unter 3 kHz)
    [SND.pfiff](A, c, d, t, p, v) {
      return A.T(c, d, t, { f: 2100 * p, a: 0.01, h: 0.32, r: 0.12, v: 0.16 * v, vib: [26, 160 * p], lp: 2900 });
    },
    // Drucker im Automaten: Rattern, dann ein Plopp
    [SND.druck](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'bandpass', f: 2400 * p, q: 2, a: 0.005, h: 0.25, r: 0.05, v: 0.3 * v, trem: [22, 0.8] });
      return A.T(c, d, t + 0.34, { f: 520 * p, f2: 860 * p, gl: 0.08, a: 0.004, r: 0.1, v: 0.3 * v });
    },
    // Knips: kurzer Klick und ein kleines Glöckchen
    [SND.knips](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'bandpass', f: 3000 * p, q: 3, a: 0.002, r: 0.03, v: 0.4 * v });
      return A.T(c, d, t + 0.05, { f: 1568 * p, a: 0.003, r: 0.25, v: 0.12 * v });
    },
    // Bahnhofsuhr: zwei weiche Glockentöne
    [SND.uhr](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 659 * p, a: 0.004, r: 0.7, v: 0.2 * v });
      return A.T(c, d, t + 0.4, { f: 523 * p, a: 0.004, r: 0.8, v: 0.2 * v });
    },
    // Signal: Klack, dann ein heller Ton
    [SND.signal](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'bandpass', f: 900 * p, q: 2, a: 0.003, r: 0.06, v: 0.45 * v });
      return A.T(c, d, t + 0.06, { f: 1047 * p, a: 0.004, r: 0.3, v: 0.16 * v });
    },
    // Kuh im Zwischenspiel: weiches Muuh
    [SND.muh](A, c, d, t, p, v) {
      return A.VO(c, d, t, { w: 'sawtooth', fc: [[0, 150 * p], [0.5, 130 * p], [0.75, 112 * p]], F: [[0, 380, 760], [0.75, 330, 700]],
        q: 4, a: 0.1, h: 0.4, r: 0.3, v: 0.5 * v, lp: 1100 });
    },
    // Gepäckwagen rollt: weiches Rumpeln
    [SND.koffer](A, c, d, t, p, v) {
      return A.N(c, d, t, { ft: 'lowpass', f: 320 * p, q: 1, a: 0.04, h: 0.25, r: 0.2, v: 0.55 * v, trem: [12, 0.6] });
    },
    // Taube: zweimal gurr
    [SND.taube](A, c, d, t, p, v) {
      const g = (s, f) => A.VO(c, d, s, { w: 'triangle', fc: [[0, f * p], [0.2, f * 0.85 * p]], F: [[0, 420, 900], [0.2, 380, 800]],
        q: 5, a: 0.03, h: 0.08, r: 0.12, v: 0.4 * v, lp: 1400 });
      g(t, 360);
      return g(t + 0.32, 330);
    },
  };

  const ambients = {
    [N('bahnhof')]: { day: [['bird', 2], [SND.taube, 1]], night: [['cricket', 1]], gap: [5, 14] },
  };

  // ---------------------------------------------------------------------------
  // Partikel (höchstens 3 Rechtecke) und Symbole (7×7). HD: Partikel als Bild p.<name> (Pivot = heutiges (x, y),
  // Halbpixel), Symbole icon.<name> (nimmt A.icon von selbst); ohne Bild wie bisher.
  const KARTE = C.white, KARTE_R = C.red, PFIFF = '#eaf6ff';
  const P_KARTE = 'p.' + PT.karte, P_PFIFF = 'p.' + PT.pfiff;
  function pBild(A, name, p) {
    const Sp = PS.Sprites;
    if (!Sp || !Sp.drawable(name)) return false;
    return Sp.draw(A.g(), name, Math.round(p.x * 2) / 2, Math.round(p.y * 2) / 2);
  }
  const particles = {
    [PT.karte](A, p, x, y) { if (!pBild(A, P_KARTE, p)) { A.R(x, y, 3, 2, KARTE); A.P(x + 1, y, KARTE_R); } },
    [PT.pfiff](A, p, x, y) { if (!pBild(A, P_PFIFF, p)) { A.R(x, y, 2, 1, PFIFF); A.P(x + 2, y - 1, PFIFF); } },
  };
  const icons = {
    // Ort: roter Zug auf dem Gleis
    [IC.ort]: {
      rows: ['.......', 'rrrrrr.', 'rggrggr', 'rrrrrrr', 'wwwwwww', '.k.k.k.', 'sssssss'],
      pal: { r: C.red, g: C.glass, w: C.white, k: C.ink, s: C.greyDark },
    },
    // Bildtafel: Zug von vorne
    [IC.zug]: {
      rows: ['.rrrrr.', 'rgggggr', 'rgggggr', 'rrrrrrr', 'ryrrryr', 'rrrrrrr', '.k...k.'],
      pal: { r: C.red, g: C.glass, y: C.lightWarm, k: C.ink },
    },
    // Tschu-tschu: kleine Lok mit Dampfwölkchen
    [IC.tschu]: {
      rows: ['.ww....', 'w..w...', '.bb....', '.bb.rrr', 'rrrrrrr', 'rrrrrrr', '.k...k.'],
      pal: { w: C.greyLight, b: C.inkSoft, r: C.red, k: C.ink },
    },
  };

  // ---------------------------------------------------------------------------
  // Öffentliche Funktionen (die weiteren Dateien hängen ihre Teile an: zeichneZug, reiseZeigen)
  const API = {
    ORT, T, I, TAFEL, PHASE: { WEG, EIN, HALT, AB }, ZUG_W, ZUG_H,
    ziele, ziel, zielJetzt, zielSetzen, zielWeiter,
    /** Zug am Ort (Standard: Bahnhof) oder null */
    zug(S, loc) { return zugIn(S, loc || ORT); },
    zugRufen, einsteigen, tierEinsteigen, abfahren, fahrkartePreis, karteGeben,
    daten,
    // intern (für die anderen Dateien dieses Packs; andere Packs nutzen das nicht)
    _: { zugTick, tuerX, imZug, handGeben, kellePfeift, schaffnerPfeift, einsteigenJetzt, sfx, puff, findChar, findObj,
      findPet, einer, locOf, stufe, istZiel, wartet, zugVon, tierVormerken, einDauer, reiseDauer, tafelOffen,
      SND, PT, POSE, IC, AK, TUNE, ALLE, KLEIN, TUER_ABSTAND },
  };

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Bahnhof & Zugfahrt', canDisable: true,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['bahnhof:reise'],
    requires: ['grundhaus'],
    optional: ['geld', 'gefuehle', 'miteinander', 'wetter', 'strand', 'grosseltern', 'zoo', 'bauernhof', 'stadt'],

    actions, sounds, ambients, particles, icons,

    on: {
      // Ankunft mit dem Zug: Freude am Ziel
      locationEnter(e) {
        const c = e.e;
        if (!c || !c.needs) return;
        const x = c._bahnhof;
        const via = e.via ? findObj(e.S, e.via) : null;
        const perZug = (via && via.type === T.zug) || (x && x.reist && x.reist === e.to);
        if (!perZug || e.to === ORT) return;
        if (x) x.reist = null;
        const d = daten(e.S);
        d.ankuenfte = Math.min(1e6, d.ankuenfte + 1);
        c.needs.fun = Math.min(100, c.needs.fun + 8);
        PS.Feelings.cause(e.S, c, 'aufgeregt', { staerke: 2, quelle: ID });
        if (sichtbar(e.S, e.to)) {
          PS.Sim.puff(e.S, e.to, 'sparkle', c.x, c.y - 22, 5, { spread: 7 });
          PS.Sim.say(c, 'happy', 2);
        }
        PS.emit(N('angekommen'), { S: e.S, c, ziel: e.to });
      },
      // Kelle benutzt: pfeifen (Zug fährt ab oder kommt)
      itemUsed(e) { if (e.item === I.kelle && e.c) kellePfeift(e.S, e.c); },
      // Tier auf den Zug (oder auf jemanden, der einsteigt): fährt mit bzw. vorgemerkt (zug-5/7), dazu die Zieltafel
      petDropped(e) {
        if (e.handled || !e.pet) return;
        let o = e.onObject && e.onObject.type === T.zug ? e.onObject : null;
        if (!o && e.onChar) o = zugVon(e.S, e.onChar);
        if (!o || o.held || locOf(o) !== locOf(e.pet)) return;
        e.handled = true;
        if (!tierEinsteigen(e.S, e.pet, { zug: o.id })) tierVormerken(e.S, e.pet, o);
        if (API.zielTafel) API.zielTafel(e.S, { zug: o.id, tier: e.pet.id });
      },
      // Figur auf jemanden, der einsteigt (zug-5): steigt mit ein statt zu umarmen, dazu die Zieltafel
      charDropped(e) {
        if (e.handled || !e.onChar || !e.c) return;
        const o = zugVon(e.S, e.onChar);
        if (!o || locOf(o) !== locOf(e.c) || !einsteigen(e.S, e.c, { zug: o.id, vomKind: true })) return;
        e.handled = true;
        if (API.zielTafel) API.zielTafel(e.S, { zug: o.id, fahrer: e.c.id });
      },
      // Bahnsteiglampen: abends an, morgens aus (das Kind kann sie jederzeit selbst schalten)
      nightStart(e) { lampen(e.S, true); },
      dayStart(e) { lampen(e.S, false); },
    },

    tickSlow(S) { einsteigenAbarbeiten(S); },
    newGame(S) { ziel(S); lampen(S, PS.Cal.daylight(S) < 0.5); },
    loaded(S) { ziel(S); },   // Lampen behalten ihren gespeicherten Zustand

    ui: {
      settings: {
        fahrkarte: { label: 'Fahrkarte am Automaten', type: 'choice',
          choices: [['muenze', 'kostet 1 Münze (fehlt sie: geschenkt)'], ['gratis', 'gratis']], default: 'muenze' },
      },
    },

    save: { sanitize(d) { return sanitize(d); } },
    api: API,
    tune: TUNE,
  });
})(globalThis.PS = globalThis.PS || {});
