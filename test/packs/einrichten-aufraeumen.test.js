// Aufräumen (plan/07 §4) im Pack einrichten: Kaufen bei vollem Haus scheitert nie still. Die Kachel wackelt (tap →
// false), „nein“-Ton einrichten:deco_no, keine Münze geht weg. Liegt Kram herum, macht addObject (Kern, 52-kiste.js)
// selbst Platz: das Gekaufte steht, der Kram liegt in der Spielzeugkiste.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'einrichten';
const j = (v) => JSON.parse(JSON.stringify(v));

function spiel() {
  const g = H.game({ packs: [ID, 'sport'], seed: 7 });   // sport: ein Ball als Kram
  return { g, PS: g.PS, S: g.S, api: g.PS.Packs.api(ID) };
}
function geld(k, stand) {
  const W = k.PS.Wallet, log = [];
  W.enabled = () => true;
  W.canPay = (S, n) => stand.n >= n;
  W.pay = (S, n) => { if (stand.n < n) return false; stand.n -= n; log.push(n); return true; };
  W.price = (t) => (k.PS.R.types[t] && k.PS.R.types[t].catalog && k.PS.R.types[t].catalog.price) || 0;
  W.wish = () => {};
  return log;
}
function toene(k) {
  const log = [], sfx = k.PS.Sim.sfx;
  k.PS.Sim.sfx = (name, opts) => { log.push(name); return sfx(name, opts); };
  return log;
}
// teurer Katalog-Typ mit Preis
const typMitPreis = (k) => Object.keys(k.PS.R.types).find((n) => { const t = k.PS.R.types[n]; return t.catalog && t.catalog.price > 0 && !t.catalog.hidden && !t.wall; });
function voll(k) {
  let i = 0;
  const t = Object.keys(k.PS.R.types).find((n) => n === 'einrichten:gartenzwerg') || typMitPreis(k);
  while (k.PS.World.addObject(k.S, { type: t, loc: 'zuhause', level: 0, x: 10 + (i++ * 7) % 500 }));
}
const at = { loc: 'zuhause', level: 0, x: 250, y: 120 };

test('Kaufen bei vollem Haus: Kachel wackelt, „nein“-Ton, keine Münze weg; liegt Kram herum, klappt es', () => {
  const k = spiel();
  const { S, PS, api } = k;
  assert.ok(PS.audio.has('einrichten:deco_no'));
  const stand = { n: 50 }, bezahlt = geld(k, stand), ton = toene(k);
  const type = typMitPreis(k);
  voll(k);
  const vorher = S.objects.length;
  assert.strictEqual(api.kaufen(S, type, at), 'voll');
  assert.deepStrictEqual(bezahlt, [], 'nichts abgebucht');
  // über die Kachel der Bildtafel: tap → false (der Kern wackelt die Kachel) und leiser „nein“-Ton
  const tafel = api.tafel(S);
  const kachel = tafel.tabs.flatMap((t) => t.items).find((it) => it.id === type);
  assert.ok(kachel, 'Kachel im Katalog');
  ton.length = 0;
  assert.strictEqual(kachel.tap(S, at), false);
  assert.ok(ton.includes('einrichten:deco_no'), ton.join(' '));
  assert.strictEqual(stand.n, 50);
  assert.strictEqual(S.objects.length, vorher);
  // ein Ball (Kram) statt eines Zwergs: addObject legt ihn in die Spielzeugkiste, dann steht das Gekaufte und kostet
  const zwerg = S.objects.filter((o) => o.loc === 'zuhause').pop();
  PS.World.removeObject(S, zwerg.id);
  assert.ok(PS.World.addObject(S, { type: 'sport:ball', loc: 'zuhause', level: 0, x: 120 }));
  assert.strictEqual(kachel.tap(S, at), true);
  assert.strictEqual(bezahlt.length, 1);
  assert.ok(S.objects.some((o) => o.type === type));
  assert.deepStrictEqual(j(S.kiste).map((e) => e.type), ['sport:ball']);
  assert.ok(!S.objects.some((o) => o.type === 'sport:ball'));
});

test('Möbelkiste-Kachel bei vollem Haus: wackelt mit „nein“, der Eintrag bleibt in der Kiste', () => {
  const k = spiel();
  const { S, PS, api } = k;
  const type = typMitPreis(k);
  const o = PS.World.addObject(S, { type, loc: 'zuhause', level: 0, x: 200 });
  assert.ok(api.wegraeumen(S, o));
  voll(k);
  const ton = toene(k);
  const tafel = api.tafel(S, 'kiste');
  const kachel = tafel.tabs[tafel.ids.indexOf('kiste')].items[0];
  assert.strictEqual(kachel.tap(S, at), false);
  assert.ok(ton.includes('einrichten:deco_no'));
  assert.strictEqual(api.kiste(S).length, 1, 'bleibt in der Möbelkiste');
  assert.deepStrictEqual(j(PS.Packs.errors()), []);
});
