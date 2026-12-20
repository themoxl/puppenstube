// Tests für das Pack „Kita & Schule“ (src/packs/44-kita/). Schlank: Registrierung, Antippen, Benutzen,
// eigene Aktionen, Spielstand, Zeichnen, Inhaltsregeln (Kita-Tage, nie ein Kind allein daheim).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

function spiel(seed) {
  const g = H.game({ packs: ['kita'], seed: seed || 1 });
  const PS = g.PS, S = g.S;
  const def = PS.Packs.def('kita');
  return { g, PS, S, def, K: def.api._k };
}
const um = (PS, S, h, m) => { S.clock = PS.Cal.at(S, h, m || 0); };
function obj(PS, type, loc, x, extra) {
  const t = PS.R.types[type];
  return { id: 'probe_' + type, type, loc: loc || 'zuhause', level: 0, x: x == null ? 400 : x, ext: {},
    state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0 }, t.state || {}, extra || {}) };
}
function ctxFor(S, objs) {
  return { dl: 1, phase: 'tag', chars: S.chars, objects: objs,
    urgency: () => 50, nearest: (c, pred) => objs.find(pred) || null };
}

test('Registrierung: aktiv ohne Fehler, Ort, Plätze, Klänge, Posen, Symbole vollständig', () => {
  const { PS } = spiel();
  assert.ok(PS.Packs.has('kita'));
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.id + ': ' + e.msg), []);
  const L = PS.R.locations.kita;
  assert.ok(L && L.width === 660 && L.levels.length === 2 && L.rooms.length === 7);
  const own = Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === 'kita');
  assert.strictEqual(own.length, 26);
  const placed = PS.R.placements.filter((p) => p.pack === 'kita');
  assert.ok(placed.length >= 40 && placed.every((p) => ['kita', 'kita:schule'].includes(p.loc) && PS.R.types[p.type]));
  const KERN_POSEN = ['wash', 'eat', 'lie', 'dig', 'sit'];
  for (const n of own) {
    const t = PS.R.types[n];
    assert.ok(t.tap, n + ': tap fehlt');
    if (!t.use) continue;
    if (t.use.sfx) assert.ok(PS.audio.has(t.use.sfx), n + ': Klang ' + t.use.sfx);
    assert.ok(PS.R.poses[t.use.pose] || KERN_POSEN.includes(t.use.pose), n + ': Pose ' + t.use.pose);
    for (const need of Object.keys(t.use.ads)) assert.ok(PS.R.needs[need], n + ': Bedürfnis ' + need);
  }
  const ring = PS.R.actions['kita:klatschspiel'].ring;
  assert.ok(PS.R.icons[ring.icon]);
  for (const id of Object.keys(PS.R.icons)) if (id.startsWith('kita:')) assert.strictEqual(PS.R.icons[id].rows.length, 7);
});

test('Antippen: jedes Ding reagiert (Zeichen, Turm, Perle, Tafelbild, Puppe, Deckel)', () => {
  const { PS, S } = spiel();
  for (const n of Object.keys(PS.R.types).filter((x) => x.startsWith('kita:'))) {
    const t = PS.R.types[n], o = obj(PS, n);
    const r = Object.assign(PS.Loc.of(o).objRect(o), {});
    r.cx = r.x + r.w / 2;
    if (typeof t.tap === 'function') t.tap(S, o, r);
    else PS.Sim.Cmd.tapObj(S, o);       // Name aus der Tipp-Bibliothek
  }
  const tap = (type, extra) => { const o = obj(PS, type, 'zuhause', 400, extra); const r = PS.Loc.of(o).objRect(o); r.cx = r.x + r.w / 2; PS.R.types[type].tap(S, o, r); return o.state; };
  assert.strictEqual(tap('kita:garderobe').zeichen, 1);
  assert.strictEqual(tap('kita:bauecke', { turm: 2 }).turm, 3);
  assert.strictEqual(tap('kita:bauecke', { turm: 3 }).turm, 0);            // Turm kippt
  assert.strictEqual(tap('kita:perlenrahmen', { perlen: 15 }).perlen, 0);
  assert.strictEqual(tap('kita:schultafel', { bild: 4 }).bild, 0);         // nächstes Bild, im Kreis
  assert.ok(tap('kita:puppenecke').open > 0);
  assert.ok(tap('kita:essenswagen').open > 0);
  assert.ok(S.particles.length > 0);
});

test('Benutzen: Ende-Effekte (Bild an die Bilderwand, Rucksack, Turm, Tafel, Matschkuchen)', () => {
  const { PS, S, K } = spiel();
  const kind = PS.Sim.findChar(S, 'kind');
  kind.loc = 'kita';
  const T = (n) => PS.R.types[n].use;
  const mal = obj(PS, 'kita:maltisch', 'kita', 218);
  T('kita:maltisch').end(S, kind, mal, false);
  assert.strictEqual(S.ext.kita.bilder.length, 1);
  assert.strictEqual(kind.ext.kita.bild, S.ext.kita.bilder[0]);
  for (let i = 0; i < 6; i++) T('kita:maltisch').end(S, kind, mal, false);
  assert.strictEqual(S.ext.kita.bilder.length, 4);                       // Bilderwand hält höchstens 4
  const gar = obj(PS, 'kita:garderobe', 'kita', 43);
  T('kita:garderobe').end(S, kind, gar, false);
  assert.ok(gar.state.haken > 0 && kind.ext.kita.rucksack === K.heute(S));
  const bau = obj(PS, 'kita:bauecke', 'kita', 156, { turm: 3 });
  T('kita:bauecke').end(S, kind, bau, false);
  assert.strictEqual(bau.state.turm, 4);
  T('kita:bauecke').end(S, kind, bau, true);                             // unterbrochen: nichts
  assert.strictEqual(bau.state.turm, 4);
  const taf = obj(PS, 'kita:schultafel', 'kita', 436);
  T('kita:schultafel').end(S, kind, taf, false);
  assert.strictEqual(taf.state.bild, 1);
  const mat = obj(PS, 'kita:matschkueche', 'kita', 488, { kuchen: 3 });
  T('kita:matschkueche').end(S, kind, mat, false);
  assert.strictEqual(mat.state.kuchen, 1);
  assert.ok(K.motiv(S, kind) >= 0 && K.motiv(S, kind) < 5);
});

test('Benutzen über Cmd.use in der Kita: Spaß steigt, Bild entsteht', () => {
  const { g, PS, S } = spiel();
  const kind = PS.Sim.findChar(S, 'kind');
  const o = PS.World.addObject(S, { type: 'kita:maltisch', loc: 'kita', level: 0, x: 218 });
  // Das Ausflugsziel im freien Spiel ausdrücklich wählen. Ansonsten begleitet ein Elternteil
  // das Schulkind morgens zur Schule und der Maltisch der Kita ist unerreichbar.
  assert.ok(PS.Sim.Cmd.travel(S, kind, 'kita', { fromUser: true }));
  g.run(30);
  kind.needs.fun = 30;
  assert.ok(PS.Sim.Cmd.use(S, kind, o));
  g.run(40);
  assert.ok(kind.needs.fun > 30);
  assert.ok(S.ext.kita.bilder.length >= 1);
  g.check();
});

test('Schule hat eine Karte, zwei Etagen, Unterricht auf Glockentipp und einen spielbaren Hof', () => {
  const { g, PS, S, K, def } = spiel();
  S.day = 1; um(PS, S, 9);
  def.tickSlow(S);
  assert.ok(PS.Loc.isMain(K.SCHULE));
  assert.ok(PS.Sprites.has('ui.ort.' + K.SCHULE));
  assert.ok(PS.Sprites.has('ort.' + K.SCHULE));
  assert.strictEqual(PS.Loc.get(K.SCHULE).levels.length, 2);
  const c = K.findChar(S, 'kind'), lehrkraft = K.findChar(S, K.dat(S).leute.lehrkraft);
  Object.assign(c, { loc: K.SCHULE, level: 0, x: 222, y: 190 });
  const klingel = K.findObj(S, 'kita:schulglocke');
  PS.Sim.Cmd.tapObj(S, klingel);
  g.run(4);
  assert.strictEqual(PS.Sim.poseName(c), 'kita:melden');
  assert.strictEqual(PS.Sim.poseName(lehrkraft), 'kita:tafel');
  const tafel = K.findObj(S, 'kita:kreidetafel');
  assert.strictEqual(tafel.state.motiv, 1);
  const m0 = H.missingNow(PS), cc = PS.Debug.countingContext({ sprites: true });
  PS.Render.frame(cc, S, { loc: K.SCHULE, camX: 0, viewW: 480, H: 216, extra: 0 }, { maxZ: PS.Z.UI - 1 });
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
  assert.strictEqual(cc.counts.nan, 0);
  for (const n of ['ort.kita:schule', 'kita:schulbank.0', 'kita:lehrtafel.1', 'kita:huepffeld']) {
    assert.ok(cc.sprites.includes(n), n);
  }
  const platz = K.findObj(S, 'kita:huepfen');
  assert.ok(PS.Sim.Cmd.use(S, c, platz));
  g.run(6);
  assert.strictEqual(PS.Sim.poseName(c), 'kita:hopsen');
  g.check();
});

test('Geschwister kommen mit Begleitung in die Kita und zur Schule und abends beide heim', () => {
  const { g, PS, S, K } = spiel(2);
  S.day = 1; um(PS, S, 7);
  const k = PS.Life.spawn(S, { stage: 'kleinkind', look: {}, home: 'zuhause' }, { loc: 'zuhause', level: 0, x: 210 });
  const kind = K.findChar(S, 'kind');
  const ziele = [];
  PS.on('travelStart', (e) => {
    if (e.e !== kind && e.e !== k) return;
    assert.ok(e.group, 'Kein Kind geht allein');
    ziele.push([e.e.id, e.to]);
  });
  for (let i = 0; i < 130 && PS.Cal.time(S).h < 11; i++) g.run(1);
  assert.strictEqual(K.locOf(k), 'kita');
  assert.strictEqual(K.locOf(kind), K.SCHULE);
  assert.ok(ziele.some(([id, ort]) => id === kind.id && ort === K.SCHULE));
  for (let i = 0; i < 230 && PS.Cal.time(S).h < 18; i++) g.run(1);
  assert.ok(PS.Life.atHome(S, k) && PS.Life.atHome(S, kind));
  g.check();
});

test('V1-Spielstand erhält genau eine Schule, vorhandene Einrichtung bleibt unverändert', () => {
  const { PS, S, K } = spiel();
  S.day = 1; um(PS, S, 9);
  const saved = JSON.parse(JSON.stringify(PS.Save.serialize(S)));
  saved.packs.kita = 1;
  saved.ext.kita.offen = K.heute(S);
  delete saved.ext.kita.leute.lehrkraft;
  saved.objects = saved.objects.filter((o) => o.loc !== K.SCHULE);
  const g = H.game({ packs: ['kita'], save: saved });
  g.PS.Packs.def('kita').tickSlow(g.S);
  assert.ok(g.S.ext.kita.leute.lehrkraft);
  const soll = S.objects.filter((o) => o.loc === K.SCHULE).length;
  assert.ok(soll > 0);
  assert.strictEqual(g.S.objects.filter((o) => o.loc === K.SCHULE).length, soll);
  const o = g.PS.Sim.findObj(g.S, 'kita:versuch');
  o.state.motiv = 2;
  const geladen = g.reload();
  assert.strictEqual(geladen.PS.Sim.findObj(geladen.S, o.id).state.motiv, 2);
  assert.strictEqual(geladen.S.objects.filter((o) => o.loc === K.SCHULE).length, soll);
  geladen.check();
});

test('Über die Treppe ins Puppentheater, zusammen zuschauen und im Bilderbuch blättern', () => {
  const { PS, S, g } = spiel();
  const L = PS.Loc.get('kita');
  assert.strictEqual(L.landing(212, 88).level, 1);
  assert.strictEqual(L.landing(500, 88).level, 0);
  assert.strictEqual(L.tapTarget(350, 158).level, 0);
  assert.ok(L.route(0, 460, 1, 202).some(p => p.kind === 'stairs'));
  const t = PS.Sim.findObj(S, 'kita:theater'), b = PS.Sim.findObj(S, 'kita:lesesofa');
  const zuschauer = S.chars.slice(0, 2);
  for (const c of zuschauer) {
    Object.assign(c, { loc: 'kita', x: 430, level: 0, y: L.floorY(0), cmdT: 100 });
    c.needs.fun = 20;
    assert.ok(PS.Sim.Cmd.use(S, c, t));
  }
  for (let j = 0; j < 160 && zuschauer.some(c => c.mode !== 'use'); j++) g.run(0.1);
  assert.ok(zuschauer.every(c => c.level === 1 && c.mode === 'use' && c.use.objId === t.id));
  assert.strictEqual(new Set(zuschauer.map(c => c.x)).size, 2);
  PS.Sim.Cmd.tapObj(S, b);
  assert.strictEqual(b.state.szene, 1);
  const geladen = g.reload();
  assert.strictEqual(geladen.PS.Sim.findObj(geladen.S, b.id).state.szene, 1);
  g.check();
});

test('Kita ergänzt das Obergeschoss im v2-Spiel einmalig und erhält umgestellte Spielsachen', () => {
  const { PS, S } = spiel(), save = JSON.parse(JSON.stringify(PS.Save.serialize(S)));
  save.packs.kita = 2;
  save.objects = save.objects.filter(o => o.loc !== 'kita' || o.level === 0);
  const g = H.game({ packs: ['kita'], save });
  const t = g.PS.Sim.findObj(g.S, 'kita:bauturm');
  assert.strictEqual(t.level, 1);
  assert.ok(g.PS.World.moveObject(g.S, t, { x: 405 }));
  const geladen = g.reload();
  assert.strictEqual(geladen.S.objects.filter(o => o.id === 'kita:theater').length, 1);
  assert.strictEqual(geladen.PS.Sim.findObj(geladen.S, t.id).x, 405);
  geladen.check();
});

test('Kita-Tage: Mo–Fr ja, Sa/So nein, Elternschalter „aus“ immer nein (Inhaltsregel)', () => {
  const { PS, S, def } = spiel();
  const api = def.api;
  const tage = [];
  for (let d = 0; d < 7; d++) { S.day = d; tage.push(api.kitaTag(S)); }
  assert.deepStrictEqual(tage, [true, true, true, true, true, false, false]);
  S.day = 1;
  um(PS, S, 7, 0); assert.strictEqual(api.offen(S), false);
  um(PS, S, 9, 0); assert.strictEqual(api.offen(S), true);
  um(PS, S, 18, 0); assert.strictEqual(api.offen(S), false);
  PS.Settings.set('kita', 'tage', 'aus');
  for (let d = 0; d < 7; d++) { S.day = d; assert.strictEqual(api.kitaTag(S), false); }
});

test('Aktionen: morgens bringen, Tagesablauf, nachmittags abholen, Teen geht allein (plan)', () => {
  const { PS, S } = spiel();
  const A = PS.R.actions;
  const mama = PS.Sim.findChar(S, 'mama'), kind = PS.Sim.findChar(S, 'kind');
  S.day = 2; um(PS, S, 8, 0);
  const ctx = ctxFor(S, []);
  const p = A['kita:bringen'].plan(S, mama, ctx);
  assert.ok(p && p.score === 70 && p.target === 'kind');
  assert.strictEqual(A['kita:bringen'].plan(S, kind, ctx), null);           // nur Erwachsene bringen
  S.day = 5;
  assert.strictEqual(A['kita:bringen'].plan(S, mama, ctx), null);           // Samstag: zu Hause
  // In der Kita: Morgenkreis, dann Mittagessen aus der Brotdose, dann Mittagsschlaf
  S.day = 2; kind.loc = 'kita';
  const kreis = obj(PS, 'kita:morgenkreis', 'kita', 112), matte = obj(PS, 'kita:schlafmatten', 'kita', 298);
  const kctx = ctxFor(S, [kreis, matte]);
  um(PS, S, 9, 0);
  assert.strictEqual(A['kita:programm'].plan(S, kind, kctx).step, 'kreis');
  um(PS, S, 12, 0); kind.needs.hunger = 40; kind.item = 'kita:brotdose';
  assert.strictEqual(A['kita:programm'].plan(S, kind, kctx).step, 'dose');
  um(PS, S, 13, 30); kind.needs.energy = 50; kind.ext.kita.essen = S.day;
  assert.strictEqual(A['kita:programm'].plan(S, kind, kctx).step, 'schlaf');
  // Abholen: Kind ist heute in der Kita, Mama zu Hause
  kind.ext.kita.tag = S.day; um(PS, S, 15, 30);
  const ab = A['kita:abholen'].plan(S, mama, ctx);
  assert.ok(ab && ab.target === 'kind');
  // Klatschspiel sucht ein anderes Kind am selben Ort
  const k2 = PS.Sim.findChar(S, 'papa'); k2.loc = 'kita';
  assert.strictEqual(A['kita:klatschspiel'].plan(S, kind, ctxFor(S, [])), null);   // Papa ist kein Spielkind
  PS.Life.setStage(S, k2, 'teen');
  assert.strictEqual(A['kita:klatschspiel'].plan(S, kind, ctxFor(S, [])).target, 'papa');
});

test('Nie ein Kind allein daheim (03 §6.1): einziger Erwachsener mit Baby bringt und holt nicht', () => {
  const { PS, S } = spiel();
  const A = PS.R.actions;
  const mama = PS.Sim.findChar(S, 'mama'), papa = PS.Sim.findChar(S, 'papa'), kind = PS.Sim.findChar(S, 'kind');
  const baby = PS.Life.spawn(S, { stage: 'baby', look: {} });
  assert.ok(baby);
  S.day = 1; um(PS, S, 8, 0);
  assert.ok(A['kita:bringen'].plan(S, mama, ctxFor(S, [])));               // Papa bleibt beim Baby
  papa.loc = 'kita';
  assert.strictEqual(A['kita:bringen'].plan(S, mama, ctxFor(S, [])), null);
  assert.strictEqual(PS.Packs.api('kita').bringen(S, mama), false);
  kind.loc = 'kita'; kind.ext = { kita: { tag: S.day } }; um(PS, S, 15, 30);
  assert.strictEqual(A['kita:abholen'].plan(S, mama, ctxFor(S, [])), null);
  papa.loc = 'zuhause';
  assert.ok(A['kita:abholen'].plan(S, mama, ctxFor(S, [])));
});

test('Autonomie: Erwachsener wählt morgens „bringen“ (g.rank)', () => {
  const { g, PS, S } = spiel();
  S.day = 1; um(PS, S, 7, 30);
  const mama = PS.Sim.findChar(S, 'mama');
  for (const n in mama.needs) mama.needs[n] = 90;
  assert.ok(g.rank(mama).some((p) => p.id === 'kita:bringen'));
});

test('Kita und Schule öffnen und schließen: je eine Betreuungsperson und zwei Kinder kommen und gehen', () => {
  const { PS, S, def } = spiel();
  S.day = 0; um(PS, S, 8, 0);
  def.tickSlow(S);
  assert.strictEqual(S.ext.kita.offen, 0);
  const ids = def.api.leute(S);
  assert.strictEqual(ids.length, 6);
  for (const loc of ['kita', 'kita:schule']) assert.strictEqual(ids.filter((id) => PS.Sim.findChar(S, id).loc === loc).length, 3);
  um(PS, S, 17, 30);
  def.tickSlow(S);
  assert.strictEqual(S.ext.kita.zu, 0);
});

test('Spielstand: Unsinnsdaten werden gesäubert, hin und zurück, ohne Pack und wieder mit', () => {
  const { g, PS, def } = spiel();
  const s = def.save.sanitize;
  const leer = { leute: { fachkraft: null, lehrkraft: null, k1: null, k2: null, k3: null, k4: null }, offen: -1, zu: -1, bilder: [] };
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s(undefined))), leer);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s('quatsch'))), leer);
  const d = JSON.parse(JSON.stringify(s({ leute: { fachkraft: 5, k1: 'c7', zz: 'x' }, offen: 'a', zu: 3.7, bilder: [1, 'x', 99, -3, 2, 3, 4] })));
  assert.deepStrictEqual(d, { leute: { fachkraft: null, lehrkraft: null, k1: 'c7', k2: null, k3: null, k4: null }, offen: -1, zu: 3, bilder: [1, 4, 0, 2] });
  g.S.ext.kita.bilder = [1, 2];
  g.roundtrip();
  const ohne = g.reload({ exclude: ['kita'] });
  const wieder = ohne.reload();
  assert.deepStrictEqual(Array.from(wieder.S.ext.kita.bilder), [1, 2]);
});

test('Geld aus und ohne optionale Packs: alles gratis, Brotdose kostet nie etwas', () => {
  const { PS, S } = spiel();
  assert.strictEqual(PS.Wallet.enabled(S), false);
  assert.strictEqual(PS.Wallet.price('kita:brotdose'), 0);
  assert.strictEqual(PS.Wallet.pay(S, PS.Wallet.price('kita:klettergeruest')), true);
  for (const id of ['uhr', 'geld', 'gefuehle', 'miteinander', 'fahrzeuge', 'berufe']) assert.strictEqual(PS.Packs.api(id), null);
  // Grundbedarf (Essen, Schlafen, Waschen) hat nie einen Preis
  for (const n of ['kita:essenswagen', 'kita:schlafmatten', 'kita:waschrinne', 'kita:brotdose']) {
    const c = PS.R.types[n].catalog;
    assert.ok(!c || !c.price, n);
  }
});

test('Mittagsschlaf: Matte mit eigener Schlafpose, Kind liegt auf der Matte unter einer Decke mit Körperbuckel', () => {
  const { PS, S } = spiel();
  const mat = PS.R.types['kita:schlafmatten'], pose = PS.R.poses['kita:mittagsschlaf'];
  assert.strictEqual(mat.use.pose, 'kita:mittagsschlaf');
  assert.ok(pose.sleep && typeof pose.draw === 'function' && typeof pose.sprite === 'function' && typeof pose.head === 'function');
  for (const k of ['k8', 'k9', 'k10']) assert.ok(PS.Sprites.has('pose.kita:mittagsschlaf.' + k), k);
  const kind = PS.Sim.findChar(S, 'kind');
  kind.loc = 'kita';
  const o = S.objects.find((x) => x.id === 'kita:matte1');
  PS.Sim._internal.beginUse(S, kind, o.id, 0);
  assert.ok(PS.Sim.isSleeping(kind));
  assert.strictEqual(kind.x, o.x + 11);                                 // Kopf links auf dem Kissen
  assert.strictEqual(kind.y, PS.Loc.of(o).floorY(0) - 6);               // liegt auf der Matte, nicht im Boden
  // Kopf an derselben Stelle wie bei 'lie' (Schlafmützen anderer Packs)
  const F = { x: kind.x, y: kind.y, hh: 8 };
  assert.deepStrictEqual(pose.head(kind, F), PS.R.poses.lie.head(kind, F));
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, { loc: 'kita', camX: 0, viewW: 660, H: 216, extra: 0 });
  PS.Art.drawChar(S, kind);
  assert.ok(cc.sprites.includes('pose.kita:mittagsschlaf.k9'), Array.from(cc.sprites).join(', '));
  assert.ok(!cc.sprites.some((n) => n.startsWith('pose.lie.')));
  assert.strictEqual(cc.counts.nan, 0);
});

test('Zeichnen: Ort, Fenster, Leuchten, Hand-Dinge, Partikel ohne Fehler, NaN und Zufall', () => {
  const { PS, S } = spiel();
  const cc = PS.Debug.countingContext({ sprites: true });
  const view = { loc: 'kita', camX: 0, viewW: 660, H: 216, extra: 0, night: true };
  const A = PS.Art;
  const r0 = PS.U.rngCalls();
  A.begin(cc, view);
  const L = PS.R.locations.kita;
  L.backdrop(A, S, view);                                   // Rückfall bis H3 (Bild noch nicht dekodiert)
  assert.ok(cc.counts.fillRect < 1200, 'Hintergrund ' + cc.counts.fillRect);
  // Fenster: nachts acht Bilder ort.kita.fenster.nacht, keine Rechtecke
  S.clock = 0.85;
  const f0 = cc.counts.fillRect, i0 = cc.counts.drawImage;
  L.backdropDyn(A, S, view);
  assert.strictEqual(cc.counts.fillRect - f0, 0);
  assert.strictEqual(cc.counts.drawImage - i0, 8);
  assert.deepStrictEqual([...new Set(cc.sprites)], ['ort.kita.fenster.nacht']);
  // Laterne: Schein im Glanz-Durchgang des Kerns (glowSprite + glow), kein eigener Render-Haken mehr
  assert.ok(!PS.R.render.some((h) => h.id === 'kita:leuchten'));
  S.objects.push(obj(PS, 'kita:laterne', 'kita', 604, { on: true }));
  cc.reset();
  assert.ok(PS.Render.glow(S, view) >= 1);
  assert.ok(cc.sprites.includes('kita:laterne.leuchten'));
  assert.ok(cc.counts.fillRect > 0 && cc.counts.fillRect <= 300);
  // Hand-Dinge: Rückfall-draw bleibt (bis HD-Figuren), sprite = item.<name> mit Pivot am Handpunkt
  for (const it of ['kita:brotdose', 'kita:bild']) {
    const a = cc.counts.fillRect;
    PS.R.items[it].draw(100, 150, 1);
    assert.ok(cc.counts.fillRect - a <= 12, it);
    assert.strictEqual(PS.R.items[it].sprite, 'item.' + it);
    assert.ok(PS.Sprites.frame('item.' + it).pivot, it + ': Pivot = Handpunkt');
  }
  // Partikel: je ein Bild (Klotz in der Farbe nach seed), keine Rechtecke
  for (const [k, want] of [['kita:matsch', 'p.kita:matsch'], ['kita:klotz', 'p.kita:klotz.2'], ['kita:kreide', 'p.kita:kreide']]) {
    cc.reset();
    PS.R.particles[k](A, { seed: 0.7, t: 0, life: 1, x: 50, y: 50 }, 50, 50);
    assert.strictEqual(cc.counts.fillRect, 0, k);
    assert.deepStrictEqual(Array.from(cc.sprites), [want], k);
  }
  assert.strictEqual(cc.counts.nan, 0);
  assert.strictEqual(PS.U.rngCalls(), r0);
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5.4, §9): jeder Typ über sprite, alle Zustände, Frames aus art/kita.json

const STATES = {
  'kita:theater': [0, 1, 2].map(szene => ({ szene })),
  'kita:lesesofa': [0, 1, 2].map(szene => ({ szene })),
  'kita:schulbank': [1, 2].map((motiv) => ({ motiv })),
  'kita:lehrtafel': [1, 2].map((motiv) => ({ motiv })),
  'kita:farbenlabor': [1, 2].map((motiv) => ({ motiv })),
  'kita:garderobe': Array.from({ length: 16 }, (_, n) => ({ haken: n })),
  'kita:bauecke': [0, 1, 2, 3, 4, 7, -1].map((n) => ({ turm: n })),
  'kita:perlenrahmen': Array.from({ length: 17 }, (_, n) => ({ perlen: n })),
  'kita:schultafel': [0, 1, 2, 3, 4, 5, -2].map((n) => ({ bild: n })),
  'kita:matschkueche': [0, 1, 2, 3, 5].map((n) => ({ kuchen: n })),
  'kita:bild': [0, 1, 2, 3, 4, 9].map((n) => ({ motiv: n })),
  'kita:laterne': [{ on: false }, { on: true }],
  'kita:lampe': [{ on: false }, { on: true }],
};
const TIMES = [0, 0.13, 0.26, 0.39, 1.1];

test('HD: jeder Typ zeichnet sein Bild (sprite) in allen Zuständen, ohne fehlende Frames und ohne Rechtecke', () => {
  const { g, PS, S } = spiel();
  const own = Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === 'kita');
  assert.strictEqual(own.length, 26);
  S.ext.kita.bilder = [0, 1, 2, 3, 4];
  const seen = new Set();
  for (const n of own) {
    const t = PS.R.types[n];
    assert.ok(t.sprite, n + ': sprite fehlt');
    assert.strictEqual(typeof t.draw, 'function', n + ': draw bleibt als Rückfall bis H3');
    for (const st of [{}, { on: true }, { open: 1.5 }, { wiggle: 1 }, { open: 0.5, wiggle: 0.4 }].concat(STATES[n] || [])) {
      for (const night of [false, true]) {
        for (const time of TIMES) {
          S.time = time;
          const o = obj(PS, n, 'zuhause', 100, st);
          o.state.v = 0.5;
          const want = typeof t.sprite === 'function' ? t.sprite(o, S, night) : t.sprite;
          const what = n + ' ' + JSON.stringify(st) + (night ? ' nachts' : '') + ' t=' + time;
          const r = g.draw(n, { state: st, night });
          assert.deepStrictEqual(r.missing, [], what + ': fehlende Frames');
          assert.strictEqual(r.fillRect, 0, what + ': Rechtecke (Rückfall statt Bild)');
          assert.strictEqual(r.sprites[0], want, what);
          assert.ok(r.drawImage >= 1 && r.drawImage <= 12, what + ': ' + r.drawImage + ' drawImage');
          assert.strictEqual(r.nan, 0, what + ': NaN');
          assert.strictEqual(r.rngCalls, 0, what + ': Zufall');
          for (const f of r.sprites) seen.add(f);
        }
      }
    }
  }
  // Bilderwand: vier angepinnte Blätter (Overlay) über der Korkleiste, ohne Bilder die leere Leiste
  S.time = 0;
  const wand = g.draw('kita:bilderwand', { state: {} });
  assert.deepStrictEqual(wand.sprites, ['kita:bilderwand', 'kita:bilderwand.blatt.sonne', 'kita:bilderwand.blatt.katze',
    'kita:bilderwand.blatt.haus', 'kita:bilderwand.blatt.blume']);
  S.ext.kita.bilder = [4, 9];                               // unbekanntes Motiv: Sonne (wie motiv())
  assert.deepStrictEqual(g.draw('kita:bilderwand', { state: {} }).sprites, ['kita:bilderwand', 'kita:bilderwand.blatt.regenbogen',
    'kita:bilderwand.blatt.sonne']);
  S.ext.kita.bilder = [];
  assert.deepStrictEqual(g.draw('kita:bilderwand', { state: {} }).sprites, ['kita:bilderwand.leer']);
  seen.add('kita:bilderwand.blatt.regenbogen').add('kita:bilderwand.leer');
  // Jeder Typ-Frame des Blatts wird erreicht (Leuchten über glowSprite)
  seen.add('kita:laterne.leuchten');
  const unused = Array.from(PS.Sprites.names('kita:')).filter((f) => !seen.has(f));
  assert.deepStrictEqual(unused, []);
  // Katalog ruft sprite ohne Spielstand auf: nie werfen, immer ein vorhandener Name
  for (const n of own) {
    const t = PS.R.types[n];
    const name = typeof t.sprite === 'function' ? t.sprite({ type: n, state: {} }, null, false) : t.sprite;
    assert.ok(typeof name === 'string' && PS.Sprites.has(name), n + ' ohne S: ' + name);
  }
});

test('HD: Ortsbild ort.kita (1320×528) über backdropSprite, ganzes Bild Tag und Nacht ohne fehlende Frames', () => {
  const { PS, S } = spiel();
  const L = PS.Loc.get('kita');
  assert.strictEqual(L.backdropSprite, 'ort.kita');
  assert.deepStrictEqual(Object.assign({}, PS.Sprites.size('ort.kita')), { w: 2 * L.width, h: 2 * PS.MAX_H });
  for (const [clock, fenster] of [[0.4, 'ort.kita.fenster'], [0.9, 'ort.kita.fenster.nacht']]) {
    S.clock = clock;
    const m0 = H.missingNow(PS);
    const cc = PS.Debug.countingContext({ sprites: true });
    const r0 = PS.U.rngCalls();
    PS.Render.frame(cc, S, { loc: 'kita', camX: 0, viewW: 660, H: 216, extra: 0 }, { maxZ: PS.Z.UI - 1 });
    assert.deepStrictEqual(H.missingSince(PS, m0), []);
    assert.ok(cc.sprites.includes('ort.kita'), 'Ortsbild gezeichnet');
    assert.strictEqual(cc.sprites.filter((n) => n === fenster).length, 8, fenster);
    for (const n of ['kita:garderobe', 'kita:glocke', 'kita:klettergeruest', 'kita:sandkasten']) assert.ok(cc.sprites.includes(n), n);
    assert.strictEqual(cc.counts.nan, 0);
    assert.strictEqual(PS.U.rngCalls(), r0);
    assert.ok(cc.counts.drawImage <= 700, 'drawImage ' + cc.counts.drawImage);
  }
});

test('HD-Rückfall: ohne Bilddaten zeichnen Typen, Fenster und Partikel wie bisher mit Rechtecken', () => {
  const g = H.game({ packs: ['kita'], art: false });
  const PS = g.PS, S = g.S;
  for (const n of Object.keys(PS.R.types).filter((x) => PS.Packs.owner('types', x) === 'kita')) {
    const r = g.draw(n);
    assert.ok(r.fillRect > 0 && r.drawImage === 0, n + ': ' + r.fillRect + ' Rechtecke, ' + r.drawImage + ' Bilder');
    assert.deepStrictEqual(r.missing, [], n);
  }
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, { loc: 'kita', camX: 0, viewW: 660, H: 216, extra: 0 });
  S.clock = 0.4;
  PS.R.locations.kita.backdropDyn(PS.Art, S, {});
  assert.ok(cc.counts.fillRect >= 15 && cc.counts.drawImage === 0);
  const f0 = cc.counts.fillRect;
  PS.R.particles['kita:klotz'](PS.Art, { seed: 0.3, x: 10, y: 10 }, 10, 10);
  assert.strictEqual(cc.counts.fillRect - f0, 1);
});

// hd-8: Ein Kind mit Schnupfen bleibt an diesem Tag daheim (auch wenn es mittags wieder gesund ist) und bekommt Tee
// oder ruht sich aus; Erwachsene mit Schnupfen dürfen trotzdem arbeiten (sanft). Am nächsten Tag geht es wieder hin.
test('hd-8 Schnupfen: krankes Kind bleibt heute daheim und wird umsorgt, schniefige Große gehen arbeiten', () => {
  const g = H.game({ packs: ['kita', 'schnupfen', 'berufe'], seed: 3 });
  const PS = g.PS, S = g.S;
  const A = PS.R.actions;
  const kind = PS.Sim.findChar(S, 'kind'), mama = PS.Sim.findChar(S, 'mama'), papa = PS.Sim.findChar(S, 'papa');
  S.day = 2; um(PS, S, 7, 0);
  const k2 = PS.Life.spawn(S, { stage: 'kind', look: {}, home: 'zuhause' }, { loc: 'zuhause', level: 0, x: 300 });
  const schn = PS.Packs.api('schnupfen');
  assert.ok(schn.anfangen(S, kind) && schn.anfangen(S, papa));
  assert.strictEqual(kind.ext.kita.krank, S.day, 'die Kita merkt sich den Tag');
  const p = A['kita:bringen'].plan(S, mama, ctxFor(S, []));
  assert.ok(p && p.target === k2.id, 'gebracht wird nur das gesunde Kind');
  // gleich gesund (Tee): bleibt trotzdem heute daheim
  schn.heilen(S, kind);
  assert.ok(A['kita:bringen'].plan(S, mama, ctxFor(S, [])).target === k2.id);
  schn.anfangen(S, kind);
  const arbeit = [];
  PS.on('charAway', (e) => { if (e.reason === 'arbeit') arbeit.push({ id: e.rec.id, schniefig: !!(e.rec.cond && e.rec.cond['schnupfen:schniefig']) }); });
  let tee = false, inKita = false;
  for (let i = 0; i < 400 && PS.Cal.time(S).h < 12 && S.day === 2; i++) {
    g.run(1);
    const k = PS.Sim.findChar(S, 'kind');
    if (PS.Life.groupOf(PS.Life.locOf(k)) === 'kita') inKita = true;
    if (k.item === 'schnupfen:tee' || (k.busy && k.busy.data && k.busy.data.item === 'schnupfen:tee')) tee = true;
  }
  assert.ok(!inKita, 'das kranke Kind war heute nicht in der Kita');
  assert.ok(tee || !PS.Life.conditions(S, kind).length, 'bekommt Tee oder ist schon wieder gesund');
  assert.ok(PS.Life.groupOf(PS.Life.locOf(PS.Sim.findChar(S, k2.id) || k2)) === 'kita' || k2.ext.kita.tag === S.day, 'das andere Kind ist in der Kita');
  assert.ok(arbeit.some((a) => a.id === 'papa' && a.schniefig), 'Papa geht auch schniefig arbeiten: ' + JSON.stringify(arbeit));
  g.check();
  assert.strictEqual(S.day, 2);
  // nächster Tag ohne Schnupfen: wieder in die Kita
  const g2 = H.game({ packs: ['kita', 'schnupfen'], seed: 3 });
  const k = g2.PS.Sim.findChar(g2.S, 'kind'), m = g2.PS.Sim.findChar(g2.S, 'mama');
  g2.S.day = 2; um(g2.PS, g2.S, 7, 0);
  assert.ok(g2.PS.Packs.api('schnupfen').anfangen(g2.S, k));
  assert.strictEqual(g2.PS.R.actions['kita:bringen'].plan(g2.S, m, ctxFor(g2.S, [])), null, 'heute nicht');
  g2.PS.Packs.api('schnupfen').heilen(g2.S, k);
  g2.S.day = 3;
  assert.strictEqual(g2.PS.R.actions['kita:bringen'].plan(g2.S, m, ctxFor(g2.S, [])).target, 'kind', 'morgen wieder');
});
