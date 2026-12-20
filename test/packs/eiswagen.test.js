// Tests für das Pack eiswagen (Eiswagen & Straßenbesuch), Kern-API 2.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'eiswagen';
const T = (n) => ID + ':' + n;
const TYP = { eis: T('wagen'), ballon: T('ballonmann'), seifen: T('seifenmann') };
const spiel = (seed) => H.game({ packs: [ID], seed: seed || 1 });
const probe = spiel();
const def = (g) => g.PS.Packs.def(ID);
const api = (g) => g.PS.Packs.api(ID);
const figur = (g, id) => g.PS.Sim.findChar(g.S, id);
const eigene = (g) => Object.keys(g.PS.R.types).filter((n) => n.indexOf(ID + ':') === 0);

function neu(g, type, x, extra) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level: 0, x });
  Object.assign(o.state, extra || {});
  return o;
}
function tippen(g, o) {
  const r = g.PS.Loc.of(o).objRect(o);
  g.PS.R.types[o.type].tap(g.S, o, Object.assign({ cx: r.x + r.w / 2 }, r));
}
// Besuch von Hand: Besucher steht (phase da) im Garten
function besuch(g, art) {
  const o = neu(g, TYP[art], 430, { fahrt: 0, weg: 0 });
  g.S.ext[ID].besuche = 7;
  g.S.ext[ID].besuch = { nr: 7, art, obj: o.id, phase: 'da', t: 0 };
  return o;
}
function satt(c) { for (const n in c.needs) c.needs[n] = 90; }
// Werte aus dem vm-Kontext (eigene Prototypen) vergleichbar machen
const js = (v) => JSON.parse(JSON.stringify(v));

test('registriert sich: Besucher, Ballons, Hand-Dinge, Posen, Klänge, Aktionen, Rad-Symbol', () => {
  const g = probe, PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.id + ': ' + e.msg), []);
  const own = eigene(g);
  assert.strictEqual(own.length, 7);
  for (const n of own) {
    const t = PS.R.types[n];
    assert.strictEqual(typeof t.tap, 'function', n + ': tap');
    assert.ok(t.use && PS.R.poses[t.use.pose], n + ': use mit eigener Pose');
    assert.ok(PS.audio.has(t.use.sfx), n + ': ' + t.use.sfx);
  }
  for (const s of api(g).SORTEN) assert.ok(PS.R.items[T('eis_' + s)].use.consume, s);
  for (const f of api(g).FARBEN) assert.strictEqual(PS.R.items[T('ballon_' + f)].objType, T('ballon_' + f));
  for (const s of ['ice_bell', 'menu_flip', 'ice_scoop', 'ice_lick', 'van_engine', 'balloon_squeak', 'bubble_blow', 'bubble_pop']) assert.ok(PS.audio.has(T(s)), s);
  for (const a of ['hinlaufen', 'eis_essen', 'zusammen']) assert.ok(PS.R.actions[T(a)], a);
  assert.ok(PS.R.icons[PS.R.actions[T('zusammen')].ring.icon]);
  assert.strictEqual(PS.Settings.get(ID, 'kommt'), 'oft');
  assert.strictEqual(PS.Packs.def(ID).coreApi, 2);
  // Belegungsplan: kein Besucher steht vor der Haustür (x 359–382)
  for (const art of api(g).ARTEN) {
    const o = neu(spiel(), TYP[art], 430);
    assert.ok(o.x >= 383, art);
  }
});

// Zustände zum Zeichnen: stehen, fahren, wenden/wegfahren, Sorten und Farben, leerer Strauß, Antippen
const ZEICHEN = [{}, { fahrt: 0.5 }, { fahrt: 0.4, weg: 1 }, { weg: 1 }, { v: 3, n: 5 }, { v: 2, n: 0, hops: 1 }, { fahrt: 1, weg: 1 }, { v: 1, hops: 0.6 }];
const zustand = (PS, n, st) => Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0 }, PS.R.types[n].state, st);
// Gespiegelte Bilder: der Zähl-Kontext nennt den Frame, das Spiegeln steht in opts.flip. mitFlip schreibt die
// Namen über PS.Sprites.draw mit (gespiegelt mit Endung '~flip'); bildName bleibt für Namen ohne Endung.
const bildName = (PS, s) => s;
function mitFlip(PS, fn) {
  const sd = PS.Sprites.draw, namen = [];
  PS.Sprites.draw = function (gg, n, x, y, o) { namen.push(n + (o && o.flip ? '~flip' : '')); return sd.apply(this, arguments); };
  try { fn(); } finally { PS.Sprites.draw = sd; }
  return namen;
}

test('HD: jeder Typ hat sprite und zeichnet in jedem Zustand nur aus Frames (keine fehlenden, ≤ 12 Aufrufe)', () => {
  const g = spiel(), PS = g.PS;
  assert.ok(PS.Sprites && PS.Sprites.has(T('wagen.erdbeere')), 'Bilddaten des Packs geladen');
  for (const time of [0, 0.37, 1.1, 12.3]) {
    g.S.time = time;
    for (const n of eigene(g)) {
      assert.ok(PS.R.types[n].sprite, n + ': sprite');
      for (const st of ZEICHEN) {
        for (const night of [false, true]) {
          const r = g.draw(n, { state: zustand(PS, n, st), night });
          r.sprites = r.sprites.map((x) => bildName(PS, x));
          const was = n + ' ' + JSON.stringify(st) + (night ? ' nachts' : '') + ' t=' + time;
          assert.deepStrictEqual(r.missing, [], was + ': fehlende Frames');
          assert.ok(r.drawImage >= 1, was + ': kein Bild');
          assert.ok(r.fillRect + r.drawImage <= 12, was + ': ' + r.fillRect + ' fillRect + ' + r.drawImage + ' drawImage');
          assert.ok(r.sprites.every((s) => s.indexOf(ID + ':') === 0 || s.indexOf('p.' + ID + ':') === 0), was + ': ' + r.sprites.join(', '));
          assert.strictEqual(r.nan, 0, was + ' NaN');
          assert.strictEqual(r.rngCalls, 0, was + ' Zufall');
        }
      }
    }
  }
});

test('HD: Bilder je Zustand (Sorte, Nacht, Fahren gespiegelt, Strauß, Blasen, Wippen)', () => {
  const g = spiel(), PS = g.PS;
  g.S.time = 0.37;
  const bilder = (n, st, night) => [...new Set(mitFlip(PS, () => g.draw(n, { state: zustand(PS, n, st), night })))];   // wie g.draw().sprites: je Name einmal
  assert.deepStrictEqual(bilder(TYP.eis, { v: 2 }), [T('wagen.vanille')]);
  assert.deepStrictEqual(bilder(TYP.eis, { v: 3 }, true), [T('wagen.regenbogen.nacht')]);
  assert.ok(/^eiswagen:wagen\.schoko\.faehrt\.[01]$/.test(bilder(TYP.eis, { v: 1, fahrt: 0.5 })[0]));
  assert.ok(/^eiswagen:wagen\.erdbeere\.nacht\.faehrt\.[01]~flip$/.test(bilder(TYP.eis, { fahrt: 0.5, weg: 1 }, true)[0]));
  assert.deepStrictEqual(bilder(TYP.eis, { weg: 1 }), [T('wagen.erdbeere') + '~flip']);
  // Ballonmann: Mann, Ballons der Maske 5 (rot, gelb), Mann noch einmal davor; laufend das Gehbild
  assert.deepStrictEqual(bilder(TYP.ballon, { n: 5 }), [T('ballonmann.leer'), T('ballon.rot'), T('ballon.gelb')]);
  assert.ok(bilder(TYP.ballon, { fahrt: 0.3 }).some((s) => /^eiswagen:ballonmann\.geht\.[01]$/.test(s)));
  assert.deepStrictEqual(bilder(TYP.seifen, {}), [T('seifenmann'), 'p.eiswagen:seifenblase.rosa', 'p.eiswagen:seifenblase.himmel', 'p.eiswagen:seifenblase.gelb']);
  assert.ok(/^eiswagen:seifenmann\.geht\.[01]$/.test(bilder(TYP.seifen, { fahrt: 0.6 }).join()));
  assert.ok(/^eiswagen:ballon_gruen\.wippen\.[012]$/.test(bilder(T('ballon_gruen'), {}).join()));
  // Spiegeln beim Wegfahren: gleiche Stelle wie ohne Spiegeln (im eigenen Rechteck), andere Quelle
  const log = (st) => {
    const cc = PS.Debug.countingContext({ log: true });
    PS.Art.begin(cc, H.VIEW);
    PS.Art.drawObject(g.S, { id: 'w', type: TYP.eis, loc: 'zuhause', level: 0, x: 430, state: zustand(PS, TYP.eis, st) }, false);
    return cc.log.filter((l) => l[0] === 'I');
  };
  const hin = log({ fahrt: 0.5 }), weg = log({ fahrt: 0.5, weg: 1 });
  assert.strictEqual(hin.length, 1);
  assert.strictEqual(hin[0].split(' ').slice(2, 6).join(' '), weg[0].split(' ').slice(2, 6).join(' '));
});

test('HD: Hand-Dinge, Tropf-Overlay und Partikel aus Frames; ohne Bilddaten die alten Rechtecke', () => {
  for (const art of [true, false]) {
    const g = art ? spiel() : H.game({ packs: [ID], seed: 1, art: false }), PS = g.PS;
    const cc = PS.Debug.countingContext({ sprites: true });
    const r0 = PS.U.rngCalls();
    const m0 = H.missingNow(PS);
    const namen = [];
    PS.Art.begin(cc, H.VIEW);
    // je Aufruf: mit Bilddaten genau ein Bild und kein Rechteck, ohne die alten Rechtecke (max)
    const zeichne = (was, max, fn) => {
      cc.reset();
      const gemalt = mitFlip(PS, fn);
      if (art) assert.ok(cc.counts.drawImage === 1 && cc.counts.fillRect === 0, was + ': ' + cc.counts.drawImage + '/' + cc.counts.fillRect);
      else assert.ok(cc.counts.drawImage === 0 && cc.counts.fillRect >= 1 && cc.counts.fillRect <= max, was + ': ' + cc.counts.fillRect);
      for (const n of art ? gemalt : cc.sprites) namen.push(n);
      assert.strictEqual(cc.counts.nan, 0, was);
    };
    for (const id of Object.keys(PS.R.items).filter((x) => x.indexOf(ID + ':') === 0)) {
      const sp = PS.R.items[id].sprite;
      assert.strictEqual(typeof sp === 'function' ? sp({}, null) : sp, 'item.' + id);
      for (const dir of [1, -1]) zeichne(id, 12, () => PS.R.items[id].draw(100, 120, dir));
    }
    for (const k of ['tropfen', 'seifenblase', 'streusel']) {
      for (const color of ['#f49ac1', '#a8744c', '#fff0b8', '#c9b6f2', undefined]) {
        zeichne(k, 3, () => PS.R.particles[T(k)](PS.Art, { seed: 0.7, color }, 50, 50));
      }
    }
    for (const s of ['erdbeere', 'schoko', 'vanille', 'regenbogen']) {
      zeichne(s, 1, () => PS.R.poses[T('schlecken')].overlay(g.S, { item: T('eis_' + s), x: 100, y: 190, dir: -1 }, { t: 0.6, handR: { x: 104, y: 170 } }));
    }
    if (art) {
      for (const n of ['pose.eiswagen:schlecken.over.schoko.2~flip', 'item.eiswagen:eis_vanille', 'item.eiswagen:ballon_blau~flip',
        'p.eiswagen:tropfen', 'p.eiswagen:tropfen.erdbeere', 'p.eiswagen:tropfen.schoko', 'p.eiswagen:tropfen.regenbogen',
        'p.eiswagen:seifenblase.gelb', 'p.eiswagen:streusel.gruen']) assert.ok(namen.includes(n), n + ' fehlt in ' + namen.join(', '));
    } else assert.deepStrictEqual(namen, []);
    assert.deepStrictEqual(H.missingSince(PS, m0), []);
    assert.strictEqual(PS.U.rngCalls(), r0);
  }
});

test('Zeichnen ohne Bilddaten (Rückfall bis H3): fahren, parken, wegfahren, nachts, Sorten und Farben im Budget', () => {
  const g = H.game({ packs: [ID], seed: 1, art: false }), PS = g.PS;
  g.S.time = 12.3;
  for (const n of eigene(g)) {
    for (const st of ZEICHEN) {
      for (const night of [false, true]) {
        const r = g.draw(n, { state: zustand(PS, n, st), night });
        assert.strictEqual(r.nan, 0, n + ' NaN');
        assert.strictEqual(r.rngCalls, 0, n + ' Zufall');
        assert.strictEqual(r.drawImage, 0, n);
        assert.ok(r.fillRect > 0 && r.fillRect <= 90, n + ': ' + r.fillRect + ' Rechtecke');
      }
    }
  }
});

test('Antippen: Wagen wechselt die Sorte, Ballonmann die vorhandene Farbe, Seifenmann pustet, Ballon wippt', () => {
  const g = spiel();
  const wagen = neu(g, TYP.eis, 430), folge = [];
  for (let i = 0; i < 5; i++) { tippen(g, wagen); folge.push(wagen.state.v); }
  assert.deepStrictEqual(folge, [1, 2, 3, 0, 1]);
  assert.ok(wagen.state.wiggle > 0);
  const bm = neu(spiel(), TYP.ballon, 440, { n: 0b1010, v: 1 }), farben = [];
  for (let i = 0; i < 3; i++) { tippen(probe, bm); farben.push(bm.state.v); }
  assert.deepStrictEqual(farben, [3, 1, 3]);                 // nur Blau (1) und Grün (3) sind noch da
  assert.strictEqual(bm.state.hops, 1);
  const g2 = spiel(), sm = neu(g2, TYP.seifen, 436), p0 = g2.S.particles.length;
  tippen(g2, sm);
  assert.ok(g2.S.particles.length >= p0 + 8);
  const ballon = neu(g2, T('ballon_rot'), 20);
  tippen(g2, ballon);
  assert.strictEqual(ballon.state.hops, 1);
  for (const o of [wagen, sm]) g.PS.Sim.Cmd.tapObj(g.S, o);   // über den Kern: wirft nicht
});

test('Eis holen: Waffel in die Hand (sonst gleich geschleckt); Geld aus gratis, sonst 1 Münze oder geschenkt', () => {
  const g = spiel(), PS = g.PS, o = besuch(g, 'eis');
  const kind = figur(g, 'kind');
  kind.needs.hunger = 30;
  o.state.v = 3;
  const log = [];
  PS.on(T('eis'), (e) => log.push(e.sorte + '/' + e.wie));
  api(g).kaufen(g.S, kind, o);
  if (kind.item) assert.strictEqual(kind.item, T('eis_regenbogen'));
  else assert.ok(kind.needs.hunger > 30, 'ohne Hand-Dinge wird gleich geschleckt');
  assert.strictEqual(g.S.ext[ID].eis, 1);
  assert.strictEqual(kind.ext[ID].nr, 7);
  // Geld an: reicht es, wird bezahlt; reicht es nicht, schenkt es der Verkäufer
  let bezahlt = 0, kann = true;
  Object.assign(PS.Wallet, { enabled: () => true, canPay: () => kann, pay: (S, n) => { bezahlt += n; return true; } });
  const mama = figur(g, 'mama');
  api(g).kaufen(g.S, mama, o);
  kann = false;
  api(g).kaufen(g.S, figur(g, 'papa'), o);
  assert.deepStrictEqual(log, ['regenbogen/gratis', 'regenbogen/bezahlt', 'regenbogen/geschenkt']);
  assert.strictEqual(bezahlt, 1);
});

test('Ballonmann: jede Farbe nur einmal, dann ist der Strauß leer; Seifenmann macht Spaß', () => {
  const g = spiel(), o = besuch(g, 'ballon'), farben = [];
  g.PS.on(T('ballon'), (e) => farben.push(e.farbe));
  for (let i = 0; i < 5; i++) {
    const c = figur(g, ['kind', 'mama', 'papa'][i % 3]);
    c.item = null;
    api(g).kaufen(g.S, c, o);
  }
  assert.deepStrictEqual(farben.slice().sort(), ['blau', 'gelb', 'gruen', 'rot']);
  assert.strictEqual(o.state.n, 0);
  const g2 = spiel(), sm = besuch(g2, 'seifen'), kind = figur(g2, 'kind');
  kind.needs.fun = 20;
  api(g2).kaufen(g2.S, kind, sm);
  assert.ok(kind.needs.fun >= 36);
});

test('Cmd.use: die ausgewählte Figur geht zum Wagen und holt ein Eis', () => {
  const g = spiel(), o = besuch(g, 'eis'), kind = figur(g, 'kind');
  satt(kind);
  assert.strictEqual(g.PS.Sim.Cmd.use(g.S, kind, o), true);
  g.run(40);
  g.check();
  assert.ok(g.S.ext[ID].eis >= 1 && (kind.ext[ID] || {}).nr === 7, 'Eis bekommen');
});

test('Autonomie: hinlaufen nur bei Besuch, bei Tag und nicht doppelt; Eis in der Hand wird geschleckt', () => {
  const g = spiel(), A = g.PS.R.actions, kind = figur(g, 'kind'), papa = figur(g, 'papa');
  const ctx = { dl: 1 };
  assert.strictEqual(A[T('hinlaufen')].plan(g.S, kind, ctx), null, 'ohne Besuch');
  const o = besuch(g, 'seifen');
  const pk = A[T('hinlaufen')].plan(g.S, kind, ctx), pp = A[T('hinlaufen')].plan(g.S, papa, ctx);
  assert.strictEqual(pk.target, o.id);
  assert.ok(pk.score > pp.score, 'Seifenblasen locken Kinder mehr als Erwachsene');
  assert.strictEqual(A[T('hinlaufen')].plan(g.S, kind, { dl: 0.2 }), null, 'nachts nicht');
  kind.ext = { [ID]: { nr: 7 } };
  assert.strictEqual(A[T('hinlaufen')].plan(g.S, kind, ctx), null, 'schon bedient');
  assert.strictEqual(A[T('eis_essen')].plan(g.S, kind), null);
  kind.item = T('eis_schoko');
  assert.ok(A[T('eis_essen')].plan(g.S, kind).score >= 70);
  assert.ok(A[T('zusammen')].ring.when(g.S, papa, kind));
});

test('Besuchsplan: nur warm, trocken und mit Einstellung; tickSlow ruft zur geplanten Stunde', () => {
  const g = spiel(), PS = g.PS, P = def(g);
  for (let i = 0; i < 20; i++) {
    for (const p of api(g).tagesplan(g.S)) {
      assert.ok(api(g).ARTEN.includes(p.art));
      assert.ok((p.h >= 10 && p.h <= 11) || (p.h >= 14 && p.h <= 15), 'Vormittag oder Nachmittag: ' + p.h);
    }
  }
  g.S.day = 24;                                             // Winter (8 Tage je Jahreszeit)
  P.tickSlow(g.S);
  assert.deepStrictEqual(js(g.S.ext[ID].plan), []);
  g.S.day = 9;                                              // Sommer, aber Regen
  g.S.env = { weather: 'regen', intensity: 0.5, temp: 16 };
  g.S.clock = PS.Cal.at(g.S, 15, 1);
  g.S.ext[ID].plan = [{ h: 15, art: 'eis' }];
  g.S.ext[ID].planTag = 9;
  P.tickSlow(g.S);
  assert.strictEqual(g.S.ext[ID].besuch, null, 'bei Regen kommt niemand');
  PS.Settings.set(ID, 'kommt', 'aus');
  assert.deepStrictEqual(js(api(g).tagesplan(g.S)), []);
  PS.Settings.set(ID, 'kommt', 'oft');
  g.S.env = { weather: 'klar', intensity: 0, temp: 22 };
  P.tickSlow(g.S);
  assert.strictEqual(api(g).besuch(g.S).art, 'eis');
});

test('Besuch kommt, bleibt, fährt weg und wird abgeholt', () => {
  const g = spiel();
  g.S.clock = g.PS.Cal.at(g.S, 14, 0);
  assert.ok(api(g).rufen(g.S, 'eis'));
  assert.strictEqual(api(g).rufen(g.S, 'ballon'), false, 'nur ein Besuch zur Zeit');
  const o = g.S.objects.find((x) => x.type === TYP.eis);
  assert.ok(o && o.state.fahrt === 1 && o.x >= 383);
  g.run(8);
  assert.strictEqual(api(g).besuch(g.S).phase, 'da');
  g.run(110);
  g.check();
  assert.strictEqual(api(g).besuch(g.S), null);
  assert.ok(!g.S.objects.some((x) => x.type === TYP.eis));
});

test('Autonomie mit Kern: Kinder laufen zum Seifenmann (rank)', () => {
  const g = spiel(), kind = figur(g, 'kind');
  g.S.clock = 0.4;
  besuch(g, 'seifen');
  satt(kind);
  kind.level = 0; kind.y = 190;
  assert.strictEqual(g.rank(kind)[0].id, T('hinlaufen'));
});

test('Spielstand: Unsinn wird gesäubert, verwaiste Besuche aufgeräumt, hin und zurück', () => {
  const g = spiel(), P = def(g);
  const leer = { besuche: 0, eis: 0, ballons: 0, planTag: -1, plan: [], besuch: null, karten: [] };
  assert.deepStrictEqual(js(P.save.sanitize(null)), leer);
  assert.deepStrictEqual(js(P.save.sanitize({ eis: 'viel', plan: 'x', besuch: { art: 'drache', obj: 3 } })), leer);
  const s = P.save.sanitize({ eis: 4.7, besuche: -3, plan: [{ h: 99, art: 'ballon' }, null, 5], besuch: { nr: 2, art: 'eis', obj: 'w', phase: '?', t: NaN } });
  assert.deepStrictEqual(js(s.plan), [{ h: 23, art: 'ballon' }]);
  assert.deepStrictEqual(js(s.besuch), { nr: 2, art: 'eis', obj: 'w', phase: 'geht', t: 0 });
  assert.strictEqual(s.eis, 4);
  assert.strictEqual(s.besuche, 0);
  // Besuch ohne Wagen wird vergessen; ein Wagen ohne Besuch fährt weiter
  g.S.ext[ID].besuch = { nr: 1, art: 'eis', obj: 'gibtsnicht', phase: 'da', t: 0 };
  P.loaded(g.S);
  assert.strictEqual(g.S.ext[ID].besuch, null);
  const o = neu(g, TYP.eis, 430);
  P.loaded(g.S);
  assert.strictEqual(g.S.ext[ID].besuch.obj, o.id);
  assert.strictEqual(o.state.weg, 1);
  const g2 = spiel();
  g2.run(5).roundtrip();
  besuch(g2, 'ballon').state.n = 5;
  g2.roundtrip();
  const w = g2.reload();
  assert.strictEqual(w.S.ext[ID].besuch.art, 'ballon');
  assert.strictEqual(w.PS.Sim.findObj(w.S, w.S.ext[ID].besuch.obj).state.n, 5);
});

// hd-fix (QA): Ballon in der Hand schwebt über dem Kopf, Eis beim Schlecken seitlich, Besucher vor dem Garten
test('HD-Fix: Ballon in der Hand schwebt über dem Kopf (Schnurlänge je Größe, Frames vorhanden)', () => {
  const g = spiel(), PS = g.PS;
  const KNOTEN = { '': 8, '.schnur14': 14, '.schnur17': 17, '.schnur20': 20 };
  for (const f of api(g).FARBEN) {
    const id = T('ballon_' + f), sp = PS.R.items[id].sprite;
    assert.strictEqual(typeof sp, 'function', id);
    for (const [stufe, m] of Object.entries(PS.R.stages)) {
      if (!m || !m.hh) continue;
      // Arm unten (0), hoch (1), vor dem Bauch (2): Hand und Scheitel wie in 41-figuren.js evaluate/hand
      const bodyTop = -m.lh - m.bh, headTop = bodyTop - m.hh + 1;
      for (const hy of [bodyTop + m.bh - 1, bodyTop - 6, bodyTop + Math.max(1, m.bh - 2)]) {
        const name = sp({ dir: -1 }, { handR: { x: 0, y: hy }, headTop });
        assert.ok(PS.Sprites.has(name), name);
        const k = KNOTEN[name.slice(('item.' + id).length)];
        assert.ok(hy - k <= headTop - 3, stufe + ' Hand ' + hy + ': Knoten ' + (hy - k) + ' nicht über dem Kopf ' + headTop);
      }
    }
    assert.strictEqual(sp({}, null), 'item.' + id);
  }
});

test('HD-Fix: Eis beim Schlecken seitlich (Arm 3), kleines Hand-Bild; Besucher vor allen Gartendingen', () => {
  const g = spiel(), PS = g.PS;
  assert.deepStrictEqual(js(PS.R.poses[T('schlecken')].arms(0)), [0, 3]);
  const eis = PS.Sprites.frame('item.' + T('eis_erdbeere'));
  assert.ok(eis && eis.w <= 10 && eis.h <= 16, 'Eis-Bild ' + (eis && eis.w + '×' + eis.h));
  const wagen = besuch(g, 'eis');
  const vor = ['sandbox', T('ballon_rot')].map((t) => g.PS.World.addObject(g.S, { type: t, loc: 'zuhause', level: 0, x: 440 })).filter(Boolean);
  assert.ok(vor.length >= 1);
  const order = PS.drawOrder(g.S);
  for (const o of vor) assert.ok(order.indexOf(wagen) > order.indexOf(o), o.type + ' liegt vor dem Wagen');
  for (const art of api(g).ARTEN) assert.ok(PS.R.types[TYP[art]].layer > PS.LAYER.SMALL && PS.R.types[TYP[art]].layer < PS.LAYER.HELD, art);
});
