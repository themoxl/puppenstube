// Eigene Pferde: Besitz, echte Nutzung, Futter, Reisen, Save und Gebäude-Integration.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const ID = 'pferdehaltung', HOME = 'zuhause', FARM = 'bauernhof', LAND = 'grundstueck:landhaus';
const plain = (o) => JSON.parse(JSON.stringify(o));
function spiel(extra = []) {
  const g = H.game({ packs: [ID, ...extra] });
  g.api = g.PS.Packs.api(ID); return g;
}
function start(g, typ = 'pferd', loc = HOME) {
  const { PS, S, api } = g;
  PS.Haushalt.setModus(S, 'lebensgeschichte');
  assert.ok(api.baue(S, loc));
  const stall = api.staelle(S).find((s) => s.loc === loc);
  assert.ok(api.aufnehmen(S, stall.id, ID + ':' + typ, 'Luna', 3));
  const p = api.tiere(S).find((a) => a.stall === stall.id);
  return { p, o: PS.Sim.findObj(S, p.id), c: S.chars.find(c => PS.Life.stage(c) === 'erwachsen'), stall };
}
function bei(g, c, o) {
  g.PS.Sim.cancel(g.S, c);
  Object.assign(c, { loc: o.loc, level: o.level, x: o.x - 5, y: g.PS.Loc.of(o).floorY(o.level), mode: 'idle', route: [], goal: null, autoWait: 99 });
}
function nutzung(g, c, o, art, interrupted = false) {
  bei(g, c, o);
  assert.ok(g.api.aktion(g.S, c, o.id, art));
  const I = g.PS.Sim._internal;
  I.beginUse(g.S, c, o.id, 0, true);
  c.use.t = g.PS.R.types[o.type].use.dur;
  I.finishUse(g.S, c, interrupted);
}
test('Stall und Tier entstehen nur in Lebensgeschichte, auf eigener Freifläche und einmal je Grundstück', () => {
  const g = spiel(), { PS, S, api } = g;
  assert.equal(api.baue(S, HOME), false);
  assert.equal(api.zeigen(S), false);
  const { o, p, stall, c } = start(g);
  assert.equal(o.state.variant, 3);
  assert.equal(PS.R.types[o.type].movable, false);
  assert.ok(PS.Loc.of(o).isOutdoor(o.x, PS.Loc.of(o).floorY(o.level) - 2));
  assert.equal(api.baue(S, HOME), false);
  assert.equal(api.baue(S, FARM), false);
  assert.equal(api.aufnehmen(S, stall.id, ID + ':pony'), false);
  assert.equal(api.tiere(S).length, 1);
  assert.ok(api.benennen(S, p.id, 'Sternchen'));
  assert.ok(api.faerben(S, p.id, 4));
  assert.equal(o.state.variant, 4);
  PS.Haushalt.setModus(S, 'puppenstube');
  assert.equal(api.aktion(S, c, p.id, 'reiten'), false);
  assert.equal(api.zeigen(S), false);
  assert.ok(PS.Sim.findObj(S, p.id));
  assert.equal(api.tiere(S)[0].name, 'Sternchen');
  assert.ok(S.objects.some(x => x.type === 'bauernhof:pony'));
  g.check();
});
test('Reitunterricht und Turnier laufen als echte Pony-Pose; abgebrochene Runde zählt nicht, Hobby bekommt genau eine Übung', () => {
  const g = spiel(['hobbygeschichte']), { PS, S, api } = g, { o, p, c } = start(g);
  bei(g, c, o);
  assert.equal(api.aktion(S, c, o.id, 'wettbewerb'), false);
  const events = [];
  PS.on(ID + ':geritten', e => events.push(e.art));
  nutzung(g, c, o, 'unterricht', true);
  assert.equal(api.tiere(S)[0].unterricht, 0);
  assert.equal(o.state.reiter, 0);
  nutzung(g, c, o, 'unterricht');
  bei(g, c, o); assert.ok(api.aktion(S, c, o.id, 'unterricht'));
  g.run(12);
  assert.equal(api.tiere(S)[0].unterricht, 2);
  nutzung(g, c, o, 'wettbewerb');
  nutzung(g, c, o, 'putzen');
  const r = api.tiere(S)[0];
  assert.equal(r.ritte, 3); assert.equal(r.schleifen, 1); assert.equal(r.pflege, 1);
  assert.deepEqual(events, ['unterricht', 'unterricht', 'wettbewerb']);
  assert.equal(PS.Packs.api('hobbygeschichte').fortschritt(S, c, 'reiten').anzahl, 3);
  assert.ok(api.zeigen(S, p.id));
  const cc = PS.Debug.countingContext(); PS.UI.draw(cc, S, H.VIEW);
  assert.equal(cc.counts.nan, 0);
  assert.deepEqual(plain(PS.Packs.errors()), []);
  g.check();
});
test('Pony ist für Kinder reitbar, Pferd für Erwachsene; Futter wird genau einmal verbraucht', () => {
  const g = spiel(), { PS, S, api } = g, { o, c } = start(g, 'pony');
  bei(g, c, o); assert.equal(api.aktion(S, c, o.id, 'reiten'), false);
  const kind = S.chars.find(c => PS.Life.stage(c) === 'kind');
  nutzung(g, kind, o, 'reiten');
  assert.equal(api.tiere(S)[0].ritte, 1);
  assert.equal(api.vorrat(S), 3);
  nutzung(g, c, o, 'fuettern', true); assert.equal(api.vorrat(S), 3);
  assert.ok(PS.Sim.give(S, c, 'bauernhof:moehre'));
  nutzung(g, c, o, 'fuettern'); assert.equal(c.item, null); assert.equal(api.vorrat(S), 3);
  for (let i = 0; i < 3; i++) nutzung(g, c, o, 'fuettern');
  assert.equal(api.vorrat(S), 0); assert.equal(api.tiere(S)[0].futter, 4);
  bei(g, c, o); assert.equal(api.aktion(S, c, o.id, 'fuettern'), false);
  assert.ok(api.nachkaufen(S)); assert.equal(api.vorrat(S), 3);
  g.check();
});
test('Echter Hofausritt und Heimweg mit derselben Figur und demselben Pferd, ohne Duplikate', () => {
  const g = spiel(), { S, api } = g, { o, c, stall } = start(g);
  bei(g, c, o); assert.ok(api.ausritt(S, c, o.id));
  g.run(20); assert.equal(o.loc, FARM); assert.equal(c.loc, FARM); assert.equal(api.tiere(S)[0].ausritte, 1);
  assert.ok(api.ausritt(S, c, o.id));
  g.run(20); assert.equal(o.loc, HOME); assert.equal(c.loc, HOME); assert.equal(api.tiere(S)[0].ausritte, 2);
  assert.equal(o.x, stall.x + 5);
  assert.equal(S.objects.filter(x => x.id === o.id).length, 1);
  g.check();
});
test('Eigener Stall auf gebautem Landhaus; Save und Packwechsel erhalten beide Tiere und Standorte', () => {
  const g = spiel(['grundstueck', 'landwirtschaft']), { PS, S, api } = g;
  const first = start(g, 'pony');
  const plot = PS.Packs.api('grundstueck');
  assert.equal(api.baue(S, LAND), false);
  assert.ok(plot.vorlage(S, 'bauernhaus')); g.run(45); assert.ok(plot.istEigen(S, LAND));
  const second = start(g, 'pferd', LAND);
  assert.equal(api.staelle(S).length, 2);
  assert.equal(api.aufnehmen(S, second.stall.id, ID + ':pony'), false);
  for (const o of [first.o, second.o]) assert.ok(PS.Loc.of(o).isOutdoor(o.x, PS.Loc.of(o).floorY(o.level) - 2));
  const save = g.roundtrip(); save.check();
  const aus = g.reload({ packs: ['bauernhof', 'grundstueck', 'landwirtschaft'] });
  assert.equal(aus.S.objects.filter(o => o.type.startsWith(ID + ':')).length, 0);
  const wieder = aus.reload({ packs: [ID, 'grundstueck', 'landwirtschaft'] });
  const api2 = wieder.PS.Packs.api(ID);
  assert.deepEqual(plain(api2.tiere(wieder.S)), plain(api.tiere(S)));
  assert.ok(wieder.S.objects.some(o => o.id === second.o.id && o.loc === LAND));
  assert.ok(wieder.S.objects.some(o => o.id === first.o.id && o.loc === HOME));
  wieder.check();
});

test('Pferdefutter nutzt echte Obsternte aus dem Gartenhaus vor gekauftem Futter', () => {
  const g = spiel(['grundstueck', 'landwirtschaft']), { PS, S, api } = g;
  PS.Haushalt.setModus(S, 'lebensgeschichte');
  const plot = PS.Packs.api('grundstueck');
  assert.ok(plot.vorlage(S, 'bauernhaus')); g.run(45); assert.ok(plot.istEigen(S, LAND));
  const { o, c } = start(g, 'pferd', LAND);
  const farm = PS.Packs.api('landwirtschaft');
  assert.ok(farm.bauen(S, LAND, 'gartenhaus'));
  assert.ok(farm.bauen(S, LAND, 'apfel'));
  const tree = S.objects.find(x => x.type === 'landwirtschaft:apfelbaum' && x.loc === LAND);
  const shed = S.objects.find(x => x.type === 'landwirtschaft:gartenhaus' && x.loc === LAND);
  for (let i = 0; i < 180 && tree.state.g < 1; i++) g.run(1);
  assert.ok(farm.ernten(S, tree, null));
  const apple = S.objects.find(x => x.type === 'landwirtschaft:apfel' && x.loc === LAND);
  assert.ok(farm.einlagern(S, shed, apple));
  assert.equal(farm.ernteVorrat(S, LAND)['landwirtschaft:apfel'], 1);
  nutzung(g, c, o, 'fuettern');
  assert.deepEqual(plain(farm.ernteVorrat(S, LAND)), {});
  assert.equal(api.vorrat(S), 3);
  assert.equal(api.tiere(S)[0].futter, 1);
  nutzung(g, c, o, 'fuettern');
  assert.equal(api.vorrat(S), 2);
  g.check();
});
