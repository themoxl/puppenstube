// HD-9 Eigener Garten & Obstbau. Beete bleiben echte Garten-Pflanzen; Ernte wird nie doppelt gezählt.
// Der optionale Dorfmarkt bzw. bestehende Verkaufsstand verkaufen ausschließlich tatsächliche Waren.
(function (PS) {
  'use strict';
  const ID = 'landwirtschaft', N = k => ID + ':' + k, ORT = 'grundstueck:landhaus', PANEL = N('gartenplan');
  const BOARD = N('tafel'), SHED = N('gartenhaus'), GLASS = N('gewaechshaus'), BED = 'garten:beet', HIGH = 'garten:hochbeet';
  const STAND = 'geld:verkaufsstand', SEED = 'garten:samenkiste', CAN = 'garten:giesskanne';
  const STAGES = ['kleinkind','kind','teen','erwachsen','senior'];
  const SITES = ['zuhause', ORT], LIMIT = 36;
  const CROPS = ['moehre','riesenmoehre','tomate','erdbeere','salat','kuerbis','riesenkuerbis','sonnenblume'].map(s => 'garten:' + s);
  const FRUITS = [
    { id: 'apfel', name: 'Apfelbaum', tree: N('apfelbaum'), type: N('apfel'), color: '#cf534a', light:'#eb8d55', zutat:'apfel', w:32, h:43, cost:8, wert:2 },
    { id: 'birne', name: 'Birnbaum', tree: N('birnbaum'), type: N('birne'), color: '#a2ba59', light:'#dcdb71', zutat:null, w:32, h:43, cost:8, wert:2 },
    { id: 'heidelbeere', name: 'Heidelbeeren', tree: N('beerenstrauch'), type: N('heidelbeere'), color: '#58659c', light:'#a0b0d7', zutat:'beeren', w:24, h:19, cost:5, wert:2 },
  ];
  const PRODUCTS = CROPS.concat(FRUITS.map(f => f.type));
  const treeMap=new Map(FRUITS.map(f=>[f.tree,f])),fruitMap=new Map(FRUITS.map(f=>[f.type,f]));
  const byTree = t => treeMap.get(t), byFruit = t => fruitMap.get(t);
  const P = { ink:'#655345', wood:'#aa7748', woodL:'#d7aa69', roof:'#9a6455', grass:'#428865', leaf:'#65ad6b', leafL:'#9acd80', soil:'#926441', glass:'#badfcf', sun:'#f2d689' };
  const active = S => !!(PS.Haushalt && PS.Haushalt.erweitert(S));
  const locOf = o => PS.Life.locOf(o);
  const api = id => PS.Packs.api(id);
  const num = v => Number.isFinite(v) ? Math.max(0, v) : 0;
  const isSite = loc => SITES.includes(loc);
  const fallbackAreas = new WeakMap();
  function own(S, loc) {
    if (!isSite(loc) || !PS.Loc.get(loc)) return false;
    if (loc === PS.Loc.home) return true;
    const b = api('grundstueck');
    return !!(b && b.istEigen(S,loc));
  }
  function areas(S, loc) {
    if (!own(S,loc)) return [];
    const b = api('grundstueck'), L = PS.Loc.get(loc);
    if (loc===PS.Loc.home && fallbackAreas.has(L)) return fallbackAreas.get(L);
    if (b && b.gartenFlaechen) {
      const a = b.gartenFlaechen(S,loc);
      if (Array.isArray(a) && a.length) {
        const out=a.filter(r=>r && r.loc===loc && Number.isInteger(r.level) && L.levels[r.level] && Number.isFinite(r.x0) && Number.isFinite(r.x1));
        if(loc===PS.Loc.home)fallbackAreas.set(L,out);
        return out;
      }
    }
    if (loc !== PS.Loc.home) return [];
    // Ohne Grundstück-Pack sichere Gartenintervalle aus den tatsächlichen Geometrie-Daten des Orts gewinnen.
    if (fallbackAreas.has(L)) return fallbackAreas.get(L);
    const out = []; let start = null;
    for (let x = 0; x <= L.width; x++) {
      const outside = x < L.width && L.isOutdoor(x,L.floorY(0)-5);
      if (outside && start === null) start = x;
      if (!outside && start !== null) { if (x-start>=12) out.push({loc,level:0,x0:start,x1:x}); start=null; }
    }
    fallbackAreas.set(L,out); return out;
  }
  function insideArea(S,loc,level,x,w,list) {
    const L = PS.Loc.get(loc);
    return !!(L && (list||areas(S,loc)).some(a => a.level===level && a.x0<=x && a.x1>=x+w) &&
      L.isOutdoor(x+1,L.floorY(level)-5) && L.isOutdoor(x+w-1,L.floorY(level)-5));
  }
  function here(S,loc,type) { return S.objects.filter(o=>!o.held && locOf(o)===loc && (!type || o.type===type)); }
  function spot(S,loc,type,used,prefer) {
    const t = PS.R.types[type], L=PS.Loc.get(loc);
    if (!t || !L) return null;
    // Kleine Abstände halten Bauteile lesbar. Keine Belegung durch bestehende Türen, Möbel oder Felder.
    const list=areas(S,loc).slice();
    if (Number.isFinite(prefer)) list.sort((a,b)=>Math.abs(a.x0-prefer)-Math.abs(b.x0-prefer));
    for (const r of list) {
      const candidates=[];
      for (let x=Math.ceil(r.x0)+1;x+t.w<=Math.floor(r.x1)-1;x+=2) candidates.push(x);
      if (Number.isFinite(prefer)) candidates.sort((a,b)=>Math.abs(a-prefer)-Math.abs(b-prefer));
      for (const x of candidates) {
        if (!insideArea(S,loc,r.level,x,t.w,list) || (L.placeX && !t.wall && L.placeX(r.level,x,t.w)!==x)) continue;
        if ((used||[]).some(a=>a.level===r.level&&!t.wall&&x<a.x+a.w&&x+t.w>a.x)) continue;
        if (PS.World.isFree(loc,r.level,x,t.w,S,null,type)) return {loc,level:r.level,x};
      }
    }
    return null;
  }
  function validObj(S,o,type) { return !!(o && S.objects.includes(o) && (!type||o.type===type) && !o.held && o.fallY==null && own(S,locOf(o))); }
  function activePerson(S,c,loc) { return !!(c && S.chars.includes(c) && STAGES.includes(c.stage) && locOf(c)===loc && !['held','carried','travel','fall'].includes(c.mode)); }
  function gardenObj(S,o) { return !!(validObj(S,o) && insideArea(S,locOf(o),o.level,o.x,PS.R.types[o.type].w)); }
  function sanitize(raw) {
    const out={lager:{},ertraege:0};
    if (!raw || typeof raw!=='object' || Array.isArray(raw)) return out;
    out.ertraege=Math.min(99999,Math.floor(num(raw.ertraege)));
    for (const site of SITES) {
      const v=raw.lager && raw.lager[site];
      if (!v || typeof v!=='object' || Array.isArray(v)) continue;
      const row={}; let rest=LIMIT;
      for (const key of PRODUCTS) {
        const n=Math.min(rest,Math.floor(num(v[key])));
        if (n>0) { row[key]=n; rest-=n; }
      }
      if (rest<LIMIT) out.lager[site]=row;
    }
    return out;
  }
  const data = S => S.ext[ID] || (S.ext[ID]=sanitize(null));
  const read = S => S.ext[ID] || {lager:{},ertraege:0};
  const stockAt = (S,loc) => read(S).lager[loc] || {};
  const amount = (S,loc) => PRODUCTS.reduce((n,k)=>n+num(stockAt(S,loc)[k]),0);
  function ernteVorrat(S,loc) {
    const out={};
    for (const site of SITES) if ((loc==null || site===loc) && own(S,site)) for (const key of PRODUCTS) {
      const n=num(stockAt(S,site)[key]); if(n) out[key]=(out[key]||0)+n;
    }
    return out;
  }
  function nimmErnte(S,loc,key) {
    if (!active(S) || !PRODUCTS.includes(key) || !PS.R.types[key]) return false;
    const site=SITES.find(s=>(loc==null||s===loc)&&own(S,s)&&num(stockAt(S,s)[key])>0);
    if (!site) return false;
    const row=data(S).lager[site]; if (--row[key]===0) delete row[key];
    if (!Object.keys(row).length) delete data(S).lager[site];
    return true;
  }
  function put(S,loc,key) {
    if (!PRODUCTS.includes(key) || !PS.R.types[key] || amount(S,loc)>=LIMIT) return false;
    const all=data(S).lager, row=all[loc]||(all[loc]={}); row[key]=(row[key]||0)+1; return true;
  }
  function shedAt(S,loc) { return here(S,loc,SHED).find(o=>gardenObj(S,o)); }
  function einlagern(S,shed,o) {
    if (!active(S) || !gardenObj(S,shed) || shed.type!==SHED || !validObj(S,o) || locOf(o)!==locOf(shed) ||
      !PRODUCTS.includes(o.type) || (o.state && o.state.gegessen) || (o.occ && Object.values(o.occ).some(Boolean)) || o.fallY!=null || amount(S,locOf(shed))>=LIMIT) return false;
    const key=o.type, loc=locOf(shed);
    if (!PS.World.removeObject(S,o.id,ID+':einlagern')) return false;
    return put(S,loc,key);
  }
  function einlagernHand(S,shed,c) {
    if (!active(S) || !gardenObj(S,shed) || shed.type!==SHED || !activePerson(S,c,locOf(shed)) || !PRODUCTS.includes(c.item) || amount(S,locOf(shed))>=LIMIT) return false;
    const got=PS.Sim.take(S,c); return !!(got && put(S,locOf(shed),got.id));
  }
  function sammeln(S,loc) {
    if (!active(S)) return 0;
    const h=shedAt(S,loc); if(!h) return 0;
    let n=0;
    for (const o of here(S,loc).slice()) if (einlagern(S,h,o)) n++;
    return n;
  }
  function ausGartenVorrat(S,loc,name) {
    const g=api('garten'), key='garten:'+name;
    // Der ursprüngliche Garten-Vorrat ist global, deshalb ausdrücklich in das gewählte Lager übertragen.
    // Niemals die schon als Bodenobjekte ausgelegten Erträge zugleich als Vorrat ansehen.
    if(!active(S)||!own(S,loc)||!shedAt(S,loc)||!g||!CROPS.includes(key)||!PS.R.types[key]||amount(S,loc)>=LIMIT||!num(g.vorrat(S)[name]))return false;
    if(!g.nimmVorrat(S,name))return false;
    return put(S,loc,key);
  }
  function looseAt(S,loc,key,near) {
    if (!PS.R.types[key] || here(S,loc).length>=PS.LIMITS.objectsPerLoc-1) return null;
    const pos=spot(S,loc,key,[],near);
    if (!pos) return null;
    return PS.World.addObject(S,Object.assign({type:key,reason:ID+':ernte'},pos));
  }
  function heraus(S,loc,key,c) {
    if (!active(S) || !own(S,loc) || !PRODUCTS.includes(key) || !PS.R.types[key] || !num(stockAt(S,loc)[key])) return false;
    const shed=shedAt(S,loc); if(!shed) return false;
    // In die vorhandene Hand nur bei Platz, damit kein anderes Inventar-Ding verschwindet.
    if (activePerson(S,c,loc) && !c.item && PS.Sim.give(S,c,key,{from:null})) return nimmErnte(S,loc,key);
    const o=looseAt(S,loc,key,shed.x+PS.R.types[SHED].w);
    if (!o) return false;
    if (nimmErnte(S,loc,key)) return true;
    PS.World.removeObject(S,o.id,'landwirtschaft:rollback'); return false;
  }
  function kueche(S,loc,key) {
    if (!active(S) || !shedAt(S,loc) || !num(stockAt(S,loc)[key])) return false;
    const cook=api('kochen'), z=cook && cook.zutatVon(key);
    if (!z || cook.vorrat(S,z)>=9) return false;
    if (!nimmErnte(S,loc,key)) return false;
    if (cook.vorratDazu(S,z,1)) return true;
    put(S,loc,key); return false;
  }
  function futter(S,loc) {
    return nimmErnte(S,loc,'garten:moehre') || nimmErnte(S,loc,'garten:riesenmoehre') || nimmErnte(S,loc,N('apfel'));
  }
  const glow=(S,o,c,art)=>{ if(c) PS.Sim.say(c,'happy',2); PS.Sim.puff(S,locOf(o),art,o.x+PS.R.types[o.type].w/2,PS.Loc.get(locOf(o)).floorY(o.level)-15,4,{spread:6,vy:-9}); };
  function giessen(S,o,c) {
    if(!active(S)||!gardenObj(S,o)||!byTree(o.type)|| (c&&!activePerson(S,c,locOf(o)))) return false;
    // Wasser ist ein Wachstumsbonus, nie ein Zwang. Wiederholtes Tippen beschleunigt nicht beliebig.
    if(num(o.state.wet)>=0.95) return false;
    o.state.wet=1; glow(S,o,c,'sparkle');
    PS.emit(ID+':gegossen',{S,c:c||null,o,typ:o.type,loc:locOf(o)});return true;
  }
  function ernten(S,o,c) {
    if(!active(S)||!gardenObj(S,o)||!byTree(o.type)||num(o.state.g)<1 || (c&&!activePerson(S,c,locOf(o)))) return false;
    const f=byTree(o.type),loc=locOf(o), out=looseAt(S,loc,f.type,o.x+f.w);
    // Ist kein Bodenplatz frei, ernten wir nur bei tatsächlichem vorhandenem Lagerplatz. Die Pflanze bleibt sonst reif.
    if(!out && !(shedAt(S,loc)&&put(S,loc,f.type))) return false;
    o.state.g=0; o.state.zyklen=Math.min(999,num(o.state.zyklen)+1);
    data(S).ertraege=Math.min(99999,data(S).ertraege+1);
    glow(S,o,c,'sparkle'); if(c) PS.Skills.practice(S,c,'gaertnern',4);
    PS.emit(ID+':geerntet',{S,c:c||null,o,typ:f.type,loc,anzahl:1});
    return true;
  }
  function treeTap(S,o) { if (!active(S)) return; if (num(o.state.g)>=1) ernten(S,o,null); else giessen(S,o,null); }
  function treeUseEnd(S,c,o,interrupted) { if(!interrupted) { if(num(o.state.g)>=1) ernten(S,o,c); else giessen(S,o,c); } }
  function glassBeds(S,o) { return here(S,locOf(o)).filter(b=>b.type===HIGH && b.level===o.level && b.x>=o.x && b.x+PS.R.types[HIGH].w<=o.x+PS.R.types[GLASS].w); }
  function tickSlow(S) {
    const weg=S.objects.filter(o=>byFruit(o.type)&&o.state.gegessen);
    for (const o of weg) PS.World.removeObject(S,o.id,ID+':gegessen');
    if (!active(S)) return;
    const winter=PS.Cal.season(S)==='winter', regen=PS.Env.weather(S)==='regen';
    for (const o of S.objects) {
      if(o.held) continue;
      if(byTree(o.type) && gardenObj(S,o)) {
        const wet=regen ? 1 : Math.max(0,num(o.state.wet)-0.02);
        o.state.wet=wet;
        // Bäume ruhen im Winter; keine Pflanze verwelkt oder verliert ihren Fortschritt.
        if(!winter && num(o.state.g)<1) o.state.g=Math.min(1,num(o.state.g)+(0.009+0.013*wet));
      } else if(o.type===GLASS && gardenObj(S,o)) {
        o.state.tropf=(num(o.state.tropf)+1)%24;
        // Reales Hochbeet unter Glas, mit derselben Gartenmechanik. Tropfbewässerung nur während Wachstum.
        const g=api('garten');
        if(g && o.state.tropf===0) for(const b of glassBeds(S,o)) {
          const planted=[0,1,2].filter(i=>g.sorteVon(b,i)).length;
          if(planted>g.reife(b)) g.giessen(S,b,null);
        }
      }
    }
  }
  function mkBuild(id,types,cost,label,icon){return {id,types,cost,label,icon};}
  const BUILDS=[mkBuild('beet',[BED],2,'BEET','beet'),mkBuild('hochbeet',[HIGH],4,'HOCHBEET','beet'),mkBuild('acker',[BED,BED,BED],6,'ACKER','acker'),
    mkBuild('gewaechshaus',[GLASS,HIGH],12,'GLASHAUS','glas'),mkBuild('gartenhaus',[SHED],10,'LAGER','lager'),
    ...FRUITS.map(f=>mkBuild(f.id,[f.tree],f.cost,f.id==='heidelbeere'?'BEEREN':f.id.toUpperCase(),f.id)),
    mkBuild('samen',[SEED],1,'SAMEN','samen'),mkBuild('kanne',[CAN],2,'KANNE','wasser'),mkBuild('stand',[STAND],8,'MARKT','stand')];
  function planBuild(S,loc,id) {
    const b=BUILDS.find(x=>x.id===id);
    if(!active(S)||!own(S,loc)||!b||!b.types.every(t=>PS.R.types[t]) || here(S,loc).length+b.types.length>=PS.LIMITS.objectsPerLoc || !PS.Wallet.canPay(S,b.cost)) return null;
    if(id==='gartenhaus' && here(S,loc,SHED).length) return null;
    const used=[],places=[];
    if(id==='gewaechshaus') {
      // Rahmen als Wandobjekt, Hochbeet als Bodenobjekt; ihre Geometrie überlappt gewollt.
      const w=PS.R.types[GLASS].w, hw=PS.R.types[HIGH].w, L=PS.Loc.get(loc);
      const a=areas(S,loc);
      for(const r of a) for(let x=Math.ceil(r.x0)+1;x+w<=r.x1-1;x+=2) {
        const bx=x+Math.floor((w-hw)/2);
        if(!insideArea(S,loc,r.level,x,w,a)||(L.placeX&&L.placeX(r.level,bx,hw)!==bx)) continue;
        if(PS.World.isFree(loc,r.level,x,w,S,null,GLASS)&&PS.World.isFree(loc,r.level,bx,hw,S,null,HIGH))
          return {b,places:[{type:GLASS,loc,level:r.level,x},{type:HIGH,loc,level:r.level,x:bx}]};
      }
      return null;
    }
    if(id==='acker') {
      const w=PS.R.types[BED].w, L=PS.Loc.get(loc), a=areas(S,loc);
      // Drei benachbarte echte Beete bilden einen Acker, keine verstreuten zufälligen Einzel-Objekte.
      for(const r of a) for(let x=Math.ceil(r.x0)+1;x+3*w+4<=r.x1-1;x+=2) {
        const row=[x,x+w+2,x+2*w+4];
        if(row.every(xx=>insideArea(S,loc,r.level,xx,w,a)&&(!L.placeX||L.placeX(r.level,xx,w)===xx)&&PS.World.isFree(loc,r.level,xx,w,S,null,BED)))
          return {b,places:row.map(xx=>({type:BED,loc,level:r.level,x:xx}))};
      }
      return null;
    }
    for (const t of b.types) {
      const p=spot(S,loc,t,used);
      if(!p) return null;
      places.push(Object.assign({type:t},p)); used.push({level:p.level,x:p.x,w:PS.R.types[t].w});
    }
    return {b,places};
  }
  function bauen(S,loc,id) {
    const p=planBuild(S,loc,id); if(!p) return false;
    const made=[];
    for(const spec of p.places) {
      const o=PS.World.addObject(S,Object.assign({reason:ID+':bau'},spec));
      if(o) made.push(o);
      if(!o || o.x!==spec.x || o.level!==spec.level || !gardenObj(S,o)) { for(const m of made) PS.World.removeObject(S,m.id,ID+':rollback'); return false; }
    }
    if(!PS.Wallet.pay(S,p.b.cost,{at:made[0],why:ID+':bau'})) { for(const m of made) PS.World.removeObject(S,m.id,ID+':rollback'); return false; }
    glow(S,made[0],null,'sparkle');return true;
  }
  function saeen(S,loc,sorte) {
    const g=api('garten'); if(!active(S)||!own(S,loc)||!g||!g.SORTEN.includes(sorte))return false;
    for(const o of here(S,loc))if(g.istBeet(o)&&gardenObj(S,o)&&g.saeen(S,o,sorte,null))return true;
    return false;
  }
  function wasserAlles(S,loc) {
    if(!active(S)||!own(S,loc))return false;
    let n=0;const g=api('garten');
    for(const o of here(S,loc))if(gardenObj(S,o)) { if(g&&g.istBeet(o))n+=g.giessen(S,o,null); else if(byTree(o.type)&&giessen(S,o,null))n++; }
    return n>0;
  }
  function ernteAlles(S,loc) {
    if(!active(S)||!own(S,loc))return false;
    let n=0;const g=api('garten');
    for(const o of here(S,loc).slice())if(gardenObj(S,o)) { if(g&&g.istBeet(o))n+=g.ernten(S,o,null); else if(byTree(o.type)&&ernten(S,o,null))n++; }
    return n>0;
  }

  // Originale Pixel-Zeichnungen; alle Figuren/Objekte bleiben in der normalen Render- und Trefferreihenfolge.
  const R=(x,y,w,h,c)=>PS.Art.R(x,y,w,h,c);
  function fruitArt(f,x,y,w,h) {
    R(x+2,y,1,2,P.wood); R(x+3,y,2,1,P.leaf);
    if(f.id==='heidelbeere') { R(x+1,y+2,3,3,f.color);R(x+3,y+3,3,3,f.color);R(x,y+4,3,2,f.light); }
    else { R(x+1,y+2,w-2,h-3,f.color);R(x,y+3,w,h-5,f.color);R(x+1,y+h-2,w-2,1,f.color);R(x+1,y+3,2,2,f.light); }
  }
  function treeArt(f,x,y,w,h,s) {
    const bush=f.id==='heidelbeere', bottom=y+h;
    const leafy=h-(bush?3:12);
    R(x+1,bottom-3,w-2,3,P.soil);R(x+Math.floor(w/2)-2,y+7,4,h-9,P.wood);R(x+Math.floor(w/2)-2,y+8,1,h-11,P.woodL);
    R(x+6,y+1,w-12,leafy-2,P.grass);R(x+2,y+5,w-4,leafy-8,P.grass);R(x+8,y,w-16,3,P.grass);
    R(x+4,y+4,w-8,leafy-9,P.leaf);R(x+7,y+2,w-14,4,P.leafL);
    for(let i=0;i<5;i++){const fx=x+4+((i*9+3)%(w-9)),fy=y+6+((i*7+1)%Math.max(3,leafy-10));R(fx,fy,3,2,P.leafL);}
    if(num(s&&s.g)>=0.35){for(let i=0;i<4;i++){const fx=x+4+((i*11)%(w-10)),fy=y+4+((i*5+4)%Math.max(3,leafy-7));R(fx,fy,3,1,P.wood);R(fx,fy+1,3,3,num(s.g)>=1?f.color:'#bfd48e');R(fx,fy+1,1,1,num(s.g)>=1?f.light:'#e8eab9');}}
    if(num(s&&s.wet)>0.5) R(x+2,bottom-2,w-4,1,'#615043');
  }
  function drawShed(x,y,w,h) {
    R(x+2,y+7,w-4,h-7,P.wood);R(x+3,y+8,w-6,h-9,P.woodL);
    for(let i=10;i<h-1;i+=5)R(x+3,y+i,w-6,1,P.wood);
    R(x+3,y+3,w-6,5,P.roof);R(x+7,y,w-14,3,P.roof);R(x,y+7,w,3,P.ink);
    R(x+5,y+15,9,h-15,P.ink);R(x+6,y+16,7,h-17,'#e5bf88');R(x+11,y+25,1,2,P.ink);
    R(x+w-14,y+14,9,10,P.ink);R(x+w-13,y+15,7,8,P.glass);R(x+w-10,y+15,1,8,'#e5ead0');R(x+w-13,y+18,7,1,'#e5ead0');
    R(x+w-16,y+h-8,13,7,P.wood);R(x+w-15,y+h-7,11,2,P.woodL);R(x+w-13,y+h-9,3,3,'#cc6657');R(x+w-9,y+h-9,3,3,P.leafL);
  }
  function drawGlass(x,y,w,h) {
    R(x+2,y+12,w-4,h-12,'#cee5cc');R(x+6,y+7,w-12,6,'#badfcf');R(x+10,y+4,w-20,4,'#a5cec0');R(x+15,y,w-30,4,'#a5cec0');
    R(x+1,y+11,w-2,2,'#638c7c');R(x+6,y+6,w-12,1,'#638c7c');R(x+14,y,w-28,2,'#638c7c');
    R(x+2,y+12,2,h-12,'#638c7c');R(x+w-4,y+12,2,h-12,'#638c7c');R(x+Math.floor(w/2),y+9,1,h-9,'#94bda7');
    R(x+3,y+h-4,w-6,3,P.soil);R(x+3,y+14,8,2,'#e8f4dc');R(x+4,y+16,1,9,'#e8f4dc');R(x+w-11,y+15,7,2,'#e8f4dc');
  }
  function drawBoard(x,y,w,h){R(x+1,y+2,w-1,h-2,P.wood);R(x,y,w-1,h-1,P.woodL);R(x+2,y+2,w-5,h-5,'#fff0cc');R(x+3,y+4,w-8,2,P.leaf);R(x+5,y+8,4,7,'#cf8252');R(x+5,y+7,4,2,P.leaf);R(x+11,y+8,4,6,P.grass);R(x+12,y+7,2,2,P.leafL);}
  const types={
    [BOARD]:{w:20,h:19,wall:28,place:'aussen',layer:PS.LAYER.WALL,movable:false,draw:drawBoard,tap(S,o){oeffnen(S,locOf(o));}},
    [SHED]:{w:32,h:36,place:'aussen',layer:PS.LAYER.BACK,movable:false,draw:drawShed,tap(S,o){oeffnen(S,locOf(o),2);},receive:einlagernHand},
    [GLASS]:{w:38,h:40,wall:1,place:'aussen',layer:PS.LAYER.WALL,movable:false,state:{tropf:0},persist:['tropf'],draw:drawGlass,tap(S,o){oeffnen(S,locOf(o),1);}},
  },items={};
  for(const f of FRUITS){
    types[f.tree]={w:f.w,h:f.h,place:'aussen',layer:PS.LAYER.TALL,movable:false,skill:'gaertnern',tags:['garten','natur','obstbaum'],state:{g:0,wet:0,zyklen:0},persist:['g','wet','zyklen'],draw(x,y,w,h,s){treeArt(f,x,y,w,h,s);},tap:treeTap,
      receive(S,o,c){return c.item===CAN&&giessen(S,o,c);},use:{dur:4,pose:N('obstpflege'),slots:[Math.floor(f.w/2)],ads:{fun:4},stages:STAGES,end:treeUseEnd}};
    types[f.type]={w:7,h:7,place:'beides',layer:PS.LAYER.SMALL,movable:true,item:f.type,state:{gegessen:0},persist:['gegessen'],tags:['ding','essen','obst','ernte'].concat(f.zutat?['zutat:'+f.zutat]:[]),draw(x,y,w,h){fruitArt(f,x,y,w,h);},use:{dur:3,pose:'eat',slots:[3],ads:{hunger:8},stages:STAGES,end(S,c,o,interrupted){if(!interrupted)o.state.gegessen=1;}}};
    items[f.type]={objType:f.type,wert:f.wert,stages:STAGES,draw(x,y){fruitArt(f,x-2,y-2,6,6);},use:{dur:3,pose:'eat',ads:{hunger:8},consume:true}};
    if(f.zutat)items[f.type].zutat=f.zutat;
  }
  // Karten mit unterscheidbaren Pixel-Symbolen und Beschriftung. Preise sind echte Wallet-Kosten.
  const icons={};
  const bitmap=(id,rows,pal)=>{icons[N(id)]={rows,pal};};
  bitmap('beet',['.......','..g.g..','.ggggg.','wwwwwww','bbbbbbb','.bbbbb.','.......'],{g:P.leaf,w:P.woodL,b:P.wood});
  bitmap('acker',['g.g.g.g','ggggggg','bbbbbbb','g.g.g.g','ggggggg','bbbbbbb','bbbbbbb'],{g:P.leaf,b:P.soil});
  bitmap('glas',['..ggg..','.ggggg.','gwwwwwg','gwwgwwg','gwwgwwg','gbgggbg','ggggggg'],{g:'#638c7c',w:P.glass,b:P.soil});
  bitmap('lager',['..rrr..','.rrrrr.','rrrrrrr','.wwwww.','.wbbww.','.wbbyw.','.wbbww.'],{r:P.roof,w:P.woodL,b:P.ink,y:P.sun});
  bitmap('wasser',['.....g.','..gggg.','.gggggg','.gwwgg.','.ggggg.','..ggg..','.......'],{g:'#659ca6',w:'#93d1dc'});
  bitmap('stand',['rrrrrrr','rwrwrwr','wwwwwww','w.....w','w.g.r.w','wwwwwww','w.....w'],{r:P.roof,w:P.woodL,g:P.leaf});
  bitmap('samen',['..bbb..','.bbbbb.','.bgggb.','.bgggb.','.bgggb.','.bbbbb.','..bbb..'],{b:P.woodL,g:P.leaf});
  for(const f of FRUITS)bitmap(f.id,['..g.g..','.ggggg.','.gfffg.','.ggfgg.','..ggg..','...b...','..bbb..'],{g:P.leaf,f:f.color,b:P.wood});
  bitmap('ernte',['.g.g.g.','.ggggg.','wfffffw','wwwwwww','.wwwww.','.w.w.w.','.......'],{g:P.leaf,w:P.woodL,f:'#c47753'});
  bitmap('kueche',['..rrr..','.rwwrr.','rrrrrrr','.wrrrw.','.wwwww.','..bbb..','.......'],{r:P.roof,w:P.sun,b:P.ink});
  bitmap('pfeil',['...g...','...gg..','gggggg.','ggggggg','gggggg.','...gg..','...g...'],{g:P.leaf});
  const FONT={A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',Z:'111001010100111',0:'111101101101111',1:'010110010010111',2:'110001010100111',3:'110001010001110',4:'101101111001001',5:'111100110001110',6:'011100110101010',7:'111001010010010',8:'010101010101010',9:'010101011001110'};
  function label(A,s,x,y,w){s=String(s).toUpperCase().slice(0,11);const xx=x+Math.max(1,Math.floor((w-s.length*4)/2));for(let i=0;i<s.length;i++){const f=FONT[s[i]]||'';for(let j=0;j<15;j++)if(f[j]==='1')A.R(xx+i*4+j%3,y+Math.floor(j/3),1,1,P.ink);}}
  function tile(id,txt,icon,tap,opt){const e=opt||{};return {id:N(id),badge:e.price,dim:!!e.dim,draw(A,x,y,w,h){A.icon(N(icon),x+Math.floor(w/2)-7,y+5);label(A,txt,x,y+22,w);if(e.n!=null)label(A,String(e.n),x,y+30,w);},tap};}
  function named(key){const n=key.split(':')[1];return {riesenmoehre:'R.MOEHRE',riesenkuerbis:'R.KUERBIS',heidelbeere:'BEEREN',sonnenblume:'BLUMEN',moehre:'MOEHRE',kuerbis:'KUERBIS'}[n]||n.toUpperCase();}
  function chooseC(S,loc){const c=PS.Sim.findChar(S,S.selectedId);return activePerson(S,c,loc)?c:null;}
  function panelSpec(S,loc,tab){
    if(!active(S)||!own(S,loc))return null;
    const b=BUILDS.filter(d=>d.types.every(t=>PS.R.types[t])).map(d=>tile('bau:'+d.id,d.label,d.icon,s=>bauen(s,loc,d.id)&&oeffnen(s,loc,0),{price:d.cost,dim:!planBuild(S,loc,d.id)}));
    const g=api('garten'), care=(g?g.SORTEN.map(k=>tile('saat:'+k,named('garten:'+k),'samen',s=>saeen(s,loc,k)&&oeffnen(s,loc,1))):[]);
    care.push(tile('wasser','GIESSEN','wasser',s=>wasserAlles(s,loc)&&oeffnen(s,loc,1)),tile('ernte','ERNTEN','ernte',s=>ernteAlles(s,loc)&&oeffnen(s,loc,1)));
    for(const o of here(S,loc).filter(a=>byTree(a.type))) { const f=byTree(o.type);care.push(tile('baum:'+o.id,num(o.state.g)>=1?'REIF':f.id.toUpperCase(),f.id,s=>{const qq=PS.Sim.findObj(s,o.id);return !!qq && (num(qq.state.g)>=1?ernten(s,qq,chooseC(s,loc)):giessen(s,qq,chooseC(s,loc)))&&oeffnen(s,loc,1);},{n:Math.round(num(o.state.g)*100)})); }
    const storage=[tile('sammeln','SAMMELN','lager',s=>sammeln(s,loc)>0&&oeffnen(s,loc,2),{n:amount(S,loc),dim:!shedAt(S,loc)})];
    if(g)for(const nome of Object.keys(g.vorrat(S))) {const n=g.vorrat(S)[nome];if(n>0&&CROPS.includes('garten:'+nome))storage.push(tile('import:'+nome,'V.'+named('garten:'+nome),'samen',s=>ausGartenVorrat(s,loc,nome)&&oeffnen(s,loc,2),{n}));}
    for(const [key,n] of Object.entries(ernteVorrat(S,loc))){const f=byFruit(key),icon=f?f.id:'ernte';storage.push(tile('heraus:'+key,named(key),icon,s=>heraus(s,loc,key,chooseC(s,loc))&&oeffnen(s,loc,2),{n}));}
    for(const [key,n] of Object.entries(ernteVorrat(S,loc))){const cook=api('kochen');if(cook&&cook.zutatVon(key))storage.push(tile('kochen:'+key,named(key),'kueche',s=>kueche(s,loc,key)&&oeffnen(s,loc,2),{n}));}
    // Familien können ihre Ernte am Markt anbieten: aus dem Schuppen in die Hand oder auf den Boden holen,
    // dann auf den echten Verkaufsstand ziehen. Das Geld-Pack regelt die Kundschaft und bezahlt echte Waren.
    return {id:PANEL,pack:ID,rows:2,tab:tab||0,stay:true,tabs:[{icon:N('beet'),items:b},{icon:N('wasser'),items:care},{icon:N('lager'),items:storage}]};
  }
  function oeffnen(S,loc,tab){const p=panelSpec(S,loc||PS.Loc.home,tab);return !!(p&&PS.UI&&PS.UI.panel&&PS.UI.panel.open(p));}
  function ensure(S,loc){if(!active(S)||!own(S,loc)||here(S,loc,BOARD).length)return false;const p=spot(S,loc,BOARD,[]);if(!p||here(S,loc).length>=PS.LIMITS.objectsPerLoc-1)return false;return !!PS.World.addObject(S,Object.assign({type:BOARD,reason:ID+':tafel'},p));}
  function boards(S){if(active(S))for(const loc of SITES)ensure(S,loc);else{for(const o of S.objects.filter(x=>x.type===BOARD)) PS.World.removeObject(S,o.id,ID+':tafel');if(PS.UI.panel.isOpen(PANEL))PS.UI.panel.close();}}
  PS.Packs.register({id:ID,version:1,coreApi:2,title:'Landwirtschaft & Obstgarten',requires:['grundhaus'],optional:['grundstueck','garten','kochen','geld'],canDisable:true,types,items,icons,
    poses:{[N('obstpflege')]:{face:'happy',arms(t){const a=Math.floor(t*3)%2;return [a,1-a];},bob(t){return Math.floor(t*3)%2;}}},
    save:{sanitize},newGame:boards,added:boards,loaded:boards,tickSlow,
    filters:{objectAvailable(v,e){if(!v||!e||!e.o)return v;if(byTree(e.o.type))return active(e.S)&&gardenObj(e.S,e.o);if(byFruit(e.o.type)&&e.o.state.gegessen)return false;return v;}},
    on:{spielweiseChanged(e){boards(e.S);},locationEnter(e){if(e.loc===ORT||e.to===ORT)ensure(e.S,ORT);},'grundstueck:gebaut'(e){ensure(e.S,ORT);}},
    ui:{parentMenu:[{id:N('tafel-menu'),label:'Gartenplan & Obstbau',order:75,run(S){if(!active(S))return 'Nur in der Lebensgeschichte verfügbar.';boards(S);const at=PS.UI.center();const loc=own(S,at&&at.loc)?at.loc:PS.Loc.home;PS.Eltern.close();oeffnen(S,loc);return '';}}]},
    api:{bauen,planBuild,oeffnen,panelSpec,saeen,wasserAlles,ernteAlles,giessen,ernten,einlagern,einlagernHand,sammeln,ausGartenVorrat,ernteVorrat,nimmErnte,heraus,kueche,futter,typen:()=>BUILDS.map(b=>({id:b.id,kosten:b.cost,typen:b.types.slice()}))},
  });
})(globalThis.PS = globalThis.PS || {});
