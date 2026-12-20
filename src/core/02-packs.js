// Puppenstube – Pack-Registry (02 §4.1): PS.Packs, PS.R, Validierung, Aktivierung, Quarantäne. Fundament
// (nach R3 eingefroren).
//
// Lebenszyklus: Eine Pack-Datei ruft beim Laden nur PS.Packs.register(def) auf (weitere Dateien eines
// Ordner-Packs: PS.Packs.addTo(id, teil)). Erst PS.Packs.activate(opts) (boot/main.js, Test-Harness)
//   1. prüft coreApi und requires (fehlt eins, ist das Pack aus, und alle, die es brauchen, auch),
//   2. sortiert topologisch (requires und vorhandene optional), bei Gleichstand nach Ladereihenfolge,
//   3. validiert jedes Pack vollständig (Namen, Pflichtfelder, Grenzen, Dienste),
//   4. übernimmt den Inhalt nach PS.R, meldet on/filters an, leitet Klänge an PS.audio weiter.
// Ein Pack mit Fehlern wird ganz abgelehnt, nie halb übernommen. Fehler sammelt PS.Packs.errors().
//
// Namen: Alle Packs außer den Kernpacks (kern, grundhaus, katze) registrieren als '<packId>:<kurz>'
// (oder genau '<packId>', z. B. ein Ort). Jeder Name ist je Registry global eindeutig: Der zweite
// lehnt sein Pack ab. Ausnahme Ordner-Packs: gleicher Name in zwei Dateien desselben Packs ist ein Fehler,
// gleiche Hooks/on/filters werden nacheinander ausgeführt.
//
// Fehler zur Laufzeit (PS.Packs.call, Ereignisse, Filter, Dienste): Nach 3 Fehlern kommt ein Pack in
// Quarantäne (blocked(id) = true): Hooks, Abos, Filter und api() sind aus. Kernpacks nie.
// Im strikten Modus (Tests, #smoke) wird jeder Fehler sofort geworfen, auch beim Aktivieren.
(function (PS) {
  'use strict';

  PS.API = 2;                                  // Kern-API (seit R-Ende/core-v2: 2; Packs mit coreApi 1 laufen weiter)
  const CORE = ['kern', 'grundhaus', 'katze'];
  const SERVICES = ['wallet', 'feelings', 'skills'];
  const ID = /^[a-z][a-z0-9-]{1,30}$/;
  const MAX_FAILS = 3;

  // Registries mit Namen als Schlüssel, Listen mit id je Eintrag, sonstige Felder der Definition
  const KEYED = ['types', 'poses', 'faces', 'needs', 'moods', 'conditions', 'actions', 'taps', 'particles',
    'icons', 'items', 'stages', 'species', 'sounds', 'loops', 'ambients'];
  const LISTS = ['placements', 'charLayers', 'locations', 'render'];
  const HOOKS = ['tick', 'tickSlow', 'newGame', 'added', 'loaded'];
  const META = ['version', 'coreApi', 'title', 'canDisable'];
  const OBJECTS = ['api', 'tune', 'provides', 'theme'];
  const UI_LISTS = ['buttons', 'hud', 'selHud', 'parentMenu'];
  const UI_KEYED = ['modes', 'settings'];
  // Feste Knopfplätze für Kinder (02 §4.16): Platz → Packs, die dort je einen Knopf haben dürfen
  const SLOTS = { 'oben-rechts': ['album', 'musik-ruhig', 'beziehungen'], 'unten-links': ['einrichten', 'familien-editor'] };
  const BANDS = ['notfall', 'routine', 'wunsch'];
  const RING_ON = ['char', 'pet', 'baby'];
  const CHAR_Z = ['unter', 'beine', 'koerper', 'arme', 'kopf', 'ueber'];
  const PLACE = ['innen', 'aussen', 'beides'];
  const SKILL = /^[a-z]+$/;

  // ---------------------------------------------------------------------------
  // Registries (PS.R): gefüllt von activate, in Aktivierungsreihenfolge
  const R = {};
  for (const k of KEYED) R[k] = {};
  R.locations = {};               // id → Ortsdefinition
  R.placements = [];              // Kopien mit .pack
  R.charLayers = [];
  R.render = [];
  R.looks = {};                   // Kategorie → { name: … } bzw. [ … ]
  R.theme = {};                   // packId → Farben aus def.theme
  R.ui = { buttons: [], hud: [], selHud: [], parentMenu: [], modes: {}, settings: {} };   // settings: packId → {…}
  PS.R = R;
  PS.Tuning = { actions: {} };    // Gewichte je Aktion (Standard 1), gesetzt von 99-abstimmung

  const owners = {};              // Registry → Name → packId
  const packs = [];               // { id, seq, def, error, active, quarantined, fails, off }
  const byId = Object.create(null);
  const errs = [];
  const providers = {};           // Dienst → { id, impl }
  let order = [];                 // aktive Packs in Aktivierungsreihenfolge
  const hookOrder = Object.create(null); // aktivierte Empfänger je Hook, keine Vollsuche pro Simulationsschritt
  let strict = false, activated = false;

  const isFn = (f) => typeof f === 'function';
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const isNum = (n) => typeof n === 'number' && isFinite(n);
  const isStr = (s) => typeof s === 'string';
  const isInt0 = (n) => Number.isInteger(n) && n >= 0;
  const strList = (a) => Array.isArray(a) && a.every((x) => typeof x === 'string');
  // HD-Bild (plan/04 §5.4): Frame-Name (nicht leer) oder Funktion, die einen liefert
  const sprOk = (v) => isFn(v) || (typeof v === 'string' && v.length > 0);
  const warn = (m) => { if (typeof console !== 'undefined') console.warn('[PS] ' + m); };

  function record(id, where, msg) {
    errs.push({ id: id || null, where, msg });
    warn('Pack ' + (id || '?') + ' ' + where + ': ' + msg);
  }
  function bad(p, where, msg) {
    record(p.id, where, msg);
    if (!p.error) p.error = msg;
  }

  // ---------------------------------------------------------------------------
  // Registrieren und Zusammenführen (Ordner-Packs)
  const compose = (f, g) => function () { f.apply(this, arguments); return g.apply(this, arguments); };
  const composeFilter = (f, g) => function (v, e) { return g.call(this, f.call(this, v, e), e); };

  function mergeKeyed(p, where, into, part, label, joiner) {
    if (!isObj(part)) return bad(p, where, label + ' muss ein Objekt sein');
    for (const k of Object.keys(part)) {
      if (into[k] === undefined) into[k] = part[k];
      else if (joiner && isFn(into[k]) && isFn(part[k])) into[k] = joiner(into[k], part[k]);
      else bad(p, where, label + '.' + k + ' doppelt im Pack ' + p.id);
    }
  }
  function mergeList(p, where, d, key, part, label) {
    if (!Array.isArray(part)) return bad(p, where, label + ' muss eine Liste sein');
    d[key] = (d[key] || []).concat(part);
  }

  function merge(p, part, where) {
    const d = p.def;
    for (const k of Object.keys(part)) {
      const v = part[k];
      if (v === undefined || k === 'id') continue;
      if (META.indexOf(k) >= 0) {
        if (d[k] !== undefined && d[k] !== v) bad(p, where, k + ' ist schon gesetzt (' + d[k] + ')');
        else d[k] = v;
      } else if (k === 'requires' || k === 'optional') {
        if (!strList(v)) bad(p, where, k + ' muss eine Liste von Pack-Ids sein');
        else d[k] = (d[k] || []).concat(v.filter((x) => (d[k] || []).indexOf(x) < 0));
      } else if (k === 'extraFrames') {
        // HD (plan/04 §9.2 Punkt 14): Frames bzw. Präfixe ('<name>' deckt '<name>.*'), die nur Code erreicht
        // (overlay, Render-Haken, Album); nur für den Hinweis „ungenutzte Frames“ im Vertragstest
        if (!strList(v) || v.some((x) => !x)) bad(p, where, 'extraFrames muss eine Liste von Frame-Namen sein');
        else d.extraFrames = (d.extraFrames || []).concat(v.filter((x) => (d.extraFrames || []).indexOf(x) < 0));
      } else if ((k === 'tune' || k === 'api') && d[k] === undefined && isObj(v)) {
        d[k] = v;           // dasselbe Objekt: das Pack sieht Änderungen über PS.Packs.tune sofort
      } else if (KEYED.indexOf(k) >= 0 || OBJECTS.indexOf(k) >= 0) {
        mergeKeyed(p, where, d[k] || (d[k] = {}), v, k);
      } else if (LISTS.indexOf(k) >= 0) {
        mergeList(p, where, d, k, v, k);
      } else if (k === 'on') {
        mergeKeyed(p, where, d.on || (d.on = {}), v, k, compose);
      } else if (k === 'filters') {
        mergeKeyed(p, where, d.filters || (d.filters = {}), v, k, composeFilter);
      } else if (HOOKS.indexOf(k) >= 0) {
        if (!isFn(v)) bad(p, where, k + ' muss eine Funktion sein');
        else d[k] = d[k] ? compose(d[k], v) : v;
      } else if (k === 'save') {
        if (!isObj(v)) bad(p, where, 'save muss ein Objekt sein');
        else mergeKeyed(p, where, d.save || (d.save = {}), v, 'save');
      } else if (k === 'looks') {
        if (!isObj(v)) { bad(p, where, 'looks muss ein Objekt sein'); continue; }
        const L = d.looks || (d.looks = {});
        for (const cat of Object.keys(v)) {
          if (Array.isArray(v[cat])) mergeList(p, where, L, cat, v[cat], 'looks.' + cat);
          else mergeKeyed(p, where, L[cat] || (L[cat] = {}), v[cat], 'looks.' + cat);
        }
      } else if (k === 'ui') {
        if (!isObj(v)) { bad(p, where, 'ui muss ein Objekt sein'); continue; }
        const U = d.ui || (d.ui = {});
        for (const u of Object.keys(v)) {
          if (UI_LISTS.indexOf(u) >= 0) mergeList(p, where, U, u, v[u], 'ui.' + u);
          else if (UI_KEYED.indexOf(u) >= 0) mergeKeyed(p, where, U[u] || (U[u] = {}), v[u], 'ui.' + u);
          else bad(p, where, 'unbekanntes Feld ui.' + u);
        }
      } else {
        bad(p, where, 'unbekanntes Feld ' + k);
      }
    }
  }

  /**
   * Pack registrieren (beim Laden der Pack-Datei; sonst nichts tun).
   * @param {object} def  Definition nach 02 §4.1, mindestens { id, version, coreApi }
   * @returns {boolean} angenommen (Fehler stehen in errors())
   */
  function register(def) {
    const id = def && def.id;
    if (typeof id !== 'string' || !ID.test(id)) { record(String(id), 'register', 'ungültige id (erlaubt: ' + ID + ')'); return false; }
    if (activated) { record(id, 'register', 'zu spät: PS.Packs.activate lief schon'); return false; }
    if (byId[id]) {
      record(id, 'register', 'doppelte id: ' + id + ' ist schon registriert (weitere Dateien eines Ordner-Packs: PS.Packs.addTo)');
      return false;
    }
    const p = { id, seq: packs.length, def: { id }, error: null, active: false, quarantined: false, fails: 0, off: null };
    packs.push(p);
    byId[id] = p;
    merge(p, def, 'register');
    return !p.error;
  }

  /**
   * Weitere Datei eines Ordner-Packs: Teil-Definition dazunehmen (Registries zusammenführen).
   * @param {string} id  schon registriertes Pack
   * @param {object} part
   * @returns {boolean}
   */
  function addTo(id, part) {
    const p = byId[id];
    if (!p) { record(id, 'addTo', 'Pack ' + id + ' ist nicht registriert (register gehört in die erste Datei)'); return false; }
    if (activated) { record(id, 'addTo', 'zu spät: PS.Packs.activate lief schon'); return false; }
    if (!isObj(part)) { bad(p, 'addTo', 'Teil-Definition fehlt'); return false; }
    if (part.id != null && part.id !== id) { bad(p, 'addTo', 'id ' + part.id + ' passt nicht zu ' + id); return false; }
    const before = p.error;
    merge(p, part, 'addTo');
    return p.error === before;
  }

  // ---------------------------------------------------------------------------
  // Validierung gegen die bisher übernommenen Packs (Namen, Pflichtfelder, Grenzen)
  function validate(p) {
    const d = p.def, id = p.id, core = CORE.indexOf(id) >= 0, out = [];
    const err = (m) => out.push(m);
    const own = (reg, n) => owners[reg] && owners[reg][n];
    const named = (reg, n) => {
      if (typeof n !== 'string' || !n) return err(reg + ': Name fehlt');
      if (!core && n !== id && n.indexOf(id + ':') !== 0) err(reg + ': ' + n + ' muss ' + id + ':<name> heißen');
      if (own(reg, n)) err(reg + ': ' + n + ' gibt es schon (Pack ' + own(reg, n) + ')');
    };
    const each = (reg, fn) => { const o = d[reg] || {}; for (const n of Object.keys(o)) { named(reg, n); fn(n, o[n]); } };
    const fnOpt = (v, what) => { if (v != null && !isFn(v)) err(what + ' muss eine Funktion sein'); };
    const skill = (v, what) => {
      if (v != null && !(typeof v === 'string' ? SKILL.test(v) : Array.isArray(v) && v.every((s) => SKILL.test(s)))) err(what + ': skill aus [a-z]+');
    };

    if (!Number.isInteger(d.version) || d.version < 1) err('version muss eine ganze Zahl ≥ 1 sein');
    if (d.title != null && typeof d.title !== 'string') err('title muss Text sein');
    for (const k of KEYED) if (d[k] != null && !isObj(d[k])) err(k + ' muss ein Objekt sein');

    each('types', (n, t) => {
      if (!isObj(t)) return err('types.' + n + ' muss ein Objekt sein');
      if (!(isNum(t.w) && t.w > 0 && isNum(t.h) && t.h > 0)) err('types.' + n + ': w und h > 0 fehlen');
      // HD (plan/04 §5.4): draw oder sprite (Frame-Name oder Funktion (o, S, night) → Name)
      if (!isFn(t.draw) && !sprOk(t.sprite)) err('types.' + n + ': draw fehlt (oder sprite)');
      if (t.sprite != null && !sprOk(t.sprite)) err('types.' + n + ': sprite ist Name oder Funktion');
      if (t.glowSprite != null && !sprOk(t.glowSprite)) err('types.' + n + ': glowSprite ist Name oder Funktion');
      if (t.spriteOpts != null && !isFn(t.spriteOpts)) err('types.' + n + ': spriteOpts ist eine Funktion (o, S, night) → { flip, dx, dy, pal }');
      if (t.spriteStates != null && !strList(t.spriteStates)) err('types.' + n + ': spriteStates ist eine Liste von Namen');
      if (t.layer != null && !isNum(t.layer)) err('types.' + n + ': layer muss eine Zahl sein (PS.LAYER)');
      if (t.tap != null && typeof t.tap !== 'string' && !isFn(t.tap)) err('types.' + n + ': tap ist Name oder Funktion');
      if (t.use != null && !(isObj(t.use) && Array.isArray(t.use.slots) && t.use.slots.every(isNum))) err('types.' + n + ': use.slots fehlt');
      if (t.catalog != null && !(isObj(t.catalog) && (t.catalog.price == null || isInt0(t.catalog.price)))) err('types.' + n + ': catalog.price ganze Zahl ≥ 0');
      if (t.place != null && PLACE.indexOf(t.place) < 0) err('types.' + n + ': place ist ' + PLACE.join('/'));
      if (t.tags != null && !strList(t.tags)) err('types.' + n + ': tags ist eine Liste von Namen');
      if (t.portal != null && !(isObj(t.portal) && (typeof t.portal.to === 'string' || t.portal.pick))) err('types.' + n + ': portal.to fehlt');
      skill(t.skill, 'types.' + n);
      for (const f of ['hit', 'thumb', 'tick', 'receive', 'glow', 'overlay']) fnOpt(t[f], 'types.' + n + '.' + f);
    });
    each('items', (n, it) => {
      if (!isObj(it) || !(isFn(it.draw) || sprOk(it.sprite))) return err('items.' + n + ': draw fehlt (oder sprite)');
      if (it.wert != null && !isInt0(it.wert)) err('items.' + n + ': wert ganze Zahl ≥ 0');
      skill(it.skill, 'items.' + n);
    });
    each('actions', (n, a) => {
      if (!isObj(a) || !isFn(a.plan) || !isFn(a.run)) return err('actions.' + n + ': plan und run fehlen');
      if (a.band != null && BANDS.indexOf(a.band) < 0) err('actions.' + n + ': band ist ' + BANDS.join('/'));
      if (a.cooldown != null && !(isNum(a.cooldown) && a.cooldown >= 0)) err('actions.' + n + ': cooldown ≥ 0');
      if (a.ring != null && !(isObj(a.ring) && typeof a.ring.icon === 'string' && (a.ring.on == null || RING_ON.indexOf(a.ring.on) >= 0) &&
        (a.ring.minHerzen == null || isNum(a.ring.minHerzen)) && (a.ring.when == null || isFn(a.ring.when)))) {
        err('actions.' + n + ': ring braucht icon, on ' + RING_ON.join('/') + ', minHerzen Zahl, when Funktion');
      }
      skill(a.skill, 'actions.' + n);
      for (const f of ['arrive', 'done']) fnOpt(a[f], 'actions.' + n + '.' + f);
    });
    each('needs', (n, nd) => { if (!isObj(nd) || !isNum(nd.decay)) err('needs.' + n + ': decay fehlt'); });
    if (Object.keys(R.needs).length + Object.keys(d.needs || {}).length > PS.LIMITS.needs) err('mehr als ' + PS.LIMITS.needs + ' Bedürfnisse insgesamt');
    each('moods', (n, m) => { if (!isObj(m) || !isNum(m.priority)) err('moods.' + n + ': priority fehlt'); else fnOpt(m.test, 'moods.' + n + '.test'); });
    each('conditions', (n, c) => {
      if (!isObj(c) || typeof c.icon !== 'string') return err('conditions.' + n + ': icon fehlt');
      if (!(isNum(c.dauerMax) && c.dauerMax > 0 && c.dauerMax <= PS.LIMITS.conditionMaxSeconds)) err('conditions.' + n + ': dauerMax 1…' + PS.LIMITS.conditionMaxSeconds);
      if (c.chancePerDay != null && !(isNum(c.chancePerDay) && c.chancePerDay >= 0 && c.chancePerDay <= 1)) err('conditions.' + n + ': chancePerDay 0…1');
    });
    each('poses', (n, ps) => { if (!isObj(ps)) err('poses.' + n + ' muss ein Objekt sein'); });
    for (const reg of ['taps', 'sounds']) each(reg, (n, f) => { if (!isFn(f)) err(reg + '.' + n + ' muss eine Funktion sein'); });
    // HD: Gesichter und Partikel auch als Bildname ('fig.gesicht.{k}.<name>' bzw. 'p.<name>', plan/04 §5.7/§6.3)
    for (const reg of ['faces', 'particles']) each(reg, (n, f) => { if (!sprOk(f)) err(reg + '.' + n + ' muss eine Funktion sein (oder ein Bildname)'); });
    each('icons', (n, ic) => {
      if (!isObj(ic) || !isObj(ic.pal) || !(strList(ic.rows) && ic.rows.length === 7 && ic.rows.every((r) => r.length === 7))) err('icons.' + n + ': rows 7×7 und pal fehlen');
    });
    each('loops', (n, l) => { if (!isObj(l) || !isFn(l.start)) err('loops.' + n + ': start fehlt'); });
    each('ambients', (n, a) => { if (!isObj(a)) err('ambients.' + n + ' muss ein Objekt sein'); });
    each('species', (n, s) => { if (!isObj(s) || !(isFn(s.draw) || sprOk(s.sprite)) || !isNum(s.w) || !isNum(s.h)) err('species.' + n + ': w, h und draw fehlen (oder sprite)'); });
    each('stages', (n, s) => { if (!isObj(s)) err('stages.' + n + ' muss ein Objekt sein'); });

    const listed = (reg, list, fn) => {
      const seen = {};
      for (const e of list || []) {
        if (!isObj(e)) { err(reg + ': Eintrag muss ein Objekt sein'); continue; }
        if (e.id != null || reg !== 'placements') {
          named(reg, e.id);
          if (seen[e.id]) err(reg + ': ' + e.id + ' doppelt');
          seen[e.id] = true;
        }
        fn(e);
      }
    };
    listed('placements', d.placements, (pl) => {
      const ok = pl.replace != null ? isStr(pl.replace) && isStr(pl.type)
        : isStr(pl.type) && isStr(pl.loc) && Number.isInteger(pl.level) && isNum(pl.x);
      if (!ok) err('placements: ' + (pl.id || pl.replace) + ' braucht type, loc, level, x (oder replace + type)');
    });
    listed('charLayers', d.charLayers, (l) => { if (CHAR_Z.indexOf(l.z) < 0 || !(isFn(l.draw) || sprOk(l.sprite))) err('charLayers.' + l.id + ': z ' + CHAR_Z.join('/') + ' und draw (oder sprite)'); });
    listed('render', d.render, (h) => { if (!isNum(h.z) || !isFn(h.draw)) err('render.' + h.id + ': z und draw fehlen'); });
    listed('locations', d.locations, (l) => {
      if (!(Array.isArray(l.levels) && l.levels.length && isNum(l.width) && l.width > 0)) err('locations.' + l.id + ': levels und width fehlen');
      if (l.backdropSprite != null && !sprOk(l.backdropSprite)) err('locations.' + l.id + ': backdropSprite ist Name oder Funktion');
    });
    if (Object.keys(R.locations).length + (d.locations || []).length > PS.LIMITS.locs) err('mehr als ' + PS.LIMITS.locs + ' Orte');

    const ui = d.ui || {};
    listed('buttons', ui.buttons, (b) => {
      const allowed = SLOTS[b.slot];
      if (!allowed) err('ui.buttons.' + b.id + ': slot ist ' + Object.keys(SLOTS).join('/'));
      else if (allowed.indexOf(id) < 0) err('ui.buttons.' + b.id + ': Platz ' + b.slot + ' ist vergeben an ' + allowed.join(', '));
      if (typeof b.icon !== 'string' || !isFn(b.press)) err('ui.buttons.' + b.id + ': icon und press fehlen');
    });
    if ((ui.buttons || []).length > 1) err('ui.buttons: höchstens ein Kinder-Knopf je Pack');
    let hudW = 0;
    for (const h of R.ui.hud) hudW += h.w;
    listed('hud', ui.hud, (h) => {
      if (!isNum(h.w) || h.w <= 0 || !isFn(h.draw) || (h.area != null && h.area !== 'mitte')) err('ui.hud.' + h.id + ': w, draw, area mitte');
      else hudW += h.w;
      fnOpt(h.tap, 'ui.hud.' + h.id + '.tap');
    });
    if (hudW > PS.LIMITS.hudWidth) err('ui.hud: zusammen ' + hudW + ' px, erlaubt ' + PS.LIMITS.hudWidth);
    listed('selHud', ui.selHud, (h) => { if (!isNum(h.w) || !isFn(h.draw)) err('ui.selHud.' + h.id + ': w und draw fehlen'); });
    listed('parentMenu', ui.parentMenu, (m) => { if (typeof m.label !== 'string' || !isFn(m.run)) err('ui.parentMenu.' + m.id + ': label und run fehlen'); });
    for (const n of Object.keys(ui.modes || {})) { named('modes', n); if (!isObj(ui.modes[n])) err('ui.modes.' + n + ' muss ein Objekt sein'); }
    for (const n of Object.keys(ui.settings || {})) {
      const s = ui.settings[n];
      if (!isObj(s) || typeof s.label !== 'string' || !('default' in s)) err('ui.settings.' + n + ': label und default fehlen');
    }

    for (const n of Object.keys(d.on || {})) {
      if (!PS.Events.isEvent(n)) err('on.' + n + ': unbekanntes Ereignis (Kern-Ereignis oder <packId>:<name>)');
      else if (!isFn(d.on[n])) err('on.' + n + ' muss eine Funktion sein');
    }
    for (const n of Object.keys(d.filters || {})) {
      if (!PS.Events.isFilter(n)) err('filters.' + n + ': unbekannter Filter (' + PS.Events.FILTERS.join(', ') + ')');
      else if (!isFn(d.filters[n])) err('filters.' + n + ' muss eine Funktion sein');
    }
    for (const h of HOOKS) fnOpt(d[h], h);
    if (d.save && d.save.sanitize != null) fnOpt(d.save.sanitize, 'save.sanitize');
    for (const k of Object.keys(d.tune || {})) if (!isNum(d.tune[k])) err('tune.' + k + ' muss eine Zahl sein');
    for (const s of Object.keys(d.provides || {})) {
      if (SERVICES.indexOf(s) < 0) err('provides.' + s + ': Dienste sind ' + SERVICES.join(', '));
      else if (!isObj(d.provides[s])) err('provides.' + s + ' muss ein Objekt sein');
      else if (providers[s]) err('provides.' + s + ': zweiter Anbieter (schon ' + providers[s].id + ')');
    }
    if (core && d.canDisable) err('Kernpacks lassen sich nicht abschalten');
    return out;
  }

  // ---------------------------------------------------------------------------
  // Übernehmen nach PS.R
  function own(reg, n, id) { (owners[reg] || (owners[reg] = {}))[n] = id; }

  function commit(p) {
    const d = p.def, id = p.id;
    for (const reg of KEYED) for (const n of Object.keys(d[reg] || {})) { R[reg][n] = d[reg][n]; own(reg, n, id); }
    for (const pl of d.placements || []) { R.placements.push(Object.assign({ pack: id }, pl)); if (pl.id) own('placements', pl.id, id); }
    for (const reg of ['charLayers', 'render']) for (const e of d[reg] || []) { R[reg].push(e); own(reg, e.id, id); }
    for (const l of d.locations || []) { R.locations[l.id] = l; own('locations', l.id, id); }
    for (const cat of Object.keys(d.looks || {})) {
      const v = d.looks[cat];
      if (Array.isArray(v)) R.looks[cat] = (R.looks[cat] || []).concat(v);
      else Object.assign(R.looks[cat] || (R.looks[cat] = {}), v);
    }
    if (d.theme) R.theme[id] = d.theme;
    const ui = d.ui || {};
    for (const u of UI_LISTS) for (const e of ui[u] || []) { R.ui[u].push(e); own(u, e.id, id); }
    for (const n of Object.keys(ui.modes || {})) { R.ui.modes[n] = ui.modes[n]; own('modes', n, id); }
    if (ui.settings) R.ui.settings[id] = ui.settings;
    for (const n of Object.keys(d.on || {})) PS.on(n, d.on[n], id);
    for (const n of Object.keys(d.filters || {})) PS.Events.addFilter(n, d.filters[n], id);
    for (const s of Object.keys(d.provides || {})) providers[s] = { id, impl: d.provides[s] };
    // Ton: die Registry leitet an PS.audio weiter (02 §4.15)
    const au = PS.audio;
    if (au) {
      for (const [reg, fn] of [['sounds', 'define'], ['loops', 'defineLoop'], ['ambients', 'defineAmbient']]) {
        if (isFn(au[fn])) for (const n of Object.keys(d[reg] || {})) au[fn](n, d[reg][n]);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Aktivieren
  function off(p, msg) {
    p.active = false;
    if (!p.error) bad(p, 'activate', msg);
  }

  // Wer ein abgeschaltetes Pack (oder ein fehlendes) braucht, ist auch aus. Wiederholen bis stabil.
  function cascade(list, ok) {
    let changed = true;
    while (changed) {
      changed = false;
      for (const p of list) {
        if (p.error) continue;
        for (const r of p.def.requires || []) {
          if (!ok(r)) { off(p, 'requires: ' + r + (byId[r] ? ' ist aus' : ' fehlt')); changed = true; break; }
        }
      }
    }
  }

  // Ein Kreis über requires im Rest (Tiefensuche); liefert die Ids im Kreis
  function findCycle(rest) {
    const ids = rest.map((p) => p.id), state = {};
    let cycle = null;
    const visit = (id, path) => {
      if (cycle) return;
      if (state[id] === 1) { cycle = path.slice(path.indexOf(id)).concat(id); return; }
      if (state[id] === 2 || ids.indexOf(id) < 0) return;
      state[id] = 1;
      for (const r of byId[id].def.requires || []) visit(r, path.concat(id));
      state[id] = 2;
    };
    for (const id of ids) visit(id, []);
    return cycle || ids;
  }

  /**
   * Alle registrierten Packs prüfen, sortieren, validieren und übernehmen. Nur einmal je Spiel.
   * @param {{only?: string[], exclude?: string[], strict?: boolean}} [opts]
   *   only: nur diese (+ Kernpacks + requires); exclude: diese nicht (Kernpacks immer); strict: Fehler werfen
   * @returns {Array} list()
   */
  function activate(opts) {
    opts = opts || {};
    if (activated) return list();
    activated = true;
    if (opts.strict != null) strict = !!opts.strict;
    let cand = packs.filter((p) => !p.error);
    if (opts.only) {
      const want = new Set(), todo = CORE.concat(opts.only);
      for (const id of opts.only) if (!byId[id]) record(id, 'activate', 'only: unbekanntes Pack');
      while (todo.length) {
        const id = todo.pop();
        if (want.has(id) || !byId[id]) continue;
        want.add(id);
        for (const r of byId[id].def.requires || []) todo.push(r);
      }
      for (const p of cand) if (!want.has(p.id)) p.off = 'nicht gewählt';
    }
    for (const id of opts.exclude || []) if (byId[id] && CORE.indexOf(id) < 0) byId[id].off = 'abgeschaltet';
    cand = cand.filter((p) => !p.off);

    for (const p of cand) {
      const api = p.def.coreApi;
      if (!Number.isInteger(api) || api < 1) off(p, 'coreApi muss eine ganze Zahl ≥ 1 sein');
      else if (api > PS.API) off(p, 'braucht Kern-API ' + api + ', der Kern hat ' + PS.API);
    }
    const inCand = (id) => cand.some((q) => q.id === id && !q.error);
    cascade(cand, inCand);
    cand = cand.filter((p) => !p.error);

    // Topologisch sortieren: Abhängigkeiten zuerst, sonst Ladereihenfolge. Kreise nur aus optional
    // werden aufgelöst; ein Kreis über requires schaltet alle Packs im Kreis ab.
    const placed = new Set(), sorted = [];
    const ready = (p, withOptional) => (p.def.requires || []).concat(withOptional ? (p.def.optional || []) : [])
      .every((r) => placed.has(r) || !inCand(r));
    let rest = cand.slice();
    while (rest.length) {
      const pick = rest.find((p) => ready(p, true)) || rest.find((p) => ready(p, false));
      if (pick) {
        sorted.push(pick);
        placed.add(pick.id);
      } else {
        const cyc = findCycle(rest);
        for (const id of cyc) if (byId[id]) off(byId[id], 'Zyklus über requires: ' + cyc.join(' → '));
        cascade(rest, (r) => inCand(r) || placed.has(r));
      }
      rest = rest.filter((p) => p !== pick && !p.error);
    }

    for (const p of sorted) {
      const missing = (p.def.requires || []).find((r) => !byId[r] || !byId[r].active);
      if (missing) { off(p, 'requires: ' + missing + ' ist aus'); continue; }
      const problems = validate(p);
      if (problems.length) { off(p, problems.join('; ')); continue; }
      commit(p);
      p.active = true;
      order.push(p.id);
      for (const hook of HOOKS) if (isFn(p.def[hook])) (hookOrder[hook] || (hookOrder[hook] = [])).push(p);
    }
    if (strict && errs.length) throw new Error('Pack-Fehler:\n  ' + errs.map((e) => e.id + ' ' + e.where + ': ' + e.msg).join('\n  '));
    PS.emit('activated', {});
    return list();
  }

  // ---------------------------------------------------------------------------
  // Laufzeit: Aufrufe, Fehler, Quarantäne
  /**
   * Fehler eines Packs melden (Aufrufe, Ereignisse, Filter, Dienste). Strikter Modus: wirft.
   * Nach 3 Fehlern Quarantäne (außer Kernpacks).
   * @param {string|null} id  Pack-Id oder null (Kern)
   */
  function fail(id, err, where) {
    const msg = (err && err.message) || String(err);
    if (strict) {
      if (err instanceof Error) {
        if (!err.psPack) { err.psPack = id || 'kern'; err.message = '[' + err.psPack + '] ' + where + ': ' + err.message; }
        throw err;
      }
      throw new Error('[' + (id || 'kern') + '] ' + where + ': ' + msg);
    }
    record(id, where, msg);
    const p = id && byId[id];
    if (p && ++p.fails >= MAX_FAILS && !p.quarantined && CORE.indexOf(id) < 0) {
      p.quarantined = true;
      record(id, 'quarantine', 'nach ' + MAX_FAILS + ' Fehlern in Quarantäne');
    }
    return undefined;
  }

  /**
   * Funktion eines Packs geschützt aufrufen. fn: Funktion oder Name eines Felds der Definition ('tick').
   * @returns {*} Ergebnis oder undefined (Pack aus, in Quarantäne oder Fehler)
   */
  function call(id, fn, ...args) {
    const p = byId[id];
    if (!p || !p.active || p.quarantined) return undefined;
    const f = isFn(fn) ? fn : p.def[fn];
    if (!isFn(f)) return undefined;
    try { return f.apply(p.def, args); } catch (err) { return fail(id, err, typeof fn === 'string' ? fn : 'call'); }
  }

  /** Hook (tick, tickSlow, newGame, added, loaded) aller aktiven Packs in Aktivierungsreihenfolge. */
  function run(hook, ...args) {
    const list = hookOrder[hook];
    if (!list) return;
    for (const p of list) {
      if (!p.active || p.quarantined) continue;
      const f = p.def[hook];
      if (!isFn(f)) continue;
      try { f.apply(p.def, args); } catch (err) { fail(p.id, err, hook); }
    }
  }

  function list() {
    const out = order.map((id) => byId[id]).concat(packs.filter((p) => order.indexOf(p.id) < 0));
    return out.map((p) => ({ id: p.id, version: p.def.version, title: p.def.title || p.id, active: p.active,
      quarantined: p.quarantined, core: CORE.indexOf(p.id) >= 0, error: p.error || p.off || null }));
  }

  /**
   * Zahlen aus def.tune überschreiben (Integrator, 99-abstimmung). Nur vorhandene Zahlen.
   * @returns {boolean} alle Werte übernommen
   */
  function tune(id, values) {
    const p = byId[id];
    if (!p) { record(id, 'tune', 'unbekanntes Pack'); return false; }
    let ok = true;
    for (const k of Object.keys(values || {})) {
      if (!p.def.tune || !isNum(p.def.tune[k]) || !isNum(values[k])) { record(id, 'tune', k + ': unbekannt oder keine Zahl'); ok = false; } else p.def.tune[k] = values[k];
    }
    return ok;
  }

  PS.Packs = {
    CORE: Object.freeze(CORE.slice()), SERVICES: Object.freeze(SERVICES.slice()), SLOTS,
    register, addTo, activate, call, run, fail, tune, list,
    /** aktiv (und übernommen)? */
    has: (id) => !!(byId[id] && byId[id].active),
    /** zusammengeführte Definition (auch inaktiv), sonst null */
    def: (id) => (byId[id] ? byId[id].def : null),
    /** öffentliche Funktionen eines aktiven Packs außerhalb der Quarantäne, sonst null */
    api: (id) => (byId[id] && byId[id].active && !byId[id].quarantined && byId[id].def.api) || null,
    errors: () => errs.map((e) => Object.assign({}, e)),
    /** Ids der aktiven Packs in Aktivierungsreihenfolge */
    active: () => order.slice(),
    activated: () => activated,
    isCore: (id) => CORE.indexOf(id) >= 0,
    /** in Quarantäne (Hooks, Abos, Filter, Dienste aus)? */
    blocked: (id) => !!(byId[id] && byId[id].quarantined),
    /** Anbieter eines Dienstes ('wallet' | 'feelings' | 'skills'): { id, impl } oder null */
    provider: (s) => (providers[s] && !byId[providers[s].id].quarantined ? providers[s] : null),
    /** Pack, das einen Namen registriert hat: owner('types', 'planschbecken:becken') */
    owner: (reg, n) => (owners[reg] && owners[reg][n]) || null,
    setStrict(v) { strict = !!v; },
    strict: () => strict,
  };
})(globalThis.PS = globalThis.PS || {});
