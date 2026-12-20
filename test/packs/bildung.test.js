'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');

const ID = 'bildung', T = ID + ':kursplan';
const spiel = (packs = [ID, 'kita', 'buecherei']) => H.game({ packs, seed: 1 });
const api = (g) => g.PS.Packs.api(ID);
const char = (g, id) => g.PS.Sim.findChar(g.S, id);
const obj = (g, id) => g.PS.Sim.findObj(g.S, id);
const leben = (g) => assert.equal(g.PS.Haushalt.setModus(g.S, 'lebensgeschichte'), true);
function wartet(g, bedingung, max = 80) {
  for (let t = 0; t < max; t++) { if (bedingung()) return; g.run(1); }
  assert.ok(bedingung(), 'Aktion wurde nicht beendet');
}
function reise(g, c, loc) {
  assert.equal(g.PS.Loc.travel(g.S, c, loc, { fromUser: true }), true);
  wartet(g, () => c.loc === loc && c.mode !== 'travel');
}
function stunde(g, c, plan, id) {
  const vor = api(g).fortschritt(c, id);
  assert.equal(api(g).waehlen(g.S, c, plan, id), true);
  assert.equal(api(g).fortschritt(c, id), vor, 'Auswahl allein gibt keinen Fortschritt');
  wartet(g, () => api(g).fortschritt(c, id) === vor + 1);
}

test('Kurspläne ergänzen bestehende Orte ohne Kollisionen oder zusätzliche Orte', () => {
  const g = spiel(), PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.equal(PS.Packs.errors().length, 0);
  assert.equal(PS.Packs.def(ID).locations, undefined);
  for (const id of ['schulplan','biblio-plan']) {
    const o = obj(g, ID + ':' + id);
    assert.ok(o && o.type === T);
    assert.equal(PS.World.isFree(o.loc, o.level, o.x, PS.R.types[T].w, g.S, o.id, T), true);
  }
  assert.equal(g.draw(T).nan, 0);
  assert.ok(g.draw(T).fillRect > 0);
});

test('Kurswahl ist im alten Kindermodus deaktiviert und in der Lebensgeschichte altersgerecht', () => {
  const g = spiel([ID]), PS = g.PS, c = char(g,'kind'), a = char(g,'mama');
  const plan = PS.World.addObject(g.S, { type: T, loc: 'zuhause', level: 0, x: 90 });
  assert.ok(plan);
  const b = api(g);
  assert.equal(b.waehlen(g.S,c,plan,'schule'), false);
  assert.equal(b.tafel(g.S,c,plan), null);
  assert.deepEqual(Array.from(b.qualifikationen(c)), []);
  assert.equal(c.ext[ID], undefined);
  leben(g);
  assert.equal(b.waehlen(g.S,c,plan,'studium'), false);
  assert.equal(b.waehlen(g.S,c,plan,'ausbildung'), false);
  assert.equal(b.waehlen(g.S,a,plan,'schule'), false);
  const kindKarten = b.tafel(g.S,c,plan).tabs.flatMap((t) => t.items.map((it) => it.id));
  const grossKarten = b.tafel(g.S,a,plan).tabs.flatMap((t) => t.items.map((it) => it.id));
  assert.ok(kindKarten.includes(ID+':schule') && !kindKarten.includes(ID+':studium'));
  assert.ok(grossKarten.includes(ID+':studium') && !grossKarten.includes(ID+':schule'));
  assert.equal(b.waehlen(g.S,a,plan,'toString'), false);
  assert.equal(b.waehlen(g.S,a,plan,'__proto__'), false);
});

test('Antippen öffnet echte Bildkarten mit Fortschritt, beim Wechsel in die Puppenstube geht der Dialog zu', () => {
  const g=spiel([ID]), PS=g.PS, c=char(g,'kind');
  const plan=PS.World.addObject(g.S,{type:T,loc:'zuhause',level:0,x:95});
  g.S.selectedId=c.id;
  PS.Sim.Cmd.tapObj(g.S,plan);
  assert.equal(PS.UI.panel.isOpen(ID+':kurse'),false);
  leben(g);
  PS.Sim.Cmd.tapObj(g.S,plan);
  assert.equal(PS.UI.panel.isOpen(ID+':kurse'),true);
  const b=api(g), cards=b.tafel(g.S,c,plan).tabs.flatMap(t=>t.items);
  const ctx=PS.Debug.countingContext();
  PS.Art.begin(ctx,H.VIEW);
  for (const card of cards) card.draw(PS.Art,10,10,48,44);
  assert.equal(ctx.counts.nan,0);
  assert.ok(ctx.counts.fillRect>0);
  assert.equal(c.ext[ID],undefined,'Zeichnen verändert keine Daten');
  PS.Haushalt.setModus(g.S,'puppenstube');
  assert.equal(PS.UI.panel.isOpen(ID+':kurse'),false);
});

test('Schul-AG: Kurskarte startet Lernweg, Malen im Atelier zählt und Abschluss erscheint genau einmal', () => {
  const g = spiel(), PS = g.PS, c = char(g,'kind'); leben(g);
  reise(g,c,'kita:schule');
  const plan = obj(g,ID+':schulplan'), b = api(g), ereignisse = [];
  PS.on('lebensabschnitt', (e) => ereignisse.push(e));
  const karte = b.tafel(g.S,c,plan).tabs[0].items.find((it) => it.id === ID+':kunst');
  assert.ok(karte && karte.tap(g.S));
  assert.equal(b.fortschritt(c,'kunst'),0);
  wartet(g, () => b.fortschritt(c,'kunst') === 1);
  const mal = obj(g,'kita:kunst');
  assert.ok(mal && PS.Sim.Cmd.use(g.S,c,mal));
  wartet(g, () => b.fortschritt(c,'kunst') === 2);
  stunde(g,c,plan,'kunst');
  assert.equal(b.abgeschlossen(c,'kunst'),true);
  assert.equal(b.aktiv(c),null);
  assert.deepEqual(Array.from(b.qualifikationen(c)),['kunst']);
  assert.equal(ereignisse.length,1);
  assert.equal(ereignisse[0].art,'kursabschluss');
  assert.equal(ereignisse[0].other.kurs,'kunst');
  assert.equal(b.waehlen(g.S,c,plan,'kunst'),false);
  assert.equal(ereignisse.length,1);
});

test('Studium: unterbrochene Übung und Moduswechsel zählen nicht; Fortschritt überlebt Speichern/Laden', () => {
  let g = spiel(); leben(g);
  let c = char(g,'mama'), plan = obj(g,ID+':biblio-plan'), b = api(g);
  reise(g,c,'buecherei');
  assert.equal(b.waehlen(g.S,c,plan,'studium'),true);
  wartet(g, () => c.mode==='busy' && c.busy.action===ID+':ueben');
  g.PS.Sim.Cmd.goto(g.S,c,0,45);
  assert.equal(b.fortschritt(c,'studium'),0);
  stunde(g,c,plan,'studium');
  assert.equal(b.waehlen(g.S,c,plan,'studium'),true);
  wartet(g, () => c.mode==='busy' && c.busy.action===ID+':ueben');
  g.PS.Haushalt.setModus(g.S,'puppenstube');
  g.run(12);
  assert.equal(b.fortschritt(c,'studium'),1);
  leben(g);
  g = g.reload();
  c = char(g,'mama'); plan = obj(g,ID+':biblio-plan'); b = api(g);
  assert.equal(g.PS.Haushalt.erweitert(g.S),true);
  assert.equal(b.fortschritt(c,'studium'),1);
  assert.equal(b.aktiv(c),'studium');
  for (let i=1;i<6;i++) stunde(g,c,plan,'studium');
  assert.equal(b.abgeschlossen(c,'studium'),true);
  const neu = g.reload();
  assert.deepEqual(Array.from(api(neu).qualifikationen(char(neu,'mama'))),['studium']);
});

test('Alter Spielstand ohne Bildung kann mit neuer Kursstation geladen werden, optionale Packs sind nicht nötig', () => {
  const alt = spiel([]), g = alt.reload({ packs: [ID] });
  const c = char(g,'papa'), b = api(g);
  assert.equal(b.fortschritt(c,'ausbildung'),0);
  assert.equal(b.aktiv(c),null);
  assert.equal(g.PS.Haushalt.erweitert(g.S),false);
  leben(g);
  const plan = g.PS.World.addObject(g.S,{type:T,loc:'zuhause',level:0,x:95});
  assert.ok(plan);
  for (let i=0;i<5;i++) stunde(g,c,plan,'ausbildung');
  assert.deepEqual(Array.from(b.qualifikationen(c)),['ausbildung']);
});
