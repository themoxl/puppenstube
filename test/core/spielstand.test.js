// Spielstand v2 (02 §4.14): speichern, laden, Migration v1 → v2, Waisen, Packs weg und wieder da. Spur B.
// Offline-Tests:  npm test   (nur diese Datei: node --test test/core/spielstand.test.js)
//
// Abnahme Spur B (02 §5.2): save-v1.json lädt mit gleichen Positionen und Werten; hin und zurück identisch,
// auch für den künstlichen v2-Stand (home, cond, itemData, away, pets, weekOffset, gameTime, orphans); mit Pack
// speichern → ohne laden → mit laden: Daten wieder da; Unsinnswerte begrenzt; added für neue Packs; Sicherung
// vor der Migration. Ein Probe-Pack (unten) entsteht zur Laufzeit in einem Temp-Ordner (Harness: extra).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const H = require('../helpers/kern');

const FIX = path.join(H.ROOT, 'test', 'fixtures');
const fixture = (name) => JSON.parse(fs.readFileSync(path.join(FIX, name), 'utf8'));
const plain = (v) => JSON.parse(JSON.stringify(v));
const canonSave = (d) => { const c = Object.assign({}, d); delete c.gespeichert; return H.canon(c); };
const save = (g) => plain(g.PS.Save.serialize(g.S));
const quiet = { log() {}, warn() {}, error() {}, info() {} };
// JSON-rein: nur endliche Zahlen, Text, Wahrheitswerte, null, Listen und Objekte (kein undefined)
function pure(v, where) {
  if (v === null || typeof v === 'string' || typeof v === 'boolean') return;
  if (typeof v === 'number') { assert.ok(Number.isFinite(v), where); return; }
  assert.ok(v && typeof v === 'object', where + ' ist ' + typeof v);
  for (const k of Object.keys(v)) pure(v[k], where + '.' + k);
}

// ---------------------------------------------------------------------------
// Probe-Pack: Typ mit eigenem state und resetOnLoad, Bedürfnis, Hand-Ding, Zustand, Tierart, Platzierungen,
// sanitize mit Protokoll (PS.__probe), added/loaded und Ereignisse.
const PROBE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ps-spielstand-')), '20-probe.js');
fs.writeFileSync(PROBE, `(function (PS) {
  'use strict';
  const log = (PS.__probe = { sanitize: [], events: [], immer: false });
  const draw = function () {};
  PS.Packs.register({
    id: 'probe', version: 3, coreApi: 1, title: 'Probe', canDisable: true,
    types: { 'probe:kiste': { w: 12, h: 10, movable: true, draw, persist: ['on', 'v', 'menge'], state: { menge: 3 },
      resetOnLoad: { on: false } } },
    placements: [
      { id: 'probe:kiste1', type: 'probe:kiste', loc: 'zuhause', level: 1, x: 168, ifFree: true },   // Treppenabsatz oben ist frei
      { id: 'probe:weg', type: 'probe:kiste', loc: 'probe:nirgends', level: 0, x: 4 },
    ],
    needs: { 'probe:durst': { icon: 'hunger', decay: 0.1, low: 30, min: 5, weight: 1, order: 50 } },
    items: { 'probe:ball': { draw } },
    conditions: { 'probe:schniefig': { icon: 'hunger', dauerMax: 300 } },
    species: { 'probe:hase': { w: 10, h: 8, draw } },
    save: { sanitize(data, v, S) {
      log.sanitize.push([data === undefined ? 'neu' : 'daten', v]);
      if (log.immer || (data && data.kaputt)) throw new Error('kaputt');
      if (data && data.riesig) return { x: 'x'.repeat(30000) };
      return { zaehler: data && typeof data.zaehler === 'number' ? data.zaehler : 0 };
    } },
    added(S) { log.events.push('added'); },
    loaded(S) { log.events.push('loaded'); },
    on: {
      packAdded(e) { log.events.push('packAdded:' + e.id); },
      stateLoaded(e) { log.events.push('stateLoaded:' + e.from + ':' + e.added.join(',')); },
      beforeSave(e) { log.events.push('beforeSave'); },
    },
  });
})(globalThis.PS = globalThis.PS || {});
`);
process.on('exit', () => fs.rmSync(path.dirname(PROBE), { recursive: true, force: true }));

// Spiel mit Gerätespeicher (Attrappe): eigener vm-Kontext, Dateien nach der Erkennungsregel + extra
function withStorage(init, extra) {
  const store = new Map(Object.entries(init || {}));
  const ls = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
  };
  const fast = vm.constants && vm.constants.DONT_CONTEXTIFY;
  const ctx = fast ? vm.createContext(fast) : vm.createContext({});
  ctx.console = quiet;
  ctx.localStorage = ls;
  for (const f of H.files().concat(extra || [])) {
    const abs = path.resolve(H.ROOT, f);
    new vm.Script(fs.readFileSync(abs, 'utf8'), { filename: abs }).runInContext(ctx);
  }
  ctx.PS.Packs.activate({ strict: true });
  ctx.PS.U.seed(1);
  return { PS: ctx.PS, store };
}

// ---------------------------------------------------------------------------
test('Format v2: alle Abschnitte aus 02 §4.14, JSON-rein, Felder mit Vorgabewerten', () => {
  const g = H.game({ seed: 2 }).run(30);
  const raw = g.PS.Save.serialize(g.S);
  pure(raw, 'Spielstand');
  const d = plain(raw);
  assert.deepStrictEqual(Object.keys(d).sort(), ['api', 'away', 'chars', 'env', 'ext', 'gespeichert', 'kiste', 'objects', 'orphans',
    'packs', 'pets', 'rel', 'spiel', 'v', 'view', 'zeit']);
  assert.strictEqual(d.spiel, 'puppenstube');
  assert.ok(Array.isArray(d.kiste), 'Spielzeugkiste (plan/07 §1.1)');
  assert.strictEqual(d.v, 2);
  assert.strictEqual(d.api, g.PS.API);
  assert.deepStrictEqual(d.packs, { kern: 1, grundhaus: 1, katze: 1 });
  assert.deepStrictEqual(Object.keys(d.zeit).sort(), ['clock', 'day', 'gameTime', 'seasonOffset', 'time', 'weekOffset']);
  assert.strictEqual(d.zeit.clock, g.S.clock);
  assert.deepStrictEqual(d.env, { weather: 'klar', intensity: 0, temp: 18 });
  assert.deepStrictEqual(d.view, { loc: 'zuhause' });
  const mama = d.chars.find((c) => c.id === 'mama');
  for (const k of ['id', 'name', 'stage', 'look', 'voice', 'fam', 'home', 'loc', 'level', 'x', 'needs', 'item', 'itemData', 'cond', 'ext']) {
    assert.ok(k in mama, 'Figur ohne ' + k);
  }
  assert.deepStrictEqual([mama.stage, mama.home, mama.loc, mama.item, mama.itemData], ['erwachsen', 'zuhause', 'zuhause', null, null]);
  assert.strictEqual(d.chars.find((c) => c.id === 'kind').stage, 'kind');
  assert.deepStrictEqual(Object.keys(d.pets[0]).sort(), ['ext', 'home', 'id', 'level', 'loc', 'look', 'species', 'x']);
  assert.deepStrictEqual([d.pets[0].id, d.pets[0].species], ['katze', 'katze']);
  const herd = d.objects.find((o) => o.id === 'herd');
  assert.deepStrictEqual(Object.keys(herd).sort(), ['ext', 'id', 'level', 'loc', 'state', 'type', 'x']);
  assert.deepStrictEqual(Object.keys(herd.state).sort(), ['on', 'v'], 'Standard persist [on, v]');
  assert.deepStrictEqual(d.orphans, { objects: [], pets: [], chars: [], needs: {} });
  assert.ok(!('speed' in d.zeit), 'Tempo wird nicht gespeichert');
});

test('Spielstand hin und zurück: gleiche Werte, kaputte Werte werden abgefangen', () => {
  const g = H.game({ seed: 4 }).run(60);
  const data = save(g);
  const S2 = g.PS.Save.apply(data);
  for (const c of g.S.chars) {
    const c2 = g.PS.Sim.findChar(S2, c.id);
    assert.strictEqual(c2.level, c.mode === 'held' ? c2.level : c.level);
    assert.ok(Math.abs(c2.x - c.x) <= 1 || c.mode === 'held');
  }
  data.chars[0].x = 'quatsch';
  data.chars[0].level = 7;
  data.chars[0].needs.hunger = -50;
  data.objects[0].x = 1e9;
  const S3 = g.PS.Save.apply(data);
  const c0 = S3.chars[0];
  assert.ok(Number.isFinite(c0.x));
  assert.strictEqual(c0.level, 0);
  assert.strictEqual(c0.needs.hunger, 5);
  assert.ok(S3.objects[0].x <= g.PS.WORLD_W);
  assert.throws(() => g.PS.Save.importText('{"foo":1}'), /kein Puppenstube-Spielstand/);
  assert.throws(() => g.PS.Save.importText('{"spiel":"puppenstube","v":"neu"}'), /Fassung/);
});

test('Hin und zurück identisch nach Simulation und Fuzz (Startwerte 1–3)', () => {
  for (const seed of [1, 2, 3]) {
    const g = H.game({ seed }).run(120);
    g.fuzz(60, { checkEvery: 5 });
    g.roundtrip();
    // auch mitten im Tragen: Figur und Möbel in der Hand
    const S = g.S, P = g.PS;
    P.Sim.Cmd.pickUp(S, P.Sim.findChar(S, 'papa'));
    P.Sim.Cmd.hold(S, P.Sim.findChar(S, 'papa'), 470, 60);
    const bett = P.Sim.findObj(S, 'kinderbett');
    P.Sim.Cmd.pickObj(S, bett);
    P.Sim.Cmd.holdObj(S, bett, 30, 20);
    g.roundtrip();
  }
});

test('Neue Figur nach dem Laden: look nur aus dem Datensatz, nichts von der Vorlage (kein Bart vom Papa)', () => {
  const g = H.game({ packs: [] });
  const { PS, S } = g;
  S.chars[0].look.beard = true;
  const c = PS.Life.spawn(S, { stage: 'kind' }, { loc: 'zuhause', level: 0, x: 200 });
  assert.ok(c);
  assert.ok(!('beard' in c.look));
  g.roundtrip();
});

test('Spielstand-Fixture v1 (5 Minuten aus v0.1) lädt mit gleichen Positionen und Werten', () => {
  const data = fixture('save-v1.json');
  const g = H.game({ seed: 1, save: data });
  const S = g.S, P = g.PS;
  assert.strictEqual(S.clock, data.clock);
  assert.strictEqual(S.chars.length, data.chars.length);
  for (const sc of data.chars) {
    const c = P.Sim.findChar(S, sc.id);
    assert.deepStrictEqual({ level: c.level, x: c.x, outfit: c.look.outfit }, { level: sc.level, x: sc.x, outfit: sc.look.outfit }, sc.id);
    for (const n of P.NEEDS) assert.strictEqual(c.needs[n], sc.needs[n], `${sc.id}.${n}`);
  }
  const cat = P.Pets.find(S, 'katze');
  assert.deepStrictEqual({ level: cat.level, x: cat.x }, data.cat);
  assert.strictEqual(S.objects.length, data.objects.length);
  for (const so of data.objects) {
    const o = P.Sim.findObj(S, so.id);
    assert.deepStrictEqual({ level: o.level, x: o.x, v: o.state.v || 0 }, { level: so.level, x: so.x, v: so.v }, so.id);
    if (o.type !== 'stove' && o.type !== 'tub') assert.strictEqual(!!o.state.on, so.on, so.id);   // Herd und Wanne gehen beim Laden aus
  }
  g.check();
  g.run(30).check();
  // danach als v2 gespeichert: hin und zurück identisch
  g.roundtrip();
  assert.strictEqual(save(g).v, 2);
});

test('migrate1to2: v1 → Form v2 (Startfamilie, Katze als pets[0], Objekte über ihre IDs)', () => {
  const v1 = fixture('save-v1.json');
  const PS = H.load();
  const d = PS.Save.migrate1to2(v1);
  assert.strictEqual(d.v, 2);
  assert.deepStrictEqual(plain(d.packs), { kern: 1, grundhaus: 1, katze: 1 });
  assert.deepStrictEqual(plain(d.zeit), { clock: v1.clock });
  assert.deepStrictEqual(plain(d.chars[0]), { id: 'mama', loc: 'zuhause', level: v1.chars[0].level, x: v1.chars[0].x,
    look: { outfit: v1.chars[0].look.outfit }, needs: v1.chars[0].needs });
  assert.deepStrictEqual(plain(d.pets), [{ id: 'katze', species: 'katze', loc: 'zuhause', level: v1.cat.level, x: v1.cat.x }]);
  const o = v1.objects[2];
  assert.deepStrictEqual(plain(d.objects[2]), { id: o.id, loc: 'zuhause', level: o.level, x: o.x, state: { on: o.on, v: o.v } });
  // Ereignis beim Laden: from = 1
  const seen = [];
  PS.on('stateLoaded', (e) => seen.push([e.from, e.added.length]));
  PS.Save.apply(v1);
  assert.deepStrictEqual(seen, [[1, 0]]);
});

test('Sicherung vor der Migration (einmal), kaputter Stand wird gesichert statt überschrieben', () => {
  const raw = fs.readFileSync(path.join(FIX, 'save-v1.json'), 'utf8');
  const { PS, store } = withStorage({ 'puppenstube.spielstand.v1': raw });
  const K = PS.Save.KEY, B = PS.Save.BACKUP;
  assert.strictEqual(B.v1, 'puppenstube.spielstand.v1.vor-v2');
  const S = PS.Save.load();
  assert.ok(S && S.chars.length === 3);
  assert.strictEqual(store.get(B.v1), raw, 'Rohstand gesichert');
  assert.ok(PS.Save.store(S));
  assert.strictEqual(JSON.parse(store.get(K)).v, 2, 'jetzt v2');
  store.set(K, raw.replace('"x": 152', '"x": 153'));     // ein anderer v1-Stand: Sicherung bleibt die erste
  assert.ok(PS.Save.load());
  assert.strictEqual(store.get(B.v1), raw);
  assert.ok(PS.Save.store(S) && PS.Save.load(), 'v2 lädt');
  // kaputt: nicht überschreiben lassen, sondern sichern
  store.set(K, '{"spiel":"puppenstube","v":2,');
  assert.strictEqual(PS.Save.load(), null);
  assert.strictEqual(store.get(B.broken), '{"spiel":"puppenstube","v":2,');
  store.set(K, '{"spiel":"etwas anderes"}');
  assert.strictEqual(PS.Save.load(), null);
  assert.strictEqual(store.get(B.broken), '{"spiel":"etwas anderes"}');
  // Import: der bisherige Stand wird vorher gesichert
  PS.Save.store(S);
  const before = store.get(K);
  const S2 = PS.Save.importText(raw);
  assert.strictEqual(S2.chars.length, 3);
  assert.strictEqual(store.get(B.import), before);
  PS.Save.clear();
  assert.strictEqual(PS.Save.load(), null);
});

test('Fixture save-v2-spur-b.json (v2, 5 Minuten) lädt mit gleichen Positionen und Werten', () => {
  const data = fixture('save-v2-spur-b.json');
  const g = H.game({ seed: 9, save: data });
  const S = g.S, P = g.PS;
  assert.strictEqual(S.clock, data.zeit.clock);
  assert.strictEqual(S.chars.length, data.chars.length);
  for (const sc of data.chars) {
    const c = P.Sim.findChar(S, sc.id);
    // alter Stand ohne look.geschlecht: Mama und Papa bekommen es beim Laden (plan/08 §1)
    const look = Object.assign({}, sc.look, { mama: { geschlecht: 'w' }, papa: { geschlecht: 'm' } }[sc.id]);
    if (look.beard === true) look.beard = 'voll';          // alter Bart (true) lädt als Stil 'voll' (Bart-Stile)
    assert.deepStrictEqual({ level: c.level, x: c.x, look: plain(c.look), home: c.home, loc: c.loc },
      { level: sc.level, x: sc.x, look, home: sc.home, loc: sc.loc }, sc.id);
    for (const n of Object.keys(sc.needs)) assert.strictEqual(c.needs[n], sc.needs[n], `${sc.id}.${n}`);
  }
  for (const sp of data.pets) {
    const p = P.Pets.find(S, sp.id);
    assert.deepStrictEqual({ level: p.level, x: p.x }, { level: sp.level, x: sp.x }, sp.id);
  }
  assert.strictEqual(S.objects.length, data.objects.length);
  for (const so of data.objects) {
    const o = P.Sim.findObj(S, so.id);
    assert.deepStrictEqual({ type: o.type, level: o.level, x: o.x, v: o.state.v }, { type: so.type, level: so.level, x: so.x, v: so.state.v }, so.id);
  }
  g.check();
  const a = save(g), b = save(H.game({ seed: 9, save: a }));
  assert.strictEqual(canonSave(a), canonSave(b), 'hin und zurück identisch');
});

test('Künstlicher v2-Stand (home, cond, itemData, away, pets, weekOffset, gameTime, orphans): hin und zurück identisch, nichts geht verloren', () => {
  const fix = fixture('save-v2-kuenstlich.json');
  const g = H.game({ seed: 5, save: fix });
  g.check();
  const S = g.S, P = g.PS;
  const a = save(g), b = save(H.game({ seed: 6, save: a }));
  assert.strictEqual(canonSave(a), canonSave(b), 'hin und zurück identisch');
  // diese Abschnitte bleiben Wort für Wort (unbekannte Werte bleiben im Datensatz); einzige Ergänzung: der alte Stand
  // hat kein look.geschlecht, Mama und Papa bekommen es beim Laden (plan/08 §1, geschlecht.test.js)
  assert.deepStrictEqual(a.chars.map((r) => r.look.geschlecht), fix.chars.map((r) => ({ mama: 'w', papa: 'm' })[r.id]));
  for (const r of a.chars) delete r.look.geschlecht;
  // zweite Ergänzung (Bart-Stile): ein alter Bart (true) lädt und speichert als 'voll' (die Ablage bleibt wörtlich, beim
  // Zurückholen wird er zum Stil)
  for (const r of fix.chars) if (r.look && r.look.beard === true) r.look.beard = 'voll';
  for (const k of ['zeit', 'env', 'view', 'chars', 'away', 'rel', 'ext']) assert.strictEqual(H.canon(a[k]), H.canon(fix[k]), k);
  for (const id of Object.keys(fix.packs)) assert.strictEqual(a.packs[id], fix.packs[id], 'Version ' + id);
  // nichts geht verloren: jedes Objekt und Tier steht in der Liste oder bei den Waisen
  const ids = (list) => list.map((e) => e.id).sort();
  assert.deepStrictEqual(ids(a.objects.concat(a.orphans.objects)), ids(fix.objects.concat(fix.orphans.objects)));
  assert.deepStrictEqual(ids(a.pets.concat(a.orphans.pets)), ids(fix.pets.concat(fix.orphans.pets)));
  assert.deepStrictEqual(a.orphans.needs, fix.orphans.needs);
  const rec = (list, id) => list.concat(a.orphans.objects, a.orphans.pets).find((e) => e.id === id);
  assert.deepStrictEqual(rec(a.objects, 'herd'), fix.objects.find((o) => o.id === 'herd'), 'ersetztes Objekt mit base');
  assert.deepStrictEqual(rec(a.objects, 'planschbecken:becken'), fix.objects.find((o) => o.id === 'planschbecken:becken'));
  assert.deepStrictEqual(rec(a.pets, 'hund1'), fix.pets.find((o) => o.id === 'hund1'));
  // zur Laufzeit wirkt Unbekanntes nicht
  assert.deepStrictEqual([S.day, S.gameTime, S.weekOffset, S.seasonOffset], [17, 8000.1, 3, 5]);
  assert.deepStrictEqual(plain(S.env), { weather: 'regen', intensity: 0.6, temp: 12 });
  const c = (id) => P.Sim.findChar(S, id);
  if (!P.R.items['kochen:kuchen']) assert.deepStrictEqual([c('mama').item, c('mama').itemData], [null, null]);
  if (!P.R.conditions['schnupfen:schniefig']) assert.deepStrictEqual(plain(c('mama').cond), {});
  if (!P.Loc.get('spielplatz')) {
    const e = P.Loc.get('zuhause').entry;
    assert.deepStrictEqual([c('kind').loc, c('kind').level, c('kind').x], ['zuhause', e.level, e.x], 'am entry von zuhause');
  }
  if (!P.Loc.get('nachbarn:haus')) assert.strictEqual(c('oma').home, null, 'Zuhause fehlt: Gast');
  assert.strictEqual(c('c7').home, null);
  assert.strictEqual(c('c7').name, 'Lotta');
  assert.strictEqual(P.Life.stage(c('c7')), 'kind');
  assert.strictEqual(P.Life.stage(c('oma')), 'senior');
  assert.ok(c('oma').look.outfit < P.OUTFITS.length, 'Kleid eines fehlenden Packs wirkt nicht');
  assert.strictEqual(P.Sim.findObj(S, 'herd').type, P.R.types['kochen:herd'] ? 'kochen:herd' : 'stove');
  assert.deepStrictEqual(plain(S.away), fix.away);
  assert.deepStrictEqual(plain(P.Life.away(S).map((e) => e.rec.id)), ['c8', 'opa']);
  g.run(60).check();
});

test('Mit Pack speichern → ohne laden → mit laden: Daten, Objekte und Waisen sind wieder da', () => {
  const g1 = H.game({ seed: 5, extra: [PROBE] });
  g1.run(20);
  const S = g1.S, P = g1.PS;
  assert.ok(P.Packs.has('probe'));
  S.ext = S.ext || {};
  S.ext.probe = { zaehler: 7 };
  const mama = P.Sim.findChar(S, 'mama');
  mama.needs['probe:durst'] = 42;
  mama.item = 'probe:ball';
  mama.itemData = { farbe: 'rot' };
  mama.cond = { 'probe:schniefig': { bis: 100, punkte: 1 } };
  mama.ext = { probe: { mag: 'baelle' } };
  P.Sim.findObj(S, 'sofa').ext = { probe: { kissen: 2 } };
  P.Pets.find(S, 'katze').ext = { probe: { futter: 1 } };
  // die Platzierung des Packs steht schon (Treppenabsatz oben, ifFree); ans Ende der Liste wie ein neues Objekt
  const vorher = P.Sim.findObj(S, 'probe:kiste1');
  if (vorher) S.objects.splice(S.objects.indexOf(vorher), 1);
  S.objects.push({ id: 'probe:kiste1', type: 'probe:kiste', loc: 'zuhause', level: 1, x: 168,
    state: { on: false, t: 0, open: 0, wiggle: 0, v: 0.5, menge: 9 }, ext: { probe: { farbe: 'blau' } } });
  g1.check();
  const a = save(g1);
  assert.deepStrictEqual(a.objects[a.objects.length - 1].state, { on: false, v: 0.5, menge: 9 }, 'persist des Typs');
  const aN = save(g1.reload());      // einmal geladen (Herd und Wanne aus): Vergleichsstand

  // ohne das Pack
  const g2 = g1.reload({ exclude: ['probe'] });
  const S2 = g2.S, P2 = g2.PS;
  assert.ok(!P2.Packs.has('probe'));
  g2.check();
  assert.deepStrictEqual(plain(S2.ext.probe), { zaehler: 7 }, 'Daten unbekannter Packs unangetastet');
  assert.strictEqual(S2.orphans.packs.probe, 3, 'Version bleibt bekannt');
  assert.ok(!P2.Sim.findObj(S2, 'probe:kiste1'));
  assert.deepStrictEqual(plain(S2.orphans.objects.map((o) => o.id)), ['probe:kiste1']);
  const m2 = P2.Sim.findChar(S2, 'mama');
  assert.ok(!('probe:durst' in m2.needs));
  // jede Figur hat das Pack-Bedürfnis (PS.R.needs, Spur A3); alle Werte warten bei den Waisen
  assert.deepStrictEqual(plain(S2.orphans.needs).mama, { 'probe:durst': 42 });
  assert.deepStrictEqual(plain(Object.keys(S2.orphans.needs).sort()), plain(S2.chars.map((c) => c.id).sort()));
  assert.deepStrictEqual([m2.item, m2.itemData, plain(m2.cond)], [null, null, {}]);
  assert.deepStrictEqual(plain(m2.ext), { probe: { mag: 'baelle' } });
  assert.deepStrictEqual(plain(P2.Sim.findObj(S2, 'sofa').ext), { probe: { kissen: 2 } });
  const b = save(g2);
  assert.strictEqual(b.packs.probe, 3);
  assert.deepStrictEqual(b.chars.find((c) => c.id === 'mama').item, 'probe:ball', 'Hand-Ding bleibt im Datensatz');
  g1.reload({ exclude: ['probe'] }).run(30).check();      // ohne das Pack spielbar

  // wieder mit dem Pack: alles wie vorher, added läuft nicht noch einmal
  const g3 = g2.reload();
  const S3 = g3.S, P3 = g3.PS;
  assert.ok(P3.Packs.has('probe'));
  assert.deepStrictEqual(plain(P3.__probe.sanitize), [['daten', 3]], 'sanitize mit gespeicherter Version');
  assert.ok(!P3.__probe.events.includes('added'));
  const m3 = P3.Sim.findChar(S3, 'mama');
  assert.strictEqual(m3.needs['probe:durst'], 42);
  assert.deepStrictEqual([m3.item, plain(m3.itemData), plain(m3.cond)], ['probe:ball', { farbe: 'rot' }, { 'probe:schniefig': { bis: 100, punkte: 1 } }]);
  const kiste = P3.Sim.findObj(S3, 'probe:kiste1');
  assert.deepStrictEqual([kiste.type, kiste.level, kiste.x, kiste.state.menge, kiste.state.v], ['probe:kiste', 1, 168, 9, 0.5]);
  assert.deepStrictEqual(plain(S3.orphans.objects), []);
  assert.deepStrictEqual(plain(S3.orphans.needs), {});
  assert.strictEqual(canonSave(save(g3)), canonSave(aN), 'Spielstand wieder gleich');
  g3.check();
});

test('Neues Pack in einem alten Stand: Platzierungen, dann added, packAdded, loaded, stateLoaded; sanitize initialisiert', () => {
  const ohne = save(H.game({ seed: 3 }).run(10));
  const PS = H.load({ extra: [PROBE] });
  const placed = [];
  PS.World.addObject = (S, spec) => {
    placed.push(spec.id);
    const o = { id: spec.id, type: spec.type, loc: spec.loc, level: spec.level, x: spec.x, state: { on: false, t: 0, open: 0, wiggle: 0, v: 0, menge: 3 }, ext: {} };
    S.objects.push(o);
    PS.__probe.events.push('objekt');
    return o;
  };
  PS.U.seed(3);
  const S = PS.Save.apply(ohne);
  assert.deepStrictEqual(placed, ['probe:kiste1'], 'unbekannter Ort wird still übersprungen');
  assert.deepStrictEqual(plain(PS.__probe.events), ['objekt', 'added', 'packAdded:probe', 'loaded', 'stateLoaded:2:probe']);
  assert.deepStrictEqual(plain(PS.__probe.sanitize), [['neu', 0]]);
  assert.deepStrictEqual(plain(S.ext.probe), { zaehler: 0 });
  // ein Stand, in dem das Pack schon war: kein added
  PS.__probe.events.length = 0;
  PS.Save.apply(plain(PS.Save.serialize(S)));
  assert.deepStrictEqual(plain(PS.__probe.events), ['beforeSave', 'loaded', 'stateLoaded:2:']);
  // ifFree: belegter Platz → kein Objekt
  PS.World.isFree = () => false;
  placed.length = 0;
  PS.Save.apply(ohne);
  assert.deepStrictEqual(placed, []);
});

test('sanitize: Unsinn → Neubeginn mit (undefined, 0); zu groß → Neubeginn; scheitert auch das, ist es ein Pack-Fehler', () => {
  const base = save(H.game({ seed: 2, extra: [PROBE] }));
  base.ext.probe = { kaputt: true };
  const g = H.game({ seed: 2, extra: [PROBE], save: base, console: quiet });
  assert.deepStrictEqual(plain(g.S.ext.probe), { zaehler: 0 });
  assert.deepStrictEqual(plain(g.PS.__probe.sanitize), [['daten', 3], ['neu', 0]]);
  base.ext.probe = { riesig: true };
  const g2 = H.game({ seed: 2, extra: [PROBE], save: base, console: quiet });
  assert.deepStrictEqual(plain(g2.S.ext.probe), { zaehler: 0 });
  // auch der Neubeginn wirft: strikt → Fehler; sonst bleiben die Rohdaten und der Fehler zählt
  base.ext.probe = { zaehler: 5 };
  const strict = H.load({ extra: [PROBE], console: quiet });
  strict.__probe.immer = true;
  assert.throws(() => strict.Save.apply(base), /\[probe\] save\.sanitize/);
  const lax = H.load({ extra: [PROBE], console: quiet, strict: false });
  lax.__probe.immer = true;
  const S = lax.Save.apply(base);
  assert.deepStrictEqual(plain(S.ext.probe), { zaehler: 5 });
  assert.ok(lax.Packs.errors().some((e) => e.id === 'probe' && e.where === 'save.sanitize'));
  // Neues Spiel: initExt legt S.ext über sanitize(undefined, 0) an
  const fresh = H.load({ extra: [PROBE] });
  const S2 = fresh.Sim.newState();      // ein neues Spiel ruft PS.Save.initExt selbst auf (Spur A5)
  assert.deepStrictEqual(plain(S2.ext), { probe: { zaehler: 0 } });
  assert.deepStrictEqual(plain(fresh.__probe.sanitize), [['neu', 0]]);
});

test('resetOnLoad: Typ-Feld wirkt beim Laden; Herd und Wanne gehen aus', () => {
  const g = H.game({ seed: 1, extra: [PROBE] });
  const P = g.PS, S = g.S;
  S.objects.push({ id: 'probe:k2', type: 'probe:kiste', loc: 'zuhause', level: 0, x: 400, state: { on: true, menge: 1 }, ext: {} });
  for (const id of ['herd', 'badewanne', 'fernseher']) P.Sim.findObj(S, id).state.on = true;
  const d = save(g);
  const S2 = P.Save.apply(d);
  assert.deepStrictEqual(['probe:k2', 'herd', 'badewanne', 'fernseher'].map((id) => P.Sim.findObj(S2, id).state.on), [false, false, false, true]);
  // auch ein Stand von anderswo (v1, Datei) mit eingeschaltetem Herd
  for (const o of d.objects) if (o.id === 'herd' || o.id === 'probe:k2') o.state.on = true;
  const S3 = P.Save.apply(d);
  assert.deepStrictEqual(['probe:k2', 'herd'].map((id) => P.Sim.findObj(S3, id).state.on), [false, false]);
  assert.deepStrictEqual(d.objects.filter((o) => o.id === 'herd').map((o) => o.state.on), [true], 'eigene Daten bleiben unberührt');
});

test('Unsinnswerte werden begrenzt, nichts Brauchbares geht verloren, kein Prototyp-Unfug', () => {
  const g = H.game({ seed: 6 });
  const d = save(g);
  d.zeit = { clock: 7, day: -5, time: 'x', gameTime: null, seasonOffset: 99, weekOffset: 3.7 };
  d.env = { weather: 'gewitter', intensity: 5, temp: 1e9 };
  d.view = { loc: 42 };
  const m = d.chars[0];
  Object.assign(m, { x: 'quatsch', level: 7, stage: 'drache', cond: 'krank', item: 42, fam: { partner: 5, parents: 'x' }, born: 1e12 });
  Object.assign(m.needs, { hunger: -50, fun: 1e9, energy: 'voll' });
  m.look.outfit = -3;
  m.voice.pitch = 1e6;
  for (let i = 0; i < 30; i++) d.chars.push(Object.assign(plain(d.chars[2]), { id: 'g' + i, x: 100 + i, home: null }));   // Gäste
  d.chars.push({ id: '__proto__' }, null, 'x', { id: 'mama', x: 3 }, { id: 7 });
  d.objects[0].x = 1e9;
  d.objects.push({ id: 'bla', type: 'gibtsnicht', x: 5 }, { id: 'sofa', type: 'sofa', x: 1 }, { id: 'b2', type: 'plant', loc: 'mond', level: 0, x: 5 },
    { id: 'p3', type: 'plant', level: 9, x: -50, state: { on: 'ja', v: 7, t: 'x' } });
  d.pets[0].level = 3;
  d.pets[0].x = -100;
  d.away = [{ rec: { id: 'mama' } }, { rec: { id: 'c9' }, reason: 5, since: -3 }, 'quatsch', { rec: null }];
  for (let i = 0; i < 30; i++) d.away.push({ rec: { id: 'w' + i, home: null }, reason: 'heimweg', since: 1 });   // Gäste auf dem Heimweg
  d.rel = { 'a|b': 500, kaputt: 3, 'a|b|c': 1, 'mama|papa': { f: -20, kind: 'paar' } };
  d.ext = { fremd: { x: 'y'.repeat(30000) }, ok: { n: 1 } };
  d.orphans = { objects: 'x', pets: [1, 2], chars: null, needs: { mama: 'x', papa: { 'fremd:durst': 12 } } };
  const text = JSON.stringify(d).replace('"spiel":', '"__proto__":{"vergiftet":1},"spiel":');
  const g2 = H.game({ seed: 6, save: JSON.parse(text) });
  const S = g2.S, P = g2.PS;
  g2.check();
  const proto = Object.getPrototypeOf(P.R);       // Object.prototype des Spiel-Kontexts
  assert.strictEqual(proto.vergiftet, undefined);
  assert.strictEqual(Object.getPrototypeOf(S), proto);
  assert.strictEqual(S.vergiftet, undefined);
  assert.ok(S.clock >= 0 && S.clock < 1);
  assert.deepStrictEqual([S.day, S.gameTime, S.seasonOffset, S.weekOffset, S._viewLoc], [0, 0, 31, 4, 'zuhause']);
  assert.ok(Number.isFinite(S.time));
  assert.deepStrictEqual(plain(S.env), { weather: 'klar', intensity: 1, temp: 45 });
  const mama = P.Sim.findChar(S, 'mama');
  assert.deepStrictEqual([mama.level, mama.needs.hunger, mama.needs.fun, P.Life.stage(mama), mama.item], [0, 5, 100, 'erwachsen', null]);
  assert.ok(Number.isFinite(mama.x) && Number.isFinite(mama.needs.energy));
  assert.ok(mama.look.outfit >= 0 && mama.look.outfit < P.OUTFITS.length);
  assert.strictEqual(mama.voice.pitch, 1000);
  assert.deepStrictEqual(plain(mama.fam), { partner: null, parents: [] });
  assert.deepStrictEqual(plain(mama.cond), {});
  assert.strictEqual(mama.born, S.day, 'Geburtstag nie in der Zukunft');
  assert.strictEqual(S.chars.length, 3 + P.LIMITS.charsPerLoc, 'höchstens 8 Gäste je Ort (die Familie zählt daheim nicht, hd-8)');
  assert.strictEqual(S.orphans.chars.filter((c) => /^g\d+$/.test(c.id)).length, 30 - P.LIMITS.charsPerLoc, 'der Rest wartet als Waise');
  assert.ok(S.orphans.chars.some((c) => c.id === 'w29'), 'zu volle Ablage: Waise statt weg');
  assert.ok(S.objects.every((o) => o.x >= 0 && o.x <= P.WORLD_W - P.TYPES[o.type].w));
  assert.deepStrictEqual(plain(S.orphans.objects.map((o) => o.id)).sort(), ['b2', 'bla']);
  assert.strictEqual(S.objects.filter((o) => o.id === 'sofa').length, 1, 'doppelte id fällt weg');
  const p3 = P.Sim.findObj(S, 'p3');
  assert.deepStrictEqual([p3.level, p3.state.on, p3.state.v], [0, true, 1]);
  const cat = P.Pets.find(S, 'katze');
  assert.deepStrictEqual([cat.level, cat.x], [0, P.Loc.get().levels[0].walk[0]]);
  assert.strictEqual(S.away.length, P.LIMITS.away);
  assert.ok(!S.away.some((e) => e.rec.id === 'mama'), 'wer da ist, steht nicht in der Ablage');
  assert.deepStrictEqual([S.away[0].reason, S.away[0].since], ['ausflug', 0]);
  assert.deepStrictEqual(plain(S.rel), { 'a|b': 100, 'mama|papa': { f: 0, kind: 'paar' } });
  assert.deepStrictEqual(plain(S.ext), { ok: { n: 1 } });
  assert.deepStrictEqual(plain(S.orphans.needs), { papa: { 'fremd:durst': 12 } });
  g2.run(30).check();
  const a = save(g2), b = save(H.game({ seed: 6, save: a }));
  assert.strictEqual(canonSave(a), canonSave(b), 'danach hin und zurück identisch');
  // ganz unbrauchbar → neues Spiel
  for (const bad of [null, 5, 'x', [], { spiel: 'puppenstube' }, { spiel: 'puppenstube', v: 0 }, { spiel: 'anders', v: 2 }]) {
    const S0 = P.Save.apply(bad);
    assert.strictEqual(S0.chars.length, 3);
  }
});

test('charRecord/restoreChar (für die Ablage): gleicher Datensatz, Unbekanntes bleibt, ohne Ereignisse', () => {
  const g = H.game({ seed: 8 });
  const P = g.PS, S = g.S;
  const events = [];
  P.on('charSpawned', () => events.push('charSpawned'));
  const rec = Object.assign(plain(P.Save.charRecord(S, P.Sim.findChar(S, 'kind'))), {
    id: 'c5', name: 'Mo', item: 'gibts:nicht', itemData: { n: 1 }, cond: { 'gibts:auch-nicht': { bis: 5, punkte: 0 } }, loc: 'mond', level: 0, x: 77,
  });
  rec.needs['fremd:durst'] = 33;
  const c = P.Save.restoreChar(S, rec);
  assert.ok(c && c.id === 'c5' && !S.chars.includes(c));
  assert.deepStrictEqual([c.item, c.loc, c.name, P.Life.stage(c)], [null, 'zuhause', 'Mo', 'kind']);
  assert.deepStrictEqual(events, []);
  S.chars.push(c);
  assert.deepStrictEqual(plain(P.Save.charRecord(S, c)), plain(Object.assign({}, rec, { needs: Object.assign({}, rec.needs, { 'fremd:durst': undefined }) })),
    'Datensatz wie vorher (Bedürfnis-Waise steht in orphans.needs)');
  assert.deepStrictEqual(plain(S.orphans.needs.c5), { 'fremd:durst': 33 });
  g.check();
  g.run(20).check();
  assert.strictEqual(P.Save.restoreChar(S, { id: 5 }), null);
});

test('Waisen haben einen Deckel: mehr, als ein Spiel je haben kann, ist Unsinn', () => {
  const g = H.game({ seed: 1 });
  const d = save(g);
  const n = d.objects.length;
  const viel = g.PS.LIMITS.locs * g.PS.LIMITS.objectsPerLoc + 300;   // mehr als der Deckel
  for (let i = 0; i < viel; i++) d.objects.push({ id: 'fremd' + i, type: 'fremd:ding', x: 1 });
  const S = g.PS.Save.apply(d);
  assert.strictEqual(S.objects.length, n);
  assert.strictEqual(S.orphans.objects.length, g.PS.LIMITS.locs * g.PS.LIMITS.objectsPerLoc);
});
