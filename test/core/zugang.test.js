// Diese DOM-freien Tests prüfen die Aktionen der optionalen Lesehilfe
// an den echten Modellen, nicht an einer zweiten Spielimplementierung.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/kern');

test('Lesehilfe: Gegenstände wie im Spiel antippen, Figur wählen und abwählen', () => {
  const { PS, S } = H.game({ art: false });
  const z = PS.Zugang, radio = S.objects.find((o) => o.id === 'radio');
  assert.equal(z.model().scene, 'game');
  assert.ok(z.model().objects.some((o) => o.id === radio.id && o.label.includes('Radio')));
  assert.equal(z.perform('object', radio.id).ok, true);
  assert.equal(radio.state.on, true);
  assert.equal(z.perform('char', 'mama').ok, true);
  assert.equal(S.selectedId, 'mama');
  assert.equal(z.perform('none').ok, true);
  assert.equal(S.selectedId, null);
  assert.equal(z.perform('object', radio.id).ok, true);
  assert.equal(radio.state.on, false);
  radio.held = true;
  assert.equal(z.model().objects.some((o) => o.id === radio.id), false);
  assert.equal(z.perform('object', radio.id).ok, false);
});

test('Lesehilfe: Ortswechsel, Familienmitglied am anderen Ort, Zoom, Regie, Welt-Kamera', () => {
  const { PS, S } = H.game({ packs: ['wald'], art: false });
  const z = PS.Zugang, mama = S.chars.find((c) => c.id === 'mama');
  mama.loc = 'wald';
  assert.ok(z.model().locations.some((o) => o.id === 'wald'));
  assert.equal(z.perform('loc', 'wald').ok, true);
  assert.equal(PS.UI.loc(), 'wald');
  assert.equal(z.perform('object', 'radio').ok, false, 'nur aktueller Ort');
  assert.equal(z.perform('loc', 'zuhause').ok, true);
  assert.equal(z.perform('char', mama.id).ok, true);
  assert.equal(PS.UI.loc(), 'wald');
  assert.equal(z.perform('zoom').ok, true);
  assert.equal(PS.view.zoom, 2);
  assert.equal(z.perform('pan', 'left').ok, true);
  assert.equal(z.perform('center').ok, true);
  assert.ok(Number.isFinite(PS.view.camX) && Number.isFinite(PS.view.zoomTop));
  assert.equal(z.perform('regie').ok, true);
  assert.equal(PS.Regie.active(S), true);
  assert.equal(z.perform('regie').ok, true);
  assert.equal(PS.Regie.active(S), false);
});

test('Lesehilfe: Aktionen hinter Bildmenü, Guide und Hochformat werden nicht durchgeführt', () => {
  const { PS, S } = H.game({ art: false });
  const z = PS.Zugang, radio = S.objects.find((o) => o.id === 'radio');
  // hd-7: Der Familien-Kompass steckt in der Landkarte (erst ab zwei Orten); hier irgendeine Bildtafel
  PS.UI.panel.open({ id: 'probe:tafel', tabs: [{ icon: 'house', items: [{ id: 'x', draw() {}, tap() {} }] }] });
  assert.equal(z.model().scene, 'panel');
  assert.equal(z.perform('object', 'radio').ok, false);
  assert.equal(z.perform('close-panel').ok, true);
  assert.equal(PS.UI.panel.isOpen(), false);
  PS.UI.startGuide();
  assert.equal(z.model().scene, 'guide');
  assert.equal(z.perform('char', 'mama').ok, false);
  assert.equal(z.perform('skip-guide').ok, true);
  assert.equal(PS.UI.guideActive(), false);
  PS.view.portrait = true;
  assert.equal(z.model().scene, 'portrait');
  assert.equal(z.perform('object', 'radio').ok, false);
  assert.equal(radio.state.on, false);
  PS.view.portrait = false;
  assert.equal(z.model().scene, 'game');
});

test('Lesehilfe: Start- und Spielauswahl verwenden die normalen Eingabewege', async () => {
  const { PS } = H.game({ art: false });
  const z = PS.Zugang;
  await PS.Spiele.ready({ speicher: 'mem' });
  const created = await PS.Spiele.create();
  assert.ok(created.S);
  PS.state = created.S;
  assert.ok(PS.Titel.open());
  PS.UI.update(0.5);
  assert.equal(z.model().scene, 'title');
  assert.ok(z.model().buttons.some((o) => o.id === 'weiter' && !o.off));
  assert.equal(z.perform('object', 'radio').ok, false);
  assert.equal(z.perform('screen', 'weiter').ok, true);
  assert.ok(PS.Titel.state().leaving);
  PS.UI.update(1.0);
  PS.UI.update(0.5);
  assert.ok(!PS.Titel.isOpen());
  assert.ok(PS.Spielauswahl.open());
  PS.UI.update(0.5);
  assert.equal(z.model().scene, 'games');
  const active = z.model().buttons.find((o) => o.id === 'game:' + PS.Spiele.activeId());
  assert.ok(active);
  assert.equal(z.perform('screen', active.id).ok, true);
  assert.ok(!PS.Spielauswahl.isOpen());
});
