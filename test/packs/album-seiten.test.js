// Album: Seiten anderer Packs (plan/07 §2, api.seite). post zeigt so „Postkarten“; hier mit einem Test-Pack.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const j = (v) => JSON.parse(JSON.stringify(v));

test('seite(): fremde Seite hinter Fotos und Stickern, nur mit Kacheln und nur solange ihr Pack an ist', () => {
  const g = H.game({ packs: ['album', 'katze'], seed: 1 });
  const al = g.PS.Packs.api('album');
  assert.strictEqual(al.seite(null), false);
  assert.strictEqual(al.seite({ id: 'ohne-doppelpunkt', icon: 'x', items: () => [] }), false);
  assert.strictEqual(al.seite({ id: 'katze:fotos', icon: 'album:foto', items: 5 }), false);
  let n = 0;
  const tap = () => true;
  assert.strictEqual(al.seite({ id: 'katze:fotos', icon: 'album:foto', items: () => (n ? [{ id: 'k1', draw() {}, tap }] : []) }), true);
  assert.deepStrictEqual(j(al.seiten()), ['katze:fotos']);
  assert.strictEqual(al.reiter(g.S).length, 2, 'leere Seite fehlt');
  n = 1;
  const tabs = al.reiter(g.S);
  assert.strictEqual(tabs.length, 3);
  assert.strictEqual(tabs[2].seite, 'katze:fotos');
  assert.ok(al.oeffne(g.S, 'katze:fotos'));
  assert.strictEqual(g.PS.UI.panel.state().tab, 2);
  g.PS.UI.panel.close();
  // gleiche id noch einmal: ersetzt, keine zweite Seite
  assert.strictEqual(al.seite({ id: 'katze:fotos', icon: 'album:sticker', items: () => [{ id: 'k2', draw() {}, tap }] }), true);
  assert.strictEqual(al.reiter(g.S).length, 3);
  assert.strictEqual(al.reiter(g.S)[2].icon, 'album:sticker');
  // Seite eines Packs, das nicht an ist, fehlt
  assert.strictEqual(al.seite({ id: 'gibtsnicht:seite', icon: 'album:foto', items: () => [{ id: 'x', draw() {}, tap }] }), true);
  assert.strictEqual(al.reiter(g.S).length, 3);
});
