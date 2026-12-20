// Einstellungen (PS.Settings, 02 §4.14/§4.16): Werte je Pack in puppenstube.einstellungen.v1 → packs[packId],
// default aus ui.settings, abgeschaltete Packs, allgemeine Einstellungen (Ton). Spur B.
// Offline-Tests:  npm test   (nur diese Datei: node --test test/core/einstellungen.test.js)
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const H = require('../helpers/kern');

const plain = (v) => JSON.parse(JSON.stringify(v));
const quiet = { log() {}, warn() {}, error() {}, info() {} };

// Pack mit Einstellungen aller Arten; ein zweites ohne canDisable
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-einstellungen-'));
const PROBE = path.join(DIR, '20-regler.js');
fs.writeFileSync(PROBE, `(function (PS) {
  'use strict';
  PS.Packs.register({ id: 'regler', version: 1, coreApi: 1, title: 'Regler', canDisable: true,
    ui: { settings: {
      tempo: { label: 'Älterwerden', type: 'choice', choices: [['aus', 'Aus'], ['langsam', 'Langsam']], default: 'aus' },
      an: { label: 'An', type: 'toggle', default: true },
      menge: { label: 'Menge', type: 'number', min: 0, max: 10, default: 3 },
      name: { label: 'Name', default: 'Bello' },
    } } });
  PS.Packs.register({ id: 'fest', version: 1, coreApi: 1, title: 'Fest', ui: { settings: { x: { label: 'X', default: 1 } } } });
})(globalThis.PS = globalThis.PS || {});
`);
process.on('exit', () => fs.rmSync(DIR, { recursive: true, force: true }));

// Spiel mit Gerätespeicher-Attrappe (eigener vm-Kontext); opts.exclude wie PS.Packs.activate
function withStorage(store, opts) {
  opts = opts || {};
  const ls = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { if (opts.voll) throw new Error('QuotaExceededError'); store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
  };
  const fast = vm.constants && vm.constants.DONT_CONTEXTIFY;
  const ctx = fast ? vm.createContext(fast) : vm.createContext({});
  ctx.console = quiet;
  if (!opts.ohneSpeicher) ctx.localStorage = ls;
  for (const f of H.files().concat([PROBE])) {
    const abs = path.resolve(H.ROOT, f);
    new vm.Script(fs.readFileSync(abs, 'utf8'), { filename: abs }).runInContext(ctx);
  }
  ctx.PS.Packs.activate({ strict: true, exclude: opts.exclude });
  return ctx.PS;
}
const KEY = 'puppenstube.einstellungen.v1';

test('Ohne Gerätespeicher: default aus ui.settings, set/get nur in diesem Lauf, Werte werden geprüft', () => {
  const PS = withStorage(new Map(), { ohneSpeicher: true });
  const S = PS.Settings;
  assert.strictEqual(S.KEY, KEY);
  assert.deepStrictEqual([S.get('regler', 'tempo'), S.get('regler', 'an'), S.get('regler', 'menge'), S.get('regler', 'name')], ['aus', true, 3, 'Bello']);
  assert.strictEqual(S.get('regler', 'gibtsnicht'), undefined);
  assert.strictEqual(S.get('kern', 'gibtsnicht'), undefined);
  assert.ok(S.set('regler', 'tempo', 'langsam'));
  assert.strictEqual(S.get('regler', 'tempo'), 'langsam');
  assert.ok(!S.set('regler', 'tempo', 'schnell'), 'nicht in choices');
  assert.ok(!S.set('regler', 'an', 'ja'), 'toggle braucht true/false');
  assert.ok(!S.set('regler', 'menge', 11) && !S.set('regler', 'menge', NaN) && S.set('regler', 'menge', 10));
  assert.ok(!S.set('regler', 'name', 5), 'ohne type: Typ des default');
  assert.ok(!S.set('regler', 'tempo', undefined) && !S.set('regler', 'x', function () {}));
  assert.ok(!S.set('__proto__', 'x', 1) && !S.set('regler', '__proto__', 1));
  assert.deepStrictEqual(plain(S.all('regler')), { tempo: 'langsam', an: true, menge: 10, name: 'Bello' });
  // Packs ohne ui.settings (z. B. Stub-Tabelle): jeder JSON-Wert
  assert.ok(S.set('probe', 'an', 7));
  assert.strictEqual(S.get('probe', 'an'), 7);
  // Rückgabe ist eine Kopie
  assert.ok(S.set('probe', 'liste', [1, 2]));
  S.get('probe', 'liste').push(3);
  assert.deepStrictEqual(plain(S.get('probe', 'liste')), [1, 2]);
  assert.deepStrictEqual(plain(PS.Save.settings()), { muted: false });
});

test('Gerätespeicher: unter packs[packId] gespeichert, beim nächsten Start wieder da; Ton bleibt erhalten', () => {
  const store = new Map();
  const PS = withStorage(store);
  PS.Save.storeSettings({ muted: true });
  assert.ok(PS.Settings.set('regler', 'tempo', 'langsam'));
  assert.ok(PS.Settings.set('regler', 'an', false));
  assert.deepStrictEqual(JSON.parse(store.get(KEY)), { muted: true, packs: { regler: { tempo: 'langsam', an: false } }, aus: [] });
  // Ton umschalten (UI) überschreibt die Pack-Einstellungen nicht
  PS.Save.storeSettings({ muted: false, packs: 'x', aus: 'y' });
  assert.deepStrictEqual(JSON.parse(store.get(KEY)).packs, { regler: { tempo: 'langsam', an: false } });
  const PS2 = withStorage(store);
  assert.deepStrictEqual([PS2.Settings.get('regler', 'tempo'), PS2.Settings.get('regler', 'an'), PS2.Settings.get('regler', 'menge')], ['langsam', false, 3]);
  assert.deepStrictEqual(plain(PS2.Save.settings()), { muted: false });
  // alter Stand aus v0.1 ({ muted } allein) und kaputte Daten
  store.set(KEY, '{"muted":true}');
  const PS3 = withStorage(store);
  assert.deepStrictEqual(plain(PS3.Save.settings()), { muted: true });
  assert.strictEqual(PS3.Settings.get('regler', 'tempo'), 'aus');
  store.set(KEY, '{kaputt');
  assert.deepStrictEqual(plain(withStorage(store).Save.settings()), { muted: false });
  // ungültiger gespeicherter Wert (z. B. Wahl, die es nicht mehr gibt) → default
  store.set(KEY, JSON.stringify({ muted: false, packs: { regler: { tempo: 'turbo', menge: 99, an: true }, fest: 'quatsch' }, aus: [3, 'regler'] }));
  const PS4 = withStorage(store);
  assert.deepStrictEqual([PS4.Settings.get('regler', 'tempo'), PS4.Settings.get('regler', 'menge'), PS4.Settings.get('regler', 'an')], ['aus', 3, true]);
  assert.strictEqual(PS4.Settings.get('fest', 'x'), 1);
  assert.deepStrictEqual(plain(PS4.Settings.disabled()), ['regler']);
  // voller Speicher: kein Fehler, Wert gilt in diesem Lauf
  const PS5 = withStorage(new Map(), { voll: true });
  assert.ok(PS5.Settings.set('regler', 'tempo', 'langsam'));
  assert.strictEqual(PS5.Settings.get('regler', 'tempo'), 'langsam');
  PS5.Save.storeSettings({ muted: true });
  assert.ok(PS5.Save.settings().muted);
});

test('Inhalte abschalten: nur Packs mit canDisable, gespeichert, beim nächsten Start ausgeschlossen', () => {
  const store = new Map();
  const PS = withStorage(store);
  const S = PS.Settings;
  assert.ok(S.isEnabled('regler') && S.isEnabled('grundhaus'));
  assert.ok(!S.setEnabled('grundhaus', false), 'Kernpack');
  assert.ok(!S.setEnabled('fest', false), 'ohne canDisable');
  assert.ok(!S.setEnabled(42, false));
  assert.ok(S.setEnabled('regler', false));
  assert.ok(S.setEnabled('regler', false), 'zweimal ist egal');
  assert.deepStrictEqual(plain(S.disabled()), ['regler']);
  assert.ok(!S.isEnabled('regler'));
  assert.deepStrictEqual(JSON.parse(store.get(KEY)).aus, ['regler']);
  // nächster Start: boot/main.js gibt disabled() an PS.Packs.activate weiter
  const peek = withStorage(store, { ohneSpeicher: false, exclude: [] });
  const PS2 = withStorage(store, { exclude: peek.Settings.disabled() });
  assert.ok(!PS2.Packs.has('regler') && PS2.Packs.has('fest'));
  assert.ok(PS2.Settings.setEnabled('regler', true));
  assert.deepStrictEqual(plain(PS2.Settings.disabled()), []);
  assert.ok(withStorage(store).Settings.isEnabled('regler'));
  // unbekanntes Pack (nicht im Bau) darf auf der Liste stehen
  assert.ok(PS2.Settings.setEnabled('gibts-nicht', false));
});

test('Einstellungen und Spielstand sind getrennt: Laden und Neues Spiel ändern keine Einstellung', () => {
  const store = new Map();
  const PS = withStorage(store);
  PS.Settings.set('regler', 'tempo', 'langsam');
  PS.U.seed(1);
  const S = PS.Sim.newState();
  PS.Save.store(S);
  PS.Save.load();
  PS.Save.apply(PS.Save.serialize(S));
  assert.strictEqual(PS.Settings.get('regler', 'tempo'), 'langsam');
  assert.ok(!('packs' in JSON.parse(store.get(PS.Save.KEY))) || typeof JSON.parse(store.get(PS.Save.KEY)).packs.regler === 'number',
    'im Spielstand stehen nur Versionen der Packs');
  PS.Settings.reload();
  assert.strictEqual(PS.Settings.get('regler', 'tempo'), 'langsam', 'neu gelesen');
});
