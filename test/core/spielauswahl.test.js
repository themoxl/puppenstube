// Spielauswahl (plan/05 §2, §5; Spur S2): Kartenlage für 1–6 Spiele in drei Ansichten, Treffer, „+“-Ablauf mit
// Haken, Startmodus, Pause und gesperrte Welt, HUD-Knopf „Häuser“, Zeichnen mit den Frames ui.spiele.*, Vorschaubild
// in einer Schein-Zeichenfläche. PS.Spiele ist hier eine kleine Attrappe (list/activeId/canCreate/play/playNew/store).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

// logische Ansichten wie PS.Main.resize sie für 1024×768, 1280×800 und ein Handy quer (844×390) rechnet
const VIEWS = {
  '1024x768': { viewW: 352, H: 264, extra: 48, scale: 2.909 },
  '1280x800': { viewW: 379, H: 237, extra: 21, scale: 3.375 },
  '844x390': { viewW: 400, H: 216, extra: 0, scale: 1.8 },
};
const tick = () => new Promise((r) => setImmediate(r));

function spiel(n, opts) {
  opts = opts || {};
  const PS = H.load(opts.packs ? { packs: opts.packs } : undefined);
  PS.U.seed(1);
  PS.state = PS.Sim.newState();
  Object.assign(PS.view, { offX: 0, offY: 0 }, VIEWS[opts.view || '1024x768']);
  PS.UI.reset();
  const calls = [];
  const figuren = PS.state.chars.map((c) => ({ id: c.id, look: c.look, stage: c.stage }));
  const list = [];
  for (let i = 0; i < n; i++) {
    list.push({ id: 's' + i, name: 'Spiel ' + i, bild: null, erstellt: 10 + i, gespielt: 100 - i, tag: 1 + i,
      figuren: figuren.slice(0, 1 + (i % 6)), anzahl: 3, groesse: 1000 });
  }
  const fail = opts.fail;
  PS.Spiele = {
    list: () => list.slice(),
    activeId: () => (list.length ? 's0' : null),
    canCreate: () => list.length < 6,
    play(id) { calls.push(['play', id]); return fail ? Promise.reject(new Error('kaputt')) : Promise.resolve(PS.state); },
    playNew() { calls.push(['playNew']); return Promise.resolve(PS.state); },
    store(S, o) { calls.push(['store', !!(o && o.bild)]); return Promise.resolve(true); },
  };
  return { PS, SA: PS.Spielauswahl, calls, list };
}
const mid = (r) => [r.x + r.w / 2, r.y + r.h / 2];
// ein Finger tippt (down/up sofort); tapUI lässt vorher eine Sekunde vergehen wie ein Kind zwischen zwei bewussten Tipps
const raw = (PS, xy) => { PS.UI.input.down(xy[0], xy[1]); PS.UI.input.up(xy[0], xy[1]); };
const tapUI = (PS, xy) => { PS.UI.update(1); raw(PS, xy); };
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test('Kartenlage: 1–6 Spiele (+ Karte) in drei Ansichten, im Bild, ohne Überlappung, große Tippziele', () => {
  for (const vp of Object.keys(VIEWS)) {
    for (let n = 1; n <= 6; n++) {
      const { SA } = spiel(n, { view: vp });
      assert.ok(SA.open());
      const V = VIEWS[vp], L = SA.layout();
      const k = n < 6 ? n + 1 : 6;
      assert.strictEqual(L.cards.length, k, vp + ' n=' + n);
      assert.strictEqual(L.cards.filter((c) => c.kind === 'neu').length, n < 6 ? 1 : 0, 'keine + Karte bei 6 Spielen');
      assert.strictEqual(L.cards[L.cards.length - 1].kind, n < 6 ? 'neu' : 'spiel', '+ ist die letzte Karte');
      const rows = new Set(L.cards.map((c) => c.y)).size;
      assert.strictEqual(rows, k > 3 ? 2 : 1, vp + ' Reihen bei ' + k);
      for (const c of L.cards) {
        assert.ok(c.x >= 4 && c.y >= 20 && c.x + c.w <= V.viewW - 4 && c.y + c.h <= V.H - 4, vp + ' im Bild: ' + JSON.stringify(c));
        assert.ok(c.w * V.scale >= 48 && c.h * V.scale >= 48, 'Tippziel ≥ 48 CSS-px');
        assert.ok(Math.abs(c.iw / c.ih - 1.6) < 0.05, 'Bild 16:10 wie das Vorschaubild');
        for (const d of L.cards) if (d !== c) assert.ok(!overlap(c, d), 'Karten überlappen nicht');
        assert.ok(!overlap(c, L.back), 'Zurück liegt frei');
      }
      assert.ok(L.back.w * V.scale >= 48 && L.back.h * V.scale >= 48, 'Zurück ≥ 48 CSS-px (auch am Handy)');
    }
  }
});

test('Antippen: anderes Spiel → play(id) und zu; laufendes Spiel → nur zu; Zurück schließt; Fehler → bleibt offen', async () => {
  const { PS, SA, calls } = spiel(3);
  assert.ok(SA.open());
  assert.deepStrictEqual(calls, [], 'ohne Zeichenfläche kein Bild, also kein store');
  let L = SA.layout();
  tapUI(PS, mid(L.cards[1]));
  assert.ok(SA.state().busy);
  assert.deepStrictEqual(calls, [['play', 's1']]);
  await tick();
  assert.ok(!SA.isOpen(), 'nach dem Laden zu');
  SA.open();
  L = SA.layout();
  tapUI(PS, mid(L.cards[0]));                       // s0 läuft gerade
  assert.ok(!SA.isOpen());
  assert.strictEqual(calls.length, 1, 'kein zweites play');
  SA.open();
  tapUI(PS, mid(SA.layout().back));
  assert.ok(!SA.isOpen(), 'Zurück');
  const f = spiel(2, { fail: true });
  f.SA.open();
  tapUI(f.PS, mid(f.SA.layout().cards[1]));
  await tick();
  assert.ok(f.SA.isOpen() && !f.SA.state().busy, 'Fehler beim Laden: Auswahl bleibt');
});

test('Startmodus: kein Zurück, close() ohne force tut nichts, nur eine Karte führt weiter', async () => {
  const { PS, SA, calls } = spiel(2);
  assert.ok(SA.open({ start: true }));
  const L = SA.layout();
  assert.strictEqual(L.back, null);
  assert.ok(!SA.close() && SA.isOpen());
  tapUI(PS, [6 + 12, 3 + 12]);                       // dort wäre Zurück
  tapUI(PS, [2, PS.view.H - 2]);                     // freier Rand
  assert.ok(SA.isOpen());
  tapUI(PS, mid(L.cards[1]));
  await tick();
  assert.deepStrictEqual(calls, [['play', 's1']]);
  assert.ok(!SA.isOpen());
});

test('+ Karte: 1. Tippen hüpft und zeigt den Haken, woanders tippen bricht ab, Haken → playNew', async () => {
  const { PS, SA, calls } = spiel(2);
  SA.open();
  let L = SA.layout();
  const plus = L.cards[2];
  assert.strictEqual(plus.kind, 'neu');
  assert.strictEqual(L.check, null);
  tapUI(PS, mid(plus));
  assert.ok(SA.state().arm);
  L = SA.layout();
  assert.ok(L.check && L.check.x + L.check.w <= PS.view.viewW && L.check.y + L.check.h <= PS.view.H, 'Haken im Bild');
  assert.ok(L.check.w * VIEWS['1024x768'].scale >= 48);
  tapUI(PS, [2, PS.view.H - 2]);                     // woanders (frei): nur abbrechen
  assert.ok(!SA.state().arm && SA.isOpen());
  assert.deepStrictEqual(calls, []);
  tapUI(PS, mid(plus));
  tapUI(PS, mid(plus));                              // noch einmal: bleibt scharf
  assert.ok(SA.state().arm);
  tapUI(PS, mid(SA.layout().check));
  await tick();
  assert.deepStrictEqual(calls, [['playNew']]);
  assert.ok(!SA.isOpen());
});

test('+ Karte führt über PS.Titel.gruenden in „Familie gründen“ (familien-editor), Abbruch öffnet die Auswahl wieder', async () => {
  const { PS, SA, calls } = spiel(1, { packs: ['familien-editor'] });
  let opts = null;
  PS.Spiele.playNew = (o) => { calls.push(['playNew', !!(o && o.gruenden)]); opts = o; return new Promise(() => {}); };
  SA.open();
  const plus = SA.layout().cards[1];
  tapUI(PS, mid(plus));
  tapUI(PS, mid(SA.layout().check));
  await tick();
  assert.deepStrictEqual(calls, [['playNew', true]]);
  assert.ok(!SA.isOpen() && opts.von === 'auswahl', 'Auswahl zu, das Gründen beginnt');
  opts.onCancel();
  assert.ok(SA.isOpen() && !SA.state().titel, 'Abbruch: die Auswahl ist wieder da (ohne Startbildschirm dahinter)');
});

test('Pause und Sperre: solange offen pausiert das Spiel und die Welt bekommt keine Finger; HUD-Knopf öffnet', async () => {
  const { PS, SA } = spiel(3);
  assert.ok(!PS.UI.paused());
  const b = PS.UI.layout().buttons.find((x) => x.id === 'kern:spiele');
  assert.ok(b, 'Häuser-Knopf unten links');
  assert.strictEqual(b.y, PS.view.H - 21);
  assert.ok(b.x < 60, 'links');
  tapUI(PS, [b.x + 8, b.y + 8]);
  assert.ok(SA.isOpen() && PS.UI.paused());
  const c = PS.state.chars[0];
  const box = PS.Art.charBox(c);
  PS.state.selectedId = null;
  const sx = (box.x0 + box.x1) / 2 - PS.view.camX, sy = (box.y0 + box.y1) / 2 + (PS.view.extra || 0);
  tapUI(PS, [sx, sy]);                               // trifft höchstens eine Karte
  await tick();
  assert.strictEqual(PS.state.selectedId, null, 'Figur hinter der Auswahl wird nicht gewählt');
  SA.close();
  assert.ok(!PS.UI.paused());
  // ohne Spiele (oder ohne PS.Spiele) kein Knopf
  delete PS.Spiele;
  assert.ok(!PS.UI.layout().buttons.some((x) => x.id === 'kern:spiele'));
  assert.ok(!SA.open());
});

test('Zeichnen: Frames ui.spiele.*, Köpfe der Familie, Name, keine NaN, ohne Zufall', () => {
  const { PS, SA } = spiel(5, { view: '844x390' });
  SA.open();
  const cc = PS.Debug.countingContext({ sprites: true });
  const before = PS.U.rngCalls();
  PS.Art.begin(cc, PS.view);
  PS.UI.draw(cc, PS.state, PS.view);
  assert.strictEqual(cc.counts.nan, 0);
  assert.strictEqual(PS.U.rngCalls(), before, 'Zeichnen zieht keinen Zufall');
  const used = new Set(cc.sprites.map((n) => n.replace(/#\d+$/, '')));   // 9-Slice-Teile heißen name#i
  for (const f of ['ui.spiele.karte', 'ui.spiele.karte.aktiv', 'ui.spiele.plus', 'ui.spiele.haus', 'ui.spiele.zurueck', 'ui.spiele.haeuser']) {
    assert.ok(used.has(f), 'Frame ' + f + ' gezeichnet');
  }
  const nHeads = [0, 1, 2, 3, 4].reduce((a, i) => a + Math.min(PS.state.chars.length, 1 + i), 0);
  assert.strictEqual(cc.sprites.filter((n) => /^fig\.kopf\./.test(n)).length, nHeads, 'ein Kopf je Figur');
  assert.strictEqual(cc.counts.other.fillText, 5, 'Name je Spiel');
  SA.update(1);
  SA.tap(...mid(SA.layout().cards[5]));
  const c2 = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(c2, PS.view);
  PS.UI.draw(c2, PS.state, PS.view);
  assert.ok(c2.sprites.includes('ui.spiele.haken'), 'Haken nach dem 1. Tippen');
});

test('Vorschaubild: dataURL aus einer Schein-Zeichenfläche, bei Tag, ohne HUD, Zustand und Ansicht unberührt', () => {
  const { PS, SA, calls } = spiel(2);
  assert.strictEqual(SA.snapshot(PS.state), null, 'unter Node ohne Zeichenfläche: null');
  const made = [];
  SA.setFactory((w, h) => {
    const ctx = PS.Debug.countingContext({ sprites: true });
    const c = { width: w, height: h, getContext: () => ctx, toDataURL: (t) => (t === 'image/webp' ? 'data:image/png;base64,AAAA' : 'data:image/png;base64,BBBB'), ctx };
    made.push(c);
    return c;
  });
  PS.state.clock = 0.85;                             // Nacht
  const cam = PS.view.camX, loc = PS.view.loc, g0 = PS.Art.g(), dump = PS.Debug.dump(PS.state);
  const t0 = process.hrtime.bigint();
  const url = SA.snapshot(PS.state);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.strictEqual(url, 'data:image/png;base64,BBBB', 'ohne WebP: PNG');
  assert.strictEqual(PS.state.clock, 0.85, 'Uhr zurück');
  assert.strictEqual(PS.Debug.dump(PS.state), dump, 'Zustand unberührt');
  assert.strictEqual(PS.view.camX, cam);
  assert.strictEqual(PS.view.loc, loc);
  assert.strictEqual(PS.Art.g(), g0, 'Zeichenkontext zurück');
  const big = made.find((c) => c.width > 240), small = made.find((c) => c.width === 240 && c.height === 150);
  assert.ok(big && small, 'große Fläche und 240×150');
  assert.ok(big.ctx.counts.drawImage + big.ctx.counts.fillRect > 20, 'Zuhause gezeichnet');
  assert.ok(!big.ctx.sprites.some((n) => /^ui\./.test(n)), 'ohne HUD');
  assert.strictEqual(small.ctx.counts.drawImage, 1, 'einmal verkleinert');
  assert.ok(ms < 200, 'schnell genug unter Node (' + ms.toFixed(1) + ' ms)');
  // beim Öffnen im Spiel: frisches Bild an store
  SA.open();
  assert.deepStrictEqual(calls, [['store', true]]);
  SA.setFactory(null);
});

test('Doppeltipp auf den Häuser-Knopf: der zweite Tipp trifft keine Karte (0,4 s Ruhe nach dem Öffnen)', async () => {
  for (const vp of ['1280x800', '844x390']) {
    for (const n of [4, 6]) {
      const { PS, SA, calls } = spiel(n, { view: vp });
      const b = PS.UI.layout().buttons.find((x) => x.id === 'kern:spiele');
      raw(PS, [b.x + 8, b.y + 8]);                 // erster Tipp öffnet
      assert.ok(SA.isOpen(), vp);
      PS.UI.update(0.08);                          // 80 ms später derselbe Finger
      raw(PS, [b.x + 8, b.y + 8]);
      for (const c of SA.layout().cards) raw(PS, mid(c));
      raw(PS, mid(SA.layout().back));
      assert.ok(SA.isOpen() && !SA.state().arm, vp + ' n=' + n + ': nichts gewechselt, nichts geschlossen');
      assert.deepStrictEqual(calls, []);
      PS.UI.update(0.4);
      raw(PS, mid(SA.layout().cards[1]));
      await tick();
      assert.deepStrictEqual(calls, [['play', 's1']], 'danach wirkt der Tipp');
    }
  }
});

test('Doppeltipp auf „+“: der Haken wirkt erst nach 0,4 s; bei scharfem „+“ wirken Zurück und Karten sofort', async () => {
  for (const vp of Object.keys(VIEWS)) {
    const { PS, SA, calls } = spiel(2, { view: vp });
    SA.open();
    const plus = SA.layout().cards[2];
    tapUI(PS, mid(plus));
    const chk = SA.layout().check;
    assert.ok(chk.w * VIEWS[vp].scale >= 48 && chk.h * VIEWS[vp].scale >= 48, vp + ': Haken ≥ 48 CSS-px');
    PS.UI.update(0.12);
    raw(PS, mid(chk));
    raw(PS, [chk.x + 2, chk.y + 2]);
    raw(PS, mid(plus));
    assert.ok(SA.state().arm && SA.isOpen(), vp + ': bleibt scharf');
    assert.deepStrictEqual(calls, [], vp + ': kein neues Spiel durch den Doppeltipp');
    PS.UI.update(0.4);
    raw(PS, mid(chk));
    await tick();
    assert.deepStrictEqual(calls, [['playNew']], vp);
  }
  // scharf + anderes Spiel: wechselt sofort; scharf + Zurück: schließt sofort
  let r = spiel(3);
  r.SA.open();
  tapUI(r.PS, mid(r.SA.layout().cards[3]));
  assert.ok(r.SA.state().arm);
  tapUI(r.PS, mid(r.SA.layout().cards[2]));
  await tick();
  assert.deepStrictEqual(r.calls, [['play', 's2']]);
  r = spiel(3);
  r.SA.open();
  tapUI(r.PS, mid(r.SA.layout().cards[3]));
  tapUI(r.PS, mid(r.SA.layout().back));
  assert.ok(!r.SA.isOpen(), 'Zurück wirkt beim ersten Tipp');
});

test('Farbband: jede Karte trägt die Farbe ihres Spiels; nach dem Wechsel blendet das Spiel auf', async () => {
  const { PS, SA, list } = spiel(4);
  list.forEach((m, i) => { m.farbe = 5 - i; });
  SA.open();
  const cols = SA.layout().cards.filter((c) => c.m).map((c) => SA.farbe(c.m));
  assert.strictEqual(new Set(cols).size, 4, 'vier Farben');
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, PS.view);
  PS.UI.draw(cc, PS.state, PS.view);
  assert.strictEqual(cc.counts.nan, 0);
  tapUI(PS, mid(SA.layout().cards[2]));
  await tick();
  assert.ok(!SA.isOpen() && PS.view.fade && PS.view.fade.done, 'Aufblenden');
  PS.UI.update(0.3);
  assert.strictEqual(PS.view.fade, null, 'nach einer Viertelsekunde vorbei');
});
