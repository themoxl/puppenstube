// Puppenstube – Simulation: Zustand, Tick, Figuren, Bedürfnisse, Möbel benutzen, Befehle. Spur A.
// Reine Logik ohne Zeichnen, damit sie unter Node testbar bleibt.
// Weitere Teile von PS.Sim (zur Laufzeit über PS.Sim aufgerufen):
//   11-kalender.js  Sim.daylight                 21-autonomie.js  Sim.decide, Sim.Autonomy
//   22-leben.js     Sim.attach, Sim.detach       25-dinge.js      Sim.give/take/putDown/useItem/dropAt
//   23-tiere.js     Sim.updateCat, Cmd.tapCat    26-partikel.js   Sim.puff, Sim.updateParticles
// Einträge dieser Datei aus 02 §4 (Stand R3 teils Stubs): Sim.walkTo, busy, isVisible, sfx, loop, say,
// tickOnce, travelGroup, Cmd.travel. Nähte zu anderen Spuren: update → PS.Time.step (E), Modus travel →
// PS.Loc.tickTravel (D), Modus carried → PS.Life.tickCarried (E), Cmd.travel → PS.Loc.travel (D).
// Stand A1: Objekttypen kommen aus der Registry PS.R.types (Grundhaus und Packs). Antippen über die
// Tipp-Bibliothek PS.R.taps, Effekte beim Benutzen über PS.R.poses[pose].fx (oder use.fx), Sonderregeln
// über use.open/start/end/rateMod und type.tick, Zimmerlicht über type.light. Pack-Code läuft geschützt
// (hook: Fehler zählen für das Pack, Quarantäne); kein Typname steht mehr im Kern.
// Stand A2: Figuren haben c.stage (Lebensphase, 02 §4.10) statt c.kind; Tempo und Tragehöhe kommen aus den
// Maßen der Phase (metricsOf); ohne walk (Baby) kein Laufen, ohne autonomy keine eigenen Pläne.
// Posen: poseName/poseDef (PS.R.poses, Pack in Quarantäne → leere Pose);
// Schlafposen (pose.sleep) wecken beim Antippen und enden mit toggleDay. Kleider: PS.Sim.outfits().
// Ereignisse: objectTapped, objectUseStart, objectUseEnd (mit t), danach PS.Skills.practice bei type.skill.
// Stand A3 (02 §4.6–4.9):
// - Bedürfnisse kommen aus PS.R.needs (PS.NEEDS = Namen nach order; Verfall decay × decayMod × Filter needDecay,
//   nie unter min, nur für die Lebensphasen in stages). Ereignisse needLow (fällt unter low) und needFull (100).
// - Benutzen füllt use.ads auf (Kurzform need/rate), mal rateMod und Filter useRate; use.stages (wer darf),
//   use.prefer (Vorrang, früher type.owner), use.done (eigenes Ende, sonst Schlafregel bei dur 0).
// - Stimmung in zwei Stufen (Grundstimmung happy/neutral/sad aus Mittel und Minimum, Filter moodScore; dann die
//   Pack-Stimmung aus PS.R.moods mit test(S, c) und höchster priority). c._mood je Schritt, moodChanged beim
//   Wechsel, das Symbol der Stimmung (moods.icon) erscheint dann 2,6 s über dem Kopf (c.bubble).
// - Ziele c.goal: { type: 'use', objId, slot } (Platz reserviert), 'goto', 'chat', 'pet' (Kern), sonst
//   { type: 'action', action, … } aus walkTo. Bei Ankunft ruft der Kern arrive(S, c, goal) der Aktion.
// - PS.Sim.walkTo (auch in andere Orte über PS.Loc.travel mit then) und PS.Sim.busy (Modus 'busy', c.busy;
//   danach done(S, c, data, interrupted) der Aktion und Übung über action.skill). Aktionen müssen registriert sein.
// - Nutzwert-Auswahl und Grundaktionen: 21-autonomie.js. Ticks der Packs (tick, tickSlow) nach den Objekten.
// - Geometrie je Entität über PS.Loc.of(e) (Wege, Böden, Plätze; Spur D), PS.W nur noch für Loslassen/Tragen.
// Stand A4 (02 §4.20, Mechanik in 25-dinge.js):
// - Cmd.drop und Cmd.dropObj fragen zuerst PS.Sim.dropAt (Zusammenbringen); danach Möbel benutzen bzw. Landen
//   über die Geometrie des Ortes (L.objRect, L.landing, L.floorY, L.width, L.placeX falls vorhanden). Tiere
//   über PS.Pets.pickUp/hold/drop (Spur E, Feature-Abfrage), sonst wie bisher die Katze.
// - c.dropAct = { action, target }: nach dem Aufkommen startet der Kern diese Aktion als Wunsch des Kindes
//   (PS.Sim.Autonomy.runAction), z. B. kern:umarmen nach dem Fallenlassen auf eine Figur. Wie dropUse ein
//   Feld des Fallens; cancel und Aufheben löschen es.
// - Hand-Ding benutzen (Aktion kern:handding, busy mit data.item): use.ads des Dings wirken je Sekunde wie bei
//   Möbeln (Filter useRate mit o: null und item), die Bedürfnisse sinken dabei nicht.
// - Lebensphasen mit softFall (Baby) sinken höchstens 60 px/s und landen auf Funkeln, ohne whee (03 §2.1).
// - Ereignisse: charSelected (Antippen einer Figur), charPickedUp (Hochheben einer Figur).
// Stand A5 (02 §4.12 KW3, §4.13 KW8, §4.21):
// - tickOnce(S, dt, realDt): dt = Spielzeit (clock, Bedürfnisse, Zustände, Benutzen, busy, Entscheiden,
//   Abklingzeiten, tick/tickSlow der Packs), realDt = echte Zeit (S.time, Animation, Fallen, Partikel, Antippen,
//   Wege des Kindes mit goal.fromUser). Spielzeit: PS.Sim.gameNow(S) = S.gameTime (zählt PS.Time.step, Spur E),
//   ohne Spur E das Laufzeitfeld S._gt. type.tick bekommt (S, o, dt, realDt).
// - Grobe Simulation: Ist S._viewLoc gesetzt, rechnet der Kern Figuren und Objekte anderer Orte nur alle 0,5 s
//   mit gesammelter Zeit und still (isVisible, sfx, say, Partikel, fx). Laufzeitfelder e._accG/_accR.
// - PS.Sim.walkSpeed(S, c): Maße × walkMul der Zustände, dann Filter walkSpeed. PS.Sim.loop → PS.audio.loop.
// - objectUseStart.fromUser: das Kind hat die Figur hingeschickt oder dorthin fallen gelassen.
(function (PS) {
  'use strict';
  const U = PS.U, W = PS.W;
  const Sim = (PS.Sim = PS.Sim || {});
  // Registry der Objekttypen (02 §4.2), gefüllt von PS.Packs.activate. PS.TYPES ist der alte Name dafür
  // (derselbe Verweis), damit Dateien anderer Spuren weiter funktionieren.
  const types = PS.R.types;
  PS.TYPES = types;

  // Bedürfnisse (02 §4.6): Namen aus PS.R.needs nach order (bei Gleichstand Registrierreihenfolge). PS.NEEDS ist
  // diese Liste (Anzeige, Spielstand, Invarianten lesen sie); beim Aktivieren neu gefüllt, derselbe Verweis.
  // Vor dem Aktivieren gelten die vier Grundbedürfnisse. DECAY und LOW sind die alten Werte (nur zur Auskunft).
  const NEEDS = ['hunger', 'energy', 'fun', 'hygiene'];
  const DECAY = { hunger: 0.30, energy: 0.16, fun: 0.36, hygiene: 0.20 };   // pro Sekunde
  const LOW = 35;              // ab hier Gedankenblase (Standard für needs[n].low)
  const CYCLE = 480;           // Sekunden für einen ganzen Tag
  const GRAVITY = PS.GRAVITY;
  const SOFT_FALL = 60;        // px/s: so schnell sinken Lebensphasen mit softFall (Baby) höchstens
  PS.NEEDS = NEEDS;
  PS.CYCLE = CYCLE;
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const isName = (v) => typeof v === 'string' && v.length > 0;
  const hasFilter = (name) => PS.Events.count(name, 'filter') > 0;
  const needOwner = (n) => PS.Packs.owner('needs', n);
  const needMin = (n) => { const d = PS.R.needs[n]; return d && isNum(d.min) ? d.min : 5; };
  const needLow = (n) => { const d = PS.R.needs[n]; return d && isNum(d.low) ? d.low : LOW; };
  const needWeight = (n) => { const d = PS.R.needs[n]; return d && isNum(d.weight) && d.weight >= 0 ? d.weight : 1; };
  /** Gilt das Bedürfnis für die Lebensphase der Figur (needs[n].stages, fehlt: alle)? */
  function needApplies(c, n) {
    const d = PS.R.needs[n];
    return !d || !d.stages || d.stages.indexOf(PS.Life.stage(c)) >= 0;
  }
  function refreshNeeds() {
    const reg = PS.R.needs, names = Object.keys(reg);
    if (!names.length) return;
    const ord = (n) => (isNum(reg[n].order) ? reg[n].order : 1000);
    const idx = {};
    names.forEach((n, i) => { idx[n] = i; });
    names.sort((a, b) => ord(a) - ord(b) || idx[a] - idx[b]);
    NEEDS.length = 0;
    for (const n of names) NEEDS.push(n);
  }
  PS.on('activated', refreshNeeds);

  // Startwert eines Bedürfnisses für eine neue Figur (needs[n].start = [von, bis], ganze Zahlen)
  function startNeed(n) {
    const d = PS.R.needs[n], s = d && d.start;
    return Array.isArray(s) && isNum(s[0]) && isNum(s[1]) ? U.randi(s[0], s[1]) : U.randi(70, 95);
  }
  // Fehlende Bedürfniswerte ergänzen (neue Packs, neue Figuren): gilt es für die Phase, Startwert, sonst 100.
  function ensureNeeds(c) {
    if (!c.needs) c.needs = {};
    for (let i = 0; i < NEEDS.length; i++) {
      const n = NEEDS[i];
      if (!isNum(c.needs[n])) c.needs[n] = needApplies(c, n) ? startNeed(n) : 100;
    }
  }
  /**
   * Bedürfnis setzen, begrenzt auf [min, 100]; sendet needLow (fällt unter low) bzw. needFull (erreicht 100).
   * @returns {number} neuer Wert
   */
  function setNeed(S, c, n, v, d = PS.R.needs[n]) {
    const prev = c.needs[n];
    const min = d && isNum(d.min) ? d.min : 5;
    v = v < min ? min : v > 100 ? 100 : v;
    c.needs[n] = v;
    if (isNum(prev)) {
      const low = d && isNum(d.low) ? d.low : LOW;
      if (prev >= low && v < low) PS.emit('needLow', { S, c, need: n });
      else if (prev < 100 && v >= 100) PS.emit('needFull', { S, c, need: n });
    }
    return v;
  }

  // Kleider: PS.R.looks.outfits (Kern und Packs, 03-kern-inhalt.js); vor dem Aktivieren die Kernliste PS.OUTFITS
  function outfits() {
    const list = PS.R.looks.outfits;
    return list && list.length ? list : PS.OUTFITS;
  }
  // nächstes Alltagskleid nach Index i (Kleiderschrank; alltag: false wird übersprungen)
  function nextOutfit(i) {
    const list = outfits(), n = list.length;
    for (let k = 1; k <= n; k++) if (list[(i + k) % n].alltag !== false) return (i + k) % n;
    return i;
  }

  // Maße der Lebensphase einer Figur (PS.Life.metrics, Spur E); nie null: unbekannte Phase → erwachsen
  const ADULT = { h: 24, hw: 10, hh: 9, bw: 8, bh: 8, lh: 6, speed: 30, walk: true, stairs: true, autonomy: true, voice: 1, pantsH: 3 };
  function metricsOf(c) {
    return PS.Life.metrics(c) || PS.R.stages.erwachsen || ADULT;
  }

  // Posen (02 §4.5): Name der Pose einer Figur und ihre Definition. Unbekannt oder Pack in Quarantäne: leer.
  const NO_POSE = Object.freeze({});
  const hasOwn = Object.prototype.hasOwnProperty;
  function poseName(c) {
    if (c.mode === 'use' && c.use) return c.use.pose;
    if (c.mode === 'busy' && c.busy) return c.busy.pose;
    return c.mode;
  }
  function poseDef(name) {
    if (name == null || !hasOwn.call(PS.R.poses, name)) return NO_POSE;
    const owner = PS.Packs.owner('poses', name);
    return owner && PS.Packs.blocked(owner) ? NO_POSE : PS.R.poses[name];
  }
  /** Schläft die Figur gerade (Pose mit sleep: true, z. B. im Bett)? */
  const isSleeping = (c) => !!poseDef(poseName(c)).sleep;

  /**
   * Laufzeitfelder und fehlende Bedürfnisse einer Figur ergänzen (neue Figuren aus PS.Life.spawn/recall, alte
   * Spielstände). Vorhandene Werte bleiben. Zufall in fester Reihenfolge: Bedürfnisse, autoWait, bubbleT, anim.
   * @returns {object} c
   */
  function initChar(S, c) {
    ensureNeeds(c);
    const set = (k, v) => { if (c[k] === undefined) c[k] = v; };
    set('dir', 1);
    set('mode', 'idle'); set('route', []); set('stairT', 0); set('goal', null); set('use', null); set('busy', null);
    set('idleT', 0);
    if (c.autoWait === undefined) c.autoWait = U.rand(1, 3);
    set('cmdT', 99); set('vy', 0); set('bubble', null);
    if (c.bubbleT === undefined) c.bubbleT = U.rand(2, 6);
    set('emote', null); set('talkT', 0); set('bounce', 0);
    if (c.anim === undefined) c.anim = U.rand(0, 10);
    set('stepT', 0); set('partner', null);
    if (c.y === undefined && Number.isInteger(c.level)) c.y = floorY(c);
    return c;
  }

  // Startfamilie aus dem Grundhaus (packs/00-grundhaus/40-familie.js, api.startFamily); auch vor dem Aktivieren
  function startFamily(S, v) {
    const d = PS.Packs.def('grundhaus');
    const api = d && d.api;
    return api && typeof api.startFamily === 'function' ? api.startFamily(S, v) || [] : [];
  }

  /**
   * Neuer Zustand (02 §4.1, §4.3, §4.14): Platzierungen aller aktiven Packs (PS.World.placeAll), Startfamilie
   * des Grundhauses; Tiere legt das Pack katze in newGame an (S.pets). Neues Spiel (ohne opts.load): danach
   * S.ext über PS.Save.initExt (Spur B, falls vorhanden), charSpawned { reason: 'start' } je Startfigur,
   * newGame und loaded aller Packs, Ereignis stateNew.
   * @param {{load?: boolean, familie?: number}} [opts]  load: nur der Grundzustand zum Laden eines Spielstands (PS.Save.apply
   *   führt danach seine eigene Kette aus: sanitize, Platzierungen neuer Packs, added, loaded, stateLoaded);
   *   familie: Variante der Startfamilie (PS.Spiele, plan/05 hd-3; 0 oder ohne: die bekannte); 'leer' (plan/06 §3,
   *   „Familie gründen“): Haus, Garten und Platzierungen ohne Startfamilie und ohne Tier. Solange newGame läuft, steht
   *   S._leer (Laufzeit): Packs legen dann keine Start-Bewohner oder -Tiere an (katze).
   * @returns {object} S
   */
  function newState(opts) {
    const S = {
      version: 1,
      clock: 0.12,
      objects: [],
      chars: [],
      pets: [],
      particles: [],
      selectedId: null,
      time: 0,
    };
    PS.World.placeAll(S);
    const leer = !!opts && opts.familie === 'leer' && !opts.load;
    const family = leer ? [] : startFamily(S, opts && opts.familie);
    if (opts && opts.load) return S;
    if (PS.Save && typeof PS.Save.initExt === 'function') PS.Save.initExt(S);
    for (const c of family) PS.emit('charSpawned', { S, c, reason: 'start' });
    if (leer) S._leer = true;
    PS.Packs.run('newGame', S);
    delete S._leer;
    PS.Packs.run('loaded', S);
    PS.emit('stateNew', { S });
    return S;
  }

  // ---------------------------------------------------------------------------
  // Zuschauer (02 §4.12, KW3): Nur der angezeigte Ort (S._viewLoc, Laufzeitfeld, setzt die Bedienung) bekommt
  // Partikel, Töne, fx und Plapper-Stimmen. Ohne S._viewLoc ist jeder Ort sichtbar (ein Ort, Tests).
  // quietLoc: Ort, den tickOnce gerade grob rechnet (Ort ohne Zuschauer); solange ist alles still.
  // curS: Zustand des laufenden Teilschritts (sfx mit at, say), sonst PS.state.
  let quietLoc = null, curS = null;
  const stateNow = () => curS || PS.state || null;

  /**
   * Wird der Ort gerade angezeigt? Nur dann Partikel, Töne, fx und Plappern (Packs fragen hier, 02 §4.12).
   * loc null (alte Form ohne Ort, z. B. puff(S, kind, …)): der Ort, den der Kern gerade rechnet.
   * @param {object} S
   * @param {string|null} loc  Orts-Id
   * @returns {boolean}
   */
  function isVisible(S, loc) {
    if (loc == null) return !quietLoc;
    if (loc === quietLoc) return false;
    return !S || !S._viewLoc || loc === S._viewLoc;
  }
  // Ist eine Figur, ein Tier oder Objekt zu sehen (und zu hören)? (Zustand S, sonst der laufende)
  const seen = (e, S) => !quietLoc && isVisible(S || stateNow(), locOf(e));

  /**
   * Klang abspielen (PS.Sim.sfx, 02 §4.15; unter Node still). In Orten ohne Zuschauer still: während der Kern
   * einen solchen Ort rechnet, und wenn opts.at (Orts-Id, Figur, Tier oder Objekt) nicht angezeigt wird.
   * @param {{pitch?: number, volume?: number, at?: object|string}} [opts]
   */
  function sfx(name, opts) {
    if (quietLoc) return;
    const at = opts && opts.at;
    if (at != null && !isVisible(stateNow(), typeof at === 'string' ? at : locOf(at))) return;
    PS.hooks.sfx(name, opts);
  }

  // Verzögerter Klang in echter Zeit (statt setTimeout): Laufzeitfeld S._later, wird nie gespeichert.
  function later(S, delay, name, opts) {
    (S._later || (S._later = [])).push({ at: S.time + delay, sfx: name, opts: opts || null });
  }

  function runLater(S) {
    const list = S._later;
    let j = 0;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.at <= S.time) sfx(e.sfx, e.opts || undefined);
      else list[j++] = e;
    }
    list.length = j;
  }

  /**
   * Figur plappert n Silben in einer Stimmung (PS.Sim.say); hält den Mund offen, solange sie spricht.
   * In einem Ort ohne Zuschauer bleibt sie stumm (der Mund bewegt sich trotzdem).
   */
  function say(c, mood, n) {
    const d = seen(c) ? PS.hooks.babble(c.voice, mood, n) || 0 : 0;
    c.talkT = Math.max(c.talkT, d || 0.8);
  }

  // ---------------------------------------------------------------------------
  // Einstiegspunkte für Aktionen und Packs (02 §4.12, §4.15). walkTo und busy stehen weiter unten (nach cancel).
  /**
   * Klang-Schleife an/aus (z. B. Radio, Regen; höchstens 2): PS.audio.loop (Spur C); unter Node und ohne
   * Schleifen-Unterstützung false. @returns {boolean} geschaltet
   */
  function loop(name, on) {
    return !!(PS.audio && typeof PS.audio.loop === 'function' && PS.audio.loop(name, on));
  }

  /** Gemeinsame Reise (PS.Loc.travelGroup, Spur D). @returns {boolean} */
  const travelGroup = (S, ids, to, opts) => PS.Loc.travelGroup(S, ids, to, opts);

  // ---------------------------------------------------------------------------
  // Pack-Code geschützt aufrufen (02 §2 Regel 8): Ein Fehler zählt für das Pack (nach 3 Fehlern Quarantäne),
  // im strikten Modus (Tests, #smoke) wird er geworfen. Pack in Quarantäne: nichts tun, undefined.
  // Ohne Allokation (heiße Pfade: rateMod und tick laufen je Spielschritt).
  function hook(owner, self, fn, where, a, b, c, d) {
    if (owner && PS.Packs.blocked(owner)) return undefined;
    try { return fn.call(self, a, b, c, d); } catch (err) { return PS.Packs.fail(owner, err, where); }
  }
  const typeOwner = (type) => PS.Packs.owner('types', type);
  const typeBlocked = (type) => { const id = typeOwner(type); return !!id && PS.Packs.blocked(id); };
  // Kann eine Figur das Objekt benutzen? (Typ mit use, sein Pack nicht in Quarantäne)
  function usable(o) {
    const t = types[o.type];
    return !!(t && t.use) && !typeBlocked(o.type);
  }
  /** Darf diese Lebensphase das Objekt benutzen (use.stages; fehlt: alle, die laufen können)? */
  function stageMayUse(c, u) {
    return !u.stages || u.stages.indexOf(PS.Life.stage(c)) >= 0;
  }
  // Ziel einer Figur: { type: 'use' | 'chat' | 'pet' | 'goto' | 'action', action?, … }
  const goalIs = (g, kind) => !!g && g.type === kind;

  // Aktionen (02 §4.7): registriert und ihr Pack nicht in Quarantäne
  const actionOwner = (id) => PS.Packs.owner('actions', id);
  function actionDef(id) {
    if (typeof id !== 'string' || !hasOwn.call(PS.R.actions, id)) return null;
    const owner = actionOwner(id);
    return owner && PS.Packs.blocked(owner) ? null : PS.R.actions[id];
  }

  // ---------------------------------------------------------------------------
  // Stimmung (02 §4.6). Grundstimmung wie v0.1: gewichtetes Mittel (Filter moodScore) und Minimum der
  // Bedürfnisse der eigenen Lebensphase; danach gewinnt die Pack-Stimmung mit der höchsten priority, deren
  // test(S, c) zutrifft. Der Kern kennt keine einzelnen Gefühle, nur priority, face, babble und icon.
  function baseMood(c, S) {
    let sum = 0, wsum = 0, min = 100;
    for (let i = 0; i < NEEDS.length; i++) {
      const n = NEEDS[i], v = c.needs[n];
      if (!isNum(v) || !needApplies(c, n)) continue;
      const w = needWeight(n);
      sum += w * v;
      wsum += w;
      if (v < min) min = v;
    }
    let avg = wsum > 0 ? sum / wsum : 100;
    if (S && hasFilter('moodScore')) avg = PS.filter('moodScore', avg, { S, c });
    if (min < 20 || avg < 40) return 'sad';
    if (avg > 62) return 'happy';
    return 'neutral';
  }
  // Pack-Stimmungen mit test, nach priority absteigend (bei Gleichstand Registrierreihenfolge)
  let moodList = [];
  PS.on('activated', () => {
    const reg = PS.R.moods, idx = {};
    const names = Object.keys(reg).filter((n) => typeof reg[n].test === 'function');
    names.forEach((n, i) => { idx[n] = i; });
    moodList = names.sort((a, b) => reg[b].priority - reg[a].priority || idx[a] - idx[b]);
  });
  // Ein Zustand mit mood (27-zustaende.js) wirkt wie eine Stimmung mit dessen priority; bei Gleichstand gewinnt
  // die Pack-Stimmung. Die Stimmung heißt dann wie der Zustand.
  function computeMood(S, c) {
    const cid = c.cond && Sim._internal.condMood ? Sim._internal.condMood(c) : null;
    const cprio = cid ? PS.R.conditions[cid].mood.priority : -Infinity;
    for (let i = 0; i < moodList.length; i++) {
      const id = moodList[i], m = PS.R.moods[id];
      if (m.priority < cprio) break;
      if (hook(PS.Packs.owner('moods', id), m, m.test, 'moods.test', S, c)) return id;
    }
    return cid || baseMood(c, S);
  }
  /**
   * Stimmung einer Figur: Name einer Pack-Stimmung (PS.R.moods) oder 'happy' | 'neutral' | 'sad'.
   * Liest den Wert des letzten Spielschritts (c._mood); vorher die Grundstimmung.
   */
  function mood(c, S) { return c._mood || baseMood(c, S); }
  // Stimmung (PS.R.moods) oder Zustand mit mood als Stimmung { priority, face, babble, icon } (zwischengespeichert)
  const condMoods = new WeakMap();
  function moodDef(id) {
    if (!id) return null;
    if (hasOwn.call(PS.R.moods, id)) return PS.R.moods[id];
    const d = hasOwn.call(PS.R.conditions, id) ? PS.R.conditions[id] : null;
    if (!d || !d.mood || typeof d.mood !== 'object') return null;
    let m = condMoods.get(d);
    if (!m) condMoods.set(d, (m = Object.assign({ icon: d.icon }, d.mood)));
    return m;
  }
  /** Gesicht zur Stimmung (moods.face, sonst die Grundstimmung) */
  function moodFace(c) {
    const id = mood(c), d = moodDef(id);
    if (!d) return id;
    return typeof d.face === 'string' && d.face ? d.face : baseMood(c);
  }
  /** Symbol der Stimmung (moods.icon) oder null */
  function moodIcon(c) {
    const d = moodDef(mood(c));
    return d && d.icon ? d.icon : null;
  }
  /** Plapper-Stimmung (moods.babble) oder null */
  function moodBabble(c) {
    const d = moodDef(mood(c));
    return d && typeof d.babble === 'string' ? d.babble : null;
  }
  // Je Spielschritt: Stimmung neu bestimmen; beim Wechsel moodChanged und das Symbol 2,6 s über dem Kopf
  function updateMood(S, c) {
    const prev = c._mood;
    const id = computeMood(S, c);
    c._mood = id;
    if (prev === undefined || prev === id) return;
    const d = moodDef(id);
    if (d && d.icon) c.bubble = { icon: d.icon, t: 0, mood: true };
    PS.emit('moodChanged', { S, c, from: prev, to: id });
  }

  /** Bedürfnis der eigenen Lebensphase mit dem kleinsten Wert */
  function lowestNeed(c) {
    let best = null;
    for (const n of NEEDS) if (needApplies(c, n) && isNum(c.needs[n]) && (!best || c.needs[n] < c.needs[best])) best = n;
    return best;
  }

  const findObj = (S, id) => S.objects.find((o) => o.id === id);
  const findChar = (S, id) => S.chars.find((c) => c.id === id);

  function occ(o) {
    const t = types[o.type];
    if (!o.occ) o.occ = new Array((t.use && t.use.slots.length) || 0).fill(null);
    return o.occ;
  }

  /** Ist ein Platz des Objekts belegt (jemand benutzt es, läuft hin oder fällt darauf)? */
  const occupied = (o) => occ(o).some(Boolean);

  function freeSlot(o) {
    const list = occ(o);
    for (let i = 0; i < list.length; i++) if (!list[i]) return i;
    return -1;
  }
  /** Erster freier Platz, ohne o.occ anzulegen (für Pläne, die den Zustand nicht ändern dürfen); -1 = keiner */
  function freeSlotOf(o) {
    const t = types[o.type], n = (t && t.use && t.use.slots.length) || 0;
    if (!o.occ) return n ? 0 : -1;
    for (let i = 0; i < n; i++) if (!o.occ[i]) return i;
    return -1;
  }

  // Geometrie je Entität: Ort der Figur, des Tieres oder Objekts (PS.Loc.of, Spur D)
  const Lof = (e) => PS.Loc.of(e);
  /** Orts-Id einer Entität (PS.Loc.locId, Spur D; sonst e.loc oder der Heimatort) */
  const locOf = (e) => (PS.Loc.locId ? PS.Loc.locId(e) : (e && e.loc) || PS.Loc.home);

  // Platz zum Benutzen; nie außerhalb des Wegs (z. B. Fernseher ganz links im Garten oder an der Zimmerwand)
  function spotX(o, slot) {
    return Lof(o).clampX(o.level, o.x + types[o.type].use.slots[slot]);
  }

  function floorY(e) {
    return Lof(e).floorY(e.level);
  }

  // Zimmerlicht: ein eingeschaltetes Objekt mit type.light === 'room' im Zimmer (Deckenlampe über o.room,
  // sonst das Zimmer unter seiner Mitte; getragen zählt nicht). Zimmer-Ids sind je Ort eindeutig.
  function roomLit(S, roomId) {
    for (const o of S.objects) {
      if (!o.state.on || o.held) continue;
      const t = types[o.type];
      if (!t || t.light !== 'room') continue;
      if (o.room) { if (o.room === roomId) return true; continue; }
      const r = Lof(o).roomAt(o.level, o.x + Math.floor(t.w / 2));
      if (r && r.id === roomId) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------------------
  // Bewegung entlang einer Route (Figuren und Katze), im Ort der Entität
  function setRoute(e, level, x) {
    e.route = Lof(e).route(e.level, e.x, level, x);
    e.stairT = 0;
    e.mode = 'walk';
  }

  // true, wenn das Ziel erreicht ist. Mit Spur D: PS.Loc.walk (gleiche Rechnung mit dem Treppen-Graphen).
  function stepRoute(e, dt, speed) {
    if (PS.Loc.walk) return PS.Loc.walk(e, dt, speed);
    const step = e.route[0];
    if (!step) return true;
    if (step.kind === 'walk') {
      const dx = step.x - e.x;
      if (Math.abs(dx) <= speed * dt) {
        e.x = step.x;
        e.route.shift();
      } else {
        e.x += Math.sign(dx) * speed * dt;
        e.dir = Math.sign(dx);
      }
      e.y = W.FLOOR_Y[e.level];
    } else {
      // Treppe: Länge ~ 82 px
      e.stairT = Math.min(1, e.stairT + (dt * speed * 0.72) / 82);
      const t = step.from === 0 ? e.stairT : 1 - e.stairT;
      const p = W.stairPos(t);
      e.dir = step.from === 0 ? 1 : -1;
      e.x = p.x;
      e.y = p.y;
      if (e.stairT >= 1) {
        e.level = step.to;
        e.y = W.FLOOR_Y[e.level];
        e.stairT = 0;
        e.route.shift();
      }
    }
    return e.route.length === 0;
  }

  // ---------------------------------------------------------------------------
  // Möbel benutzen
  function releaseUse(S, c) {
    if (!c.use) return;
    const o = findObj(S, c.use.objId);
    if (o) {
      const list = occ(o);
      if (list[c.use.slot] === c.id) list[c.use.slot] = null;
    }
  }

  // Platz frei machen: Wer ihn benutzt, steht auf; wer hinläuft oder darauf fällt, lässt es.
  function evict(S, o, slot) {
    const other = findChar(S, occ(o)[slot]);
    if (!other) return;
    if (other.mode === 'use' && other.use && other.use.objId === o.id) finishUse(S, other, true);
    else cancel(S, other);
  }

  // Zu einem Möbel gehen und es benutzen; der Platz wird sofort reserviert (o.occ). fromUser: Wunsch des Kindes.
  // action: Name der Aktion, die das veranlasst (kern:objekt, kern:schlafen …), steht im Ziel.
  function goUse(S, c, o, fromUser, action) {
    if (!o || o.held || !usable(o) || !metricsOf(c).walk) return false;    // wer nicht läuft (Baby), wird hingetragen
    if (!stageMayUse(c, types[o.type].use)) return false;
    if (locOf(o) !== locOf(c)) return false;
    let slot = freeSlot(o);
    if (slot < 0) {
      if (!fromUser) return false;
      // Wunsch des Kindes geht vor: wer dort ist oder hinwill, gibt den Platz ab
      slot = 0;
      evict(S, o, 0);
    }
    cancel(S, c);
    occ(o)[slot] = c.id;
    c.goal = { type: 'use', objId: o.id, slot, action: action || 'kern:objekt' };
    if (fromUser) c.goal.fromUser = true;
    setRoute(c, o.level, spotX(o, slot));
    return true;
  }

  // Wirkung einer Benutzung (02 §4.8): use.ads { Bedürfnis: Erholung pro Sekunde }, Kurzform need/rate.
  // Zwischengespeichert je use-Objekt: { names, rates, primary } (primary = Bedürfnis mit der größten Erholung).
  const adsCache = new WeakMap();
  const NO_ADS = Object.freeze({ names: Object.freeze([]), rates: Object.freeze([]), primary: null });
  function adsOf(u) {
    if (!u) return NO_ADS;
    let a = adsCache.get(u);
    if (a) return a;
    const src = u.ads && typeof u.ads === 'object' ? u.ads : u.need ? { [u.need]: u.rate } : null;
    a = { names: [], rates: [], primary: null };
    let best = 0;
    if (src) {
      for (const n of Object.keys(src)) {
        const r = src[n];
        if (!isNum(r) || r <= 0) continue;
        a.names.push(n);
        a.rates.push(r);
        if (r > best) { best = r; a.primary = n; }
      }
    }
    adsCache.set(u, a);
    return a;
  }

  // fromUser: das Kind hat die Figur hingeschickt oder dorthin fallen gelassen (objectUseStart.fromUser)
  function beginUse(S, c, objId, slot, fromUser) {
    const o = findObj(S, objId);
    if (!o) { c.mode = 'idle'; c.goal = null; return; }
    const t = types[o.type];
    const u = t.use;
    c.goal = null;
    c.route = [];
    c.level = o.level;
    c.x = spotX(o, slot);
    c.y = Lof(o).floorY(o.level) - (u.sitY || 0);
    c.mode = 'use';
    c.use = { objId: o.id, slot, t: 0, dur: u.dur, pose: u.pose, fxT: 0.6, wakeDl: U.rand(0.5, 0.95) };
    occ(o)[slot] = c.id;
    if (u.turnOn && !o.state.on) o.state.on = true;
    if (u.open) o.state.open = u.open;                   // Tür auf (Kühlschrank, Kleiderschrank)
    if (u.start) hook(typeOwner(o.type), u, u.start, 'use.start', S, c, o);   // z. B. Radio-Musik an
    if (u.sfx) sfx(u.sfx);
    if (poseDef(u.pose).sleep) {
      c.dir = 1;
      sfx('yawn', { pitch: c.voice.pitch / 220 });
    } else if (U.chance(0.5)) {
      say(c, 'happy', U.randi(2, 3));
    }
    PS.emit('objectUseStart', { S, c, o, slot, fromUser: !!fromUser });
  }

  function finishUse(S, c, interrupted) {
    if (!c.use) { c.mode = 'idle'; return; }
    const o = findObj(S, c.use.objId);
    releaseUse(S, c);
    const pose = c.use.pose, slot = c.use.slot, usedT = c.use.t;
    c.use = null;
    c.mode = 'idle';
    c.idleT = 0;
    c.autoWait = U.rand(1.5, 4);
    c.y = floorY(c);
    if (!o) return;
    const t = types[o.type];
    if (t.use.end) hook(typeOwner(o.type), t.use, t.use.end, 'use.end', S, c, o, !!interrupted);   // z. B. Herd aus
    if (t.use.endSfx) sfx(t.use.endSfx);
    if (t.use.outfit && !interrupted) {
      c.look.outfit = nextOutfit(c.look.outfit);
      puffAt(S, c, 'sparkle', c.x, c.y - 14, 10, { spread: 8, color: outfits()[c.look.outfit].shirt });
      sfx('sparkle');
      c.emote = { kind: 'happy', t: 0, dur: 1.2 };
      say(c, 'excited', 3);
    } else if (!interrupted) {
      const need = adsOf(t.use).primary;
      if (need && c.needs[need] > 70) {
        c.emote = { kind: 'happy', t: 0, dur: 1.0 };
        if (U.chance(0.6)) say(c, 'happy', 2);
      }
    }
    if (!interrupted && poseDef(pose).sleep) sfx('yawn', { pitch: c.voice.pitch / 200 });
    PS.emit('objectUseEnd', { S, c, o, slot, interrupted: !!interrupted, t: usedT });
    // Übung (KW10); ohne Anbieter neutral, sendet aber immer 'practice'
    if (t.skill || t.tags) for (const sk of skillsOf(t)) PS.Skills.practice(S, c, sk, usedT);
  }

  // Fähigkeiten eines Typs (KW10): type.skill (Name oder Liste) und Tags 'skill:<f>', jede nur einmal
  function skillsOf(t) {
    const out = [];
    const add = (s) => { if (s && out.indexOf(s) < 0) out.push(s); };
    if (Array.isArray(t.skill)) t.skill.forEach(add);
    else add(t.skill);
    for (const tag of t.tags || []) if (tag.indexOf('skill:') === 0) add(tag.slice(6));
    return out;
  }

  // Wiederkehrender Effekt beim Benutzen: use.fx des Typs, sonst fx der Pose (PS.R.poses), sonst 2 s Pause
  function runFx(S, c, o, u) {
    let fx = u.fx, owner = null;
    if (fx) owner = typeOwner(o.type);
    else {
      const p = PS.R.poses[u.pose];
      fx = p && p.fx;
      if (fx) owner = PS.Packs.owner('poses', u.pose);
    }
    if (!fx) { c.use.fxT = 2; return; }
    c.use.fxT = fx.every > 0 ? fx.every : 2;
    if (fx.run && seen(c, S)) hook(owner, fx, fx.run, 'fx', S, c, o);      // nur, wo jemand zuschaut
  }

  // Alles abbrechen, was eine Figur gerade tut. Ein laufendes busy endet mit done(…, interrupted = true),
  // und zwar zuletzt (done darf etwas Neues anfangen, sollte es bei interrupted aber lassen).
  function cancel(S, c) {
    if (c.dropUse) {
      // Ziel eines unterbrochenen Falls freigeben (sonst bliebe das Möbel blockiert)
      const o = findObj(S, c.dropUse.objId);
      if (o && occ(o)[c.dropUse.slot] === c.id) occ(o)[c.dropUse.slot] = null;
      c.dropUse = null;
    }
    if (c.dropAct) c.dropAct = null;      // Aktion nach dem Aufkommen (Umarmen, Streicheln) entfällt
    if (c.mode === 'use') finishUse(S, c, true);
    if (goalIs(c.goal, 'use')) {
      const o = findObj(S, c.goal.objId);
      if (o && occ(o)[c.goal.slot] === c.id) occ(o)[c.goal.slot] = null;
    }
    if (c.mode === 'chat' && c.partner) {
      const p = findChar(S, c.partner);
      if (p && p.mode === 'chat') { p.mode = 'idle'; p.partner = null; }
      PS.emit('chatEnd', { S, a: c, b: p || null });
    }
    const b = c.mode === 'busy' ? c.busy : null;
    c.goal = null;
    c.route = [];
    c.partner = null;
    c.busy = null;
    if (c.mode !== 'held' && c.mode !== 'fall') c.mode = 'idle';
    if (b) busyDone(S, c, b, true);
  }

  // Angekommen: Möbel benutzen, plaudern, streicheln, sonst arrive(S, c, goal) der Aktion goal.action
  function arrive(S, c) {
    const g = c.goal;
    c.goal = null;
    c.mode = 'idle';
    c.idleT = 0;
    if (!g) return;
    if (goalIs(g, 'use')) return beginUse(S, c, g.objId, g.slot, !!g.fromUser);
    if (goalIs(g, 'chat')) return startChat(S, c, g.withId);
    if (goalIs(g, 'pet')) return startPet(S, c, g.petId);
    const a = actionDef(g.action);
    if (a && a.arrive) hook(actionOwner(g.action), a, a.arrive, 'actions.arrive', S, c, g);
  }

  // Plaudern: beide stehen sich gegenüber; das Gespräch führt die Figur mit der kleineren id (updateChar)
  function startChat(S, c, withId) {
    const p = findChar(S, withId);
    if (!p || p === c || p.mode !== 'idle' || p.level !== c.level || locOf(p) !== locOf(c) || Math.abs(p.x - c.x) >= 30) return;
    c.mode = p.mode = 'chat';
    c.partner = p.id;
    p.partner = c.id;
    c.chatT = p.chatT = 0;
    c.chatTurn = p.chatTurn = 0;      // beide: das Gespräch führt die Figur mit der kleineren id
    c.chatTurnT = p.chatTurnT = 0;
    c.dir = Math.sign(p.x - c.x) || 1;
    p.dir = -c.dir;
    say(c, 'happy', 3);
    PS.emit('chatStart', { S, a: c, b: p });
  }

  // Tier, das eine Figur streicheln kann (gleicher Ort, nicht getragen, fallend, reisend)
  const PET_BUSY = { held: 1, fall: 1, carried: 1, travel: 1 };
  const petFree = (pet) => !!pet && !PET_BUSY[pet.mode];
  function petById(S, id) {
    return id ? PS.Pets.find(S, id) : PS.Pets.list(S)[0] || null;
  }

  // Streicheln (02 §4.7 kern:streicheln): Tier in Reichweite → Modus 'pet', das Tier bleibt sitzen
  function startPet(S, c, petId) {
    const pet = petById(S, petId);
    if (!petFree(pet) || pet.level !== c.level || locOf(pet) !== locOf(c) || Math.abs(pet.x - c.x) >= 22) return;
    c.mode = 'pet';
    c.petT = 0;
    c.petId = pet.id;
    c.dir = Math.sign(pet.x - c.x) || 1;
    sfx('purr');
    if (pet.mode !== 'sleep') { pet.mode = 'sit'; pet.wait = 3.5; }
    PS.emit('petPetted', { S, pet, c });
  }

  // ---------------------------------------------------------------------------
  // Einstiegspunkte für Aktionen (02 §4.7)
  const CANT_ACT = { held: 1, fall: 1, carried: 1 };

  // Weg im eigenen Ort beginnen: alles abbrechen, Ziel setzen, losgehen
  function go(S, c, level, x, goal) {
    cancel(S, c);
    c.goal = goal;
    if (goal && goal.fromUser) c.cmdT = 0;
    setRoute(c, level, x);
  }

  /**
   * Figur zu einem Objekt oder Punkt schicken, auch in einen anderen Ort: dann reist sie zuerst
   * (PS.Loc.travel mit then, Spur D) und geht danach weiter. Bei Ankunft ruft der Kern arrive(S, c, goal)
   * der Aktion goal.action. Ein Objekt reserviert keinen Platz; Ziel ist ein freier Platz des Objekts (use.slots),
   * sonst seine Mitte. goal.type setzt der Kern ('action'); goal.fromUser: Wunsch des Kindes (Autonomie wartet).
   * @param {object} at  Objekt oder { loc, level, x } (auch eine Figur oder ein Tier)
   * @param {{action: string, fromUser?: boolean}} goal  JSON-rein; action muss registriert sein
   * @returns {boolean} unterwegs (false: unbekannte Aktion, Figur getragen/fallend, Ziel unbekannt, Reise abgelehnt)
   */
  function walkTo(S, c, at, goal) {
    if (!S || !c || !at || typeof at !== 'object' || S.chars.indexOf(c) < 0) return false;
    if (goal != null && typeof goal !== 'object') return false;
    if (goal && goal.action != null && !actionDef(goal.action)) return false;
    if (CANT_ACT[c.mode] || !metricsOf(c).walk) return false;
    const isObject = S.objects.indexOf(at) >= 0;
    if (isObject && at.held) return false;
    // Ort: at.loc; ein Objekt, eine Figur oder ein Tier ohne loc steht im Heimatort; ein Punkt ohne loc im Ort der Figur
    const to = typeof at.loc === 'string' ? at.loc : isObject || at.id != null ? locOf(at) : locOf(c);
    const L = PS.Loc.get(to);
    if (!L || !Number.isInteger(at.level) || !L.levels[at.level]) return false;
    let x = at.x;
    if (isObject) {
      const t = types[at.type];
      if (!t) return false;
      const slot = t.use ? freeSlotOf(at) : -1;
      x = t.use && t.use.slots.length ? at.x + t.use.slots[slot < 0 ? 0 : slot] : at.x + t.w / 2;
    }
    if (!isNum(x)) return false;
    x = L.clampX(at.level, x);
    const g = Object.assign({}, goal || {}, { type: 'action' });
    if (to !== locOf(c)) {
      const opts = { then: { level: at.level, x, goal: g }, fromUser: !!g.fromUser };
      if (g.alltag) opts.alltag = true;           // B5: Alltagsweg (Kita, Abholen) ohne Ausflugs-Schalter, Takt, Nachtregel
      return !!PS.Loc.travel(S, c, to, opts);
    }
    if (c.mode === 'travel') return false;
    go(S, c, at.level, x, g);
    return true;
  }

  /**
   * Figur steht dur Sekunden in einer Pose (Modus 'busy', c.busy); danach done(S, c, data, interrupted) der
   * Aktion. Unterbrochen (hochgehoben, Befehl, neues busy): done mit interrupted = true. Die Zeit zählt als
   * Übung, wenn die Aktion ein skill hat. Ein fx der Pose läuft, wenn data.obj ein Objekt nennt, sonst nur mit
   * fx.noObj: true (dann run(S, c, null)). c.busy = { action, pose, dur, t, data } ist lesbar; PS.Sim.endBusy beendet.
   * Lange Wartezeiten (dur > 120 s, z. B. ein Arbeitstag) nimmt der Prüfstand von „hängt fest“ aus.
   * @param {{dur: number, pose?: string, action?: string, data?: object}} opts  action muss registriert sein
   * @returns {boolean} begonnen
   */
  function busy(S, c, opts) {
    if (!S || !c || !opts || typeof opts !== 'object' || S.chars.indexOf(c) < 0) return false;
    if (!isNum(opts.dur) || opts.dur <= 0) return false;
    if (opts.action != null && !actionDef(opts.action)) return false;
    if (CANT_ACT[c.mode] || c.mode === 'travel') return false;
    cancel(S, c);
    if (CANT_ACT[c.mode] || c.mode === 'busy') return false;      // done des alten busy hat etwas anderes begonnen
    c.mode = 'busy';
    c.busy = {
      action: opts.action == null ? null : opts.action,
      pose: isName(opts.pose) ? opts.pose : 'busy',
      dur: opts.dur, t: 0, fxT: 0.6, data: opts.data === undefined ? null : opts.data,
    };
    c.route = [];
    c.y = floorY(c);
    return true;
  }

  // Ende eines busy: Übung (action.skill) und done der Aktion
  function busyDone(S, c, b, interrupted) {
    if (c.cond && Sim._internal.condBusyEnd) Sim._internal.condBusyEnd(S, c, b, !!interrupted);   // Heilmittel { action }
    const a = actionDef(b.action);
    if (!a) return;
    if (a.skill && b.t > 0) for (const sk of skillsOf(a)) PS.Skills.practice(S, c, sk, b.t);
    if (a.done) hook(actionOwner(b.action), a, a.done, 'actions.done', S, c, b.data, !!interrupted);
  }

  function endBusy(S, c) {
    if (!c || c.mode !== 'busy') return false;
    const b = c.busy;
    c.busy = null;
    c.mode = 'idle';
    c.idleT = 0;
    c.autoWait = U.rand(1.5, 4);
    if (b) busyDone(S, c, b, false);
    return true;
  }

  /**
   * Objekt aus einer Aktion benutzen (Kern-Wunsch K9): hingehen und benutzen wie die Autonomie, aber ohne die
   * Folgen eines Kind-Befehls (kein cmdT, kein fromUser, niemand wird verdrängt). Nur im eigenen Ort.
   * @param {{action?: string}} [opts]  Aktion im Ziel (registriert), sonst 'kern:objekt'
   * @returns {boolean} unterwegs (false: Platz besetzt, nicht benutzbar, anderer Ort, Figur getragen/reist)
   */
  function useObject(S, c, o, opts) {
    if (!S || !c || !o || S.chars.indexOf(c) < 0 || S.objects.indexOf(o) < 0) return false;
    if (CANT_ACT[c.mode] || c.mode === 'travel') return false;
    const action = opts && isName(opts.action) && actionDef(opts.action) ? opts.action : 'kern:objekt';
    return goUse(S, c, o, false, action);
  }

  // ---------------------------------------------------------------------------
  // Hand-Ding, das eine Figur gerade benutzt (busy der Aktion kern:handding, 25-dinge.js): Definition aus
  // PS.R.items oder null (unbekannt, Pack in Quarantäne)
  const ITEM_ACTION = 'kern:handding';
  function usingItem(c) {
    const b = c.mode === 'busy' ? c.busy : null;
    if (!b || b.action !== ITEM_ACTION || !b.data || typeof b.data.item !== 'string') return null;
    if (!hasOwn.call(PS.R.items, b.data.item)) return null;
    const owner = PS.Packs.owner('items', b.data.item);
    return owner && PS.Packs.blocked(owner) ? null : PS.R.items[b.data.item];
  }

  // Bedürfnisse sinken langsam (nie unter min – niemand wird krank oder stirbt): decay × decayMod × Filter
  // needDecay, nur für die eigene Lebensphase. Was gerade benutzt wird (use.ads von Möbel oder Hand-Ding), sinkt nicht.
  function decayNeeds(S, c, dt, dl) {
    let ads = NO_ADS;
    if (c.mode === 'use' && c.use) {
      const o = findObj(S, c.use.objId), t = o && types[o.type];
      if (t && t.use) ads = adsOf(t.use);
    } else if (c.mode === 'busy') {
      const it = usingItem(c);
      if (it && it.use) ads = adsOf(it.use);
    }
    const filtered = hasFilter('needDecay');
    const condMul = c.cond ? Sim._internal.condNeedMul : null;      // Zustände: needMods (27-zustaende.js)
    for (let i = 0; i < NEEDS.length; i++) {
      const n = NEEDS[i];
      if (!isNum(c.needs[n])) ensureNeeds(c);
      const d = PS.R.needs[n];
      if (ads.names.indexOf(n) >= 0 || (d && d.stages && d.stages.indexOf(PS.Life.stage(c)) < 0)) continue;
      let rate = d && isNum(d.decay) ? d.decay : DECAY[n] || 0;
      if (d && d.decayMod) {
        const m = hook(needOwner(n), d, d.decayMod, 'needs.decayMod', S, c, dl);
        if (isNum(m) && m >= 0) rate *= m;
      }
      if (condMul) rate *= condMul(c, n);
      if (filtered) rate = PS.filter('needDecay', rate, { S, c, need: n, dl });
        if (isNum(rate) && rate > 0) setNeed(S, c, n, c.needs[n] - rate * dt, d);
    }
  }

  // Sind alle Bedürfnisse, die ein Möbel auffüllt, mindestens v? (Ende des Schlafens)
  function adsAtLeast(c, ads, v) {
    for (let i = 0; i < ads.names.length; i++) if (isNum(c.needs[ads.names[i]]) && c.needs[ads.names[i]] < v) return false;
    return true;
  }

  const CHAT_MOODS = ['happy', 'neutral', 'excited'];
  const CHAT_ICONS = ['heart', 'note', 'star', 'flower'];
  // Partikel am Ort einer Figur (02 §4.12: puff mit Ort); in einem Ort ohne Zuschauer keine
  function puffAt(S, e, kind, x, y, n, opts) {
    const loc = locOf(e);
    if (isVisible(S, loc)) Sim.puff(S, loc, kind, x, y, n, opts);
  }
  const addNeed = (S, c, n, dv) => { if (isNum(c.needs[n])) setNeed(S, c, n, c.needs[n] + dv); };

  /**
   * Laufgeschwindigkeit einer Figur (px/s): Maße der Lebensphase × walkMul ihrer Zustände (27-zustaende.js),
   * dann Filter walkSpeed ({S, c}; sportlich, aufgeregt).
   */
  function walkSpeed(S, c) {
    let v = metricsOf(c).speed;
    const mul = Sim._internal.condWalkMul;
    if (mul && c.cond) v *= mul(S, c);
    if (hasFilter('walkSpeed')) {
      const f = PS.filter('walkSpeed', v, { S, c });
      if (isNum(f) && f >= 0) v = f;
    }
    return v;
  }

  // Ein Schritt einer Figur: dt = Spielzeit, rdt = echte Zeit (02 §4.13), danach die Stimmung
  function updateChar(S, c, dt, rdt, dl, regie) {
    stepChar(S, c, dt, rdt, dl, regie);
    updateMood(S, c);
  }

  // Spielzeit treibt Bedürfnisse, Zustände, Benutzen, busy, Gespräche, Streicheln, Warten und Entscheiden,
  // Reisedauer und Laufen aus eigenem Antrieb. Echte Zeit treibt Animation (c.anim, Mund, Hüpfen, Freuen,
  // Blasen), Fallen und das Laufen auf einem Weg, den das Kind befohlen hat (goal.fromUser, max(1, Tempo)):
  // So geht eine Figur auch in der Pause dorthin, wo das Kind sie hinschickt.
  function stepChar(S, c, dt, rdt, dl, regie) {
    c.anim += rdt;
    c.cmdT += dt;
    if (c.talkT > 0) c.talkT -= rdt;
    if (c.bounce > 0) c.bounce = Math.max(0, c.bounce - rdt * 3);
    if (c.emote) { c.emote.t += rdt; if (c.emote.t > c.emote.dur) c.emote = null; }
    // Gedanken- und Stimmungsblase verschwinden nach 2,6 s, auch unterwegs
    if (c.bubble) { c.bubble.t += rdt; if (c.bubble.t > 2.6) c.bubble = null; }

    if (!regie || !PS.Regie.isFamily(c, S)) decayNeeds(S, c, dt, dl);
    if (c.cond && Sim._internal.condTick) {
      Sim._internal.condTick(S, c, dt);           // Zustände: Ende nach dauerMax, Schniefen (27-zustaende.js)
      if (S.chars.indexOf(c) < 0) return;
    }

    switch (c.mode) {
      case 'held':
        return;
      case 'travel':
        PS.Loc.tickTravel(S, c, dt, rdt);
        return;
      case 'carried':
        PS.Life.tickCarried(S, c);
        return;
      case 'fall': {
        const soft = !!metricsOf(c).softFall;        // Baby: sinkt sanft (03 §2.1)
        c.vy += GRAVITY * rdt;
        if (soft && c.vy > SOFT_FALL) c.vy = SOFT_FALL;
        c.y += c.vy * rdt;
        const dobj = c.dropUse ? findObj(S, c.dropUse.objId) : null;
        const target = floorY(c) - (dobj ? (types[dobj.type].use.sitY || 0) : 0);
        if (c.y >= target) {
          c.y = target;
          c.vy = 0;
          c.bounce = 1;
          if (soft) { puffAt(S, c, 'sparkle', c.x, c.y - 3, 4, { spread: 5, vy: -10, life: 0.8 }); sfx('sparkle', { volume: 0.5 }); }
          else sfx('land');
          const du = c.dropUse, da = c.dropAct;
          c.dropUse = null;
          if (da) c.dropAct = null;
          c.mode = 'idle';
          if (du) beginUse(S, c, du.objId, du.slot, true);          // vom Kind dorthin fallen gelassen
          else { c.emote = { kind: 'happy', t: 0, dur: 0.8 }; c.autoWait = U.rand(2, 4); }
          // Zusammenbringen: nach dem Aufkommen die Aktion als Wunsch des Kindes (Umarmen, Streicheln)
          if (da && !du) Sim.Autonomy.runAction(S, c, da.action, da.target, { fromUser: true });
        }
        return;
      }
      case 'walk': {
        // Weg des Kindes in echter Zeit (mindestens), sonst Spielzeit
        const wdt = c.goal && c.goal.fromUser && rdt > dt ? rdt : dt;
        if (!(wdt > 0)) return;
        const speed = walkSpeed(S, c);
        c.stepT -= wdt;
        if (c.stepT <= 0) {
          c.stepT = 0.34;
          if (S.selectedId === c.id) sfx('step', { volume: 0.5 });
        }
        if (stepRoute(c, wdt, speed)) arrive(S, c);
        return;
      }
      case 'use': {
        const o = findObj(S, c.use.objId);
        if (!o || o.held) return finishUse(S, c, true);
        const t = types[o.type], u = t.use, ads = adsOf(u);
        c.use.t += dt;
        // Kernpflege K17 Nr. 11: use.tick(S, c, o, dt) je Spielschritt, solange die Figur das Möbel benutzt
        if (u.tick) {
          hook(typeOwner(o.type), u, u.tick, 'use.tick', S, c, o, dt);
          if (c.mode !== 'use' || !c.use) return;
        }
        if (ads.names.length) {
          // Sonderregel des Typs, z. B. Sofa mit laufendem Fernseher ×2, Radio aus ×0,5
          let mod = 1;
          if (u.rateMod) {
            const m = hook(typeOwner(o.type), u, u.rateMod, 'use.rateMod', S, c, o);
            if (isNum(m) && m >= 0) mod = m;
          }
          const filtered = hasFilter('useRate');
          for (let i = 0; i < ads.names.length; i++) {
            const n = ads.names[i];
            if (!isNum(c.needs[n])) continue;
            let rate = ads.rates[i] * mod;
            if (filtered) rate = PS.filter('useRate', rate, { S, c, o, need: n });
            if (isNum(rate)) setNeed(S, c, n, c.needs[n] + rate * dt);
          }
        }
        // kleine Effekte während des Benutzens (Zzz, Dampf, Schaum …)
        c.use.fxT -= dt;
        if (c.use.fxT <= 0) runFx(S, c, o, u);
        // Ende? dur > 0: nach dur, wenn das Hauptbedürfnis über 60 ist (spätestens nach 2,5 × dur);
        // dur 0: use.done(S, c, o, dl), sonst Schlafen: nachts bis zum Morgen (nacheinander wach, je nach
        // wakeDl), tagsüber ein Nickerchen von mindestens 10 Sekunden, bis alles Aufgefüllte bei 90 ist
        const p = ads.primary;
        // Heilmittel eines Zustands (z. B. Bett bei „schniefig“): mindestens dessen minSek bleiben
        const stay = c.cond && Sim._internal.condStay ? Sim._internal.condStay(S, c, o) : 0;
        if (stay > 0 && c.use.t < stay) return;
        if (u.dur > 0) {
          if (c.use.t >= u.dur && (!p || c.needs[p] > 60 || c.use.t >= u.dur * 2.5)) finishUse(S, c);
        } else if (u.done) {
          if (hook(typeOwner(o.type), u, u.done, 'use.done', S, c, o, dl)) finishUse(S, c);
        } else if (dl >= c.use.wakeDl && c.use.t >= 10 && adsAtLeast(c, ads, 90)) {
          finishUse(S, c);
        }
        return;
      }
      case 'busy': {
        const b = c.busy;
        if (!b) { c.mode = 'idle'; return; }
        b.t += dt;
        // Hand-Ding benutzen (kern:handding): ads wirken, endet, wenn das Ding nicht mehr in der Hand ist
        if (b.action === ITEM_ACTION && Sim._internal.itemTick) {
          Sim._internal.itemTick(S, c, b, dt, usingItem(c));
          if (c.busy !== b) return;
        }
        // Effekt der Pose (fx) an einem Objekt (data.obj), wie beim Benutzen; ohne data.obj nur mit fx.noObj (o = null)
        const hasObj = !!b.data && typeof b.data.obj === 'string';
        const pd = poseDef(b.pose);
        if (pd.fx && (hasObj || pd.fx.noObj === true)) {
          b.fxT -= dt;
          if (b.fxT <= 0) {
            b.fxT = pd.fx.every > 0 ? pd.fx.every : 2;
            const o = hasObj ? findObj(S, b.data.obj) : null;
            if ((o || !hasObj) && pd.fx.run && seen(c, S)) hook(PS.Packs.owner('poses', b.pose), pd.fx, pd.fx.run, 'fx', S, c, o);
          }
        }
        if (c.mode === 'busy' && c.busy === b && b.t >= b.dur) endBusy(S, c);
        return;
      }
      case 'chat': {
        c.chatT += dt;
        const p = findChar(S, c.partner);
        if (!p || p.mode !== 'chat') { c.mode = 'idle'; c.partner = null; return; }
        if (c.id < p.id) {
          // nur einer führt das Gespräch
          c.chatTurnT = (c.chatTurnT || 0) - dt;
          if (c.chatTurnT <= 0) {
            c.chatTurnT = 1.3;
            const who = c.chatTurn % 2 === 0 ? p : c;
            c.chatTurn++;
            say(who, moodBabble(who) || U.pick(CHAT_MOODS), U.randi(2, 4));
            puffAt(S, who, U.pick(CHAT_ICONS), who.x, who.y - 30, 1, { vy: -12, vx: 0, life: 1.4 });
          }
          if (c.chatT > 5.5) {
            c.mode = p.mode = 'idle';
            c.partner = p.partner = null;
            addNeed(S, c, 'fun', 14);
            addNeed(S, p, 'fun', 14);
            c.idleT = p.idleT = 0;
            c.autoWait = U.rand(2, 4);
            p.autoWait = U.rand(2, 4);
            PS.emit('chatEnd', { S, a: c, b: p });
          }
        }
        return;
      }
      case 'pet': {
        c.petT += dt;
        const pet = petById(S, c.petId);
        if (!pet || PET_BUSY[pet.mode]) { c.mode = 'idle'; c.idleT = 0; return; }   // Tier hochgehoben oder weg
        if (c.petT % 0.7 < dt) puffAt(S, pet, 'heart', pet.x, pet.y - 10, 1, { vy: -14 });
        if (c.petT > 3) {
          c.mode = 'idle';
          addNeed(S, c, 'fun', 15);
          c.emote = { kind: 'happy', t: 0, dur: 1 };
          c.autoWait = U.rand(2, 4);
        }
        return;
      }
      default: {
        // idle
        c.idleT += dt;
        c.y = floorY(c);
        // Gedankenblase bei niedrigem Bedürfnis (unter needs[n].low)
        c.bubbleT -= dt;
        if (c.bubbleT <= 0) {
          c.bubbleT = U.rand(6, 9);
          const low = lowestNeed(c);
          if (low && c.needs[low] < needLow(low)) {
            c.bubble = { icon: low, t: 0 };
            if (U.chance(0.5)) say(c, 'sad', 2);
          }
        }
        const waitAfterCmd = c.cmdT < 8;
        if (!waitAfterCmd && c.idleT > c.autoWait) {
          c.idleT = 0;
          c.autoWait = U.rand(1.5, 5);
          if (metricsOf(c).autonomy) Sim.Autonomy.decide(S, c);      // Babys entscheiden nicht selbst
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Ein Objekt: echte Zeit für Bild und Antippen (state.t, offene Tür, Wackeln, Herunterfallen), type.tick
  // bekommt (S, o, dt, rdt) wie der tick der Packs: dt = Spielzeit, rdt = echte Zeit (Schaukel schwingt aus).
  function updateObject(S, o, dt, rdt) {
    const s = o.state;
    s.t += rdt;
    if (s.open > 0) s.open = Math.max(0, s.open - rdt);
    if (s.wiggle > 0) s.wiggle = Math.max(0, s.wiggle - rdt * 1.5);
    const t = types[o.type];
    if (t && t.tick) hook(typeOwner(o.type), t, t.tick, 'tick', S, o, dt, rdt);
    if (o.held) return;
    if (o.fallY != null) {
      o.fallV = (o.fallV || 0) + GRAVITY * rdt;
      o.fallY += o.fallV * rdt;
      if (o.fallY >= 0) { o.fallY = null; o.fallV = 0; s.wiggle = 0.6; sfx('land', { pitch: 0.8, volume: 0.7 }); }
    }
  }

  // ---------------------------------------------------------------------------
  // Spielzeit (02 §4.13): S.gameTime zählt PS.Time.step (Spur E) vor jedem Teilschritt hoch. Ohne Spur E zählt
  // tickOnce sie im Laufzeitfeld S._gt (ab S.time); beides steht in der Pause.
  /** Spielzeit in Sekunden (Zustände, Abklingzeiten, tickSlow). @returns {number} */
  const gameNow = (S) => (isNum(S.gameTime) ? S.gameTime : isNum(S._gt) ? S._gt : S.time);

  // Grobe Simulation (02 §4.12, KW3): Figuren und Objekte in Orten ohne Zuschauer sammeln ihre Zeit (Laufzeitfelder
  // e._accG, e._accR) und werden nur alle COARSE Sekunden echter Zeit gerechnet, und zwar still (quietLoc): ohne
  // Partikel, Töne, fx und Plappern. Wird der Ort wieder angezeigt, holt der nächste Schritt die Zeit nach.
  // Ohne S._viewLoc (ein Ort, Tests) ist alles sichtbar und wird in jedem Teilschritt gerechnet.
  const COARSE = 0.5;
  let stepG = 0, stepR = 0, stepQuiet = null;
  // Ist e in diesem Teilschritt dran? Zeiten in stepG/stepR, stepQuiet = Ort ohne Zuschauer (sonst null)
  function due(S, e, dt, rdt) {
    stepQuiet = null;
    if (isVisible(S, locOf(e))) {
      stepG = dt;
      stepR = rdt;
      if (e._accR > 0) { stepG += e._accG; stepR += e._accR; e._accG = 0; e._accR = 0; }
      return true;
    }
    e._accG = (e._accG || 0) + dt;
    e._accR = (e._accR || 0) + rdt;
    if (e._accR < COARSE - 1e-9) return false;
    stepG = e._accG;
    stepR = e._accR;
    e._accG = 0;
    e._accR = 0;
    stepQuiet = locOf(e);
    return true;
  }

  /**
   * Ein Teilschritt (02 §4.9): Zeit, Figuren, Tiere, Objekte (type.tick), tick der Packs (Aktivierungsreihenfolge),
   * tickSlow (1× je Spielsekunde), Partikel. PS.Time.step (Spur E) ruft das je Teilschritt (≤ 0,1 s Spielzeit).
   * @param {number} dt  Spielzeit (Tempo × echte Zeit; 0 in der Pause): clock, Bedürfnisse, Benutzen, busy,
   *   Entscheiden, Abklingzeiten, Zustände, Reisedauer, Tiere streunen, tick/tickSlow der Packs
   * @param {number} [realDt]  echte Zeit (Standard dt): S.time, Animation, Partikel, Fallen, Antippen, Töne und
   *   Wege, die das Kind befohlen hat
   */
  function tickOnce(S, dt, realDt) {
    const rdt = realDt == null ? dt : realDt;
    curS = S;
    let g1;
    if (isNum(S.gameTime)) g1 = S.gameTime;
    else g1 = S._gt = gameNow(S) + dt;
    S.time += rdt;
    const regie = PS.Regie.active(S);
    if (!regie) S.clock = (S.clock + dt / CYCLE) % 1;
    if (S._later && S._later.length) runLater(S);
    const dl = Sim.daylight(S.clock);
    const coarse = !!S._viewLoc;                       // sonst ist alles sichtbar: jeder Schritt, ohne Sammeln
    for (const c of S.chars) {
      if (!coarse) { updateChar(S, c, dt, rdt, dl, regie); continue; }
      if (!due(S, c, dt, rdt)) continue;
      quietLoc = stepQuiet;
      try { updateChar(S, c, stepG, stepR, dl, regie); } finally { quietLoc = null; }
    }
    if (PS.Pets.update) PS.Pets.update(S, dt, rdt);   // Spur E: alle Tiere
    else Sim.updateCat(S, dt);
    for (const o of S.objects) {
      if (!coarse) { updateObject(S, o, dt, rdt); continue; }
      if (!due(S, o, dt, rdt)) continue;
      quietLoc = stepQuiet;
      try { updateObject(S, o, stepG, stepR); } finally { quietLoc = null; }
    }
    PS.Packs.run('tick', S, dt, rdt);
    // tickSlow einmal je angefangener Spielsekunde (steht in der Pause)
    const sec = Math.floor(g1);
    if (S._sec === undefined ? Math.floor(g1 - dt) !== sec : S._sec !== sec) PS.Packs.run('tickSlow', S);
    S._sec = sec;
    Sim.updateParticles(S, rdt);
    curS = null;
  }

  // Ein Bild: Tempo und Teilschritte regelt PS.Time.step (Spur E)
  function update(S, dt) {
    PS.Time.step(S, Math.min(dt, 0.1), tickOnce);
  }

  // ---------------------------------------------------------------------------
  // Befehle aus der Bedienung
  // Ist e ein Tier? (PS.Pets.isPet von Spur E, sonst die Liste der Tiere; heute nur die Katze)
  const isPet = (S, e) => (PS.Pets.isPet ? PS.Pets.isPet(S, e) : PS.Pets.list(S).indexOf(e) >= 0);

  // Nächstes Objekt unter dem Loslasspunkt (x, y) im Ort von e, für das pred(o) gilt; großzügig nach 03 §5.2
  // (4 px daneben, 12 px darüber, 6 px darunter zählen noch). Getragene Objekte nie. null = keins.
  function dropTarget(S, e, x, y, pred) {
    const here = locOf(e);
    let target = null, bestD = 1e9;
    for (const o of S.objects) {
      if (o.held || !types[o.type] || locOf(o) !== here || !pred(o)) continue;
      const r = Lof(o).objRect(o);
      if (x >= r.x - 4 && x <= r.x + r.w + 4 && y >= r.y - 12 && y <= r.y + r.h + 6) {
        const d = Math.abs(x - (r.x + r.w / 2)) + Math.abs(y - (r.y + r.h / 2));
        if (d < bestD) { bestD = d; target = o; }
      }
    }
    return target;
  }

  // Figur fällt aus der Hand auf den Boden der Ebene level bei x (Modus fall; landet in stepChar).
  // Von hoch oben ruft sie „whee“, außer Lebensphasen mit softFall (Baby).
  function fallTo(S, c, level, x) {
    const L = Lof(c);
    c.level = level;
    c.x = L.clampX(level, x);
    const floor = L.floorY(level);
    if (c.y > floor) c.y = floor - 1;
    c.vy = 0;
    c.mode = 'fall';
    c.cmdT = 0;
    if (floor - c.y > 30 && !metricsOf(c).softFall) sfx('whee', { pitch: c.voice.pitch / 220 });
  }

  // Katze loslassen, solange es PS.Pets.drop (Spur E) nicht gibt: aufs Körbchen (Tag tierbett) oder landen
  function dropCat(S, k, x, y) {
    const L = Lof(k);
    k.dropBed = false;
    k.x = U.clamp(k.x, 8, L.width - 8);
    const bed = dropTarget(S, k, x, y, (o) => PS.World.hasTag(o, 'tierbett'));
    if (bed) {
      k.level = bed.level;
      k.x = bed.x + Math.floor(types[bed.type].w / 2);
      k.dropBed = true;
    } else {
      const at = L.landing(x, y);
      k.level = at.level;
      k.x = at.x;
    }
    const floor = L.floorY(k.level);
    if (k.y > floor) k.y = floor - 1;
    k.vy = 0;
    k.mode = 'fall';
    if (floor - k.y > 30) sfx('meow', { pitch: 1.3 });
  }

  // Großes Möbel (Schicht FURN/TALL) nicht deckungsgleich auf ein anderes großes Möbel oder ein Portal stellen:
  // vom Loslasspunkt aus den nächsten freien Platz auf derselben Ebene suchen (L.placeX hält ihn in einem Zimmer).
  // Mehr als 40 % der schmaleren Breite gelten als verdeckt. Kein freier Platz in Reichweite: bleibt, wo es fiel.
  const BIG = (t) => !!t && (t.layer === PS.LAYER.FURN || t.layer === PS.LAYER.TALL);
  // B5 (dinge-7): Türen bleiben antippbar wie in PS.World.isFree (24-welt.js KEEP_FREE): große Möbel und Dinge mit
  // use, receive oder portal landen nicht auf haustuer, gartentuer oder einem Hotspot mit keepFree.
  const KEEP_FREE_HS = ['haustuer', 'gartentuer'];
  function freeX(S, o, t, L, level, x) {
    const place = (v) => (L.placeX || W.placeX)(level, v, t.w);
    const x0 = place(x);
    const big = BIG(t);
    const lid = L.id;
    const grund = lid === 'grundstueck:landhaus' && PS.Packs.api('grundstueck');
    if (!grund && !big && !(t && (t.use || t.receive || t.portal))) return x0;
    const blocks = [], doors = [];
    if (big) {
      for (const b of S.objects) {
        if (b === o || b.held || b.travel || b.level !== level || (b.loc || PS.Loc.home) !== lid) continue;
        const bt = types[b.type];
        if (!bt || !(BIG(bt) || bt.portal || (bt.use && bt.use.travel))) continue;
        blocks.push(b.x, b.x + bt.w);
      }
    }
    for (const h of L.hotspots || []) {
      if (h && h.level === level && (KEEP_FREE_HS.indexOf(h.id) >= 0 || h.keepFree) && isNum(h.x0) && isNum(h.x1)) doors.push(h.x0, h.x1);
    }
    const hit = (v) => {
      if (grund && grund.platzErlaubt && !PS.Packs.call('grundstueck', grund.platzErlaubt, S, lid, level, v, t.w, t.wall || t.ceiling ? 'innen' : t.place)) return true;
      for (let i = 0; i < blocks.length; i += 2) {
        const ov = Math.min(v + t.w, blocks[i + 1]) - Math.max(v, blocks[i]);
        if (ov > Math.min(t.w, blocks[i + 1] - blocks[i]) * 0.4) return true;
      }
      for (let i = 0; i < doors.length; i += 2) if (v < doors[i + 1] && v + t.w > doors[i]) return true;
      return false;
    };
    if (!hit(x0)) return x0;
    for (let d = 2; d <= 160; d += 2) {
      for (let s = -1; s <= 1; s += 2) {
        const v = place(x + s * d);
        if (!hit(v)) return v;
      }
    }
    return grund && hit(x0) ? null : x0;
  }

  const Cmd = {
    select(S, c) {
      S.selectedId = c ? c.id : null;
      if (c) {
        PS.emit('charSelected', { S, c });
        if (isSleeping(c)) {
          // Antippen weckt auf (Notschlafplatz ohne Möbel: busy mit Schlafpose, B5)
          if (c.mode === 'busy') cancel(S, c);
          else finishUse(S, c, true);
          say(c, 'sleepy', 2);
          return;
        }
        say(c, 'happy', U.randi(2, 3));
        c.emote = { kind: 'wave', t: 0, dur: 1.0 };
      }
    },
    // Hingehen und Benutzen auf Befehl des Kindes (nicht während einer Reise: die lenkt PS.Loc.travel um)
    goto(S, c, level, x) {
      if (CANT_ACT[c.mode] || c.mode === 'travel' || !metricsOf(c).walk) return;
      go(S, c, level, x, { type: 'goto', fromUser: true });
      sfx('tap');
    },
    use(S, c, o) {
      if (CANT_ACT[c.mode] || c.mode === 'travel') return false;
      c.cmdT = 0;
      if (goUse(S, c, o, true)) { say(c, 'excited', 2); return true; }
      return false;
    },
    // Hochheben (Finger): Tiere über PS.Pets.pickUp (Spur E), sonst wie bisher die Katze. Eine getragene Figur
    // kommt vom Arm herunter (PS.Sim.detach); was sie tat, endet. Sendet charPickedUp.
    pickUp(S, e) {
      if (isPet(S, e)) {
        if (PS.Pets.pickUp) { PS.Pets.pickUp(S, e); return; }
        e.mode = 'held';
        e.route = [];
        e.goal = null;
        e.dropBed = false;
        sfx('meow', { pitch: 1.2 });
        return;
      }
      if (e.mode === 'carried') Sim.detach(S, e);
      cancel(S, e);
      e.mode = 'held';
      e.cmdT = 0;
      e.bubble = null;
      sfx('pickup');
      say(e, 'excited', 2);
      PS.emit('charPickedUp', { S, c: e });
    },
    // Figur/Tier hängt am Finger: (x, y) = Fingerposition, Füße hängen darunter
    hold(S, e, x, y) {
      if (isPet(S, e) && PS.Pets.hold) { PS.Pets.hold(S, e, x, y); return; }
      const h = isPet(S, e) ? 8 : metricsOf(e).h;
      e.x = U.clamp(x, 8, Lof(e).width - 8);
      e.y = y + h - 3;
    },
    // (x, y) = Stelle, an der der Finger losgelassen hat. Sie entscheidet, nicht die Füße.
    // Zuerst Zusammenbringen (PS.Sim.dropAt, 25-dinge.js: Figur, Tier, Objekt mit receive/Portal, Hotspot);
    // liefert das true, ist alles erledigt. Sonst: Tiere über PS.Pets.drop (Körbchen, Landen); Figuren auf ein
    // Möbel, das ihre Lebensphase benutzen darf (großzügig, Kinderfinger sind ungenau), sonst auf den Boden.
    // opts.plain: ohne Zusammenbringen (z. B. nach einem Ablageziel-Knopf, Spur C: nur noch landen).
    drop(S, e, x, y, opts) {
      if (!isPet(S, e) && S.chars.indexOf(e) < 0) return;   // am Finger gegangen (Gast heim): keine Leiche in occ
      if (!(opts && opts.plain) && Sim.dropAt(S, e, x, y)) return;
      if (isPet(S, e)) {
        if (PS.Pets.drop) PS.Pets.drop(S, e, x, y);
        else dropCat(S, e, x, y);
        return;
      }
      if (e.dropUse) cancel(S, e);
      const target = dropTarget(S, e, x, y, (o) => usable(o) && stageMayUse(e, types[o.type].use));
      if (target) {
        let slot = freeSlot(target);
        if (slot < 0) {
          slot = 0;
          evict(S, target, 0);
        }
        occ(target)[slot] = e.id;
        e.dropUse = { objId: target.id, slot };
        fallTo(S, e, target.level, spotX(target, slot));
      } else {
        const at = Lof(e).landing(x, y);
        fallTo(S, e, at.level, at.x);
      }
    },
    pickObj(S, o, silent) {
      for (const c of S.chars) {
        if (c.use && c.use.objId === o.id) finishUse(S, c, true);
        if ((c.goal && c.goal.objId === o.id) || (c.dropUse && c.dropUse.objId === o.id)) cancel(S, c);
      }
      o.occ = null;
      // alter Platz: wird gespeichert, solange das Möbel in der Hand ist
      if (!o.held) o.home = { level: o.level, x: o.x };
      o.held = true;
      o.fallY = null;
      if (!silent) sfx('pickup', { pitch: 0.8 });
    },
    holdObj(S, o, x, y) {
      const t = types[o.type];
      o.x = U.clamp(Math.round(x - t.w / 2), 0, Lof(o).width - t.w);
      o.heldY = y + t.h / 2;
    },
    // Möbel loslassen: zuerst Zusammenbringen (ein Ding auf eine Figur wird ihr Hand-Ding, PS.Sim.dropAt),
    // sonst landet es (L.landing) ganz in einem Zimmer bzw. im Garten (L.placeX, ohne Spur D W.placeX).
    // opts.plain: ohne Zusammenbringen, nur landen.
    dropObj(S, o, x, y, opts) {
      if (!(opts && opts.plain) && Sim.dropAt(S, o, x, y)) return;
      const t = types[o.type], L = Lof(o);
      const at = L.landing(x, y);
      o.level = at.level;
      const platz = freeX(S, o, t, L, at.level, Math.round(x - t.w / 2));
      if (platz === null && o.home) { o.level = o.home.level; o.x = o.home.x; }
      else if (platz !== null) o.x = platz;
      o.held = false;
      o.home = null;
      // aus der Höhe herunterfallen
      const dropFrom = Math.min(0, o.heldY - L.floorY(o.level));
      o.fallY = dropFrom < -2 ? dropFrom : null;
      o.fallV = 0;
      o.heldY = null;
      if (o.fallY == null) sfx('land', { pitch: 0.8, volume: 0.7 });
    },
    // Ding antippen ohne ausgewählte Figur: Reaktion aus der Tipp-Bibliothek (type.tap = Name in PS.R.taps)
    // oder eigene Funktion des Typs, jeweils (S, o, r) mit r = Rechteck plus Mitte cx. Unbekannt oder Pack in
    // Quarantäne: wackeln (jede Berührung bekommt Bild und Ton). Danach Ereignis objectTapped.
    // Kernpflege K9: px/py (Weltkoordinaten des Fingers, aus der Bedienung) stehen als r.px/r.py (auch r.tx/r.ty) im r.
    tapObj(S, o, px, py) {
      const t = types[o.type];
      const r = PS.Loc.of(o).objRect(o);
      r.cx = r.x + r.w / 2;
      if (isNum(px) && isNum(py)) { r.px = r.tx = px; r.py = r.ty = py; }
      let fn = null, owner = null;
      if (typeof t.tap === 'function') { fn = t.tap; owner = typeOwner(o.type); }
      else if (t.tap && PS.R.taps[t.tap]) { fn = PS.R.taps[t.tap]; owner = PS.Packs.owner('taps', t.tap); }
      if (!fn || typeBlocked(o.type) || (owner && PS.Packs.blocked(owner))) {
        fn = PS.R.taps.wiggle;
        owner = PS.Packs.owner('taps', 'wiggle');
      }
      hook(owner, t, fn, 'tap', S, o, r);
      PS.emit('objectTapped', { S, o });
    },
    /**
     * Figur oder Tier an einen anderen Ort schicken (PS.Loc.travel, Spur D).
     * @param {{via?: string, arriveAt?: string, dur?: number}} [opts]
     * @returns {boolean} Reise begonnen
     */
    travel(S, e, to, opts) { return PS.Loc.travel(S, e, to, opts); },
    toggleDay(S) {
      const night = Sim.daylight(S.clock) < 0.5;
      S.clock = night ? 0.0 : 0.76;
      if (typeof PS.Time.sync === 'function') PS.Time.sync(S);     // Spur E: dayStart/nightStart sofort
      // Morgens wachen alle auf, abends werden alle müde
      for (const c of S.chars) {
        if (night && c.mode === 'use' && isSleeping(c)) { c.needs.energy = Math.max(c.needs.energy, 85); finishUse(S, c); }
        if (!night) c.needs.energy = Math.min(c.needs.energy, 60);
      }
      sfx(night ? 'bird' : 'yawn');
    },
  };

  Object.assign(Sim, {
    newState, initChar, cancel, update, tickOnce, mood, moodFace, moodIcon, moodBabble, baseMood, roomLit, Cmd, later, findObj, findChar,
    lowestNeed, walkTo, busy, isVisible, loop, travelGroup, say, sfx, occupied, gameNow, walkSpeed,
    poseName, poseDef, isSleeping, metricsOf, outfits, use: useObject, endBusy,
    needApplies, setNeed, ensureNeeds, adsOf, locOf,
    _internal: {
      goUse, beginUse, finishUse, cancel, evict, occ, freeSlot, freeSlotOf, spotX, stepRoute, setRoute, usable, hook,
      stageMayUse, actionDef, go, startChat, startPet, petFree, endBusy, needWeight, needMin, needLow,
      dropTarget, fallTo, dropCat, isPet, typeOwner, usingItem, ITEM_ACTION,
    },
    NEEDS, DECAY, LOW,
  });
})(globalThis.PS = globalThis.PS || {});
