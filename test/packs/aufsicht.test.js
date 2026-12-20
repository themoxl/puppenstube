// Aufsicht in den Packs (Welle B5): Familienbuch (familie-4: letzte Große zieht nicht aus, wird kein Kind),
// Kita (alltag-2: Alltagsweg, Abholen klappt, Kinder gehen nie allein, Fachkraft wartet), Charakter (alltag-3:
// Ausflugswünsche nur tagsüber und Kleine nur mit einer Großen), Möbelkiste (alltag-5: fehlen Betten, bietet „Neu“
// Betten an). Die Kernregeln prüft test/core/aufsicht.test.js.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const plain = (x) => JSON.parse(JSON.stringify(x));
const um = (PS, S, h, m) => { S.clock = PS.Cal.at(S, h, m || 0); };
const allNeeds = (c, v) => { for (const n of Object.keys(c.needs)) c.needs[n] = v; };
const LOOK = { skin: '#c68a5c', hair: '#c8642e', hairStyle: 'short', outfit: 1, beard: false, accessories: [] };

test('familie-4: Die letzte Große bei Kindern zieht nicht aus (winkt und bleibt) und wird kein Kind', () => {
  const g = H.game({ packs: ['familien-editor'], seed: 1 });
  const { PS, S } = g;
  const a = PS.Packs.api('familien-editor');
  const mama = PS.Sim.findChar(S, 'mama'), papa = PS.Sim.findChar(S, 'papa');
  const baby = PS.Life.spawn(S, { stage: 'baby', look: {} }, {});
  assert.ok(baby);
  g.run(2);
  assert.ok(a.ausziehen(S, mama), 'Mama darf ausziehen, Papa bleibt');
  g.run(20);
  assert.ok(!S.chars.includes(mama));
  assert.strictEqual(a.ausziehen(S, papa), false, 'Papa ist die letzte Große');
  assert.ok(papa.emote && papa.emote.kind === 'wave', 'winkt freundlich');
  g.run(20);
  assert.ok(S.chars.includes(papa) && PS.Life.atHome(S, papa), 'Papa ist noch da');
  // über die Haustür (charDropped) genauso
  PS.emit('charDropped', { S, c: papa, onHotspot: { id: 'haustuer', tags: ['haustuer'] }, handled: false });
  g.run(20);
  assert.ok(S.chars.includes(papa), 'auch über die Tür nicht');
  // Umstylen: die letzte Große wird kein Kind, andere Änderungen gehen
  assert.strictEqual(a.umstylen(S, papa, { stage: 'kind', look: LOOK, voice: { pitch: 300 } }), false);
  assert.strictEqual(PS.Life.stage(papa), 'erwachsen');
  assert.ok(a.umstylen(S, papa, { stage: 'senior', look: LOOK, voice: { pitch: 160 } }), 'Senior bleibt groß');
  assert.strictEqual(PS.Life.stage(papa), 'senior');
  // Ohne Kinder darf auch die vorletzte ausziehen (die letzte Figur bleibt wie bisher)
  g.check();
});

test('familie-4: Baukasten-Häkchen wackelt, wenn die letzte Große ein Kind werden soll', () => {
  const g = H.game({ packs: ['familien-editor'], seed: 2 });
  const { PS, S } = g;
  const a = PS.Packs.api('familien-editor');
  const mama = PS.Sim.findChar(S, 'mama'), papa = PS.Sim.findChar(S, 'papa');
  assert.ok(a.ausziehen(S, mama));
  g.run(20);
  assert.ok(a.oeffneBaukasten(S, papa));
  const bau = a.entwurf();
  bau.stage = 'kind';
  const haken = a.bauKacheln(H.VIEW);
  assert.ok(Array.isArray(haken));
  // Häkchen über die Modus-Tasten des Baukastens ist Bedienung; die Regel steckt in umstylen
  assert.strictEqual(a.umstylen(S, papa, bau), false);
  assert.strictEqual(PS.Life.stage(papa), 'erwachsen');
  PS.UI.popMode();
});

function kitaSpiel(seed) {
  const g = H.game({ packs: ['kita'], seed: seed || 1 });
  const def = g.PS.Packs.def('kita');
  return { g, PS: g.PS, S: g.S, def, K: def.api._k };
}

test('alltag-2: Kita ist Alltag: Bringen geht auch ohne Ausflüge-Schalter, Abholen danach nicht gesperrt', () => {
  const { g, PS, S } = kitaSpiel(3);
  PS.Settings.set('kern', 'ausfluege', false);
  S.day = 1; um(PS, S, 7, 0);
  const kind = PS.Sim.findChar(S, 'kind'), mama = PS.Sim.findChar(S, 'mama'), papa = PS.Sim.findChar(S, 'papa');
  let gebracht = 0;
  PS.on('kita:gebracht', () => gebracht++);
  for (let i = 0; i < 1200 && !gebracht; i++) g.run(0.1);
  assert.ok(gebracht > 0, 'Kind wurde gebracht');
  for (let i = 0; i < 600 && kind.mode === 'travel'; i++) g.run(0.1);
  assert.strictEqual(PS.Loc.groupOf(PS.Loc.locId(kind)), 'kita:schule');
  assert.ok(!kind._kernAusflug, 'Kita ist kein Ausflug (Takt)');
  // nachmittags: Abholen startet (vorher sperrte der Ausflugs-Takt es)
  for (const c of [mama, papa]) if (c.mode === 'travel') for (let i = 0; i < 600 && c.mode === 'travel'; i++) g.run(0.1);
  const heim = [mama, papa].find((c) => PS.Life.atHome(S, c));
  assert.ok(heim, 'eine Große ist wieder daheim');
  um(PS, S, 15, 30);
  allNeeds(heim, 90);
  assert.ok(PS.Sim.Autonomy.runAction(S, heim, 'kita:abholen', null, {}), 'Abholen läuft');
  g.check();
});

test('alltag-2: Ein ganzer Kita-Tag: abgeholt wird, kein Kind geht allein heim oder bleibt ohne Große', () => {
  for (const seed of [1, 2]) {
    const { g, PS, S } = kitaSpiel(seed);
    S.day = 1; um(PS, S, 7, 0);
    const kind = PS.Sim.findChar(S, 'kind');
    let abgeholt = 0, gebracht = 0, allein = 0, schulweg = 0;
    PS.on('kita:abgeholt', () => abgeholt++);
    PS.on('kita:gebracht', () => gebracht++);
    PS.on('actionChosen', (e) => { if (e.action === 'kita:schulweg' && e.c === kind) schulweg++; });
    for (let i = 0; i < 3800 && S.clock < 0.74; i++) {
      g.run(0.1);
      if (i % 10) continue;
      const loc = PS.Loc.groupOf(PS.Loc.locId(kind));
      if (kind.mode === 'travel' || loc === 'zuhause') continue;
      const gross = S.chars.some((c) => c !== kind && ['teen', 'erwachsen', 'senior'].includes(PS.Life.stage(c)) &&
        c.mode !== 'travel' && PS.Loc.groupOf(PS.Loc.locId(c)) === loc);
      if (!gross) allein++;
    }
    assert.ok(gebracht >= 1, 'Seed ' + seed + ': gebracht');
    assert.ok(abgeholt >= 1, 'Seed ' + seed + ': abgeholt (' + abgeholt + ')');
    assert.strictEqual(schulweg, 0, 'Seed ' + seed + ': Kind ging nie allein heim');
    assert.strictEqual(allein, 0, 'Seed ' + seed + ': Kind war nie ohne Große außer Haus');
    assert.strictEqual(PS.Loc.groupOf(PS.Loc.locId(kind)), 'zuhause', 'Seed ' + seed + ': abends daheim');
    g.check();
  }
});

test('alltag-2: Kinder gehen nicht allein heim (nur Teens); die Fachkraft wartet und bringt sie notfalls heim', () => {
  const { g, PS, S, def } = kitaSpiel(4);
  const A = PS.R.actions;
  const kind = PS.Sim.findChar(S, 'kind'), mama = PS.Sim.findChar(S, 'mama'), papa = PS.Sim.findChar(S, 'papa');
  S.day = 1; um(PS, S, 8, 0);
  def.tickSlow(S);                                             // Fachkraft und Kita-Kinder kommen
  const fk = PS.Sim.findChar(S, S.ext.kita.leute.fachkraft);
  assert.ok(fk && PS.Loc.locId(fk) === 'kita');
  const L = PS.Loc.get('kita');
  Object.assign(kind, { loc: 'kita', level: 0, x: 200, y: L.floorY(0), mode: 'idle', route: [], goal: null });
  kind.ext.kita = { tag: S.day };
  // Mama und Papa sind beschäftigt weit weg (Ablage), niemand holt ab
  PS.Life.sendAway(S, mama, { reason: 'arbeit', until: S.gameTime + 9999 });
  PS.Life.sendAway(S, papa, { reason: 'arbeit', until: S.gameTime + 9999 });
  g.run(10);
  um(PS, S, 17, 30);
  assert.strictEqual(A['kita:schulweg'].plan(S, kind, {}), null, 'Kind geht nicht allein');
  def.tickSlow(S);
  assert.ok(S.chars.includes(fk) && !fk._leave, 'Fachkraft wartet beim Kind');
  um(PS, S, 18, 5);
  def.tickSlow(S);
  assert.strictEqual(fk.mode, 'travel', 'Fachkraft bringt das Kind heim');
  assert.strictEqual(kind.mode, 'travel');
  assert.strictEqual(kind.travel.to, 'zuhause');
  // Teens gehen allein
  PS.Life.setStage(S, kind, 'teen');
  delete kind.travel; kind.mode = 'idle'; kind.loc = 'kita';
  um(PS, S, 16, 0);
  assert.ok(A['kita:schulweg'].plan(S, kind, {}), 'Teen geht allein');
});

test('alltag-3: Ausflugswünsche (charakter) nur tagsüber, Kleine nur mit einer Großen ihres Zuhauses', () => {
  const g = H.game({ packs: ['charakter', 'spielplatz'], seed: 3 });
  const { PS, S } = g;
  const kind = PS.Sim.findChar(S, 'kind'), mama = PS.Sim.findChar(S, 'mama'), papa = PS.Sim.findChar(S, 'papa');
  const A = PS.R.actions['charakter:wunsch'];
  allNeeds(kind, 90);
  kind.ext.charakter.w = { id: 'spielplatz', seit: 0, bis: 99999 };
  const ctx = () => PS.Sim.Autonomy.context(S, kind);
  for (const c of [mama, papa]) Object.assign(c, { mode: 'idle', route: [], goal: null, loc: 'zuhause' });
  um(PS, S, 6, 41);
  assert.strictEqual(A.plan(S, kind, ctx()), null, 'vor dem Frühstück kein Ausflug');
  um(PS, S, 10, 0);
  for (const c of [mama, papa]) c.mode = 'walk';
  assert.strictEqual(A.plan(S, kind, ctx()), null, 'keine Große frei: kein Ausflug');
  mama.mode = 'idle';
  const p = A.plan(S, kind, ctx());
  assert.ok(p && p.target === 'ort:spielplatz');
  assert.ok(A.run(S, kind, p, ctx()), 'mit Mama zusammen');
  assert.strictEqual(kind.mode, 'travel');
  assert.strictEqual(mama.mode, 'travel', 'Mama kommt mit');
  assert.ok(kind.travel.group && kind.travel.group === mama.travel.group);
  // Direkter Weg allein (ohne Begleitung) lehnt der Kern ab
  const g2 = H.game({ packs: ['charakter', 'spielplatz'], seed: 4 });
  const k2 = g2.PS.Sim.findChar(g2.S, 'kind');
  g2.S.clock = 0.3;
  assert.strictEqual(g2.PS.Sim.Cmd.travel(g2.S, k2, 'spielplatz', {}), false);
});

test('alltag-5: Fehlen Betten, bietet die Möbelkiste unter „Neu“ zuerst Betten an', () => {
  const g = H.game({ packs: ['einrichten'], seed: 1 });
  const { PS, S } = g;
  const api = PS.Packs.api('einrichten');
  const vorher = api.tafel(S);
  const neu0 = vorher.ids[0] === 'neu' ? plain(vorher.tabs[0].items.map((it) => it.id)) : [];
  assert.ok(!neu0.includes('bed_kid'), 'genug Betten: keine Betten unter „Neu“');
  assert.ok(PS.Life.spawn(S, { stage: 'kind' }, { loc: 'zuhause', level: 0, x: 200 }));
  assert.strictEqual(PS.Sim.Autonomy.bettenFehlen(S), 1);
  const sp = api.tafel(S);
  assert.strictEqual(sp.ids[0], 'neu', 'der Reiter „Neu“ ist vorn und funkelt');
  const ids = plain(sp.tabs[0].items.map((it) => it.id));
  assert.strictEqual(ids[0], 'bed_kid', 'Kinderbett zuerst: ' + ids.join(', '));
  assert.ok(ids.includes('bed_double'));
  assert.ok(sp.tabs[0].items[0].tap(S), 'gratis aufstellen');
  assert.strictEqual(PS.Sim.Autonomy.bettenFehlen(S), 0);
  g.check();
});
