// Puppenstube – Leben (PS.Life, 02 §4.10): Figuren erzeugen und entfernen, Lebensphasen, Beziehungen,
// Familie, Zuhause (KW5), Ablage (KW7), Tragen (PS.Sim.attach/detach). Spur E.
// Zustände (addCondition …) stehen in 27-zustaende.js (Spur A).
//
// Zustand: S.rel = { 'a|b': { f } } (Freundschaft 0..100, Ids sortiert; sinkt nie), S.away = [{ rec, reason,
// since, returnAt? }] (Ablage, höchstens PS.LIMITS.away; gelöscht wird nie, nur Gäste werden verdrängt).
// Kernfelder einer Figur (02 §4.10): id, name, stage, born, look, voice, fam, home, loc, level, x, needs,
// item, itemData, cond, ext. Figuren ohne home/loc gelten als zu Hause.
// Getragene Figuren und Tiere: e.mode = 'carried', e.carrier = { id, kind: 'char'|'pet'|'obj', dx, dy, seat }.
// Laufzeitfeld c._leave: die Figur ist auf dem Weg zur Tür (leave); geht beim Laden verloren (sie bleibt).
//
// Nähte: PS.Time.step ruft je Teilschritt PS.Life.tick (Weggehen, Rückkehr aus der Ablage, Tragen
// aufräumen); PS.Sim.update ruft für Figuren im Modus carried PS.Life.tickCarried (Naht A → E).
// Benutzt aus Spur A, falls vorhanden: PS.Sim._internal.cancel/setRoute, PS.Sim.initChar(S, c)
// (Laufzeitfelder einer neuen Figur, Kern-Wunsch spur-E-sim-naht), PS.Sim.sfx/say/puff/isVisible.
//
// Ereignisse: charSpawned {S, c, reason}, charRemoved {S, c, reason}, charAway {S, rec, reason},
// charReturned {S, rec, c, reason}, charStageChanged {S, c, from, to}, relChanged {S, a, b, f, prev},
// homeChanged {S, c, from, to}.
// Einträge dieser Datei: PS.Life.metrics, stage, geschlecht, spawn, remove, setStage, rel, bump, hearts, family,
// setHome, leave, recall, sendAway, away, tickCarried, holderOf; PS.Sim.attach, PS.Sim.detach.
(function (PS) {
  'use strict';
  const U = PS.U;
  const Sim = (PS.Sim = PS.Sim || {});
  const Life = (PS.Life = PS.Life || {});
  const GUEST_REASONS = ['heimweg', 'besuch-ende'];       // diese Einträge darf eine volle Ablage verdrängen
  const GOAL_LEAVE = 'leave';                              // Zielart (c.goal.type) auf dem Weg zur Tür
  const KEEP = ['id', 'name', 'stage', 'born', 'look', 'voice', 'fam', 'home', 'loc', 'level', 'x',
    'needs', 'item', 'itemData', 'cond', 'ext'];        // Datensatz in der Ablage (wie im Spielstand)
  const PITCH_KID = 330, PITCH_ADULT = 190;               // Grundstimme (heute Kind 330, Erwachsene 150–235)
  const WAVE_S = 1.0;                                     // an der Tür winken (03 §3.3)
  const LIM = () => PS.LIMITS;

  const clone = (v) => (v == null || typeof v !== 'object' ? v : JSON.parse(JSON.stringify(v)));
  const idOf = (x) => (x && typeof x === 'object' ? x.id : x);
  const relKey = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  const isNum = (n) => typeof n === 'number' && isFinite(n);
  const internal = (name) => (Sim._internal && typeof Sim._internal[name] === 'function' ? Sim._internal[name] : null);

  function findChar(S, id) {
    const list = S.chars || [];
    for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function findObj(S, id) {
    const list = S.objects || [];
    for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  const typeOf = (o) => (PS.R.types && PS.R.types[o.type]) || (PS.TYPES && PS.TYPES[o.type]) || null;

  /** Ort einer Figur, eines Tieres oder Objekts (ohne Angabe: PS.Loc.home) */
  const locOf = (e) => (e && e.loc != null ? e.loc : PS.Loc.home);
  /** Zuhause einer Figur (Feld fehlt: PS.Loc.home; null = Gast) */
  const homeOf = (c) => (c && 'home' in c ? c.home : PS.Loc.home);
  /** Ortsgruppe (Unterräume zählen zum Hauptort, 02 §4.12) */
  function groupOf(loc) {
    if (loc == null) return null;
    const L = PS.Loc.get(loc);
    return L ? L.group || L.id || loc : loc;
  }
  function countAt(list, loc) {
    let n = 0;
    for (let i = 0; i < list.length; i++) if (locOf(list[i]) === loc) n++;
    return n;
  }
  // Belegung für die Grenze je Ort: wer dort ist und wer schon dorthin reist (PS.Loc.count), sonst nur dort
  const fullAt = (S, loc) => Math.max(countAt(S.chars, loc), typeof PS.Loc.count === 'function' ? PS.Loc.count(S, loc, 'chars') : 0) >= LIM().charsPerLoc;
  const visible = (S, loc) => (typeof Sim.isVisible === 'function' ? Sim.isVisible(S, loc) : true);
  function sfx(S, loc, name, opts) {
    if (visible(S, loc) && typeof Sim.sfx === 'function') Sim.sfx(name, opts);
  }
  function sparkle(S, loc, x, y, n) {
    if (visible(S, loc) && typeof Sim.puff === 'function') Sim.puff(S, loc, 'sparkle', x, y, n, { spread: 5, vy: -16, life: 0.9 });
  }
  function levelOk(L, level) { return Number.isInteger(level) && level >= 0 && level < L.levels.length; }

  // ---------------------------------------------------------------------------
  // Lebensphasen
  const stageDef = (stage) => (typeof stage === 'string' && PS.R.stages[stage]) || null;
  const refPitch = (st) => (st.h <= 18 ? PITCH_KID : PITCH_ADULT) * (st.voice || 1);

  function ensure(S) {
    if (!S.rel || typeof S.rel !== 'object' || Array.isArray(S.rel)) S.rel = {};
    if (!Array.isArray(S.away)) S.away = [];
  }

  // Laufzeitfelder einer neuen oder zurückgeholten Figur (wie makeChar in 20-sim.js); Spur A ergänzt eigene
  // über PS.Sim.initChar(S, c), sobald es das gibt.
  function runtime(S, c) {
    const L = PS.Loc.get(locOf(c)) || PS.Loc.get();
    Object.assign(c, {
      y: L.floorY(c.level), dir: 1, mode: 'idle', route: [], stairT: 0, goal: null, use: null,
      idleT: 0, autoWait: U.rand(1, 3), cmdT: 99, vy: 0,
      bubble: null, bubbleT: U.rand(2, 6), emote: null, talkT: 0, bounce: 0, anim: U.rand(0, 10),
      stepT: 0, partner: null,
    });
    if (typeof Sim.initChar === 'function') Sim.initChar(S, c);
  }

  function usedId(S, id) {
    if (findChar(S, id)) return true;
    const a = S.away || [];
    for (let i = 0; i < a.length; i++) if (a[i].rec && a[i].rec.id === id) return true;
    return !!(PS.Pets && PS.Pets.find(S, id));
  }
  function newId(S) {
    let n = 1;
    while (usedId(S, 'c' + n)) n++;
    return 'c' + n;
  }

  // ---------------------------------------------------------------------------
  // Tragen
  function carrierOf(S, k) {
    if (!k) return null;
    if (k.kind === 'char') return findChar(S, k.id);
    if (k.kind === 'pet') return PS.Pets ? PS.Pets.find(S, k.id) : null;
    if (k.kind === 'obj') return findObj(S, k.id);
    return null;
  }
  const carried = (e) => e.mode === 'carried' && !!e.carrier;
  // Wer wird gerade von `by` getragen? (Figuren und Tiere)
  function riders(S, by, out) {
    out = out || [];
    const lists = [S.chars || [], PS.Pets ? PS.Pets.list(S) : []];
    for (const list of lists) for (let i = 0; i < list.length; i++) if (carried(list[i]) && list[i].carrier.id === by.id) out.push(list[i]);
    return out;
  }
  function kindOf(S, e) {
    if ((S.chars || []).indexOf(e) >= 0) return 'char';
    if (PS.Pets && PS.Pets.list(S).indexOf(e) >= 0) return 'pet';
    if ((S.objects || []).indexOf(e) >= 0) return 'obj';
    return null;
  }

  // Loslassen: von der Trage-Höhe auf den Boden fallen (Figuren und Tiere)
  function release(S, e) {
    delete e.carrier;
    const L = PS.Loc.get(locOf(e)) || PS.Loc.get();
    if (!levelOk(L, e.level)) e.level = L.entry.level;
    e.x = L.clampX(e.level, e.x);
    e.vy = 0;
    const floor = L.floorY(e.level);
    if (!(e.y < floor)) e.y = floor - 1;
    e.mode = 'fall';
  }

  /**
   * Tragen: who folgt to (Figur, Tier oder Objekt mit seats), Modus carried. Eine Figur oder ein Tier trägt
   * höchstens eins; ein Objekt so viele, wie es Plätze hat. Keine Ketten (wer trägt, wird nicht getragen).
   * @param {{dx?: number, dy?: number, seat?: number}} [opts]  Versatz (dx in Blickrichtung) bzw. Sitzplatz
   * @returns {boolean} getragen
   */
  Sim.attach = function (S, who, to, opts) {
    opts = opts || {};
    if (!who || !to || who === to) return false;
    const wk = kindOf(S, who), tk = kindOf(S, to);
    if (wk !== 'char' && wk !== 'pet') return false;
    if (!tk || who.mode === 'travel' || (tk !== 'obj' && (to.mode === 'carried' || to.mode === 'travel'))) return false;
    if (riders(S, who).length) return false;                     // wer trägt, wird nicht getragen
    let seat = null, dx = 0, dy = 0;
    if (tk === 'obj') {
      const seats = (typeOf(to) || {}).seats;
      if (!Array.isArray(seats) || !seats.length) return false;
      const taken = riders(S, to).filter((r) => r !== who).map((r) => r.carrier.seat);
      if (opts.seat != null) seat = Number.isInteger(opts.seat) && opts.seat >= 0 && opts.seat < seats.length && taken.indexOf(opts.seat) < 0 ? opts.seat : -1;
      else { seat = 0; while (seat < seats.length && taken.indexOf(seat) >= 0) seat++; }
      if (seat < 0 || seat >= seats.length) return false;
    } else {
      if (riders(S, to).some((r) => r !== who)) return false;   // höchstens eins auf dem Arm
      if (tk === 'char') {
        const m = Life.metrics(to) || { h: 24 };
        dx = 6; dy = -Math.round(m.h / 4);          // Kopf neben dem Kopf, auf Schulterhöhe (Spur A, angesehen)
      } else {
        const sp = (PS.Pets.species && PS.Pets.species(to)) || { h: 10 };
        dx = 0; dy = -(sp.h - 2);
      }
      if (isNum(opts.dx)) dx = opts.dx;
      if (isNum(opts.dy)) dy = opts.dy;
    }
    // was who gerade tut, abbrechen (Plätze freigeben)
    if (wk === 'char') {
      const cancel = internal('cancel');
      if (cancel) cancel(S, who);
      who._leave = null;
    } else {
      who.route = [];
      who.goal = null;
      who.dropBed = false;
    }
    who.carrier = { id: to.id, kind: tk, dx, dy, seat };
    who.mode = 'carried';
    who.vy = 0;
    Life.tickCarried(S, who);
    return true;
  };

  /** Tragen beenden: die Entität fällt sanft auf den Boden. @returns {boolean} war getragen */
  Sim.detach = function (S, who) {
    if (!who || !carried(who)) return false;
    release(S, who);
    return true;
  };

  // ---------------------------------------------------------------------------
  // Ablage
  function evictable(S) {
    const a = S.away || [];
    for (let i = 0; i < a.length; i++) {
      if (GUEST_REASONS.indexOf(a[i].reason) >= 0 && homeOf(a[i].rec) == null) return i;
    }
    return -1;
  }
  const hasRoom = (S) => (S.away || []).length < LIM().away || evictable(S) >= 0;
  function makeRoom(S) {
    while (S.away.length >= LIM().away) {
      const i = evictable(S);
      if (i < 0) return false;
      S.away.splice(i, 1);
    }
    return true;
  }

  // Figur aus der Welt in die Ablage (ohne Weg). Prüft vorher, ob Platz ist.
  // Datensatz für die Ablage: genau wie im Spielstand (PS.Save.charRecord, behält Unbekanntes eines fehlenden
  // Packs), sonst die Kernfelder (KEEP)
  function recordOf(S, c) {
    if (PS.Save && typeof PS.Save.charRecord === 'function') return PS.Save.charRecord(S, c);
    const rec = {};
    for (const k of KEEP) if (c[k] !== undefined) rec[k] = clone(c[k]);
    return rec;
  }
  // Laufzeit-Figur aus einem Ablage-Datensatz (PS.Save.restoreChar, sonst eine Kopie)
  function fromRecord(S, rec) {
    const c = PS.Save && typeof PS.Save.restoreChar === 'function' ? PS.Save.restoreChar(S, rec) : null;
    return c || clone(rec);
  }

  function toAway(S, c, reason, returnAt) {
    if (!hasRoom(S)) return false;
    ensure(S);
    makeRoom(S);
    // loslassen, was sie trägt, und selbst losgelassen werden
    for (const r of riders(S, c)) release(S, r);
    if (carried(c)) delete c.carrier;
    const cancel = internal('cancel');
    if (cancel) cancel(S, c);
    c._leave = null;
    if (S.selectedId === c.id) S.selectedId = null;
    S.chars.splice(S.chars.indexOf(c), 1);
    const rec = recordOf(S, c);
    const entry = { rec, reason, since: S.gameTime || 0 };
    if (returnAt != null) entry.returnAt = returnAt;
    S.away.push(entry);
    PS.emit('charRemoved', { S, c, reason });
    PS.emit('charAway', { S, rec, reason });
    return true;
  }

  // Rückkehrzeit: Zahl = S.gameTime; { day, h, m } = Spieltag und Uhrzeit
  function returnTime(S, until) {
    if (isNum(until) && until >= 0) return until;
    if (until && typeof until === 'object' && Number.isInteger(until.day) && until.day >= 0 && isNum(until.h)) {
      return { day: until.day, clock: PS.Cal.at(S, until.h, isNum(until.m) ? until.m : 0) };
    }
    return null;
  }
  function due(S, r) {
    if (typeof r === 'number') return (S.gameTime || 0) >= r;
    const day = PS.Cal.day(S);
    return day > r.day || (day === r.day && S.clock >= r.clock);
  }

  // ---------------------------------------------------------------------------
  // Weggehen (leave): zur Tür gehen, winken, in die Ablage
  function atDoor(c, L) {
    return c.level === L.entry.level && Math.abs(c.x - L.clampX(L.entry.level, L.entry.x)) <= 6;
  }
  function startWave(S, c) {
    c._leave.phase = 'wave';
    c._leave.t = 0;
    c.emote = { kind: 'wave', t: 0, dur: WAVE_S };
    c.cmdT = 0;            // eigener Wille wartet, solange sie winkt
    if (typeof Sim.say === 'function' && visible(S, locOf(c))) Sim.say(c, 'happy', 2);
  }
  function tickLeave(S, c, dt) {
    const lv = c._leave;
    const L = PS.Loc.get(locOf(c)) || PS.Loc.get();
    if (lv.phase === 'walk') {
      if (c.mode === 'walk' && c.goal && c.goal.type === GOAL_LEAVE) return;   // unterwegs
      if (c.mode === 'idle' && !c.goal && atDoor(c, L)) startWave(S, c);
      else c._leave = null;                // das Kind hat etwas anderes gewollt: sie bleibt
      return;
    }
    if (c.mode !== 'idle' || c.goal) { c._leave = null; return; }
    lv.t += dt;
    if (lv.t < WAVE_S) return;
    const loc = locOf(c), x = c.x, y = c.y;
    if (toAway(S, c, lv.reason, lv.returnAt)) {
      sfx(S, loc, 'door');
      sparkle(S, loc, x, y - 12, 4);
    } else {
      c._leave = null;     // die Ablage ist inzwischen voller Auszüge: sie bleibt da
    }
  }

  // ---------------------------------------------------------------------------
  Object.assign(Life, {
    GUEST_REASONS,
    /** Lebensphase: 'baby' | 'kleinkind' | 'kind' | 'teen' | 'erwachsen' | 'senior' */
    stage: (c) => c.stage || 'erwachsen',
    /** look.geschlecht 'w' | 'm', sonst null (plan/08 §1; Packs dürfen es beim Anlegen setzen). @returns {'w'|'m'|null} */
    geschlecht: (c) => (c && c.look && (c.look.geschlecht === 'w' || c.look.geschlecht === 'm') ? c.look.geschlecht : null),
    /**
     * Maße der Lebensphase aus PS.R.stages (Pack kern): { h, hw, hh, bw, bh, lh, speed, walk, stairs,
     * autonomy, voice }. Nicht verändern (geteilt). @returns {object|null}
     */
    metrics: (c) => PS.R.stages[Life.stage(c)] || null,
    /** S.rel und S.away anlegen (fehlende Felder) */
    ensure,
    locOf, homeOf, groupOf,
    /** Ist die Figur in der Ortsgruppe ihres Zuhauses? (Gäste: nie) */
    atHome: (S, c) => homeOf(c) != null && groupOf(locOf(c)) === groupOf(homeOf(c)),

    /**
     * Figur erzeugen; null bei 24 Figuren insgesamt oder 8 im Zielort (PS.LIMITS), unbekannter Phase oder
     * unbekanntem Ort. Ohne Ort: zuhause (bzw. home), am entry. Sendet charSpawned (Grund at.reason, sonst
     * spec.reason, sonst 'editor').
     * @param {{stage: string, look: object, voice?: object, name?: string, fam?: object, home?: string|null,
     *   id?: string, born?: number, needs?: object, reason?: string}} spec
     * @param {{loc?: string, level?: number, x?: number, reason?: string}} [at]
     * @returns {object|null}
     */
    spawn(S, spec, at) {
      spec = spec || {};
      at = at || {};
      const st = stageDef(spec.stage);
      if (!st || !Array.isArray(S.chars)) return null;
      const home = spec.home === undefined ? PS.Loc.home : spec.home;
      if (home !== null && !PS.Loc.get(home)) return null;
      const loc = at.loc != null ? at.loc : home != null ? home : PS.Loc.home;
      const L = PS.Loc.get(loc);
      if (!L) return null;
      if (S.chars.length >= LIM().chars || fullAt(S, loc)) return null;
      if (spec.id != null && (typeof spec.id !== 'string' || !spec.id || usedId(S, spec.id))) return null;
      const level = levelOk(L, at.level) ? at.level : L.entry.level;
      const x = L.clampX(level, isNum(at.x) ? at.x : L.entry.x);
      ensure(S);
      const needs = {};
      for (const n of Object.keys(PS.R.needs)) {
        const nd = PS.R.needs[n];
        if (Array.isArray(nd.stages) && nd.stages.indexOf(spec.stage) < 0) continue;
        const v = spec.needs && spec.needs[n];
        needs[n] = isNum(v) ? Math.max(nd.min || 0, Math.min(100, v)) : U.randi(70, 95);
      }
      const look = Object.assign({ skin: '#f6d0b1', hair: '#8a4b2a', hairStyle: 'short', outfit: 0, accessories: [] }, clone(spec.look) || {});
      const voice = Object.assign({ pitch: Math.round(refPitch(st)) }, clone(spec.voice) || {});
      const fam = Object.assign({ partner: null, parents: [] }, clone(spec.fam) || {});
      const c = {
        id: spec.id || newId(S), name: typeof spec.name === 'string' ? spec.name : null,
        stage: spec.stage, born: isNum(spec.born) ? spec.born : PS.Cal.day(S), look, voice, fam, home,
        loc, level, x, needs, item: null, itemData: null, cond: {}, ext: {},
      };
      runtime(S, c);
      S.chars.push(c);
      const why = typeof at.reason === 'string' && at.reason ? at.reason : typeof spec.reason === 'string' && spec.reason ? spec.reason : 'editor';
      PS.emit('charSpawned', { S, c, reason: why });
      return c;
    },

    /**
     * Sofort in die Ablage, ohne Weg. Gründe: auszug, heimweg, arbeit, kita, besuch-ende, ausflug.
     * Ist die Ablage voll, wird der älteste Gast verdrängt (heimweg/besuch-ende, ohne Zuhause); gibt es
     * keinen, bleibt die Figur (false). Sendet charRemoved und charAway.
     * @returns {boolean}
     */
    remove(S, id, reason) {
      const c = findChar(S, idOf(id));
      if (!c || typeof reason !== 'string' || !reason) return false;
      return toAway(S, c, reason, null);
    },

    /** Phase wechseln, Stimme angleichen; sendet charStageChanged. @returns {boolean} geändert */
    setStage(S, c, stage) {
      const to = stageDef(stage);
      const from = Life.stage(c);
      if (!to || stage === from) return false;
      const old = stageDef(from);
      if (c.voice && isNum(c.voice.pitch) && old) c.voice.pitch = Math.round(c.voice.pitch * refPitch(to) / refPitch(old));
      c.stage = stage;
      if (!to.walk && c.mode === 'walk') {
        const cancel = internal('cancel');
        if (cancel) cancel(S, c);
      }
      PS.emit('charStageChanged', { S, c, from, to: stage });
      return true;
    },

    /** Freundschaft 0..100 (S.rel['a|b'], Ids sortiert). a, b: Figuren oder Ids */
    rel(S, a, b) {
      const ia = idOf(a), ib = idOf(b);
      if (!ia || !ib || ia === ib || !S.rel) return 0;
      const v = S.rel[relKey(ia, ib)];
      return v == null ? 0 : typeof v === 'number' ? v : isNum(v.f) ? v.f : 0;
    },
    /**
     * Freundschaft erhöhen (sinkt nie; d ≤ 0 tut nichts), höchstens 100; sendet relChanged {S, a, b, f, prev}.
     * @returns {number} neuer Wert
     */
    bump(S, a, b, d) {
      const ia = idOf(a), ib = idOf(b);
      const prev = Life.rel(S, a, b);
      if (!ia || !ib || ia === ib || !isNum(d) || d <= 0) return prev;
      const f = Math.min(100, prev + d);
      if (f === prev) return prev;
      ensure(S);
      const k = relKey(ia, ib), v = S.rel[k];
      if (v && typeof v === 'object') v.f = f;
      else S.rel[k] = { f };
      PS.emit('relChanged', { S, a, b, f, prev });
      return f;
    },
    /** Herzen 0..5 = ⌊rel/20⌋ */
    hearts(S, a, b) { return Math.floor(Life.rel(S, a, b) / 20); },
    /** Familie: alle mit gleichem Zuhause (Ortsgruppe) und alle aus fam (Partner, Eltern, Kinder) */
    family(S, c) {
      const h = groupOf(homeOf(c)), f = c.fam || {};
      return (S.chars || []).filter((x) => {
        if (x === c) return false;
        if (h != null && groupOf(homeOf(x)) === h) return true;
        const g = x.fam || {};
        return f.partner === x.id || g.partner === c.id || (f.parents || []).indexOf(x.id) >= 0 || (g.parents || []).indexOf(c.id) >= 0;
      });
    },
    /** Zuhause setzen (Orts-Id, null = Gast); sendet homeChanged {S, c, from, to}. @returns {boolean} geändert */
    setHome(S, c, loc) {
      if (!c || (loc !== null && !PS.Loc.get(loc))) return false;
      const from = homeOf(c);
      if (from === loc) return false;
      c.home = loc;
      PS.emit('homeChanged', { S, c, from, to: loc });
      return true;
    },

    /**
     * Zur Tür (entry) gehen, winken, in die Ablage. Bricht ab, wenn das Kind die Figur aufhebt oder ihr etwas
     * anderes befiehlt. false: nicht da, gerade in der Hand, ungültiger Grund oder Ablage voller Auszüge.
     * @param {{until?: object|number}} [opts]  Rückkehr wie sendAway
     * @returns {boolean} macht sich auf den Weg
     */
    leave(S, c, reason, opts) {
      if (!c || findChar(S, c.id) !== c || typeof reason !== 'string' || !reason) return false;
      if (c.mode === 'held' || c.mode === 'fall' || c.mode === 'travel') return false;
      if (!hasRoom(S)) return false;
      let returnAt = null;
      if (opts && opts.until != null) {
        returnAt = returnTime(S, opts.until);
        if (returnAt == null) return false;
      }
      ensure(S);
      const L = PS.Loc.get(locOf(c)) || PS.Loc.get();
      for (const r of riders(S, c)) release(S, r);
      if (carried(c)) {
        // vom Arm herunter, direkt auf den Boden, und los
        delete c.carrier;
        c.x = L.clampX(c.level, c.x);
        c.y = L.floorY(c.level);
      }
      const cancel = internal('cancel');
      if (cancel) cancel(S, c);
      c.mode = 'idle';
      c._leave = { reason, phase: 'walk', t: 0, returnAt };
      const setRoute = internal('setRoute');
      if (!atDoor(c, L) && setRoute) {
        setRoute(c, L.entry.level, L.entry.x);
        c.goal = { type: GOAL_LEAVE };
      } else {
        startWave(S, c);
      }
      return true;
    },

    /**
     * Aus der Ablage zurückholen: kommt durch die Tür (entry) herein, Grenzen gelten (die je Ort nicht für Bewohner
     * im eigenen Zuhause, hd-8). Sendet charSpawned
     * (Grund 'zurueck'). Ohne at: am Zuhause der Figur (Gäste: PS.Loc.home).
     * @param {{loc?: string, level?: number, x?: number}} [at]
     * @returns {object|null} die Figur
     */
    recall(S, id, at) {
      const list = S.away;
      if (!Array.isArray(list) || !Array.isArray(S.chars)) return null;
      let idx = -1;
      for (let i = 0; i < list.length; i++) if (list[i].rec && list[i].rec.id === id) { idx = i; break; }
      if (idx < 0 || findChar(S, id)) return null;
      at = at || {};
      const rec = list[idx].rec;
      const loc = at.loc != null ? at.loc : homeOf(rec) != null && PS.Loc.get(homeOf(rec)) ? homeOf(rec) : PS.Loc.home;
      const L = PS.Loc.get(loc);
      if (!L) return null;
      if (S.chars.length >= LIM().chars || (fullAt(S, loc) && homeOf(rec) !== loc)) return null;
      const c = fromRecord(S, rec);
      c.loc = loc;
      c.level = levelOk(L, at.level) ? at.level : L.entry.level;
      c.x = L.clampX(c.level, isNum(at.x) ? at.x : L.entry.x);
      runtime(S, c);
      list.splice(idx, 1);
      S.chars.push(c);
      // durch die Tür herein: ein paar Schritte vom entry zur Ortsmitte (nicht, wer nicht läuft: ein Baby hinge
      // sonst mit Tempo 0 im Modus walk fest)
      const setRoute = internal('setRoute');
      const m = Life.metrics(c);
      if (!isNum(at.x) && setRoute && !(m && m.walk === false)) {
        setRoute(c, c.level, L.clampX(c.level, c.x + (c.x > L.width / 2 ? -24 : 24)));
        c.goal = { type: 'goto' };
      }
      c.emote = { kind: 'wave', t: 0, dur: WAVE_S };
      sfx(S, loc, 'door');
      sparkle(S, loc, c.x, c.y - 12, 5);
      PS.emit('charSpawned', { S, c, reason: 'zurueck' });
      return c;
    },

    /**
     * leave plus automatische Rückkehr: until = { day, h, m? } (Spieltag und Uhrzeit) oder eine Spielzeit
     * (S.gameTime). Der Kern holt die Figur dann selbst zurück und sendet charReturned {S, rec, c, reason}.
     * @param {{reason: string, until: object|number}} opts
     * @returns {boolean}
     */
    sendAway(S, c, opts) {
      if (!opts || opts.until == null) return false;
      if (opts.reason === 'arbeit' && PS.Regie && PS.Regie.controls(S, c)) return false;
      return Life.leave(S, c, opts.reason, { until: opts.until });
    },
    /** Ablage S.away: [{ rec, reason, since, returnAt? }] (nicht verändern) */
    away(S) { return S.away || []; },
    /** Ablage voll mit Auszügen (kein Gast verdrängbar): leave/remove lehnen ab; das Elternmenü zeigt es. */
    awayFull: (S) => !hasRoom(S),

    /**
     * Ein Teilschritt (Naht E: PS.Time.step): Figuren auf dem Weg zur Tür, Rückkehr aus der Ablage,
     * veraltete Trage-Angaben aufräumen. dt = Spielzeit.
     */
    tick(S, dt, realDt) {
      const chars = S.chars || [];
      for (let i = chars.length - 1; i >= 0; i--) {
        const c = chars[i];
        if (c.carrier && c.mode !== 'carried') delete c.carrier;
        if (c._leave) tickLeave(S, c, dt);
      }
      const pets = PS.Pets ? PS.Pets.list(S) : [];
      for (let i = 0; i < pets.length; i++) if (pets[i].carrier && pets[i].mode !== 'carried') delete pets[i].carrier;
      const away = S.away;
      if (away && away.length) {
        for (let i = away.length - 1; i >= 0; i--) {
          const e = away[i];
          if (e.returnAt == null || !due(S, e.returnAt)) continue;
          const c = Life.recall(S, e.rec.id);
          if (c) PS.emit('charReturned', { S, rec: e.rec, c, reason: e.reason });
        }
      }
    },

    /**
     * Tick einer getragenen Entität (Modus carried; Naht A → E aus PS.Sim.update, Tiere aus PS.Pets.update):
     * folgt ihrem Halter in Ort, Ebene und Position. Ist der Halter weg, fällt sie herunter.
     */
    /** Wer trägt e gerade (Figur, Tier oder Objekt mit seats)? null, wenn e nicht getragen wird (Spur D: visibleIn) */
    holderOf(S, e) { return S && e && carried(e) ? carrierOf(S, e.carrier) : null; },
    tickCarried(S, e) {
      if (!carried(e)) return;
      const k = e.carrier, by = carrierOf(S, k);
      if (!by || by === e || (k.kind !== 'obj' && by.mode === 'carried')) { release(S, e); return; }
      if (by.loc !== undefined) e.loc = by.loc;
      e.level = by.level;
      if (k.kind === 'obj') {
        const seat = ((typeOf(by) || {}).seats || [])[k.seat] || { dx: 0, dy: 0 };
        const L = PS.Loc.get(locOf(by)) || PS.Loc.get();
        const bottom = by.held && isNum(by.heldY) ? by.heldY : L.floorY(by.level) + (isNum(by.fallY) ? by.fallY : 0);
        e.x = by.x + seat.dx;
        e.y = bottom + seat.dy;
      } else {
        const d = by.dir >= 0 ? 1 : -1;
        e.x = by.x + k.dx * d;
        e.y = by.y + k.dy;
        e.dir = by.dir;
      }
    },
  });
})(globalThis.PS = globalThis.PS || {});
