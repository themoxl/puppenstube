// Tests für das Pack „Krabbeln & Bauklötze“ (kleinkind). Schlank: Registrierung, Antippen, Benutzen,
// eigene Aktionen, Spielstand, ohne optionale Packs / Geld aus.
// wachsen (requires) liegt in einem eigenen Zweig: Fehlt es, lädt der Test einen leeren Stub aus einer
// temporären Datei.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const H = require('../helpers/harness');

const ID = 'kleinkind';
const T = {
  mess: 'kleinkind:messlatte', kiste: 'kleinkind:bauklotzkiste', gitter: 'kleinkind:laufgitter',
  topf: 'kleinkind:toepfchen', baelle: 'kleinkind:baellebad', steck: 'kleinkind:steckspiel', tisch: 'kleinkind:kindertisch',
};

// --- wachsen: echtes Pack oder leerer Stub -------------------------------------------------------
const HAS_WACHSEN = H.packList().some((p) => p.id === 'wachsen');
let stubFile = null;
function extra() {
  if (HAS_WACHSEN) return [];
  if (!stubFile) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-kleinkind-'));
    stubFile = path.join(dir, '30-wachsen-stub.js');
    fs.writeFileSync(stubFile, "(function (PS) { 'use strict'; PS.Packs.register({ id: 'wachsen', version: 1, coreApi: 2, " +
      "title: 'wachsen (Test-Stub)', requires: ['grundhaus'] }); })(globalThis.PS = globalThis.PS || {});\n");
    process.on('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* egal */ } });
  }
  return [stubFile];
}

function spiel(seed) {
  return H.game({ packs: [ID], extra: extra(), seed: seed || 1 });
}

function add(g, type, level, x) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });
  assert.ok(o, type);
  return o;
}

// Die Kind-Figur wird zum Kleinkind
function kleinkind(g) {
  const k = g.PS.Sim.findChar(g.S, 'kind');
  assert.ok(g.PS.Life.setStage(g.S, k, 'kleinkind'));
  return k;
}

const tippe = (g, o) => g.PS.Sim.Cmd.tapObj(g.S, o);

const def = (g) => g.PS.Packs.def(ID);
// Werte aus dem vm-Kontext haben eigene Prototypen: über JSON vergleichen
const same = (a, b, msg) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b, msg);
const ownParticles = (g, kind) => g.S.particles.filter((p) => p.kind === kind).length;

// -------------------------------------------------------------------------------------------------
test('Pack aktiviert: Typen, Posen, Aktionen, Klänge, Partikel und Ring-Symbol sind da', () => {
  const g = spiel();
  const P = g.PS.Packs;
  assert.ok(P.has(ID), JSON.stringify(P.list().filter((p) => p.id === ID)));
  assert.strictEqual(P.def(ID).coreApi, 2);
  // Belegungsplan: nur die Messlatte steht fest im Haus (OG-Treppenhaus, Wand 180–190)
  same(g.S.objects.filter((o) => o.type.indexOf(ID + ':') === 0).map((o) => o.id + '@' + o.level + '/' + o.x),
    ['kleinkind:messlatte_oben@1/180']);
  same(P.errors().map((e) => e.id + ': ' + e.msg), []);
  for (const t of Object.values(T)) assert.strictEqual(typeof g.PS.R.types[t].draw, 'function', t);
  for (const s of ['toddler_blocks', 'toddler_tumble', 'toddler_fanfare', 'toddler_peekaboo', 'toddler_balls',
    'toddler_squeak', 'toddler_plop']) assert.ok(g.PS.audio.has(ID + ':' + s), s);
  for (const a of ['kleinkind:krabbeln', 'kleinkind:guckguck']) assert.ok(g.PS.R.actions[a], a);
  assert.ok(g.PS.R.icons[g.PS.R.actions['kleinkind:guckguck'].ring.icon]);
  for (const p of ['bauen', 'gitter', 'toepfchen', 'baellebad', 'stecken', 'tischchen', 'messen', 'krabbeln', 'guckguck']) {
    assert.ok(g.PS.R.poses[ID + ':' + p], p);
  }
  // Zeichnen der ganzen Szene mit allen Dingen: kein Zufall, kein NaN
  let x = 40;
  for (const t of Object.values(T)) { add(g, t, 0, x); x += 34; }
  g.S.ext = g.S.ext || {};
  g.S.ext[ID] = def(g).save.sanitize({ marks: [{ c: 'kind', st: 'kind', h: 18, hair: '#f2c14e', skin: '#f6d0b1' }] });
  const r = g.draw('state');
  assert.strictEqual(r.rngCalls, 0);
  assert.strictEqual(r.nan, 0);
});

test('Bauklötze: jedes Tippen ein Klotz mehr, dann purzelt der Turm, grummelig, danach Lachen', () => {
  const g = spiel();
  const o = add(g, T.kiste, 1, 250);
  const k = kleinkind(g);
  k.x = 256; k.level = 1;
  let um = 0;
  g.PS.on('kleinkind:turmUm', () => { um++; });
  const max = def(g).tune.turmMax;
  for (let i = 1; i <= max; i++) { tippe(g, o); assert.strictEqual(o.state.turm, i); }
  tippe(g, o);
  assert.strictEqual(o.state.turm, 0);
  assert.strictEqual(o.state.fallT, g.S.time);
  assert.strictEqual(um, 1);
  assert.strictEqual(g.S.ext[ID].tuerme, 1);
  assert.ok(ownParticles(g, 'kleinkind:klotz') >= 3);
  assert.ok(k._kkLacht > g.S.time, 'Kleinkind daneben ist kurz grummelig');
  // Gesicht in der Bau-Pose: erst grummelig, nach dem Lachen fröhlich (tickSlow, 1 Hz)
  const face = g.PS.R.poses['kleinkind:bauen'].face;
  assert.strictEqual(face(k, g.S), 'sad');
  g.S.time += 2.5;
  def(g).tickSlow(g.S);
  assert.ok(!k._kkLacht);
  assert.strictEqual(k.emote.kind, 'happy');
  assert.strictEqual(face(k, g.S), 'happy');
});

test('Antippen ohne Figur: jedes Ding reagiert sichtbar (Zustand oder Partikel)', () => {
  const g = spiel();
  let x = 50;
  for (const t of Object.values(T)) {
    const o = add(g, t, 0, x);
    x += 36;
    const before = JSON.stringify(o.state), n = g.S.particles.length;
    tippe(g, o);
    assert.ok(JSON.stringify(o.state) !== before || g.S.particles.length > n, t + ' reagiert nicht');
  }
  // Steckspiel wechselt die Form durch, Laufgitter-Bär hüpft
  const st = add(g, T.steck, 1, 130);
  tippe(g, st); tippe(g, st);
  assert.strictEqual(st.state.form, 2);
  const lg = add(g, T.gitter, 1, 60);
  tippe(g, lg);
  assert.strictEqual(lg.state.hopT, g.S.time);
});

test('Benutzen über Cmd.use: das Kleinkind geht hin und benutzt jedes Ding', () => {
  for (const t of [T.kiste, T.gitter, T.topf, T.baelle, T.steck, T.tisch, T.mess]) {
    const g = spiel();
    const o = add(g, t, 1, 236);
    const k = kleinkind(g);
    for (const n of Object.keys(k.needs)) k.needs[n] = 60;
    assert.ok(g.PS.Sim.Cmd.use(g.S, k, o), t);
    let used = false;
    for (let i = 0; i < 300 && !used; i++) { g.run(0.1); used = k.mode === 'use' && k.use && k.use.objId === o.id; }
    assert.ok(used, t + ' wird nicht benutzt');
    g.check();
  }
});

test('Töpfchen-Fanfare und Messlatte: Striche je Figur und Phase, auch beim Wachsen', () => {
  const g = spiel();
  const k = kleinkind(g);
  const types = g.PS.R.types;
  const topf = add(g, T.topf, 1, 236), mess = g.PS.Sim.findObj(g.S, 'kleinkind:messlatte_oben');
  let fan = 0;
  g.PS.on('kleinkind:toepfchen', () => { fan++; });
  types[T.topf].use.end(g.S, k, topf, false);
  types[T.topf].use.end(g.S, k, topf, true);          // unterbrochen: keine Fanfare
  assert.strictEqual(fan, 1);
  assert.strictEqual(g.S.ext[ID].toepfchen, 1);
  types[T.mess].use.end(g.S, k, mess, false);
  types[T.mess].use.end(g.S, k, mess, false);          // gleiche Phase: kein zweiter Strich
  same(g.S.ext[ID].marks.map((m) => m.c + '/' + m.st + '/' + m.h), ['kind/kleinkind/14']);
  // Wachsen: Strich kommt von selbst dazu
  g.PS.Life.setStage(g.S, k, 'kind');
  same(g.PS.Packs.api(ID).striche(g.S).map((m) => m.st + '/' + m.h), ['kleinkind/14', 'kind/18']);
  // Antippen lässt die Striche funkeln
  const n = ownParticles(g, 'sparkle');
  tippe(g, mess);
  assert.ok(ownParticles(g, 'sparkle') > n);
  g.check();
});

test('Aktionen: Kleinkind krabbelt los, Größere spielen Guckguck (auch im Rad)', () => {
  const g = spiel();
  const k = kleinkind(g);
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  const A = g.PS.R.actions;
  const tag = { dl: 1, chars: g.S.chars }, nacht = { dl: 0, chars: g.S.chars };
  assert.ok(A['kleinkind:krabbeln'].plan(g.S, k, tag).score > 0);
  assert.strictEqual(A['kleinkind:krabbeln'].plan(g.S, k, nacht), null);
  assert.strictEqual(A['kleinkind:krabbeln'].plan(g.S, mama, tag), null);
  const p = A['kleinkind:guckguck'].plan(g.S, mama, tag);
  assert.strictEqual(p.target, 'kind');
  assert.strictEqual(A['kleinkind:guckguck'].plan(g.S, k, tag), null);
  assert.ok(A['kleinkind:guckguck'].ring.when(g.S, mama, k));
  assert.ok(!A['kleinkind:guckguck'].ring.when(g.S, k, mama));
  // Ende des Krabbelns: ein Stück weiter, mehr Spaß; Guckguck: Kleinkind freut sich
  k.needs.fun = 40;
  const x0 = k.x;
  A['kleinkind:krabbeln'].done(g.S, k, { dir: 1 }, false);
  assert.ok(k.x > x0 && k.needs.fun > 40);
  k.needs.fun = 40;
  A['kleinkind:guckguck'].done(g.S, mama, { target: 'kind' }, false);
  assert.ok(k.needs.fun > 40);
  assert.strictEqual(k.emote.kind, 'happy');
  g.check();
});

test('Autonomie über g.rank: Krabbeln und Guckguck stehen zur Wahl', () => {
  const g = spiel();
  g.S.clock = 0.3;
  const k = kleinkind(g);
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  for (const c of [k, mama]) for (const n of Object.keys(c.needs)) c.needs[n] = 90;
  assert.ok(g.rank(k).some((p) => p.id === 'kleinkind:krabbeln'));
  assert.ok(g.rank(mama).some((p) => p.id === 'kleinkind:guckguck'));
});

test('Unsinnsdaten werden gesäubert (sanitize ist auch Initialisierer)', () => {
  const g = spiel();
  const san = def(g).save.sanitize;
  const leer = { tuerme: 0, toepfchen: 0, marks: [] };
  same(san(undefined, 0), leer);
  same(san(null, 1), leer);
  same(san([1, 2], 1), leer);
  const d = san({ tuerme: 'viel', toepfchen: -3.7, marks: [null, 5, { c: '', st: 'kind', h: 18 }, { c: 'x', st: 'drache', h: 18 },
    { c: 'kind', st: 'kleinkind', h: 99, hair: 'rot', skin: '#E2A982' }, { c: 'mama', st: 'erwachsen', h: 'groß' }] }, 1);
  assert.strictEqual(d.tuerme, 0);
  assert.strictEqual(d.toepfchen, 0);
  assert.strictEqual(d.marks.length, 1);
  assert.strictEqual(d.marks[0].h, 30);
  assert.ok(/^#[0-9a-f]{6}$/i.test(d.marks[0].hair));
  assert.strictEqual(d.marks[0].skin, '#E2A982');
  const viele = san({ marks: Array.from({ length: 40 }, (_, i) => ({ c: 'c' + i, st: 'kind', h: 18 })) });
  assert.strictEqual(viele.marks.length, 12);
  assert.strictEqual(viele.marks[11].c, 'c39');
});

test('Spielstand: hin und zurück, ohne Pack, wieder mit Pack', () => {
  const g = spiel();
  const o = add(g, T.kiste, 0, 150);
  o.state.turm = 4;
  const k = kleinkind(g);
  g.PS.Packs.api(ID).messen(g.S, k, { still: true });
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  assert.ok(ohne.S.orphans.objects.some((x) => x.type === T.kiste));
  const wieder = ohne.reload({ extra: extra() });
  assert.strictEqual(wieder.S.ext[ID].marks.length, 1);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, o.id).state.turm, 4);
});

test('Ohne optionale Packs und mit Geld aus: alles gratis, Leben läuft weiter', () => {
  const g = spiel(3);
  for (const id of ['gefuehle', 'miteinander', 'charakter', 'geld', 'einrichten']) assert.ok(!g.PS.Packs.has(id));
  assert.strictEqual(g.PS.Wallet.enabled(g.S), false);
  assert.strictEqual(g.PS.Wallet.pay(g.S, g.PS.Wallet.price(T.baelle), { why: 'kauf' }), true);
  assert.strictEqual(g.PS.Wallet.price(T.topf), 0);   // Grundbedarf ohne Preis
  let x = 236;
  for (const t of [T.kiste, T.baelle, T.steck]) { add(g, t, 1, x); x += 34; }
  add(g, T.gitter, 0, 150);
  kleinkind(g);
  g.run(300).check();
  g.fuzz(60, { checkEvery: 5 });
});

// --- HD-Sprites (plan/04 §5, H2 Teil 2) ----------------------------------------------------------
// Zähl-Kontext im Welt-Maßstab: Frames, drawImage und fillRect einer Zeichnung
function zeichne(g, fn) {
  const PS = g.PS;
  const m0 = H.missingNow(PS);
  const cc = PS.Debug.countingContext({ sprites: true, log: true });
  PS.Art.begin(cc, Object.assign({ loc: 'zuhause' }, H.VIEW));
  fn(PS, g.S);
  return { fillRect: cc.counts.fillRect, drawImage: cc.counts.drawImage || 0, sprites: cc.sprites.slice(),
    log: cc.log.filter((l) => l[0] === 'I'), missing: H.missingSince(PS, m0), nan: cc.counts.nan };
}

test('HD: jeder Typ zeichnet über sein Bild, ohne fehlende Frames und ohne Rechtecke', () => {
  const g = spiel();
  const { PS, S } = g;
  const SP = PS.Sprites;
  assert.ok(SP && SP.ready(1), 'PS.Sprites bereit');
  for (const t of Object.values(T)) {
    const tp = PS.R.types[t];
    assert.ok(tp.sprite, t + ': sprite');
    assert.strictEqual(typeof tp.draw, 'function', t + ': draw bleibt als Rückfall bis H3');
    const r = g.draw(t);
    same(r.missing, [], t + ': fehlende Frames');
    assert.ok(r.drawImage >= 1, t + ': drawImage');
    assert.strictEqual(r.fillRect, 0, t + ': keine Rechtecke');
    assert.ok(r.sprites.every((n) => n.indexOf(t) === 0), t + ': ' + r.sprites.join(', '));
    for (const st of tp.spriteStates || []) assert.ok(SP.has(t + '.' + st) || SP.tag(t + '.' + st), t + '.' + st);
  }
  // Zustand → Frame (wie die alten draw-Funktionen unterscheiden); jeder Name ist ein vorhandener Frame
  const S2 = Object.assign({}, S, { time: 10 });
  const sp = (t, state, extraO) => {
    const tp = PS.R.types[t];
    const o = Object.assign({ state: Object.assign({}, tp.state || {}, state) }, extraO || {});
    const n = typeof tp.sprite === 'function' ? tp.sprite(o, S2, false) : tp.sprite;
    assert.ok(SP.has(n), t + ': ' + n + ' fehlt');
    return n;
  };
  const dran = { occ: ['kind'] };
  assert.strictEqual(sp(T.mess, {}), 'kleinkind:messlatte');
  assert.strictEqual(sp(T.kiste, {}), 'kleinkind:bauklotzkiste');
  assert.strictEqual(sp(T.kiste, { fallT: 9 }), 'kleinkind:bauklotzkiste.umgefallen');
  assert.strictEqual(sp(T.kiste, { fallT: 6 }), 'kleinkind:bauklotzkiste');
  assert.strictEqual(sp(T.gitter, {}), 'kleinkind:laufgitter');
  assert.strictEqual(sp(T.gitter, {}, dran), 'kleinkind:laufgitter.benutzt');
  assert.strictEqual(sp(T.gitter, { hopT: 9.9 }), 'kleinkind:laufgitter.hopsen.0');
  assert.strictEqual(sp(T.gitter, { hopT: 9.5 }), 'kleinkind:laufgitter.hopsen.2');
  assert.strictEqual(sp(T.gitter, { hopT: 9.7 }, dran), 'kleinkind:laufgitter.benutzt.hopsen.1');
  assert.strictEqual(sp(T.topf, {}), 'kleinkind:toepfchen');
  assert.strictEqual(sp(T.topf, { wiggle: 0.8 }), 'kleinkind:toepfchen.quietschen');
  assert.strictEqual(sp(T.baelle, {}), 'kleinkind:baellebad');
  assert.ok(/^kleinkind:baellebad\.wackeln\.[01]$/.test(sp(T.baelle, { wiggle: 0.5 })));
  assert.ok(/^kleinkind:baellebad\.wackeln\.[01]$/.test(sp(T.baelle, {}, dran)));
  same([0, 1, 2, 3, -1, NaN, 'x'].map((f) => sp(T.steck, { form: f }).slice(T.steck.length + 1)),
    ['stern', 'herz', 'viereck', 'stern', 'herz', 'stern', 'stern']);
  assert.strictEqual(sp(T.tisch, {}), 'kleinkind:kindertisch');
  assert.ok(/^kleinkind:kindertisch\.essen\.[01]$/.test(sp(T.tisch, {}, { occ: [null, 'kind'] })));
  // Bewegtes im overlay: Turmklötze als Einzelbilder, Striche der Messlatte mit Haut/Haar in R2 unter dem Ring
  const turm = g.draw(T.kiste, { state: { turm: 7 } });
  assert.strictEqual(turm.drawImage, 8);
  assert.strictEqual(turm.fillRect, 0);
  for (let k = 0; k < 7; k++) assert.ok(turm.sprites.includes('kleinkind:bauklotzkiste.klotz.' + k), 'Klotz ' + k);
  g.S.ext = g.S.ext || {};
  g.S.ext[ID] = def(g).save.sanitize({ marks: [{ c: 'kind', st: 'kind', h: 18, hair: '#f2c14e', skin: '#f6d0b1' },
    { c: 'mama', st: 'erwachsen', h: 28, hair: '#3b2a2a', skin: '#8d5a3b' }] });
  const latte = g.draw(T.mess);
  assert.strictEqual(latte.drawImage, 3);
  assert.strictEqual(latte.fillRect, 4);
  assert.ok(latte.sprites.includes('kleinkind:messlatte.strich'));
  same(latte.missing, []);
  assert.strictEqual(latte.nan, 0);
});

test('HD: Partikel, Ring-Symbol und Pose-Bilder (Löffel, Guckguck-Hände, Krabbeln umgefärbt)', () => {
  const g = spiel();
  const { PS, S } = g;
  const api = PS.Packs.api(ID);
  // Partikel: je Partikel ein Bild (Farbe aus seed, Form aus der Farbe), keine Rechtecke
  S.particles.length = 0;
  PS.Sim.puff(S, 'zuhause', 'kleinkind:klotz', 100, 120, 4, {});
  PS.Sim.puff(S, 'zuhause', 'kleinkind:ball', 140, 120, 4, {});
  for (const col of [PS.C.yellow, PS.C.red, PS.C.blue]) PS.Sim.puff(S, 'zuhause', 'kleinkind:form', 180, 120, 1, { color: col });
  const n = S.particles.length;
  assert.ok(n >= 6, 'Partikel da: ' + n);
  const p = zeichne(g, (PS2, S2) => PS2.Art.drawParticles(S2, { loc: 'zuhause' }));
  assert.strictEqual(p.drawImage, n);
  assert.strictEqual(p.fillRect, 0);
  same(p.missing, []);
  assert.ok(p.sprites.every((s) => /^p\.kleinkind:(klotz|ball|form)\.\d$/.test(s)), p.sprites.join(', '));
  for (const k of [0, 1, 2]) assert.ok(p.sprites.includes('p.kleinkind:form.' + k), 'Form ' + k);
  // Ring-Symbol aus dem Bild
  const ic = zeichne(g, (PS2) => PS2.Art.icon('kleinkind:guckguck', 10, 10));
  same(ic.sprites, ['icon.kleinkind:guckguck']);
  assert.strictEqual(ic.fillRect, 0);
  // Krabbeln: jede Phase hat ein Körperbild, gezeichnet mit Umfärbe-Schlüssel, in beide Richtungen ohne Lücke
  const k = kleinkind(g);
  k.look.skin = '#c68b5e';
  for (let t = 0; t <= 6.5; t += 0.1) {
    const b = api.krabbelBild(t);
    assert.ok(PS.Sprites.has(b.name), t.toFixed(1) + ': ' + b.name);
    for (const dir of [1, -1]) {
      k.mode = 'busy'; k.busy = { pose: 'kleinkind:krabbeln', t, dur: 6.5 }; k.dir = dir;
      const r = zeichne(g, (PS2, S2) => PS2.Art.drawChar(S2, k));
      same(r.missing, [], 'Krabbeln ' + t.toFixed(1) + ' / ' + dir);
      // Körperbild, dazu der Kopf aus den HD-Kern-Ebenen (drawHead: Haare, Kopf, Gesicht)
      assert.ok(r.drawImage >= 1 && r.drawImage <= 6 && r.fillRect === 0, 'Körperbild ' + t.toFixed(1) + ': ' + r.drawImage);
      assert.ok(r.log[0].indexOf('pose.kleinkind:krabbeln.k8|') > 0, 'umgefärbt: ' + r.log[0]);
      assert.strictEqual(r.nan, 0);
    }
  }
  const alle = ['vier.0', 'vier.1', 'hoch.0', 'hoch.1', 'hoch.2', 'laufen.0', 'laufen.1', 'plumps'];
  const gesehen = new Set();
  for (let t = 0; t <= 6.5; t += 0.05) gesehen.add(api.krabbelBild(t).name);
  same(alle.filter((f) => !gesehen.has('pose.kleinkind:krabbeln.k8.' + f)), [], 'jedes Krabbelbild kommt vor');
  // Guckguck (Größere): Hände als Bild je Kopfklasse statt zwei Rechtecken, gespiegelt an derselben Stelle
  const mama = PS.Sim.findChar(S, 'mama');
  const pos = [];
  for (const dir of [1, -1]) {
    mama.mode = 'busy'; mama.busy = { pose: 'kleinkind:guckguck', t: 0.2, dur: 4 }; mama.dir = dir;
    const r = zeichne(g, (PS2, S2) => PS2.Art.drawChar(S2, mama));
    same(r.missing, []);
    // ganze Figur aus HD-Teilen, die Hände genau ein Bild davor
    const hi = r.sprites.findIndex((n) => /guckguck/.test(n));
    assert.ok(hi >= 0 && r.sprites.filter((n) => /guckguck/.test(n)).length === 1 && r.fillRect === 0, 'Hände: ' + r.sprites.join(', '));
    pos.push(r.log[hi].split(' ').slice(2, 4).join(' '));
  }
  assert.strictEqual(pos[0], pos[1], 'gespiegelt deckt dieselben Augen ab');
  // Tischchen: Löffel als Bild an der rechten Hand
  k.mode = 'use'; k.use = { pose: 'kleinkind:tischchen', objId: null }; k.busy = null; k.anim = 0.5; k.dir = 1;
  const l = zeichne(g, (PS2, S2) => PS2.Art.drawChar(S2, k));
  assert.ok(l.sprites.includes('pose.kleinkind:tischchen.over'), l.sprites.join(', '));
  same(l.missing, []);
});

test('HD-Rückfall: ohne Bilddaten zeichnen die alten Funktionen (Mischbetrieb), nichts fehlt', () => {
  const g = H.game({ packs: [ID], extra: extra(), seed: 1, art: false });
  for (const t of Object.values(T)) {
    const r = g.draw(t);
    assert.ok(r.fillRect > 0, t + ': Rechtecke');
    assert.strictEqual(r.drawImage, 0, t);
    assert.strictEqual(r.rngCalls, 0, t);
  }
  const k = kleinkind(g);
  k.mode = 'busy'; k.busy = { pose: 'kleinkind:krabbeln', t: 1, dur: 6.5 };
  const r = zeichne(g, (PS2, S2) => PS2.Art.drawChar(S2, k));
  assert.ok(r.fillRect > 0);
  assert.strictEqual(r.drawImage, 0);
});
