// Reise-Bedienung (HD-10): wirkliche Zeiger-Eingaben und echte Reisen. Keine
// Reise-Mocks und keine Änderung der Figurenadresse durch die Tests.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');

const KARTE = 'kern:landkarte', OPTIONEN = 'kern:reiseoptionen', GRUPPE='kern:reisegruppe';
const HOME = 'zuhause', PARK = 'spielplatz', BAD = 'schwimmbad';
const VIEW = { viewW:352, H:216, extra:0, scale:1, offX:0, offY:0 };
const plain = x => JSON.parse(JSON.stringify(x));
const tap = (P,x,y) => { P.UI.input.down(x,y); P.UI.input.up(x,y); };
const center = r => [r.x+r.w/2,r.y+r.h/2];
const state = P => P.UI.panel.state();
function prepare(g) {
  Object.assign(g.PS.view, VIEW); g.PS.UI.reset();
  for (const c of g.S.chars) c.autoWait=1000;
  return g;
}
function game(modus='puppenstube') {
  const g=H.game({packs:['spielplatz','schwimmbad'],seed:42});
  g.PS.Haushalt.setModus(g.S,modus);
  return prepare(g);
}
const person=(g,id)=>g.PS.Sim.findChar(g.S,id);
const loc=(g,id)=>g.PS.Life.locOf(person(g,id));
function body(P,c) {
  const b=P.Art.charBox(c);
  return [(b.x0+b.x1)/2-P.view.camX,(b.y0+b.y1)/2+(P.view.extra||0)];
}
function choose(g,id) { tap(g.PS,...body(g.PS,person(g,id))); }
function openMap(g) {
  tap(g.PS,...center(g.PS.UI.layout().karte));
  assert.ok(g.PS.UI.panel.isOpen(KARTE),'Landkarte über den Knopf geöffnet');
}
function tile(P,i) {
  P.UI.update(.5);
  const p=P.UI.layout().panel;
  assert.ok(p&&i>=0&&i<p.per,'sichtbare Kachel '+i);
  tap(P,p.tilesX+(i%p.cols)*50+24,p.tileY+Math.floor(i/p.cols)*46+22);
}
function tab(P,i) {
  P.UI.update(.5);
  const p=P.UI.layout().panel;
  assert.ok(p&&i<p.tabSlots,'sichtbarer Reiter '+i);
  tap(P,p.tabsX+i*20+7,p.tabY+8);
}
function target(P,key) {
  const i=P.UI.karte().tiles.findIndex(t=>t.key===key);
  assert.ok(i>=0,'bekannte Zielkachel '+key);
  let p=P.UI.layout().panel;
  const desired=Math.floor(i/p.per);
  while (state(P).page!==desired) {
    tap(P,(state(P).page<desired?p.pageNextX:p.pagePrevX)+7,p.pageY+8);
    P.UI.update(.5); p=P.UI.layout().panel;
  }
  tile(P,i%p.per);
}
function decide(g,id,key) {
  choose(g,id);
  assert.equal(g.S.selectedId,id,'ein normaler Tipp wählt die Figur');
  openMap(g); target(g.PS,key);
  assert.ok(g.PS.UI.panel.isOpen(OPTIONEN),'Ziel führt bei Auswahl zur Entscheidung, noch keine Reise');
  assert.equal(person(g,id).mode,'idle');
  assert.equal(g.PS.UI.loc(),HOME,'Ansicht erst nach Entscheidung ändern');
}
function until(g,ok,limit=55) {
  for(let i=0;i<limit*10&&!ok();i++) { g.run(.1); g.PS.UI.update(.1); }
  assert.ok(ok(),'die echte Reise muss ankommen');
}
function userTrips(g) {
  const trips=[];
  g.PS.on('travelStart',e=>{ if(e.fromUser) trips.push([e.e.id,e.to]); });
  return trips;
}
// Bildzeile (ohne Wörter) lesbar machen: Kopf, Ortsbild, Symbolname; andere Bilder ({ rows, pal }) als 'bild'
const bildName=t=>t&&t.c?'kopf:'+t.c.id:t&&t.ort?'ort:'+t.ort:typeof t==='string'?t:'bild';
function paint(g) {
  const P=g.PS, cc=P.Debug.countingContext({log:true,sprites:true});
  const fillText=cc.fillText, bildZeile=P.Art.bildZeile;
  cc.texts=[]; cc.fillText=function(t,...args){ this.texts.push(String(t)); return fillText.call(this,t,...args); };
  cc.bilder=[]; P.Art.bildZeile=function(parts,...args){ cc.bilder.push(parts.map(bildName).join(' ')); return bildZeile.call(this,parts,...args); };
  try { P.Art.begin(cc,P.view); P.UI.draw(cc,g.S,P.view); } finally { P.Art.bildZeile=bildZeile; }
  assert.equal(cc.counts.nan,0,'keine ungültigen Zeichnungskoordinaten');
  assert.ok(cc.counts.fillRect+cc.counts.drawImage>0,'Bedienelemente werden gezeichnet');
  return cc;
}
// Wörter sind nur für Erwachsene (plan/03 §5): Tests, die Beschriftungen lesen, schalten kern.beschriftung ein
const beschriften=g=>assert.ok(g.PS.Settings.set('kern','beschriftung',true),'Beschriftungen für Erwachsene an');
const frames=cc=>cc.log.filter(l=>l.startsWith('I ')).map(l=>l.split(' ')[1]);

for(const modus of ['puppenstube','lebensgeschichte']) {
  test(modus+': Person antippen, Schwimmbad wählen, erst entscheiden – Reise, Ankunft und automatische Abwahl',()=>{
    const g=game(modus), {PS:P,S}=g, trips=userTrips(g);
    beschriften(g);
    decide(g,'papa',BAD);
    assert.deepEqual(trips,[]);
    const texts=paint(g).texts; // Entscheidungstafel muss auch in der HD-Zeichnung verständlich sein.
    for (const t of ['Hierhin','Gemeinsam','Anschauen','Abwählen']) {
      assert.ok(texts.some(s=>s.toLocaleLowerCase('de')===t.toLocaleLowerCase('de')),'sichtbare Handlung: '+t);
    }
    assert.ok(texts.includes(P.Art.ortName(BAD)),'sichtbarer Zielname');
    tile(P,0);
    assert.equal(person(g,'papa').mode,'travel');
    assert.equal(person(g,'papa').travel.to,BAD);
    assert.equal(S.selectedId,null,'nach bestätigter Reise wird niemand weiter ausgewählt');
    assert.ok(!P.UI.panel.isOpen(),'Reiseentscheidung geschlossen');
    assert.deepEqual(trips,[['papa',BAD]]);
    assert.ok(paint(g).texts.some(t=>t.includes(P.Art.ortName(BAD))),'Ziel unterwegs am Bildschirm sichtbar');
    until(g,()=>loc(g,'papa')===BAD&&person(g,'papa').mode!=='travel');
    assert.equal(P.UI.loc(),BAD,'Kamera folgt der echten Ankunft');
    assert.ok(paint(g).texts.some(t=>t.startsWith('Angekommen:')&&t.includes(P.Art.ortName(BAD))),'Ankunft sichtbar');
    assert.equal(loc(g,'mama'),HOME);
    assert.equal(loc(g,'kind'),HOME);
    assert.equal(S.selectedId,null,'Ankunft wählt nicht erneut aus');
    openMap(g); target(P,PARK);
    assert.equal(P.UI.loc(),PARK,'nächster Karten-Tipp ist nur Anschauen');
    assert.deepEqual(trips,[['papa',BAD]],'kein zweites Losschicken derselben Figur');
    g.check();
  });
}

test('Nur anschauen: gleiche Zielwahl, keine Reise und keine veraltete Personenauswahl',()=>{
  const g=game(), {PS:P,S}=g, trips=userTrips(g);
  decide(g,'mama',PARK);
  tile(P,2);
  assert.equal(P.UI.loc(),PARK);
  assert.equal(loc(g,'mama'),HOME);
  assert.equal(S.selectedId,null);
  assert.deepEqual(trips,[]);
  openMap(g); target(P,BAD);
  assert.equal(P.UI.loc(),BAD);
  assert.deepEqual(trips,[]);
  g.check();
});

test('Auswahl durch erneutes Tippen auf dieselbe Figur entfernen; Karte danach nur ansehen',()=>{
  const g=game(), {PS:P,S}=g, trips=userTrips(g);
  choose(g,'mama'); assert.equal(S.selectedId,'mama');
  choose(g,'mama'); assert.equal(S.selectedId,null,'erneuter Tipp hebt Auswahl auf');
  openMap(g); target(P,BAD);
  assert.equal(P.UI.loc(),BAD);
  assert.deepEqual(trips,[]);
  g.check();
});

test('Abwahl direkt in der Entscheidungstafel kehrt ohne Reise in die Landkarte zurück',()=>{
  const g=game(), {PS:P,S}=g, trips=userTrips(g);
  decide(g,'mama',BAD);
  tile(P,3);
  assert.equal(S.selectedId,null);
  assert.ok(P.UI.panel.isOpen(KARTE),'Abwahl führt in die Landkarte zurück');
  target(P,PARK);
  assert.equal(P.UI.loc(),PARK);
  assert.deepEqual(trips,[]);
});

test('Sichtbarer Abwahl-Knopf neben dem Figuren-Porträt beendet die Auswahl vor jeder Reise',()=>{
  const g=game(), {PS:P,S}=g, trips=userTrips(g);
  choose(g,'mama'); assert.equal(S.selectedId,'mama');
  const cc=paint(g), icon=cc.log.find(l=>l.startsWith('I ui.skip '));
  assert.ok(icon,'Abwählen ist sichtbar und nicht nur eine versteckte Geste');
  const [x,y,w,h]=icon.split(' ').slice(2,6).map(Number);
  tap(P,x+w/2,y+h/2);
  assert.equal(S.selectedId,null);
  assert.ok(!paint(g).log.some(l=>l.startsWith('I ui.skip ')),'kein alter Auswahl-Knopf');
  openMap(g); target(P,BAD);
  assert.equal(P.UI.loc(),BAD);
  assert.deepEqual(trips,[]);
});

test('Beim Weiterblättern während einer laufenden Reise wird die zuvor gesendete Person nicht umgeleitet',()=>{
  const g=game(), {PS:P,S}=g, trips=userTrips(g);
  decide(g,'papa',BAD); tile(P,0);
  assert.equal(person(g,'papa').mode,'travel');
  openMap(g); target(P,PARK);
  assert.equal(P.UI.loc(),PARK);
  assert.equal(person(g,'papa').travel.to,BAD,'alter Auftrag unverändert');
  assert.equal(S.selectedId,null);
  until(g,()=>loc(g,'papa')===BAD&&person(g,'papa').mode!=='travel');
  assert.deepEqual(trips,[['papa',BAD]],'kein zweiter Reiseauftrag');
  assert.equal(P.UI.loc(),PARK,'bewusst gewählter Blick bleibt auch bei Ankunft an einem anderen Ort');
  g.check();
});

test('Gemeinsam reisen: nur gewählte Personen, Ziel bereits fest, kein neuer Karten-Suchlauf, Abwahl nach Start',()=>{
  const g=game(), {PS:P,S}=g, trips=userTrips(g);
  decide(g,'papa',PARK); tile(P,1);
  assert.ok(P.UI.panel.isOpen(GRUPPE));
  assert.deepEqual(trips,[],'Gruppenwahl reist noch nicht');
  paint(g);
  // Kachel 0 Start, ab Kachel 1 die Personen in S.chars-Reihenfolge.
  // Papa ist gewählt, ausdrücklich nur das Kind ergänzen; Mama bleibt.
  const mamaTile=1+S.chars.findIndex(c=>c.id==='mama');
  tile(P,mamaTile); tile(P,mamaTile); // Einschalten und versehentliche Auswahl wieder entfernen.
  tile(P,1+S.chars.findIndex(c=>c.id==='kind'));
  assert.deepEqual(trips,[],'Personen-Kachel ist eine Auswahl, kein Reiseauftrag');
  assert.ok(P.UI.panel.isOpen(GRUPPE));
  tile(P,0);
  assert.equal(S.selectedId,null);
  assert.deepEqual(trips.map(x=>x[0]).sort(),['kind','papa']);
  assert.ok(trips.every(x=>x[1]===PARK));
  assert.equal(person(g,'papa').travel.group,person(g,'kind').travel.group,'wirklich eine Gruppenreise');
  assert.ok(!P.UI.panel.isOpen());
  until(g,()=>['papa','kind'].every(id=>loc(g,id)===PARK&&person(g,id).mode!=='travel'));
  assert.equal(loc(g,'mama'),HOME);
  assert.equal(P.UI.loc(),PARK);
  g.check();
});

test('Heimholen startet Rückwege aus verschiedenen Orten statt Figuren zu teleportieren',()=>{
  const g=game(), {PS:P,S}=g;
  // Setze zwei Familienmitglieder durch echte Reisen an getrennte Orte.
  assert.ok(P.Loc.travel(S,person(g,'papa'),PARK,{fromUser:true}));
  assert.ok(P.Loc.travel(S,person(g,'kind'),BAD,{fromUser:true}));
  until(g,()=>loc(g,'papa')===PARK&&loc(g,'kind')===BAD&&['papa','kind'].every(id=>person(g,id).mode!=='travel'));
  const trips=userTrips(g), own=S.chars.filter(c=>P.Regie.isFamily(c,S));
  choose(g,'mama');
  openMap(g); tab(P,1);
  tile(P,own.length); // Letzte Kachel des Familien-Reiters: Heimholen.
  assert.equal(S.selectedId,null);
  assert.deepEqual(trips.map(x=>x[0]).sort(),['kind','papa'],'nur die Auswärtigen holen');
  assert.ok(trips.every(x=>x[1]===HOME));
  assert.equal(loc(g,'papa'),PARK,'nicht sofort versetzt');
  assert.equal(loc(g,'kind'),BAD,'nicht sofort versetzt');
  assert.equal(person(g,'papa').mode,'travel');
  assert.equal(person(g,'kind').mode,'travel');
  until(g,()=>S.chars.every(c=>P.Life.locOf(c)===HOME&&c.mode!=='travel'));
  g.check();
});

test('Volles Schwimmbad: gesperrte Reise hat keine Nebenwirkung und bleibt korrigierbar',()=>{
  const g=game(), {PS:P,S}=g, trips=userTrips(g);
  for(let i=0;i<P.LIMITS.charsPerLoc;i++) {
    assert.ok(P.Life.spawn(S,{stage:'erwachsen',home:null,look:{}},{loc:BAD}));
  }
  decide(g,'papa',BAD); tile(P,0);
  assert.equal(person(g,'papa').mode,'idle');
  assert.equal(loc(g,'papa'),HOME);
  assert.deepEqual(trips,[],'kein Reiseauftrag trotz Blockade');
  assert.equal(S.selectedId,'papa','Korrektur möglich, keine erfolgreiche Reise vorgetäuscht');
  assert.ok(P.UI.panel.isOpen(),'Reiserückmeldung oder Entscheidung bleibt sichtbar');
  const cc=paint(g);
  assert.deepEqual(cc.texts,[],'Standard: kein Wort für das Kind');
  assert.ok(cc.bilder.includes('family'),'Sperrgrund als Bild (voll: Familie) statt als Satz');
  beschriften(g);
  assert.ok(paint(g).texts.includes('Hier ist kein Platz mehr'),'konkreter Sperrgrund wird für Erwachsene angezeigt');
  g.check();
});

// Kinderregel (plan/03 §5): Das Kind muss nie lesen. Ohne die Eltern-Einstellung „Beschriftungen für Erwachsene“
// (kern.beschriftung, Standard aus) zeichnen Landkarte, Reise-Tafeln, Titel und Hinweiszeile kein einziges fillText;
// jede Kachel hat ihr Symbol, Titel und Hinweis sind Bildzeilen (Kopf → Ortsbild).
test('Ohne „Beschriftungen für Erwachsene“ (Standard): Reise-Tafeln und Hinweise ohne fillText, nur Symbole und Köpfe',()=>{
  const g=game(), {PS:P,S}=g, trips=userTrips(g);
  assert.equal(P.Settings.get('kern','beschriftung'),false,'Standard aus');
  const ohneText=(cc,wo)=>{ assert.deepEqual(cc.texts,[],wo+': kein fillText'); assert.ok(!(cc.counts.other||{}).fillText,wo); return cc; };
  choose(g,'papa'); openMap(g);
  let cc=ohneText(paint(g),'Landkarte mit Auswahl');
  assert.ok(cc.bilder.includes('kopf:papa next bild'),'Titel statt „Papa: Wohin?“: Kopf → Landkarte ('+cc.bilder+')');
  target(P,BAD);
  assert.ok(P.UI.panel.isOpen(OPTIONEN));
  cc=ohneText(paint(g),'Entscheidungstafel');
  for (const f of ['ui.journey','ui.family','ui.eye','ui.skip']) assert.ok(frames(cc).includes(f),'Kachel mit Symbol '+f);
  assert.ok(cc.bilder.includes('kopf:papa next ort:'+BAD),'Titel statt Ortsname: Kopf → Ortsbild');
  tile(P,1);
  assert.ok(P.UI.panel.isOpen(GRUPPE));
  cc=ohneText(paint(g),'Gruppenwahl');
  assert.ok(frames(cc).includes('ui.journey'),'Kachel LOS mit Koffer');
  assert.ok(cc.bilder.includes('ort:'+BAD),'Titel: Ortsbild');
  P.UI.panel.close(); P.Sim.Cmd.select(S,null);
  decide(g,'papa',BAD); tile(P,0);
  assert.deepEqual(trips,[['papa',BAD]]);
  cc=ohneText(paint(g),'unterwegs');
  assert.ok(cc.bilder.includes('kopf:papa next ort:'+BAD),'statt „Papa → Schwimmbad“: Kopf → Ortsbild');
  until(g,()=>loc(g,'papa')===BAD&&person(g,'papa').mode!=='travel');
  cc=ohneText(paint(g),'Ankunft');
  assert.ok(cc.bilder.includes('kopf:papa ort:'+BAD+' check'),'statt „Angekommen: …“: Kopf, Ortsbild, Haken');
  openMap(g); tab(P,1);
  cc=ohneText(paint(g),'Familien-Reiter');
  assert.ok(frames(cc).includes('ui.house'),'Kachel HEIMHOLEN mit Haus');
  tile(P,S.chars.filter(c=>P.Regie.isFamily(c,S)).length);
  cc=ohneText(paint(g),'Heimholen');
  assert.ok(cc.bilder.includes('kopf:papa next house'),'Heimweg: Köpfe → Haus');
  // Gegenprobe: Mit der Einstellung ist derselbe Hinweis beschriftet (der Spion sieht fillText wirklich)
  beschriften(g);
  cc=paint(g);
  assert.ok(cc.texts.length>0&&!cc.bilder.length,'Hinweis in Worten für Erwachsene, keine Bildzeile');
  g.check();
});

test('Heimholen respektiert zwei eigene Wohnorte nach Hausbau und Umzug',()=>{
  const LAND='grundstueck:landhaus';
  const g=prepare(H.game({packs:['grundstueck','spielplatz','schwimmbad'],seed:42}));
  const {PS:P,S}=g, bau=P.Packs.api('grundstueck');
  P.Haushalt.setModus(S,'lebensgeschichte');
  assert.ok(bau.vorlage(S,'familie')); g.run(8);
  assert.ok(bau.daten(S).fertig);
  assert.ok(P.Haushalt.istEigen(S,LAND));
  assert.ok(P.Haushalt.verschieben(S,'papa',LAND));
  until(g,()=>loc(g,'papa')===LAND&&person(g,'papa').mode!=='travel');
  assert.equal(P.Life.homeOf(person(g,'papa')),LAND);
  assert.equal(P.Life.homeOf(person(g,'mama')),HOME);
  assert.ok(P.Regie.isFamily(person(g,'papa'),S));
  assert.ok(P.Loc.travel(S,person(g,'papa'),PARK,{fromUser:true}));
  until(g,()=>loc(g,'papa')===PARK&&person(g,'papa').mode!=='travel');
  person(g,'papa').autoWait=1000; // Ankunft selbst setzt die Autonomie-Wartezeit zurück.
  assert.ok(P.Loc.travel(S,person(g,'mama'),BAD,{fromUser:true}));
  until(g,()=>loc(g,'mama')===BAD&&person(g,'mama').mode!=='travel');
  const trips=userTrips(g);
  openMap(g); tab(P,1); tile(P,S.chars.filter(c=>P.Regie.isFamily(c,S)).length);
  assert.deepEqual(trips.slice().sort(),[['mama',HOME],['papa',LAND]]);
  until(g,()=>loc(g,'papa')===LAND&&loc(g,'mama')===HOME&&['papa','mama'].every(id=>person(g,id).mode!=='travel'));
  g.check();
});

test('Kleinkindgerechte Zieh-Bedienung bleibt erhalten und lässt keine alte Auswahl zurück',()=>{
  const g=game(), {PS:P,S}=g, trips=userTrips(g);
  choose(g,'papa');
  const from=body(P,person(g,'mama')), to=center(P.UI.layout().karte);
  P.UI.input.down(...from);
  for(let i=1;i<=12;i++) P.UI.input.move(from[0]+(to[0]-from[0])*i/12,from[1]+(to[1]-from[1])*i/12);
  P.UI.input.up(...to);
  assert.equal(P.UI.karte().send,'mama','alte Figur-auf-Karte-Geste bleibt direkte Reiseauswahl');
  target(P,PARK);
  assert.equal(person(g,'mama').mode,'travel');
  assert.deepEqual(trips,[['mama',PARK]]);
  assert.equal(S.selectedId,null);
  assert.equal(loc(g,'papa'),HOME);
  g.check();
});

test('Reise am echten Parktor hebt Auswahl ebenso auf wie Kartenreise',()=>{
  const g=game(), {PS:P,S}=g, papa=person(g,'papa');
  assert.ok(P.Loc.travel(S,papa,PARK,{fromUser:true}));
  until(g,()=>loc(g,'papa')===PARK&&papa.mode!=='travel');
  // Ein Stück vom Tor weggehen, damit es neben der Figur wirklich angetippt werden kann.
  P.Sim.Cmd.goto(S,papa,papa.level,100);
  until(g,()=>papa.mode==='idle'&&papa.x===100);
  P.UI.showLocation(PARK,{instant:true}); P.view.camX=0; P.UI.clampCam();
  choose(g,'papa'); assert.equal(S.selectedId,'papa');
  const trips=userTrips(g), gate=S.objects.find(o=>o.id==='spielplatz:parktor');
  const r=P.Loc.get(PARK).objRect(gate);
  tap(P,r.x+r.w/2-P.view.camX,r.y+r.h/2+P.view.extra);
  assert.deepEqual(trips,[['papa',HOME]]);
  assert.equal(S.selectedId,null);
  assert.equal(papa.travel.via,gate.id);
  until(g,()=>loc(g,'papa')===HOME&&papa.mode!=='travel');
  assert.equal(S.selectedId,null);
  g.check();
});

test('Ein alter, bereits gespeicherter Spielstand kann weiterhin ohne Auswahl Orte ansehen und dann reisen',()=>{
  const old=game(), saved=plain(old.PS.Save.serialize(old.S));
  const g=prepare(H.game({packs:['spielplatz','schwimmbad'],save:saved,seed:42}));
  const {PS:P,S}=g, trips=userTrips(g);
  assert.equal(S.selectedId,null);
  openMap(g); target(P,PARK);
  assert.equal(P.UI.loc(),PARK);
  openMap(g); target(P,HOME);
  assert.equal(P.UI.loc(),HOME);
  decide(g,'papa',BAD); tile(P,0);
  assert.deepEqual(trips,[['papa',BAD]]);
  assert.equal(S.selectedId,null);
  g.check();
});
