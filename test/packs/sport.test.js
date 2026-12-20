// Tests für das Pack „Turnen & Toben“ (src/packs/27-sport.js), Kern-API 2.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'sport';
const T = (k) => ID + ':' + k;
const MIT_USE = ['trampolin', 'turnmatte', 'reifen', 'springseil', 'kletterwand', 'yogamatte'].map(T);
const ALLE = MIT_USE.concat([T('ball')]);

const spiel = (seed) => H.game({ packs: [ID], seed: seed || 1 });
const def = (g) => g.PS.Packs.def(ID);
const api = (g) => g.PS.Packs.api(ID);
const plain = (v) => JSON.parse(JSON.stringify(v));
const figur = (g, id) => g.PS.Sim.findChar(g.S, id);

function stelle(g, type, level, x) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });
  assert.ok(o, type + ' hingestellt');
  return o;
}
function rechteck(g, o) { const r = g.PS.Loc.of(o).objRect(o); r.cx = r.x + r.w / 2; return r; }
function tippe(g, o) { def(g).types[o.type].tap(g.S, o, rechteck(g, o)); }
function klaenge(g) { const list = []; g.PS.hooks.sfx = (name) => list.push(name); return list; }
function benutzt(g, c, o) { g.PS.Sim._internal.beginUse(g.S, c, o.id, 0); return c; }
function zaehlKontext(g) { const cc = g.PS.Debug.countingContext(); g.PS.Art.begin(cc, H.VIEW); return cc; }
// Figur mit der echten Pipeline zeichnen: Rechtecke, Bilder, NaN, Zufall, fehlende Frames
function zeichneFigur(g, c) {
  const cc = zaehlKontext(g), r0 = g.PS.U.rngCalls(), m0 = H.missingNow(g.PS);
  g.PS.Art.drawChar(g.S, c);
  return { n: cc.counts.fillRect, img: cc.counts.drawImage, nan: cc.counts.nan, rng: g.PS.U.rngCalls() - r0, miss: H.missingSince(g.PS, m0) };
}
// Namen aller über PS.Sprites.draw gezeichneten Frames (auch umgefärbte und gespiegelte) mit pal/flip mitschreiben
function bilderVon(g, fn) {
  const SP = g.PS.Sprites, alt = SP.draw, list = [];
  SP.draw = function (ctx, name, x, y, o) {
    const ok = alt.apply(this, arguments);
    if (ok) list.push({ name, pal: (o && o.pal) || null, flip: !!(o && o.flip), x, y });
    return ok;
  };
  try { fn(); } finally { SP.draw = alt; }
  return list;
}

test('Pack aktiviert ohne Fehler: Geräte, Posen, Klänge, Aktionen, Rad-Symbol; ohne geld alles gratis', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(plain(PS.Packs.errors().map((e) => e.id + ': ' + e.msg)), []);
  for (const t of ALLE) assert.ok(PS.R.types[t], t);
  for (const p of ['trampolin', 'turnen', 'hullern', 'seilspringen', 'klettern', 'yoga', 'dehnen', 'fangen', 'hochwerfen']) assert.ok(PS.R.poses[T(p)], p);
  for (const k of Object.keys(def(g).sounds)) assert.ok(PS.audio.has(k), k);
  for (const a of ['morgengymnastik', 'ballspielen', 'radschlagen']) assert.ok(PS.R.actions[T(a)], a);
  assert.ok(PS.R.icons[PS.R.actions[T('ballspielen')].ring.icon]);
  assert.ok(PS.R.items[T('ball')] && PS.R.render.some((h) => h.id === T('baelle')));
  for (const t of MIT_USE) assert.strictEqual(PS.R.types[t].skill, 'sport', t + ': übt sport');
  // Geld „aus“ bzw. ohne Pack geld: Preise stehen nur im Katalog, bezahlen klappt immer
  assert.strictEqual(PS.Wallet.enabled(g.S), false);
  assert.strictEqual(PS.Wallet.price(T('trampolin')), 8);
  assert.strictEqual(PS.Wallet.pay(g.S, 8), true);
});

test('Jedes Gerät mit Figur: sie geht hin, turnt und hat danach mehr Spaß', () => {
  for (const type of MIT_USE) {
    const g = spiel(3);
    const o = stelle(g, type, 0, 300);
    const kind = figur(g, 'kind');
    kind.needs.fun = 20;
    assert.ok(g.PS.Sim.Cmd.use(g.S, kind, o), type + ': Cmd.use');
    let dran = false;
    for (let i = 0; i < 40 && !dran; i++) { g.run(1); dran = !!(kind.use && kind.use.objId === o.id); }
    assert.ok(dran, type + ': Kind benutzt es');
    g.run(6);
    assert.ok(kind.needs.fun > 50, type + ': Spaß ' + kind.needs.fun.toFixed(1));
    g.check();
  }
});

test('Antippen ohne Figur: jedes Ding antwortet mit Bild und Ton, Durchwechseln', () => {
  const g = spiel();
  const toene = klaenge(g);
  for (const type of ALLE) {
    const o = stelle(g, type, 0, 300);
    const vorher = { n: toene.length, p: g.S.particles.length, s: JSON.stringify(o.state) };
    tippe(g, o);
    assert.ok(toene.length > vorher.n, type + ': kein Ton');
    assert.ok(g.S.particles.length > vorher.p || JSON.stringify(o.state) !== vorher.s, type + ': keine sichtbare Reaktion');
  }
  const finde = (t) => g.S.objects.find((o) => o.type === T(t));
  const matte = finde('turnmatte'), reifen = finde('reifen'), yoga = finde('yogamatte'), tramp = finde('trampolin');
  const folge = [];
  for (let i = 0; i < 3; i++) { tippe(g, matte); folge.push(matte.state.v); }
  assert.deepStrictEqual(folge, [2, 0, 1], 'Matte: nächstes Kunststück');
  const farben = [];
  for (let i = 0; i < 4; i++) { tippe(g, reifen); farben.push(reifen.state.farbe); }
  assert.deepStrictEqual(farben, [2, 3, 0, 1], 'Reifen: nächste Farbe vorne');
  const r0 = yoga.state.rolled;
  tippe(g, yoga);
  assert.strictEqual(yoga.state.rolled, !r0, 'Yogamatte: auf- bzw. ausgerollt');
  tippe(g, yoga);
  assert.strictEqual(yoga.state.rolled, r0, 'Yogamatte: zweimal getippt wieder wie vorher');
  // Trampolin: schnell hintereinander höher (4 Stufen), nach einer Pause wieder klein
  for (let i = 0; i < 5; i++) tippe(g, tramp);
  assert.strictEqual(tramp.state.hops, 4);
  g.S.time += 3;
  tippe(g, tramp);
  assert.strictEqual(tramp.state.hops, 1);
});

test('Antippen über den Kern (Funktions-Tipps)', () => {
  const g = spiel();
  const o = stelle(g, T('reifen'), 0, 300);
  g.PS.Sim.Cmd.tapObj(g.S, o);
  assert.strictEqual(o.state.farbe, 1);
});

test('Trampolin: jeder Hüpfer höher, ganz oben ein Salto ab 3 Sternen (einmal je Benutzen)', () => {
  const g = spiel();
  const PS = g.PS, o = stelle(g, T('trampolin'), 0, 420), kind = benutzt(g, figur(g, 'kind'), o);
  const hoehen = [];
  for (let k = 0; k < 7; k++) { kind.use.t = k * 0.6 + 0.3; hoehen.push(api(g).sprunghoehe(g.S, kind)); }
  for (let k = 1; k < hoehen.length; k++) assert.ok(hoehen[k] >= hoehen[k - 1], 'Höhen ' + hoehen);
  assert.ok(hoehen[0] < hoehen[6] && hoehen[6] <= 18, 'Höhen ' + hoehen);
  const pose = PS.R.poses[T('trampolin')], u = def(g).types[o.type].use;
  const saltos = [];
  PS.on(T('salto'), (e) => saltos.push(e.c.id));
  u.start(g.S, kind, o);
  kind.use.t = 6.3; pose.fx.run(g.S, kind, o);
  assert.deepStrictEqual(saltos, [], 'ohne Können kein Salto');
  PS.Skills.level = () => 3;
  u.start(g.S, kind, o);
  kind.use.t = 1.5; pose.fx.run(g.S, kind, o);
  assert.deepStrictEqual(saltos, [], 'erst ganz oben');
  kind.use.t = 6.3; pose.fx.run(g.S, kind, o); pose.fx.run(g.S, kind, o);
  assert.deepStrictEqual(saltos, ['kind']);
  assert.deepStrictEqual(plain(pose.legs(1, kind)), [-2, -2], 'Hocke in der Luft');
  assert.deepStrictEqual(plain(pose.anchor(g.S, kind, o)), { x: kind.x, y: kind.y - api(g).sprunghoehe(g.S, kind) });
});

test('Kunststücke: Matte wechselt durch, Salto erst ab 3 Sternen; alle Bilder im Budget, ohne Zufall', () => {
  const g = spiel();
  const PS = g.PS, o = stelle(g, T('turnmatte'), 1, 240), u = def(g).types[o.type].use;
  const kind = benutzt(g, figur(g, 'kind'), o);
  o.state.v = 0;                         // beginUse hat schon einmal weitergeschaltet
  const folge = [];
  for (let i = 0; i < 4; i++) { u.start(g.S, kind, o); folge.push(api(g).kunststueck(g.S, kind)); }
  assert.deepStrictEqual(folge, [0, 1, 2, 0]);
  PS.Skills.level = () => 3;
  o.state.v = 2;
  for (let i = 0; i < 3; i++) { u.start(g.S, kind, o); folge.push(api(g).kunststueck(g.S, kind)); }
  assert.deepStrictEqual(folge.slice(4), [2, 3, 0]);
  // Zeichnen über die Figuren-Pipeline: jedes Kunststück in jeder Phase, für Kind und Mama
  const mama = benutzt(g, figur(g, 'mama'), o);
  const max = PS.LIMITS.rectsPerChar;
  for (const c of [kind, mama]) {
    for (let k = 0; k < 4; k++) {
      c.ext.sport.k = k;
      for (let p = 0.02; p < 1; p += 0.08) {
        c.use.t = p * 2.4;
        const r = zeichneFigur(g, c), wo = c.id + ' Kunststück ' + k + ' p ' + p.toFixed(2);
        assert.ok(r.n + r.img > 0 && r.n <= max && r.img <= 24 && r.nan === 0 && r.rng === 0 && !r.miss.length, wo + ': ' + JSON.stringify(r));
      }
    }
  }
  // Überlagerungen (Reifen um die Hüfte, Seil) in beiden Takten
  for (const [typ, x] of [['reifen', 60], ['springseil', 380]]) {
    benutzt(g, kind, stelle(g, T(typ), 1, x));
    for (const t of [0.1, 0.3]) {
      kind.anim = t;
      const r = zeichneFigur(g, kind);
      assert.ok(r.n + r.img > 0 && r.n <= max && r.nan === 0 && r.rng === 0 && !r.miss.length, typ + ': ' + JSON.stringify(r));
    }
  }
});

test('Toben macht müde: Energie sinkt schneller, beim Yoga nicht', () => {
  const g = spiel();
  const f = def(g).filters.needDecay, kind = figur(g, 'kind'), mama = figur(g, 'mama');
  const e = (c, need) => ({ S: g.S, c, need, dl: 1 });
  assert.strictEqual(f(0.16, e(kind, 'energy')), 0.16, 'ohne Toben normal');
  benutzt(g, kind, stelle(g, T('trampolin'), 0, 420));
  assert.ok(f(0.16, e(kind, 'energy')) > 0.3);
  assert.strictEqual(f(0.36, e(kind, 'fun')), 0.36, 'nur Energie');
  benutzt(g, mama, stelle(g, T('yogamatte'), 0, 300));
  assert.strictEqual(f(0.16, e(mama, 'energy')), 0.16, 'Yoga ist ruhig');
});

test('Eigene Aktionen: Morgengymnastik der Großen, Rad schlagen, Ballspiel zu zweit (nur mit Ball)', () => {
  const g = spiel();
  const PS = g.PS, A = PS.R.actions, S = g.S;
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => figur(g, id));
  const ctx = { chars: S.chars, objects: S.objects, nearest: () => null };
  S.clock = PS.Cal.at(S, 7, 30);
  assert.ok(A[T('morgengymnastik')].plan(S, mama, ctx).score > 0);
  assert.strictEqual(A[T('morgengymnastik')].plan(S, kind, ctx), null, 'Kinder turnen anders');
  const matte = stelle(g, T('yogamatte'), 0, 300);
  assert.strictEqual(A[T('morgengymnastik')].plan(S, mama, Object.assign({}, ctx, { nearest: () => matte })).target, matte.id);
  PS.Settings.set(ID, 'morgengymnastik', false);
  assert.strictEqual(A[T('morgengymnastik')].plan(S, mama, ctx), null, 'Elternschalter aus');
  PS.Settings.set(ID, 'morgengymnastik', true);
  S.clock = 0.3;
  assert.strictEqual(A[T('morgengymnastik')].plan(S, mama, ctx), null, 'nur morgens');
  kind.needs.energy = 80; kind.needs.fun = 50;
  assert.ok(A[T('radschlagen')].plan(S, kind, ctx).score > 0);
  kind.needs.energy = 30;
  assert.strictEqual(A[T('radschlagen')].plan(S, kind, ctx), null, 'zu müde');
  assert.strictEqual(A[T('radschlagen')].plan(S, mama, ctx), null);
  const ring = A[T('ballspielen')].ring;
  assert.strictEqual(A[T('ballspielen')].plan(S, kind, ctx), null, 'ohne Ball kein Ballspiel');
  assert.strictEqual(ring.when(S, kind, mama), false, 'Rad: ohne Ball kein Eintrag');
  const ball = stelle(g, T('ball'), kind.level, 300);
  assert.strictEqual(ring.when(S, kind, mama), true, 'Ball liegt im Ort');
  PS.World.removeObject(S, ball.id);
  assert.ok(PS.Sim.give(S, mama, T('ball')));
  assert.strictEqual(ring.when(S, kind, mama), true, 'Ball in der Hand');
  assert.ok(PS.Sim.give(S, kind, T('ball')));
  const p = A[T('ballspielen')].plan(S, kind, ctx);
  assert.ok(p && p.score > 0 && ['mama', 'papa'].includes(p.target));
  S.clock = 0.85;
  assert.strictEqual(A[T('ballspielen')].plan(S, kind, ctx), null, 'nachts nicht');
  // Mit echter Autonomie: Mama wählt morgens die Gymnastik
  S.clock = PS.Cal.at(S, 7, 30);
  for (const c of [mama, papa]) for (const n of Object.keys(c.needs)) c.needs[n] = 90;
  assert.ok(g.rank(mama).some((r) => r.id === T('morgengymnastik')));
});

test('Ballspiel: Würfe, jeder 4. daneben (alle lachen), Ball wird gezeichnet', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, i = api(g)._intern;
  const d = S.ext.sport;
  const [mama, kind] = ['mama', 'kind'].map((id) => figur(g, id));
  kind.level = 0; kind.x = 120; kind.y = 190; mama.x = 150;
  for (const c of [mama, kind]) { c.mode = 'use'; c.use = { objId: null, slot: 0, t: 0, pose: T('fangen') }; }
  d.spiele.push({ id: 1, wer: ['kind', 'mama'], loc: 'zuhause', level: 0, x: 135, t: 0, wurf: 0, pause: 0, miss: false,
    seed: 0, warte: 0, ok: false, ende: false, ball: null, rest: 12 });
  i.pruefeSpiele(S);
  assert.strictEqual(d.spiele[0].ok, true, 'beide sind da');
  assert.ok(api(g).imSpiel(S, kind));
  const toene = klaenge(g);
  for (let k = 0; k < 4; k++) i.tickSpiele(S, 1.01);
  assert.strictEqual(d.spiele[0].wurf, 4);
  assert.strictEqual(d.wuerfe, 4);
  assert.ok(toene.filter((x) => x === 'giggle').length >= 2, 'daneben: alle lachen ' + toene);
  assert.ok(toene.includes(T('ball_catch')));
  i.tickSpiele(S, 0.4);
  const cc = PS.Debug.countingContext({ sprites: true }), r0 = PS.U.rngCalls();
  PS.Art.begin(cc, H.VIEW);
  i.zeichneBaelle(PS.Art, S, { loc: 'zuhause' });
  assert.ok(cc.counts.drawImage === 1 && cc.counts.fillRect === 0 && cc.counts.nan === 0 && PS.U.rngCalls() === r0, JSON.stringify(cc.counts));
  assert.deepStrictEqual(plain(cc.sprites), [T('ball.flug.rot')], 'HD: fliegender Ball als Bild');
  // Wer nicht mehr fängt, ist raus; allein ist das Spiel vorbei
  mama.mode = 'idle'; mama.use = null;
  for (let k = 0; k < 22; k++) i.pruefeSpiele(S);
  assert.strictEqual(d.spiele.length, 0);
});

test('Ballspiel über walkTo/busy: Ball aus dem Ort ins Spiel und zurück, Mitspielen, Ende für alle', () => {
  const g = spiel();
  const S = g.S, PS = g.PS, [papa, kind, mama] = ['papa', 'kind', 'mama'].map((id) => figur(g, id));
  const ball = stelle(g, T('ball'), kind.level, 200);
  ball.state.farbe = 2;
  assert.ok(api(g).ballspiel(S, kind, papa, true));
  assert.ok(!PS.Sim.findObj(S, ball.id), 'der Ball ist im Spiel');
  let ok = false;
  for (let i = 0; i < 30 && !ok; i++) { g.run(1); ok = !!(api(g).spiele(S)[0] || {}).ok; }
  assert.ok(ok, 'beide fangen');
  const e = PS.emit('charDropped', { S, c: mama, onChar: papa, handled: false });
  assert.strictEqual(e.handled, true, 'Mama spielt mit');
  PS.Settings.set(ID, 'ballspiel', false);   // kein neues Spiel von selbst, sobald dieses vorbei ist (Zufall)
  g.run(40);
  assert.deepStrictEqual(plain(api(g).spiele(S)), [], 'Spiel vorbei');
  assert.ok(api(g).zaehler(S).wuerfe >= 8, 'Würfe: ' + api(g).zaehler(S).wuerfe);
  for (const c of [papa, kind, mama]) assert.ok(!(c.mode === 'busy' && c.busy.action === T('ballspielen')), c.id + ' fängt nicht mehr');
  const zurueck = S.objects.filter((o) => o.type === T('ball'));
  assert.strictEqual(zurueck.length, 1, 'Ball liegt wieder da');
  assert.strictEqual(zurueck[0].state.farbe, 2);
  g.check();
});

test('Ohne Gerät (busy ohne Objekt, fx.noObj): Rad, Dehnen und Fangen mit Funken und Tönen', () => {
  const g = spiel();
  const S = g.S, PS = g.PS, A = PS.R.actions, [kind, mama, papa] = ['kind', 'mama', 'papa'].map((id) => figur(g, id));
  const toene = klaenge(g), puffs = [], puff0 = PS.Sim.puff;
  PS.Sim.puff = function (S2, loc, art) { puffs.push(art); return puff0.apply(this, arguments); };
  const zahl = (list, x) => list.filter((y) => y === x).length;
  // Rad: Plumps beim Aufsetzen, Sterne bei der Landung, Ta-da nur einmal (in done)
  assert.ok(A[T('radschlagen')].run(S, kind, {}));
  g.run(2.6);
  assert.ok(toene.includes(T('mat_flump')) && zahl(toene, T('trick_tada')) === 1, 'Rad: ' + toene);
  assert.ok(puffs.includes(T('puste')) && zahl(puffs, 'star') >= 2, 'Rad: ' + puffs);
  // Dehnen im Stehen (Morgengymnastik ohne Matte): leiser Gong und Funkeln
  toene.length = 0; puffs.length = 0;
  assert.ok(A[T('morgengymnastik')].run(S, mama, { target: null }));
  assert.strictEqual(mama.busy.pose, T('dehnen'));
  g.run(8.2);
  assert.ok(zahl(toene, T('yoga_chime')) >= 2 && zahl(puffs, 'sparkle') >= 2, 'Dehnen: ' + toene + ' / ' + puffs);
  // Fangen: Funken beim Fangen, einmal je Wurf (nicht alle 0,2 s)
  puffs.length = 0;
  stelle(g, T('ball'), kind.level, 200);
  assert.ok(api(g).ballspiel(S, kind, papa, true));
  let ok = false;
  for (let i = 0; i < 30 && !ok; i++) { g.run(1); ok = !!(api(g).spiele(S)[0] || {}).ok; }
  assert.ok(ok, 'beide fangen');
  const w0 = api(g).zaehler(S).wuerfe, f0 = zahl(puffs, 'sparkle');
  g.run(6);
  const w = api(g).zaehler(S).wuerfe - w0, f = zahl(puffs, 'sparkle') - f0;
  assert.ok(w >= 4 && f >= 2 && f <= w + 1, 'Würfe ' + w + ', Funken ' + f);
  PS.Sim.puff = puff0;
  g.check();
});

test('Ball zuwerfen: Figur mit Ball auf eine andere fallen lassen, danach Fangen statt Umarmung', () => {
  const g = spiel();
  const S = g.S, PS = g.PS, kind = figur(g, 'kind'), papa = figur(g, 'papa');
  assert.ok(PS.Sim.give(S, kind, T('ball')));
  PS.Sim.Cmd.pickUp(S, kind);
  const r = PS.Art.charBox(papa);
  PS.Sim.Cmd.drop(S, kind, (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2);
  assert.strictEqual(papa.item, T('ball'), 'Geschenk');
  let ok = false;
  for (let i = 0; i < 40 && !ok; i++) { g.run(0.5); ok = !!(api(g).spiele(S)[0] || {}).ok; }
  assert.ok(ok, 'beide spielen Fangen');
  assert.strictEqual(papa.item, null, 'der Ball ist im Spiel');
  g.run(30);
  assert.ok([kind, papa].some((c) => c.item === T('ball')), 'danach hält ihn der letzte Fänger');
  g.check();
});

test('Spielstand: Unsinn wird gesäubert, Spiele bleiben erhalten, hin und zurück', () => {
  const g = spiel();
  const s = def(g).save.sanitize;
  const leer = plain(s(undefined));
  assert.deepStrictEqual(leer, { huepfer: 0, kunststuecke: 0, gipfel: 0, wuerfe: 0, gym: 0, naechstes: 1, spiele: [] });
  assert.deepStrictEqual(plain(s({ huepfer: 'viel', gym: -3, spiele: 'nein', naechstes: NaN })), leer);
  const roh = { huepfer: 5, spiele: [{ id: 7, wer: ['kind', 'kind', 'mama', 3], loc: 'zuhause', x: 'x', t: 99 },
    { id: 8, wer: ['kind'], loc: 'zuhause' }, null] };
  const sauber = plain(s(roh));
  assert.strictEqual(sauber.spiele.length, 1);
  assert.deepStrictEqual(sauber.spiele[0].wer, ['kind', 'mama']);
  assert.strictEqual(sauber.spiele[0].t, 10);
  assert.strictEqual(sauber.naechstes, 8);
  assert.deepStrictEqual(plain(s(sauber)), sauber, 'zweimal gesäubert = gleich');
  const tr = stelle(g, T('reifen'), 0, 300);
  tr.state.farbe = 2;
  g.roundtrip();
  g.S.ext.sport.huepfer = 9;
  const wieder = g.reload();
  assert.strictEqual(wieder.S.ext.sport.huepfer, 9);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, tr.id).state.farbe, 2);
});

// ---------------------------------------------------------------------------
// HD-Bilder (plan/04 §5, H2 Teil 2): jedes Ding, jedes Bild, Overlays, Hand-Ding, Partikel; Rückfall ohne Bilder

test('HD: jedes Ding zeichnet in jedem Zustand genau sein Bild, ohne Rechtecke und ohne fehlende Frames', () => {
  const g = spiel();
  const PS = g.PS;
  const faelle = [
    ['trampolin', {}, ['trampolin']],
    ['trampolin', { wiggle: 0.3 }, ['trampolin.leicht', 'trampolin.teddy']],
    ['trampolin', { wiggle: 1.6, hops: 3 }, ['trampolin.tief', 'trampolin.teddy']],
    ['turnmatte', { v: 0 }, ['turnmatte.purzelbaum']], ['turnmatte', { v: 1 }, ['turnmatte.rad']],
    ['turnmatte', { v: 2 }, ['turnmatte.handstand']], ['turnmatte', { v: 3 }, ['turnmatte.salto']],
    ['reifen', { farbe: 0 }, ['reifen.rot']], ['reifen', { farbe: 1 }, ['reifen.gelb']],
    ['reifen', { farbe: 2 }, ['reifen.tuerkis']], ['reifen', { farbe: 3 }, ['reifen.rosa']],
    ['reifen', { farbe: 3, wiggle: 1 }, ['reifen.rosa.wackel.1']],
    ['springseil', {}, ['springseil']], ['springseil', { wiggle: 1 }, ['springseil.wackel.1']],
    ['kletterwand', {}, ['kletterwand']],
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => ['kletterwand', { open: 1, griff: n }, ['kletterwand.griff' + n]]),
    ['ball', { farbe: 0 }, ['ball.rot']], ['ball', { farbe: 1 }, ['ball.blau']], ['ball', { farbe: 2 }, ['ball.gelb']],
    ['ball', { farbe: 3 }, ['ball.gruen']], ['ball', { farbe: 1, wiggle: 1 }, ['ball.schatten', 'ball.blau']],
    ['yogamatte', { rolled: false }, ['yogamatte']], ['yogamatte', { rolled: true }, ['yogamatte.gerollt']],
  ];
  g.S.time = 0.15;                                   // Ball, Kuscheltier: gerade hoch in der Luft; Wackeln: 2. Bild
  for (const [typ, state, bilder] of faelle) {
    const r = g.draw(T(typ), { state });
    const wo = typ + ' ' + JSON.stringify(state) + ': ' + JSON.stringify(r);
    assert.deepStrictEqual(plain(r.sprites), bilder.map(T), wo);
    assert.ok(r.fillRect === 0 && r.drawImage === bilder.length && r.nan === 0 && r.rngCalls === 0, wo);
    assert.deepStrictEqual(plain(r.missing), [], wo);
  }
  // Jeder Typ hat sprite (Funktion), draw bleibt als Rückfall bis H3
  for (const t of ALLE) assert.ok(typeof PS.R.types[t].sprite === 'function' && typeof PS.R.types[t].draw === 'function', t);
  // Hüpfender Ball: Schatten 2 px eingerückt am Boden, Ball 6 px höher (Halbpixel-Raster des Typs)
  const o = { id: 'b', type: T('ball'), loc: 'zuhause', level: 0, x: 100, ext: {}, state: { farbe: 0, wiggle: 1 } };
  const r = PS.Loc.of(o).objRect(o);
  const cc = PS.Debug.countingContext({ log: true });
  PS.Art.begin(cc, H.VIEW);
  const list = bilderVon(g, () => PS.Art.drawObject(g.S, o, false));
  assert.deepStrictEqual(list.map((e) => e.name), [T('ball.schatten'), T('ball.rot')]);
  const wv = Math.round(Math.sin(g.S.time * 30) * 1.5 * 2) / 2;
  const img = cc.log.filter((l) => l[0] === 'I').map((l) => l.split(' ').slice(2, 4).map(Number));
  assert.deepStrictEqual(plain(img), [[r.x + wv + 2, r.y + r.h - 1], [r.x + wv, r.y - 6]]);
});

test('HD: benutzte Geräte zeigen das Bild ohne das Teil in der Hand, Überlagerungen und Hand-Ding als Bild', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const kind = figur(g, 'kind');
  for (const [typ, bild, over, takt] of [['reifen', 'reifen.gelb.benutzt', 'pose.sport:hullern.over.b7x5.gelb.', 6],
    ['springseil', 'springseil.benutzt', 'pose.sport:seilspringen.over.b7x5.', 4]]) {
    const o = stelle(g, T(typ), 1, 300);
    o.state.farbe = 1;
    benutzt(g, kind, o);
    if (typ === 'reifen') def(g).types[o.type].use.start(S, kind, o);
    kind.mode = 'use';
    let cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, H.VIEW);
    PS.Art.drawObject(S, o, false);
    assert.deepStrictEqual(plain(cc.sprites), [T(bild)], typ + ': am Ständer fehlt, was die Figur hält');
    for (const t of [0.1, 0.2]) {
      kind.anim = t;
      kind.use.t = t;
      cc = PS.Debug.countingContext({ sprites: true });
      PS.Art.begin(cc, H.VIEW);
      const m0 = H.missingNow(PS);
      PS.Art.drawChar(S, kind);
      const want = over + (Math.floor(t * takt) % 2);
      assert.ok(cc.sprites.includes(want), typ + ' ' + t + ': ' + cc.sprites.join(', ') + ' ohne ' + want);
      assert.deepStrictEqual(plain(H.missingSince(PS, m0)), []);
    }
    PS.Sim.cancel(S, kind);
  }
  // Hand-Ding: Ball in der Hand als Bild (Pivot = Handpunkt)
  const mama = figur(g, 'mama');
  assert.ok(PS.Sim.give(S, mama, T('ball')));
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, H.VIEW);
  PS.Art.drawChar(S, mama);
  assert.ok(cc.sprites.includes('item.sport:ball'), cc.sprites.join(', '));
  assert.strictEqual(PS.R.items[T('ball')].sprite, 'item.sport:ball', 'Name für hd/figuren');
  // Partikel: je ein Bild (≤ 3 Zeichenaufrufe), Mitte nach Pivot
  for (const k of ['federstrich', 'puste', 'kreide']) {
    const c2 = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(c2, H.VIEW);
    PS.R.particles[T(k)](PS.Art, { x: 50.3, y: 60.6, t: 0, life: 1, kind: T(k) }, 50, 61);
    assert.deepStrictEqual(plain(c2.sprites), ['p.sport:' + k], k);
    assert.strictEqual(c2.counts.fillRect, 0, k);
  }
  // Rad-Symbol des Ballspiels: icon.sport:ball über A.icon
  const c3 = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(c3, H.VIEW);
  PS.Art.icon(T('ball'), 10, 10);
  assert.deepStrictEqual(plain(c3.sprites), ['icon.sport:ball']);
});

test('HD: Turn-Kunststücke als Ganzkörper-Bilder je Rumpfklasse, umgefärbt, Rad gespiegelt, Kopf aus dem Kern', () => {
  const g = spiel();
  const PS = g.PS, o = stelle(g, T('turnmatte'), 1, 240);
  const kind = benutzt(g, figur(g, 'kind'), o), mama = benutzt(g, figur(g, 'mama'), o);
  const gesehen = new Set();
  for (const [c, b] of [[kind, 'b7x5'], [mama, 'b8x8']]) {
    for (let k = 0; k < 4; k++) {
      c.ext.sport.k = k;
      for (let p = 0.02; p < 1; p += 0.04) {
        c.use.t = c.anim = p * 2.4;
        const m0 = H.missingNow(PS);
        const cc = zaehlKontext(g);
        const list = bilderVon(g, () => PS.Art.drawChar(g.S, c));
        const wo = c.id + ' ' + k + ' ' + p.toFixed(2) + ': ' + JSON.stringify(list);
        const turn = list.filter((e) => e.name.indexOf('pose.sport:turnen.') === 0);
        assert.strictEqual(turn.length, 1, wo);
        assert.ok(turn[0].name.indexOf('pose.sport:turnen.' + b + '.') === 0 && turn[0].pal, wo);
        assert.deepStrictEqual(plain(H.missingSince(PS, m0)), [], wo);
        assert.ok(cc.counts.nan === 0 && cc.counts.drawImage <= 24, wo);
        gesehen.add(turn[0].name.slice(('pose.sport:turnen.' + b + '.').length) + (turn[0].flip ? '~' : ''));
      }
    }
  }
  for (const n of ['hocke', 'hocke.arme', 'arme', 'kugel', 'kugel.unten', 'handstand.0', 'handstand.1', 'graetsche', 'rad', 'rad~']) {
    assert.ok(gesehen.has(n), 'Bild ' + n + ' kommt vor: ' + [...gesehen].join(', '));
  }
  // Umfärben: Schlüsselfarben der Turn-Bilder → Haut, Haare, Hemd, Hose der Figur (ein Schlüssel je Figur und Klasse)
  kind.ext.sport.k = 2; kind.use.t = 0.5 * 2.4;
  const a = bilderVon(g, () => PS.Art.drawChar(g.S, kind))[0];
  const b2 = bilderVon(g, () => PS.Art.drawChar(g.S, kind))[0];
  assert.strictEqual(a.pal, b2.pal, 'Schlüssel aus dem Zwischenspeicher');
  assert.ok(/^pose\.sport:turnen\.b7x5\|/.test(a.pal), a.pal);
});

test('HD: Turn-Bilder nur in KEY-Farben aus tools/pixel/lib.mjs, umgefärbt mit PS.Art.figMap wie die Kern-Figuren', async () => {
  const path = require('path'), { pathToFileURL } = require('url');
  const lib = await import(pathToFileURL(path.join(H.ROOT, 'tools', 'pixel', 'lib.mjs')).href);
  const K = lib.KEY;
  // Blatt sport-figur: jeder Ton gehört zu einer Schlüsselrampe (alle fünf Töne werden umgefärbt), dazu nur Umriss
  // und Augenglanz. Früher eigene makeRamp-Rampen: deren Schatten und Lichter blieben auf dunkler Haut hell.
  const erlaubt = new Set([].concat(K.skin, K.hair, K.cloth1, K.cloth2, K.cheek, [K.eye, K.mouth, lib.PAL.ink, lib.PAL.eyeHi]));
  const img = lib.readPNG(path.join(H.ROOT, 'src', 'packs', '27-sport', 'art', 'sport-figur.png'));
  const fremd = new Set();
  for (const p of img.px) if (p && !erlaubt.has(p)) fremd.add(p);
  assert.deepStrictEqual([...fremd], [], 'Farben außerhalb von KEY');
  // Laufzeit: Umfärbe-Schlüssel = PS.Sprites.recolor(Gruppe, PS.Art.figMap(Aussehen, Hemd/Hose)), Kleid → Beine in Haut
  const g = spiel();
  const PS = g.PS, o = stelle(g, T('turnmatte'), 1, 240);
  const A = PS.Art;
  assert.deepStrictEqual(plain(A.FIG_KEY), plain({ skin: K.skin, hair: K.hair, cloth1: K.cloth1, cloth2: K.cloth2, cheek: K.cheek, eye: K.eye, mouth: K.mouth }));
  const kleider = PS.Sim.outfits();
  const kleid = kleider.findIndex((x) => x.style === 'dress'), hose = kleider.findIndex((x) => x.style !== 'dress');
  assert.ok(kleid >= 0 && hose >= 0, 'Kleid und Hose unter den Outfits');
  for (const id of ['kind', 'mama']) {
    const c = benutzt(g, figur(g, id), o);
    for (const [skin, nr] of [['#6e4430', hose], ['#fbe3cf', kleid], ['#c68a5c', hose]]) {
      c.look.skin = skin; c.look.hair = '#f2c14e'; c.look.outfit = nr;
      c.ext.sport.k = 2; c.use.t = c.anim = 0.5 * 2.4;
      const was = id + ' ' + skin + ' ' + kleider[nr].style;
      zaehlKontext(g);
      const bild = bilderVon(g, () => A.drawChar(g.S, c)).find((e) => e.name.indexOf('pose.sport:turnen.') === 0);
      assert.ok(bild && bild.pal, was);
      const gruppe = bild.name.split('.').slice(0, 3).join('.');
      const out = kleider[nr], raus = A.figMap(c.look, { shirt: out.shirt, pants: out.style === 'dress' ? skin : out.pants });
      assert.strictEqual(bild.pal, PS.Sprites.recolor(gruppe, raus), was);
      for (const t of [].concat(K.skin, K.hair, K.cloth1, K.cloth2)) assert.ok(raus[t] && raus[t] !== t, t + ' wird umgefärbt: ' + was);
    }
  }
});

test('HD-Rückfall: ohne Bilddaten zeichnen Dinge, Posen, Ball im Flug und Partikel wie bisher', () => {
  const g = H.game({ packs: [ID], seed: 1, art: false });
  const PS = g.PS;
  g.S.time = 0.15;
  for (const t of ALLE) {
    const r = g.draw(t, { state: { wiggle: 1 } });
    assert.ok(r.fillRect > 0 && r.drawImage === 0 && r.nan === 0, t + ': ' + JSON.stringify(r));
    assert.deepStrictEqual(plain(r.missing), [], t);
  }
  const o = stelle(g, T('turnmatte'), 1, 240), kind = benutzt(g, figur(g, 'kind'), o);
  for (let k = 0; k < 4; k++) {
    kind.ext.sport.k = k;
    for (let p = 0.02; p < 1; p += 0.12) {
      kind.use.t = p * 2.4;
      const r = zeichneFigur(g, kind);
      assert.ok(r.n > 0 && r.img === 0 && !r.miss.length, k + ' ' + p + ': ' + JSON.stringify(r));
    }
  }
  const cc = zaehlKontext(g);
  PS.R.particles[T('federstrich')](PS.Art, { x: 50, y: 60, t: 0, life: 1 }, 50, 60);
  assert.ok(cc.counts.fillRect === 3 && cc.counts.drawImage === 0);
});
