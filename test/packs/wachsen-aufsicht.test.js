// Tests für die Aufsicht im Pack wachsen (30-wachsen/30-aufsicht.js und Pflege in 00-pack.js): Babys und Kleinkinder
// bleiben nie allein und nie ewig auf dem Arm, schlafen nachts in der Wiege, Kleinkinder bekommen Kuscheln,
// Neugeborene kein graues Haar. Lücken familie-1, familie-2, alltag-1, alltag-4, alltag-7, wuerfel-10.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');
const ID = 'wachsen';
const KUS = ID + ':kuscheln';
const GROSS = ['teen', 'erwachsen', 'senior'];

const spiel = (opts) => H.game(Object.assign({ packs: [ID, 'spielplatz', 'kleinkind'], seed: 1 }, opts || {}));
const ort = (g, c) => g.PS.Life.locOf(c);
const figur = (g, id) => g.PS.Sim.findChar(g.S, id);
function klein(g, stage, at) {
  return g.PS.Life.spawn(g.S, { stage: stage || 'baby', look: { hair: '#3b2a2a' }, home: 'zuhause' }, Object.assign({ loc: 'zuhause', level: 0, x: 260 }, at || {}));
}
// Kind-Geste: Figur aufheben und über einer anderen loslassen (Baby auf den Arm)
function aufArm(g, b, c) {
  g.PS.Sim.Cmd.pickUp(g.S, b);
  g.PS.Sim.Cmd.hold(g.S, b, c.x, c.y - 14);
  g.PS.Sim.Cmd.drop(g.S, b, c.x, c.y - 14);
}
// so lange laufen lassen, bis f() stimmt (höchstens sek Spielsekunden); liefert die gebrauchte Zeit oder -1
function bis(g, sek, f) {
  for (let t = 0; t < sek; t += 0.5) { if (f()) return t; g.run(0.5); }
  return f() ? sek : -1;
}
const getragenVon = (b) => (b.mode === 'carried' && b.carrier ? b.carrier.id : null);
const morgens = (g) => { g.S.clock = 0.3; };

// ---------------------------------------------------------------------------
// familie-1: allein losgeschickt
test('familie-1: Baby allein auf den Spielplatz geschickt → eine Große trägt es hin; ohne Große winkt es und bleibt', () => {
  const g = spiel();
  const { PS, S } = g;
  morgens(g);
  const b = klein(g);
  g.run(1);
  assert.strictEqual(PS.Sim.Cmd.travel(S, b, 'spielplatz', { fromUser: true }), true);
  const tr = figur(g, getragenVon(b));
  assert.ok(tr && GROSS.indexOf(PS.Life.stage(tr)) >= 0, 'eine Große hat es auf dem Arm');
  assert.strictEqual(tr.mode, 'travel');
  assert.ok(bis(g, 60, () => ort(g, b) === 'spielplatz') >= 0, 'kommt mit an');
  assert.strictEqual(ort(g, tr), 'spielplatz');
  g.check();

  // ohne Große am Ort: Reise abgelehnt (winkt), heim darf es immer
  const g2 = spiel();
  morgens(g2);
  const b2 = klein(g2, 'baby', { loc: 'spielplatz', x: 120 });
  g2.run(0.5);
  for (const id of ['mama', 'papa']) g2.PS.Life.remove(g2.S, id, 'arbeit');
  const b3 = klein(g2, 'baby', { x: 200 });
  assert.strictEqual(g2.PS.Sim.Cmd.travel(g2.S, b3, 'spielplatz', { fromUser: true }), false, 'keine Große daheim');
  assert.notStrictEqual(b3.mode, 'travel');
  assert.strictEqual(g2.PS.Sim.Cmd.travel(g2.S, b2, 'zuhause', { fromUser: true }), true, 'heim geht immer');
});

test('familie-1: ein Baby allein auf dem Spielplatz wird von der Familie heimgeholt, sonst kommt es durch die Haustür', () => {
  const g = spiel();
  const { PS, S } = g;
  morgens(g);
  const b = klein(g, 'baby', { loc: 'spielplatz', x: 140 });
  const id = b.id;
  // Integration mit B5 (Kern kern:abholen): Oft kommt zuerst eine Große der Familie zum Spielplatz und passt dort auf;
  // sonst holt wachsen:abholen das Baby heim. Beides heißt: nie allein.
  const famDa = () => S.chars.some((x) => ['mama', 'papa'].indexOf(x.id) >= 0 && x.mode !== 'travel' && ort(g, x) === ort(g, figur(g, id)));
  const t = bis(g, 60, () => { const x = figur(g, id); return ort(g, x) === 'zuhause' || !!getragenVon(x) || famDa(); });
  assert.ok(t >= 0 && t < 60, 'jemand holt es oder passt auf: ' + t);
  const holer = figur(g, getragenVon(figur(g, id)) || 'mama');
  assert.ok(['mama', 'papa'].indexOf(holer.id) >= 0);
  for (let k = 0; k < 120; k++) { g.run(0.5); assert.ok(ort(g, figur(g, id)) === 'zuhause' || famDa() || !!getragenVon(figur(g, id)), 'bleibt behütet'); }
  assert.ok(figur(g, id).needs.hunger > 20);
  g.check();

  // Netz: niemand aus der Familie kann kommen (alle bei der Arbeit) → nach einer Weile durch die Haustür heim
  const g2 = spiel();
  morgens(g2);
  for (const x of ['mama', 'papa']) g2.PS.Life.remove(g2.S, x, 'arbeit');
  const b2 = klein(g2, 'baby', { loc: 'spielplatz', x: 140 });
  const id2 = b2.id;
  g2.run(20);
  assert.strictEqual(ort(g2, figur(g2, id2)), 'spielplatz', 'noch nicht');
  assert.ok(bis(g2, 60, () => ort(g2, figur(g2, id2)) === 'zuhause') >= 0, 'durch die Haustür heim');
  const c = figur(g2, id2);
  assert.notStrictEqual(c.mode, 'walk', 'ein Baby hängt nach dem Zurückkommen nicht im Laufen fest');
  assert.strictEqual(c.route.length, 0);
  g2.run(5).check();
});

test('familie-1: Kleinkind allein auf den Spielplatz → eine Große der Familie geht mit', () => {
  const g = spiel();
  const { PS, S } = g;
  morgens(g);
  const k = klein(g, 'kleinkind');
  g.run(1);
  assert.ok(PS.Sim.Cmd.travel(S, k, 'spielplatz', { fromUser: true }));
  const mit = S.chars.filter((c) => GROSS.indexOf(PS.Life.stage(c)) >= 0 && c.mode === 'travel' && c.travel.to === 'spielplatz');
  assert.strictEqual(mit.length, 1, 'eine Große geht hinterher');
  assert.ok(bis(g, 60, () => ort(g, k) === 'spielplatz' && ort(g, mit[0]) === 'spielplatz') >= 0);
  g.check();
});

// ---------------------------------------------------------------------------
// familie-2 / alltag-1: auf dem Arm
test('familie-2: Fremde setzen ein getragenes Baby vor ihrer Heimreise ab; auf Wunsch des Kindes nimmt sie es mit', () => {
  for (const fromUser of [false, true]) {
    const g = spiel();
    const { PS, S } = g;
    morgens(g);
    const oma = PS.Life.spawn(S, { stage: 'senior', look: {}, home: 'spielplatz' }, { loc: 'zuhause', level: 0, x: 240 });
    const b = klein(g, 'baby', { x: 250 });
    g.run(0.5);
    assert.ok(PS.Sim.attach(S, b, oma));
    assert.ok(PS.Loc.travel(S, oma, 'spielplatz', { fromUser }));
    g.run(1);
    if (fromUser) assert.strictEqual(getragenVon(b), oma.id, 'das Kind will es so');
    else {
      assert.strictEqual(getragenVon(b), null, 'abgesetzt');
      g.run(20);
      assert.strictEqual(ort(g, b), 'zuhause');
    }
  }
});

test('alltag-1: Baby auf Mamas Arm (wie das Kind) wird abgesetzt und versorgt, einen Spieltag lang satt', () => {
  const g = spiel();
  const { PS, S } = g;
  morgens(g);
  g.run(2);
  const mama = figur(g, 'mama');
  const b = klein(g, 'baby', { x: mama.x + 6, level: mama.level });
  PS.Sim.cancel(S, mama);                   // steht still, wie wenn das Kind sie gerade antippt
  aufArm(g, b, mama);
  g.run(0.5);
  assert.strictEqual(getragenVon(b), 'mama');
  let arm = 0, n = 0, minH = 100;
  for (let i = 0; i < 480; i++) {
    g.run(1);
    n++;
    if (b.mode === 'carried') arm++;
    minH = Math.min(minH, b.needs.hunger);
  }
  assert.ok(arm / n < 0.3, 'meist abgesetzt: ' + (arm / n).toFixed(2));
  assert.ok(minH > 20, 'Hunger ' + Math.round(minH));
  g.check();
});

test('alltag-1: wer ein Möbel benutzt, setzt das Kleine vorher ab; wer es trägt, darf es auch füttern', () => {
  const g = spiel();
  const { PS, S } = g;
  morgens(g);
  const papa = figur(g, 'papa');
  const b = klein(g, 'baby', { x: papa.x, level: papa.level });
  assert.ok(PS.Sim.attach(S, b, papa));
  const sofa = S.objects.find((o) => o.type === 'sofa');
  papa.level = sofa.level;
  papa.x = sofa.x + 4;
  PS.Sim._internal.beginUse(S, papa, sofa.id, 0, false);
  assert.strictEqual(papa.mode, 'use');
  assert.notStrictEqual(b.mode, 'carried', 'vor dem Sitzen abgesetzt');
  g.run(3);
  assert.strictEqual(ort(g, b), 'zuhause');

  // Versorgen mit dem Baby auf dem eigenen Arm (vorher ausgenommen)
  const g2 = spiel();
  morgens(g2);
  const p2 = figur(g2, 'papa');
  for (const n of Object.keys(p2.needs)) p2.needs[n] = 90;
  const b2 = klein(g2, 'baby', { x: p2.x, level: p2.level });
  b2.needs.hunger = 10;
  assert.ok(g2.PS.Sim.attach(g2.S, b2, p2));
  assert.strictEqual(g2.rank(p2)[0].id, ID + ':versorgen');
  assert.ok(g2.PS.Sim.Autonomy.runAction(g2.S, p2, ID + ':versorgen', b2.id));
  assert.ok(bis(g2, 30, () => b2.needs.hunger > 40) >= 0, 'gefüttert');
  g2.check();
});

test('alltag-1: Hinlegen in die Wiege bleibt liegen (nicht wieder auf dem Arm der Großen)', () => {
  const g = spiel();
  const { PS, S } = g;
  morgens(g);
  const mama = figur(g, 'mama');
  const w = PS.World.addObject(S, { type: ID + ':wiege', loc: 'zuhause', level: mama.level, x: Math.round(mama.x) - 30 });
  assert.ok(w);
  const b = klein(g, 'baby', { x: mama.x, level: mama.level });
  b.needs.energy = 10;
  for (const n of Object.keys(mama.needs)) mama.needs[n] = 90;
  assert.ok(PS.Sim.Autonomy.runAction(S, mama, ID + ':schlafenlegen', b.id));
  assert.ok(bis(g, 30, () => b.mode === 'use' && b.use && b.use.objId === w.id) >= 0, 'liegt in der Wiege');
  g.run(2);
  assert.strictEqual(getragenVon(b), null);
});

// ---------------------------------------------------------------------------
// alltag-4: nachts in die Wiege, im vollen Grundhaus vor den Schrank
test('alltag-4: Neugeborenes im vollen Grundhaus bekommt eine Wiege und schläft nachts darin, nie draußen', () => {
  const g = H.game({ seed: 1 });          // alle Packs: kein freier Boden im Haus
  const { PS, S } = g;
  g.run(3);
  const vor = new Set(S.chars.map((c) => c.id));
  assert.ok(PS.Packs.api(ID).babyKommt(S, null, { ohneBauch: true }));
  g.run(8);
  const b = S.chars.find((c) => !vor.has(c.id) && PS.Life.stage(c) === 'baby');
  assert.ok(b, 'Baby da');
  const wiegen = S.objects.filter((o) => o.type === ID + ':wiege');
  assert.strictEqual(wiegen.length, 1, 'eine Wiege steht');
  const L = PS.Loc.get('zuhause');
  assert.ok(!L.isOutdoor(wiegen[0].x + 11, L.floorY(wiegen[0].level) - 4), 'drinnen');
  const room = L.roomAt(wiegen[0].level, wiegen[0].x + 11);
  assert.ok(S.objects.some((o) => PS.World.hasTag(o, 'bett') && L.roomAt(o.level, o.x + 10) === room), 'im Zimmer mit Bett');
  const hh = () => { const t = PS.Cal.time(S); return t.h + t.m / 60; };
  let nacht = 0, drin = 0, draussen = 0;
  for (let i = 0; i < 480; i++) {
    g.run(2);
    const h = hh();
    if (!(h >= 22 || h < 5)) continue;
    const c = figur(g, b.id);
    nacht++;
    if (c.mode === 'use' && c.use && (PS.Sim.findObj(S, c.use.objId) || {}).type === ID + ':wiege') drin++;
    const Lc = PS.Loc.of(c);
    if (Lc.isOutdoor(c.x, Lc.floorY(c.level) - 4)) draussen++;
  }
  assert.ok(nacht > 20);
  assert.ok(drin / nacht > 0.8, 'nachts in der Wiege: ' + drin + '/' + nacht);
  assert.strictEqual(draussen, 0);
});

test('alltag-4: nachts schläft das Baby an der freien Wiege auch ohne Hilfe ein, aus anderen Zimmern muss es getragen werden', () => {
  for (const [level, x, anWiege] of [[1, 261, true], [0, 261, false], [1, 180, false]]) {
    const g = spiel();
    const { PS, S } = g;
    S.clock = 0.9;
    for (const c of S.chars) c.autoWait = 15; // keine Große kommt in diesen drei Sekunden zu Hilfe
    const w = PS.World.addObject(S, { type: ID + ':wiege', loc: 'zuhause', level: 1, x: 250 });
    const b = klein(g, 'baby', { level, x });
    g.run(3);
    if (anWiege) {
      assert.strictEqual(b.mode, 'use');
      assert.strictEqual(b.use.objId, w.id);
      assert.strictEqual(w.occ[0], b.id);
    } else {
      assert.strictEqual(b.level, level);
      assert.strictEqual(b.x, x);
      assert.ok(!b.use && !b.dropUse);
    }
    g.check();
  }
});

test('alltag-4: abends tragen Große das Baby in die Wiege, auch auf eine andere Ebene; ohne Wiege stellt wachsen eine auf', () => {
  const g = spiel();
  const { PS, S } = g;
  const w = PS.World.addObject(S, { type: ID + ':wiege', loc: 'zuhause', level: 1, x: 250 });
  assert.ok(w);
  const b = klein(g, 'baby', { level: 0, x: 220 });
  const mama = figur(g, 'mama');
  for (const n of Object.keys(mama.needs)) mama.needs[n] = 90;
  for (const n of Object.keys(b.needs)) b.needs[n] = 80;
  S.clock = 0.78;                           // Abend: dunkel, Große noch wach
  assert.ok(PS.Cal.daylight(S) < 0.5);
  const plan = g.rank(mama).find((p) => p.id === ID + ':versorgen');
  assert.ok(plan && plan.plan.art === 'schlafen', 'Schlafenszeit');
  assert.ok(bis(g, 60, () => b.mode === 'use' && b.use.objId === w.id) >= 0, 'in der Wiege oben');

  // keine Wiege daheim: nachts kommt eine dazu (Grundbedarf)
  const g2 = spiel();
  g2.S.clock = 0.85;
  klein(g2, 'baby');
  assert.strictEqual(g2.S.objects.filter((o) => o.type === ID + ':wiege').length, 0);
  g2.run(3);
  assert.strictEqual(g2.S.objects.filter((o) => o.type === ID + ':wiege').length, 1);
});

// ---------------------------------------------------------------------------
// alltag-7: Kuscheln für Kleinkinder
test('alltag-7: ein Kleinkind bekommt von Großen Kuscheln (Mittel über 40 an einem Spieltag)', () => {
  const g = spiel();
  const { S } = g;
  g.run(3);
  const k = klein(g, 'kleinkind', { x: 120 });
  let sum = 0, n = 0;
  for (let i = 0; i < 480; i++) {
    g.run(1);
    if (S.chars.indexOf(k) < 0) continue;
    sum += k.needs[KUS];
    n++;
  }
  assert.ok(sum / n > 40, 'Kuscheln im Mittel ' + (sum / n).toFixed(1));
  g.check();
});

// ---------------------------------------------------------------------------
// wuerfel-10: kein graues Haar für Neugeborene
test('wuerfel-10: Neugeborene übernehmen kein graues oder weißes Haar (Partner, sonst Braun)', () => {
  const fall = (mamaHaar, papaHaar) => {
    const g = spiel();
    const { PS, S } = g;
    const mama = figur(g, 'mama'), papa = figur(g, 'papa');
    mama.look.hair = mamaHaar;
    papa.look.hair = papaHaar;                // Startfamilie ohne fam.partner: der andere Erwachsene daheim
    const vor = new Set(S.chars.map((c) => c.id));
    assert.ok(PS.Packs.api(ID).babyKommt(S, mama, { ohneBauch: true }));
    for (let i = 0; i < 40; i++) PS.Packs.call(ID, 'tick', S, 0.1, 0.1);
    const b = S.chars.find((c) => !vor.has(c.id));
    assert.ok(b);
    return b.look.hair;
  };
  assert.strictEqual(fall('#eeeae4', '#f2c14e'), '#f2c14e', 'weiß → Haar des Partners');
  assert.strictEqual(fall('#b8b2bf', '#eeeae4'), '#8a4b2a', 'beide grau → Braun');
  assert.strictEqual(fall('#c8642e', '#eeeae4'), '#c8642e', 'Naturfarbe bleibt');
});

// ---------------------------------------------------------------------------
// hd-7: Regiemodus (plan/10) und Aufsicht. In der Regie wartet die eigene Familie auf das Kind: Ein Kleines, das das Kind
// allein auf den Spielplatz gestellt hat, wird nicht geholt und kommt nicht durch die Haustür. Nach der Regie beginnt die
// Aufsicht neu, und es bleibt nicht allein (nichts hängt fest).
test('hd-7 Regie: Aufsicht schickt niemanden der Familie los; nach der Regie holt die Familie das Kleine wie sonst', () => {
  const g = spiel();
  const { PS, S } = g;
  morgens(g);
  assert.ok(PS.Regie.set(S, true));
  const b = klein(g, 'kleinkind', { loc: 'spielplatz', x: 140 });
  const id = b.id;
  const famDa = () => S.chars.some((x) => ['mama', 'papa'].indexOf(x.id) >= 0 && x.mode !== 'travel' && ort(g, x) === ort(g, figur(g, id)));
  const clock = S.clock;
  for (let k = 0; k < 240; k++) {
    g.run(0.5);
    const x = figur(g, id);
    assert.strictEqual(ort(g, x), 'spielplatz', 'bleibt, wo das Kind es hingestellt hat');
    for (const f of ['mama', 'papa']) assert.notStrictEqual(figur(g, f).mode, 'travel', f + ' geht nicht von selbst los');
  }
  assert.strictEqual(S.clock, clock, 'die Uhr steht');
  assert.ok(!famDa());
  g.check();
  // Regie aus: die Aufsicht beginnt neu, bald kommt jemand oder es ist daheim
  assert.ok(PS.Regie.set(S, false));
  const t = bis(g, 90, () => { const x = figur(g, id); return ort(g, x) === 'zuhause' || !!getragenVon(x) || famDa(); });
  assert.ok(t >= 0 && t < 90, 'nach der Regie behütet: ' + t);
  g.check();
});

test('hd-7 Regie: was das Kind befiehlt, gilt weiter (Baby allein losgeschickt → eine Große trägt es)', () => {
  const g = spiel();
  const { PS, S } = g;
  morgens(g);
  assert.ok(PS.Regie.set(S, true));
  const b = klein(g);
  g.run(1);
  assert.strictEqual(PS.Sim.Cmd.travel(S, b, 'spielplatz', { fromUser: true }), true);
  const tr = figur(g, getragenVon(b));
  assert.ok(tr && GROSS.indexOf(PS.Life.stage(tr)) >= 0, 'eine Große hat es auf dem Arm');
  assert.ok(bis(g, 60, () => ort(g, b) === 'spielplatz') >= 0, 'kommt mit an');
  // auf dem Arm bleibt es in der Regie, bis das Kind etwas tut (kein Absetzen von selbst)
  for (let k = 0; k < 120; k++) g.run(0.5);
  assert.strictEqual(getragenVon(b), tr.id);
  PS.Regie.set(S, false);
  assert.ok(bis(g, 60, () => !getragenVon(b)) >= 0, 'nach der Regie sanft abgesetzt');
  g.check();
});

// ---------------------------------------------------------------------------
// hd-8: Volles Haus (Dauertest hd-7, Seed 3). Die Familie hatte 2 Große, 1 Kind und 9 Kleinkinder; daheim waren 8
// Figuren (voll). Ein Kleinkind fern von daheim kam weder durch die Haustür heim (kein Platz) noch holte es eine Große
// (keine durfte weg, ohne andere Kleine allein zu lassen): bis 386 s allein. Jetzt kommen Bewohner immer heim, und
// hält die Aufsicht alle Großen fest, bringt es nach dem zweiten Ruf jemand vom Ort durch die Haustür heim.
const TESTORT = 'test/fixtures/testort.js';
function stelle(g, c, loc, x) {
  const L = g.PS.Loc.get(loc);
  Object.assign(c, { loc, level: 0, x, y: L.floorY(0), mode: 'idle', route: [], goal: null, use: null });
}
function vollesHaus(seed) {
  const g = H.game({ packs: [ID, 'spielplatz', 'kleinkind'], extra: [TESTORT], seed: seed || 1 });
  const { PS, S } = g;
  PS.Testort.place(S);
  morgens(g);
  stelle(g, figur(g, 'papa'), 'spielplatz', 120);
  stelle(g, figur(g, 'kind'), 'zuhause', 200);
  stelle(g, figur(g, 'mama'), 'zuhause', 230);
  const kk = [];
  for (let i = 0; i < 6; i++) kk.push(klein(g, 'kleinkind', { x: 150 + 20 * i }));
  for (let i = 0; i < 2; i++) kk.push(klein(g, 'kleinkind', { loc: 'spielplatz', x: 140 + 20 * i }));
  const allein = klein(g, 'kleinkind', { loc: 'testort', x: 200 });
  kk.push(allein);
  assert.ok(kk.every(Boolean), '9 Kleinkinder');
  assert.strictEqual(PS.Loc.count(S, 'zuhause', 'chars'), PS.LIMITS.charsPerLoc, 'daheim voll');
  assert.strictEqual(S.chars.filter((c) => PS.Life.homeOf(c) === 'zuhause').length, 12, '2 Große, 1 Kind, 9 Kleinkinder');
  return { g, PS, S, allein, kk };
}
const behuetetIn = (g, c) => g.S.chars.some((x) => GROSS.indexOf(g.PS.Life.stage(x)) >= 0 && x.mode !== 'travel' &&
  g.PS.Life.groupOf(ort(g, x)) === g.PS.Life.groupOf(ort(g, c)));

// Zeit, die ein Kleinkind höchstens am Stück ohne Große in seiner Ortsgruppe war (unterwegs und getragen zählt nicht)
function alleinMesser(g) {
  const seit = new Map();
  let max = 0;
  return {
    get max() { return max; },
    tick(dt) {
      for (const c of g.S.chars) {
        if (g.PS.Life.stage(c) !== 'kleinkind' || c.mode === 'travel' || behuetetIn(g, c) || getragenVon(c)) { seit.delete(c.id); continue; }
        seit.set(c.id, (seit.get(c.id) || 0) + dt);
        max = Math.max(max, seit.get(c.id));
      }
    },
  };
}

test('hd-8 volles Haus: 2 Große und 9 Kleinkinder, eins allein fern von daheim → bald behütet (Seeds 1–4), Bewohner kommen heim', () => {
  for (const seed of [1, 2, 3, 4]) {
    const { g, PS, S, allein } = vollesHaus(seed);
    const m = alleinMesser(g);
    let ueber8 = false;
    const t = bis(g, 60, () => {
      m.tick(0.5);
      ueber8 = ueber8 || PS.Loc.count(S, 'zuhause', 'chars') > PS.LIMITS.charsPerLoc;
      const c = figur(g, allein.id);
      return ort(g, c) === 'zuhause' || behuetetIn(g, c);
    });
    assert.ok(t >= 0 && t <= 30, 'Seed ' + seed + ': nach höchstens 30 s daheim oder bei einer Großen (war bis 386 s allein): ' + t);
    g.check();
    g.roundtrip();
    for (let k = 0; k < 240; k++) {
      g.run(0.5);
      m.tick(0.5);
      ueber8 = ueber8 || PS.Loc.count(S, 'zuhause', 'chars') > PS.LIMITS.charsPerLoc;
    }
    assert.ok(m.max <= 70, 'Seed ' + seed + ': längste Zeit allein ' + m.max + ' s');
    assert.ok(ueber8, 'Seed ' + seed + ': die Familie war daheim zeitweise mehr als 8');
    g.check();
    g.roundtrip();
  }
});

// Feste Lage wie im Dauertest: Die Großen bleiben, wo sie sind (Filter hält sie fest), daheim ist voll.
function festhalten(g) {
  g.PS.Events.addFilter('travelAllowed', (v, e) => (e && e.e && (e.e.id === 'mama' || e.e.id === 'papa') ? false : v), 'test');
}

test('hd-8 volles Haus: hält die Aufsicht alle Großen fest, bringt jemand vom Ort das Kleinkind nach dem zweiten Ruf heim', () => {
  const { g, PS, S, allein } = vollesHaus(1);
  festhalten(g);
  const id = allein.id;
  const t = bis(g, 60, () => ort(g, figur(g, id)) === 'zuhause');
  assert.ok(t >= 12 && t <= 30, 'nach dem zweiten Ruf (gut 16 s) durch die Haustür, nicht erst nach 60 s: ' + t);
  assert.strictEqual(PS.Loc.count(S, 'zuhause', 'chars'), PS.LIMITS.charsPerLoc + 1, 'ins volle Haus');
  for (const x of ['mama', 'papa']) assert.notStrictEqual(ort(g, figur(g, x)), 'testort', x + ' hat niemanden allein gelassen');
  g.check();
  g.roundtrip();
});

test('hd-8 volles Haus: vom Kind gerade Hingeschicktes wartet wie bisher; ohne Große (Arbeit) Haustür nach TUER_S ins volle Haus', () => {
  // festgehalten, aber das Kind hat das Kleinkind gerade selbst hingeschickt: nicht gleich wieder weg
  const v = vollesHaus(3);
  festhalten(v.g);
  v.allein.cmdT = 0;
  v.g.run(40);
  assert.strictEqual(ort(v.g, figur(v.g, v.allein.id)), 'testort', 'bleibt, wo das Kind es hingestellt hat');
  assert.ok(bis(v.g, 40, () => ort(v.g, figur(v.g, v.allein.id)) === 'zuhause') >= 0, 'nach TUER_S daheim');
  v.g.check();

  // niemand hält jemanden fest (alle bei der Arbeit): wie bisher nach TUER_S, jetzt auch ins volle Haus
  const { g, PS, S, allein } = vollesHaus(2);
  for (const id of ['mama', 'papa']) assert.ok(PS.Life.remove(S, id, 'arbeit'));
  while (PS.Loc.count(S, 'zuhause', 'chars') < PS.LIMITS.charsPerLoc) assert.ok(klein(g, 'kleinkind', { x: 300 }));
  g.run(30);
  assert.strictEqual(ort(g, figur(g, allein.id)), 'testort', 'noch nicht');
  assert.ok(bis(g, 45, () => ort(g, figur(g, allein.id)) === 'zuhause') >= 0, 'durch die Haustür ins volle Haus');
  g.check();
});

test('hd-8 volles Haus: Spielstand mit 12 Bewohnern daheim lädt alle (Grenze je Ort nur für Gäste)', () => {
  const { g, PS, S, allein } = vollesHaus(4);
  for (const c of S.chars) if (PS.Life.homeOf(c) === 'zuhause') stelle(g, c, 'zuhause', 100 + 20 * S.chars.indexOf(c));
  assert.strictEqual(PS.Loc.count(S, 'zuhause', 'chars'), 12);
  g.check();
  const d = JSON.parse(JSON.stringify(PS.Save.serialize(S)));
  const g2 = H.game({ packs: [ID, 'spielplatz', 'kleinkind'], extra: [TESTORT], seed: 4, save: d });
  assert.strictEqual(g2.PS.Loc.count(g2.S, 'zuhause', 'chars'), 12, 'niemand wird zur Waise');
  assert.ok(g2.PS.Sim.findChar(g2.S, allein.id));
  g2.check();
  g.roundtrip();
});
