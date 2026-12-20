// Tests für das Pack „Spielzeug“ (spielzeug, Welle 4). Schlank: Registrierung und Zeichnen, Antippen,
// Benutzen, Posen-Effekte, eigene Aktionen, Spielstand, ohne optionale Packs / Geld aus.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'spielzeug';
const Z = (k) => ID + ':' + k;
const T = {
  zug: Z('eisenbahn'), murmel: Z('murmelbahn'), tee: Z('teetisch'), wagen: Z('puppenwagen'),
  kreisel: Z('kreisel'), bagger: Z('bagger'), rakete: Z('rakete'), kuschel: Z('kuscheltier'),
};

const spiel = (seed, extra) => H.game(Object.assign({ packs: [ID], seed: seed || 1 }, extra || {}));
const ART = require('../../src/packs/26-spielzeug/art/spielzeug.json');
const FRAMES = new Set(Object.keys(ART.frames));
const def = (g) => g.PS.Packs.def(ID);
const same = (a, b, msg) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b, msg);

// Objekt anlegen (die Grenze je Ort reicht hier immer)
function add(g, type, level, x) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });
  assert.ok(o, type + ' bei x ' + x);
  return o;
}
const tippe = (g, o) => g.PS.Sim.Cmd.tapObj(g.S, o);
// Typ-Tick direkt (Spielzeit, echte Zeit), damit die Zeitrechnung genau geprüft ist
const tick = (g, o, dt) => g.PS.R.types[o.type].tick(g.S, o, dt, dt);
// Klänge mitzählen (unter Node sonst still)
function horche(g) {
  const heard = [];
  const old = g.PS.hooks.sfx;
  g.PS.hooks.sfx = (name) => { heard.push(name); };
  heard.stop = () => { g.PS.hooks.sfx = old; };
  return heard;
}

// -------------------------------------------------------------------------------------------------
test('Pack aktiviert: Typen, Posen, Aktionen, Klänge, Partikel, Hand-Ding und Rad-Symbol sind da', () => {
  const g = spiel();
  const P = g.PS.Packs;
  assert.ok(P.has(ID), JSON.stringify(P.list().filter((p) => p.id === ID)));
  same(P.errors().map((e) => e.id + ': ' + e.msg), []);
  for (const t of Object.values(T)) {
    assert.strictEqual(typeof g.PS.R.types[t].draw, 'function', t + ': draw bleibt bis H3 (Rückfall)');
    assert.strictEqual(typeof g.PS.R.types[t].sprite, 'function', t + ': sprite');
  }
  for (const s of ['train_toot', 'train_chug', 'marble_clack', 'marble_ding', 'tea_pour', 'tea_clink', 'pram_squeak',
    'pram_lullaby', 'top_spin', 'digger_scoop', 'box_tape', 'rocket_whoosh', 'teddy_squeak']) assert.ok(g.PS.audio.has(Z(s)), s);
  for (const p of ['zugspielen', 'murmeln', 'tee', 'wiegen', 'kreiseln', 'baggern', 'raketenspiel', 'kuscheln']) assert.ok(g.PS.R.poses[Z(p)], p);
  for (const p of ['murmel', 'pappe', 'woelkchen']) assert.strictEqual(typeof g.PS.R.particles[Z(p)], 'function', p);
  assert.ok(g.PS.R.actions[Z('spazieren')] && g.PS.R.actions[Z('teeparty')]);
  assert.ok(g.PS.R.icons[g.PS.R.actions[Z('teeparty')].ring.icon]);
  assert.strictEqual(g.PS.R.items[Z('teddy')].objType, T.kuschel);
  // Kein fester Platz im Zuhause (Belegungsplan Teil 2): alles über die Möbelkiste
  same(g.PS.R.placements.filter((p) => p.pack === ID).length, 0);

  // Ganze Szene mit allen Dingen in bewegten Zuständen, Tag und Nacht: kein Zufall, kein NaN
  let x = 6;
  const objs = {};
  for (const t of Object.values(T)) { objs[t] = add(g, t, 0, x); x += g.PS.R.types[t].w + 4; }
  g.S.time = 50;
  Object.assign(objs[T.zug].state, { p0: 0.3, t0: 49, bis: 60, fracht: 2 });
  Object.assign(objs[T.murmel].state, { k0: 48, k1: 49, k2: 49.9 });
  Object.assign(objs[T.tee].state, { pour: 49.5, teddy: 49.5, hase: 49.6 });
  Object.assign(objs[T.wagen].state, { hl: 1, kuschel: 1, wiggle: 1, hop: 49.8 });
  Object.assign(objs[T.kreisel].state, { bis: 51 });
  Object.assign(objs[T.bagger].state, { haufen: 3, grab: 49 });
  Object.assign(objs[T.rakete].state, { stufe: 4, start: 49, muster: 2 });
  for (const clock of [0.3, 0.85]) {
    g.S.clock = clock;
    const r = g.draw('state');
    assert.strictEqual(r.rngCalls, 0, 'Zeichnen ruft den Zufall auf');
    assert.strictEqual(r.nan, 0);
  }
  // HD: jedes Ding als Bild (plan/04 §9.2: ≤ 12 Zeichenaufrufe), keine Rechtecke, kein fehlender Frame
  for (const t of Object.values(T)) {
    const r = g.draw(t);
    assert.strictEqual(r.fillRect, 0, t + ': Rechtecke trotz Bild');
    assert.ok(r.drawImage >= 1 && r.drawImage <= 5, t + ': ' + r.drawImage + ' Bilder');
    same(r.missing, [], t + ': fehlende Frames');
  }
});

test('Antippen ohne Figur: jedes Ding reagiert sichtbar, erneutes Tippen wechselt durch', () => {
  const g = spiel();
  let x = 40;
  for (const t of Object.values(T)) {
    const o = add(g, t, 0, x);
    x += 34;
    const before = JSON.stringify(o.state), n = g.S.particles.length;
    tippe(g, o);
    assert.ok(JSON.stringify(o.state) !== before || g.S.particles.length > n, t + ' reagiert nicht');
  }
  // Durchwechseln: Teetisch reihum, Puppenwagen-Kuscheltier, Kuscheltier-Schleife
  const tee = add(g, T.tee, 1, 60), wagen = add(g, T.wagen, 1, 100), ku = add(g, T.kuschel, 1, 130);
  const wahl = [];
  for (let i = 0; i < 3; i++) { tippe(g, tee); wahl.push(tee.state.wahl); }
  same(wahl, [1, 2, 0]);
  assert.strictEqual(tee.state.pour, g.S.time);
  tippe(g, wagen); tippe(g, wagen);
  assert.strictEqual(wagen.state.kuschel, 2);
  tippe(g, ku);
  assert.strictEqual(ku.state.schleife, 1);
  g.check();
});

test('Eisenbahn: fährt eine Runde über S.time, hält an, tutet beim Tunnelausgang, Ladung wechselt', () => {
  const g = spiel();
  const o = add(g, T.zug, 0, 420), api = g.PS.Packs.api(ID);
  assert.strictEqual(api.zugPos(g.S, o), 0);
  tippe(g, o);
  assert.ok(o.state.bis > g.S.time);
  const heard = horche(g);
  let tuts = 0;
  for (let i = 0; i < 100; i++) {     // 10 s in Schritten zu 0,1 s
    g.S.time += 0.1;
    tick(g, o, 0.1);
  }
  tuts = heard.filter((n) => n === Z('train_toot')).length;
  heard.stop();
  assert.strictEqual(tuts, 1, 'einmal tut-tut beim Herauskommen aus dem Tunnel');
  const halt = api.zugPos(g.S, o);
  g.S.time += 5;
  assert.strictEqual(api.zugPos(g.S, o), halt, 'nach der Runde steht der Zug');
  assert.ok(Math.abs(halt - 1) < 0.02 || halt < 0.02, 'eine Runde (8 s × 0,125) ist geschafft: ' + halt);
  // Fährt er, wechselt erneutes Tippen die Ladung (Durchwechseln) und verlängert die Fahrt
  tippe(g, o);
  const f = o.state.fracht;
  g.S.time += 1;
  tippe(g, o);
  assert.strictEqual(o.state.fracht, (f + 1) % 4);
});

test('Murmelbahn: höchstens drei Murmeln zugleich, jede klingelt unten, Zähler und Ereignis', () => {
  const g = spiel();
  const o = add(g, T.murmel, 0, 420), api = g.PS.Packs.api(ID);
  let dings = 0;
  g.PS.on(Z('murmelDing'), () => { dings++; });
  assert.ok(api.murmel(g.S, o));
  g.S.time += 0.5;
  assert.ok(api.murmel(g.S, o));
  assert.ok(api.murmel(g.S, o));
  assert.strictEqual(api.murmel(g.S, o), false, 'vierte Murmel wartet (wackelt)');
  for (let i = 0; i < 40; i++) { g.S.time += 0.1; tick(g, o, 0.1); }
  assert.strictEqual(dings, 3);
  assert.strictEqual(g.S.ext[ID].murmeln, 3);
  same([o.state.k0, o.state.k1, o.state.k2], [-1, -1, -1]);
  assert.ok(api.murmel(g.S, o), 'danach ist wieder Platz');
});

test('Rakete: Stufe für Stufe bauen, dann Abflug zum Schein; Bagger-Haufen und Sandkasten', () => {
  const g = spiel();
  const o = add(g, T.rakete, 0, 420);
  const ev = [];
  g.PS.on(Z('raketeFertig'), () => ev.push('fertig'));
  g.PS.on(Z('abflug'), () => ev.push('abflug'));
  for (let i = 1; i <= 4; i++) { tippe(g, o); assert.strictEqual(o.state.stufe, i); }
  tippe(g, o);
  tippe(g, o);
  assert.strictEqual(o.state.stufe, 4, 'nie mehr als fertig');
  same(ev, ['fertig', 'abflug', 'abflug']);
  assert.strictEqual(g.S.ext[ID].starts, 2);
  assert.strictEqual(o.state.start, g.S.time);
  assert.ok(g.S.particles.some((p) => p.kind === Z('woelkchen')), 'Wölkchen statt Flammen');

  // Bagger: Haufen wächst bis 3, dann wird er glattgestrichen
  const b = add(g, T.bagger, 0, 440);
  const h = [];
  for (let i = 0; i < 5; i++) { tippe(g, b); h.push(b.state.haufen); }
  same(h, [1, 2, 3, 0, 1]);
  // Wer den Sandkasten (x 434) benutzt, bringt den Bagger darin zum Graben
  const sand = g.PS.Sim.findObj(g.S, 'sandkasten');
  g.S.time += 5;
  g.PS.emit('objectUseStart', { S: g.S, c: g.PS.Sim.findChar(g.S, 'kind'), o: sand, slot: 0 });
  assert.strictEqual(b.state.grab, g.S.time);
});

test('Posen-Effekte (fx) beim Benutzen: Zug fährt, Murmel rollt, Tee, Wiegen, Kreisel, Bagger, Bauen', () => {
  const g = spiel();
  const PS = g.PS, k = PS.Sim.findChar(g.S, 'kind');
  const fx = (pose, o) => PS.R.poses[Z(pose)].fx.run(g.S, k, o);
  const o = {};
  let x = 20;
  for (const t of Object.values(T)) { o[t] = add(g, t, 0, x); x += 30; }
  g.S.time = 10;
  fx('zugspielen', o[T.zug]);
  assert.ok(o[T.zug].state.bis > g.S.time);
  fx('murmeln', o[T.murmel]);
  assert.strictEqual(o[T.murmel].state.k0, g.S.time);
  fx('wiegen', o[T.wagen]);
  assert.ok(o[T.wagen].state.wiggle > 0);
  fx('kreiseln', o[T.kreisel]);
  assert.ok(o[T.kreisel].state.bis > g.S.time);
  fx('baggern', o[T.bagger]);
  assert.strictEqual(o[T.bagger].state.haufen, 1);
  fx('tee', null);                                     // busy ohne Objekt: darf nichts werfen
  // Bauen: ohne Können-Sterne alle zwei Effekte ein Schritt, fertig → Countdown-Spiel mit Abflug
  for (let i = 0; i < 8; i++) fx('raketenspiel', o[T.rakete]);
  assert.strictEqual(o[T.rakete].state.stufe, 4);
  assert.strictEqual(k._szFertig, false);
  for (let i = 0; i < 3; i++) fx('raketenspiel', o[T.rakete]);
  assert.strictEqual(k._szFertig, true);
  assert.ok(g.S.ext[ID].starts >= 1);
  same(PS.R.poses[Z('raketenspiel')].arms(0, k), [1, 1]);
});

test('Hand-Teddy: Kuscheln ohne Objekt (busy kern:handding) zeigt trotzdem Herzen', () => {
  const g = spiel();
  const PS = g.PS, k = PS.Sim.findChar(g.S, 'kind');
  k.mode = 'idle';
  assert.ok(PS.Sim.give(g.S, k, Z('teddy')) && PS.Sim.useItem(g.S, k));
  same([k.busy.action, k.busy.pose, !!k.busy.data.obj], ['kern:handding', Z('kuscheln'), false]);
  let herzen = 0;
  const puff = PS.Sim.puff;
  PS.Sim.puff = function (S, l, art) { if (art === 'heart') herzen++; return puff.apply(this, arguments); };
  for (let i = 0; i < 30 && k.mode === 'busy'; i++) g.run(0.1);
  PS.Sim.puff = puff;
  assert.ok(herzen >= 1, 'Herzen beim Kuscheln: ' + herzen);
  g.check();
});

test('Benutzen über Cmd.use: Figur geht hin, spielt, Invarianten halten', () => {
  const g = spiel();
  const PS = g.PS, k = PS.Sim.findChar(g.S, 'kind');
  let x = 400;
  for (const t of Object.values(T)) {
    const o = add(g, t, 0, Math.min(x, 504 - PS.R.types[t].w));
    x += 10;
    k.needs.fun = 30;
    assert.ok(PS.Sim.Cmd.use(g.S, k, o), t);
    g.run(40);
    assert.ok(k.needs.fun > 30, t + ': Spaß steigt');
    g.check();
  }
});

test('Benutzen füllt Spaß (ads) und wird gefühlt', () => {
  const g = spiel();
  const o = add(g, T.tee, 0, 420), k = g.PS.Sim.findChar(g.S, 'kind');
  k.needs.fun = 20;
  g.PS.Sim.Cmd.use(g.S, k, o);
  g.run(40);
  assert.ok(k.needs.fun > 40);
});

test('Aktionen mit dem echten Kern: Puppenwagen-Spaziergang und Teeparty', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, Auto = PS.Sim.Autonomy;
  const kind = PS.Sim.findChar(S, 'kind'), papa = PS.Sim.findChar(S, 'papa');
  S.clock = 0.3;
  for (const c of [kind, papa]) { c.level = 0; c.mode = 'idle'; for (const n in c.needs) c.needs[n] = 90; }
  kind.x = 300; papa.x = 330;
  const wagen = add(g, T.wagen, 0, 260), tee = add(g, T.tee, 0, 200);
  // Spaziergang: Wagen holen, vor sich her schieben, am Ziel wiegen
  kind.needs.fun = 40;
  assert.ok(Auto.runAction(S, kind, Z('spazieren'), wagen.id));
  const x0 = wagen.x;
  // Der Wagen fährt nur über PS.World.moveObject (andere Packs hören objectMoved), nie über o.x direkt
  let geschoben = false, xMoved = x0;
  PS.on('objectMoved', (e) => { if (e.o === wagen && e.reason === Z('schieben')) xMoved = wagen.x; });
  for (let i = 0; i < 60 && !S.ext[ID].spaziergaenge; i++) {
    g.run(0.5);
    geschoben = geschoben || wagen.state.wer === 'kind';
    assert.strictEqual(wagen.x, xMoved, 'x nur über moveObject');
  }
  assert.ok(geschoben, 'die Figur schiebt den Wagen');
  assert.ok(Math.abs(wagen.x - x0) >= 16, 'der Wagen ist mitgefahren: ' + x0 + ' → ' + wagen.x);
  assert.strictEqual(S.ext[ID].spaziergaenge, 1);
  assert.strictEqual(wagen.state.wer, '');
  assert.ok(kind.needs.fun >= 55);
  g.check();
  // Teeparty: das Kind lädt Papa ein (er ist oben, der Weg ist weit), es wartet am Tisch, bis er sitzt;
  // Freundschaft wächst, Ereignis
  const tp = PS.R.actions[Z('teeparty')];
  assert.ok(tp.ring.when(S, kind, papa));
  kind.mode = papa.mode = 'idle';
  papa.level = 1; papa.x = 60; papa.y = PS.Loc.of(papa).floorY(1);
  const vorher = PS.Life.rel(S, kind, papa);
  let parties = 0;
  PS.on(Z('teeparty'), (e) => { parties++; same([e.a.id, e.b.id], ['kind', 'papa']); });
  assert.ok(Auto.runAction(S, kind, Z('teeparty'), 'papa'));
  let amTisch = false;
  for (let i = 0; i < 80 && !parties; i++) {
    g.run(0.5);
    amTisch = amTisch || (kind.mode === 'busy' && papa.mode === 'busy' && kind.busy.pose === Z('tee') && papa.busy.pose === Z('tee'));
  }
  assert.ok(amTisch, 'beide sitzen gleichzeitig am Tisch');
  assert.strictEqual(parties, 1);
  assert.strictEqual(S.ext[ID].partys, 1);
  assert.ok(PS.Life.rel(S, kind, papa) >= vorher + 2);
  assert.ok(Math.abs(kind.x - (tee.x + 12)) <= 1 && Math.abs(papa.x - (tee.x + 21)) <= 1);
  g.check();
});

test('Autonomie: Kinder wählen Spaziergang und Teeparty', () => {
  const g = spiel();
  add(g, T.wagen, 0, 420);
  add(g, T.tee, 0, 440);
  g.S.clock = 0.3;
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  kind.level = 0; kind.x = 400;
  for (const n in kind.needs) kind.needs[n] = 90;
  const ids = g.rank(kind).map((p) => p.id);
  assert.ok(ids.includes(Z('spazieren')), ids.join(', '));
  assert.ok(ids.includes(Z('teeparty')), ids.join(', '));
});

test('Unsinnsdaten werden gesäubert', () => {
  const g = spiel();
  const s = def(g).save.sanitize;
  const leer = { murmeln: 0, starts: 0, partys: 0, spaziergaenge: 0 };
  same(s(undefined), leer);
  same(s(null), leer);
  same(s([1, 2]), leer);
  same(s({ murmeln: 'viel', starts: -3, partys: 1e12, spaziergaenge: 2.7, fremd: { x: 1 } }),
    { murmeln: 0, starts: 0, partys: 1e6, spaziergaenge: 2 });
});

test('Spielstand: hin und zurück, ohne Pack, wieder mit Pack', () => {
  const g = spiel();
  const r = add(g, T.rakete, 0, 420), z = add(g, T.zug, 0, 380);
  Object.assign(r.state, { stufe: 3, muster: 1 });
  Object.assign(z.state, { p0: 0.25, fracht: 2 });
  g.S.ext[ID].starts = 4;
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  assert.ok(ohne.S.orphans.objects.some((x) => x.type === T.rakete));
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext[ID].starts, 4);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, r.id).state.stufe, 3);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, z.id).state.fracht, 2);
});

test('Ohne optionale Packs und mit Geld aus: alles gratis, Spiel läuft mit Fuzz weiter', () => {
  const g = spiel(3);
  const PS = g.PS;
  for (const p of ['gefuehle', 'charakter', 'miteinander', 'geld', 'einrichten']) assert.strictEqual(PS.Packs.has(p), false);
  assert.strictEqual(PS.Wallet.enabled(g.S), false);
  assert.strictEqual(PS.Wallet.canPay(g.S, PS.Wallet.price(T.zug)), true);
  assert.strictEqual(PS.Wallet.price(T.zug), 6, 'Preis steht nur im Katalog');
  assert.strictEqual(PS.Wallet.value(g.S, Z('teddy'), null), 2);
  let x = 380;
  for (const t of [T.zug, T.bagger, T.kuschel]) { add(g, t, 0, x); x += 42; }
  add(g, T.murmel, 1, 300);
  add(g, T.tee, 1, 256);
  g.run(120).check();
  g.fuzz(60, { checkEvery: 5 });
});

// -------------------------------------------------------------------------------------------------
// HD-Sprites (plan/04 H2 Teil 2): Zustand → Frame, Overlays, Mischbetrieb ohne Grafik

// PS.Sprites.draw mitschreiben: Name (gespiegelt mit „~“ davor) und Ankerpunkt
function spion(PS) {
  const calls = [];
  const orig = PS.Sprites.draw;
  PS.Sprites.draw = function (g, name, x, y, o) {
    calls.push({ name: (o && o.flip ? '~' : '') + name, x, y });
    return orig.apply(this, arguments);
  };
  calls.stop = () => { PS.Sprites.draw = orig; };
  return calls;
}
// Ein Ding in einem Zustand zeichnen (wie der Prüfstand: Startwerte aus type.state)
function zeichne(g, type, st, time, night) {
  const PS = g.PS;
  const o = { id: 'probe_' + type, type, loc: 'zuhause', level: 0, x: 100, ext: {},
    state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0.5 }, PS.TYPES[type].state || {}, st || {}) };
  const S2 = Object.assign({}, g.S, { time: time || 0 });
  const m0 = H.missingNow(PS);
  const cc = PS.Debug.countingContext({ sprites: true });
  const calls = spion(PS);
  try {
    PS.Art.begin(cc, H.VIEW);
    PS.Art.drawObject(S2, o, !!night);
  } finally { calls.stop(); }
  return { names: calls.map((c) => c.name), calls, fillRect: cc.counts.fillRect, drawImage: cc.counts.drawImage,
    missing: H.missingSince(PS, m0) };
}

test('HD: jeder Zustand zeigt sein Bild (Zug in Ebenen, Haufen unter dem Bagger, Spiegeln, Abflug), ohne Rechtecke', () => {
  const g = spiel();
  const P2 = Math.PI / 2;
  const F = [
    // [Typ, Zustand, Zeit, Nacht, erwartete Bilder in Zeichenreihenfolge]
    [T.zug, {}, 0, false, [T.zug]],                                                        // Ruhe: Gesamtbild
    [T.zug, { p0: 0.3, t0: 49, bis: 60, fracht: 2 }, 50, false,                             // Lok im Tunnel
      [T.zug + '.schienen', T.zug + '.wagen.gelb.teddy', T.zug + '.wagen.blau', T.zug + '.huegel']],
    [T.zug, { p0: 0.6, fracht: 1 }, 5, false,                                               // hinten nach links
      [T.zug + '.schienen', T.zug + '.wagen.gelb.holz', '~' + T.zug + '.lok', T.zug + '.huegel']],
    [T.zug, { p0: 0.1, fracht: 3 }, 0, false,
      [T.zug + '.schienen', T.zug + '.wagen.gelb.ball', T.zug + '.wagen.blau', T.zug + '.lok', T.zug + '.huegel']],
    [T.murmel, {}, 0, false, [T.murmel]],
    [T.murmel, { wiggle: 1 }, P2 / 24, false, [T.murmel + '.klingt.0']],
    [T.murmel, { wiggle: 1 }, 3 * P2 / 24, false, [T.murmel + '.klingt.2']],
    [T.murmel, { k0: 9.5, c0: 3, k1: 8, c1: 6 }, 10, false, [T.murmel, 'p.spielzeug:murmel.3', 'p.spielzeug:murmel.6']],
    [T.tee, {}, 0, false, [T.tee]],
    [T.tee, { pour: 9.9 }, 10, false, [T.tee + '.giessen.0']],
    [T.tee, { pour: 10.2 }, 10.3, false, [T.tee + '.giessen.1']],
    [T.tee, { teddy: 10.3 }, 10.4, false, [T.tee + '.winken.0']],
    [T.tee, { teddy: 9.9 }, 10, false, [T.tee + '.winken.1']],
    [T.tee, { hase: 9.8 }, 10, false, [T.tee + '.huepfen.2']],
    [T.tee, { hase: 9.95, pour: 9.9 }, 10, false, [T.tee + '.huepfen.0']],                // der jüngste Auftritt
    [T.wagen, {}, 0, false, [T.wagen + '.teddy']],
    [T.wagen, { kuschel: 1, hop: 9.9 }, 10, false, [T.wagen + '.hase.hopp.1']],
    [T.wagen, { kuschel: 1, wiggle: 1 }, P2 / 10, false, [T.wagen + '.hase.schaukeln.2']],
    [T.wagen, { kuschel: 2, wiggle: 1 }, 3 * P2 / 10, false, [T.wagen + '.elefant.schaukeln.0']],
    [T.wagen, { kuschel: 2, hl: 1 }, 0, false, ['~' + T.wagen + '.elefant']],              // Griff links: gespiegelt
    [T.kreisel, {}, 0, false, [T.kreisel + '.farbe0.liegt']],
    [T.kreisel, { bis: 13, farbe: 2 }, 10, false, [T.kreisel + '.farbe2.dreht.4']],
    [T.kreisel, { bis: 11.3, farbe: 1 }, 10.3, false, [T.kreisel + '.farbe1.eiert.5']],
    [T.kreisel, { bis: 5, farbe: 3 }, 10, false, [T.kreisel + '.farbe3.liegt']],
    [T.bagger, {}, 0, false, [T.bagger]],
    [T.bagger, {}, 0, true, [T.bagger + '.nacht']],
    [T.bagger, { grab: 9.8, haufen: 1 }, 10, false, [T.bagger + '.graben']],               // Haufen kommt erst
    [T.bagger, { grab: 9.3, haufen: 1 }, 10, true, [T.bagger + '.tragen.nacht']],
    [T.bagger, { grab: 8.7, haufen: 3 }, 10, false, [T.bagger + '.haufen.gross', T.bagger + '.kippen.0']],
    [T.bagger, { grab: 8.7, haufen: 3 }, 10, true, [T.bagger + '.haufen.gross', T.bagger + '.kippen.nacht.0']],
    [T.bagger, { haufen: 2 }, 10, false, [T.bagger + '.haufen.mittel', T.bagger]],
    [T.rakete, {}, 0, false, [T.rakete + '.pappe']],
    [T.rakete, { stufe: 1 }, 0, false, [T.rakete + '.karton']],
    [T.rakete, { stufe: 3 }, 0, true, [T.rakete + '.flossen']],
    [T.rakete, { stufe: 4, muster: 1 }, 0, false, [T.rakete + '.fertig.streifen']],
    [T.rakete, { stufe: 4, muster: 0 }, 0, true, [T.rakete + '.fertig.sterne.nacht']],
    [T.rakete, { stufe: 4, muster: 2, start: 9 }, 10, false, [T.rakete + '.fertig.punkte']],   // Abflug
    [T.kuschel, {}, 0, false, [T.kuschel + '.rot']],
    [T.kuschel, { schleife: 3, hop: 9.8 }, 10, false, [T.kuschel + '.rosa.huepft.2']],
    [T.kuschel, { schleife: 1, hop: 9.95 }, 10, false, [T.kuschel + '.blau.huepft.0']],
  ];
  for (const [type, st, time, night, want] of F) {
    const r = zeichne(g, type, st, time, night);
    const was = type + ' ' + JSON.stringify(st) + ' t ' + time + (night ? ' nachts' : '');
    same(r.names, want, was);
    for (const n of want) assert.ok(FRAMES.has(n.replace(/^~/, '')), n + ' steht nicht im Blatt');
    assert.strictEqual(r.fillRect, 0, was + ': Rechtecke');
    assert.strictEqual(r.drawImage, want.length, was + ': drawImage');
    same(r.missing, [], was + ': fehlende Frames');
  }
  // Abflug: 3 px höher als in Ruhe, zittert 1 px nach rechts (spriteOpts dx/dy, der Kern versetzt das Typ-Bild)
  const ruhe = zeichne(g, T.rakete, { stufe: 4, muster: 2 }, 10).calls[0];
  const flug = zeichne(g, T.rakete, { stufe: 4, muster: 2, start: 9 }, 10).calls[0];
  assert.strictEqual(ruhe.y - flug.y, 3);
  const zitter = zeichne(g, T.rakete, { stufe: 4, muster: 2, start: 9 }, 10.2).calls[0];
  same([zitter.x - ruhe.x, ruhe.y - zitter.y], [1, 3]);
  // Gespiegelter Wagen bleibt in seinem Rechteck (Anker unten links)
  const links = zeichne(g, T.wagen, { hl: 1 }, 0).calls[0], rechts = zeichne(g, T.wagen, {}, 0).calls[0];
  same([links.x, links.y], [rechts.x, rechts.y]);
});

test('HD: Wagen mit Griff links und Rakete im Abflug über spriteOpts – sprite nie null, draw-Rückfall bleibt still', () => {
  const g = spiel();
  const PS = g.PS;
  const F = [
    // [Typ, Zustand, Zeit, erwartetes spriteOpts]
    [T.wagen, { hl: 1, kuschel: 1, wiggle: 1, hop: 0.5 }, 0.6, { flip: true }],
    [T.wagen, { hl: 0, kuschel: 1 }, 0, null],
    [T.rakete, { stufe: 4, muster: 1, start: 9 }, 9.1, { dx: 0, dy: 0 }],
    [T.rakete, { stufe: 4, muster: 1, start: 9 }, 10, { dx: 0, dy: -3 }],
    [T.rakete, { stufe: 4, muster: 1, start: 9 }, 10.2, { dx: 1, dy: -3 }],
    [T.rakete, { stufe: 4, muster: 1, start: 9 }, 11.35, { dx: 0, dy: -1 }],
    [T.rakete, { stufe: 4, muster: 1, start: 9 }, 11.6, null],              // gelandet
    [T.rakete, { stufe: 3, start: 9 }, 10, null],                           // nicht fertig: fliegt nicht
  ];
  for (const [type, st, time, want] of F) {
    const t = PS.R.types[type];
    const o = { id: 'p', type, loc: 'zuhause', level: 0, x: 100, ext: {}, state: Object.assign({ wiggle: 0 }, t.state, st) };
    const S2 = Object.assign({}, g.S, { time });
    const was = type + ' ' + JSON.stringify(st) + ' t ' + time;
    for (const night of [false, true]) {
      const n = t.sprite(o, S2, night);
      assert.ok(typeof n === 'string' && FRAMES.has(n), was + ': sprite ' + n);
    }
    same(t.spriteOpts(o, S2, false), want, was);
    // Der Kern zeichnet das Bild selbst, draw (Rückfall) bleibt still
    const d0 = t.draw;
    let gerufen = 0;
    t.draw = function () { gerufen++; return d0.apply(this, arguments); };
    try { zeichne(g, type, st, time); } finally { t.draw = d0; }
    assert.strictEqual(gerufen, 0, was + ': draw gerufen');
  }
});

test('HD: Zustandsraster über Zeit, Tag und Nacht – nur Frames aus dem Blatt, nie ein Rechteck', () => {
  const g = spiel();
  const raster = {
    [T.zug]: [{}, { p0: 0.2, t0: 0, bis: 9, fracht: 1 }, { p0: 0.95, t0: 0, bis: 9, fracht: 3 }],
    [T.murmel]: [{}, { wiggle: 0.6, k0: 0, k1: 1, k2: 2.5, c0: 1, c1: 4, c2: 9 }],
    [T.tee]: [{}, { pour: 0 }, { teddy: 0.5 }, { hase: 1 }, { pour: 0, teddy: 0.2, hase: 0.4 }],
    [T.wagen]: [{}, { kuschel: 1, wiggle: 1, hop: 0.5 }, { kuschel: 2, wiggle: 0.7 }, { hl: 1, kuschel: 1, wiggle: 1, hop: 1 }],
    [T.kreisel]: [{}, { bis: 3, farbe: 1 }, { bis: 6, farbe: 3 }],
    [T.bagger]: [{}, { grab: 0, haufen: 1 }, { grab: 1, haufen: 3 }, { haufen: 2 }],
    [T.rakete]: [{}, { stufe: 2 }, { stufe: 4, muster: 1 }, { stufe: 4, start: 0.5, muster: 2 }],
    [T.kuschel]: [{}, { schleife: 2, hop: 0.2 }, { schleife: 7, hop: 1.5 }],
  };
  let n = 0;
  for (const [type, states] of Object.entries(raster)) {
    for (const st of states) {
      for (let i = 0; i <= 64; i++) {
        const t = i * 0.05;
        for (const night of [false, true]) {
          const r = zeichne(g, type, st, t, night);
          const was = type + ' ' + JSON.stringify(st) + ' t ' + t.toFixed(2);
          assert.ok(r.names.length >= 1 && r.names.length <= 5, was + ': ' + r.names.length + ' Bilder');
          for (const nm of r.names) assert.ok(FRAMES.has(nm.replace(/^~/, '')), was + ': ' + nm);
          assert.strictEqual(r.fillRect, 0, was);
          same(r.missing, [], was);
          n++;
        }
      }
    }
  }
  assert.ok(n > 1000);
});

test('HD: Hand-Teddy, Posen-Overlays, Partikel und Rad-Symbol zeichnen ihre Frames', () => {
  const g = spiel();
  const PS = g.PS;
  const it = PS.R.items[Z('teddy')];
  assert.strictEqual(it.sprite, 'item.spielzeug:teddy');
  const probe = (fn) => {
    const cc = PS.Debug.countingContext({ sprites: true });
    const calls = spion(PS);
    try { PS.Art.begin(cc, H.VIEW); fn(); } finally { calls.stop(); }
    return { names: calls.map((c) => c.name), calls, fillRect: cc.counts.fillRect };
  };
  let r = probe(() => it.draw(50, 60, 1));
  same(r.names, ['item.spielzeug:teddy']);
  same([r.calls[0].x, r.calls[0].y], [50, 60], 'Pivot = Handpunkt');
  const F = { armL: 1, armR: 1, handL: { x: 40, y: 61 }, handR: { x: 52, y: 60 } };
  const c = { _szFertig: false };
  r = probe(() => {
    PS.R.poses[Z('murmeln')].overlay(g.S, c, F);
    PS.R.poses[Z('tee')].overlay(g.S, c, F);
    PS.R.poses[Z('raketenspiel')].overlay(g.S, c, F);
  });
  same(r.names, ['pose.spielzeug:murmeln.over', 'pose.spielzeug:tee.over', 'pose.spielzeug:raketenspiel.over']);
  same(r.calls.map((k) => [k.x, k.y]), [[52, 60], [52, 60], [40, 61]]);
  assert.strictEqual(r.fillRect, 0);
  // Arm unten bzw. Rakete fertig: kein Overlay
  r = probe(() => {
    PS.R.poses[Z('murmeln')].overlay(g.S, c, { armR: 0, handR: F.handR });
    PS.R.poses[Z('raketenspiel')].overlay(g.S, { _szFertig: true }, F);
  });
  same(r.names, []);
  const p = { seed: 0.3, x: 10.2, y: 20.7, t: 0 };
  r = probe(() => {
    PS.R.particles[Z('murmel')](PS.Art, p, 10, 21);
    PS.R.particles[Z('pappe')](PS.Art, p, 10, 21);
    PS.R.particles[Z('pappe')](PS.Art, Object.assign({}, p, { seed: 0.8 }), 10, 21);
    PS.R.particles[Z('woelkchen')](PS.Art, p, 10, 21);
  });
  same(r.names, ['p.spielzeug:murmel.2', 'p.spielzeug:pappe.1', 'p.spielzeug:pappe.0', 'p.spielzeug:woelkchen']);
  assert.strictEqual(r.fillRect, 0);
  for (const n of r.names) assert.ok(FRAMES.has(n), n);
  r = probe(() => PS.Art.icon(Z('tasse'), 3, 4));
  same(r.names, ['icon.spielzeug:tasse']);
  // Katalog-Vorschau der Rakete: fertiges Bild
  r = probe(() => PS.R.types[T.rakete].thumb(0, 0, { w: 24, h: 40 }));
  same(r.names, [T.rakete]);
});

test('Ohne Grafik (Bau ohne Bilder): der alte Code zeichnet alles, kein fehlender Frame', () => {
  const g = spiel(1, { art: false });
  const PS = g.PS;
  for (const t of Object.values(T)) {
    const r = g.draw(t);
    assert.ok(r.fillRect > 0 && r.fillRect <= 60, t + ': ' + r.fillRect + ' Rechtecke');
    assert.strictEqual(r.drawImage, 0, t);
    same(r.missing, [], t);
  }
  // Spiegeln und Abflug über draw, Overlays, Hand-Ding und Partikel über Rechtecke
  for (const [type, st, time] of [[T.wagen, { hl: 1, kuschel: 2 }, 0], [T.rakete, { stufe: 4, start: 9 }, 10],
    [T.zug, { p0: 0.6, fracht: 1 }, 5], [T.bagger, { haufen: 3 }, 10]]) {
    const r = zeichne(g, type, st, time, false);
    assert.ok(r.fillRect > 0 && r.drawImage === 0, type);
    same(r.missing, [], type);
  }
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, H.VIEW);
  PS.R.items[Z('teddy')].draw(50, 60, 1);
  PS.R.poses[Z('tee')].overlay(g.S, {}, { armR: 1, handR: { x: 52, y: 60 } });
  PS.R.particles[Z('murmel')](PS.Art, { seed: 0.3, x: 10, y: 20 }, 10, 20);
  assert.ok(cc.counts.fillRect > 0);
  assert.strictEqual(cc.counts.drawImage, 0);
});
