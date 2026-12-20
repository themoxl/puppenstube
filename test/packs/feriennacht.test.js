'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const N = s => 'freizeitorte:' + s;

function abend(loc) {
  const g = H.game({ packs: ['freizeitorte', 'besuch', 'wohnraum'], seed: 3, strict: true });
  const { PS, S } = g;
  PS.Haushalt.setModus(S, 'lebensgeschichte');
  PS.Life.spawn(S, { stage: 'kind', home: 'zuhause' }, { loc: 'zuhause', level: 0, x: 100 });
  assert.equal(S.chars.length, 4);
  assert.ok(PS.Packs.api('wohnraum').zuweisen(S, S.chars[0], 'doppelbett'));
  PS.UI.showLocation(loc, { instant: true });
  S.clock = PS.Cal.at(S, 18, 30);
  for (const [i, c] of S.chars.entries()) {
    c.loc = loc;
    c.level = 0;
    c.x = loc === N('hotel') ? 240 + 44 * i : 55 + 15 * i;
    c.y = PS.Loc.get(loc).floorY(0);
    for (const n of Object.keys(c.needs)) c.needs[n] = 90;
    c.needs.energy = 36;
  }
  return g;
}

for (const loc of [N('hotel'), N('camping')]) {
  test(loc + ' – Familiennacht bis zum Morgen, auch mit eigenem Bett daheim', () => {
    const g = abend(loc), { PS, S } = g;
    for (const c of S.chars) {
      assert.equal(PS.filter('bleibtUeberNacht', false, { S, c }), true);
      assert.ok(!g.rank(c).some(p => p.id === 'kern:heimweg'));
      assert.equal(PS.filter('ausflugErlaubt', true, { S, c }), false);
    }
    S.clock = PS.Cal.at(S, 22, 0);
    g.run(45);
    const schlafplatz = c => c.use && [N('hotel-bett'), N('hotel-kinderbett'), N('camping-zelt')].includes(c.use.objId);
    for (const c of S.chars) {
      assert.equal(c.loc, loc);
      assert.ok(schlafplatz(c) && c.use.t > 20);
      assert.equal(c.needs.energy, 100);
    }
    const h = g.reload();
    h.run(20);
    assert.ok(h.S.chars.every(c => c.loc === loc && schlafplatz(c)));
    h.run(38);
    assert.equal(h.PS.Cal.time(h.S).h, 7);
    assert.ok(h.S.chars.every(c => c.loc === loc && !(schlafplatz(c) && c.use.t > 20)));
    assert.equal(h.PS.Packs.api('wohnraum').bett(h.S, h.S.chars[0]).id, 'doppelbett');
    h.check();
    // Ein eigener Reisebefehl darf die Übernachtung noch in der Nacht beenden.
    assert.ok(PS.Loc.travelGroup(S, S.chars.map(c => c.id), PS.Loc.home, { fromUser: true }));
    g.run(15);
    assert.ok(S.chars.every(c => c.loc === PS.Loc.home && !PS.filter('bleibtUeberNacht', false, { S, c })));
    g.check();
  });
}

test('Übernachten setzt die Betreuung und andere Filter nicht außer Kraft', () => {
  const { PS, S } = abend(N('hotel'));
  const [a, b, kind] = S.chars;
  const bleibt = c => PS.filter('bleibtUeberNacht', false, { S, c });
  a.loc = b.loc = PS.Loc.home;
  assert.equal(bleibt(kind), false);
  assert.equal(PS.filter('bleibtUeberNacht', true, { S, c: kind }), true);
  a.loc = b.loc = N('camping');
  kind.loc = PS.Loc.home;
  assert.equal(bleibt(a), false);
  kind.loc = N('camping');
  assert.equal(bleibt(kind), true);
  S.clock = PS.Cal.at(S, 10, 0);
  assert.equal(bleibt(kind), false);
  for (const [ort, erlaubt] of [['flughafen', false], ['kino', true], ['markt', true]]) {
    a.loc = N(ort);
    assert.equal(PS.filter('ausflugErlaubt', true, { S, c: a }), erlaubt);
    assert.equal(PS.filter('ausflugErlaubt', false, { S, c: a }), false);
  }
});
