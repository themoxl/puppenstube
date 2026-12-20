// Puppenstube – Spielstand v2 und Einstellungen (02 §4.14, §4.16). Spur B.
// Der Spielstand liegt im Browser des Geräts und lässt sich als Datei sichern und laden. Mehrere Spiele, Generationen und
// IndexedDB verwaltet PS.Spiele (51-spiele.js, plan/05); load/store/clear hier sind der alte Einzel-Speicher (Migration,
// Tests), store leitet nach PS.Spiele.ready() dorthin weiter.
// Einträge dieser Datei: PS.Save (serialize, apply, migrate1to2, load, store, charRecord, restoreChar,
// initExt …) und PS.Settings (get, set, all, disabled, isEnabled, setEnabled).
//
// Format v2 (Schlüssel bleibt puppenstube.spielstand.v1, die Fassung steht in v):
//   { spiel, v: 2, gespeichert, api, packs: { id: version }, zeit: { clock, day, time, gameTime, seasonOffset,
//     weekOffset }, env, view: { loc }, chars: [...], away: [...], pets: [...], objects: [...], rel, ext,
//     orphans: { objects: [], pets: [], chars: [], needs: { charId: { need: wert } } },
//     kiste: [{ type, data?, state?, n, tag }] }   (Spielzeugkiste, plan/07 §1.1; optional, fehlt → [])
// Grundsätze:
// - Gelöscht wird nichts. Was im laufenden Spiel nicht wirken kann, wird aufbewahrt und beim nächsten Laden
//   mit dem passenden Pack wiederbelebt:
//     Objekte mit unbekanntem Typ (ohne base) oder in unbekanntem Ort → orphans.objects,
//     Tiere unbekannter Art → orphans.pets, Figuren über den Grenzen → orphans.chars,
//     Werte unbekannter Bedürfnisse → orphans.needs[charId],
//     unbekannte Zustände (cond), Hand-Dinge (item), Orte (home, loc) und Kleider → bleiben im Datensatz der
//     Figur (zur Laufzeit in S.orphans.masked, wirken nicht). Eine Figur in einem unbekannten Ort steht am
//     entry von zuhause; ihr gespeicherter Ort bleibt erhalten.
//     Daten (S.ext) und Versionen (S.orphans.packs) abwesender Packs bleiben unangetastet.
//     Einträge der Spielzeugkiste (S.kiste) mit unbekanntem Typ bleiben unverändert in S.kiste (52-kiste.js zeigt sie
//     nicht) und kommen mit dem Pack zurück.
// - Der Stand ist maßgeblich: Figuren, Tiere und Objekte entstehen aus dem Stand, nicht aus dem neuen Spiel.
//   Nur ein v1-Stand (und ein Stand ohne die jeweilige Liste) wird über die IDs auf das neue Spiel gelegt.
// - Alle Zahlen werden begrenzt, Orte und Ebenen über L geprüft (PS.Loc).
// - Laden: v1 → migrate1to2 → Abschnitte → S.ext über save.sanitize (auch Initialisierer) → neue Packs:
//   Platzierungen, added(S), Ereignis packAdded → loaded(S) aller Packs → Ereignis stateLoaded.
(function (PS) {
  'use strict';
  const U = PS.U;
  const LIM = PS.LIMITS;
  const KEY = PS.Speicher.DB + '.spielstand.v1';
  const SETTINGS = PS.Speicher.DB + '.einstellungen.v1';
  const BACKUP = { v1: KEY + '.vor-v2', broken: KEY + '.kaputt', import: KEY + '.vor-import' };
  const FORMAT = 2;
  const TIME_MAX = 1e9, DAY_MAX = 1e6, STR_MAX = 120;
  // Startwerte jedes Objekt-Zustands (wie die Startaufstellung des Grundhauses)
  const STATE0 = { on: false, t: 0, open: 0, wiggle: 0, v: 0 };
  // Laufzeitfelder einer Figur bzw. eines Tieres, die eine Kopie als Vorlage zurücksetzt
  const CHAR_RUNTIME = { mode: 'idle', route: [], goal: null, use: null, dropUse: null, partner: null, bubble: null,
    emote: null, vy: 0, talkT: 0, stairT: 0, idleT: 0, bounce: 0, cmdT: 99 };
  const PET_RUNTIME = { mode: 'sit', wait: 2, route: [], goal: null, vy: 0, bounce: 0, dropBed: false, stairT: 0 };

  // ---------------------------------------------------------------------------
  // Hilfen
  const badKey = (k) => k === '__proto__' || k === 'constructor' || k === 'prototype';
  const hasOwn = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
  const own = (o, k) => (typeof k === 'string' && hasOwn(o, k) ? o[k] : undefined);
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const num = (v, a, b, d) => (isNum(v) ? U.clamp(v, a, b) : d);
  const int = (v, a, b, d) => (isNum(v) ? U.clamp(Math.round(v), a, b) : d);
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const text = (v, d) => (typeof v === 'string' && v.length <= STR_MAX ? v : d);
  const isId = (v) => typeof v === 'string' && v.length > 0 && v.length <= STR_MAX && !badKey(v);
  const usable = (d) => isObj(d) && d.spiel === 'puppenstube' && (d.v === 1 || d.v === FORMAT);
  // Import ist strenger als die Reparatur eines vorhandenen Gerätestands: ohne Grundstruktur könnte
  // apply() ein Starthaus erzeugen, obwohl die Datei eigentlich defekt ist. Einzelne fehlerhafte
  // Werte innerhalb eines erkennbaren Stands darf der bisherige Sanitizer weiterhin reparieren.
  function importError(d) {
    if (!isObj(d) || d.spiel !== 'puppenstube') return 'Das ist kein Puppenstube-Spielstand.';
    if (!usable(d)) return 'Diese Fassung des Spielstands kenne ich nicht.';
    const records = (v) => Array.isArray(v) && v.every((e) => isObj(e) && isId(e.id));
    if (!records(d.chars) || !records(d.objects) || (d.v === 1 ? !isNum(d.clock)
      : !isObj(d.zeit) || !isNum(d.zeit.clock) || !records(d.pets))) return 'Der Spielstand ist unvollständig oder beschädigt.';
    return null;
  }
  const arr = (v) => (Array.isArray(v) ? v : []);
  const size = (v) => { try { const s = JSON.stringify(v); return s === undefined ? 0 : s.length; } catch (e) { return Infinity; } };
  const warn = (m) => { if (typeof console !== 'undefined') console.warn('[PS] Spielstand: ' + m); };

  // JSON-reine Kopie ohne __proto__-Schlüssel; undefined, wenn sie sich nicht als JSON darstellen lässt
  function clean(v) {
    if (v === undefined || typeof v === 'function') return undefined;
    try {
      const s = JSON.stringify(v);
      return s === undefined ? undefined : JSON.parse(s, (k, x) => (k === '__proto__' ? undefined : x));
    } catch (e) {
      return undefined;
    }
  }
  const orNull = (v) => { const c = clean(v); return c === undefined ? null : c; };
  // ext einer Entität: je Pack JSON-rein und höchstens 20 KB, Unsinn fällt weg
  function cleanExt(v) {
    const out = {};
    if (!isObj(v)) return out;
    for (const id of Object.keys(v)) {
      const c = clean(v[id]);
      if (!badKey(id) && c !== undefined && size(c) <= LIM.extBytes) out[id] = c;
    }
    return out;
  }
  // Nachschlagen nach id; die erste gewinnt
  function index(list) {
    const m = Object.create(null);
    for (const e of list) if (e && isId(e.id) && !m[e.id]) m[e.id] = e;
    return m;
  }

  // Orte (PS.Loc, Spur D)
  const homeId = () => PS.Loc.home || 'zuhause';
  const locOf = (id) => (typeof id === 'string' && id && !badKey(id) ? PS.Loc.get(id) || null : null);
  const homeL = () => PS.Loc.get(homeId());
  const levelOk = (L, l) => Number.isInteger(l) && l >= 0 && l < (Array.isArray(L.levels) ? L.levels.length : 1);
  const floorOf = (L, l) => (typeof L.floorY === 'function' ? L.floorY(l) : L.levels[l].floorY);
  const entryOf = (L) => (isObj(L.entry) && levelOk(L, L.entry.level) && isNum(L.entry.x) ? L.entry : { level: 0, x: L.width / 2 });
  // Möbel ganz in ein Zimmer bzw. in den Garten stellen (nie in eine Wand)
  function objX(L, level, x, w) {
    if (typeof L.placeX === 'function') return L.placeX(level, x, w);
    const r = typeof L.dropRange === 'function' ? L.dropRange(level, w) : null;
    return r ? U.clamp(x, r[0], r[1]) : U.clamp(x, 0, Math.max(0, L.width - w));
  }
  // Wo steht etwas, das so gespeichert wurde? Unbekannter Ort → zuhause, gespeicherter Ort als Maske
  function placeOf(rec) {
    const want = rec.loc == null ? homeId() : rec.loc;
    const L = locOf(want);
    if (L) return { L, mask: null };
    const mask = isId(want) ? { loc: want, level: int(rec.level, 0, 15, 0), x: num(rec.x, -1e5, 1e5, 0) } : null;
    return { L: homeL(), mask };
  }
  // Gespeicherte Lage: Was in der Hand ist, wird dort gespeichert, wo es landen würde
  function restPos(e) {
    if (e.mode === 'held') {
      const L = PS.Loc.of(e);
      const p = typeof L.landing === 'function' ? L.landing(e.x, e.y) : null;
      if (p && levelOk(L, p.level) && isNum(p.x)) return p;
    }
    return e;
  }

  // Registries
  const typeOf = (n) => (typeof n === 'string' && !badKey(n) ? own(PS.TYPES, n) || own(PS.R.types, n) || null : null);
  const persistOf = (t) => (Array.isArray(t.persist) ? t.persist : ['on', 'v']);
  function resetOf(t, type) {
    const r = t && hasOwn(t, 'resetOnLoad') ? t.resetOnLoad : null;
    return isObj(r) ? r : null;
  }
  const needKnown = (n) => !!own(PS.R.needs, n) || (Array.isArray(PS.NEEDS) && PS.NEEDS.indexOf(n) >= 0);
  const needMin = (n) => { const d = own(PS.R.needs, n); return d && isNum(d.min) ? d.min : 5; };
  const outfitCount = () => Math.max(arr(PS.OUTFITS).length, arr(PS.R.looks && PS.R.looks.outfits).length);
  const activePacks = () => (PS.Packs.activated() ? PS.Packs.active() : []);
  const versionOf = (id) => { const d = PS.Packs.def(id); return d && Number.isInteger(d.version) ? d.version : 1; };

  // Waisen und Masken (S.orphans). Mehr Waisen, als ein Spiel je haben kann, sind Unsinn und fallen weg.
  const ORPHAN_MAX = { objects: LIM.locs * LIM.objectsPerLoc, pets: 4 * LIM.pets, chars: 4 * LIM.chars };
  function adopt(S, kind, rec) {
    const list = orph(S)[kind];
    if (list.length < ORPHAN_MAX[kind]) list.push(rec);
  }
  function orph(S) {
    const o = isObj(S.orphans) ? S.orphans : (S.orphans = {});
    for (const k of ['objects', 'pets', 'chars']) if (!Array.isArray(o[k])) o[k] = [];
    for (const k of ['needs', 'masked', 'packs']) if (!isObj(o[k])) o[k] = {};
    return o;
  }
  const maskOf = (S, kind, id) => (isObj(S.orphans) && own(S.orphans.masked, kind + ':' + id)) || {};
  function setMask(S, kind, id, m) {
    const all = orph(S).masked, k = kind + ':' + id;
    if (Object.keys(m).length) all[k] = m;
    else delete all[k];
  }
  // Maskierte Werte zurück in den Datensatz (Zuhause, Ort, Hand-Ding, Zustände, Kleider)
  function unmask(r, m, home) {
    if (m.home !== undefined && r.home === null) r.home = m.home;
    if (m.loc !== undefined && r.loc === home) { r.loc = m.loc; r.level = m.level; r.x = Math.round(m.x); }
    if (m.item !== undefined && !r.item) { r.item = m.item; r.itemData = m.itemData === undefined ? null : m.itemData; }
    if (m.cond) r.cond = Object.assign({}, m.cond, r.cond);
    if (m.look && r.look) {
      for (const k of Object.keys(m.look)) if (!m.lookAt || r.look[k] === m.lookAt[k]) r.look[k] = m.look[k];
    }
    return r;
  }

  // ---------------------------------------------------------------------------
  // Speichern
  /**
   * Gespeicherte Form einer Figur (wie in chars und in der Ablage S.away[].rec), JSON-rein.
   * @returns {object}
   */
  function charRecord(S, c) {
    const p = restPos(c), home = homeId();
    const r = {
      id: c.id, name: typeof c.name === 'string' ? c.name : null, stage: PS.Life.stage(c),
      born: isNum(c.born) ? c.born : undefined,
      look: clean(c.look) || {}, voice: clean(c.voice) || {}, fam: clean(c.fam) || { partner: null, parents: [] },
      home: c.home === undefined ? home : c.home, loc: typeof c.loc === 'string' ? c.loc : home,
      level: p.level, x: Math.round(p.x), needs: {}, item: typeof c.item === 'string' && c.item ? c.item : null,
      itemData: null, cond: clean(c.cond) || {}, ext: clean(c.ext) || {},
    };
    if (r.born === undefined) delete r.born;      // ohne Geburtstag: das neue Spiel setzt ihn
    if (hasOwn(r.look, 'geschlecht') && !isGeschlecht(r.look.geschlecht)) delete r.look.geschlecht;
    if (hasOwn(r.look, 'beard')) r.look.beard = beardOf(r.look.beard);
    for (const n of Object.keys(c.needs || {})) if (isNum(c.needs[n])) r.needs[n] = Math.round(c.needs[n]);
    if (r.item) r.itemData = orNull(c.itemData);
    return unmask(r, maskOf(S, 'c', c.id), home);
  }

  function petRecord(S, p) {
    const pos = restPos(p), home = homeId();
    const r = {
      id: p.id, species: typeof p.species === 'string' ? p.species : p.id,   // die Katze vor Spur E: id = Art
      home: p.home === undefined ? home : p.home, loc: typeof p.loc === 'string' ? p.loc : home,
      level: pos.level, x: Math.round(pos.x),
      look: isObj(p.look) ? clean(p.look) : typeof p.color === 'string' ? { color: p.color } : {}, ext: clean(p.ext) || {},
    };
    return unmask(r, maskOf(S, 'p', p.id), home);
  }

  function objRecord(S, o) {
    const m = maskOf(S, 'o', o.id), t = typeOf(o.type);
    const pos = o.held && o.home ? o.home : o;   // Möbel in der Hand: am alten Platz
    const state = Object.assign({}, m.state);
    for (const k of t ? persistOf(t) : ['on', 'v']) if (o.state && o.state[k] !== undefined) state[k] = orNull(o.state[k]);
    // Was nach dem Laden ohnehin zurückgesetzt wird, gleich so speichern (hin und zurück identisch)
    const reset = resetOf(t, o.type);
    if (reset) for (const k of Object.keys(reset)) if (hasOwn(state, k)) state[k] = orNull(reset[k]);
    const r = { id: o.id, type: m.type || o.type, loc: typeof o.loc === 'string' ? o.loc : homeId(),
      level: pos.level, x: Math.round(pos.x), state, ext: clean(o.ext) || {} };
    const base = m.type ? m.base : o.base;
    if (typeof base === 'string') r.base = base;
    if (typeof o.room === 'string') r.room = o.room;
    return r;
  }

  /**
   * Spielstand v2 aus dem Zustand (sendet vorher beforeSave). JSON-rein.
   * @returns {object}
   */
  function serialize(S) {
    PS.emit('beforeSave', { S });
    const o = isObj(S.orphans) ? S.orphans : {};
    const packs = Object.assign({}, isObj(o.packs) ? o.packs : {});
    for (const id of activePacks()) packs[id] = versionOf(id);
    const view = S._viewLoc || (PS.view && PS.view.loc);
    return {
      spiel: 'puppenstube', v: FORMAT, gespeichert: new Date().toISOString(), api: PS.API, packs,
      zeit: {
        clock: S.clock, day: isNum(S.day) ? S.day : 0, time: r3(S.time || 0), gameTime: r3(S.gameTime || 0),
        seasonOffset: isNum(S.seasonOffset) ? S.seasonOffset : 0, weekOffset: isNum(S.weekOffset) ? S.weekOffset : 0,
      },
      env: { weather: PS.Env.weather(S), intensity: PS.Env.intensity(S), temp: PS.Env.temp(S) },
      view: { loc: locOf(view) ? view : homeId() },
      chars: S.chars.map((c) => charRecord(S, c)),
      away: Array.isArray(S.away) ? clean(S.away) || [] : [],
      pets: PS.Pets.list(S).map((p) => petRecord(S, p)),
      objects: S.objects.map((x) => objRecord(S, x)),
      rel: clean(S.rel) || {},
      ext: clean(S.ext) || {},
      orphans: { objects: clean(arr(o.objects)), pets: clean(arr(o.pets)), chars: clean(arr(o.chars)), needs: clean(o.needs) || {} },
      kiste: kisteOf(S.kiste),
    };
  }

  // Spielzeugkiste (plan/07 §1.1): [{ type, data?, state?, n, tag }]. Typen werden nicht nachgeschlagen (ein fehlendes
  // Pack lässt seine Einträge unverändert liegen, ob etwas gekauft ist, weiß erst 52-kiste.js); n 1–PS.LIMITS.kisteN (9),
  // tag ganzzahlig, data/state JSON-rein und klein, höchstens PS.LIMITS.kisteHart (100) Einträge (zu viel: die ältesten
  // fallen weg, die neuesten bleiben). Gleiches Ergebnis bei wiederholtem Anwenden (hin und zurück gleich).
  const KISTE_BYTES = 2048;
  function kisteOf(v) {
    const out = [];
    for (const e of arr(v)) {
      if (!isObj(e) || !isId(e.type)) continue;
      const r = { type: e.type };
      const data = e.data == null ? undefined : clean(e.data);
      if (data !== undefined && data !== null) r.data = data;
      const st = isObj(e.state) ? clean(e.state) : undefined;
      if (isObj(st) && Object.keys(st).length) r.state = st;
      if (size(r) > KISTE_BYTES) continue;
      r.n = int(e.n, 1, LIM.kisteN || 9, 1);
      r.tag = int(e.tag, 0, DAY_MAX, 0);
      out.push(r);
    }
    const max = LIM.kisteHart || 100;
    if (out.length > max) out.splice(0, out.length - max);   // nur bei Unsinn (das Spiel hält die Grenze selbst)
    return out;
  }

  // ---------------------------------------------------------------------------
  // v1 → v2 (Fassung 0.1: nur Startfamilie, eine Katze, Grundhaus-Objekte über ihre IDs)
  /**
   * Spielstand v1 in die Form v2 bringen (reine Umformung, ohne Prüfung). Figuren, Objekte und Katze
   * legt apply danach über ihre IDs auf das neue Spiel.
   * @returns {object}
   */
  function migrate1to2(d) {
    const h = homeId();
    const chars = arr(d.chars).map((c) => (isObj(c) ? {
      id: c.id, loc: h, level: c.level, x: c.x, look: isObj(c.look) ? { outfit: c.look.outfit } : undefined, needs: c.needs,
    } : c));
    const objects = arr(d.objects).map((o) => (isObj(o) ? { id: o.id, loc: h, level: o.level, x: o.x, state: { on: o.on, v: o.v } } : o));
    const pets = isObj(d.cat) ? [{ id: 'katze', species: 'katze', loc: h, level: d.cat.level, x: d.cat.x }] : [];
    return {
      spiel: 'puppenstube', v: FORMAT, gespeichert: d.gespeichert, api: 1,
      packs: { kern: 1, grundhaus: 1, katze: 1 }, zeit: { clock: d.clock }, chars, pets, objects,
    };
  }

  // ---------------------------------------------------------------------------
  // Laden: Abschnitte
  function applyTime(S, d) {
    const z = isObj(d.zeit) ? d.zeit : {};
    S.clock = num(z.clock, 0, 0.9999, S.clock);
    S.day = int(z.day, 0, DAY_MAX, int(S.day, 0, DAY_MAX, 0));
    S.time = num(z.time, 0, TIME_MAX, num(S.time, 0, TIME_MAX, 0));
    S.gameTime = num(z.gameTime, 0, TIME_MAX, num(S.gameTime, 0, TIME_MAX, 0));
    S.seasonOffset = int(z.seasonOffset, 0, 31, int(S.seasonOffset, 0, 31, 0));
    S.weekOffset = int(z.weekOffset, 0, 6, int(S.weekOffset, 0, 6, 0));
    const e = isObj(d.env) ? d.env : {};
    const kinds = arr(PS.Env.KINDS);
    S.env = { weather: kinds.indexOf(e.weather) >= 0 ? e.weather : 'klar', intensity: num(e.intensity, 0, 1, 0), temp: num(e.temp, -30, 45, 18) };
    const v = isObj(d.view) ? d.view.loc : null;
    S._viewLoc = locOf(v) ? v : homeId();
  }

  // Position einer Figur oder eines Tieres (unbekannter Ort: am entry von zuhause)
  function applyPos(e, rec, where, mask) {
    const L = where.L;
    if (where.mask) {
      Object.assign(mask, where.mask);
      const en = entryOf(L);
      e.level = en.level;
      e.x = en.x;
    } else {
      e.level = levelOk(L, rec.level) ? rec.level : 0;
      const cur = isNum(e.x) ? e.x : entryOf(L).x;
      e.x = L.clampX(e.level, num(rec.x, 0, L.width, cur));
    }
    e.loc = L.id;
    e.y = floorOf(L, e.level);
  }
  function applyHome(e, rec, mask) {
    if (rec.home === null) e.home = null;
    else if (typeof rec.home === 'string' && locOf(rec.home)) e.home = rec.home;
    else if (isId(rec.home)) { e.home = null; mask.home = rec.home; }   // Zuhause gibt es nicht: Gast
    else if (e.home === undefined) e.home = homeId();
  }
  function applyLook(c, look, mask) {
    if (!isObj(look)) return;
    const cur = isObj(c.look) ? c.look : (c.look = {});
    for (const k of Object.keys(look)) {
      const v = clean(look[k]);
      if (badKey(k) || v === undefined) continue;
      if (k === 'geschlecht') { if (isGeschlecht(v)) cur.geschlecht = v; continue; }   // andere Werte fallen weg
      if (k === 'beard') { cur.beard = beardOf(v); continue; }                       // auch über true der Vorlage
      if (k === 'outfit' && typeof v === 'number') {
        if (Number.isInteger(v) && v >= 0 && v < outfitCount()) cur.outfit = v;
        else if (Number.isInteger(v) && v >= outfitCount() && v < 1000) {
          // Kleid eines fehlenden Packs: bleibt gespeichert, solange das Kind kein anderes anzieht
          if (!Number.isInteger(cur.outfit)) cur.outfit = 0;   // neue Figur ohne Vorlage: Grundkleid
          (mask.look || (mask.look = {})).outfit = v;
          (mask.lookAt || (mask.lookAt = {})).outfit = cur.outfit;
        }
        continue;
      }
      if (cur[k] != null && typeof cur[k] !== typeof v) continue;
      if (typeof v === 'string' && v.length > STR_MAX) continue;
      cur[k] = v;
    }
  }
  // look.beard (Bart-Stile, 41-figuren.js): false | 'voll' | 'kurz' | 'schnurr' | 'kinn' | 'koteletten'; alte Stände mit
  // true (und Unbekanntes) laden als 'voll', gespeichert wird immer der Stil.
  const beardOf = (v) => (PS.Art && typeof PS.Art.beardStyle === 'function' ? PS.Art.beardStyle(v) : v ? 'voll' : false);
  // look.geschlecht (plan/08 §1): 'w' | 'm' oder fehlt; es gilt der Datensatz, nie die Vorlage. Alte Stände ohne Feld:
  // ids mama/papa bekommen es (Oma/Opa: Pack grosseltern), alle anderen bleiben offen.
  const isGeschlecht = (v) => v === 'w' || v === 'm';
  const GESCHLECHT_ALT = { mama: 'w', papa: 'm' };
  function geschlechtAlt(c, look) {
    if (!isObj(c.look) || isGeschlecht(c.look.geschlecht)) return;
    if (!hasOwn(look, 'geschlecht') && hasOwn(GESCHLECHT_ALT, c.id)) c.look.geschlecht = GESCHLECHT_ALT[c.id];
  }
  function famOf(v) {
    const f = isObj(v) ? clean(v) : {};
    f.partner = isId(f.partner) ? f.partner : null;
    f.parents = arr(f.parents).filter(isId).slice(0, 4);
    return f;
  }

  function applyChar(S, c, rec, where, prevNeeds) {
    const mask = {};
    if ('name' in rec) c.name = text(rec.name, null);
    if (own(PS.R.stages, rec.stage)) {
      c.stage = rec.stage;
    }
    if (isNum(rec.born)) c.born = int(rec.born, -DAY_MAX, S.day || 0, 0);
    if (isObj(c.look)) delete c.look.geschlecht;
    applyLook(c, rec.look, mask);
    geschlechtAlt(c, rec.look);
    if (isObj(rec.voice)) {
      const v = clean(rec.voice);
      v.pitch = num(v.pitch, 40, 1000, (c.voice && c.voice.pitch) || 200);
      c.voice = v;
    }
    if ('fam' in rec || !isObj(c.fam)) c.fam = famOf(rec.fam);
    applyHome(c, rec, mask);
    applyPos(c, rec, where, mask);
    // Bedürfnisse: bekannte begrenzt, unbekannte nach orphans.needs; Waisen von früher wiederbeleben
    if (!isObj(c.needs)) c.needs = {};
    const saved = isObj(rec.needs) ? rec.needs : {}, lost = {};
    const prev = isObj(prevNeeds) ? own(prevNeeds, c.id) : null;
    const setNeed = (n, v) => { c.needs[n] = num(v, needMin(n), 100, isNum(c.needs[n]) ? c.needs[n] : 80); };
    for (const n of Object.keys(saved)) {
      if (badKey(n)) continue;
      if (needKnown(n)) setNeed(n, saved[n]);
      else if (isNum(saved[n])) lost[n] = saved[n];
    }
    if (isObj(prev)) {
      for (const n of Object.keys(prev)) {
        if (badKey(n) || !isNum(prev[n]) || hasOwn(saved, n)) continue;
        if (needKnown(n)) setNeed(n, prev[n]);
        else lost[n] = prev[n];
      }
    }
    if (Object.keys(lost).length) orph(S).needs[c.id] = lost;
    else delete orph(S).needs[c.id];
    // Hand-Ding
    if (isId(rec.item)) {
      if (own(PS.R.items, rec.item)) { c.item = rec.item; c.itemData = orNull(rec.itemData); }
      else { c.item = null; c.itemData = null; mask.item = rec.item; mask.itemData = orNull(rec.itemData); }
    } else if ('item' in rec || c.item === undefined) {
      c.item = null;
      c.itemData = null;
    }
    // Zustände: höchstens 2 bekannte (weitere sind geheilt), unbekannte bleiben im Datensatz
    const cond = {}, lostCond = {};
    let n = 0;
    if (isObj(rec.cond)) {
      for (const id of Object.keys(rec.cond)) {
        const v = clean(rec.cond[id]);
        if (badKey(id) || !isObj(v)) continue;
        const def = own(PS.R.conditions, id);
        if (!def) { lostCond[id] = v; continue; }
        if (n >= LIM.conditionsPerChar) continue;
        // gameTime steht auf 3 Stellen gerundet im Stand (r3): + 0,001, sonst kürzt das Laden ein eben begonnenes bis
        const now = S.gameTime || 0;
        v.bis = num(v.bis, 0, now + (isNum(def.dauerMax) ? def.dauerMax : LIM.conditionMaxSeconds) + 0.001, now);
        v.punkte = num(v.punkte, 0, 99, 0);
        cond[id] = v;
        n++;
      }
      c.cond = cond;
    } else if (!isObj(c.cond)) c.cond = cond;
    if (Object.keys(lostCond).length) mask.cond = lostCond;
    c.ext = isObj(rec.ext) ? cleanExt(rec.ext) : isObj(c.ext) ? c.ext : {};
    setMask(S, 'c', c.id, mask);
  }

  // Neue Figur aus einem Datensatz (nicht im neuen Spiel): Kopie einer frischen Figur als Vorlage
  function blankChar(S, rec, tpl) {
    if (typeof PS.Life.blank === 'function') {         // Kern-Wunsch an Spur E (spur-B-figuren-wiederherstellen.md)
      const c = PS.Life.blank(S, rec);
      if (c) return c;
    }
    if (!tpl) return null;
    const c = clean(tpl);
    for (const k of Object.keys(c)) if (k[0] === '_') delete c[k];
    for (const k of Object.keys(CHAR_RUNTIME)) if (k in c) c[k] = clean(CHAR_RUNTIME[k]);
    delete c.born;
    // look leer statt von der Vorlage: sonst bleiben Schlüssel der Vorlage stehen, die der Datensatz nicht hat
    // (Papas Bart am Besuchskind). applyLook füllt ihn aus dem Datensatz.
    return Object.assign(c, { id: rec.id, name: null, look: {}, fam: { partner: null, parents: [] }, home: homeId(),
      item: null, itemData: null, cond: {}, ext: {} });
  }
  function blankPet(S, rec, tpl) {
    if (typeof PS.Pets.blank === 'function') {         // Kern-Wunsch an Spur E
      const p = PS.Pets.blank(S, rec);
      if (p) return p;
    }
    if (!tpl) return null;
    const p = clean(tpl);
    for (const k of Object.keys(p)) if (k[0] === '_') delete p[k];
    for (const k of Object.keys(PET_RUNTIME)) if (k in p) p[k] = clean(PET_RUNTIME[k]);
    return Object.assign(p, { id: rec.id, species: rec.species, look: {}, ext: {} });
  }

  // Liste aus dem Stand aufbauen: Einträge des Stands, danach frühere Waisen (die wieder Waise werden
  // können). Doppelte IDs aus dem Stand fallen weg (Unsinn), doppelte Waisen bleiben Waisen.
  function eachRecord(list, prev, fn, orphan) {
    const seen = Object.create(null), all = list.concat(prev);
    for (let i = 0; i < all.length; i++) {
      const rec = all[i];
      if (!isObj(rec) || !isId(rec.id)) continue;
      if (seen[rec.id]) { if (i >= list.length) orphan(rec); continue; }
      if (fn(rec)) seen[rec.id] = true;
      else orphan(rec);
    }
  }

  function applyChars(S, d, ctx) {
    const fresh = S.chars, byId = index(fresh), O = orph(S);
    if (ctx.merge || !Array.isArray(d.chars)) {
      // v1 (oder Liste fehlt): Startfamilie behalten, Werte über die IDs
      const recs = index(arr(d.chars));
      for (const c of fresh) if (recs[c.id]) applyChar(S, c, recs[c.id], placeOf(recs[c.id]), ctx.prev.needs);
      for (const rec of ctx.prev.chars) adopt(S, 'chars', rec);
    } else {
      const out = [], perLoc = Object.create(null);
      eachRecord(d.chars, ctx.prev.chars, (rec) => {
        const where = placeOf(rec);
        // Bewohner im eigenen Zuhause zählen nicht für die Grenze je Ort (hd-8, wie PS.Loc beim Heimkommen)
        const bew = (rec.home === undefined ? homeId() : rec.home) === where.L.id;
        if (out.length >= LIM.chars || (!bew && (perLoc[where.L.id] || 0) >= LIM.charsPerLoc)) return false;
        const c = byId[rec.id] || blankChar(S, rec, fresh[0]);
        if (!c) return false;
        applyChar(S, c, rec, where, ctx.prev.needs);
        if (!bew) perLoc[where.L.id] = (perLoc[where.L.id] || 0) + 1;
        out.push(c);
        return true;
      }, (rec) => adopt(S, 'chars', rec));
      S.chars = out;
    }
    // Bedürfnis-Waisen von Figuren, die nicht da sind (Ablage, Waisen), bleiben unverändert
    const here = index(S.chars);
    for (const id of Object.keys(ctx.prev.needs)) {
      if (!here[id] && !badKey(id) && isObj(ctx.prev.needs[id])) O.needs[id] = clean(ctx.prev.needs[id]);
    }
  }

  function applyAway(S, d) {
    const here = index(S.chars), seen = Object.create(null), out = [];
    for (const e of arr(d.away)) {
      if (!isObj(e) || !isObj(e.rec) || !isId(e.rec.id) || here[e.rec.id] || seen[e.rec.id]) continue;
      seen[e.rec.id] = true;
      if (out.length >= LIM.away) { adopt(S, 'chars', e.rec); continue; }   // zu viele: als Waise aufheben
      const a = { rec: e.rec, reason: text(e.reason, 'ausflug'), since: num(e.since, 0, TIME_MAX, S.gameTime || 0) };
      if (isNum(e.returnAt) || isObj(e.returnAt)) a.returnAt = e.returnAt;
      out.push(a);
    }
    S.away = out;
  }

  function applyPet(S, p, rec, where) {
    const mask = {};
    if (typeof rec.species === 'string' && typeof p.species === 'string') p.species = rec.species;
    if (isObj(rec.look)) {
      if (isObj(p.look)) applyLook(p, rec.look, mask);
      else if (typeof p.color === 'string' && typeof rec.look.color === 'string' && rec.look.color.length <= 20) p.color = rec.look.color;
    }
    applyHome(p, rec, mask);
    applyPos(p, rec, where, mask);
    for (const k of Object.keys(PET_RUNTIME)) if (k in p) p[k] = clean(PET_RUNTIME[k]);   // sitzt nach dem Laden
    p.ext = isObj(rec.ext) ? cleanExt(rec.ext) : isObj(p.ext) ? p.ext : {};
    setMask(S, 'p', p.id, mask);
  }

  function applyPets(S, d, ctx) {
    // Tiere legt erst newGame an (Pack katze); beim Laden entstehen sie aus dem Stand (auch bei v1: die
    // Katze aus migrate1to2). Nur ohne Liste im Stand bleiben vorhandene Tiere stehen.
    const fresh = PS.Pets.list(S).slice(), byId = index(fresh);
    const keep = (rec) => adopt(S, 'pets', rec);
    if (!Array.isArray(d.pets)) {
      const recs = index(arr(d.pets));
      for (const p of fresh) if (recs[p.id]) applyPet(S, p, recs[p.id], placeOf(recs[p.id]));
      ctx.prev.pets.forEach(keep);
      return;
    }
    const out = [], perLoc = Object.create(null);
    eachRecord(d.pets, ctx.prev.pets, (rec) => {
      const sp = typeof rec.species === 'string' ? rec.species : null;
      let p = byId[rec.id] || null;
      const known = !!own(PS.R.species, sp);
      const where = placeOf(rec);
      if (!known || out.length >= LIM.pets || (perLoc[where.L.id] || 0) >= LIM.petsPerLoc) return false;
      if (!p) p = blankPet(S, rec, fresh[0]);
      if (!p) return false;
      applyPet(S, p, rec, where);
      perLoc[where.L.id] = (perLoc[where.L.id] || 0) + 1;
      out.push(p);
      return true;
    }, keep);
    S.pets = out;
  }

  // free: v ist ein Zähler des Packs (Kalenderblatt 0–6, Kostüm-Nummer), sonst v in 0–1
  function stateVal(k, v, start, cur, free) {
    if (k === 'on') return !!v;
    if (k === 'v') return free ? num(v, -1e6, 1e6, isNum(cur) ? cur : 0) : num(v, 0, 1, isNum(cur) ? cur : 0);
    const ref = start !== undefined ? start : cur;
    if (typeof ref === 'number') return num(v, -1e9, 1e9, ref);
    if (typeof ref === 'boolean') return typeof v === 'boolean' ? v : ref;
    if (typeof ref === 'string') return text(v, ref);
    const c = clean(v);
    return c === undefined ? ref : c;
  }

  function makeObject(S, spec) {
    if (typeof PS.World.makeObject === 'function') {    // Kern-Wunsch an Spur A (spur-B-laden-und-neues-spiel.md)
      const o = PS.World.makeObject(S, spec);
      if (o) return o;
    }
    const t = typeOf(spec.type);
    return { id: spec.id, type: spec.type, loc: spec.loc, level: spec.level, x: spec.x,
      state: Object.assign(clean(STATE0), clean(t.state) || {}), ext: {} };
  }

  // Ein Objekt aus dem Datensatz: Ort, Lage (nur Bewegliches oder Neues), gespeicherte state-Felder, ext
  function applyObj(S, o, t, rec, L, isFresh, mask) {
    if (!isFresh || t.movable) {
      const level = levelOk(L, rec.level) ? rec.level : levelOk(L, o.level) ? o.level : 0;
      const cur = isNum(o.x) ? o.x : 0;
      o.loc = L.id;
      o.level = level;
      const x = Math.round(num(rec.x, 0, Math.max(0, L.width - t.w), cur));
      // Wand- und Deckendinge wie bei PS.World.addObject nicht ins Zimmer schieben (sonst kommt ein Bild, das eine
      // Figur über einer Innenwand abgestellt hat, nach dem Laden woanders zurück)
      o.x = t.wall || t.ceiling ? x : objX(L, level, x, t.w);
    } else if (typeof o.loc !== 'string') o.loc = L.id;
    const st = isObj(rec.state) ? rec.state : {}, start = isObj(t.state) ? t.state : {};
    if (!isObj(o.state)) o.state = Object.assign(clean(STATE0), clean(start) || {});
    const keys = persistOf(t);
    // v frei (Zähler) bei Pack-Typen und bei eigenem persist; Kernpack-Typen (grundhaus, katze) halten v in 0–1
    const owner = PS.Packs.owner('types', o.type);
    const free = Array.isArray(t.persist) || !(owner == null || PS.Packs.isCore(owner));
    for (const k of keys) if (hasOwn(st, k) && !badKey(k)) o.state[k] = stateVal(k, st[k], start[k], o.state[k], free);
    if (mask) {
      const extra = {};
      for (const k of Object.keys(st)) if (keys.indexOf(k) < 0 && !badKey(k)) extra[k] = clean(st[k]);
      if (Object.keys(extra).length) mask.state = extra;
    }
    const reset = resetOf(t, o.type);
    if (reset) Object.assign(o.state, clean(reset));
    o.ext = isObj(rec.ext) ? cleanExt(rec.ext) : isObj(o.ext) ? o.ext : {};
    if (!mask && typeof rec.base === 'string' && typeOf(rec.base) && rec.base !== o.type) o.base = rec.base;
    if (typeof rec.room === 'string' && rec.room.length <= STR_MAX) o.room = rec.room;
    setMask(S, 'o', o.id, mask || {});
  }

  function applyObjects(S, d, ctx) {
    const fresh = S.objects, byId = index(fresh);
    if (ctx.merge || !Array.isArray(d.objects)) {
      // v1 (oder Liste fehlt): Aufstellung des neuen Spiels, Lage und Zustand über die IDs
      const recs = index(arr(d.objects));
      for (const o of fresh) {
        const t = typeOf(o.type);
        if (t && recs[o.id]) applyObj(S, o, t, recs[o.id], PS.Loc.of(o), true, null);
      }
      for (const rec of ctx.prev.objects) adopt(S, 'objects', rec);
    } else {
      const out = [], perLoc = Object.create(null);
      eachRecord(d.objects, ctx.prev.objects, (rec) => {
        let type = rec.type, t = typeOf(type), mask = null;
        if (!t && typeOf(rec.base)) { mask = { type: rec.type, base: rec.base }; type = rec.base; t = typeOf(type); }   // fällt auf base zurück
        const L = locOf(rec.loc == null ? homeId() : rec.loc);
        if (!t || !L || (perLoc[L.id] || 0) >= LIM.objectsPerLoc) return false;
        let o = byId[rec.id];
        const isFresh = !!o && o.type === type;
        if (!isFresh) {
          o = makeObject(S, { id: rec.id, type, loc: L.id, level: 0, x: 0 });
          const old = byId[rec.id];
          if (old && typeof old.room === 'string') o.room = old.room;
        }
        applyObj(S, o, t, rec, L, isFresh, mask);
        perLoc[L.id] = (perLoc[L.id] || 0) + 1;
        out.push(o);
        return true;
      }, (rec) => adopt(S, 'objects', rec));
      S.objects = out;
    }
  }

  function applyRel(S, d) {
    const out = {};
    if (isObj(d.rel)) {
      for (const k of Object.keys(d.rel)) {
        const ab = k.split('|');
        if (ab.length !== 2 || !isId(ab[0]) || !isId(ab[1])) continue;
        const v = d.rel[k];
        if (isNum(v)) out[k] = U.clamp(v, 0, 100);
        else if (isObj(v)) { const e = clean(v); if (hasOwn(e, 'f')) e.f = num(e.f, 0, 100, 0); out[k] = e; }
      }
    }
    S.rel = out;
  }

  // S.ext[id] eines aktiven Packs über save.sanitize (auch Initialisierer). Wirft sanitize oder liefert es
  // Unbrauchbares (kein JSON, über 20 KB), beginnt das Pack mit sanitize(undefined, 0, S) neu. Scheitert auch
  // das, ist es ein Pack-Fehler (PS.Packs.fail, im strikten Modus geworfen); die Rohdaten bleiben dann.
  function initPack(S, id, raw, fromVersion) {
    const def = PS.Packs.def(id);
    const fn = def && def.save && def.save.sanitize;
    if (typeof fn !== 'function' || PS.Packs.blocked(id)) {
      if (raw !== undefined && size(raw) <= LIM.extBytes) S.ext[id] = raw;
      return;
    }
    const tryOnce = (data, v) => {
      const out = clean(fn.call(def, data, v, S));
      if (out !== undefined && size(out) > LIM.extBytes) throw new Error('mehr als ' + LIM.extBytes + ' Bytes');
      if (out === undefined) delete S.ext[id];
      else S.ext[id] = out;
    };
    if (raw !== undefined) {
      try { tryOnce(raw, fromVersion); return; } catch (e) { warn('Daten von ' + id + ' unbrauchbar (' + e.message + '), beginnt neu'); }
    }
    try {
      tryOnce(undefined, 0);
    } catch (e) {
      if (raw !== undefined) S.ext[id] = raw;
      PS.Packs.fail(id, e, 'save.sanitize');
    }
  }

  // Platzierungen eines Packs, das im Stand neu ist (02 §4.3)
  function placePack(S, id) {
    const World = PS.World;
    if (typeof World.placePack === 'function') return World.placePack(S, id);   // Kern-Wunsch an Spur A
    for (const pl of PS.R.placements) {
      if (pl.pack !== id) continue;
      const t = typeOf(pl.type);
      if (!t) continue;
      if (pl.replace != null) {
        const o = S.objects.find((x) => x.id === pl.replace);
        if (o && !o.base && o.type !== pl.type) {
          o.base = o.type;
          o.type = pl.type;
          o.state = Object.assign(clean(STATE0), clean(t.state) || {}, { on: !!(o.state && o.state.on) });
          o.occ = null;
        }
        continue;
      }
      if (!locOf(pl.loc) || (pl.id && S.objects.some((x) => x.id === pl.id))) continue;
      if (pl.ifFree && !World.isFree(pl.loc, pl.level, pl.x, t.w, S)) continue;
      World.addObject(S, { type: pl.type, loc: pl.loc, level: pl.level, x: pl.x, id: pl.id });
    }
    return undefined;
  }

  function applyPacks(S, d) {
    const saved = isObj(d.packs) ? d.packs : {};
    const raw = isObj(d.ext) ? d.ext : {};
    const active = activePacks(), O = orph(S);
    S.ext = {};
    // Daten und Versionen abwesender Packs bleiben unangetastet (nur Unsinn über 20 KB fällt weg)
    for (const id of Object.keys(raw)) if (!badKey(id) && active.indexOf(id) < 0 && size(raw[id]) <= LIM.extBytes) S.ext[id] = raw[id];
    for (const id of Object.keys(saved)) if (isId(id) && active.indexOf(id) < 0) O.packs[id] = int(saved[id], 0, DAY_MAX, 1);
    for (const id of active) {
      const has = hasOwn(raw, id);
      initPack(S, id, has ? raw[id] : undefined, has ? int(saved[id], 0, DAY_MAX, 0) : 0);
    }
    // Packs, die neu sind: erst Platzierungen, dann added(S)
    const added = active.filter((id) => !hasOwn(saved, id) && !PS.Packs.isCore(id));
    for (const id of added) {
      placePack(S, id);
      PS.Packs.call(id, 'added', S);
      PS.emit('packAdded', { S, id });
    }
    return added;
  }

  /**
   * Gespeicherte Daten auf ein neues Spiel anwenden (v1 wird migriert). Unbrauchbare Daten → neues Spiel.
   * Ruft danach added (neue Packs) und loaded (alle Packs) auf und sendet stateLoaded { S, from, added }.
   * @returns {object} S
   */
  function apply(data) {
    let d = clean(data);
    if (!usable(d)) return PS.Sim.newState();
    const from = d.v === 1 ? 1 : 2;
    if (from === 1) d = migrate1to2(d);
    const S = PS.Sim.newState({ load: true });
    S.orphans = { objects: [], pets: [], chars: [], needs: {}, masked: {}, packs: {} };
    const po = isObj(d.orphans) ? d.orphans : {};
    const ctx = {
      merge: from === 1,
      prev: { objects: arr(po.objects), pets: arr(po.pets), chars: arr(po.chars), needs: isObj(po.needs) ? po.needs : {} },
    };
    applyTime(S, d);
    applyObjects(S, d, ctx);
    applyChars(S, d, ctx);
    // Laufzeitfelder und Bedürfnisse, die der Stand nicht kennt (neues Pack-Bedürfnis), ergänzt der Kern
    if (typeof PS.Sim.initChar === 'function') for (const c of S.chars) PS.Sim.initChar(S, c);
    applyAway(S, d);
    applyPets(S, d, ctx);
    applyRel(S, d);
    S.kiste = kisteOf(d.kiste);
    const added = applyPacks(S, d);
    PS.Packs.run('loaded', S);
    PS.emit('stateLoaded', { S, from, added });
    return S;
  }

  /**
   * Figur aus einem gespeicherten Datensatz (z. B. aus der Ablage S.away) herstellen, ohne sie in S.chars
   * einzutragen und ohne Ereignisse. Unbekanntes wird wie beim Laden aufbewahrt. @returns {object|null}
   */
  function restoreChar(S, rec) {
    const r = clean(rec);
    if (!isObj(r) || !isId(r.id)) return null;
    const c = blankChar(S, r, S.chars[0] || null);
    if (!c) return null;
    applyChar(S, c, r, placeOf(r), orph(S).needs);
    return c;
  }

  /** Neues Spiel: S.ext aller aktiven Packs über sanitize(undefined, 0, S) anlegen. @returns {object} S */
  function initExt(S) {
    if (!isObj(S.ext)) S.ext = {};
    for (const id of activePacks()) initPack(S, id, undefined, 0);
    return S;
  }

  // ---------------------------------------------------------------------------
  // Gerätespeicher
  function storage() {
    try { return globalThis.localStorage || null; } catch (e) { return null; }
  }
  function stash(ls, key, raw, once) {
    try { if (!once || !ls.getItem(key)) ls.setItem(key, raw); return true; } catch (e) { return false; }
  }
  const Save = {
    KEY, FORMAT, BACKUP,
    serialize, apply, migrate1to2, charRecord, restoreChar, initExt, usable, importError,
    /**
     * Gespeicherten Stand laden. Vor der Migration eines v1-Stands wird der Rohstand einmal unter BACKUP.v1
     * gesichert; ein unbrauchbarer Stand unter BACKUP.broken. @returns {object|null} S oder null
     */
    load() {
      const ls = storage();
      if (!ls) return null;
      let raw = null, data = null;
      try { raw = ls.getItem(KEY); } catch (e) { return null; }
      if (!raw) return null;
      try { data = JSON.parse(raw); } catch (e) { data = null; }
      if (!usable(data)) { stash(ls, BACKUP.broken, raw, false); return null; }
      if (data.v === 1 && !stash(ls, BACKUP.v1, raw, true)) warn('Sicherung vor der Umstellung nicht möglich');
      try {
        return apply(data);
      } catch (e) {
        stash(ls, BACKUP.broken, raw, false);
        warn('Laden fehlgeschlagen (' + e.message + ')');
        return null;
      }
    },
    /**
     * Spielstand speichern. Nach PS.Spiele.ready() leitet das an PS.Spiele.store(S, opts) weiter (Generationen,
     * mehrere Spiele, plan/05 §4.5; liefert dann ein Promise<boolean>). Davor (Tests, ältere Aufrufer) wie bisher
     * synchron in den einen Schlüssel KEY.
     */
    store(S, opts) {
      const SP = PS.Spiele;
      if (SP && SP.isReady && SP.isReady()) return SP.store(S, opts);
      const ls = storage();
      if (!ls) return false;
      try { ls.setItem(KEY, JSON.stringify(serialize(S))); return true; } catch (e) { return false; }
    },
    clear() {
      const ls = storage();
      try { if (ls) ls.removeItem(KEY); } catch (e) { /* egal */ }
    },
    /** Allgemeine Einstellungen (ohne die der Packs), z. B. { muted } */
    settings() {
      const s = settingsData(), out = {};
      for (const k of Object.keys(s)) if (k !== 'packs' && k !== 'aus') out[k] = clean(s[k]);
      return out;
    },
    /** Allgemeine Einstellungen ergänzen und speichern (Pack-Einstellungen bleiben) */
    storeSettings(v) {
      const s = settingsData();
      if (isObj(v)) {
        for (const k of Object.keys(v)) {
          const c = clean(v[k]);
          if (k !== 'packs' && k !== 'aus' && !badKey(k) && c !== undefined) s[k] = c;
        }
      }
      writeSettings();
    },
    /**
     * Text als Datei in die Downloads (Sicherung aller Spiele im Elternmenü, plan/05 §3). Ohne Browser nichts.
     * @returns {boolean} ob es ging
     */
    download(name, text) {
      if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') return false;
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
      return true;
    },
    /** Spielstand aus einer Datei; der bisherige gespeicherte Stand wird vorher unter BACKUP.import gesichert. */
    importText(text) {
      const data = JSON.parse(text);
      const error = importError(data);
      if (error) throw new Error(error);
      const ls = storage();
      if (ls) { try { const cur = ls.getItem(KEY); if (cur) ls.setItem(BACKUP.import, cur); } catch (e) { /* egal */ } }
      return apply(data);
    },
  };
  PS.Save = Save;

  // ---------------------------------------------------------------------------
  // Einstellungen (02 §4.14, §4.16): puppenstube.einstellungen.v1 =
  //   { muted, …allgemein…, packs: { packId: { key: wert } }, aus: [abgeschaltete Packs] }
  // Ohne Gerätespeicher (Node, gesperrter Speicher) nur im Speicher dieses Laufs.
  let settingsCache = null;
  function settingsData() {
    if (settingsCache) return settingsCache;
    let raw = null;
    const ls = storage();
    try { raw = JSON.parse((ls && ls.getItem(SETTINGS)) || 'null'); } catch (e) { raw = null; }
    const s = isObj(raw) ? clean(raw) : {};
    s.muted = !!s.muted;
    if (!isObj(s.packs)) s.packs = {};
    for (const id of Object.keys(s.packs)) if (!isObj(s.packs[id])) delete s.packs[id];
    s.aus = arr(s.aus).filter(isId);
    settingsCache = s;
    return s;
  }
  function writeSettings() {
    const ls = storage();
    try { if (ls) ls.setItem(SETTINGS, JSON.stringify(settingsData())); } catch (e) { /* egal */ }
  }
  const settingDef = (packId, key) => { const all = own(PS.R.ui.settings, packId); return (all && own(all, key)) || null; };
  // Passt ein Wert zur Beschreibung in ui.settings? (choice, toggle/bool, number; sonst Typ des default)
  function validSetting(def, v) {
    if (clean(v) === undefined) return false;
    if (!def) return true;
    switch (def.type) {
      case 'choice': return arr(def.choices).some((c) => (Array.isArray(c) ? c[0] : c) === v);
      case 'toggle': case 'bool': case 'boolean': return typeof v === 'boolean';
      case 'number': return isNum(v) && !(isNum(def.min) && v < def.min) && !(isNum(def.max) && v > def.max);
      default: return def.default == null || typeof v === typeof def.default;
    }
  }

  PS.Settings = {
    KEY: SETTINGS,
    /** Wert einer Einstellung; ohne gespeicherten (gültigen) Wert der default aus ui.settings, sonst undefined */
    get(packId, key) {
      const def = settingDef(packId, key);
      const mine = own(settingsData().packs, packId);
      if (mine && hasOwn(mine, key) && validSetting(def, mine[key])) return clean(mine[key]);
      return def ? def.default : undefined;
    },
    /** Einstellung setzen und speichern; ein Wert, der nicht zu ui.settings passt, wird abgelehnt. @returns {boolean} */
    set(packId, key, value) {
      if (!isId(packId) || !isId(key) || !validSetting(settingDef(packId, key), value)) return false;
      const all = settingsData().packs;
      (own(all, packId) || (all[packId] = {}))[key] = clean(value);
      writeSettings();
      return true;
    },
    /** Alle Einstellungen eines Packs: { key: wert } (gespeichert oder default) */
    all(packId) {
      const out = {}, defs = own(PS.R.ui.settings, packId) || {}, mine = own(settingsData().packs, packId) || {};
      for (const k of Object.keys(defs).concat(Object.keys(mine))) if (!hasOwn(out, k) && !badKey(k)) out[k] = PS.Settings.get(packId, k);
      return out;
    },
    /** Packs, die die Eltern abgeschaltet haben (für PS.Packs.activate({ exclude })) */
    disabled() { return settingsData().aus.slice(); },
    isEnabled(id) { return PS.Packs.isCore(id) || settingsData().aus.indexOf(id) < 0; },
    /** Pack an- oder abschalten (wirkt nach Neustart). Kernpacks und Packs ohne canDisable bleiben an. @returns {boolean} */
    setEnabled(id, on) {
      if (!isId(id)) return false;
      const def = PS.Packs.def(id);
      if (!on && (PS.Packs.isCore(id) || (def && !def.canDisable))) return false;
      const aus = settingsData().aus, i = aus.indexOf(id);
      if (on && i >= 0) aus.splice(i, 1);
      else if (!on && i < 0) aus.push(id);
      writeSettings();
      return true;
    },
    /** Gerätespeicher neu lesen (Tests, nach dem Import) */
    reload() { settingsCache = null; },
  };
})(globalThis.PS = globalThis.PS || {});
