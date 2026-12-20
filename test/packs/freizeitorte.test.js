// Die acht Ausflugsziele, ihre Eingaben und gespeicherten Zustände werden ohne Browser geprüft.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const N = (n) => 'freizeitorte:' + n;
const g0 = (packs) => H.game({ packs: packs || ['freizeitorte'], seed: 3 });
const get = (g, n) => g.PS.Sim.findObj(g.S, N(n));
const typ = (g, o) => g.PS.R.types[o.type];
function tap(g, n) {
  const o = get(g, n); assert.ok(o, n);
  return typ(g, o).tap(g.S, o, g.PS.Loc.of(o).objRect(o));
}
function hin(g, c, loc, x) {
  c.loc = N(loc); c.level = 0; c.x = x; c.y = g.PS.Loc.get(c.loc).floorY(0);
  c.mode = 'idle'; c.goal = null; c.route = [];
}

test('acht individuelle Ausflugsziele, eigene Bildknöpfe, Heimweg und Aufstellungen', () => {
  const g = g0(), { PS, S } = g;
  assert.equal(PS.Loc.list().length, 9);
  assert.deepEqual(Array.from(PS.Packs.errors()), []);
  for (const id of PS.Loc.list().filter((l) => l.startsWith(N('')))) {
    const L = PS.Loc.get(id);
    assert.ok(L.icon.rows.every((r) => r.length === 7));
    assert.ok(PS.Loc.path('zuhause', id, S));
    assert.ok(PS.Loc.path(id, 'zuhause', S));
    const objects = S.objects.filter((o) => o.loc === id).sort((a, b) => a.x - b.x);
    assert.ok(objects.length >= 4);
    let end = 0;
    for (const o of objects) {
      assert.ok(o.x >= end, o.id + ' überschneidet voriges Objekt');
      end = o.x + typ(g, o).w;
    }
    assert.ok(end < L.width);
    assert.equal(typ(g, objects[0]).portal.to, 'zuhause');
    const canvas = PS.Debug.countingContext();
    const V = Object.assign({}, H.VIEW, { loc: id, camX: 0 });
    PS.Render.frame(canvas, S, V);
    assert.equal(canvas.counts.nan, 0, id);
    assert.equal(PS.Packs.errors().length, 0, id);
  }
  g.check().roundtrip();
});

test('Camping, Hotel und Werkstatt ändern ihren echten gespeicherten Zustand', () => {
  const g = g0();
  for (const name of ['camping-zelt', 'camping-picknickkorb', 'hotel-zimmer', 'werkstatt-fahrrad', 'werkstatt-waschanlage']) {
    const o = get(g, name), vorher = o.state.phase;
    tap(g, name);
    assert.notEqual(o.state.phase, vorher, name);
  }
  const h = g.reload();
  for (const name of ['camping-zelt', 'camping-picknickkorb', 'hotel-zimmer', 'werkstatt-fahrrad', 'werkstatt-waschanlage'])
    assert.equal(get(h, name).state.phase, get(g, name).state.phase, name);
  h.check();
});

test('Hotel und Atelier in HD: Ortsbild, Bild je Zustand, Nachtglas und eigene Bilder in der Ausstellung', () => {
  const g = g0(['freizeitorte', 'basteln']), { PS, S } = g;
  for (const ort of ['hotel', 'atelier']) {
    assert.equal(PS.Loc.get(N(ort)).backdropSprite, 'ort.' + N(ort));
    assert.ok(PS.Sprites.has('ui.ort.' + N(ort)), 'Kartenbild ' + ort);
    for (const o of S.objects.filter((x) => x.loc === N(ort))) {
      const r = g.draw(o.type);
      assert.deepEqual(r.missing, [], o.type);
      assert.ok(r.sprites.some((n) => n.startsWith('ort.' + N(ort) + '.')), o.type + ' zeichnet sein HD-Bild');
    }
  }
  // Das Bett hat die Farbe des Zimmers, der Koffer seine eigene
  tap(g, 'hotel-zimmer'); tap(g, 'hotel-zimmer');
  assert.ok(g.draw(N('hotel-bett')).sprites.includes('ort.freizeitorte:hotel.bett.gelb'));
  assert.ok(g.draw(N('hotel-koffer'), { state: { phase: 2 } }).sprites.includes('ort.freizeitorte:hotel.koffer.tuerkis'));
  // Nachts liegt Nachtglas über den Fenstern, am Tag nicht
  for (const [ort, n] of [['hotel', 4], ['atelier', 3]]) {
    for (const clock of [0.85, 0.3]) {
      S.clock = clock;
      const cc = PS.Debug.countingContext({ sprites: true });
      PS.Render.frame(cc, S, Object.assign({}, H.VIEW, { loc: N(ort), camX: 0 }));
      const nacht = cc.sprites.filter((s) => /^ort\.freizeitorte:(hotel|atelier)\.fenster\d\.nacht$/.test(s));
      assert.equal(nacht.length, clock > 0.5 ? n : 0, ort + ' ' + clock);
    }
  }
  // Ausstellung: ohne eigene Bilder drei Motive, mit einem eigenen Bild dessen Farben statt der Motive
  const aus = N('atelier-ausstellung'), motive = (r) => r.sprites.filter((s) => s.includes('.bild.')).length;
  assert.equal(motive(g.draw(aus)), 3);
  const b = PS.Packs.api('basteln');
  b.neuesBild(S, { px: b.enc(new Uint8Array(32 * 24).fill(1)) });
  const r = g.draw(aus);
  assert.equal(motive(r), 0);
  assert.ok(r.fillRect >= 3, 'eigenes Bild gemalt');
  assert.equal(r.nan, 0);
});

test('Tierheim wählt dasselbe Tier, adoptiert es einmal in die Familie und speichert das Ergebnis', () => {
  const g = g0(), { PS, S } = g;
  tap(g, 'tierheim-katze');
  const api = PS.Packs.api('freizeitorte');
  const before = PS.Pets.list(S).length;
  assert.equal(api.adopt(S, get(g, 'tierheim-adoption')), true);
  assert.equal(PS.Pets.list(S).length, before + 1);
  assert.equal(api.adopt(S, get(g, 'tierheim-adoption')), false);
  assert.equal(PS.Pets.list(S).length, before + 1);
  const saved = g.reload();
  assert.ok(saved.PS.Packs.api('freizeitorte').datum(saved.S).adoptiert.includes(0));
  assert.equal(saved.PS.Pets.list(saved.S).length, before + 1);
  saved.check();
});

test('Flugtafel bestimmt Ziel, Figur fliegt tatsächlich in den Urlaub', () => {
  const g = g0(), { PS, S } = g, c = S.chars[0];
  hin(g, c, 'flughafen', 245);
  tap(g, 'flughafen-flugtafel');
  const o = get(g, 'flughafen-flugzeug');
  assert.ok(PS.Sim.Cmd.use(S, c, o));
  let gestartet = false, angekommen = false;
  PS.on('freizeitorte:flug', (ev) => { if (ev.c === c && ev.to === N('hotel')) gestartet = true; });
  PS.on('locationEnter', (ev) => { if (ev.e === c && ev.to === N('hotel')) angekommen = true; });
  for (let i = 0; i < 80 && !angekommen; i++) g.run(0.5);
  assert.ok(gestartet, 'Einsteigen führt zur Reise');
  assert.ok(angekommen, 'Figur kommt am ausgewählten Ort an');
  g.check();
});

// hd-8 (plan/04 §5.4, §7): Wochenmarkt und Werkstatt in HD. Ortsbild, Tür und Stationen kommen von der Ortsseite
// (ort.freizeitorte:<ort>.*, lazy), das Kartenbild aus dem Atlas; die alten Zeichenfunktionen bleiben Rückfall.
test('hd-8: Wochenmarkt und Werkstatt zeichnen Ort, Tür und Stationen als HD-Bilder', () => {
  const g = g0(), { PS, S } = g;
  const orte = { markt: ['eingang', 'obst', 'blumen', 'verkaufsstand'], werkstatt: ['eingang', 'fahrrad', 'spielzeug', 'waschanlage'] };
  for (const [ort, dinge] of Object.entries(orte)) {
    const L = PS.Loc.get(N(ort)), bild = 'ort.' + N(ort);
    assert.equal(L.backdropSprite, bild);
    assert.deepEqual(JSON.parse(JSON.stringify(PS.Sprites.size(bild))), { w: 700, h: 528 });
    assert.equal(typeof L.backdrop, 'function', ort + ': Kulisse bleibt Rückfall');
    assert.deepEqual(JSON.parse(JSON.stringify(PS.Sprites.size('ui.ort.' + N(ort)))), { w: 14, h: 14 }, ort + ': Kartenbild');
    for (const k of dinge) {
      const type = N(ort + '-' + k), t = PS.R.types[type], namen = new Set();
      assert.equal(typeof t.draw, 'function', type + ': draw bleibt Rückfall');
      for (let p = 0; p < 3; p++) for (const time of [0, 0.37, 1.1]) {
        S.time = time;
        const r = g.draw(type, { state: { phase: p } });
        assert.deepEqual([...r.missing], [], type + ' p' + p);
        assert.equal(r.drawImage, 1, type + ' p' + p + ': ein Bild');
        assert.equal(r.fillRect, 0, type + ' p' + p + ': kein Rechteck-Rückfall');
        assert.equal(r.rngCalls, 0, type + ': Zufall');
        for (const n of r.sprites) namen.add(n);
      }
      assert.ok([...namen].every((n) => n.startsWith(bild + '.')), type + ': nur Frames der Ortsseite ' + [...namen]);
      // eine Ansicht je Phase; Waschen (Phase 1) als Bildfolge über S.time
      assert.equal(namen.size, k === 'eingang' ? 1 : k === 'waschanlage' ? 5 : 3, type + ': ' + [...namen]);
    }
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Render.frame(cc, S, Object.assign({}, H.VIEW, { loc: N(ort), camX: 0 }), { maxZ: PS.Z.PARTICLES });
    assert.ok(cc.sprites.includes(bild), ort + ': Ortsbild gezeichnet');
    assert.equal(cc.counts.nan, 0);
  }
});

test('ohne Zusatzpacks bleiben alle Orte spielbar und deaktivierbar', () => {
  const g = g0();
  for (const o of g.S.objects.filter((o) => o.type.startsWith(N('')))) {
    assert.doesNotThrow(() => typ(g, o).tap(g.S, o, g.PS.Loc.of(o).objRect(o)), o.id);
  }
  g.run(15).check();
  const h = g.reload({ exclude: ['freizeitorte'] });
  assert.equal(h.PS.Loc.list().length, 1);
  h.check();
});

// hd-7: Der Zug fährt alle Hauptorte an (Zieltafel = Kacheln der Landkarte): auch die acht Freizeit-Orte.
test('hd-7: die acht Orte sind Ziele des Zuges (Zieltafel wie die Landkarte)', () => {
  const g = H.game({ packs: ['freizeitorte', 'bahnhof'], seed: 3 });
  const z = g.PS.Packs.api('bahnhof').ziele(g.S);
  for (const id of ['camping', 'tierheim', 'hotel', 'atelier', 'markt', 'werkstatt', 'kino', 'flughafen']) assert.ok(z.includes(N(id)), id);
  assert.strictEqual(z[0], 'zuhause');
  assert.ok(g.PS.Packs.api('bahnhof').zielSetzen(g.S, N('kino'), true));
});

// hd-8: Alle acht Orte bringen ihr Ortssymbol (ui.ort.<ort>, 14×14) im eigenen Ortsblatt mit. Landkarte, Zieltafel des
// Zuges, Fahrtafel des Autos und die Zielanzeige am Bahnhof zeigen dasselbe HD-Bild, nicht die 7×7-Vorlage.
test('hd-8: Landkarte, Zieltafeln von Zug und Auto und die Zielanzeige zeigen die HD-Ortssymbole aller acht Orte', () => {
  const g = H.game({ packs: ['freizeitorte', 'bahnhof', 'fahrzeuge'], seed: 3 }), { PS, S } = g;
  PS.state = S;
  Object.assign(PS.view, { viewW: 352, H: 216, extra: 0, scale: 1, offX: 0, offY: 0 });
  PS.UI.reset();
  const ids = ['camping', 'tierheim', 'hotel', 'atelier', 'markt', 'werkstatt', 'kino', 'flughafen'].map(N);
  const frames = ids.map((id) => 'ui.ort.' + id);
  for (const f of frames) assert.deepEqual(JSON.parse(JSON.stringify(PS.Sprites.size(f))), { w: 14, h: 14 }, f);
  const m0 = H.missingNow(PS);
  // alle Seiten der offenen Bildtafel zeichnen (Pfeil rechts blättert), gezeichnete Frames sammeln
  const tafel = (wo) => {
    const seen = new Set(), st = PS.UI.panel.state();
    assert.ok(st, wo + ': Tafel offen');
    for (let p = 0; p < st.pages; p++) {
      PS.UI.update(1);
      const cc = PS.Debug.countingContext({ sprites: true });
      PS.Art.begin(cc, PS.view);
      PS.UI.draw(cc, S, PS.view);
      assert.equal(cc.counts.nan, 0);
      for (const n of cc.sprites) seen.add(n);
      const L = PS.UI.layout().panel;
      PS.UI.input.down(L.pageNextX + 8, L.pageY + 8); PS.UI.input.up(L.pageNextX + 8, L.pageY + 8);
    }
    PS.UI.panel.close();
    for (const f of frames) assert.ok(seen.has(f), wo + ': ' + f);
  };
  assert.ok(PS.UI.openMap());
  tafel('Landkarte');
  assert.ok(PS.Packs.api('bahnhof').zielTafel(S, {}));
  tafel('Zieltafel des Zuges');
  const auto = S.objects.find((o) => o.type === 'fahrzeuge:auto'), mama = PS.Sim.findChar(S, 'mama');
  assert.ok(auto && PS.Sim.Cmd.use(S, mama, auto));
  for (let i = 0; i < 400 && !(mama.mode === 'use' && mama.use && mama.use.objId === auto.id); i++) g.run(0.1);
  PS.R.types[auto.type].tap(S, auto, PS.Loc.of(auto).objRect(auto));
  tafel('Fahrtafel des Autos');
  // Zielanzeige am Bahnhof: das gewählte Ziel als HD-Ortssymbol
  for (const id of ids) {
    assert.ok(PS.Packs.api('bahnhof').zielSetzen(S, id, true));
    assert.ok(g.draw('bahnhof:anzeiger').sprites.includes('ui.ort.' + id), 'Zielanzeige ' + id);
  }
  assert.deepEqual(H.missingSince(PS, m0), []);
});
