// Pack wohnstile: sechs Möbelstile (je sechs Typen), Benutzen wie im Grundhaus, Antippen, Rollenspiel,
// Stil komplett, Spielstand.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'wohnstile';
const STILE = ['schloss', 'wald', 'meer', 'weltraum', 'bauernhaus', 'bonbon'];
const GRUPPEN = ['schlafen', 'essen', 'bad', 'spielen', 'draussen', 'deko'];

const spiel = (seed) => H.game({ packs: [ID], seed: seed || 1 });
const api = (g) => g.PS.Packs.api(ID);
const meine = (g) => Object.keys(g.PS.R.types).filter((n) => g.PS.Packs.owner('types', n) === ID);

function stelle(g, type, level, x) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });
  assert.ok(o, type + ' bei ' + level + '/' + x);
  return o;
}
function rechteck(g, o) { const r = g.PS.Loc.of(o).objRect(o); return Object.assign({ cx: r.x + r.w / 2 }, r); }
function zaehle(g, fn) {
  const cc = g.PS.Debug.countingContext({ sprites: true }), r0 = g.PS.U.rngCalls(), m0 = H.missingNow(g.PS);
  g.PS.Art.begin(cc, H.VIEW);
  fn();
  return { rects: cc.counts.fillRect, images: cc.counts.drawImage || 0, sprites: Array.from(cc.sprites || []),
    missing: H.missingSince(g.PS, m0), nan: cc.counts.nan, rng: g.PS.U.rngCalls() - r0 };
}
const bild = (g, n) => !!g.PS.Sprites && g.PS.Sprites.has(n);

test('registriert: 6 Stile × 6 Typen mit Katalog, Tags und Benutzen wie im Grundhaus; Zeichnen sparsam', () => {
  const g = spiel();
  assert.ok(g.PS.Packs.has(ID));
  assert.strictEqual(g.PS.Packs.errors().length, 0);
  const typen = meine(g);
  assert.strictEqual(typen.length, 36);
  for (const st of STILE) assert.strictEqual(api(g).typen(st).length, 6, st);
  const posen = { lie: 0, hidden: 0, read: 0, sit_eat: 0, sit: 0 };
  for (const n of typen) {
    const t = g.PS.R.types[n];
    assert.ok(STILE.includes(api(g).stilVon(n)), n);
    assert.ok(t.tags.includes(ID) && t.tags.includes('stil:' + t.wohnstil), n + ': Tags');
    assert.ok(GRUPPEN.includes(t.catalog.group) && Number.isInteger(t.catalog.price) && t.catalog.price > 0, n + ': Katalog');
    assert.strictEqual(typeof t.tap, 'function', n + ': tap');
    if (t.use) {
      assert.ok(t.use.pose in posen, n + ': Pose ' + t.use.pose);
      posen[t.use.pose]++;
      if (t.use.pose === 'sit_eat') assert.deepStrictEqual(Array.from(t.use.slots), [4, 36]);
      if (t.use.pose === 'lie') assert.strictEqual(t.use.dur, 0);
    }
    for (const night of [false, true]) {
      const r = g.draw(n, { night });
      assert.strictEqual(r.nan + r.rngCalls, 0, n);
      // HD: ein Bild je Zustand, Code nur für Lichtschein und Sternschnuppe (overlay, ≤ 3 Rechtecke)
      assert.ok(r.sprites.length > 0 && r.missing.length === 0, n + ': ' + JSON.stringify(r.sprites) + ' fehlt ' + r.missing);
      assert.ok(r.drawImage === 1 && r.fillRect <= 3, n + ': ' + r.drawImage + ' Bilder, ' + r.fillRect + ' Rechtecke');
    }
  }
  assert.deepStrictEqual(posen, { lie: 6, hidden: 3, read: 3, sit_eat: 6, sit: 6 });
  for (const s of ['castle_fanfare', 'shell_chime', 'ship_bell', 'rocket_whoosh', 'space_beep', 'cuckoo',
    'stove_warm', 'candy_pop', 'style_chime']) assert.ok(g.PS.audio.has(ID + ':' + s), s);
  for (const st of STILE) assert.ok(g.PS.R.poses[ID + ':spiel_' + st], st);
});

// HD (plan/04 §5.4, §9.2): jedes sprite liefert für alle Zustände, Varianten, Tag/Nacht und Zeiten einen
// vorhandenen Frame, gezeichnet wird genau dieses Bild (drawImage-Protokoll), nichts fehlt.
const ZUSTAENDE = [{}, { on: true }, { open: 1 }, { open: 0.5 }, { wiggle: 1 }, { on: true, open: 1, wiggle: 0.5 }];
const ZEITEN = [0, 0.37, 1.1, 2.9, 4.3, 7.77, 13.5];
test('HD: jeder Typ zeichnet über sein Bild (alle Zustände, Varianten, Tag/Nacht, Zeiten), kein Frame fehlt', () => {
  const g = spiel();
  const { PS } = g;
  const namen = new Set();
  for (const n of meine(g)) {
    const t = PS.R.types[n];
    assert.ok(t.sprite, n + ': sprite fehlt');
    assert.strictEqual(typeof t.draw, 'function', n + ': draw bleibt als Rückfall (bis H3)');
    for (const st of ZUSTAENDE) for (const variant of [0, 1, 2, 3, 5]) for (const night of [false, true]) for (const time of ZEITEN) {
      const o = { id: 'p', type: n, loc: 'zuhause', level: 0, x: 100, ext: {},
        state: Object.assign({ on: false, open: 0, wiggle: 0 }, t.state || {}, st, { variant }) };
      g.S.time = time;   // g.draw zeichnet mit g.S
      const name = typeof t.sprite === 'function' ? t.sprite(o, g.S, night) : t.sprite;
      assert.ok(typeof name === 'string' && name.startsWith(n), n + ': ' + name);
      assert.ok(bild(g, name), n + ': Frame ' + name + ' fehlt');
      namen.add(name);
      if (time === 0.37 && variant < 4) {
        const r = g.draw(n, { night, state: o.state });
        assert.deepStrictEqual(r.sprites, [name], n + ' ' + JSON.stringify(st) + ' v' + variant);
        assert.deepStrictEqual(r.missing, [], n);
        assert.strictEqual(r.nan + r.rngCalls, 0, n);
      }
      if (t.glowSprite != null) {
        const gl = typeof t.glowSprite === 'function' ? t.glowSprite(o, g.S) : t.glowSprite;
        if (gl != null) {
          assert.ok(bild(g, gl), n + ': Leuchtbild ' + gl + ' fehlt');
          namen.add(gl);
        }
      }
    }
  }
  // jeder Typ-Frame des Blatts wird von einem sprite/glowSprite erreicht (außer den Wimpeln des Render-Hakens):
  // Bildfolgen dafür über 12 s im Achtelsekunden-Takt abtasten
  for (const n of meine(g)) {
    const t = PS.R.types[n];
    if (typeof t.sprite !== 'function') continue;
    for (const st of ZUSTAENDE) for (const variant of [0, 1, 2]) for (const night of [false, true]) for (let k = 0; k < 96; k++) {
      namen.add(t.sprite({ type: n, state: Object.assign({ on: false, open: 0, wiggle: 0 }, st, { variant }) }, { time: k / 8 }, night));
    }
  }
  const frei = Array.from(PS.Sprites.names(ID + ':')).filter((n) => !namen.has(n) && !n.startsWith(ID + ':wimpel.'));
  assert.deepStrictEqual(frei, []);
  // Bildfolgen wie die alten draw-Funktionen: Kuckucksuhr-Pendel S.time·3, Sternenbild S.time·1,5, Bullauge hin und zurück
  const sp = (n, st, time, night) => PS.R.types[ID + ':' + n].sprite({ state: Object.assign({ variant: 0 }, st) }, { time }, !!night);
  assert.strictEqual(sp('kuckucksuhr', {}, 1.4), ID + ':kuckucksuhr.4');
  assert.strictEqual(sp('kuckucksuhr', { open: 1 }, 0.1), ID + ':kuckucksuhr.offen.0');
  assert.strictEqual(sp('sternenbild', {}, 7), ID + ':sternenbild.10');
  assert.deepStrictEqual([0, 2.5, 5, 7.5].map((t) => sp('bullauge', {}, t)), [0, 2, 5, 2].map((i) => ID + ':bullauge.v0.' + i));
  assert.strictEqual(sp('bullauge', { variant: 2 }, 0.6, true), ID + ':bullauge.v2.nacht.1');
  assert.strictEqual(sp('kapselschrank', { open: 1 }, 0.7, true), ID + ':kapselschrank.offen.nacht.1');
  assert.strictEqual(sp('toertchentisch', {}, 0.2), ID + ':toertchentisch');
  assert.strictEqual(sp('toertchentisch', { wiggle: 1 }, 0.2), ID + ':toertchentisch.wackeln.1');
});

test('HD: Leuchtbilder im Glanz-Durchgang, Lichtschein bleibt Code; ohne Bilddaten zeichnet draw (Rückfall)', () => {
  const g = spiel();
  const lampe = stelle(g, ID + ':planetenlampe', 0, 240);
  lampe.state.on = true;
  lampe.state.variant = 2;
  stelle(g, ID + ':sternenbild', 0, 260);
  const view = { camX: 0, viewW: 504, H: 216, extra: 0, loc: 'zuhause', night: true };
  const r = zaehle(g, () => g.PS.Render.glow(g.S, view));
  assert.ok(r.sprites.includes(ID + ':planetenlampe.v2.an.glanz') && r.sprites.includes(ID + ':sternenbild.glanz'), JSON.stringify(r));
  assert.strictEqual(r.rects, 0, 'glow zeichnet nichts doppelt');
  assert.strictEqual(g.draw(ID + ':planetenlampe', { state: { on: true } }).fillRect, 1, 'Lichtschein (overlay)');
  assert.strictEqual(g.draw(ID + ':planetenlampe', { state: { on: false } }).fillRect, 0);
  // ohne Bilddaten (Bau ohne Atlas): alte draw-Funktionen und Rechteck-Hüte, keine Bilder
  const ohne = H.game({ packs: [ID], seed: 1, art: false });
  for (const n of meine(ohne)) {
    const d = ohne.draw(n);
    assert.ok(d.fillRect > 0 && d.drawImage === 0 && d.nan === 0, n + ': ' + JSON.stringify(d));
  }
  const F = { x: 100, headTop: 100, hw: 9, hh: 8, handR: { x: 106, y: 108 } };
  const r2 = zaehle(ohne, () => ohne.PS.R.poses[ID + ':spiel_meer'].overlay(ohne.S, {}, F));
  assert.ok(r2.rects > 0 && r2.images === 0, JSON.stringify(r2));
});

test('Benutzen über Cmd.use: Betten, Schränke, Regale, Tische und Sitzmöbel aller Stile', () => {
  const g0 = spiel();
  for (const n of meine(g0).filter((x) => g0.PS.R.types[x].use)) {
    const g = spiel();
    const t = g.PS.R.types[n], o = stelle(g, n, 1, 200);
    const kind = g.PS.Sim.findChar(g.S, 'kind');
    const need = t.use.need;
    if (need) kind.needs[need] = 30;
    const outfit = kind.look.outfit;
    assert.ok(g.PS.Sim.Cmd.use(g.S, kind, o), n + ': Cmd.use');
    g.run(6);   // hinlaufen und benutzen; ein Nickerchen endet nach 10 s ausgeschlafen
    if (t.use.outfit) assert.notStrictEqual(kind.look.outfit, outfit, n + ': umgezogen');
    else if (t.use.dur === 0) assert.ok(kind.mode === 'use' && kind.use.objId === o.id, n + ': liegt im Bett');
    else assert.ok(kind.needs[need] > 30, n + ': ' + need + ' steigt');
    g.check();
  }
});

test('Antippen: jedes Ding reagiert sichtbar; Durchwechseln läuft im Kreis', () => {
  const g = spiel();
  for (const n of meine(g)) {
    const o = stelle(g, n, 0, 210);
    const vorher = JSON.stringify(o.state), p0 = g.S.particles.length;
    g.PS.R.types[n].tap(g.S, o, rechteck(g, o));
    assert.ok(JSON.stringify(o.state) !== vorher || g.S.particles.length > p0, n + ': keine Reaktion');
    g.PS.World.removeObject(g.S, o.id);   // Grenze je Ort (PS.LIMITS.objectsPerLoc)
  }
  const sofa = stelle(g, ID + ':bonbonsofa', 0, 210), r = rechteck(g, sofa), tap = g.PS.R.types[ID + ':bonbonsofa'].tap;
  const folge = [];
  for (let i = 0; i < 3; i++) { tap(g.S, sofa, r); folge.push(sofa.state.variant); }
  assert.deepStrictEqual(folge, [1, 2, 0]);
  const lampe = stelle(g, ID + ':planetenlampe', 0, 230), tl = g.PS.R.types[ID + ':planetenlampe'].tap;
  tl(g.S, lampe, rechteck(g, lampe));
  assert.strictEqual(lampe.state.on, true);
  assert.strictEqual(lampe.state.variant, 1);
  tl(g.S, lampe, rechteck(g, lampe));
  assert.strictEqual(lampe.state.on, false);
  assert.strictEqual(g.PS.R.types[ID + ':kronleuchter'].light, 'room');
  g.PS.Sim.Cmd.tapObj(g.S, lampe);   // auch über die Bedienung des Kerns ohne Fehler
  g.check();
});

test('Rollenspiel: Kinder planen es am nächsten Stilmöbel, nachts nicht; komplettes Zimmer lockt mehr', () => {
  const g = spiel();
  const a = g.PS.R.actions[ID + ':rollenspiel'];
  assert.deepStrictEqual(Array.from(a.stages), ['kleinkind', 'kind', 'teen']);
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  const ctx = (phase) => ({ phase, dl: phase === 'nacht' ? 0.1 : 1,
    nearest(c, pred) {
      let best = null;
      for (const o of g.S.objects) if (pred(o) && (!best || Math.abs(o.x - c.x) < Math.abs(best.x - c.x))) best = o;
      return best;
    } });
  assert.strictEqual(a.plan(g.S, kind, ctx('tag')), null);
  const thron = stelle(g, ID + ':thron', 1, 250);
  const p = a.plan(g.S, kind, ctx('tag'));
  assert.strictEqual(p.target, thron.id);
  assert.strictEqual(a.plan(g.S, kind, ctx('nacht')), null);
  stelle(g, ID + ':himmelbett', 1, 198); stelle(g, ID + ':wandbehang', 1, 272);
  api(g).pruefen(g.S);
  assert.ok(a.plan(g.S, kind, ctx('tag')).score >= p.score + 14);
  a.arrive(g.S, kind, { stil: 'schloss', obj: thron.id });
  assert.strictEqual(kind.busy.data.obj, thron.id);          // sonst läuft das fx der Pose nicht
  a.done(g.S, kind, { stil: 'schloss' }, false);
  a.done(g.S, kind, { stil: 'schloss' }, true);
  assert.strictEqual(api(g).daten(g.S).gespielt, 1);
});

test('Rollenspiel über die Autonomie (g.rank)', () => {
  const g = spiel();
  stelle(g, ID + ':raketenbett', 1, 200);
  g.S.clock = 0.3;
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  for (const n in kind.needs) kind.needs[n] = 90;
  assert.ok(g.rank(kind).some((x) => x.id === ID + ':rollenspiel'));
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  assert.ok(!g.rank(mama).some((x) => x.id === ID + ':rollenspiel'));
});

test('Stil komplett: drei Dinge eines Stils im Zimmer funkeln einmal, Wimpel nur solange sie dort stehen', () => {
  const g = spiel();
  const gefeiert = [];
  g.PS.on(ID + ':komplett', (e) => gefeiert.push(e.room + '/' + e.stil));
  stelle(g, ID + ':himmelbett', 1, 198);
  const thron = stelle(g, ID + ':thron', 1, 250);
  stelle(g, ID + ':vogelhaus', 1, 272);
  assert.strictEqual(api(g).pruefen(g.S), 0);              // zwei Schloss + ein Wald: noch nicht
  stelle(g, ID + ':wandbehang', 1, 280);
  assert.strictEqual(api(g).pruefen(g.S), 1);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(api(g).komplett(g.S))), [{ loc: 'zuhause', room: 'kinder', stil: 'schloss' }]);
  api(g).pruefen(g.S);
  assert.deepStrictEqual(gefeiert, ['kinder/schloss']);
  assert.ok(g.S.particles.length > 0);
  assert.ok(api(g).reiz(g.S, g.PS.Sim.findChar(g.S, 'kind'), thron) >= 1.2);
  thron.x = 60; thron.level = 0;                             // in die Küche getragen
  assert.strictEqual(api(g).pruefen(g.S), 0);
  assert.deepStrictEqual(Array.from(api(g).daten(g.S).komplett), ['zuhause/kinder/schloss']);
  const view = { camX: 0, viewW: 504, H: 216, extra: 0, loc: 'zuhause', night: true };
  stelle(g, ID + ':wandbehang', 1, 210).state.on = true;
  thron.x = 250; thron.level = 1;
  api(g).pruefen(g.S);
  stelle(g, ID + ':planetenlampe', 0, 240).state.on = true;
  stelle(g, ID + ':sternenbild', 0, 260);
  api(g).pruefen(g.S);                                       // ein neues Stilmöbel setzt die Zählung zurück
  for (const id of ['wimpel', 'glanz']) {
    const hook = g.PS.R.render.find((h) => h.id === ID + ':' + id);
    // Mit dem Glanz-Durchgang des Kerns (Entscheidung 9) zeichnet PS.Render.glow, die eigene Schleife bleibt leer.
    const kern = id === 'glanz' && typeof g.PS.Render.glow === 'function';
    const r = zaehle(g, () => (kern ? g.PS.Render.glow(g.S, view) : hook.draw(g.PS.Art, g.S, view)));
    // HD: Wimpel und Leuchtbilder sind Frames (drawImage); ohne Bild zeichnen die alten Rechtecke
    assert.ok(r.rects + r.images > 0 && r.rects + r.images <= 300 && r.nan + r.rng === 0 && !r.missing.length, id + ' ' + JSON.stringify(r));
    if (id === 'wimpel') assert.ok(r.sprites.includes(ID + ':wimpel.schloss') && r.rects === 0, JSON.stringify(r));
  }
});

test('Hüte der Rollenspiel-Posen: ein Bild je Kopfklasse (k8, k9, k10), ohne Zufall und NaN', () => {
  const g = spiel();
  for (const [hw, hh] of [[8, 7], [9, 8], [10, 9]]) {
    const F = { x: 100, y: 120, headTop: 100, hw, hh, handR: { x: 106, y: 108 }, handL: { x: 92, y: 112 } };
    for (const st of STILE) {
      const r = zaehle(g, () => g.PS.R.poses[ID + ':spiel_' + st].overlay(g.S, {}, F));
      const name = 'pose.' + ID + ':spiel_' + st + '.over' + (st === 'bonbon' ? '' : '.k' + hw);
      assert.deepStrictEqual(r.sprites, [name], st + ' k' + hw);
      assert.ok(r.rects === 0 && r.images === 1 && r.nan + r.rng === 0 && !r.missing.length, st + ' ' + JSON.stringify(r));
    }
  }
  // Kopfklasse ohne Frames (eine Pack-Stufe mit anderem Kopf): die alten Rechtecke
  const F = { x: 100, headTop: 100, hw: 12, hh: 10, handR: { x: 0, y: 0 } };
  const r = zaehle(g, () => g.PS.R.poses[ID + ':spiel_schloss'].overlay(g.S, {}, F));
  assert.ok(r.rects > 0 && r.images === 0, JSON.stringify(r));
});

test('HD: Partikel als Bilder (Farbe nach seed, Flügelschlag nach t), fremde Farbe zeichnet der Code', () => {
  const g = spiel();
  const P = g.PS.R.particles;
  const teil = (kind, p) => zaehle(g, () => P[ID + ':' + kind](g.PS.Art, Object.assign({ x: 50.3, y: 60.6, t: 0, seed: 0 }, p), 50, 61));
  for (let c = 0; c < 4; c++) for (let k = 0; k < 2; k++) {
    assert.deepStrictEqual(teil('bonbon', { seed: (c + 0.5) / 4, t: k / 6 + 0.01 }).sprites, ['p.' + ID + ':bonbon.' + c + '.' + k]);
  }
  assert.deepStrictEqual(teil('falter', { seed: 0.75, t: 0.2 }).sprites, ['p.' + ID + ':falter.0.1']);
  assert.deepStrictEqual(teil('falter', { seed: 0.25, t: 0 }).sprites, ['p.' + ID + ':falter.1.0']);
  assert.deepStrictEqual(teil('perle', {}).sprites, ['p.' + ID + ':perle']);
  const fremd = teil('bonbon', { color: '#123456' });
  assert.ok(fremd.images === 0 && fremd.rects === 3, JSON.stringify(fremd));
  for (const kind of ['bonbon', 'falter', 'perle']) {
    const r = teil(kind, { seed: 0.9, t: 0.5 });
    assert.ok(r.rects + r.images <= 3 && !r.missing.length && r.nan + r.rng === 0, kind);
  }
});

test('sanitize: Unsinnsdaten werden gesäubert, Gültiges bleibt', () => {
  const g = spiel();
  const s = g.PS.Packs.def(ID).save.sanitize;
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s(null))), { komplett: [], gespielt: 0 });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s({ komplett: 'x', gespielt: 'viel' }))), { komplett: [], gespielt: 0 });
  const d = s({ komplett: ['zuhause/kinder/schloss', 'zuhause/kinder/schloss', 'zuhause/bad/drache', 7, '../x/y/z', 'a/b/meer'],
    gespielt: -5, fremd: { a: 1 } });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(d)), { komplett: ['zuhause/kinder/schloss', 'a/b/meer'], gespielt: 0 });
  assert.strictEqual(s({ gespielt: 1e12 }).gespielt, 1e6);
  assert.strictEqual(s({ komplett: Array.from({ length: 200 }, (x, i) => 'o/z' + i + '/wald') }).komplett.length, 60);
});

test('ohne optionale Packs und mit Geld „aus“: aktiv, Preise aus dem Katalog, Bezahlen neutral', () => {
  const g = spiel();
  assert.ok(g.PS.Packs.has(ID) && !g.PS.Packs.has('einrichten') && !g.PS.Packs.has('geld'));
  assert.strictEqual(g.PS.Wallet.enabled(g.S), false);
  assert.strictEqual(g.PS.Wallet.price(ID + ':himmelbett'), 8);
  assert.ok(g.PS.Wallet.canPay(g.S, 8) && g.PS.Wallet.pay(g.S, 8));
  assert.strictEqual(api(g).stilVon('sofa'), null);                       // Grundhaus-Möbel gehören keinem Stil
  assert.strictEqual(api(g).reiz(g.S, g.S.chars[0], { type: 'sofa' }), 1);
  const lieb = new Set(g.S.chars.map((c) => api(g).lieblingsstil(c)));
  for (const s of lieb) assert.ok(STILE.includes(s));
  g.check();
});

test('lebt mit: 10 Minuten Familie mit einem Stilzimmer je Stockwerk, Invarianten halten', () => {
  const g = spiel(3);
  for (const [n, l, x] of [['bauernbett', 1, 48], ['bauernschrank', 1, 100], ['bauernlampe', 1, 124], ['sternensofa', 0, 200],
    ['planetenlampe', 0, 240], ['mondtisch', 0, 256], ['bullauge', 0, 210]]) stelle(g, ID + ':' + n, l, x);
  g.run(600).check();
  g.fuzz(60, { checkEvery: 5 });
});

test('Spielstand: Varianten und Pack-Daten hin und zurück, ohne Pack und wieder mit', () => {
  const g = spiel();
  const o = stelle(g, ID + ':bonbonsofa', 0, 210);
  o.state.variant = 2;
  api(g).daten(g.S).gespielt = 5;
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext[ID].gespielt, 5);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, o.id).state.variant, 2);
});

test('Möbelkiste (einrichten) zeigt die Stilmöbel', { skip: H.packList().some((p) => p.id === 'einrichten') ? false : 'einrichten fehlt auf diesem Zweig' }, () => {
  const g = H.game({ packs: [ID, 'einrichten'] });
  const kat = JSON.stringify(g.PS.Packs.api('einrichten').tafel(g.S).tabs.map((t) => t.items.map((i) => i.id)));
  for (const st of STILE) for (const n of api(g).typen(st)) assert.ok(kat.includes(n), n);
});
