// Tests für das Pack „Geburtstagsfest“ (party). Schlank nach Elternwunsch: je Spielding ein Test, dazu Fest,
// Geburtstag (Torte auf dem Esstisch, Gast über besuch), Spielstand, Geld aus.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const PACK = ['party'];
const spiel = (seed) => H.game({ packs: PACK, seed: seed || 1 });
const def = (g) => g.PS.Packs.def('party');
const api = (g) => g.PS.Packs.api('party');
const daten = (g) => g.S.ext.party;               // nur in diesem Pack-Test (eigene Daten)

function objekt(g, type, x, level) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level: level || 0, x });
  assert.ok(o, type);
  return o;
}
function rect(g, o) { const r = g.PS.Loc.of(o).objRect(o); return { x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + r.w / 2 }; }
const tap = (g, o) => g.PS.R.types[o.type].tap(g.S, o, rect(g, o));
const zahl = (g, kind) => g.S.particles.filter((p) => p.kind === kind).length;
const kind = (g) => g.PS.Sim.findChar(g.S, 'kind');
const plain = (x) => JSON.parse(JSON.stringify(x));   // vm-Kontext hat eigene Prototypen

test('registriert: Dinge, Hand-Dinge, Posen, Klänge, Aktionen, Ring-Symbol, Hut', () => {
  const g = spiel();
  const P = g.PS.Packs, R = g.PS.R;
  assert.ok(P.has('party'));
  assert.deepStrictEqual(plain(P.errors().map((e) => e.id + ': ' + e.msg)), []);
  const own = (reg) => Object.keys(R[reg]).filter((n) => n.indexOf('party:') === 0).length;
  assert.strictEqual(own('types'), 7);
  assert.strictEqual(own('items'), 2);
  assert.strictEqual(own('poses'), 6);
  assert.strictEqual(own('actions'), 4);
  for (const s of ['blowout', 'paper_rip', 'balloon', 'song', 'bong', 'flutter']) assert.ok(g.PS.audio.has('party:party_' + s), s);
  assert.ok(R.icons[R.actions['party:feiern'].ring.icon]);
  assert.ok(R.charLayers.some((l) => l.id === 'party:hut'));
  assert.ok(R.render.some((h) => h.id === 'party:kerzenlicht'));
  assert.ok(!R.types['party:torte'].catalog.price, 'Torte macht satt: gratis');
});

test('Torte: jede Kerze einzeln aus, dann Konfetti und Lied; noch einmal tippen zündet an', () => {
  const g = spiel();
  const o = objekt(g, 'party:torte', 420);
  const gesehen = [];
  g.PS.on('party:kerzen', (e) => gesehen.push(e.o.id));
  for (let i = 4; i >= 1; i--) { tap(g, o); assert.strictEqual(o.state.kerzen, i); }
  assert.strictEqual(zahl(g, 'party:konfetti'), 0);
  tap(g, o);
  assert.strictEqual(o.state.kerzen, 0);
  assert.ok(zahl(g, 'party:konfetti') >= 10);
  assert.deepStrictEqual(plain(gesehen), [o.id]);
  assert.strictEqual(daten(g).kerzen, 1);
  tap(g, o);
  assert.strictEqual(o.state.kerzen, 5);
});

test('Geschenk: dreimal tippen → Überraschung, danach liegt ein neues da', () => {
  const g = spiel();
  const o = objekt(g, 'party:geschenke', 420);
  tap(g, o); tap(g, o);
  assert.strictEqual(o.state.tipp, 2);
  assert.ok(!(o.state.auf > 0));
  tap(g, o);
  assert.ok(o.state.auf > 0);
  assert.strictEqual(daten(g).geschenke, 1);
  assert.ok(zahl(g, 'party:papier') >= 6);
  const v = o.state.variant;
  g.PS.R.types[o.type].tick(g.S, o, 4);
  assert.strictEqual(o.state.auf, 0);
  assert.notStrictEqual(o.state.variant, v);
});

test('Luftballons schweben einzeln davon, knallen nie und kommen wieder; Seifenblasen gehen von selbst aus', () => {
  const g = spiel();
  const b = objekt(g, 'party:luftballons', 420);
  for (let i = 1; i <= 5; i++) { tap(g, b); assert.strictEqual(b.state.weg, i); }
  assert.strictEqual(zahl(g, 'party:ballonflug'), 5);
  g.PS.R.types[b.type].tick(g.S, b, 7);
  assert.strictEqual(b.state.weg, 0);
  const m = objekt(g, 'party:seifenblasenmaschine', 450);
  const vor = zahl(g, 'bubble');
  tap(g, m);
  assert.ok(m.state.on);
  assert.ok(zahl(g, 'bubble') > vor);
  const t = g.PS.R.types[m.type];
  for (let i = 0; i < 80 && m.state.on; i++) t.tick(g.S, m, 0.1);
  assert.strictEqual(m.state.on, false);
});

test('Antippen über die Bedienung erreicht alle Party-Dinge', () => {
  const g = spiel();
  const T = (n, x) => objekt(g, 'party:' + n, x);
  const o = { torte: T('torte', 400), ballons: T('luftballons', 420), geschenke: T('geschenke', 436), blasen: T('seifenblasenmaschine', 456) };
  for (const k in o) g.PS.Sim.Cmd.tapObj(g.S, o[k]);
  assert.strictEqual(o.torte.state.kerzen, 4);
  assert.strictEqual(o.ballons.state.weg, 1);
  assert.strictEqual(o.geschenke.state.tipp, 1);
  assert.ok(o.blasen.state.on);
});

test('Benutzen über Cmd.use: Torte essen, Ballon festhalten', () => {
  const g = spiel();
  const c = kind(g);
  const torte = objekt(g, 'party:torte', 400);
  c.needs.hunger = 30;
  assert.ok(g.PS.Sim.Cmd.use(g.S, c, torte));
  g.run(40);
  assert.strictEqual(torte.state.kerzen, 0, 'erst auspusten');
  assert.ok(torte.state.biss >= 1 || c.needs.hunger > 30);
  const g2 = spiel();
  const c2 = kind(g2), ballons = objekt(g2, 'party:luftballons', 420);
  assert.ok(g2.PS.Sim.Cmd.use(g2.S, c2, ballons));
  g2.run(30);
  assert.ok(ballons.state.weg >= 1);
  assert.strictEqual(c2.item, 'party:ballon');
  g2.check();
});

test('Geburtstag: Torte steht auf dem Esstisch, Hüte für alle, Aktionen bewerten das Fest, Ende räumt auf', () => {
  const g = spiel();
  const ereignisse = [];
  g.PS.on('party:geburtstag', (e) => ereignisse.push(e.c.id));
  assert.ok(api(g).feiern(g.S, { kind: 'kind' }));
  assert.deepStrictEqual(ereignisse, ['kind']);
  assert.strictEqual(api(g).fest(g.S).kind, 'kind');
  for (const c of g.S.chars) assert.strictEqual(c.ext.party.hut, true, c.id);
  const tisch = g.S.objects.find((o) => g.PS.World.hasTag(o, 'tisch'));
  const torte = g.S.objects.find((o) => o.type === 'party:tischtorte');
  assert.ok(torte, 'Torte auf dem Tisch');
  const rt = rect(g, tisch), r = rect(g, torte);
  assert.ok(r.x >= rt.x && r.x + r.w <= rt.x + rt.w && r.y + r.h === rt.y, 'steht auf der Platte');
  assert.strictEqual(torte.state.kerzen, 5);
  // Pläne direkt (ohne Rangliste des Kerns): das Geburtstagskind pustet zuerst
  const ctx = { dl: 1, phase: 'tag', urgency: () => 0, objects: g.S.objects, chars: g.S.chars, pets: [],
    nearest: (c, pred) => g.S.objects.find(pred) || null };
  const A = g.PS.R.actions;
  assert.strictEqual(A['party:auspusten'].plan(g.S, kind(g), ctx).score, 95);
  assert.strictEqual(A['party:auspusten'].plan(g.S, kind(g), ctx).target, torte.id);
  assert.ok(A['party:feiern'].plan(g.S, kind(g), ctx).score > 0);
  assert.ok(A['party:topfschlagen'].plan(g.S, kind(g), ctx));
  assert.ok(api(g).beenden(g.S));
  assert.strictEqual(api(g).fest(g.S), null);
  assert.ok(!g.PS.Sim.findObj(g.S, torte.id), 'Festtorte weggeräumt');
  for (const c of g.S.chars) assert.ok(!(c.ext && c.ext.party), c.id + ' hat noch einen Hut');
  assert.strictEqual(A['party:feiern'].plan(g.S, kind(g), ctx), null);
});

test('Rangliste: beim Fest will das Geburtstagskind die Kerzen auspusten', () => {
  const g = spiel();
  objekt(g, 'party:torte', 300);
  api(g).feiern(g.S, { kind: 'kind', deko: false });
  const c = kind(g);
  for (const n in c.needs) c.needs[n] = 90;
  assert.ok(g.rank(c).some((p) => p.id === 'party:auspusten'));
});

test('Partykiste: Antippen baut auf und startet ein Fest, noch einmal tippen packt ein', () => {
  const g = spiel();
  for (const id of ['sofa', 'stehlampe', 'fernseher', 'spielkiste']) g.PS.World.removeObject(g.S, id);   // Platz im Wohnzimmer
  const k = objekt(g, 'party:partykiste', 240);
  tap(g, k);
  assert.ok(k.state.on);
  assert.ok(api(g).istFest(g.S, 'zuhause'));
  const deko = () => g.S.objects.filter((o) => o.ext && o.ext.party && o.ext.party.von === k.id).length;
  assert.ok(deko() >= 4, 'aufgebaut: ' + deko());
  tap(g, k);
  assert.ok(!k.state.on);
  assert.strictEqual(api(g).fest(g.S), null);
  assert.strictEqual(deko(), 0);
});

test('Geburtstag: dayStart am Geburtstag feiert, Einstellung „aus“ nicht; Geschenk aus der Hand gibt Überraschung', () => {
  const g = spiel();
  const tag = api(g).geburtstag(g.S, kind(g));
  assert.ok(tag >= 2 && tag < 32);
  g.PS.emit('dayStart', { S: g.S, day: tag, weekday: 0, workday: true });
  const f = api(g).fest(g.S);
  assert.ok(f && f.kind, 'Fest am Geburtstag');
  g.PS.emit('nightStart', { S: g.S, day: tag });
  assert.strictEqual(api(g).fest(g.S), null);
  g.PS.Settings.set('party', 'geburtstage', 'aus');
  g.PS.emit('dayStart', { S: g.S, day: tag + 32, weekday: 0, workday: true });
  assert.strictEqual(api(g).fest(g.S), null);
  g.PS.Settings.set('party', 'geburtstage', 'jahr');
  const vor = daten(g).geschenke;
  g.PS.emit('itemUsed', { S: g.S, c: kind(g), item: 'party:geschenk', t: 2.5, consumed: true });
  assert.strictEqual(daten(g).geschenke, vor + 1);
});

test('Gast über besuch.klingeln: kommt mit Hut und Geschenk, besuch verabschiedet ihn am Ende', () => {
  const PS = H.load({ packs: PACK, activate: false });
  const rufe = [], weg = [];
  PS.Packs.register({ id: 'besuch', version: 1, coreApi: 2, api: {
    klingeln(S, opts) { rufe.push(opts); return PS.Life.spawn(S, { stage: 'kind', look: {}, home: null }); },
    verabschieden(S, c) { weg.push(c.id); return true; } } });
  PS.Packs.activate({ strict: true });
  const S = PS.Sim.newState();
  PS.Packs.api('party').feiern(S, { kind: 'kind', deko: false });
  for (let i = 0; i < 12; i++) PS.Packs.call('party', 'tickSlow', S);
  assert.deepStrictEqual(plain(rufe), [{ quelle: 'party' }]);
  const gast = S.chars[S.chars.length - 1];
  assert.deepStrictEqual(plain(S.ext.party.fest.gaeste), [gast.id]);
  assert.strictEqual(gast.item, 'party:geschenk');
  assert.strictEqual(gast.ext.party.hut, true);
  PS.Packs.api('party').beenden(S);
  assert.deepStrictEqual(weg, [gast.id]);
});

test('Ballon in der Hand schwebt nach einer Weile davon', () => {
  const g = spiel();
  const c = kind(g);
  assert.ok(g.PS.Sim.give(g.S, c, 'party:ballon', { data: { bis: 0, f: 2 } }));
  g.PS.Packs.call('party', 'tickSlow', g.S);
  assert.strictEqual(c.item, null);
  assert.strictEqual(zahl(g, 'party:ballonflug'), 1);
});

test('sanitize: Unsinn wird gesäubert, gültige Daten bleiben gleich (Spielstand stabil)', () => {
  const s = def(spiel()).save.sanitize;
  const leer = { fest: null, gb: {}, zuletzt: -1, kerzen: 0, geschenke: 0 };
  assert.deepStrictEqual(plain(s(undefined)), leer);
  assert.deepStrictEqual(plain(s('quatsch')), leer);
  assert.deepStrictEqual(plain(s([1, 2])), leer);
  const m = s({ kerzen: 'viel', geschenke: -3, zuletzt: NaN, gb: { kind: 99, 'x y': 3, papa: 'a' },
    fest: { loc: 'zuhause', bis: Infinity, start: 0 } });
  assert.deepStrictEqual(plain(m), { fest: null, gb: { kind: 31 }, zuletzt: -1, kerzen: 0, geschenke: 0 });
  const gut = { fest: { loc: 'zuhause', level: 0, x: 120, kind: 'kind', start: 10.5, bis: 250.5, gastT: 3,
    gaeste: ['g1', 7], kiste: null, muenze: true, _phase: 0 }, gb: { kind: 5 }, zuletzt: 5, kerzen: 2, geschenke: 4 };
  const a = s(gut);
  assert.deepStrictEqual(plain(a.fest.gaeste), ['g1']);
  assert.strictEqual(a.fest._phase, undefined);
  assert.deepStrictEqual(plain(s(plain(a))), plain(a));
});

test('Geld: Großeltern-Münze nur mit Geld an, mit Geld „aus“ gratis und nie negativ; ohne optionale Packs', () => {
  for (const an of [true, false]) {
    let stand = 0;
    const PS = H.load({ packs: PACK, activate: false });
    PS.Packs.register({ id: 'geldprobe', version: 1, coreApi: 2, provides: { wallet: {
      enabled: () => an, balance: () => stand, earn(S, n) { stand += n; }, canPay: (S, n) => stand >= n,
      pay(S, n) { if (stand < n) return false; stand -= n; return true; } } } });
    PS.Packs.activate({ strict: true });
    const S = PS.Sim.newState();
    for (const id of ['besuch', 'album', 'wachsen', 'musik', 'wetter', 'eiswagen']) assert.strictEqual(PS.Packs.api(id), null);
    const party = PS.Packs.api('party');
    party.feiern(S, { kind: 'kind' });
    const c = PS.Sim.findChar(S, 'kind');
    party.ueberraschung(S, c, c);
    assert.strictEqual(stand, an ? 1 : 0);
    assert.ok(PS.Wallet.balance(S) >= 0);
  }
});

test('Spielstand: hin und zurück mit Fest und Torte, ohne Pack und wieder mit', () => {
  const g = spiel();
  const o = objekt(g, 'party:torte', 420);
  o.state.kerzen = 2;
  api(g).feiern(g.S, { kind: 'kind', deko: false });
  g.run(5);
  g.roundtrip();
  const ohne = g.reload({ exclude: ['party'] });
  const wieder = ohne.reload();
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, o.id).state.kerzen, 2);
  assert.strictEqual(wieder.PS.Packs.api('party').fest(wieder.S).kind, 'kind');
  wieder.check();
});

test('Album-Sticker Torte: Blättern zeichnet grau und bunt ohne Fehler, Fest bleibt an (QA: a.icon → Quarantäne)', () => {
  const g = H.game({ packs: ['party', 'album'], seed: 1 });
  const PS = g.PS, al = PS.Packs.api('album');
  api(g).feiern(g.S, { kind: 'kind' });
  const kachel = al.stickerReiter(g.S).items.find((it) => it.id === 'album:sticker-party-torte');
  assert.ok(kachel, 'Torte als Sticker angemeldet');
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, { camX: 0, viewW: 352, H: 216, extra: 0 });
  for (const gefunden of [false, true]) {
    if (gefunden) assert.ok(al.gefunden(g.S, 'party:torte'));
    for (let i = 0; i < 4; i++) { cc.reset(); kachel.draw(PS.Art, 0, 0, 48, 44); }
    assert.strictEqual(cc.counts.nan, 0);
    assert.ok(cc.counts.fillRect > 2 && cc.counts.fillRect <= 60, 'Rechtecke: ' + cc.counts.fillRect);
  }
  assert.deepStrictEqual(plain(PS.Packs.errors().map((e) => e.id + ': ' + e.msg)), []);
  assert.ok(!PS.Packs.blocked('party'));
  assert.ok(api(g).fest(g.S));
});

test('Schenken: Geburtstagskind mit vollen Händen packt zusammen aus; Ziel weg: einmal hinterher, dann wer daneben steht', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, act = PS.R.actions['party:schenken'];
  api(g).feiern(S, { kind: 'kind', deko: false });
  const k = kind(g), mama = PS.Sim.findChar(S, 'mama');
  PS.Sim.give(S, k, 'party:ballon', { data: { f: 1, bis: 1e9 } });
  const gast = PS.Life.spawn(S, { stage: 'kind', look: {}, home: null });
  if (gast.item !== 'party:geschenk') { PS.Sim.take(S, gast); PS.Sim.give(S, gast, 'party:geschenk', {}); }
  for (const c of [k, mama, gast]) { c.level = 0; c.mode = 'idle'; c.goal = null; }
  // Plan: das Geburtstagskind, auch mit Ballon in der Hand
  assert.strictEqual(act.plan(S, gast, {}).target, 'kind');
  // Ziel weitergelaufen: einmal hinterher
  k.x = 400; mama.x = 60; gast.x = 120;
  act.arrive(S, gast, { to: 'kind' });
  assert.strictEqual(gast.mode, 'walk');
  assert.strictEqual(gast.goal.nach, 1);
  // wieder nicht erreicht: Mama steht daneben (freie Hände) und bekommt es
  gast.mode = 'idle'; gast.goal = null; mama.x = 130;
  if (mama.item) PS.Sim.take(S, mama);
  const bekommen = [];
  PS.on('itemGiven', (e) => bekommen.push(e.to.id + '<' + (e.by && e.by.id)));
  act.arrive(S, gast, { to: 'kind', nach: 1 });
  assert.strictEqual(gast.item, null);
  assert.strictEqual(gast.mode, 'idle');
  assert.deepStrictEqual(plain(bekommen), ['mama<' + gast.id]);
  // volle Hände: zusammen auspacken, das Kind behält den Ballon
  PS.Sim.give(S, gast, 'party:geschenk', {});
  gast.x = k.x - 10;
  const vor = daten(g).geschenke, fuer = [];
  PS.on('party:geschenk', (e) => fuer.push(e.c && e.c.id));
  act.arrive(S, gast, { to: 'kind' });
  assert.strictEqual(gast.item, null);
  assert.strictEqual(k.item, 'party:ballon');
  assert.strictEqual(daten(g).geschenke, vor + 1);
  assert.deepStrictEqual(plain(fuer), ['kind']);
  g.check();
});

// ---------------------------------------------------------------------------
// HD-Bilder (plan/04 §5, §9.2): jeder Typ, jedes Hand-Ding, Posen-Overlay, der Hut, jedes Partikel, die Flammen im
// Kerzenschein und die Symbole zeichnen Bilder aus art/party.json, ohne fehlende Frames und ohne Rechtecke.
// Zusammen erreichen sie jeden Frame des Blatts (Gesichter über fig.gesicht.<k>.party:pusten, HD-Figuren).
const BLATT = require('../../src/packs/60-party/art/party.json');
const UNGENUTZT = ['party:girlande'];             // Ruhebild ohne Animation: Vorrat, der Typ zeigt die Ruhe-Frames

function zaehle(g, fn) {
  const cc = g.PS.Debug.countingContext({ log: true, sprites: true });
  const m0 = H.missingNow(g.PS);
  g.PS.Art.begin(cc, Object.assign({ loc: 'zuhause' }, H.VIEW));
  fn();
  return { fillRect: cc.counts.fillRect, drawImage: cc.counts.drawImage || 0, sprites: cc.sprites || [], log: cc.log,
    missing: H.missingSince(g.PS, m0) };
}

function zustaende(type) {
  const out = [];
  if (type === 'party:torte' || type === 'party:tischtorte') {
    for (const n of [1, 2, 3, 4, 5]) for (let biss = 0; biss <= 3; biss++) for (const kerzen of [0, n]) out.push({ n, biss, kerzen });
  } else if (type === 'party:girlande') out.push({ wiggle: 0 }, { wiggle: 1.6 });
  else if (type === 'party:luftballons') for (let weg = 0; weg <= 5; weg++) out.push({ weg });
  else if (type === 'party:geschenke') {
    for (let variant = 0; variant < 4; variant++) {
      for (let tipp = 0; tipp < 3; tipp++) out.push({ variant, tipp, auf: 0 });
      for (let was = 0; was < 5; was++) out.push({ variant, auf: was % 2 ? 1 : 3, was });
    }
  } else if (type === 'party:seifenblasenmaschine') out.push({ on: false }, { on: true });
  else if (type === 'party:partykiste') out.push({ on: false, open: 0 }, { on: false, open: 1 }, { on: true });
  return out;
}

test('HD: jeder Typ zeichnet über sprite, ohne fehlende Frames und ohne Rechtecke; Kerzen und Überraschung als Overlay', () => {
  const g = spiel();
  const { PS, S } = g;
  const gesehen = new Set();
  const typen = Object.keys(PS.TYPES).filter((n) => n.indexOf('party:') === 0);
  assert.strictEqual(typen.length, 7);
  for (const type of typen) {
    assert.ok(PS.TYPES[type].sprite, type + ': sprite fehlt');
    for (const state of zustaende(type)) {
      for (const time of [0, 0.1, 0.27, 0.4, 0.55, 0.8, 1.0, 1.3, 1.7, 2.1]) {
        S.time = time;
        const r = g.draw(type, { state, night: time > 1 });
        const was = type + ' ' + JSON.stringify(state) + ' t=' + time;
        assert.deepStrictEqual(plain(r.missing), [], was + ': fehlende Frames');
        assert.strictEqual(r.fillRect, 0, was + ': Rechtecke trotz Bild');
        assert.ok(r.drawImage >= 1 && r.drawImage <= 12, was + ': ' + r.drawImage + ' drawImage');
        assert.strictEqual(r.nan, 0, was + ': NaN');
        for (const n of r.sprites) gesehen.add(n);
      }
    }
  }
  // Kerzen: je brennende Kerze ein Flammenbild über der Torte; Überraschung nur im offenen Geschenk
  S.time = 0;
  assert.strictEqual(g.draw('party:torte', { state: { n: 5, kerzen: 3, biss: 1 } }).drawImage, 1 + 3);
  assert.strictEqual(g.draw('party:tischtorte', { state: { n: 1, kerzen: 0, biss: 0 } }).drawImage, 1);
  assert.deepStrictEqual(plain(g.draw('party:geschenke', { state: { variant: 2, auf: 3, was: 4 } }).sprites),
    ['party:geschenke.v2.offen', 'party:geschenke.was4']);
  assert.deepStrictEqual(plain(g.draw('party:luftballons', { state: { weg: 5 } }).sprites), ['party:luftballons.weg5']);
  // Torte: Bild nach Kerzenzahl (2 und 4 → 3 und 5) und Bissen
  assert.deepStrictEqual(plain(g.draw('party:torte', { state: { n: 2, kerzen: 0, biss: 3 } }).sprites), ['party:torte.kerzen3.biss3']);
  const fehlt = Object.keys(BLATT.frames).filter((n) => /^party:/.test(n) && !gesehen.has(n) && UNGENUTZT.indexOf(n) < 0);
  assert.deepStrictEqual(fehlt, [], 'Typ-Frames, die kein Zustand erreicht');
  assert.deepStrictEqual(plain(PS.Packs.errors()), []);
});

test('HD: Hand-Dinge, Posen-Overlays, Hut, Partikel, Kerzenschein und Symbole zeichnen ihre Bilder', () => {
  const g = spiel();
  const { PS, S } = g;
  const gesehen = new Set();
  const merke = (r, was, bilder) => {
    assert.deepStrictEqual(plain(r.missing), [], was + ': fehlende Frames');
    assert.strictEqual(r.fillRect, 0, was + ': Rechtecke trotz Bild');
    if (bilder != null) assert.strictEqual(r.drawImage, bilder, was + ': drawImage');
    for (const n of r.sprites) gesehen.add(n);
  };
  // Hand-Dinge: draw(x, y, dir) mit Bild am Handpunkt; items.sprite (HD-Figuren) wählt die Ballonfarbe
  for (const it of ['party:ballon', 'party:geschenk']) {
    for (const dir of [1, -1]) merke(zaehle(g, () => PS.R.items[it].draw(100, 150, dir)), it + ' dir ' + dir, 1);
  }
  const ballon = PS.R.items['party:ballon'];
  for (let f = 0; f < 5; f++) {
    const n = ballon.sprite({ itemData: { bis: 9, f } });
    assert.strictEqual(n, 'item.party:ballon.v' + f);
    assert.ok(PS.Sprites.has(n), n);
    gesehen.add(n);
  }
  assert.strictEqual(ballon.sprite({ itemData: null }), 'item.party:ballon.v0');
  assert.strictEqual(PS.R.items['party:geschenk'].sprite, 'item.party:geschenk');
  // Posen-Overlays und Hut je Kopfklasse (hw 8/9/10), Augenbinde mit Knoten hinten (gespiegelt bei Blick nach links)
  const hut = PS.R.charLayers.find((l) => l.id === 'party:hut');
  for (const hw of [8, 9, 10]) {
    for (const dir of [1, -1]) {
      const F = { x: 100, y: 150, headTop: 120, hw, hh: hw - 1, handR: { x: 100 + 4 * dir, y: 138 } };
      const c = { id: 'kind', dir, item: null };
      merke(zaehle(g, () => PS.R.poses['party:topfschlagen'].overlay(S, c, F)), 'topfschlagen hw ' + hw, 3);
      merke(zaehle(g, () => PS.R.poses['party:ballon_halten'].overlay(S, c, F)), 'ballon_halten hw ' + hw, 1);
      // mit eigenem Ballon in der Hand kein zweiter
      merke(zaehle(g, () => PS.R.poses['party:ballon_halten'].overlay(S, { id: 'kind', dir, item: 'party:ballon' }, F)), 'ballon_halten mit Ballon', 0);
      for (const id of ['a', 'b', 'c', 'd']) {
        const name = hut.sprite({ id }, S, F);
        assert.ok(PS.Sprites.has(name), name);
        const r = zaehle(g, () => hut.draw(S, { id }, F));
        merke(r, 'hut ' + id, 1);
        assert.deepStrictEqual(plain(r.sprites), [name], 'draw und sprite zeigen denselben Hut');
      }
    }
  }
  // Pusten-Gesicht: Frames je Kopfklasse (HD-Figuren nehmen fig.gesicht.<k>.party:pusten)
  for (const k of ['k8', 'k9', 'k10']) {
    assert.ok(PS.Sprites.has('fig.gesicht.' + k + '.party:pusten'), k);
    gesehen.add('fig.gesicht.' + k + '.party:pusten');
  }
  // Partikel: Farbe und Lage aus seed und t, Ballonfarbe aus p.color
  const teil = (kind, seed, t, color) => ({ kind, x: 100, y: 100, vx: 0, vy: 0, t, life: 3, color, g: 0, floor: null, seed, loc: 'zuhause' });
  const teile = [];
  for (let i = 0; i < 28; i++) teile.push(teil('party:konfetti', (i % 14) / 14 + 0.01, i < 14 ? 0.1 : 0.27, null));
  for (let i = 0; i < 8; i++) teile.push(teil('party:papier', i / 8 + 0.01, 0.1, null));
  for (const col of [PS.C.red, PS.C.yellow, PS.C.blue, PS.C.green, PS.C.pink]) teile.push(teil('party:ballonflug', 0.4, 0.1, col));
  const view = Object.assign({ loc: 'zuhause' }, H.VIEW);
  merke(zaehle(g, () => PS.Art.drawParticles({ particles: teile }, view)), 'Partikel', teile.length);
  // Kerzenschein nachts: Schein bleibt Code (3 Rechtecke), je brennende Kerze ein Flammenbild
  const o = objekt(g, 'party:torte', 420);
  o.state.kerzen = 4;
  const r = zaehle(g, () => PS.R.render.find((h) => h.id === 'party:kerzenlicht').draw(PS.Art, S, Object.assign({ night: true }, view)));
  assert.strictEqual(r.fillRect, 3);
  assert.strictEqual(r.drawImage, 4);
  assert.deepStrictEqual(plain(r.missing), []);
  // Symbole über icon.party:*
  for (const ic of ['party:torte', 'party:ballon', 'party:geschenk', 'party:konfetti']) merke(zaehle(g, () => PS.Art.icon(ic, 10, 10)), ic, 1);
  // zusammen jeder Nicht-Typ-Frame des Blatts
  const fehlt = Object.keys(BLATT.frames).filter((n) => !/^party:/.test(n) && !gesehen.has(n));
  assert.deepStrictEqual(fehlt, [], 'Frames, die nichts zeichnet');
});

test('HD: ohne Bilddaten zeichnen alle Teile wie bisher mit Rechtecken (Mischbetrieb)', () => {
  const g = H.game({ packs: PACK, seed: 1, art: false });
  const { PS, S } = g;
  for (const type of Object.keys(PS.TYPES).filter((n) => n.indexOf('party:') === 0)) {
    const r = g.draw(type);
    assert.ok(r.fillRect > 0, type + ': alte Zeichnung');
    assert.strictEqual(r.drawImage, 0, type);
    assert.deepStrictEqual(plain(r.missing), [], type + ': kein Eintrag in missing');
  }
  const F = { x: 100, y: 150, headTop: 120, hw: 9, hh: 8, handR: { x: 104, y: 138 } };
  const r = zaehle(g, () => {
    PS.R.poses['party:topfschlagen'].overlay(S, { id: 'kind', dir: 1 }, F);
    PS.R.charLayers.find((l) => l.id === 'party:hut').draw(S, { id: 'kind' }, F);
    PS.R.items['party:ballon'].draw(100, 150, 1);
  });
  assert.ok(r.fillRect > 0);
  assert.strictEqual(r.drawImage, 0);
  assert.deepStrictEqual(plain(r.missing), []);
});

// QA haus-10: Ganzkörper-Posen (draw) zeichnen den Kopf an pose.head(c, F), nicht an F.headTop. Beim sitzenden Baby
// (wachsen) lag F.headTop 6 px zu tief, der Hut saß quer über Augen und Nase. Jetzt sitzt er auf dem Kopf der Pose.
test('HD: Partyhut sitzt beim sitzenden Baby auf dem Kopf, nicht im Gesicht (Kopf aus pose.head)', () => {
  const g = H.game({ packs: ['party', 'wachsen'], seed: 1 });
  const { PS, S } = g;
  const baby = PS.Life.spawn(S, { stage: 'baby', look: {} }, { x: 200, level: 0 });
  api(g).feiern(S, {});
  g.run(2);
  assert.strictEqual(PS.Sim.poseName(baby), 'wachsen:sitzen');
  assert.strictEqual(baby.ext.party.hut, true);
  const bildAus = (r, re) => {
    const l = r.log.find((z) => re.test(z));
    assert.ok(l, String(re));
    const t = l.split(' ');
    return { x: +t[2], y: +t[3], w: +t[4], h: +t[5] };
  };
  for (const dir of [1, -1]) {
    baby.dir = dir;
    const r = zaehle(g, () => PS.Art.drawChar(S, baby));
    assert.deepStrictEqual(plain(r.missing), []);
    const kopf = bildAus(r, /^I fig\.kopf\.k8 /), hut = bildAus(r, /^I fig\.kopf\.k8\.party:hut\.\d /);
    const kopfOben = kopf.y + 0.5;                                   // Kopf-Frame mit halbem Pixel Umriss
    assert.ok(Math.abs(hut.y + hut.h - kopfOben) <= 0.5, 'dir ' + dir + ': Hutkrempe ' + (hut.y + hut.h) + ' statt ' + kopfOben);
    assert.ok(Math.abs(hut.x + hut.w / 2 - (kopf.x + kopf.w / 2)) <= 1, 'dir ' + dir + ': Hut mittig über dem Kopf');
  }
  // Ganzkörper-Pose ohne head: Kopf unbekannt, also kein Hut (statt irgendwo in der Luft)
  PS.R.poses['test:ohnekopf'] = { draw() {} };
  const hut = PS.R.charLayers.find((l) => l.id === 'party:hut');
  const F = { x: 100, y: 150, headTop: 120, hw: 8, hh: 7, pose: 'test:ohnekopf' };
  assert.strictEqual(hut.sprite(baby, S, F), null);
  const r = zaehle(g, () => hut.draw(S, baby, F));
  assert.strictEqual(r.drawImage + r.fillRect, 0);
  assert.deepStrictEqual(plain(PS.Packs.errors()), []);
});
