// Elternmenü (02 §4.16, 03 §5.7): aus Registry-Einträgen erzeugt, ohne DOM über PS.Eltern.model/act/set/setPack.
// Spur C.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

function spiel(defs) {
  const PS = H.load({ activate: false });
  for (const d of defs || []) PS.Packs.register(d);
  PS.Packs.activate({ strict: true });
  PS.U.seed(1);
  PS.state = PS.Sim.newState();
  return { PS, S: PS.state };
}
const plain = (x) => JSON.parse(JSON.stringify(x));

const PROBE = {
  id: 'probe', version: 3, coreApi: 1, title: 'Probe', canDisable: true,
  ui: {
    parentMenu: [
      { id: 'probe:reset', label: 'Alle wieder jung machen', order: 50, danger: true, confirm: 'Sicher? Noch einmal tippen', run() { return 'Erledigt.'; } },
      { id: 'probe:hallo', label: 'Hallo', order: 5, run() { return 'Hallo!'; } },
    ],
    settings: {
      tempo: { label: 'Älterwerden', type: 'choice', choices: [['aus', 'Aus'], ['langsam', 'Langsam']], default: 'aus' },
      laut: { label: 'Laute Tiere', type: 'toggle', default: false },
    },
  },
};

test('Einträge: erst Kern (ohne Vollbild unter Node), dann je Pack nach order, Weiterspielen zuerst', () => {
  // Neues Spiel, Sichern und Laden stehen im Abschnitt „Spiele“ (plan/05 §3, test/core/eltern-spiele.test.js)
  const { PS } = spiel([PROBE]);
  const ids = PS.Eltern.model().items.map((i) => i.id);
  assert.deepStrictEqual(plain(ids), ['kern:weiter', 'kern:aufraeumen', 'kern:kiste', 'kern:spielweise', 'probe:hallo', 'probe:reset']);
  assert.strictEqual(PS.Eltern.act('probe:hallo'), 'Hallo!');
  assert.strictEqual(PS.Eltern.act('gibtsnicht'), null);
});

test('Abschnitte je Pack mit Pack-Titel: Einträge und Einstellungen zusammen, gefährliche zuletzt, confirm heißt zwei Tipps', () => {
  const ZWEI = {
    id: 'zwei', version: 1, coreApi: 1, title: 'Zweites Pack',
    ui: {
      parentMenu: [
        { id: 'zwei:weg', label: 'Alles weg', order: 1, danger: true, run() { return 'Weg.'; } },
        { id: 'zwei:frage', label: 'Mit Rückfrage', order: 9, confirm: 'Echt? Noch einmal', run() { return 'Gefragt.'; } },
        { id: 'zwei:a', label: 'A', order: 5, run() { return 'A.'; } },
      ],
      settings: { an: { label: 'Zwei an', type: 'toggle', default: true } },
    },
  };
  const NUR = { id: 'nur', version: 1, coreApi: 1, ui: { settings: { x: { label: 'Nur Einstellung', type: 'toggle', default: false } } } };
  const LEER = { id: 'leer', version: 1, coreApi: 1, title: 'Ohne Menü' };
  const { PS } = spiel([PROBE, ZWEI, NUR, LEER]);
  const m = PS.Eltern.model();
  const secs = plain(m.sections.map((x) => [x.pack, x.title, x.items.map((i) => i.id), x.settings.map((t) => t.key)]));
  assert.deepStrictEqual(secs[0][3], Object.keys(PS.R.ui.settings.kern), 'alle registrierten Kern-Einstellungen erscheinen');
  assert.deepStrictEqual(secs, [
    ['kern', 'Allgemein', ['kern:weiter', 'kern:aufraeumen', 'kern:kiste', 'kern:spielweise'], Object.keys(PS.R.ui.settings.kern)],
    ['probe', 'Probe', ['probe:hallo', 'probe:reset'], ['tempo', 'laut']],
    ['zwei', 'Zweites Pack', ['zwei:a', 'zwei:weg', 'zwei:frage'], ['an']],
    ['nur', 'nur', [], ['x']],
  ], 'Packs ohne Einträge und Einstellungen fehlen; ohne title die id');
  assert.deepStrictEqual(plain(m.items.filter((i) => i.pack === 'zwei').map((i) => [i.id, i.packTitle, i.danger])),
    [['zwei:a', 'Zweites Pack', false], ['zwei:weg', 'Zweites Pack', true], ['zwei:frage', 'Zweites Pack', false]]);
  // confirm ohne danger: auch zwei Tipps
  assert.strictEqual(PS.Eltern.act('zwei:frage'), 'Echt? Noch einmal');
  assert.strictEqual(PS.Eltern.model().items.find((i) => i.id === 'zwei:frage').label, 'Echt? Noch einmal');
  assert.strictEqual(PS.Eltern.act('zwei:frage'), 'Gefragt.');
  // danger ohne confirm: Standard-Rückfrage
  assert.ok(/Wirklich/.test(PS.Eltern.act('zwei:weg')));
  assert.strictEqual(PS.Eltern.act('zwei:a'), 'A.', 'ein anderer Eintrag entschärft');
  assert.ok(/Wirklich/.test(PS.Eltern.act('zwei:weg')));
  assert.strictEqual(PS.Eltern.act('zwei:weg'), 'Weg.');
});

test('Gefährliches braucht zwei Tipps; dazwischen steht die Rückfrage im Menü', () => {
  const { PS } = spiel([PROBE]);
  assert.strictEqual(PS.Eltern.act('probe:reset'), 'Sicher? Noch einmal tippen');
  const it = PS.Eltern.model().items.find((i) => i.id === 'probe:reset');
  assert.ok(it.armed && it.label === 'Sicher? Noch einmal tippen');
  assert.strictEqual(PS.Eltern.act('probe:reset'), 'Erledigt.');
  assert.strictEqual(PS.Eltern.act('probe:reset'), 'Sicher? Noch einmal tippen', 'danach wieder entschärft');
});

test('Möbel zurück an ihren Platz: Startaufstellung des Grundhauses', () => {
  const { PS, S } = spiel();
  const sofa = PS.Sim.findObj(S, 'sofa');
  const x0 = sofa.x;
  PS.Sim.Cmd.pickObj(S, sofa);
  PS.Sim.Cmd.holdObj(S, sofa, 450, 150);
  PS.Sim.Cmd.dropObj(S, sofa, 450, 150);
  assert.notStrictEqual(sofa.x, x0);
  assert.strictEqual(PS.Eltern.act('kern:aufraeumen'), 'Alle Möbel stehen wieder an ihrem Platz.');
  assert.strictEqual(sofa.x, x0);
  assert.ok(!sofa.held);
});

test('Einstellungen: Kern und Packs, mit Vorgabewerten; setzen meldet sich mit einem Satz', () => {
  const { PS } = spiel([PROBE]);
  // Kern bekommt mit neuen Komfortfunktionen weitere Einstellungen; Basisvertrag bleibt bestehen.
  const sets = PS.Eltern.model().settings.filter((s) => s.pack !== 'kern' || ['regie', 'einstieg', 'jahreszeiten', 'ausfluege', 'sparmodus', 'ortsleiste'].includes(s.key))
    .map((s) => [s.pack, s.key, s.type, s.value]);
  assert.deepStrictEqual(plain(sets), [
    ['kern', 'regie', 'toggle', false], ['kern', 'einstieg', 'toggle', true], ['kern', 'jahreszeiten', 'choice', '8tage'], ['kern', 'ausfluege', 'toggle', true], ['kern', 'sparmodus', 'toggle', false],
    ['kern', 'ortsleiste', 'toggle', false],   // plan/09: Ortsleiste links nur auf Wunsch der Eltern
    ['probe', 'tempo', 'choice', 'aus'], ['probe', 'laut', 'toggle', false],
  ]);
  assert.strictEqual(PS.Eltern.set('probe', 'tempo', 'langsam'), 'Älterwerden: Langsam.');
  assert.strictEqual(PS.Settings.get('probe', 'tempo'), 'langsam');
  assert.strictEqual(PS.Eltern.set('probe', 'tempo', 'turbo'), null, 'ungültige Wahl');
  assert.strictEqual(PS.Eltern.set('probe', 'laut', 1), 'Laute Tiere: an.');
  assert.strictEqual(PS.Settings.get('probe', 'laut'), true);
  assert.strictEqual(PS.Eltern.set('kern', 'sparmodus', true), 'Sparmodus (weniger Funkeln und Wolken, für ältere Tablets): an.');
  assert.strictEqual(PS.Eltern.setting('kern', 'sparmodus'), true);
  assert.strictEqual(PS.Eltern.set('probe', 'gibtsnicht', 1), null);
});

test('Inhalte: abschaltbare Packs an/aus (wirkt beim nächsten Start), Kernpacks nie', () => {
  const { PS } = spiel([PROBE]);
  assert.deepStrictEqual(plain(PS.Eltern.model().packs), [{ id: 'probe', title: 'Probe', version: 3, on: true, active: true }]);
  assert.ok(/nicht/.test(PS.Eltern.setPack('probe', false)));
  assert.deepStrictEqual(plain(PS.Eltern.disabled()), ['probe']);
  assert.strictEqual(PS.Eltern.model().packs[0].on, false);
  // QA: ein gestörtes Pack (Quarantäne) ist für Eltern erkennbar
  PS.Packs.setStrict(false);
  for (let i = 0; i < 3; i++) PS.Packs.fail('probe', new Error('kaputt'), 'test');
  PS.Packs.setStrict(true);
  assert.strictEqual(PS.Eltern.model().packs[0].quarantined, true);
  assert.strictEqual(PS.Eltern.setPack('grundhaus', false), null);
  PS.Eltern.setPack('probe', true);
  assert.deepStrictEqual(plain(PS.Eltern.disabled()), []);
  // beim nächsten Start: abgeschaltet heißt exclude
  const P2 = H.load({ activate: false });
  P2.Packs.register(PROBE);
  P2.Packs.activate({ exclude: ['probe'], strict: true });
  assert.ok(!P2.Packs.has('probe'));
  assert.ok(/probe: abgeschaltet/.test(P2.Eltern.model().info));
});

test('Info-Zeile nennt Packs mit Versionen', () => {
  const { PS } = spiel([PROBE]);
  const info = PS.Eltern.model().info;
  for (const part of ['grundhaus 1', 'katze 1', 'probe 3', 'kern 1']) assert.ok(info.includes(part), part + ' in ' + info);
});

test('Spielweisen ändern nur bekannte Einstellungen, nicht Spiele oder Paket-Schalter', () => {
  const { PS, S } = spiel([PROBE]);
  const E = PS.Eltern, before = plain(S);
  E.setPack('probe', false);
  E.set('probe', 'laut', true);
  assert.ok(E.preset('ruhig').includes('Spiele und alle Inhalte bleiben erhalten'));
  assert.strictEqual(E.setting('kern', 'regie'), true);
  assert.strictEqual(E.setting('kern', 'ausfluege'), false);
  assert.strictEqual(E.setting('probe', 'laut'), true);
  assert.deepStrictEqual(plain(E.disabled()), ['probe']);
  assert.deepStrictEqual(plain(S), before);
  assert.ok(E.profile().find((p) => p.id === 'ruhig').aktiv);
  E.preset('alltag');
  assert.strictEqual(E.setting('kern', 'regie'), false);
  assert.strictEqual(E.setting('kern', 'ausfluege'), true);
  assert.strictEqual(E.preset('gibtsnicht'), null);
});

test('Eltern-Themen enthalten jeden Pack-Schalter und finden Umlaute sowie Label', () => {
  const { PS } = spiel([PROBE]);
  const E = PS.Eltern, m = E.model();
  const gs = E.themen(m, '');
  assert.strictEqual(gs.flatMap((g) => g.packs).length, m.packs.length);
  assert.strictEqual(gs.find((g) => g.id === 'weitere').packs[0].id, 'probe');
  const search = E.themen(m, 'aelterwerden');
  assert.strictEqual(search.length, 1);
  assert.strictEqual(search[0].sections[0].settings[0].key, 'tempo');
  assert.strictEqual(E.themen(m, 'keine-uebereinstimmung').length, 0);
  assert.ok(gs.find((g) => g.id === 'komfort').sections.some((s) => s.settings.some((x) => x.key === 'sparmodus')));
});

test('Ton-Komfortregler erscheinen gruppiert und werden sofort an audio.applyVolumes weitergereicht', () => {
  const { PS } = spiel();
  const E = PS.Eltern, keys = ['tonMusik', 'tonUmgebung', 'tonAktionen'];
  const ton = E.themen(E.model(), '').find((g) => g.id === 'komfort').sections.flatMap((s) => s.settings);
  // hd-7: Musik ist die eine Musik-Lautstärke (Vorgabe Leise = 50 %, auch die Balken des Musik-Knopfs)
  for (const key of keys) assert.ok(ton.some((s) => s.key === key && s.value === (key === 'tonMusik' ? '50' : '100')));
  let calls = 0;
  PS.audio.applyVolumes = () => calls++;
  for (const key of keys) assert.ok(E.set('kern', key, '25'));
  assert.strictEqual(calls, 3);
  assert.strictEqual(E.set('kern', 'tonMusik', 'falsch'), null);
  assert.strictEqual(E.setting('kern', 'tonMusik'), '25');
});

test('Jahreszeiten „wie draußen“: S.seasonOffset passt zum Gerätedatum', () => {
  const { PS, S } = spiel();
  assert.strictEqual(PS.Eltern.applySeason(S, new Date(2026, 6, 1)), false, 'Standard: alle 8 Tage, nichts ändern');
  PS.Settings.set('kern', 'jahreszeiten', 'draussen');
  for (const [month, want] of [[0, 'winter'], [3, 'fruehling'], [6, 'sommer'], [9, 'herbst'], [11, 'winter']]) {
    S.day = 13;
    assert.ok(PS.Eltern.applySeason(S, new Date(2026, month, 15)));
    assert.strictEqual(PS.Cal.season(S), want, 'Monat ' + (month + 1));
  }
});


test('Spielweise: zweimal im Elternmenü tippen; nur dieser Spielstand ändert sich', () => {
  const { PS, S } = spiel();
  const andere = PS.Sim.newState();
  const ids = plain(S.chars.map((c) => c.id));
  assert.strictEqual(PS.Haushalt.modus(S), 'puppenstube');
  assert.match(PS.Eltern.act('kern:spielweise'), /Noch einmal/);
  assert.strictEqual(PS.Haushalt.modus(S), 'puppenstube');
  assert.match(PS.Eltern.act('kern:spielweise'), /Lebensgeschichte/);
  assert.strictEqual(PS.Haushalt.modus(S), 'lebensgeschichte');
  assert.strictEqual(PS.Haushalt.modus(andere), 'puppenstube');
  assert.strictEqual(PS.Haushalt.modus(PS.Save.apply(plain(PS.Save.serialize(S)))), 'lebensgeschichte');
  const familienbande = plain(S.chars.map((c) => c.fam));
  PS.Eltern.act('kern:spielweise');
  PS.Eltern.act('kern:spielweise');
  assert.strictEqual(PS.Haushalt.modus(S), 'puppenstube');
  assert.deepStrictEqual(plain(S.chars.map((c) => c.id)), ids);
  assert.deepStrictEqual(plain(S.chars.map((c) => c.fam)), familienbande, 'Rollen bleiben erhalten');
});
