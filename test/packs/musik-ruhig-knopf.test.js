// Tests für den Musik-Knopf des Packs musik-ruhig (Note oben rechts, Bildtafel ohne Text): Musik aus, nächstes Stück,
// je Stück ein Bild, Radio, Vogelstimmen (natur), Lautstärke in drei Stufen. Dieselben Einstellungen wie im Elternmenü,
// ein gewähltes Stück spielt gleich und einmal, danach der gewohnte Plan; nie Radio und ruhige Musik zugleich.
// Kein echter Ton: Logik mit künstlicher Zeit, der Ton-Teil gegen einen Schein-Audio-Kontext.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'musik-ruhig';
const SEQ = ID + ':music_step';
const KNOPF = ID + ':knopf', TAFEL = ID + ':tafel';
const plain = (x) => JSON.parse(JSON.stringify(x));
const STUECKE = ['morgen', 'mittag', 'garten', 'regentag', 'abend', 'titel', 'schlaflied', 'mond', 'sternlein', 'gutenacht'];

function spiel(packs, seed) {
  const g = H.game({ packs: packs || [ID, 'natur'], seed: seed || 1 });
  const PS = g.PS, api = PS.Packs.api(ID), def = PS.Packs.def(ID);
  const ev = [];
  PS.on(ID + ':stueck', (e) => ev.push({ id: e.id, gewaehlt: e.gewaehlt }));
  api._seed(7);
  const um = (h, m) => { g.S.clock = PS.Cal.at(g.S, h, m || 0); };
  // echte Zeit vergehen lassen (Spieluhr steht): tick in 0,1-s-Schritten, tickSlow je Sekunde
  const lauf = (sek, beiJedem) => {
    for (let i = 0, n = Math.round(sek / 0.1); i < n; i++) {
      def.tick(g.S, 0.1, 0.1);
      if (i % 10 === 9) def.tickSlow(g.S);
      if (beiJedem) beiJedem(api.zustand());
    }
  };
  const knopf = () => PS.R.ui.buttons.find((b) => b.id === KNOPF);
  const kacheln = () => api.tafel().tabs[0].items;
  const kachel = (name) => kacheln().find((it) => it.id === ID + ':' + name);
  const radios = () => g.S.objects.filter((o) => PS.World.hasTag(o, 'radio'));
  const radioLaeuft = () => PS.audio.loops().includes('radio');
  return { g, PS, S: g.S, api, def, ev, um, lauf, knopf, kacheln, kachel, radios, radioLaeuft };
}

// Kachel in einen Zähl-Kontext zeichnen: Bildnamen, Rechtecke, kein NaN, kein Spielzufall
function zeichne(sp, it) {
  const { PS } = sp;
  const cc = PS.Debug.countingContext({ sprites: true });
  const r0 = PS.U.rngCalls();
  PS.Art.begin(cc, H.VIEW);
  it.draw(PS.Art, 10, 10, 48, 44);
  return { nan: cc.counts.nan, rng: PS.U.rngCalls() - r0, rects: cc.counts.fillRect, bilder: cc.sprites || [] };
}

test('Knopf: Note oben rechts nach der Kamera (eigenes HD-Symbol), Eltern können ihn ausblenden; mit allen Packs ohne Fehler', () => {
  const sp = spiel([ID, 'album']);
  const { PS } = sp;
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.id + ': ' + e.msg), []);
  const b = sp.knopf();
  assert.ok(b && b.slot === 'oben-rechts' && b.order > 30, JSON.stringify(b));
  assert.ok(PS.R.icons[b.icon], 'Symbol registriert');
  assert.ok(PS.Sprites.has('icon.' + b.icon), 'HD-Symbol');
  const s = PS.Sprites.size('icon.' + b.icon);
  assert.deepStrictEqual(plain(s && [s.w, s.h]), [14, 14], 'Symbol 14×14 HD (7×7 logisch)');
  const lay = () => PS.UI.layout().buttons;
  const k = lay().find((x) => x.id === KNOPF), kam = lay().find((x) => x.id === 'album:kamera');
  assert.ok(k && kam && k.y === 4 && k.x === kam.x - 20, 'nach der Kamera: ' + JSON.stringify(plain(lay())));
  PS.Settings.set(ID, 'knopf', false);
  assert.ok(!lay().some((x) => x.id === KNOPF), 'ausgeblendet');
  assert.ok(lay().some((x) => x.id === 'album:kamera'));
  PS.Settings.set(ID, 'knopf', true);
  // alle Packs: Platz erlaubt, höchstens 5 Kinder-Knöpfe
  const all = H.game({ packs: 'all', seed: 2 });
  assert.deepStrictEqual(Array.from(all.PS.Packs.errors(), (e) => e.id + ': ' + e.msg).filter((m) => m.indexOf(ID) === 0), []);
  assert.ok(all.PS.R.ui.buttons.some((x) => x.id === KNOPF));
  assert.ok(all.PS.R.ui.buttons.length <= all.PS.LIMITS.buttons);
});

test('Bildtafel: Knopf öffnet und schließt sie; aus, weiter, 10 Stücke, Radio, Vogel, Lautstärke; jede Kachel ein HD-Bild', () => {
  const sp = spiel();
  const { PS, S } = sp;
  sp.knopf().press(S);
  assert.ok(PS.UI.panel.isOpen(TAFEL));
  assert.strictEqual(sp.knopf().active(S), true, 'Knopf leuchtet, solange die Tafel offen ist');
  const ids = plain(sp.kacheln().map((it) => it.id.slice(ID.length + 1)));
  assert.deepStrictEqual(ids, ['aus', 'weiter'].concat(STUECKE, ['radio', 'vogel', 'laut']));
  assert.deepStrictEqual(plain(sp.api.reihe()), STUECKE);
  const spec = sp.api.tafel();
  assert.ok(spec.stay && spec.rows === 2 && spec.pack === ID && spec.tabs.length === 1 && PS.R.icons[spec.tabs[0].icon]);
  // jede Kachel zeichnet genau ein Bild ihres Packs (auch die Zustände: an/aus, 1–3 Balken)
  const bilder = new Set();
  const alle = () => { for (const it of sp.kacheln()) { const r = zeichne(sp, it); assert.strictEqual(r.nan + r.rng, 0, it.id); r.bilder.forEach((n) => bilder.add(n)); } };
  alle();
  sp.api.lauter(); sp.api.lauter(); sp.api.vogel(); sp.api.radio(S);
  alle();
  const soll = ['aus', 'weiter', 'radio', 'radio.an', 'vogel', 'vogel.aus', 'laut.1', 'laut.3'].concat(STUECKE.map((x) => 'stueck.' + x));
  for (const n of soll) assert.ok(bilder.has('ui.' + ID + ':' + n), n + ' fehlt: ' + [...bilder].join(', '));
  for (const n of soll.concat(['laut.2'])) {
    const f = PS.Sprites.size('ui.' + ID + ':' + n);
    assert.deepStrictEqual(plain(f && [f.w, f.h]), [80, 72], n + ': 80×72 HD (40×36 in der Kachel 48×44)');
  }
  sp.knopf().press(S);
  assert.ok(!PS.UI.panel.isOpen(TAFEL), 'zweites Tippen schließt');
  // ohne natur keine Vogel-Kachel
  const ohne = spiel([ID]);
  assert.ok(!ohne.kacheln().some((it) => /:vogel$/.test(it.id)));
  assert.strictEqual(ohne.api.vogel(), false);
});

test('Stück wählen: spielt sofort, einmal; danach Stille und der gewohnte Plan; die Kachel ist gelb umrandet', () => {
  const sp = spiel();
  const { api, S } = sp;
  sp.um(10);
  sp.lauf(5);
  assert.strictEqual(api.zustand().spielt, null, 'noch nichts (erstes Stück erst nach 20–40 s)');
  const t0 = api.zustand().t;
  const ohne = zeichne(sp, sp.kachel('regentag')).rects;
  assert.strictEqual(sp.kachel('regentag').tap(S), true);
  assert.strictEqual(api.zustand().spielt, 'regentag');
  assert.strictEqual(api.zustand().gewaehlt, true);
  assert.deepStrictEqual(sp.ev.pop(), { id: 'regentag', gewaehlt: true });
  assert.strictEqual(zeichne(sp, sp.kachel('regentag')).rects, ohne + 4, 'gelber Rahmen');
  assert.strictEqual(zeichne(sp, sp.kachel('mond')).rects, ohne, 'andere Stücke ohne Rahmen');
  // läuft schon: noch einmal tippen beginnt nicht neu
  const n = sp.ev.length;
  sp.api.waehlen(S, 'regentag');
  assert.strictEqual(sp.ev.length, n);
  // Ende → 60–180 s still → ein Stück nach Plan (nicht gewählt)
  let ende = null, naechstes = null;
  sp.lauf(400, (z) => {
    if (ende == null && !z.spielt) ende = z.t;
    if (ende != null && naechstes == null && z.spielt) naechstes = { t: z.t, id: z.spielt, gewaehlt: z.gewaehlt };
  });
  const dauer = api.stueck('regentag').dauer;
  assert.ok(ende - t0 >= dauer - 1 && ende - t0 <= dauer + 5, 'einmal gespielt (' + (ende - t0).toFixed(1) + ' s, Stück ' + dauer.toFixed(1) + ' s)');
  assert.ok(naechstes && naechstes.t - ende >= 59.9 && naechstes.t - ende <= 180.5, 'Stille ' + JSON.stringify(naechstes));
  assert.strictEqual(naechstes.gewaehlt, false);
  assert.notStrictEqual(naechstes.id, 'regentag');
});

test('Stück wechseln: nie zwei Stücke zugleich; das Radio geht aus, wenn das Kind ein Stück wählt', () => {
  const sp = spiel();
  const { api, S, PS } = sp;
  sp.um(10);
  api.waehlen(S, 'morgen');
  sp.lauf(3);
  api.waehlen(S, 'garten');
  assert.strictEqual(api.zustand().spielt, 'garten');
  assert.strictEqual(api.zustand().letzte, 'morgen');
  // Radio (über das Radio im Haus) an → wählt das Kind ein Stück, geht es aus
  const radio = sp.radios()[0];
  assert.ok(radio, 'Radio im Grundhaus');
  PS.Sim.Cmd.tapObj(S, radio);
  assert.ok(radio.state.on && sp.radioLaeuft());
  sp.lauf(1);
  assert.strictEqual(api.zustand().spielt, null, 'Radio verdrängt die ruhige Musik');
  api.waehlen(S, 'mond');
  assert.ok(!radio.state.on && !sp.radioLaeuft(), 'Radio aus');
  assert.strictEqual(api.zustand().spielt, 'mond');
  let zugleich = 0;
  sp.lauf(60, (z) => { if (z.spielt && sp.radioLaeuft()) zugleich++; });
  assert.strictEqual(zugleich, 0);
});

test('Pfeil: das nächste Stück der Reihe, reihum durch alle; ohne Vorgänger eins nach Tageszeit', () => {
  const sp = spiel();
  const { api, S } = sp;
  sp.um(7, 30);
  assert.strictEqual(sp.kachel('weiter').tap(S), true);
  const erst = api.zustand().spielt;
  assert.ok(['morgen', 'mittag', 'garten', 'regentag', 'abend'].includes(erst), erst);
  const folge = [erst];
  for (let i = 0; i < STUECKE.length; i++) { sp.lauf(0.5); api.weiter(S); folge.push(api.zustand().spielt); }
  const i0 = STUECKE.indexOf(erst);
  for (let i = 1; i < folge.length; i++) assert.strictEqual(folge[i], STUECKE[(i0 + i) % STUECKE.length], JSON.stringify(folge));
  assert.strictEqual(new Set(folge).size, STUECKE.length, 'alle Stücke');
  assert.ok(sp.ev.every((e) => e.gewaehlt));
});

test('Musik aus: ruhige Musik und Radio aus, Vögel bleiben; gleiche Einstellung wie im Elternmenü; ein Stück schaltet wieder an', () => {
  const sp = spiel();
  const { api, S, PS } = sp;
  sp.um(10);
  sp.lauf(45);
  assert.ok(api.zustand().spielt, 'spielt nach Plan');
  PS.Sim.Cmd.tapObj(S, sp.radios()[0]);
  assert.strictEqual(sp.kachel('aus').tap(S), true);
  assert.strictEqual(api.zustand().spielt, null);
  assert.ok(!sp.radioLaeuft(), 'Radio aus');
  assert.strictEqual(PS.Settings.get(ID, 'an'), false);
  assert.strictEqual(PS.Eltern.setting(ID, 'an'), false, 'Elternmenü zeigt dasselbe');
  assert.strictEqual(PS.Settings.get('natur', 'an'), true, 'Vogelstimmen bleiben');
  assert.strictEqual(zeichne(sp, sp.kachel('aus')).rects, zeichne(sp, sp.kachel('weiter')).rects + 4, 'aus ist gelb umrandet');
  sp.lauf(900);
  assert.strictEqual(api.zustand().spielt, null, '15 min still');
  assert.strictEqual(api.zustand().grund, 'aus');
  assert.strictEqual(api.titel(true), false, 'auch keine Titelmusik');
  // ein Stück wählen schaltet die Musik wieder an (umkehrbar)
  api.waehlen(S, 'sternlein');
  assert.strictEqual(PS.Settings.get(ID, 'an'), true);
  assert.strictEqual(api.zustand().spielt, 'sternlein');
  // die Eltern schalten aus: der Plan hält sich daran
  PS.Eltern.set(ID, 'an', false);
  sp.lauf(1);
  assert.strictEqual(api.zustand().spielt, null);
});

test('Radio-Kachel: schaltet das Radio im Haus ein und aus (ohne es zu suchen); die ruhige Musik weicht; ohne Radio wackelt sie', () => {
  const sp = spiel();
  const { api, S, PS } = sp;
  sp.um(10);
  api.waehlen(S, 'abend');
  sp.S._viewLoc = 'ort-ohne-radio';                // angezeigt wird ein Ort ohne Radio: die Kachel nimmt das im Haus
  assert.strictEqual(sp.kachel('radio').tap(S), true);
  const radio = sp.radios()[0];
  assert.ok(radio.state.on && sp.radioLaeuft(), 'Radio an');
  assert.strictEqual(api.zustand().spielt, null, 'ruhige Musik blendet aus');
  assert.ok(zeichne(sp, sp.kachel('radio')).bilder.includes('ui.' + ID + ':radio.an'));
  let zugleich = 0;
  sp.lauf(300, (z) => { if (z.spielt) zugleich++; });
  assert.strictEqual(zugleich, 0, 'solange das Radio läuft, keine ruhige Musik');
  assert.strictEqual(sp.kachel('radio').tap(S), true);
  assert.ok(!radio.state.on && !sp.radioLaeuft(), 'Radio wieder aus');
  // kein Radio in der Welt (in der Kiste): Kachel blass, Tippen wackelt
  for (const o of sp.radios()) PS.World.removeObject(S, o.id);
  assert.strictEqual(sp.kachel('radio').dim(S), true);
  assert.strictEqual(sp.kachel('radio').tap(S), false);
  assert.ok(!sp.radioLaeuft());
});

test('Vogel-Kachel: Vogelstimmen (natur) an/aus, wie der Elternschalter; das Bild zeigt den Zustand', () => {
  const sp = spiel();
  const { PS, S } = sp;
  const nat = PS.Packs.api('natur');
  const amb = () => PS.filter('ambient', null, { S, loc: 'zuhause', mode: 'day' });
  if (nat.hatFilter) assert.strictEqual(amb(), nat.AMB.garten);
  assert.strictEqual(sp.kachel('vogel').tap(S), true);
  assert.strictEqual(PS.Settings.get('natur', 'an'), false);
  assert.strictEqual(PS.Eltern.setting('natur', 'an'), false);
  if (nat.hatFilter) assert.strictEqual(amb(), nat.AMB.still, 'Vögel still');
  assert.ok(zeichne(sp, sp.kachel('vogel')).bilder.includes('ui.' + ID + ':vogel.aus'));
  assert.strictEqual(PS.Settings.get(ID, 'an'), true, 'die Musik bleibt');
  sp.kachel('vogel').tap(S);
  assert.strictEqual(PS.Settings.get('natur', 'an'), true);
  assert.ok(zeichne(sp, sp.kachel('vogel')).bilder.includes('ui.' + ID + ':vogel'));
});

// hd-7: eine Musik-Lautstärke. Die Balken des Knopfs sind kern.tonMusik (50/75/100 %), dieselbe Einstellung wie „Musik“ im
// Elternmenü; der Kern regelt damit den Musik-Bus (Stück, Titelmusik, Radio), das Stück selbst spielt fest mit laut.
test('Lautstärke: reihum leise → mittel → laut → leise (1–3 Balken) = kern.tonMusik 50/75/100 %, wie im Elternmenü; laut bleibt unter dem Radio', () => {
  const sp = spiel();
  const { api, S, PS, def } = sp;
  const T = def.tune;
  assert.ok(T.leise < T.mittel && T.mittel < T.laut, 'drei Stufen');
  // mittel liegt gemessen 2–4 dB unter dem Radio: laut höchstens 1,5 dB über mittel
  assert.ok(20 * Math.log10(T.laut / T.mittel) <= 1.5, 'laut ' + T.laut);
  // Vorgabe 50 %: so laut wie früher „leise“ (höchstens 1 dB leiser); 75 % höchstens 1,5 dB unter dem früheren mittel
  assert.ok(Math.abs(20 * Math.log10((T.laut * 0.5) / T.leise)) <= 1, 'Vorgabe wie leise');
  assert.ok(20 * Math.log10(T.mittel / (T.laut * 0.75)) <= 1.5, '75 % wie mittel');
  sp.um(10);
  api.waehlen(S, 'garten');
  sp.lauf(1);
  assert.strictEqual(api.zustand().vol, T.laut, 'das Stück spielt fest auf dem Musik-Bus');
  assert.strictEqual(PS.Settings.get('kern', 'tonMusik'), '50');
  const bild = () => zeichne(sp, sp.kachel('laut')).bilder.find((n) => n.indexOf('laut.') > 0);
  assert.strictEqual(bild(), 'ui.' + ID + ':laut.1');
  for (const [stufe, n, pz] of [['mittel', 2, '75'], ['laut', 3, '100'], ['leise', 1, '50']]) {
    assert.strictEqual(sp.kachel('laut').tap(S), true);
    assert.strictEqual(PS.Settings.get('kern', 'tonMusik'), pz);
    assert.strictEqual(PS.Eltern.setting('kern', 'tonMusik'), pz, 'dieselbe Einstellung wie im Elternmenü');
    assert.strictEqual(api.zustand().stufe, stufe);
    assert.strictEqual(PS.audio.applyVolumes().music, Number(pz) / 100, 'gilt gleich: ' + stufe);
    assert.strictEqual(api.zustand().vol, T.laut, 'keine zweite Abschwächung');
    assert.strictEqual(bild(), 'ui.' + ID + ':laut.' + n);
  }
  // die Eltern stellen „Musik“ um: die Balken folgen; aus „Aus“ (oder 25 %) macht der Knopf zuerst Leise
  assert.ok(PS.Eltern.set('kern', 'tonMusik', '100'));
  assert.strictEqual(api.zustand().stufe, 'laut');
  assert.strictEqual(bild(), 'ui.' + ID + ':laut.3');
  PS.Eltern.set('kern', 'tonMusik', '0');
  assert.strictEqual(PS.audio.applyVolumes().music, 0);
  assert.strictEqual(api.lauter(), 'leise');
  assert.strictEqual(PS.Settings.get('kern', 'tonMusik'), '50');
  assert.ok(!PS.Eltern.model().settings.some((x) => x.pack === ID && x.key === 'laut'), 'keine eigene Lautstärke im Elternmenü');
});

test('Lautstärke aus hd-6 (musik-ruhig.laut) wird einmal in kern.tonMusik übernommen, eine eigene Wahl der Eltern bleibt', () => {
  for (const [alt, vorher, soll] of [['mittel', null, '75'], ['laut', null, '100'], ['leise', null, '50'], ['laut', '25', '25']]) {
    const sp = spiel();
    const { PS, def, S } = sp;
    PS.Settings.set(ID, 'laut', alt);
    if (vorher) PS.Settings.set('kern', 'tonMusik', vorher);
    def.tick(S, 0.1, 0.1);
    assert.strictEqual(PS.Settings.get('kern', 'tonMusik'), soll, alt + ' / ' + vorher);
    if (alt !== 'leise') assert.strictEqual(PS.Settings.get(ID, 'laut'), 'kern', 'nur einmal');
  }
});

test('Wahl wartet, solange es nicht darf (Ton aus, Eiswagen), und kommt dann gleich; nachts spielt die Wahl einmal', () => {
  const sp = spiel();
  const { api, S, PS } = sp;
  sp.um(10);
  PS.audio.setMuted(true);
  api.waehlen(S, 'mittag');
  sp.lauf(5);
  assert.strictEqual(api.zustand().spielt, null);
  assert.strictEqual(api.zustand().wunsch, 'mittag');
  assert.strictEqual(zeichne(sp, sp.kachel('mittag')).rects, zeichne(sp, sp.kachel('morgen')).rects + 4, 'die Wahl ist markiert');
  PS.audio.setMuted(false);
  sp.lauf(0.3);
  assert.strictEqual(api.zustand().spielt, 'mittag', 'gleich, ohne 10–25 s Pause');
  assert.strictEqual(api.zustand().wunsch, null);
  // Eiswagen: die Wahl wartet, dann gleich
  PS.emit('eiswagen:kommt', { S });
  api.waehlen(S, 'garten');
  sp.lauf(5);
  assert.strictEqual(api.zustand().grund, 'eiswagen');
  assert.strictEqual(api.zustand().wunsch, 'garten');
  PS.emit('eiswagen:geht', { S });
  sp.lauf(6);
  assert.strictEqual(api.zustand().spielt, 'garten');
  // Nacht: nach dem Schlaflied still; die Wahl des Kindes spielt einmal, danach wieder still bis zum Morgen
  const n = spiel();
  n.um(19, 40);
  n.api._seed(3);
  n.lauf(300);
  assert.strictEqual(n.api.zustand().grund, 'nacht');
  n.api.waehlen(n.S, 'sternlein');
  assert.strictEqual(n.api.zustand().spielt, 'sternlein');
  let spielte = 0;
  n.lauf(400, (z) => { if (z.spielt) spielte++; });
  assert.ok(spielte > 0 && n.api.zustand().spielt === null && n.api.zustand().grund === 'nacht', JSON.stringify(n.api.zustand()));
});

test('über die Bedienung: Knopf antippen, Kachel antippen → das Stück spielt, die Tafel bleibt offen; Titelmusik nimmt keine Wahl an', () => {
  const sp = spiel([ID, 'natur', 'album']);
  const { PS, api, S } = sp;
  sp.um(10);
  const tap = (x, y) => { PS.UI.input.down(x, y); PS.UI.input.up(x, y); };
  const k = PS.UI.layout().buttons.find((b) => b.id === KNOPF);
  tap(k.x + 8, k.y + 8);
  assert.ok(PS.UI.panel.isOpen(TAFEL));
  PS.UI.update(0.5);                                      // Doppeltipp-Ruhe der Tafel
  const p = PS.UI.layout().panel, per = p.cols;
  const i = 2 + STUECKE.indexOf('schlaflied');
  const x = p.tilesX + (i % per) * 50 + 24, y = p.tileY + Math.floor(i / per) * 46 + 22;
  tap(x, y);
  assert.strictEqual(api.zustand().spielt, 'schlaflied');
  assert.ok(PS.UI.panel.isOpen(TAFEL), 'bleibt offen zum Weiterprobieren');
  assert.strictEqual(S.selectedId, null, 'nichts geht an die Welt');
  tap(k.x + 8, k.y + 8);
  assert.ok(!PS.UI.panel.isOpen(TAFEL));
  // Startbildschirm: die Titelmusik läuft, eine Wahl gilt nicht
  api.titel(true);
  assert.strictEqual(api.waehlen(S, 'mond'), false);
  assert.strictEqual(api.zustand().spielt, 'titel');
  api.titel(false);
});

// ---------------------------------------------------------------------------
// Ton-Teil gegen einen Schein-Audio-Kontext (wie musik-ruhig.test.js): kurzer Übergang beim Wechsel, Lautstärke sanft
function scheinKontext() {
  const log = { osc: [], gains: [] };
  const param = (v) => {
    const p = { value: v, ev: [] };
    for (const k of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'cancelScheduledValues', 'setTargetAtTime']) {
      p[k] = (a, b) => { p.ev.push([k, a, b]); if (k !== 'cancelScheduledValues') p.value = a; return p; };
    }
    return p;
  };
  const node = (extra) => Object.assign({ connect() {}, disconnect() {} }, extra);
  const c = {
    currentTime: 0, sampleRate: 22050, state: 'running',
    createGain() { const g = node({ gain: param(1) }); log.gains.push(g); return g; },
    createOscillator() { const o = node({ type: 'sine', frequency: param(440), start(t) { o.at = t; log.osc.push(o); }, stop() {} }); return o; },
    createBiquadFilter: () => node({ type: 'lowpass', frequency: param(350), Q: param(1) }),
    createConvolver: () => node({ buffer: null }),
    createBuffer: (ch, n) => ({ getChannelData: () => new Float32Array(n) }),
    createBufferSource: () => node({ start() {}, stop() {} }),
  };
  return { c, log };
}

test('Ton-Schritt: Wechsel mit 0,3 s Übergang (nie hart, nie doppelt), „aus“ blendet in 1 s aus, Lautstärke gleitet', () => {
  const sp = spiel();
  const { api, S, PS, def } = sp;
  const { c, log } = scheinKontext();
  const step = def.sounds[SEQ], A = PS.audio.synth, dest = { connect() {} };
  PS.hooks.sfx = (n) => { if (n === SEQ) step(A, c, dest, c.currentTime + 0.005, 1, 1); };
  const lauf = (sek) => { for (let i = 0; i < sek * 10; i++) { c.currentTime += 0.1; def.tick(S, 0.1, 0.1); } };
  sp.um(10);
  api.waehlen(S, 'morgen');
  lauf(5);
  const g = log.gains[0].gain;
  const ramps = () => g.ev.filter((e) => e[0] === 'linearRampToValueAtTime');
  // Wechsel: erst 0,3 s leiser, dann neu einblenden
  const n0 = g.ev.length, t0 = c.currentTime;
  api.waehlen(S, 'garten');
  const neu = g.ev.slice(n0).filter((e) => e[0] === 'linearRampToValueAtTime');
  assert.ok(neu.some((e) => e[1] <= 0.0001 && e[2] <= t0 + 0.31), 'kurz leiser: ' + JSON.stringify(neu));
  assert.ok(neu.some((e) => e[1] >= 0.2 && e[2] >= t0 + 2.5), 'neu einblenden: ' + JSON.stringify(neu));
  const z = log.osc.length;
  lauf(0.3);
  assert.ok(log.osc.slice(z).every((o) => o.at >= t0 + 0.49), 'neue Noten erst nach dem Leiserwerden');
  // Lautstärke (hd-7): lauter stellt die eine Musik-Lautstärke kern.tonMusik (der Kern blendet seinen Musik-Bus); der
  // Bus des Stücks bleibt fest auf laut, nichts wird doppelt leiser
  lauf(4);
  const r0 = ramps().length;
  api.lauter();
  lauf(0.3);
  const auf = ramps().slice(r0);
  assert.ok(auf.every((e) => Math.abs(e[1] - def.tune.laut) < 1e-9), 'Bus des Stücks bleibt: ' + JSON.stringify(auf));
  assert.strictEqual(PS.Settings.get('kern', 'tonMusik'), '75');
  assert.strictEqual(PS.audio.applyVolumes().music, 0.75);
  // aus: 1 s ausblenden
  const n1 = g.ev.length, t1 = c.currentTime;
  api.aus(S);
  const aus = g.ev.slice(n1).find((e) => e[0] === 'linearRampToValueAtTime');
  assert.ok(aus && aus[1] <= 0.0001 && Math.abs(aus[2] - t1 - 1) < 0.01, 'Ausblenden ' + JSON.stringify(aus));
  const z2 = log.osc.length;
  lauf(10);
  assert.ok(log.osc.length - z2 < 40, 'danach nur noch schon geplante Noten');
});
