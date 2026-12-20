// Aufsicht, Heimweg, Abholen, Notschlafplatz, Nachtruhe, Türen frei (Welle B5). Kernregeln in 10-orte.js
// (excursionOk, PS.Loc.kleineAllein, PS.Loc.nachts) und 21-autonomie.js (kern:heimweg, kern:abholen, kern:notschlaf,
// Nachtfilter, Tiere heim), dazu freeX in 20-sim.js. Lücken familie-5/6/7, alltag-3/5/8/11, dinge-7.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const TESTORT = 'test/fixtures/testort.js';
// clock: 0 = 7 Uhr, 0,70 = 19 Uhr, 0,75 = 20 Uhr, 0,95 = 6 Uhr
const UHR = { neun: 0.12, abend1845: 0.6854, abend1910: 0.7097, nacht: 0.8 };

function world(seed) {
  const g = H.game({ extra: [TESTORT], seed: seed || 5 });
  g.PS.Testort.place(g.S);
  g.char = (id) => g.PS.Sim.findChar(g.S, id);
  return g;
}
function put(g, c, loc, level, x) {
  const L = g.PS.Loc.get(loc);
  Object.assign(c, { loc, level, x, y: L.floorY(level), mode: 'idle', route: [], goal: null, use: null, cmdT: 0 });
}
const allNeeds = (c, v) => { for (const n of Object.keys(c.needs)) c.needs[n] = v; };
const plain = (x) => JSON.parse(JSON.stringify(x));
const plan = (g, c, id) => g.PS.R.actions[id].plan(g.S, c, g.PS.Sim.Autonomy.context(g.S, c));
// Figur in die Gruppe zuhause zählen lassen? (sichtbar oder auf dem Weg dorthin)
const daheim = (g, c) => g.PS.Loc.groupOf(c.mode === 'travel' && c.travel ? c.travel.to : g.PS.Loc.locId(c)) === 'zuhause';

test('alltag-3: Kleine reisen von selbst nur mit einer Großen; Befehle des Kindes gehen immer', () => {
  const g = world();
  const { PS, S } = g;
  const mama = g.char('mama'), kind = g.char('kind');
  assert.ok(!PS.Loc.excursionOk(S, [kind], 'testort'), 'Kind allein: nein');
  assert.ok(!PS.Sim.Cmd.travel(S, kind, 'testort'), 'autonome Reise wird abgelehnt');
  assert.strictEqual(kind.mode !== 'travel', true);
  assert.ok(PS.Loc.excursionOk(S, [kind, mama], 'testort'), 'mit Mama: ja');
  assert.ok(PS.Loc.excursionOk(S, [kind], 'testort', { fromUser: true }), 'Befehl des Kindes: ja');
  // tagsüber darf es zu einer Großen seines Zuhauses, die schon dort ist (zu Papa auf den Hügel), nachts nicht
  put(g, kind, 'testort', 0, 100);
  assert.ok(PS.Loc.excursionOk(S, [kind], 'zuhause'), 'heim zu Mama und Papa, tagsüber');
  S.clock = UHR.nacht;
  assert.ok(!PS.Loc.excursionOk(S, [kind], 'zuhause'), 'nachts wartet es (kern:abholen holt es)');
  S.clock = UHR.neun;
  put(g, mama, 'testort', 0, 120);
  put(g, kind, 'zuhause', 0, 100);
  assert.ok(PS.Loc.excursionOk(S, [kind], 'testort'), 'zu Mama an den Testort');
  const gast = PS.Life.spawn(S, { stage: 'erwachsen', home: null }, { loc: 'testort', level: 0, x: 200 });
  put(g, mama, 'zuhause', 0, 120);
  assert.ok(gast && !PS.Loc.excursionOk(S, [kind], 'testort'), 'ein Gast dort zählt nicht');
});

test('Nachtregel: nachts keine Ausflüge, heim geht immer; Alltagswege (opts.alltag) gehen auch nachts', () => {
  const g = world();
  const { PS, S } = g;
  const mama = g.char('mama'), papa = g.char('papa'), kind = g.char('kind');
  S.clock = UHR.nacht;
  assert.ok(PS.Loc.nachts(S));
  assert.ok(!PS.Loc.excursionOk(S, [mama, papa, kind], 'testort'), 'nachts kein Ausflug');
  assert.ok(PS.Loc.excursionOk(S, [mama, papa, kind], 'testort', { alltag: true }), 'Alltagsweg geht');
  put(g, mama, 'testort', 0, 60);
  assert.ok(PS.Loc.excursionOk(S, [mama], 'zuhause'), 'heim geht immer');
  S.clock = UHR.neun;
  assert.ok(!PS.Loc.nachts(S));
});

test('alltag-2 (Kern): Alltagswege ohne Schalter und Takt, ohne _kernAusflug; Aufsicht gilt trotzdem', () => {
  const g = world();
  const { PS, S } = g;
  const mama = g.char('mama'), papa = g.char('papa'), kind = g.char('kind');
  PS.Settings.set('kern', 'ausfluege', false);
  assert.ok(!PS.Loc.excursionOk(S, [mama, kind], 'testort'));
  assert.ok(PS.Sim.travelGroup(S, ['mama', 'kind'], 'testort', { alltag: true }), 'Kita-Weg trotz Schalter aus');
  assert.ok(!kind._kernAusflug && !mama._kernAusflug, 'kein Ausflugs-Takt');
  PS.Settings.set('kern', 'ausfluege', true);
  assert.ok(PS.Loc.excursionOk(S, [papa], 'testort', { alltag: true }), 'Takt sperrt Alltagswege nicht');
  // Aufsicht: Papa bliebe nicht weg, wenn daheim ein Kleines allein wäre
  const klein = PS.Life.spawn(S, { stage: 'kleinkind' }, { loc: 'zuhause', level: 0, x: 200 });
  assert.ok(klein);
  assert.ok(!PS.Loc.excursionOk(S, [papa], 'testort', { alltag: true }), 'Kleinkind bliebe allein');
});

test('familie-6: Gäste (home null) zählen zu Hause nicht als Aufsicht und gehen nicht als letzte Große', () => {
  const g = world();
  const { PS, S } = g;
  const mama = g.char('mama'), papa = g.char('papa'), kind = g.char('kind');
  const gast = PS.Life.spawn(S, { stage: 'erwachsen', home: null }, { loc: 'zuhause', level: 0, x: 250 });
  assert.ok(gast && gast.home === null);
  assert.ok(!PS.Loc.excursionOk(S, [mama, papa], 'testort'), 'der Gast passt nicht auf');
  assert.ok(PS.Loc.kleineAllein(S, 'zuhause', { ohne: [mama, papa] }));
  assert.ok(!PS.Loc.kleineAllein(S, 'zuhause', { ohne: [mama, papa], gaeste: true }));
  // das Kind schickt die Eltern weg (Befehl): der Gast bleibt da, solange er die letzte Große ist
  assert.ok(PS.Sim.travelGroup(S, ['mama', 'papa'], 'testort', { fromUser: true }));
  S.clock = UHR.abend1910;
  allNeeds(gast, 90);
  assert.strictEqual(plan(g, gast, 'kern:heimweg'), null, 'Gast bleibt beim Kind');
  // mit Mama daheim darf er gehen
  put(g, mama, 'zuhause', 0, 120);
  delete mama.travel;
  const p = plan(g, gast, 'kern:heimweg');
  assert.ok(p && p.target === null && p.score === 90, 'Gast geht vor 20 Uhr');
  assert.ok(kind);
});

test('familie-5: Hat das Kind alle Großen weggeschickt, kommen sie heim und ziehen nicht weiter', () => {
  const g = world();
  const { PS, S } = g;
  const mama = g.char('mama'), papa = g.char('papa');
  assert.ok(PS.Sim.travelGroup(S, ['mama', 'papa'], 'testort', { fromUser: true }));
  for (let i = 0; i < 400 && (mama.mode === 'travel' || papa.mode === 'travel'); i++) g.run(0.1);
  assert.strictEqual(mama.loc, 'testort');
  assert.ok(PS.Loc.kleineAllein(S, 'zuhause'), 'Kind allein daheim');
  allNeeds(mama, 90);
  allNeeds(papa, 90);
  const p = plan(g, mama, 'kern:heimweg');
  assert.ok(p && p.target === 'zuhause' && p.score >= 60, 'Mama will heim');
  assert.ok(PS.Loc.excursionOk(S, [papa], 'zuhause'));
  // simuliert: spätestens nach kurzer Zeit ist eine Große wieder daheim
  let allein = 0;
  for (let i = 0; i < 1200 && PS.Loc.kleineAllein(S, 'zuhause'); i++) { g.run(0.1); allein += 0.1; }
  assert.ok(!PS.Loc.kleineAllein(S, 'zuhause'), 'eine Große ist wieder daheim (nach ' + allein.toFixed(1) + ' s)');
  assert.ok(allein < 90, 'nach ' + allein.toFixed(1) + ' s');
  g.check();
});

test('familie-5/excursionOk: Große ziehen nicht weiter, solange daheim Kleine allein sind', () => {
  // zweite Ortsgruppe 'probe:weit' neben dem Testort
  const PS = H.load({ activate: false, extra: [TESTORT] });
  PS.Packs.register({ id: 'probe', version: 1, coreApi: 1, locations: [{ id: 'probe:weit', width: 300, levels: [{ floorY: 190, walk: [6, 294] }] }] });
  PS.Packs.activate({ strict: true });
  PS.U.seed(3);
  const S = PS.Sim.newState();
  PS.Testort.place(S);
  const g = { PS, S };
  const mama = PS.Sim.findChar(S, 'mama'), papa = PS.Sim.findChar(S, 'papa');
  put(g, mama, 'testort', 0, 60);
  put(g, papa, 'testort', 0, 80);
  assert.ok(PS.Loc.kleineAllein(S, 'zuhause'), 'das Kind ist allein daheim');
  assert.ok(!PS.Loc.excursionOk(S, [mama], 'probe:weit'), 'nicht weiter weg');
  assert.ok(!PS.Loc.excursionOk(S, [mama, papa], 'probe:weit'));
  assert.ok(PS.Loc.excursionOk(S, [mama], 'zuhause'), 'heim geht immer');
  assert.ok(PS.Loc.excursionOk(S, [mama], 'testort:turm'), 'in derselben Ortsgruppe bleiben geht');
  put(g, papa, 'zuhause', 0, 80);
  assert.ok(PS.Loc.excursionOk(S, [mama], 'probe:weit'), 'Papa ist daheim: Mama darf weiter');
});

test('kern:abholen: allein weggeschicktes Kind wird geholt; Kleine von daheim kommen mit, keiner bleibt allein', () => {
  const g = world();
  const { PS, S } = g;
  const kind = g.char('kind'), mama = g.char('mama'), papa = g.char('papa');
  assert.ok(PS.Sim.Cmd.travel(S, kind, 'testort', { fromUser: true }), 'das Kind schickt das Kind allein los');
  for (let i = 0; i < 400 && kind.mode === 'travel'; i++) g.run(0.1);
  assert.strictEqual(kind.loc, 'testort');
  allNeeds(mama, 90);
  const p = plan(g, mama, 'kern:abholen');
  assert.ok(p && p.target === 'kind' && p.score === 65, 'Mama holt das Kind ab');
  assert.deepStrictEqual(plain(p.ids), ['mama'], 'Papa bleibt daheim, also geht Mama allein');
  // ist Papa weg, nimmt Mama ein Kleinkind von daheim mit
  put(g, papa, 'testort', 0, 300);
  const klein = PS.Life.spawn(S, { stage: 'kleinkind' }, { loc: 'zuhause', level: 0, x: 200 });
  assert.strictEqual(plan(g, mama, 'kern:abholen'), null, 'Papa ist beim Kind: kein Abholen');
  put(g, papa, 'zuhause', 0, 300);
  assert.ok(PS.Life.leave(S, papa, 'arbeit', {}), 'Papa geht (zählt schon nicht mehr als Aufsicht)');
  const p2 = plan(g, mama, 'kern:abholen');
  assert.ok(p2 && p2.ids.includes(klein.id), 'das Kleinkind kommt mit');
  assert.ok(PS.R.actions['kern:abholen'].run(S, mama, p2, PS.Sim.Autonomy.context(S, mama)));
  for (let i = 0; i < 600 && (mama.mode === 'travel' || klein.mode === 'travel'); i++) {
    g.run(0.1);
    const da = S.chars.filter((c) => daheim(g, c));
    assert.ok(!(da.length && da.every((c) => c.stage === 'kind' || c.stage === 'kleinkind')), 'niemand klein allein daheim');
  }
  assert.strictEqual(mama.loc, 'testort');
  assert.strictEqual(klein.loc, 'testort');
  g.check();
});

test('kern:abholen: abends auch, wenn dort eine fremde Große ist; Filter bleibtUeberNacht hält das Kind dort', () => {
  const g = world();
  const { PS, S } = g;
  const kind = g.char('kind'), mama = g.char('mama');
  put(g, kind, 'testort', 0, 100);
  const oma = PS.Life.spawn(S, { stage: 'senior', home: 'testort' }, { loc: 'testort', level: 0, x: 140 });
  assert.ok(oma);
  allNeeds(mama, 90);
  assert.strictEqual(plan(g, mama, 'kern:abholen'), null, 'tagsüber bei Oma: bleibt');
  S.clock = UHR.abend1845;
  const p = plan(g, mama, 'kern:abholen');
  assert.ok(p && p.target === 'kind', 'abends holt Mama das Kind');
  PS.Events.addFilter('bleibtUeberNacht', (v, e) => v || e.c === kind);     // wie def.filters eines Packs
  assert.strictEqual(plan(g, mama, 'kern:abholen'), null, 'Übernachtung bei Oma');
  assert.strictEqual(plan(g, kind, 'kern:heimweg'), null, 'kein Heimweg');
});

test('alltag-8: Gäste und Besucher gehen ab 18:30 heim (ab 19 Uhr dringend), Gastkinder mit der großen Gastfigur', () => {
  const g = world();
  const { PS, S } = g;
  const gast = PS.Life.spawn(S, { stage: 'erwachsen', home: null }, { loc: 'zuhause', level: 0, x: 250 });
  const gk = PS.Life.spawn(S, { stage: 'kind', home: null }, { loc: 'zuhause', level: 0, x: 260 });
  allNeeds(gast, 90);
  allNeeds(gk, 90);
  S.clock = UHR.neun;
  assert.strictEqual(plan(g, gast, 'kern:heimweg'), null, 'tagsüber bleibt der Besuch');
  S.clock = UHR.abend1845;
  assert.strictEqual(plan(g, gast, 'kern:heimweg').score, 60);
  S.clock = UHR.abend1910;
  const p = plan(g, gk, 'kern:heimweg');
  assert.strictEqual(p.score, 90);
  assert.ok(PS.R.actions['kern:heimweg'].run(S, gk, p, PS.Sim.Autonomy.context(S, gk)));
  assert.ok(gk._leave && gast._leave, 'Gastkind und große Gastfigur gehen zusammen');
  g.run(15);
  assert.ok(!S.chars.includes(gk) && !S.chars.includes(gast), 'beide sind gegangen');
  // ein Besucher mit eigenem Zuhause (Oma) geht abends heim, außer bleibtUeberNacht
  const oma = PS.Life.spawn(S, { stage: 'senior', home: 'testort' }, { loc: 'zuhause', level: 0, x: 230 });
  allNeeds(oma, 90);
  assert.ok(plan(g, oma, 'kern:heimweg'));
  PS.Events.addFilter('bleibtUeberNacht', (v, e) => v || e.c === oma);
  assert.strictEqual(plan(g, oma, 'kern:heimweg'), null, 'Oma übernachtet');
});

test('alltag-8 (Lauf): Gäste sind um 20 Uhr gegangen, auch wenn andere Pläne locken', () => {
  for (const seed of [1, 2]) {
    const g = world(seed);
    const { PS, S } = g;
    const gaeste = [];
    for (let i = 0; i < 2; i++) gaeste.push(PS.Life.spawn(S, { stage: i ? 'kind' : 'erwachsen', home: null }, { loc: 'zuhause', level: 0, x: 240 + i * 10 }));
    S.clock = 0.66;                                            // 18:19
    for (let i = 0; i < 600 && S.clock < 0.75; i++) g.run(0.1);
    assert.ok(gaeste.every((x) => !S.chars.includes(x) || x._leave), 'Seed ' + seed + ': Gäste vor 20 Uhr weg');
    g.check();
  }
});

test('familie-7: Tiere gehen mit heim; allein fern von daheim tapsen sie nachts heim', () => {
  const g = world();
  const { PS, S } = g;
  const katze = PS.Pets.list(S)[0];
  assert.ok(katze && katze.home === 'zuhause');
  // allein weggeschickt (Befehl des Kindes), dann Nacht
  assert.ok(PS.Sim.Cmd.travel(S, katze, 'testort', { fromUser: true }));
  for (let i = 0; i < 400 && katze.mode === 'travel'; i++) g.run(0.1);
  assert.strictEqual(katze.loc, 'testort');
  PS.emit('nightStart', { S, day: 0 });
  assert.strictEqual(katze.mode, 'travel', 'Katze macht sich auf den Heimweg');
  for (let i = 0; i < 400 && katze.mode === 'travel'; i++) g.run(0.1);
  assert.strictEqual(PS.Loc.groupOf(PS.Loc.locId(katze)), 'zuhause');
  // mit der Familie am Ort: heimGruppe nimmt sie mit
  const mama = g.char('mama'), kind = g.char('kind');
  put(g, mama, 'testort', 0, 60);
  put(g, kind, 'testort', 0, 70);
  put(g, katze, 'testort', 0, 80);
  katze.mode = 'sit';
  S.clock = UHR.nacht;
  const p = plan(g, mama, 'kern:heimweg');
  assert.ok(p.ids.includes('kind') && p.ids.includes(katze.id), 'Kind und Katze kommen mit');
  PS.emit('nightStart', { S, day: 0 });
  assert.notStrictEqual(katze.mode, 'travel', 'mit der Familie am Ort bleibt sie bei ihr');
});

test('alltag-5: Ab der vierten Person schläft, wer kein Bett hat, auf dem Sofa (Notschlafplatz)', () => {
  const g = H.game({ seed: 4 });
  const { PS, S } = g;
  const oma = PS.Life.spawn(S, { stage: 'senior' }, { loc: 'zuhause', level: 0, x: 200 });
  assert.ok(oma);
  assert.strictEqual(PS.Sim.Autonomy.bettenFehlen(S), 1, '4 Bewohner, 3 Schlafplätze');
  S.clock = 0.76;                                            // 20:30
  for (const c of S.chars) allNeeds(c, 60);
  const wach = {};
  let lauf = 0;
  for (let i = 0; i < 900; i++) {                            // 90 s ≈ bis 5:30
    g.run(0.1);
    lauf++;
    if (PS.Cal.time(S).h >= 22 || PS.Cal.time(S).h < 5) {
      for (const c of S.chars) if (!PS.Sim.isSleeping(c)) wach[c.id] = (wach[c.id] || 0) + 1;
    }
  }
  const proben = Math.max(...Object.values(wach).concat([0]));
  assert.ok(proben < 150, 'niemand bleibt lange wach: ' + JSON.stringify(wach));
  assert.ok(S.chars.every((c) => c.needs.energy > 60), 'alle haben geschlafen: ' + S.chars.map((c) => c.id + ' ' + Math.round(c.needs.energy)).join(', '));
  const sofa = S.objects.find((o) => o.type === 'sofa');
  assert.ok(sofa);
  g.check();
});

test('alltag-5: kern:notschlaf nur nachts ohne freies Bett; Antippen weckt; morgens wach', () => {
  const g = H.game({ seed: 2 });
  const { PS, S } = g;
  const kind = PS.Sim.findChar(S, 'kind');
  S.clock = 0.8;
  allNeeds(kind, 50);
  assert.strictEqual(plan(g, kind, 'kern:notschlaf'), null, 'Kinderbett frei: kein Notschlafplatz');
  const bett = S.objects.find((o) => o.type === 'bed_kid');
  bett.occ = ['x'];
  const p = plan(g, kind, 'kern:notschlaf');
  bett.occ = [null];
  assert.ok(p && p.target && p.target.obj, 'Sofa als Notschlafplatz');
  assert.ok(PS.R.actions['kern:notschlaf'].run(S, kind, p, PS.Sim.Autonomy.context(S, kind)));
  for (let i = 0; i < 300 && kind.mode !== 'busy'; i++) g.run(0.1);
  assert.strictEqual(kind.mode, 'busy');
  assert.ok(PS.Sim.isSleeping(kind), 'liegt in Schlafpose');
  const e0 = kind.needs.energy;
  g.run(3);
  assert.ok(kind.needs.energy > e0, 'Energie steigt');
  PS.Sim.Cmd.select(S, kind);
  assert.strictEqual(kind.mode, 'idle', 'Antippen weckt');
  assert.ok(!kind.busy, 'kein busy bleibt hängen');
  assert.strictEqual(kind.y, PS.Loc.of(kind).floorY(kind.level), 'steht wieder auf dem Boden');
  S.clock = 0.3;
  assert.strictEqual(plan(g, kind, 'kern:notschlaf'), null, 'tagsüber nie');
  g.check();
});

test('alltag-11: Nachts (21–6 Uhr) nur Ruhiges im Band wunsch: nicht draußen, keine lauten Geräte', () => {
  const g = H.game({ seed: 6 });
  const { PS, S } = g;
  const papa = PS.Sim.findChar(S, 'papa');
  allNeeds(papa, 80);
  papa.needs.energy = 99;                                     // nicht müde
  papa.needs.fun = 40;
  const laut = (list) => list.filter((p) => {
    const o = typeof p.target === 'string' ? PS.Sim.findObj(S, p.target) : null;
    const t = o && PS.R.types[o.type];
    if (!t) return false;
    const L = PS.Loc.of(o);
    return (t.use && t.use.turnOn) || (t.tags || []).some((x) => ['radio', 'fernseher', 'schaukel', 'garten'].includes(x)) ||
      L.isOutdoor(o.x + t.w / 2, L.floorY(o.level) - 4);
  }).filter((p) => p.band === 'wunsch');
  S.clock = 0.3;
  assert.ok(laut(g.rank(papa)).length > 0, 'tagsüber locken Radio, Fernseher, Garten');
  S.clock = 0.85;                                             // 1 Uhr
  assert.strictEqual(PS.Cal.phase(S), 'nacht');
  assert.deepStrictEqual(plain(laut(g.rank(papa)).map((p) => p.target)), [], 'nachts nicht');
  // Bedürfnisse (routine) gehen auch nachts
  papa.needs.hunger = 30;
  assert.ok(g.rank(papa).some((p) => p.band !== 'wunsch'));
});

test('dinge-7: Möbel landen nie auf der Haustür (Hotspot bleibt antippbar)', () => {
  const g = H.game({ seed: 1 });
  const { PS, S } = g;
  const L = PS.Loc.get('zuhause');
  const tuer = L.hotspots.find((h) => h.id === 'haustuer');
  const mitte = (tuer.x0 + tuer.x1) / 2;
  for (const type of ['wardrobe', 'bookshelf', 'sofa']) {
    const o = S.objects.find((x) => x.type === type);
    assert.ok(o, type);
    PS.Sim.Cmd.pickObj(S, o);
    PS.Sim.Cmd.holdObj(S, o, mitte, 172);
    PS.Sim.Cmd.dropObj(S, o, mitte, 172, { plain: true });
    const w = PS.R.types[o.type].w;
    assert.ok(o.level !== tuer.level || o.x >= tuer.x1 || o.x + w <= tuer.x0,
      type + ' bei ' + o.x + '..' + (o.x + w) + ' verdeckt die Tür ' + tuer.x0 + '..' + tuer.x1);
  }
  g.check();
});
