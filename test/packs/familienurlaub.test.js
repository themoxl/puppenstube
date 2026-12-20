// Familienurlaub: konkrete Bedienfolgen im Hotel, im Kino und bei der Tiervermittlung.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const N = (s) => 'freizeitorte:' + s;
const ort = (name) => {
  const g = H.game({ packs: ['freizeitorte', 'haustiere'], strict: true, seed: 3 });
  const { PS, S } = g, loc = N(name), L = PS.Loc.get(loc);
  const ding = (id) => PS.Sim.findObj(S, loc + '-' + id);
  const nutzen = (c, id, index = 0) => {
    const o = ding(id);
    c.loc = loc; c.x = o.x + PS.R.types[o.type].use.slots[index]; c.y = L.floorY(0); c.level = 0;
    assert.ok(PS.Sim.Cmd.use(S, c, o), id);
  };
  const bild = (camX) => {
    const ctx = PS.Debug.countingContext({ sprites: true });
    PS.Render.frame(ctx, S, { ...H.VIEW, loc, camX });
    assert.equal(ctx.counts.nan, 0);
    assert.deepEqual([...PS.Packs.errors()], []);
    return ctx;
  };
  return { g, PS, S, L, loc, ding, nutzen, bild };
};

test('Hotel gibt Zimmerschlüssel aus, öffnet das passende Zimmer und nimmt ihn zurück', () => {
  const { g, S, PS, ding, nutzen, bild } = ort('hotel'), c = S.chars[0];
  const desk = ding('rezeption');
  PS.Sim.Cmd.tapObj(S, desk);
  nutzen(c, 'rezeption');
  g.run(1); bild(0);
  g.run(1.3);
  assert.equal(c.item, N('zimmerschluessel'));
  assert.equal(c.itemData.farbe, 1);
  assert.equal(c.goal.objId, ding('zimmer').id);
  g.run(4);
  assert.equal(c.item, null);
  assert.equal(ding('zimmer').state.phase, 1);
  assert.ok(g.draw(N('hotel-kinderbett')).sprites.includes('ort.' + N('hotel') + '.bett.tuerkis'));
  g.check().roundtrip();
});

test('Schlüssel bei Abreise zurück, anderer Handgegenstand bleibt erhalten', () => {
  const { S, PS, loc } = ort('hotel'), c = S.chars[0];
  for (const id of ['zimmerschluessel', 'popcorntuete']) {
    assert.ok(PS.Sim.give(S, c, N(id)));
    PS.emit('locationLeave', { S, e: c, from: loc, to: 'zuhause' });
    assert.equal(c.item, id === 'popcorntuete' ? N(id) : null);
  }
});

function vierGaeste(PS, S, loc) {
  const gast = PS.Life.spawn(S, { stage: 'kind', home: null }, { loc, x: 25, level: 0 });
  assert.ok(gast);
  return S.chars.slice(0, 3).concat(gast);
}

for (const ziel of ['bett', 'pool', 'fruehstueck', 'sessel']) {
  test('Vier Gäste benutzen gemeinsam ' + ziel, () => {
    const { PS, S, g, loc, nutzen, bild } = ort(ziel === 'sessel' ? 'kino' : 'hotel');
    const gruppe = vierGaeste(PS, S, loc);
    gruppe.forEach((c, i) => {
      c.needs.energy = 30; c.needs.hunger = 30; c.needs.fun = 30;
      nutzen(c, ziel === 'bett' && i >= 2 ? 'kinderbett' : ziel, ziel === 'bett' ? i % 2 : i);
    });
    g.run(1.4);
    assert.ok(gruppe.every((c) => c.mode === 'use'));
    assert.equal(new Set(gruppe.map((c) => c.x)).size, 4);
    if (ziel === 'sessel') assert.ok(gruppe.every((c) => c.dir === -1));
    const bedarf = ziel === 'fruehstueck' ? 'hunger' : ziel === 'bett' ? 'energy' : 'fun';
    assert.ok(gruppe.every((c) => c.needs[bedarf] > 30));
    bild(ziel === 'sessel' ? 0 : ziel === 'bett' ? 166 : 300);
    g.check();
  });
}

test('Popcorntüte mitnehmen und alle drei Filme direkt wählen, ohne den Sessel zu verlassen', () => {
  const { g, S, PS, loc, ding, nutzen, bild } = ort('kino'), c = S.chars[0];
  nutzen(c, 'popcorn');
  g.run(2.4);
  assert.equal(c.item, N('popcorntuete'));
  nutzen(c, 'sessel');
  g.run(1);
  for (const i of [2, 0, 1]) {
    const tap = { S, loc, x: 193 + 54 * i, y: 102, handled: false };
    PS.emit('worldTapped', tap);
    assert.equal(tap.handled, true);
    assert.equal(ding('leinwand').state.phase, i);
    assert.equal(c.use.objId, ding('sessel').id);
    bild(0);
  }
  g.run(18);
  assert.equal(c.item, null);
  g.check();
});

test('Auf dem Weg zur Vermittlung bleibt das angezeigte Tier reserviert, ein Abbruch gibt die Wahl frei', () => {
  const { g, S, PS, loc, ding } = ort('tierheim'), c = S.chars[0];
  c.loc = loc; c.x = 50; c.level = 0; c.y = PS.Loc.get(loc).floorY(0);
  const api = PS.Packs.api('freizeitorte');
  PS.Sim.Cmd.tapObj(S, ding('hund'));
  assert.ok(PS.Sim.Cmd.use(S, c, ding('adoption')));
  g.run(0.5);
  PS.Sim.Cmd.tapObj(S, ding('hase'));
  assert.equal(api.datum(S).tier, 1);
  PS.Sim.Cmd.goto(S, c, 0, 100);
  PS.Sim.Cmd.tapObj(S, ding('hase'));
  assert.equal(api.datum(S).tier, 2);
  assert.equal(api.datum(S).adoptiert.length, 0);
  g.check();
});

test('Tierheim behält bei paralleler Pflege das anfangs ausgewählte Tier und bricht beim Wegnehmen ab', () => {
  const { g, S, PS, ding, nutzen, bild } = ort('tierheim'), [mama, papa] = S.chars;
  nutzen(mama, 'adoption');
  g.run(0.4);
  nutzen(papa, 'hund');
  g.run(1);
  const api = PS.Packs.api('freizeitorte');
  assert.equal(api.datum(S).tier, 1);
  assert.ok(bild(40).sprites.includes('ort.' + N('tierheim') + '.bild.katze'));
  g.run(3.2);
  assert.deepEqual([...api.datum(S).adoptiert], [0]);
  assert.equal(ding('hund').state.phase, 1);
  bild(40);
  nutzen(mama, 'adoption');
  g.run(0.5);
  PS.Sim.Cmd.goto(S, mama, 0, 220);
  g.run(4.5);
  assert.deepEqual([...api.datum(S).adoptiert], [0]);
  g.check();
});
