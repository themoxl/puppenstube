'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');

const ding = (g, typ) => g.S.objects.find(o => o.type === typ);
function tippen(g, o) {
  const { PS, S } = g;
  const r = PS.Loc.of(o).objRect(o);
  PS.R.types[o.type].tap(S, o, { ...r, cx: r.x + r.w / 2 });
}

test('Stadt zeigt die vier Schilder, Personal und vier Plätze im Café', () => {
  const g = H.game({ packs: ['stadt', 'berufe'] });
  const { PS, S } = g;
  let fokus, zoom;
  PS.UI.centerWorld = (x, y) => { fokus = [x, y]; };
  PS.UI.setZoom = z => { zoom = z; };
  const tap = (x, y) => {
    const e = { S, loc: 'stadt', x, y };
    PS.emit('worldTapped', e);
    return e.handled;
  };
  for (const x of [124, 284, 438, 586]) {
    assert.ok(tap(x, x === 586 ? 90 : 106));
    assert.deepEqual(fokus, [x, 144]);
    assert.equal(zoom, 1.5);
  }
  const cc = PS.Debug.countingContext({ sprites: true });
  const view = { ...H.VIEW, loc: 'stadt', camX: 0, viewW: 780 };
  const vorher = S.chars.length;
  PS.Art.begin(cc, view);
  PS.R.render.find(h => h.id === 'stadt:strasse').draw(PS.Art, S, view);
  assert.equal(cc.counts.nan, 0);
  assert.equal(S.chars.length, vorher);
  assert.ok(tap(429, 169));
  assert.equal(ding(g, 'stadt:liege').state.unters, 1);
  assert.equal(S.objects.filter(o => o.type === 'stadt:cafetisch').length, 2);
  assert.ok(PS.Sim.findObj(S, 'stadt:wartebank'));
  g.check();
});

test('Die alte Bäckerei wird genau einmal ergänzt, Umbauten werden respektiert', () => {
  const g = H.game({ packs: ['stadt'] });
  const { PS, S } = g;
  const alt = [216, 248, 292, 324];
  const objekte = ['knettisch', 'backofen', 'vitrine', 'cafetisch'].map(k => PS.Sim.findObj(S, 'stadt:' + k));
  PS.World.removeObject(S, 'stadt:familientisch');
  PS.World.removeObject(S, 'stadt:wartebank');
  objekte.forEach((o, i) => { o.x = alt[i]; });
  objekte[3].x = 362;
  const laden = PS.Packs.def('stadt').loaded;
  laden(S);
  assert.equal(objekte[3].x, 362);
  assert.equal(S.objects.filter(o => o.type === 'stadt:cafetisch').length, 1);
  objekte[3].x = 324;
  laden(S);
  laden(S);
  assert.equal(S.objects.filter(o => o.type === 'stadt:cafetisch').length, 2);
  assert.equal(S.objects.filter(o => o.id === 'stadt:wartebank').length, 1);
  assert.deepEqual(objekte.map(o => o.x), [212, 236, 266, 326]);
  g.check();
});

test('Vier Nachbarn haben vier Bettplätze und stehen getrennt', () => {
  const g = H.game({ packs: ['nachbarn'] });
  const { PS, S } = g;
  const n = PS.Packs.api('nachbarn');
  n.waehlen(S, 'familie');
  const bewohner = n.bewohner(S);
  assert.equal(new Set(bewohner.map(c => c.x)).size, bewohner.length);
  for (let i = bewohner.length; i < 4; i++) PS.Life.spawn(S, n.wuerfeln(S, 'kind'), { loc: 'nachbarn', level: 0, x: 122 + i * 18 });
  PS.Packs.def('nachbarn').loaded(S);
  PS.Packs.def('nachbarn').loaded(S);
  const betten = S.objects.filter(o => o.loc === 'nachbarn' && PS.World.hasTag(o, 'bett'));
  assert.equal(betten.reduce((zahl, o) => zahl + PS.R.types[o.type].use.slots.length, 0), 4);
  g.check();
});

test('Bilderbuch, Sammlung und spielbare Kartenrunde', () => {
  const g = H.game({ packs: ['grosseltern', 'buecherei'] });
  const { PS, S } = g;
  let tafel;
  PS.UI.panel.open = p => { tafel = p; return true; };
  const grabung = ding(g, 'buecherei:ausgrabung');
  for (let i = 0; i < 4; i++) tippen(g, grabung);
  assert.equal(PS.Packs.def('buecherei').save.sanitize(S.ext.buecherei).vitrine, 15);
  const sessel = ding(g, 'buecherei:sessel');
  tippen(g, sessel);
  assert.equal(tafel.tabs[0].items.length, 4);
  tafel.tabs[0].items[3].tap();
  assert.equal(sessel.state._folge, 3);
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, H.VIEW);
  for (const it of tafel.tabs[0].items) it.draw(PS.Art, 5, 5, 48, 44);
  PS.R.render.find(h => h.id === 'buecherei:vitrine').draw(PS.Art, S);
  tippen(g, ding(g, 'grosseltern:memorytisch'));
  const karten = tafel.tabs[0].items;
  assert.equal(karten.length, 6);
  for (let i = 0; i < 6; i++) {
    for (let j = i + 1; j < 6; j++) {
      karten[i].tap(); karten[j].tap();
      karten[i].draw(PS.Art, 5, 5, 48, 44);
    }
  }
  assert.equal(S.ext.grosseltern.spiele, 1);
  assert.equal(cc.counts.nan, 0);
  g.check();
});
