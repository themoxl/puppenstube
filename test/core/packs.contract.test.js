// Vertragstests (02 §8): laufen automatisch für jedes gefundene Pack (Erkennungsregel, H.packList()).
// Seit R-Ende vollständig (Kap. 8, Vertragstests 1–10, dazu die KW-Prüfungen der 2. Fassung).
//
// Je Pack:  1 Registrierung (Typen, Posen, Klänge, Bedürfnisse, Symbole 7×7, KW10-Felder)
//           2 allein 30 min + 5 min Fuzz, check, roundtrip
//           4 ohne das Pack laden und wieder mit (nicht für Kernpacks, die sind immer an)
//           6 Zeichnen in Node: Typen, Posen je Phase, Render-Hooks, Partikel, Hand-Dinge
//           7 statische Prüfung des Quelltexts (auch document/window nur in ui)
//           10 Zustände: dauerMax ≤ 480, Heilung über Bett oder Tee durch das Kind
// Einmal:   3 mit allen Packs (60 min, Seeds 1–3; Stresslauf 2 h) · 5 Fixtures · 8 Aktivitätsmix · 9 Tempo ·
//           10 Prüfungen der 2. Fassung (Knopfplätze, HUD ≤ 60, ring, KW10, Dienste, Pause, Grenzen 16/24/8)
// Kernpacks (kern, grundhaus, katze) dürfen ihre Rechteck-Budgets überschreiten (nur Hinweis): ihr Bild ist das
// der v0.1 (z. B. Schaukel 126 Rechtecke).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const H = require('../helpers/kern');

const PACKS = H.packList();
const LIMITS = H.load({ activate: false }).LIMITS;
const SECONDS_ALONE = 30 * 60, SECONDS_FUZZ = 5 * 60;
const RECTS_PER_ITEM = 12;               // Hand-Ding in der Hand (02 §4.20, Vorlage aus Spur A4)
const plain = (x) => JSON.parse(JSON.stringify(x));
const quiet = { log() {}, warn() {}, error: console.error };
const errorsOf = (g) => Array.from(g.PS.Packs.errors(), (e) => e.id + ': ' + e.msg);
const owned = (g, reg, id) => Object.keys(g.PS.R[reg] || {}).filter((n) => g.PS.Packs.owner(reg, n) === id);
const isInt0 = (n) => Number.isInteger(n) && n >= 0;
const SKILL = /^[a-z]+$/;

// ---------------------------------------------------------------------------
// Statische Prüfung (Vertragstest 7)

// Kommentare entfernen, Zeichenketten wahlweise auch (dann bleibt '' stehen). Kleiner Scanner statt
// regulärer Ausdrücke, damit „geht's“ in Kommentaren und '//' in Zeichenketten nichts durcheinanderbringen.
function strip(src, keepStrings) {
  let out = '', i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { const j = src.indexOf('*/', i + 2); i = j < 0 ? n : j + 2; out += ' '; continue; }
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      while (j < n && src[j] !== c && !(src[j] === '\n' && c !== '`')) j += src[j] === '\\' ? 2 : 1;
      out += keepStrings ? src.slice(i, j + 1) : "''";
      i = j + 1;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

const FORBIDDEN = [
  ['Math.random', /\bMath\.random\b/], ['Date.now', /\bDate\.now\b/], ['performance.now', /\bperformance\.now\b/],
  ['fetch', /\bfetch\s*\(/], ['XMLHttpRequest', /\bXMLHttpRequest\b/],
  ['WebSocket', /\bWebSocket\b/], ['localStorage', /\blocalStorage\b/], ['eval', /\beval\s*\(/], ['new Function', /\bnew\s+Function\b/],
  ['import(', /\bimport\s*\(/], ['fillText', /\bfillText\b/], ['?.', /\?\.(?!\d)/], ['??', /\?\?/],
];
// Nur innerhalb von ui-Funktionen erlaubt (02 §8 Nr. 7): document, window, setTimeout/setInterval
// (Zugriff auf document./window. bzw. ein Aufruf; ein Schlüssel oder eine Methode namens window zählt nicht)
const UI_ONLY = [['document', /(^|[^.\w$])document\s*[.[]/g], ['window', /(^|[^.\w$])window\s*[.[]/g], ['setTimeout/setInterval', /(^|[^.\w$])set(Timeout|Interval)\s*\(/g]];

// Stellen im Code (ohne Kommentare und Zeichenketten), die im Block eines Schlüssels „ui“ stehen
// (ui: { … } oder const ui = { … }); Klammertiefe über einen Stapel.
function uiRanges(code) {
  const ranges = [], stack = [];
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (c === '{' || c === '(' || c === '[') {
      const before = code.slice(Math.max(0, i - 40), i);
      const opens = c === '{' && /\bui\s*[:=]\s*$/.test(before);
      stack.push({ start: i, ui: opens });
    } else if (c === '}' || c === ')' || c === ']') {
      const top = stack.pop();
      if (top && top.ui) ranges.push([top.start, i]);
    }
  }
  return ranges;
}

function staticProblems(id, files) {
  const out = [];
  for (const f of files) {
    const src = fs.readFileSync(path.resolve(H.ROOT, f), 'utf8');
    const code = strip(src, false), withStrings = strip(src, true);
    for (const [what, re] of FORBIDDEN) if (re.test(code)) out.push(f + ': ' + what);
    const ui = uiRanges(code);
    const inUi = (pos) => ui.some(([a, b]) => pos > a && pos < b);
    for (const [what, re] of UI_ONLY) {
      re.lastIndex = 0;
      for (let m; (m = re.exec(code));) if (!inUi(m.index + m[1].length)) { out.push(f + ': ' + what + ' (nur in ui)'); break; }
    }
    if (id !== 'grundhaus' && /\bPS\.W\./.test(code)) out.push(f + ': PS.W. (nur grundhaus; sonst PS.Loc)');
    const ext = /\bS\.ext(?:\.([A-Za-z_$][\w$]*)|\[\s*(['"])([^'"]*)\2\s*\])/g;
    for (let m; (m = ext.exec(withStrings));) {
      const other = m[1] || m[3];
      if (other !== id) out.push(f + ': S.ext.' + other + ' (fremde Pack-Daten: PS.Packs.api)');
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Zeichnen (Vertragstest 6)

function counted(g, fn) {
  const cc = g.PS.Debug.countingContext();
  const r0 = g.PS.U.rngCalls();
  g.PS.Art.begin(cc, Object.assign({ loc: 'zuhause' }, H.VIEW));
  fn(cc);
  return { fillRect: cc.counts.fillRect, drawImage: cc.counts.drawImage || 0, nan: cc.counts.nan, rng: g.PS.U.rngCalls() - r0 };
}

// Figur in eine Pose setzen (wie beim Benutzen; Objekt nur, wenn ein Typ die Pose benutzt)
function posed(base, stage, variant, name, objId) {
  const c = Object.assign(plain(base), { stage, anim: 0.37 }, plain(variant));
  c.mode = 'use';
  c.use = { objId: objId || null, slot: 0, t: 0, dur: 1, pose: name, fxT: 9, wakeDl: 0.6 };
  return c;
}
const VARIANTS = [{}, { emote: { kind: 'happy', t: 0.2, dur: 1 }, talkT: 1, anim: 0.12 }, { bounce: 0.7, dir: -1, anim: 2.9 }];

function budget(t, core, ok, msg) {
  if (ok) return;
  if (core) t.diagnostic('Hinweis (Kernpack): ' + msg);
  else assert.fail(msg);
}

// ---------------------------------------------------------------------------
// Prüfungen der 2. Fassung, auf eine Registry angewandt (je Pack und mit allen Packs)

function shapeProblems(g, only) {
  const PS = g.PS, out = [];
  const mine = (reg, n) => !only || PS.Packs.owner(reg, n) === only;
  for (const n of Object.keys(PS.R.types)) {
    if (!mine('types', n)) continue;
    const t = PS.R.types[n];
    if (t.catalog && t.catalog.price != null && !isInt0(t.catalog.price)) out.push(n + ': catalog.price ganze Zahl ≥ 0');
    if (t.skill != null && !(typeof t.skill === 'string' ? SKILL.test(t.skill) : Array.isArray(t.skill) && t.skill.every((s) => SKILL.test(s)))) out.push(n + ': skill aus [a-z]+');
    for (const tag of t.tags || []) if (typeof tag !== 'string' || (tag.indexOf('skill:') === 0 && !SKILL.test(tag.slice(6)))) out.push(n + ': Tag ' + tag);
    if (t.place != null && ['innen', 'aussen', 'beides'].indexOf(t.place) < 0) out.push(n + ': place innen/aussen/beides');
    if (t.use) {
      if (!PS.R.poses[t.use.pose]) out.push(n + ': Pose ' + t.use.pose + ' fehlt');
      for (const k of ['sfx', 'endSfx']) if (t.use[k] && !PS.audio.has(t.use[k])) out.push(n + ': Klang ' + t.use[k] + ' fehlt');
      for (const need of Object.keys(t.use.ads || {}).concat(t.use.need ? [t.use.need] : [])) if (!PS.R.needs[need]) out.push(n + ': Bedürfnis ' + need + ' fehlt');
      for (const s of t.use.slots || []) if (!(s >= -8 && s <= t.w + 8)) out.push(n + ': Slot ' + s + ' außerhalb [−8, w+8]');
    }
  }
  for (const n of Object.keys(PS.R.items)) if (mine('items', n) && PS.R.items[n].wert != null && !isInt0(PS.R.items[n].wert)) out.push(n + ': wert ganze Zahl ≥ 0');
  for (const n of Object.keys(PS.R.actions)) {
    if (!mine('actions', n)) continue;
    const a = PS.R.actions[n];
    if (a.skill != null && !(typeof a.skill === 'string' && SKILL.test(a.skill))) out.push(n + ': skill aus [a-z]+');
    const r = a.ring;
    if (r == null) continue;
    if (!(r && typeof r === 'object' && typeof r.icon === 'string')) { out.push(n + ': ring braucht icon'); continue; }
    if (!PS.Art.iconDef(r.icon)) out.push(n + ': ring.icon ' + r.icon + ' fehlt');
    if (r.on != null && ['char', 'pet', 'baby'].indexOf(r.on) < 0) out.push(n + ': ring.on char/pet/baby');
    if (r.minHerzen != null && !(isInt0(r.minHerzen) && r.minHerzen <= 5)) out.push(n + ': ring.minHerzen 0–5');
    if (r.when != null && typeof r.when !== 'function') out.push(n + ': ring.when ist eine Funktion');
  }
  for (const n of Object.keys(PS.R.conditions)) {
    if (!mine('conditions', n)) continue;
    const d = PS.R.conditions[n];
    if (!(d.dauerMax > 0 && d.dauerMax <= LIMITS.conditionMaxSeconds)) out.push(n + ': dauerMax ≤ ' + LIMITS.conditionMaxSeconds);
  }
  for (const n of Object.keys(PS.R.icons)) {
    if (!mine('icons', n)) continue;
    const ic = PS.R.icons[n];
    if (!(Array.isArray(ic.rows) && ic.rows.length === 7 && ic.rows.every((r) => r.length === 7))) out.push(n + ': Symbol 7×7');
  }
  for (const reg of ['needs', 'moods', 'conditions']) {
    for (const n of Object.keys(PS.R[reg])) {
      const ic = PS.R[reg][n].icon;
      if (mine(reg, n) && ic != null && !PS.Art.iconDef(ic)) out.push(reg + '.' + n + ': Symbol ' + (typeof ic === 'string' ? ic : '?') + ' fehlt');
    }
  }
  for (const L of Object.values(PS.R.locations)) {
    if (!mine('locations', L.id) || L.icon == null) continue;
    if (!(Array.isArray(L.icon.rows) && L.icon.rows.length === 7 && L.icon.rows.every((r) => r.length === 7))) out.push('Ort ' + L.id + ': Symbol 7×7');
  }
  return out;
}

// Ein Zustand heilt, wenn das Kind die Figur ins Bett zieht oder ihr Tee gibt (Vorlage aus Spur A5)
function cureProblems(packId, extra) {
  const out = [];
  const make = () => H.game({ packs: packId ? [packId] : 'all', extra: extra || [], seed: 3 });
  const g0 = make();
  for (const id of owned(g0, 'conditions', packId)) {
    const d = g0.PS.R.conditions[id];
    const cures = d.cures || [];
    const viaBett = cures.some((cu) => cu.objTag === 'bett'), viaTee = cures.some((cu) => cu.itemTag === 'tee');
    if (!viaBett && !viaTee) { out.push(id + ': heilt weder über Bett noch über Tee'); continue; }
    for (const weg of [viaBett && 'bett', viaTee && 'tee'].filter(Boolean)) {
      const g = make();
      const { PS, S } = g;
      const kind = PS.Sim.findChar(S, 'kind');
      if (!PS.Life.addCondition(S, kind, id)) { out.push(id + ': addCondition geht nicht'); continue; }
      const drop = (e, obj, x, y) => {
        if (obj) { PS.Sim.Cmd.pickObj(S, e); PS.Sim.Cmd.holdObj(S, e, x, y); PS.Sim.Cmd.dropObj(S, e, x, y); }
        else { PS.Sim.Cmd.pickUp(S, e); PS.Sim.Cmd.hold(S, e, x, y); PS.Sim.Cmd.drop(S, e, x, y); }
      };
      if (weg === 'bett') {
        const bett = S.objects.find((o) => PS.World.hasTag(o, 'bett') && (!PS.R.types[o.type].use.stages || PS.R.types[o.type].use.stages.indexOf('kind') >= 0));
        if (!bett) { out.push(id + ': kein Bett'); continue; }
        const r = PS.Loc.of(bett).objRect(bett);
        drop(kind, false, r.x + r.w / 2, r.y + 2);
      } else {
        const typ = Object.keys(PS.R.types).find((t) => {
          const it = PS.R.items[PS.R.types[t].item || t];
          return PS.World.hasTag(t, 'ding') && it && (it.tags || []).indexOf('tee') >= 0;
        });
        if (!typ) { out.push(id + ': kein Tee-Ding in den aktiven Packs'); continue; }
        const tasse = PS.World.addObject(S, { type: typ, loc: PS.Loc.locId(kind), level: kind.level, x: 60 });
        drop(tasse, true, kind.x, kind.y - 10);
      }
      g.run(5);
      if (PS.Life.hasCondition(S, kind, id)) out.push(id + ': heilt nicht über ' + weg);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Je Pack

for (const p of PACKS) {
  const core = H.CORE_PACKS.includes(p.id);
  test.describe(`Pack ${p.id}`, () => {
    test('1 Registrierung: aktiviert ohne Fehler, Id passt zur Datei, Typen und Verweise vollständig, KW10-Formen', () => {
      const g = H.game({ packs: [p.id] });
      const P = g.PS.Packs;
      assert.ok(P.has(p.id), p.id + ' ist nicht aktiv (Datei registriert eine andere id?)');
      assert.deepStrictEqual(errorsOf(g), []);
      for (const name of owned(g, 'types', p.id)) assert.strictEqual(typeof g.PS.R.types[name].draw, 'function', name + ': draw');
      assert.deepStrictEqual(shapeProblems(g, p.id), []);
    });

    test(`2 Allein: ${SECONDS_ALONE / 60} min + ${SECONDS_FUZZ / 60} min Fuzz, Invarianten, Spielstand hin und zurück`, () => {
      const g = H.game({ packs: [p.id], seed: 11 });
      g.run(SECONDS_ALONE).check();
      g.fuzz(SECONDS_FUZZ, { checkEvery: 5 });
      g.roundtrip();
    });

    test('4 Ohne das Pack laden und wieder mit: Daten, Objekte, Waisen sind wieder da', core ? { skip: 'Kernpack: immer aktiv' } : {}, () => {
      const save = (g) => plain(g.PS.Save.serialize(g.S));
      // wiederbelebte Objekte stehen hinten in S.objects (nur Gleichstand beim Zeichnen): nach id sortieren
      const canonSave = (d) => {
        const c = Object.assign({}, d);
        delete c.gespeichert;
        c.objects = c.objects.slice().sort((a, b) => (a.id < b.id ? -1 : 1));
        return H.canon(c);
      };
      const g = H.game({ packs: 'all', seed: 7 });
      // je Typ des Packs ein Objekt, damit es etwas zu verwaisen gibt
      for (const t of owned(g, 'types', p.id)) g.PS.World.addObject(g.S, { type: t, loc: 'zuhause', level: 0, x: 420 });
      g.run(600);
      g.fuzz(60);
      const vorher = g.reload();                         // einmal geladen: Vergleichsstand
      // ohne das Pack und ohne die Packs, die es brauchen (requires, wie im Elternmenü): Waisen statt Verlust
      const aus = [p.id];
      for (let mehr = true; mehr;) {
        mehr = false;
        for (const id of g.PS.Packs.active()) {
          const d = g.PS.Packs.def(id);
          if (aus.indexOf(id) < 0 && d && (d.requires || []).some((r) => aus.indexOf(r) >= 0)) { aus.push(id); mehr = true; }
        }
      }
      const ohne = vorher.reload({ exclude: aus });
      assert.ok(!ohne.PS.Packs.has(p.id));
      const mit = ohne.reload();                         // wieder mit allen Packs, ohne Weiterspielen dazwischen
      assert.strictEqual(canonSave(save(mit)), canonSave(save(vorher)));
      ohne.run(30).check();                              // und ohne das Pack spielbar
    });

    test('6 Zeichnen in Node: jeder Typ aus/an/offen ohne Ausnahme, NaN und Zufall, im Rechteck-Budget', (t) => {
      const g = H.game({ packs: [p.id] });
      for (const name of owned(g, 'types', p.id)) {
        for (const night of [false, true]) {
          const r = g.draw(name, { night });
          assert.strictEqual(r.nan, 0, name + ': NaN-Koordinaten');
          assert.strictEqual(r.rngCalls, 0, name + ': Zeichnen ruft den Zufall auf');
          budget(t, core, r.fillRect <= LIMITS.rectsPerObject, name + ': ' + r.fillRect + ' Rechtecke > ' + LIMITS.rectsPerObject);
        }
      }
    });

    test('6 Zeichnen in Node: Posen je Phase, Render-Hooks, Partikel, Hand-Dinge', (t) => {
      const g = H.game({ packs: [p.id], seed: 5 });
      const { PS, S } = g;
      const base = plain(PS.Sim.findChar(S, 'mama'));
      const stages = Object.keys(PS.R.stages);
      // Posen des Packs: je erlaubter Phase drei Varianten; Objekt der Pose, falls ein Typ sie benutzt
      for (const name of owned(g, 'poses', p.id)) {
        const def = PS.R.poses[name];
        let objId = null;
        const typ = Object.keys(PS.R.types).find((n) => PS.R.types[n].use && PS.R.types[n].use.pose === name);
        if (typ) {
          const o = S.objects.find((x) => x.type === typ) || PS.World.addObject(S, { type: typ, loc: 'zuhause', level: 0, x: 420 });
          objId = o ? o.id : null;
        }
        for (const st of def.stages || stages) {
          for (const v of VARIANTS) {
            const c = posed(base, st, v, name, objId);
            const r = counted(g, () => PS.Art.drawChar(S, c));
            const what = name + ' / ' + st + ' / ' + JSON.stringify(v);
            assert.strictEqual(r.nan, 0, what + ': NaN');
            assert.strictEqual(r.rng, 0, what + ': Zufall beim Zeichnen');
            assert.ok(r.fillRect + r.drawImage > 0 || def.hidden, what + ': nichts gezeichnet');
            budget(t, core, r.fillRect <= LIMITS.rectsPerChar, what + ': ' + r.fillRect + ' Rechtecke > ' + LIMITS.rectsPerChar);
            budget(t, core, r.drawImage <= 24, what + ': ' + r.drawImage + ' Bilder > 24 (plan/04 §9.2)');
          }
        }
      }
      // Render-Hooks des Packs
      for (const h of PS.R.render) {
        if (PS.Packs.owner('render', h.id) !== p.id) continue;
        for (const night of [false, true]) {
          const view = Object.assign({ loc: 'zuhause', L: PS.Loc.get(), night, dl: night ? 0 : 1 }, H.VIEW);
          S.clock = night ? 0.85 : 0.3;
          const r = counted(g, () => h.draw(PS.Art, S, view));
          assert.strictEqual(r.nan, 0, 'render.' + h.id + ': NaN');
          assert.strictEqual(r.rng, 0, 'render.' + h.id + ': Zufall beim Zeichnen');
          budget(t, core, r.fillRect <= LIMITS.rectsPerHook, 'render.' + h.id + ': ' + r.fillRect + ' Rechtecke > ' + LIMITS.rectsPerHook);
        }
      }
      // Partikel des Packs: eines zeichnen
      for (const kind of owned(g, 'particles', p.id)) {
        const view = Object.assign({ loc: 'zuhause' }, H.VIEW);
        const one = { particles: [{ kind, x: 100, y: 100, vx: 0, vy: 0, t: 0.1, life: 1, color: null, g: 0, floor: null, seed: 0.5, loc: 'zuhause' }] };
        const r = counted(g, () => PS.Art.drawParticles(one, view));
        assert.strictEqual(r.nan, 0, kind + ': NaN');
        assert.strictEqual(r.rng, 0, kind + ': Zufall beim Zeichnen');
        budget(t, core, r.fillRect <= LIMITS.rectsPerParticle, kind + ': ' + r.fillRect + ' Rechtecke > ' + LIMITS.rectsPerParticle);
      }
      // Hand-Dinge des Packs: in beide Richtungen
      for (const n of owned(g, 'items', p.id)) {
        for (const dir of [-1, 1]) {
          const r = counted(g, () => PS.R.items[n].draw(100, 150, dir));
          assert.strictEqual(r.nan, 0, n + ': NaN');
          assert.strictEqual(r.rng, 0, n + ': Zufall beim Zeichnen');
          budget(t, core, r.fillRect <= RECTS_PER_ITEM, n + ': ' + r.fillRect + ' Rechtecke > ' + RECTS_PER_ITEM);
        }
      }
      assert.deepStrictEqual(errorsOf(g), []);
    });

    test('7 Statische Prüfung des Quelltexts', () => {
      assert.deepStrictEqual(staticProblems(p.id, p.files), []);
    });

    test('10 Zustände: dauerMax ≤ 480, Heilung über Bett oder Tee durch das Kind', () => {
      assert.deepStrictEqual(cureProblems(p.id), []);
    });
  });
}

test('7 Statische Prüfung findet Verstöße (Selbsttest)', () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ps-vertrag-')), '20-probe.js');
  fs.writeFileSync(f, [
    "// Kommentare zählen nicht: Math.random() setTimeout(x) document geht's",
    "const s = 'Text mit // und Date.now und ?. und window zählt auch nicht';",
    "const a = Math.random(); const b = x?.y; const c = d ?? 1; const e = PS.W.WALK;",
    "S.ext.probe.n++; S.ext.wetter.x = 1; S.ext['geld'].n = 2; const z = q ? .5 : 1;",
    "PS.Packs.register({ id: 'probe', ui: { settings: {}, open() { document.body; window.x = setTimeout(f, 1); } } });",
    "function draussen() { return document.title; }",
  ].join('\n'));
  const found = staticProblems('probe', [f]).map((m) => m.slice(f.length + 2)).sort();
  assert.deepStrictEqual(found, ['?.', '??', 'Math.random', 'PS.W. (nur grundhaus; sonst PS.Loc)',
    'S.ext.geld (fremde Pack-Daten: PS.Packs.api)', 'S.ext.wetter (fremde Pack-Daten: PS.Packs.api)', 'document (nur in ui)']);
  fs.rmSync(path.dirname(f), { recursive: true, force: true });
});

// ---------------------------------------------------------------------------
// Mit allen Packs

test('3 Mit allen Packs: aktivieren, 60 min mit Startwert 1–3', () => {
  for (const seed of [1, 2, 3]) H.game({ packs: 'all', seed }).run(3600).check();
});

test('3 Stresslauf 2 h mit allen Packs: 8 Figuren, 4 Tiere, Tag/Nacht alle 5 min, Fuzz, Spielstand', () => {
  const g = H.game({ packs: 'all', seed: 21 });
  const { Life, Pets } = g.PS;
  for (const stage of ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior']) assert.ok(Life.spawn(g.S, { stage, look: {} }), stage);
  for (let i = 0; i < 3; i++) assert.ok(Pets.spawn(g.S, 'katze', { level: i % 2, x: 90 + i * 100 }));
  // mindestens 8 Figuren und 4 Tiere (Orts-Packs wie grosseltern bringen eigene Bewohner mit)
  assert.ok(g.S.chars.length >= 8 && Pets.list(g.S).length >= 4, JSON.stringify([g.S.chars.length, Pets.list(g.S).length]));
  const stats = g.fuzz(2 * 3600, { dayToggle: 300, checkEvery: 10 });
  assert.ok(stats.days >= 20, JSON.stringify(stats));
  g.roundtrip();
});

test('3 Portale ohne catalog stehen nach newGame mit allen Packs (Kernpflege K3: sonst kommt man nie hin)', () => {
  const g = H.game({ packs: 'all' });
  const { PS, S } = g;
  const fehlt = [];
  for (const pl of PS.R.placements) {
    const t = PS.R.types[pl.type];
    if (!t || !t.portal || (t.catalog && !t.catalog.hidden) || pl.replace != null || !PS.Packs.has(pl.pack)) continue;   // catalog.hidden zählt wie ohne
    if (!PS.Loc.get(typeof pl.loc === 'string' ? pl.loc : PS.Loc.home)) continue;
    if (!S.objects.some((o) => (pl.id ? o.id === pl.id : o.type === pl.type))) fehlt.push(pl.pack + ' ' + (pl.id || pl.type));
  }
  assert.deepStrictEqual(fehlt, [], 'entfallen: ' + JSON.stringify(PS.World.dropped()));
});

test('5 Fixtures: alle test/fixtures/save-*.json laden fehlerfrei', () => {
  const dir = path.join(H.ROOT, 'test', 'fixtures');
  const list = fs.readdirSync(dir).filter((f) => /^save-.*\.json$/.test(f));
  assert.ok(list.length >= 3);
  for (const f of list) {
    const g = H.game({ packs: 'all', save: JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) });
    g.check();
    g.run(30).check();
  }
});

test('8 Aktivitätsmix mit allen Packs: Laufen ≤ 45 %, Leerlauf ≤ 30 %, keine Aktion > 30 %; ungenutzte Typen (Hinweis)', (t) => {
  const used = new Set();
  for (const seed of [1, 2, 3]) {
    const g = H.game({ packs: 'all', seed });
    const { PS, S } = g;
    const modes = {}, dec = {};
    let ticks = 0;
    PS.on('objectUseStart', (e) => used.add(e.o.type));
    PS.on('actionChosen', (e) => {
      let id = e.action;   // kern:objekt steht für alle Möbel: je Objekttyp zählen
      if (id === 'kern:objekt' && e.c.goal && e.c.goal.objId) id += '/' + PS.Sim.findObj(e.S, e.c.goal.objId).type;
      const d = dec[e.c.id] || (dec[e.c.id] = { n: 0, by: {} });
      d.n++;
      d.by[id] = (d.by[id] || 0) + 1;
    });
    for (let i = 0; i < 36000; i++) {
      g.run(0.1);
      for (const c of S.chars) { ticks++; modes[c.mode] = (modes[c.mode] || 0) + 1; }
    }
    g.check();
    const share = (m) => (modes[m] || 0) / ticks;
    assert.ok(share('walk') <= 0.45, `Startwert ${seed}: Laufen ${(share('walk') * 100).toFixed(1)} %`);
    assert.ok(share('idle') <= 0.30, `Startwert ${seed}: Leerlauf ${(share('idle') * 100).toFixed(1)} %`);
    for (const id of Object.keys(dec)) {
      const d = dec[id];
      if (d.n < 30) continue;   // Gäste mit wenigen Entscheidungen (einige Spielstunden): Anteil nicht aussagekräftig
      for (const a of Object.keys(d.by)) assert.ok(d.by[a] / d.n <= 0.3, `Startwert ${seed}, ${id}: ${a} ${(d.by[a] / d.n * 100).toFixed(0)} %`);
    }
  }
  // 3 Stunden zusammen: jeder Typ mit use sollte einmal benutzt worden sein (nur Hinweis)
  const g = H.game({ packs: 'all' });
  for (const n of Object.keys(g.PS.R.types)) if (g.PS.R.types[n].use && !used.has(n)) t.diagnostic('Hinweis: ' + n + ' wurde in 3 Stunden nie benutzt');
});

// Laufzeit in Sekunden: die Simulation ohne Prüfstand (PS.Sim.update je 0,1 s), gemessen als Rechenzeit des
// JavaScript-Threads (process.threadCpuUsage, sonst Uhrzeit). Die Testdateien laufen parallel und andere Programme
// belasten den Rechner; Rechenzeit hängt davon kaum ab. Zusätzlich zählt der bessere von höchstens zwei Läufen.
const clock = typeof process.threadCpuUsage === 'function'
  ? () => { const u = process.threadCpuUsage(); return (u.user + u.system) / 1e6; }
  : () => Number(process.hrtime.bigint()) / 1e9;
function seconds(make, sim, limit) {
  let best = Infinity;
  for (let i = 0; i < 2 && best > limit; i++) {
    const g = make();
    const t0 = clock();
    for (let k = 0, n = Math.round(sim / 0.1); k < n; k++) g.PS.Sim.update(g.S, 0.1);
    best = Math.min(best, clock() - t0);
    assert.deepStrictEqual(Array.from(g.PS.Debug.check(g.S)), []);   // Invarianten (ohne „hängt fest“)
  }
  return best;
}

// Budget (Integrator nach Welle 5): 2,5 s galten für den Kern mit wenigen Packs. Mit allen Packs zählt je aktivem
// Pack 0,15 s dazu (54 Packs: 6,6–7,3 s gemessen → Grenze 8,55 s mit 57 Packs samt Kernpacks). Das eigentliche Ziel
// ist das Tablet: PS.Debug.bench im Smoke (0,5 ms je Bild). Bündeln von Hook-Aufrufen und Kalender bleibt offen.
test('9 Tempo: 60 min mit allen Packs in Node ≤ max(2,5 s, 0,15 s je Pack)', () => {
  let limit = 2.5;
  const s = seconds(() => {
    const g = H.game({ packs: 'all', seed: 5 });
    limit = Math.max(2.5, 0.15 * g.PS.Packs.list().filter((p) => p.active).length);
    return g;
  }, 3600, 8.55);
  assert.ok(s <= limit, s.toFixed(2) + ' s, Grenze ' + limit.toFixed(2) + ' s');
});

// 11 Probe-Orte neben zuhause (Pack-Datei im Temp-Ordner), je Ort 2 Figuren
function zwoelfOrte(opts) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-orte-'));
  const f = path.join(dir, '90-orte.js');
  fs.writeFileSync(f, `(function (PS) {
    const locations = [];
    for (let i = 1; i <= ${opts.n}; i++) locations.push({ id: 'orte:o' + i, order: 10 + i, width: 300,
      levels: [{ floorY: 190, walk: [6, 290] }], entry: { level: 0, x: 12 } });
    PS.Packs.register({ id: 'orte', version: 1, coreApi: 2, locations });
  })(globalThis.PS);`);
  return { file: f, done: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

test('9 Tempo 3 mit 24 Figuren auf 12 Orten: 60 min ≤ 6 s', () => {
  const o = zwoelfOrte({ n: 11 });
  try {
    let S = null;
    const make = () => {
      const g = H.game({ packs: [], extra: [o.file], seed: 6 });   // Kern-Tempo (Kernpflege K1); alle Packs misst Test 9 oben
      const { PS } = g;
      S = g.S;
      const ids = PS.Loc.list();
      assert.strictEqual(ids.length, 12);
      const stages = ['kind', 'erwachsen', 'teen', 'senior'];
      // je Ort zwei mit eigenem Zuhause dort (hd-8: Bewohner kommen immer heim; ohne home zögen alle 24 nach zuhause,
      // das misst Test 9 Tempo 4)
      for (let i = 3; i < 24; i++) assert.ok(PS.Life.spawn(S, { stage: stages[i % 4], look: {}, home: ids[i % 12] }, { loc: ids[i % 12] }), 'Figur ' + i);
      assert.ok(PS.Time.set(S, 3));
      S._viewLoc = 'zuhause';                     // grobe Simulation der anderen Orte (KW3), wie im Spiel
      return g;
    };
    const s = seconds(make, 3600, 6);           // 60 min echte Zeit = 3 Spielstunden
    assert.ok(S.gameTime >= 3 * 3600 - 1, 'Spielzeit ' + S.gameTime);
    assert.ok(s <= 6, s.toFixed(2) + ' s');
  } finally { o.done(); }
});

// hd-8: Eine Familie mit 24 Bewohnern ist abends ganz daheim (die Grenze je Ort gilt für Bewohner nicht), alle im
// angezeigten Ort mit voller Simulation. Gemessen (Rechner unter Last): 6,3 s statt 4,9 s für 24 über 12 Orte verteilt.
test('9 Tempo 4 (hd-8): 24 Bewohner eines Hauses, alle daheim: 60 min ≤ 8 s', () => {
  const o = zwoelfOrte({ n: 11 });
  try {
    let S = null, daheim = 0;
    const make = () => {
      const g = H.game({ packs: [], extra: [o.file], seed: 6 });
      const { PS } = g;
      S = g.S;
      const ids = PS.Loc.list();
      const stages = ['kind', 'erwachsen', 'teen', 'senior'];
      for (let i = 3; i < 24; i++) assert.ok(PS.Life.spawn(S, { stage: stages[i % 4], look: {} }, { loc: ids[i % 12] }), 'Figur ' + i);
      assert.ok(PS.Time.set(S, 3));
      S._viewLoc = 'zuhause';
      return g;
    };
    const s = seconds(make, 3600, 8);
    for (const c of S.chars) if ((c.loc || 'zuhause') === 'zuhause') daheim++;
    assert.ok(daheim > 8, 'mehr als 8 daheim: ' + daheim);
    assert.ok(s <= 8, s.toFixed(2) + ' s');
  } finally { o.done(); }
});

test('10 Prüfungen der 2. Fassung: Knopfplätze, HUD ≤ 60, ring, KW10, Zustände, ein Anbieter je Dienst (alle Packs)', () => {
  const g = H.game({ packs: 'all' });
  const PS = g.PS;
  assert.deepStrictEqual(errorsOf(g), []);
  // Kinder-Knöpfe nur auf vergebenen Plätzen (02 §4.16; PS.Packs prüft das beim Registrieren)
  const SLOTS = { 'oben-rechts': ['album', 'musik-ruhig', 'beziehungen'], 'unten-links': ['einrichten', 'familien-editor'] };
  assert.ok(PS.R.ui.buttons.length <= LIMITS.buttons);
  for (const b of PS.R.ui.buttons) {
    const owner = PS.Packs.owner('buttons', b.id);
    assert.ok(SLOTS[b.slot] && SLOTS[b.slot].indexOf(owner) >= 0, b.id + ' auf Platz ' + b.slot + ' (' + owner + ')');
  }
  let hud = 0;
  for (const h of PS.R.ui.hud) hud += h.w;
  assert.ok(hud <= LIMITS.hudWidth, 'HUD ' + hud);
  assert.deepStrictEqual(shapeProblems(g, null), []);
  assert.deepStrictEqual(cureProblems(null), []);
  // höchstens ein Anbieter je Dienst: ein zweiter wird abgelehnt (Selbsttest in dienste.test.js), hier keiner doppelt
  const seen = {};
  for (const id of PS.Packs.active()) for (const s of Object.keys(PS.Packs.def(id).provides || {})) {
    assert.ok(!seen[s], 'Dienst ' + s + ': ' + seen[s] + ' und ' + id);
    seen[s] = id;
  }
});

test('10 Pause: PS.Time.set(S, 0), 60 s: clock und Bedürfnisse stehen, Antippen reagiert', () => {
  const g = H.game({ packs: 'all', seed: 4 });
  const { PS, S } = g;
  g.run(5);
  assert.ok(PS.Time.set(S, 0));
  const clock = S.clock, needs = plain(S.chars.map((c) => c.needs));
  const o = S.objects.find((x) => x.type === 'fridge');
  g.run(30);
  PS.Sim.Cmd.tapObj(S, o);
  const open = o.state.open;
  g.run(30);
  assert.strictEqual(S.clock, clock);
  assert.deepStrictEqual(plain(S.chars.map((c) => c.needs)), needs);
  assert.ok(open > 0, 'Kühlschrank geht auf');
  assert.ok(o.state.open < open, 'Antippen läuft in echter Zeit weiter');
  g.check();
});

test('10 Grenzen PS.LIMITS.locs/24/8: Orte, Figuren gesamt und je Ort', () => {
  // PS.LIMITS.locs Orte aus Packs (dazu zuhause, 02 §4.19): einer mehr wird abgelehnt. Die echten Packs bringen
  // eigene Orte mit; die Probe füllt nur den Rest auf.
  const basis = H.game({ packs: 'all' }).PS;
  const frei = basis.LIMITS.locs - (basis.Loc.list().length - 1);
  assert.ok(frei >= 1, 'mit allen Packs ist noch mindestens ein Ort frei (' + (basis.Loc.list().length - 1) + ' von ' + basis.LIMITS.locs + ')');
  const oVoll = zwoelfOrte({ n: frei }), oZuviel = zwoelfOrte({ n: frei + 1 });
  try {
    assert.strictEqual(H.game({ packs: 'all', extra: [oVoll.file] }).PS.Loc.list().length, basis.LIMITS.locs + 1);
    const gZuviel = H.load({ packs: 'all', extra: [oZuviel.file], strict: false, console: quiet });
    // ein Pack zu viel wird abgelehnt (welches, hängt an der Aktivierungsreihenfolge), nie mehr als die Grenze
    assert.ok(gZuviel.Packs.errors().some((e) => /mehr als \d+ Orte/.test(e.msg)), 'ein Orts-Pack zu viel wird abgelehnt');
    assert.ok(gZuviel.Loc.list().length <= basis.LIMITS.locs + 1);
  } finally { oVoll.done(); oZuviel.done(); }
  // 8 je Ort, 24 gesamt
  const o = zwoelfOrte({ n: 3 });
  try {
    const g = H.game({ packs: [], extra: [o.file] });   // Kern-Grenzen: ohne Bewohner fremder Packs
    const { Life } = g.PS;
    const S = g.S;
    for (let i = 3; i < 8; i++) assert.ok(Life.spawn(S, { stage: 'kind', look: {} }), 'zuhause ' + i);
    assert.strictEqual(Life.spawn(S, { stage: 'kind', look: {} }), null, '9. Figur in zuhause');
    for (const loc of ['orte:o1', 'orte:o2']) for (let i = 0; i < 8; i++) assert.ok(Life.spawn(S, { stage: 'kind', look: {} }, { loc }), loc + ' ' + i);
    assert.strictEqual(S.chars.length, 24);
    assert.strictEqual(Life.spawn(S, { stage: 'kind', look: {} }, { loc: 'orte:o3' }), null, '25. Figur');
    g.check();
  } finally { o.done(); }
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §9.2): Vertragspunkte 11–14. Grundlage sind die Blätter art/*.json aller Packs und von
// src/core-art (H.artSheets), gelesen ohne Spiel-Laufzeit; gezeichnet wird mit PS.Sprites (44-sprites.js, der Stub
// aus H1-D ist seit hd-kern gelöscht). 11–13 prüfen nur, was deklariert ist (sprite,
// backdropSprite, Partikel-Namen, items/species mit sprite, fig.*-Frames): ohne Deklaration bleiben sie still
// (Mischbetrieb, alte draw-Funktionen 2× skaliert). Größen in Sprite-px (2× logisch). Partikel: ≤ 16×16
// Sprite-px (8×8 logisch; §2.3 meint logisch, sonst passt der Brief p.letter aus §5.7 mit 7×5 logisch nicht).

const SPRITE_STATES = [{}, { on: true }, { open: 1 }, { open: 0.5 }];
const SPRITE_TIMES = [0, 0.37, 1.1, 2.9];
const P_MAX = 16, ICON = 14, ICON_BIG = 28;
const RECOLOR = /^(fig|tier|ort|pose)\./;                 // Gruppen, die umgefärbt werden (Schlüsselrampen erlaubt)
const KEY_MARKERS = ['#c040b8', '#40b8c0', '#c8a040', '#a8c840'];   // cloth1, cloth2, fur, fur2 (04 §3.3, grell)
const FRAME_NAME = /^[A-Za-z0-9:_.\-{}]+$/;

// Index aller Frames: name → { pack, file, idx, w, h, anchor, griff, center }; dazu doppelte Namen und frameTags
function artIndex(sheets) {
  const idx = new Map(), dup = [], tags = new Map();
  for (const sh of sheets) {
    const names = Object.keys(sh.json.frames || {});
    const extra = names.map(() => ({ anchor: false, griff: false, center: null }));
    for (const s of (sh.json.meta && sh.json.meta.slices) || []) {
      const keys = (s.keys || []).slice().sort((a, b) => a.frame - b.frame);
      keys.forEach((k, i) => {
        // Slice mit Frame-Namen gilt für diesen Frame; "anchor" ab seinem Key weiter (wie Aseprite); sonst der Key-Frame
        const own = names.indexOf(s.name);
        const from = own >= 0 ? own : k.frame;
        const to = own >= 0 ? own + 1 : s.name === 'anchor' ? (keys[i + 1] ? keys[i + 1].frame : names.length) : k.frame + 1;
        for (let f = from; f < to; f++) {
          if (!extra[f]) continue;
          if (k.center) extra[f].center = k.center;
          if (k.pivot && s.name === 'griff') extra[f].griff = true;
          else if (k.pivot) extra[f].anchor = true;
        }
      });
    }
    for (const t of (sh.json.meta && sh.json.meta.frameTags) || []) tags.set(t.name, { sheet: sh, names: names.slice(t.from, t.to + 1) });
    names.forEach((n, i) => {
      const fr = sh.json.frames[n], src = fr.sourceSize || (fr.frame && { w: fr.frame.w, h: fr.frame.h }) || { w: 0, h: 0 };
      const e = Object.assign({ pack: sh.pack, file: sh.file, idx: i, w: src.w, h: src.h }, extra[i]);
      if (idx.has(n)) {
        const prev = idx.get(n);
        // icon.<name> darf nur 99-abstimmung überschreiben (04 §2.3)
        if (!(n.startsWith('icon.') && (sh.pack === 'abstimmung' || prev.pack === 'abstimmung'))) dup.push(n + ' (' + prev.file + ', ' + sh.file + ')');
      }
      idx.set(n, e);
    });
  }
  return { idx, dup, tags };
}

// Schema-Prüfung eines Blattes (Punkt 14); liefert Fehlertexte
function sheetProblems(sh) {
  const out = [], j = sh.json, where = sh.file + ': ';
  const m = j && j.meta;
  if (!j || typeof j.frames !== 'object' || Array.isArray(j.frames)) return [where + 'frames fehlt (Aseprite-Hash-Format)'];
  if (!m || !m.size || !isInt0(m.size.w) || !isInt0(m.size.h) || typeof m.image !== 'string') return [where + 'meta.size/meta.image fehlt'];
  const png = path.join(H.ROOT, sh.dir, m.image);
  if (!fs.existsSync(png)) out.push(where + 'Bild fehlt: ' + m.image);
  else {
    const b = fs.readFileSync(png);
    if (b.length < 24 || b.readUInt32BE(0) !== 0x89504e47 || b.toString('ascii', 12, 16) !== 'IHDR') out.push(where + m.image + ' ist kein PNG');
    else if (b.readUInt32BE(16) !== m.size.w || b.readUInt32BE(20) !== m.size.h) {
      out.push(where + 'PNG ' + b.readUInt32BE(16) + '×' + b.readUInt32BE(20) + ' passt nicht zu meta.size ' + m.size.w + '×' + m.size.h);
    }
  }
  const names = Object.keys(j.frames);
  for (const n of names) {
    const fr = j.frames[n], f = fr && fr.frame;
    if (!FRAME_NAME.test(n)) out.push(where + 'Frame-Name ungültig: "' + n + '"');
    if (!f || ![f.x, f.y, f.w, f.h].every(isInt0) || f.w === 0 || f.h === 0) { out.push(where + n + ': frame ungültig'); continue; }
    if (f.x + f.w > m.size.w || f.y + f.h > m.size.h) out.push(where + n + ': frame außerhalb meta.size');
    if (fr.rotated) out.push(where + n + ': rotated muss false sein');
    const src = fr.sourceSize;
    if (!src || !isInt0(src.w) || !isInt0(src.h) || src.w < f.w || src.h < f.h) out.push(where + n + ': sourceSize fehlt oder zu klein');
    if (fr.duration != null && !(fr.duration > 0)) out.push(where + n + ': duration ≤ 0');
  }
  // Tags lückenlos und ohne Überlappung: <tag>.0 … <tag>.<n-1> direkt nacheinander, alle gleich groß
  const used = new Array(names.length).fill(null);
  for (const t of m.frameTags || []) {
    if (!(isInt0(t.from) && isInt0(t.to) && t.from <= t.to && t.to < names.length)) { out.push(where + 'Tag ' + t.name + ': from/to ungültig'); continue; }
    const s0 = j.frames[names[t.from]].sourceSize;
    for (let i = t.from; i <= t.to; i++) {
      if (used[i]) out.push(where + 'Tags überlappen: ' + used[i] + ' und ' + t.name);
      used[i] = t.name;
      if (names[i] !== t.name + '.' + (i - t.from)) out.push(where + 'Tag ' + t.name + ': Frame ' + i + ' heißt ' + names[i] + ' statt ' + t.name + '.' + (i - t.from));
      const s = j.frames[names[i]].sourceSize;
      if (s0 && s && (s.w !== s0.w || s.h !== s0.h)) out.push(where + 'Tag ' + t.name + ': Frames verschieden groß');
    }
  }
  for (const s of m.slices || []) {
    if (typeof s.name !== 'string' || !Array.isArray(s.keys) || !s.keys.length) { out.push(where + 'Slice ohne Name oder keys'); continue; }
    for (const k of s.keys) {
      const fn = names.includes(s.name) ? s.name : names[k.frame];
      if (!isInt0(k.frame) || k.frame >= names.length || !fn) { out.push(where + 'Slice ' + s.name + ': frame ' + k.frame + ' gibt es nicht'); continue; }
      const src = j.frames[fn].sourceSize || j.frames[fn].frame, b = k.bounds;
      if (!b || ![b.x, b.y, b.w, b.h].every(isInt0) || b.x + b.w > src.w || b.y + b.h > src.h) out.push(where + 'Slice ' + s.name + ': bounds außerhalb des Frames ' + fn);
      if (k.pivot && !(Number.isInteger(k.pivot.x) && Number.isInteger(k.pivot.y))) out.push(where + 'Slice ' + s.name + ': pivot keine ganzen Zahlen');
      const c = k.center;
      if (c && (![c.x, c.y, c.w, c.h].every(isInt0) || !b || c.x + c.w > b.w || c.y + c.h > b.h || c.w === 0 || c.h === 0)) out.push(where + 'Slice ' + s.name + ': center außerhalb');
    }
  }
  return out;
}

// Typ-Objekt wie in drawType (Harness), im Zustand st
function probeObj(PS, type, st, variant) {
  const o = { id: 'probe_' + type, type, loc: 'zuhause', level: 0, x: 100, ext: {},
    state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0.5 }, PS.TYPES[type].state || {}, st) };
  if (variant != null) o.variant = variant;
  return o;
}

const ART_SHEETS = H.artSheets({ packs: 'all' });
const ART = artIndex(ART_SHEETS);

test('14 Blätter: Schema, PNG-Kopf, Tags, Slices, Namen eindeutig, keine Schlüsselrampen außerhalb', async (t) => {
  const problems = [];
  for (const sh of ART_SHEETS) for (const m of sheetProblems(sh)) problems.push(m);
  for (const d of ART.dup) problems.push('Frame-Name doppelt: ' + d);
  // Schlüsselrampen (grelle Marker) nur in Frames umzufärbender Gruppen
  const { readPNG } = await import('../../tools/pixel/lib.mjs');
  for (const sh of ART_SHEETS) {
    const file = path.join(H.ROOT, sh.dir, sh.json.meta.image);
    if (!fs.existsSync(file)) continue;
    let img;
    try { img = readPNG(file); } catch (e) { problems.push(sh.file + ': PNG nicht lesbar: ' + e.message); continue; }
    const at = (x, y) => { const p = img.px[y * img.w + x]; return p ? String(p).slice(0, 7).toLowerCase() : null; };
    for (const [n, fr] of Object.entries(sh.json.frames)) {
      if (RECOLOR.test(n) || !fr.frame) continue;
      const f = fr.frame;
      let hit = null;
      for (let y = f.y; y < f.y + f.h && y < img.h && !hit; y++) {
        for (let x = f.x; x < f.x + f.w && x < img.w; x++) {
          const c = at(x, y);
          if (c && KEY_MARKERS.includes(c)) { hit = c; break; }
        }
      }
      if (hit) problems.push(sh.file + ': ' + n + ' enthält die Schlüsselfarbe ' + hit + ' (nur fig./tier./ort./pose.)');
    }
  }
  assert.deepStrictEqual(problems, []);
  t.diagnostic(ART_SHEETS.length + ' Blätter, ' + ART.idx.size + ' Frames');
});

test('14 Blattprüfung findet Fehler (Selbsttest)', () => {
  const bad = { pack: 'x', dir: 'src/core-art/art', file: 'x.json', json: { frames: {
    'a.0': { frame: { x: 0, y: 0, w: 4, h: 4 }, rotated: false, sourceSize: { w: 4, h: 4 }, duration: 100 },
    'b': { frame: { x: 2, y: 0, w: 40, h: 4 }, rotated: true, sourceSize: { w: 40, h: 4 }, duration: 100 } },
  meta: { image: 'gibt-es-nicht.png', size: { w: 8, h: 8 }, frameTags: [{ name: 'a', from: 0, to: 1 }],
    slices: [{ name: 'a.0', keys: [{ frame: 0, bounds: { x: 0, y: 0, w: 9, h: 4 } }] }] } } };
  const p = sheetProblems(bad).join('\n');
  for (const want of ['Bild fehlt', 'außerhalb meta.size', 'rotated', 'heißt b statt a.1', 'bounds außerhalb', 'verschieden groß']) {
    assert.ok(p.includes(want), want + ' fehlt in:\n' + p);
  }
  const a = artIndex([bad, Object.assign({}, bad, { file: 'y.json' })]);
  assert.strictEqual(a.dup.length, 2);
});

test('11 Sprite-Abdeckung je Typ mit sprite: Zustandsraster, Namen vorhanden, 2w×2h oder Anker, Animation gleich groß', (t) => {
  const g = H.game({ packs: 'all', seed: 3 });
  const { PS, S } = g;
  const problems = [];
  let n = 0;
  for (const type of Object.keys(PS.TYPES).sort()) {
    const tp = PS.TYPES[type];
    if (!tp.sprite) continue;
    n++;
    const names = new Set();
    for (const st of SPRITE_STATES.concat([{}])) {
      for (const variant of [undefined, 0, 1, 2, 3]) {
        for (const night of [false, true]) {
          for (const time of SPRITE_TIMES) {
            const o = probeObj(PS, type, st, variant);
            const S2 = Object.assign({}, S, { time });
            let name;
            const r0 = PS.U.rngCalls();
            try { name = typeof tp.sprite === 'function' ? tp.sprite(o, S2, night) : tp.sprite; } catch (e) {
              problems.push(type + ': sprite wirft bei ' + JSON.stringify(st) + ': ' + e.message);
              continue;
            }
            if (PS.U.rngCalls() !== r0) problems.push(type + ': sprite ruft den Spielzufall auf');
            // erlaubt (hd-int): Name, { name, flip, dx, dy, pal } oder false (bewusst nichts zeichnen)
            if (name && typeof name === 'object') name = name.name;
            if (name === false) continue;
            if (typeof name !== 'string' || !name) { problems.push(type + ': sprite liefert ' + JSON.stringify(name)); continue; }
            if (typeof tp.spriteOpts === 'function') {
              try {
                const so = tp.spriteOpts(o, S2, night);
                if (so != null && (typeof so !== 'object' || ['dx', 'dy'].some((k) => so[k] != null && !Number.isFinite(so[k])))) {
                  problems.push(type + ': spriteOpts liefert ' + JSON.stringify(so));
                }
              } catch (e) { problems.push(type + ': spriteOpts wirft: ' + e.message); }
            }
            names.add(name);
          }
        }
      }
    }
    for (const st of tp.spriteStates || []) names.add(type + '.' + st);
    for (const name of names) {
      const tag = ART.tags.get(name);
      let size = null;
      for (const fn of tag ? tag.names : [name]) {
        const e = ART.idx.get(fn);
        if (!e) { problems.push(type + ': Frame fehlt: ' + fn); continue; }
        if (!(e.w === 2 * tp.w && e.h === 2 * tp.h) && !e.anchor) {
          problems.push(type + ': ' + fn + ' ist ' + e.w + '×' + e.h + ', erwartet ' + 2 * tp.w + '×' + 2 * tp.h + ' oder Slice anchor');
        }
        if (size && (size.w !== e.w || size.h !== e.h)) problems.push(type + ': Animation ' + name + ' mit verschieden großen Frames');
        size = { w: e.w, h: e.h };
      }
    }
    // Zeichnen: ≤ 12 Aufrufe (fillRect + drawImage), kein fehlender Frame
    const r = g.draw(type);
    if (r.fillRect + r.drawImage > 12) problems.push(type + ': ' + (r.fillRect + r.drawImage) + ' Zeichenaufrufe > 12');
    if (r.missing.length) problems.push(type + ': fehlende Frames beim Zeichnen: ' + r.missing.join(', '));
  }
  assert.deepStrictEqual(problems, []);
  t.diagnostic(n + ' Typen mit sprite von ' + Object.keys(PS.TYPES).length);
});

test('12 Figuren: Stufen × Posen × Blickrichtung ohne fehlende Frames, Gesichter für alle Kopfklassen (sobald fig.* da ist)', (t) => {
  if (![...ART.idx.keys()].some((n) => n.startsWith('fig.'))) { t.diagnostic('noch keine fig.*-Frames (H1-C): übersprungen'); return; }
  const g = H.game({ packs: 'all', seed: 5 });
  const { PS, S } = g;
  const base = plain(PS.Sim.findChar(S, 'mama'));
  const problems = [];
  const stages = Object.keys(PS.R.stages);
  for (const name of Object.keys(PS.R.poses)) {
    const def = PS.R.poses[name];
    // Objekt der Pose wie in Punkt 6 (Posen wie jahrmarkt:reiten lesen den Zustand ihres Geräts)
    let objId = null;
    const typ = Object.keys(PS.R.types).find((n) => PS.R.types[n].use && PS.R.types[n].use.pose === name);
    if (typ) {
      const o = S.objects.find((x) => x.type === typ) || PS.World.addObject(S, { type: typ, loc: 'zuhause', level: 0, x: 420 });
      objId = o ? o.id : null;
    }
    for (const st of def.stages || stages) {
      for (const v of [{ dir: 1 }, { dir: -1 }, { dir: 1, anim: 1.3 }, { dir: -1, emote: { kind: 'wave', t: 0.3, dur: 1 } }]) {
        const c = posed(base, st, v, name, objId);
        const m0 = H.missingNow(PS);
        const cc = PS.Debug.countingContext();
        PS.Art.begin(cc, Object.assign({ loc: 'zuhause' }, H.VIEW));
        try { PS.Art.drawChar(S, c); } catch (e) { problems.push(name + ' / ' + st + ': ' + e.message); continue; }
        const miss = H.missingSince(PS, m0);
        if (miss.length) problems.push(name + ' / ' + st + ' / dir ' + v.dir + ': fehlt ' + miss.join(', '));
        if (cc.counts.drawImage > 24) problems.push(name + ' / ' + st + ': ' + cc.counts.drawImage + ' drawImage > 24');
      }
    }
  }
  // Gesichter mit Platzhalter {k}: Frames für alle Kopfklassen (k8, k9, k10)
  for (const [face, def] of Object.entries(PS.R.faces || {})) {
    if (typeof def !== 'string') continue;
    for (const k of ['k8', 'k9', 'k10']) if (!ART.idx.has(def.replace('{k}', k))) problems.push('Gesicht ' + face + ': ' + def.replace('{k}', k) + ' fehlt');
  }
  assert.deepStrictEqual(problems.slice(0, 40), []);
});

test('13 Symbole 14×14 (.gross 28×28), Partikel ≤ 8×8 logisch, Hand-Dinge mit griff, Tiere, Ortsbilder, Kern-Grafik', (t) => {
  const PS = H.load({ packs: 'all' });
  const problems = [], warn = [];
  const corePart = ['p.sparkle.0', 'p.apple', 'p.toy.0', 'p.paint.0', 'p.leaf.0', 'p.letter'];
  const reached = new Set(corePart);
  for (const v of Object.values(PS.R.particles || {})) if (typeof v === 'string') reached.add(v);
  for (const [n, e] of ART.idx) {
    if (n.startsWith('icon.')) {
      const want = n.endsWith('.gross') ? ICON_BIG : ICON;
      if (e.w !== want || e.h !== want) problems.push(n + ': ' + e.w + '×' + e.h + ' statt ' + want + '×' + want + ' (' + e.file + ')');
    }
    if (n.startsWith('p.') && (e.w > P_MAX || e.h > P_MAX)) {
      (reached.has(n) || reached.has(n.replace(/\.\d+$/, '')) ? problems : warn).push(n + ': ' + e.w + '×' + e.h + ' > ' + P_MAX + '×' + P_MAX + ' (' + e.file + ')');
    }
    if (n.startsWith('item.') && !e.griff && !e.anchor) problems.push(n + ': Hand-Ding ohne Slice griff (' + e.file + ')');
  }
  for (const [k, v] of Object.entries(PS.R.particles || {})) {
    if (typeof v === 'string' && !ART.idx.has(v) && !ART.tags.has(v)) problems.push('Partikel ' + k + ': Frame ' + v + ' fehlt');
  }
  for (const [name, it] of Object.entries(PS.R.items || {})) {
    if (it && typeof it.sprite === 'string' && !ART.idx.has(it.sprite)) problems.push('Hand-Ding ' + name + ': Frame ' + it.sprite + ' fehlt');
  }
  const keys = [...ART.idx.keys()];
  for (const [sp, def] of Object.entries(PS.R.species || {})) {
    if (!def || !def.sprite) continue;
    for (const st of ['steh', 'lauf', 'schlaf']) {
      const pre = 'tier.' + sp + '.' + st;
      if (!ART.idx.has(pre) && !ART.tags.has(pre) && !keys.some((n) => n.startsWith(pre + '.'))) problems.push('Tierart ' + sp + ': Frame ' + pre + ' fehlt');
    }
  }
  const H2 = 2 * (PS.MAX_H || 264);
  for (const l of PS.Loc.list()) {
    const L = typeof l === 'string' ? PS.Loc.get(l) : l;
    if (!L || !L.backdropSprite) continue;
    // Name oder Funktion (S, L) → Name: je Jahreszeit (S.day 0/8/16/24) aufgelöst
    const names = new Set();
    if (typeof L.backdropSprite === 'function') {
      const S0 = PS.Sim.newState();
      for (const day of [0, 8, 16, 24]) {
        S0.day = day; S0.seasonOffset = 0;
        try { names.add(L.backdropSprite.call(L, S0, L)); } catch (err) { problems.push('Ort ' + L.id + ': backdropSprite wirft (' + err.message + ')'); }
      }
    } else names.add(L.backdropSprite);
    for (const n of names) {
      const e = typeof n === 'string' ? ART.idx.get(n) : null;
      if (!e) problems.push('Ort ' + L.id + ': ' + n + ' fehlt');
      else if (e.w !== 2 * L.width || e.h !== H2) problems.push('Ort ' + L.id + ' (' + n + '): ' + e.w + '×' + e.h + ' statt ' + 2 * L.width + '×' + H2);
    }
  }
  // Kern-Grafik vollständig (H1-D): Knöpfe, Knopfsymbole, Symbole, Partikel, Himmel; 9-Slices mit center
  const kern = ['ui.knopf', 'ui.knopf.aktiv', 'ui.reiter', 'ui.reiter.aktiv', 'ui.panel', 'ui.kachel', 'ui.blase', 'ui.blase.zipfel',
    'ui.meter', 'ui.meter.rahmen', 'ui.punkt', 'ui.punkt.aktiv', 'ui.ort.haus', 'ui.karte', 'ui.preis.1', 'ui.preis.sack', 'ui.preis.truhe',
    'sky.sonne', 'sky.mond', 'sky.wolke.0', 'sky.stern.0']
    .concat(Object.keys(PS.Art.UI_ICONS).map((k) => 'ui.' + k))
    .concat(['heart', 'note', 'star', 'flower', 'zzz', 'hunger', 'energy', 'fun', 'hygiene'].map((k) => 'icon.' + k), corePart);
  for (const n of kern) if (!ART.idx.has(n)) problems.push('Kern-Frame fehlt: ' + n);
  for (const n of ['ui.panel', 'ui.kachel', 'ui.blase', 'ui.meter.rahmen']) if (ART.idx.has(n) && !ART.idx.get(n).center) problems.push(n + ': 9-Slice ohne center');
  if (warn.length) t.diagnostic('Hinweis: ' + warn.join('; '));
  assert.deepStrictEqual(problems, []);
});

test('14 Harness: drawImage-Protokoll mit Frame-Namen, 2×-Raster; ungenutzte Frames (Hinweis)', (t) => {
  const g = H.game({ packs: [] });
  const { PS } = g;
  if (!PS.Sprites || !PS.Sprites.has('ui.knopf')) { t.diagnostic('ohne PS.Sprites/Kern-Grafik übersprungen'); return; }
  const cc = PS.Debug.countingContext({ log: true, sprites: true });
  PS.Art.begin(cc, H.VIEW);
  PS.Art.uiButton(10, 20, 'sound', false);
  PS.Art.panelBox(0, 40, 60, 30);
  assert.ok(cc.counts.drawImage >= 2 + 9, 'Knopf, Symbol und 9 Teile der Tafel');
  assert.strictEqual(cc.counts.fillRect, 0, 'Oberfläche mit Sprites zeichnet keine Rechtecke');
  assert.strictEqual(cc.log[0], 'I ui.knopf 10 20 16 17 1 ');
  assert.strictEqual(cc.log[1], 'I ui.sound 15 24 7 7 1 ');
  assert.ok(cc.sprites.includes('ui.panel#4'), 'Mitte der 9-Teilung');
  // Maßstab 2 (2×-Raster): Protokoll in Bildpunkten, Halbpixel-Raster
  const c2 = PS.Debug.countingContext({ log: true });
  c2.setTransform(2, 0, 0, 2, -20, 0);
  PS.Sprites.draw(c2, 'icon.heart', 5.3, 17);
  assert.strictEqual(c2.log[0], 'I icon.heart -9 20 14 14 1 ');
  // Ohne spriteNote: Name aus der Zuordnung Seite + Quellrechteck (PS.Debug.nameImage, vom Harness angelegt)
  const f = PS.Sprites.frame('sky.sonne');
  const c3 = PS.Debug.countingContext({ log: true });
  c3.drawImage(f.page, f.ax, f.ay, f.w, f.h, 0, 0, f.w / 2, f.h / 2);
  assert.strictEqual(c3.log[0], 'I sky.sonne 0 0 16 16 1 ');
  // Ungenutzte Frames: nicht über Kern-Präfixe, sprite/spriteStates der Typen oder extraFrames der Packs erreichbar
  const all = H.load({ packs: 'all' });
  const used = [];
  for (const [type, tp] of Object.entries(all.TYPES)) {
    if (typeof tp.sprite === 'string') used.push(tp.sprite);
    else if (tp.sprite) used.push(type);
    for (const st of tp.spriteStates || []) used.push(type + '.' + st);
  }
  for (const id of all.Packs.list ? all.Packs.list() : []) {
    const d = all.Packs.def(typeof id === 'string' ? id : id.id);
    for (const n of (d && d.extraFrames) || []) used.push(n);
  }
  // extraFrames: Name (deckt '<name>.*') oder Präfix mit '*' am Ende (hd-int)
  const free = [...ART.idx.keys()].filter((n) => !/^(ui|sky|icon|p|fig|pose|item|tier|ort)\./.test(n) &&
    !used.some((u) => (u.endsWith('*') ? n.startsWith(u.slice(0, -1)) : n === u || n.startsWith(u + '.'))));
  if (free.length) t.diagnostic('Hinweis: ungenutzte Frames (ohne sprite oder extraFrames): ' + free.slice(0, 30).join(', ') + (free.length > 30 ? ' …' : ''));
});
