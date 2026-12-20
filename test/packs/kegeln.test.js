// Tests für das Pack „Kegelbahn“ (src/packs/19-kegeln.js).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'kegeln';
const T = (k) => ID + ':' + k;
const BAHN = T('kegelbahn'), SPIEL = T('kegelspiel');
const TYPEN = [BAHN, SPIEL];

const spiel = (seed) => H.game({ packs: [ID], seed: seed || 1 });
const def = (g) => g.PS.Packs.def(ID);
const api = (g) => g.PS.Packs.api(ID);
const plain = (v) => JSON.parse(JSON.stringify(v));

function stelle(g, type, x) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level: 0, x });
  assert.ok(o, type + ' bei x ' + x);
  return o;
}
function rechteck(g, o, tx, ty) {
  const r = g.PS.Loc.of(o).objRect(o);
  r.cx = r.x + r.w / 2;
  if (tx != null) { r.px = r.tx = r.x + tx; r.py = r.ty = r.y + (ty == null ? r.h / 2 : ty); }
  return r;
}
const tippe = (g, o, tx, ty) => def(g).types[o.type].tap(g.S, o, rechteck(g, o, tx, ty));
// Zeit vergehen lassen, wie der Kern es für Objekte tut (type.tick)
function warte(g, o, sek) { g.S.time += sek; def(g).types[o.type].tick(g.S, o, sek); }
function klaenge(g) { const list = []; g.PS.Sim.sfx = (name) => { list.push(name); }; return list; }
const stehend = (o) => o.state.kegel & 511;

test('Pack aktiviert ohne Fehler, ohne optionale Packs und mit Geld „aus“', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(plain(PS.Packs.errors().map((e) => e.id + ': ' + e.msg)), []);
  for (const t of TYPEN) assert.ok(PS.R.types[t] && PS.R.types[t].use, t);
  for (const p of ['werfen', 'jubeln']) assert.ok(PS.R.poses[T(p)], p);
  for (const a of ['zusammen', 'mitspielen', 'anfeuern']) assert.ok(PS.R.actions[T(a)], a);
  for (const k of Object.keys(def(g).sounds)) assert.ok(PS.audio.has(k), k);
  assert.ok(PS.R.icons[PS.R.actions[T('zusammen')].ring.icon]);
  assert.ok(PS.R.particles[T('konfetti')]);
  // ohne Geld-Anbieter ist alles gratis
  assert.strictEqual(PS.Wallet.enabled(g.S), false);
  assert.strictEqual(PS.Wallet.pay(g.S, PS.Wallet.price(BAHN)), true);
});

test('Antippen: Kugel rollt, mindestens ein Kegel fällt, Klappern beim Aufprall; liegen alle, wird aufgestellt', () => {
  for (const type of TYPEN) {
    const g = spiel(2);
    const o = stelle(g, type, 400), toene = klaenge(g);
    let wuerfe = 0;
    while (stehend(o)) {
      const vorher = stehend(o);
      tippe(g, o);
      wuerfe++;
      assert.ok(api(g).wirft(g.S, o), type + ': Kugel rollt');
      assert.ok((stehend(o) & ~vorher) === 0 && stehend(o) !== vorher, type + ': mindestens ein Kegel fällt');
      assert.strictEqual(toene[toene.length - 1], T('ball_roll'));
      warte(g, o, 0.3);
      assert.ok(!toene.includes(T('pins_clatter')) || wuerfe > 1, 'noch kein Klappern, die Kugel rollt');
      warte(g, o, 2);
      assert.strictEqual(toene.filter((k) => k === T('pins_clatter')).length, wuerfe, type + ': Klappern beim Aufprall');
      assert.ok(wuerfe <= 9);
    }
    tippe(g, o);
    assert.strictEqual(stehend(o), 511, type + ': alle wieder aufgestellt');
    assert.strictEqual(toene[toene.length - 1], type === BAHN ? T('pinsetter') : T('pins_pop'));
    assert.strictEqual(g.S.ext[ID].wuerfe, wuerfe);
  }
});

test('Kein Scheitern: jeder Wurf trifft; alle Neune feiert mit Konfetti, Ereignis und Sternlampe', () => {
  const g = spiel(7);
  const PS = g.PS, o = stelle(g, BAHN, 400);
  const neune = [];
  PS.on(T('alleneune'), (e) => neune.push(e.o.id));
  let konfetti = 0;
  for (let i = 0; i < 300; i++) {
    const vorher = stehend(o);
    if (!vorher) { api(g).aufstellen(g.S, o, null); warte(g, o, 1); continue; }
    assert.ok(api(g).werfen(g.S, o, null));
    assert.ok(stehend(o) < vorher, 'Wurf ' + i + ' trifft');
    g.S.particles.length = 0;
    warte(g, o, 2);
    konfetti += g.S.particles.filter((p) => p.kind === T('konfetti')).length;
  }
  const st = api(g).statistik(g.S);
  assert.ok(st.neuner >= 10, 'alle Neune kommt oft genug vor: ' + st.neuner);
  assert.strictEqual(neune.length, st.neuner);
  assert.strictEqual(o.state.neun, st.neuner);
  assert.ok(konfetti >= 12 * st.neuner);
  assert.ok(g.S.particles.length <= 200);
});

test('Kegelaufsteller (Haube, Zugschnur) stellt jederzeit auf; während die Kugel rollt, wackelt es nur', () => {
  const g = spiel(3);
  const o = stelle(g, BAHN, 400), toene = klaenge(g);
  tippe(g, o, 5, 18);                              // links auf die Bahn: werfen
  const nachWurf = stehend(o);
  assert.ok(nachWurf < 511);
  tippe(g, o, 38, 2);                              // Haube, aber die Kugel rollt noch
  assert.strictEqual(stehend(o), nachWurf);
  assert.ok(o.state.wiggle > 0);
  assert.strictEqual(toene[toene.length - 1], 'tap');
  warte(g, o, 2.5);
  tippe(g, o, 23, 11);                             // Zugschnur
  assert.strictEqual(stehend(o), 511);
  assert.strictEqual(toene[toene.length - 1], T('pinsetter'));
});

// Echter Tipp-Pfad: PS.UI.input → hitWorld (type.hit) → Cmd.tapObj mit Fingerpunkt (K9) → type.tap
test('Im echten Spiel: stehende Kegel antippen wirft (auch rechts), nur die Haube stellt auf; Kegelspiel ohne Aufsteller', () => {
  for (const type of TYPEN) {
    const g = spiel(3);
    const PS = g.PS;
    PS.Packs.tune(ID, { neunChance: 0, kranzChance: 0 });   // nach dem ersten Wurf stehen noch Kegel
    Object.assign(PS.view, { viewW: 352, H: 216, extra: 0, scale: 1, offX: 0, offY: 0 });
    PS.UI.reset();
    g.S.selectedId = null;
    // Platz im Garten frei räumen (Schaukel, Sandkasten …), damit nur die Bahn unter dem Finger liegt
    g.S.objects = g.S.objects.filter((x) => {
      if ((x.loc || 'zuhause') !== 'zuhause' || x.level !== 0) return true;
      const q = PS.Loc.of(x).objRect(x);
      return q.x > 450 || q.x + q.w < 395;
    });
    const o = stelle(g, type, 400), toene = klaenge(g);
    PS.view.camX = 300;
    const r = PS.Loc.of(o).objRect(o);
    const finger = (lx, ly) => { const sx = r.x + lx - PS.view.camX, sy = r.y + ly; PS.UI.input.down(sx, sy); PS.UI.input.up(sx, sy); };
    finger(4, r.h - 4);
    const nachWurf = stehend(o);
    assert.ok(nachWurf > 0 && nachWurf < 511, type + ': erster Wurf');
    warte(g, o, 3);
    if (type === BAHN) finger(36, 15); else finger(24, 7);   // rechter hinterer Kegel
    assert.ok(stehend(o) < nachWurf, type + ': Tipp auf die stehenden Kegel wirft, statt aufzustellen');
    assert.strictEqual(toene[toene.length - 1], T('ball_roll'));
    warte(g, o, 3);
    if (type === BAHN) {
      o.state.kegel = 0b100000001;
      finger(32, 1);                               // Haube
      assert.strictEqual(stehend(o), 511, 'Haube stellt auf');
      assert.strictEqual(toene[toene.length - 1], T('pinsetter'));
    }
  }
});

test('Mit Figur (Cmd.use): Mama geht zur Kegelbahn, kegelt und hat danach mehr Spaß', () => {
  const g = spiel(4);
  const PS = g.PS, o = stelle(g, BAHN, 400);
  const mama = PS.Sim.findChar(g.S, 'mama');
  mama.needs.fun = 20;
  assert.ok(PS.Sim.Cmd.use(g.S, mama, o));
  let benutzt = false;
  for (let i = 0; i < 40 && !benutzt; i++) { g.run(1); benutzt = mama.mode === 'use' && mama.use.objId === o.id; }
  assert.ok(benutzt, 'Mama kegelt');
  assert.strictEqual(mama.use.pose, T('werfen'));
  g.run(10);
  assert.ok(mama.needs.fun > 45, 'Spaß ' + mama.needs.fun.toFixed(1));
  g.check();
});

test('Zu zweit: abwechselnd werfen, liegen alle, Schnur ziehen; beim Abräumen abklatschen', () => {
  const g = spiel(5);
  const PS = g.PS, o = stelle(g, BAHN, 400), u = def(g).types[BAHN].use, fx = PS.R.poses[T('werfen')].fx;
  const [mama, kind] = ['mama', 'kind'].map((id) => PS.Sim.findChar(g.S, id));
  PS.Packs.tune(ID, { neunChance: 1 });           // jeder erste Wurf: alle Neune
  for (const [c, slot] of [[mama, 0], [kind, 1]]) { PS.Sim._internal.beginUse(g.S, c, o.id, slot); u.start(g.S, c, o); }
  const toene = klaenge(g), werfer = [];
  PS.on(T('wurf'), (e) => werfer.push(e.c.id));
  for (let i = 0; i < 6; i++) {
    for (const c of [mama, kind]) fx.run(g.S, c, o);
    warte(g, o, 2.2);
  }
  assert.deepStrictEqual(werfer, ['mama', 'kind', 'mama']);   // dazwischen wird aufgestellt
  assert.ok(toene.includes(T('pinsetter')), 'Schnur gezogen');
  assert.ok(toene.includes(T('high_five')), 'abgeklatscht');
  assert.ok(mama._kegeln.j >= 0 && kind._kegeln.j >= 0, 'beide jubeln');
  assert.strictEqual(PS.R.poses[T('werfen')].face(kind), 'wow');
  u.end(g.S, mama, o, false);
  assert.strictEqual(g.S.ext[ID].spiele, 1);
});

test('Autonomie: mitspielen, zusammen und anfeuern; Elternschalter aus', () => {
  const g = spiel(6);
  const PS = g.PS, o = stelle(g, BAHN, 400);
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => PS.Sim.findChar(g.S, id));
  for (const c of [mama, papa, kind]) { for (const k in c.needs) c.needs[k] = 60; c.mode = 'idle'; c.level = 0; }
  const ctx = { dl: 1, objects: g.S.objects, chars: g.S.chars };
  const A = (k) => PS.R.actions[T(k)];
  // niemand spielt: zu zweit hingehen, aber noch nicht mitspielen oder anfeuern
  const plan = A('zusammen').plan(g.S, mama, ctx);
  assert.ok(plan && plan.score > 0 && plan.target !== 'mama');
  assert.strictEqual(A('mitspielen').plan(g.S, papa, ctx), null);
  assert.strictEqual(A('anfeuern').plan(g.S, papa, ctx), null);
  assert.strictEqual(A('zusammen').plan(g.S, mama, Object.assign({}, ctx, { dl: 0 })), null, 'nachts wird geschlafen');
  // Mama spielt: Papa macht mit, die Bahn lockt
  PS.Sim._internal.beginUse(g.S, mama, o.id, 0);
  const mit = A('mitspielen').plan(g.S, papa, ctx);
  assert.ok(mit && mit.target === o.id);
  assert.ok(PS.R.types[BAHN].use.appeal(g.S, papa, o) > 1);
  assert.ok(A('anfeuern').plan(g.S, kind, ctx));
  assert.ok(A('mitspielen').run(g.S, papa, mit));
  assert.strictEqual(papa.goal && papa.goal.objId, o.id);
  // Elternschalter aus
  PS.Settings.set(ID, 'selbst', false);
  assert.strictEqual(A('anfeuern').plan(g.S, kind, ctx), null);
  assert.ok(PS.R.types[BAHN].use.appeal(g.S, kind, o) < 1);
  PS.Settings.set(ID, 'selbst', true);
  assert.ok(g.rank(kind).some((p) => p.id === T('anfeuern')));
});

test('Miteinander-Rad: „Kegeln“ schickt beide an dieselbe Bahn', () => {
  const g = spiel(8);
  const PS = g.PS, a = PS.R.actions[T('zusammen')];
  const [kind, papa] = ['kind', 'papa'].map((id) => PS.Sim.findChar(g.S, id));
  assert.strictEqual(a.ring.when(g.S, kind, papa), false, 'ohne Bahn kein Eintrag');
  const o = stelle(g, SPIEL, 420);
  assert.strictEqual(a.ring.when(g.S, kind, papa), true);
  assert.ok(a.run(g.S, kind, { score: 0, target: 'papa', fromUser: true }));
  assert.strictEqual(kind.goal.objId, o.id);
  assert.strictEqual(papa.goal.objId, o.id);
  g.run(30);
  g.check();
});

test('Spielstand: Unsinn wird gesäubert, hin und zurück; ohne Pack laden und wieder mit', () => {
  const g = spiel();
  const s = def(g).save.sanitize;
  const leer = { wuerfe: 0, neuner: 0, kraenze: 0, spiele: 0 };
  assert.deepStrictEqual(plain(s(undefined)), leer);
  assert.deepStrictEqual(plain(s(null)), leer);
  assert.deepStrictEqual(plain(s([1, 2])), leer);
  assert.deepStrictEqual(plain(s({ wuerfe: 'viel', neuner: -3, kraenze: Infinity, spiele: 4.7 })), Object.assign({}, leer, { spiele: 4 }));
  g.roundtrip();
  const o = stelle(g, BAHN, 400);
  api(g).werfen(g.S, o, null);
  g.run(3);
  g.roundtrip();
  const kegel = o.state.kegel, wuerfe = g.S.ext[ID].wuerfe;
  const ohne = g.reload({ exclude: [ID] });
  assert.ok(ohne.S.orphans.objects.some((x) => x.type === BAHN));
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext[ID].wuerfe, wuerfe);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, o.id).state.kegel, kegel);
});

// Glanz-Durchgang des Kerns für eine Kegelbahn bei x 400 (nachts/tags) mit Zähl-Kontext und Bildprotokoll
function glanzDurchgang(g, o, night, state) {
  const PS = g.PS;
  Object.assign(o.state, state);
  const cc = PS.Debug.countingContext({ log: true, sprites: true }), r0 = PS.U.rngCalls();
  PS.Art.begin(cc, { camX: 300, viewW: 352, H: 216, extra: 0 });
  const n = PS.Render.glow(g.S, { loc: 'zuhause', camX: 300, viewW: 352, night });
  assert.strictEqual(PS.U.rngCalls() - r0, 0, 'Zufall im Nachtleuchten');
  assert.strictEqual(cc.counts.nan, 0);
  return { n, rects: cc.counts.fillRect, bilder: cc.counts.drawImage || 0, alpha: PS.Art.g().globalAlpha,
    log: Array.from(cc.log).filter((z) => z[0] === 'I'), sprites: cc.sprites || [] };
}

test('Nachtleuchten ohne Bilder: angegangene Sternlampen strahlen über type.glow (Code), nur nachts, ohne Zufall', () => {
  const g = H.game({ packs: [ID], seed: 1, art: false });
  const o = stelle(g, BAHN, 400);
  const glanz = (night, state) => glanzDurchgang(g, o, night, state);
  assert.strictEqual(glanz(true, { neun: 0 }).rects, 0, 'ohne alle Neune bleibt es dunkel');
  assert.strictEqual(glanz(false, { neun: 3 }).n, 0, 'am Tag kein Leuchten');
  const nacht = glanz(true, { neun: 3 });
  assert.strictEqual(nacht.n, 1);
  assert.strictEqual(nacht.rects, 1 + 3, 'ein Schein und drei Lampen');
  assert.strictEqual(nacht.bilder, 0);
  assert.strictEqual(nacht.alpha, 1);
  assert.strictEqual(glanz(true, { neun: 40, _setzT: g.S.time - 0.3, wiggle: 0.5 }).rects, 1 + 5, 'höchstens fünf');
  assert.strictEqual(glanz(true, { neun: -4, _setzT: null, wiggle: 0 }).rects, 0, 'Unsinn: keine Lampe');
});

test('HD-Nachtleuchten: Leuchtsterne als Bild genau auf dem Aufsteller (keine doppelten Lampen), Schein mit alpha', () => {
  const g = spiel();
  const PS = g.PS, o = stelle(g, BAHN, 400);
  const { x, y } = PS.Loc.of(o).objRect(o);
  const glanz = (night, state) => glanzDurchgang(g, o, night, state);
  const bild = (name, bx, by, alpha) => 'I ' + BAHN + '.' + name + ' ' + bx + ' ' + by + ' 22.5 7 ' + alpha + ' ';
  assert.strictEqual(glanz(true, { neun: 0 }).n, 1);
  assert.strictEqual(glanz(true, { neun: 0 }).bilder, 0, 'ohne alle Neune bleibt es dunkel');
  assert.strictEqual(glanz(false, { neun: 3 }).n, 0, 'am Tag kein Leuchten');
  // ruhig: am selben Punkt wie der Aufsteller im overlay (Pivot (1, 0) = (x+22, y)), keine Code-Rechtecke
  const nacht = glanz(true, { neun: 3 });
  assert.strictEqual(nacht.rects, 0, 'keine Code-Lampen mehr');
  assert.deepStrictEqual(nacht.log, [bild('schein.3', x + 21.5, y, 0.35), bild('licht.3', x + 21.5, y, 1)]);
  assert.strictEqual(nacht.alpha, 1);
  const tag = protokoll(g, BAHN, { neun: 3 });
  assert.ok(tag.log.includes('I ' + BAHN + '.aufsteller.3 ' + (tag.r.x + 21.5) + ' ' + tag.r.y + ' 22.5 13.5 1 '), tag.log.join('\n'));
  // Aufstellen (Haube 2 tiefer, wie teile), Wackeln auf Halbpixel, höchstens fünf
  const now = g.S.time = 50;
  const setz = glanz(true, { neun: 40, _setzT: now - 0.2, _alt: 0, wiggle: 0 });
  assert.deepStrictEqual(setz.log, [bild('schein.5', x + 21.5, y + 2, 0.35), bild('licht.5', x + 21.5, y + 2, 1)]);
  const teil = protokoll(g, BAHN, { neun: 5, _setzT: now - 0.2, _alt: 0, kegel: 511 });
  assert.ok(teil.log.includes('I ' + BAHN + '.aufsteller.5.zug ' + (teil.r.x + 21.5) + ' ' + (teil.r.y + 2) + ' 22.5 13.5 1 '), teil.log.join('\n'));
  g.S.time = Math.PI / 60;                          // sin(30·t) = 1: Wackeln um 1,5
  const wackel = glanz(true, { neun: 1, _setzT: null, wiggle: 1 });
  assert.deepStrictEqual(wackel.log, [bild('schein.1', x + 23, y, 0.35), bild('licht.1', x + 23, y, 1)]);
  // jede Lampenzahl hat beide Bilder
  for (let n = 1; n <= 5; n++) {
    for (const name of ['licht', 'schein']) assert.ok(PS.Sprites.has(BAHN + '.' + name + '.' + n), name + ' ' + n);
  }
});

// Zustände für das Zeichnen: Ruhe, Sternlampen, Wurf (rollt, Aufprall, Grube, Rücklauf), Aufstellen, Unsinn
function zustaende(now) {
  return [{}, { neun: 3 }, { kegel: 0 }, { kegel: 0b100100000, neun: 12 }, { neun: -4 },
    { _wurfT: now - 0.05, _trifft: 511, kegel: 0 }, { _wurfT: now - 0.5, _trifft: 7, kegel: 504 },
    { _wurfT: now - 0.97, _trifft: 511, kegel: 0 }, { _wurfT: now - 1.2, _trifft: 3, kegel: 508 },
    { _wurfT: now - 1.6, _trifft: 3, kegel: 508 }, { _setzT: now - 0.2, _alt: 5, kegel: 511 },
    { _setzT: now - 0.6, _alt: 0, kegel: 511 }, { _wurfT: now + 3, kegel: 'x', _alt: null }];
}

test('Zeichnen ohne Bilder (Rückfall draw) in allen Animationszuständen: ohne NaN und Zufall, im Rechteck-Budget', () => {
  const g = H.game({ packs: [ID], seed: 1, art: false });
  const now = g.S.time = 50;
  for (const type of TYPEN) {
    for (const state of zustaende(now)) {
      for (const night of [false, true]) {
        const r = g.draw(type, { state, night });
        assert.strictEqual(r.nan, 0, type + ' ' + JSON.stringify(state));
        assert.strictEqual(r.rngCalls, 0, type + ': Zufall beim Zeichnen');
        assert.strictEqual(r.drawImage, 0, type + ': ohne Bilder zeichnet draw');
        assert.ok(r.fillRect > 10 && r.fillRect <= 70, type + ': ' + r.fillRect + ' Rechtecke');
      }
    }
  }
});

// ---------------------------------------------------------------------------
// HD-Bilder (plan/04 §5.4, §9.2): sprite + overlay, Teilbilder an den Code-Koordinaten

// Ein Objekt zeichnen und das drawImage-Protokoll ('I <frame> <dx> <dy> <dw> <dh> <alpha> <pal>') liefern
function protokoll(g, type, state) {
  const PS = g.PS;
  const o = { id: 'probe', type, loc: 'zuhause', level: 0, x: 100, ext: {},
    state: Object.assign({ wiggle: 0 }, PS.R.types[type].state, state) };
  const cc = PS.Debug.countingContext({ log: true, sprites: true });
  PS.Art.begin(cc, H.VIEW);
  PS.Art.drawObject(g.S, o, false);
  return { r: PS.Loc.of(o).objRect(o), log: Array.from(cc.log).filter((z) => z[0] === 'I'), fill: cc.counts.fillRect };
}
const zeile = (name, x, y, w, h) => 'I ' + name + ' ' + x + ' ' + y + ' ' + w + ' ' + h + ' 1 ';

test('HD: jeder Typ zeichnet über sprite, ohne fehlende Frames und ohne Rechtecke, in allen Animationszuständen', () => {
  const g = spiel();
  const PS = g.PS, now = g.S.time = 50;
  for (const type of TYPEN) {
    const tp = PS.R.types[type];
    assert.strictEqual(typeof tp.sprite, 'function', type + ': sprite');
    assert.strictEqual(typeof tp.overlay, 'function', type + ': overlay');
    assert.strictEqual(typeof tp.draw, 'function', type + ': draw bleibt bis H3 als Rückfall');
    const r0 = g.draw(type);
    assert.deepStrictEqual(r0.missing, [], type);
    assert.deepStrictEqual(r0.sprites, [type], type + ': ruhig ein Gesamtbild');
    assert.strictEqual(r0.fillRect, 0);
    for (const state of zustaende(now)) {
      for (const night of [false, true]) {
        const was = type + ' ' + JSON.stringify(state) + (night ? ' nachts' : '');
        const r = g.draw(type, { state, night });
        assert.deepStrictEqual(r.missing, [], was);
        assert.strictEqual(r.fillRect, 0, was + ': keine Rechtecke');
        assert.ok(r.drawImage >= 1 && r.drawImage <= (type === BAHN ? 12 : 11), was + ': ' + r.drawImage + ' drawImage');
        assert.strictEqual(r.nan, 0, was);
        assert.strictEqual(r.rngCalls, 0, was + ': Zufall beim Zeichnen');
        for (const n of r.sprites) assert.ok(PS.Sprites.has(n), n);
      }
    }
  }
  // Abdeckung: jede Lage jedes Kegels, jede Drehstufe und jeder Aufsteller (mit und ohne Zug) kommt vor
  const gezeigt = new Set();
  for (const type of TYPEN) {
    for (let t = 0; t < 2.2; t += 0.02) {
      for (const n of g.draw(type, { state: { _wurfT: now - t, _trifft: 511, kegel: 0 } }).sprites) gezeigt.add(n);
      for (let neun = 0; neun <= 5; neun++) {
        for (const n of g.draw(type, { state: { _setzT: now - t, _alt: 0, kegel: 511, neun } }).sprites) gezeigt.add(n);
      }
    }
  }
  // Nachtleuchten (Glanz-Durchgang): Schein und Leuchtsterne je Lampenzahl
  const o = stelle(g, BAHN, 400);
  for (let neun = 1; neun <= 5; neun++) for (const n of glanzDurchgang(g, o, true, { neun }).sprites) gezeigt.add(n);
  const ungezeigt = Array.from(PS.Sprites.names(ID + ':')).filter((n) => !gezeigt.has(n));
  assert.deepStrictEqual(ungezeigt, []);
});

test('HD: ruhig Gesamtbild (Bahn: Aufsteller mit Sternlampen darüber), sonst Grundbild und Teile an den Code-Punkten', () => {
  const g = spiel();
  const now = g.S.time = 50;
  // ruhig: ein Bild, unten links am Objekt-Rechteck; Sternlampen: Aufsteller darüber (Pivot (1, 0) = (x+22, y))
  let p = protokoll(g, BAHN, {});
  const { x, y } = p.r;
  assert.deepStrictEqual(p.log, [zeile(BAHN, x, y, 44, 24)]);
  p = protokoll(g, BAHN, { neun: 3 });
  assert.deepStrictEqual(p.log, [zeile(BAHN, x, y, 44, 24), zeile(BAHN + '.aufsteller.3', x + 21.5, y, 22.5, 13.5)]);
  // Wurf läuft (Kugel auf halbem Weg, Kegel stehen noch): Grundbild, 9 Kegel, Kugel, Aufsteller (≤ 12 Bilder)
  p = protokoll(g, BAHN, { _wurfT: now - 0.45, _trifft: 7, kegel: 504, neun: 1 });
  assert.strictEqual(p.fill, 0);
  assert.strictEqual(p.log.length, 12);
  assert.strictEqual(p.log[0], zeile(BAHN + '.leer', x, y, 44, 24));
  // Kegel 0 (vorne): Fußpunkt (x+26, y+17), Bild 6×16 mit Pivot (1, 15) → links oben (x+25,5; y+9,5)
  assert.ok(p.log.includes(zeile(BAHN + '.kegel.steht', x + 25.5, y + 9.5, 3, 8)), p.log.join('\n'));
  // König (Mitte, Krönchen): Fußpunkt (x+32, y+17), Pivot (2, 17)
  assert.ok(p.log.includes(zeile(BAHN + '.koenig.steht', x + 31, y + 8.5, 4, 9)), p.log.join('\n'));
  // Kugel: x + 1 + 21·0,5 = x+11,5, y+13 (Pivot 1, 1); Drehstufe nach dem Weg
  assert.ok(p.log.some((z) => z.startsWith('I ' + BAHN + '.kugel.') && z.endsWith(' ' + (x + 11) + ' ' + (y + 12.5) + ' 5 5 1 ')), p.log.join('\n'));
  assert.strictEqual(p.log[11], zeile(BAHN + '.aufsteller.1', x + 21.5, y, 22.5, 13.5));
  // alle liegen: liegende Kegel, König mit eigenem Bild
  p = protokoll(g, BAHN, { kegel: 0 });
  assert.strictEqual(p.log.filter((z) => z.includes('.kegel.liegt')).length, 8);
  assert.strictEqual(p.log.filter((z) => z.includes('.koenig.liegt')).length, 1);
  // Rücklauf: kleine Kugel vorne an der Bahn
  p = protokoll(g, BAHN, { _wurfT: now - 1.5, _trifft: 3, kegel: 508 });
  assert.ok(p.log.some((z) => z.startsWith('I ' + BAHN + '.ruecklauf.')), p.log.join('\n'));
  // in der Grube: keine Kugel
  p = protokoll(g, BAHN, { _wurfT: now - 1.0, _trifft: 3, kegel: 508 });
  assert.ok(!p.log.some((z) => / kegeln:kegelbahn\.(kugel|ruecklauf)\./.test(z)), p.log.join('\n'));
  // Aufstellen: Haube auf halbem Weg nach unten (dy 2), Schnur gezogen
  p = protokoll(g, BAHN, { _setzT: now - 0.2, _alt: 0, kegel: 511 });
  assert.ok(p.log.includes(zeile(BAHN + '.aufsteller.0.zug', x + 21.5, y + 2, 22.5, 13.5)), p.log.join('\n'));
  // Kegelspiel: ruhig ein Bild; sonst bunte Kegel je Nummer und die rote Kugel
  const ps = protokoll(g, SPIEL, {});
  assert.deepStrictEqual(ps.log, [zeile(SPIEL, ps.r.x, ps.r.y, 30, 13)]);
  p = protokoll(g, SPIEL, { kegel: 0b000010001 });
  assert.strictEqual(p.log.length, 11);
  assert.strictEqual(p.log[0], zeile(SPIEL + '.leer', ps.r.x, ps.r.y, 30, 13));
  for (const n of [SPIEL + '.kegel.0.steht', SPIEL + '.kegel.4.steht', SPIEL + '.kegel.8.liegt', SPIEL + '.kugel.0']) {
    assert.ok(p.log.some((z) => z.startsWith('I ' + n + ' ')), n);
  }
});

test('HD: Wackeln versetzt auch die Teile; fehlt ein Bild, zeichnet draw', () => {
  const g = spiel();
  const PS = g.PS;
  g.S.time = Math.PI / 60;                          // sin(30·t) = 1: Wackeln um 1,5
  const a = protokoll(g, BAHN, { kegel: 0 });
  const b = protokoll(g, BAHN, { kegel: 0, wiggle: 1 });
  const dx = (z) => Number(z.split(' ')[2]);
  assert.strictEqual(a.log.length, 12);
  for (let i = 0; i < a.log.length; i++) assert.strictEqual(dx(b.log[i]) - dx(a.log[i]), 1.5, b.log[i]);
  // Bild fehlt (z. B. ein Blatt ohne diesen Frame): der Kern nimmt draw
  const tp = PS.R.types[SPIEL], alt = tp.sprite;
  tp.sprite = () => ID + ':gibt-es-nicht';
  try {
    const r = g.draw(SPIEL);
    assert.strictEqual(r.drawImage, 0);
    assert.ok(r.fillRect > 10, 'draw als Rückfall');
  } finally { tp.sprite = alt; }
});

test('HD: Konfetti und Symbol als Bild; ohne Bilder bzw. mit eigener Farbe wie bisher', () => {
  for (const art of [true, false]) {
    const g = H.game({ packs: [ID], seed: 1, art });
    const PS = g.PS, f = PS.R.particles[T('konfetti')];
    const cc = PS.Debug.countingContext({ log: true, sprites: true });
    PS.Art.begin(cc, H.VIEW);
    // seed 0,5 → Farbe 3; t 0 → senkrecht (Lage 1), t 0,13 → waagerecht (Lage 0); Halbpixel-Ort
    const p = { kind: T('konfetti'), x: 50.3, y: 60.2, t: 0, seed: 0.5, life: 1 };
    f(PS.Art, p, 50, 60);
    f(PS.Art, Object.assign({}, p, { t: 0.13 }), 50, 60);
    f(PS.Art, Object.assign({}, p, { color: '#ff0000' }), 50, 60);   // eigene Farbe: Rechteck wie bisher
    PS.Art.icon(T('kegel'), 10, 20);
    if (art) {
      assert.deepStrictEqual(Array.from(cc.log).filter((z) => z[0] === 'I'), [
        zeile('p.' + T('konfetti') + '.3.1', 50.5, 60, 1, 2), zeile('p.' + T('konfetti') + '.3.0', 50.5, 60, 2, 1),
        zeile('icon.' + T('kegel'), 10, 20, 7, 7)]);
      assert.strictEqual(cc.counts.fillRect, 1);
    } else {
      assert.strictEqual(cc.counts.drawImage || 0, 0);
      assert.ok(cc.counts.fillRect >= 3 + 10, 'Rechtecke und Pixelkarte');
    }
  }
});
