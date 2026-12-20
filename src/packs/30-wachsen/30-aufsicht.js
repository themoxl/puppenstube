// Pack wachsen, Teil Aufsicht: Ein Baby oder Kleinkind bleibt nie allein und nie ewig auf dem Arm.
// - Reisen (familie-1): Ein Baby reist nie allein; eine freie Große am Ort trägt es (Familie zuerst), sonst winkt
//   es und bleibt (travelAllowed; heim geht immer). Ein Kleinkind allein, wo keine Große ist: eine Große geht mit.
//   Fremde setzen ein getragenes Kleines vor einer Reise ohne Befehl des Kindes ab (familie-2).
// - Arm (alltag-1): Vor dem Benutzen eines Möbels absetzen; nach ARM_S Spielsekunden am Ort in Laufgitter, Decke,
//   Wagen, nachts Wiege tragen, sonst sanft absetzen (nicht unterwegs, nicht gleich nach einem Befehl des Kindes).
// - Allein: nach RUF_S holt eine freie Große der Familie es heim (wachsen:abholen) bzw. kommt heim; niemand geht,
//   wenn dort ein Kleines allein bliebe. Nach TUER_S fern von daheim: durch die Haustür heim (auch alte Stände, auch
//   bei vollem Haus: Bewohner kommen immer heim). Kann keine Große weg, ohne andere Kleine allein zu lassen, bringt
//   es schon nach dem zweiten Ruf jemand vom Ort heim (hd-8; nicht gleich nach einem Befehl des Kindes).
// - Nachts steht daheim je Baby eine Wiege (Grundbedarf, alltag-4).
// - Regie (plan/10): Für Kleine der Familie ruhen Arm und Allein, die Uhren beginnen danach neu; Befehle gelten weiter.
// Laufzeit: c._wArm, c._wAllein, c._wRuf, c._wFest, S._wWiegeT. Kern-Wunsch: PS.Loc.cancelTravel statt reiseAbbrechen.
(function (PS) {
  'use strict';
  const ID = 'wachsen';
  const A_ABHOLEN = ID + ':abholen', A_VERSORGEN = ID + ':versorgen';
  const KLEIN = ['baby', 'kleinkind'], GROSS = ['teen', 'erwachsen', 'senior'];
  const NICHT_FREI = { held: 1, fall: 1, travel: 1, carried: 1 };
  const ARM_S = 25;     // so lange (Spielsekunden am Ort) bleibt ein Kleines auf dem Arm
  const RUF_S = 8;      // so lange allein, dann kommt jemand aus der Familie (und so oft wird neu gerufen)
  const RUF_DAHEIM_S = 30;   // daheim (Wiege, Spielsachen) darf es etwas länger dauern
  const TUER_S = 60;    // so lange allein fern von daheim, dann kommt es durch die Haustür heim

  const stage = (c) => PS.Life.stage(c);
  const istKlein = (c) => KLEIN.indexOf(stage(c)) >= 0;
  const istGross = (c) => GROSS.indexOf(stage(c)) >= 0;
  const locOf = (e) => PS.Life.locOf(e);
  const grp = (loc) => PS.Life.groupOf(loc);
  const findChar = (S, id) => PS.Sim.findChar(S, id) || null;
  const api = () => PS.Packs.api(ID);
  function heimGrp(c) { const h = PS.Life.homeOf(c); return h == null ? null : grp(h); }

  // Wen trägt g auf dem Arm (Figur)?
  function getragen(S, g) {
    for (const x of S.chars) if (x.mode === 'carried' && x.carrier && x.carrier.kind === 'char' && x.carrier.id === g.id) return x;
    return null;
  }
  // Familie des Kleinen: gleiches Zuhause oder Elternteil
  const familie = (b, g) => (heimGrp(g) != null && heimGrp(g) === heimGrp(b)) || ((b.fam && b.fam.parents) || []).indexOf(g.id) >= 0;
  // Große, die gerade etwas übernehmen kann: nicht unterwegs, in der Hand, getragen, schlafend, auf dem Weg zur Tür,
  // und die Arme frei
  const frei = (S, g) => istGross(g) && !NICHT_FREI[g.mode] && !g._leave && !PS.Sim.isSleeping(g) && !getragen(S, g);
  // Bliebe ein Kleines (mit Zuhause) allein zurück, wenn g geht? mit: geht mit (zählt nicht)
  function darfWeg(S, g, mit) {
    const hier = grp(locOf(g));
    let klein = false;
    for (const x of S.chars) {
      if (x === g || x === mit || x.mode === 'travel' || grp(locOf(x)) !== hier) continue;
      if (istGross(x)) return true;
      if (istKlein(x) && PS.Life.homeOf(x) != null && !(x.carrier && x.carrier.id === g.id)) klein = true;
    }
    return !klein;
  }
  // Große am Ort von b, die mitgehen kann: die Familie zuerst, dann die nächste. streng: niemand bleibt allein zurück
  function begleiter(S, b, nurFamilie, streng) {
    let best = null, bw = -Infinity;
    for (const g of S.chars) {
      if (g === b || locOf(g) !== locOf(b) || !frei(S, g) || (streng && !darfWeg(S, g, b))) continue;
      const fam = familie(b, g);
      if (nurFamilie && !fam) continue;
      const w = (fam ? 1000 : 0) - Math.abs(g.x - b.x) - (g.level !== b.level ? 300 : 0);
      if (w > bw) { bw = w; best = g; }
    }
    return best;
  }
  // Ist eine Große in der Ortsgruppe (oder dorthin unterwegs)? ausser: zählt nicht
  function behuetet(S, gruppe, ausser) {
    for (const g of S.chars) {
      if (g === ausser || !istGross(g)) continue;
      if (g.mode === 'travel' ? !!g.travel && grp(g.travel.to) === gruppe : grp(locOf(g)) === gruppe) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------------------
  // Reisen
  // Ein Baby darf nur heim allein; sonst nur, wenn eine Große da ist, die es mitnimmt (wackelt sonst und bleibt)
  function reiseErlaubt(v, e) {
    const S = e && e.S, b = e && e.e;
    if (!v || !S || !b || !Array.isArray(S.chars) || S.chars.indexOf(b) < 0 || stage(b) !== 'baby' || b.mode === 'carried') return v;
    if (heimGrp(b) != null && grp(e.to) === heimGrp(b)) return v;
    return !!begleiter(S, b, false, false);
  }
  // Reise eines Babys zurücknehmen, gleich nach dem Aufbruch (travelStart): steht wieder, wo es war
  function reiseAbbrechen(S, b) {
    delete b.travel;
    b.mode = 'idle';
    b.route = [];
    b.stairT = 0;
    b.y = PS.Loc.of(b).floorY(b.level);
  }
  // Baby allein losgeschickt: eine Große nimmt es auf den Arm und reist an seiner Stelle
  function babyMitnehmen(S, b, ev) {
    const g = begleiter(S, b, false, true) || begleiter(S, b, false, false);
    if (!g) return;                                      // allein heim (nur das lässt der Filter zu)
    const tr = b.travel || {};
    const opts = { fromUser: !!ev.fromUser };
    if (ev.via) opts.via = ev.via;
    if (tr.arriveAt) opts.arriveAt = tr.arriveAt;
    if (typeof tr.durOpt === 'number') opts.dur = tr.durOpt;
    reiseAbbrechen(S, b);
    if (!PS.Sim.attach(S, b, g)) return;
    g.emote = { kind: 'happy', t: 0, dur: 1 };
    if (!PS.Loc.travel(S, g, ev.to, opts)) PS.Sim.detach(S, b);
  }
  function reiseBeginnt(ev) {
    const S = ev && ev.S, e = ev && ev.e;
    if (!S || !e || !Array.isArray(S.chars) || S.chars.indexOf(e) < 0 || e.mode !== 'travel') return;
    if (istGross(e)) {
      // Fremde nehmen kein Kleines mit (familie-2); das Kind darf es befehlen, die Familie nimmt es mit
      const r = getragen(S, e);
      if (r && istKlein(r) && !ev.fromUser && !familie(r, e) && grp(ev.to) !== heimGrp(r)) PS.Sim.detach(S, r);
      return;
    }
    if (!istKlein(e) || ev.group || heimGrp(e) == null) return;
    if (stage(e) === 'baby') { babyMitnehmen(S, e, ev); return; }
    // Kleinkind allein dorthin, wo keine Große ist: eine Große der Familie geht mit (sonst holt sie es später)
    if (behuetet(S, grp(ev.to), e)) return;
    const g = begleiter(S, e, true, true);
    if (g) PS.Loc.travel(S, g, ev.to, ev.via ? { fromUser: !!ev.fromUser, via: ev.via } : { fromUser: !!ev.fromUser });
  }

  // ---------------------------------------------------------------------------
  // Arm
  // Wer ein Möbel benutzt, setzt das Kleine vorher ab (Bett, Tisch, Wanne; kein Weg mehr, nur gleich daneben)
  function moebelBeginnt(ev) {
    const S = ev && ev.S, c = ev && ev.c;
    if (!S || !c || !Array.isArray(S.chars) || !istGross(c)) return;
    const b = getragen(S, c);
    if (b && istKlein(b) && api()) api().absetzen(S, c, b, false);
  }
  function armPruefen(S, b, t) {
    const g = b.mode === 'carried' && b.carrier && b.carrier.kind === 'char' ? findChar(S, b.carrier.id) : null;
    if (!g) { b._wArm = null; return; }
    if (!b._wArm || b._wArm.by !== g.id || g.mode === 'travel') { b._wArm = { by: g.id, t }; return; }
    if (t - b._wArm.t < ARM_S || g.mode === 'held' || g.mode === 'fall' || g.cmdT < 8) return;
    if ((g.goal && g.goal.action === A_VERSORGEN) || (g.mode === 'busy' && g.busy && g.busy.action === A_VERSORGEN)) return;
    b._wArm = { by: g.id, t };                         // nächster Versuch frühestens nach ARM_S
    if (api()) api().absetzen(S, g, b, g.mode !== 'use');
  }

  // ---------------------------------------------------------------------------
  // Allein
  // Große g geht heim und nimmt die Kleinen (auch Kind-Figuren) ihres Zuhauses von dort mit; ein Baby auf dem Arm
  function heimholen(S, g, b) {
    const home = PS.Life.homeOf(b), hier = locOf(g);
    if (home == null || !PS.Loc.get(home)) return false;
    const ids = [g.id];
    let arm = null;
    for (const x of S.chars) {
      if (x === g || locOf(x) !== hier || NICHT_FREI[x.mode] || heimGrp(x) !== heimGrp(b)) continue;
      const st = stage(x);
      if (st === 'baby' && !arm) arm = x;
      else if (st === 'baby' || st === 'kleinkind' || st === 'kind') ids.push(x.id);
    }
    if (arm && !PS.Sim.attach(S, arm, g)) { ids.push(arm.id); arm = null; }
    const ok = ids.length > 1 ? PS.Loc.travelGroup(S, ids, home, {}) : PS.Loc.travel(S, g, home, {});
    if (!ok && arm) PS.Sim.detach(S, arm);
    return !!ok;
  }
  // Angekommen beim Kleinen (Aktion wachsen:abholen): Herz, dann gemeinsam heim
  function abholen(S, g, id) {
    const b = findChar(S, id);
    if (!b || locOf(b) !== locOf(g) || NICHT_FREI[b.mode] || heimGrp(b) == null) return;
    g.dir = b.x >= g.x ? 1 : -1;
    if (PS.Sim.isVisible(S, locOf(b))) PS.Sim.puff(S, locOf(b), 'heart', b.x, b.y - 14, 2, { vy: -14, spread: 4 });
    PS.Sim.say(g, 'happy', 2);
    if (grp(locOf(b)) !== heimGrp(b)) heimholen(S, g, b);
  }
  // Jemand aus der Familie kommt: fern von daheim zum Abholen, daheim einfach heim. Sonst b._wFest: es gäbe eine
  // freie Große, aber sie ließe andere Kleine allein (die Aufsicht hält sie fest)
  function rufen(S, b, daheim) {
    const liste = [];
    let fest = false;
    for (const g of S.chars) {
      if (g === b || !familie(b, g) || g.cmdT < 8 || grp(locOf(g)) === grp(locOf(b))) continue;
      // heim darf auch, wer ein Kleines trägt (es kommt mit); abholen nur mit freien Armen und ohne jemanden allein zu lassen
      if (daheim ? !(istGross(g) && !NICHT_FREI[g.mode] && !g._leave && !PS.Sim.isSleeping(g)) : !frei(S, g)) continue;
      if (!daheim && !darfWeg(S, g, null)) { fest = true; continue; }
      liste.push({ g, w: (grp(locOf(g)) === heimGrp(b) ? 1000 : 0) + (((b.fam && b.fam.parents) || []).indexOf(g.id) >= 0 ? 100 : 0) });
    }
    liste.sort((p, q) => q.w - p.w);
    // Abholen ist kein Ausflug: als Folge dessen, was das Kind getan hat (runAction mit fromUser, Kernpflege K4),
    // gelten Ausflugs-Schalter und -Takt nicht; wer dafür ein Kleines allein ließe, ist oben schon aussortiert
    for (const { g } of liste) {
      if (daheim ? heimholen(S, g, b) : PS.Sim.Autonomy.runAction(S, g, A_ABHOLEN, b.id, { fromUser: true })) { b._wFest = null; return true; }
    }
    if (!fest) b._wFest = null;
    else if (b._wFest == null) b._wFest = PS.Sim.gameNow(S);
    return false;
  }
  // Hinlaufen (auch in einen anderen Ort); angekommen: abholen
  function zumKleinen(S, g, id) {
    const b = findChar(S, id);
    if (!b || b === g) return false;
    const L = PS.Loc.of(b);
    return !!PS.Sim.walkTo(S, g, { loc: locOf(b), level: b.level, x: L.clampX(b.level, b.x + 8) }, { action: A_ABHOLEN, kind: b.id });
  }
  // Netz: durch die Haustür heim (Ablage und gleich zurück; die Grenze je Ort gilt für Bewohner daheim nicht)
  function tuerHeim(S, b) {
    const home = PS.Life.homeOf(b);
    if (home == null || !PS.Loc.get(home) || PS.Life.awayFull(S)) return false;
    const id = b.id, loc = locOf(b);
    if (PS.Sim.isVisible(S, loc)) PS.Sim.puff(S, loc, 'sparkle', b.x, b.y - 8, 8, { spread: 6, vy: -14 });
    if (!PS.Life.remove(S, b, 'ausflug')) return false;
    if (PS.Life.recall(S, id)) return true;
    // daheim doch voll: sobald es geht, holt der Kern es zurück (nie verloren)
    for (const e of PS.Life.away(S)) if (e.rec && e.rec.id === id) e.returnAt = PS.Sim.gameNow(S);
    return true;
  }
  function alleinPruefen(S, b, t) {
    const sz = S.ext && S.ext[ID] && S.ext[ID].szene;
    if (NICHT_FREI[b.mode] || b._leave || heimGrp(b) == null || sz || behuetet(S, grp(locOf(b)), b)) { b._wAllein = b._wFest = null; return; }
    if (b._wAllein == null || b._wAllein > t) { b._wAllein = t; return; }
    const daheim = grp(locOf(b)) === heimGrp(b);
    const fest = b._wFest != null && t - b._wFest >= RUF_S && t >= b._wFest && b.cmdT >= TUER_S;
    if (!daheim && (fest || t - b._wAllein >= TUER_S) && tuerHeim(S, b)) return;
    if (t - b._wAllein < (daheim ? RUF_DAHEIM_S : RUF_S) || (b._wRuf != null && t - b._wRuf < RUF_S && t >= b._wRuf)) return;
    b._wRuf = t;
    rufen(S, b, daheim);
  }

  // ---------------------------------------------------------------------------
  // Nachts: für jedes Baby daheim eine Wiege (höchstens alle 30 s eine neue)
  function nachtsWiegen(S, t) {
    if (PS.Cal.daylight(S) >= 0.5 || !api()) return;
    if (S._wWiegeT != null && t - S._wWiegeT < 30 && t >= S._wWiegeT) return;
    S._wWiegeT = t;
    const babys = {};
    for (const b of S.chars) if (stage(b) === 'baby' && heimGrp(b) != null && grp(locOf(b)) === heimGrp(b)) babys[locOf(b)] = (babys[locOf(b)] || 0) + 1;
    for (const loc of Object.keys(babys)) {
      let n = 0;
      for (const o of S.objects) if (o.type === ID + ':wiege' && !o.held && locOf(o) === loc) n++;
      if (n < babys[loc] && api().wiegeHolen(S, loc)) return;
    }
  }

  // Regie für b (und wer es trägt): die Aufsicht schickt niemanden los
  function inRegie(S, b) {
    const R = PS.Regie;
    if (!R || !R.controls) return false;
    const g = b.mode === 'carried' && b.carrier && b.carrier.kind === 'char' ? findChar(S, b.carrier.id) : null;
    return R.controls(S, b) || (!!g && R.controls(S, g));
  }
  function aufsicht(S) {
    if (!S || !Array.isArray(S.chars)) return;
    const t = PS.Sim.gameNow(S);
    nachtsWiegen(S, t);
    for (const b of S.chars.slice()) {
      if (!istKlein(b) || S.chars.indexOf(b) < 0) continue;
      if (inRegie(S, b)) { b._wArm = b._wAllein = b._wRuf = b._wFest = null; continue; }
      armPruefen(S, b, t);
      alleinPruefen(S, b, t);
    }
  }

  PS.Packs.addTo(ID, {
    actions: {
      // Eine Große holt ein Kleines, das allein ist (nur über die Aufsicht gestartet)
      [A_ABHOLEN]: {
        band: 'wunsch', stages: GROSS,
        plan() { return null; },
        run(S, g, plan) { return zumKleinen(S, g, plan && plan.target); },
        arrive(S, g, goal) { abholen(S, g, goal && goal.kind); },
      },
    },
    on: {
      travelStart: reiseBeginnt,
      objectUseStart: moebelBeginnt,
    },
    filters: {
      travelAllowed: reiseErlaubt,
    },
    tickSlow: aufsicht,
  });
})(globalThis.PS = globalThis.PS || {});
