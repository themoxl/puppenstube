// Puppenstube – Welt (PS.World, 02 §4.3): Objekte zur Laufzeit hinzufügen und entfernen, Platz prüfen, Tags,
// Platzierungen der Packs. Spur A. Stand A1: hasTag. Stand A4: makeObject, addObject, removeObject (Hand-Dinge
// abstellen, Ding an eine Figur geben, Packs wie einrichten/besuch/sport).
// Stand A5: isFree (Grundfläche gegen andere Bodenobjekte des Ortes), Platzierungen (02 §4.3):
//   placements: [{ id, type, loc, level, x, ifFree?, room?, state? }, { replace: '<objekt-id>', type }]
//   - placeAll(S): alle Platzierungen aller aktiven Packs (Aktivierungsreihenfolge) still in S.objects
//     (PS.Sim.newState, neues Spiel und Grundzustand beim Laden).
//   - placePack(S, packId): die Platzierungen eines Packs, das in einem bestehenden Spielstand neu ist
//     (Spielstand vor added); sendet objectAdded (reason 'platzierung'). Vorhandene ids werden übersprungen.
//   - ifFree: nur, wenn isFree; sonst entfällt das Objekt (bleibt über den Katalog erreichbar). Unbekannter Ort
//     oder Typ: still übersprungen. Höchstens PS.LIMITS.objectsPerLoc je Ort.
//   - replace: das vorhandene Objekt bekommt den neuen Typ, id und Ort bleiben, o.base = alter Typ (fällt beim
//     Laden ohne das Pack darauf zurück). Ein schon ersetztes Objekt (base gesetzt) bleibt, wie es ist.
// Kernpflege (K3, Entscheidung 5):
//   - isFree(loc, level, x, w, S, exceptId, type): mit type prüfen Wand- und Deckendinge (type.wall/ceiling) nur gegen
//     Wand- und Deckendinge, deren Rechteck (x und Höhe) sich schneidet; Bodendinge nur gegen Bodendinge. Bodendinge mit
//     use, receive oder portal halten die Hotspots haustuer und gartentuer frei (und jeden Hotspot mit keepFree).
//   - Reihenfolge beim Platzieren: Portale zuerst (auch mit ifFree), dann ohne ifFree, dann je Ort die ifFree-Platzierungen des
//     Orts-Besitzers, dann fremde ifFree-Platzierungen; innerhalb gleich in Aktivierungsreihenfolge.
//   - Zimmergrenzen: fremde Platzierungen in einem Ort mit L.placeX (zuhause) werden ins nächste Zimmer geschoben.
//   - dropped(): entfallene Platzierungen des letzten placeAll/placePack ({ pack, id, type, loc, why }) für PS.Debug
//     und den Vertragstest „Portal ohne catalog fehlt“.
//   - moveObject(S, id, { loc, level, x }) (K7, Entscheidung 8): Ort, Ebene oder x wechseln, sendet objectMoved.
// Aufräumen (plan/07 §1.3 Nr. 2): addObject in einem vollen Ort des Zuhauses (Ortsgruppe von PS.Loc.home) macht erst
//   Platz: PS.Kiste.platz legt das älteste Kram-Ding dieses Ortes in die Spielzeugkiste (Funkeln, wenn zu sehen),
//   dann wird aufgestellt. Nur wenn dort nichts Kram ist, bleibt es bei null (why 'voll'). Andere Orte: wie bisher.
// Ein Objekt (02 §4.2): { id, type, loc, level, x, state: { on, t, open, wiggle, v, …type.state }, ext: {} }.
// Ereignisse: objectAdded { S, o, reason }, objectRemoved { S, o, reason }.
// Einträge dieser Datei: PS.World.addObject, removeObject, isFree, hasTag; dazu makeObject (Kern-Wunsch Spur B),
// placeAll, placePack (Kern-Wunsch Spur B); Kernpflege: dropped, moveObject.
(function (PS) {
  'use strict';
  const hasOwn = Object.prototype.hasOwnProperty;
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const Sim = () => PS.Sim;
  const locOf = (e) => (PS.Sim && PS.Sim.locOf ? PS.Sim.locOf(e) : (e && e.loc) || PS.Loc.home);
  // Startwerte jedes Objekt-Zustands (wie die Startaufstellung des Grundhauses)
  const STATE0 = { on: false, t: 0, open: 0, wiggle: 0, v: 0 };
  const clone = (v) => JSON.parse(JSON.stringify(v));

  // Typ registriert und sein Pack nicht in Quarantäne?
  function typeOk(type) {
    if (typeof type !== 'string' || !hasOwn.call(PS.R.types, type)) return false;
    const owner = PS.Packs.owner('types', type);
    return !(owner && PS.Packs.blocked(owner));
  }

  const isName = (v) => typeof v === 'string' && v.length > 0;
  const taken = (S, id) => {
    for (const o of S.objects) if (o.id === id) return true;
    const lager = S.ext && S.ext.wohnraum && S.ext.wohnraum.lager;
    return Array.isArray(lager) && lager.some((o) => o && o.id === id);
  };
  // freie id '<type>~<n>'
  function freeId(S, type) {
    let n = 1;
    while (taken(S, type + '~' + n)) n++;
    return type + '~' + n;
  }

  const MAX_PER_LOC = () => (PS.LIMITS && PS.LIMITS.objectsPerLoc) || 120;
  function countIn(S, loc) {
    let n = 0;
    for (const x of S.objects) if (locOf(x) === loc) n++;
    return n;
  }

  // Kernpflege K3: Wand- und Deckendinge, Rechteck eines Typs an (level, x) im Ort L
  const onWall = (t) => !!(t && (t.wall || t.ceiling));
  const KEEP_FREE = ['haustuer', 'gartentuer'];
  function rectOf(L, t, level, x) {
    let bottom = L.floorY(level) - (t.wall || 0);
    if (t.ceiling) bottom = L.ceilY(level) + t.h;
    return { x, y: bottom - t.h, w: t.w, h: t.h };
  }

  // Entfallene Platzierungen (placeAll/placePack), für PS.Debug und Vertragstests
  let dropped = [];
  function drop(pl, why) {
    if (dropped.length < 500) {
      dropped.push({ pack: pl.pack || null, id: pl.id || null, type: pl.type, loc: typeof pl.loc === 'string' ? pl.loc : PS.Loc.home, why });
    }
    return null;
  }

  // Reihenfolge (K3 Nr. 2): 0 Portale (auch mit ifFree: ohne sie kommt man nie hin), 1 übrige ohne ifFree (auch
  // replace), 2 ifFree des Orts-Besitzers, 3 fremde ifFree; stabil (Aktivierungsreihenfolge bleibt in jeder Gruppe)
  function ordered(list) {
    const rank = (pl) => {
      if (!pl || typeof pl !== 'object') return 1;
      if (pl.replace == null && typeOk(pl.type) && PS.R.types[pl.type].portal) return 0;
      if (!pl.ifFree) return 1;
      const loc = typeof pl.loc === 'string' ? pl.loc : PS.Loc.home;
      return PS.Loc.owner && PS.Loc.owner(loc) === pl.pack ? 2 : 3;
    };
    return list.map((pl, i) => ({ pl, i, r: rank(pl) })).sort((a, b) => a.r - b.r || a.i - b.i).map((e) => e.pl);
  }

  // Eine Platzierung anwenden; silent: ohne objectAdded (neuer Zustand). @returns {object|null} neues/ersetztes Objekt
  function place(S, pl, silent) {
    if (!pl || typeof pl !== 'object') return null;
    if (!typeOk(pl.type)) return pl.ifFree ? drop(pl, 'typ') : null;
    const t = PS.R.types[pl.type];
    if (pl.replace != null) {
      const o = S.objects.find((x) => x.id === pl.replace);
      if (!o || o.base || o.type === pl.type) return null;
      // wer es benutzt oder hingeht, hört auf (die Plätze des neuen Typs können anders sein)
      if (Sim() && Sim()._internal && Array.isArray(S.chars)) {
        const I = Sim()._internal;
        for (const c of S.chars) {
          if (c.mode === 'use' && c.use && c.use.objId === o.id) I.finishUse(S, c, true);
          if ((c.goal && c.goal.objId === o.id) || (c.dropUse && c.dropUse.objId === o.id)) I.cancel(S, c);
        }
      }
      o.base = o.type;
      o.type = pl.type;
      o.state = Object.assign({}, STATE0, t.state ? clone(t.state) : {}, { on: !!(o.state && o.state.on) });
      o.occ = null;
      return o;
    }
    const loc = typeof pl.loc === 'string' ? pl.loc : PS.Loc.home;
    const L = PS.Loc.get(loc);
    if (!L) return drop(pl, 'ort');                                 // Ort gibt es (noch) nicht: still überspringen
    if (isName(pl.id) && taken(S, pl.id)) return null;
    let x = pl.x;
    // Zimmergrenzen (K3 Nr. 3): fremde Dinge nie in eine Wand, sondern ganz ins nächste Zimmer
    if (typeof L.placeX === 'function' && isNum(x) && PS.Loc.owner && PS.Loc.owner(loc) !== pl.pack) {
      const nx = L.placeX(pl.level, x, t.w);
      if (isNum(nx)) x = Math.round(nx);
    }
    if (pl.ifFree && !PS.World.isFree(loc, pl.level, x, t.w, S, null, pl.type)) return drop(pl, 'belegt');
    const spec = { id: pl.id, type: pl.type, loc, level: pl.level, x };
    if (pl.state && typeof pl.state === 'object') spec.state = pl.state;
    let o;
    if (silent) {
      if (countIn(S, loc) >= MAX_PER_LOC()) return drop(pl, 'voll');
      o = PS.World.makeObject(S, spec);
      if (o) S.objects.push(o);
    } else {
      spec.reason = 'platzierung';
      o = PS.World.addObject(S, spec);                              // Grenze je Ort, objectAdded
    }
    if (!o) return drop(pl, countIn(S, loc) >= MAX_PER_LOC() ? 'voll' : 'ungueltig');
    if (o && isName(pl.room)) o.room = pl.room;                    // Deckenlampe: schaltet dieses Zimmer
    return o || null;
  }

  PS.World = {
    /**
     * Objekt in der Kern-Form bauen, ohne es in S.objects einzutragen und ohne Ereignis (Spielstand, Packs).
     * spec.id bleibt, wie sie ist; ohne id: '<type>~<n>' (frei in S). x wird auf [0, L.width − w] begrenzt;
     * state = Startwerte + type.state + spec.state (JSON); o.ext = {}.
     * @param {{type: string, loc?: string, level: number, x: number, id?: string, state?: object}} spec
     * @returns {object|null} null bei unbekanntem Typ, Ort oder Ebene
     */
    makeObject(S, spec) {
      if (!spec || typeof spec !== 'object' || !typeOk(spec.type)) return null;
      const t = PS.R.types[spec.type];
      const loc = typeof spec.loc === 'string' ? spec.loc : PS.Loc.home;
      const L = PS.Loc.get(loc);
      if (!L || !Number.isInteger(spec.level) || !L.levels[spec.level] || !isNum(spec.x)) return null;
      const maxX = Math.max(0, (L.width || PS.WORLD_W) - t.w);
      const state = Object.assign({}, STATE0, t.state ? clone(t.state) : {}, spec.state && typeof spec.state === 'object' ? clone(spec.state) : {});
      const id = isName(spec.id) ? spec.id : S && Array.isArray(S.objects) ? freeId(S, spec.type) : spec.type + '~1';
      return { id, type: spec.type, loc, level: spec.level, x: Math.round(Math.min(maxX, Math.max(0, spec.x))), state, ext: {} };
    },
    /**
     * Objekt anlegen; sendet objectAdded. Ohne id (oder vergeben) vergibt der Kern '<type>~<n>'. Bodendinge stellt
     * L.placeX ganz in ein Zimmer (Kernpflege, wie Abstellen und Laden).
     * Höchstens PS.LIMITS.objectsPerLoc je Ort. Ist ein Ort des Zuhauses voll, legt PS.Kiste.platz erst das älteste
     * Kram-Ding dieses Ortes in die Spielzeugkiste (plan/07); null nur, wenn nichts Platz macht (anderer Ort voll,
     * im Zuhause kein Kram).
     * @param {{type: string, loc?: string, level: number, x: number, id?: string, state?: object, reason?: string}} spec
     * @returns {object|null} das neue Objekt
     */
    addObject(S, spec) {
      if (!S || !Array.isArray(S.objects) || !spec || typeof spec !== 'object') return null;
      const o = PS.World.makeObject(S, isName(spec.id) && taken(S, spec.id) ? Object.assign({}, spec, { id: null }) : spec);
      if (!o) return null;
      // Kernpflege: Bodendinge nie in eine Wand (L.placeX wie beim Abstellen und beim Laden; sonst verschiebt erst das
      // Laden sie und der Spielstand kommt anders zurück)
      const L = PS.Loc.get(o.loc), t = PS.R.types[o.type];
      if (L && typeof L.placeX === 'function' && !t.wall && !t.ceiling) {
        const nx = L.placeX(o.level, o.x, t.w);
        if (isNum(nx)) o.x = Math.round(nx);
      }
      const here = countIn(S, o.loc), max = MAX_PER_LOC();
      if (here >= max) {
        // Zuhause: erst Kram in die Spielzeugkiste (52-kiste.js), dann aufstellen
        const K = PS.Kiste, home = PS.Loc.groupOf ? PS.Loc.groupOf(PS.Loc.home) : PS.Loc.home;
        const atHome = PS.Loc.groupOf ? PS.Loc.groupOf(o.loc) === home : o.loc === PS.Loc.home;
        if (!(atHome && K && typeof K.platz === 'function')) return null;
        K.platz(S, o.loc, here - max + 1);
        if (countIn(S, o.loc) >= max) return null;
      }
      S.objects.push(o);
      PS.emit('objectAdded', { S, o, reason: spec.reason || null });
      return o;
    },
    /**
     * Objekt entfernen: wer es benutzt oder hingeht, hört auf; wer darauf mitfährt, steigt ab (PS.Sim.detach).
     * Sendet objectRemoved. @returns {boolean} entfernt
     */
    removeObject(S, id, reason) {
      if (!S || !Array.isArray(S.objects)) return false;
      const i = S.objects.findIndex((o) => o.id === id);
      if (i < 0) return false;
      const o = S.objects[i];
      const I = Sim()._internal;
      for (const c of S.chars) {
        if (c.mode === 'use' && c.use && c.use.objId === id) I.finishUse(S, c, true);
        if ((c.goal && c.goal.objId === id) || (c.dropUse && c.dropUse.objId === id)) I.cancel(S, c);
      }
      const riders = S.chars.concat(PS.Pets.list(S));
      for (const e of riders) if (e.mode === 'carried' && e.carrier && e.carrier.kind === 'obj' && e.carrier.id === id) Sim().detach(S, e);
      S.objects.splice(S.objects.indexOf(o), 1);
      o.occ = null;
      PS.emit('objectRemoved', { S, o, reason: reason || null });
      return true;
    },
    /**
     * Ist die Grundfläche [x, x + w) auf dieser Ebene des Ortes frei von anderen Bodenobjekten? Wand- und
     * Deckengegenstände und Getragenes zählen nicht (wie L.isFree der Spur D).
     * @param {object} [S]  Zustand (sonst PS.state)
     * @param {string} [exceptId]  dieses Objekt nicht mitzählen (z. B. beim Verschieben)
     * @returns {boolean}
     */
    isFree(loc, level, x, w, S, exceptId, ty) {
      S = S || PS.state;
      if (!S || !Array.isArray(S.objects)) return true;
      const at = loc == null ? PS.Loc.home : loc;
      const nt = typeof ty === 'string' ? PS.R.types[ty] : ty && typeof ty === 'object' ? ty : null;
      const L = nt ? PS.Loc.get(at) : null;
      const wallMode = !!(L && onWall(nt));
      const me = wallMode ? rectOf(L, Object.assign({}, nt, { w }), level, x) : null;
      for (const o of S.objects) {
        if (o.held || o.level !== level || o.id === exceptId || locOf(o) !== at) continue;
        const t = PS.R.types[o.type];
        if (!t) continue;
        if (wallMode) {
          // Wand gegen Wand: nur, wenn sich die Rechtecke (x und Höhe) schneiden
          if (!onWall(t)) continue;
          const r = rectOf(L, t, o.level, o.x);
          if (r.x < x + w && r.x + r.w > x && r.y < me.y + me.h && r.y + r.h > me.y) return false;
          continue;
        }
        if (onWall(t)) continue;
        if (o.x < x + w && o.x + t.w > x) return false;
      }
      // Hotspots freihalten (K3 Nr. 4): Bodendinge, die man benutzt, bekommt oder durch die man reist
      if (L && !wallMode && (nt.use || nt.receive || nt.portal)) {
        for (const h of L.hotspots || []) {
          if (h.level === level && (KEEP_FREE.indexOf(h.id) >= 0 || h.keepFree) && h.x0 < x + w && h.x1 > x) return false;
        }
      }
      return true;
    },
    /**
     * Platzierungen aller aktiven Packs (PS.R.placements, Aktivierungsreihenfolge) still anwenden: neuer Zustand.
     * Vor PS.Packs.activate gibt es keine (die Typen sind dann noch unbekannt).
     * @returns {number} angelegte oder ersetzte Objekte
     */
    placeAll(S) {
      if (!S || !Array.isArray(S.objects)) return 0;
      dropped = [];
      let n = 0;
      for (const pl of ordered(PS.R.placements)) if (place(S, pl, true)) n++;
      return n;
    },
    /**
     * Platzierungen eines Packs auf einen bestehenden Spielstand anwenden (das Pack ist darin neu; vor added).
     * Sendet objectAdded { reason: 'platzierung' }; vorhandene ids, unbekannte Orte, belegte Plätze (ifFree)
     * werden übersprungen. Ein zweiter Aufruf legt nichts doppelt an.
     * @returns {number} angelegte oder ersetzte Objekte
     */
    placePack(S, packId) {
      if (!S || !Array.isArray(S.objects)) return 0;
      dropped = [];
      let n = 0;
      for (const pl of ordered(PS.R.placements.filter((p) => p.pack === packId))) if (place(S, pl, false)) n++;
      return n;
    },
    /**
     * Entfallene Platzierungen des letzten placeAll/placePack (Kernpflege K3 Nr. 5): [{ pack, id, type, loc, why }],
     * why: 'belegt' (ifFree, Platz nicht frei), 'voll' (PS.LIMITS.objectsPerLoc), 'ort' (Ort fehlt), 'typ', 'ungueltig'.
     * Vorhandene ids (Laden, zweiter Aufruf) zählen nicht.
     * @returns {object[]} Kopie
     */
    dropped() { return dropped.map((d) => Object.assign({}, d)); },
    /**
     * Objekt verschieben (Kernpflege K7): anderer Ort, andere Ebene und/oder anderes x. Wechseln Ort oder Ebene, hört
     * auf, wer es benutzt oder hingeht. x wird auf [0, L.width − w] begrenzt. Sendet objectMoved
     * { S, o, reason: to.reason || 'move', from: { loc, level, x } }, nur wenn sich etwas geändert hat.
     * Reine x-Bewegungen im selben Ort darf type.tick auch direkt in o.x schreiben (Zeichenreihenfolge verträgt das).
     * @param {{loc?: string, level?: number, x?: number, reason?: string}} to
     * @returns {boolean} verschoben (false: unbekanntes Objekt oder Ziel, getragen, Ziel-Ort voll, nichts geändert)
     */
    moveObject(S, id, to) {
      if (!S || !Array.isArray(S.objects) || !to || typeof to !== 'object') return false;
      const o = id && typeof id === 'object' ? id : S.objects.find((x) => x.id === id);
      if (!o || S.objects.indexOf(o) < 0 || o.held) return false;
      const t = PS.R.types[o.type];
      const loc = typeof to.loc === 'string' ? to.loc : locOf(o);
      const L = PS.Loc.get(loc);
      const level = Number.isInteger(to.level) ? to.level : o.level;
      if (!L || !t || !L.levels[level]) return false;
      if (loc !== locOf(o) && countIn(S, loc) >= MAX_PER_LOC()) return false;
      const x = Math.round(Math.min(Math.max(0, (L.width || PS.WORLD_W) - t.w), Math.max(0, isNum(to.x) ? to.x : o.x)));
      const from = { loc: locOf(o), level: o.level, x: o.x };
      if (from.loc === loc && from.level === level && from.x === x) return false;
      if (from.loc !== loc || from.level !== level) {
        const I = Sim() && Sim()._internal;
        if (I) {
          for (const c of S.chars) {
            if (c.mode === 'use' && c.use && c.use.objId === o.id) I.finishUse(S, c, true);
            if ((c.goal && c.goal.objId === o.id) || (c.dropUse && c.dropUse.objId === o.id)) I.cancel(S, c);
          }
        }
      }
      o.loc = loc;
      o.level = level;
      o.x = x;
      PS.emit('objectMoved', { S, o, reason: to.reason || 'move', from });
      return true;
    },
    /**
     * Hat ein Objekt (oder ein Typname) dieses Tag (02 §4.2, §4.18)? Packs sprechen fremde Möbel nur so an,
     * z. B. hasTag(o, 'herd') statt über den Typnamen 'stove'. type.skill zählt als Tag 'skill:<f>' (KW10).
     * @param {object|string} o  Objekt { type } oder Typname
     * @param {string} tag
     * @returns {boolean}
     */
    hasTag(o, tag) {
      const t = PS.R.types[typeof o === 'string' ? o : o && o.type];
      if (!t) return false;
      if (t.tags && t.tags.indexOf(tag) >= 0) return true;
      if (t.skill && tag.indexOf('skill:') === 0) {
        const s = tag.slice(6);
        return t.skill === s || (Array.isArray(t.skill) && t.skill.indexOf(s) >= 0);
      }
      return false;
    },
  };
})(globalThis.PS = globalThis.PS || {});
