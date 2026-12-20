// Mein Grundstück: dauerhaftes Bau-Raster mit zwei begehbaren Ebenen, sechs Raumplätzen
// und einer eigenen, tatsächlich bespielbaren Gartenfläche. Alle Grundrisse teilen sichere
// Wege und die Treppe; die Raumfunktion, Wände, Boden und Fassade sind Spielstanddaten.
// Die Bestandswohnungen werden nie umgebaut oder überschrieben. Andere Packs dürfen nur
// die öffentlichen, lesenden Grundstücksdaten nutzen, nicht den internen Entwurf verändern.
(function (PS) {
  'use strict';
  const ID = 'grundstueck', ORT = ID + ':landhaus', BOARD = ID + ':baubrett';
  const PANEL = ID + ':bauplan', ROOM_PANEL = ID + ':raum';
  const W = 640, FY = [190, 124], CELL_W = 114, START = 36, RIGHT = START + CELL_W * 3;
  const GARDEN = [410, 620], STAIR = [405, 390];
  const C = PS.C, U = PS.U;
  const INK = '#4d4140', CREAM = '#fff3d4', PLANK = '#b98f65', SHADOW = '#806247';
  const FASSADE = { sand: '#e3b485', creme: '#f1dfbf', blau: '#8ab8cc', gruen: '#a6c58e', rot: '#c87e68', holz: '#af865b' };
  const DACH = { ziegel: '#ae5549', schiefer: '#596878', gruen: '#62855e', blau: '#567ca5' };
  const WAENDE = { creme: '#f7e6bf', sonne: '#f1d48b', rosa: '#edc2c6', blau: '#c4e0ea', gruen: '#c7dfbb', lila: '#d9c9e8' };
  const BOEDEN = { holz: '#d2ab81', fliesen: '#d3e2e1', stein: '#b8b2a1', beige: '#e0cfaa' };
  const GARTEN = ['wiese', 'gartenhaus', 'gewaechshaus', 'obst', 'gemuese', 'koppel'];
  const ARTEN = ['terrasse', 'kueche', 'wohnen', 'schlafzimmer', 'kinderzimmer', 'bad', 'atelier', 'werkstatt', 'spielzimmer'];
  const TITEL = { terrasse: 'TERRASSE', kueche: 'KÜCHE', wohnen: 'WOHNEN', schlafzimmer: 'SCHLAFEN', kinderzimmer: 'KINDER',
    bad: 'BAD', atelier: 'ATELIER', werkstatt: 'WERKSTATT', spielzimmer: 'SPIELEN', wiese: 'WIESE', gartenhaus: 'GARTENHAUS',
    gewaechshaus: 'GLASHAUS', obst: 'OBSTGARTEN', gemuese: 'GEMÜSE', koppel: 'KOPPEL', klein: 'KLEIN', familie: 'FAMILIE',
    villa: 'VILLA', bauernhaus: 'BAUERNHAUS', landhaus: 'LANDHAUS', stadtwohnung: 'WOHNUNG' };
  const VORLAGEN = {
    klein: { preis: 6, raeume: ['kueche','wohnen','bad','schlafzimmer','terrasse','terrasse'], fassade:'creme', dach:'ziegel', garten:'wiese' },
    familie: { preis: 9, raeume: ['kueche','wohnen','bad','schlafzimmer','kinderzimmer','terrasse'], fassade:'sand', dach:'ziegel', garten:'gartenhaus' },
    villa: { preis: 15, raeume: ['kueche','wohnen','bad','schlafzimmer','kinderzimmer','atelier'], fassade:'creme', dach:'schiefer', garten:'obst' },
    bauernhaus: { preis: 10, raeume: ['kueche','wohnen','werkstatt','bad','schlafzimmer','kinderzimmer'], fassade:'rot', dach:'ziegel', garten:'gemuese' },
    landhaus: { preis: 10, raeume: ['kueche','wohnen','bad','schlafzimmer','kinderzimmer','terrasse'], fassade:'holz', dach:'gruen', garten:'koppel' },
    stadtwohnung: { preis: 5, raeume: ['terrasse','terrasse','terrasse','kueche','schlafzimmer','bad'], fassade:'blau', dach:'schiefer', garten:'wiese' },
  };
  const TYPEN = Object.keys(VORLAGEN);
  const WAND_START = { kueche: 'sonne', wohnen: 'gruen', schlafzimmer: 'lila', kinderzimmer: 'rosa', bad: 'blau', atelier: 'sonne', werkstatt:'creme', spielzimmer:'rosa', terrasse:'creme' };
  const ROOM_ICONS = { terrasse: 'plant', kueche: 'fridge', wohnen: 'sofa', schlafzimmer: 'bed_double', kinderzimmer:'bed_kid', bad: 'tub', atelier: 'easel', werkstatt: 'bookshelf', spielzimmer: 'minihouse' };
  // Echte Standardmöbel. Die zwei Schlafzimmer bieten je vier bzw. drei Plätze. Kein
  // Kauf erzeugt Duplikate: Ein Starterpaket wird pro Zelle höchstens einmal geliefert.
  const EINRICHTUNG = { kueche: ['fridge','stove','table'], wohnen: ['sofa','tv','toybox'], schlafzimmer: ['bed_double','bed_double'],
    kinderzimmer: ['bed_kid','bed_kid','bed_kid'], bad: ['tub','sink','toilet'], atelier: ['easel','table','bookshelf'],
    werkstatt: ['table','bookshelf','lamp'], spielzimmer: ['minihouse','rockinghorse','toybox'], terrasse: [] };
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const ok = (o) => o && typeof o === 'object' && !Array.isArray(o);
  const leben = (S) => !!S && !!PS.Haushalt && PS.Haushalt.erweitert(S);
  const copy = (o) => JSON.parse(JSON.stringify(o));
  const xStart = i => START + i % 3 * CELL_W;
  const levelOf = i => Math.floor(i / 3);
  const isCell = i => Number.isInteger(i) && i >= 0 && i < 6;
  const roomId = i => ID + ':raum' + i;
  const clampNum = (n,lo,hi,d) => Number.isFinite(n) ? Math.min(hi,Math.max(lo,n)) : d;
  function modul(art) {
    return { art, wand: WAND_START[art], boden: art === 'bad' || art === 'kueche' ? 'fliesen' : 'holz', fenster: true, tuer: true, ausgestattet: false };
  }
  function leer() {
    return { typ:'unbebaut', module: Array.from({length:6}, () => modul('terrasse')), fassade:'sand', dach:'ziegel', garten:'wiese', fertig:false, bau:null };
  }
  function cleanModul(raw) {
    const r = ok(raw) ? raw : {}, m = modul(ARTEN.includes(r.art) ? r.art : 'terrasse');
    if (own(WAENDE,r.wand)) m.wand = r.wand;
    if (own(BOEDEN,r.boden)) m.boden = r.boden;
    m.fenster = r.fenster !== false; m.tuer = r.tuer !== false;
    m.ausgestattet = r.ausgestattet === true;
    return m;
  }
  function cleanPlan(raw) {
    const r = ok(raw) ? raw : {}, d = leer();
    if (TYPEN.includes(r.typ)) { d.typ = r.typ; d.fertig = r.fertig === true; }
    if (Array.isArray(r.module)) d.module = d.module.map((m,i) => cleanModul(r.module[i]));
    if (own(FASSADE,r.fassade)) d.fassade = r.fassade;
    if (own(DACH,r.dach)) d.dach = r.dach;
    if (GARTEN.includes(r.garten)) d.garten = r.garten;
    return d;
  }
  function sanitize(raw) {
    const d = cleanPlan(raw), b = ok(raw) && ok(raw.bau) ? raw.bau : null;
    if (b && ['vorlage','raum'].includes(b.art) && (b.art === 'vorlage' || isCell(b.zelle)) && ok(b.ziel)) {
      const ziel = cleanPlan(b.ziel);
      if (TYPEN.includes(ziel.typ)) d.bau = { art:b.art, zelle:b.art === 'raum' ? b.zelle : -1,
        ziel, rest:clampNum(b.rest,0,9,5), bezahlt:Math.floor(clampNum(b.bezahlt,0,15,0)) };
    }
    return d;
  }
  const peek = S => S && S.ext && S.ext[ID];
  const zustand = S => peek(S) || leer();
  function data(S) {
    if (!S.ext) S.ext = {};
    if (!peek(S)) S.ext[ID] = leer();
    return S.ext[ID];
  }
  // Öffentlich: nur eine Kopie. Bestehende Häuser bleiben hinter ihrer eigenen API.
  function daten(S,loc) { return !loc || loc === ORT ? copy(zustand(S)) : null; }
  function istEigen(S,loc) {
    if (typeof loc !== 'string') return false;
    if (PS.Loc.groupOf(loc) === PS.Loc.home) return true;
    return loc === ORT && zustand(S).fertig;
  }
  function gartenFlaechen(S,loc) {
    if (loc === ORT && istEigen(S,loc)) return [{loc:ORT,level:0,x0:GARDEN[0],x1:GARDEN[1]}];
    if (loc === PS.Loc.home) {
      const L = PS.Loc.get(loc), out = [];
      // Statisch ermittelte zusammenhängende Gartenstreifen des wirklichen Bestandsorts,
      // ausreichend breit für ein Hochbeet oder ein Gartenhaus. Keine PS.W-Abhängigkeit.
      let a = -1;
      for (let x = 6; x <= L.width - 6; x++) {
        const frei = x < L.width - 6 && L.isOutdoor(x, L.floorY(0)-4);
        if (frei && a < 0) a = x;
        if (!frei && a >= 0) { if (x-a >= 32) out.push({loc,level:0,x0:a,x1:x-1}); a = -1; }
      }
      return out;
    }
    return [];
  }
  function wohnorte(S) {
    if (!zustand(S).fertig) return [];
    // Wer dort schon wohnt, muss jederzeit zurückkehren können; für einen Neueinzug
    // muss auf dem Grundstück mindestens ein wirklich nutzbares Bett stehen.
    const bewohnt = PS.Haushalt && PS.Haushalt.bewohner(S,ORT).length > 0;
    const bett = S.objects.some(o => o.loc === ORT && PS.World.hasTag(o,'bett') && PS.R.types[o.type].use);
    return bewohnt || bett ? [ORT] : [];
  }

  // Sicheres, dauerhaftes Gelände. Geometrie hängt NICHT vom Bauzustand ab, deshalb
  // werden beim Laden, Bauen und Wechseln der Spielweise keine Figuren versetzt.
  function zelle(level,x) {
    if ((level !== 0 && level !== 1) || x < START || x >= RIGHT) return -1;
    return level*3 + Math.floor((x-START)/CELL_W);
  }
  function isOutdoor(x,y) {
    const i = zelle(y <= FY[1] + 1 ? 1 : 0,x);
    if (i < 0 || y < FY[1]-62) return true;
    const d = zustand(PS.state);
    return d.module[i].art === 'terrasse';
  }
  function roofLine(x) {
    const d = zustand(PS.state), oben = zelle(1,x), unten = zelle(0,x);
    if (oben >= 0 && d.module[oben].art !== 'terrasse') return FY[1]-64;
    if (unten >= 0 && d.module[unten].art !== 'terrasse') return FY[0]-64;
    return null;
  }
  // Öffentlich für Katalog, Lager und Farm: keine falschen Innen-/Außenplätze,
  // auch wenn der Bildausschnitt oder PS.state gerade auf ein anderes Spiel zeigt.
  function platzErlaubt(S,loc,level,x,w,place) {
    if (loc !== ORT) return true;
    if (!Number.isInteger(level) || ![0,1].includes(level) || !Number.isFinite(x) || !Number.isFinite(w) || w <= 0) return false;
    if (platz(level,x,w) !== x) return false;
    const d = zustand(S), a = zelle(level,x), b = zelle(level,x+w-1);
    if (a !== b) return false;
    if (a < 0 && level > 0) return false;
    const draussen = a < 0 || d.module[a].art === 'terrasse';
    return place === 'innen' ? !draussen : place === 'aussen' ? draussen : true;
  }
  function platz(level,x,w) {
    const a = level === 1 ? START+2 : 5, b = level === 1 ? STAIR[1]+4 : W-5;
    x = U.clamp(x,a,Math.max(a,b-w));
    const i = zelle(level,x+w/2);
    // Räume und Terrassen grenzen aneinander, eine 3px-Stütze hält Möbel davon ab,
    // über die Zimmergrenze zu ragen. Der Weg der Figuren bleibt offen.
    return i < 0 || w > CELL_W-6 ? x : U.clamp(x,xStart(i)+3,xStart(i)+CELL_W-3-w);
  }
  function zellenObjekte(S,i) {
    const l = levelOf(i), x = xStart(i);
    return S.objects.filter(o => {
      if (o.loc !== ORT) return false;
      const pos = o.held && o.home ? o.home : o, t = PS.R.types[o.type];
      return !!t && pos.level === l && pos.x < x+CELL_W && pos.x+t.w > x;
    });
  }
  function passt(S,i,art) {
    const draussen = art === 'terrasse';
    return !zellenObjekte(S,i).some(o => {
      const t = PS.R.types[o.type];
      return draussen ? t.place === 'innen' || !!t.wall || !!t.ceiling : t.place === 'aussen';
    });
  }
  function zielPasst(S,ziel) { return ziel.module.every((m,i) => passt(S,i,m.art)); }
  function ausstatten(S,i) {
    const m = data(S).module[i];
    if (m.ausgestattet || m.art === 'terrasse') return 0;
    m.ausgestattet = true;
    let n = 0;
    const x0 = xStart(i), l = levelOf(i);
    // Die kompakte Stadtwohnung hat kein eigenes Wohnzimmer; die Spielkiste
    // bekommt dort Platz in der Wohnküche. Alle anderen Vorlagen haben sie im Wohnzimmer.
    const arten = m.art === 'kueche' && zustand(S).typ === 'stadtwohnung' ? EINRICHTUNG[m.art].concat('toybox') : EINRICHTUNG[m.art];
    for (const typ of arten) {
      const t = PS.R.types[typ];
      if (!t) continue;
      for (let x=x0+7; x+t.w <= x0+CELL_W-6; x+=2) {
        if (platz(l,x,t.w) !== x || !PS.World.isFree(ORT,l,x,t.w,S,null,t)) continue;
        const o = PS.World.addObject(S,{type:typ,loc:ORT,level:l,x,reason:ID+':bau'});
        if (o) { n++; break; }
      }
    }
    return n;
  }
  function startBau(S,art,zelleNum,ziel,preis) {
    if (!leben(S) || data(S).bau || !zielPasst(S,ziel) || !PS.Wallet.canPay(S,preis)) return false;
    const bezahlt = PS.Wallet.enabled(S) ? preis : 0;
    if (!PS.Wallet.pay(S,preis,{why:ID+':bau'})) return false;
    data(S).bau = {art,zelle:zelleNum,ziel,rest:art === 'vorlage' ? 7 : 4,bezahlt};
    PS.emit(ID+':baubeginn',{S,art,zelle:zelleNum,loc:ORT});
    return true;
  }
  function vorlage(S,typ) {
    if (!leben(S) || zustand(S).fertig || zustand(S).bau || !TYPEN.includes(typ)) return false;
    const v = VORLAGEN[typ], ziel = leer();
    ziel.typ = typ; ziel.module = v.raeume.map(modul); ziel.fassade=v.fassade; ziel.dach=v.dach; ziel.garten=v.garten; ziel.fertig=true;
    return startBau(S,'vorlage',-1,ziel,v.preis);
  }
  function planen(S,i,art) {
    if (!leben(S) || !isCell(i) || !ARTEN.includes(art) || !zustand(S).fertig || zustand(S).bau ||
        zustand(S).module[i].art === art) return false;
    const ziel = cleanPlan(zustand(S)), prev = ziel.module[i];
    // Ein gebauter Raum bleibt begehbar; die vorhandene Einrichtung wird nie ersetzt.
    ziel.module[i] = Object.assign(modul(art),{ausgestattet:prev.ausgestattet});
    return startBau(S,'raum',i,ziel,art === 'terrasse' ? 0 : 2);
  }
  function fertigBauen(S) {
    const d = zustand(S), b = d.bau;
    if (!b || !leben(S)) return false;
    if (!zielPasst(S,b.ziel)) {
      // In der Zwischenzeit hingestellte Möbel/Tiere sind geschützt. Geld des
      // begonnenen Baus wird erstattet, kein vorhandenes Objekt wird entfernt.
      d.bau = null;
      if (b.bezahlt) PS.Wallet.earn(S,b.bezahlt,{why:ID+':bauabbruch'});
      PS.emit(ID+':abgebrochen',{S,loc:ORT});
      return false;
    }
    const ziel = cleanPlan(b.ziel);
    S.ext[ID] = ziel;
    for (let i=0;i<6;i++) if (b.art === 'vorlage' || b.zelle === i) ausstatten(S,i);
    PS.emit(ID+':gebaut',{S,art:b.art,zelle:b.zelle,loc:ORT});
    const c = PS.Haushalt.bewohner(S,ORT)[0] || S.chars.find(c => PS.Haushalt.erwachsen(c) && PS.Life.homeOf(c) === PS.Loc.home);
    if (c) PS.emit('lebensabschnitt',{S,c,art:'hausausbau',other:ORT});
    return true;
  }
  function gestalten(S,feld,wert,i) {
    const d = zustand(S);
    if (!leben(S) || !d.fertig || d.bau) return false;
    if (feld === 'fassade' && own(FASSADE,wert) || feld === 'dach' && own(DACH,wert) || feld === 'garten' && GARTEN.includes(wert)) {
      if (d[feld] === wert) return false;
      d[feld] = wert; return true;
    }
    if (!isCell(i)) return false;
    const m = d.module[i];
    if (feld === 'wand' && own(WAENDE,wert) || feld === 'boden' && own(BOEDEN,wert) ||
        ['fenster','tuer'].includes(feld) && typeof wert === 'boolean') {
      if (m[feld] === wert) return false;
      m[feld] = wert; return true;
    }
    return false;
  }
  function tick(S,dt) {
    const d = peek(S);
    if (!d || !d.bau || !leben(S)) return;
    d.bau.rest = Math.max(0,d.bau.rest - dt);
    if (d.bau.rest <= 0) fertigBauen(S);
  }

  // Eigene Pixelkunst (keine zusätzliche Bitmap im kritischen Bildspeicher).
  function ground(A) {
    const R=A.R, grass=A.theme('gras','#81ad60'), dark=A.theme('grasDunkel','#527946');
    // Ferne Felder, Hügel, Hecken, Weg und Boden mit kleinen fest gesetzten Akzenten.
    R(0,153,W,37,'#a8c68a'); R(36,146,160,20,'#b4ce9b'); R(222,139,145,27,'#b4ce9b');
    R(400,149,182,17,'#b4ce9b'); R(72,157,120,21,'#92b17a'); R(300,158,148,19,'#92b17a');
    R(0,175,W,15,grass); R(0,187,W,3,dark); R(0,190,W,26,A.theme('boden','#aa8059'));
    R(0,190,W,2,'#674f3e'); R(5,184,32,5,'#c7af91'); R(378,184,32,5,'#c7af91');
    for (let x=15;x<W;x+=43) R(x,194+(x%3),7,1,'#c59b72');
    for (let x=22;x<W;x+=67) { R(x,181,4,3,dark); R(x+3,178,1,3,dark); }
    // Gartenzaun im Hintergrund, niedrige Elemente lassen Figuren und Objekte lesbar.
    R(GARDEN[0],166,212,2,'#b38b61'); R(GARDEN[0],175,212,2,'#b38b61');
    for (let x=GARDEN[0];x<623;x+=23) { R(x,164,3,20,SHADOW); R(x+1,164,2,20,PLANK); }
  }
  function fenster(A,x,y,w,h) {
    const R=A.R;
    R(x-2,y-2,w+4,h+4,INK); R(x,y,w,h,'#8dc3d5'); R(x+1,y+1,w-2,3,'#d7f0ec');
    R(x+w/2-1,y,2,h,CREAM); R(x,y+h/2-1,w,2,CREAM); R(x-1,y+h,w+2,2,CREAM);
  }
  function raumPaint(A,m,x,y,w,h,farbe) {
    const R=A.R, innen=m.art !== 'terrasse';
    if (!innen) {
      R(x,y+h-5,w,5,PLANK); R(x,y+h-5,w,1,'#e1bd8e');
      R(x+1,y+h-22,2,17,SHADOW); R(x+w-3,y+h-22,2,17,SHADOW); R(x+2,y+h-21,w-4,2,PLANK);
      for (let t=x+15;t<x+w-5;t+=17) R(t,y+h-20,1,15,PLANK);
      return;
    }
    const wall=WAENDE[m.wand], floor=BOEDEN[m.boden];
    R(x,y,w,h,wall); R(x,y,w,4,farbe); R(x,y,3,h,farbe); R(x+w-3,y,3,h,farbe);
    R(x+3,y+4,w-6,1,U.mix(wall,CREAM,.6)); R(x+3,y+h-9,w-6,2,U.mix(wall,INK,.24));
    R(x+3,y+h-7,w-6,7,floor); R(x+3,y+h-7,w-6,1,U.mix(floor,CREAM,.5));
    for (let p=x+12;p<x+w-6;p+=18) R(p,y+h-5,1,5,U.mix(floor,INK,.23));
    if (m.fenster) { fenster(A,x+42,y+13,28,21); R(x+40,y+35,32,2,PLANK); }
    // Sichtbare offene Tür oder freier Wanddurchgang. Der Durchgang bleibt immer
    // frei; die Spieler gestalten keine blockierenden Physik-Wände.
    if (m.tuer) {
      R(x+w-15,y+h-36,15,29,SHADOW); R(x+w-13,y+h-34,12,27,'#eee0c7');
      R(x+w-15,y+h-36,3,29,farbe); R(x+w-2,y+h-37,2,29,farbe);
    }
  }
  function gardenPaint(A,art) {
    const R=A.R, x=GARDEN[1]-61;
    // Nur Gartenarchitektur im Hintergrund; Landwirtschaft/Pferde platzieren die
    // tatsächlichen benutzbaren Gegenstände über deren eigenständige APIs.
    if (art === 'gartenhaus') {
      R(x,132,52,49,'#b58c61'); R(x+3,136,46,3,'#d6b186'); R(x+4,129,44,4,SHADOW); R(x+10,125,32,4,SHADOW);
      for (let i=9;i<52;i+=9) R(x+i,137,1,44,SHADOW);
      R(x+18,149,16,32,'#675244'); R(x+20,150,12,31,'#9b7955'); R(x+29,165,2,2,CREAM);
    } else if (art === 'gewaechshaus') {
      R(x,139,53,42,'#ceede0'); R(x+6,132,41,7,'#d8f3e5'); R(x+14,126,25,6,'#e0f6ea');
      for (let i=0;i<54;i+=13) R(x+i,139,2,42,'#739d8e'); R(x,156,53,2,'#739d8e'); R(x,179,53,2,'#739d8e');
      R(x+14,132,25,2,'#739d8e'); R(x+5,139,44,2,'#739d8e');
    } else if (art === 'obst') {
      R(x+17,149,5,32,SHADOW); R(x+4,137,32,24,'#81a86b'); R(x+10,133,20,5,'#a7c986');
      R(x+42,155,4,26,SHADOW); R(x+31,143,25,19,'#8cb775');
    } else if (art === 'gemuese') {
      for (let i=0;i<3;i++) R(x+i*18,177,16,4,'#976d4f'); R(x,182,54,1,'#674d38');
    } else if (art === 'koppel') {
      R(x-17,155,76,2,CREAM); R(x-17,164,76,2,CREAM);
      for (let i=0;i<5;i++) R(x-17+i*18,149,3,31,'#c5a77b');
    }
  }
  function backdropDyn(A,S) {
    const d = zustand(S), R=A.R, farbe=FASSADE[d.fassade], dach=DACH[d.dach];
    // Sichere, dauerhafte Plattform über dem Erdgeschoss: nicht gebaute Raumzellen
    // bleiben mit Geländer als Terrasse begehbar. Das Dach sitzt nur auf Raumzellen.
    for (let i=0;i<6;i++) {
      const m=d.module[i], x=xStart(i), y=FY[levelOf(i)]-65;
      raumPaint(A,m,x,y,CELL_W,65,farbe);
      // Eine Wohnung auf der oberen Ebene hat auch über einer offenen Terrasse
      // tragende Säulen. Die Plattform bleibt zugleich begehbar.
      if (i<3 && m.art==='terrasse' && d.module[i+3].art!=='terrasse') {
        R(x+2,y,4,65,SHADOW); R(x+3,y,2,65,farbe);
        R(x+CELL_W-6,y,4,65,SHADOW); R(x+CELL_W-5,y,2,65,farbe);
      }
      if (m.art !== 'terrasse' && (i>=3 || d.module[i+3].art === 'terrasse')) {
        R(x-2,y-4,CELL_W+4,4,dach); R(x+3,y-7,CELL_W-6,3,U.mix(dach,INK,.2));
        R(x,y-5,CELL_W,1,U.mix(dach,CREAM,.22));
      }
    }
    R(START,FY[0],RIGHT-START+34,4,SHADOW); R(START,FY[1],RIGHT-START+18,4,SHADOW);
    R(START,FY[0],RIGHT-START+34,1,PLANK); R(START,FY[1],RIGHT-START+18,1,PLANK);
    // Offene Treppe rechts der Zellen, echte Treppenkante stimmt mit L.stairs überein.
    for (let t=0;t<11;t++) {
      const q=t/10, x=Math.round(U.lerp(STAIR[0],STAIR[1],q)), y=Math.round(U.lerp(FY[0],FY[1],q));
      R(x-14,y,28,2,SHADOW); R(x-14,y-1,28,1,PLANK); R(x-13,y-12,1,11,SHADOW);
    }
    R(STAIR[1]-13,FY[1]-24,28,2,PLANK); R(RIGHT-2,FY[1]-18,2,18,SHADOW);
    gardenPaint(A,d.garten);
    if (d.bau) {
      // Sichtbare Bauphase: Gerüst, Absperrband, wechselnder Hammer und Zeitbalken.
      const x=d.bau.art === 'raum' ? xStart(d.bau.zelle) : START;
      const w=d.bau.art === 'raum' ? CELL_W : RIGHT-START;
      const y=d.bau.art === 'raum' ? FY[levelOf(d.bau.zelle)] : FY[0];
      for (let i=0;i<=w;i+=38) R(x+i,y-62,2,60,'#918378');
      R(x,y-42,w,3,'#d5a159'); R(x,y-22,w,3,'#d5a159');
      for (let i=0;i<w;i+=8) R(x+i,y-4,7,3,i%16 ? '#e5c15f' : '#806041');
      const bx=x+w/2-18, by=y-50, dur=d.bau.art==='vorlage'?7:4;
      R(bx,by,36,6,INK); R(bx+1,by+1,34,4,'#f1e8cd'); R(bx+1,by+1,Math.floor(34*(1-d.bau.rest/dur)),4,'#77ad75');
      const pulse=Math.floor(d.bau.rest*4)%2; R(x+w/2-3,by-9+(pulse?2:0),7,3,'#67757b'); R(x+w/2,by-7+(pulse?2:0),2,7,SHADOW);
    }
  }
  function night(A,S,v,dark) {
    const g=A.g(), d=zustand(S), ex=v.extra||0;
    g.globalAlpha=dark*.45; A.R(v.camX,-ex,v.viewW,PS.H+ex,'#141838');
    for (let i=0;i<6;i++) if (d.module[i].art !== 'terrasse' && PS.Sim.roomLit(S,roomId(i))) {
      g.globalAlpha=dark*.18; A.R(xStart(i)+3,FY[levelOf(i)]-61,CELL_W-6,61,'#ffe5ac');
    }
    g.globalAlpha=1;
  }

  // Bildtafel für Vorlagen, Raumplätze und Außenbereich. Die Hauptkacheln sind
  // Bilder des wirklichen Plans; keine zusätzlichen HUD-Schalter oder Textlisten.
  const LETTERS = {A:[2,5,7,5,5],B:[6,5,6,5,6],C:[3,4,4,4,3],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],G:[3,4,5,5,3],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,2],K:[5,5,6,5,5],L:[4,4,4,4,7],M:[5,7,7,5,5],N:[5,7,7,7,5],O:[2,5,5,5,2],P:[6,5,6,4,4],Q:[2,5,5,7,3],R:[6,5,6,5,5],S:[3,4,2,1,6],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],Y:[5,5,2,2,2],Z:[7,1,2,4,7],'1':[2,6,2,2,7],'2':[6,1,2,4,7],'3':[6,1,2,1,6],'4':[5,5,7,1,1],'5':[7,4,6,1,6],'6':[3,4,6,5,2]};
  function text(A,s,x,y,w) {
    s=String(s).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').slice(0,11);
    x+=Math.floor((w-s.length*4+1)/2);
    for (let i=0;i<s.length;i++) { const p=LETTERS[s[i]]; if (p) for (let a=0;a<5;a++) for (let b=0;b<3;b++) if (p[a]&(4>>b)) A.R(x+i*4+b,y+a,1,1,INK); }
  }
  function mini(A,plan,x,y,w) {
    const R=A.R, u=Math.floor((w-6)/3), a=x+Math.floor((w-u*3)/2);
    R(a-1,y+27,u*3+2,3,SHADOW);
    for(let i=0;i<6;i++) {
      const m=plan.module[i], xx=a+i%3*u, yy=y+(i<3?15:3);
      R(xx,yy,u,12,m.art==='terrasse'?'#dcae7d':FASSADE[plan.fassade]);
      if(m.art!=='terrasse') { R(xx+1,yy+1,u-2,10,WAENDE[m.wand]); if(m.fenster) R(xx+3,yy+3,4,4,'#8dc3d5'); }
      R(xx,yy+11,u,1,SHADOW);
      if(m.art!=='terrasse'&&(i>=3||plan.module[i+3].art==='terrasse'))R(xx-1,yy-2,u+2,2,DACH[plan.dach]);
    }
  }
  function tile(id,label,draw,tap,extra) {
    return Object.assign({id:ID+':'+id,draw(A,x,y,w,h){draw(A,x,y,w,h);text(A,label,x,y+h-7,w);},tap},extra||{});
  }
  function symbol(A,art,x,y,w) {
    const type=ROOM_ICONS[art];
    if (type && PS.R.types[type] && PS.Kiste) PS.Kiste._thumb(A,{type,state:{}},x+3,y+1,w-6,33);
    else A.uiIcon('house',x+20,y+13);
  }
  function startAnsicht(S,fn,ort) {
    const r=fn();
    if (r) { PS.UI.panel.close(); PS.UI.showLocation(ort||ORT); }
    return r;
  }
  function bildtafel(spec) {
    return PS.UI.panel.isOpen(spec.id) ? PS.UI.panel.update(spec) : PS.UI.panel.open(spec);
  }
  function vorlagenTafeln(S) {
    const d=zustand(S);
    return TYPEN.map(typ => {
      const v=VORLAGEN[typ], m={module:v.raeume.map(modul),fassade:v.fassade,dach:v.dach};
      return tile('vorlage:'+typ,TITEL[typ],(A,x,y,w)=>mini(A,m,x+1,y+2,w-2),s=>startAnsicht(s,()=>vorlage(s,typ)),
        {dim:()=>d.fertig||!!d.bau||!PS.Wallet.canPay(S,v.preis),badge:PS.Wallet.enabled(S)?v.preis:undefined});
    });
  }
  function raumWaehlen(S,i) {
    if (!leben(S)||!zustand(S).fertig||zustand(S).bau||!isCell(i)) return false;
    const m=zustand(S).module[i];
    const arten=ARTEN.map(art=>tile('art:'+art,TITEL[art],(A,x,y,w)=>{
      symbol(A,art,x,y,w); if(art===m.art) A.uiIcon('check',x+w-10,y+3);
    },s=>startAnsicht(s,()=>planen(s,i,art)),{dim:()=>art===m.art||!passt(S,i,art)||!PS.Wallet.canPay(S,art==='terrasse'?0:2)}));
    const next=(list,cur)=>list[(list.indexOf(cur)+1)%list.length];
    const um=(s,f,v)=> { const ok=gestalten(s,f,v,i); if(ok) raumWaehlen(s,i);return ok; };
    const style=[
      tile('wand','TAPETE',(A,x,y,w)=>{A.R(x+10,y+5,w-20,27,WAENDE[m.wand]);A.R(x+13,y+8,w-26,3,CREAM);},s=>um(s,'wand',next(Object.keys(WAENDE),m.wand)),{stay:true}),
      tile('boden','BODEN',(A,x,y,w)=>{A.R(x+10,y+9,w-20,21,BOEDEN[m.boden]);for(let a=x+14;a<x+w-10;a+=6)A.R(a,y+9,1,21,SHADOW);},s=>um(s,'boden',next(Object.keys(BOEDEN),m.boden)),{stay:true}),
      tile('fenster','FENSTER',(A,x,y)=>{fenster(A,x+13,y+8,22,22);if(m.fenster)A.uiIcon('check',x+35,y+2);},s=>um(s,'fenster',!m.fenster),{stay:true}),
      tile('tuer','TÜR',(A,x,y)=>{A.R(x+14,y+7,20,27,INK);A.R(x+17,y+9,14,25,PLANK);A.R(x+27,y+21,2,2,CREAM);if(m.tuer)A.uiIcon('check',x+35,y+2);},s=>um(s,'tuer',!m.tuer),{stay:true}),
    ];
    const back=tile('zurueck','ZURÜCK',(A,x,y)=>A.uiIcon('back',x+20,y+13),s=>oeffnen(s,1),{stay:true});
    arten.push(back); style.push(back);
    return bildtafel({id:ROOM_PANEL,pack:ID,rows:2,tabs:[{icon:'house',items:arten,titel:'Zimmer'},{icon:ID+':farbe',items:style,titel:'Ausstattung'}],stay:true});
  }
  function raumTafeln(S) {
    const d=zustand(S);
    return [3,4,5,0,1,2].map(i=>tile('raum:'+i,TITEL[d.module[i].art],(A,x,y,w)=>{
      const m=d.module[i]; A.R(x+4,y+3,w-8,28,WAENDE[m.wand]); symbol(A,m.art,x,y,w);
      text(A,String(i+1),x+2,y+2,7);
    },s=>raumWaehlen(s,i),{stay:true,dim:()=>!d.fertig||!!d.bau}));
  }
  function aussenTafeln(S) {
    const d=zustand(S), out=[];
    for(const feld of ['fassade','dach']) {
      const farben=feld==='fassade'?FASSADE:DACH;
      for(const wert of Object.keys(farben)) out.push(tile(feld+':'+wert,feld==='fassade'?'FASSADE':'DACH',(A,x,y,w)=>{
        mini(A,Object.assign({},d,{[feld]:wert}),x+1,y+2,w-2);
        A.R(x+4,y+4,5,5,farben[wert]); if(d[feld]===wert)A.uiIcon('check',x+w-10,y+2);
      },s=>{const r=gestalten(s,feld,wert);if(r)oeffnen(s,2);return r;},{stay:true,dim:()=>!d.fertig||!!d.bau||d[feld]===wert}));
    }
    return out;
  }
  function gartenTafeln(S) {
    const d=zustand(S);
    return GARTEN.map(art=>tile('garten:'+art,TITEL[art],(A,x,y,w)=>{
      const g=A.g();g.save();g.translate(x+4-(GARDEN[1]-61)*.52,y+4-126*.52);g.scale(.52,.52);gardenPaint(A,art);g.restore();
      A.R(x+4,y+32,w-8,3,'#75a95d');if(art===d.garten)A.uiIcon('check',x+w-10,y+2);
    },s=>{const r=gestalten(s,'garten',art);if(r)oeffnen(s,3);return r;},{stay:true,dim:()=>!d.fertig||!!d.bau||d.garten===art}));
  }
  function einzugsTafeln(S) {
    const leute=S.chars.filter(c=>PS.Haushalt.erwachsen(c)&&PS.Haushalt.istEigen(S,PS.Life.homeOf(c)));
    const items = leute.map(c=> {
      const ziel=PS.Life.homeOf(c)===ORT?PS.Loc.home:ORT;
      return tile('einzug:'+c.id,ziel===ORT?'EINZIEHEN':'ZURÜCK',(A,x,y,w)=>{
      const m=PS.Sim.metricsOf(c), g=A.g();g.save();g.translate(x+Math.floor(w/2-m.hw),y+5);g.scale(2,2);A.drawHead(c,0,0,m.hw,m.hh,A.faceFor(c,c.mode),c.look);g.restore();
      },s=>startAnsicht(s,()=>PS.Haushalt.verschieben(s,c,ziel),ziel),{dim:()=>ziel===ORT&&!wohnorte(S).includes(ORT)});
    });
    if (PS.Haushalt.umziehen) for (const q of new Set(leute.map(c=>PS.Loc.groupOf(PS.Life.homeOf(c))))) {
      if (!q || !PS.Haushalt.istEigen(S,q)) continue;
      const fam=PS.Haushalt.bewohner(S,q);
      const ziel=q===ORT?PS.Loc.home:ORT;
      items.unshift(tile('familienumzug:'+q,ziel===ORT?'FAMILIE':'FAM ZURÜCK',(A,x,y,w)=>{
        A.uiIcon('house',x+20,y+3);
        for(let i=0;i<Math.min(3,fam.length);i++) {
          const c=fam[i], m=PS.Sim.metricsOf(c), g=A.g();g.save();g.translate(x+7+i*14,y+16);A.drawHead(c,0,0,m.hw,m.hh,A.faceFor(c,c.mode),c.look);g.restore();
        }
      },s=>startAnsicht(s,()=>PS.Haushalt.umziehen(s,q,ziel),ziel),{dim:()=>ziel===ORT&&!wohnorte(S).includes(ORT)}));
    }
    return items;
  }
  function oeffnen(S,tab) {
    if(!leben(S)||!PS.UI||!PS.UI.panel)return false;
    if(PS.Eltern&&PS.Eltern.close)PS.Eltern.close();
    PS.UI.showLocation(ORT,{instant:true});
    const tabs=[{icon:'house',items:vorlagenTafeln(S)},{icon:ID+':raster',items:raumTafeln(S)},
      {icon:ID+':farbe',items:aussenTafeln(S)},{icon:ID+':garten',items:gartenTafeln(S)}, {icon:'heart',items:einzugsTafeln(S)}];
    return bildtafel({id:PANEL,pack:ID,rows:2,tabs,tab:Number.isInteger(tab)?tab:zustand(S).fertig?1:0,stay:true});
  }
  function baubrettDraw(x,y,w,h,s,o) {
    const A=PS.Art,R=A.R;
    R(x+4,y+20,2,h-20,SHADOW);R(x+w-6,y+20,2,h-20,SHADOW);
    R(x,y,w,23,INK);R(x+1,y+1,w-2,21,'#f1d790');R(x+3,y+3,w-6,17,'#f6ead1');
    R(x+6,y+8,w-12,8,'#d0cbbe');R(x+6,y+6,w-12,2,'#ac6250');R(x+12,y+4,w-24,2,'#ac6250');
    R(x+9,y+10,4,3,'#8dc3d5');R(x+w-13,y+10,4,3,'#8dc3d5');R(x+w/2-2,y+12,4,5,SHADOW);
  }
  function board(S) {
    if(!leben(S))return;
    if (S.objects.some(o=>o.loc===ORT&&o.type===BOARD)) return;
    // Links vom Haus; falls früher etwas hingestellt wurde, ist ein zweiter Platz frei.
    const t=PS.R.types[BOARD];
    for(const x of [6,12,420,460]) if(PS.World.isFree(ORT,0,x,t.w,S,null,t)) {
      if(PS.World.addObject(S,{type:BOARD,loc:ORT,level:0,x,id:ID+':schild',reason:ID})) break;
    }
  }
  PS.Packs.register({
    id:ID,title:'Mein Grundstück & Hausbau',version:1,coreApi:2,canDisable:true,requires:['grundhaus'],optional:['geld','einrichten','wohnraum','ausbau'],
    api:{ daten, istEigen, gartenFlaechen, wohnorte, platzErlaubt, oeffnen, vorlage, planen, gestalten, fertigBauen,
      vorlagen:()=>TYPEN.slice(), raumarten:()=>ARTEN.slice(), gartenarten:()=>GARTEN.slice() },
    types:{[BOARD]:{w:28,h:35,place:'aussen',movable:false,tags:['baubrett'],draw:baubrettDraw,tap(S){return oeffnen(S);}}},
    icons:{
      [ID+':raster']:{rows:['bbbbb..','bwbwb..','bbbbb..','bbbbb..','bwbwb..','bbbbb..','.......'],pal:{b:INK,w:CREAM}},
      [ID+':farbe']:{rows:['.rrrgr.','rrrrggg','yyyyggg','yyyybbb','..bbbbb','.b.b.b.','.......'],pal:{r:'#d98378',y:'#e0bd68',g:'#8dbb77',b:'#8dc3d5'}},
      [ID+':garten']:{rows:['..g.g..','.ggggg.','...g...','...g...','.bbbbb.','bbbbbbb','bbbbbbb'],pal:{g:'#75a95d',b:PLANK}},
    },
    locations:[{id:ORT,order:71,width:W,focusX:215,outdoor:true,sky:true,
      icon:{rows:['...r...','..rrr..','.rrrrr.','rbbwbbr','.bwbwb.','.bwbwb.','.bbbbb.'],pal:{r:'#ae5549',b:PLANK,w:CREAM}},
      levels:[{floorY:FY[0],ceilY:FY[0]-65,walk:[6,W-6]},{floorY:FY[1],ceilY:FY[1]-65,walk:[START+2,STAIR[1]+4]}],
      rooms:Array.from({length:6},(_,i)=>({id:roomId(i),level:levelOf(i),x0:xStart(i)+3,x1:xStart(i)+CELL_W-3,y0:FY[levelOf(i)]-61,y1:FY[levelOf(i)],paper:CREAM,paper2:CREAM})),
      stairs:[{id:'grundstueck:treppe',a:{level:0,x:STAIR[0]},b:{level:1,x:STAIR[1]},len:69}],
      entry:{level:0,x:400},placeX:platz,isOutdoor,roofLine,backdrop:ground,backdropDyn,night}],
    save:{sanitize},newGame:board,added:board,loaded:board,tick,
    on:{spielweiseChanged(e){if(leben(e.S))board(e.S);else if(PS.UI.panel.isOpen(PANEL)||PS.UI.panel.isOpen(ROOM_PANEL))PS.UI.panel.close();}},
    filters:{travelAllowed(v,e){return !v||e.to!==ORT ? v : leben(e.S)||zustand(e.S).fertig;}},
    ui:{parentMenu:[{id:ID+':baumenue',label:'Mein Grundstück – Vorlagen, Zimmer und Garten',order:60,run(S){return oeffnen(S)?'Bauplan geöffnet.':'Hausbau ist in Meine Lebensgeschichte verfügbar.';}}]},
  });
})(globalThis.PS = globalThis.PS || {});
