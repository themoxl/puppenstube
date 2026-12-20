// „Familie gründen“ im Kern (plan/06 §3, Spur T2): newState({ familie: 'leer' }) (leeres Haus, kein Tier, Sim und
// Spielstand ohne Figuren), Hausfarbe im Spielstand (grundhaus, Themenfarbe 'dach' beim Zeichnen) und
// PS.Spiele.playNew({ gruenden: true }): Entwurf wird nie gespeichert, Abbrechen lässt nichts zurück, der Einzug legt
// genau ein Spiel an. Das Familienbuch ist hier eine Attrappe (api.gruenden), der echte Ablauf steht in
// test/packs/familien-editor.test.js.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');
const SP = require('../helpers/speicher');

const plain = (x) => JSON.parse(JSON.stringify(x));
const T = Date.UTC(2026, 11, 19, 9, 0, 0);
// warten, bis cond() stimmt (Speicher-Attrappe antwortet asynchron)
async function bis(cond) { for (let i = 0; i < 200 && !cond(); i++) await new Promise((r) => setTimeout(r, 2)); assert.ok(cond(), 'Zeitüberschreitung'); }

test('newState({ familie: "leer" }): Haus, Garten, Platzierungen, aber keine Startfamilie und keine Katze', () => {
  const g = H.game();
  const P = g.PS, voll = P.Sim.newState(), S = P.Sim.newState({ familie: 'leer' });
  assert.strictEqual(S.chars.length, 0);
  assert.strictEqual(S.pets.length, 0);
  assert.ok(S.objects.length > 0 && S.objects.length === voll.objects.length, 'alle Platzierungen (Körbchen bleibt)');
  assert.ok(S.objects.some((o) => o.type === 'catbed'));
  assert.ok(!('_leer' in S), 'Laufzeitmerker ist wieder weg');
  assert.strictEqual(voll.chars.length, 3, 'ohne leer: Startfamilie wie bisher');
  assert.strictEqual(P.Sim.newState({ familie: 2 }).chars.length, 3);
  assert.deepStrictEqual(plain(P.Packs.errors()), []);
});

test('leeres Haus: Invarianten, 10 min Sim, Kinder-Fuzz und Spielstand hin und zurück ohne Figuren', () => {
  const g = H.game();
  g.S = g.PS.Sim.newState({ familie: 'leer' });
  g.PS.state = g.S;
  g.check().run(600).check();
  g.fuzz(120, { seed: 7, renderEvery: 10 });
  assert.strictEqual(g.S.chars.length, 0);
  g.roundtrip();
  const d = plain(g.PS.Save.serialize(g.S));
  assert.deepStrictEqual(d.chars, []);
  assert.deepStrictEqual(d.pets, []);
  const S2 = g.PS.Save.apply(d);
  assert.strictEqual(S2.chars.length, 0, 'Laden legt keine Startfamilie dazu');
  assert.strictEqual(S2.pets.length, 0, 'und keine Katze');
});

test('Hausfarbe: im Spielstand (nur wenn gewählt), überlebt Speichern/Laden, färbt beim Zeichnen das Dach des Zuhauses', () => {
  const g = H.game();
  const P = g.PS, gh = P.Packs.api('grundhaus');
  assert.strictEqual(gh.HAUSFARBEN.length, 6);
  assert.strictEqual(gh.hausfarbe(g.S), 0);
  assert.ok(!g.S.ext.grundhaus, 'Grundfarbe: kein Eintrag (alte Stände, Prüfstand-Hashes)');
  assert.strictEqual(gh.setzeHausfarbe(g.S, 9), false);
  assert.strictEqual(gh.setzeHausfarbe(g.S, 3), true);
  assert.deepStrictEqual(plain(g.S.ext.grundhaus), { hausfarbe: 3 });
  g.roundtrip();
  const S2 = P.Save.apply(plain(P.Save.serialize(g.S)));
  assert.strictEqual(gh.hausfarbe(S2), 3);
  // unbrauchbare Werte fallen auf die Grundfarbe
  const d = plain(P.Save.serialize(g.S));
  d.ext.grundhaus = { hausfarbe: 'blau' };
  assert.strictEqual(gh.hausfarbe(P.Save.apply(d)), 0);
  // Zeichnen: Zuhause → Themenfarbe dach = Hausfarbe; anderer Zustand ohne Farbe bzw. anderer Ort → zurückgenommen
  const cc = P.Debug.countingContext();
  P.Render.frame(cc, g.S, H.VIEW);
  assert.strictEqual(P.Theme.get('dach', null), gh.HAUSFARBEN[3]);
  const v0 = P.Theme.version();
  P.Render.frame(cc, g.S, H.VIEW);
  assert.strictEqual(P.Theme.version(), v0, 'je Bild nur ein Vergleich, kein neues Umfärben');
  P.Render.frame(cc, P.Sim.newState(), H.VIEW);
  assert.strictEqual(P.Theme.get('dach', null), null, 'Spiel ohne Hausfarbe: rotes Dach');
  P.Render.frame(cc, g.S, H.VIEW);
  assert.strictEqual(P.Theme.get('dach', null), gh.HAUSFARBEN[3]);
  gh.setzeHausfarbe(g.S, 0);
  assert.ok(!g.S.ext.grundhaus);
  P.Render.frame(cc, g.S, H.VIEW);
  assert.strictEqual(P.Theme.get('dach', null), null);
});

// Gerät mit IndexedDB-Attrappe; Familienbuch als Attrappe (gruenden merkt sich die Rückrufe)
async function geraet(opts) {
  const dbs = new Map(), ls = new Map();
  const PS = SP.spiel({ ls: SP.fakeLocalStorage(ls), idb: SP.fakeIndexedDB(dbs), extra: (opts && opts.extra) || [] });
  await PS.Spiele.ready({ now: () => T });
  const r = await PS.Main.prepare();
  PS.state = r.S;
  const staende = () => Array.from(dbs.get('puppenstube').stores.get('staende').keys()).sort();
  return { PS, dbs, staende };
}
function attrappe(PS) {
  const calls = [];
  const api = { gruenden(o) { calls.push(o); return true; } };
  PS.Packs.has = ((has) => (id) => id === 'familien-editor' || has(id))(PS.Packs.has);
  PS.Packs.api = ((a) => (id) => (id === 'familien-editor' ? api : a(id)))(PS.Packs.api);
  PS.Packs.call = ((c) => (id, fn, ...rest) => (id === 'familien-editor' ? fn(...rest) : c(id, fn, ...rest)))(PS.Packs.call);
  return calls;
}

test('playNew({ gruenden }): leeres Haus als Entwurf, nie gespeichert; Abbrechen lässt nichts zurück', async () => {
  const { PS, staende } = await geraet();
  const calls = attrappe(PS);
  const alt = PS.state, altId = PS.Spiele.activeId(), liste = plain(PS.Spiele.list());
  let zurueck = 0;
  const p = PS.Spiele.playNew({ gruenden: true, onCancel: () => { zurueck++; } });
  await bis(() => calls.length);
  const vorher = staende();   // das laufende Spiel wurde davor noch gesichert (wie bei jedem Wechsel)
  assert.strictEqual(calls.length, 1, 'Familienbuch-Ablauf gestartet');
  const S = calls[0].S;
  assert.strictEqual(PS.state, S, 'das leere Haus ist zu sehen');
  assert.strictEqual(S.chars.length, 0);
  assert.strictEqual(S.pets.length, 0);
  // Autosave, Notfallkopie und Vorschaubild während des Gründens schreiben nichts (auch nicht ins alte Spiel)
  assert.strictEqual(await PS.Spiele.store(S, { sofort: true }), false);
  assert.strictEqual(PS.Spiele.storeSync(S), false);
  assert.deepStrictEqual(staende(), vorher);
  calls[0].onCancel();
  assert.strictEqual(await p, null);
  assert.strictEqual(PS.state, alt, 'zurück im vorigen Spiel');
  assert.strictEqual(zurueck, 1);
  assert.strictEqual(PS.Spiele.activeId(), altId);
  assert.deepStrictEqual(plain(PS.Spiele.list()).map((m) => m.id), liste.map((m) => m.id), 'kein neues Spiel');
  assert.deepStrictEqual(plain(await PS.Spiele.trash()), [], 'nichts im Papierkorb');
  assert.deepStrictEqual(staende(), vorher, 'keine Generation');
  assert.strictEqual(await PS.Spiele.store(S, { sofort: true }), false, 'der Entwurf speichert auch später nie');
  calls[0].onCancel();   // doppelt: nichts
  assert.strictEqual(PS.state, alt);
});

test('playNew({ gruenden }): Einzug legt genau ein Spiel mit der gegründeten Familie an (Name „Familie …“)', async () => {
  const { PS, staende } = await geraet();
  const calls = attrappe(PS);
  const n0 = PS.Spiele.list().length;
  let fertig = null;
  const p = PS.Spiele.playNew({ gruenden: true, onDone: (S, id) => { fertig = id; } });
  await bis(() => calls.length);
  const S = calls[0].S;
  for (const [stage, x] of [['erwachsen', 380], ['kind', 390]]) PS.Life.spawn(S, { stage, home: 'zuhause' }, { x });
  PS.Packs.api('grundhaus').setzeHausfarbe(S, 2);
  const id = await calls[0].onDone(S, 'Familie Sonne');
  assert.strictEqual(await p, S);
  assert.strictEqual(fertig, id);
  assert.strictEqual(PS.Spiele.list().length, n0 + 1, 'genau ein neues Spiel');
  assert.strictEqual(PS.Spiele.activeId(), id);
  const m = PS.Spiele.list().find((x) => x.id === id);
  assert.strictEqual(m.name, 'Familie Sonne');
  assert.strictEqual(m.anzahl, 2);
  assert.ok(staende().indexOf(id + '/jetzt') >= 0);
  assert.strictEqual(await calls[0].onDone(S, 'nochmal'), null, 'zweiter Einzug legt nichts an');
  assert.strictEqual(PS.Spiele.list().length, n0 + 1);
  // danach speichert das neue Spiel ganz normal, geladen kommt dieselbe Familie mit Hausfarbe zurück
  S.clock = 0.5;
  assert.strictEqual(await PS.Spiele.store(S, { sofort: true }), true);
  const L = await PS.Spiele.load(id);
  assert.strictEqual(L.chars.filter((c) => c.home === 'zuhause').length, 2);
  assert.strictEqual(PS.Packs.api('grundhaus').hausfarbe(L), 2);
});

test('playNew({ gruenden }) ohne Familienbuch: wie bisher ein neues Spiel mit Startfamilie', async () => {
  const { PS } = await geraet();
  const n0 = PS.Spiele.list().length;
  const S = await PS.Spiele.playNew({ gruenden: true });
  assert.strictEqual(PS.Spiele.list().length, n0 + 1);
  assert.strictEqual(S.chars.length, 3);
});

test('playNew({ gruenden }) mit dem echten Familienbuch: Spielwechsel während des Gründens bricht still ab', async () => {
  const { PS } = await geraet({ extra: ['src/packs/51-familien-editor.js'] });
  const altId = PS.Spiele.activeId();
  const p = PS.Spiele.playNew({ gruenden: true, onCancel: () => assert.fail('kein Zurück bei einem Wechsel') });
  await bis(() => PS.UI.mode() === 'familien-editor:gruenden');
  assert.strictEqual(PS.UI.mode(), 'familien-editor:gruenden');
  const S = await PS.Spiele.play(altId);
  assert.strictEqual(await p, null);
  assert.strictEqual(PS.state, S);
  assert.strictEqual(PS.UI.mode(), null);
  assert.strictEqual(PS.Spiele.list().length, 1);
});

// QA start-1: Das Gründen hält einen Platz frei, läuft nur einmal, bekommt das Farbband seiner Hausfarbe; die Auswahl
// nimmt kein Bild vom Entwurf; das Elternmenü bietet im Entwurf keine Spielhilfen; ein Spielwechsel öffnet keinen
// Startbildschirm über dem gewählten Spiel.
test('Gründen hält einen Platz frei (Kopie scheitert nicht still am Einzug), nur eins zugleich, Band zur Hausfarbe', async () => {
  const { PS } = await geraet();
  const calls = attrappe(PS);
  for (let i = 0; i < 4; i++) await PS.Spiele.create();
  assert.strictEqual(PS.Spiele.list().length, 5);
  assert.strictEqual(PS.Spiele.canCreate(), true);
  const p = PS.Spiele.playNew({ gruenden: true });
  await bis(() => calls.length);
  assert.strictEqual(PS.Spiele.gruendet(), true);
  assert.strictEqual(PS.Spiele.istEntwurf(PS.state), true);
  assert.strictEqual(PS.Spiele.canCreate(), false, 'der letzte Platz gehört dem Einzug');
  await assert.rejects(PS.Spiele.duplicate(PS.Spiele.list()[0].id), /6 Spiele/);
  assert.strictEqual(await PS.Spiele.playNew({ gruenden: true }), null, 'kein zweites Gründen über dem ersten');
  assert.strictEqual(calls.length, 1);
  const S = calls[0].S;
  PS.Life.spawn(S, { stage: 'erwachsen', home: 'zuhause' }, { x: 380 });
  const gh = PS.Packs.api('grundhaus');
  gh.setzeHausfarbe(S, 1);   // blau
  const frei = new Set(PS.Spiele.list().map((m) => m.farbe));
  const id = await calls[0].onDone(S);
  assert.strictEqual(await p, S);
  assert.strictEqual(PS.Spiele.gruendet(), false);
  assert.strictEqual(PS.Spiele.istEntwurf(S), false);
  const m = PS.Spiele.list().find((x) => x.id === id);
  const blau = PS.Spielauswahl.farbeZu(gh.FARBTON[1]);
  assert.strictEqual(PS.Spielauswahl.farbe({ farbe: blau }), '#5b9bd5', 'blaues Dach → blaues Band');
  assert.strictEqual(m.farbe, frei.has(blau) ? m.farbe : blau, 'Band passend zum Dach, wenn frei');
  assert.strictEqual(PS.Spiele.list().length, 6);
  // Abbrechen gibt den Platz wieder frei
  const { PS: P2 } = await geraet();
  const c2 = attrappe(P2);
  const p2 = P2.Spiele.playNew({ gruenden: true });
  await bis(() => c2.length);
  assert.strictEqual(P2.Spiele.gruendet(), true);
  c2[0].onCancel();
  assert.strictEqual(await p2, null);
  assert.strictEqual(P2.Spiele.gruendet(), false);
});

test('Auswahl über dem Gründen: kein Vorschaubild vom Entwurf; Elternmenü: keine Spielhilfen, voriges Spiel „Zuletzt gespielt“', async () => {
  const { PS } = await geraet();
  const calls = attrappe(PS);
  const altId = PS.Spiele.activeId(), bild0 = PS.Spiele.list()[0].bild;
  let snaps = 0;
  const snap = PS.Spielauswahl.snapshot;
  PS.Spielauswahl.snapshot = (S) => { snaps++; return snap(S); };
  PS.Spiele.playNew({ gruenden: true });
  await bis(() => calls.length);
  snaps = 0;
  PS.Spielauswahl.open();
  assert.strictEqual(snaps, 0, 'kein Bild vom leeren Entwurfshaus');
  PS.Spielauswahl.close(true);
  assert.strictEqual(PS.Spiele.list()[0].bild, bild0);
  const m = PS.Eltern.model();
  const ids = m.items.map((x) => x.id);
  assert.ok(ids.indexOf('kern:weiter') >= 0);
  assert.ok(ids.indexOf('kern:aufraeumen') < 0, 'Möbel zurück wirkte nur auf den Entwurf');
  assert.ok(ids.indexOf('kern:kiste') < 0, 'Kram in die Spielzeugkiste wirkte nur auf den Entwurf (aufr/hd-5)');
  assert.ok(m.items.every((x) => x.pack === 'kern'), 'keine Pack-Aktionen im Entwurf: ' + ids.join(','));
  const g = m.spiele.games.find((x) => x.id === altId);
  assert.ok(/^Zuletzt gespielt/.test(g.text), g.text);
  assert.strictEqual(g.buttons[0].label, 'Spielen');
  assert.ok(m.spiele.neu.off, 'Neues Spiel ist aus');
  // „Spielen“ beim vorigen Spiel bricht das Gründen ab und führt hinein
  await PS.Eltern.spiel('spielen|' + altId);
  assert.strictEqual(PS.Spiele.gruendet(), false);
  assert.strictEqual(PS.Spiele.istEntwurf(PS.state), false);
  assert.strictEqual(PS.Spiele.activeId(), altId);
  assert.ok(PS.Eltern.model().items.some((x) => x.id === 'kern:aufraeumen'), 'im Spiel wieder alle Einträge');
});

test('Elternmenü vom Startbildschirm ohne Spiel: nur Spiele, Sicherung und Einstellungen, keine Spielhilfen fürs Starthaus', async () => {
  const PS = SP.spiel({ ls: SP.fakeLocalStorage(new Map()), idb: SP.fakeIndexedDB(new Map()) });
  await PS.Spiele.ready({ now: () => T });
  const r = await PS.Main.prepare({ titel: true });
  PS.state = r.S;
  assert.strictEqual(PS.Spiele.list().length, 0);
  assert.strictEqual(PS.Spiele.istEntwurf(PS.state), true, 'das Starthaus ist nur ein Bild');
  const m = PS.Eltern.model();
  assert.ok(m.items.some((x) => x.id === 'kern:weiter') && !m.items.some((x) => x.id === 'kern:aufraeumen'));
  assert.ok(!m.items.some((x) => x.id === 'kern:kiste'), 'keine Spielzeugkiste fürs Starthaus');
  assert.ok(m.items.every((x) => x.pack === 'kern'));
  assert.ok(m.settings.length > 0, 'Einstellungen bleiben');
  assert.ok(m.spiele && !m.spiele.neu.off, 'Neues Spiel geht');
});


test('Titel: neue Lebensgeschichte neben gespeichert vorhandener Puppenstube, Modus pro Speicherstand', async () => {
  const { PS } = await geraet({ extra: ['src/packs/51-familien-editor.js'] });
  const altId = PS.Spiele.activeId();
  assert.strictEqual(PS.Haushalt.modus(PS.state), 'puppenstube');
  assert.ok(PS.Titel.open());
  const p = PS.Titel.gruenden({ von: 'titel' });
  await bis(() => PS.UI.mode() === 'familien-editor:gruenden');
  const api = PS.Packs.api('familien-editor'), st = api.gruendenSchritte;
  assert.strictEqual(api.gruendenStand().modus, 'puppenstube');
  assert.strictEqual(PS.Eltern.model().items.some((x) => x.id === 'kern:spielweise'), false, 'Wechsel nur im fertigen Spiel');
  assert.strictEqual(st.modusWahl('lebensgeschichte'), true);
  assert.strictEqual(st.zufallsDazu(PS.state), true);
  assert.strictEqual(st.einzug(PS.state), true);
  const S = await p, neuId = PS.Spiele.activeId();
  assert.ok(S && neuId !== altId);
  assert.strictEqual(PS.Spiele.list().length, 2);
  assert.strictEqual(PS.Haushalt.modus(S), 'lebensgeschichte');
  assert.strictEqual(S.chars.length, 1);
  assert.strictEqual(PS.Haushalt.modus(await PS.Spiele.play(altId)), 'puppenstube');
  assert.strictEqual(PS.Haushalt.modus(await PS.Spiele.play(neuId)), 'lebensgeschichte');
});
