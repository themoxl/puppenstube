// Startbildschirm und „Familie gründen“ im Zusammenspiel (plan/06, Integrator start/int): echtes PS.Spiele
// (IndexedDB-Attrappe, Neuladen mit demselben Speicher), echter Startbildschirm (64-titel.js), echte Spielauswahl,
// echtes Elternmenü und das echte Familienbuch mit Haustieren. Geprüft wird, was die Spuren einzeln nur mit Attrappen
// sahen: Das Starthaus des Startbildschirms wird nie ein Spiel (außer mit „Gleich losspielen“), Gründen legt genau ein
// Spiel an, Abbrechen hinterlässt nichts und führt zurück (Startbildschirm, Auswahl, Elternmenü), die Hausfarbe trägt
// der Startbildschirm, bei 6 Spielen ist „Neue Familie“ aus.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');
const SP = require('../helpers/speicher');

const VIEW = { viewW: 379, H: 237, extra: 21, scale: 3.375, offX: 0, offY: 0 };
const GR = 'familien-editor:gruenden';
const EXTRA = H.files({ packs: ['haustiere', 'familien-editor'] }).filter((f) => H.files().indexOf(f) < 0);
const plain = (x) => JSON.parse(JSON.stringify(x));
const mid = (r) => [r.x + r.w / 2, r.y + r.h / 2];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, msg) {
  for (let i = 0; i < 400; i++) { if (fn()) return; await wait(2); }
  assert.fail('wartet vergeblich: ' + msg);
}
// zwischen zwei bewussten Tipps vergeht Zeit (0,4 s Doppeltipp-Schutz)
const tapUI = (PS, xy) => { PS.UI.update(1); PS.UI.input.down(xy[0], xy[1]); PS.UI.input.up(xy[0], xy[1]); };
const knopf = (PS, id) => PS.Titel.layout().buttons.find((b) => b.id === id);
const ids = (PS) => plain(PS.Titel.layout().buttons.map((b) => b.id));

// Gerät: localStorage und IndexedDB bleiben über „Neuladen“ erhalten; seite() startet wie main.js mit Startbildschirm
function geraet() {
  const g = { lsMap: new Map(), dbs: new Map() };
  g.seite = async () => {
    const PS = SP.spiel({ ls: SP.fakeLocalStorage(g.lsMap), idb: SP.fakeIndexedDB(g.dbs), extra: EXTRA });
    const r = await PS.Main.prepare({ titel: true });
    PS.state = r.S;
    Object.assign(PS.view, VIEW);
    PS.UI.reset();
    assert.ok(PS.Titel.open());
    return { PS, r };
  };
  g.staende = () => { const d = g.dbs.get('puppenstube'); return d ? Array.from(d.stores.get('staende').keys()).sort() : []; };
  return g;
}
const fe = (PS) => PS.Packs.api('familien-editor');
// Das Elternmenü ist DOM (im Browser geprüft); hier zählt nur, wie oft es geöffnet wird
function elternmenue(PS) {
  const menu = { n: 0 };
  PS.Eltern.open = () => { menu.n++; return true; };
  return menu;
}
const spec = (stage, name) => ({ stage, look: { skin: 1, hair: 2, hairColor: 1, outfit: 1 }, voice: { pitch: 240 }, eigenschaften: [], name });
// eine Familie gründen (der Ablauf ist schon offen): zwei Erwachsene und ein Kind, Tier, Hausfarbe, Familienname, Einzug
function familie(PS, o) {
  const st = fe(PS).gruendenSchritte, S = PS.state;
  st.dazu(spec('erwachsen', 'Mama'));
  st.dazu(spec('erwachsen', 'Papa'));
  st.dazu(spec('kind'));
  assert.ok(st.weiter(S));
  const arten = fe(PS).gruendenStand().arten;
  st.tierWahl(arten.indexOf(o.tier));
  assert.ok(st.weiter(S));
  st.hausWahl(S, o.haus);
  if (o.name) st.familie(o.name);
  assert.ok(st.weiter(S), 'Einzug');
}

test('Erster Start: Neue Familie → gründen → Einzug legt genau ein Spiel an; Neuladen zeigt Weiterspielen mit ihr', async () => {
  const g = geraet();
  let { PS, r } = await g.seite();
  assert.ok(r.vorschau);
  assert.deepStrictEqual(ids(PS), ['neu', 'gleich']);
  tapUI(PS, mid(knopf(PS, 'neu')));
  await until(() => PS.UI.mode() === GR, 'Gründen beginnt');
  assert.ok(!PS.Titel.isOpen() && !PS.UI.paused(), 'Startbildschirm zu, das leere Haus lebt');
  assert.strictEqual(PS.state.chars.length, 0);
  assert.deepStrictEqual(plain(PS.Spiele.list()), [], 'das Starthaus wurde nicht gespeichert');
  familie(PS, { tier: 'hund', haus: 1, name: 'Sonne' });
  // das Anlegen läuft noch (asynchron): ein Autosave in diesem Moment darf kein zweites Spiel daraus machen
  assert.strictEqual(await PS.Spiele.store(PS.state, { sofort: true }), false, 'Autosave während des Anlegens');
  await until(() => PS.Spiele.list().length === 1, 'Spiel angelegt');
  await PS.Spiele.flush();
  const m = PS.Spiele.list()[0];
  assert.strictEqual(PS.Spiele.list().length, 1, 'genau ein Spiel, kein zweites aus dem Starthaus');
  assert.strictEqual(m.name, 'Familie Sonne');
  assert.strictEqual(m.anzahl, 3);
  assert.strictEqual(PS.Spiele.activeId(), m.id);
  assert.ok(PS.state.pets.some((p) => p.species === 'haustiere:hund'), 'der Hund ist eingezogen');
  assert.ok(!PS.state.pets.some((p) => p.species === 'katze'), 'keine Katze dazu');
  assert.deepStrictEqual(plain(PS.Packs.errors()), []);
  // weiterspielen und speichern, dann neu laden: Startbildschirm mit Weiterspielen und der Familie
  PS.state.clock = 0.5;
  assert.strictEqual(await PS.Spiele.store(PS.state, { sofort: true }), true);
  ({ PS, r } = await g.seite());
  assert.ok(!r.vorschau);
  assert.deepStrictEqual(ids(PS), ['weiter', 'neu']);
  assert.strictEqual(knopf(PS, 'weiter').m.name, 'Familie Sonne');
  assert.deepStrictEqual(plain(PS.state.chars.filter((c) => c.home === 'zuhause').map((c) => c.name)), ['Mama', 'Papa', null]);
  // der Startbildschirm zeigt das Haus in seiner Farbe (Themenfarbe dach beim Zeichnen des Zuhauses)
  PS.Theme.clear('grundhaus');
  PS.Titel.frame(PS.Debug.countingContext(), PS.state, PS.view);
  assert.strictEqual(PS.Theme.get('dach', null), PS.Packs.api('grundhaus').HAUSFARBEN[1], 'blaues Dach');
  tapUI(PS, mid(knopf(PS, 'weiter')));
  assert.ok(PS.Titel.state().leaving);
  PS.UI.update(1);
  assert.ok(!PS.Titel.isOpen() && !PS.UI.paused(), 'das Spiel läuft');
});

test('Gleich losspielen: das gezeigte Starthaus wird genau ein Spiel', async () => {
  const g = geraet();
  const { PS } = await g.seite();
  const S = PS.state;
  tapUI(PS, mid(knopf(PS, 'gleich')));
  await until(() => PS.Spiele.activeId(), 'Spiel aktiv');
  await wait(20);
  await PS.Spiele.flush();
  assert.strictEqual(PS.Spiele.list().length, 1, 'kein zweites Spiel');
  assert.strictEqual(PS.state, S);
  assert.strictEqual(PS.state.chars.length, 3, 'die bekannte Startfamilie');
  assert.strictEqual(await PS.Spiele.store(S, { sofort: true }), true, 'danach speichert es ganz normal');
});

test('Abbrechen hinterlässt nichts: vom Startbildschirm ohne Spiel, aus der Auswahl und aus dem Elternmenü', async () => {
  const g = geraet();
  let { PS } = await g.seite();
  const S0 = PS.state;
  tapUI(PS, mid(knopf(PS, 'neu')));
  await until(() => PS.UI.mode() === GR, 'Gründen beginnt');
  fe(PS).gruendenSchritte.dazu(spec('erwachsen'));
  // mit dem Finger wie im Browser: Der Abbruch wechselt im down des Modus das Spiel zurück (PS.UI.reset)
  const back = mid(fe(PS).gruendenSchritte.layout(PS.view).back);
  tapUI(PS, back);
  assert.strictEqual(PS.UI.mode(), GR, 'mit Figuren: erst wackeln');
  tapUI(PS, back);
  assert.strictEqual(PS.UI.mode(), null, 'zweiter Tipp bricht ab');
  assert.ok(PS.Titel.isOpen() && PS.state === S0, 'zurück auf dem Startbildschirm mit dem Starthaus');
  assert.strictEqual(PS.UI.mode(), null);
  await wait(20);
  await PS.Spiele.flush();
  assert.deepStrictEqual(plain(PS.Spiele.list()), []);
  assert.deepStrictEqual(g.staende(), [], 'keine Generation, kein Spiel');
  // zwei Spiele anlegen (Gleich losspielen, dann gründen), neu laden
  tapUI(PS, mid(knopf(PS, 'gleich')));
  await until(() => PS.Spiele.list().length === 1, 'erstes Spiel');
  await PS.Spiele.flush();
  PS.Titel.open();
  tapUI(PS, mid(knopf(PS, 'neu')));
  await until(() => PS.UI.mode() === GR, 'Gründen beginnt');
  familie(PS, { tier: 'katze', haus: 3 });
  await until(() => PS.Spiele.list().length === 2, 'zweites Spiel');
  await PS.Spiele.flush();
  ({ PS } = await g.seite());
  assert.deepStrictEqual(ids(PS), ['waehlen', 'weiter', 'neu']);
  const aktiv = PS.Spiele.activeId();
  // Spiel wählen → „+“ → Haken → gründen → abbrechen: die Auswahl ist wieder da, ihr Zurück führt zum Startbildschirm
  tapUI(PS, mid(knopf(PS, 'waehlen')));
  const SA = PS.Spielauswahl;
  assert.ok(SA.isOpen() && SA.state().titel);
  tapUI(PS, mid(SA.layout().cards.find((c) => c.kind === 'neu')));
  tapUI(PS, mid(SA.layout().check));
  await until(() => PS.UI.mode() === GR, 'Gründen aus der Auswahl');
  assert.ok(!SA.isOpen());
  fe(PS).gruendenSchritte.abbrechen();
  assert.ok(SA.isOpen() && SA.state().titel, 'Auswahl wieder offen');
  tapUI(PS, mid(SA.layout().back));
  assert.ok(!SA.isOpen() && PS.Titel.isOpen(), 'Zurück → Startbildschirm');
  // Elternmenü vom Startbildschirm (Zahnrad halten) → Neues Spiel → gründen → abbrechen: Menü und Startbildschirm
  const menu = elternmenue(PS);
  PS.UI.update(1);
  PS.UI.input.down(...mid(PS.Titel.layout().gear));
  for (let i = 0; i < 4; i++) PS.UI.update(0.4);
  PS.UI.input.up(...mid(PS.Titel.layout().gear));
  assert.ok(menu.n === 1 && PS.Titel.isOpen(), 'Elternmenü über dem Startbildschirm');
  assert.strictEqual(PS.Eltern.model().items[0].label, 'Zurück zum Startbildschirm');
  assert.strictEqual(await PS.Eltern.spiel('neu'), '');
  await until(() => PS.UI.mode() === GR, 'Gründen aus dem Elternmenü');
  assert.ok(!PS.Titel.isOpen());
  fe(PS).gruendenSchritte.abbrechen();
  assert.ok(menu.n === 2 && PS.Titel.isOpen(), 'Abbruch: Elternmenü über dem Startbildschirm');
  await wait(20);
  await PS.Spiele.flush();
  assert.strictEqual(PS.Spiele.list().length, 2, 'kein weiteres Spiel');
  assert.strictEqual(PS.Spiele.activeId(), aktiv);
  assert.deepStrictEqual(plain(await PS.Spiele.trash()), []);
  assert.deepStrictEqual(plain(PS.Packs.errors()), []);
});

test('Elternmenü im Spiel: Neues Spiel → gründen; Abbruch öffnet das Menü wieder, Einzug startet das neue Spiel', async () => {
  const g = geraet();
  let { PS } = await g.seite();
  tapUI(PS, mid(knopf(PS, 'gleich')));
  await until(() => PS.Titel.state().leaving, 'Kamera fährt ins Haus');
  PS.UI.update(1);
  assert.ok(!PS.Titel.isOpen() && PS.Spiele.list().length === 1);
  const menu = elternmenue(PS);
  assert.strictEqual(PS.Eltern.model().items[0].label, 'Weiterspielen');
  await PS.Eltern.spiel('neu');
  await until(() => PS.UI.mode() === GR, 'Gründen');
  fe(PS).gruendenSchritte.abbrechen();
  assert.ok(menu.n === 1 && !PS.Titel.isOpen(), 'zurück ins Menü, kein Startbildschirm');
  await PS.Eltern.spiel('neu');
  await until(() => PS.UI.mode() === GR, 'Gründen');
  familie(PS, { tier: 'hase', haus: 5, name: 'Mond' });
  await until(() => PS.Spiele.list().length === 2, 'zweites Spiel');
  assert.ok(menu.n === 1 && !PS.Titel.isOpen() && !PS.UI.paused());
  assert.strictEqual(PS.Spiele.list()[0].name, 'Familie Mond');
});

test('6 Spiele: Neue Familie ist aus und wackelt nur; die Auswahl hat kein „+“', async () => {
  const g = geraet();
  let { PS } = await g.seite();
  for (let i = 0; i < 6; i++) await PS.Spiele.create({});
  await PS.Spiele.flush();
  ({ PS } = await g.seite());
  const neu = knopf(PS, 'neu');
  assert.ok(neu.off);
  tapUI(PS, mid(neu));
  await wait(10);
  assert.ok(PS.Titel.isOpen() && PS.UI.mode() === null, 'kein Gründen');
  assert.strictEqual(PS.Spiele.list().length, 6);
  tapUI(PS, mid(knopf(PS, 'waehlen')));
  assert.ok(!PS.Spielauswahl.layout().cards.some((c) => c.kind === 'neu'));
});
