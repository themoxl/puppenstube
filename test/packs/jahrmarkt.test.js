// Tests des Packs „Jahrmarkt“ (02 §8 Pack-eigene Tests) gegen den echten Kern (core-v2, PS.API 2).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const H = require('../helpers/harness');

const ID = 'jahrmarkt';
const N = (k) => ID + ':' + k;
const spiel = (opts) => H.game(Object.assign({ packs: [ID], seed: 1 }, opts || {}));

// Objekt in den Garten von zuhause stellen
function stelle(g, kurz, x) {
  const type = N(kurz), t = g.PS.R.types[type];
  x = Math.min(x, g.PS.Loc.get('zuhause').width - t.w);
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level: 0, x });
  assert.ok(o, kurz + ' aufgestellt');
  return o;
}
function rechteck(g, o) { const r = g.PS.Loc.of(o).objRect(o); r.cx = r.x + Math.floor(r.w / 2); return r; }
const api = (g) => g.PS.Packs.api(ID);
const def = (g) => g.PS.Packs.def(ID);
// Kind in den Garten stellen (draußen, Ebene 0)
function imGarten(g, id, x) { const c = g.PS.Sim.findChar(g.S, id); c.level = 0; c.x = x; c.y = 190; c.mode = 'idle'; return c; }

test('Pack aktiviert: Ort, Typen mit Antippen, Aufstellung ohne Überlappung, Hand-Dinge, Töne', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.id + ': ' + e.msg), []);
  const L = PS.R.locations[ID];
  assert.ok(L && L.outdoor && L.sky && L.width === 540 && L.icon.rows.length === 7 && L.ambient === N('rummel'));
  for (const name of Object.keys(PS.R.types)) {
    if (PS.Packs.owner('types', name) !== ID) continue;
    const t = PS.R.types[name];
    assert.ok(t.tap, name + ': Antippen');
    assert.ok(t.w >= 10 && t.h >= 10, name + ': mindestens 10 px');
    if (t.use && t.use.sfx) assert.ok(PS.audio.has(t.use.sfx), name + ': ' + t.use.sfx);
    if (t.item) assert.ok(PS.R.items[t.item] && PS.R.items[t.item].objType === name, name + ': Preis hin und zurück');
  }
  const pl = def(g).placements.slice().sort((a, b) => a.x - b.x);
  let ende = 0;
  for (const p of pl) {
    assert.strictEqual(p.loc, ID);
    assert.ok(p.x >= ende, p.id + ' überlappt');
    ende = p.x + PS.R.types[p.type].w;
  }
  assert.ok(ende <= L.width);
  assert.ok(PS.R.icons[PS.R.actions[N('ballon_schenken')].ring.icon], 'Rad-Symbol');
  for (const s of ['carousel_music', 'organ_far', 'wheel_chime', 'floss_whirr', 'balloon_squeak', 'balloon_float', 'duck_squeak',
    'prize_ding', 'bumper_boing', 'can_clatter', 'ball_throw', 'gate_fanfare']) assert.ok(PS.audio.has(N(s)), s);
  assert.strictEqual(api(g).BALLON.length, 5);
  assert.strictEqual(api(g).WATTE.length, 3);
});

test('Jede Bude und jedes Fahrgeschäft über Cmd.use: das passende Bedürfnis steigt, Invarianten halten', () => {
  const liste = [['karussell', 'fun'], ['riesenrad', 'fun'], ['autoscooter', 'fun'], ['zuckerwatte', 'hunger'],
    ['ballonwagen', 'fun'], ['entenangeln', 'fun'], ['dosenwerfen', 'fun'], ['bank', 'energy']];
  for (const [kurz, need] of liste) {
    const g = spiel();
    const o = stelle(g, kurz, 420);
    const kind = g.PS.Sim.findChar(g.S, 'kind');
    kind.needs[need] = 25;
    assert.ok(g.PS.Sim.Cmd.use(g.S, kind, o), kurz);
    let best = 25;
    for (let i = 0; i < 90; i++) { g.run(0.5); best = Math.max(best, kind.needs[need]); }
    assert.ok(best > 35, kurz + ': ' + need + ' ' + best.toFixed(1));
    g.check();
  }
});

test('Antippen ohne Figur: jedes Ding reagiert sichtbar und hörbar, Buden wechseln die Sorte', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const toene = [];
  PS.Sim.sfx = (name) => { toene.push(name); };
  PS.Sim.later = (S2, d, name) => { toene.push(name); };
  const kurz = ['karussell', 'riesenrad', 'autoscooter', 'zuckerwatte', 'ballonwagen', 'entenangeln', 'dosenwerfen', 'lampions',
    'torbogen', 'wegweiser', 'windrad_ding', 'stern_ding', 'teddy_ding', 'flummi_ding'];
  const obj = {};
  kurz.forEach((k, i) => { obj[k] = stelle(g, k, 4 + i * 30); });
  for (const k of kurz) {
    const vorher = toene.length;
    PS.R.types[N(k)].tap(S, obj[k], rechteck(g, obj[k]));
    assert.ok(toene.length > vorher, k + ': Ton');
  }
  assert.ok(obj.karussell.state._bis > S.time && obj.riesenrad.state._bis > S.time && obj.autoscooter.state._bis > S.time, 'Fahrt startet');
  assert.ok(obj.zuckerwatte.state.open > 0 && S.ext[ID].watte === 1, 'Watte wächst, nächste Farbe');
  assert.ok(obj.ballonwagen.state.open > 0 && S.ext[ID].ballon === 1, 'Ballon hüpft, nächste Farbe');
  assert.ok(obj.entenangeln.state._ft === S.time && S.particles.some((p) => p.kind === N('tropfen')), 'Ente springt, Tropfen');
  assert.ok(obj.dosenwerfen.state.open > 0 && S.particles.some((p) => p.kind === N('softball')), 'Stoffball fliegt, Dosen purzeln');
  assert.strictEqual(obj.lampions.state.on, true);
  assert.ok(obj.torbogen.state.open > 0 && obj.wegweiser.state.wiggle > 0 && obj.flummi_ding.state.open > 0);
  // Durchwechseln läuft im Kreis
  for (let i = 0; i < 2; i++) PS.R.types[N('zuckerwatte')].tap(S, obj.zuckerwatte, rechteck(g, obj.zuckerwatte));
  assert.strictEqual(S.ext[ID].watte, 0);
});

test('Hand-Dinge: Watte, Ballon und Preise der Reihe nach (kein Zufall), Hände voll → freundlicher Ausweg', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, A = api(g);
  const kind = PS.Sim.findChar(S, 'kind'), mama = PS.Sim.findChar(S, 'mama'), papa = PS.Sim.findChar(S, 'papa');
  kind.item = mama.item = papa.item = null;
  const enten = [];
  PS.on(N('ente'), (e) => enten.push(e.item));
  // Preise: Windrad, Stern, Teddy, Flummi, Windrad … (ein Preis in der Hand wird gegen den nächsten getauscht)
  const preise = [];
  for (let i = 0; i < 5; i++) preise.push(A.enteFangen(S, kind, null));
  assert.deepStrictEqual(preise, ['windrad', 'kuschelstern', 'mini_teddy', 'flummi', 'windrad'].map(N));
  assert.deepStrictEqual(enten, preise);
  assert.strictEqual(S.ext[ID].enten, 5);
  // Watte in die freie Hand, Farben im Kreis (von vorn)
  S.ext[ID].watte = 0;
  assert.strictEqual(A.watteGeben(S, mama, null).item, N('watte_rosa'));
  mama.item = null;
  assert.strictEqual(A.watteGeben(S, mama, null).item, N('watte_blau'));
  // Ballon: Hand mit Watte → die Watte (Ding mit Wirkung, ohne Objekt) wird gegen den Ballon getauscht (Welle B4,
  // dinge-2: volle Hand tauscht); freie Hand → Ballon, nächste Farbe
  const b1 = A.ballonGeben(S, mama, null);
  assert.ok(b1.inHand && mama.item === N('ballon_rot'), 'Watte gegen Ballon getauscht');
  assert.strictEqual(A.ballonGeben(S, papa, null).item, N('ballon_gelb'));
  assert.strictEqual(S.ext[ID].ballon, 2);
  // Figur mit Ballon auf den Wagen: Ballon zurück (umkehrbar); ohne Ballon: normales Benutzen
  const wagen = stelle(g, 'ballonwagen', 440);
  assert.strictEqual(PS.R.types[N('ballonwagen')].receive(S, wagen, papa), true);
  assert.strictEqual(papa.item, null);
  assert.strictEqual(PS.R.types[N('ballonwagen')].receive(S, wagen, papa), false);
});

test('Ballon fliegt draußen sanft davon und kommt am nächsten Morgen zurück (Elternschalter)', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, d = def(g);
  const kind = imGarten(g, 'kind', 450);
  PS.Sim.findChar(S, 'mama').item = PS.Sim.findChar(S, 'papa').item = null;
  kind.item = N('ballon_blau');
  PS.Packs.tune(ID, { ballonWegProSek: 1 });
  // drinnen fliegt nichts weg
  const papa = PS.Sim.findChar(S, 'papa');
  papa.item = N('ballon_gelb'); papa.level = 0; papa.x = 250; papa.mode = 'idle';
  const weg = [];
  PS.on(N('ballon_weg'), (e) => weg.push(e.c.id));
  d.tickSlow(S);
  assert.deepStrictEqual(weg, ['kind']);
  assert.strictEqual(kind.item, null);
  assert.strictEqual(papa.item, N('ballon_gelb'), 'im Haus bleibt der Ballon');
  assert.strictEqual(S.ext[ID].weg.length, 1);
  assert.ok(kind.emote && kind.emote.kind === 'wave', 'winkt ihm nach');
  // noch am selben Tag: kommt nicht zurück
  d.tickSlow(S);
  assert.strictEqual(kind.item, null);
  // nächster Morgen: zurück in die freie Hand
  PS.Packs.tune(ID, { ballonWegProSek: 0 });
  d.on.dayStart({ S, day: 1 });
  d.tickSlow(S);
  assert.strictEqual(kind.item, N('ballon_blau'));
  assert.strictEqual(S.ext[ID].weg.length, 0);
  // Elternschalter aus: nichts fliegt weg
  PS.Settings.set(ID, 'ballonFliegt', false);
  PS.Packs.tune(ID, { ballonWegProSek: 1 });
  d.tickSlow(S);
  assert.strictEqual(kind.item, N('ballon_blau'));
});

test('Geld: 1 Münze für Fahrt, Watte, Ballon; reicht es nicht, ist es geschenkt; nie negativ; Entenangeln gratis; Geld aus = gratis', () => {
  // Ohne Anbieter (Geld aus): alles gratis
  const frei = spiel();
  const kf = frei.PS.Sim.findChar(frei.S, 'kind');
  assert.strictEqual(api(frei).bezahlen(frei.S, kf, 1, null), 'gratis');
  // Probe-Anbieter für PS.Wallet (nur in diesem Test, aus einer Temp-Datei)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-jahrmarkt-'));
  const datei = path.join(dir, '99-probegeld.js');
  fs.writeFileSync(datei, "(function (PS) { 'use strict'; let n = 0;\n" +
    "PS.Packs.register({ id: 'probegeld', version: 1, coreApi: 2, api: { setze(v) { n = v; }, stand() { return n; } },\n" +
    "  provides: { wallet: { enabled() { return true; }, balance() { return n; }, canPay(S, k) { return n >= k; },\n" +
    "    pay(S, k) { if (n < k) return false; n -= k; return true; }, earn(S, k) { n += k; } } } });\n" +
    "})(globalThis.PS = globalThis.PS || {});\n");
  try {
    const g = spiel({ extra: [datei] });
    const PS = g.PS, S = g.S, A = api(g), geld = PS.Packs.api('probegeld');
    const kind = PS.Sim.findChar(S, 'kind');
    kind.item = null;
    geld.setze(2);
    const karu = stelle(g, 'karussell', 300);
    PS.R.types[N('karussell')].use.start(S, kind, karu);
    assert.strictEqual(geld.stand(), 1, 'Fahrt kostet 1');
    assert.strictEqual(A.watteGeben(S, kind, null).bezahlt, 'bezahlt');
    assert.strictEqual(geld.stand(), 0);
    kind.item = null;
    const b = A.ballonGeben(S, kind, null);
    assert.strictEqual(b.bezahlt, 'geschenkt', 'reicht nicht → geschenkt, kein Nein');
    assert.strictEqual(kind.item, N('ballon_rot'));
    assert.strictEqual(geld.stand(), 0, 'nie negativ');
    geld.setze(3);
    kind.item = null;
    A.enteFangen(S, kind, null);
    assert.strictEqual(geld.stand(), 3, 'Entenangeln kostet nichts');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Ausflug und Schenken: Kinder nur mit Erwachsenen, niemand Kleines bleibt allein; Ballon geht an ein Kind', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, A = api(g);
  for (const c of S.chars) { c.mode = 'idle'; c.cmdT = 99; c.level = 0; c.item = null; }
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => PS.Sim.findChar(S, id));
  assert.deepStrictEqual(Array.from(A.gruppe(S, kind)), ['kind', 'mama'], 'Kind nimmt einen Erwachsenen mit');
  assert.deepStrictEqual(Array.from(A.gruppe(S, mama)), ['mama', 'kind'], 'Erwachsene nehmen das Kind mit');
  mama.mode = papa.mode = 'use';
  assert.strictEqual(A.gruppe(S, kind), null, 'ohne freien Erwachsenen bleibt das Kind da');
  kind.mode = 'use';
  mama.mode = 'idle';
  papa.loc = 'stadt';
  assert.strictEqual(A.gruppe(S, mama), null, 'das Kind bliebe sonst allein zurück');
  papa.loc = 'zuhause';
  const ctx = { phase: 'tag', dl: 1, chars: S.chars, objects: S.objects, pets: [] };
  // Schenken: Papa hat einen Ballon, das Kind hat freie Hände
  for (const c of S.chars) c.mode = 'idle';
  papa.item = N('ballon_lila');
  const p = PS.R.actions[N('ballon_schenken')].plan(S, papa, ctx);
  assert.ok(p && p.target === 'kind' && p.score > 0);
  assert.strictEqual(PS.R.actions[N('ballon_schenken')].ring.when(S, papa, kind), true);
  PS.R.actions[N('ballon_schenken')].done(S, papa, { an: 'kind' }, false);
  assert.strictEqual(kind.item, N('ballon_lila'));
  assert.strictEqual(papa.item, null);
});

test('Zeichnen: Typen, Posen-Bilder, Render-Hooks, Partikel und Hand-Dinge im Budget, ohne Zufall und NaN', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const VIEW = { camX: 0, viewW: 504, H: 216, extra: 0 };
  function zaehle(fn) {
    const cc = PS.Debug.countingContext();
    const r0 = PS.U.rngCalls();
    PS.Art.begin(cc, VIEW);
    fn();
    return { n: cc.counts.fillRect, img: cc.counts.drawImage || 0, nan: cc.counts.nan, rng: PS.U.rngCalls() - r0 };
  }
  // Fahrgeschäfte in voller Fahrt (Laufzeitfelder), Tag und Nacht
  for (const kurz of ['karussell', 'riesenrad', 'autoscooter']) {
    for (const t of [0, 3.7, 11.2]) {
      const r = g.draw(N(kurz), { state: { _ph: t, _bis: 1e9, open: 1 } });
      assert.ok(r.fillRect <= 120 && r.nan === 0 && r.rngCalls === 0, kurz + ' ' + JSON.stringify(r));
    }
  }
  // Posen: Bild-Teile (overlay) und Anker liefern ganze Zahlen ohne Zufall
  const kind = PS.Sim.findChar(S, 'kind');
  const F = { x: 100, y: 150, handR: { x: 104, y: 140 }, handL: { x: 96, y: 140 } };
  const geraet = { gondel: 'riesenrad', scooter: 'autoscooter', reiten: 'karussell', angeln: 'entenangeln', werfen: 'dosenwerfen' };
  for (const pose of Object.keys(geraet)) {
    const o = stelle(g, geraet[pose], 200);
    kind.mode = 'use'; kind.use = { objId: o.id, slot: 1, t: 2, pose: N(pose) };
    const P = PS.R.poses[N(pose)];
    if (P.overlay) {
      const r = zaehle(() => P.overlay(S, kind, F));
      assert.ok(r.n <= 12 && r.nan === 0 && r.rng === 0, pose);
    }
    if (P.anchor) {
      const a = P.anchor(S, kind, o);
      assert.ok(Number.isInteger(a.x) && Number.isInteger(a.y), pose + ' Anker');
    }
    if (P.arms) for (const t of [0, 0.4, 1.3]) assert.strictEqual(P.arms(t, kind).length, 2);
  }
  kind.mode = 'idle'; kind.use = null;
  // Render-Hook: ein fliegender Ballon; Nachtlichter nur noch als Typ-Feld glow (kein eigener Licht-Hook mehr)
  S.clock = 0.85;
  const lichter = ['lampions', 'karussell', 'riesenrad', 'torbogen', 'autoscooter'];
  lichter.forEach((k, i) => { stelle(g, k, 10 + i * 80).state.on = true; });
  api(g).daten(S).weg.push({ item: N('ballon_rot'), an: 'kind', loc: 'zuhause', x: 200, y: 150, t0: S.time - 2, bereit: 0 });
  const hooks = PS.R.render.filter((h) => PS.Packs.owner('render', h.id) === ID);
  assert.deepStrictEqual(Array.from(hooks, (h) => h.id), [N('ballons')]);
  for (const h of hooks) {
    const r = zaehle(() => h.draw(PS.Art, S, VIEW));   // HD: Ballons als Bilder (drawImage)
    assert.ok(r.n + r.img > 0 && r.n + r.img <= 300 && r.nan === 0 && r.rng === 0, h.id + ' ' + JSON.stringify(r));
  }
  for (const k of lichter) assert.strictEqual(typeof PS.R.types[N(k)].glow, 'function', k + ': glow');
  let n = 0;
  const glanz = zaehle(() => { n = PS.Render.glow(S, { loc: 'zuhause', camX: 0, viewW: 554, night: true }); });
  // HD: Lämpchen als Bild '<typ>.licht' (drawImage), der Schein bleibt Rechteck
  assert.ok(n >= lichter.length && glanz.n > 0 && glanz.img >= 1 && glanz.n + glanz.img <= 300 && glanz.nan === 0 && glanz.rng === 0, 'Glanz ' + n + ' ' + JSON.stringify(glanz));
  // Lampions aus: kein Schein; tagsüber zeichnet der Kern gar nichts
  for (const o of S.objects) if (o.type === N('lampions')) o.state.on = false;
  const aus = zaehle(() => PS.R.types[N('lampions')].glow(10, 100, 40, 46, { on: false }, S));
  assert.strictEqual(aus.n, 0);
  assert.strictEqual(PS.Render.glow(S, { loc: 'zuhause', camX: 0, viewW: 554, night: false }), 0);
  // Hintergrund des Ortes
  const L = PS.R.locations[ID];
  const bg = zaehle(() => { L.backdrop(PS.Art, S, VIEW); L.backdropDyn(PS.Art, S, VIEW); });
  assert.ok(bg.nan === 0 && bg.rng === 0 && bg.n < 400, 'Hintergrund ' + bg.n);
  // Partikel ≤ 3, Hand-Dinge ≤ 12 Rechtecke
  for (const n of Object.keys(PS.R.particles)) {
    if (PS.Packs.owner('particles', n) !== ID) continue;
    const r = zaehle(() => PS.R.particles[n](PS.Art, { t: 0.2, life: 1, seed: 0.5, color: null }, 50, 60));
    assert.ok(r.n <= 3 && r.rng === 0, n);
  }
  for (const n of Object.keys(PS.R.items)) {
    if (PS.Packs.owner('items', n) !== ID) continue;
    const r = zaehle(() => PS.R.items[n].draw(100, 150, 1));
    assert.ok(r.n > 0 && r.n <= 12 && r.nan === 0, n);
  }
});

test('Spielstand: sanitize säubert Unsinn und ist Initialisierer', () => {
  const g = spiel();
  const s = def(g).save.sanitize;
  const leer = { watte: 0, ballon: 0, preis: 0, fahrten: 0, enten: 0, wuerfe: 0, weg: [] };
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s(undefined))), leer);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s('quatsch'))), leer);
  const x = s({ watte: 99, ballon: -3, preis: 'x', fahrten: 1e12, enten: NaN, wuerfe: 4.7,
    weg: [null, { item: 'fremd:ding' }, { item: N('ballon_rot'), an: 'kind', x: 'a', y: 120, t0: 5, bereit: 1 }, 7] });
  assert.strictEqual(x.watte, 2);
  assert.strictEqual(x.ballon, 0);
  assert.strictEqual(x.preis, 0);
  assert.strictEqual(x.fahrten, 1e6);
  assert.strictEqual(x.wuerfe, 4);
  assert.strictEqual(x.weg.length, 1);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(x.weg[0])), { item: N('ballon_rot'), an: 'kind', loc: ID, x: 100, y: 120, t0: 5, bereit: 1 });
  const viele = s({ weg: Array.from({ length: 20 }, () => ({ item: N('ballon_gelb') })) });
  assert.strictEqual(viele.weg.length, 6);
});

test('Spielstand v2: Jahrmarkt-Daten hin und zurück, ohne Pack und wieder mit', () => {
  const g = spiel();
  const d = api(g).daten(g.S);
  d.enten = 7; d.watte = 2;
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload({});
  assert.strictEqual(wieder.S.ext[ID].enten, 7);
  assert.strictEqual(wieder.S.ext[ID].watte, 2);
});

test('Ort: Aufstellung, Torbogen nach Hause, Ausflug nur nach Kern-Regel (Schalter, Takt), Heimweg über kern:heimweg', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const hier = S.objects.filter((o) => o.loc === ID).map((o) => o.type);
  for (const k of ['karussell', 'riesenrad', 'autoscooter', 'zuckerwatte', 'ballonwagen', 'entenangeln', 'dosenwerfen', 'torbogen']) {
    assert.ok(hier.includes(N(k)), k);
  }
  assert.strictEqual(PS.R.types[N('torbogen')].portal.to, 'zuhause');
  S.clock = 0.3;
  const papa = PS.Sim.findChar(S, 'papa');
  for (const n in papa.needs) papa.needs[n] = 60;
  assert.ok(g.rank(papa).some((p) => p.id === N('hingehen')));
  // Kein eigener Ausflugsschalter mehr: der zentrale des Kerns gilt (Entscheidung 15)
  assert.ok(!('ausfluege' in def(g).ui.settings));
  PS.Settings.set('kern', 'ausfluege', false);
  assert.ok(!g.rank(papa).some((p) => p.id === N('hingehen')));
  PS.Settings.set('kern', 'ausfluege', true);
  // Ausflugs-Takt des Kerns: gerade erst war jemand unterwegs → kein neuer Ausflug (sonst Aufbruch und Abwinken)
  S._kernAusflugT = S.gameTime != null ? S.gameTime : S.time;
  assert.ok(!g.rank(papa).some((p) => p.id === N('hingehen')), 'Takt gilt');
  delete S._kernAusflugT;
  // Abends: kein eigener Heimweg mehr, der Kern bringt die Familie heim, die Kleinen gehen mit
  assert.ok(!PS.R.actions[N('heimgehen')]);
  for (const c of S.chars) { c.loc = ID; c.x = 100; c.mode = 'idle'; }
  S.clock = 0.85;
  const heim = g.rank(papa).find((p) => p.id === 'kern:heimweg');
  assert.ok(heim && heim.plan && heim.plan.target === 'zuhause', 'kern:heimweg für die Startfamilie');
  assert.ok(PS.R.actions['kern:heimweg'].run(S, papa, heim.plan));
  const kind = PS.Sim.findChar(S, 'kind');
  assert.ok(kind.mode === 'travel' || kind.mode === 'walk', 'das Kind geht mit');
  g.run(90).check();
  assert.ok(S.chars.every((c) => !c.loc || c.loc === 'zuhause'), 'alle wieder zu Hause');
  g.run(510).check();
});

test('Kern ruft Tipp-, Benutzen- und Langsam-Hooks: Zuckerwatte landet in der Hand', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const o = stelle(g, 'zuckerwatte', 420);
  const kind = PS.Sim.findChar(S, 'kind');
  kind.item = null;
  assert.ok(PS.Sim.Cmd.use(S, kind, o));
  let hatte = false;
  for (let i = 0; i < 120 && !hatte; i++) { g.run(0.5); hatte = /watte_/.test(kind.item || '') || kind.needs.hunger > 90; }
  assert.ok(hatte, 'Watte in der Hand oder genascht');
  g.check();
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §9): jeder Typ zeichnet über sprite (+ overlay) ohne fehlende Frames, auch in Fahrt, je
// Sorte, angetippt und nachts; Posen-Overlays, Lichter, Ballons, Partikel, Hand-Dinge und Ort ebenso. Ohne Bilddaten
// (Mischbetrieb) zeichnet die alte draw-Funktion weiter.
test('HD: jeder Typ zeichnet über sprite, ohne fehlende Frames und ohne Rechtecke (Fahrt, Sorten, Antippen, Nacht)', () => {
  const g = spiel({ strict: true });
  const PS = g.PS, S = g.S, d = api(g).daten(S);
  const typen = Object.keys(PS.TYPES).filter((t) => PS.Packs.owner('types', t) === ID);
  assert.strictEqual(typen.length, 15);
  const zustaende = [null, { _ph: 0.4, _bis: 1e9 }, { _ph: 3.7, _bis: 1e9, open: 1 }, { _ph: 11.2, _bis: 1e9 },
    { _ph: 1.96, _bis: 1e9, open: 1 }, { on: true }, { on: true, open: 0.5 }, { _ft: 0, open: 1.4 }];
  const gesehen = new Set();
  for (const type of typen) {
    assert.ok(PS.TYPES[type].sprite, type + ': sprite fehlt');
    for (const sorte of [0, 1, 2, 3, 4]) {
      d.watte = sorte % 3; d.ballon = sorte;
      for (const night of [false, true]) {
        for (const st of zustaende) {
          for (const time of [0, 0.37, 1.1, 2.9, 7.3]) {
            S.time = time;
            const r = g.draw(type, Object.assign({ night }, st ? { state: st } : {}));
            const wo = type + ' ' + JSON.stringify({ st, sorte, night, time });
            assert.deepStrictEqual(r.missing, [], wo);
            assert.strictEqual(r.fillRect, 0, wo + ': Rechtecke statt Bild');
            assert.ok(r.drawImage >= 1 && r.drawImage <= 12, wo + ': ' + r.drawImage + ' Bilder');
            assert.ok(r.nan === 0 && r.rngCalls === 0, wo);
            for (const n of r.sprites) { assert.ok(n === type || n.startsWith(type + '.'), wo + ': fremder Frame ' + n); gesehen.add(n); }
          }
        }
      }
    }
  }
  d.watte = 0; d.ballon = 0;
  // bewegte Teile kommen wirklich vor
  for (const n of [N('karussell.figur.1.hinten'), N('riesenrad.rad.5'), N('riesenrad.korb.5'), N('autoscooter.wagen.2'),
    N('entenangeln.ente'), N('zuckerwatte.v2.an.1'), N('ballonwagen.offen.v4'), N('lampions.an.3'), N('flummi_ding.offen.5')]) {
    assert.ok(gesehen.has(n), n + ' nie gezeichnet');
  }
});

test('HD: Posen-Overlays, Lichter, Ballons, Partikel, Sticker, Hand-Dinge und Ortsbild aus Frames', () => {
  const g = spiel({ strict: true });
  const PS = g.PS, S = g.S;
  const m0 = H.missingNow(PS);
  function zaehle(fn) {
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, H.VIEW);
    fn();
    return { n: cc.counts.fillRect, img: cc.counts.drawImage || 0, nan: cc.counts.nan, sprites: Array.from(cc.sprites || []) };   // Liste aus dem vm-Kontext kopieren
  }
  const kind = PS.Sim.findChar(S, 'kind');
  const F = { x: 100, y: 150, handR: { x: 104, y: 140 }, handL: { x: 96, y: 140 } };
  for (const [pose, typ, frame] of [['gondel', 'riesenrad', 'over.v'], ['scooter', 'autoscooter', 'over.v'], ['angeln', 'entenangeln', 'over.']]) {
    const o = stelle(g, typ, 200);
    for (const slot of [0, 1]) {
      kind.mode = 'use'; kind.use = { objId: o.id, slot, t: 2, pose: N(pose) };
      const r = zaehle(() => PS.R.poses[N(pose)].overlay(S, kind, F));
      assert.ok(r.n === 0 && r.img === 1, pose + ' ' + slot + ' ' + JSON.stringify(r));
      const want = 'pose.' + N(pose) + '.' + (pose === 'angeln' && slot ? 'over.links.' : frame);
      assert.ok(r.sprites[0].startsWith(want), r.sprites[0] + ' statt ' + want + '…');
    }
  }
  kind.mode = 'idle'; kind.use = null;
  // Nacht: Lämpchen als <typ>.licht, der Schein bleibt Code; ein davonfliegender Ballon als Hand-Ding-Bild
  S.clock = 0.85;
  ['lampions', 'karussell', 'riesenrad', 'torbogen', 'autoscooter'].forEach((k, i) => { stelle(g, k, 10 + i * 80).state.on = true; });
  api(g).daten(S).weg.push({ item: N('ballon_gruen'), an: 'kind', loc: 'zuhause', x: 200, y: 150, t0: S.time - 2, bereit: 0 });
  const hook = (id) => PS.R.render.find((h) => h.id === N(id));
  // seit spielbar-3 im Glanz-Durchgang des Kerns (type.glow), nicht mehr als eigener Haken
  const licht = zaehle(() => PS.Render.glow(S, { loc: 'zuhause', camX: 0, viewW: 554, night: true }));
  for (const k of ['lampions', 'karussell', 'riesenrad', 'torbogen', 'autoscooter']) assert.ok(licht.sprites.includes(N(k + '.licht')), k + '.licht');
  assert.ok(licht.n <= 6, 'nur der Schein als Rechtecke: ' + licht.n);
  const weg = zaehle(() => hook('ballons').draw(PS.Art, S, H.VIEW));
  assert.deepStrictEqual([weg.n, weg.sprites], [0, ['item.' + N('ballon_gruen')]]);
  // Ort: Bild 2·540 × 528, ferne Ballons am Tag als Frames
  const L = PS.R.locations[ID];
  assert.strictEqual(L.backdropSprite, 'ort.' + ID);
  assert.deepStrictEqual(Object.assign({}, PS.Sprites.size(L.backdropSprite)), { w: 2 * L.width, h: 2 * PS.MAX_H });
  S.clock = 0.5;
  const dyn = zaehle(() => L.backdropDyn(PS.Art, S, H.VIEW));
  assert.deepStrictEqual([dyn.n, dyn.img], [0, 3]);
  // Partikel: Farbe → Frame (fremde Farbe: Rechtecke), höchstens 3 Aufrufe
  const p = (art, color) => zaehle(() => PS.R.particles[N(art)](PS.Art, { t: 0.2, life: 1, seed: 0.5, color, x: 50.5, y: 60 }, 51, 60));
  for (const [k, col, frame] of [['watte', null, 'p.jahrmarkt:watte'], ['watte', '#a8d8f0', 'p.jahrmarkt:watte.blau'],
    ['softball', null, 'p.jahrmarkt:softball'], ['softball', PS.C.purple, 'p.jahrmarkt:softball.lila'],
    ['tropfen', null, 'p.jahrmarkt:tropfen'], ['muenze', null, 'p.jahrmarkt:muenze']]) {
    assert.deepStrictEqual(p(k, col).sprites, [frame], k + ' ' + col);
  }
  const fremd = p('softball', '#123456');
  assert.ok(fremd.img === 0 && fremd.n > 0 && fremd.n <= 3, 'fremde Farbe: Rechtecke');
  // Hand-Dinge: sprite = item.<name> mit Anker (zeichnet der Figuren-Kern mit hd/figuren)
  for (const n of Object.keys(PS.R.items)) {
    if (PS.Packs.owner('items', n) !== ID) continue;
    assert.strictEqual(PS.R.items[n].sprite, 'item.' + n);
    assert.ok(PS.Sprites.has('item.' + n) && PS.Sprites.frame('item.' + n).pivot, n + ': Frame mit Anker');
  }
  // Sticker (Album): Bild statt Rechtecke, grau mit eigener Fassung
  const al = [];
  const api0 = PS.Packs.api;
  PS.Packs.api = (id) => (id === 'album' ? { registriere: (s) => al.push(s), gefunden() {} } : api0(id));
  try { def(g).on.activated({ S, id: ID }); } finally { PS.Packs.api = api0; }
  assert.strictEqual(al.length, 2);
  for (const s of al) {
    for (const grau of [false, true]) {
      const r = zaehle(() => s.draw(10, 10, grau));
      assert.deepStrictEqual([r.n, r.sprites], [0, ['sticker.' + s.id + (grau ? '.grau' : '')]], s.id);
    }
  }
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
});

test('HD Mischbetrieb: ohne Bilddaten zeichnen Typen, Overlays und Ort wie bisher mit Rechtecken', () => {
  const g = spiel({ art: false });
  const PS = g.PS, S = g.S;
  for (const type of Object.keys(PS.TYPES).filter((t) => PS.Packs.owner('types', t) === ID)) {
    const r = g.draw(type, { state: { _ph: 3.7, _bis: 1e9, open: 1, on: true } });
    assert.ok(r.drawImage === 0 && r.fillRect > 0 && r.fillRect <= 120 && r.missing.length === 0, type + ' ' + JSON.stringify(r));
  }
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, H.VIEW);
  PS.R.locations[ID].backdropDyn(PS.Art, S, H.VIEW);
  PS.R.poses[N('scooter')].overlay(S, PS.Sim.findChar(S, 'kind'), { x: 100, y: 150, handR: { x: 104, y: 140 } });
  assert.ok(cc.counts.fillRect > 0 && !cc.counts.drawImage);
});
