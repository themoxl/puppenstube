// Tests für das Pack „Berufe“ (Arbeitstag), Kern-API 2.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'berufe', TAFEL = 'berufe:jobtafel', ARBEIT = 'berufe:zur_arbeit';
const IDS = ['baeckerei', 'laden', 'praxis', 'feuerwehr', 'gaertnerei', 'werkstatt', 'zoo', 'bau'];

function spiel(opts) {
  const g = H.game(Object.assign({ packs: [ID], seed: 1 }, opts));
  const PS = g.PS, S = g.S;
  const f = (id) => PS.Sim.findChar(S, id);
  return { g, PS, S, def: PS.Packs.def(ID), api: PS.Packs.api(ID), mama: f('mama'), papa: f('papa'), kind: f('kind') };
}
const tafel = (PS, S) => PS.Sim.findObj(S, TAFEL);   // hängt nach dem Belegungsplan im Flur (x 320)
function satt(c) { for (const n of Object.keys(c.needs)) c.needs[n] = 90; }
function merke(PS, name) { const list = []; PS.on(name, (e) => list.push(e)); return list; }
const d = (c) => c.ext && c.ext[ID];
const json = (v) => JSON.parse(JSON.stringify(v));   // Objekte aus dem vm-Kontext vergleichbar machen
// Rahmen F einer stehenden Erwachsenen (02 §4.5), für Kleidung und Hut ohne drawChar
const F_MAMA = { x: 100, y: 150, pose: 'idle', sitting: false, bx: 96, bw: 8, bh: 8, lh: 6, legA: 1, legB: 0, hw: 10, hh: 9, legTop: 144, bodyTop: 136, headTop: 128 };
const HUT = { baeckerei: 1, feuerwehr: 1, gaertnerei: 1, werkstatt: 1, zoo: 1, bau: 1 };
const SITZ = { baeckerei: 1, laden: 1, praxis: 1, gaertnerei: 1, werkstatt: 1 };   // eigene Sitz-Bilder

test('Registrierung: Tafel im Flur, Vase, acht Mitbringsel, Posen, Töne, Kleidung im Budget', () => {
  const { PS, S, api } = spiel();
  assert.ok(PS.Packs.has(ID));
  assert.strictEqual(PS.Packs.errors().length, 0);
  assert.strictEqual(PS.Packs.def(ID).coreApi, 2);
  assert.deepStrictEqual(json(api.JOBS.map((j) => j.id)), IDS);
  assert.ok(api.JOBS.some((j) => j.id === 'zoo' && j.tag === 'arbeitsplatz:zoo'), 'zoo prüft so');
  assert.ok(api.kennt('bau') && !api.kennt('pilot'));
  const o = tafel(PS, S);
  assert.ok(o && o.x === 320 && o.level === 0, 'Tafel hängt bei x 320 (Wetterhäuschen 306–320, Flurbild ab 344)');
  for (const s of ['work_bye', 'work_home', 'board_pin', 'badge_star', 'dress_up']) assert.ok(PS.audio.has('berufe:' + s), s);
  assert.strictEqual(Object.keys(PS.R.items).filter((n) => n.indexOf('berufe:') === 0).length, 8);
  // Kleidung und Hand-Dinge zeichnen: kein NaN, kein Zufall, wenige Zeichenaufrufe (HD: Bilder statt Rechtecke)
  const layers = PS.R.charLayers.filter((l) => l.id.indexOf('berufe:') === 0);
  assert.strictEqual(layers.length, 2);
  const c = PS.Sim.findChar(S, 'mama');
  for (const job of IDS) {
    for (const sitting of [false, true]) {
      c.ext = { berufe: { job, tage: 5, kleidung: true } };
      const cc = PS.Debug.countingContext();
      const r0 = PS.U.rngCalls();
      PS.Art.begin(cc, H.VIEW);
      for (const l of layers) { assert.ok(l.when(c)); l.draw(S, c, Object.assign({}, F_MAMA, { sitting })); }
      assert.strictEqual(cc.counts.nan, 0, job);
      assert.strictEqual(PS.U.rngCalls() - r0, 0, job);
      assert.strictEqual(cc.counts.fillRect, 0, job + ': mit Bildern keine Rechtecke');
      assert.ok(cc.counts.drawImage >= 1 && cc.counts.drawImage <= 5, job + ': ' + cc.counts.drawImage + ' Bilder');
    }
  }
  c.ext.berufe.kleidung = false;
  assert.ok(!layers[0].when(c), 'ohne Kleidung nichts zeichnen');
  for (const n of Object.keys(PS.R.items)) {
    if (n.indexOf('berufe:') !== 0) continue;
    const cc = PS.Debug.countingContext();
    PS.Art.begin(cc, H.VIEW);
    PS.R.items[n].draw(50, 50, 1);
    assert.ok(cc.counts.fillRect === 0 && cc.counts.drawImage === 1 && cc.counts.nan === 0, n);
  }
});

test('HD: Tafel und Vase über sprite, jeder Zustand hat ein Bild, beim Zeichnen fehlt kein Frame', () => {
  const { g, PS, S } = spiel();
  const types = Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === ID);
  assert.deepStrictEqual(json(types).sort(), ['berufe:blumenvase', TAFEL]);
  for (const type of types) {
    const t = PS.R.types[type];
    assert.ok(t.sprite, type + ': sprite');
    assert.strictEqual(typeof t.draw, 'function', type + ': draw bleibt als Rückfall bis H3');
    for (const st of t.spriteStates || []) assert.ok(PS.Sprites.has(type + '.' + st), type + '.' + st);
    for (const night of [false, true]) {
      const r = g.draw(type, { night });
      assert.deepStrictEqual(json(r.missing), [], type + ': fehlende Frames');
      assert.strictEqual(r.fillRect, 0, type + ': keine Rechtecke');
      assert.strictEqual(r.drawImage, 1, type + ': genau ein Bild');
      assert.strictEqual(r.nan + r.rngCalls, 0, type);
    }
  }
  assert.deepStrictEqual(json(g.draw('berufe:blumenvase').sprites), ['berufe:blumenvase']);
  // Tafel: gewähltes Bild je Beruf, nach dem Antippen abwechselnd gehoben (0,8 s), danach wieder still
  const t = PS.R.types[TAFEL], o = tafel(PS, S);
  for (let i = 0; i < IDS.length; i++) {
    o.state.sel = i;
    o.state.tapT = -9;
    assert.strictEqual(t.sprite(o, S, false), TAFEL + '.' + IDS[i]);
    assert.strictEqual(t.sprite(o, S, true), TAFEL + '.' + IDS[i], 'nachts dasselbe Bild (Nacht macht der Kern)');
  }
  o.state.sel = 2;
  const hoch = [];
  for (const dt of [0, 0.13, 0.26, 0.39, 0.52, 0.65, 0.78, 0.9]) {
    o.state.tapT = S.time - dt;
    hoch.push(t.sprite(o, S, false).endsWith('.hoch') ? 1 : 0);
  }
  assert.deepStrictEqual(hoch, [0, 1, 0, 1, 0, 1, 0, 0]);
  o.state.sel = 99;
  assert.ok(PS.Sprites.has(t.sprite(o, S, false)), 'Unsinn in sel bleibt im Bereich');
  assert.strictEqual(t.sprite({ state: {} }, S, false), TAFEL + '.baeckerei');
  // Hand-Dinge und Partikel nennen ihr Bild
  for (const n of Object.keys(PS.R.items).filter((x) => x.indexOf(ID + ':') === 0)) {
    assert.strictEqual(PS.R.items[n].sprite, 'item.' + n);
    assert.ok(PS.Sprites.has('item.' + n), n);
  }
  assert.strictEqual(PS.R.particles['berufe:mehl'], 'p.berufe:mehl');
  assert.ok(PS.Sprites.has('p.berufe:mehl'));
});

test('HD: Kleidung, Hüte, Abzeichen und Mitbringsel an echten Figuren, alle Stufen, Sitzen, Blickrichtung', () => {
  const { PS, S, mama } = spiel();
  const sitz = Object.keys(PS.R.poses).find((n) => PS.R.poses[n].sitting && !PS.R.poses[n].draw && !PS.R.poses[n].hidden);
  assert.ok(sitz, 'eine Sitzpose');
  const c = mama;
  let n = 0;
  for (const st of Object.keys(PS.R.stages)) {
    const m = PS.R.stages[st];
    const b = 'b' + m.bw + 'x' + m.bh, k = 'k' + m.hw;
    for (const job of IDS) {
      for (const pose of ['idle', sitz]) {
        for (const dir of [1, -1]) {
          for (const tage of [0, 1, 5]) {
            c.stage = st;
            c.dir = dir;
            c.pose = pose;
            c.anim = 0.4;
            c.item = 'berufe:windrad';
            c.ext = { berufe: { job, tage, kleidung: true } };
            const m0 = H.missingNow(PS);
            const cc = PS.Debug.countingContext({ sprites: true });
            PS.Art.begin(cc, H.VIEW);
            PS.Art.drawChar(S, c);
            const what = st + ' / ' + job + ' / ' + pose + ' / ' + dir + ' / ' + tage;
            assert.deepStrictEqual(H.missingSince(PS, m0), [], what);
            assert.strictEqual(cc.counts.nan, 0, what);
            if (dir < 0) continue;   // gespiegelte Bilder heißen im Protokoll nach ihrer Seite
            const sitzt = PS.Sim.poseDef(PS.Sim.poseName(c)).sitting;
            const want = ['fig.rumpf.' + b + '.berufe:' + job + (sitzt && SITZ[job] ? '.sitz' : ''), 'item.berufe:windrad'];
            if (HUT[job]) want.push('fig.kopf.' + k + '.berufe:' + job);
            if (tage >= 5) want.push('fig.abzeichen.berufe:stern');
            else if (tage >= 1) want.push('fig.abzeichen.berufe:punkt');
            if (job === 'werkstatt' && !sitzt) want.push('fig.bein.' + Math.min(8, Math.max(1, m.lh)) + '.berufe:werkstatt');
            for (const w of want) assert.ok(cc.sprites.includes(w), what + ': ' + w + ' in ' + cc.sprites.join(', '));
            n++;
          }
        }
      }
    }
  }
  assert.ok(n >= 6 * 8 * 2 * 3);
});

// Lage eines Bilds im Zeichenprotokoll (logische px): erste Zeile 'I <name> x y w h …'
function lage(log, name) {
  const l = log.find((s) => s.startsWith('I ' + name + ' '));
  if (!l) return null;
  const p = l.split(' ');
  return { x: +p[2], y: +p[3], w: +p[4], h: +p[5] };
}

test('HD: Hüte über charLayers.sprite, Pivot Kopfmitte oben wie die Kern-Köpfe, gespiegelt um die Kopfmitte', () => {
  const { PS, S, mama } = spiel();
  const hut = PS.R.charLayers.find((l) => l.id === 'berufe:hut');
  assert.strictEqual(typeof hut.sprite, 'function', 'Kern setzt den Hut (plan/04 §6.2)');
  const c = mama;
  let n = 0;
  for (const st of Object.keys(PS.R.stages)) {
    const m = PS.R.stages[st], k = 'k' + m.hw;
    for (const job of IDS) {
      c.stage = st; c.pose = 'idle'; c.item = null; c.anim = 0.3;
      c.ext = { berufe: { job, tage: 0, kleidung: true } };
      const F = Object.assign({}, F_MAMA, { hw: m.hw, hh: m.hh });
      const name = 'fig.kopf.' + k + '.berufe:' + job;
      assert.strictEqual(hut.sprite(c, S, F), HUT[job] ? name : null, st + ' / ' + job);
      if (!HUT[job]) continue;
      const fr = PS.Sprites.frame(name);
      assert.ok(fr.pivot && fr.px === fr.sw / 2 && fr.py === fr.sh, name + ': Pivot Kopfmitte oben, Rand links = rechts');
      for (const dir of [1, -1]) {
        c.dir = dir;
        const cc = PS.Debug.countingContext({ log: true });
        PS.Art.begin(cc, H.VIEW);
        PS.Art.drawChar(S, c);
        const kopf = lage(cc.log, 'fig.kopf.' + k), h = lage(cc.log, name), kf = PS.Sprites.frame('fig.kopf.' + k);
        const what = st + ' / ' + job + ' / ' + dir;
        assert.ok(kopf && h, what + ': Kopf und Hut gezeichnet');
        assert.strictEqual(h.x + fr.px / 2, kopf.x + kf.px / 2, what + ': Hut mittig auf dem Kopf');
        assert.strictEqual(h.y + fr.py / 2, kopf.y + kf.py / 2, what + ': Hut sitzt auf der Kopfoberkante');
        n++;
      }
    }
  }
  assert.ok(n >= 6 * 6 * 2);
  // Rückfall ohne Figuren-Bilder (draw): dasselbe Bild an derselben Stelle (Kopfmitte F.x − floor(hw/2) + hw/2)
  c.ext = { berufe: { job: 'feuerwehr', tage: 0, kleidung: true } };
  for (const hw of [8, 9, 10]) {
    for (const dir of [1, -1]) {
      const F = Object.assign({}, F_MAMA, { hw, hh: hw - 1, dir });
      const fr = PS.Sprites.frame('fig.kopf.k' + hw + '.berufe:feuerwehr');
      const cc = PS.Debug.countingContext({ log: true });
      PS.Art.begin(cc, H.VIEW);
      hut.draw(S, c, F);
      const bilder = cc.log.filter((s) => s.startsWith('I '));
      assert.strictEqual(bilder.length, 1, hw + ' / ' + dir);
      const p = bilder[0].split(' ');
      assert.strictEqual(+p[2] + fr.px / 2, F.x - Math.floor(hw / 2) + hw / 2, hw + ' / ' + dir + ': ' + bilder[0]);
      assert.strictEqual(+p[3] + fr.py / 2, F.headTop, hw + ' / ' + dir);
    }
  }
  // im Bett (Pose mit draw) kein Hut
  const bett = Object.keys(PS.R.poses).find((p) => PS.R.poses[p].draw);
  assert.strictEqual(hut.sprite(c, S, Object.assign({}, F_MAMA, { pose: bett })), null, bett);
});

test('HD-Rückfall: ohne Bilddaten zeichnen Typen, Kleidung, Hüte und Mitbringsel wie bisher mit Rechtecken', () => {
  const { g, PS, S } = spiel({ art: false });
  for (const type of [TAFEL, 'berufe:blumenvase']) {
    const r = g.draw(type);
    assert.strictEqual(r.drawImage, 0, type);
    assert.ok(r.fillRect > 0 && r.fillRect <= 120, type + ': ' + r.fillRect + ' Rechtecke');
    assert.deepStrictEqual(json(r.missing), [], type + ': kein fehlender Frame gemeldet (nur nicht geladen)');
  }
  const layers = PS.R.charLayers.filter((l) => l.id.indexOf('berufe:') === 0);
  const c = PS.Sim.findChar(S, 'mama');
  for (const job of IDS) {
    for (const sitting of [false, true]) {
      c.ext = { berufe: { job, tage: 5, kleidung: true } };
      const cc = PS.Debug.countingContext();
      PS.Art.begin(cc, H.VIEW);
      for (const l of layers) l.draw(S, c, Object.assign({}, F_MAMA, { sitting }));
      assert.strictEqual(cc.counts.drawImage || 0, 0, job);
      assert.ok(cc.counts.fillRect > 0 && cc.counts.fillRect <= 22, job + ': ' + cc.counts.fillRect + ' Rechtecke');
    }
  }
  for (const n of Object.keys(PS.R.items).filter((x) => x.indexOf(ID + ':') === 0)) {
    const cc = PS.Debug.countingContext();
    PS.Art.begin(cc, H.VIEW);
    PS.R.items[n].draw(50, 50, -1);
    assert.ok(cc.counts.fillRect > 0 && cc.counts.fillRect <= 12, n);
  }
});

test('Jobtafel: Antippen wechselt das Bild, Figur auf ein Bild ziehen gibt Beruf und Kleidung, noch einmal nimmt sie ab', () => {
  const { PS, S, mama, kind } = spiel();
  const o = tafel(PS, S), t = PS.R.types[TAFEL];
  const r = Object.assign(PS.Loc.of(o).objRect(o), {});
  r.cx = r.x + r.w / 2;
  const n0 = S.particles.length;
  t.tap(S, o, r);
  assert.strictEqual(o.state.sel, 1);
  assert.ok(S.particles.length > n0, 'Funkeln beim Antippen');
  for (let i = 0; i < 8; i++) t.tap(S, o, r);
  assert.strictEqual(o.state.sel, 1, 'nach acht Bildern wieder von vorn (das Häuschen nicht)');

  const gewaehlt = merke(PS, 'berufe:gewaehlt');
  const fallen = (c, bx, by) => { c.x = r.x + bx; c.y = r.y + by + PS.Life.metrics(c).h - 3; return t.receive(S, o, c); };
  assert.ok(fallen(mama, 3, 11));                    // mittlere Reihe links: Feuerwehr
  assert.strictEqual(d(mama).job, 'feuerwehr');
  assert.ok(d(mama).kleidung);
  assert.strictEqual(o.state.sel, 3);
  assert.ok(fallen(mama, 3, 11));                    // dasselbe Bild: ablegen
  assert.strictEqual(d(mama).job, null);
  assert.ok(!d(mama).kleidung);
  assert.ok(fallen(kind, 17, 3));                    // Kind verkleidet sich als Praxis
  assert.strictEqual(d(kind).job, 'praxis');
  assert.ok(fallen(mama, 3, 16));                    // untere Reihe links: Zoo
  assert.strictEqual(d(mama).job, 'zoo');
  assert.ok(fallen(mama, 17, 16));                   // Häuschen: zu Hause bleiben
  assert.strictEqual(d(mama).job, null);
  assert.strictEqual(o.state.sel, 6, 'das Häuschen wird nie ausgewählt');
  assert.strictEqual(gewaehlt.length, 5);
  kind.stage = 'baby';
  assert.strictEqual(fallen(kind, 3, 3), false, 'Babys wählen nichts');
});

test('Mit Figur über Cmd.use: Erwachsener zeigt auf das nächste Bild und nimmt es', () => {
  const { g, PS, S, papa } = spiel();
  const o = tafel(PS, S);
  o.state.sel = 0;
  satt(papa);
  assert.ok(PS.Sim.Cmd.use(S, papa, o));
  g.run(30);
  assert.strictEqual(d(papa).job, 'laden');
  assert.ok(d(papa).kleidung);
  g.check();
});

test('Arbeitstag planen: werktags nach dem Frühstück, nie das letzte Große, höchstens einer weg bei Kindern', () => {
  const { PS, S, api, mama, papa, kind } = spiel();
  const plan = PS.R.actions[ARBEIT].plan;
  api.setzeBeruf(S, mama, 'praxis');
  api.setzeBeruf(S, papa, 'baeckerei');
  for (const c of [mama, papa, kind]) satt(c);
  S.day = 7;                                         // Tag 0 ist der freie Starttag
  S.clock = PS.Cal.at(S, 8, 30);
  assert.ok(plan(S, mama).score > 0, 'Montag 8:30: los');
  S.day = 12;
  assert.strictEqual(plan(S, mama), null, 'Samstag: zu Hause');
  S.day = 14;
  PS.Settings.set(ID, 'arbeit', 'aus');
  assert.strictEqual(plan(S, mama), null, 'Elternschalter aus');
  PS.Settings.set(ID, 'arbeit', 'werktags');
  S.clock = PS.Cal.at(S, 13, 0);
  assert.strictEqual(plan(S, mama), null, 'mittags geht niemand mehr los');
  S.clock = PS.Cal.at(S, 8, 30);
  mama.needs.hunger = 30;
  assert.strictEqual(plan(S, mama), null, 'erst frühstücken');
  satt(mama);
  d(papa).offen = true;
  assert.strictEqual(plan(S, mama), null, 'Kind daheim: höchstens ein Erwachsener weg');
  assert.strictEqual(api.darfGehen(S, mama), false);
  kind.loc = 'kita';
  assert.strictEqual(plan(S, mama), null, 'immer jemand Großes zu Hause');
  delete kind.loc;
  d(papa).offen = false;
  d(papa).tage = 0;
  d(mama).tage = 3;
  assert.ok(plan(S, papa).score > plan(S, mama).score, 'wer seltener war, geht zuerst');
  d(mama).tag = S.day;
  assert.strictEqual(plan(S, mama), null, 'nur einmal am Tag');
  assert.strictEqual(plan(S, kind), null, 'Kinder gehen nicht arbeiten');
});

test('Feierabend: Lohn steigt mit den Sternen bis 5, Freude, nur einmal je Arbeitstag (Geld aus, ohne optionale Packs)', () => {
  const { PS, S, api, mama, kind } = spiel();
  api.setzeBeruf(S, mama, 'gaertnerei');
  const fa = merke(PS, 'berufe:feierabend');
  const lohn = [];
  for (let i = 0; i < 6; i++) {
    d(mama).offen = true;
    PS.emit('charReturned', { S, rec: { id: 'mama' }, c: mama, reason: 'arbeit' });
    lohn.push(fa[fa.length - 1].lohn);
  }
  assert.deepStrictEqual(lohn, [3, 4, 5, 6, 7, 7]);
  assert.strictEqual(api.sterne(S, mama), 5);
  assert.strictEqual(d(mama).tage, 6);
  assert.strictEqual(S.ext[ID].arbeitstage, 6);
  assert.strictEqual(PS.Wallet.balance(S), 0, 'ohne Geld-Pack gratis und neutral');
  PS.emit('charReturned', { S, rec: { id: 'mama' }, c: mama, reason: 'arbeit' });
  assert.strictEqual(fa.length, 6, 'zweites Heimkommen zählt nicht');
  assert.ok(kind.emote && kind.emote.kind === 'happy', 'das Kind freut sich');
  assert.ok(S.particles.some((p) => p.kind === 'heart'));
});

test('Abends Alltagskleidung, Heimweg und Besuch am Arbeitsplatz', () => {
  const { PS, S, api, mama, kind } = spiel();
  api.setzeBeruf(S, mama, 'baeckerei', false);
  assert.ok(d(mama).kleidung);
  // Kind kommt dorthin, wo Mama arbeitet
  Object.assign(d(mama), { offen: true, unterwegs: true });
  mama.loc = 'stadt';
  PS.emit('locationEnter', { S, e: kind, from: 'zuhause', to: 'stadt' });
  assert.strictEqual(mama.emote.kind, 'wave');
  assert.strictEqual(kind.emote.kind, 'happy');
  // Heimweg: daheim angekommen gibt es Feierabend
  d(mama).unterwegs = false;
  delete mama.loc;
  PS.emit('locationEnter', { S, e: mama, from: 'stadt', to: 'zuhause' });
  assert.strictEqual(d(mama).tage, 1);
  assert.ok(!d(mama).offen);
  // abends: Arbeitskleidung aus; wer noch weg war, kommt heim
  Object.assign(d(mama), { offen: true, weg: true });
  PS.emit('nightStart', { S, day: 0 });
  assert.ok(!d(mama).kleidung);
  assert.strictEqual(d(mama).tage, 2);
});

test('Startfamilie: Erwachsene bekommen verschiedene Berufe, das Kind nicht', () => {
  const { S, def, api, mama, papa, kind } = spiel();
  def.newGame(S);
  assert.ok(api.beruf(S, mama) && api.beruf(S, papa));
  assert.notStrictEqual(api.beruf(S, mama), api.beruf(S, papa));
  assert.strictEqual(api.beruf(S, kind), null);
  assert.ok(!d(mama).kleidung, 'Kleidung erst bei der Arbeit');
});

test('Erster Spieltag frei: beim ersten Öffnen ist die ganze Familie da, ab dem nächsten Werktag wird gearbeitet', () => {
  // QA: Im neuen Spiel (Montag 9 Uhr) ging Mama nach 13 s zur Arbeit und war bis 15 Uhr weg
  const { g, PS, S, mama, papa } = spiel();
  const weg = () => S.chars.filter((c) => d(c) && d(c).offen).length + PS.Life.away(S).filter((r) => r.reason === 'arbeit').length;
  assert.strictEqual(PS.Cal.day(S), 0);
  assert.ok(PS.Cal.isWorkday(S) && PS.Cal.time(S).h < 11, 'Starttag ist ein Werktagmorgen');
  g.run(90);
  assert.strictEqual(weg(), 0, 'am Starttag geht niemand zur Arbeit');
  g.roundtrip();
  const neu = g.reload();                            // auch nach Speichern und Laden am Starttag nicht
  assert.strictEqual(neu.S.ext[ID].starttag, 0);
  neu.run(30);
  assert.ok(!neu.S.chars.some((c) => c.ext && c.ext[ID] && c.ext[ID].offen));
  // nächster Werktag: wieder normal
  S.day = 1;
  S.clock = PS.Cal.at(S, 8, 30);
  for (const c of [mama, papa]) satt(c);
  assert.ok(PS.R.actions[ARBEIT].plan(S, mama) || PS.R.actions[ARBEIT].plan(S, papa), 'Dienstag: los');
});

test('Unsinnsdaten werden gesäubert', () => {
  const { S, def, mama, papa } = spiel();
  const leer = { arbeitstage: 0, starttag: -1 };
  assert.deepStrictEqual(json(def.save.sanitize({ arbeitstage: 'viel', starttag: 'heute' })), leer);
  assert.deepStrictEqual(json(def.save.sanitize(null)), leer);
  assert.deepStrictEqual(json(def.save.sanitize([1, 2])), leer);
  assert.deepStrictEqual(json(def.save.sanitize({ arbeitstage: 7.9, starttag: 2.5 })), { arbeitstage: 7, starttag: 2 });
  mama.ext = { berufe: { job: 'pilot', tage: -3, kleidung: 'ja', tag: 'x', offen: 1 } };
  papa.ext = { berufe: 'kaputt' };
  def.loaded(S);
  assert.strictEqual(d(mama).job, null);
  assert.strictEqual(d(mama).tage, 0);
  assert.strictEqual(d(mama).kleidung, false);
  assert.strictEqual(d(mama).tag, -1);
  assert.strictEqual(d(mama).offen, false);
  assert.strictEqual(d(papa).job, null);
  assert.strictEqual(typeof d(papa).tage, 'number');
});

test('Autonomie: am Werktagmorgen steht zur Arbeit oben, Arbeitstag mit Rückkehr und Lohn', () => {
  const { g, PS, S, api, mama, papa } = spiel();
  api.setzeBeruf(S, mama, 'werkstatt', true);
  api.setzeBeruf(S, papa, null);
  S.day = 7;
  S.clock = PS.Cal.at(S, 8, 30);
  satt(mama);
  assert.strictEqual(g.rank(mama)[0].id, ARBEIT);
  PS.Sim.Autonomy.runAction(S, mama, ARBEIT, null, {});
  g.run(PS.Cal.DAY_SECONDS * 0.6);
  const m = PS.Sim.findChar(S, 'mama');                // aus der Ablage zurück: ein neues Figur-Objekt
  assert.ok(m && PS.Life.atHome(S, m), 'wieder zu Hause');
  assert.ok(d(m).tage >= 1, 'Feierabend erreicht');
  g.check();
});

test('Spielstand: Beruf und Sterne hin und zurück, ohne Pack und wieder mit', () => {
  const { g, S, api, mama } = spiel();
  api.setzeBeruf(S, mama, 'feuerwehr', true);
  d(mama).tage = 4;
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload();
  const m = wieder.PS.Sim.findChar(wieder.S, 'mama');
  assert.strictEqual(m.ext[ID].job, 'feuerwehr');
  assert.strictEqual(m.ext[ID].tage, 4);
});
