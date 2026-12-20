// Elternmenü, Abschnitt „Spiele“ (plan/05 §3): Liste, Spielen, Umbenennen, Kopie, Löschen (Papierkorb), ältere
// Stände, Neues Spiel, Sichern und Laden als Datei, Speicherstatus. Spur S3. Ohne DOM über PS.Eltern.model/spiel
// gegen eine kleine Attrappe von PS.Spiele (Schnittstelle plan/05 §4.5); die echte kommt aus Spur S1.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const TAG = 864e5;

// Attrappe von PS.Spiele (§4.5): n Spiele, das erste läuft. calls hält fest, was das Menü aufgerufen hat.
function attrappe(PS, o) {
  o = o || {};
  const jetzt = Date.now(), games = [], trash = [], calls = [];
  let nr = 0, exportiert = o.exportiert || null;
  const meta = (name, x) => Object.assign({ id: 'g' + (++nr), name, bild: null, erstellt: jetzt, gespielt: jetzt - nr * 1000,
    tag: nr + 2, figuren: [], anzahl: nr === 2 ? 1 : 4, groesse: 1000 }, x);
  const find = (id) => games.find((g) => g.id === id);
  for (let i = 0; i < (o.n || 3); i++) games.push(meta('Spiel ' + (i + 1)));
  let aktiv = games[0].id;
  const P = {
    calls,
    list: () => games.slice().sort((a, b) => b.gespielt - a.gespielt),
    activeId: () => aktiv,
    canCreate: () => games.length < 6,
    play: async (id) => { calls.push(['play', id]); aktiv = id; return {}; },
    playNew: o.playNew || (async () => { calls.push(['playNew']); const g = meta('Neu', { gespielt: Date.now() + 1 }); games.push(g); aktiv = g.id; return {}; }),
    rename: async (id, name) => { calls.push(['rename', id, name]); find(id).name = name; },
    duplicate: async (id) => { const g = meta(find(id).name + ' (Kopie)'); games.push(g); return g.id; },
    remove: async (id) => { calls.push(['remove', id]); trash.push(Object.assign(games.splice(games.indexOf(find(id)), 1)[0], { geloescht: Date.now() })); },
    trash: async () => trash.slice(),
    restoreTrash: async (id) => { calls.push(['restoreTrash', id]); const g = trash.splice(trash.findIndex((t) => t.id === id), 1)[0]; delete g.geloescht; games.push(g); },
    purge: async (id) => { calls.push(['purge', id]); trash.splice(trash.findIndex((t) => t.id === id), 1); },
    generations: async () => [{ gen: 'jetzt', t: jetzt, tag: 5 }, { gen: 'ring.0', t: jetzt - 6e5, tag: 4, bild: 'data:image/png;base64,AA' },
      { gen: 'tag.2026-12-18', t: jetzt - 2 * TAG, tag: 3 }],
    restore: async (id, gen) => { calls.push(['restore', id, gen]); return { wiederhergestellt: gen }; },
    exportAll: async () => '{"spiel":"puppenstube-sammlung","v":1,"spiele":[]}',
    importText: o.importText || (async () => ({ neu: [], abgelehnt: 0 })),
    markExported: () => { calls.push(['markExported']); exportiert = Date.now(); },
    lastExport: () => exportiert,
    persisted: async () => (o.persisted !== undefined ? o.persisted : true),
    estimate: async () => (o.estimate !== undefined ? o.estimate : { usage: 1.5e6, quota: 2e9 }),
    backend: () => o.backend || 'idb',
    adopt: (S) => calls.push(['adopt', S]),
    _games: games, meta,
  };
  PS.Spiele = P;
  return P;
}

async function menue(o) {
  const PS = H.load();
  PS.U.seed(1);
  PS.state = PS.Sim.newState();
  const P = attrappe(PS, o);
  await PS.Eltern.refresh();
  return { PS, P, sp: () => PS.Eltern.model().spiele };
}
const plain = (x) => JSON.parse(JSON.stringify(x));
const labels = (bs) => plain(bs.map((b) => b.label));

test('Abschnitt Spiele: Liste mit Name, Spieltag, Figuren, zuletzt gespielt; laufendes Spiel markiert; je Spiel fünf Knöpfe', async () => {
  const { PS, sp } = await menue();
  const m = sp();
  assert.deepStrictEqual(plain(m.games.map((g) => [g.id, g.name, g.aktiv])), [['g1', 'Spiel 1', true], ['g2', 'Spiel 2', false], ['g3', 'Spiel 3', false]]);
  assert.match(m.games[0].text, /^Läuft gerade \(löschen erst, wenn ein anderes läuft\) · Spieltag 3 · 4 Figuren · zuletzt gespielt (heute|gestern), \d\d:\d\d Uhr$/);
  assert.match(m.games[1].text, /^Spieltag 4 · eine Figur · /);
  assert.deepStrictEqual(labels(m.games[0].buttons), ['Weiterspielen', 'Umbenennen', 'Kopieren', 'Ältere Stände', 'Löschen']);
  assert.deepStrictEqual(labels(m.games[1].buttons), ['Spielen', 'Umbenennen', 'Kopieren', 'Ältere Stände', 'Löschen']);
  assert.ok(m.games[1].buttons[0].primary && m.games[1].buttons[4].danger);
  assert.ok(m.games[0].buttons[4].off && !m.games[1].buttons[4].off, 'Löschen beim laufenden Spiel aus');
  assert.strictEqual(m.games[0].bild, null);
  assert.deepStrictEqual(plain(m.neu), { a: 'neu', label: 'Neues Spiel', armed: false });
  assert.deepStrictEqual(labels(m.datei), ['Alle Spiele als Datei sichern', 'Aus Datei laden']);
  assert.deepStrictEqual(plain(m.trash), []);
  // die alten Einträge sind im Abschnitt aufgegangen
  const ids = PS.Eltern.model().items.map((i) => i.id);
  for (const alt of ['kern:neu', 'kern:sichern', 'kern:laden']) assert.ok(!ids.includes(alt), alt);
  assert.strictEqual(await PS.Eltern.spiel('gibtsnicht|g1'), null);
  delete PS.Spiele;
  assert.strictEqual(PS.Eltern.model().spiele, null, 'ohne PS.Spiele kein Abschnitt');
  assert.strictEqual(await PS.Eltern.spiel('neu'), null);
});

test('Spielen: lädt das Spiel und schließt das Menü; das laufende nur weiterspielen', async () => {
  const { PS, P } = await menue();
  assert.strictEqual(await PS.Eltern.spiel('spielen|g1'), '');
  assert.deepStrictEqual(plain(P.calls), [], 'laufendes Spiel: nichts laden');
  assert.strictEqual(await PS.Eltern.spiel('spielen|g3'), '');
  assert.deepStrictEqual(plain(P.calls), [['play', 'g3']]);
  assert.strictEqual(P.activeId(), 'g3');
});

test('Löschen: zwei Tipps, dann Papierkorb; das laufende Spiel nicht; Papierkorb: Zurückholen und Endgültig löschen (zwei Tipps)', async () => {
  const { PS, P, sp } = await menue();
  assert.match(await PS.Eltern.spiel('loeschen|g1'), /laufende Spiel lässt sich nicht löschen/);
  assert.ok(!sp().games[0].buttons[4].armed, 'nicht scharf');
  assert.strictEqual(await PS.Eltern.spiel('loeschen|g2'), 'Es kommt 30 Tage in den Papierkorb und lässt sich von dort zurückholen.');
  const b = sp().games[1].buttons[4];
  assert.ok(b.armed && b.label === 'Wirklich löschen? Noch einmal tippen', 'die Rückfrage steht im Knopf');
  assert.deepStrictEqual(plain(P.calls), [], 'erst nach dem zweiten Tipp');
  // ein anderer Knopf entschärft
  await PS.Eltern.spiel('name|g3');
  assert.ok(!sp().games[1].buttons[4].armed);
  await PS.Eltern.spiel('name|g3');
  await PS.Eltern.spiel('loeschen|g2');
  assert.strictEqual(await PS.Eltern.spiel('loeschen|g2'), '„Spiel 2“ liegt jetzt 30 Tage im Papierkorb.');
  let m = sp();
  assert.deepStrictEqual(plain(m.games.map((g) => g.id)), ['g1', 'g3']);
  assert.deepStrictEqual(plain(m.trash.map((t) => [t.id, t.name, labels(t.buttons)])), [['g2', 'Spiel 2', ['Zurückholen', 'Endgültig löschen']]]);
  assert.match(m.trash[0].text, /^gelöscht heute, \d\d:\d\d Uhr, nach 30 Tagen ist es ganz weg$/);
  assert.strictEqual(await PS.Eltern.spiel('holen|g2'), '„Spiel 2“ ist wieder da.');
  assert.deepStrictEqual(plain(sp().games.map((g) => g.id).sort()), ['g1', 'g2', 'g3']);
  // endgültig: zwei Tipps
  await PS.Eltern.spiel('loeschen|g3');
  await PS.Eltern.spiel('loeschen|g3');
  assert.strictEqual(await PS.Eltern.spiel('weg|g3'), 'Danach lässt es sich nicht mehr zurückholen.');
  assert.strictEqual(sp().trash[0].buttons[1].label, 'Endgültig löschen? Noch einmal tippen');
  assert.ok(sp().trash[0].buttons[1].armed);
  assert.ok(!P.calls.some((c) => c[0] === 'purge'));
  assert.strictEqual(await PS.Eltern.spiel('weg|g3'), '„Spiel 3“ ist endgültig gelöscht.');
  assert.deepStrictEqual(plain(sp().trash), []);
  assert.deepStrictEqual(plain(P.calls.map((c) => c[0])), ['remove', 'restoreTrash', 'remove', 'purge']);
});

test('Ältere Stände: Zeit, Spieltag, Bild (ohne „jetzt“); Wiederherstellen nach zwei Tipps, beim laufenden Spiel übernommen', async () => {
  const { PS, P, sp } = await menue();
  assert.strictEqual(sp().games[1].gens, null, 'zu');
  assert.strictEqual(await PS.Eltern.spiel('staende|g2'), '');
  const gens = sp().games[1].gens;
  assert.deepStrictEqual(plain(gens.map((g) => [g.gen, g.bild])), [['ring.0', 'data:image/png;base64,AA'], ['tag.2026-12-18', null]]);
  assert.match(gens[0].text, /^(heute|gestern), \d\d:\d\d Uhr · Spieltag 4$/);
  assert.match(gens[1].text, /^\d{1,2}\.\d{1,2}\.\d{4}, \d\d:\d\d Uhr · Spieltag 3$/);
  assert.strictEqual(await PS.Eltern.spiel('stand|g2|ring.0'), 'Der jetzige Stand bleibt als älterer Stand erhalten.');
  assert.strictEqual(sp().games[1].gens[0].buttons[0].label, 'Diesen Stand wiederherstellen? Noch einmal tippen');
  assert.ok(sp().games[1].gens[0].buttons[0].armed);
  assert.match(await PS.Eltern.spiel('stand|g2|ring.0'), /^Wiederhergestellt\./);
  assert.deepStrictEqual(plain(P.calls), [['restore', 'g2', 'ring.0']], 'anderes Spiel: nicht übernehmen');
  // laufendes Spiel: der wiederhergestellte Stand wird übernommen (PS.Spiele.adopt)
  await PS.Eltern.spiel('staende|g1');
  assert.strictEqual(sp().games[1].gens, null, 'nur eine Liste offen');
  await PS.Eltern.spiel('stand|g1|tag.2026-12-18');
  await PS.Eltern.spiel('stand|g1|tag.2026-12-18');
  assert.deepStrictEqual(plain(P.calls.slice(1)), [['restore', 'g1', 'tag.2026-12-18'], ['adopt', { wiederhergestellt: 'tag.2026-12-18' }]]);
  await PS.Eltern.spiel('staende|g1');
  assert.strictEqual(sp().games[0].gens, null, 'zweiter Tipp schließt');
});

test('Neues Spiel: ein Tipp, zusätzliches Spiel; bei 6 Spielen aus mit Grund (auch Kopie und Zurückholen)', async () => {
  const { PS, P, sp } = await menue({ n: 5 });
  assert.strictEqual(await PS.Eltern.spiel('neu'), 'Neues Spiel angelegt, es läuft jetzt.');
  assert.deepStrictEqual(plain(P.calls), [['playNew']]);
  const m = sp();
  assert.strictEqual(m.games.length, 6);
  assert.strictEqual(m.games[0].name, 'Neu');
  assert.ok(m.games[0].aktiv);
  assert.strictEqual(m.neu.off, 'Mehr als 6 Spiele gehen nicht. Erst ein Spiel löschen.');
  assert.strictEqual(await PS.Eltern.spiel('neu'), m.neu.off);
  assert.strictEqual(await PS.Eltern.spiel('kopie|g2'), m.neu.off);
  assert.strictEqual(P.calls.length, 1, 'nichts angelegt');
  await PS.Eltern.spiel('loeschen|g2');
  await PS.Eltern.spiel('loeschen|g2');
  assert.strictEqual(sp().neu.off, undefined, 'wieder Platz');
  assert.strictEqual(await PS.Eltern.spiel('kopie|g3'), 'Kopie angelegt: „Spiel 3 (Kopie)“.');
  assert.strictEqual(await PS.Eltern.spiel('holen|g2'), 'Mehr als 6 Spiele gehen nicht. Erst ein Spiel löschen.');
});

test('Neues Spiel mit dem echten PS.Spiele (Arbeitsspeicher): Zustand, Ansicht und Bedienung zurück, das alte Spiel bleibt', async () => {
  const PS = H.load();
  PS.U.seed(1);
  await PS.Spiele.ready({ speicher: 'mem' });
  const alt = await PS.Spiele.create({ name: 'Erstes' });
  PS.Spiele.adopt(alt.S);
  const S = PS.state;
  PS.Sim.findChar(S, 'mama').x = 400;
  PS.UI.panel.open({ id: 'x', tabs: [{ icon: 'house', items: [] }] });
  assert.strictEqual(await PS.Eltern.spiel('neu'), 'Neues Spiel angelegt, es läuft jetzt.');
  assert.notStrictEqual(PS.state, S);
  assert.strictEqual(PS.Sim.findChar(PS.state, 'mama').x, 90);
  assert.ok(!PS.UI.panel.isOpen());
  assert.strictEqual(PS.Spiele.list().length, 2);
  assert.notStrictEqual(PS.Spiele.activeId(), alt.id);
  // zurück zum ersten: es hat den Stand von vor dem Wechsel
  assert.strictEqual(await PS.Eltern.spiel('spielen|' + alt.id), '');
  assert.strictEqual(PS.Spiele.activeId(), alt.id);
  assert.strictEqual(PS.Sim.findChar(PS.state, 'mama').x, 400);
});

test('Umbenennen: Eingabe auf und zu, neuer Name gespeichert, leerer Name abgelehnt', async () => {
  const { PS, P, sp } = await menue();
  assert.strictEqual(await PS.Eltern.spiel('name|g2'), '');
  assert.ok(sp().games[1].edit && !sp().games[0].edit);
  assert.strictEqual(await PS.Eltern.spiel('nennen|g2', '   '), 'Bitte einen Namen eingeben.');
  assert.ok(sp().games[1].edit, 'bleibt offen');
  assert.strictEqual(await PS.Eltern.spiel('nennen|g2', '  Omas Haus  '), 'Umbenannt in „Omas Haus“.');
  assert.deepStrictEqual(plain(P.calls), [['rename', 'g2', 'Omas Haus']]);
  assert.strictEqual(sp().games[1].name, 'Omas Haus');
  assert.ok(!sp().games[1].edit, 'zu');
});

test('Sichern: exportAll als puppenstube-spiele-<Datum>.json, danach markExported; ohne Browser kein Merker', async () => {
  const { PS, P, sp } = await menue();
  assert.strictEqual(await PS.Eltern.spiel('export'), 'Sichern geht nur im Browser.');
  assert.ok(!P.calls.length, 'ohne Datei kein Merker');
  const got = [];
  PS.Eltern.saveFile = (name, text) => { got.push([name, text]); return true; };
  const r = await PS.Eltern.spiel('export');
  assert.strictEqual(got.length, 1);
  assert.match(got[0][0], /^puppenstube-spiele-\d{4}-\d\d-\d\d\.json$/);
  assert.strictEqual(JSON.parse(got[0][1]).spiel, 'puppenstube-sammlung');
  assert.strictEqual(r, 'Sicherung übergeben: ' + got[0][0] + '. Bitte nachsehen, ob sie bei den Downloads bzw. in „Dateien“ angekommen ist.');
  const d = new Date();
  assert.ok(got[0][0].indexOf(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')) > 0, 'Datum nach der Uhr des Geräts');
  assert.deepStrictEqual(plain(P.calls), [['markExported']]);
  assert.strictEqual(sp().status[2], 'Letzte Sicherung als Datei: heute');
  assert.strictEqual(sp().erinnern, null);
  assert.strictEqual(await PS.Eltern.spiel('import'), 'Laden geht nur im Browser.');
});

test('Laden aus Datei: neue Spiele mit Namen, was nicht passte, unbrauchbare und kaputte Dateien', async () => {
  let P;
  const imp = async (text) => {          // Attrappe: null = unbrauchbarer Stand, mehr als 6 passen nicht
    if (text === 'kaputt') throw new Error('Das ist kein Puppenstube-Spielstand.');
    const neu = [];
    let abgelehnt = 0;
    for (const name of JSON.parse(text)) {
      if (name === null || P._games.length >= 6) abgelehnt++;
      else { const g = P.meta(name); P._games.push(g); neu.push(g.id); }
    }
    return { neu, abgelehnt };
  };
  const m = await menue({ n: 4, importText: imp });
  P = m.P;
  const E = m.PS.Eltern;
  assert.strictEqual(await E.importText('["Alt"]'), 'Ein Spiel aus der Datei angelegt: „Alt“.');
  assert.strictEqual(await E.importText('["Bauernhof", "Schloss", "Zoo"]'), 'Ein Spiel aus der Datei angelegt: „Bauernhof“. ' +
    '2 Spiele passten nicht mehr hinein (höchstens 6). Erst Spiele löschen, dann noch einmal laden (schon geladene werden übersprungen).');
  assert.deepStrictEqual(plain(m.sp().games.map((g) => g.name).filter((n) => !/^Spiel/.test(n)).sort()), ['Alt', 'Bauernhof']);
  assert.strictEqual(await E.importText('kaputt'), 'Die Datei ließ sich nicht laden: Das ist kein Puppenstube-Spielstand.');
  P._games.splice(0, 3);
  assert.strictEqual(await E.importText('[null, null]'), 'Aus der Datei wurde kein Spiel angelegt. 2 Spiele waren unbrauchbar.');
  assert.strictEqual(await E.importText('[null, "Wald", "See"]'), '2 Spiele aus der Datei angelegt: „Wald“, „See“. Ein Spiel war unbrauchbar.');
});

test('Speicherstatus: dauerhaft ja/nein mit Hinweis, belegt, Speicherort, letzte Sicherung, Erinnerung nach 14 Tagen', async () => {
  let { sp } = await menue();
  assert.deepStrictEqual(plain(sp().status), ['Dauerhaft gespeichert: ja', 'Belegt: 1,5 MB von 2,0 GB · Speicher: Browser-Datenbank',
    'Letzte Sicherung als Datei: noch nie']);
  assert.match(sp().erinnern, /^Tipp: Ab und zu alle Spiele als Datei sichern/);
  ({ sp } = await menue({ persisted: false, estimate: null, backend: 'ls', exportiert: Date.now() - 20 * TAG }));
  assert.deepStrictEqual(plain(sp().status), ['Dauerhaft gespeichert: nein. Für sicheres Speichern die Puppenstube zum Home-Bildschirm hinzufügen.',
    'Belegt: unbekannt · Speicher: einfacher Browser-Speicher (wenig Platz)', 'Letzte Sicherung als Datei: vor 20 Tagen']);
  assert.ok(sp().erinnern, 'nach 14 Tagen erinnern');
  ({ sp } = await menue({ persisted: null, exportiert: Date.now() - 3 * TAG }));
  assert.match(sp().status[0], /^Dauerhaft gespeichert: unbekannt\. Für sicheres/);
  assert.strictEqual(sp().status[2], 'Letzte Sicherung als Datei: vor 3 Tagen');
  assert.strictEqual(sp().erinnern, null);
});
