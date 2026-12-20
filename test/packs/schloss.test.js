// Tests für das Pack schloss (Märchenschloss als neuer Ort, core-v2). Hooks und Ticks prüfen wir direkt.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'schloss';
const T = (n) => ID + ':' + n;
const spiel = (seed) => H.game({ packs: [ID], seed: seed || 1 });
const probe = spiel();
const def = (g) => g.PS.Packs.def(ID);
const api = (g) => g.PS.Packs.api(ID);
const typ = (g, n) => g.PS.R.types[n];
const figur = (g, id) => g.PS.Sim.findChar(g.S, id);
const eigene = (g) => Object.keys(g.PS.R.types).filter((n) => n.indexOf(ID + ':') === 0);

// Objekt aufstellen, Standard: Garten von zuhause
function neu(g, type, x, extra, level) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level: level || 0, x });
  assert.ok(o, type + ' bei x ' + x);
  Object.assign(o.state, extra || {});
  return o;
}
function tippen(g, o) {
  const r = g.PS.Loc.of(o).objRect(o);
  typ(g, o.type).tap(g.S, o, Object.assign({ cx: r.x + r.w / 2 }, r));
}
function benutzt(g, c, o, slot) {   // Figur sitzt schon (wie der Harness in den Szenen)
  g.PS.Sim._internal.beginUse(g.S, c, o.id, slot || 0);
  return c;
}

test('registriert sich: Ort mit zwei Ebenen, 18 Dinge mit tap, Klänge, Posen, Aufstellung, keine verbotenen Inhalte', () => {
  const PS = probe.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.msg), []);
  const L = PS.R.locations[ID];
  assert.strictEqual(L.width, 600);
  assert.strictEqual(L.levels.length, 2);
  assert.strictEqual(L.rooms.length, 6);
  assert.strictEqual(L.stairs.length, 1);
  assert.ok(L.icon && L.icon.rows.length === 7);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(L.landing(300, 100))), { level: 1, x: 300 });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(L.landing(900, 100))), { level: 0, x: 594 });
  assert.ok(!L.isOutdoor(400, 150) && L.isOutdoor(60, 150));
  const own = eigene(probe);
  assert.strictEqual(own.length, 18);
  for (const n of own) {
    const t = PS.R.types[n];
    assert.strictEqual(typeof t.tap, 'function', n + ': tap');
    if (!t.use) continue;
    assert.ok(PS.R.poses[t.use.pose] || ['cook', 'lie'].indexOf(t.use.pose) >= 0, n + ': Pose ' + t.use.pose);
    for (const k of ['sfx', 'endSfx']) if (t.use[k]) assert.ok(PS.audio.has(t.use[k]), n + ': ' + t.use[k]);
  }
  for (const s of ['royal_fanfare', 'musicbox_melody', 'crystal_tinkle', 'pony_neigh', 'hoof_clop', 'carriage_bells',
    'fountain_splash', 'telescope_twinkle', 'curtain_swish', 'crown_ding', 'oven_ding']) assert.ok(PS.audio.has(T(s)), s);
  for (const it of ['tortenstueck', 'toertchen']) assert.ok(PS.R.items[T(it)] && PS.R.items[T(it)].wert >= 0, it);
  const pl = PS.R.placements.filter((x) => x.pack === ID);
  assert.strictEqual(pl.length, 25);
  for (const p of pl) {
    const t = PS.R.types[p.type];
    assert.ok(t, p.type);
    assert.strictEqual(p.loc, ID, p.id + ': nur im Schloss (Belegungsplan Teil 2)');
    const walk = L.levels[p.level].walk;
    assert.ok(p.x >= 0 && p.x + t.w <= L.width, p.id + ' passt in den Ort');
    if (p.level === 1) assert.ok(p.x >= walk[0] - 4 && p.x + t.w <= walk[1] + 4, p.id + ' steht im Obergeschoss');
  }
  // Inhaltsregeln: keine Hochzeit, Küsse, Waffen, Drachen, Verliese, Kerzen
  const namen = own.concat(Object.keys(PS.R.poses), Object.keys(PS.R.actions), Object.keys(PS.R.items)).join(' ');
  assert.ok(!/hochzeit|kuss|kuess|schwert|ritter|drache|verlies|kerze|kerker/.test(namen), namen);
});

test('Zeichnen: Dinge, Überzüge, Partikel, Kulisse und Nachtglanz im Budget, ohne Zufall und NaN', () => {
  const g = spiel(), PS = g.PS;
  const zustaende = [{}, { on: true, open: 1, spielt: 3, stueck: 2, schlaf: 1 },
    { fahrt: 1, dir: -1, bogen: 2, open: 1, wiggle: 1, variant: 1, wahl: 2 }, { stueck: 3, wahl: 3, lauf: 1, variant: 2 }];
  for (const n of eigene(g)) {
    for (const st of zustaende) {
      for (const night of [false, true]) {
        const r = g.draw(n, { state: st, night });
        assert.strictEqual(r.nan, 0, n + ' NaN');
        assert.strictEqual(r.rngCalls, 0, n + ' Zufall');
        // HD: ein Bild je Ding (Vertrag 11: ≤ 12 Zeichenaufrufe), keine Rechtecke mehr
        assert.deepStrictEqual(r.missing, [], n + ': fehlende Frames');
        assert.ok(r.drawImage === 1 && r.fillRect === 0, n + ': ' + r.drawImage + ' Bilder, ' + r.fillRect + ' Rechtecke');
      }
    }
  }
  const cc = PS.Debug.countingContext(), r0 = PS.U.rngCalls();
  const view = { loc: 'zuhause', camX: 0, viewW: 600, H: 216, extra: 0 };
  PS.Art.begin(cc, view);
  // Kronen und Gewänder an einer Figur im Schloss (Rahmen F wie die Figuren-Pipeline)
  const c = figur(g, 'mama'), F = { x: 100, y: 190, hw: 10, hh: 9, bx: 96, bw: 8, bh: 8, lh: 6, legTop: 184, bodyTop: 176, headTop: 168, sitting: false };
  const layers = PS.R.charLayers.filter((l) => PS.Packs.owner('charLayers', l.id) === ID);
  assert.strictEqual(layers.length, 3);
  c.loc = ID;
  for (let k = 0; k <= 3; k++) {
    api(g).figur(c).k = k; api(g).figur(c).g = k;
    for (const l of layers) {
      cc.reset();
      if (l.when(c)) l.draw(g.S, c, F);
      assert.ok(cc.counts.fillRect <= 20 && !cc.counts.nan, l.id + ' ' + k + ': ' + cc.counts.fillRect);
      assert.strictEqual(l.when(c), k > 0 && (l.id !== T('umhang') || k === 3), l.id + ' ' + k);
    }
  }
  c.loc = 'zuhause';
  assert.ok(layers.every((l) => !l.when(c)), 'außerhalb des Schlosses keine Krone, kein Gewand');
  for (const n of Object.keys(PS.R.particles)) {
    if (n.indexOf(ID + ':') !== 0) continue;
    cc.reset();
    PS.R.particles[n](PS.Art, { seed: 0.7 }, 50, 50);
    assert.ok(cc.counts.drawImage === 1 && cc.counts.fillRect === 0, n + ': HD-Bild statt Rechtecke');
  }
  // Kulisse (zwischengespeichert), bewegte Kulisse (je Bild), Nachtglanz (Render-Hook)
  const L = PS.R.locations[ID];
  cc.reset(); L.backdrop(PS.Art, g.S, view);
  assert.ok(cc.counts.fillRect > 200 && cc.counts.fillRect < 1600 && !cc.counts.nan, 'Kulisse ' + cc.counts.fillRect);
  g.S._schlossFahne = g.S.time;
  g.S.clock = 0.5;
  cc.reset(); L.backdropDyn(PS.Art, g.S, view);
  assert.ok(cc.counts.drawImage === 4 && cc.counts.fillRect === 0, 'bewegte Kulisse: 2 Wimpel, 2 Falter als Bilder');
  g.S.clock = 0.85;   // tiefe Nacht: dazu Nachtglas in Küchen- und Bogenfenstern
  cc.reset(); L.backdropDyn(PS.Art, g.S, view);
  assert.ok(cc.counts.drawImage === 7 && cc.counts.fillRect === 0, 'bewegte Kulisse nachts: dazu 3 Fenster mit Nachtglas');
  g.S.clock = 0.85;
  for (const [n, x] of [['laterne', 300], ['kronleuchter', 200], ['wandleuchte', 250], ['schlossofen', 60]]) neu(g, T(n), x, { on: true });
  cc.reset();
  for (const h of PS.R.render) if (PS.Packs.owner('render', h.id) === ID) h.draw(PS.Art, g.S, view);
  assert.ok(cc.counts.fillRect > 0 && cc.counts.fillRect <= 300, 'Nachtglanz ' + cc.counts.fillRect);
  // HD-Fix glow: je Leuchte fünf runde Schein-Scheiben statt Rechteck-Stufen (4 × 5), dazu Glas der Laterne und
  // Wandleuchte und 5 Lichtkugeln aus den an-Bildern
  assert.strictEqual(cc.counts.drawImage, 27, 'Nachtglanz: 20 Schein-Scheiben, Glas, Lichtkugeln');
  assert.strictEqual(cc.counts.nan, 0);
  assert.strictEqual(PS.U.rngCalls(), r0, 'Zeichnen ruft den Zufall auf');
});

// HD (plan/04 §5, §9): Bilder aus art/schloss.json und art/ort-schloss.json im Zähl-Kontext (drawImage-Protokoll)
const ZEITEN = [0, 0.13, 0.25, 0.37, 0.5, 0.6, 0.75, 1, 1.25, 1.5];
function hdZustaende() {
  const out = [{}, { on: true }, { open: 1 }, { open: 0.5 }, { on: true, open: 1 }, { wiggle: 1 }, { on: true, wiggle: 1 },
    { spielt: 3 }, { fahrt: 1 }, { fahrt: 1, open: 1 }, { lauf: 1 }, { schlaf: 1 }, { schlaf: 1, open: 1 }, { bogen: 1 }, { open: 1, bogen: 1 }];
  for (let w = 0; w < 4; w++) for (let st = 0; st < 4; st++) out.push({ wahl: w, stueck: st }, { wahl: w, open: 1 });
  for (let v = 0; v < 3; v++) out.push({ variant: v }, { variant: v, open: 1 });
  for (let k = 0; k < 12; k++) out.push({ open: 1.6 - (k + 0.5) / 8 });   // Schimmer der Tanzfläche
  return out;
}

test('HD: jedes Ding zeichnet ein Bild ohne fehlende Frames, alle Frames des Blatts werden erreicht', () => {
  const g = spiel(), PS = g.PS;
  assert.ok(PS.Sprites && PS.Sprites.has(T('thron')), 'Blatt schloss geladen');
  const alle = new Set();
  for (const sh of H.artSheets({ packs: [ID] })) if (sh.pack === ID) for (const n of Object.keys(sh.json.frames)) alle.add(n);
  const gezeichnet = new Set(), r0 = PS.U.rngCalls();
  for (const n of eigene(g)) {
    assert.ok(typ(g, n).sprite, n + ': sprite');
    for (const st of hdZustaende()) {
      for (const night of [false, true]) {
        for (const time of ZEITEN) {
          g.S.time = time;
          const r = g.draw(n, { state: Object.assign({ dir: 1 }, st), night });
          assert.deepStrictEqual(r.missing, [], n + ' ' + JSON.stringify(st) + ': fehlende Frames');
          assert.ok(r.drawImage === 1 && r.fillRect === 0, n + ' ' + JSON.stringify(st) + ': ' + r.drawImage + ' Bilder, ' + r.fillRect + ' Rechtecke');
          for (const f of r.sprites) gezeichnet.add(f);
        }
      }
    }
  }
  assert.strictEqual(PS.U.rngCalls(), r0, 'Bilder wählen ohne Zufall');
  // Nachtglanz (Render-Haken, HD-Fix glow): die Schein-Scheiben der vier Leuchten
  g.S.clock = 0.85;
  for (const [n, x] of [['laterne', 300], ['kronleuchter', 200], ['wandleuchte', 250], ['schlossofen', 60]]) neu(g, T(n), x, { on: true });
  const cg = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cg, { loc: 'zuhause', camX: 0, viewW: 600, H: 216, extra: 0 });
  PS.R.render.find((h) => h.id === T('glanz')).draw(PS.Art, g.S, { loc: 'zuhause' });
  for (const f of cg.sprites) if (f.indexOf(T('schein.')) === 0) gezeichnet.add(f);
  const fehlt = [...alle].filter((f) => f.indexOf(ID + ':') === 0 && !gezeichnet.has(f));
  assert.deepStrictEqual(fehlt, [], 'Frames der Dinge, die kein Zustand erreicht');
  assert.ok([...gezeichnet].every((f) => alle.has(f)), 'nur Frames aus dem eigenen Blatt');
});

test('HD: Kutsche und Katze gespiegelt im selben Rechteck, ohne Bilddaten der alte Code', () => {
  const g = spiel(), PS = g.PS;
  for (const n of [T('kutsche'), T('schlosskatze')]) {
    const lage = {}, t = typ(g, n);
    assert.ok(typeof t.sprite === 'function' && typeof t.spriteOpts === 'function', n + ': sprite und spriteOpts statt draw-Umweg');
    for (const dir of [1, -1]) assert.strictEqual(!!(t.spriteOpts({ state: { dir } }) || {}).flip, dir < 0, n + ' dir ' + dir);
    for (const dir of [1, -1]) {
      const cc = PS.Debug.countingContext({ log: true });
      PS.Art.begin(cc, H.VIEW);
      const o = { id: 'p', type: n, loc: 'zuhause', level: 0, x: 100, ext: {}, state: Object.assign({ on: false, open: 0, wiggle: 0 }, typ(g, n).state, { dir }) };
      PS.Art.drawObject(g.S, o, false);
      assert.ok(cc.counts.drawImage === 1 && cc.counts.fillRect === 0, n + ' dir ' + dir);
      lage[dir] = cc.log[0].split(' ').slice(2, 6).join(' ');
      if (dir > 0) assert.ok(cc.log[0].indexOf('I ' + n) === 0, cc.log[0]);
    }
    assert.strictEqual(lage[-1], lage[1], n + ': gespiegelt an derselben Stelle');
  }
  // ohne Bilddaten (art: false, Mischbetrieb vor dem Bau): die alten Rechtecke
  const alt = H.game({ packs: [ID], seed: 1, art: false });
  for (const n of eigene(alt)) {
    const r = alt.draw(n, { state: { dir: -1, fahrt: 1 } });
    assert.ok(r.fillRect > 0 && r.drawImage === 0, n + ': Rückfall auf draw');
  }
});

test('HD: Ortsbild, Wimpel und Falter, Kronen und Gewänder je Klasse, Hand-Dinge, Partikel, Symbole', () => {
  const g = spiel(), PS = g.PS, Sp = PS.Sprites;
  const L = PS.R.locations[ID];
  assert.strictEqual(L.backdropSprite, 'ort.schloss');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(Sp.size('ort.schloss'))), { w: 2 * L.width, h: 2 * PS.MAX_H });
  // ganzes Bild im Schloss: Ortsbild statt Kulisse aus Rechtecken, Wimpel und Falter als Bilder, nichts fehlt
  g.S.clock = 0.5;
  const m0 = H.missingNow(PS);
  const bild = g.draw('state', { view: { loc: ID, camX: 120, viewW: 554, H: 216, extra: 0 }, log: true });
  const namen = bild.log.filter((l) => l[0] === 'I').map((l) => l.split(' ')[1]);
  assert.ok(namen.includes('ort.schloss'), 'Ortsbild gezeichnet');
  for (const f of ['ort.schloss.wimpel.blau.', 'ort.schloss.wimpel.rosa.', 'ort.schloss.falter.rosa.', 'ort.schloss.falter.gelb.']) {
    assert.ok(namen.some((b) => b.indexOf(f) === 0), f);
  }
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
  assert.ok(bild.fillRect < 200, 'Kulisse kommt aus dem Bild: ' + bild.fillRect + ' Rechtecke');
  assert.ok(!namen.some((b) => /^ort\.schloss\..*nacht/.test(b)), 'am Tag kein Nachtglas');
  // nachts (Tageslicht 0) zeigen Küchen- und Bogenfenster Nachtglas mit Sternen wie Schwimmbad und Zuhause (QA)
  g.S.clock = 0.85;
  const nacht = g.draw('state', { view: { loc: ID, camX: 120, viewW: 554, H: 216, extra: 0 }, log: true });
  const nachtNamen = nacht.log.filter((l) => l[0] === 'I').map((l) => l.split(' ')[1]);
  for (const f of ['ort.schloss.kuechenfenster.nacht', 'ort.schloss.bogenfenster.links.nacht', 'ort.schloss.bogenfenster.rechts.nacht']) {
    assert.ok(nachtNamen.includes(f), f);
    assert.ok(nachtNamen.indexOf(f) > nachtNamen.indexOf('ort.schloss'), f + ' über dem Ortsbild');
  }
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
  g.S.clock = 0.5;
  // Kronen und Gewänder: Namen je Kopf-/Rumpfklasse der Stufen, alle vorhanden; ohne Krone/Gewand null
  const layers = {};
  for (const l of PS.R.charLayers) if (PS.Packs.owner('charLayers', l.id) === ID) layers[l.id] = l;
  const c = figur(g, 'mama');
  c.loc = ID;
  for (const st of ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior']) {
    const m = PS.R.stages[st];
    for (const sitting of [false, true]) {
      for (const bob of [-1, 0, 1]) {
        const y = 190, legTop = y - m.lh + (sitting ? 2 : 0) + bob, bodyTop = legTop - m.bh;
        const F = { x: 100, y, hw: m.hw, hh: m.hh, bx: 96, bw: m.bw, bh: m.bh, lh: m.lh, legTop, bodyTop, headTop: bodyTop - m.hh + 1, sitting };
        for (let k = 1; k <= 3; k++) {
          api(g).figur(c).k = k; api(g).figur(c).g = k;
          for (const l of Object.values(layers)) {
            if (!l.when(c)) continue;
            const name = l.sprite(c, g.S, F);
            assert.ok(typeof name === 'string' && Sp.has(name), l.id + ' ' + st + ' ' + k + ': ' + name);
          }
        }
      }
    }
  }
  api(g).figur(c).k = 0; api(g).figur(c).g = 0;
  assert.strictEqual(layers[T('krone')].sprite(c, g.S, { hw: 10 }), null);
  assert.strictEqual(layers[T('gewand')].sprite(c, g.S, { bw: 8, bh: 8 }), null);
  // Hand-Dinge, Partikel (Varianten nach seed), Symbole
  for (const it of ['tortenstueck', 'toertchen']) assert.ok(Sp.has(PS.R.items[T(it)].sprite), it);
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, H.VIEW);
  for (const n of Object.keys(PS.R.particles)) {
    if (n.indexOf(ID + ':') !== 0) continue;
    for (const seed of [0, 0.25, 0.45, 0.65, 0.9]) PS.R.particles[n](PS.Art, { seed, t: 0 }, 50, 50);
  }
  for (const f of ['p.schloss:tropfen', 'p.schloss:streusel.rosa', 'p.schloss:streusel.creme', 'p.schloss:kristall.links',
    'p.schloss:kristall.rechts', 'p.schloss:sternschnuppe', 'p.schloss:staub']) assert.ok(cc.sprites.includes(f), f);
  assert.strictEqual(cc.counts.fillRect, 0);
  cc.reset();
  PS.Art.icon(T('krone'), 10, 10); PS.Art.icon(T('schloss'), 20, 10);
  assert.ok(cc.counts.drawImage === 2 && cc.counts.fillRect === 0, 'Symbole als Bilder');
});

test('Antippen ohne Figur: jedes Ding reagiert; Durchwechseln an Kronkissen, Torte und Teleskop', () => {
  const g = spiel();
  for (const n of eigene(g)) {
    const o = neu(g, n, 420);
    const s = o.state, vor = JSON.stringify(s), p0 = g.S.particles.length, l0 = (g.S._later || []).length;
    tippen(g, o);
    assert.ok(JSON.stringify(s) !== vor || g.S.particles.length > p0 || (g.S._later || []).length > l0, n + ': keine Rückmeldung');
    g.PS.Sim.Cmd.tapObj(g.S, o);   // über den Kern: wirft nicht
  }
  const kissen = neu(g, T('kronkissen'), 300), folge = [];
  for (let i = 0; i < 4; i++) { tippen(g, kissen); folge.push(kissen.state.wahl); }
  assert.deepStrictEqual(folge, [1, 2, 0, 1]);
  const torte = neu(g, T('riesentorte'), 200);
  tippen(g, torte);
  assert.strictEqual(torte.state.wahl, 1);                      // nächste Sorte
  torte.state.stueck = 3;
  tippen(g, torte);
  assert.strictEqual(torte.state.stueck, 0);                 // fast leer: neue Torte aus der Schlossküche
  assert.strictEqual(torte.state.wahl, 1);
  const rohr = neu(g, T('teleskop'), 250);
  tippen(g, rohr); tippen(g, rohr); tippen(g, rohr);
  assert.strictEqual(rohr.state.wahl, 0);
  const uhr = neu(g, T('spieluhr'), 150);
  tippen(g, uhr);
  assert.ok(uhr.state.spielt > 0);                           // spielt
  tippen(g, uhr);
  assert.strictEqual(uhr.state.spielt, 0);                   // und hört wieder auf
  const brunnen = neu(g, T('springbrunnen'), 100);
  for (let i = 0; i < 3; i++) tippen(g, brunnen);
  assert.ok(brunnen.state.bogen > 0, 'jedes dritte Mal ein Regenbogen');
});

test('Benutzen über Cmd.use: Spaß, Hunger, Energie und Sauberkeit steigen', () => {
  const faelle = [['thron', 'kind', 'fun'], ['tanzflaeche', 'kind', 'fun'], ['spieluhr', 'kind', 'fun'],
    ['riesentorte', 'kind', 'hunger'], ['schlossofen', 'papa', 'hunger'], ['teleskop', 'kind', 'fun'],
    ['himmelbett', 'mama', 'energy'], ['springbrunnen', 'kind', 'hygiene'], ['kutsche', 'kind', 'fun'],
    ['schlosskatze', 'kind', 'fun']];
  for (const [kurz, wer, need] of faelle) {
    const g = spiel(3);
    const o = neu(g, T(kurz), 400);
    const c = figur(g, wer);
    c.needs[need] = 20;
    assert.ok(g.PS.Sim.Cmd.use(g.S, c, o), kurz + ': Cmd.use');
    g.run(40);
    assert.ok(c.needs[need] > 35, kurz + ': ' + need + ' ' + c.needs[need].toFixed(1));
    g.check();
  }
});

test('Krone und Gewand: Thron krönt, Kronkissen wechselt und nimmt ab, Schrank wechselt durch; weich mit verkleiden', () => {
  const g = spiel(), PS = g.PS, a = api(g);
  const kind = figur(g, 'kind'), papa = figur(g, 'papa');
  const gemeldet = [];
  PS.on(T('gekroent'), (e) => gemeldet.push(e.krone));
  const kissen0 = neu(g, T('kronkissen'), 200, { wahl: 2 });
  typ(g, T('kronkissen')).use.end(g.S, kind, kissen0, false);
  assert.strictEqual(a.krone(g.S, kind), 0);                 // zu Hause: keine Krone, nur Funkeln
  kind.loc = papa.loc = ID;                                   // ab hier im Schloss (Dinge stehen im Test zu Hause)
  const blau = neu(g, T('thron'), 300, { variant: 1 });
  typ(g, T('thron')).use.start(g.S, papa, blau);
  assert.strictEqual(a.krone(g.S, papa), 2);                 // blauer Thron: Diadem (für alle Figuren)
  const kissen = neu(g, T('kronkissen'), 200, { wahl: 2 });
  const ende = typ(g, T('kronkissen')).use.end;
  ende(g.S, kind, kissen, false);
  assert.strictEqual(a.krone(g.S, kind), 3);                 // Blumenkranz
  ende(g.S, kind, kissen, false);
  assert.strictEqual(a.krone(g.S, kind), 0);                 // gleiche Krone noch einmal: ab
  ende(g.S, kind, kissen, true);
  assert.strictEqual(a.krone(g.S, kind), 0);                 // unterbrochen: nichts
  assert.deepStrictEqual(gemeldet, [2, 3, 0]);
  const schrank = neu(g, T('kleidertruhe'), 100), folge = [];
  for (let i = 0; i < 4; i++) { typ(g, T('kleidertruhe')).use.end(g.S, papa, schrank, false); folge.push(a.gewand(g.S, papa)); }
  assert.deepStrictEqual(folge, [1, 2, 3, 0]);
  // Schlafengehen nimmt die Krone ab (Tag bett)
  a.setzeKrone(g.S, kind, 1);
  def(g).on.objectUseStart({ S: g.S, c: kind, o: neu(g, T('himmelbett'), 250) });
  assert.strictEqual(a.krone(g.S, kind), 0);
  // verkleiden (weich): ein Kostüm wird vor dem Gewand still ausgezogen; mit der Kostümkrone keine zweite Krone
  let kostuem = 'dino';
  const fake = { kostuem: () => kostuem, ausziehen: (S, c, o) => { assert.ok(o && o.still); kostuem = null; return true; } };
  const orig = PS.Packs.api;
  PS.Packs.api = (id) => (id === 'verkleiden' ? fake : orig(id));
  try {
    a.setzeGewand(g.S, kind, 1);
    assert.strictEqual(kostuem, null);
    kostuem = 'krone';
    assert.ok(a.fremdeKrone(g.S, kind));
  } finally { PS.Packs.api = orig; }
  assert.ok(!a.fremdeKrone(g.S, kind));                      // ohne verkleiden: eigene Krone
});

test('Kutsche fährt mit Fahrgästen im Garten hin und her, Katze streift umher, Spieluhr läuft ab', () => {
  const g = spiel(), PS = g.PS, d = api(g)._dinge;
  const k = neu(g, T('kutsche'), 300), kind = figur(g, 'kind');
  const bewegt = new Map();                                   // über PS.World.moveObject (objectMoved)
  PS.on('objectMoved', (e) => bewegt.set(e.o, (bewegt.get(e.o) || 0) + 1));
  benutzt(g, kind, k, 0);
  let min = 1e9, max = -1e9;
  for (let i = 0; i < 200; i++) {
    d.tickKutsche(g.S, k, 0.1);
    min = Math.min(min, k.x); max = Math.max(max, k.x);
    assert.strictEqual(k.x, Math.round(k.x));
    assert.strictEqual(kind.x, k.x + api(g).kutschSitzX(k, 0));   // Fahrgast fährt mit
  }
  assert.ok(min >= 250 && max <= 330 && max - min > 40, 'Strecke ' + min + '–' + max);
  assert.ok(bewegt.get(k) > 40, 'Kutsche meldet ihre Fahrt');
  PS.Sim._internal.finishUse(g.S, kind, false);
  for (let i = 0; i < 200; i++) d.tickKutsche(g.S, k, 0.1);
  assert.strictEqual(k.x, 300);                               // ohne Fahrgäste rollt sie heim
  k.x = 240;                                                  // vom Kind verschoben: dort ist jetzt daheim
  for (let i = 0; i < 20; i++) d.tickKutsche(g.S, k, 0.1);
  assert.deepStrictEqual([k.x, k.state.hx], [240, 240]);
  // Schlosskatze: bleibt nahe ihrem Platz, schläft nachts, steht nach dem Antippen still
  const katze = neu(g, T('schlosskatze'), 200);
  g.S.clock = 0.3;
  for (let i = 0; i < 600; i++) { d.tickKatze(g.S, katze, 0.1); assert.ok(Math.abs(katze.x - 200) <= 27, 'Katze ' + katze.x); }
  assert.ok(bewegt.get(katze) > 0 && katze.state.hx === 200, 'Katze läuft über moveObject und bleibt daheim');
  g.S.clock = 0.85;
  d.tickKatze(g.S, katze, 0.1);
  assert.strictEqual(katze.state.schlaf, 1);
  // Spieluhr: läuft ab
  const uhr = neu(g, T('spieluhr'), 150);
  api(g).spieluhrAn(g.S, uhr, null, 3);
  for (let i = 0; i < 40; i++) d.tickSpieluhr(g.S, uhr, 0.1);
  assert.strictEqual(uhr.state.spielt, 0);
});

test('Schlosskatze in einem schmalen Zimmer: läuft nie durch eine Wand (Spielstand hin und zurück gleich)', () => {
  const g = spiel(34), PS = g.PS, d = api(g)._dinge;
  const katze = g.S.objects.find((o) => o.type === T('schlosskatze'));
  const L = PS.Loc.of(katze);
  g.S.clock = 0.3;
  d.tickKatze(g.S, katze, 0.1);
  assert.ok(PS.World.moveObject(g.S, katze, { x: 272 }));   // vom Kind ins Zimmer zwischen zwei Wänden gesetzt
  let gelaufen = 0;
  for (let i = 0; i < 3000; i++) {
    const x0 = katze.x;
    d.tickKatze(g.S, katze, 0.1);
    if (katze.x !== x0) gelaufen++;
    assert.strictEqual(L.placeX(katze.level, katze.x, 14), katze.x, 'Katze in der Wand bei x ' + katze.x);
  }
  assert.ok(gelaufen > 20, 'Katze streift umher (' + gelaufen + ')');
  assert.strictEqual(katze.state.hx, 272);
  g.roundtrip();
});

test('Aktionen: Ball zur Spieluhr, Hofknicks vor dem Thron, Ausflug lässt nie ein Kind allein', () => {
  const g = spiel(), PS = g.PS, a = def(g).actions;
  const kind = figur(g, 'kind'), mama = figur(g, 'mama'), papa = figur(g, 'papa');
  const uhr = neu(g, T('spieluhr'), 150), flaeche = neu(g, T('tanzflaeche'), 300);
  assert.strictEqual(a[T('ball')].plan(g.S, kind), null);           // Spieluhr still: kein Ball
  api(g).spieluhrAn(g.S, uhr, mama);
  const p = a[T('ball')].plan(g.S, kind);
  assert.ok(p && p.target === flaeche.id && p.score > 0);
  assert.ok(typ(g, T('tanzflaeche')).use.appeal(g.S, kind, flaeche) > 1);   // Musik lockt auf die Tanzfläche
  def(g).on.nightStart({ S: g.S });
  assert.strictEqual(uhr.state.spielt, 0);                          // nachts hört sie auf
  // Hofknicks: wer jemanden auf dem Thron sieht
  const thron = neu(g, T('thron'), 210);
  assert.strictEqual(a[T('hofknicks')].plan(g.S, mama), null);
  benutzt(g, papa, thron, 0);
  mama.x = 160; mama.level = 0; mama.mode = 'idle'; mama.cmdT = 99;
  const k = a[T('hofknicks')].plan(g.S, mama);
  assert.ok(k && k.target === 'papa');
  assert.strictEqual(a[T('hofknicks')].plan(g.S, papa), null);      // vor sich selbst nicht
  const rad = a[T('hofknicks')].ring.when;                          // Rad: nur im Schloss oder vor einer Krone
  assert.ok(!rad(g.S, mama, kind));
  api(g).setzeKrone(g.S, kind, 3, { still: true });
  assert.ok(rad(g.S, mama, kind) && !rad(g.S, mama, mama));
  // Ausflug: nur Erwachsene brechen auf, Kinder ihres Zuhauses kommen mit; „kein Kind allein“ prüft der Kern
  PS.Sim._internal.finishUse(g.S, papa, true);
  for (const c of g.S.chars) { c.cmdT = 99; c.mode = 'idle'; }
  const gruppe = api(g).ausflugGruppe;
  assert.strictEqual(gruppe(g.S, kind), null);
  assert.deepStrictEqual(Array.from(gruppe(g.S, mama)), ['mama', 'kind']);
  kind.mode = 'use';
  assert.deepStrictEqual(Array.from(gruppe(g.S, mama)), ['mama']);
  g.S.clock = PS.Cal.at(g.S, 10, 0);
  for (const n in mama.needs) mama.needs[n] = 60;
  const ausflug = () => g.rank(mama).some((p) => p.id === T('ausflug'));
  assert.ok(ausflug());                                             // Papa bleibt beim Kind
  papa.loc = ID;
  assert.ok(!ausflug());                                            // Kind bliebe allein zu Hause
  papa.loc = 'zuhause'; kind.mode = 'idle'; mama.home = null;
  assert.deepStrictEqual(Array.from(gruppe(g.S, mama)), ['mama']);   // Gäste nehmen kein Kind mit
});

test('Geld: Kutschfahrt mit Geld „aus“ gratis, sonst 1 Münze oder geschenkt, nie negativ; Torte, Tag und Nacht', () => {
  const g = spiel(), PS = g.PS, a = api(g);
  const kind = figur(g, 'kind'), k = neu(g, T('kutsche'), 300);
  assert.strictEqual(a.bezahlen(g.S, 1, 'test'), 'gratis');        // ohne geld = Geld „aus“
  typ(g, T('kutsche')).use.start(g.S, kind, k);
  assert.strictEqual(g.S.ext[ID].fahrten, 1);
  let stand = 1;
  Object.assign(PS.Wallet, {
    enabled: () => true, canPay: (S, n) => stand >= n,
    pay: (S, n) => { if (stand < n) return false; stand -= n; return true; },
  });
  typ(g, T('kutsche')).use.start(g.S, kind, k);
  assert.strictEqual(stand, 0);
  typ(g, T('kutsche')).use.start(g.S, kind, k);                    // leer: das Schloss schenkt die Fahrt
  assert.strictEqual(stand, 0);
  assert.strictEqual(g.S.ext[ID].fahrten, 3);
  // Torte: Stücke werden gegessen, morgens steht eine neue da; Laternen nachts an, morgens aus
  const torte = neu(g, T('riesentorte'), 200), lat = neu(g, T('laterne'), 100);
  for (let i = 0; i < 5; i++) typ(g, T('riesentorte')).use.end(g.S, kind, torte, false);
  assert.strictEqual(torte.state.stueck, 3);
  assert.strictEqual(g.S.ext[ID].torten, 5);
  def(g).on.nightStart({ S: g.S });
  assert.strictEqual(lat.state.on, true);
  def(g).on.dayStart({ S: g.S });
  assert.strictEqual(lat.state.on, false);
  assert.strictEqual(torte.state.stueck, 0);
});

test('Spielstand: Unsinn wird gesäubert; hin und zurück', () => {
  const g = spiel(), san = def(g).save.sanitize;
  const leer = { kronen: 0, gewaender: 0, fahrten: 0, torten: 0, baelle: 0, sterne: 0 };
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san(null))), leer);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san([1, 2]))), leer);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san({ kronen: 'viel', fahrten: -3, torten: Infinity, baelle: NaN, sterne: 4.7, x: 1 }))),
    Object.assign({}, leer, { sterne: 4 }));
  api(g).setzeKrone(g.S, figur(g, 'kind'), 1);
  g.run(20);
  g.roundtrip();
});

test('Schloss besuchen, Aufstellung, Autonomie über rank, Krone bleibt im Schloss, ohne Pack laden und wieder mit', () => {
  const g = spiel(4), PS = g.PS;
  assert.ok(PS.Loc.get(ID));
  assert.ok(g.S.objects.some((o) => o.type === T('kutsche') && o.loc === ID), 'Aufstellung im Schloss');
  assert.strictEqual(PS.Sim.findObj(g.S, T('thron2')).state.variant, 1);
  const mama = figur(g, 'mama');
  g.S.clock = PS.Cal.at(g.S, 10, 0);
  for (const n in mama.needs) mama.needs[n] = 60;
  assert.ok(g.rank(mama).some((p) => p.id === T('ausflug')));
  PS.Settings.set('kern', 'ausfluege', false);                     // Kern-Schalter statt eigenem
  assert.ok(!g.rank(mama).some((p) => p.id === T('ausflug')));
  PS.Settings.set('kern', 'ausfluege', true);
  assert.ok(PS.Sim.Autonomy.runAction(g.S, mama, T('ausflug'), null, { fromUser: true }));
  g.run(40);
  assert.strictEqual(mama.loc, ID);
  g.check();
  // Krone und Gewand nur im Schloss (Entscheidung 19): beim Verlassen still ab
  api(g).setzeKrone(g.S, mama, 1);
  api(g).setzeGewand(g.S, mama, 2);
  assert.ok(PS.Sim.Cmd.travel(g.S, mama, 'zuhause', { fromUser: true }));
  g.run(40);
  assert.strictEqual(mama.loc, 'zuhause');
  assert.deepStrictEqual([api(g).krone(g.S, mama), api(g).gewand(g.S, mama)], [0, 0]);
  g.S.ext[ID].kronen = 7;
  const ohne = g.reload({ exclude: [ID] });
  assert.ok(ohne.S.orphans.objects.some((x) => x.type === T('thron')));
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext[ID].kronen, 7);
});

// HD-Fix glow (QA: Wandleuchten und Kronleuchter mit großem, blassem Rechteck-Schein)
test('HD: Nachtglanz ist rund (fünf Scheiben je Leuchte um ihr Licht, keine Kästen)', () => {
  const g = spiel(), PS = g.PS, S = g.S;
  S.clock = 0.85;
  for (const o of S.objects) if (o.state) o.state.on = false;   // nur die Probe-Leuchten
  const mitte = { laterne: [5, 5], kronleuchter: [12, 10], wandleuchte: [5, 4], schlossofen: [10, 14] };
  const stellen = { laterne: 300, kronleuchter: 200, wandleuchte: 250, schlossofen: 60 };
  const L = PS.Loc.get('zuhause'), view = { loc: 'zuhause', camX: 0, viewW: 600, H: 216, extra: 0 };
  const hook = PS.R.render.find((h) => h.id === T('glanz'));
  for (const n of Object.keys(mitte)) {
    const o = neu(g, T(n), stellen[n], { on: true });
    const r = L.objRect(o), x = Math.round(r.x), y = Math.round(r.y);
    const cc = PS.Debug.countingContext({ log: true });
    PS.Art.begin(cc, view);
    hook.draw(PS.Art, S, view);
    const scheiben = cc.log.filter((e) => e.startsWith('I ' + T('schein.'))).map((e) => {
      const p = e.split(' ');
      return { name: p[1], cx: +p[2] + p[4] / 2, cy: +p[3] + p[5] / 2, w: +p[4], a: +p[6] };
    });
    assert.deepStrictEqual(Array.from(scheiben, (b) => b.name), ['aussen', 'weit', 'mitte', 'nah', 'kern'].map((k) => T('schein.' + n + '.' + k)), n);
    for (let i = 0; i < 5; i++) {
      const b = scheiben[i];
      assert.ok(Math.abs(b.cx - (x + mitte[n][0])) < 0.01 && Math.abs(b.cy - (y + mitte[n][1])) < 0.01, b.name + ': Mitte ' + b.cx + ',' + b.cy);
      assert.ok(b.a > 0 && b.a < 0.2 && (i === 0 || (b.a >= scheiben[i - 1].a && b.w < scheiben[i - 1].w)), b.name + ': zur Mitte kleiner und heller');
    }
    const warm = PS.C.lightWarm.toLowerCase();
    assert.deepStrictEqual(Array.from(cc.log).filter((e) => !e.startsWith('I ') && e.toLowerCase().includes(warm)), [], n + ': kein Kasten-Schein');
    assert.strictEqual(cc._alpha, 1, n + ': globalAlpha zurück');
    o.state.on = false;
  }
});

test('HD-Blätter: Partikel-Varianten heißen nach Farbe bzw. Seite, nichts sieht nach Animation ohne frameTag aus', () => {
  for (const sh of H.artSheets({ packs: [ID] })) {
    if (sh.pack !== ID) continue;
    const names = Object.keys(sh.json.frames), owned = new Set();
    for (const t of (sh.json.meta && sh.json.meta.frameTags) || []) for (let i = t.from; i <= t.to; i++) owned.add(i);
    const lose = names.filter((nm, i) => {
      const m = /^(.*)\.(\d+)$/.exec(nm);
      return m && !owned.has(i) && names.includes(m[1] + '.0') && names.includes(m[1] + '.1');
    });
    assert.deepStrictEqual(lose, [], sh.file);
    if (sh.name === 'schloss') {
      for (const f of ['rosa', 'gelb', 'blau', 'gruen', 'creme']) assert.ok(names.includes('p.schloss:streusel.' + f), f);
      for (const f of ['links', 'rechts']) assert.ok(names.includes('p.schloss:kristall.' + f), f);
    }
  }
});
