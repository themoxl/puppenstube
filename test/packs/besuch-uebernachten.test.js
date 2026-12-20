// Übernachten (Welle B2, Pack besuch mit grosseltern): „Oma schläft bei uns“ und „die Kinder schlafen bei Oma“
// bis zum nächsten Morgen. Lücken uebernachten-1 … 10, familie-8, alltag-6.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'besuch', ORT = 'grosseltern:omahaus', SACK = 'besuch:schlafsack';

function spiel(seed, opts) {
  const g = H.game(Object.assign({ packs: [ID, 'grosseltern'], seed: seed || 1 }, opts));
  return figuren(g);
}
function figuren(g) {
  const { PS, S } = g;
  PS.Settings.set(ID, 'besuch', 'aus');            // kein Zufallsbesuch: nur unser Fall
  const gd = PS.Packs.api('grosseltern').daten(S);
  return { g, PS, S, api: PS.Packs.api(ID), def: PS.Packs.def(ID), oma: PS.Sim.findChar(S, gd.oma),
    opa: PS.Sim.findChar(S, gd.opa), kind: PS.Sim.findChar(S, 'kind'), mama: PS.Sim.findChar(S, 'mama'),
    papa: PS.Sim.findChar(S, 'papa') };
}
const uhr = (k, h) => { k.S.clock = k.PS.Cal.at(k.S, h, 0); k.PS.Time.sync(k.S); };
// laufen bis Spieltag tag, h Uhr (Stunden vor 7 gehören zum Ende des Spieltags); je Spielsekunde f()
function bis(k, tag, h, f) {
  const ziel = tag + k.PS.Cal.at(k.S, h, 0);
  while (k.S.day + k.S.clock < ziel) { k.g.run(1); if (f) f(); }
}
const ding = (k, c) => (c && c.mode === 'use' && c.use ? k.PS.Sim.findObj(k.S, c.use.objId) : null);
const typVon = (k, c) => { const o = ding(k, c); return o ? o.type : null; };
const stunde = (k) => k.PS.Cal.time(k.S).h;
const nachtsMitten = (k) => { const h = stunde(k); return h >= 23 || h < 5; };
const tiefeNacht = (k) => { const h = stunde(k); return h >= 1 && h < 5; };
const j = (v) => JSON.parse(JSON.stringify(v));

test('Oma vom Kind um 18 Uhr zu uns geschickt: klingelt, schläft in ihrem Schlafsack, Bewohner in ihren Betten, frühstückt mit, geht dann heim', () => {
  const k = spiel(1);
  const { PS, S, oma } = k;
  uhr(k, 18);
  let geklingelt = 0, uebernachtet = 0;
  PS.on('besuch:angekommen', (e) => { if (e.c === oma) geklingelt++; });
  PS.on('besuch:uebernachtet', (e) => { if (e.c === oma) uebernachtet++; });
  assert.ok(PS.Sim.Cmd.travel(S, oma, 'zuhause', { fromUser: true }));
  assert.strictEqual(oma.ext.besuch.geschickt, 'zuhause', 'merkt sich: vom Kind zu uns geschickt');
  bis(k, 0, 19);
  assert.strictEqual(PS.Life.locOf(oma), 'zuhause');
  assert.strictEqual(geklingelt, 1, 'klingelt und wird begrüßt');
  assert.strictEqual(uebernachtet, 1);
  assert.ok(oma.ext.besuch.bleibt && oma.ext.besuch.ort === 'zuhause', 'bleibt abends von selbst');
  assert.strictEqual(oma.home, ORT, 'bleibt Oma (kein setHome)');
  assert.ok(PS.Packs.api('grosseltern').istGrosselter(S, oma));
  // Nacht: niemand verliert sein Bett, Oma im eigenen Schlafsack (kein Bewohner-Bett), keine Reise
  let proben = 0, heimweg = 0;
  PS.on('travelStart', (e) => { if (e.e === oma) heimweg++; });
  bis(k, 0, 5, () => {
    if (!tiefeNacht(k)) return;
    proben++;
    assert.strictEqual(typVon(k, k.mama), 'bed_double', 'Mama im Doppelbett');
    assert.strictEqual(typVon(k, k.papa), 'bed_double', 'Papa im Doppelbett');
    assert.strictEqual(typVon(k, k.kind), 'bed_kid', 'Kind im Kinderbett');
    const o = ding(k, oma);
    assert.ok(o && o.type === SACK && o.state.gast === oma.id && o.state.leih === 1, 'Oma im eigenen Schlafsack: ' + (o && o.type));
  });
  assert.ok(proben > 10);
  assert.strictEqual(heimweg, 0, 'nachts kein Heimweg');
  // Morgen: Koffer, Frühstück mit, Oma ist noch da
  bis(k, 1, 9);
  assert.strictEqual(PS.Life.locOf(oma), 'zuhause', 'zum Frühstück noch da');
  assert.ok(oma.ext.besuch.morgen && oma.ext.besuch.essen, 'hat mitgefrühstückt');
  assert.ok(S.objects.some((o) => o.type === 'besuch:koffer' && o.state.gast === oma.id), 'Koffer steht da');
  // tagsüber heim, Schlafsack funkelt weg
  bis(k, 1, 15);
  assert.ok(!oma.ext.besuch.bleibt);
  assert.strictEqual(PS.Life.locOf(oma), ORT, 'wieder im Omahaus');
  assert.ok(!S.objects.some((o) => o.type === SACK && o.state.gast === oma.id), 'Gäste-Schlafsack ist weg');
  assert.deepStrictEqual(j(PS.Packs.errors()), []);
  k.g.check();
});

test('Kind um 16 Uhr zu Oma geschickt: bleibt abends, schläft im Schlafsack, Oma und Opa im Bett, am nächsten Tag mit einer Großen heim', () => {
  const k = spiel(1);
  const { PS, S, oma, opa, kind } = k;
  uhr(k, 16);
  const reisen = [];
  PS.on('travelStart', (e) => { if (e.e === kind) reisen.push({ to: e.to, group: e.group, h: stunde(k), day: S.day }); });
  assert.ok(PS.Sim.Cmd.travel(S, kind, ORT, { fromUser: true }));
  bis(k, 0, 19);
  assert.strictEqual(PS.Life.locOf(kind), ORT);
  assert.ok(kind.ext.besuch.bleibt && kind.ext.besuch.ort === ORT, 'bleibt bei Oma');
  assert.deepStrictEqual(j(PS.Packs.api(ID).bleibtIn(S, ORT).map((c) => c.id)), ['kind']);
  let proben = 0;
  bis(k, 0, 5, () => {
    if (!tiefeNacht(k)) return;
    proben++;
    assert.strictEqual(PS.Life.locOf(kind), ORT, 'nachts bei Oma');
    const o = ding(k, kind);
    assert.ok(o && o.type === SACK && o.state.gast === kind.id, 'Kind im Schlafsack: ' + (o && o.type));
    assert.strictEqual(typVon(k, oma), 'grosseltern:bett', 'Oma im Bett');
    assert.strictEqual(typVon(k, opa), 'grosseltern:bett', 'Opa im Bett');
  });
  assert.ok(proben > 10);
  assert.deepStrictEqual(reisen.map((r) => r.to), [ORT], 'nachts nicht heim');
  bis(k, 1, 16);
  assert.strictEqual(PS.Life.locOf(kind), 'zuhause', 'am nächsten Tag daheim');
  assert.ok(!kind.ext.besuch.bleibt && !kind.ext.besuch.geschickt);
  const heim = reisen[1];
  assert.ok(heim && heim.to === 'zuhause' && heim.day === 1 && heim.h >= 7, 'tagsüber heim: ' + JSON.stringify(heim));
  assert.ok(heim.group && heim.group.split('>')[0].split('+').some((id) => id === oma.id || id === opa.id || id === 'mama' || id === 'papa'),
    'mit einer Großen: ' + heim.group);
  assert.notStrictEqual(kind.item, 'besuch:koffer', 'Koffer daheim ausgepackt');
  assert.deepStrictEqual(j(PS.Packs.errors()), []);
  k.g.check();
});

test('Kein Bewohner verliert sein Bett: Gäste nehmen keine gebrauchten Betten, ein Gast im Kinderbett macht Platz (alltag-6)', () => {
  const k = spiel(2);
  const { PS, S, api, kind } = k;
  uhr(k, 20);
  const gast = api.klingeln(S, { spec: { stage: 'kind', look: {} } });
  k.g.run(3);
  const kb = PS.Sim.findObj(S, 'kinderbett'), db = PS.Sim.findObj(S, 'doppelbett');
  // das eigene Kind ist noch bei Oma: das Kinderbett bleibt trotzdem seins
  PS.Sim.cancel(S, kind);
  kind.loc = ORT; kind.x = 120; kind.level = 0; kind.mode = 'idle'; kind.y = PS.Loc.get(ORT).floorY(0);
  const frei = (c, o) => PS.filter('objectAvailable', true, { S, c, o });
  assert.strictEqual(frei(gast, kb), false, 'Kinderbett gehört dem Kind, auch wenn es unterwegs ist');
  assert.strictEqual(frei(gast, db), false, 'Doppelbett gehört Mama und Papa');
  assert.strictEqual(frei(k.mama, db), true, 'Bewohner unverändert');
  // ein freies Bett, das niemand braucht, darf der Gast nehmen
  const extra = PS.World.addObject(S, { type: 'bed_kid', loc: 'zuhause', level: 1, x: 240 });
  assert.ok(extra);
  assert.strictEqual(frei(gast, extra), true, 'freies Bett für den Gast');
  PS.World.removeObject(S, extra.id);
  // Gast liegt doch im Kinderbett (vom Kind hingelegt), das Kind kommt heim: der Gast steht auf
  assert.ok(api.bleibenLassen(S, gast));
  PS.Sim.cancel(S, gast);
  gast.loc = 'zuhause'; gast.level = 1; gast.x = 200; gast.mode = 'idle'; gast.y = PS.Loc.get('zuhause').floorY(1);
  assert.ok(PS.Sim.use(S, gast, kb));
  k.g.run(8);
  assert.strictEqual(typVon(k, gast), 'bed_kid');
  assert.ok(PS.Sim.Cmd.travel(S, kind, 'zuhause', { fromUser: true }));
  bis(k, 0, 23);
  // Integration: der Weg vom Omahaus dauert je nach Zufallsfolge etwas länger (nachts läuft die Uhr schnell)
  for (let s = 0; s < 120 && typVon(k, kind) !== 'bed_kid'; s++) k.g.run(1);
  assert.strictEqual(typVon(k, kind), 'bed_kid', 'Kind schläft in seinem Bett');
  const o = ding(k, gast);
  assert.ok(o && o.type === SACK && o.state.gast === gast.id, 'Gast im Schlafsack daneben');
  assert.deepStrictEqual(j(PS.Packs.errors()), []);
});

test('Bett-Geste bei Oma: Enkel abends aufs Omabett gezogen bleibt, schläft im Schlafsack davor, Opa legt sich wieder hin', () => {
  const k = spiel(3);
  const { PS, S, oma, opa, kind } = k;
  uhr(k, 22);
  kind.loc = ORT; kind.level = 0; kind.x = 150; kind.mode = 'idle'; kind.y = PS.Loc.get(ORT).floorY(0);
  const bett = S.objects.find((o) => o.type === 'grosseltern:bett');
  for (const g of [oma, opa]) { g.loc = ORT; g.level = 0; g.x = 200; g.mode = 'idle'; g.y = PS.Loc.get(ORT).floorY(0); }
  assert.ok(PS.Sim.use(S, oma, bett) && PS.Sim.use(S, opa, bett));
  k.g.run(8);
  assert.strictEqual(typVon(k, oma), 'grosseltern:bett');
  assert.strictEqual(typVon(k, opa), 'grosseltern:bett');
  // das Kind zieht den Enkel aufs Omabett (verdrängt Opa oder Oma)
  const r = PS.Loc.get(ORT).objRect(bett);
  PS.Sim.Cmd.pickUp(S, kind); PS.Sim.Cmd.hold(S, kind, r.x + 8, r.y);
  PS.Sim.Cmd.drop(S, kind, r.x + 8, r.y + r.h / 2);
  k.g.run(12);
  assert.ok(kind.ext.besuch && kind.ext.besuch.bleibt && kind.ext.besuch.ort === ORT, 'schlaf hier');
  k.g.run(20);
  const o = ding(k, kind);
  assert.ok(o && o.type === SACK && o.state.gast === kind.id, 'im Schlafsack vor dem Bett: ' + (o && o.type));
  assert.strictEqual(typVon(k, oma), 'grosseltern:bett', 'Oma wieder im Bett');
  assert.strictEqual(typVon(k, opa), 'grosseltern:bett', 'Opa wieder im Bett');
  assert.deepStrictEqual(j(PS.Packs.errors()), []);
});

test('Oma fährt nicht zu Besuch weg, solange ein geschicktes Enkelkind bei ihr ist (grosseltern:besuchen)', () => {
  const k = spiel(11);
  const { PS, S, oma, kind } = k;
  uhr(k, 10);
  PS.Packs.api('grosseltern').daten(S).besuchTag = -1;
  for (const c of [oma, kind]) { PS.Sim.cancel(S, c); c.loc = ORT; c.level = 0; c.x = 150; c.mode = 'idle'; }
  const plan = () => PS.R.actions['grosseltern:besuchen'].plan(S, oma, {});
  assert.ok(plan(), 'ohne Gast: Besuch möglich');
  kind.ext.besuch = { geschickt: ORT };
  assert.strictEqual(plan(), null, 'Enkelkind wartet auf den Abend: Oma bleibt da');
  kind.ext.besuch = { bleibt: true, ort: ORT, morgen: true, bis: 1e9 };
  assert.strictEqual(plan(), null, 'Enkelkind hat übernachtet: Oma bringt es heim, statt allein zu fahren');
});

test('Ohne Große im Omahaus bleibt kein Kind über Nacht (es winkt nur); ein Kind lässt keine Kleinen allein', () => {
  const k = spiel(4);
  const { PS, S, oma, opa, kind, mama, papa, api } = k;
  uhr(k, 19);
  for (const g of [oma, opa]) { g.loc = 'zuhause'; g.level = 0; g.x = 100; g.mode = 'idle'; g.y = PS.Loc.get('zuhause').floorY(0); }
  kind.loc = ORT; kind.level = 0; kind.x = 150; kind.mode = 'idle'; kind.y = PS.Loc.get(ORT).floorY(0);
  assert.strictEqual(api.kannUebernachten(S, kind, ORT), false, 'keine Große daheim im Omahaus');
  oma.loc = ORT;
  assert.strictEqual(api.kannUebernachten(S, kind, ORT), true, 'Oma ist da');
  assert.strictEqual(api.kannUebernachten(S, kind, 'zuhause'), false, 'zu Hause übernachtet man nicht');
  // Mama und Papa wären beide bei Oma: das Kind bliebe allein zu Hause
  kind.loc = 'zuhause';
  mama.loc = ORT;
  assert.strictEqual(api.kannUebernachten(S, mama, ORT), true, 'Papa ist noch zu Hause');
  papa.loc = ORT;
  assert.ok(api.uebernachten(S, papa, ORT));
  assert.strictEqual(api.kannUebernachten(S, mama, ORT), false, 'sonst wäre das Kind allein');
});

test('Morgens: Oma geht nicht, solange das Kind sonst allein zu Hause wäre (u14), danach winkend heim', () => {
  const k = spiel(10);
  const { PS, S, oma, mama, papa, def } = k;
  uhr(k, 21);
  oma.loc = 'zuhause'; oma.level = 0; oma.x = 150; oma.mode = 'idle'; oma.y = PS.Loc.get('zuhause').floorY(0);
  assert.ok(k.api.uebernachten(S, oma));
  PS.emit('dayStart', { S, day: S.day + 1, weekday: 1, workday: true });
  uhr(k, 13);
  for (const c of [mama, papa]) { PS.Sim.cancel(S, c); c.loc = ORT; c.x = 100; c.level = 0; c.mode = 'idle'; }
  oma.mode = 'idle'; oma.cmdT = 99;
  def.tickSlow(S);
  assert.ok(oma.ext.besuch.bleibt && oma.mode !== 'travel', 'bleibt still beim Kind');
  mama.loc = 'zuhause';
  def.tickSlow(S);
  assert.ok(!oma.ext.besuch.bleibt, 'Mama ist da: Oma verabschiedet sich');
  assert.strictEqual(oma.mode, 'travel');
});

test('Spielstand mitten in der Übernachtung: laden, weiterschlafen, morgens frühstücken', () => {
  const k = spiel(5);
  const { PS, S, oma } = k;
  uhr(k, 18);
  assert.ok(PS.Sim.Cmd.travel(S, oma, 'zuhause', { fromUser: true }));
  bis(k, 0, 23);
  assert.ok(oma.ext.besuch.bleibt);
  assert.strictEqual(typVon(k, oma), SACK);
  k.g.roundtrip();
  const w = figuren(k.g.reload());
  const oma2 = w.oma;
  assert.ok(oma2.ext.besuch.bleibt && oma2.ext.besuch.ort === 'zuhause' && oma2.home === ORT);
  const sack = w.S.objects.find((o) => o.type === SACK && o.state.gast === oma2.id);
  assert.ok(sack && sack.state.leih === 1, 'Schlafsack mit Besitzerin gespeichert');
  let reisen = 0;
  w.PS.on('travelStart', (e) => { if (e.e === oma2) reisen++; });
  assert.strictEqual(w.PS.filter('actionScore', 60, { S: w.S, c: oma2, action: 'kern:heimweg', target: ORT }), 0, 'kein Heimweg');
  w.g.run(3);                                          // nach dem Laden stehen alle kurz (Kern), dann wieder hinein
  bis(w, 0, 5, () => {
    if (!nachtsMitten(w)) return;
    const o = ding(w, oma2);
    assert.ok(o && o.type === SACK && o.state.gast === oma2.id, 'schläft weiter im Schlafsack');
  });
  assert.strictEqual(reisen, 0);
  bis(w, 1, 9);
  assert.strictEqual(w.PS.Life.locOf(oma2), 'zuhause');
  assert.ok(oma2.ext.besuch.morgen && oma2.ext.besuch.essen, 'Frühstück nach dem Laden');
  w.g.check();
});

test('Alter Spielstand: Übernachtungsgast mit setHome wird still wieder Gast', () => {
  const k = spiel(6);
  const { PS, S, oma } = k;
  oma.loc = 'zuhause';
  oma.ext.besuch = { gast: true, war: true, heim: ORT, bleibt: true, nacht: 0 };
  oma.home = 'zuhause';                                // so speicherte die alte Fassung über Nacht
  const w = figuren(k.g.reload());
  assert.strictEqual(w.oma.home, ORT);
  assert.strictEqual(w.oma.ext.besuch.ort, 'zuhause');
  assert.ok(w.PS.Packs.api('grosseltern').istGrosselter(w.S, w.oma));
});

test('Schlafsack: nachts kein Aufstehen wegen Energie, gehört nur seinem Gast; Koffer = noch eine Nacht (höchstens 3)', () => {
  const k = spiel(7);
  const { PS, S, oma, api, def } = k;
  uhr(k, 21);
  oma.loc = 'zuhause'; oma.level = 1; oma.x = 150; oma.mode = 'idle'; oma.y = PS.Loc.get('zuhause').floorY(1);
  assert.ok(api.uebernachten(S, oma));
  k.g.run(30);
  const sack = S.objects.find((o) => o.type === SACK && o.state.gast === oma.id);
  assert.ok(sack, 'Schlafsack ausgerollt');
  const done = PS.R.types[SACK].use.done;
  oma.needs.energy = 100;
  assert.strictEqual(done(S, oma, sack, 0.1), false, 'nachts durchschlafen');
  assert.strictEqual(done(S, oma, sack, 1), false, 'abends hingelegt: bis morgen');
  assert.strictEqual(PS.filter('objectAvailable', true, { S, c: k.papa, o: sack }), false, 'Papa nimmt Omas Schlafsack nicht');
  assert.strictEqual(PS.filter('objectAvailable', true, { S, c: oma, o: sack }), true);
  // Morgen: Koffer antippen = noch eine Nacht
  PS.emit('dayStart', { S, day: S.day + 1, weekday: 1, workday: true });
  uhr(k, 8);
  assert.ok(oma.ext.besuch.morgen);
  assert.strictEqual(done(S, oma, sack, 1), true, 'morgens aufstehen');
  for (let n = 2; n <= 4; n++) {
    const koffer = S.objects.find((o) => o.type === 'besuch:koffer' && o.state.gast === oma.id && !o.state.weg);
    assert.ok(koffer, 'Koffer ' + n);
    PS.Sim.Cmd.tapObj(S, koffer);
    if (n <= 3) {
      assert.ok(!oma.ext.besuch.morgen && oma.ext.besuch.naechte === n, 'noch eine Nacht: ' + n);
      oma.ext.besuch.nacht = S.day;
      PS.emit('dayStart', { S, day: S.day + 1, weekday: 1, workday: true });
    } else assert.ok(oma.ext.besuch.morgen, 'nach drei Nächten nicht mehr');
  }
  assert.strictEqual(oma.home, ORT, 'Oma zieht nicht ein');
  def.tickSlow(S);
});

test('Elternschalter „Übernachten“ aus: geschickte Oma geht nachts heim, Rad-Eintrag fehlt, Bett-Geste ist nur ein Nickerchen', () => {
  const k = spiel(8);
  const { PS, S, oma, api } = k;
  assert.strictEqual(PS.Settings.get(ID, 'uebernachten'), true, 'Standard an');
  assert.ok(PS.R.ui.settings[ID].uebernachten.label.includes('Übernachten'));
  PS.Settings.set(ID, 'uebernachten', false);
  uhr(k, 18);
  assert.ok(PS.Sim.Cmd.travel(S, oma, 'zuhause', { fromUser: true }));
  bis(k, 0, 19);
  assert.ok(!oma.ext.besuch.bleibt);
  assert.strictEqual(api.kannUebernachten(S, oma), false);
  assert.strictEqual(PS.R.actions[ID + ':uebernachten'].ring.when(S, k.mama, oma), false, 'kein Rad-Eintrag');
  const sofa = S.objects.find((o) => o.type === 'sofa');
  PS.emit('objectUseStart', { S, c: oma, o: sofa, slot: 0, fromUser: true });
  assert.ok(!oma.ext.besuch.bleibt, 'nur ein Nickerchen');
  assert.strictEqual(PS.filter('actionScore', 60, { S, c: oma, action: 'kern:heimweg', target: ORT }), 60);
  bis(k, 0, 23);
  assert.ok(PS.Life.locOf(oma) === ORT || oma.mode === 'travel', 'nachts heim wie bisher');
});

test('Kissen-Symbol über dem Kopf, solange der Gast wach ist und bleibt; ohne Zufall', () => {
  const k = spiel(9);
  const { PS, S, oma, api } = k;
  uhr(k, 18);
  oma.loc = 'zuhause'; oma.level = 0; oma.x = 150; oma.mode = 'idle'; oma.y = PS.Loc.get('zuhause').floorY(0);
  const hook = PS.R.render.find((h) => h.id === ID + ':bleibt');
  assert.ok(hook && hook.loc === null && hook.z === PS.Z.BUBBLES);
  const cc = PS.Debug.countingContext();
  const messen = () => {
    cc.reset();
    const r0 = PS.U.rngCalls();
    PS.Art.begin(cc, H.VIEW);
    hook.draw(PS.Art, S, Object.assign({ loc: 'zuhause' }, H.VIEW));
    return { n: cc.counts.fillRect + cc.counts.drawImage, rng: PS.U.rngCalls() - r0, nan: cc.counts.nan };
  };
  assert.strictEqual(messen().n, 0, 'ohne Übernachtung nichts');
  // Klingel-Gast um 18 Uhr: gähnt einmal mit Schlafsack-Blase („ich könnte hier schlafen“)
  const gast = api.klingeln(S, { spec: { stage: 'erwachsen', look: {} } });
  gast.bubble = null;
  k.def.tickSlow(S);
  assert.strictEqual(gast.bubble && gast.bubble.icon, 'besuch:schlafsack', 'Hinweis-Blase');
  assert.strictEqual(gast.ext.besuch.hinweis, S.day);
  gast.bubble = null;
  k.def.tickSlow(S);
  assert.strictEqual(gast.bubble, null, 'nur einmal am Abend');
  assert.ok(api.uebernachten(S, oma));
  assert.strictEqual(oma.bubble && oma.bubble.icon, 'besuch:schlafsack', 'gähnt mit Schlafsack-Blase');
  const r = messen();
  assert.ok(r.n > 0 && r.rng === 0 && r.nan === 0, JSON.stringify(r));
  oma.loc = ORT;
  assert.strictEqual(messen().n, 0, 'in einem anderen Ort nicht');
});

test('Mit allen Packs (volles Haus): Gast-Schlafsack rollt trotzdem aus (uebernachten-4)', () => {
  const g = H.game({ seed: 2 });
  const { PS, S } = g;
  PS.Settings.set(ID, 'besuch', 'aus');
  S.clock = PS.Cal.at(S, 21, 0); PS.Time.sync(S);
  const api = PS.Packs.api(ID);
  const gast = api.klingeln(S, { spec: { stage: 'erwachsen', look: {} } });
  assert.ok(gast);
  g.run(4);
  gast.level = 1; gast.x = 150; gast.mode = 'idle'; gast.y = PS.Loc.get('zuhause').floorY(1);
  assert.ok(PS.R.actions[ID + ':uebernachten'].run(S, PS.Sim.findChar(S, 'mama'), { target: gast.id, fromUser: true }));
  const sack = S.objects.find((o) => o.type === SACK && o.state.gast === gast.id);
  assert.ok(sack, 'Schlafsack ausgerollt');
  g.run(30);
  const o = gast.mode === 'use' && gast.use ? PS.Sim.findObj(S, gast.use.objId) : null;
  assert.ok(o && (o === sack || PS.Packs.api(ID).istBett(o)), 'liegt: ' + (o && o.type) + ' ' + gast.mode);
  assert.notStrictEqual(o.type, 'bed_double');
  assert.notStrictEqual(o.type, 'bed_kid');
});
