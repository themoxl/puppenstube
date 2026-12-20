// Tests für „passend zum Alter“ im Figuren-Baukasten (Eltern 19.12.2026, plan/08 §3, Spur G2, Pack familien-editor):
// Der Würfel behält gewählte Lebensstufe und gewähltes Mädchen/Junge und würfelt nur den Rest; nichts, was älter
// ausschaut (kein Baby mit Bart, graues Haar und Oma-Dutt nur für Senioren …). Der Stufenwechsel räumt sanft auf und
// holt beim Zurückwechseln alles wieder. Die Regeln prüft hier eine eigene, unabhängige Fassung der Tabelle.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'familien-editor', BAU = ID + ':baukasten';
const STUFEN = ['baby', 'kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
const KINDER = ['baby', 'kleinkind', 'kind'];
const STANDARD = { baby: [420, 420], kleinkind: [380, 380], kind: [320, 320], teen: [280, 280], erwachsen: [235, 150], senior: [215, 140] };
const PACKS = [ID, 'verkleiden', 'grosseltern', 'charakter'];
const api = (g) => g.PS.Packs.api(ID);
const char = (g, id) => g.PS.Sim.findChar(g.S, id);
const plain = (x) => JSON.parse(JSON.stringify(x));
const kurz = (fr) => String(fr).split(':').pop();
const brille = (a) => /brille/.test(a);

// grau/weiß: fast ohne Farbe und hell (die Spielfarben #b8b2bf, #eeeae4 und Opas #b8b4bc)
function grau(col) {
  const r = [1, 3, 5].map((i) => parseInt(String(col).slice(i, i + 2), 16));
  return Math.max(...r) >= 120 && Math.max(...r) - Math.min(...r) <= 28;
}
/** Was an Aussehen l bei Stufe st unpassend ist (leer = alles passt). */
function unpassend(st, l) {
  const p = [];
  if (st !== 'senior' && grau(l.hair)) p.push('graues Haar ' + l.hair);
  if (st !== 'senior' && l.hairStyle === 'grosseltern:dutt') p.push('Oma-Dutt');
  if (KINDER.includes(st) && kurz(l.hairStyle) === 'dutt') p.push('Dutt ' + l.hairStyle);
  if (l.beard && st !== 'erwachsen' && st !== 'senior') p.push('Bart');
  if ((st === 'baby' || st === 'kleinkind') && l.accessories.some(brille)) p.push('Brille');
  if (st === 'baby' && l.accessories.length) p.push('Zubehör ' + l.accessories);
  if (st === 'baby' && !['short', 'locken', 'igel', 'wuschel'].includes(kurz(l.hairStyle))) p.push('Babyhaar ' + l.hairStyle);
  if (l.accessories.filter(brille).length > 1) p.push('zwei Brillen');
  return p;
}
const tab = (g, icon) => api(g).bauTafel(g.S).tabs.find((t) => t.icon === ID + ':' + icon);
const tippe = (g, icon, id) => tab(g, icon).items.find((it) => it.id === ID + ':' + id).tap(g.S);
// Würfel auf der Vorschaukarte mit dem Finger (Ansicht 320×216, wie familien-editor-geschlecht.test.js)
function wuerfelFinger(g) {
  const V = Object.assign({}, H.VIEW, { viewW: 320, H: 216 }), M = g.PS.R.ui.modes[BAU];
  g.PS.Art.begin(g.PS.Debug.countingContext(), V);
  M.draw(g.PS.Debug.countingContext(), g.S, V);
  const kh = Math.min(100, Math.max(64, Math.round(216 / 2) - 30));
  return () => M.down({ sx: 102 + 10, sy: 26 + kh - 10 });
}

test('Würfel mit gewählter Stufe und Mädchen/Junge: beide bleiben über viele Seeds, nie etwas Unpassendes', () => {
  const bart = { w: 0, m: 0 }, grauSenior = { n: 0, grau: 0 };
  for (const seed of [1, 2, 3, 4, 5]) {
    const g = H.game({ packs: PACKS, seed });
    const a = api(g);
    assert.ok(a.oeffneBaukasten(g.S, null));
    const wuerfel = wuerfelFinger(g);
    for (const st of STUFEN) {
      for (const gs of ['w', 'm']) {
        tippe(g, 'stufe', 'st_' + st);
        tippe(g, 'geschlecht', 'gs_' + gs);
        for (let i = 0; i < 12; i++) {
          wuerfel();
          const d = a.entwurf();
          assert.deepStrictEqual([d.stage, d.look.geschlecht], [st, gs], 'Würfel behält Stufe und Mädchen/Junge');
          assert.deepStrictEqual(unpassend(st, d.look), [], st + '/' + gs + ' seed ' + seed + ': ' + JSON.stringify(d.look));
          assert.strictEqual(d.voice.pitch, STANDARD[st][gs === 'w' ? 0 : 1]);
          if (d.look.beard) bart[gs]++;
          if (st === 'senior') { grauSenior.n++; if (grau(d.look.hair)) grauSenior.grau++; }
        }
      }
    }
    // api.zufallsFigur direkt (auch für andere Packs): feste Wünsche bleiben, ohne Wünsche ebenfalls nichts Unpassendes
    for (let i = 0; i < 80; i++) {
      const st = STUFEN[i % 6], gs = i % 2 ? 'm' : 'w';
      const z = a.zufallsFigur(g.S, { stage: st, geschlecht: gs });
      assert.deepStrictEqual([z.stage, z.look.geschlecht], [st, gs]);
      assert.deepStrictEqual(unpassend(st, z.look), [], JSON.stringify(z));
      const f = a.zufallsFigur(g.S);
      assert.deepStrictEqual(unpassend(f.stage, f.look), [], JSON.stringify(f));
      if (f.look.beard) assert.strictEqual(f.look.geschlecht, 'm', 'Würfel: Bart nur beim Mann');
    }
    assert.deepStrictEqual(plain(g.PS.Packs.errors()), []);
  }
  assert.strictEqual(bart.w, 0, 'Würfel gibt Frauen keinen Bart');
  assert.ok(bart.m > 0, 'Männer bekommen manchmal einen');
  assert.ok(grauSenior.grau / grauSenior.n > 0.5, 'Senioren meist grau: ' + JSON.stringify(grauSenior));
});

test('Würfel ohne Wahl würfelt Stufe und Mädchen/Junge; nach einer Wahl bleibt sie; Umstylen und Gründen-Silhouette behalten die Stufe', () => {
  const g = H.game({ packs: PACKS, seed: 7 });
  const a = api(g);
  a.oeffneBaukasten(g.S, null);
  const wuerfel = wuerfelFinger(g), stufen = new Set(), gs = new Set();
  for (let i = 0; i < 40; i++) { wuerfel(); stufen.add(a.entwurf().stage); gs.add(a.entwurf().look.geschlecht); }
  assert.ok(stufen.size >= 3 && gs.size === 2, 'ohne Wahl alles offen: ' + [...stufen] + ' / ' + [...gs]);
  // nur Mädchen gewählt: die Stufe würfelt weiter, das Mädchen bleibt
  tippe(g, 'geschlecht', 'gs_w');
  stufen.clear();
  for (let i = 0; i < 40; i++) { wuerfel(); stufen.add(a.entwurf().stage); assert.strictEqual(a.entwurf().look.geschlecht, 'w'); }
  assert.ok(stufen.size >= 3);
  // nur die Stufe gewählt (neuer Entwurf): Erwachsen bleibt, Mädchen/Junge würfelt
  g.PS.UI.popMode();
  a.oeffneBaukasten(g.S, null);
  tippe(g, 'stufe', 'st_erwachsen');
  gs.clear();
  for (let i = 0; i < 30; i++) { wuerfel(); gs.add(a.entwurf().look.geschlecht); assert.strictEqual(a.entwurf().stage, 'erwachsen'); }
  assert.strictEqual(gs.size, 2);
  g.PS.UI.popMode();
  // Umstylen: Papa als Mann bleibt erwachsener Mann; alte Figur ohne Feld bekommt eines, gewürfelt
  const papa = char(g, 'papa');
  papa.look.geschlecht = 'm';
  a.oeffneBaukasten(g.S, papa);
  for (let i = 0; i < 20; i++) { wuerfel(); assert.deepStrictEqual([a.entwurf().stage, a.entwurf().look.geschlecht], ['erwachsen', 'm']); }
  g.PS.UI.popMode();
  const mama = char(g, 'mama');
  delete mama.look.geschlecht;
  a.oeffneBaukasten(g.S, mama);
  gs.clear();
  for (let i = 0; i < 30; i++) { wuerfel(); gs.add(a.entwurf().look.geschlecht); assert.strictEqual(a.entwurf().stage, 'erwachsen'); }
  assert.strictEqual(gs.size, 2, 'ohne Feld würfelt der Würfel Mädchen/Junge');
  g.PS.UI.popMode();
  // Gründen: die Erwachsenen-Silhouette bleibt erwachsen, auch beim Würfeln
  const k = H.game({ packs: [ID], seed: 3 });
  k.S = k.PS.Sim.newState({ familie: 'leer' });
  k.PS.state = k.S;
  assert.ok(api(k).gruenden({ S: k.S }));
  api(k).gruendenSchritte.neueFigur(k.S, 'erwachsen');
  const kw = wuerfelFinger(k);
  for (let i = 0; i < 20; i++) { kw(); assert.strictEqual(api(k).entwurf().stage, 'erwachsen'); }
  assert.deepStrictEqual(plain(k.PS.Packs.errors()), []);
});

test('Stufenwechsel räumt sanft auf (Opa → Kind → Baby → Kleinkind → Opa) und holt beim Zurückwechseln alles wieder', () => {
  const g = H.game({ packs: PACKS });
  const a = api(g), S = g.S;
  const opa = char(g, 'papa');
  Object.assign(opa.look, { hair: '#b8b4bc', hairStyle: 'grosseltern:dutt', beard: true, accessories: ['grosseltern:brille', ID + ':sommersprossen'], geschlecht: 'm' });
  g.PS.Life.setStage(g.S, opa, 'senior');
  opa.voice = { pitch: 140 };
  assert.ok(a.oeffneBaukasten(S, opa));
  const d = a.entwurf(), sieht = () => [d.look.hair, d.look.hairStyle, d.look.beard, plain(d.look.accessories), d.voice.pitch];
  const OPA = sieht();
  assert.strictEqual(d.stage, 'senior');
  assert.deepStrictEqual(OPA, ['#b8b4bc', 'grosseltern:dutt', 'voll', ['grosseltern:brille', ID + ':sommersprossen'], 140]);   // altes true = 'voll'
  tippe(g, 'stufe', 'st_kind');
  assert.deepStrictEqual(sieht(), ['#8a4b2a', 'short', false, ['grosseltern:brille', ID + ':sommersprossen'], 320], 'Kind: braunes kurzes Haar, kein Bart, Kinderstimme');
  tippe(g, 'stufe', 'st_baby');
  assert.deepStrictEqual(sieht(), ['#8a4b2a', 'short', false, [], 420], 'Baby: kein Zubehör, Babystimme');
  tippe(g, 'stufe', 'st_kleinkind');
  assert.deepStrictEqual(sieht(), ['#8a4b2a', 'short', false, [ID + ':sommersprossen'], 380], 'Kleinkind: Sommersprossen ja, Brille nein');
  tippe(g, 'stufe', 'st_senior');
  assert.deepStrictEqual(sieht().slice(0, 3).concat([plain(d.look.accessories).sort(), d.voice.pitch]),
    OPA.slice(0, 3).concat([OPA[3].slice().sort(), 140]), 'zurück: derselbe Opa');
  assert.deepStrictEqual(unpassend('senior', d.look), []);
  // Teen: Bart weg (früher blieb er), Haar grau → Vorschlag; Oma-Dutt einer Frau → Mädchen-Frisur der Stufe
  tippe(g, 'stufe', 'st_teen');
  assert.deepStrictEqual(unpassend('teen', d.look), []);
  assert.strictEqual(d.look.beard, false);
  tippe(g, 'stufe', 'st_senior');
  d.look.geschlecht = 'w';
  d.look.hairStyle = 'grosseltern:dutt';
  d.merk = null;
  tippe(g, 'stufe', 'st_kleinkind');
  assert.strictEqual(d.look.hairStyle, 'pigtails');
  // eigene Wahl gewinnt: Kind bekommt rosa Haar und Igel, dann Senior → bleibt rosa mit Igel (nichts wird zurückgeholt)
  tippe(g, 'stufe', 'st_kind');
  tippe(g, 'haarfarbe', 'haar_#f49ac1');
  tippe(g, 'frisur', 'fr_verkleiden:igel');
  tippe(g, 'stufe', 'st_senior');
  assert.deepStrictEqual([d.look.hair, d.look.hairStyle], ['#f49ac1', 'verkleiden:igel']);
  // eigene Stimme bleibt beim Wechsel, Standardstimme folgt der Stufe
  d.voice = { pitch: 160 };
  tippe(g, 'stufe', 'st_kind');
  assert.strictEqual(d.voice.pitch, 160);
  // Bart von Hand: Reiter Bart nur ab erwachsen, für jedes Geschlecht (nie ein Kind mit Bart)
  assert.strictEqual(d.look.geschlecht, 'w');
  assert.strictEqual(tab(g, 'bart'), undefined, 'Kind: kein Bart-Reiter');
  tippe(g, 'stufe', 'st_erwachsen');
  tippe(g, 'bart', 'bart_koteletten');
  assert.deepStrictEqual([d.stage, d.look.beard, d.look.geschlecht], ['erwachsen', 'koteletten', 'w']);
  tippe(g, 'bart', 'bart_kein');
  tippe(g, 'stufe', 'st_kind');
  tippe(g, 'stufe', 'st_senior');
  assert.strictEqual(d.look.beard, false, 'selbst abgenommener Bart kommt nicht wieder');
  // Mädchen/Junge beim Baby: Vorschlag nur kurzes Haar
  tippe(g, 'stufe', 'st_baby');
  tippe(g, 'geschlecht', 'gs_m');
  tippe(g, 'frisur', 'fr_short');
  tippe(g, 'geschlecht', 'gs_w');
  assert.strictEqual(d.look.hairStyle, ID + ':locken');
  assert.deepStrictEqual(unpassend('baby', d.look), []);
  assert.deepStrictEqual(plain(g.PS.Packs.errors()), []);
});

test('Kacheln zeigen je Stufe nur, was passt; die Leiste wechselt mit der Stufe (Finger)', () => {
  const g = H.game({ packs: PACKS });
  const a = api(g), S = g.S, P = g.PS;
  const ids = (icon) => plain(tab(g, icon).items.map((it) => it.id.slice(it.id.indexOf('_') + 1)));
  assert.ok(a.oeffneBaukasten(S, null));
  for (const st of STUFEN) {
    tippe(g, 'stufe', 'st_' + st);
    const haar = ids('haarfarbe'), fr = ids('frisur'), ex = st === 'baby' ? [] : tab(g, 'extras').items.map((it) => it.id);
    assert.strictEqual(haar.some(grau), st === 'senior', st + ': graue Farben');
    assert.strictEqual(haar.length, st === 'senior' ? 11 : 9);
    assert.strictEqual(fr.includes('grosseltern:dutt'), st === 'senior');
    assert.strictEqual(fr.some((f) => kurz(f) === 'dutt'), !KINDER.includes(st), st + ': Dutt');
    if (st === 'baby') assert.deepStrictEqual(fr.map(kurz).sort(), ['igel', 'locken', 'locken', 'short', 'wuschel']);
    else assert.ok(fr.includes('long') && fr.includes('pigtails'));
    assert.strictEqual(tab(g, 'extras') === undefined, st === 'baby', st + ': Extras-Reiter nur mit Kacheln');
    assert.strictEqual(ex.length, st === 'baby' ? 0 : st === 'kleinkind' ? 1 : 3, st + ': ' + ex);
    const bart = tab(g, 'bart'), alt = st === 'erwachsen' || st === 'senior';
    assert.strictEqual(!!bart, alt, st + ': Bart-Reiter nur für Erwachsene');
    if (alt) assert.deepStrictEqual(ids('bart'), ['kein', 'voll', 'kurz', 'schnurr', 'kinn', 'koteletten']);
  }
  // mit dem Finger: Senior, Reiter Haarfarbe (11), Stufe Kind antippen → die Leiste zeigt 9 Farben ohne Grau
  const V = Object.assign({}, H.VIEW, { viewW: 640, H: 216, scale: 2 }), M = P.R.ui.modes[BAU];
  const cc = P.Debug.countingContext();
  P.Art.begin(cc, V);
  const d = a.entwurf();
  tippe(g, 'stufe', 'st_senior');
  d.tab = 4;
  M.draw(cc, S, V);
  assert.strictEqual(a.bauKacheln(V).length, 11);
  d.tab = 0;
  const k = a.bauKacheln(V).find((r) => r.id === ID + ':st_kind');
  M.down({ sx: k.x + 10, sy: k.y + 10 });
  M.up({ sx: k.x + 10, sy: k.y + 10 });
  assert.strictEqual(d.stage, 'kind');
  d.tab = 4;
  M.draw(cc, S, V);
  const h = a.bauKacheln(V);
  assert.strictEqual(h.length, 9);
  assert.ok(!h.some((r) => grau(r.id.slice((ID + ':haar_').length))));
  assert.strictEqual(cc.counts.nan, 0);
  assert.deepStrictEqual(plain(P.Packs.errors()), []);
});
