// Startbildschirm (plan/06 §2, Spur T1): Knöpfe für 0/1/2+/6 Spiele, Lage und Tippziele in drei Ansichten, Doppeltipp-
// Schutz, Zahnrad halten → Elternmenü, Wege zur Spielauswahl (und zurück), zu „Familie gründen“ (Attrappe von T2) und ins
// Spiel, Pause und unveränderter Stand beim Zeichnen, kein Startbildschirm mit #smoke, Ton-Freigabe und Titelmusik,
// Start ohne Spiel (PS.Main.prepare({ titel })). PS.Spiele ist eine kleine Attrappe, im Start-Test der echte Speicher.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');
const SP = require('../helpers/speicher');

// logische Ansichten wie PS.Main.resize sie für 1280×800, 1024×768 und ein Handy quer (844×390) rechnet
const VIEWS = {
  '1280x800': { viewW: 379, H: 237, extra: 21, scale: 3.375 },
  '1024x768': { viewW: 352, H: 264, extra: 48, scale: 2.909 },
  '844x390': { viewW: 400, H: 216, extra: 0, scale: 1.8 },
};
const tick = () => new Promise((r) => setImmediate(r));
const mid = (r) => [r.x + r.w / 2, r.y + r.h / 2];
const raw = (PS, xy) => { PS.UI.input.down(xy[0], xy[1]); PS.UI.input.up(xy[0], xy[1]); };
const tapUI = (PS, xy) => { PS.UI.update(1); raw(PS, xy); };
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Spiel mit n Spielen in einer PS.Spiele-Attrappe. opts.gruenden: Familienbuch hat api.gruenden (T2), opts.packs.
 * calls protokolliert play/playNew/store; opts.ergebnis: was playNew({ gruenden }) liefert (Promise-Wert).
 */
function spiel(n, opts) {
  opts = opts || {};
  const PS = H.load(opts.packs ? { packs: opts.packs } : undefined);
  PS.U.seed(1);
  PS.state = PS.Sim.newState();
  Object.assign(PS.view, { offX: 0, offY: 0 }, VIEWS[opts.view || '1280x800']);
  PS.UI.reset();
  const calls = [], log = {};
  const figuren = PS.state.chars.map((c) => ({ id: c.id, look: c.look, stage: c.stage }));
  const list = [];
  for (let i = 0; i < n; i++) {
    list.push({ id: 's' + i, name: 'Spiel ' + i, bild: null, erstellt: 10 + i, gespielt: 100 - i, tag: 1 + i, farbe: i,
      figuren: figuren.slice(0, 1 + (i % 6)), anzahl: 3, groesse: 1000 });
  }
  let aktiv = n ? 's0' : null;
  PS.Spiele = {
    list: () => list.slice(),
    activeId: () => aktiv,
    canCreate: () => list.length < 6,
    play(id) { calls.push(['play', id]); aktiv = id; return Promise.resolve(PS.state); },
    playNew(o) {
      calls.push(['playNew', o ? Object.keys(o).sort().join(',') : '']);
      if (o && o.gruenden) { log.last = o; return Promise.resolve(opts.ergebnis !== undefined ? opts.ergebnis : PS.state); }
      list.push({ id: 's' + list.length, name: 'neu', figuren: [] });
      aktiv = 's' + (list.length - 1);
      return Promise.resolve(o && o.S ? o.S : PS.state);
    },
    store(S, o) { calls.push(['store', !!(o && o.bild)]); return Promise.resolve(true); },
    lastExport: () => null, backend: () => 'mem', health: () => ({ ok: true }), trash: () => Promise.resolve([]),
    persisted: () => Promise.resolve(null), estimate: () => Promise.resolve(null),
  };
  if (opts.gruenden) {
    const api = PS.Packs.api;
    PS.Packs.api = (id) => (id === 'familien-editor' ? { gruenden() {}, oeffnen() {} } : api(id));
  }
  return { PS, T: PS.Titel, calls, list, log };
}
// Werte aus dem vm-Kontext haben andere Prototypen: vor dem Vergleich in einfache Werte umwandeln
const plain = (x) => JSON.parse(JSON.stringify(x));
const ids = (T) => plain(T.layout().buttons.map((b) => b.id));

test('Knöpfe: ohne Spiel Neue Familie + Gleich losspielen; 1 Spiel Weiterspielen + Neu; ab 2 auch Spiel wählen; bei 6 Neu aus', () => {
  let r = spiel(0);
  assert.ok(r.T.open());
  assert.deepStrictEqual(ids(r.T), ['neu', 'gleich']);
  const b0 = r.T.layout().buttons;
  assert.ok(b0[0].w > b0[1].w && b0[0].gross, 'Neue Familie ist der große Knopf');
  assert.ok(r.T.state().vorschau, 'ohne aktives Spiel nur das Starthaus');
  r = spiel(1);
  r.T.open();
  assert.deepStrictEqual(ids(r.T), ['weiter', 'neu']);
  for (const n of [2, 3, 5]) {
    r = spiel(n);
    r.T.open();
    assert.deepStrictEqual(ids(r.T), ['waehlen', 'weiter', 'neu'], n + ' Spiele');
    const L = r.T.layout().buttons;
    assert.ok(L[1].w > L[0].w && L[1].w > L[2].w, 'Weiterspielen ist der größte Knopf');
    assert.strictEqual(L[1].m.id, 's0', 'das aktive Spiel');
    assert.ok(!L[2].off);
  }
  r = spiel(6);
  r.T.open();
  const neu = r.T.layout().buttons.find((b) => b.id === 'neu');
  assert.ok(neu.off, 'bei 6 Spielen aus');
  tapUI(r.PS, mid(neu));
  assert.deepStrictEqual(plain(r.calls), [], 'antippen wackelt nur');
  assert.ok(r.T.isOpen());
});

test('Lage: drei Ansichten, alles im Bild, nichts überlappt, Tippziele ≥ 48 CSS-px, Logo über den Knöpfen', () => {
  for (const vp of Object.keys(VIEWS)) {
    for (const n of [0, 1, 3, 6]) {
      const { T } = spiel(n, { view: vp });
      T.open();
      const V = VIEWS[vp], L = T.layout(), all = L.buttons.concat([L.gear, L.ton]);
      for (const b of all) {
        assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= V.viewW && b.y + b.h <= V.H, vp + ' n=' + n + ' im Bild: ' + JSON.stringify(b));
        assert.ok(b.w * V.scale >= 48 && b.h * V.scale >= 48, vp + ' n=' + n + ' Tippziel ' + (b.id || 'knopf') + ' ≥ 48 CSS-px');
        for (const c of all) if (c !== b) assert.ok(!overlap(b, c), vp + ' n=' + n + ' überlappt: ' + (b.id || 'knopf') + '/' + (c.id || 'knopf'));
      }
      assert.ok(L.logo.x >= 0 && L.logo.x + L.logo.w <= V.viewW, vp + ' Logo passt in die Breite');
      for (const b of L.buttons) assert.ok(L.logo.y + L.logo.h + 4 <= b.y, vp + ' Logo über den Knöpfen');
      assert.ok(!overlap(L.logo, L.ton), vp + ' Logo frei vom Ton-Knopf');
      assert.ok(L.lift >= 0 && L.lift <= 60);
    }
  }
});

test('Doppeltipp-Schutz: 0,4 s nach dem Öffnen zählt kein Tipp, danach wirkt Weiterspielen', async () => {
  const { PS, T, calls } = spiel(2);
  T.open();
  const w = T.layout().buttons.find((b) => b.id === 'weiter');
  raw(PS, mid(w));
  PS.UI.update(0.2);
  raw(PS, mid(w));
  assert.ok(!T.state().leaving && T.isOpen(), 'noch nichts passiert');
  PS.UI.update(0.25);
  raw(PS, mid(w));
  assert.ok(T.state().leaving, 'jetzt geht es hinein');
  assert.deepStrictEqual(plain(calls), [], 'das geladene Spiel läuft weiter, nichts neu geladen');
  raw(PS, mid(w));
  PS.UI.update(0.8);
  assert.ok(T.isOpen(), 'Übergang läuft');
  PS.UI.update(0.15);
  assert.ok(!T.isOpen() && !PS.UI.paused(), 'nach dem Übergang läuft das Spiel');
  assert.ok(PS.view.fade && PS.view.fade.done, 'und blendet auf');
  await tick();
});

test('Pause: solange offen pausiert das Spiel, die Welt bekommt keine Finger, Zeichnen ändert den Stand nicht', () => {
  const { PS, T } = spiel(1);
  assert.ok(!PS.UI.paused());
  T.open();
  assert.ok(PS.UI.paused(), 'pausiert');
  PS.state.selectedId = null;
  const c = PS.state.chars[0], box = PS.Art.charBox(c);
  tapUI(PS, [(box.x0 + box.x1) / 2 - PS.view.camX, (box.y0 + box.y1) / 2 + PS.view.extra]);
  assert.strictEqual(PS.state.selectedId, null, 'Figur hinter dem Startbildschirm wird nicht gewählt');
  const dump = PS.Debug.dump(PS.state), time = PS.state.time, emotes = PS.state.chars.map((x) => x.emote);
  for (let i = 0; i < 12; i++) {
    PS.UI.update(0.37);
    const cc = PS.Debug.countingContext({ sprites: true });
    T.frame(cc, PS.state, PS.view);
    assert.strictEqual(cc.counts.nan, 0);
  }
  assert.strictEqual(PS.state.time, time, 'Zeichen-Uhr zurückgestellt');
  assert.deepStrictEqual(plain(PS.state.chars.map((x) => x.emote || null)), plain(emotes.map((x) => x || null)), 'Winken nur beim Zeichnen');
  assert.strictEqual(PS.Debug.dump(PS.state), dump, 'Stand unverändert');
  assert.strictEqual(PS.view.loc, PS.Loc.home, 'zeigt das Zuhause');
});

test('Zeichnen: Logo-Buchstaben, Knopfbilder, Köpfe, Text nur klein für Eltern, ohne HUD, ohne Zufall', () => {
  const { PS, T } = spiel(3);
  T.open();
  PS.UI.update(2);
  const cc = PS.Debug.countingContext({ sprites: true });
  const before = PS.U.rngCalls();
  T.frame(cc, PS.state, PS.view);
  assert.strictEqual(cc.counts.nan, 0);
  assert.strictEqual(PS.U.rngCalls(), before, 'Zeichnen zieht keinen Zufall');
  const used = new Set(cc.sprites.map((n) => n.replace(/#\d+$/, '')));
  for (let i = 0; i < 11; i++) assert.ok(used.has('ui.titel.logo.' + i), 'Buchstabe ' + i);
  for (const f of ['ui.titel.spielen', 'ui.titel.waehlen', 'ui.titel.neu', 'ui.spiele.karte.aktiv', 'ui.spiele.karte', 'ui.titel.herz']) {
    assert.ok(used.has(f), 'Frame ' + f);
  }
  assert.ok(cc.sprites.some((n) => /^fig\.kopf\./.test(n)), 'Köpfe der Familie');
  assert.strictEqual(cc.counts.other.fillText, 3, 'Name des Spiels, Spiel wählen, Neue Familie');
  assert.ok(!used.has('ui.spiele.haeuser'), 'kein HUD-Knopf Häuser');
  // ohne Spiel: großes Neu-Häuschen und kleiner Abspiel-Knopf mit der Startfamilie
  const z = spiel(0);
  z.T.open();
  const c0 = z.PS.Debug.countingContext({ sprites: true });
  z.T.frame(c0, z.PS.state, z.PS.view);
  assert.ok(c0.sprites.includes('ui.titel.neu.gross') && c0.sprites.includes('ui.titel.spielen.klein'));
  // auch über PS.UI.draw (falls jemand PS.Render.frame ruft): Ebene statt HUD
  const c1 = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(c1, PS.view);
  PS.UI.draw(c1, PS.state, PS.view);
  assert.ok(c1.sprites.includes('ui.titel.logo.0') && !c1.sprites.includes('ui.spiele.haeuser'));
});

test('Zahnrad 1,5 s halten öffnet das Elternmenü (Balken wie im Spiel); kurz tippen oder wegziehen nicht', () => {
  const { PS, T } = spiel(1);
  let menu = 0;
  PS.Eltern.open = () => { menu++; return true; };
  T.open();
  PS.UI.update(1);
  const gear = mid(T.layout().gear);
  raw(PS, gear);
  PS.UI.update(2);
  assert.strictEqual(menu, 0, 'Tippen allein öffnet nichts');
  PS.UI.input.down(...gear);
  PS.UI.update(0.8);
  assert.ok(T.state().hold > 0.5);
  const cc = PS.Debug.countingContext({ sprites: true });
  T.draw(cc, PS.state, PS.view);
  assert.ok(cc.sprites.includes('ui.knopf.aktiv'), 'Zahnrad gedrückt gezeichnet');
  PS.UI.input.move(gear[0] - 60, gear[1] - 60);       // weggezogen
  PS.UI.update(1);
  PS.UI.input.up(gear[0] - 60, gear[1] - 60);
  assert.strictEqual(menu, 0);
  PS.UI.input.down(...gear);
  PS.UI.update(0.7);
  PS.UI.update(0.7);
  assert.strictEqual(menu, 0, 'nach 1,4 s noch nicht');
  PS.UI.update(0.15);
  assert.strictEqual(menu, 1, 'nach 1,5 s das Elternmenü');
  PS.UI.input.up(...gear);
  assert.ok(T.isOpen(), 'der Startbildschirm bleibt dahinter');
});

test('Spiel wählen → Spielauswahl mit Zurück, Zurück führt zum Startbildschirm; Karte wählt das Spiel', async () => {
  const { PS, T, calls } = spiel(3);
  T.open();
  tapUI(PS, mid(T.layout().buttons.find((b) => b.id === 'waehlen')));
  const SA = PS.Spielauswahl;
  assert.ok(!T.isOpen() && SA.isOpen() && SA.state().titel, 'Auswahl offen');
  assert.ok(PS.UI.paused());
  tapUI(PS, mid(SA.layout().back));
  assert.ok(!SA.isOpen() && T.isOpen(), 'zurück zum Startbildschirm');
  tapUI(PS, mid(T.layout().buttons.find((b) => b.id === 'waehlen')));
  tapUI(PS, mid(SA.layout().cards[2]));
  await tick();
  assert.deepStrictEqual(plain(calls), [['play', 's2']]);
  assert.ok(!SA.isOpen() && !T.isOpen() && !PS.UI.paused(), 'das gewählte Spiel läuft');
});

test('Neue Familie → Familie gründen (T2-Attrappe): Startbildschirm zu, playNew({ gruenden }); Abbruch führt zurück', async () => {
  // Abbruch über das Ergebnis null
  let r = spiel(2, { gruenden: true, ergebnis: null });
  r.T.open();
  tapUI(r.PS, mid(r.T.layout().buttons.find((b) => b.id === 'neu')));
  assert.ok(!r.T.isOpen(), 'Startbildschirm zu, das Gründen liegt über dem leeren Haus');
  assert.deepStrictEqual(plain(r.calls), [['playNew', 'gruenden,onCancel,onDone,von']]);
  assert.strictEqual(r.log.last.von, 'titel');
  await tick();
  assert.ok(r.T.isOpen(), 'Abbruch: zurück zum Startbildschirm');
  // Abbruch über onCancel (Promise läuft noch), danach kein zweites Zurück
  r = spiel(1, { gruenden: true, ergebnis: new Promise(() => {}) });
  r.T.open();
  r.T.layout();
  tapUI(r.PS, mid(r.T.layout().buttons.find((b) => b.id === 'neu')));
  assert.ok(!r.T.isOpen());
  r.log.last.onCancel();
  r.log.last.onCancel();
  assert.ok(r.T.isOpen());
  // Einzug fertig: das neue Spiel läuft, kein Startbildschirm
  r = spiel(1, { gruenden: true });
  r.T.open();
  tapUI(r.PS, mid(r.T.layout().buttons.find((b) => b.id === 'neu')));
  await tick();
  assert.ok(!r.T.isOpen() && !r.PS.UI.paused());
  // aus der Spielauswahl („+“ und Haken): Abbruch öffnet die Auswahl wieder, mit Zurück zum Startbildschirm
  r = spiel(2, { gruenden: true, ergebnis: null });
  r.T.open();
  tapUI(r.PS, mid(r.T.layout().buttons.find((b) => b.id === 'waehlen')));
  const SA = r.PS.Spielauswahl, plus = SA.layout().cards[2];
  tapUI(r.PS, mid(plus));
  tapUI(r.PS, mid(SA.layout().check));
  assert.strictEqual(r.log.last.von, 'auswahl');
  assert.ok(!SA.isOpen() && !r.T.isOpen());
  await tick();
  assert.ok(SA.isOpen() && SA.state().titel && !r.T.isOpen(), 'Abbruch: Auswahl wieder offen');
  // Elternmenü „Neues Spiel“: gleicher Weg
  r = spiel(1, { gruenden: true, ergebnis: null });
  let menu = 0;
  r.PS.Eltern.open = () => { menu++; return true; };
  r.T.open();
  assert.strictEqual(await r.PS.Eltern.spiel('neu'), '');
  assert.strictEqual(r.log.last.von, 'eltern');
  await tick();
  assert.ok(r.T.isOpen() && menu === 1, 'Abbruch: Startbildschirm und Elternmenü wieder da');
});

test('Ohne Familienbuch (Pack aus): Neue Familie legt über PS.Spiele gleich ein Spiel an; Gleich losspielen nimmt das Starthaus', async () => {
  let r = spiel(1);
  assert.ok(!r.T.kannGruenden(), 'ohne Pack familien-editor kein Gründen-Ablauf');
  r.T.open();
  tapUI(r.PS, mid(r.T.layout().buttons.find((b) => b.id === 'neu')));
  await tick();
  assert.deepStrictEqual(plain(r.calls), [['playNew', 'gruenden,onCancel,onDone,von']], 'PS.Spiele entscheidet');
  assert.ok(!r.T.isOpen() && r.PS.view.fade && r.PS.view.fade.done, 'Startbildschirm zu, das neue Spiel blendet auf');
  r = spiel(0);
  r.T.open();
  const S = r.PS.state;
  tapUI(r.PS, mid(r.T.layout().buttons.find((b) => b.id === 'gleich')));
  await tick();
  assert.deepStrictEqual(plain(r.calls), [['playNew', 'S']], 'das gezeigte Starthaus wird das erste Spiel');
  assert.strictEqual(r.PS.state, S);
  assert.ok(r.T.state().leaving);
  r.PS.UI.update(1);
  assert.ok(!r.T.isOpen());
  // Weiterspielen, wenn nur das Starthaus zu sehen ist (z. B. nach „Aus Datei laden“): erst laden
  r = spiel(2);
  r.PS.Spiele.activeId = () => null;
  r.T.open();
  tapUI(r.PS, mid(r.T.layout().buttons.find((b) => b.id === 'weiter')));
  await tick();
  assert.deepStrictEqual(plain(r.calls), [['play', 's0']]);
  assert.ok(r.T.state().leaving);
});

test('Elternmenü vom Startbildschirm: erster Eintrag „Zurück zum Startbildschirm“, Spielen startet das Spiel', async () => {
  const { PS, T, calls } = spiel(2);
  T.open();
  assert.strictEqual(PS.Eltern.model().items[0].label, 'Zurück zum Startbildschirm');
  T.close();
  assert.strictEqual(PS.Eltern.model().items[0].label, 'Weiterspielen');
  T.open();
  await PS.Eltern.spiel('spielen|s1');
  assert.deepStrictEqual(plain(calls), [['play', 's1']]);
  assert.ok(T.state().leaving, 'Kamera fährt ins Haus');
});

test('Ton: der erste Tipp schaltet ihn frei und startet die Titelmusik (musik-ruhig, wenn da); Ton-Knopf schaltet', () => {
  const { PS, T } = spiel(1);
  let unlock = 0;
  const musik = [];
  PS.audio = { unlock() { unlock++; }, setMuted() {}, sfx() {}, ambient() {} };
  const api = PS.Packs.api, call = PS.Packs.call;
  PS.Packs.api = (id) => (id === 'musik-ruhig' ? { titel(on) { musik.push(on); } } : api(id));
  PS.Packs.call = (id, fn, a) => (id === 'musik-ruhig' ? fn(a) : call.apply(null, arguments));
  T.open();
  assert.strictEqual(unlock, 0);
  raw(PS, [5, 120]);
  assert.strictEqual(unlock, 1, 'erster Tipp');
  assert.deepStrictEqual(plain(musik), [true]);
  raw(PS, [5, 120]);
  assert.strictEqual(unlock, 1, 'nur einmal');
  PS.UI.update(1);
  const m0 = PS.UI.settings.muted;
  raw(PS, mid(T.layout().ton));
  assert.strictEqual(PS.UI.settings.muted, !m0, 'Ton-Knopf');
  T.close();
  assert.deepStrictEqual(plain(musik), [true, false], 'Musik aus beim Schließen');
  // ohne das Pack: nichts passiert, kein Fehler
  const r = spiel(1);
  r.T.open();
  raw(r.PS, [5, 120]);
  assert.ok(r.T.state().unlocked && r.T.isOpen());
});

test('Start: Startbildschirm außer mit #smoke/#seed (#titel erzwingt ihn); ohne Spiel wird keins angelegt', async () => {
  const PS = H.load();
  const D = PS.Debug;
  const s0 = D.smoke, e0 = D.seed;
  D.smoke = false; D.seed = undefined;
  assert.strictEqual(PS.Main.wantTitel({ hash: '' }), true);
  D.smoke = true; D.seed = 1;
  assert.strictEqual(PS.Main.wantTitel({ hash: '#smoke&seed=1' }), false);
  assert.strictEqual(PS.Main.wantTitel({ hash: '#smoke&seed=1&titel' }), true);
  assert.strictEqual(PS.Main.wantTitel({ hash: '#titel&smoke' }), true);
  D.smoke = false;
  assert.strictEqual(PS.Main.wantTitel({ hash: '#seed=3' }), false);
  D.smoke = s0; D.seed = e0;
  // echter Speicher: leeres Gerät → kein Spiel, nur das Starthaus; mit Spiel → geladen
  const dbs = new Map(), lsMap = new Map();
  let P = SP.spiel({ ls: SP.fakeLocalStorage(lsMap), idb: SP.fakeIndexedDB(dbs) });
  let r = await P.Main.prepare({ titel: true });
  assert.ok(r.titel && r.vorschau && r.S && r.S.chars.length > 0);
  assert.strictEqual(P.Spiele.list().length, 0, 'kein Spiel angelegt');
  P.state = r.S;
  Object.assign(P.view, VIEWS['1280x800']);
  P.UI.reset();
  assert.ok(P.Titel.open());
  assert.deepStrictEqual(plain(P.Titel.layout().buttons.map((b) => b.id)), ['neu', 'gleich']);
  P.Titel.update(1);
  P.Titel.tap(...mid(P.Titel.layout().buttons[1]));      // Gleich losspielen
  for (let i = 0; i < 50 && !P.Spiele.activeId(); i++) await tick();
  await P.Spiele.flush();
  assert.strictEqual(P.Spiele.list().length, 1, 'erstes Spiel angelegt');
  assert.strictEqual(P.Spiele.list()[0].farbe, 0, 'mit der bekannten Startfamilie (Farbe 0)');
  // Neuladen: das Spiel wird geladen, der Startbildschirm zeigt Weiterspielen
  P = SP.spiel({ ls: SP.fakeLocalStorage(lsMap), idb: SP.fakeIndexedDB(dbs) });
  r = await P.Main.prepare({ titel: true });
  assert.ok(!r.vorschau && P.Spiele.activeId());
  // ohne titel wie hd-3: leeres Gerät legt ein Spiel an
  P = SP.spiel({ ls: SP.fakeLocalStorage(new Map()), idb: SP.fakeIndexedDB(new Map()) });
  r = await P.Main.prepare();
  assert.ok(!r.vorschau && P.Spiele.list().length === 1);
});

test('QA start-1: Gründen endet mit null, weil ein anderes Spiel gewählt wurde → kein Startbildschirm darüber', async () => {
  let fertig;
  const r = spiel(2, { gruenden: true, ergebnis: new Promise((res) => { fertig = res; }) });
  r.T.open();
  tapUI(r.PS, mid(r.T.layout().buttons.find((b) => b.id === 'neu')));
  assert.ok(!r.T.isOpen());
  r.PS.state = r.PS.Sim.newState();   // im Elternmenü ein anderes Spiel gewählt (PS.Spiele.adopt)
  fertig(null);
  await tick();
  assert.ok(!r.T.isOpen(), 'das gewählte Spiel läuft, kein Startbildschirm');
});

test('QA start-1: Weiterspielen schwenkt die Kamera zur Familie im Garten', () => {
  const r = spiel(1);
  const S = r.PS.state;
  for (const c of S.chars) { c.loc = 'zuhause'; c.level = 0; c.x = 470 + (c.x % 10); }
  r.T.open();
  const cam0 = r.PS.view.camX;
  tapUI(r.PS, mid(r.T.layout().buttons.find((b) => b.id === 'weiter')));
  assert.ok(r.T.state().leaving);
  r.PS.UI.update(0.3);
  r.PS.UI.update(1);
  assert.ok(!r.T.isOpen());
  const V = r.PS.view;
  assert.ok(V.camX > cam0, 'Kamera nach rechts: ' + cam0 + ' → ' + V.camX);
  assert.ok(475 >= V.camX && 475 <= V.camX + V.viewW, 'die Familie ist im Bild');
  assert.strictEqual(r.T.state().musik, false, 'ohne api.titel keine Titelmusik gemeldet');
});
