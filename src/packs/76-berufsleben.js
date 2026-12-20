// Berufsleben – freiwillige Laufbahn und eigener kleiner Betrieb, nur in der Lebensgeschichte.
// Der Alltag (34-berufe), die vorhandenen Arbeitsorte und das Geld-Pack bleiben die Anbieter.
// Ware ist ein separater, begrenzter Vorrat. Kein Hand-Ding wird zugleich am Markt verkauft.
(function (PS) {
  'use strict';
  const ID = 'berufsleben', BOARD = ID + ':buero', ACTION = ID + ':produktion', PANEL = ID + ':tafel';
  const CAP = 8, WAGE = 1;
  const BETRIEBE = [
    { id: 'baeckerei', station: 'stadt:backofen', loc: 'stadt', cost: 2, price: 4, color: '#b67644', icon: 'hunger', skill: 'kochen' },
    { id: 'cafe', station: 'stadt:cafetisch', loc: 'stadt', cost: 1, price: 3, color: '#895a44', icon: ID + ':tasse', skill: 'kochen' },
    { id: 'laden', station: 'stadt:ladenregal', loc: 'stadt', cost: 2, price: 4, color: '#4d9475', icon: ID + ':kiste', skill: 'lernen' },
    { id: 'werkstatt', station: 'freizeitorte:werkstatt-spielzeug', loc: 'freizeitorte:werkstatt', cost: 2, price: 5, color: '#6281a9', icon: ID + ':werkzeug', skill: 'basteln' },
    { id: 'atelier', station: 'freizeitorte:atelier-toepfern', loc: 'freizeitorte:atelier', cost: 2, price: 4, color: '#9769b5', icon: ID + ':kunst', skill: 'malen' },
  ];
  const art = id => BETRIEBE.find(b => b.id === id);
  const aktiv = S => !!PS.Haushalt && PS.Haushalt.erweitert(S);
  const loc = c => PS.Life.locOf(c);
  const home = c => PS.Life.groupOf(PS.Life.homeOf(c));
  const adult = c => PS.Haushalt.erwachsen(c);
  const person = (S, c) => PS.Haushalt.person(S, c);
  const day = S => PS.Cal.day(S);
  const present = (S, c) => !!c && S.chars.includes(c) && adult(c) && !['travel', 'held', 'carried', 'fall'].includes(c.mode);
  function ready(S, c) {
    const jobs = PS.Packs.api('berufe');
    return present(S, c) && c.mode !== 'busy' && !(jobs && jobs.amArbeiten(S, c)) && !(c.goal && c.goal.action === ACTION);
  }
  const n = (v, max) => Number.isSafeInteger(v) ? Math.min(max, Math.max(0, v)) : 0;
  const scalar = v => typeof v === 'string' && v.length <= 120 ? v : null;
  const rec = c => c && c.ext && c.ext[ID];
  function data(c) {
    const ext = c.ext || (c.ext = {});
    return ext[ID] || (ext[ID] = { karriere: {}, letzterArbeitstag: -1, betrieb: null });
  }
  function station(S, b) { return b && PS.Loc.get(b.loc) && S.objects.find(o => o.type === b.station && loc(o) === b.loc && !o.held); }
  function own(S, c) {
    return !!c && (PS.Haushalt.istEigen(S, home(c)) || !!rec(c));
  }
  function owner(S, value) { const c = person(S, value); return aktiv(S) && own(S, c) && present(S, c) ? c : null; }
  function shop(c) { const d = rec(c); return d && d.betrieb; }
  function qualifications(c) {
    const b = PS.Packs.api('bildung');
    const q = b && b.qualifikationen(c);
    return Array.isArray(q) ? q.filter(v => typeof v === 'string').slice(0, 20) : [];
  }
  function rank(points) { return points >= 8 ? 3 : points >= 4 ? 2 : points >= 2 ? 1 : 0; }
  function career(S, p, job) {
    const c = person(S, p), j = PS.Packs.api('berufe');
    job = job || (j && j.beruf(S, c));
    const r = c && rec(c), row = r && r.karriere && Object.prototype.hasOwnProperty.call(r.karriere, job) && r.karriere[job];
    const punkte = row ? row.punkte : 0;
    return { job: job || null, tage: row ? row.tage : 0, punkte, stufe: rank(punkte), qualifikationen: c ? qualifications(c) : [] };
  }
  function shift(e) {
    const { S, job } = e, c = person(S, e.c), jobs = PS.Packs.api('berufe');
    if (!aktiv(S) || !adult(c) || !own(S, c) || !jobs || !jobs.kennt(job)) return;
    const d = data(c);
    if (d.letzterArbeitstag >= day(S)) return; // Auch wiederholte Feierabend-Ereignisse zählen nur einmal.
    d.letzterArbeitstag = day(S);
    const r = d.karriere[job] || (d.karriere[job] = { tage: 0, punkte: 0 });
    const before = rank(r.punkte);
    r.tage = n(r.tage + 1, 9999);
    r.punkte = n(r.punkte + (qualifications(c).length ? 2 : 1), 9999);
    if (rank(r.punkte) > before) PS.emit('lebensabschnitt', { S, c, art: 'befoerderung', other: job });
    refresh(S);
  }
  function openShop(S, who, type) {
    const c = owner(S, who), b = art(type);
    if (!c || !ready(S, c) || shop(c) || !station(S, b)) return false;
    // Arbeitsorte werden nicht exklusiv gekauft oder anderen Figuren weggenommen.
    data(c).betrieb = { art: b.id, bestand: 0, bezahlt: 0, verkaeufe: 0, mitarbeiter: null, kundentag: day(S), kunden: [] };
    PS.emit('lebensabschnitt', { S, c, art: 'geschaeft', other: b.id });
    refresh(S);
    return true;
  }
  function closeShop(S, who, discard) {
    const c = owner(S, who), d = shop(c);
    // Vorrat nicht unabsichtlich wegwerfen. Keine Änderung während Arbeit, auch nicht eines Mitarbeiters.
    if (!c || !d || (d.bestand && discard !== true) || !ready(S, c) || working(S, c)) return false;
    data(c).betrieb = null; refresh(S); return true;
  }
  function atBusiness(c, o) { return !!c && !!o && loc(c) === loc(o) && c.level === o.level; }
  function working(S, c) {
    return S.chars.some(x => (x.busy && x.busy.action === ACTION && x.busy.data && x.busy.data.owner === c.id) ||
      (x.goal && x.goal.action === ACTION && x.goal.owner === c.id));
  }
  function assign(S, who, worker) {
    const c = owner(S, who), d = shop(c), o = d && station(S, art(d.art));
    if (!c || !o || !atBusiness(c, o) || !ready(S, c) || working(S, c)) return false;
    const x = person(S, worker);
    if (worker != null && (!x || x === c || !ready(S, x) || !atBusiness(x, o))) return false;
    d.mitarbeiter = x ? x.id : null; refresh(S); return true;
  }
  function canProduce(S, c, x, d, b, o) {
    if (!c || !x || !d || !b || !o || !atBusiness(c, o) || !atBusiness(x, o) || d.bestand >= CAP) return false;
    if (!ready(S, c) || !present(S, x) || (x !== c && x.id !== d.mitarbeiter)) return false;
    return PS.Wallet.canPay(S, b.cost + (x === c ? 0 : WAGE));
  }
  function produce(S, who, byEmployee) {
    const c = owner(S, who), d = shop(c), b = d && art(d.art), o = station(S, b);
    const x = byEmployee && d ? person(S, d.mitarbeiter) : c;
    if (!canProduce(S, c, x, d, b, o) || !ready(S, x) || working(S, c)) return false;
    return PS.Sim.walkTo(S, x, o, { action: ACTION, fromUser: true, owner: c.id, kind: d.art, obj: o.id });
  }
  function validateWork(S, c, goal) {
    if (!goal || typeof goal.owner !== 'string') return null;
    const boss = owner(S, goal.owner), d = shop(boss), b = d && art(d.art), o = station(S, b);
    if (!d || d.art !== goal.kind || !o || o.id !== goal.obj || !present(S, c) || d.bestand >= CAP ||
        !atBusiness(c, o) || !atBusiness(boss, o) || (c !== boss && c.id !== d.mitarbeiter) ||
        Math.abs(c.x - (o.x + PS.R.types[o.type].w / 2)) > 60) return null;
    return { boss, d, b, o, preis: b.cost + (c === boss ? 0 : WAGE) };
  }
  function arrive(S, c, goal) {
    const t = validateWork(S, c, goal);
    if (!t || !PS.Wallet.canPay(S, t.preis)) return;
    PS.Sim.busy(S, c, { pose: 'busy', dur: 6, action: ACTION, data: { owner: t.boss.id, kind: t.d.art, obj: t.o.id } });
  }
  function complete(S, c, goal, interrupted) {
    if (interrupted) { refresh(S); return; }
    const t = validateWork(S, c, goal);
    if (!t) return;
    const paid = PS.Wallet.enabled(S);
    if (!PS.Wallet.pay(S, t.preis, { at: c, why: ID })) return;
    t.d.bestand++;
    // Gratis produzierte Ware wird beim späteren Einschalten des Geldes nie zu Geld.
    if (paid) t.d.bezahlt++;
    PS.Skills.practice(S, c, t.b.skill, 6);
    PS.Sim.say(c, 'star', 2);
    PS.Sim.puff(S, loc(c), 'sparkle', c.x, c.y - 20, 6, { spread: 5 });
    refresh(S);
  }
  function availableBuyer(S, c, x, d, o) {
    return !!(c && d && o && x && x !== c && present(S, x) && x.id !== d.mitarbeiter &&
      home(x) !== home(c) && (!shop(x) || !working(S, x)) &&
      !(d.kundentag === day(S) && d.kunden.includes(x.id)));
  }
  function invite(S, who, buyer) {
    const c = owner(S, who), d = shop(c), o = station(S, d && art(d.art)), x = person(S, buyer);
    if (!availableBuyer(S, c, x, d, o) || !atBusiness(c, o) || !ready(S, x) || loc(x) === loc(o)) return false;
    return !!PS.Loc.travel(S, x, loc(o), { fromUser: true });
  }
  function sell(S, who, buyer) {
    const c = owner(S, who), d = shop(c), b = d && art(d.art), o = station(S, b), x = person(S, buyer);
    if (!availableBuyer(S, c, x, d, o) || !d.bestand || !atBusiness(c, o) || !atBusiness(x, o) ||
        !ready(S, c) || working(S, c) || Math.abs(c.x - x.x) > 65 || Math.abs(c.x - (o.x + PS.R.types[o.type].w/2)) > 75) return false;
    if (d.kundentag !== day(S)) { d.kundentag = day(S); d.kunden = []; }
    if (d.kunden.length >= 32) return false;
    d.kunden.push(x.id);
    const paid = d.bestand === d.bezahlt;     // Gratisware zuerst abgeben, niemals gegen Münzen.
    d.bestand--; if (paid) d.bezahlt--;
    d.verkaeufe = n(d.verkaeufe + 1, 99999);
    if (paid) PS.Wallet.earn(S, b.price, { at: c, why: ID });
    PS.Sim.say(x, 'heart', 3); PS.Sim.say(c, 'star', 2);
    PS.Sim.puff(S, loc(x), 'heart', x.x, x.y - 20, 5, { vy: -11 });
    PS.Feelings.cause(S, x, 'gluecklich', { staerke: 1, quelle: ID });
    refresh(S); return true;
  }
  function meetBuyer(S, who, buyer) {
    const c=owner(S,who), d=shop(c), o=station(S,d&&art(d.art)), x=person(S,buyer);
    if (!availableBuyer(S,c,x,d,o) || !atBusiness(c,o) || !atBusiness(x,o) || !ready(S,x)) return false;
    PS.Sim.Cmd.goto(S,x,o.level,o.x + PS.R.types[o.type].w/2); return true;
  }
  function goShop(S, who) {
    const c = owner(S, who), d = shop(c), o = station(S, d && art(d.art));
    if (!c || !o || !ready(S, c) || working(S, c)) return false;
    if (loc(c) !== loc(o)) return !!PS.Loc.travel(S, c, loc(o), { fromUser: true });
    PS.Sim.Cmd.goto(S, c, o.level, o.x + PS.R.types[o.type].w / 2); return true;
  }

  // Aufgeräumte Brettansicht mit Gesichtern, Waren, Ausbildung und konkreten Handlungen.
  const badge = (rows, pal) => ({ rows, pal });
  const icons = {
    [ID + ':buero']: badge(['.bbbbb.', '.bwwwb.', '.bwgwb.', '.bwwwb.', '.bgggb.', '.bwwwb.', '.bbbbb.'], { b: '#674d40', w: '#f5e5c4', g: '#4d9475' }),
    [ID + ':tasse']: badge(['.......','...w...', '..w....', '.cccc..', '.cwwcc.', '.cccc..', 'bbbbbb.'], { w:'#d4f1ff', c:'#9f6842', b:'#6e4b35' }),
    [ID + ':kiste']: badge(['.......','.bbbbb.','bbwwbbb','bwwwwbb','bwwwwbb','bbbbbbb','.bbbbb.'], { b:'#995d38',w:'#e6b479' }),
    [ID + ':werkzeug']: badge(['...b..b','...b.bb','...bbbb','..bbb..','.bb....','bb.....','b......'], { b:'#6281a9' }),
    [ID + ':kunst']: badge(['..ppp..','.pygrp.','pappapp','ppppppp','.ppppp.','..pppp.','....p..'], { p:'#dfb87b',y:'#efd252',g:'#4d9475',r:'#df776d',a:'#6281a9' }),
    [ID + ':person']: badge(['..bbb..','.bwwb..','.bwwb..','..ww...','.gggg..','gggggg.','gggggg.'], { b:'#5b4035',w:'#f3c9aa',g:'#4d9475' }),
    [ID + ':muenze']: badge(['..yyy..','.ywwyy.','ywyyyby','ywyyyby','yyyyyby','.ybbby.','..yyy..'], { y:'#e9b64d',w:'#ffe7a0',b:'#af7942' }),
    [ID + ':pfeil']: badge(['...g...','....g..','gggggg.','ggggggg','gggggg.','....g..','...g...'], { g:'#4d9475' }),
    [ID + ':aus']: badge(['r.....r','.r...r.','..r.r..','...r...','..r.r..','.r...r.','r.....r'], { r:'#bc6861' }),
  };
  // Kurze 3x5-Pixelschrift nur in der erwachsenen Bildtafel, damit Handlungen eindeutig sind.
  const glyph={A:[2,5,7,5,5],B:[6,5,6,5,6],C:[3,4,4,4,3],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],G:[3,4,5,5,3],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,2],K:[5,5,6,5,5],L:[4,4,4,4,7],M:[5,7,7,5,5],N:[5,7,7,7,5],O:[2,5,5,5,2],P:[6,5,6,4,4],Q:[2,5,5,7,3],R:[6,5,6,5,5],S:[3,4,2,1,6],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],Y:[5,5,2,2,2],Z:[7,1,2,4,7],'?':[6,1,2,0,2]};
  const labels={keiner:'NIEMAND',laufbahn:'KARRIERE',qualifikation:'ABSCHLUSS',baeckerei:'BAECKER',cafe:'CAFE',laden:'LADEN',werkstatt:'WERKSTATT',atelier:'ATELIER','zum-geschaeft':'ZUM LADEN',produzieren:'WARE MACHEN','mitarbeiter-arbeitet':'TEAM ARBEIT',schliessen:'SCHLIESSEN',selbst:'OHNE TEAM','kein-kunde':'KEIN KUNDE'};
  function caption(A, value,x,y,w) {
    const s=String(value||'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Z ?]/g,'').slice(0,11);
    const left=x+Math.floor((w-s.length*4+1)/2);
    for(let i=0;i<s.length;i++) if(glyph[s[i]]) for(let r=0;r<5;r++) for(let c=0;c<3;c++)
      if(glyph[s[i]][r]&(1<<(2-c)))A.R(left+i*4+c,y+r,1,1,'#674d40');
  }
  const tile = (id, icon, tap, dim, bottom, price) => ({ id, dim: !!dim, badge:price, draw(A,x,y,w,h) {
    A.icon(icon, x + Math.floor(w / 2) - 7, y + 6);
    caption(A,labels[id],x,y+22,w);
    if (bottom) bottom(A,x,y,w,h);
  }, tap });
  function dots(A,x,y,w,h,count,max,col) {
    const left = x + Math.floor((w - max * 4) / 2);
    for (let i=0;i<max;i++) A.R(left + i*4, y+h-9, 3, 5, i<count ? col : '#d4c6b6');
  }
  function portrait(id, c, tap, icon, dim) {
    return { id, dim: !!dim, draw(A,x,y,w,h) {
      const m = PS.Life.metrics(c);
      if (m) A.drawHead(c,x+Math.floor((w-m.hw)/2),y+5,m.hw,m.hh,'happy',c.look);
      caption(A,c.name||(/^(mama|papa|oma|opa)$/.test(c.id)?c.id:'Gast'),x,y+21,w);
      if (icon) A.icon(icon,x+Math.floor(w/2)-7,y+h-16);
    },tap };
  }
  let selected = null, closing = null;
  function spec(S) {
    const candidates = PS.Haushalt.alle(S).filter(c => adult(c) && own(S,c));
    const c = candidates.find(x => x.id === selected) || candidates[0];
    selected = c ? c.id : null;
    const persons = candidates.map(x => portrait(x.id,x,st => { selected=x.id; closing=null; refresh(st); return true; }, x===c?'star':null, !present(S,x)));
    const tabs = [{icon: ID + ':person',items: persons.length ? persons : [tile('keiner',ID+':person',()=>false,true)]}];
    if (c) {
      const r = career(S,c), d = shop(c), o = station(S,d && art(d.art)), here = !!o && atBusiness(c,o);
      tabs.push({icon:'star',items:[tile('laufbahn','star',()=>false,false,(A,x,y,w,h)=>dots(A,x,y,w,h,r.stufe,3,'#e9b64d')),
        tile('qualifikation',ID+':buero',()=>false,false,(A,x,y,w,h)=>dots(A,x,y,w,h,Math.min(5,r.qualifikationen.length),5,'#4d9475'))]});
      if (!d) tabs.push({icon: ID+':kiste',items: BETRIEBE.map(b=>tile(b.id,b.icon,st=>openShop(st,c.id,b.id),!station(S,b),(A,x,y,w,h)=>{if(!station(S,b)) A.icon(ID+':aus',x+w-15,y+h-16);}))});
      else {
        const b=art(d.art), x=person(S,d.mitarbeiter);
        tabs.push({icon:b.icon,items:[tile('zum-geschaeft',ID+':pfeil',st=>goShop(st,c.id),!o),
          tile('produzieren',b.icon,st=>produce(st,c.id,false),!here||d.bestand>=CAP||!PS.Wallet.canPay(S,b.cost),(A,x,y,w,h)=>dots(A,x,y,w,h-8,d.bestand,CAP,b.color),PS.Wallet.enabled(S)?b.cost:undefined),
          tile('mitarbeiter-arbeitet',ID+':werkzeug',st=>produce(st,c.id,true),!here||!x||d.bestand>=CAP||!PS.Wallet.canPay(S,b.cost+WAGE),null,PS.Wallet.enabled(S)?b.cost+WAGE:undefined),
          tile('schliessen',ID+':aus',st=>{if(d.bestand&&closing!==c.id){closing=c.id;refresh(st);return true;}closing=null;return closeShop(st,c.id,true);},false,
            closing===c.id?(A,x,y,w,h)=>A.icon(ID+':aus',x+Math.floor(w/2)-7,y+h-15):null)]});
        const workers=S.chars.filter(x=>x!==c&&present(S,x)&&o&&atBusiness(x,o));
        tabs.push({icon:ID+':werkzeug',items:[tile('selbst',ID+':aus',st=>assign(st,c.id,null),!here)].concat(workers.map(x=>portrait(x.id,x,st=>assign(st,c.id,x.id),x.id===d.mitarbeiter?'star':undefined,!here)))});
        const clients=PS.Haushalt.alle(S).filter(x=>availableBuyer(S,c,x,d,o));
        tabs.push({icon:ID+':muenze',items:clients.length?clients.map(x=>portrait(x.id,x,st=>loc(x)!==loc(o)?invite(st,c.id,x.id):Math.abs(c.x-x.x)>65?meetBuyer(st,c.id,x.id):sell(st,c.id,x.id),loc(x)===loc(o)&&Math.abs(c.x-x.x)<=65?ID+':muenze':ID+':pfeil',!here|| (loc(x)===loc(o)&&!d.bestand))):[tile('kein-kunde',ID+':person',()=>false,true)]});
      }
    }
    return {id:PANEL,pack:ID,stay:true,tabs};
  }
  function refresh(S) { if (aktiv(S) && PS.UI.panel.isOpen(PANEL)) PS.UI.panel.update(spec(S)); }
  function show(S) { closing=null; return aktiv(S) && PS.UI.panel.open(spec(S)); }
  function drawBoard(x,y,w,h) {
    const A=PS.Art;
    A.R(x+1,y+1,w-1,h-1,'#755845'); A.R(x,y,w-1,h-1,'#ddba83'); A.R(x+2,y+2,w-5,h-5,'#f9e9c9');
    A.R(x+4,y+4,11,2,'#987456'); A.R(x+4,y+8,5,5,'#4d9475'); A.R(x+11,y+8,4,5,'#e9b64d'); A.R(x+4,y+15,11,2,'#987456');
  }
  function ensureBoards(S) {
    if (!aktiv(S)) return;
    for (const c of PS.Haushalt.eigeneBewohner(S)) if (adult(c)) data(c);
    const homes=PS.Haushalt.alle(S).filter(c=>own(S,c)&&adult(c)).map(home).filter(k=>!!k&&PS.Loc.get(k));
    for (const k of new Set([PS.Loc.home,...homes,...BETRIEBE.filter(b=>station(S,b)).map(b=>b.loc)])) {
      const L=PS.Loc.get(k), t=PS.R.types[BOARD];
      if (!L || S.objects.some(o=>o.type===BOARD&&loc(o)===k) || S.objects.filter(o=>loc(o)===k).length>=PS.LIMITS.objectsPerLoc) continue;
      // Nur freie Wandfläche innerhalb eines Raums, nie Möbel umstellen oder Kram verdrängen.
      let added=false;
      for (let level=0;level<L.levels.length&&!added;level++) {
        for (let x=k==='stadt'?216:10;x+t.w<L.width-8;x+=4) {
          const ra=L.roomAt(level,x), rb=L.roomAt(level,x+t.w);
          if (ra!==rb || (k===PS.Loc.home&&!ra)) continue;
          if (!PS.World.isFree(k,level,x,t.w,S,null,t)) continue;
          if (PS.World.addObject(S,{type:BOARD,loc:k,level,x,reason:ID})) {added=true;break;}
        }
      }
    }
  }
  function hideBoards(S) {
    for (const o of S.objects.slice()) if (o.type===BOARD) PS.World.removeObject(S,o.id,ID);
    if (PS.UI.panel.isOpen(PANEL)) PS.UI.panel.close();
  }
  function sanitize(S) {
    for (const c of PS.Haushalt.alle(S)) {
      const d=rec(c); if (!d) continue;
      if (typeof d!=='object'||Array.isArray(d)) {delete c.ext[ID];continue;}
      const k={}; for (const j of ['baeckerei','laden','praxis','feuerwehr','gaertnerei','werkstatt','zoo','bau']) {
        const r=d.karriere&&d.karriere[j]; if (r&&typeof r==='object') k[j]={tage:n(r.tage,9999),punkte:n(r.punkte,9999)};
      }
      const b=d.betrieb, stock=b&&n(b.bestand,CAP);
      c.ext[ID]={karriere:k,letzterArbeitstag:Number.isInteger(d.letzterArbeitstag)?Math.max(-1,Math.min(day(S),d.letzterArbeitstag)):-1,
        betrieb:b&&art(b.art)?{art:b.art,bestand:stock,bezahlt:n(b.bezahlt,stock),verkaeufe:n(b.verkaeufe,99999),mitarbeiter:scalar(b.mitarbeiter),
          kundentag:n(b.kundentag,day(S)),kunden:Array.isArray(b.kunden)?[...new Set(b.kunden.filter(scalar))].slice(0,32):[]}:null};
    }
  }
  PS.Packs.register({
    id:ID,version:1,coreApi:2,title:'Berufsleben',canDisable:true,requires:['grundhaus'],optional:['berufe','geld','stadt','freizeitorte','bildung'],
    icons,types:{[BOARD]:{w:20,h:21,wall:32,place:'beides',layer:PS.LAYER.WALL,movable:false,draw:drawBoard,tap:show}},
    actions:{[ACTION]:{plan(){return null;},run(){return false;},arrive,done:complete}},
    on:{'berufe:feierabend':shift,spielweiseChanged(e){if(aktiv(e.S))ensureBoards(e.S);else hideBoards(e.S);},
      charSpawned(e){if(aktiv(e.S)&&adult(e.c)&&PS.Haushalt.istEigen(e.S,home(e.c)))data(e.c);},
      charStageChanged(e){if(aktiv(e.S)&&adult(e.c)&&PS.Haushalt.istEigen(e.S,home(e.c)))data(e.c);},
      homeChanged(e){if(aktiv(e.S)&&adult(e.c)&&PS.Life.groupOf(e.from)===PS.Loc.home)data(e.c);ensureBoards(e.S);},
      objectTapped(e){if(aktiv(e.S)&&e.o.type==='berufe:jobtafel'&&!e.S.objects.some(o=>o.type===BOARD&&loc(o)===loc(e.o)))show(e.S);},
      locationEnter(e){refresh(e.S);},charRemoved(e){refresh(e.S);},dayStart(e){refresh(e.S);}},
    newGame:ensureBoards,added:ensureBoards,tickSlow:refresh,loaded(S){selected=null;closing=null;sanitize(S);if(aktiv(S))ensureBoards(S);else hideBoards(S);},
    ui:{parentMenu:[{id:ID+':buero',label:'Bürotafeln für Lebensgeschichte aufhängen',order:62,run(S){if(!aktiv(S))return 'Nur in der Lebensgeschichte verfügbar.';ensureBoards(S);return 'Die freie Bürotafel zeigt Laufbahn und Geschäft.';}}]},
    api:{laufbahn:career,gruenden:openShop,schliessen:closeShop,zuweisen:assign,produzieren:produce,einladen:invite,verkaufen:sell,zumBetrieb:goShop,
      betrieb(S,c){const d=shop(person(S,c));return d?Object.assign({},d,{kunden:d.kunden.slice()}):null;},oeffnen:show,
      betriebArten:BETRIEBE.map(b=>Object.freeze({id:b.id,loc:b.loc,station:b.station,kosten:b.cost,preis:b.price}))},
  });
})(globalThis.PS = globalThis.PS || {});


