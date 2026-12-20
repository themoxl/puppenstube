'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');

function fahrt() {
  const g = H.game({ packs: ['bahnhof'], seed: 2, strict: true });
  const { PS, S } = g;
  const api = PS.Packs.api('bahnhof');
  PS.UI.showLocation('bahnhof');
  const ids = S.chars.map((c) => c.id).concat(PS.Pets.list(S).map((p) => p.id));
  assert.ok(api.reiseZeigen(S, { ziel: PS.Loc.home, ids }));
  const mode = PS.R.ui.modes[PS.UI.mode()];
  const cc = PS.Debug.countingContext({ sprites: true });
  const V = { ...H.VIEW, viewW: 352, loc: 'bahnhof' };
  PS.Art.begin(cc, V);
  const vorher = H.missingNow(PS), gaeste = new Map(), draw = PS.Art.drawChar;
  PS.Art.drawChar = (st, c) => {
    gaeste.set(c.id, { x: cc._tx, mode: c.mode, dir: c.dir });
    draw(st, c);
  };
  function bild() {
    cc.reset(); gaeste.clear();
    const r = PS.U.rngCalls();
    mode.draw(cc, S, V);
    assert.equal(PS.U.rngCalls(), r);
    assert.equal(cc.counts.nan, 0);
    assert.deepEqual(H.missingSince(PS, vorher), []);
  }
  const tap = (sx, sy) => mode.down({ sx, sy });
  bild();
  return { g, PS, S, V, gaeste, bild, tap, api };
}

test('Zwei Wagen: durch die Tür gehen, im anderen Wagen umsetzen und Mama nachholen', () => {
  const { g, PS, S, gaeste, bild, tap } = fahrt();
  const [mama, , kind] = S.chars;
  tap(214, 138); bild();
  tap(gaeste.get(kind.id).x, 140);
  tap(24, 82); g.run(0.4); bild();
  assert.equal(gaeste.size, 1);
  assert.equal(gaeste.get(kind.id).mode, 'walk');
  g.run(0.5); bild();
  assert.equal(gaeste.get(kind.id).x, 323);
  tap(281, 140); g.run(0.7); bild();
  assert.equal(gaeste.get(kind.id).x, 281);
  tap(329, 45); bild(); // zurück zur Außenansicht
  tap(214, 138); bild(); // den hinteren Wagen ansehen
  assert.equal(gaeste.has(kind.id), false);
  tap(gaeste.get(mama.id).x, 140);
  tap(24, 82); g.run(0.9); bild();
  assert.equal(gaeste.get(mama.id).x, 323);
  assert.equal(gaeste.get(kind.id).x, 281);
  tap(328, 82); g.run(0.9); bild();
  assert.ok(gaeste.has(mama.id));
  assert.ok(!gaeste.has(kind.id));
  assert.ok(PS.UI.popMode());
  g.check();
});

test('Zug: Wagen antippen, Kind auswählen, Gang durchqueren, auf freiem Platz sitzen', () => {
  const { g, PS, S, gaeste, bild, tap } = fahrt();
  assert.equal(gaeste.size, 0);
  tap(214, 138); bild();
  assert.equal(gaeste.size, S.chars.length);
  const kind = S.chars[2], start = gaeste.get(kind.id).x;
  const weltX = kind.x, weltModus = kind.mode;
  tap(start, 140);
  tap(281, 140);
  g.run(0.5); bild();
  const geht = gaeste.get(kind.id);
  assert.equal(geht.mode, 'walk');
  assert.ok(geht.x > start && geht.x < 281);
  assert.equal(geht.dir, 1);
  assert.equal(kind.x, weltX);
  assert.equal(kind.mode, weltModus);
  g.run(1); bild();
  assert.equal(gaeste.get(kind.id).x, 281);
  assert.equal(gaeste.get(kind.id).mode, 'busy');
  tap(329, 45); bild();
  assert.equal(gaeste.size, 0);
  tap(329, 45); bild();
  assert.equal(gaeste.get(kind.id).x, 281);
  assert.ok(PS.UI.popMode());
  assert.equal(PS.UI.loc(), PS.Loc.home);
  g.check();
});

test('Lok bleibt außen, Lupe öffnet die Innenansicht auch bei schmalem Bild, Fahrt endet von selbst', () => {
  const { g, PS, V, bild, tap, gaeste, api } = fahrt();
  tap(115, 137); bild();
  assert.equal(gaeste.size, 0);
  V.viewW = 288; V.H = 264;
  bild(); tap(265, 45); bild();
  assert.ok(gaeste.size);
  g.run(api._.dauer() + 0.3);
  assert.equal(PS.UI.mode(), null);
  assert.equal(PS.UI.loc(), PS.Loc.home);
  g.check();
});
