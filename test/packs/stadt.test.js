// Tests für das Pack „Stadt“ (43). Schlank nach Elternwunsch: Registrieren, Antippen, Benutzen-Logik,
// eigene Aktionen, Geld (an/aus), Spielstand, Zeichnen, dazu echte Abläufe im Kern (Reisen, Benutzen, Zustände).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const H = require('../helpers/harness');

const T = (n) => 'stadt:' + n;

// Kleines Test-Geld-Pack (Anbieter für PS.Wallet), als Datei im Temp-Ordner
let GELD = null;
function geldDatei() {
  if (GELD) return GELD;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-stadt-'));
  GELD = path.join(dir, '90-testgeld.js');
  fs.writeFileSync(GELD, `(function (PS) {
    PS.Packs.register({ id: 'testgeld', version: 1, coreApi: 2,
      conditions: { 'testgeld:schniefig': { icon: 'heart', dauerMax: 300, seek: false } },
      provides: { wallet: {
        enabled: (S) => true,
        balance: (S) => S._geld || 0,
        canPay: (S, n) => (S._geld || 0) >= n,
        pay(S, n) { if ((S._geld || 0) < n) return false; S._geld = (S._geld || 0) - n; return true; },
        earn(S, n) { S._geld = (S._geld || 0) + n; },
        wish(S, w) { (S._wuensche || (S._wuensche = [])).push(w); },
      } } });
  })(globalThis.PS = globalThis.PS || {});`);
  return GELD;
}
process.on('exit', () => { if (GELD) fs.rmSync(path.dirname(GELD), { recursive: true, force: true }); });

function spiel(opts) { return H.game(Object.assign({ packs: ['stadt'] }, opts || {})); }
// Objekt aus den Platzierungen der Stadt
function obj(g, type) {
  const o = g.S.objects.find((x) => x.type === type && x.loc === 'stadt');
  assert.ok(o, type + ' steht in der Stadt');
  return o;
}
const rect = (g, o) => { const r = g.PS.Loc.of(o).objRect(o); return { x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + Math.floor(r.w / 2) }; };
const tap = (g, o) => g.PS.R.types[o.type].tap(g.S, o, rect(g, o));
const tick = (g, o, sec) => { const f = g.PS.R.types[o.type].tick; for (let i = 0; i < sec * 10; i++) f(g.S, o, 0.1); };
const api = (g) => g.PS.Packs.def('stadt').api;
const daten = (g) => api(g).daten(g.S);

test('Pack aktiviert: Ort, Typen, Hand-Dinge, Aktionen, Töne, Arbeitsplätze für berufe', () => {
  const g = spiel();
  const PS = g.PS;
  assert.strictEqual(JSON.stringify(PS.Packs.errors()), '[]');
  assert.ok(PS.Packs.has('stadt'));
  const L = PS.R.locations.stadt;
  assert.ok(L && L.width >= 700 && L.entry && L.icon.rows.length === 7);
  const types = Object.keys(PS.R.types).filter((n) => n.startsWith('stadt:'));
  assert.ok(types.length >= 16, types.length + ' Typen');
  for (const n of types) {
    const t = PS.R.types[n];
    assert.ok(t.tap, n + ': tap fehlt');
    if (t.use && t.use.sfx) assert.ok(PS.audio.has(t.use.sfx), n + ': ' + t.use.sfx);
  }
  for (const s of ['shop_beep', 'shop_bell', 'bake_knead', 'doc_stethoscope', 'fire_pole', 'fire_ladder', 'fire_siren']) assert.ok(PS.audio.has(T(s)), s);
  for (const b of ['laden', 'baeckerei', 'praxis', 'feuerwache']) {
    assert.ok(types.some((n) => (PS.R.types[n].tags || []).includes('arbeitsplatz:' + b)), 'arbeitsplatz:' + b);
  }
  for (const a of ['einkaufen', 'bezahlen', 'loeschen', 'katze_retten']) assert.ok(PS.R.actions[T(a)], a);
  for (const i of ['apfel', 'brot', 'lolli', 'ball', 'teddy', 'brezel', 'kuchen', 'tee']) assert.ok(PS.R.items[T(i)], i);
  assert.strictEqual(PS.R.items[T('apfel')].zutat, 'apfel', 'Zutat für kochen');
  // Platzierungen liegen alle im eigenen Ort und innerhalb seiner Breite
  for (const p of PS.R.placements.filter((x) => x.pack === 'stadt')) {
    assert.strictEqual(p.loc, 'stadt');
    assert.ok(p.x >= 0 && p.x + PS.R.types[p.type].w <= L.width, p.id);
  }
});

test('Antippen: Regal, Teig, Vitrine und Liege wechseln durch, Kasse piept, Tier auf der Liege', () => {
  const g = spiel();
  const regal = obj(g, T('ladenregal')), knet = obj(g, T('knettisch')), liege = obj(g, T('liege'));
  const kasse = obj(g, T('kasse')), vitrine = obj(g, T('vitrine'));
  const w0 = regal.state.ware;
  tap(g, regal);
  assert.strictEqual(regal.state.ware, (w0 + 1) % 5);
  const f0 = knet.state.form;
  tap(g, knet);
  assert.strictEqual(knet.state.form, (f0 + 1) % 4);
  tap(g, vitrine);
  assert.ok(vitrine.state.open > 0);
  liege.state.unters = 0;
  for (let i = 0; i < 4; i++) tap(g, liege);
  assert.strictEqual(liege.state.unters, 4);
  assert.strictEqual(liege.state.pflaster, 1, 'Sternpflaster bleibt am Teddy');
  tap(g, kasse);
  assert.ok(kasse.state.open > 0);
  // Tier auf Liege: Bürste und Leckerli, Ereignis übernommen
  const e = { S: g.S, pet: { id: 'katze' }, onObject: liege, handled: false };
  g.PS.Packs.def('stadt').on.petDropped(e);
  assert.strictEqual(e.handled, true);
  g.check();
});

test('Feuerwehr: Antippen löscht das Lagerfeuer (3 Stufen), holt das Kätzchen, Tatütata höchstens alle 20 s', () => {
  const g = spiel();
  const auto = obj(g, T('feuerwehrauto')), feuer = obj(g, T('lagerfeuer')), baum = obj(g, T('baum'));
  feuer.state.brennt = 1;
  baum.state.katze = 1;
  g.S.time = 50;
  tap(g, auto);
  assert.strictEqual(feuer.state.brennt, 0, 'erst wird gelöscht');
  assert.strictEqual(feuer.state.aus, 1);
  assert.ok(auto.state.blau > 0 && auto.state.rb > 0);
  const t0 = auto.state._sirene;
  assert.strictEqual(t0, 50);
  tick(g, feuer, 1.2);
  assert.strictEqual(feuer.state.aus, 0, 'Flammen sind in gut 1 s aus');
  assert.strictEqual(daten(g).geloescht, 1);
  // zweites Antippen: Kätzchen; Sirene nicht schon wieder
  g.S.time = 55;
  tap(g, auto);
  assert.strictEqual(auto.state._sirene, t0);
  assert.ok(baum.state.rettung > 0);
  tick(g, baum, 2);
  assert.strictEqual(baum.state.katze, 0);
  assert.strictEqual(daten(g).gerettet, 1);
  // Feuer greift nicht über: nur das Lagerfeuer hat brennt, nichts sonst
  assert.ok(g.S.objects.every((o) => o.type === T('lagerfeuer') || !o.state.brennt));
  // morgens glimmt es wieder (Elternschalter Standard an)
  g.PS.Packs.def('stadt').on.dayStart({ S: g.S, day: 1, weekday: 1, workday: true });
  assert.strictEqual(feuer.state.brennt, 1);
  g.check();
});

test('Kasse ohne Geld-Pack: alles gratis, Ware ist danach bezahlt', () => {
  const g = spiel();
  const kasse = obj(g, T('kasse'));
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  mama.item = T('teddy'); mama.itemData = { laden: 1 };
  assert.strictEqual(api(g).kassieren(g.S, mama, kasse), true);
  assert.strictEqual(mama.itemData, null);
  assert.strictEqual(mama.item, T('teddy'));
  assert.strictEqual(daten(g).gekauft, 1);
  assert.strictEqual(api(g).kassieren(g.S, mama, kasse), false, 'nichts mehr zu bezahlen');
});

test('Mit Geld: Grundlebensmittel gratis, Leckerei kostet, reicht es nicht → Wunschzettel, nie negativ; Verkaufen bringt Münzen', () => {
  const g = spiel({ extra: [geldDatei()] });
  const PS = g.PS, S = g.S;
  assert.ok(PS.Wallet.enabled(S));
  const kasse = obj(g, T('kasse'));
  const mama = PS.Sim.findChar(S, 'mama');
  S._geld = 0;
  mama.item = T('apfel'); mama.itemData = { laden: 1 };
  assert.strictEqual(api(g).kassieren(S, mama, kasse), true, 'Apfel ist gratis');
  mama.item = T('lolli'); mama.itemData = { laden: 1 };
  assert.strictEqual(api(g).kassieren(S, mama, kasse), false);
  assert.strictEqual(JSON.stringify(S._wuensche), JSON.stringify([{ item: T('lolli') }]));
  assert.strictEqual(S._geld, 0);
  // Schicht an der Kasse: Kundschaft kauft höchstens verkaufMax-mal
  const papa = PS.Sim.findChar(S, 'papa');
  const u = PS.R.types[T('kasse')].use;
  u.start(S, papa, kasse);
  kasse.occ = [papa.id, null]; papa.mode = 'use';
  tick(g, kasse, 10);
  u.end(S, papa, kasse, false);
  const max = PS.Packs.def('stadt').tune.verkaufMax;
  assert.strictEqual(S._geld, max);
  assert.strictEqual(daten(g).verkauft, max);
  assert.strictEqual(kasse.state.kz, 0);
  // jetzt reicht es für den Lolli
  mama.item = T('lolli'); mama.itemData = { laden: 1 };
  assert.strictEqual(api(g).kassieren(S, mama, kasse), true);
  assert.strictEqual(S._geld, max - 1);
});

test('Gezeichnete Kundschaft antippen: wiedererkennbare echte Figur statt Doppelgänger', () => {
  const g = spiel(), { PS, S } = g, o = obj(g, T('kasse'));
  o.state.open = 1.2; o.state.kv = 2;
  const r = PS.Loc.of(o).objRect(o), x = r.x - 9, y = r.y + r.h - 10;
  const n = S.chars.length;
  assert.strictEqual(PS.emit('worldTapped', { S, loc: 'stadt', x, y, handled: false }).handled, true);
  const c = api(g).kundeAktiv(S, 2);
  assert.ok(c && c.loc === 'stadt');
  assert.strictEqual(S.chars.length, n + 1);
  assert.strictEqual(PS.emit('worldTapped', { S, loc: 'stadt', x, y, handled: false }).handled, false, 'echte Figur hat ihren eigenen Treffertest');
  assert.strictEqual(S.chars.length, n + 1);
  const id = c.id;
  assert.strictEqual(PS.Packs.def('stadt').save.sanitize(daten(g)).kunden[2], id);
  PS.Life.remove(S, id, 'heimweg');
  assert.ok(!PS.Sim.findChar(S, id));
  assert.strictEqual(PS.emit('worldTapped', { S, loc: 'stadt', x, y, handled: false }).handled, true);
  assert.strictEqual(api(g).kundeAktiv(S, 2).id, id, 'derselbe Kunde kommt zurück');
  assert.strictEqual(S.chars.length, n + 1);
});

test('Eigene Aktionen: löschen, Kätzchen retten, bezahlen, einkaufen (plan)', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const feuer = obj(g, T('lagerfeuer')), baum = obj(g, T('baum'));
  obj(g, T('kasse')); obj(g, T('ladenregal'));
  const mama = PS.Sim.findChar(S, 'mama'), kind = PS.Sim.findChar(S, 'kind');
  mama.loc = 'stadt'; kind.loc = 'stadt';
  const plan = (id, c) => PS.R.actions[T(id)].plan(S, c, { dl: 1, phase: 'tag' });
  feuer.state.brennt = 1;
  assert.ok(plan('loeschen', mama).score > 0);
  assert.strictEqual(PS.R.actions[T('loeschen')].stages.includes('kind'), false, 'Kind-Figuren gehen nicht ans Feuer');
  feuer.state.brennt = 0;
  assert.strictEqual(plan('loeschen', mama), null);
  baum.state.katze = 1;
  assert.ok(plan('katze_retten', mama).score > 0);
  kind.item = T('lolli'); kind.itemData = { laden: 1 };
  assert.ok(plan('bezahlen', kind).score >= 50, 'mit unbezahlter Ware zur Kasse');
  assert.ok(plan('einkaufen', mama).score > 0);
  mama.item = T('apfel');
  assert.strictEqual(plan('einkaufen', mama), null, 'mit vollen Händen nicht');
  assert.strictEqual(plan('einkaufen', Object.assign({}, mama, { item: null })) !== null, true);
  // Nacht: nicht einkaufen
  assert.strictEqual(PS.R.actions[T('einkaufen')].plan(S, Object.assign({}, mama, { item: null }), { dl: 0 }), null);
  // Von zu Hause: nur mit Kern-Schalter und nie, wenn ein Kind ohne große Figur zurückbliebe
  const papa = PS.Sim.findChar(S, 'papa');
  kind.loc = 'zuhause';
  assert.strictEqual(plan('einkaufen', papa), null, 'Kind bliebe allein zu Hause');
  mama.loc = 'zuhause';
  assert.ok(plan('einkaufen', papa), 'Mama bleibt beim Kind');
  PS.Settings.set('kern', 'ausfluege', false);
  assert.strictEqual(plan('einkaufen', papa), null, 'Kern-Schalter aus');
});

test('Spielstand: Unsinnsdaten werden gesäubert, hin und zurück', () => {
  const g = spiel();
  const def = g.PS.Packs.def('stadt');
  const leer = { verkauft: 0, gekauft: 0, gebacken: 0, untersucht: 0, geloescht: 0, gerettet: 0 };
  assert.deepStrictEqual(Object.assign({}, def.save.sanitize(null)), leer);
  assert.deepStrictEqual(Object.assign({}, def.save.sanitize({ verkauft: 'viel', gekauft: -3, gebacken: 1e99, geloescht: 2.7, x: {} })),
    Object.assign({}, leer, { gebacken: 1e6, geloescht: 2 }));
  g.run(5).check();
  g.roundtrip();
});

test('Zeichnen: Sonderzustände, Ort, Nacht und Lichter ohne Zufall und NaN, im Budget', () => {
  const g = spiel();
  const PS = g.PS;
  const st = (t, s) => Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0 }, PS.R.types[t].state || {}, s);
  const faelle = [['feuerwehrauto', { leiter: 1.5, rb: 2, spritz: 1, blau: 2 }], ['baum', { katze: 1, rettung: 0.8 }],
    ['lagerfeuer', { brennt: 0, aus: 0.5 }], ['liege', { open: 1, unters: 0 }], ['kasse', { kz: 1, kunde: 0.2, kv: 3 }],
    ['vitrine', { kz: 1, wiggle: 1 }], ['backofen', { on: true, form: 1 }], ['knettisch', { form: 2, wiggle: 1 }]];
  for (const [t, s] of faelle) {
    for (const night of [false, true]) {
      const r = g.draw(T(t), { state: st(T(t), s), night });
      assert.ok(r.fillRect <= 120 && r.nan === 0 && r.rngCalls === 0, t + ': ' + JSON.stringify(r));
      // HD: alles als Bild (Typ + Auflagen), keine Rechtecke, kein fehlender Frame
      assert.ok(r.fillRect === 0 && r.drawImage >= 1 && r.drawImage <= 4 && r.missing.length === 0, t + ' (HD): ' + JSON.stringify(r));
    }
  }
  const L = PS.R.locations.stadt;
  const view = { camX: 0, viewW: 780, H: 216, extra: 24, loc: 'stadt' };
  g.S.clock = 0.85;
  const auto = obj(g, T('feuerwehrauto')); auto.state.blau = 2;
  obj(g, T('laterne')); obj(g, T('lagerfeuer')).state.brennt = 1;
  const teile = [['backdrop', (A) => L.backdrop(A, g.S, view)], ['backdropDyn', (A) => L.backdropDyn(A, g.S, view)],
    ['night', (A) => L.night(A, g.S, view, 1)], ['licht', (A) => PS.R.render.find((h) => h.id === T('licht')).draw(A, g.S, view)]];
  for (const [name, f] of teile) {
    const cc = PS.Debug.countingContext();
    const r0 = PS.U.rngCalls();
    PS.Art.begin(cc, view);
    f(PS.Art);
    assert.strictEqual(cc.counts.nan, 0, name + ': NaN');
    assert.strictEqual(PS.U.rngCalls() - r0, 0, name + ': Zufall');
    if (name !== 'backdrop') assert.ok(cc.counts.fillRect <= 300, name + ': ' + cc.counts.fillRect);
  }
});

// hd-2: Die Kamera darf um die Ortsleiste über den linken Rand (Kern); der Rand zeigt die äußerste Spalte des
// Ortsbilds. Die eigene Nacht der Stadt muss ihn mit abdunkeln, sonst steht nachts ein heller Streifen unter der Leiste.
test('Nacht dunkelt auch den Rand links neben der Stadt ab (Kamera unter der Ortsleiste)', () => {
  const g = spiel();
  const PS = g.PS, L = PS.R.locations.stadt;
  for (const camX of [-26, 0, 400]) {
    const view = { camX, viewW: 380, H: 216, extra: 24, loc: 'stadt' };
    const cc = PS.Debug.countingContext({ log: true });
    PS.Art.begin(cc, view);
    L.night(PS.Art, g.S, view, 1);
    const rects = cc.log.filter((e) => !e.startsWith('I ')).map((e) => e.split(',').map((v, i) => (i < 4 ? +v : v)));
    // jede Zeile y des Bildes (Himmel, Band, Läden, Straße) ist an der linken Bildkante abgedunkelt
    for (const y of [-20, 50, 120, 150, 200, 215]) {
      const links = Math.min(camX, 0);
      assert.ok(rects.some(([x, ry, w, h]) => x <= links && x + w > links && ry <= y && ry + h > y), 'camX ' + camX + ', y ' + y);
    }
    assert.strictEqual(cc.counts.nan, 0);
  }
});

// QA: Album ruft draw(x, y, grau). Früher draw(a, x, y) → Fehler beim Durchblättern → Stadt in Quarantäne.
test('Pflaster-Sticker im Album: grau und gefunden ohne Fehler, Stadt bleibt an', () => {
  const g = spiel({ packs: ['stadt', 'album'] });
  const PS = g.PS, al = PS.Packs.api('album');
  assert.ok(al.sticker().includes(T('pflaster')));
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, { camX: 0, viewW: 352, H: 216, extra: 0 });
  const r0 = PS.U.rngCalls();
  for (let i = 0; i < 4; i++) {
    for (const grau of [true, false]) {
      cc.reset();
      al.zeichneSticker(T('pflaster'), 10, 20, grau);
      assert.ok(cc.counts.fillRect >= 4 && cc.counts.fillRect <= 30 && cc.counts.nan === 0, grau + ': ' + JSON.stringify(cc.counts));
    }
  }
  assert.strictEqual(PS.U.rngCalls() - r0, 0);
  assert.ok(!PS.Packs.blocked('stadt'));
  assert.strictEqual(JSON.stringify(PS.Packs.errors()), '[]');
});

// ---------------------------------------------------------------------------
// HD-Bilder (plan/04 §5, §9): Typen, Auflagen, Ortsbild, Nachtfenster, Hand-Dinge, Partikel, Kleidung, Sticker
const STADT_ART = JSON.parse(fs.readFileSync(path.join(__dirname, '../../src/packs/43-stadt/art/stadt.json'), 'utf8'));
const HD_RASTER = [{}, { on: true }, { open: 1 }, { open: 0.5 }, { wiggle: 1 }, { open: 1.2, wiggle: 0.6 },
  { ware: 1, wiggle: 1 }, { ware: 2, wiggle: 1 }, { ware: 3, wiggle: 1 }, { ware: 4, wiggle: 1 },
  { form: 1, wiggle: 1 }, { form: 2, wiggle: 1 }, { form: 3, wiggle: 1 }, { form: 1, on: true }, { form: 2, on: true },
  { kz: 1, kunde: 1, kv: 0 }, { kz: 1, kunde: 1, kv: 1 }, { kz: 1, kunde: 0.2, kv: 2 }, { kz: 1, kunde: 1, kv: 3 },
  { unters: 0, open: 1 }, { unters: 1, open: 1, pflaster: 1 }, { unters: 2, open: 1 }, { unters: 3, open: 1, pflaster: 1 },
  { unters: 4, open: 1 }, { pflaster: 1 }, { unters: 0, open: 1, pflaster: 1 }, { unters: 2, open: 1, pflaster: 1 },
  { unters: 1, open: 1 }, { unters: 3, open: 1 },
  { leiter: 1.5, rb: 2, spritz: 1, blau: 2 }, { leiter: 2.8 }, { leiter: 2.6 }, { blau: 1 },
  { brennt: 0, aus: 0.9 }, { brennt: 0, aus: 0.5 }, { brennt: 0, aus: 0.2 }, { brennt: 0, aus: 0 },
  { katze: 1 }, { katze: 1, rettung: 1.5 }, { katze: 1, rettung: 1.0 }, { katze: 1, rettung: 0.8 }, { katze: 1, rettung: 0.1 },
  { form: 3 }, { kuchen: 0 }, { kuchen: 0, open: 1 }, { open: 0.7 }, { open: 0.1 }, { on: false }];
const HD_ZEITEN = [0, 0.2, 0.37, 0.5, 1.1, 2.0, 2.9, 6.0];

test('HD: jeder Typ zeichnet über sprite ohne fehlende Frames (Zustände, besetzt, Nacht, Zeit); Auflagen als Bilder', () => {
  const g = spiel({ strict: true });
  const PS = g.PS;
  const st = (t, s) => Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0 }, PS.R.types[t].state || {}, s);
  const typen = Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === 'stadt').sort();
  assert.strictEqual(typen.length, 19, 'alle 19 Typen einschließlich der Café-Galerie');
  const gesehen = new Set();
  for (const t of typen) {
    const tp = PS.R.types[t];
    assert.ok(tp.sprite != null, t + ': sprite');
    assert.strictEqual(typeof tp.draw, 'function', t + ': draw bleibt als Rückfall (bis H3)');
    for (const s of HD_RASTER) {
      for (const night of [false, true]) {
        for (const time of HD_ZEITEN) {
          g.S.time = time;
          const r = g.draw(t, { state: st(t, s), night });
          const wo = t + ' ' + JSON.stringify(s) + (night ? ' nachts' : '') + ' t=' + time;
          assert.deepStrictEqual(r.missing, [], wo + ': fehlende Frames');
          assert.strictEqual(r.fillRect, 0, wo + ': Rechtecke statt Bild');
          assert.ok(r.drawImage >= 1 && r.fillRect + r.drawImage <= 12, wo + ': ' + r.drawImage + ' drawImage');
          assert.strictEqual(r.nan + r.rngCalls, 0, wo + ': NaN oder Zufall');
          for (const n of r.sprites) gesehen.add(n);
          // besetzt (o.occ): eigene Frames für Liege, Cafétisch, Wagen, Waage
          const o = { id: 'p', type: t, loc: 'stadt', level: 0, x: 100, occ: ['jemand'], state: st(t, s) };
          const name = typeof tp.sprite === 'function' ? tp.sprite(o, g.S, night) : tp.sprite;
          assert.ok(PS.Sprites.has(name), wo + ' besetzt: ' + name + ' fehlt');
          gesehen.add(name);
        }
      }
    }
  }
  // Abdeckung: jedes Typ-Bild des Blatts wird von einem Zustand erreicht (Ausnahme: Ruhebild = brennt.0)
  const ohne = Object.keys(STADT_ART.frames).filter((n) => /^stadt:/.test(n) && !gesehen.has(n) && n !== 'stadt:lagerfeuer');
  assert.deepStrictEqual(ohne, [], 'nie gezeichnete Frames');
  // Auflagen: Leiter, Strahl, Regenbogen (mit alpha), Kundschaft, Kätzchen
  g.S.time = 2.0;
  const auto = g.draw(T('feuerwehrauto'), { state: st(T('feuerwehrauto'), { leiter: 1.5, rb: 2, spritz: 1, blau: 2 }) });
  for (const n of ['stadt:feuerwehrauto.regenbogen', 'stadt:feuerwehrauto.strahl', 'stadt:feuerwehrauto.leiter.3']) assert.ok(auto.sprites.includes(n), n);
  assert.ok(g.draw(T('kasse'), { state: st(T('kasse'), { kz: 1, kunde: 1, kv: 3 }) }).sprites.some((n) => /^stadt:kunde\.v3\./.test(n)));
  assert.ok(g.draw(T('baum'), { state: st(T('baum'), { katze: 1 }) }).sprites.includes('stadt:baum.kaetzchen'), 'Kätzchen auf wiegendem Baum');
  assert.deepStrictEqual([...PS.Packs.errors()], []);
});

test('HD: Laub im Thema färbt den Baum über spriteTheme um (ein Bild), Ruhe ohne Umfärben', () => {
  const g = spiel({ strict: true });
  const PS = g.PS;
  const tp = PS.R.types[T('baum')];
  assert.strictEqual(tp.spriteTheme, true);
  const st = Object.assign({ on: false, open: 0, wiggle: 0 }, tp.state);
  const zeichne = (s) => {
    const cc = PS.Debug.countingContext({ log: true, sprites: true });
    PS.Art.begin(cc, H.VIEW);
    PS.Art.drawObject(g.S, { id: 'b', type: T('baum'), loc: 'zuhause', level: 0, x: 100, state: s }, false);
    return cc;
  };
  g.S.time = 0;
  const vorher = zeichne(st);
  assert.strictEqual(vorher.counts.drawImage, 1);
  assert.ok(!/\|/.test(vorher.log[0]), 'ohne Thema wie gemalt: ' + vorher.log[0]);
  assert.ok(PS.Theme.set('stadt', { laub: '#e8a33c', laubDunkel: '#c9762e', laubHell: '#f2c14e' }));
  // ruhig, mit Kätzchen und wiegend (Kätzchen als Auflage, nicht umgefärbt)
  for (const [time, s, bild] of [[0, st, 'stadt:baum'], [0, Object.assign({}, st, { katze: 1 }), 'stadt:baum.katze'],
    [2.0, Object.assign({}, st, { katze: 1 }), 'stadt:baum.wiegt.1']]) {
    g.S.time = time;
    const cc = zeichne(s);
    const wo = bild + ': ' + cc.log.join(' / ');
    assert.ok(cc.log[0].startsWith('I ' + bild + ' ') && cc.log[0].includes(' ' + bild + '|'), 'Baum mit Umfärbe-Schlüssel ' + wo);
    assert.strictEqual(cc.counts.drawImage, s.katze && time ? 2 : 1, 'kein zweites Laub-Bild ' + wo);
    if (cc.log[1]) assert.ok(/stadt:baum\.kaetzchen/.test(cc.log[1]) && !/\|/.test(cc.log[1]), 'Kätzchen wie gemalt ' + wo);
  }
  PS.Theme.clear('stadt');
  g.S.time = 0;
  assert.ok(!/\|/.test(zeichne(st).log[0]), 'nach dem Thema wieder wie gemalt');
});

test('HD: Ortsbild ort.stadt im Bild, nachts erleuchtete Fenster und Flammen als Bild, Rauch auf Halbpixel', () => {
  const g = spiel({ strict: true });
  const PS = g.PS;
  const L = PS.R.locations.stadt;
  assert.strictEqual(L.backdropSprite, 'ort.stadt');
  assert.deepStrictEqual({ ...PS.Sprites.size('ort.stadt') }, { w: 2 * L.width, h: 2 * PS.MAX_H });
  assert.ok(PS.Sprites.has('ort.stadt.fenster'));
  // ganzes Bild im Ort: das Ortsbild statt der Hintergrund-Funktion
  const view = { camX: 0, viewW: 360, H: 240, extra: 24, loc: 'stadt' };
  const cc = PS.Debug.countingContext({ log: true, sprites: true });
  PS.Render.frame(cc, g.S, view, { maxZ: PS.Z.BACKDROP });
  assert.ok(cc.sprites.includes('ort.stadt'), 'Ortsbild gezeichnet: ' + cc.sprites.join(','));
  // Licht-Hook nachts: Fenster (eingeblendet) und Lagerfeuer als Bild
  g.S.clock = 0.95;
  const feuer = obj(g, T('lagerfeuer'));
  feuer.state.brennt = 1;
  const hook = PS.R.render.find((h) => h.id === T('licht'));
  const c2 = PS.Debug.countingContext({ log: true, sprites: true });
  PS.Art.begin(c2, Object.assign({}, view, { night: true, dl: 0 }));
  hook.draw(PS.Art, g.S, view);
  assert.ok(c2.sprites.includes('ort.stadt.fenster'), 'Nachtfenster');
  assert.ok(c2.sprites.some((n) => /^stadt:lagerfeuer\.brennt\./.test(n)), 'Flammen als Bild: ' + c2.sprites.join(','));
  assert.strictEqual(c2.counts.nan, 0);
  // Rauch: R2 rundet auf 0,5
  const c3 = PS.Debug.countingContext({ log: true });
  PS.Art.begin(c3, view);
  g.S.time = 1.3;
  L.backdropDyn(PS.Art, g.S, view);
  assert.ok(c3.counts.fillRect === 3 && c3.counts.nan === 0);
  for (const line of c3.log) for (const v of line.split(',').slice(0, 4)) assert.strictEqual(Number(v) * 2 % 1, 0, 'Halbpixel: ' + line);
});

test('HD: Hand-Dinge, Partikel, Sticker als Bild; Schürze und Helm haben Frames für alle Klassen', () => {
  const g = spiel({ strict: true });
  const PS = g.PS;
  const zeichne = (f) => { const cc = PS.Debug.countingContext({ sprites: true }); PS.Art.begin(cc, H.VIEW); f(); return cc; };
  for (const n of Object.keys(PS.R.items).filter((k) => k.startsWith('stadt:'))) {
    const it = PS.R.items[n];
    assert.strictEqual(it.sprite, 'item.' + n);
    assert.ok(PS.Sprites.frame(it.sprite).pivot, n + ': Pivot = Handpunkt');
    for (const dir of [1, -1]) {
      const cc = zeichne(() => it.draw(100, 150, dir));
      // gespiegelt (dir < 0) nennt das Protokoll unter Node nur die gespiegelte Seite, nicht den Frame
      assert.deepStrictEqual([cc.counts.fillRect, cc.counts.drawImage], [0, 1], n + ' dir ' + dir);
      if (dir > 0) assert.deepStrictEqual([...cc.sprites], ['item.' + n], n);
    }
  }
  const arten = [['stadt:mehl', /^p\.stadt:mehl\.[01]$/], ['stadt:wasser', /^p\.stadt:wasser\.[01]$/], ['stadt:muenze', /^p\.stadt:muenze\.[0-2]$/]];
  for (const [kind, frame] of arten) {
    for (const seed of [0.2, 0.9]) {
      const one = { particles: [{ kind, x: 100.3, y: 90.6, vx: 0, vy: 0, t: 0.1, life: 1, color: null, g: 0, floor: null, seed, loc: 'zuhause' }] };
      const cc = zeichne(() => PS.Art.drawParticles(one, Object.assign({ loc: 'zuhause' }, H.VIEW)));
      assert.strictEqual(cc.counts.fillRect, 0, kind);
      assert.ok(cc.sprites.length === 1 && frame.test(cc.sprites[0]), kind + ': ' + cc.sprites.join(','));
    }
  }
  // Album-Sticker: draw(x, y, grau) wie das Album ihn ruft; der Sticker im 16er-Feld bleibt Code (spielbar-3)
  const sticker = [];
  const fake = { registriere: (d) => sticker.push(d) };
  const api0 = PS.Packs.api;
  PS.Packs.api = (id) => (id === 'album' ? fake : api0(id));
  try { PS.Packs.def('stadt').loaded(g.S); } finally { PS.Packs.api = api0; }
  assert.strictEqual(sticker.length, 1);
  const bunt = zeichne(() => sticker[0].draw(10, 10, false));
  assert.ok(bunt.counts.fillRect > 0 && bunt.counts.nan === 0);
  const grau = zeichne(() => sticker[0].draw(10, 10, true));
  assert.ok(grau.counts.fillRect > 0 && grau.counts.drawImage === 0);
  // Kleidung (Figuren-Kern hd/figuren): sprite(c, S, F) → Frame für jede Körper- bzw. Kopfklasse der Stufen
  const layer = (id) => PS.R.charLayers.find((l) => l.id === id);
  for (const [stage, m] of Object.entries(PS.R.stages)) {
    const F = { bw: m.bw, bh: m.bh, hw: m.hw };
    for (const id of ['stadt:schuerze', 'stadt:helm']) {
      const name = layer(id).sprite(null, g.S, F);
      assert.ok(PS.Sprites.has(name), stage + ': ' + name + ' fehlt');
      assert.ok(PS.Sprites.frame(name).pivot, name + ': Anker');
    }
  }
});

// ---------------------------------------------------------------------------
// Echte Abläufe im Kern
test('Neues Spiel legt die Stadt an; Kind-Figur benutzt Regal und bezahlt', () => {
  const g = spiel({ seed: 3 });
  const PS = g.PS, S = g.S;
  const regal = S.objects.find((o) => o.type === T('ladenregal') && o.loc === 'stadt');
  assert.ok(regal, 'Regal steht in der Stadt');
  const kind = PS.Sim.findChar(S, 'kind');
  assert.ok(PS.Sim.Cmd.travel(S, kind, 'stadt', { fromUser: true }));
  g.run(40);
  assert.strictEqual(kind.loc, 'stadt');
  assert.ok(PS.Sim.Cmd.use(S, kind, regal));
  g.run(30);
  assert.ok(kind.item, 'Ware in der Hand');
  g.run(60);
  assert.ok(!kind.itemData || !kind.itemData.laden, 'an der Kasse bezahlt (gratis ohne Geld)');
  g.check();
});

test('Allein einkaufen: hin, Ware nehmen, bezahlen, wieder heim; das Kind bleibt nie allein zu Hause', () => {
  const g = spiel({ seed: 1 });
  const PS = g.PS, S = g.S;
  const weg = [];
  PS.on('locationEnter', (e) => { if (e.to === 'stadt') weg.push(e.e.id); });
  for (let i = 0; i < 700; i++) {   // 70 s: Papa geht einkaufen und kommt zurück
    g.run(0.1);
    const daheim = S.chars.filter((c) => PS.Life.atHome(S, c));
    if (daheim.some((c) => c.id === 'kind')) assert.ok(daheim.some((c) => c.id !== 'kind'), 't ' + S.time.toFixed(0));
  }
  assert.ok(weg.length >= 1, 'jemand war einkaufen');
  assert.ok(daten(g).gekauft >= 1, 'bezahlt');
  assert.ok(S.chars.every((c) => PS.Life.atHome(S, c)), 'alle wieder daheim');
  g.check();
});

test('Erwachsene löschen das Lagerfeuer in der Stadt von selbst', () => {
  const g = spiel({ seed: 4 });
  const PS = g.PS, S = g.S;
  const mama = PS.Sim.findChar(S, 'mama');
  const feuer = obj(g, T('lagerfeuer'));
  assert.strictEqual(feuer.state.brennt, 1, 'brennt im neuen Spiel');
  assert.ok(PS.Sim.Cmd.travel(S, mama, 'stadt'));
  g.run(70);
  assert.strictEqual(feuer.state.brennt, 0);
  assert.strictEqual(daten(g).geloescht, 1);
  g.check();
});

test('Praxis heilt Schnupfen mit Tee; Spielstand ohne und wieder mit dem Pack', () => {
  const g = spiel({ extra: [geldDatei()] });
  const PS = g.PS, S = g.S;
  const kind = PS.Sim.findChar(S, 'kind');
  assert.ok(PS.Life.addCondition(S, kind, 'testgeld:schniefig', { dauer: 200 }));
  const liege = S.objects.find((o) => o.type === T('liege'));
  api(g).untersuchen(S, kind, liege);
  assert.strictEqual(PS.Life.hasCondition(S, kind, 'testgeld:schniefig'), false);
  daten(g).verkauft = 7;
  const ohne = g.reload({ exclude: ['stadt'] });
  assert.ok(ohne.S.orphans.objects.some((o) => o.type === T('kasse')));
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext.stadt.verkauft, 7);
});
