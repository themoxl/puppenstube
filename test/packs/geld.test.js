// Pack geld (Münzen & Sparschwein): Dienst PS.Wallet, Anzeige, Sparschwein, Verkaufsstand, Wunschzettel,
// Fundmünzen, Rad-Eintrag, Spielstand.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const VIEW = { camX: 92, viewW: 320, H: 216, extra: 0, loc: 'zuhause' };

const spiel = (seed) => H.game({ packs: ['geld'], seed: seed || 1 });
const typ = (g, t) => g.PS.R.types[t];
const plain = (v) => JSON.parse(JSON.stringify(v));   // Objekte aus dem vm-Kontext vergleichbar machen

function obj(g, type, x, level) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level: level || 0, x });
  assert.ok(o, type);
  return o;
}
function tap(g, o) {
  const r = g.PS.Loc.get('zuhause').objRect(o);
  r.cx = r.x + r.w / 2;
  typ(g, o.type).tap(g.S, o, r);
}
function hud(g, opts) {
  const h = g.PS.R.ui.hud.find((x) => x.id === 'geld:anzeige');
  const cc = g.PS.Debug.countingContext({ sprites: true });
  const r0 = g.PS.U.rngCalls();
  const m0 = H.missingNow(g.PS);
  g.PS.Art.begin(cc, VIEW);
  h.draw(g.PS.Art, g.S, Object.assign({}, VIEW, opts), 162, 3);
  return { fillRect: cc.counts.fillRect, drawImage: cc.counts.drawImage || 0, sprites: cc.sprites, nan: cc.counts.nan,
    rng: g.PS.U.rngCalls() - r0, missing: H.missingSince(g.PS, m0) };
}

test('Pack ist aktiv, bietet PS.Wallet an, Startguthaben 10, HUD passt neben die Uhr', () => {
  const g = spiel();
  const P = g.PS.Packs;
  assert.ok(P.has('geld'));
  assert.strictEqual(P.provider('wallet').id, 'geld');
  assert.strictEqual(g.PS.Wallet.enabled(g.S), true);
  assert.strictEqual(g.PS.Wallet.balance(g.S), 10);
  assert.strictEqual(P.api('geld').stand(g.S), 10);
  assert.ok(g.PS.R.ui.hud.find((h) => h.id === 'geld:anzeige').w <= 28);
  for (const s of ['coin_clink', 'coin_rain', 'piggy_oink', 'stand_bell']) assert.ok(g.PS.audio.has('geld:' + s), s);
});

test('Belegungsplan: nur der Wunschzettel am Kühlschrank; Fundmünzen im Garten nie vor der Haustür', () => {
  const g = spiel(2);
  const S = g.S, L = g.PS.Loc.get('zuhause');
  const mine = S.objects.filter((o) => o.type.indexOf('geld:') === 0 && o.type !== 'geld:muenze');
  assert.deepStrictEqual(plain(mine.map((o) => [o.type, o.x])), [['geld:wunschzettel', 50]]);
  const tuer = L.hotspots.filter((h) => h.level === 0);
  for (let i = 0; i < 40; i++) {
    S.ext.geld.fundHeute = 0;
    for (const o of S.objects.filter((x) => x.type === 'geld:muenze')) g.PS.World.removeObject(S, o.id);
    const m = g.PS.Packs.api('geld').fund(S, 'garten');
    assert.ok(m, 'Fundmünze im Garten');
    assert.ok(L.isOutdoor(m.x + 5, L.floorY(0) - 2), 'draußen: ' + m.x);
    for (const h of tuer) assert.ok(m.x + 10 <= h.x0 || m.x >= h.x1, h.id + ': ' + m.x);
  }
});

test('Inhaltsregel: der Münzstand wird nie negativ, Unsinn zählt nicht', () => {
  const g = spiel();
  const W = g.PS.Wallet, S = g.S;
  assert.strictEqual(W.pay(S, 11), false);           // reicht nicht → nichts abgebucht
  assert.strictEqual(W.balance(S), 10);
  assert.strictEqual(W.pay(S, 4, { why: 'test' }), true);
  assert.strictEqual(W.balance(S), 6);
  for (const junk of [-5, NaN, 'viel', null, undefined, Infinity]) W.earn(S, junk);
  assert.strictEqual(W.balance(S), 6);
  W.earn(S, 2.7, { at: g.PS.Sim.findChar(S, 'mama') }); // Münzregen über Mama, ganze Münzen
  assert.strictEqual(W.balance(S), 8);
  assert.strictEqual(W.pay(S, -3), true);
  assert.strictEqual(W.balance(S), 8);
  W.earn(S, 1e12);
  assert.strictEqual(W.balance(S), 99999);
  assert.ok(W.pay(S, 99999) && W.balance(S) === 0 && !W.pay(S, 1) && W.balance(S) === 0);
  assert.ok(S._geld.flights.length > 0, 'Münzflüge zur Anzeige');
  g.run(5).check();
});

test('Geld „aus“: alles gratis, Anzeige weg, Münzen bleiben für später', () => {
  const g = spiel();
  const W = g.PS.Wallet, S = g.S;
  assert.strictEqual(W.balance(S), 10);
  typ(g, 'sofa').catalog = { group: 'test', price: 30 };
  assert.strictEqual(W.price('sofa'), 30);
  g.PS.Settings.set('geld', 'modus', 'aus');
  assert.strictEqual(W.enabled(S), false);
  assert.ok(W.canPay(S, 1e6) && W.pay(S, 500));
  assert.strictEqual(W.price('sofa'), 0);
  W.earn(S, 5);
  assert.strictEqual(S.ext.geld.muenzen, 10, 'Stand unverändert');
  const aus = hud(g);
  assert.strictEqual(aus.fillRect + aus.drawImage, 0);
  g.PS.Settings.set('geld', 'modus', 'sanft');
  assert.strictEqual(W.balance(S), 10);
});

test('Wunschzettel: merken ohne Doppelte, höchstens 6, Tippen kauft erst, wenn es reicht – nie mit Verlust', () => {
  const g = spiel();
  const W = g.PS.Wallet, S = g.S, api = g.PS.Packs.api('geld');
  typ(g, 'sofa').catalog = { group: 'test', price: 30 };
  assert.strictEqual(api.kaufen(S, { type: 'sofa' }), false);   // reicht nicht → Wunschzettel
  W.wish(S, { type: 'sofa' });
  assert.deepStrictEqual(plain(api.wuensche(S)), [{ type: 'sofa' }]);
  for (const t of ['tv', 'radio', 'lamp', 'plant', 'bush', 'flowers', 'easel']) W.wish(S, { type: t });
  assert.strictEqual(api.wuensche(S).length, 6);
  S.ext.geld.wuensche = [{ type: 'sofa' }];
  const z = obj(g, 'geld:wunschzettel', 66);
  tap(g, z);
  assert.strictEqual(W.balance(S), 10, 'reicht nicht: nichts bezahlt');
  assert.strictEqual(api.wuensche(S).length, 1);
  assert.ok(z.state.wiggle > 0, 'Bildchen hüpfen');
  W.earn(S, 25);
  let gekauft = null;
  g.PS.on('geld:gekauft', (e) => { gekauft = e; });
  tap(g, z);
  assert.strictEqual(W.balance(S), 5);
  assert.strictEqual(api.wuensche(S).length, 0);
  assert.strictEqual(gekauft.o.type, 'sofa');
  assert.strictEqual(gekauft.type, 'sofa');            // für einrichten: zählt als „schon gekauft“
});

test('Verkaufsstand: abgelegte Ware wird gekauft, die Münzen kommen in den Stapel', () => {
  const g = spiel(3);
  const S = g.S;
  const o = obj(g, 'geld:verkaufsstand', 400);
  o.state.ware = 'geld:muenze';
  o.state.warte = 0.5;
  typ(g, 'geld:verkaufsstand').tick(S, o, 1);         // Kunde kommt (oder kauft gleich, ohne Passanten)
  g.run(60);
  assert.strictEqual(o.state.ware, null);
  assert.strictEqual(g.PS.Wallet.balance(S), 11);
  g.check();
});

test('Antippen: Sparschwein grunzt und Münzen hüpfen; Anzeige hüpft; Fundmünze nie doppelt', () => {
  const g = spiel();
  const S = g.S;
  const p = obj(g, 'geld:sparschwein', 360);
  const n0 = S.particles.length;
  tap(g, p);
  assert.ok(p.state.wiggle > 0 && S.particles.length > n0);
  assert.ok(S.particles.some((x) => x.kind === 'geld:muenze'));
  g.PS.R.ui.hud.find((h) => h.id === 'geld:anzeige').tap(S, VIEW);
  assert.strictEqual(S._geld.hopT, S.time);
  const m = obj(g, 'geld:muenze', 120);
  tap(g, m);
  tap(g, m);
  assert.ok(!g.PS.Sim.findObj(S, m.id));
  assert.strictEqual(g.PS.Wallet.balance(S), 11, 'eine Münze zählt genau einmal');
});

test('Anzeige: Schale, Stapel, Säckchen, Truhe und Münzflüge ohne NaN, ohne Zufall, im Budget', () => {
  const g = spiel();
  const S = g.S;
  assert.strictEqual(g.PS.Wallet.balance(S), 10);
  for (const n of [0, 7, 42, 345, 12345]) {
    S.ext.geld.muenzen = n;
    for (const zahl of [true, false]) {
      g.PS.Settings.set('geld', 'zahl', zahl);
      const r = hud(g);
      assert.strictEqual(r.nan, 0);
      assert.strictEqual(r.rng, 0);
      assert.deepStrictEqual(r.missing, [], n + ': fehlende Frames');
      // HD: Schale, Stapel, Säckchen und Truhe sind Bilder (ui.geld:*), nur die Ziffern bleiben Rechtecke
      assert.ok(r.drawImage > 0 && r.drawImage <= 12, n + ': ' + r.drawImage + ' Bilder');
      assert.ok(r.sprites.every((s) => s.indexOf('ui.geld:') === 0), n + ': ' + r.sprites.join(', '));
      // ohne Zahl nur die helle Unterlage (spielbar-3, Rand + Fläche als Rechtecke)
      if (!zahl) assert.ok(r.fillRect <= 4, n + ': ohne Zahl nur die Unterlage: ' + r.fillRect);
      assert.ok(r.fillRect <= 60, n + ': ' + r.fillRect);
    }
  }
  g.PS.Wallet.earn(S, 6, { at: g.PS.Sim.findChar(S, 'papa') });
  g.PS.Wallet.pay(S, 3, { at: g.PS.Sim.findObj(S, 'sofa') });
  let flug = false;
  for (const dt of [0, 0.3, 0.6, 1, 2]) {
    S.time += dt;
    const r = hud(g, { camX: 0 });
    assert.ok(r.nan === 0 && r.fillRect <= 60 && r.missing.length === 0);
    if (r.sprites.includes('ui.geld:muenze.flug')) flug = true;
  }
  assert.ok(flug, 'Münzflüge als Bild ui.geld:muenze.flug');
  // Preis-Bildchen für Kacheln anderer Packs
  const api = g.PS.Packs.api('geld');
  assert.strictEqual(api.zeichnePreis(10, 40, 3, 1), 7);
  assert.strictEqual(api.zeichnePreis(10, 40, 30, 50), 9);
  assert.strictEqual(api.zeichnePreis(10, 40, 300, 0), 13);
});

test('Anzeige liegt auf einer hellen Unterlage in der eigenen Breite (QA: Zahl auf Dach und Schornstein unlesbar)', () => {
  const g = spiel();
  const S = g.S, h = g.PS.R.ui.hud.find((x) => x.id === 'geld:anzeige');
  const X = 162, Y = 4, creme = g.PS.C.white.toLowerCase();
  for (const n of [0, 7, 10, 20, 42, 61, 95, 100, 345, 9999]) {
    for (const zahl of [true, false]) {
      S.ext.geld.muenzen = n;
      S._geld = null;                                   // ohne Münzflüge und Hüpfen
      g.PS.Settings.set('geld', 'zahl', zahl);
      const cc = g.PS.Debug.countingContext({ log: true });
      g.PS.Art.begin(cc, VIEW);
      h.draw(g.PS.Art, S, VIEW, X, Y);
      // Rechtecke 'x,y,w,h,Farbe,…' und HD-Bilder 'I <frame> x y w h …' (Bilder müssen ebenfalls auf der Unterlage liegen)
      const rs = cc.log.map((l) => {
        if (l[0] === 'I') { const a = l.split(' '); return { x: +a[2], y: +a[3], w: +a[4], h: +a[5], col: a[1] }; }
        const a = l.split(','); return { x: +a[0], y: +a[1], w: +a[2], h: +a[3], col: a[4] };
      });
      const i = rs.findIndex((r) => r.col === creme && r.w >= 20 && r.h >= 15);
      assert.ok(i >= 0 && i <= 3, n + '/' + zahl + ': Unterlage zuerst');
      const f = rs[i];
      for (const r of rs.slice(0, i)) assert.ok(r.x >= X && r.x + r.w <= X + 28, 'Rand in der eigenen Breite');
      for (const r of rs.slice(i + 1)) {
        assert.ok(r.x >= f.x && r.x + r.w <= f.x + f.w && r.y >= f.y && r.y + r.h <= f.y + f.h,
          n + '/' + zahl + ': ' + JSON.stringify(r) + ' liegt auf der Unterlage ' + JSON.stringify(f));
      }
    }
  }
});

// QA (HD-Fix): bei 20 Münzen stand nur das Säckchen ohne Münze da, 10, 20 und 30 sahen gleich aus
test('Anzeige: Stapel nie leer, je voller Zehner ein Säckchen mehr im Haufen, ab 101 Truhe', () => {
  const g = spiel();
  const S = g.S, h = g.PS.R.ui.hud.find((x) => x.id === 'geld:anzeige');
  const bild = (n) => {
    S.ext.geld.muenzen = n;
    S._geld = null;
    const r = hud(g);
    const muenzen = r.sprites.filter((x) => x === 'ui.geld:muenze.stapel').length;
    const rest = r.sprites.filter((x) => x !== 'ui.geld:muenze.stapel');
    assert.strictEqual(r.nan, 0);
    assert.ok(r.drawImage <= 12, n + ': ' + r.drawImage + ' Bilder');
    return { muenzen, rest: rest.join(' ') };
  };
  assert.deepStrictEqual(bild(0), { muenzen: 0, rest: 'ui.geld:schale' });
  const sig = new Set();
  let vorher = null;
  for (let n = 1; n <= 130; n++) {
    const b = bild(n);
    const k = ((n - 1) % 10) + 1, saecke = Math.floor((n - 1) / 10);
    assert.strictEqual(b.muenzen, k, n + ': Stapel');
    assert.strictEqual(b.rest, n <= 10 ? '' : n <= 100 ? 'ui.geld:saecke.' + saecke : 'ui.geld:truhe', n + ': Haufen');
    if (n <= 101) {
      assert.ok(!sig.has(JSON.stringify(b)), n + ': sieht aus wie ein kleinerer Stand');
      sig.add(JSON.stringify(b));
    }
    // Stufen gehen sichtbar nur aufwärts: mehr Münzen im Stapel oder ein Säckchen (Truhe) mehr
    if (vorher && n <= 101) assert.ok(b.muenzen === vorher.muenzen + 1 || (b.muenzen === 1 && vorher.muenzen === 10), n);
    vorher = b;
  }
  assert.deepStrictEqual([10, 20, 30].map(bild), [
    { muenzen: 10, rest: '' }, { muenzen: 10, rest: 'ui.geld:saecke.1' }, { muenzen: 10, rest: 'ui.geld:saecke.2' }]);
  // Umfüllen: die Münze, die den vollen Stapel in den Haufen schiebt, lässt den Haufen hüpfen
  const lage = () => {
    const cc = g.PS.Debug.countingContext({ log: true });
    g.PS.Art.begin(cc, VIEW);
    h.draw(g.PS.Art, S, VIEW, 162, 3);
    const l = cc.log.find((x) => x.indexOf('I ui.geld:saecke.') === 0);
    return l ? { name: l.split(' ')[1], y: +l.split(' ')[3] } : null;
  };
  S.ext.geld.muenzen = 20;
  S._geld = null;
  const ruhe = lage();
  g.PS.Wallet.earn(S, 1, { at: g.PS.Sim.findChar(S, 'papa') });
  assert.deepStrictEqual(lage(), ruhe, 'Münze unterwegs: noch der volle Stapel');
  S.time += 0.7 + 0.15;
  const nach = lage();
  assert.strictEqual(nach.name, 'ui.geld:saecke.2');
  assert.ok(nach.y < ruhe.y, 'Haufen hüpft beim Umfüllen: ' + nach.y + ' / ' + ruhe.y);
  S.time += 1;
  assert.strictEqual(lage().y, ruhe.y, 'danach liegt er wieder still');
});

test('Unsinnsdaten werden gesäubert (sanitize ist auch der Initialisierer)', () => {
  const g = spiel();
  const s = g.PS.Packs.def('geld').save.sanitize;
  const clean = (d) => JSON.parse(JSON.stringify(s(d, 1, g.S)));
  assert.deepStrictEqual(clean(undefined), { muenzen: 10, wuensche: [], fundTag: 0, fundHeute: 0 });
  assert.deepStrictEqual(clean({ muenzen: 'viel', wuensche: 'x', fundHeute: 99 }), { muenzen: 0, wuensche: [], fundTag: 0, fundHeute: 5 });
  assert.strictEqual(clean({ muenzen: -5 }).muenzen, 0);
  assert.strictEqual(clean({ muenzen: 1e12 }).muenzen, 99999);
  const w = clean({ muenzen: 3, wuensche: [{ type: 'sofa' }, 7, { item: 'kochen:kuchen', preis: -2 }, { type: '<b>' }, null] }).wuensche;
  assert.deepStrictEqual(w, [{ type: 'sofa' }, { item: 'kochen:kuchen', preis: 0 }]);
});

test('Klänge laufen mit einem Ersatz-Synth und bleiben unter 2,5 s und leise', () => {
  const g = spiel();
  let maxV = 0;
  const tone = (c, d, t, o) => { maxV = Math.max(maxV, o.v || 0); return t + (o.a || 0) + (o.h || 0) + (o.r || 0.1); };
  const fake = { T: tone, N: tone, VO: tone };
  for (const n of ['coin_clink', 'coin_rain', 'piggy_oink', 'stand_bell']) {
    const end = g.PS.R.sounds['geld:' + n](fake, null, null, 10, 1, 1);
    assert.ok(end > 10 && end - 10 <= 2.5, n + ' dauert ' + (end - 10));
  }
  assert.ok(maxV <= 0.8);
});

test('Kind wirft am Sparschwein eine Münze ein (Spaß steigt)', () => {
  const g = spiel();
  const S = g.S, kind = g.PS.Sim.findChar(S, 'kind');
  const p = obj(g, 'geld:sparschwein', 360);
  kind.needs.fun = 30;
  assert.ok(g.PS.Sim.Cmd.use(S, kind, p));
  g.run(25);
  assert.ok(kind.needs.fun > 30);
  g.check();
});

test('Figuren heben eine Fundmünze von selbst auf', () => {
  const g = spiel(5);
  const S = g.S;
  S.clock = 0.3;
  const m = obj(g, 'geld:muenze', 150);
  const mama = g.PS.Sim.findChar(S, 'mama');
  for (const n in mama.needs) mama.needs[n] = 90;
  assert.ok(g.rank(mama).some((p) => p.id === 'geld:aufheben'));
  g.PS.Sim.Autonomy.runAction(S, mama, 'geld:aufheben', m.id, { fromUser: true });
  g.run(30);
  assert.ok(!g.PS.Sim.findObj(S, m.id));
  assert.strictEqual(g.PS.Wallet.balance(S), 11);
});

test('Rad-Eintrag „Münze schenken“: Kind bekommt eine Münze und wirft sie ein', () => {
  const g = spiel(7);
  const S = g.S, mama = g.PS.Sim.findChar(S, 'mama'), kind = g.PS.Sim.findChar(S, 'kind');
  assert.ok(g.PS.Sim.Autonomy.runAction(S, mama, 'geld:schenken', kind.id, { fromUser: true }));
  assert.strictEqual(kind.item, 'geld:muenze');
  assert.strictEqual(g.PS.Wallet.balance(S), 9);
  obj(g, 'geld:sparschwein', 360);
  g.run(60);
  assert.strictEqual(g.PS.Wallet.balance(S), 10, 'Münze ist wieder im Sparschwein');
});

test('Spielstand hin und zurück, ohne Pack und wieder mit', () => {
  const g = spiel();
  g.PS.Wallet.earn(g.S, 32);
  g.PS.Wallet.wish(g.S, { type: 'tv' });
  g.roundtrip();
  const ohne = g.reload({ exclude: ['geld'] });
  assert.strictEqual(ohne.PS.Wallet.enabled(ohne.S), false);
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext.geld.muenzen, 42);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(wieder.S.ext.geld.wuensche)), [{ type: 'tv' }]);
});

// HD (plan/04 §5, §9.2): jeder Typ zeichnet über sprite, in allen Zuständen ohne fehlende Frames und ohne Rechtecke
test('HD: alle Typen zeichnen über sprite – jeder Zustand ein Bild, Overlays im Budget, nichts fehlt', () => {
  const g = spiel();
  const { PS, S } = g;
  const T = (t) => PS.R.types[t];
  const types = Object.keys(PS.R.types).filter((t) => t.indexOf('geld:') === 0).sort();
  assert.deepStrictEqual(plain(types), ['geld:muenze', 'geld:sparschwein', 'geld:verkaufsstand', 'geld:wunschzettel']);
  const seen = new Set();
  function bild(type, state, night) {
    const r = g.draw(type, { state: state || {}, night: !!night });
    const what = type + ' ' + JSON.stringify(state || {});
    assert.deepStrictEqual(plain(r.missing), [], what + ': fehlende Frames');
    assert.strictEqual(r.fillRect, 0, what + ': Rechtecke statt Bild');
    assert.ok(r.drawImage >= 1 && r.drawImage <= 12, what + ': ' + r.drawImage + ' Bilder');
    assert.strictEqual(r.rngCalls, 0, what);
    assert.strictEqual(r.nan, 0, what);
    for (const n of r.sprites) seen.add(n);
    return plain(r.sprites);
  }
  for (const t of types) {
    assert.strictEqual(typeof T(t).sprite, 'function', t + ': sprite');
    assert.strictEqual(typeof T(t).draw, 'function', t + ': draw bleibt als Rückfall bis H3');
    for (const night of [false, true]) bild(t, {}, night);
  }
  // Sparschwein: leer, halb, voll, voll mit Funkeln (o.x = 100: (t + 37) % 4 < 0,35)
  for (const [n, time, want] of [[0, 0, 'leer'], [7, 0, 'halb'], [40, 0, 'voll'], [40, 3.05, 'voll.funkeln.0'], [40, 3.17, 'voll.funkeln.1'],
    [40, 3.3, 'voll.funkeln.2'], [40, 3.4, 'voll']]) {
    S.ext.geld.muenzen = n;
    S.time = time;
    assert.deepStrictEqual(bild('geld:sparschwein'), ['geld:sparschwein.' + want], n + ' Münzen, t=' + time);
  }
  S.time = 0;
  S.ext.geld.muenzen = 10;
  // Verkaufsstand: ruhig, Glocke, Ware mit eigenem Bild (Overlay item.*), unbekannte Ware (Päckchen), Funkeln
  assert.deepStrictEqual(bild('geld:verkaufsstand', { open: 0 }), ['geld:verkaufsstand']);
  for (const [time, k] of [[0, 0], [0.2, 1], [0.4, 2], [0.6, 3]]) {
    S.time = time;
    assert.deepStrictEqual(bild('geld:verkaufsstand', { open: 1 }), ['geld:verkaufsstand.klingeln.' + k], 't=' + time);
  }
  S.time = 0;
  assert.deepStrictEqual(bild('geld:verkaufsstand', { ware: 'geld:muenze', open: 0 }), ['geld:verkaufsstand', 'item.geld:muenze', 'p.geld:glanz.0']);
  assert.deepStrictEqual(bild('geld:verkaufsstand', { ware: 'gibt:esnicht', open: 1 }), ['geld:verkaufsstand.paeckchen.klingeln.0', 'p.geld:glanz.0']);
  S.time = 1;                                         // floor(1,5) % 3 ≠ 0: kein Funkeln
  assert.deepStrictEqual(bild('geld:verkaufsstand', { ware: 'gibt:esnicht', open: 0 }), ['geld:verkaufsstand.paeckchen']);
  // Wunschzettel: leer (Herz), mit Wünschen Bildchen (bekannt: Farbe aus dem Namen, unbekannt: grau), Glitzern
  S.time = 0;
  S.ext.geld.wuensche = [];
  assert.deepStrictEqual(bild('geld:wunschzettel'), ['geld:wunschzettel.leer']);
  S.ext.geld.wuensche = [{ type: 'sofa' }, { type: 'gibt:esnicht' }, { item: 'geld:muenze', preis: 1 }];
  const z = bild('geld:wunschzettel', { wiggle: 1 });
  assert.strictEqual(z[0], 'geld:wunschzettel');
  assert.ok(z.includes('geld:wunschzettel.bild.7'), 'unbekannter Wunsch grau');
  assert.ok(z.includes('p.geld:glanz.0'), 'reicht: Glitzern');
  S.time = 0.6;                                       // 1 Hz: zweite halbe Sekunde ohne Glitzern
  assert.ok(!bild('geld:wunschzettel').some((n) => n.indexOf('p.') === 0));
  S.ext.geld.wuensche = [];
  // Fundmünze: liegt, funkelt alle 2 s (o.x = 100: floor(1,5 t + 2) % 3 === 0 bei t in [2/3, 4/3))
  for (const [time, want] of [[0, 'geld:muenze'], [0.7, 'geld:muenze.funkeln.0'], [1.0, 'geld:muenze.funkeln.1'], [1.25, 'geld:muenze.funkeln.2']]) {
    S.time = time;
    assert.deepStrictEqual(bild('geld:muenze'), [want], 't=' + time);
  }
  // Jeder Typ-Frame des Blatts wird erreicht (Animationen und Bildchen über ihre Stichproben)
  const frames = PS.Sprites.names('geld:').filter((n) => n.indexOf('.bild.') < 0 && !/\.(funkeln|klingeln)\.\d$/.test(n));
  assert.ok(frames.length >= 8, frames.join(', '));
  assert.deepStrictEqual(plain(frames.filter((n) => !seen.has(n))), []);
});

test('HD: Hand-Ding, Partikel, Symbole und Preis-Bildchen kommen aus dem Blatt', () => {
  const g = spiel();
  const { PS, S } = g;
  const Sp = PS.Sprites;
  // Hand-Ding (zeichnet das Figurensystem aus hd/figuren; bis dahin die alte draw)
  const it = PS.R.items['geld:muenze'];
  assert.strictEqual(it.sprite, 'item.geld:muenze');
  assert.strictEqual(typeof it.draw, 'function');
  assert.ok(Sp.frame(it.sprite).pivot, 'Hand-Ding mit Anker (Handpunkt)');
  // Symbole: icon.geld:muenze (14×14) und .gross (28×28) zeichnet der Kern selbst
  assert.deepStrictEqual(plain(Sp.size('icon.geld:muenze')), { w: 14, h: 14 });
  assert.deepStrictEqual(plain(Sp.size('icon.geld:muenze.gross')), { w: 28, h: 28 });
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, VIEW);
  PS.Art.icon('geld:muenze', 10, 10);
  assert.deepStrictEqual(plain(cc.sprites), ['icon.geld:muenze']);
  assert.strictEqual(cc.counts.fillRect, 0);
  // Partikel: Münze dreht sich als Bild, jede mit eigener Phase, ein Aufruf je Münze
  S.particles.length = 0;
  PS.Sim.puff(S, 'zuhause', 'geld:muenze', 120, 100, 6, { spread: 5 });
  const n = S.particles.length;
  assert.ok(n > 0);
  const cp = PS.Debug.countingContext({ sprites: true });
  const m0 = H.missingNow(PS);
  PS.Art.begin(cp, VIEW);
  PS.Art.drawParticles(S, VIEW);
  assert.strictEqual(cp.counts.fillRect, 0);
  assert.strictEqual(cp.counts.drawImage, n);
  assert.ok(cp.sprites.every((s) => /^p\.geld:muenze\.[0-3]$/.test(s)), cp.sprites.join(', '));
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
  // Preis-Bildchen (api.zeichnePreis): Stapel, blass ab dem fehlenden Betrag, Säckchen, Truhe
  const api = PS.Packs.api('geld');
  const preis = (p, haben) => {
    const c = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(c, VIEW);
    const w = api.zeichnePreis(10, 40, p, haben);
    return { w, fill: c.counts.fillRect, spr: plain(c.sprites) };
  };
  assert.deepStrictEqual(preis(3, 1), { w: 7, fill: 0, spr: ['ui.geld:muenze.stapel', 'ui.geld:muenze.stapel.blass', 'ui.geld:muenze.stapel.blass'] });
  assert.deepStrictEqual(preis(30, 50), { w: 9, fill: 0, spr: ['ui.geld:saeckchen'] });
  assert.deepStrictEqual(preis(300, 0), { w: 13, fill: 0, spr: ['ui.geld:truhe.blass'] });
});

test('HD-Mischbetrieb: ohne Bilddaten zeichnen alle Typen und die Anzeige wie bisher mit Rechtecken', () => {
  const g = H.game({ packs: ['geld'], seed: 1, art: false });
  for (const t of ['geld:sparschwein', 'geld:verkaufsstand', 'geld:wunschzettel', 'geld:muenze']) {
    const r = g.draw(t);
    assert.ok(r.fillRect > 0 && r.fillRect <= 120, t + ': ' + r.fillRect);
    assert.strictEqual(r.drawImage, 0, t);
    assert.deepStrictEqual(plain(r.missing), [], t);
  }
  const r = hud(g);
  assert.ok(r.fillRect > 0 && r.drawImage === 0);
});
