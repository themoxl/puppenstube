// Team B6 „Dinge, Geld und Aussehen der Gäste“ (Lücken dinge-1, dinge-3, dinge-4, dinge-5, dinge-8, wuerfel-6,
// wuerfel-12, offener Punkt aus Welle A: besuch und nachbarn würfeln über familien-editor.zufallsFigur).
// Kinderregeln (plan/03 §5): nichts geht verloren, nichts wird weggenommen, alles umkehrbar; Aussehen passend zum
// Alter wie die Tabelle ALTER im Familienbuch (graues Haar und Oma-Dutt nur für Senioren …).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const plain = (v) => JSON.parse(JSON.stringify(v));
const typ = (g, t) => g.PS.R.types[t];
const STAND = 'geld:verkaufsstand', KARTE = 'post:karte';
const KINDER = ['baby', 'kleinkind', 'kind'];

// grau/weiß: fast ohne Farbe und hell (wie familien-editor-alter.test.js, eigene Fassung)
function grau(col) {
  const r = [1, 3, 5].map((i) => parseInt(String(col).slice(i, i + 2), 16));
  return Math.max(...r) >= 120 && Math.max(...r) - Math.min(...r) <= 28;
}
const kurz = (fr) => String(fr).split(':').pop();
/** Was am Aussehen l bei Stufe st nicht zum Alter passt (leer = alles passt). */
function unpassend(st, l) {
  const p = [];
  if (st !== 'senior' && grau(l.hair)) p.push('graues Haar ' + l.hair);
  if (st !== 'senior' && l.hairStyle === 'grosseltern:dutt') p.push('Oma-Dutt');
  if (KINDER.includes(st) && kurz(l.hairStyle) === 'dutt') p.push('Dutt ' + l.hairStyle);
  if (l.beard && st !== 'erwachsen' && st !== 'senior') p.push('Bart');
  if (l.beard && l.geschlecht === 'w') p.push('Bart bei w');
  const acc = Array.isArray(l.accessories) ? l.accessories : [];
  if ((st === 'baby' || st === 'kleinkind') && acc.some((a) => /brille/.test(a))) p.push('Brille');
  return p;
}

// Verkaufsstand im Garten des Zuhauses: draußen, nicht vor der Haustür
function standAufstellen(g) {
  const S = g.S, L = g.PS.Loc.get('zuhause'), fy = L.floorY(0), w = 24;
  for (let a = L.levels[0].walk[0]; a + w <= L.levels[0].walk[1]; a += 4) {
    if (!L.isOutdoor(a + 1, fy - 2) || !L.isOutdoor(a + w - 1, fy - 2)) continue;
    if (L.hotspots.some((h) => h.level === 0 && a < h.x1 + 2 && a + w > h.x0 - 2)) continue;
    if (!g.PS.World.isFree('zuhause', 0, a, w, S)) continue;
    const o = g.PS.World.addObject(S, { type: STAND, loc: 'zuhause', level: 0, x: a });
    if (o) return o;
  }
  assert.fail('kein Platz für den Stand im Garten');
}
function tippe(g, o) {
  const r = g.PS.Loc.get('zuhause').objRect(o);
  r.cx = r.x + r.w / 2;
  typ(g, o.type).tap(g.S, o, r);
}

// ---------------------------------------------------------------------------
// dinge-1: Verkaufsstand
test('Verkaufsstand (dinge-1): Figuren legen nie von selbst etwas hin; nur was das Kind hinschickt, wird Ware', () => {
  const g = H.game({ packs: ['geld', 'post', 'spielzeug'], seed: 1 });
  const P = g.PS, S = g.S, stand = standAufstellen(g);
  const kind = P.Sim.findChar(S, 'kind'), mama = P.Sim.findChar(S, 'mama');
  assert.ok(P.Sim.give(S, kind, 'spielzeug:teddy'));
  assert.ok(P.Sim.give(S, mama, KARTE, { data: { m: 3, f: 2 } }));
  // Autonomie: kein Plan, und Benutzen ohne Kind (use.start) legt nichts hin
  const ctx = { nearest: () => stand, phase: 'tag', chars: S.chars, objects: S.objects };
  assert.strictEqual(P.R.actions['geld:anbieten'].plan(S, kind, ctx), null);
  assert.strictEqual(P.R.actions['geld:anbieten'].plan(S, mama, ctx), null);
  typ(g, STAND).use.start(S, kind, stand);
  assert.strictEqual(stand.state.ware, null, 'Benutzen von selbst legt nichts hin');
  assert.strictEqual(kind.item, 'spielzeug:teddy');
  typ(g, STAND).use.end(S, kind, stand, true);
  // Lange von selbst leben, auch mit „Geld aus“: der Stand bleibt leer, nichts wird verkauft
  let verkauft = 0;
  P.on('geld:verkauft', (e) => { if (e.S === S) verkauft++; });
  for (const modus of ['sanft', 'aus']) {
    P.Settings.set('geld', 'modus', modus);
    for (let i = 0; i < 150; i++) {
      g.run(1);
      assert.strictEqual(stand.state.ware, null, modus + ' t=' + S.time.toFixed(0));
    }
  }
  assert.strictEqual(verkauft, 0);
  P.Settings.set('geld', 'modus', 'sanft');
  // Das Kind schickt die Figur mit einer Karte hin: Ware mit Motiv
  if (kind.item) P.Sim.take(S, kind);
  assert.ok(P.Sim.give(S, kind, KARTE, { data: { m: 5, f: 1 } }));
  assert.ok(P.Sim.Cmd.use(S, kind, stand));
  for (let i = 0; i < 60 && stand.state.ware !== KARTE; i++) g.run(1);
  assert.strictEqual(stand.state.ware, KARTE, 'Kind hat die Karte hingelegt');
  assert.deepStrictEqual(plain(stand.state.wareData), { m: 5, f: 1 });
  assert.strictEqual(kind.item, null);
  // Antippen: die Karte hüpft zurück in die Hand, mit Motiv
  tippe(g, stand);
  assert.strictEqual(stand.state.ware, null);
  assert.strictEqual(kind.item, KARTE);
  assert.deepStrictEqual(plain(kind.itemData), { m: 5, f: 1 });
  g.check();
});

test('Verkaufsstand: Antippen holt Ware als Ding neben den Stand oder in eine freie Hand; Käufer bekommt die Daten', () => {
  const g = H.game({ packs: ['geld', 'post'], seed: 2 });
  const P = g.PS, S = g.S, stand = standAufstellen(g), api = P.Packs.api('post');
  const kind = P.Sim.findChar(S, 'kind');
  // Hand der Verkäuferin voll: die Karte steht als Ding neben dem Stand, Motiv bleibt
  assert.ok(P.Sim.give(S, kind, 'geld:muenze'));
  Object.assign(stand.state, { ware: KARTE, wareData: { m: 4, f: 1 }, verkaeufer: 'kind', warte: 9 });
  const vorher = S.objects.filter((o) => o.type === KARTE).length;
  tippe(g, stand);
  assert.strictEqual(stand.state.ware, null);
  const karten = S.objects.filter((o) => o.type === KARTE);
  assert.strictEqual(karten.length, vorher + 1, 'Karte steht wieder da');
  const k = karten[karten.length - 1];
  assert.deepStrictEqual(plain(k.state.itemData), { m: 4, f: 1 });
  assert.ok(Math.abs(k.x - stand.x) < 120, 'nahe beim Stand: ' + k.x + ' / ' + stand.x);
  // Ding ohne Bild als Objekt: in eine freie Hand der Familie hier
  P.R.items['test:ware'] = { wert: 2 };
  Object.assign(stand.state, { ware: 'test:ware', wareData: null, verkaeufer: 'kind' });
  tippe(g, stand);
  assert.strictEqual(stand.state.ware, null);
  assert.ok(S.chars.some((c) => c.item === 'test:ware'), 'jemand hält sie');
  // niemand frei und kein Bild: sie bleibt liegen, der Stand wackelt (nichts geht verloren)
  for (const c of S.chars) if (!c.item) P.Sim.give(S, c, 'geld:muenze');
  Object.assign(stand.state, { ware: 'test:ware', verkaeufer: 'kind' });
  tippe(g, stand);
  assert.strictEqual(stand.state.ware, 'test:ware');
  assert.ok(stand.state.wiggle > 0);
  delete P.R.items['test:ware'];
  Object.assign(stand.state, { ware: null, verkaeufer: null });
  for (const c of S.chars) if (c.item === 'geld:muenze' || c.item === 'test:ware') P.Sim.take(S, c);
  // Verkauf (Geld aus: ohne Münzen): der Käufer bekommt das Motiv; geht er heim, kommt die Karte ins Album
  P.Settings.set('geld', 'modus', 'aus');
  const m0 = S.ext.geld.muenzen;
  let gegeben = null;
  P.on('itemGiven', (e) => { if (e.S === S && e.item === KARTE && e.to.home === null) gegeben = plain(e.data); });
  Object.assign(stand.state, { ware: KARTE, wareData: { m: api.motiv('zoo'), f: 2 }, verkaeufer: 'kind', warte: 0.1 });
  for (let i = 0; i < 140 && (stand.state.ware || S.chars.some((c) => c.home === null)); i++) g.run(1);
  assert.strictEqual(stand.state.ware, null, 'verkauft');
  assert.deepStrictEqual(gegeben, { m: api.motiv('zoo'), f: 2 });
  assert.strictEqual(S.ext.geld.muenzen, m0, 'Geld aus: keine Münzen');
  assert.ok(!S.chars.some((c) => c.home === null), 'Passant ist weg');
  assert.strictEqual(api.sammlung(S).zoo, 1, 'Karte des Passanten ist im Album');
});

// ---------------------------------------------------------------------------
// dinge-3: Wunschzettel
test('Wunschzettel (dinge-3): im Katalog Gekauftes fällt vom Zettel und kostet dort nichts mehr', () => {
  const g = H.game({ packs: ['geld', 'einrichten'], seed: 1 });
  const P = g.PS, S = g.S, E = P.Packs.api('einrichten'), G = P.Packs.api('geld');
  const typen = Object.keys(P.R.types).filter((n) => P.Packs.owner('types', n) === 'einrichten' && P.Wallet.price(n) > 0 &&
    !P.R.types[n].wall && !P.R.types[n].ceiling && P.R.types[n].place !== 'aussen');
  assert.ok(typen.length >= 2, 'Katalogtypen mit Preis');
  const [a, b] = typen, at = { loc: 'zuhause', level: 0, x: 250 };
  S.ext.geld.muenzen = 0;
  assert.strictEqual(E.kaufen(S, a, at), 'wunsch');
  assert.strictEqual(E.kaufen(S, b, at), 'wunsch');
  assert.deepStrictEqual(plain(G.wuensche(S)), [{ type: a }, { type: b }]);
  S.ext.geld.muenzen = P.Wallet.price(a) + 3;
  assert.strictEqual(E.kaufen(S, a, at), 'ok');
  assert.strictEqual(S.ext.geld.muenzen, 3);
  assert.deepStrictEqual(plain(G.wuensche(S)), [{ type: b }], 'Gekauftes ist vom Zettel');
  // alter Spielstand: der Wunsch steht noch da → Antippen bringt ihn gratis (gehört der Familie)
  P.Wallet.wish(S, { type: a });
  const z = S.objects.find((o) => o.type === 'geld:wunschzettel');
  const n0 = S.objects.filter((o) => o.type === a).length;
  tippe(g, z);
  assert.strictEqual(S.ext.geld.muenzen, 3, 'nichts bezahlt');
  assert.strictEqual(S.objects.filter((o) => o.type === a).length, n0 + 1);
  assert.deepStrictEqual(plain(G.wuensche(S)), [{ type: b }]);
});

// ---------------------------------------------------------------------------
// dinge-8: Gekauftes für immer
test('Möbelkiste (dinge-8): „gekauft“ merkt sich jeden bezahlten Katalogtyp, der Spielstand bleibt unter 20 KB', () => {
  const g = H.game({ seed: 1 });
  const P = g.PS, S = g.S, E = P.Packs.api('einrichten'), san = P.Packs.def('einrichten').save.sanitize;
  const bezahlt = Object.keys(P.R.types).filter((n) => P.R.types[n].catalog && P.Wallet.price(n) > 0);
  assert.ok(bezahlt.length > 200, 'mehr bezahlte Typen als früher gemerkt: ' + bezahlt.length);
  for (const n of bezahlt) E.schenken(S, n);
  for (const n of bezahlt) assert.ok(E.besitzt(S, n), n);
  const d = plain(san(plain(S.ext.einrichten), 1, S));
  assert.strictEqual(d.gekauft.length, bezahlt.length);
  // sehr lange Namen: höchstens 20 KB, nie weniger als 200 gemerkt
  const lang = Array.from({ length: 400 }, (x, i) => 'p' + i + ':' + 'x'.repeat(58));
  const d2 = plain(san({ gekauft: lang }, 1, S));
  assert.ok(JSON.stringify(d2).length <= 20480);
  assert.ok(d2.gekauft.length >= 200);
  assert.strictEqual(d2.gekauft[d2.gekauft.length - 1], lang[399], 'die neuesten bleiben');
});

// ---------------------------------------------------------------------------
// dinge-4: Badedinge
test('Badedinge (dinge-4): Enten schwimmen mit und hüpfen nach dem Bad heraus, die Schaumbad-Flasche bleibt', () => {
  const g = H.game({ packs: ['wasserspass'], seed: 1 });
  const P = g.PS, S = g.S, W = 'wasserspass:', w = S.objects.find((o) => o.type === W + 'wanne');
  const kind = P.Sim.findChar(S, 'kind'), papa = P.Sim.findChar(S, 'papa');
  const zahl = (t) => S.objects.filter((o) => o.type === t).length + S.chars.filter((c) => c.item === t).length;
  // zwei Enten (Figur auf die Wanne gezogen, von selbst hingegangen), dann Schaumbad aus der Hand
  assert.ok(P.Sim.give(S, kind, W + 'quietscheente'));
  assert.strictEqual(typ(g, W + 'wanne').receive(S, w, kind), false);
  assert.ok(P.Sim.give(S, papa, W + 'quietscheente'));
  P.R.actions[W + 'badespass'].arrive(S, papa, { obj: w.id });
  assert.strictEqual(w.state.ente, 2, 'zwei Enten schwimmen');
  assert.ok(P.Sim.give(S, kind, W + 'schaumbad'));
  typ(g, W + 'wanne').receive(S, w, kind);
  assert.strictEqual(kind.item, null);
  assert.strictEqual(w.state.schaum, 3, 'Schaumberg voll');
  const flasche = S.objects.find((o) => o.type === W + 'schaumbad');
  assert.ok(flasche, 'Flasche steht da');
  assert.ok(flasche.x >= w.x + 34 || flasche.x + 10 <= w.x, 'neben der Wanne');
  // in der Wanne mit der Flasche benutzt (itemUsed, nicht verbraucht): ebenfalls daneben
  assert.ok(P.Sim.give(S, kind, W + 'schaumbad'));
  const u0 = kind.use, m0 = kind.mode;
  kind.mode = 'use'; kind.use = { objId: w.id, slot: 0, t: 1, pose: W + 'baden' };
  P.emit('itemUsed', { S, c: kind, item: W + 'schaumbad', t: 2.5, consumed: false });
  kind.mode = m0; kind.use = u0;
  assert.strictEqual(kind.item, null);
  assert.strictEqual(zahl(W + 'schaumbad'), 2, 'beide Flaschen sind noch da');
  // Papa badet (von selbst hingegangen) mit den Enten; danach läuft das Wasser ab und beide Enten hüpfen heraus
  let warEnte = false;
  for (let i = 0; i < 120 && w.state.ente > 0; i++) { g.run(1); if (w.state.on && w.state.ente === 2) warEnte = true; }
  assert.ok(warEnte, 'solange Wasser drin ist, schwimmen sie');
  assert.strictEqual(w.state.ente, 0);
  assert.strictEqual(w.state.on, false, 'erst nach dem Bad');
  assert.strictEqual(zahl(W + 'quietscheente'), 2, 'beide Enten sind wieder da');
  // alter Spielstand mit ente = 1 in leerer Wanne: sie hüpft heraus
  w.state.on = false;
  w.state.ente = 1;
  g.run(3);
  assert.strictEqual(w.state.ente, 0);
  assert.strictEqual(zahl(W + 'quietscheente'), 3);
  g.check();
});

// ---------------------------------------------------------------------------
// dinge-5: Post
test('Post (dinge-5): Gäste holen keine Post der Familie; geht ein Gast mit Karte, kommt sie ins Album', () => {
  const g = H.game({ packs: ['post'], seed: 3 });
  const P = g.PS, S = g.S, api = P.Packs.api('post');
  const kasten = P.Sim.findObj(S, 'briefkasten'), mama = P.Sim.findChar(S, 'mama');
  const gast = P.Life.spawn(S, { stage: 'erwachsen', home: null, look: { skin: '#f6d0b1', hair: '#3b2a2a', hairStyle: 'short', outfit: 0 } },
    { loc: 'zuhause', level: 0, x: 60, reason: 'besuch' });
  assert.ok(gast && kasten);
  api.daten(S).kasten.push({ k: 'karte', m: api.motiv('wald'), f: 0 });
  const ctx = { phase: 'tag', nearest: (c, pred) => S.objects.find((o) => pred(o)) || null, chars: S.chars, objects: S.objects };
  const A = P.R.actions['post:holen'];
  assert.strictEqual(A.plan(S, gast, ctx), null, 'Gast holt keine Post');
  assert.ok(A.plan(S, mama, ctx), 'die Familie schon');
  // Gast geht mit Karte heim (Ablage): die Karte zählt im Album, der Gast hat sie nicht mehr
  assert.ok(P.Sim.give(S, gast, KARTE, { data: { m: api.motiv('leuchtturm'), f: 1 } }));
  const vorher = api.sammlung(S).leuchtturm | 0;
  assert.ok(P.Life.remove(S, gast.id, 'besuch-ende'));
  assert.strictEqual(api.sammlung(S).leuchtturm, vorher + 1);
  const rec = S.away.find((e) => e.rec.id === gast.id).rec;
  assert.strictEqual(rec.item, null);
  // die Familie behält ihre Karte (Ausflug, Ablage)
  assert.ok(P.Sim.give(S, mama, KARTE, { data: { m: api.motiv('berge'), f: 0 } }));
  assert.ok(P.Life.remove(S, 'mama', 'ausflug'));
  assert.strictEqual(S.away.find((e) => e.rec.id === 'mama').rec.item, KARTE);
  assert.ok(!api.sammlung(S).berge);
});

// ---------------------------------------------------------------------------
// wuerfel-12: Passanten am Stand
function passanten(g, n) {
  const P = g.PS, S = g.S, stand = standAufstellen(g), specs = [];
  const spawn0 = P.Life.spawn;
  P.Life.spawn = (S2, spec) => { specs.push(plain(spec)); return null; };
  try {
    for (let i = 0; i < n; i++) { stand._passantT = -99; stand._kunde = null; tippe(g, stand); }
  } finally { P.Life.spawn = spawn0; }
  return specs;
}
test('Passanten am Stand (wuerfel-12): nie graues Haar außer bei Senioren; mit Familienbuch über zufallsFigur', () => {
  const ohne = passanten(H.game({ packs: ['geld'], seed: 4 }), 400);
  assert.strictEqual(ohne.length, 400);
  for (const s of ohne) assert.deepStrictEqual(unpassend(s.stage, s.look), [], JSON.stringify(s));
  assert.ok(ohne.some((s) => s.stage === 'senior' && grau(s.look.hair)), 'Senioren dürfen grau sein');
  const mit = passanten(H.game({ packs: ['geld', 'familien-editor', 'grosseltern', 'verkleiden'], seed: 5 }), 400);
  for (const s of mit) {
    assert.deepStrictEqual(unpassend(s.stage, s.look), [], JSON.stringify(s));
    assert.ok(s.look.geschlecht === 'w' || s.look.geschlecht === 'm', 'Würfel des Familienbuchs');
  }
});

// ---------------------------------------------------------------------------
// wuerfel-6 und Welle A: besuch würfelt über das Familienbuch
test('Besuch (wuerfel-6): Gäste über zufallsFigur (Stufe und Mädchen/Junge bleiben), sonst passender Rückfall', () => {
  const PACKS = ['besuch', 'familien-editor', 'grosseltern', 'verkleiden'];
  const g = H.game({ packs: PACKS, seed: 6 });
  const P = g.PS, S = g.S, b = P.Packs.api('besuch');
  for (let i = 0; i < 600; i++) {
    const z = b.zufallsGast(S);
    assert.deepStrictEqual(unpassend(z.stage, z.look), [], JSON.stringify(z));
    assert.ok(z.look.geschlecht === 'w' || z.look.geschlecht === 'm');
    assert.strictEqual(z.home, null);
  }
  const fest = b.zufallsGast(S, { stage: 'teen', geschlecht: 'm' });
  assert.deepStrictEqual([fest.stage, fest.look.geschlecht], ['teen', 'm']);
  // Familienbuch antwortet mit Unsinn oder wirft: Rückfall mit den Listen (inkl. Grau und Oma-Dutt), passend zum Alter
  const api0 = P.Packs.api;
  for (const kaputt of [() => ({ look: null }), () => { throw new Error('kaputt'); }]) {
    P.Packs.api = (id) => (id === 'familien-editor' ? { zufallsFigur: kaputt } : api0(id));
    const stat = { senior: 0, grau: 0, brille: 0 };
    for (let i = 0; i < 1500; i++) {
      const st = ['baby', 'kleinkind', 'kind', 'teen', 'erwachsen', 'senior'][i % 6];
      const gs = i % 3 === 0 ? 'w' : i % 3 === 1 ? 'm' : null;
      const z = b.zufallsGast(S, { stage: st, geschlecht: gs });
      assert.strictEqual(z.stage, st);
      assert.deepStrictEqual(unpassend(st, z.look), [], JSON.stringify(z));
      if (gs) assert.strictEqual(z.look.geschlecht, gs);
      if (st === 'senior') {
        stat.senior++;
        if (grau(z.look.hair)) stat.grau++;
        if (z.look.accessories.some((a) => /brille/.test(a))) stat.brille++;
      }
    }
    assert.ok(stat.grau / stat.senior > 0.4, 'Senioren meist grau ' + JSON.stringify(stat));
    assert.ok(stat.brille > 0, 'Senioren bekommen auch eine Brille ' + JSON.stringify(stat));
  }
  P.Packs.api = api0;
  // ohne Familienbuch: ebenfalls nichts Unpassendes
  const g2 = H.game({ packs: ['besuch', 'grosseltern', 'verkleiden'], seed: 7 });
  for (let i = 0; i < 600; i++) {
    const z = g2.PS.Packs.api('besuch').zufallsGast(g2.S);
    assert.deepStrictEqual(unpassend(z.stage, z.look), [], JSON.stringify(z));
  }
  g2.run(30).check();
});

test('Nachbarn: würfeln über zufallsFigur mit Stufe und Mädchen/Junge; Rückfall passend zum Alter', () => {
  const g = H.game({ packs: ['nachbarn', 'familien-editor', 'grosseltern', 'verkleiden'], seed: 8 });
  const P = g.PS, S = g.S, n = P.Packs.api('nachbarn');
  const api0 = P.Packs.api;
  let gefragt = null;
  P.Packs.api = (id) => (id === 'familien-editor' ? { zufallsFigur: (S2, o) => { gefragt = plain(o); return api0(id).zufallsFigur(S2, o); } } : api0(id));
  const z = n.wuerfeln(S, 'teen', 'w');
  assert.deepStrictEqual(gefragt, { stage: 'teen', geschlecht: 'w' });
  assert.deepStrictEqual([z.stage, z.look.geschlecht, z.home], ['teen', 'w', 'nachbarn']);
  for (const kaputt of [() => ({ look: 'blau' }), () => { throw new Error('kaputt'); }]) {
    P.Packs.api = (id) => (id === 'familien-editor' ? { zufallsFigur: kaputt } : api0(id));
    for (let i = 0; i < 600; i++) {
      const st = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'][i % 5], gs = i % 2 ? 'w' : null;
      const f = n.wuerfeln(S, st, gs);
      assert.strictEqual(f.stage, st);
      assert.deepStrictEqual(unpassend(st, f.look), [], JSON.stringify(f));
      if (gs) assert.strictEqual(f.look.geschlecht, 'w');
    }
  }
  P.Packs.api = api0;
  for (let i = 0; i < 300; i++) {
    const st = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'][i % 5], f = n.wuerfeln(S, st);
    assert.deepStrictEqual(unpassend(st, f.look), [], JSON.stringify(f));
  }
});
