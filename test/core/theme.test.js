// Themenfarben (02 §4.13, PS.Theme in 43-himmel.js): Rückfall, nur aktive Packs und feste Schlüssel,
// Aktivierungsreihenfolge, def.theme, clear, Wirkung auf Haus und Himmel. Spur D.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const plain = (x) => JSON.parse(JSON.stringify(x));
const VIEW = { camX: 0, viewW: 504, H: 216, extra: 0 };

// zwei Packs mit Farben: 'fruehjahr' (def.theme) vor 'herbstlaub'
function withPacks() {
  const PS = H.load({ activate: false });
  PS.Packs.register({ id: 'fruehjahr', version: 1, coreApi: 1, theme: { gras: '#00ff00', laub: '#11aa11', wolke: '#ffffff' } });
  PS.Packs.register({ id: 'herbstlaub', version: 1, coreApi: 1, optional: ['fruehjahr'] });
  PS.Packs.activate({ strict: true });
  return PS;
}

test('PS.Theme: ohne Setzer gilt der Rückfall; set nur für aktive Packs, nur feste Schlüssel und Farben #rrggbb', () => {
  const PS = H.load();
  const T = PS.Theme;
  assert.strictEqual(T.KEYS.length, 10);
  assert.strictEqual(T.get('laub', '#123456'), '#123456');
  assert.strictEqual(PS.Art.theme('gras', '#abcdef'), '#abcdef', 'PS.Art.theme liest PS.Theme');
  assert.strictEqual(T.set('wetter', { laub: '#e8a33c' }), false, 'Pack nicht aktiv');
  assert.strictEqual(T.set('grundhaus', { wolke: '#ffffff' }), false, 'kein fester Schlüssel');
  assert.strictEqual(T.set('grundhaus', { laub: 'orange' }), false, 'keine Farbe #rrggbb');
  assert.strictEqual(T.set('grundhaus', null), false);
  assert.strictEqual(T.set('grundhaus', { laub: '#E8A33C', quatsch: '#000000' }), true);
  assert.strictEqual(T.get('laub', '#123456'), '#E8A33C');
  assert.deepStrictEqual(plain(T.colors()), { laub: '#E8A33C' });
  assert.strictEqual(T.clear('grundhaus'), true);
  assert.strictEqual(T.clear('grundhaus'), false);
  assert.strictEqual(T.get('laub', '#123456'), '#123456');
});

test('Mehrere Setzer: das später aktivierte Pack gewinnt; def.theme zählt; set ersetzt die Laufzeitfarben des Packs', () => {
  const PS = withPacks();
  const T = PS.Theme;
  assert.deepStrictEqual(plain(PS.Packs.active().slice(-2)), ['fruehjahr', 'herbstlaub']);
  assert.deepStrictEqual(plain(T.colors()), { gras: '#00ff00', laub: '#11aa11' }, 'aus def.theme, ohne fremde Schlüssel');
  assert.ok(T.set('herbstlaub', { laub: '#e8a33c' }));
  assert.ok(T.set('fruehjahr', { laub: '#22cc22', boden: '#884422' }));
  assert.strictEqual(T.get('laub'), '#e8a33c', 'herbstlaub ist später aktiviert');
  assert.strictEqual(T.get('boden'), '#884422');
  assert.ok(T.set('fruehjahr', { dach: '#aa3333' }));
  assert.strictEqual(T.get('boden', 'weg'), 'weg', 'set ersetzt die Laufzeitfarben des Packs');
  assert.strictEqual(T.get('gras'), '#00ff00', 'def.theme bleibt');
  assert.ok(T.clear('herbstlaub'));
  assert.strictEqual(T.get('laub'), '#11aa11');
});

test('Themenfarben wirken: Gras, Boden und Dach des Hauses, Himmel am Tag', () => {
  const g = H.game();
  const { PS, S } = g;
  S.clock = 0.3;
  const L = PS.Loc.get();
  const paint = (fn) => {
    const cc = PS.Debug.countingContext({ log: true });
    PS.Art.begin(cc, VIEW);
    fn();
    return cc.log.join('\n');
  };
  const house = () => paint(() => L.backdrop(PS.Art, S, VIEW));
  const sky = () => paint(() => PS.Art.drawSky(S, 0, 504, L));
  const h0 = house(), s0 = sky();
  assert.ok(h0.includes(PS.C.grass) && h0.includes(PS.C.roof));
  assert.ok(PS.Theme.set('grundhaus', { gras: '#ffffff', boden: '#eeeeee', grasDunkel: '#dddddd', grasHell: '#cccccc', dach: '#4466aa', himmelOben: '#000080', himmelUnten: '#000080' }));
  const h1 = house(), s1 = sky();
  for (const col of ['#ffffff', '#eeeeee', '#dddddd', '#cccccc', '#4466aa']) assert.ok(h1.includes(',' + col + ','), col);
  assert.ok(!h1.includes(',' + PS.C.grass + ',') && !h1.includes(',' + PS.C.roof + ','), 'Gras und Dach umgefärbt');
  assert.strictEqual(h1.split('\n').length, h0.split('\n').length, 'gleich viele Rechtecke');
  assert.ok(s1.includes(',#000080,') && !s0.includes(',#000080,'));
  PS.Theme.clear('grundhaus');
  assert.strictEqual(house(), h0, 'zurück wie vorher');
  assert.strictEqual(sky(), s0);
});
