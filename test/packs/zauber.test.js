// Tests für das Pack „Feengarten“ (src/packs/24-zauber.js). tickSlow, use.end und tap rufen einige Tests direkt
// über die Definition auf, damit Uhrzeit und Reihenfolge feststehen.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'zauber';
const T = (k) => ID + ':' + k;
const MIT_USE = ['pilzkreis', 'wunschbrunnen', 'kessel', 'zauberstab', 'regenbogenpony'].map(T);
const ALLE_TYPEN = MIT_USE.concat([T('feentuer'), T('mondblume')]);
const VIEW = { camX: 0, viewW: 504, H: 216, extra: 0, loc: 'zuhause' };

const spiel = (seed) => H.game({ packs: [ID], seed: seed || 1 });
const def = (g) => g.PS.Packs.def(ID);
const api = (g) => g.PS.Packs.api(ID);
const plain = (v) => JSON.parse(JSON.stringify(v));
const stelle = (g, type, level, x) => g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });
function rechteck(g, o) { const r = g.PS.Loc.of(o).objRect(o); r.cx = r.x + r.w / 2; return r; }
function tippe(g, o) { def(g).types[o.type].tap(g.S, o, rechteck(g, o)); }
function klaenge(g) { const list = []; g.PS.hooks.sfx = (name) => list.push(name); return list; }
function katze(g) { return g.PS.Pets.list(g.S)[0]; }
function fell(p) { return p.look && typeof p.look === 'object' ? p.look.color : p.color; }
function zeichneHooks(g) {
  const PS = g.PS, cc = PS.Debug.countingContext(), out = {};
  for (const h of PS.R.render) {
    if (PS.Packs.owner('render', h.id) !== ID) continue;
    cc.reset();
    const r0 = PS.U.rngCalls();
    PS.Art.begin(cc, VIEW);
    h.draw(PS.Art, g.S, VIEW);
    const bilder = cc.counts.drawImage || 0;
    out[h.id] = { fillRect: cc.counts.fillRect, drawImage: bilder, calls: cc.counts.fillRect + bilder, nan: cc.counts.nan, rng: PS.U.rngCalls() - r0 };
  }
  return out;
}

test('Pack aktiviert ohne Fehler: Dinge, Posen, Klänge, Aktionen, Hand-Dinge, Hooks, Symbole', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(plain(PS.Packs.errors()), []);
  for (const t of ALLE_TYPEN) assert.ok(PS.R.types[t], t);
  for (const p of ['kreistanz', 'wuenschen', 'ruehren', 'zaubern', 'schweben', 'staunen', 'reiten', 'trinken']) assert.ok(PS.R.poses[T(p)], p);
  for (const k of Object.keys(def(g).sounds)) assert.ok(PS.audio.has(k), k);
  for (const a of ['feeschauen', 'verzaubern', 'tierzauber', 'schweben']) assert.ok(PS.R.actions[T(a)], a);
  for (const a of Object.keys(PS.R.actions)) {
    const ring = PS.R.actions[a].ring;
    if (ring && PS.Packs.owner('actions', a) === ID) assert.ok(PS.R.icons[ring.icon], ring.icon);
  }
  assert.ok(PS.R.items[T('zauberstab')] && PS.R.items[T('trank')]);
  assert.strictEqual(PS.R.types[T('zauberstab')].tags.indexOf('ding') >= 0, true);
  assert.deepStrictEqual(plain(PS.R.render.filter((h) => h.id.indexOf(ID + ':') === 0).map((h) => h.id).sort()),
    [T('fee'), T('leuchten'), T('zauberei')]);
  assert.strictEqual(PS.R.types[T('regenbogenpony')].catalog, undefined, 'Pony nur als Nachtbesuch');
});

test('Jedes Ding mit use: Figur geht hin, benutzt es und hat danach mehr Spaß', () => {
  for (const type of MIT_USE) {
    const g = spiel(3);
    if (type === T('regenbogenpony')) g.S.clock = g.PS.Cal.at(g.S, 22, 0);   // nur nachts zu Besuch
    const o = stelle(g, type, 0, 420);
    const kind = g.PS.Sim.findChar(g.S, 'kind');
    kind.needs.fun = 20;
    assert.ok(g.PS.Sim.Cmd.use(g.S, kind, o), type + ': Cmd.use');
    let benutzt = false;
    for (let i = 0; i < 60 && !benutzt; i++) { g.run(1); benutzt = !!(kind.use && kind.use.objId === o.id); }
    assert.ok(benutzt, type + ': Kind benutzt es');
    g.run(10);
    assert.ok(kind.needs.fun > 40, type + ': Spaß ' + kind.needs.fun.toFixed(1));
    g.check();
  }
});

test('Antippen ohne Figur: jedes Ding antwortet sofort mit Bild und Ton; Kessel wechselt die Farbe', () => {
  const g = spiel();
  const toene = klaenge(g);
  for (const type of ALLE_TYPEN) {
    const o = stelle(g, type, 0, 380);
    g.S.time += 2;
    const vorher = { n: toene.length, p: g.S.particles.length, st: JSON.stringify(o.state) };
    tippe(g, o);
    assert.ok(toene.length > vorher.n, type + ': kein Ton');
    assert.ok(JSON.stringify(o.state) !== vorher.st || g.S.particles.length > vorher.p, type + ': keine sichtbare Reaktion');
  }
  const kessel = g.S.objects.find((o) => o.type === T('kessel'));
  const farben = [];
  for (let i = 0; i < 6; i++) { tippe(g, kessel); farben.push(kessel.state.farbe); }
  assert.deepStrictEqual(farben, [2, 3, 4, 0, 1, 2]);
  assert.strictEqual(g.S.objects.find((o) => o.type === T('feentuer') && o.x === 380).state.open, 1.6);
});

test('Zauberstab: Blumen werden riesig, die Katze bunt, nach 10 s ist alles wie vorher', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const blumen = S.objects.find((o) => o.type === 'flowers' && o.x > 300);
  const k = katze(g);
  k.level = 0; k.x = blumen.x + 20; k.mode = 'sit';
  const farbe = fell(k);
  const stab = stelle(g, T('zauberstab'), 0, blumen.x + 10);
  tippe(g, stab);
  assert.ok(api(g).verzaubert(S, blumen.id), 'Blumen riesig');
  assert.ok(api(g).verzaubert(S, k.id), 'Katze bunt');
  g.run(1);
  assert.notStrictEqual(fell(k), farbe, 'Fell in Regenbogenfarben');
  const r = zeichneHooks(g)[T('zauberei')];
  assert.ok(r.calls > 10 && r.fillRect <= 300 && r.nan === 0 && r.rng === 0, JSON.stringify(r));
  g.run(10);
  assert.ok(!api(g).verzaubert(S, blumen.id) && !api(g).verzaubert(S, k.id));
  assert.strictEqual(fell(k), farbe, 'Fell wieder wie vorher');
  // nichts in der Nähe: Regenbogen statt Verwandlung
  for (const c of S.chars) { c.level = 0; c.x = 450; }
  const n = api(g).zaubern(S, 'zuhause', 60, 1, null);
  assert.strictEqual(n, 0);
  assert.ok(S._zauber.liste.some((e) => e.art === 'bogen'));
  g.check();
});

test('Wunschbrunnen: Wünsche wechseln durch, Münzen nur sanft (höchstens 2 am Tag), mit Geld aus keine', () => {
  const g = spiel(5);
  const PS = g.PS, S = g.S;
  const o = stelle(g, T('wunschbrunnen'), 0, 420), kind = PS.Sim.findChar(S, 'kind');
  const end = def(g).types[o.type].use.end;
  const arten = [];
  PS.on(T('wunsch'), (e) => arten.push(e.art));
  for (let i = 0; i < 5; i++) end(S, kind, o, false);
  assert.deepStrictEqual(arten, ['bogen', 'blumen', 'sterne', 'herzen', 'bogen']);
  // ohne Geld-Pack: neutral, nichts passiert
  let muenzen = 0;
  const W = PS.Wallet, alt = { enabled: W.enabled, earn: W.earn };
  W.earn = (s, n) => { muenzen += n; };
  for (let i = 0; i < 30; i++) end(S, kind, o, false);
  assert.strictEqual(muenzen, 0, 'Geld aus: keine Münzen');
  W.enabled = () => true;
  for (let i = 0; i < 60; i++) end(S, kind, o, false);
  assert.ok(muenzen >= 1 && muenzen <= 2, 'Münzen am Tag: ' + muenzen);
  S.day = (S.day || 0) + 1;
  for (let i = 0; i < 60; i++) end(S, kind, o, false);
  assert.ok(muenzen <= 4);
  Object.assign(W, alt);
  assert.strictEqual(S.ext.zauber.wuensche, 155);
});

test('Kessel: Trank mischen und trinken – türkis lässt schweben, rosa funkelt', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const o = stelle(g, T('kessel'), 0, 420), mama = PS.Sim.findChar(S, 'mama');
  const end = def(g).types[o.type].use.end;
  o.state.farbe = 1;
  for (const n in mama.needs) mama.needs[n] = 90;
  mama.mode = 'idle';
  end(S, mama, o, false);
  if (mama.item === T('trank')) {          // core-v2: Hand-Ding, Trinken über useItem → itemUsed
    g.run(4);
  }
  assert.ok(api(g).verzaubert(S, 'mama'), 'Trank wirkt');
  assert.ok(S._zauber.liste.some((e) => e.art === 'schein' && e.ref === mama));
  assert.ok(S._zauber.liste.some((e) => e.art === 'figur' && e.ref === mama), 'türkis: schwebt');
  assert.strictEqual(S.ext.zauber.traenke, 1);
  assert.strictEqual(api(g).trinken(S, PS.Sim.findChar(S, 'papa'), 0), 0);
  g.check();
});

test('Fee: kommt in der Dämmerung (Ereignis), Hooks zeichnen nachts im Budget ohne Zufall', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const tuer = g.PS.Sim.findObj(S, T('tuer_baum'));
  for (const t of [T('mondblume'), T('pilzkreis'), T('kessel'), T('wunschbrunnen'), T('regenbogenpony')]) stelle(g, t, 0, 400);
  const kam = [];
  PS.on(T('fee'), (e) => kam.push(e.o.id));
  S.clock = 0.3;
  def(g).tickSlow(S);
  assert.strictEqual(api(g).feeDa(S), false);
  S.clock = 0.8;
  def(g).tickSlow(S);
  def(g).tickSlow(S);
  assert.deepStrictEqual(kam, [tuer.id], 'genau einmal je Abend');
  S.time += 3;
  const r = zeichneHooks(g);
  for (const id of Object.keys(r)) assert.ok(r[id].fillRect <= 300 && r[id].nan === 0 && r[id].rng === 0, id + ' ' + JSON.stringify(r[id]));
  assert.ok(r[T('fee')].calls >= 8, 'Fee sichtbar');
  assert.ok(r[T('leuchten')].calls >= 10, 'Pilze, Mondblume, Tür leuchten');
  // nach dem Regen (Pack wetter) ein Regenbogen über der Tür
  g.PS.emit('weatherChange', { S, weather: 'klar', prev: 'regen', intensity: 0 });
  assert.ok(S._zauber.liste.some((e) => e.art === 'bogen'), 'Regenbogen nach Regen');
  // Elternschalter „Fee aus“
  PS.Settings.set(ID, 'fee', false);
  assert.strictEqual(api(g).feeDa(S), false);
  assert.strictEqual(zeichneHooks(g)[T('fee')].calls, 0);
  PS.Settings.set(ID, 'fee', true);
});

test('Feentür und Mondblume neben der Stamm-Mitte; Fee bringt einen Zauberstab, Pony kommt nachts und geht morgens', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const baum = S.objects.find((o) => PS.World.hasTag(o, 'baum'));
  const tuer = PS.Sim.findObj(S, T('tuer_baum')), blume = PS.Sim.findObj(S, T('mondblume_baum'));
  assert.ok(tuer && blume, 'Feentür und Mondblume am Baum (newGame)');
  assert.deepStrictEqual([tuer.x - baum.x, blume.x - baum.x], [2, 30], 'Belegungsplan: baum.x + 2 und + 30');
  const mitte = baum.x + PS.R.types[baum.type].w / 2;   // Stamm-Mitte ± 8 gehört baumhaus
  for (const o of [tuer, blume]) assert.ok(o.x + PS.R.types[o.type].w <= mitte - 8 || o.x >= mitte + 8, o.id);
  PS.Packs.def(ID).added(S);
  assert.strictEqual(S.objects.filter((o) => o.type === T('feentuer')).length, 1, 'added stellt nichts doppelt');
  PS.Settings.set(ID, 'pony', 'immer');
  S.clock = PS.Cal.at(S, 22, 0);
  def(g).tickSlow(S);
  assert.ok(S.objects.some((o) => o.type === T('zauberstab')), 'Geschenk der Fee');
  assert.ok(S.objects.some((o) => o.type === T('regenbogenpony')), 'Pony da');
  S.clock = PS.Cal.at(S, 8, 0);
  def(g).tickSlow(S);
  assert.ok(!S.objects.some((o) => o.type === T('regenbogenpony')), 'Pony wieder weg');
  PS.Settings.set(ID, 'pony', 'sommer');
});

test('Autonomie: Kind schaut abends der Fee zu', () => {
  const g = spiel();
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  stelle(g, T('feentuer'), 1, 290);
  g.S.clock = 0.66;
  for (const n in kind.needs) kind.needs[n] = 90;
  const r = g.rank(kind);
  assert.ok(r.some((p) => p.id === T('feeschauen')), JSON.stringify(r.map((p) => p.id)));
});

test('Unsinnsdaten werden gesäubert, Spielstand hin und zurück', () => {
  const g = spiel();
  const san = def(g).save.sanitize;
  const leer = { wuensche: 0, traenke: 0, zauber: 0, muenzTag: -1, muenzen: 0, geschenkTag: -1, ponyTag: -1 };
  assert.deepStrictEqual(plain(san(undefined)), leer);
  assert.deepStrictEqual(plain(san(null)), leer);
  assert.deepStrictEqual(plain(san([1, 2])), leer);
  assert.deepStrictEqual(plain(san({ wuensche: 'viel', traenke: -4, zauber: 3.7, muenzTag: NaN, muenzen: 1e9, ponyTag: 12 })),
    Object.assign({}, leer, { zauber: 3, muenzen: 100, ponyTag: 12 }));
  const o = stelle(g, T('kessel'), 0, 420), brunnen = stelle(g, T('wunschbrunnen'), 0, 440);
  o.state.farbe = 3;
  for (let i = 0; i < 7; i++) api(g).wunsch(g.S, null, brunnen);
  g.roundtrip();
  const wieder = g.reload();
  assert.strictEqual(wieder.S.ext.zauber.wuensche, 7);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, o.id).state.farbe, 3);
});

test('Ohne optionale Packs und mit Geld aus: 20 min mit allen Dingen und Fuzz ohne Fehler', () => {
  const g = spiel(9);
  for (const [i, type] of ALLE_TYPEN.entries()) stelle(g, type, i % 2, i % 2 ? 60 + i * 30 : 380 + i * 12);
  g.run(600).check();
  g.fuzz(600, { checkEvery: 5 });
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §9.2, H2 Teil 2): Bilder aus src/packs/24-zauber/art, im Prüfstand Schein-Bilder.
function zeichneMit(g, fn) {
  const PS = g.PS, cc = PS.Debug.countingContext({ sprites: true });
  const r0 = PS.U.rngCalls();
  PS.Art.begin(cc, VIEW);
  fn();
  return { drawImage: cc.counts.drawImage || 0, fillRect: cc.counts.fillRect, nan: cc.counts.nan, rng: PS.U.rngCalls() - r0,
    sprites: (cc.sprites || []).slice() };
}
const passt = (name, want) => (want.endsWith('.') ? name.startsWith(want) : name === want);

test('HD: jeder Typ zeichnet über sprite, ohne fehlende Frames (Zustände, Nacht, Animation, Pony nach links)', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  assert.ok(PS.Sprites && PS.Sprites.has(T('feentuer.zu')), 'Bilddaten des Packs geladen');
  const glow = (dt) => ({ _glow: S.time - dt });
  // [Typ, Uhr, Zustand, Nacht, erwarteter Frame (endet auf '.': Anfang eines Animationsnamens)]
  const faelle = [
    [T('feentuer'), 0.3, {}, false, T('feentuer.zu')],
    [T('feentuer'), 0.3, {}, true, T('feentuer.zu.nacht')],
    [T('feentuer'), 0.3, { open: 1 }, false, T('feentuer.offen')],
    [T('feentuer'), 0.8, {}, true, T('feentuer.leer')],
    [T('pilzkreis'), 0.3, {}, false, T('pilzkreis')],
    [T('pilzkreis'), 0.3, glow(0.1), false, T('pilzkreis.leuchten.0')],
    [T('pilzkreis'), 0.3, glow(0.75), false, T('pilzkreis.leuchten.4')],
    [T('pilzkreis'), 0.3, glow(1.45), false, T('pilzkreis.leuchten.8')],
    [T('pilzkreis'), 0.3, glow(2), false, T('pilzkreis')],
    [T('wunschbrunnen'), 0.3, {}, false, T('wunschbrunnen')],
    [T('wunschbrunnen'), 0.3, glow(0.1), false, T('wunschbrunnen.leuchten.0')],
    [T('wunschbrunnen'), 0.3, glow(0.3), false, T('wunschbrunnen.leuchten.1')],
    [T('mondblume'), 0.3, {}, false, T('mondblume.zu')],
    [T('mondblume'), 0.3, {}, true, T('mondblume.offen')],
    [T('mondblume'), 0.3, { open: 1 }, false, T('mondblume.offen')],
    [T('zauberstab'), 0.3, {}, false, T('zauberstab')],
    [T('zauberstab'), 0.3, glow(0.1), false, T('zauberstab.leuchten.0')],
    [T('zauberstab'), 0.3, glow(0.2), false, T('zauberstab.leuchten.1')],
    [T('regenbogenpony'), 0.9, {}, true, T('regenbogenpony.steht.')],
    [T('regenbogenpony'), 0.9, { _lauf: true }, true, T('regenbogenpony.lauf.')],
    [T('regenbogenpony'), 0.9, { dir: -1 }, true, T('regenbogenpony.steht.')],
    [T('regenbogenpony'), 0.9, { dir: -1, _lauf: true }, true, T('regenbogenpony.lauf.')],
  ];
  ['rosa', 'tuerkis', 'lila', 'gelb', 'gruen'].forEach((f, i) => {
    faelle.push([T('kessel'), 0.3, { farbe: i }, false, T('kessel.' + f + '.')]);
    faelle.push([T('kessel'), 0.3, Object.assign({ farbe: i }, glow(0.2)), false, T('kessel.' + f + '.')]);
  });
  const gesehen = new Set();
  for (const [type, clock, state, night, want] of faelle) {
    S.clock = clock;
    for (const time of [0, 0.37, 1.1, 2.9]) {
      if (state._glow != null && time) continue;                   // Leuchten hängt an S.time beim Antippen
      const t0 = S.time;
      S.time = t0 + time;
      const r = g.draw(type, { state, night });
      S.time = t0;
      const was = type + ' ' + JSON.stringify(state) + (night ? ' Nacht' : '') + ' t+' + time + ': ' + JSON.stringify(r.sprites);
      assert.deepStrictEqual(r.missing, [], was);
      assert.strictEqual(r.drawImage, 1, was);
      assert.ok(r.sprites.length === 1 && passt(r.sprites[0], want), was + ' statt ' + want);
      assert.ok(r.fillRect + r.drawImage <= 12, was + ': ' + (r.fillRect + r.drawImage) + ' Zeichenaufrufe');
      assert.ok(r.nan === 0 && r.rngCalls === 0, was);
      gesehen.add(type);
    }
  }
  assert.strictEqual(gesehen.size, ALLE_TYPEN.length);
  for (const t of ALLE_TYPEN) assert.ok(PS.R.types[t].sprite, t + ': sprite');
  // ohne Overlay keine Rechtecke mehr (nur Kessel-Dampf und Brunnen-Schleier sind Code)
  S.clock = 0.3;
  for (const t of [T('feentuer'), T('pilzkreis'), T('mondblume'), T('zauberstab'), T('regenbogenpony')]) {
    assert.strictEqual(g.draw(t).fillRect, 0, t);
  }
  // nach links spiegelt der Kern (spriteOpts): keine eigenen .links-Frames mehr
  assert.ok(!PS.Sprites.names().some((n) => n.indexOf(T('regenbogenpony.links')) === 0), 'keine .links-Frames');
});

// Aufzeichnender Kontext (wie test/core/sprites.test.js): ['I', Bildname, sx, sy, sw, sh, dx, dy, dw, dh]
function recorder() {
  const calls = [];
  return {
    calls, canvas: { width: 0, height: 0 }, fillStyle: '#000', globalAlpha: 1, imageSmoothingEnabled: false,
    globalCompositeOperation: 'source-over',
    drawImage(...a) { calls.push(['I', a[0] && a[0].name].concat(a.slice(1))); },
    fillRect(x, y, w, h) { calls.push(['R', x, y, w, h, this.fillStyle, this.globalAlpha]); },
    setTransform() {}, clearRect() {}, save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, fill() {},
    rect() {}, moveTo() {}, lineTo() {}, arc() {}, closePath() {}, stroke() {},
  };
}

test('HD: Pony nach links gespiegelt, Hüpfer nach dem Antippen, Nachtleuchten deckungsgleich; Feenring folgt dem Thema', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const pony = stelle(g, T('regenbogenpony'), 0, 300), ty = PS.R.types[T('regenbogenpony')];
  const r = recorder();
  const bilder = (fn) => { r.calls.length = 0; PS.Art.begin(r, VIEW); fn(); return r.calls.filter((c) => c[0] === 'I'); };
  const objekt = (o, night) => { const im = bilder(() => PS.Art.drawObject(S, o, !!night)); assert.strictEqual(im.length, 1); return im[0]; };
  const rc = PS.Loc.of(pony).objRect(pony);
  S.time = 50;
  // nach rechts: unten links am Rechteck, 24 breit (+ Ohr)
  pony.state.dir = 1;
  const rechts = objekt(pony);
  assert.deepStrictEqual([rechts[6], rechts[8]], [rc.x, 24]);
  assert.ok(Math.abs(rechts[7] + rechts[9] - (rc.y + rc.h)) < 1e-9, 'steht auf dem Boden');
  // nach links: dieselbe Stelle, gespiegelte Quelle (kein eigener Frame)
  pony.state.dir = -1;
  const links = objekt(pony);
  assert.deepStrictEqual(links.slice(6), rechts.slice(6), 'bleibt im eigenen Rechteck');
  assert.notStrictEqual(links[1], rechts[1], 'gespiegelte Seite');
  assert.deepStrictEqual(plain(ty.spriteOpts(pony, S)), { flip: true, dy: 0 });
  // Hüpfer: 0,4 s nach dem Antippen 2 px höher, danach wieder am Boden
  ty.tap(S, pony, rc);
  pony.state.wiggle = 0;
  const hoch = objekt(pony);
  assert.deepStrictEqual(hoch.slice(6), [links[6], links[7] - 2, links[8], links[9]], 'hüpft');
  S.time += 0.5;
  assert.deepStrictEqual(objekt(pony).slice(6), links.slice(6), 'wieder unten');
  S.time -= 0.5;
  // Nachtleuchten: dasselbe Bild an derselben Stelle (gespiegelt, gehüpft, gewackelt)
  S.clock = 0.95;
  const leuchten = PS.R.render.find((h) => h.id === T('leuchten'));
  for (const [dir, wiggle, t] of [[-1, 0, 0.1], [-1, 0.8, 0.2], [1, 0.5, 0.3], [-1, 0, 2]]) {
    pony.state.dir = dir; pony.state.wiggle = wiggle;
    const t0 = S.time;
    S.time = pony.state._hop + t;
    const o = objekt(pony, true);
    const schein = bilder(() => leuchten.draw(PS.Art, S, VIEW)).filter((c) => c[1] === o[1] && c[2] === o[2] && c[3] === o[3]);
    assert.strictEqual(schein.length, 1, 'Pony leuchtet ' + JSON.stringify([dir, wiggle, t]));
    assert.deepStrictEqual(schein[0].slice(6), o.slice(6), 'deckungsgleich ' + JSON.stringify([dir, wiggle, t]));
    S.time = t0;
  }
  // Feenring: spriteTheme färbt Ring und Gras-Tupfen nach dem Thema (Grundfarben: wie gemalt)
  const pilz = stelle(g, T('pilzkreis'), 0, 200);
  assert.strictEqual(PS.R.types[T('pilzkreis')].spriteTheme, true);
  S.clock = 0.3;
  const vorher = objekt(pilz)[1];
  assert.ok(PS.Theme.set(ID, { gras: '#e8a33c' }), 'Herbstgras gesetzt');
  const herbst = objekt(pilz)[1];
  assert.notStrictEqual(herbst, vorher, 'Feenring umgefärbt');
  assert.ok(herbst.indexOf('@' + T('pilzkreis')) > 0, herbst);
  pilz.state._glow = S.time - 0.3;
  assert.ok(objekt(pilz)[1].indexOf('@' + T('pilzkreis.leuchten')) > 0, 'auch beim Leuchten');
  PS.Theme.clear(ID);
  pilz.state._glow = null;
  assert.strictEqual(objekt(pilz)[1], vorher, 'zurück wie gemalt');
});

test('HD: Hooks, Posen-Overlays, Hand-Dinge und Partikel zeichnen ihre Bilder statt Rechtecken', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const alle = new Set(PS.Sprites.names());
  // Gespiegelte Seiten benennt der Zähl-Kontext noch nicht (Kern-Wunsch: imageName über PS.Sprites.identify),
  // dort steht „<seite>~flip@x,y“; geprüft wird dann nur, dass genau ein Bild und kein Rechteck kam
  const gespiegelt = (n) => /~flip@/.test(n);
  const pruefe = (r, want, was) => {
    assert.ok(r.nan === 0 && r.rng === 0, was);
    for (const n of r.sprites) assert.ok(alle.has(n) || gespiegelt(n), was + ': ' + n + ' fehlt');
    if (r.sprites.some(gespiegelt)) return;
    for (const w of want) assert.ok(r.sprites.some((n) => passt(n, w)), was + ': ' + w + ' nicht gezeichnet in ' + JSON.stringify(r.sprites));
  };
  // Hand-Dinge in beide Richtungen (Pivot = Hand), sprite für die HD-Figuren
  for (const [it, name] of [[T('zauberstab'), 'item.' + T('zauberstab')], [T('trank'), 'item.' + T('trank')]]) {
    for (const dir of [1, -1]) {
      const r = zeichneMit(g, () => PS.R.items[it].draw(100, 150, dir));
      pruefe(r, [name], it);
      assert.deepStrictEqual([r.drawImage, r.fillRect], [1, 0], it);
    }
  }
  const trank = PS.R.items[T('trank')].sprite;
  assert.strictEqual(trank({ itemData: { f: 1 } }), 'item.' + T('trank') + '.tuerkis');
  assert.strictEqual(trank({ itemData: { f: 4 } }), 'item.' + T('trank') + '.gruen');
  assert.strictEqual(trank({ itemData: null }), 'item.' + T('trank'));
  for (let f = 0; f < 5; f++) assert.ok(alle.has(trank({ itemData: { f } })), 'Trank ' + f);
  assert.ok(alle.has(PS.R.items[T('zauberstab')].sprite));
  // Posen-Overlays an F.handR (gespiegelt nach links)
  const F = { handR: { x: 100, y: 150 } };
  for (const [pose, name] of [[T('ruehren'), 'pose.' + T('ruehren') + '.over'], [T('zaubern'), 'pose.' + T('zaubern') + '.over']]) {
    for (const dir of [1, -1]) {
      const r = zeichneMit(g, () => PS.R.poses[pose].overlay(S, { dir, item: null }, F));
      pruefe(r, [name], pose);
      assert.deepStrictEqual([r.drawImage, r.fillRect], [1, 0], pose);
    }
  }
  // Partikel: je Farbe ein Bild, fremde Farben nehmen das nächstliegende
  const mix = PS.U.mix;
  const faelle = [
    [T('glitzer'), '#fff3b0', 'p.' + T('glitzer') + '.licht.'], [T('glitzer'), PS.C.teal, 'p.' + T('glitzer') + '.tuerkis.'],
    [T('glitzer'), mix(PS.C.teal, PS.C.white, 0.55), 'p.' + T('glitzer') + '.'], [T('glitzer'), null, 'p.' + T('glitzer') + '.gelb.'],
    [T('glitzer'), PS.C.purple, 'p.' + T('glitzer') + '.lila.'], [T('glitzer'), 'rgba(1,2,3,1)', 'p.' + T('glitzer') + '.gelb.'],
    [T('dampf'), mix(PS.C.purple, PS.C.white, 0.55), 'p.' + T('dampf') + '.lila'], [T('dampf'), null, 'p.' + T('dampf')],
    [T('stern'), PS.C.yellow, 'p.' + T('stern')],
  ];
  for (const [kind, color, want] of faelle) {
    for (const t of [0.1, 0.25]) {
      const one = { particles: [{ kind, x: 100.3, y: 100, vx: 0, vy: 0, t, life: 1, color, g: 0, floor: null, seed: 0.5, loc: 'zuhause' }] };
      const r = zeichneMit(g, () => PS.Art.drawParticles(one, VIEW));
      pruefe(r, [want], kind + ' ' + color);
      assert.deepStrictEqual([r.drawImage, r.fillRect], [1, 0], kind + ' ' + color);
    }
  }
  // Hooks nachts: Fee, Schein aller leuchtenden Dinge, Riesenblumen und Regenbogen als Bilder
  for (const t of [T('mondblume'), T('pilzkreis'), T('kessel'), T('wunschbrunnen'), T('regenbogenpony')]) stelle(g, t, 0, 400);
  S.clock = 0.85;
  def(g).tickSlow(S);
  S.time += 3;
  const blumen = S.objects.find((o) => o.type === 'flowers');
  const z = S._zauber || (S._zauber = { liste: [], feeAn: true, feeT0: -99, twirl: -99 });
  z.liste.push({ art: 'blume', ref: blumen, id: blumen.id, x: 0, y: 0, loc: 'zuhause', t0: S.time - 2, bis: S.time + 5, k: -1 });
  z.liste.push({ art: 'bogen', ref: null, id: null, x: 200, y: 150, loc: 'zuhause', t0: S.time - 2, bis: S.time + 5, k: -1 });
  const hooks = {};
  for (const h of PS.R.render) if (PS.Packs.owner('render', h.id) === ID) hooks[h.id] = zeichneMit(g, () => h.draw(PS.Art, S, VIEW));
  pruefe(hooks[T('fee')], [T('fee.flug.')], 'fee');
  assert.strictEqual(hooks[T('fee')].drawImage, 1);
  pruefe(hooks[T('leuchten')], [T('feentuer.schein.leer'), T('mondblume.schein'), T('pilzkreis.schein'), T('kessel.schein.rosa'),
    T('wunschbrunnen.schein'), T('regenbogenpony.')], 'leuchten');
  pruefe(hooks[T('zauberei')], [T('regenbogen'), T('riesenblume.blatt'), T('riesenblume.')], 'zauberei');
  assert.strictEqual(hooks[T('zauberei')].fillRect, 3, 'nur die drei Stängel sind Rechtecke');
  for (const id of Object.keys(hooks)) assert.ok(hooks[id].fillRect <= 40, id + ': ' + hooks[id].fillRect);
});
