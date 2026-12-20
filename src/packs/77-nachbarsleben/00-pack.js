// Nachbarsleben und Lebensbuch. Stabile Personen statt zufälliger Einweg-Gäste.
// Die bereits registrierten Orte, Figuren, Verwandtschaft und Beziehungen bleiben die
// einzige Wahrheit. Quartierhaushalte außerhalb der spielbaren Karte sind eine kleine
// Kontaktliste, keine zweite Simulation. Keine neuen Räume, Fotos oder Pflichtziele.
(function (PS) {
  'use strict';
  const ID = 'nachbarsleben', N = (s) => ID + ':' + s;
  const BOOK = N('buch'), TREE = N('stammbaum'), MOVE = N('umzug'), MEMORY = N('erinnerung');
  const HEIM = N('heimweg');
  const MAX_MEMORIES = 64, MAX_VISITORS = 2, VISIT_TIME = 100;
  const CONTACTS = [
    { id: N('lina'), name: 'Lina', stage: 'erwachsen', haushalt: 'lindenweg', look: { skin: '#9b6244', hair: '#382422', hairStyle: 'long', outfit: 2 } },
    { id: N('noah'), name: 'Noah', stage: 'erwachsen', haushalt: 'lindenweg', look: { skin: '#f1c49f', hair: '#65472b', hairStyle: 'short', outfit: 4 } },
    { id: N('mara'), name: 'Mara', stage: 'erwachsen', haushalt: 'rosenweg', look: { skin: '#d9a178', hair: '#a15232', hairStyle: 'pigtails', outfit: 1 } },
    { id: N('sam'), name: 'Sam', stage: 'senior', haushalt: 'rosenweg', look: { skin: '#efc29d', hair: '#adadb2', hairStyle: 'short', outfit: 3 } },
  ];
  const CHAPTERS = ['haus', 'freunde', 'lernen', 'beruf', 'herz', 'familie', 'laden'];
  const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const ident = (x) => typeof x === 'string' && /^[A-Za-z0-9_:.\-]{1,80}$/.test(x) ? x : null;
  const keyOf = (x) => ident(typeof x === 'string' ? x : x && x.id);
  const detailOf = (x) => {
    if (obj(x) && ident(x.hobby)) {
      const stufe = Number.isInteger(x.stufe) && x.stufe >= 0 ? ':' + x.stufe : '';
      return ident(x.hobby + stufe) || ident(x.hobby);
    }
    return keyOf(x) || (obj(x) ? ident(x.kurs) || ident(x.job) || ident(x.betrieb) : null);
  };
  const time = (S) => Math.max(0, Math.floor(S.gameTime || 0));
  const day = (S) => Math.max(0, PS.Cal.day(S));
  const advanced = (S) => !!(PS.Haushalt && PS.Haushalt.erweitert(S));
  const person = (S, x) => PS.Haushalt.person(S, x);
  const active = (S, x) => (S.chars || []).find((c) => c.id === keyOf(x));
  const template = (x) => CONTACTS.find((c) => c.id === keyOf(x));
  const ownGuest = (c) => !!template(c) && PS.Life.homeOf(c) == null;
  const homeGroup = (c) => PS.Life.groupOf(PS.Life.homeOf(c));
  const isResident = (S, c) => !!c && PS.Haushalt.istEigen(S, homeGroup(c));
  const visitors = (S) => (S.chars || []).filter(ownGuest);
  const storedVisits = (S) => (S.away || []).filter((e) => e.rec && ownGuest(e.rec));
  const uniqKey = (m) => [m.art, m.figur, m.other, m.tag, m.ort].join('|');
  function sanitize(raw) {
    const r = obj(raw) ? raw : {}, visits = {}, memories = [], seen = new Set();
    if (obj(r.besuche)) for (const c of CONTACTS) {
      const t = r.besuche[c.id];
      if (Number.isFinite(t) && t >= 0) visits[c.id] = Math.floor(t);
    }
    if (Array.isArray(r.erinnerungen)) for (const m of r.erinnerungen.slice(-MAX_MEMORIES * 2)) {
      if (!obj(m) || !ident(m.art) || !ident(m.figur) || !Number.isInteger(m.tag) || m.tag < 0) continue;
      const item = { art: m.art, figur: m.figur, other: ident(m.other), tag: m.tag, ort: ident(m.ort) };
      const k = uniqKey(item); if (seen.has(k)) continue;
      seen.add(k); memories.push(item);
    }
    return { erinnerungen: memories.slice(-MAX_MEMORIES), kapitel: CHAPTERS.includes(r.kapitel) ? r.kapitel : null,
      besuche: visits, letzterTag: Number.isInteger(r.letzterTag) && r.letzterTag >= 0 ? r.letzterTag : -1,
      reihe: Number.isInteger(r.reihe) && r.reihe >= 0 ? r.reihe % CONTACTS.length : 0 };
  }
  function data(S) {
    if (!S.ext[ID]) S.ext[ID] = sanitize();
    return S.ext[ID];
  }
  function remember(S, c, art, other, loc, once) {
    if (!advanced(S) || !person(S, c) || !ident(art)) return false;
    const m = { art, figur: keyOf(c), other: detailOf(other), tag: day(S), ort: ident(loc || PS.Life.locOf(person(S, c))) };
    const arr = data(S).erinnerungen;
    if (arr.some((x) => uniqKey(x) === uniqKey(m) || (once && x.art === art && x.figur === m.figur && x.other === m.other))) return false;
    arr.push(m); if (arr.length > MAX_MEMORIES) arr.splice(0, arr.length - MAX_MEMORIES);
    refresh(S); return true;
  }
  function chapter(S, id) {
    if (!advanced(S) || (id != null && !CHAPTERS.includes(id))) return false;
    const d = data(S); d.kapitel = d.kapitel === id ? null : id;
    refresh(S); return true;
  }

  // Für bis zu zwei neue Gäste bleibt in der Ablage ein eigener Platz reserviert.
  // Beim Erinnern auf keinen Fall fremde Gäste durch Life.remove verdrängen lassen.
  function canAdd(S, loc, archived) {
    return !!PS.Loc.get(loc) && visitors(S).length < MAX_VISITORS &&
      S.chars.length < PS.LIMITS.chars - 2 && PS.Loc.count(S, loc, 'chars') < PS.LIMITS.charsPerLoc - 1 &&
      (S.away || []).length + visitors(S).length - (archived ? 1 : 0) < PS.LIMITS.away - 2;
  }
  const town = () => PS.Loc.get('stadt') ? 'stadt' : null;
  function meetingPlace(S, loc) {
    if (!loc || !PS.Loc.get(loc)) return false;
    const publicPlaces = ['stadt', 'freizeitorte:kino', 'spielplatz', 'freizeitorte:markt', 'jahrmarkt', 'landschaft:dorf'];
    return publicPlaces.includes(loc) || PS.Haushalt.wohnorte(S).includes(PS.Life.groupOf(loc));
  }
  function activate(S, id, loc) {
    const t = template(id);
    if (!advanced(S) || !t || !meetingPlace(S, loc)) return null;
    const c = active(S, id);
    if (c) return c; // niemals eine Figur wegteleportieren
    const a = storedVisits(S).find((e) => e.rec.id === t.id);
    if (person(S, id) && !a) return null; // bereits anderweitig wohnend, nicht als Gast zurückholen
    if (a && a.reason !== ID) return null; // z.B. Arbeit, nicht unterbrechen
    if (!canAdd(S, loc, a)) return null;
    const L = PS.Loc.get(loc), at = { loc, x: L.clampX(L.entry.level, L.entry.x + 16), reason: ID };
    const result = a ? PS.Life.recall(S, t.id, at) : PS.Life.spawn(S, { id: t.id, name: t.name, stage: t.stage, look: t.look, home: null }, at);
    if (!result) return null;
    data(S).besuche[t.id] = time(S);
    return result;
  }
  function encounter(S, loc) {
    if (!advanced(S) || !town() || loc !== town() || PS.Regie.active(S) || PS.Settings.get('kern', 'ausfluege') === false) return null;
    if (!PS.Sim.isVisible(S, loc)) return null;
    if (!PS.Haushalt.eigeneBewohner(S).some((c) => active(S, c) && PS.Life.locOf(c) === loc)) return null;
    const d = data(S);
    if (d.letzterTag === day(S) || visitors(S).some((c) => PS.Life.locOf(c) === loc)) return null;
    for (let i = 0; i < CONTACTS.length; i++) {
      const index = (d.reihe + i) % CONTACTS.length, id = CONTACTS[index].id;
      if (active(S, id)) continue;
      const c = activate(S, id, loc);
      if (c) { d.letzterTag = day(S); d.reihe = (index + 1) % CONTACTS.length; return c; }
    }
    return null;
  }
  function canRetire(S, c) {
    if (!ownGuest(c) || !active(S, c) || c.mode !== 'idle' || c.goal || c.carrier || c._leave ||
        (S.away || []).length >= PS.LIMITS.away) return false;
    if ((S.chars || []).some((p) => p.carrier && p.carrier.id === c.id) ||
        (S.pets || []).some((p) => p.carrier && p.carrier.id === c.id)) return false;
    if (advanced(S) && S.selectedId === c.id) return false;
    return true;
  }
  function finishRetire(S, c) {
    // Atomar unmittelbar vor Life.remove nochmals prüfen. Anders als bei einem
    // asynchronen Life.leave können neu belegte Ablageplätze keinen Gast verdrängen.
    if (!canRetire(S, c)) return false;
    const loc = PS.Life.locOf(c), x = c.x, y = c.y;
    if (!PS.Life.remove(S, c.id, ID)) return false;
    if (PS.Sim.isVisible(S, loc)) PS.Sim.puff(S, loc, 'sparkle', x, y - 10, 4);
    return true;
  }
  function retire(S, c) {
    if (!canRetire(S, c)) return false;
    if (PS.Sim.isVisible(S, PS.Life.locOf(c)) && advanced(S)) {
      const L = PS.Loc.get(PS.Life.locOf(c)); if (!L) return false;
      return PS.Sim.walkTo(S, c, { loc: L.id, level: L.entry.level, x: L.entry.x }, { action: HEIM });
    }
    return finishRetire(S, c);
  }
  function keepArchive(e) {
    if (!ownGuest(e.rec) || !['heimweg', 'besuch-ende'].includes(e.reason)) return;
    const a = (e.S.away || []).find((x) => x.rec === e.rec);
    if (a) a.reason = ID;
  }
  function tickSlow(S) {
    const d = S.ext[ID];
    if (d) for (const c of visitors(S)) {
      if (!advanced(S) || time(S) - (d.besuche[c.id] || 0) >= VISIT_TIME) retire(S, c);
    }
    if (advanced(S) && S._viewLoc) encounter(S, S._viewLoc);
  }
  function quartier(S) {
    const rows = ['lindenweg', 'rosenweg'].map((h) => ({ id: h, bewohner: CONTACTS.filter((t) => t.haushalt === h && (!person(S, t) || ownGuest(person(S, t))))
      .map((t) => person(S, t) || Object.assign({}, t, { home: null })) }));
    if (PS.Loc.get('nachbarn')) rows.unshift({ id: 'nachbarn', ort: 'nachbarn', bewohner: PS.Haushalt.bewohner(S, 'nachbarn') });
    return rows;
  }
  function tree(S, x) {
    const c = person(S, x); if (!c) return null;
    const all = PS.Haushalt.alle(S), parents = PS.Haushalt.eltern(S, c);
    return { figur: c,
      eltern: parents.map((p) => person(S, p)).filter(Boolean),
      kinder: all.filter((p) => p.id !== c.id && PS.Haushalt.eltern(S, p).includes(c.id)),
      geschwister: all.filter((p) => p.id !== c.id && PS.Haushalt.eltern(S, p).some((p) => parents.includes(p))),
      partner: person(S, c.fam && c.fam.partner) || null };
  }

  const ic = (rows, color) => ({ rows, pal: { k: color || '#5a4147' } });
  const I = {
    buch: ic(['kkk.kkk','k..k..k','k..k..k','kk.k.kk','k..k..k','k..k..k','kkk.kkk']),
    baum: ic(['..kkk..','.k...k.','..kkk..','...k...','kkkkkkk','k..k..k','kk.k.kk']),
    haus: ic(['...k...','..kkk..','.kkkkk.','kkkkkkk','.k...k.','.k.kkk.','.kkkkk.']),
    freunde: ic(['.kk.kk.','k..k..k','.kk.kk.','.......','.kk.kk.','k..k..k','kkkkkkk']),
    lernen: ic(['..kkk..','kkkkkkk','.kkkkk.','..kkk.k','...k..k','.kkkkk.','kkkkkkk']),
    beruf: ic(['..kkk..','..k.k..','kkkkkkk','k.....k','kkkkkkk','k.....k','kkkkkkk']),
    herz: ic(['.kk.kk.','kkkkkkk','kkkkkkk','.kkkkk.','..kkk..','...k...','.......'],'#b64f60'),
    familie: ic(['.kk.kk.','.kk.kk.','.......','kkk.kkk','k..k..k','k.kkk.k','kkkkkkk']),
    laden: ic(['kkkkkkk','k.k.k.k','kkkkkkk','.k...k.','.kkk.k.','.k...k.','.kkkkk.']),
    stapel: ic(['.kkkkk.','.k...k.','.k...k.','kkkkkkk','k.....k','k.....k','kkkkkkk']),
    eltern: ic(['.kk.kk.','.kk.kk.','k..k..k','...k...','...k...','..kkk..','...k...']),
    kinder: ic(['...k...','..kkk..','...k...','...k...','kkkkkkk','k..k..k','kk.k.kk']),
    reise: ic(['..k....','...k...','kkkkkk.','..kkkkk','kkkkkk.','...k...','..k....']),
    haken: ic(['......k','.....kk','k...kk.','kk.kk..','.kkk...','..k....','.......'],'#428654'),
    stern: ic(['...k...','..kkk..','kkkkkkk','.kkkkk.','..kkk..','.kk.kk.','.k...k.'],'#bf8a32'),
    umzug: ic(['k....k.','kk....k','kkk.kkk','kkkkkkk','kkk.kkk','kk....k','k....k.']),
    ring: ic(['..kkk..','...k...','..kkk..','.k...k.','.k...k.','.k...k.','..kkk..'],'#bd8b38'),
    baby: ic(['..kkk..','..k.k..','...k...','kkkkkkk','k..k..k','k.....k','.kkkkk.'],'#bc8265'),
    torte: ic(['.k.k.k.','.k.k.k.','kkkkkkk','k.k.k.k','kkkkkkk','k.....k','kkkkkkk'],'#b65b78'),
    hobby: ic(['.kkkkk.','kk.k.kk','k.....k','kk.k.kk','.kkkkk.','..kkkk.','.......'],'#6b8eb2'),
    lindenweg: ic(['...k...','..kkk..','.kkkkk.','kkkkkkk','.k...k.','.k.kkk.','.kkkkk.'],'#578367'),
    rosenweg: ic(['...k...','..kkk..','.kkkkk.','kkkkkkk','.k...k.','.k.kkk.','.kkkkk.'],'#bc8265'),
  };
  const icons = {}; for (const k of Object.keys(I)) icons[N(k)] = I[k];
  function picture(A, id, x, y, scale) { A.bigIcon(N(id), x, y, scale || 2); }
  function portrait(A, c, x, y) {
    if (c && c.look) {
      // Vorhandene 10px-Kopfklasse doppelt skalieren; keine fehlenden k18-Frames.
      const ctx = A.g(); ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(2, 2);
      try { A.drawHead(c, 0, 0, 10, 10, 'happy', c.look); } finally { ctx.restore(); }
    }
    else picture(A, 'familie', x + 2, y + 2);
  }
  const digits = ['111/101/101/101/111','010/110/010/010/111','111/001/111/100/111','111/001/111/001/111',
    '101/101/111/001/001','111/100/111/001/111','111/100/111/101/111','111/001/010/010/010','111/101/111/101/111','111/101/111/001/111'];
  function tagBild(A, tag, x, y) {
    const str = String(Math.min(99999, tag + 1));
    A.R(x - 2, y - 2, 4 * str.length + 3, 9, '#f3e5ce');
    for (let i = 0; i < str.length; i++) digits[Number(str[i])].split('/').forEach((row, yy) => {
      for (let xx = 0; xx < 3; xx++) if (row[xx] === '1') A.R(x + i * 4 + xx, y + yy, 1, 1, '#5a4147');
    });
  }
  function tile(id, draw, tap, stay) { return { id, draw, tap, stay: !!stay }; }
  function symbolTile(id, icon, tap, mark) {
    return tile(id, (A, x, y, w, h) => {
      picture(A, icon, x + Math.floor((w - 21) / 2), y + Math.floor((h - 21) / 2), 3);
      if (mark && mark()) picture(A, 'haken', x + w - 17, y + 2);
    }, tap, true);
  }
  function portraitTile(S, c, role, tap) {
    return tile(role + ':' + c.id, (A, x, y, w, h) => {
      portrait(A, person(S, c) || c, x + Math.floor((w - 20) / 2), y + 4);
      picture(A, role, x + Math.floor((w - 7) / 2), y + h - 10, 1);
      if (active(S, c)) picture(A, 'haken', x + w - 9, y + 2, 1);
    }, tap, true);
  }
  function showPerson(S, x) {
    const c = active(S, x);
    if (!c || !PS.UI.showLocation(PS.Life.locOf(c), { target: { x: c.x, y: c.y - PS.Sim.metricsOf(c).h / 2, person: true } })) return false;
    PS.Sim.Cmd.select(S, c); PS.UI.panel.close(); return true;
  }
  function meet(S, id) {
    if (!advanced(S)) return false;
    if (!active(S, id)) {
      const current = PS.UI.center().loc;
      const loc = meetingPlace(S, current) ? current : PS.Loc.home;
      if (!activate(S, id, loc)) return false;
    }
    return showPerson(S, id);
  }
  function openPanel(S, spec) {
    if (!advanced(S)) return false;
    PS.UI.panel.close(); return PS.UI.panel.open(spec);
  }
  function movePanel(S, id) {
    const c = person(S, id); if (!c || !PS.Haushalt.erwachsen(c) || !active(S, id)) return false;
    const dests = PS.Haushalt.wohnorte(S).filter((loc) => homeGroup(c) !== loc);
    const items = dests.map((loc) => tile(N('move') + ':' + loc, (A, x, y, w) => {
      picture(A, 'haus', x + 4, y + 4, 3);
      const member = PS.Haushalt.bewohner(S, loc)[0];
      if (member) portrait(A, member, x + w - 22, y + 2);
      else if (loc === PS.Loc.home) picture(A, 'herz', x + w - 16, y + 2);
      else picture(A, 'umzug', x + w - 16, y + 2);
    }, (S2) => { if (!PS.Haushalt.verschieben(S2, id, loc)) return false; PS.UI.panel.close(); return true; }));
    return openPanel(S, { id: MOVE, pack: ID, tabs: [{ icon: N('umzug'), items }] });
  }
  function treePanel(S, id) {
    const t = tree(S, id); if (!advanced(S) || !t) return false;
    const items = [portraitTile(S, t.figur, 'baum', (S2) => showPerson(S2, id))];
    for (const [role, people] of [['eltern', t.eltern], ['herz', t.partner ? [t.partner] : []], ['kinder', t.kinder], ['familie', t.geschwister]]) {
      for (const p of people) items.push(portraitTile(S, p, role, (S2) => treePanel(S2, p.id)));
    }
    if (PS.Haushalt.erwachsen(t.figur) && active(S, id) && PS.Haushalt.wohnorte(S).some((loc) => loc !== homeGroup(t.figur))) {
      items.push(symbolTile(N('umzug'), 'umzug', (S2) => movePanel(S2, id)));
    }
    return openPanel(S, { id: TREE, pack: ID, tabs: [{ icon: N('baum'), items }] });
  }
  function artIcon(art) {
    if (/hochzeit|verlob/.test(art)) return 'ring';
    if (art === 'geburtstag') return 'torte';
    if (/^geburt$|adop|baby/.test(art)) return 'baby';
    if (/hobby/.test(art)) return 'hobby';
    if (/liebe|date|hochzeit|partner|verlob|romantik|kuss|paar|trennung/.test(art)) return 'herz';
    if (/freund|kennenlern/.test(art)) return 'freunde';
    if (/geburt|baby|adop|wachs|eltern|familie/.test(art)) return 'familie';
    if (/schule|lernen|bildung|stud|kurs|abschluss|ausbildung/.test(art)) return 'lernen';
    if (/beruf|arbeit|karriere|befoerder/.test(art)) return 'beruf';
    if (/laden|business|geschaeft|verkauf/.test(art)) return 'laden';
    if (/umzug|einzug|haus|zimmer/.test(art)) return 'haus';
    if (/reise|besuch|ausflug|urlaub/.test(art)) return 'reise';
    return 'stern';
  }
  function go(S, loc) {
    if (!advanced(S) || !PS.Loc.get(loc)) return false;
    PS.UI.panel.close(); return PS.UI.showLocation(loc);
  }
  function memoryPanel(S, m) {
    if (!advanced(S)) return false;
    const items = [];
    for (const id of [m.figur, m.other]) {
      const c = person(S, id);
      if (c) items.push(portraitTile(S, c, artIcon(m.art), (S2) => treePanel(S2, c.id)));
    }
    if (m.ort && PS.Loc.get(m.ort)) items.push(tile(N('erinnerungsort'), (A, x, y, w, h) => {
      picture(A, 'reise', x + Math.floor((w - 21) / 2), y + 5, 3); tagBild(A, m.tag, x + 5, y + h - 10);
    }, (S2) => go(S2, m.ort)));
    return items.length ? openPanel(S, { id: MEMORY, pack: ID, tabs: [{ icon: N(artIcon(m.art)), items }] }) : false;
  }
  function chapterGuide(S, c) {
    if (!advanced(S)) return false;
    if (c === 'freunde') return openPanel(S, book(S, 0));
    if (c === 'herz') {
      const relationships = PS.Packs.api('beziehungen');
      if (relationships && typeof relationships.kontaktbuch === 'function') { PS.UI.panel.close(); return relationships.kontaktbuch(S); }
    }
    if (c === 'familie' || c === 'herz') return openPanel(S, book(S, 1));
    const locs = c === 'lernen' ? ['kita:schule', 'buecherei'] : c === 'beruf' || c === 'laden' ? ['stadt'] : [PS.Loc.home];
    return go(S, locs.find((loc) => PS.Loc.get(loc)) || PS.Loc.home);
  }
  function tabs(S) {
    if (!advanced(S)) return [];
    const d = data(S), contacts = [], family = [], memories = [], chapters = [];
    if (PS.Loc.get('nachbarn')) contacts.push(symbolTile(N('nachbarhaus'), 'haus', (S2) => {
      if (!advanced(S2)) return false; PS.UI.panel.close(); return PS.UI.showLocation('nachbarn');
    }));
    for (const h of quartier(S)) for (const c of h.bewohner) {
      contacts.push(portraitTile(S, c, h.ort ? 'haus' : h.id, (S2) => {
        if (!advanced(S2)) return false;
        return h.ort ? (active(S2, c) ? showPerson(S2, c) : (PS.UI.panel.close(), PS.UI.showLocation(h.ort))) : meet(S2, c.id);
      }));
    }
    for (const c of PS.Haushalt.eigeneBewohner(S)) family.push(portraitTile(S, c, 'baum', (S2) => treePanel(S2, c.id)));
    for (const [i, m] of d.erinnerungen.slice().reverse().entries()) {
      memories.push(tile(N('erinnerung') + ':' + i, (A, x, y, w, h) => {
        portrait(A, person(S, m.figur), x + 4, y + 4);
        picture(A, artIcon(m.art), x + w - 18, y + 5);
        const other = person(S, m.other);
        if (other) portrait(A, other, x + w - 22, y + h - 22);
        tagBild(A, m.tag, x + 5, y + h - 10);
      }, (S2) => memoryPanel(S2, m), true));
    }
    if (!memories.length) memories.push(symbolTile(N('erstesKapitel'), 'buch', (S2) => openPanel(S2, book(S2, 3))));
    for (const id of CHAPTERS) chapters.push(symbolTile(N('kapitel') + ':' + id, id, (S2) => chapter(S2, id), () => d.kapitel === id));
    if (d.kapitel) chapters.push(tile(N('kapitelweg'), (A, x, y, w) => {
      picture(A, d.kapitel, x + 5, y + 6, 3); picture(A, 'reise', x + w - 17, y + 23);
    }, (S2) => chapterGuide(S2, d.kapitel)));
    return [{ icon: N('freunde'), order: 70, items: contacts }, { icon: N('baum'), order: 71, items: family },
      { icon: N('buch'), order: 72, items: memories }, { icon: N('stapel'), order: 73, items: chapters }];
  }
  function book(S, tab) { return { id: BOOK, pack: ID, tabs: tabs(S), tab: tab || 0 }; }
  function refresh(S) {
    if (!PS.UI) return;
    if (PS.UI.panel.isOpen(BOOK) && advanced(S)) PS.UI.panel.update(book(S));
    const editor = PS.Packs.api('familien-editor');
    if (editor && editor.buchTafel) {
      const state = PS.UI.panel.state();
      if (state && state.id !== BOOK && state.id.startsWith('familien-editor:')) {
        const spec = editor.buchTafel(S);
        if (state.id === spec.id) PS.UI.panel.update(spec);
      }
    }
  }
  function onMode(e) {
    if (advanced(e.S)) { refresh(e.S); return; }
    for (const p of [BOOK, TREE, MOVE, MEMORY]) if (PS.UI.panel.isOpen(p)) PS.UI.panel.close();
    for (const c of visitors(e.S)) retire(e.S, c);
    refresh(e.S);
  }

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Nachbarsleben & Lebensbuch', canDisable: true,
    requires: ['grundhaus'], optional: ['nachbarn', 'stadt', 'familien-editor', 'wachsen', 'party'],
    icons,
    actions: { [HEIM]: {
      plan() { return null; }, run() { return false; },
      arrive(S, c) {
        if (!canRetire(S, c)) return;
        c.emote = { kind: 'wave', t: 0, dur: 1.0 };
        PS.Sim.busy(S, c, { action: HEIM, pose: 'busy', dur: 1.0 });
      },
      done(S, c, _data, interrupted) { if (!interrupted) finishRetire(S, c); },
    } },
    save: { sanitize },
    tickSlow,
    on: {
      charAway: keepArchive,
      spielweiseChanged: onMode,
      viewChanged(e) { encounter(e.S, e.loc); },
      lebensabschnitt(e) {
        if (!e.c) return;
        const ort = ['umzug', 'einzug', 'zimmer', 'hausausbau'].includes(e.art) && PS.Loc.get(detailOf(e.other)) ? detailOf(e.other) : null;
        remember(e.S, e.c, e.art, e.other, ort);
      },
      charStageChanged(e) { if (isResident(e.S, e.c)) remember(e.S, e.c, 'wachsen', e.to, null, true); },
      'wachsen:geburt'(e) { if (isResident(e.S, e.c) || (e.eltern || []).some((p) => isResident(e.S, person(e.S, p)))) remember(e.S, e.c, 'geburt', null, e.loc, true); },
      'party:geburtstag'(e) { if (isResident(e.S, e.c)) remember(e.S, e.c, 'geburtstag'); },
      relChanged(e) {
        if (!advanced(e.S) || !(e.prev < 60 && e.f >= 60)) return;
        const a = person(e.S, e.a), b = person(e.S, e.b);
        if (!a || !b) return;
        if (isResident(e.S, a)) remember(e.S, a, 'freundschaft', b, null, true);
        else if (isResident(e.S, b)) remember(e.S, b, 'freundschaft', a, null, true);
      },
      locationEnter(e) {
        if (!advanced(e.S) || !isResident(e.S, e.e) || !PS.Loc.get(e.to)) return;
        const loc = PS.Life.groupOf(e.to);
        if (loc && !PS.Haushalt.istEigen(e.S, loc) && PS.Loc.get(loc)) remember(e.S, e.e, 'ausflug', loc, loc, true);
        encounter(e.S, e.to);
      },
    },
    ui: { parentMenu: [{ id: N('oeffnen'), label: 'Lebensbuch öffnen (Lebensgeschichte)', order: 80,
      run(S) {
        if (!advanced(S)) return 'Das Lebensbuch ist in der Spielweise Lebensgeschichte verfügbar.';
        PS.Eltern.close(); openPanel(S, book(S)); return '';
      },
    }] },
    api: {
      kontakte(S) { return quartier(S); }, gast(S, id, loc) { return activate(S, id, loc); }, begegnung: encounter,
      heimweg(S, id) { const c = active(S, id); return !!c && retire(S, c); },
      erinnerungen(S) { return data(S).erinnerungen.map((m) => Object.assign({}, m)); },
      abschnitt(S) { return data(S).kapitel; }, waehleAbschnitt: chapter, stammbaum: tree,
      familienbuchReiter: tabs, oeffnen(S) { return openPanel(S, book(S)); }, tafel: book,
    },
  });
})(globalThis.PS = globalThis.PS || {});
