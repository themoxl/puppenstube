// HD-9: freiwillige, persistente Vereine. Treffen benutzen die vorhandenen Orte,
// Gruppenreisen und abgeschlossene Tätigkeiten; kein zweiter Kalender/Simulationskern.
(function (PS) {
  'use strict';
  const ID = 'vereine', N = (s) => ID + ':' + s;
  const LIMIT = 12, MEMBERS = 6, MAX_TREFFEN = 9999, TIMEOUT = 300;
  const TYPEN = {
    reiten: { titel: 'Reitverein', namen: ['Ponyfreunde', 'Hofreiter'], orte: ['bauernhof'] },
    sport: { titel: 'Sportverein', namen: ['Ballfreunde', 'Fit im Park'], orte: ['spielplatz', 'schwimmbad', 'landschaft:dorf'] },
    musik: { titel: 'Musikverein', namen: ['Dorfmusik', 'Klangfreunde'], orte: [] },
    garten: { titel: 'Gartenverein', namen: ['Gartenfreunde', 'Gruene Daumen'], orte: ['landschaft:dorf'] },
    kunst: { titel: 'Kunstverein', namen: ['Malfreunde', 'Bunte Runde'], orte: ['freizeitorte:atelier'] },
    wandern: { titel: 'Wanderverein', namen: ['Waldwanderer', 'Wegfreunde'], orte: ['landschaft:dorf', 'wald'] },
    tiere: { titel: 'Tierverein', namen: ['Tierfreunde', 'Pfotenclub'], orte: ['bauernhof', 'zoo', 'freizeitorte:tierheim'] },
    kochen: { titel: 'Kochverein', namen: ['Kochfreunde', 'Kuechenrunde'], orte: [] },
  };
  const TAGE = ['MO', 'DI', 'MI', 'DO', 'FR', 'SA', 'SO'];
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const typOk = (t) => typeof t === 'string' && own(TYPEN, t);
  const keyOk = (v) => typeof v === 'string' && /^[a-zA-Z0-9:~._-]{1,80}$/.test(v) && !['__proto__', 'constructor', 'prototype'].includes(v);
  const cid = (c) => typeof c === 'string' ? c : c && c.id;
  const idOk = (s) => typeof s === 'string' && /^vereine:v[1-9][0-9]{0,8}$/.test(s);
  const integer = (n, max, fallback = 0) => Number.isInteger(n) && n >= 0 ? Math.min(n, max) : fallback;
  const person = (S, c) => keyOk(cid(c)) ? PS.Haushalt.person(S, cid(c)) : null;
  const live = (S, c) => S && S.chars.find((f) => f.id === cid(c));
  const advanced = (S) => !!S && PS.Haushalt.erweitert(S);
  const eligible = (c) => !!c && ['kind', 'teen', 'erwachsen', 'senior'].includes(PS.Life.stage(c));
  const big = (c) => eligible(c) && PS.Life.stage(c) !== 'kind';
  const loc = (c) => PS.Life.locOf(c);
  const ready = (c) => eligible(c) && (c.mode === 'idle' || c.mode === 'walk');
  const day = (S) => PS.Cal.day(S);
  const now = (S) => Number(S.gameTime) || 0;
  function copy(c) { return Object.assign({}, c, { mitglieder: c.mitglieder.slice() }); }
  function sanitize(raw) {
    const o = { next: 1, vereine: [] };
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.vereine)) return o;
    const found = new Set();
    for (const v of raw.vereine.slice(0, LIMIT)) {
      if (!v || typeof v !== 'object' || !typOk(v.typ) || !idOk(v.id) || found.has(v.id) || !Array.isArray(v.mitglieder)) continue;
      const members = [...new Set(v.mitglieder.filter(keyOk))].slice(0, MEMBERS);
      if (!members.length) continue;
      const t = TYPEN[v.typ];
      o.vereine.push({ id: v.id, typ: v.typ, name: t.namen.includes(v.name) ? v.name : t.namen[0],
        gruender: members.includes(v.gruender) ? v.gruender : members[0], mitglieder: members,
        ort: keyOk(v.ort) ? v.ort : null, tag: Number.isInteger(v.tag) && v.tag >= 0 && v.tag < 7 ? v.tag : null,
        treffen: integer(v.treffen, MAX_TREFFEN), letzterTag: integer(v.letzterTag, 10000000, -1) });
      found.add(v.id); o.next = Math.max(o.next, Number(v.id.slice((ID + ':v').length)) + 1);
    }
    o.next = Math.max(o.next, integer(raw.next, 999999999, 1));
    return o;
  }
  const empty = { next: 1, vereine: [] };
  const data = (S) => (S && S.ext && S.ext[ID]) || empty;
  const club = (S, id) => data(S).vereine.find((v) => v.id === id);
  const liste = (S) => data(S).vereine.map(copy);
  const owner = (S, v, c) => advanced(S) && !!v && eligible(live(S, c)) && v.gruender === cid(c);
  const member = (S, v, c) => advanced(S) && !!v && eligible(live(S, c)) && v.mitglieder.includes(cid(c));
  function known(S, a, b) {
    if (!a || !b || a.id === b.id) return false;
    const ha = PS.Life.homeOf(a), hb = PS.Life.homeOf(b);
    if (ha != null && hb != null && PS.Life.groupOf(ha) === PS.Life.groupOf(hb)) return true;
    const api = PS.Packs.api('beziehungen');
    return (PS.Life.rel(S, a, b) > 0) || !!(api && api.kontakt(S, a, b).bekannt);
  }
  function kandidaten(S, id, wer) {
    const v = club(S, id), c = live(S, wer);
    if (!owner(S, v, c)) return [];
    return PS.Haushalt.alle(S).filter((b) => eligible(b) && !v.mitglieder.includes(b.id) && known(S, c, b));
  }
  function gruenden(S, wer, typ, name, ort) {
    const c = live(S, wer), d = data(S);
    if (!advanced(S) || !eligible(c) || PS.Life.homeOf(c) == null || !typOk(typ) || d === empty || d.vereine.length >= LIMIT) return null;
    const t = TYPEN[typ];
    if (!t.namen.includes(name)) return null;
    const ziele = orte(S, typ);
    if (ort != null && !ziele.includes(ort)) return null;
    let n = d.next;
    if (n > 999999999) n = 1;
    while (club(S, N('v' + n))) n++;
    const v = { id: N('v' + n), typ, name, gruender: c.id, mitglieder: [c.id], ort: ort || ziele[0] || null, tag: null, treffen: 0, letzterTag: -1 };
    d.next = n + 1; d.vereine.push(v);
    PS.emit(N('gegruendet'), { S, c, verein: copy(v) });
    PS.emit('lebensabschnitt', { S, c, art: 'vereinsgruendung', other: { id: v.id, name: v.name } });
    return v.id;
  }
  function aufnehmen(S, id, wer, neu) {
    const v = club(S, id);
    if (!owner(S, v, wer) || v.mitglieder.length >= MEMBERS || !kandidaten(S, id, wer).some((b) => b.id === cid(neu))) return false;
    v.mitglieder.push(cid(neu)); return true;
  }
  function removeMember(S, v, id) {
    if (!v.mitglieder.includes(id)) return false;
    abbrechenIntern(S, v.id); v.mitglieder.splice(v.mitglieder.indexOf(id), 1);
    if (!v.mitglieder.length) data(S).vereine.splice(data(S).vereine.indexOf(v), 1);
    else if (v.gruender === id) v.gruender = v.mitglieder.find((i) => { const c = person(S,i); return c && PS.Life.homeOf(c) != null; }) || v.mitglieder[0];
    return true;
  }
  function entfernen(S, id, wer, aus) {
    const v = club(S, id);
    return owner(S, v, wer) && v.gruender !== cid(aus) && removeMember(S, v, cid(aus));
  }
  function verlassen(S, id, wer) { const v = club(S, id); return member(S, v, wer) && removeMember(S, v, cid(wer)); }
  function aufloesen(S, id, wer) {
    const v = club(S, id);
    if (!owner(S, v, wer)) return false;
    abbrechenIntern(S, id); data(S).vereine.splice(data(S).vereine.indexOf(v), 1); return true;
  }
  function zuOrt(S, typ, o) {
    const t = o && o.type;
    if (typeof t !== 'string') return false;
    const tags = PS.R.types[t] && PS.R.types[t].tags || [];
    switch (typ) {
      case 'reiten': return ['bauernhof:pony', 'pferdehaltung:pony', 'pferdehaltung:pferd'].includes(t);
      case 'sport': return tags.includes('sport') || tags.includes('schwimmbad') && tags.includes('wasser') ||
        /^spielplatz:(klettergeruest|rutsche|wippe|karussell|trampolin)$/.test(t) || t === 'swing';
      case 'musik': { const m = PS.Packs.api('musik'); return !!(m && m.istInstrument && m.istInstrument(o)); }
      case 'garten': return ['garten:beet', 'garten:hochbeet'].includes(t) || t.startsWith('landwirtschaft:');
      case 'kunst': return t.startsWith('basteln:') || t.startsWith('freizeitorte:atelier-');
      case 'wandern': return t === 'landschaft:wegweiser' || t.startsWith('wald:');
      case 'tiere': return tags.includes('tier') || tags.includes('zootier') || ['pferdehaltung:pferd', 'pferdehaltung:pony'].includes(t) || /^freizeitorte:tierheim-(?!adoption$)/.test(t);
      case 'kochen': return t.startsWith('kochen:') && tags.includes('kueche') && PS.R.types[t] && !!PS.R.types[t].use;
      default: return false;
    }
  }
  function orte(S, typ) {
    if (!typOk(typ) || !S) return [];
    const out = new Set(TYPEN[typ].orte);
    for (const o of S.objects) if (zuOrt(S, typ, o)) out.add(PS.Loc.locId(o));
    if (typ === 'tiere' && PS.Pets && PS.Pets.list) for (const p of PS.Pets.list(S)) out.add(PS.Loc.locId(p));
    return [...out].filter((o) => PS.Loc.get(o));
  }
  function ortWaehlen(S, id, wer, ort) {
    const v = club(S, id);
    if (!owner(S, v, wer) || !orte(S, v.typ).includes(ort)) return false;
    abbrechenIntern(S, id); v.ort = ort; return true;
  }
  function termin(S, id, wer, tag) {
    const v = club(S, id);
    if (!owner(S, v, wer) || (tag != null && (!Number.isInteger(tag) || tag < 0 || tag > 6))) return false;
    v.tag = tag == null ? null : tag; return true;
  }
  function faellig(S, id) { const v = club(S, id); return advanced(S) && !!v && v.tag === PS.Cal.weekday(S) && v.letzterTag !== day(S); }
  // Treffen ist eine vorübergehende Handlung: kein simulierter Fortschritt nach Neuladen.
  const running = (S) => S._vereineTreffen || [];
  const session = (S, id) => running(S).find((s) => s.id === id);
  const aktiv = (S, id) => { const s = session(S, id); return s ? Object.assign({}, s, { mitglieder: s.mitglieder.slice(), beteiligt: s.beteiligt.slice() }) : null; };
  function abbrechenIntern(S, id) {
    const l = running(S), i = l.findIndex((s) => s.id === id);
    if (i < 0) return false;
    l.splice(i, 1); return true;
  }
  function treffenAbbrechen(S, id, wer) { return member(S, club(S, id), wer) && abbrechenIntern(S, id); }
  function bereit(S, id, wer) {
    const v = club(S, id), a = live(S, wer);
    if (!member(S, v, a) || !ready(a)) return [];
    return v.mitglieder.map((i) => live(S, i)).filter((c) => ready(c) && !c._leave && loc(c) === loc(a) &&
      !running(S).some((r) => r.mitglieder.includes(c.id)));
  }
  function aufsicht(S, cs, ziel) {
    const von = PS.Loc.groupOf(loc(cs[0])), zu = PS.Loc.groupOf(ziel);
    const reisende = cs.filter((c) => loc(c) !== ziel);
    if (von === zu) return !cs.some((c) => !big(c)) || !PS.Loc.kleineAllein(S, zu);
    if (reisende.some((c) => !big(c)) && !reisende.some((c) => big(c) && PS.Life.homeOf(c) != null)) return false;
    if (PS.Loc.kleineAllein(S, von, { ohne: reisende })) return false;
    for (const c of reisende) {
      const home = PS.Life.homeOf(c), h = home != null ? PS.Loc.groupOf(home) : null;
      if (big(c) && h != null && h !== zu && h !== von && PS.Loc.kleineAllein(S, h, { ohne: reisende })) return false;
    }
    return true;
  }
  function treffenStarten(S, id, wer) {
    const v = club(S, id), a = live(S, wer);
    if (!member(S, v, a) || session(S, id) || !orte(S, v.typ).includes(v.ort)) return false;
    const cs = bereit(S, id, a), ids = cs.map(cid);
    if (ids.length < 2 || !ids.includes(a.id) || !aufsicht(S, cs, v.ort)) return false;
    const amOrt = cs.every((c) => loc(c) === v.ort);
    if (!amOrt && !PS.Loc.travelGroup(S, ids, v.ort, { fromUser: true })) return false;
    const l = S._vereineTreffen || (S._vereineTreffen = []);
    l.push({ id, ort: v.ort, typ: v.typ, mitglieder: ids, beteiligt: [], phase: amOrt ? 'aktiv' : 'reise', end: now(S) + TIMEOUT });
    if (!amOrt) PS.UI.showLocation(v.ort);
    PS.emit(N('aufbruch'), { S, c: a, verein: copy(v), ids: ids.slice(), ort: v.ort });
    return true;
  }
  function einladen(S, id, wer, gast) {
    const v = club(S, id), a = live(S, wer), b = person(S, gast);
    if (!member(S, v, a) || !eligible(b) || !v.mitglieder.includes(b.id) || a.id === b.id || !ready(a) || !big(b)) return false;
    const api = PS.Packs.api('beziehungen');
    if (!api || !api.einladen) return false;
    // Beziehungspack lädt echte Figuren ein und schützt seine archivierten Gäste/Arbeitszeiten.
    const cur = live(S, b);
    if (cur && (!ready(cur) || loc(cur) === loc(a) || PS.Loc.kleineAllein(S, PS.Loc.groupOf(loc(cur)), { ohne: [cur] }))) return false;
    return !!api.einladen(S, a, b.id);
  }
  function updateSession(S, s) {
    const v = club(S, s.id);
    if (!advanced(S) || !v || now(S) > s.end) return false;
    const cs = s.mitglieder.map((i) => live(S, i));
    if (cs.some((c) => !eligible(c) || c._leave || (loc(c) !== s.ort && !(s.phase === 'reise' && c.mode === 'travel' && c.travel && c.travel.to === s.ort)))) return false;
    if (s.phase === 'reise' && cs.every((c) => loc(c) === s.ort && c.mode !== 'travel')) { s.phase = 'aktiv'; s.end = now(S) + TIMEOUT; }
    if (s.phase === 'aktiv' && cs.some((c) => c.mode === 'travel' || loc(c) !== s.ort)) return false;
    return true;
  }
  function tickSlow(S) {
    const l = S._vereineTreffen; if (!l || !l.length) return;
    for (let i = l.length - 1; i >= 0; i--) if (!updateSession(S, l[i])) l.splice(i, 1);
    // Der Start-Event des Sportpacks ist lediglich eine Verabredung. Erst
    // nach mindestens einem echten Ballwurf und gemeinsamem Fangen werten.
    const sport = l.some((r) => r.typ === 'sport') && PS.Packs.api('sport');
    if (sport && sport.spiele) for (const g of sport.spiele(S)) if (g.ok && g.wurf > 0) aktivitet({S}, 'sport', g.wer);
  }
  function aktivitet(e, typ, ids) {
    const S = e && e.S, l = S && S._vereineTreffen;
    if (!advanced(S) || !l || !l.length || !typOk(typ)) return;
    const who = ids || (e.c ? [cid(e.c)] : []);
    if (!who.length) return;
    for (let i = l.length - 1; i >= 0; i--) {
      const s = l[i];
      if (s.typ !== typ || !updateSession(S, s) || s.phase !== 'aktiv') continue;
      for (const p of who) if (s.mitglieder.includes(p) && !s.beteiligt.includes(p)) {
        const c = live(S, p);
        if (c && loc(c) === s.ort && (e.loc == null || e.loc === s.ort) && (!e.o || PS.Loc.locId(e.o) === s.ort)) s.beteiligt.push(p);
      }
      if (s.beteiligt.length < 2) continue;
      const v = club(S, s.id); if (!v) continue;
      l.splice(i, 1); v.treffen = Math.min(MAX_TREFFEN, v.treffen + 1); v.letzterTag = day(S);
      for (let p = 0; p < s.beteiligt.length; p++) for (let q = p + 1; q < s.beteiligt.length; q++) PS.Life.bump(S, live(S, s.beteiligt[p]), live(S, s.beteiligt[q]), 4);
      const c = live(S, s.beteiligt[0]);
      PS.emit(N('treffen'), { S, c, verein: copy(v), ids: s.beteiligt.slice(), ort: s.ort });
      PS.emit('lebensabschnitt', { S, c, art: 'vereinstreffen', other: { id: v.id, name: v.name } });
    }
  }
  function objektEnde(e) {
    if (!e || !e.S || !e.S._vereineTreffen || !e.S._vereineTreffen.length || !e.o || !e.c || e.interrupted || !Number.isFinite(e.t) || e.t < 2) return;
    const t = e.o.type;
    if (t === 'bauernhof:pony' && e.o.state.akt === 3 && e.t >= 6) aktivitet(e, 'reiten');
    if (zuOrt(e.S, 'sport', e.o)) aktivitet(e, 'sport');
    if (zuOrt(e.S, 'musik', e.o)) aktivitet(e, 'musik');
    if (zuOrt(e.S, 'kunst', e.o)) aktivitet(e, 'kunst');
    if (zuOrt(e.S, 'tiere', e.o)) aktivitet(e, 'tiere');
  }
  function onMode(e) {
    if (!e || advanced(e.S)) return;
    e.S._vereineTreffen = [];
    const p = PS.UI.panel.state(); if (p && p.id.startsWith(ID + ':')) PS.UI.panel.close();
  }
  // Bildtafeln: lesbare Kurzbeschriftungen im erweiterten Modus, daneben klare Symbole.
  const pal = { d: '#54475a', s: '#d49b6a', g: '#639c69', y: '#e5b64a', b: '#4d79a4', w: '#fff3d4', r: '#dc6088' };
  const rows = {
    buch: ['.dd.dd.', 'dwdddwd', 'dwrrrwd', 'dwwwwwd', 'dwyywwd', 'dwdddwd', '.ddddd.'],
    neu: ['...d...', '...d...', '...d...', 'ddddddd', '...d...', '...d...', '...d...'],
    reiten: ['....s.s', '....sss', 'sssssss', '.sssss.', '.s.s.s.', '.s.s.s.', '.s...s.'],
    sport: ['..ddd..', '.dwwwd.', 'dwdbwwd', 'dwbdbwd', 'dwwbdwd', '.dwwwd.', '..ddd..'],
    musik: ['...bbbb', '...b..b', '...b..b', '.bbb..b', 'bbbbbbb', 'bb...bb', '.......'],
    garten: ['...g...', '.g.g.g.', '..ggg..', '...g...', '.sssss.', '..sss..', '..sss..'],
    kunst: ['..sss..', '.srrys.', 'sgssss.', 'sbssws.', '.sswws.', '..ss...', '....d..'],
    wandern: ['.g...g.', 'ggg.ggg', '..b.b..', '..b.b..', '.s...s.', '.ss.ss.', '.......'],
    tiere: ['.d.d.d.', '.s.s.s.', '...s...', '..sss..', '.sssss.', '.sssss.', '.......'],
    kochen: ['.d...d.', 'ddddddd', 'dwwwwwd', 'dwwwwwd', 'dwwwwwd', '.ddddd.', '..ddd..'],
    treff: ['..ddd..', '.dbbbd.', 'dbybybd', 'dbbbbdd', 'dbbbbdd', '.dddd..', '..d.d..'],
    person: ['..sss..', '..sws..', '..sss..', '.bbbbb.', '.bbbbb.', '..b.b..', '..b.b..'],
    einladen: ['ddddddd', 'dwwwwwd', 'dbwwwbd', 'dsbsbsd', 'dwsbswd', 'dwwwwwd', 'ddddddd'],
    ort: ['...d...', '..dyd..', '.dybyd.', '.dyyyd.', '..ddd..', '...d...', '...d...'],
    kalender: ['.d...d.', 'ddddddd', 'dwwwwwd', 'dwdwdwd', 'dwdwdwd', 'dwwwwwd', 'ddddddd'],
    weg: ['...d...', '..dd...', '.dddddd', 'ddddddd', '.dddddd', '..dd...', '...d...'],
    stopp: ['.rrrrr.', 'rwwwwwr', 'rwwwwwr', 'rwwwwwr', 'rwwwwwr', 'rwwwwwr', '.rrrrr.'],
  };
  const icons = {}; for (const k of Object.keys(rows)) icons[N(k)] = { rows: rows[k], pal };
  const glyph = { A:[2,5,7,5,5], B:[6,5,6,5,6], C:[3,4,4,4,3], D:[6,5,5,5,6], E:[7,4,6,4,7], F:[7,4,6,4,4], G:[3,4,5,5,3], H:[5,5,7,5,5], I:[7,2,2,2,7], J:[1,1,1,5,2], K:[5,5,6,5,5], L:[4,4,4,4,7], M:[5,7,7,5,5], N:[5,7,7,7,5], O:[2,5,5,5,2], P:[6,5,6,4,4], Q:[2,5,5,7,3], R:[6,5,6,5,5], S:[3,4,2,1,6], T:[7,2,2,2,2], U:[5,5,5,5,7], V:[5,5,5,5,2], W:[5,5,7,7,5], X:[5,5,2,5,5], Y:[5,5,2,2,2], Z:[7,1,2,4,7], '0':[7,5,5,5,7], '1':[2,6,2,2,7], '2':[6,1,7,4,7], '3':[6,1,6,1,6], '4':[5,5,7,1,1], '5':[7,4,7,1,7], '6':[3,4,7,5,7], '7':[7,1,2,4,4], '8':[7,5,7,5,7], '9':[7,5,7,1,6] };
  function caption(A, value, x, y, w) {
    const t = String(value || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z0-9 ]/g, '');
    for (let j = 0; j < Math.min(t.length, 22); j += 11) {
      const s = t.slice(j, j+11), left = x + Math.floor((w - s.length * 4 + 1) / 2);
      for (let i = 0; i < s.length; i++) if (glyph[s[i]]) for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++)
        if (glyph[s[i]][r] & (1 << (2 - c))) A.R(left + i*4+c, y+j/11*6+r, 1, 1, '#674d40');
    }
  }
  const tile = (id, icon, label, tap, dim, bottom) => ({ id, draw(A,x,y,w,h) {
    A.bigIcon(icon, x + Math.floor((w - 14) / 2), y + 3, 2);
    caption(A, label, x, y + 19, w);
    if (bottom) bottom(A,x,y,w,h);
  }, tap, dim, stay: true });
  function portraitTile(S, c, label, tap, selected) {
    return { id: N('person') + ':' + c.id, stay: true, draw(A,x,y,w,h) {
      if (selected) A.uiIcon('check', x+w-11, y+3);
      const m = PS.Life.metrics(c), g = A.g();
      if (m) { g.save(); g.translate(x + Math.round(w / 2 - m.hw), y+2); g.scale(2,2); A.drawHead(c,0,0,m.hw,m.hh,'happy',c.look); g.restore(); }
      caption(A, c.name || c.id, x, y+19,w);
      caption(A, label, x, y+h-7,w);
    }, tap };
  }
  const actor = (S) => [live(S,S.selectedId), ...S.chars.filter((c) => PS.Life.homeOf(c) != null)].find(eligible);
  const canFound = (S) => { const a=actor(S); return !!a && PS.Life.homeOf(a)!=null && data(S).vereine.length<LIMIT; };
  const show = (S, id, tabs) => advanced(S) && (PS.UI.panel.isOpen(N(id)) ? PS.UI.panel.update({ id:N(id), pack:ID, stay:true, tabs }) : PS.UI.panel.open({ id:N(id), pack:ID, stay:true, tabs }));
  const back = (where) => tile(N('zurueck'), N('weg'), 'Zurueck', where);
  const tab = (icon, items) => ({ icon: N(icon), items });
  function clubTile(S, v) {
    return tile(v.id, N(v.typ), v.name, (s) => detail(s, v.id), false, (A,x,y,w,h) => {
      const cur = club(S,v.id); if (!cur) return;
      caption(A, cur.mitglieder.length + ' MITGL',x,y+h-7,w);
      if (faellig(S, v.id)) A.uiIcon('check', x+w-11,y+3);
    });
  }
  function familienbuchReiter(S) {
    if (!advanced(S)) return null;
    return { icon: N('buch'), order: 84, items: [tile(N('gruenden'), N('neu'), 'Verein neu', gruendungsTafel, () => !canFound(S)), ...liste(S).map((v) => clubTile(S,v))] };
  }
  function oeffnen(S) { const t = familienbuchReiter(S); return !!t && show(S, 'liste', [t]); }
  function gruendungsTafel(S) {
    if (!advanced(S) || !canFound(S)) return false;
    return show(S,'arten',[tab('neu',[...Object.keys(TYPEN).map((t) => tile(N(t),N(t),TYPEN[t].titel,(s)=>namenTafel(s,t))),back(oeffnen)])]);
  }
  function namenTafel(S, typ) {
    if (!typOk(typ)) return false;
    return show(S,'namen',[tab(typ,[...TYPEN[typ].namen.map((name,i)=>tile(N('name'+i),N(typ),name,(s)=>{
      const a=actor(s), id=a&&gruenden(s,a,typ,name); return !!id&&detail(s,id);
    })),back(gruendungsTafel)])]);
  }
  function detail(S, id) {
    const v=club(S,id), a=actor(S); if (!advanced(S)||!v||!a) return false;
    const lead=owner(S,v,a), part=member(S,v,a);
    const items=[tile(N('treffen'),N('treff'),'Treffen starten',(s)=>{
      if (!treffenStarten(s,id,actor(s))) return false; PS.UI.panel.close(); return true;
    },()=>!part||!!session(S,id)||bereit(S,id,a).length<2),
    tile(N('erfolge'),N(v.typ),v.name,()=>true,false,(A,x,y,w,h)=>caption(A,(club(S,id)||v).treffen+' TREFF',x,y+h-7,w))];
    if(session(S,id)&&part) items.push(tile(N('abbrechen'),N('stopp'),'Treffen beenden',(s)=>treffenAbbrechen(s,id,actor(s))&&detail(s,id)));
    if(lead) items.push(tile(N('ort'),N('ort'),'Treffpunkt',(s)=>ortTafel(s,id)),tile(N('termin'),N('kalender'),v.tag==null?'Termin frei':TAGE[v.tag]+' Termin',(s)=>terminTafel(s,id)),tile(N('mitglieder'),N('neu'),'Mitglied neu',(s)=>neueTafel(s,id)),tile(N('aufloesen'),N('stopp'),'Verein loeschen',(s)=>loeschTafel(s,id)));
    if(part) items.push(tile(N('verlassen'),N('weg'),'Verein verlassen',(s)=>verlassen(s,id,actor(s))&&oeffnen(s)));
    items.push(back(oeffnen));
    const people=v.mitglieder.map((i)=>person(S,i)).filter(Boolean).map((c)=>portraitTile(S,c,v.gruender===c.id?'LEITUNG':(live(S,c)?'DA':'UNTERWEGS'),(s)=>mitgliedTafel(s,id,c.id),true));
    people.push(back(oeffnen));
    return show(S,'detail',[tab(v.typ,items),tab('person',people)]);
  }
  function ortTafel(S,id) {
    const v=club(S,id), a=actor(S); if(!owner(S,v,a)) return false;
    const items=orte(S,v.typ).map((o)=>tile(N('ort')+':'+o,PS.Loc.get(o).icon||N('ort'),o.split(':').pop(),(s)=>ortWaehlen(s,id,actor(s),o)&&detail(s,id),false,(A,x,y,w,h)=>{if(v.ort===o)A.uiIcon('check',x+w-11,y+3);}));
    return show(S,'orte',[tab('ort',items.concat(back((s)=>detail(s,id))))]);
  }
  function terminTafel(S,id) {
    const v=club(S,id), a=actor(S); if(!owner(S,v,a)) return false;
    const items=[null,0,1,2,3,4,5,6].map((tag)=>tile(N('tag'+tag),N('kalender'),tag==null?'Frei':TAGE[tag],(s)=>termin(s,id,actor(s),tag)&&detail(s,id),false,(A,x,y,w,h)=>{if(v.tag===tag)A.uiIcon('check',x+w-11,y+3);}));
    return show(S,'termine',[tab('kalender',items.concat(back((s)=>detail(s,id))))]);
  }
  function neueTafel(S,id) {
    const a=actor(S), v=club(S,id); if(!owner(S,v,a)) return false;
    const items=kandidaten(S,id,a).map((c)=>portraitTile(S,c,'AUFNEHMEN',(s)=>aufnehmen(s,id,actor(s),c.id)&&detail(s,id)));
    return show(S,'neumitglied',[tab('person',items.concat(back((s)=>detail(s,id))))]);
  }
  function mitgliedTafel(S,id,mit) {
    const v=club(S,id), a=actor(S); if(!member(S,v,a)||!v.mitglieder.includes(mit)) return false;
    const items=[];
    if(a.id!==mit) items.push(tile(N('einladen'),N('einladen'),'Einladen',(s)=>einladen(s,id,actor(s),mit)));
    if(owner(S,v,a)&&v.gruender!==mit) items.push(tile(N('entfernen'),N('stopp'),'Entfernen',(s)=>entfernen(s,id,actor(s),mit)&&detail(s,id)));
    return show(S,'mitglied',[tab('person',items.concat(back((s)=>detail(s,id))))]);
  }
  function loeschTafel(S,id) { return show(S,'loeschen',[tab('stopp',[tile(N('ja'),N('stopp'),'Ja loeschen',(s)=>aufloesen(s,id,actor(s))&&oeffnen(s)),back((s)=>detail(s,id))])]); }
  PS.Packs.register({ id:ID, version:1, coreApi:2, title:'Vereine & gemeinsame Treffen', canDisable:true, requires:['grundhaus'],
    optional:['familien-editor','beziehungen','landschaft','grundstueck','bauernhof','pferdehaltung','garten','landwirtschaft','sport','musik','basteln','wald','kochen','haustiere','zoo','freizeitorte','buehne'],
    icons, save:{sanitize}, tickSlow,
    on:{ spielweiseChanged:onMode, objectUseEnd:objektEnde,
      'pferdehaltung:geritten'(e){aktivitet(e,'reiten');aktivitet(e,'tiere');},
      'garten:gesaet'(e){aktivitet(e,'garten');}, 'garten:gegossen'(e){aktivitet(e,'garten');}, 'garten:geerntet'(e){aktivitet(e,'garten');},
      'landwirtschaft:gegossen'(e){aktivitet(e,'garten');}, 'landwirtschaft:geerntet'(e){aktivitet(e,'garten');},
      'sport:salto'(e){aktivitet(e,'sport');}, 'sport:gipfel'(e){aktivitet(e,'sport');},
      'buehne:vorstellung'(e){if(e.art==='ende')aktivitet(e,'kunst');},
      'basteln:bildFertig'(e){aktivitet(e,'kunst');}, 'basteln:geknetet'(e){aktivitet(e,'kunst');},
      'wald:gefunden'(e){aktivitet(e,'wandern');},
      'landschaft:aktivitaet'(e){if(e.art==='wandern')aktivitet(e,'wandern'); else if(e.art==='baden')aktivitet(e,'sport'); else if(e.art==='obst')aktivitet(e,'garten');},
      'kochen:gekocht'(e){aktivitet(e,'kochen');}, petPetted(e){aktivitet(e,'tiere');},
    },
    ui:{parentMenu:[{id:N('oeffnen'),label:'Vereine und Treffen öffnen (Lebensgeschichte)',order:85,run(S){if(!advanced(S))return 'Vereine gibt es in Meine Lebensgeschichte.';PS.Eltern.close();return oeffnen(S)?'':'Kein Verein verfügbar.';}}]},
    api:{arten:()=>Object.keys(TYPEN).map((t)=>({id:t,titel:TYPEN[t].titel,namen:TYPEN[t].namen.slice()})), liste, gruenden, kandidaten, aufnehmen, entfernen, verlassen, aufloesen, orte, ortWaehlen, termin, faellig, bereit, treffenStarten, treffenAbbrechen, aktiv, einladen, familienbuchReiter, oeffnen, detail},
  });
})(globalThis.PS = globalThis.PS || {});
