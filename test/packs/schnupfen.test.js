// Tests für das Pack „Schnupfen“ (71): milde Erkältung nach dem Elternentscheid (Tee, Bett, Praxis; kein Fieber).
// Selten (Abstände je Figur und Haushalt, Jahreszeit), nie Babys und Gäste, Elternschalter, alle Heilwege
// (Tee vom Kind, Tee aus der Hand, Teekanne, Sofa mit Decke, Bett, Kuscheln, Praxis, Tee bringen), Dauer,
// Spielstand, Bilder.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'schnupfen', COND = 'schnupfen:schniefig';
const T_KANNE = 'schnupfen:teekanne', T_TASSE = 'schnupfen:tasse', TEE = 'schnupfen:tee';
const plain = (x) => JSON.parse(JSON.stringify(x));   // Werte aus dem Spiel-Kontext (anderes Realm) vergleichbar machen

function spiel(opts) {
  const g = H.game(Object.assign({ packs: [ID], seed: 3 }, opts || {}));
  const ev = { start: [], end: [], used: [] };
  g.PS.on('conditionStart', (e) => { if (e.id === COND) ev.start.push([e.c.id, g.PS.Cal.day(g.S), g.PS.Cal.season(g.S)]); });
  g.PS.on('conditionEnd', (e) => { if (e.id === COND) ev.end.push([e.c.id, e.reason]); });
  g.PS.on('itemUsed', (e) => ev.used.push([e.c.id, e.item, e.fromUser]));
  g.ev = ev;
  g.c = (id) => g.PS.Sim.findChar(g.S, id);
  g.api = g.PS.Packs.api(ID);
  g.krank = (c) => g.PS.Life.hasCondition(g.S, c, COND);
  return g;
}
// Spielzeit fortschreiben und Figuren festhalten (wie nach einem Befehl des Kindes: sie warten)
function laufen(g, sec, halten) {
  for (let i = 0, n = Math.round(sec / 0.1); i < n; i++) {
    for (const c of halten || []) c.cmdT = 0;
    g.PS.Sim.update(g.S, 0.1);
  }
}
// Morgen eines Spieltags (wie PS.Time.sync bei clock über 0)
function morgen(g, day) {
  g.S.day = day;
  g.PS.emit('dayStart', { S: g.S, day, weekday: day % 7, workday: day % 7 < 5 });
}
const kanne = (g) => g.S.objects.find((o) => o.type === T_KANNE);
const dropObj = (PS, S, o, x, y) => { PS.Sim.Cmd.pickObj(S, o); PS.Sim.Cmd.holdObj(S, o, x, y); PS.Sim.Cmd.dropObj(S, o, x, y); };
const dropChar = (PS, S, c, x, y) => { PS.Sim.Cmd.pickUp(S, c); PS.Sim.Cmd.hold(S, c, x, y); PS.Sim.Cmd.drop(S, c, x, y); };
// Tiere in den Garten (ein Tier unter dem Loslasspunkt ginge vor: Streicheln)
function wegMitTieren(g) { for (const p of g.PS.Pets.list(g.S)) { p.level = 0; p.x = 520; p.route = []; } }
// Spielzeit seit Beginn vorstellen (die Figur ist schon länger schniefig)
function aelter(g, c, sec) { g.S.ext[ID].beginn[c.id] -= sec; }

// ---------------------------------------------------------------------------
test('Registrierung: Zustand mild und kurz, nie Babys, Teekanne steht auf dem Herd, Elternschalter Standard selten', () => {
  const g = spiel();
  const { PS, S } = g;
  assert.deepStrictEqual(plain(PS.Packs.errors()), []);
  const d = PS.R.conditions[COND];
  assert.ok(d.dauerMax > 0 && d.dauerMax <= PS.LIMITS.conditionMaxSeconds, 'höchstens ein Spieltag');
  assert.ok(d.stages.indexOf('baby') < 0 && d.stages.indexOf('kleinkind') >= 0);
  assert.strictEqual(d.mood.face, 'neutral', 'nie traurig');
  assert.ok(d.cures.some((cu) => cu.itemTag === 'tee') && d.cures.some((cu) => cu.objTag === 'bett'));
  assert.ok(!d.needMods || Object.values(d.needMods).every((f) => f >= 1 && f <= 1.5), 'nur etwas müder');
  assert.strictEqual(PS.Settings.get(ID, 'haeufigkeit'), 'selten');
  assert.strictEqual(g.api.haeufigkeit(), 'selten');
  const k = kanne(g), herd = PS.Sim.findObj(S, 'herd');
  assert.ok(k && herd && k.x >= herd.x && k.x + PS.R.types[T_KANNE].w <= herd.x + PS.R.types.stove.w, 'auf dem Herd');
  assert.strictEqual(PS.R.types[T_KANNE].wall, PS.R.types.stove.h, 'steht oben auf dem Herd');
  // mit allen Packs hat sie auch Platz
  const all = H.game({ packs: 'all', seed: 2, art: false });
  assert.ok(all.S.objects.some((o) => o.type === T_KANNE && o.loc === 'zuhause'), 'Teekanne auch mit allen Packs');
});

test('Selten: höchstens einmal je Figur in 14 Spieltagen, im Haushalt alle 3 Tage, nie im Sommer und am Anfang', () => {
  const g = spiel({ seed: 11 });
  const { PS, S } = g;
  for (const st of ['kleinkind', 'teen', 'senior']) assert.ok(PS.Life.spawn(S, { stage: st, look: {} }));
  // ungünstigster Fall: jeder darf-Wurf trifft
  assert.ok(PS.Packs.tune(ID, { chanceHerbst: 1, chanceWinter: 1, chanceFruehling: 1 }));
  for (let day = 1; day <= 4 * 32; day++) {
    morgen(g, day);
    for (const c of S.chars) if (g.krank(c)) g.api.heilen(S, c);
  }
  const starts = g.ev.start;
  assert.ok(starts.length >= 10, 'es gibt überhaupt Schnupfen: ' + starts.length);
  const je = {};
  let vorher = -99;
  for (const [id, day, season] of starts) {
    assert.ok(day >= 2, 'nicht in den ersten Spieltagen: Tag ' + day);
    assert.notStrictEqual(season, 'sommer', 'nie im Sommer (Tag ' + day + ')');
    assert.ok(day - vorher >= 3, 'Haushalt: ' + vorher + ' → ' + day);
    vorher = day;
    if (je[id] != null) assert.ok(day - je[id] >= 14, id + ': ' + je[id] + ' → ' + day);
    je[id] = day;
  }
});

test('Selten mit Standardwerten: Herbst und Winter öfter als Frühling, Sommer nie, im Mittel weit unter 1 je 14 Tage', () => {
  const g = spiel({ seed: 5 });
  const { S } = g;
  const tage = 32 * 60;   // 60 Spieljahre
  for (let day = 1; day <= tage; day++) {
    morgen(g, day);
    for (const c of S.chars) if (g.krank(c)) g.api.heilen(S, c);
  }
  const n = { fruehling: 0, sommer: 0, herbst: 0, winter: 0 };
  for (const [, , season] of g.ev.start) n[season]++;
  assert.strictEqual(n.sommer, 0);
  assert.ok(n.winter > 2 * n.fruehling && n.herbst > n.fruehling, JSON.stringify(n));
  const jeFigur14 = (g.ev.start.length / S.chars.length) / (tage / 14);
  assert.ok(jeFigur14 > 0.05 && jeFigur14 < 0.5, 'je Figur und 14 Tage: ' + jeFigur14.toFixed(3));
});

test('Nie Babys und nie Gäste; nicht ansteckend', () => {
  const g = spiel({ seed: 4 });
  const { PS, S } = g;
  const baby = PS.Life.spawn(S, { stage: 'baby', look: {} });
  const gast = PS.Life.spawn(S, { stage: 'kind', look: {}, home: null });
  assert.ok(baby && gast && PS.Life.homeOf(gast) == null);
  assert.strictEqual(g.api.anfangen(S, baby), false, 'Baby nie');
  PS.Packs.tune(ID, { chanceHerbst: 1, chanceWinter: 1, chanceFruehling: 1, figurAbstand: 0, familienAbstand: 0 });
  for (let day = 2; day <= 64; day++) {
    morgen(g, day);
    for (const c of S.chars) if (g.krank(c)) g.api.heilen(S, c);
  }
  const wer = new Set(g.ev.start.map((s) => s[0]));
  assert.ok(!wer.has(baby.id) && !wer.has(gast.id), [...wer].join(','));
  assert.ok(wer.has('kind') && wer.has('mama'));
  // nicht ansteckend: eine schniefige Figur neben anderen, einen halben Spieltag lang
  const g2 = spiel({ seed: 6 });
  assert.ok(g2.api.anfangen(g2.S, g2.c('kind')));
  laufen(g2, 200);
  assert.deepStrictEqual(g2.ev.start.map((s) => s[0]), ['kind']);
});

test('Elternschalter „Nie“: kein Schnupfen mehr, wer ihn hat, ist gleich gesund; „Selten“ wieder an', () => {
  const g = spiel({ seed: 8 });
  const { PS, S } = g;
  const kind = g.c('kind');
  assert.ok(g.api.anfangen(S, kind));
  assert.ok(PS.Settings.set(ID, 'haeufigkeit', 'nie'));
  assert.strictEqual(g.api.haeufigkeit(), 'nie');
  laufen(g, 1.5);
  assert.ok(!g.krank(kind));
  assert.deepStrictEqual(g.ev.end, [['kind', 'geheilt']]);
  assert.strictEqual(g.api.anfangen(S, kind), false);
  PS.Packs.tune(ID, { chanceHerbst: 1, chanceWinter: 1, chanceFruehling: 1 });
  for (let day = 2; day <= 70; day++) morgen(g, day);
  assert.strictEqual(g.ev.start.length, 1, 'nur der eine von vorhin');
  assert.strictEqual(PS.Settings.set(ID, 'haeufigkeit', 'oft'), false, 'nur selten oder nie');
  assert.ok(PS.Settings.set(ID, 'haeufigkeit', 'selten'));
  assert.ok(g.api.anfangen(S, g.c('mama')));
  // Elternmenü: alle gesund
  const eintrag = PS.R.ui.parentMenu.find((e) => e.id === 'schnupfen:gesund');
  assert.strictEqual(eintrag.run(S), 'Alle sind wieder gesund.');
  assert.ok(!g.krank(g.c('mama')));
  assert.strictEqual(eintrag.run(S), 'Gerade hat niemand Schnupfen.');
});

test('Dauer: höchstens ein Spieltag, endet von selbst; etwas müder, nie unter min, nie traurig', () => {
  const g = spiel({ seed: 9 });
  const { PS, S } = g;
  const kind = g.c('kind');
  PS.R.conditions[COND].cures = [];                 // nur für diesen Test: nichts heilt, er muss von selbst enden
  assert.ok(g.api.anfangen(S, kind));
  assert.ok(kind.cond[COND].bis - PS.Sim.gameNow(S) <= 480);
  let traurig = 0;
  for (let t = 0; t < 430; t += 5) {
    laufen(g, 5);
    if (g.krank(kind) && PS.Sim.moodFace(kind) === 'sad') traurig++;
    for (const n of PS.NEEDS) if (typeof kind.needs[n] === 'number') assert.ok(kind.needs[n] >= PS.Sim._internal.needMin(n) - 1e-9, n);
  }
  assert.ok(!g.krank(kind));
  assert.deepStrictEqual(g.ev.end, [['kind', 'vorbei']]);
  assert.strictEqual(traurig, 0, 'nie traurig vom Schnupfen');
});

// ---------------------------------------------------------------------------
// Heilwege
test('Tee vom Kind: Teekanne antippen gießt eine Tasse ein, Tasse auf die Figur ziehen heilt sofort', () => {
  const g = spiel({ seed: 12 });
  const { PS, S } = g;
  const kind = g.c('kind');
  assert.ok(g.api.anfangen(S, kind));
  const k = kanne(g);
  PS.Sim.Cmd.tapObj(S, k);
  const tassen = () => S.objects.filter((o) => o.type === T_TASSE);
  assert.strictEqual(tassen().length, 1, 'eine Tasse');
  PS.Sim.Cmd.tapObj(S, k);
  PS.Sim.Cmd.tapObj(S, k);
  assert.strictEqual(tassen().length, 2, 'höchstens zwei Tassen');
  laufen(g, 1.5, [kind]);
  const tasse = tassen()[0];
  assert.ok(tasse.fallY == null, 'gelandet');
  dropObj(PS, S, tasse, kind.x, kind.y - 10);
  laufen(g, 4, [kind]);
  assert.ok(!g.krank(kind));
  assert.deepStrictEqual(g.ev.end, [['kind', 'geheilt']]);
  assert.deepStrictEqual(g.ev.used, [['kind', TEE, true]]);
  assert.strictEqual(tassen().length, 1, 'die getrunkene Tasse ist weg, die andere steht noch');
  assert.strictEqual(S.ext[ID].geheilt, 1);
});

test('Tee aus der Hand und eine Tasse an der Teekanne (nur Große)', () => {
  const g = spiel({ seed: 13 });
  const { PS, S } = g;
  const kind = g.c('kind'), mama = g.c('mama');
  assert.ok(g.api.anfangen(S, kind) && g.api.anfangen(S, mama));
  assert.ok(PS.Sim.give(S, kind, TEE));
  assert.ok(PS.Sim.useItem(S, kind));
  laufen(g, 3.5, [kind, mama]);
  assert.ok(!g.krank(kind), 'Tee heilt');
  assert.deepStrictEqual(g.ev.used, [['kind', TEE, false]]);
  // Kinder stehen nicht am Herd; Große trinken an der Kanne
  const k = kanne(g);
  assert.strictEqual(PS.Sim.use(S, kind, k), false, 'Kind nicht am Herd');
  assert.ok(PS.Sim.use(S, mama, k));
  laufen(g, 3, [mama]);
  assert.strictEqual(mama.mode, 'use');
  assert.strictEqual(mama.use && PS.Sim.poseName(mama), 'schnupfen:trinken');
  laufen(g, 6, [mama]);
  assert.ok(!g.krank(mama), 'Tasse an der Kanne heilt');
  assert.deepStrictEqual(g.ev.end.map((e) => e[0]), ['kind', 'mama']);
});

test('Sofa mit Kuscheldecke (mind. 20 s) und Bett; das Kind heilt sofort, Decke bleibt beim Ausruhen', () => {
  const g = spiel({ seed: 14 });
  const { PS, S } = g;
  const kind = g.c('kind');
  assert.ok(g.api.anfangen(S, kind));
  const sofa = PS.Sim.findObj(S, 'sofa');
  const ende = [];
  PS.on('objectUseEnd', (e) => { if (e.c === kind) ende.push(e.t); });
  assert.ok(PS.Sim.use(S, kind, sofa, { action: 'schnupfen:ausruhen' }));
  let w = 0;
  while (kind.mode !== 'use' && w < 20) { laufen(g, 0.5, [kind]); w += 0.5; }
  laufen(g, 8, [kind]);
  assert.strictEqual(kind.mode, 'use');
  assert.strictEqual(kind._schnDecke, 'sofa', 'Decke');
  // Bild: Nase und Decke an der sitzenden Figur
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, Object.assign({ loc: 'zuhause' }, H.VIEW));
  PS.Art.drawChar(S, kind);
  assert.ok(cc.sprites.some((n) => /^fig\.zub\.k9\.schnupfen:nase/.test(n)), cc.sprites.join(','));
  assert.ok(cc.sprites.some((n) => /^fig\.rumpf\.b7x5\.schnupfen:decke/.test(n)), cc.sprites.join(','));
  laufen(g, 8, [kind]);
  assert.ok(g.krank(kind), 'noch keine 20 s');
  assert.strictEqual(kind.mode, 'use', 'bleibt sitzen, obwohl das Sofa sonst nach 8 s fertig ist');
  laufen(g, 6, [kind]);
  assert.ok(!g.krank(kind), 'ausgeruht');
  assert.deepStrictEqual(g.ev.end, [['kind', 'geheilt']]);
  assert.ok(ende.length === 1 && ende[0] >= 20, 'mindestens 20 s: ' + ende.join(','));
  // Kind zieht die schniefige Figur aufs Sofa: sofort gesund, die Decke gibt es trotzdem
  laufen(g, 20);
  assert.ok(g.api.anfangen(S, g.c('papa')));
  const papa = g.c('papa'), r = PS.Loc.of(sofa).objRect(sofa);
  wegMitTieren(g);                                   // sonst streichelt papa die Katze, die auf dem Sofa liegt
  dropChar(PS, S, papa, r.x + r.w / 2, r.y + 2);
  laufen(g, 2, [papa]);
  assert.ok(!g.krank(papa), 'sofort');
  assert.strictEqual(papa.mode, 'use');
  assert.strictEqual(papa._schnDecke, 'sofa');
  laufen(g, 12, [papa]);
  assert.ok(!papa._schnDecke, 'nach dem Aufstehen weg');
  // Bett: Kind zieht die Figur hinein
  assert.ok(g.api.anfangen(S, g.c('mama')));
  const bett = PS.Sim.findObj(S, 'doppelbett'), rb = PS.Loc.of(bett).objRect(bett);
  wegMitTieren(g);
  dropChar(PS, S, g.c('mama'), rb.x + rb.w / 2, rb.y + 2);
  laufen(g, 2);
  assert.ok(!g.krank(g.c('mama')));
});

test('Kuscheln heilt: Figur auf die schniefige ziehen (Umarmung des Kerns)', () => {
  const g = spiel({ seed: 15 });
  const { PS, S } = g;
  const kind = g.c('kind'), mama = g.c('mama');
  assert.ok(g.api.anfangen(S, kind));
  laufen(g, 0.5, [kind]);
  dropChar(PS, S, mama, kind.x, kind.y - 10);
  laufen(g, 4, [kind, mama]);
  assert.ok(!g.krank(kind), 'nach der Umarmung gesund');
  assert.deepStrictEqual(g.ev.end, [['kind', 'geheilt']]);
});

test('Selbst: erst nach einer Weile sucht die Figur Tee, Sofa oder Bett (das Kind darf zuerst helfen)', () => {
  const g = spiel({ seed: 16 });
  const { PS, S } = g;
  const kind = g.c('kind'), mama = g.c('mama');
  assert.ok(g.api.anfangen(S, kind) && g.api.anfangen(S, mama));
  const ids = (c) => g.rank(c).map((p) => p.id);
  assert.ok(!ids(kind).includes('schnupfen:ausruhen'), 'nicht sofort');
  aelter(g, kind, 60);
  aelter(g, mama, 60);
  const pk = g.rank(kind).find((p) => p.id === 'schnupfen:ausruhen');
  assert.ok(pk && PS.Sim.findObj(S, pk.target).type !== T_KANNE, 'Kind: Sofa oder Bett, nie der Herd');
  const pm = g.rank(mama).find((p) => p.id === 'schnupfen:ausruhen');
  assert.ok(pm, 'Mama sucht auch');
  PS.Sim.give(S, mama, TEE);
  assert.strictEqual(g.rank(mama).find((p) => p.id === 'schnupfen:ausruhen').target, '@hand', 'Tee aus der Hand zuerst');
  // läuft das Spiel, sind beide bald gesund (spätestens nach dauerMax)
  laufen(g, 120);
  assert.ok(!g.krank(kind) && !g.krank(mama));
  g.check();
});

test('Miteinander: eine große Figur kocht Tee und bringt ihn (auch aus dem Rad), Herzen und Freundschaft', () => {
  const g = spiel({ seed: 17 });
  const { PS, S } = g;
  const kind = g.c('kind'), papa = g.c('papa'), mama = g.c('mama');
  assert.ok(g.api.anfangen(S, kind));
  const act = PS.R.actions['schnupfen:tee_bringen'];
  assert.ok(act.ring.when(S, papa, kind), 'im Rad');
  assert.ok(!act.ring.when(S, kind, papa), 'nicht für Gesunde');
  assert.ok(!g.rank(papa).some((p) => p.id === 'schnupfen:tee_bringen'), 'erst nach einer Weile von selbst');
  aelter(g, kind, 40);
  assert.ok(g.rank(papa).some((p) => p.id === 'schnupfen:tee_bringen' && p.target === 'kind'), 'von selbst');
  const rel0 = PS.Life.rel(S, papa, kind);
  assert.ok(PS.Sim.Autonomy.runAction(S, papa, 'schnupfen:tee_bringen', 'kind', { fromUser: true }));
  let t = 0;
  while (g.krank(kind) && t < 40) { laufen(g, 0.5, [kind, mama]); t += 0.5; }
  assert.ok(!g.krank(kind), 'Tee gebracht und getrunken nach ' + t + ' s');
  assert.deepStrictEqual(g.ev.used.map((u) => u.slice(0, 2)), [['kind', TEE]]);
  assert.ok(PS.Life.rel(S, papa, kind) > rel0, 'Freundschaft');
  assert.strictEqual(papa.item, null);
  // niemand mehr krank: wer Tee in der Hand hat, trinkt ihn selbst
  assert.ok(g.api.anfangen(S, mama));
  aelter(g, mama, 40);
  assert.ok(PS.Sim.Autonomy.runAction(S, papa, 'schnupfen:tee_bringen', 'mama', { fromUser: true }));
  g.api.heilen(S, mama);
  laufen(g, 15, [mama]);
  assert.ok(papa.item !== TEE || papa.mode === 'busy', 'trinkt ihn selbst');
  g.check();
});

test('Praxis in der Stadt (Pack stadt): abhören, Sternpflaster, Tee mit – und gesund', () => {
  const g = spiel({ packs: [ID, 'stadt'], seed: 18 });
  const { PS, S } = g;
  const kind = g.c('kind');
  assert.ok(g.api.anfangen(S, kind));
  const liege = S.objects.find((o) => o.type === 'stadt:liege');
  assert.ok(liege);
  kind.loc = 'stadt'; kind.level = liege.level; kind.x = liege.x + 4; kind.y = PS.Loc.of(liege).floorY(liege.level);
  assert.ok(PS.Sim.use(S, kind, liege));
  laufen(g, 14, [kind]);
  assert.ok(!g.krank(kind), 'in der Praxis gesund geworden');
  assert.deepStrictEqual(g.ev.end, [['kind', 'geheilt']]);
  assert.ok(kind.item === 'stadt:tee' || g.ev.used.some((u) => u[1] === 'stadt:tee'), 'Tee mitbekommen');
});

// ---------------------------------------------------------------------------
test('Spielstand: Schnupfen, Abstände und Zähler bleiben; nach dem Laden endet er trotzdem', () => {
  const g = spiel({ seed: 19 });
  const { PS, S } = g;
  S.day = 30;
  const kind = g.c('kind');
  assert.ok(g.api.anfangen(S, kind));
  const vorher = g.api.daten(S);
  assert.deepStrictEqual([vorher.zuletzt.kind, vorher.letzterTag, vorher.anzahl], [30, 30, 1]);
  g.roundtrip();
  const g2 = g.reload();
  const k2 = g2.PS.Sim.findChar(g2.S, 'kind');
  assert.ok(g2.PS.Life.hasCondition(g2.S, k2, COND), 'noch schniefig');
  assert.deepStrictEqual(plain(g2.PS.Packs.api(ID).daten(g2.S)), plain(vorher));
  assert.ok(k2.cond[COND].bis - g2.PS.Sim.gameNow(g2.S) <= 480);
  // ohne das Pack laden: der Eintrag bleibt unverändert im Datensatz, wirkt nicht; mit dem Pack wieder da
  const g3 = g.reload({ exclude: [ID] });
  assert.ok(!g3.PS.Life.hasCondition(g3.S, g3.PS.Sim.findChar(g3.S, 'kind'), COND), 'wirkt nicht ohne Pack');
  assert.ok(JSON.stringify(g3.PS.Save.serialize(g3.S)).indexOf(COND) >= 0, 'Datensatz bleibt im Spielstand');
  const g4 = g3.reload();
  assert.ok(g4.PS.Life.hasCondition(g4.S, g4.PS.Sim.findChar(g4.S, 'kind'), COND));
  // kaputte Daten werden sauber
  const d = g.PS.Packs.def(ID).save.sanitize({ zuletzt: { a: 'x', b: 3.7 }, letzterTag: 'q', anzahl: -4, beginn: [] });
  assert.deepStrictEqual(plain(d), { zuletzt: { b: 3 }, beginn: {}, letzterTag: null, anzahl: 0, geheilt: 0 });
});

test('Bilder: Nase und Taschentuch beim Niesen (Ton leise, höchstens alle 20 s), Teekanne, Tasse, Tee', () => {
  const g = spiel({ seed: 20 });
  const { PS, S } = g;
  const kind = g.c('kind');
  assert.ok(g.api.anfangen(S, kind));
  const zeichne = () => {
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, Object.assign({ loc: 'zuhause' }, H.VIEW));
    PS.Art.drawChar(S, kind);
    return cc.sprites.join(',');
  };
  assert.match(zeichne(), /fig\.zub\.k9\.schnupfen:nase/);
  kind._schnTuch = S.time + 1;                       // Taschentuch während des Niesens
  assert.match(zeichne(), /fig\.zub\.k9\.schnupfen:tuch/);
  assert.doesNotMatch(zeichne(), /schnupfen:nase/);
  g.api.heilen(S, kind);
  assert.doesNotMatch(zeichne(), /schnupfen:/, 'gesund: keine Nase mehr');
  // Niesen: höchstens alle 20 s (nur dieser Test: nichts heilt, damit er lange schnieft)
  PS.R.conditions[COND].cures = [];
  assert.ok(g.api.anfangen(S, kind));
  const sounds = [];
  PS.hooks.sfx = (name) => { sounds.push([name, PS.Sim.gameNow(S)]); };
  laufen(g, 150, [kind]);
  const niesen = sounds.filter((x) => x[0] === 'schnupfen:cold_sneeze').map((x) => x[1]);
  assert.ok(niesen.length >= 1, 'es niest: ' + niesen.length);
  for (let i = 1; i < niesen.length; i++) assert.ok(niesen[i] - niesen[i - 1] >= 20 - 1e-6, niesen.join(','));
  assert.ok(sounds.some((x) => x[0] === 'schnupfen:cold_sniff'), 'schnieft');
  for (const typ of [T_KANNE, T_TASSE]) {
    const r = g.draw(typ);
    assert.deepStrictEqual(r.missing, [], typ);
    assert.ok(r.sprites.some((n) => n.indexOf(typ) === 0), typ + ': ' + r.sprites.join(','));
  }
});

// hd-8: Ein Kind, das heute daheim bleibt, läuft oft herum. Wer ihm Tee bringt, geht hinterher (höchstens dreimal)
// statt ihn gleich selbst zu trinken.
test('hd-8 Tee bringen: das Kind ist weitergelaufen → hinterher, der Tee kommt an', () => {
  const g = spiel({ seed: 17 });
  const { PS, S } = g;
  const kind = g.c('kind'), papa = g.c('papa'), mama = g.c('mama');
  assert.ok(g.api.anfangen(S, kind));
  aelter(g, kind, 40);
  assert.ok(PS.Sim.Autonomy.runAction(S, papa, 'schnupfen:tee_bringen', 'kind', { fromUser: true }));
  // Tee aufgießen abwarten, dann ist Papa unterwegs zum Kind: das Kind springt ans andere Ende des Hauses
  let t = 0;
  while (!(papa.goal && papa.goal.phase === 2) && t < 20) { laufen(g, 0.5, [kind, mama]); t += 0.5; }
  assert.ok(papa.goal && papa.goal.phase === 2 && papa.item === TEE, 'bringt den Tee');
  const L = PS.Loc.of(kind);
  const weit = papa.goal && Math.abs(L.clampX(kind.level, 20) - papa.x) > Math.abs(L.clampX(kind.level, 480) - papa.x) ? 20 : 480;
  Object.assign(kind, { x: L.clampX(kind.level, weit), route: [], goal: null, mode: 'idle' });
  t = 0;
  while (g.krank(kind) && t < 60) { laufen(g, 0.5, [kind, mama]); t += 0.5; }
  assert.ok(!g.krank(kind), 'Tee kam trotzdem an (' + t + ' s)');
  assert.deepStrictEqual(g.ev.used.map((u) => u.slice(0, 2)), [['kind', TEE]], 'das Kind trinkt ihn, nicht Papa');
  g.check();
});
