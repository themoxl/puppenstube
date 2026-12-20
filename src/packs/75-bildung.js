// Puppenstube – freiwillige Bildungswege in der Lebensgeschichte. Die Kita und Schule
// behalten ihren Tagesablauf; Kursübungen zählen nur nach dem freiwilligen Einschreiben.
(function (PS) {
  'use strict';
  const ID = 'bildung', T = ID + ':kursplan', ACT = ID + ':ueben', POSE = ID + ':lernen';
  const SCHULE = 'kita:schule', BIB = 'buecherei';
  const SCHUELER = ['kind', 'teen'];
  const ERWACHSENE = ['erwachsen', 'senior'];
  const ALLE = SCHUELER.concat(ERWACHSENE);
  const KURSE = [
    { id: 'schule', titel: 'Schulabschluss', label: 'SCHULE', gruppe: 'lernen', stages: SCHUELER, ziel: 4, skill: 'lernen', farbe: '#479c91', symbol: 'buch' },
    { id: 'kunst', titel: 'Kunst-AG', label: 'KUNST', gruppe: 'lernen', stages: ALLE, ziel: 3, skill: 'malen', farbe: '#d887a8', symbol: 'palette' },
    { id: 'sport', titel: 'Sport-AG', label: 'SPORT', gruppe: 'lernen', stages: ALLE, ziel: 3, skill: 'sport', farbe: '#e39855', symbol: 'ball' },
    { id: 'technik', titel: 'Forscher-AG', label: 'FORSCHEN', gruppe: 'lernen', stages: ALLE, ziel: 4, skill: 'lernen', farbe: '#76aadd', symbol: 'labor' },
    { id: 'ausbildung', titel: 'Berufsausbildung', label: 'BERUF', gruppe: 'abschluss', stages: ['teen', 'erwachsen', 'senior'], ziel: 5, skill: 'lernen', farbe: '#b88a5e', symbol: 'mappe' },
    { id: 'studium', titel: 'Studienabschluss', label: 'STUDIUM', gruppe: 'abschluss', stages: ERWACHSENE, ziel: 6, skill: 'lernen', farbe: '#9299d8', symbol: 'hut' },
  ];
  const byId = Object.fromEntries(KURSE.map((k) => [k.id, k]));
  const kurs = (id) => Object.prototype.hasOwnProperty.call(byId, id) ? byId[id] : null;
  const loc = (o) => PS.Life.locOf(o);
  const erweitert = (S) => !!(PS.Haushalt && PS.Haushalt.erweitert(S));
  const person = (S, c) => !!c && S.chars.includes(c) && ALLE.includes(c.stage);
  const erlaubt = (c, k) => !!(c && k && k.stages.includes(c.stage));
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const daten = (c) => c && isObj(c.ext) && isObj(c.ext[ID]) ? c.ext[ID] : null;

  // Abfragen sind rein: alte Saves, Tests und UI-Zeichnen brauchen keine Initialisierung.
  function fortschritt(c, id) {
    const k = kurs(id), d = daten(c);
    if (!k || !d || !isObj(d.punkte) || !Object.prototype.hasOwnProperty.call(d.punkte, id)) return 0;
    const p = d.punkte[id];
    return Number.isFinite(p) ? Math.min(k.ziel, Math.max(0, Math.floor(p))) : 0;
  }
  function abgeschlossen(c, id) { const k = kurs(id); return !!k && fortschritt(c, id) >= k.ziel; }
  function qualifikationen(c) { return KURSE.filter((k) => abgeschlossen(c, k.id)).map((k) => k.id); }
  function aktiv(c) { const d = daten(c); return d && kurs(d.aktiv) ? d.aktiv : null; }
  function schreiben(c) {
    if (!isObj(c.ext)) c.ext = {};
    const next = { aktiv: aktiv(c), punkte: {} };
    for (const k of KURSE) { const p = fortschritt(c, k.id); if (p) next.punkte[k.id] = p; }
    c.ext[ID] = next;
    return next;
  }
  function bereinigen(c) {
    if (!c || !c.ext || !Object.prototype.hasOwnProperty.call(c.ext,ID)) return;
    const d = schreiben(c), k = kurs(d.aktiv);
    if (!erlaubt(c,k) || abgeschlossen(c,d.aktiv)) d.aktiv = null;
  }
  function valideStation(S, c, o) {
    return !!(o && o.type === T && !o.held && S.objects.includes(o) && loc(c) === loc(o));
  }
  function amPlan(S, c, o) {
    return valideStation(S,c,o) && c.level === o.level && Math.abs(c.x - (o.x + 10)) <= 16;
  }
  function feedback(S, c, fertig) {
    PS.Sim.puff(S, loc(c), fertig ? 'heart' : 'sparkle', c.x, c.y - 24, fertig ? 5 : 2, { spread: 7, vy: -10 });
    if (fertig) PS.Sim.sfx('sparkle', { volume: 0.6 });
  }
  function gelernt(S, c, k) {
    if (!erweitert(S) || !person(S, c) || !erlaubt(c, k) || aktiv(c) !== k.id || abgeschlossen(c, k.id)) return false;
    const d = schreiben(c);
    d.punkte[k.id] = fortschritt(c, k.id) + 1;
    const fertig = abgeschlossen(c, k.id);
    if (fertig) {
      d.aktiv = null;
      PS.emit('lebensabschnitt', { S, c, art: 'kursabschluss', other: { kurs: k.id, titel: k.titel } });
    }
    feedback(S, c, fertig);
    return true;
  }
  function waehlen(S, c, o, id) {
    const k = kurs(id);
    if (!erweitert(S) || !person(S, c) || !erlaubt(c, k) || !valideStation(S, c, o) || abgeschlossen(c, id)) return false;
    if (['held', 'carried', 'fall', 'travel'].includes(c.mode)) return false;
    const vorher = aktiv(c);
    schreiben(c).aktiv = id;
    if (PS.Sim.walkTo(S, c, o, { action: ACT, obj: o.id, kurs: id, fromUser: true })) return true;
    schreiben(c).aktiv = vorher;
    return false;
  }

  // Unterricht und AGs benutzen die bereits vorhandenen Schulgeräte. In der
  // Bibliothek zählen echte Leseübungen; eine bloße Auswahl/Tap zählt nie.
  function passtZuKurs(k, o) {
    if (!o) return false;
    const t = PS.R.types[o.type];
    if (!t) return false;
    const tags = t.tags || [];
    if (loc(o) === SCHULE) {
      if (k.id === 'kunst') return o.type === 'kita:maltisch';
      if (k.id === 'sport') return tags.includes('sport') || o.type === 'kita:turnmatte';
      if (k.id === 'technik') return o.type === 'kita:farbenlabor' || o.type === 'kita:perlenrahmen';
      return tags.includes('lernen');
    }
    return loc(o) === BIB && ['schule', 'ausbildung', 'studium', 'technik'].includes(k.id) && t.skill === 'lernen';
  }
  const actions = {
    [ACT]: {
      stages: ALLE, band: 'wunsch', plan() { return null; }, run() { return false; },
      arrive(S, c, goal) {
        const o = PS.Sim.findObj(S, goal.obj), k = kurs(goal.kurs);
        if (!erweitert(S) || !person(S, c) || !erlaubt(c, k) || aktiv(c) !== k.id || !amPlan(S, c, o) || abgeschlossen(c, k.id)) return;
        PS.Sim.busy(S, c, { dur: 7, pose: POSE, action: ACT, data: { obj: o.id, kurs: k.id } });
      },
      done(S, c, data, interrupted) {
        if (interrupted || !data) return;
        const o = PS.Sim.findObj(S, data.obj), k = kurs(data.kurs);
        if (k && amPlan(S, c, o) && gelernt(S, c, k)) PS.Skills.practice(S, c, k.skill, 7);
      },
    },
  };

  // Kleiner Pixelbuchstabensatz, ausschließlich für die kurzen, optionalen
  // Beschriftungen der Bildkarten in der Lebensgeschichte.
  const FONT = {
    A: ['010','101','111','101','101'], B: ['110','101','110','101','110'], C: ['011','100','100','100','011'],
    D: ['110','101','101','101','110'], E: ['111','100','110','100','111'], F: ['111','100','110','100','100'],
    H: ['101','101','111','101','101'], I: ['111','010','010','010','111'], K: ['101','101','110','101','101'],
    L: ['100','100','100','100','111'], M: ['101','111','111','101','101'], N: ['101','111','111','111','101'],
    O: ['010','101','101','101','010'], P: ['110','101','110','100','100'], R: ['110','101','110','101','101'],
    S: ['011','100','010','001','110'], T: ['111','010','010','010','010'], U: ['101','101','101','101','111'],
  };
  const INK = '#4d5366', PAPER = '#fff6db', GOLD = '#e2a947';
  function schrift(A, str, cx, y) {
    const x = Math.floor(cx - (str.length * 4 - 1) / 2);
    for (let i = 0; i < str.length; i++) (FONT[str[i]] || []).forEach((row, r) => {
      for (let j = 0; j < row.length; j++) if (row[j] === '1') A.R(x + i * 4 + j, y + r, 1, 1, INK);
    });
  }
  function symbol(A, k, x, y) {
    const R = A.R, col = k.farbe;
    if (k.symbol === 'buch') {
      R(x, y+1, 22, 14, INK); R(x+1,y,9,13,PAPER); R(x+12,y,9,13,PAPER); R(x+10,y+2,2,12,col);
      for (let i=0;i<3;i++) { R(x+3,y+3+i*3,5,1,col); R(x+14,y+3+i*3,5,1,col); }
    } else if (k.symbol === 'palette') {
      R(x+3,y,16,2,col); R(x,y+3,22,10,col); R(x+3,y+13,14,2,col);
      R(x+4,y+4,4,4,GOLD); R(x+10,y+2,4,4,'#67ac8b'); R(x+16,y+5,4,4,'#6989c9'); R(x+10,y+9,4,4,'#fff6db');
      R(x+17,y+11,4,4,INK);
    } else if (k.symbol === 'ball') {
      R(x+5,y,12,16,INK); R(x+2,y+3,18,10,INK); R(x+4,y+4,14,8,col); R(x+7,y+1,8,2,col); R(x+7,y+13,8,2,col);
      R(x+10,y+1,2,14,PAPER); R(x+3,y+7,16,2,PAPER);
    } else if (k.symbol === 'labor') {
      R(x+4,y,6,2,INK); R(x+5,y+2,4,8,col); R(x+2,y+9,10,6,col); R(x+3,y+15,8,1,INK);
      R(x+15,y+2,5,9,INK); R(x+16,y+3,3,7,'#77c1a8'); R(x+14,y+10,7,5,'#77c1a8'); R(x+5,y+10,2,2,PAPER);
    } else if (k.symbol === 'mappe') {
      R(x+7,y,8,5,INK); R(x+9,y+1,4,3,PAPER); R(x+1,y+4,20,12,INK); R(x+2,y+5,18,5,col); R(x+2,y+11,18,4,col); R(x+10,y+9,3,3,GOLD);
    } else {
      R(x+8,y,6,2,INK); R(x+4,y+2,14,2,INK); R(x,y+4,22,3,INK); R(x+5,y+7,12,5,col); R(x+10,y+12,2,3,col);
      R(x+19,y+6,2,7,GOLD); R(x+18,y+13,4,2,GOLD);
    }
  }
  function drawPlan(x, y) {
    const A = PS.Art;
    A.R(x,y,20,19,INK); A.R(x+1,y+1,18,17,'#e4ad6d'); A.R(x+3,y+3,14,13,PAPER);
    A.R(x+4,y+2,2,3,'#d784a0'); A.R(x+14,y+2,2,3,'#76aadd');
    for (let i=0;i<3;i++) { A.R(x+5,y+6+i*3,2,2,'#479c91'); A.R(x+8,y+6+i*3,7-i,1,INK); }
  }
  function drawCard(A, x, y, w, h, c, k) {
    const cx = x + w / 2, p = fortschritt(c, k.id), selected = aktiv(c) === k.id;
    if (selected) A.R(x+2,y+2,w-4,2,k.farbe);
    symbol(A, k, Math.floor(cx - 11), y + 6);
    schrift(A, k.label, cx, y + 25);
    const x0 = Math.floor(cx - (k.ziel*5-1)/2);
    for (let i=0;i<k.ziel;i++) A.R(x0+i*5,y+34,4,3,i<p ? (p===k.ziel ? GOLD : k.farbe) : '#cdd5d9');
    if (p===k.ziel) { A.R(x+w-9,y+6,4,5,GOLD); A.R(x+w-8,y+11,2,2,GOLD); }
  }
  function tafel(S, c, o) {
    if (!erweitert(S) || !person(S,c) || !valideStation(S,c,o)) return null;
    const tabs = [];
    for (const g of ['lernen','abschluss']) {
      const items = KURSE.filter((k) => k.gruppe===g && erlaubt(c,k)).map((k) => ({
        id: ID + ':' + k.id,
        draw(A,x,y,w,h) { drawCard(A,x,y,w,h,c,k); },
        tap(st) { return waehlen(st, PS.Sim.findChar(st,c.id), PS.Sim.findObj(st,o.id), k.id); },
      }));
      if (items.length) tabs.push({ icon: g==='lernen' ? ID+':buch' : ID+':urkunde', items });
    }
    return { id: ID+':kurse', pack: ID, rows: 1, tabs };
  }
  function tippen(S,o,r) {
    const sel = PS.Sim.findChar(S,S.selectedId);
    const c = person(S,sel) && loc(sel)===loc(o) ? sel : S.chars.find((p) => person(S,p) && loc(p)===loc(o));
    const spec = tafel(S,c,o);
    if (spec && PS.UI && PS.UI.panel) { PS.UI.panel.open(spec); return; }
    // In der Puppenstube bleibt der Plan ein fröhliches, unverbindliches Bild.
    PS.Sim.puff(S,loc(o),'sparkle',r.cx,r.y+4,3,{ spread: 5, vy: -7 });
  }
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Bildung & Kurse', canDisable: true, optional: ['kita','buecherei','charakter'],
    api: { kurse: () => KURSE.map((k) => ({ id: k.id, titel: k.titel, ziel: k.ziel, stages: k.stages.slice() })), fortschritt, qualifikationen, abgeschlossen, aktiv, waehlen, tafel },
    types: { [T]: { w: 20, h: 19, wall: 36, movable: true, place: 'innen', layer: PS.LAYER.WALL, tags: ['deko','kursplan'], catalog: { group: 'spielen', order: 75, price: 2 }, draw: drawPlan, tap: tippen } },
    placements: [
      { id: ID+':schulplan', type: T, loc: SCHULE, level: 0, x: 247, room: 'kita:klasse', ifFree: true },
      { id: ID+':biblio-plan', type: T, loc: BIB, level: 0, x: 143, room: 'buecherei:lesesaal', ifFree: true },
    ],
    icons: {
      [ID+':buch']: { rows: ['.......','bb.bbb.','bwwbwwb','bwwbwwb','bwwbwwb','bbbbbbb','.......'], pal: { b: INK, w: PAPER } },
      [ID+':urkunde']: { rows: ['.......','ggggggg','.gwwwg.','.gwwwg.','.ggggg.','...rr..','...r.r.'], pal: { g: GOLD, w: PAPER, r: '#cc7b8e' } },
    },
    poses: { [POSE]: { arms: (t) => Math.floor(t * 3) % 2 ? [2,1] : [2,2] } },
    actions,
    loaded(S) {
      for (const c of S.chars) bereinigen(c);
      for (const a of S.away || []) bereinigen(a.rec);
    },
    on: {
      charStageChanged(e) { bereinigen(e.c); },
      spielweiseChanged(e) {
        if (!erweitert(e.S) && PS.UI && PS.UI.panel && PS.UI.panel.isOpen(ID+':kurse')) PS.UI.panel.close();
      },
      objectUseEnd(e) {
        const { S,c,o,t,interrupted } = e, k = kurs(aktiv(c));
        if (!interrupted && t >= 2 && k && passtZuKurs(k,o)) gelernt(S,c,k);
      },
    },
  });
})(globalThis.PS = globalThis.PS || {});
