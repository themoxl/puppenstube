'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const ID = 'nachbarsleben', LINA = ID + ':lina', NOAH = ID + ':noah', MARA = ID + ':mara';
const plain = (x) => JSON.parse(JSON.stringify(x));
function game(packs = [], advanced = true) {
  const g = H.game({ packs: [ID].concat(packs), strict: true, seed: 12 });
  if (advanced) assert.equal(g.PS.Haushalt.setModus(g.S, 'lebensgeschichte'), true);
  return g;
}
const api = (g) => g.PS.Packs.api(ID);
const by = (g, id) => g.PS.Haushalt.person(g.S, id);
const visit = (g, id = LINA, loc = 'zuhause') => api(g).gast(g.S, id, loc);
function event(g, c, art, other) { g.PS.emit('lebensabschnitt', { S: g.S, c, art, other }); }

test('alte Puppenstube bleibt ohne Quartiergäste oder Lebensbuch; Umschalten bewahrt Daten', () => {
  const g = game(['familien-editor', 'stadt'], false), { PS, S } = g, a = api(g);
  assert.equal(visit(g), null);
  event(g, by(g, 'mama'), 'hochzeit', 'papa');
  assert.equal(a.erinnerungen(S).length, 0);
  assert.equal(a.familienbuchReiter(S).length, 0);
  assert.equal(a.oeffnen(S), false);
  assert.equal(a.waehleAbschnitt(S, 'haus'), false);
  PS.Haushalt.setModus(S, 'lebensgeschichte');
  assert.ok(a.waehleAbschnitt(S, 'haus'));
  event(g, by(g, 'mama'), 'zimmer', 'zuhause');
  const c = visit(g); assert.ok(c);
  assert.ok(a.oeffnen(S));
  PS.Haushalt.setModus(S, 'puppenstube');
  assert.equal(PS.UI.panel.isOpen(ID + ':buch'), false);
  assert.equal(S.chars.some((c) => c.id === LINA), false);
  assert.equal(a.familienbuchReiter(S).length, 0);
  assert.equal(a.erinnerungen(S).length, 1);
  assert.equal(a.abschnitt(S), 'haus');
  const r = g.roundtrip();
  assert.equal(api(r).gast(r.S, LINA, 'zuhause'), null);
  r.PS.Haushalt.setModus(r.S, 'lebensgeschichte');
  assert.equal(visit(r).id, LINA);
  assert.equal(api(r).abschnitt(r.S), 'haus');
  r.check();
});

test('eigene Quartierhaushalte mit stabilen Figuren-IDs, Beziehungen und Gästen nach Laden', () => {
  let g = game(['nachbarn', 'stadt']), { PS, S } = g;
  const houses = api(g).kontakte(S);
  assert.equal(houses.length, 3);
  assert.deepEqual(plain(houses.slice(1).map((h) => h.bewohner.map((c) => c.id))), [[LINA, NOAH], [MARA, ID + ':sam']]);
  const c = visit(g), d = visit(g, NOAH);
  assert.equal(c.home, null);
  assert.equal(d.home, null);
  assert.equal(visit(g, MARA), null, 'nicht mehr als zwei Quartiergäste');
  assert.equal(visit(g, LINA, 'stadt'), c, 'keine Verdoppelung oder Teleportation');
  assert.equal(c.loc, 'zuhause');
  const m = by(g, 'mama'); PS.Life.bump(S, m, c, 64);
  assert.ok(PS.Life.remove(S, c.id, 'heimweg'));
  assert.equal(S.away.find((e) => e.rec.id === c.id).reason, ID, 'fester Gast bleibt archiviert');
  g = g.roundtrip(); PS = g.PS; S = g.S;
  const back = visit(g, LINA, 'stadt');
  assert.equal(back.loc, 'stadt');
  assert.equal(PS.Life.rel(S, by(g, 'mama'), back), 64);
  assert.equal(back.name, 'Lina');
  assert.equal(S.chars.filter((p) => p.id === LINA).length, 1);
  assert.ok(!S.away.some((e) => e.rec.id === LINA));
  g.check();
});

test('Stadtbegegnung nur bei dort befindlichem eigenen Bewohner, nicht täglich mehrfach', () => {
  const g = game(['stadt']), { PS, S } = g, a = api(g);
  assert.equal(a.begegnung(S, 'stadt'), null);
  const m = by(g, 'mama');
  assert.ok(PS.Loc.travel(S, m, 'stadt', { fromUser: true }));
  PS.UI.showLocation('stadt', { instant: true });
  for (let i = 0; i < 80 && !S.chars.some((c) => c.id.startsWith(ID + ':')); i++) g.run(0.5);
  const first = S.chars.find((c) => c.id.startsWith(ID + ':'));
  assert.ok(first); assert.equal(first.loc, 'stadt');
  assert.ok(PS.Life.remove(S, first.id, ID));
  assert.equal(a.begegnung(S, 'stadt'), null);
  S.day++;
  const next = a.begegnung(S, 'stadt');
  assert.ok(next); assert.notEqual(next.id, first.id);
  g.check();
});

test('Kapazitätsreserve für andere Spielsysteme; keine Gastverdrängung bei voller Ablage', () => {
  const g = game(), { PS, S } = g;
  const c = visit(g); assert.ok(c);
  for (let i = 0; i < PS.LIMITS.away; i++) {
    const guest = PS.Life.spawn(S, { id: 'gast' + i, stage: 'erwachsen', home: null }, { loc: 'zuhause' });
    assert.ok(guest); assert.ok(PS.Life.remove(S, guest.id, 'heimweg'));
  }
  assert.equal(visit(g, NOAH), null);
  const before = plain(S.away);
  PS.Haushalt.setModus(S, 'puppenstube');
  assert.equal(api(g).heimweg(S, c.id), false);
  assert.deepEqual(plain(S.away), before);
  assert.ok(S.chars.some((p) => p.id === c.id));
  g.check();
});

test('echte Nachbarhauswahl respektiert leer; neue Quartierkontakte erzeugen keinen weiteren Ort', () => {
  const g = game(['nachbarn']), { PS, S } = g, n = PS.Packs.api('nachbarn');
  assert.ok(n.waehlen(S, 'leer'));
  const before = Object.keys(PS.R.locations).length;
  assert.ok(visit(g));
  assert.equal(n.wahl(S), 'leer');
  assert.equal(PS.Haushalt.bewohner(S, 'nachbarn').length, 0);
  assert.equal(Object.keys(PS.R.locations).length, before);
  assert.equal(api(g).gast(S, NOAH, 'nicht-vorhanden'), null);
  g.check();
});

test('Lebensbuch übernimmt echte Ereignisse und strukturierte Kurskennungen, begrenzt und ohne Duplikate', () => {
  let g = game(), { PS, S } = g;
  const c = by(g, 'mama'), kid = by(g, 'kind');
  PS.emit('party:geburtstag', { S, c: kid });
  event(g, c, 'kursabschluss', { kurs: 'kunst', titel: 'Kunst-AG' });
  event(g, c, 'kursabschluss', { kurs: 'kunst', titel: 'Kunst-AG' });
  event(g, c, 'kursabschluss', { kurs: 'sport', titel: 'Sport-AG' });
  event(g, c, 'geschaeft', { id: 'laden' });
  event(g, c, 'hobby', { hobby: 'malen', titel: 'Malen', stufe: 1 });
  event(g, c, 'hobby', { hobby: 'malen', titel: 'Malen', stufe: 2 });
  assert.deepEqual(plain(api(g).erinnerungen(S).map((m) => [m.art, m.other])), [['geburtstag', null], ['kursabschluss', 'kunst'], ['kursabschluss', 'sport'], ['geschaeft', 'laden'], ['hobby', 'malen:1'], ['hobby', 'malen:2']]);
  PS.emit('charStageChanged', { S, c: kid, from: 'kind', to: 'teen' });
  const friend = visit(g); PS.Life.bump(S, c, friend, 70);
  assert.ok(api(g).erinnerungen(S).some((m) => m.art === 'freundschaft' && m.other === friend.id));
  assert.ok(api(g).erinnerungen(S).some((m) => m.art === 'wachsen' && m.other === 'teen'));
  assert.ok(api(g).waehleAbschnitt(S, 'lernen'));
  for (let i = 0; i < 80; i++) event(g, c, 'beispiel', 'detail' + i);
  assert.equal(api(g).erinnerungen(S).length, 64);
  const before = plain(api(g).erinnerungen(S));
  g = g.roundtrip();
  assert.deepEqual(plain(api(g).erinnerungen(g.S)), before);
  assert.equal(api(g).abschnitt(g.S), 'lernen');
  assert.ok(api(g).waehleAbschnitt(g.S, 'lernen'));
  assert.equal(api(g).abschnitt(g.S), null, 'freiwillig, auch wieder abwählbar');
  g.check();
});

test('Stammbaum nutzt explizite Eltern, Kinder und Partner auch aus Ablage; WG ist keine Verwandtschaft', () => {
  const g = game(), { PS, S } = g, a = api(g);
  const kid = by(g, 'kind'), m = by(g, 'mama'), p = by(g, 'papa');
  const wg = PS.Life.spawn(S, { stage: 'erwachsen', home: 'zuhause' }, { loc: 'zuhause' });
  assert.ok(wg); assert.ok(PS.Life.remove(S, p.id, 'arbeit'));
  assert.deepEqual(plain(a.stammbaum(S, kid.id).eltern.map((p) => p.id)), [m.id, p.id]);
  assert.equal(a.stammbaum(S, m.id).partner.id, p.id);
  assert.deepEqual(plain(a.stammbaum(S, m.id).kinder.map((p) => p.id)), [kid.id]);
  assert.equal(a.stammbaum(S, wg.id).eltern.length, 0);
  assert.equal(a.stammbaum(S, wg.id).partner, null);
  g.check();
});

test('echte Familienbuch-Eingabe: Reiter, Kontakt-Einladung, Kapitelwahl und Bildtafeln', () => {
  const g = game(['familien-editor']), { PS, S } = g, a = api(g);
  PS.state = S;
  const ctx = PS.Debug.countingContext();
  PS.UI.draw(ctx, S, H.VIEW);
  const tap = (x, y) => { PS.UI.input.down(x, y); PS.UI.input.up(x, y); };
  const b = PS.UI.layout().buttons.find((b) => b.id === 'familien-editor:buch');
  assert.ok(b); tap(b.x + 8, b.y + 8); PS.UI.update(0.5);
  const tabs = PS.Packs.api('familien-editor').buchTafel(S).tabs;
  const contacts = tabs.findIndex((t) => t.icon === ID + ':freunde');
  const chapters = tabs.findIndex((t) => t.icon === ID + ':stapel');
  const tab = (i) => { const p = PS.UI.layout().panel; tap(p.tabsX + i * 20 + 8, p.tabY + 8); };
  const tile = (i) => { const p = PS.UI.layout().panel; tap(p.tilesX + (i % p.cols) * 50 + 24, p.tileY + Math.floor(i / p.cols) * 46 + 22); };
  tab(contacts); assert.equal(PS.UI.panel.state().tab, contacts);
  tile(0); assert.ok(by(g, LINA)); assert.equal(PS.UI.panel.isOpen(), false);
  tap(b.x + 8, b.y + 8); PS.UI.update(0.5); tab(chapters); tile(2);
  assert.equal(a.abschnitt(S), 'lernen');
  assert.ok(PS.UI.panel.isOpen('familien-editor:tafel'));
  PS.Art.begin(ctx, H.VIEW);
  for (const t of a.familienbuchReiter(S)) for (const it of t.items) it.draw(PS.Art, 10, 10, 48, 44);
  assert.ok(ctx.counts.fillRect + ctx.counts.drawImage > 0);
  assert.equal(ctx.counts.nan || 0, 0);
  assert.deepEqual(plain(PS.Packs.errors()), []);
  g.check();
});

test('ohne Familieneditor bleibt ein Elternmenü-Eingang; fehlende Stadt und Nachbarn sind sicher', () => {
  const g = game(), { PS, S } = g;
  assert.equal(PS.Eltern.act(ID + ':oeffnen'), '');
  assert.ok(PS.UI.panel.isOpen(ID + ':buch'));
  assert.equal(visit(g, LINA, 'stadt'), null);
  assert.equal(api(g).kontakte(S).length, 2);
  assert.ok(visit(g));
  g.check();
});

test('sichtbarer Heimweg prüft den Ablageplatz noch bei Ankunft und winkt ohne Verdrängung', () => {
  const g = game(), { PS, S } = g, a = api(g);
  const c = visit(g); assert.ok(c);
  PS.UI.showLocation('zuhause', { instant: true });
  assert.ok(a.heimweg(S, c.id));
  // Während sie zur Tür läuft, füllen andere Packs die Ablage.
  for (let i = 0; i < PS.LIMITS.away; i++) {
    const guest = PS.Life.spawn(S, { id: 'gast' + i, stage: 'erwachsen', home: null }, { loc: 'zuhause' });
    assert.ok(PS.Life.remove(S, guest.id, 'heimweg'));
  }
  const before = plain(S.away);
  g.run(5);
  assert.ok(S.chars.includes(c));
  assert.deepEqual(plain(S.away), before);
  // Ein frei gewordener Platz erlaubt den echten Heimweg.
  assert.ok(PS.Life.recall(S, 'gast0'));
  for (let i = 0; i < 40 && S.chars.includes(c); i++) { a.heimweg(S, c.id); g.run(0.5); }
  assert.equal(S.chars.includes(c), false);
  assert.ok(S.away.some((e) => e.rec.id === c.id && e.reason === ID));
  assert.ok(S.away.some((e) => e.rec.id === 'gast1'));
  g.check();
});

test('Lebensbuch kann Erinnerungsort und freien Kapitel-Wegweiser tatsächlich öffnen', () => {
  const g = game(['stadt']), { PS, S } = g, a = api(g);
  event(g, by(g, 'mama'), 'hochzeit', 'papa');
  const mem = a.familienbuchReiter(S)[2].items[0];
  assert.ok(mem.tap(S)); assert.ok(PS.UI.panel.isOpen(ID + ':erinnerung'));
  assert.ok(a.waehleAbschnitt(S, 'freunde'));
  const ch = a.familienbuchReiter(S)[3].items.find((it) => it.id === ID + ':kapitelweg');
  assert.ok(ch.tap(S)); assert.ok(PS.UI.panel.isOpen(ID + ':buch'));
  assert.equal(PS.UI.panel.state().tab, 0);
  g.check();
});
