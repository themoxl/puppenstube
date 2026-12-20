// Speicher-Attrappen für die Spielstand-Tests (plan/05 §4, Spur S1): localStorage, eine kleine IndexedDB und ein Spiel
// in eigenem vm-Kontext, das diese Attrappen als Gerätespeicher sieht.
//
//   const SP = require('../helpers/speicher');
//   const ls = SP.fakeLocalStorage(new Map(), { max: 200000 /* Zeichen, dann QuotaExceededError */ });
//   const idb = SP.fakeIndexedDB(new Map(), { fail: true /* open schlägt fehl */, hang: true /* antwortet nie */ });
//   const PS = SP.spiel({ ls, idb, navigator });   // neuer Kontext = „Seite neu laden“ mit demselben Speicher
//   await PS.Spiele.ready({ now: () => T });
'use strict';
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const H = require('./kern');

const quiet = { log() {}, warn() {}, error() {}, info() {} };
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

function quotaError() {
  const e = new Error('QuotaExceededError');
  e.name = 'QuotaExceededError';
  return e;
}

/** localStorage-Attrappe über einer Map (Zeichen-Grenze opts.max über alle Werte) */
function fakeLocalStorage(map, opts) {
  map = map || new Map();
  opts = opts || {};
  const used = () => { let n = 0; for (const [k, v] of map) n += k.length + v.length; return n; };
  return {
    _map: map,
    get length() { return map.size; },
    key: (i) => Array.from(map.keys())[i] ?? null,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem(k, v) {
      v = String(v);
      if (opts.voll) throw quotaError();
      if (opts.max != null && used() - (map.has(k) ? k.length + map.get(k).length : 0) + k.length + v.length > opts.max) throw quotaError();
      map.set(k, v);
    },
    removeItem: (k) => { map.delete(k); },
    clear: () => map.clear(),
  };
}

/**
 * Kleine IndexedDB: open (onupgradeneeded/onsuccess/onerror), objectStoreNames.contains, createObjectStore,
 * transaction(stores, mode) mit get/getAllKeys/put/delete; Schreibvorgänge wirken erst beim Abschluss (atomar).
 * dbs: Map name → { version, stores: Map(store → Map) } (bleibt über „Neuladen“ erhalten).
 * opts: fail (open schlägt fehl), hang (open antwortet nie), quota (Zeichen über alle Werte), failTx (Funktion(ops) → true = Fehler)
 */
function fakeIndexedDB(dbs, opts) {
  dbs = dbs || new Map();
  opts = opts || {};
  const later = (fn) => setTimeout(fn, 0);
  const request = () => ({ result: undefined, error: null, onsuccess: null, onerror: null });
  function makeDb(d) {
    return {
      objectStoreNames: { contains: (n) => d.stores.has(n) },
      createObjectStore(n) { d.stores.set(n, new Map()); return {}; },
      close() {},
      transaction(names, mode) {
        names = [].concat(names);
        for (const n of names) if (!d.stores.has(n)) { const e = new Error('NotFoundError: ' + n); e.name = 'NotFoundError'; throw e; }
        const writes = [];
        let aborted = false, open = 0;
        const tx = {
          oncomplete: null, onerror: null, onabort: null, error: null,
          objectStore(n) {
            if (!names.includes(n)) throw new Error('NotFoundError: ' + n);
            const st = d.stores.get(n);
            const read = (fn) => { const r = request(); open++; later(() => { r.result = fn(); open--; if (r.onsuccess) r.onsuccess({ target: r }); }); return r; };
            const write = (w) => {
              if (mode !== 'readwrite') { const e = new Error('ReadOnlyError'); e.name = 'ReadOnlyError'; throw e; }
              writes.push(w);
              return request();
            };
            return {
              get: (k) => read(() => clone(st.get(k))),
              getAllKeys: () => read(() => Array.from(st.keys())),
              put: (v, k) => write(['put', n, k, clone(v)]),
              delete: (k) => write(['del', n, k]),
            };
          },
          abort() { aborted = true; },
        };
        const finish = () => {
          if (open > 0) { later(finish); return; }
          let fail = aborted ? null : opts.failTx && opts.failTx(writes) ? quotaError() : null;
          if (!aborted && !fail && opts.quota != null) {
            const trial = new Map(Array.from(d.stores, ([k, m]) => [k, new Map(m)]));
            for (const [op, n, k, v] of writes) if (op === 'put') trial.get(n).set(k, v); else trial.get(n).delete(k);
            let size = 0;
            for (const m of trial.values()) for (const v of m.values()) size += JSON.stringify(v).length;
            if (size > opts.quota) fail = quotaError();
          }
          if (aborted || fail) {
            tx.error = fail;
            if (fail && tx.onerror) tx.onerror({ target: tx });
            if (tx.onabort) tx.onabort({ target: tx });
            return;
          }
          for (const [op, n, k, v] of writes) if (op === 'put') d.stores.get(n).set(k, v); else d.stores.get(n).delete(k);
          if (tx.oncomplete) tx.oncomplete({ target: tx });
        };
        later(() => later(finish));
        return tx;
      },
    };
  }
  return {
    _dbs: dbs,
    open(name, version) {
      const req = Object.assign(request(), { onupgradeneeded: null, onblocked: null });
      later(() => {
        if (opts.hang) return;
        if (opts.fail) { req.error = new Error('InvalidStateError'); if (req.onerror) req.onerror({ target: req }); return; }
        let d = dbs.get(name);
        const v = version || 1;
        if (!d) { d = { version: 0, stores: new Map() }; dbs.set(name, d); }
        req.result = makeDb(d);
        if (d.version < v) { d.version = v; if (req.onupgradeneeded) req.onupgradeneeded({ target: req }); }
        if (req.onsuccess) req.onsuccess({ target: req });
      });
      return req;
    },
  };
}

const cache = new Map();
function script(rel) {
  const abs = path.resolve(H.ROOT, rel);
  if (!cache.has(abs)) cache.set(abs, new vm.Script(fs.readFileSync(abs, 'utf8'), { filename: abs }));
  return cache.get(abs);
}

/**
 * Spiel (nur Kernpacks) in eigenem Kontext mit Gerätespeicher-Attrappen; ohne ls/idb fehlt der jeweilige Speicher.
 * opts: ls, idb, navigator, extra (weitere Dateien), seed, console
 */
function spiel(opts) {
  opts = opts || {};
  const fast = vm.constants && vm.constants.DONT_CONTEXTIFY;
  const ctx = fast ? vm.createContext(fast) : vm.createContext({});
  if (opts.testspiel) ctx.PS = { testspiel: true };
  ctx.console = opts.console || quiet;
  ctx.setTimeout = setTimeout;
  ctx.clearTimeout = clearTimeout;
  if (opts.ls) ctx.localStorage = opts.ls;
  if (opts.idb) ctx.indexedDB = opts.idb;
  if (opts.navigator) ctx.navigator = opts.navigator;
  for (const f of H.files().concat(opts.extra || [])) script(f).runInContext(ctx);
  ctx.PS.Packs.activate({ strict: true });
  ctx.PS.U.seed(opts.seed != null ? opts.seed : 1);
  return ctx.PS;
}

module.exports = { fakeLocalStorage, fakeIndexedDB, spiel, quiet };
