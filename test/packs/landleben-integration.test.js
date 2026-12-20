'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const LAND = 'grundstueck:landhaus', HOME = 'zuhause';
const PACKS = ['grundstueck','aussenansicht','landwirtschaft','pferdehaltung','vereine','landschaft',
  'garten','wohnraum','einrichten','familien-editor','nachbarsleben','hobbygeschichte','nachbarn','grosseltern','kochen'];
const plain = v => JSON.parse(JSON.stringify(v));
function wartet(g, fn, max=150) {
  for (let i=0;i<max;i++) { if (fn()) return; g.run(1); }
  assert.ok(fn(), 'Wirkliche Spielhandlung wurde nicht abgeschlossen');
}
function start() {
  const g=H.game({packs:PACKS, seed:22});
  const {PS,S}=g;
  PS.Haushalt.setModus(S,'lebensgeschichte');
  for (const c of S.chars) c.autoWait=99;
  const a=PS.Packs.api('grundstueck');
  assert.ok(a.vorlage(S,'familie')); g.run(8);
  assert.ok(a.daten(S).fertig);
  return g;
}

test('Hausbau, Familienumzug mit Katze, Bettzuweisung, Lebensbuch, Außenansicht und Save nutzen dieselben Figuren und Räume',()=>{
  let g=start();
  const {PS,S}=g, api=id=>PS.Packs.api(id);
  const familie=PS.Haushalt.bewohner(S,HOME), ids=familie.map(c=>c.id), alleIds=S.chars.map(c=>c.id), pets=S.pets.map(p=>p.id);
  assert.ok(pets.length);
  const c=S.chars[0], k=S.chars[2];
  assert.ok(PS.Haushalt.umziehen(S,HOME,LAND));
  wartet(g,()=>familie.concat(S.pets).every(p=>PS.Life.locOf(p)===LAND && p.mode!=='travel'));
  assert.ok(familie.concat(S.pets).every(p=>PS.Life.homeOf(p)===LAND));
  assert.deepEqual(plain(PS.Haushalt.eigeneBewohner(S).map(p=>p.id).sort()),plain(ids.slice().sort()));
  assert.ok(PS.Regie.isFamily(k,S));
  const bed=S.objects.find(o=>o.loc===LAND&&PS.World.hasTag(o,'bett'));
  const w=api('wohnraum');
  assert.ok(w.zuweisen(S,c,bed.id));
  assert.equal(w.bett(S,c).id,bed.id);
  const mobel=S.objects.find(o=>o.loc===LAND&&o.type==='fridge');
  PS.UI.schloss(false,S);
  assert.ok(w.lagern(S,mobel));
  assert.ok(w.holen(S,mobel.id,{loc:LAND,level:mobel.level,x:mobel.x}));
  for (const id of ids) assert.ok(api('nachbarsleben').erinnerungen(S).some(e=>e.art==='umzug'&&e.figur===id));
  assert.ok(api('grundstueck').gestalten(S,'fassade','blau'));
  assert.ok(api('aussenansicht').oeffnen(S,LAND));
  assert.equal(api('aussenansicht').ansicht(),LAND);
  assert.ok(api('aussenansicht').haeuser(S).includes(LAND));
  const draw=g.draw('state',{view:{loc:LAND,camX:0,viewW:288}});
  assert.equal(draw.nan,0);
  g=g.reload();
  assert.deepEqual(plain(g.S.chars.map(p=>p.id)),plain(alleIds));
  assert.deepEqual(plain(g.S.pets.map(p=>p.id)),plain(pets));
  assert.ok(g.S.chars.filter(c=>ids.includes(c.id)).concat(g.S.pets).every(p=>g.PS.Life.homeOf(p)===LAND));
  assert.equal(g.PS.Packs.api('wohnraum').bett(g.S,g.S.chars[0]).id,bed.id);
  assert.equal(g.PS.Packs.api('grundstueck').daten(g.S).fassade,'blau');
  g.PS.Haushalt.setModus(g.S,'puppenstube');
  assert.ok(g.PS.Haushalt.istEigen(g.S,LAND));
  assert.equal(g.PS.Packs.api('grundstueck').planen(g.S,5,'atelier'),false);
  g.run(30); g.check();
  assert.deepEqual(plain(g.PS.Packs.errors()),[]);
});

test('Eigener Stall und Obstbau am selben Grundstück, echte Reitstunden im Verein, Hobbyfortschritt und gespeicherter Hof',()=>{
  let g=start();
  const {PS,S}=g, api=id=>PS.Packs.api(id);
  const familie=PS.Haushalt.bewohner(S,HOME);
  assert.ok(PS.Haushalt.umziehen(S,HOME,LAND));
  wartet(g,()=>familie.every(c=>PS.Life.locOf(c)===LAND&&c.mode!=='travel'));
  const f=api('landwirtschaft'), p=api('pferdehaltung'), v=api('vereine'), hob=api('hobbygeschichte');
  assert.ok(p.baue(S,LAND),'Stall auf eigenem Baugrund');
  const stall=p.staelle(S)[0];
  assert.ok(p.aufnehmen(S,stall.id,'pferdehaltung:pferd','Stern',2));
  const tier=p.tiere(S)[0];
  assert.ok(f.bauen(S,LAND,'apfel'),'Obstbau teilt die Grundstücksfläche');
  const tree=S.objects.find(o=>o.loc===LAND&&o.type==='landwirtschaft:apfelbaum');
  assert.ok(tree);
  wartet(g,()=>tree.state.g>=1,240);
  assert.ok(f.ernten(S,tree,null));
  const a=S.chars[0], b=S.chars[1];
  for (const c of S.chars) { PS.Sim.cancel(S,c); c.autoWait=99; }
  const art=v.arten().find(o=>o.id==='reiten');
  assert.ok(v.orte(S,'reiten').some(o=>o===LAND||o.id===LAND||o.loc===LAND));
  const club=v.gruenden(S,a,'reiten',art.namen[0],LAND);
  assert.ok(club); assert.ok(v.aufnehmen(S,club,a,b)); assert.ok(v.treffenStarten(S,club,a));
  assert.ok(p.aktion(S,a,tier.id,'unterricht'));
  wartet(g,()=>p.tiere(S)[0].ritte===1);
  assert.equal(v.liste(S)[0].treffen,0);
  assert.equal(hob.fortschritt(S,a,'reiten').anzahl,1);
  assert.ok(p.aktion(S,b,tier.id,'unterricht'));
  wartet(g,()=>p.tiere(S)[0].ritte===2);
  assert.equal(v.liste(S)[0].treffen,1);
  assert.equal(hob.fortschritt(S,b,'reiten').anzahl,1);
  assert.ok(api('nachbarsleben').erinnerungen(S).some(e=>e.art==='vereinstreffen'));
  g=g.reload();
  assert.equal(g.PS.Packs.api('pferdehaltung').tiere(g.S)[0].name,'Stern');
  assert.equal(g.PS.Packs.api('pferdehaltung').tiere(g.S)[0].ritte,2);
  assert.equal(g.PS.Packs.api('vereine').liste(g.S)[0].treffen,1);
  assert.ok(g.S.objects.some(o=>o.id===tree.id));
  assert.ok(g.PS.Loc.get('landschaft:dorf'));
  g.check(); assert.deepEqual(plain(g.PS.Packs.errors()),[]);
});

test('Alle Packs: beide Spielweisen, 32 Ortsplätze und stabiler erweiterter Spielstand',()=>{
  let g=H.game({packs:'all',seed:42});
  const {PS,S}=g;
  for (const id of PACKS) assert.ok(PS.Packs.has(id),id);
  assert.ok(Object.keys(PS.R.locations).length<=PS.LIMITS.locs);
  assert.equal(PS.Loc.list().length,Object.keys(PS.R.locations).length+1,'Grundhaus ist der zusätzliche Kernort');
  assert.ok(PS.R.ui.buttons.length<=5);
  PS.Haushalt.setModus(S,'lebensgeschichte');
  PS.Wallet.earn(S,50,{why:'test'});
  const bau=PS.Packs.api('grundstueck');
  assert.ok(bau.vorlage(S,'bauernhaus')); g.run(8);
  assert.ok(bau.daten(S).fertig);
  assert.ok(PS.Packs.api('pferdehaltung').baue(S,LAND));
  assert.ok(PS.Packs.api('landwirtschaft').bauen(S,LAND,'apfel'));
  g.run(180); g.check();
  g=g.reload();
  assert.ok(g.PS.Packs.api('grundstueck').daten(g.S).fertig);
  g.PS.Haushalt.setModus(g.S,'puppenstube');
  g.run(60); g.check();
  assert.deepEqual(plain(g.PS.Packs.errors()),[]);
});
