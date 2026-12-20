// Befunde aus der QA zu plan/05 (spiele-1 → hd-3): zweiter Tab, Notfallkopie bei 6 Spielen, Sitzung auf dem
// localStorage-Rückfall, voller Speicher mit Rückmeldung, kaputtes jetzt bei gleich alter Notfallkopie, Uhrsprünge,
// Standardnamen, unterscheidbare neue Spiele (Familie, Farbe), Teil-Import ohne Duplikate, Ersatzspiel-Name.
// Gerätespeicher sind Attrappen (test/helpers/speicher.js); ein neuer Kontext mit demselben Speicher = Seite neu laden.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const SP = require('../helpers/speicher');

const V2 = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'save-v2-spur-b.json'), 'utf8');
const MIN = 60000, TAG = 24 * 60 * MIN;
const NOTFALL = 'puppenstube.notfall.v1';

function geraet(opts) {
  opts = opts || {};
  const g = { lsMap: new Map(), dbs: new Map(), T: Date.UTC(2026, 11, 19, 9, 0, 0) };
  g.seite = async (more) => {
    const o = Object.assign({}, opts, more);
    const PS = SP.spiel({
      ls: SP.fakeLocalStorage(g.lsMap, o.lsOpts),
      idb: o.ohneIdb ? null : SP.fakeIndexedDB(g.dbs, o.idbOpts),
      navigator: o.navigator,
    });
    await PS.Spiele.ready(Object.assign({ now: () => g.T }, o.readyOpts));
    return PS;
  };
  g.rec = (key) => g.dbs.get('puppenstube').stores.get('staende').get(key);
  g.setRec = (key, v) => g.dbs.get('puppenstube').stores.get('staende').set(key, v);
  g.staende = (id) => Array.from(g.dbs.get('puppenstube').stores.get('staende').keys())
    .filter((k) => k.indexOf(id + '/') === 0).map((k) => k.slice(id.length + 1)).sort();
  return g;
}
const clockOf = (rec) => JSON.parse(rec.text).zeit.clock;
const plain = (x) => JSON.parse(JSON.stringify(x));
const ticks = async (n) => { for (let i = 0; i < (n || 20); i++) await new Promise((r) => setTimeout(r, 0)); };

// Web Locks wie im Browser: ifAvailable bekommt null, sonst wartet die Anfrage; ein geschlossener Tab gibt frei
function fakeLocks() {
  const held = new Map(), waiting = new Map();
  function grant(name, cb) {
    let fin = false, done;
    const out = new Promise((r) => { done = r; });
    const finish = () => {
      if (fin) return;
      fin = true;
      held.delete(name);
      const q = waiting.get(name);
      if (q && q.length) { const nx = q.shift(); grant(name, nx.cb).then(nx.res); }
    };
    held.set(name, finish);
    Promise.resolve().then(() => cb({ name })).then((v) => { finish(); done(v); });
    return out;
  }
  return {
    request(name, opts, cb) {
      if (!held.has(name)) return grant(name, cb);
      if (opts && opts.ifAvailable) return Promise.resolve().then(() => cb(null));
      return new Promise((res) => { const q = waiting.get(name) || []; q.push({ cb, res }); waiting.set(name, q); });
    },
    schliessen(name) { const f = held.get(name); if (f) f(); },
  };
}

test('Zweiter Tab: speichert erst nicht, nach dem Schließen des ersten sofort; der Stand des ersten bleibt als vor-ersetzen', async () => {
  const locks = fakeLocks();
  const g = geraet({ navigator: { locks } });
  const A = await g.seite();
  const ra = await A.Main.prepare();
  A.state = ra.S;
  const id = A.Spiele.activeId();
  await ticks();
  const B = await g.seite();
  const SB = B.state = await B.Spiele.load(id);
  await ticks();
  ra.S.clock = 0.3;
  g.T += 40000;
  assert.strictEqual(await A.Spiele.store(ra.S), true);
  SB.clock = 0.7;
  g.T += 40000;
  assert.strictEqual(await B.Spiele.store(SB), false, 'B speichert nicht, solange A offen ist');
  assert.ok(B.Spiele.health().blockiert, 'B weiß, dass ein anderes Fenster das Spiel hält');
  assert.strictEqual(clockOf(g.rec(id + '/jetzt')), 0.3);
  locks.schliessen('puppenstube-spiel-' + id);      // Tab A zu
  await ticks(40);
  await B.Spiele.flush();
  assert.ok(!B.Spiele.health().blockiert);
  assert.strictEqual(clockOf(g.rec(id + '/jetzt')), 0.7, 'B speichert sofort, ohne weiteren Anlass');
  assert.strictEqual(clockOf(g.rec(id + '/vor-ersetzen')), 0.3, 'der Stand aus A bleibt erhalten');
  SB.clock = 0.8;
  g.T += 40000;
  assert.strictEqual(await B.Spiele.store(SB), true, 'und danach wie gewohnt');
  assert.strictEqual(B.Spiele.storeSync(SB), true);
});

test('Notfallkopie eines unbekannten Spiels bei 6 Spielen: gerettet (über die Grenze), aktiv, nicht überschrieben', async () => {
  const g = geraet();
  let PS = await g.seite();
  await PS.Main.prepare();
  for (let i = 0; i < 5; i++) await PS.Spiele.create();
  assert.strictEqual(PS.Spiele.list().length, 6);
  const stand = JSON.parse(V2);
  stand.zeit.clock = 0.777;
  g.T += 60000;
  g.lsMap.set(NOTFALL, JSON.stringify({ spielId: 'sAusLs', t: g.T, stand }));
  PS = await g.seite();
  const l = PS.Spiele.list();
  assert.strictEqual(l.length, 7, 'nicht verworfen');
  const m = l.find((x) => x.id === 'sAusLs');
  assert.ok(m, 'unter seiner id gerettet');
  assert.match(m.name, /gerettet/);
  assert.strictEqual(PS.Spiele.activeId(), 'sAusLs', 'neuer als das bisher aktive: aktiv');
  const r = await PS.Main.prepare();
  assert.strictEqual(r.S.clock, 0.777);
  PS = await g.seite();
  assert.strictEqual(PS.Spiele.list().length, 7, 'nicht doppelt');
});

test('Sitzung auf dem localStorage-Rückfall: beim nächsten Start mit IndexedDB übernommen, nichts doppelt, nichts verwaist', async () => {
  const g = geraet();
  let PS = await g.seite();
  let r = await PS.Main.prepare();
  const id = PS.Spiele.activeId();
  r.S.clock = 0.2;
  g.T += 40000;
  await PS.Spiele.store(r.S);
  // IndexedDB hängt: localStorage-Rückfall, die Notfallkopie bringt das Spiel mit
  PS = await g.seite({ idbOpts: { hang: true }, readyOpts: { timeout: 30 } });
  assert.strictEqual(PS.Spiele.backend(), 'ls');
  r = await PS.Main.prepare();
  assert.strictEqual(PS.Spiele.activeId(), id, 'dasselbe Spiel');
  r.S.clock = 0.6;
  g.T += 11 * MIN;
  assert.ok(await PS.Spiele.store(r.S));
  const neu = (await PS.Spiele.create({ name: 'Im Rückfall' })).id;
  // wieder mit IndexedDB
  PS = await g.seite();
  assert.strictEqual(PS.Spiele.backend(), 'idb');
  const l = PS.Spiele.list();
  assert.deepStrictEqual(plain(l.map((m) => m.name).sort()), ['Im Rückfall', 'Unser Zuhause']);
  assert.strictEqual(PS.Spiele.activeId(), id);
  assert.strictEqual(clockOf(g.rec(id + '/jetzt')), 0.6, 'der neueste Stand');
  assert.strictEqual(clockOf(g.rec(id + '/vor-notfall')), 0.2, 'der vorige bleibt');
  assert.ok(g.rec(neu + '/jetzt'), 'das neue Spiel aus der Rückfall-Sitzung');
  assert.deepStrictEqual(Array.from(g.lsMap.keys()).filter((k) => k.indexOf('puppenstube.s.') === 0), [], 'localStorage aufgeräumt');
  r = await PS.Main.prepare();
  assert.strictEqual(r.S.clock, 0.6);
  PS = await g.seite();
  assert.strictEqual(PS.Spiele.list().length, 2, 'auch nach dem nächsten Neuladen');
});

test('Speicher voll: erst Ring- und Tagesstände opfern, dann false und eine Rückmeldung für die Eltern', async () => {
  const g = geraet({ ohneIdb: true });
  let PS = await g.seite();
  const r = await PS.Main.prepare();
  const id = PS.Spiele.activeId();
  for (let i = 0; i < 3; i++) { g.T += 11 * MIN; r.S.clock = 0.1 + i / 10; await PS.Spiele.store(r.S); }
  const keys = () => Array.from(g.lsMap.keys()).filter((k) => k.indexOf('puppenstube.s.staende/' + id + '/') === 0).map((k) => k.split('/').pop()).sort();
  assert.deepStrictEqual(plain(keys()), ['jetzt', 'ring.0', 'ring.1', 'ring.2']);
  let used = 0;
  for (const [k, v] of g.lsMap) used += k.length + v.length;
  PS = await g.seite({ lsOpts: { max: used - 2000 } });
  const S = await PS.Spiele.load(id);
  S.clock = 0.95;
  g.T += 11 * MIN;
  assert.strictEqual(await PS.Spiele.store(S), true, 'mit Platz aus den älteren Ständen');
  assert.deepStrictEqual(plain(keys()), ['jetzt']);
  assert.strictEqual(JSON.parse(g.lsMap.get('puppenstube.s.staende/' + id + '/jetzt')).text.indexOf('"clock":0.95') > 0, true);
  assert.ok(PS.Spiele.health().ok);
  // gar kein Platz mehr: false, die Eltern sehen es rot
  PS = await g.seite({ lsOpts: { voll: true } });
  const S2 = await PS.Spiele.load(id);
  S2.clock = 0.5;
  g.T += 40000;
  assert.strictEqual(await PS.Spiele.store(S2), false);
  assert.ok(!PS.Spiele.health().ok && PS.Spiele.health().seit === g.T);
  PS.state = S2;
  await PS.Eltern.refresh();
  const m = PS.Eltern.model().spiele;
  assert.ok(m.warnung.some((z) => /Speichern klappt gerade nicht/.test(z)), JSON.stringify(m.warnung));
  assert.ok(m.status.some((z) => /von 5,0 MB/.test(z)), 'localStorage: eigene Grenze statt navigator.storage');
});

test('Kaputtes jetzt bei gleich alter Notfallkopie: die Notfallkopie wird genommen; gleicher Inhalt ergibt kein vor-notfall', async () => {
  const g = geraet();
  let PS = await g.seite();
  const r = await PS.Main.prepare();
  const id = PS.Spiele.activeId();
  r.S.clock = 0.31;
  g.T += 40000;
  await PS.Spiele.store(r.S);
  // Neuladen mit gleicher Notfallkopie, aber jüngerem Zeitstempel (pagehide): kein vor-notfall
  const n = JSON.parse(g.lsMap.get(NOTFALL));
  g.lsMap.set(NOTFALL, JSON.stringify(Object.assign({}, n, { t: n.t + 3000 })));
  PS = await g.seite();
  assert.ok(!g.staende(id).includes('vor-notfall'), 'gleicher Inhalt: nichts zu übernehmen');
  // jetzt kaputt, Notfallkopie gleich alt und heil
  g.lsMap.set(NOTFALL, JSON.stringify(n));
  g.setRec(id + '/jetzt', Object.assign({}, g.rec(id + '/jetzt'), { text: '{"kaputt' }));
  PS = await g.seite();
  const S = await PS.Spiele.load(id);
  assert.strictEqual(S.clock, 0.31, 'der neueste gute Stand');
});

test('Uhr war vorgestellt: der Ring friert danach nicht ein', async () => {
  const g = geraet();
  const PS = await g.seite();
  const r = await PS.Main.prepare();
  const id = PS.Spiele.activeId();
  const echt = g.T;
  g.T = echt + 31 * TAG;
  r.S.clock = 0.4;
  await PS.Spiele.store(r.S, { sofort: true });
  g.T = echt + 20 * MIN;
  r.S.clock = 0.5;
  await PS.Spiele.store(r.S);
  const ring = g.staende(id).filter((k) => k.indexOf('ring.') === 0).map((k) => g.rec(id + '/' + k).t);
  assert.ok(ring.includes(echt + 20 * MIN), 'neuer Ring-Stand trotz Stand aus der Zukunft');
});

test('Standardnamen: kleinste freie Nummer, nie doppelt', async () => {
  const g = geraet();
  const PS = await g.seite();
  await PS.Main.prepare();
  for (let i = 0; i < 5; i++) await PS.Spiele.create();
  const names = () => plain(PS.Spiele.list().map((m) => m.name).sort());
  assert.deepStrictEqual(names(), ['Unser Zuhause', 'Zuhause 2', 'Zuhause 3', 'Zuhause 4', 'Zuhause 5', 'Zuhause 6']);
  await PS.Spiele.remove(PS.Spiele.list().find((m) => m.name === 'Zuhause 3').id);
  await PS.Spiele.create();
  assert.deepStrictEqual(names(), ['Unser Zuhause', 'Zuhause 2', 'Zuhause 3', 'Zuhause 4', 'Zuhause 5', 'Zuhause 6']);
});

test('Neue Spiele sehen anders aus: eigene Farbe und eine andere Startfamilie; das erste bleibt die bekannte', async () => {
  const g = geraet();
  let PS = await g.seite();
  await PS.Main.prepare();
  for (let i = 0; i < 5; i++) await PS.Spiele.create();
  const l = PS.Spiele.list();
  assert.deepStrictEqual(plain(l.map((m) => m.farbe).sort()), [0, 1, 2, 3, 4, 5], 'jede Farbe einmal');
  const erstes = l.find((m) => m.farbe === 0);
  assert.strictEqual(erstes.name, 'Unser Zuhause');
  const mama = (m) => m.figuren.find((f) => f.id === 'mama').look;
  assert.strictEqual(mama(erstes).hair, '#8a4b2a', 'die bekannte Startfamilie');
  const koepfe = new Set(l.map((m) => m.figuren.map((f) => f.look.skin + f.look.hair + f.look.hairStyle).join('|')));
  assert.strictEqual(koepfe.size, 6, 'sechs verschiedene Familien');
  // Farben bleiben nach dem Neuladen; ein gelöschtes macht seine Farbe frei
  PS = await g.seite();
  const z4 = PS.Spiele.list().find((m) => m.name === 'Zuhause 4');
  await PS.Spiele.remove(z4.id);
  const n = await PS.Spiele.create();
  assert.strictEqual(PS.Spiele.list().find((m) => m.id === n.id).farbe, z4.farbe);
  // die Spielauswahl hat für jede Farbe ein eigenes Band
  assert.strictEqual(new Set(PS.Spiele.list().map((m) => PS.Spielauswahl.farbe(m))).size, 6);
});

test('Teil-Import: abgelehnte Spiele mit Namen, erneutes Laden legt nichts doppelt an', async () => {
  const g = geraet();
  const PS = await g.seite();
  await PS.Main.prepare();
  for (let i = 0; i < 5; i++) await PS.Spiele.create();
  const datei = await PS.Spiele.exportAll();
  for (const m of PS.Spiele.list().filter((x) => x.id !== PS.Spiele.activeId()).slice(0, 3)) await PS.Spiele.remove(m.id);
  assert.strictEqual(PS.Spiele.list().length, 3);
  let r = await PS.Spiele.importText(datei);
  assert.strictEqual(r.neu.length, 3, 'drei passen');
  assert.strictEqual(r.doppelt, 3, 'die noch vorhandenen drei sind schon da');
  assert.strictEqual(r.neu.length + r.doppelt, 6);
  r = await PS.Spiele.importText(datei);
  assert.deepStrictEqual(plain([r.neu.length, r.doppelt, r.abgelehnt]), [0, 6, 0], 'noch einmal: nichts doppelt');
  // voll: die Namen der Spiele, die nicht passten
  for (const m of PS.Spiele.list().filter((x) => x.id !== PS.Spiele.activeId()).slice(0, 2)) await PS.Spiele.remove(m.id);
  const fremd = JSON.parse(datei);
  fremd.spiele.forEach((e, i) => { e.stand.zeit.clock = 0.5 + i / 100; e.meta.name = 'Fremd ' + i; });
  r = await PS.Spiele.importText(JSON.stringify(fremd));
  assert.strictEqual(r.neu.length, 2);
  assert.deepStrictEqual(plain(r.voll), ['Fremd 2', 'Fremd 3', 'Fremd 4', 'Fremd 5']);
  assert.strictEqual(r.abgelehnt, 4);
  PS.state = (await PS.Main.prepare()).S;
  const text = await PS.Eltern.importText(JSON.stringify(fremd));
  assert.match(text, /„Fremd 2“/);
  assert.match(text, /schon da/);
});

test('Ganz kaputtes Spiel: das Ersatzspiel heißt anders; Eltern sehen nur Ältere Stände und Löschen mit Erklärung', async () => {
  const g = geraet();
  let PS = await g.seite();
  await PS.Main.prepare();
  const id = PS.Spiele.activeId();
  for (const k of g.staende(id)) g.setRec(id + '/' + k, Object.assign({}, g.rec(id + '/' + k), { text: '{"kaputt' }));
  PS = await g.seite();
  PS.state = (await PS.Main.prepare()).S;
  const names = plain(PS.Spiele.list().map((m) => m.name).sort());
  assert.deepStrictEqual(names, ['Unser Zuhause', 'Unser Zuhause (neu)']);
  await PS.Eltern.refresh();
  const k = PS.Eltern.model().spiele.games.find((x) => x.id === id);
  assert.deepStrictEqual(plain(k.buttons.map((b) => b.label)), ['Ältere Stände', 'Löschen']);
  assert.match(k.text, /belegt einen Platz/);
});

test('QA: Datei und Kopie enthalten den aktuellen Stand auch zwischen Autosaves', async () => {
  const g = geraet(), PS = await g.seite(), P = PS.Spiele;
  const a = await P.create({ name: 'Familie' });
  PS.state = a.S;
  const alt = clockOf(g.rec(a.id + '/jetzt'));
  PS.state.clock = 0.972;
  const datei = JSON.parse(await P.exportAll());
  assert.strictEqual(datei.spiele[0].stand.zeit.clock, 0.972);
  assert.strictEqual(clockOf(g.rec(a.id + '/jetzt')), alt, 'Datei unabhängig vom Geräte-Autosave');
  assert.strictEqual((await P.importText(JSON.stringify(datei))).doppelt, 1, 'auch der Live-Stand ist schon da');
  const id = await P.duplicate(a.id);
  assert.strictEqual(clockOf(g.rec(id + '/jetzt')), 0.972);
  assert.strictEqual(PS.state, a.S, 'Kopie wechselt das laufende Spiel nicht');
});

test('QA: volle Platte meldet wiederholt Fehler, verhindert Verlust beim Wechsel und erlaubt Rettungsdatei', async () => {
  const lsOpts = {}, g = geraet({ ohneIdb: true, lsOpts }), PS = await g.seite(), P = PS.Spiele;
  const a = await P.create({ name: 'Eins' }), b = await P.create({ name: 'Zwei' });
  PS.state = a.S;
  a.S.clock = 0.972;
  const stored = () => clockOf(JSON.parse(g.lsMap.get('puppenstube.s.staende/' + a.id + '/jetzt')));
  const alt = stored();
  lsOpts.voll = true;
  assert.strictEqual(await P.store(a.S), false);
  assert.strictEqual(await P.store(a.S), false, 'kein scheinbarer Erfolg mit identischem, ungesichertem Stand');
  assert.strictEqual(stored(), alt);
  assert.ok(!P.health().ok);
  await assert.rejects(P.play(b.id), /nicht gesichert/);
  await assert.rejects(P.playNew(), /nicht gesichert/);
  await assert.rejects(P.restore(a.id, 'jetzt'), /nicht gesichert/);
  await assert.rejects(P.duplicate(a.id));
  assert.strictEqual(PS.state, a.S);
  assert.strictEqual(P.activeId(), a.id);
  assert.strictEqual(P.list().length, 2);
  const datei = JSON.parse(await P.exportAll());
  assert.strictEqual(datei.spiele.find((e) => e.meta.id === a.id).stand.zeit.clock, 0.972, 'Dateirettung trotz voller Platte');
  lsOpts.voll = false;
  assert.strictEqual(await P.store(a.S), true, 'sofort erneut, nicht erst nach 30 s');
  assert.strictEqual(stored(), 0.972);
  assert.ok(P.health().ok);
  assert.ok(await P.play(b.id));
  assert.strictEqual(P.activeId(), b.id);
});

test('QA: erste fehlgeschlagene Anlage wird beim nächsten Autosave wieder versucht', async () => {
  const lsOpts = {}, g = geraet({ ohneIdb: true, lsOpts }), PS = await g.seite(), P = PS.Spiele;
  const S = PS.state = PS.Sim.newState();
  lsOpts.voll = true;
  assert.strictEqual(await P.store(S), false);
  assert.ok(!P.health().ok);
  S.clock = 0.38;
  assert.strictEqual(JSON.parse(await P.exportAll()).spiele[0].stand.zeit.clock, 0.38, 'noch nie gesichert, trotzdem als Datei rettbar');
  lsOpts.voll = false;
  const first = P.store(S);
  S.clock = 0.79;
  const later = P.store(S);
  assert.strictEqual(await first, true);
  assert.strictEqual(await later, true);
  assert.strictEqual(P.list().length, 1);
  assert.strictEqual(clockOf(JSON.parse(g.lsMap.get('puppenstube.s.staende/' + P.activeId() + '/jetzt'))), 0.79, 'zweiter Autosave während der Anlage geht nicht verloren');
  assert.ok(P.health().ok);
});

test('QA: beim Ersetzen nie die vorige Generation für einen scheinbaren Speichererfolg opfern', async () => {
  let block = false;
  const g = geraet({ idbOpts: { failTx: (ops) => block && ops.some((o) => o[2].endsWith('/vor-ersetzen')) } });
  const PS = await g.seite(), P = PS.Spiele, a = await P.create();
  const alt = clockOf(g.rec(a.id + '/jetzt'));
  PS.state = PS.Sim.newState();
  PS.state.clock = 0.81;
  block = true;
  assert.strictEqual(await P.store(PS.state), false, 'kein Überschreiben ohne vor-ersetzen');
  assert.strictEqual(clockOf(g.rec(a.id + '/jetzt')), alt);
  block = false;
  assert.strictEqual(await P.store(PS.state), true);
  assert.strictEqual(clockOf(g.rec(a.id + '/jetzt')), 0.81);
  assert.strictEqual(clockOf(g.rec(a.id + '/vor-ersetzen')), alt, 'auch im Wiederholungsversuch bleibt der bisherige Stand');
});

test('QA: unvollständige und unbekannte Importfassungen ergeben kein scheinbar gültiges Spiel', async () => {
  const PS = await geraet().seite(), P = PS.Spiele, d = JSON.parse(V2);
  const kaputt = { spiel: 'puppenstube', v: 2 }, zukunft = Object.assign({}, d, { v: 999 });
  await assert.rejects(P.importText(JSON.stringify(kaputt)), /unvollständig/);
  await assert.rejects(P.importText(JSON.stringify(zukunft)), /Fassung/);
  assert.throws(() => PS.Save.importText(JSON.stringify(kaputt)), /unvollständig/);
  assert.throws(() => PS.Save.importText(JSON.stringify(zukunft)), /Fassung/);
  await assert.rejects(P.importText(JSON.stringify({ spiel: 'puppenstube-sammlung', v: 2, spiele: [] })), /Fassung/);
  assert.strictEqual(P.list().length, 0);
  const r = await P.importText(JSON.stringify({ spiel: 'puppenstube-sammlung', v: 1, spiele: [kaputt, zukunft, d].map((stand) => ({ stand })) }));
  assert.strictEqual(r.abgelehnt, 2);
  assert.strictEqual(r.neu.length, 1);
  assert.strictEqual(P.list().length, 1);
});

test('QA: mehrere gleichzeitige Anlagen belegen nur freie Plätze und vergeben Familienfarben einmalig', async () => {
  const PS = await geraet().seite(), P = PS.Spiele;
  for (let i = 0; i < 4; i++) await P.create();
  const r = await Promise.allSettled([P.create(), P.create(), P.create()]);
  assert.strictEqual(r.filter((x) => x.status === 'fulfilled').length, 2);
  assert.strictEqual(r.filter((x) => x.status === 'rejected').length, 1);
  assert.strictEqual(P.list().length, 6);
  assert.strictEqual(new Set(P.list().map((m) => m.farbe)).size, 6);
  assert.strictEqual(new Set(P.list().map((m) => m.figuren.map((f) => f.look.skin + f.look.hair + f.look.hairStyle).join('|'))).size, 6);
});
