'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const N = (s) => 'freizeitorte:' + s;
const ort = N('flughafen'), modus = N('flugreise');

function terminal() {
  const g = H.game({ packs: ['freizeitorte'], seed: 19, strict: true });
  const { PS, S } = g;
  PS.UI.showLocation(ort, { instant: true });
  S.chars.forEach((c, i) => {
    c.loc = ort; c.x = 197 + i * 19; c.level = 0; c.y = PS.Loc.get(ort).floorY(0);
    c.mode = 'idle'; c.goal = null; c.route = []; c.autoWait = 100;
  });
  const ding = (id) => PS.Sim.findObj(S, ort + '-' + id);
  const ziel = (i) => PS.Sim.Cmd.tapObj(S, ding('flugtafel'), 130 + (i % 2) * 28, 149 + Math.floor(i / 2) * 17);
  const bis = (fn) => {
    for (let i = 0; !fn() && i < 160; i++) g.run(0.1);
    assert.ok(fn());
  };
  return { g, PS, S, ding, ziel, bis };
}

test('Flugtafel: vier direkt anwählbare Bilder, gleiche Wahl bleibt, Kontrolle reagiert', () => {
  const { PS, S, ding, ziel, g } = terminal();
  for (const i of [3, 0, 0, 2, 1, 3]) {
    ziel(i);
    assert.equal(PS.Packs.api('freizeitorte').datum(S).reiseziel, i);
  }
  PS.Sim.Cmd.tapObj(S, ding('kontrolle'));
  assert.equal(ding('kontrolle').state.phase, 1);
  g.check().roundtrip();
});

test('Gebuchtes Ziel bleibt bis zur Landung fest, die Familie steigt rechts ein und landet zusammen', () => {
  const { PS, S, ding, ziel, bis, g } = terminal();
  const c = S.chars[0], gate = ding('flugzeug');
  ziel(1);
  PS.Sim.Cmd.tapObj(S, ding('gepaeck'));
  assert.ok(PS.Sim.Cmd.use(S, c, gate));
  ziel(3); // noch unterwegs zur Treppe
  bis(() => c.mode === 'use');
  ziel(0); // beim Einsteigen
  bis(() => PS.UI.mode() === modus);
  for (const k of S.chars) {
    assert.equal(k.travel.to, N('hotel'));
    assert.equal(k.travel.via, gate.id);
    assert.equal(k.travel.phase, 'away');
    assert.ok(k.x > 240);
  }
  const m = PS.R.ui.modes[modus], vorher = H.missingNow(PS);
  for (const w of [320, 420, 320, 420]) {
    const ctx = PS.Debug.countingContext({ sprites: true });
    const v = { ...H.VIEW, viewW: w, loc: ort };
    PS.Art.begin(ctx, v);
    m.draw(ctx, S, v);
    assert.equal(ctx.counts.nan, 0);
    assert.ok(ctx.counts.drawImage >= 5);
    m.down({ sx: w / 2, sy: 100 });
    for (const k of S.chars) assert.equal(k.mode, 'travel');
    g.run(1.7);
  }
  assert.deepEqual(H.missingSince(PS, vorher), []);
  bis(() => !PS.UI.mode());
  assert.equal(PS.UI.loc(), N('hotel'));
  assert.ok(S.chars.every((k) => k.loc === N('hotel')));
  const koffer = PS.Sim.findObj(S, N('hotel-koffer'));
  assert.equal(koffer.state.phase, 1);
  const h = g.reload();
  assert.equal(h.PS.Sim.findObj(h.S, N('hotel-koffer')).state.phase, 1);
  g.check();
});

test('Überspringen landet sofort, daheim gebliebene Personen werden nie mitgenommen', () => {
  const { PS, S, ding, ziel, bis, g } = terminal();
  const [a, b, k] = S.chars;
  b.loc = PS.Loc.home; b.y = PS.Loc.of(b).floorY(0);
  ziel(2);
  assert.ok(PS.Sim.Cmd.use(S, k, ding('flugzeug')));
  bis(() => PS.UI.mode() === modus);
  assert.ok(PS.UI.popMode());
  assert.equal(a.loc, N('markt'));
  assert.equal(k.loc, N('markt'));
  assert.equal(b.loc, PS.Loc.home);
  assert.equal(PS.UI.loc(), N('markt'));
  assert.ok(!a.travel);
  g.check();
});

test('Abgebrochenes Einsteigen hinterlässt keine alte Buchung, Ortswechsel unterbricht das Spiel nicht', () => {
  const { PS, S, ding, ziel, bis, g } = terminal();
  const c = S.chars[0];
  ziel(2);
  assert.ok(PS.Sim.Cmd.use(S, c, ding('flugzeug')));
  bis(() => c.mode === 'use');
  PS.Sim.Cmd.goto(S, c, 0, 230);
  g.run(0.5);
  ziel(3);
  assert.ok(PS.Sim.Cmd.use(S, c, ding('flugzeug')));
  PS.UI.showLocation(PS.Loc.home, { instant: true });
  bis(() => c.travel && c.travel.phase === 'away');
  assert.equal(PS.UI.mode(), null);
  assert.equal(c.travel.to, N('atelier'));
  bis(() => c.loc === N('atelier'));
  assert.equal(PS.UI.loc(), PS.Loc.home);
  g.check();
});
