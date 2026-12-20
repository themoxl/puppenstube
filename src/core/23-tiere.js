// Puppenstube – Tiere (PS.Pets, 02 §4.11): S.pets[], Tierarten aus PS.R.species, generische Zustands-
// maschine (sit, walk, sleep, hop, held, fall, follow, carried), Grenzen 12 gesamt / 6 je Ort. Spur E.
// Die Katze ist die Tierart 'katze' im Kernpack src/packs/01-katze.js; ihre id bleibt 'katze'.
//
// Ein Tier: { id, species, home, loc, level, x, y, dir, mode, look: { color … }, ext, …Laufzeit… }.
// Alle Tiere stehen in S.pets (seit R-Ende gibt es kein S.cat mehr). PS.Pets.ensure(S) legt die Liste an.
// Die Katze legt das Kernpack katze in newGame an; beim Laden stellt der Spielstand Tiere über
// PS.Pets.blank her.
//
// Nähte: PS.Sim.tickOnce ruft PS.Pets.update(S, dt, realDt) (Naht A → E); Modus travel über
// PS.Loc.tickTravel (D). Zeichnen über PS.Pets.draw (40-art.js), Treffertest über PS.Pets.box (60-ui.js).
// Für Kern und Bedienung: PS.Pets.tap, pickUp, hold, drop, isPet.
// Ereignisse: petSpawned {S, pet}, petTapped {S, pet}.
// Einträge dieser Datei aus 02 §4.11: PS.Pets.list, find, spawn, remove, box, draw, blank; dazu
// PS.Sim.updateCat, PS.Sim.Cmd.tapCat und PS.Sim.Cmd.tapPet (alte bzw. kurze Namen).
(function (PS) {
  'use strict';
  const U = PS.U;
  const GRAVITY = PS.GRAVITY;
  const Sim = (PS.Sim = PS.Sim || {});
  const stepRoute = (e, dt, speed) => Sim._internal.stepRoute(e, dt, speed);
  const setRoute = (e, level, x) => Sim._internal.setRoute(e, level, x);
  const isNum = (n) => typeof n === 'number' && isFinite(n);
  const LIM = () => PS.LIMITS;

  const locOf = (e) => (e && e.loc != null ? e.loc : PS.Loc.home);
  const Lof = (e) => PS.Loc.get(locOf(e)) || PS.Loc.get();
  const visible = (S, loc) => (typeof Sim.isVisible === 'function' ? Sim.isVisible(S, loc) : true);
  // Töne und Partikel nur im angezeigten Ort (02 §4.12)
  function sfx(S, pet, name, opts) {
    if (name && visible(S, locOf(pet))) (typeof Sim.sfx === 'function' ? Sim.sfx : PS.hooks.sfx)(name, opts);
  }
  function puff(S, pet, kind, x, y, n, opts) {
    if (visible(S, locOf(pet))) Sim.puff(S, locOf(pet), kind, x, y, n, opts);
  }

  // Tierart eines Tieres (alte Katze ohne species: 'katze')
  const speciesId = (pet) => (pet && pet.species) || 'katze';
  const speciesOf = (pet) => PS.R.species[speciesId(pet)] || null;
  const sound = (sp, what, fallback) => (sp && sp.sounds && sp.sounds[what]) || fallback;
  // Pack-Funktion einer Tierart geschützt aufrufen (Quarantäne, strikter Modus über PS.Packs)
  function callSpecies(pet, fn, a, b, c) {
    const id = speciesId(pet), sp = PS.R.species[id];
    if (!sp || typeof sp[fn] !== 'function') return undefined;
    const owner = PS.Packs.owner('species', id);
    if (owner && PS.Packs.blocked(owner)) return undefined;
    try { return sp[fn](a, b, c); } catch (err) { return PS.Packs.fail(owner, err, 'species.' + id + '.' + fn); }
  }

  // ---------------------------------------------------------------------------
  // HD-Sprites (plan/04 §6.4): Frames tier.<species>.<zustand>[.<n>] schauen nach rechts (dir < 0: gespiegelt).
  // Anker: Slice-Pivot = Fußpunkt (pet.x, pet.y); ohne Slice liegt die Unterkante mittig unter pet.x.
  // Fell in den Schlüsselrampen FUR_KEY.fur / fur2 (gleiche Werte wie KEY.fur/fur2 in
  // src/core-art/art-src/figuren.mjs) wird nach pet.look.color (bzw. look.color2) umgefärbt.
  const FUR_KEY = Object.freeze({
    fur: ['#695340', '#a7854f', '#c8a040', '#dbbd72', '#efdfbd'],
    fur2: ['#5c6240', '#90a34f', '#a8c840', '#c6d772', '#e5ebbd'],
  });
  const PET_OPTS = { flip: false, pal: null, alpha: 1 };
  const petPals = new Map();
  // Art mit eigener Fell-Rampe im Blatt (species.furRamp, 5 Töne dunkel → hell, Mitte = Grundfarbe):
  // diese Rampe wird nach look.color umgefärbt; Grundfarbe = Bild wie gemalt (pal null).
  // undefined = Farbe lässt sich nicht umfärben (kein #rrggbb) → die Art zeichnet selbst (draw).
  const HEX6 = /^#[0-9a-f]{6}$/i;
  function furRampPal(SP, sp, pet) {
    const look = pet.look || {};
    const col = look.color || pet.color || (sp.look && sp.look.color);
    if (!col) return null;
    if (!HEX6.test(col)) return undefined;
    const c = col.toLowerCase(), base = String(sp.furRamp[2]).toLowerCase();
    if (c === base) return null;
    const group = 'tier.' + speciesId(pet), key = group + '|R|' + c;
    if (petPals.has(key)) return petPals.get(key);
    const to = typeof SP.ramp === 'function' ? SP.ramp(c) : null;
    let pal = null;
    if (to && typeof SP.recolor === 'function') {
      const map = {};
      for (let i = 0; i < 5; i++) map[String(sp.furRamp[i]).toLowerCase()] = to[i];
      pal = SP.recolor(group, map) || null;
    }
    if (petPals.size >= 64) petPals.clear();
    petPals.set(key, pal);
    return pal;
  }
  function petPal(SP, pet) {
    const sp = speciesOf(pet);
    if (sp && Array.isArray(sp.furRamp) && sp.furRamp.length === 5) return furRampPal(SP, sp, pet);
    const look = pet.look || {};
    const col = look.color || pet.color, col2 = look.color2;
    if (!col && !col2) return null;
    const group = 'tier.' + speciesId(pet);
    const key = group + '|' + (col || '') + '|' + (col2 || '');
    if (petPals.has(key)) return petPals.get(key);
    const map = {};
    const ramp = (c) => (PS.Art && typeof PS.Art.figRamp === 'function' ? PS.Art.figRamp(c) : null);
    const put = (keys, r) => { if (r) for (let i = 0; i < keys.length; i++) map[keys[i]] = r[i]; };
    const RF = SP.rampFrom;                  // Fell auch als rampFrom-Schlüssel (plan/04 §3.1) annehmen
    if (col) { put(FUR_KEY.fur, ramp(col)); if (RF) put(RF(FUR_KEY.fur[2]), ramp(col)); }
    if (col2) { put(FUR_KEY.fur2, ramp(col2)); if (RF) put(RF(FUR_KEY.fur2[2]), ramp(col2)); }
    let pal = typeof SP.recolor === 'function' ? SP.recolor(group, map) : null;
    if (pal === undefined) pal = null;
    if (petPals.size >= 64) petPals.clear();
    petPals.set(key, pal);
    return pal;
  }
  // true = als Frame gezeichnet; false = die Art zeichnet selbst (draw)
  function drawSprite(S, pet) {
    const SP = PS.Sprites, sp = speciesOf(pet);
    if (!sp || typeof sp.sprite !== 'function' || !SP || typeof SP.draw !== 'function' || typeof SP.has !== 'function') return false;
    if (typeof SP.ready === 'function' && !SP.ready(1)) return false;
    const name = callSpecies(pet, 'sprite', pet, S);
    if (typeof name !== 'string' || !SP.has(name)) return false;
    const pal = petPal(SP, pet);
    if (pal === undefined) return false;                // Fellfarbe nicht umfärbbar: Art zeichnet selbst
    const f = typeof SP.frame === 'function' ? SP.frame(name) : null;
    const flip = pet.dir < 0;
    let x = pet.x;
    if (!f || (f.px === 0 && f.py === f.sh)) {          // ohne eigenen Pivot (unten links): mittig über den Fußpunkt
      const half = f ? f.sw / 4 : (sp.w || 12) / 2;
      x = flip ? pet.x + half : pet.x - half;
    }
    PET_OPTS.flip = flip;
    PET_OPTS.pal = pal;
    SP.draw(PS.Art.g(), name, x, pet.y, PET_OPTS);
    return true;
  }

  // ---------------------------------------------------------------------------
  // S.pets anlegen (fehlt in sehr alten Zuständen)
  function ensure(S) {
    if (!Array.isArray(S.pets)) S.pets = [];
    return S.pets;
  }

  // Ein Tier der Art sp in der Kern-Form (Laufzeitfelder: mode, wait, route, stairT, vy, goal, bounce, anim)
  function makePet(id, species, sp, L, loc, at) {
    const level = Number.isInteger(at.level) && at.level >= 0 && at.level < L.levels.length ? at.level : L.entry.level;
    const x = L.clampX(level, isNum(at.x) ? at.x : L.entry.x);
    const look = Object.assign({}, sp.look || {}, at.look && typeof at.look === 'object' ? JSON.parse(JSON.stringify(at.look)) : {});
    return {
      id, species, home: at.home === undefined ? loc : at.home, loc, level, x, y: L.floorY(level), dir: -1,
      mode: at.mode === 'sleep' ? 'sleep' : 'sit', wait: isNum(at.wait) ? at.wait : 2, route: [], stairT: 0, vy: 0,
      goal: null, look, bounce: 0, anim: 0, ext: {},
    };
  }

  // ---------------------------------------------------------------------------
  // Verhalten
  function land(S, pet, sp) {
    const L = Lof(pet);
    pet.y = L.floorY(pet.level) - (pet.dropBed ? bedDy(sp) : 0);
    pet.vy = 0;
    pet.bounce = 1;
    sfx(S, pet, sound(sp, 'land', 'land'), { pitch: 1.5, volume: 0.6 });
    if (pet.dropBed) { pet.mode = 'sleep'; pet.wait = U.rand(15, 30); pet.dropBed = false; }
    else { pet.mode = 'sit'; pet.wait = U.rand(1, 2.5); if (U.chance(0.5)) sfx(S, pet, sound(sp, 'happy', 'meow')); }
  }
  const bedDy = (sp) => (sp && isNum(sp.bedDy) ? sp.bedDy : 3);

  // Ist o ein Körbchen der Tierart? species.bed ist ein Tag (z. B. 'tierbett') oder ein Typname.
  const isBed = (o, sp) => !!(sp && sp.bed) && (o.type === sp.bed || (!!PS.World && PS.World.hasTag(o, sp.bed)));
  // Erstes Körbchen der Tierart im Ort des Tieres (nicht in der Hand)
  function bedFor(S, pet, sp) {
    if (!sp || !sp.bed) return null;
    const loc = locOf(pet), list = S.objects || [];
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (isBed(o, sp) && !o.held && locOf(o) === loc) return o;
    }
    return null;
  }
  function charsAt(S, loc) {
    const out = [];
    for (const c of S.chars || []) if (locOf(c) === loc) out.push(c);
    return out;
  }
  const bedX = (o) => {
    const t = (PS.R.types && PS.R.types[o.type]) || (PS.TYPES && PS.TYPES[o.type]);
    return o.x + Math.round(((t && t.w) || 16) / 2);
  };

  // Ziel einer Tierart (species.decide) oder das Katzenverhalten: Körbchen, zu einer Figur, umherstreifen
  function decide(S, pet, sp) {
    const L = Lof(pet), loc = locOf(pet);
    const bed = bedFor(S, pet, sp);
    if (sp && typeof sp.decide === 'function') {
      const g = callSpecies(pet, 'decide', S, pet, { L, chars: charsAt(S, loc), bed });
      if (g && goal(S, pet, sp, g)) return;
    }
    const r = U.random();
    const chars = charsAt(S, loc);
    if (r < 0.25 && bed) {
      pet.goal = 'sleep';
      setRoute(pet, bed.level, bedX(bed));
    } else if (r < 0.5 && chars.length) {
      const c = U.pick(chars);
      if (c.mode !== 'held' && c.mode !== 'fall') { pet.goal = null; setRoute(pet, c.level, c.x + U.pick([-10, 10])); }
      else pet.wait = 2;
    } else {
      const n = L.levels.length;
      let lvl = pet.level;
      if (U.chance(0.2) && n > 1 && (!sp || sp.stairs !== false)) lvl = n === 2 ? 1 - pet.level : (pet.level + 1 + U.randi(0, n - 2)) % n;
      const w = L.levels[lvl].walk;
      pet.goal = null;
      setRoute(pet, lvl, U.rand(w[0] + 8, w[1] - 8));
    }
  }

  // Ziel aus species.decide: { kind: 'goto', level, x } | { kind: 'sleep' } | { kind: 'follow', id, dur }
  function goal(S, pet, sp, g) {
    const L = Lof(pet);
    if (g.kind === 'goto' && isNum(g.x)) {
      const lvl = Number.isInteger(g.level) && g.level >= 0 && g.level < L.levels.length ? g.level : pet.level;
      pet.goal = null;
      setRoute(pet, lvl, g.x);
      return true;
    }
    if (g.kind === 'sleep') {
      const bed = bedFor(S, pet, sp);
      if (!bed) { pet.mode = 'sleep'; pet.wait = isNum(g.dur) ? g.dur : U.rand(15, 30); return true; }
      pet.goal = 'sleep';
      setRoute(pet, bed.level, bedX(bed));
      return true;
    }
    if (g.kind === 'follow' && typeof g.id === 'string') {
      pet.goal = { kind: 'follow', id: g.id, left: isNum(g.dur) ? g.dur : 20 };
      return follow(S, pet);
    }
    return false;
  }

  // Einer Figur hinterherlaufen, solange goal.left reicht und sie im selben Ort ist
  function follow(S, pet) {
    const g = pet.goal, c = (S.chars || []).find((x) => x.id === g.id);
    if (!c || locOf(c) !== locOf(pet) || g.left <= 0 || c.mode === 'held' || c.mode === 'fall') { pet.goal = null; return false; }
    const side = c.x > pet.x ? -10 : 10;
    if (c.level === pet.level && Math.abs(c.x + side - pet.x) < 6) { pet.mode = 'sit'; pet.wait = 0.6; return true; }
    setRoute(pet, c.level, c.x + side);
    return true;
  }

  // Ein Tier, ein Teilschritt. dt = Spielzeit (Laufen, Warten, Schlafen), realDt = echte Zeit (Fallen,
  // Hüpfen, Tragen, Animation).
  function updatePet(S, pet, dt, realDt) {
    const sp = speciesOf(pet);
    pet.anim += realDt;
    if (pet.bounce > 0) pet.bounce = Math.max(0, pet.bounce - realDt * 3);
    if (pet.goal && typeof pet.goal === 'object') pet.goal.left -= dt;
    const L = Lof(pet);
    switch (pet.mode) {
      case 'held': return;
      case 'carried': PS.Life.tickCarried(S, pet); return;
      case 'travel': PS.Loc.tickTravel(S, pet, dt, realDt); return;   // Reise (Spur D): am Ende sitzt es
      case 'fall': {
        pet.vy += GRAVITY * realDt;
        if (sp && isNum(sp.fallMax)) pet.vy = Math.min(pet.vy, sp.fallMax);
        pet.y += pet.vy * realDt;
        const target = L.floorY(pet.level) - (pet.dropBed ? bedDy(sp) : 0);
        if (pet.y >= target) land(S, pet, sp);
        return;
      }
      case 'hop': {
        pet.vy += GRAVITY * realDt;
        pet.y += pet.vy * realDt;
        if (pet.y >= L.floorY(pet.level)) { pet.y = L.floorY(pet.level); pet.vy = 0; pet.mode = 'sit'; pet.wait = 1.5; pet.bounce = 0.6; }
        return;
      }
      case 'walk':
      case 'follow': {
        if (stepRoute(pet, dt, (sp && sp.speed) || 26)) {
          const sleep = pet.goal === 'sleep';
          pet.mode = sleep ? 'sleep' : 'sit';
          pet.wait = sleep ? U.rand(15, 30) : U.rand(2, 5);
          if (sleep) pet.y = L.floorY(pet.level) - bedDy(sp);
          if (!pet.goal || typeof pet.goal !== 'object') pet.goal = null;
          else pet.wait = 0.6;                       // folgen: kurz sitzen, dann weiter
        }
        return;
      }
      case 'sleep': {
        pet.wait -= dt;
        if (pet.anim % 3 < realDt) puff(S, pet, 'zzz', pet.x + 3, pet.y - 8, 1, { vx: 5, vy: -8, life: 2 });
        if (pet.wait <= 0) { pet.mode = 'sit'; pet.wait = 1; pet.y = L.floorY(pet.level); }
        return;
      }
      default: {
        // sit
        pet.wait -= dt;
        pet.y = L.floorY(pet.level);
        if (pet.wait > 0) return;
        if (pet.goal && typeof pet.goal === 'object' && follow(S, pet)) return;
        decide(S, pet, sp);
      }
    }
  }

  // ---------------------------------------------------------------------------
  const EMPTY = Object.freeze([]);
  const Pets = (PS.Pets = {
    /** S.pets anlegen, falls es fehlt. @returns {object[]} S.pets */
    ensure,
    /**
     * Alle Tiere (loc: nur die dieses Ortes, dann eine neue Liste). Ohne loc die geteilte Liste S.pets:
     * nicht verändern und nicht aufheben.
     * @returns {object[]}
     */
    list(S, loc) {
      const l = Array.isArray(S.pets) ? S.pets : EMPTY;
      if (loc == null) return l;
      return l.filter((p) => locOf(p) === loc);
    },
    /** Tier mit dieser id oder null */
    find(S, id) {
      const l = Pets.list(S);
      for (let i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
      return null;
    },
    /** Tierart-Definition eines Tieres (PS.R.species) oder null */
    species: speciesOf,
    /** Schlüsselrampen für Tierfell in tier.*-Frames (plan/04 §3.3) */
    FUR_KEY,
    /** Ist e ein Tier dieses Zustands? */
    isPet: (S, e) => !!e && Pets.list(S).indexOf(e) >= 0,
    /**
     * Tier erzeugen; null bei 12 Tieren insgesamt oder 6 im Zielort (PS.LIMITS), unbekannter Art, unbekanntem
     * Ort oder vergebener id. Ohne Ort: zuhause am entry. Sendet petSpawned. Ohne Zufall.
     * @param {string} species  Tierart aus PS.R.species
     * @param {{loc?: string, level?: number, x?: number, id?: string, home?: string|null, look?: object,
     *   mode?: string, wait?: number}} [at]
     * @returns {object|null}
     */
    spawn(S, species, at) {
      at = at || {};
      const sp = PS.R.species[species];
      if (!sp) return null;
      const loc = at.loc != null ? at.loc : PS.Loc.home;
      const L = PS.Loc.get(loc);
      if (!L) return null;
      const list = Pets.list(S);
      if (list.length >= LIM().pets || list.filter((p) => locOf(p) === loc).length >= LIM().petsPerLoc) return null;
      if (at.id != null && (typeof at.id !== 'string' || !at.id || Pets.find(S, at.id))) return null;
      ensure(S);
      let id = at.id;
      if (!id) { let n = 1; while (Pets.find(S, species + '~' + n)) n++; id = species + '~' + n; }
      const pet = makePet(id, species, sp, L, loc, at);
      S.pets.push(pet);
      PS.emit('petSpawned', { S, pet });
      return pet;
    },
    /**
     * Tier aus einem gespeicherten Datensatz still herstellen (Spielstand, Kern-Wunsch Spur B): Kern- und
     * Laufzeitfelder der Art rec.species am entry seines Ortes, nicht in S.pets, ohne Ereignis, ohne
     * Grenzprüfung. Lage, Aussehen und ext setzt danach der Spielstand. null bei unbekannter Art.
     * @param {{id: string, species: string, loc?: string}} rec
     * @returns {object|null}
     */
    blank(S, rec) {
      const sp = rec && typeof rec.species === 'string' ? PS.R.species[rec.species] : null;
      if (!sp || typeof rec.id !== 'string' || !rec.id) return null;
      const L = (rec.loc != null && PS.Loc.get(rec.loc)) || PS.Loc.get();
      return makePet(rec.id, rec.species, sp, L, L.id, {});
    },
    /** Tier entfernen (wer es trägt, lässt los; was es trägt, fällt herunter). @returns {boolean} */
    remove(S, id) {
      const pet = Pets.find(S, id);
      if (!pet) return false;
      ensure(S);
      const all = (S.chars || []).concat(S.pets);
      for (const e of all) if (e.mode === 'carried' && e.carrier && e.carrier.kind === 'pet' && e.carrier.id === id) PS.Sim.detach(S, e);
      S.pets.splice(S.pets.indexOf(pet), 1);
      return true;
    },
    /** Trefferfläche zum Antippen und Tragen (Naht C → E): {x0, x1, y0, y1} oder null */
    box(pet) {
      const sp = speciesOf(pet);
      if (sp && typeof sp.box === 'function') {
        const b = callSpecies(pet, 'box', pet);
        if (b) return b;
      }
      const w = (sp && sp.w) || 12, h = (sp && sp.h) || 10;
      return { x0: pet.x - w / 2 - 4, x1: pet.x + w / 2 + 4, y0: pet.y - h - 4, y1: pet.y + 3 };
    },
    /**
     * Ein Tier zeichnen (Naht A → E: PS.Art.drawActors ruft das); unbekannte Art: nichts. Hat die Art
     * sprite(pet, S) → Frame-Name und gibt es den Frame (PS.Sprites, plan/04 §5.4/§6.4), wird der Frame gezeichnet,
     * sonst ihre draw (Mischbetrieb).
     */
    draw(S, pet) {
      if (drawSprite(S, pet)) return;
      callSpecies(pet, 'draw', S, pet);
    },

    /**
     * Alle Tiere einen Teilschritt weiter (Naht A → E aus tickOnce, auch als PS.Sim.updateCat).
     * @param {number} dt  Spielzeit
     * @param {number} [realDt]  echte Zeit (Standard dt)
     */
    update(S, dt, realDt) {
      const list = ensure(S);
      const r = realDt == null ? dt : realDt;
      for (let i = 0; i < list.length; i++) updatePet(S, list[i], dt, r);
    },

    /** Antippen: Ton, Herzchen, hüpfen (species.tap zusätzlich); sendet petTapped. */
    tap(S, pet) {
      if (!pet) return;
      const sp = speciesOf(pet);
      sfx(S, pet, sound(sp, 'tap', 'meow'), { pitch: U.rand(0.9, 1.2) });
      puff(S, pet, 'heart', pet.x, pet.y - 10, 3, { vy: -18 });
      if (pet.mode !== 'held' && pet.mode !== 'fall' && pet.mode !== 'carried') {
        pet.mode = 'hop';
        pet.route = [];
        pet.vy = -70;
      }
      callSpecies(pet, 'tap', S, pet);
      PS.emit('petTapped', { S, pet });
    },
    /** Aufheben (Finger): Modus held */
    pickUp(S, pet) {
      if (pet.mode === 'carried') PS.Sim.detach(S, pet);
      pet.mode = 'held';
      pet.route = [];
      pet.goal = null;
      pet.dropBed = false;
      sfx(S, pet, sound(speciesOf(pet), 'pickup', 'meow'), { pitch: 1.2 });
    },
    /** Am Finger halten: (x, y) = Fingerposition, Pfoten hängen darunter */
    hold(S, pet, x, y) {
      const sp = speciesOf(pet), L = Lof(pet);
      const h = (sp && sp.holdH) || 8;
      pet.x = U.clamp(x, 8, L.width - 8);
      pet.y = y + h - 3;
    },
    /**
     * Loslassen an der Fingerstelle (x, y): auf das Körbchen der Art (großzügig) → schläft dort, sonst landen
     * wie Figuren (L.landing). Zusammenbringen mit Figuren (petDropped) regelt PS.Sim.dropAt (Spur A).
     */
    drop(S, pet, x, y) {
      const sp = speciesOf(pet), L = Lof(pet);
      pet.dropBed = false;
      pet.x = U.clamp(pet.x, 8, L.width - 8);
      let bed = null, best = 1e9;
      for (const o of S.objects || []) {
        if (o.held || !isBed(o, sp) || locOf(o) !== locOf(pet)) continue;
        const r = L.objRect(o);
        if (x >= r.x - 4 && x <= r.x + r.w + 4 && y >= r.y - 12 && y <= r.y + r.h + 6) {
          const d = Math.abs(x - (r.x + r.w / 2)) + Math.abs(y - (r.y + r.h / 2));
          if (d < best) { best = d; bed = o; }
        }
      }
      if (bed) {
        pet.level = bed.level;
        pet.x = bedX(bed);
        pet.dropBed = true;
      } else {
        const at = L.landing(x, y);
        pet.level = at.level;
        pet.x = at.x;
      }
      const floor = L.floorY(pet.level);
      if (pet.y > floor) pet.y = floor - 1;
      pet.vy = 0;
      pet.mode = 'fall';
      if (floor - pet.y > 30) sfx(S, pet, sound(sp, 'pickup', 'meow'), { pitch: 1.3 });
    },
  });

  // alte Namen: Tick aller Tiere, Katze antippen; Cmd.tapPet für die Bedienung (Kern-Wunsch Spur C)
  Sim.updateCat = function (S, dt, realDt) { Pets.update(S, dt, realDt); };
  Sim.Cmd = Sim.Cmd || {};
  /** Tier antippen (ohne pet: die Katze). */
  Sim.Cmd.tapCat = function (S, pet) { Pets.tap(S, pet || Pets.find(S, 'katze') || Pets.list(S)[0]); };
  /** Ein bestimmtes Tier antippen. */
  Sim.Cmd.tapPet = function (S, pet) { Pets.tap(S, pet); };
})(globalThis.PS = globalThis.PS || {});
