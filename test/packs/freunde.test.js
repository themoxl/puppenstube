// Tests für das Pack „Freunde & Übernachtung“ (src/packs/32-freunde.js), Kern-API 2.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'freunde';
const T = { burg: 'freunde:kissenburg', popcorn: 'freunde:popcornmaschine', zelt: 'freunde:zelt',
  leinwand: 'freunde:leinwand', pinnwand: 'freunde:pinnwand', kissen: 'freunde:kissen',
  lampe: 'freunde:taschenlampe', schuessel: 'freunde:schuessel' };

function spiel(seed) {
  const g = H.game({ packs: [ID], seed: seed || 1 });
  return { g, PS: g.PS, S: g.S, def: g.PS.Packs.def(ID), kind: g.PS.Sim.findChar(g.S, 'kind') };
}

function add(g, type, level, x, state) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });
  assert.ok(o, type + ' bei x ' + x);
  if (state) Object.assign(o.state, state);
  return o;
}

// zweites Kind (Klon der Kind-Figur) für Aktionen zu zweit
function zweitesKind(g, x) {
  const k = g.PS.Sim.findChar(g.S, 'kind');
  const b = JSON.parse(JSON.stringify(k));
  b.id = 'kind2'; b.x = x != null ? x : k.x + 30; b.mode = 'idle'; b.ext = {};
  g.S.chars.push(b);
  return b;
}

function ctxFor(g, phase) {
  const S = g.S;
  return { dl: phase === 'nacht' ? 0 : 1, phase, chars: S.chars, objects: S.objects, pets: [],
    urgency: (c, n) => Math.pow((100 - c.needs[n]) / 100, 2) * 100,
    nearest: (c, pred) => S.objects.find((o) => pred(o)) || null };
}

// Werte aus dem vm-Kontext haben eigene Prototypen: für deepStrictEqual als JSON vergleichen
const j = (v) => JSON.parse(JSON.stringify(v));
const rect = (PS, o) => { const r = PS.Loc.of(o).objRect(o); return Object.assign({ cx: r.x + r.w / 2 }, r); };

test('Pack registriert sich vollständig: Typen, Hand-Dinge, Posen, Aktionen mit Ring, Klänge, Symbole', () => {
  const { PS, def } = spiel();
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(j(PS.Packs.errors().map((e) => e.id + ': ' + e.msg)), []);
  for (const n of Object.values(T)) assert.ok(PS.R.types[n], n);
  for (const n of ['freunde:kissen', 'freunde:taschenlampe', 'freunde:popcorn']) assert.ok(PS.R.items[n], n);
  for (const n of Object.values(T)) {
    const t = PS.R.types[n];
    assert.ok(t.tap, n + ': tap');
    if (t.use) assert.ok(PS.R.poses[t.use.pose] || ['lie', 'floor', 'eat'].includes(t.use.pose), n + ': Pose ' + t.use.pose);
    if (t.use && t.use.sfx) assert.ok(PS.audio.has(t.use.sfx), n + ': ' + t.use.sfx);
    if (t.item) assert.ok(PS.R.items[t.item], n + ': item');
  }
  for (const n of Object.keys(PS.R.items)) if (n.startsWith(ID)) assert.ok(PS.R.types[PS.R.items[n].objType], n + ': objType');
  for (const s of ['friends_popcorn', 'friends_pillow', 'friends_zip', 'friends_whisper']) assert.ok(PS.audio.has(ID + ':' + s), s);
  for (const a of ['einladen', 'kissenschlacht', 'fluestern', 'burg_bauen', 'zeltnacht']) assert.ok(PS.R.actions[ID + ':' + a], a);
  for (const a of ['kissenschlacht', 'fluestern']) assert.ok(PS.R.icons[PS.R.actions[ID + ':' + a].ring.icon], a + ': ring.icon');
  assert.strictEqual(typeof def.api.einladen, 'function');
});

test('Benutzen über Cmd.use: Kissenburg, Leinwand, Popcorn und Zelt füllen Bedürfnisse', () => {
  const faelle = [[T.burg, 'fun', 0.3], [T.leinwand, 'fun', 0.3], [T.popcorn, 'hunger', 0.3], [T.zelt, 'energy', 0.85]];
  for (const [type, need, clock] of faelle) {
    const { g, PS, S, kind } = spiel();
    S.clock = clock;
    const o = add(g, type, 1, 70);
    kind.needs[need] = 30;
    assert.ok(PS.Sim.Cmd.use(S, kind, o), type + ': Cmd.use');
    g.run(20);
    assert.ok(kind.needs[need] > 45, type + ': ' + need + ' = ' + kind.needs[need].toFixed(1));
    g.check();
  }
});

test('Antippen: jede Tipp-Reaktion zeigt etwas (Burg baut sich auf, kichert, plumpst um)', () => {
  const { g, PS, S } = spiel();
  const tap = (o) => { const n = S.particles.length; PS.R.types[o.type].tap(S, o, rect(PS, o)); return S.particles.length - n; };
  const burg = add(g, T.burg, 0, 400);
  for (let i = 1; i <= 3; i++) { assert.ok(tap(burg) > 0); assert.strictEqual(burg.state.stufe, i); }
  tap(burg); assert.ok(burg.state.open > 0, 'kichert');
  tap(burg); tap(burg); assert.strictEqual(burg.state.stufe, 0, 'plumpst nach dreimal Tippen um');
  const zelt = add(g, T.zelt, 0, 440);
  tap(zelt); assert.strictEqual(zelt.state.on, true); tap(zelt); assert.strictEqual(zelt.state.on, false);
  const pop = add(g, T.popcorn, 0, 380);
  assert.ok(tap(pop) > 0 && pop.state.open > 0, 'Popcorn springt');
  const lw = add(g, T.leinwand, 0, 200);
  tap(lw); assert.strictEqual(lw.state.on, true);
  const ks = add(g, T.kissen, 0, 300);
  assert.ok(tap(ks) > 0); assert.strictEqual(ks.state.variant, 1, 'Durchwechseln der Farbe');
  const la = add(g, T.lampe, 0, 310);
  tap(la); assert.strictEqual(la.state.on, true);
  assert.ok(tap(add(g, T.schuessel, 0, 320)) > 0);
  const pw = add(g, T.pinnwand, 1, 270);
  assert.ok(tap(pw) > 0 && pw.state.wiggle > 0, 'Pinnwand reagiert (auch wenn niemand kommen kann)');
  g.run(3).check();
});

test('Eigene Aktionen planen passend (direkt mit ctx)', () => {
  const { g, PS, S, def, kind } = spiel();
  const k2 = zweitesKind(g);
  const mama = PS.Sim.findChar(S, 'mama');
  const A = (n) => def.actions[ID + ':' + n];
  kind.needs.fun = 40;
  const tag = ctxFor(g, 'tag');
  assert.strictEqual(A('kissenschlacht').plan(S, kind, tag).target, k2.id);
  assert.strictEqual(A('fluestern').plan(S, kind, tag).target, k2.id);
  assert.strictEqual(A('kissenschlacht').plan(S, mama, tag), null, 'Erwachsene toben nicht von selbst');
  kind.needs.fun = 95;
  assert.strictEqual(A('kissenschlacht').plan(S, kind, tag), null, 'kein Bedarf');
  const burg = add(g, T.burg, 1, 70);
  assert.strictEqual(A('burg_bauen').plan(S, kind, tag).target, burg.id);
  burg.state.stufe = 3;
  assert.strictEqual(A('burg_bauen').plan(S, kind, tag), null, 'fertige Burg');
  const zelt = add(g, T.zelt, 0, 440);
  kind.needs.energy = 50;
  assert.strictEqual(A('zeltnacht').plan(S, kind, ctxFor(g, 'abend')).target, zelt.id);
  assert.strictEqual(A('zeltnacht').plan(S, kind, tag), null, 'nur abends und nachts');
  assert.strictEqual(A('einladen').plan(S, kind, tag).target, 0);
  PS.Settings.set(ID, 'kommen', 'aus');
  assert.strictEqual(A('einladen').plan(S, kind, tag), null, 'Elternschalter aus');
});

test('Autonomie wählt Kissenschlacht unter Kindern (g.rank)', () => {
  const { g, S, kind } = spiel();
  zweitesKind(g);
  S.clock = 0.3;
  for (const c of S.chars) for (const n in c.needs) c.needs[n] = 90;
  kind.needs.fun = 40;
  assert.ok(g.rank(kind).some((p) => p.id === ID + ':kissenschlacht'));
});

test('Aktionen enden gut: Kissenschlacht, Flüstern, Burg bauen', () => {
  const { g, PS, S, def, kind } = spiel();
  const k2 = zweitesKind(g);
  const A = (n) => def.actions[ID + ':' + n];
  kind.needs.fun = 40;
  A('kissenschlacht').done(S, kind, { partner: k2.id, lead: true }, false);
  assert.ok(kind.needs.fun >= 58);
  assert.strictEqual(S.ext[ID].schlachten, 1);
  A('kissenschlacht').done(S, kind, { partner: k2.id, lead: true }, true);
  assert.strictEqual(S.ext[ID].schlachten, 1, 'unterbrochen zählt nicht');
  A('fluestern').done(S, kind, { partner: k2.id, lead: true }, false);
  const burg = add(g, T.burg, 1, 70);
  A('burg_bauen').done(S, kind, { obj: burg.id }, false);
  assert.strictEqual(burg.state.stufe, 1);
  // Ankunft beim Gegenüber: beide toben (busy zu zweit)
  k2.x = kind.x + 10; k2.level = kind.level; k2.loc = kind.loc;
  A('kissenschlacht').arrive(S, kind, { action: ID + ':kissenschlacht', partner: k2.id });
  assert.strictEqual(kind.mode, 'busy');
  assert.strictEqual(k2.mode, 'busy');
  g.run(8).check();
});

test('Freundeskind: aufnehmen, Übernachtung im Zelt (Filter), fröhlicher Abschied am Tag', () => {
  const { g, PS, S, def } = spiel();
  const api = def.api;
  const spec = api.gastSpec(S);
  assert.strictEqual(spec.home, null);
  assert.strictEqual(spec.stage, 'kind');
  const f = zweitesKind(g, 420);
  f.look = spec.look;
  assert.ok(api.aufnehmen(S, f, spec.freund));
  assert.ok(api.istFreund(S, f));
  assert.deepStrictEqual(j(api.hier(S)), [f.id]);
  assert.strictEqual(S.ext[ID].kinder[0].besuche, 1);
  // abends mit freiem Zelt geht das Freundeskind nicht heim
  S.clock = 0.72;
  const heimweg = { S, c: f, action: 'kern:heimweg' };     // uebernachten-10: hieß fälschlich kern:heimweh
  assert.strictEqual(PS.filter('actionScore', 10, heimweg), 10, 'ohne Zelt normal');
  const zelt = add(g, T.zelt, 0, 440);
  assert.ok(PS.filter('actionScore', 10, heimweg) < 2, 'Zelt frei: bleibt zum Übernachten');
  // in der Rangliste: das Zelt gewinnt, kern:heimweg liegt nachts weit darunter (nicht mehr in der Auswahl)
  f.needs.energy = 60; f.loc = 'zuhause'; f.level = 0; f.x = 420; f.mode = 'idle';
  S.clock = 0.85;
  const liste = g.rank(f), heim = liste.find((x) => x.id === 'kern:heimweg'), best = liste[0];
  assert.ok(!heim || heim.score < 0.6 * best.score, 'heimweg ' + (heim && heim.score) + ' gegen ' + best.id + ' ' + best.score);
  g.PS.World.removeObject(S, zelt.id);
  S.clock = 0.72;
  // morgens nach dayStart: kurze Zeit, dann Abschied ohne Tränen
  S.clock = 0.2;
  PS.emit('dayStart', { S, day: 1, weekday: 1, workday: true });
  const bis = f.ext[ID].bis;
  assert.ok(bis > S.time);
  const tschuess = [];
  PS.on('freunde:abschied', (e) => tschuess.push(e.freund));
  S.time = bis + 1;
  def.tickSlow(S);
  assert.deepStrictEqual(tschuess, [0]);
  assert.strictEqual(f.ext[ID].bis, null);
});

test('Freundeskinder kommen über api.einladen und die Pinnwand, gehen heim und kommen als dieselbe Figur wieder', () => {
  const { g, PS, S, def, kind } = spiel();
  const besuch = [];
  PS.on('freunde:besuch', (e) => besuch.push(e.freund));
  const c = def.api.einladen(S, -1, { host: kind });
  assert.ok(c && def.api.istFreund(S, c));
  assert.deepStrictEqual(besuch, [0]);
  const pw = add(g, T.pinnwand, 1, 270);
  PS.R.types[T.pinnwand].tap(S, pw, rect(PS, pw));
  assert.ok(PS.UI.panel.isOpen('freunde:einladungen'));
  assert.strictEqual(def.api.hier(S).length, 1, 'Öffnen der Pinnwand lädt niemanden ungefragt ein');
  const tafel = def.api.einladungsTafel(S, 'zuhause');
  assert.strictEqual(tafel.tabs[0].items.length, 3);
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, { camX: 0, viewW: 352, H: 264, extra: 0 });
  for (const [i, tile] of tafel.tabs[0].items.entries()) tile.draw(PS.Art, 10 + i * 50, 180, 48, 44);
  assert.strictEqual(cc.counts.nan, 0, 'Porträts zeichnen fehlerfrei');
  assert.ok(cc.counts.drawImage + cc.counts.fillRect > 0);
  assert.strictEqual(tafel.tabs[0].items[2].tap(S), true, 'das dritte Gesicht wird gezielt eingeladen');
  assert.deepStrictEqual(besuch, [0, 2]);
  assert.strictEqual(def.api.hier(S).length, 2);
  g.run(30).check();
  assert.ok(def.api.verabschieden(S, c));
  g.run(60).check();
  assert.ok(!PS.Sim.findChar(S, c.id), 'ist heimgegangen (Ablage)');
  const wieder = def.api.einladen(S, 0, null);
  assert.strictEqual(wieder && wieder.id, c.id, 'dieselbe Figur aus der Ablage');
});

test('Kita und Einladung verwenden dieselbe Freundes-Identität ohne Doppelgänger', () => {
  const g = H.game({ packs: ['freunde', 'kita'], seed: 2 });
  const { PS, S } = g;
  const f = PS.Packs.api('freunde'), k = PS.Packs.api('kita');
  k._k.ankommen(S);
  const id = f.freundId(S, 0), c = PS.Sim.findChar(S, id);
  assert.ok(c && c.loc === 'kita' && k.leute(S).includes(id));
  assert.strictEqual(c.ext.freunde.bis, null, 'Kita-Kinder haben hier keinen Besucher-Timer');
  assert.ok(f.gezielt(S, 0, 'zuhause'));
  g.run(30).check();
  assert.strictEqual(f.freundId(S, 0), id);
  assert.strictEqual(S.chars.filter(c => c.id === id).length, 1);
  assert.strictEqual(PS.Sim.findChar(S, id).loc, 'zuhause');
});

test('Keine feste Platzierung im Zuhause (Belegungsplan): die Pinnwand kommt aus der Kiste', () => {
  const { PS, S, def } = spiel();
  assert.strictEqual((def.placements || []).length, 0);
  assert.ok(!S.objects.some((o) => o.type.startsWith(ID + ':')));
  assert.ok(PS.R.types[T.pinnwand].catalog);
});

test('Hand-Dinge: Taschenlampe wechselt das Schattentier, Kissen baut die Burg weiter', () => {
  const { g, PS, S, kind } = spiel();
  PS.emit('itemUsed', { S, c: kind, item: 'freunde:taschenlampe', t: 6, consumed: false });
  PS.emit('itemUsed', { S, c: kind, item: 'freunde:taschenlampe', t: 6, consumed: false });
  assert.strictEqual(kind.ext[ID].tier, 2);
  const burg = add(g, T.burg, 1, 70);
  assert.strictEqual(PS.R.types[T.burg].receive(S, burg, kind), false, 'ohne Kissen in der Hand: normal benutzen');
  assert.ok(PS.Sim.give(S, kind, 'freunde:kissen'));
  assert.ok(PS.R.types[T.burg].receive(S, burg, kind));
  assert.strictEqual(burg.state.stufe, 1);
  assert.strictEqual(kind.item, null);
});

test('Spielstand: sanitize mit Unsinnsdaten, hin und zurück', () => {
  const { g, def, S } = spiel();
  const leer = { kinder: [{ id: null, besuche: 0 }, { id: null, besuche: 0 }, { id: null, besuche: 0 }], burgen: 0, naechte: 0, schlachten: 0 };
  assert.deepStrictEqual(j(def.save.sanitize(undefined)), leer);
  assert.deepStrictEqual(j(def.save.sanitize(null)), leer);
  assert.deepStrictEqual(j(def.save.sanitize([1, 2])), leer);
  assert.deepStrictEqual(j(def.save.sanitize({ kinder: 'viele', burgen: 'x', naechte: -4, schlachten: Infinity })), leer);
  const d = def.save.sanitize({ kinder: [{ id: 'c7', besuche: 2.7 }, 5, { id: 12 }], burgen: 3, naechte: 1e9 });
  assert.deepStrictEqual(j(d.kinder), [{ id: 'c7', besuche: 2 }, { id: null, besuche: 0 }, { id: null, besuche: 0 }]);
  assert.strictEqual(d.burgen, 3);
  assert.strictEqual(d.naechte, 1e6);
  S.ext[ID] = def.save.sanitize({ burgen: 2 });
  g.roundtrip();
});

test('Spielstand bewahrt Burg und Freundes-Daten (ext, persist)', () => {
  const { g, S } = spiel();
  const burg = add(g, T.burg, 1, 70, { stufe: 2 });
  S.ext[ID].burgen = 4;
  const wieder = g.reload();
  assert.strictEqual(wieder.S.ext[ID].burgen, 4);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, burg.id).state.stufe, 2);
});

test('Ohne Geld und ohne optionale Packs: alles gratis, Elternmenü antwortet freundlich', () => {
  const { PS, S, def } = spiel();
  assert.strictEqual(PS.Wallet.enabled(S), false);
  assert.strictEqual(PS.Wallet.price(T.burg), 8);
  assert.ok(PS.Wallet.canPay(S, 1000));
  for (const p of ['besuch', 'miteinander', 'gefuehle', 'charakter']) assert.strictEqual(PS.Packs.has(p), false);
  for (const m of def.ui.parentMenu) assert.strictEqual(typeof m.run(S), 'string');
});

test('Zeichnen: Hand-Dinge, Posen-Overlays und Glanz-Durchgang bei Nacht im Budget, ohne Zufall', () => {
  const { g, PS, S, def, kind } = spiel();
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, H.VIEW);
  const r0 = PS.U.rngCalls();
  for (const n of Object.keys(def.items)) {
    cc.reset();
    def.items[n].draw(100, 150, 1); def.items[n].draw(100, 150, -1);
    assert.ok(cc.counts.fillRect <= 24, n + ': ' + cc.counts.fillRect);
  }
  const F = { x: 100, y: 150, headTop: 128, handR: { x: 106, y: 140 }, handL: { x: 94, y: 140 }, armR: 1, armL: 0 };
  for (const n of Object.keys(def.poses)) {
    if (!def.poses[n].overlay) continue;
    cc.reset();
    def.poses[n].overlay(S, kind, F);
    assert.ok(cc.counts.fillRect <= 30, n + ': ' + cc.counts.fillRect);
  }
  S.clock = 0.85;
  add(g, T.leinwand, 0, 200, { on: true }); add(g, T.zelt, 0, 440); add(g, T.lampe, 0, 300, { on: true });
  kind.item = 'freunde:taschenlampe';
  kind.mode = 'use'; kind.use = { pose: 'freunde:schattenspiel' };
  cc.reset();
  def.render[0].draw(PS.Art, S, Object.assign({ loc: 'zuhause', night: true }, H.VIEW));
  const n = cc.counts.fillRect + cc.counts.drawImage;   // HD: Bilder statt Rechtecke
  assert.ok(n > 0 && cc.counts.fillRect <= 300, 'Glanz: ' + cc.counts.fillRect + ' Rechtecke, ' + cc.counts.drawImage + ' Bilder');
  assert.strictEqual(cc.counts.nan, 0);
  assert.strictEqual(PS.U.rngCalls(), r0, 'Zeichnen ruft den Zufall nicht auf');
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §9): Bilder aus src/packs/32-freunde/art/freunde.json (Schein-Bilder im Prüfstand)

test('HD: jeder Typ zeichnet über sprite, ohne fehlende Frames und ohne Rechtecke (Tag und Nacht)', () => {
  const { g, PS } = spiel();
  const zustaende = {
    [T.burg]: [{}, { stufe: 1 }, { stufe: 2 }, { stufe: 2, open: 1 }, { stufe: 3 }, { stufe: 3, open: 1 }],
    [T.popcorn]: [{}, { open: 1 }], [T.zelt]: [{}, { on: true }], [T.leinwand]: [{}, { on: true }],
    [T.pinnwand]: [{}], [T.kissen]: [0, 1, 2, 3, 4].map((v) => ({ variant: v })), [T.lampe]: [{}, { on: true }],
    [T.schuessel]: [{}],
  };
  let typen = 0;
  for (const type of Object.values(T)) {
    const tp = PS.R.types[type];
    assert.ok(tp.sprite, type + ': sprite');
    assert.strictEqual(typeof tp.draw, 'function', type + ': draw bleibt als Rückfall (bis H3)');
    for (const st of zustaende[type]) for (const night of [false, true]) {
      const r = g.draw(type, { state: st, night });
      const wo = type + ' ' + JSON.stringify(st) + (night ? ' nachts' : '');
      assert.deepStrictEqual(j(r.missing), [], wo + ': fehlende Frames');
      assert.strictEqual(r.fillRect, 0, wo + ': Rechtecke statt Bild');
      assert.ok(r.drawImage >= 1 && r.drawImage <= 12, wo + ': ' + r.drawImage + ' drawImage');
      assert.ok(r.sprites[0] === type || r.sprites[0].startsWith(type + '.'), wo + ': erstes Bild ' + r.sprites[0]);
      assert.strictEqual(r.rngCalls, 0, wo + ': Zufall');
    }
    // spriteStates: jeder Zustand hat ein Bild (Frame oder frameTag)
    for (const st of tp.spriteStates || []) assert.ok(PS.Sprites.has(type + '.' + st) || PS.Sprites.tag(type + '.' + st), type + '.' + st);
    typen++;
  }
  assert.strictEqual(typen, 8);
});

test('HD: Zustand → Frame (Burg-Stufen, benutzt, Fahne und Körner animiert, Zelt nachts, Kissenfarben)', () => {
  const { PS, S } = spiel();
  const sp = (type, state, night, extra) => {
    const tp = PS.R.types[type];
    const o = Object.assign({ id: 'p', type, state: Object.assign({ on: false, open: 0 }, tp.state || {}, state) }, extra);
    return typeof tp.sprite === 'function' ? tp.sprite(o, S, !!night) : tp.sprite;
  };
  S.time = 0.2;
  assert.strictEqual(sp(T.burg, {}), T.burg + '.haufen');
  assert.strictEqual(sp(T.burg, { stufe: 1 }), T.burg + '.waende');
  assert.strictEqual(sp(T.burg, { stufe: 2 }), T.burg + '.dach');
  assert.strictEqual(sp(T.burg, { stufe: 2, open: 1 }), T.burg + '.dach.kichern');
  assert.strictEqual(sp(T.burg, { stufe: 2, open: 1 }, false, { occ: ['kind'] }), T.burg + '.dach.benutzt', 'benutzt: kein Kichern im Dunkeln');
  assert.strictEqual(sp(T.burg, { stufe: 3 }), T.burg + '.fertig.0');
  assert.strictEqual(sp(T.burg, { stufe: 3 }, false, { occ: [null, 'kind'] }), T.burg + '.fertig.benutzt.0');
  assert.strictEqual(sp(T.popcorn, {}), T.popcorn + '.aus');
  assert.strictEqual(sp(T.popcorn, { open: 1 }), T.popcorn + '.an.1', '166 ms je Bild');
  assert.strictEqual(sp(T.zelt, {}), T.zelt + '.zu');
  assert.strictEqual(sp(T.zelt, {}, true), T.zelt + '.zu.nacht', 'Laterne nachts an');
  assert.strictEqual(sp(T.zelt, { on: true }), T.zelt + '.offen');
  assert.strictEqual(sp(T.kissen, { variant: 7 }), T.kissen + '.v4', 'Variante begrenzt');
  assert.strictEqual(sp(T.kissen, { variant: 'x' }), T.kissen + '.v0');
  assert.strictEqual(sp(T.lampe, { on: true }), T.lampe + '.an');
  assert.strictEqual(sp(T.leinwand, {}), T.leinwand + '.aus');
  S.time = 0.6;
  assert.strictEqual(sp(T.burg, { stufe: 3, open: 1 }), T.burg + '.fertig.kichern.1', 'Fahne weht (500 ms)');
  assert.strictEqual(PS.R.types[T.zelt].glowSprite, T.zelt + '.leuchten');
});

test('HD: Overlays der Typen (Film, Herzen der Pinnwand, Lichtkegel) und Glanz bei Nacht zeichnen Bilder', () => {
  const { g, PS, S, def, kind } = spiel();
  const cc = PS.Debug.countingContext({ sprites: true, log: true });
  PS.Art.begin(cc, H.VIEW);
  const m0 = H.missingNow(PS);
  // Filmbilder: alle vier Filme mit ihren bewegten Teilen
  const lw = add(g, T.leinwand, 0, 200, { on: true });
  const filme = [];
  for (const t of [0.4, 2.4, 4.4, 6.4]) {
    S.time = t;
    cc.reset();
    PS.Art.drawObject(S, lw, false);
    assert.strictEqual(cc.counts.fillRect, 0, 'Film ' + t);
    filme.push(j(cc.sprites));
  }
  assert.deepStrictEqual(filme[0], [T.leinwand + '.an', T.leinwand + '.film.meer', T.leinwand + '.fisch', T.leinwand + '.blase']);
  assert.deepStrictEqual(filme[1], [T.leinwand + '.an', T.leinwand + '.film.all', T.leinwand + '.rakete']);
  assert.deepStrictEqual(filme[2], [T.leinwand + '.an', T.leinwand + '.film.regenbogen']);
  assert.deepStrictEqual(filme[3], [T.leinwand + '.an', T.leinwand + '.film.wiese', T.leinwand + '.hase']);
  // Pinnwand: Herz über dem Foto jedes Freundeskindes, das gerade da ist
  const pw = add(g, T.pinnwand, 1, 270);
  S._freundeHier = [true, false, true];
  cc.reset();
  PS.Art.drawObject(S, pw, false);
  assert.deepStrictEqual(j(cc.sprites), [T.pinnwand, T.pinnwand + '.da0', T.pinnwand + '.da2']);
  // Taschenlampe an: Lichtkegel mit alpha 0,35 über dem Bild
  const la = add(g, T.lampe, 0, 300, { on: true });
  cc.reset();
  PS.Art.drawObject(S, la, false);
  assert.deepStrictEqual(j(cc.sprites), [T.lampe + '.an', T.lampe + '.kegel']);
  assert.ok(/ 0\.35 $/.test(cc.log[1]), 'Kegel halb durchsichtig: ' + cc.log[1]);
  // Glanz bei Nacht: Film, Zeltschein (alpha 0,22), Kegel, Lichtfleck mit Schattentier; Laterne über glowSprite
  S.clock = 0.85;
  const zelt = add(g, T.zelt, 0, 440, { on: true });
  kind.item = 'freunde:taschenlampe';
  kind.mode = 'use'; kind.use = { pose: 'freunde:schattenspiel' };
  S.time = 0.4;
  cc.reset();
  def.render[0].draw(PS.Art, S, Object.assign({ loc: 'zuhause', night: true }, H.VIEW));
  for (const n of [T.leinwand + '.film.meer', T.zelt + '.schein', T.lampe + '.kegel', 'pose.freunde:schattenspiel.fleck', 'pose.freunde:schattenspiel.over.hase.1']) {
    assert.ok(cc.sprites.includes(n), 'Glanz zeichnet ' + n + ': ' + cc.sprites.join(', '));
  }
  assert.ok(!cc.sprites.includes(T.zelt + '.leuchten'), 'Laterne nicht doppelt (kommt über glowSprite)');
  assert.ok(cc.counts.fillRect <= 1, 'nur der Schein der gehaltenen Lampe bleibt Rechteck: ' + cc.counts.fillRect);
  cc.reset();
  PS.Render.glow(S, Object.assign({ loc: 'zuhause', night: true }, H.VIEW));
  assert.ok(cc.sprites.includes(T.zelt + '.leuchten'), 'glowSprite der Laterne: ' + cc.sprites.join(', '));
  assert.ok(zelt.state.on);
  // Reihenfolge wie bisher: erst der Schein (Hook nach der Nacht), dann die Laterne (Glanz-Durchgang des Kerns)
  assert.ok(def.render[0].z > PS.Z.NIGHT && def.render[0].z < PS.Z.GLOW, 'Glanz-Hook z ' + def.render[0].z);
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
});

test('HD: Hand-Dinge, Pose-Overlays und Partikel zeichnen Bilder am richtigen Punkt, gespiegelt nach Blickrichtung', () => {
  const { PS, S, def, kind } = spiel();
  const cc = PS.Debug.countingContext({ sprites: true, log: true });
  PS.Art.begin(cc, H.VIEW);
  const m0 = H.missingNow(PS);
  // Hand-Dinge: Pivot = Handpunkt; sprite für die Figuren-Ebenen (hd/figuren) eingetragen
  for (const n of Object.keys(def.items)) {
    assert.strictEqual(def.items[n].sprite, 'item.' + n);
    assert.ok(PS.Sprites.has('item.' + n), 'item.' + n);
    cc.reset();
    def.items[n].draw(100, 150, 1); def.items[n].draw(100, 150, -1);
    assert.strictEqual(cc.counts.fillRect, 0, n);
    assert.strictEqual(cc.counts.drawImage, 2, n);
    assert.strictEqual(cc.log[0].split(' ')[1], 'item.' + n);
  }
  cc.reset();
  def.items['freunde:kissen'].draw(100, 150, 1);
  assert.strictEqual(cc.log[0], 'I item.freunde:kissen 98 147 6 4 1 ', 'Pivot {4,6} auf die Hand');
  // Pose-Overlays
  const F = { x: 100, y: 150, headTop: 128, handR: { x: 106, y: 140 }, handL: { x: 94, y: 140 }, armR: 1, armL: 0 };
  const over = {};
  for (const n of Object.keys(def.poses)) {
    if (!def.poses[n].overlay) continue;
    cc.reset();
    S.time = 0;
    def.poses[n].overlay(S, kind, F);
    assert.strictEqual(cc.counts.fillRect, 0, n);
    over[n] = j(cc.log);
  }
  assert.deepStrictEqual(over['freunde:kissenschlacht'], ['I pose.freunde:kissenschlacht.over 103 136 7 5 1 ']);
  assert.deepStrictEqual(over['freunde:fluestern'], ['I pose.freunde:fluestern.over.0 107 131 4 5 1 ']);
  assert.deepStrictEqual(over['freunde:schattenspiel'], ['I pose.freunde:schattenspiel.fleck 110 117 13 11 0.55 ',
    'I pose.freunde:schattenspiel.over.hase.0 112 117 10 8 1 ']);
  kind.ext.freunde = { tier: 2 };
  cc.reset();
  def.poses['freunde:schattenspiel'].overlay(S, kind, F);
  assert.strictEqual(cc.sprites[1], 'pose.freunde:schattenspiel.over.vogel.0', 'Durchwechseln: drittes Tier');
  // Blick nach links: gespiegelt um den Pivot (Flüstern rechts vom Mund wird links)
  kind.dir = -1;
  cc.reset();
  def.poses['freunde:fluestern'].overlay(S, kind, F);
  assert.strictEqual(cc.log[0].split(' ').slice(2, 4).join(' '), '89 131', 'gespiegelt: ' + cc.log[0]);
  // Partikel: Popkorn als Frame-Name, Feder als Bild mit Schaukeln (≤ 3 Zeichenaufrufe)
  assert.strictEqual(def.particles['freunde:popcorn'], 'p.freunde:popcorn');
  const p = { kind: 'freunde:feder', x: 50.3, y: 60.7, t: 0.4, seed: 0.2, life: 2 };
  cc.reset();
  def.particles['freunde:feder'](PS.Art, p, 50, 61);
  assert.strictEqual(cc.counts.fillRect, 0);
  assert.strictEqual(cc.counts.drawImage, 1);
  assert.strictEqual(cc.sprites[0], 'p.freunde:feder.1', 'Feder kippt (300 ms je Bild)');
  // Symbole: icon.<name> statt 7×7-Karte
  for (const ic of ['freunde:kissen', 'freunde:fluestern', 'freunde:freund']) {
    cc.reset();
    PS.Art.icon(ic, 10, 10);
    assert.deepStrictEqual(j(cc.sprites), ['icon.' + ic]);
    assert.strictEqual(cc.counts.fillRect, 0);
  }
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
});

test('HD: ohne Bilddaten zeichnet alles wie bisher mit Rechtecken (Mischbetrieb)', () => {
  const meldungen = [];   // strikter Modus meldet fehlende Bilder einmal je Name (still mitschreiben)
  const still = { log() {}, info() {}, debug() {}, warn: (...a) => meldungen.push(a.join(' ')), error: (...a) => meldungen.push(a.join(' ')) };
  const g = H.game({ packs: [ID], seed: 1, art: false, console: still });
  const { PS, S } = g;
  for (const type of Object.values(T)) {
    const r = g.draw(type, { state: { on: true, open: 1, stufe: 3 } });
    assert.strictEqual(r.drawImage, 0, type);
    assert.ok(r.fillRect > 0 && r.fillRect <= 120, type + ': ' + r.fillRect);
  }
  const def = PS.Packs.def(ID), kind = PS.Sim.findChar(S, 'kind');
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, H.VIEW);
  for (const n of Object.keys(def.items)) { cc.reset(); def.items[n].draw(100, 150, 1); assert.ok(cc.counts.fillRect > 0 && cc.counts.drawImage === 0, n); }
  const F = { x: 100, y: 150, headTop: 128, handR: { x: 106, y: 140 }, handL: { x: 94, y: 140 }, armR: 1, armL: 0 };
  for (const n of ['freunde:kissenschlacht', 'freunde:fluestern', 'freunde:schattenspiel']) {
    cc.reset(); def.poses[n].overlay(S, kind, F);
    assert.ok(cc.counts.fillRect > 0 && cc.counts.drawImage === 0, n);
  }
  cc.reset();
  def.particles['freunde:feder'](PS.Art, { x: 50, y: 60, t: 0.4, seed: 0.2, life: 2 }, 50, 60);
  assert.strictEqual(cc.counts.fillRect, 2);
  assert.ok(meldungen.every((m) => /Sprite fehlt/.test(m)), meldungen.join('; '));
});
