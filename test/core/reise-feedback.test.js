'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/kern');

const world = () => H.game({ extra: ['test/fixtures/testort.js'], seed: 5 });
function meldungen() {
  const gr = [];
  return { gr, opts: { fromUser: true, onDenied: r => gr.push(r) } };
}

test('Reisegrund: fehlender Ort, bereits hier, getragen und ungültiger Weg; keine Reise gestartet', () => {
  const { PS, S } = world();
  const mama = PS.Sim.findChar(S, 'mama');
  const { gr, opts } = meldungen();
  let starts = 0;
  PS.on('travelStart', () => starts++);
  assert.equal(PS.Sim.Cmd.travel(S, mama, 'kein-ort', opts), false);
  assert.equal(PS.Sim.Cmd.travel(S, mama, 'zuhause', opts), false);
  assert.equal(PS.Sim.Cmd.travel(S, mama, 'testort', { ...opts, via: 'kein-portal' }), false);
  const mode = mama.mode;
  mama.mode = 'carried';
  assert.equal(PS.Sim.Cmd.travel(S, mama, 'testort', opts), false);
  mama.mode = mode;
  assert.deepEqual(gr, ['fehlt', 'hier', 'weg', 'getragen']);
  assert.equal(starts, 0);
  assert.ok(PS.Sim.Cmd.travel(S, mama, 'testort', opts));
  assert.equal(gr.length, 4, 'keine Fehlermeldung bei Erfolg');
  assert.equal(starts, 1);
});

test('Reisegrund: volle Orte zählen Reisende und Gruppen zusammen; Reise wird nicht teilweise gestartet', () => {
  const { PS, S } = world();
  const mama = PS.Sim.findChar(S, 'mama'), papa = PS.Sim.findChar(S, 'papa');
  for (let i = 0; i < PS.LIMITS.charsPerLoc - 1; i++) {
    S.chars.push({ ...papa, loc: 'testort', level: 0, id: 'gast' + i });
  }
  const { gr, opts } = meldungen();
  let starts = 0;
  PS.on('travelStart', () => starts++);
  assert.equal(PS.Loc.travelGroup(S, ['mama', 'papa'], 'testort', opts), false);
  assert.equal(starts, 0);
  assert.equal(gr[0], 'voll');
  assert.ok(PS.Sim.Cmd.travel(S, mama, 'testort', opts));
  assert.equal(PS.Loc.count(S, 'testort'), PS.LIMITS.charsPerLoc);
  assert.equal(PS.Sim.Cmd.travel(S, papa, 'testort', opts), false);
  assert.deepEqual(gr, ['voll', 'voll']);
  assert.equal(starts, 1);
  assert.equal(papa.emote.kind, 'wave');
});

test('Reisegrund: Pack-Filter werden genau einmal je geprüfter Figur aufgerufen, auch in der Gruppe', () => {
  const { PS, S } = world();
  const papa = PS.Sim.findChar(S, 'papa');
  const { gr, opts } = meldungen();
  const seen = [];
  PS.Events.addFilter('travelAllowed', (v, e) => { seen.push(e.e.id); return v && e.e.id !== 'papa'; });
  assert.equal(PS.Sim.Cmd.travel(S, papa, 'testort', opts), false);
  assert.deepEqual(seen, ['papa']);
  assert.equal(PS.Loc.travelGroup(S, ['mama', 'papa'], 'testort', opts), false);
  assert.deepEqual(seen, ['papa', 'mama', 'papa']);
  assert.deepEqual(gr, ['gesperrt', 'gesperrt']);
  assert.equal(PS.Loc.count(S, 'testort'), 0);
});

test('Reisegrund: leere Auswahl, am Ziel und unterwegs sind unterscheidbar; manuelles Umlenken bleibt erlaubt', () => {
  const { PS, S } = world();
  const mama = PS.Sim.findChar(S, 'mama');
  const { gr, opts } = meldungen();
  assert.equal(PS.Loc.travelGroup(S, [], 'testort', opts), false);
  assert.equal(PS.Loc.travelGroup(S, ['mama'], 'zuhause', opts), false);
  assert.ok(PS.Sim.Cmd.travel(S, mama, 'testort', opts));
  assert.equal(PS.Loc.travelGroup(S, ['mama'], 'testort:keller', opts), false);
  assert.ok(PS.Sim.Cmd.travel(S, mama, 'testort:keller', opts));
  assert.equal(mama.travel.to, 'testort:keller');
  assert.deepEqual(gr, ['fehlt', 'hier', 'unterwegs']);
});

test('Reisegrund: Aufsicht begrenzt autonome Ausflüge, nicht Befehle im freien Rollenspiel', () => {
  const { PS, S } = world();
  const kind = PS.Sim.findChar(S, 'kind');
  const { gr, opts } = meldungen();
  assert.equal(PS.Sim.Cmd.travel(S, kind, 'testort', { onDenied: opts.onDenied }), false);
  assert.deepEqual(gr, ['aufsicht']);
  assert.ok(PS.Sim.Cmd.travel(S, kind, 'testort', opts));
  assert.deepEqual(gr, ['aufsicht']);
});
