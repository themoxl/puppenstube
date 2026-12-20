// Wohnraum: gleicher Haushalt, vorhandene Ausbauräume, echte Objekt-Ablage.
// Die Spielzeugkiste bleibt separat; im Lager gilt ein Eintrag pro Objekt-ID.
(function (PS) {
  'use strict';
  const ID = 'wohnraum', PANEL = ID + ':tafel', WAHL = ID + ':bettwahl';
  const ORTE = ['ausbau:anbau', 'ausbau:kinderzimmer'];
  const ARTEN = ['wintergarten', 'schlafzimmer', 'kinderzimmer', 'spielzimmer', 'atelier'];
  const PFEILE = [
    { rows: ['..bbb..', '..bbb..', 'bbbbbbb', '.bbbbb.', '..bbb..', 'wwwwwww', 'wwwwwww'], pal: { b: '#9a5738', w: '#ce9b58' } },
    { rows: ['..ggg..', '.ggggg.', 'ggggggg', '..ggg..', '..ggg..', 'wwwwwww', 'wwwwwww'], pal: { g: '#387c62', w: '#ce9b58' } },
  ];
  const MAX = 48, BYTES = 18000; // Reserve für Bettzuweisungen und Raumpläne; keine automatische Entsorgung
  const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const name = (x) => typeof x === 'string' && x.length > 0 && !['__proto__', 'constructor', 'prototype'].includes(x);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const size = (x) => { try { return JSON.stringify(x).length; } catch (_) { return Infinity; } };
  const typ = (o) => o && PS.R.types[o.type];
  const home = (S, o) => !!o && PS.Haushalt.istEigen(S, PS.Life.locOf(o));
  const frei = (S) => !!PS.UI && !PS.UI.schloss(undefined, S);
  const leben = (S) => PS.Haushalt.erweitert(S);
  const ausbau = () => PS.Packs.api('ausbau');
  const bewohner = (S) => PS.Haushalt.eigeneBewohner(S);
  function person(S, id) {
    const c = PS.Haushalt.person(S, id);
    return c && PS.Haushalt.istEigen(S, PS.Life.homeOf(c)) ? c : null;
  }
  const selberHaushalt = (c, o) => PS.Loc.groupOf(PS.Life.homeOf(c)) === PS.Loc.groupOf(o.loc);
  const istBett = (o) => !!(typ(o) && typ(o).use && PS.World.hasTag(o, 'bett'));
  const bettenzahl = (o) => (typ(o).use.slots || [0]).length;

  function sanitize(d) {
    d = obj(d) ? d : {};
    const r = { lager: [], betten: {}, raeume: {} };
    // Ein deaktiviertes Möbel-Pack macht gelagerte IDs NICHT ungültig. Typ wird erst beim Aufstellen geprüft.
    const seen = new Set();
    for (const e of Array.isArray(d.lager) ? d.lager : []) {
      if (!obj(e) || !name(e.id) || !name(e.type) || !name(e.loc) || !Number.isInteger(e.level) || !Number.isFinite(e.x) || seen.has(e.id)) continue;
      seen.add(e.id); r.lager.push(clone(e));
    }
    if (obj(d.betten)) for (const k of Object.keys(d.betten).slice(0, PS.LIMITS.chars + PS.LIMITS.away)) {
      if (name(k) && name(d.betten[k])) r.betten[k] = d.betten[k];
    }
    if (obj(d.raeume)) for (const n of [1, 2]) if (ARTEN.includes(d.raeume[n])) r.raeume[n] = d.raeume[n];
    return r;
  }
  function daten(S) {
    if (!S.ext) S.ext = {};
    return S.ext[ID] || (S.ext[ID] = sanitize());
  }
  const eingelagert = (S, id) => !!(S.ext && S.ext[ID] && Array.isArray(S.ext[ID].lager) && S.ext[ID].lager.some((x) => x.id === id));
  const lager = (S) => clone(daten(S).lager);
  const erreichbar = (S, loc) => ORTE.indexOf(loc) < 0 || ausbau().gebaut(S, ORTE.indexOf(loc) + 1);

  function darfLagern(S, o, drop) {
    const t = typ(o);
    return !!(frei(S) && o && S.objects.includes(o) && home(S, o) && erreichbar(S, o.loc) && t && !PS.Packs.blocked(PS.Packs.owner('types', o.type)) && t.movable === true && !t.portal &&
      !PS.World.hasTag(o, 'spielkiste') && !PS.World.hasTag(o, 'reisegepaeck') && !PS.World.hasTag(o, 'baustelle') && !PS.Kiste._inUse(S, o) &&
      !(S.orphans && S.orphans.masked && S.orphans.masked['o:' + o.id]) && (!o.held || drop === true) && !eingelagert(S, o.id));
  }
  function lagern(S, o, opts) {
    if (!darfLagern(S, o, opts && opts.drop)) return false;
    const d = daten(S);
    if (d.lager.length >= MAX) return false;
    // Nur serialisierbare Objektdaten, keine Trage-/Fall-Zustände, aber auch keine Inventar-Zusammenfassung.
    const pos = o.held && o.home ? o.home : o;
    let e;
    try { e = clone({ id: o.id, type: o.type, loc: o.loc, level: pos.level, x: pos.x, state: o.state || {}, ext: o.ext || {}, base: o.base, room: o.room }); }
    catch (_) { return false; }
    d.lager.push(e);
    if (size(d) > BYTES || !PS.World.removeObject(S, o.id, ID + ':rein')) { d.lager.pop(); return false; }
    return true;
  }
  // Aufstellen nur an einer wirklich freien Stelle. Nie eine Kiste automatisch leeren, nie Möbel ersetzen.
  function stellplatz(S, e, at) {
    const t = typ(e), L = PS.Loc.get(at.loc);
    if (!t || !L || !home(S, at) || !erreichbar(S, at.loc) || !L.levels[at.level] ||
        S.objects.filter((o) => o.loc === L.id).length >= PS.LIMITS.objectsPerLoc) return null;
    // Das Haupthaus hat gleichzeitig Innenräume und Garten (L.outdoor === true).
    // Entscheidend ist deshalb der konkreten Aufstellpunkt, nicht das Flag des ganzen Orts.
    if (!L.isOutdoor && ((t.place === 'innen' && L.outdoor) || (t.place === 'aussen' && !L.outdoor))) return null;
    const lv = at.level, xs = [], lo = 0, hi = L.width - t.w;
    const grund = PS.Packs.api('grundstueck');
    for (let x = lo; x <= hi; x++) xs.push(x);
    const center = at.x + (at.w || 0) / 2;
    xs.sort((a, b) => Math.abs(a + t.w / 2 - center) - Math.abs(b + t.w / 2 - center) || a - b);
    for (const x of xs) {
      if (L.placeX && !t.wall && !t.ceiling && L.placeX(lv, x, t.w) !== x) continue;
      if (grund && grund.platzErlaubt && at.loc === 'grundstueck:landhaus') {
        if (!PS.Packs.call('grundstueck', grund.platzErlaubt, S, at.loc, lv, x, t.w, t.place)) continue;
      } else if (L.isOutdoor && t.place && t.place !== 'beides') {
        const out = L.isOutdoor(x + t.w / 2, L.floorY(lv) - 2);
        if (out !== (t.place === 'aussen')) continue;
      }
      if (PS.World.isFree(L.id, lv, x, t.w, S, null, t)) return { loc: L.id, level: lv, x };
    }
    return null;
  }
  function holen(S, id, at) {
    if (!frei(S)) return false;
    const d = daten(S), i = d.lager.findIndex((e) => e.id === id), e = d.lager[i];
    if (!e || !typ(e) || PS.Packs.blocked(PS.Packs.owner('types', e.type)) || S.objects.some((o) => o.id === id) ||
        (S.orphans && (S.orphans.objects || []).some((o) => o.id === id))) return false;
    const spot = stellplatz(S, e, at && name(at.loc) ? at : { loc: e.loc, level: e.level, x: e.x + typ(e).w / 2 });
    if (!spot) return false;
    // Die ID ist während addObject vorübergehend NICHT reserviert; bei Fehler bleibt das Original im Lager.
    d.lager.splice(i, 1);
    const o = PS.World.addObject(S, Object.assign({ type: e.type, id: e.id, state: e.state, reason: ID + ':raus' }, spot));
    if (!o || o.id !== id) {
      if (o) PS.World.removeObject(S, o.id, ID + ':rollback');
      d.lager.splice(i, 0, e); return false;
    }
    o.ext = clone(e.ext || {});
    Object.assign(o.state, clone(e.state || {}));
    if (e.base) o.base = e.base;
    // Raumbezogene Lampen passen ihren Schalter bei einem neuen Aufstellort an das Zielzimmer an.
    if (e.room) {
      const L = PS.Loc.get(o.loc), r = L.roomAt && L.roomAt(o.level, o.x + typ(o).w / 2);
      if (r && r.id) o.room = r.id;
      else if (o.loc === e.loc && o.level === e.level) o.room = e.room;
    }
    return o;
  }

  function erlaubt(c, o) {
    if (!c || !istBett(o)) return false;
    const u = typ(o).use;
    return PS.Sim.needApplies(c, 'energy') && (!u.stages || u.stages.includes(c.stage));
  }
  function zugewiesen(S, c) { return daten(S).betten[c.id] || null; }
  function bett(S, c) {
    if (!leben(S) || !c || !zugewiesen(S, c) || !person(S, c)) return null;
    const o = S.objects.find((x) => x.id === zugewiesen(S, c));
    return o && home(S, o) && selberHaushalt(c, o) && erreichbar(S, o.loc) && erlaubt(c, o) && !o.held &&
      (!o.occ || o.occ.filter(Boolean).length < bettenzahl(o) || o.occ.includes(c.id)) ? o : null;
  }
  function reserviert(S, c, o) {
    if (!leben(S) || !istBett(o) || zugewiesen(S, c) === o.id) return false;
    const bs = daten(S).betten, occupants = o.occ || [];
    const freie = bettenzahl(o) - occupants.filter(Boolean).length;
    if (!Object.values(bs).includes(o.id)) return false;
    const reserv = PS.Haushalt.bewohner(S, o.loc).filter((p) => p.id !== c.id && erlaubt(p, o) && bs[p.id] === o.id && !occupants.includes(p.id));
    return reserv.length > 0 && freie <= reserv.length;
  }
  function zuweisen(S, c, id) {
    c = person(S, c);
    if (!leben(S) || !c) return false;
    const d = daten(S), old = d.betten[c.id];
    if (id === null) { if (!old) return false; delete d.betten[c.id]; return true; }
    const o = S.objects.find((x) => x.id === id);
    if (!o || !home(S, o) || !selberHaushalt(c, o) || !erreichbar(S, o.loc) || !erlaubt(c, o) || id === old) return false;
    if (bewohner(S).filter((p) => p.id !== c.id && erlaubt(p, o) && d.betten[p.id] === id).length >= bettenzahl(o)) return false;
    d.betten[c.id] = id;
    if (size(d) > PS.LIMITS.extBytes) { if (old) d.betten[c.id] = old; else delete d.betten[c.id]; return false; }
    PS.emit('lebensabschnitt', { S, c, art: 'zimmer', other: o.loc });
    return true;
  }

  function raumart(S, n) { return daten(S).raeume[n] || (n === 1 ? 'wintergarten' : 'kinderzimmer'); }
  function planen(S, n, art, o) {
    const a = ausbau();
    if (!leben(S) || ![1, 2].includes(n) || !ARTEN.includes(art) || a.gebaut(S, n) || a._intern.imBau(S, n)) return false;
    const d = daten(S), prev = d.raeume[n];
    d.raeume[n] = art;
    // Bei Plan vom Lager aus das tatsächliche Baustellenschild im Zielort auswählen (Animation dort).
    const schild = o || S.objects.find((x) => x.loc === ORTE[n - 1] && x.type === 'ausbau:baustelle');
    const r = a.bauen(S, n, schild);
    if (!r && !prev) delete d.raeume[n]; else if (!r) d.raeume[n] = prev;
    return r;
  }
  function grundausstattung(S, n, std) {
    const a = daten(S).raeume[n];
    if (!a) return std;
    const id = (i) => ID + ':zimmer' + n + '-' + i;
    // Je Zimmer mindestens vier echte Schlafplätze bei Schlafzimmer/Kinderzimmer; derselbe Ortsplan bleibt nutzbar.
    const layouts = {
      wintergarten: [['ausbau:haengesessel', 204], ['ausbau:sitzsack', 92], ['ausbau:sitzsack', 110]],
      schlafzimmer: [['bed_double', 52], ['bed_double', 126], ['bed_double', 196]],
      kinderzimmer: [['ausbau:etagenbett', 52], ['ausbau:etagenbett', 120], ['ausbau:etagenbett', 193]],
      spielzimmer: [['minihouse', 52], ['rockinghorse', 112], ['ausbau:sitzsack', 176], ['ausbau:sitzsack', 202]],
      atelier: [['easel', 52], ['ausbau:werkbank', 114], ['ausbau:sitzsack', 199]],
    };
    return layouts[a].map((e, i) => ({ id: id(i), type: e[0], x: e[1] }));
  }

  // Bildtafel: Symbole und Möbelabbildungen; Personenwahl öffnet Bettwahl. Keine eigenen HUD-Knöpfe.
  const bild = (A, e, x, y, w, h) => { if (typ(e)) PS.Kiste._thumb(A, e, x, y, w, h); else A.uiIcon('kiste', x + w / 2 - 4, y + h / 2 - 4); };
  function pfeil(A, x, y, rein) {
    const c = rein ? '#a26538' : '#459278';
    A.R(x + 2, y + 6, 12, 3, c); A.R(x + (rein ? 9 : 2), y + 3, 5, 9, c);
    A.R(x + (rein ? 13 : 1), y + 5, 2, 5, c);
  }
  function personBild(A, c, x, y, w, h) {
    const m = PS.Sim.metricsOf(c), g = A.g();
    g.save(); g.translate(x + Math.round(w / 2 - m.hw), y + 4); g.scale(2, 2);
    A.drawHead(c, 0, 0, m.hw, m.hh, A.faceFor(c, c.mode), c.look); g.restore();
  }
  function roomTile(S, n, o) {
    const icons = ['ausbau:haengesessel', 'bed_double', 'ausbau:etagenbett', 'minihouse', 'easel'];
    return ARTEN.map((art, i) => ({ id: ID + ':zimmer:' + n + ':' + art,
      draw(A, x, y, w, h) { bild(A, { type: icons[i], state: {} }, x, y, w, h); A.uiIcon('house', x + 3, y + 3); },
      tap(S2) { return !!planen(S2, n, art, o); },
    }));
  }
  function bauPanel(S, o, n) {
    if (!leben(S) || !PS.UI || !PS.UI.panel) return false;
    n = n || (o && ORTE.includes(o.loc) ? ORTE.indexOf(o.loc) + 1 : ausbau().naechsteStufe(S));
    if (!n || ausbau().gebaut(S, n) || ausbau()._intern.imBau(S, n)) return false;
    return PS.UI.panel.open({ id: ID + ':bauplan', rows: 1, tabs: [{ icon: 'house', items: roomTile(S, n, o) }] });
  }
  function bettPanel(S, c) {
    const assigned = zugewiesen(S, c);
    const beds = S.objects.filter((o) => home(S, o) && selberHaushalt(c, o) && erreichbar(S, o.loc) && erlaubt(c, o));
    const items = beds.map((o) => ({
      id: o.id,
      draw(A, x, y, w, h) {
        bild(A, o, x, y, w, h);
        const L = PS.Loc.get(o.loc);
        A.uiIcon(L.id === PS.Loc.home ? 'house' : L.icon, x + 3, y + 3);
        const peers = beds.filter((b) => b.type === o.type && b.loc === o.loc && b.level === o.level).sort((a, b) => a.x - b.x);
        if (peers.length > 1) for (let i = 0; i <= peers.indexOf(o); i++) A.R(x + 13 + 4 * i, y + 4, 3, 3, '#457c65');
        if (assigned === o.id) A.uiIcon('check', x + w - 13, y + 3);
      },
      dim: () => assigned !== o.id && bewohner(S).filter((p) => p.id !== c.id && erlaubt(p, o) && zugewiesen(S, p) === o.id).length >= bettenzahl(o),
      tap: (S2) => zuweisen(S2, c, o.id),
    }));
    if (assigned) items.push({ id: ID + ':bett-frei', draw(A, x, y, w, h) { A.uiIcon('back', x + w / 2 - 4, y + h / 2 - 4); }, tap: (S2) => zuweisen(S2, c, null) });
    return PS.UI.panel.open({ id: WAHL, rows: 2, tabs: [{ icon: 'moon', items }] });
  }
  function reiter(S, box) {
    const tabs = [];
    if (frei(S)) {
      const loc = box && box.loc || (PS.UI && PS.UI.center ? PS.UI.center().loc : PS.Loc.home);
      const objects = S.objects.filter((o) => o.loc === loc && darfLagern(S, o, false));
      tabs.push({ icon: PFEILE[0], items: objects.map((o) => ({ id: ID + ':rein:' + o.id,
        draw(A, x, y, w, h) { bild(A, o, x, y, w, h); pfeil(A, x + 2, y + 2, true); }, tap: (S2) => lagern(S2, o) })) });
      tabs.push({ icon: PFEILE[1], items: daten(S).lager.map((e) => ({ id: ID + ':raus:' + e.id,
        draw(A, x, y, w, h) { bild(A, e, x, y, w, h); pfeil(A, x + 2, y + 2, false); },
        tap(S2, at) { return !!holen(S2, e.id, at); } })) });
    }
    if (leben(S)) {
      tabs.push({ icon: 'moon', items: bewohner(S).filter((c) => S.chars.includes(c) && PS.Sim.needApplies(c, 'energy')).map((c) => ({
        id: ID + ':person:' + c.id, draw(A, x, y, w, h) { personBild(A, c, x, y, w, h); const b = bett(S, c); if (b) A.uiIcon('check', x + w - 12, y + 3); },
        tap: (S2) => bettPanel(S2, c),
      })) });
      const items = [];
      for (const n of [1, 2]) if (!ausbau().gebaut(S, n) && !ausbau()._intern.imBau(S, n)) items.push({
        id: ID + ':bau:' + n, draw(A, x, y, w, h) { bild(A, { type: 'ausbau:baustelle', state: {} }, x, y, w, h); for (let i = 0; i < n; i++) A.R(x + 4 + 5 * i, y + 4, 3, 3, '#d9785b'); },
        tap: (S2) => bauPanel(S2, null, n),
      });
      if (items.length) tabs.push({ icon: 'house', items });
    }
    return tabs;
  }
  function zeigen(S) {
    const tabs = reiter(S);
    return !!(tabs.length && PS.UI.panel.open({ id: PANEL, rows: 2, tabs }));
  }

  PS.Packs.register({
    id: ID, title: 'Wohnraum & Möbellager', version: 1, coreApi: 2, canDisable: true,
    requires: ['ausbau'],
    api: { lagern, holen, lager, eingelagert, darfLagern, bett, reserviert, zuweisen, raumart, planen, grundausstattung, bauPanel, reiter, zeigen },
    actions: {
      [ID + ':zumBett']: {
        band: 'routine', cooldown: 12,
        plan(S, c, ctx) {
          if (!leben(S) || !PS.Sim.metricsOf(c).walk || !PS.Sim.needApplies(c, 'energy') || c.needs.energy >= (ctx.dl < 0.35 ? 95 : 30)) return null;
          const o = bett(S, c);
          if (!o || o.loc === c.loc || !home(S, c)) return null;
          return { score: 125, target: o.id, band: c.needs.energy < 20 ? 'notfall' : 'routine' };
        },
        run(S, c, p) { const o = PS.Sim.findObj(S, p.target); return !!o && PS.Sim.walkTo(S, c, o, { action: ID + ':zumBett', obj: o.id }); },
        arrive(S, c, goal) { const o = PS.Sim.findObj(S, goal.obj); if (o && bett(S, c) === o) PS.Sim.Cmd.use(S, c, o); },
      },
    },
    on: {
      lebensabschnitt(e) {
        if (e.art === 'umzug' && e.c && !bett(e.S, e.c)) delete daten(e.S).betten[e.c.id];
      },
      'ausbau:gebaut'(e) {
        if (!leben(e.S)) return;
        const c = person(e.S, e.S.selectedId) || bewohner(e.S)[0];
        if (c) PS.emit('lebensabschnitt', { S: e.S, c, art: 'hausausbau', other: e.loc });
      },
    },
    save: { sanitize },
    ui: { parentMenu: [{ id: ID + ':wohnraum', label: 'Wohnraum planen / Möbel lagern (Schloss öffnen)', order: 61, run(S) { return zeigen(S) ? 'Wohnraum geöffnet.' : 'Möbel-Schloss öffnen oder Lebensgeschichte wählen.'; } }] },
  });
})(globalThis.PS = globalThis.PS || {});
