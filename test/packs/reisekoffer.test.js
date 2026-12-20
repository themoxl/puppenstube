'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const AIR = 'freizeitorte:flughafen', HOTEL = 'freizeitorte:hotel';
const start = () => H.game({ packs: 'all', seed: 19, strict: true });
const inhalt = g => g.PS.Packs.api('reisekoffer').inhalt(g.S);
const zuhause = g => g.S.chars.filter(c => g.PS.Life.homeOf(c) === g.PS.Loc.home);
function bis(g, fn, grund) {
  for (let i = 0; !fn() && i < 700; i++) g.run(.1);
  assert.ok(fn(), grund);
}

test('Flughafen auf der Karte, Koffer packen und zurück zur gemeinsamen Reise mit derselben Figur', () => {
  const g = start(), {PS, S} = g;
  const tap = (x,y) => { PS.UI.input.down(x,y); PS.UI.input.up(x,y); PS.UI.update(.5); };
  const panel = () => PS.UI.layout().panel;
  const tile = i => {
    const p = panel();
    assert.ok(i < p.per);
    tap(p.tilesX+(i%p.cols)*50+24, p.tileY+Math.floor(i/p.cols)*46+22);
  };
  Object.assign(PS.view, {viewW:352, H:216, extra:0, scale:1, offX:0, offY:0});
  PS.UI.reset();
  PS.Sim.Cmd.select(S, S.chars[0]);
  const a = PS.UI.layout().karte;
  tap(a.x+a.w/2, a.y+a.h/2);
  const i = PS.UI.karte().tiles.findIndex(t => t.key === AIR);
  assert.ok(i >= 0);
  for (let p = 0; p < Math.floor(i/panel().per); p++) tap(panel().pageNextX+7, panel().pageY+8);
  tile(i%panel().per);
  assert.ok(PS.UI.panel.isOpen('kern:reiseoptionen'));
  tile(4);
  assert.ok(PS.UI.panel.isOpen('reisekoffer:packen'));
  for (const i of [0,1,2,3,2,4]) tile(i);
  assert.ok(PS.UI.panel.isOpen('kern:reiseoptionen'));
  assert.equal(S.selectedId, S.chars[0].id);
  assert.equal(inhalt(g).farbe, 1);
  assert.deepEqual([...inhalt(g).inhalt], ['baer','buch']);
  tile(1);
  assert.ok(PS.UI.panel.isOpen('kern:reisegruppe'));
  g.check().roundtrip();
});

function fliegen() {
  const g = start(), {PS, S} = g;
  PS.Life.spawn(S, {stage:'kind', home:PS.Loc.home}, {loc:PS.Loc.home, x:122, level:0});
  const fam = zuhause(g);
  assert.equal(fam.length, 4);
  for (const c of fam) {
    c.autoWait = 200;
    for (const k in c.needs) c.needs[k] = 90;
  }
  const k = PS.Packs.api('reisekoffer').kartenReiter(S);
  for (const i of [0,1,2,3]) assert.ok(k.items[i].tap(S));
  assert.ok(PS.Loc.travelGroup(S, fam.map(c => c.id), AIR, {fromUser:true}));
  bis(g, () => fam.every(c => c.loc === AIR && !c.travel), 'gemeinsam am Flughafen');
  PS.UI.showLocation(AIR, {instant:true});
  const obj = name => PS.Sim.findObj(S, AIR+'-'+name);
  assert.equal(obj('gepaeck').state.phase, 1, 'Farbe aus dem Koffer übernommen');
  PS.Sim.Cmd.tapObj(S, obj('flugtafel'), 158, 149);
  assert.ok(PS.Sim.Cmd.use(S, fam[0], obj('flugzeug')));
  bis(g, () => PS.UI.mode() === 'freizeitorte:flugreise', 'Einstieg über die Treppe');
  assert.ok(fam.every(c => c.travel?.via === AIR+'-flugzeug' && c.x > 240));
  return g;
}

test('Neuladen mitten im Wolkenflug führt vier Personen und genau einen Koffer zum Ziel', () => {
  const erst = fliegen();
  erst.run(5);
  const g = erst.reload(), {PS,S} = g;
  PS.UI.showLocation(AIR, {instant:true});
  bis(g, () => zuhause(g).every(c => c.loc === HOTEL && !c.travel), 'die Reise geht weiter');
  const d = PS.Packs.api('freizeitorte').datum(S);
  assert.equal(d.unterwegs, undefined);
  assert.equal(d.fracht.length, 1);
  assert.equal(d.fracht[0].ids.length, 4);
  assert.equal(inhalt(g).ziel, HOTEL);
  g.check().roundtrip();
});

test('Familienflug, nach dem Laden am Band auspacken, Hotel und gemeinsamer Strandbesuch', () => {
  const erst = fliegen();
  bis(erst, () => zuhause(erst).every(c => c.loc === HOTEL && !c.travel) && !erst.PS.UI.mode(), 'vier Ankünfte');
  const g = erst.reload(), {PS, S} = g;
  const kit = PS.Packs.api('reisekoffer'), fam = zuhause(g);
  PS.UI.showLocation(HOTEL, {instant:true});
  assert.equal(kit.kartenReiter(S), null);
  assert.equal(inhalt(g).abgeholt, false);
  assert.equal(inhalt(g).ziel, HOTEL);
  PS.emit('worldTapped', { S, loc:HOTEL, x:65, y:92, handled:false });
  assert.ok(PS.UI.panel.isOpen('reisekoffer:packen'));
  assert.equal(inhalt(g).abgeholt, true);
  assert.equal(inhalt(g).farbe, 1);
  const baeren = () => S.objects.filter(o => o.type === 'reisekoffer:baer');
  const baer = () => kit.kartenReiter(S).items[0].tap(S);
  assert.ok(baer());
  assert.equal(baeren()[0].loc, HOTEL);
  assert.ok(baer());
  assert.equal(baeren().length, 0);
  PS.UI.panel.close();
  const gast = fam[0];
  assert.ok(PS.Sim.Cmd.use(S, gast, PS.Sim.findObj(S, HOTEL+'-rezeption')));
  bis(g, () => gast.item === 'freizeitorte:zimmerschluessel', 'Check-in');
  bis(g, () => !gast.item && gast.mode === 'idle', 'Zimmer offen');
  PS.Sim.Cmd.select(S, gast);
  PS.emit('worldTapped', {S, loc:HOTEL, x:595, y:126, handled:false});
  bis(g, () => fam.every(c => c.loc === 'strand' && !c.travel), 'alle vier am Strand');
  assert.ok(baer());
  assert.equal(baeren().length, 1);
  assert.equal(baeren()[0].loc, 'strand');
  assert.deepEqual([...inhalt(g).inhalt], ['ball','buch']);
  g.check().roundtrip();
});
