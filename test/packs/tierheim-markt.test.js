'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const N = s => 'freizeitorte:' + s;

function ort(name, extra = []) {
  const g = H.game({ packs: ['freizeitorte', ...extra], seed: 3, strict: true });
  const { PS, S } = g, loc = N(name), c = S.chars[0];
  const ding = id => PS.Sim.findObj(S, loc + '-' + id);
  S.clock = 0.3;
  PS.UI.showLocation(loc, { instant: true });
  Object.assign(c, { loc, x: 25, level: 0, y: PS.Loc.get(loc).floorY(0), autoWait: 100 });
  PS.Sim.Cmd.select(S, c);
  function nutze(id, abbrechen) {
    const o = ding(id);
    c.x = o.x + PS.R.types[o.type].use.slots[0];
    assert.ok(PS.Sim.Cmd.use(S, c, o));
    g.run(0.3);
    assert.equal(c.mode, 'use');
    if (abbrechen) { PS.Sim.Cmd.goto(S, c, 0, c.x); g.run(0.4); return; }
    for (let i = 0; i < 80 && c.mode === 'use'; i++) g.run(0.2);
    assert.equal(c.mode, 'idle');
  }
  function bild() {
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Render.frame(cc, S, { ...H.VIEW, loc, camX: 0 });
    assert.equal(cc.counts.nan, 0);
    assert.deepEqual([...PS.Packs.errors()], []);
    return cc.sprites;
  }
  return { g, PS, S, c, ding, nutze, bild };
}

test('Das Tier läuft vor den Boxen frei, kommt zur Familie und verschwindet nach der Vermittlung', () => {
  const { g, PS, S, c, ding, nutze, bild } = ort('tierheim', ['haustiere']);
  const api = PS.Packs.api('freizeitorte'), katze = ding('katze');
  const r = PS.Loc.of(katze).objRect(katze);
  const getroffen = x => PS.R.types[katze.type].hit(katze, x, 193, r);
  const position = () => Array.from({ length: 255 }, (_, i) => i).find(getroffen);
  g.run(2.5);
  const start = position();
  assert.ok(start !== undefined && start + 16 > r.x + r.w);
  assert.equal(PS.R.types[ding('hund').type].hit(ding('hund'), start + 16, 171, PS.Loc.of(ding('hund')).objRect(ding('hund'))), false);
  c.x = 195;
  PS.Sim.Cmd.tapObj(S, katze, start + 16, 193);
  g.run(2);
  assert.ok(position() > start + 45);
  assert.ok(bild().includes('ort.' + N('tierheim.katze.froh')));
  nutze('katze');
  assert.equal(katze.state.phase, 2);
  nutze('adoption');
  assert.deepEqual([...api.datum(S).adoptiert], [0]);
  assert.equal(position(), undefined);
  assert.ok(!bild().some(s => s.startsWith('ort.' + N('tierheim.katze.'))));
  assert.ok(bild().includes('ort.' + N('tierheim.zuhause')));
  g.check().roundtrip();
});

test('Markteinkauf kostet nur bei abgeschlossener Wahl und freiem Korbplatz eine Münze', () => {
  const { g, PS, S, c, nutze, bild } = ort('markt', ['geld']);
  const vorher = PS.Wallet.balance(S);
  nutze('koerbe');
  assert.equal(c.item, N('einkaufskorb'));
  nutze('obst', true);
  assert.equal(PS.Wallet.balance(S), vorher);
  nutze('blumen'); nutze('obst'); nutze('obst'); nutze('blumen');
  assert.equal(PS.Wallet.balance(S), vorher - 3);
  assert.deepEqual([...c.itemData.waren], [N('strauss'), N('marktapfel'), N('marktapfel')]);
  nutze('koerbe');
  assert.equal(c.itemData.waren.length, 3);
  bild(); g.check().roundtrip();
});

test('Korb und Einkäufe reisen mit, bleiben beim Laden erhalten und lassen sich einzeln auspacken', () => {
  const { g, PS, S, c, nutze, bild } = ort('markt', ['kochen']);
  nutze('koerbe'); nutze('obst'); nutze('blumen');
  bild();
  assert.ok(PS.Sim.Cmd.travel(S, c, 'zuhause', { fromUser: true }));
  for (let i = 0; i < 160 && c.travel; i++) g.run(0.2);
  assert.equal(c.loc, 'zuhause');
  PS.UI.showLocation('zuhause', { instant: true });
  c.x = 190; c.level = 0; c.y = PS.Loc.get('zuhause').floorY(0);
  PS.Sim.Cmd.select(S, c);
  const e = { S, loc: c.loc, x: c.x + 14, y: c.y, handled: false };
  PS.emit('worldTapped', e);
  assert.ok(e.handled);
  assert.ok(!c.item);
  const h = g.reload(), korb = h.S.objects.find(o => o.type === N('einkaufskorb'));
  assert.deepEqual([...korb.state.itemData.waren], [N('marktapfel'), N('strauss')]);
  const a = h.S.chars.find(p => p.id === c.id);
  a.x = korb.x - 6;
  h.PS.Sim.Cmd.select(h.S, a);
  h.PS.Sim.Cmd.tapObj(h.S, korb);
  assert.equal(a.item, N('marktapfel'));
  assert.equal(h.PS.Packs.api('kochen').zutatVon(a.item), 'apfel');
  h.PS.Sim.take(h.S, a);
  h.PS.Sim.Cmd.tapObj(h.S, korb);
  assert.equal(a.item, N('strauss'));
  assert.equal(korb.state.itemData.waren.length, 0);
  h.PS.Sim.take(h.S, a);
  h.PS.Sim.Cmd.tapObj(h.S, korb);
  assert.equal(a.item, N('einkaufskorb'));
  assert.ok(!h.PS.Sim.findObj(h.S, korb.id));
  h.check().roundtrip();
});

test('Alter Spielstand erhält genau eine Korbausgabe', () => {
  const { PS, S, g, ding } = ort('markt');
  PS.World.removeObject(S, ding('koerbe').id, 'alt');
  const h = g.reload().reload();
  assert.equal(h.S.objects.filter(o => o.type === N('markt-koerbe')).length, 1);
  h.check();
});
