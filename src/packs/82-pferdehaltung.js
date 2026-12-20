// Eigene Pferde: ein Tier je Stall/Koppel, echte Bauernhof-Handlungen und Ausritte mit dem Welt-Reisesystem.
// Der Ponyhof bleibt unverändert. Besitz, Pflege und Erinnerungen sind freiwillig; Tiere brauchen keine Pflichtversorgung.
(function (PS) {
  'use strict';
  const ID = 'pferdehaltung', N = (s) => ID + ':' + s, C = PS.C, A = PS.Art;
  const HOME = 'zuhause', LAND = 'grundstueck:landhaus', FARM = 'bauernhof', STALL = N('stall');
  const PONY = N('pony'), HORSE = N('pferd'), PANEL = N('stallbuch'), POSE = N('sattel');
  const LOCS = [HOME, LAND], MAX = 2, NAMEN = ['Flocke', 'Stern', 'Luna', 'Keks', 'Wolke', 'Momo', 'Nuss', 'Sonne'];
  const AKTE = ['putzen', 'fuettern', 'flechten', 'reiten', 'unterricht', 'ausritt', 'wettbewerb'];
  const RIDES = AKTE.slice(3), STAGES = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const farmDef = PS.Packs.def('bauernhof'), base = farmDef && farmDef.types['bauernhof:pony'];
  // Bei einer weggelassenen Abhängigkeit ist auch dieses Pack inaktiv (Registry prüft requires).
  const basePose = base && farmDef.poses[base.use.pose];
  const lebt = (S) => !!S && PS.Haushalt.erweitert(S), obj = (S, id) => PS.Sim.findObj(S, id);
  const safeInt = (n, max = 9999) => Math.max(0, Math.min(max, Math.floor(Number(n) || 0)));
  const variant = (v) => safeInt(v, 4), idOK = (id) => typeof id === 'string' && /^pferdehaltung:(pony|pferd|stall)~[1-9][0-9]{0,2}$/.test(id);
  const typOK = (t) => t === PONY || t === HORSE, at = (o) => PS.Loc.locId(o);
  function nameOf(n, i) { return typeof n === 'string' && n.trim() && n.length <= 18 && /^[\p{L}\p{N} -]+$/u.test(n) ? n.trim() : NAMEN[i % NAMEN.length]; }
  function sanitize(raw) {
    const d = { staelle: [], tiere: [], futter: 0 };
    if (!raw || typeof raw !== 'object') return d;
    d.futter = safeInt(raw.futter, 36);
    for (const r of Array.isArray(raw.staelle) ? raw.staelle.slice(0, MAX) : []) {
      if (!r || !idOK(r.id) || !r.id.startsWith(STALL + '~') || !LOCS.includes(r.loc) || d.staelle.some((s) => s.id === r.id || s.loc === r.loc)) continue;
      d.staelle.push({ id: r.id, loc: r.loc, x: safeInt(r.x, 10000), level: safeInt(r.level, 5) });
    }
    for (const r of Array.isArray(raw.tiere) ? raw.tiere.slice(0, MAX) : []) {
      if (!r || !idOK(r.id) || !typOK(r.type) || !r.id.startsWith(r.type + '~') || !d.staelle.some((s) => s.id === r.stall) || d.tiere.some((p) => p.id === r.id || p.stall === r.stall)) continue;
      const p = { id: r.id, stall: r.stall, type: r.type, name: nameOf(r.name, d.tiere.length), farbe: variant(r.farbe), pflege: safeInt(r.pflege), futter: safeInt(r.futter), ritte: safeInt(r.ritte), unterricht: safeInt(r.unterricht), ausritte: safeInt(r.ausritte), schleifen: safeInt(r.schleifen) };
      d.tiere.push(p);
    }
    return d;
  }
  function data(S) { return S.ext[ID] || (S.ext[ID] = sanitize(null)); }
  function record(S, id) { return (S.ext[ID] && S.ext[ID].tiere || []).find((p) => p.id === id) || null; }
  function stallRecord(S, id) { return (S.ext[ID] && S.ext[ID].staelle || []).find((p) => p.id === id) || null; }
  function own(S, loc) {
    const plot = PS.Packs.api('grundstueck');
    return LOCS.includes(loc) && (plot && plot.istEigen ? plot.istEigen(S, loc) : loc === HOME) && !!PS.Loc.get(loc);
  }
  function outdoor(S, loc, level, x, w) {
    const L = PS.Loc.get(loc);
    if (!L || !L.levels[level] || L.placeX(level, x, w) !== x) return false;
    return L.isOutdoor(x + 1, L.floorY(level) - 2) && L.isOutdoor(x + w - 1, L.floorY(level) - 2);
  }
  function free(S, loc, level, x, type, except) {
    const t = PS.R.types[type];
    return !!t && outdoor(S, loc, level, x, t.w) && PS.World.isFree(loc, level, x, t.w, S, except || null, type === STALL ? { w: t.w, h: t.h, use: true } : type);
  }
  function patches(S, loc) {
    const plot = PS.Packs.api('grundstueck'), L = PS.Loc.get(loc);
    if (!L) return [];
    if (loc !== FARM && plot && plot.gartenFlaechen) return plot.gartenFlaechen(S, loc).filter((f) => f.loc === loc);
    return [{ loc, level: 0, x0: L.levels[0].walk[0], x1: L.levels[0].walk[1] }];
  }
  function findSpot(S, loc, type, except) {
    const t = PS.R.types[type];
    if (!t) return null;
    for (const f of patches(S, loc)) for (let x = Math.ceil(f.x0); x + t.w <= f.x1; x++) if (free(S, loc, f.level, x, type, except)) return { x, level: f.level };
    return null;
  }
  const room = (S, loc) => S.objects.filter((o) => at(o) === loc).length < PS.LIMITS.objectsPerLoc;
  function occupied(o) { return !!(o && (o.travel || o.occ && o.occ.some(Boolean))); }
  function taken(S, id) { return !!obj(S, id) || !!(S.orphans && S.orphans.objects && S.orphans.objects.some((r) => r.id === id)); }
  function newId(S, t) { for (let n = 1; n <= 999; n++) if (!taken(S, t + '~' + n) && !record(S, t + '~' + n) && !stallRecord(S, t + '~' + n)) return t + '~' + n; return null; }
  function baue(S, loc) {
    if (!lebt(S) || !own(S, loc) || data(S).staelle.length >= MAX || data(S).staelle.some((s) => s.loc === loc) || !room(S, loc) || !PS.Wallet.canPay(S, 8)) return false;
    const spot = findSpot(S, loc, STALL), id = newId(S, STALL);
    if (!spot || !id) return false;
    const o = PS.World.addObject(S, { id, type: STALL, loc, level: spot.level, x: spot.x, reason: ID });
    if (!o) return false;
    if (!PS.Wallet.pay(S, 8, { why: ID })) { PS.World.removeObject(S, o.id, 'rollback'); return false; }
    data(S).staelle.push({ id: o.id, loc, x: o.x, level: o.level });
    return true;
  }
  function tierSpot(S, stall, type, except) {
    const o = stall && obj(S, stall.id), t = PS.R.types[type];
    if (!o || o.type !== STALL || !t || !own(S, stall.loc)) return null;
    const x = o.x + Math.floor((PS.R.types[STALL].w - t.w) / 2);
    return free(except ? Object.assign({}, S, { objects: S.objects.filter((a) => a.id !== except) }) : S, stall.loc, o.level, x, type, o.id) ? { x, level: o.level } : null;
  }
  function aufnehmen(S, stallId, type, name, farbe) {
    if (!lebt(S) || !typOK(type) || data(S).tiere.length >= MAX || data(S).tiere.some((p) => p.stall === stallId)) return false;
    const stall = stallRecord(S, stallId), spot = tierSpot(S, stall, type), id = newId(S, type), price = type === HORSE ? 10 : 8;
    if (!spot || !id || !room(S, stall.loc) || !PS.Wallet.canPay(S, price)) return false;
    const p = { id, stall: stall.id, type, name: nameOf(name, data(S).tiere.length), farbe: variant(farbe), pflege: 0, futter: 0, ritte: 0, unterricht: 0, ausritte: 0, schleifen: 0 };
    const o = PS.World.addObject(S, { id, type, loc: stall.loc, level: spot.level, x: spot.x, state: { hx: spot.x, variant: p.farbe }, reason: ID });
    if (!o) return false;
    if (!PS.Wallet.pay(S, price, { why: ID })) { PS.World.removeObject(S, id, 'rollback'); return false; }
    data(S).tiere.push(p); data(S).futter = Math.min(36, data(S).futter + 3);
    return true;
  }
  function benennen(S, id, n) {
    const p = record(S, id);
    if (!lebt(S) || !p || typeof n !== 'string' || nameOf(n, 0) !== n.trim()) return false;
    p.name = n.trim(); return true;
  }
  function faerben(S, id, v) {
    const p = record(S, id), o = obj(S, id);
    if (!lebt(S) || !p || !Number.isInteger(v) || v < 0 || v > 4) return false;
    p.farbe = v; if (o) o.state.variant = v; return true;
  }
  function vorrat(S) { return (S.ext[ID] && S.ext[ID].futter) || 0; }
  function nachkaufen(S) {
    if (!lebt(S) || !data(S).tiere.length || vorrat(S) > 33 || !PS.Wallet.pay(S, 2, { why: ID })) return false;
    data(S).futter += 3; return true;
  }
  const FOOD = ['bauernhof:moehre', 'garten:moehre', 'garten:riesenmoehre', 'landwirtschaft:apfel'];
  function hatFutter(S, c, loc) {
    if (FOOD.includes(c.item) || vorrat(S)) return true;
    const f = PS.Packs.api('landwirtschaft'), g = PS.Packs.api('garten'), fr = f && f.ernteVorrat && f.ernteVorrat(S, loc);
    return !!(fr && Object.keys(fr).some((k) => /moehre|apfel/.test(k) && fr[k] > 0) || g && g.vorrat && g.vorrat(S).moehre > 0);
  }
  function futterNehmen(S, c, loc) {
    if (FOOD.includes(c.item) && PS.Sim.take(S, c)) return true;
    const f = PS.Packs.api('landwirtschaft'), g = PS.Packs.api('garten');
    if (f && f.futter && f.futter(S, loc)) return true;
    if (g && g.nimmVorrat && g.nimmVorrat(S, 'moehre')) return true;
    if (vorrat(S)) { data(S).futter--; return true; }
    return false;
  }
  function reitbar(c, o) {
    const stage = PS.Life.stage(c);
    return stage !== 'baby' && stage !== 'kleinkind' && (o.type === HORSE || stage === 'kind' || stage === 'teen');
  }
  function person(S, c) { return !!c && S.chars.includes(c) && PS.Life.homeOf(c) != null && STAGES.includes(PS.Life.stage(c)) && c.mode !== 'travel' && c.mode !== 'carried'; }
  function erlaubt(S, c, o, art) {
    return lebt(S) && person(S, c) && !!o && !!record(S, o.id) && at(c) === at(o) && !occupied(o) && AKTE.includes(art) && (!RIDES.includes(art) || reitbar(c, o)) && (art !== 'fuettern' || hatFutter(S, c, at(o))) && (art !== 'wettbewerb' || record(S, o.id).unterricht >= 2);
  }
  function aktion(S, c, id, art) {
    const o = obj(S, id);
    if (!erlaubt(S, c, o, art)) return false;
    if (!PS.Sim.Cmd.use(S, c, o)) return false;
    c._pferdeauftrag = { id, art }; return true;
  }
  function zaehlen(S, c, o, art) {
    const p = record(S, o.id);
    if (!lebt(S) || !p) return;
    const inc = (k) => { p[k] = safeInt(p[k] + 1); };
    if (art === 'fuettern') inc('futter');
    else if (art === 'putzen' || art === 'flechten') inc('pflege');
    else if (RIDES.includes(art)) {
      inc('ritte');
      if (art === 'unterricht') inc('unterricht');
      if (art === 'ausritt') inc('ausritte');
      if (art === 'wettbewerb') { inc('schleifen'); PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID }); }
      PS.emit(N('geritten'), { S, c, o, art, loc: at(o) });
    }
  }
  function start(S, c, o) {
    const s = o.state, plan = c._pferdeauftrag; delete c._pferdeauftrag;
    let art = plan && plan.id === o.id && lebt(S) ? plan.art : 'putzen';
    if (FOOD.includes(c.item) && (!plan || !lebt(S))) art = 'fuettern';
    if (RIDES.includes(art) && !reitbar(c, o)) art = 'putzen';
    if (art === 'fuettern' && !hatFutter(S, c, at(o))) art = 'putzen';
    if (art === 'wettbewerb' && (!record(S, o.id) || record(S, o.id).unterricht < 2)) art = 'reiten';
    const a = Math.min(AKTE.indexOf(art), 3);
    s.akt = a; s.gr = 0; s.mx = -1; c._bh = a; c._pferdeart = art;
    if (a === 3) { s.reiter = 1; s.rx = o.x; s.rt = 0; }
  }
  function ende(S, c, o, interrupted) {
    const art = c._pferdeart || 'putzen'; delete c._pferdeart;
    const ok = !interrupted && (art !== 'fuettern' || futterNehmen(S, c, at(o)));
    base.use.end(S, c, o, !ok);
    c._pferdefertig = ok ? { id: o.id, art } : null;
  }
  function benutzt(e) {
    const { S, c, o, t, interrupted } = e;
    if (!typOK(o.type)) return;
    const p = c._pferdefertig; delete c._pferdefertig;
    if (p && p.id === o.id && !interrupted && t >= 6) zaehlen(S, c, o, p.art);
  }
  function receive(S, o, c) {
    if (!FOOD.includes(c.item) || !PS.Sim.take(S, c)) return false;
    o.state.wiggle = 1; const r = PS.Loc.of(o).objRect(o);
    PS.Sim.puff(S, at(o), 'heart', r.x + r.w / 2, r.y + 3, 3, { vy: -14 });
    PS.Sim.sfx('eat', { at: o }); zaehlen(S, c, o, 'fuettern'); return true;
  }
  function tick(S, o, dt) {
    if (o.travel) return;
    const s = o.state, L = PS.Loc.of(o), w = PS.R.types[o.type].w;
    if (!s.reiter) { if (s.glanz > 0) s.glanz = Math.max(0, s.glanz - dt); s.gehen = 0; s.gr = !occupied(o) && Math.floor(S.time / 3 + o.x) % 4 === 1 ? 1 : 0; return; }
    s.rt += dt;
    const nx = L.placeX(o.level, s.rx + Math.round(Math.sin(s.rt * 0.9) * 6), w);
    if (outdoor(S, at(o), o.level, nx, w)) o.x = nx;
    s.dir = Math.cos(s.rt * 0.9) >= 0 ? 1 : -1; s.gehen = 1;
  }
  // Ein Ausritt zum Hof fährt über die gleiche Reise-API wie das Fahrrad/Auto. Am Ziel oder bei Rückkehr
  // wird das Tier auf der sicheren Freifläche abgestellt, statt auf einem unsichtbaren zweiten Objekt zu reiten.
  function ausritt(S, c, id) {
    const o = obj(S, id), p = record(S, id);
    if (!o || !p || !erlaubt(S, c, o, 'ausritt') || o.type !== HORSE || !['erwachsen', 'senior'].includes(PS.Life.stage(c))) return false;
    const stall = stallRecord(S, p.stall), loc = at(o), to = loc === FARM ? stall && stall.loc : FARM;
    if (!stall || !own(S, stall.loc) || !PS.Loc.get(to) || !room(S, to) || (loc !== FARM && loc !== stall.loc)) return false;
    const spot = to === FARM ? findSpot(S, to, o.type) : tierSpot(S, stall, o.type);
    if (!spot) return false;
    const ok = PS.Loc.travelGroup(S, [c.id], to, { via: id, moveVia: true, fromUser: true, dur: 4 });
    if (ok) o._pferdeziel = spot; return ok;
  }
  function verschoben({ S, o, reason }) {
    if (reason !== 'reise' || !typOK(o.type)) return;
    const p = record(S, o.id), stall = p && stallRecord(S, p.stall), loc = at(o);
    const spot = (loc === FARM ? findSpot(S, loc, o.type, o.id) : stall && tierSpot(S, stall, o.type, o.id)) || o._pferdeziel; delete o._pferdeziel;
    if (spot) { o.level = spot.level; o.x = spot.x; }
    o.state.hx = o.x; o.state.mx = -1; o.state.reiter = 0; o.state.gehen = 0;
  }
  function angekommen({ S, e, via, to }) {
    const o = via && obj(S, via);
    if (lebt(S) && o && typOK(o.type) && record(S, o.id) && at(o) === to && S.chars.includes(e)) zaehlen(S, e, o, 'ausritt');
  }
  function tickSlow(S) {
    // Veraltete Befehle nach Abbruch niemals auf ein anderes Tier übertragen.
    for (const c of S.chars) if (c._pferdeauftrag && (!c.goal || c.goal.objId !== c._pferdeauftrag.id)) delete c._pferdeauftrag;
  }
  function stallDraw(x, y, w, h) {
    const R = A.R;
    R(x, y + 9, w, h - 9, '#cba17a'); R(x + 1, y + 11, w - 2, h - 11, '#b78664');
    for (let i = 3; i < w; i += 5) R(x + i, y + 11, 1, h - 11, '#a47151');
    R(x + 7, y + 13, w - 14, h - 13, '#76543e'); R(x + 8, y + 14, w - 16, h - 14, '#927157');
    for (let i = 0; i < 10; i++) R(x + 10 - i, y + i, w - 20 + i * 2, 1, i < 2 ? '#915449' : '#c16e57');
    R(x, y + 9, w, 2, '#744c41'); R(x + 3, y + 12, 3, h - 12, '#f3d9b2'); R(x + w - 6, y + 12, 3, h - 12, '#f3d9b2');
    R(x + 2, y + h - 9, 6, 2, '#eac693'); R(x + w - 8, y + h - 9, 6, 2, '#eac693');
    R(x + 2, y + h - 5, 6, 2, '#eac693'); R(x + w - 8, y + h - 5, 6, 2, '#eac693');
    R(x + w / 2 - 4, y + 9, 8, 4, '#674638'); R(x + w / 2 - 3, y + 10, 6, 2, '#ffe4ad');
  }
  // Bestehende animierte Pony-Sprites und Overlays in zwei Größen; keine zweite Bildersammlung nötig.
  function horseDraw(x, y, w, h, s, S, o) {
    const g = A.g(); g.save(); g.translate(x, y); g.scale(w / 28, h / 24);
    const fake = o || { x: 0, state: s }, flip = !!base.spriteOpts(fake, S).flip;
    if (A.spr(base.sprite(fake, S), flip ? 28 : 0, 24, flip)) base.overlay(0, 0, 28, 24, s, S);
    else base.draw(0, 0, 28, 24, s, S, fake);
    g.restore();
  }
  function tierType(w, h) {
    const t = Object.assign({}, base, { w, h, movable: false, kiste: false, tags: ['tier', 'pony', ID], state: Object.assign({}, base.state),
      persist: [...base.persist], resetOnLoad: Object.assign({}, base.resetOnLoad), use: Object.assign({}, base.use, { pose: POSE, appeal: () => 0.15, start, end: ende }), tick, receive,
      tap(S, o, r) { if (lebt(S) && record(S, o.id)) return zeigen(S, o.id); return base.tap(S, o, r); } });
    if (w !== 28) { delete t.sprite; delete t.spriteOpts; delete t.overlay; t.draw = horseDraw; }
    return t;
  }
  const pose = basePose && Object.assign({}, basePose, { anchor(S, c, o) { if (c._bh !== 3 || !o) return null; const large = o.type === HORSE; return { x: Math.round(o.x + (large ? 14 : 13)), y: PS.Loc.of(o).floorY(o.level) - (large ? 14 : 13) }; } });
  const ICONS = { stall: ['...k...', '..kkk..', '.kkkkk.', 'kkkkkkk', '.k.k.k.', '.k.k.k.', '.k...k.'], pony: ['....k.k', '....kkk', 'kkkkkkk', '.kkkkk.', '.k...k.', '.k...k.', '.k...k.'], putzen: ['..kkk..', '.kkkkk.', '.kkkkk.', '..kkk..', '..k.k..', '..k.k..', '..k.k..'], fuettern: ['..k.k..', '...k...', '..kkkk.', '..kkk..', '..kk...', '.kk....', '.k.....'], flechten: ['kk...kk', '.kk.kk.', '..kkk..', '...k...', '..kkk..', '.kk.kk.', 'kk...kk'], reiten: ['...k.k.', '...kkk.', '.kkkkk.', 'kkkkkk.', '.k..k..', '.k..k..', '.k..k..'], unterricht: ['.kk.kk.', 'kkk.kkk', 'kkk.kkk', 'kkk.kkk', 'kkk.kkk', '.kkkkk.', '...k...'], ausritt: ['.......', '..k....', '.kk....', 'kkkkkkk', '.kk....', '..k....', '.......'], wettbewerb: ['..kkk..', '.kkkkk.', '.kkkkk.', '..kkk..', '...k...', '..k.k..', '..k.k..'] };
  const labels = { putzen: 'BÜRSTE', fuettern: 'FUTTER', flechten: 'ZOPF', reiten: 'REITEN', unterricht: 'STUNDE', ausritt: 'RUNDE', wettbewerb: 'TURNIER' };
  const GLYPH = { A:'010101111101101', B:'110101110101110', C:'011100100100011', D:'110101101101110', E:'111100110100111', F:'111100110100100', G:'011100101101011', H:'101101111101101', I:'111010010010111', J:'001001001101010', K:'101101110101101', L:'100100100100111', M:'101111111101101', N:'101111111111101', O:'010101101101010', P:'110101110100100', Q:'010101101111011', R:'110101110101101', S:'011100010001110', T:'111010010010010', U:'101101101101111', V:'101101101101010', W:'101101111111101', X:'101101010101101', Y:'101101010010010', Z:'111001010100111', '0':'111101101101111', '1':'010110010010111', '2':'110001010100111', '3':'110001010001110', '4':'101101111001001', '5':'111100110001110', '6':'011100110101010', '7':'111001010010010', '8':'010101010101010', '9':'010101011001110' };
  function wort(A, x, y, str, w) {
    const txt = str.toUpperCase().replace(/Ä/g, 'A').replace(/Ö/g, 'O').replace(/Ü/g, 'U').slice(0, Math.floor(w / 4));
    for (let i = 0; i < txt.length; i++) { const b = GLYPH[txt[i]]; if (b) for (let j = 0; j < 15; j++) if (b[j] === '1') A.R(x + i * 4 + j % 3, y + Math.floor(j / 3), 1, 1, C.ink); }
  }
  const selected = (S) => PS.Sim.findChar(S, S.selectedId) || S.chars.find((c) => person(S, c) && ['erwachsen','senior','teen'].includes(PS.Life.stage(c)));
  function focusOn(o) { const r = PS.Loc.of(o).objRect(o); PS.UI.showLocation(at(o), { target: { x: r.x + r.w / 2, y: r.y + r.h / 2 } }); }
  function tile(id, icon, label, tap, dim, badge) { return { id: N(id), draw(A, x, y, w, h) { A.icon(N(icon), x + w / 2 - 4, y + h / 2 - 8); wort(A, x + 3, y + h - 8, label, w - 6); }, tap, dim, badge }; }
  function reiter(S, focus) {
    const d = data(S), c = selected(S), items = [];
    for (const loc of LOCS) {
      if (!own(S, loc)) continue;
      const st = d.staelle.find((s) => s.loc === loc), tag = loc === HOME ? 'ZUHAUSE' : 'LANDHAUS';
      if (!st) { items.push(tile('bau-' + loc, 'stall', loc === HOME ? 'HEIMSTALL' : 'LANDSTALL', (s) => { if (!baue(s, loc)) return false; aktualisieren(s); return true; }, () => !findSpot(S, loc, STALL) || !PS.Wallet.canPay(S, 8), PS.Wallet.enabled(S) ? 8 : undefined)); continue; }
      const p = d.tiere.find((a) => a.stall === st.id);
      if (!p) {
        for (const [type, name, price] of [[PONY, 'PONY', 8], [HORSE, 'PFERD', 10]]) items.push(tile('kauf-' + st.id + type, 'pony', name + (loc === HOME ? ' H' : ' L'), (s) => { if (!aufnehmen(s, st.id, type)) return false; aktualisieren(s); return true; }, () => !tierSpot(S, st, type) || !PS.Wallet.canPay(S, price), PS.Wallet.enabled(S) ? price : undefined));
      } else {
        items.push(tile('tier-' + p.id, 'pony', p.name, (s) => { const o = obj(s, p.id); if (!o) return false; focusOn(o); aktualisieren(s, p.id); return true; }, () => !obj(S, p.id)));
      }
      items.push(tile('ort-' + st.id, 'stall', tag, (s) => { const o = obj(s, st.id); if (!o) return false; focusOn(o); return true; }));
    }
    if (d.tiere.length) items.push(tile('futtervorrat', 'fuettern', 'FUTTER ' + vorrat(S), (s) => { if (!nachkaufen(s)) return false; aktualisieren(s, focus); return true; }, () => vorrat(S) > 33 || !PS.Wallet.canPay(S, 2), PS.Wallet.enabled(S) ? 2 : undefined));
    const p = record(S, focus) || d.tiere[0], tabs = [{ icon: N('stall'), items }];
    if (p) {
      const o = obj(S, p.id);
      const handlungen = AKTE.map((art) => tile('aktion-' + art + p.id, art, labels[art], (s) => aktion(s, selected(s), p.id, art), () => !erlaubt(S, selected(S), obj(S, p.id), art)));
      handlungen.push(tile('ausritt-' + p.id, 'ausritt', o && at(o) === FARM ? 'HEIM' : 'ZUM HOF', (s) => ausritt(s, selected(s), p.id), () => !c || !o || o.type !== HORSE || !['erwachsen','senior'].includes(PS.Life.stage(c)) || !erlaubt(S, c, o, 'ausritt')));
      handlungen.push(tile('name-' + p.id, 'pony', p.name, (s) => { benennen(s, p.id, NAMEN[(NAMEN.indexOf(p.name) + 1) % NAMEN.length]); aktualisieren(s, p.id); return true; }));
      handlungen.push({ id: N('farbe-' + p.id), draw(A, x, y, w, h) { const state = Object.assign({}, base.state, { variant: p.farbe }); const fake = { x: 0, state }; A.spr(base.sprite(fake, S), x + (w - 28) / 2, y + h - 8, false); wort(A, x + 3, y + h - 7, 'FARBE', w - 6); }, tap(s) { faerben(s, p.id, (p.farbe + 1) % 5); aktualisieren(s, p.id); return true; } });
      handlungen.push(tile('fortschritt-' + p.id, 'wettbewerb', 'BAND ' + p.schleifen, () => { PS.Sim.sfx('tap'); return true; }, () => true));
      tabs.push({ icon: N('pony'), items: handlungen });
    }
    return tabs;
  }
  function panel(S, id) { return { id: PANEL, pack: ID, stay: true, rows: 2, tab: id ? 1 : 0, tabs: reiter(S, id) }; }
  function aktualisieren(S, id) { if (PS.UI.panel.isOpen(PANEL)) PS.UI.panel.update(panel(S, id)); }
  function zeigen(S, id) { return lebt(S) && PS.UI.panel.open(panel(S, id)); }
  function status(S) {
    const d = data(S);
    return d.tiere.length ? d.tiere.map((p) => p.name + ' – ' + p.pflege + ' Pflege, ' + p.futter + ' Fütterung, ' + p.ritte + ' Ritte (' + p.unterricht + ' Stunden, ' + p.ausritte + ' Ausritte), ' + p.schleifen + ' Turnierschleifen').join('; ') : 'Baue einen Stall auf deinem Grundstück. Jedes Tier behält seinen Stall; Pflege und Reiten sind freiwillig.';
  }
  PS.Packs.register({
    id: ID, title: 'Pferde & eigene Koppeln', version: 1, coreApi: 2, canDisable: true,
    requires: ['bauernhof'], optional: ['grundstueck', 'landwirtschaft', 'garten', 'vereine', 'hobbygeschichte'],
    icons: Object.fromEntries(Object.entries(ICONS).map(([k, rows]) => [N(k), { rows, pal: { k: k === 'fuettern' ? C.orange : k === 'wettbewerb' ? C.yellow : '#815436' } }])),
    types: base ? { [STALL]: { w: 40, h: 36, place: 'aussen', layer: PS.LAYER.FURN - 1, movable: false, kiste: false, tags: [ID], draw: stallDraw, tap(S, o) { return zeigen(S, (data(S).tiere.find((p) => p.stall === o.id) || {}).id); } }, [PONY]: tierType(28, 24), [HORSE]: tierType(30, 30) } : {},
    poses: pose ? { [POSE]: pose } : {}, tickSlow,
    on: { objectUseEnd: benutzt, objectMoved: verschoben, locationEnter: angekommen, spielweiseChanged(e) { if (!lebt(e.S) && PS.UI.panel.isOpen(PANEL)) PS.UI.panel.close(); } },
    save: { sanitize },
    ui: { parentMenu: [
      { id: N('besitz'), label: 'Pferde & Koppeln – Stall, Tiere und Reiten', order: 83, run(S) { PS.Eltern.close(); return zeigen(S) ? 'Stallbuch geöffnet.' : 'Eigene Pferde gehören zur Lebensgeschichte. Den Ponyhof kannst du in beiden Modi besuchen.'; } },
      { id: N('status'), label: 'Pferde – Pflege, Ausritte und Schleifen', order: 84, run: status },
    ] },
    api: { baue, aufnehmen, benennen, faerben, aktion, ausritt, vorrat, nachkaufen, zeigen, status, tiere: (S) => sanitize(S.ext[ID]).tiere, staelle: (S) => sanitize(S.ext[ID]).staelle },
  });
})(globalThis.PS = globalThis.PS || {});




