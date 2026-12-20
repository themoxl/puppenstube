// Puppenstube – Haushalte (PS.Haushalt, plan/11): gemeinsame Schnittstelle für Lebensgeschichte, Haushalte und
// Familienbande. Spur E.
// Alte Spiele bleiben Puppenstube. PS.Life.family bleibt die Aufsichtsgemeinschaft;
// Verwandtschaft und gemeinsamer Wohnort sind unabhängig davon.
(function (PS) {
  'use strict';
  const KIND = 'puppenstube', LEBEN = 'lebensgeschichte';
  const id = (x) => typeof x === 'string' ? x : x && x.id;
  const erwachsen = (c) => !!c && (c.stage === 'erwachsen' || c.stage === 'senior');
  const klein = (c) => !!c && ['baby', 'kleinkind', 'kind'].includes(c.stage);
  const gruppe = (loc) => PS.Life.groupOf(loc);
  const daheim = (c) => PS.Life.homeOf(c);

  function alle(S) {
    const list = (S.chars || []).slice(), seen = new Set(list.map(id));
    for (const a of S.away || []) {
      if (a.rec && a.rec.id && !seen.has(a.rec.id)) { list.push(a.rec); seen.add(a.rec.id); }
    }
    return list;
  }
  function person(S, x) {
    const key = id(x);
    if (!S || typeof key !== 'string') return null;
    return (S.chars || []).find((c) => c.id === key) ||
      ((S.away || []).find((a) => a.rec && a.rec.id === key) || {}).rec || null;
  }
  function modus(S) {
    return S && S.ext && S.ext.kern && S.ext.kern.lebensmodus === LEBEN ? LEBEN : KIND;
  }
  function erweitert(S) { return modus(S) === LEBEN; }
  function fam(c) { return c.fam || (c.fam = { partner: null, parents: [] }); }
  function setModus(S, wert) {
    if (!S || (wert !== KIND && wert !== LEBEN)) return false;
    const from = modus(S);
    if (from === wert) return true;
    const k = (S.ext || (S.ext = {})).kern || (S.ext.kern = {});
    // Nur die dokumentierte, fest benannte Startfamilie bekommt ihre bislang impliziten
    // Rollen einmalig. Benutzerdefinierte Haushalte werden niemals automatisch verpaart.
    if (wert === LEBEN && !k.lebensgeschichteInit) {
      const m = person(S, 'mama'), p = person(S, 'papa'), c = person(S, 'kind');
      if (m && p && c && erwachsen(m) && erwachsen(p) &&
          daheim(m) === PS.Loc.home && daheim(p) === PS.Loc.home && daheim(c) === PS.Loc.home) {
        if (!fam(m).partner && !fam(p).partner) { fam(m).partner = p.id; fam(p).partner = m.id; }
        if (!(fam(c).parents || []).length) fam(c).parents = [m.id, p.id];
      }
      k.lebensgeschichteInit = true;
    }
    k.lebensmodus = wert;
    PS.emit('spielweiseChanged', { S, from, to: wert });
    return true;
  }
  function bewohner(S, loc) {
    const h = gruppe(loc === undefined ? PS.Loc.home : loc);
    return h == null ? [] : alle(S).filter((c) => gruppe(daheim(c)) === h);
  }
  function eltern(S, x) {
    const c = person(S, x);
    return c && c.fam && Array.isArray(c.fam.parents) ? c.fam.parents.filter((p) => typeof p === 'string') : [];
  }
  function vorfahren(S, x) {
    const root = id(x), out = new Set(), stack = eltern(S, x).slice();
    while (stack.length) {
      const p = stack.pop();
      if (p === root || out.has(p)) continue;
      out.add(p); stack.push.apply(stack, eltern(S, p));
    }
    return out;
  }
  function verwandt(S, a, b) {
    const ia = id(a), ib = id(b);
    if (!person(S, ia) || !person(S, ib)) return false;
    if (ia === ib) return true;
    const aa = vorfahren(S, ia), bb = vorfahren(S, ib);
    if (aa.has(ib) || bb.has(ia)) return true;
    for (const p of aa) if (bb.has(p)) return true;
    // Oma und Opa aus alten Spielen waren bislang implizite Familienrollen.
    const g = S.ext && S.ext.grosseltern;
    if (g && (g.oma === ia || g.opa === ia || g.oma === ib || g.opa === ib)) {
      const other = g.oma === ia || g.opa === ia ? ib : ia;
      if (gruppe(daheim(person(S, other))) === PS.Loc.home || ['mama', 'papa', 'kind'].includes(other) ||
          ['mama', 'papa', 'kind'].some((p) => vorfahren(S, other).has(p))) return true;
    }
    return false;
  }
  function elternSetzen(S, kind, personen) {
    const c = person(S, kind);
    if (!erweitert(S) || !c || !Array.isArray(personen) || personen.length > 4) return false;
    const ids = personen.map(id);
    if (new Set(ids).size !== ids.length || ids.some((p) => p === c.id || !erwachsen(person(S, p)) ||
        vorfahren(S, p).has(c.id))) return false;
    const f = fam(c), alt = f.parents;
    const paare = alle(S).filter((p) => p.fam && p.fam.partner && !verwandt(S, p.id, p.fam.partner));
    f.parents = ids.slice();
    // Eine neue Abstammung darf bestehende Partnerschaften nicht in Verwandtschaft verwandeln.
    if (paare.some((p) => verwandt(S, p.id, p.fam.partner))) {
      f.parents = alt; return false;
    }
    PS.emit('familienbandeChanged', { S, c });
    return true;
  }
  function wohnorte(S) {
    const roots = [PS.Loc.home, 'nachbarn', 'grosseltern:omahaus'];
    const api = PS.Packs.api('grundstueck');
    const weitere = api && api.wohnorte && PS.Packs.call('grundstueck', api.wohnorte, S);
    if (Array.isArray(weitere)) for (const loc of weitere) if (!roots.includes(loc)) roots.push(loc);
    // Nur echte registrierte Wohnorte, vorhandene Ausbauten zählen zum Hauptwohnsitz.
    return roots.filter((loc) => !!PS.Loc.get(loc));
  }
  function istEigen(S, loc) {
    const h = gruppe(loc);
    if (h === PS.Loc.home) return true;
    if (h == null) return false;
    const api = PS.Packs.api('grundstueck');
    return !!(S && api && api.istEigen && PS.Packs.call('grundstueck', api.istEigen, S, h));
  }
  const eigeneBewohner = (S) => alle(S).filter((c) => istEigen(S, daheim(c)));
  // Familienplätze an Ausflugsorten: getrennte Haushalte nicht addieren.
  // Vorübergehend Abwesende (z. B. in der Kita) behalten ihren Platz,
  // Personen aus der Auszugsliste dagegen nicht.
  function groessteFamilie(S) {
    const haushalte = new Map(), ausgezogen = new Set();
    for (const a of S.away || []) if (a.reason === 'auszug') ausgezogen.add(a.rec);
    let groesste = 0;
    for (const c of eigeneBewohner(S)) {
      if (ausgezogen.has(c)) continue;
      const heim = gruppe(daheim(c)), n = (haushalte.get(heim) || 0) + 1;
      haushalte.set(heim, n);
      groesste = Math.max(groesste, n);
    }
    return Math.min(groesste, PS.LIMITS.charsPerLoc);
  }
  const beweglich = (c) => !['held', 'fall', 'carried', 'travel'].includes(c.mode);
  // Ein ganzer Haushalt reist gemeinsam. Erst wenn die Reise sicher begonnen hat,
  // werden die Wohnadressen geändert. Abwesende müssen zunächst nach Hause kommen.
  function umziehen(S, quelle, ziel) {
    const from = gruppe(quelle), to = gruppe(ziel);
    if (!erweitert(S) || from === to || !istEigen(S, from) || !istEigen(S, to) || !wohnorte(S).includes(to)) return false;
    const personen = bewohner(S, from), tiere = (S.pets || []).filter((p) => gruppe(daheim(p)) === from);
    if (!personen.length || !personen.some(erwachsen) || personen.length + bewohner(S, to).length > PS.LIMITS.charsPerLoc ||
        personen.some((c) => !S.chars.includes(c) || !beweglich(c) || PS.Life.locOf(c) !== from) ||
        tiere.some((p) => !beweglich(p) || PS.Life.locOf(p) !== from)) return false;
    if (!PS.Loc.travelGroup(S, personen.concat(tiere).map(id), to, { fromUser: true })) return false;
    for (const c of personen) PS.Life.setHome(S, c, to);
    for (const p of tiere) p.home = to;
    for (const c of personen) PS.emit('lebensabschnitt', { S, c, art: 'umzug', other: to });
    return true;
  }
  function verschieben(S, x, ziel) {
    const c = person(S, x), dest = gruppe(ziel);
    if (!erweitert(S) || !erwachsen(c) || !S.chars.includes(c) || !wohnorte(S).includes(dest) ||
        ['held', 'fall', 'carried', 'travel'].includes(c.mode)) return false;
    const from = gruppe(daheim(c));
    if (from === dest) return false;
    const alt = bewohner(S, from).filter((p) => p.id !== c.id);
    if (alt.some(klein) && !alt.some(erwachsen)) return false;
    if (bewohner(S, dest).length >= PS.LIMITS.charsPerLoc) return false;
    if (gruppe(PS.Life.locOf(c)) !== dest) {
      if (PS.Loc.count(S, dest, 'chars') >= PS.LIMITS.charsPerLoc ||
          !PS.Loc.travel(S, c, dest, { fromUser: true })) return false;
    }
    if (!PS.Life.setHome(S, c, dest)) return false;
    PS.emit('lebensabschnitt', { S, c, art: 'umzug', other: dest });
    return true;
  }

  PS.Haushalt = { modus, setModus, erweitert, person, alle, erwachsen, bewohner, eltern,
    vorfahren, verwandt, elternSetzen, wohnorte, istEigen, eigeneBewohner, groessteFamilie, verschieben, umziehen };
})(globalThis.PS = globalThis.PS || {});
