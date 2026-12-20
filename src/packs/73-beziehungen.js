// Beziehungen: freiwillige Begegnungen und Lebensentscheidungen im Lebensgeschichten-Modus.
// Die normale Freundschaft des Kerns bleibt unverändert. Romantik ist ein eigener, symmetrischer Wert.
(function (PS) {
  'use strict';
  const ID = 'beziehungen', N = (s) => ID + ':' + s, MENU = N('menue'), AKTION = N('begegnung');
  const STATUS = ['paar', 'verlobt', 'verheiratet'];
  const VEREIN = ['stadt', 'freizeitorte:kino', 'spielplatz', 'freizeitorte:markt', 'jahrmarkt'];
  const H = () => PS.Haushalt, L = () => PS.Life, X = (S, c) => H().person(S, c);
  const id = (c) => typeof c === 'string' ? c : c && c.id;
  const active = (S, c) => PS.Sim.findChar(S, id(c));
  const adult = (c) => H().erwachsen(c);
  const mode = (S) => H().erweitert(S);
  const good = (c) => !!c && !['held', 'fall', 'carried', 'travel'].includes(c.mode);
  const same = (a, b) => !!a && !!b && L().locOf(a) === L().locOf(b);
  const nah = (a, b) => same(a, b) && a.level === b.level && Math.abs(a.x - b.x) <= 24;
  const pairKey = (a, b) => [id(a), id(b)].sort().join('|');
  const partner = (c) => c && c.fam && c.fam.partner || null;
  const mutual = (a, b) => !!a && !!b && partner(a) === b.id && partner(b) === a.id;
  const MAX_PAARE = 128, MAX_ZEICHEN = 15500;
  const clamp = (n) => Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : 0;
  const validId = (v) => typeof v === 'string' && /^[\w~.:-]{1,60}$/u.test(v);
  const now = (S) => PS.Sim.gameNow(S);
  function read(S, a, b) {
    const data = S.ext && S.ext[ID];
    return data && data.paare && data.paare[pairKey(a, b)] || null;
  }
  function sanitize(raw) {
    const paare = {}, p = raw && raw.paare;
    if (p && typeof p === 'object' && !Array.isArray(p)) {
      const ks = Object.keys(p).sort((a, b) => (STATUS.includes(p[b] && p[b].status) ? 1 : 0) - (STATUS.includes(p[a] && p[a].status) ? 1 : 0));
      for (const k of ks.slice(0, MAX_PAARE)) {
        const v = p[k], ids = k.split('|');
        if (ids.length !== 2 || !ids.every(validId) || ids[0] >= ids[1] || !v || typeof v !== 'object') continue;
        paare[k] = { bekannt: v.bekannt === true, herz: clamp(v.herz), dates: Math.min(999, Math.max(0, Math.floor(Number(v.dates) || 0))),
          status: STATUS.includes(v.status) ? v.status : null };
        if (JSON.stringify({ paare }).length > MAX_ZEICHEN) { delete paare[k]; break; }
      }
    }
    return { paare };
  }
  function entry(S, a, b) {
    const ext = S.ext || (S.ext = {}), d = ext[ID] || (ext[ID] = { paare: {} });
    const paare = d.paare || (d.paare = {}), key = pairKey(a, b);
    if (!validId(id(a)) || !validId(id(b))) return null;
    if (!paare[key]) {
      // Nur den ältesten Nicht-Partner-Eintrag verwerfen, wenn alle Figuren im Langzeitspiel wechseln.
      while (Object.keys(paare).length >= MAX_PAARE || JSON.stringify(d).length + key.length + 100 > MAX_ZEICHEN) {
        const frei = Object.keys(paare).find((k) => !paare[k].status);
        if (frei) delete paare[frei]; else return null;
      }
      paare[key] = { bekannt: false, herz: 0, dates: 0, status: null };
    }
    return paare[key];
  }
  function kontakt(S, a, b) {
    a = X(S, a); b = X(S, b);
    if (!a || !b || a === b) return { bekannt: false, freundschaft: 0, herz: 0, dates: 0, status: null };
    const r = read(S, a, b), f = L().rel(S, a, b), zusammen = mutual(a, b);
    return { bekannt: zusammen || f > 0 || !!(r && r.bekannt), freundschaft: f,
      herz: Math.max(zusammen ? 50 : 0, r ? clamp(r.herz) : 0), dates: r ? r.dates : 0,
      status: zusammen ? (r && STATUS.includes(r.status) ? r.status : 'paar') : null };
  }
  function romantikMoeglich(S, a, b) {
    a = X(S, a); b = X(S, b);
    return mode(S) && !!a && !!b && a !== b && adult(a) && adult(b) && !H().verwandt(S, a, b) &&
      ((partner(a) === null && partner(b) === null) || mutual(a, b));
  }
  function wohnziel(S, a, b) {
    const dest = L().groupOf(L().homeOf(a));
    return H().wohnorte(S).includes(dest) && L().groupOf(L().homeOf(b)) !== dest ? dest : null;
  }
  function adoptionMoeglich(S, a, b) {
    const dest = L().groupOf(L().homeOf(a));
    return mode(S) && adult(a) && !!active(S, a) && H().wohnorte(S).includes(dest) &&
      H().bewohner(S, dest).length < PS.LIMITS.charsPerLoc && PS.Loc.count(S, dest, 'chars') < PS.LIMITS.charsPerLoc &&
      (!b || (mutual(a, b) && adult(b) && L().groupOf(L().homeOf(b)) === dest));
  }
  function kann(S, a, b, art) {
    a = X(S, a); b = X(S, b);
    if (!mode(S) || !a || a === b || L().stage(a) === 'baby' || L().stage(a) === 'kleinkind') return false;
    if (art === 'adoptieren') return adoptionMoeglich(S, a, b);
    if (!b || L().stage(b) === 'baby') return false;
    const k = kontakt(S, a, b);
    if (art === 'vorstellen') return !k.bekannt;
    if (art === 'freundschaft') return k.bekannt && k.freundschaft < 100;
    if (art === 'einladen') {
      const aa = active(S, a), bb = active(S, b);
      if (!k.bekannt || !adult(a) || !adult(b) || !good(aa)) return false;
      if (bb) return good(bb) && !same(aa, bb);
      const away = (S.away || []).find((w) => w.rec && w.rec.id === b.id);
      if (!away || away.returnAt != null) return false;
      if (away.reason === 'nachbarsleben') return !!PS.Packs.api('nachbarsleben') && [PS.Loc.home, 'stadt'].includes(L().locOf(aa));
      return ['heimweg', 'besuch-ende', 'auszug'].includes(away.reason);
    }
    if (art === 'zusammenziehen') return adult(a) && adult(b) && k.bekannt && (k.freundschaft >= 60 || !!k.status) && !!wohnziel(S, a, b);
    if (art === 'trennen') return !!k.status && adult(a) && adult(b);
    if (!romantikMoeglich(S, a, b)) return false;
    if (art === 'blumen') return k.bekannt && k.freundschaft >= 15 && k.herz < 100;
    if (art === 'haendchen') return k.freundschaft >= 30 && k.herz >= 20 && k.herz < 100;
    if (art === 'date') return k.freundschaft >= 20 && k.herz >= 10 && VEREIN.some((ort) => PS.Loc.get(ort));
    if (art === 'paar') return !k.status && k.freundschaft >= 40 && k.herz >= 40 && k.dates > 0;
    if (art === 'verloben') return k.status === 'paar' && k.herz >= 65 && k.dates >= 2;
    if (art === 'heiraten') return k.status === 'verlobt' && k.herz >= 80;
    return false;
  }
  const event = (S, c, art, other) => PS.emit('lebensabschnitt', { S, c, art, other });
  function fx(S, a, b, heart) {
    PS.Sim.say(a, 'happy', 3);
    if (b) PS.Sim.say(b, 'happy', 2);
    PS.Sim.puff(S, L().locOf(a), heart ? 'heart' : 'sparkle', b ? (a.x + b.x) / 2 : a.x, a.y - 20, 4, { spread: 5, vy: -11 });
  }
  function bewirken(S, a, b, art) {
    if (!kann(S, a, b, art)) return false;
    if (art === 'date' && !VEREIN.includes(L().locOf(a))) return false;
    const r = entry(S, a, b);
    if (!r) return false;
    const k = kontakt(S, a, b);
    r.bekannt = true;
    let milestone = null;
    switch (art) {
      case 'vorstellen': L().bump(S, a, b, 10); milestone = 'kennenlernen'; break;
      case 'freundschaft': {
        const f = L().bump(S, a, b, 12);
        if (k.freundschaft < 60 && f >= 60) milestone = 'freundschaft';
        break;
      }
      case 'blumen': r.herz = clamp(k.herz + 15); L().bump(S, a, b, 3); break;
      case 'haendchen': r.herz = clamp(k.herz + 12); L().bump(S, a, b, 4); break;
      case 'date': r.herz = clamp(k.herz + 18); r.dates = Math.min(999, k.dates + 1); L().bump(S, a, b, 12); milestone = 'date'; break;
      case 'paar':
        if (partner(a) || partner(b)) return false;
        (a.fam || (a.fam = { parents: [] })).partner = b.id;
        (b.fam || (b.fam = { parents: [] })).partner = a.id;
        r.status = 'paar'; r.herz = Math.max(50, k.herz); milestone = 'paar'; break;
      case 'verloben': r.status = 'verlobt'; r.herz = k.herz; milestone = 'verlobung'; break;
      case 'heiraten': r.status = 'verheiratet'; r.herz = k.herz; milestone = 'hochzeit'; break;
      case 'trennen':
        if (!mutual(a, b)) return false;
        a.fam.partner = null; b.fam.partner = null; r.status = null; r.herz = 0; r.dates = 0; milestone = 'trennung'; break;
      default: return false;
    }
    if (art !== 'trennen') fx(S, a, b, !['vorstellen', 'freundschaft'].includes(art));
    if (milestone) event(S, a, milestone, b);
    return true;
  }
  function beiEinander(S, a, b, art) {
    if (!good(a) || !good(b) || !nah(a, b) || !kann(S, a, b, art)) return false;
    const pose = ['haendchen', 'paar', 'verloben', 'heiraten'].includes(art) ? 'hug' : 'idle';
    const token = a.id + '>' + b.id + ':' + art;
    a.dir = a.x <= b.x ? 1 : -1; b.dir = -a.dir;
    if (!PS.Sim.busy(S, b, { dur: 2.5, pose, data: { beziehungen: token } })) return false;
    b.cmdT = 0;
    if (!PS.Sim.busy(S, a, { dur: 1.8, pose, action: AKTION, data: { b: b.id, art, token } })) return false;
    PS.Sim.say(a, 'happy', 3);
    return true;
  }
  function begegnen(S, a, b, art) {
    a = active(S, a); b = active(S, b);
    if (!good(a) || !good(b) || !same(a, b) || !kann(S, a, b, art) || (art === 'date' && !VEREIN.includes(L().locOf(a)))) return false;
    if (nah(a, b)) return beiEinander(S, a, b, art);
    return PS.Sim.walkTo(S, a, { loc: L().locOf(b), level: b.level, x: b.x + (a.x <= b.x ? -12 : 12) },
      { action: AKTION, b: b.id, art, fromUser: true });
  }
  function einladen(S, a, b) {
    a = active(S, a); b = X(S, b);
    if (!good(a) || !kann(S, a, b, 'einladen')) return false;
    const ort = L().locOf(a), c = active(S, b);
    if (c) return good(c) && PS.Loc.travel(S, c, ort, { fromUser: true });
    // Nicht aus Schule, Arbeit, dem Urlaub o. Ä. aus der Ablage reißen.
    const weg = (S.away || []).find((w) => w.rec && w.rec.id === b.id);
    if (!weg || weg.returnAt != null) return false;
    if (weg.reason === 'nachbarsleben') {
      const nb = PS.Packs.api('nachbarsleben');
      const gast = nb && nb.gast(S, b.id, ort);
      return !!gast && L().locOf(gast) === ort;
    }
    if (!['heimweg', 'besuch-ende', 'auszug'].includes(weg.reason)) return false;
    return !!L().recall(S, b.id, { loc: ort });
  }
  function unterwegs(S, ids) {
    return (S._beziehungenDates || []).some((d) => ids.includes(d.a) || ids.includes(d.b)) ||
      (S._beziehungenAusfluege || []).some((d) => d.ids.some((i) => ids.includes(i)));
  }
  function date(S, a, b, ort) {
    a = active(S, a); b = active(S, b);
    if (!good(a) || !good(b) || !kann(S, a, b, 'date') || !VEREIN.includes(ort) || !PS.Loc.get(ort)) return false;
    const dates = S._beziehungenDates || (S._beziehungenDates = []);
    if (unterwegs(S, [a.id, b.id])) return false;
    if (L().locOf(a) === ort && L().locOf(b) === ort) return begegnen(S, a, b, 'date');
    if (!PS.Loc.travelGroup(S, [a.id, b.id], ort, { fromUser: true })) return false;
    dates.push({ a: a.id, b: b.id, ort, end: now(S) + 360, tries: 0 });
    PS.UI.showLocation(ort);
    return true;
  }
  function aufReise(c, ort) {
    return !!c && (L().locOf(c) === ort || c.mode === 'travel' && c.travel && c.travel.to === ort);
  }
  function dateTick(S) {
    const dates = S._beziehungenDates;
    if (!dates || !dates.length) return;
    for (let i = dates.length - 1; i >= 0; i--) {
      const d = dates[i], a = active(S, d.a), b = active(S, d.b);
      if (!aufReise(a, d.ort) || !aufReise(b, d.ort) || !kann(S, a, b, 'date') || ++d.tries > 120 || now(S) > d.end) { dates.splice(i, 1); continue; }
      if (good(a) && good(b) && L().locOf(a) === d.ort && L().locOf(b) === d.ort && begegnen(S, a, b, 'date')) dates.splice(i, 1);
    }
  }
  function aelter(c) { return adult(c) || !!c && L().stage(c) === 'teen'; }
  function ausflugFreunde(S, a) {
    a = active(S, a);
    if (!mode(S) || !good(a) || !aelter(a)) return [];
    return kontakte(S, a).map((b) => active(S, b)).filter((b) => good(b) && aelter(b) && same(a, b) && L().rel(S, a, b) >= 20);
  }
  function ausflug(S, a, freunde, ort) {
    a = active(S, a);
    if (!mode(S) || !good(a) || !aelter(a) || !Array.isArray(freunde) || !VEREIN.includes(ort) || !PS.Loc.get(ort) || L().locOf(a) === ort) return false;
    const ids = [...new Set(freunde.map(id))];
    const moeglich = ausflugFreunde(S, a).map(id);
    if (!ids.length || ids.length > 3 || ids.some((p) => !moeglich.includes(p)) || unterwegs(S, [a.id].concat(ids))) return false;
    const gruppe = [a.id].concat(ids);
    if (!PS.Loc.travelGroup(S, gruppe, ort, { fromUser: true })) return false;
    (S._beziehungenAusfluege || (S._beziehungenAusfluege = [])).push({ ids: gruppe, ort, end: now(S) + 360, tries: 0 });
    PS.UI.showLocation(ort);
    return true;
  }
  function ausflugTick(S) {
    const liste = S._beziehungenAusfluege;
    if (!liste || !liste.length) return;
    for (let i = liste.length - 1; i >= 0; i--) {
      const d = liste[i], cs = d.ids.map((p) => active(S, p));
      if (!mode(S) || cs.some((p) => !aufReise(p, d.ort)) || ++d.tries > 120 || now(S) > d.end) { liste.splice(i, 1); continue; }
      if (!cs.every((p) => good(p) && L().locOf(p) === d.ort)) continue;
      liste.splice(i, 1);
      // Nur tatsächlich gemeinsam angekommene Freunde profitieren; keine Romantik.
      for (let j = 1; j < cs.length; j++) {
        L().bump(S, cs[0], cs[j], 10);
        fx(S, cs[0], cs[j], false);
        event(S, cs[0], 'freundesausflug', cs[j]);
      }
    }
  }
  function zusammenziehen(S, a, b) {
    a = X(S, a); b = active(S, b);
    if (!a || !b || !kann(S, a, b, 'zusammenziehen')) return false;
    return H().verschieben(S, b, wohnziel(S, a, b));
  }
  function adoptieren(S, a, b) {
    a = active(S, a); b = X(S, b);
    if (!adoptionMoeglich(S, a, b)) return false;
    const home = L().groupOf(L().homeOf(a)), eltern = b ? [a, b] : [a];
    const LOrt = PS.Loc.get(home);
    const c = L().spawn(S, { stage: 'kind', home, fam: { parents: eltern.map(id), partner: null } },
      { loc: home, level: LOrt.entry.level, x: LOrt.entry.x, reason: 'adoption' });
    if (!c) return false;
    H().elternSetzen(S, c, eltern);
    event(S, a, 'adoption', c);
    return c;
  }
  function kontakte(S, a) {
    a = X(S, a);
    if (!mode(S) || !a) return [];
    return H().alle(S).filter((b) => b.id !== a.id && kontakt(S, a, b).bekannt).sort((x, y) =>
      Number(!!kontakt(S, a, y).status) - Number(!!kontakt(S, a, x).status) || L().rel(S, a, y) - L().rel(S, a, x));
  }
  // Die Kontaktkarten verwenden Porträt, Freundschaft (blau) und Romantik (rosa) getrennt.
  const PALETTE = { p: '#dc6088', r: '#c44a6b', w: '#fff3d4', b: '#4d79a4', d: '#49576a', y: '#e5b64a', g: '#639c69', s: '#d69971' };
  const ROWS = {
    buch: ['.dd.dd.', 'dwdbsbd', 'dssbsbd', 'dwwbwwd', 'dwdbdwd', 'dwdbdwd', '.ddddd.'],
    vorstellen: ['...d...', '.d.sd..', '.ssd.g.', '.ss.ggg', '.bb..g.', 'bbb....', 'bbb....'],
    freundschaft: ['.ss.ss.', 'sssssss', 'swwssws', '.sssss.', '..sss..', '..b.b..', '.bb.bb.'],
    einladen: ['ddddddd', 'dwwwwwd', 'dbwwwbd', 'dsbsbsd', 'dwsbswd', 'dwwwwwd', 'ddddddd'],
    blumen: ['.p...p.', 'ppp.ppp', '.ppyp..', '..yyy..', '.p.y.p.', '..ggg..', '...g...'],
    haendchen: ['.s...s.', 'sss.sss', 'sssssss', 'bss.ssb', 'bb...bb', 'bb...bb', '.......'],
    paar: ['.pp.pp.', 'ppppppp', 'pwwpppp', 'ppppppp', '.ppppp.', '..ppp..', '...p...'],
    verloben: ['...w...', '..bwb..', '...b...', '..yyy..', '.y...y.', '.y...y.', '..yyy..'],
    heiraten: ['.yyy...', 'y...y..', 'y..yyy.', '.yyy..y', '..y...y', '..y...y', '...yyy.'],
    trennen: ['.pp.pp.', 'ppp.ppp', 'pp.pppp', 'ppp.ppp', '.pp.pp.', '..p.p..', '...p...'],
    zusammenziehen: ['...d...', '..dyd..', '.dyyyd.', 'dyyyyyd', '.ybbby.', '.ybwby.', '.yyyyy.'],
    adoptieren: ['..sss..', '.sswss.', '.sssss.', '..ppp..', '.ppwpp.', '..ppp..', '..p.p..'],
    date: ['.dd.dd.', 'dwwwwwd', 'ddddddd', 'dwwpwwd', 'dwpppwd', 'dwwpwwd', '.ddddd.'],
    zurueck: ['...d...', '..dd...', '.dddddd', 'ddddddd', '.dddddd', '..dd...', '...d...'],
    reise: ['..ddd..', '..d.d..', '.bbbbb.', 'bbbybbb', 'bbw.bbb', 'bbbbbbb', '.bbbbb.'],
  };
  const icons = {};
  for (const k of Object.keys(ROWS)) icons[N(k)] = { rows: ROWS[k], pal: PALETTE };
  function iconTile(A, icon, x, y, w, h) { A.bigIcon(icon, x + Math.round((w - 28) / 2), y + Math.round((h - 28) / 2), 4); }
  function portrait(A, S, a, b, x, y, w, h) {
    const c = X(S, b), m = c && L().metrics(c);
    if (!m) return;
    const g = A.g();
    g.save(); g.translate(x + Math.round(w / 2 - m.hw), y + 3); g.scale(2, 2);
    A.drawHead(c, 0, 0, m.hw, m.hh, 'happy', c.look); g.restore();
    const k = kontakt(S, a, c);
    if (k.status) A.uiIcon(N(k.status === 'verheiratet' ? 'heiraten' : k.status === 'verlobt' ? 'verloben' : 'paar'), x + w - 10, y + 2);
    A.R(x + 5, y + h - 10, w - 10, 3, '#d7e2e8');
    A.R(x + 5, y + h - 10, Math.round((w - 10) * k.freundschaft / 100), 3, '#4d79a4');
    if (romantikMoeglich(S, a, c) && k.herz) {
      A.R(x + 5, y + h - 5, w - 10, 3, '#f3dbe4');
      A.R(x + 5, y + h - 5, Math.round((w - 10) * k.herz / 100), 3, '#dc6088');
    }
  }
  // Sichtbare Gegenstände während der echten Aktion: Bouquet, Kinokarte oder Verlobungsring.
  function geschenkZeichnen(A, S, V) {
    if (!mode(S)) return;
    for (const c of S.chars) {
      const b = c.busy, d = b && b.data;
      if (!good(c) || !d || b.action !== AKTION || !PS.Loc.visibleIn(c, V && V.loc, S)) continue;
      if (!['blumen', 'date', 'verloben', 'heiraten'].includes(d.art)) continue;
      const m = L().metrics(c);
      if (!m) continue;
      A.icon(N(d.art), Math.round(c.x + (c.dir || 1) * 7 - 3), Math.round(c.y - m.h / 2 - 3));
    }
  }
  const panel = () => PS.UI.panel;
  function show(spec) {
    if (panel().isOpen(spec.id)) panel().close();
    return panel().open(spec);
  }
  // Unter den Sperrsymbolen sieht man ohne Text, wie weit beide Werte bis zum nächsten Schritt sind.
  const SCHWELLEN = { blumen: [15, 0, 0], haendchen: [30, 20, 0], date: [20, 10, 0], paar: [40, 40, 1], verloben: [0, 65, 2], heiraten: [0, 80, 0] };
  function card(a, b, art, tap, dim) {
    const symbol = N(art);
    return { id: symbol, draw(A, x, y, w, h) {
      iconTile(A, symbol, x, y, w, h);
      const m = SCHWELLEN[art];
      if (!m || !dim || !PS.state) return;
      const k = kontakt(PS.state, a, b), bw = w - 12;
      if (m[0]) { A.R(x + 6, y + h - 9, bw, 2, '#c6d6e3'); A.R(x + 6, y + h - 9, Math.round(bw * Math.min(1, k.freundschaft / m[0])), 2, '#4d79a4'); }
      if (m[1]) { A.R(x + 6, y + h - 5, bw, 2, '#f3dbe4'); A.R(x + 6, y + h - 5, Math.round(bw * Math.min(1, k.herz / m[1])), 2, '#dc6088'); }
      for (let i = 0; i < m[2]; i++) A.R(x + w - 7, y + 3 + i * 5, 3, 3, i < k.dates ? '#dc6088' : '#f3dbe4');
    }, dim: !!dim,
      tap(S) { if (!kann(S, a, b, art)) return false; return tap(S); } };
  }
  function zurListe(a) {
    return { id: N('zurueck'), draw(A, x, y, w, h) { iconTile(A, N('buch'), x, y, w, h); }, tap(S) { return kontaktbuch(S, a); } };
  }
  function pairPanel(S, a, b) {
    a = X(S, a); b = X(S, b);
    if (!mode(S) || !a || !b || a === b) return false;
    const ai = a.id, bi = b.id, items = [];
    if (!kontakt(S, a, b).bekannt) items.push(card(ai, bi, 'vorstellen', (s) => begegnen(s, ai, bi, 'vorstellen')));
    else items.push(card(ai, bi, 'freundschaft', (s) => begegnen(s, ai, bi, 'freundschaft'), !kann(S, a, b, 'freundschaft')));
    if (kann(S, a, b, 'einladen')) items.push(card(ai, bi, 'einladen', (s) => einladen(s, ai, bi)));
    if (kann(S, a, b, 'zusammenziehen')) items.push(card(ai, bi, 'zusammenziehen', (s) => zusammenziehen(s, ai, bi)));
    items.push(zurListe(ai));
    const tabs = [{ icon: N('buch'), items }];
    if (romantikMoeglich(S, a, b) || kann(S, a, b, 'trennen')) {
      const rr = ['blumen', 'haendchen', 'paar', 'verloben', 'heiraten'].map((art) => card(ai, bi, art, (s) => begegnen(s, ai, bi, art), !kann(S, a, b, art)));
      rr.splice(2, 0, card(ai, bi, 'date', (s) => ortsPanel(s, ai, bi), !kann(S, a, b, 'date')));
      if (kann(S, a, b, 'trennen')) rr.push(card(ai, bi, 'trennen', (s) => begegnen(s, ai, bi, 'trennen')));
      if (kann(S, a, b, 'adoptieren')) rr.push(card(ai, bi, 'adoptieren', (s) => !!adoptieren(s, ai, bi)));
      tabs.push({ icon: N('paar'), items: rr });
    }
    return show({ id: MENU, pack: ID, tabs });
  }
  function ortsPanel(S, a, b) {
    if (!kann(S, a, b, 'date')) return false;
    const items = VEREIN.filter((ort) => PS.Loc.get(ort)).map((ort) => ({ id: N('date') + ':' + ort,
      draw(A, x, y, w, h) { const icon = PS.Loc.get(ort).icon || N('reise'); iconTile(A, icon, x, y, w, h); },
      tap(s) { return date(s, a, b, ort); } }));
    items.push({ id: N('zurueck'), draw(A, x, y, w, h) { iconTile(A, N('zurueck'), x, y, w, h); }, tap(s) { return pairPanel(s, a, b); } });
    return show({ id: N('dateorte'), pack: ID, tabs: [{ icon: N('date'), items }] });
  }
  function ausflugPanel(S, a, chosen) {
    const c = active(S, a);
    if (!c || !mode(S)) return false;
    const items = VEREIN.filter((o) => PS.Loc.get(o) && L().locOf(c) !== o).map((ort) => ({ id: N('ausflug') + ':' + ort,
      draw(A, x, y, w, h) { iconTile(A, PS.Loc.get(ort).icon || N('reise'), x, y, w, h); },
      tap(s) { return ausflug(s, a, [...chosen], ort); } }));
    items.push(zurListe(a));
    return show({ id: N('ausflugorte'), pack: ID, tabs: [{ icon: N('reise'), items }] });
  }
  function gruppenTab(S, a) {
    const ai = a.id, chosen = new Set(), freunde = ausflugFreunde(S, a);
    if (!freunde.length) return null;
    const items = [{ id: N('ausflug'), draw(A, x, y, w, h) {
      iconTile(A, N('reise'), x, y, w, h);
      for (let i = 0; i < chosen.size; i++) A.R(x + 12 + i * 8, y + h - 6, 5, 3, '#4d79a4');
    }, dim: () => !chosen.size, tap(s) { return chosen.size > 0 && ausflugPanel(s, ai, chosen); } }];
    for (const b of freunde) items.push({ id: N('gruppe') + ':' + b.id, stay: true,
      draw(A, x, y, w, h) {
        if (chosen.has(b.id)) { A.R(x + 2, y + 2, w - 4, h - 4, '#fff3b0'); A.uiIcon('check', x + w - 11, y + 3); }
        portrait(A, S, ai, b.id, x, y, w, h);
      }, tap(s) {
        if (chosen.has(b.id)) chosen.delete(b.id);
        else if (chosen.size < 3 && ausflugFreunde(s, ai).some((c) => c.id === b.id)) chosen.add(b.id);
        else return false;
        return true;
      } });
    return { icon: N('reise'), items };
  }
  function kontaktbuch(S, a) {
    const tauglich = (c) => c && !['baby', 'kleinkind'].includes(L().stage(c));
    a = [active(S, a), active(S, S.selectedId), S.chars.find((c) => adult(c) && L().homeOf(c) === PS.Loc.home), S.chars.find(tauglich)].find(tauglich);
    if (!mode(S) || !a || ['baby', 'kleinkind'].includes(L().stage(a))) return false;
    const ai = a.id, known = kontakte(S, a), strangers = S.chars.filter((b) => b !== a && same(a, b) && !kontakt(S, a, b).bekannt && L().stage(b) !== 'baby');
    const mk = (b) => ({ id: b.id, draw(A, x, y, w, h) { portrait(A, S, ai, b.id, x, y, w, h); }, tap(s) { return pairPanel(s, ai, b.id); } });
    const list = known.map(mk);
    if (!partner(a) && kann(S, a, null, 'adoptieren')) list.push(card(ai, null, 'adoptieren', (s) => !!adoptieren(s, ai, null)));
    const begeg = strangers.map(mk);
    for (const ort of VEREIN) if (PS.Loc.get(ort) && L().locOf(a) !== ort) begeg.push({ id: N('besuchen') + ':' + ort,
      draw(A, x, y, w, h) { iconTile(A, PS.Loc.get(ort).icon || N('reise'), x, y, w, h); },
      tap(s) { const c = active(s, ai); if (!mode(s) || !c || !PS.Loc.travel(s, c, ort, { fromUser: true })) return false; PS.UI.showLocation(ort); return true; } });
    const tabs = [{ icon: N('buch'), items: list }, { icon: N('vorstellen'), items: begeg }];
    const gruppe = gruppenTab(S, a);
    if (gruppe) tabs.push(gruppe);
    return show({ id: N('kontaktbuch'), pack: ID, tab: known.length ? 0 : 1, tabs });
  }
  function close() {
    if (PS.UI && [MENU, N('kontaktbuch'), N('dateorte'), N('ausflugorte')].some((i) => panel().isOpen(i))) panel().close();
  }
  PS.Packs.register({ id: ID, version: 1, coreApi: 2, title: 'Beziehungen und Begegnungen', canDisable: true,
    requires: ['grundhaus'], optional: ['miteinander', 'nachbarn', 'stadt', 'freizeitorte', 'nachbarsleben'], icons,
    actions: {
      [N('kontakt')]: { stages: ['kind', 'teen', 'erwachsen', 'senior'], band: 'wunsch', plan() { return null; },
        ring: { icon: N('buch'), on: 'char', when(S, a, b) { return mode(S) && b !== a && !!X(S, b) && L().stage(b) !== 'baby'; } },
        run(S, a, plan) { return !!plan.fromUser && pairPanel(S, a, plan.target); } },
      [AKTION]: { band: 'wunsch', plan() { return null; }, run() { return false; },
        arrive(S, a, goal) { return beiEinander(S, a, active(S, goal.b), goal.art); },
        done(S, a, data, interrupted) {
          if (interrupted || !data) return;
          const b = active(S, data.b);
          if (good(b) && nah(a, b) && b.busy && b.busy.data && b.busy.data.beziehungen === data.token) bewirken(S, a, b, data.art);
        } },
    },
    ui: { buttons: [{ id: N('buch'), slot: 'oben-rechts', order: 20, icon: N('buch'), visible: mode,
      active() { return panel().isOpen(N('kontaktbuch')); }, press(S) { if (panel().isOpen(N('kontaktbuch'))) panel().close(); else kontaktbuch(S); } }],
      parentMenu: [{ id: N('oeffnen'), label: 'Kontaktbuch öffnen (Lebensgeschichte)', run(S) {
        if (!mode(S)) return 'Kontaktbuch und romantische Beziehungen gibt es nur in Meine Lebensgeschichte.';
        PS.Eltern.close(); return kontaktbuch(S) ? '' : 'Bitte zuerst eine ältere Figur auswählen.';
      } }] },
    on: { spielweiseChanged(e) { if (e && !mode(e.S)) { close(); e.S._beziehungenDates = []; e.S._beziehungenAusfluege = []; } }, stateNew() { close(); }, stateLoaded() { close(); } },
    render: [{ id: N('geschenke'), z: PS.Z.BUBBLES, loc: null, draw: geschenkZeichnen }],
    tickSlow(S) { dateTick(S); ausflugTick(S); },
    save: { sanitize },
    api: { kontakt, kontakte, romantikMoeglich, kann, begegnen, einladen, date, ausflug, ausflugFreunde, zusammenziehen, adoptieren, kontaktbuch, pairPanel,
      dateorte: () => VEREIN.filter((ort) => PS.Loc.get(ort)),
      actionIcons: Object.keys(ROWS).map(N) },
  });
})(globalThis.PS = globalThis.PS || {});
