// Tests für das Pack bahnhof (Bahnhof & Zugfahrt), Kern-API 2.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'bahnhof';
const T = (n) => ID + ':' + n;
const spiel = (seed) => H.game({ packs: [ID], seed: seed || 1 });
const def = (g) => g.PS.Packs.def(ID);
const api = (g) => g.PS.Packs.api(ID);
test('Fahrt: Zug, Kuh, Fluss und Berg haben verschiedene Trefferflächen', () => {
  const g = spiel(), K = api(g)._, V = { viewW: 352, H: 216 };
  const z = { t: 0 }, hit = (sx, sy) => K.reiseTreffer(z, { sx, sy }, V).art;
  assert.strictEqual(hit(176, 140), 'zug');
  assert.strictEqual(hit(265, 134), 'kuh');
  assert.strictEqual(hit(5, 25), 'landschaft');
  // Die Strecke staucht sich für unterschiedliche Fahrtdauern; nach echten Trefferzonen suchen.
  const fluss = Array.from({ length: 352 }, (_, x) => hit(x, 180));
  assert.ok(fluss.includes('fluss'));
  z.t = K.dauer() / 2;
  assert.ok(Array.from({ length: 352 }, (_, x) => hit(x, 90)).includes('tunnel'));
});
const typ = (g, n) => g.PS.R.types[n];
const figur = (g, id) => g.PS.Sim.findChar(g.S, id);

// Objekt aufstellen. Standard: Garten von zuhause.
function neu(g, type, x, extra, loc) {
  const o = g.PS.World.addObject(g.S, { type, loc: loc || 'zuhause', level: 0, x });
  assert.ok(o, type + ' aufgestellt');
  Object.assign(o.state, extra || {});
  return o;
}
// Der aufgestellte Zug am Bahnhof
const zug = (g) => api(g).zug(g.S);
// Figur ohne Weg an den Bahnhof stellen
function hin(g, c, x) { c.loc = ID; c.level = 0; c.x = x || 120; c.y = 190; c.mode = 'idle'; c.route = []; c.goal = null; c.cmdT = 99; }
function tippen(g, o) {
  const t = typ(g, o.type);
  const r = g.PS.Loc.of(o).objRect(o);
  if (typeof t.tap === 'function') t.tap(g.S, o, Object.assign({ cx: r.x + r.w / 2 }, r));
  else g.PS.Sim.Cmd.tapObj(g.S, o);
}
// Töne mitschreiben: alle Wege enden in PS.hooks.sfx (PS.Sim.sfx, Kern-Tipps, verzögerte Töne)
function toene(g) {
  const list = [];
  const alt = g.PS.hooks.sfx;
  g.PS.hooks.sfx = (name, opts) => { list.push(name); return alt(name, opts); };
  return list;
}
const plain = (x) => JSON.parse(JSON.stringify(x));
// Zug-Fahrplan von Hand weiterrechnen (ohne den Rest der Welt)
function fahre(g, o, sek) { const t = typ(g, T('zug')); for (let i = 0; i < Math.round(sek * 10); i++) { t.tick(g.S, o, 0.1); g.S.time += 0.1; } }
function ctx(g) {
  return { dl: g.PS.Cal.daylight(g.S), phase: g.PS.Cal.phase(g.S), objects: g.S.objects, chars: g.S.chars, pets: [],
    urgency: () => 0, nearest: () => null };
}

test('Pack aktiviert: Ort, Dinge, Aufstellung ohne Überlappung, Hand-Dinge, Rad-Symbol', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.id + ': ' + e.msg), []);
  const L = PS.R.locations[ID];
  assert.ok(L && L.outdoor && L.sky && L.width === 520 && L.icon.rows.length === 7 && typeof L.backdrop === 'function');
  const eigene = Object.keys(PS.R.types).filter((n) => n.indexOf(ID + ':') === 0);
  assert.strictEqual(eigene.length, 10);
  assert.deepStrictEqual(PS.Loc.portalOf(T('ausgang')).to, 'zuhause', 'Tür führt nach Hause');
  for (const n of eigene) assert.ok(typ(g, n).tap, n + ': Antippen');
  const boden = def(g).placements.filter((p) => !typ(g, p.type).wall).sort((a, b) => a.x - b.x);
  let ende = 0;
  for (const p of boden) {
    assert.strictEqual(p.loc, ID);
    assert.ok(p.x >= ende, p.id + ' überlappt');
    ende = p.x + typ(g, p.type).w;
  }
  assert.ok(ende <= L.width);
  for (const it of [T('fahrkarte'), T('kelle')]) assert.ok(PS.R.items[it] && PS.R.items[it].use, it);
  assert.ok(PS.R.icons[PS.R.actions[T('tschutschu')].ring.icon], 'Rad-Symbol');
});

test('Zug-Fahrplan: steht, fährt ab, kommt wieder; Rufen holt ihn sofort; Signal und Ereignisse folgen', () => {
  const g = spiel();
  const PS = g.PS, A = api(g);
  const o = neu(g, T('zug'), 100);
  const sig = neu(g, T('signal'), 300);
  const ev = [];
  PS.on(T('einfahrt'), () => ev.push('ein'));
  PS.on(T('abfahrt'), (e) => ev.push('ab:' + e.ziel));
  assert.strictEqual(o.state.phase, A.PHASE.HALT);
  fahre(g, o, 23);
  assert.strictEqual(o.state.phase, A.PHASE.AB);
  assert.strictEqual(sig.state.on, true, 'Signal grün bei der Abfahrt');
  fahre(g, o, 6);
  assert.strictEqual(o.state.phase, A.PHASE.WEG);
  assert.strictEqual(sig.state.on, false);
  assert.ok(A.zugRufen(g.S, o));
  assert.strictEqual(sig.state.on, true, 'Rufen stellt das Signal auf Grün');
  fahre(g, o, 2);
  assert.strictEqual(o.state.phase, A.PHASE.EIN, 'kommt nach dem Rufen gleich');
  fahre(g, o, 6);
  assert.strictEqual(o.state.phase, A.PHASE.HALT);
  assert.strictEqual(o.state.tuer > 0.9, true, 'Türen offen');
  assert.deepStrictEqual(ev, ['ab:zuhause', 'ein']);
  assert.strictEqual(o.state.nr, 2);
});

test('Antippen ohne Figur: jedes Ding reagiert mit Bild und Ton', () => {
  const g = spiel();
  const PS = g.PS, A = api(g);
  const ton = toene(g);
  const o = {};
  ['zug', 'automat', 'schaffner', 'bank', 'uhr', 'signal', 'anzeiger', 'laterne', 'gepaeckwagen'].forEach((k, i) => {
    o[k] = neu(g, T(k), k === 'zug' ? 10 : 170 + i * 32);
  });
  for (const k of Object.keys(o)) {
    const vorher = ton.length;
    tippen(g, o[k]);
    assert.ok(ton.length > vorher, k + ': Ton');
  }
  assert.ok(o.zug.state._gruss === g.S.time && ton.indexOf(T('train_horn')) >= 0, 'Zug hupt, Fahrgäste winken');
  assert.ok(o.automat.state.open > 0 && g.S.particles.some((p) => p.kind === T('karte')), 'Fahrkarte springt heraus');
  assert.ok(o.schaffner.state.open > 0 && ton.indexOf(T('whistle')) >= 0, 'Schaffner pfeift');
  assert.ok(o.zug.state.abIn > 0 && o.zug.state.abIn <= 1, 'nach dem Pfiff fährt der Zug ab');
  assert.ok(o.uhr.state.wiggle > 0 && o.gepaeckwagen.state.open > 0 && o.bank.state.wiggle > 0);
  assert.strictEqual(o.laterne.state.on, true);
  // fehlt der Zug: Antippen des Gleises oder des Signals ruft ihn
  fahre(g, o.zug, 8);
  assert.strictEqual(o.zug.state.phase, A.PHASE.WEG);
  tippen(g, o.signal);
  assert.strictEqual(o.zug.state.ruf, true);
});

test('Benutzen über Cmd.use: Bank (Energie), Automat und Schaffner (Spaß), Gepäckwagen (Kind reitet)', () => {
  for (const [kurz, need, wer] of [['bank', 'energy', 'mama'], ['automat', 'fun', 'mama'], ['schaffner', 'fun', 'papa'], ['gepaeckwagen', 'fun', 'kind']]) {
    const g = spiel();
    const o = neu(g, T(kurz), 440);
    const c = figur(g, wer);
    c.needs[need] = 25;
    assert.ok(g.PS.Sim.Cmd.use(g.S, c, o), kurz);
    let best = 25;
    for (let i = 0; i < 80; i++) { g.run(0.5); best = Math.max(best, c.needs[need]); }
    assert.ok(best > 30, kurz + ': ' + need + ' ' + best.toFixed(1));
    g.check();
  }
  // Ende des Benutzens: Fahrkarte (zählt; ohne Hand-Dinge geht nichts verloren) und Kelle vom Schaffner
  const g = spiel();
  const kind = figur(g, 'kind');
  const au = neu(g, T('automat'), 440), sch = neu(g, T('schaffner'), 470);
  typ(g, T('automat')).use.end(g.S, kind, au, false);
  assert.strictEqual(g.S.ext[ID].karten, 1);
  assert.ok(au.state.open > 0);
  assert.strictEqual(kind.item, T('fahrkarte'));
  typ(g, T('schaffner')).use.end(g.S, kind, sch, false);
  assert.ok(sch.state.open > 0);
  assert.strictEqual(kind.item, T('kelle'), 'eigene Dinge werden getauscht');
});

test('Einsteigen: Figur auf den Zug ziehen ruft ihn und merkt sie vor; ohne Reise winkt sie freundlich', () => {
  const g = spiel();
  const A = api(g), PS = g.PS;
  const o = zug(g);
  fahre(g, o, 29);
  assert.strictEqual(o.state.phase, A.PHASE.WEG);
  const kind = figur(g, 'kind');
  hin(g, kind);
  assert.strictEqual(typ(g, T('zug')).receive(g.S, o, kind), true);
  assert.strictEqual(kind._bahnhof.einsteigen, o.id);
  assert.strictEqual(o.state.ruf, true, 'der Zug wird gerufen');
  fahre(g, o, 8);
  assert.strictEqual(o.state.phase, A.PHASE.HALT);
  kind.mode = 'idle';
  def(g).tickSlow(g.S);
  assert.strictEqual(kind._bahnhof.einsteigen, null, 'Merker abgearbeitet');
  assert.strictEqual(kind.mode, 'travel');
  assert.strictEqual(kind.travel.via, o.id);
  assert.strictEqual(A._.imZug(kind, o), false, 'geht erst zur Tür');
  // Baby steigt nie allein ein
  assert.strictEqual(A.einsteigen(g.S, { id: 'b', needs: {}, stage: 'baby', loc: 'zuhause' }, {}), false);
  g.check();
  assert.ok(PS.Packs.has(ID));
});

test('Mitfahren am Bahnhof: Figuren steigen ein, der Zug fährt mit ihnen ab, am Ziel kommen sie an', () => {
  const g = spiel();
  const A = api(g);
  const o = zug(g);
  const mama = figur(g, 'mama');
  g.PS.Sim.Cmd.travel(g.S, mama, ID, {});
  g.run(20);
  assert.strictEqual(mama.loc, ID);
  const ab = [], an = [];
  g.PS.on(T('abfahrt'), (e) => ab.push(e.ids.slice()));
  g.PS.on(T('angekommen'), (e) => an.push(e.c.id + '>' + e.ziel));
  mama.mode = 'idle';
  assert.ok(A.einsteigen(g.S, mama, { vomKind: true }));
  g.run(40);
  assert.ok(ab.some((ids) => ids.indexOf('mama') >= 0), 'mit Mama abgefahren');
  assert.deepStrictEqual(an, ['mama>zuhause']);
  assert.strictEqual(mama.loc, 'zuhause');
  assert.ok(o.state.phase !== A.PHASE.HALT || o.state.pt < 22);
  g.check();
});

test('Kelle: Pfeifen lässt den stehenden Zug abfahren, ruft sonst einen', () => {
  const g = spiel();
  const A = api(g);
  const o = neu(g, T('zug'), 100);
  const kind = figur(g, 'kind');
  kind.loc = 'zuhause';
  g.PS.emit('itemUsed', { S: g.S, c: kind, item: T('kelle'), t: 2, consumed: false });
  assert.ok(o.state.abIn > 0 && o.state.abIn <= 1.2);
  fahre(g, o, 2);
  assert.strictEqual(o.state.phase, A.PHASE.AB);
  fahre(g, o, 6);
  g.PS.emit('itemUsed', { S: g.S, c: kind, item: T('kelle'), t: 2, consumed: false });
  assert.strictEqual(o.state.ruf, true);
});

test('Aktionen: winken, mitfahren und tschutschu am Bahnhof, hinfahren nur von woanders', () => {
  const g = spiel();
  const A = api(g), acts = g.PS.R.actions;
  const o = zug(g);
  o.state.phase = A.PHASE.EIN;
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => figur(g, id));
  for (const c of [mama, papa, kind]) { hin(g, c); c.needs.fun = 40; }
  const w = acts[T('winken')].plan(g.S, kind, ctx(g));
  assert.ok(w && w.score > 30 && w.target === o.id, 'Kind winkt dem einfahrenden Zug');
  const m = acts[T('mitfahren')].plan(g.S, mama, ctx(g));
  assert.ok(m && m.score > 0 && m.target === o.id, 'Erwachsene steigen ein');
  assert.strictEqual(acts[T('mitfahren')].stages.indexOf('kind'), -1, 'Kinder fahren nie allein');
  const ts = acts[T('tschutschu')].plan(g.S, kind, ctx(g));
  assert.strictEqual(ts, null, 'nur mit einem zweiten Kind');
  const k2 = { id: 'k2', stage: 'kind', mode: 'idle', level: 0, loc: ID, x: 300, cmdT: 99, needs: { fun: 50 } };
  g.S.chars.push(k2);
  const ts2 = acts[T('tschutschu')].plan(g.S, kind, ctx(g));
  assert.ok(ts2 && ts2.target === 'k2' && ts2.score > 22, 'Eisenbahn spielen am Bahnhof');
  // Rad: nur zwei Kinder am selben Ort
  const rad = acts[T('tschutschu')].ring.when;
  assert.ok(rad(g.S, kind, k2));
  assert.ok(!rad(g.S, mama, k2) && !rad(g.S, kind, mama) && !rad(g.S, kind, kind), 'nur Kinder');
  k2.loc = 'zuhause';
  assert.ok(!rad(g.S, kind, k2), 'nur am selben Ort');
  g.S.chars.pop();
  assert.strictEqual(acts[T('hinfahren')].plan(g.S, mama, ctx(g)), null, 'schon am Bahnhof');
  // done: Spaß steigt, Herz
  acts[T('winken')].done(g.S, kind, { zug: o.id }, false);
  assert.strictEqual(kind.needs.fun, 46);
  // Kern-Schalter „allein Ausflüge“ (kein eigener Schalter): die Pläne folgen der Regel des Kerns, heim geht immer
  assert.ok(!('ausfluege' in def(g).ui.settings), 'kein eigener Ausflugsschalter');
  g.PS.Settings.set('kern', 'ausfluege', false);
  assert.strictEqual(A.ziel(g.S), 'zuhause');
  assert.ok(acts[T('mitfahren')].plan(g.S, mama, ctx(g)), 'mit dem Zug nach Hause geht auch ohne Ausflüge');
});

test('Ausflüge: hinfahren und mitfahren fragen die Regel des Kerns ab (Schalter, Takt), nicht selbst', () => {
  const g = H.game({ packs: [ID, 'strand'], seed: 1 });
  const A = api(g), acts = g.PS.R.actions;
  const c = ctx(g);
  c.phase = 'tag';
  const mama = figur(g, 'mama');
  for (const x of g.S.chars) { x.loc = 'zuhause'; x.mode = 'idle'; x.cmdT = 99; Object.assign(x.needs, { fun: 40, hunger: 80, energy: 80 }); }
  g.PS.Env.weather = () => 'sonne';
  assert.ok(acts[T('hinfahren')].plan(g.S, mama, c), 'mit Ausflügen fährt die Familie zum Bahnhof');
  g.PS.Settings.set('kern', 'ausfluege', false);
  assert.strictEqual(acts[T('hinfahren')].plan(g.S, mama, c), null, 'ohne Ausflüge nicht von selbst');
  // am Bahnhof: zum Strand nur mit Ausflügen und nach dem Takt des Kerns
  for (const x of g.S.chars) hin(g, x);
  assert.ok(A.zielSetzen(g.S, 'strand', false));
  assert.strictEqual(acts[T('mitfahren')].plan(g.S, mama, c), null, 'ohne Ausflüge nicht zum Strand');
  g.PS.Settings.set('kern', 'ausfluege', true);
  assert.ok(acts[T('mitfahren')].plan(g.S, mama, c), 'mit Ausflügen zum Strand');
  g.S._kernAusflugT = g.S.gameTime != null ? g.S.gameTime : g.S.time;
  assert.strictEqual(acts[T('mitfahren')].plan(g.S, mama, c), null, 'gerade erst ein Ausflug: der Kern-Takt gilt');
});

test('Mitfahren: kein Kind bleibt ohne Erwachsenen am Bahnhof zurück', () => {
  const g = spiel();
  const acts = g.PS.R.actions;
  const o = zug(g);
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => figur(g, id));
  hin(g, mama); hin(g, kind);
  papa.loc = 'zuhause';
  kind.mode = 'busy';
  assert.strictEqual(acts[T('mitfahren')].plan(g.S, mama, ctx(g)), null, 'Kind ist beschäftigt: Mama wartet');
  kind.mode = 'idle';
  const p = acts[T('mitfahren')].plan(g.S, mama, ctx(g));
  assert.ok(p && p.target === o.id);
  assert.ok(acts[T('mitfahren')].run(g.S, mama, p));
  assert.ok(o.state._mit.indexOf('kind') >= 0, 'das Kind fährt mit');
});

test('Ziel-Pack aus: Tafel und Zug zeigen das Ersatzziel, das gespeicherte Ziel bleibt und kommt zurück', () => {
  const g = H.game({ packs: [ID, 'strand'], seed: 1 });
  assert.ok(api(g).zielSetzen(g.S, 'strand', true));
  const ohne = g.reload({ exclude: ['strand'] });
  const B = api(ohne);
  assert.strictEqual(B.zielJetzt(ohne.S), 'zuhause', 'Anzeige: Ersatzziel');
  assert.strictEqual(B.ziel(ohne.S), 'zuhause', 'der Zug fährt nur zu vorhandenen Orten');
  assert.strictEqual(ohne.S.ext[ID].ziel, 'strand', 'gespeichert bleibt die Wahl des Kindes');
  const wieder = ohne.reload();
  assert.strictEqual(api(wieder).zielJetzt(wieder.S), 'strand');
  // Unsinnsziele aus alten Spielständen: nie der Bahnhof selbst
  wieder.S.ext[ID].ziel = ID;
  assert.strictEqual(api(wieder).zielJetzt(wieder.S), 'zuhause');
});

test('Autonomie über rank: am Bahnhof winken Kinder dem Zug zu', () => {
  const g = spiel();
  const kind = figur(g, 'kind');
  hin(g, kind);
  for (const n in kind.needs) kind.needs[n] = 80;
  kind.needs.fun = 40;
  zug(g).state.phase = 1;
  assert.ok(g.rank(kind).some((p) => p.id === T('winken')));
});

test('Spielstand: Unsinnsdaten werden gesäubert, der Zug steht nach dem Laden', () => {
  const g = spiel();
  const san = def(g).save.sanitize;
  assert.deepStrictEqual(plain(san({ ziel: 'Zuhause!!', wahl: 'ja', fahrten: -3, karten: 'viele', ankuenfte: 1e12 })),
    { ziel: '', wahl: false, fahrten: 0, karten: 0, ankuenfte: 1e6 });
  assert.deepStrictEqual(plain(san(null)), { ziel: '', wahl: false, fahrten: 0, karten: 0, ankuenfte: 0 });
  assert.deepStrictEqual(plain(san([1, 2])), plain(san(undefined)));
  assert.deepStrictEqual(plain(san({ ziel: 'strand', wahl: true, fahrten: 4.7 })), { ziel: 'strand', wahl: true, fahrten: 4, karten: 0, ankuenfte: 0 });
  const zug = typ(g, T('zug'));
  assert.strictEqual(zug.resetOnLoad.phase, api(g).PHASE.HALT);
  assert.deepStrictEqual(plain(zug.persist), ['nr']);
});

test('Spielstand v2: hin und zurück, ohne Pack, wieder mit Pack', () => {
  const g = spiel();
  const o = zug(g);
  o.state.nr = 7;
  api(g).daten(g.S).fahrten = 3;
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext[ID].fahrten, 3);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, o.id).state.nr, 7);
});

test('Geld aus und ohne optionale Packs: Fahrkarte gratis, nur vorhandene Ziele, nie der Bahnhof selbst', () => {
  const g = spiel();
  const A = api(g);
  assert.strictEqual(g.PS.Wallet.enabled(g.S), false);
  assert.strictEqual(A.fahrkartePreis(g.S), 0);
  const ziele = A.ziele(g.S);
  assert.strictEqual(ziele[0], 'zuhause');
  assert.strictEqual(ziele.indexOf(ID), -1);
  for (const z of ziele) assert.ok(g.PS.Loc.get(z), z);
  assert.strictEqual(A.zielSetzen(g.S, 'gibtsnicht', true), false);
  assert.strictEqual(A.ziel(g.S), 'zuhause');
  const kind = figur(g, 'kind');
  const r = A.karteGeben(g.S, kind, null);
  assert.strictEqual(r.bezahlt, false);
  assert.strictEqual(r.geschenkt, false);
});

test('Zeichnen: Zug in jeder Phase, Zugfahrt in jedem Abschnitt, Kulisse und Nachtlicht ohne Zufall und NaN', () => {
  const g = spiel();
  const PS = g.PS, A = api(g), K = A._;
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, H.VIEW);
  for (const phase of [1, 2, 3]) {
    for (const pt of [0.5, 2.5, 4.5]) {
      cc.reset();
      const r0 = PS.U.rngCalls();
      const r = g.draw(T('zug'), { state: { phase, pt, tuer: 1, nr: 3 } });
      assert.strictEqual(r.rngCalls, 0);
      assert.strictEqual(r.nan, 0);
      // HD: Bild + Köpfe + Zielschild (Vertrag: ≤ 12 Zeichenaufrufe je Objekt mit sprite)
      assert.ok(r.drawImage >= 1 && r.fillRect + r.drawImage <= 12, 'Zug ' + r.fillRect + ' + ' + r.drawImage);
      assert.deepStrictEqual(r.missing, []);
      assert.strictEqual(PS.U.rngCalls(), r0);
    }
  }
  PS.Art.begin(cc, H.VIEW);   // g.draw hat einen eigenen Zähl-Kontext gesetzt
  const koepfe = [{ an: true, skin: '#f6d0b1', hair: '#3b2a2a' }, { an: false }, { an: true, skin: '#c68a5e', hair: '#f2c14e' }, { an: false }];
  for (let t = 0; t <= K.dauer(); t += 0.7) {
    cc.reset();
    const r0 = PS.U.rngCalls();
    K.zeichneSzene(PS.Art, g.S, { viewW: 288 + Math.round(t * 9), H: 216 + (t > 6 ? 48 : 0) }, { t, ziel: 'zuhause', koepfe, gruss: -9 });
    assert.strictEqual(PS.U.rngCalls(), r0, 'Zugfahrt ruft den Zufall auf');
    assert.strictEqual(cc.counts.nan, 0);
    // HD: Zug, Köpfe, Kühe, Hof, Schild und die ganze Landschaft (Kacheln) als Bilder; Rechtecke nur noch für
    // Himmelsverlauf, Fahrdraht, Tunnelschatten und den Ziel-Bahnsteig
    const n = cc.counts.fillRect + cc.counts.drawImage;
    assert.ok(cc.counts.drawImage >= 20 && cc.counts.fillRect <= 40 && n <= 260, 'Zugfahrt t=' + t.toFixed(1) + ': ' + cc.counts.fillRect + ' + ' + cc.counts.drawImage);
  }
  const D = K.dauer();
  assert.ok(K.weg(D) > K.weg(D - 3) && K.weg(D) === K.weg(D + 5), 'bremst und steht');
  const L = PS.R.locations[ID];
  cc.reset();
  L.backdrop(PS.Art, g.S, { camX: 0, viewW: 352, H: 216, loc: ID });
  L.backdropDyn(PS.Art, g.S, { loc: ID });
  assert.strictEqual(cc.counts.nan, 0);
  g.S.clock = 0.85;
  for (const o of g.S.objects) if (o.type === T('laterne')) o.state.on = true;
  cc.reset();
  const hook = PS.R.render.find((h) => h.id === T('licht'));
  assert.strictEqual(hook.loc, ID, 'Nachtlicht-Hook nur am Bahnhof');
  hook.draw(PS.Art, g.S, { loc: ID });
  assert.ok(cc.counts.fillRect > 0 && cc.counts.fillRect <= 300 && cc.counts.nan === 0);
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, H2 Teil 2): Bilder aus art/bahnhof.* und art/ort-bahnhof.* (Schein-Bilder im Harness)

// Zustände je Typ: was die alte draw unterscheidet (Tür, Phase, Schalter, Hautton, Drücken, Hüpfen, Wackeln)
const HD_ZUSTAENDE = {
  zug: [{ phase: 2, tuer: 0 }, { phase: 2, tuer: 0.5 }, { phase: 2, tuer: 1, pt: 1 }, { phase: 1, pt: 2 }, { phase: 3, pt: 3 }],
  automat: [{}, { open: 1.6 }, { open: 1.2 }, { open: 0.3 }],
  schaffner: [0, 1, 2, 3, 4].map((variant) => ({ variant })).concat([{ variant: 2, open: 1 }]),
  bank: [{}], uhr: [{}], anzeiger: [{}],
  signal: [{ on: false }, { on: true }],
  laterne: [{ on: false }, { on: true }],
  gepaeckwagen: [{}, { open: 0.1 }, { open: 0.5 }, { open: 1.1 }],
  ausgang: [{}, { wiggle: 0.5 }],
};

test('HD: jeder Typ zeichnet über sein Bild (sprite), Tag und Nacht, ohne fehlende Frames', () => {
  const g = spiel();
  const PS = g.PS;
  const eigene = Object.keys(PS.R.types).filter((n) => n.indexOf(ID + ':') === 0).sort();
  assert.deepStrictEqual(eigene.map((n) => n.slice(ID.length + 1)).sort(), Object.keys(HD_ZUSTAENDE).sort());
  for (const n of eigene) {
    const tp = typ(g, n);
    assert.ok(tp.sprite != null, n + ': sprite');
    assert.ok(typeof tp.draw === 'function', n + ': draw bleibt als Rückfall bis H3');
    for (const st of HD_ZUSTAENDE[n.slice(ID.length + 1)]) {
      for (const night of [false, true]) {
        g.S.time = 1.3;
        const r = g.draw(n, { state: st, night });
        const wo = n + ' ' + JSON.stringify(st) + (night ? ' nachts' : '');
        assert.deepStrictEqual(r.missing, [], wo + ': fehlende Frames');
        assert.ok(r.drawImage >= 1, wo + ': kein Bild');
        assert.ok(r.fillRect + r.drawImage <= 12, wo + ': ' + r.fillRect + ' + ' + r.drawImage);
        assert.ok(r.sprites.some((s) => s.indexOf(n + '.') === 0 || s === n), wo + ': ' + r.sprites.join(', '));
        assert.strictEqual(r.rngCalls, 0);
        assert.strictEqual(r.nan, 0);
      }
    }
  }
  // Zustand → Frame
  const frame = (n, st, night) => g.draw(T(n), { state: st, night }).sprites[0];
  assert.strictEqual(frame('zug', { phase: 2, tuer: 0 }), T('zug.zu'));
  assert.strictEqual(frame('zug', { phase: 2, tuer: 0.5 }, true), T('zug.halb.nacht'));
  assert.ok(/^bahnhof:zug\.fahrt\.[0-3]$/.test(frame('zug', { phase: 1, pt: 1 })), 'Zug in Fahrt: Räder drehen');
  assert.strictEqual(frame('automat', {}, true), T('automat.nacht'));
  assert.strictEqual(frame('automat', { open: 0.3 }), T('automat.druck.3'));
  assert.strictEqual(frame('schaffner', { variant: 3, open: 1 }), T('schaffner.v3.pfeifen'));
  assert.strictEqual(frame('signal', { on: true }), T('signal.an'));
  assert.strictEqual(frame('laterne', { on: false }), T('laterne.aus'));
  assert.strictEqual(frame('ausgang', { wiggle: 0.5 }), T('ausgang.wackeln'));
  // Uhr: Zifferblatt + Stunden- und Minutenzeiger; Anzeigetafel: Tafel + Ziel-Symbol
  const uhr = g.draw(T('uhr'));
  assert.deepStrictEqual(uhr.sprites.map((s) => s.replace(/\.\d+$/, '')), [T('uhr'), T('uhr.zeiger.h'), T('uhr.zeiger.m')]);
  assert.strictEqual(g.draw(T('anzeiger')).sprites[1], 'ui.ort.haus', 'Ziel zuhause: Haus der Ortsleiste');
});

test('HD: Zug fährt mit Versatz als Bild, ist weg ohne Bild; Köpfe in den Fenstern je Figur umgefärbt', () => {
  const g = spiel();
  const PS = g.PS, A = api(g);
  const tp = typ(g, T('zug'));
  const o = { state: { phase: A.PHASE.HALT, tuer: 1 } };
  assert.strictEqual(tp.sprite(o, g.S, false), T('zug.offen'));
  o.state.phase = A.PHASE.EIN;
  o.state.pt = 0.5;
  assert.ok(String(tp.sprite(o, g.S, false)).indexOf(T('zug.fahrt.')) === 0, 'in Fahrt: Fahrbild');
  assert.ok(tp.spriteOpts(o, g.S, false).dx > 0, 'Einfahrt: Versatz nach rechts über spriteOpts');
  o.state.phase = A.PHASE.WEG;
  assert.strictEqual(tp.sprite(o, g.S, false), false, 'weg: bewusst kein Bild');
  const weg = g.draw(T('zug'), { state: { phase: A.PHASE.WEG } });
  assert.strictEqual(weg.drawImage + weg.fillRect, 0, 'weg: nichts');
  // Protokoll: Zug fährt ein, steht weiter rechts als in Ruhe
  const cc = PS.Debug.countingContext({ log: true });
  PS.Art.begin(cc, H.VIEW);
  const zo = { id: 'z', type: T('zug'), loc: 'zuhause', level: 0, x: 100, ext: {}, state: Object.assign({}, tp.state, { phase: A.PHASE.EIN, pt: 2 }) };
  PS.Art.drawObject(g.S, zo, false);
  const bild = cc.log.find((l) => l.indexOf('I ' + T('zug.fahrt')) === 0);
  assert.ok(bild && +bild.split(' ')[2] > 100, 'eingefahren von rechts: ' + bild);
  // Köpfe: Fahrgäste mit eigener Haut- und Haarfarbe → Umfärbe-Schlüssel der Gruppe bahnhof:zug.kopf
  cc.reset();
  zo.state.phase = A.PHASE.HALT;
  zo.state.nr = 1;
  PS.Art.drawObject(g.S, zo, false);
  // Protokoll: I <Frame> <dx> <dy> <dw> <dh> <alpha> <Umfärbe-Schlüssel 'bahnhof:zug.kopf|…'>
  const pals = Array.from(cc.log).filter((l) => l[0] === 'I' && (l.split(' ')[7] || '').indexOf(T('zug.kopf') + '|') === 0);
  assert.ok(pals.length >= 1, 'Köpfe umgefärbt: ' + cc.log.join(' / '));
  assert.strictEqual(cc.counts.fillRect, 1, 'nur die Farbe des Zielschilds');
});

test('HD: Ort mit Ortsbild, Fahne und Taube als Bilder, Nachtlicht mit Fensterbild und glowSprite der Lampen', () => {
  const g = spiel();
  const PS = g.PS;
  const L = PS.R.locations[ID];
  assert.strictEqual(L.backdropSprite, 'ort.' + ID);
  assert.deepStrictEqual(plain(PS.Sprites.size(L.backdropSprite)), { w: 2 * L.width, h: 2 * PS.MAX_H });
  assert.strictEqual(typeof L.backdrop, 'function', 'backdrop bleibt als Rückfall bis H3');
  const cc = PS.Debug.countingContext({ log: true });
  PS.Art.begin(cc, H.VIEW);
  const tag = Object.assign({}, g.S, { clock: 0.45, time: 4 });
  const m0 = H.missingNow(PS);
  L.backdropDyn(PS.Art, tag, { loc: ID });
  assert.strictEqual(cc.counts.drawImage, 2, 'Fahne und Taube: ' + cc.log.join(' / '));
  assert.ok(/^I ort\.bahnhof\.fahne\.[01] /.test(cc.log[0]), cc.log[0]);
  assert.strictEqual(cc.counts.fillRect, 0);
  // Nacht: Fenster des Gebäudes als ein Bild (alpha 0,85), Lampen über glowSprite im Glanz-Durchgang
  g.S.clock = 0.95;
  for (const o of g.S.objects) if (o.type === T('laterne')) o.state.on = true;
  cc.reset();
  PS.R.render.find((h) => h.id === T('licht')).draw(PS.Art, g.S, { loc: ID });
  assert.ok(cc.log.includes('I ort.bahnhof.licht 16 91 114 78 0.85 '), cc.log.join(' / '));
  cc.reset();
  const n = PS.Render.glow(g.S, { loc: ID, camX: 0, viewW: L.width, night: true });
  const glanz = cc.log.filter((l) => l[0] === 'I').map((l) => l.split(' ')[1]);
  assert.ok(n >= 4, 'Uhr, 2 Laternen, Signal: ' + n);
  for (const f of [T('uhr.licht'), T('laterne.licht'), T('signal.aus.licht')]) assert.ok(glanz.includes(f), f + ': ' + glanz.join(', '));
  assert.ok(glanz.some((f) => f.indexOf(T('uhr.zeiger.m.')) === 0), 'Zeiger bleiben über dem leuchtenden Zifferblatt');
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
});

test('HD: Zugfahrt, Partikel, Hand-Dinge und Schaffnermütze nehmen die Bilder', () => {
  const g = spiel();
  const PS = g.PS, K = api(g)._;
  const cc = PS.Debug.countingContext({ log: true });
  PS.Art.begin(cc, H.VIEW);
  const m0 = H.missingNow(PS);
  const koepfe = [{ an: true, skin: '#8d5a3b', hair: '#f2c14e' }, { an: false }, { an: false }, { an: false }];
  const namen = new Set();
  for (const uhr of [0.5, 0.95]) {
    g.S.clock = uhr;
    for (let t = 0; t <= K.dauer(); t += 0.5) {
      cc.reset();
      K.zeichneSzene(PS.Art, g.S, { viewW: 352, H: 216 }, { t, ziel: 'zuhause', koepfe, gruss: -9 });
      for (const l of cc.log) if (l[0] === 'I') { const z = l.split(' '); namen.add(z[1]); if (z[7]) namen.add('@' + z[7]); }
    }
  }
  const alle = [...namen].join(' ');
  for (const f of [T('zug.fahrt.'), T('zug.fahrt.nacht.'), T('zug.offen'), T('reise.schild'), 'ui.ort.haus']) assert.ok(alle.indexOf(f) >= 0, f + ' fehlt: ' + alle);
  for (const f of [T('reise.kuh'), T('reise.hof')]) assert.ok(alle.indexOf('@' + f + '|') >= 0, f + ' nachts umgefärbt: ' + alle);
  assert.ok(namen.has(T('reise.kuh.v0')) && namen.has(T('reise.hof')), 'Kühe und Hof tags: ' + alle);
  // Landschaft: alle Kacheln und Teile kommen vor (Brücke, Tunnel, Berg je nach Abschnitt), nachts umgefärbt
  for (const teil of ['huegel', 'feld', 'zaun', 'boden', 'fluss', 'bruecke', 'widerlager', 'gleis', 'mast', 'tunnel',
    'berg.l', 'berg.r', 'berg.mitte', 'gipfel.0', 'portal']) assert.ok(namen.has(T('reise.land.' + teil)), 'Landschaft ' + teil + ': ' + alle);
  assert.ok(alle.indexOf('@' + T('reise.land') + '|') >= 0, 'Landschaft nachts umgefärbt: ' + alle);
  for (const f of ['sky.wolke.0', 'sky.mond']) assert.ok(alle.indexOf(f) >= 0, f + ' fehlt: ' + alle);
  // Partikel: Bild am heutigen Punkt (Halbpixel); Hand-Dinge am Handpunkt, gespiegelt bei dir < 0
  cc.reset();
  PS.R.particles[T('karte')](PS.Art, { x: 10, y: 20, t: 0 }, 10, 20);
  PS.R.particles[T('pfiff')](PS.Art, { x: 10, y: 20, t: 0 }, 10, 20);
  PS.R.items[T('fahrkarte')].draw(30, 40, 1);
  assert.deepStrictEqual(Array.from(cc.log), ['I p.bahnhof:karte 9.5 19.5 4 3 1 ', 'I p.bahnhof:pfiff 9.5 18.5 4 3 1 ', 'I item.bahnhof:fahrkarte 27.5 36.5 6 4 1 ']);
  assert.strictEqual(PS.R.items[T('kelle')].sprite, 'item.' + T('kelle'));
  cc.reset();
  PS.R.items[T('kelle')].draw(30, 40, -1);
  assert.strictEqual(cc.counts.drawImage, 1);
  assert.strictEqual(cc.counts.fillRect, 0);
  // Mütze je Kopfklasse; Schirm in Blickrichtung (gespiegelt um die Kopfmitte)
  const lay = PS.R.charLayers.find((l) => l.id === T('muetze'));
  cc.reset();
  for (const hw of [8, 9, 10]) lay.draw(g.S, { dir: 1 }, { hw, x: 100, headTop: 50 });
  assert.deepStrictEqual(Array.from(cc.log, (l) => l.split(' ').slice(1, 3).join(' ')),
    ['fig.kopf.k8.bahnhof:muetze 95.5', 'fig.kopf.k9.bahnhof:muetze 95.5', 'fig.kopf.k10.bahnhof:muetze 94.5']);
  cc.reset();
  lay.draw(g.S, { dir: -1 }, { hw: 10, x: 100, headTop: 50 });
  assert.deepStrictEqual(cc.log[0].split(' ').slice(2, 6), ['92.5', '47.5', '13', '5']);
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
});

test('HD Mischbetrieb: ohne Bilddaten zeichnen alle Dinge, der Ort und die Zugfahrt wie bisher', () => {
  const g = H.game({ packs: [ID], seed: 1, art: false });
  const PS = g.PS;
  for (const n of Object.keys(PS.R.types).filter((k) => k.indexOf(ID + ':') === 0)) {
    const r = g.draw(n);
    assert.strictEqual(r.drawImage, 0, n);
    assert.ok(r.fillRect > 0 && r.fillRect <= 120, n + ': ' + r.fillRect);
  }
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, H.VIEW);
  PS.Packs.api(ID)._.zeichneSzene(PS.Art, g.S, { viewW: 352, H: 216 }, { t: 2, ziel: 'zuhause', koepfe: null, gruss: -9 });
  assert.ok(cc.counts.fillRect > 100 && cc.counts.drawImage === 0, 'Zugfahrt aus Rechtecken: ' + cc.counts.fillRect);
  cc.reset();
  PS.R.locations[ID].backdropDyn(PS.Art, Object.assign({}, g.S, { clock: 0.45 }), { loc: ID });
  PS.R.particles[T('karte')](PS.Art, { x: 10, y: 20, t: 0 }, 10, 20);
  PS.R.items[T('kelle')].draw(30, 40, 1);
  assert.ok(cc.counts.fillRect >= 8 && cc.counts.drawImage === 0, cc.counts.fillRect + ' + ' + cc.counts.drawImage);
});
