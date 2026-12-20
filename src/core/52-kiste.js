// Puppenstube – Spielzeugkiste (plan/07 §1, Einzelheiten dort). Spur A. Kram, der herumliegt, kommt in eine Kiste,
// die das Kind wieder ausräumen kann; für das Kind geht nichts verloren, der Spielstand bleibt begrenzt.
// Daten: S.kiste = [{ type, data?, state?, n, tag }] (älteste zuerst; data = itemData, state = persist-Schlüssel ≠
// Startwert; gleiche → n ≤ LIMITS.kisteN). Grenze: LIMITS.kiste Einträge, darüber fällt der älteste nicht gekaufte
// weg; Gekauftes und persönliche Bilderrahmen dürfen bis LIMITS.kisteHart bleiben (nur Protokoll).
// Originale werden nie automatisch entfernt. Einträge ohne Typ (Pack aus) bleiben unverändert liegen.
// Kram (istKram): Tag 'ding' oder type.kiste, nicht geschenk/paket/koffer, nicht gehalten, benutzt, fallend oder fest
// platziert; dann Filter aufraeumen → 'kiste' | 'weg' (Standard nur für einfaches Essen) | false.
// Wann: morgens (Kram vor der Kiste zuerst, dann bleiben KEEP liegen), Ort voll (platz), Kind (auf die Kiste ziehen;
// sonst kisteDrauf, übernehmbar, oder daneben hüpfen), Elternmenü (alles). Antippen → Bildtafel 'kern:kiste'.
// Ereignisse: kisteRein { S, eintrag, von }, kisteRaus { S, o }, kisteDrauf { S, o, box, handled }.
// Einträge: PS.Kiste (rein, raus, inhalt, anzahl, istKram, aufraeumen, platz, voll, zeigen, log, gekauft, rechteck …).
(function (PS) {
  'use strict';
  const hasOwn = Object.prototype.hasOwnProperty;
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const isName = (v) => typeof v === 'string' && v.length > 0;
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const N_MAX = () => (PS.LIMITS && PS.LIMITS.kisteN) || 9;
  const NEAR = 40;                                   // so weit (px) sucht raus neben der Kiste eine freie Stelle
  const KEEP = 8;                                    // so viele Kram-Dinge bleiben morgens im Zuhause liegen
  const VON = ['morgen', 'platz', 'kind', 'eltern'];
  const NEVER = ['geschenk', 'paket', 'koffer'];      // sind zum Auspacken da
  const STATE0 = { on: false, t: 0, open: 0, wiggle: 0, v: 0 };
  const PANEL = 'kern:kiste';
  const LIMIT = () => (PS.LIMITS && PS.LIMITS.kiste) || 60;
  const HARD = () => Math.max(LIMIT(), (PS.LIMITS && PS.LIMITS.kisteHart) || 100);
  const HEAP = 8;                                    // so hoch schaut das Häufchen oben aus der Kiste (logische px)

  // Protokoll (statt einer Meldung für das Kind), höchstens 30 Zeilen
  const logs = [];
  function log(m) { logs.push(m); if (logs.length > 30) logs.shift(); }

  function clone(v) {
    if (v === undefined) return undefined;
    try { return JSON.parse(JSON.stringify(v)); } catch (e) { return undefined; }
  }
  // kanonisches JSON (Schlüssel sortiert): gleiche Daten → gleicher Text
  function canon(v) {
    if (v === undefined || v === null) return 'null';
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (typeof v === 'object') return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
    return JSON.stringify(v);
  }
  const keyOf = (e) => e.type + '|' + canon(e.data) + '|' + canon(e.state);

  function list(S) {
    if (!Array.isArray(S.kiste)) S.kiste = [];
    return S.kiste;
  }
  const dayOf = (S) => (PS.Cal && typeof PS.Cal.day === 'function' ? PS.Cal.day(S) : isNum(S.day) ? S.day : 0);
  const locOf = (o) => (PS.Sim && PS.Sim.locOf ? PS.Sim.locOf(o) : (o && o.loc) || PS.Loc.home);
  const hasTag = (o, tag) => PS.World.hasTag(o, tag);

  // Typ registriert und sein Pack nicht in Quarantäne? (sonst bleibt der Eintrag liegen und wird nicht gezeigt)
  function typeOk(type) {
    if (!isName(type) || !PS.R || !hasOwn.call(PS.R.types, type)) return false;
    const owner = PS.Packs.owner('types', type);
    return !(owner && PS.Packs.blocked(owner));
  }

  // feste Platzierungen der Packs (ids), neu gebaut, wenn sich die Liste ändert
  let placed = null, placedN = -1;
  function placementIds() {
    const pl = (PS.R && PS.R.placements) || [];
    if (!placed || placedN !== pl.length) {
      placed = new Set();
      for (const p of pl) if (p && isName(p.id)) placed.add(p.id);
      placedN = pl.length;
    }
    return placed;
  }

  // Benutzt jemand das Objekt, geht hin, fällt darauf oder fährt darauf mit?
  function inUse(S, o) {
    if (Array.isArray(o.occ) && o.occ.some(Boolean)) return true;
    const pets = PS.Pets && typeof PS.Pets.list === 'function' ? PS.Pets.list(S) : [];
    for (const list of [S.chars || [], pets]) {
      for (const c of list) {
        if ((c.use && c.use.objId === o.id) || (c.goal && c.goal.objId === o.id) || (c.dropUse && c.dropUse.objId === o.id)) return true;
        if (c.mode === 'carried' && c.carrier && c.carrier.kind === 'obj' && c.carrier.id === o.id) return true;
      }
    }
    return false;
  }

  // Einfaches Essen geht still weg: nicht im Katalog (Brotdose, Kakao …), keine Riesen-Ernte (Trophäe)
  function einfachesEssen(type, t) {
    if (t.catalog != null) return false;
    return type.slice(type.indexOf(':') + 1).indexOf('riesen') !== 0;
  }

  /** Gekauft (Katalogpreis > 0 oder bei einrichten gekauft)? Fällt bei voller Kiste zuletzt heraus. */
  function gekauft(S, type) {
    const t = PS.R && hasOwn.call(PS.R.types, type) ? PS.R.types[type] : null;
    if (t && isObj(t.catalog) && isNum(t.catalog.price) && t.catalog.price > 0) return true;
    const ein = PS.Packs && typeof PS.Packs.api === 'function' ? PS.Packs.api('einrichten') : null;
    if (!ein || typeof ein.besitzt !== 'function') return false;
    try { return !!ein.besitzt(S, type); } catch (e) { return false; }
  }

  // Ein Original aus dem Malmodus ist keine austauschbare Dekoration. Der Pack kennt die Bilddaten.
  function erinnerung(S, e) {
    if (!e || e.type !== 'basteln:bildrahmen') return false;
    const id = (e.state && (e.state.bild || (e.state.itemData && e.state.itemData.bild))) || (e.data && e.data.bild);
    if (!id) return false;
    const a = PS.Packs.api('basteln');
    // Bei ausgeschaltetem Pack lässt sich die Herkunft nicht prüfen: Sicherheit vor Aufräumen.
    return !a || typeof a.persoenlich !== 'function' || !!a.persoenlich(S, id);
  }

  function darfEinlagern(S, e) {
    const l = list(S);
    return l.length < HARD() || l.some((x) => keyOf(x) === keyOf(e) || !erinnerung(S, x)) || !erinnerung(S, e);
  }

  /**
   * Ist das Objekt Kram (plan/07 §1.2)? Liefert das Ergebnis des Filters aufraeumen.
   * @param {object} o  Objekt (auch ein Ersatz { type, state } für ein Hand-Ding)
   * @param {string} [why]  'morgen' | 'platz' | 'kind' | 'eltern' (Standard 'kind')
   * @returns {'kiste'|'weg'|false} 'kiste' = in die Kiste, 'weg' = still entfernen, false = kein Kram
   */
  function istKram(S, o, why) {
    if (!S || !o || !typeOk(o.type)) return false;
    const t = PS.R.types[o.type];
    if (t.kiste === false || !(t.kiste === true || hasTag(o, 'ding'))) return false;
    for (const n of NEVER) if (hasTag(o, n)) return false;
    if (o.held || o.fallY != null) return false;
    if (isName(o.id) && placementIds().has(o.id)) return false;
    if (Array.isArray(S.objects) && S.objects.indexOf(o) >= 0 && inUse(S, o)) return false;
    const base = hasTag(o, 'essen') && einfachesEssen(o.type, t) ? 'weg' : 'kiste';
    const r = PS.filter('aufraeumen', base, { S, o, why: VON.indexOf(why) >= 0 ? why : 'kind' });
    return r === 'kiste' || r === 'weg' || r === false ? r : base;
  }

  // Eintrag aus einem Objekt: data = itemData, state = persist-Schlüssel, die vom Startwert abweichen
  function entryOf(S, o) {
    const t = PS.R.types[o.type];
    const start = Object.assign({}, STATE0, isObj(t.state) ? t.state : {});
    const keys = Array.isArray(t.persist) ? t.persist : ['on', 'v'];
    const st = isObj(o.state) ? o.state : {};
    const e = { type: o.type, n: 1, tag: dayOf(S) };
    const data = st.itemData;
    if (data !== undefined && data !== null) { const d = clone(data); if (d !== undefined) e.data = d; }
    const state = {};
    for (const k of keys) {
      if (k === 'itemData' || st[k] === undefined || canon(st[k]) === canon(start[k])) continue;
      const v = clone(st[k]);
      if (v !== undefined) state[k] = v;
    }
    if (Object.keys(state).length) e.state = state;
    return e;
  }

  // Grenze: über LIMIT fällt der älteste nicht gekaufte Eintrag weg, über HARD der älteste; ohne Typ bleibt liegen
  function trim(S) {
    const l = list(S), nMax = N_MAX();
    for (const e of l) if (isNum(e.n) && e.n > nMax) e.n = nMax;
    let guard = 10000;
    while (l.length > LIMIT() && guard-- > 0) {
      let i = l.findIndex((e) => typeOk(e.type) && !gekauft(S, e.type) && !erinnerung(S, e));
      if (i < 0) {
        if (l.length <= HARD()) break;
        i = l.findIndex((e) => typeOk(e.type) && !erinnerung(S, e));
        if (i < 0) i = l.findIndex((e) => !erinnerung(S, e));
        if (i < 0) break;
      }
      log('voll: ' + l[i].type + ' fällt weg');
      l.splice(i, 1);
    }
  }

  // Eintrag hineinlegen: gleicher Schlüssel → n + 1 und ans Ende (zuletzt hineingelegt), sonst neu
  function put(S, e, von) {
    const l = list(S);
    const key = keyOf(e);
    const i = l.findIndex((x) => keyOf(x) === key);
    let cur = e;
    if (i >= 0) {
      cur = l[i];
      l.splice(i, 1);
      if (cur.n >= N_MAX()) log(cur.type + ': schon ' + N_MAX() + ' in der Kiste, eins geht still');
      cur.n = Math.min(N_MAX(), (isNum(cur.n) ? cur.n : 1) + 1);
      cur.tag = e.tag;
    }
    l.push(cur);
    trim(S);
    PS.emit('kisteRein', { S, eintrag: clone(cur), von });
    return cur;
  }

  // Funkeln über einem Objekt (nur, wenn sein Ort zu sehen ist: PS.Sim.puff prüft das selbst)
  function sparkle(S, o, n) {
    const L = PS.Loc.get(locOf(o));
    const t = PS.R.types[o.type];
    if (!L || !t || !PS.Sim || typeof PS.Sim.puff !== 'function') return;
    const r = L.objRect(o);
    PS.Sim.puff(S, L.id, 'sparkle', r.x + r.w / 2, r.y + r.h / 2, n || 6, { spread: 6, vy: -14, life: 0.9 });
  }
  const sfx = (name, opts) => { if (PS.Sim && typeof PS.Sim.sfx === 'function') PS.Sim.sfx(name, opts); };

  // Objekt nach dem Ergebnis r wegräumen: 'kiste' → Eintrag, 'weg' → still entfernen
  function stow(S, o, r, von) {
    if (r === 'weg') return PS.World.removeObject(S, o.id, 'aufraeumen');
    const e = entryOf(S, o);
    if (!darfEinlagern(S, e)) return false;
    if (!PS.World.removeObject(S, o.id, 'kiste')) return false;
    put(S, e, von);
    return true;
  }

  /**
   * Ding in die Kiste legen. o ist ein Objekt aus S.objects (wird entfernt) oder ein Ersatz { type, state? } (z. B.
   * das Hand-Ding einer Figur als objType mit state.itemData), der nur eingetragen wird.
   * Nur Kram; für das Kind (von 'kind') nur, was in die Kiste darf (nicht 'weg').
   * @param {string} [von]  'morgen' | 'platz' | 'kind' (Standard) | 'eltern'
   * @returns {boolean} weggeräumt (in die Kiste oder bei 'weg' still entfernt)
   */
  function rein(S, o, von) {
    if (!S || !o || !Array.isArray(S.objects)) return false;
    von = VON.indexOf(von) >= 0 ? von : 'kind';
    const r = istKram(S, o, von);
    if (!r || (r === 'weg' && von === 'kind')) return false;
    if (S.objects.indexOf(o) >= 0) return stow(S, o, r, von);
    if (r === 'weg') return true;
    const e = entryOf(S, o);
    if (!darfEinlagern(S, e)) return false;
    put(S, e, von);
    return true;
  }

  // zeigbare Einträge, neueste zuerst: [{ e, i }] (i = Index in S.kiste)
  function shown(S) {
    const l = Array.isArray(S && S.kiste) ? S.kiste : [];
    const out = [];
    for (let i = l.length - 1; i >= 0; i--) if (l[i] && typeOk(l[i].type) && l[i].n > 0) out.push({ e: l[i], i });
    return out;
  }

  /** Inhalt zum Zeigen (Kopie, nur Typen, die es gibt), neueste zuerst: [{ type, data?, state?, n, tag }] */
  function inhalt(S) { return shown(S).map((x) => clone(x.e)); }
  /** Wie viele Dinge das Kind herausholen kann (Summe der n der zeigbaren Einträge) */
  function anzahl(S) { return shown(S).reduce((s, x) => s + x.e.n, 0); }
  /** Liegt etwas Zeigbares in der Kiste? (Häufchen auf der Kiste) */
  function voll(S) {
    const l = S && Array.isArray(S.kiste) ? S.kiste : null;
    if (!l || !l.length) return false;
    for (const e of l) if (e && e.n > 0 && typeOk(e.type)) return true;
    return false;
  }

  // ---------------------------------------------------------------------------
  // Ausräumen: freie Stelle neben dem Anker (Kiste oder { loc, level, x, w })
  function spotNear(S, type, at) {
    const t = PS.R.types[type];
    const L = PS.Loc.get(at.loc);
    if (!t || !L || !L.levels[at.level]) return null;
    const level = at.level, aw = at.w || 0;
    const grund = L.id === 'grundstueck:landhaus' && PS.Packs.api('grundstueck');
    const legal = (lv,x) => !grund || !grund.platzErlaubt || PS.Packs.call('grundstueck',grund.platzErlaubt,S,L.id,lv,x,t.w,t.wall || t.ceiling ? 'innen' : t.place);
    const ok = (x) => x >= 0 && x + t.w <= L.width && legal(level,x) && PS.World.isFree(L.id, level, x, t.w, S, null, type);
    if (t.wall || t.ceiling) {
      // Wanddinge: freie Wandstelle im Zimmer, sonst auf der Ebene, sonst im Ort (nächste zuerst)
      const cx = at.x + aw / 2 - t.w / 2;
      const inRange = (lv, a, b) => {
        const xs = [];
        for (let x = Math.ceil(a); x <= Math.floor(b - t.w); x += 2) xs.push(x);
        xs.sort((p, q) => Math.abs(p - cx) - Math.abs(q - cx) || p - q);
        for (const x of xs) if (x >= 0 && x + t.w <= L.width && legal(lv,x) && PS.World.isFree(L.id, lv, x, t.w, S, null, type)) return { loc: L.id, level: lv, x };
        return null;
      };
      const roomsOf = (lv) => (Array.isArray(L.rooms) ? L.rooms.filter((r) => (r.level || 0) === lv) : []);
      const spans = (lv, skip) => {
        const rs = roomsOf(lv).filter((r) => r !== skip).map((r) => [r.x0, r.x1]);
        if (rs.length) return rs;
        const walk = L.levels[lv].walk || [0, L.width];
        return skip ? [] : [[walk[0], walk[1]]];
      };
      const room = typeof L.roomAt === 'function' ? L.roomAt(level, at.x + aw / 2) : null;
      const first = room ? [[room.x0, room.x1]] : spans(level, null);
      for (const [a, b] of first) { const p = inRange(level, a, b); if (p) return p; }
      if (room) for (const [a, b] of spans(level, room)) { const p = inRange(level, a, b); if (p) return p; }
      const others = L.levels.map((_, i) => i).filter((i) => i !== level)
        .sort((a, b) => Math.abs(a - level) - Math.abs(b - level) || a - b);
      for (const lv of others) for (const [a, b] of spans(lv, null)) { const p = inRange(lv, a, b); if (p) return p; }
      return null;
    }
    // Bodendinge: abwechselnd rechts und links der Kiste (höchstens NEAR weiter, im selben Zimmer); nichts frei →
    // direkt daneben (kleine Dinge dürfen vor einem Möbel liegen, wie beim Abstellen)
    const range = typeof L.dropRange === 'function' ? L.dropRange(level, t.w) : null;
    const room = typeof L.roomAt === 'function' ? L.roomAt(level, at.x + aw / 2) : null;
    const lo = Math.max(range ? range[0] : 0, room ? room.x0 : 0), hi = Math.min(range ? range[1] : L.width - t.w, room ? room.x1 - t.w : L.width);
    const inside = (x) => x >= lo && x <= hi;
    const right = at.x + aw + 2, left = at.x - t.w - 2;
    for (let d = 0; d <= NEAR; d += 4) {
      for (const x of [right + d, left - d]) if (inside(x) && ok(x)) return { loc: L.id, level, x };
    }
    const x = inside(right) ? right : inside(left) ? left : Math.max(lo, Math.min(hi, right));
    return legal(level,x) ? { loc: L.id, level, x } : null;
  }

  // Erste Spielkiste im Zuhause (Anker, wenn raus kein Ziel bekommt)
  function homeBox(S) {
    for (const o of S.objects) if (!o.held && locOf(o) === PS.Loc.home && hasTag(o, 'spielkiste')) return o;
    return null;
  }

  /**
   * Ein Ding aus der Kiste holen: hüpft neben die Kiste (bzw. ziel), Funkeln, „pop“; n sinkt um 1 (0 → Eintrag weg).
   * Sendet kisteRaus { S, o }.
   * @param {number|object} index  Stelle in inhalt(S) (neueste zuerst) oder ein Eintrag aus inhalt(S)
   * @param {object} [ziel]  Spielkiste (Objekt) oder { loc, level, x }; ohne: erste Spielkiste im Zuhause, sonst entry
   * @returns {object|null} das neue Objekt; null: kein solcher Eintrag, Wandding ohne freie Wandstelle, Ort voll
   */
  function raus(S, index, ziel) {
    if (!S || !Array.isArray(S.objects)) return null;
    const vis = shown(S);
    let hit = null;
    if (isNum(index)) hit = vis[index] || null;
    else if (isObj(index) && isName(index.type)) {
      const key = keyOf({ type: index.type, data: index.data, state: index.state });
      hit = vis.find((x) => keyOf(x.e) === key) || null;
    }
    if (!hit) return null;
    const e = hit.e;
    let at = null, box = null;
    if (isObj(ziel) && S.objects.indexOf(ziel) >= 0) box = ziel;
    else if (isObj(ziel) && isName(ziel.loc) && isNum(ziel.x)) at = { loc: ziel.loc, level: Number.isInteger(ziel.level) ? ziel.level : 0, x: ziel.x, w: 0 };
    else box = homeBox(S);
    if (box) {
      const bt = PS.R.types[box.type];
      at = { loc: locOf(box), level: box.level, x: box.x, w: bt ? bt.w : 0 };
    }
    if (!at) {
      const L = PS.Loc.get(PS.Loc.home);
      if (!L) return null;
      at = { loc: L.id, level: L.entry.level, x: L.entry.x, w: 0 };
    }
    const spot = spotNear(S, e.type, at);
    if (!spot) return null;
    // erst herausnehmen (addObject kann im vollen Zuhause anderes hineinlegen), bei Misserfolg zurück
    const l = list(S), where = l.indexOf(e);
    e.n--;
    if (e.n <= 0) l.splice(where, 1);
    const state = Object.assign({}, clone(e.state) || {});
    if (e.data !== undefined && e.data !== null) state.itemData = clone(e.data);
    const spec = { type: e.type, loc: spot.loc, level: spot.level, x: spot.x, reason: 'kiste' };
    if (Object.keys(state).length) spec.state = state;
    const o = PS.World.addObject(S, spec);
    if (!o) {
      if (l.indexOf(e) >= 0) e.n++;
      else { e.n = 1; l.splice(Math.min(where, l.length), 0, e); }
      return null;
    }
    const t = PS.R.types[o.type];
    if (!t.wall && !t.ceiling) { o.fallY = -1; o.fallV = -110; }    // hüpft aus der Kiste (gut 10 px hoch)
    if (box) { box.state.open = Math.max(box.state.open || 0, 0.8); sparkle(S, box, 6); }
    sfx('pop', { at: o });
    PS.emit('kisteRaus', { S, o });
    return o;
  }

  // ---------------------------------------------------------------------------
  // Aufräumen
  const homeGroup = () => PS.Loc.groupOf(PS.Loc.home) || PS.Loc.home;
  const atHome = (loc) => PS.Loc.groupOf(loc) === homeGroup();
  // Fremd an einem Ort: Pack des Typs ≠ Pack des Ortes; Kerntypen (grundhaus, katze, kern) zählen als fremd
  function foreign(o, loc) {
    const owner = PS.Packs.owner('types', o.type);
    if (!owner || PS.Packs.isCore(owner)) return true;
    return owner !== PS.Loc.owner(loc);
  }

  // Rechteck einer Spielkiste samt Häufchen; null, wenn es keine ist
  function boxRect(S, box) {
    if (!box || box.held || !hasTag(box, 'spielkiste')) return null;
    const L = PS.Loc.get(locOf(box));
    if (!L) return null;
    const r = L.objRect(box), heap = voll(S) ? HEAP : 0;
    return { loc: L.id, level: box.level, x: r.x, y: r.y - heap, w: r.w, h: r.h + heap };
  }
  // Liegt o vor oder auf einer Spielkiste (verdeckt sie beim Antippen)?
  function vorKiste(S, o, boxes) {
    const L = PS.Loc.get(locOf(o));
    if (!L || !PS.R.types[o.type]) return false;
    const r = L.objRect(o);
    for (const b of boxes) {
      if (b.loc !== L.id || b.level !== o.level) continue;
      if (r.x < b.x + b.w + 1 && r.x + r.w > b.x - 1 && r.y < b.y + b.h && r.y + r.h > b.y) return true;
    }
    return false;
  }

  // → { kiste, weg }. Morgens bleiben die KEEP neuesten liegen (nicht vor der Kiste); Elternmenü: alles
  function tidy(S, von) {
    const out = { kiste: 0, weg: 0 };
    if (!S || !Array.isArray(S.objects)) return out;
    const home = [], away = [], front = [];
    const boxes = [];
    for (const o of S.objects) if (atHome(locOf(o))) { const b = boxRect(S, o); if (b) boxes.push(b); }
    for (const o of S.objects.slice()) {
      const loc = locOf(o);
      if (atHome(loc)) {
        const r = istKram(S, o, von);
        if (r) (boxes.length && vorKiste(S, o, boxes) ? front : home).push([o, r]);
      } else if (foreign(o, loc)) { const r = istKram(S, o, von); if (r) away.push([o, r]); }
    }
    const keep = von === 'eltern' ? 0 : KEEP;
    const todo = front.concat(home.slice(0, Math.max(0, home.length - keep)), away);
    for (const [o, r] of todo) if (stow(S, o, r, von)) out[r]++;
    if (out.kiste || out.weg) log(von + ': ' + out.kiste + ' in die Kiste, ' + out.weg + ' weg');
    return out;
  }

  /** Aufräumen wie morgens (plan/07 §1.3). @returns {number} weggeräumt (Kiste + weg) */
  function aufraeumen(S, von) {
    const r = tidy(S, VON.indexOf(von) >= 0 ? von : 'morgen');
    return r.kiste + r.weg;
  }

  /**
   * Platz machen (Ort voll): die n ältesten Kram-Dinge dieses Ortes kommen in die Kiste (bzw. weg), mit Funkeln,
   * wenn der Ort zu sehen ist. @returns {number} frei gemacht
   */
  function platz(S, loc, n) {
    if (!S || !Array.isArray(S.objects)) return 0;
    n = isNum(n) ? Math.max(1, Math.floor(n)) : 1;
    let done = 0;
    for (const o of S.objects.slice()) {
      if (done >= n) break;
      if (locOf(o) !== loc) continue;
      const r = istKram(S, o, 'platz');
      if (!r) continue;
      sparkle(S, o, 5);
      if (stow(S, o, r, 'platz')) done++;
    }
    if (done) log('platz in ' + loc + ': ' + done);
    return done;
  }

  // ---------------------------------------------------------------------------
  // Kind: Kram auf eine Spielkiste ziehen (Objekt über PS.Sim.dropAt, Figur über receive der Kiste)
  function plopp(S, box) {
    box.state.wiggle = 1;
    box.state.open = Math.max(box.state.open || 0, 0.6);
    sparkle(S, box, 6);
    sfx('pop', { at: box });
  }

  /** Figur mit Kram in der Hand wurde auf der Spielkiste losgelassen: Hand-Ding hinein. @returns {boolean} */
  function vonFigur(S, box, c) {
    if (!S || !box || !c || !isName(c.item) || !PS.Sim || typeof PS.Sim.itemDef !== 'function') return false;
    const it = PS.Sim.itemDef(c.item);
    if (!it || !isName(it.objType) || !typeOk(it.objType)) return false;
    const probe = { type: it.objType, state: {} };
    if (c.itemData !== undefined && c.itemData !== null) probe.state.itemData = clone(c.itemData);
    if (istKram(S, probe, 'kind') !== 'kiste') return false;
    const e = entryOf(S, probe);
    if (!darfEinlagern(S, e)) return false;
    PS.Sim.take(S, c);
    put(S, e, 'kind');
    plopp(S, box);
    return true;
  }

  // Objekt auf einer Spielkiste losgelassen (nach dem Kern)? Kram hinein; sonst kisteDrauf, sonst daneben hüpfen
  function dropOnBox(S, o, x, y) {
    const I = PS.Sim._internal;
    if (!I || typeof I.dropTarget !== 'function') return false;
    const box = I.dropTarget(S, o, x, y, (q) => q !== o && hasTag(q, 'spielkiste'));
    if (!box) return false;
    if (istKram(S, Object.assign({}, o, { held: false }), 'kind') === 'kiste') {
      o.held = false;
      o.home = null;
      o.heldY = null;
      if (!rein(S, o, 'kind')) return false;
      plopp(S, box);
      return true;
    }
    const ev = PS.emit('kisteDrauf', { S, o, box, handled: false });
    if (ev && ev.handled && S.objects.indexOf(o) < 0) { plopp(S, box); return true; }
    if (S.objects.indexOf(o) < 0 || !o.held) return !!(ev && ev.handled);
    const lager = PS.Packs.api('wohnraum');
    if (lager && lager.lagern(S, o, { drop: true })) { plopp(S, box); return true; }
    return besideBox(S, o, box);
  }
  function besideBox(S, o, box) {
    const t = PS.R.types[o.type], bt = PS.R.types[box.type];
    if (!t || !bt || t.wall || t.ceiling || !hasTag(o, 'ding') || locOf(o) !== locOf(box)) return false;
    const spot = spotNear(S, o.type, { loc: locOf(box), level: box.level, x: box.x, w: bt.w });
    if (!spot || spot.loc !== locOf(o)) return false;
    const L = PS.Loc.get(spot.loc);
    const heldY = isNum(o.heldY) ? o.heldY : L.floorY(spot.level);
    o.level = spot.level;
    o.x = spot.x;
    o.held = false;
    o.home = null;
    const from = Math.min(0, heldY - L.floorY(spot.level));
    o.fallY = from < -2 ? from : -1;
    o.fallV = from < -2 ? 0 : -80;
    o.heldY = null;
    return true;
  }
  if (PS.Sim && typeof PS.Sim.dropAt === 'function') {
    const coreDropAt = PS.Sim.dropAt;
    PS.Sim.dropAt = function (S, e, x, y) {
      if (coreDropAt.call(this, S, e, x, y)) return true;
      return !!(S && Array.isArray(S.objects) && S.objects.indexOf(e) >= 0 && isNum(x) && isNum(y) && dropOnBox(S, e, x, y));
    };
  }

  // ---------------------------------------------------------------------------
  // Bildtafel 'kern:kiste': eine Kachel je Eintrag (neueste zuerst), Perlen statt Ziffern bei n > 1
  function probeOf(e) {
    const t = PS.R.types[e.type];
    const st = Object.assign({}, STATE0, isObj(t.state) ? clone(t.state) : {}, clone(e.state) || {});
    if (e.data !== undefined) st.itemData = clone(e.data);
    return { id: 'kiste~' + e.type, type: e.type, loc: PS.Loc.home, level: 0, x: 0, state: st, ext: {} };
  }
  function frameOf(t, o, S) {
    let n = t.sprite;
    if (typeof n === 'function') { try { n = n.call(t, o, S, false); } catch (err) { n = null; } }
    return isName(n) && PS.Sprites && PS.Sprites.drawable(n) ? n : null;
  }
  // Ding unten mittig in der Kachel (Wanddinge mittig); kleine Dinge doppelt so groß, zu große abgeschnitten;
  // eigenes thumb des Typs geht vor
  function thumb(A, e, x, y, w, h) {
    const t = PS.R.types[e.type];
    if (!t) return;
    if (typeof t.thumb === 'function') { t.thumb(x, y, { w, h }); return; }
    const o = probeOf(e), S = PS.state || {};
    const wall = !!(t.wall || t.ceiling);
    const z = t.w * 2 <= w - 10 && t.h * 2 <= h - 12 ? 2 : 1;
    const ax = x + w / 2, ay = wall ? y + h / 2 : y + h - 5;           // Bezugspunkt: Boden bzw. Mitte der Kachel
    const ox = Math.round(ax - t.w / 2), oy = Math.round(wall ? ay - t.h / 2 : ay - t.h);
    const g = A.g();
    g.save();
    g.beginPath();
    g.rect(x + 1, y + 1, w - 2, h - 2);
    g.clip();
    if (z !== 1) { g.translate(ax, ay); g.scale(z, z); g.translate(-ax, -ay); }
    const f = frameOf(t, o, S);
    if (f) A.spr(f, ox, oy + t.h);
    else if (typeof t.draw === 'function') t.draw(ox, oy, t.w, t.h, o.state, S, o, false);
    else A.box(ox, oy, t.w, t.h, '#9a9aa8');
    g.restore();
  }
  // Perlen oben rechts (keine Ziffern, 03 §5): 2–5 bunte Perlen, ab 6 fünf Perlen und ein Funkelstern
  const BEAD = ['#e8604c', '#f2b33d', '#58b368', '#4a8fd8', '#b070d0'];
  function beads(A, x, y, w, h, n) {
    const k = Math.min(5, n), bw = k * 4 + (n > 5 ? 4 : 0) + 2;
    const bx = x + w - bw - 3, by = y + 3;
    A.R(bx, by, bw, 6, '#3a2f3f');
    A.R(bx + 1, by + 1, bw - 2, 4, '#fff6e0');
    for (let i = 0; i < k; i++) A.R(bx + 2 + i * 4, by + 2, 2, 2, BEAD[i]);
    if (n > 5) { const sx = bx + 2 + k * 4; A.R(sx, by + 2, 2, 2, '#f2b33d'); A.R(sx + 0.5, by + 1, 1, 4, '#f2b33d'); }
  }

  function tiles(S, box) {
    return shown(S).map((x, k) => {
      const e = x.e, snap = clone(e);
      return {
        id: 'kiste~' + k + '~' + e.type,
        draw(A, tx, ty, w, h) { thumb(A, snap, tx, ty, w, h); },
        badge: snap.n > 1 ? function (A, tx, ty, w, h) { beads(A, tx, ty, w, h, snap.n); } : null,
        // Die Tafel geht danach zu (kein stay): Das Kind sieht das Ding aus der Kiste hüpfen.
        tap(S2) { return !!raus(S2, snap, box && S2.objects.indexOf(box) >= 0 ? box : undefined); },
      };
    });
  }
  function spec(S, box) {
    const tabs = [{ icon: 'kiste', items: tiles(S, box) }], api = PS.Packs.api('wohnraum');
    if (api) tabs.push(...api.reiter(S, box));
    return { id: PANEL, rows: 2, tabs };
  }

  /** Bildtafel der Kiste öffnen (nur, wenn etwas drin ist). @returns {boolean} geöffnet */
  function zeigen(S, box) {
    if (!S || !PS.UI || !PS.UI.panel) return false;
    const panelSpec = spec(S, box);
    if (!voll(S) && panelSpec.tabs.length === 1) return false;
    if (PS.UI.panel.isOpen(PANEL)) return PS.UI.panel.update(panelSpec);
    if (!voll(S)) panelSpec.tab = 1;
    return PS.UI.panel.open(panelSpec);
  }

  // ---------------------------------------------------------------------------
  // Ereignisse des Kerns: morgens aufräumen, Spielkiste antippen
  PS.Packs.addTo('kern', {
    on: {
      dayStart(e) { if (e && e.S && Array.isArray(e.S.objects)) aufraeumen(e.S, 'morgen'); },
      stateNew(e) { if (e && e.S) list(e.S); },
      objectTapped(e) {
        if (!e || !e.S || !e.o || !hasTag(e.o, 'spielkiste') || e.S !== PS.state) return;
        zeigen(e.S, e.o);
      },
    },
  });

  PS.Kiste = {
    KEEP, PANEL, HEAP,
    rein, raus, inhalt, anzahl, istKram, aufraeumen, platz, voll, zeigen, vonFigur, gekauft,
    /** Rechteck einer Spielkiste samt Häufchen ({ loc, level, x, y, w, h }) oder null (Bedienung: Kiste gewinnt) */
    rechteck: boxRect,
    /** Aufräumen mit Aufteilung { kiste, weg } (Elternmenü) */
    tidy(S, von) { return tidy(S, VON.indexOf(von) >= 0 ? von : 'eltern'); },
    /** letzte Protokollzeilen (Grenze, Platz machen), Kopie */
    log() { return logs.slice(); },
    _trim: trim,
    _thumb: thumb, _inUse: inUse,
    /** Spezifikation der Bildtafel (Tests): { id: 'kern:kiste', rows: 2, tabs: [{ icon: 'kiste', items }] } */
    _tafel: spec,
  };
})(globalThis.PS = globalThis.PS || {});
