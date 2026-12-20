// Tests für das Pack zoo (Zoo als neuer Ort) auf core-v2 (PS.API 2).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'zoo';
const T = (n) => ID + ':' + n;
const spiel = (seed) => H.game({ packs: [ID], seed: seed || 1 });
const probe = spiel();

test('Tierkarte: acht Bildziele im Tal und fünf auf dem Berg, nur die Kamera springt zum Tier', () => {
  const g = spiel(), { PS, S } = g;
  PS.view.loc = ID;
  const o = PS.Sim.findObj(S, T('karte')), c = PS.Sim.findChar(S, 'papa');
  const vorher = [c.loc, c.x];
  const panel = PS.UI.panel, open = panel.open;
  let tafel;
  panel.open = (spec) => { tafel = spec; return open.call(panel, spec); };
  PS.Sim.Cmd.tapObj(S, o, 47, 171);
  assert.ok(panel.isOpen(T('tierkarte')));
  const berge = tafel.tabs[1].items;
  assert.strictEqual(berge.length, 5);
  assert.strictEqual(berge[3].tap(S), true);
  assert.ok(PS.Sim.findObj(S, T('eisinsel')).state.trick > 0);
  assert.deepStrictEqual([c.loc, c.x], vorher);
  PS.Sim.Cmd.tapObj(S, o, 47, 171);
  const items = tafel.tabs[0].items;
  assert.strictEqual(items.length, 8);
  for (const it of items) {
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, H.VIEW);
    it.draw(PS.Art, 0, 0, 48, 44);
    assert.ok(cc.counts.drawImage > 0, it.id);
  }
  assert.strictEqual(items[3].tap(S), true);
  assert.strictEqual(o.state.bild, 3);
  assert.ok(PS.view.camX > 400 && PS.view.zoom >= 1.5);
  assert.ok(PS.Sim.findObj(S, T('pinguine')).state.trick > 0);
  assert.deepStrictEqual([c.loc, c.x], vorher);
  assert.ok(!panel.isOpen());
  PS.Sim._internal.beginUse(S, c, o.id, 0, false);
  assert.ok(!panel.isOpen(), 'kein Öffnen im autonomen Spiel');
  PS.emit('objectUseStart', { S, c, o, fromUser: true });
  assert.ok(panel.isOpen(T('tierkarte')));
});
const def = (g) => g.PS.Packs.def(ID);
const typ = (g, n) => g.PS.R.types[n];
const figur = (g, id) => g.PS.Sim.findChar(g.S, id);
const eigene = (g) => Object.keys(g.PS.R.types).filter((n) => n.indexOf(ID + ':') === 0);

// Objekt aufstellen (PS.World.addObject). Standard: Garten von zuhause.
function neu(g, type, x, extra, loc) {
  const o = g.PS.World.addObject(g.S, { type, loc: loc || 'zuhause', level: 0, x });
  Object.assign(o.state, extra || {});
  return o;
}
function tippen(g, o, mehr) {
  const r = g.PS.Loc.of(o).objRect(o);
  typ(g, o.type).tap(g.S, o, Object.assign({ cx: r.x + r.w / 2 }, r, mehr));
}
function ctx(g, c) {
  return { dl: g.PS.Cal.daylight(g.S), phase: g.PS.Cal.phase(g.S), objects: g.S.objects, chars: g.S.chars, pets: [],
    urgency: () => 0, nearest: () => null };
}

test('registriert sich: Ort, Typen mit draw und tap, Klänge, Posen, Hand-Dinge, Aufstellung', () => {
  const g = probe, PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.msg), []);
  const L = PS.R.locations[ID];
  assert.strictEqual(L.width, 760);
  assert.strictEqual(L.levels.length, 2);
  assert.ok(L.icon && L.icon.rows.length === 7);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(L.landing(900, 50))), { level: 0, x: 754 });
  const own = eigene(g);
  assert.ok(own.length >= 17, own.length + ' Typen');
  for (const n of own) {
    const t = PS.R.types[n];
    assert.strictEqual(typeof t.tap, 'function', n + ': tap');
    if (t.use) {
      for (const k of ['sfx', 'endSfx']) if (t.use[k]) assert.ok(PS.audio.has(t.use[k]), n + ': ' + t.use[k]);
      assert.ok(PS.R.poses[t.use.pose] || t.use.pose === 'sit', n + ': Pose ' + t.use.pose);
    }
  }
  for (const s of ['goat_bleat', 'elephant_toot', 'seal_bark', 'penguin_honk', 'monkey_ooh', 'flamingo_honk', 'kiosk_bell', 'water_spray']) {
    assert.ok(PS.audio.has(T(s)), s);
  }
  for (const e of PS.Packs.api(ID).EIS) assert.ok(PS.R.items[e.item], e.item);
  assert.ok(PS.R.items[T('futtertuete')]);
  const pl = PS.R.placements.filter((x) => x.pack === ID);
  assert.ok(pl.length >= 20);
  for (const p of pl) {
    assert.ok(PS.R.types[p.type], p.type);
    assert.strictEqual(p.loc, ID, p.id + ': nur im Zoo (kein fester Platz im Zuhause)');
    assert.ok(p.x >= 0 && p.x + PS.R.types[p.type].w <= L.width, p.id + ' passt in den Ort');
  }
  // kein eigener Ausflugsschalter (Kern-Schalter), kein Rad-Eintrag für den Ausflug
  assert.deepStrictEqual(Object.keys(def(g).ui.settings), ['robbenshow']);
  assert.ok(!def(g).actions[T('ausflug')].ring);
  // keine Raubtiere (Inhaltsregel)
  for (const n of own) assert.ok(!/loewe|tiger|baer|wolf|krokodil|schlange|hai/.test(n), n);
});

test('Panoramaweg: beide Steige, Wegrichtung und Füttern bei den Tieren auf der richtigen Ebene', () => {
  const g = spiel(), { PS, S } = g, L = PS.Loc.get(ID), api = PS.Packs.api(ID);
  assert.strictEqual(L.landing(300, 68).level, 1);
  assert.strictEqual(L.landing(80, 68).level, 0);
  assert.strictEqual(L.tapTarget(354, 150).level, 0);
  for (const [x, ziel, weg] of [[120, 198, 'almsteig'], [704, 615, 'eissteig']]) {
    assert.strictEqual(L.route(0, x, 1, ziel).find(p => p.kind === 'stairs').stair, T(weg));
  }
  const kind = figur(g, 'kind');
  Object.assign(kind, { loc: ID, level: 0, x: 104, y: 190, cmdT: 100 });
  kind.needs.fun = 20;
  assert.strictEqual(api.naechstesKleintier(S, kind, 198).level, 0);
  const giraffe = PS.Sim.findObj(S, T('akazie1'));
  assert.ok(PS.Sim.Cmd.use(S, kind, giraffe));
  for (let i=0; i<200 && kind.mode !== 'use'; i++) g.run(0.1);
  assert.strictEqual(kind.level, 1);
  assert.strictEqual(kind.use.objId, giraffe.id);
  assert.strictEqual(api.naechstesKleintier(S, kind, 198).level, 1);
  g.run(8);
  assert.ok(kind.needs.fun > 20);
  g.check();
});

test('Blätterkorb, Dusche und Fischeimer lösen passende Reaktionen auf der Terrasse aus', () => {
  const g = spiel(), { PS, S } = g;
  PS.UI.showLocation(ID, { instant: true });
  for (const [x, ids] of [[354, ['akazie1', 'akazie2']], [437, ['wasserfall']], [552, ['eisinsel']]]) {
    const e = { S, loc: ID, x, y: 76, handled: false };
    for (const id of ids) PS.Sim.findObj(S, T(id)).state.satt = 0.1;
    PS.emit('worldTapped', e);
    assert.ok(e.handled);
    for (const id of ids) {
      const state = PS.Sim.findObj(S, T(id)).state;
      assert.ok(state.trick > 0);
      if (id !== 'wasserfall') assert.strictEqual(state.satt, 1);
    }
  }
  assert.strictEqual(PS.Packs.api(ID).daten(S).gefuettert, 3);
  g.check();
});

test('V1-Spielstand erhält den Panoramaweg einmal und behält die Tiere im Tal', () => {
  const g = spiel(), save = JSON.parse(JSON.stringify(g.PS.Save.serialize(g.S)));
  save.packs.zoo = 1;
  save.objects = save.objects.filter(o => o.loc !== ID || o.level === 0);
  save.objects.find(o => o.id === T('giraffe')).state.satt = 0.5;
  const alt = H.game({ packs: [ID], save });
  const hase = alt.PS.Sim.findObj(alt.S, T('almhase'));
  assert.strictEqual(hase.state.hx, hase.x);
  const neu = alt.reload();
  assert.strictEqual(neu.S.objects.filter(o => o.id === T('panorama')).length, 1);
  assert.strictEqual(neu.PS.Sim.findObj(neu.S, T('giraffe')).state.satt, 0.5);
  neu.check();
});

test('Zeichnen: jedes Ding auch mit Kunststück, Show und Nacht im Budget, ohne Zufall; Ort und Nachtschein', () => {
  const g = spiel();
  for (const n of eigene(g)) {
    for (const st of [{}, { on: true }, { open: 1 }, { trick: 1, tv: 0, mampf: 1 }, { trick: 0.8, tv: 2 }, { show: 4 }, { trick: 1, tv: 1, zx: 3 }]) {
      for (const night of [false, true]) {
        const r = g.draw(n, { state: st, night });
        assert.strictEqual(r.nan, 0, n + ' NaN');
        assert.strictEqual(r.rngCalls, 0, n + ' Zufall');
        assert.ok(r.fillRect <= 80, n + ': ' + r.fillRect + ' Rechtecke');
      }
    }
  }
  // Kulisse, bewegte Kulisse und Nachtschein
  const PS = g.PS, L = PS.R.locations[ID], cc = PS.Debug.countingContext();
  const view = { loc: ID, camX: 0, viewW: 760, H: 216, extra: 0 };
  g.S.clock = 0.85;
  neu(g, T('laterne'), 300, { on: true }, ID);
  neu(g, T('kiosk'), 70, {}, ID);
  const r0 = PS.U.rngCalls();
  PS.Art.begin(cc, view);
  L.backdrop(PS.Art, g.S, view);
  const kulisse = cc.counts.fillRect;
  L.backdropDyn(PS.Art, g.S, view);
  cc.reset();
  for (const h of PS.R.render) if (PS.Packs.owner('render', h.id) === ID) h.draw(PS.Art, g.S, view);
  assert.ok(cc.counts.fillRect > 0 && cc.counts.fillRect <= 300, 'Nachtschein ' + cc.counts.fillRect);
  assert.strictEqual(PS.U.rngCalls(), r0);
  assert.ok(kulisse < 800, 'Kulisse ' + kulisse);
});

// HD-Sprites (plan/04 §5, §9): Bilder aus src/packs/47-zoo/art/*.json (Prüfstand: Schein-Bilder)
const ZUSTAENDE = [{}, { on: true }, { open: 1 }, { trick: 1, tv: 0, mampf: 1 }, { trick: 0.3, tv: 0 }, { trick: 0.8, tv: 2 },
  { trick: 1.2, tv: 1 }, { show: 4 }, { trick: 1, tv: 1, zx: 3 }, { zx: 5, dir: -1, variant: 1 }, { wiggle: 1, open: 1, sorte: 3, bild: 5 }];
const ZEITEN = [0, 0.37, 1.1, 2.9];
// Ziege und Kaninchen schauen in Laufrichtung: sprite liefert dann { name, flip, dx } (hd-int)
const OHNE_SPRITE = [];

test('HD: jeder Typ zeichnet über Bilder (drawImage), ohne fehlende Frames und ohne Rechteck-Rückfall', () => {
  const g = spiel(), PS = g.PS;
  assert.ok(PS.Sprites && PS.Sprites.has(T('giraffe.grund')), 'Bilddaten des Packs geladen');
  const ohne = [];
  for (const n of eigene(g)) {
    const t = typ(g, n);
    if (t.sprite == null) ohne.push(n);
    else assert.strictEqual(typeof t.draw, 'function', n + ': draw bleibt bis H3 als Rückfall');
    for (const st of ZUSTAENDE) {
      for (const night of [false, true]) {
        for (const time of ZEITEN) {
          g.S.time = time;
          const r = g.draw(n, { state: st, night });
          const wo = n + ' ' + JSON.stringify(st) + (night ? ' nachts' : '') + ' t=' + time;
          assert.deepStrictEqual([...r.missing], [], wo + ': fehlende Frames');
          assert.ok(r.drawImage >= 1, wo + ': kein Bild');
          // Code-Reste: Wasserwelle, Markisensaum, Mütze am Haken (je ≤ 2 Rechtecke)
          assert.ok(r.fillRect <= 2, wo + ': ' + r.fillRect + ' Rechtecke (Rückfall auf draw?)');
          assert.ok(r.fillRect + r.drawImage <= 12, wo + ': ' + (r.fillRect + r.drawImage) + ' Zeichenaufrufe');
          assert.strictEqual(r.rngCalls, 0, wo + ': Zufall');
          if (typeof t.sprite === 'function') {
            const o = { id: 'p', type: n, loc: 'zuhause', level: 0, x: 0, ext: {}, state: Object.assign({ on: false, open: 0, wiggle: 0 }, t.state || {}, st) };
            let name = t.sprite(o, g.S, night);
            if (name && typeof name === 'object') {
              assert.ok(name.flip === true && Number.isFinite(name.dx) && st.dir === -1, wo + ': gespiegelt nur bei dir < 0');
              name = name.name;
            }
            assert.ok(typeof name === 'string' && PS.Sprites.has(name), wo + ': sprite → ' + name);
          } else if (t.sprite != null) assert.ok(PS.Sprites.has(t.sprite), n + ': ' + t.sprite);
        }
      }
    }
  }
  assert.deepStrictEqual(ohne.sort(), OHNE_SPRITE);
  // Gespiegelt (über drawObject, kein eigenes draw mehr): Ziege und Kaninchen nach links enden an der rechten Kante
  // ihres Rechtecks (Rand für Halm und Umriss links, wie die alten Rechtecke); nach rechts beginnen sie bei x.
  for (const [n, bw, bh] of [[T('ziege'), 17, 17], [T('kaninchen'), 11, 15]]) {
    for (const dir of [1, -1]) {
      const cc = PS.Debug.countingContext({ log: true });
      PS.Art.begin(cc, H.VIEW);
      const z = { id: 'z', type: n, loc: 'zuhause', level: 0, x: 100, ext: {}, state: Object.assign({}, typ(g, n).state, { dir }) };
      const sd = PS.Sprites.draw, flips = [];
      PS.Sprites.draw = function (gg, nm, x, y, o) { flips.push(!!(o && o.flip)); return sd.apply(this, arguments); };
      try { PS.Art.drawObject(g.S, z, false); } finally { PS.Sprites.draw = sd; }
      const r = PS.Loc.of(z).objRect(z);
      assert.strictEqual(cc.log.length, 1, n + ' dir ' + dir);
      const [art, name, dx, dy, dw, dh] = cc.log[0].split(' ');
      assert.ok(art === 'I' && name.indexOf(n) === 0 && flips.length === 1 && flips[0] === dir < 0, cc.log[0]);
      assert.deepStrictEqual([+dx, +dy, +dw, +dh], [dir < 0 ? r.x + r.w - bw : r.x, r.y + r.h - bh, bw, bh], n + ' dir ' + dir);
    }
  }
  // Kaninchen im Arm: sprite sagt „bewusst nichts“ (die Pose zeichnet es)
  const k = { id: 'k', type: T('kaninchen'), loc: 'zuhause', level: 0, x: 100, ext: {}, state: Object.assign({}, typ(g, T('kaninchen')).state) };
  const arm = { mode: 'use', use: { objId: 'k' } };
  assert.strictEqual(typ(g, T('kaninchen')).sprite(k, Object.assign({}, g.S, { chars: [arm] }), false), false);
  // Affenbaum: die Krone (RAMPS.leaf) folgt den Laubfarben der Jahreszeit (spriteTheme, 42-render.js themePal)
  assert.strictEqual(typ(g, T('affen')).spriteTheme, true);
  assert.ok(PS.Theme.set(ID, { laub: '#e8a33c', laubDunkel: '#c47f2a', laubHell: '#f2c46a' }));
  try {
    const pal = PS.Render.themePal(T('affen.grund'));
    assert.ok(typeof pal === 'string' && pal, 'Herbstlaub färbt das Affenbild um: ' + pal);
  } finally { PS.Theme.clear(ID); }
});

test('HD: Ort, bewegte Kulisse, Partikel, Hand-Dinge, Kuschel-Kaninchen, Pflegerkleidung', () => {
  const g = spiel(), PS = g.PS, L = PS.R.locations[ID];
  // Ortsbild 2·760 × 528, Schmetterlinge als Bilder, Glitzern als Halbpixel-Rechteck
  assert.strictEqual(L.backdropSprite, 'ort.zoo');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(PS.Sprites.size('ort.zoo'))), { w: 1520, h: 528 });
  assert.strictEqual(typeof L.backdrop, 'function', 'backdrop bleibt bis H3 als Rückfall');
  g.S.clock = PS.Cal.at(g.S, 11, 0);
  const view = { loc: ID, camX: 0, viewW: 760, H: 216, extra: 0 };
  let cc = PS.Debug.countingContext({ sprites: true });
  const m0 = H.missingNow(PS);
  PS.Art.begin(cc, view);
  L.backdropDyn(PS.Art, g.S, view);
  assert.strictEqual(cc.counts.drawImage, 2, 'zwei Schmetterlinge');
  assert.strictEqual(cc.counts.fillRect, 7, 'Teich und Wasserfall glitzern');
  assert.ok(cc.sprites.some((n) => n.indexOf('ort.zoo.falter.') === 0), cc.sprites.join());
  // ganzes Bild im Zoo: Ortsbild direkt, keine fehlenden Frames
  cc = PS.Debug.countingContext({ sprites: true });
  PS.Render.frame(cc, g.S, view, { maxZ: PS.Z.PARTICLES });
  assert.ok(cc.sprites.includes('ort.zoo'), 'Ortsbild gezeichnet');
  // Partikel: Frame-Namen p.zoo:<name>, im Zoo gezeichnet als Bild
  for (const [k, v] of Object.entries(def(g).particles)) {
    assert.strictEqual(v, 'p.' + k);
    assert.ok(PS.Sprites.has(v), v);
    PS.Sim.puff(g.S, ID, k, 300, 150, 1, { vy: 0, g: 0, life: 5 });
  }
  cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, view);
  PS.Art.drawParticles(g.S, view);
  assert.ok(cc.counts.drawImage >= 10, 'Partikel als Bilder: ' + cc.counts.drawImage);
  assert.strictEqual(cc.counts.fillRect, 0);
  // Hand-Dinge: sprite item.zoo:… und draw zeichnet dasselbe Bild an die Hand
  for (const n of Object.keys(PS.R.items).filter((x) => x.indexOf(ID + ':') === 0)) {
    const it = PS.R.items[n];
    assert.strictEqual(it.sprite, 'item.' + n);
    cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, view);
    it.draw(50, 50, 1);
    assert.deepStrictEqual([cc.counts.drawImage, cc.counts.fillRect, [...cc.sprites]], [1, 0, ['item.' + n]], n);
  }
  // Kaninchen im Arm (Pose zoo:kuscheln): Bild am Handpunkt
  cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, view);
  PS.Packs.api(ID).haseImArm(40, 60, 1);
  assert.deepStrictEqual([...cc.sprites], ['pose.zoo:kuscheln.over.v1']);
  // Pflegerkleidung: Frames für alle Rumpf- und Kopfklassen, in denen sie vorkommt (für die Figuren-Ebenen)
  const weste = PS.R.charLayers.find((l) => l.id === T('weste')), muetze = PS.R.charLayers.find((l) => l.id === T('muetze'));
  for (const st of ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior']) {
    const m = PS.R.stages[st];
    const F = { bw: m.bw, bh: m.bh, hw: m.hw };
    assert.ok(PS.Sprites.has(weste.sprite(null, g.S, F)), st + ': ' + weste.sprite(null, g.S, F));
    assert.ok(PS.Sprites.has(muetze.sprite(null, g.S, F)), st + ': ' + muetze.sprite(null, g.S, F));
  }
  assert.deepStrictEqual([...H.missingSince(PS, m0)], []);
});

test('Antippen ohne Figur: jedes Ding reagiert sichtbar; Durchwechseln an Kiosk und Karte', () => {
  const g = spiel();
  for (const n of eigene(g)) {
    const o = neu(g, n, 420);
    const p0 = g.S.particles.length, v0 = o.state.sorte, b0 = o.state.bild, l0 = (g.S._later || []).length;
    tippen(g, o);
    const s = o.state;
    assert.ok(s.wiggle > 0 || s.open > 0 || s.on || s.trick > 0 || s.zx >= 0 || s.sorte !== v0 || s.bild !== b0 ||
      g.S.particles.length > p0 || (g.S._later || []).length > l0, n + ': keine Rückmeldung');
    g.PS.Sim.Cmd.tapObj(g.S, o);   // über den Kern: wirft nicht
  }
  const kiosk = neu(g, T('kiosk'), 300), folge = [];
  for (let i = 0; i < 5; i++) { tippen(g, kiosk); folge.push(kiosk.state.sorte); }
  assert.deepStrictEqual(folge, [1, 2, 3, 0, 1]);
  const g2 = spiel();
  const karte = neu(g2, T('karte'), 200);
  const elefant = neu(g2, T('elefant'), 260);
  tippen(g2, karte);   // Bildchen 1 = Elefant: der Elefant macht ein Kunststück
  assert.strictEqual(karte.state.bild, 1);
  assert.ok(elefant.state.trick > 0);
  typ(g2, T('karte')).use.end(g2.S, figur(g2, 'kind'), karte, false);   // r ohne cx: keine NaN-Partikel
  g2.check();
  // Tipp-Punkt (r.tx, sobald der Kern ihn liefert): genau das angetippte Tier
  const fl = neu(g2, T('flamingos'), 100);
  tippen(g2, fl, { tx: 100 + 31 });
  assert.strictEqual(fl.state.tv, 2);
  const rb = neu(g2, T('robben'), 300);
  tippen(g2, rb, { tx: 300 + 14 });
  assert.strictEqual(rb.state.tv, 2);
});

test('Benutzen über Cmd.use: Spaß, Sauberkeit (Rüsseldusche), Hunger (Eis) und Energie (Bank) steigen', () => {
  const faelle = [['ziege', 'kind', 'fun'], ['kaninchen', 'kind', 'fun'], ['giraffe', 'kind', 'fun'], ['elefant', 'kind', 'hygiene'],
    ['flamingos', 'kind', 'fun'], ['robben', 'mama', 'fun'], ['pinguine', 'kind', 'fun'], ['affen', 'kind', 'fun'],
    ['schildkroeten', 'kind', 'fun'], ['futterautomat', 'kind', 'fun'], ['karte', 'papa', 'fun'], ['kiosk', 'mama', 'hunger'],
    ['bank', 'papa', 'energy']];
  for (const [kurz, wer, need] of faelle) {
    const g = spiel(3);
    const o = neu(g, T(kurz), 430);
    const c = figur(g, wer);
    c.needs[need] = 20;
    assert.ok(g.PS.Sim.Cmd.use(g.S, c, o), kurz + ': Cmd.use');
    g.run(40);
    assert.ok(c.needs[need] > 35, kurz + ': ' + need + ' ' + c.needs[need].toFixed(1));
    g.check();
  }
});

test('Eis und Futter: sanft bezahlt, sonst geschenkt, nie negativ; mit Geld „aus“ gratis', () => {
  const g = spiel(), PS = g.PS, api = PS.Packs.api(ID);
  const kind = figur(g, 'kind'), kiosk = neu(g, T('kiosk'), 300, { sorte: 2 });
  kind.needs.hunger = 30;
  const r = api.eisGeben(g.S, kind, kiosk);
  assert.strictEqual(r.wie, 'gratis');                          // ohne geld (Geld „aus“)
  assert.strictEqual(r.item, api.EIS[2].item);
  assert.strictEqual(kiosk.state.sorte, 3);                         // nächste Sorte
  if (!r.inHand) assert.ok(kind.needs.hunger > 40);             // ohne Hand-Dinge gleich gegessen
  assert.strictEqual(g.S.ext[ID].eis, 1);
  // Geld an: genug → bezahlt; leer → geschenkt, nichts abgebucht
  let stand = 1;
  Object.assign(PS.Wallet, {
    enabled: () => true, canPay: (S, n) => stand >= n,
    pay: (S, n) => { if (stand < n) return false; stand -= n; return true; },
  });
  assert.strictEqual(api.bezahlen(g.S, 1, 'test'), 'bezahlt');
  assert.strictEqual(stand, 0);
  assert.strictEqual(api.bezahlen(g.S, 1, 'test'), 'geschenkt');
  assert.strictEqual(stand, 0);
  // Futter am Automaten: ohne Hand-Dinge füttert die Figur gleich die nächste Ziege
  const ziege = neu(g, T('ziege'), 330, { satt: 0.2 });
  const f = api.futterGeben(g.S, kind, neu(g, T('futterautomat'), 300));
  assert.strictEqual(f.wie, 'geschenkt');
  if (!f.inHand) assert.strictEqual(ziege.state.satt, 1);
  assert.ok(stand >= 0);
});

test('Füttern: Futtertüte auf die Ziege, Ereignis, Tiere werden langsam hungrig und morgens gefüttert', () => {
  const g = spiel(), PS = g.PS, api = PS.Packs.api(ID);
  const ziege = neu(g, T('ziege'), 330, { satt: 0.3 }), kind = figur(g, 'kind');
  const gemeldet = [];
  PS.on(T('gefuettert'), (e) => gemeldet.push(e.o.id));
  kind.item = api.FUTTER;
  assert.strictEqual(typ(g, T('ziege')).receive(g.S, ziege, figur(g, 'mama')), false);   // ohne Tüte: normal benutzen
  assert.ok(typ(g, T('ziege')).receive(g.S, ziege, kind));
  assert.strictEqual(ziege.state.satt, 1);
  assert.deepStrictEqual(gemeldet, [ziege.id]);
  assert.strictEqual(g.S.ext[ID].gefuettert, 1);
  for (let i = 0; i < 400; i++) def(g).tickSlow(g.S);
  assert.ok(ziege.state.satt < 0.7 && ziege.state.satt >= 0, 'satt ' + ziege.state.satt);
  def(g).on.dayStart({ S: g.S });
  assert.ok(ziege.state.satt >= 0.6);                             // über Nacht gefüttert: kein Tier hungert
  // Laternen: abends an, morgens aus
  const lat = neu(g, T('laterne'), 100);
  def(g).on.nightStart({ S: g.S });
  assert.strictEqual(lat.state.on, true);
  def(g).on.dayStart({ S: g.S });
  assert.strictEqual(lat.state.on, false);
});

test('Ziegen und Kaninchen laufen im Gehege, kehren heim, stehen still beim Streicheln', () => {
  const g = spiel(), t = typ(g, T('ziege'));
  const z = neu(g, T('ziege'), 460, { hx: 400 });
  let bewegt = 0;
  g.PS.on('objectMoved', (e) => { if (e.o === z) bewegt++; });
  def(g).tickSlow(g.S);                                            // zu weit weg → zurück nach hx
  assert.strictEqual(z.state.zx, 400);
  for (let i = 0; i < 200; i++) t.tick(g.S, z, 0.1);
  assert.ok(Math.abs(z.x - 400) <= 1, 'zurück: ' + z.x);
  assert.strictEqual(z.x, Math.round(z.x));                         // ganze Pixel
  assert.ok(bewegt >= 59, 'über PS.World.moveObject: ' + bewegt);   // andere Packs sehen das Laufen
  z.state.zx = 2000;                                                // Ziel hinter dem Rand: bleibt am Rand stehen
  for (let i = 0; i < 2000; i++) t.tick(g.S, z, 0.1);
  assert.strictEqual(z.x, g.PS.Loc.of(z).width - t.w);
  assert.strictEqual(z.state.zx, -1);
  z.x = 400;
  z.state.zx = 420;
  z.occ = ['kind', null];                                           // jemand streichelt: steht still
  for (let i = 0; i < 50; i++) t.tick(g.S, z, 0.1);
  assert.ok(Math.abs(z.x - 400) <= 1);
  z.occ = null;
  const k = neu(g, T('kaninchen'), 0, { hx: 5, zx: -40 });
  for (let i = 0; i < 50; i++) typ(g, T('kaninchen')).tick(g.S, k, 0.1);
  assert.ok(k.x >= 0, 'bleibt im Ort');
});

test('Pflegerrolle: Pflegerhaus setzt und nimmt Mütze, Pfleger füttern hungrige Tiere und machen die Show', () => {
  const g = spiel(), PS = g.PS, api = PS.Packs.api(ID), d = def(g);
  const haus = neu(g, T('pflegerhaus'), 300, {}, ID), mama = figur(g, 'mama'), kind = figur(g, 'kind');
  const rollen = [];
  PS.on(T('pfleger'), (e) => rollen.push(e.an));
  typ(g, T('pflegerhaus')).use.end(g.S, mama, haus, false);
  assert.ok(api.istPfleger(g.S, mama));
  const muetze = PS.R.charLayers.find((l) => l.id === T('muetze'));
  assert.ok(!muetze.when(mama));                                   // zu Hause nicht gezeigt, Rolle bleibt
  mama.loc = ID; kind.loc = ID;
  assert.ok(muetze.when(mama) && !muetze.when(kind));
  typ(g, T('pflegerhaus')).use.end(g.S, kind, haus, false);       // Kinder dürfen sie auch tragen
  typ(g, T('pflegerhaus')).use.end(g.S, kind, haus, false);       // und wieder ablegen
  assert.deepStrictEqual(rollen, [true, true, false]);
  // Fütterungsrunde: nur Pfleger, nur hungrige Tiere im Zoo
  mama.loc = ID; kind.loc = ID; figur(g, 'papa').loc = ID;
  g.S.clock = 0.3;
  const pinguine = neu(g, T('pinguine'), 600, { satt: 0.2 }, ID);
  neu(g, T('giraffe'), 320, { satt: 0.9 }, ID);
  const plan = d.actions[T('pflegen')].plan(g.S, mama, ctx(g, mama));
  assert.ok(plan && plan.target === pinguine.id);
  assert.strictEqual(d.actions[T('pflegen')].plan(g.S, figur(g, 'papa'), ctx(g, mama)), null);
  // Robbenshow um 11 Uhr (Becken aus der Aufstellung), dann klatschen die Kinder
  const robben = g.PS.Sim.findObj(g.S, T('robben'));
  g.S.clock = PS.Cal.at(g.S, 11, 15);
  const show = d.actions[T('robbenshow')].plan(g.S, mama, ctx(g, mama));
  assert.ok(show && show.target === robben.id && show.score > d.actions[T('robbenshow')].plan(g.S, figur(g, 'papa'), ctx(g)).score);
  assert.strictEqual(d.actions[T('zuschauen')].plan(g.S, kind, ctx(g)), null);
  api.showStarten(g.S, robben, mama, 9);
  assert.ok(d.actions[T('zuschauen')].plan(g.S, kind, ctx(g)).score >= 60);
  assert.strictEqual(d.actions[T('robbenshow')].plan(g.S, mama, ctx(g)), null);   // läuft schon / heute schon
  for (let i = 0; i < 100; i++) typ(g, T('robben')).tick(g.S, robben, 0.1);
  assert.strictEqual(robben.state.show, 0);
  assert.strictEqual(d.actions[T('robbenshow')].plan(g.S, mama, ctx(g)), null);   // um 11 nur einmal
  // Futtertüte in der Hand: zur nächsten Ziege
  const ziege = neu(g, T('ziege'), 690, {}, ID);
  kind.x = 700;
  kind.item = api.FUTTER;
  assert.strictEqual(d.actions[T('tiere_fuettern')].plan(g.S, kind, ctx(g)).target, ziege.id);
});

test('Ausflug: nur Erwachsene brechen auf, Kinder kommen mit; ob es los geht, entscheidet die Kern-Regel', () => {
  const g = spiel(4), PS = g.PS, api = PS.Packs.api(ID), aus = def(g).actions[T('ausflug')];
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => figur(g, id));
  assert.strictEqual(api.ausflugGruppe(g.S, kind), null);
  g.S.clock = PS.Cal.at(g.S, 10, 0);
  for (const c of g.S.chars) { c.cmdT = 99; c.mode = 'idle'; for (const n in c.needs) c.needs[n] = 60; }
  assert.deepStrictEqual(Array.from(api.ausflugGruppe(g.S, mama)), ['mama', 'kind']);
  assert.ok(aus.plan(g.S, mama, g.PS.Sim.Autonomy.context(g.S, mama)));
  // gerade ist ein anderer Ausflug losgegangen (Kern-Takt): nicht wählen, was die Reise dann ablehnt
  g.S._kernAusflugT = PS.Sim.gameNow(g.S);
  assert.strictEqual(aus.plan(g.S, mama, g.PS.Sim.Autonomy.context(g.S, mama)), null);
  delete g.S._kernAusflugT;
  kind.mode = 'use';                                               // Kind ist beschäftigt: Papa bleibt bei ihm
  assert.deepStrictEqual(Array.from(api.ausflugGruppe(g.S, mama)), ['mama']);
  assert.ok(aus.plan(g.S, mama, g.PS.Sim.Autonomy.context(g.S, mama)));
  papa.loc = ID;                                                   // Papa ist schon im Zoo: Kind bliebe allein zu Hause
  assert.strictEqual(aus.plan(g.S, mama, g.PS.Sim.Autonomy.context(g.S, mama)), null);
});

test('Ausflug in den Zoo und Autonomie über rank; Kern-Schalter aus: kein Ausflug', () => {
  const g = spiel(4), PS = g.PS;
  assert.ok(PS.Loc.get(ID));
  assert.ok(g.S.objects.some((o) => o.type === T('giraffe') && o.loc === ID), 'Aufstellung im Zoo');
  g.S.clock = PS.Cal.at(g.S, 10, 0);
  const mama = figur(g, 'mama');
  for (const n in mama.needs) mama.needs[n] = 60;
  assert.ok(g.rank(mama).some((p) => p.id === T('ausflug')));
  PS.Settings.set('kern', 'ausfluege', false);
  assert.ok(!g.rank(mama).some((p) => p.id === T('ausflug')));
  PS.Settings.set('kern', 'ausfluege', true);
  assert.ok(PS.Sim.Autonomy.runAction(g.S, mama, T('ausflug'), null, { fromUser: true }));
  g.run(30);
  assert.strictEqual(mama.loc, ID);
  // nach dem Besuch heim (kern:heimweg greift ohne c.home nicht), solange das Kind nicht im Zoo zuschaut
  const heim = def(g).actions[T('heimgehen')], cx = g.PS.Sim.Autonomy.context(g.S, mama);
  mama.ext[ID].seit = PS.Sim.gameNow(g.S) - 10;
  g.S._viewLoc = 'zuhause';
  assert.strictEqual(heim.plan(g.S, mama, cx), null);
  mama.ext[ID].seit -= PS.Packs.def(ID).tune.besuchDauer;
  g.S._viewLoc = ID;
  assert.strictEqual(heim.plan(g.S, mama, cx), null);                 // das Kind schaut zu: bis zum Abend
  g.S._viewLoc = 'zuhause';
  assert.deepStrictEqual(Array.from(heim.plan(g.S, mama, cx).target), ['mama']);
  assert.ok(PS.Sim.Autonomy.runAction(g.S, mama, T('heimgehen')));
  g.run(30);
  assert.strictEqual(PS.Loc.locId(mama), 'zuhause');
  g.check();
});

test('Spielstand: Unsinn wird gesäubert; hin und zurück; ohne Pack und wieder mit', () => {
  const g = spiel(), san = def(g).save.sanitize;
  const leer = { eisSorte: 0, eis: 0, futter: 0, gefuettert: 0, shows: 0, showTag: -1, showMal: 0 };
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san(null))), leer);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san({ eis: 'viel', eisSorte: 99, futter: -3, shows: Infinity, showTag: NaN, showMal: 7 }))),
    Object.assign({}, leer, { eisSorte: 3, showMal: 2 }));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san([1, 2]))), leer);
  g.run(20);
  g.roundtrip();
  g.S.ext[ID].gefuettert = 7;
  const ohne = g.reload({ exclude: [ID] });
  assert.ok(ohne.S.orphans.objects.some((x) => x.type === T('giraffe')));
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext[ID].gefuettert, 7);
});
