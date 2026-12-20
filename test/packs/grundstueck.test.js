'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const ORT = 'grundstueck:landhaus';
const json = v => JSON.parse(JSON.stringify(v));
function spiel(packs=['grundstueck']) {
  const g=H.game({packs,seed:8});
  const {PS,S}=g, a=PS.Packs.api('grundstueck');
  PS.Haushalt.setModus(S,'lebensgeschichte');
  return {g,PS,S,a};
}
const mobel = S => S.objects.filter(o=>o.loc===ORT&&o.type!=='grundstueck:baubrett');
const betten = (PS,S) => mobel(S).filter(o=>PS.World.hasTag(o,'bett'));

test('Grundstück ist ein eigener wirklicher Ort und nur im Lebensmodus bebaubar', ()=>{
  const g=H.game({packs:['grundstueck','geld']});
  const {PS,S}=g, a=PS.Packs.api('grundstueck'), balance=PS.Wallet.balance(S);
  assert.ok(PS.Loc.get(ORT));
  assert.equal(PS.Haushalt.erweitert(S),false);
  assert.equal(a.vorlage(S,'klein'),false);
  assert.equal(a.oeffnen(S),false);
  assert.equal(PS.Loc.canEnter(S,S.chars[0],ORT),false);
  assert.equal(PS.Wallet.balance(S),balance);
  assert.ok(!S.objects.some(o=>o.type==='grundstueck:baubrett'));
  PS.Haushalt.setModus(S,'lebensgeschichte');
  assert.ok(S.objects.some(o=>o.type==='grundstueck:baubrett'&&o.loc===ORT));
  assert.equal(PS.Loc.canEnter(S,S.chars[0],ORT),true);
  assert.equal(a.istEigen(S,ORT),false);
  assert.equal(a.istEigen(S,'zuhause'),true);
  assert.equal(a.istEigen(S,'nachbarn'),false);
  assert.equal(a.vorlage(S,'klein'),true);
  g.run(8);
  assert.equal(a.istEigen(S,ORT),true);
  assert.ok(PS.Haushalt.wohnorte(S).includes(ORT));
  PS.Haushalt.setModus(S,'puppenstube');
  assert.equal(a.planen(S,5,'atelier'),false);
  assert.equal(a.gestalten(S,'fassade','rot'),false);
  assert.equal(PS.Loc.canEnter(S,S.chars[0],ORT),true,'Spielweisenwechsel schließt fertiges Haus nicht aus');
  assert.equal(PS.Wallet.balance(S),balance-6);
  assert.equal(a.daten(S).fertig,true);
  g.check();
});

test('Alle sechs Hausvorlagen besitzen sichere Möbel, Betten, Wege und Gartenflächen',()=>{
  for (const typ of ['klein','familie','villa','bauernhaus','landhaus','stadtwohnung']) {
    const {g,PS,S,a}=spiel();
    const alt=S.objects.map(o=>o.id);
    assert.equal(a.vorlage(S,typ),true,typ);
    assert.equal(a.daten(S).bau.ziel.typ,typ);
    assert.equal(a.vorlage(S,typ),false,'kein zweiter Bau');
    assert.equal(a.fertigBauen(S),true,typ);
    assert.equal(a.daten(S).typ,typ);
    assert.equal(a.daten(S).module.length,6);
    assert.ok(a.wohnorte(S).includes(ORT),typ);
    assert.ok(betten(PS,S).length>=2,typ);
    const slots=betten(PS,S).reduce((n,o)=>n+PS.R.types[o.type].use.slots.length,0);
    assert.equal(slots,['klein','stadtwohnung'].includes(typ)?4:7,typ+' Schlafplätze');
    for (const t of ['fridge','stove','toilet','tub','sink','toybox']) assert.ok(mobel(S).some(o=>o.type===t),typ+' '+t);
    for (const o of mobel(S)) {
      const t=PS.R.types[o.type];
      assert.equal(a.platzErlaubt(S,ORT,o.level,o.x,t.w,t.place),true,o.type);
      assert.ok(PS.World.isFree(ORT,o.level,o.x,t.w,S,o.id,t),o.type+' kollidiert');
    }
    assert.ok(alt.every(id=>S.objects.some(o=>o.id===id)),'alle Originalmöbel erhalten');
    assert.deepEqual(json(a.gartenFlaechen(S,ORT)),[{loc:ORT,level:0,x0:410,x1:620}]);
    assert.ok(a.gartenFlaechen(S,'zuhause').some(f=>f.x1-f.x0>=150));
    assert.equal(a.daten(S,'zuhause'),null);
    const d=a.daten(S);d.module[0].art='fremd';
    assert.notEqual(a.daten(S).module[0].art,'fremd','interne Pläne nicht durch Fremdpacks änderbar');
    const f=g.draw('state',{view:{loc:ORT,camX:0,viewW:640}});
    assert.equal(f.nan,0); assert.equal(f.rngCalls,0); assert.ok(f.fillRect>100);
    assert.deepEqual(json(PS.Packs.errors()),[]);
    g.check();
  }
});

test('Geld, Bauzeit und Grundriss überstehen Speichern und Laden ohne Doppelzahlung',()=>{
  let {g,PS,S,a}=spiel(['grundstueck','geld']);
  const balance=PS.Wallet.balance(S);
  assert.ok(PS.Wallet.enabled(S));
  assert.equal(a.vorlage(S,'villa'),false);
  assert.equal(PS.Wallet.balance(S),balance);
  PS.Wallet.earn(S,12);
  assert.equal(a.vorlage(S,'villa'),true);
  const bezahlt=PS.Wallet.balance(S);
  assert.equal(bezahlt,balance+12-15);
  g.run(2);
  const rest=a.daten(S).bau.rest;
  assert.ok(rest>0&&rest<7);
  assert.equal(mobel(S).length,0);
  g=g.reload();PS=g.PS;S=g.S;a=PS.Packs.api('grundstueck');
  assert.equal(PS.Wallet.balance(S),bezahlt);
  assert.ok(Math.abs(a.daten(S).bau.rest-rest)<.05);
  g.run(8);
  assert.equal(a.daten(S).fertig,true);
  assert.equal(a.daten(S).bau,null);
  const ids=mobel(S).map(o=>o.id);
  assert.equal(new Set(ids).size,ids.length);
  assert.equal(a.gestalten(S,'fassade','blau'),true);
  assert.equal(a.gestalten(S,'dach','gruen'),true);
  assert.equal(a.gestalten(S,'garten','gewaechshaus'),true);
  assert.equal(a.gestalten(S,'wand','rosa',0),true);
  assert.equal(a.gestalten(S,'boden','holz',0),true);
  assert.equal(a.gestalten(S,'fenster',false,0),true);
  assert.equal(a.gestalten(S,'tuer',false,0),true);
  const plan=json(a.daten(S));
  const r=g.reload(), b=r.PS.Packs.api('grundstueck');r.run(8);
  assert.deepEqual(json(b.daten(r.S)),plan);
  assert.deepEqual(json(mobel(r.S).map(o=>o.id)),json(ids));
  assert.equal(r.PS.Wallet.balance(r.S),bezahlt);
  r.check();
});

test('Umbau verweigert ungeeignete Gegenstände; während des Baus abgelegte Möbel werden nie gelöscht',()=>{
  const {g,PS,S,a}=spiel(['grundstueck','geld']);PS.Wallet.earn(S,10);
  assert.equal(a.vorlage(S,'familie'),true);assert.equal(a.fertigBauen(S),true);
  const before=PS.Wallet.balance(S);
  assert.equal(a.planen(S,0,'terrasse'),false,'Küche darf ihre Möbel nicht verlieren');
  assert.equal(a.platzErlaubt(S,ORT,0,45,16,'aussen'),false);
  assert.equal(a.platzErlaubt(S,ORT,1,274,30,'aussen'),true);
  assert.equal(a.platzErlaubt(S,ORT,0,400,16,'innen'),false);
  assert.equal(a.platzErlaubt(S,ORT,0,139,16,'beides'),false,'nicht über Raumgrenzen');
  assert.equal(a.planen(S,5,'atelier'),true);
  const o=PS.World.addObject(S,{type:'swing',loc:ORT,level:1,x:274});
  assert.ok(o);
  assert.equal(a.fertigBauen(S),false,'neues Gerät verhindert unpassenden Raum');
  assert.equal(a.daten(S).module[5].art,'terrasse');
  assert.equal(PS.Wallet.balance(S),before,'abgebrochener Bau zurückerstattet');
  assert.ok(S.objects.some(k=>k===o));
  assert.equal(PS.World.removeObject(S,o.id),true);
  assert.equal(a.planen(S,5,'atelier'),true);g.run(5);
  assert.equal(a.daten(S).module[5].art,'atelier');
  assert.ok(mobel(S).some(o=>o.type==='easel'&&o.level===1&&o.x>=264));
  assert.equal(PS.Wallet.balance(S),before-2);
  g.check();
});

test('Ein ganzer Haushalt reist zum gebauten Haus und nutzt dort tatsächlich ein Bett',()=>{
  const {g,PS,S,a}=spiel();
  assert.equal(a.vorlage(S,'familie'),true);assert.equal(a.fertigBauen(S),true);
  assert.equal(PS.Haushalt.umziehen(S,'zuhause',ORT),true);
  assert.ok(S.chars.every(c=>PS.Life.homeOf(c)===ORT));
  g.run(40);
  assert.ok(S.chars.every(c=>PS.Life.locOf(c)===ORT),'alle tatsächlich eingetroffen');
  const c=S.chars[0];for(const k of Object.keys(c.needs))c.needs[k]=100;
  c.needs.energy=12;c.cmdT=100;
  let slept=false;
  for(let i=0;i<240;i++) {g.run(.25);if(c.use&&betten(PS,S).some(b=>b.id===c.use.objId)){slept=true;break;}}
  assert.ok(slept,'Figur erreicht über die Treppe ein wirklich benutzbares Bett');
  g.check();
});

test('Baubrett und Bildtafel funktionieren mit echten Eingaben, Stilwahl bleibt sichtbar',()=>{
  const {g,PS,S,a}=spiel();
  Object.assign(PS.view,{camX:0,viewW:352,H:216,extra:0});PS.UI.reset();
  PS.UI.showLocation(ORT,{instant:true});
  const schild=S.objects.find(o=>o.type==='grundstueck:baubrett');
  PS.Sim.Cmd.tapObj(S,schild);
  assert.ok(PS.UI.panel.isOpen('grundstueck:bauplan'));
  const click=(x,y)=>{PS.UI.input.down(x,y);PS.UI.input.up(x,y);};
  PS.UI.update(.5);let p=PS.UI.layout().panel;
  click(p.tilesX+20,p.tileY+20);
  assert.equal(a.daten(S).bau.ziel.typ,'klein');
  g.run(8);assert.ok(a.oeffnen(S));assert.equal(PS.UI.panel.state().tab,1);
  PS.UI.update(.5);p=PS.UI.layout().panel;
  click(p.tabsX+2*20+7,p.tabY+6);assert.equal(PS.UI.panel.state().tab,2);
  PS.UI.update(.5);p=PS.UI.layout().panel;click(p.tilesX+20,p.tileY+20);
  assert.equal(a.daten(S).fassade,'sand');assert.ok(PS.UI.panel.isOpen('grundstueck:bauplan'));
  PS.UI.update(.5);p=PS.UI.layout().panel;click(p.tabsX+20+7,p.tabY+6);
  PS.UI.update(.5);p=PS.UI.layout().panel;click(p.tilesX+20,p.tileY+20);
  assert.ok(PS.UI.panel.isOpen('grundstueck:raum'));
  PS.UI.update(.5);p=PS.UI.layout().panel;click(p.tabsX+20+7,p.tabY+6);
  PS.UI.update(.5);p=PS.UI.layout().panel;const wand=a.daten(S).module[3].wand;click(p.tilesX+20,p.tileY+20);
  assert.notEqual(a.daten(S).module[3].wand,wand);
  assert.equal(PS.UI.panel.state().tab,1);
  const ctx=PS.Debug.countingContext();PS.Render.frame(ctx,S,PS.view);
  assert.equal(ctx.counts.nan,0);assert.deepEqual(json(PS.Packs.errors()),[]);g.check();
});
