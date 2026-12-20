'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const N = s => 'freizeitorte:' + s;

function spiel(pack = 'freizeitorte') {
  const g = H.game({ packs: [pack], strict: true, seed: 11 });
  const { PS, S } = g;
  const ding = id => PS.Sim.findObj(S, id);
  const nutze = (c, o, i = 0) => {
    c.loc = o.loc; c.level = 0; c.y = PS.Loc.of(o).floorY(0);
    c.x = o.x + PS.R.types[o.type].use.slots[i];
    assert.ok(PS.Sim.Cmd.use(S, c, o), o.id);
  };
  return { g, PS, S, ding, nutze };
}

for (const name of ['zelt', 'picknick']) test('Camping mit vier Personen am ' + name, () => {
  const { g, PS, S, ding, nutze } = spiel(), o = ding(N('camping-' + name));
  const gast = PS.Life.spawn(S, { stage: 'kind', home: null }, { loc: o.loc, x: 25, level: 0 });
  const gruppe = S.chars.slice(0, 3).concat(gast);
  const bedarf = name === 'zelt' ? 'energy' : 'hunger';
  gruppe.forEach((c, i) => { c.needs[bedarf] = 30; nutze(c, o, i); });
  g.run(1.5);
  assert.ok(gruppe.every(c => c.mode === 'use' && c.needs[bedarf] > 30));
  assert.equal(new Set(gruppe.map(c => c.x)).size, 4);
  assert.equal(o.state.phase, 1);
  if (name === 'picknick') {
    // Ein hungriges Kind isst über die Mindestdauer hinaus, bis es satt ist.
    for (let i = 0; i < 20 && PS.Sim.occupied(o); i++) g.run(0.5);
    assert.ok(!PS.Sim.occupied(o));
    assert.equal(o.state.phase, 0);
  }
  g.check().roundtrip();
});

test('Korb deckt die Decke, das Teleskop zeigt Sterne und das Feuer lässt sich löschen', () => {
  const { g, PS, S, ding } = spiel();
  const tippe = id => PS.Sim.Cmd.tapObj(S, ding(N('camping-' + id)));
  tippe('picknickkorb');
  assert.equal(ding(N('camping-picknick')).state.phase, 1);
  tippe('sterne');
  assert.ok(ding(N('camping-sterne')).state._himmel > S.time);
  const feuer = ding(N('camping-lagerfeuer'));
  tippe('lagerfeuer');
  assert.equal(feuer.state.phase, 1);
  assert.match(PS.R.types[feuer.type].sprite(feuer, S), /feuer\.[123]$/);
  tippe('lagerfeuer');
  assert.equal(feuer.state.phase, 0);
  g.check().roundtrip();
});

test('Die getöpferte Vase zu Hause abstellen und mit Marktblumen füllen, auch nach dem Laden', () => {
  const { g, PS, S, ding, nutze } = spiel(), [c, d] = S.chars;
  nutze(c, ding(N('atelier-toepfern'))); nutze(d, ding(N('markt-blumen')));
  g.run(4.5);
  assert.equal(c.item, N('vase')); assert.equal(d.item, N('strauss'));
  const loc = PS.Loc.home, L = PS.Loc.get(loc);
  for (const k of [c, d]) { k.loc = loc; k.x = 225; k.y = L.floorY(0); }
  PS.Sim.Cmd.select(S, c);
  const tipp = { S, loc, x: c.x + 14, y: c.y, handled: false };
  PS.emit('worldTapped', { ...tipp, x: c.x + 90 });
  assert.equal(c.item, N('vase'));
  PS.emit('worldTapped', tipp);
  assert.ok(tipp.handled);
  const o = S.objects.find(obj => obj.type === N('vase'));
  assert.ok(o && !c.item);
  PS.Sim.Cmd.select(S, d);
  d.x = o.x + 15;
  PS.Sim.Cmd.tapObj(S, o);
  assert.equal(d.item, null);
  assert.equal(o.state.itemData.voll, true);
  const h = g.reload(), vase = h.PS.Sim.findObj(h.S, o.id);
  assert.equal(h.PS.R.types[vase.type].sprite(vase), N('vase.voll'));
  h.check();
});

test('Erst das fertige Spielzeug kann man aus der Werkstatt mitnehmen', () => {
  const { g, S, PS, ding, nutze } = spiel(), c = S.chars[0], bank = ding(N('werkstatt-spielzeug'));
  assert.ok(PS.R.types[bank.type].tags.includes('arbeitsplatz:werkstatt'));
  nutze(c, bank); g.run(4.5);
  assert.equal(bank.state.phase, 1); assert.ok(!c.item);
  nutze(c, bank); g.run(4.5);
  assert.equal(c.item, N('holzzug'));
  g.check().roundtrip();
});

test('Vom Pool aus geht nur die anwesende Familie gemeinsam an den Strand', () => {
  const g = H.game({ packs: ['freizeitorte', 'strand'], strict: true, seed: 3 });
  const { PS, S } = g, [a, b, k] = S.chars, loc = N('hotel');
  PS.UI.showLocation(loc, { instant: true });
  for (const c of [a, k]) {
    c.loc = loc; c.x = 536; c.level = 0; c.y = PS.Loc.get(loc).floorY(0);
  }
  const tipp = { S, loc, x: 595, y: 126, handled: false };
  PS.emit('worldTapped', { ...tipp });
  assert.ok(!a.travel);
  PS.Sim.Cmd.select(S, a);
  PS.emit('worldTapped', tipp);
  assert.ok(tipp.handled);
  assert.equal(a.travel.to, 'strand');
  assert.equal(k.travel.group, a.travel.group);
  assert.ok(!b.travel);
  for (let i = 0; i < 80 && (a.travel || k.travel); i++) g.run(0.5);
  assert.equal(PS.UI.loc(), 'strand');
  assert.equal(k.loc, 'strand');
  assert.equal(PS.Sim.locOf(b), PS.Loc.home);
  g.check();
});

test('Vom Kletterturm über den Steg auf die freie Rutsche, nach dem Verschieben nur klettern', () => {
  const { g, PS, S, ding, nutze } = spiel('spielplatz'), c = S.chars[2];
  const turm = ding('spielplatz:klettergeruest'), rutsche = ding('spielplatz:rutsche');
  c.needs.fun = 20;
  nutze(c, turm); g.run(3.8);
  assert.ok(c.use.steg);
  g.run(2.5);
  assert.ok(c.use.rutscht && c.use.unten);
  assert.equal(c.x, rutsche.x + 30);
  g.run(1);
  turm.x -= 4;
  nutze(c, turm); g.run(1);
  assert.ok(c.use && !c.use.steg);
  assert.deepEqual([...PS.Packs.errors()], []);
  g.check();
});
