// Tests für die Bart-Stile in den Packs (Eltern 19.12.2026) und die Würfel-Lücken wuerfel-4 und wuerfel-11:
// familien-editor: Reiter Bart (nur erwachsen/senior) mit keiner + 5 Stilen als großes Gesicht, Würfel gibt Männern zu
// etwa 60 % einen Bart-Stil, Stufenwechsel räumt Stile weg und holt sie zurück, jede Frisur nur einmal im Würfel
// (eigene Fassung), höchstens eine Brille, Stimmen für Baby und Kleinkind; album: Fotos behalten den Bart-Stil.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'familien-editor', BAU = ID + ':baukasten';
const STUFEN = ['baby', 'kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
const STILE = ['voll', 'kurz', 'schnurr', 'kinn', 'koteletten'];
const PACKS = [ID, 'verkleiden', 'grosseltern', 'charakter'];
const api = (g) => g.PS.Packs.api(ID);
const char = (g, id) => g.PS.Sim.findChar(g.S, id);
const plain = (x) => JSON.parse(JSON.stringify(x));
const kurz = (fr) => String(fr).split(':').pop();
const tab = (g, icon) => api(g).bauTafel(g.S).tabs.find((t) => t.icon === ID + ':' + icon);
const tippe = (g, icon, id) => tab(g, icon).items.find((it) => it.id === ID + ':' + id).tap(g.S);

test('Baukasten: Reiter Bart nur für erwachsen und senior, keiner + 5 Stile als großes Gesicht, Antippen wählt', () => {
  const g = H.game({ packs: PACKS });
  const P = g.PS, S = g.S, a = api(g);
  assert.ok(a.oeffneBaukasten(S, null));
  const d = a.entwurf();
  for (const st of STUFEN) {
    tippe(g, 'stufe', 'st_' + st);
    const alle = api(g).bauTafel(S).tabs, t = alle.find((r) => r.icon === ID + ':bart'), alt = st === 'erwachsen' || st === 'senior';
    assert.strictEqual(!!t, alt, st);
    if (!alt) continue;
    assert.strictEqual(alle.indexOf(t), alle.length - 1, 'letzter Reiter: die anderen bleiben an ihrem Platz');
    assert.strictEqual(alle[7].icon, ID + ':mund', 'Stimme bleibt der achte Reiter');
    assert.deepStrictEqual(plain(t.items.map((it) => it.id)), ['kein'].concat(STILE).map((b) => ID + ':bart_' + b));
    // Kacheln: Kopf groß mit genau diesem Bart (Attrappe schreibt mit), ohne Zufall und NaN, gewählte Kachel markiert
    const dc = P.Art.drawChar, log = [];
    P.Art.drawChar = (S2, c) => log.push([c.stage, c.look.beard]);
    const cc = P.Debug.countingContext();
    P.Art.begin(cc, H.VIEW);
    const r0 = P.U.rngCalls();
    try { for (const it of t.items) it.draw(P.Art, 10, 10, 48, 44); } finally { P.Art.drawChar = dc; }
    assert.strictEqual(P.U.rngCalls() - r0, 0);
    assert.strictEqual(cc.counts.nan, 0);
    assert.deepStrictEqual(log, [false].concat(STILE).map((b) => [st, b]));
    for (const b of STILE.concat(['kein'])) {
      tippe(g, 'bart', 'bart_' + b);
      assert.strictEqual(d.look.beard, b === 'kein' ? false : b);
      assert.deepStrictEqual(t.items.map((it) => it.id === ID + ':bart_' + b), t.items.map((it, i) => i === ['kein'].concat(STILE).indexOf(b)));
    }
  }
  // mit dem Finger: Reiter Bart (letzter) und die Kachel Schnurrbart, dann Häkchen: die neue Figur trägt ihn
  tippe(g, 'stufe', 'st_erwachsen');
  const V = Object.assign({}, H.VIEW, { viewW: 554, H: 216 }), M = P.R.ui.modes[BAU];
  const cc = P.Debug.countingContext();
  P.Art.begin(cc, V);
  M.draw(cc, S, V);
  const tabs = api(g).bauTafel(S).tabs, kh = Math.min(100, Math.max(64, Math.round(216 / 2) - 30)), tabY = 26 + kh + 4;
  const tx = 26 + (tabs.length - 1) * 20 + 8;
  M.down({ sx: tx, sy: tabY + 8 }); M.up({ sx: tx, sy: tabY + 8 });
  assert.strictEqual(d.tafel.tabs[d.tab].icon, ID + ':bart');
  M.draw(cc, S, V);
  const k = a.bauKacheln(V).find((r) => r.id === ID + ':bart_schnurr');
  M.down({ sx: k.x + 10, sy: k.y + 10 }); M.up({ sx: k.x + 10, sy: k.y + 10 });
  assert.strictEqual(d.look.beard, 'schnurr');
  assert.strictEqual(cc.counts.nan, 0);
  const n = S.chars.length;
  M.down({ sx: Math.round(V.viewW / 2 - 58) + 116 - 12, sy: 26 + kh - 12 });
  assert.strictEqual(S.chars.length, n + 1);
  const neu = S.chars[n];
  assert.deepStrictEqual([neu.stage, neu.look.beard], ['erwachsen', 'schnurr']);
  // Umstylen behält den Stil, Speichern auch
  assert.ok(a.oeffneBaukasten(S, neu));
  assert.strictEqual(a.entwurf().look.beard, 'schnurr');
  tippe(g, 'bart', 'bart_koteletten');
  assert.ok(a.umstylen(S, neu, a.entwurf()));
  assert.strictEqual(neu.look.beard, 'koteletten');
  g.roundtrip();
  assert.deepStrictEqual(plain(P.Packs.errors()), []);
});

test('Stufenwechsel: Stil weg bei Kind und Teen, beim Zurückwechseln wieder da; altes true wird Vollbart', () => {
  const g = H.game({ packs: PACKS });
  const a = api(g), papa = char(g, 'papa');
  papa.look.beard = true;
  assert.ok(a.oeffneBaukasten(g.S, papa));
  const d = a.entwurf();
  assert.strictEqual(d.look.beard, 'voll', 'Entwurf: altes true = Vollbart');
  tippe(g, 'bart', 'bart_kinn');
  for (const st of ['kind', 'teen', 'baby']) {
    tippe(g, 'stufe', 'st_' + st);
    assert.strictEqual(d.look.beard, false, st);
    tippe(g, 'stufe', 'st_senior');
    assert.strictEqual(d.look.beard, 'kinn', 'zurück von ' + st);
  }
  tippe(g, 'stufe', 'st_erwachsen');
  assert.strictEqual(d.look.beard, 'kinn');
  assert.deepStrictEqual(plain(g.PS.Packs.errors()), []);
});

test('Würfel: Männer ab erwachsen etwa 60 % mit Bart in allen 5 Stilen, Frauen und Kinder nie; Stufe wird respektiert', () => {
  const zahl = { m: 0, bart: 0 }, stile = {};
  for (const seed of [1, 2, 3]) {
    const g = H.game({ packs: PACKS, seed });
    const a = api(g);
    for (let i = 0; i < 400; i++) {
      for (const st of STUFEN) {
        const z = a.zufallsFigur(g.S, { stage: st, geschlecht: i % 2 ? 'm' : 'w' });
        const b = z.look.beard;
        assert.ok(b === false || STILE.includes(b), 'Bart ist false oder ein Stil: ' + b);
        if (z.look.geschlecht === 'w' || !['erwachsen', 'senior'].includes(st)) { assert.strictEqual(b, false, st + '/' + z.look.geschlecht); continue; }
        zahl.m++;
        if (b) { zahl.bart++; stile[b] = (stile[b] || 0) + 1; }
      }
    }
    const f = a.zufallsFigur(g.S);
    assert.ok(f.look.beard === false || (f.look.geschlecht === 'm' && ['erwachsen', 'senior'].includes(f.stage)));
  }
  const anteil = zahl.bart / zahl.m;
  assert.ok(anteil > 0.52 && anteil < 0.68, 'etwa 40 % ohne Bart: ' + JSON.stringify(zahl));
  assert.deepStrictEqual(Object.keys(stile).sort(), STILE.slice().sort(), 'alle Stile kommen vor');
  for (const b of STILE) assert.ok(stile[b] / zahl.bart > 0.12, b + ': ' + JSON.stringify(stile));
});

test('Würfel (wuerfel-4): jede Frisur nur einmal und in der eigenen Fassung, höchstens eine Brille, Brille so oft wie gedacht', () => {
  const g = H.game({ packs: PACKS, seed: 5 });
  const a = api(g), P = g.PS;
  const reg = Object.keys(P.R.looks.hairStyle);
  assert.ok(reg.filter((f) => kurz(f) === 'dutt').length >= 3, 'mehrere Dutt-Fassungen registriert: ' + reg);
  const fassung = {}, brillen = {}, anteil = {};
  for (const st of STUFEN) {
    let mitBrille = 0;
    const N = 1500;
    for (let i = 0; i < N; i++) {
      const z = a.zufallsFigur(g.S, { stage: st });
      const k = kurz(z.look.hairStyle);
      (fassung[k] || (fassung[k] = new Set())).add(z.look.hairStyle);
      const br = z.look.accessories.filter((x) => /brille/.test(x));
      assert.ok(br.length <= 1, 'zwei Brillen: ' + JSON.stringify(z.look.accessories));
      if (br.length) { mitBrille++; brillen[br[0]] = (brillen[br[0]] || 0) + 1; }
      assert.ok(z.look.accessories.length === new Set(z.look.accessories).size);
    }
    anteil[st] = mitBrille / N;
  }
  for (const [k, s] of Object.entries(fassung)) assert.strictEqual(s.size, 1, k + ': ' + [...s]);
  for (const k of ['dutt', 'bob', 'locken']) assert.deepStrictEqual([...fassung[k]], [ID + ':' + k], k + ': eigene Fassung');
  assert.deepStrictEqual([anteil.baby, anteil.kleinkind], [0, 0], 'Baby und Kleinkind ohne Brille (ALTER)');
  for (const st of ['kind', 'teen', 'erwachsen']) assert.ok(anteil[st] > 0.1 && anteil[st] < 0.2, st + ' ≈ 15 %: ' + anteil[st]);
  assert.ok(anteil.senior > 0.33 && anteil.senior < 0.47, 'senior ≈ 40 %: ' + anteil.senior);
  assert.deepStrictEqual(Object.keys(brillen).sort(), ['familien-editor:brille', 'grosseltern:brille'], 'beide Brillen kommen vor');
  // Die Kacheln im Baukasten bleiben unverändert: das Kind darf jede Fassung wählen
  assert.ok(a.oeffneBaukasten(g.S, null));
  tippe(g, 'stufe', 'st_senior');
  const fr = plain(tab(g, 'frisur').items.map((it) => it.id.slice((ID + ':fr_').length)));
  assert.ok(fr.includes('grosseltern:dutt') && fr.includes('verkleiden:dutt') && fr.includes(ID + ':dutt'));
});

test('Würfel-Stimmen (wuerfel-11): Baby 420, Kleinkind 380, Kind 320, Teen 280; Stufenwechsel nimmt sie mit; Einzug behält sie', () => {
  const g = H.game({ packs: PACKS, seed: 2 });
  const a = api(g), S = g.S;
  const STANDARD = { baby: [420, 420], kleinkind: [380, 380], kind: [320, 320], teen: [280, 280], erwachsen: [235, 150], senior: [215, 140] };
  for (const st of STUFEN) {
    for (const gs of ['w', 'm']) assert.strictEqual(a.zufallsFigur(S, { stage: st, geschlecht: gs }).voice.pitch, STANDARD[st][gs === 'w' ? 0 : 1], st + gs);
  }
  assert.ok(a.oeffneBaukasten(S, null));
  const d = a.entwurf();
  tippe(g, 'geschlecht', 'gs_m');
  for (const st of STUFEN) {
    tippe(g, 'stufe', 'st_' + st);
    assert.strictEqual(d.voice.pitch, STANDARD[st][1], 'Standardstimme folgt: ' + st);
  }
  tippe(g, 'stufe', 'st_baby');
  const n = S.chars.length;
  assert.ok(a.einziehen(S, { stage: 'baby', look: d.look, voice: d.voice }));
  assert.strictEqual(S.chars[n].voice.pitch, 420, 'Babystimme bleibt beim Einzug (Grenze 500)');
  assert.deepStrictEqual(plain(g.PS.Packs.errors()), []);
});

test('Album: Fotos behalten den Bart-Stil (1 + Nummer in PS.Art.BEARDS), alte Fotos (1) zeigen den Vollbart', () => {
  const g = H.game({ packs: ['album'], seed: 1 });
  const P = g.PS, S = g.S, A = P.Packs.api('album');
  const papa = char(g, 'papa');
  papa.look.beard = 'schnurr';
  const p = A.foto(S, {});
  assert.ok(p);
  const lk = S.ext.album.lk, eintrag = Object.values(lk).find((l) => l[6]);
  assert.strictEqual(eintrag[6], 1 + STILE.indexOf('schnurr'));
  // Foto zeichnen (Attrappe schreibt den Bart der Puppen mit)
  const dc = P.Art.drawChar, log = [];
  P.Art.drawChar = (S2, c) => log.push(c.look.beard);
  const cc = P.Debug.countingContext();
  P.Art.begin(cc, H.VIEW);
  try { A.zeichneFoto(A.fotos(S).find((f) => f.i === p.i) || p, 0, 0, 144, 108); } finally { P.Art.drawChar = dc; }
  assert.ok(log.includes('schnurr'), 'Puppe im Foto trägt den Schnurrbart: ' + JSON.stringify(log));
  // Spielstand: Nummern 0–5 bleiben, alte 1 → Vollbart, Unsinn wie früher (wahr = 1)
  const san = (l6) => plain(P.Packs.def('album').save.sanitize({ f: [{ i: 1, f: [['l1', 4, 50, 0]] }], lk: { l1: ['#f6d0b1', '#3b2a2a', 0, '#5b9bd5', '#3b4a6b', 0, l6] } })).lk.l1[6];
  assert.deepStrictEqual([0, 1, 2, 3, 4, 5, 9, -2, 'ja', null].map(san), [0, 1, 2, 3, 4, 5, 5, 0, 1, 0]);
  Object.values(lk).forEach((l) => { if (l[6]) l[6] = 1; });
  log.length = 0;
  P.Art.drawChar = (S2, c) => log.push(c.look.beard);
  try { A.zeichneFoto(p, 0, 0, 144, 108); } finally { P.Art.drawChar = dc; }
  assert.ok(log.includes('voll') && !log.includes('schnurr'), JSON.stringify(log));
  g.roundtrip();
});
