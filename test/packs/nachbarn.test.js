// Pack „Das Haus nebenan“: eigene Tests (02 §8).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'nachbarn';
const T = (n) => ID + ':' + n;

const spiel = (opts) => H.game(Object.assign({ packs: [ID] }, opts || {}));
const api = (g) => g.PS.Packs.api(ID);
const d = (g) => g.S.ext[ID];
const typ = (g, n) => g.PS.R.types[T(n)];
const imOrt = (g) => g.S.objects.filter((o) => o.loc === ID);
const r = (o) => ({ x: o.x, y: 170, w: 14, h: 12, cx: o.x + 7 });

test('Pack aktiviert ohne Fehler: Ort nachbarn, Dinge, Posen, Klänge, Platzierungen', () => {
  const g = H.game({ packs: [ID] });
  const PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.id + ': ' + e.msg), []);
  const L = PS.R.locations[ID];
  assert.ok(L && L.levels.length === 2 && L.rooms.length === 6 && L.hotspots[0].tags.includes('haustuer'));
  for (const n of ['umzugskarton', 'gartenpforte', 'hamsterkaefig', 'umzugswagen', 'laterne']) assert.ok(typ(g, n), n);
  for (const n of ['neighbor_gate', 'neighbor_truck', 'neighbor_box', 'neighbor_bell', 'hamster_squeak']) assert.ok(PS.audio.has(T(n)), n);
  assert.ok(PS.R.poses[T('auspacken')] && PS.R.icons[T('zaun')] && PS.R.particles[T('span')]);
  assert.ok(PS.R.placements.filter((p) => p.pack === ID).every((p) => p.loc === ID));
  assert.strictEqual(typ(g, 'gartenpforte').portal.to, ID);
  assert.strictEqual(typ(g, 'gartenpforte_heim').portal.to, 'zuhause');
  g.run(60).check();
});

test('Wahl „Familie“: möbliertes, buntes Haus mit Hamster, 2–4 Nachbarn mit Zuhause nebenan, Schilder weg', () => {
  const g = spiel();
  assert.strictEqual(imOrt(g).filter((o) => o.type.indexOf('schild') >= 0).length, 2);
  assert.ok(api(g).waehlen(g.S, 'familie'));
  assert.ok(!api(g).waehlen(g.S, 'leer'), 'nur einmal');
  const objs = imOrt(g);
  assert.ok(objs.some((o) => o.type === 'bed_double') && objs.some((o) => o.type === 'bed_kid') && objs.some((o) => o.type === 'fridge'));
  assert.ok(objs.some((o) => o.type === T('hamsterkaefig')));
  assert.ok(!objs.some((o) => o.type.indexOf('schild') >= 0));
  assert.strictEqual(d(g).bunt, 63);
  const nb = api(g).bewohner(g.S);
  assert.ok(nb.length >= 2 && nb.length <= 4, 'Familiengröße ' + nb.length);
  assert.ok(nb.every((c) => c.home === ID && c.loc === ID && c.look && c.look.skin));
  assert.strictEqual(d(g).phase, 'bewohnt');
  // Lampen machen ihr Zimmer hell (o.room), Möbel stehen im Haus
  assert.ok(objs.filter((o) => o.type === 'ceilinglamp').every((o) => /^nachbarn:/.test(o.room)));
  const G = api(g).GEO;
  for (const o of objs) assert.ok(o.x >= 0 && o.x + g.PS.R.types[o.type].w <= G.WIDTH, o.id);
  // Bodendinge eines Geschosses überlappen sich nicht (Wandsachen und Lampen ausgenommen)
  const boden = objs.filter((o) => { const t = g.PS.R.types[o.type]; return !t.wall && !t.ceiling; });
  for (const a of boden) for (const b of boden) {
    if (a === b || a.level !== b.level) continue;
    const wa = g.PS.R.types[a.type].w, wb = g.PS.R.types[b.type].w;
    assert.ok(a.x + wa <= b.x || b.x + wb <= a.x, a.id + ' / ' + b.id);
  }
});

test('Wahl „leer“: Kartons; Antippen zeigt den Teddy, Auspacken stellt Möbel auf, ab 3 kommt der Umzugswagen', () => {
  const g = spiel();
  api(g).waehlen(g.S, 'leer');
  assert.strictEqual(d(g).phase, 'einrichten');
  assert.strictEqual(d(g).bunt, 0);
  const kartons = imOrt(g).filter((o) => o.type === T('umzugskarton'));
  assert.strictEqual(kartons.length, 8);
  typ(g, 'umzugskarton').tap(g.S, kartons[0], r(kartons[0]));
  assert.ok(kartons[0].state.open > 0, 'Teddy schaut heraus');
  // Figur hat ausgepackt (use.end) → beim nächsten tickSlow steht das Möbel da
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  for (const k of kartons.slice(0, 3)) typ(g, 'umzugskarton').use.end(g.S, mama, k, false);
  typ(g, 'umzugskarton').use.end(g.S, mama, kartons[3], true);     // unterbrochen: bleibt zu
  g.PS.Packs.def(ID).tickSlow(g.S);
  assert.strictEqual(d(g).ausgepackt, 3);
  assert.strictEqual(imOrt(g).filter((o) => o.type === T('umzugskarton')).length, 5);
  assert.ok(g.PS.Sim.findObj(g.S, T('kuehlschrank')) && g.PS.Sim.findObj(g.S, T('tisch')) && g.PS.Sim.findObj(g.S, T('sofa')));
  assert.ok(d(g).bunt & 1 && d(g).bunt & 2, 'Küche und Wohnzimmer sind bunt');
  assert.ok(g.PS.Sim.findObj(g.S, T('fenster_0')));
  assert.strictEqual(d(g).phase, 'umzug');
  assert.ok(g.PS.Sim.findObj(g.S, T('wagen')));
  assert.ok(g.S.particles.length > 0, 'Funkeln und Schnipsel');
});

test('Umzugswagen: Antippen lässt eine Familie einziehen, Figur auf den Wagen zieht genau sie ein; Wagen fährt davon', () => {
  const g = spiel();
  api(g).waehlen(g.S, 'leer');
  api(g).umzugswagen(g.S);
  const w = g.PS.Sim.findObj(g.S, T('wagen'));
  const papa = g.PS.Sim.findChar(g.S, 'papa');
  assert.ok(typ(g, 'umzugswagen').receive(g.S, w, papa));
  assert.strictEqual(papa.home, ID);
  assert.strictEqual(d(g).phase, 'bewohnt');
  assert.ok(w.state.weg > 0, 'fährt los');
  for (let i = 0; i < 30; i++) typ(g, 'umzugswagen').tick(g.S, w, 0.1);
  g.PS.Packs.def(ID).tickSlow(g.S);
  assert.ok(!g.PS.Sim.findObj(g.S, T('wagen')), 'weggefahren');
  // neuer Wagen (Haus wieder leer gedacht): Antippen = gewürfelte Familie
  const g2 = spiel();
  api(g2).waehlen(g2.S, 'leer');
  api(g2).umzugswagen(g2.S);
  const w2 = g2.PS.Sim.findObj(g2.S, T('wagen'));
  typ(g2, 'umzugswagen').tap(g2.S, w2, r(w2));
  assert.ok(api(g2).bewohner(g2.S).length >= 2);
  assert.ok(g2.PS.Sim.findObj(g2.S, T('hamster')), 'Hamster kommt mit');
});

test('Hamsterkäfig, Pforte, Laterne, Schilder: jedes Antippen tut etwas', () => {
  const g = spiel();
  const k = g.PS.World.addObject(g.S, { type: T('hamsterkaefig'), loc: ID, level: 0, x: 300 });
  typ(g, 'hamsterkaefig').tap(g.S, k, r(k));
  assert.ok(k.state.rennt > 0);
  typ(g, 'hamsterkaefig').tick(g.S, k, 5);
  assert.strictEqual(k.state.rennt, 0);
  const p = g.PS.Sim.findObj(g.S, T('pforte_heim'));
  typ(g, 'gartenpforte_heim').tap(g.S, p, r(p));
  assert.ok(p.state.open > 0);
  assert.strictEqual(typ(g, 'laterne').tap, 'light');
  const sch = g.PS.Sim.findObj(g.S, T('schild_leer'));
  typ(g, 'schild_leer').tap(g.S, sch, r(sch));
  assert.strictEqual(d(g).wahl, 'leer');
  g.PS.Packs.def(ID).tickSlow(g.S);
  assert.ok(!g.PS.Sim.findObj(g.S, T('schild_familie')), 'das andere Schild ist auch weg');
});

test('Bildtafel beim ersten Hinsehen: zwei Bilder, Tippen wählt (ohne Tafel bleiben die Schilder)', () => {
  const g = spiel();
  g.PS.emit('viewChanged', { S: g.S, loc: ID });
  assert.ok(g.PS.UI.panel.isOpen(T('wahl')), 'Tafel ist offen');
  assert.strictEqual(d(g).wahl, null);
  g.PS.UI.panel.close();
  let spec = null;
  g.PS.UI.panel.open = (s) => { spec = s; return true; };
  g.PS.emit('viewChanged', { S: g.S, loc: ID });
  assert.ok(spec && spec.tabs[0].items.length === 2);
  const cc = g.PS.Debug.countingContext();
  g.PS.Art.begin(cc, { camX: 0, viewW: 400, H: 216, extra: 0 });
  for (const it of spec.tabs[0].items) it.draw(g.PS.Art, 10, 10, 48, 44);
  assert.strictEqual(cc.counts.nan, 0);
  spec.tabs[0].items[0].tap(g.S);
  assert.strictEqual(d(g).wahl, 'familie');
});

test('Aktionen: besuchen, plaudern (mit Ring), klingeln → Einladung → übernachten', () => {
  const g = spiel();
  api(g).waehlen(g.S, 'familie');
  const A = g.PS.R.actions;
  const ctx = { phase: 'tag', dl: 1, urgency: () => 40 };
  const mama = g.PS.Sim.findChar(g.S, 'mama'), kind = g.PS.Sim.findChar(g.S, 'kind');
  const pb = A[T('besuchen')].plan(g.S, mama, ctx);
  assert.ok(pb && pb.target === ID && pb.score > 0);
  assert.strictEqual(A[T('besuchen')].plan(g.S, mama, { phase: 'nacht' }), null);
  const nb = api(g).bewohner(g.S).find((c) => c.stage === 'erwachsen' || c.stage === 'senior');
  nb.loc = 'zuhause';
  assert.ok(A[T('plaudern')].plan(g.S, mama, ctx), 'Nachbar steht im Garten');
  assert.ok(A[T('plaudern')].ring.when(g.S, mama, nb) && !A[T('plaudern')].ring.when(g.S, mama, g.PS.Sim.findChar(g.S, 'papa')));
  assert.ok(g.PS.R.icons[A[T('plaudern')].ring.icon]);
  // Nachbarskind klingelt: unsere Kinder sind eingeladen und übernachten abends nebenan
  g.S.clock = 0.4;
  let nk = api(g).bewohner(g.S).find((c) => c.stage === 'kind' || c.stage === 'teen');
  if (!nk) nk = g.PS.Life.spawn(g.S, api(g).wuerfeln(g.S, 'kind'), { loc: ID, level: 0, x: 100 });
  assert.ok(A[T('klingeln')].plan(g.S, nk, ctx));
  A[T('klingeln')].arrive(g.S, nk, {});
  assert.strictEqual(d(g).einladung, g.S.day || 0);
  assert.strictEqual(A[T('uebernachten')].plan(g.S, kind, { phase: 'tag' }), null);
  const pu = A[T('uebernachten')].plan(g.S, kind, { phase: 'abend' });
  assert.ok(pu && g.PS.Sim.findObj(g.S, pu.target).type === 'bed_kid');
});

test('Aktionen über g.rank: Erwachsene besuchen nebenan von selbst (nur mit Kern-Schalter Ausflüge)', () => {
  const g = spiel();
  api(g).waehlen(g.S, 'familie');
  g.S.clock = 0.3;
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  for (const n in mama.needs) mama.needs[n] = 90;
  assert.ok(g.rank(mama).some((p) => p.id === T('besuchen')));
  g.PS.Settings.set('kern', 'ausfluege', false);
  assert.ok(!g.rank(mama).some((p) => p.id === T('besuchen')));
});

test('Würfeln nimmt zufallsFigur von familien-editor', () => {
  const g = spiel();
  const api0 = g.PS.Packs.api;
  const look = { skin: '#123456', hair: '#654321', hairStyle: 'long', outfit: 1, accessories: [] };
  g.PS.Packs.api = (id) => (id === 'familien-editor' ? { zufallsFigur: (S, o) => ({ stage: o.stage, look, voice: { pitch: 300 }, eig: [] }) } : api0(id));
  const sp = api(g).wuerfeln(g.S, 'kind');
  assert.strictEqual(sp.look.skin, '#123456');
  assert.strictEqual(sp.stage, 'kind');
  assert.strictEqual(sp.home, ID);
});

test('Ereignisse: Morgen bringt den Wagen (kein Warten ohne Ende), Klingel nebenan, „Häuser in der Straße: 1“', () => {
  const g = spiel();
  api(g).waehlen(g.S, 'leer');
  g.S.day = 2;
  g.PS.emit('dayStart', { S: g.S, day: 2, weekday: 2, workday: true });
  assert.strictEqual(d(g).phase, 'umzug');
  g.S.day = 3;
  g.PS.emit('dayStart', { S: g.S, day: 3, weekday: 3, workday: true });
  assert.strictEqual(d(g).phase, 'bewohnt', 'Familie zieht spätestens am nächsten Morgen ein');
  const nb = api(g).bewohner(g.S)[0];
  nb.emote = null;
  g.PS.emit('hotspotTapped', { S: g.S, loc: ID, hotspot: g.PS.R.locations[ID].hotspots[0] });
  assert.ok(nb.emote && nb.emote.kind === 'wave', 'jemand winkt an der Tür');
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  assert.strictEqual(g.PS.filter('travelAllowed', true, { S: g.S, e: mama, to: ID }), true);
  g.PS.Settings.set(ID, 'haeuser', '1');
  assert.strictEqual(g.PS.filter('travelAllowed', true, { S: g.S, e: mama, to: ID }), false);
  assert.strictEqual(g.PS.filter('travelAllowed', true, { S: g.S, e: nb, to: ID }), true, 'Bewohner dürfen heim');
  assert.strictEqual(g.PS.R.actions[T('besuchen')].plan(g.S, mama, { phase: 'tag' }), null);
});

test('Spielstand: Unsinn wird gesäubert, Daten überstehen JSON, Neubeginn im Elternmenü', () => {
  const g = spiel();
  const san = g.PS.Packs.def(ID).save.sanitize;
  const leer = san(undefined, 0, g.S);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(leer)), { wahl: null, phase: 'wahl', bunt: 0, ausgepackt: 0, familien: 0,
    besuche: 0, seit: null, umzugTag: null, einladung: null });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san({ wahl: 'x', phase: 7, bunt: 'viel', ausgepackt: -4, einladung: 'heute' }))),
    JSON.parse(JSON.stringify(leer)));
  assert.strictEqual(san({ wahl: 'leer', phase: 'wahl' }).phase, 'einrichten');
  assert.strictEqual(san({ wahl: 'familie', bunt: 999 }).bunt, 63);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san([1, 2]))), JSON.parse(JSON.stringify(leer)));
  api(g).waehlen(g.S, 'leer');
  const vorher = JSON.parse(JSON.stringify(d(g)));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san(JSON.parse(JSON.stringify(d(g)))))), vorher);
  const menu = g.PS.R.ui.parentMenu.find((m) => m.id === T('neu'));
  menu.run(g.S);
  assert.strictEqual(d(g).wahl, null);
  assert.ok(!imOrt(g).some((o) => o.type === T('umzugskarton')));
  assert.ok(g.PS.Sim.findObj(g.S, T('schild_familie')) && g.PS.Sim.findObj(g.S, T('pforte_heim')));
});

test('Spielstand v2: hin und zurück, ohne Pack und wieder mit Pack', () => {
  const g = spiel();
  api(g).waehlen(g.S, 'leer');
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext[ID].wahl, 'leer');
  assert.strictEqual(wieder.S.objects.filter((o) => o.type === T('umzugskarton')).length, 8);
});

test('Geld aus und ohne optionale Packs: Einrichten nebenan ist gratis; Zeichnen ohne Zufall und im Budget', () => {
  const g = spiel();
  assert.strictEqual(g.PS.Wallet.price(T('umzugskarton')), 0);
  assert.strictEqual(g.PS.Wallet.price(T('gartenpforte')), 0);
  assert.ok(g.PS.Wallet.canPay(g.S, 999));
  api(g).waehlen(g.S, 'familie');
  const L = g.PS.R.locations[ID];
  for (const night of [false, true]) {
    const cc = g.PS.Debug.countingContext();
    const view = { camX: 0, viewW: 448, H: 216, extra: 0, loc: ID, night };
    g.PS.Art.begin(cc, view);
    const r0 = g.PS.U.rngCalls();
    L.backdrop(g.PS.Art, g.S, view);
    assert.ok(g.PS.Render.backdropStatic(g.S, L), 'Hintergrund bleibt im Zwischenspeicher');
    g.S._nachbarnLicht = imOrt(g).filter((o) => o.type === T('laterne'));
    const nh = cc.counts.fillRect;
    g.PS.R.render.find((h) => h.id === T('schein')).draw(g.PS.Art, g.S, view);
    assert.ok(cc.counts.fillRect - nh <= 300);
    assert.strictEqual(cc.counts.nan, 0);
    assert.strictEqual(g.PS.U.rngCalls(), r0, 'kein Zufall beim Zeichnen');
  }
});

test('Echte Reise durch die Pforte und Nachbarn aus PS.Life.spawn', () => {
  const g = H.game({ packs: [ID] });
  g.PS.Packs.api(ID).waehlen(g.S, 'familie');
  g.run(5).check();
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  assert.ok(g.PS.Sim.Cmd.travel(g.S, mama, ID, { fromUser: true }));   // vom Kind geschickt (Ausflugsregel der Kernpflege)
  g.run(40).check();
  assert.strictEqual(mama.loc, ID);
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §9, H2 Teil 2): Bilder statt Rechtecke, alte draw-Funktionen als Rückfall
const TYPEN = ['umzugskarton', 'gartenpforte', 'gartenpforte_heim', 'hamsterkaefig', 'umzugswagen', 'schild_familie', 'schild_leer', 'laterne'];
const ZUSTAENDE = [{}, { open: 0.5 }, { open: 1.6 }, { on: true }, { on: false }, { rennt: 2 }, { weg: 0.5 }, { weg: 0.5, open: 1 }, { wiggle: 0.5 }];
const BLATT = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../src/packs/42-nachbarn/art/nachbarn.json'), 'utf8'));

test('HD: jeder Typ zeichnet über sprite, Tag und Nacht, jede Zeit, ohne fehlende Frames und ohne Rechtecke', () => {
  const g = spiel({ strict: true });
  const PS = g.PS;
  assert.ok(PS.Sprites && PS.Sprites.has(T('laterne.an')), 'Blatt nachbarn.json geladen');
  for (const n of TYPEN) {
    const tp = typ(g, n);
    assert.ok(tp.sprite && typeof tp.draw === 'function', n + ': sprite und (bis H3) draw');
    for (const st of tp.spriteStates || []) {
      const name = T(n) + '.' + st;
      assert.ok(PS.Sprites.has(name) || (PS.Sprites.tag(name) || []).length, name + ' fehlt im Blatt');
    }
    const gesehen = new Set();
    for (const state of ZUSTAENDE) {
      for (const night of [false, true]) {
        for (const time of [0, 0.13, 0.37, 0.55, 1.1, 2.9]) {
          g.S.time = time;
          const r = g.draw(T(n), { state, night });
          const was = n + ' ' + JSON.stringify(state) + (night ? ' nachts' : '') + ' t=' + time;
          assert.deepStrictEqual(r.missing, [], was);
          assert.strictEqual(r.drawImage, 1, was + ': genau ein Bild');
          assert.strictEqual(r.fillRect, 0, was + ': keine Rechtecke mehr');
          assert.strictEqual(r.rngCalls, 0, was + ': kein Zufall');
          for (const s of r.sprites) { assert.ok(s.indexOf(T(n) + '.') === 0 || s === T(n), was + ': ' + s); gesehen.add(s); }
        }
      }
    }
    // jeder Frame des Typs ist über die Zustände erreichbar (keine toten Bilder)
    const eigene = Object.keys(BLATT.frames).filter((f) => f.indexOf(T(n) + '.') === 0 || f === T(n));
    assert.deepStrictEqual(eigene.filter((f) => !gesehen.has(f)), [], n + ': unerreichte Frames');
  }
});

test('HD: Wagen fährt als Bild davon (Versatz), Animationen wechseln mit der Zeit, Anker unten links', () => {
  const g = spiel({ strict: true });
  const PS = g.PS;
  const zeichne = (type, state, time, night) => {
    g.S.time = time;
    const cc = PS.Debug.countingContext({ log: true, sprites: true });
    PS.Art.begin(cc, H.VIEW);
    const o = { id: 'probe', type: T(type), loc: 'zuhause', level: 0, x: 100, ext: {},
      state: Object.assign({ wiggle: 0, open: 0 }, typ(g, type).state || {}, state) };
    PS.Art.drawObject(g.S, o, !!night);
    return { log: cc.log.filter((l) => l[0] === 'I'), rect: PS.Loc.of(o).objRect(o) };
  };
  assert.match(zeichne('umzugswagen', {}, 0).log[0], /^I nachbarn:umzugswagen\.zu 100 /);
  assert.match(zeichne('umzugswagen', { weg: 0.5 }, 0).log[0], /^I nachbarn:umzugswagen\.faehrt\.0 145 /, 'halbe Strecke = 45 px weiter');
  assert.match(zeichne('umzugswagen', { weg: 0.5 }, 0.2, true).log[0], /^I nachbarn:umzugswagen\.faehrt\.nacht\.1 /);
  assert.match(zeichne('umzugswagen', { weg: 3, open: 1 }, 0).log[0], /^I nachbarn:umzugswagen\.offen 205 /, 'Klappe offen, ganz weg = 108 px (die Klappe ragt 3 px nach links)');
  // der Versatz kommt über sprite → { name, dx } aus dem Kern; die alte draw-Funktion läuft beim Wegfahren nicht mehr
  const wt = typ(g, 'umzugswagen'), altDraw = wt.draw;
  let gerufen = 0;
  wt.draw = function () { gerufen++; return altDraw.apply(this, arguments); };
  try {
    for (const t of [0, 0.1, 0.3]) for (const night of [false, true]) zeichne('umzugswagen', { weg: 0.7 }, t, night);
  } finally { wt.draw = altDraw; }
  assert.strictEqual(gerufen, 0, 'kein draw-Rückfall beim Wegfahren');
  assert.deepStrictEqual(Object.keys(wt.sprite({ state: { weg: 0.5, open: 0 } }, { time: 0 }, false)).sort(), ['dx', 'name']);
  // Laufrad: 4 Frames je 125 ms; Schild nickt nur kurz (667 ms oben, 2 s ruhig)
  assert.match(zeichne('hamsterkaefig', { rennt: 1 }, 0.13).log[0], /rennt\.1 /);
  assert.match(zeichne('hamsterkaefig', { rennt: 1 }, 0.38).log[0], /rennt\.3 /);
  assert.match(zeichne('schild_familie', {}, 0.3).log[0], /nicken\.0 /);
  assert.match(zeichne('schild_familie', {}, 1.5).log[0], /nicken\.1 /);
  // Anker: Unterkante des Bildes = Unterkante des Rechtecks (Käfig ragt mit dem Dach 2 px nach oben)
  const k = zeichne('hamsterkaefig', {}, 0), f = k.log[0].split(' ');
  assert.strictEqual(+f[3] + +f[5], k.rect.y + k.rect.h);
  assert.strictEqual(+f[5], k.rect.h + 2);
});

test('HD: Ortsbild statt Rechtecken, bunte Zimmer als Tapeten-Teile, ohne fehlende Frames', () => {
  const g = spiel({ strict: true });
  const PS = g.PS;
  const L = PS.R.locations[ID];
  assert.strictEqual(L.backdropSprite, 'ort.' + ID);
  const sz = PS.Sprites.size('ort.' + ID);
  assert.deepStrictEqual([sz.w, sz.h], [2 * L.width, 2 * PS.MAX_H]);
  const bild = (maxZ) => {
    const cc = PS.Debug.countingContext({ log: true, sprites: true });
    PS.Render.frame(cc, g.S, { camX: 0, viewW: L.width, H: 216, extra: 0, loc: ID }, { maxZ });
    return { fill: cc.counts.fillRect, namen: Array.from(cc.log.filter((l) => l[0] === 'I'), (l) => l.split(' ')[1]) };
  };
  const m0 = H.missingNow(PS);
  const himmel = bild(PS.Z.SKY);
  const leer = bild(PS.Z.BACKDROP_DYN);
  assert.ok(leer.namen.includes('ort.' + ID));
  assert.strictEqual(leer.fill, himmel.fill, 'der Hintergrund zeichnet keine Rechtecke mehr');
  assert.ok(!leer.namen.some((n) => n.indexOf('.tapete.') > 0), 'leeres Haus: weiße Tapeten sind im Ortsbild');
  api(g).waehlen(g.S, 'familie');
  const bunt = bild(PS.Z.BACKDROP_DYN);
  assert.deepStrictEqual(bunt.namen.filter((n) => n.indexOf('.tapete.') > 0),
    ['kueche', 'wohnen', 'spielen', 'eltern', 'kinder', 'bad'].map((n) => 'ort.' + ID + '.tapete.' + n));
  assert.strictEqual(bunt.fill, himmel.fill);
  d(g).bunt = 1 << 4;      // ein Zimmer bunt: genau ein Teil
  assert.deepStrictEqual(bild(PS.Z.BACKDROP_DYN).namen.filter((n) => n.indexOf('.tapete.') > 0), ['ort.' + ID + '.tapete.kinder']);
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
});

test('HD: Partikel, Symbole und Bildtafel als Bilder', () => {
  const g = spiel({ strict: true });
  const PS = g.PS;
  const cc = PS.Debug.countingContext({ log: true, sprites: true });
  PS.Art.begin(cc, H.VIEW);
  PS.R.particles[T('span')](PS.Art, { seed: 0.8, t: 0 }, 50, 60);
  PS.R.particles[T('span')](PS.Art, { seed: 0.2, t: 0 }, 50, 60);
  PS.Art.icon(T('zaun'), 5, 5);
  PS.Art.icon(T('haus'), 15, 5);
  let spec = null;
  PS.UI.panel.open = (s) => { spec = s; return true; };
  PS.emit('viewChanged', { S: g.S, loc: ID });
  for (const it of spec.tabs[0].items) it.draw(PS.Art, 10, 10, 48, 44);
  assert.deepStrictEqual(Array.from(cc.log), [
    'I p.nachbarn:span.0 50 60 2 1 1 ', 'I p.nachbarn:span.1 50 60 2 1 1 ',
    'I icon.nachbarn:zaun 5 5 7 7 1 ', 'I icon.nachbarn:haus 15 5 7 7 1 ',
    'I ui.nachbarn:wahl_familie 10 10 48 44 1 ', 'I ui.nachbarn:wahl_leer 10 10 48 44 1 ',
  ]);
  assert.strictEqual(cc.counts.fillRect, 0);
});

test('HD-Rückfall: ohne Bilddaten zeichnen die alten draw-Funktionen (Mischbetrieb bis H3)', () => {
  const g = spiel({ art: false });
  for (const n of TYPEN) {
    for (const state of [{}, { open: 1.6 }, { rennt: 2 }, { weg: 0.5 }]) {
      const r = g.draw(T(n), { state });
      assert.strictEqual(r.drawImage, 0, n);
      assert.ok(r.fillRect > 0 && r.fillRect <= 120, n + ': ' + r.fillRect + ' Rechtecke');
      assert.strictEqual(r.nan, 0);
    }
  }
  const cc = g.PS.Debug.countingContext();
  g.PS.Art.begin(cc, H.VIEW);
  api(g)._ort.backdropDyn(g.PS.Art, g.S);
  assert.strictEqual(cc.counts.fillRect + (cc.counts.drawImage || 0), 0, 'ohne Ortsbild keine Tapeten-Teile (backdrop malt sie)');
});
