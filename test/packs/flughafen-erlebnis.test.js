'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const N = s => 'freizeitorte:' + s;
const ort = N('flughafen'), modus = N('flugreise');

function flug(ziel, n = 4, getragen = false) {
  const g = H.game({ packs: ['freizeitorte'], seed: 326, strict: true });
  const { PS, S } = g;
  PS.UI.showLocation(ort, { instant: true });
  for (let i = S.chars.length; i < n; i++) {
    assert.ok(PS.Life.spawn(S, { stage: 'kind', home: PS.Loc.home }, { loc: ort, x: 120, level: 0 }));
  }
  S.chars.forEach((c, i) => {
    Object.assign(c, { loc: ort, level: 0, x: 205 + i * 10, y: PS.Loc.get(ort).floorY(0), autoWait: 100 });
  });
  if (getragen) {
    const klein = PS.Life.spawn(S, { stage: 'kleinkind', home: PS.Loc.home }, { loc: ort, x: 215, level: 0 });
    assert.ok(PS.Sim.attach(S, klein, S.chars[1], { dx: 4, dy: -7 }));
  }
  const api = PS.Packs.api('freizeitorte');
  const ding = id => PS.Sim.findObj(S, ort + '-' + id);
  const zielNr = api.destinations.indexOf(ziel);
  PS.Sim.Cmd.tapObj(S, ding('flugtafel'), 130 + (zielNr % 2) * 28, 149 + Math.floor(zielNr / 2) * 17);
  const klick = { S, loc: ort, x: 126, y: 112, handled: false };
  PS.emit('worldTapped', klick);
  assert.equal(klick.handled, true);
  assert.equal(g.draw('state', { view: { loc: ort } }).nan, 0);
  assert.equal(api.gepaeck(S, S.chars[0], 3), false);
  assert.equal(api.gepaeck(S, S.chars[0], 2), true);
  assert.ok(PS.Sim.Cmd.use(S, S.chars[0], ding('flugzeug')));
  for (let i = 0; i < 160 && PS.UI.mode() !== modus; i++) g.run(0.1);
  assert.equal(PS.UI.mode(), modus);
  const m = PS.R.ui.modes[modus];
  function bild(w = 320, h = 216) {
    const ctx = PS.Debug.countingContext({ sprites: true });
    const v = { ...H.VIEW, viewW: w, H: h, loc: ort };
    const rng = PS.U.rngCalls();
    PS.Art.begin(ctx, v);
    m.draw(ctx, S, v);
    assert.equal(ctx.counts.nan, 0);
    assert.equal(rng, PS.U.rngCalls());
    return ctx.counts.drawImage;
  }
  return { g, PS, S, bild, tipp: (sx, sy) => m.down({ sx, sy }) };
}

test('Flugtreppe, Person wählen, zum Gang gehen und frei umsetzen, automatische Landung', () => {
  const { g, PS, S, bild, tipp } = flug('hotel');
  const schritte = [];
  PS.on(N('kabine'), e => schritte.push([e.c.id, e.platz, e.gang]));
  assert.ok(bild() > 15, 'Familie auf der Flugtreppe sichtbar');
  g.run(4.3);
  bild();
  tipp(146, 136); // Kind auf Platz drei
  tipp(92, 170); // Gang vor Platz zwei
  g.run(0.45, 0.05);
  bild(288, 264);
  g.run(0.8);
  bild();
  tipp(254, 134); // fünfter Sitz
  g.run(0.6); bild();
  assert.deepEqual(schritte, [[S.chars[2].id, 1, true], [S.chars[2].id, 4, false]]);
  g.run(7);
  assert.equal(PS.UI.mode(), modus);
  assert.ok(S.chars.every(c => c.travel && c.travel.phase === 'away'));
  g.run(5);
  assert.equal(PS.UI.mode(), null);
  assert.ok(S.chars.every(c => c.loc === N('hotel')));
  assert.equal(PS.Sim.findObj(S, N('hotel-koffer')).state.phase, 2);
  g.check().roundtrip();
});

test('Kleinkind bleibt beim Einsteigen und am Urlaubsort auf dem Arm', () => {
  const { PS, S, g, bild } = flug('hotel', 3, true);
  assert.equal(PS.Life.holderOf(S, S.chars[3]), S.chars[1]);
  bild(); g.run(4.4); bild();
  assert.ok(PS.UI.popMode());
  g.run(0.2);
  assert.ok(S.chars.every(c => c.loc === N('hotel')));
  assert.equal(PS.Life.holderOf(S, S.chars[3]), S.chars[1]);
  g.check();
});

test('Volles Flugzeug mit acht Reisenden, alle Sitze bleiben erreichbar, Platztausch über den Gang', () => {
  const { g, PS, S, bild, tipp } = flug('markt', 8);
  const orte = [];
  PS.on(N('kabine'), e => orte.push([e.c.id, e.platz, e.gang]));
  g.run(4.3);
  bild(288);
  tipp(235, 130); tipp(25, 173);
  g.run(2.4);
  bild(288);
  tipp(25, 130); tipp(235, 130);
  g.run(2.4);
  bild(288);
  tipp(25, 173); tipp(25, 130);
  assert.deepEqual(orte, [[S.chars[7].id, 0, true], [S.chars[0].id, 7, false], [S.chars[7].id, 0, false]]);
  g.run(1); bild(288);
  tipp(265, 108);
  assert.equal(PS.UI.mode(), null);
  assert.ok(S.chars.every(c => c.loc === N('markt')));
  g.check();
});

for (const ziel of ['hotel', 'atelier', 'markt', 'camping']) {
  test('Gepäckband in ' + ziel + ' nach Speichern und Laden, nur eine Abholung pro Familie', () => {
    const f = flug(ziel);
    assert.ok(f.PS.UI.popMode());
    const g = f.g.reload(), { S, PS } = g, loc = N(ziel);
    assert.equal(g.draw('state', { view: { loc } }).nan, 0);
    assert.equal(PS.Packs.api('freizeitorte').datum(S).fracht.length, 1);
    const ereignisse = [];
    PS.on(N('abgeholt'), e => ereignisse.push([e.loc, e.farbe, e.c.id]));
    assert.ok(PS.Sim.give(S, S.chars[0], N('vase')));
    PS.Sim.Cmd.select(S, S.chars[0]);
    for (let i = 0; i < 2; i++) PS.emit('worldTapped', { S, loc, x: 65, y: 92, handled: false });
    assert.equal(S.chars[0].item, N('vase'));
    assert.deepEqual(ereignisse, [[loc, 2, S.chars[1].id]]);
    assert.equal(S.chars[1].item, N('rollkoffer2'));
    g.check().roundtrip();
    if (ziel === 'hotel') {
      assert.ok(PS.Sim.Cmd.use(S, S.chars[1], PS.Sim.findObj(S, N('hotel-rezeption'))));
      for (let i = 0; i < 80 && S.chars[1].item !== N('zimmerschluessel'); i++) g.run(0.1);
      assert.equal(S.chars[1].item, N('zimmerschluessel'));
      assert.equal(PS.Sim.findObj(S, N('hotel-koffer')).state.phase, 2);
    }
  });
}
