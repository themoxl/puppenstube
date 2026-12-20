// Puppenstube – Gerätespeicher für die Spielstände (plan/05 §4.1). Spur B (Spielstand; plan/05 Spur S1).
// PS.Speicher.open({ speicher, timeout }) → Promise<Speicher>, eine kleine asynchrone Schlüssel-Wert-Schnittstelle:
//   get(store, key) → Wert|null, put(store, key, value), del(store, key), keys(store) → [key], tx(ops) (atomar),
//   ops = [{ op: 'put'|'del', store, key, value }], kind = 'idb' | 'ls' | 'mem'.
// Umsetzungen (Erkennung in dieser Reihenfolge):
//   idb: IndexedDB, Datenbank „puppenstube“, Stores spiele, staende, info. Öffnen schlägt fehl oder dauert länger als
//        timeout (4 s, z. B. privates Fenster; ältere Tablets brauchen beim ersten Öffnen länger als 1,5 s, und ein
//        Rückfall auf ls zeigte dem Kind für diese Sitzung ein leeres neues Spiel) → ls.
//   ls:  localStorage, Schlüssel „puppenstube.s.<store>/<key>“, Werte als JSON. tx schreibt nacheinander und stellt bei
//        einem Fehler (Speicher voll) den vorigen Inhalt wieder her.
//   mem: Arbeitsspeicher (Tests, #smoke: nichts lesen, nichts schreiben).
// Werte sind JSON-rein; jede Umsetzung gibt Kopien heraus (wie IndexedDB).
(function (PS) {
  'use strict';
  const DB = PS.testspiel ? 'puppenstube-spielwelten' : 'puppenstube', VERSION = 1, STORES = ['spiele', 'staende', 'info'];
  const PREFIX = DB + '.s.';
  const copy = (v) => (v === undefined || v === null ? null : JSON.parse(JSON.stringify(v)));
  const later = (fn) => Promise.resolve().then(fn);

  function mem() {
    const data = new Map(STORES.map((s) => [s, new Map()]));
    const st = (s) => { if (!data.has(s)) data.set(s, new Map()); return data.get(s); };
    return {
      kind: 'mem',
      get: (s, k) => later(() => copy(st(s).get(k))),
      put: (s, k, v) => later(() => { st(s).set(k, copy(v)); }),
      del: (s, k) => later(() => { st(s).delete(k); }),
      keys: (s) => later(() => Array.from(st(s).keys())),
      tx: (ops) => later(() => { for (const o of ops) if (o.op === 'del') st(o.store).delete(o.key); else st(o.store).set(o.key, copy(o.value)); }),
    };
  }

  function local(ls) {
    const k = (s, key) => PREFIX + s + '/' + key;
    const read = (s, key) => { const raw = ls.getItem(k(s, key)); return raw == null ? null : JSON.parse(raw); };
    function tx(ops) {
      const undo = [];
      try {
        for (const o of ops) {
          const key = k(o.store, o.key);
          undo.push([key, ls.getItem(key)]);
          if (o.op === 'del') ls.removeItem(key);
          else ls.setItem(key, JSON.stringify(o.value));
        }
      } catch (e) {
        for (let i = undo.length - 1; i >= 0; i--) {
          try { if (undo[i][1] == null) ls.removeItem(undo[i][0]); else ls.setItem(undo[i][0], undo[i][1]); } catch (e2) { /* egal */ }
        }
        throw e;
      }
    }
    return {
      kind: 'ls',
      get: (s, key) => later(() => read(s, key)),
      put: (s, key, v) => later(() => tx([{ op: 'put', store: s, key, value: v }])),
      del: (s, key) => later(() => tx([{ op: 'del', store: s, key }])),
      keys: (s) => later(() => {
        const p = PREFIX + s + '/', out = [];
        for (let i = 0; i < ls.length; i++) { const key = ls.key(i); if (key && key.indexOf(p) === 0) out.push(key.slice(p.length)); }
        return out;
      }),
      tx: (ops) => later(() => tx(ops)),
    };
  }

  // IndexedDB: Anfrage → Promise
  function openDb(factory, timeout) {
    return new Promise((resolve, reject) => {
      let done = false, timer = null;
      const fail = (e) => { if (done) return; done = true; if (timer) clearTimeout(timer); reject(e || new Error('IndexedDB')); };
      if (typeof setTimeout === 'function') timer = setTimeout(() => fail(new Error('IndexedDB antwortet nicht')), timeout);
      let req;
      try { req = factory.open(DB, VERSION); } catch (e) { fail(e); return; }
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const s of STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s);
      };
      req.onsuccess = () => {
        const db = req.result;
        if (done) { try { db.close(); } catch (e) { /* zu spät */ } return; }
        done = true;
        if (timer) clearTimeout(timer);
        db.onversionchange = () => { try { db.close(); } catch (e) { /* egal */ } };
        resolve(db);
      };
      req.onerror = () => fail(req.error);
    });
  }

  function idb(factory, db, timeout) {
    // Safari verliert die Verbindung gelegentlich (Hintergrund): einmal neu öffnen und wiederholen
    function run(stores, mode, fn, retry) {
      return new Promise((resolve, reject) => {
        let tx, out = null;
        try { tx = db.transaction(stores, mode); } catch (e) { reject(e); return; }
        tx.oncomplete = () => resolve(out);
        tx.onerror = () => reject(tx.error || new Error('IndexedDB'));
        tx.onabort = () => reject(tx.error || new Error('IndexedDB abgebrochen'));
        try { fn(tx, (v) => { out = v; }); } catch (e) { try { tx.abort(); } catch (e2) { /* egal */ } reject(e); }
      }).catch((e) => {
        if (retry || !e || e.name !== 'InvalidStateError') throw e;
        return openDb(factory, timeout).then((d) => { db = d; return run(stores, mode, fn, true); });
      });
    }
    const req = (r, set, map) => { r.onsuccess = () => set(map(r.result)); };
    return {
      kind: 'idb',
      get: (s, k) => run([s], 'readonly', (tx, set) => req(tx.objectStore(s).get(k), set, (v) => (v === undefined ? null : v))),
      keys: (s) => run([s], 'readonly', (tx, set) => req(tx.objectStore(s).getAllKeys(), set, (v) => Array.from(v || []).map(String))),
      put: (s, k, v) => run([s], 'readwrite', (tx) => { tx.objectStore(s).put(v, k); }),
      del: (s, k) => run([s], 'readwrite', (tx) => { tx.objectStore(s).delete(k); }),
      tx: (ops) => {
        const stores = Array.from(new Set(ops.map((o) => o.store)));
        if (!stores.length) return Promise.resolve();
        return run(stores, 'readwrite', (tx) => {
          for (const o of ops) {
            const os = tx.objectStore(o.store);
            if (o.op === 'del') os.delete(o.key);
            else os.put(o.value, o.key);
          }
        });
      },
    };
  }

  function lsOf() {
    try {
      const ls = globalThis.localStorage;
      if (!ls) return null;
      ls.getItem(PREFIX + 'probe');      // wirft bei gesperrtem Speicher
      return ls;
    } catch (e) { return null; }
  }

  /**
   * Speicher öffnen. opts.speicher erzwingt eine Umsetzung ('mem', 'ls', 'idb'); ohne Angabe idb → ls → mem.
   * @returns {Promise<object>} nie abgelehnt
   */
  function open(opts) {
    opts = opts || {};
    const want = opts.speicher;
    if (want === 'mem') return Promise.resolve(mem());
    const fallback = () => { const ls = lsOf(); return ls ? local(ls) : mem(); };
    let factory = null;
    try { factory = globalThis.indexedDB || null; } catch (e) { factory = null; }
    if (want === 'ls' || !factory) return Promise.resolve(fallback());
    const timeout = opts.timeout || 4000;
    return openDb(factory, timeout).then((db) => idb(factory, db, timeout), fallback);
  }

  PS.Speicher = { open, mem, local, STORES, PREFIX, DB };
})(globalThis.PS = globalThis.PS || {});
