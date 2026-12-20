// Puppenstube – Prüfstand im Spiel: PS.Debug. Spur C.
// Ruht, bis die Adresse #smoke oder #fps enthält oder ein Test es aufruft. Beim Laden kein DOM.
//   #smoke        Fehler sammeln, kein Spielstand laden/speichern (Browser-Smoke, tools/smoke/smoke.py)
//   #fps          FPS-Anzeige für den Test am echten Tablet
//   #seed=N       Startwert des Spielzufalls
// Unter Node nutzt test/helpers/harness.js dieselben Bausteine: Invarianten (check), Fuzz,
// Zähl-Kontext und dump. So prüfen Browser und Node gleich.
(function (PS) {
  'use strict';

  const D = {
    active: false, smoke: false, fps: false, seed: null,
    paused: false,        // true: main.js rechnet nicht weiter, zeichnet aber
    screen: null,         // Funktion (g, S, view): ersetzt das Spielbild (Kontaktbogen)
    errors: [],
  };

  const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
  const errText = (e) => String((e && (e.stack || e.message)) || e);

  // Zähl-Kontext: tut so, als wäre er ein CanvasRenderingContext2D, und zählt mit.
  // Mit { log: true } entsteht je fillRect ein Eintrag "x,y,w,h,farbe,alpha" in Rasterkoordinaten
  // (Verschiebung und Maßstab durch setTransform/translate/scale eingerechnet). Daraus rechnet der Prüfstand den
  // Zeichen-Hash: Er hängt nur am Ergebnis, nicht daran, wie oft fillStyle gesetzt wird.
  // drawImage (plan/04 §9.1): eigener Zähler counts.drawImage (nicht mehr in other) und je Aufruf
  // ein Eintrag "I <frame> <dx> <dy> <dw> <dh> <alpha> <pal>" (Rasterkoordinaten). Den Frame-Namen meldet PS.Sprites
  // vorher über g.spriteNote(name, pal) (nur der Zähl-Kontext hat das), sonst gilt die Zuordnung aus nameImage
  // (Seite + Quellrechteck → Name, legt der Harness bzw. PS.Sprites beim Laden an), sonst "<seite>@sx,sy".
  // Mit { sprites: true } sammelt cc.sprites die Namen aller gezeichneten Frames.
  const OTHER = ['beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'rect', 'fill', 'stroke', 'strokeRect',
    'fillText', 'strokeText', 'measureText', 'clip', 'rotate', 'transform', 'createLinearGradient',
    'createRadialGradient', 'createPattern', 'getImageData', 'putImageData'];

  let colorCache = {}, colorCacheN = 0;
  function normColor(v) {
    const hit = colorCache[v];
    if (hit !== undefined) return hit;
    let s = String(v).replace(/\s+/g, '').toLowerCase();
    if (/^#[0-9a-f]{3}$/.test(s)) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
    if (++colorCacheN > 5000) { colorCache = {}; colorCacheN = 0; }
    colorCache[v] = s;
    return s;
  }

  // Seite (Bild, Schein-Bild, Offscreen) + Quellrechteck → Frame-Name. Schwach: Seiten können verschwinden.
  const imageNames = typeof WeakMap === 'function' ? new WeakMap() : null;
  function nameImage(img, sx, sy, sw, sh, name) {
    if (!imageNames || !img || typeof img !== 'object') return;
    let m = imageNames.get(img);
    if (!m) imageNames.set(img, (m = new Map()));
    m.set(sx + ',' + sy + ',' + sw + ',' + sh, name);
  }
  function imageName(img, sx, sy, sw, sh) {
    const m = imageNames && img && typeof img === 'object' ? imageNames.get(img) : null;
    const hit = m && (m.get(sx + ',' + sy + ',' + sw + ',' + sh) || m.get(sx + ',' + sy + ',*'));
    if (hit) return hit;
    const base = (img && (img.name || img.id)) || 'bild';
    return sx == null ? base : base + '@' + sx + ',' + sy;
  }
  const r6 = (v) => Math.round(v * 1e6) / 1e6;

  function Counting(log, sprites) {
    this.canvas = { width: 0, height: 0 };
    this.counts = { fillRect: 0, alpha: 0, nan: 0, drawImage: 0, other: {} };
    this.log = log ? [] : null;
    this.sprites = sprites ? [] : null;
    this.imageSmoothingEnabled = false;
    this._style = '#000000';
    this._alpha = 1;
    this._tx = 0;
    this._ty = 0;
    this._sx = 1;
    this._sy = 1;
    this._note = null;
    this._stack = [];
  }
  Object.defineProperties(Counting.prototype, {
    fillStyle: {
      get() { return this._style; },
      set(v) { this._style = normColor(v); },
    },
    globalAlpha: {
      get() { return this._alpha; },
      set(v) {
        this.counts.alpha++;
        if (typeof v === 'number' && v >= 0 && v <= 1) this._alpha = v;   // wie im Browser: Unsinn wird ignoriert
      },
    },
  });
  function other(cc, name) { cc.counts.other[name] = (cc.counts.other[name] || 0) + 1; }
  Object.assign(Counting.prototype, {
    counting: true,
    reset() {
      const c = this.counts;
      c.fillRect = c.alpha = c.nan = c.drawImage = 0;
      c.other = {};
      if (this.log) this.log.length = 0;
      if (this.sprites) this.sprites.length = 0;
    },
    fillRect(x, y, w, h) {
      this.counts.fillRect++;
      if (!(isFinite(x) && isFinite(y) && isFinite(w) && isFinite(h))) this.counts.nan++;
      if (this.log) {
        const sx = this._sx, sy = this._sy;
        this.log.push((x * sx + this._tx) + ',' + (y * sy + this._ty) + ',' + w * sx + ',' + h * sy + ',' + this._style + ',' + r6(this._alpha));
      }
    },
    // PS.Sprites meldet vor drawImage den Frame-Namen und den Umfärbe-Schlüssel (nur hier, im echten Kontext fehlt es)
    spriteNote(name, pal) { this._note = [name, pal || '']; },
    drawImage(img, a, b, c, d, e, f, w, h) {
      this.counts.drawImage++;
      let sx, sy, sw, sh, dx, dy, dw, dh;
      if (arguments.length >= 9) { sx = a; sy = b; sw = c; sh = d; dx = e; dy = f; dw = w; dh = h; }
      else if (arguments.length >= 5) { dx = a; dy = b; dw = c; dh = d; }
      else { dx = a; dy = b; dw = img && img.width; dh = img && img.height; }
      if (!(isFinite(dx) && isFinite(dy) && (dw == null || isFinite(dw)) && (dh == null || isFinite(dh)))) this.counts.nan++;
      const note = this._note;
      this._note = null;
      const name = note ? note[0] : imageName(img, sx, sy, sw, sh);
      if (this.sprites) this.sprites.push(name);
      if (this.log) {
        const X = this._sx, Y = this._sy;
        this.log.push('I ' + name + ' ' + r6(dx * X + this._tx) + ' ' + r6(dy * Y + this._ty) + ' ' + r6((dw || 0) * X) + ' ' +
          r6((dh || 0) * Y) + ' ' + r6(this._alpha) + ' ' + (note ? note[1] : ''));
      }
    },
    setTransform(a, b, c, d, e, f) {
      if (a && typeof a === 'object') { f = a.f; e = a.e; d = a.d; a = a.a; }   // setTransform(DOMMatrix)
      this._sx = a == null ? 1 : a;
      this._sy = d == null ? 1 : d;
      this._tx = e || 0;
      this._ty = f || 0;
    },
    resetTransform() { this._tx = 0; this._ty = 0; this._sx = 1; this._sy = 1; },
    translate(x, y) { this._tx += x * this._sx; this._ty += y * this._sy; },
    scale(x, y) { other(this, 'scale'); this._sx *= x; this._sy *= y; },
    save() { this._stack.push([this._style, this._alpha, this._tx, this._ty, this._sx, this._sy]); },
    restore() {
      const s = this._stack.pop();
      if (s) { this._style = s[0]; this._alpha = s[1]; this._tx = s[2]; this._ty = s[3]; this._sx = s[4]; this._sy = s[5]; }
    },
    clearRect() {},
  });
  OTHER.forEach((name) => {
    Counting.prototype[name] = function () {
      other(this, name);
      return name === 'measureText' ? { width: 0 } : undefined;
    };
  });

  // opts: log (Protokoll für den Zeichen-Hash), sprites (Namen gezeichneter Frames sammeln)
  function countingContext(opts) {
    return new Counting(!!(opts && opts.log), !!(opts && opts.sprites));
  }

  // Kanonisches JSON des Zustands: Schlüssel sortiert, ohne Laufzeitfelder (_…) und ohne Partikel.
  // Hängt bewusst nicht am Spielstandformat.
  function canon(v, top) {
    if (v === null || typeof v !== 'object') {
      const s = JSON.stringify(v);
      return s === undefined ? 'null' : s;
    }
    if (Array.isArray(v)) return '[' + v.map((x) => canon(x, false)).join(',') + ']';
    const keys = Object.keys(v).filter((k) => k[0] !== '_' && !(top && k === 'particles') &&
      v[k] !== undefined && typeof v[k] !== 'function').sort();
    return '{' + keys.map((k) => JSON.stringify(k) + ':' + canon(v[k], false)).join(',') + '}';
  }
  const dump = (S) => canon(S, true);

  // Kurzer Hash (cyrb53) für den Vergleich Browser ↔ Node. Der Prüfstand selbst nutzt SHA-1.
  function hash(str) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }

  // Invarianten (02 §8). check(S, watch) liefert eine Liste von Verstößen (leer = gut).
  const FREE_X = { held: 1, fall: 1, travel: 1, carried: 1 };
  const USE = 'use';   // Ziel "Möbel benutzen" (c.goal.type)
  const STUCK_S = 120;

  // Darf lange stillstehen: Schlafpose, Benutzen ohne Ende (dur 0), lange Beschäftigung (z. B. Arbeitstag)
  // und getragen werden (Baby auf dem Arm einer schlafenden Figur).
  function sleeping(c) {
    if (c.mode === 'carried') return true;
    if (c.mode === 'busy') return !!c.busy && c.busy.dur > STUCK_S;
    if (c.mode !== 'use' || !c.use) return false;
    return c.use.dur === 0 || (PS.Sim.isSleeping ? PS.Sim.isSleeping(c) : false);
  }
  // Spielzeit (02 §8: „innerhalb von 120 Spielsekunden“): in der Pause hängt niemand fest
  const nowOf = (S) => (PS.Sim.gameNow ? PS.Sim.gameNow(S) : S.time);

  // Merkt sich je Figur, wann sie zuletzt Modus, Ort, Ebene, Position oder Objekt gewechselt hat.
  function watch() {
    const last = {};
    return {
      update(S) {
        for (const c of S.chars) {
          // busy zählt, solange die Uhr der Aktion läuft (Baby sitzt, döst, sitzt … am selben Fleck: Dauertest)
          const sig = c.mode + '|' + (c.loc || '') + '|' + c.level + '|' + Math.round(c.x) + '|' + (c.use ? c.use.objId : '') + (c.busy ? '|' + Math.floor(c.busy.t || 0) : '');
          const l = last[c.id];
          if (!l || l.sig !== sig) last[c.id] = { sig, t: nowOf(S) };
        }
      },
      stuck(S) {
        const out = [];
        const now = nowOf(S);
        for (const c of S.chars) {
          const l = last[c.id];
          if (l && now - l.t > STUCK_S && !sleeping(c)) out.push('hängt fest: ' + c.id + ' seit ' + Math.round(now - l.t) + ' s in ' + l.sig);
        }
        return out;
      },
    };
  }

  function needMin(n) {
    const r = PS.R && PS.R.needs && PS.R.needs[n];
    return r && typeof r.min === 'number' ? r.min : 5;
  }

  function check(S, w) {
    const out = [];
    const add = (m) => { if (out.length < 40) out.push(m); };
    const W = PS.W, T = PS.TYPES, LIM = PS.LIMITS || {};

    // Zahlen endlich, nur JSON-Daten (keine Funktionen, Map/Set)
    (function walk(v, path, depth) {
      if (typeof v === 'number') { if (!isFinite(v)) add('Zahl ' + path + ' = ' + v); return; }
      if (typeof v === 'function') { add('Funktion in ' + path); return; }
      if (!v || typeof v !== 'object' || depth > 16) return;
      const tag = Object.prototype.toString.call(v);
      if (tag === '[object Map]' || tag === '[object Set]') { add(tag + ' in ' + path); return; }
      if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) walk(v[i], path + '[' + i + ']', depth + 1); return; }
      for (const k in v) walk(v[k], path + '.' + k, depth + 1);
    })(S, 'S', 0);
    try { JSON.stringify(S); } catch (e) { add('S nicht als JSON speicherbar: ' + e.message); }
    if (S.ext) {
      for (const k in S.ext) {
        const n = JSON.stringify(S.ext[k] || null).length;
        if (n > 20480) add('S.ext.' + k + ' zu groß: ' + n + ' Bytes');
      }
    }

    // Bedürfnisse
    for (const c of S.chars) {
      for (const n of PS.NEEDS) {
        const v = c.needs[n], min = needMin(n);
        if (!(v >= min && v <= 100)) add('Bedürfnis ' + c.id + '.' + n + ' = ' + v + ' (erlaubt ' + min + '–100)');
      }
    }

    // Figuren und Tiere: gültiger Ort und Ebene, auf dem Weg (außer getragen, fallend, reisend)
    const ents = S.chars.slice(), petList = PS.Pets.list(S);
    for (let i = 0; i < petList.length; i++) ents.push(petList[i]);
    const perLoc = {};
    for (const e of ents) {
      const L = e.loc == null ? PS.Loc.get() : PS.Loc.get(e.loc);
      if (!L) { add('unbekannter Ort: ' + e.id + ' loc=' + e.loc); continue; }
      const k = (S.chars.indexOf(e) < 0 ? 'p:' : 'c:') + L.id;
      // unsichtbar unterwegs (Reise, Phase away, auch durch einen vollen Zwischenort): zählt nicht für die Grenze,
      // Bewohner im eigenen Zuhause auch nicht (sie kommen immer heim, hd-8)
      const bew = k[0] === 'c' && PS.Life && PS.Life.homeOf(e) === L.id;
      if (!bew && !(e.mode === 'travel' && e.travel && e.travel.phase === 'away')) perLoc[k] = (perLoc[k] || 0) + 1;
      const lv = L.levels && L.levels[e.level];
      const walk = lv && lv.walk ? lv.walk : W.WALK[e.level];
      if (!walk || !lv) { add('ungültige Ebene: ' + e.id + ' level=' + e.level); continue; }
      if (!FREE_X[e.mode] && !(e.x >= walk[0] - 1 && e.x <= walk[1] + 1)) {
        add('außerhalb des Wegs: ' + e.id + ' x=' + e.x + ' (Ebene ' + e.level + ': ' + walk[0] + '–' + walk[1] + ', ' + e.mode + ')');
      }
    }

    // Objekte: Typ, Lage, Platzbelegung
    const chars = {};
    for (const c of S.chars) chars[c.id] = c;
    const objs = {};
    for (const o of S.objects) {
      objs[o.id] = o;
      const t = T[o.type];
      if (!t) { add('unbekannter Typ: ' + o.id + ' ' + o.type); continue; }
      const L = o.loc == null ? PS.Loc.get() : PS.Loc.get(o.loc);
      if (!L) { add('unbekannter Ort: ' + o.id + ' loc=' + o.loc); continue; }
      if (!(o.x >= 0 && o.x <= L.width - t.w)) add('Objekt außerhalb der Welt: ' + o.id + ' x=' + o.x);
      if (!o.occ) continue;
      const slots = (t.use && t.use.slots.length) || 0;
      if (o.occ.length !== slots) add('occ-Länge ' + o.id + ': ' + o.occ.length + ' statt ' + slots);
      const seen = {};
      for (let i = 0; i < o.occ.length; i++) {
        const id = o.occ[i];
        if (!id) continue;
        if (seen[id]) add('doppelt belegt: ' + o.id + ' von ' + id);
        seen[id] = true;
        const c = chars[id];
        const points = c && ((c.use && c.use.objId === o.id && c.use.slot === i) ||
          (c.goal && c.goal.type === USE && c.goal.objId === o.id && c.goal.slot === i) ||
          (c.dropUse && c.dropUse.objId === o.id && c.dropUse.slot === i));
        if (!points) add('Leiche in ' + o.id + '.occ[' + i + ']: ' + id + (c ? ' (' + c.mode + ')' : ' (keine Figur)'));
      }
    }
    // umgekehrt: wer ein Objekt benutzt oder ansteuert, steht in dessen Platzliste
    for (const c of S.chars) {
      const refs = [];
      if (c.mode === 'use') {
        if (!c.use) add('Modus use ohne use: ' + c.id);
        else refs.push(['benutzt', c.use]);
      }
      if (c.goal && c.goal.type === USE) refs.push(['will zu', c.goal]);
      if (c.dropUse) refs.push(['fällt auf', c.dropUse]);
      for (const [what, r] of refs) {
        const o = objs[r.objId];
        if (!o) { add(c.id + ' ' + what + ' fehlendes Objekt ' + r.objId); continue; }
        if (!o.occ || o.occ[r.slot] !== c.id) add(c.id + ' ' + what + ' ' + o.id + '[' + r.slot + '], steht dort aber nicht (' + (o.occ ? o.occ[r.slot] : 'kein occ') + ')');
      }
    }

    // Grenzen (gesamt und je Ort)
    const maxP = LIM.particles || 200;
    if (S.particles.length > maxP) add('zu viele Partikel: ' + S.particles.length + ' > ' + maxP);
    if (S.chars.length > (LIM.chars || 24)) add('zu viele Figuren: ' + S.chars.length + ' > ' + LIM.chars);
    if (petList.length > (LIM.pets || 12)) add('zu viele Tiere: ' + petList.length + ' > ' + LIM.pets);
    for (const k in perLoc) {
      const max = k[0] === 'c' ? LIM.charsPerLoc || 8 : LIM.petsPerLoc || 6;
      if (perLoc[k] > max) add('zu viele ' + (k[0] === 'c' ? 'Figuren' : 'Tiere') + ' in ' + k.slice(2) + ': ' + perLoc[k] + ' > ' + max);
    }

    if (w) for (const m of w.stuck(S)) add(m);
    return out;
  }

  // Fuzz: zufällige Kinder-Eingaben (antippen, Figuren/Katze/Möbel tragen, Tag/Nacht),
  // mit eigenem Zufallsgenerator, damit die Eingabefolge nur vom Startwert abhängt.
  // Läuft über dieselben Wege wie die Fingerbedienung (PS.UI._tap, PS.Sim.Cmd).
  function fuzzer(seed, opts) {
    opts = opts || {};
    const rnd = PS.U.mulberry32(seed);
    const rf = (a, b) => a + rnd() * (b - a);
    const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
    const taps = opts.taps !== false, drags = opts.drags !== false, travel = !!opts.travel;
    const dayEvery = opts.dayToggle != null ? opts.dayToggle : 30;
    const stats = { taps: 0, drags: 0, days: 0, travels: 0 };
    // ein Tier: bei mehreren zufällig (bei einem ohne Zufall, damit die Eingabefolge gleich bleibt)
    const pet0 = (S) => { const l = PS.Pets.list(S); return l.length > 1 ? pick(l) : l[0] || null; };
    // Körbchen eines Tieres: Tag oder Typ der Tierart (PS.R.species[…].bed), sonst Tag tierbett
    const bedOf = (e) => { const sp = PS.R.species && e.species ? PS.R.species[e.species] : null; return (sp && sp.bed) || 'tierbett'; };
    const isBed = (o, bed) => o.type === bed || PS.World.hasTag(o, bed);
    let next = 0, nextDay = null, carry = null;

    const point = () => ({ x: rf(0, PS.WORLD_W), y: rf(10, PS.H - 20) });
    function rectPoint(o) {
      const r = PS.Loc.of(o).objRect(o);
      return { x: r.x + rf(0, r.w), y: r.y + rf(0, r.h) };
    }
    function hold(S, p) {
      if (carry.kind === 'obj') PS.Sim.Cmd.holdObj(S, carry.e, p.x, p.y);
      else PS.Sim.Cmd.hold(S, carry.e, p.x, p.y);
    }

    function startDrag(S) {
      const r = rnd();
      const movable = S.objects.filter((o) => PS.TYPES[o.type].movable);
      let e, kind;
      if (r < 0.45) { e = pick(S.chars); kind = 'char'; }
      else if (r < 0.6 && (e = pet0(S))) kind = 'cat';
      else { e = pick(movable); kind = 'obj'; }
      // wer unterwegs ist (Reise, unsichtbar), lässt sich mit dem Finger nicht greifen (hitWorld)
      if (!e || e.mode === 'held' || e.mode === 'travel') return;
      if (e.mode === 'carried' && PS.Life && PS.Life.holderOf) {        // auf dem Arm von jemandem, der unterwegs ist
        const h = PS.Life.holderOf(S, e);
        if (h && h.mode === 'travel') return;
      }
      // Ziel: oft ein Möbel (Bett, Wanne, Körbchen …), sonst irgendwo
      let to = point();
      if (kind !== 'obj' && rnd() < 0.45) {
        const bed = kind === 'cat' ? bedOf(e) : null;
        const goals = S.objects.filter((o) => (bed ? isBed(o, bed) : PS.TYPES[o.type].use) && !o.held);
        if (goals.length) to = rectPoint(pick(goals));
      }
      carry = { kind, e, until: S.time + rf(0.1, 1.6), to };
      if (kind === 'obj') PS.Sim.Cmd.pickObj(S, e);
      else PS.Sim.Cmd.pickUp(S, e);
      hold(S, point());
      stats.drags++;
    }

    function drop(S) {
      const p = carry.to;
      hold(S, p);
      if (carry.kind === 'obj') PS.Sim.Cmd.dropObj(S, carry.e, p.x, p.y);
      else PS.Sim.Cmd.drop(S, carry.e, p.x, p.y);
      carry = null;
    }

    function tap(S) {
      const r = rnd();
      let tg, p, k;
      if (r < 0.3 && S.chars.length) { const c = pick(S.chars); tg = { kind: 'char', e: c }; p = { x: c.x, y: c.y - 10 }; }   // leeres Haus (Gründen)
      else if (r < 0.65) { const o = pick(S.objects); tg = { kind: 'obj', e: o }; p = rectPoint(o); }
      else if (r < 0.72 && (k = pet0(S))) { tg = { kind: 'cat', e: k }; p = { x: k.x, y: k.y - 4 }; }
      else { p = point(); tg = PS.UI.hitWorld(p.x, p.y); }
      PS.UI._tap(tg, p);
      stats.taps++;
    }

    return {
      stats,
      step(S) {
        if (carry) {
          if (S.time >= carry.until) drop(S);
          else if (rnd() < 0.2) hold(S, point());
          return;
        }
        if (nextDay == null) nextDay = S.time + dayEvery;
        if (dayEvery > 0 && S.time >= nextDay) { PS.Sim.Cmd.toggleDay(S); nextDay += dayEvery; stats.days++; }
        if (S.time < next) return;
        next = S.time + rf(0.3, 3);
        // Reisen nur, wenn es mehr als einen Ort gibt (sonst bleibt die Folge wie ohne travel)
        const locs = travel ? orte() : null;
        if (locs && locs.length > 1 && rnd() < 0.08) {
          const c = pick(S.chars), to = pick(locs);
          if (c && c.mode !== 'held' && PS.Sim.Cmd.travel(S, c, to, { fromUser: true })) stats.travels++;
        } else if (taps && (!drags || rnd() < 0.65)) tap(S);
        else if (drags) startDrag(S);
      },
      // offene Geste beenden (am Ende eines Laufs)
      finish(S) { if (carry) drop(S); },
    };
  }

  // Ton während schneller Läufe stumm schalten (sonst prasseln 10 Minuten Geräusche auf einmal)
  function silence() {
    const h = PS.hooks, saved = { sfx: h.sfx, babble: h.babble, radio: h.radio };
    h.sfx = function () {};
    h.babble = function () { return 0; };
    h.radio = function () {};
    return saved;
  }
  function restore(saved) { Object.assign(PS.hooks, saved); }

  const worldView = () => ({ camX: 0, viewW: PS.WORLD_W, H: PS.H, extra: 0 });

  // Deterministischer Schnelllauf: frischer Zustand mit Startwert, optional Fuzz und Zeichnen.
  // opts: seconds (600), dt (0.1), seed, fuzz (true | {taps, drags, dayToggle}), renderEvery (0 = nie),
  //       keep (true: aktuellen Zustand weiterrechnen statt neu), context (echter 2D-Kontext zusätzlich)
  function run(opts) {
    opts = opts || {};
    const U = PS.U, Z = PS.Z;
    const dt = opts.dt || 0.1;
    const ticks = Math.round((opts.seconds != null ? opts.seconds : 600) / dt);
    const seed = opts.seed != null ? opts.seed : D.seed != null ? D.seed : 1;
    const every = opts.renderEvery || 0;
    const res = {
      seed, seconds: Math.round(ticks * dt * 1000) / 1000, ticks: 0, frames: 0, ok: false,
      errors: [], invariants: [], at: null,
      counts: { fillRectMax: 0, fillRectAvg: 0, drawImageMax: 0, particlesMax: 0, rngInDraw: 0, nan: 0 },
      fuzz: null, hash: null, ms: 0,
    };
    const saved = silence();
    const wasPaused = D.paused;
    D.paused = true;
    const t0 = now();
    let S = null, fz = null, sum = 0;
    try {
      if (!opts.keep || !PS.state) { U.seed(seed); PS.state = PS.Sim.newState(); }
      S = PS.state;
      const w = watch();
      w.update(S);
      fz = opts.fuzz ? fuzzer(seed + 1000, typeof opts.fuzz === 'object' ? opts.fuzz : {}) : null;
      const cc = every ? countingContext() : null;
      const real = opts.context || (PS.Main && PS.Main.lowContext && PS.Main.lowContext()) || null;
      const view = worldView();
      for (let i = 0; i < ticks; i++) {
        if (fz) fz.step(S);
        PS.Sim.update(S, dt);
        w.update(S);
        res.ticks++;
        if (S.particles.length > res.counts.particlesMax) res.counts.particlesMax = S.particles.length;
        if (every && i % every === 0) {
          const r0 = U.rngCalls();
          cc.reset();
          PS.Render.frame(cc, S, view, { maxZ: Z.UI - 1 });
          if (real) PS.Render.frame(real, S, PS.view || view, { maxZ: Z.UI - 1 });
          res.counts.rngInDraw += U.rngCalls() - r0;
          res.counts.nan += cc.counts.nan;
          if (cc.counts.fillRect > res.counts.fillRectMax) res.counts.fillRectMax = cc.counts.fillRect;
          if (cc.counts.drawImage > res.counts.drawImageMax) res.counts.drawImageMax = cc.counts.drawImage;
          sum += cc.counts.fillRect;
          res.frames++;
        }
        if (i % 10 === 9) {
          const v = check(S, w);
          if (v.length) { res.invariants = v; res.at = Math.round(S.time * 10) / 10; break; }
        }
      }
      if (fz) fz.finish(S);
      if (!res.invariants.length) res.invariants = check(S, w);
    } catch (e) {
      res.errors.push(errText(e));
      if (S) res.at = Math.round(S.time * 10) / 10;
    } finally {
      restore(saved);
      D.paused = wasPaused;
    }
    res.ms = Math.round(now() - t0);
    if (res.frames) res.counts.fillRectAvg = Math.round(sum / res.frames);
    if (fz) res.fuzz = fz.stats;
    if (S) res.hash = hash(dump(S));
    for (const e of D.errors) res.errors.push(e);
    if (res.counts.rngInDraw) res.errors.push('Zeichnen hat den Spielzufall ' + res.counts.rngInDraw + '× aufgerufen');
    if (res.counts.nan) res.errors.push('Zeichnen mit ' + res.counts.nan + ' NaN-Koordinaten');
    res.ok = !res.errors.length && !res.invariants.length;
    return res;
  }

  // Messung: n Bilder Simulation (1/60 s) plus Zeichnen in den echten Kontext, nach opts.warmup (120) Bildern.
  function bench(n, opts) {
    n = n || 300;
    opts = opts || {};
    const real = opts.context || (PS.Main && PS.Main.lowContext && PS.Main.lowContext()) || null;
    const g = real || countingContext();
    const view = real ? PS.view : worldView();
    const S = PS.state || PS.Sim.newState();
    const maxZ = real ? Infinity : PS.Z.UI - 1;      // die UI braucht das DOM
    const saved = silence();
    const wasPaused = D.paused;
    D.paused = true;
    const times = [];
    const warm = opts.warmup != null ? opts.warmup : 120;   // erst einschwingen (JIT), dann messen
    try {
      for (let i = 0; i < warm; i++) {
        PS.Sim.update(S, 1 / 60);
        PS.Render.frame(g, S, view, { maxZ });
      }
      for (let i = 0; i < n; i++) {
        const t0 = now();
        PS.Sim.update(S, 1 / 60);
        PS.Render.frame(g, S, view, { maxZ });
        times.push(now() - t0);
      }
    } finally {
      restore(saved);
      D.paused = wasPaused;
    }
    times.sort((a, b) => a - b);
    const r2 = (v) => Math.round(v * 1000) / 1000;
    const cc = countingContext();
    PS.Render.frame(cc, S, view, { maxZ: PS.Z.UI - 1 });
    const all = countingContext();
    PS.Render.frame(all, S, worldView(), { maxZ: PS.Z.UI - 1 });
    return {
      frames: n,
      mean: r2(times.reduce((a, b) => a + b, 0) / n),
      p95: r2(times[Math.min(n - 1, Math.floor(n * 0.95))]),
      max: r2(times[n - 1]),
      fillRect: cc.counts.fillRect,           // sichtbarer Ausschnitt, ohne UI
      fillRectWorld: all.counts.fillRect,     // ganze Welt, ohne UI
      drawImage: cc.counts.drawImage,         // sichtbarer Ausschnitt, ohne UI (Budget 700, plan/04 §9.3)
      viewW: view.viewW,
    };
  }

  // Für Bildschirmfotos: Spiel anhalten, Uhrzeit setzen, Kamera aufs Haus.
  function orte() {
    if (PS.Loc && typeof PS.Loc.list === 'function') return PS.Loc.list().map((l) => (typeof l === 'string' ? l : l.id));
    return ['zuhause'];
  }

  // opts: clock, time, fresh (true: frischer Zustand mit dem Startwert, damit Bilder vergleichbar bleiben; dann
  // sendet show die Kalender-Ereignisse zum Uhrsprung sofort, z. B. nightStart für das Nachtbild)
  function show(loc, opts) {
    opts = opts || {};
    if (opts.fresh) {
      PS.U.seed(D.seed != null ? D.seed : 1);
      PS.state = PS.Sim.newState();
    }
    const S = PS.state;
    if (!S) return null;
    D.paused = true;
    D.screen = null;
    // Frischer Stand: Kalender-Ereignisse gleich senden (nightStart schaltet Laternen an wie im Spiel)
    const cal = opts.fresh && opts.clock != null && PS.Time && PS.Time.sync;
    if (cal) PS.Time.sync(S);
    if (opts.clock != null) S.clock = opts.clock;
    if (cal) PS.Time.sync(S);
    if (opts.time != null) S.time = opts.time;
    S.particles.length = 0;
    S.selectedId = null;
    const UI = PS.UI;
    if (UI && UI.reset) {
      UI.reset();
      if (loc) UI.showLocation(loc, { instant: true });
      UI.focus();
    }
    return { loc: (UI && UI.loc && UI.loc()) || loc || PS.Loc.home, clock: S.clock };
  }

  // Kontaktbogen: alle Möbeltypen nebeneinander, zum Vergleich von Stil und Größe. HD (plan/04 §9.4): im Raster
  // PS.RES (2 = Sprite-Auflösung, 1 logischer px = 2 Bildpunkte); Typen ohne sprite bekommen ein graues Eck-Dreieck
  // oben links (Fortschritt der Umstellung), Typen mit sprite, deren Frame fehlt, ein rotes.
  function drawKatalog(g, S, view) {
    const A = PS.Art, T = allTypes(), C = PS.C, L = PS.Loc.get();
    const K = PS.RES || 1;
    const at = (x, y) => g.setTransform(K, 0, 0, K, K * x, K * y);
    A.begin(g, view);
    at(0, 0);
    A.R(0, 0, view.viewW, view.H, C.slab);
    const names = Object.keys(T).sort((a, b) => T[b].h - T[a].h || a.localeCompare(b));
    let x = 4, y = 6, rowH = 0;
    for (const name of names) {
      const t = T[name];
      const cw = t.w + 14, ch = t.h + 12;
      if (x + cw > view.viewW - 2 && x > 4) { y += rowH + 4; x = 4; rowH = 0; }
      const o = { id: 'katalog_' + name, type: name, level: 0, x: 0, state: { on: false, t: 0, open: 0, wiggle: 0, v: 0.5 } };
      const r = L.objRect(o);
      A.R(x, y + ch - 3, cw - 4, 1, C.slabDark);
      at(x + 5 - r.x, y + ch - 3 - (r.y + r.h));
      A.drawObject(S, o, false);
      at(0, 0);
      const mark = spriteMark(t, o, S);
      if (mark) for (let i = 0; i < 4; i++) A.R(x, y + i, 4 - i, 1, mark);
      x += cw;
      if (ch > rowH) rowH = ch;
    }
  }

  function allTypes() { return Object.assign({}, PS.R.types, PS.TYPES); }

  // Eck-Farbe im Katalog: grau = Typ ohne sprite, rot = sprite liefert einen fehlenden Frame, null = fertig
  function spriteMark(t, o, S) {
    if (!t.sprite) return PS.C.grey;
    let name = t.sprite;
    if (typeof name === 'function') { try { name = name(o, S, false); } catch (e) { return PS.C.red; } }
    return PS.Sprites && PS.Sprites.has && PS.Sprites.has(name) ? null : PS.C.red;
  }
  // Stand der Umstellung (Smoke, Konsole): Typen gesamt, mit sprite, davon mit fehlendem Frame
  function spriteProgress() {
    const T = allTypes(), S = PS.state || null, out = { types: 0, sprite: 0, missing: [] };
    for (const name of Object.keys(T).sort()) {
      out.types++;
      const t = T[name];
      if (!t.sprite) continue;
      out.sprite++;
      const o = { id: 'katalog_' + name, type: name, level: 0, x: 0, state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0.5 }, t.state || {}) };
      if (spriteMark(t, o, S)) out.missing.push(name);
    }
    return out;
  }
  function katalog() {
    D.paused = true;
    D.screen = drawKatalog;
    const p = spriteProgress();
    return { types: p.types, sprite: p.sprite, missing: p.missing.length };
  }

  function resume() {
    D.paused = false;
    D.screen = null;
    if (PS.UI) PS.UI.panel.close();
  }

  // Aktivierung (nur aus boot/main.js, mit DOM)
  function parseHash(h) {
    const out = {};
    String(h || '').replace(/^#/, '').split('&').forEach((kv) => {
      if (!kv) return;
      const i = kv.indexOf('=');
      out[i < 0 ? kv : kv.slice(0, i)] = i < 0 ? true : decodeURIComponent(kv.slice(i + 1));
    });
    return out;
  }

  let badge = null, fpsN = 0, fpsT = 0, fpsMin = 999, lastTs = 0;

  function init(loc) {
    const p = parseHash(loc && loc.hash);
    D.smoke = !!p.smoke;
    D.fps = !!p.fps;
    if (p.seed != null && p.seed !== true && isFinite(+p.seed)) D.seed = (+p.seed) >>> 0;
    D.active = D.smoke || D.fps;
    if (D.smoke) {
      if (PS.Packs && typeof PS.Packs.setStrict === 'function') PS.Packs.setStrict(true);
      if (typeof window !== 'undefined') {
        window.addEventListener('error', (e) => D.errors.push('Fehler: ' + (e.error ? errText(e.error) : e.message)));
        window.addEventListener('unhandledrejection', (e) => D.errors.push('Promise: ' + errText(e.reason)));
      }
      if (typeof console !== 'undefined' && console.error) {
        const orig = console.error;
        console.error = function () {
          D.errors.push('console.error: ' + Array.prototype.map.call(arguments, String).join(' '));
          return orig.apply(console, arguments);
        };
      }
    }
    if (D.fps && typeof document !== 'undefined') {
      badge = document.createElement('div');
      badge.style.cssText = 'position:fixed;left:6px;top:6px;padding:2px 6px;border-radius:6px;' +
        'background:rgba(20,16,40,.7);color:#fffaf2;font:12px/1.3 monospace;pointer-events:none;z-index:9';
      document.body.appendChild(badge);
    }
    return D.active;
  }

  // Von main.js je Bild aufgerufen (nur wenn aktiv)
  function onFrame(ts) {
    if (!badge) return;
    if (lastTs) {
      const d = ts - lastTs;
      fpsN++;
      fpsT += d;
      if (d > 0) fpsMin = Math.min(fpsMin, 1000 / d);
      if (fpsT >= 1000) {
        badge.textContent = Math.round((fpsN * 1000) / fpsT) + ' fps · min ' + Math.round(fpsMin);
        fpsN = 0; fpsT = 0; fpsMin = 999;
      }
    }
    lastTs = ts;
  }

  Object.assign(D, {
    init, onFrame, run, bench, show, katalog, resume, orte, spriteProgress,
    check, watch, fuzzer, countingContext, nameImage, imageName, dump, hash, parseHash, silence, restore,
  });
  PS.Debug = D;
})(globalThis.PS = globalThis.PS || {});
