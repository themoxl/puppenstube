'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const H=require('../helpers/harness');
const ID='landschaft', N=(s)=>ID+':'+s, ORT=N('dorf');
function fixture(extra, x) {
  const g=H.game({packs:[ID,...(extra||[])],seed:14}), {PS,S}=g, api=PS.Packs.api(ID);
  const c=PS.Life.spawn(S,{stage:'erwachsen'},{loc:ORT,level:0,x:x||35});
  assert.ok(c);
  function obj(name){const o=PS.Sim.findObj(S,N(name));assert.ok(o,name);return o;}
  function use(name,seconds) {
    const o=obj(name);
    c.x=o.x+Math.floor(PS.R.types[o.type].w/2); c.y=PS.Loc.get(ORT).floorY(0);
    c.mode='idle'; assert.ok(PS.Sim.Cmd.use(S,c,o),name); g.run(seconds||12);
  }
  return {g,PS,S,api,c,obj,use};
}

test('genau ein Ort; sieben erkennbare, erreichbare Stationen ohne HUD-Platz',()=>{
  const {g,PS,S,api}=fixture();
  assert.deepEqual(JSON.parse(JSON.stringify(PS.Packs.errors())),[]);
  assert.ok(PS.Loc.list().includes(ORT)); assert.equal(PS.Loc.groupOf(ORT),ORT);
  assert.equal(PS.Loc.get(ORT).levels.length,1);
  assert.equal(PS.Loc.get(ORT).width,760); assert.equal(api.stationen(S).length,7);
  assert.ok(PS.R.ui.buttons.every(b=>!b.id.startsWith(ID+':')));
  for (const o of api.stationen(S)){
    const r=PS.Loc.of(o).objRect(o);
    assert.ok(r.x>=0&&r.x+r.w<=760);
    assert.ok(PS.R.types[o.type].use.slots.length>0);
    const d=g.draw(o.type); assert.equal(d.nan,0); assert.equal(d.rngCalls,0);
    assert.ok(d.fillRect>3&&d.fillRect<=120);
  }
  for(const tag of [0,8,16,24]) {
    S.day=tag;S.seasonOffset=0;
    for (const camX of [0,350]) {
      const d=g.draw('state',{view:{loc:ORT,camX,viewW:410}});
      assert.equal(d.nan,0); assert.equal(d.rngCalls,0); assert.ok(d.fillRect>100);
    }
  }
  g.check();
});

test('Familie reist über echte Ortsreise gemeinsam ins Dorf',()=>{
  const g=H.game({packs:[ID],seed:4}), {PS,S}=g;
  assert.ok(PS.Loc.travelGroup(S,['mama','papa','kind'],ORT,{fromUser:true}));
  g.run(18);
  for(const id of ['mama','papa','kind']) assert.equal(PS.Sim.findChar(S,id).loc,ORT);
  assert.equal(PS.Packs.api(ID).stationen(S).length,7); g.check();
});

test('Wanderung läuft über echte Etappen; Baden und Picknick werden beendet',()=>{
  const {g,PS,S,api,c,obj,use}=fixture([],45), events=[];
  let angekommen=null;
  PS.on(N('aktivitaet'), e=>{if(e.c===c){events.push(e.art);if(e.art==='wandern')angekommen=c.x;}});
  c.needs.fun=20;
  assert.ok(PS.Sim.Cmd.use(S,c,obj('wegweiser')));
  g.run(4); assert.equal(api.daten(S).wanderungen,0,'nicht beim Antippen belohnen');
  g.run(35); assert.equal(api.daten(S).wanderungen,1);
  assert.ok(angekommen>=248&&angekommen<=292,'Wanderung ans Seeufer geliefert');
  use('badesteg',10); use('picknick',10);
  assert.ok(events.includes('wandern'));assert.ok(events.includes('baden'));assert.ok(events.includes('picknick'));
  g.check();
});

test('Obstwiese erntet echte Früchte im Sommer/Herbst, Tagesmenge und Speicher bleiben begrenzt',()=>{
  const {g,PS,S,api,c,obj}=fixture([],437);
  S.day=8; S.seasonOffset=0; // Sommer
  c.x=20;assert.equal(api.ernte(S,c,obj('obstkorb')),false,'keine Fern-Ernte');c.x=437;
  for(let i=0;i<4;i++){
    assert.ok(api.ernte(S,c,obj('obstkorb'))); assert.equal(c.item,N('apfel'));
    assert.ok(PS.Sim.take(S,c));
  }
  assert.equal(api.ernte(S,c,obj('obstkorb')),false);
  assert.equal(api.daten(S).obstHeute,4);
  assert.equal(api.daten(S).geerntet,4);
  const r=g.roundtrip(), a=r.PS.Packs.api(ID), rc=r.PS.Sim.findChar(r.S,c.id), ro=r.PS.Sim.findObj(r.S,N('obstkorb'));
  assert.equal(a.ernte(r.S,rc,ro),false,'kein Neu-Laden für kostenlosen Nachschub');
  r.S.day=9; assert.ok(a.ernte(r.S,rc,ro));
  assert.ok(r.PS.Sim.take(r.S,rc)); r.S.day=24; // Winter
  assert.equal(a.ernte(r.S,rc,ro),false); assert.equal(rc.item,null);
  r.check();
});

test('Markt verbraucht eine echte Handware oder ein Gartenprodukt genau einmal; kein Geld bei Wiederholung',()=>{
  const {g,PS,S,api,c,obj}=fixture(['garten','geld'],570), o=obj('marktstand');
  assert.ok(PS.Wallet.enabled(S));
  assert.ok(PS.Sim.give(S,c,N('apfel')));
  let vorher=PS.Wallet.balance(S);
  assert.equal(api.verkauf(S,c,o,'hand',N('apfel')),false,'keine Verkäufe im Kindermodus');
  assert.equal(PS.Wallet.balance(S),vorher);
  PS.Haushalt.setModus(S,'lebensgeschichte');
  const wert=PS.Wallet.value(S,N('apfel'),c);
  assert.ok(api.verkauf(S,c,o,'hand',N('apfel')));
  assert.equal(c.item,null); assert.equal(PS.Wallet.balance(S),vorher+wert);
  assert.equal(api.verkauf(S,c,o,'hand',N('apfel')),false);
  S.ext.garten.vorrat.moehre=1;
  vorher=PS.Wallet.balance(S);
  assert.ok(api.verkauf(S,c,o,'garten','garten:moehre'));
  assert.equal(PS.Packs.api('garten').vorrat(S).moehre,undefined);
  assert.ok(PS.Wallet.balance(S)>vorher);
  assert.equal(api.verkauf(S,c,o,'garten','garten:moehre'),false);
  const r=g.roundtrip(), a=r.PS.Packs.api(ID);
  assert.equal(a.daten(r.S).verkauft,2);r.check();
});

test('Herbstfest ist freiwillig, zeigt tatsächliches Tanzen und zählt pro Tag genau einmal',()=>{
  const {g,PS,S,api,obj,use}=fixture([],705), events=[];
  S.day=16;S.seasonOffset=0;
  PS.on(N('fest'),e=>events.push(e.art));
  assert.equal(api.aktuelleFestart(S),'erntefest');
  assert.equal(api.daten(S).feste,0);
  use('festplatz',13);
  assert.ok(events.includes('erntefest'));
  assert.equal(api.daten(S).feste,1);
  use('festplatz',13);assert.equal(api.daten(S).feste,1);
  assert.equal(api.daten(g.roundtrip().S).fest,'erntefest');
  g.check();
});

test('Markt per Laufauftrag und mit echtem Hoflager: keine Fernverkäufe oder mehrfachen Einnahmen',()=>{
  const {g,PS,S,api,c,obj}=fixture(['landwirtschaft','geld','garten'],35), o=obj('marktstand');
  PS.Haushalt.setModus(S,'lebensgeschichte');
  assert.ok(PS.Sim.give(S,c,N('apfel')));
  const before=PS.Wallet.balance(S),value=PS.Wallet.value(S,N('apfel'),c);
  assert.equal(api.verkauf(S,c,o,'hand',N('apfel')),false);
  assert.equal(PS.Wallet.balance(S),before);
  assert.ok(PS.Sim.Cmd.use(S,c,o));
  g.run(45);assert.equal(c.item,null);assert.equal(api.daten(S).verkauft,1);
  assert.equal(PS.Wallet.balance(S),before+value);
  c.x=570;c.mode='idle';
  const key='landwirtschaft:apfel', farm=PS.Packs.api('landwirtschaft');
  S.ext.landwirtschaft.lager.zuhause={[key]:2}; // bestehender, gelagerter Hofbestand
  const v=api.marktWaren(S,c).find(w=>w.quelle==='landwirtschaft'&&w.type===key);
  assert.equal(v.n,2);
  S.selectedId=c.id;PS.UI.showLocation(ORT);
  PS.Sim.Cmd.tapObj(S,o); assert.ok(PS.UI.panel.isOpen(N('markt')),'sichtbare Verkaufsauswahl');
  PS.UI.panel.close();
  assert.equal(api.verkauf(S,c,Object.assign({},o),'landwirtschaft',key),false,'kein Phantomstand');
  const k=PS.Wallet.value(S,key,c), prior=PS.Wallet.balance(S);
  assert.ok(api.verkauf(S,c,o,'landwirtschaft',key));assert.equal(farm.ernteVorrat(S)[key],1);
  assert.ok(api.verkauf(S,c,o,'landwirtschaft',key));assert.equal(farm.ernteVorrat(S)[key],undefined);
  assert.equal(api.verkauf(S,c,o,'landwirtschaft',key),false);
  assert.equal(PS.Wallet.balance(S),prior+2*k);g.check();
});

test('Pack abschalten und wiederherstellen erhält Dorfzustand; freies Spielen bleibt stabil',()=>{
  const {g,PS,S,api,c,obj}=fixture([],437);
  S.day=8;S.seasonOffset=0;assert.ok(api.ernte(S,c,obj('obstkorb')));
  const off=g.reload({packs:[]});
  assert.equal(off.PS.Loc.get(ORT),null);
  const on=off.reload({packs:[ID]});
  assert.equal(on.PS.Packs.api(ID).daten(on.S).geerntet,1);
  on.fuzz(40);
  on.check();
});
