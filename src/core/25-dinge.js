// Puppenstube – Hand-Dinge und Zusammenbringen (02 §4.20, KW1/KW2). Spur A.
//
// Hand-Dinge: c.item (Name in PS.R.items oder null) und c.itemData (JSON oder null) sind Kernfelder einer Figur.
// Gezeichnet wird das Ding an F.handR (41-figuren.js); es reist mit der Figur an andere Orte. Ein Hand-Ding:
//   items: { 'kochen:kuchen': { draw(x, y, dir), use: { ads, dur, pose, consume, sfx }, wert, skill, objType, stages } }
//   use.ads wie bei Möbeln (Kurzform need/rate), dur Sekunden (Standard 2), pose (Standard 'item': der rechte
//   Arm führt das Ding zum Mund), consume: danach weg. objType: so wird es als Objekt abgestellt (ein Typ mit
//   Tag 'ding'; seine Daten stehen dann in o.state.itemData). stages: wer es halten und benutzen darf.
// Ein Objekt mit Tag 'ding' lässt sich einer Figur geben: type.item nennt das Hand-Ding (Standard: gleiche id).
//
// Zusammenbringen (Cmd.drop und Cmd.dropObj fragen zuerst PS.Sim.dropAt). Am Loslasspunkt, großzügig (03 §5.2):
//   Figur auf …
//     1. eine Figur: Baby/Kleinkind (stage.carriable) auf eine Figur, die tragen kann (stage.canCarry), wird
//        getragen (PS.Sim.attach, nicht übernehmbar). Hat die fallende Figur ein Hand-Ding, das die andere
//        bekommen darf: Geschenk (take/give, itemGiven mit by, Freundschaft +3, danach Umarmung). Sonst
//        charDropped { onChar }; unübernommen umarmen sich beide (kern:umarmen: Herzen, Spaß, Freundschaft +2).
//     2. ein Tier: charDropped { onPet }; unübernommen streichelt die Figur das Tier (kern:streicheln).
//     3. ein Objekt mit receive, Portal oder use: receive(S, o, c) → true = erledigt; Portal (PS.Loc.usePortal,
//        Spur D, Feature-Abfrage); use → false, Cmd.drop benutzt es wie bisher.
//     4./6. sonst (Objekt ohne use, Hotspot, Boden): charDropped { onObject?, onHotspot? }; unübernommen funkelt
//        ein Hotspot, dann landet die Figur (Cmd.drop). 5. Knöpfe mit drop prüft die Bedienung (Spur C) selbst.
//   Tier auf eine Figur oder ein Objekt: petDropped { onChar | onObject }; unübernommen setzt sich das Tier neben
//   die Figur und wird gestreichelt; sonst landet es wie bisher (Körbchen, Boden).
//   Ding-Objekt (Tag 'ding') auf eine Figur: Das Objekt verschwindet funkelnd, die Figur bekommt das Hand-Ding
//   (give); hat es use, benutzt sie es sofort.
// Übernehmbar: Ein Handler setzt e.handled = true. Lässt er die Figur in der Hand (Modus held), landet sie trotzdem
// (neben dem Ziel), aber ohne Grundreaktion; hat er sie schon anders beschäftigt, tut der Kern nichts mehr.
//
// Ereignisse: itemGiven { S, to, item, data, by }, itemTaken { S, from, item, data, by }, itemUsed { S, c, item, t,
// consumed, fromUser }, charDropped, petDropped (übernehmbar, 02 §4.9). fromUser (A5): Das Kind hat das Ding der
// Figur gegeben (Ding-Objekt auf die Figur), sie benutzt es sofort; Zustände heilen dann ganz (27-zustaende.js).
// Einträge dieser Datei: PS.Sim.give, take, putDown, useItem, dropAt; dazu PS.Sim.itemDef und in Sim._internal
// itemTick, itemDone, startHug, canReceive (für 20-sim.js und die Grundaktionen in 21-autonomie.js).
(function (PS) {
  'use strict';
  const Sim = (PS.Sim = PS.Sim || {});
  const I = () => Sim._internal;
  const hasOwn = Object.prototype.hasOwnProperty;
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const isName = (v) => typeof v === 'string' && v.length > 0;
  const locOf = (e) => Sim.locOf(e);
  const sfx = (name, opts) => Sim.sfx(name, opts);
  const puff = (S, e, kind, x, y, n, opts) => Sim.puff(S, locOf(e), kind, x, y, n, opts);
  function clone(v) {
    if (v == null) return null;
    try { return JSON.parse(JSON.stringify(v)); } catch (err) { return null; }
  }

  const ITEM_ACTION = 'kern:handding', HUG_ACTION = 'kern:umarmen', PET_ACTION = 'kern:streicheln';
  const HUG_DUR = 1.8;       // Sekunden Umarmung
  const HUG_GAP = 9;         // Abstand der beiden Mitten beim Umarmen
  const HUG_REACH = 24;      // so nah muss die andere Figur sein, sonst geht man erst hin
  const PET_GAP = 10;        // Tier landet so weit neben der Figur
  const ITEM_DUR = 2;        // Standard-Dauer beim Benutzen eines Hand-Dings

  // ---------------------------------------------------------------------------
  // Hand-Dinge
  /** Hand-Ding-Definition aus PS.R.items; null, wenn unbekannt oder sein Pack in Quarantäne ist */
  function itemDef(id) {
    if (!isName(id) || !hasOwn.call(PS.R.items, id)) return null;
    const owner = PS.Packs.owner('items', id);
    return owner && PS.Packs.blocked(owner) ? null : PS.R.items[id];
  }
  const stageOk = (c, it) => !Array.isArray(it.stages) || it.stages.indexOf(PS.Life.stage(c)) >= 0;
  const hasItem = (c) => isName(c.item);

  // Lässt sich das Hand-Ding der Figur als Objekt abstellen? (objType ist ein registrierter Typ)
  function canPutDown(c) {
    const it = hasItem(c) ? itemDef(c.item) : null;
    return !!(it && isName(it.objType) && hasOwn.call(PS.R.types, it.objType));
  }
  /** Darf c das Hand-Ding id bekommen? (bekannt, Lebensphase, Hand frei oder altes Ding abstellbar/wegräumbar) */
  function canReceive(S, c, id) {
    const it = itemDef(id);
    return !!it && stageOk(c, it) && (!hasItem(c) || canPutDown(c) || clearable(itemDef(c.item)));
  }

  // Hand-Dinge, die nicht kleben bleiben (dinge-2): Dinge mit Wirkung (use.ads oder consume) ohne objType räumt die
  // Figur funkelnd weg, wenn sie etwas Neues bekommt oder sie lange genug gehalten hat. Dinge ohne Wirkung
  // (Fahrkarte, Medaille) bleiben, ihr Pack kümmert sich.
  const HAND_S = 150;        // so lange (Spielsekunden, gut 7 Spielstunden) gehalten: einmal benutzen; danach noch einmal: weg
  const clearable = (it) => !!(it && it.use && typeof it.use === 'object' && (it.use.consume || Sim.adsOf(it.use).names.length));
  function clearHand(S, c) {
    if (Sim.isVisible(S, locOf(c))) {
      puff(S, c, 'sparkle', c.x + (c.dir >= 0 ? 4 : -4), c.y - Sim.metricsOf(c).h / 2, 6, { spread: 5, vy: -12, life: 0.9 });
      sfx('sparkle', { volume: 0.5, at: c });
    }
    Sim.take(S, c);
  }
  // Hand frei machen für ein neues Ding: abstellen (objType), sonst wegräumen. @returns {boolean} frei
  function freeHand(S, c) {
    if (canPutDown(c)) return Sim.putDown(S, c);
    if (!clearable(itemDef(c.item))) return false;
    clearHand(S, c);
    return true;
  }
  // Eine Große schenkt ein Spielzeug (Mitbringsel) danach einem Kind oder Kleinkind gleich daneben (Hand frei)
  const GROSS = ['teen', 'erwachsen', 'senior'], KLEINE = ['kind', 'kleinkind'];
  function passOn(S, c, it) {
    if (GROSS.indexOf(PS.Life.stage(c)) < 0) return false;
    for (const k of S.chars) {
      if (KLEINE.indexOf(PS.Life.stage(k)) < 0 || k.mode !== 'idle' || hasItem(k) || !stageOk(k, it)) continue;
      if (locOf(k) !== locOf(c) || k.level !== c.level || Math.abs(k.x - c.x) > 80) continue;
      const got = Sim.take(S, c);
      Sim.give(S, k, got.id, { data: got.data, from: c });
      PS.Life.bump(S, c, k, 2);
      puff(S, k, 'heart', k.x, k.y - Sim.metricsOf(k).h - 2, 2, { spread: 4, vy: -14 });
      return true;
    }
    return false;
  }
  // 1× je Spielsekunde (tickSlow des Kerns): wer steht und ein Ding mit Wirkung HAND_S hält, benutzt es einmal (Essen ist
  // dann weg); hält sie es danach noch HAND_S, schenkt eine Große es einem Kind daneben, sonst wird es abgestellt
  // (objType, morgens kommt es in die Kiste) oder weggeräumt. Ohne Zuschauer still: gleich abstellen bzw. wegräumen.
  // Babys (ohne Autonomie) nicht, das macht wachsen.
  function handTick(S) {
    if (!S || !Array.isArray(S.chars)) return;
    const now = Sim.gameNow(S);
    for (const c of S.chars) {
      if (!hasItem(c)) { if (c._hand) c._hand = null; continue; }
      const h = c._hand;
      if (!h || h.item !== c.item || now < h.t) { c._hand = { item: c.item, t: now, used: false }; continue; }
      if (c.mode !== 'idle' || now - h.t < HAND_S || !(c.cmdT >= 8) || !Sim.metricsOf(c).autonomy) continue;
      const it = itemDef(c.item);
      if (!clearable(it)) continue;
      h.t = now;
      const seen = Sim.isVisible(S, locOf(c));
      if (!h.used && seen) { h.used = true; if (Sim.useItem(S, c)) continue; }
      if (!(seen && passOn(S, c, it))) freeHand(S, c);
    }
  }
  PS.Packs.addTo('kern', { tickSlow: handTick });

  // Kein „Nein“ (03 §5.2): Es funkelt freundlich über der Figur
  function friendlyNo(S, c) {
    puff(S, c, 'sparkle', c.x, c.y - Sim.metricsOf(c).h - 2, 4, { spread: 5, vy: -10, life: 0.8 });
    sfx('sparkle', { volume: 0.5 });
  }

  /**
   * Figur bekommt ein Hand-Ding (c.item, c.itemData). Hat sie schon eins, wird es über objType vor ihr abgestellt;
   * ohne objType räumt sie ein Ding mit Wirkung (use.ads/consume) funkelnd weg (dinge-2), sonst lehnt give ab (es
   * funkelt freundlich; Fahrkarte & Co. bleiben). Sendet itemGiven { S, to, item, data, by }.
   * @param {{data?: object, from?: object}} [opts]  data: JSON (z. B. { q: 2 }), from: gebende Figur (by)
   * @returns {boolean} bekommen (false: unbekanntes Ding, falsche Lebensphase, Hand voll mit einem Ding ohne Wirkung)
   */
  Sim.give = function (S, c, itemId, opts) {
    if (!S || !c || !Array.isArray(S.chars) || S.chars.indexOf(c) < 0) return false;
    const it = itemDef(itemId);
    if (!it) return false;
    if (!stageOk(c, it)) { friendlyNo(S, c); return false; }
    if (hasItem(c) && !freeHand(S, c)) { friendlyNo(S, c); return false; }
    const data = opts && opts.data !== undefined ? clone(opts.data) : null;
    c.item = itemId;
    c.itemData = data;
    PS.emit('itemGiven', { S, to: c, item: itemId, data, by: (opts && opts.from) || null });
    return true;
  };

  /**
   * Hand-Ding wegnehmen; sendet itemTaken { S, from, item, data }.
   * @returns {{id: string, data: object}|null} null: nichts in der Hand
   */
  Sim.take = function (S, c) {
    if (!S || !c || !hasItem(c)) return null;
    const out = { id: c.item, data: c.itemData === undefined ? null : c.itemData };
    c.item = null;
    c.itemData = null;
    PS.emit('itemTaken', { S, from: c, item: out.id, data: out.data, by: null });
    return out;
  };

  /**
   * Hand-Ding als Objekt (objType) vor der Figur abstellen (PS.World.addObject, objectAdded); die Daten des Dings
   * stehen dann in o.state.itemData. Danach ist die Hand leer (itemTaken).
   * @returns {boolean} abgestellt (false: nichts in der Hand, kein objType, Ort voll)
   */
  Sim.putDown = function (S, c) {
    if (!S || !c || !hasItem(c) || !canPutDown(c)) return false;
    const it = itemDef(c.item), t = PS.R.types[it.objType];
    const L = PS.Loc.of(c);
    if (!L || !L.levels[c.level]) return false;
    const dir = c.dir >= 0 ? 1 : -1;
    let x = Math.round(c.x + dir * 6 - (dir > 0 ? 0 : t.w));      // vor der Figur, in Blickrichtung
    const place = L.placeX || (L === PS.Loc.get(PS.Loc.home) ? PS.W.placeX : null);
    if (place && !t.wall && !t.ceiling) x = place(c.level, x, t.w);
    const spec = { type: it.objType, loc: locOf(c), level: c.level, x, reason: 'abgestellt' };
    if (c.itemData != null) spec.state = { itemData: clone(c.itemData) };
    const o = PS.World.addObject(S, spec);
    if (!o) return false;
    Sim.take(S, c);
    sfx('drop', { volume: 0.6 });
    return true;
  };

  /**
   * Hand-Ding benutzen: PS.Sim.busy mit item.use (Pose, Dauer; Aktion kern:handding). Die ads wirken über die
   * Dauer. Am Ende sendet der Kern itemUsed { S, c, item, t, consumed }, ruft PS.Skills.practice (item.skill) und
   * entfernt das Ding bei consume. Unterbrochen (hochgehoben, Befehl, Ding weg): kein itemUsed, Übung zählt.
   * @param {{fromUser?: boolean}} [opts]  fromUser: das Kind hat es ihr gegeben (itemUsed.fromUser; Zustände heilen sofort)
   * @returns {boolean} begonnen (false: nichts in der Hand, Ding ohne use, falsche Lebensphase, getragen/fällt)
   */
  Sim.useItem = function (S, c, opts) {
    if (!S || !c || !Array.isArray(S.chars) || S.chars.indexOf(c) < 0 || !hasItem(c)) return false;
    const it = itemDef(c.item);
    if (!it || !it.use || typeof it.use !== 'object' || !stageOk(c, it)) return false;
    const u = it.use;
    const ok = Sim.busy(S, c, {
      dur: isNum(u.dur) && u.dur > 0 ? u.dur : ITEM_DUR, pose: isName(u.pose) ? u.pose : 'item',
      action: ITEM_ACTION, data: opts && opts.fromUser ? { item: c.item, t: 0, fromUser: true } : { item: c.item, t: 0 },
    });
    if (ok && isName(u.sfx)) sfx(u.sfx);
    return ok;
  };

  // Je Spielschritt beim Benutzen (aus 20-sim.js, Modus busy): ads wirken wie bei Möbeln (Filter useRate mit
  // o: null und item). Ist das Ding nicht mehr in der Hand (oder sein Pack in Quarantäne): unterbrochen.
  function itemTick(S, c, b, dt, it) {
    if (!it || !it.use || c.item !== b.data.item) { Sim.cancel(S, c); return; }
    b.data.t = b.t;
    const ads = Sim.adsOf(it.use);
    if (!ads.names.length) return;
    const filtered = PS.Events.count('useRate', 'filter') > 0;
    for (let i = 0; i < ads.names.length; i++) {
      const n = ads.names[i];
      if (!isNum(c.needs[n])) continue;
      let rate = ads.rates[i];
      if (filtered) rate = PS.filter('useRate', rate, { S, c, o: null, item: b.data.item, need: n });
      if (isNum(rate)) Sim.setNeed(S, c, n, c.needs[n] + rate * dt);
    }
  }

  // Fähigkeiten eines Hand-Dings (item.skill: Name oder Liste)
  function skillsOf(it) {
    if (Array.isArray(it.skill)) return it.skill.filter(isName);
    return isName(it.skill) ? [it.skill] : [];
  }

  // Ende des Benutzens (done der Aktion kern:handding): itemUsed, Übung, bei consume weg
  function itemDone(S, c, data, interrupted) {
    if (!data || !isName(data.item)) return;
    const it = itemDef(data.item);
    const t = isNum(data.t) ? data.t : 0;
    if (!it) return;
    const consumed = !interrupted && !!(it.use && it.use.consume) && c.item === data.item;
    if (!interrupted) PS.emit('itemUsed', { S, c, item: data.item, t, consumed, fromUser: !!data.fromUser });
    if (t > 0) for (const sk of skillsOf(it)) PS.Skills.practice(S, c, sk, t);
    if (interrupted) return;
    if (consumed && c.item === data.item) { c.item = null; c.itemData = null; }
    c.emote = { kind: 'happy', t: 0, dur: 1 };
  }

  /** Hand-Ding-Definition (PS.R.items, Pack nicht in Quarantäne) oder null */
  Sim.itemDef = itemDef;

  // ---------------------------------------------------------------------------
  // Zusammenbringen
  const NO_TARGET = { held: 1, fall: 1, travel: 1, carried: 1 };
  // Kann eine Figur Ziel beim Loslassen sein? (steht, geht, sitzt; nicht schlafend, unsichtbar, unterwegs, getragen)
  function targetable(c) {
    if (NO_TARGET[c.mode]) return false;
    const p = Sim.poseDef(Sim.poseName(c));
    return !p.hidden && !p.sleep;
  }
  // Figur unter dem Loslasspunkt im Ort von e (großzügig: 4 px daneben, 12 px darüber), die nächste zuerst
  function charAt(S, e, x, y) {
    const here = locOf(e);
    let best = null, bd = 1e9;
    for (const c of S.chars) {
      if (c === e || locOf(c) !== here || !targetable(c)) continue;
      const b = PS.Art.charBox(c);
      if (x >= b.x0 - 4 && x <= b.x1 + 4 && y >= b.y0 - 12 && y <= b.y1 + 4) {
        const d = Math.abs(x - c.x) + Math.abs(y - (b.y0 + b.y1) / 2);
        if (d < bd) { bd = d; best = c; }
      }
    }
    return best;
  }
  // Tier unter dem Loslasspunkt (nicht getragen, fallend, unterwegs)
  function petAt(S, e, x, y) {
    const here = locOf(e), pets = PS.Pets.list(S);
    let best = null, bd = 1e9;
    for (let i = 0; i < pets.length; i++) {
      const p = pets[i];
      if (p === e || locOf(p) !== here || !I().petFree(p)) continue;
      const b = PS.Pets.box(p);
      if (!b) continue;
      if (x >= b.x0 - 4 && x <= b.x1 + 4 && y >= b.y0 - 12 && y <= b.y1 + 4) {
        const d = Math.abs(x - p.x) + Math.abs(y - (b.y0 + b.y1) / 2);
        if (d < bd) { bd = d; best = p; }
      }
    }
    return best;
  }

  // Stelle neben b in Richtung von a (an der Wand: die andere Seite)
  function besideX(L, b, side, gap) {
    let x = L.clampX(b.level, b.x + side * gap);
    if (Math.abs(x - b.x) < gap - 2) {
      const x2 = L.clampX(b.level, b.x - side * gap);
      if (Math.abs(x2 - b.x) > Math.abs(x - b.x)) x = x2;
    }
    return x;
  }
  // Fallende Figur a landet neben b (Figur oder Tier)
  function landBeside(S, a, b, gap) {
    const side = a.x >= b.x ? 1 : -1;
    I().fallTo(S, a, b.level, besideX(PS.Loc.of(b), b, side, gap));
  }
  // b erwartet die Umarmung: bleibt stehen (nicht auf der Treppe), schaut hin, winkt, entscheidet nicht neu
  function awaitHug(S, b, a) {
    if (b.mode === 'walk' && !(b.stairT > 0)) I().cancel(S, b);
    if (b.mode !== 'idle') return;
    b.dir = a.x >= b.x ? 1 : -1;
    b.idleT = 0;
    if (!(b.autoWait > 3)) b.autoWait = 3;
    b.emote = { kind: 'wave', t: 0, dur: 0.8 };
  }

  /**
   * Umarmung (kern:umarmen): a stellt sich neben b, beide schauen sich an und stehen HUG_DUR Sekunden in der
   * Pose 'hug'; Herzen, Spaß +6, Freundschaft + bump (PS.Life.bump, Spur E). b muss nah genug sein (HUG_REACH).
   * @returns {boolean} begonnen
   */
  function startHug(S, a, b, bump) {
    if (!S || !a || !b || a === b || S.chars.indexOf(a) < 0 || S.chars.indexOf(b) < 0) return false;
    if (NO_TARGET[a.mode] || !targetable(b) || locOf(a) !== locOf(b) || a.level !== b.level) return false;
    if (Math.abs(a.x - b.x) > HUG_REACH) return false;
    const x = besideX(PS.Loc.of(b), b, a.x >= b.x ? 1 : -1, HUG_GAP);
    if (!Sim.busy(S, b, { dur: HUG_DUR, pose: 'hug', action: HUG_ACTION, data: { with: a.id } })) return false;
    if (!Sim.busy(S, a, { dur: HUG_DUR, pose: 'hug', action: HUG_ACTION, data: { with: b.id } })) { Sim.cancel(S, b); return false; }
    a.x = x;
    const side = a.x >= b.x ? 1 : -1;
    a.dir = -side;
    b.dir = side;
    const h = Math.max(Sim.metricsOf(a).h, Sim.metricsOf(b).h);
    puff(S, a, 'heart', (a.x + b.x) / 2, a.y - h - 2, 4, { spread: 5, vy: -16, life: 1.4 });
    sfx('happy', { volume: 0.7 });
    Sim.say(a, 'happy', 2);
    Sim.say(b, 'happy', 2);
    for (const c of [a, b]) if (isNum(c.needs.fun) && Sim.needApplies(c, 'fun')) Sim.setNeed(S, c, 'fun', c.needs.fun + 6);
    if (isNum(bump) && bump > 0) PS.Life.bump(S, a, b, bump);
    return true;
  }

  // Geschenk: a gibt b sein Hand-Ding (itemGiven mit by), Freundschaft +3, dann landet a daneben und umarmt b
  function gift(S, a, b) {
    const got = Sim.take(S, a);
    Sim.give(S, b, got.id, { data: got.data, from: a });
    PS.Life.bump(S, a, b, 3);
    puff(S, b, 'sparkle', b.x, b.y - Sim.metricsOf(b).h, 5, { spread: 5, vy: -12, life: 0.9 });
    sfx('pop');
    landBeside(S, a, b, HUG_GAP);
    a.dropAct = { action: HUG_ACTION, target: { id: b.id, bump: 0 } };
    awaitHug(S, b, a);
  }

  // Baby oder Kleinkind auf eine Figur, die tragen kann (Lebensphasen: carriable / canCarry)
  const carries = (a, b) => !!Sim.metricsOf(a).carriable && !!Sim.metricsOf(b).canCarry;

  // Portal eines Objekts (Spur D, Feature-Abfrage): { to, pick, … } oder null
  function portalOf(o) {
    if (!PS.Loc.portalOf || !PS.Loc.usePortal) return null;
    const p = PS.Loc.portalOf(o);
    return p && !p.pick ? p : null;
  }
  // Ziel auf einem Objekt: receive, Portal oder use, das diese Figur benutzen darf
  function objCandidate(a, o) {
    const t = PS.R.types[o.type];
    return typeof t.receive === 'function' || !!portalOf(o) || (I().usable(o) && I().stageMayUse(a, t.use));
  }

  // Übernehmbares Ereignis senden; true, wenn ein Handler übernommen und die Entität schon beschäftigt hat
  function offer(name, ev, e) {
    PS.emit(name, ev);
    return !!ev.handled && e.mode !== 'held';
  }

  function dropChar(S, a, x, y) {
    const b = charAt(S, a, x, y);
    if (b) {
      // getragen werden (nicht übernehmbar)
      if (carries(a, b) && Sim.attach(S, a, b, {})) {
        puff(S, b, 'heart', b.x, b.y - Sim.metricsOf(b).h - 4, 3, { spread: 4, vy: -14 });
        sfx('happy', { volume: 0.6 });
        Sim.say(b, 'happy', 2);
        return true;
      }
      // Geschenk (nicht übernehmbar)
      if (hasItem(a) && itemDef(a.item) && targetable(b) && canReceive(S, b, a.item)) {
        gift(S, a, b);
        return true;
      }
      const ev = { S, c: a, onChar: b, handled: false };
      if (offer('charDropped', ev, a)) return true;
      landBeside(S, a, b, HUG_GAP);
      if (!ev.handled) {
        a.dropAct = { action: HUG_ACTION, target: b.id };
        awaitHug(S, b, a);
      }
      return true;
    }
    const pet = petAt(S, a, x, y);
    if (pet) {
      const ev = { S, c: a, onPet: pet, handled: false };
      if (offer('charDropped', ev, a)) return true;
      landBeside(S, a, pet, PET_GAP);
      if (!ev.handled) a.dropAct = { action: PET_ACTION, target: pet.id };
      return true;
    }
    let onObject = null;
    const o = I().dropTarget(S, a, x, y, (q) => objCandidate(a, q));
    if (o) {
      const t = PS.R.types[o.type];
      if (typeof t.receive === 'function' && I().hook(I().typeOwner(o.type), t, t.receive, 'receive', S, o, a)) {
        if (a.mode === 'held') { const at = PS.Loc.of(a).landing(x, y); I().fallTo(S, a, at.level, at.x); }
        return true;
      }
      if (portalOf(o)) {
        // auf den Boden vor das Portal, dann reisen (Spur D); geht das nicht, bleibt sie dort und es funkelt
        const L = PS.Loc.of(o);
        a.level = o.level;
        a.x = L.clampX(o.level, o.x + t.w / 2);
        a.y = L.floorY(o.level);
        a.vy = 0;
        a.mode = 'idle';
        a.cmdT = 0;
        if (!PS.Loc.usePortal(S, a, o, { fromUser: true })) friendlyNo(S, a);
        return true;
      }
      if (I().usable(o) && I().stageMayUse(a, t.use)) return false;      // Cmd.drop: benutzen wie bisher
      onObject = o;
    }
    if (!onObject) onObject = I().dropTarget(S, a, x, y, () => true);
    const hot = PS.Loc.hotspotAt ? PS.Loc.hotspotAt(locOf(a), x, y) : null;
    const ev = { S, c: a, handled: false };
    if (onObject) ev.onObject = onObject;
    if (hot) ev.onHotspot = hot;
    if (offer('charDropped', ev, a)) return true;
    if (!ev.handled && hot) {
      Sim.puff(S, locOf(a), 'sparkle', x, y, 5, { spread: 5, vy: -10, life: 0.8 });
      sfx('sparkle', { volume: 0.6 });
    }
    return false;                                                         // Cmd.drop: landen
  }

  // Tier landet neben der Figur; die Figur wartet, bis es unten ist, und streichelt es (sitzt sie, bleibt sie)
  function petBeside(S, pet, c) {
    const L = PS.Loc.of(c);
    const x = besideX(L, c, pet.x >= c.x ? 1 : -1, PET_GAP);
    const y = L.floorY(c.level) - 2;
    const h = Math.max(0, L.floorY(c.level) - pet.y);
    if (PS.Pets.drop) PS.Pets.drop(S, pet, x, y);
    else I().dropCat(S, pet, x, y);
    if (c.mode === 'use' || c.mode === 'busy' || !Sim.metricsOf(c).walk) return;
    c.dir = x >= c.x ? 1 : -1;
    Sim.busy(S, c, { dur: Math.sqrt((2 * h) / PS.GRAVITY) + 0.3, pose: 'idle', action: PET_ACTION, data: { petId: pet.id } });
  }

  function dropPet(S, pet, x, y) {
    const c = charAt(S, pet, x, y);
    const ev = { S, pet, handled: false };
    if (c) ev.onChar = c;
    else {
      const o = I().dropTarget(S, pet, x, y, () => true);
      if (o) ev.onObject = o;
    }
    if (offer('petDropped', ev, pet)) return true;
    if (!ev.handled && c) { petBeside(S, pet, c); return true; }
    return false;                                                         // Cmd.drop: Körbchen, Boden
  }

  // Ding-Objekt (Tag 'ding') auf eine Figur: wird ihr Hand-Ding (type.item, sonst gleiche id)
  function dropThing(S, o, x, y) {
    if (!PS.World.hasTag(o, 'ding')) return false;
    const t = PS.R.types[o.type];
    const id = isName(t.item) ? t.item : o.type;
    const it = itemDef(id);
    if (!it) return false;
    const c = charAt(S, o, x, y);
    if (!c) return false;
    const data = o.state && o.state.itemData !== undefined ? o.state.itemData : null;
    if (!Sim.give(S, c, id, { data, from: null })) return false;          // geht nicht: landet wie ein Möbel
    const cx = o.x + t.w / 2, cy = isNum(o.heldY) ? o.heldY : c.y - Sim.metricsOf(c).h / 2;
    PS.World.removeObject(S, o.id, 'gegeben');
    puff(S, c, 'sparkle', cx, cy, 6, { spread: 6, vy: -12, life: 0.9 });
    sfx('sparkle');
    c.emote = { kind: 'happy', t: 0, dur: 1 };
    Sim.say(c, 'excited', 2);
    if (it.use) Sim.useItem(S, c, { fromUser: true });
    return true;
  }

  /**
   * Zusammenbringen beim Loslassen an (x, y) (Kopf dieser Datei): Figur, Tier oder Objekt, das gerade losgelassen
   * wird. Figur: Figur, Tier, Objekt (receive/Portal/use), Hotspot, Boden – in dieser Reihenfolge; sonst
   * charDropped/petDropped (übernehmbar) und Grundreaktion. Objekt: nur Dinge (Tag 'ding') auf eine Figur.
   * @param {object} e  Figur, Tier oder Objekt
   * @returns {boolean} erledigt (true: Cmd.drop/dropObj machen nichts mehr; false: Möbel benutzen, Körbchen, Landen)
   */
  Sim.dropAt = function (S, e, x, y) {
    if (!S || !e || !isNum(x) || !isNum(y)) return false;
    if (S.chars.indexOf(e) >= 0) return dropChar(S, e, x, y);
    if (I().isPet(S, e)) return dropPet(S, e, x, y);
    if (S.objects.indexOf(e) >= 0) return dropThing(S, e, x, y);
    return false;
  };

  Object.assign(Sim._internal, { itemTick, itemDone, startHug, canReceive, charAt, petAt, targetable });
})(globalThis.PS = globalThis.PS || {});
