// Pack-Registry (02 §4.1, Fundament R3): Registrieren, Ordner-Packs, requires-Kaskade, Zyklus,
// Topo-Ordnung, Validierung, Grenzen, Quarantäne, strikter Modus.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const quiet = { log() {}, warn() {}, error: console.error };
const plain = (x) => JSON.parse(JSON.stringify(x));     // Werte aus dem vm-Kontext für deepStrictEqual
const fresh = () => H.load({ activate: false, console: quiet });
const pack = (id, more) => Object.assign({ id, version: 1, coreApi: 1 }, more || {});
const draw = function () {};
const typ = (more) => Object.assign({ w: 10, h: 8, draw }, more || {});
const icon = { rows: ['.......', '..x....', '.xxx...', '..x....', '.......', '.......', '.......'], pal: { x: '#ff0000' } };
const errOf = (PS, id) => PS.Packs.errors().filter((e) => e.id === id).map((e) => e.msg).join(' | ');
const info = (PS, id) => PS.Packs.list().find((p) => p.id === id);

test('Kernpacks kern, grundhaus, katze sind registriert und aktiv', () => {
  const g = H.game();
  const ids = g.PS.Packs.list().map((p) => p.id);
  assert.deepStrictEqual(plain(ids.slice(0, 3)), ['kern', 'grundhaus', 'katze']);
  for (const id of ['kern', 'grundhaus', 'katze']) assert.ok(g.PS.Packs.has(id) && info(g.PS, id).core, id);
  assert.deepStrictEqual(plain(Object.keys(g.PS.R.needs)), ['hunger', 'energy', 'fun', 'hygiene']);
  assert.strictEqual(g.PS.Packs.errors().length, 0);
});

test('register: ungültige oder doppelte id wird abgelehnt, das erste Pack bleibt', () => {
  const PS = fresh();
  assert.ok(!PS.Packs.register(pack('Gross')));
  assert.ok(!PS.Packs.register(pack('x')));
  assert.ok(PS.Packs.register(pack('doppelt', { title: 'Erstes' })));
  assert.ok(!PS.Packs.register(pack('doppelt', { title: 'Zweites' })));
  assert.match(errOf(PS, 'doppelt'), /doppelte id/);
  PS.Packs.activate();
  assert.ok(PS.Packs.has('doppelt'));
  assert.strictEqual(PS.Packs.def('doppelt').title, 'Erstes');
  assert.ok(!PS.Packs.register(pack('spaet')), 'nach activate');
  assert.match(errOf(PS, 'spaet'), /zu spät/);
});

test('addTo: Ordner-Pack zusammenführen; doppelter Name im selben Pack ist ein Fehler; Hooks laufen beide', () => {
  const PS = fresh();
  const calls = [];
  PS.Packs.register(pack('ordner', { types: { 'ordner:a': typ() }, tick() { calls.push(1); }, requires: ['grundhaus'] }));
  assert.ok(PS.Packs.addTo('ordner', { types: { 'ordner:b': typ() }, tick() { calls.push(2); }, requires: ['katze'] }));
  assert.ok(!PS.Packs.addTo('gibtsnicht', { types: {} }));
  PS.Packs.register(pack('ordner2', { types: { 'ordner2:a': typ() } }));
  assert.ok(!PS.Packs.addTo('ordner2', { types: { 'ordner2:a': typ() } }));
  PS.Packs.activate();
  assert.deepStrictEqual(plain(Object.keys(PS.Packs.def('ordner').types)), ['ordner:a', 'ordner:b']);
  assert.deepStrictEqual(plain(PS.Packs.def('ordner').requires), ['grundhaus', 'katze']);
  assert.ok(PS.R.types['ordner:b']);
  PS.Packs.run('tick', {}, 0.1, 0.1);
  assert.deepStrictEqual(calls, [1, 2]);
  assert.ok(!PS.Packs.has('ordner2'));
  assert.match(errOf(PS, 'ordner2'), /doppelt im Pack ordner2/);
});

test('extraFrames (plan/04 §9.2 Punkt 14): Liste von Frame-Namen, Ordner-Packs fügen an, Unsinn ist ein Fehler', () => {
  const PS = fresh();
  PS.Packs.register(pack('rahmen', { types: { 'rahmen:a': typ() }, extraFrames: ['rahmen:szene', 'sticker.rahmen:x'] }));
  assert.ok(PS.Packs.addTo('rahmen', { extraFrames: ['rahmen:szene', 'p.rahmen:funke'] }));
  PS.Packs.register(pack('falsch', { types: { 'falsch:a': typ() }, extraFrames: 'falsch:szene' }));
  PS.Packs.register(pack('leer', { types: { 'leer:a': typ() }, extraFrames: [''] }));
  PS.Packs.activate({ console: quiet });
  assert.deepStrictEqual(plain(PS.Packs.def('rahmen').extraFrames), ['rahmen:szene', 'sticker.rahmen:x', 'p.rahmen:funke']);
  assert.ok(PS.Packs.has('rahmen'));
  for (const id of ['falsch', 'leer']) {
    assert.ok(!PS.Packs.has(id), id);
    assert.match(errOf(PS, id), /extraFrames muss eine Liste/);
  }
});

test('requires-Kaskade: fehlt eins, ist das Pack aus und alle, die es brauchen; optional schadet nicht', () => {
  const PS = fresh();
  PS.Packs.register(pack('alpha', { requires: ['fehlt'] }));
  PS.Packs.register(pack('beta', { requires: ['alpha'] }));
  PS.Packs.register(pack('gamma', { requires: ['beta', 'grundhaus'] }));
  PS.Packs.register(pack('delta', { optional: ['alpha'] }));
  PS.Packs.activate();
  for (const id of ['alpha', 'beta', 'gamma']) assert.ok(!PS.Packs.has(id), id);
  assert.match(info(PS, 'alpha').error, /requires: fehlt fehlt/);
  assert.match(info(PS, 'beta').error, /requires: alpha ist aus/);
  assert.match(info(PS, 'gamma').error, /requires: beta ist aus/);
  assert.ok(PS.Packs.has('delta'));
});

test('Zyklus über requires: alle im Kreis und ihre Abhängigen aus; Kreis nur über optional wird aufgelöst', () => {
  const PS = fresh();
  PS.Packs.register(pack('ei', { requires: ['huhn'] }));
  PS.Packs.register(pack('huhn', { requires: ['ei'] }));
  PS.Packs.register(pack('omelett', { requires: ['ei'] }));
  PS.Packs.register(pack('tag', { optional: ['nacht'] }));
  PS.Packs.register(pack('nacht', { optional: ['tag'] }));
  PS.Packs.register(pack('frei'));
  PS.Packs.activate();
  assert.match(info(PS, 'ei').error, /Zyklus über requires: (ei → huhn → ei|huhn → ei → huhn)/);
  assert.match(info(PS, 'huhn').error, /Zyklus/);
  assert.match(info(PS, 'omelett').error, /requires: ei ist aus/);
  assert.deepStrictEqual(plain(PS.Packs.active().slice(3)), ['frei', 'tag', 'nacht']);
});

test('Topo-Ordnung: Abhängigkeiten (requires und vorhandene optional) zuerst, sonst Ladereihenfolge', () => {
  const PS = fresh();
  const seen = [];
  const reg = (id, more) => PS.Packs.register(pack(id, Object.assign({ newGame() { seen.push(id); } }, more)));
  reg('zz', { requires: ['yy'] });
  reg('yy');
  reg('xx', { optional: ['zz', 'gibtsnicht'] });
  reg('ww', { optional: ['vv'] });
  reg('vv');
  PS.Packs.activate();
  assert.deepStrictEqual(plain(PS.Packs.active()), ['kern', 'grundhaus', 'katze', 'yy', 'zz', 'xx', 'vv', 'ww']);
  PS.Packs.run('newGame', {});
  assert.deepStrictEqual(seen, ['yy', 'zz', 'xx', 'vv', 'ww']);
});

test('Namen: <packId>:<name>, global eindeutig; ein fehlerhaftes Pack wird ganz abgelehnt', () => {
  const PS = fresh();
  PS.Packs.register(pack('eins', { types: { 'eins:tisch': typ() }, poses: { 'eins:hops': {} } }));
  PS.Packs.register(pack('zwei', { types: { 'eins:tisch': typ(), 'zwei:stuhl': typ() } }));
  PS.Packs.register(pack('drei', { types: { tisch: typ() } }));
  PS.Packs.register(pack('vier', { types: { 'vier:ok': typ() }, poses: { 'vier:kaputt': 5 } }));
  PS.Packs.register(pack('fuenf', { requires: ['vier'] }));
  PS.Packs.register(pack('spielplatz', { locations: [{ id: 'spielplatz', width: 420, levels: [{ floorY: 190, walk: [6, 414] }] }] }));
  PS.Packs.activate();
  assert.ok(PS.Packs.has('eins'));
  assert.match(errOf(PS, 'zwei'), /eins:tisch gibt es schon \(Pack eins\)/);
  assert.ok(!PS.R.types['zwei:stuhl'], 'nie halb übernommen');
  assert.match(errOf(PS, 'drei'), /tisch muss drei:<name> heißen/);
  assert.match(errOf(PS, 'vier'), /poses\.vier:kaputt muss ein Objekt sein/);
  assert.ok(!PS.R.types['vier:ok']);
  assert.match(info(PS, 'fuenf').error, /requires: vier ist aus/);
  assert.ok(PS.Packs.has('spielplatz'), 'ein Ort darf genau wie sein Pack heißen');
  assert.strictEqual(PS.Packs.owner('types', 'eins:tisch'), 'eins');
});

test('Validierung: Pflichtfelder und Feldformen (KW9, KW10, Zustände, Icons, Ereignisse, Filter)', () => {
  const PS = fresh();
  const cases = {
    ohnedraw: [{ types: { 'ohnedraw:x': { w: 4, h: 4 } } }, /draw fehlt/],
    preis: [{ types: { 'preis:x': typ({ catalog: { price: -1 } }) } }, /catalog\.price ganze Zahl/],
    koennen: [{ types: { 'koennen:x': typ({ skill: 'Sport' }) } }, /skill aus \[a-z\]\+/],
    wert: [{ items: { 'wert:x': { draw, wert: 1.5 } } }, /wert ganze Zahl/],
    ring: [{ actions: { 'ring:x': { plan: draw, run: draw, ring: { on: 'char' } } } }, /ring braucht icon/],
    band: [{ actions: { 'band:x': { plan: draw, run: draw, band: 'eilig' } } }, /band ist notfall/],
    zustand: [{ conditions: { 'zustand:x': { icon: 'zustand:i', dauerMax: 481 } } }, /dauerMax 1…480/],
    bild: [{ icons: { 'bild:x': { rows: ['xx'], pal: {} } } }, /rows 7×7/],
    ereignis: [{ on: { daystart() {} } }, /unbekanntes Ereignis/],
    filter: [{ filters: { tempo(v) { return v; } } }, /unbekannter Filter/],
    feld: [{ typen: {} }, /unbekanntes Feld typen/],
    version: [{ version: 0 }, /version muss/],
    api: [{ coreApi: 99 }, /braucht Kern-API 99/],
    ohnefn: [{ on: { dayStart: null }, filters: { walkSpeed: 3 } }, /on.dayStart muss eine Funktion sein; filters.walkSpeed muss eine Funktion sein/],
  };
  for (const id of Object.keys(cases)) PS.Packs.register(pack(id, cases[id][0]));
  PS.Packs.register(pack('gut', {
    types: { 'gut:x': typ({ catalog: { price: 3 }, skill: 'sport', tags: ['ding'], use: { slots: [2], pose: 'sit' } }) },
    items: { 'gut:x': { draw, wert: 2 } }, icons: { 'gut:i': icon },
    actions: { 'gut:a': { plan: draw, run: draw, band: 'routine', ring: { icon: 'gut:i', on: 'char', minHerzen: 1 } } },
    conditions: { 'gut:c': { icon: 'gut:i', dauerMax: 480 } },
    on: { dayStart() {}, 'wetter:regen'() {} }, filters: { itemValue(v) { return v; } },
  }));
  PS.Packs.activate();
  for (const id of Object.keys(cases)) {
    assert.ok(!PS.Packs.has(id), id + ' sollte abgelehnt sein');
    assert.match(errOf(PS, id), cases[id][1], id);
  }
  assert.ok(PS.Packs.has('gut'), errOf(PS, 'gut'));
});

test('Grenzen: 6 Bedürfnisse, PS.LIMITS.locs Orte, HUD-Mitte 60 px, Knöpfe nur auf vergebenen Plätzen', () => {
  const PS = fresh();
  const need = { decay: 0.1 };
  PS.Packs.register(pack('blase', { needs: { 'blase:a': need, 'blase:b': need } }));
  PS.Packs.register(pack('mehr', { needs: { 'mehr:c': need } }));
  const ort = (id) => ({ id, width: 300, levels: [{ floorY: 190, walk: [6, 290] }] });
  const N = PS.LIMITS.locs;   // Kernpflege: 24 (Entscheidung 2); der Test folgt der Grenze
  for (let i = 1; i <= N + 1; i++) PS.Packs.register(pack('ort' + i, { locations: [ort('ort' + i)] }));
  const hud = (id, w) => ({ ui: { hud: [{ id, w, draw }] } });
  PS.Packs.register(pack('uhr', hud('uhr:anzeige', 32)));
  PS.Packs.register(pack('geld', hud('geld:muenzen', 28)));
  PS.Packs.register(pack('extra', hud('extra:breit', 4)));
  const knopf = (id, slot) => ({ ui: { buttons: [{ id, slot, icon: 'x', press: draw }] } });
  PS.Packs.register(pack('album', knopf('album:kamera', 'oben-rechts')));
  PS.Packs.register(pack('einrichten', knopf('einrichten:kiste', 'oben-rechts')));
  PS.Packs.register(pack('fremd', knopf('fremd:knopf', 'unten-links')));
  PS.Packs.activate();
  assert.ok(PS.Packs.has('blase'));
  assert.match(errOf(PS, 'mehr'), /mehr als 6 Bedürfnisse/);
  assert.ok(PS.Packs.has('ort' + N));
  assert.match(errOf(PS, 'ort' + (N + 1)), new RegExp('mehr als ' + N + ' Orte'));
  assert.ok(PS.Packs.has('uhr') && PS.Packs.has('geld'));
  assert.match(errOf(PS, 'extra'), /zusammen 64 px, erlaubt 60/);
  assert.ok(PS.Packs.has('album'));
  assert.match(errOf(PS, 'einrichten'), /Platz oben-rechts ist vergeben an album/);
  assert.match(errOf(PS, 'fremd'), /vergeben an einrichten, familien-editor/);
});

test('only und exclude: abgewählte Packs sind aus, aber kein Fehler; Kernpacks bleiben immer', () => {
  const PS = fresh();
  PS.Packs.register(pack('aa'));
  PS.Packs.register(pack('bb', { requires: ['aa'] }));
  PS.Packs.register(pack('cc'));
  PS.Packs.activate({ only: ['bb'], exclude: ['grundhaus'] });
  assert.deepStrictEqual(plain(PS.Packs.active()), ['kern', 'grundhaus', 'katze', 'aa', 'bb']);
  assert.strictEqual(info(PS, 'cc').error, 'nicht gewählt');
  assert.strictEqual(PS.Packs.errors().length, 0);
  assert.deepStrictEqual(PS.Packs.activate().length, 6, 'zweites activate tut nichts');
});

test('Strikter Modus: activate wirft mit allen Fehlern', () => {
  const PS = fresh();
  PS.Packs.register(pack('kaputt', { types: { 'kaputt:x': {} } }));
  assert.throws(() => PS.Packs.activate({ strict: true }), /Pack-Fehler:[\s\S]*kaputt activate: types\.kaputt:x/);
});

test('call und Quarantäne: nach 3 Fehlern aus (api, Hooks), Kernpacks nie; strikt wirft sofort', () => {
  const PS = fresh();
  let n = 0;
  PS.Packs.register(pack('wackel', { api: { hallo: () => 'hallo' }, tick() { n++; throw new Error('wackelt'); } }));
  PS.Packs.activate();
  assert.strictEqual(PS.Packs.api('wackel').hallo(), 'hallo');
  assert.strictEqual(PS.Packs.api('kern'), null, 'ohne api: null');
  for (let i = 0; i < 5; i++) PS.Packs.run('tick', {}, 0.1, 0.1);
  assert.strictEqual(n, 3);
  assert.ok(PS.Packs.blocked('wackel') && info(PS, 'wackel').quarantined);
  assert.strictEqual(PS.Packs.api('wackel'), null);
  assert.strictEqual(PS.Packs.call('wackel', () => 1), undefined);
  for (let i = 0; i < 4; i++) PS.Packs.call('kern', () => { throw new Error('kern'); });
  assert.ok(!PS.Packs.blocked('kern'));
  assert.strictEqual(PS.Packs.call('kern', function (a, b) { return this.id + a + b; }, 1, 2), 'kern12');

  const S = fresh();
  S.Packs.register(pack('wackel', { tick() { throw new Error('wackelt'); } }));
  S.Packs.activate({ strict: true });
  assert.throws(() => S.Packs.run('tick', {}), /\[wackel\] tick: wackelt/);
});

test('tune ändert vorhandene Zahlen im selben Objekt; Unbekanntes wird gemeldet', () => {
  const PS = fresh();
  const TUNE = { rate: 3 };
  PS.Packs.register(pack('abc', { tune: TUNE }));
  PS.Packs.activate();
  assert.ok(PS.Packs.tune('abc', { rate: 5 }));
  assert.strictEqual(TUNE.rate, 5);
  assert.ok(!PS.Packs.tune('abc', { gibtsnicht: 1 }));
  assert.ok(!PS.Packs.tune('abc', { rate: 'viel' }));
  assert.ok(!PS.Packs.tune('niemand', { rate: 1 }));
});

test('PS.TYPES ist PS.R.types: Pack-Typen lassen sich zeichnen', () => {
  const PS = fresh();
  PS.Packs.register(pack('probe', { types: { 'probe:kiste': typ({ draw(x, y, w, h) { PS.Art.box(x, y, w, h, '#ff0000'); } }) } }));
  PS.Packs.activate({ strict: true });
  assert.strictEqual(PS.TYPES['probe:kiste'], PS.R.types['probe:kiste']);
  assert.ok(PS.TYPES.fridge, 'Grundhaus-Möbel sind über PS.TYPES erreichbar');
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, { camX: 0, viewW: 504, H: 216, extra: 0 });
  PS.Art.drawObject({ time: 0 }, { id: 'k', type: 'probe:kiste', level: 0, x: 10, state: { wiggle: 0 } }, false);
  assert.strictEqual(cc.counts.fillRect, 2);
});

test('Harness zeichnet Pack-Typen mit ihren state-Startwerten und o.ext (Vertragstest 6)', () => {
  const g = H.game();
  g.PS.TYPES['probe:becken'] = typ({ state: { wasser: 1 }, draw(x, y, w, h, s, S, o) { g.PS.Art.R(x, y + s.wasser + (o.ext.n || 0), w, 1, '#000000'); } });
  const r = g.draw('probe:becken');
  assert.strictEqual(r.nan, 0);
  assert.strictEqual(r.fillRect, 1);
});
