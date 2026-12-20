// Pack „Dachboden, Keller & Anbau“ (ausbau, plan/01 #14, Welle 1b, Ordner-Pack).
//
// Tut: Das Haus wächst um vier Unterräume der Ortsgruppe 'zuhause' (02 §11.4), erreichbar über Portale (KW4):
//   - Dachboden ('ausbau:dachboden'): Klappleiter an der Decke im Treppenhaus → Dachluke. Langer Raum unter dem
//     Dach mit Balken, runden Giebelfenstern, Gerümpelkiste (Überraschungen, manchmal eine Münze), Hängesessel,
//     Sitzsack. Platz frei für Wäscheleine (haushalt), Verkleide-Ecke und Teleskop (x 36–110).
//   - Keller ('ausbau:keller'): Tür unter der Treppe → Kellertreppe. Drei Räume: Waschküche (frei für haushalt,
//     x 30–110), Werkstatt mit Werkbank (Vogelhaus entsteht, Können „basteln“), Vorrat mit Regal. Glühbirnen,
//     Fenster mit Gras davor. Hell und warm, nie gruselig: Wer hinunterkommt, macht das Licht an.
//   - Anbau 1 Wintergarten ('ausbau:anbau') und Anbau 2 zweites Kinderzimmer ('ausbau:kinderzimmer'): Erst eine
//     Baustelle (Schild mit Helm, gelber Bagger). Antippen startet 5 s Bauarbeiten, danach stehen Möbel drin und
//     man kann hinein. Mit geld kostet jede Stufe Münzen (Sparziel, sonst Wunschzettel); ohne geld gratis.
//     Das Baustellenschild steht in beiden Anbau-Orten; im Garten kommt es nur über die Kiste (01 §4, keine festen
//     Gartenplätze) und wird dort nach dem Bau zur Glastür. Sonst führt der Weg über die Haustür.
//   - Neue Möbel: Hochbett, Etagenbett, Hängesessel, Sitzsack (Farbe durchwechseln), Werkbank, Vorratsregal,
//     Glühbirne, Kübelpflanze, Vogelhaus (Ding mit Wert 3, Hand-Ding).
//   - Autonomie: 'ausbau:hinauf' (Figuren besuchen die Unterräume; aus, wenn der Kern-Schalter „Figuren machen
//     allein Ausflüge“ aus ist), 'ausbau:zurueck' (wer dort
//     ein Bedürfnis nicht erfüllen kann, lange dort ist oder nachts kein Bett hat, geht ins Haus zurück).
// Dateien: 00-pack.js (Logik, Töne, Partikel, Aktionen, Spielstand), 10-orte.js (Orte, Platzierungen, Symbole),
//          20-typen.js (Möbel, Portale, Zeichnen, Antippen, Benutzen).
// Bietet: Ereignisse 'ausbau:baubeginn' {S, stufe, o}, 'ausbau:gebaut' {S, stufe, loc}, 'ausbau:fund' {S, c, o, was},
//   'ausbau:vogelhaus' {S, c, o}. API (PS.Packs.api('ausbau')): gebaut(S, n), naechsteStufe(S), bauen(S, n, o, opts),
//   fertigBauen(S, n), fund(S, o, c), vogelhaus(S, o, c), orte(), istUnterraum(loc), bereich(name) → {loc, level, x0, x1}.
// Nutzt: PS.Loc (Orte, Portale), PS.World.addObject/removeObject, PS.Sim.walkTo/Cmd.use/puff/sfx/isVisible,
//   PS.Wallet (Preis, Fundmünzen, Wunschzettel), PS.Feelings (aufgeregt, stolz, glücklich), Können über type.skill,
//   Ereignisse dayStart, locationEnter, locationLeave, travelStart, Filter travelAllowed (Anbau erst nach dem Bau).
// Kern-Wünsche (offen): use.sitY je Platz (Etagenbett oben), PS.Sim.use ohne cmdT-Nebenwirkung (K9), Portale
//   zuerst platzieren (K3; bis dahin setzt 10-orte.js Kellertür und Dachleiter selbst nach).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'ausbau';
  const DACH = ID + ':dachboden', KELLER = ID + ':keller', ANBAU = ID + ':anbau', KINDER = ID + ':kinderzimmer';
  const ORTE = [DACH, KELLER, ANBAU, KINDER];
  const BAUSTELLE = ID + ':baustelle';
  // Töne (englisch, thema_ding, 03 §4.3)
  const T_HAMMER = ID + ':build_hammer', T_BAGGER = ID + ':build_digger', T_LEITER = ID + ':ladder_climb';
  const T_LUKE = ID + ':hatch_open', T_GLAS = ID + ':cellar_jar_clink', T_FERTIG = ID + ':build_done';
  const T_KISTE = ID + ':chest_creak', T_PLOPP = ID + ':beanbag_plop';
  const HAEMMERN = ID + ':haemmern';
  const FUNDE = [ID + ':teddy', ID + ':hut', ID + ':ball', ID + ':feder', ID + ':muenze'];

  // Anbau-Stufen: Ort, Tür im Garten, Tür innen, Möbel, die nach dem Bau erscheinen
  const STUFEN = {
    1: { loc: ANBAU, tuer: ID + ':anbautuer', innen: ID + ':glastuer',
      moebel: [{ id: ID + ':anbau-sessel', type: ID + ':haengesessel', x: 204 }, { id: ID + ':anbau-sack', type: ID + ':sitzsack', x: 92 },
        { id: ID + ':anbau-sack2', type: ID + ':sitzsack', x: 110 }] },
    2: { loc: KINDER, tuer: ID + ':anbautuer2', innen: ID + ':glastuer2',
      moebel: [{ id: ID + ':kinder-hochbett', type: ID + ':hochbett', x: 30 }, { id: ID + ':kinder-etagenbett', type: ID + ':etagenbett', x: 196 },
        { id: ID + ':kinder-sack', type: ID + ':sitzsack', x: 150 }] },
  };
  // Wohin geht es zurück ins Haus (für ausbau:zurueck): unter der Luke, vor der Kellertür, in den Garten
  const RUECK = { [DACH]: { level: 1, x: 178 }, [KELLER]: { level: 0, x: 162 }, [ANBAU]: { level: 0, x: 30 }, [KINDER]: { level: 0, x: 30 } };
  // Freie Bereiche für andere Packs (haushalt: Waschmaschine, Leine; verkleiden, Teleskop)
  const BEREICHE = {
    waschkueche: { loc: KELLER, level: 0, x0: 56, x1: 110 },
    dachboden: { loc: DACH, level: 0, x0: 40, x1: 116 },
    wintergarten: { loc: ANBAU, level: 0, x0: 222, x1: 262 },
  };
  const tune = { preis1: 20, preis2: 30, bauzeit: 5, muenzenProTag: 3, verweilen: 75, maxVogelhaus: 3 };

  // ---------------------------------------------------------------------------
  // Hilfen
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const istUnterraum = (loc) => ORTE.indexOf(loc) >= 0;
  const jetzt = (S) => PS.Sim.gameNow(S);
  const typ = (name) => PS.R.types[name] || null;
  function objById(S, id) {
    const list = S.objects;
    for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function rect(o) {
    const L = PS.Loc.of(o);
    return L.objRect(o);
  }
  function floorOf(o) { return PS.Loc.of(o).floorY(o.level || 0); }
  function sichtbar(S, loc) { return PS.Sim.isVisible(S, loc || PS.Loc.home); }
  function ton(S, name, at, opts) {
    if (!sichtbar(S, at.loc)) return;
    PS.Sim.sfx(name, Object.assign({ at }, opts || {}));
  }
  function effekt(S, o, kind, n, opts) {
    if (!sichtbar(S, o.loc)) return;
    const r = rect(o);
    PS.Sim.puff(S, o.loc, kind, r.x + r.w / 2, r.y + 2, n, opts);
  }
  function daten(S) {
    if (!S.ext) S.ext = {};
    if (!isObj(S.ext[ID])) S.ext[ID] = sanitize(undefined);
    return S.ext[ID];
  }
  const stufeVon = (c) => c.stage || 'erwachsen';
  const neu = (S, spec) => PS.World.addObject(S, spec);            // null = Grenze je Ort, dann eben nicht
  const weg = (S, o) => PS.World.removeObject(S, o.id);
  // Objekt in einen anderen Typ verwandeln (gleiche id, gleiche Mitte)
  function tauschen(S, o, type) {
    const t0 = typ(o.type), t1 = typ(type);
    const spec = { id: o.id, type, loc: o.loc, level: o.level, x: Math.max(0, Math.round(o.x + ((t0 ? t0.w : 0) - (t1 ? t1.w : 0)) / 2)) };
    weg(S, o);
    return neu(S, spec);
  }

  // ---------------------------------------------------------------------------
  // Anbau bauen
  const gebaut = (S, n) => !!daten(S).gebaut[n - 1];
  function naechsteStufe(S) {
    const d = daten(S);
    if (!d.gebaut[0]) return 1;
    if (!d.gebaut[1]) return 2;
    return 0;
  }
  const stufeVonOrt = (loc) => (loc === ANBAU ? 1 : loc === KINDER ? 2 : 0);
  const imBau = (S, n) => daten(S).bau.some((b) => b.stufe === n);

  /**
   * Bauarbeiten beginnen (5 s, dann fertig). n: Stufe 1/2 oder 0 = die nächste; o: die Baustelle (Schild).
   * Geld: Preis tune.preis<n> über PS.Wallet; reicht es nicht, kommt der Anbau auf den Wunschzettel.
   * @param {{gratis?: boolean}} [opts]
   * @returns {boolean|string} true = begonnen, 'wunsch' = Münzen reichen nicht, false = nichts zu tun
   */
  function bauen(S, n, o, opts) {
    const d = daten(S);
    if (!n && o && stufeVonOrt(o.loc)) n = stufeVonOrt(o.loc);
    n = n || naechsteStufe(S);
    if (!STUFEN[n] || d.gebaut[n - 1] || imBau(S, n)) return false;
    const preis = n === 1 ? tune.preis1 : tune.preis2;
    if (!(opts && opts.gratis) && preis > 0) {
      if (!PS.Wallet.canPay(S, preis) || !PS.Wallet.pay(S, preis, { why: ID })) {
        PS.Wallet.wish(S, { type: BAUSTELLE });
        return 'wunsch';
      }
    }
    d.bau.push({ obj: o ? o.id : null, stufe: n, rest: tune.bauzeit, fx: 0 });
    if (o) {
      o.state.bau = 0.02;
      ton(S, T_BAGGER, o);
      effekt(S, o, ID + ':staub', 6, { spread: 10, vy: -26, life: 1.2 });
    }
    PS.emit(ID + ':baubeginn', { S, stufe: n, o: o || null });
    return true;
  }

  // Bauarbeiten abschließen: Schild wird Tür (Garten) bzw. verschwindet (Anbau), Möbel erscheinen
  function fertig(S, n, objId) {
    const d = daten(S), st = STUFEN[n];
    d.gebaut[n - 1] = true;
    const o = objId ? objById(S, objId) : null;
    if (o && o.loc !== st.loc) {
      o.state.bau = 0;
      const tuer = tauschen(S, o, st.tuer);
      if (tuer) { effekt(S, tuer, 'sparkle', 10, { spread: 10 }); tuer.state.open = 1.6; }
    }
    // Schilder im Anbau selbst räumen (funkelnd)
    const alt = [];
    for (const x of S.objects) if (x.type === BAUSTELLE && x.loc === st.loc) alt.push(x);
    for (const x of alt) { effekt(S, x, 'sparkle', 8, { spread: 12 }); weg(S, x); }
    const wohnraum = PS.Packs.api('wohnraum');
    const moebel = wohnraum ? wohnraum.grundausstattung(S, n, st.moebel) : st.moebel;
    for (const m of moebel) {
      if (objById(S, m.id)) continue;
      const neuO = neu(S, { id: m.id, type: m.type, loc: st.loc, level: 0, x: m.x });
      if (neuO) { neuO.state.wiggle = 0.6; effekt(S, neuO, 'sparkle', 5, { spread: 8 }); }
    }
    ton(S, T_FERTIG, o || { loc: st.loc });
    for (const c of S.chars) {
      const loc = PS.Sim.locOf(c);
      if (loc === PS.Loc.home || istUnterraum(loc)) PS.Feelings.cause(S, c, 'gluecklich', { staerke: 2, quelle: ID });
    }
    PS.emit(ID + ':gebaut', { S, stufe: n, loc: st.loc });
  }

  /** Stufe n sofort fertig bauen (Elternmenü, Tests). @returns {boolean} */
  function fertigBauen(S, n) {
    const d = daten(S);
    n = n || naechsteStufe(S);
    if (!STUFEN[n] || d.gebaut[n - 1]) return false;
    let objId = null;
    for (let i = d.bau.length - 1; i >= 0; i--) if (d.bau[i].stufe === n) { objId = d.bau[i].obj; d.bau.splice(i, 1); }
    fertig(S, n, objId);
    return true;
  }

  // Bauarbeiten weiterführen (echte Zeit, damit es auch in der Pause fertig wird). Ohne Allokation außer am Ende.
  function bauTick(S, step) {
    const d = S.ext && S.ext[ID];
    if (!d || !d.bau || !d.bau.length) return;
    for (let i = d.bau.length - 1; i >= 0; i--) {
      const b = d.bau[i];
      b.rest -= step;
      b.fx -= step;
      const o = b.obj ? objById(S, b.obj) : null;
      if (o) o.state.bau = U.clamp(1 - b.rest / tune.bauzeit, 0.02, 1);
      if (b.fx <= 0 && o) {
        b.fx = 0.7;
        const hammer = Math.floor(b.rest / 0.7) % 2 === 0;
        ton(S, hammer ? T_HAMMER : T_BAGGER, o, { volume: 0.7 });
        effekt(S, o, ID + ':staub', 3, { spread: 10, vy: -22, life: 1.1 });
      }
      if (b.rest <= 0) {
        d.bau.splice(i, 1);
        fertig(S, b.stufe, b.obj);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Gerümpelkiste: Überraschung (Teddy, Hut, Ball, Feder) oder eine Münze (höchstens tune.muenzenProTag am Tag)
  function fund(S, o, c) {
    const d = daten(S);
    const geld = PS.Wallet.enabled(S) && d.muenzen < tune.muenzenProTag;
    let was = U.pick(FUNDE);
    if (was === ID + ':muenze' && !geld) was = FUNDE[U.randi(0, 3)];
    o.state.open = 1.6;
    o.state.wiggle = 0.8;
    d.funde++;
    const r = rect(o);
    if (sichtbar(S, o.loc)) {
      PS.Sim.puff(S, o.loc, was, r.x + r.w / 2, r.y, 1, { vy: -60, vx: 8, g: 150, life: 1.8, floor: floorOf(o) - 1 });
      PS.Sim.puff(S, o.loc, 'sparkle', r.x + r.w / 2, r.y - 2, 5, { spread: 7 });
    }
    ton(S, T_KISTE, o);
    ton(S, 'sparkle', o, { pitch: 1.1, volume: 0.7 });
    if (was === ID + ':muenze') {
      d.muenzen++;
      PS.Wallet.earn(S, 1, { at: o, why: 'fund' });
    }
    if (c) {
      PS.Feelings.cause(S, c, 'aufgeregt', { staerke: 2, quelle: ID });
      PS.Sim.say(c, 'excited', 2);
    }
    PS.emit(ID + ':fund', { S, c: c || null, o, was });
    return was;
  }

  // Werkbank: ein Vogelhaus ist fertig. Steht es noch nicht zu oft herum, kommt es als Ding neben die Bank.
  function vogelhaus(S, o, c) {
    const d = daten(S);
    d.voegel++;
    const T = ID + ':vogelhaus';
    let n = 0;
    for (const x of S.objects) if (x.type === T && x.loc === o.loc) n++;
    let neuO = null;
    if (n < tune.maxVogelhaus) {
      const L = PS.Loc.of(o), t = typ(o.type);
      const x = Math.min(L.width - 12, Math.round(o.x + (t ? t.w : 24) + 2 + n * 11));
      neuO = neu(S, { type: T, loc: o.loc, level: o.level, x });
      if (neuO) neuO.state.wiggle = 0.6;
    }
    effekt(S, o, 'sparkle', 8, { spread: 9, color: C.yellow });
    effekt(S, o, ID + ':span', 4, { spread: 6, vy: -20, g: 120, life: 0.9, floor: floorOf(o) - 1 });
    ton(S, 'happy', o, { volume: 0.7 });
    if (c) {
      PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
      PS.Sim.say(c, 'happy', 2);
    }
    PS.emit(ID + ':vogelhaus', { S, c: c || null, o: neuO || o });
    return neuO;
  }

  // Licht an, wenn jemand in Keller oder Dachboden kommt (warm, nie dunkel und gruselig)
  function lichtAn(S, loc) {
    for (const o of S.objects) if (o.type === ID + ':gluehbirne' && o.loc === loc && !o.state.on) o.state.on = true;
  }

  // ---------------------------------------------------------------------------
  // Spielstand
  function sanitize(d) {
    d = isObj(d) ? d : {};
    const g = Array.isArray(d.gebaut) ? d.gebaut : [];
    const int = (v, max) => { const n = Number(v); return isFinite(n) ? U.clamp(Math.floor(n), 0, max) : 0; };
    const zahl = (v, lo, hi) => { const n = Number(v); return isFinite(n) ? U.clamp(n, lo, hi) : lo; };
    const bau = [];
    if (Array.isArray(d.bau)) {
      for (const b of d.bau) {
        if (bau.length >= 2 || !isObj(b) || (b.stufe !== 1 && b.stufe !== 2) || g[b.stufe - 1] === true) continue;
        if (bau.some((x) => x.stufe === b.stufe)) continue;
        bau.push({ obj: typeof b.obj === 'string' ? b.obj : null, stufe: b.stufe, rest: zahl(b.rest, 0, 60), fx: zahl(b.fx, 0, 5) });
      }
    }
    return { gebaut: [g[0] === true, g[1] === true], muenzen: int(d.muenzen, 99), funde: int(d.funde, 1e7),
      voegel: int(d.voegel, 1e7), bau };
  }

  // ---------------------------------------------------------------------------
  // Autonomie
  function freiePlaetze(o) {
    if (!o.occ) return true;
    for (let i = 0; i < o.occ.length; i++) if (!o.occ[i]) return true;
    return false;
  }
  const darf = (t, c) => !(t.use.stages && t.use.stages.indexOf(stufeVon(c)) < 0);
  // Was lockt wen in die Unterräume (Gewicht je Typ und Stufe)
  function reiz(type, c) {
    const kind = ['kleinkind', 'kind', 'teen'].indexOf(stufeVon(c)) >= 0;
    switch (type) {
      case ID + ':geruempelkiste': return kind ? 3 : 1;
      case ID + ':werkbank': return kind ? 1.5 : 3;
      case ID + ':haengesessel': return 2;
      case ID + ':sitzsack': return kind ? 2 : 1;
      default: return 0;
    }
  }
  const zugaenglich = (S, loc) => { const n = stufeVonOrt(loc); return !n || gebaut(S, n); };

  const actions = {
    [ID + ':hinauf']: {   // Figuren besuchen von selbst Dachboden, Keller und Anbau (Kern-Schalter „Ausflüge“)
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 360,
      plan(S, c, ctx) {
        if (PS.Settings.get('kern', 'ausfluege') === false) return null;
        if (PS.Sim.locOf(c) !== PS.Loc.home) return null;
        if (ctx.phase === 'nacht' || ctx.dl < 0.5) return null;
        let best = null, bestW = 0;
        for (const o of S.objects) {
          if (!istUnterraum(o.loc) || o.held || !zugaenglich(S, o.loc)) continue;
          const t = typ(o.type);
          if (!t || !t.use || !darf(t, c) || !freiePlaetze(o)) continue;
          const w = reiz(o.type, c) * (0.6 + U.random() * 0.8);
          if (w > bestW) { bestW = w; best = o; }
        }
        if (!best) return null;
        return { score: Math.min(40, 6 + ctx.urgency(c, 'fun') * 0.25 + bestW * 3), target: best.id };
      },
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target);
        return !!o && PS.Sim.walkTo(S, c, o, { action: ID + ':hinauf', obj: o.id });
      },
      arrive(S, c, goal) {
        const o = PS.Sim.findObj(S, goal.obj);
        if (o && freiePlaetze(o)) PS.Sim.Cmd.use(S, c, o);
      },
    },
    [ID + ':zurueck']: {   // aus den Unterräumen zurück ins Haus: Bedürfnis hier nicht erfüllbar, nachts ohne Bett, lange hier
      band: 'routine', cooldown: 15,
      plan(S, c, ctx) {
        const loc = c.loc;
        if (!istUnterraum(loc)) return null;
        let need = null, low = 101;
        for (const n in c.needs) if (c.needs[n] < low) { low = c.needs[n]; need = n; }
        const hier = (pred) => {
          for (const o of S.objects) {
            if (o.loc !== loc || o.held) continue;
            const t = typ(o.type);
            if (t && t.use && pred(t.use, t)) return true;
          }
          return false;
        };
        const erfuellt = (n) => hier((u) => (u.ads && u.ads[n] > 0) || u.need === n);
        if (need && low < 30 && !erfuellt(need)) return { score: low < 20 ? 95 : 80, target: loc };
        if ((ctx.phase === 'nacht' || ctx.dl < 0.35) && !hier((u, t) => u.pose === 'lie' || (t.tags && t.tags.indexOf('bett') >= 0))) return { score: 70, target: loc };
        // Je länger hier, desto eher zurück (schlägt bald das Schlendern); nach tune.verweilen sicher
        const seit = c.ext && c.ext[ID] && c.ext[ID].seit, da = typeof seit === 'number' ? jetzt(S) - seit : 0;
        if (da > tune.verweilen) return { score: 35, target: loc };
        return da > 20 ? { score: 4 + da / 5, target: loc, band: 'wunsch' } : null;
      },
      run(S, c, plan) {
        const r = RUECK[plan.target] || { level: 0, x: 200 };
        return PS.Sim.walkTo(S, c, { loc: PS.Loc.home, level: r.level, x: r.x }, { action: ID + ':zurueck' });
      },
      arrive(S, c) { if (c.ext && c.ext[ID]) delete c.ext[ID]; },
    },
  };

  // ---------------------------------------------------------------------------
  // Töne (Spitze: Geräte ≤ 0,30, Höhepunkt ≤ 0,20, Klick ≤ 0,25; 03 §4.2)
  const sounds = {
    [T_HAMMER](A, c, d, t, p, v) {   // zwei weiche Holzschläge
      let end = t;
      for (let i = 0; i < 2; i++) {
        const s = t + i * 0.16, q = p * A.rnd(0.95, 1.05);
        A.N(c, d, s, { f: 1700 * q, q: 2.2, a: 0.002, r: 0.04, v: 0.35 * v });
        end = A.T(c, d, s, { w: 'triangle', f: 420 * q, f2: 260 * q, gl: 0.06, a: 0.002, r: 0.09, v: 0.34 * v });
      }
      return end;
    },
    [T_BAGGER](A, c, d, t, p, v) {   // freundliches Brummen mit Klappern
      A.T(c, d, t, { w: 'triangle', f: 150 * p, f2: 190 * p, gl: 0.5, a: 0.08, h: 0.3, r: 0.3, v: 0.3 * v, trem: [11, 0.4] });
      return A.N(c, d, t + 0.05, { ft: 'bandpass', f: 900 * p, q: 1.4, a: 0.06, h: 0.25, r: 0.25, v: 0.18 * v, trem: [14, 0.6] });
    },
    [T_LEITER](A, c, d, t, p, v) {   // Sprossen: drei kleine Tock
      let end = t;
      for (let i = 0; i < 3; i++) end = A.T(c, d, t + i * 0.12, { f: (520 + i * 60) * p, f2: 380 * p, gl: 0.05, a: 0.002, r: 0.07, v: 0.28 * v });
      return end;
    },
    [T_LUKE](A, c, d, t, p, v) {     // Klappe: leises Knarzen, dann ein weiches Klack
      A.T(c, d, t, { w: 'sawtooth', f: 210 * p, f2: 300 * p, gl: 0.3, a: 0.04, h: 0.12, r: 0.16, v: 0.12 * v, bp: 900, fq: 2.5, trem: [24, 0.7] });
      A.N(c, d, t + 0.34, { ft: 'lowpass', f: 420, a: 0.004, r: 0.09, v: 0.4 * v });
      return A.T(c, d, t + 0.34, { f: 180 * p, f2: 90 * p, gl: 0.09, a: 0.003, r: 0.12, v: 0.3 * v });
    },
    [T_GLAS](A, c, d, t, p, v) {     // Gläser klimpern
      let end = t;
      const fs = [1900, 2400, 2150];
      for (let i = 0; i < 3; i++) end = A.T(c, d, t + i * 0.07 + A.rnd(0, 0.02), { f: fs[i] * p, a: 0.002, r: 0.25, v: 0.12 * v });
      return end;
    },
    [T_FERTIG](A, c, d, t, p, v) {   // kleine Fanfare, hell statt laut
      const n = [523, 659, 784, 1047];
      let end = t;
      for (let i = 0; i < 4; i++) end = A.T(c, d, t + i * 0.12, { w: 'triangle', f: n[i] * p, a: 0.005, h: 0.05, r: i === 3 ? 0.5 : 0.15, v: 0.3 * v });
      return end;
    },
    [T_KISTE](A, c, d, t, p, v) {    // Truhendeckel knarzt freundlich
      A.T(c, d, t, { w: 'sawtooth', f: 260 * p, f2: 420 * p, gl: 0.35, a: 0.05, h: 0.1, r: 0.2, v: 0.14 * v, bp: 1100, fq: 3, trem: [28, 0.8] });
      return A.T(c, d, t + 0.36, { w: 'triangle', f: 880 * p, f2: 1320 * p, gl: 0.08, a: 0.004, r: 0.18, v: 0.2 * v });
    },
    [T_PLOPP](A, c, d, t, p, v) {    // Sitzsack plumpst
      A.N(c, d, t, { ft: 'lowpass', f: 600 * p, f2: 250 * p, gl: 0.2, a: 0.01, r: 0.25, v: 0.45 * v });
      return A.T(c, d, t, { f: 200 * p, f2: 110 * p, gl: 0.18, a: 0.005, r: 0.2, v: 0.3 * v });
    },
  };

  // ---------------------------------------------------------------------------
  // Partikel als HD-Bilder (plan/04 §5.7): Frame p.<name> aus art/ausbau.json, der Kern zeichnet es mittig bzw. am
  // Pivot auf (x, y) (Staub und Span: linke obere Ecke wie früher A.R(x, y, …), Funde: Pivot = alte Mitte).
  const particles = {};
  for (const n of ['staub', 'span', 'teddy', 'hut', 'ball', 'feder', 'muenze']) particles[ID + ':' + n] = 'p.' + ID + ':' + n;

  // ---------------------------------------------------------------------------
  // Pose: an der Werkbank hämmern (Arm 1,5 Hz, Hammer in der rechten Hand)
  const HAMMER_BILD = 'pose.' + HAEMMERN + '.over';
  const poses = {
    [HAEMMERN]: {
      face: 'happy',
      arms(t) { return [0, Math.floor(t * 3) % 2]; },
      // Hammer an der rechten Hand: HD-Bild pose.ausbau:haemmern.over (Pivot = Hand), sonst wie früher zwei Rechtecke
      overlay(S, c, F) {
        const h = F.handR;
        if (!h) return;
        if (PS.Sprites && PS.Sprites.drawable(HAMMER_BILD)) { PS.Art.spr(HAMMER_BILD, h.x, h.y); return; }
        const x = Math.round(h.x), y = Math.round(h.y);
        PS.Art.R(x, y - 4, 1, 5, C.woodDark);
        PS.Art.R(x - 1, y - 5, 3, 2, C.greyDark);
      },
      fx: { every: 1.3, run(S, c, o) {   // Späne fliegen, leises Klopfen (nur im sichtbaren Ort)
        effekt(S, o, ID + ':span', 2, { spread: 5, vy: -22, g: 120, life: 0.8, floor: floorOf(o) - 1 });
        ton(S, T_HAMMER, o, { volume: 0.5, pitch: U.rand(0.9, 1.1) });
      } },
    },
  };

  const api = {
    gebaut, naechsteStufe, bauen, fertigBauen, fund, vogelhaus, istUnterraum,
    orte: () => ORTE.slice(),
    bereich: (name) => (BEREICHE[name] ? Object.assign({}, BEREICHE[name]) : null),
    // für die Dateien dieses Packs (10-orte.js, 20-typen.js); andere Packs nutzen nur die Funktionen oben
    _intern: { ID, ORTE, STUFEN, BAUSTELLE, DACH, KELLER, ANBAU, KINDER, T_HAMMER, T_LEITER, T_LUKE, T_GLAS, T_KISTE,
      T_PLOPP, HAEMMERN, tune, rect, floorOf, ton, effekt, daten, objById, imBau },
  };

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Dachboden, Keller & Anbau', canDisable: true,
    requires: ['grundhaus'], optional: ['geld', 'gefuehle', 'charakter', 'einrichten'],
    actions, sounds, particles, poses, tune, api,

    on: {
      dayStart(e) { daten(e.S).muenzen = 0; },
      locationEnter(e) {
        const c = e.e;
        if (!c || !c.needs) return;
        if (istUnterraum(e.to)) {
          (c.ext || (c.ext = {}))[ID] = { seit: jetzt(e.S) };
          if (e.to === KELLER || e.to === DACH) lichtAn(e.S, e.to);
        } else if (c.ext && c.ext[ID]) delete c.ext[ID];
      },
      travelStart(e) {   // die Klappleiter klappt herunter, Türen gehen auf, wenn jemand hindurchgeht
        if (!e.via) return;
        const o = objById(e.S, e.via);
        if (o && o.type.indexOf(ID + ':') === 0) { o.state.open = 2; ton(e.S, o.type === ID + ':dachleiter' ? T_LEITER : 'door', o, { volume: 0.6 }); }
      },
    },

    filters: {
      travelAllowed(v, e) {   // in den Anbau erst, wenn er gebaut ist (das Kind sieht nur ein Winken)
        if (!v || !e || !e.S) return v;
        const n = stufeVonOrt(e.to);
        return n ? gebaut(e.S, n) : v;
      },
    },

    tick(S, dt, realDt) { bauTick(S, typeof realDt === 'number' ? realDt : dt); },

    loaded(S) {   // Bauarbeiten aus dem Spielstand weiterzeigen (state.bau ist Laufzeit-Bild)
      const d = daten(S);
      for (const b of d.bau) {
        const o = b.obj ? objById(S, b.obj) : null;
        if (o) o.state.bau = U.clamp(1 - b.rest / tune.bauzeit, 0.02, 1);
      }
    },

    save: { sanitize },

    ui: {
      parentMenu: [{
        id: ID + ':fertig', label: 'Anbau sofort fertig bauen (ohne Münzen)', order: 60,
        run(S) {
          let n = 0;
          while (naechsteStufe(S) && n < 2) { fertigBauen(S, naechsteStufe(S)); n++; }
          return n ? 'Der Anbau ist fertig.' : 'Der Anbau war schon fertig.';
        },
      }],
    },
  });
})(globalThis.PS = globalThis.PS || {});
