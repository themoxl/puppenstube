'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const ID = 'vereine';
const js = (x) => JSON.parse(JSON.stringify(x));
function game(packs=[], advanced=true) {
  const g=H.game({packs:[ID,...packs],seed:23});
  if(advanced) g.PS.Haushalt.setModus(g.S,'lebensgeschichte');
  for(const c of g.S.chars)c.autoWait=99;
  return g;
}
const api=(g)=>g.PS.Packs.api(ID);
const by=(g,id)=>g.PS.Haushalt.person(g.S,id);
const first=(g)=>api(g).liste(g.S)[0];
function add(g,type,x=440){const o=g.PS.World.addObject(g.S,{type,loc:'zuhause',level:0,x});assert.ok(o);return o;}
function verwenden(g,c,o,interrupt=false){
  const {PS,S}=g, sim=PS.Sim._internal;
  PS.Sim.cancel(S,c);
  Object.assign(c,{loc:o.loc,level:o.level,x:o.x,mode:'idle',route:[],goal:null,autoWait:99});
  sim.beginUse(S,c,o.id,0,true);assert.ok(c.use,`${c.id} nutzt ${o.type}`);
  c.use.t=PS.R.types[o.type].use.dur;
  sim.finishUse(S,c,interrupt);
}
function create(g,typ,name,ort){const id=api(g).gruenden(g.S,'mama',typ,name,ort);assert.ok(id);return id;}

test('Vereine: nur Lebensgeschichte, explizite Gründung/Mitglieder/Termine, Namen begrenzt, Rollen und persistente IDs',()=>{
  let g=game(['garten','familien-editor'],false),v=api(g);add(g,'garten:beet');
  assert.equal(v.gruenden(g.S,'mama','garten','Gartenfreunde'),null);
  assert.equal(v.familienbuchReiter(g.S),null);
  g.PS.Haushalt.setModus(g.S,'lebensgeschichte');
  assert.equal(v.arten().length,8);
  assert.equal(v.gruenden(g.S,'mama','garten','<script>'),null);
  assert.equal(v.gruenden(g.S,'mama','constructor','Gartenfreunde'),null);
  const id=create(g,'garten','Gartenfreunde');
  assert.equal(first(g).ort,'zuhause');assert.deepEqual(js(first(g).mitglieder),['mama']);
  assert.equal(v.aufnehmen(g.S,id,'papa','kind'),false);
  assert.ok(v.aufnehmen(g.S,id,'mama','papa'));
  assert.ok(v.aufnehmen(g.S,id,'mama','kind'));
  assert.equal(v.aufnehmen(g.S,id,'mama','papa'),false);
  assert.equal(v.termin(g.S,id,'papa',1),false);
  assert.ok(v.termin(g.S,id,'mama',g.PS.Cal.weekday(g.S)));
  assert.equal(v.faellig(g.S,id),true);
  const before=js(first(g));const read=first(g);read.mitglieder.pop();assert.deepEqual(js(first(g)),before);
  g=g.roundtrip();v=api(g);assert.deepEqual(js(first(g)),before);
  g.PS.Haushalt.setModus(g.S,'puppenstube');assert.equal(v.treffenStarten(g.S,id,'mama'),false);assert.equal(v.familienbuchReiter(g.S),null);
  g=g.reload({exclude:[ID]}); assert.equal(g.PS.Packs.api(ID),null);
  g=g.reload({exclude:[]}); v=api(g);assert.deepEqual(js(first(g)),before);
  g.PS.Haushalt.setModus(g.S,'lebensgeschichte');
  assert.equal(v.entfernen(g.S,id,'papa','kind'),false);
  assert.ok(v.entfernen(g.S,id,'mama','kind'));assert.ok(v.verlassen(g.S,id,'mama'));
  assert.equal(first(g).gruender,'papa');assert.deepEqual(js(first(g).mitglieder),['papa']);
  assert.ok(v.aufloesen(g.S,id,'papa'));assert.deepEqual(js(v.liste(g.S)),[]);g.check();
});

test('Landwirtschaftliches Treffen: echte Benutzung und Garten-Ereignisse zählen nur bei zwei Mitgliedern; kein Klickbonus',()=>{
  const g=game(['garten','nachbarsleben']),{PS,S}=g,v=api(g),b=add(g,'garten:beet'),a=by(g,'mama'),p=by(g,'papa');
  const id=create(g,'garten','Gruene Daumen');assert.ok(v.aufnehmen(S,id,a,p));
  const events=[];PS.on('vereine:treffen',e=>events.push(e));
  assert.ok(v.treffenStarten(S,id,a));assert.equal(v.aktiv(S,id).phase,'aktiv');assert.equal(first(g).treffen,0);
  const rel=PS.Life.rel(S,a,p);
  verwenden(g,a,b);assert.equal(first(g).treffen,0);assert.deepEqual(js(v.aktiv(S,id).beteiligt),['mama']);
  // Zweiter Einsatz derselben Person ergibt keine zweite Teilnehmerin.
  verwenden(g,a,b);assert.equal(first(g).treffen,0);
  verwenden(g,p,b,true);assert.equal(first(g).treffen,0);
  verwenden(g,p,b);
  assert.equal(first(g).treffen,1);assert.equal(v.aktiv(S,id),null);assert.equal(events.length,1);
  assert.ok(PS.Life.rel(S,a,p)>=rel+4);
  assert.ok(events[0].ids.includes('mama')&&events[0].ids.includes('papa'));
  assert.ok(PS.Packs.api('nachbarsleben').erinnerungen(S).some(x=>x.art==='vereinstreffen'));
  const r=g.roundtrip();assert.equal(first(r).treffen,1);assert.equal(api(r).aktiv(r.S,id),null);
});

test('Sportverein: echte Gruppenreise, Kindesaufsicht, Abbruch, keine Punkte bei Ankunft/Sitzen',()=>{
  const g=game(['spielplatz','sport']),{PS,S}=g,v=api(g),a=by(g,'mama'),p=by(g,'papa'),k=by(g,'kind');
  const id=create(g,'sport','Ballfreunde','spielplatz');assert.ok(v.aufnehmen(S,id,a,p));
  assert.equal(v.treffenStarten(S,id,a),false,'Kind bleibt nicht allein zurück');
  assert.ok(v.aufnehmen(S,id,a,k));assert.ok(v.treffenStarten(S,id,a));
  assert.equal(v.aktiv(S,id).phase,'reise');assert.equal(first(g).treffen,0);
  for(let i=0;i<100&&v.aktiv(S,id)&&v.aktiv(S,id).phase!=='aktiv';i++)g.run(.5);
  assert.equal(v.aktiv(S,id).phase,'aktiv');assert.equal(a.loc,'spielplatz');assert.equal(p.loc,'spielplatz');assert.equal(k.loc,'spielplatz');
  assert.equal(first(g).treffen,0,'Ankunft allein ist kein Erfolg');
  const bank=S.objects.find(o=>o.id==='spielplatz:bank'),rutsche=S.objects.find(o=>o.id==='spielplatz:rutsche'),wippe=S.objects.find(o=>o.id==='spielplatz:wippe');
  verwenden(g,a,bank);assert.deepEqual(js(v.aktiv(S,id).beteiligt),[],'Sitzen ist kein Sport');
  // Tatsächliche Kletter-/Spielhandlungen aus vorhandenen Objekten, nicht erfundene Event-Zähler.
  verwenden(g,k,rutsche);assert.equal(first(g).treffen,0);
  verwenden(g,p,wippe);assert.equal(first(g).treffen,1);
  // Eine nicht abgeschlossene Vereinsaktion kann bewusst beendet werden und zählt dann nicht.
  for(const c of [a,p,k]){PS.Sim.cancel(S,c);c.mode='idle';}
  assert.ok(v.treffenStarten(S,id,a));assert.ok(v.treffenAbbrechen(S,id,a));assert.equal(v.aktiv(S,id),null);assert.equal(first(g).treffen,1);
  g.check();
});

test('Bildtafel: Gründung über echte Klicks, Familienbuch-Register, Eltern-Einstieg, ohne Datenänderung beim Zeichnen',()=>{
  const g=game(['familien-editor','garten']),{PS,S}=g,v=api(g);add(g,'garten:beet');
  PS.Sim.Cmd.select(S,by(g,'mama'));assert.ok(v.oeffnen(S));assert.equal(PS.UI.panel.state().id,ID+':liste');
  function tap(idx){const p=PS.UI.layout(S).panel,x=p.tilesX+(idx%p.cols)*50+20,y=p.tileY+Math.floor(idx/p.cols)*46+15;PS.UI.input.down(x,y);PS.UI.input.up(x,y);}
  tap(0);assert.equal(PS.UI.panel.state().id,ID+':arten');PS.UI.update(.6);
  tap(3);assert.equal(PS.UI.panel.state().id,ID+':namen');PS.UI.update(.6);
  tap(0);assert.equal(PS.UI.panel.state().id,ID+':detail');assert.equal(first(g).name,'Gartenfreunde');assert.equal(first(g).typ,'garten');
  const before=js(v.liste(S));const rng=PS.U.rngCalls(),cc=PS.Debug.countingContext();PS.UI.draw(cc,S,H.VIEW);assert.equal(cc.counts.nan,0);assert.equal(PS.U.rngCalls(),rng);assert.deepEqual(js(v.liste(S)),before);
  PS.UI.panel.close();const re=v.familienbuchReiter(S);assert.ok(re.items.some(i=>i.id===first(g).id));
  const editor=PS.Packs.api('familien-editor');const buch=editor.buchTafel(S);assert.ok(buch.tabs.some(t=>t.icon===ID+':buch'));
  const entry=PS.R.ui.parentMenu.find(x=>x.id===ID+':oeffnen');assert.ok(entry);assert.equal(entry.run(S),'');assert.equal(PS.UI.panel.state().id,ID+':liste');
  PS.Haushalt.setModus(S,'puppenstube');assert.equal(PS.UI.panel.state(),null);assert.deepEqual(js(v.liste(S)),before);
});

test('Unbekannte Kontakte und ungültige Gruppen werden abgelehnt; Speicher wird sicher begrenzt',()=>{
  const g=game(['garten','nachbarsleben']),{PS,S}=g,v=api(g);add(g,'garten:beet');
  const id=create(g,'garten','Gartenfreunde'),n=PS.Packs.api('nachbarsleben'),gast=n.gast(S,'nachbarsleben:lina','zuhause');assert.ok(gast);
  assert.equal(v.aufnehmen(S,id,'mama',gast),false);PS.Life.bump(S,by(g,'mama'),gast,30);
  assert.ok(v.aufnehmen(S,id,'mama',gast));
  assert.equal(v.ortWaehlen(S,id,'mama','kein-ort'),false);assert.equal(v.termin(S,id,'mama',7),false);
  const raw={next:-5,vereine:[{id:'vereine:v1',typ:'garten',name:'<img>',gruender:'falsch',mitglieder:['mama','mama','papa','__proto__'],treffen:123456,tag:-9},{id:'vereine:v2',typ:'__proto__',mitglieder:['kind']}]};
  const safe=PS.Packs.def(ID).save.sanitize(raw);assert.equal(safe.vereine.length,1);assert.equal(safe.vereine[0].name,'Gartenfreunde');assert.deepEqual(js(safe.vereine[0].mitglieder),['mama','papa']);assert.equal(safe.vereine[0].gruender,'mama');assert.equal(safe.vereine[0].treffen,9999);
});

test('Ballspiel ist erst nach einem tatsächlichen Wurf ein gemeinsames Treffen',()=>{
  const g=game(['sport']),{PS,S}=g,v=api(g),a=by(g,'mama'),p=by(g,'papa');
  add(g,'sport:ball'); const id=create(g,'sport','Ballfreunde','zuhause');assert.ok(v.aufnehmen(S,id,a,p));assert.ok(v.treffenStarten(S,id,a));
  assert.ok(PS.Packs.api('sport').ballspiel(S,a,p,true));assert.equal(first(g).treffen,0);
  for(let i=0;i<80&&first(g).treffen===0;i++)g.run(.5);
  assert.equal(first(g).treffen,1);assert.ok(PS.Packs.api('sport').zaehler(S).wuerfe>0);g.check();
});

test('Dorf: der Wanderverein reist gemeinsam hin; reale Wanderetappen zweier Mitglieder statt Wegweiser-Klick',()=>{
  const g=game(['landschaft']),{PS,S}=g,v=api(g),a=by(g,'mama'),p=by(g,'papa'),k=by(g,'kind'),ort='landschaft:dorf';
  const id=create(g,'wandern','Waldwanderer',ort);assert.ok(v.aufnehmen(S,id,a,p));assert.ok(v.aufnehmen(S,id,a,k));assert.ok(v.treffenStarten(S,id,a));
  for(let i=0;i<100&&v.aktiv(S,id)&&v.aktiv(S,id).phase!=='aktiv';i++)g.run(.5);
  assert.equal(v.aktiv(S,id).phase,'aktiv');const sign=PS.Sim.findObj(S,'landschaft:wegweiser');
  PS.Sim.Cmd.tapObj(S,sign);assert.equal(first(g).treffen,0);
  for (const [c,n] of [[a,1],[p,2]]) {
    PS.Sim.cancel(S,c);c.mode='idle';assert.ok(PS.Sim.Cmd.use(S,c,sign));
    g.run(1);assert.equal(first(g).treffen,0);
    for(let i=0;i<100&&PS.Packs.api('landschaft').daten(S).wanderungen<n;i++)g.run(.5);
    assert.equal(PS.Packs.api('landschaft').daten(S).wanderungen,n);
  }
  assert.equal(first(g).treffen,1);g.check();
});

test('Eigener Obstgarten: zwei reale Pflegehandlungen am vorhandenen Baum ergänzen den Verein; anonyme Ernte zählt nicht',()=>{
  const g=game(['landwirtschaft','garten']),{PS,S}=g,v=api(g),a=by(g,'mama'),p=by(g,'papa');const farm=PS.Packs.api('landwirtschaft');
  for(const o of S.objects.slice())if(o.loc==='zuhause'&&o.level===0&&PS.Loc.of(o).isOutdoor(o.x+PS.R.types[o.type].w/2,PS.Loc.of(o).floorY(0)-5)&&o.type!=='landwirtschaft:tafel')PS.World.removeObject(S,o.id,'test');
  assert.ok(farm.bauen(S,'zuhause','apfel'));assert.ok(farm.bauen(S,'zuhause','heidelbeere'));
  const id=create(g,'garten','Gartenfreunde','zuhause');assert.ok(v.aufnehmen(S,id,a,p));assert.ok(v.treffenStarten(S,id,a));
  const t=S.objects.find(o=>o.type==='landwirtschaft:apfelbaum'),b=S.objects.find(o=>o.type==='landwirtschaft:beerenstrauch');assert.ok(t&&b);
  verwenden(g,a,t);assert.equal(first(g).treffen,0);
  verwenden(g,p,b,true);assert.equal(first(g).treffen,0);
  verwenden(g,p,b);assert.equal(first(g).treffen,1);g.check();
});
