// Pack „Oma-Opa-Haus“ (grosseltern, 01 §3 Nr. 28, Welle 3, Ordner-Pack). Diese Datei: Registrierung, Ort-Id,
// Spielstand, Großeltern-Figuren, Aktionen (Besuch, Ausflug, Münze zustecken, Vorlesen, Kekse backen,
// Bratäpfel, Kuchen teilen), Ereignisse und öffentliche API.
//   10-dinge.js   Objekttypen (Schaukelstuhl, Strickkorb, Keksdose, Vogeluhr, Kachelofen, Hängematte,
//                 Memorytisch, Gartenzwerg, Apfelbaum, Bett, Waschtisch, Stubenlampe, Laterne), Hand-Dinge,
//                 Posen, Schal am Hals (charLayers), Partikel, Symbole, Brille und Dutt (looks)
//   20-ort.js     Ort 'grosseltern:omahaus' (Häuschen mit Stube und Kammer, Garten), Hintergrund, Rauch,
//                 Nachtglanz, Töne, Umgebung
//
// Tut: Ein gemütliches Häuschen als neuer Ort. Oma und Opa (Stufe senior, Zuhause im Omahaus) kommen mit
//      Kuchen und Äpfeln zu Besuch, oder die Familie fährt am Wochenende hin. Dort gibt es Bratäpfel aus dem
//      Kachelofen (geschlossen, ohne Flamme), einen Strickkorb (der fertige Schal ist ein Geschenk und wird um
//      den Hals getragen), Keksdose, Vogeluhr, Memory, Vorlesen; die Großeltern stecken eine Münze zu
//      (mit Geld „aus“ einen Keks). Niemand ist gebrechlich, krank oder traurig.
// Bietet: api (siehe unten), Ereignisse 'grosseltern:besuch' {S, c} und 'grosseltern:schal' {S, c, farbe}.
// Nutzt: PS.Life.spawn/bump/stage, PS.Sim.walkTo/busy/give/take/travelGroup/attach, PS.Loc, PS.Cal,
//        PS.Wallet (Münze), PS.Feelings (Anlässe), PS.Skills über type.skill, Ereignisse dayStart, nightStart,
//        itemGiven (by), itemUsed, locationEnter, petDropped, activated.
// Weich (PS.Packs.api, alle mit Rückfall): besuch.klingeln(S, { wer, quelle }) je Großelternteil (reist her und
//        klingelt), fahrzeuge.fahren(S, autoIdOderFigurenIds, ziel, opts), album.registriere/gefunden (Sticker).
// Ausflüge: kein eigener Schalter; der Kern-Schalter kern.ausfluege gilt (zentral im Kern, Entscheidung 15).
// Der Ort heißt 'grosseltern:omahaus' (api.ORT), weil die Registry '<packId>:<name>' verlangt.
(function (PS) {
  'use strict';
  const U = PS.U;
  const ID = 'grosseltern';
  const ORT = ID + ':omahaus';
  const N = (k) => ID + ':' + k;

  // Typen, Hand-Dinge, Posen, Aktionen (Namen an einer Stelle, 10-dinge.js liest sie über api.NAMEN)
  const NAMEN = {
    schaukelstuhl: N('schaukelstuhl'), strickkorb: N('strickkorb'), keksdose: N('keksdose'), vogeluhr: N('vogeluhr'),
    kachelofen: N('kachelofen'), haengematte: N('haengematte'), memorytisch: N('memorytisch'),
    gartenzwerg: N('gartenzwerg'), apfelbaum: N('apfelbaum'), bett: N('bett'), waschtisch: N('waschtisch'),
    stubenlampe: N('stubenlampe'), laterne: N('laterne'),
    schal: N('schal'), kuchen: N('kuchen'), stueck: N('kuchenstueck'), apfel: N('apfel'), bratapfel: N('bratapfel'),
    keks: N('keks'),
    pVorlesen: N('vorlesen'), pZuhoeren: N('zuhoeren'), pGeben: N('geben'), pBacken: N('backen'),
  };
  const KINDER = ['kleinkind', 'kind'];
  const ESSER = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const GROSSE = ['teen', 'erwachsen', 'senior'];
  const MAX_MERK = 24;                    // höchstens so viele Einträge in muenzen (Figuren gesamt)

  // ---------------------------------------------------------------------------
  // Spielstand (S.ext.grosseltern). sanitize ist auch der Initialisierer.
  const ganz = (v, d, lo, hi) => { const n = Number(v); return isFinite(n) ? U.clamp(Math.floor(n), lo, hi) : d; };
  const idOder = (v) => (typeof v === 'string' && v.length > 0 && v.length <= 60 ? v : null);
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const m = {};
    const raw = d.muenzen && typeof d.muenzen === 'object' && !Array.isArray(d.muenzen) ? d.muenzen : {};
    let n = 0;
    for (const k of Object.keys(raw)) {
      if (n >= MAX_MERK || !idOder(k)) continue;
      m[k] = ganz(raw[k], -1, -1, 1e7);
      n++;
    }
    return {
      oma: idOder(d.oma), opa: idOder(d.opa),
      besuchTag: ganz(d.besuchTag, -1, -1, 1e7), ausflugTag: ganz(d.ausflugTag, -1, -1, 1e7),
      muenzen: m,
      schals: ganz(d.schals, 0, 0, 1e6), spiele: ganz(d.spiele, 0, 0, 1e6), kuchen: ganz(d.kuchen, 0, 0, 1e6),
      geschichten: ganz(d.geschichten, 0, 0, 1e6),
    };
  }
  function daten(S) {
    const ext = S.ext || (S.ext = {});
    let d = ext[ID];
    if (!d || typeof d !== 'object') d = ext[ID] = sanitize(undefined);
    return d;
  }

  // ---------------------------------------------------------------------------
  // Kleine Helfer
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const puff = (S, loc, kind, x, y, n, opts) => PS.Sim.puff(S, loc, kind, x, y, n, opts);
  const locOf = (e) => (e && e.loc) || PS.Loc.home;
  const stageOf = (c) => PS.Life.stage(c);
  const findChar = (S, id) => (id ? PS.Sim.findChar(S, id) || null : null);
  const findObj = (S, id) => (id ? PS.Sim.findObj(S, id) || null : null);
  const frei = (c) => !!c && (c.mode === 'idle' || c.mode === 'walk');
  const istGast = (c) => c.home !== ORT;
  const setting = (k) => PS.Settings.get(ID, k) !== false;
  const isFn = (f) => typeof f === 'function';
  function opt(id, fn) { const a = PS.Packs.api(id); return a && isFn(a[fn]) ? a : null; }

  /** Gehört die Figur zu den Großeltern (Zuhause im Omahaus)? */
  const istGrosselter = (S, c) => !!c && c.home === ORT;
  /** Alle Großeltern-Figuren, die gerade im Spiel sind */
  function grosseltern(S) {
    const out = [];
    for (const c of S.chars) if (istGrosselter(S, c)) out.push(c);
    return out;
  }
  // Nächstes Objekt im eigenen Ort (gleiche Ebene zuerst), für das pred gilt
  function naechstes(S, c, pred) {
    let best = null, bestD = 1e9;
    const loc = locOf(c);
    for (const o of S.objects) {
      if (o.held || locOf(o) !== loc || !pred(o)) continue;
      const d = Math.abs(o.x - c.x) + (o.level === c.level ? 0 : 120);
      if (d < bestD) { bestD = d; best = o; }
    }
    return best;
  }
  // Nächste andere Figur im eigenen Ort, für die pred gilt
  function naechsteFigur(S, c, pred) {
    let best = null, bestD = 1e9;
    const loc = locOf(c);
    for (const x of S.chars) {
      if (x === c || locOf(x) !== loc || x.mode === 'travel' || x.mode === 'held' || x.mode === 'carried' || !pred(x)) continue;
      const d = Math.abs(x.x - c.x) + (x.level === c.level ? 0 : 120);
      if (d < bestD) { bestD = d; best = x; }
    }
    return best;
  }
  const neben = (c, x) => ({ loc: locOf(x), level: x.level, x: x.x + (x.x > c.x ? -11 : 11) });
  const istTag = (S) => { const p = PS.Cal.phase(S); return p === 'morgen' || p === 'tag'; };
  const herzen = (S, loc, x, y, n) => puff(S, loc, 'heart', x, y, n || 2, { vy: -14, spread: 5 });

  /** Sticker im Album melden (ohne album: nichts) */
  function sticker(S, name) {
    const al = opt('album', 'gefunden');
    if (al) al.gefunden(S, N(name));
  }

  /**
   * Schal um den Hals legen (sichtbar über charLayers, c.ext.grosseltern.schal = Farbe 0..3).
   * @returns {boolean}
   */
  function schalUmlegen(S, c, farbe) {
    if (!c) return false;
    const e = c.ext || (c.ext = {});
    const mine = e[ID] && typeof e[ID] === 'object' ? e[ID] : (e[ID] = {});
    mine.schal = ganz(farbe, 0, 0, 3);
    puff(S, locOf(c), 'sparkle', c.x, c.y - 18, 6, { spread: 6 });
    sfx('sparkle');
    c.emote = { kind: 'happy', t: 0, dur: 1.2 };
    PS.Feelings.cause(S, c, 'gluecklich', { staerke: 2, quelle: ID });
    PS.emit(ID + ':schal', { S, c, farbe: mine.schal });
    sticker(S, 'schal');
    return true;
  }
  /** Getragener Schal einer Figur: Farbe 0..3 oder null */
  function schal(c) {
    const e = c && c.ext && c.ext[ID];
    return e && typeof e.schal === 'number' ? e.schal : null;
  }

  /**
   * Hand-Ding geben; geht das nicht (Hände voll, Kern ohne Hand-Dinge), fliegt es als Partikel und rückfall()
   * darf etwas anderes tun. Es geht nichts verloren, was sichtbar war.
   * @returns {boolean} gegeben
   */
  function schenken(S, c, item, data, rueck) {
    if (c && !c.item && PS.Sim.give(S, c, item, data ? { data } : undefined)) return true;
    if (isFn(rueck)) rueck();
    return false;
  }

  /**
   * Großeltern stecken eine Münze zu (Geld an) bzw. einen Keks (Geld „aus“). Herzen, Freude.
   * @returns {boolean}
   */
  function zustecken(S, gross, kind) {
    if (!gross || !kind) return false;
    const loc = locOf(kind);
    if (PS.Wallet.enabled(S)) {
      PS.Wallet.earn(S, 1, { at: kind, why: ID });
      puff(S, loc, N('muenze'), gross.x, gross.y - 14, 1, { vx: (kind.x - gross.x) * 1.4, vy: -50, g: 160, life: 0.9 });
      puff(S, loc, 'sparkle', kind.x, kind.y - 16, 4, { spread: 4, color: '#f7d354' });
    } else {
      schenken(S, kind, NAMEN.keks, null, () => puff(S, loc, N('keks'), kind.x, kind.y - 20, 1, { vy: -30, g: 120, life: 1.2 }));
    }
    sfx('pop', { pitch: 1.3 });
    herzen(S, loc, kind.x, kind.y - 22, 2);
    PS.Life.bump(S, gross.id, kind.id, 3);
    PS.Feelings.cause(S, kind, 'gluecklich', { staerke: 2, quelle: ID });
    kind.emote = { kind: 'happy', t: 0, dur: 1.2 };
    PS.Sim.say(kind, 'excited', 2);
    daten(S).muenzen[kind.id] = S.day || 0;
    return true;
  }

  // ---------------------------------------------------------------------------
  // Großeltern-Figuren (Stufe senior, Zuhause im Omahaus). Werden beim neuen Spiel, beim Hinzufügen zu einem
  // alten Spielstand und morgens (falls sie fehlen, z. B. weil der Ort voll war) angelegt.
  const OMA = { name: 'Oma', look: { skin: '#f6d0b1', hair: '#eeeae4', hairStyle: N('dutt'), outfit: 3, accessories: [N('brille')], geschlecht: 'w' },
    voice: { pitch: 215 }, x: 170 };
  const OPA = { name: 'Opa', look: { skin: '#e2a982', hair: '#b8b4bc', hairStyle: 'short', outfit: 1, beard: true, accessories: [N('brille')], geschlecht: 'm' },
    voice: { pitch: 140 }, x: 206 };
  // Alte Stände (plan/08 §1): Oma und Opa dieses Packs ohne look.geschlecht bekommen es nach ihrem Namen (auch in der
  // Ablage); umbenannte bleiben offen
  function geschlechtAlt(S) {
    const d = daten(S), recs = (PS.Life.away(S) || []).map((a) => a && a.rec);
    for (const [id, spec] of [[d.oma, OMA], [d.opa, OPA]]) {
      if (!id) continue;
      for (const c of [findChar(S, id)].concat(recs.filter((r) => r && r.id === id))) {
        if (!c || !c.look || typeof c.look !== 'object' || 'geschlecht' in c.look) continue;
        if (c.name === spec.name) c.look.geschlecht = spec.look.geschlecht;
      }
    }
  }

  function figurDa(S, id) {
    if (!id) return false;
    if (findChar(S, id)) return true;
    const away = PS.Life.away(S) || [];
    for (const a of away) if (a && a.rec && a.rec.id === id) return true;
    return false;
  }
  function anlegen(S, spec, partner) {
    const L = PS.Loc.get(ORT);
    if (!L) return null;
    const look = JSON.parse(JSON.stringify(spec.look));
    const c = PS.Life.spawn(S, { stage: 'senior', look, voice: { pitch: spec.voice.pitch }, name: spec.name,
      fam: { partner: partner ? partner.id : null, parents: [] }, home: ORT }, { loc: ORT, level: 0, x: spec.x });
    if (!c) return null;
    if (partner && partner.fam) partner.fam.partner = c.id;
    // Die Familie kennt Oma und Opa schon: drei Herzen
    for (const x of S.chars) if (x !== c && !istGrosselter(S, x)) PS.Life.bump(S, c.id, x.id, 60);
    if (partner) PS.Life.bump(S, c.id, partner.id, 90);
    return c;
  }
  /** Oma und Opa anlegen, falls sie fehlen. @returns {number} neu angelegt */
  function holen(S) {
    const d = daten(S);
    let n = 0;
    if (!figurDa(S, d.oma)) { const c = anlegen(S, OMA, findChar(S, d.opa)); if (c) { d.oma = c.id; n++; } }
    if (!figurDa(S, d.opa)) { const c = anlegen(S, OPA, findChar(S, d.oma)); if (c) { d.opa = c.id; n++; } }
    return n;
  }

  // ---------------------------------------------------------------------------
  // Besuch und Ausflug
  /** Großeltern kommen nach Hause zur Familie (mit Kuchen und Äpfeln). @returns {boolean} begonnen */
  function besuchen(S, wer) {
    const home = PS.Loc.home;
    if (!PS.Loc.get(home)) return false;
    const list = [];
    for (const c of wer || grosseltern(S)) if (locOf(c) === ORT && frei(c)) list.push(c);
    if (!list.length) return false;
    // Mitbringsel: der Erste trägt den Kuchen, der Zweite einen Apfel
    schenken(S, list[0], NAMEN.kuchen, { stuecke: 4 });
    if (list[1]) schenken(S, list[1], NAMEN.apfel, null);
    daten(S).besuchTag = S.day || 0;
    let ok = false;
    const b = opt('besuch', 'klingeln');
    if (b) { for (const c of list) if (b.klingeln(S, { wer: c, quelle: ID })) ok = true; if (ok) return true; }
    for (const c of list) {
      const L = PS.Loc.get(home);
      if (PS.Sim.walkTo(S, c, { loc: home, level: L.entry.level, x: L.entry.x + (c === list[0] ? -14 : -26) },
        { action: N('besuchen') })) ok = true;
    }
    return ok;
  }

  /** Familie (Erwachsener und Kinder am selben Ort) fährt zu Oma und Opa. @returns {boolean} */
  function hinfahren(S, c) {
    if (!PS.Loc.get(ORT) || locOf(c) === ORT) return false;
    const ids = [c.id];
    for (const x of S.chars) {
      if (ids.length >= 4) break;
      if (x !== c && locOf(x) === locOf(c) && KINDER.indexOf(stageOf(x)) >= 0 && frei(x)) ids.push(x.id);
    }
    daten(S).ausflugTag = S.day || 0;
    const f = opt('fahrzeuge', 'fahren');
    if (f && f.fahren(S, ids, ORT)) return true;
    return !!PS.Sim.travelGroup(S, ids, ORT, {});
  }

  // ---------------------------------------------------------------------------
  // Aktionen (02 §4.7). plan rechnet nur mit eigenen Helfern, damit es auch ohne ctx.nearest geht.
  const actions = {};

  // Übernachtet jemand im Omahaus oder wartet dort auf den Abend (Pack besuch, Welle B2)? Dann bleiben Oma und Opa
  // da; morgens bringt eine von ihnen das Enkelkind heim (besuch: heimbringen).
  function gaesteBleiben(S) {
    const b = opt('besuch', 'bleibtIn');
    try { return !!b && b.bleibtIn(S, ORT).length > 0; } catch (err) { return false; }
  }

  // Großeltern besuchen die Familie (einmal am Tag, tagsüber)
  actions[N('besuchen')] = {
    band: 'wunsch', stages: ['erwachsen', 'senior'], cooldown: 240,
    plan(S, c) {
      if (!setting('besuche') || !istGrosselter(S, c) || locOf(c) !== ORT || !istTag(S)) return null;
      if (daten(S).besuchTag === (S.day || 0) || !PS.Loc.get(PS.Loc.home) || gaesteBleiben(S)) return null;
      return { score: 24, target: PS.Loc.home };
    },
    run(S, c) {
      const mit = [c];
      for (const x of grosseltern(S)) if (x !== c && locOf(x) === ORT && frei(x)) mit.push(x);
      return besuchen(S, mit);
    },
  };

  // Ausflug zu Oma und Opa (am Wochenende öfter), nur wenn sie zu Hause sind
  actions[N('hinfahren')] = {
    band: 'wunsch', stages: ['teen', 'erwachsen'], cooldown: 600,
    plan(S, c) {
      if (PS.Settings.get('kern', 'ausfluege') === false || istGrosselter(S, c) || locOf(c) === ORT || !istTag(S) || !PS.Loc.get(ORT)) return null;
      if (daten(S).ausflugTag === (S.day || 0)) return null;
      let da = false;
      for (const x of grosseltern(S)) if (locOf(x) === ORT) da = true;
      if (!da) return null;
      return { score: PS.Cal.isWorkday(S) ? 6 : 20, target: ORT };
    },
    run(S, c) { return hinfahren(S, c); },
  };

  // Münze (oder Keks) zustecken, einmal am Tag je Kind; auch im Miteinander-Rad
  const darfZustecken = (S, a, b) => !!a && !!b && a !== b && stageOf(a) === 'senior' &&
    ['kleinkind', 'kind', 'teen'].indexOf(stageOf(b)) >= 0;
  actions[N('muenze')] = {
    band: 'wunsch', stages: ['senior'], cooldown: 60,
    ring: { icon: N('muenze'), on: 'char', minHerzen: 0, when(S, a, b) { return darfZustecken(S, a, b); } },
    plan(S, c) {
      const d = daten(S);
      const kid = naechsteFigur(S, c, (x) => darfZustecken(S, c, x) && d.muenzen[x.id] !== (S.day || 0) && frei(x));
      return kid ? { score: 30, target: kid.id } : null;
    },
    run(S, c, plan) {
      const kid = findChar(S, plan.target);
      if (!kid) return false;
      return PS.Sim.walkTo(S, c, neben(c, kid), { action: N('muenze'), kid: kid.id, fromUser: !!plan.fromUser });
    },
    arrive(S, c, goal) {
      const kid = findChar(S, goal.kid);
      if (!kid || locOf(kid) !== locOf(c)) return;
      c.dir = Math.sign(kid.x - c.x) || 1;
      PS.Sim.busy(S, c, { dur: 1.4, pose: NAMEN.pGeben, action: N('muenze'), data: { kid: kid.id } });
    },
    done(S, c, data, interrupted) {
      if (!interrupted) zustecken(S, c, findChar(S, data && data.kid));
    },
  };

  // Vorlesen: Oma/Opa (oder Große) lesen einem Kind vor, mit Bilderblasen. Im Miteinander-Rad nur mit Oma/Opa
  // oder im Omahaus (sonst hat miteinander sein eigenes Vorlesen).
  const darfVorlesen = (S, a, b) => !!a && !!b && a !== b && GROSSE.indexOf(stageOf(a)) >= 0 && KINDER.indexOf(stageOf(b)) >= 0;
  actions[N('vorlesen')] = {
    band: 'wunsch', stages: GROSSE, cooldown: 180,
    ring: { icon: N('buch'), on: 'char', minHerzen: 0,
      when(S, a, b) { return darfVorlesen(S, a, b) && (stageOf(a) === 'senior' || locOf(a) === ORT); } },
    plan(S, c) {
      const p = PS.Cal.phase(S);
      if (p === 'nacht') return null;
      const kid = naechsteFigur(S, c, (x) => darfVorlesen(S, c, x) && x.mode === 'idle');
      if (!kid) return null;
      return { score: stageOf(c) === 'senior' ? (p === 'abend' ? 34 : 26) : 10, target: kid.id };
    },
    run(S, c, plan) {
      const kid = findChar(S, plan.target);
      if (!kid) return false;
      return PS.Sim.walkTo(S, c, neben(c, kid), { action: N('vorlesen'), kid: kid.id, fromUser: !!plan.fromUser });
    },
    arrive(S, c, goal) {
      const kid = findChar(S, goal.kid);
      if (!kid || locOf(kid) !== locOf(c) || !(kid.mode === 'idle' || goal.fromUser)) return;
      c.dir = Math.sign(kid.x - c.x) || 1;
      kid.dir = -c.dir;
      if (!PS.Sim.busy(S, c, { dur: 7, pose: NAMEN.pVorlesen, action: N('vorlesen'), data: { kid: kid.id } })) return;
      PS.Sim.busy(S, kid, { dur: 7, pose: NAMEN.pZuhoeren, action: N('zuhoeren'), data: { von: c.id } });
      PS.Sim.say(c, 'happy', 3);
    },
    done(S, c, data, interrupted) {
      const kid = findChar(S, data && data.kid);
      if (interrupted || !kid) return;
      kid.needs.fun = Math.min(100, kid.needs.fun + 12);
      PS.Life.bump(S, c.id, kid.id, 3);
      herzen(S, locOf(kid), kid.x, kid.y - 22, 2);
      PS.Feelings.cause(S, kid, 'gluecklich', { staerke: 2, quelle: ID });
      PS.Feelings.cause(S, c, 'zufrieden', { staerke: 1, quelle: ID });
      if (++daten(S).geschichten === 3) sticker(S, 'buch');
    },
  };
  // Zuhören: nur als busy-Ziel des Vorlesens, nie selbst gewählt
  actions[N('zuhoeren')] = {
    band: 'wunsch', stages: ['kleinkind', 'kind'], cooldown: 0,
    plan() { return null; },
    run() { return false; },
    done(S, c, data, interrupted) { if (!interrupted) c.emote = { kind: 'happy', t: 0, dur: 1.0 }; },
  };

  // Kekse backen: eine leere Keksdose wird wieder voll
  actions[N('backen')] = {
    band: 'routine', stages: GROSSE, cooldown: 90,
    plan(S, c) {
      if (PS.Cal.phase(S) === 'nacht') return null;
      const o = naechstes(S, c, (x) => x.type === NAMEN.keksdose && x.state.v < 0.3);
      return o ? { score: stageOf(c) === 'senior' ? 38 : 18, target: o.id } : null;
    },
    run(S, c, plan) {
      const o = findObj(S, plan.target);
      return !!o && PS.Sim.walkTo(S, c, o, { action: N('backen'), obj: o.id });
    },
    arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: 3, pose: NAMEN.pBacken, action: N('backen'), data: { obj: goal.obj } }); },
    done(S, c, data, interrupted) {
      const o = findObj(S, data && data.obj);
      if (o && !interrupted) PS.Packs.def(ID).api.keksdoseFuellen(S, o);
    },
  };

  // Bratäpfel aus dem Kachelofen holen, wenn sie fertig sind
  actions[N('bratapfel')] = {
    band: 'wunsch', stages: GROSSE, cooldown: 60,
    plan(S, c) {
      if (c.item) return null;
      const o = naechstes(S, c, (x) => x.type === NAMEN.kachelofen && x.state.bake >= 1);
      return o ? { score: 26, target: o.id } : null;
    },
    run(S, c, plan) {
      const o = findObj(S, plan.target);
      return !!o && PS.Sim.walkTo(S, c, o, { action: N('bratapfel'), obj: o.id });
    },
    arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: 1.6, pose: NAMEN.pBacken, action: N('bratapfel'), data: { obj: goal.obj } }); },
    done(S, c, data, interrupted) {
      const o = findObj(S, data && data.obj);
      if (o && !interrupted) PS.Packs.def(ID).api.bratapfelNehmen(S, o, c);
    },
  };

  // Kuchen teilen: wer den Kuchen trägt, gibt anderen ein Stück
  actions[N('kuchen')] = {
    band: 'wunsch', stages: ESSER, cooldown: 6,
    plan(S, c) {
      if (c.item !== NAMEN.kuchen) return null;
      const x = naechsteFigur(S, c, (o) => !o.item && ESSER.indexOf(stageOf(o)) >= 0 && frei(o));
      return x ? { score: 45, target: x.id } : null;
    },
    run(S, c, plan) {
      const x = findChar(S, plan.target);
      return !!x && PS.Sim.walkTo(S, c, neben(c, x), { action: N('kuchen'), to: x.id });
    },
    arrive(S, c, goal) { kuchenStueck(S, c, findChar(S, goal.to)); },
  };
  /** Ein Stück vom getragenen Kuchen an x geben. @returns {boolean} */
  function kuchenStueck(S, c, x) {
    if (!c || !x || c.item !== NAMEN.kuchen || x.item || locOf(x) !== locOf(c)) return false;
    if (!PS.Sim.give(S, x, NAMEN.stueck, { from: c })) return false;
    const data = c.itemData && typeof c.itemData === 'object' ? c.itemData : (c.itemData = { stuecke: 4 });
    data.stuecke = Math.max(0, (Number(data.stuecke) || 1) - 1);
    PS.Life.bump(S, c.id, x.id, 2);
    herzen(S, locOf(x), x.x, x.y - 22, 1);
    sfx('pop', { pitch: 1.1 });
    PS.Feelings.cause(S, x, 'gluecklich', { staerke: 2, quelle: ID });
    if (data.stuecke <= 0) {
      PS.Sim.take(S, c);
      puff(S, locOf(c), 'sparkle', c.x, c.y - 14, 6, { spread: 6 });
      if (++daten(S).kuchen === 1) sticker(S, 'kuchen');
    }
    return true;
  }

  // ---------------------------------------------------------------------------
  // Ereignisse
  function vogelRuf(S) {
    for (const o of S.objects) {
      if (o.type !== NAMEN.vogeluhr || o.held) continue;
      o.state.open = 1.5;
      if (PS.Sim.isVisible(S, locOf(o))) sfx(N('grand_clock_bird'), { volume: 0.7 });
    }
  }
  function laternen(S, an) {
    for (const o of S.objects) if (o.type === NAMEN.laterne) o.state.on = an;
  }

  const on = {
    // Sticker beim Album anmelden (alle Packs sind jetzt aktiv)
    activated() {
      const al = opt('album', 'registriere');
      if (!al) return;
      const D = PS.Packs.def(ID).api;
      for (const s of ['schal', 'kuchen', 'buch', 'memory']) al.registriere({ id: N(s), draw: D.stickerBild(s) });
    },
    dayStart(e) {
      const S = e.S;
      for (const o of S.objects) {
        if (o.type === NAMEN.keksdose) o.state.v = 1;
        if (o.type === NAMEN.apfelbaum) o.state.v = 1;
      }
      laternen(S, false);
      vogelRuf(S);
      holen(S);
    },
    nightStart(e) {
      laternen(e.S, true);
      vogelRuf(e.S);
    },
    // Ein Schal, den eine Figur einer anderen schenkt (by), wird gleich um den Hals gelegt
    itemGiven(e) {
      if (e.item !== NAMEN.schal || !e.by || !e.to) return;
      const f = e.data && typeof e.data.f === 'number' ? e.data.f : 0;
      if (e.to.item === NAMEN.schal) PS.Sim.take(e.S, e.to);
      schalUmlegen(e.S, e.to, f);
    },
    itemUsed(e) {
      if (e.item !== NAMEN.schal || !e.c) return;
      const data = e.c.itemData;
      schalUmlegen(e.S, e.c, data && typeof data.f === 'number' ? data.f : 0);
    },
    // Ankommen: Besuch im Omahaus wird begrüßt, Großeltern zu Hause winken alle
    locationEnter(e) {
      const S = e.S, c = e.e;
      if (!c || S.chars.indexOf(c) < 0) return;
      if (e.to === ORT && istGast(c)) {
        for (const g of grosseltern(S)) {
          if (locOf(g) !== ORT || !frei(g)) continue;
          g.emote = { kind: 'wave', t: 0, dur: 1.0 };
          PS.Sim.say(g, 'happy', 2);
        }
        PS.Feelings.cause(S, c, 'aufgeregt', { staerke: 2, quelle: ID });
      } else if (istGrosselter(S, c) && e.to !== ORT) {
        for (const x of S.chars) {
          if (x === c || istGrosselter(S, x) || locOf(x) !== e.to || !frei(x)) continue;
          x.emote = { kind: 'wave', t: 0, dur: 1.0 };
          PS.Feelings.cause(S, x, 'aufgeregt', { staerke: 2, quelle: ID });
        }
        if (e.to !== PS.Loc.home) return;
        // Besuch bei der Familie (über besuch oder zu Fuß): winken, Herzen; ohne besuch klingelt es hier
        c.emote = { kind: 'wave', t: 0, dur: 1.0 };
        PS.Sim.say(c, 'happy', 3);
        if (!opt('besuch', 'klingeln')) sfx('ding', { pitch: 1.1, volume: 0.6, at: c });
        herzen(S, e.to, c.x, c.y - 26, 3);
        PS.emit(ID + ':besuch', { S, c });
      }
    },
    // Katze auf den Schoß: Tier auf eine Figur im Schaukelstuhl (oder auf den Stuhl) fallen lassen
    petDropped(e) {
      if (e.handled) return;
      const S = e.S;
      let sitzt = e.onChar && e.onChar.mode === 'use' && e.onChar.use && findObj(S, e.onChar.use.objId);
      if (sitzt && sitzt.type !== NAMEN.schaukelstuhl) sitzt = null;
      let c = sitzt ? e.onChar : null;
      const o = typeof e.onObject === 'string' ? findObj(S, e.onObject) : e.onObject;
      if (!c && o && o.type === NAMEN.schaukelstuhl && o.occ) for (const id of o.occ) if (id && !c) c = findChar(S, id);
      if (!c) return;
      if (PS.Sim.attach(S, e.pet, c, { dx: 0, dy: -9 })) {
        e.handled = true;
        sfx('purr');
        herzen(S, locOf(c), c.x, c.y - 22, 3);
      }
    },
  };

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Oma-Opa-Haus', canDisable: true,
    requires: ['grundhaus'], optional: ['besuch', 'nachbarn', 'fahrzeuge', 'familien-editor', 'album', 'geld', 'gefuehle', 'miteinander'],
    actions, on,
    newGame(S) { daten(S); holen(S); },
    added(S) { daten(S); holen(S); },
    loaded(S) { daten(S); geschlechtAlt(S); },
    tickSlow(S) {   // Bratäpfel duften: Dampf über dem fertigen Ofen, nur im angezeigten Ort
      if ((S.time | 0) % 3 !== 0) return;
      for (const o of S.objects) {
        if (o.type !== NAMEN.kachelofen || o.held || !(o.state.bake >= 1) || !PS.Sim.isVisible(S, locOf(o))) continue;
        puff(S, locOf(o), 'steam', o.x + 6, PS.Loc.of(o).floorY(o.level) - 20, 1, { vy: -10, life: 1.6, spread: 2 });
      }
    },
    ui: {
      settings: {
        besuche: { label: 'Oma und Opa kommen zu Besuch', type: 'toggle', default: true },
      },
      parentMenu: [{ id: N('holen'), label: 'Oma und Opa wieder ins Omahaus holen', order: 60,
        run(S) { return holen(S) ? 'Oma und Opa sind wieder da.' : 'Oma und Opa sind schon da.'; } }],
    },
    save: { sanitize },
    api: {
      ORT, NAMEN,
      /** Orts-Id des Omahauses */
      ort: () => ORT,
      grosseltern, istGrosselter, besuchen, hinfahren, zustecken, schalUmlegen, schal, holen,
      kuchenStueck, sticker, daten,
    },
  });
})(globalThis.PS = globalThis.PS || {});
