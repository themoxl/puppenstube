'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const ID='landwirtschaft', HOME='zuhause', N=s=>ID+':'+s;
const api=g=>g.PS.Packs.api(ID), garden=g=>g.PS.Packs.api('garten');
const js=v=>JSON.parse(JSON.stringify(v));
function game(packs=['landwirtschaft','garten','kochen']) { return H.game({packs,seed:1}); }
function advanced(g) { assert.equal(g.PS.Haushalt.setModus(g.S,'lebensgeschichte'),true); }
function space(g) {
  // In der Testwelt Garten freiräumen wie im Spiel einrichten, damit alle neuen Bauweisen testbar sind.
  const L=g.PS.Loc.get(HOME);
  for(const o of g.S.objects.slice())if(o.loc===HOME&&o.level===0&&L.isOutdoor(o.x+g.PS.R.types[o.type].w/2,L.floorY(0)-5)&&o.type!==N('tafel'))g.PS.World.removeObject(g.S,o.id,'test');
}
function one(g,type) { return g.S.objects.find(o=>o.loc===HOME&&o.type===type); }
function wait(g,fn,max=160){for(let i=0;i<max;i++){if(fn())return true;g.run(1);}return !!fn();}
function build(g,id) { assert.ok(api(g).planBuild(g.S,HOME,id),id+' planbar'); assert.ok(api(g).bauen(g.S,HOME,id),id+' gebaut'); }

test('Registrierung, zeichnende echte Gartenplan-Tafel, Modusgrenze und fehlende optionale Packs',()=>{
  const g=game([ID]);const P=g.PS,S=g.S,a=api(g);
  assert.ok(P.Packs.has(ID));assert.deepEqual(js(P.Packs.errors()),[]);
  assert.equal(a.bauen(S,HOME,'apfel'),false);assert.equal(one(g,N('tafel')),undefined);
  advanced(g);
  assert.ok(one(g,N('tafel')));assert.equal(a.bauen(S,HOME,'beet'),false,'fehlender Gartenpack');
  const o=one(g,N('tafel'));P.Sim.Cmd.tapObj(S,o);
  assert.equal(P.UI.panel.isOpen(N('gartenplan')),true);
  const ctx=P.Debug.countingContext();P.Art.begin(ctx,H.VIEW);
  for(const tab of a.panelSpec(S,HOME).tabs)for(const card of tab.items)card.draw(P.Art,10,10,48,44);
  assert.equal(ctx.counts.nan,0);assert.ok(ctx.counts.fillRect>0);
  assert.equal(P.Haushalt.setModus(S,'puppenstube'),true);assert.equal(P.UI.panel.isOpen(N('gartenplan')),false);
  assert.equal(one(g,N('tafel')),undefined);assert.equal(a.bauen(S,HOME,'apfel'),false);
});

test('Acker nutzt drei echte Gartenbeete; kein überlappender Bau, Gebühren erst nach erfolgreichem Bau',()=>{
  const g=game([ID,'garten','geld']);const P=g.PS,S=g.S,a=api(g);advanced(g);space(g);
  const n=P.Wallet.balance(S);assert.ok(P.Wallet.enabled(S));g.PS.Wallet.earn(S,12,{why:'test'});
  const before=P.Wallet.balance(S);build(g,'acker');assert.equal(P.Wallet.balance(S),before-6);
  const beds=g.S.objects.filter(o=>o.type==='garten:beet');assert.equal(beds.length,3);
  for(const o of beds)assert.equal(P.World.isFree(HOME,o.level,o.x,P.R.types[o.type].w,S,o.id,o.type),true);
  assert.equal(a.bauen(S,'unbekannt','acker'),false);assert.equal(P.Wallet.balance(S),before-6);
  for(let i=0;i<10;i++)a.bauen(S,HOME,'beet');
  const bal=P.Wallet.balance(S),count=S.objects.length;
  assert.equal(a.bauen(S,HOME,'acker'),false);assert.equal(P.Wallet.balance(S),bal);assert.equal(S.objects.length,count);
  assert.ok(n>=0);g.check();
});

test('Gewächshaus umschließt echtes Hochbeet und bewässert wachsende Gemüse- statt Pseudofrüchte',()=>{
  const g=game();const P=g.PS,S=g.S,a=api(g),ga=garden(g);advanced(g);space(g);
  build(g,'gewaechshaus');const frame=one(g,N('gewaechshaus')),bed=one(g,'garten:hochbeet');
  assert.ok(frame&&bed);assert.ok(bed.x>=frame.x&&bed.x+P.R.types[bed.type].w<=frame.x+P.R.types[frame.type].w);
  assert.ok(a.saeen(S,HOME,'tomate'));assert.equal(ga.sorteVon(bed,0),'tomate');
  const old=bed.state.g0;assert.ok(wait(g,()=>bed.state.g0>old,50),'echtes Wachstum');
  for(let i=0;i<8;i++)ga.giessen(S,bed,null);
  assert.ok(ga.reife(bed)>0);assert.ok(a.ernteAlles(S,HOME));
  assert.ok(one(g,'garten:tomate')||ga.vorrat(S).tomate>0);g.check();g.roundtrip();
});

test('Obstbaum und Beerenstrauch wachsen, gießen hilft, Ernte entsteht einmal als echtes Item',()=>{
  const g=game();const P=g.PS,S=g.S,a=api(g);advanced(g);space(g);build(g,'apfel');build(g,'heidelbeere');
  const tree=one(g,N('apfelbaum')),bush=one(g,N('beerenstrauch'));
  const events=[];P.on(ID+':geerntet',e=>events.push(e.typ));
  assert.equal(a.ernten(S,tree,null),false);assert.equal(a.giessen(S,tree,null),true);assert.equal(a.giessen(S,tree,null),false);
  assert.ok(wait(g,()=>tree.state.g>=1&&bush.state.g>=1,170));
  assert.equal(a.ernten(S,tree,null),true);assert.equal(a.ernten(S,tree,null),false);
  assert.equal(a.ernten(S,bush,null),true);assert.ok(one(g,N('apfel')));assert.ok(one(g,N('heidelbeere')));
  assert.deepEqual(events,[N('apfel'),N('heidelbeere')]);
  assert.equal(P.Packs.api('kochen').zutatVon(N('apfel')),'apfel');assert.equal(P.Packs.api('kochen').zutatVon(N('heidelbeere')),'beeren');
  g.check();g.roundtrip();
});

test('Gartenhaus speichert echte Ernte, ohne Doppelverkauf; Küche, Ausgabe, Futter und Speicherwechsel',()=>{
  const g=game();const P=g.PS,S=g.S,a=api(g);advanced(g);space(g);build(g,'gartenhaus');build(g,'apfel');build(g,'birne');
  const apple=one(g,N('apfelbaum')),pear=one(g,N('birnbaum')),shed=one(g,N('gartenhaus'));
  assert.ok(wait(g,()=>apple.state.g>=1&&pear.state.g>=1,170));assert.ok(a.ernten(S,apple,null));assert.ok(a.ernten(S,pear,null));
  const stash=one(g,N('apfel'));assert.ok(a.einlagern(S,shed,stash));assert.equal(a.einlagern(S,shed,stash),false);
  assert.ok(a.sammeln(S,HOME)>=1);assert.deepEqual(js(a.ernteVorrat(S,HOME)),{[N('apfel')]:1,[N('birne')]:1});
  const saved=g.reload({exclude:[ID]});assert.equal(saved.PS.Packs.api(ID),null);
  const back=saved.reload(),b=api(back),B=back.S;
  assert.deepEqual(js(b.ernteVorrat(B,HOME)),{[N('apfel')]:1,[N('birne')]:1});
  assert.equal(B.objects.filter(o=>o.type===N('apfel')).length,0);
  const cook=back.PS.Packs.api('kochen'),v=cook.vorrat(B,'apfel');assert.ok(v<9);
  assert.equal(b.kueche(B,HOME,N('apfel')),true);assert.equal(cook.vorrat(B,'apfel'),v+1);assert.equal(b.kueche(B,HOME,N('apfel')),false);
  assert.equal(b.heraus(B,HOME,N('birne'),null),true);assert.equal(b.nimmErnte(B,null,N('birne')),false);assert.ok(one(back,N('birne')));
  assert.equal(b.futter(B,HOME),false,'keine Ware mehr im Lager');back.check();back.roundtrip();
});

test('Zeichnen aller Typen und Bildkarten bleibt frei von NaN und seltenem Zufall; Modi pausieren neue Bäume',()=>{
  const g=game();const P=g.PS,S=g.S,a=api(g);advanced(g);space(g);build(g,'apfel');
  const o=one(g,N('apfelbaum')),before=o.state.g;assert.ok(P.Haushalt.setModus(S,'puppenstube'));g.run(32);assert.equal(o.state.g,before);assert.equal(a.ernten(S,o,null),false);
  for(const type of Object.keys(P.Packs.def(ID).types)){const d=g.draw(type);assert.equal(d.nan,0,type);assert.ok(d.fillRect<=P.LIMITS.rectsPerObject,type);assert.equal(d.rngCalls,0,type);}
});

test('Überlauf aus dem vorhandenen Garten-Vorrat wird exakt einmal ins Gartenhaus übertragen',()=>{
  const g=game();const P=g.PS,S=g.S,a=api(g),ga=garden(g);advanced(g);space(g);build(g,'gartenhaus');build(g,'acker');
  const beds=S.objects.filter(o=>o.type==='garten:beet');assert.equal(beds.length,3);
  for(const bed of beds){for(let i=0;i<3;i++)assert.ok(ga.saeen(S,bed,'tomate',null));for(let i=0;i<7;i++)ga.giessen(S,bed,null);assert.ok(ga.ernten(S,bed,null)>0);}
  const n=ga.vorrat(S).tomate||0;assert.ok(n>0);
  const count=S.objects.filter(o=>o.type==='garten:tomate').length;
  assert.ok(a.ausGartenVorrat(S,HOME,'tomate'));assert.equal(ga.vorrat(S).tomate||0,n-1);
  assert.equal(S.objects.filter(o=>o.type==='garten:tomate').length,count,'lose Ernte nicht doppelt zählen oder entfernen');
  assert.equal(a.ernteVorrat(S,HOME)['garten:tomate'],1);assert.equal(a.ausGartenVorrat(S,HOME,'ungueltig'),false);g.roundtrip();
});

test('Gebautes Landhaus öffnet echte Anbauflächen, eigene Ernte bleibt vom alten Haus getrennt',()=>{
  const g=game([ID,'garten','grundstueck']);const P=g.PS,S=g.S,a=api(g),b=P.Packs.api('grundstueck'),loc='grundstueck:landhaus';
  advanced(g);assert.equal(a.bauen(S,loc,'apfel'),false,'nicht vor Hausbau');
  assert.ok(b.vorlage(S,'bauernhaus'));assert.ok(wait(g,()=>b.istEigen(S,loc),35));
  assert.ok(S.objects.some(o=>o.loc===loc&&o.type===N('tafel')),'wirkliches Baubrett im Garten des neuen Hauses');
  assert.ok(a.bauen(S,loc,'acker'));assert.ok(a.bauen(S,loc,'gewaechshaus'));assert.ok(a.bauen(S,loc,'gartenhaus'));assert.ok(a.bauen(S,loc,'apfel'));
  const tree=S.objects.find(o=>o.loc===loc&&o.type===N('apfelbaum'));assert.ok(wait(g,()=>tree.state.g>=1,170));
  assert.ok(a.ernten(S,tree,null));assert.ok(a.sammeln(S,loc)>=1);assert.deepEqual(js(a.ernteVorrat(S,loc)),{[N('apfel')]:1});
  assert.deepEqual(js(a.ernteVorrat(S,HOME)),{});assert.equal(a.nimmErnte(S,HOME,N('apfel')),false);
  const copy=g.reload();assert.deepEqual(js(api(copy).ernteVorrat(copy.S,loc)),{[N('apfel')]:1});copy.check();copy.roundtrip();
});
