// Tests für das Pack grosseltern (Oma-Opa-Haus), Kern-API 2. Schlank nach Elternwunsch „Gas geben“.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'grosseltern', ORT = 'grosseltern:omahaus';
const N = (k) => ID + ':' + k;

function spiel(seed) { return H.game({ packs: [ID], seed: seed || 1 }); }

// Objekt wie im Spiel (für direkte Aufrufe von tap/use, ohne PS.World)
function ding(g, type, x, loc) {
  const t = g.PS.R.types[type];
  const o = { id: 'probe_' + type, type, loc: loc || 'zuhause', level: 0, x: x || 400, ext: {},
    state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0 }, JSON.parse(JSON.stringify(t.state || {}))) };
  g.S.objects.push(o);
  return o;
}
function rect(g, o) { const r = g.PS.Loc.of(o).objRect(o); r.cx = r.x + r.w / 2; return r; }
function toene(g) { const list = []; g.PS.hooks.sfx = (n) => { list.push(n); }; return list; }

test('Registrierung: Dinge, Ort, Aktionen, Töne, Hand-Dinge, Posen ohne Fehler', () => {
  const g = spiel();
  const PS = g.PS, R = PS.R;
  assert.ok(PS.Packs.has(ID));
  assert.strictEqual(PS.Packs.errors().length, 0, JSON.stringify(PS.Packs.errors()));
  assert.strictEqual(PS.Packs.def(ID).coreApi, 2);
  assert.strictEqual(R.items[N('apfel')].zutat, 'apfel', 'Zutaten-Kette');
  const typen = Object.keys(R.types).filter((n) => PS.Packs.owner('types', n) === ID);
  assert.strictEqual(typen.length, 13);
  const L = R.locations[ORT];
  assert.ok(L && L.width === 400 && L.levels.length === 1 && typeof L.backdrop === 'function');
  for (const p of R.placements.filter((x) => x.pack === ID)) {
    assert.strictEqual(p.loc, ORT);
    assert.ok(R.types[p.type], p.type);
    assert.ok(p.x >= 0 && p.x + R.types[p.type].w <= L.width, p.id + ' liegt im Ort');
  }
  for (const a of ['besuchen', 'hinfahren', 'muenze', 'vorlesen', 'zuhoeren', 'backen', 'bratapfel', 'kuchen']) assert.ok(R.actions[N(a)], a);
  for (const a of Object.keys(R.actions)) if (R.actions[a].ring) assert.ok(R.icons[R.actions[a].ring.icon], a);
  for (const s of ['grand_clock_bird', 'grand_rocking', 'grand_knit', 'grand_card']) assert.ok(PS.audio.has(N(s)), s);
  for (const i of ['schal', 'kuchen', 'kuchenstueck', 'apfel', 'bratapfel', 'keks']) assert.strictEqual(typeof R.items[N(i)].draw, 'function', i);
  for (const t of typen) {
    const u = R.types[t].use;
    if (u && u.pose && u.pose.indexOf(ID + ':') === 0) assert.ok(R.poses[u.pose], t + ': Pose ' + u.pose);
  }
  assert.strictEqual(PS.Packs.api(ID).ort(), ORT);
});

test('Antippen: jedes Ding reagiert sofort mit Bild und Ton', () => {
  const g = spiel();
  const PS = g.PS, R = PS.R;
  const ton = toene(g);
  for (const type of Object.keys(R.types).filter((n) => PS.Packs.owner('types', n) === ID)) {
    const t = R.types[type];
    if (typeof t.tap !== 'function') { assert.strictEqual(typeof t.tap, 'string', type); continue; }
    const o = ding(g, type, 300);
    const vorher = JSON.stringify(o.state), teile = g.S.particles.length, n = ton.length;
    t.tap(g.S, o, rect(g, o));
    assert.ok(ton.length > n, type + ': kein Ton');
    assert.ok(JSON.stringify(o.state) !== vorher || g.S.particles.length > teile, type + ': keine sichtbare Reaktion');
  }
  // Durchwechseln und Sonderfälle
  const dose = ding(g, N('keksdose'));
  dose.state.v = 0;
  R.types[N('keksdose')].tap(g.S, dose, rect(g, dose));
  assert.strictEqual(dose.state.v, 1, 'leere Keksdose wird beim Antippen voll');
  const tisch = ding(g, N('memorytisch'));
  R.types[N('memorytisch')].tap(g.S, tisch, rect(g, tisch));
  R.types[N('memorytisch')].tap(g.S, tisch, rect(g, tisch));
  assert.strictEqual(tisch.state.karte, 2);
});

test('Benutzen-Effekte: Stricken ergibt einen Schal, Kekse werden weniger, Bratäpfel garen im glimmenden Ofen', () => {
  const g = spiel();
  const PS = g.PS, R = PS.R, S = g.S;
  const oma = PS.Sim.findChar(S, 'mama');
  const korb = ding(g, N('strickkorb'));
  for (let i = 0; i < 3; i++) R.types[N('strickkorb')].use.end(S, oma, korb, false);
  const api = PS.Packs.api(ID);
  assert.ok(oma.item === N('schal') || api.schal(oma) != null, 'fertiger Schal in der Hand oder um den Hals');
  assert.strictEqual(S.ext[ID].schals, 1);
  assert.strictEqual(korb.state.v, 0);

  const dose = ding(g, N('keksdose'));
  R.types[N('keksdose')].use.end(S, oma, dose, false);
  assert.ok(Math.abs(dose.state.v - 0.8) < 1e-9);

  const ofen = ding(g, N('kachelofen'), 120);
  const T = R.types[N('kachelofen')];
  for (let i = 0; i < 300; i++) T.tick(S, ofen, 0.1);
  assert.strictEqual(ofen.state.bake, 0, 'kalter Ofen gart nicht');
  ofen.state.on = true;
  for (let i = 0; i < 500; i++) T.tick(S, ofen, 0.1);
  assert.strictEqual(ofen.state.bake, 1);
  const papa = PS.Sim.findChar(S, 'papa');
  T.use.end(S, papa, ofen, false);
  assert.strictEqual(ofen.state.bake, 0, 'Bratapfel genommen');
});

test('Benutzen über Cmd.use: Bedürfnisse steigen, Dinge ändern sich', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const kind = PS.Sim.findChar(S, 'kind');
  const faelle = [['keksdose', 'hunger'], ['schaukelstuhl', 'energy'], ['memorytisch', 'fun'], ['strickkorb', 'fun'],
    ['haengematte', 'energy'], ['kachelofen', 'energy'], ['apfelbaum', 'fun'], ['waschtisch', 'hygiene'], ['bett', 'energy']];
  for (const [name, need] of faelle) {
    const o = PS.World.addObject(S, { type: N(name), loc: 'zuhause', level: 0, x: 420 });
    assert.ok(o, name);
    kind.needs[need] = 30;
    assert.ok(PS.Sim.Cmd.use(S, kind, o), name + ': Cmd.use');
    g.run(25);
    assert.ok(kind.needs[need] > 30, name + ': ' + need + ' steigt');
    PS.World.removeObject(S, o.id);
  }
  g.check();
});

test('Aktionen: Münze zustecken, Vorlesen, Kekse backen, Kuchen teilen, Besuch planen', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, A = PS.R.actions;
  S.clock = 0.3;
  const oma = PS.Sim.findChar(S, 'mama'), kind = PS.Sim.findChar(S, 'kind'), papa = PS.Sim.findChar(S, 'papa');
  oma.stage = 'senior';
  kind.mode = 'idle';
  kind.level = oma.level; kind.x = oma.x + 30;
  assert.strictEqual(A[N('muenze')].plan(S, oma).target, 'kind');
  assert.strictEqual(A[N('vorlesen')].plan(S, oma).target, 'kind');
  assert.ok(A[N('muenze')].ring.when(S, oma, kind) && !A[N('muenze')].ring.when(S, kind, oma));
  assert.ok(A[N('vorlesen')].ring.when(S, oma, kind) && !A[N('vorlesen')].ring.when(S, papa, kind), 'Rad: Vorlesen nur mit Oma/Opa');
  PS.Packs.api(ID).zustecken(S, oma, kind);
  assert.strictEqual(A[N('muenze')].plan(S, oma), null, 'nur einmal am Tag je Kind');

  const dose = ding(g, N('keksdose'), oma.x + 20);
  dose.level = oma.level;
  dose.state.v = 0.1;
  assert.strictEqual(A[N('backen')].plan(S, oma).target, dose.id);
  A[N('backen')].done(S, oma, { obj: dose.id }, false);
  assert.strictEqual(dose.state.v, 1);

  papa.item = N('kuchen'); papa.itemData = { stuecke: 4 };
  papa.level = kind.level; papa.x = kind.x + 20;
  assert.ok(A[N('kuchen')].plan(S, papa), 'wer den Kuchen trägt, teilt ihn');
  papa.item = null; papa.itemData = null;

  // Besuch: Großeltern im Omahaus, tagsüber, einmal am Tag
  oma.home = ORT; oma.loc = ORT;
  const p = A[N('besuchen')].plan(S, oma);
  assert.ok(p && p.target === PS.Loc.home);
  S.ext[ID].besuchTag = S.day || 0;
  assert.strictEqual(A[N('besuchen')].plan(S, oma), null);
  S.clock = 0.85;
  S.ext[ID].besuchTag = -1;
  assert.strictEqual(A[N('besuchen')].plan(S, oma), null, 'nachts kein Besuch');

  // Ausflug ins Omahaus: kein eigener Schalter, der Kern-Schalter gilt
  S.clock = 0.3;
  assert.ok(A[N('hinfahren')].plan(S, papa), 'tagsüber, Großeltern da');
  PS.Settings.set('kern', 'ausfluege', false);
  assert.strictEqual(A[N('hinfahren')].plan(S, papa), null);
  assert.ok(!PS.Packs.def(ID).ui.settings.ausfluege);
});

test('Eigene Aktionen in der Autonomie (rank)', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  S.clock = 0.3;
  const oma = PS.Sim.findChar(S, 'mama'), kind = PS.Sim.findChar(S, 'kind');
  PS.Life.setStage(S, oma, 'senior');
  for (const n in oma.needs) oma.needs[n] = 90;
  kind.level = oma.level; kind.x = oma.x + 30; kind.mode = 'idle';
  const ids = g.rank(oma).map((p) => p.id);
  assert.ok(ids.includes(N('muenze')) || ids.includes(N('vorlesen')), ids.join(','));
});

test('Geld aus und ohne optionale Packs: Zustecken bleibt freundlich, nichts wird negativ', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  assert.strictEqual(PS.Wallet.enabled(S), false);
  const oma = PS.Sim.findChar(S, 'mama'), kind = PS.Sim.findChar(S, 'kind');
  const teile = S.particles.length;
  assert.strictEqual(PS.Packs.api(ID).zustecken(S, oma, kind), true);
  assert.ok(kind.item === N('keks') || S.particles.length > teile, 'Keks statt Münze');
  assert.strictEqual(PS.Wallet.balance(S), 0);
  g.run(60).check();
});

test('Schal-Geschenk: von Figur zu Figur wird er um den Hals gelegt', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const mama = PS.Sim.findChar(S, 'mama'), papa = PS.Sim.findChar(S, 'papa');
  const api = PS.Packs.api(ID);
  PS.emit('itemGiven', { S, to: mama, item: N('schal'), data: { f: 1 } });
  assert.strictEqual(api.schal(mama), null, 'selbst gestrickt: bleibt zum Verschenken');
  PS.emit('itemGiven', { S, to: papa, by: mama, item: N('schal'), data: { f: 2 } });
  assert.strictEqual(api.schal(papa), 2);
  assert.strictEqual(papa.ext[ID].schal, 2);
  g.roundtrip();
});

test('Spielstand: Unsinnsdaten werden gesäubert, hin und zurück', () => {
  const g = spiel();
  const san = g.PS.Packs.def(ID).save.sanitize;
  const leer = { oma: null, opa: null, besuchTag: -1, ausflugTag: -1, muenzen: {}, schals: 0, spiele: 0, kuchen: 0, geschichten: 0 };
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san(undefined))), leer);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san([1, 2]))), leer);
  const d = JSON.parse(JSON.stringify(san({ oma: 5, opa: 'c7', schals: 'viel', spiele: 1e12, muenzen: { kind: 3, x: 'nie' }, besuchTag: NaN })));
  assert.deepStrictEqual(d, Object.assign({}, leer, { opa: 'c7', spiele: 1e6, muenzen: { kind: 3, x: -1 } }));
  g.PS.Packs.api(ID).daten(g.S).schals = 4;
  g.roundtrip();
});

test('Spielstand v2: Pack-Daten und Omahaus-Dinge überstehen Laden ohne das Pack', () => {
  const g = spiel();
  g.S.ext[ID].schals = 3;
  const ohneG = g.reload({ exclude: [ID] });
  const wieder = ohneG.reload({});
  assert.strictEqual(wieder.S.ext[ID].schals, 3);
  assert.ok(wieder.S.objects.some((o) => o.type === N('kachelofen') && o.loc === ORT));
});

test('Großeltern wohnen im Omahaus (Stufe senior) und kommen zu Besuch', () => {
  const g = spiel();
  const gross = g.PS.Packs.api(ID).grosseltern(g.S);
  assert.strictEqual(gross.length, 2);
  for (const c of gross) { assert.strictEqual(g.PS.Life.stage(c), 'senior'); assert.strictEqual(c.loc, ORT); }
  // Ohne besuch reisen sie selbst her; bei Ankunft im Zuhause: Ereignis grosseltern:besuch
  const da = [];
  g.PS.on(ID + ':besuch', (e) => da.push(e.c.id));
  g.S.clock = 0.3;
  assert.strictEqual(g.PS.Packs.api(ID).besuchen(g.S), true);
  assert.ok(gross.some((c) => c.item === N('kuchen')), 'Kuchen als Mitbringsel');
  g.run(120);
  assert.ok(da.length >= 1, 'angekommen');
  g.run(480).check();
});

test('Ort zeichnen: Hintergrund, Rauch, Nachtglanz ohne NaN und ohne Zufall', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const L = PS.R.locations[ORT];
  const view = { camX: 0, viewW: 400, H: 216, extra: 0, loc: ORT };
  const cc = PS.Debug.countingContext();
  const r0 = PS.U.rngCalls();
  PS.Art.begin(cc, view);
  L.backdrop(PS.Art, S, view);
  assert.ok(cc.counts.fillRect > 100 && cc.counts.fillRect < 900, 'Hintergrund: ' + cc.counts.fillRect);
  const ofen = ding(g, N('kachelofen'), 128, ORT);
  ofen.state.on = true;
  const lat = ding(g, N('laterne'), 100, ORT);
  lat.state.on = true;
  S.clock = 0.85;
  cc.reset();
  L.backdropDyn(PS.Art, S, view);
  for (const h of PS.R.render) if (PS.Packs.owner('render', h.id) === ID) h.draw(PS.Art, S, view);
  assert.ok(cc.counts.fillRect > 0 && cc.counts.fillRect <= 300);
  assert.strictEqual(cc.counts.nan, 0);
  assert.strictEqual(PS.U.rngCalls(), r0, 'Zeichnen ruft den Zufall nicht auf');
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, H2 Teil 2): Bilder aus art/grosseltern.json und art/ort-omahaus.json
test('HD: jeder Typ zeichnet über sprite (Zustände, Tag/Nacht, Zeit), ohne fehlende Frames und ohne Rechtecke', () => {
  const g = spiel();
  const PS = g.PS;
  const blatt = require('../../src/packs/33-grosseltern/art/grosseltern.json');
  const typen = Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === ID);
  const erreicht = new Set();
  for (const type of typen) {
    const t = PS.R.types[type];
    assert.ok(t.sprite, type + ': sprite fehlt');
    assert.strictEqual(typeof t.draw, 'function', type + ': draw bleibt als Rückfall bis H3');
    for (const v of [undefined, 0, 0.2, 0.5, 0.7, 1]) for (const on of [false, true]) for (const open of [0, 1]) {
      for (const bake of [0, 0.7, 1]) for (const karte of [0, 1, 2, 3, 4, 5, -1]) for (const night of [false, true]) {
        for (let i = 0; i < 20; i++) {
          const o = { type, state: { v, on, open, bake, karte }, ext: {} };
          const r0 = PS.U.rngCalls();
          const name = typeof t.sprite === 'function' ? t.sprite(o, Object.assign({}, g.S, { time: i * 0.11 }), night) : t.sprite;
          assert.strictEqual(PS.U.rngCalls(), r0, type + ': sprite ruft den Zufall auf');
          assert.ok(typeof name === 'string' && PS.Sprites.has(name), type + ': Frame fehlt: ' + name);
          erreicht.add(name);
        }
      }
    }
    for (const night of [false, true]) {
      const r = g.draw(type, { night });
      assert.deepStrictEqual(r.missing, [], type + ': fehlende Frames');
      assert.strictEqual(r.fillRect, 0, type + ': zeichnet noch Rechtecke');
      assert.ok(r.drawImage >= 1 && r.drawImage <= 2, type + ': ' + r.drawImage + ' drawImage');
      assert.ok(r.sprites.some((n) => n.indexOf(type) === 0), type + ': eigenes Bild fehlt im Protokoll');
      assert.strictEqual(r.nan, 0, type + ': NaN');
      assert.strictEqual(r.rngCalls, 0, type + ': Zufall beim Zeichnen');
    }
  }
  // Jeder Typ-Frame des Blatts wird erreicht (die Zeiger der Vogeluhr zeichnet overlay)
  const offen = Object.keys(blatt.frames).filter((n) => typen.some((t) => n === t || n.indexOf(t + '.') === 0) &&
    !/\.zeiger\.\d$/.test(n) && !erreicht.has(n));
  assert.deepStrictEqual(offen, []);
});

test('HD: Code-Teil als overlay (Stundenzeiger der Vogeluhr), Apfelbaum über spriteTheme in der Themenfarbe', () => {
  const g = spiel();
  const PS = g.PS;
  const zeiger = new Set();
  for (let i = 0; i < 8; i++) {
    g.S.clock = i / 16 + 0.01;
    const r = g.draw(N('vogeluhr'));
    assert.strictEqual(r.drawImage, 2, 'Uhr und Zeiger');
    zeiger.add(r.sprites.find((n) => /\.zeiger\.\d$/.test(n)));
  }
  assert.strictEqual(zeiger.size, 8, 'acht Zeigerstellungen über den Tag');
  const baum = PS.R.types[N('apfelbaum')];
  assert.strictEqual(baum.spriteTheme, true, 'Kern färbt das Bild um (statt zweitem Bild im overlay)');
  assert.strictEqual(baum.overlay, undefined);
  const sd = PS.Sprites.draw;
  let pals = [];
  PS.Sprites.draw = function (gg, n, x, y, o) { pals.push((o && o.pal) || null); return sd.apply(this, arguments); };
  let r;
  try {
    r = g.draw(N('apfelbaum'));
    assert.strictEqual(r.drawImage, 1, 'ohne Themenfarbe nur das Bild');
    assert.ok(pals.every((p) => !p), 'Grundfarben wie gemalt');
    assert.ok(PS.Theme.set(ID, { laub: '#e8a33c' }));
    pals = [];
    r = g.draw(N('apfelbaum'));
  } finally { PS.Sprites.draw = sd; }
  assert.strictEqual(r.drawImage, 1, 'ein Bild, umgefärbt');
  assert.ok(pals.some((p) => !!p), 'Laub umgefärbt');
  assert.strictEqual(r.fillRect, 0);
  PS.Theme.clear(ID);
});

test('HD: Ortsbild, Partikel, Pose-Overlays, Symbole und Hand-Dinge aus den Blättern', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, A = PS.Art;
  const L = PS.R.locations[ORT];
  assert.strictEqual(L.backdropSprite, 'ort.' + ORT);
  const gr = PS.Sprites.size(L.backdropSprite);
  assert.deepStrictEqual([gr.w, gr.h], [2 * L.width, 2 * PS.MAX_H]);
  // Ganzes Bild im Omahaus, Tag und Nacht: Ortsbild und alle Dinge aus Frames, nichts fehlt
  const m0 = H.missingNow(PS);
  for (const clock of [0.3, 0.85]) {
    S.clock = clock;
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Render.frame(cc, S, { camX: 0, viewW: 400, H: 216, extra: 0, loc: ORT }, { maxZ: PS.Z.SELECT });
    assert.ok(cc.sprites.includes('ort.' + ORT), 'Ortsbild gezeichnet');
    for (const pl of PS.R.placements.filter((x) => x.pack === ID)) assert.ok(cc.sprites.some((n) => n.indexOf(pl.type) === 0), pl.id + ' als Bild');
    assert.strictEqual(cc.counts.nan, 0);
  }
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
  // Partikel: ein drawImage, Variante nach Wollfarbe bzw. Bilderblase nach seed
  const view = Object.assign({ loc: 'zuhause' }, H.VIEW);
  const zaehle = (fn) => { const c = PS.Debug.countingContext({ sprites: true }); A.begin(c, view); fn(); return c; };
  for (const [kind, color, seed, frame] of [[N('knaeuel'), PS.C.blue, 0, 'p.' + N('knaeuel') + '.1'],
    [N('knaeuel'), null, 0, 'p.' + N('knaeuel') + '.0'], [N('keks'), null, 0, 'p.' + N('keks')],
    [N('muenze'), null, 0, 'p.' + N('muenze')], [N('bild'), null, 0.99, 'p.' + N('bild') + '.2']]) {
    const c = zaehle(() => A.drawParticles({ particles: [{ kind, x: 100.3, y: 100, vx: 0, vy: 0, t: 0.1, life: 1, color, g: 0,
      floor: null, seed, loc: 'zuhause' }] }, view));
    assert.deepStrictEqual([c.counts.fillRect, c.counts.drawImage, Array.from(c.sprites)], [0, 1, [frame]], kind);
  }
  // Pose-Overlays: Nadeln und Strickstück, Bilderbuch
  const F = { handL: { x: 100, y: 150 }, handR: { x: 108, y: 150 } };
  let c = zaehle(() => PS.R.poses[N('stricken')].overlay(S, {}, F));
  assert.deepStrictEqual([c.counts.fillRect, c.counts.drawImage], [0, 3]);
  c = zaehle(() => PS.R.poses[N('vorlesen')].overlay(S, {}, F));
  assert.deepStrictEqual([c.counts.fillRect, Array.from(c.sprites)], [0, ['pose.' + N('vorlesen') + '.over']]);
  // Symbole: Aktionsrad und Album-Sticker; das Ortssymbol bleibt die 7×7-Karte (Bild liegt bereit)
  c = zaehle(() => {
    for (const i of ['muenze', 'buch', 'kuchen']) A.icon(N(i), 10, 10);
    for (const s of ['schal', 'kuchen', 'buch', 'memory']) PS.Packs.api(ID).stickerBild(s)(10, 10);
  });
  assert.deepStrictEqual([c.counts.fillRect, c.counts.drawImage], [0, 7]);
  assert.ok(L.icon.rows.length === 7 && PS.Sprites.has('icon.' + ORT), 'Ortssymbol: Karte und Bild');
  // Hand-Dinge: Frame mit Handpunkt (die Figuren-Pipeline aus hd/figuren nimmt ihn), draw bleibt
  for (const i of ['schal', 'kuchen', 'kuchenstueck', 'apfel', 'bratapfel', 'keks']) {
    const it = PS.R.items[N(i)];
    assert.strictEqual(it.sprite, 'item.' + N(i));
    const f = PS.Sprites.frame(it.sprite);
    assert.ok(f && f.pivot, i + ': Frame mit Handpunkt');
  }
  // Figurenteile liegen für die Figuren-Pipeline bereit (Brille, Dutt je Kopfklasse, Schal je Rumpfklasse und Farbe)
  for (const k of ['k8', 'k9', 'k10']) {
    assert.ok(PS.Sprites.has('fig.zub.' + k + '.' + N('brille')), k);
    assert.ok(PS.Sprites.has('fig.haar.' + k + '.' + N('dutt') + '.vorn'), k);
  }
  for (const b of ['b6x3', 'b6x4', 'b7x5', 'b8x7', 'b8x8']) for (let f = 0; f < 4; f++) assert.ok(PS.Sprites.has('fig.hals.' + b + '.' + N('schal') + '.v' + f));
});

// HD-Fix (QA hd, Integrator): Schal als Bild, Nachtglas, Türöffnung nachts ohne Lichtnaht
test('HD-Fix: Schal am Hals über charLayers.sprite (Pivot am Hals), Rückfall draw für fremde Rumpfklassen', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const kind = PS.Sim.findChar(S, 'kind');
  const schal = PS.R.charLayers.find((l) => l.id === N('schal'));
  assert.strictEqual(typeof schal.sprite, 'function');
  assert.strictEqual(typeof schal.draw, 'function', 'Code bleibt Rückfall');
  PS.Packs.api(ID).schalUmlegen(S, kind, 2);
  for (const b of ['b6x3', 'b6x4', 'b7x5', 'b8x7', 'b8x8']) {
    const name = schal.sprite(kind, S, { b });
    assert.strictEqual(name, 'fig.hals.' + b + '.' + N('schal') + '.v2');
    assert.ok(PS.Sprites.has(name), name);
  }
  // Im Bild: der Frame des Schals erscheint bei der Figur (ein drawImage, kein Rechteck-Schal)
  const view = { camX: 0, viewW: PS.Loc.get(kind.loc || PS.Loc.home).width, H: 216, extra: 0, loc: kind.loc || PS.Loc.home };
  S.clock = 0.3;
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Render.frame(cc, S, view, { maxZ: PS.Z.SELECT });
  assert.ok(cc.sprites.some((n) => n.indexOf('fig.hals.') === 0 && n.endsWith('.' + N('schal') + '.v2')), 'Schal als Bild');
  assert.strictEqual(cc.counts.nan, 0);
});

test('HD-Fix: Nachtglas mit Sternen über den Fenstern, Türöffnung nachts so dunkel wie die Zimmer', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const GLAS = 'ort.' + ORT + '.fenster.nacht';
  assert.ok(PS.Sprites.has(GLAS), 'Teilbild Nachtglas');
  const view = { camX: 0, viewW: 400, H: 216, extra: 0, loc: ORT };
  const bild = (clock) => {
    S.clock = clock;
    const cc = PS.Debug.countingContext({ sprites: true, log: true });
    PS.Render.frame(cc, S, view, { maxZ: PS.Z.SELECT });
    assert.strictEqual(cc.counts.nan, 0);
    return cc;
  };
  const glasAlpha = (cc) => { const l = cc.log.find((x) => x.indexOf('I ' + GLAS + ' ') === 0); return l ? Number(l.split(' ')[6]) : null; };
  // Nachtfarbe '#141838' auf den Zimmern (Stube 124–240, Kammer 244–312) und auf der Tür (240–244), Raster 2×
  const dunkel = (cc, x, w) => {
    const l = cc.log.find((e) => e.indexOf(2 * x + ',' + 2 * 126 + ',' + 2 * w + ',') === 0 && e.indexOf('#141838') > 0);
    return l ? Number(l.split(',').pop()) : 0;
  };
  // Tag: Fenster wie gemalt, Tür nicht abgedunkelt
  let cc = bild(0.3);
  assert.strictEqual(glasAlpha(cc), null);
  assert.strictEqual(dunkel(cc, 240, 4), 0);
  // Dämmerung: Nachtglas halb, Nacht: ganz
  assert.ok(Math.abs(glasAlpha(bild(0.725)) - 0.5) < 1e-6, 'Dämmerung weich');
  cc = bild(0.85);
  assert.strictEqual(glasAlpha(cc), 1);
  // beide Zimmer ohne Licht: Tür genauso dunkel wie die Zimmer, keine helle Naht
  const stube = dunkel(cc, 124, 116), kammer = dunkel(cc, 244, 68), tuer = dunkel(cc, 240, 4);
  assert.ok(stube > 0.3 && Math.abs(stube - kammer) < 1e-6, 'Zimmer dunkel: ' + stube + ' / ' + kammer);
  assert.ok(Math.abs(tuer - stube) < 1e-6, 'Tür wie die Zimmer: ' + tuer);
  // Licht in der Kammer: die Tür liegt dazwischen (halb so dunkel)
  const lampe = S.objects.find((o) => o.id === N('kammerlampe'));
  assert.ok(lampe, 'Kammerlampe');
  lampe.state.on = true;
  cc = bild(0.85);
  assert.strictEqual(dunkel(cc, 244, 68), 0, 'Kammer hell');
  assert.ok(Math.abs(dunkel(cc, 240, 4) - stube / 2) < 1e-6, 'Tür zwischen hell und dunkel');
});
