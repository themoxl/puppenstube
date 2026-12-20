'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const SP = require('../helpers/speicher');

test('Testfassung auf derselben Domain trennt Familie, Spielstände, Einstellungen und Migration', async () => {
  const map = new Map(), ls = SP.fakeLocalStorage(map);
  const boot = async testspiel => {
    const PS = SP.spiel({ls, testspiel});
    const r = await PS.Main.prepare({titel:true});
    PS.state = r.S;
    return {PS, r};
  };
  const a = await boot(false);
  assert.equal(a.PS.Speicher.DB, 'puppenstube');
  assert.equal(a.r.S.chars.length, 3);
  await a.PS.Spiele.playNew({S:a.r.S});
  assert.equal(a.PS.Spiele.list().length, 1);
  a.PS.Settings.set('kern','beschriftung',true);
  const vorher = new Map(map);
  assert.ok(vorher.has('puppenstube.einstellungen.v1'));
  const b = await boot(true);
  assert.equal(b.PS.Speicher.DB, 'puppenstube-spielwelten');
  assert.equal(b.PS.Spiele.list().length, 0);
  assert.equal(b.PS.Settings.get('kern','beschriftung'), false);
  assert.equal(b.r.S.chars.length, 4);
  await b.PS.Spiele.playNew({S:b.r.S});
  assert.equal(b.PS.Spiele.list().length, 1);
  b.PS.Settings.set('kern','beschriftung',true);
  assert.ok(map.has('puppenstube-spielwelten.einstellungen.v1'));
  for (const [k,v] of vorher) assert.equal(map.get(k),v,k);
  const c = await boot(true), d = await boot(false);
  assert.equal(c.r.S.chars.length, 4);
  assert.equal(d.r.S.chars.length, 3);
  assert.equal(c.r.vorschau, false);
  assert.equal(d.r.vorschau, false);
});
