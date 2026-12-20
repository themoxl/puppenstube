// Himmel und Nacht je Ort (02 §4.12, 43-himmel.js): Breite des Ortes, Orte ohne Himmel, eigenes night,
// Standard-Nacht, Filter skyColors, ganzes Bild eines anderen Ortes. Spur D.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const TESTORT = 'test/fixtures/testort.js';

function setup() {
  const g = H.game({ extra: [TESTORT] });
  const { PS } = g;
  g.paint = (fn, loc, view) => {
    const cc = PS.Debug.countingContext({ log: true });
    const v = Object.assign({ camX: 0, viewW: 504, H: 216, extra: 0 }, view || {});
    PS.Art.begin(cc, v);
    fn(cc, loc ? PS.Loc.get(loc) : undefined, v);
    return cc;
  };
  g.sky = (loc, view) => g.paint((cc, L, v) => PS.Art.drawSky(g.S, 0, v.viewW, L), loc, view);
  g.night = (loc, view) => g.paint((cc, L, v) => PS.Art.drawNight(g.S, 0, v.viewW, L), loc, view);
  return g;
}

test('Himmel je Ort: Sonne über die Breite des Ortes, Orte ohne Himmel zeichnen keinen; ohne L der Ort der Ansicht', () => {
  const g = setup();
  g.S.clock = 0.37;                      // Mittag: Sonne in der Mitte
  const home = g.sky('zuhause').log, park = g.sky('testort').log;
  // HD (plan/04 §5.5): Sonne ist das Sprite sky.sonne (16×16 logisch), ihre Mitte steht bei Breite/2
  const sun = (log) => { const l = log.find((x) => x.startsWith('I sky.sonne ')); if (!l) return null; const p = l.split(' '); return +p[2] + p[4] / 2; };
  assert.strictEqual(sun(home), 277, 'zuhause 554 px: Sonne bei 277');
  assert.strictEqual(sun(park), 210, 'Testort 420 px: Sonne bei 210');
  assert.strictEqual(g.sky('testort:turm').counts.fillRect, 0);
  assert.strictEqual(g.sky('testort:turm').counts.drawImage || 0, 0);
  assert.strictEqual(g.sky(null, { loc: 'testort:turm' }).counts.fillRect, 0, 'Ort aus view.loc');
  assert.deepStrictEqual(g.sky(null, { loc: 'zuhause' }).log, home);
  assert.deepStrictEqual(g.sky(null).log, home, 'ohne Ort: zuhause');
  // Himmel reicht bis zum Boden des Ortes und mit view.extra über den oberen Rand
  const tall = g.sky('zuhause', { extra: 24, H: 240 }).log;
  assert.ok(tall[0].startsWith('0,-24,'), tall[0]);
});

test('Nacht je Ort: eigenes night ersetzt den Standard; Standard dunkelt draußen und Zimmer ohne Licht', () => {
  const g = setup();
  const { PS, S } = g;
  S.clock = 0.85;                        // tiefe Nacht
  assert.strictEqual(g.night('zuhause').counts.fillRect, 1 + 8, 'draußen + 8 Zimmer');
  PS.Sim.findObj(S, 'deckenlampe_kueche').state.on = true;
  assert.strictEqual(g.night('zuhause').counts.fillRect, 1 + 8 + 1, 'Küche warm beleuchtet');
  assert.strictEqual(g.night('testort').counts.fillRect, 1, 'draußen ohne Zimmer');
  assert.strictEqual(g.night('testort:keller').counts.fillRect, 0, 'drinnen ohne Himmel und Zimmer');
  const turm = g.night('testort:turm');
  assert.deepStrictEqual(Array.from(turm.log), ['0,0,300,216,#141838,0.3']);
  assert.strictEqual(turm._alpha, 1, 'globalAlpha zurück auf 1');
  S.clock = 0.3;
  assert.strictEqual(g.night('zuhause').counts.fillRect + g.night('testort:turm').counts.fillRect, 0, 'am Tag keine Nacht');
});

test('Filter skyColors färbt den Himmel (mit Ort); ohne Abonnent unverändert', () => {
  const g = setup();
  const { PS } = g;
  g.S.clock = 0.3;
  const before = g.sky('testort').log;
  let seen = null;
  PS.Events.addFilter('skyColors', (v, e) => { seen = e.loc; return { top: '#ff0000', bot: '#0000ff', dl: v.dl }; });
  const log = g.sky('testort').log;
  assert.strictEqual(seen, 'testort');
  const bands = log.filter((l) => !l.startsWith('I '));   // 28 Halbpixel-Bänder (HD), Sprites dahinter
  assert.match(bands[0], /,#ff0000,1$/);
  assert.match(bands[bands.length - 1], /,#0000ff,1$/);
  assert.notDeepStrictEqual(log, before);
});

test('Ganzes Bild anderer Orte (Render.frame mit view.loc): ohne Fehler, NaN und Spielzufall', () => {
  const g = setup();
  const { PS, S } = g;
  PS.Testort.place(S);
  for (const loc of PS.Loc.list()) {
    for (const clock of [0.3, 0.85]) {
      S.clock = clock;
      const L = PS.Loc.get(loc);
      const cc = PS.Debug.countingContext();
      const r0 = PS.U.rngCalls();
      PS.Render.frame(cc, S, { camX: 0, viewW: Math.min(400, L.width), H: 216, extra: 0, loc }, { maxZ: PS.Z.UI - 1 });
      assert.strictEqual(PS.U.rngCalls(), r0, loc + ': Zufall beim Zeichnen');
      assert.strictEqual(cc.counts.nan, 0, loc + ': NaN');
      assert.ok(cc.counts.fillRect > 0, loc);
    }
  }
});
