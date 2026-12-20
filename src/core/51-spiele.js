// Puppenstube – mehrere Spiele und sichere Spielstände (plan/05 §4). Spur B (Spielstand; plan/05 Spur S1).
// PS.Spiele verwaltet die Spiele im Gerätespeicher (PS.Speicher): Metadaten (Store spiele), Stände (Store staende,
// Schlüssel <id>/<gen>, Wert { t, tag, bild, text }), Index (Store info: aktives Spiel, letzte Datei-Sicherung).
// Das Spielstand-Format selbst (PS.Save.serialize/apply, v2) ändert sich nicht; text ist dessen JSON.
// Generationen je Spiel (§4.2): jetzt (jeder Autosave), ring.0..2 (≥ 10 min auseinander, der älteste wird ersetzt),
//   tag.<JJJJ-MM-TT> (letzter Stand eines früheren Tages, die letzten 5), vor-wiederherstellen, vor-notfall,
//   vor-ersetzen (je einer). kaputt.<t> hebt unbrauchbare Rohstände auf (höchstens 3), ohne Generation zu sein.
// Schreiben (§4.3): serialisieren → prüfen (JSON.parse + usable) → eine Transaktion (Stand + Meta). Alles, was
//   den Speicher anfasst, läuft hintereinander (Warteschlange); ein wartendes store desselben Spiels wird ersetzt.
// Zuordnung: Jedes S, das load/create/restore liefert, gehört fest zu seinem Spiel. Ein S, das PS.Spiele nicht kennt
// (alte Aufrufer: Neues Spiel / Laden in 61-eltern), landet im aktiven Spiel; dessen bisheriger Stand bleibt dann als
// Generation vor-ersetzen. Ein durch restore ersetztes S speichert nicht mehr.
// hd-3 (QA): Meta.farbe (0–5, Farbband der Karte), weitere neue Spiele mit anderer Startfamilie; ein zweiter Tab wartet
// auf die Sperre und speichert, sobald der erste zu ist; Spiele einer Sitzung auf dem localStorage-Rückfall holt der
// nächste Start mit IndexedDB herüber (fromLs); health() meldet, wenn Speichern scheitert.
(function (PS) {
  'use strict';
  const DB = PS.Speicher.DB;
  const LEGACY = DB + '.spielstand.v1', MIGRIERT = DB + '.migriert.v1', NOTFALL = DB + '.notfall.v1';
  const MIN = 60000, TAG_MS = 24 * 60 * MIN;
  const RING = ['ring.0', 'ring.1', 'ring.2'], RING_MS = 10 * MIN, TAGE = 5, KAPUTT = 3, PAPIERKORB_MS = 30 * TAG_MS;
  const RUHE_MS = 30000, NAME_MAX = 40, BILD_MAX = 300000, FIGUREN = 6, FARBEN = 6;
  const SAMMLUNG = 'puppenstube-sammlung';

  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const usable = PS.Save.usable;
  const parse = (t) => { try { return JSON.parse(t); } catch (e) { return null; } };
  const warn = (m) => { if (typeof console !== 'undefined') console.warn('[PS] Spiele: ' + m); };
  const limit = () => (PS.LIMITS && PS.LIMITS.spiele) || 6;
  const pad = (n) => (n < 10 ? '0' : '') + n;
  const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const bildOk = (b) => typeof b === 'string' && b.indexOf('data:image/') === 0 && b.length <= BILD_MAX;
  const cleanName = (n) => (typeof n === 'string' ? n.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX) : '');
  // Vergleich ohne den Zeitstempel: hat sich seit dem letzten Schreiben etwas geändert?
  const sigOf = (text) => text.replace(/"gespeichert":"[^"]*"/, '');

  let db = null, kind = null, live = false, readyP = null, now = () => Date.now();
  const metas = new Map();          // id → Meta (intern: gens, geloescht, kaputt)
  let info = { aktiv: null, export: null, migriert: false };
  let owner = new WeakMap(), retired = new WeakSet();
  const drafts = new WeakSet();     // „Familie gründen“ (plan/06 §3): Entwurf, wird erst beim Einzug ein Spiel
  // laufendes Gründen (QA start-1): nur eins zugleich; es hält einen Platz frei (canCreate), damit Kopieren, Datei laden
  // oder Zurückholen im Elternmenü dem Einzug nicht den letzten Platz wegnehmen
  let gruendung = null;
  const last = new Map();           // id → { sig, t, S }: zuletzt geschrieben bzw. geladen
  const blocked = new Set();        // Spiele, die ein anderer Tab hält (navigator.locks)
  let lockRelease = null, lockId = null;
  const failed = new Map();       // id (oder S vor dem Anlegen) → seit wann Speichern scheitert

  function lsOf() {
    if (kind === 'mem') return null;
    try { return globalThis.localStorage || null; } catch (e) { return null; }
  }
  function nav() { try { return globalThis.navigator || null; } catch (e) { return null; } }

  // ---------------------------------------------------------------------------
  // Warteschlange: ein Vorgang nach dem anderen, keiner überholt
  let chain = Promise.resolve();
  function serial(fn) {
    const p = chain.then(fn);
    chain = p.catch(() => {});
    return p;
  }

  // ---------------------------------------------------------------------------
  // Metadaten
  function pub(m) {
    const o = { id: m.id, name: m.name, bild: m.bild || null, erstellt: m.erstellt, gespielt: m.gespielt, tag: m.tag,
      figuren: m.figuren.map((f) => ({ id: f.id, stage: f.stage, look: Object.assign({}, f.look) })), anzahl: m.anzahl, groesse: m.groesse,
      farbe: m.farbe };
    if (m.geloescht) o.geloescht = m.geloescht;
    if (!order(m).length) o.unbrauchbar = true;   // keine brauchbare Generation mehr (Rohstände unter kaputt.<t>)
    return o;
  }
  // Was ein Kopf braucht (Haut, Haare, Bart, Wangen …), ohne Kleidung
  function headLook(look) {
    const out = {};
    if (isObj(look)) for (const k of Object.keys(look)) if (k !== 'outfit' && k !== '__proto__') out[k] = look[k];
    return JSON.parse(JSON.stringify(out));
  }
  function summary(data, text) {
    let d = data;
    if (d.v === 1 && PS.Save && PS.Save.migrate1to2) { try { d = PS.Save.migrate1to2(d); } catch (e) { d = data; } }
    const all = Array.isArray(d.chars) ? d.chars.filter((c) => isObj(c) && typeof c.id === 'string') : [];
    // die Familie im Haus (ohne Oma und Opa mit eigenem Zuhause, ohne Kita-Kinder und Gäste mit home null);
    // wohnt niemand mehr dort, alle
    const home = (PS.Loc && PS.Loc.home) || 'zuhause', fam = all.filter((c) => c.home === undefined || c.home === home);
    const chars = fam.length ? fam : all;
    const z = isObj(d.zeit) ? d.zeit : {};
    return {
      tag: isNum(z.day) ? Math.max(0, Math.floor(z.day)) : 0,
      anzahl: chars.length, groesse: text.length,
      figuren: chars.slice(0, FIGUREN).map((c) => ({ id: c.id, stage: typeof c.stage === 'string' ? c.stage : null, look: headLook(c.look) })),
    };
  }
  function nameOf(data) {
    const fam = data && isObj(data.ext) && isObj(data.ext['familien-editor']) ? data.ext['familien-editor'] : null;
    const n = fam && cleanName(fam.name || fam.familie || fam.familienname);
    return n || '';
  }
  const alive = () => Array.from(metas.values()).filter((m) => !m.geloescht);
  // Name, den noch kein Spiel trägt („Unser Zuhause (2)“), damit geladene Spiele unterscheidbar bleiben
  function freeName(n) {
    const taken = new Set(alive().map((m) => m.name));
    for (let i = 2, c = n; ; c = cleanName(n.slice(0, NAME_MAX - 5) + ' (' + i++ + ')')) if (!taken.has(c)) return c;
  }
  function defaultName() {
    const taken = new Set(alive().map((m) => m.name));
    if (!taken.size) return 'Unser Zuhause';
    for (let i = 2; ; i++) if (!taken.has('Zuhause ' + i)) return 'Zuhause ' + i;
  }
  // kleinste Farbe, die kein anderes Spiel trägt (mehr als 6 Spiele: reihum)
  function freeColor(used) {
    used = used || new Set(alive().map((m) => m.farbe));
    for (let i = 0; i < FARBEN; i++) if (!used.has(i)) return i;
    return used.size % FARBEN;
  }
  // jede Farbe höchstens einmal, ältere Spiele behalten ihre (gespeichert mit der nächsten Meta)
  function fixColors() {
    const used = new Set();
    for (const m of alive().sort((a, b) => a.erstellt - b.erstellt)) {
      if (!isNum(m.farbe) || used.has(m.farbe)) m.farbe = freeColor(used);
      used.add(m.farbe);
    }
  }
  function newId() {
    let id;
    do id = 's' + now().toString(36) + Math.floor(Math.random() * 1679616).toString(36); while (metas.has(id));
    return id;
  }
  function validMeta(m, id) {
    if (!isObj(m) || m.id !== id) return null;
    m.name = cleanName(m.name) || 'Unser Zuhause';
    m.gens = isObj(m.gens) ? m.gens : {};
    m.figuren = Array.isArray(m.figuren) ? m.figuren.filter(isObj) : [];
    m.kaputt = Array.isArray(m.kaputt) ? m.kaputt.filter(isNum) : [];
    if (!bildOk(m.bild)) m.bild = null;
    for (const k of ['erstellt', 'gespielt', 'tag', 'anzahl', 'groesse']) if (!isNum(m[k])) m[k] = 0;
    return m;
  }
  function changed() {
    if (PS.emit) PS.emit('spieleChanged', { list: list() });
  }

  const put = (store, key, value) => ({ op: 'put', store, key, value });
  const del = (store, key) => ({ op: 'del', store, key });
  const genInfo = (rec) => ({ t: rec.t, tag: rec.tag, datum: dayKey(rec.t) });
  const writeInfo = () => db.put('info', 'info', info);

  // ---------------------------------------------------------------------------
  // Schreiben (innerhalb der Warteschlange)
  /** Neues Spiel aus geprüftem Text anlegen; o: { id, t, farbe, activate }. @returns {Promise<string>} id */
  async function createRaw(text, data, name, bild, o) {
    o = o || {};
    const id = o.id && !metas.has(o.id) ? o.id : newId(), t = o.t || now();
    const sum = summary(data, text);
    const rec = { t, tag: sum.tag, bild: bildOk(bild) ? bild : null, text };
    const farbe = isNum(o.farbe) && !alive().some((x) => x.farbe === o.farbe) ? o.farbe : freeColor();
    const m = Object.assign({ id, name: cleanName(name) || defaultName(), bild: rec.bild, erstellt: now(), gespielt: t,
      gens: { jetzt: genInfo(rec) }, kaputt: [], farbe }, sum);
    const ops = [put('staende', id + '/jetzt', rec), put('spiele', id, m)];
    const next = o.activate ? Object.assign({}, info, { aktiv: id }) : null;
    if (next) ops.push(put('info', 'info', next));
    await db.tx(ops);
    metas.set(id, m);
    if (next) info = next;
    last.set(id, { sig: sigOf(text), t, S: null });
    return id;
  }

  async function setActive(id) {
    if (info.aktiv === id) return;
    const next = Object.assign({}, info, { aktiv: id });
    await db.put('info', 'info', next);
    info = next;
  }

  // Stand schreiben: jetzt, Ring, Tag; bei vollem Speicher wenigstens jetzt
  async function commit(id, p) {
    const m = metas.get(id);
    if (!m) return false;
    const rec = { t: p.t, tag: p.sum.tag, bild: p.bild || m.bild || null, text: p.text };
    const gens = Object.assign({}, m.gens), ops = [];
    const keep = async (gen, from) => {
      const old = await db.get('staende', id + '/' + from);
      if (!old) return;
      ops.push(put('staende', id + '/' + gen, old));
      gens[gen] = genInfo(old);
    };
    if (p.ersetzen && gens.jetzt) await keep('vor-ersetzen', 'jetzt');
    // Tag-Generation: der letzte Stand eines früheren Tages
    const j = gens.jetzt, today = dayKey(p.t);
    if (j && j.datum && j.datum !== today && !gens['tag.' + j.datum]) await keep('tag.' + j.datum, 'jetzt');
    const tage = Object.keys(gens).filter((g) => g.indexOf('tag.') === 0).sort().reverse();
    for (const g of tage.slice(TAGE)) { ops.push(del('staende', id + '/' + g)); delete gens[g]; }
    // Ring: höchstens alle 10 Minuten, der älteste Platz wird ersetzt; Stände aus der Zukunft (Uhr war vorgestellt)
    // halten den Ring nicht an und werden zuerst ersetzt
    const used = RING.filter((g) => gens[g]), past = used.filter((g) => gens[g].t <= p.t);
    const newest = past.reduce((a, g) => Math.max(a, gens[g].t), -Infinity);
    if (p.t - newest >= RING_MS) {
      const slot = RING.find((g) => !gens[g]) || used.find((g) => gens[g].t > p.t) ||
        past.reduce((a, g) => (gens[g].t < gens[a].t ? g : a), past[0]);
      ops.push(put('staende', id + '/' + slot, rec));
      gens[slot] = genInfo(rec);
    }
    ops.push(put('staende', id + '/jetzt', rec));
    gens.jetzt = genInfo(rec);
    const meta = Object.assign({}, m, p.sum, { gespielt: p.t, gens, bild: rec.bild });
    ops.push(put('spiele', id, meta));
    try {
      await db.tx(ops);
    } catch (e) {
      // Speicher voll: nur jetzt und Meta (ohne neue Generationen); reicht das nicht, Ring und Tage dieses Spiels opfern
      const g1 = Object.assign({}, m.gens, { jetzt: genInfo(rec) }), g2 = Object.assign({}, g1), drop = [];
      // Beim Ersetzen ist der vorherige Stand keine optionale Generation: ohne Sicherung nicht überschreiben.
      const backup = ops.filter((o) => o.key === id + '/vor-ersetzen');
      if (backup.length) g1['vor-ersetzen'] = g2['vor-ersetzen'] = gens['vor-ersetzen'];
      for (const k of Object.keys(g2)) if (/^(ring|tag)\./.test(k)) { drop.push(del('staende', id + '/' + k)); delete g2[k]; }
      for (const [d, gs] of [[[], g1], [drop, g2]]) {
        const small = Object.assign({}, m, p.sum, { gespielt: p.t, bild: rec.bild, gens: gs });
        try { await db.tx(d.concat(backup, [put('staende', id + '/jetzt', rec), put('spiele', id, small)])); } catch (e2) {
          warn('Speichern nicht möglich (' + ((e2 && e2.message) || e2) + ')');
          continue;
        }
        metas.set(id, small);
        return true;
      }
      return false;
    }
    metas.set(id, meta);
    return true;
  }

  // Rohstand aufheben (kaputt.<t>, höchstens 3) und die Generation entfernen
  async function stashBroken(id, gen, rec) {
    const m = metas.get(id);
    if (!m) return;
    let t = now();
    while (m.kaputt.indexOf(t) >= 0) t++;
    const kaputt = m.kaputt.concat([t]).sort((a, b) => a - b);
    const ops = [put('staende', id + '/kaputt.' + t, rec), del('staende', id + '/' + gen)];
    while (kaputt.length > KAPUTT) ops.push(del('staende', id + '/kaputt.' + kaputt.shift()));
    const gens = Object.assign({}, m.gens);
    delete gens[gen];
    const meta = Object.assign({}, m, { gens, kaputt });
    ops.push(put('spiele', id, meta));
    try { await db.tx(ops); metas.set(id, meta); } catch (e) { warn('Kaputten Stand nicht aufgehoben'); }
  }

  // Generationen in Lade-Reihenfolge: jetzt, dann die übrigen nach Zeit (neueste zuerst)
  function order(m) {
    const rest = Object.keys(m.gens).filter((g) => g !== 'jetzt' && isObj(m.gens[g]))
      .sort((a, b) => (m.gens[b].t || 0) - (m.gens[a].t || 0));
    return (m.gens.jetzt ? ['jetzt'] : []).concat(rest);
  }

  /** Neueste brauchbare Generation: { gen, rec, data } oder null (ohne apply) */
  async function newestText(id) {
    const m = metas.get(id);
    if (!m) return null;
    for (const gen of order(m)) {
      const rec = await db.get('staende', id + '/' + gen);
      const data = rec && typeof rec.text === 'string' ? parse(rec.text) : null;
      if (usable(data)) return { gen, rec, data };
    }
    return null;
  }

  function take(S, id) {
    owner.set(S, id);
    const l = last.get(id);
    if (l && l.S && l.S !== S) retired.add(l.S);
    last.set(id, { sig: l ? l.sig : null, t: l ? l.t : 0, S });
  }

  async function loadRaw(id) {
    const m = metas.get(id);
    // schon früher als ganz kaputt erkannt (keine Generation mehr): kein weiteres Ersatzspiel, null
    if (!m || !order(m).length) return null;
    for (const gen of order(m)) {
      const rec = await db.get('staende', id + '/' + gen);
      if (!rec) continue;
      const data = typeof rec.text === 'string' ? parse(rec.text) : null;
      let S = null;
      if (usable(data)) { try { S = PS.Save.apply(data); } catch (e) { warn('Laden von ' + gen + ' fehlgeschlagen (' + e.message + ')'); } }
      if (S) {
        await setActive(id);
        take(S, id);
        lock(id);
        return S;
      }
      await stashBroken(id, gen, rec);
    }
    // Nichts Brauchbares: ein neues, zusätzliches Spiel; das kaputte bleibt stehen
    warn('Kein brauchbarer Stand in ' + id + ', neues Spiel daneben');
    const v = freeColor(), S = PS.Sim.newState({ familie: v });
    const data = PS.Save.serialize(S);
    const nid = await createRaw(JSON.stringify(data), data, freeName(cleanName(m.name.slice(0, NAME_MAX - 6) + ' (neu)')), null, { farbe: v, activate: true });
    take(S, nid);
    lock(nid);
    return S;
  }

  // Mehrere Tabs (§4.3): Sperre je Spiel; ohne Sperre speichert dieser Tab das Spiel nicht. Hält ein anderer Tab sie,
  // wartet eine zweite Anfrage, bis er zu ist; dann speichert dieser Tab sofort (unblock).
  function lock(id) {
    if (lockId === id) return;
    if (lockRelease) { lockRelease(); lockRelease = null; }
    lockId = id;
    const n = nav(), L = n && n.locks;
    if (!L || typeof L.request !== 'function' || kind === 'mem') return;
    const ask = (wait) => {
      try {
        L.request(DB + '-spiel-' + id, wait ? {} : { ifAvailable: true }, (lk) => {
          if (!lk) { blocked.add(id); ask(true); return null; }
          if (lockId !== id) return null;
          if (blocked.delete(id)) serial(() => unblock(id)).catch(() => {});
          return new Promise((r) => { lockRelease = r; });
        }).catch(() => {});
      } catch (e) { /* ohne Sperre */ }
    };
    ask(false);
  }
  // Der andere Tab ist zu: Was dieser zeigt, wird gespeichert (das sieht das Kind); der Stand des anderen bleibt als
  // Generation vor-ersetzen. Die Meta hat der andere Tab geändert, darum neu lesen.
  async function unblock(id) {
    const m = validMeta(await db.get('spiele', id), id), S = PS.state;
    if (!m) return;
    m.farbe = (metas.get(id) || m).farbe;
    metas.set(id, m);
    if (S && owner.get(S) === id) store(S, { sofort: true, ersetzen: true });
  }

  // ---------------------------------------------------------------------------
  // Start
  async function loadIndex() {
    const i = await db.get('info', 'info');
    if (isObj(i)) info = { aktiv: typeof i.aktiv === 'string' ? i.aktiv : null, export: isNum(i.export) ? i.export : null, migriert: !!i.migriert };
    for (const id of await db.keys('spiele')) {
      const m = validMeta(await db.get('spiele', id), id);
      if (m) metas.set(id, m);
    }
    const a = metas.get(info.aktiv);
    if (!a || a.geloescht) info.aktiv = null;
  }

  async function migrate() {
    const ls = lsOf();
    if (!ls || metas.size || info.migriert) return;
    let raw = null;
    try { if (ls.getItem(MIGRIERT)) return; raw = ls.getItem(LEGACY); } catch (e) { return; }
    if (!raw) return;
    const data = parse(raw);
    if (usable(data)) {
      const id = await createRaw(raw, data, nameOf(data) || 'Unser Zuhause', null);
      info.aktiv = id;
    }
    info.migriert = true;
    await writeInfo();
    try { ls.setItem(MIGRIERT, new Date(now()).toISOString()); } catch (e) { /* info.migriert reicht */ }
  }

  // Neueren Stand rec (Notfallkopie, localStorage-Rückfall) in Spiel m übernehmen, der bisherige bleibt als vor-notfall.
  // Gleicher Inhalt: nichts. Gleich alt oder älter nur, wenn jetzt unbrauchbar ist (§4.3: auf den letzten guten).
  // @returns {Promise<boolean>} übernommen
  async function takeNewer(m, rec) {
    const old = m.gens.jetzt ? await db.get('staende', m.id + '/jetzt') : null, data = parse(rec.text);
    if (!usable(data)) return false;
    if (old && typeof old.text === 'string' && (sigOf(old.text) === sigOf(rec.text) || (old.t >= rec.t && usable(parse(old.text))))) return false;
    const ops = [put('staende', m.id + '/jetzt', rec)], gens = Object.assign({}, m.gens, { jetzt: genInfo(rec) });
    if (old) { ops.push(put('staende', m.id + '/vor-notfall', old)); gens['vor-notfall'] = genInfo(old); }
    const meta = Object.assign({}, m, summary(data, rec.text), { gens, gespielt: Math.max(m.gespielt, rec.t), bild: rec.bild || m.bild });
    ops.push(put('spiele', m.id, meta));
    await db.tx(ops);
    metas.set(m.id, meta);
    return true;
  }
  // Spiel b aktiv machen, wenn es zuletzt gespielt wurde
  async function newerActive(b) {
    const a = metas.get(info.aktiv);
    if (b && !b.geloescht && (!a || b.gespielt > a.gespielt)) await setActive(b.id);
  }

  async function takeNotfall() {
    const ls = lsOf();
    let n = null;
    try { n = ls ? parse(ls.getItem(NOTFALL)) : null; } catch (e) { n = null; }
    if (!isObj(n) || !isNum(n.t) || !usable(n.stand) || typeof n.spielId !== 'string') return;
    const text = JSON.stringify(n.stand), m = metas.get(n.spielId);
    // Spiel unbekannt (z. B. Sitzung auf dem localStorage-Rückfall): unter seiner id retten, nie verwerfen, auch über
    // die Grenze von 6 (die Eltern sehen es); kommt die IndexedDB wieder, führt fromLs es mit dem Original zusammen
    const neu = m ? await takeNewer(m, { t: n.t, tag: summary(n.stand, text).tag, bild: m.bild, text })
      : await createRaw(text, n.stand, freeName(cleanName((nameOf(n.stand) || 'Spiel') + ' (gerettet)')), null, { id: n.spielId, t: n.t });
    if (neu) await newerActive(metas.get(n.spielId));
  }

  // Spiele einer Sitzung auf dem localStorage-Rückfall in die IndexedDB holen und dort löschen: neue Spiele mit allen
  // Ständen, ein schon bekanntes nur mit seinem neueren Stand (wie die Notfallkopie)
  async function fromLs() {
    const ls = lsOf();
    if (kind !== 'idb' || !ls) return;
    const L = PS.Speicher.local(ls), get = (s, k) => L.get(s, k).catch(() => null), keys = await L.keys('staende');
    for (const id of await L.keys('spiele')) {
      const m = validMeta(await get('spiele', id), id), own = keys.filter((k) => k.indexOf(id + '/') === 0);
      try {
        const known = metas.get(id), rec = await get('staende', id + '/jetzt');
        if (known && rec) await takeNewer(known, rec);
        else if (m && !known) {
          const ops = [put('spiele', id, m)];
          for (const k of own) { const v = await get('staende', k); if (v) ops.push(put('staende', k, v)); }
          await db.tx(ops);
          metas.set(id, m);
        }
        await L.tx([del('spiele', id)].concat(own.map((k) => del('staende', k))));
      } catch (e) { warn('Spiel ' + id + ' aus localStorage nicht übernommen'); }
    }
    const li = await get('info', 'info');
    if (!isObj(li)) return;
    if (isNum(li.export) && li.export > (info.export || 0)) info.export = li.export;
    await newerActive(metas.get(li.aktiv));
    await writeInfo();
    await L.del('info', 'info');
  }

  async function purgeRaw(id) {
    const ops = [del('spiele', id)];
    for (const k of await db.keys('staende')) if (k.indexOf(id + '/') === 0) ops.push(del('staende', k));
    await db.tx(ops);
    metas.delete(id);
    last.delete(id);
    failed.delete(id);
    replacePending.delete(id);
    const ls = lsOf();
    try { const n = ls && parse(ls.getItem(NOTFALL)); if (n && n.spielId === id) ls.removeItem(NOTFALL); } catch (e) { /* egal */ }
  }

  async function purgeOld() {
    for (const m of Array.from(metas.values())) if (m.geloescht && now() - m.geloescht > PAPIERKORB_MS) await purgeRaw(m.id);
  }

  /** Dauerhaften Speicher anfordern (beim Start und nach der ersten Berührung). @returns {Promise<boolean|null>} */
  function persist() {
    const n = nav(), st = n && n.storage;
    if (kind === 'mem' || !st || typeof st.persist !== 'function') return Promise.resolve(null);
    try { return Promise.resolve(st.persist()).then((v) => !!v, () => null); } catch (e) { return Promise.resolve(null); }
  }

  /**
   * Speicher öffnen, migrieren, Notfallkopie übernehmen, Papierkorb räumen, persist(). Einmalig.
   * opts: { speicher: 'mem'|'ls'|'idb', now: () => ms, timeout } (Tests, #smoke).
   */
  function ready(opts) {
    if (readyP) return readyP;
    opts = opts || {};
    if (typeof opts.now === 'function') now = opts.now;
    // Speicher öffnen und einlesen; scheitert IndexedDB dabei, localStorage, sonst Arbeitsspeicher
    const start = async (speicher) => {
      db = await PS.Speicher.open({ speicher, timeout: opts.timeout });
      kind = db.kind;
      metas.clear();
      info = { aktiv: null, export: null, migriert: false };
      try {
        await loadIndex();
        if (kind !== 'mem') {
          await fromLs().catch((e) => warn('localStorage-Spiele nicht übernommen (' + ((e && e.message) || e) + ')'));
          await migrate();
          await takeNotfall();
        }
        fixColors();
        await purgeOld();
      } catch (e) {
        warn('Speicher ' + kind + ' unbrauchbar (' + ((e && e.message) || e) + ')');
        if (kind === 'mem') throw e;
        await start(kind === 'idb' ? 'ls' : 'mem');
      }
    };
    readyP = (async () => {
      await start(opts.speicher);
      live = true;
      persist();
      changed();
    })();
    return readyP;
  }

  // ---------------------------------------------------------------------------
  // Speichern
  const pending = new Map();        // id → { p, promise } (noch nicht begonnen)
  const writing = new Set();        // id: Commit läuft; alter letzter Stand darf nicht als Erfolg gelten
  const replacePending = new Set(); // bei gescheitertem Ersetzen auch beim nächsten Versuch alten Stand sichern
  const creating = new WeakMap();   // S → Promise (wird gerade ein neues Spiel)

  // Zu welchem Spiel gehört S? Unbekanntes S → aktives Spiel (vorheriger Stand bleibt als vor-ersetzen)
  function target(S, mark) {
    const id = owner.get(S);
    if (id) return metas.has(id) ? { id, ersetzen: false } : { skip: true };   // endgültig gelöscht: nicht mehr speichern
    const a = info.aktiv && metas.has(info.aktiv) ? info.aktiv : null;
    if (!a) return null;
    const l = last.get(a);
    const ersetzen = !!(l && l.S && l.S !== S);
    if (mark) take(S, a);
    return { id: a, ersetzen };
  }

  function serialized(S) {
    try {
      const text = JSON.stringify(PS.Save.serialize(S)), data = parse(text);
      return usable(data) ? { text, data } : null;
    } catch (e) { warn('Serialisieren fehlgeschlagen (' + e.message + ')'); return null; }
  }

  function saved(key, t, ok) {
    if (ok) failed.delete(key);
    else if (!failed.has(key)) failed.set(key, t);
    return ok;
  }

  function writeNotfall(id, t, text) {
    const ls = lsOf(), v = '{"spielId":' + JSON.stringify(id) + ',"t":' + t + ',"stand":' + text + '}';
    if (!ls) return false;
    try { ls.setItem(NOTFALL, v); return true; } catch (e) { if (kind !== 'idb') return false; }
    // voll: erst die alte Kopie entfernen (der Stand selbst steht in der IndexedDB)
    try { ls.removeItem(NOTFALL); ls.setItem(NOTFALL, v); return true; } catch (e) { return false; }
  }

  /**
   * Aktives Spiel (bzw. das Spiel, zu dem S gehört) speichern: Generationen, Meta, Notfallkopie.
   * Ohne Änderung und < 30 s seit dem letzten Schreiben geschieht nichts (außer opts.sofort / opts.bild).
   * @returns {Promise<boolean>}
   */
  function store(S, opts) {
    opts = opts || {};
    if (!live || !S || retired.has(S) || drafts.has(S)) return Promise.resolve(false);
    let tg = target(S, false);
    if (tg && tg.skip) return Promise.resolve(false);
    if (!tg) {
      // noch kein Spiel (z. B. alles im Papierkorb): dieses S wird ein neues Spiel, auch bei mehreren Aufrufen nur eins
      if (creating.has(S)) return creating.get(S).then(() => store(S, opts));
      const s = serialized(S);
      if (!s) return Promise.resolve(saved(S, now(), false));
      const t = now();
      const p = serial(async () => {
        if (!canCreate()) throw new Error('Es gibt schon ' + limit() + ' Spiele.');
        const id = await createRaw(s.text, s.data, null, opts.bild, { activate: true });
        take(S, id);
        lock(id);
        changed();
        return true;
      }).catch(() => false).then((ok) => saved(S, t, ok)).finally(() => creating.delete(S));
      creating.set(S, p);
      return p;
    }
    if (blocked.has(tg.id) || metas.get(tg.id).geloescht) return Promise.resolve(false);
    const s = serialized(S);
    if (!s) return Promise.resolve(saved(tg.id, now(), false));
    const t = now(), sig = sigOf(s.text), l = last.get(tg.id);
    const bild = bildOk(opts.bild) ? opts.bild : null;
    if (!opts.sofort && !bild && !tg.ersetzen && !opts.ersetzen && !replacePending.has(tg.id) && !failed.has(tg.id) &&
      !pending.has(tg.id) && !writing.has(tg.id) && l && l.sig === sig && t - l.t < RUHE_MS && (!l.S || l.S === S)) return Promise.resolve(true);
    tg = target(S, true);
    const id = tg.id;
    if (kind !== 'mem') writeNotfall(id, t, s.text);
    const p = { t, sig, text: s.text, sum: summary(s.data, s.text), bild, ersetzen: tg.ersetzen || !!opts.ersetzen, S };
    const wait = pending.get(id);
    if (wait) {
      // ein wartender Schreibvorgang desselben Spiels nimmt den neueren Stand mit
      wait.p = Object.assign({}, p, { bild: p.bild || wait.p.bild, ersetzen: p.ersetzen || wait.p.ersetzen });
      return wait.promise;
    }
    const job = { p };
    job.promise = serial(async () => {
      pending.delete(id);
      writing.add(id);
      job.p.ersetzen = job.p.ersetzen || replacePending.has(id);
      try {
        const ok = await commit(id, job.p);
        if (ok) {
          const current = last.get(id);
          last.set(id, { sig: job.p.sig, t: job.p.t, S: current && current.S || job.p.S });
          replacePending.delete(id);
          failed.delete(job.p.S);
          if (job.p.bild) changed();
        } else if (job.p.ersetzen) replacePending.add(id);
        return saved(id, job.p.t, ok);
      } catch (e) {
        warn('Speichern fehlgeschlagen (' + ((e && e.message) || e) + ')');
        if (job.p.ersetzen) replacePending.add(id);
        return saved(id, job.p.t, false);
      } finally { writing.delete(id); }
    });
    pending.set(id, job);
    return job.promise;
  }

  /** Nur die Notfallkopie (synchron, für pagehide). @returns {boolean} */
  function storeSync(S) {
    if (!live || kind === 'mem' || !S || retired.has(S) || drafts.has(S)) return false;
    const tg = target(S, false);
    if (!tg || tg.skip || blocked.has(tg.id) || metas.get(tg.id).geloescht) return false;
    const s = serialized(S);
    return !!s && writeNotfall(tg.id, now(), s.text);
  }

  // ---------------------------------------------------------------------------
  // Öffentliche Vorgänge
  function list() {
    return alive().sort((a, b) => b.gespielt - a.gespielt).map(pub);
  }
  const activeId = () => info.aktiv;
  const canCreate = () => alive().length + (gruendung ? 1 : 0) < limit();

  function load(id) {
    if (!live) return Promise.resolve(null);
    return serial(() => loadRaw(id)).then((S) => { changed(); return S; });
  }

  function create(opts) {
    opts = opts || {};
    if (!live) return Promise.reject(new Error('PS.Spiele.ready() fehlt'));
    return serial(async () => {
      // Anzahl und Farbe erst in der Warteschlange bestimmen: zwei gleichzeitige Aufrufe dürfen
      // weder den letzten freien Platz doppelt belegen noch dieselbe Startfamilie bekommen.
      const reserved = gruendung && opts.reservation !== gruendung ? 1 : 0;
      if (alive().length + reserved >= limit()) throw new Error('Es gibt schon ' + limit() + ' Spiele.');
      const wunsch = Number.isInteger(opts.farbe) && opts.farbe >= 0 && opts.farbe < FARBEN && !alive().some((m) => m.farbe === opts.farbe);
      const v = wunsch ? opts.farbe : freeColor(), S = opts.S || PS.Sim.newState({ familie: v }), s = serialized(S);
      if (!s) throw new Error('Der Spielstand lässt sich nicht speichern.');
      const activate = !info.aktiv || !!opts.activate;
      const id = await createRaw(s.text, s.data, opts.name, opts.bild, { farbe: v, activate });
      take(S, id);
      failed.delete(S);
      // ein Entwurf (Gründen, Starthaus des Startbildschirms) speichert erst ab hier, als dieses Spiel; bis eben hätte ein
      // Autosave ihn sonst ins aktive Spiel geschrieben oder ein zweites Spiel daraus gemacht
      drafts.delete(S);
      if (activate) lock(id);
      return { id, S };
    }).then((r) => { changed(); return r; });
  }

  function snap(S) {
    const A = PS.Spielauswahl;
    try { return A && typeof A.snapshot === 'function' ? A.snapshot(S) : null; } catch (e) { return null; }
  }
  // laufendes Spiel vor dem Wechsel sichern
  async function saveCurrent() {
    const S = PS.state;
    if (!S || retired.has(S) || drafts.has(S) || !live) return true;
    const tg = target(S, false);
    if (tg && (tg.skip || metas.get(tg.id).geloescht)) return true;
    if (!await store(S, { sofort: true, bild: snap(S) })) {
      throw new Error('Das laufende Spiel konnte nicht gesichert werden. Bitte das Spiel als Datei sichern und erneut versuchen.');
    }
    return true;
  }

  async function play(id) {
    await saveCurrent();
    const S = await load(id);
    if (S) adopt(S);
    return S;
  }

  /**
   * Familie gründen (plan/06 §3): laufendes Spiel sichern, leeres Haus (newState({ familie: 'leer' })) als Entwurf
   * übernehmen und den Ablauf des Familienbuchs starten (api.gruenden). Der Entwurf wird nie gespeichert; erst beim
   * Einzug entsteht das Spiel (create, aktiv, Sperre). Abbrechen: das vorige Spiel läuft weiter, nichts bleibt zurück.
   * Ohne Familienbuch (Pack aus) wie bisher ein neues Spiel mit Startfamilie.
   * @returns {Promise<S|null>} das neue Spiel beim Einzug, null beim Abbrechen
   */
  async function gruenden(opts) {
    const fe = PS.Packs && PS.Packs.has('familien-editor') ? PS.Packs.api('familien-editor') : null;
    if (!fe || typeof fe.gruenden !== 'function') return playNew(Object.assign({}, opts, { gruenden: false }));
    if (!live) throw new Error('PS.Spiele.ready() fehlt');
    if (gruendung) return null;       // es wird schon gegründet (QA start-1: kein zweites Gründen über dem ersten)
    if (!canCreate()) throw new Error('Es gibt schon ' + limit() + ' Spiele.');
    const g = gruendung = {};
    try { await saveCurrent(); } catch (e) { gruendung = null; throw e; }
    const prev = PS.state || null, S = PS.Sim.newState({ familie: 'leer' });
    g.S = S;
    drafts.add(S);
    adopt(S);
    let zu = false;                   // Einzug oder Abbruch ist geschehen (jeder nur einmal)
    const frei = () => { if (gruendung === g) gruendung = null; };
    return new Promise((resolve, reject) => {
      const done = (S2, name) => {
        if (zu || !drafts.has(S)) return Promise.resolve(null);
        zu = true;                      // S bleibt Entwurf, bis create es als Spiel übernommen hat
        return create({ S, name: typeof name === 'string' ? name : undefined, farbe: bandZuHaus(S), reservation: g, activate: true }).then((r) => {
          frei();
          changed();
          if (typeof opts.onDone === 'function') opts.onDone(S, r.id);
          resolve(S);
          return r.id;
        }, (e) => {   // Anlegen scheitert (Speicher voll): nie ins vorige Spiel schreiben, dorthin zurück
          frei();
          retired.add(S);
          if (PS.state === S && prev) adopt(prev);
          reject(e);
          return null;
        });
      };
      const cancel = () => {
        if (zu || !drafts.has(S)) return;
        zu = true;
        frei();
        drafts.delete(S);
        retired.add(S);
        const here = PS.state === S;
        if (here && prev) adopt(prev);
        if (here && typeof opts.onCancel === 'function') opts.onCancel();
        resolve(null);
      };
      g.ende = cancel;                  // ein anderes Spiel wird übernommen (adopt): das Gründen ist still vorbei
      if (PS.Packs.call('familien-editor', fe.gruenden, { S, onDone: done, onCancel: cancel }) !== true) cancel();
    });
  }

  // Farbband zur Hausfarbe (QA start-1: ein blaues Haus mit rosa Band verwirrt): Bandfarbe mit dem nächsten Farbton
  function bandZuHaus(S) {
    try {
      const gh = PS.Packs && PS.Packs.api ? PS.Packs.api('grundhaus') : null, A = PS.Spielauswahl;
      if (!gh || !gh.FARBTON || typeof gh.hausfarbe !== 'function' || !A || typeof A.farbeZu !== 'function') return undefined;
      const i = A.farbeZu(gh.FARBTON[gh.hausfarbe(S)]);
      return isNum(i) ? i : undefined;
    } catch (e) { return undefined; }
  }

  /**
   * S nie speichern, bis create({ S }) es übernimmt (plan/06 §2: das Starthaus auf dem Startbildschirm ohne Spiel).
   * Ohne diese Marke legte das erste store (z. B. saveCurrent vor „Neue Familie“ oder „Gleich losspielen“) aus dem
   * bloßen Bild ein zusätzliches Spiel an. @returns {boolean}
   */
  function entwurf(S) {
    if (!S || typeof S !== 'object' || owner.has(S)) return false;
    drafts.add(S);
    return true;
  }

  async function playNew(opts) {
    if (opts && opts.gruenden) return gruenden(opts);
    await saveCurrent();
    const r = await create(Object.assign({}, opts, { activate: true }));
    adopt(r.S);
    changed();
    return r.S;
  }

  /** Neuen oder geladenen Stand übernehmen (bisher lokal in 61-eltern) */
  function adopt(S) {
    const g = gruendung;
    PS.state = S;
    if (PS.Eltern && PS.Eltern.applySeason) PS.Eltern.applySeason(S);
    if (PS.Render && PS.Render.invalidate) PS.Render.invalidate();
    if (PS.UI) { if (PS.UI.reset) PS.UI.reset(); if (PS.UI.applySound) PS.UI.applySound(); }
    if (g && g.S && g.S !== S && typeof g.ende === 'function') g.ende();
  }

  function rename(id, name) {
    const n = cleanName(name);
    if (!n) return Promise.resolve(false);
    return serial(async () => {
      const m = metas.get(id);
      if (!m) return false;
      const meta = Object.assign({}, m, { name: n });
      await db.put('spiele', id, meta);
      metas.set(id, meta);
      return true;
    }).then((ok) => { if (ok) changed(); return ok; });
  }

  function duplicate(id) {
    return serial(async () => {
      const m = metas.get(id);
      if (!m) throw new Error('Dieses Spiel gibt es nicht.');
      if (!canCreate()) throw new Error('Es gibt schon ' + limit() + ' Spiele.');
      const r = liveText(id) || await newestText(id);
      if (!r) throw new Error('Von diesem Spiel gibt es keinen brauchbaren Stand.');
      return createRaw(r.rec.text, r.data, cleanName(m.name.slice(0, NAME_MAX - 8) + ' (Kopie)'), r.rec.bild || m.bild);
    }).then((nid) => { changed(); return nid; });
  }

  function remove(id) {
    return serial(async () => {
      const m = metas.get(id);
      if (!m || m.geloescht) return false;
      const meta = Object.assign({}, m, { geloescht: now() });
      const ops = [put('spiele', id, meta)];
      let nextInfo = null;
      if (info.aktiv === id) {
        const next = alive().filter((x) => x.id !== id).sort((a, b) => b.gespielt - a.gespielt)[0];
        nextInfo = Object.assign({}, info, { aktiv: next ? next.id : null });
        ops.push(put('info', 'info', nextInfo));
      }
      await db.tx(ops);
      metas.set(id, meta);
      if (nextInfo) info = nextInfo;
      failed.delete(id);
      return true;
    }).then((ok) => { if (ok) changed(); return ok; });
  }

  function trash() {
    return serial(() => Array.from(metas.values()).filter((m) => m.geloescht)
      .sort((a, b) => b.geloescht - a.geloescht).map(pub));
  }

  function restoreTrash(id) {
    return serial(async () => {
      const m = metas.get(id);
      if (!m || !m.geloescht || !canCreate()) return false;
      const meta = Object.assign({}, m);
      delete meta.geloescht;
      if (alive().some((x) => x.farbe === meta.farbe)) meta.farbe = freeColor();
      await db.put('spiele', id, meta);
      metas.set(id, meta);
      return true;
    }).then((ok) => { if (ok) changed(); return ok; });
  }

  /** Endgültig löschen, nur aus dem Papierkorb */
  function purge(id) {
    return serial(async () => {
      const m = metas.get(id);
      if (!m || !m.geloescht) return false;
      await purgeRaw(id);
      return true;
    }).then((ok) => { if (ok) changed(); return ok; });
  }

  function generations(id) {
    return serial(async () => {
      const m = metas.get(id);
      if (!m) return [];
      const out = [];
      for (const gen of order(m)) {
        const rec = await db.get('staende', id + '/' + gen);
        if (rec) out.push({ gen, t: rec.t, tag: rec.tag, bild: rec.bild || null });
      }
      return out.sort((a, b) => b.t - a.t);
    });
  }

  /**
   * Ältere Generation wiederherstellen; der bisherige Stand wird vorher zu vor-wiederherstellen. Setzt das Spiel nur
   * aktiv, wenn es schon aktiv war (oder keins aktiv ist); adoptiert nie. @returns {Promise<S>}
   */
  async function restore(id, gen) {
    const cur = PS.state;
    const tg = cur && !retired.has(cur) && !drafts.has(cur) && target(cur, false);
    if (tg && tg.id === id) await saveCurrent();
    const S = await serial(async () => {
      const m = metas.get(id);
      const rec = m && m.gens[gen] ? await db.get('staende', id + '/' + gen) : null;
      const data = rec && typeof rec.text === 'string' ? parse(rec.text) : null;
      if (!usable(data)) throw new Error('Dieser Stand ist nicht brauchbar.');
      const S = PS.Save.apply(data);
      const t = now(), gens = Object.assign({}, m.gens), ops = [];
      const old = gens.jetzt ? await db.get('staende', id + '/jetzt') : null;
      if (old) { ops.push(put('staende', id + '/vor-wiederherstellen', old)); gens['vor-wiederherstellen'] = genInfo(old); }
      const neu = Object.assign({}, rec, { t });
      ops.push(put('staende', id + '/jetzt', neu));
      gens.jetzt = genInfo(neu);
      const meta = Object.assign({}, m, summary(data, rec.text), { gens, gespielt: t, bild: rec.bild || m.bild });
      ops.push(put('spiele', id, meta));
      const next = !info.aktiv ? Object.assign({}, info, { aktiv: id }) : null;
      if (next) ops.push(put('info', 'info', next));
      await db.tx(ops);
      metas.set(id, meta);
      if (next) info = next;
      take(S, id);
      last.set(id, { sig: sigOf(rec.text), t, S });
      // ein anderes als das laufende Spiel wird nur zurückgesetzt, nicht gewechselt
      if (info.aktiv === id) lock(id);
      return S;
    });
    changed();
    return S;
  }

  // ---------------------------------------------------------------------------
  // Datei
  // Live-Zustand statt letzter Autosave-Version; auch bei defektem Gerätespeicher als Datei rettbar.
  // Entwürfe, entfernte Spiele und bereits abgelöste Zustände dürfen dabei nicht in der Sicherung landen.
  function liveText(id) {
    const S = PS.state;
    if (!S || retired.has(S) || drafts.has(S)) return null;
    const tg = target(S, false);
    if (tg ? (tg.skip || tg.id !== id || metas.get(id).geloescht) : id != null) return null;
    const s = serialized(S);
    if (!s) throw new Error('Das laufende Spiel lässt sich nicht als Datei sichern.');
    return { data: s.data, rec: { text: s.text, bild: snap(S), t: now() } };
  }
  function exportAll() {
    return serial(async () => {
      const spiele = [];
      for (const m of alive().sort((a, b) => b.gespielt - a.gespielt)) {
        const fresh = liveText(m.id), r = fresh || await newestText(m.id);
        if (r) spiele.push({ meta: pub(fresh ? Object.assign({}, m, summary(r.data, r.rec.text), { bild: r.rec.bild || m.bild }) : m), stand: r.data });
      }
      // Auch eine nie erfolgreich angelegte Familie lässt sich retten, ohne sie erst anlegen zu müssen.
      const fresh = liveText(null);
      if (fresh) spiele.push({ meta: Object.assign({ name: nameOf(fresh.data) || 'Ungesichertes Spiel', bild: fresh.rec.bild }, summary(fresh.data, fresh.rec.text)), stand: fresh.data });
      return JSON.stringify({ spiel: SAMMLUNG, v: 1, gespeichert: new Date(now()).toISOString(), spiele });
    });
  }

  /** Einzelner Stand oder Sammlung → neue Spiele (nie überschreiben). @returns {Promise<{ neu, abgelehnt }>} */
  function importText(text) {
    const d = parse(String(text));
    let entries;
    if (isObj(d) && d.spiel === 'puppenstube') {
      const error = PS.Save.importError(d);
      if (error) return Promise.reject(new Error(error));
      entries = [{ meta: {}, stand: d }];
    } else if (isObj(d) && d.spiel === SAMMLUNG && Array.isArray(d.spiele)) {
      if (d.v !== 1) return Promise.reject(new Error('Diese Fassung der Spielsammlung kenne ich nicht.'));
      entries = d.spiele.map((e) => (isObj(e) ? { meta: isObj(e.meta) ? e.meta : {}, stand: e.stand } : { meta: {}, stand: null }));
    } else return Promise.reject(new Error('Das ist kein Puppenstube-Spielstand.'));
    // doppelt: derselbe Stand steht schon in einem Spiel (dieselbe Datei noch einmal geladen); voll: Namen, die nicht passten
    return serial(async () => {
      const neu = [], voll = [], have = new Set();
      for (const m of alive()) {
        const r = await newestText(m.id), fresh = liveText(m.id);
        if (r) have.add(sigOf(r.rec.text));
        if (fresh) have.add(sigOf(fresh.rec.text));
      }
      let abgelehnt = 0, doppelt = 0;
      for (const e of entries) {
        if (PS.Save.importError(e.stand)) { abgelehnt++; continue; }
        const raw = JSON.stringify(e.stand), sig = sigOf(raw), name = cleanName(e.meta.name) || nameOf(e.stand) || 'Geladenes Spiel';
        if (have.has(sig)) { doppelt++; continue; }
        if (!canCreate()) { abgelehnt++; voll.push(name); continue; }
        have.add(sig);
        neu.push(await createRaw(raw, e.stand, freeName(name), e.meta.bild));
      }
      return { neu, abgelehnt, doppelt, voll };
    }).then((r) => { if (r.neu.length) changed(); return r; });
  }

  function markExported() {
    info.export = now();
    if (live) serial(writeInfo).catch(() => {});
  }

  function persisted() {
    const n = nav(), st = n && n.storage;
    if (!st || typeof st.persisted !== 'function') return Promise.resolve(null);
    try { return Promise.resolve(st.persisted()).then((v) => !!v, () => null); } catch (e) { return Promise.resolve(null); }
  }
  function estimate() {
    const ls = lsOf();
    if (kind === 'ls' && ls) {   // eigene Grenze (etwa 5 Mio. Zeichen), davon weiß navigator.storage nichts
      let n = 0;
      try { for (let i = 0; i < ls.length; i++) { const k = ls.key(i); n += k.length + (ls.getItem(k) || '').length; } } catch (e) { return Promise.resolve(null); }
      return Promise.resolve({ usage: n, quota: 5e6 });
    }
    const n = nav(), st = n && n.storage;
    if (!st || typeof st.estimate !== 'function') return Promise.resolve(null);
    try {
      return Promise.resolve(st.estimate()).then((v) => (v ? { usage: v.usage || 0, quota: v.quota || 0 } : null), () => null);
    } catch (e) { return Promise.resolve(null); }
  }

  PS.Spiele = {
    ready, list, activeId, canCreate, load, create, play, playNew, adopt, store, storeSync, entwurf,
    /** Ist S ein Entwurf (Starthaus des Startbildschirms, Gründen), der (noch) kein Spiel ist? */
    istEntwurf: (S) => !!S && typeof S === 'object' && drafts.has(S),
    /** Läuft gerade „Familie gründen“ (hält einen Platz frei)? */
    gruendet: () => !!gruendung,
    rename, duplicate, remove, trash, restoreTrash, purge, generations, restore, exportAll, importText,
    markExported, lastExport: () => info.export || null, persisted, estimate, persist,
    backend: () => kind,
    isReady: () => live,
    /** { ok, seit (ms: seit wann Speichern scheitert), blockiert (ein anderes Fenster hält das aktive Spiel) } */
    health: () => ({ ok: !failed.size, seit: failed.size ? Math.min(...failed.values()) : null, blockiert: blocked.has(info.aktiv) }),
    /** Warten, bis alle Schreibvorgänge erledigt sind (Tests, vor dem Verlassen) */
    flush: () => serial(() => true),
    KEYS: { LEGACY, MIGRIERT, NOTFALL },
  };
})(globalThis.PS = globalThis.PS || {});
