// Tests für den Zug des Packs bahnhof, Welle B (Lücken zug-1 … zug-11 der Untersuchung „Zug einsteigen“):
// Ziel gehört dem Zug, Zieltafel als Landkarte im Zug-Gewand, Fahrgäste reisen mit dem Zug, Ankunft im Bild,
// Ziehen auf Wartende, Warten an der Tür, Tiere, Ablage-Hinweis beim Tragen, Antippen mit ausgewählter Figur,
// Rückfahrkarte. Die Finger kommen ohne DOM über PS.UI.input.down/move/up (logische Bildschirmkoordinaten).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'bahnhof';
const T = (n) => ID + ':' + n;
const VIEW = { viewW: 352, H: 216, extra: 0, scale: 1, offX: 0, offY: 0 };
const plain = (x) => JSON.parse(JSON.stringify(x));

// Spiel mit drei Zielen (zuhause, zoo, strand), Ansicht am Bahnhof wie ein Tablet (logisch, scale 1)
function welt(seed) {
  const g = H.game({ packs: [ID, 'strand', 'zoo'], seed: seed || 1 });
  const PS = g.PS;
  Object.assign(PS.view, VIEW);
  PS.UI.reset();
  PS.UI.showLocation(ID, { instant: true });
  const A = PS.Packs.api(ID);
  const log = [];
  const t = () => g.S.time.toFixed(1);
  PS.on(T('abfahrt'), (e) => log.push(t() + ' ab ' + e.ziel + ' [' + e.ids.concat(e.tiere || []).join('+') + ']'));
  PS.on(T('angekommen'), (e) => log.push(t() + ' an ' + e.c.id + '>' + e.ziel));
  return { g, PS, S: g.S, A, K: A._, log, zug: A.zug(g.S) };
}
const figur = (w, id) => w.PS.Sim.findChar(w.S, id);
// Figur ohne Weg an den Bahnhof stellen
function hin(w, c, x) {
  Object.assign(c, { loc: ID, level: 0, x, y: 190, mode: 'idle', route: [], goal: null, cmdT: 99 });
  return c;
}
const tap = (PS, x, y) => { PS.UI.input.down(x, y); PS.UI.input.up(x, y); };
function drag(PS, from, to, steps) {
  PS.UI.input.down(from[0], from[1]);
  const n = steps || 8;
  for (let i = 1; i <= n; i++) PS.UI.input.move(from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n);
  PS.UI.input.up(to[0], to[1]);
}
const greif = (PS, e) => {
  const b = e.species ? PS.Pets.box(e) : PS.Art.charBox(e);
  return [(b.x0 + b.x1) / 2 - PS.view.camX, (b.y0 + b.y1) / 2 + (PS.view.extra || 0)];
};
// Tür des Zuges auf dem Bildschirm (dorthin zieht das Kind)
function tuer(w, dx) {
  const r = w.PS.Loc.of(w.zug).objRect(w.zug);
  return [r.x + (dx == null ? 75 : dx) - w.PS.view.camX, r.y + 14];
}
// Kachel der offenen Zieltafel antippen (per Finger geöffnet zählen Kacheln erst nach 0,4 s)
function kachel(w, id) {
  w.PS.UI.update(0.45);
  const ziele = w.K.tafelLetzte().ziele, i = ziele.indexOf(id), p = w.PS.UI.layout().panel;
  assert.ok(p && i >= 0 && i < p.per, 'Kachel ' + id + ' auf Seite 0: ' + ziele.join(','));
  tap(w.PS, p.tilesX + (i % p.cols) * 50 + 24, p.tileY + Math.floor(i / p.cols) * 46 + 22);
}
const offen = (w) => w.PS.UI.panel.isOpen(T('ziele'));
// laufen lassen, bis cond() gilt (höchstens sek Sekunden)
function bis(w, cond, sek) {
  for (let i = 0; i < (sek || 60) * 10 && !cond(); i++) w.g.run(0.1);
  return cond();
}
const imBild = (PS, e) => e.x >= PS.view.camX + 4 && e.x <= PS.view.camX + PS.view.viewW - 4;

test('zug-2/zug-11: Figur auf den Zug ziehen öffnet sofort die Zieltafel (Landkarten-Kacheln, Zuhause zuerst, ' +
  'Ziel gelb mit Kopf der Figur); Kachel antippen bringt sie dorthin, ins Bild (zug-4)', () => {
  const w = welt(1);
  const { PS, S, A, K } = w;
  const mama = hin(w, figur(w, 'mama'), 120);
  assert.strictEqual(A.zielJetzt(S), 'zuhause');
  drag(PS, greif(PS, mama), tuer(w));
  assert.ok(offen(w), 'Zieltafel offen');
  assert.strictEqual(mama._bahnhof.einsteigen, w.zug.id, 'Mama steigt ein');
  const L = K.tafelLetzte();
  assert.deepStrictEqual(plain(L.ziele), ['zuhause', 'zoo', 'strand'], 'Reihenfolge der Landkarte, Zuhause zuerst, kein Bahnhof');
  assert.deepStrictEqual(plain(L.ziele), plain(PS.UI.karte().tiles.map((x) => x.main).filter((m) => m !== ID)));
  assert.strictEqual(L.info.fahrer, 'mama');
  // Zeichnen: Landkarten-Kacheln (Ortsbilder), gelber Rahmen nur um das Ziel des Zuges (erste Kachel), Kopf im Abzeichen
  const cc = PS.Debug.countingContext({ log: true, sprites: true });
  PS.Art.begin(cc, PS.view);
  PS.UI.draw(cc, S, PS.view);
  assert.strictEqual(cc.counts.nan, 0);
  const p = PS.UI.layout().panel;
  const gelb = cc.log.filter((l) => /,#f7d354,/.test(l)).map((l) => l.split(',').map(Number));
  assert.ok(gelb.length >= 4, 'gelber Rahmen');
  assert.ok(gelb.every((r) => r[0] >= p.tilesX - 1 && r[0] < p.tilesX + 48 && r[1] >= p.tileY - 1 && r[1] < p.tileY + 44),
    'gelb nur um die Kachel des Ziels');
  assert.ok(cc.sprites.some((n) => /^ui\.ort\.|^icon\./.test(n)), 'Ortsbilder: ' + cc.sprites.join(','));
  assert.ok(cc.sprites.filter((n) => /^fig\.kopf\./.test(n)).length >= 3, 'Köpfe (wer dort ist, wer einsteigt)');
  // Zoo antippen: Ziel des Zuges, Tafel zu, Mama fährt hin; nach der Zugfahrt ist die Ansicht dort und Mama im Bild
  kachel(w, 'zoo');
  assert.ok(!offen(w), 'Tafel zu');
  assert.strictEqual(A.zielJetzt(S), 'zoo');
  assert.ok(bis(w, () => PS.UI.mode() === T('reise'), 30), 'Zugfahrt beginnt');
  assert.ok(bis(w, () => !PS.UI.mode(), 20), 'Zugfahrt endet');
  w.g.run(0.5);
  assert.strictEqual(mama.loc, 'zoo', w.log.join(' / '));
  assert.strictEqual(PS.view.loc, 'zoo');
  assert.ok(imBild(PS, mama), 'Mama im Bild: x=' + mama.x + ' cam ' + PS.view.camX);
  w.g.check();
});

test('zug-1: Ziel nach dem Einsteigen ändern: Zugfahrt, Ansicht und Ankunft am neuen Ziel', () => {
  const w = welt(3);
  const { PS, S, A } = w;
  const mama = hin(w, figur(w, 'mama'), 120);
  A.zielSetzen(S, 'zoo', true);
  assert.ok(A.einsteigen(S, mama, { vomKind: true }));
  assert.ok(bis(w, () => mama.mode === 'travel' && mama.travel.phase === 'away', 20), 'Mama sitzt im Zug');
  assert.strictEqual(mama.travel.to, 'zoo');
  assert.ok(A.zielSetzen(S, 'strand', true), 'Kind wählt danach den Strand');
  assert.ok(bis(w, () => mama.loc !== ID && mama.mode !== 'travel', 40));
  assert.strictEqual(mama.loc, 'strand', w.log.join(' / '));
  assert.ok(w.log.some((l) => / ab strand \[mama\]/.test(l)) && w.log.some((l) => / an mama>strand/.test(l)), w.log.join(' / '));
  bis(w, () => !PS.UI.mode(), 10);
  assert.strictEqual(PS.view.loc, 'strand');
});

test('zug-3: Fahrgäste reisen mit dem Zug: wer zuerst einsteigt, kommt nicht vor der Abfahrt an; Ankunft zum Ende ' +
  'der Zugfahrt', () => {
  const w = welt(7);
  const { S, A, K, log } = w;
  const [mama, kind] = ['mama', 'kind'].map((id) => hin(w, figur(w, id), id === 'mama' ? 120 : 150));
  A.zielSetzen(S, 'strand', true);
  assert.ok(A.einsteigen(S, mama, { vomKind: true }));
  w.g.run(4);
  assert.ok(A.einsteigen(S, kind, { vomKind: true }));
  // Mama sitzt längst im Zug; ihre Reiseuhr steht, solange der Zug hält
  w.g.run(2);
  assert.ok(K.imZug(mama, w.zug) && mama.travel.t === 0, 'Mama wartet im Zug: t=' + (mama.travel && mama.travel.t));
  assert.ok(bis(w, () => mama.loc === 'strand' && kind.loc === 'strand', 60), log.join(' / '));
  const ab = log.findIndex((l) => / ab strand \[mama\+kind\]/.test(l));
  const an = log.findIndex((l) => / an mama>strand/.test(l));
  assert.ok(ab >= 0 && an > ab, 'beide fahren mit demselben Zug, Ankunft nach der Abfahrt: ' + log.join(' / '));
  const dt = parseFloat(log[an]) - parseFloat(log[ab]);
  assert.ok(dt > 6 && dt <= K.dauer(), 'Ankunft zum Ende der Zugfahrt: ' + dt.toFixed(1));
});

test('zug-4: nach der Zugfahrt steht die angekommene Figur im Bild, auch nach dem Zurück-Pfeil', () => {
  for (const [ziel, frueh] of [['zoo', false], ['strand', false], ['zuhause', false], ['zoo', true]]) {
    const w = welt(5);
    const { PS, S, A } = w;
    const mama = hin(w, figur(w, 'mama'), 240);
    A.zielSetzen(S, ziel, true);
    A.einsteigen(S, mama, { vomKind: true });
    assert.ok(bis(w, () => PS.UI.mode() === T('reise'), 30), ziel + ': Zugfahrt');
    if (frueh) { w.g.run(1.5); PS.UI.popMode(); }   // Zurück-Pfeil: sofort am Ziel
    assert.ok(bis(w, () => !PS.UI.mode() && mama.loc === ziel && mama.mode !== 'travel', 20), ziel + ': angekommen');
    w.g.run(0.2);
    assert.strictEqual(PS.view.loc, ziel);
    assert.ok(imBild(PS, mama), ziel + (frueh ? ' (früh)' : '') + ': x=' + mama.x + ' cam ' + PS.view.camX + '..' +
      (PS.view.camX + PS.view.viewW));
  }
});

test('zug-5: Figur oder Tier auf jemanden ziehen, der auf den Zug wartet: steigt mit ein statt zu umarmen', () => {
  const w = welt(13);
  const { PS, S, A, zug } = w;
  const [mama, kind] = ['mama', 'kind'].map((id) => hin(w, figur(w, id), id === 'mama' ? 120 : 150));
  const katze = PS.Pets.list(S)[0];
  Object.assign(katze, { loc: ID, level: 0, x: 100, y: 190, mode: 'sit', route: [] });
  zug.state.phase = A.PHASE.AB; zug.state.pt = 0;   // fährt gerade ab
  drag(PS, greif(PS, mama), tuer(w));
  PS.UI.panel.close();
  w.g.run(2);
  assert.strictEqual(mama._bahnhof.einsteigen, zug.id);
  // Kind genau auf Mama fallen lassen (früher: Umarmung, das Kind blieb am Bahnhof)
  const hugs = [];
  PS.on('uiModeEnter', (e) => hugs.push(e.id));
  drag(PS, greif(PS, kind), greif(PS, mama));
  assert.strictEqual(kind._bahnhof && kind._bahnhof.einsteigen, zug.id, 'Kind steigt mit ein');
  assert.ok(!kind.dropAct, 'keine Umarmung');
  assert.ok(offen(w), 'Zieltafel');
  PS.UI.panel.close();
  drag(PS, greif(PS, katze), greif(PS, mama));
  assert.ok(katze._bahnhof && katze._bahnhof.einsteigen === zug.id, 'Katze steigt mit ein');
  PS.UI.panel.close();
  assert.ok(bis(w, () => [mama, kind, katze].every((e) => e.loc === 'zuhause' && e.mode !== 'travel'), 90),
    'alle drei kommen zuhause an: ' + w.log.join(' / ') + ' | ' + [mama, kind, katze].map((e) => e.id + '@' + e.loc + ':' + e.mode));
  assert.ok(w.log.some((l) => / ab zuhause \[mama\+kind\+katze\]/.test(l)), 'ein Zug für alle: ' + w.log.join(' / '));
});

test('zug-6: wer auf den gerufenen Zug wartet, steht neben der Tür und läuft nicht weg (auch hungrig)', () => {
  for (const seed of [30, 31, 32, 33]) {
    const w = welt(seed);
    const { PS, S, A, K, zug } = w;
    const mama = hin(w, figur(w, 'mama'), 200);
    mama.needs.hunger = 25;
    A.zielSetzen(S, 'zoo', true);
    zug.state.phase = A.PHASE.AB; zug.state.pt = 0;
    drag(PS, greif(PS, mama), tuer(w, 30));
    PS.UI.panel.close();
    const zuFuss = [];
    PS.on('travelStart', (e) => { if (e.e === mama && !e.via) zuFuss.push(e.to); });
    assert.ok(bis(w, () => mama.mode === 'busy', 8), 'wartet (busy)');
    assert.strictEqual(mama.busy.action, T('warten'));
    assert.strictEqual(mama.busy.pose, T('zuwinken'), 'winkt dem Zug');
    assert.ok(Math.abs(mama.x - K.tuerX(zug)) >= K.TUER_ABSTAND - 1, 'neben der Tür, nicht davor: ' + mama.x);
    assert.ok(bis(w, () => zug.state.phase === A.PHASE.HALT, 15), 'der gerufene Zug kommt');
    assert.ok(bis(w, () => mama.loc === 'zoo', 40), 'seed ' + seed + ': ' + w.log.join(' / '));
    assert.deepStrictEqual(zuFuss, [], 'nie zu Fuß weg');
  }
  // gerufen fährt er schneller ein
  const w = welt(1);
  const { A, zug } = w;
  zug.state.phase = A.PHASE.WEG; zug.state.pt = 0;
  A.zugRufen(w.S, zug);
  w.g.run(1.6);
  assert.strictEqual(zug.state.phase, A.PHASE.EIN);
  w.g.run(3.1);
  assert.strictEqual(zug.state.phase, A.PHASE.HALT, 'nach 1,5 + 3 s steht er');
});

test('zug-7: Tier auf den Zug, während er weg ist: er kommt, das Tier steigt ein und fährt (Zugfahrt auch allein)', () => {
  const w = welt(22);
  const { PS, S, A, zug } = w;
  const katze = PS.Pets.list(S)[0];
  Object.assign(katze, { loc: ID, level: 0, x: 100, y: 190, mode: 'sit', route: [] });
  A.zielSetzen(S, 'strand', true);
  zug.state.phase = A.PHASE.WEG; zug.state.pt = 0;
  drag(PS, greif(PS, katze), tuer(w));
  assert.strictEqual(zug.state.ruf, true, 'Zug gerufen');
  assert.ok(katze._bahnhof && katze._bahnhof.einsteigen === zug.id, 'vorgemerkt');
  assert.ok(offen(w), 'Zieltafel auch für Tiere');
  PS.UI.panel.close();
  assert.ok(bis(w, () => PS.UI.mode() === T('reise'), 30), 'Zugfahrt nur mit dem Tier: ' + w.log.join(' / '));
  assert.ok(bis(w, () => katze.loc === 'strand' && katze.mode !== 'travel', 30), 'Katze am Strand: ' + katze.loc);
  assert.ok(w.log.some((l) => / ab strand \[katze\]/.test(l)), w.log.join(' / '));
});

test('zug-8: beim Tragen am Bahnhof kommt der Zug, der Schaffner pfeift, die Türen leuchten; sonst kein Schein', () => {
  const w = welt(1);
  const { PS, S, A, K, zug } = w;
  const mama = hin(w, figur(w, 'mama'), 120);
  const sch = S.objects.find((o) => o.type === T('schaffner'));
  const hook = PS.R.render.find((h) => h.id === T('ablage'));
  assert.ok(hook && hook.loc === ID, 'Hook nur am Bahnhof');
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, PS.view);
  hook.draw(PS.Art, S, { loc: ID });
  assert.strictEqual(cc.counts.fillRect, 0, 'ohne Tragen nichts');
  zug.state.phase = A.PHASE.WEG; zug.state.pt = 0;
  const toene = [];
  const alt = PS.hooks.sfx;
  PS.hooks.sfx = (n, o) => { toene.push(n); return alt(n, o); };
  const [sx, sy] = greif(PS, mama);
  PS.UI.input.down(sx, sy);
  for (let i = 1; i <= 6; i++) PS.UI.input.move(sx + i * 5, sy - i * 3);
  assert.ok(PS.UI.carried(), 'Mama hängt am Finger');
  w.g.run(0.1);
  assert.ok(K.lockt(), 'Ablage-Hinweis an');
  assert.strictEqual(zug.state.ruf, true, 'der Zug wird gerufen');
  assert.ok(sch.state.open > 0 && toene.indexOf(T('whistle')) >= 0, 'Schaffner hebt die Kelle und pfeift');
  cc.reset();
  hook.draw(PS.Art, S, { loc: ID });
  const gleis = cc.counts.fillRect;
  assert.ok(gleis > 0 && cc.counts.alpha > 0 && cc.counts.nan === 0, 'Gleis leuchtet (weicher Schein): ' + gleis);
  w.g.run(5);
  assert.strictEqual(zug.state.phase, A.PHASE.HALT, 'beim Loslassen steht er schon da');
  cc.reset();
  hook.draw(PS.Art, S, { loc: ID });
  assert.strictEqual(cc.counts.fillRect, 2 * gleis, 'beide Türen leuchten');
  // über dem Zug: heller und es funkelt an der Tür
  const [tx, ty] = tuer(w);
  PS.UI.input.move(tx, ty);
  const n0 = S.particles.length;
  w.g.run(0.5);
  assert.ok(K.lockt().ueber && S.particles.length > n0, 'Funkeln über dem Zug');
  PS.UI.input.up(tx, ty);
  w.g.run(0.1);
  assert.strictEqual(K.lockt(), null, 'losgelassen: kein Schein mehr');
  assert.ok(offen(w), 'und die Zieltafel ist offen');
  PS.hooks.sfx = alt;
});

test('zug-9: Zug antippen mit ausgewählter Figur: hupen und Zieltafel, Figur bleibt stehen; erst die Kachel lässt ' +
  'sie einsteigen; ist sie woanders, hupt der Zug trotzdem', () => {
  const w = welt(21);
  const { PS, S, A, zug } = w;
  const mama = hin(w, figur(w, 'mama'), 60);
  PS.Sim.Cmd.select(S, mama);
  const toene = [];
  const alt = PS.hooks.sfx;
  PS.hooks.sfx = (n, o) => { toene.push(n); return alt(n, o); };
  const [tx, ty] = tuer(w, 40);
  tap(PS, tx, ty);
  assert.ok(toene.indexOf(T('train_horn')) >= 0, 'hupt');
  assert.ok(offen(w), 'Zieltafel mit Mamas Kopf');
  assert.strictEqual(w.K.tafelLetzte().info.fahrer, 'mama');
  assert.notStrictEqual(mama.mode, 'walk', 'Mama geht nicht von selbst los');
  // Zumachen heißt nicht fahren (die Wahl des Kindes zählt als Befehl: die Autonomie wartet 8 s wie nach Cmd.use)
  assert.strictEqual(mama.cmdT < 1, true);
  PS.UI.panel.close();
  w.g.run(6);
  assert.strictEqual(mama.loc, ID);
  assert.ok(mama.mode !== 'travel' && !(mama._bahnhof && mama._bahnhof.einsteigen), 'Mama bleibt am Bahnhof');
  // noch einmal antippen und den Zoo wählen: jetzt steigt sie ein
  tap(PS, tx, ty);
  kachel(w, 'zoo');
  assert.strictEqual(mama._bahnhof.einsteigen, zug.id);
  assert.ok(bis(w, () => mama.loc === 'zoo', 60), w.log.join(' / '));
  // ausgewählte Figur woanders, Zug am Bahnhof angetippt: Bild und Ton (früher stumm)
  const w2 = welt(50);
  const m2 = figur(w2, 'mama');
  w2.PS.Sim.Cmd.select(w2.S, m2);
  const t2 = [];
  const alt2 = w2.PS.hooks.sfx;
  w2.PS.hooks.sfx = (n, o) => { t2.push(n); return alt2(n, o); };
  const befohlen = [];
  w2.PS.on('travelStart', (e) => { if (e.e === m2 && e.fromUser) befohlen.push(e.to); });
  tap(w2.PS, ...tuer(w2, 40));
  assert.ok(t2.indexOf(T('train_horn')) >= 0, 'hupt: ' + t2.join(','));
  assert.ok(!offen(w2), 'keine Tafel (Mama ist nicht hier)');
  w2.g.run(5);
  assert.deepStrictEqual(befohlen, [], 'Mama wird nicht geschickt');
  PS.hooks.sfx = alt;
});

test('zug-10: Rückfahrkarte: nach einer Fahrt des Kindes zeigt der Zug nach Hause und bleibt dabei; nach der ' +
  'Heimfahrt wechselt das Ziel wieder je Zug', () => {
  const w = welt(40);
  const { S, A } = w;
  const mama = hin(w, figur(w, 'mama'), 200);
  A.zielSetzen(S, 'zoo', true);
  A.einsteigen(S, mama, { vomKind: true });
  assert.ok(bis(w, () => w.log.some((l) => / ab zoo/.test(l)), 30));
  assert.strictEqual(A.zielJetzt(S), 'zuhause', 'gleich nach der Abfahrt: nach Hause');
  const ziele = [];
  w.PS.on(T('abfahrt'), (e) => ziele.push(e.ziel));
  w.g.run(200);
  assert.ok(ziele.length >= 2 && ziele.every((z) => z === 'zuhause'), 'leere Züge bleiben bei zuhause: ' + ziele.join(','));
  // Heimfahrt (Mama wieder am Bahnhof): danach wechselt das Ziel wieder
  hin(w, mama, 200);
  A.einsteigen(S, mama, { vomKind: true });
  ziele.length = 0;
  assert.ok(bis(w, () => mama.loc === 'zuhause', 120), w.log.join(' / '));
  assert.strictEqual(S.ext[ID].wahl, false);
  w.g.run(200);
  assert.ok(ziele.some((z) => z !== 'zuhause'), 'wieder reihum: ' + ziele.join(','));
});

test('Zieltafel offen: der stehende Zug wartet (höchstens HALT_MAX + 60 s), nach dem Zumachen fährt er ab; ' +
  'nach der Abfahrt geht sie zu', () => {
  const w = welt(2);
  const { PS, S, A, zug } = w;
  const mama = hin(w, figur(w, 'mama'), 120);
  drag(PS, greif(PS, mama), tuer(w));
  assert.ok(offen(w));
  w.g.run(30);
  assert.strictEqual(zug.state.phase, A.PHASE.HALT, 'wartet, solange die Tafel offen ist');
  assert.ok(w.K.imZug(mama, zug), 'Mama sitzt schon drin');
  tap(PS, 4, 4 + 30);   // daneben tippen: Tafel zu
  assert.ok(!offen(w));
  assert.ok(zug.state.abIn >= 3, 'nach dem Zumachen bleibt Zeit für weitere Fahrgäste');
  assert.ok(bis(w, () => zug.state.phase === A.PHASE.AB, 8), 'fährt bald ab');
  assert.ok(bis(w, () => mama.loc === 'zuhause', 30), 'ohne Wahl: zum gelben Ziel (zuhause)');
  // höchstens HALT_MAX + 60 s, dann fährt er doch und die Tafel geht zu
  const w2 = welt(4);
  const m2 = hin(w2, figur(w2, 'mama'), 120);
  drag(w2.PS, greif(w2.PS, m2), tuer(w2));
  w2.g.run(40);
  assert.strictEqual(w2.zug.state.phase, w2.A.PHASE.HALT, 'nach 40 s wartet er noch');
  assert.ok(bis(w2, () => w2.zug.state.phase === w2.A.PHASE.AB, 80), 'fährt nach spätestens 105 s');
  assert.ok(w2.zug.state.pt < 6, 'gerade abgefahren');
  assert.ok(!offen(w2), 'Tafel zu');
  assert.ok(bis(w2, () => m2.loc === 'zuhause', 30), 'Mama fährt mit');
});
