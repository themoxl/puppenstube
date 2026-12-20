// Landleben: ein gemeinsam erreichbares Dorf mit Seeufer, Wanderweg, Obstwiese,
// Markt und saisonalem Festplatz. Keine weiteren Orte oder Kinder-Knöpfe.
// Die Landschaft ist eine ruhige, gecachte Pixelkulisse. Die Spielstationen haben
// echte use-Aktionen; Marktware wird ausschließlich aus bestehenden Beständen
// entnommen. Kein zweiter Garten-, Geld- oder Vereinszustand.
(function (PS) {
  'use strict';
  const ID = 'landschaft', N = (s) => ID + ':' + s, ORT = N('dorf');
  const C = PS.C, U = PS.U, A = PS.Art, R = A.R, P = A.P, B = A.box;
  const W = 760, FY = 190, MARKT = N('marktstand'), APFEL = N('apfel'), WANDERN = N('wanderung');
  const STUFEN = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const ERNTE = ['moehre','riesenmoehre','tomate','erdbeere','salat','kuerbis','riesenkuerbis','sonnenblume'];
  const FEST = { fruehling: 'blumenfest', sommer: 'sommerfest', herbst: 'erntefest', winter: 'lichterfest' };
  const icon = (rows, pal) => ({ rows, pal });
  const ICON = icon(['..g..r.','.gg.rrr','gggwwww','gggwgw.', '..bwwww','ggb..bb','ggbbbb.'],
    {g:'#73a966',r:'#bd6957',w:'#f4e3c9',b:'#90cdd5'});
  const types = {}, placements = [], items = {};
  const tint = (c, a) => U.mix(c, C.white, a), dark = (c, a) => U.mix(c, C.ink, a);
  const day = (S) => PS.Cal.day(S), season = (S) => PS.Cal.season(S);
  const advanced = (S) => !!PS.Haushalt && PS.Haushalt.erweitert(S);
  const present = (S, c) => !!c && S.chars.includes(c) && c.loc === ORT && c.mode !== 'travel';
  const bei = (S,c,o,type) => present(S,c) && !!o && S.objects.includes(o) &&
    o.type===type && o.loc===ORT && c.level===o.level &&
    Math.abs(c.x-(o.x+types[type].w/2)) <= types[type].w/2+12 &&
    !['held','fall','carried'].includes(c.mode);
  const count = (n) => Math.min(1e6, Math.max(0, Math.floor(Number(n) || 0)));
  const date = (n) => Number.isInteger(n) && n >= 0 ? Math.min(n, 1e9) : -1;
  const named = (v, d) => Object.values(FEST).includes(v) ? v : d;
  function sanitize(d) {
    d = d && typeof d === 'object' ? d : {};
    return { obstTag: date(d.obstTag), obstHeute: Math.min(4, count(d.obstHeute)),
      festTag: date(d.festTag), fest: named(d.fest, null), geerntet: count(d.geerntet),
      verkauft: count(d.verkauft), erloes: count(d.erloes), wanderungen: count(d.wanderungen),
      feste: count(d.feste) };
  }
  function daten(S) { return S.ext[ID]; }
  function stationen(S) { return S.objects.filter((o) => o.loc === ORT && o.type.indexOf(ID + ':') === 0 && o.type !== APFEL); }
  function feedback(S, o, sound, particle, color) {
    const r = PS.Loc.of(o).objRect(o);
    o.state.wiggle = 0.3;
    PS.Sim.sfx(sound || 'tap', { at: o, volume: 0.55 });
    PS.Sim.puff(S, o.loc, particle || 'sparkle', r.cx === undefined ? r.x + r.w / 2 : r.cx,
      r.y + r.h / 3, 5, { color: color || C.yellow, spread: 10, vy: -14, life: 0.8 });
  }
  function report(S, c, o, art, extra) {
    if (!present(S, c) || !o || o.loc !== ORT) return false;
    PS.Feelings.cause(S, c, 'stolz', { staerke: 1, quelle: ID });
    PS.emit(N('aktivitaet'), Object.assign({ S, c, o, art }, extra || {}));
    return true;
  }

  // Sichtbare Spielstationen, unverrückbar und mit echten Lauf-/Benutzungsplätzen.
  function station(key, x, w, h, draw, opts) {
    const type = N(key), art = opts.art || key;
    types[type] = {
      w, h, draw, place:'aussen', movable:false, layer:PS.LAYER.FURN,
      tags: opts.tags || ['freizeit'], state:{phase:0, wiggle:0}, persist:['phase'],
      tap(S,o) {
        o.state.phase = (count(o.state.phase) + 1) % 4;
        if (opts.tap) opts.tap(S,o);
        feedback(S,o,opts.sound,opts.particle,opts.color);
      },
      use: {
        slots:opts.slots || [Math.floor(w / 2)], pose:opts.pose || 'sit', stages:opts.stages || STUFEN,
        dur:opts.dur || 5, ads:opts.manual ? {} : (opts.ads || {fun:7}), sitY:opts.sitY || 0,
        appeal:() => opts.manual ? 0 : 0.65,
        end(S,c,o,interrupted) {
          if (interrupted) return;
          if (opts.end) { opts.end(S,c,o); return; }
          feedback(S,o,opts.sound,opts.particle,opts.color);
          report(S,c,o,art);
        }
      }
    };
    placements.push({id:type,type,loc:ORT,level:0,x});
    return type;
  }

  // ---------------------------------------------------------------------
  // Ortsbild. Palette passt sich den Jahreszeiten an. Keine Zufallsaufrufe und
  // kein großes Bildblatt. Die Kulisse wird vom Kern einmal je Thema gecacht.
  function cloudHill(cx, y, w, h, col) {
    for (let i=0;i<5;i++) {
      const step = Math.round(w * (0.25 + 0.19 * i));
      R(cx-Math.floor(step/2),y+i*Math.floor(h/5),step,Math.ceil(h/5)+2,col);
    }
    R(cx-Math.floor(w/2),y+h,w,FY-y-h,col);
  }
  function farHome(x,y,w,h,wall,roof) {
    R(x,y,w,h,wall); R(x+w-4,y,4,h,dark(wall,0.12));
    const hw=Math.floor(w/2);
    for(let i=0;i<9;i++) {
      const rw=Math.round(w*(0.2+0.1*i));
      R(x+hw-Math.floor(rw/2),y-23+i*3,rw+2,3,roof);
    }
    R(x-3,y-2,w+6,3,dark(roof,0.14)); R(x+w-14,y-19,7,15,dark(wall,0.2));
    for(let j=0;j<2;j++) {
      const xx=x+8+j*(w-26); R(xx-1,y+11,13,16,dark(wall,0.1));
      R(xx,y+12,11,13,'#c7e1e4'); R(xx+5,y+12,1,13,wall); R(xx,y+17,11,1,wall);
    }
    R(x+hw-5,y+h-17,10,17,'#b99978'); R(x+hw+2,y+h-8,1,1,'#eee1b5');
  }
  function tree(cx, base, size, leaf, apple) {
    const w= Math.floor(size*0.72), x=cx-Math.floor(w/2), y=base-size;
    R(cx-3,base-Math.floor(size*0.57),7,Math.floor(size*0.57),'#9d8760');
    R(cx+1,base-Math.floor(size*0.57),3,Math.floor(size*0.57),'#856e4d');
    R(cx-14,base-3,29,3,'#9cc17d');
    R(x+Math.floor(w/6),y+7,w-Math.floor(w/3),Math.floor(size*.47),dark(leaf,.12));
    R(x,y+15,w,Math.floor(size*.38),dark(leaf,.12));
    R(x+4,y+11,w-9,Math.floor(size*.38),leaf);
    R(x+12,y+4,w-24,Math.floor(size*.22),tint(leaf,.16));
    R(x+6,y+14,Math.floor(w*.33),7,tint(leaf,.15));
    R(x+w-12,y+23,9,10,dark(leaf,.13));
    R(cx-6,y+2,13,8,tint(leaf,.2));
    if(apple) for(let i=0;i<5;i++) {
      let ax=x+6+(i*19)%(w-12), ay=y+15+(i*11)%16;
      R(ax,ay,4,4,'#ce7054'); P(ax+1,ay,'#f3a46f');
    }
  }
  function fence(x0,x1,y) {
    R(x0,y+3,x1-x0,3,'#c7a77b'); R(x0,y+12,x1-x0,3,'#b79971');
    for (let x=x0;x<=x1;x+=17) {
      R(x,y,4,19,'#b19369'); R(x,y,1,18,'#e1c49b');
    }
  }
  function windowGlass(x,y,w,h) {
    R(x-2,y-2,w+4,h+4,'#ba9c83'); R(x,y,w,h,'#cadfe0');
    R(x+Math.floor(w/2),y,1,h,'#faf0d8'); R(x,y+Math.floor(h/2),w,1,'#faf0d8');
    R(x+2,y+2,w-5,2,'#e8f4ec'); R(x-3,y+h,w+6,3,'#ead2ac');
  }
  function backdrop(a,S) {
    const grass=a.theme('gras',C.grass), shade=a.theme('grasDunkel',C.grassDark), leaf=a.theme('laub',C.green);
    const spring=season(S)==='fruehling', autumn=season(S)==='herbst', winter=season(S)==='winter';
    const orchard=autumn?'#dca759':winter?'#bfd5bc':leaf;
    const hillA='#b6cfd1',hillB='#a9c5b1', hillC=tint(grass,.42);
    cloudHill(77,83,238,47,hillA); cloudHill(317,67,280,62,hillA);
    cloudHill(573,92,270,43,hillA); cloudHill(752,73,262,60,hillA);
    cloudHill(118,117,344,30,hillB); cloudHill(430,110,382,32,hillB); cloudHill(706,119,341,32,hillB);
    R(0,145,W,45,hillC);
    // Feldstreifen und Dorf im Hintergrund.
    for(let i=0;i<6;i++) {
      const x=370+i*26, y=151+i%2*4;
      R(x,y,21,5,winter?'#dcded1':autumn?'#d8bd83':'#b3c58a');
      R(x+2,y+1,17,1,'#e7dcb6');
    }
    farHome(526,112,65,57,'#ede2c6','#c88f7e');
    farHome(596,103,71,66,'#e9d5bd','#a59179');
    farHome(670,119,66,50,'#f4e1bf','#b17d73');
    for (let x of [30,107,291,337,517,746]) tree(x,165,52,tint(leaf,.16),false);
    R(0,173,W,17,tint(grass,.15)); R(0,FY,W,PS.H+20-FY,grass);
    // See liegt hinter dem durchgehenden, sicheren Uferweg.
    const water=winter?'#c5dce1':'#86bdcb';
    R(126,149,160,29,tint(grass,.33)); R(115,155,177,22,water);
    R(122,153,160,3,water); R(132,177,141,3,'#a8ced2');
    R(116,171,172,3,winter?'#e1ebdf':'#74b2c2');
    R(131,156,67,1,'#dae9e1'); R(202,160,44,1,'#cfebe6');
    for(let j=0;j<11;j++) {
      const x=119+(j*17)%173, y=174+(j%3)*2;
      R(x,y-8,1,8,'#789a69'); R(x-1,y-9,3,3,'#a0ae73');
    }
    // Fester, durchgehender Spazierweg mit feinem Kies.
    R(0,FY-6,W,8,'#e5d1a6'); R(0,FY+2,W,7,'#cdbb92');
    R(0,FY-7,W,1,'#f4e1b5');
    for(let i=0;i<57;i++) {
      const x=5+i*13; R(x,FY-4+(i%3)*2,2+(i%2),1,'#bca987');
      if(i%3===0) R(x,FY+7,3,1,'#dfcca7');
    }
    // Obstwiese und Dorfplatz: erkennbare, ruhige Abschnitte.
    fence(371,493,164);
    tree(401,178,65,orchard,!spring&&!winter);
    tree(468,179,73,orchard,!spring&&!winter);
    if(spring) for(let i=0;i<9;i++) P(383+(i*15)%102,128+(i*7)%23,'#fff6dc');
    R(510,183,250,6,'#cec7b6'); R(510,FY+9,250,10,'#c9bdad'); R(510,FY+10,250,1,'#dfd2bd');
    for(let i=0;i<14;i++) R(511+i*18,FY+10,1,9,'#b8ae9e');
    // Kleiner Brunnen als Orientierungspunkt zwischen Markt und Festplatz.
    R(626,167,3,14,'#b9b3a5'); R(619,179,17,4,'#e0cba9'); R(621,177,13,3,'#93bec4');
    R(622,166,10,3,'#d7cbbc'); P(627,163,'#a9dce1');
    windowGlass(607,135,13,17);
    for(let i=0;i<44;i++) {
      const x=5+i*17, yy=FY+13+i%4*3;
      R(x,yy,2,2,shade); if(!winter && i%4===0) P(x+3,yy-2,spring?'#f7d8c6':'#f4e4ae');
    }
  }
  function backdropDyn(a,S,v) {
    if(season(S)!=='winter') {
      // Schimmer und kleine Wellen; nur wenige Striche pro Frame, keine Partikel im Leerlauf.
      for(let i=0;i<7;i++) {
        const x=135+i*20+Math.floor(Math.sin(S.time*.8+i)*3);
        R(x,164+i%2*3,9+i%3*3,1,'#c9e2dd');
      }
    }
    const d=daten(S), active=d && d.festTag===day(S);
    if (!active) return;
    const col = d.fest==='erntefest' ? ['#d98d49','#d7b64f','#c5634e'] :
      d.fest==='lichterfest' ? ['#f5d894','#d6e5dc','#f0b37b'] :
      ['#f2b4a0','#dfcf81','#8ec6b2'];
    R(632,118,123,1,'#907d65');
    for(let i=0;i<12;i++){
      const x=633+i*10, y=119+Math.round(Math.sin(S.time*2+i));
      R(x,y,7,5,col[i%3]); R(x+1,y+5,5,2,col[i%3]); R(x+2,y+7,3,1,col[i%3]);
    }
  }

  // ---------------------------------------------------------------------
  // Stationen und zusammenhängende Aktionen.
  function sign(x,y,w,h,s) {
    B(x+20,y+4,5,h-4,'#ac8359'); R(x+21,y+5,2,h-7,'#e0b281');
    B(x+1,y+2,w-2,14,'#f1d8a2'); B(x+8,y+18,w-10,12,'#dac7a1');
    R(x+5,y+7,25,4,'#5e9568'); R(x+25,y+5,5,8,'#5e9568');
    P(x+30,y+8,'#5e9568'); R(x+26,y+22,10,3,'#817052');
    R(x+25,y+20,3,7,'#817052'); P(x+24,y+23,'#817052');
    P(x+22,y+9,C.inkSoft); P(x+22,y+24,C.inkSoft);
  }
  function viewingBench(x,y,w,h) {
    R(x+2,y+6,w-4,9,'#b48258'); R(x+4,y+7,w-8,2,'#dfb183'); R(x+3,y+11,w-6,1,'#805f42');
    B(x+1,y+16,w-2,5,'#c2915f'); R(x+6,y+20,4,7,'#8e7757'); R(x+w-10,y+20,4,7,'#8e7757');
    B(x,y+10,4,16,'#a47b53'); B(x+w-4,y+10,4,16,'#a47b53');
  }
  station('wegweiser',23,46,54,sign,{manual:true,pose:'idle',dur:2,sound:'tap',
    end(S,c,o) {
      // Die Figur läuft wirklich zum Aussichtspunkt am See; eine abgebrochene
      // Wanderung wird nicht gezählt. Ziel und Kennung sind JSON-rein.
      PS.Sim.walkTo(S,c,{loc:ORT,level:0,x:101},{action:WANDERN,fromUser:true,etappe:0});
      feedback(S,o);
    }});
  station('aussicht',77,43,27,viewingBench,{art:'aussicht',slots:[13,30],sitY:8,ads:{energy:4,fun:5},dur:7});
  station('badesteg',162,92,16,(x,y,w,h,s,S) => {
    // Planschbucht mit kleinem Steg und markiertem flachen Wasserrand.
    B(x+1,y+4,w-2,11,season(S)==='winter'?'#abcfd6':'#78bbcf'); R(x+4,y+6,w-8,2,'#bfe4e3');
    for(let i=0;i<5;i++) R(x+6+i*16,y+11,10,1,'#d6ece6');
    for(const xx of [x+3,x+w-8]) {
      B(xx,y+1,6,h-1,'#bc9668'); R(xx+1,y+2,3,2,'#ebc48e');
    }
    R(x+13,y+1,22,5,'#d1a474'); R(x+16,y+1,2,5,'#8f7657');
    R(x+22,y+1,1,5,'#ab865d'); R(x+28,y+1,1,5,'#ab865d');
    for(let i=0;i<3;i++){B(x+43+i*13,y+2,7,6,i===s.phase%3?'#eda692':'#f9dfa1');R(x+45+i*13,y+3,3,3,'#91c7d0');}
  },{art:'baden',slots:[32,55,75],pose:N('planschen'),ads:{fun:9,hygiene:2},dur:7,
    sound:'splash',particle:'sparkle',color:'#9dd8ec',manual:false,
    end(S,c,o) {
      o.state.phase = (count(o.state.phase)+1)%4; feedback(S,o,'tap','sparkle','#98d5e0');
      report(S,c,o,season(S)==='winter'?'winterspass':'baden');
    }});
  station('picknick',295,68,31,(x,y,w,h,s)=>{
    B(x+1,y+5,w-2,23,'#db947e');
    for(let i=0;i<7;i++) for(let j=0;j<3;j++)
      if((i+j)%2===0) R(x+3+i*9,y+7+j*7,8,7,'#f2d5a5');
    R(x+3,y+27,w-6,3,'#b47668');
    B(x+25,y+1,19,12,'#c79d62'); B(x+29,y-1,11,5,'#bb895a');
    R(x+27,y+4,15,2,'#e7c89b');
    B(x+11,y+9,9,6,C.white); R(x+13,y+11,5,2,C.red);
    B(x+46,y+9,9,6,C.white); R(x+48,y+11,5,2,C.red);
    B(x+33,y+16,6,6,'#db7d46'); R(x+35,y+15,2,2,'#72a65a');
  },{art:'picknick',slots:[9,59],pose:'eat',ads:{hunger:9,fun:5},dur:6,sound:'eat'});
  station('obstkorb',420,34,21,(x,y,w,h,s,S)=>{
    B(x+1,y+4,w-2,h-4,'#bf9361');
    const n=S && daten(S) && daten(S).obstTag===day(S) ? 4-daten(S).obstHeute : 4;
    if (season(S)==='sommer'||season(S)==='herbst') for(let i=0;i<n;i++) {
      let xx=x+5+i*6; B(xx,y+1,6,7,'#db785d'); P(xx+2,y,'#659a65'); P(xx+1,y+2,'#f5b27b');
    }
    for(let i=0;i<4;i++) R(x+3,y+8+i*3,w-6,1,'#e3bf85');
    R(x+5,y+5,2,h-6,'#8c704a'); R(x+w-7,y+5,2,h-6,'#8c704a');
  },{art:'obst',slots:[17],pose:'idle',manual:true,dur:3,end(S,c,o){ernte(S,c,o);}});
  station('marktstand',525,90,54,(x,y,w,h,s)=>{
    B(x+4,y+12,4,h-12,'#b18c65'); B(x+w-8,y+12,4,h-12,'#b18c65');
    B(x,y+2,w,14,'#d48c77');
    for(let i=0;i<8;i++) R(x+2+i*11,y+4,5,11,'#f8e6bb');
    R(x+3,y+16,w-6,3,'#a96964');
    B(x+3,y+31,w-6,20,'#d5af80'); R(x+5,y+33,w-10,2,'#edc897');
    for(let i=0;i<3;i++){
      const xx=x+9+i*19; B(xx,y+24,16,9,'#b58d57');
      for(let j=0;j<3;j++){
        const cc=[C.green,C.red,C.orange][i]; B(xx+2+j*4,y+21-(j%2),4,5,cc);
        P(xx+3+j*4,y+22-(j%2),C.yellow);
      }
      R(xx+2,y+30,12,1,'#f4d0a1');
    }
    B(x+69,y+23,13,11,'#879b95'); R(x+71,y+25,9,3,'#d7e9c4');
    P(x+72,y+30,C.ink); P(x+76,y+30,C.ink);
    R(x+8,y+40,w-16,2,'#b18d65'); R(x+8,y+47,w-16,1,'#e4be8d');
  },{art:'markt',pose:'idle',manual:true,dur:3,
    tap(S,o) {
      const c=PS.Sim.findChar(S,S.selectedId);
      if (beiMarkt(S,c,o)) marktPanel(S,c,o);
    },end(S,c,o) {
      // Der in der Hand mitgebrachte Erntegegenstand wird direkt verkauft.
      // Für Vorratsware steht eine explizite Auswahl offen.
      if(c.item && verkauf(S,c,o,'hand',c.item)) return;
      feedback(S,o);
      report(S,c,o,'markt');
      if(advanced(S) && PS.Wallet.enabled(S) && PS.Sim.isVisible(S,ORT)) marktPanel(S,c,o);
    }});
  station('festplatz',663,85,39,(x,y,w,h,s,S)=>{
    B(x+2,y+h-13,w-4,13,'#b8956a');
    R(x+5,y+h-11,w-10,2,'#dfc392'); R(x+6,y+h-3,w-12,1,'#8c7053');
    B(x+3,y+3,4,h-16,'#b59a74'); B(x+w-7,y+3,4,h-16,'#b59a74');
    R(x+4,y+2,w-8,2,'#b18c66');
    const f=FEST[season(S)], active=daten(S) && daten(S).festTag===day(S);
    for(let j=0;j<8;j++){
      const xx=x+8+j*9, co=active?
        (f==='erntefest'?[C.orange,C.yellow,C.red][j%3]:f==='lichterfest'?[C.yellow,C.white,C.glass][j%3]:[C.pink,C.teal,C.yellow][j%3]):
        ['#dbcba6','#c7b995'][j%2];
      R(xx,y+4,6,6,co);R(xx+1,y+10,4,2,co);P(xx+2,y+12,co);
    }
    if(f==='erntefest') {
      B(x+8,y+h-23,12,10,'#e09a47'); R(x+13,y+h-25,2,3,'#79a86a');
      B(x+w-21,y+h-23,12,10,'#d68c3b'); R(x+w-16,y+h-25,2,3,'#79a86a');
    } else {
      B(x+8,y+h-22,10,10,'#c1aa84'); R(x+9,y+h-25,8,7,f==='lichterfest'?C.lightWarm:'#b5cf8c');
      B(x+w-18,y+h-22,10,10,'#c1aa84'); R(x+w-17,y+h-25,8,7,f==='lichterfest'?C.lightWarm:'#dba6ac');
    }
  },{art:'fest',slots:[25,42,60],pose:N('tanz'),ads:{fun:8},dur:8,
    end(S,c,o) { feiern(S,c,o); }});

  // Eigener kleiner, tatsächlich abstellbarer Wiesenapfel. Die öffentliche
  // Obstwiese bietet je Tag höchstens vier Früchte und nur zur Erntezeit.
  function apfelBild(x,y) {
    B(x+1,y+3,9,8,'#dd765a'); R(x+2,y+2,7,2,'#dd765a');
    P(x+3,y+4,'#f5ba88'); R(x+5,y,1,3,'#936d4a'); R(x+6,y+1,3,2,'#76a762');
  }
  types[APFEL]={w:11,h:11,movable:true,place:'beides',layer:PS.LAYER.SMALL,tags:['ding','essen'],item:APFEL,
    draw:apfelBild,tap(S,o){feedback(S,o,'tap');}};
  items[APFEL]={objType:APFEL,wert:2,stages:STUFEN,draw(x,y){apfelBild(x-5,y-9);},
    use:{ads:{hunger:8},dur:3,pose:'eat',consume:true},zutat:'apfel'};
  function ernte(S,c,o) {
    if (!bei(S,c,o,N('obstkorb'))) return false;
    if (!['sommer','herbst'].includes(season(S))) { feedback(S,o); return false; }
    const d=daten(S);
    if(d.obstTag!==day(S)) {d.obstTag=day(S); d.obstHeute=0;}
    if(d.obstHeute>=4 || c.item || !PS.Sim.give(S,c,APFEL)) {feedback(S,o);return false;}
    d.obstHeute++; d.geerntet=count(d.geerntet+1);
    feedback(S,o,'sparkle'); report(S,c,o,'obst',{geerntet:true,item:APFEL});
    return true;
  }

  // ---------------------------------------------------------------------
  // Markt. Einkauf/Verkauf erzeugt nie Ware aus dem Nichts. Handware oder
  // exakt EIN Stück aus bestehendem Garten-/Landwirtschaftsvorrat geht weg.
  const eigeneWare = (id) => id===APFEL || ERNTE.some((n)=>id==='garten:'+n) ||
    ['landwirtschaft:apfel','landwirtschaft:birne','landwirtschaft:heidelbeere'].includes(id);
  const bauern = () => PS.Packs.api('landwirtschaft'), garten = () => PS.Packs.api('garten');
  function beiMarkt(S,c,o) {
    return bei(S,c,o,MARKT);
  }
  function marktWaren(S,c) {
    const aus=[], ga=garten(), fa=bauern();
    if(c && eigeneWare(c.item) && PS.R.items[c.item]) aus.push({quelle:'hand',type:c.item,n:1});
    if(ga && ga.vorrat) {
      const v=ga.vorrat(S);
      for(const k of ERNTE) if(v[k]>0 && PS.R.items['garten:'+k]) aus.push({quelle:'garten', type:'garten:'+k,n:v[k]});
    }
    if(fa && fa.ernteVorrat) {
      const v=fa.ernteVorrat(S);
      for(const k of Object.keys(v)) if(eigeneWare(k) && v[k]>0 && PS.R.items[k]) aus.push({quelle:'landwirtschaft',type:k,n:v[k]});
    }
    return aus;
  }
  function verkauf(S,c,o,quelle,type) {
    if(!advanced(S) || !PS.Wallet.enabled(S) || !beiMarkt(S,c,o) || !eigeneWare(type) || !PS.R.items[type]) return false;
    // Wert vor der Entnahme ermitteln; bei Wert null bleibt die Ware erhalten.
    const preis=PS.Wallet.value(S,type,c);
    if(!(Number.isFinite(preis)&&preis>0)) return false;
    let entnommen=false;
    if(quelle==='hand' && c.item===type) entnommen=!!PS.Sim.take(S,c);
    else if(quelle==='garten' && type.indexOf('garten:')===0) {
      const ga=garten(); entnommen=!!(ga && ga.nimmVorrat && ga.nimmVorrat(S,type.slice(7)));
    } else if(quelle==='landwirtschaft') {
      const fa=bauern(); entnommen=!!(fa && fa.nimmErnte && fa.nimmErnte(S,null,type));
    }
    if(!entnommen) return false;
    PS.Wallet.earn(S,preis,{at:o,why:N('markt')});
    const d=daten(S); d.verkauft=count(d.verkauft+1); d.erloes=count(d.erloes+preis);
    o.state.phase=(count(o.state.phase)+1)%4;
    feedback(S,o,'ding'); report(S,c,o,'markt',{verkauft:true,item:type,preis});
    PS.emit(N('verkauft'),{S,c,o,item:type,preis,quelle});
    return true;
  }
  function marktPanel(S,c,o) {
    if(!advanced(S)||!PS.Wallet.enabled(S)||!beiMarkt(S,c,o)) return false;
    const data=marktWaren(S,c), items=data.map(w=>({
      id:N('ware')+':'+w.quelle+':'+w.type,
      draw(a,x,y,wid,h) {
        const name=w.type.split(':').pop();
        B(x+5,y+4,wid-10,h-8,'#d6bc8c');
        const it=PS.R.items[w.type];
        for(let i=0;i<Math.min(3,w.n);i++) {
          const xx=x+15+i%2*17, yy=y+19+Math.floor(i/2)*13;
          if(it && typeof it.draw==='function') it.draw(xx,yy,1);
          else B(xx-4,yy-7,9,8,name==='birne'?C.green:C.red);
        }
      },badge:PS.Wallet.value(S,w.type,c),tap(st) {return verkauf(st,c,o,w.quelle,w.type);}
    }));
    if(!items.length) return false;
    return PS.UI.panel.open({id:N('markt'),pack:ID,rows:2,tabs:[{icon:'coin',items}]});
  }
  function feiern(S,c,o) {
    if(!bei(S,c,o,N('festplatz'))) return false;
    const d=daten(S), name=FEST[season(S)];
    if(d.festTag!==day(S)) {
      d.festTag=day(S); d.fest=name; d.feste=count(d.feste+1);
      PS.emit(N('fest'),{S,c,o,art:name});
    }
    feedback(S,o,'sparkle','heart'); report(S,c,o,'fest',{fest:name});
    return true;
  }
  const actions={
    [WANDERN]:{
      band:'wunsch',plan() {return null;},run() {return false;},
      arrive(S,c,g) {
        if(!present(S,c)) return;
        if(g.etappe===0) {
          PS.Sim.walkTo(S,c,{loc:ORT,level:0,x:268},{action:WANDERN,fromUser:true,etappe:1});
          return;
        }
        const o=PS.Sim.findObj(S,N('wegweiser'));
        if(!o || g.etappe!==1) return;
        daten(S).wanderungen=count(daten(S).wanderungen+1);
        c.needs.fun=U.clamp(c.needs.fun+12,0,100);
        PS.Sim.say(c,'happy',3);
        report(S,c,o,'wandern');
      }
    }
  };
  const poses={
    [N('planschen')]:{sitting:true,face:'happy',arms(t){return Math.floor(t*4)%2?[1,0]:[0,1];},
      legs(t){return Math.floor(t*4)%2?[1,-1]:[-1,1];},
      overlay(S,c,F){if(season(S)!=='winter'){R(F.x-9,F.y-1,5,1,'#c7e8eb');R(F.x+5,F.y-2,5,1,'#b4dce4');}}},
    [N('tanz')]:{face:'happy',arms(t){return Math.floor(t*3)%2?[1,3]:[3,1];},
      bob(t){return Math.round(Math.abs(Math.sin(t*7))*2);},legs(t){return Math.floor(t*5)%2?[1,-1]:[-1,1];}}
  };
  PS.Packs.register({
    id:ID, version:1,coreApi:2,title:'Dorf & Landschaft',canDisable:true,
    requires:['grundhaus'],optional:['garten','landwirtschaft','geld','gefuehle'],
    types,placements,items,actions,poses,
    locations:[{id:ORT,order:84,group:null,icon:ICON,width:W,fitW:352,
      levels:[{floorY:FY,ceilY:null,walk:[6,W-6]}],rooms:[],stairs:[],hotspots:[],
      entry:{level:0,x:12},outdoor:true,sky:true,backdrop,backdropDyn}],
    save:{sanitize},
    api:{ort:ORT,stationen,marktWaren,verkauf,ernte,feiern,
      aktuelleFestart:(S)=>FEST[season(S)],
      daten(S){return Object.assign({},daten(S));}}
  });
})(globalThis.PS = globalThis.PS || {});
