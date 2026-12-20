// Zusammenspiel der neuen Lebensgeschichten-Packs über ihre öffentlichen Schnittstellen.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');

const NEU = ['beziehungen','wohnraum','bildung','berufsleben','nachbarsleben'];
const PACKS = NEU.concat(['familien-editor','kita','buecherei','berufe','geld']);
const spiel = () => H.game({ packs: PACKS, seed: 1 });
const api = (g,id) => g.PS.Packs.api(id);
const figur = (g,id) => g.PS.Sim.findChar(g.S,id);
function wartet(g, fn, max = 90) {
  for (let t=0;t<max;t++) { if (fn()) return; g.run(1); }
  assert.ok(fn(),'Spielaktion nicht abgeschlossen');
}
function reise(g,c,loc) {
  assert.ok(g.PS.Loc.travel(g.S,c,loc,{fromUser:true}));
  wartet(g,()=>g.PS.Life.locOf(c)===loc && c.mode!=='travel');
}
function aktiviere(g, modus) {
  const { PS,S } = g;
  assert.ok(PS.Eltern.model().items.some((it)=>it.id==='kern:spielweise'));
  const vorher = PS.Haushalt.modus(S);
  if (vorher===modus) return;
  assert.match(PS.Eltern.act('kern:spielweise'), /wechseln/i);
  assert.equal(PS.Haushalt.modus(S), vorher, 'Erst bestätigen');
  PS.Eltern.act('kern:spielweise');
  assert.equal(PS.Haushalt.modus(S),modus);
}

test('Lebensgeschichte: Studium → echter Arbeitstag → Beförderung → Lebensbuch → Moduswechsel/Save/Pack wieder einschalten', () => {
  let g = spiel();
  const { PS,S } = g;
  for (const id of NEU) assert.ok(PS.Packs.has(id),'Pack '+id+' ist aktiv');
  assert.equal(PS.Packs.errors().length,0);
  assert.equal(PS.Haushalt.modus(S),'puppenstube');
  let c = figur(g,'mama'), kurs = api(g,'bildung');
  const berufe = api(g,'berufe'), lauf = api(g,'berufsleben');
  assert.equal(lauf.laufbahn(S,c).qualifikationen.length,0);
  assert.equal(PS.Titel.kannGruenden(),true,'Gründungsablauf ist vorhanden');
  aktiviere(g,'lebensgeschichte');

  // Für Studium den regulären Beruf zunächst pausieren (öffentliches Berufs-API).
  berufe.setzeBeruf(S,c,null,true);
  berufe.setzeBeruf(S,figur(g,'papa'),null,true);
  reise(g,c,'buecherei');
  const plan = PS.Sim.findObj(S,'bildung:biblio-plan');
  assert.ok(plan);
  for (let i=0;i<6;i++) {
    assert.ok(kurs.waehlen(S,c,plan,'studium'));
    wartet(g,()=>kurs.fortschritt(c,'studium')===i+1);
  }
  assert.deepEqual(Array.from(lauf.laufbahn(S,c).qualifikationen),['studium']);
  const erinnerungen = api(g,'nachbarsleben').erinnerungen(S);
  assert.equal(erinnerungen.filter(e=>e.art==='kursabschluss' && e.figur==='mama' && e.other==='studium').length,1);

  // Tatsächlicher Arbeitstag über das vorhandene Berufe-System (kein synthetisches Feierabend-Event).
  reise(g,c,'zuhause');
  assert.equal(berufe.setzeBeruf(S,c,'werkstatt',true),true);
  S.day=7; S.clock=PS.Cal.at(S,8,30);
  for (const n of Object.keys(c.needs)) c.needs[n]=85;
  assert.ok(PS.R.actions['berufe:zur_arbeit'].plan(S,c));
  assert.ok(PS.Sim.Autonomy.runAction(S,c,'berufe:zur_arbeit',null,{}));
  g.run(PS.Cal.DAY_SECONDS*0.6);
  c=figur(g,'mama'); assert.ok(c && PS.Life.atHome(S,c));
  const beruf=lauf.laufbahn(S,c);
  assert.equal(beruf.tage,1);
  assert.equal(beruf.punkte,2,'Abschluss bringt zusätzlichen Laufbahnfortschritt');
  assert.equal(beruf.stufe,1);
  assert.equal(api(g,'nachbarsleben').erinnerungen(S).filter(e=>e.art==='befoerderung' && e.figur==='mama' && e.other==='werkstatt').length,1);

  // Der Elternmenü-Wechsel wirkt auf alle Systeme und bewahrt Qualifikationen/Buch.
  aktiviere(g,'puppenstube');
  assert.equal(kurs.waehlen(S,c,plan,'sport'),false);
  assert.equal(lauf.gruenden(S,c,'baeckerei'),false);
  assert.deepEqual(Array.from(lauf.laufbahn(S,c).qualifikationen),['studium']);
  g=g.reload();
  assert.equal(g.PS.Haushalt.modus(g.S),'puppenstube');
  aktiviere(g,'lebensgeschichte');
  for (const id of NEU) assert.ok(g.PS.Packs.has(id));
  function erhalten(g) {
    const c=figur(g,'mama');
    assert.equal(api(g,'bildung').abgeschlossen(c,'studium'),true);
    assert.equal(api(g,'berufsleben').laufbahn(g.S,c).punkte,2);
    const e=api(g,'nachbarsleben').erinnerungen(g.S);
    assert.equal(e.filter(m=>m.art==='kursabschluss' && m.figur==='mama' && m.other==='studium').length,1);
    assert.equal(e.filter(m=>m.art==='befoerderung' && m.figur==='mama' && m.other==='werkstatt').length,1);
  }
  erhalten(g);
  const aus=g.reload({exclude:['bildung']});
  assert.equal(aus.PS.Packs.has('bildung'),false);
  assert.equal(api(aus,'berufsleben').laufbahn(aus.S,figur(aus,'mama')).qualifikationen.length,0,'Optionaler Bildungsdienst fällt sauber weg');
  g=aus.reload();
  erhalten(g);
  const alleAus=g.reload({exclude:NEU});
  assert.ok(NEU.every(id=>!alleAus.PS.Packs.has(id)));
  g=alleAus.reload();
  assert.ok(NEU.every(id=>g.PS.Packs.has(id)));
  erhalten(g);
  assert.equal(g.PS.Packs.errors().length,0);
});

test('Nachbarsgast kennen lernen, eigenes Bett zuweisen und Möbel lagern; Lebensbuch und Speicher teilen dieselbe Identität', () => {
  let g=spiel(); const {PS,S}=g;
  aktiviere(g,'lebensgeschichte');
  const c=figur(g,'mama'), nb=api(g,'nachbarsleben'), rel=api(g,'beziehungen'), wohnen=api(g,'wohnraum');
  const gast=nb.gast(S,'nachbarsleben:lina','zuhause');
  assert.ok(gast);
  // Das Gegenüber bewegt sich im echten Spiel; falls es den Weg kreuzt, erneut vorstellen.
  for (let i=0;i<5 && !rel.kontakt(S,c,gast).bekannt;i++) {
    assert.ok(rel.begegnen(S,c,gast,'vorstellen'));
    g.run(8);
  }
  assert.ok(rel.kontakt(S,c,gast).bekannt);
  assert.ok(rel.kontakte(S,c).some(x=>x.id===gast.id));
  assert.equal(wohnen.zuweisen(S,c,'doppelbett'),true);
  assert.equal(wohnen.bett(S,c).id,'doppelbett');
  PS.UI.schloss(false,S);
  const moebel=S.objects.find(o=>o.id!=='doppelbett' && o.id!=='kinderbett' && wohnen.darfLagern(S,o));
  assert.ok(moebel && wohnen.lagern(S,moebel));
  assert.equal(wohnen.eingelagert(S,moebel.id),true);
  assert.ok(!S.objects.some(o=>o.id===moebel.id));
  assert.ok(nb.erinnerungen(S).some(m=>m.art==='kennenlernen' && m.figur===c.id && m.other===gast.id));
  assert.ok(nb.erinnerungen(S).some(m=>m.art==='zimmer' && m.figur===c.id));
  g.check();
  g=g.reload();
  const cur=figur(g,'mama'), b=api(g,'beziehungen'), w=api(g,'wohnraum');
  assert.ok(b.kontakt(g.S,cur,gast.id).bekannt);
  assert.equal(w.bett(g.S,cur).id,'doppelbett');
  assert.ok(w.eingelagert(g.S,moebel.id));
  assert.ok(w.holen(g.S,moebel.id));
  assert.equal(g.S.objects.filter(o=>o.id===moebel.id).length,1);
  g.check();
});
