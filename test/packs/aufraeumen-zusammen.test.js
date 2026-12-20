// Aufräumen (plan/07) im Zusammenspiel: echte Spielzeugkiste des Kerns (52-kiste.js) mit den echten Packs post,
// album, eiswagen, basteln, einrichten, besuch, sport und spielzeug. Prüft die Nahtstellen zwischen Spur K und P:
// Wer räumt was weg (Kiste, Album, davonfliegen, hängen bleiben), Kaufen bei vollem Haus, Hin und zurück.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const PACKS = ['post', 'album', 'eiswagen', 'basteln', 'einrichten', 'besuch', 'sport', 'spielzeug'];
const KARTE = 'post:karte', BALL = 'sport:ball', TEDDY = 'spielzeug:kuscheltier', STRAUSS = 'besuch:strauss';
const BALLON = 'eiswagen:ballon_rot', RAHMEN = 'basteln:bildrahmen';
const j = (v) => JSON.parse(JSON.stringify(v));

function spiel(seed) {
  const g = H.game({ packs: PACKS, seed: seed || 11 });
  return { g, PS: g.PS, S: g.S };
}
const hin = (k, type, x, level, state) => k.PS.World.addObject(k.S, { type, loc: 'zuhause', level: level || 0, x, state });
const imHaus = (k, type) => k.S.objects.filter((o) => o.type === type && k.PS.Loc.groupOf(o.loc || 'zuhause') === 'zuhause');
const morgen = (k) => { k.S.day = (k.S.day | 0) + 1; k.PS.emit('dayStart', { S: k.S, day: k.S.day, weekday: 1, workday: true }); };
const kisteTypen = (k) => j(k.S.kiste).reduce((m, e) => { m[e.type] = (m[e.type] || 0) + e.n; return m; }, {});

test('Typen der Packs: Kram, eigene Wege und kein Kram', () => {
  const { PS, S } = spiel();
  const T = PS.R.types;
  for (const t of [KARTE, BALL, TEDDY, STRAUSS, BALLON]) assert.ok(T[t], t);
  assert.ok(PS.Events.isFilter('aufraeumen'));
  const probe = (type, why) => PS.Kiste.istKram(S, { type, state: {} }, why);
  assert.strictEqual(probe(BALL, 'morgen'), 'kiste');
  assert.strictEqual(probe(STRAUSS, 'morgen'), 'kiste', 'Sträuße des Besuchs sind Kram (plan/07 §4)');
  assert.strictEqual(probe(KARTE, 'morgen'), false, 'Karten räumt post ins Album');
  assert.strictEqual(probe(BALLON, 'morgen'), false, 'Ballons fliegen davon');
  assert.strictEqual(probe(RAHMEN, 'morgen'), false, 'Rahmen bleiben morgens hängen');
  assert.strictEqual(probe(RAHMEN, 'platz'), 'kiste');
  assert.strictEqual(probe('besuch:schlafsack', 'morgen'), 'kiste', 'geschenkte Schlafsäcke sind Kram');
  assert.strictEqual(PS.Kiste.istKram(S, { type: 'besuch:schlafsack', state: { leih: 1 } }, 'morgen'), false, 'die der Gäste räumt besuch weg');
  assert.strictEqual(probe('besuch:paket', 'kind'), false, 'Pakete sind zum Auspacken da');
  assert.deepStrictEqual(j(PS.Packs.errors()), []);
});

test('Morgens: Kram in die Kiste (8 bleiben), Karten ins Album (2 bleiben), Ballons und Rahmen bleiben', () => {
  const k = spiel();
  const { PS, S } = k;
  for (let i = 0; i < 6; i++) hin(k, BALL, 30 + i * 12);
  for (let i = 0; i < 6; i++) hin(k, TEDDY, 120 + i * 12);
  for (let i = 0; i < 4; i++) hin(k, STRAUSS, 220 + i * 12);
  for (let i = 0; i < 5; i++) hin(k, KARTE, 300 + i * 14, 0, { itemData: { m: i, f: 1 } });
  const ballon = hin(k, BALLON, 400);
  const rahmen = hin(k, RAHMEN, 60, 1);
  const kramVorher = imHaus(k, BALL).length + imHaus(k, TEDDY).length + imHaus(k, STRAUSS).length;
  assert.ok(kramVorher >= 16);
  morgen(k);
  const kramNachher = imHaus(k, BALL).length + imHaus(k, TEDDY).length + imHaus(k, STRAUSS).length;
  assert.strictEqual(kramNachher, PS.Kiste.KEEP, 'die 8 neuesten Kram-Dinge bleiben liegen');
  assert.strictEqual(PS.Kiste.anzahl(S), kramVorher - PS.Kiste.KEEP);
  assert.ok(imHaus(k, STRAUSS).length === 4, 'die neuesten (Sträuße) liegen noch');
  assert.strictEqual(imHaus(k, KARTE).length, 2, 'die 2 neuesten Karten bleiben');
  const sammlung = PS.Packs.api('post').sammlung(S);
  assert.strictEqual(Object.values(sammlung).reduce((a, b) => a + b, 0), 3, 'drei Karten im Album');
  assert.ok(!Object.keys(kisteTypen(k)).some((t) => t === KARTE || t === BALLON || t === RAHMEN), JSON.stringify(kisteTypen(k)));
  assert.ok(PS.Sim.findObj(S, ballon.id), 'Ballon ist noch da (fliegt erst später davon)');
  assert.ok(PS.Sim.findObj(S, rahmen.id), 'Rahmen hängt noch');
  // gleiche Dinge liegen zusammen (n), Spielzeugkiste zeigt ein Häufchen
  assert.ok(j(S.kiste).some((e) => e.n > 1));
  const box = S.objects.find((o) => o.type === 'toybox');
  assert.ok(box, 'Spielkiste im Grundhaus');
  assert.strictEqual(PS.R.types.toybox.sprite(box, S), 'toybox.voll');
  assert.deepStrictEqual(j(PS.Packs.errors()), []);
  k.g.check();
  k.g.roundtrip();
});

test('Volles Haus: Kaufen, Päckchen auspacken und Karte aus dem Album klappen, Kram wandert in die Kiste', () => {
  const k = spiel();
  const { PS, S } = k;
  const max = PS.LIMITS.objectsPerLoc;
  let i = 0;
  const hier = () => S.objects.filter((o) => (o.loc || 'zuhause') === 'zuhause').length;
  while (hier() < max) assert.ok(hin(k, i % 2 ? BALL : TEDDY, 20 + (i++ * 9) % 480), 'Platz bis zur Grenze');
  assert.strictEqual(hier(), max);
  // Katalog (einrichten): kaufen, das Ding steht, der älteste Kram liegt in der Kiste
  const ein = PS.Packs.api('einrichten');
  const type = Object.keys(PS.R.types).find((n) => { const t = PS.R.types[n]; return t.catalog && !t.catalog.hidden && !t.wall && !t.ceiling && n.indexOf('einrichten:') === 0; });
  assert.ok(type, 'ein Katalog-Ding');
  const r = ein.kaufen(S, type, { loc: 'zuhause', level: 0, x: 250 });
  assert.notStrictEqual(r, 'voll', 'Kaufen scheitert nicht');
  assert.ok(S.objects.some((o) => o.type === type));
  assert.strictEqual(hier(), max);
  assert.strictEqual(PS.Kiste.anzahl(S), 1);
  // Album: eine Karte springt heraus (wieder macht addObject Platz)
  const post = PS.Packs.api('post');
  post.daten(S).sammlung.zoo = 2;
  assert.ok(post.karteRaus(S, 'zoo', { loc: 'zuhause', level: 0, x: 200 }));
  assert.strictEqual(post.sammlung(S).zoo, 1);
  assert.strictEqual(PS.Kiste.anzahl(S), 2);
  // Paket des Besuchs: das Geschenk findet Platz
  const paket = S.objects.find((o) => o.type === TEDDY);
  PS.World.removeObject(S, paket.id);
  const p = hin(k, 'besuch:paket', 260);
  assert.ok(p);
  const was = PS.Packs.api('besuch').paketOeffnen(S, p, null);
  assert.ok(was, 'Paket geht auf');
  assert.strictEqual(hier() <= max, true);
  // Kiste ausräumen: der Ball hüpft neben die Spielkiste, eins weniger darin
  const box = S.objects.find((o) => o.type === 'toybox');
  const vor = PS.Kiste.anzahl(S), voll = hier() >= max;
  const idx = PS.Kiste.inhalt(S).findIndex((e) => e.type === BALL || e.type === TEDDY);
  const o = PS.Kiste.raus(S, idx, box);
  assert.ok(o, 'Ding kommt heraus');
  assert.strictEqual(PS.Kiste.anzahl(S), vor - 1 + (voll ? 1 : 0), 'im vollen Haus wandert dafür der älteste Kram hinein');
  assert.ok(Math.abs(o.x - box.x) < 80, 'neben der Kiste');
  assert.ok(hier() <= max);
  assert.deepStrictEqual(j(PS.Packs.errors()), []);
  k.g.run(3);                                   // das offene Paket funkelt weg
  k.g.check();
  k.g.roundtrip();
});

test('Viele Tage spielen: Zuhause bleibt klein, Kiste ≤ 60 Einträge (je ≤ 9), Album begrenzt, Hin und zurück gleich', () => {
  const k = spiel(3);
  const { PS, S } = k;
  const kram = [BALL, TEDDY, STRAUSS, BALLON];
  for (let d = 0; d < 12; d++) {
    for (let i = 0; i < 18; i++) hin(k, kram[(d + i) % kram.length], 20 + ((d * 31 + i * 23) % 470));
    for (let i = 0; i < 4; i++) hin(k, KARTE, 30 + i * 40, 0, { itemData: { m: (d + i) % 13, f: i % 4 } });
    morgen(k);
    const hier = S.objects.filter((o) => (o.loc || 'zuhause') === 'zuhause').length;
    assert.ok(hier < 110, 'Tag ' + d + ': ' + hier + ' Objekte zuhause');
    assert.ok(S.kiste.length <= PS.LIMITS.kiste, 'Einträge: ' + S.kiste.length);
    assert.ok(S.kiste.every((e) => e.n >= 1 && e.n <= PS.LIMITS.kisteN));
  }
  assert.ok(imHaus(k, KARTE).length <= 2);
  assert.ok(Object.values(PS.Packs.api('post').sammlung(S)).every((n) => n >= 1 && n <= 999));
  assert.deepStrictEqual(j(PS.Packs.errors()), []);
  k.g.check();
  k.g.roundtrip();
});

// ---------------------------------------------------------------------------
// Nachbesserung nach der QA aufr-1 (Entscheidungen der Eltern bzw. des Planers, plan/07 §8)
test('QA aufr-1: Karte auf die Kiste fliegt ins Album; Elternmenü legt auch lose Karten ins Album und sagt es', () => {
  const k = spiel();
  const { PS, S } = k;
  const post = PS.Packs.api('post');
  for (const o of S.objects.filter((x) => x.type === KARTE)) PS.World.removeObject(S, o.id);
  const box = S.objects.find((o) => o.type === 'toybox');
  const L = PS.Loc.get('zuhause'), r = L.objRect(box);
  const karte = hin(k, KARTE, box.x + 70, 0, { itemData: { m: post.motiv('zoo'), f: 1 } });
  const vor = post.sammlung(S).zoo | 0;
  PS.Sim.Cmd.pickObj(S, karte);
  PS.Sim.Cmd.holdObj(S, karte, r.x + r.w / 2, r.y + 2);
  PS.Sim.Cmd.dropObj(S, karte, r.x + r.w / 2, r.y + 2);
  assert.ok(!PS.Sim.findObj(S, karte.id), 'die Karte liegt nicht vor der Kiste');
  assert.strictEqual(post.sammlung(S).zoo, vor + 1, 'sie ist im Album');
  assert.ok(box.state.wiggle > 0, 'die Kiste wackelt (plopp)');
  assert.ok(!j(S.kiste).some((e) => e.type === KARTE), 'nicht in der Kiste');
  // Ballon auf die Kiste: bleibt draußen, hüpft aber neben die Kiste (die Kiste bleibt frei)
  const ballon = hin(k, BALLON, box.x + 90);
  PS.Sim.Cmd.pickObj(S, ballon);
  PS.Sim.Cmd.holdObj(S, ballon, r.x + r.w / 2, r.y + 2);
  PS.Sim.Cmd.dropObj(S, ballon, r.x + r.w / 2, r.y + 2);
  assert.ok(PS.Sim.findObj(S, ballon.id));
  assert.ok(ballon.x + 8 <= box.x || ballon.x >= box.x + 16, 'neben der Kiste: ' + ballon.x + ' / ' + box.x);
  // Elternmenü: Kram in die Kiste, alle losen Karten ins Album (auch die 2 neuesten)
  for (let i = 0; i < 3; i++) hin(k, BALL, 40 + i * 12);
  for (let i = 0; i < 2; i++) hin(k, KARTE, 120 + i * 20, 0, { itemData: { m: i, f: 1 } });
  assert.strictEqual(PS.Eltern.act('kern:kiste'), '3 Dinge in die Spielzeugkiste geräumt, 2 Postkarten ins Album gelegt.');
  assert.strictEqual(imHaus(k, KARTE).length, 0);
  hin(k, KARTE, 120, 0, { itemData: { m: 3, f: 1 } });
  assert.strictEqual(PS.Eltern.act('kern:kiste'), '1 Postkarte ins Album gelegt.');
  assert.deepStrictEqual(j(PS.Packs.errors()), []);
  k.g.check();
});

test('QA aufr-1: Essen nur einfach weg (Katalog und Riesen-Ernte in die Kiste); Fundmünzen in den Stapel; Fest-Eier bleiben', () => {
  const g = H.game({ packs: ['garten', 'kita', 'kochen', 'wetter', 'feste', 'geld', 'post'], seed: 4 });
  const { PS, S } = g;
  const probe = (type, why) => PS.Kiste.istKram(S, { type, state: {} }, why || 'morgen');
  assert.strictEqual(probe('garten:moehre'), 'weg', 'einfache Ernte: zurück in den Kühlschrank');
  assert.strictEqual(probe('garten:riesenkuerbis'), 'kiste', 'Riesen-Ernte ist eine Trophäe');
  assert.strictEqual(probe('kita:brotdose'), 'kiste', 'Katalogding');
  assert.strictEqual(probe('wetter:kakao'), 'kiste', 'Katalogding');
  assert.strictEqual(probe('kochen:kuchen'), 'weg', 'Gericht');
  // Fundmünze: nie in die Kiste, sondern in den Stapel (+1)
  const geld = PS.Packs.api('geld');
  assert.strictEqual(probe('geld:muenze'), 'weg');
  const m = PS.World.addObject(S, { type: 'geld:muenze', loc: 'zuhause', level: 0, x: 60 });
  const vor = geld.stand(S);
  PS.Kiste.tidy(S, 'eltern');
  assert.ok(!PS.Sim.findObj(S, m.id));
  assert.strictEqual(geld.stand(S), vor + 1, 'Münze im Stapel');
  assert.ok(!j(S.kiste).some((e) => e.type === 'geld:muenze'));
  // Münze auf die Kiste gezogen: auch in den Stapel
  const box = S.objects.find((o) => o.type === 'toybox');
  const r = PS.Loc.get('zuhause').objRect(box);
  const m2 = PS.World.addObject(S, { type: 'geld:muenze', loc: 'zuhause', level: 0, x: box.x + 60 });
  PS.Sim.Cmd.pickObj(S, m2);
  PS.Sim.Cmd.holdObj(S, m2, r.x + r.w / 2, r.y + 2);
  PS.Sim.Cmd.dropObj(S, m2, r.x + r.w / 2, r.y + 2);
  assert.ok(!PS.Sim.findObj(S, m2.id));
  assert.strictEqual(geld.stand(S), vor + 2);
  // Eierfest läuft über den Morgen: versteckte Eier bleiben liegen, kein Ei in der Kiste
  const feste = PS.Packs.api('feste');
  assert.ok(feste.feiern(S, 'eierfest', {}));
  const eier = feste.eierVersteckt(S);
  assert.ok(eier >= 5, 'Eier versteckt: ' + eier);
  for (let i = 0; i < 12; i++) PS.World.addObject(S, { type: 'kita:brotdose', loc: 'zuhause', level: 0, x: 30 + i * 9 });
  PS.Kiste.aufraeumen(S, 'morgen');
  assert.strictEqual(feste.eierVersteckt(S), eier, 'alle versteckten Eier liegen noch');
  assert.ok(!j(S.kiste).some((e) => e.type === 'feste:ei'), JSON.stringify(j(S.kiste)));
  assert.ok(j(S.kiste).some((e) => e.type === 'kita:brotdose'), 'anderer Kram kam in die Kiste');
  // nach dem Fest: ungefundene Eier ins Körbchen (feste räumt selbst auf)
  feste.beenden(S);
  assert.strictEqual(feste.eierVersteckt(S), 0);
  assert.deepStrictEqual(j(PS.Packs.errors()), []);
  g.check();
  g.roundtrip();
});
