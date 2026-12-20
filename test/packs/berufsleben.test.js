'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const ID='berufsleben', BOARD=ID+':buero', ACTION=ID+':produktion';
function fixture(opts={}) {
  const g=H.game({seed:12,packs:[ID,'berufe','geld','stadt'],...opts}), {PS,S}=g, api=PS.Packs.api(ID);
  return {g,PS,S,api};
}
function mode(PS,S,v='lebensgeschichte') { assert.ok(PS.Haushalt.setModus(S,v)); }
function addAt(PS,S,stage,home,id) {
  const o=S.objects.find(o=>o.type==='stadt:backofen');
  const c=PS.Life.spawn(S,{id,stage,home},{loc:'stadt',level:o.level,x:o.x+PS.R.types[o.type].w/2});
  assert.ok(c,id); return c;
}
function finish(g,c) {
  for(let i=0;i<120;i++) {
    if(c.busy && c.busy.action===ACTION) { g.run(6.1); return; }
    g.run(0.1);
  }
  assert.fail('Figur hat den Arbeitstisch nicht erreicht');
}
function setup(opts) {
  const f=fixture(opts),{g,PS,S,api}=f;
  mode(PS,S); PS.Settings.set('berufe','arbeit','aus');
  const boss=addAt(PS,S,'erwachsen','zuhause','test-boss'), buyer=addAt(PS,S,'erwachsen',null,'test-buyer');
  assert.ok(api.gruenden(S,boss,'baeckerei'));
  return {...f,boss,buyer};
}
test('Nur Lebensgeschichte: Bürotafel öffnet tatsächliche Bildtafel; optionale Packs sind nicht Pflicht',()=>{
  const {g,PS,S,api}=fixture({packs:[ID]});
  const c=PS.Sim.findChar(S,'mama');
  assert.equal(S.objects.some(o=>o.type===BOARD),false);
  assert.equal(api.gruenden(S,c,'baeckerei'),false);
  assert.equal(api.oeffnen(S),false);
  mode(PS,S);
  const b=S.objects.find(o=>o.type===BOARD);
  assert.ok(b);
  PS.Sim.Cmd.tapObj(S,b);
  assert.equal(PS.UI.panel.state().id,ID+':tafel');
  assert.equal(api.laufbahn(S,c).stufe,0);
  assert.equal(api.gruenden(S,c,'baeckerei'),false);
  assert.equal(g.draw(BOARD).nan,0);
  mode(PS,S,'puppenstube');
  assert.equal(S.objects.some(o=>o.type===BOARD),false);
  assert.equal(PS.UI.panel.state(),null);
  g.check();
});
test('Zwei tatsächlich begonnene und beendete Arbeitstage ergeben eine freiwillige Beförderung',()=>{
  const {g,PS,S,api}=fixture({packs:[ID,'berufe']}); mode(PS,S);
  let c=PS.Sim.findChar(S,'mama'); const jobs=PS.Packs.api('berufe'), ev=[];
  PS.on('lebensabschnitt',e=>ev.push(e.art));
  assert.ok(jobs.setzeBeruf(S,c,'baeckerei'));
  jobs.setzeBeruf(S,PS.Sim.findChar(S,'papa'),null);
  for(const d of [7,8]) {
    S.day=d; S.clock=PS.Cal.at(S,9,0);
    assert.ok(PS.R.actions['berufe:zur_arbeit'].run(S,c));
    for(let i=0;i<60&&!PS.Life.away(S).some(a=>a.rec.id===c.id);i++) g.run(1);
    assert.ok(PS.Life.away(S).some(a=>a.rec.id===c.id));
    assert.ok(jobs.heimholen(S));
    c=PS.Sim.findChar(S,'mama');
    assert.equal(jobs.feierabend(S,c),false);
  }
  const r=api.laufbahn(S,c);
  assert.equal(r.tage,2); assert.equal(r.stufe,1);
  assert.deepEqual(ev,['befoerderung']);
});
test('Eigener Betrieb: echte Produktion bezahlt Material, reale Käufer kaufen begrenzt, Speichern/Laden erhält Bestand',()=>{
  const {g,PS,S,api,boss,buyer}=setup();
  const money=PS.Wallet.balance(S);
  assert.ok(money>=2);
  assert.ok(api.produzieren(S,boss));
  assert.equal(api.produzieren(S,boss),false,'kein zweiter Auftrag');
  assert.equal(api.betrieb(S,boss).bestand,0,'noch keine Ware während der Arbeit');
  finish(g,boss);
  assert.equal(api.betrieb(S,boss).bestand,1);
  assert.equal(PS.Wallet.balance(S),money-2);
  PS.Sim.cancel(S,buyer); buyer.x=boss.x+6; // Kunde steht am Arbeitsplatz, nicht im nächsten Geschäft.
  // Der Käufer ist ein tatsächlich existierender Besucher, nicht ein Kunden-Bild am Tresen.
  assert.equal(api.verkaufen(S,boss,'nicht-da'),false);
  assert.equal(api.verkaufen(S,boss,boss),false);
  assert.ok(api.verkaufen(S,boss,buyer));
  assert.equal(PS.Wallet.balance(S),money+2);
  assert.equal(api.verkaufen(S,boss,buyer),false);
  assert.ok(api.produzieren(S,boss)); finish(g,boss);
  assert.equal(api.verkaufen(S,boss,buyer),false,'ein Besucher kauft pro Tag nur einmal');
  const saved=JSON.parse(JSON.stringify(PS.Save.serialize(S)));
  const r=fixture({save:saved}); const reload=r.api.betrieb(r.S,boss.id);
  assert.equal(reload.bestand,1); assert.equal(reload.bezahlt,1); assert.equal(reload.verkaeufe,1);
  assert.ok(reload.kunden.includes(buyer.id));
  assert.equal(r.PS.Wallet.balance(r.S),money);
  assert.equal(r.api.verkaufen(r.S,boss.id,buyer.id),false);
  r.g.check();
});
test('Mitarbeiter sind erwachsene anwesende Figuren; Lohn nur einmal für vollendete Arbeit; Kind und Gratisbestand ohne Geldexploit',()=>{
  const {g,PS,S,api,boss,buyer}=setup(), o=S.objects.find(o=>o.type==='stadt:backofen');
  const worker=addAt(PS,S,'erwachsen',null,'test-worker'), child=addAt(PS,S,'kind',null,'test-child');
  assert.equal(api.gruenden(S,child,'cafe'),false);
  assert.equal(api.zuweisen(S,boss,child),false);
  assert.ok(api.zuweisen(S,boss,worker));
  const cash=PS.Wallet.balance(S);
  assert.ok(api.produzieren(S,boss,true));
  finish(g,worker);
  assert.equal(api.betrieb(S,boss).bestand,1);
  assert.equal(PS.Wallet.balance(S),cash-3);
  assert.equal(api.verkaufen(S,boss,worker),false,'Mitarbeiter kauft nicht eigene Ware');
  assert.equal(api.verkaufen(S,boss,child),false);
  PS.Settings.set('geld','modus','aus');
  assert.ok(api.produzieren(S,boss)); finish(g,boss);
  assert.equal(api.betrieb(S,boss).bestand,2);
  assert.equal(api.betrieb(S,boss).bezahlt,1);
  PS.Settings.set('geld','modus','sanft');
  PS.Sim.cancel(S,buyer); buyer.x=o.x+10;
  assert.ok(api.verkaufen(S,boss,buyer));
  assert.equal(PS.Wallet.balance(S),cash-3,'kostenlose Ware erzeugt nach Wiedereinschalten kein Geld');
  mode(PS,S,'puppenstube');
  assert.equal(api.produzieren(S,boss),false);
  assert.equal(api.verkaufen(S,boss,buyer),false);
});
test('Abbruch, fehlende Mittel und Moduswechsel während Arbeit kosten nichts und erzeugen keine Ware',()=>{
  const {g,PS,S,api,boss}=setup();
  const money=PS.Wallet.balance(S);
  assert.ok(PS.Wallet.pay(S,money));
  assert.equal(api.produzieren(S,boss),false);
  PS.Wallet.earn(S,2);
  function start() {
    assert.ok(api.produzieren(S,boss));
    for(let i=0;i<120&&!(boss.busy&&boss.busy.action===ACTION);i++) g.run(0.1);
    assert.equal(boss.busy.action,ACTION);
  }
  start(); PS.Sim.cancel(S,boss);
  assert.equal(api.betrieb(S,boss).bestand,0);
  assert.equal(PS.Wallet.balance(S),2);
  start(); mode(PS,S,'puppenstube'); g.run(6.1);
  assert.equal(api.betrieb(S,boss).bestand,0);
  assert.equal(PS.Wallet.balance(S),2);
});

test('Ein in Bildung wirklich absolvierter Kurs wird in der Laufbahn berücksichtigt',()=>{
  const {g,PS,S,api}=fixture({packs:[ID,'berufe','bildung']}); mode(PS,S);
  let c=PS.Sim.findChar(S,'mama'); const jobs=PS.Packs.api('berufe'), b=PS.Packs.api('bildung');
  const plan=PS.World.addObject(S,{type:'bildung:kursplan',loc:'zuhause',level:0,x:90});
  for(let i=0;i<3;i++) {
    assert.ok(b.waehlen(S,c,plan,'kunst'));
    for(let j=0;j<90&&b.fortschritt(c,'kunst')===i;j++) g.run(1);
    assert.equal(b.fortschritt(c,'kunst'),i+1);
  }
  assert.ok(api.laufbahn(S,c).qualifikationen.includes('kunst'));
  jobs.setzeBeruf(S,PS.Sim.findChar(S,'papa'),null);
  assert.ok(jobs.setzeBeruf(S,c,'baeckerei'));
  S.day=7; S.clock=PS.Cal.at(S,9,0);
  assert.ok(PS.R.actions['berufe:zur_arbeit'].run(S,c));
  for(let i=0;i<90&&!PS.Life.away(S).some(a=>a.rec.id===c.id);i++) g.run(1);
  assert.ok(jobs.heimholen(S)); c=PS.Sim.findChar(S,'mama');
  assert.equal(api.laufbahn(S,c).tage,1);
  assert.equal(api.laufbahn(S,c).stufe,1);
});
