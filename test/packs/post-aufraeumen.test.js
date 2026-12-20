// Aufräumen (plan/07 §2) im Pack „post“: Postkarten sind kein Kistenkram, morgens kommen lose Karten ins Album
// (S.ext.post.sammlung), die 2 neuesten im Zuhause bleiben; mit album gibt es die Seite „Postkarten“, aus der eine
// Karte wieder herausspringt. Am Kern-Filter 'aufraeumen' (52-kiste.js) liefert post für Karten false.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'post';
const KARTE = 'post:karte';
const j = (v) => JSON.parse(JSON.stringify(v));

function spiel(packs, opts) {
  const g = H.game(Object.assign({ packs: packs || [ID], seed: 5 }, opts || {}));
  return { g, PS: g.PS, S: g.S, api: g.PS.Packs.api(ID), def: g.PS.Packs.def(ID) };
}
function karte(k, m, loc, x, level) {
  return k.PS.World.addObject(k.S, { type: KARTE, loc: loc || 'zuhause', level: level || 0, x, state: { itemData: { m: k.api.motiv(m), f: 1 } } });
}
const karten = (k) => k.S.objects.filter((o) => o.type === KARTE);
const morgen = (k) => k.PS.emit('dayStart', { S: k.S, day: k.S.day + 1, weekday: 1, workday: true });

test('Filter aufraeumen: post:karte → false (kein Kistenkram), andere Dinge unverändert', () => {
  const k = spiel();
  const o = karte(k, 'zoo', 'zuhause', 60);
  const fremd = k.S.objects.find((x) => x.type !== KARTE);
  assert.strictEqual(k.api.filterAufraeumen('kiste', { S: k.S, o, why: 'morgen' }), false);
  assert.strictEqual(k.api.filterAufraeumen('weg', { S: k.S, o: fremd }), 'weg');
  assert.strictEqual(k.PS.filter('aufraeumen', 'kiste', { S: k.S, o, why: 'morgen' }), false);
  assert.strictEqual(typeof k.def.filters.aufraeumen, 'function');
  assert.strictEqual(k.PS.Kiste.istKram(k.S, o, 'morgen'), false, 'der Kern räumt Karten nicht in die Kiste');
  assert.deepStrictEqual(j(k.PS.Packs.errors()), []);
});

test('Morgens: lose Karten ins Album, die 2 neuesten im Zuhause bleiben, unterwegs alle, gehaltene bleiben', () => {
  const k = spiel([ID, 'spielplatz']);
  const { S, PS, api } = k;
  for (const o of karten(k)) PS.World.removeObject(S, o.id);
  const alt = [karte(k, 'zoo', 'zuhause', 40), karte(k, 'zoo', 'zuhause', 70), karte(k, 'strand', 'zuhause', 100, 1)];
  const neu = [karte(k, 'berge', 'zuhause', 130), karte(k, 'wald', 'zuhause', 160, 1)];
  const weg = [karte(k, 'ballon', 'spielplatz', 80), karte(k, 'zoo', 'spielplatz', 120)];
  // eine Figur hält eine Karte: bleibt in der Hand
  const c = S.chars.find((x) => !x.item);
  assert.ok(PS.Sim.give(S, c, KARTE, { data: { m: api.motiv('oma'), f: 0 } }));
  S._viewLoc = 'zuhause';
  morgen(k);
  const rest = j(karten(k).map((o) => o.id).sort());
  assert.deepStrictEqual(rest, neu.map((o) => o.id).sort(), 'die zwei neuesten liegen noch');
  for (const o of alt.concat(weg)) assert.ok(!PS.Sim.findObj(S, o.id), o.id + ' ist im Album');
  assert.deepStrictEqual(j(api.sammlung(S)), { strand: 1, zoo: 3, ballon: 1 });
  assert.strictEqual(c.item, KARTE, 'Karte in der Hand bleibt');
  // zu sehen war nur das Zuhause: dort fliegen 3 Karten funkelnd hoch, vom Spielplatz keine
  assert.strictEqual(S._postFlug.length, 3);
  assert.ok(S._postFlug.every((e) => e.loc === 'zuhause'));
  // Flug zeichnet ohne Zufall und ohne Fehler (Render-Schicht post:flug)
  const cc = PS.Debug.countingContext({ sprites: true });
  const r0 = PS.U.rngCalls();
  PS.Art.begin(cc, H.VIEW);
  S.time += 0.6;
  const rd = PS.R.render.find((r) => r.id === 'post:flug');
  rd.draw(PS.Art, S, Object.assign({ loc: 'zuhause' }, H.VIEW));
  assert.strictEqual(PS.U.rngCalls(), r0);
  assert.ok(cc.counts.drawImage >= 3 && cc.counts.nan === 0);
  assert.ok([...cc.sprites].includes('post:karte') && [...cc.sprites].includes('post:motiv.zoo'), [...cc.sprites].join(' '));
  // nach dem Flug räumt tickSlow die Laufzeitliste auf; noch einmal morgens: die zwei bleiben (es sind nur 2)
  S.time += 2;
  k.g.run(1.2);
  assert.strictEqual((S._postFlug || []).length, 0);
  morgen(k);
  assert.strictEqual(karten(k).length, 2);
  k.g.check();
});

test('Ohne album: die Sammlung wird trotzdem geführt, karteRaus legt eine Karte hin', () => {
  const k = spiel([ID]);
  const { S, PS, api } = k;
  assert.ok(!PS.Packs.has('album'));
  for (let i = 0; i < 4; i++) karte(k, 'regenbogen', 'zuhause', 30 + i * 20);
  const vorher = karten(k).length;
  assert.ok(api.aufraeumen(S) >= 2);
  assert.strictEqual(karten(k).length, 2);
  const n = api.sammlung(S).regenbogen;
  assert.ok(n >= 2);
  const o = api.karteRaus(S, 'regenbogen', { loc: 'zuhause', level: 0, x: 200, y: 100 });
  assert.ok(o && o.type === KARTE && o.state.itemData.m === api.motiv('regenbogen'));
  assert.strictEqual(api.sammlung(S).regenbogen || 0, n - 1);
  assert.strictEqual(api.karteRaus(S, 'leuchtturm'), null, 'nicht gesammelt: nichts');
  assert.ok(vorher >= 4);
});

test('Album-Seite „Postkarten“: Kachel je Motiv mit Stapel, Antippen = Karte hüpft heraus, leer = graue Karte', () => {
  const k = spiel([ID, 'album']);
  const { S, PS, api } = k;
  const al = PS.Packs.api('album');
  assert.deepStrictEqual(j(al.seiten()), ['post:postkarten']);
  for (const o of karten(k)) PS.World.removeObject(S, o.id);
  // leer: eine graue Karte, Antippen wackelt nur
  let tabs = al.reiter(S);
  assert.strictEqual(tabs.length, 3);
  assert.strictEqual(tabs[2].icon, 'post:karte');
  assert.strictEqual(tabs[2].items.length, 1);
  assert.strictEqual(tabs[2].items[0].tap(S, PS.UI.center()), false);
  // drei Zoo-Karten und eine Oma-Karte sammeln (außer den 2 neuesten)
  for (const m of ['zoo', 'zoo', 'oma', 'zoo', 'strand', 'strand']) karte(k, m, 'zuhause', 40 + karten(k).length * 18);
  api.aufraeumen(S);
  assert.deepStrictEqual(j(api.sammlung(S)), { oma: 1, zoo: 3 });
  tabs = al.reiter(S);
  const seite = tabs[2];
  assert.deepStrictEqual(j(seite.items.map((it) => it.id)), ['post:sammel-oma', 'post:sammel-zoo']);
  // Kacheln zeichnen: Bilder, kein Zufall, keine Fehler, ab 2 Karten Stapel und Perlen
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, H.VIEW);
  const r0 = PS.U.rngCalls();
  PS.state = S;
  seite.items[0].draw(PS.Art, 10, 10, 48, 44);
  const eins = cc.counts.drawImage;
  seite.items[1].draw(PS.Art, 60, 10, 48, 44);
  assert.strictEqual(PS.U.rngCalls(), r0);
  assert.strictEqual(eins, 3, 'Karte, Motiv, Marke');
  assert.strictEqual(cc.counts.drawImage - eins, eins + 2 + 3, 'Stapel (2 hinten) und 3 Perlen');
  assert.strictEqual(cc.counts.fillRect, 0, 'nur Bilder');
  for (const n of ['post:sammelkarte', 'post:sammelkarte.hinten', 'post:motiv.oma.gross', 'post:motiv.zoo.gross', 'post:sammelkarte.perle.blau']) assert.ok([...cc.sprites].includes(n), n);
  assert.strictEqual(cc.counts.nan, 0);
  // Antippen: Karte hüpft heraus, eine weniger
  const at = { loc: 'zuhause', level: 0, x: 220, y: 120 };
  const vor = karten(k).length;
  assert.strictEqual(seite.items[1].tap(S, at), true);
  assert.strictEqual(karten(k).length, vor + 1);
  const neu = karten(k)[karten(k).length - 1];
  assert.strictEqual(neu.state.itemData.m, api.motiv('zoo'));
  assert.ok(neu.fallY < 0, 'hüpft');
  assert.deepStrictEqual(j(api.sammlung(S)), { oma: 1, zoo: 2 });
  assert.strictEqual(seite.items[0].tap(S, at), true);
  assert.deepStrictEqual(j(api.sammlung(S)), { zoo: 2 });
  // Bildtafel des Albums mit der Seite öffnen
  assert.ok(al.oeffne(S, 'post:postkarten'));
  assert.strictEqual(PS.UI.panel.state().tab, 2);
  PS.UI.panel.close();
  // familien-editor bekommt dieselben Reiter
  assert.strictEqual(al.familienbuchReiter(S).length, 3);
  k.g.check();
});

test('Ort voll: karteRaus liefert null (Kachel wackelt), Sammlung bleibt; liegt Kram herum, wird Platz gemacht', () => {
  const k = spiel([ID, 'sport']);
  const { S, PS, api } = k;
  api.daten(S).sammlung.berge = 2;
  let i = 0;
  while (PS.World.addObject(S, { type: KARTE, loc: 'zuhause', level: 0, x: 20 + (i++ % 400), state: { itemData: { m: 1, f: 0 } } }));
  const at = { loc: 'zuhause', level: 0, x: 200, y: 100 };
  assert.strictEqual(api.karteRaus(S, 'berge', at), null);
  assert.strictEqual(api.sammlung(S).berge, 2);
  // Karten sind kein Kistenkram: eine Karte weg, ein Ball (Kram) hin; addObject legt den Ball in die Spielzeugkiste
  PS.World.removeObject(S, karten(k)[0].id);
  assert.ok(PS.World.addObject(S, { type: 'sport:ball', loc: 'zuhause', level: 0, x: 120 }));
  assert.ok(api.karteRaus(S, 'berge', at));
  assert.deepStrictEqual(j(S.kiste).map((e) => e.type), ['sport:ball']);
  assert.strictEqual(api.sammlung(S).berge, 1);
});

test('Spielstand: Sammlung hin und zurück, alte Stände ohne Sammlung, Unsinn gesäubert', () => {
  const k = spiel([ID, 'album']);
  const { S, def, api } = k;
  assert.deepStrictEqual(j(def.save.sanitize({}).sammlung), {});
  assert.deepStrictEqual(j(def.save.sanitize({ sammlung: { zoo: 4.7, oma: -2, quatsch: 3, strand: 5000, constructor: 1 } }).sammlung), { strand: 999, zoo: 4 });
  // alter Stand ohne sammlung: leer, nichts kaputt
  const alt = j(api.daten(S));
  delete alt.sammlung;
  assert.deepStrictEqual(j(def.save.sanitize(alt).sammlung), {});
  api.daten(S).sammlung.zoo = 3;
  api.daten(S).sammlung.eigen = 1;
  k.g.roundtrip();
  const w = k.g.reload();
  assert.deepStrictEqual(j(w.PS.Packs.api(ID).sammlung(w.S)), { zoo: 3, eigen: 1 });
  // ohne post geladen: die Daten bleiben liegen und kommen zurück
  const ohne = k.g.reload({ packs: ['album'] });
  const zurueck = ohne.reload({ packs: [ID, 'album'] });
  assert.deepStrictEqual(j(zurueck.PS.Packs.api(ID).sammlung(zurueck.S)), { zoo: 3, eigen: 1 });
});
