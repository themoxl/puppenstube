// Puppenstube – Orte (PS.Loc, 02 §4.12): Ortsobjekte L aus PS.R.locations, Wege über einen Treppen-Graphen,
// Landen, Boden-Tipp, Hotspots, Reisen mit Portalen (KW4), Gruppenreise, Ortsgraph, Grenzen je Ort (KW3). Spur D.
// Der Kern kennt keinen einzelnen Ort: Das Haus ist der Ort 'zuhause' im Grundhaus-Pack (packs/00-grundhaus/30-haus.js).
// PS.W ist ein Alias auf die Maße von zuhause (nur Kern und grundhaus, Vertragstest 7); 30-haus.js füllt es beim Laden.
//
// Ortsdefinition (Pack-Feld locations, 02 §4.12):
//   { id, icon, order, group, hotspots, width, fitW, levels: [{ floorY, ceilY, walk: [x0, x1] }],
//     stairs: [{ id, a: {level, x}, b: {level, x}, len, cost? }], rooms, entry: {level, x}, outdoor, sky,
//     isOutdoor(x, y), landing(x, y), tapTarget(x, y), dropRange(level, w), placeX(level, x, w), ground(x),
//     roofLine(x), backdrop(A, S, view), backdropDyn(A, S, view), night(A, S, view, dark), ambient }
//   stairs[].len = Weglänge auf der Treppe (Tempo), cost = Gewicht für distance (Standard len).
//   Fehlende Methoden ergänzt der Kern (Standardverhalten unten bei build).
//
// Ortsobjekt L = Definition + Methoden (alle als Closures, also auch losgelöst aufrufbar: PS.W.route === L.route):
//   route(l0, x0, l1, x1) → [{ kind: 'walk', level, x } | { kind: 'stairs', from, to, stair? }]
//     (stair nur, wenn der Ort mehr als eine Treppe hat), distance(l0, x0, l1, x1), clampX(level, x),
//   floorY(level), ceilY(level), stairPos(stair | id, t) → {x, y} (t = 0 an a, 1 an b), stairFor(step),
//   objRect(o), roomAt(level, x), isFree(level, x, w, S?), landing(x, y) → {level, x}, tapTarget(x, y),
//   dropRange(level, w), placeX(level, x, w), isOutdoor(x, y), ground(x), roofLine(x), hotspotAt(x, y, pad?)
//
// Reisen (Modus 'travel', Zustand JSON-rein in e.travel, wird am Ende gelöscht):
//   phase 'walk' (sichtbar zum Ausgang: entry, Portal oder via-Objekt) → 'wait' (nur Gruppen: bis alle da sind)
//   → 'away' (unsichtbar, dur Sekunden Spielzeit) → Ankunft am Ziel bzw. nächster Ort des Wegs (Ortsgraph).
//   Ereignisse: travelStart {S, e, from, to, via, fromUser, group}, locationLeave/locationEnter {S, e, from, to, via}.
//   Filter travelAllowed {S, e, to}; volle Orte (PS.LIMITS.charsPerLoc/petsPerLoc) lehnen freundlich ab (winken),
//   nur nicht Bewohner auf dem Weg in ihr Zuhause (home = Ziel): die kommen immer heim (hd-8).
//   Ausflüge (Kernpflege K4/K13, Entscheidungen 6 und 15), nur für Wege ohne fromUser, vor travelAllowed:
//   - Elternschalter kern.ausfluege („Figuren machen allein Ausflüge“) aus: keine Reise in eine andere Ortsgruppe als
//     die des eigenen Zuhauses (c.home); heim geht immer.
//   - Kein Kind allein zu Hause (03 §6.1): Große (teen, erwachsen, senior) verlassen die Gruppe zuhause nicht, wenn
//     danach dort Baby, Kleinkind oder Kind ohne große Figur blieben.
//   - Ausflugs-Takt: höchstens ein autonomer Ausflug je Familie gleichzeitig unterwegs, neue erst nach
//     tune kern.ausflugAbstand Spielsekunden (Start 90, 99-abstimmung) seit dem letzten. PS.Loc.excursionOk fragt
//     dieselbe Regel ab (Packs, Feature-Abfrage).
//   - Aufsicht (Welle B5): Kleine reisen von selbst nur mit einer Großen in der Gruppe; nachts (PS.Loc.nachts) nur
//     heim; Große mit Zuhause ziehen nicht weiter, solange daheim Kleine allein sind; Gäste (home null) zählen zu
//     Hause nicht als Aufsicht; an fremden Orten bleiben die eigenen Kleinen nicht ohne Große zurück.
//     opts.alltag (Kita, Abholen): ohne Schalter, Takt und Nachtregel; die Aufsicht-Regeln gelten. PS.Loc.kleineAllein.
//   Ortsgraph: Portale (Typ-Feld portal bzw. use.travel) und die „Straße“ zwischen den Hauptorten; ein Unterort
//   (group) hängt ohne eigenes Portal über die Eingänge an seinem Hauptort.
//
// Einträge dieser Datei (Stub-Tabelle R3 und Erweiterungen der Spur D): PS.Loc.home, get, of, list, travel,
// tickTravel, travelGroup, path; build, define, owner, groups, groupOf, isMain, locId, count, present, canEnter, portalOf,
// usePortal, hotspotAt, tapHotspot, visibleIn, walk, speedOf, TRAVEL_TIME.
(function (PS) {
  'use strict';
  const U = PS.U;

  // Übergangs-Alias (02 §4.12): Kern- und Grundhaus-Dateien merken sich PS.W beim Laden. 30-haus.js füllt
  // dasselbe Objekt mit den Maßen von 'zuhause'. Felder von PS.W nie beim Laden lesen, nur zur Laufzeit.
  PS.W = PS.W || {};

  const TRAVEL_TIME = 3;            // Sekunden (Spielzeit) unterwegs, wenn weder Portal noch opts.dur etwas sagen
  const DEFAULT_ORDER = 100;
  const MAX_CHAINS = 32;            // Treppenketten je Ebenenpaar (mehr braucht kein Ort)
  const UNKNOWN_TYPE = { w: 10, h: 10 };
  const EMPTY = Object.freeze([]);
  const built = new WeakMap();      // Ortsdefinition → L (gleiche Definition, gleiches Ortsobjekt)

  const isFn = (f) => typeof f === 'function';
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const typeOf = (name) => (PS.TYPES && PS.TYPES[name]) || (PS.R && PS.R.types && PS.R.types[name]) || UNKNOWN_TYPE;

  // ---------------------------------------------------------------------------
  // Ortsobjekt aus einer Definition bauen
  function build(d) {
    if (!d || typeof d !== 'object') return null;
    const hit = built.get(d);
    if (hit) return hit;

    const width = num(d.width, PS.WORLD_W);
    const levels = (Array.isArray(d.levels) && d.levels.length ? d.levels : [{ floorY: 190 }]).map((lv) => ({
      floorY: num(lv.floorY, 190),
      ceilY: lv.ceilY == null ? null : num(lv.ceilY, null),
      walk: Array.isArray(lv.walk) && lv.walk.length === 2 ? lv.walk : [4, width - 4],
    }));
    const lvl = (level) => levels[level] || levels[0];
    const floorY = (level) => lvl(level).floorY;
    const ceilY = (level) => { const l = lvl(level); return l.ceilY != null ? l.ceilY : l.floorY - 64; };
    const clampX = (level, x) => { const w = lvl(level).walk; return U.clamp(x, w[0], w[1]); };

    const stairs = (Array.isArray(d.stairs) ? d.stairs : []).filter((s) => s && s.a && s.b && s.a.level !== s.b.level &&
      levels[s.a.level] && levels[s.b.level]).map((s, i) => {
      const dy = levels[s.a.level].floorY - levels[s.b.level].floorY;
      const len = num(s.len, Math.max(1, Math.round(Math.hypot(s.b.x - s.a.x, dy))));
      return { id: s.id || 'treppe' + i, a: { level: s.a.level, x: s.a.x }, b: { level: s.b.level, x: s.b.x }, len, cost: num(s.cost, len) };
    });
    const stairById = {};
    for (const s of stairs) stairById[s.id] = s;

    const rooms = (Array.isArray(d.rooms) ? d.rooms : []).map((r) => (r.y0 != null && r.y1 != null ? r
      : Object.assign({}, r, { y0: r.y0 != null ? r.y0 : ceilY(r.level || 0), y1: r.y1 != null ? r.y1 : floorY(r.level || 0) })));
    const hotspots = (Array.isArray(d.hotspots) ? d.hotspots : []).map((h) => {
      const level = h.level || 0;
      return Object.assign({}, h, { level, x0: num(h.x0, 0), x1: num(h.x1, 0),
        y0: num(h.y0, floorY(level) - 32), y1: num(h.y1, floorY(level)), tags: Array.isArray(h.tags) ? h.tags : [] });
    });
    const entry = d.entry && typeof d.entry === 'object'
      ? { level: levels[d.entry.level] ? d.entry.level : 0, x: num(d.entry.x, levels[0].walk[0]) }
      : { level: 0, x: levels[0].walk[0] + 2 };

    // Treppenketten zwischen zwei Ebenen (alle einfachen Wege im Ebenen-Graphen), zwischengespeichert
    const chains = {};
    function chainsFor(l0, l1) {
      const key = l0 + '>' + l1;
      if (chains[key]) return chains[key];
      const out = [];
      const path = [], used = [l0];
      (function visit(level) {
        if (out.length >= MAX_CHAINS) return;
        if (level === l1) { out.push(path.slice()); return; }
        for (const s of stairs) {
          let to, fromX, toX;
          if (s.a.level === level) { to = s.b.level; fromX = s.a.x; toX = s.b.x; }
          else if (s.b.level === level) { to = s.a.level; fromX = s.b.x; toX = s.a.x; }
          else continue;
          if (used.indexOf(to) >= 0) continue;
          path.push({ stair: s, from: level, to, fromX, toX });
          used.push(to);
          visit(to);
          used.pop();
          path.pop();
        }
      })(l0);
      chains[key] = out;
      return out;
    }

    // Weglänge über eine Kette; Reihenfolge der Additionen wie früher in PS.W.distance (gleiche Zahlen)
    function chainCost(chain, x0, x1) {
      let d = Math.abs(chain[0].fromX - x0);
      for (let i = 0; i < chain.length; i++) {
        d += chain[i].stair.cost;
        d += Math.abs((i + 1 < chain.length ? chain[i + 1].fromX : x1) - chain[i].toX);
      }
      return d;
    }
    function bestChain(l0, x0, l1, x1) {
      const list = chainsFor(l0, l1);
      let best = null, bestD = Infinity;
      for (const c of list) {
        const d = chainCost(c, x0, x1);
        if (d < bestD) { bestD = d; best = c; }
      }
      return best;
    }

    // Weg von (l0, x0) nach (l1, x1): Gehen und Treppen
    function route(l0, x0, l1, x1) {
      x1 = clampX(l1, x1);
      if (l0 === l1) return [{ kind: 'walk', level: l1, x: x1 }];
      const chain = bestChain(l0, x0, l1, x1);
      if (!chain) return [{ kind: 'walk', level: l1, x: x1 }];
      const steps = [];
      for (const h of chain) {
        steps.push({ kind: 'walk', level: h.from, x: h.fromX });
        const st = { kind: 'stairs', from: h.from, to: h.to };
        if (stairs.length > 1) st.stair = h.stair.id;
        steps.push(st);
      }
      steps.push({ kind: 'walk', level: l1, x: x1 });
      return steps;
    }

    // Ungefähre Weglänge (Auswahl des nächstgelegenen Möbels); unerreichbar: groß, aber endlich
    function distance(l0, x0, l1, x1) {
      if (l0 === l1) return Math.abs(x1 - x0);
      const chain = bestChain(l0, x0, l1, x1);
      return chain ? chainCost(chain, x0, x1) : Math.abs(x1 - x0) + 10000;
    }

    // Treppe zu einem Weg-Schritt (step.stair, sonst die erste zwischen from und to)
    function stairFor(step) {
      if (step && step.stair && stairById[step.stair]) return stairById[step.stair];
      for (const s of stairs) {
        if ((s.a.level === step.from && s.b.level === step.to) || (s.b.level === step.from && s.a.level === step.to)) return s;
      }
      return stairs[0] || null;
    }

    // Lage auf einer Treppe: t = 0 an a, 1 an b
    function stairPos(stair, t) {
      const s = typeof stair === 'string' ? stairById[stair] : stair || stairs[0];
      if (!s) return { x: entry.x, y: floorY(entry.level) };
      return { x: U.lerp(s.a.x, s.b.x, t), y: U.lerp(floorY(s.a.level), floorY(s.b.level), t) };
    }

    // Bildschirm-Rechteck eines Gegenstands
    function objRect(o) {
      const t = typeOf(o.type);
      let bottom = floorY(o.level) - (t.wall || 0);
      if (t.ceiling) bottom = ceilY(o.level) + t.h;
      return { x: o.x, y: bottom - t.h, w: t.w, h: t.h };
    }

    function roomAt(level, x) {
      for (const r of rooms) {
        if (r.level === level && x >= r.x0 - 2 && x < r.x1 + 2) return r;
      }
      return null;
    }

    // Grundfläche [x, x + w) auf dieser Ebene frei von anderen Bodenobjekten dieses Ortes?
    function isFree(level, x, w, S, exceptId) {
      S = S || PS.state;
      if (!S || !S.objects) return true;
      for (const o of S.objects) {
        if (o.held || o.level !== level || o.id === exceptId || (o.loc || Loc.home) !== d.id) continue;
        const t = typeOf(o.type);
        if (t.wall || t.ceiling) continue;
        if (o.x < x + w && o.x + t.w > x) return false;
      }
      return true;
    }

    // Standard-Landen: auf dem ersten Boden unter dem Loslasspunkt (innerhalb seines Wegs), sonst Ebene 0
    function landingDefault(x, y) {
      let best = -1;
      for (let i = 0; i < levels.length; i++) {
        const l = levels[i];
        if (y > l.floorY + 3 || x < l.walk[0] - 8 || x > l.walk[1] + 8) continue;
        if (best < 0 || l.floorY < levels[best].floorY) best = i;
      }
      const level = best < 0 ? 0 : best;
      return { level, x: clampX(level, x) };
    }
    // Standard-Boden-Tipp: die Ebene, in deren Band (Decke … Boden) der Finger liegt
    function tapTargetDefault(x, y) {
      for (let i = 0; i < levels.length; i++) {
        const l = levels[i];
        const top = l.ceilY != null ? l.ceilY - 4 : l.floorY - 50;
        if (y >= top && y <= l.floorY + 6 && x >= l.walk[0] - 8 && x <= l.walk[1] + 8) return { level: i, x };
      }
      return null;
    }
    function placeXDefault(level, x, w) {
      const r = (isFn(d.dropRange) && d.dropRange(level, w)) || null;
      const lo = r ? r[0] : 0, hi = r ? r[1] : width - w;
      return U.clamp(x, lo, Math.max(lo, hi));
    }

    function hotspotAt(x, y, pad) {
      const p = pad == null ? 4 : pad;
      for (const h of hotspots) {
        if (x >= h.x0 - p && x <= h.x1 + p && y >= h.y0 - p && y <= h.y1 + p) return h;
      }
      return null;
    }

    const L = Object.assign({}, d, {
      id: d.id, def: d, group: d.group || null, order: num(d.order, DEFAULT_ORDER), icon: d.icon || null,
      width, fitW: num(d.fitW, Math.min(width, PS.FIT_W)), levels, stairs, rooms, entry, hotspots,
      outdoor: !!d.outdoor, sky: d.sky !== false, ambient: d.ambient || null,
      backdrop: isFn(d.backdrop) ? d.backdrop : null,
      backdropDyn: isFn(d.backdropDyn) ? d.backdropDyn : null,
      night: isFn(d.night) ? d.night : null,
      route, distance, clampX, floorY, ceilY, stairPos, stairFor, objRect, roomAt, isFree, hotspotAt,
      landing: isFn(d.landing) ? d.landing : landingDefault,
      tapTarget: isFn(d.tapTarget) ? d.tapTarget : tapTargetDefault,
      dropRange: isFn(d.dropRange) ? d.dropRange : () => null,
      placeX: isFn(d.placeX) ? d.placeX : placeXDefault,
      isOutdoor: isFn(d.isOutdoor) ? d.isOutdoor : () => !!d.outdoor,
      ground: isFn(d.ground) ? d.ground : () => levels[0].floorY,
      roofLine: isFn(d.roofLine) ? d.roofLine : () => null,
    });
    built.set(d, L);
    return L;
  }

  // ---------------------------------------------------------------------------
  // Registry: Kern-Orte (PS.Loc.define, nur Kernpacks: 'zuhause' aus dem Grundhaus) und Pack-Orte aus
  // PS.R.locations (vor der Aktivierung aus den registrierten Packs). Kern-Orte zählen nicht zur Grenze
  // PS.LIMITS.locs der Pack-Orte (so prüft es test/core/packs.test.js, Fundament).
  const coreDefs = Object.create(null);
  const coreOrder = [];
  function define(d, owner) {
    if (!d || typeof d.id !== 'string') return null;
    if (!coreDefs[d.id]) {
      coreDefs[d.id] = d;
      coreOrder.push({ id: d.id, owner: owner || null });
    }
    return build(coreDefs[d.id]);
  }
  function defOf(id) {
    const R = PS.R && PS.R.locations;
    if (R && R[id]) return R[id];
    if (coreDefs[id]) return coreDefs[id];
    if (!PS.Packs || PS.Packs.activated()) return null;
    for (const p of PS.Packs.list()) {
      const d = PS.Packs.def(p.id);
      for (const l of (d && d.locations) || EMPTY) if (l && l.id === id) return l;
    }
    return null;
  }
  function allDefs() {
    const out = coreOrder.map((c) => coreDefs[c.id]);
    const R = PS.R && PS.R.locations;
    if (PS.Packs && !PS.Packs.activated()) {
      for (const p of PS.Packs.list()) {
        for (const l of (PS.Packs.def(p.id) || {}).locations || EMPTY) if (l && l.id && !coreDefs[l.id]) out.push(l);
      }
    } else if (R) {
      for (const k of Object.keys(R)) if (!coreDefs[k]) out.push(R[k]);
    }
    return out;
  }

  function get(id) {
    const d = defOf(id == null ? Loc.home : id);
    return d ? build(d) : null;
  }

  // Orts-Id einer Entität (Figur, Tier, Objekt): e.loc, wenn es den Ort gibt, sonst das Zuhause
  function locId(e) {
    const id = e && e.loc;
    return id && defOf(id) ? id : Loc.home;
  }

  function list(opts) {
    const all = allDefs().map((d, i) => ({ L: build(d), i }))
      .sort((a, b) => a.L.order - b.L.order || a.i - b.i).map((x) => x.L);
    const out = [];
    for (const L of all) if (!(opts && opts.groups) || isMain(L.id)) out.push(L.id);
    return out;
  }

  // Hauptort: kein group, group = eigene id, oder der genannte Hauptort fehlt
  function isMain(id) {
    const L = get(id);
    return !!L && (!L.group || L.group === L.id || !get(L.group));
  }
  function groupOf(id) {
    const L = get(id);
    if (!L) return null;
    return isMain(id) ? L.id : L.group;
  }
  // Für die Ortsleiste: je Gruppe ein Eintrag (Hauptort zuerst), in list()-Reihenfolge
  function groups() {
    const out = [], idx = {};
    for (const id of list()) {
      const g = groupOf(id);
      if (idx[g] == null) { idx[g] = out.length; out.push({ id: g, members: [] }); }
      out[idx[g]].members.push(id);
    }
    for (const g of out) {
      const i = g.members.indexOf(g.id);
      if (i > 0) { g.members.splice(i, 1); g.members.unshift(g.id); }
    }
    return out;
  }

  // ---------------------------------------------------------------------------
  // Entitäten, Grenzen
  const isChar = (S, e) => !!S && Array.isArray(S.chars) && S.chars.indexOf(e) >= 0;
  const petList = (S) => (PS.Pets && isFn(PS.Pets.list) ? PS.Pets.list(S) : EMPTY);
  function entity(S, id) {
    const c = S.chars && S.chars.find((x) => x.id === id);
    if (c) return c;
    return (PS.Pets && isFn(PS.Pets.find) && PS.Pets.find(S, id)) || null;
  }
  const findObj = (S, id) => (id == null ? null : S.objects.find((o) => o.id === id) || null);
  const travelling = (e) => (e.mode === 'travel' && e.travel) || null;
  const isAway = (e) => { const tr = travelling(e); return !!tr && tr.phase === 'away'; };
  // Zählt e für den Ort loc? Wer dort ist (auch auf dem Weg hinaus oder hindurch) und wer dorthin reist.
  // So bleiben auch kurz Durchreisende unter der Grenze (siehe arrive: voller Zwischenort → unsichtbar weiter).
  const countsSelf = (e, loc) => { const tr = travelling(e); return (!!tr && tr.to === loc) || (locId(e) === loc && !isAway(e)); };
  // Wer auf dem Arm einer Figur (oder eines Tiers) ist, zählt dort, wo der Träger zählt: reist sie mit dem Kleinkind
  // heim, ist es für das Ziel schon belegt (sonst passte eine weitere Figur hinein, Grenze je Ort).
  function countsFor(e, loc, S) {
    if (S && e.mode === 'carried' && e.carrier && e.carrier.id) {
      const h = entity(S, e.carrier.id);
      if (h && h !== e) return countsSelf(h, loc);
    }
    return countsSelf(e, loc);
  }
  const entsOf = (S, what) => (what === 'pets' ? petList(S) : S.chars || EMPTY);

  /**
   * Belegung eines Ortes für die Grenzen: Figuren (what 'chars', Standard) bzw. Tiere ('pets'), die dort sind
   * oder dorthin reisen. @returns {number}
   */
  function count(S, loc, what) {
    let n = 0;
    for (const e of entsOf(S, what)) if (countsFor(e, loc, S)) n++;
    return n;
  }
  /** Wer gerade sichtbar in einem Ort ist (ohne Ankommende und Unterwegs), z. B. Punkte der Ortsleiste. */
  function present(S, loc, what) {
    let n = 0;
    for (const e of entsOf(S, what)) if (!isAway(e) && locId(e) === loc) n++;
    return n;
  }

  // Bewohner (hd-8): Wer in sein eigenes Zuhause kommt, zählt nicht gegen die Grenze je Ort (Gäste schon).
  const heimkehr = (S, e, to) => isChar(S, e) && ('home' in e ? e.home : Loc.home) === to;
  // Passen n Figuren und m Tiere noch hinein? Danach der Filter travelAllowed je Entität.
  // Optionaler Grund nur beim echten Reiseversuch (kein zweiter Pack-Filter-Aufruf).
  function denied(opts, reason) {
    if (opts && isFn(opts.onDenied)) opts.onDenied(reason);
    return false;
  }
  function roomFor(S, ents, to, opts) {
    let nc = 0, np = 0;
    for (const e of ents) {
      if (countsFor(e, to, S)) continue;
      if (isChar(S, e)) { if (!heimkehr(S, e, to)) nc++; } else np++;
      // wer auf dem Arm getragen wird, kommt mit (Grenze je Ort)
      for (const r of S.chars || EMPTY) if (r.mode === 'carried' && r.carrier && r.carrier.id === e.id && !countsFor(r, to, S) && !heimkehr(S, r, to)) nc++;
      for (const r of petList(S)) if (r.mode === 'carried' && r.carrier && r.carrier.id === e.id && !countsFor(r, to, S)) np++;
    }
    const LIM = PS.LIMITS;
    if (nc && count(S, to, 'chars') + nc > LIM.charsPerLoc) return denied(opts, 'voll');
    if (np && count(S, to, 'pets') + np > LIM.petsPerLoc) return denied(opts, 'voll');
    for (const e of ents) if (!PS.filter('travelAllowed', true, { S, e, to })) return denied(opts, 'gesperrt');
    return true;
  }
  // ---------------------------------------------------------------------------
  // Ausflüge (Kernpflege K4/K13)
  const BIG = ['teen', 'erwachsen', 'senior'];
  const SMALL = ['baby', 'kleinkind', 'kind'];
  const stageOf = (c) => c.stage || 'erwachsen';
  const homeGroupOf = (c) => groupOf(c && typeof c.home === 'string' && get(c.home) ? c.home : Loc.home) || Loc.home;
  // Gruppe, in der e gerade ist oder in die es unterwegs ist
  function groupNow(e) {
    const tr = travelling(e);
    return groupOf(tr && tr.to && get(tr.to) ? tr.to : locId(e));
  }
  function kernSetting(key, d) {
    const v = PS.Settings && isFn(PS.Settings.get) ? PS.Settings.get('kern', key) : undefined;
    return v === undefined ? d : v;
  }
  function kernTune(key, d) {
    const p = PS.Packs && isFn(PS.Packs.def) ? PS.Packs.def('kern') : null;
    const v = p && p.tune ? p.tune[key] : undefined;
    return typeof v === 'number' && isFinite(v) ? v : d;
  }
  // ---------------------------------------------------------------------------
  // Aufsicht (Welle B5, plan/03 §6.1 „kein Kind allein“): Kleine = baby, kleinkind, kind; Große = teen, erwachsen,
  // senior. Aufsicht sind Große mit eigenem Zuhause (home ≠ null: Bewohner, Oma, Nachbarn), denn deren Weggehen prüft
  // der Kern. Gäste (home null) gehen über PS.Life.leave ohne Prüfung und zählen nur, wenn opts.gaeste.
  const isBig = (c) => BIG.indexOf(stageOf(c)) >= 0;
  const isSmall = (c) => SMALL.indexOf(stageOf(c)) >= 0;
  const isGuest = (c) => !!c && 'home' in c && c.home == null;
  // Gruppe einer Figur jetzt (getragene: die ihres Trägers)
  function groupHere(S, c) {
    if (c.mode === 'carried' && c.carrier && c.carrier.id) {
      const h = entity(S, c.carrier.id);
      if (h && h !== c && h.mode !== 'carried') return groupNow(h);
    }
    return groupNow(c);
  }
  /**
   * Sind in der Ortsgruppe g Kleine ohne Große (auch wer dorthin unterwegs ist)?
   * @param {{ohne?: object[], gaeste?: boolean, familie?: string}} [opts]  ohne: zählen nicht (die gerade gehen);
   *   gaeste: Gäste zählen als Aufsicht; familie: nur Kleine (keine Gäste), deren Zuhause in dieser Ortsgruppe liegt
   * @returns {boolean}
   */
  function kleineAllein(S, g, opts) {
    if (!S || !Array.isArray(S.chars) || g == null) return false;
    const ohne = (opts && opts.ohne) || EMPTY, gaeste = !!(opts && opts.gaeste), fam = opts && opts.familie;
    let small = 0;
    for (const c of S.chars) {
      if (ohne.indexOf(c) >= 0 || groupHere(S, c) !== g) continue;
      if (c.mode === 'carried' && c.carrier && ohne.some((o) => o.id === c.carrier.id)) continue;   // reist mit
      if (isBig(c)) { if (!c._leave && (gaeste || !isGuest(c))) return false; }
      else if (isSmall(c) && (fam == null || (!isGuest(c) && homeGroupOf(c) === fam))) small++;
    }
    return small > 0;
  }
  // Ist eine Große mit Zuhause in hg (keine Gäste) in der Ortsgruppe g oder auf dem Weg dorthin?
  function famBigIn(S, g, hg) {
    for (const c of S.chars) if (isBig(c) && !isGuest(c) && !c._leave && homeGroupOf(c) === hg && groupHere(S, c) === g) return true;
    return false;
  }
  // Nacht für Ausflüge: Dämmerung bis Morgen (Tageslicht unter 0,35, wie kern:heimweg, oder 21–6 Uhr)
  function nightNow(S) {
    if (!PS.Cal || typeof S.clock !== 'number') return false;
    return PS.Cal.daylight(S) < 0.35 || PS.Cal.phase(S) === 'nacht';
  }

  /**
   * Darf diese Gruppe (Figuren) von sich aus nach to? Für Wege, die das Kind befohlen hat, gilt die Regel nicht.
   * opts.alltag (Kita, Arbeit, Abholen): kein Elternschalter, kein Takt, auch nachts, kein _kernAusflug; die Regeln
   * „kein Kind allein“ gelten trotzdem.
   * @returns {boolean}
   */
  function excursionOk(S, ents, to, opts) {
    if (!S || !Array.isArray(S.chars) || (opts && opts.fromUser) || S._kernWunsch) return true;
    // Beim freien Rollenspiel bleibt die eigene Familie dort, wo das Kind sie hingestellt hat.
    // Ein vom Kind ausdrücklich gestarteter Ring-Befehl (_kernWunsch) bleibt erlaubt.
    if (PS.Regie && ents.some((e) => isChar(S, e) && PS.Regie.controls(S, e) && locId(e) !== to)) return false;
    const chars = ents.filter((e) => isChar(S, e));
    if (!chars.length) return true;
    const alltag = !!(opts && opts.alltag);
    const toG = groupOf(to);
    const home = groupOf(Loc.home);
    let excursion = false;
    const bigWith = chars.some(isBig);
    const left = [];                     // [Ortsgruppe, Familie oder null] die Große verlassen
    for (const c of chars) {
      const fromG = groupOf(locId(c));
      if (fromG === toG) continue;
      const hg = homeGroupOf(c), big = isBig(c);
      // B5: Kein Kind allein unterwegs: Kleine reisen von selbst nur mit einer Großen in der Gruppe (tagsüber auch zu
      // einer Großen ihres Zuhauses, die schon am Ziel ist, z. B. zu Papa auf den Hügel)
      if (!big && isSmall(c) && !bigWith && (nightNow(S) || !famBigIn(S, toG, hg))) return false;
      if (toG !== hg) {
        if (!alltag) {
          if (kernSetting('ausfluege', true) === false) return false;
          if (!PS.filter('ausflugErlaubt', true, { S, c, to })) return false;
          if (nightNow(S)) return false;                 // B5: nachts keine Ausflüge, nur heim
          excursion = true;
        }
        // B5: Große mit Zuhause ziehen nicht weiter, solange daheim Kleine allein sind (heim geht immer)
        if (big && !isGuest(c) && fromG !== hg && kleineAllein(S, hg, { ohne: chars })) return false;
      }
      if (!big) continue;
      if (fromG === home || fromG === hg) left.push([fromG, null]);
      else left.push([fromG, hg]);                        // fremder Ort: die eigenen Kleinen nicht allein lassen
    }
    // Kein Kind allein zu Hause (03 §6.1): Gäste zählen nicht als Aufsicht. An einem fremden Ort bleiben die Kleinen
    // der eigenen Familie nicht ohne irgendeine Große zurück.
    for (const [g, fam] of left) {
      if (fam == null ? kleineAllein(S, g, { ohne: chars }) : kleineAllein(S, g, { ohne: chars, gaeste: true, familie: fam })) return false;
    }
    if (excursion) {
      const gap = kernTune('ausflugAbstand', 90);
      const now = num(S.gameTime, num(S.time, 0));
      if (S._kernAusflugT != null && now - S._kernAusflugT < gap && now >= S._kernAusflugT) return false;
      for (const c of S.chars) {
        if (chars.indexOf(c) < 0 && c._kernAusflug && groupNow(c) !== homeGroupOf(c)) return false;
      }
    }
    return true;
  }
  // Nach dem Aufbruch: Takt merken (nur echte Ausflüge ohne fromUser; Alltagswege mit opts.alltag zählen nicht)
  function markExcursion(S, ents, to, opts) {
    if (!S || (opts && opts.fromUser) || S._kernWunsch) return;
    const toG = groupOf(to), alltag = !!(opts && opts.alltag);
    let any = false;
    for (const e of ents) {
      if (!isChar(S, e)) continue;
      if (toG === homeGroupOf(e)) delete e._kernAusflug;
      else if (!alltag) { e._kernAusflug = true; any = true; }
    }
    if (any) S._kernAusflugT = num(S.gameTime, num(S.time, 0));
  }

  /** Darf e nach to (Grenzen je Ort, Filter travelAllowed)? */
  function canEnter(S, e, to) { return typeof to === 'string' && !!get(to) && roomFor(S, [e], to); }

  // Freundlich ablehnen: Figur winkt und bleibt, kein Fehlerton
  function refuse(S, e) {
    if (isChar(S, e)) e.emote = { kind: 'wave', t: 0, dur: 1.0 };
  }

  // ---------------------------------------------------------------------------
  // Portale (KW4) und Ortsgraph
  /** Portal eines Objekts bzw. Typs: { to, arriveAt, dur, pick } oder null (Typ-Feld portal, Kurzform use.travel) */
  function portalOf(o) {
    if (!o) return null;
    const t = typeof o === 'string' ? typeOf(o) : o.type ? typeOf(o.type) : o;
    const p = t.portal || (t.use && t.use.travel) || null;
    if (!p) return null;
    if (typeof p === 'string') return { to: p, arriveAt: null, dur: null, pick: false };
    return { to: typeof p.to === 'string' ? p.to : null, arriveAt: p.arriveAt || null, dur: num(p.dur, null), pick: !!p.pick };
  }

  // Kanten eines Ortes: Portale (Objekte in S, ohne S die Platzierungen), dann Straße bzw. Hauptort
  function neighbors(id, S) {
    const out = [];
    const add = (to) => { if (to !== id && out.indexOf(to) < 0 && get(to)) out.push(to); };
    if (S && S.objects) {
      for (const o of S.objects) {
        if (o.travel || locId(o) !== id) continue;
        const p = portalOf(o);
        if (p && p.to && !p.pick) add(p.to);
      }
    } else if (PS.R && PS.R.placements) {
      for (const pl of PS.R.placements) {
        if (pl.loc !== id || !pl.type) continue;
        const p = portalOf(pl.type);
        if (p && p.to && !p.pick) add(p.to);
      }
    }
    if (isMain(id)) {
      for (const o of list()) if (o !== id && (isMain(o) || groupOf(o) === id)) add(o);
    } else {
      add(groupOf(id));
    }
    return out;
  }

  /**
   * Weg im Ortsgraphen (Breitensuche). S (optional): Portal-Objekte des Spielstands statt der Platzierungen.
   * @returns {string[]|null} Orte von from bis to, null = kein Weg
   */
  function path(from, to, S) {
    if (typeof from !== 'string' || typeof to !== 'string' || !get(from) || !get(to)) return null;
    if (from === to) return [from];
    const prev = {};
    prev[from] = null;
    const queue = [from];
    while (queue.length) {
      const cur = queue.shift();
      for (const n of neighbors(cur, S)) {
        if (n in prev) continue;
        prev[n] = cur;
        if (n === to) {
          const out = [to];
          for (let p = cur; p != null; p = prev[p]) out.unshift(p);
          return out;
        }
        queue.push(n);
      }
    }
    return null;
  }

  // Ziel in einem Ort auflösen: Objekt-Id, Typname, Hotspot-Id; sonst null
  function spotOf(S, L, ref) {
    if (!ref) return null;
    let o = null;
    for (const x of S.objects) {
      if (x.held || x.travel || locId(x) !== L.id) continue;
      if (x.id === ref) { o = x; break; }
      if (!o && x.type === ref) o = x;
    }
    if (o) return { level: o.level, x: L.clampX(o.level, o.x + typeOf(o.type).w / 2), objId: o.id };
    for (const h of L.hotspots) if (h.id === ref) return { level: h.level, x: L.clampX(h.level, (h.x0 + h.x1) / 2) };
    return null;
  }
  // Portal-Objekt in Ort `at`, das nach `to` führt (das nächste zu x, wenn mehrere)
  function portalTo(S, at, to, level, x) {
    const L = get(at);
    let best = null, bestD = Infinity;
    for (const o of S.objects) {
      if (o.held || o.travel || locId(o) !== at) continue;
      const p = portalOf(o);
      if (!p || p.to !== to) continue;
      const d = level == null ? 0 : L.distance(level, x, o.level, o.x);
      if (d < bestD) { bestD = d; best = o; }
    }
    return best;
  }

  // ---------------------------------------------------------------------------
  // Gehen entlang e.route im Ort der Entität (wie PS.Sim._internal.stepRoute, aber mit Treppen-Graph)
  /** Ein Schritt entlang e.route. @returns {boolean} Ziel erreicht */
  function walk(e, dt, speed) {
    const step = e.route && e.route[0];
    if (!step) return true;
    const L = Loc.of(e);
    if (step.kind === 'walk') {
      const dx = step.x - e.x;
      if (Math.abs(dx) <= speed * dt) {
        e.x = step.x;
        e.route.shift();
      } else {
        e.x += Math.sign(dx) * speed * dt;
        e.dir = Math.sign(dx);
      }
      e.y = L.floorY(e.level);
    } else {
      const s = L.stairFor(step);
      if (!s) { e.level = step.to; e.y = L.floorY(e.level); e.route.shift(); return e.route.length === 0; }
      e.stairT = Math.min(1, (e.stairT || 0) + (dt * speed * 0.72) / s.len);
      const fromA = step.from === s.a.level;
      const p = L.stairPos(s, fromA ? e.stairT : 1 - e.stairT);
      e.dir = (fromA ? 1 : -1) * (Math.sign(s.b.x - s.a.x) || 1);
      e.x = p.x;
      e.y = p.y;
      if (e.stairT >= 1) {
        e.level = step.to;
        e.y = L.floorY(e.level);
        e.stairT = 0;
        e.route.shift();
      }
    }
    return e.route.length === 0;
  }

  /** Lauftempo (px/s): Figuren nach Lebensphase (Filter walkSpeed), Tiere nach Tierart (Katze 26) */
  function speedOf(S, e) {
    if (isChar(S, e)) {
      if (PS.Sim && isFn(PS.Sim.walkSpeed)) return PS.Sim.walkSpeed(S, e);   // Maße × Zustände, Filter walkSpeed
      const m = PS.Life && isFn(PS.Life.metrics) ? PS.Life.metrics(e) : null;
      return PS.filter('walkSpeed', m && typeof m.speed === 'number' ? m.speed : 30, { S, c: e });
    }
    const sp = PS.R && PS.R.species && PS.R.species[e.species];
    return sp && typeof sp.speed === 'number' ? sp.speed : 26;
  }

  // ---------------------------------------------------------------------------
  // Reisen
  // Was die Entität gerade tut, sauber beenden (Plätze freigeben, Gespräch beenden …)
  function stopActivity(S, e) {
    const I = PS.Sim && PS.Sim._internal;
    if (isChar(S, e) && I && isFn(I.cancel)) I.cancel(S, e);
    e.route = [];
    e.goal = null;
    e.stairT = 0;
    if (e.mode === 'held' || e.mode === 'fall') {
      const L = Loc.of(e);
      const at = L.landing(e.x, e.y);
      e.level = at.level;
      e.x = at.x;
      e.vy = 0;
      e.dropBed = false;
    }
    e.y = Loc.of(e).floorY(e.level);
  }

  function begin(S, e, to, opts, group) {
    const from = locId(e);
    stopActivity(S, e);
    e.mode = 'travel';
    e.travel = {
      from, to, next: null, phase: 'walk', t: 0, dur: TRAVEL_TIME, exit: null, arrive: null,
      via: opts.via || null, arriveAt: opts.arriveAt || null, durOpt: num(opts.dur, null),
      moveVia: !!opts.moveVia, fromUser: !!opts.fromUser, then: opts.then || null,
      group: group ? group.id : null, slot: group ? group.slot : 0, size: group ? group.size : 1,
    };
    planHop(S, e);
    PS.emit('travelStart', { S, e, from, to, via: opts.via || null, fromUser: !!opts.fromUser, group: group ? group.id : null });
  }

  // Nächsten Abschnitt planen: Ausgang (via, Portal, entry) im aktuellen Ort, Ankunftsstelle im nächsten
  function planHop(S, e) {
    const tr = e.travel, cur = locId(e);
    const L = get(cur);
    let next = null, exit = null, arrive = null, dur = TRAVEL_TIME;
    const via = tr.via && cur === tr.from ? findObj(S, tr.via) : null;
    if (via && locId(via) === cur) {
      next = tr.to;
      const p = portalOf(via);
      exit = { level: via.level, x: L.clampX(via.level, via.x + typeOf(via.type).w / 2), objId: via.id };
      if (p && p.dur != null) dur = p.dur;
      arrive = tr.arriveAt || (p && p.to === next ? p.arriveAt : null);
    } else {
      const way = path(cur, tr.to, S);
      if (!way || way.length < 2) { endTravel(S, e); return; }
      next = way[1];
      const portal = portalTo(S, cur, next, e.level, e.x);
      if (portal) {
        const p = portalOf(portal);
        exit = { level: portal.level, x: L.clampX(portal.level, portal.x + typeOf(portal.type).w / 2), objId: portal.id };
        if (p.dur != null) dur = p.dur;
        arrive = p.arriveAt;
      } else {
        exit = { level: L.entry.level, x: L.clampX(L.entry.level, L.entry.x), objId: null };
      }
      if (next === tr.to && tr.arriveAt) arrive = tr.arriveAt;
    }
    if (cur === tr.from && tr.durOpt != null) dur = tr.durOpt;
    // Gruppen stehen nebeneinander am Ausgang
    if (tr.size > 1) exit.x = L.clampX(exit.level, exit.x + (tr.slot - (tr.size - 1) / 2) * 7);
    tr.next = next;
    tr.exit = exit.objId;
    tr.arrive = arrive;
    tr.dur = Math.max(0, dur);
    tr.phase = 'walk';
    tr.t = 0;
    e.route = L.route(e.level, e.x, exit.level, exit.x);
    e.stairT = 0;
  }

  /**
   * Ein Tick einer Entität im Modus travel (Naht A → D aus PS.Sim.tickOnce, Tiere aus PS.Pets.update).
   * dt = Spielzeit, realDt = echte Zeit: Die Phase walk einer Reise, die das Kind befohlen hat (fromUser), läuft
   * mit max(dt, realDt) (auch in der Pause, wie Wege mit goal.fromUser im Kern); away zählt Spielzeit.
   */
  function tickTravel(S, e, dt, realDt) {
    if (!e || e.mode !== 'travel') return;
    const tr = e.travel;
    if (!tr || !get(tr.to)) { endTravel(S, e); return; }
    if (tr.phase === 'walk') {
      const v = speedOf(S, e);
      const wdt = tr.fromUser && typeof realDt === 'number' && realDt > dt ? realDt : dt;
      if (!(v > 0)) e.route = [];
      if (walk(e, wdt, v > 0 ? v : 0)) {
        if (tr.group) { tr.phase = 'wait'; departGroup(S, tr.group); }
        else leave(S, e);
      }
    } else if (tr.phase === 'wait') {
      departGroup(S, tr.group);
    } else {
      tr.t += dt;
      if (tr.t >= tr.dur) arrive(S, e);
    }
  }

  function members(S, group) {
    const out = [];
    for (const e of S.chars) if (e.mode === 'travel' && e.travel && e.travel.group === group) out.push(e);
    for (const e of petList(S)) if (e.mode === 'travel' && e.travel && e.travel.group === group) out.push(e);
    return out;
  }
  // Gruppe fährt ab, sobald alle Mitglieder am Ausgang warten (wer herausgenommen wurde, zählt nicht mehr)
  function departGroup(S, group) {
    const list = members(S, group);
    for (const m of list) if (m.travel.phase === 'walk') return;
    let moved = false;
    for (const m of list) {
      if (m.travel.phase !== 'wait') continue;
      if (!moved && m.travel.moveVia && m.travel.via) {
        const o = findObj(S, m.travel.via);
        if (o && !o.travel) {
          o.travel = { to: m.travel.next, phase: 'away' };
          // Wer nicht mitfährt, aber hinläuft oder darauf sitzt, verliert den Platz (wie PS.World.moveObject)
          const I = PS.Sim && PS.Sim._internal;
          if (I) {
            for (const c of S.chars) {
              if (c.mode === 'travel') continue;
              if (c.mode === 'use' && c.use && c.use.objId === o.id) I.finishUse(S, c, true);
              if ((c.goal && c.goal.objId === o.id) || (c.dropUse && c.dropUse.objId === o.id)) I.cancel(S, c);
            }
          }
        }
        moved = true;
      }
      leave(S, m);
    }
  }

  function leave(S, e) {
    const tr = e.travel;
    tr.phase = 'away';
    tr.t = 0;
    e.route = [];
    PS.emit('locationLeave', { S, e, from: locId(e), to: tr.next, via: tr.via });
  }

  // Ankunftsstelle: via-Objekt (moveVia), arriveAt, Gegen-Portal, sonst entry
  function arrivalSpot(S, L, tr, from) {
    if (tr.moveVia && tr.via) {
      const o = findObj(S, tr.via);
      if (o && locId(o) === L.id && !o.travel) {
        const t = typeOf(o.type);
        const seat = Array.isArray(t.seats) && t.seats[tr.slot];
        return { level: o.level, x: L.clampX(o.level, o.x + (seat ? num(seat.dx, t.w / 2) : t.w / 2)), seat: !!seat };
      }
    }
    const s = spotOf(S, L, tr.arrive);
    if (s) return s;
    const back = portalTo(S, L.id, from, null, null);
    if (back) return { level: back.level, x: L.clampX(back.level, back.x + typeOf(back.type).w / 2) };
    return { level: L.entry.level, x: L.clampX(L.entry.level, L.entry.x) };
  }

  // via-Objekt am Ziel abstellen (moveVia): an arriveAt, am Gegen-Portal oder am entry
  function moveVia(S, o, L, tr, from) {
    const t = typeOf(o.type);
    const s = spotOf(S, L, tr.arrive === o.id ? null : tr.arrive) ||
      { level: L.entry.level, x: L.clampX(L.entry.level, L.entry.x) };
    o.loc = L.id;
    o.level = s.level;
    o.x = U.clamp(Math.round(s.x - t.w / 2), 0, Math.max(0, L.width - t.w));
    o.occ = null;
    delete o.travel;
    PS.emit('objectMoved', { S, o, reason: 'reise', from });
  }

  function arrive(S, e) {
    const tr = e.travel, from = locId(e), next = tr.next;
    const L = get(next);
    if (!L) { endTravel(S, e); return; }
    if (tr.moveVia && tr.via) {
      const o = findObj(S, tr.via);
      if (o && o.travel) moveVia(S, o, L, tr, from);
    }
    // Zwischenort voll (Grenze je Ort)? Dann unsichtbar hindurch, ohne dort zu stehen.
    const pass = next !== tr.to && count(S, next, isChar(S, e) ? 'chars' : 'pets') >=
      (isChar(S, e) ? PS.LIMITS.charsPerLoc : PS.LIMITS.petsPerLoc);
    const at = arrivalSpot(S, L, tr, from);
    let x = at.x;
    if (tr.size > 1 && !at.seat) x = L.clampX(at.level, x + (tr.slot - (tr.size - 1) / 2) * 7);
    e.loc = next;
    e.level = at.level;
    e.x = x;
    e.y = L.floorY(at.level);
    e.route = [];
    e.stairT = 0;
    PS.emit('locationEnter', { S, e, from, to: next, via: tr.via });
    if (e.mode !== 'travel' || e.travel !== tr) return;      // ein Abonnent hat übernommen
    if (next === tr.to) { endTravel(S, e); return; }
    tr.via = null;
    planHop(S, e);
    if (pass && e.travel === tr && tr.phase === 'walk') {
      const last = e.route[e.route.length - 1];
      if (last) { e.level = last.level; e.x = last.x; e.y = L.floorY(last.level); }
      leave(S, e);
    }
  }

  // Reise beenden: Figuren stehen, Tiere sitzen; opts.then (JSON) läuft danach weiter (walkTo über Ortsgrenzen)
  function endTravel(S, e) {
    const tr = e.travel || null;
    delete e.travel;
    const L = Loc.of(e);
    e.route = [];
    e.stairT = 0;
    if (L.levels[e.level] == null) e.level = L.entry.level;
    e.y = L.floorY(e.level);
    const then = tr && tr.then;
    if (isChar(S, e)) {
      e.mode = 'idle';
      e.idleT = 0;
      e.autoWait = 2;
      if (tr && tr.fromUser) e.cmdT = 0;
    } else {
      e.mode = 'sit';
      e.wait = 2;
    }
    if (then && typeof then === 'object' && then.x != null && locId(e) === (tr.to || locId(e))) {
      const level = L.levels[then.level] ? then.level : e.level;
      e.route = L.route(e.level, e.x, level, then.x);
      e.goal = then.goal || null;
      e.mode = 'walk';
    }
  }

  // Umlenken während einer Reise: neues Ziel, im Gehen neu planen; unterwegs (away) erst am nächsten Ort
  function redirect(S, e, to, opts) {
    const tr = e.travel;
    if (tr.to === to) return true;
    if (!(opts && opts.fromUser) && !S._kernWunsch && PS.Regie && isChar(S, e) && PS.Regie.controls(S, e)) return denied(opts, 'gesperrt');
    if (!roomFor(S, [e], to, opts)) { refuse(S, e); return false; }
    tr.to = to;
    tr.arriveAt = opts.arriveAt || null;
    tr.then = opts.then || null;
    tr.fromUser = tr.fromUser || !!opts.fromUser;
    tr.group = null;                     // eigenes Ziel: wartet nicht mehr auf die Gruppe
    tr.slot = 0;
    tr.size = 1;
    if (tr.phase === 'away') return true;
    if (locId(e) === to) { endTravel(S, e); return true; }
    tr.via = null;
    planHop(S, e);
    return true;
  }

  /**
   * Reise an einen anderen Ort: zum Ausgang gehen (entry, Portal oder opts.via), Modus travel (unsichtbar,
   * TRAVEL_TIME bzw. portal.dur/opts.dur), am entry, an opts.arriveAt oder am Gegen-Portal des Ziels erscheinen.
   * Ein voller Ort (Grenzen je Ort, Filter travelAllowed) lehnt freundlich ab: e winkt und bleibt.
   * @param {object} e  Figur oder Tier
   * @param {string} to  Orts-Id
   * @param {{via?: string, arriveAt?: string, dur?: number, fromUser?: boolean,
   *          then?: {level: number, x: number, goal?: object}}} [opts]
   * @returns {boolean} Reise begonnen
   */
  function travel(S, e, to, opts) {
    opts = opts || {};
    if (!S || !e || typeof to !== 'string' || !get(to)) return denied(opts, 'fehlt');
    if (e.mode === 'carried') return denied(opts, 'getragen');
    if (e.mode === 'travel' && e.travel) return redirect(S, e, to, opts);
    const from = locId(e);
    if (from === to) return denied(opts, 'hier');
    if (opts.via) {
      const o = findObj(S, opts.via);
      if (!o || locId(o) !== from || o.travel) return denied(opts, 'weg');
    } else if (!path(from, to, S)) return denied(opts, 'weg');
    if (!excursionOk(S, [e], to, opts)) { refuse(S, e); return denied(opts, 'aufsicht'); }
    if (!roomFor(S, [e], to, opts)) { refuse(S, e); return false; }
    begin(S, e, to, opts, null);
    markExcursion(S, [e], to, opts);
    return true;
  }

  /**
   * Gemeinsame Reise: alle gehen zum Ausgang (opts.via: dieses Objekt), warten aufeinander und reisen zusammen.
   * moveVia: das via-Objekt wechselt mit den Ort (Auto mit Insassen, Sitze aus type.seats); es steht am Ziel an
   * arriveAt bzw. am entry. Getragene (Modus carried) reisen mit ihrem Halter (Spur E).
   * @param {string[]} ids  Figuren und Tiere
   * @param {{via?: string, arriveAt?: string, moveVia?: boolean, dur?: number, fromUser?: boolean}} [opts]
   * @returns {boolean} begonnen
   */
  function travelGroup(S, ids, to, opts) {
    opts = opts || {};
    if (!S || !Array.isArray(ids) || typeof to !== 'string' || !get(to)) return denied(opts, 'fehlt');
    const ents = [];
    let reason = 'fehlt';
    for (const id of ids) {
      const e = entity(S, id);
      if (!e || ents.indexOf(e) >= 0) continue;
      if (e.mode === 'carried') { reason = 'getragen'; continue; }
      if (e.mode === 'travel') { reason = 'unterwegs'; continue; }
      if (locId(e) === to) { reason = 'hier'; continue; }
      ents.push(e);
    }
    if (!ents.length) return denied(opts, reason);
    const via = opts.via ? findObj(S, opts.via) : null;
    if (opts.via && (!via || via.travel)) return denied(opts, 'weg');
    for (const e of ents) {
      if (via ? locId(e) !== locId(via) : !path(locId(e), to, S)) return denied(opts, 'weg');
    }
    if (!excursionOk(S, ents, to, opts)) { for (const e of ents) refuse(S, e); return denied(opts, 'aufsicht'); }
    if (!roomFor(S, ents, to, opts)) { for (const e of ents) refuse(S, e); return false; }
    const group = { id: ents.map((e) => e.id).join('+') + '>' + to, slot: 0, size: ents.length };
    for (let i = 0; i < ents.length; i++) {
      group.slot = i;
      begin(S, ents[i], to, opts, group);
    }
    markExcursion(S, ents, to, opts);
    return true;
  }

  /**
   * Durch ein Portal-Objekt reisen (Antippen mit ausgewählter Figur, Figur aufs Portal fallen lassen).
   * portal.pick: das Pack wählt das Ziel (opts.to), sonst portal.to.
   * @param {{to?: string, fromUser?: boolean}} [opts]
   * @returns {boolean} Reise begonnen
   */
  function usePortal(S, e, o, opts) {
    const p = portalOf(o);
    const to = (opts && opts.to) || (p && p.to);
    if (!p || !to) return false;
    return travel(S, e, to, { via: o.id, arriveAt: p.arriveAt, dur: p.dur, fromUser: !!(opts && opts.fromUser) });
  }

  // ---------------------------------------------------------------------------
  // Hotspots, Sichtbarkeit
  /** Hotspot eines Ortes an (x, y) (großzügig, pad Standard 4 px) oder null */
  function hotspotAt(loc, x, y, pad) {
    const L = get(loc);
    return L ? L.hotspotAt(x, y, pad) : null;
  }
  /** Antippen einer festen Stelle: sendet hotspotTapped {S, loc, hotspot}. @returns {object|null} der Hotspot */
  function tapHotspot(S, loc, x, y) {
    const id = loc == null ? Loc.home : loc;
    const h = hotspotAt(id, x, y);
    if (h) PS.emit('hotspotTapped', { S, loc: id, hotspot: h });
    return h;
  }
  /**
   * Wird e (Figur, Tier, Objekt) im Ort loc gezeichnet und getroffen? Unterwegs (away) nirgends. Getragene
   * (Modus carried) sind sichtbar, wo ihr Halter sichtbar ist, sobald Spur E PS.Life.holderOf(S, e) anbietet.
   * @param {object} [S]  Zustand (sonst PS.state), nur für Getragene
   */
  function visibleIn(e, loc, S, depth) {
    if (!e) return false;
    if (e.travel && e.travel.phase === 'away' && (e.mode === 'travel' || e.mode === undefined)) return false;
    if (e.mode === 'carried' && PS.Life && isFn(PS.Life.holderOf) && (depth || 0) < 4) {
      const h = PS.Life.holderOf(S || PS.state, e);
      if (h && h !== e) return visibleIn(h, loc, S, (depth || 0) + 1);
    }
    return locId(e) === (loc == null ? Loc.home : loc);
  }

  const Loc = (PS.Loc = {
    home: 'zuhause',
    TRAVEL_TIME,
    build,
    /**
     * Kern-Ort festlegen (nur Kernpacks beim Laden, heute 'zuhause' aus 00-grundhaus/30-haus.js); Pack-Orte
     * kommen über das Pack-Feld locations. @returns {object|null} L
     */
    define,
    /** Pack, das einen Ort festgelegt hat (Kern-Orte: owner aus define, sonst PS.Packs.owner) oder null */
    owner(id) {
      for (const c of coreOrder) if (c.id === id) return c.owner;
      return PS.Packs ? PS.Packs.owner('locations', id) : null;
    },
    /**
     * Ortsobjekt L eines Ortes.
     * @param {string} [id]  Orts-Id; ohne Angabe PS.Loc.home
     * @returns {object|null} L (route, distance, clampX, floorY, stairPos, objRect, roomAt, isFree, landing,
     *   tapTarget, dropRange, placeX, isOutdoor, ground, roofLine, hotspotAt, backdrop …) oder null für unbekannte Orte
     */
    get,
    /** Ort einer Figur, eines Tieres oder Objekts (e.loc, sonst home). @returns {object} L */
    of(e) { return get(locId(e)) || get(Loc.home); },
    /**
     * Alle Orte nach order (bei Gleichstand Aktivierungsreihenfolge).
     * @param {{groups?: boolean}} [opts]  groups: je Gruppe nur der Hauptort (Ortsleiste)
     * @returns {string[]}
     */
    list,
    travel,
    tickTravel,
    travelGroup,
    path,
    groups, groupOf, isMain, locId, count, present, canEnter, portalOf, usePortal,
    /** Kernpflege K4/K13: Darf diese Gruppe (Figuren) ohne Befehl des Kindes nach to? (Schalter, Kind allein, Takt) */
    excursionOk(S, ents, to, opts) { return excursionOk(S, Array.isArray(ents) ? ents : [ents], to, opts); },
    /** B5: Kleine ohne Große in der Ortsgruppe g? opts { ohne: [Figuren], gaeste: Gäste zählen, familie: Gruppe } */
    kleineAllein,
    /** B5: Nacht für Ausflüge (Tageslicht unter 0,35 oder 21–6 Uhr): nur Heimwege und Alltagswege */
    nachts: (S) => !!S && nightNow(S),
    hotspotAt, tapHotspot, visibleIn, walk, speedOf,
  });
})(globalThis.PS = globalThis.PS || {});
