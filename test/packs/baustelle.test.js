// Tests des Packs „Baustelle“ (02 §8 Pack-eigene Tests), gegen core-v2 (PS.API 2).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'baustelle';
const N = (k) => ID + ':' + k;
const spiel = (opts) => H.game(Object.assign({ packs: [ID], seed: 1 }, opts || {}));

// Objekt in den Garten von zuhause stellen
function stelle(g, kurz, x, extra) {
  const type = N(kurz);
  x = Math.min(x, g.PS.Loc.get('zuhause').width - g.PS.R.types[type].w);
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level: 0, x });
  assert.ok(o, kurz);
  Object.assign(o.state, extra || {});
  return o;
}
// Aufgestelltes Ding auf der Baustelle
const dort = (g, kurz) => g.S.objects.find((o) => o.type === N(kurz) && o.loc === ID);
function rechteck(g, o) { const r = g.PS.Loc.of(o).objRect(o); r.cx = r.x + r.w / 2; return r; }
function antippen(g, o) {
  const t = g.PS.R.types[o.type];
  if (typeof t.tap === 'function') t.tap(g.S, o, rechteck(g, o));
  else g.PS.Sim.Cmd.tapObj(g.S, o);
}
const api = (g) => g.PS.Packs.api(ID);
const def = (g) => g.PS.Packs.def(ID);
function toene(g) {
  const list = [];
  const sfx = g.PS.Sim.sfx;
  g.PS.Sim.sfx = (name, opts) => { list.push(name); return sfx(name, opts); };
  return list;
}

test('Pack aktiviert: Ort, Aufstellung ohne Überlappung, Typen mit Tippen und Klänge; nichts im Zuhause, kein Rad', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.id + ': ' + e.msg), []);
  const L = PS.R.locations[ID];
  assert.ok(L && L.outdoor && L.sky && L.width === 640 && L.icon.rows.length === 7);
  for (const name of Object.keys(PS.R.types)) {
    if (PS.Packs.owner('types', name) !== ID) continue;
    const t = PS.R.types[name];
    assert.ok(t.tap, name + ': Antippen');
    for (const k of ['sfx', 'endSfx']) if (t.use && t.use[k]) assert.ok(PS.audio.has(t.use[k]), name + ': ' + t.use[k]);
  }
  for (const n of Object.values(api(g).SND)) assert.ok(PS.audio.has(n), n);
  assert.ok(!PS.R.actions[N('hingehen')].ring, 'Ausflug nicht im Rad');
  assert.ok(!g.S.objects.some((o) => o.type.indexOf(ID + ':') === 0 && o.loc !== ID), 'Belegungsplan: nichts im Zuhause');
  assert.ok(!PS.R.ui.settings[ID].ausfluege, 'kein eigener Ausflugsschalter');
  // Aufstellung: alles im Ort, am Boden nichts überlappt (der Kran-Ausleger hängt darüber)
  const pl = def(g).placements.filter((p) => p.loc === ID && p.type !== N('kran')).sort((a, b) => a.x - b.x);
  let ende = 0;
  for (const p of pl) {
    assert.ok(p.x >= ende, p.id + ' überlappt');
    ende = p.x + PS.R.types[p.type].w;
  }
  assert.ok(ende <= L.width);
  // Kran: Haken holt über dem Ziegelstapel und lädt über dem Haus ab
  const x = (id) => def(g).placements.find((p) => p.id === N(id)).x;
  assert.ok(Math.abs(x('kran') + 21 - (x('ziegelstapel') + 11)) <= 2);
  assert.ok(Math.abs(x('kran') + 66 - (x('haus') + 28)) <= 2);
});

test('Jedes Ding mit use über Cmd.use: die Figur kommt an, das Bedürfnis steigt, Invarianten halten', () => {
  const FAELLE = [['haus', 'kind', 'fun'], ['bagger', 'mama', 'fun'], ['kran', 'kind', 'fun'], ['mischer', 'papa', 'fun'],
    ['kipper', 'papa', 'fun'], ['ziegelstapel', 'kind', 'fun'], ['helmkiste', 'kind', null], ['sandhaufen', 'kind', 'fun'],
    ['kieshaufen', 'kind', 'fun'], ['sitzbagger', 'kind', 'fun'], ['schubkarre', 'kind', 'fun'], ['bauwagen', 'mama', 'hunger'],
    ['bauarbeiter', 'kind', 'fun']];
  for (const [kurz, wer, need] of FAELLE) {
    const g = spiel();
    const o = stelle(g, kurz, kurz === 'kran' ? 380 : 420);
    const c = g.PS.Sim.findChar(g.S, wer);
    if (need) c.needs[need] = 25;
    assert.ok(g.PS.Sim.Cmd.use(g.S, c, o), kurz);
    let benutzt = false, best = need ? 25 : 0;
    for (let i = 0; i < 100; i++) {
      g.run(0.5);
      if (c.mode === 'use' && c.use && c.use.objId === o.id) benutzt = true;
      if (need) best = Math.max(best, c.needs[need]);
    }
    assert.ok(benutzt, kurz + ': benutzt');
    if (need) assert.ok(best > 35, kurz + ': ' + need + ' ' + best.toFixed(1));
    g.check();
  }
});

test('Antippen ohne Figur: jedes Ding reagiert mit Ton; Maschinen helfen nur bei ihrer Stufe, einmal je Arbeitsgang', () => {
  const g = spiel();
  const PS = g.PS, A = api(g);
  const t = toene(g);
  const h = stelle(g, 'haus', 440);
  const kurz = ['bagger', 'kran', 'mischer', 'kipper', 'ziegelstapel', 'ziegel', 'helmkiste', 'kieshaufen', 'sitzbagger',
    'schubkarre', 'bauwagen', 'bauarbeiter', 'laterne', 'tor', 'wegweiser', 'sandhaufen', 'haus'];
  const obj = {};
  kurz.forEach((k, i) => { obj[k] = k === 'haus' ? h : stelle(g, k, 4 + i * 22); });
  for (const k of kurz) {
    const vorher = t.length;
    antippen(g, obj[k]);
    assert.ok(t.length > vorher, k + ': Ton');
  }
  assert.ok(obj.helmkiste.state.open > 0 && obj.bauwagen.state.open > 0 && obj.tor.state.open > 0);
  assert.strictEqual(obj.laterne.state.on, true);
  assert.ok(g.S.particles.some((p) => p.kind === N('kies')), 'Kies kullert');
  // Grube: der Bagger hat 1 Punkt gebracht, der Mischer (Fundament) nicht
  assert.strictEqual(h.state.stufe, 0);
  assert.strictEqual(h.state.punkte, 1);
  // Während der Bagger noch arbeitet, bringt ein weiteres Tippen nichts
  antippen(g, obj.bagger);
  assert.strictEqual(h.state.punkte, 1);
  g.run(3);
  antippen(g, obj.bagger);
  assert.strictEqual(h.state.punkte, 2);
  assert.ok(A.laeuft(g.S, obj.bagger));
  g.check();
});

test('Das Haus wächst: Stufen, Vorrat, höchstens eine Stufe je Handlung, fertig, neues Haus in neuer Farbe', () => {
  const g = spiel();
  const PS = g.PS, A = api(g);
  const h = stelle(g, 'haus', 440);
  const ev = [];
  PS.on(N('stufe'), (e) => ev.push('stufe' + e.stufe));
  PS.on(N('fertig'), () => ev.push('fertig'));
  PS.on(N('neu'), () => ev.push('neu'));
  // Ziegel vor den Mauern kommen in den Vorrat
  A.steinDazu(g.S, h, null); A.steinDazu(g.S, h, null);
  assert.strictEqual(h.state.vorrat, 2);
  // Eine große Handlung schafft höchstens eine Stufe
  A.arbeit(g.S, h, 50, null);
  assert.strictEqual(h.state.stufe, 1);
  assert.strictEqual(h.state.punkte, 0);
  for (let i = 0; i < 3; i++) A.arbeit(g.S, h, 1, null);
  assert.strictEqual(h.state.stufe, 2);
  assert.strictEqual(h.state.punkte, 2, 'Vorrat wird vermauert');
  assert.strictEqual(h.state.vorrat, 0);
  while (h.state.stufe === 2) A.steinDazu(g.S, h, null);
  assert.strictEqual(h.state.stufe, 3);
  A.steinDazu(g.S, h, null);
  assert.strictEqual(h.state.kamin, 1, 'Extra-Ziegel in den Schornstein');
  for (let i = 0; i < 8 && h.state.stufe < 5; i++) A.arbeit(g.S, h, 1, null);
  assert.strictEqual(h.state.stufe, 5);
  assert.deepStrictEqual(ev, ['stufe1', 'stufe2', 'stufe3', 'stufe4', 'fertig']);
  assert.strictEqual(A.daten(g.S).haeuser, 1);
  assert.strictEqual(A.arbeit(g.S, h, 1, null), false, 'fertig: nichts mehr zu tun');
  // Neuer Tag: fertiges Haus bleibt einen ganzen Tag, dann zieht es in die Häuserreihe
  const dayStart = def(g).on.dayStart;
  g.S.day = 1;
  h.state.fertigAm = 1;
  dayStart.call(def(g), { S: g.S, day: 2 });
  assert.strictEqual(h.state.stufe, 5);
  dayStart.call(def(g), { S: g.S, day: 3 });
  assert.strictEqual(h.state.stufe, 0);
  assert.strictEqual(h.state.farbe, 1);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(A.daten(g.S).siedlung)), [0]);
  // Ohne Hilfe wächst es jeden Tag eine Stufe
  dayStart.call(def(g), { S: g.S, day: 4 });
  assert.strictEqual(h.state.stufe, 1);
  assert.strictEqual(ev[ev.length - 1], 'stufe1');
  // Häuserreihe hält höchstens 6
  for (let i = 0; i < 9; i++) { h.state.stufe = 5; A.neuesHaus(g.S, h); }
  assert.strictEqual(A.daten(g.S).siedlung.length, 6);
  g.check();
});

test('Ziegel aufs Haus ziehen: er wird eingemauert und liegt wieder an der Palette; daneben passiert nichts', () => {
  const g = spiel();
  const A = api(g);
  const h = stelle(g, 'haus', 440, { stufe: 2, punkte: 0 });
  const z = stelle(g, 'ziegel', 380);
  def(g).newGame.call(def(g), g.S);               // Heimplatz hx wie bei der Aufstellung
  assert.strictEqual(z.state.hx, 380);
  z.x = 300;
  assert.strictEqual(A.ziegelPruefen(g.S, z), false);
  assert.strictEqual(z.x, 300, 'liegt, wo das Kind ihn hingelegt hat');
  z.x = 455;
  assert.strictEqual(A.ziegelPruefen(g.S, z), true);
  assert.strictEqual(h.state.punkte, 1);
  assert.strictEqual(z.x, 380);
  // Hand-Ding Ziegel benutzen (itemUsed) mauert ebenfalls
  def(g).on.itemUsed.call(def(g), { S: g.S, c: g.PS.Sim.findChar(g.S, 'kind'), item: N('ziegel') });
  assert.strictEqual(h.state.punkte, 2);
  assert.ok(g.PS.R.items[N('ziegel')].objType === N('ziegel'));
});

test('Kran: Palette fliegt aufs Haus, die Ziegel kommen erst am Ende des Hubs an (3 Ziegel auf einmal)', () => {
  const g = spiel();
  const A = api(g);
  const h = stelle(g, 'haus', 440, { stufe: 2, punkte: 0 });
  const k = stelle(g, 'kran', 370);
  const tick = g.PS.R.types[N('kran')].tick;
  antippen(g, k);
  assert.ok(k.state._lift && A.laeuft(g.S, k));
  tick(g.S, k, 0.1);
  assert.strictEqual(h.state.punkte, 0);
  g.run(4.5);
  tick(g.S, k, 0.1);
  assert.strictEqual(h.state.punkte, 3);
  assert.ok(!k.state._lift);
  // Zeichnen über den ganzen Hub (HD: leeres Kranbild + Laufkatze, Seil, Haken, Last): im Budget, ohne Zufall,
  // NaN und fehlende Bilder
  for (let i = 0; i < 20; i++) {
    g.S.time = 50 + i * 0.22;
    const r = g.draw(N('kran'), { state: { _t0: 50, _dur: 4.2, _noetig: true, _ladung: i % 3 } });
    assert.ok(r.fillRect + r.drawImage <= 12 && r.nan === 0 && r.rngCalls === 0, 'Kran ' + r.fillRect + '/' + r.drawImage);
    assert.deepStrictEqual(r.missing, []);
    assert.ok(r.sprites.includes(N('kran.leer')) && r.sprites.includes(N('kran.katze')) && r.fillRect === 1, 'Seil als R2');
  }
});

test('Helm und Weste: auf der Baustelle immer, beim Gehen ab; Kleidung zeichnet sich ohne Zufall', () => {
  const g = spiel();
  const PS = g.PS, A = api(g), d = def(g);
  const kind = PS.Sim.findChar(g.S, 'kind');
  d.on.locationEnter.call(d, { S: g.S, e: kind, from: 'zuhause', to: ID });
  assert.ok(A.hatHelm(kind));
  const layers = PS.R.charLayers.filter((l) => PS.Packs.owner('charLayers', l.id) === ID);
  assert.strictEqual(layers.length, 2);
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, H.VIEW);
  const r0 = PS.U.rngCalls();
  for (const l of layers) {
    assert.ok(l.when(kind));
    l.draw(g.S, kind, { x: 100, bx: 96, bw: 7, bh: 5, bodyTop: 176, headTop: 166, hw: 9, hh: 8 });
  }
  assert.strictEqual(PS.U.rngCalls(), r0);
  // HD: Weste und Helm als Bild (je ein drawImage), keine Rechtecke
  assert.ok(cc.counts.drawImage === 2 && cc.counts.fillRect === 0 && cc.counts.nan === 0);
  assert.deepStrictEqual([...cc.sprites].sort(), ['fig.kopf.k9.baustelle:helm', 'fig.rumpf.b7x5.baustelle:weste']);
  d.on.locationLeave.call(d, { S: g.S, e: kind, from: ID, to: 'zuhause' });
  assert.ok(!A.hatHelm(kind));
  // Helmkiste anderswo: auf/ab im Wechsel
  const kiste = stelle(g, 'helmkiste', 420);
  PS.R.types[kiste.type].use.end(g.S, kind, kiste, false);
  assert.ok(A.hatHelm(kind));
  PS.R.types[kiste.type].use.end(g.S, kind, kiste, false);
  assert.ok(!A.hatHelm(kind));
});

test('Eigene Aktionen: mithelfen und zuschauen planen nur auf der Baustelle; Ausflug nie mit einem Kind allein', () => {
  const g = spiel();
  const PS = g.PS, A = api(g), acts = PS.R.actions;
  const h = stelle(g, 'haus', 440, { stufe: 2 });
  const b = stelle(g, 'bagger', 300);
  for (const o of [h, b]) o.loc = ID;
  const mama = PS.Sim.findChar(g.S, 'mama'), kind = PS.Sim.findChar(g.S, 'kind');
  const ctx = { phase: 'tag', dl: 1, objects: [h, b], chars: g.S.chars, pets: [] };
  assert.strictEqual(acts[N('mithelfen')].plan(g.S, mama, ctx), null, 'nicht auf der Baustelle');
  mama.loc = ID; kind.loc = ID;
  const p = acts[N('mithelfen')].plan(g.S, mama, ctx);
  assert.ok(p && p.score > 30 && p.target === h.id);
  assert.strictEqual(acts[N('zuschauen')].plan(g.S, kind, ctx), null, 'Bagger ruht');
  A.maschineAn(g.S, b, 2.6);
  const z = acts[N('zuschauen')].plan(g.S, kind, ctx);
  assert.ok(z && z.target === b.id);
  // done ohne Kern-walkTo: der Schritt „bauen“ mauert einen Ziegel
  acts[N('mithelfen')].done(g.S, mama, { schritt: 'bauen', haus: h.id }, false);
  assert.strictEqual(h.state.punkte, 1);
  h.state.stufe = 5;
  assert.strictEqual(acts[N('mithelfen')].plan(g.S, mama, ctx), null, 'fertig: nichts zu tun');
  // Ausflug: das Kind bleibt nie allein zu Hause zurück
  for (const c of g.S.chars) { c.loc = 'zuhause'; c.mode = 'idle'; c.cmdT = 99; }
  const papa = PS.Sim.findChar(g.S, 'papa');
  papa.mode = 'use';
  mama.needs.fun = 40;
  const ctx2 = { phase: 'tag', dl: 1, objects: [], chars: g.S.chars, pets: [] };
  const plan = acts[N('hingehen')].plan(g.S, mama, ctx2);
  assert.ok(plan && plan.target.indexOf('kind') >= 0, 'Mama nimmt das Kind mit');
  PS.Settings.set('kern', 'ausfluege', false);
  assert.strictEqual(acts[N('hingehen')].plan(g.S, mama, ctx2), null, 'Kern-Schalter aus');
});

test('Heimweg: müde geht die Familie mit kern:heimweg zusammen von der Baustelle nach Hause', () => {
  const g = spiel();
  const PS = g.PS;
  // Kern-Wunsch baustelle-heimweg erledigt: Startfamilie mit home und ext, kein eigener Behelf mehr
  assert.ok(g.S.chars.every((c) => c.home === 'zuhause' && c.ext), 'Startfamilie mit home und ext');
  assert.ok(!PS.R.actions[N('heimgehen')], 'kein Behelf baustelle:heimgehen');
  const kw = PS.R.actions['kern:heimweg'], kwRun = kw.run;
  let kern = 0;
  kw.run = function () { kern++; return kwRun.apply(this, arguments); };
  const ids = g.S.chars.map((c) => c.id);
  assert.ok(PS.Sim.travelGroup(g.S, ids, ID, {}));
  g.run(40);
  assert.ok(g.S.chars.every((c) => c.loc === ID), 'alle auf der Baustelle');
  for (const c of g.S.chars) { c.needs.energy = 15; c.needs.hunger = 90; }
  const heim = new Set();
  for (let i = 0; i < 400; i++) {
    g.run(0.5);
    for (const c of g.S.chars) if (c.loc === 'zuhause' && c.mode !== 'travel') heim.add(c.id);
    const zuhause = g.S.chars.filter((c) => c.loc === 'zuhause' && c.mode !== 'travel');
    if (zuhause.length && zuhause.every((c) => c.stage === 'kind')) assert.fail('Kind allein zu Hause nach ' + i / 2 + ' s');
  }
  assert.strictEqual(heim.size, 3);
  assert.ok(kern > 0, 'kern:heimweg hat sie heimgebracht');
  g.check();
});

test('tickSlow auf der Baustelle: Helm auf, Rundumlicht am gebrauchten Ding, Maschinen leben, gezogener Ziegel wird vermauert', () => {
  const g = spiel();
  const PS = g.PS, A = api(g), d = def(g);
  const h = dort(g, 'haus'), b = dort(g, 'bagger'), m = dort(g, 'mischer'), z = dort(g, 'ziegel');
  const hx = z.state.hx;
  assert.strictEqual(hx, z.x, 'Heimplatz der Ziegel');
  const kind = PS.Sim.findChar(g.S, 'kind');
  kind.loc = ID;
  d.tickSlow.call(d, g.S);
  assert.ok(A.hatHelm(kind), 'Helm auf der Baustelle');
  assert.ok(b.state._noetig && !m.state._noetig, 'Grube braucht den Bagger');
  let lief = false;
  for (let i = 0; i < 300; i++) { g.S.time += 1; d.tickSlow.call(d, g.S); if (A.laeuft(g.S, b) || A.laeuft(g.S, m)) lief = true; }
  assert.ok(lief, 'Maschinen arbeiten ab und zu von selbst');
  assert.strictEqual(h.state.punkte, 0, 'von selbst nur Bewegung, keine Punkte');
  z.x = h.x + 30;
  d.tickSlow.call(d, g.S);
  assert.strictEqual(z.x, hx);
  assert.strictEqual(h.state.vorrat, 1);
});

test('Autonomie: g.rank kennt mithelfen auf der Baustelle', () => {
  const g = spiel();
  dort(g, 'haus').state.stufe = 2;
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  mama.loc = ID;
  for (const n in mama.needs) mama.needs[n] = 90;
  assert.ok(g.rank(mama).some((p) => p.id === N('mithelfen')));
});

test('Unsinnsdaten werden gesäubert (Spielstand und Hauszustand)', () => {
  const g = spiel();
  const s = def(g).save.sanitize({ haeuser: 'viel', siedlung: [1, 'a', 99, -3, NaN, 2, 3, 4, 5, 6, 7], steine: -5, hilfe: Infinity });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s)), { haeuser: 0, siedlung: [1, 5, 0, 2, 3, 4], steine: 0, hilfe: 0 });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(def(g).save.sanitize(null))), { haeuser: 0, siedlung: [], steine: 0, hilfe: 0 });
  const h = stelle(g, 'haus', 440, { stufe: 'x', punkte: 99, farbe: -4, vorrat: NaN, kamin: 9, fertigAm: 'gestern' });
  api(g).hausState(h);
  assert.deepStrictEqual([h.state.stufe, h.state.punkte, h.state.farbe, h.state.vorrat, h.state.kamin, h.state.fertigAm], [0, 2, 0, 0, 3, -1]);
});

test('Ohne Geld (neutral) und mit Münzen aus: fertiges Haus ohne Fehler; mit Schalter an fließen Münzen nur über den Dienst', () => {
  const g = spiel();
  const PS = g.PS, A = api(g);
  assert.strictEqual(PS.Wallet.enabled(g.S), false);
  const earn = [];
  const orig = PS.Wallet.earn;
  PS.Wallet.earn = (S, n, o) => { earn.push(n); return orig(S, n, o); };
  const h = stelle(g, 'haus', 440, { stufe: 4, punkte: 3 });
  A.arbeit(g.S, h, 1, null);
  assert.strictEqual(h.state.stufe, 5);
  assert.deepStrictEqual(earn, [2]);
  PS.Settings.set(ID, 'muenzen', false);
  h.state.stufe = 4; h.state.punkte = 3;
  A.arbeit(g.S, h, 1, null);
  assert.deepStrictEqual(earn, [2]);
  g.check();
});

test('Kulisse und Render-Hooks: im Budget, ohne Zufall (Häuserreihe voll, Nacht mit Licht)', () => {
  const g = spiel();
  const PS = g.PS, A = api(g);
  A.daten(g.S).siedlung = [0, 1, 2, 3, 4, 5];
  const h = stelle(g, 'haus', 440, { stufe: 5, on: true });
  const lat = stelle(g, 'laterne', 400, { on: true });
  g.S.clock = 0.85;
  const L = PS.R.locations[ID];
  const view = { loc: 'zuhause', camX: 0, viewW: 504, H: 216, extra: 0 };
  const hooks = PS.R.render.filter((r) => PS.Packs.owner('render', r.id) === ID);
  assert.strictEqual(hooks.length, 2);
  for (const f of [L.backdrop, L.backdropDyn].concat(hooks.map((r) => r.draw))) {
    const cc = PS.Debug.countingContext();
    PS.Art.begin(cc, view);
    const r0 = PS.U.rngCalls();
    f(PS.Art, g.S, view);
    assert.strictEqual(PS.U.rngCalls(), r0);
    assert.strictEqual(cc.counts.nan, 0);
    if (f !== L.backdrop) assert.ok(cc.counts.fillRect <= 300, 'Hook ' + cc.counts.fillRect);
  }
  assert.ok(h && lat);
});

test('Spielstand hin und zurück (Kern-Stand)', () => {
  spiel().run(5).roundtrip();
});

test('Spielstand v2: Haus-Stufe, Farbe und Pack-Daten bleiben erhalten, auch ohne das Pack', () => {
  const g = spiel();
  const h = stelle(g, 'haus', 440, { stufe: 3, punkte: 1, farbe: 2 });
  api(g).daten(g.S).haeuser = 4;
  g.run(5).roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext[ID].haeuser, 4);
  const h2 = wieder.PS.Sim.findObj(wieder.S, h.id);
  assert.ok(h2 && h2.state.stufe === 3 && h2.state.farbe === 2);
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 H2 Teil 2): Bilder aus art/baustelle.* und art/ort-baustelle.*

// Zeichnen eines Typs über g.draw (Harness-Protokoll); benutzt: eine Figur benutzt das Ding gerade
function bild(g, type, state, night, benutzt) {
  const c = g.S.chars[0], mode = c.mode, use = c.use;
  if (benutzt) { c.mode = 'use'; c.use = { objId: 'probe_' + type }; }
  try { return g.draw(type, { state, night }); } finally { c.mode = mode; c.use = use; }
}

test('HD: jedes Ding zeichnet über sein Bild ohne fehlende Frames, alle Zustände und Takte, jedes Ding-Bild wird erreicht', () => {
  const g = spiel({ strict: true });
  const PS = g.PS;
  const typen = Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === ID);
  assert.strictEqual(typen.length, 17);
  const gesehen = new Set(), fehler = [];
  function pruefe(type, state, night, benutzt) {
    const r = bild(g, type, state, night, benutzt);
    for (const n of r.sprites) gesehen.add(n);
    const was = type + ' ' + JSON.stringify(state) + (night ? ' nachts' : '') + (benutzt ? ' benutzt' : '');
    if (r.missing.length) fehler.push(was + ': fehlt ' + r.missing.join(', '));
    if (r.drawImage < 1) fehler.push(was + ': kein Bild');
    if (r.fillRect + r.drawImage > 12) fehler.push(was + ': ' + (r.fillRect + r.drawImage) + ' Zeichenaufrufe');
    if (r.nan || r.rngCalls) fehler.push(was + ': NaN oder Zufall');
  }
  const lauf = { _t0: 50, _dur: 4.2, _noetig: true };
  for (const type of typen) {
    assert.ok(PS.R.types[type].sprite, type + ': sprite');
    assert.strictEqual(typeof PS.R.types[type].draw, 'function', type + ': draw bleibt Rückfall bis H3');
    if (type === N('haus')) continue;
    for (let k = 0; k <= 42; k++) {
      g.S.time = 50 + k * 0.1;
      for (const night of [false, true]) {
        for (const st of [{}, lauf, { open: 1, on: true }, Object.assign({ _ladung: 1 }, lauf), Object.assign({ _ladung: 2 }, lauf)]) {
          for (const v of type === N('bauarbeiter') ? [-1, 0, 1, 2] : [null]) {
            const s = v == null ? st : Object.assign({ variant: v }, st);
            pruefe(type, s, night, false);
            if (k % 3 === 0 && !st._t0) pruefe(type, s, night, true);
          }
        }
      }
    }
  }
  // Haus: Stufen × Punkte × Farben, mit Vorrat, Kamin, Licht, Arbeitsgang (Winken, Staub)
  for (const t of [0.1, 0.3]) {
    g.S.time = 50 + t;
    for (const night of [false, true]) {
      for (let st = 0; st <= 5; st++) for (let pk = 0; pk < 12; pk++) for (let f = 0; f < 6; f++) {
        for (const extra of [{}, { vorrat: 3, kamin: 1 }, { vorrat: 7, kamin: 2, on: true }, Object.assign({ vorrat: 12, kamin: 3 }, lauf)]) {
          pruefe(N('haus'), Object.assign({ stufe: st, punkte: pk, farbe: f }, extra), night, false);
        }
      }
    }
  }
  assert.deepStrictEqual(fehler.slice(0, 10), []);
  const blatt = require('../../src/packs/64-baustelle/art/baustelle.json');
  const dinge = Object.keys(blatt.frames).filter((n) => n.indexOf(ID + ':') === 0);
  assert.deepStrictEqual(dinge.filter((n) => !gesehen.has(n)), [], 'jedes Ding-Bild ist erreichbar');
});

test('HD: Bildwahl folgt dem Zustand (Stufe, Farbe, offen, an, Variante, Arbeitsgang)', () => {
  const g = spiel();
  const T = g.PS.R.types, S = g.S;
  const o = (type, state) => ({ id: 'x', type: N(type), x: 100, state: Object.assign({}, T[N(type)].state || {}, state) });
  const name = (type, state, night) => { const sp = T[N(type)].sprite; return typeof sp === 'function' ? sp(o(type, state), S, !!night) : sp; };
  S.time = 10;
  assert.strictEqual(name('haus', {}), N('haus.grube.0'));
  assert.strictEqual(name('haus', { stufe: 1, punkte: 2 }), N('haus.fundament.2'));
  assert.strictEqual(name('haus', { stufe: 2, punkte: 7 }), N('haus.mauern.2'));
  assert.strictEqual(name('haus', { stufe: 3, punkte: 9 }), N('haus.dach.3'));
  assert.strictEqual(name('haus', { stufe: 4, farbe: 2 }), N('haus.farbe'));
  assert.strictEqual(name('haus', { stufe: 5, farbe: 4 }), N('haus.v4.fertig'));
  assert.strictEqual(name('haus', { stufe: 9, farbe: 99, punkte: NaN }), N('haus.v5.fertig'));
  assert.strictEqual(name('helmkiste', { open: 1.2 }), N('helmkiste.offen'));
  assert.strictEqual(name('bauwagen', {}), N('bauwagen'));
  assert.strictEqual(name('laterne', { on: true }), N('laterne.an'));
  assert.strictEqual(name('tor', { open: 0.5 }), N('tor.offen'));
  assert.strictEqual(name('bauarbeiter', { variant: 2 }), N('bauarbeiter.v2'));
  assert.ok(name('bauarbeiter', { variant: 1, _t0: 9.5, _dur: 1.6 }).indexOf(N('bauarbeiter.v1.winkt.')) === 0);
  assert.strictEqual(name('bagger', {}), N('bagger'));
  assert.ok(name('bagger', { _t0: 9.5, _dur: 2.6 }).indexOf(N('bagger.arbeit.')) === 0);
  assert.strictEqual(name('kran', {}), N('kran'));
  assert.strictEqual(name('kran', { _t0: 9, _dur: 4.2 }), N('kran.leer'));
  assert.strictEqual(name('kipper', {}), N('kipper'));
  assert.strictEqual(name('kipper', { _t0: 9, _dur: 2.6 }).slice(0, -2), N('kipper.hoch'));
  assert.ok(name('mischer', {}).indexOf(N('mischer.ruhe.')) === 0 && name('mischer', { _t0: 9.5, _dur: 2.2 }).indexOf(N('mischer.an.')) === 0);
});

test('HD: Ort, Wimpel, Häuserreihe, Fensterschein, Partikel, Hand-Ding, Werkzeuge, Helm und Weste, Symbole als Bilder', () => {
  const g = spiel();
  const PS = g.PS, A = api(g), S = g.S;
  const zaehle = (f) => {
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, Object.assign({ loc: ID }, H.VIEW));
    const m0 = H.missingNow(PS), r0 = PS.U.rngCalls();
    f();
    assert.strictEqual(PS.U.rngCalls(), r0);
    assert.strictEqual(cc.counts.nan, 0);
    return { fill: cc.counts.fillRect, img: cc.counts.drawImage || 0, names: [...cc.sprites], missing: [...H.missingSince(PS, m0)] };
  };
  // Ortsbild in voller Größe (2 · 640 × 528)
  const L = PS.Loc.get(ID);
  assert.strictEqual(L.backdropSprite, 'ort.' + ID);
  assert.deepStrictEqual({ ...PS.Sprites.size('ort.' + ID) }, { w: 1280, h: 528 });
  // Wimpel: zwei Bilder, keine Rechtecke, Breite wechselt mit der Zeit
  const wimpel = new Set();
  for (let t = 0; t < 8; t += 0.25) {
    S.time = t;
    const r = zaehle(() => L.backdropDyn(PS.Art, S, PS.Art.view()));
    assert.ok(r.img === 2 && r.fill === 0 && !r.missing.length, 'Wimpel ' + JSON.stringify(r));
    r.names.forEach((n) => wimpel.add(n));
  }
  assert.ok(wimpel.size >= 6, 'Wimpel flattern: ' + [...wimpel].join(' '));
  // Häuserreihe Tag und Nacht, Fensterschein des fertigen Hauses
  A.daten(S).siedlung = [0, 1, 2, 3, 4, 5];
  const hooks = PS.R.render.filter((r) => PS.Packs.owner('render', r.id) === ID);
  const siedlung = hooks.find((h) => h.id === N('siedlung')), licht = hooks.find((h) => h.id === N('licht'));
  for (const [clock, endung] of [[0.4, 'v3'], [0.9, 'v3.nacht']]) {
    S.clock = clock;
    const r = zaehle(() => siedlung.draw(PS.Art, S, PS.Art.view()));
    assert.ok(r.img === 6 && r.fill === 0 && !r.missing.length && r.names.includes('ort.' + ID + '.siedlung.' + endung), JSON.stringify(r));
  }
  const h = dort(g, 'haus');
  Object.assign(h.state, { stufe: 5, on: true });
  S.clock = 0.9;
  const rl = zaehle(() => licht.draw(PS.Art, S, PS.Art.view()));
  assert.ok(rl.names.includes(N('haus.fenster.an')) && !rl.missing.length, JSON.stringify(rl));
  // Partikel: Bilder p.baustelle:*, Farbspritzer in der Hausfarbe
  for (const [kind, farbe, want] of [[N('staub'), null, 'p.baustelle:staub'], [N('kies'), null, 'p.baustelle:kies'],
    [N('ziegelchen'), null, 'p.baustelle:ziegelchen'], [N('helmchen'), null, 'p.baustelle:helmchen'],
    [N('farbe'), A.FARBEN[2], 'p.baustelle:farbe.2'], [N('farbe'), null, 'p.baustelle:farbe.1']]) {
    const one = { particles: [{ kind, x: 100, y: 100, vx: 0, vy: 0, t: 0.1, life: 1, color: farbe, g: 0, floor: null, seed: 0.5, loc: ID }] };
    const r = zaehle(() => PS.Art.drawParticles(one, PS.Art.view()));
    assert.ok(r.img === 1 && r.fill === 0 && r.names[0] === want, kind + ' ' + JSON.stringify(r));
  }
  // Hand-Ding Ziegel in beide Richtungen (gespiegelte Seiten nennt das Protokoll noch nicht beim Frame-Namen)
  const gleich = (r, want, dir) => r.img === 1 && r.fill === 0 && !r.missing.length && (dir < 0 || r.names[0] === want);
  for (const dir of [-1, 1]) {
    const r = zaehle(() => PS.R.items[N('ziegel')].draw(100, 150, dir));
    assert.ok(gleich(r, 'item.baustelle:ziegel', dir), JSON.stringify(r));
  }
  assert.strictEqual(PS.R.items[N('ziegel')].sprite, 'item.baustelle:ziegel');
  // Werkzeuge der Posen an der Hand (ohne Hand: nichts)
  const kind = PS.Sim.findChar(S, 'kind');
  for (const k of ['schaufeln', 'tragen', 'mauern', 'haemmern', 'streichen', 'steuern']) {
    for (const dir of [1, -1]) {
      kind.dir = dir;
      const r = zaehle(() => PS.R.poses[N(k)].overlay(S, kind, { handR: { x: 100, y: 160 } }));
      assert.ok(gleich(r, 'pose.baustelle:' + k + '.over', dir), k + ' ' + JSON.stringify(r));
    }
    assert.strictEqual(zaehle(() => PS.R.poses[N(k)].overlay(S, kind, {})).img, 0);
  }
  // Helm und Weste: sprite(c, S, F) für jede Kopf- und Rumpfklasse der Stufen, draw zeichnet dasselbe Bild
  const layers = PS.R.charLayers.filter((l) => PS.Packs.owner('charLayers', l.id) === ID);
  for (const [bw, bh, hw] of [[6, 3, 8], [6, 4, 8], [7, 5, 9], [8, 7, 9], [8, 8, 10]]) {
    const F = { x: 100, bx: 96, bw, bh, bodyTop: 176, headTop: 166, hw, hh: hw - 1 };
    for (const l of layers) {
      const n = l.sprite(kind, S, F);
      assert.ok(PS.Sprites.has(n), n);
      const r = zaehle(() => l.draw(S, kind, F));
      assert.deepStrictEqual([r.img, r.fill, r.names], [1, 0, [n]]);
    }
  }
  // Symbole: icon.baustelle:* aus dem Blatt statt der 7×7-Karte
  for (const ic of [N('helm'), N('ziegel')]) {
    const r = zaehle(() => PS.Art.icon(ic, 10, 10));
    assert.ok(r.img === 1 && r.fill === 0 && r.names[0] === 'icon.' + ic, JSON.stringify(r));
  }
});

test('HD: ohne Bilddaten zeichnet alles wie bisher mit Rechtecken (Mischbetrieb)', () => {
  const g = spiel({ art: false });
  const PS = g.PS;
  for (const type of Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === ID)) {
    const r = g.draw(type, { state: { stufe: 5, _noetig: true } });
    assert.ok(r.fillRect > 0 && r.drawImage === 0 && r.nan === 0, type + ' ' + r.fillRect);
  }
  const L = PS.Loc.get(ID), cc = PS.Debug.countingContext();
  PS.Art.begin(cc, Object.assign({ loc: ID }, H.VIEW));
  L.backdropDyn(PS.Art, g.S, PS.Art.view());
  PS.R.items[N('ziegel')].draw(100, 150, 1);
  assert.ok(cc.counts.fillRect >= 6 && !cc.counts.drawImage);
});
