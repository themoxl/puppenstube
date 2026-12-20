// Pack einrichten: Möbelkiste, Kaufen/Wunschzettel, Wegräumen, Malerrolle, Deko, Bestaunen, Spielstand,
// Reiter Neu (Paketdienst von besuch) und Stile, Dubletten. Geld und besuch ersetzen hier kleine Testdoubles.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'einrichten';

const spiel = (seed) => H.game({ packs: [ID], seed: seed || 1 });
const api = (g) => g.PS.Packs.api(ID);
const plain = (x) => JSON.parse(JSON.stringify(x));   // Werte aus dem vm-Kontext vergleichbar machen

// Testdouble Geld „sanft“ mit Kontostand
function geld(g, stand) {
  const W = g.PS.Wallet, log = { pay: [], wish: [] };
  W.enabled = () => true;
  W.balance = () => stand.n;
  W.canPay = (S, n) => stand.n >= n;
  W.pay = (S, n) => { if (stand.n < n) return false; stand.n -= n; log.pay.push(n); return true; };
  W.wish = (S, w) => { log.wish.push(w.type); };
  return log;
}

// Kachel in einen Zähl-Kontext zeichnen: keine Ausnahme, kein NaN, kein Zufall
function zeichneKachel(g, it) {
  const cc = g.PS.Debug.countingContext({ sprites: true });
  const r0 = g.PS.U.rngCalls();
  g.PS.Art.begin(cc, H.VIEW);
  it.draw(g.PS.Art, 10, 10, 48, 44);
  if (it.badge) it.badge(g.PS.Art, 10, 10, 48, 44);
  return { nan: cc.counts.nan, rng: g.PS.U.rngCalls() - r0, rects: cc.counts.fillRect, bilder: cc.counts.drawImage || 0, namen: cc.sprites || [] };
}

const meineTypen = (g) => Object.keys(g.PS.R.types).filter((n) => g.PS.Packs.owner('types', n) === ID);
const AT = { loc: 'zuhause', level: 0, x: 250 };
const WECHSEL = ['teppich', 'wandbild', 'vase'];   // Durchwechseln beim Antippen

test('registriert: Kiste-Knopf unten links, Symbole, Klänge; Deko zeichnet sparsam ohne Zufall', () => {
  const g = spiel();
  const P = g.PS.Packs;
  assert.ok(P.has(ID));
  assert.strictEqual(P.errors().length, 0);
  const b = g.PS.R.ui.buttons.find((x) => x.id === ID + ':kiste');
  assert.strictEqual(b.slot, 'unten-links');
  assert.ok(g.PS.R.icons[b.icon]);
  for (const s of ['deco_woosh', 'deco_roll', 'deco_wish', 'deco_squish', 'deco_chime']) assert.ok(g.PS.audio.has(ID + ':' + s), s);
  const typen = meineTypen(g);
  assert.ok(typen.length >= 12);
  for (const n of typen) {
    assert.ok(g.PS.R.types[n].catalog && g.PS.R.types[n].catalog.price > 0, n + ': Preis');
    for (const night of [false, true]) {
      const r = g.draw(n, { night });
      assert.strictEqual(r.nan + r.rngCalls, 0, n);
      assert.ok(r.fillRect <= 60, n + ': ' + r.fillRect + ' Rechtecke');
    }
  }
});

test('Bildtafel: Reiter nach Gruppen und Malerrolle, Kacheln 1:1; Geld aus = gratis, ohne Preis', () => {
  const g = spiel();
  const sp = api(g).tafel(g.S);
  assert.strictEqual(sp.id, ID + ':tafel');
  assert.ok(sp.ids.includes('deko') && sp.ids.includes('draussen') && sp.ids.includes('malerrolle'));
  const deko = sp.tabs[sp.ids.indexOf('deko')];
  assert.ok(deko.items.some((it) => it.id === ID + ':teppich'));
  for (const t of sp.tabs) {
    assert.ok(g.PS.R.icons[t.icon], t.icon);
    for (const it of t.items) {
      const r = zeichneKachel(g, it);
      assert.strictEqual(r.nan + r.rng, 0, it.id);
      assert.ok(!it.dim && !it.badge, it.id + ': ohne Geld kein Preis');
    }
  }
  // Ohne Geld-Pack: Antippen stellt gratis auf
  assert.ok(deko.items.find((it) => it.id === ID + ':vase').tap(g.S, AT));
  assert.ok(g.S.objects.some((o) => o.type === ID + ':vase'));
});

test('Kaufen mit Geld: reicht → bezahlt und gehört der Familie (danach gratis); reicht nicht → Wunschzettel', () => {
  const g = spiel();
  const stand = { n: 7 }, log = geld(g, stand);
  const a = api(g);
  assert.strictEqual(a.kaufen(g.S, ID + ':sessel', AT), 'ok');          // 6 Münzen
  assert.deepStrictEqual(log.pay, [6]);
  assert.ok(a.besitzt(g.S, ID + ':sessel'));
  assert.strictEqual(a.kaufen(g.S, ID + ':sessel', AT), 'ok');          // schon gekauft: gratis
  assert.deepStrictEqual(log.pay, [6]);
  const vorher = g.S.objects.length;
  assert.strictEqual(a.kaufen(g.S, ID + ':lichterkette', AT), 'wunsch'); // 5 > 1
  assert.strictEqual(g.S.objects.length, vorher);
  assert.deepStrictEqual(log.wish, [ID + ':lichterkette']);
  assert.ok(stand.n >= 0);
  // Kachel: blass, Münzstapel, Zettelchen
  const sp = a.tafel(g.S, 'deko');
  const it = sp.tabs[sp.tab].items.find((x) => x.id === ID + ':lichterkette');
  assert.ok(it.dim && it.badge);
  assert.strictEqual(zeichneKachel(g, it).nan, 0);
  assert.ok(a.daten(g.S).wunsch.includes(ID + ':lichterkette'));
});

test('Wegräumen: Ding auf den Kiste-Knopf ziehen, Reiter Kiste, wieder auspacken mit id und Variante', () => {
  const g = spiel();
  const a = api(g);
  const o = a.aufstellen(g.S, ID + ':wandbild', AT);
  o.state.variant = 3;
  const knopf = g.PS.R.ui.buttons.find((x) => x.id === ID + ':kiste');
  assert.strictEqual(knopf.drop(g.S, {}, { kind: 'char', e: g.S.chars[0] }), false);   // Figuren nicht
  assert.strictEqual(knopf.drop(g.S, {}, { kind: 'obj', e: o }), true);
  assert.ok(!g.S.objects.includes(o));
  assert.strictEqual(a.kiste(g.S).length, 1);
  const sp = a.tafel(g.S);
  assert.strictEqual(sp.ids[0], 'kiste');
  assert.ok(sp.tabs[0].items[0].tap(g.S, AT));
  const back = g.S.objects.find((x) => x.type === ID + ':wandbild');
  assert.strictEqual(back.id, o.id);
  assert.strictEqual(back.state.variant, 3);
  assert.strictEqual(a.kiste(g.S).length, 0);
});

test('Malerrolle: Zimmer antippen tapeziert, noch einmal → nächste Farbe, Haus → erste Tapete; Treppe bleibt', () => {
  const g = spiel();
  const a = api(g), m = g.PS.R.ui.modes[ID + ':malen'];
  const L = g.PS.Loc.get('zuhause');
  const wohnen = L.rooms.find((r) => r.id === 'wohnen'), treppe = L.rooms.find((r) => r.id === 'treppe0');
  const tipp = (r) => {
    const p = { x: (r.x0 + r.x1) / 2, y: r.y0 + 20, sx: 100, sy: 100 };
    const ok = m.down(p);
    m.up(p);
    return ok;
  };
  assert.deepStrictEqual(Array.from(a.muster().slice(0, 6)), ['herzen', 'wolken', 'wellen', 'karo', 'blaetter', 'regenbogen']);
  a.malmodus('herzen');
  assert.ok(tipp(wohnen));
  const t1 = a.tapete(g.S, 'zuhause', 'wohnen');
  assert.strictEqual(t1.muster, 'herzen');
  tipp(wohnen);
  assert.strictEqual(a.tapete(g.S, 'zuhause', 'wohnen').farbe, (t1.farbe + 1) % 8);
  assert.strictEqual(tipp(treppe), false);
  assert.strictEqual(a.tapete(g.S, 'zuhause', 'treppe0'), null);
  // Rolle zeichnen: im Zähl-Kontext ohne NaN und Zufall, dann fertig
  const hook = g.PS.R.render.find((h) => h.id === ID + ':tapeten');
  for (const dt of [0.3, 1]) {
    g.S.time += dt;
    const cc = g.PS.Debug.countingContext({ sprites: true }), r0 = g.PS.U.rngCalls();
    g.PS.Art.begin(cc, H.VIEW);
    hook.draw(g.PS.Art, g.S, Object.assign({ loc: 'zuhause', L, night: false }, H.VIEW));
    assert.strictEqual(cc.counts.nan + g.PS.U.rngCalls() - r0, 0);
    assert.strictEqual(cc.counts.fillRect, 0, 'HD: Tapete und Rolle aus Bildern');
    assert.ok(cc.counts.drawImage > 0);
    if (dt < 1) assert.ok(cc.sprites.some((n) => /^tapete\.einrichten:rolle\.\d$/.test(n)), 'Rolle als Bild');
  }
  // Muster-Kacheln und die Anzeige des Modus zeichnen
  for (const it of a.malKacheln(g.S)) {
    const k = zeichneKachel(g, it);
    assert.strictEqual(k.nan, 0);
    assert.ok(k.namen.includes('ui.einrichten:kachelrahmen') && k.namen.includes('icon.einrichten:malerrolle'), it.id);
  }
  const cm = g.PS.Debug.countingContext({ sprites: true });
  g.PS.Art.begin(cm, H.VIEW);
  m.draw(null, g.S, { camX: 0, extra: 0, H: 216 });
  assert.ok(cm.sprites.includes('ui.einrichten:ecke') && cm.sprites.includes('ui.einrichten:rahmen'));
  assert.strictEqual(cm.counts.fillRect, 0);
  a.malmodus('original');
  tipp(wohnen);
  assert.strictEqual(a.tapete(g.S, 'zuhause', 'wohnen'), null);
});

test('Deko antippen: Varianten wechseln (Durchwechseln), Lichter gehen an, Licht leuchtet nachts', () => {
  const g = spiel();
  const a = api(g), T = g.PS.R.types;
  for (const n of meineTypen(g)) {
    const o = a.aufstellen(g.S, n, AT);
    const r = g.PS.Loc.of(o).objRect(o);
    r.cx = r.x + r.w / 2;
    const v0 = o.state.variant, on0 = o.state.on;
    if (typeof T[n].tap === 'function') T[n].tap(g.S, o, r);
    else g.PS.Sim.Cmd.tapObj(g.S, o);
    if (WECHSEL.includes(n.slice(ID.length + 1))) assert.notStrictEqual(o.state.variant, v0, n);
    if (n === ID + ':lichterkette' || n === ID + ':laterne') assert.strictEqual(o.state.on, !on0, n);
  }
  // HD: Das Leuchten zeichnet der Kern-Glanz-Durchgang über glowSprite; der Render-Hook bleibt dann leer
  const view = Object.assign({ loc: 'zuhause', night: true }, H.VIEW, { viewW: 2000 });
  const cc = g.PS.Debug.countingContext({ sprites: true });
  g.PS.Art.begin(cc, H.VIEW);
  g.PS.Render.glow(g.S, view);
  assert.ok(cc.sprites.includes(ID + ':laterne.schein'), cc.sprites.join());
  assert.ok(cc.sprites.some((n) => n.startsWith(ID + ':lichterkette.schein.')), cc.sprites.join());
  assert.strictEqual(cc.counts.nan, 0);
  const hook = g.PS.R.render.find((h) => h.id === ID + ':leuchten');
  const ch = g.PS.Debug.countingContext();
  g.PS.Art.begin(ch, H.VIEW);
  hook.draw(g.PS.Art, g.S, view);
  assert.strictEqual(ch.counts.fillRect + ch.counts.drawImage, 0, 'kein doppeltes Leuchten');
  g.run(20).check();
});

test('Bestaunen: Nach dem Aufstellen will eine Figur im Ort das Neue anschauen, jede nur einmal', () => {
  const g = spiel();
  const act = g.PS.R.actions[ID + ':bestaunen'];
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  assert.strictEqual(act.plan(g.S, mama, { phase: 'tag' }), null);
  api(g).aufstellen(g.S, ID + ':sitzsack', AT);
  const plan = act.plan(g.S, mama, { phase: 'tag' });
  assert.ok(plan && plan.score > 0 && plan.target.loc === 'zuhause');
  assert.strictEqual(act.plan(g.S, mama, { phase: 'nacht' }), null);
  act.run(g.S, mama, plan, {});
  assert.strictEqual(act.plan(g.S, mama, { phase: 'tag' }), null);
});

test('Katalog: Paketdienst (Neu vorne und funkelnd, Gesperrtes fehlt), Stile, Aliasse, Dubletten, geld:gekauft', () => {
  const g = spiel();
  const T = g.PS.R.types, P = g.PS.Packs, api0 = P.api;
  const vase = ID + ':vase', laterne = ID + ':laterne';
  P.api = (id) => (id === 'besuch' ? { neu: () => [vase, 'gibts:nicht'], gesperrt: (S, n) => n === laterne } : api0(id));
  T['probe:thron'] = Object.assign({}, T[ID + ':sessel'], { wohnstil: 'schloss' });
  T['probe:dusche'] = Object.assign({}, T[ID + ':kommode'], { catalog: { group: 'haushalt', price: 2 } });
  T['ausbau:sitzsack'] = T[ID + ':sitzsack'];
  const sp = api(g).tafel(g.S);
  const reiter = (id) => plain(sp.tabs[sp.ids.indexOf(id)].items.map((it) => it.id));
  assert.strictEqual(sp.ids[0], 'neu');
  assert.deepStrictEqual(reiter('neu'), [vase]);
  const i0 = sp.tabs[0].icon;
  g.S.time += 0.4;
  assert.notStrictEqual(sp.tabs[0].icon, i0);                       // funkelt: zwei Symbole im Wechsel
  assert.ok(g.PS.R.icons[i0] && g.PS.R.icons[sp.tabs[0].icon] && g.PS.R.icons[ID + ':stile']);
  assert.ok(!reiter('draussen').includes(laterne));                 // wartet noch auf sein Paket
  assert.deepStrictEqual(reiter('stile'), ['probe:thron']);
  assert.ok(reiter('bad').includes('probe:dusche'));
  assert.ok(!reiter('spielen').includes('ausbau:sitzsack') && reiter('spielen').includes(ID + ':sitzsack'));
  g.PS.emit('geld:gekauft', { S: g.S, type: ID + ':sessel' });
  assert.ok(api(g).besitzt(g.S, ID + ':sessel'));
});

test('Neu-Reiter merkt sich neue Packs 3 Spieltage lang', () => {
  const g = spiel();
  g.PS.emit('packAdded', { S: g.S, id: 'wetter' });
  assert.deepStrictEqual(plain(api(g).daten(g.S).neu.map((e) => e.pack)), ['wetter']);
  g.S.day = 10;
  api(g).tafel(g.S);
  assert.deepStrictEqual(plain(api(g).daten(g.S).neu), []);
});

test('sanitize: Unsinn wird gesäubert, Waisen bleiben, höchstens 20 KB', () => {
  const g = spiel();
  const san = g.PS.Packs.def(ID).save.sanitize;
  const leer = san(undefined, 0, g.S);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(leer)), { gekauft: [], kiste: [], tapeten: {}, wunsch: [], neu: [], zuletzt: null, kuerzlich: [], favoriten: [] });
  const big = 'x'.repeat(5000);
  const d = plain(san({
    gekauft: ['fehlt:typ', 5, null, 'fehlt:typ', '../böse'], wunsch: 'viel',
    kiste: [{ type: 'weg:pack', id: 'a1', state: { variant: 2, on: true, f: NaN, big }, ext: { big } }, 7, { id: 'ohne-typ' }]
      .concat(Array.from({ length: 80 }, (x, i) => ({ type: 'einrichten:vase', id: 'v' + i, state: { variant: i } }))),
    tapeten: { 'zuhause/wohnen': { m: 'herzen', f: 99 }, 'zuhause/bad': { m: 'gibtsnicht' }, kaputt: { m: 'herzen' } },
    neu: [{ pack: 'Wetter!' }, { pack: 'wetter', bis: 'morgen' }], zuletzt: { loc: 'zuhause', x: 'mitte' },
  }, 1, g.S));
  assert.deepStrictEqual(d.gekauft, ['fehlt:typ']);
  assert.deepStrictEqual(d.wunsch, []);
  assert.strictEqual(d.kiste[0].type, 'weg:pack');                    // Waise bleibt
  assert.deepStrictEqual(d.kiste[0].state, { variant: 2 });
  assert.ok(!d.kiste[0].ext && d.kiste.length === 30);
  assert.deepStrictEqual(d.tapeten, { 'zuhause/wohnen': { m: 'herzen', f: 7 } });
  assert.deepStrictEqual(d.neu, [{ pack: 'wetter', bis: 0 }]);
  assert.strictEqual(d.zuletzt, null);
  assert.ok(JSON.stringify(d).length <= 20480);
  assert.deepStrictEqual(plain(san(plain(d), 1, g.S)), d);   // stabil
});

test('Zuletzt aufgestellte Möbel sind ohne doppelte Einträge, begrenzt und im Spielstand erhalten', () => {
  const g = spiel(), a = api(g);
  const liste = () => { const t = a.tafel(g.S, 'kuerzlich'); return t.ids.includes('kuerzlich') ? plain(t.tabs[t.tab].items.map((it) => it.id)) : []; };
  assert.deepStrictEqual(liste(), []);
  for (const typ of ['sitzsack', 'gartenbank', 'sitzsack']) assert.strictEqual(a.kaufen(g.S, ID + ':' + typ, AT), 'ok');
  assert.deepStrictEqual(liste(), [ID + ':sitzsack', ID + ':gartenbank']);
  a.daten(g.S).kuerzlich.push('fehlt:typ');
  assert.deepStrictEqual(liste(), [ID + ':sitzsack', ID + ':gartenbank'], 'abgeschaltete Packs nicht anzeigen');
  const g2 = g.reload(), b = api(g2).tafel(g2.S, 'kuerzlich');
  assert.deepStrictEqual(plain(b.tabs[b.tab].items.map((it) => it.id)), [ID + ':sitzsack', ID + ':gartenbank']);
  const san = g.PS.Packs.def(ID).save.sanitize;
  assert.strictEqual(san({ kuerzlich: Array.from({ length: 50 }, (_, i) => 'probe:' + i) }).kuerzlich.length, 16);
});

test('Lieblingsdinge: Herz-Ecke merkt/löst auch ohne Geld, kauft nichts und erhält die Merkliste beim Laden', () => {
  const g = spiel(), a = api(g), stand = { n: 0 }, log = geld(g, stand);
  const typen = () => { const t = a.tafel(g.S, 'favoriten'); return plain(t.tabs[t.tab].items.map((it) => it.id)); };
  assert.deepStrictEqual(typen(), [ID + ':merken-lernen']);
  const t = ID + ':sessel', sp = a.tafel(g.S), it = sp.tabs.flatMap((tab) => tab.items).find((x) => x.id === t);
  const anzahl = g.S.objects.length;
  assert.ok(it.cornerTap(g.S));
  assert.deepStrictEqual(typen(), [t]);
  assert.strictEqual(g.S.objects.length, anzahl);
  assert.deepStrictEqual(log.pay, []);
  assert.deepStrictEqual(log.wish, []);
  assert.strictEqual(a.besitzt(g.S, t), false);
  const g2 = g.reload(), b = api(g2).tafel(g2.S, 'favoriten');
  assert.deepStrictEqual(plain(b.tabs[b.tab].items.map((x) => x.id)), [t]);
  assert.ok(b.tabs[b.tab].items[0].cornerTap(g2.S));
  assert.deepStrictEqual(plain(api(g2).daten(g2.S).favoriten), []);
  const d = a.daten(g.S);
  d.favoriten = Array.from({ length: 36 }, (_, i) => 'aus:' + i);
  assert.strictEqual(a.favorit(g.S, t, true), false, 'volle Merkliste verliert nichts');
  assert.strictEqual(d.favoriten.length, 36);
});

test('Hier passend: Küche und Garten schlagen unterschiedliche, am Ort platzierbare Gegenstände vor', () => {
  const g = H.game({ packs: [ID, 'kochen', 'haushalt', 'spielzeug', 'garten'], seed: 2 });
  const a = api(g), L = g.PS.Loc.get('zuhause'), ku = L.rooms.find((r) => r.id === 'kueche');
  const inKu = a.hierListe(g.S, { loc: 'zuhause', level: ku.level, x: (ku.x0 + ku.x1) / 2 });
  const x = Array.from({ length: L.width }, (_, i) => i).find((x) => L.isOutdoor(x, L.floorY(0) - 4));
  const imGarten = a.hierListe(g.S, { loc: 'zuhause', level: 0, x });
  assert.ok(inKu.length && imGarten.length && inKu.length <= 24 && imGarten.length <= 24);
  assert.ok(inKu.some((n) => n.startsWith('kochen:')));
  assert.ok(imGarten.some((n) => n.startsWith('garten:') || n === ID + ':gartenbank'));
  const T = g.PS.R.types;
  assert.ok(inKu.every((n) => T[n].place !== 'aussen'));
  assert.ok(imGarten.every((n) => T[n].place !== 'innen' && !T[n].wall && !T[n].ceiling));
  assert.notDeepStrictEqual(plain(inKu), plain(imGarten));
});

test('Spielstand und Simulation: hin und zurück, Invarianten, auch ohne Geld- und Gefühle-Pack', () => {
  const g = spiel(3);
  const a = api(g);
  a.malen(g.S, 'zuhause', 'kinder', 'regenbogen');
  g.roundtrip();
  a.aufstellen(g.S, ID + ':gartenbank', { loc: 'zuhause', level: 0, x: 20 });
  g.run(120).check();
});

test('Kaufen über die echte Welt, Bildtafel öffnet, Sitzsack benutzen, Bestaunen im Ranking, Spielstand v2', () => {
  const g = H.game({ packs: [ID], seed: 2 });
  const a = api(g);
  assert.ok(a.oeffnen(g.S));
  assert.strictEqual(a.kaufen(g.S, ID + ':sitzsack', { loc: 'zuhause', level: 0, x: 250, y: 100 }), 'ok');
  const o = g.S.objects.find((x) => x.type === ID + ':sitzsack');
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  kind.needs.fun = 30;
  for (const c of g.S.chars) if (c !== kind) for (const n in c.needs) c.needs[n] = 90;
  assert.ok(g.rank(g.PS.Sim.findChar(g.S, 'mama')).some((p) => p.id === ID + ':bestaunen'));
  assert.ok(g.PS.Sim.Cmd.use(g.S, kind, o));
  g.run(30);
  assert.ok(kind.needs.fun > 30);
  a.malen(g.S, 'zuhause', 'wohnen', 'wolken');
  const g2 = g.reload();
  assert.strictEqual(g2.PS.Packs.api(ID).tapete(g2.S, 'zuhause', 'wohnen').muster, 'wolken');
  g2.roundtrip();
});

test('Alle Packs: Reiter bewegen, je Ding eine Kachel (Turnmatte, Lampions, Rassel), Ersatz wenn sport aus ist', () => {
  const reiter = (g) => {
    const sp = api(g).tafel(g.S), out = {};
    sp.ids.forEach((id, i) => { out[id] = plain(sp.tabs[i].items.map((it) => it.id)); });
    return out;
  };
  const alle = (r) => [].concat(...Object.keys(r).filter((k) => !['malerrolle', 'kuerzlich', 'hier', 'favoriten'].includes(k)).map((k) => r[k]));
  const g = H.game({ seed: 1 });
  const T = g.PS.R.types, r = reiter(g), da = alle(r);
  // Alle Behalter der Dubletten gibt es: nichts Verstecktes kommt als Ersatz zurück (Tippfehler, Umbenennung)
  assert.deepStrictEqual(da.filter((n) => T[n].catalog.hidden), []);
  assert.deepStrictEqual(da.filter((n) => /turnmatte/.test(n)), ['sport:turnmatte']);
  assert.ok(r.bewegen.includes('sport:turnmatte') && r.bewegen.includes('kegeln:kegelbahn') && r.bewegen.includes('spielplatz:rutsche'));
  assert.ok(!r.spielen.some((n) => (T[n].tags || []).includes('sport')) && r.spielen.length < 90, r.spielen.length);
  assert.deepStrictEqual(da.filter((n) => /:lampions$|:rassel$/.test(n)), ['musik:rassel', 'feste:lampions']);
  assert.ok(da.includes('kochen:ei') && da.includes('feste:ei'));   // rohes Ei und Osterei: verschieden
  // Elternmenü schaltet sport aus: die Turnmatte von charakter springt ein, nur eine
  const g2 = H.game({ seed: 1, exclude: ['sport'] });
  assert.deepStrictEqual(alle(reiter(g2)).filter((n) => /turnmatte/.test(n)), ['charakter:turnmatte']);
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §9.2, H2 Teil 2)

const ZUSTAENDE = [{}, { on: true }, { open: 1 }, { open: 0.5 }, { wiggle: 0.2 }, { wiggle: 1 }, { wiggle: 1, on: true }]
  .concat([0, 1, 2, 3, 4].map((v) => ({ variant: v })), [0, 1, 2, 3].map((v) => ({ variant: v, wiggle: 1 })));
const ZEITEN = [0, 0.1, 0.2, 0.3, 0.45, 0.6, 0.8, 1.1];
const blattNamen = (datei) => Object.keys(require('../../src/packs/50-einrichten/art/' + datei + '.json').frames);

test('HD: jeder Typ zeichnet genau ein Bild ohne fehlende Frames (Zustände, Varianten, Tag/Nacht, Animation)', () => {
  const g = spiel();
  const T = g.PS.R.types, gesehen = new Set();
  const typen = meineTypen(g);
  assert.strictEqual(typen.length, 12);
  for (const n of typen) {
    assert.ok(T[n].sprite != null, n + ': sprite');
    assert.strictEqual(typeof T[n].draw, 'function', n + ': draw bleibt als Rückfall bis H3');
    for (const night of [false, true]) {
      for (const state of ZUSTAENDE) {
        for (const t of ZEITEN) {
          g.S.time = 100 + t;
          const r = g.draw(n, { night, state });
          assert.deepStrictEqual(Array.from(r.missing), [], n);
          assert.strictEqual(r.fillRect, 0, n + ': keine Rechtecke mehr');
          assert.strictEqual(r.drawImage, 1, n + ': ' + r.drawImage + ' Bilder');
          assert.strictEqual(r.nan + r.rngCalls, 0, n);
          assert.ok(r.sprites.length === 1 && r.sprites[0].indexOf(n + '.') === 0 || r.sprites[0] === n, n + ': ' + r.sprites);
          gesehen.add(r.sprites[0]);
        }
      }
    }
  }
  // Alle Typ-Frames des Blattes sind erreichbar (außer den Leucht-Bildern, die glowSprite zeichnet)
  const offen = blattNamen('einrichten').filter((f) => f.indexOf(ID + ':') === 0 && f.indexOf('.schein') < 0 && !gesehen.has(f));
  assert.deepStrictEqual(offen, []);
});

test('HD: Leucht-Bilder (glowSprite) nur wenn an, Lichterkette blinkt über den Tag lichterkette.an', () => {
  const g = spiel();
  const T = g.PS.R.types, Sp = g.PS.Sprites;
  const o = (type, on) => ({ id: 'x', type, state: { on } });
  assert.strictEqual(T[ID + ':laterne'].glowSprite(o(ID + ':laterne', false), g.S), '');
  assert.strictEqual(T[ID + ':laterne'].glowSprite(o(ID + ':laterne', true), g.S), ID + ':laterne.schein');
  const schein = new Set(), an = new Set();
  for (const t of ZEITEN) {
    const S = { time: t };
    schein.add(T[ID + ':lichterkette'].glowSprite(o(ID + ':lichterkette', true), S));
    an.add(T[ID + ':lichterkette'].sprite(o(ID + ':lichterkette', true), S, false));
  }
  for (const n of [...schein, ...an]) assert.ok(Sp.has(n), n);
  assert.strictEqual(an.size, 4, 'vier Blink-Bilder (4 × 250 ms)');
  assert.strictEqual(T[ID + ':lichterkette'].glowSprite(o(ID + ':lichterkette', false), g.S), '');
  // Schein und Birnchen laufen im Gleichtakt (gleiche Bildnummer zur selben Zeit)
  for (const t of ZEITEN) {
    const S = { time: t };
    const nr = (n) => n.slice(n.lastIndexOf('.') + 1);
    assert.strictEqual(nr(T[ID + ':lichterkette'].glowSprite(o(ID + ':lichterkette', true), S)),
      nr(T[ID + ':lichterkette'].sprite(o(ID + ':lichterkette', true), S, false)), 't = ' + t);
  }
});

test('HD: Lichterkette blinkt auch nachts (lichterkette.schein.0..3 sind vier verschiedene Bilder)', async () => {
  const { readPNG } = await import('../../tools/pixel/lib.mjs');
  const dir = require('path').join(__dirname, '../../src/packs/50-einrichten/art/');
  const json = require(dir + 'einrichten.json'), img = readPNG(dir + json.meta.image);
  const bild = (n) => {
    const f = json.frames[ID + ':lichterkette.schein.' + n].frame, px = [];
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) px.push(img.px[(f.y + y) * img.w + f.x + x] || '');
    return px.join();
  };
  const bilder = [0, 1, 2, 3].map(bild);
  assert.strictEqual(new Set(bilder).size, 4, 'Schein-Bilder unterscheiden sich');
});

test('HD: Bildtafel zeigt Typen als Bild, Preis, Wunschzettel und Kistenzeichen als ui.einrichten:*', () => {
  const g = spiel();
  const stand = { n: 0 };
  geld(g, stand);
  const a = api(g);
  a.daten(g.S).wunsch.push(ID + ':laterne');
  const o = a.aufstellen(g.S, ID + ':vase', AT);
  a.wegraeumen(g.S, o);
  const sp = a.tafel(g.S);
  const alle = [].concat(...sp.tabs.map((t) => t.items));
  const k = (id) => zeichneKachel(g, alle.find((it) => it.id === id));
  const sessel = k(ID + ':sessel');                           // Preis 6: fünf Münzen, blass
  assert.ok(sessel.namen.some((n) => n.indexOf(ID + ':sessel.v') === 0), sessel.namen.join());
  assert.ok(sessel.namen.includes('ui.einrichten:muenzen.5.blass'), sessel.namen.join());
  assert.strictEqual(sessel.rects, 0);
  const lat = k(ID + ':laterne');
  assert.ok(lat.namen.includes('ui.einrichten:zettel') && lat.namen.includes('ui.einrichten:muenzen.4.blass'), lat.namen.join());
  const kiste = k('kiste~' + o.id);
  assert.ok(kiste.namen.includes('ui.einrichten:kistchen') && kiste.namen.some((n) => n.indexOf(ID + ':vase.v') === 0), kiste.namen.join());
  // Säckchen und Truhe
  const R = g.PS.Debug.countingContext({ sprites: true });
  g.PS.Art.begin(R, H.VIEW);
  g.PS.Wallet.price = (type) => (type === ID + ':teppich' ? 12 : type === ID + ':kommode' ? 150 : 3);
  const sp2 = a.tafel(g.S);
  const alle2 = [].concat(...sp2.tabs.map((t) => t.items));
  for (const [id, bild] of [[ID + ':teppich', 'ui.einrichten:sack.blass'], [ID + ':kommode', 'ui.einrichten:truhe.blass']]) {
    const r = zeichneKachel(g, alle2.find((it) => it.id === id));
    assert.ok(r.namen.includes(bild), id + ': ' + r.namen.join());
  }
});

test('HD: Farbspritzer der Malerrolle als p.einrichten:farbe.<f>, fremde Farbe als Rechteck', () => {
  const g = spiel();
  const f = g.PS.R.particles[ID + ':farbe'];
  api(g).malen(g.S, 'zuhause', 'wohnen', 'herzen');           // Startfarbe 0
  const ps = g.S.particles.filter((p) => p.kind === ID + ':farbe');
  assert.ok(ps.length > 0);
  const cc = g.PS.Debug.countingContext({ sprites: true });
  g.PS.Art.begin(cc, H.VIEW);
  f(g.PS.Art, ps[0], 10, 10);
  assert.deepStrictEqual(Array.from(cc.sprites), ['p.einrichten:farbe.0']);
  f(g.PS.Art, { color: '#123456' }, 10, 10);
  assert.strictEqual(cc.counts.fillRect, 1);
});

test('HD-Rückfall: ohne Bilddaten zeichnen Typen, Tapeten, Leuchten und Tafel wie bisher mit Rechtecken', () => {
  const g = H.game({ packs: [ID], seed: 1, art: false });
  const a = api(g);
  for (const n of meineTypen(g)) {
    for (const night of [false, true]) {
      const r = g.draw(n, { night });
      assert.ok(r.fillRect > 0 && r.fillRect <= 60, n + ': ' + r.fillRect);
      assert.strictEqual(r.drawImage, 0, n);
      assert.deepStrictEqual(Array.from(r.missing), [], n);
    }
  }
  const L = g.PS.Loc.get('zuhause');
  a.malen(g.S, 'zuhause', 'wohnen', 'fliesen');
  g.S.time += 5;
  const hook = g.PS.R.render.find((h) => h.id === ID + ':tapeten');
  const cc = g.PS.Debug.countingContext();
  g.PS.Art.begin(cc, H.VIEW);
  hook.draw(g.PS.Art, g.S, Object.assign({ loc: 'zuhause', L, night: false }, H.VIEW));
  assert.ok(cc.counts.fillRect > 0 && cc.counts.drawImage === 0);
  for (const n of [ID + ':laterne', ID + ':lichterkette']) a.aufstellen(g.S, n, AT).state.on = true;
  const ch = g.PS.Debug.countingContext();
  g.PS.Art.begin(ch, H.VIEW);
  g.PS.R.render.find((h) => h.id === ID + ':leuchten').draw(g.PS.Art, g.S, Object.assign({ loc: 'zuhause', night: true }, H.VIEW, { viewW: 2000 }));
  assert.ok(ch.counts.fillRect > 0 && ch.counts.fillRect <= 300);
  const sp = a.tafel(g.S);
  for (const t of sp.tabs) for (const it of t.items) assert.strictEqual(zeichneKachel(g, it).nan, 0, it.id);
});
