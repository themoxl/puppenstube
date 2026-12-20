// Puppenstube – Zustände von Figuren (02 §4.21): mild, zeitlich begrenzt, mit Heilmitteln, z. B. „schniefig“ aus
// einem Pack (Elternentscheid „etwas realistischer“: Schniefnase, Tee und Bett). Spur A, Stand A5.
//
// Registrierung (PS.R.conditions, Pack-Feld conditions; der Kern kennt keinen einzelnen Zustand):
//   'schnupfen:schniefig': {
//     icon: 'schnupfen:taschentuch',          // 7×7; beim Beginn 2,6 s über dem Kopf; mit mood auch oben links
//     mood: { priority: 25, face: 'sad', babble: 'sleepy' },   // optional: wirkt wie eine Stimmung (02 §4.6)
//     dauerMax: 480,                          // Spielsekunden, höchstens PS.LIMITS.conditionMaxSeconds (1 Spieltag)
//     needMods: { energy: 1.4 },              // Faktor auf den Verfall (≥ 0; Bedürfnisse nie unter min)
//     walkMul: 0.85,                          // Faktor auf die Laufgeschwindigkeit (PS.Sim.walkSpeed)
//     fx: { every: 5, run(S, c) {} },         // nur im angezeigten Ort (PS.Sim.isVisible), Spielzeit
//     cures: [{ itemTag: 'tee', punkte: 1 },  // Hand-Ding mit diesem Tag benutzt (itemUsed)
//             { objTag: 'bett', minSek: 20, punkte: 1 },   // Objekt mit Tag mindestens minSek benutzt (objectUseEnd)
//             { action: 'praxis:abhoeren', minSek: 3, punkte: 1 }],   // busy dieser Aktion beendet
//     heiltBei: 2,                            // Punkte bis zur Heilung (Standard 1)
//     seek: true,                             // kern:zustand sucht Heilmittel (Band routine)
//     stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],   // wer ihn bekommen kann (Standard alle)
//     chancePerDay: 0.05,                     // optional: der Kern würfelt bei dayStart (Spur E) je Figur
//     when(S, c) { return true; },            // optional: false = nicht würfeln (Elternschalter „aus“ des Packs)
//   }
// Daten: c.cond[id] = { bis, punkte } in Spielzeit (PS.Sim.gameNow = S.gameTime), höchstens
// PS.LIMITS.conditionsPerChar bekannte Zustände je Figur. Unbekannte Einträge (Pack fehlt) bleiben unverändert im
// Datensatz und wirken nicht. Laufzeitfeld c._condFx (fx-Takt).
//
// Heilen: Der Kern vergibt die Punkte selbst (objectUseEnd mit t ≥ minSek, itemUsed, Ende von busy). Bei heiltBei
// Punkten funkelt es und der Zustand endet mit conditionEnd { reason: 'geheilt' }. **Das Kind heilt sofort**: Zieht
// es die Figur in ein Heilmittel-Objekt (Bett) oder schickt sie hin (objectUseStart.fromUser), oder gibt es ihr ein
// Heilmittel-Ding (Tee, das sie sofort benutzt; itemUsed.fromUser), ist der Zustand gleich ganz geheilt.
// Nach dauerMax endet er von selbst (conditionEnd { reason: 'vorbei' }). Nie ansteckend, nie unter min.
// Ereignisse: conditionStart { S, c, id }, conditionEnd { S, c, id, reason }.
// Einträge dieser Datei: PS.Life.addCondition, cureCondition, hasCondition, conditions; Grundaktion kern:zustand;
// für 20-sim.js in Sim._internal: condTick, condNeedMul, condWalkMul, condMood, condStay, condBusyEnd.
(function (PS) {
  'use strict';
  const U = PS.U;
  const Life = (PS.Life = PS.Life || {});
  const Sim = (PS.Sim = PS.Sim || {});
  const I = () => Sim._internal;
  const hasOwn = Object.prototype.hasOwnProperty;
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const isName = (v) => typeof v === 'string' && v.length > 0;
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const ACTION = 'kern:zustand';

  // ---------------------------------------------------------------------------
  // Registry
  /** Definition eines Zustands (registriert, Pack nicht in Quarantäne) oder null */
  function condDef(id) {
    if (!isName(id) || !hasOwn.call(PS.R.conditions, id)) return null;
    const owner = PS.Packs.owner('conditions', id);
    return owner && PS.Packs.blocked(owner) ? null : PS.R.conditions[id];
  }
  const owner = (id) => PS.Packs.owner('conditions', id);
  const stageOk = (c, d) => !Array.isArray(d.stages) || d.stages.indexOf(PS.Life.stage(c)) >= 0;
  const maxDur = (d) => Math.min(isNum(d.dauerMax) && d.dauerMax > 0 ? d.dauerMax : PS.LIMITS.conditionMaxSeconds,
    PS.LIMITS.conditionMaxSeconds);
  const curesOf = (d) => (Array.isArray(d.cures) ? d.cures : []);
  const now = (S) => Sim.gameNow(S);
  const hook = (id, self, fn, where, a, b, c, d) => I().hook(owner(id), self, fn, where, a, b, c, d);

  // Bekannte Zustände der Figur zählen
  function countKnown(c) {
    let n = 0;
    if (isObj(c.cond)) for (const id in c.cond) if (condDef(id)) n++;
    return n;
  }

  // Hat das Hand-Ding dieses Tag? (items[n].tags, sonst die Tags seines objType)
  function itemTagged(itemId, tag) {
    const it = Sim.itemDef ? Sim.itemDef(itemId) : null;
    if (!it) return false;
    if (Array.isArray(it.tags) && it.tags.indexOf(tag) >= 0) return true;
    return isName(it.objType) && PS.World.hasTag(it.objType, tag);
  }

  // ---------------------------------------------------------------------------
  // Beginnen und enden
  /**
   * Zustand beginnen: c.cond[id] = { bis: Spielzeit + dauer, punkte: 0 }; das Symbol erscheint 2,6 s über dem
   * Kopf. Sendet conditionStart { S, c, id }. Höchstens PS.LIMITS.conditionsPerChar je Figur.
   * @param {{dauer?: number}} [opts]  Spielsekunden, höchstens dauerMax (Standard dauerMax)
   * @returns {boolean} begonnen (false: unbekannt, Lebensphase, schon da, Grenze erreicht)
   */
  function addCondition(S, c, id, opts) {
    if (!S || !c || !Array.isArray(S.chars) || S.chars.indexOf(c) < 0) return false;
    const d = condDef(id);
    if (!d || !stageOk(c, d)) return false;
    if (isObj(c.cond) && hasOwn.call(c.cond, id)) return false;
    if (countKnown(c) >= PS.LIMITS.conditionsPerChar) return false;
    const want = opts && isNum(opts.dauer) && opts.dauer > 0 ? opts.dauer : Infinity;
    if (!isObj(c.cond)) c.cond = {};
    c.cond[id] = { bis: now(S) + Math.min(want, maxDur(d)), punkte: 0 };
    if (isName(d.icon)) c.bubble = { icon: d.icon, t: 0, mood: true };
    PS.emit('conditionStart', { S, c, id });
    return true;
  }

  // Zustand entfernen und conditionEnd senden; geheilt: Funkeln, Freude (nur, wo jemand zuschaut)
  function end(S, c, id, reason) {
    delete c.cond[id];
    if (c._condFx) delete c._condFx[id];
    if (reason === 'geheilt') {
      if (Sim.isVisible(S, Sim.locOf(c))) {
        Sim.puff(S, Sim.locOf(c), 'sparkle', c.x, c.y - Sim.metricsOf(c).h, 8, { spread: 7, vy: -14, life: 1 });
        Sim.sfx('sparkle', { at: c });
      }
      c.emote = { kind: 'happy', t: 0, dur: 1.2 };
    }
    PS.emit('conditionEnd', { S, c, id, reason });
  }

  /**
   * Sofort heilen (Funkeln); sendet conditionEnd { reason: 'geheilt' }.
   * @returns {boolean} geheilt (false: Figur hat ihn nicht oder er ist unbekannt)
   */
  function cureCondition(S, c, id) {
    if (!S || !c || !isObj(c.cond) || !hasOwn.call(c.cond, id) || !condDef(id)) return false;
    end(S, c, id, 'geheilt');
    return true;
  }

  /** Hat die Figur diesen (bekannten) Zustand? @returns {boolean} */
  function hasCondition(S, c, id) {
    return !!c && isObj(c.cond) && hasOwn.call(c.cond, id) && !!condDef(id);
  }

  /** Ids der aktiven, bekannten Zustände einer Figur. @returns {string[]} */
  function conditions(S, c) {
    const out = [];
    if (c && isObj(c.cond)) for (const id in c.cond) if (condDef(id)) out.push(id);
    return out;
  }

  // Heilpunkte geben; bei heiltBei geheilt. full: ganz heilen (Wunsch des Kindes)
  function award(S, c, id, d, punkte, full) {
    const e = c.cond[id];
    if (!isObj(e)) return;
    const need = isNum(d.heiltBei) && d.heiltBei > 0 ? d.heiltBei : 1;
    e.punkte = (isNum(e.punkte) ? e.punkte : 0) + (full ? need : isNum(punkte) && punkte > 0 ? punkte : 1);
    if (e.punkte >= need) end(S, c, id, 'geheilt');
  }

  // Alle Heilmittel der Zustände einer Figur prüfen: match(cure) → true, wenn es passt
  function cureBy(S, c, match, full) {
    if (!isObj(c.cond)) return;
    for (const id in c.cond) {
      const d = condDef(id);
      if (!d) continue;
      const cures = curesOf(d);
      for (let i = 0; i < cures.length; i++) {
        if (!isObj(cures[i]) || !match(cures[i])) continue;
        award(S, c, id, d, cures[i].punkte, full);
        break;                                        // je Anlass ein Heilmittel je Zustand
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Je Spielschritt (aus 20-sim.js stepChar): Ende nach dauerMax, fx im Takt (nur mit Zuschauer)
  function condTick(S, c, dt) {
    if (!isObj(c.cond)) return;
    const t = now(S);
    for (const id in c.cond) {
      const d = condDef(id);
      if (!d) continue;                               // unbekannt: bleibt im Datensatz, wirkt nicht
      const e = c.cond[id];
      if (!isObj(e) || !isNum(e.bis) || t >= e.bis) { end(S, c, id, 'vorbei'); continue; }
      const fx = d.fx;
      if (!fx || typeof fx.run !== 'function' || !(dt > 0)) continue;
      const timers = c._condFx || (c._condFx = {});
      const every = isNum(fx.every) && fx.every > 0 ? fx.every : 5;
      timers[id] = (isNum(timers[id]) ? timers[id] : every) - dt;
      if (timers[id] > 0) continue;
      timers[id] = every;
      if (Sim.isVisible(S, Sim.locOf(c)) && Sim.isVisible(S, null)) hook(id, fx, fx.run, 'conditions.fx', S, c);
    }
  }

  // Faktor auf den Verfall eines Bedürfnisses (needMods, ≥ 0)
  function condNeedMul(c, need) {
    let m = 1;
    for (const id in c.cond) {
      const d = condDef(id);
      const f = d && d.needMods && d.needMods[need];
      if (isNum(f) && f >= 0) m *= f;
    }
    return m;
  }

  // Faktor auf die Laufgeschwindigkeit (walkMul, ≥ 0)
  function condWalkMul(S, c) {
    let m = 1;
    for (const id in c.cond) {
      const d = condDef(id);
      if (d && isNum(d.walkMul) && d.walkMul >= 0) m *= d.walkMul;
    }
    return m;
  }

  // Zustand mit mood und der höchsten priority (bei Gleichstand der ältere) oder null
  function condMood(c) {
    let best = null, prio = -Infinity;
    for (const id in c.cond) {
      const d = condDef(id);
      if (d && isObj(d.mood) && isNum(d.mood.priority) && d.mood.priority > prio) { best = id; prio = d.mood.priority; }
    }
    return best;
  }

  // Mindestzeit an einem Objekt, das einen Zustand heilt (minSek der passenden objTag-Heilmittel), sonst 0
  function condStay(S, c, o) {
    let s = 0;
    for (const id in c.cond) {
      const d = condDef(id);
      if (!d) continue;
      const cures = curesOf(d);
      for (let i = 0; i < cures.length; i++) {
        const cu = cures[i];
        if (isObj(cu) && isName(cu.objTag) && isNum(cu.minSek) && cu.minSek > s && PS.World.hasTag(o, cu.objTag)) s = cu.minSek;
      }
    }
    return s;
  }

  // Ende eines busy (aus 20-sim.js busyDone): Heilmittel { action, minSek }
  function condBusyEnd(S, c, b, interrupted) {
    if (interrupted || !b || !isName(b.action)) return;
    cureBy(S, c, (cu) => cu.action === b.action && b.t >= (isNum(cu.minSek) ? cu.minSek : 0), false);
  }

  // ---------------------------------------------------------------------------
  // Heilmittel über Ereignisse, Würfeln am Morgen, Grundaktion kern:zustand
  const on = {
    objectUseStart(e) {
      if (!e.fromUser || !e.c || !isObj(e.c.cond) || !e.o) return;
      cureBy(e.S, e.c, (cu) => isName(cu.objTag) && PS.World.hasTag(e.o, cu.objTag), true);
    },
    objectUseEnd(e) {
      if (!e.c || !isObj(e.c.cond) || !e.o) return;
      const t = isNum(e.t) ? e.t : 0;
      cureBy(e.S, e.c, (cu) => isName(cu.objTag) && t >= (isNum(cu.minSek) ? cu.minSek : 0) && PS.World.hasTag(e.o, cu.objTag), false);
    },
    itemUsed(e) {
      if (!e.c || !isObj(e.c.cond) || !isName(e.item)) return;
      cureBy(e.S, e.c, (cu) => isName(cu.itemTag) && itemTagged(e.item, cu.itemTag), !!e.fromUser);
    },
    // Spur E sendet dayStart am Morgen; je Figur und Zustand mit chancePerDay einmal würfeln
    dayStart(e) {
      const S = e.S;
      if (!S || !Array.isArray(S.chars)) return;
      const reg = PS.R.conditions;
      for (const c of S.chars) {
        for (const id of Object.keys(reg)) {
          const d = condDef(id);
          if (!d || !(isNum(d.chancePerDay) && d.chancePerDay > 0) || !stageOk(c, d)) continue;
          if (hasCondition(S, c, id) || countKnown(c) >= PS.LIMITS.conditionsPerChar) continue;
          if (typeof d.when === 'function' && !hook(id, d, d.when, 'conditions.when', S, c)) continue;
          if (U.chance(d.chancePerDay)) addCondition(S, c, id, {});
        }
      }
    },
  };

  // kern:zustand: Figur mit einem Zustand (seek) sucht ein Heilmittel: Hand-Ding mit itemTag benutzen, sonst
  // zum nächsten freien Objekt mit objTag (z. B. ins Bett; dort bleibt sie mindestens minSek). Band routine.
  const actions = {
    [ACTION]: {
      band: 'routine', cooldown: 30,
      plan(S, c, ctx) {
        if (!isObj(c.cond)) return null;
        let target = null, score = 0;
        for (const id in c.cond) {
          const d = condDef(id);
          if (!d || !d.seek) continue;
          const cures = curesOf(d);
          for (let i = 0; i < cures.length; i++) {
            const cu = cures[i];
            if (!isObj(cu)) continue;
            if (isName(cu.itemTag) && isName(c.item) && itemTagged(c.item, cu.itemTag)) {
              const it = Sim.itemDef(c.item);
              if (it && it.use && score < 55) { target = '@hand'; score = 55; }
            } else if (isName(cu.objTag) && score < 45) {
              const o = ctx.nearest(c, (x) => PS.World.hasTag(x, cu.objTag));
              if (o && I().usable(o)) { target = o.id; score = 45; }
            }
          }
        }
        return target ? { score: score + U.rand(0, 5), target } : null;
      },
      run(S, c, plan) {
        if (plan.target === '@hand') return Sim.useItem(S, c, { fromUser: !!plan.fromUser });
        const o = typeof plan.target === 'string' ? Sim.findObj(S, plan.target) : null;
        return !!o && I().goUse(S, c, o, !!plan.fromUser, ACTION);
      },
    },
  };
  PS.Packs.addTo('kern', { on, actions });

  Object.assign(Life, { addCondition, cureCondition, hasCondition, conditions });
  Object.assign(Sim._internal || (Sim._internal = {}), {
    condTick, condNeedMul, condWalkMul, condMood, condStay, condBusyEnd, condDef,
  });
})(globalThis.PS = globalThis.PS || {});
