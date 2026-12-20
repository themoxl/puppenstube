// Puppenstube – Autonomie: was eine Figur von sich aus als Nächstes tut (PS.Sim.Autonomy, 02 §4.7). Spur A.
// Bausteine aus 20-sim.js werden zur Laufzeit über PS.Sim nachgeschlagen.
//
// Nutzwert-Auswahl über Aktionen aus PS.R.actions (Kern und Packs). Je Entscheidung einer Figur:
//   1. plan(S, c, ctx) aller Aktionen, die ihre Lebensphase (action.stages) und Abklingzeit (action.cooldown,
//      Spielsekunden je Figur, c._cd) zulassen. null = geht nicht, sonst { score, target?, band? }.
//   2. score über 100 → 100, mal PS.Tuning.actions[id] (Standard 1), dann Filter actionScore ({S, c, action, target});
//      die Filter zusammen höchstens ×3, das Ergebnis höchstens 100 (Kernpflege K5).
//      Pläne mit score ≤ 0 fallen weg. band: plan.band (z. B. kern:objekt im Notfall), sonst action.band,
//      sonst 'wunsch'.
//   3. Das höchste Band mit einem Plan gewinnt (notfall > routine > wunsch). Im Band notfall der beste Plan,
//      sonst gewichtet zufällig unter allen Plänen ≥ 0,6 · bester, Gewicht score².
//   4. run(S, c, plan, ctx); false (oder ein Fehler) = nicht geklappt, dann der nächste (höchstens 3 Versuche).
//      Bei Erfolg: Abklingzeit, Ereignis actionChosen { S, c, action, score }.
// ctx = { dl, phase, loc, L, objects, chars, pets (alle im Ort der Figur), urgency(c, need), nearest(c, pred, {free}) }.
//   urgency: 0..100 = ((100 − v)/100)² · 100 (0 für Bedürfnisse anderer Lebensphasen).
//   nearest: nächstes Objekt im Ort der Figur mit pred(o); free (Standard true): nur Objekte, die sie jetzt
//   benutzen kann (Platz frei, Lebensphase, Filter objectAvailable); Objekte ohne use gelten als frei.
// Einträge: PS.Sim.Autonomy.rank(S, c) → [{ id, band, score, target, plan }] (Gewinner-Band zuerst, dann score),
// decide(S, c) → Name der gestarteten Aktion oder null, runAction(S, c, id, target, { fromUser }) → boolean
// (Rad und Bildtafeln: run mit { score: 0, target, fromUser }; ohne Abklingzeit-Prüfung).
// Grundaktionen des Kerns (Pack kern, hier registriert, weil sie Sim-Bausteine brauchen):
//   kern:objekt     jedes Objekt mit use: Σ ads[n]/10 · urgency(n) · weight(n) · appeal · Vorrang (use.prefer,
//                   sonst ×0,3) / (1 + Weg/200) + Rauschen 0–8; ein Bedürfnis unter 20 → Band notfall, unter
//                   seinem low (35) → Band routine (je nur Objekte, die es auffüllen; so geht niemand hungrig ins
//                   Bett). Möbel ohne ads (Kleiderschrank) wählt niemand von selbst.
//   kern:schlafen   nachts (Tageslicht < 0,35, Energie < 95) ins nächste Bett (Tag bett oder Schlafpose), Band routine
//   kern:plaudern   zu einer freien Figur im selben Ort, die nichts dringend braucht, dann Gespräch (Spaß +14)
//   kern:streicheln zu einem Tier im selben Ort, dann streicheln (Spaß +15, Ereignis petPetted)
//   kern:schlendern irgendwohin im Ort, manchmal ins andere Stockwerk (immer möglich, wenig Wert)
//   kern:heimweg    wer nicht in der Ortsgruppe seines Zuhauses ist (c.home, Spur E), geht nachts heim und wenn
//                   ein Bedürfnis unter 25 ist, das der Ort nicht auffüllt; Gäste (home null) gehen (PS.Life.leave).
//                   Kein Kind allein (03 §6.1): die Kleinen desselben Zuhauses im Ort gehen mit, ein Kleines nimmt
//                   eine Große seines Zuhauses mit (plan.ids, PS.Loc.travelGroup)
//   kern:umarmen    (A4) Grundreaktion beim Zusammenbringen zweier Figuren (25-dinge.js); autonom selten: wer
//                   nichts dringend braucht, tröstet eine traurige Figur, die gerade steht. target: Figur-id oder
//                   { id, bump } (Freundschaft, Standard +2). Nah genug → sofort, sonst erst hingehen.
//   kern:handding   (A4) die Figur benutzt ihr Hand-Ding (PS.Sim.useItem), wenn dessen use.ads ein Bedürfnis unter
//                   seinem low auffüllt (unter 20: Band notfall). Ohne Weg, deshalb ×1,5.
//   kern:streicheln hat seit A4 auch done: nach einem Warten (Tier auf eine Figur fallen gelassen) streicheln.
//   kern:zustand    (A5, registriert in 27-zustaende.js) eine Figur mit Zustand (seek) sucht ein Heilmittel:
//                   Hand-Ding mit itemTag benutzen oder ins nächste freie Objekt mit objTag (Bett), Band routine.
// Welle B5 (Aufsicht): kern:heimweg auch abends (ab 18:30, ab 19 Uhr score 90: Gäste vor 20 Uhr weg) und für Große,
//   deren Kleine daheim allein sind (score 70); Gäste gehen nicht als letzte Große bei Kleinen, Gastkinder gehen mit
//   einer großen Gastfigur; Filter bleibtUeberNacht {S, c} → true hält c über Nacht (Packs). kern:abholen (Große
//   holen ein Kleines ihres Zuhauses, das woanders ohne Große der Familie ist; abends immer). kern:notschlaf (nachts
//   ohne freies Bett: Sofa/Sitzsack/Schlafplatz drinnen oder Decke am Boden, Pose lie, Energie +5/s im tickSlow).
//   Nachtruhe: 21–6 Uhr fallen Pläne im Band wunsch weg, deren Ziel-Objekt draußen oder laut ist (turnOn, Radio,
//   Fernseher, Musik, Schaukel, Garten); Aktionen mit nachts: true sind ausgenommen. Tiere fern von daheim ohne
//   Familie tapsen bei nightStart heim. PS.Sim.Autonomy.bettenFehlen(S, home?) für die Möbelkiste.
// Abklingzeiten zählen seit A5 Spielzeit (PS.Sim.gameNow): In der Pause laufen sie nicht ab.
(function (PS) {
  'use strict';
  const U = PS.U;
  const Sim = (PS.Sim = PS.Sim || {});
  const I = () => Sim._internal;
  const BANDS = ['notfall', 'routine', 'wunsch'];
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const hasFilter = (name) => PS.Events.count(name, 'filter') > 0;
  const T = () => PS.R.types;
  const locOf = (e) => Sim.locOf(e);
  const groupOf = (id) => (PS.Loc.groupOf ? PS.Loc.groupOf(id) : id);
  const NOT_HERE = { held: 1, fall: 1, carried: 1, travel: 1 };

  // ---------------------------------------------------------------------------
  // Kontext einer Entscheidung
  function urgency(c, need) {
    const v = c.needs[need];
    if (!isNum(v) || !Sim.needApplies(c, need)) return 0;
    const d = (100 - v) / 100;
    return d * d * 100;
  }

  const typeBlocked = (o) => { const id = PS.Packs.owner('types', o.type); return !!id && PS.Packs.blocked(id); };

  // Kann die Figur das Objekt jetzt benutzen? (Typ mit use, Pack nicht in Quarantäne, nicht getragen,
  // Lebensphase darf, Platz frei, Filter objectAvailable)
  function canUse(S, c, o) {
    if (o.held || !I().usable(o)) return false;
    if (!I().stageMayUse(c, T()[o.type].use)) return false;
    if (I().freeSlotOf(o) < 0) return false;
    if (hasFilter('objectAvailable') && !PS.filter('objectAvailable', true, { S, c, o })) return false;
    return true;
  }

  function context(S, c) {
    const here = locOf(c), L = PS.Loc.of(c);
    const objects = [], chars = [], pets = [];
    for (const o of S.objects) if (locOf(o) === here) objects.push(o);
    for (const x of S.chars) if (locOf(x) === here) chars.push(x);
    const all = PS.Pets.list(S);
    for (let i = 0; i < all.length; i++) if (locOf(all[i]) === here) pets.push(all[i]);
    return {
      dl: PS.Cal.daylight(S), phase: PS.Cal.phase(S), loc: here, L, objects, chars, pets, urgency,
      /**
       * Nächstes Objekt im Ort von who, für das pred(o) gilt (getragene nie).
       * @param {{free?: boolean}} [opts]  free (Standard true): nur Objekte, die who jetzt benutzen kann
       */
      nearest(who, pred, opts) {
        const free = !opts || opts.free !== false;
        const at = locOf(who), Lw = PS.Loc.of(who);
        let best = null, bd = Infinity;
        for (const o of S.objects) {
          const t = T()[o.type];
          if (!t || o.held || locOf(o) !== at || typeBlocked(o)) continue;
          if (pred && !pred(o)) continue;
          if (free && t.use && !canUse(S, who, o)) continue;
          const d = Lw.distance(who.level, who.x, o.level, o.x + t.w / 2);
          if (d < bd) { bd = d; best = o; }
        }
        return best;
      },
    };
  }

  // ---------------------------------------------------------------------------
  // Bewerten, wählen, starten
  const hookCall = (owner, self, fn, where, a, b, c, d) => I().hook(owner, self, fn, where, a, b, c, d);
  const actionOwner = (id) => PS.Packs.owner('actions', id);

  /**
   * Bewertete Pläne einer Figur: [{ id, band, score, target, plan }], Gewinner-Band zuerst, darin nach score.
   * Ändert den Zustand nicht (nur der Spielzufall läuft weiter, z. B. für Rauschen in den Plänen).
   */
  function rank(S, c, ctx) {
    if (PS.Regie.controls(S, c)) return [];
    ctx = ctx || context(S, c);
    const out = [];
    const stage = PS.Life.stage(c);
    const acts = PS.R.actions;
    let i = 0;
    for (const id of Object.keys(acts)) {
      const a = I().actionDef(id);
      if (!a || (a.stages && a.stages.indexOf(stage) < 0)) continue;
      if (c._cd && c._cd[id] > Sim.gameNow(S)) continue;
      const p = hookCall(actionOwner(id), a, a.plan, 'actions.plan', S, c, ctx);
      if (!p || typeof p !== 'object' || !isNum(p.score) || p.score <= 0) continue;
      let score = Math.min(100, p.score);
      const tune = PS.Tuning.actions[id];
      if (isNum(tune) && tune >= 0) score *= tune;
      if (hasFilter('actionScore')) {
        // Kernpflege K5: alle Filter zusammen höchstens ×3; e.target = Ziel des Plans (Wunsch gefuehle, charakter)
        const before = score;
        score = PS.filter('actionScore', score, { S, c, action: id, target: p.target === undefined ? null : p.target });
        if (isNum(score) && score > before * 3) score = before * 3;
      }
      if (!isNum(score) || score <= 0) continue;
      if (score > 100) score = 100;                                  // Kernpflege K5: Ergebnis höchstens 100
      const band = BANDS.indexOf(p.band) >= 0 ? p.band : BANDS.indexOf(a.band) >= 0 ? a.band : 'wunsch';
      if (band === 'wunsch' && ctx.phase === 'nacht' && !nachtsRuhig(S, a, p.target)) continue;   // B5: Nachtruhe
      out.push({ id, band, score, target: p.target === undefined ? null : p.target, plan: p, i: i++ });
    }
    out.sort((x, y) => BANDS.indexOf(x.band) - BANDS.indexOf(y.band) || y.score - x.score || x.i - y.i);
    return out;
  }

  // Gewinner wählen: höchstes Band; notfall → bester, sonst gewichtet zufällig (score², alle ≥ 0,6 · bester)
  function choose(list) {
    if (!list.length) return null;
    const top = list[0].band, best = list[0].score;
    if (top === 'notfall') return list[0];
    let sum = 0, n = 0;
    while (n < list.length && list[n].band === top && list[n].score >= 0.6 * best) { sum += list[n].score * list[n].score; n++; }
    let r = U.random() * sum;
    for (let k = 0; k < n; k++) {
      r -= list[k].score * list[k].score;
      if (r < 0) return list[k];
    }
    return list[n - 1];
  }

  // Aktion starten: run(S, c, plan, ctx); false oder Fehler = nicht geklappt
  function start(S, c, id, plan, ctx, score) {
    const a = I().actionDef(id);
    if (!a) return false;
    let ok;
    try { ok = a.run.call(a, S, c, plan, ctx); } catch (err) { PS.Packs.fail(actionOwner(id), err, 'actions.run'); ok = false; }
    if (ok === false) return false;
    if (isNum(a.cooldown) && a.cooldown > 0) (c._cd || (c._cd = {}))[id] = Sim.gameNow(S) + a.cooldown;
    PS.emit('actionChosen', { S, c, action: id, score });
    return true;
  }

  /** Einen Plan wählen und starten. @returns {string|null} Name der gestarteten Aktion */
  function decide(S, c) {
    if (!S || !c || NOT_HERE[c.mode] || PS.Regie.controls(S, c)) return null;
    const ctx = context(S, c);
    const list = rank(S, c, ctx);
    for (let tries = 0; tries < 3 && list.length; tries++) {
      const p = choose(list);
      if (start(S, c, p.id, p.plan, ctx, p.score)) return p.id;
      list.splice(list.indexOf(p), 1);
    }
    return null;
  }

  /**
   * Eine bestimmte Aktion starten (Miteinander-Rad, Bildtafeln): run(S, c, { score: 0, target, fromUser }, ctx).
   * Lebensphase muss passen; die Abklingzeit gilt nicht (beginnt aber danach). fromUser: die Figur wartet danach
   * wie nach einem Befehl des Kindes, bevor sie selbst wieder entscheidet.
   * @param {{fromUser?: boolean}} [opts]
   * @returns {boolean} gestartet
   */
  function runAction(S, c, id, target, opts) {
    const a = I().actionDef(id);
    if (!a || !S || !c || S.chars.indexOf(c) < 0) return false;
    if (a.stages && a.stages.indexOf(PS.Life.stage(c)) < 0) return false;
    const fromUser = !!(opts && opts.fromUser);
    const plan = { score: 0, target: target === undefined ? null : target, fromUser };
    // Kernpflege K4: Reisen, die eine vom Kind gewünschte Aktion beim Start auslöst, gelten als fromUser
    const prev = S._kernWunsch;
    if (fromUser) S._kernWunsch = true;
    let ok;
    try { ok = start(S, c, id, plan, context(S, c), 0); } finally { S._kernWunsch = prev; }
    if (!ok) return false;
    if (fromUser) c.cmdT = 0;
    return true;
  }

  // ---------------------------------------------------------------------------
  // Grundaktionen des Kerns
  const W_DIST = 200;
  const near = (L, c, level, x) => 1 / (1 + L.distance(c.level, c.x, level, x) / W_DIST);
  const prefers = (c, u) => !u.prefer || u.prefer.indexOf(PS.Life.stage(c)) >= 0;
  function appeal(S, c, o, u) {
    if (!u.appeal) return 1;
    const v = hookCall(PS.Packs.owner('types', o.type), u, u.appeal, 'use.appeal', S, c, o);
    return isNum(v) && v >= 0 ? v : 1;
  }
  const spot = (o) => I().spotX(o, Math.max(0, I().freeSlotOf(o)));
  // Braucht die Figur gerade dringend etwas (ein Bedürfnis ihrer Phase unter 20)? Dann stört man sie nicht.
  function needy(c) {
    for (const n of PS.NEEDS) if (c.needs[n] < 20 && Sim.needApplies(c, n)) return true;
    return false;
  }
  const isBed = (o, u) => PS.World.hasTag(o, 'bett') || !!Sim.poseDef(u.pose).sleep;

  // Bettenvergabe (QA): Wer hier wohnt, geht vor Gästen; wer das Bett bevorzugt (use.prefer), vor den anderen; im
  // Bett für mehrere (Doppelbett) die Erwachsenen vor Teens. Ein Bett ist für c reserviert, wenn nicht mehr Plätze
  // frei sind, als Figuren mit Vorrang hier noch ohne Bett sind (müde genug, nicht schon in einem Bett oder auf dem
  // Weg dorthin). So schläft der Übernachtungsgast nicht im Kinderbett und die neue Figur nicht in Papas Hälfte.
  const residentHere = (S, x) => !!(PS.Life && PS.Life.atHome && PS.Life.atHome(S, x));
  const ELTERN = ['erwachsen', 'senior'];
  const bedRank = (S, x, u) => (residentHere(S, x) ? 2 : 0) + (prefers(x, u) ? 1 : 0) +
    (Array.isArray(u.slots) && u.slots.length > 1 && ELTERN.indexOf(PS.Life.stage(x)) >= 0 ? 0.5 : 0);
  function inBed(S, x) {
    const id = x.mode === 'use' && x.use ? x.use.objId : x.goal ? x.goal.objId : null;   // liegt oder geht hin
    const o = id != null ? Sim.findObj(S, id) : null;
    return !!o && !!T()[o.type] && !!T()[o.type].use && isBed(o, T()[o.type].use);
  }
  function bedReserved(S, c, o, u, ctx) {
    const mine = bedRank(S, c, u);
    let need = 0;
    for (const x of ctx.chars) {
      if (x === c || x.mode === 'travel' || bedRank(S, x, u) <= mine || !I().stageMayUse(x, u)) continue;
      if (!Sim.needApplies(x, 'energy') || !(x.needs.energy < 95) || inBed(S, x)) continue;
      need++;
    }
    if (!need) return false;
    const slots = (Array.isArray(u.slots) && u.slots.length) || 1;
    let used = 0;
    for (let i = 0; i < slots; i++) if (o.occ && o.occ[i]) used++;
    return slots - used <= need;
  }

  // Ein Möbel benutzen: der Plan nennt das Objekt (target = id), run reserviert den Platz und geht hin
  function useRun(action) {
    return function (S, c, plan) {
      const o = typeof plan.target === 'string' ? Sim.findObj(S, plan.target) : null;
      return !!o && I().goUse(S, c, o, !!plan.fromUser, action);
    };
  }

  // kern:heimweg mit Familie (03 §6.1, kein Kind allein): Wer heimgeht, nimmt die Kleinen seines Zuhauses aus der
  // Ortsgruppe mit; ein Kleines geht mit einer Großen seines Zuhauses, die hier ist (allein darf es nicht, B5).
  // Tiere desselben Zuhauses am Ort laufen mit (B5, familie-7).
  const KLEIN = ['baby', 'kleinkind', 'kind'], GROSS = ['teen', 'erwachsen', 'senior'];
  const STILL = { travel: 1, carried: 1, held: 1, fall: 1 };          // reist nicht in einer Gruppe mit
  const homeOfX = (x) => (PS.Life && PS.Life.homeOf ? PS.Life.homeOf(x) : x.home);
  function heimGruppe(S, c, home, ctx) {
    const hg = groupOf(home), klein = KLEIN.indexOf(c.stage) >= 0, here = groupOf(ctx.loc);
    const ids = [c.id];
    let gross = !klein;
    for (const x of S.chars) {
      if (x === c || STILL[x.mode] || x._leave || groupOf(locOf(x)) !== here) continue;
      const h = homeOfX(x);
      if (h == null || groupOf(h) !== hg) continue;
      if (KLEIN.indexOf(x.stage) >= 0) ids.push(x.id);
      else if (!gross && GROSS.indexOf(x.stage || 'erwachsen') >= 0) { ids.push(x.id); gross = true; }
    }
    for (const p of ctx.pets) if (!STILL[p.mode] && p.home != null && groupOf(p.home) === hg) ids.push(p.id);
    return ids;
  }

  // ---------------------------------------------------------------------------
  // Aufsicht, Heimweg, Abholen, Notschlafplatz, Nachtruhe (Welle B5)
  //   Filter bleibtUeberNacht {S, c} → true: c bleibt über Nacht, wo es ist (kein kern:heimweg, kein Abholen);
  //   für Übernachtungen der Packs. Ohne Filter gehen Gäste und Besucher ab 18:30 heim (ab 19 Uhr dringend),
  //   also vor 20 Uhr.
  const ABEND_HEIM = 18 * 60 + 30, SPAET_HEIM = 19 * 60;
  // 0 = Tag, 1 = abends heim (ab 18:30), 2 = spät oder Nacht (ab 19 Uhr, Tageslicht unter 0,35)
  function heimZeit(S, dl) {
    if (dl < 0.35) return 2;
    const t = PS.Cal.time(S), m = t.h * 60 + t.m;
    return m >= SPAET_HEIM ? 2 : m >= ABEND_HEIM ? 1 : 0;
  }
  const bleibt = (S, c) => hasFilter('bleibtUeberNacht') && PS.filter('bleibtUeberNacht', false, { S, c }) === true;
  const entOf = (S, id) => Sim.findChar(S, id) || (PS.Pets.find ? PS.Pets.find(S, id) : null);
  const entsOf = (S, ids) => { const out = []; for (const id of ids) { const e = entOf(S, id); if (e) out.push(e); } return out; };
  // Gruppe, in der x ist oder in die x unterwegs ist
  const groupNowOf = (x) => groupOf(x.mode === 'travel' && x.travel && x.travel.to ? x.travel.to : locOf(x));

  // Gast (home null) geht: Gastkinder gehen zusammen mit einer großen Gastfigur am Ort und umgekehrt
  function gastBegleitung(S, c) {
    const klein = KLEIN.indexOf(c.stage) >= 0, here = locOf(c);
    for (const x of S.chars) {
      if (x === c || x._leave || STILL[x.mode] || homeOfX(x) !== null || locOf(x) !== here) continue;
      if (klein) {
        if (GROSS.indexOf(x.stage || 'erwachsen') < 0) continue;
        if (PS.Loc.kleineAllein(S, groupOf(here), { ohne: [c, x], gaeste: true })) continue;   // wird gebraucht
        PS.Life.leave(S, x, 'heimweg', {});
        return;
      }
      if (KLEIN.indexOf(x.stage) >= 0) PS.Life.leave(S, x, 'heimweg', {});
    }
  }

  // Abholen: ein Kleines des Zuhauses hg, das woanders ohne Große der Familie ist (sofort, wenn dort gar keine
  // Große ist; abends immer, außer bleibtUeberNacht)
  function abholKind(S, c, hg, dl) {
    const abends = heimZeit(S, dl) > 0;
    for (const x of S.chars) {
      if (x === c || KLEIN.indexOf(x.stage) < 0 || STILL[x.mode] || x._leave) continue;
      const h = homeOfX(x);
      if (h == null || groupOf(h) !== hg) continue;
      const g = groupOf(locOf(x));
      if (g === hg) continue;
      let fam = false;
      for (const y of S.chars) {
        if (y === x || GROSS.indexOf(y.stage || 'erwachsen') < 0) continue;
        const hy = homeOfX(y);
        if (hy != null && groupOf(hy) === hg && groupNowOf(y) === g) { fam = true; break; }
      }
      if (fam) continue;
      if (!abends && !PS.Loc.kleineAllein(S, g, { gaeste: true, familie: hg })) continue;
      if (bleibt(S, x)) continue;
      return x;
    }
    return null;
  }
  // Wer mit zum Abholen geht: c, dazu die Kleinen von daheim, wenn sie sonst allein blieben
  function abholGruppe(S, c, hg) {
    const ids = [c.id];
    if (!PS.Loc.kleineAllein(S, hg, { ohne: [c] })) return ids;
    for (const x of S.chars) {
      if (x === c || KLEIN.indexOf(x.stage) < 0 || STILL[x.mode] || x._leave || groupOf(locOf(x)) !== hg) continue;
      const h = homeOfX(x);
      if (h != null && groupOf(h) === hg) ids.push(x.id);
    }
    return ids;
  }

  // Freies Bett für c (wie v0.1: Weg + Rauschen 0–60, +400 für ein Bett, das andere Phasen bevorzugen) oder null
  function freeBed(S, c, ctx) {
    const wohnraum = PS.Haushalt.erweitert(S) && PS.Packs.api('wohnraum');
    const wunsch = wohnraum && wohnraum.bett && PS.Packs.call('wohnraum', wohnraum.bett, S, c);
    if (wunsch && ctx.objects.includes(wunsch) && canUse(S, c, wunsch)) return wunsch;
    if (wunsch && wunsch.loc !== ctx.loc) return null;
    let bed = null, cost = Infinity;
    for (const o of ctx.objects) {
      if (!canUse(S, c, o)) continue;
      const u = T()[o.type].use;
      if (!isBed(o, u)) continue;
      if (wohnraum && wohnraum.reserviert && PS.Packs.call('wohnraum', wohnraum.reserviert, S, c, o)) continue;
      if (bedReserved(S, c, o, u, ctx)) continue;
      let d = ctx.L.distance(c.level, c.x, o.level, o.x) + U.rand(0, 60);
      if (!prefers(c, u)) d += 400;
      if (d < cost) { bed = o; cost = d; }
    }
    return bed;
  }

  // Notschlafplatz (alltag-5): Sofa, Sitzsack oder Schlafplatz drinnen, sonst eine Decke am Boden eines Zimmers
  const NOT = 'kern:notschlaf', NOT_RATE = 5, NOT_DUR = 400;
  // Liegen wie im Bett: Pose des ersten Betts (Tag bett, Schlafpose), sonst die erste Schlafpose (A2: kein Posenname)
  function liegePose() {
    const ty = T();
    for (const k in ty) {
      const p = ty[k].use && ty[k].use.pose;
      if (typeof p === 'string' && Sim.poseDef(p).sleep && (ty[k].tags || []).indexOf('bett') >= 0) return p;
    }
    for (const n in PS.R.poses) if (PS.R.poses[n].sleep && !PS.R.poses[n].hidden) return n;
    return null;
  }
  const NOT_TAGS = ['sofa', 'sitzsack', 'schlafplatz'];
  const NOT_ZIMMER = ['kinder', 'eltern', 'wohnen'];
  const notschlaefer = (S) => S.chars.filter((x) => x.mode === 'busy' && x.busy && x.busy.action === NOT);
  const drinnen = (L, level, x) => !(L.isOutdoor && L.isOutdoor(x, L.floorY(level) - 4));
  function notSpot(S, c, ctx) {
    const L = ctx.L, schon = notschlaefer(S);
    let best = null, bd = Infinity;
    for (const o of ctx.objects) {
      const t = T()[o.type];
      if (!t || o.held || !Array.isArray(t.tags) || !NOT_TAGS.some((g) => t.tags.indexOf(g) >= 0)) continue;
      if ((o.occ && o.occ.some(Boolean)) || !drinnen(L, o.level, o.x + t.w / 2)) continue;
      if (schon.some((x) => x.busy.data && x.busy.data.obj === o.id)) continue;
      const d = L.distance(c.level, c.x, o.level, o.x + t.w / 2);
      if (d < bd) { bd = d; best = o; }
    }
    if (best) {
      const t = T()[best.type];
      return { obj: best.id, level: best.level, x: best.x + Math.min(10, Math.round(t.w / 2)) };
    }
    const rooms = (L.rooms || []).filter((r) => isNum(r.x0) && isNum(r.x1) && r.x1 - r.x0 > 30 && L.levels[r.level] &&
      !/treppe|bad|flur/.test(String(r.id)));
    rooms.sort((a, b) => (NOT_ZIMMER.indexOf(a.id) + 1 || 9) - (NOT_ZIMMER.indexOf(b.id) + 1 || 9));
    for (const r of rooms) {
      for (const x of [r.x0 + 14, Math.round((r.x0 + r.x1) / 2), r.x1 - 14]) {
        if (!drinnen(L, r.level, x)) continue;
        if (schon.some((y) => y !== c && y.level === r.level && locOf(y) === ctx.loc && Math.abs(y.x - x) < 16)) continue;
        return { obj: null, level: r.level, x };
      }
    }
    return null;
  }
  // Energie füllt sich, aufwachen wie im Bett (Tageslicht über der eigenen Weckschwelle), Zzz am Boden
  function notschlafTick(S) {
    const dl = PS.Cal.daylight(S);
    for (const c of S.chars) {
      const b = c.mode === 'busy' ? c.busy : null;
      if (!b || b.action !== NOT) continue;
      if (isNum(c.needs.energy)) c.needs.energy = Math.min(100, c.needs.energy + NOT_RATE);
      const wake = b.data && isNum(b.data.wake) ? b.data.wake : 0.7;
      if (dl >= wake && (c.needs.energy >= 85 || dl >= 1)) { Sim.endBusy(S, c); continue; }
      if (!(b.data && b.data.obj) && Math.floor(b.t) % 3 === 0 && Sim.isVisible(S, locOf(c))) {
        Sim.puff(S, locOf(c), 'zzz', c.x + 4, c.y - 10, 1, { vx: 6, vy: -10, life: 2.4 });
      }
    }
  }
  /**
   * Wie viele Schlafplätze fehlen zu Hause (Ortsgruppe von home, Standard PS.Loc.home)? Bewohner ohne Babys
   * (Wiege) minus Plätze in Betten (Tag bett oder Schlafpose, nicht nur für Babys). @returns {number} ≥ 0
   */
  function bettenFehlen(S, home) {
    if (!S || !Array.isArray(S.chars)) return 0;
    const hg = groupOf(home || PS.Loc.home);
    let n = 0, plaetze = 0;
    for (const c of S.chars) { const h = homeOfX(c); if (h != null && groupOf(h) === hg && c.stage !== 'baby') n++; }
    for (const o of S.objects) {
      const t = T()[o.type];
      if (!t || !t.use || o.held || groupOf(locOf(o)) !== hg || !isBed(o, t.use)) continue;
      const st = t.use.stages;
      if (Array.isArray(st) && !st.some((s) => s !== 'baby')) continue;
      plaetze += (Array.isArray(t.use.slots) && t.use.slots.length) || 1;
    }
    return Math.max(0, n - plaetze);
  }

  // Nachtruhe (alltag-11): 21–6 Uhr im Band wunsch nichts draußen und keine lauten Geräte; nachts: true erlaubt
  const LAUT = ['radio', 'fernseher', 'musik', 'schaukel', 'trampolin', 'garten', 'spielgeraet'];
  function nachtsRuhig(S, a, target) {
    if (a.nachts === true) return true;
    const id = typeof target === 'string' ? target : target && typeof target === 'object' && typeof target.obj === 'string' ? target.obj : null;
    const o = id != null ? Sim.findObj(S, id) : null;
    const t = o && T()[o.type];
    if (!t) return true;
    if ((t.use && t.use.turnOn) || (Array.isArray(t.tags) && t.tags.some((g) => LAUT.indexOf(g) >= 0))) return false;
    return drinnen(PS.Loc.of(o), o.level, o.x + t.w / 2);
  }

  // Tiere fern von daheim ohne jemanden aus ihrer Familie tapsen nachts heim (familie-7)
  function tiereHeim(e) {
    const S = e && e.S;
    if (!S || !Array.isArray(S.chars)) return;
    for (const p of PS.Pets.list(S)) {
      if (p.home == null || !PS.Loc.get(p.home) || STILL[p.mode]) continue;
      const hg = groupOf(p.home), g = groupOf(locOf(p));
      if (g === hg) continue;
      if (S.chars.some((c) => { const h = homeOfX(c); return h != null && groupOf(h) === hg && groupOf(locOf(c)) === g; })) continue;
      PS.Loc.travel(S, p, p.home, {});
    }
  }

  const actions = {
    'kern:objekt': {
      band: 'wunsch',
      plan(S, c, ctx) {
        // Dringlichkeit je Objekt: 2 = füllt ein Bedürfnis unter 20 auf (notfall), 1 = eins unter low (routine)
        let best = null, bestS = 0, bestLvl = 0;
        const wohnraum = PS.Haushalt.erweitert(S) && PS.Packs.api('wohnraum');
        const wunsch = wohnraum && wohnraum.bett && PS.Packs.call('wohnraum', wohnraum.bett, S, c);
        for (const o of ctx.objects) {
          if (!canUse(S, c, o)) continue;
          const u = T()[o.type].use, ads = Sim.adsOf(u);
          if (wohnraum && isBed(o, u) && ((wunsch && wunsch !== o) ||
              (wohnraum.reserviert && PS.Packs.call('wohnraum', wohnraum.reserviert, S, c, o)))) continue;
          let s = 0, lvl = 0;
          for (let k = 0; k < ads.names.length; k++) {
            const n = ads.names[k], g = ctx.urgency(c, n);
            if (g <= 0) continue;
            s += (ads.rates[k] / 10) * g * I().needWeight(n);
            const v = c.needs[n];
            if (v < 20) lvl = 2;
            else if (lvl < 1 && v < I().needLow(n)) lvl = 1;
          }
          if (s <= 0) continue;
          s *= appeal(S, c, o, u) * (prefers(c, u) ? 1 : 0.3) * near(ctx.L, c, o.level, spot(o));
          s += U.rand(0, 8);
          if (lvl > bestLvl || (lvl === bestLvl && s > bestS)) { best = o; bestS = s; bestLvl = lvl; }
        }
        if (!best) return null;
        return { score: bestS, target: best.id, band: bestLvl === 2 ? 'notfall' : bestLvl === 1 ? 'routine' : 'wunsch' };
      },
      run: useRun('kern:objekt'),
    },

    'kern:schlafen': {
      band: 'routine',
      plan(S, c, ctx) {
        const e = c.needs.energy;
        if (ctx.dl >= 0.35 || !isNum(e) || e >= 95 || !Sim.needApplies(c, 'energy')) return null;
        // Bett wie in v0.1: Weg + Rauschen 0–60, +400 für ein Bett, das andere Phasen bevorzugen (use.prefer)
        const bed = freeBed(S, c, ctx);
        ctx._bett = bed;                                  // für kern:notschlaf (gleiche Entscheidung, kein 2. Zufall)
        return bed ? { score: 40 + ctx.urgency(c, 'energy') / 2, target: bed.id } : null;
      },
      run: useRun('kern:schlafen'),
    },

    'kern:plaudern': {
      band: 'wunsch', cooldown: 20,
      plan(S, c, ctx) {
        const others = [];
        for (const p of ctx.chars) if (p !== c && p.mode === 'idle' && p.cmdT > 6 && !needy(p)) others.push(p);
        if (!others.length) return null;
        const p = U.pick(others);
        return { score: 11 + 0.15 * ctx.urgency(c, 'fun') + U.rand(0, 6), target: p.id };
      },
      run(S, c, plan, ctx) {
        const p = typeof plan.target === 'string' ? Sim.findChar(S, plan.target) : null;
        if (!p || p === c || p.mode !== 'idle' || locOf(p) !== locOf(c) || !Sim.metricsOf(c).walk) return false;
        const x = ctx.L.clampX(p.level, p.x + (p.x > c.x ? -12 : 12));
        const goal = { type: 'chat', action: 'kern:plaudern', withId: p.id };
        if (plan.fromUser) goal.fromUser = true;
        I().go(S, c, p.level, x, goal);
        return true;
      },
    },

    'kern:streicheln': {
      band: 'wunsch', cooldown: 40,
      plan(S, c, ctx) {
        const list = [];
        for (const pet of ctx.pets) if (I().petFree(pet)) list.push(pet);
        if (!list.length) return null;
        const pet = U.pick(list);
        return { score: 9 + 0.15 * ctx.urgency(c, 'fun') + U.rand(0, 6), target: pet.id };
      },
      run(S, c, plan, ctx) {
        const pet = typeof plan.target === 'string' ? PS.Pets.find(S, plan.target) : PS.Pets.list(S)[0];
        if (!I().petFree(pet) || locOf(pet) !== locOf(c) || !Sim.metricsOf(c).walk) return false;
        const x = ctx.L.clampX(pet.level, pet.x + (pet.x > c.x ? -9 : 9));
        const goal = { type: 'pet', action: 'kern:streicheln', petId: pet.id };
        if (plan.fromUser) goal.fromUser = true;
        I().go(S, c, pet.level, x, goal);
        return true;
      },
      // Warten, bis ein fallen gelassenes Tier neben der Figur gelandet ist (busy mit data.petId), dann streicheln
      done(S, c, data, interrupted) {
        if (!interrupted && data && typeof data.petId === 'string') I().startPet(S, c, data.petId);
      },
    },

    'kern:umarmen': {
      band: 'wunsch', cooldown: 120,
      plan(S, c, ctx) {
        if (needy(c) || !Sim.metricsOf(c).walk) return null;
        for (const p of ctx.chars) {
          if (p === c || p.mode !== 'idle' || !(p.cmdT > 6)) continue;
          if (Sim.mood(p, S) === 'sad' || Sim.moodFace(p) === 'sad') return { score: 12, target: p.id };
        }
        return null;
      },
      run(S, c, plan, ctx) {
        const t = plan.target;
        const id = typeof t === 'string' ? t : t && typeof t === 'object' ? t.id : null;
        const bump = t && typeof t === 'object' && isNum(t.bump) ? t.bump : 2;
        const b = typeof id === 'string' ? Sim.findChar(S, id) : null;
        if (!b || b === c || locOf(b) !== locOf(c)) return false;
        if (b.level === c.level && Math.abs(b.x - c.x) <= 24) return I().startHug(S, c, b, bump);
        if (!Sim.metricsOf(c).walk || !I().targetable(b)) return false;
        const x = ctx.L.clampX(b.level, b.x + (b.x > c.x ? -9 : 9));
        const goal = { type: 'action', action: 'kern:umarmen', withId: b.id, bump };
        if (plan.fromUser) goal.fromUser = true;
        I().go(S, c, b.level, x, goal);
        return true;
      },
      arrive(S, c, goal) {
        const b = Sim.findChar(S, goal.withId);
        if (b) I().startHug(S, c, b, isNum(goal.bump) ? goal.bump : 2);
      },
    },

    'kern:handding': {
      band: 'routine',
      plan(S, c, ctx) {
        if (typeof c.item !== 'string' || !c.item) return null;
        const it = Sim.itemDef(c.item);
        if (!it || !it.use || (Array.isArray(it.stages) && it.stages.indexOf(PS.Life.stage(c)) < 0)) return null;
        const ads = Sim.adsOf(it.use);
        let s = 0, lvl = 0;
        for (let k = 0; k < ads.names.length; k++) {
          const n = ads.names[k], v = c.needs[n];
          if (!isNum(v) || !Sim.needApplies(c, n) || v >= I().needLow(n)) continue;
          s += (ads.rates[k] / 10) * ctx.urgency(c, n) * I().needWeight(n);
          lvl = v < 20 ? 2 : Math.max(lvl, 1);
        }
        if (!lvl || !(s > 0)) return null;
        return { score: s * 1.5, band: lvl === 2 ? 'notfall' : 'routine' };
      },
      run(S, c) { return Sim.useItem(S, c); },
      done(S, c, data, interrupted) { I().itemDone(S, c, data, interrupted); },
    },

    'kern:schlendern': {
      band: 'wunsch',
      plan() { return { score: 5 + U.rand(0, 4) }; },
      run(S, c, plan, ctx) {
        if (!Sim.metricsOf(c).walk) return false;
        const L = ctx.L, n = L.levels.length;
        let level = c.level;
        if (U.chance(0.25) && n > 1 && Sim.metricsOf(c).stairs) {
          level = n === 2 ? 1 - c.level : (c.level + 1 + Math.floor(U.random() * (n - 1))) % n;
        }
        const w = L.levels[level].walk;
        let x = U.rand(w[0] + 10, w[1] - 10);
        // B5: nachts nur drinnen (wer im Garten steht, geht hinein); ein Ort ohne Haus: lieber stehen bleiben
        if (ctx.phase === 'nacht') for (let k = 0; k < 3 && !drinnen(L, level, x); k++) x = U.rand(w[0] + 10, w[1] - 10);
        if (ctx.phase === 'nacht' && !drinnen(L, level, x)) return false;
        I().go(S, c, level, x, { type: 'goto', action: 'kern:schlendern' });
        return true;
      },
    },

    'kern:heimweg': {
      band: 'routine', cooldown: 20,
      plan(S, c, ctx) {
        const home = PS.Life && PS.Life.homeOf ? PS.Life.homeOf(c) : c.home;   // ohne Feld home: PS.Loc.home
        if (home === undefined) return null;
        if (home != null && groupOf(ctx.loc) === groupOf(home)) return null;
        if (bleibt(S, c)) return null;                    // B5: Übernachtung (Filter bleibtUeberNacht)
        // B5: abends heim (ab 18:30, ab 19 Uhr und nachts dringend), Gäste also vor 20 Uhr
        const zeit = heimZeit(S, ctx.dl), gross = GROSS.indexOf(c.stage || 'erwachsen') >= 0;
        let want = zeit > 0, score = zeit === 2 ? 90 : 60;
        // B5 (familie-5): Große mit Zuhause gehen heim, wenn dort Kleine ohne Große sind
        if (!want && home != null && gross && PS.Loc.kleineAllein(S, groupOf(home))) { want = true; score = 70; }
        if (!want) {
          // ein Bedürfnis unter 25, das hier niemand auffüllen kann
          for (const n of PS.NEEDS) {
            if (!(c.needs[n] < 25) || !Sim.needApplies(c, n)) continue;
            let served = false;
            for (const o of ctx.objects) if (I().usable(o) && Sim.adsOf(T()[o.type].use).names.indexOf(n) >= 0) { served = true; break; }
            if (!served) { want = true; break; }
          }
        }
        if (!want) return null;
        if (home == null) {
          // B5 (familie-6): Ein Gast geht nicht, solange er die letzte Große bei Kleinen wäre
          if (gross && PS.Loc.kleineAllein(S, groupOf(ctx.loc), { ohne: [c], gaeste: true })) return null;
          return { score, target: home };
        }
        const ids = heimGruppe(S, c, home, ctx);
        if (!PS.Loc.excursionOk(S, entsOf(S, ids), home, {})) return null;   // B5: geht gerade nicht (Kleine allein)
        return { score, target: home, ids };
      },
      run(S, c, plan) {
        if (plan.target == null) {                        // Gast: winkt und geht (Ablage)
          if (!PS.Life.leave(S, c, 'heimweg', {})) return false;
          gastBegleitung(S, c);
          return true;
        }
        const L = PS.Loc.get(plan.target);
        if (!L || !L.entry) return false;
        if (plan.ids && plan.ids.length > 1) return !!PS.Loc.travelGroup(S, plan.ids, plan.target, {});
        return Sim.walkTo(S, c, { loc: plan.target, level: L.entry.level, x: L.entry.x }, { action: 'kern:heimweg' });
      },
    },

    // B5 (familie-5, alltag-2/3): Eine Große holt ein Kleines ihres Zuhauses ab, das woanders ohne Große der
    // Familie ist; Kleine von daheim, die sonst allein blieben, kommen mit. Alltagsweg (opts.alltag).
    'kern:abholen': {
      band: 'routine', cooldown: 30, stages: ['erwachsen', 'senior'],
      plan(S, c, ctx) {
        const home = homeOfX(c);
        if (home == null || groupOf(ctx.loc) !== groupOf(home) || needy(c) || !Sim.metricsOf(c).walk) return null;
        const hg = groupOf(home), k = abholKind(S, c, hg, ctx.dl);
        if (!k) return null;
        const ids = abholGruppe(S, c, hg);
        if (!PS.Loc.excursionOk(S, entsOf(S, ids), locOf(k), { alltag: true })) return null;
        return { score: 65, target: k.id, ids };
      },
      run(S, c, plan) {
        const k = typeof plan.target === 'string' ? Sim.findChar(S, plan.target) : null;
        const ids = Array.isArray(plan.ids) && plan.ids.length ? plan.ids : [c.id];
        return !!k && !!PS.Loc.travelGroup(S, ids, locOf(k), { alltag: true });
      },
    },

    // B5 (alltag-5): Notschlafplatz. Wer nachts müde ist und kein Bett findet, schläft auf Sofa, Sitzsack oder
    // Schlafplatz drinnen oder auf einer Decke am Boden (Schlafpose lie, Energie +5/s, wacht morgens auf).
    [NOT]: {
      band: 'routine', stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
      plan(S, c, ctx) {
        const e = c.needs.energy;
        if (ctx.dl >= 0.35 || !isNum(e) || e >= 95 || !Sim.needApplies(c, 'energy') || !Sim.metricsOf(c).walk) return null;
        if ((ctx._bett !== undefined ? ctx._bett : freeBed(S, c, ctx)) || inBed(S, c)) return null;
        const spot = notSpot(S, c, ctx);
        return spot ? { score: 30 + ctx.urgency(c, 'energy') / 2, target: spot } : null;
      },
      run(S, c, plan, ctx) {
        const t = plan.target;
        if (!t || typeof t !== 'object' || !isNum(t.x) || !ctx.L.levels[t.level]) return false;
        const goal = { type: 'action', action: NOT, obj: t.obj || null };
        if (plan.fromUser) goal.fromUser = true;
        I().go(S, c, t.level, ctx.L.clampX(t.level, t.x), goal);
        return true;
      },
      arrive(S, c, goal) {
        const o = goal && goal.obj ? Sim.findObj(S, goal.obj) : null;
        const frei = o && !o.held && !(o.occ && o.occ.some(Boolean)) && locOf(o) === locOf(c);
        const data = { obj: frei ? o.id : null, wake: U.rand(0.5, 0.95) };
        if (!Sim.busy(S, c, { dur: NOT_DUR, pose: liegePose(), action: NOT, data })) return;
        c.dir = 1;
        if (frei) {
          const t = T()[o.type];
          c.y = PS.Loc.of(c).floorY(c.level) - ((t.use && isNum(t.use.sitY)) ? t.use.sitY : 6);
        }
        Sim.sfx('yawn', { pitch: c.voice && c.voice.pitch ? c.voice.pitch / 220 : 1 });
      },
      done(S, c) {
        const L = PS.Loc.of(c);
        if (L.levels[c.level]) c.y = L.floorY(c.level);
      },
    },
  };
  PS.Packs.addTo('kern', { actions, tickSlow: notschlafTick, on: { nightStart: tiereHeim } });

  Sim.Autonomy = { rank, decide, runAction, context, choose, urgency, canUse, bettenFehlen };
  // alter Name (v0.1): Sim.decide(S, c)
  Sim.decide = decide;
  Sim._internal.decide = decide;
})(globalThis.PS = globalThis.PS || {});
