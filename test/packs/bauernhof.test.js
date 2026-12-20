// Tests für das Pack bauernhof (Ponyhof & Hühnerstall), Kern-API 2.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'bauernhof';
const T = (n) => ID + ':' + n;
const spiel = (seed) => H.game({ packs: [ID], seed: seed || 1 });
const probe = spiel();
const def = (g) => g.PS.Packs.def(ID);
const typ = (g, n) => g.PS.R.types[n];

// Objekt in den Garten von zuhause stellen
function neu(g, type, x, extra) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level: 0, x });
  assert.ok(o, type + ' bei x ' + x);
  Object.assign(o.state, extra || {});
  return o;
}
function tippen(g, o) {
  const r = g.PS.Loc.of(o).objRect(o);
  typ(g, o.type).tap(g.S, o, Object.assign({ cx: r.x + r.w / 2 }, r));
}
const figur = (g, id) => g.PS.Sim.findChar(g.S, id);
const plain = (x) => JSON.parse(JSON.stringify(x));   // vm-Kontext hat eigene Prototypen

test('registriert sich: Ort mit Heuboden, Typen, Klänge, Posen, Hand-Dinge, Platzierungen', () => {
  const g = probe, PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(plain(PS.Packs.errors()), []);
  const L = PS.R.locations[ID];
  assert.strictEqual(L.levels.length, 2);
  assert.strictEqual(L.stairs.length, 1);
  assert.deepStrictEqual(plain(L.landing(350, 130)), { level: 1, x: 350 });
  assert.strictEqual(L.landing(100, 150).level, 0);
  const own = Object.keys(PS.R.types).filter((n) => n.indexOf(ID + ':') === 0);
  assert.ok(own.length >= 18, own.length + ' Typen');
  for (const n of own) {
    const t = PS.R.types[n];
    assert.strictEqual(typeof t.tap, 'function', n + ': tap');
    if (t.use) {
      if (t.use.sfx) assert.ok(PS.audio.has(t.use.sfx), n + ': ' + t.use.sfx);
      const pose = t.use.pose;
      assert.ok(PS.R.poses[pose] || pose === 'sit', n + ': Pose ' + pose);
    }
  }
  for (const s of ['neigh', 'cluck', 'moo', 'baa', 'oink', 'tractor']) assert.ok(PS.audio.has(T('farm_' + s)), s);
  for (const n of ['eier', 'milch', 'moehre', 'wolle']) assert.ok(PS.R.items[T(n)], n);
  for (const p of PS.R.placements.filter((x) => x.pack === ID)) {
    assert.strictEqual(p.loc, ID);
    assert.ok(PS.R.types[p.type], p.type);
  }
  assert.strictEqual(PS.API, 2);
  // alle Startplätze stehen wirklich auf dem Hof (nichts entfällt)
  const hof = g.S.objects.filter((o) => o.loc === ID).map((o) => o.id);
  for (const p of PS.R.placements.filter((x) => x.pack === ID)) assert.ok(hof.indexOf(p.id) >= 0, p.id);
  // Zutaten für kochen (KW10): Hand-Dinge mit zutat, Typen mit Tag zutat:<z>
  assert.deepStrictEqual(['eier', 'milch', 'moehre', 'wolle'].map((n) => PS.R.items[T(n)].zutat || null), ['ei', 'milch', 'moehre', null]);
  assert.ok(typ(g, T('eierkorb')).tags.indexOf('zutat:ei') >= 0 && typ(g, T('milchkanne')).tags.indexOf('zutat:milch') >= 0);
});

test('Benutzen über Cmd.use: Spaß steigt bei Tieren, Pfütze, Heu und Traktor', () => {
  const faelle = [['pony', 'kind'], ['kuh', 'kind'], ['schaf', 'kind'], ['schwein', 'kind'], ['huhn', 'kind'],
    ['matschpfuetze', 'kind'], ['heuhaufen', 'kind'], ['traktor', 'mama']];
  for (const [kurz, wer] of faelle) {
    const g = spiel(3);
    const o = neu(g, T(kurz), 430);
    const c = figur(g, wer);
    c.needs.fun = 20;
    assert.ok(g.PS.Sim.Cmd.use(g.S, c, o), kurz + ': Cmd.use');
    g.run(40);
    assert.ok(c.needs.fun > 40, kurz + ': Spaß ' + c.needs.fun.toFixed(1));
    if (kurz === 'pony') assert.strictEqual(o.state.akt, 1);   // erstes Benutzen: füttern
    g.check();
  }
});

test('Antippen ohne Figur: jedes Ding reagiert sichtbar (Wackeln, Tür, Licht oder Partikel)', () => {
  const g = spiel();
  const own = Object.keys(g.PS.R.types).filter((n) => n.indexOf(ID + ':') === 0);
  for (const n of own) {
    const o = neu(g, n, 420);
    const p0 = g.S.particles.length;
    tippen(g, o);
    const s = o.state;
    assert.ok(s.wiggle > 0 || s.open > 0 || s.on || s.tuck > 0 || g.S.particles.length > p0, n + ': keine Rückmeldung');
    g.PS.Sim.Cmd.tapObj(g.S, o);   // über den Kern: wirft nicht
  }
});

test('Hühner legen Eier, Eier holen, Hofladen verkauft – ohne Geld-Pack nur Funkeln', () => {
  const g = spiel(5), PS = g.PS, api = PS.Packs.api(ID);
  const stall = neu(g, T('huehnerstall'), 400, { eier: 0 });
  for (const x of [430, 445, 460]) neu(g, T('huhn'), x);
  const laden = neu(g, T('hofladen'), 470);
  for (let i = 0; i < 600; i++) def(g).tickSlow(g.S);
  assert.ok(stall.state.eier >= 1 && stall.state.eier <= 6, 'Eier ' + stall.state.eier);
  const kind = figur(g, 'kind');
  const n = api.sammeln(g.S, kind, stall);
  assert.ok(n >= 1);
  assert.strictEqual(stall.state.eier, 0);
  if (!kind.item) assert.strictEqual(api.laden(g.S).eier, n);   // ohne Hand-Dinge direkt in den Laden
  assert.strictEqual(api.sammeln(g.S, kind, stall), 0);           // leer: freundlich, nichts passiert
  api.liefern(g.S, 'milch', 2);
  const vorher = api.laden(g.S);
  assert.ok(PS.Wallet.enabled(g.S) === false);
  const verkauft = api.verkaufen(g.S, figur(g, 'mama'), laden);
  assert.ok(verkauft >= 1);
  const nachher = api.laden(g.S);
  assert.strictEqual(vorher.eier + vorher.milch - nachher.eier - nachher.milch, verkauft);
  assert.ok(g.S.ext[ID].verkauft >= 1);
  g.check();
});

test('Pony: Durchwechseln, Reiten nur für Kleine, Schleife, Möhre', () => {
  const g = spiel(), t = typ(g, T('pony'));
  const o = neu(g, T('pony'), 400);
  const kind = figur(g, 'kind'), mama = figur(g, 'mama');
  const folge = [];
  for (let i = 0; i < 3; i++) { t.use.start(g.S, kind, o); folge.push(o.state.akt); t.use.end(g.S, kind, o, false); }
  assert.deepStrictEqual(folge, [1, 2, 3]);
  assert.strictEqual(o.state.schleife, 1);                       // geflochten
  t.use.start(g.S, kind, o);                                      // 0: bürsten
  t.use.end(g.S, kind, o, false);
  assert.ok(o.state.glanz > 0);
  o.state.akt = 2;
  t.use.start(g.S, mama, o);                                      // wäre reiten: Erwachsene bürsten
  assert.strictEqual(o.state.akt, 0);
  t.use.end(g.S, mama, o, true);
  o.state.akt = 2;
  t.use.start(g.S, kind, o);                                      // reiten
  assert.strictEqual(o.state.reiter, 1);
  for (let i = 0; i < 50; i++) t.tick(g.S, o, 0.1);
  assert.ok(Math.abs(o.x - 400) <= 9 && o.x !== 400, 'Pony schreitet: ' + o.x);
  t.use.end(g.S, kind, o, false);
  assert.strictEqual(o.x, 400);
  assert.strictEqual(o.state.reiter, 0);
  const pose = g.PS.R.poses[T('pony_pflegen')];
  kind._bh = 3;
  assert.ok(pose.anchor(g.S, kind, o));
  kind._bh = 0;
  assert.strictEqual(pose.anchor(g.S, kind, o), null);
  kind.item = null;
  assert.strictEqual(t.receive(g.S, o, kind), false);            // ohne Möhre: normal benutzen
});

test('Matschpfütze: Flecken an den Beinen, Sauberkeit nie unter min, Baden macht sauber', () => {
  const g = spiel(), t = typ(g, T('matschpfuetze'));
  const o = neu(g, T('matschpfuetze'), 420);
  const kind = figur(g, 'kind');
  kind.needs.hygiene = 8;
  t.use.end(g.S, kind, o, false);
  assert.strictEqual(kind.ext[ID].matsch, 240);
  assert.strictEqual(kind.needs.hygiene, 5);
  assert.ok(g.PS.R.charLayers.find((l) => l.id === T('matsch')).when(kind));
  def(g).tickSlow(g.S);
  assert.strictEqual(kind.ext[ID].matsch, 239);
  kind.needs.hygiene = 95;
  def(g).tickSlow(g.S);
  assert.strictEqual(kind.ext[ID].matsch, 0);
});

test('Eigene Aktionen bewerten passend (plan); Ausflug lässt kein Kind allein', () => {
  const g = spiel(), A = g.PS.R.actions, ctx = { dl: 1, phase: 'tag' };
  const stall = neu(g, T('huehnerstall'), 400, { eier: 4 });
  const kind = figur(g, 'kind'), mama = figur(g, 'mama');
  const p = A[T('eier_holen')].plan(g.S, kind, ctx);
  assert.ok(p && p.score >= 26 && p.target === stall.id);
  assert.strictEqual(A[T('eier_holen')].plan(g.S, kind, { dl: 0, phase: 'nacht' }), null);
  stall.state.eier = 1;
  assert.strictEqual(A[T('eier_holen')].plan(g.S, kind, ctx), null);
  const trog = neu(g, T('futtertrog'), 440, { voll: 0 });
  assert.strictEqual(A[T('fuettern')].plan(g.S, mama, ctx).target, trog.id);
  trog.state.voll = 1;
  assert.strictEqual(A[T('fuettern')].plan(g.S, mama, ctx), null);
  const laden = neu(g, T('hofladen'), 470);
  g.PS.Packs.api(ID).liefern(g.S, 'eier', 3);
  assert.strictEqual(A[T('verkaufen')].plan(g.S, mama, ctx).target, laden.id);
  kind.item = T('eier');
  assert.strictEqual(A[T('abliefern')].plan(g.S, kind, ctx).target, laden.id);
  kind.item = null;
  // Ausflug: ein Kind bleibt nie ohne Erwachsenen zurück; Kern-Schalter aus: kein Ausflug
  const aus = A[T('ausflug')].plan(g.S, mama, ctx);
  assert.ok(aus && aus.score > 0);
  assert.ok(aus.target === 'kind' || g.S.chars.some((c) => c.id !== 'mama' && c.id !== 'kind'));
  g.PS.Settings.set('kern', 'ausfluege', false);
  assert.strictEqual(A[T('ausflug')].plan(g.S, mama, ctx), null);
  // Heimfahren vom Hof: abends, oder wenn das Kind Hunger hat; das Kind wartet auf die Großen
  mama.loc = kind.loc = ID;
  const heim = (c, x) => A[T('heimfahren')].plan(g.S, c, Object.assign({ loc: ID, chars: [mama, kind] }, x));
  assert.strictEqual(heim(mama, ctx), null);
  assert.strictEqual(heim(mama, { dl: 0.2, phase: 'nacht' }).target, 'zuhause');
  kind.needs.hunger = 30;
  assert.strictEqual(heim(mama, ctx).target, 'zuhause');
  assert.strictEqual(heim(kind, ctx), null);
});

test('Heimfahren: ein Kind, das gerade reitet, fährt mit (kein Kind allein auf dem Hof)', () => {
  const g = spiel(3), PS = g.PS, S = g.S, A = PS.R.actions[T('heimfahren')];
  const fam = S.chars.filter((c) => c.home !== null).map((c) => c.id);
  assert.ok(PS.Loc.travelGroup(S, fam, ID, { fromUser: true }));
  const kind = figur(g, 'kind'), mama = figur(g, 'mama');
  for (let i = 0; i < 600 && fam.some((id) => figur(g, id).mode === 'travel'); i++) g.run(0.1);
  const pony = S.objects.find((o) => o.type === T('pony') && o.loc === ID);
  assert.ok(PS.Sim.Cmd.use(S, kind, pony));
  for (let i = 0; i < 300 && kind.mode !== 'use'; i++) g.run(0.1);
  assert.strictEqual(kind.mode, 'use');
  S.clock = PS.Cal.at(S, 18, 30);
  const plan = A.plan(S, mama, g.PS.Sim.Autonomy.context(S, mama));
  assert.ok(plan && plan.target === 'zuhause');
  assert.ok(A.run(S, mama, plan));
  assert.strictEqual(kind.mode, 'travel');
  assert.strictEqual(kind.travel.to, 'zuhause');
  assert.strictEqual(kind.travel.group, mama.travel.group);
  g.check();
});

test('Autonomie: Erwachsene holen Eier über g.rank', () => {
  const g = spiel();
  neu(g, T('huehnerstall'), 400, { eier: 6 });
  g.S.clock = 0.3;
  const mama = figur(g, 'mama');
  for (const n in mama.needs) mama.needs[n] = 90;
  assert.ok(g.rank(mama).some((p) => p.id === T('eier_holen')));
});

test('Küken schlüpfen morgens und folgen der Henne', () => {
  const g = spiel(2);
  def(g).tune.kuekenChance = 1;
  neu(g, T('huehnerstall'), 380, { eier: 4 });
  const henne = neu(g, T('huhn'), 440);
  g.PS.emit('dayStart', { S: g.S, day: 1, weekday: 1, workday: true });
  const k = g.S.objects.find((o) => o.type === T('kueken') && o.loc === 'zuhause');
  assert.ok(k && g.S.ext[ID].geschluepft >= 1);   // auch der Stall auf dem Hof darf brüten
  for (let i = 0; i < 40; i++) { def(g).tickSlow(g.S); typ(g, k.type).tick(g.S, k, 1); }
  assert.ok(Math.abs(k.x - henne.x) <= 24, 'Küken bei x ' + k.x);
});

test('Spielstand: Hof-Daten hin und zurück, ohne Pack und wieder mit', () => {
  const g = spiel();
  g.PS.Packs.api(ID).liefern(g.S, 'eier', 5);
  const o = neu(g, T('pony'), 420, { schleife: 3 });
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext[ID].laden.eier, 5);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, o.id).state.schleife, 3);
});

test('Unsinnsdaten werden gesäubert, Vorrat bleibt in Grenzen', () => {
  const g = spiel(), san = def(g).save.sanitize, api = g.PS.Packs.api(ID);
  assert.deepStrictEqual(plain(san({ laden: { eier: 'viel', milch: -3, wolle: 1e9 }, verkauft: NaN, geschluepft: '2' })),
    { laden: { eier: 0, milch: 0, wolle: 12 }, verkauft: 0, geschluepft: 2 });
  assert.deepStrictEqual(plain(san(null)), { laden: { eier: 0, milch: 0, wolle: 0 }, verkauft: 0, geschluepft: 0 });
  assert.deepStrictEqual(plain(san([1, 2]).laden), { eier: 0, milch: 0, wolle: 0 });
  assert.strictEqual(api.liefern(g.S, 'gold', 3), 0);
  api.liefern(g.S, 'eier', 100);
  assert.strictEqual(api.laden(g.S).eier, 24);
  assert.strictEqual(api.nehmen(g.S, 'eier', 30), 24);
  assert.strictEqual(api.nehmen(g.S, 'eier', 1), 0);
  assert.strictEqual(api.laden(g.S).eier, 0);
});

test('Zeichnen in Node: Kulisse, Nachtschein, Partikel, Posen und Hand-Dinge ohne NaN, Zufall und über Budget', () => {
  const g = spiel(), PS = g.PS, A = PS.Art;
  const L = PS.R.locations[ID];
  const view = { loc: ID, camX: 0, viewW: 400, H: 216, extra: 0 };
  const lat = neu(g, T('laterne'), 420, { on: true });
  lat.loc = ID;
  g.S.clock = 0.85;
  let last = null;
  const messen = (fn) => {
    const cc = PS.Debug.countingContext({ sprites: true }), r0 = PS.U.rngCalls();
    A.begin(cc, view);
    fn();
    assert.strictEqual(cc.counts.nan, 0);
    assert.strictEqual(PS.U.rngCalls(), r0, 'Zeichnen ruft den Zufall');
    last = cc;
    return cc.counts.fillRect;
  };
  assert.ok(messen(() => L.backdrop(A, g.S, view)) <= 600);   // Rückfall, solange das Ortsbild lädt
  // Windmühle als Animation (Bild je 1,25 s), ohne Rechtecke
  for (const [t, f] of [[0, '.0'], [1.3, '.1'], [2.6, '.0']]) {
    g.S.time = t;
    assert.strictEqual(messen(() => L.backdropDyn(A, g.S, view)), 0);
    assert.deepStrictEqual(plain(last.sprites), ['ort.bauernhof.muehle' + f], 'Mühle bei ' + t);
  }
  for (const h of PS.R.render.filter((x) => x.id.indexOf(ID) === 0)) assert.ok(messen(() => h.draw(A, g.S, view)) <= 300, h.id);
  // Nachtschein: Fenster als Bild, Laternenglas als Ausschnitt aus bauernhof:laterne.an
  messen(() => PS.R.render.find((x) => x.id === T('glanz')).draw(A, g.S, view));
  assert.ok(last.sprites.indexOf('ort.bauernhof.fenster.licht') >= 0, 'Fensterschein als Bild');
  lat.loc = undefined;
  const glas = PS.Debug.countingContext({ log: true });
  A.begin(glas, view);
  PS.R.render.find((x) => x.id === T('glanz')).draw(A, g.S, { loc: 'zuhause', camX: 0, viewW: 400, H: 216, extra: 0 });
  const lr = PS.Loc.of(lat).objRect(lat);
  assert.ok(glas.log.some((l) => l.indexOf('I ') === 0 && / 4 4.5 1 $/.test(l) && l.split(' ')[2] === String(lr.x + 3)), 'Laternenglas aus dem Bild: ' + glas.log);
  assert.strictEqual(glas.counts.fillRect, 2, 'nur der weiche Schein bleibt Rechteck');
  // Partikel sind Bildnamen p.<art> (≤ 8×8 logisch)
  for (const n of Object.keys(PS.R.particles).filter((x) => x.indexOf(ID) === 0)) {
    const f = PS.R.particles[n];
    assert.strictEqual(f, 'p.' + n, n);
    const sz = PS.Sprites.size(f);
    assert.ok(sz && sz.w <= 16 && sz.h <= 16, n);
  }
  // Hand-Dinge: draw bleibt für die alten Figuren, sprite für die HD-Figuren
  for (const n of Object.keys(PS.R.items).filter((x) => x.indexOf(ID) === 0)) {
    assert.ok(messen(() => PS.R.items[n].draw(50, 50, 1)) <= 12, n);
    assert.strictEqual(PS.R.items[n].sprite, 'item.' + n);
    assert.ok(PS.Sprites.has(PS.R.items[n].sprite), n);
  }
  const kind = figur(g, 'kind'), o = neu(g, T('pony'), 400);
  const F = { x: 100, y: 190, handL: { x: 96, y: 178 }, handR: { x: 104, y: 178 }, bx: 97, bw: 7, bh: 5, lh: 4, legTop: 186, bodyTop: 181 };
  for (const n of Object.keys(PS.R.poses).filter((x) => x.indexOf(ID) === 0)) {
    const p = PS.R.poses[n];
    for (const akt of [0, 1, 2, 3]) {
      kind._bh = akt;
      for (const t of [0, 0.4, 1.3]) {
        if (p.arms) { const a = p.arms(t, kind); assert.ok(Array.isArray(a) && a.length === 2, n); }
        if (p.bob) assert.ok(isFinite(p.bob(t, kind)), n);
      }
      if (p.anchor) { const an = p.anchor(g.S, kind, o); assert.ok(an === null || (isFinite(an.x) && isFinite(an.y)), n); }
      if (p.overlay) {
        // Zusätze als Bilder pose.<name>.over[.<teil>], keine Rechtecke, nichts fehlt
        const m0 = H.missingNow(PS);
        assert.strictEqual(messen(() => p.overlay(g.S, kind, F)), 0, n + ' akt ' + akt);
        assert.ok(last.sprites.every((s) => s.indexOf('pose.' + n + '.over') === 0), n + ': ' + last.sprites);
        assert.deepStrictEqual(H.missingSince(PS, m0), [], n);
      }
    }
  }
  kind._bh = 0;
  const mud = PS.R.charLayers.find((l) => l.id === T('matsch'));
  assert.ok(messen(() => mud.draw(g.S, kind, F)) <= 12);
  // HD-Figuren (hd/figuren): Frame je Rumpfklasse aller Stufen, Senioren mit Beinlänge 5
  for (const st of Object.keys(PS.R.stages)) {
    const m = PS.R.stages[st];
    const name = mud.sprite(kind, g.S, Object.assign({}, F, { bw: m.bw, bh: m.bh, lh: m.lh }));
    assert.ok(PS.Sprites.has(name), st + ': ' + name);
  }
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5.4, §9.2): jeder Typ zeichnet über sein Bild, ohne fehlende Frames und ohne Rechtecke
const je = (feld, werte, basis) => werte.reduce((a, v) => a.concat(basis.map((b) => Object.assign({ [feld]: v }, b))), []);
const TIER = [{}, { gehen: 1 }, { gr: 1 }, { wiggle: 1 }];
// Ein Objekt zeichnen wie g.draw(typ), aber mit Frame-Namen auch für gespiegelte Bilder: das Protokoll des
// Zähl-Kontexts kennt nur die ungespiegelten Seiten, darum hier über PS.Sprites.identify (Kern-Wunsch hd-bauernhof)
function zeichne(g, type, st, night) {
  const PS = g.PS;
  const o = { id: 'probe_' + type, type, loc: 'zuhause', level: 0, x: 100, ext: {},
    state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0.5 }, PS.TYPES[type].state || {}, st) };
  const cc = PS.Debug.countingContext({ log: true, sprites: true }), di = cc.drawImage, r0 = PS.U.rngCalls();
  cc.drawImage = function (img, sx, sy, sw) {
    const id = PS.Sprites.identify(img, sx, sy, sw);
    if (id) this.spriteNote(id.name + (id.flip ? '~flip' : ''), id.pal);
    return di.apply(this, arguments);
  };
  const m0 = H.missingNow(PS);
  PS.Art.begin(cc, H.VIEW);
  PS.Art.drawObject(g.S, o, !!night);
  assert.strictEqual(cc.counts.nan, 0, type);
  assert.strictEqual(PS.U.rngCalls(), r0, type + ': Zeichnen ruft den Zufall');
  return { fillRect: cc.counts.fillRect, drawImage: cc.counts.drawImage || 0, sprites: plain(cc.sprites), log: cc.log,
    missing: H.missingSince(PS, m0) };
}
const ZUSTAENDE = {
  pony: je('variant', [0, 1, 2, 3, 4], TIER).concat([{ reiter: 1, gehen: 1, glanz: 5 }],
    je('schleife', [1, 2, 3, 4], [{}, { gr: 1 }])),
  kuh: je('milch', [1, 0.2], TIER),
  schaf: je('wolle', [1, 0.3, 0], TIER),
  schwein: je('matsch', [0, 1], [{}, { gehen: 1 }, { suhlen: 3 }]),
  huhn: je('variant', [0, 1], TIER),
  kueken: [{}, { gehen: 1 }, { wiggle: 1 }],
  huehnerstall: je('open', [0, 1], [0, 1, 2, 3, 4, 5, 6, 9].map((n) => ({ eier: n }))),
  // _laden: Vorrat im Hofladen (Ware als Zusatz-Bilder)
  hofladen: [{}, { wiggle: 1 }, { _laden: { eier: 1, milch: 1, wolle: 1 } }, { _laden: { eier: 3, milch: 2, wolle: 0 } }],
  matschpfuetze: [{}, { wiggle: 1 }],
  heuhaufen: [{}, { wiggle: 1 }],
  heuballen: [{}, { wiggle: 1 }],
  traktor: [{}, { tuck: 1 }, { fahr: 1 }],
  futtertrog: [{}, { voll: 0 }, { voll: 0.3 }],
  moehrenkiste: [{}, { wiggle: 1 }],
  laterne: [{}, { on: true }],
};

test('HD: jeder Typ hat sprite und zeichnet in allen Zuständen nur Bilder (Tag, Nacht, nach links), nichts fehlt', () => {
  const g = spiel(), PS = g.PS;
  const own = Object.keys(PS.R.types).filter((n) => n.indexOf(ID + ':') === 0);
  assert.strictEqual(own.length, 18);
  const gesehen = new Set();
  for (const n of own) {
    const t = PS.R.types[n];
    assert.ok(t.sprite, n + ': sprite');
    assert.strictEqual(typeof t.draw, 'function', n + ': draw bleibt als Rückfall bis H3');
    for (const st0 of ZUSTAENDE[n.slice(ID.length + 1)] || [{}]) {
      const st = Object.assign({}, st0);
      Object.assign(g.S.ext[ID].laden, { eier: 0, milch: 0, wolle: 0 }, st._laden);
      delete st._laden;
      for (const dir of [1, -1]) {
        for (const night of [false, true]) {
          for (const time of [0, 0.37, 1.1, 1.9, 2.9]) {
            g.S.time = time;
            const r = zeichne(g, n, Object.assign({ dir }, st), night);
            const wo = n + ' ' + JSON.stringify(st) + ' dir ' + dir + (night ? ' nachts' : '') + ' t ' + time;
            assert.deepStrictEqual(plain(r.missing), [], wo);
            assert.strictEqual(r.fillRect, 0, wo + ': Rechtecke');
            assert.ok(r.drawImage >= 1 && r.drawImage <= 4, wo + ': ' + r.drawImage + ' Bilder');
            assert.ok(r.sprites.every((s) => s.indexOf(n) === 0), wo + ': ' + r.sprites);
            const links = dir < 0 && /^(pony|kuh|schaf|schwein|huhn|kueken|traktor)$/.test(n.slice(ID.length + 1));
            assert.ok(r.sprites.every((s) => s.endsWith('~flip') === links), wo + ': gespiegelt ' + r.sprites);
            for (const s of r.sprites) gesehen.add(s.replace('~flip', ''));
          }
        }
      }
    }
  }
  // Jedes Typ-Bild des Blattes kommt in einem Zustand vor (keine toten Frames)
  const frames = Object.keys(require('../../src/packs/46-bauernhof/art/bauernhof.json').frames)
    .filter((f) => f.indexOf(ID + ':') === 0);
  const fehlt = frames.filter((f) => !gesehen.has(f));
  assert.deepStrictEqual(fehlt, []);
});

test('HD: Zustände wählen das passende Bild, Zusätze liegen darüber, nach links gespiegelt', () => {
  const g = spiel(), PS = g.PS;
  const bild = (n, st, night) => zeichne(g, T(n), st, night).sprites;
  g.S.time = 0;
  assert.deepStrictEqual(bild('pony', { variant: 2, gr: 1 }), [T('pony.v2.grast')]);
  assert.deepStrictEqual(bild('pony', { reiter: 1, gehen: 1, schleife: 3, glanz: 2 }),
    [T('pony.v0.lauf.0'), T('pony.sattel'), T('pony.schleife.3'), T('pony.glanz')]);
  assert.deepStrictEqual(bild('kuh', { milch: 0.2, gr: 1 }), [T('kuh.leer.grast')]);
  assert.deepStrictEqual(bild('schaf', { wolle: 0.3 }), [T('schaf.kurz.steht')]);
  assert.deepStrictEqual(bild('schwein', { suhlen: 2, matsch: 1 }), [T('schwein.suhlt')]);
  assert.deepStrictEqual(bild('huehnerstall', { eier: 4, open: 1 }), [T('huehnerstall.offen.eier4')]);
  assert.deepStrictEqual(bild('futtertrog', { voll: 0.3 }), [T('futtertrog.halb')]);
  assert.deepStrictEqual(bild('laterne', {}, true), [T('laterne.aus.nacht')]);
  assert.deepStrictEqual(bild('laterne', { on: true }, true), [T('laterne.an')]);
  assert.deepStrictEqual(bild('traktor', { fahr: 1 }, true), [T('traktor.faehrt.nacht.0')]);
  // Hofladen: Ware aus dem Vorrat als Zusätze
  PS.Packs.api(ID).liefern(g.S, 'eier', 3);
  PS.Packs.api(ID).liefern(g.S, 'milch', 1);
  assert.deepStrictEqual(bild('hofladen', {}), [T('hofladen'), T('hofladen.ware.eier2'), T('hofladen.ware.milch1')]);
  // Nach links: dasselbe Bild, gespiegelt an derselben Stelle (Protokoll: gleiche Zielfläche)
  const proto = (st) => zeichne(g, T('pony'), st).log.map((l) => l.split(' ').slice(0, 6).join(' '));
  assert.deepStrictEqual(proto({ dir: -1, schleife: 1 }).map((l) => l.replace('~flip', '')), proto({ dir: 1, schleife: 1 }));
  assert.ok(/^I bauernhof:pony.v0.steht.[01]~flip /.test(proto({ dir: -1 })[0]), proto({ dir: -1 })[0]);
  // Schaf hüpft beim Antippen: Bild 2 px höher statt Rechtecke
  g.S.time = 0.15;
  const hops = zeichne(g, T('schaf'), { wiggle: 1 }), steht = zeichne(g, T('schaf'), {});
  assert.strictEqual(hops.fillRect, 0);
  assert.deepStrictEqual(hops.sprites, [T('schaf.voll.steht')]);
  assert.strictEqual(+hops.log[0].split(' ')[3], +steht.log[0].split(' ')[3] - 2, 'Hüpfer 2 px');
});

test('HD: Tiere und Traktor spiegeln und hüpfen über spriteOpts (Kern-Pfad), draw ist nur noch der Rückfall', () => {
  const g = spiel(), PS = g.PS;
  g.S.time = 0.15;
  for (const k of ['pony', 'kuh', 'schaf', 'schwein', 'huhn', 'kueken', 'traktor']) {
    const t = PS.R.types[T(k)];
    assert.strictEqual(typeof t.spriteOpts, 'function', k + ': spriteOpts');
    for (const dir of [1, -1]) {
      const o = { id: 'lage_' + k, type: T(k), loc: 'zuhause', level: 0, x: 100,
        state: Object.assign({ wiggle: 1 }, t.state || {}, { dir }) };
      const name = t.sprite(o, g.S, false);
      assert.ok(typeof name === 'string' && name.indexOf(T(k)) === 0, k + ' dir ' + dir + ': sprite liefert ' + name);
      const so = t.spriteOpts(o, g.S, false);
      assert.strictEqual(!!(so && so.flip), dir < 0, k + ' dir ' + dir + ': flip');
    }
  }
  // Hüpfer als Versatz: Schaf und Küken beim Antippen
  const schaf = { type: T('schaf'), x: 100, state: { dir: 1, wiggle: 1 } };
  assert.strictEqual(PS.R.types[T('schaf')].spriteOpts(schaf, g.S).dy, -2);
  assert.strictEqual(PS.R.types[T('schaf')].spriteOpts({ state: { dir: 1, wiggle: 0 } }, g.S).dy, 0);
});

test('HD: Ort mit Ortsbild, Symbole als Bilder, Mühle mit Anker', () => {
  const g = spiel(), PS = g.PS, L = PS.R.locations[ID];
  assert.strictEqual(L.backdropSprite, 'ort.bauernhof');
  assert.deepStrictEqual(plain(PS.Sprites.size('ort.bauernhof')), { w: 2 * L.width, h: 2 * PS.MAX_H });
  for (const n of ['scheune', 'ei', 'pony']) assert.ok(PS.Sprites.has('icon.' + T(n)) && PS.R.icons[T(n)], n + ': HD-Symbol und 7×7-Rückfall');
  assert.ok(PS.Sprites.frame('ort.bauernhof.muehle.0').pivot, 'Mühle mit Anker (Nabe)');
});

test('Allein und mit Geld aus: Tiere bummeln 5 min in ihren Grenzen, Invarianten halten', () => {
  const g = spiel(7), d = def(g), neue = {};
  for (const [kurz, x] of [['pony', 300], ['kuh', 380], ['schaf', 420], ['schwein', 440], ['huhn', 470], ['kueken', 480],
    ['matschpfuetze', 455], ['traktor', 460], ['huehnerstall', 400]]) neue[kurz] = neu(g, T(kurz), x);
  const tr = neue.traktor;
  typ(g, T('traktor')).use.start(g.S, figur(g, 'papa'), tr);
  for (let s = 0; s < 300; s++) {
    g.run(1);
    d.tickSlow(g.S);
    for (const o of g.S.objects) { const t = typ(g, o.type); if (t && t.tick && o.type.indexOf(ID) === 0) for (let k = 0; k < 10; k++) t.tick(g.S, o, 0.1); }
  }
  typ(g, T('traktor')).use.end(g.S, figur(g, 'papa'), tr);
  assert.strictEqual(tr.x, 460);
  g.check();
  assert.ok(JSON.stringify((g.S.ext && g.S.ext[ID]) || {}).length < 20480);
});
