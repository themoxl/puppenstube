// Die acht Ausflugsziele, ihre Eingaben und gespeicherten Zustände werden ohne Browser geprüft.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const N = (n) => 'freizeitorte:' + n;
const g0 = (packs) => H.game({ packs: packs || ['freizeitorte'], seed: 3 });
const get = (g, n) => g.PS.Sim.findObj(g.S, N(n));
const typ = (g, o) => g.PS.R.types[o.type];
function tap(g, n) {
  const o = get(g, n); assert.ok(o, n);
  return typ(g, o).tap(g.S, o, g.PS.Loc.of(o).objRect(o));
}
function hin(g, c, loc, x) {
  c.loc = N(loc); c.level = 0; c.x = x; c.y = g.PS.Loc.get(c.loc).floorY(0);
  c.mode = 'idle'; c.goal = null; c.route = [];
}

test('acht individuelle Ausflugsziele, eigene Bildknöpfe, Heimweg und Aufstellungen', () => {
  const g = g0(), { PS, S } = g;
  assert.equal(PS.Loc.list().length, 9);
  assert.deepEqual(Array.from(PS.Packs.errors()), []);
  for (const id of PS.Loc.list().filter((l) => l.startsWith(N('')))) {
    const L = PS.Loc.get(id);
    assert.ok(L.icon.rows.every((r) => r.length === 7));
    assert.ok(PS.Loc.path('zuhause', id, S));
    assert.ok(PS.Loc.path(id, 'zuhause', S));
    const objects = S.objects.filter((o) => o.loc === id).sort((a, b) => a.x - b.x);
    assert.ok(objects.length >= 4);
    let end = 0;
    for (const o of objects) {
      assert.ok(o.x >= end, o.id + ' überschneidet voriges Objekt');
      end = o.x + typ(g, o).w;
    }
    assert.ok(end < L.width);
    assert.equal(typ(g, objects[0]).portal.to, 'zuhause');
    const canvas = PS.Debug.countingContext();
    const V = Object.assign({}, H.VIEW, { loc: id, camX: 0 });
    PS.Render.frame(canvas, S, V);
    assert.equal(canvas.counts.nan, 0, id);
    assert.equal(PS.Packs.errors().length, 0, id);
  }
  g.check().roundtrip();
});

test('Camping, Hotel und Werkstatt ändern ihren echten gespeicherten Zustand', () => {
  const g = g0();
  for (const name of ['camping-zelt', 'camping-picknickkorb', 'hotel-zimmer', 'werkstatt-fahrrad', 'werkstatt-waschanlage']) {
    const o = get(g, name), vorher = o.state.phase;
    tap(g, name);
    assert.notEqual(o.state.phase, vorher, name);
  }
  const h = g.reload();
  for (const name of ['camping-zelt', 'camping-picknickkorb', 'hotel-zimmer', 'werkstatt-fahrrad', 'werkstatt-waschanlage'])
    assert.equal(get(h, name).state.phase, get(g, name).state.phase, name);
  h.check();
});

test('Tierheim wählt dasselbe Tier, adoptiert es einmal in die Familie und speichert das Ergebnis', () => {
  const g = g0(), { PS, S } = g;
  tap(g, 'tierheim-katze');
  const api = PS.Packs.api('freizeitorte');
  const before = PS.Pets.list(S).length;
  assert.equal(api.adopt(S, get(g, 'tierheim-adoption')), true);
  assert.equal(PS.Pets.list(S).length, before + 1);
  assert.equal(api.adopt(S, get(g, 'tierheim-adoption')), false);
  assert.equal(PS.Pets.list(S).length, before + 1);
  const saved = g.reload();
  assert.ok(saved.PS.Packs.api('freizeitorte').datum(saved.S).adoptiert.includes(0));
  assert.equal(saved.PS.Pets.list(saved.S).length, before + 1);
  saved.check();
});

test('Flugtafel bestimmt Ziel, Figur fliegt tatsächlich in den Urlaub', () => {
  const g = g0(), { PS, S } = g, c = S.chars[0];
  hin(g, c, 'flughafen', 245);
  tap(g, 'flughafen-flugtafel');
  const o = get(g, 'flughafen-flugzeug');
  assert.ok(PS.Sim.Cmd.use(S, c, o));
  let gestartet = false, angekommen = false;
  PS.on('freizeitorte:flug', (ev) => { if (ev.c === c && ev.to === N('hotel')) gestartet = true; });
  PS.on('locationEnter', (ev) => { if (ev.e === c && ev.to === N('hotel')) angekommen = true; });
  for (let i = 0; i < 80 && !angekommen; i++) g.run(0.5);
  assert.ok(gestartet, 'Einsteigen führt zur Reise');
  assert.ok(angekommen, 'Figur kommt am ausgewählten Ort an');
  g.check();
});

test('ohne Zusatzpacks bleiben alle Orte spielbar und deaktivierbar', () => {
  const g = g0();
  for (const o of g.S.objects.filter((o) => o.type.startsWith(N('')))) {
    assert.doesNotThrow(() => typ(g, o).tap(g.S, o, g.PS.Loc.of(o).objRect(o)), o.id);
  }
  g.run(15).check();
  const h = g.reload({ exclude: ['freizeitorte'] });
  assert.equal(h.PS.Loc.list().length, 1);
  h.check();
});

// hd-7: Der Zug fährt alle Hauptorte an (Zieltafel = Kacheln der Landkarte): auch die acht Freizeit-Orte.
test('hd-7: die acht Orte sind Ziele des Zuges (Zieltafel wie die Landkarte)', () => {
  const g = H.game({ packs: ['freizeitorte', 'bahnhof'], seed: 3 });
  const z = g.PS.Packs.api('bahnhof').ziele(g.S);
  for (const id of ['camping', 'tierheim', 'hotel', 'atelier', 'markt', 'werkstatt', 'kino', 'flughafen']) assert.ok(z.includes(N(id)), id);
  assert.strictEqual(z[0], 'zuhause');
  assert.ok(g.PS.Packs.api('bahnhof').zielSetzen(g.S, N('kino'), true));
});
