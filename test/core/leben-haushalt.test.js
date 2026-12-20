'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/kern');

test('Lebensgeschichte ist spielstandbezogen, alte Familie bleibt erhalten', () => {
  const g = H.game(), P = g.PS, S = g.S, api = P.Haushalt;
  assert.equal(api.modus(S), 'puppenstube');
  assert.equal(api.setModus(S, 'falsch'), false);
  assert.equal(api.setModus(S, 'lebensgeschichte'), true);
  assert.equal(api.person(S, 'mama').fam.partner, 'papa');
  assert.ok(api.verwandt(S, 'mama', 'kind'));
  const other = P.Sim.newState();
  assert.equal(api.modus(other), 'puppenstube');
  api.person(S, 'mama').fam.partner = null;
  api.person(S, 'papa').fam.partner = null;
  api.setModus(S, 'puppenstube');
  api.setModus(S, 'lebensgeschichte');
  assert.equal(api.person(S, 'mama').fam.partner, null, 'nicht erneut automatisch verkuppeln');
  const saved = P.Save.serialize(S);
  const restored = P.Save.apply(saved);
  assert.equal(api.modus(restored), 'lebensgeschichte');
  assert.equal(api.person(restored, 'mama').fam.partner, null);
  api.setModus(restored, 'puppenstube');
  api.setModus(restored, 'lebensgeschichte');
  assert.equal(api.person(restored, 'mama').fam.partner, null);
});

test('Ablage, gemeinsamer Wohnort und Abstammung sind getrennt', () => {
  const { PS: P, S } = H.game(), a = P.Haushalt;
  a.setModus(S, 'lebensgeschichte');
  const adult = P.Life.spawn(S, { stage: 'erwachsen' });
  const kid = P.Life.spawn(S, { stage: 'kind' });
  assert.equal(a.verwandt(S, adult, 'mama'), false);
  assert.equal(a.elternSetzen(S, kid, [adult]), true);
  assert.equal(a.elternSetzen(S, adult, [kid]), false);
  assert.equal(a.elternSetzen(S, kid, [adult, adult]), false);
  assert.ok(a.verwandt(S, kid, adult));
  assert.ok(P.Life.remove(S, adult.id, 'arbeit'));
  assert.equal(a.person(S, adult.id).id, adult.id);
  assert.ok(a.bewohner(S).some((c) => c.id === adult.id));
  assert.ok(a.verwandt(S, kid, adult));
  assert.equal(a.verschieben(S, kid, 'zuhause'), false);
});

test('Umzug lässt kein Kind ohne erwachsenen Mitbewohner zurück', () => {
  const { PS: P, S } = H.game({ packs: ['nachbarn'] }), a = P.Haushalt;
  a.setModus(S, 'lebensgeschichte');
  const m = a.person(S, 'mama'), p = a.person(S, 'papa');
  assert.ok(a.wohnorte(S).includes('nachbarn'));
  assert.ok(a.verschieben(S, m, 'nachbarn'));
  assert.equal(m.home, 'nachbarn');
  assert.equal(a.verschieben(S, p, 'nachbarn'), false);
  assert.equal(p.home, 'zuhause');
  assert.equal(a.verschieben(S, p, 'falsch'), false);
});
