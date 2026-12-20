// Prüfstand für die Kerntests (test/core): derselbe Harness wie test/helpers/harness.js, aber ohne Angabe von
// opts.packs werden nur die Kernpacks geladen (packs: [] = grundhaus und katze), nicht alle Packs aus src/packs.
// So bleiben die Kerntests grün, egal welche Packs im Baum liegen (Kernpflege K1). Wer mit allen Packs prüfen
// will, sagt es ausdrücklich: H.game({ packs: 'all' }) (Vertragstests). H.files() ohne packs = nur Kernpacks;
// die Erkennungsregel selbst prüft test/core/manifest.test.js mit dem Harness.
'use strict';
const H = require('./harness');

const kern = (opts) => Object.assign({ packs: [] }, opts || {});

module.exports = Object.assign({}, H, {
  files: (opts) => H.files(kern(opts)),
  load: (opts) => H.load(kern(opts)),
  loadGlobal: (opts) => H.loadGlobal(kern(opts)),
  game: (opts) => H.game(kern(opts)),
  drawScene: (name, opts) => H.drawScene(name, kern(opts)),
});
