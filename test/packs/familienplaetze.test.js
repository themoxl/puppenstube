'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const N = s => 'freizeitorte:' + s;

function familie(g, n, heim = 'zuhause') {
  const { PS, S } = g;
  const leute = PS.Haushalt.bewohner(S, heim);
  while (leute.length < n) {
    const c = PS.Life.spawn(S, { stage: leute.length % 2 ? 'kind' : 'teen', home: heim },
      { loc: heim, level: 0, x: 100 + leute.length * 12 });
    assert.ok(c);
    leute.push(c);
  }
  return leute;
}

function gemeinsam(g, leute, loc, moebel) {
  const { PS, S } = g;
  const ort = PS.Loc.get(loc);
  PS.UI.showLocation(loc, { instant: true });
  let i = 0;
  for (const o of moebel) {
    const t = PS.R.types[o.type], r = ort.objRect(o);
    for (const pos of t.use.slots) {
      const c = leute[i++];
      c.loc = loc; c.x = o.x + pos; c.level = o.level; c.y = ort.floorY(o.level);
      c.needs.energy = 35; c.needs.fun = 30; c.needs.hunger = 30;
      assert.equal(PS.Sim.Cmd.use(S, c, o), true, o.id + ' erreichbar');
      assert.ok(c.x >= r.x && c.x < r.x + r.w);
    }
  }
  assert.equal(i, leute.length);
  g.run(0.6);
  const orte = new Set();
  for (const c of leute) {
    assert.equal(c.mode, 'use');
    const o = PS.Sim.findObj(S, c.use.objId), r = ort.objRect(o);
    assert.equal(o.occ[c.use.slot], c.id);
    assert.ok(c.y >= r.y && c.y <= r.y + r.h, 'Figur sitzt auf ihrer eigenen Reihe');
    orte.add(c.x + '/' + c.y);
  }
  assert.equal(orte.size, leute.length);
  const ctx = PS.Debug.countingContext({ sprites: true });
  PS.Render.frame(ctx, S, { ...H.VIEW, loc, camX: 0, viewW: ort.width });
  assert.equal(ctx.counts.nan, 0);
  assert.deepEqual([...PS.Packs.errors()], []);
  g.check();
}

for (const [loc, names] of [
  ['hotel', ['bett', 'kinderbett']], ['hotel', ['fruehstueck']], ['hotel', ['pool']],
  ['kino', ['sessel']], ['camping', ['zelt']], ['camping', ['picknick']],
]) {
  test(loc + ' – acht echte Plätze für ' + names[0] + ', auch nach Laden', () => {
    const g = H.game({ packs: ['freizeitorte', 'strand'], seed: 33, strict: true });
    assert.equal(g.S.objects.some(o => o.id.endsWith('-hinten')), false);
    familie(g, 8);
    const h = g.reload();
    const objekte = names.flatMap(k => ['', '-hinten'].map(end =>
      h.PS.Sim.findObj(h.S, N(loc + '-' + k + end))));
    gemeinsam(h, h.S.chars, N(loc), objekte);
    if (names[0] === 'pool') {
      h.PS.Sim.Cmd.select(h.S, h.S.chars[0]);
      const e = { S: h.S, loc: N('hotel'), x: 595, y: 81, handled: false };
      h.PS.emit('worldTapped', e);
      assert.equal(e.handled, true);
      assert.ok(h.S.chars.every(c => c.travel && c.travel.to === 'strand'));
    }
  });
}

test('Acht im Café, die Originaltische bleiben verschiebbar und die Galerie hat eigene Sitzplätze', () => {
  const g = H.game({ packs: ['stadt'], seed: 3, strict: true });
  const tische = () => g.S.objects.filter(o => g.PS.World.hasTag(o, 'cafe'));
  assert.equal(tische().length, 2);
  familie(g, 5);
  assert.equal(tische().length, 3);
  const leute = familie(g, 8);
  assert.equal(tische().length, 4);
  assert.equal(tische().filter(o => g.PS.R.types[o.type].movable).length, 2);
  gemeinsam(g, leute, 'stadt', tische());
});

test('Eine Pause in der Kita lässt die Familienplätze stehen, ein Auszug gibt sie wieder frei', () => {
  const g = H.game({ packs: ['stadt', 'freizeitorte'], seed: 3, strict: true });
  const { PS, S } = g;
  const leute = familie(g, 5);
  const da = () => ['stadt:cafegalerie1', N('hotel-bett-hinten'), N('camping-zelt-hinten'),
    N('kino-sessel-hinten')].filter(id => PS.Sim.findObj(S, id)).length;
  assert.equal(da(), 4);
  assert.equal(PS.Haushalt.groessteFamilie(S), 5);
  PS.Life.remove(S, leute[3].id, 'kita');
  assert.equal(da(), 4);
  assert.equal(PS.Haushalt.groessteFamilie(S), 5);
  PS.Life.remove(S, leute[4].id, 'auszug');
  assert.equal(da(), 0);
  assert.equal(PS.Haushalt.groessteFamilie(S), 4);
  g.check().roundtrip();
});

test('Zwei kleine Haushalte bekommen erst beim gemeinsamen Kinobesuch die zweite Reihe', () => {
  const g = H.game({ packs: ['grundstueck', 'freizeitorte', 'stadt'], seed: 3, strict: true });
  const { PS, S } = g, haus = 'grundstueck:landhaus', kino = N('kino');
  PS.Haushalt.setModus(S, 'lebensgeschichte');
  const bau = PS.Packs.api('grundstueck');
  assert.ok(bau.vorlage(S, 'familie') && bau.fertigBauen(S));
  for (const stage of ['erwachsen', 'erwachsen', 'kind'])
    assert.ok(PS.Life.spawn(S, { home: haus, stage }, { loc: haus, x: 120, level: 0 }));
  assert.equal(PS.Haushalt.groessteFamilie(S), 3);
  assert.equal(S.objects.some(o => o.id.endsWith('-hinten')), false);
  const mit = PS.Haushalt.eigeneBewohner(S);
  assert.equal(mit.length, 6);
  for (const c of mit) c.autoWait = 100;
  for (const ort of ['zuhause', haus])
    assert.ok(PS.Loc.travelGroup(S, PS.Haushalt.bewohner(S, ort).map(c => c.id), kino, { fromUser: true }));
  for (let i = 0; i < 80 && mit.some(c => c.travel); i++) g.run(0.5);
  assert.equal(PS.Loc.present(S, kino, 'chars'), 6);
  assert.ok(PS.Sim.findObj(S, N('kino-sessel-hinten')));
  assert.equal(S.objects.some(o => o.type === 'stadt:cafegalerie'), false);
  g.check();
});

test('Vier Nachbarn und später acht: die zusätzlichen Kojen blockieren keinen Schlafplatz', () => {
  const g = H.game({ packs: ['nachbarn'], seed: 3, strict: true });
  const { PS, S } = g;
  PS.Packs.api('nachbarn').waehlen(S, 'familie');
  familie(g, 4, 'nachbarn');
  const betten = () => S.objects.filter(o => o.loc === 'nachbarn' && PS.World.hasTag(o, 'bett'));
  assert.equal(betten().length, 3);
  const leute = familie(g, 8, 'nachbarn');
  PS.Packs.def('nachbarn').loaded(S);
  assert.equal(betten().length, 6);
  gemeinsam(g, leute, 'nachbarn', betten());
});

test('Urlaub mit Baby hat eine benutzbare Wiege, die beim Laden nur einmal vorhanden ist', () => {
  const g = H.game({ packs: ['wachsen', 'freizeitorte'], seed: 3, strict: true });
  const { PS, S } = g, loc = N('hotel');
  const baby = PS.Life.spawn(S, { stage: 'baby', home: 'zuhause' }, { loc: 'zuhause', x: 70, level: 0 });
  assert.ok(PS.Sim.attach(S, baby, S.chars[0], {}));
  assert.ok(PS.Loc.travelGroup(S, S.chars.slice(0, 3).map(c => c.id), loc, { fromUser: true }));
  for (let i = 0; i < 80 && S.chars[0].travel; i++) g.run(0.5);
  assert.equal(baby.loc, loc);
  const wiege = PS.Sim.findObj(S, loc + '-reisebett');
  assert.ok(wiege && baby);
  const r = PS.Loc.of(wiege).objRect(wiege);
  PS.Sim.Cmd.pickUp(S, baby);
  PS.Sim.Cmd.drop(S, baby, r.x + 10, r.y + 8);
  g.run(0.8);
  assert.equal(baby.use.objId, wiege.id);
  assert.equal(g.reload().S.objects.filter(o => o.type === 'wachsen:wiege' && o.loc === loc).length, 1);
});

test('Ladenschild führt ins Geschäft, Einkauf bezahlen startet keine Verkaufsschicht', () => {
  const g = H.game({ packs: ['stadt'], seed: 3, strict: true });
  const { PS, S } = g, c = S.chars[0], loc = 'stadt';
  PS.UI.showLocation(loc, { instant: true });
  c.loc = loc; c.x = 44; c.y = 190; c.level = 0;
  PS.Sim.Cmd.select(S, c);
  const tap = { S, loc, x: 124, y: 106, handled: false };
  PS.emit('worldTapped', tap);
  assert.equal(tap.handled, true);
  g.run(3.5);
  assert.equal(c.x, 139);
  const api = PS.Packs.api('stadt'), kasse = PS.Sim.findObj(S, 'stadt:kasse');
  assert.ok(api.nimmWare(S, c, PS.Sim.findObj(S, 'stadt:regal1')));
  assert.ok(PS.Sim.Cmd.use(S, c, kasse));
  g.run(4);
  assert.equal(api.istWare(c), false);
  assert.equal(S.ext.stadt.gekauft, 1);
  assert.equal(S.ext.stadt.verkauft, 0);
  g.check();
});

test('Kundenwunsch antippen – verkaufen mit Figur oder ohne Auswahl jemanden begrüßen', () => {
  for (const spielen of [false, true]) {
    const g = H.game({ packs: ['stadt'], seed: 3, strict: true });
    const { PS, S } = g, loc = 'stadt', c = S.chars[0];
    PS.UI.showLocation(loc, { instant: true });
    c.loc = loc; c.x = 90; c.y = 190; c.level = 0;
    if (spielen) PS.Sim.Cmd.select(S, c);
    S.time = 9;
    const tap = { S, loc, x: 142, y: 159, handled: false };
    PS.emit('worldTapped', tap);
    assert.equal(tap.handled, true);
    if (spielen) {
      assert.equal(c.goal.objId, 'stadt:kasse');
      g.run(7);
      assert.equal(S.ext.stadt.verkauft, 1);
    } else {
      assert.ok(PS.Packs.api('stadt').kundeAktiv(S, 0));
      assert.equal(S.ext.stadt.verkauft, 0);
    }
    g.check();
  }
});
