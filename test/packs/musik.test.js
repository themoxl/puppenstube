// Tests für das Pack „Musik & Tanz“ (src/packs/12-musik.js).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'musik';
const T = (k) => ID + ':' + k;
const MIT_USE = ['xylophon', 'klavier', 'trommel', 'gitarre', 'mikrofon', 'tanzteppich', 'rassel'].map(T);
const ALLE_TYPEN = MIT_USE.concat([T('discokugel')]);

const spiel = (seed) => H.game({ packs: [ID], seed: seed || 1 });
const def = (g) => g.PS.Packs.def(ID);

const stelle = (g, type, level, x) => g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });
function rechteck(g, o) { const r = g.PS.Loc.of(o).objRect(o); r.cx = r.x + r.w / 2; return r; }
function tippe(g, o, tx) { const r = rechteck(g, o); if (tx != null) r.tx = r.x + tx; def(g).types[o.type].tap(g.S, o, r); }
function klaenge(g) { const list = []; g.PS.hooks.sfx = (name) => list.push(name); return list; }
const radio = (g) => g.S.objects.find((o) => o.type === 'radio');
// Werte aus dem vm-Kontext haben eigene Prototypen: für deepStrictEqual als reines JSON vergleichen
const plain = (v) => JSON.parse(JSON.stringify(v));

test('Pack aktiviert ohne Fehler: Dinge, Posen, Klänge, Aktionen, Symbole, Lichter', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(plain(PS.Packs.errors().map((e) => e.id + ': ' + e.msg)), []);
  for (const t of ALLE_TYPEN) assert.ok(PS.R.types[t], t);
  for (const p of ['klimpern', 'klavierspielen', 'trommeln', 'gitarrespielen', 'singen', 'tanzen', 'klatschen', 'rasseln']) assert.ok(PS.R.poses[T(p)], p);
  for (const k of Object.keys(def(g).sounds)) assert.ok(PS.audio.has(k), k);
  for (const a of ['mittanzen', 'zuhoeren', 'tanzen', 'staendchen']) assert.ok(PS.R.actions[T(a)], a);
  for (const a of Object.keys(PS.R.actions)) {
    const ring = PS.R.actions[a].ring;
    if (ring && PS.Packs.owner('actions', a) === ID) assert.ok(PS.R.icons[ring.icon], ring.icon);
  }
  assert.ok(PS.R.render.some((h) => h.id === T('lichter')));
  assert.ok(PS.R.items[T('rassel')]);
});

test('Jedes Ding mit use: Figur geht hin, spielt und hat danach mehr Spaß', () => {
  for (const type of MIT_USE) {
    const g = spiel(3);
    const o = stelle(g, type, 0, 300);
    const mama = g.PS.Sim.findChar(g.S, 'mama');
    mama.needs.fun = 20;
    assert.ok(g.PS.Sim.Cmd.use(g.S, mama, o), type + ': Cmd.use');
    let benutzt = false;
    for (let i = 0; i < 40 && !benutzt; i++) { g.run(1); benutzt = !!(mama.use && mama.use.objId === o.id); }
    assert.ok(benutzt, type + ': Mama benutzt es');
    g.run(12);
    assert.ok(mama.needs.fun > 45, type + ': Spaß ' + mama.needs.fun.toFixed(1));
    g.check();
  }
});

test('Antippen ohne Figur: jedes Ding antwortet sofort mit Bild und Ton', () => {
  const g = spiel();
  const toene = klaenge(g);
  for (const type of ALLE_TYPEN) {
    const o = stelle(g, type, 0, 300);
    const vorher = { n: toene.length, p: g.S.particles.length, on: o.state.on };
    g.S.time += 1;
    tippe(g, o);
    assert.ok(toene.length > vorher.n, type + ': kein Ton');
    const bild = o.state._hitT === g.S.time || o.state.wiggle > 0 || o.state.on !== vorher.on || g.S.particles.length > vorher.p;
    assert.ok(bild, type + ': keine sichtbare Reaktion');
  }
  const kugel = g.S.objects.filter((o) => o.type === T('discokugel')).pop();   // die eben angetippte (nicht eine schon gestellte)
  assert.strictEqual(kugel.state.on, true);
  tippe(g, kugel);
  assert.strictEqual(kugel.state.on, false, 'zweites Tippen schaltet die Lichter aus');
});

test('Tipp-Stelle wählt den Ton, ohne sie wird hoch und runter durchgewechselt', () => {
  const g = spiel();
  const xylo = stelle(g, T('xylophon'), 0, 300);
  tippe(g, xylo, 17);
  assert.strictEqual(xylo.state._ton, 7);
  tippe(g, xylo, 0);
  assert.strictEqual(xylo.state._ton, 0);
  const reihe = [];
  for (let i = 0; i < 10; i++) { tippe(g, xylo); reihe.push(xylo.state._ton); }
  assert.deepStrictEqual(reihe, [0, 1, 2, 3, 4, 5, 6, 7, 6, 5]);
  // höchstens 8 Töne je halbe Sekunde
  const toene = klaenge(g);
  g.S.time += 5;
  for (let i = 0; i < 12; i++) tippe(g, xylo);
  assert.strictEqual(toene.length, 8);
});

test('Antippen über den Kern (Funktions-Tipps)', () => {
  const g = spiel();
  const xylo = stelle(g, T('xylophon'), 0, 300);
  g.PS.Sim.Cmd.tapObj(g.S, xylo);
  assert.strictEqual(xylo.state._hitT, g.S.time);
});

test('Mit Figur: Motiv Ton für Ton, danach ein Lied mehr; ab 2 und 4 Sternen länger', () => {
  const g = spiel();
  const PS = g.PS, u = def(g).types[T('klavier')].use;
  const o = stelle(g, T('klavier'), 0, 300), kind = PS.Sim.findChar(g.S, 'kind');
  const toene = klaenge(g);
  u.start(g.S, kind, o);
  assert.ok(PS.Packs.api(ID).spielt(g.S, kind));
  assert.strictEqual(PS.Packs.api(ID).motivLaenge(g.S, kind), 4);
  for (let i = 0; i < 5; i++) { g.S.time += 0.6; u.fx.run(g.S, kind, o); }
  assert.strictEqual(toene.filter((k) => k === T('music_piano')).length, 4);
  assert.strictEqual(g.S.ext[ID].lieder, 1);
  u.end(g.S, kind, o, false);
  assert.ok(!PS.Packs.api(ID).spielt(g.S, kind));
  PS.Skills.level = () => 2;
  assert.strictEqual(PS.Packs.api(ID).motivLaenge(g.S, kind), 6);
  PS.Skills.level = () => 5;
  assert.strictEqual(PS.Packs.api(ID).motivLaenge(g.S, kind), 8);
});

test('Familienband: ab zwei Spielenden begleitet das Radio, danach geht es wieder aus', () => {
  const g = spiel();
  const PS = g.PS, d = def(g);
  const xylo = stelle(g, T('xylophon'), 0, 300), trommel = stelle(g, T('trommel'), 0, 330);
  const [mama, kind] = ['mama', 'kind'].map((id) => PS.Sim.findChar(g.S, id));
  const konzerte = [];
  PS.on(T('konzert'), (e) => konzerte.push(plain(e.spieler).sort()));
  assert.strictEqual(radio(g).state.on, false);
  d.types[xylo.type].use.start(g.S, kind, xylo);
  d.tickSlow(g.S);
  assert.strictEqual(radio(g).state.on, false, 'eine Figur allein ist noch keine Band');
  d.types[trommel.type].use.start(g.S, mama, trommel);
  d.tickSlow(g.S);
  assert.strictEqual(radio(g).state.on, true);
  assert.deepStrictEqual(konzerte, [['kind', 'mama']]);
  // Publikum: Papa möchte zuhören
  const papa = PS.Sim.findChar(g.S, 'papa');
  const plan = PS.R.actions[T('zuhoeren')].plan(g.S, papa, { dl: 1, objects: g.S.objects, chars: g.S.chars });
  assert.ok(plan && plan.score > 0);
  assert.strictEqual(d.types[xylo.type].use.appeal(g.S, papa, xylo), d.tune.appealBand);
  d.types[trommel.type].use.end(g.S, mama, trommel, false);
  d.tickSlow(g.S);
  assert.strictEqual(radio(g).state.on, false);
  // Elternschalter aus: kein Radio
  PS.Settings.set(ID, 'begleitung', false);
  d.types[trommel.type].use.start(g.S, mama, trommel);
  d.tickSlow(g.S);
  assert.strictEqual(radio(g).state.on, false);
});

test('Stopptanz: Radio aus lässt Tanzende erstarren, Radio an lässt sie weitertanzen', () => {
  const g = spiel();
  const PS = g.PS, d = def(g);
  const teppich = stelle(g, T('tanzteppich'), 0, 300);
  const kind = PS.Sim.findChar(g.S, 'kind'), papa = PS.Sim.findChar(g.S, 'papa');
  const pose = PS.R.poses[T('tanzen')];
  d.types[teppich.type].use.start(g.S, kind, teppich);
  assert.ok(PS.Packs.api(ID).tanzt(g.S, kind));
  const r = radio(g);
  r.state.on = false;                                     // das Kind hat das Radio gerade ausgetippt
  PS.emit('objectTapped', { S: g.S, o: r });
  assert.deepStrictEqual(plain(pose.arms(kind.anim + 0.1, kind)), [1, 0], 'Standbild');
  assert.strictEqual(pose.face(kind, g.S), 'wow');
  assert.strictEqual(pose.bob(kind.anim, kind), 0);
  assert.ok(!PS.Packs.api(ID).tanzt(g.S, papa));
  r.state.on = true;
  PS.emit('objectTapped', { S: g.S, o: r });
  assert.strictEqual(pose.face(kind, g.S), 'happy');
  // Elternschalter aus: niemand erstarrt
  PS.Settings.set(ID, 'stopptanz', false);
  r.state.on = false;
  PS.emit('objectTapped', { S: g.S, o: r });
  assert.strictEqual(pose.face(kind, g.S), 'happy');
});

test('Autonomie: läuft Musik, tanzen Figuren auf dem Teppich mit', () => {
  const g = spiel();
  const PS = g.PS;
  const teppich = stelle(g, T('tanzteppich'), 0, 300), kugel = stelle(g, T('discokugel'), 0, 214);
  const mama = PS.Sim.findChar(g.S, 'mama');
  for (const k in mama.needs) mama.needs[k] = 90;
  const a = PS.R.actions[T('mittanzen')];
  const ctx = { dl: 1, objects: g.S.objects, chars: g.S.chars };
  assert.strictEqual(a.plan(g.S, mama, ctx), null, 'ohne Musik kein Tanz');
  kugel.state.on = true;
  const plan = a.plan(g.S, mama, ctx);
  assert.ok(plan && plan.score > 0 && plan.target === teppich.id);
  assert.strictEqual(a.plan(g.S, mama, Object.assign({}, ctx, { dl: 0 })), null, 'nachts wird geschlafen');
  assert.ok(g.rank(mama).some((p) => p.id === T('mittanzen')));
});

test('Rad: zu zweit tanzen nur zu Musik, bringt Herzen (runAction, walkTo, busy)', () => {
  const g = spiel();
  const PS = g.PS;
  const [mama, papa] = ['mama', 'papa'].map((id) => PS.Sim.findChar(g.S, id));
  for (const c of [mama, papa]) for (const k in c.needs) c.needs[k] = 90;
  const when = PS.R.actions[T('tanzen')].ring.when;
  assert.strictEqual(when(g.S, mama, papa), false, 'ohne Musik gilt miteinander:tanzen');
  radio(g).state.on = true;
  assert.strictEqual(when(g.S, mama, papa), true);
  const vorher = PS.Life.rel(g.S, mama, papa);
  assert.ok(PS.Sim.Autonomy.runAction(g.S, mama, T('tanzen'), 'papa', { fromUser: true }));
  let zuZweit = false;
  for (let i = 0; i < 12 && !zuZweit; i++) { g.run(1); zuZweit = PS.Packs.api(ID).tanzt(g.S, mama) && PS.Packs.api(ID).tanzt(g.S, papa); }
  assert.ok(zuZweit, 'Papa tanzt mit');
  radio(g).state.on = false;
  g.run(25);
  assert.ok(PS.Life.rel(g.S, mama, papa) > vorher);
  assert.ok(!PS.Packs.api(ID).tanzt(g.S, mama) && !PS.Packs.api(ID).tanzt(g.S, papa));
  g.check();
});

// Zähl-Kontext für Hooks, Posen-Zusätze, Partikel (Rechtecke, Bilder mit Frame-Namen, NaN, Zufall)
const VIEW = { loc: 'zuhause', camX: 0, viewW: 504, H: 216, extra: 0 };
function zaehle(PS, fn) {
  const cc = PS.Debug.countingContext({ sprites: true }), r0 = PS.U.rngCalls();
  PS.Art.begin(cc, VIEW);
  fn();
  return { rects: cc.counts.fillRect, images: cc.counts.drawImage || 0, sprites: Array.from(cc.sprites), nan: cc.counts.nan, rng: PS.U.rngCalls() - r0 };
}
const HAND = { x: 100, y: 150, bx: 96, bodyTop: 136, handL: { x: 93, y: 140 }, handR: { x: 106, y: 140 } };

test('Zeichnen: Dinge, Lichter, Noten und Posen ohne Zufall und NaN im Budget', () => {
  const g = spiel();
  const PS = g.PS, d = def(g);
  for (const type of ALLE_TYPEN) {
    for (const night of [false, true]) {
      const r = g.draw(type, { night, state: { on: true, _hitT: g.S.time, _ton: 5, _spieler: 1, _feld: 2, ton: 3 } });
      assert.strictEqual(r.nan, 0, type);
      assert.strictEqual(r.rngCalls, 0, type);
      // HD: ein Bild statt Rechtecken (Vertrag 11: höchstens 12 Zeichenaufrufe mit sprite)
      assert.strictEqual(r.drawImage, 1, type + ': ' + r.drawImage + ' Bilder');
      assert.ok(r.fillRect + r.drawImage <= 12, type + ': ' + r.fillRect + ' Rechtecke');
    }
  }
  stelle(g, T('discokugel'), 0, 214).state.on = true;
  const tp = stelle(g, T('tanzteppich'), 0, 300);
  tp.state._spieler = 1;
  const lichter = zaehle(PS, () => d.render[0].draw(PS.Art, g.S, VIEW));
  assert.ok(lichter.rects >= 12 && lichter.rects <= 300 && !lichter.nan && !lichter.rng, JSON.stringify(lichter));
  const note = zaehle(PS, () => d.particles[T('ton')](PS.Art, { color: '#e5534b' }, 50, 50));
  assert.ok(note.rects + note.images <= 3 && note.images === 1 && !note.nan, JSON.stringify(note));
  const kind = PS.Sim.findChar(g.S, 'kind');
  for (const name of Object.keys(d.poses)) {
    const p = d.poses[name];
    const r = zaehle(PS, () => { if (p.overlay) p.overlay(g.S, kind, HAND); });
    assert.ok(r.rects + r.images <= 12 && !r.nan && !r.rng, name);
    if (p.arms) for (const t of [0, 0.3, 1.7]) assert.strictEqual(p.arms(t, kind).length, 2, name);
  }
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §9): Bilder aus src/packs/12-musik/art/musik.json, Prüfstand mit Schein-Bildern
const BLATT = require('../../src/packs/12-musik/art/musik.json');
const reihe = (pre, k) => Array.from({ length: k }, (_, i) => pre + i);

// [Typ, Zustand (_hitT = jetzt), erwarteter Frame]; S.time = 10.1
function bildFaelle(jetzt) {
  const hit = (extra) => Object.assign({ _hitT: jetzt }, extra);
  const f = [];
  for (const t of ['xylophon', 'klavier']) {
    f.push([T(t), {}, T(t)], [T(t), { on: true, ton: 3 }, T(t)], [T(t), hit({ _ton: 9 }), T(t + '.ton.7')]);
    for (let i = 0; i < 8; i++) f.push([T(t), hit({ _ton: i }), T(t + '.ton.' + i)]);
  }
  f.push([T('trommel'), {}, T('trommel')], [T('trommel'), hit(), T('trommel.ton')]);
  f.push([T('gitarre'), {}, T('gitarre')], [T('gitarre'), hit(), T('gitarre.ton.0')],
    [T('gitarre'), { _spieler: 1 }, T('gitarre.leer')], [T('gitarre'), hit({ _spieler: 2 }), T('gitarre.leer')]);
  f.push([T('mikrofon'), {}, T('mikrofon')], [T('mikrofon'), { _spieler: 1 }, T('mikrofon.an')],
    [T('mikrofon'), hit(), T('mikrofon.ton')], [T('mikrofon'), hit({ _spieler: 1 }), T('mikrofon.ton')]);
  f.push([T('discokugel'), {}, T('discokugel')], [T('discokugel'), { on: true }, T('discokugel.an.14')]);
  f.push([T('tanzteppich'), {}, T('tanzteppich')], [T('tanzteppich'), { _spieler: 1 }, T('tanzteppich.feld.3')]);
  for (let i = 0; i < 4; i++) f.push([T('tanzteppich'), hit({ _feld: i }), T('tanzteppich.feld.' + i)]);
  f.push([T('rassel'), {}, T('rassel')], [T('rassel'), { wiggle: 1 }, T('rassel')]);
  return f;
}

test('HD: jedes Ding zeichnet in jedem Zustand genau ein Bild, Tag und Nacht, ohne fehlende Frames', () => {
  const g = spiel();
  const PS = g.PS;
  g.S.time = 10.1;
  for (const type of ALLE_TYPEN) assert.ok(PS.R.types[type].sprite, type + ': sprite fehlt');
  for (const [type, state, frame] of bildFaelle(g.S.time)) {
    for (const night of [false, true]) {
      const r = g.draw(type, { state, night });
      const was = type + ' ' + JSON.stringify(state) + (night ? ' nachts' : '');
      assert.deepStrictEqual(plain(r.sprites), [frame], was);
      assert.deepStrictEqual(plain(r.missing), [], was);
      assert.strictEqual(r.fillRect, 0, was + ': Rechtecke');
      assert.strictEqual(r.drawImage, 1, was);
      assert.ok(!r.nan && !r.rngCalls, was);
    }
  }
});

test('HD: Animationen folgen den Bilddauern (Gitarre 250 ms, Discokugel 700 ms je Bild)', () => {
  const g = spiel();
  const PS = g.PS;
  const bildBei = (type, t, state) => { g.S.time = t; return g.draw(type, { state: Object.assign({ _hitT: t }, state) }).sprites[0]; };
  assert.strictEqual(bildBei(T('gitarre'), 20.1), T('gitarre.ton.0'));
  assert.strictEqual(bildBei(T('gitarre'), 20.3), T('gitarre.ton.1'));
  const kugel = new Set();
  for (let t = 0.35; t < 10.5; t += 0.7) kugel.add(bildBei(T('discokugel'), t, { on: true }));
  assert.deepStrictEqual([...kugel], plain(PS.Sprites.tag(T('discokugel.an'))));
  assert.strictEqual(kugel.size, 15);
});

test('HD: Posen-Zusätze, Rassel in der Hand, Notenpartikel und Symbole als Bild', () => {
  const g = spiel();
  const PS = g.PS, d = def(g);
  const kind = PS.Sim.findChar(g.S, 'kind');
  const zusatz = {
    klimpern: ['pose.musik:klimpern.over', 'pose.musik:klimpern.over'],
    trommeln: ['pose.musik:trommeln.over', 'pose.musik:trommeln.over'],
    gitarrespielen: ['pose.musik:gitarrespielen.over'],
    rasseln: ['pose.musik:rasseln.over.l', 'pose.musik:rasseln.over.r'],
  };
  for (const [p, want] of Object.entries(zusatz)) {
    const r = zaehle(PS, () => d.poses[T(p)].overlay(g.S, kind, HAND));
    assert.deepStrictEqual(r.sprites, want, p);
    assert.strictEqual(r.rects, 0, p);
  }
  // Rassel in der Hand (heute über items.draw, mit hd/figuren über items.sprite)
  assert.strictEqual(d.items[T('rassel')].sprite, 'item.musik:rassel');
  const it = zaehle(PS, () => d.items[T('rassel')].draw(HAND.handR.x, HAND.handR.y, 1));
  assert.deepStrictEqual(it.sprites, ['item.musik:rassel']);
  kind.item = T('rassel');
  const mitDing = zaehle(PS, () => PS.Art.drawChar(g.S, kind));
  assert.ok(mitDing.sprites.includes('item.musik:rassel'), JSON.stringify(mitDing.sprites));
  // Notenpartikel: Farbe → Bild (BAR 0–7, warmes Licht 8), unbekannte Farbe zeichnet weiter Rechtecke
  const C = PS.C;
  const farben = [C.red, C.orange, C.yellow, C.green, C.teal, C.blue, C.purple, C.pink, C.lightWarm];
  farben.forEach((col, i) => {
    const r = zaehle(PS, () => d.particles[T('ton')](PS.Art, { color: col, x: 50.3, y: 49.8 }, 50, 50));
    assert.deepStrictEqual(r.sprites, ['p.musik:ton.' + i], col);
    assert.strictEqual(r.rects, 0, col);
  });
  assert.deepStrictEqual(zaehle(PS, () => d.particles[T('ton')](PS.Art, {}, 50, 50)).sprites, ['p.musik:ton.6'], 'Vorgabe lila');
  const fremd = zaehle(PS, () => d.particles[T('ton')](PS.Art, { color: '#123456' }, 50, 50));
  assert.deepStrictEqual([fremd.images, fremd.rects], [0, 3]);
  // echte Partikel über den Kern (puff → drawParticles)
  const xylo = stelle(g, T('xylophon'), 0, 300);
  tippe(g, xylo, 0);
  const teile = zaehle(PS, () => PS.Art.drawParticles(g.S, VIEW));
  assert.ok(teile.sprites.includes('p.musik:ton.0'), JSON.stringify(teile.sprites));
  // Symbole (Rad): icon.musik:note / icon.musik:tanz statt 7×7-Karte
  for (const ic of ['note', 'tanz']) {
    const r = zaehle(PS, () => PS.Art.icon(T(ic), 10, 10));
    assert.deepStrictEqual([r.sprites, r.rects], [['icon.musik:' + ic], 0], ic);
  }
});

test('HD: jeder Frame im Blatt wird erreicht, und jeder erreichte Frame steht im Blatt', () => {
  const g = spiel();
  const PS = g.PS, d = def(g);
  const erreicht = new Set();
  const mit = (n) => { const tag = PS.Sprites.tag(n); for (const x of tag || [n]) erreicht.add(x); };
  for (const type of ALLE_TYPEN) {
    const tp = d.types[type];
    if (typeof tp.sprite === 'string') mit(tp.sprite); else mit(type);
    for (const st of tp.spriteStates || []) mit(type + '.' + st);
  }
  for (const p of ['klimpern', 'trommeln', 'gitarrespielen']) mit('pose.musik:' + p + '.over');
  mit('pose.musik:rasseln.over.l'); mit('pose.musik:rasseln.over.r');
  mit(d.items[T('rassel')].sprite);
  for (const n of reihe('p.musik:ton.', 9)) mit(n);
  for (const ic of Object.keys(d.icons)) mit('icon.' + ic);
  assert.deepStrictEqual([...erreicht].sort(), Object.keys(BLATT.frames).sort());
  for (const n of erreicht) assert.ok(PS.Sprites.has(n), n);
});

test('HD-Rückfall: ohne Bilddaten zeichnen draw und Rechtecke wie bisher (Mischbetrieb)', () => {
  const g = H.game({ packs: [ID], seed: 1, art: false });
  const PS = g.PS, d = def(g);
  for (const [type, state] of bildFaelle(g.S.time)) {
    const r = g.draw(type, { state });
    assert.strictEqual(r.drawImage, 0, type);
    assert.ok(r.fillRect > 0 && r.fillRect <= 60 && !r.nan && !r.rngCalls, type + ': ' + r.fillRect);
  }
  const kind = PS.Sim.findChar(g.S, 'kind');
  for (const p of ['klimpern', 'trommeln', 'gitarrespielen', 'rasseln']) {
    const r = zaehle(PS, () => d.poses[T(p)].overlay(g.S, kind, HAND));
    assert.ok(r.images === 0 && r.rects > 0 && r.rects <= 12, p);
  }
  const note = zaehle(PS, () => d.particles[T('ton')](PS.Art, { color: PS.C.red }, 50, 50));
  assert.deepStrictEqual([note.images, note.rects], [0, 3]);
  const it = zaehle(PS, () => d.items[T('rassel')].draw(106, 140, 1));
  assert.deepStrictEqual([it.images, it.rects], [0, 3]);
});

test('Spielstand: sanitize säubert Unsinn, Daten überstehen Speichern und Laden', () => {
  const g = spiel();
  const san = def(g).save.sanitize;
  const leer = { lieder: 0, konzerte: 0, radio: null };
  assert.deepStrictEqual(plain(san(undefined)), leer);
  assert.deepStrictEqual(plain(san(null)), leer);
  assert.deepStrictEqual(plain(san('quatsch')), leer);
  assert.deepStrictEqual(plain(san({ lieder: 'viele', konzerte: -4, radio: 7 })), leer);
  assert.deepStrictEqual(plain(san({ lieder: 12.7, konzerte: 3, radio: 'radio' })), { lieder: 12, konzerte: 3, radio: 'radio' });
  g.roundtrip();
  g.S.ext[ID].lieder = 9;
  const xylo = stelle(g, T('xylophon'), 0, 300);
  xylo.state.ton = 5;
  g.roundtrip();
  const wieder = g.reload();
  assert.strictEqual(wieder.S.ext[ID].lieder, 9);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, xylo.id).state.ton, 5);
});

test('Ohne Geld-Pack (und mit „Geld aus“) ist alles gratis, Preise bleiben lesbar', () => {
  const g = spiel();
  const W = g.PS.Wallet;
  assert.strictEqual(W.enabled(g.S), false);
  assert.strictEqual(W.canPay(g.S, 12), true);
  assert.strictEqual(W.pay(g.S, 12, { why: T('klavier') }), true);
  assert.strictEqual(W.price(T('klavier')), 12);
  assert.strictEqual(W.value(g.S, T('rassel'), null), 1);
});
