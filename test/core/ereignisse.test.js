// Ereignisbus und Filter (02 §4.9, Fundament R3): Reihenfolge, Fehler im Handler, Tiefe,
// übernehmbare Ereignisse, Filter neutral, Abos von Packs samt Quarantäne.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const quiet = { log() {}, warn() {}, error: console.error };
const fresh = (strict) => {
  const PS = H.load({ activate: false, console: quiet });
  PS.Packs.setStrict(!!strict);
  return PS;
};

test('emit: synchron in Abo-Reihenfolge, liefert e; off beendet; ohne Abo nichts', () => {
  const PS = fresh();
  const seen = [];
  const a = (e) => seen.push('a' + e.n), b = (e) => seen.push('b' + e.n);
  PS.on('dayStart', a);
  PS.on('dayStart', b);
  const e = { S: {}, n: 1 };
  assert.strictEqual(PS.emit('dayStart', e), e);
  assert.ok(PS.off('dayStart', a));
  assert.ok(!PS.off('dayStart', a));
  PS.emit('dayStart', { n: 2 });
  assert.deepStrictEqual(seen, ['a1', 'b1', 'b2']);
  assert.strictEqual(PS.Events.count('dayStart'), 1);
  assert.ok(PS.emit('nightStart'), 'ohne Nutzdaten und ohne Abo: leeres Objekt');
  assert.throws(() => PS.on('dayStart', 'keine Funktion'), /keine Funktion/);
});

test('An- und Abmelden während einer Zustellung wirkt erst bei der nächsten', () => {
  const PS = fresh();
  const seen = [];
  const late = () => seen.push('spät');
  const second = () => seen.push('zwei');
  PS.on('needLow', () => { seen.push('eins'); PS.off('needLow', second); PS.on('needLow', late); });
  PS.on('needLow', second);
  PS.emit('needLow', {});
  assert.deepStrictEqual(seen, ['eins', 'zwei']);
  seen.length = 0;
  PS.emit('needLow', {});
  assert.deepStrictEqual(seen, ['eins', 'spät']);
});

test('Fehler im Handler: andere laufen weiter, Fehler gemeldet; strikt: sofort geworfen', () => {
  const PS = fresh(false);
  const seen = [];
  PS.on('objectTapped', () => { throw new Error('kaputt'); });
  PS.on('objectTapped', () => seen.push('weiter'));
  PS.emit('objectTapped', {});
  assert.deepStrictEqual(seen, ['weiter']);
  assert.ok(PS.Packs.errors().some((e) => e.where === 'on.objectTapped' && /kaputt/.test(e.msg)));

  const S = fresh(true);
  S.on('objectTapped', () => { throw new Error('kaputt'); });
  assert.throws(() => S.emit('objectTapped', {}), /\[kern\] on\.objectTapped: kaputt/);
});

test('Senden im Handler bis 4 Ebenen tief, tiefer verworfen und gemeldet (strikt: geworfen)', () => {
  const PS = fresh(false);
  let deepest = 0;
  PS.on('a:tiefe', (e) => { deepest = Math.max(deepest, e.n); PS.emit('a:tiefe', { n: e.n + 1 }); });
  PS.emit('a:tiefe', { n: 1 });
  assert.strictEqual(deepest, PS.Events.MAX_DEPTH);
  assert.ok(PS.Packs.errors().some((e) => /zu tief verschachtelt/.test(e.msg)));

  const S = fresh(true);
  S.on('a:tiefe', (e) => S.emit('a:tiefe', { n: e.n + 1 }));
  assert.throws(() => S.emit('a:tiefe', { n: 1 }), /zu tief verschachtelt/);
});

test('Übernehmbare Ereignisse: handled startet false, spätere Handler sehen die Übernahme', () => {
  const PS = fresh();
  const sawHandled = [];
  PS.on('charDropped', (e) => { sawHandled.push(e.handled); e.handled = true; });
  PS.on('charDropped', (e) => sawHandled.push(e.handled));
  const e = PS.emit('charDropped', { S: {}, c: {} });
  assert.deepStrictEqual(sawHandled, [false, true]);
  assert.strictEqual(e.handled, true);
  assert.strictEqual(PS.emit('petDropped', { S: {} }).handled, false, 'ohne Abo: niemand übernimmt');
  assert.strictEqual(PS.emit('objectTapped', { S: {} }).handled, undefined, 'nur charDropped und petDropped');
});

test('Filter: ohne Abo unverändert (auch dasselbe Objekt), sonst der Reihe nach', () => {
  const PS = fresh();
  const obj = { x: 1 };
  assert.strictEqual(PS.filter('useRate', obj, {}), obj);
  assert.strictEqual(PS.filter('walkSpeed', 30, {}), 30);
  PS.Events.addFilter('walkSpeed', (v) => v * 2);
  PS.Events.addFilter('walkSpeed', (v, e) => v + e.plus);
  assert.strictEqual(PS.filter('walkSpeed', 30, { plus: 1 }), 61);
  assert.strictEqual(PS.Events.count('walkSpeed', 'filter'), 2);
});

test('Filter mit Fehler, undefined oder NaN: Wert bleibt, Fehler gemeldet', () => {
  const PS = fresh(false);
  PS.Events.addFilter('needDecay', () => { throw new Error('autsch'); });
  PS.Events.addFilter('needDecay', () => undefined);
  PS.Events.addFilter('needDecay', () => NaN);
  PS.Events.addFilter('needDecay', (v) => v + 1);
  assert.strictEqual(PS.filter('needDecay', 1, {}), 2);
  const msgs = PS.Packs.errors().map((e) => e.msg).join(' | ');
  assert.match(msgs, /autsch/);
  assert.match(msgs, /liefert undefined/);
  assert.match(msgs, /liefert NaN/);
});

test('Ereignis- und Filternamen: Kernliste oder <packId>:<name>', () => {
  const PS = fresh();
  for (const n of ['dayStart', 'charDropped', 'uiModeLeave', 'wetter:regen', 'planschbecken:regenbogen']) assert.ok(PS.Events.isEvent(n), n);
  for (const n of ['daystart', 'regen', ':x', 'Wetter:regen']) assert.ok(!PS.Events.isEvent(n), n);
  assert.ok(PS.Events.isFilter('itemValue'));
  assert.ok(!PS.Events.isFilter('gibtsnicht'));
});

test('Abos und Filter aus einem Pack: angemeldet beim Aktivieren, Fehler zählen, Quarantäne schaltet sie ab', () => {
  const PS = fresh(false);
  let calls = 0;
  PS.Packs.register({
    id: 'wackel', version: 1, coreApi: 1,
    on: { dayStart() { calls++; throw new Error('wackelt'); } },
    filters: { walkSpeed(v) { return v + 5; } },
  });
  PS.Packs.activate();
  assert.ok(PS.Packs.has('wackel'));
  assert.strictEqual(PS.filter('walkSpeed', 30, {}), 35);
  for (let i = 0; i < 5; i++) PS.emit('dayStart', { S: {} });
  assert.strictEqual(calls, 3, 'nach 3 Fehlern in Quarantäne, danach nicht mehr aufgerufen');
  assert.ok(PS.Packs.blocked('wackel'));
  assert.strictEqual(PS.filter('walkSpeed', 30, {}), 30, 'Filter des Packs ist aus');
  assert.ok(PS.Packs.errors().some((e) => e.id === 'wackel' && e.where === 'quarantine'));
  assert.strictEqual(PS.Events.removeOwner('wackel'), 2);
});
