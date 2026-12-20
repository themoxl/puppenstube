// Tests für das Pack „Strand“ (src/packs/45-strand/). Schlank nach Elternwunsch „Gas geben“.
// Die Tests benutzen die Dinge, die newGame am Strand aufstellt (Platzierungen).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const H = require('../helpers/harness');

function spiel(opts) {
  return H.game(Object.assign({ packs: ['strand'], seed: 3 }, opts || {}));
}

// Das aufgestellte Ding am Strand (n-tes seines Typs), Zustand nach Wunsch
function ding(g, type, state, n) {
  const o = g.S.objects.filter((x) => x.type === type && x.loc === 'strand')[n || 0];
  assert.ok(o, type + ' steht am Strand');
  Object.assign(o.state, state || {});
  return o;
}
const tippen = (g, o) => g.PS.Sim.Cmd.tapObj(g.S, o);
const hin = (c, x) => { c.loc = 'strand'; c.level = 0; c.x = x || 250; };
const api = (g) => g.PS.Packs.def('strand').api;

test('Schatzkarte hält das Versteck frei und das große X lässt sich antippen', () => {
  const g = spiel(), { PS, S } = g;
  PS.view.loc = 'strand';
  const flasche = ding(g, 'strand:flaschenpost'), tr = ding(g, 'strand:schatztruhe');
  const spur = PS.R.render.find((o) => o.id === 'strand:schatzspur');
  const cc = PS.Debug.countingContext();
  for (let k = 0; k < 15; k++) {
    flasche.state.da = 1;
    tippen(g, flasche);
    const r = PS.Loc.of(tr).objRect(tr);
    assert.strictEqual(PS.UI.hitWorld(tr.x + 6, 162).e, tr);
    assert.ok(S.objects.filter((o) => o.loc === 'strand' && o !== tr)
      .map((o) => PS.Loc.of(o).objRect(o))
      .every((a) => a.y + a.h < 176 || a.x + a.w <= r.x || a.x >= r.x + r.w));
    S.time++;
    PS.Art.begin(cc, H.VIEW);
    spur.draw(PS.Art, S);
    assert.ok(cc.counts.fillRect > 0 && !cc.counts.nan);
    tippen(g, tr);
    tippen(g, tr);
    assert.strictEqual(tr.state.phase, 3);
    cc.reset();
    spur.draw(PS.Art, S);
    assert.strictEqual(cc.counts.fillRect, 0);
  }
});

// Kleines Pack-Gerüst als Datei (Geld-Anbieter, Fahrzeug-API)
function mitPack(code, fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-strand-'));
  const datei = path.join(dir, '90-testpack.js');
  fs.writeFileSync(datei, '(function (PS) {' + code + '})(globalThis.PS = globalThis.PS || {});');
  try { fn(datei); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

test('Pack aktiviert: Ort, Platzierungen, Töne, Symbole, kein eigener Ausflugsschalter', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Packs.has('strand'));
  assert.strictEqual(PS.Packs.errors().length, 0);
  assert.strictEqual(PS.R.locations.strand.width, 560);
  assert.strictEqual(g.S.objects.filter((o) => o.loc === 'strand').length, 17, 'alle Platzierungen stehen');
  for (const n of ['beach_gull', 'beach_crab', 'beach_treasure', 'beach_splash', 'beach_bell', 'beach_shell', 'beach_bottle', 'beach_light']) {
    assert.ok(PS.audio.has('strand:' + n), n);
  }
  assert.ok(PS.R.loops['strand:beach_wave']);
  for (const ic of [PS.R.locations.strand.icon, PS.R.icons['strand:muschel']]) assert.ok(ic.rows.length === 7 && ic.rows.every((r) => r.length === 7));
  assert.ok(!(PS.Packs.def('strand').ui && PS.Packs.def('strand').ui.settings), 'Ausflüge schaltet der Kern');
  const arten = g.S.objects.filter((o) => o.type === 'strand:muschel').map((o) => o.state.art);
  assert.strictEqual(arten.join(), '0,2,4', 'drei verschiedene Muscheln zum Start');
});

test('Sandburg: jedes Tippen ein Turm (höchstens 5), nur die Welle macht sie flach', () => {
  const g = spiel();
  const burg = ding(g, 'strand:sandburg', { tuerme: 1 });
  const welle = ding(g, 'strand:welle'), krebs = ding(g, 'strand:krebs');
  for (let i = 0; i < 6; i++) tippen(g, burg);
  assert.strictEqual(burg.state.tuerme, 5);
  g.run(30);
  assert.strictEqual(burg.state.tuerme, 5, 'von selbst fällt nichts um');
  tippen(g, welle);
  assert.strictEqual(burg.state.tuerme, 0);
  assert.ok(burg.state.flach > 0 && welle.state.rollen > 0 && krebs.state.flink > 0);
  tippen(g, burg);
  assert.strictEqual(burg.state.tuerme, 1);
  g.check();
});

test('Familie schwimmt zu acht im Meer, bleibt einzeln erreichbar und kehrt ans Ufer zurück', () => {
  const g = spiel({ strict: true }), { PS, S } = g;
  PS.UI.showLocation('strand', { instant: true });
  const o = ding(g, 'strand:welle'), u = PS.TYPES[o.type].use;
  assert.strictEqual(u.slots.length, 8);
  const familie = ['mama', 'papa', 'kind'].map(id => PS.Sim.findChar(S, id));
  for (const stage of ['kleinkind', 'teen', 'erwachsen', 'kind', 'senior']) {
    familie.push(PS.Life.spawn(S, { stage }, { loc: 'strand', x: 450, level: 0 }));
  }
  familie.forEach((c, i) => {
    hin(c, o.x + u.slots[i]);
    c.y = 190;
    c.needs.fun = 20;
    assert.ok(PS.Sim.Cmd.use(S, c, o));
  });
  g.run(6);
  const x = familie.map(c => c.x);
  assert.strictEqual(new Set(familie.map(c => c.y)).size, 2);
  for (const c of familie) {
    assert.strictEqual(c.use.pose, 'strand:baden');
    assert.ok(c.y < 172 && c.x >= 258 && c.x <= 488);
    assert.strictEqual(PS.UI.hitWorld(c.x, c.y - 12).e, c, 'Schwimmer einzeln antippbar');
    assert.ok(c.needs.fun > 20);
  }
  const r = g.draw('state', { view: { loc: 'strand', camX: 185 }, log: true });
  assert.ok(bilderIm(r.log).filter(b => b.startsWith('pose.strand:baden.over.')).length >= 8);
  g.check();
  g.run(4);
  familie.forEach((c, i) => assert.ok(Math.abs(c.x - x[i]) > 25, 'schwimmt quer zur Küste'));
  g.run(6.6);
  familie.forEach((c, i) => {
    assert.ok(!c.use && c.y === 190);
    assert.strictEqual(c.x, o.x + u.slots[i]);
  });
  assert.ok(!o.occ.some(Boolean));
  g.check();
});

test('Meer zwischen Bojen ist antippbar, schont Sandburgen und gibt Plätze beim Abbruch frei', () => {
  const g = spiel(), { PS, S } = g;
  PS.UI.showLocation('strand', { instant: true });
  const welle = ding(g, 'strand:welle'), burg = ding(g, 'strand:sandburg', { tuerme: 3 });
  for (const [x, y] of [[267, 133], [371, 149], [479, 162]]) {
    assert.strictEqual(PS.UI.hitWorld(x, y).e, welle);
    PS.Sim.Cmd.tapObj(S, welle, x, y);
    assert.strictEqual(burg.state.tuerme, 3);
    assert.ok(S.particles.some(p => p.kind === 'strand:tropfen' && p.loc === 'strand'));
  }
  const c = PS.Sim.findChar(S, 'kind');
  hin(c, 446);
  assert.ok(PS.Sim.Cmd.use(S, c, welle));
  g.run(6);
  assert.ok(c.y < 172);
  PS.Sim.Cmd.goto(S, c, 0, 330);
  assert.ok(!welle.occ.includes(c.id) && c.x >= welle.x && c.y === 190);
  g.check();
});

test('Schatzsuche: Flaschenpost → X im Sand → ausgraben → Truhe öffnen; neue Flasche später', () => {
  const g = spiel();
  const flasche = ding(g, 'strand:flaschenpost'), truhe = ding(g, 'strand:schatztruhe');
  const d = api(g).daten(g.S);
  assert.strictEqual(truhe.state.phase, 0, 'zum Start ist kein Schatz versteckt');
  tippen(g, flasche);
  assert.strictEqual(flasche.state.da, 0);
  assert.strictEqual(truhe.state.phase, 1);
  assert.ok(truhe.x >= 170 && truhe.x <= 392);
  assert.strictEqual(d.karten, 1);
  assert.strictEqual(api(g).flaschenpost(g.S), false, 'keine neue Flasche, solange die Suche läuft');
  tippen(g, truhe);
  assert.strictEqual(truhe.state.phase, 2);
  tippen(g, truhe);
  assert.strictEqual(truhe.state.phase, 3);
  assert.strictEqual(d.schaetze, 1);
  tippen(g, truhe);
  assert.strictEqual(truhe.state.phase, 3);
  assert.strictEqual(g.PS.Wallet.balance(g.S), 0, 'ohne Geld-Pack: nichts kaputt, nichts negativ');
  const tick = g.PS.Packs.def('strand').tickSlow;
  for (let i = 0; i <= api(g)._tune.flascheSek; i++) tick(g.S);
  assert.strictEqual(flasche.state.da, 1);
  g.check();
});

test('Muscheln: Sticker sammeln, Brett zeigt sie, weggesammelte spülen als fehlende Art wieder an', () => {
  const g = spiel();
  const m = ding(g, 'strand:muschel', { art: 4 });
  tippen(g, ding(g, 'strand:muschelbrett'));
  tippen(g, m);
  assert.strictEqual(m.state.da, 0);
  assert.deepStrictEqual(Array.from(api(g).muscheln(g.S)), [false, false, false, false, true, false]);
  tippen(g, m);                                                   // jetzt nur Sand
  assert.strictEqual(api(g).daten(g.S).gefunden, 16);
  const tick = g.PS.Packs.def('strand').tickSlow;
  for (let i = 0; i <= api(g)._tune.muschelSek; i++) tick(g.S);
  assert.strictEqual(m.state.da, 1);
  assert.notStrictEqual(m.state.art, 4, 'eine noch fehlende Art spült an');
  g.check();
});

// QA: das Album ruft draw(x, y, grau); die Muschel-Sticker erwarteten (A, x, y), warfen und schickten den Strand
// in Quarantäne (alles graue Kästen)
test('Album-Sticker: grau und bunt im Album gemalt, im 16er-Feld, ohne Fehler und ohne Quarantäne', () => {
  const g = spiel({ packs: ['strand', 'album'] });
  const PS = g.PS, al = PS.Packs.api('album');
  const ids = al.sticker().filter((id) => id.indexOf('strand:') === 0);
  assert.strictEqual(ids.length, 7, '6 Muscheln und der Schatz');
  const cc = PS.Debug.countingContext({ log: true });
  PS.Art.begin(cc, { camX: 0, viewW: 352, H: 216, extra: 0 });
  for (let k = 0; k < 3; k++) {                                   // dreimal: so oft, wie es für die Quarantäne braucht
    for (const id of ids) {
      for (const grau of [true, false]) {
        cc.reset();
        al.zeichneSticker(id, 40, 20, grau);
        assert.ok(cc.counts.fillRect > 1 && cc.counts.nan === 0, id);
        for (const z of cc.log) {
          const [x, y, w, h] = z.split(',').map(Number);
          assert.ok(x >= 40 && y >= 20 && x + w <= 56 && y + h <= 36, id + ' bleibt im Feld: ' + z);
        }
      }
    }
  }
  tippen(g, ding(g, 'strand:muschel', { da: 1, art: 1 }));
  assert.ok(al.hat(g.S, 'strand:muschel1'), 'gefundene Muschel klebt im Album');
  assert.strictEqual(PS.Packs.errors().length, 0);
  assert.ok(!PS.Packs.blocked('strand'));
});

test('Antippen: Strandkorb, Tretboot, Leuchtturm, Strandbude, Krebs, Laterne, Lampe reagieren', () => {
  const g = spiel();
  const korb = ding(g, 'strand:strandkorb'), boot = ding(g, 'strand:tretboot'), turm = ding(g, 'strand:leuchtturm');
  const bude = ding(g, 'strand:strandbude'), krebs = ding(g, 'strand:krebs'), lat = ding(g, 'strand:laterne');
  const lampe = ding(g, 'strand:deckenlampe');
  tippen(g, korb); assert.strictEqual(korb.state.on, true);
  tippen(g, korb); assert.strictEqual(korb.state.on, false);
  tippen(g, boot); assert.strictEqual(boot.state.v, 1);
  tippen(g, turm); assert.strictEqual(turm.state.licht, 8);
  const sorten = [];
  for (let i = 0; i < 4; i++) { tippen(g, bude); sorten.push(bude.state.sorte); }
  assert.deepStrictEqual(sorten, [1, 2, 3, 0], 'Durchwechseln: Erdbeer, Vanille, Schoko, Pommes');
  tippen(g, krebs); assert.ok(krebs.state.scheren > 0 && krebs.state.flink > 0);
  tippen(g, lat); assert.strictEqual(lat.state.on, true);
  tippen(g, lampe); assert.strictEqual(lampe.state.on, true);
  tippen(g, ding(g, 'strand:ferienbett'));
  g.run(10).check();
});

test('Benutzen über Cmd.use: jede Figur kommt hin und wieder los', () => {
  const typen = [['strand:strandkorb', 'mama'], ['strand:sandburg', 'kind'], ['strand:tretboot', 'papa'],
    ['strand:strandbude', 'kind'], ['strand:welle', 'kind'], ['strand:flaschenpost', 'papa'],
    ['strand:schatztruhe', 'kind'], ['strand:muschel', 'kind'], ['strand:ferienbett', 'mama']];
  for (const [type, wer] of typen) {
    const g = spiel();
    const o = ding(g, type, type === 'strand:schatztruhe' ? { phase: 1 } : null);
    const c = g.PS.Sim.findChar(g.S, wer);
    hin(c);
    assert.ok(g.PS.Sim.Cmd.use(g.S, c, o), type);
    let dran = false, los = false;
    for (let i = 0; i < 40; i++) { g.run(1); if (c.use && c.use.objId === o.id) dran = true; else if (dran) los = true; }
    assert.ok(dran && los, type + ': kommt hin und wieder los');
    g.check();
  }
});

test('Benutzen wirkt: bauen, lesen, heben, Eis an der Bude', () => {
  const g = spiel();
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  hin(kind);
  const burg = ding(g, 'strand:sandburg', { tuerme: 1 });
  kind.needs.fun = 30;
  assert.ok(g.PS.Sim.Cmd.use(g.S, kind, burg));
  g.run(25);
  assert.ok(burg.state.tuerme >= 2 && kind.needs.fun > 30);
  const fl = ding(g, 'strand:flaschenpost'), tr = ding(g, 'strand:schatztruhe');
  assert.ok(g.PS.Sim.Cmd.use(g.S, kind, fl));
  g.run(20);
  assert.strictEqual(tr.state.phase, 1);
  assert.ok(g.PS.Sim.Cmd.use(g.S, kind, tr));
  g.run(25);
  assert.strictEqual(tr.state.phase, 3);
  kind.needs.hunger = 30;
  assert.ok(g.PS.Sim.Cmd.use(g.S, kind, ding(g, 'strand:strandbude')));
  g.run(25);
  assert.ok(kind.needs.hunger > 40, 'Eis gegessen');
  assert.ok(!kind.item, 'Eis ist aufgegessen');
  g.check();
});

test('Strandbude: Eis kostet 1 Münze, fehlt sie, ist es geschenkt; nie negativ; Geld aus = gratis', () => {
  mitPack(`const k = { n: 0, an: true };
    PS.Packs.register({ id: 'testgeld', version: 1, coreApi: 2, provides: { wallet: {
      enabled() { return k.an; }, balance() { return k.n; }, canPay(S, n) { return k.n >= n; },
      pay(S, n) { if (k.n < n) return false; k.n -= n; return true; }, earn(S, n) { k.n += n; } } }, api: { k } });`, (datei) => {
    const g = spiel({ extra: [datei] });
    const k = g.PS.Packs.api('testgeld').k;
    const bude = ding(g, 'strand:strandbude');
    const kind = g.PS.Sim.findChar(g.S, 'kind');
    let r = api(g).kaufen(g.S, bude, kind);
    assert.strictEqual(r.item, 'strand:eis');
    assert.strictEqual(r.bezahlt, false, 'keine Münze: geschenkt');
    assert.strictEqual(k.n, 0);
    k.n = 2;
    bude.state.sorte = 3;
    r = api(g).kaufen(g.S, bude, null);
    assert.strictEqual(r.item, 'strand:pommes');
    assert.strictEqual(k.n, 1);
    tippen(g, ding(g, 'strand:schatztruhe', { phase: 2 }));
    assert.strictEqual(k.n, 1 + api(g)._tune.muenzen, 'Schatz bringt Münzen');
    k.an = false;                                                  // „Geld aus“
    r = api(g).kaufen(g.S, bude, null);
    assert.strictEqual(k.n, 1 + api(g)._tune.muenzen);
  });
});

test('Ereignisse: Ankunft am Strand, Morgen bringt Flaschenpost, Laternen nachts an', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const flasche = ding(g, 'strand:flaschenpost', { da: 0 }), lat = ding(g, 'strand:laterne');
  let an = 0;
  PS.on('strand:angekommen', () => { an++; });
  PS.emit('locationEnter', { S, e: PS.Sim.findChar(S, 'kind'), from: 'zuhause', to: 'strand' });
  assert.strictEqual(an, 1);
  assert.strictEqual(api(g).daten(S).besuche, 1);
  PS.emit('nightStart', { S, day: 0 });
  assert.strictEqual(lat.state.on, true);
  PS.emit('dayStart', { S, day: 1, weekday: 1, workday: true });
  assert.strictEqual(lat.state.on, false);
  assert.strictEqual(flasche.state.da, 1);
  PS.emit('viewChanged', { S, loc: 'strand' });
  g.check();
});

test('Ausflug: Erwachsene fahren tagsüber an den Strand, Kinder nie allein, Kern-Schalter, Auto oder zu Fuß', () => {
  const tag = (g) => {
    g.S.clock = 0.3;
    for (const c of g.S.chars) for (const n in c.needs) c.needs[n] = 90;
    return [g.PS.Sim.findChar(g.S, 'mama'), g.PS.Sim.findChar(g.S, 'kind')];
  };
  const g = spiel();
  const [mama, kind] = tag(g);
  const plan = g.rank(mama).find((p) => p.id === 'strand:hingehen');
  assert.ok(plan);
  assert.ok(!g.rank(kind).some((p) => p.id === 'strand:hingehen'), 'Kind fährt nicht allein');
  g.PS.Settings.set('kern', 'ausfluege', false);
  assert.ok(!g.rank(mama).some((p) => p.id === 'strand:hingehen'), 'Kern-Schalter aus: niemand fährt allein');
  // ohne fahrzeuge zu Fuß, mit fahrzeuge im Auto (fahren(S, [ids], ORT), Vorschlag der Vorprüfung)
  const hingehen = g.PS.R.actions['strand:hingehen'];
  g.PS.Settings.set('kern', 'ausfluege', true);   // Kern-Schalter wieder an: sonst lehnt die Ausflugsregel die Reise ab
  assert.ok(hingehen.run(g.S, mama, plan));
  assert.ok(mama.mode === 'travel' && mama.travel.to === 'strand');
  mitPack(`const k = { auf: [] };
    PS.Packs.register({ id: 'fahrzeuge', version: 1, coreApi: 2,
      api: { k, fahren(S, wer, ziel) { k.auf.push([wer, ziel]); return Array.isArray(wer); } } });`, (datei) => {
    const g2 = spiel({ extra: [datei] });
    const [mama2] = tag(g2);
    const plan2 = g2.rank(mama2).find((p) => p.id === 'strand:hingehen');
    assert.ok(g2.PS.R.actions['strand:hingehen'].run(g2.S, mama2, plan2));
    assert.deepStrictEqual(JSON.parse(JSON.stringify(g2.PS.Packs.api('fahrzeuge').k.auf)), [[[mama2.id], 'strand']]);
    assert.notStrictEqual(mama2.mode, 'travel', 'das Auto übernimmt die Fahrt');
  });
});

test('Heimfahrt: mit Auto am Strand nimmt die Erwachsene die Kleinen mit, ohne Auto bringt kern:heimweg alle heim', () => {
  const amStrand = (g) => {
    const mama = g.PS.Sim.findChar(g.S, 'mama'), kind = g.PS.Sim.findChar(g.S, 'kind');
    hin(mama, 250); hin(kind, 280);
    for (const c of g.S.chars) for (const n in c.needs) c.needs[n] = 90;
    g.S.clock = 0.3;
    mama.ext.strand = { an: g.PS.Sim.gameNow(g.S) };
    return [mama, kind];
  };
  const heim = (g, c) => g.rank(c).find((p) => p.id === 'strand:heimfahren');
  // ohne fahrzeuge: kein eigener Heimweg; nachts geht die Mama mit dem Kind über kern:heimweg
  const g = spiel();
  const [mama, kind] = amStrand(g);
  mama.ext.strand.an = -1e6;
  assert.ok(!heim(g, mama), 'ohne Auto keine Heimfahrt');
  g.S.clock = 0.85;
  const weg = g.rank(mama).find((p) => p.id === 'kern:heimweg');
  assert.ok(weg && weg.target === g.PS.Life.homeOf(mama) && weg.plan.ids.indexOf(kind.id) >= 0, 'Familie geht zusammen heim');
  // mit Auto am Strand: nach tune.bleiben fährt die Mama und nimmt das Kind mit, das Kind fährt nie selbst
  mitPack(`const k = { auf: [], auto: { id: 'auto', loc: 'strand', level: 0, x: 120 } };
    PS.Packs.register({ id: 'fahrzeuge', version: 1, coreApi: 2,
      api: { k, autos() { return [k.auto]; }, fahren(S, wer, ziel) { k.auf.push([wer, ziel]); return true; } } });`, (datei) => {
    const g2 = spiel({ extra: [datei] });
    const k = g2.PS.Packs.api('fahrzeuge').k;
    const [mama2, kind2] = amStrand(g2);
    assert.ok(!heim(g2, mama2), 'gerade angekommen: bleiben');
    mama2.ext.strand.an -= api(g2)._tune.bleiben + 1;
    const plan = heim(g2, mama2), run = g2.PS.R.actions['strand:heimfahren'].run;
    assert.ok(plan && !heim(g2, kind2));
    k.auto.occ = ['papa', null];                                  // Papa geht gerade zum Einsteigen: nicht ohne ihn los
    assert.ok(!run(g2.S, mama2, plan) && !k.auf.length);
    k.auto.occ = [null, null];
    assert.ok(run(g2.S, mama2, plan));
    assert.deepStrictEqual(JSON.parse(JSON.stringify(k.auf)), [[[mama2.id, kind2.id], g2.PS.Life.homeOf(mama2)]]);
    k.auto.loc = 'zuhause';
    assert.ok(!heim(g2, mama2), 'Auto nicht am Strand: kern:heimweg übernimmt');
  });
});

test('Spielstand: Unsinn wird gesäubert, hin und zurück, ohne und wieder mit Pack', () => {
  const g = spiel();
  const san = g.PS.Packs.def('strand').save.sanitize;
  const leer = { gefunden: 0, karten: 0, schaetze: 0, besuche: 0, flascheT: 60 };
  assert.deepStrictEqual(Object.assign({}, san(null)), leer);
  assert.deepStrictEqual(Object.assign({}, san([1, 2])), leer);
  assert.deepStrictEqual(Object.assign({}, san({ gefunden: 999, karten: 'viel', schaetze: -3, besuche: 2.7, flascheT: NaN })),
    { gefunden: 63, karten: 0, schaetze: 0, besuche: 2, flascheT: 60 });
  api(g).daten(g.S).gefunden = 9;
  const burg = ding(g, 'strand:sandburg', { tuerme: 4 });
  g.roundtrip();
  const ohne = g.reload({ exclude: ['strand'] });
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext.strand.gefunden, 9);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, burg.id).state.tuerme, 4);
});

test('Spielstand: vom Meer versetzte Muschel, danach „Möbel zurück an ihren Platz“, bleibt beim Laden dort (Dauertest)', () => {
  const g = spiel();
  const m = ding(g, 'strand:muschel');
  m.x = 300;
  m.state.px = 300;                              // so versetzt 20-meer.js (verschieben)
  g.PS.state = g.S;
  g.PS.Eltern.act('kern:aufraeumen');            // Kern stellt sie auf die Platzierung, px bliebe sonst 300
  const platz = m.x;
  assert.notStrictEqual(platz, 300);
  g.roundtrip();
  const r = g.reload();
  assert.strictEqual(r.PS.Sim.findObj(r.S, m.id).x, platz);
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §9): jeder Typ über sprite, Ort, Wasser vorn, Partikel, Symbole, Hand-Dinge, Pose
const ZEITEN = [0, 0.37, 1.1, 1.5, 2.9];
const ZUSTAENDE = {
  'strand:strandkorb': [{ on: false }, { on: true }],
  'strand:sandburg': [{ tuerme: 0 }, { tuerme: 0, flach: 1 }, { tuerme: 1 }, { tuerme: 2 }, { tuerme: 3 }, { tuerme: 4 }, { tuerme: 5 }],
  'strand:tretboot': [{ v: 0 }, { v: 1 }],
  'strand:leuchtturm': [{ licht: 0 }, { licht: 8 }],
  'strand:strandbude': [0, 1, 2, 3].map((n) => ({ sorte: n })).concat([{ sorte: 3, wiggle: 1 }, { sorte: 0, wiggle: 0.5 }]),
  'strand:laterne': [{ on: false }, { on: true }],
  'strand:deckenlampe': [{ on: false }, { on: true }],
  'strand:welle': [{ rollen: 0 }, { rollen: 1 }, { rollen: 0.6 }, { rollen: 0.3 }, { rollen: 0.05 }],
  'strand:flaschenpost': [{ da: 0 }, { da: 1 }],
  'strand:schatztruhe': [0, 1, 2, 3].map((n) => ({ phase: n })),
  'strand:muschel': [{ da: 0 }].concat([0, 1, 2, 3, 4, 5].map((n) => ({ da: 1, art: n }))),
  'strand:krebs': [{ lauf: 0, scheren: 0 }, { lauf: 1 }, { scheren: 1 }, { lauf: 1, scheren: 1 }],
};
const bilderIm = (log) => Array.from(log).filter((l) => l.startsWith('I ')).map((l) => l.split(' ')[1]);   // Feld aus dem Spiel-Kontext

test('HD: jeder Typ zeichnet über sprite, ohne fehlende Frames und ohne Rechtecke (Tag, Nacht, alle Zustände)', () => {
  const g = spiel({ strict: true });
  const PS = g.PS;
  const typen = Object.keys(PS.TYPES).filter((t) => PS.Packs.owner('types', t) === 'strand');
  assert.strictEqual(typen.length, 14);
  const gesehen = new Set();
  for (const type of typen) {
    assert.ok(PS.TYPES[type].sprite, type + ' hat sprite');
    for (const st of [{}].concat(ZUSTAENDE[type] || [])) {
      for (const night of [false, true]) {
        for (const time of ZEITEN) {
          g.S.time = time;
          const r = g.draw(type, { state: st, night });
          const wo = type + ' ' + JSON.stringify(st) + (night ? ' nachts' : '') + ' t=' + time;
          assert.deepStrictEqual(r.missing, [], wo);
          assert.strictEqual(r.fillRect, 0, wo + ': zeichnet Rechtecke');
          assert.ok(r.drawImage >= 1 && r.drawImage <= 12, wo + ': ' + r.drawImage + ' drawImage');
          assert.ok(r.sprites.every((n) => n === type || n.startsWith(type + '.')), wo + ': ' + r.sprites.join());
          for (const n of r.sprites) gesehen.add(n);
        }
      }
    }
  }
  // besetzt: Tretboot fährt, Badestelle ohne Schwimmring
  const occ = (type, state) => PS.TYPES[type].sprite({ type, state: Object.assign({}, PS.TYPES[type].state, state), occ: ['c1'], x: 0 }, g.S, false);
  for (const time of ZEITEN) {
    g.S.time = time;
    for (const n of [occ('strand:tretboot', { v: 0 }), occ('strand:welle', {})]) { assert.ok(PS.Sprites.has(n), n); gesehen.add(n); }
  }
  // Muschelbrett: gefundene Muscheln liegen einzeln auf dem leeren Brett, alle sechs: volles Brett
  api(g).daten(g.S).gefunden = 21;
  let r = g.draw('strand:muschelbrett');
  assert.deepStrictEqual(r.sprites.slice().sort(), ['strand:muschelbrett.leer', 'strand:muschelbrett.m0', 'strand:muschelbrett.m2', 'strand:muschelbrett.m4']);
  assert.ok(r.fillRect === 0 && r.missing.length === 0);
  for (const n of r.sprites) gesehen.add(n);
  api(g).daten(g.S).gefunden = 63;
  r = g.draw('strand:muschelbrett');
  assert.deepStrictEqual(r.sprites, ['strand:muschelbrett.voll']);
  for (const n of r.sprites) gesehen.add(n);
  for (const n of ['strand:muschelbrett.m0', 'strand:muschelbrett.voll', 'strand:welle.brecher.0', 'strand:welle.brecher.3',
    'strand:sandburg.nass', 'strand:sandburg.tuerme5.1', 'strand:tretboot.fahrt.3', 'strand:leuchtturm.nacht',
    'strand:leuchtturm.an.1', 'strand:strandbude.pommes.bimmeln.0', 'strand:laterne.aus.nacht', 'strand:welle.benutzt.1',
    'strand:schatztruhe.offen.0', 'strand:muschel.perle.0', 'strand:krebs.flink.0', 'strand:krebs.winken.1']) {
    assert.ok(gesehen.has(n), n + ' wird erreicht');
  }
});

test('HD: Ort strand mit Ortsbild, Delfin, Möwen, Wasser vorn und Partikeln als Bilder', () => {
  const g = spiel({ strict: true });
  const PS = g.PS;
  assert.strictEqual(PS.R.locations.strand.backdropSprite, 'ort.strand');
  assert.ok(typeof PS.R.locations.strand.backdrop === 'function', 'alte Kulisse bleibt Rückfall');
  g.S.time = 0.4;                                                      // erster Delfin steigt gerade
  const parts = [['strand:tropfen', null], ['strand:muschel', api(g)._muschelFarben[4]], ['strand:muenze', null]];
  for (const [kind, color] of parts) g.S.particles.push({ kind, x: 300, y: 170, vx: 0, vy: 0, t: 0, life: 1, color, g: 0, floor: null, seed: 0, loc: 'strand' });
  const m0 = H.missingNow(PS);
  const r = g.draw('state', { view: { loc: 'strand', camX: 0 }, log: true });
  const bilder = bilderIm(r.log);
  for (const n of ['ort.strand', 'ort.strand.wasser', 'ort.strand.delfin.auf', 'ort.strand.moewe.0', 'ort.strand.moewe.1',
    'p.strand:tropfen', 'p.strand:muschel.4', 'p.strand:muenze', 'strand:leuchtturm', 'strand:welle.frei.2']) {
    assert.ok(bilder.includes(n), n + ' fehlt im Bild: ' + bilder.join(' '));
  }
  assert.ok(bilder.indexOf('ort.strand.wasser') > bilder.indexOf('strand:welle.frei.2'), 'Wasser vorn liegt über den Dingen');
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
  assert.ok(r.drawImage <= 700, r.drawImage + ' drawImage');
});

test('HD: Symbole, Album-Sticker, Hand-Dinge und Schwimmring der Pose baden als Bilder', () => {
  const g = spiel({ strict: true });
  const PS = g.PS;
  const zeichne = (fn) => {
    const cc = PS.Debug.countingContext({ log: true });
    PS.Art.begin(cc, H.VIEW);
    fn();
    return { bilder: bilderIm(cc.log), fillRect: cc.counts.fillRect };
  };
  // Wunsch-Bild (charakter) über A.icon: icon.strand:muschel
  assert.deepStrictEqual(zeichne(() => PS.Art.icon('strand:muschel', 10, 10)).bilder, ['icon.strand:muschel']);
  // Album-Sticker: draw(x, y, grau) wie im Album; im 16er-Feld bleiben sie Code (spielbar-3), grau als graue Form
  const st = api(g)._stickers;
  assert.strictEqual(st.length, 7);
  st.forEach((s, i) => {
    const r = zeichne(() => s.draw(20, 30, false));
    assert.ok(r.fillRect > 0, s.id);
    for (const n of i < 6 ? ['icon.strand:muschel' + i] : ['icon.strand:schatz']) assert.ok(PS.Sprites.has(n), n);
    const grau = zeichne(() => s.draw(20, 30, true));
    assert.ok(grau.bilder.length === 0 && grau.fillRect > 0, s.id + ' grau');
  });
  // Hand-Dinge (gezeichnet mit hd/figuren an F.handR)
  const eis = PS.R.items['strand:eis'];
  assert.deepStrictEqual([0, 1, 2, undefined].map((n) => eis.sprite({ itemData: n == null ? null : { sorte: n } })),
    ['item.strand:eis', 'item.strand:eis.vanille', 'item.strand:eis.schoko', 'item.strand:eis']);
  for (const n of ['item.strand:eis', 'item.strand:eis.vanille', 'item.strand:eis.schoko', PS.R.items['strand:pommes'].sprite]) assert.ok(PS.Sprites.has(n), n);
  // Schwimmring je Rumpfklasse aller Stufen, die baden dürfen
  const baden = PS.R.poses['strand:baden'];
  for (const stufe of ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior']) {
    const m = PS.R.stages[stufe];
    const Fr = { bx: 100, bw: m.bw, bh: m.bh, bodyTop: 150 };
    const r = zeichne(() => baden.overlay(g.S, {}, Fr));
    assert.deepStrictEqual(r.bilder, ['pose.strand:baden.over.b' + m.bw + 'x' + m.bh], stufe);
    assert.strictEqual(r.fillRect, 0, stufe);
  }
});
