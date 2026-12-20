// Puppenstube – HD-Sprites zur Laufzeit (plan/04 §5): PS.ArtData (Ablage der Bilddaten aus dem Bau), PS.Sprites
// (Index, Laden in zwei Phasen, draw, Spiegeln, 9-Teilung, Umfärben mit Cache, Rampen, Animationen), PS.RES.
// Spur H (HD-Grafik), Paket H1-B „Laufzeit“ (Zweig hd/laufzeit), Kern-Datei ohne DOM beim Laden.
//
// Bilder sind genau 2× so fein wie die Welt (PS.RES): ein Typ w×h hat ein Bild 2w×2h. Die Welt bleibt in
// logischen px; PS.Render.frame zeichnet mit setTransform(RES, …), draw rechnet nur in logischen px.
//
// PS.ArtData.add(packId, data): vom Bau erzeugt (tools/art.py) bzw. im Prüfstand aus art/*.json (fromAseprite).
//   data = { pages: [Bild-URI | Bild-Objekt], lazy: [0|1], f: { name: [seite, ax, ay, w, h, offX, offY, srcW, srcH,
//            pivotX, pivotY, dauer] }, tags: { tag: [frame, …] }, nine: { name: [x, y, w, h] }, grip: { name: [px, py] },
//            pivot: { name: 1 } (optional: Frame hat einen echten Anker-Slice) }
//   Ein Bild-Objekt ({ width, height }, auch { fake: true } unter Node) gilt sofort als geladen.
//   Packs, die registriert, aber nicht aktiv sind, tragen keine Frames bei (dann zeichnet ihr draw wie bisher).
//
// PS.Sprites (Namen nach plan/04 §2.3):
//   load(opts) → Promise          Phase 1: alle Seiten ohne lazy + Ortsbild von opts.loc; Phase 2 im Leerlauf
//   ready(phase = 1), has(name), drawable(name) (Seite dekodiert), frame(name), size(name), anim(tag, t)
//   draw(g, name, x, y, opts)     x, y logisch (Halbpixel), opts { flip, anchor, pal, alpha }; anchor:
//                                 'pivot' (Standard: Anker-Slice, sonst unten links), 'unten' (unten links),
//                                 'fuss' (Anker-Slice, sonst unten Mitte), 'mitte' (Anker-Slice, sonst Mitte),
//                                 'oben' (oben links), 'griff' (Slice griff)
//   part(g, name, sx, sy, sw, sh, dx, dy, dw, dh, pal)   Ausschnitt in Quell-px, Ziel logisch
//   nine(g, name, x, y, w, h)     9-Teilung (Slice mit center), logisch
//   recolor(group, map) → key     Umfärbe-Variante (Frame-Präfix, { '#vorlage': '#ziel' }), für opts.pal
//   ramp(base) (= tools/pixel makeRamp), rampFrom(base) (plan/04 §3.1), rampMap(from, to), stats(), invalidate(prefix),
//   identify(img, sx, sy, sw) (Zähl-Kontext, H1-D); draw/part/nine melden den Frame vorher über g.spriteNote (nur Zähl-Kontext)
(function (PS) {
  'use strict';
  const RES = 2;
  PS.RES = RES;

  const hasOwn = Object.prototype.hasOwnProperty;
  // Uhr: main.js meldet je Bild die Zeit (tick(ms)); der Kern liest keine Uhr selbst (statische Prüfung)
  let clockMs = 0;
  const now = () => clockMs;
  const isImg = (v) => !!v && typeof v === 'object' && typeof v.width === 'number' && typeof v.height === 'number';

  // ---------------------------------------------------------------------------
  // Farben und Rampen: gleich tools/pixel/lib.mjs makeRamp (ein Test vergleicht beide)
  const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  const h2 = (v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0');
  const norm = (c) => (typeof c === 'string' && /^#[0-9a-f]{6}/i.test(c) ? c.slice(0, 7).toLowerCase() : null);
  function mix(a, b, t) {
    const x = rgb(a), y = rgb(b);
    return '#' + h2(x[0] + (y[0] - x[0]) * t) + h2(x[1] + (y[1] - x[1]) * t) + h2(x[2] + (y[2] - x[2]) * t);
  }
  const rampCache = Object.create(null);
  /** 5-Ton-Rampe [dunkel … hell], Mitte = base; Schatten kühl-violett, Licht warm (tools/pixel makeRamp). */
  function ramp(base) {
    const b = norm(base);
    if (!b) return null;
    const hit = rampCache[b];
    if (hit) return hit.slice();
    const r = [mix(b, '#2e2440', 0.62), mix(b, '#4a3a78', 0.26), b, mix(b, '#fff2d0', 0.35), mix(b, '#fffaf2', 0.7)];
    rampCache[b] = r;
    return r.slice();
  }
  /** Rampe nach plan/04 §3.1 (tools/pixel rampFrom): Schatten zu #5a3f78 (0,45 / 0,22), Licht zu #fff4e0 (0,30 / 0,62). */
  function rampFrom(base) {
    const b = norm(base);
    if (!b) return null;
    return [mix(b, '#5a3f78', 0.45), mix(b, '#5a3f78', 0.22), b, mix(b, '#fff4e0', 0.3), mix(b, '#fff4e0', 0.62)];
  }
  /** Umfärbe-Tabelle von Rampe zu Rampe (gleich lange Listen oder Grundfarben): { '#von': '#nach' } */
  function rampMap(from, to, into) {
    const a = Array.isArray(from) ? from : ramp(from), b = Array.isArray(to) ? to : ramp(to);
    const out = into || {};
    if (!a || !b) return out;
    for (let i = 0; i < a.length && i < b.length; i++) {
      const k = norm(a[i]), v = norm(b[i]);
      if (k && v && k !== v) out[k] = v;
    }
    return out;
  }

  // ---------------------------------------------------------------------------
  // PS.ArtData: Ablage der Bilddaten (vom Bau eingefügt vor src/boot/*.js, im Prüfstand aus den JSON-Dateien)
  const entries = [];
  let artVersion = 0;

  /**
   * Aseprite-„Hash“-JSON (tools/pixel/sheet.mjs, Aseprite-Export) → kompakte Struktur für ArtData.add.
   * Slices: Name eines Frames (sheet.mjs) oder 'anchor' (gilt ab key.frame weiter) → Pivot; 'griff' → grip;
   * key.center → nine. Pivot und center zählen wie bei Aseprite ab bounds (meist 0,0 = Frame oben links).
   * @param {object} json  geparstes JSON
   * @param {{page?: string|object, lazy?: boolean}} [opts]  page: Bild (URI/Objekt), sonst { fake } in meta.size
   */
  function fromAseprite(json, opts) {
    opts = opts || {};
    const raw = (json && json.frames) || {};
    const names = Array.isArray(raw) ? raw.map((e) => e.filename) : Object.keys(raw);
    const list = Array.isArray(raw) ? raw : names.map((n) => raw[n]);
    const meta = (json && json.meta) || {};
    const size = meta.size || { w: 0, h: 0 };
    const n = names.length;
    const piv = new Array(n).fill(null), grip = {}, nine = {}, pivot = {};
    const index = Object.create(null);
    names.forEach((nm, i) => { index[nm] = i; });
    const tagged = Object.create(null);
    for (const t of meta.frameTags || []) if (t && t.name) tagged[t.name] = [t.from | 0, t.to | 0];
    // Regeln wie tools/art.py frame_meta: Ein Slice, der wie ein Frame oder Tag heißt, gilt nur dort (und geht vor);
    // sonst gilt der letzte Key ≤ Frame für alle folgenden Frames. Ein Pivot an item.* ist zugleich der Griff.
    const specific = new Set();
    for (const s of meta.slices || []) {
      if (!s || !Array.isArray(s.keys) || !s.keys.length) continue;
      const keys = s.keys.slice().sort((a, b) => a.frame - b.frame);
      let from = 0, to = n - 1, spec = false;
      if (hasOwn.call(index, s.name)) { from = to = index[s.name]; spec = true; }
      else if (tagged[s.name]) { from = tagged[s.name][0]; to = tagged[s.name][1]; spec = true; }
      for (let i = from; i <= to && i < n; i++) {
        let key = null;
        for (const k of keys) if ((k.frame | 0) <= i) key = k;
        if (!key && spec) key = keys[0];
        const b = key && key.bounds;
        if (!b || !(b.w > 0) || !(b.h > 0)) continue;
        const nm = names[i];
        if (key.center) nine[nm] = [b.x + key.center.x, b.y + key.center.y, key.center.w, key.center.h];
        if (!key.pivot) continue;
        const p = [b.x + key.pivot.x, b.y + key.pivot.y];
        if (s.name === 'griff') grip[nm] = p;
        else if (s.name === 'hit') continue;
        else if (spec || !specific.has(i)) {
          piv[i] = p; pivot[nm] = 1;
          if (spec) specific.add(i);
          if (nm.indexOf('item.') === 0 && (spec || !grip[nm])) { if (!grip[nm]) grip[nm] = p; }
        }
      }
    }
    const f = {};
    for (let i = 0; i < n; i++) {
      const e = list[i] || {}, fr = e.frame || { x: 0, y: 0, w: 0, h: 0 };
      const ss = e.spriteSourceSize || { x: 0, y: 0 }, src = e.sourceSize || { w: fr.w, h: fr.h };
      const p = piv[i] || [0, src.h];
      f[names[i]] = [0, fr.x, fr.y, fr.w, fr.h, ss.x | 0, ss.y | 0, src.w, src.h, p[0], p[1], e.duration || 100];
    }
    const tags = {};
    for (const t of meta.frameTags || []) {
      const out = [];
      const from = t.from | 0, to = t.to | 0;
      if (t.direction === 'reverse') for (let i = to; i >= from; i--) out.push(names[i]);
      else {
        for (let i = from; i <= to; i++) out.push(names[i]);
        if (t.direction === 'pingpong') for (let i = to - 1; i > from; i--) out.push(names[i]);
      }
      tags[t.name] = out;
    }
    const ort = n > 0 && names.every((nm) => nm.indexOf('ort.') === 0);
    const page = opts.page != null ? opts.page : { width: size.w, height: size.h, name: opts.name || meta.image || 'seite', fake: true };
    return { pages: [page], lazy: [opts.lazy != null ? (opts.lazy ? 1 : 0) : ort ? 1 : 0], f, tags, nine, grip, pivot };
  }

  PS.ArtData = {
    /** Bilddaten eines Packs (oder 'kern') ablegen; mehrere Aufrufe je Pack sind erlaubt (weitere Blätter). */
    add(packId, data) {
      if (!data || typeof data !== 'object' || !Array.isArray(data.pages) || !data.f) throw new Error('PS.ArtData.add(' + packId + '): pages und f fehlen');
      entries.push({ pack: String(packId), data });
      artVersion++;
      return data;
    },
    fromAseprite,
    /** abgelegte Einträge [{ pack, data }] (Kopie der Liste) */
    list: () => entries.slice(),
    /** alles (oder ein Pack) wieder entfernen (Tests) */
    clear(packId) {
      for (let i = entries.length - 1; i >= 0; i--) if (packId == null || entries[i].pack === packId) entries.splice(i, 1);
      artVersion++;
    },
    version: () => artVersion,
  };

  // ---------------------------------------------------------------------------
  // Index: Frames der aktiven Packs (später gewinnt bei gleichem Namen), Seiten mit Ladezustand
  // Seite: { img, src, lazy, state 0 neu | 1 lädt | 2 fertig | 3 Fehler, name, w, h, flip, read, readyAt, used }
  const pagesBySrc = new Map();          // Quelle (URI oder Objekt) → Seite (bleibt über Neuaufbau erhalten)
  let pages = [];
  let frames = Object.create(null), tags = Object.create(null);
  let idxVer = -1, idxPacks = null;
  const ident = new WeakMap();           // Bild → { page, flip, pal }
  let missing = Object.create(null), draws = 0, warned = Object.create(null);

  // Pack-Stand: nur „aktiviert ja/nein“ (billig, je Zugriff); wer Packs neu aktiviert, ruft reindex()
  function packSig() {
    const P = PS.Packs;
    return P && P.activated && P.activated() ? 'A' : '*';
  }
  function packOn(id) {
    const P = PS.Packs;
    if (!P || !P.def || !P.def(id)) return true;           // 'kern' und Unbekannte: immer
    if (!P.activated || !P.activated()) return true;
    return P.has(id);
  }

  function pageFor(src, lazy, name) {
    let pg = pagesBySrc.get(src);
    if (!pg) {
      pg = { img: null, src, lazy: !!lazy, state: 0, name, w: 0, h: 0, flip: null, read: null, readyAt: -Infinity, used: 0, promise: null };
      if (isImg(src)) setReady(pg, src, true);
      pagesBySrc.set(src, pg);
    }
    return pg;
  }

  function setReady(pg, img, instant) {
    pg.img = img;
    pg.w = img.width;
    pg.h = img.height;
    pg.state = 2;
    pg.readyAt = instant ? -Infinity : now();
    ident.set(img, { page: pg, flip: false, pal: null });
  }

  function ensure() {
    const sig = packSig();
    if (idxVer === artVersion && idxPacks === sig) return;
    idxVer = artVersion;
    idxPacks = sig;
    pages = [];
    frames = Object.create(null);
    tags = Object.create(null);
    for (const e of entries) {
      if (!packOn(e.pack)) continue;
      const d = e.data;
      const local = d.pages.map((src, i) => {
        const pg = pageFor(src, d.lazy && d.lazy[i], e.pack + '-' + i);
        pages.push(pg);
        return pg;
      });
      for (const name in d.f) {
        const t = d.f[name];
        const pg = local[t[0]];
        if (!pg) continue;
        frames[name] = {
          name, pack: e.pack, pg, ax: t[1], ay: t[2], w: t[3], h: t[4], ox: t[5], oy: t[6], sw: t[7], sh: t[8],
          px: t[9], py: t[10], dur: t[11] || 100,
          piv: d.pivot ? !!d.pivot[name] : !(t[9] === 0 && t[10] === t[8]),
          nine: d.nine && d.nine[name] || null, grip: d.grip && d.grip[name] || null,
        };
      }
      for (const tg in d.tags || {}) tags[tg] = d.tags[tg];
    }
    // Umfärbe-Varianten hängen am Index: neu aufbauen lassen
    variants.clear();
    vBytes = 0;
  }

  const lookup = (name) => { ensure(); return hasOwn.call(frames, name) ? frames[name] : null; };

  // ---------------------------------------------------------------------------
  // Laden in zwei Phasen
  let phase = 0, loading = null;
  const LRU_ORT = 4;
  const canDecode = () => typeof Image !== 'undefined';

  function decode(pg) {
    if (pg.state === 2) return Promise.resolve(pg);
    if (pg.state === 1 && pg.promise) return pg.promise;
    if (pg.state === 3) return Promise.resolve(pg);
    if (typeof pg.src !== 'string' || !canDecode()) { pg.state = 3; return Promise.resolve(pg); }
    pg.state = 1;
    const img = new Image();
    img.src = pg.src;
    const wait = img.decode ? img.decode() : new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
    pg.promise = wait
      .then(() => (typeof createImageBitmap === 'function' ? createImageBitmap(img).catch(() => img) : img))
      .then((bm) => { setReady(pg, bm, false); pg.promise = null; if (pg.lazy) trimOrt(pg); return pg; })
      .catch((err) => { pg.state = 3; pg.promise = null; warn('Bild', pg.name + ': ' + (err && err.message || err)); return pg; });
    return pg.promise;
  }

  // höchstens LRU_ORT Ortsbilder dekodiert (zuletzt benutzt bleibt), Bildobjekte aus ArtData nie verwerfen
  function trimOrt(keep) {
    const lazy = pages.filter((p) => p.lazy && p.state === 2 && typeof p.src === 'string');
    if (lazy.length <= LRU_ORT) return;
    lazy.sort((a, b) => a.used - b.used);
    for (let i = 0; i < lazy.length - LRU_ORT; i++) {
      const p = lazy[i];
      if (p === keep) continue;
      if (p.img && typeof p.img.close === 'function') p.img.close();
      p.img = null; p.flip = null; p.read = null; p.state = 0;
    }
  }

  function ortPage(loc) {
    if (!loc) return null;
    const fr = lookup('ort.' + loc);
    return fr ? fr.pg : null;
  }

  /**
   * Bilder laden. Phase 1 (Promise): Seiten ohne lazy und das Ortsbild von opts.loc; danach Phase 2 im Leerlauf
   * (Ortsbilder von opts.next, sonst zuhause). opts.onProgress(fertig, gesamt). Unter Node sofort fertig.
   */
  function load(opts) {
    opts = opts || {};
    ensure();
    const want = pages.filter((p) => !p.lazy);
    const cur = ortPage(opts.loc || (PS.view && PS.view.loc));
    if (cur && want.indexOf(cur) < 0) want.push(cur);
    const total = want.length;
    let done = 0;
    const tick = () => { if (opts.onProgress) try { opts.onProgress(done, total); } catch (e) { /* Ladebild */ } };
    tick();
    if (!total || want.every((p) => p.state >= 2)) { phase = Math.max(phase, 1); later(opts); return Promise.resolve(stats()); }
    loading = Promise.all(want.map((p) => decode(p).then(() => { done++; tick(); })))
      .then(() => { phase = Math.max(phase, 1); loading = null; later(opts); return stats(); });
    return loading;
  }

  // Phase 2: weitere Ortsbilder (Nachbarn bzw. zuhause), eines nach dem anderen, angestoßen je Bild (tick)
  const queue = [];
  let busy = false;
  function later(opts) {
    const add = (pg) => { if (pg && pg.state === 0 && queue.indexOf(pg) < 0) queue.push(pg); };
    for (const l of (opts && opts.next) || []) add(ortPage(l));
    add(ortPage(PS.Loc && PS.Loc.home));
    if (!queue.length || !canDecode()) { queue.length = 0; phase = 2; }
  }
  function pump() {
    if (busy || phase < 1) return;
    while (queue.length && queue[0].state !== 0) queue.shift();
    const pg = queue.shift();
    if (!pg) { if (phase < 2 && !loading) phase = 2; return; }
    busy = true;
    decode(pg).then(() => { busy = false; });
  }
  /** Je Bild aus main.js: Zeit in ms (requestAnimationFrame) für Einblenden; lädt in Phase 2 das nächste Bild. */
  function tick(ms) {
    if (typeof ms === 'number' && isFinite(ms)) clockMs = ms;
    pump();
  }

  /** Ist Phase 1 (bzw. 2) fertig? Ohne Bilddaten oder unter Node sofort. */
  function ready(ph) {
    ensure();
    const need = ph == null ? 1 : ph;
    if (phase >= need) return true;
    const open = pages.some((p) => (need >= 2 || !p.lazy) && (p.state === 0 || p.state === 1) && (typeof p.src !== 'string' || canDecode()));
    if (!open) phase = Math.max(phase, need);
    return !open;
  }

  // ---------------------------------------------------------------------------
  // Abfragen
  const has = (name) => !!lookup(name);
  /** Frame da und seine Seite dekodiert; sonst false (eine fehlende Seite wird nachgeladen) */
  function drawable(name) {
    const fr = lookup(name);
    if (!fr) return false;
    if (fr.pg.state === 2) return true;
    if (fr.pg.state === 0) decode(fr.pg);
    return false;
  }
  function frame(name) {
    const fr = lookup(name);
    if (!fr) return null;
    return { page: fr.pg.img, pageName: fr.pg.name, pack: fr.pack, ax: fr.ax, ay: fr.ay, w: fr.w, h: fr.h, ox: fr.ox, oy: fr.oy,
      sw: fr.sw, sh: fr.sh, px: fr.px, py: fr.py, dur: fr.dur, pivot: fr.piv, nine: fr.nine, grip: fr.grip, ready: fr.pg.state === 2 };
  }
  function size(name) {
    const fr = lookup(name);
    return fr ? { w: fr.sw, h: fr.sh } : null;
  }
  /** Frames eines Tags (Kopie) oder null */
  function tagFrames(tag) { ensure(); return hasOwn.call(tags, tag) ? tags[tag].slice() : null; }

  /** Frame eines frameTags zur Zeit t (Sekunden, Schleife über die Summe der Dauern); ohne Tag der Name selbst. */
  function anim(tag, t) {
    ensure();
    const list = hasOwn.call(tags, tag) ? tags[tag] : null;
    if (!list || !list.length) return tag;
    let total = 0;
    for (let i = 0; i < list.length; i++) { const fr = frames[list[i]]; total += fr ? fr.dur : 100; }
    let ms = ((t || 0) * 1000) % total;
    if (ms < 0) ms += total;
    for (let i = 0; i < list.length; i++) {
      const fr = frames[list[i]];
      ms -= fr ? fr.dur : 100;
      if (ms < 0) return list[i];
    }
    return list[list.length - 1];
  }

  function warn(kind, what) {
    const k = kind + ':' + what;
    if (warned[k]) return;
    warned[k] = true;
    const strict = PS.Packs && PS.Packs.strict && PS.Packs.strict();
    if ((strict || (PS.Debug && PS.Debug.smoke)) && typeof console !== 'undefined') console.warn('[PS] Sprite fehlt: ' + what);
  }
  function miss(name) {
    missing[name] = (missing[name] || 0) + 1;
    warn('fehlt', name);
  }

  // ---------------------------------------------------------------------------
  // Offscreen-Flächen (Spiegeln, Umfärben); Node: keine
  function surface(w, h) {
    if (typeof document !== 'undefined' && document.createElement) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      return c;
    }
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
    return null;
  }
  const fakeOf = (img, extra) => Object.assign({ width: img.width, height: img.height, fake: true, name: img.name }, extra);

  // gespiegelte Kopie einer ganzen Seite (einmalig je Seite bzw. Umfärbe-Seite)
  function flippedOf(img, pg, pal) {
    if (img.fake) {
      const f = fakeOf(img, { name: (img.name || pg.name) + '~flip', flip: true, base: img });
      const id = ident.get(img);
      ident.set(f, { page: pg, flip: true, pal: id ? id.pal : pal || null });
      return f;
    }
    const c = surface(img.width, img.height);
    const x = c && c.getContext('2d');
    if (!x) return null;
    x.setTransform(-1, 0, 0, 1, img.width, 0);
    x.drawImage(img, 0, 0);
    x.setTransform(1, 0, 0, 1, 0, 0);
    ident.set(c, { page: pg, flip: true, pal: pal || null });
    return c;
  }

  // ---------------------------------------------------------------------------
  // Umfärben: Variante = { key, group, map, frames: name → [x, y], img, flip, bytes, fake, id }
  // defs: key → { group, map }, bleibt länger als die Variante, damit eine verdrängte Variante neu entsteht. Begrenzt
  // (plan/07 §5) als LRU: recolor und jedes Zeichnen mit dem Schlüssel frischen auf; verdrängt wird nur ein Schlüssel
  // ohne lebende Variante (MAX_DEFS > MAX_VARIANTS). Ein so verdrängter Schlüssel zeichnet ungefärbt, bis recolor ihn
  // wieder anlegt.
  const defs = new Map();
  const variants = new Map();  // key → Variante, Reihenfolge = LRU
  let vBytes = 0;
  const MAX_VARIANTS = 160, MAX_BYTES = 24 * 1024 * 1024, MAX_DEFS = 400;
  function touchDef(key) {
    const d = defs.get(key);
    if (!d) return null;
    defs.delete(key);
    defs.set(key, d);
    return d;
  }
  function boundDefs() {
    if (defs.size <= MAX_DEFS) return;
    for (const k of Array.from(defs.keys())) {
      if (defs.size <= MAX_DEFS) break;
      if (!variants.has(k)) defs.delete(k);
    }
  }

  function hashStr(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }
  function normMap(map) {
    const out = {};
    for (const k of Object.keys(map || {}).sort()) {
      const a = norm(k), b = norm(map[k]);
      if (a && b && a !== b) out[a] = b;
    }
    return out;
  }

  /**
   * Umfärbe-Variante der Frames mit diesem Präfix (z. B. 'fig.kopf.k10', 'ort.wald') anlegen bzw. finden.
   * @returns {string} Schlüssel für draw(…, { pal }) ('<gruppe>|<hash>'); ohne Änderung null
   */
  function recolor(group, map) {
    const m = normMap(map);
    const keys = Object.keys(m);
    if (!keys.length) return null;
    const key = String(group) + '|' + hashStr(keys.map((k) => k + m[k]).join(''));
    if (!touchDef(key)) defs.set(key, { group: String(group), map: m });
    variant(key);
    boundDefs();
    return key;
  }

  function variant(key) {
    ensure();
    let v = variants.get(key);
    if (v) {
      if (v.pending) {
        // Seiten waren noch nicht dekodiert: neu bauen, sobald etwas dazugekommen ist
        vBytes -= v.bytes;
        v.frames = Object.create(null); v.bytes = 0; v.fake = false; v.img = null; v.flipFor = null; v.fakes = null;
        buildVariant(v);
        vBytes += v.bytes;
      }
      variants.delete(key);
      variants.set(key, v);
      touchDef(key);
      return v;
    }
    const d = touchDef(key);
    if (!d) return null;
    v = { key, group: d.group, map: d.map, frames: Object.create(null), img: null, flip: null, bytes: 0, fake: false, pending: false };
    buildVariant(v);
    variants.set(key, v);
    vBytes += v.bytes;
    while (variants.size > MAX_VARIANTS || (vBytes > MAX_BYTES && variants.size > 1)) {
      const old = variants.keys().next().value;
      if (old === key) break;
      vBytes -= variants.get(old).bytes;
      variants.delete(old);
    }
    return v;
  }

  function readable(pg) {
    if (pg.read) return pg.read;
    const c = surface(pg.w, pg.h);
    const x = c && c.getContext('2d', { willReadFrequently: true });
    if (!x) return null;
    x.drawImage(pg.img, 0, 0);
    pg.read = x;
    return x;
  }

  // Pixel der Gruppe umfärben und in eine eigene Fläche packen (Regal, Breite 512 … 2048). Liefert true, wenn fertig.
  function buildVariant(v) {
    const list = [];
    for (const name in frames) if (name.indexOf(v.group) === 0) list.push(frames[name]);
    v.pending = false;
    if (!list.length) return true;
    if (list.some((fr) => fr.pg.state !== 2)) {
      for (const fr of list) if (fr.pg.state === 0) decode(fr.pg);
      v.pending = list.some((fr) => fr.pg.state === 0 || fr.pg.state === 1);
    }
    const ok = list.filter((fr) => fr.pg.state === 2);
    if (!ok.length) return !v.pending;
    if (ok.some((fr) => fr.pg.img.fake) || !surface(1, 1)) {
      // Node: nur der Schlüssel; draw protokolliert name@schlüssel über ein Schein-Bild je Seite
      v.fake = true;
      for (const fr of ok) v.frames[fr.name] = [fr.ax, fr.ay, fr.pg];
      return !v.pending;
    }
    ok.sort((a, b) => b.h - a.h || b.w - a.w);
    const maxW = ok.reduce((m, fr) => Math.max(m, fr.w), 0);
    const W = Math.min(2048, Math.max(512, maxW));
    let x = 0, y = 0, shelf = 0;
    const pos = [];
    for (const fr of ok) {
      if (x > 0 && x + fr.w > W) { y += shelf + 1; x = 0; shelf = 0; }
      pos.push([x, y]);
      x += fr.w + 1;
      shelf = Math.max(shelf, fr.h);
    }
    const H = y + shelf;
    const cv = surface(W, Math.max(1, H));
    const cx = cv && cv.getContext('2d');
    if (!cx) return true;
    const table = new Map();
    for (const k in v.map) {
      const a = rgb(k), b = rgb(v.map[k]);
      table.set((a[0] << 16) | (a[1] << 8) | a[2], b);
    }
    ok.forEach((fr, i) => {
      const src = readable(fr.pg);
      if (!src || !fr.w || !fr.h) return;
      const data = src.getImageData(fr.ax, fr.ay, fr.w, fr.h);
      const px = data.data;
      for (let p = 0; p < px.length; p += 4) {
        if (!px[p + 3]) continue;
        const to = table.get((px[p] << 16) | (px[p + 1] << 8) | px[p + 2]);
        if (to) { px[p] = to[0]; px[p + 1] = to[1]; px[p + 2] = to[2]; }
      }
      cx.putImageData(data, pos[i][0], pos[i][1]);
      v.frames[fr.name] = [pos[i][0], pos[i][1], null];
    });
    v.img = cv;
    v.bytes = W * H * 4;
    ident.set(cv, { page: null, flip: false, pal: v.key, variant: v });
    return !v.pending;
  }

  /** Umfärbe-Varianten verwerfen (alle oder die, deren Gruppe mit prefix beginnt); entstehen bei Bedarf neu. */
  function invalidate(prefix) {
    for (const [k, v] of Array.from(variants)) {
      if (prefix == null || v.group.indexOf(prefix) === 0) { vBytes -= v.bytes; variants.delete(k); }
    }
  }

  // ---------------------------------------------------------------------------
  // Zeichnen
  const OPT0 = {};
  const half = (v) => Math.round(v * RES) / RES;

  // Quelle eines Frames: [Bild, ax, ay] (Umfärbe-Variante und Spiegelung eingerechnet), null = nicht zeichenbar
  const SRC = [null, 0, 0];
  function source(fr, pal, flip) {
    let img = fr.pg.img, ax = fr.ax, ay = fr.ay;
    let owner = fr.pg, palKey = null;
    if (pal) {
      const v = variant(pal);
      const at = v && v.frames[fr.name];
      if (at) {
        palKey = v.key;
        if (v.fake) {
          // Schein-Bild je (Seite, Schlüssel), damit der Zähl-Kontext name@schlüssel protokollieren kann
          const base = fr.pg.img;
          const cache = v.fakes || (v.fakes = new Map());
          img = cache.get(base);
          if (!img) {
            img = fakeOf(base, { name: (base.name || fr.pg.name) + '@' + v.key, pal: v.key, base });
            cache.set(base, img);
            ident.set(img, { page: fr.pg, flip: false, pal: v.key });
          }
        } else {
          img = v.img; ax = at[0]; ay = at[1]; owner = v;
        }
      }
    }
    if (flip) {
      let f = owner.flipFor && owner.flipFor.get(img);
      if (!f) {
        f = flippedOf(img, fr.pg, palKey);
        if (!f) return null;
        (owner.flipFor || (owner.flipFor = new Map())).set(img, f);
      }
      ax = img.width - ax - fr.w;
      img = f;
    }
    SRC[0] = img; SRC[1] = ax; SRC[2] = ay;
    return SRC;
  }

  /**
   * Frame zeichnen: genau ein drawImage (logische Zielgröße w/RES × h/RES, unter der Welt-Transformation RES).
   * (x, y) ist der Ankerpunkt (logisch, auf 0,5 gerundet). Fehlt der Frame, zeichnet draw nichts (stats().missing).
   * @returns {boolean} gezeichnet
   */
  function draw(g, name, x, y, o) {
    o = o || OPT0;
    const fr = lookup(name);
    if (!fr) { miss(name); return false; }
    const pg = fr.pg;
    if (pg.state !== 2) { if (pg.state === 0) decode(pg); return false; }
    pg.used = draws;
    const flip = !!o.flip;
    let px, py;
    switch (o.anchor) {
      case 'unten': px = 0; py = fr.sh; break;
      case 'oben': px = 0; py = 0; break;
      case 'fuss': px = fr.piv ? fr.px : fr.sw / 2; py = fr.piv ? fr.py : fr.sh; break;
      case 'mitte': px = fr.piv ? fr.px : fr.sw / 2; py = fr.piv ? fr.py : fr.sh / 2; break;
      case 'griff': px = fr.grip ? fr.grip[0] : fr.px; py = fr.grip ? fr.grip[1] : fr.py; break;
      default: px = fr.px; py = fr.py;
    }
    let ox = fr.ox;
    if (flip) {
      ox = fr.sw - fr.ox - fr.w;
      // mit Anker: um den Anker spiegeln; ohne (unten/oben links): im eigenen Rechteck bleiben
      if (o.anchor !== 'unten' && o.anchor !== 'oben' && (fr.piv || o.anchor === 'fuss' || o.anchor === 'mitte' || o.anchor === 'griff')) px = fr.sw - px;
    }
    const s = source(fr, o.pal, flip);
    if (!s) return false;
    const dx = half(x) - px / RES + ox / RES, dy = half(y) - py / RES + fr.oy / RES;
    const alpha = o.alpha;
    let a0 = 1;
    if (alpha != null && alpha < 1) { a0 = g.globalAlpha; g.globalAlpha = a0 * Math.max(0, alpha); }
    if (g.spriteNote) g.spriteNote(name, o.pal);        // nur der Zähl-Kontext (70-debug.js) hat das
    g.drawImage(s[0], s[1], s[2], fr.w, fr.h, dx, dy, fr.w / RES, fr.h / RES);
    if (alpha != null && alpha < 1) g.globalAlpha = a0;
    draws++;
    return true;
  }

  /**
   * Ausschnitt eines Frames: Quellrechteck in Sprite-px (relativ zur sourceSize-Ecke), Ziel logisch.
   * Getrimmte Ränder werden abgeschnitten (Ziel anteilig). @returns {boolean}
   */
  function part(g, name, sx, sy, sw, sh, dx, dy, dw, dh, pal, note) {
    const fr = lookup(name);
    if (!fr) { miss(name); return false; }
    if (fr.pg.state !== 2) { if (fr.pg.state === 0) decode(fr.pg); return false; }
    const x0 = Math.max(sx, fr.ox), y0 = Math.max(sy, fr.oy);
    const x1 = Math.min(sx + sw, fr.ox + fr.w), y1 = Math.min(sy + sh, fr.oy + fr.h);
    if (x1 <= x0 || y1 <= y0 || sw <= 0 || sh <= 0) return false;
    const kx = dw / sw, ky = dh / sh;
    const s = source(fr, pal, false);
    if (!s) return false;
    if (g.spriteNote) g.spriteNote(note || name, pal);
    g.drawImage(s[0], s[1] + x0 - fr.ox, s[2] + y0 - fr.oy, x1 - x0, y1 - y0,
      dx + (x0 - sx) * kx, dy + (y0 - sy) * ky, (x1 - x0) * kx, (y1 - y0) * ky);
    draws++;
    return true;
  }

  /** 9-Teilung (Slice mit center) auf die Fläche x, y, w, h (logisch); ohne center gestreckt. @returns {boolean} */
  function nine(g, name, x, y, w, h, pal) {
    const fr = lookup(name);
    if (!fr) { miss(name); return false; }
    x = half(x); y = half(y); w = half(w); h = half(h);
    const c = fr.nine;
    if (!c) return part(g, name, 0, 0, fr.sw, fr.sh, x, y, w, h, pal);
    const L = c[0], T = c[1], Rr = fr.sw - c[0] - c[2], B = fr.sh - c[1] - c[3];
    const l = L / RES, t = T / RES, r = Rr / RES, b = B / RES;
    const mw = Math.max(0, w - l - r), mh = Math.max(0, h - t - b);
    const SX = [0, L, L + c[2]], SW = [L, c[2], Rr], DX = [x, x + l, x + l + mw], DW = [l, mw, r];
    const SY = [0, T, T + c[3]], SH = [T, c[3], B], DY = [y, y + t, y + t + mh], DH = [t, mh, b];
    let any = false;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
      if (SW[i] > 0 && SH[j] > 0 && DW[i] > 0 && DH[j] > 0) any = part(g, name, SX[i], SY[j], SW[i], SH[j], DX[i], DY[j], DW[i], DH[j], pal, name + '#' + (j * 3 + i)) || any;
    }
    return any;
  }

  /** Für den Zähl-Kontext (70-debug.js): Bild + Quell-Ecke → { name, pal, flip } oder null. */
  function identify(img, sx, sy, sw) {
    const id = img && ident.get(img);
    if (!id) return null;
    if (id.variant) {
      for (const name in id.variant.frames) {
        const at = id.variant.frames[name];
        const fr = frames[name];
        if (fr && at[1] === sy && (at[0] === sx || (id.flip && img.width - at[0] - fr.w === sx))) return { name, pal: id.pal, flip: id.flip };
      }
      return null;
    }
    for (const name in frames) {
      const fr = frames[name];
      if (fr.pg !== id.page || fr.ay !== sy) continue;
      const ax = id.flip ? img.width - fr.ax - fr.w : fr.ax;
      if (ax === sx && (sw == null || sw <= fr.w)) return { name, pal: id.pal, flip: id.flip };
    }
    return null;
  }

  function stats() {
    ensure();
    let decoded = 0, bytes = 0;
    for (const p of pages) if (p.state === 2) { decoded++; bytes += p.w * p.h * 4; }
    return {
      pages: pages.length, decoded, bytes, frames: Object.keys(frames).length, phase,
      recolor: variants.size, recolorBytes: vBytes, recolorDefs: defs.size, draws, missing: Object.assign({}, missing),
    };
  }

  /** Zähler zurücksetzen (draws, missing); Tests und Smoke */
  function resetStats() { draws = 0; missing = Object.create(null); warned = Object.create(null); }

  PS.Sprites = {
    RES, load, tick, now, ready, has, drawable, frame, size, tag: tagFrames, anim, draw, part, nine, recolor, ramp, rampFrom, rampMap,
    stats, resetStats, invalidate, identify, miss,
    /** Seite eines Frames sofort laden (Reise: Zielbild vorziehen) → Promise */
    request(name) { const fr = lookup(name); return fr ? decode(fr.pg) : Promise.resolve(null); },
    /** Seit wann (Uhr aus tick) ist die Seite des Frames fertig? -Infinity = von Anfang an; null = nicht fertig */
    readySince(name) { const fr = lookup(name); return fr && fr.pg.state === 2 ? fr.pg.readyAt : null; },
    /** Index neu aufbauen (nach erneutem PS.Packs.activate mit anderer Auswahl) */
    reindex() { idxVer = -1; ensure(); },
    /** alle Frame-Namen mit diesem Anfang (Vertragstests, Kontaktbogen) */
    names(prefix) { ensure(); return Object.keys(frames).filter((n) => !prefix || n.indexOf(prefix) === 0).sort(); },
  };
})(globalThis.PS = globalThis.PS || {});
