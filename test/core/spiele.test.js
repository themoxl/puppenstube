// Mehrere Spiele und sichere Spielstände (plan/05 §4, Spur S1): PS.Speicher (idb/ls/mem), PS.Spiele (Generationen,
// Papierkorb, Notfallkopie, Migration, Ex-/Import, Warteschlange) und der Start in main.js (PS.Main.prepare).
// Gerätespeicher sind Attrappen (test/helpers/speicher.js); ein neuer Kontext mit demselben Speicher = Seite neu laden.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const SP = require('../helpers/speicher');

const FIX = path.join(__dirname, '..', 'fixtures');
const MIN = 60000, TAG = 24 * 60 * MIN;
const V1 = fs.readFileSync(path.join(FIX, 'save-v1.json'), 'utf8');
const V2 = fs.readFileSync(path.join(FIX, 'save-v2-spur-b.json'), 'utf8');

// Ein Gerät: localStorage, IndexedDB und Uhr bleiben über „Neuladen“ erhalten
function geraet(opts) {
  opts = opts || {};
  const g = { lsMap: new Map(Object.entries(opts.ls || {})), dbs: new Map(), T: Date.UTC(2026, 11, 19, 9, 0, 0), opts };
  g.seite = async (more) => {
    more = more || {};
    const o = Object.assign({}, opts, more);
    const PS = SP.spiel({
      ls: o.ohneLs ? null : SP.fakeLocalStorage(g.lsMap, o.lsOpts),
      idb: o.ohneIdb ? null : SP.fakeIndexedDB(g.dbs, o.idbOpts),
      navigator: o.navigator, extra: o.extra,
    });
    if (o.vorReady) o.vorReady(PS);
    if (o.ready !== false) await PS.Spiele.ready(Object.assign({ now: () => g.T }, o.readyOpts));
    return PS;
  };
  g.staende = () => Array.from(g.dbs.get('puppenstube').stores.get('staende').keys()).sort();
  g.rec = (key) => g.dbs.get('puppenstube').stores.get('staende').get(key);
  g.setRec = (key, v) => g.dbs.get('puppenstube').stores.get('staende').set(key, v);
  return g;
}
const gens = (g, id) => g.staende().filter((k) => k.indexOf(id + '/') === 0).map((k) => k.slice(id.length + 1)).sort();
const clockOf = (rec) => JSON.parse(rec.text).zeit.clock;
// Werte aus dem vm-Kontext haben andere Prototypen: vor dem Vergleich in einfache Werte umwandeln
const eq = (actual, expected, msg) => assert.deepStrictEqual(JSON.parse(JSON.stringify(actual)), expected, msg);

// ---------------------------------------------------------------------------
test('Speicher: IndexedDB, sonst localStorage (Fehler oder Zeitüberschreitung), sonst Arbeitsspeicher', async () => {
  assert.strictEqual((await geraet().seite()).Spiele.backend(), 'idb');
  assert.strictEqual((await geraet({ idbOpts: { fail: true } }).seite()).Spiele.backend(), 'ls');
  const t0 = Date.now();
  const PS = await geraet({ idbOpts: { hang: true } }).seite({ readyOpts: { timeout: 60 } });
  assert.strictEqual(PS.Spiele.backend(), 'ls');
  assert.ok(Date.now() - t0 < 1000, 'Zeitüberschreitung greift');
  assert.strictEqual((await geraet({ ohneIdb: true }).seite()).Spiele.backend(), 'ls');
  assert.strictEqual((await geraet({ ohneIdb: true, ohneLs: true }).seite()).Spiele.backend(), 'mem');
  // IndexedDB öffnet, lässt sich aber nicht lesen → localStorage
  const gk = geraet();
  const PK = await gk.seite({ ready: false });
  const realOpen = PK.Speicher.open;
  PK.Speicher.open = (o) => realOpen(o).then((b) => (b.kind === 'idb' ? Object.assign({}, b, { keys: () => Promise.reject(new Error('kaputt')) }) : b));
  await PK.Spiele.ready({ now: () => gk.T });
  assert.strictEqual(PK.Spiele.backend(), 'ls');
  assert.ok(await PK.Main.prepare());
  // #smoke: Arbeitsspeicher, liest und schreibt nichts im Gerätespeicher (auch keine Migration, keine Notfallkopie)
  const g = geraet({ ls: { 'puppenstube.spielstand.v1': V2 } });
  const P2 = await g.seite({ readyOpts: { speicher: 'mem' } });
  assert.strictEqual(P2.Spiele.backend(), 'mem');
  assert.strictEqual(P2.Spiele.list().length, 0);
  const r = await P2.Main.prepare();
  await P2.Spiele.store(r.S, { sofort: true });
  assert.strictEqual(P2.Spiele.storeSync(r.S), false);
  eq(Array.from(g.lsMap.keys()), ['puppenstube.spielstand.v1']);
  assert.strictEqual(g.dbs.size, 0);
});

test('Speicher-Schnittstelle: get/put/del/keys/tx in allen drei Umsetzungen gleich, tx atomar', async () => {
  const g = geraet();
  const PS = await g.seite({ ready: false });
  const backends = [await PS.Speicher.open({}), await PS.Speicher.open({ speicher: 'ls' }), PS.Speicher.mem()];
  eq(backends.map((b) => b.kind), ['idb', 'ls', 'mem']);
  for (const b of backends) {
    await b.put('info', 'a', { x: 1 });
    const v = await b.get('info', 'a');
    v.x = 2;
    eq(await b.get('info', 'a'), { x: 1 }, b.kind + ': Kopie');
    await b.tx([{ op: 'put', store: 'spiele', key: 'p', value: 1 }, { op: 'del', store: 'info', key: 'a' }]);
    assert.strictEqual(await b.get('info', 'a'), null);
    eq(await b.keys('spiele'), ['p']);
    await b.del('spiele', 'p');
    eq(await b.keys('spiele'), []);
  }
  // localStorage voll: tx stellt den vorigen Stand wieder her
  const ls = SP.fakeLocalStorage(new Map(), { max: 120 });
  const b = PS.Speicher.local(ls);
  await b.put('info', 'k', 'klein');
  await assert.rejects(b.tx([{ op: 'put', store: 'info', key: 'k', value: 'neu' }, { op: 'put', store: 'info', key: 'gross', value: 'x'.repeat(200) }]));
  assert.strictEqual(await b.get('info', 'k'), 'klein');
  assert.strictEqual(await b.get('info', 'gross'), null);
});

test('Spiele anlegen, auflisten, spielen, umbenennen, kopieren, löschen, Papierkorb, nach 30 Tagen weg', async () => {
  const g = geraet();
  let PS = await g.seite();
  const S = PS.Spiele;
  const seen = [];
  PS.on('spieleChanged', (e) => seen.push(e.list.length));
  const a = await S.create({ name: '  Familie   Bär  ' });
  assert.strictEqual(S.activeId(), a.id, 'das erste Spiel wird aktiv');
  g.T += 1000;
  const b = await S.create({});
  assert.notStrictEqual(a.id, b.id);
  eq(S.list().map((m) => m.name), ['Zuhause 2', 'Familie Bär'], 'neueste zuerst');
  const m = S.list()[1];
  eq(Object.keys(m).sort(), ['anzahl', 'bild', 'erstellt', 'farbe', 'figuren', 'gespielt', 'groesse', 'id', 'name', 'tag']);
  assert.strictEqual(m.anzahl, 3);
  assert.ok(m.groesse > 1000);
  eq(m.figuren.map((f) => f.id), ['mama', 'papa', 'kind']);
  assert.ok(m.figuren[0].look.skin && m.figuren[0].look.hairStyle && !('outfit' in m.figuren[0].look), 'Kopf ohne Kleidung');
  assert.strictEqual(m.figuren[2].stage, 'kind');
  // spielen: aktuelles Spiel speichern, anderes laden, übernehmen
  PS.state = a.S;
  a.S.clock = 0.61;
  g.T += 1000;
  const Sb = await S.play(b.id);
  assert.strictEqual(PS.state, Sb);
  assert.strictEqual(S.activeId(), b.id);
  assert.strictEqual(clockOf(g.rec(a.id + '/jetzt')), 0.61, 'vor dem Wechsel gespeichert');
  // umbenennen, kopieren
  assert.strictEqual(await S.rename(a.id, ''), false);
  assert.strictEqual(await S.rename(a.id, 'Oma und Opa'), true);
  const c = await S.duplicate(a.id);
  const mc = S.list().find((x) => x.id === c);
  assert.strictEqual(mc.name, 'Oma und Opa (Kopie)');
  assert.strictEqual(clockOf(g.rec(c + '/jetzt')), 0.61);
  // löschen → Papierkorb; das aktive Spiel geht an das zuletzt gespielte
  g.T += 1000;
  assert.strictEqual(await S.remove(b.id), true);
  assert.strictEqual(S.list().length, 2);
  assert.ok(S.activeId() && S.activeId() !== b.id);
  const tr = await S.trash();
  eq(tr.map((x) => x.id), [b.id]);
  assert.strictEqual(tr[0].geloescht, g.T);
  assert.strictEqual(await S.restoreTrash(b.id), true);
  assert.strictEqual(S.list().length, 3);
  assert.strictEqual(await S.purge(b.id), false, 'endgültig nur aus dem Papierkorb');
  await S.remove(b.id);
  await S.remove(c);
  assert.strictEqual(await S.purge(c), true);
  assert.ok(!g.staende().some((k) => k.indexOf(c + '/') === 0), 'alle Stände weg');
  assert.ok(seen.length >= 8, 'spieleChanged');
  // nach 30 Tagen räumt ready() den Papierkorb
  g.T += 29 * TAG;
  PS = await g.seite();
  assert.strictEqual((await PS.Spiele.trash()).length, 1);
  g.T += 2 * TAG;
  PS = await g.seite();
  assert.strictEqual((await PS.Spiele.trash()).length, 0);
  eq(PS.Spiele.list().map((x) => x.name), ['Oma und Opa']);
  assert.ok(!g.staende().some((k) => k.indexOf(b.id + '/') === 0));
});

test('Generationen: jetzt, Ring alle 10 Minuten (drei), Tage (fünf), nur bei Änderung oder nach 30 s', async () => {
  const g = geraet();
  const PS = await g.seite();
  const S = PS.Spiele;
  const r = await PS.Main.prepare();
  const id = S.activeId();
  const st = r.S;
  let writes = 0;
  const spy = () => { writes = g.staende().length; };
  // unverändert und < 30 s: nichts geschrieben
  const before = g.rec(id + '/jetzt');
  g.T += 5000;
  assert.strictEqual(await S.store(st), true);
  assert.strictEqual(g.rec(id + '/jetzt'), before, 'kein Schreiben ohne Änderung');
  g.T += 30000;
  await S.store(st);
  assert.notStrictEqual(g.rec(id + '/jetzt'), before, 'nach 30 s doch');
  eq(gens(g, id), ['jetzt', 'ring.0']);
  // Ring: erst nach 10 Minuten der nächste Platz, dann wird der älteste ersetzt
  for (let i = 1; i <= 4; i++) {
    g.T += 4 * MIN;
    st.clock = 0.1 * i;
    await S.store(st);
  }
  eq(gens(g, id), ['jetzt', 'ring.0', 'ring.1']);
  for (let i = 0; i < 6; i++) { g.T += 11 * MIN; st.clock = 0.5 + 0.01 * i; await S.store(st); }
  eq(gens(g, id), ['jetzt', 'ring.0', 'ring.1', 'ring.2']);
  const ring = ['ring.0', 'ring.1', 'ring.2'].map((k) => g.rec(id + '/' + k).t).sort((a, b) => a - b);
  assert.ok(ring[2] - ring[1] >= 10 * MIN && ring[1] - ring[0] >= 10 * MIN);
  assert.strictEqual(ring[2], g.T, 'neuester Ringplatz = jetzt');
  // Tage: der letzte Stand eines Tages bleibt, höchstens fünf
  const tage = [];
  for (let d = 0; d < 7; d++) {
    st.clock = 0.2 + d / 100;
    g.T += TAG;
    await S.store(st);
    tage.push(st.clock);
  }
  const tagGens = gens(g, id).filter((k) => k.indexOf('tag.') === 0);
  assert.strictEqual(tagGens.length, 5);
  const newestTag = g.rec(id + '/' + tagGens[4]);
  assert.strictEqual(clockOf(newestTag), tage[5], 'letzter Stand des Vortags');
  spy();
  const list = await S.generations(id);
  assert.strictEqual(list[0].gen, 'jetzt');
  assert.ok(list.every((x, i) => i === 0 || x.t <= list[i - 1].t), 'neueste zuerst');
  assert.ok(list.every((x) => 'tag' in x && 'bild' in x));
  // Vorschaubild: bleibt, bis ein neues kommt
  const bild = 'data:image/png;base64,AAAA';
  g.T += 1000;
  await S.store(st, { bild });
  g.T += 40000;
  st.clock = 0.9;
  await S.store(st);
  assert.strictEqual(S.list()[0].bild, bild);
  assert.strictEqual(g.rec(id + '/jetzt').bild, bild);
  assert.ok(writes > 0);
});

test('Wiederherstellen: der aktuelle Stand wird vorher zur Generation vor-wiederherstellen (umkehrbar)', async () => {
  const g = geraet();
  const PS = await g.seite();
  const S = PS.Spiele;
  const r = await PS.Main.prepare();
  PS.state = r.S;
  const id = S.activeId();
  r.S.clock = 0.25;
  g.T += 40000;
  await S.store(r.S);
  g.T += 11 * MIN;
  r.S.clock = 0.75;
  await S.store(r.S);
  const ring = (await S.generations(id)).find((x) => x.gen !== 'jetzt' && x.t < g.T - 5 * MIN);
  assert.ok(ring, 'ältere Generation da');
  g.T += 5000;
  r.S.clock = 0.8;                                    // noch nicht gespeichert: restore sichert zuerst
  const S2 = await S.restore(id, ring.gen);
  assert.strictEqual(S2.clock, 0.25);
  assert.strictEqual(clockOf(g.rec(id + '/vor-wiederherstellen')), 0.8);
  assert.strictEqual(clockOf(g.rec(id + '/jetzt')), 0.25);
  // das alte S speichert nicht mehr (sonst überschriebe es den wiederhergestellten Stand)
  g.T += 40000;
  assert.strictEqual(await S.store(r.S, { sofort: true }), false);
  assert.strictEqual(clockOf(g.rec(id + '/jetzt')), 0.25);
  // und zurück
  PS.state = S2;
  const S3 = await S.restore(id, 'vor-wiederherstellen');
  assert.strictEqual(S3.clock, 0.8);
  await assert.rejects(S.restore(id, 'gibt-es-nicht'));
});

test('Kaputter neuester Stand: Rückfall auf ältere Generation, Rohstand unter kaputt.<t> (höchstens 3)', async () => {
  const g = geraet();
  let PS = await g.seite();
  const r = await PS.Main.prepare();
  const id = PS.Spiele.activeId();
  r.S.clock = 0.33;
  g.T += 40000;
  await PS.Spiele.store(r.S);
  g.T += 11 * MIN;
  r.S.clock = 0.44;
  await PS.Spiele.store(r.S);
  // jetzt kaputt (abgeschnitten), ring mit 0.44 kaputt (falsches Spiel), ring mit 0.33 gut; ohne Notfallkopie (die
  // hätte 0.44 heil, siehe spiele-qa.test.js)
  g.lsMap.delete('puppenstube.notfall.v1');
  const now = g.rec(id + '/jetzt');
  g.setRec(id + '/jetzt', Object.assign({}, now, { text: now.text.slice(0, 500) }));
  const newestRing = gens(g, id).filter((k) => k.startsWith('ring.')).sort((a, b) => g.rec(id + '/' + b).t - g.rec(id + '/' + a).t)[0];
  g.setRec(id + '/' + newestRing, Object.assign({}, g.rec(id + '/' + newestRing), { text: '{"spiel":"etwas anderes"}' }));
  PS = await g.seite();
  const S = await PS.Spiele.load(id);
  assert.strictEqual(S.clock, 0.33);
  assert.strictEqual(PS.Spiele.list().length, 1, 'kein neues Spiel');
  const k = gens(g, id).filter((x) => x.startsWith('kaputt.'));
  assert.strictEqual(k.length, 2);
  assert.ok(k.some((x) => g.rec(id + '/' + x).text === now.text.slice(0, 500)), 'Rohstand aufgehoben');
  // apply wirft → ebenfalls Rückfall
  PS = await g.seite();
  const orig = PS.Save.apply;
  let calls = 0;
  PS.Save.apply = (d) => { if (calls++ === 0) throw new Error('kaputt'); return orig(d); };
  await PS.Spiele.store(S, { sofort: true });     // fremdes S → aktives Spiel
  PS = await g.seite();
  PS.Save.apply = (d) => { if (calls++ < 3) throw new Error('kaputt'); return orig(d); };
  calls = 0;
  const S2 = await PS.Spiele.load(id);
  assert.ok(S2);
  assert.ok(gens(g, id).filter((x) => x.startsWith('kaputt.')).length <= 3, 'höchstens 3');
});

test('Alles kaputt: neues zusätzliches Spiel, das kaputte bleibt stehen', async () => {
  const g = geraet();
  let PS = await g.seite();
  await PS.Main.prepare();
  const id = PS.Spiele.activeId();
  for (const k of gens(g, id)) g.setRec(id + '/' + k, Object.assign({}, g.rec(id + '/' + k), { text: '{"kaputt' }));
  PS = await g.seite();
  const r = await PS.Main.prepare();
  assert.ok(r.S && r.S.chars.length === 3);
  const ids = PS.Spiele.list().map((m) => m.id);
  assert.strictEqual(ids.length, 2, 'zusätzliches Spiel');
  assert.ok(ids.includes(id), 'das kaputte bleibt');
  assert.notStrictEqual(PS.Spiele.activeId(), id);
  assert.ok(gens(g, id).some((x) => x.startsWith('kaputt.')), 'Rohstand aufgehoben');
  // das kaputte zählt für die Spielauswahl nicht (sie zeigt es nicht), Eltern sehen es markiert
  assert.strictEqual(r.auswahl, false, 'nur ein brauchbares Spiel: direkt spielen');
  assert.strictEqual(PS.Spiele.list().find((m) => m.id === id).unbrauchbar, true);
  assert.ok(!PS.Spiele.list().find((m) => m.id !== id).unbrauchbar);
  // noch einmal laden: kein weiteres Ersatzspiel, null
  assert.strictEqual(await PS.Spiele.load(id), null);
  assert.strictEqual(PS.Spiele.list().length, 2);
  assert.notStrictEqual(PS.Spiele.activeId(), id);
  PS = await g.seite();
  assert.strictEqual((await PS.Main.prepare()).auswahl, false);
  assert.strictEqual(PS.Spiele.list().length, 2, 'auch nach dem Neuladen');
});

test('Notfallkopie: bei jedem Autosave und storeSync; ready() übernimmt sie, wenn sie neuer ist', async () => {
  const g = geraet();
  let PS = await g.seite();
  const r = await PS.Main.prepare();
  const id = PS.Spiele.activeId();
  r.S.clock = 0.4;
  g.T += 40000;
  await PS.Spiele.store(r.S);
  let n = JSON.parse(g.lsMap.get('puppenstube.notfall.v1'));
  eq([n.spielId, n.t, n.stand.zeit.clock], [id, g.T, 0.4]);
  // pagehide: nur synchron; die IndexedDB schafft es nicht mehr
  g.T += 3000;
  r.S.clock = 0.55;
  assert.strictEqual(PS.Spiele.storeSync(r.S), true);
  n = JSON.parse(g.lsMap.get('puppenstube.notfall.v1'));
  assert.strictEqual(n.t, g.T);
  assert.strictEqual(clockOf(g.rec(id + '/jetzt')), 0.4);
  PS = await g.seite();
  assert.strictEqual(clockOf(g.rec(id + '/jetzt')), 0.55, 'übernommen');
  assert.strictEqual(clockOf(g.rec(id + '/vor-notfall')), 0.4, 'der vorige bleibt als Generation');
  assert.strictEqual((await PS.Spiele.load(id)).clock, 0.55);
  // ältere Notfallkopie: nichts
  const S = PS.state = await PS.Spiele.load(id);
  S.clock = 0.6;
  g.T += 40000;
  await PS.Spiele.store(S);
  g.lsMap.set('puppenstube.notfall.v1', JSON.stringify({ spielId: id, t: g.T - 1000, stand: JSON.parse(V2) }));
  PS = await g.seite();
  assert.strictEqual(clockOf(g.rec(id + '/jetzt')), 0.6);
  // Notfallkopie eines unbekannten Spiels: als neues Spiel gerettet, einmal
  g.T += 1000;
  g.lsMap.set('puppenstube.notfall.v1', JSON.stringify({ spielId: 'weg', t: g.T, stand: JSON.parse(V2) }));
  PS = await g.seite();
  assert.strictEqual(PS.Spiele.list().length, 2);
  PS = await g.seite();
  assert.strictEqual(PS.Spiele.list().length, 2, 'nicht doppelt');
  // Speicher voll: Notfallkopie still übergangen
  PS = await g.seite({ lsOpts: { voll: true } });
  const S3 = await PS.Spiele.load(id);
  assert.strictEqual(PS.Spiele.storeSync(S3), false);
});

test('localStorage-Rückfall mit vollem Speicher: kein Absturz, wenigstens jetzt, sonst false', async () => {
  const g = geraet({ ohneIdb: true });
  let PS = await g.seite({ lsOpts: { max: 60000 } });
  assert.strictEqual(PS.Spiele.backend(), 'ls');
  const r = await PS.Main.prepare();
  const id = PS.Spiele.activeId();
  for (let i = 0; i < 8; i++) {
    g.T += 11 * MIN;
    r.S.clock = 0.1 + i / 20;
    assert.strictEqual(typeof (await PS.Spiele.store(r.S)), 'boolean');
  }
  PS = await g.seite({ lsOpts: { max: 60000 } });
  const S = await PS.Spiele.load(id);
  assert.ok(S, 'lädt');
  // ganz voll: false, kein Fehler
  PS = await g.seite({ lsOpts: { voll: true } });
  const S2 = await PS.Spiele.load(id);
  S2.clock = 0.99;
  g.T += 40000;
  assert.strictEqual(await PS.Spiele.store(S2), false);
  // IndexedDB: Transaktion scheitert (Quota) → nur jetzt + Meta
  const h = geraet();
  let Q = await h.seite();
  const rq = await Q.Main.prepare();
  const qid = Q.Spiele.activeId();
  Q = await h.seite({ idbOpts: { failTx: (w) => w.length > 2 } });
  const Sq = await Q.Spiele.load(qid);
  Sq.clock = 0.77;
  h.T += 11 * MIN;
  assert.strictEqual(await Q.Spiele.store(Sq), true);
  assert.strictEqual(clockOf(h.rec(qid + '/jetzt')), 0.77);
  eq(gens(h, qid), ['jetzt']);
  assert.ok(rq);
});

test('Migration: alter Einzel-Spielstand (v2 und v1) wird einmal Spiel 1, alte Schlüssel bleiben', async () => {
  for (const [raw, v] of [[V2, 2], [V1, 1]]) {
    const g = geraet({ ls: { 'puppenstube.spielstand.v1': raw, 'puppenstube.spielstand.v1.vor-v2': 'alt' } });
    let PS = await g.seite();
    const list = PS.Spiele.list();
    assert.strictEqual(list.length, 1, 'v' + v);
    assert.strictEqual(list[0].name, 'Unser Zuhause');
    assert.strictEqual(list[0].anzahl, 3);
    assert.strictEqual(PS.Spiele.activeId(), list[0].id);
    assert.ok(g.lsMap.get('puppenstube.migriert.v1'));
    assert.strictEqual(g.lsMap.get('puppenstube.spielstand.v1'), raw, 'alter Schlüssel bleibt');
    assert.strictEqual(g.lsMap.get('puppenstube.spielstand.v1.vor-v2'), 'alt');
    const r = await PS.Main.prepare();
    const exp = v === 2 ? JSON.parse(raw).zeit.clock : JSON.parse(raw).clock;
    assert.strictEqual(r.S.clock, exp);
    // nicht doppelt: auch wenn alle Spiele gelöscht sind
    await PS.Spiele.remove(list[0].id);
    await PS.Spiele.purge(list[0].id);
    PS = await g.seite();
    assert.strictEqual(PS.Spiele.list().length, 0);
    // ohne Merker im localStorage (Speicher voll beim Setzen) hält info.migriert
    g.lsMap.delete('puppenstube.migriert.v1');
    PS = await g.seite();
    assert.strictEqual(PS.Spiele.list().length, 0);
  }
  // unbrauchbarer alter Stand: kein Spiel, Schlüssel bleibt
  const g = geraet({ ls: { 'puppenstube.spielstand.v1': '{"spiel":"puppenstube","v":2,' } });
  const PS = await g.seite();
  assert.strictEqual(PS.Spiele.list().length, 0);
  assert.ok(g.lsMap.has('puppenstube.spielstand.v1'));
});

test('Export/Import: Sammlung hin und zurück, alte Einzeldatei als neues Spiel, nie überschreiben, Grenze', async () => {
  const g = geraet();
  let PS = await g.seite();
  const a = await PS.Spiele.create({ name: 'Eins', bild: 'data:image/png;base64,QQ==' });
  a.S.clock = 0.12;
  g.T += 40000;
  await PS.Spiele.store(a.S);
  await PS.Spiele.create({ name: 'Zwei' });
  assert.strictEqual(PS.Spiele.lastExport(), null);
  const text = await PS.Spiele.exportAll();
  PS.Spiele.markExported();
  assert.strictEqual(PS.Spiele.lastExport(), g.T);
  const d = JSON.parse(text);
  eq([d.spiel, d.v, d.spiele.length], ['puppenstube-sammlung', 1, 2]);
  assert.ok(d.spiele.every((e) => e.meta.id && e.stand.spiel === 'puppenstube'));
  // auf ein anderes Gerät
  const h = geraet();
  let Q = await h.seite();
  const r = await Q.Spiele.importText(text);
  eq([r.neu.length, r.abgelehnt], [2, 0]);
  const names = Q.Spiele.list().map((m) => m.name).sort();
  eq(names, ['Eins', 'Zwei']);
  const eins = Q.Spiele.list().find((m) => m.name === 'Eins');
  assert.strictEqual(eins.bild, 'data:image/png;base64,QQ==');
  assert.strictEqual((await Q.Spiele.load(eins.id)).clock, 0.12);
  // noch einmal: schon da, nichts doppelt angelegt, nichts überschrieben
  const r2 = await Q.Spiele.importText(text);
  eq([r2.neu.length, r2.doppelt, r2.abgelehnt], [0, 2, 0]);
  assert.strictEqual(Q.Spiele.list().length, 2);
  // weitergespielt: ein anderer Stand, der aus der Datei kommt als neues Spiel daneben
  const S1 = await Q.Spiele.load(eins.id);
  S1.clock = 0.5;
  h.T += 40000;
  await Q.Spiele.store(S1, { sofort: true });
  const r2b = await Q.Spiele.importText(text);
  eq([r2b.neu.length, r2b.doppelt], [1, 1]);
  assert.strictEqual(Q.Spiele.list().length, 3);
  // alte Einzeldatei (v1 und v2)
  const r3 = await Q.Spiele.importText(V1);
  eq([r3.neu.length, r3.abgelehnt], [1, 0]);
  assert.strictEqual(Q.Spiele.list().find((m) => m.id === r3.neu[0]).name, 'Geladenes Spiel');
  await Q.Spiele.create({ name: 'Fünf' });
  // voll (6): der Rest wird abgelehnt, mit Namen
  const anders = JSON.parse(text);
  anders.spiele.forEach((e) => { e.stand.zeit.clock = 0.9; });
  const r4 = await Q.Spiele.importText(JSON.stringify(anders));
  eq([r4.neu.length, r4.abgelehnt, r4.voll.length], [1, 1, 1]);
  assert.ok(['Eins', 'Zwei'].includes(r4.voll[0]));
  const r5 = await Q.Spiele.importText(V2);
  eq([r5.neu.length, r5.abgelehnt], [0, 1]);
  await assert.rejects(Q.Spiele.importText('kein json'));
  await assert.rejects(Q.Spiele.importText('{"spiel":"puppenstube","v":"x"}'));
  await assert.rejects(Q.Spiele.importText('{"spiel":"anderes"}'));
  Q = await h.seite();
  assert.strictEqual(Q.Spiele.list().length, 6);
  PS = await g.seite();
  assert.strictEqual(PS.Spiele.lastExport(), g.T, 'Datum der Datei-Sicherung bleibt');
});

test('Grenze: höchstens PS.LIMITS.spiele (6) Spiele, Papierkorb zählt nicht', async () => {
  const g = geraet();
  const PS = await g.seite();
  assert.strictEqual(PS.LIMITS.spiele, 6);
  const ids = [];
  for (let i = 0; i < 6; i++) { assert.ok(PS.Spiele.canCreate()); ids.push((await PS.Spiele.create({})).id); }
  assert.strictEqual(PS.Spiele.canCreate(), false);
  await assert.rejects(PS.Spiele.create({}));
  await assert.rejects(PS.Spiele.duplicate(ids[0]));
  await PS.Spiele.remove(ids[1]);
  assert.ok(PS.Spiele.canCreate());
  await PS.Spiele.create({});
  assert.strictEqual(await PS.Spiele.restoreTrash(ids[1]), false, 'Zurückholen nur mit Platz');
});

test('Warteschlange: kein Überholen, wartendes store nimmt den neueren Stand mit, nichts doppelt', async () => {
  const g = geraet();
  const PS = await g.seite();
  const r = await PS.Main.prepare();
  const id = PS.Spiele.activeId();
  const ps = [];
  for (let i = 1; i <= 5; i++) { r.S.clock = i / 10; g.T += 1000; ps.push(PS.Spiele.store(r.S, { sofort: true })); }
  const rn = PS.Spiele.rename(id, 'Neu');
  r.S.clock = 0.9;
  g.T += 1000;
  ps.push(PS.Spiele.store(r.S, { sofort: true }));
  eq(await Promise.all(ps), [true, true, true, true, true, true]);
  assert.strictEqual(await rn, true);
  assert.strictEqual(clockOf(g.rec(id + '/jetzt')), 0.9, 'der letzte Stand gewinnt');
  assert.strictEqual(PS.Spiele.list()[0].name, 'Neu', 'store überschreibt den Namen nicht');
  // play mitten im Speichern: das alte S landet in seinem Spiel, nicht im neuen
  const b = await PS.Spiele.create({});
  PS.state = r.S;
  r.S.clock = 0.15;
  g.T += 1000;
  const p1 = PS.Spiele.store(r.S, { sofort: true });
  const pl = PS.Spiele.play(b.id);
  r.S.clock = 0.16;
  const p2 = PS.Spiele.store(r.S, { sofort: true });
  await Promise.all([p1, pl, p2]);
  assert.strictEqual(clockOf(g.rec(id + '/jetzt')), 0.16);
  assert.notStrictEqual(clockOf(g.rec(b.id + '/jetzt')), 0.16);
  assert.strictEqual(PS.Spiele.activeId(), b.id);
});

test('PS.Save.store leitet nach ready() an PS.Spiele weiter; fremdes S ersetzt das aktive mit vor-ersetzen', async () => {
  const g = geraet({ ls: {} });
  const PS = await g.seite();
  const r = await PS.Main.prepare();
  const id = PS.Spiele.activeId();
  r.S.clock = 0.3;
  g.T += 40000;
  const p = PS.Save.store(r.S);
  assert.ok(p && typeof p.then === 'function');
  assert.strictEqual(await p, true);
  assert.strictEqual(clockOf(g.rec(id + '/jetzt')), 0.3);
  assert.ok(!g.lsMap.has('puppenstube.spielstand.v1'), 'alter Schlüssel unberührt');
  // altes „Neues Spiel“ (61-eltern: adopt(newState) → PS.Save.store): bisheriger Stand bleibt als vor-ersetzen
  const neu = PS.Sim.newState();
  neu.clock = 0.7;
  g.T += 1000;
  await PS.Save.store(neu);
  assert.strictEqual(clockOf(g.rec(id + '/jetzt')), 0.7);
  assert.strictEqual(clockOf(g.rec(id + '/vor-ersetzen')), 0.3);
  assert.strictEqual(await PS.Spiele.store(r.S, { sofort: true }), false, 'das ersetzte S speichert nicht mehr');
  // kein aktives Spiel (alles im Papierkorb): ein fremdes S wird genau ein neues Spiel, auch bei zwei Aufrufen
  await PS.Spiele.remove(id);
  assert.strictEqual(PS.Spiele.activeId(), null);
  const allein = PS.Sim.newState();
  const both = await Promise.all([PS.Spiele.store(allein, { sofort: true }), PS.Spiele.store(allein, { sofort: true })]);
  eq(both, [true, true]);
  assert.strictEqual(PS.Spiele.list().length, 1);
  assert.ok(PS.Spiele.activeId() && PS.Spiele.activeId() !== id);
  // ohne ready (Tests, alte Aufrufer): wie bisher synchron
  const h = geraet();
  const Q = await h.seite({ ready: false });
  assert.strictEqual(Q.Save.store(Q.Sim.newState()), true);
  assert.ok(h.lsMap.has('puppenstube.spielstand.v1'));
});

test('Start (PS.Main.prepare): 0, 1 und 2 Spiele; Spielauswahl ab zwei, wenn es sie gibt', async () => {
  const g = geraet();
  let PS = await g.seite({ ready: false });
  let r = await PS.Main.prepare();
  assert.strictEqual(PS.Spiele.list().length, 1, '0 → neues Spiel');
  assert.strictEqual(r.auswahl, false);
  const first = PS.Spiele.activeId();
  r.S.clock = 0.42;
  g.T += 40000;
  await PS.Spiele.store(r.S);
  PS = await g.seite({ ready: false });
  r = await PS.Main.prepare();
  assert.strictEqual(r.S.clock, 0.42, '1 → direkt dieses Spiel');
  assert.strictEqual(r.auswahl, false);
  await PS.Spiele.create({});
  const fake = { open() {}, isOpen: () => false, snapshot: () => 'data:image/png;base64,AA==' };
  PS = await g.seite({ ready: false, vorReady: (P) => { P.Spielauswahl = fake; } });
  r = await PS.Main.prepare();
  assert.strictEqual(r.auswahl, true, '2 → Spielauswahl');
  assert.strictEqual(PS.Spiele.activeId(), first, 'das aktive Spiel ist geladen');
  assert.strictEqual(r.S.clock, 0.42);
  PS = await g.seite({ ready: false, vorReady: (P) => { delete P.Spielauswahl; } });
  assert.strictEqual((await PS.Main.prepare()).auswahl, false, 'ohne PS.Spielauswahl direkt spielen');
  PS = await g.seite({ ready: false });
  assert.strictEqual((await PS.Main.prepare()).auswahl, true, 'mit der echten Spielauswahl (63-spielauswahl.js)');
  // aktives Spiel im Papierkorb: das zuletzt gespielte
  await PS.Spiele.remove(first);
  PS = await g.seite({ ready: false });
  r = await PS.Main.prepare();
  assert.notStrictEqual(PS.Spiele.activeId(), first);
  assert.strictEqual(PS.Spiele.list().length, 1);
});

test('Dauerhaft speichern, Speicherstatus und Sperre für einen zweiten Tab (navigator)', async () => {
  const calls = [];
  const held = new Set();
  const navigator = {
    storage: {
      persist: () => { calls.push('persist'); return Promise.resolve(true); },
      persisted: () => Promise.resolve(true),
      estimate: () => Promise.resolve({ usage: 1234, quota: 99999, usageDetails: {} }),
    },
    locks: {
      request(name, opts, cb) {
        if (held.has(name)) return Promise.resolve(cb(null));
        held.add(name);
        return Promise.resolve(cb({ name }));
      },
    },
  };
  const g = geraet({ navigator });
  const PS = await g.seite();
  eq(calls, ['persist']);
  assert.strictEqual(await PS.Spiele.persist(), true);
  assert.strictEqual(await PS.Spiele.persisted(), true);
  eq(await PS.Spiele.estimate(), { usage: 1234, quota: 99999 });
  const r = await PS.Main.prepare();
  const id = PS.Spiele.activeId();
  // zweiter Tab mit demselben Spiel: speichert nicht
  const P2 = await g.seite();
  const S2 = await P2.Spiele.load(id);
  await new Promise((res) => setTimeout(res, 5));
  S2.clock = 0.01;
  g.T += 40000;
  assert.strictEqual(await P2.Spiele.store(S2), false);
  assert.strictEqual(P2.Spiele.storeSync(S2), false);
  r.S.clock = 0.02;
  assert.strictEqual(await PS.Spiele.store(r.S), true);
  assert.strictEqual(clockOf(g.rec(id + '/jetzt')), 0.02);
  // ohne navigator: null
  const Q = await geraet().seite();
  assert.strictEqual(await Q.Spiele.persisted(), null);
  assert.strictEqual(await Q.Spiele.estimate(), null);
});
