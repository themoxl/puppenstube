// Tests für Mädchen/Junge im Figuren-Baukasten (plan/08 §3, Spur G2, Pack familien-editor).
// Die Wimpern zeichnet der Figuren-Kern (Spur G1) aus look.geschlecht; hier ist PS.Art.drawChar eine Attrappe,
// die mitschreibt, als was die Kacheln die Figur zeichnen lassen.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'familien-editor', BAU = ID + ':baukasten', GS = ID + ':geschlecht', GR = ID + ':gruenden';
const STUFEN = ['baby', 'kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
const GELB = '#fff3b0';
const api = (g) => g.PS.Packs.api(ID);
const char = (g, id) => g.PS.Sim.findChar(g.S, id);
const plain = (x) => JSON.parse(JSON.stringify(x));
const kachel = (g, gs) => api(g).bauTafel(g.S).tabs[1].items.find((it) => it.id === ID + ':gs_' + gs);
const STANDARD = { baby: [420, 420], kleinkind: [380, 380], kind: [320, 320], teen: [280, 280], erwachsen: [235, 150], senior: [215, 140] };
// Vorschlag-Frisur für ein Mädchen je Stufe (Baby nur kurzes Haar: Löckchen)
const WFR = { baby: ID + ':locken', kleinkind: 'pigtails', kind: 'pigtails', teen: 'long', erwachsen: 'long', senior: ID + ':dutt' };

// Attrappe für PS.Art.drawChar (G1): schreibt Stufe, Geschlecht, Frisur und Bart jeder gezeichneten Figur mit
function mitschreiben(P, fn) {
  const dc = P.Art.drawChar, R = P.Art.R, log = [], gelb = [];
  P.Art.drawChar = (S, c) => { log.push({ stage: c.stage, g: c.look.geschlecht, hair: c.look.hairStyle, beard: !!c.look.beard }); };
  P.Art.R = function (x, y, w, h, col) { if (col === GELB) gelb.push([x, y, w, h]); return R.apply(this, arguments); };
  try { fn(); } finally { P.Art.drawChar = dc; P.Art.R = R; }
  return { log, gelb };
}
// Häkchen des Baukastens antippen (wie familien-editor.test.js)
function bauHaken(g) {
  const V = Object.assign({}, H.VIEW, { viewW: 380, H: 216, scale: 3 });
  g.PS.UI.draw(g.PS.Debug.countingContext(), g.S, V);
  const w = 116, h = Math.max(64, Math.min(100, Math.round(V.H / 2) - 30)), x = Math.round(V.viewW / 2 - w / 2), y = 26;
  g.PS.UI.input.down(x + w - 12, y + h - 12);
  g.PS.UI.input.up(x + w - 12, y + h - 12);
}

test('Reiter Mädchen/Junge direkt nach der Lebensstufe, bei jeder Stufe; Kacheln zeigen den Kopf als w bzw. m', () => {
  const g = H.game({ packs: [ID, 'charakter'] });
  const P = g.PS, S = g.S, a = api(g);
  assert.ok(P.Sprites.has('icon.' + GS), 'HD-Symbol des Reiters');
  assert.ok(P.R.icons[GS], '7×7-Karte des Reiters');
  assert.ok(a.oeffneBaukasten(S, null));
  const cc = P.Debug.countingContext();
  P.Art.begin(cc, H.VIEW);
  const r0 = P.U.rngCalls();
  for (const st of STUFEN) {
    a.entwurf().stage = st;
    const tabs = a.bauTafel(S).tabs;
    assert.strictEqual(tabs[0].icon, ID + ':stufe');
    assert.strictEqual(tabs[1].icon, GS, st);
    assert.deepStrictEqual(plain(tabs[1].items.map((it) => it.id)), [ID + ':gs_w', ID + ':gs_m']);
    a.entwurf().look.hairStyle = ID + ':locken';
    a.entwurf().look.beard = true;
    const { log } = mitschreiben(P, () => { for (const it of tabs[1].items) it.draw(P.Art, 10, 10, 98, 44); });
    assert.deepStrictEqual(log.map((e) => [e.stage, e.g]), [[st, 'w'], [st, 'm']]);
    // Vorschau: Mädchen mit typischer Mädchen-Frisur (Baby: Löckchen, Eltern 19.12.) und ohne Bart, Junge mit kurzem Haar
    assert.strictEqual(log[0].hair, WFR[st], st);
    assert.strictEqual(log[0].beard, false);
    assert.strictEqual(log[1].hair, 'short');
  }
  P.R.ui.modes[BAU].draw(cc, S, Object.assign({}, H.VIEW, { viewW: 346, H: 216 }));
  assert.strictEqual(P.U.rngCalls() - r0, 0, 'Zeichnen ruft den Zufall auf');
  assert.strictEqual(cc.counts.nan, 0);
  // eigene typische Frisur bleibt in der Vorschau (Zöpfe bleiben Zöpfe, Igel bleibt Igel)
  a.entwurf().stage = 'kind';
  a.entwurf().look.hairStyle = 'verkleiden:zoepfe';
  let { log } = mitschreiben(P, () => kachel(g, 'w').draw(P.Art, 10, 10, 98, 44));
  assert.strictEqual(log[0].hair, 'verkleiden:zoepfe');
  a.entwurf().look.hairStyle = 'verkleiden:igel';
  ({ log } = mitschreiben(P, () => kachel(g, 'm').draw(P.Art, 10, 10, 98, 44)));
  assert.strictEqual(log[0].hair, 'verkleiden:igel');
  assert.deepStrictEqual(plain(P.Packs.errors()), []);
});

test('Kacheln groß genug (≥ 48 CSS-px) bei Handy quer und Tablet; Antippen mit dem Finger wählt, Gewähltes ist gelb', () => {
  const g = H.game({ packs: [ID] });
  const P = g.PS, S = g.S, a = api(g), M = P.R.ui.modes[BAU];
  const mama = char(g, 'mama');
  delete mama.look.geschlecht;
  assert.ok(a.oeffneBaukasten(S, mama));
  assert.strictEqual(a.entwurf().tab, 1, 'Umstylen beginnt beim Reiter Mädchen/Junge');
  for (const [vw, sc] of [[400, 1.8], [346, 3.7], [288, 2.4]]) {
    const V = Object.assign({}, H.VIEW, { viewW: vw, H: 216, scale: sc });
    const k = a.bauKacheln(V);
    assert.deepStrictEqual(plain(k.map((r) => r.id)), [ID + ':gs_w', ID + ':gs_m']);
    for (const r of k) {
      assert.ok(r.w * sc >= 48 && r.h * sc >= 48, JSON.stringify(r) + ' bei ' + sc);
      assert.ok(r.x >= 26 && r.x + r.w <= vw - 4, 'in der Leiste: ' + JSON.stringify(r));
    }
    assert.ok(k[1].x - (k[0].x + k[0].w) >= 8, 'Abstand zwischen den Kacheln');
  }
  const V = Object.assign({}, H.VIEW, { viewW: 400, H: 216, scale: 1.8 });
  const cc = P.Debug.countingContext();
  P.Art.begin(cc, V);
  // alte Figur ohne Feld: keine Kachel hervorgehoben
  let r = mitschreiben(P, () => M.draw(cc, S, V));
  const k = a.bauKacheln(V);
  const gelbIn = (gelb, t) => gelb.some(([x, y, w]) => x === t.x + 1 && y === t.y + 1 && w === t.w - 2);
  assert.ok(!gelbIn(r.gelb, k[0]) && !gelbIn(r.gelb, k[1]), 'nichts hervorgehoben');
  const tipp = (t) => { M.down({ sx: t.x + 6, sy: t.y + t.h - 6 }); M.up({ sx: t.x + 6, sy: t.y + t.h - 6 }); };
  tipp(k[1]);
  assert.strictEqual(a.entwurf().look.geschlecht, 'm');
  r = mitschreiben(P, () => M.draw(cc, S, V));
  assert.ok(!gelbIn(r.gelb, k[0]) && gelbIn(r.gelb, k[1]), 'Junge hervorgehoben');
  tipp(k[0]);
  assert.strictEqual(a.entwurf().look.geschlecht, 'w');
  r = mitschreiben(P, () => M.draw(cc, S, V));
  assert.ok(gelbIn(r.gelb, k[0]) && !gelbIn(r.gelb, k[1]), 'Mädchen hervorgehoben');
  assert.strictEqual(cc.counts.nan, 0);
});

test('Umschalten: Vorschläge genau nach plan/08 §3 (Frisur nur bei typisch anderer Seite, Bart aus bei w, Stimme)', () => {
  const g = H.game({ packs: [ID, 'verkleiden'] });
  const S = g.S, a = api(g);
  assert.ok(a.oeffneBaukasten(S, null));
  const d = a.entwurf();
  const neu = (stage, hairStyle, beard, pitch, geschlecht) => {
    d.stage = stage;
    d.look.hairStyle = hairStyle;
    d.look.beard = beard;
    d.voice = { pitch };
    if (geschlecht) d.look.geschlecht = geschlecht; else delete d.look.geschlecht;
  };
  // typisch für die andere Seite → Vorschlag; Stimme auf den Standard der Stufe
  for (const st of STUFEN) {
    neu(st, 'long', true, 999);
    assert.ok(kachel(g, 'm').tap(S));
    assert.deepStrictEqual([d.look.geschlecht, d.look.hairStyle, d.look.beard, d.voice.pitch], ['m', 'short', true, STANDARD[st][1]], st);
    neu(st, 'short', true, 999, 'm');
    assert.ok(kachel(g, 'w').tap(S));
    assert.deepStrictEqual([d.look.geschlecht, d.look.hairStyle, d.look.beard, d.voice.pitch], ['w', WFR[st], false, STANDARD[st][0]], st);
  }
  // alle typischen Frisuren der anderen Seite werden ersetzt (auch mit Pack-Präfix)
  for (const fr of ['pigtails', ID + ':bob', ID + ':zopf', ID + ':dutt', 'verkleiden:zoepfe', 'verkleiden:pferdeschwanz', 'verkleiden:prinzessin']) {
    neu('kind', fr, false, 320, 'w');
    kachel(g, 'm').tap(S);
    assert.strictEqual(d.look.hairStyle, 'short', fr);
  }
  for (const fr of ['verkleiden:igel', 'verkleiden:wuschel']) {
    neu('teen', fr, false, 320, 'm');
    kachel(g, 'w').tap(S);
    assert.strictEqual(d.look.hairStyle, 'long', fr);
  }
  // neutrale oder schon passende Frisur bleibt; Bart bleibt beim Jungen
  neu('erwachsen', ID + ':locken', true, 320);
  kachel(g, 'w').tap(S);
  assert.deepStrictEqual([d.look.hairStyle, d.look.beard, d.voice.pitch], [ID + ':locken', false, 235]);
  kachel(g, 'm').tap(S);
  assert.deepStrictEqual([d.look.hairStyle, d.look.beard, d.voice.pitch], [ID + ':locken', false, 150]);
  neu('erwachsen', 'verkleiden:igel', true, 320, 'w');
  kachel(g, 'm').tap(S);
  assert.deepStrictEqual([d.look.hairStyle, d.look.beard], ['verkleiden:igel', true], 'Igel ist schon kurz, Bart bleibt');
  neu('kind', ID + ':bob', false, 320, 'm');
  kachel(g, 'w').tap(S);
  assert.strictEqual(d.look.hairStyle, ID + ':bob', 'Bob ist schon typisch');
  // dieselbe Kachel noch einmal: nichts wird verstellt (eigene Stimme bleibt)
  d.voice = { pitch: 160 };
  kachel(g, 'w').tap(S);
  assert.strictEqual(d.voice.pitch, 160);
  // danach bleibt alles frei änderbar: Bart (Reiter Bart, ab erwachsen, jeder Stil) und lange Haare für den Jungen
  kachel(g, 'm').tap(S);
  d.stage = 'erwachsen';
  const tabs = a.bauTafel(S).tabs, bart = (b) => tabs.find((t) => t.icon === ID + ':bart').items.find((it) => it.id === ID + ':bart_' + b);
  tabs.find((t) => t.icon === ID + ':frisur').items.find((it) => it.id === ID + ':fr_long').tap(S);
  bart('schnurr').tap(S);
  assert.deepStrictEqual([d.look.geschlecht, d.look.hairStyle, d.look.beard], ['m', 'long', 'schnurr']);
  kachel(g, 'w').tap(S);
  bart('kinn').tap(S);
  assert.deepStrictEqual([d.look.geschlecht, d.look.beard], ['w', 'kinn'], 'Bart auch für Frauen wählbar');
  // Stimmen-Kachel zeigt die nächste Tonhöhe (Mann 150 → tief)
  d.voice = { pitch: 150 };
  const stimmen = tabs.find((t) => t.icon === ID + ':mund').items;
  g.PS.Art.begin(g.PS.Debug.countingContext(), H.VIEW);
  const { gelb } = mitschreiben(g.PS, () => stimmen.forEach((it, i) => it.draw(g.PS.Art, i * 50, 0, 48, 44)));
  assert.deepStrictEqual(gelb.map((r) => r[0]), [2 * 50 + 1]);
  assert.strictEqual(a.setzeGeschlecht(d, 'x'), false);
  assert.deepStrictEqual(plain(g.PS.Packs.errors()), []);
});

test('Würfel: erst Mädchen/Junge (etwa 50/50), Frisur zu etwa 80 % typisch, Farben und Outfits aus allen', () => {
  const n = { w: 0, m: 0 }, typ = { w: 0, m: 0 }, rosa = { w: 0, m: 0 }, outfits = { w: new Set(), m: new Set() };
  const TYP = { w: ['long', 'pigtails', 'zoepfe', 'zopf', 'dutt', 'pferdeschwanz', 'prinzessin', 'bob'], m: ['short', 'igel', 'wuschel'] };
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const g = H.game({ packs: [ID, 'verkleiden'], seed });
    for (let i = 0; i < 60; i++) {
      const z = api(g).zufallsFigur(g.S);
      const gs = z.look.geschlecht;
      assert.ok(gs === 'w' || gs === 'm', 'Feld immer gesetzt');
      n[gs]++;
      if (TYP[gs].includes(z.look.hairStyle.split(':').pop())) typ[gs]++;
      if (z.look.hair === '#f49ac1') rosa[gs]++;
      outfits[gs].add(z.look.outfit);
      assert.strictEqual(z.voice.pitch, STANDARD[z.stage][gs === 'w' ? 0 : 1], 'Stimme zum Würfel');
      if (gs === 'w') assert.strictEqual(z.look.beard, false);
    }
  }
  const alle = n.w + n.m;
  assert.ok(n.w / alle > 0.42 && n.w / alle < 0.58, JSON.stringify(n));
  for (const gs of ['w', 'm']) {
    assert.ok(typ[gs] / n[gs] > 0.7 && typ[gs] / n[gs] < 0.9, gs + ': ' + typ[gs] + '/' + n[gs] + ' typisch');
    assert.ok(rosa[gs] > 0, 'rosa Haar gibt es für alle');
  }
  assert.deepStrictEqual([...outfits.w].sort(), [...outfits.m].sort(), 'dieselben Outfits für alle');
  // Würfel im Baukasten setzt das Feld auch beim Umstylen
  const g = H.game({ packs: [ID] });
  const mama = char(g, 'mama');
  delete mama.look.geschlecht;
  api(g).oeffneBaukasten(g.S, mama);
  const V = Object.assign({}, H.VIEW, { viewW: 320, H: 216 });
  g.PS.Art.begin(g.PS.Debug.countingContext(), V);
  g.PS.R.ui.modes[BAU].draw(g.PS.Debug.countingContext(), g.S, V);
  const kh = Math.min(100, Math.max(64, Math.round(216 / 2) - 30));
  g.PS.R.ui.modes[BAU].down({ sx: 102 + 10, sy: 26 + kh - 10 });   // Würfel unten links auf der Vorschaukarte
  assert.ok(['w', 'm'].includes(api(g).entwurf().look.geschlecht));
  assert.strictEqual(api(g).entwurf().stage, 'erwachsen', 'Umstylen behält die Stufe');
});

test('Neue Figur ohne Wahl startet wie der Würfel; Umstylen einer alten Figur ohne Wahl lässt das Feld offen', () => {
  const g = H.game({ packs: [ID] });
  const S = g.S, a = api(g);
  for (let i = 0; i < 6; i++) {
    assert.ok(a.oeffneBaukasten(S, null));
    const d = a.entwurf();
    assert.ok(['w', 'm'].includes(d.look.geschlecht));
    assert.strictEqual(d.voice.pitch, STANDARD[d.stage][d.look.geschlecht === 'w' ? 0 : 1]);
    g.PS.UI.popMode();
  }
  // Häkchen ohne Wahl: die neue Figur zieht mit dem gewürfelten Feld ein
  a.oeffneBaukasten(S, null);
  const gs = a.entwurf().look.geschlecht;
  bauHaken(g);
  const neu = S.chars[S.chars.length - 1];
  assert.strictEqual(neu.look.geschlecht, gs);
  // alte Figur ohne Feld: Haut ändern, Häkchen → bleibt offen
  const papa = char(g, 'papa');
  delete papa.look.geschlecht;
  a.oeffneBaukasten(S, papa);
  assert.strictEqual(a.entwurf().look.geschlecht, undefined);
  a.bauTafel(S).tabs.find((t) => t.icon === ID + ':haut').items[0].tap(S);
  bauHaken(g);
  assert.ok(!('geschlecht' in papa.look), 'offen bleibt offen');
  // jetzt wählen: Junge, kurzes Haar bleibt, Stimme 150; Speichern und Laden behalten es
  a.oeffneBaukasten(S, papa);
  kachel(g, 'm').tap(S);
  bauHaken(g);
  assert.deepStrictEqual([papa.look.geschlecht, papa.look.hairStyle, papa.voice.pitch], ['m', 'short', 150]);
  // Mama (lange Haare) als Junge: kurze Haare vorgeschlagen; zurück zum Mädchen: lang
  const mama = char(g, 'mama');
  delete mama.look.geschlecht;
  a.oeffneBaukasten(S, mama);
  kachel(g, 'm').tap(S);
  kachel(g, 'w').tap(S);
  bauHaken(g);
  assert.deepStrictEqual([mama.look.geschlecht, mama.look.hairStyle, mama.voice.pitch], ['w', 'long', 235]);
  // umstylen anderer Packs ohne Feld lässt das gewählte stehen
  a.umstylen(S, papa, { look: { skin: '#c68a5c', hair: '#c8642e', hairStyle: 'short', outfit: 1 }, voice: { pitch: 160 } });
  assert.strictEqual(papa.look.geschlecht, 'm');
  g.run(5).check().roundtrip();
  const g2 = g.reload();
  assert.strictEqual(g2.PS.Sim.findChar(g2.S, 'papa').look.geschlecht, 'm');
  assert.strictEqual(g2.PS.Sim.findChar(g2.S, neu.id).look.geschlecht, gs);
});

test('Gründen: Mädchen und Junge wählen, die Reihe trägt es ins neue Spiel (auch nach Speichern und Laden)', () => {
  const g = H.game({ packs: [ID] });
  g.S = g.PS.Sim.newState({ familie: 'leer' });
  g.PS.state = g.S;
  const a = api(g), st = a.gruendenSchritte, P = g.PS;
  assert.ok(a.gruenden({ S: g.S }));
  const stand = () => plain(a.gruendenStand());
  // Erwachsenen-Silhouette: neue Figur ist erwachsen, Stimme passt zum gewürfelten Feld
  st.neueFigur(g.S, 'erwachsen');
  assert.strictEqual(P.UI.mode(), BAU);
  let d = a.entwurf();
  assert.strictEqual(d.stage, 'erwachsen');
  assert.strictEqual(d.voice.pitch, d.look.geschlecht === 'w' ? 235 : 150);
  // Reiter Mädchen/Junge gibt es auch hier; Frau wählen
  const V = Object.assign({}, H.VIEW, { viewW: 400, H: 216, scale: 2 });
  d.tab = 1;
  const k = a.bauKacheln(V);
  assert.deepStrictEqual(plain(k.map((r) => r.id)), [ID + ':gs_w', ID + ':gs_m']);
  d.look.hairStyle = 'short';
  d.look.geschlecht = 'm';                                      // gewürfelt war vielleicht schon w: umschalten
  kachel(g, 'w').tap(g.S);
  bauHaken(g);
  assert.strictEqual(P.UI.mode(), GR);
  // Kind als Junge
  st.neueFigur(g.S, 'kind');
  d = a.entwurf();
  d.look.hairStyle = 'pigtails';
  d.look.geschlecht = 'w';
  kachel(g, 'm').tap(g.S);
  bauHaken(g);
  let s = stand();
  assert.deepStrictEqual(s.figuren.map((f) => [f.stage, f.look.geschlecht, f.look.hairStyle]), [['erwachsen', 'w', 'long'], ['kind', 'm', 'short']]);
  // Umstylen in der Reihe behält es; Würfel bringt immer ein Feld mit
  st.umstylenInReihe(g.S, 1);
  assert.strictEqual(a.entwurf().look.geschlecht, 'm');
  kachel(g, 'w').tap(g.S);
  bauHaken(g);
  st.zufallsDazu(g.S);
  s = stand();
  assert.strictEqual(s.figuren[1].look.geschlecht, 'w');
  assert.strictEqual(s.figuren[1].look.hairStyle, 'pigtails');
  assert.ok(['w', 'm'].includes(s.figuren[2].look.geschlecht));
  // die Reihe zeichnet ohne Fehler (Attrappe schreibt mit)
  const { log } = mitschreiben(P, () => P.UI.draw(P.Debug.countingContext(), g.S, V));
  assert.ok(log.filter((e) => e.g).length >= 3, 'Reihe zeichnet die Figuren mit Feld');
  st.weiter(g.S); st.weiter(g.S); st.weiter(g.S);
  const fam = g.S.chars.filter((c) => c.home === 'zuhause');
  assert.deepStrictEqual(plain(fam.map((c) => c.look.geschlecht)), s.figuren.map((f) => f.look.geschlecht));
  assert.strictEqual(fam[0].voice.pitch, 235);
  g.run(5).check().roundtrip();
  const g2 = g.reload();
  assert.deepStrictEqual(plain(g2.S.chars.filter((c) => c.home === 'zuhause').map((c) => c.look.geschlecht)), s.figuren.map((f) => f.look.geschlecht));
  assert.deepStrictEqual(plain(P.Packs.errors()), []);
});

test('Familienwand: Porträts von Mädchen und Frauen mit Wimpern (auch beim Winken), Junge, Mann, Baby und offene ohne', () => {
  const g = H.game({ packs: [ID] });
  const P = g.PS, PR = 'fig.' + ID + ':portraet';
  for (const f of [PR + '.wimpern', PR + '.wimpern.wink.0', PR + '.wimpern.wink.1']) assert.ok(P.Sprites.has(f), f);
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => char(g, id));
  mama.look.geschlecht = 'w'; papa.look.geschlecht = 'm'; delete kind.look.geschlecht;
  const namen = (state) => {
    const d = P.Sprites.draw, out = [];
    P.Sprites.draw = function (ctx, name) { if (String(name).indexOf(PR) === 0) out.push(name); return d.apply(this, arguments); };
    try { g.draw(ID + ':familienwand', { state: state || {} }); } finally { P.Sprites.draw = d; }
    return out;
  };
  assert.deepStrictEqual(namen(), [PR + '.wimpern', PR, PR]);
  kind.look.geschlecht = 'w';
  assert.deepStrictEqual(namen(), [PR + '.wimpern', PR, PR + '.wimpern']);
  P.Life.setStage(g.S, kind, 'baby');
  assert.deepStrictEqual(namen(), [PR + '.wimpern', PR, PR], 'Babys bleiben ohne Wimpern');
  const w = namen({ open: 1 });                                        // winken: Frames des Wimpern-Tags
  assert.ok(/\.wimpern\.wink\.[01]$/.test(w[0]) && /portraet\.wink\.[01]$/.test(w[1]), w.join(' '));
  assert.deepStrictEqual(plain(P.Packs.errors()), []);
});
