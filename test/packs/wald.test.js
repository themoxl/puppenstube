// Tests des Packs „Wald“ (02 §8 Pack-eigene Tests, schlank), gegen core-v2.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'wald';
const N = (k) => ID + ':' + k;
const spiel = (opts) => H.game(Object.assign({ packs: [ID], seed: 1 }, opts || {}));

// Objekt in den Garten von zuhause stellen
function stelle(g, kurz, x) {
  const type = N(kurz), t = g.PS.R.types[type];
  x = Math.min(x, g.PS.Loc.get('zuhause').width - t.w);
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level: 0, x });
  assert.ok(o, type + ' aufgestellt');
  return o;
}
const imWald = (g, kurz) => g.S.objects.find((o) => o.type === N(kurz) && o.loc === ID);
function rechteck(g, o) { const r = g.PS.Loc.of(o).objRect(o); r.cx = r.x + r.w / 2; return r; }
function antippen(g, o) {
  const t = g.PS.R.types[o.type];
  if (typeof t.tap === 'function') t.tap(g.S, o, rechteck(g, o));
  else g.PS.Sim.Cmd.tapObj(g.S, o);
}
// Töne mithören: über PS.Sim.sfx (Packs) und PS.hooks.sfx (Kern-Tipps), jeder Ton nur einmal gezählt
function toene(g) {
  const list = [], sim = g.PS.Sim.sfx, hook = g.PS.hooks.sfx;
  let innen = false;
  g.PS.Sim.sfx = (name, opts) => { list.push(name); innen = true; try { return sim(name, opts); } finally { innen = false; } };
  g.PS.hooks.sfx = (name, opts) => { if (!innen) list.push(name); return hook(name, opts); };
  return list;
}
const api = (g) => g.PS.Packs.api(ID);
const typ = (g, kurz) => g.PS.R.types[N(kurz)];

test('Pack aktiviert: Ort, Dinge, Tiere, Fundstücke, Töne und Aufstellung ohne Überlappung', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.id + ': ' + e.msg), []);
  const L = PS.R.locations[ID];
  assert.ok(L && L.outdoor && L.sky && L.width === 560 && L.icon.rows.length === 7 && L.ambient === N('wald'));
  for (const name of Object.keys(PS.R.types)) {
    if (PS.Packs.owner('types', name) !== ID) continue;
    const t = PS.R.types[name];
    assert.ok(t.tap, name + ': Antippen');
    if (t.use) for (const n of Object.keys(t.use.ads)) assert.strictEqual(t.use.ads[t.use.need], t.use.rate, name + ': ads passt zu need/rate');
  }
  for (const it of api(g).FUNDE) {
    const item = PS.R.items[it];
    assert.ok(item && item.wert === 1 && item.objType === it, it);
    assert.ok(PS.R.types[it].tags.indexOf('ding') >= 0, it + ' als Ding abstellbar');
  }
  for (const k of Object.keys(api(g).SND)) assert.ok(PS.audio.has(api(g).SND[k]), 'Ton ' + k);
  assert.ok(!PS.R.actions[N('ausflug')].ring, 'kein Rad-Eintrag');
  assert.ok(!PS.Packs.def(ID).placements.some((p) => p.loc === 'zuhause'), 'kein fester Platz im Zuhause');
  const pl = PS.Packs.def(ID).placements.filter((p) => p.loc === ID).sort((a, b) => a.x - b.x);
  let ende = 0;
  for (const p of pl) {
    const t = PS.R.types[p.type];
    assert.ok(p.x >= ende, p.id + ' überlappt');
    ende = p.x + t.w;
  }
  assert.ok(ende <= L.width);
});

test('Antippen ohne Figur: jedes Ding und jedes Tier reagiert mit Bild und Ton', () => {
  const g = spiel();
  const gehoert = toene(g);
  const namen = Object.keys(g.PS.R.types).filter((n) => g.PS.Packs.owner('types', n) === ID);
  const obj = {};
  namen.forEach((n, i) => { obj[n] = stelle(g, n.slice(ID.length + 1), 380 + (i % 6) * 18); });
  for (const n of namen) {
    const vorher = gehoert.length, o = obj[n];
    const st = JSON.stringify(o.state);
    antippen(g, o);
    assert.ok(gehoert.length > vorher, n + ': Ton');
    assert.notStrictEqual(JSON.stringify(o.state), st, n + ': sichtbare Änderung');
  }
  assert.strictEqual(obj[N('waldsofa')].state.deko, 1, 'Waldsofa wird schöner');
  assert.ok(obj[N('reh')].state.mut > 0, 'Reh kommt näher');
  assert.strictEqual(obj[N('laterne')].state.on, true);
  const h = obj[N('eichhoernchen')].state;
  assert.ok(h.oben === 0 && h.nuesse === 1, 'Eichhörnchen versteckt eine Nuss');
  assert.ok(obj[N('igel')].state.open > 0, 'Igel rollt sich ein');
  assert.ok(g.S.particles.some((p) => p.kind === N('span')), 'Holzspäne vom Specht');
  g.check();
});

test('Benutzen über Cmd.use: jedes Ding füllt sein Bedürfnis', () => {
  const liste = ['bach', 'baumstamm', 'waldsofa', 'vogelhaus', 'laubhaufen', 'sammelkorb', 'igel', 'eichhoernchen', 'reh'];
  for (const kurz of liste) {
    const g = spiel();
    const o = stelle(g, kurz, 420);
    const need = typ(g, kurz).use.need;
    const kind = g.PS.Sim.findChar(g.S, 'kind');
    kind.needs[need] = 25;
    assert.ok(g.PS.Sim.Cmd.use(g.S, kind, o), kurz);
    let best = 25;
    for (let i = 0; i < 90; i++) { g.run(0.5); best = Math.max(best, kind.needs[need]); }
    assert.ok(best > 35, kurz + ': ' + need + ' ' + best.toFixed(1));
    g.check();
  }
});

test('Sammeln, Sammelkorb und Basteln: nichts geht verloren', () => {
  const g = spiel();
  const PS = g.PS, A = api(g);
  const haufen = stelle(g, 'laubhaufen', 400), korb = stelle(g, 'sammelkorb', 430);
  const kind = PS.Sim.findChar(g.S, 'kind');
  const funde = [];
  for (let i = 0; i < 3; i++) {
    kind.item = null;
    funde.push(A.sammeln(g.S, kind, haufen).item);
    assert.strictEqual(kind.item, funde[i]);
  }
  assert.deepStrictEqual(funde, [N('zapfen'), N('blatt'), N('stock')]);
  assert.strictEqual(g.S.ext[ID].gesammelt, 3);
  // volle Hand: das alte Fundstück steht jetzt vor der Figur
  kind.item = N('zapfen');
  A.sammeln(g.S, kind, haufen);
  assert.ok(g.S.objects.some((o) => o.type === N('zapfen') && PS.Loc.locId(o) === PS.Loc.locId(kind)), 'abgestellt');
  // Figur mit Fundstück auf den Korb: hinein; ohne Fundstück: nicht übernommen (dann basteln)
  kind.item = N('herbstblatt');
  const blatt = korb.state.blatt;
  assert.strictEqual(typ(g, 'sammelkorb').receive(g.S, korb, kind), true);
  assert.strictEqual(kind.item, null);
  assert.strictEqual(korb.state.blatt, blatt + 1);
  assert.strictEqual(typ(g, 'sammelkorb').receive(g.S, korb, kind), false);
  // Herbst: das Blatt ist bunt
  g.S.day = 16;
  g.S.ext[ID].fund = 0;
  assert.strictEqual(A.naechsterFund(g.S), N('zapfen'));
  assert.strictEqual(A.naechsterFund(g.S), N('herbstblatt'));
  // Basteln: voller Korb → Bastelei daneben
  korb.state.zapfen = korb.state.blatt = korb.state.stock = 1;
  const gebastelt = [];
  PS.on(N('gebastelt'), (e) => gebastelt.push(e.form));
  antippen(g, korb);
  assert.deepStrictEqual(gebastelt, [0]);
  assert.ok(g.S.objects.some((o) => o.type === N('bastelei')));
  assert.deepStrictEqual([korb.state.zapfen, korb.state.blatt, korb.state.stock, korb.state.form], [0, 0, 0, 1]);
  g.check();
});

test('Tiere: Eule ruft in der Dämmerung, Igel läuft, Reh fasst Mut, Winterschlaf, Bäumchen im Frühling', () => {
  const g = spiel();
  const PS = g.PS, T = api(g).tiere, S = g.S;
  const eule = imWald(g, 'eulenbaum'), igel = stelle(g, 'igel', 440), reh = stelle(g, 'reh', 380), hoernchen = stelle(g, 'eichhoernchen', 470);
  const gehoert = toene(g);
  S.clock = 0.3;
  T.tickSlow(S);
  assert.ok(!gehoert.includes(N('owl_hoo')), 'tagsüber schläft die Eule');
  S.clock = 0.74;
  T.tickSlow(S);
  assert.strictEqual(gehoert.filter((n) => n === N('owl_hoo')).length, 1, 'huhu beim Aufwachen');
  // Igel läuft zu seinem Ziel und bleibt im Ort, über moveObject in ganzen Pixeln, auch bei 60 Bildern je Sekunde
  const bewegt = [];
  PS.on('objectMoved', (e) => { if (e.o === igel) bewegt.push(e.reason); });
  igel.state.ziel = igel.x - 20;
  const x0 = igel.x;
  for (let i = 0; i < 120; i++) typ(g, 'igel').tick(S, igel, 1 / 60);
  assert.ok(igel.x <= x0 - 6 && igel.x >= 0 && Number.isInteger(igel.x) && igel.state.dir === -1, 'Igel x ' + igel.x);
  assert.ok(bewegt.length >= 6 && bewegt.every((r) => r === N('igel')), 'objectMoved je Pixel');
  for (let i = 0; i < 20; i++) typ(g, 'igel').tick(S, igel, 0.1);
  assert.strictEqual(igel.x, x0 - 20);
  // Reh: ruhig → kommt heraus, jemand läuft nah vorbei → guckt zurück
  for (const c of S.chars) { c.x = 40; c.level = 0; c.mode = 'idle'; }
  T.rehZiel(S, reh);
  for (let i = 0; i < 100; i++) typ(g, 'reh').tick(S, reh, 0.1);
  assert.ok(reh.state.mut > 0.7, 'Reh kommt heraus: ' + reh.state.mut);
  const mama = PS.Sim.findChar(S, 'mama');
  mama.x = reh.x + 10; mama.mode = 'walk';
  T.rehZiel(S, reh);
  for (let i = 0; i < 20; i++) typ(g, 'reh').tick(S, reh, 0.1);
  assert.ok(reh.state.mut < 0.4, 'Reh guckt zurück');
  // Winter: Igel schläft im Blätternest und läuft nicht
  S.day = 24;
  const x1 = igel.x;
  igel.state.ziel = x1 + 30;
  typ(g, 'igel').tick(S, igel, 1);
  assert.strictEqual(igel.x, x1);
  antippen(g, igel);
  assert.ok(S.particles.some((p) => p.kind === 'zzz'));
  // Frühling: aus einer versteckten Nuss wächst ein Bäumchen
  S.day = 0;
  hoernchen.state.nuesse = 2;
  for (let i = 0; i < 12; i++) T.dayStart({ S });
  assert.ok(hoernchen.state.spross >= 1 && hoernchen.state.spross <= 2 && hoernchen.state.nuesse >= 0);
  assert.strictEqual(eule.state._wach, true);
});

test('Ereignisse: Laternen nachts an und morgens aus; Jahreszeitwechsel blendet über', () => {
  const g = spiel();
  const lat = stelle(g, 'laterne', 400), def = g.PS.Packs.def(ID);
  def.on.nightStart({ S: g.S });
  assert.strictEqual(lat.state.on, true);
  def.on.dayStart({ S: g.S });
  assert.strictEqual(lat.state.on, false);
  def.on.seasonChange({ S: g.S, season: 'sommer', prev: 'fruehling' });
  assert.strictEqual(g.S._waldFade.von, 'fruehling');
});

test('Zeichnen: Ort, Bewegtes und Nachtlicht in allen Jahreszeiten ohne Zufall und NaN; Partikel, Hand-Dinge, Posen', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, Z = api(g).zeichnen;
  for (const kurz of ['laterne', 'eulenbaum', 'reh', 'igel', 'bach']) stelle(g, kurz, 400).loc = ID;
  for (const o of S.objects) if (o.type === N('laterne')) o.state.on = true;
  const view = { loc: ID, camX: 100, viewW: 400, H: 216, extra: 0 };
  for (const day of [0, 8, 16, 24]) {
    for (const clock of [0.3, 0.74, 0.85]) {
      S.day = day; S.clock = clock; S.time = 77.7 + day;
      S._waldFade = { von: day ? 'fruehling' : 'winter', t0: S.time - 1 };
      for (const [name, fn, max] of [['backdrop', Z.backdrop, 900], ['backdropDyn', Z.backdropDyn, 300], ['licht', Z.licht, 300]]) {
        const cc = PS.Debug.countingContext();
        PS.Art.begin(cc, view);
        const r0 = PS.U.rngCalls();
        fn(PS.Art, S, view);
        assert.strictEqual(PS.U.rngCalls(), r0, name + ': kein Zufall');
        assert.strictEqual(cc.counts.nan, 0, name + ': NaN');
        assert.ok(cc.counts.fillRect <= max, name + ' ' + day + '/' + clock + ': ' + cc.counts.fillRect);
      }
    }
  }
  // Partikel und Hand-Dinge: je ein Bild (p.wald:*, item.wald:*), keine Rechtecke mehr
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, view);
  for (const n of Object.keys(PS.R.particles)) {
    if (PS.Packs.owner('particles', n) !== ID) continue;
    const before = cc.counts.fillRect, img = cc.counts.drawImage;
    PS.R.particles[n](PS.Art, { t: 0.3, seed: 0.4, color: null }, 50, 50);
    assert.strictEqual(cc.counts.fillRect - before, 0, n);
    assert.strictEqual(cc.counts.drawImage - img, 1, n);
    assert.ok(cc.sprites[cc.sprites.length - 1].startsWith('p.' + n), n + ': ' + cc.sprites[cc.sprites.length - 1]);
  }
  for (const n of api(g).FUNDE) {
    for (const dir of [1, -1]) {
      const before = cc.counts.fillRect, img = cc.counts.drawImage;
      PS.R.items[n].draw(60, 60, dir);
      assert.strictEqual(cc.counts.fillRect - before, 0, n);
      assert.strictEqual(cc.counts.drawImage - img, 1, n);
      // gespiegelt (dir < 0) nennt das Protokoll die gespiegelte Seite statt des Frame-Namens
      if (dir > 0) assert.strictEqual(cc.sprites[cc.sprites.length - 1], 'item.' + n);
    }
  }
  assert.strictEqual(cc.counts.nan, 0);
  const stamm = stelle(g, 'baumstamm', 420);
  for (const n of Object.keys(PS.R.poses)) {
    if (PS.Packs.owner('poses', n) !== ID) continue;
    const p = PS.R.poses[n];
    for (const t of [0, 0.4, 1.3]) {
      if (p.arms) assert.ok(p.arms(t).every((a) => a === 0 || a === 1), n);
      if (p.bob) assert.ok(Number.isFinite(p.bob(t)), n);
    }
    if (p.anchor) { const a = p.anchor(S, S.chars[0], stamm); assert.ok(Number.isFinite(a.x) && Number.isFinite(a.y)); }
  }
});

// ---------------------------------------------------------------------------
// HD-Bilder (plan/04 §5, §9): jeder Typ zeichnet über type.sprite, ohne fehlende Frames und ohne Rechtecke,
// in jeder Jahreszeit, Tag und Nacht, in seinen Zuständen und zu Animationszeiten; zusammen erreichen sie jedes
// Objekt-Bild aus art/wald.json.
const JAHR = [0, 8, 16, 24];                       // Tage: Frühling, Sommer, Herbst, Winter
const UHR = [0.3, 0.85];                           // Tag (dl 1), Nacht (dl 0)
const ZEITEN = [0, 0.07, 0.13, 0.2, 0.27, 0.33, 0.4, 0.47, 0.53, 0.6, 0.66, 0.73, 0.8, 0.87, 0.93, 2.5];
const KORB_INHALT = [];
for (const zapfen of [0, 1]) for (const blatt of [0, 1, 2]) for (const stock of [0, 1]) KORB_INHALT.push({ zapfen, blatt, stock });
const ZUSTAENDE = {
  bach: [{}, { open: 0.8 }],
  baumstamm: [{}, { open: 0.8 }],
  waldsofa: [{ deko: 0 }, { deko: 1 }, { deko: 2 }, { deko: 3 }, { deko: 7 }],
  vogelhaus: [{}, { futter: 1 }, { open: 0.8 }],
  laubhaufen: [{}, { open: 1 }],
  laterne: [{ on: false }, { on: true }],
  wegweiser: [{}], heimweg: [{}],
  sammelkorb: KORB_INHALT,
  bastelei: [{ form: 0 }, { form: 1 }, { form: 2 }, { form: -1 }],
  zapfen: [{}], blatt: [{}], herbstblatt: [{}], stock: [{}],
  igel: [{ dir: 1 }, { dir: -1 }, { dir: 1, _lauf: 1 }, { dir: -1, _lauf: 1 }, { open: 1 }],
  eichhoernchen: [{ oben: 1 }, { oben: 0, nuesse: 4, spross: 3 }, { oben: 1, open: 0.7 }, { oben: 0, open: 0.7 }],
  reh: [{ mut: 0 }, { mut: 0.5, wiggle: 1 }, { mut: 1 }],
  spechtbaum: [{}, { open: 1 }],
  eulenbaum: [{}, { open: 1 }],
};

test('HD: jeder Typ zeichnet sein Bild (Jahreszeiten, Tag/Nacht, Zustände, Animation), alle Objekt-Bilder erreicht', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const typen = Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === ID).sort();
  assert.deepStrictEqual(typen, Object.keys(ZUSTAENDE).map(N).sort(), 'Zustandsraster für jeden Typ des Packs');
  const gesehen = new Set(), jahr = new Set();
  for (const typ of typen) {
    const t = PS.R.types[typ];
    assert.ok(t.sprite != null && typeof t.draw === 'function', typ + ': sprite (und draw als Rückfall)');
    for (const day of JAHR) {
      S.day = day;
      jahr.add(PS.Cal.season(S));
      for (const clock of UHR) {
        S.clock = clock;
        const night = PS.Sim.daylight(clock) < 0.5;
        for (const state of ZUSTAENDE[typ.slice(ID.length + 1)]) {
          for (const time of t.sprite === 'string' ? [0] : ZEITEN) {
            S.time = time;
            const r = g.draw(typ, { state, night });
            const was = typ + ' ' + PS.Cal.season(S) + ' ' + clock + ' ' + JSON.stringify(state) + ' t=' + time;
            assert.deepStrictEqual(r.missing, [], was);
            assert.strictEqual(r.fillRect, 0, was + ': Rechtecke');
            assert.ok(r.drawImage >= 1 && r.drawImage <= 12, was + ': ' + r.drawImage + ' Bilder');
            assert.strictEqual(r.nan + r.rngCalls, 0, was);
            for (const n of r.sprites) gesehen.add(n);
          }
        }
      }
    }
  }
  assert.deepStrictEqual([...jahr].sort(), ['fruehling', 'herbst', 'sommer', 'winter']);
  // Laternenglas kommt über glowSprite (Glanz-Durchgang), Teile p./item./ui. prüfen eigene Tests
  const laterne = PS.R.types[N('laterne')];
  assert.strictEqual(laterne.glowSprite({ state: { on: true } }), N('laterne.an.glanz'));
  assert.strictEqual(laterne.glowSprite({ state: { on: false } }), null);
  gesehen.add(N('laterne.an.glanz'));
  const blatt = require('../../src/packs/25-wald/art/wald.json');
  const fehlt = Object.keys(blatt.frames).filter((n) => !/^(p|item|ui)\./.test(n) && !gesehen.has(n));
  assert.deepStrictEqual(fehlt, [], 'Objekt-Bilder, die kein Typ zeichnet');
});

test('HD: Reh hinter seinem Baum, Baum und Busch nur einmal und davor', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  S.clock = 0.3;
  for (const day of JAHR) {
    S.day = day;
    const baum = N('reh.' + PS.Cal.season(S));
    for (const state of ZUSTAENDE.reh.concat([{ mut: 1, wiggle: 0 }])) {
      for (const time of [0, 0.07, 2.5, 3]) {
        S.time = time;
        const o = { id: 'probe_reh', type: N('reh'), loc: 'zuhause', level: 0, x: 100, ext: {},
          state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0.5 }, state) };
        const cc = PS.Debug.countingContext({ sprites: true });
        PS.Art.begin(cc, { loc: 'zuhause', camX: 0, viewW: 400, H: 216, extra: 0 });
        PS.Art.drawObject(S, o, false);
        const was = baum + ' ' + JSON.stringify(state) + ' t=' + time;
        assert.strictEqual(cc.sprites.length, 2, was + ': ' + cc.sprites.join(', '));
        assert.ok(/^wald:reh\.tier/.test(cc.sprites[0]), was + ': erst das Reh');
        assert.strictEqual(cc.sprites[1], baum, was + ': dann Baum und Busch davor');
      }
    }
  }
  // Der Baum bleibt stehen, nur das Reh kommt heraus (dx versetzt sprite und overlay, overlay gleicht aus)
  const t = PS.R.types[N('reh')];
  assert.strictEqual(t.spriteOpts({ state: { mut: 0 } }).dx, 18);
  assert.strictEqual(t.spriteOpts({ state: { mut: 1 } }).dx, 2);
});

test('HD: Ortsbild je Jahreszeit, Überblendung, Falter, Herbstblätter, Laternenglas und Partikelfarben', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, Z = api(g).zeichnen, Sp = PS.Sprites;
  const L = PS.Loc.get(ID);
  assert.strictEqual(typeof L.backdropSprite, 'function', 'Ortsbild je Jahreszeit (Vertrag 13)');
  const groesse = (n) => JSON.stringify(Sp.size(n));
  assert.strictEqual(groesse('ort.wald'), JSON.stringify({ w: 2 * L.width, h: 2 * PS.MAX_H }));
  for (const sz of ['fruehling', 'herbst', 'winter']) assert.strictEqual(groesse('ort.wald.' + sz), groesse('ort.wald'), sz);
  const view = { loc: ID, camX: 100, viewW: 400, H: 216, extra: 0 };
  const zeichne = (fn) => {
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, view);
    const m0 = H.missingNow(PS);
    fn(PS.Art, S, view);
    assert.deepStrictEqual(H.missingSince(PS, m0), []);
    assert.strictEqual(cc.counts.nan, 0);
    return cc;
  };
  S.clock = 0.3;
  for (const day of JAHR) {
    S.day = day; S.time = 50; S._waldFade = null;
    const sz = PS.Cal.season(S), bild = sz === 'sommer' ? 'ort.wald' : 'ort.wald.' + sz;
    assert.strictEqual(L.backdropSprite(S, L), bild, sz + ': backdropSprite');
    // Der Kern zeichnet genau ein Ortsbild: das der Jahreszeit (keine Überlagerung über dem Sommerbild)
    const cb = PS.Debug.countingContext({ sprites: true });
    PS.Render.frame(cb, S, view, { maxZ: PS.Z.BACKDROP_DYN });
    assert.deepStrictEqual(Array.from(cb.sprites).filter((n) => /^ort\.wald(\.(fruehling|herbst|winter))?$/.test(n)), [bild], sz + ': ein Ortsbild');
    const cc = zeichne(Z.backdropDyn);
    assert.strictEqual(cc.counts.fillRect, 0, sz + ': Bewegtes nur aus Bildern');
    assert.ok(!cc.sprites.some((n) => /^ort\.wald(\.(fruehling|herbst|winter))?$/.test(n)), sz + ': backdropDyn legt kein Ortsbild darüber');
    const falter = cc.sprites.filter((n) => n.startsWith('ort.wald.falter.')).length;
    const blaetter = cc.sprites.filter((n) => n.startsWith('ort.wald.blatt.')).length;
    assert.strictEqual(falter, sz === 'fruehling' || sz === 'sommer' ? 2 : 0, sz + ': Falter');
    assert.strictEqual(blaetter, sz === 'herbst' ? 7 : 0, sz + ': Herbstblätter');
    // Überblendung: das alte Bild liegt 3 s lang mit abnehmender Deckkraft darüber
    S._waldFade = { von: sz === 'winter' ? 'sommer' : 'winter', t0: S.time - 1 };
    const cf = zeichne(Z.backdropDyn);
    assert.ok(cf.sprites.includes(sz === 'winter' ? 'ort.wald' : 'ort.wald.winter'), sz + ': Überblendung');
    S._waldFade = { von: 'winter', t0: S.time - 4 };
    if (sz !== 'winter') assert.ok(!zeichne(Z.backdropDyn).sprites.includes('ort.wald.winter'), sz + ': nach 3 s vorbei');
  }
  // Ganzes Bild im Wald je Jahreszeit: kein Wald-Bild fehlt
  for (const day of JAHR) {
    S.day = day;
    const m0 = H.missingNow(PS);
    g.draw('state', { view });
    assert.deepStrictEqual(H.missingSince(PS, m0).filter((n) => n.includes('wald')), [], 'Wald ' + day);
  }
  // Laternenglas: nachts im Glanz-Durchgang (glowSprite), in der Dämmerung in licht(), nie doppelt
  for (const o of S.objects) if (o.type === N('laterne')) o.state.on = true;
  const lat = S.objects.filter((o) => o.type === N('laterne') && o.loc === ID).length;
  S.clock = 0.85;
  const nacht = zeichne(Z.licht);
  assert.ok(!nacht.sprites.includes(N('laterne.an.glanz')), 'nachts nicht in licht()');
  const gc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(gc, view);
  PS.Render.glow(S, { loc: ID, camX: 0, viewW: L.width, night: true });
  assert.strictEqual(gc.sprites.filter((n) => n === N('laterne.an.glanz')).length, lat, 'Glanz-Durchgang');
  S.clock = 0.72;
  assert.strictEqual(zeichne(Z.licht).sprites.filter((n) => n === N('laterne.an.glanz')).length, lat, 'Dämmerung');
  // Blatt-Partikel: Farbe → nächste Blattfarbe im Bild (Laub und Laubhaufen je Jahreszeit)
  const tag = api(g).blattTag;
  assert.strictEqual(tag('#6cc46a'), 'p.wald:blatt.gruen');
  assert.strictEqual(tag(PS.C.orange), 'p.wald:blatt.orange');
  assert.strictEqual(tag(PS.C.red), 'p.wald:blatt.rot');
  assert.strictEqual(tag(PS.C.yellow), 'p.wald:blatt.gelb');
  assert.strictEqual(tag(null), 'p.wald:blatt.gruen');
  for (const day of JAHR) {
    S.day = day;
    const f = api(g).farben(S);
    for (const c of f.haufen.concat([f.laub])) assert.ok(Sp.tag(tag(c)), PS.Cal.season(S) + ' ' + c);
  }
});

test('HD-Rückfall: ohne Bilddaten zeichnen Typen, Ort, Partikel und Hand-Dinge wie bisher', () => {
  const g = spiel({ art: false });
  const PS = g.PS, S = g.S, Z = api(g).zeichnen;
  for (const typ of Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === ID)) {
    const r = g.draw(typ);
    assert.ok(r.fillRect > 0 && r.drawImage === 0, typ + ': alte Zeichnung');
    assert.deepStrictEqual(r.missing, [], typ);
  }
  const view = { loc: ID, camX: 100, viewW: 400, H: 216, extra: 0 };
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, view);
  S.clock = 0.3; S.day = 16; S.time = 5;
  Z.backdropDyn(PS.Art, S, view);
  assert.ok(cc.counts.fillRect > 0 && cc.counts.drawImage === 0, 'Herbstblätter als Rechtecke');
  PS.R.particles[N('blatt')](PS.Art, { t: 0.3, seed: 0.4, color: null }, 50, 50);
  PS.R.items[N('zapfen')].draw(60, 60, 1);
  assert.strictEqual(cc.counts.drawImage, 0);
  assert.strictEqual(cc.counts.nan, 0);
});

test('Aktionen: Fundstück zum Korb bringen; Ausflug lässt kein Kind allein', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, A = api(g);
  const korb = stelle(g, 'sammelkorb', 430);
  const heim = PS.R.actions[N('heimbringen')];
  const kind = PS.Sim.findChar(S, 'kind');
  const ctx = { phase: 'tag', dl: 1, chars: S.chars, nearest: (c, pred) => S.objects.find((o) => PS.Loc.locId(o) === PS.Loc.locId(c) && pred(o)) || null };
  kind.item = null;
  assert.strictEqual(heim.plan(S, kind, ctx), null);
  kind.item = N('stock');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(heim.plan(S, kind, ctx))), { score: 30, target: korb.id });
  heim.done(S, kind, { obj: korb.id }, false);
  assert.ok(kind.item === null && korb.state.stock === 1);
  // Gruppen: Kind nur mit Erwachsenem; wer zurückbleibt, ist nie ein Kind allein
  const gk = A.gruppe(S, kind);
  assert.ok(gk && gk[0] === 'kind' && (gk.includes('mama') || gk.includes('papa')));
  assert.deepStrictEqual(Array.from(A.gruppe(S, PS.Sim.findChar(S, 'mama'))), ['mama', 'kind']);
  for (const c of S.chars) if (c.id !== 'kind') c.mode = 'use';
  assert.strictEqual(A.gruppe(S, kind), null, 'kein freier Erwachsener → kein Ausflug');
  // Ausflug: Mama nimmt das Kind mit; der Kern-Schalter „allein Ausflüge“ aus → kein Plan
  for (const c of S.chars) { c.mode = 'idle'; c.cmdT = 99; for (const n in c.needs) c.needs[n] = n === 'fun' ? 50 : 80; }
  const aus = PS.R.actions[N('ausflug')], mama = PS.Sim.findChar(S, 'mama');
  const p = aus.plan(S, mama, ctx);
  assert.ok(p && p.target.includes('mama') && p.target.includes('kind'), JSON.stringify(p));
  assert.strictEqual(PS.Settings.get(ID, 'ausfluege'), undefined, 'kein eigener Schalter');
  PS.Settings.set('kern', 'ausfluege', false);
  assert.strictEqual(aus.plan(S, mama, ctx), null);
  PS.Settings.set('kern', 'ausfluege', true);
  // Ausflugs-Takt des Kerns: gerade ist jemand losgegangen → kein Plan, statt dass die Reise abgelehnt wird
  S._kernAusflugT = PS.Sim.gameNow(S);
  assert.strictEqual(aus.plan(S, mama, ctx), null);
  delete S._kernAusflugT;
});

test('Heimgehen: Große nehmen jedes Kind ihres Zuhauses mit, auch wenn es gerade spielt; nie bleibt ein Kind im Wald', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const heim = PS.R.actions[N('heimgehen')];
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => PS.Sim.findChar(S, id));
  assert.ok(PS.Sim.travelGroup(S, ['mama', 'kind'], ID, { fromUser: true }));
  g.run(40);
  assert.ok(mama.loc === ID && kind.loc === ID && papa.loc !== ID);
  const sofa = S.objects.find((o) => o.type === N('waldsofa') && o.loc === ID);
  assert.ok(PS.Sim.Cmd.use(S, kind, sofa));
  g.run(3);
  assert.strictEqual(kind.mode, 'use', 'das Kind spielt gerade');
  const ctx = { dl: 0.6, phase: 'tag' };                       // bald Dämmerung: heim
  const p = heim.plan(S, mama, ctx);
  assert.deepStrictEqual(Array.from(p.ids), ['mama', 'kind'], 'Mama geht nicht allein');
  assert.deepStrictEqual(Array.from(heim.plan(S, kind, ctx).ids), ['kind', 'mama'], 'das Kind nimmt Mama mit');
  kind.mode = 'held';
  assert.strictEqual(heim.plan(S, mama, ctx), null, 'das Kind hält die Figur: warten');
  kind.mode = 'idle';
  assert.ok(heim.run(S, mama, p));
  for (let i = 0; i < 120 && (mama.loc !== 'zuhause' || kind.loc !== 'zuhause'); i++) {
    g.run(0.5);
    const da = S.chars.filter((c) => c.loc === ID && c.mode !== 'travel');
    assert.ok(!da.length || da.some((c) => c.stage !== 'kind'), 'Kind allein im Wald');
  }
  assert.ok(mama.loc === 'zuhause' && kind.loc === 'zuhause', 'zusammen daheim');
  g.check();
});

test('Spielstand: Unsinnsdaten werden gesäubert, hin und zurück', () => {
  const g = spiel();
  const san = g.PS.Packs.def(ID).save.sanitize;
  const leer = { besuche: 0, gesammelt: 0, gebastelt: 0, nuesse: 0, fund: 0, form: 0 };
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san(null))), leer);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san({ besuche: 'viel', gesammelt: -3, gebastelt: 2.7, fund: NaN, x: {} }))),
    Object.assign({}, leer, { gebastelt: 2 }));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san([1, 2]))), leer);
  g.roundtrip();
});

test('Ohne optionale Packs und mit Geld aus: alles gratis, Fundstücke haben einen Wert', () => {
  const g = spiel();
  const PS = g.PS;
  for (const id of ['wetter', 'basteln', 'gefuehle', 'geld']) assert.ok(!PS.Packs.has(id));
  assert.strictEqual(PS.Wallet.enabled(g.S), false);
  assert.strictEqual(PS.Wallet.canPay(g.S, PS.Wallet.price(N('waldsofa'))), true);
  assert.strictEqual(PS.Wallet.price(N('wegweiser')), 0);
  assert.strictEqual(PS.Wallet.value(g.S, N('zapfen')), 1);
});

test('Im echten Ort: Aufstellung, Ausflug planen, Spielstand mit Pack-Daten', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  assert.ok(S.objects.some((o) => o.id === N('eulenbaum') && o.loc === ID));
  const mama = PS.Sim.findChar(S, 'mama');
  S.clock = 0.3;
  for (const n in mama.needs) mama.needs[n] = n === 'fun' ? 50 : 80;
  assert.ok(g.rank(mama).some((p) => p.id === N('ausflug')));
  // Ausflug: Mama und Kind gehen zusammen hin und nach einer Weile zusammen heim
  const kind = PS.Sim.findChar(S, 'kind');
  assert.ok(PS.Sim.travelGroup(S, ['mama', 'kind'], ID, {}));
  g.run(40);
  assert.ok(mama.loc === ID && kind.loc === ID, 'im Wald');
  let heim = false;
  for (let i = 0; i < 60 && !heim; i++) { g.run(5); heim = PS.Loc.locId(mama) === 'zuhause' && PS.Loc.locId(kind) === 'zuhause'; }
  assert.ok(heim, 'wieder daheim');
  g.run(120).check();
  g.S.ext[ID].gesammelt = 5;
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext[ID].gesammelt, 5);
});
