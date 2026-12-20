// Mehrere Spiele im Zusammenspiel (plan/05, Integrator spiele/int): echtes PS.Spiele (IndexedDB-Attrappe), echte
// Spielauswahl (63-spielauswahl.js), echtes Elternmenü (61-eltern.js) und der Start (PS.Main.prepare). Ablauf wie im
// Browser: Migration des alten Einzelstands, neue Spiele über „+“ und das Elternmenü, Neuladen mit Auswahl, Wechseln
// mit getrennten Ständen, Papierkorb, ältere Stände, kaputte Generation, Sichern/Laden, Grenze von 6 Spielen.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const SP = require('../helpers/speicher');

const V2 = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'save-v2-spur-b.json'), 'utf8');
const LEGACY = 'puppenstube.spielstand.v1';
const MIN = 60000;
const VIEW = { viewW: 379, H: 237, extra: 21, scale: 3.375, offX: 0, offY: 0 };

// Gerät: localStorage, IndexedDB und Uhr bleiben über „Neuladen“ erhalten
function geraet(ls) {
  const g = { lsMap: new Map(Object.entries(ls || {})), dbs: new Map(), T: Date.UTC(2026, 11, 19, 9, 0, 0) };
  // Seite laden wie main.js: ready, prepare, Zustand übernehmen, ab zwei Spielen die Auswahl im Startmodus
  g.seite = async () => {
    const PS = SP.spiel({ ls: SP.fakeLocalStorage(g.lsMap), idb: SP.fakeIndexedDB(g.dbs) });
    await PS.Spiele.ready({ now: () => g.T });
    const r = await PS.Main.prepare();
    PS.state = r.S;
    Object.assign(PS.view, VIEW);
    PS.UI.reset();
    if (r.auswahl) PS.Spielauswahl.open({ start: true });
    return { PS, auswahl: r.auswahl };
  };
  return g;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, msg) {
  for (let i = 0; i < 400; i++) { if (fn()) return; await wait(2); }
  assert.fail('wartet vergeblich: ' + msg);
}
// Werte aus dem vm-Kontext haben andere Prototypen: vor dem Vergleich in einfache Werte umwandeln
const plain = (x) => JSON.parse(JSON.stringify(x));
const mid = (r) => [r.x + r.w / 2, r.y + r.h / 2];
// zwischen zwei bewussten Tipps vergeht Zeit (die Auswahl nimmt 0,4 s nach dem Öffnen und nach „+“ keinen Tipp an)
const tapUI = (PS, xy) => { PS.UI.update(1); PS.UI.input.down(xy[0], xy[1]); PS.UI.input.up(xy[0], xy[1]); };
// Karte eines Spiels in der Auswahl antippen und warten, bis sie zu ist
async function waehle(PS, id) {
  const c = PS.Spielauswahl.layout().cards.find((k) => k.id === id);
  assert.ok(c, 'Karte für ' + id);
  tapUI(PS, mid(c));
  await until(() => !PS.Spielauswahl.isOpen(), 'Auswahl schließt nach dem Wählen');
  await PS.Spiele.flush();
}
// „+“ und Haken
async function plus(PS) {
  const L = PS.Spielauswahl.layout(), c = L.cards[L.cards.length - 1];
  assert.strictEqual(c.kind, 'neu');
  tapUI(PS, mid(c));
  const chk = PS.Spielauswahl.layout().check;
  assert.ok(chk, 'Haken nach dem ersten Tippen');
  tapUI(PS, mid(chk));
  await until(() => !PS.Spielauswahl.isOpen(), 'neues Spiel');
  await PS.Spiele.flush();
}
// Elternmenü-Knopf mit zwei Tipps (Löschen, Endgültig, Wiederherstellen)
async function zweimal(PS, a) {
  await PS.Eltern.spiel(a);
  return PS.Eltern.spiel(a);
}

test('Ablauf: Migration → Spiel 1; „+“ und Elternmenü legen Spiele an; Neuladen zeigt die Auswahl; Stände bleiben getrennt', async () => {
  const g = geraet({ [LEGACY]: V2 });
  const v2 = JSON.parse(V2);
  let { PS, auswahl } = await g.seite();
  assert.strictEqual(auswahl, false, 'ein Spiel: direkt hinein');
  assert.strictEqual(PS.Spiele.list().length, 1);
  const eins = PS.Spiele.activeId();
  assert.strictEqual(PS.Spiele.list()[0].name, 'Unser Zuhause');
  assert.strictEqual(PS.state.clock, v2.zeit.clock, 'Stand aus dem alten Schlüssel');
  assert.strictEqual(g.lsMap.get(LEGACY), V2, 'alter Schlüssel bleibt liegen');
  // HUD-Knopf „Häuser“ öffnet die Auswahl (nicht im Startmodus: mit Zurück)
  assert.ok(PS.Spielauswahl.available());
  const knopf = PS.UI.layout().buttons.find((b) => b.id === 'kern:spiele');
  assert.ok(knopf, 'HUD-Knopf Häuser');
  tapUI(PS, [knopf.x + 8, knopf.y + 8]);
  assert.ok(PS.Spielauswahl.isOpen() && PS.UI.paused(), 'Auswahl offen, Spiel pausiert');
  assert.ok(PS.Spielauswahl.layout().back, 'Zurück-Knopf');
  // „+“ → neues Spiel, läuft sofort
  g.T += MIN;
  await plus(PS);
  const zwei = PS.Spiele.activeId();
  assert.notStrictEqual(zwei, eins);
  assert.strictEqual(PS.Spiele.list().length, 2);
  PS.state.clock = 0.61;
  // Elternmenü „Neues Spiel“ → drittes Spiel
  g.T += MIN;
  assert.strictEqual(await PS.Eltern.spiel('neu'), 'Neues Spiel angelegt, es läuft jetzt.');
  const drei = PS.Spiele.activeId();
  assert.ok(drei !== eins && drei !== zwei);
  PS.state.clock = 0.77;
  g.T += MIN;
  await PS.Spiele.store(PS.state, { sofort: true });

  // Neuladen: drei Spiele → Auswahl im Startmodus, das zuletzt gespielte ist geladen
  ({ PS, auswahl } = await g.seite());
  assert.strictEqual(auswahl, true);
  assert.ok(PS.Spielauswahl.isOpen() && PS.Spielauswahl.state().start && !PS.Spielauswahl.layout().back);
  assert.strictEqual(PS.Spiele.activeId(), drei);
  assert.strictEqual(PS.state.clock, 0.77);
  assert.deepStrictEqual(plain(PS.Spielauswahl.layout().cards.map((c) => c.id)), [eins, zwei, drei, null], 'feste Plätze nach erstellt, + zuletzt');
  // hin und her wechseln: jedes Spiel behält seinen Stand
  g.T += MIN;
  await waehle(PS, eins);
  assert.strictEqual(PS.Spiele.activeId(), eins);
  assert.strictEqual(PS.state.clock, v2.zeit.clock);
  PS.state.clock = 0.33;
  PS.Spielauswahl.open();
  g.T += MIN;
  await waehle(PS, zwei);
  assert.strictEqual(PS.state.clock, 0.61);
  PS.Spielauswahl.open();
  g.T += MIN;
  await waehle(PS, eins);
  assert.strictEqual(PS.state.clock, 0.33, 'Spiel 1 hat seinen Stand von vor dem Wechsel');
  // das laufende Spiel antippen: nur zu, nichts geladen
  const S = PS.state;
  PS.Spielauswahl.open();
  await waehle(PS, eins);
  assert.strictEqual(PS.state, S);
});

test('Ablauf: Papierkorb, ältere Stände, Sichern und Laden, Grenze von 6 Spielen', async () => {
  const g = geraet();
  let { PS } = await g.seite();
  const eins = PS.Spiele.activeId();
  for (let i = 0; i < 2; i++) { g.T += MIN; await PS.Eltern.spiel('neu'); }
  const [drei, zwei] = PS.Spiele.list().map((m) => m.id);
  await PS.Eltern.spiel('spielen|' + eins);
  assert.strictEqual(PS.Spiele.activeId(), eins);
  // Löschen (zwei Tipps) → Papierkorb; die Auswahl zeigt es nicht mehr; Zurückholen
  assert.match(await zweimal(PS, 'loeschen|' + drei), /liegt jetzt 30 Tage im Papierkorb/);
  assert.strictEqual(PS.Spiele.list().length, 2);
  PS.Spielauswahl.open();
  assert.ok(!PS.Spielauswahl.layout().cards.some((c) => c.id === drei));
  PS.Spielauswahl.close();
  assert.deepStrictEqual(plain(PS.Eltern.model().spiele.trash.map((t) => t.id)), [drei]);
  assert.match(await PS.Eltern.spiel('holen|' + drei), /ist wieder da/);
  assert.strictEqual(PS.Spiele.list().length, 3);

  // ältere Stände: Ring alle 10 min; Wiederherstellen übernimmt beim laufenden Spiel, davor wird der Stand gesichert
  PS.state.clock = 0.2;
  g.T += 11 * MIN;
  const tA = g.T;
  await PS.Spiele.store(PS.state, { sofort: true });
  PS.state.clock = 0.7;
  g.T += 11 * MIN;
  await PS.Spiele.store(PS.state, { sofort: true });
  await PS.Eltern.spiel('staende|' + eins);
  const gens = PS.Eltern.model().spiele.games.find((x) => x.id === eins).gens;
  assert.ok(gens.length >= 2 && gens.every((x) => x.gen !== 'jetzt'), 'ältere Stände ohne „jetzt“');
  const mit02 = gens.find((x) => x.gen.indexOf('ring.') === 0 && (x.text || '').length && x.gen) &&
    (await PS.Spiele.generations(eins)).find((x) => x.t === tA && x.gen.indexOf('ring.') === 0);
  assert.ok(mit02, 'Ring-Stand von vor 11 Minuten');
  g.T += MIN;
  assert.match(await zweimal(PS, 'stand|' + eins + '|' + mit02.gen), /^Wiederhergestellt\./);
  assert.strictEqual(PS.state.clock, 0.2, 'laufendes Spiel übernimmt den älteren Stand');
  assert.ok((await PS.Spiele.generations(eins)).some((x) => x.gen === 'vor-wiederherstellen'), 'umkehrbar');
  // älterer Stand eines anderen Spiels: wird zurückgesetzt, aber nicht gewechselt
  const S = PS.state;
  const g2 = (await PS.Spiele.generations(zwei)).find((x) => x.gen !== 'jetzt');
  if (g2) {
    await zweimal(PS, 'stand|' + zwei + '|' + g2.gen);
    assert.strictEqual(PS.Spiele.activeId(), eins);
    assert.strictEqual(PS.state, S);
  }

  // Sichern → alles außer dem laufenden löschen und endgültig weg → Laden: als neue Spiele zurück
  const datei = await PS.Spiele.exportAll();
  assert.strictEqual(JSON.parse(datei).spiele.length, 3);
  for (const id of [zwei, drei]) { await zweimal(PS, 'loeschen|' + id); await zweimal(PS, 'weg|' + id); }
  assert.strictEqual(PS.Spiele.list().length, 1);
  assert.strictEqual((await PS.Spiele.trash()).length, 0);
  assert.match(await PS.Eltern.importText(datei), /^2 Spiele aus der Datei angelegt: .*Ein Spiel war schon da und wurde übersprungen\.$/);
  assert.strictEqual(PS.Spiele.list().length, 3, 'neue Spiele, nichts überschrieben, das laufende nicht doppelt');
  assert.strictEqual(PS.Spiele.activeId(), eins);
  const namen = PS.Spiele.list().map((m) => m.name);
  assert.strictEqual(new Set(namen).size, 3, 'Namen verschieden: ' + namen.join(', '));

  // bis 6: keine „+“-Karte, Elternknopf aus mit Grund; Laden meldet, was nicht passte
  for (let i = 0; i < 3; i++) { g.T += MIN; await PS.Eltern.spiel('neu'); }
  assert.strictEqual(PS.Spiele.list().length, 6);
  assert.ok(!PS.Spiele.canCreate());
  PS.Spielauswahl.open();
  const L = PS.Spielauswahl.layout();
  assert.strictEqual(L.cards.length, 6);
  assert.ok(L.cards.every((c) => c.kind === 'spiel'), 'keine + Karte');
  PS.Spielauswahl.close();
  assert.strictEqual(PS.Eltern.model().spiele.neu.off, 'Mehr als 6 Spiele gehen nicht. Erst ein Spiel löschen.');
  const anders = JSON.parse(datei);
  anders.spiele.forEach((e, i) => { e.stand.zeit.clock = 0.9; e.meta.name = 'Anders ' + i; });
  assert.match(await PS.Eltern.importText(JSON.stringify(anders)),
    /3 Spiele passten nicht mehr hinein \(höchstens 6\): „Anders 0“, „Anders 1“, „Anders 2“\. Erst Spiele löschen/);
  assert.match(await PS.Eltern.importText(datei), /3 Spiele waren schon da und wurden übersprungen\./);
  assert.strictEqual(PS.Spiele.list().length, 6);

  // nach dem Neuladen ist alles noch da
  ({ PS } = await g.seite());
  assert.strictEqual(PS.Spiele.list().length, 6);
  assert.ok(PS.Spielauswahl.isOpen(), 'Auswahl im Startmodus');
});

test('Ablauf: kaputte neueste Generation → Rückfall auf ältere, kein stilles neues Spiel; ganz kaputt → Ersatzspiel, Auswahl zeigt das kaputte nicht', async () => {
  const g = geraet();
  let { PS } = await g.seite();
  const eins = PS.Spiele.activeId();
  PS.state.clock = 0.25;
  g.T += 11 * MIN;
  await PS.Spiele.store(PS.state, { sofort: true });
  PS.state.clock = 0.55;
  g.T += MIN;
  await PS.Spiele.store(PS.state, { sofort: true });
  g.T += MIN;
  await PS.Eltern.spiel('neu');
  const zwei = PS.Spiele.activeId();
  await PS.Eltern.spiel('spielen|' + eins);
  await PS.Spiele.flush();
  // „jetzt“ von Spiel 1 kaputt machen (wie per eval im Browser), Notfallkopie weg
  const st = g.dbs.get('puppenstube').stores.get('staende');
  st.set(eins + '/jetzt', Object.assign({}, st.get(eins + '/jetzt'), { text: '{"spiel":"puppenstube","v":2,"kaputt' }));
  g.lsMap.delete('puppenstube.notfall.v1');
  ({ PS } = await g.seite());
  assert.strictEqual(PS.Spiele.list().length, 2, 'kein neues Spiel');
  assert.strictEqual(PS.Spiele.activeId(), eins);
  assert.ok(PS.Spielauswahl.isOpen());
  await waehle(PS, eins);                 // läuft schon: nur zu
  assert.strictEqual(PS.state.clock, 0.25, 'ältere Generation (Ring) geladen');
  assert.ok(Array.from(st.keys()).some((k) => k.indexOf(eins + '/kaputt.') === 0), 'Rohstand aufgehoben');

  // Spiel 2 ganz kaputt: beim Wählen entsteht ein Ersatzspiel daneben; danach zeigt die Auswahl das kaputte nicht
  for (const k of Array.from(st.keys())) if (k.indexOf(zwei + '/') === 0) st.set(k, Object.assign({}, st.get(k), { text: 'x' }));
  PS.Spielauswahl.open();
  g.T += MIN;
  await waehle(PS, zwei);
  const ersatz = PS.Spiele.activeId();
  assert.ok(ersatz !== zwei && ersatz !== eins);
  assert.strictEqual(PS.Spiele.list().length, 3);
  assert.ok(PS.Spiele.list().find((m) => m.id === zwei).unbrauchbar);
  PS.Spielauswahl.open();
  assert.ok(!PS.Spielauswahl.layout().cards.some((c) => c.id === zwei), 'kaputtes Spiel ohne Karte');
  PS.Spielauswahl.close();
  const zeile = PS.Eltern.model().spiele.games.find((x) => x.id === zwei);
  assert.match(zeile.text, /Kein brauchbarer Stand mehr/);
  assert.strictEqual(await PS.Eltern.spiel('spielen|' + zwei), 'Von diesem Spiel gibt es keinen brauchbaren Stand mehr.');
  assert.strictEqual(PS.Spiele.list().length, 3, 'kein weiteres Ersatzspiel');
  assert.strictEqual(PS.Spiele.activeId(), ersatz);
});

test('Karte und Liste zeigen die Familie im Haus: Oma mit eigenem Zuhause und Gäste (home null) zählen nicht mit', async () => {
  const g = geraet();
  const { PS } = await g.seite();
  const S = PS.Sim.newState();
  const oma = JSON.parse(JSON.stringify(S.chars[0]));
  Object.assign(oma, { id: 'oma', home: 'anderswo' });
  const gast = Object.assign(JSON.parse(JSON.stringify(S.chars[2])), { id: 'gast', home: null });
  S.chars.push(oma, gast);
  const r = await PS.Spiele.create({ name: 'Mit Oma', S });
  const m = PS.Spiele.list().find((x) => x.id === r.id);
  assert.deepStrictEqual(plain(m.figuren.map((f) => f.id)), ['mama', 'papa', 'kind']);
  assert.strictEqual(m.anzahl, 3);
});
