'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');

const spiel = (...packs) => H.game({ packs: ['besucher', ...packs], strict: true, seed: 8 });

// Kopfpositionen am wirklichen Render-Hook ablesen. Ein Weg soll weder den
// Spielzustand verändern noch einen dauerhaften Eintrag in der Simulation brauchen.
function gaeste({ PS, S }, loc, dl = 1, camX = 0, viewW = 900) {
  const hook = PS.R.render.find(h => h.id === 'besucher:wege');
  const view = { ...H.VIEW, loc, camX, viewW, dl, night: dl < 0.5 };
  const ctx = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(ctx, view);
  const vorher = PS.U.rngCalls(), liste = [];
  const A = { ...PS.Art, drawHead(c, x, y, w, h, face, look) {
    liste.push({ x: x + w / 2, y, face, stage: c.stage });
    PS.Art.drawHead(c, x, y, w, h, face, look);
  } };
  ctx.globalAlpha = 0.8;
  hook.draw(A, S, view);
  assert.equal(PS.U.rngCalls(), vorher);
  assert.equal(ctx.globalAlpha, 0.8);
  assert.equal(ctx.counts.nan, 0);
  assert.ok(ctx.counts.fillRect <= PS.LIMITS.rectsPerHook);
  return liste;
}

test('Weitere Familien und Personal nur im Bild, abends leere Wege im Zoo und am Strand', () => {
  const g = spiel('jahrmarkt', 'freizeitorte', 'spielplatz', 'schwimmbad', 'zoo', 'strand');
  const { PS, S } = g;
  const stand = JSON.stringify(S);
  const orte = ['jahrmarkt', 'spielplatz', 'strand', 'schwimmbad', 'zoo',
    ...['kino', 'hotel', 'camping', 'werkstatt', 'atelier'].map(k => 'freizeitorte:' + k)];
  for (const ort of orte) {
    const leute = gaeste(g, ort);
    assert.ok(leute.length > 0, ort);
    assert.ok(leute.some(p => p.stage === 'erwachsen'));
    assert.ok(leute.every(p => p.x > 0 && p.x < PS.Loc.get(ort).width));
    assert.deepEqual(gaeste(g, ort, 1, 999), []);
  }
  assert.deepEqual(gaeste(g, 'zoo', 0), []);
  assert.deepEqual(gaeste(g, 'strand', 0), []);
  assert.ok(gaeste(g, 'jahrmarkt', 0).length > 0);
  assert.deepEqual(gaeste(g, 'zuhause'), []);
  assert.equal(JSON.stringify(S), stand);
  assert.deepEqual([...PS.Packs.errors()], []);
  g.check().roundtrip();
});

test('Winken per Tipp, aber eine ausgewählte Figur behält ihre Wege', () => {
  const g = spiel('jahrmarkt'), { PS, S } = g;
  const loc = 'jahrmarkt';
  PS.UI.showLocation(loc, { instant: true });
  const tipp = () => {
    const x = gaeste(g, loc)[0].x;
    const e = { S, loc, x, y: 198, handled: false };
    PS.emit('worldTapped', e);
    return e.handled;
  };
  assert.ok(tipp());
  assert.equal(gaeste(g, loc)[0].face, 'happy');
  assert.ok(S.particles.some(p => p.kind === 'heart'));
  g.run(1.8);
  assert.equal(gaeste(g, loc)[0].face, 'neutral');
  S.selectedId = S.chars[0].id;
  assert.equal(tipp(), false);
  g.check();
});

test('Am Bahnsteig aussteigen und einsteigen, mit dem Fahrplan und ohne Plätze zu belegen', () => {
  const g = spiel('bahnhof'), { PS, S } = g, b = PS.Packs.api('bahnhof');
  const zug = b.zug(S), zahl = S.chars.length;
  const hier = () => gaeste(g, 'bahnhof');
  assert.equal(zug.state.phase, b.PHASE.HALT);
  const wartend = hier();
  assert.equal(wartend.length, 2);
  assert.ok(wartend.every(p => p.x < zug.x));
  g.run(0.7);
  const tuer = hier();
  assert.equal(tuer.length, 3);
  assert.equal(tuer[0].x, zug.x + 125);
  g.run(3.6);
  const los = hier();
  assert.ok(los[0].x > tuer[0].x && los[0].y > tuer[0].y);
  assert.equal(los[1].x, zug.x + 73);
  g.run(1.4);
  assert.equal(hier().length, 1);
  g.run(6);
  assert.equal(hier().length, 0);
  assert.equal(S.chars.length, zahl);
  assert.equal(S.chars.filter(c => c.loc === 'bahnhof').length, 0);
  g.check().roundtrip();
});

test('Auf den größeren Fahrgeschäften bleiben beide Sitze auf der Bahn', () => {
  const g = spiel('jahrmarkt'), { PS, S } = g;
  for (const [name, w, h] of [['karussell', 56, 72], ['autoscooter', 76, 52]]) {
    const o = PS.Sim.findObj(S, 'jahrmarkt:' + name), t = PS.R.types[o.type];
    assert.equal(t.w, w);
    assert.equal(t.h, h);
    const r = PS.Loc.of(o).objRect(o);
    const anchor = PS.R.poses[t.use.pose].anchor;
    for (let i = 0; i < 80; i++) {
      o.state._ph = i / 10;
      const xy = [0, 1].map(slot => ({ ...anchor(S, { use: { slot } }, o) }));
      for (const a of xy) {
        assert.ok(a.x > r.x && a.x < r.x + w);
        assert.ok(a.y > r.y + 24 && a.y < r.y + h);
      }
      if (name === 'autoscooter') assert.ok(xy[1].x - xy[0].x >= 14);
    }
  }
  g.check();
});
