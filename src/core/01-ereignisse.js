// Puppenstube – Ereignisbus und Filter (02 §4.9). Fundament (nach R3 eingefroren).
//
//   PS.on(name, fn)            Abo; fn(e). Packs abonnieren über def.on (PS.Packs.activate trägt ein).
//   PS.off(name, fn)           Abo beenden
//   PS.emit(name, e)           synchron in Abo-Reihenfolge; liefert e zurück (für e.handled)
//   PS.filter(name, value, e)  Wert durch alle Filter reichen; ohne Abonnenten nur ein Vergleich
//   PS.Events                  Listen der Kern-Ereignisse und -Filter, addFilter/removeFilter, count
//
// Regeln:
// - Jeder Handler läuft in try/catch. Ein Fehler zählt für die Quarantäne seines Packs
//   (PS.Packs.fail); im strikten Modus (Tests, #smoke) wird er sofort geworfen.
// - emit innerhalb eines Handlers ist erlaubt, bis 4 Ebenen tief; tiefer wird verworfen und gemeldet.
// - Übernehmbare Ereignisse (charDropped, petDropped) tragen e.handled = false. Ein Handler, der die
//   Situation übernimmt, setzt e.handled = true; spätere Handler sehen das. Nur wenn am Ende niemand
//   übernommen hat, führt der Kern seine Grundreaktion aus.
// - Ein Filter muss einen Wert liefern. undefined oder eine nicht endliche Zahl gilt als Fehler,
//   der Wert bleibt dann wie vor diesem Filter.
// - Ab- und Anmelden während einer Zustellung wirkt erst bei der nächsten (Listen werden kopiert).
(function (PS) {
  'use strict';

  // Ereignisse des Kerns. Pack-eigene heißen '<packId>:<name>'.
  const EVENTS = [
    'activated', 'stateNew', 'stateLoaded', 'beforeSave', 'packAdded',
    'dayStart', 'nightStart', 'seasonChange', 'weatherChange',
    'charSpawned', 'charRemoved', 'charStageChanged', 'charSelected', 'charPickedUp', 'charDropped', 'petDropped',
    'itemGiven', 'itemTaken', 'itemUsed', 'practice', 'relChanged', 'charAway', 'charReturned', 'homeChanged',
    'conditionStart', 'conditionEnd', 'speedChanged', 'hotspotTapped', 'worldTapped', 'needLow', 'needFull', 'moodChanged',
    'chatStart', 'chatEnd', 'actionChosen', 'objectAdded', 'objectRemoved', 'objectMoved', 'objectTapped',
    'objectUseStart', 'objectUseEnd', 'petSpawned', 'petTapped', 'petPetted',
    'travelStart', 'locationLeave', 'locationEnter', 'viewChanged', 'uiModeEnter', 'uiModeLeave',
    'kisteRein', 'kisteRaus', 'kisteDrauf',   // Spielzeugkiste (plan/07 §1.3, 52-kiste.js); kisteDrauf übernehmbar
    'spielweiseChanged', 'familienbandeChanged', 'lebensabschnitt',
  ];
  const TAKEOVER = { charDropped: true, petDropped: true, kisteDrauf: true, worldTapped: true };
  // Filter des Kerns. Weitere nur auf Kern-Wunsch (plan/core-requests/).
  const FILTERS = ['needDecay', 'useRate', 'actionScore', 'objectAvailable', 'moodScore', 'travelAllowed',
    'skyColors', 'walkSpeed', 'itemValue', 'ambient',
    'ausflugErlaubt',  // { S, c, to } nur bei eigenständigen Freizeit-Ausflügen
    'aufraeumen',    // plan/07 §1.2: 'kiste' | 'weg' | false, e = { S, o, why }
    'bleibtUeberNacht'];   // Welle B5: true = c bleibt über Nacht, wo es ist (kein Heimweg, kein Abholen), e = { S, c }
  const MAX_DEPTH = 4;
  const CUSTOM = /^[a-z][a-z0-9-]*:[A-Za-z0-9_-]+$/;

  const subs = Object.create(null);      // name → [{ fn, owner }]
  const filters = Object.create(null);
  let depth = 0;

  // Listen werden beim Ändern kopiert: eine laufende Zustellung behält ihre Liste.
  function add(map, name, fn, owner) {
    if (typeof name !== 'string' || !name) throw new TypeError('Ereignisname fehlt');
    if (typeof fn !== 'function') throw new TypeError('Handler für ' + name + ' ist keine Funktion');
    map[name] = (map[name] || []).concat([{ fn, owner: owner || null }]);
    return fn;
  }
  function remove(map, name, fn) {
    const list = map[name];
    if (!list) return false;
    const rest = list.filter((s) => s.fn !== fn);
    if (rest.length === list.length) return false;
    if (rest.length) map[name] = rest;
    else delete map[name];
    return true;
  }

  // Fehler eines Handlers: an PS.Packs (Quarantäne, strikter Modus); ohne Registry melden.
  function fail(owner, err, where) {
    const P = PS.Packs;
    if (P && typeof P.fail === 'function') return P.fail(owner, err, where);
    if (typeof console !== 'undefined') console.warn('[PS] ' + where + ': ' + ((err && err.message) || err));
    return undefined;
  }
  function blocked(owner) {
    const P = PS.Packs;
    return !!(owner && P && P.blocked(owner));
  }

  /**
   * Ereignis abonnieren.
   * @param {string} name   Kern-Ereignis (PS.Events.EVENTS) oder '<packId>:<name>'
   * @param {function(object)} fn
   * @param {string} [owner]  Pack-Id (setzt PS.Packs.activate); Fehler zählen dann für dessen Quarantäne
   * @returns {function} fn
   */
  function on(name, fn, owner) { return add(subs, name, fn, owner); }

  /** Abo beenden. @returns {boolean} ob es eins gab */
  function off(name, fn) { return remove(subs, name, fn); }

  /**
   * Ereignis senden, synchron.
   * @param {string} name
   * @param {object} [e]  Nutzdaten, immer mit S (außer activated)
   * @returns {object} e (bei übernehmbaren Ereignissen mit e.handled)
   */
  function emit(name, e) {
    if (e == null) e = {};
    if (TAKEOVER[name] && e.handled !== true) e.handled = false;
    const list = subs[name];
    if (!list) return e;
    if (depth >= MAX_DEPTH) {
      fail(null, new Error('Ereignis ' + name + ' zu tief verschachtelt (mehr als ' + MAX_DEPTH + ' Ebenen), verworfen'), 'emit ' + name);
      return e;
    }
    depth++;
    try {
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        if (s.owner && blocked(s.owner)) continue;
        try { s.fn(e); } catch (err) { fail(s.owner, err, 'on.' + name); }
      }
    } finally {
      depth--;
    }
    return e;
  }

  /**
   * Wert durch alle Filter dieses Namens reichen (in Anmelde-Reihenfolge).
   * @param {string} name  einer aus PS.Events.FILTERS
   * @param {*} value
   * @param {object} [e]   Zusatzdaten, z. B. { S, c, need }
   * @returns {*} gefilterter Wert; ohne Filter unverändert
   */
  function filter(name, value, e) {
    const list = filters[name];
    if (!list) return value;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (s.owner && blocked(s.owner)) continue;
      let v;
      try { v = s.fn(value, e); } catch (err) { fail(s.owner, err, 'filters.' + name); continue; }
      if (v === undefined || (typeof v === 'number' && !isFinite(v))) {
        fail(s.owner, new Error('Filter ' + name + ' liefert ' + v), 'filters.' + name);
        continue;
      }
      value = v;
    }
    return value;
  }

  PS.on = on;
  PS.off = off;
  PS.emit = emit;
  PS.filter = filter;
  PS.Events = {
    EVENTS: Object.freeze(EVENTS.slice()),
    FILTERS: Object.freeze(FILTERS.slice()),
    TAKEOVER: Object.freeze(Object.assign({}, TAKEOVER)),
    MAX_DEPTH,
    /** Kern-Ereignis oder '<packId>:<name>'? */
    isEvent: (name) => EVENTS.indexOf(name) >= 0 || CUSTOM.test(String(name)),
    isFilter: (name) => FILTERS.indexOf(name) >= 0,
    /** Filter anmelden (Packs: über def.filters). @returns {function} fn */
    addFilter: (name, fn, owner) => add(filters, name, fn, owner),
    removeFilter: (name, fn) => remove(filters, name, fn),
    /** Anzahl Abos eines Ereignisses (oder Filters mit kind 'filter'), z. B. um teure Nutzdaten zu sparen */
    count: (name, kind) => ((kind === 'filter' ? filters : subs)[name] || []).length,
    /** Alle Abos und Filter eines Packs entfernen (für Tests). @returns {number} Anzahl */
    removeOwner(owner) {
      let n = 0;
      for (const map of [subs, filters]) {
        for (const name of Object.keys(map)) {
          const rest = map[name].filter((s) => s.owner !== owner);
          n += map[name].length - rest.length;
          if (rest.length) map[name] = rest;
          else delete map[name];
        }
      }
      return n;
    },
  };
})(globalThis.PS = globalThis.PS || {});
