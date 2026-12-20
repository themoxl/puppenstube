// Tests für das Pack schwimmbad (Hallenbad als neuer Ort, Kern-API 2).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'schwimmbad';
const T = (n) => ID + ':' + n;
const spiel = (seed) => H.game({ packs: [ID], seed: seed || 1 });
const probe = spiel();

test('Zwei lange Bahnen für acht Schwimmer mit eigener Trefferfläche und Tauchspiel', () => {
  const g = spiel(13), { PS, S } = g;
  PS.UI.showLocation(ID, { instant: true });
  const o = PS.Sim.findObj(S, T('becken')), t = PS.R.types[o.type], fy = PS.Loc.of(o).floorY(0);
  const bild = PS.Sprites.size(o.type);
  assert.ok(t.w >= 240 && bild.w === 2 * t.w && bild.h >= 120);
  assert.strictEqual(t.use.slots.length, 8);
  const familie = ['mama', 'papa', 'kind'].map(id => PS.Sim.findChar(S, id));
  for (const stage of ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior']) {
    familie.push(PS.Life.spawn(S, { stage }, { loc: ID, level: 0, x: o.x }));
  }
  familie.forEach((c, i) => {
    c.loc = ID; c.level = 0; c.y = fy; c.x = o.x + t.use.slots[i];
    assert.ok(PS.Sim.Cmd.use(S, c, o));
  });
  g.run(1.5);
  const x = familie.map(c => c.x);
  assert.strictEqual(new Set(familie.map(c => c.y)).size, 2);
  const r = g.draw('state', { view: { loc: ID, camX: 210, viewW: 352 } });
  assert.strictEqual(r.nan, 0);
  for (const c of familie) {
    assert.strictEqual(c.use.objId, o.id);
    assert.ok(c.ext.schwimmbad.an && c.x > o.x && c.x < o.x + t.w);
    assert.strictEqual(PS.UI.hitWorld(c.x, c.y - 10).e, c);
  }
  g.run(3);
  assert.strictEqual(o.state.ringe, 0);
  familie.forEach((c, i) => assert.ok(Math.abs(c.x - x[i]) > 34));
  g.run(8);
  assert.ok(!o.occ.some(Boolean));
  for (const c of familie) assert.ok(!c.use && c.y === fy);
  g.check();
});

test('Altes Hallenbad lädt mit Wellenbecken und Sprungbrett nebeneinander, individuelle Liegen bleiben', () => {
  const g = spiel(7), o = id => g.PS.Sim.findObj(g.S, T(id));
  for (const [id, x] of Object.entries({ hochstuhl: 394, wellenbecken: 416, sprungbrett: 416, liege1: 530, liege2: 104 })) o(id).x = x;
  o('becken').state.ringe = 5;
  delete g.S.ext.schwimmbad.bahnen;
  const neu = g.reload(), n = id => neu.PS.Sim.findObj(neu.S, T(id));
  assert.strictEqual(n('becken').state.ringe, 5);
  assert.ok(n('becken').x + typ(neu, T('becken')).w <= n('hochstuhl').x);
  assert.strictEqual(n('wellenbecken').x, n('sprungbrett').x);
  assert.ok(n('liege1').x >= n('wellenbecken').x + typ(neu, T('wellenbecken')).w);
  assert.strictEqual(n('liege2').x, 104);
  n('liege1').x = 530;
  neu.roundtrip();
});

test('Sprungbrett am Wellenbecken: Anlauf, Sprungbogen, Platsch und Schwimmflügel', () => {
  const g = spiel(42), { PS, S } = g;
  PS.view.loc = ID;
  const o = PS.Sim.findObj(S, T('sprungbrett')), c = PS.Sim.findChar(S, 'kind');
  const fy = PS.Loc.of(o).floorY(0);
  assert.ok(fy < 170);
  assert.strictEqual(PS.UI.hitWorld(o.x + 23, fy - 18).e, o);
  assert.strictEqual(PS.UI.hitWorld(o.x + 23, fy + 25).e.type, T('wellenbecken'));
  c.loc = ID;
  PS.Sim._internal.beginUse(S, c, o.id, 0, true);
  assert.ok(PS.Packs.api(ID).braucht(c) && c.ext.schwimmbad.an);
  const schritt = (t) => {
    c.use.t = t;
    PS.R.types[o.type].use.tick(S, c, o, 0);
  };
  schritt(1.55);
  assert.ok(o.state.wiggle > 0 && c.x > o.x + 20);
  schritt(2.07);
  assert.ok(c.y < fy - 30 && c.x > o.x + 28);
  schritt(2.8);
  assert.ok(c.use.gelandet && c.y > fy);
  g.run(1.6);
  assert.strictEqual(c.y, fy);
  g.check();
});
const def = (g) => g.PS.Packs.def(ID);
const api = (g) => g.PS.Packs.api(ID);
const typ = (g, n) => g.PS.R.types[n];
const figur = (g, id) => g.PS.Sim.findChar(g.S, id);
const eigene = (g) => Object.keys(g.PS.R.types).filter((n) => n.indexOf(ID + ':') === 0);

// Objekt aufstellen (Standard: Garten von zuhause)
function neu(g, type, x, extra, loc) {
  const o = g.PS.World.addObject(g.S, { type, loc: loc || 'zuhause', level: 0, x });
  assert.ok(o, type + ' aufgestellt');
  Object.assign(o.state, extra || {});
  return o;
}
function tippen(g, o) {
  const r = g.PS.Loc.of(o).objRect(o);
  typ(g, o.type).tap(g.S, o, Object.assign({ cx: r.x + r.w / 2 }, r));
}
const ctx = (g) => ({ dl: g.PS.Cal.daylight(g.S), phase: g.PS.Cal.phase(g.S), objects: g.S.objects, chars: g.S.chars, pets: [],
  urgency: () => 0, nearest: () => null });

test('registriert sich: Ort, Typen mit tap, Klänge, Posen, Hand-Dinge, Badezeug, Aufstellung', () => {
  const g = probe, PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.msg), []);
  const L = PS.R.locations[ID];
  assert.strictEqual(L.width, 780);
  assert.strictEqual(L.sky, false);
  assert.ok(L.icon && L.icon.rows.length === 7 && L.icon.rows.every((r) => r.length === 7));
  const own = eigene(g);
  assert.ok(own.length >= 13, own.length + ' Typen');
  for (const n of own) {
    const t = PS.R.types[n];
    assert.strictEqual(typeof t.tap, 'function', n + ': tap');
    if (t.use) {
      for (const k of ['sfx', 'endSfx']) if (t.use[k]) assert.ok(PS.audio.has(t.use[k]), n + ': ' + t.use[k]);
      assert.ok(PS.R.poses[t.use.pose] || t.use.pose === 'sit', n + ': Pose ' + t.use.pose);
      assert.ok(t.use.stages.indexOf('baby') < 0, n + ': kein Baby im Wasser');
    }
  }
  for (const s of ['slide_whoosh', 'big_splash', 'wave_swoosh', 'ring_ding', 'whistle_soft', 'shower_rain', 'kiosk_bell', 'elephant_toot']) {
    assert.ok(PS.audio.has(T(s)), s);
  }
  for (const k of api(g).KIOSK) assert.ok(PS.R.items[k.item], k.item);
  assert.deepStrictEqual(Array.from(PS.R.charLayers.filter((l) => l.id.indexOf(ID) === 0), (l) => l.z), ['beine', 'koerper', 'arme']);
  const pl = PS.R.placements.filter((x) => x.pack === ID);
  assert.ok(pl.length >= 17);
  for (const p of pl) {
    assert.strictEqual(p.loc, ID, p.id + ': nur im Bad (Belegungsplan: kein Platz im Zuhause)');
    assert.ok(p.x >= 0 && p.x + PS.R.types[p.type].w <= L.width, p.id + ' passt in den Ort');
  }
  assert.strictEqual(PS.R.actions[T('ausflug')].ring, undefined);               // Ausflüge nicht im Rad
  assert.deepStrictEqual(Object.keys(def(g).ui.settings), ['wellen']);          // Ausflüge: Kern-Schalter
});

test('Zeichnen: Dinge in allen Zuständen und nachts, Kulisse, Nacht, Glanz, Badezeug: Budget, ohne Zufall', () => {
  const g = spiel(), PS = g.PS;
  for (const n of eigene(g)) {
    for (const st of [{}, { on: true }, { open: 1 }, { open: 0.6, schild: 2.5, farbe: 9, variant: 7 }, { welle: 5, wiggle: 1, ringe: 0 }, { ringe: 13 }]) {
      for (const night of [false, true]) {
        const r = g.draw(n, { state: st, night });
        assert.strictEqual(r.nan, 0, n + ' NaN');
        assert.strictEqual(r.rngCalls, 0, n + ' Zufall');
        assert.ok(r.fillRect <= 80, n + ': ' + r.fillRect + ' Rechtecke');
      }
    }
  }
  const L = PS.R.locations[ID], cc = PS.Debug.countingContext();
  const view = { loc: ID, camX: 0, viewW: 640, H: 216, extra: 48 };
  g.S.clock = 0.85;
  neu(g, T('lampe'), 300, { on: true }, ID);
  neu(g, T('becken'), 200, {}, ID);
  const r0 = PS.U.rngCalls();
  PS.Art.begin(cc, view);
  L.backdrop(PS.Art, g.S, view);
  assert.ok(cc.counts.fillRect < 900, 'Kulisse ' + cc.counts.fillRect);
  cc.reset();
  L.backdropDyn(PS.Art, g.S, view);
  L.night(PS.Art, g.S, view, 0.8);
  for (const h of PS.R.render) if (PS.Packs.owner('render', h.id) === ID) h.draw(PS.Art, g.S, view);
  assert.ok(cc.counts.fillRect > 0 && cc.counts.fillRect <= 300, 'bewegt + Nacht + Glanz ' + cc.counts.fillRect);
  // Badezeug auf einem Rahmen wie aus der Figuren-Pipeline (alle Arm-Stellungen, sitzend und stehend)
  const kind = figur(g, 'kind');
  api(g).badezeugAn(g.S, kind, 2, true);
  cc.reset();
  for (const [armL, armR, sitting] of [[0, 0, false], [1, 0, false], [1, 1, true]]) {
    const F = { x: 100, y: 190, bx: 97, bw: 7, bh: 5, lh: 4, hw: 9, hh: 8, legTop: 186, bodyTop: 181, headTop: 174, armL, armR, sitting,
      legA: -1, legB: 0, look: kind.look, out: { shirt: '#ff0000', pants: '#00ff00', style: 'dress' } };
    for (const l of PS.R.charLayers) if (l.id.indexOf(ID) === 0 && l.when(kind)) l.draw(g.S, kind, F);
  }
  assert.ok(cc.counts.fillRect > 0 && cc.counts.fillRect <= 60 * 3, 'Badezeug ' + cc.counts.fillRect);
  // Sicherheitsnetz: ein Kind im Wasser ohne Badezeug-Daten zeigt trotzdem Schwimmflügel
  api(g).badezeugAus(g.S, kind, true);
  cc.reset();
  PS.R.poses[T('schwimmen')].overlay(g.S, kind, { bx: 97, bw: 7, bh: 5, bodyTop: 181, armL: 1, armR: 0 });
  assert.strictEqual(cc.counts.fillRect + cc.counts.drawImage, 2, 'zwei Schwimmflügel (HD-Bild: drawImage)');
  assert.strictEqual(cc.counts.nan, 0);
  assert.strictEqual(PS.U.rngCalls(), r0);
});

// HD-Sprites (plan/04 §5, §9): jeder Typ über sprite, Teile im overlay, Ortsbild, Partikel, Hand-Dinge, Posen
const ZUSTAENDE = [{}, { on: true }, { open: 1 }, { open: 0.6, schild: 2.5, farbe: 9, variant: 7 }, { welle: 5, wiggle: 1, ringe: 0 },
  { ringe: 13 }, { wiggle: 1 }, { welle: 0.5 }, { variant: 1, open: 1.5, farbe: 5 }, { variant: 2 }, { schild: 1 }, { schild: 3, open: 1 },
  { variant: -1, farbe: -1, schild: -1 }];
for (let variant = 0; variant < 3; variant++) {            // Kabinen und Liegen: Farbe × Badezeug × zu/offen/besetzt
  for (let farbe = 0; farbe < 6; farbe++) for (const open of [0, 1.2]) for (const besetzt of [false, true]) ZUSTAENDE.push({ variant, farbe, open, besetzt });
}
const ZEITEN = [0, 0.1, 0.2, 0.3, 0.37, 0.5, 1.1, 2.9, 7.3];   // trifft jeden Frame der Animationen (90 bzw. 160 ms)

test('HD: jeder Typ zeichnet über sprite ohne fehlende Frames, alle Zustandsbilder und Teile werden erreicht', () => {
  const g = spiel(), PS = g.PS;
  assert.ok(PS.Sprites && PS.Sprites.has('ort.schwimmbad'), 'Bilddaten des Packs geladen');
  const erreicht = new Set();
  for (const n of eigene(g)) {
    const t = typ(g, n);
    assert.ok(t.sprite && typeof t.draw === 'function', n + ': sprite und (bis H3) draw als Rückfall');
    for (const st0 of ZUSTAENDE) {
      for (const night of [false, true]) {
        for (const time of ZEITEN) {
          g.S.time = time;
          const st = Object.assign({}, st0);
          delete st.besetzt;
          const o = { id: 'probe', type: n, loc: 'zuhause', level: 0, x: 100, ext: {}, occ: st0.besetzt ? ['kind'] : [],
            state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0.5 }, t.state || {}, st) };
          const name = typeof t.sprite === 'function' ? t.sprite(o, g.S, night) : t.sprite;
          assert.ok(typeof name === 'string' && PS.Sprites.has(name), n + ': Frame ' + name + ' fehlt (' + JSON.stringify(st0) + ')');
          const cc = PS.Debug.countingContext({ sprites: true });
          const m0 = H.missingNow(PS), r0 = PS.U.rngCalls();
          PS.Art.begin(cc, H.VIEW);
          PS.Art.drawObject(g.S, o, night);
          assert.deepStrictEqual(H.missingSince(PS, m0), [], n + ': fehlende Frames ' + JSON.stringify(st0));
          assert.strictEqual(PS.U.rngCalls(), r0, n + ': Zufall');
          assert.strictEqual(cc.counts.nan, 0, n + ': NaN');
          assert.strictEqual(cc.sprites[0], name, n + ': zuerst das Bild des Typs');
          assert.ok(cc.counts.fillRect <= 4, n + ': ' + cc.counts.fillRect + ' Rechtecke neben dem Bild');
          assert.ok(cc.counts.fillRect + cc.counts.drawImage <= 12, n + ': ' + (cc.counts.fillRect + cc.counts.drawImage) + ' Zeichenaufrufe');
          for (const s of cc.sprites) erreicht.add(s);
        }
      }
    }
    // Harness-Protokoll (Vertrag 11): aus/an/offen ohne fehlende Frames, nur Bilder
    const r = g.draw(n);
    assert.deepStrictEqual(r.missing, [], n);
    assert.ok(r.drawImage >= 1 && r.sprites.length >= 1, n + ': über sprite gezeichnet');
  }
  // Lampenschein (Render-Haken glanz, HD-Fix glow): die Schein-Scheiben unter einer brennenden Lampe bei Nacht
  g.S.clock = 0.85;
  g.S.objects.find((o) => o.type === T('lampe') && o.loc === ID).state.on = true;
  const cg = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cg, { loc: ID, camX: 0, viewW: 640, H: 216, extra: 0 });
  PS.R.render.find((h) => h.id === T('glanz')).draw(PS.Art, g.S, {});
  for (const s of cg.sprites) erreicht.add(s);
  // Jedes Objektbild des Packs (Typen und ihre Teile) wird von einem Zustand erreicht
  const offen = PS.Sprites.names(ID + ':').filter((f) => !erreicht.has(f));
  assert.deepStrictEqual(Array.from(offen), [], 'nie gezeichnete Frames');
});

test('HD: Ortsbild, bewegte Kulisse Tag/Nacht, Partikel, Hand-Dinge, Posen-Zusätze, Badezeug-Namen; ohne Bilder wie bisher', () => {
  const g = spiel(), PS = g.PS, L = PS.R.locations[ID];
  assert.strictEqual(L.backdropSprite, 'ort.schwimmbad');
  const sz = PS.Sprites.size('ort.schwimmbad');
  assert.deepStrictEqual([sz.w, sz.h], [2 * L.width, 2 * PS.MAX_H]);
  const names = (log) => log.filter((l) => l[0] === 'I').map((l) => l.split(' ')[1]);
  const view = { loc: ID, camX: 0, viewW: 640, H: 216, extra: 0 };
  for (const [clock, teile] of [[0.5, ['ort.schwimmbad.wolke', 'ort.schwimmbad.fenster.sprossen']],
    [0.95, ['ort.schwimmbad.oberlicht.nacht', 'ort.schwimmbad.fenster.nacht.0', 'ort.schwimmbad.fenster.nacht.3']]]) {
    g.S.clock = clock;
    const m0 = H.missingNow(PS);
    const r = g.draw('state', { view, log: true });
    const n = names(r.log);
    assert.ok(n.includes('ort.schwimmbad'), 'Ortsbild gezeichnet');
    for (const t of teile) assert.ok(n.includes(t), t + ' bei clock ' + clock);
    assert.deepStrictEqual(H.missingSince(PS, m0), []);
    assert.strictEqual(r.nan, 0);
    assert.strictEqual(r.rngCalls, 0);
  }
  // backdropDyn mit Bild: nur noch Teile + Wasserlicht (statt rund 80 Rechtecke)
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, view);
  g.S.clock = 0.5;
  L.backdropDyn(PS.Art, g.S, view);
  assert.strictEqual(cc.counts.fillRect, 8, 'Wasserlicht');
  assert.strictEqual(cc.counts.drawImage, 10, 'Wolken und Fensterkreuze');
  // Partikel: Tropfen und Spritzer als Frame-Namen, Ring nach Farbe
  const P = PS.R.particles;
  for (const k of ['tropfen', 'spritzer']) assert.ok(PS.Sprites.has(P[T(k)]), k);
  for (const col of api(g).RINGE.concat([null])) {
    const c2 = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(c2, view);
    PS.Art.drawParticles({ particles: [{ kind: T('ring'), x: 50.3, y: 60.7, vx: 0, vy: 0, t: 0.1, life: 1, color: col, g: 0, floor: null, loc: ID }] }, view);
    assert.strictEqual(c2.counts.fillRect, 0);
    assert.deepStrictEqual(Array.from(c2.sprites), ['p.' + T('ring') + '.' + Math.max(0, api(g).RINGE.indexOf(col))]);
  }
  // Hand-Dinge: Bild mit Handpunkt (hd/figuren zeichnet es), draw bleibt
  for (const k of api(g).KIOSK) {
    const it = PS.R.items[k.item];
    assert.strictEqual(it.sprite, 'item.' + k.item);
    assert.ok(PS.Sprites.has(it.sprite) && typeof it.draw === 'function', k.item);
  }
  // Posen-Zusätze: Handtuch je Rumpfklasse; Badezeug-Namen für hd/figuren je Klasse vorhanden
  const kind = figur(g, 'kind');
  for (const [bw, bh] of [[6, 3], [6, 4], [7, 5], [8, 7], [8, 8]]) {
    const c3 = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(c3, view);
    PS.R.poses[T('abtrocknen')].overlay(g.S, kind, { bx: 97, bw, bh, bodyTop: 181 });
    assert.deepStrictEqual([c3.counts.fillRect, Array.from(c3.sprites)], [0, ['pose.' + T('abtrocknen') + '.over.b' + bw + 'x' + bh]]);
    for (const [armL, armR, style] of [[0, 1, 'shirt'], [1, 0, 'dress']]) {
      const f = api(g).badeFrames(kind, { bw, bh, armL, armR, out: { style } });
      for (const n of [f.rumpf, f.armL, f.armR]) assert.ok(PS.Sprites.has(n), n);
    }
  }
  // Ohne Bilddaten (Mischbetrieb): alte Zeichnung, nichts fehlt
  const alt = H.game({ packs: [ID], seed: 1, art: false });
  for (const n of eigene(alt)) {
    const r = alt.draw(n);
    assert.ok(r.fillRect > 0 && r.drawImage === 0, n + ': alte draw-Funktion');
  }
  const c4 = alt.PS.Debug.countingContext();
  alt.PS.Art.begin(c4, view);
  alt.PS.R.locations[ID].backdropDyn(alt.PS.Art, alt.S, view);
  assert.ok(c4.counts.fillRect > 40 && c4.counts.drawImage === 0, 'bewegte Kulisse ohne Bild: Rechtecke');
});

test('Antippen ohne Figur: jedes Ding reagiert; Durchwechseln an Kiosk und Kabine; Ringe zurück ins Becken', () => {
  const g = spiel();
  for (const n of eigene(g)) {
    const o = neu(g, n, 200);
    const p0 = g.S.particles.length, s0 = JSON.stringify(o.state), l0 = (g.S._later || []).length;
    tippen(g, o);
    assert.ok(JSON.stringify(o.state) !== s0 || g.S.particles.length > p0 || (g.S._later || []).length > l0, n + ': keine Rückmeldung');
    g.PS.Sim.Cmd.tapObj(g.S, o);   // über den Kern: wirft nicht
  }
  const kiosk = neu(g, T('kiosk'), 300), folge = [];
  for (let i = 0; i < 5; i++) { tippen(g, kiosk); folge.push(kiosk.state.schild); }
  assert.deepStrictEqual(folge, [1, 2, 3, 0, 1]);
  const kabine = neu(g, T('kabine'), 300, { farbe: 5 });
  tippen(g, kabine);
  assert.strictEqual(kabine.state.farbe, 0);
  const becken = neu(g, T('becken'), 240, { ringe: 0 });
  tippen(g, becken);
  assert.strictEqual(becken.state.ringe, api(g).ALLE_RINGE);
  tippen(g, becken);                                   // jetzt: Wasserball hüpft, Ringe bleiben
  assert.ok(becken.state.wiggle > 0);
  assert.strictEqual(becken.state.ringe, api(g).ALLE_RINGE);
});

test('Treffer: das Wasser unter der Bodenlinie gehört zum Becken (type.hit), Lampen hängen an der Decke', () => {
  const g = spiel(), PS = g.PS, V = PS.view, vorher = V.loc;
  V.loc = ID;
  try {
    for (const [kurz, x, y] of [['planschbecken', 190, 199], ['becken', 320, 207], ['becken', 470, 207],
      ['wellenbecken', 598, 207], ['becken', 320, 186]]) {
      const tg = PS.UI.hitWorld(x, y);
      assert.strictEqual(tg.kind, 'obj', kurz + ' bei ' + x + ',' + y);
      assert.strictEqual(tg.e.id, T(kurz));
    }
    assert.notStrictEqual(PS.UI.hitWorld(320, 214).kind, 'obj');                // darunter: Boden
  } finally { V.loc = vorher; }
  assert.ok(!PS.R.locations[ID].hotspots || !PS.R.locations[ID].hotspots.length, 'keine Hotspot-Behelfe mehr');
  const lampe = PS.Sim.findObj(g.S, T('lampe1'));
  assert.strictEqual(PS.Loc.of(lampe).objRect(lampe).y, PS.R.locations[ID].levels[0].ceilY);
});

test('Benutzen über Cmd.use: Schwimmen, Planschen, Dusche, Kiosk, Hochstuhl, Liege füllen Bedürfnisse', () => {
  const faelle = [['becken', 'kind', 'fun', 200], ['planschbecken', 'kind', 'fun', 300], ['wellenbecken', 'kind', 'fun', 250],
    ['elefant', 'kind', 'fun', 300], ['rutsche', 'kind', 'fun', 300], ['dusche', 'mama', 'hygiene', 420],
    ['kiosk', 'papa', 'hunger', 420], ['hochstuhl', 'mama', 'energy', 420], ['liege', 'papa', 'energy', 420]];
  for (const [kurz, wer, need, x] of faelle) {
    const g = spiel(3);
    const o = neu(g, T(kurz), x);
    const c = figur(g, wer);
    c.needs[need] = 20;
    assert.ok(g.PS.Sim.Cmd.use(g.S, c, o), kurz + ': Cmd.use');
    g.run(40);
    assert.ok(c.needs[need] > 30, kurz + ': ' + need + ' ' + c.needs[need].toFixed(1));
    g.check();
  }
});

test('Rutsche (QA HD): beim Klettern liegt die Figur vor Leiter und Plattform, Blase und Herz wandern mit', () => {
  const g = spiel(3), PS = g.PS, a = api(g);
  const o = neu(g, T('rutsche'), 300), t = typ(g, o.type), c = figur(g, 'kind');
  const fy = PS.Loc.of(o).floorY(0);
  PS.Sim._internal.beginUse(g.S, c, o.id, 0, true);
  assert.strictEqual(c.mode, 'use');
  assert.strictEqual(PS.Sim.poseName(c), T('rutschen'));
  const figurBilder = (k) => {
    c.use.t = k;
    t.use.tick(g.S, c, o, 0);
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, H.VIEW);
    PS.Art.drawObject(g.S, o, false);
    assert.strictEqual(cc.sprites[0], T('rutsche'), 'zuerst das Bild der Rutsche');
    return cc.sprites.filter((s) => s.indexOf('fig.') === 0).length;
  };
  // Klettern (k < 1,2) und oben stehen (bis 1,5): Figur noch einmal vor dem Bild, (c.x, c.y) = Fußpunkt der Pose
  for (const k of [0.3, 0.9, 1.3]) {
    assert.ok(figurBilder(k) > 0, k + ': Figur vor Leiter und Plattform');
    const an = a.rutschAnchor(g.S, c, o);
    assert.deepStrictEqual([c.x, c.y], [an.x, an.y], k + ': Blase und Herz hängen am Fußpunkt');
    assert.ok(c.y < fy - 10, k + ': oben an der Leiter');
  }
  assert.strictEqual(c.y, fy - t.h + 4, 'oben steht sie auf der Plattform');
  // Rutschen und Platschen: hinter Röhre und Wasser (nur die Pose mit behind), Blase wandert mit
  for (const k of [1.8, 2.8]) {
    assert.strictEqual(figurBilder(k), 0, k + ': keine zweite Figur');
    const an = a.rutschAnchor(g.S, c, o);
    assert.deepStrictEqual([c.x, c.y], [an.x, an.y], k);
  }
  assert.ok(c.x > o.x + t.w && c.y > fy, 'im Becken');
  // Ende: wieder auf dem Boden
  g.run(30);
  assert.notStrictEqual(c.mode, 'use');
  assert.strictEqual(c.y, PS.Loc.of(c).floorY(c.level));
  g.check();
});

test('Badezeug: Kabine zieht an und aus, Wasser zieht von selbst an, Kinder immer mit Schwimmflügeln', () => {
  const g = spiel(), PS = g.PS, a = api(g);
  const kabine = neu(g, T('kabine'), 300, { farbe: 4 }), kind = figur(g, 'kind'), mama = figur(g, 'mama');
  const meldungen = [];
  PS.on(T('umgezogen'), (e) => meldungen.push(e.c.id + ':' + e.an));
  typ(g, T('kabine')).use.end(g.S, kind, kabine, false);
  assert.ok(a.traegtBadezeug(kind));
  assert.strictEqual(kind.ext[ID].f, 4);                      // Farbe vom Haken
  assert.strictEqual(kabine.state.farbe, 5);                  // nächste Farbe hängt schon
  const fluegel = PS.R.charLayers.find((l) => l.id === T('schwimmfluegel'));
  assert.ok(fluegel.when(kind) && a.braucht(kind));          // Kind: Schwimmflügel
  typ(g, T('kabine')).use.end(g.S, kind, kabine, false);      // noch einmal: wieder Kleider
  assert.ok(!a.traegtBadezeug(kind) && !fluegel.when(kind));
  // Ins Wasser ohne Kabine: Funkel-Wechsel; Erwachsene ohne Schwimmflügel
  typ(g, T('becken')).use.start(g.S, mama, neu(g, T('becken'), 240));
  assert.ok(a.traegtBadezeug(mama) && !a.braucht(mama));
  typ(g, T('planschbecken')).use.start(g.S, kind, neu(g, T('planschbecken'), 300));
  assert.ok(a.traegtBadezeug(kind) && a.braucht(kind));
  // Wer das Bad verlässt, hat wieder Kleider an
  def(g).on.locationLeave({ S: g.S, e: kind, from: ID, to: 'zuhause' });
  assert.ok(!a.traegtBadezeug(kind));
  assert.deepStrictEqual(meldungen, ['kind:true', 'kind:false', 'mama:true', 'kind:true', 'kind:false']);
});

test('Ringe tauchen: Kind holt alle fünf Ringe, Ereignis einmal; Große werfen sie wieder hinein', () => {
  const g = spiel(), PS = g.PS, a = api(g), d = def(g);
  const becken = neu(g, T('becken'), 240, {}, ID), kind = figur(g, 'kind'), mama = figur(g, 'mama');
  kind.loc = ID; mama.loc = ID;
  const fertig = [];
  PS.on(T('ringe'), (e) => fertig.push(e.c.id));
  typ(g, T('becken')).use.start(g.S, kind, becken);
  kind.mode = 'use'; kind.use = { objId: becken.id, slot: 0, t: 0, dur: 10, pose: T('schwimmen') };
  kind.needs.fun = 40;
  for (let i = 0; i < 20; i++) d.tickSlow(g.S);
  assert.strictEqual(becken.state.ringe, 0);
  assert.deepStrictEqual(fertig, ['kind']);
  assert.strictEqual(g.S.ext[ID].ringSpiele, 1);
  assert.ok(kind.needs.fun > 40);
  // Ringe werfen: nur wenn jemand im Becken schwimmt
  const aktion = d.actions[T('ringe_werfen')];
  kind.mode = 'idle';
  assert.strictEqual(aktion.plan(g.S, mama, ctx(g)), null);
  kind.mode = 'use';
  assert.strictEqual(aktion.plan(g.S, mama, ctx(g)).target, becken.id);
  aktion.done(g.S, mama, { obj: becken.id }, false);
  assert.strictEqual(becken.state.ringe, a.ALLE_RINGE);
  assert.strictEqual(aktion.plan(g.S, mama, ctx(g)), null);
});

test('Kiosk: sanft bezahlt, sonst geschenkt, nie negativ; Geld „aus“ gratis; Handtuch trocknet', () => {
  const g = spiel(), PS = g.PS, a = api(g);
  const kind = figur(g, 'kind'), kiosk = neu(g, T('kiosk'), 300, { schild: 1 });
  kind.needs.hunger = 30;
  const r = a.kioskGeben(g.S, kind, kiosk);
  assert.strictEqual(r.wie, 'gratis');                         // ohne geld (Geld „aus“)
  assert.strictEqual(r.item, T('pommes'));
  assert.ok(r.inHand && kind.item === T('pommes'));
  assert.strictEqual(kiosk.state.schild, 2);
  a.figur(kind).nass = 20;
  kiosk.state.schild = 0;
  const t = a.kioskGeben(g.S, kind, kiosk);
  assert.strictEqual(t.item, T('handtuch'));
  // Hand mit Pommes (Essen ohne Objekt): seit Welle B4 (dinge-2) tauscht die volle Hand, das Handtuch kommt in die Hand
  assert.ok(t.inHand && kind.item === T('handtuch'));
  def(g).on.itemUsed({ S: g.S, c: kind, item: T('handtuch') });
  assert.strictEqual(kind.ext[ID].nass, 0);
  // Hand mit einem Ding ohne Wirkung (bleibt in der Hand): gleich abgetrocknet
  PS.R.items[T('test_schild')] = { w: 4, h: 4 };
  kind.item = T('test_schild');
  a.figur(kind).nass = 20;
  kiosk.state.schild = 0;
  const t2 = a.kioskGeben(g.S, kind, kiosk);
  assert.strictEqual(t2.item, T('handtuch'));
  assert.ok(!t2.inHand && kind.ext[ID].nass === 0 && kind.item === T('test_schild'));
  delete PS.R.items[T('test_schild')];
  kind.item = null;
  let stand = 1;
  Object.assign(PS.Wallet, { enabled: () => true, canPay: (S, n) => stand >= n,
    pay: (S, n) => { if (stand < n) return false; stand -= n; return true; } });
  assert.strictEqual(a.kioskGeben(g.S, kind, kiosk).wie, 'bezahlt');
  assert.strictEqual(a.kioskGeben(g.S, kind, kiosk).wie, 'geschenkt');
  assert.strictEqual(stand, 0);
  assert.strictEqual(g.S.ext[ID].kiosk, 5);                   // ein Kauf mehr (Hand ohne Wirkung)
});

test('Wellen: Antippen startet sie, sie klingen ab und kommen von selbst wieder (Elternschalter)', () => {
  const g = spiel(), PS = g.PS, d = def(g);
  const wb = neu(g, T('wellenbecken'), 250);
  tippen(g, wb);
  assert.strictEqual(wb.state.welle, 8);
  for (let i = 0; i < 100; i++) typ(g, T('wellenbecken')).tick(g.S, wb, 0.1);
  assert.strictEqual(wb.state.welle, 0);
  g.S.ext[ID].wellenT = 2;
  d.tickSlow(g.S); d.tickSlow(g.S);
  assert.strictEqual(wb.state.welle, 8);                         // von selbst
  wb.state.welle = 0;
  PS.Settings.set(ID, 'wellen', false);
  g.S.ext[ID].wellenT = 1;
  for (let i = 0; i < 5; i++) d.tickSlow(g.S);
  assert.strictEqual(wb.state.welle, 0);
});

test('Aktionen: erst umziehen, dann ins Wasser; Ausflug nur mit Erwachsenen, nie bleibt ein Kind allein', () => {
  const g = spiel(), a = api(g), d = def(g);
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => figur(g, id));
  const kabine = neu(g, T('kabine'), 100, {}, ID);
  kind.loc = ID; g.S.clock = 0.3;
  const um = d.actions[T('umziehen')];
  assert.strictEqual(um.plan(g.S, kind, ctx(g)).target, kabine.id);
  um.done(g.S, kind, { obj: kabine.id }, false);
  assert.ok(a.traegtBadezeug(kind));
  assert.strictEqual(um.plan(g.S, kind, ctx(g)), null);
  kind.loc = 'zuhause';
  assert.strictEqual(a.ausflugGruppe(g.S, kind), null);
  for (const c of g.S.chars) { c.cmdT = 99; c.mode = 'idle'; }
  assert.deepStrictEqual(Array.from(a.ausflugGruppe(g.S, mama)), ['mama', 'kind']);
  kind.mode = 'use';
  assert.deepStrictEqual(Array.from(a.ausflugGruppe(g.S, mama)), ['mama']);
  papa.loc = 'anderswo';
  assert.strictEqual(a.ausflugGruppe(g.S, mama), null);
  assert.strictEqual(d.actions[T('ausflug')].plan(g.S, mama, ctx(g)), null);   // Kind bliebe allein
});

test('Ausflug fragt die Kern-Regel (Takt); Gastkinder kommen nicht mit und bleiben nie allein im Bad', () => {
  const g = spiel(4), PS = g.PS, a = api(g);
  g.S.clock = PS.Cal.at(g.S, 10, 0);
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => figur(g, id));
  for (const c of g.S.chars) { c.cmdT = 99; c.mode = 'idle'; for (const n in c.needs) c.needs[n] = 60; }
  assert.ok(g.rank(mama).some((p) => p.id === T('ausflug')));
  // Papa ist eben von selbst losgegangen: der Kern ließe Mama jetzt nicht los, also plant sie es gar nicht erst
  assert.ok(PS.Loc.travel(g.S, papa, ID, {}));
  assert.ok(!PS.Loc.excursionOk(g.S, [mama, kind], ID));
  assert.ok(!g.rank(mama).some((p) => p.id === T('ausflug')));
  // Ein Gastkind (ohne Zuhause) nimmt Mama nicht mit ins Bad, es bleibt bei Papa ...
  papa.mode = 'idle'; delete papa.travel;
  kind.home = null;
  assert.deepStrictEqual(Array.from(a.ausflugGruppe(g.S, mama)), ['mama']);
  // ... ist es doch im Bad, geht es mit heim, sobald dort keine Große mehr bliebe
  mama.loc = ID; kind.loc = ID; papa.loc = ID;
  assert.deepStrictEqual(Array.from(a.heimGruppe(g.S, mama)), ['mama']);              // Papa bleibt bei ihm
  papa.loc = 'zuhause';
  assert.deepStrictEqual(Array.from(a.heimGruppe(g.S, mama)), ['mama', 'kind']);
});

test('Ausflug ins Schwimmbad und Autonomie über rank; Kern-Schalter Ausflüge aus: nicht von selbst; später heim', () => {
  const g = spiel(4), PS = g.PS;
  assert.ok(PS.Loc.get(ID));
  assert.ok(g.S.objects.some((o) => o.type === T('becken') && o.loc === ID), 'Aufstellung im Bad');
  g.S.clock = PS.Cal.at(g.S, 10, 0);
  const [mama, kind] = ['mama', 'kind'].map((id) => figur(g, id));
  for (const n in mama.needs) mama.needs[n] = 60;
  assert.ok(g.rank(mama).some((p) => p.id === T('ausflug')));
  PS.Settings.set('kern', 'ausfluege', false);
  assert.ok(!g.rank(mama).some((p) => p.id === T('ausflug')));
  PS.Settings.set('kern', 'ausfluege', true);
  assert.ok(PS.Sim.Autonomy.runAction(g.S, mama, T('ausflug'), [mama.id, kind.id], { fromUser: true }));
  g.run(30);
  assert.strictEqual(mama.loc, ID);
  assert.strictEqual(kind.loc, ID);
  g.run(120);
  g.check();
  // Nach bleibSek geht Mama heim und nimmt das Kind mit
  assert.deepStrictEqual(Array.from(api(g).heimGruppe(g.S, mama)), ['mama', 'kind']);
  g.run(api(g).TUNE.bleibSek + 60);
  assert.notStrictEqual(mama.loc, ID);
  assert.notStrictEqual(kind.loc, ID);
  g.check();
});

test('Spielstand: Unsinn wird gesäubert; hin und zurück; ohne Pack und wieder mit', () => {
  const g = spiel(), san = def(g).save.sanitize, a = api(g);
  const leer = { kiosk: 0, ringSpiele: 0, rutschen: 0, wellen: 0, wellenT: 90, farbe: 0, bahnen: 0 };
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san(null))), leer);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san({ kiosk: 'viel', farbe: 99, rutschen: -3, wellen: Infinity, wellenT: NaN }))),
    Object.assign({}, leer, { farbe: 5 }));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san([1, 2]))), leer);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(a.figurSauber({ an: 'ja', f: -2, nass: 1e9, essen: 2, tz: NaN }))),
    { an: 0, f: 0, nass: 60, essen: 0, tz: 0, bad: 0 });
  const kind = figur(g, 'kind');
  (kind.ext || (kind.ext = {}))[ID] = 'kaputt';
  def(g).loaded(g.S);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(kind.ext[ID])), { an: 0, f: 0, nass: 0, essen: 0, tz: 0, bad: 0 });
  g.run(20);
  g.roundtrip();
  g.S.ext[ID].ringSpiele = 7;
  const ohne = g.reload({ exclude: [ID] });
  assert.ok(ohne.S.orphans.objects.some((x) => x.type === T('becken')));
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext[ID].ringSpiele, 7);
});

// HD-Fix glow (QA: Deckenlampen mit hartem, blassem Rechteck-Schein)
test('HD: Lampenschein ist rund (fünf Scheiben unter der Kuppel, keine Kästen)', () => {
  const g = spiel(), PS = g.PS, S = g.S;
  S.clock = 0.85;
  for (const o of S.objects) if (o.type === T('lampe')) o.state.on = false;
  const lampe = S.objects.find((o) => o.type === T('lampe') && o.loc === ID);
  lampe.state.on = true;
  const r = PS.Loc.of(lampe).objRect(lampe), x = Math.round(r.x), y = Math.round(r.y);
  const dark = 1 - PS.Cal.daylight(S);
  const view = { loc: ID, camX: 0, viewW: 640, H: 216, extra: 0 };
  const cc = PS.Debug.countingContext({ log: true });
  PS.Art.begin(cc, view);
  PS.R.render.find((h) => h.id === T('glanz')).draw(PS.Art, S, view);
  const b = cc.log.filter((e) => e.startsWith('I ')).map((e) => {
    const p = e.split(' ');
    return { name: p[1], cx: +p[2] + p[4] / 2, cy: +p[3] + p[5] / 2, w: +p[4], a: +p[6] };
  });
  assert.deepStrictEqual(Array.from(b, (e) => e.name), ['aussen', 'weit', 'mitte', 'nah', 'kern'].map((k) => T('schein.lampe.' + k)));
  for (let i = 0; i < 5; i++) {
    assert.ok(Math.abs(b[i].cx - (x + 6)) < 0.01 && Math.abs(b[i].cy - (y + 11)) < 0.01, b[i].name + ': Mitte unter der Kuppel');
    assert.ok(b[i].a > 0 && b[i].a <= 0.13 * dark + 1e-9 && (i === 0 || (b[i].a >= b[i - 1].a && b[i].w < b[i - 1].w)), b[i].name + ': zur Mitte kleiner, heller');
  }
  const warm = PS.C.lightWarm.toLowerCase();
  assert.deepStrictEqual(Array.from(cc.log).filter((e) => !e.startsWith('I ') && e.toLowerCase().includes(warm)), [], 'kein Kasten-Schein');
  assert.strictEqual(cc._alpha, 1, 'globalAlpha zurück');
});
