// Tests für das Pack „Miteinander“ (Rad, Herzen, Grundaktionen) auf dem echten Kern (core-v2).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'miteinander';
const RAD = ID + ':rad';
function fassade(g) {
  const PS = g.PS, S = g.S;
  return { g, PS, S, F: (id) => PS.Sim.findChar(S, id), api: PS.Packs.api(ID), def: PS.Packs.def(ID) };
}
const spiel = (opts) => fassade(H.game(Object.assign({ packs: [ID], seed: 3 }, opts || {})));
// Freundschaft auf f setzen (sinkt nie: nur nach oben)
function freunde(PS, S, a, b, f) { PS.Life.bump(S, a, b, f - PS.Life.rel(S, a, b)); }
// alle nebeneinander im EG, frei für Autonomie
function aufstellen(S, x0) {
  S.chars.forEach((c, i) => { c.level = 0; c.x = x0 + i * 30; c.mode = 'idle'; c.cmdT = 99; c.route = []; c.goal = null; });
}
const plain = (x) => JSON.parse(JSON.stringify(x));   // Objekte aus dem vm-Kontext vergleichbar machen
const ids = (list) => plain(list.map((e) => e.id));

test('Pack aktiviert (Kern-API 2): ring-Einträge gültig, Symbole, Klänge und Posen vorhanden', () => {
  const { PS, def } = spiel();
  assert.ok(PS.Packs.has(ID));
  assert.strictEqual(def.coreApi, 2);
  assert.deepStrictEqual(plain(PS.Packs.errors()), []);
  let n = 0;
  for (const id of Object.keys(PS.R.actions)) {
    if (PS.Packs.owner('actions', id) !== ID) continue;
    assert.ok(PS.R.actions[id].ring && PS.R.icons[PS.R.actions[id].ring.icon], id + ': ring.icon');
    n++;
  }
  assert.strictEqual(n, 13);
  for (const s of ['social_hug', 'social_joke', 'social_tickle', 'social_highfive', 'social_makeup']) assert.ok(PS.audio.has(ID + ':' + s), s);
  assert.ok(PS.R.ui.modes[RAD]);
  assert.ok(PS.R.poses[ID + ':umarmen'] && PS.R.faces[ID + ':zunge']);
});

test('Rad-Einträge: Umarmen oben, höchstens 6, Herzen schalten frei, Situatives ist immer dabei', () => {
  const { PS, S, F, api } = spiel();
  const mama = F('mama'), kind = F('kind');
  assert.deepStrictEqual(ids(api.eintraege(S, mama, kind)), [ID + ':umarmen', ID + ':abklatschen']);
  freunde(PS, S, mama, kind, 100);
  let l = ids(api.eintraege(S, mama, kind));
  assert.strictEqual(l[0], ID + ':umarmen');
  assert.ok(l.length === 6 && l.includes(ID + ':huckepack') && l.includes(ID + ':vorlesen'));
  // Kind kann Mama nicht huckepack tragen und nicht vorlesen
  l = ids(api.eintraege(S, kind, mama));
  assert.ok(!l.includes(ID + ':huckepack') && !l.includes(ID + ':vorlesen'));
  // traurig → trösten ist dabei (auch bei 5 Herzen und vollem Rad)
  for (const n of PS.NEEDS) kind.needs[n] = 10;
  l = ids(api.eintraege(S, mama, kind));
  assert.ok(l.includes(ID + ':troesten') && l.length === 6 && l[0] === ID + ':umarmen');
  // Tier als Ziel: streicheln zuerst
  assert.strictEqual(api.eintraege(S, mama, PS.Pets.find(S, 'katze'))[0].id, ID + ':tier_streicheln');
});

test('Rad-Vorrang: fremde nur mit when und höchstens 3, dieselbe Handlung nur einmal, eigene bleiben sichtbar', () => {
  const PS = H.load({ packs: [ID], activate: false });
  const ring = (when) => ({ plan: () => null, run: () => true, ring: { icon: 'heart', on: 'char', when } });
  const nurMama = (S, a) => a.id === 'mama';
  PS.Packs.register({ id: 'probe', version: 1, coreApi: 2, requires: ['grundhaus'], actions: {
    'probe:vorlesen': ring(nurMama), 'probe:tanzen': ring(nurMama), 'probe:eins': ring(nurMama),
    'probe:zwei': ring(nurMama), 'probe:drei': ring(nurMama), 'probe:ohne': ring(undefined),
  } });
  PS.Packs.activate({ strict: true });
  PS.U.seed(3);
  const S = (PS.state = PS.Sim.newState());
  const { api } = fassade({ PS, S });
  const mama = PS.Sim.findChar(S, 'mama'), kind = PS.Sim.findChar(S, 'kind');
  freunde(PS, S, mama, kind, 100);
  for (let dreh = 0; dreh < 6; dreh++) {
    const l = ids(api.eintraege(S, mama, kind)), a = api._eintraege(S, mama, kind, dreh).map((e) => e.id);
    for (const x of [l, a]) {
      const fremd = x.filter((id) => id.indexOf('probe:') === 0);
      assert.strictEqual(x.length, 6);
      assert.strictEqual(x[0], ID + ':umarmen');
      assert.ok(fremd.length <= 3 && fremd.length >= 1, x.join());
      assert.ok(!x.includes('probe:ohne'), 'fremd ohne when nur bei freien Plätzen');
      assert.ok(!(x.includes(ID + ':vorlesen') && x.includes('probe:vorlesen')), 'vorlesen nur einmal');
      assert.ok(!x.includes(ID + ':tanzen'), 'eigenes Tanzen weicht dem situativen fremden');
    }
  }
  // when gilt nicht (Kind → Mama): nur eigene; Papa → Kind ohne Herzen: Platz frei, also auch der fremde ohne when
  const l = ids(api.eintraege(S, kind, mama));
  assert.ok(l.includes(ID + ':tanzen') && !l.some((id) => id.indexOf('probe:') === 0), l.join());
  assert.deepStrictEqual(ids(api.eintraege(S, PS.Sim.findChar(S, 'papa'), kind)), [ID + ':umarmen', ID + ':abklatschen', 'probe:ohne']);
});

test('Figur auf Figur fallen lassen öffnet das Rad (übernimmt charDropped); daneben tippen schließt', () => {
  const { PS, S, F, api } = spiel();
  const e1 = PS.emit('charDropped', { S, c: F('papa'), onChar: F('mama'), handled: false });
  assert.strictEqual(e1.handled, true);
  assert.strictEqual(PS.UI.mode(), RAD);
  assert.ok(api.radOffen());
  assert.strictEqual(api._rad().a, 'papa');
  PS.R.ui.modes[RAD].down({ sx: 1, sy: 1, x: 1, y: 1 });
  assert.strictEqual(api.radOffen(), false);
  assert.strictEqual(PS.UI.mode(), null);
  // schon übernommen → Finger weg
  const e3 = PS.emit('charDropped', { S, c: F('papa'), onChar: F('mama'), handled: true });
  assert.strictEqual(e3.handled, true);
  assert.strictEqual(api.radOffen(), false);
  // echtes Loslassen über dem Kopf: Rad statt Grundumarmung
  const papa = F('papa'), mama = F('mama');
  papa.level = mama.level; papa.mode = 'held'; papa.x = mama.x; papa.y = mama.y - 30;
  assert.ok(PS.Sim.dropAt(S, papa, mama.x, mama.y - 12));
  assert.ok(api.radOffen());
  assert.ok(!papa.dropAct, 'keine Grundumarmung');
});

test('Knopf antippen startet die Aktion über runAction (fromUser) und schließt das Rad; im Fallen wartet die Wahl', () => {
  const { g, S, F, api, PS } = spiel();
  aufstellen(S, 100);
  const kind = F('kind'), papa = F('papa');
  assert.ok(api.radOeffnen(S, kind, papa));
  const rad = api._rad();
  assert.strictEqual(api._knopfBei(rad.cx, rad.cy - 22), 0);
  PS.R.ui.modes[RAD].down({ sx: rad.cx + 3, sy: rad.cy - 20 });
  assert.strictEqual(api.radOffen(), false);
  const unterwegs = (c) => (c.goal && c.goal.action) || (c.busy && c.busy.action);
  assert.strictEqual(unterwegs(kind), ID + ':umarmen');
  assert.strictEqual(kind.cmdT, 0);
  g.run(6);
  assert.strictEqual(S.ext[ID].zaehler.umarmen, 1);
  // Figur fällt noch: Wahl wartet bis zum Aufkommen
  aufstellen(S, 100);
  assert.ok(api.radOeffnen(S, kind, papa));
  kind.mode = 'fall';
  assert.ok(api.waehlen(S, 0));
  assert.ok(!unterwegs(kind));
  kind.mode = 'idle';
  PS.Packs.def(ID).tick(S, 0.1, 0.1);
  assert.strictEqual(unterwegs(kind), ID + ':umarmen');
});

test('Umarmen fertig: Herzen +3, Spaß für beide, Zähler, Ereignis, Herzchen; Tier streicheln ohne Herz', () => {
  const { g, PS, S, F, api } = spiel();
  aufstellen(S, 100);
  const mama = F('mama'), papa = F('papa');
  freunde(PS, S, mama, papa, 10);
  mama.needs.fun = 40; papa.needs.fun = 40;
  let ev = null;
  PS.on(ID + ':zusammen', (e) => { ev = e; });
  papa.x = mama.x + 10;
  assert.ok(api.starten(S, mama, ID + ':umarmen', papa));
  assert.strictEqual(papa.busy && papa.busy.pose, ID + ':umarmen');
  g.run(1.5);
  assert.ok(S.particles.length > 0, 'Herzchen schon während der Umarmung');
  g.run(1.5);
  assert.ok(PS.Life.rel(S, mama, papa) >= 13);
  assert.ok(mama.needs.fun > 40 && papa.needs.fun > 40);
  assert.strictEqual(S.ext[ID].zaehler.umarmen, 1);
  assert.ok(ev && ev.art === 'umarmen' && ev.a === mama && ev.b === papa);
  const katze = PS.Pets.find(S, 'katze');
  katze.loc = mama.loc; katze.level = mama.level; katze.x = mama.x + 8; katze.mode = 'idle';
  const vor = mama.needs.fun;
  assert.ok(api.starten(S, mama, ID + ':tier_streicheln', katze));
  g.run(4);
  assert.ok(mama.needs.fun > vor && S.ext[ID].zaehler.tier_streicheln === 1);
});

test('Necken (nur frech) → geneckt, kostet kein Herz → Versöhnen räumt auf; ohne Eigenschaft kein Necken', () => {
  const { g, PS, S, F, api, def } = spiel();
  aufstellen(S, 100);
  const kind = F('kind'), papa = F('papa');
  freunde(PS, S, kind, papa, 40);
  papa.x = kind.x + 12;
  assert.ok(!api.eintraege(S, kind, papa).some((e) => e.id === ID + ':necken'), 'ohne charakter keine Eigenschaft frech');
  PS.Skills.has = (s, c, eig) => c.id === 'kind' && eig === 'frech';
  assert.ok(api.eintraege(S, kind, papa).some((e) => e.id === ID + ':necken'));
  assert.ok(api.starten(S, kind, ID + ':necken', papa));
  g.run(2.5);
  assert.strictEqual(PS.Life.rel(S, kind, papa), 40, 'Necken kostet und bringt keine Herzen');
  assert.ok(api.geneckt(S, papa));
  const l = ids(api.eintraege(S, kind, papa));
  assert.ok(l.includes(ID + ':versoehnen') && !l.includes(ID + ':necken'));
  // Autonomie: Versöhnen hat Vorrang (Band routine, hoher Wert)
  aufstellen(S, 100);
  papa.x = kind.x + 12;
  const plan = def.actions[ID + ':versoehnen'].plan(S, kind, PS.Sim.Autonomy.context(S, kind));
  assert.ok(plan && plan.target === 'papa' && plan.score >= 40);
  assert.ok(api.starten(S, kind, ID + ':versoehnen', papa));
  g.run(3.5);
  assert.ok(!api.geneckt(S, papa));
  assert.ok(PS.Life.rel(S, kind, papa) > 40);
  // Necken ohne Versöhnen löst sich spätestens nach 40 s mit Herzchen
  aufstellen(S, 100);
  papa.x = kind.x + 12;
  assert.ok(api.starten(S, kind, ID + ':necken', papa));
  g.run(2.5);
  assert.ok(api.geneckt(S, papa));
  S.gameTime += 41;
  kind.mode = 'use';   // beschäftigt → kann nicht selbst versöhnen
  def.tickSlow(S);
  kind.mode = 'idle';
  assert.ok(!api.geneckt(S, papa));
});

test('Autonomie: Pläne finden Partner, trösten wenn traurig, Elternschalter aus = keine Pläne; g.rank enthält sie', () => {
  const { g, PS, S, F, def } = spiel();
  aufstellen(S, 100);
  const mama = F('mama'), kind = F('kind');
  for (const a of S.chars) for (const b of S.chars) if (a !== b) freunde(PS, S, a, b, 100);
  aufstellen(S, 100);
  const ctx = (ph) => Object.assign(PS.Sim.Autonomy.context(S, mama), ph ? { phase: ph } : {});
  const um = def.actions[ID + ':umarmen'].plan(S, mama, ctx('tag'));
  assert.ok(um && um.score > 0 && typeof um.target === 'string');
  assert.ok(g.rank(mama).some((p) => p.id.indexOf(ID + ':') === 0));
  assert.strictEqual(def.actions[ID + ':troesten'].plan(S, mama, ctx('tag')), null, 'niemand ist traurig');
  for (const n of PS.NEEDS) kind.needs[n] = 10;
  const tr = def.actions[ID + ':troesten'].plan(S, mama, ctx('tag'));
  assert.ok(tr && tr.target === 'kind' && tr.score > um.score);
  const vl = def.actions[ID + ':vorlesen'].plan(S, mama, ctx('abend'));
  assert.ok(vl && vl.target === 'kind');
  assert.strictEqual(def.actions[ID + ':umarmen'].plan(S, mama, ctx('nacht')), null);
  PS.Settings.set(ID, 'autonom', false);
  assert.strictEqual(def.actions[ID + ':umarmen'].plan(S, mama, ctx('tag')), null);
});

test('Herzen: neues Herz hüpft auf, 5 Herzen = beste Freunde (einmal), Herzreihen beim Auswählen', () => {
  const { PS, S, F, api } = spiel();
  const mama = F('mama'), papa = F('papa');
  let beste = 0;
  PS.on(ID + ':besteFreunde', () => { beste++; });
  freunde(PS, S, mama, papa, 100);
  freunde(PS, S, mama, papa, 100);
  PS.emit('relChanged', { S, a: mama, b: papa, f: 100, prev: 99 });
  assert.strictEqual(beste, 1);
  assert.ok(api.besteFreunde(S, mama, papa));
  assert.ok(S._miteinander.anz.some((z) => z.id === 'papa' && z.n === 5 && z.neu));
  PS.emit('charSelected', { S, c: mama });
  assert.strictEqual(S._miteinander.anz.length, S.chars.length - 1);
  // Zeichnen: Render-Schicht im Budget, ohne Zufall und ohne NaN
  const hook = PS.R.render.find((h) => h.id === ID + ':herzen');
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, H.VIEW);
  const r0 = PS.U.rngCalls();
  hook.draw(PS.Art, S, Object.assign({ loc: 'zuhause' }, H.VIEW));
  assert.strictEqual(PS.U.rngCalls(), r0);
  assert.strictEqual(cc.counts.nan, 0);
  // HD: Herzen sind Bilder (ein drawImage je Herz, keine Rechtecke), 5 Herzen golden
  assert.strictEqual(cc.counts.fillRect, 0);
  assert.ok(cc.counts.drawImage > 0 && cc.counts.drawImage <= 12 * 5, String(cc.counts.drawImage));
  assert.ok(cc.sprites.every((n) => /^ui\.miteinander:herz\.(voll|gold|leer)$/.test(n)), cc.sprites.join(', '));
  assert.ok(cc.sprites.includes('ui.miteinander:herz.gold'), 'beste Freunde: goldene Herzen');
});

test('Rad zeichnen: Knöpfe im Bild, ohne Zufall, gedämpfte Welt ≤ 15 %', () => {
  const { PS, S, F, api } = spiel();
  const kind = F('kind');
  kind.x = 2;   // ganz am Rand: das Rad rückt nach innen
  freunde(PS, S, F('mama'), kind, 100);
  assert.ok(api.radOeffnen(S, F('mama'), kind));
  S.time += 1;
  const cc = PS.Debug.countingContext({ sprites: true });
  const view = { camX: 0, viewW: 352, H: 216, extra: 0 };
  PS.Art.begin(cc, view);
  const r0 = PS.U.rngCalls();
  PS.R.ui.modes[RAD].draw(cc, S, view);
  assert.strictEqual(PS.U.rngCalls(), r0);
  assert.strictEqual(cc.counts.nan, 0);
  const rad = api._rad();
  assert.ok(rad.cx - 30 >= 2 && rad.cy - 30 >= 2, 'ganz im Bild');
  // HD: je Knopf ein Knopfbild und ein Symbolbild; Rechteck nur für das Abdunkeln der Welt
  const n = rad.list.length;
  assert.strictEqual(cc.counts.drawImage, 2 * n);
  assert.ok(cc.counts.fillRect <= 1, String(cc.counts.fillRect));
  assert.strictEqual(cc.sprites.filter((s) => s === 'ui.miteinander:knopf').length, n);
  for (const e of rad.list) assert.ok(cc.sprites.includes('icon.' + e.icon), 'Symbol ' + e.icon);
});

test('Rad ohne Bilddaten: alter Rechteck-Knopf als Rückfall (Mischbetrieb bis H3)', () => {
  const { PS, S, F, api } = spiel({ art: false });
  freunde(PS, S, F('mama'), F('kind'), 100);
  assert.ok(api.radOeffnen(S, F('mama'), F('kind')));
  S.time += 1;
  const cc = PS.Debug.countingContext();
  const view = { camX: 0, viewW: 352, H: 216, extra: 0 };
  PS.Art.begin(cc, view);
  PS.R.ui.modes[RAD].draw(cc, S, view);
  assert.strictEqual(cc.counts.drawImage, 0);
  assert.ok(cc.counts.fillRect > 6 * 10);
});

test('HD: jedes Bild des Packs wird gezeichnet (Symbole, Knopf, Herzen, Posen-Overlays, Partikel), keins fehlt; Gesichter je Kopfklasse', () => {
  const { PS, S, F, api } = spiel();
  const eigene = PS.Sprites.names().filter((n) => n.includes(ID + ':'));
  const m0 = H.missingNow(PS);
  const gesehen = new Set();
  const view = Object.assign({ loc: 'zuhause' }, H.VIEW);
  // Zeichnet fn in einen frischen Zähl-Kontext; liefert die Zahlen und merkt die Frame-Namen
  function zeichne(fn) {
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, view);
    const r0 = PS.U.rngCalls();
    fn();
    assert.strictEqual(PS.U.rngCalls(), r0, 'Zeichnen ohne Spielzufall');
    assert.strictEqual(cc.counts.nan, 0);
    for (const n of cc.sprites) gesehen.add(n);
    return cc;
  }
  // Symbole: alle eigenen PS.R.icons als icon.<name>
  const icons = Object.keys(PS.R.icons).filter((k) => k.startsWith(ID + ':'));
  assert.strictEqual(icons.length, 12);
  for (const k of icons) {
    const cc = zeichne(() => PS.Art.icon(k, 10, 10));
    assert.deepStrictEqual([cc.counts.drawImage, cc.counts.fillRect], [1, 0], k);
    assert.deepStrictEqual(plain(cc.sprites), ['icon.' + k]);
  }
  // Rad und Herzreihen (alle drei Herzarten)
  freunde(PS, S, F('mama'), F('kind'), 100);
  freunde(PS, S, F('mama'), F('papa'), 40);
  assert.ok(api.radOeffnen(S, F('mama'), F('kind')));
  S.time += 1;
  zeichne(() => PS.R.ui.modes[RAD].draw(PS.Art.g(), S, view));
  api.radSchliessen(S);
  api.zeigeHerzen(S, F('mama'), 2);
  // alle drei Herzarten: 0 Herzen (leer), 3 (voll, das neue hüpft), 5 (gold)
  S._miteinander.anz = [0, 3, 5].map((n, i) => ({ id: S.chars[i].id, n, t0: S.time, bis: S.time + 2, neu: n === 3 }));
  const hook = PS.R.render.find((h) => h.id === ID + ':herzen');
  const hz = zeichne(() => hook.draw(PS.Art, S, view));
  assert.deepStrictEqual([hz.counts.drawImage, hz.counts.fillRect], [1 + 3 + 5, 0]);
  // Posen-Overlays über ein Zeitraster: genau ein Bild, keine Rechtecke
  const Fr = { x: 120, headTop: 150, handL: { x: 116, y: 170 }, handR: { x: 124, y: 171 } };
  for (const pose of ['vorlesen', 'zuhoeren']) {
    const def = PS.R.poses[ID + ':' + pose];
    for (const c of S.chars) {
      for (const time of [0, 0.37, 1.1, 1.7, 2.9, 3.4, 4.9, 6.5]) {
        const cc = zeichne(() => def.overlay(Object.assign({}, S, { time }), c, Fr));
        assert.deepStrictEqual([cc.counts.drawImage, cc.counts.fillRect], [1, 0], pose + ' t=' + time);
        assert.ok(cc.sprites[0].startsWith('pose.' + ID + ':' + pose + '.over.'), cc.sprites[0]);
      }
    }
  }
  // Partikel: ≤ 3 Zeichenaufrufe, Bild statt Rechteck, Konfetti in allen 4 Farben
  for (const k of Object.keys(PS.R.particles).filter((n) => n.startsWith(ID + ':'))) {
    for (const seed of [0.05, 0.3, 0.55, 0.8]) {
      const p = { kind: k, x: 60.3, y: 80.8, seed, t: 0.2, life: 1, color: null };
      const cc = zeichne(() => PS.R.particles[k](PS.Art, p, 60, 81));
      assert.ok(cc.counts.drawImage + cc.counts.fillRect <= 3, k);
      assert.deepStrictEqual([cc.counts.drawImage, cc.counts.fillRect], [1, 0], k);
    }
  }
  // Gesichter: Frames je Kopfklasse für hd/figuren (heute zeichnen die Funktionen)
  const faces = Object.keys(PS.R.faces).filter((k) => k.startsWith(ID + ':'));
  assert.strictEqual(faces.length, 4);
  for (const f of faces) {
    assert.strictEqual(typeof PS.R.faces[f], 'function', f + ': Rückfall bleibt bis zum Figurensystem');
    for (const k of ['k8', 'k9', 'k10']) {
      const name = 'fig.gesicht.' + k + '.' + f;
      assert.ok(PS.Sprites.has(name), name);
      gesehen.add(name);
    }
  }
  assert.deepStrictEqual(H.missingSince(PS, m0), [], 'keine fehlenden Frames');
  // Jeder eigene Frame ist erreicht (keine ungenutzten Bilder)
  assert.deepStrictEqual(plain(eigene.filter((n) => !gesehen.has(n))), []);
  assert.strictEqual(eigene.length, 41);
});

test('HD: Vorlesen in der Welt zeichnet Buch und Bilderblase als Bild, ohne fehlende Frames', () => {
  const { g, PS, S, F, api } = spiel();
  aufstellen(S, 60);
  freunde(PS, S, F('mama'), F('kind'), 100);
  assert.ok(api.starten(S, F('mama'), ID + ':vorlesen', F('kind'), { fromUser: true }));
  let r = null;
  for (let i = 0; i < 120 && !r; i++) {
    g.run(0.5);
    const posen = S.chars.filter((c) => c.mode === 'busy' && c.busy && /:(vorlesen|zuhoeren)$/.test(c.busy.pose || ''));
    if (posen.length === 2) r = g.draw('state');
  }
  assert.ok(r, 'beide Figuren in ihrer Pose');
  const eigene = (list) => list.filter((n) => n.includes(ID + ':'));
  assert.deepStrictEqual(eigene(r.missing || []), []);
  const m0 = H.missingNow(PS);
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Render.frame(cc, S, Object.assign({ loc: 'zuhause' }, H.VIEW), { maxZ: PS.Z.UI - 1 });
  assert.deepStrictEqual(eigene(H.missingSince(PS, m0)), []);
  assert.ok(cc.sprites.some((n) => n.startsWith('pose.' + ID + ':vorlesen.over.')), 'Buch');
  assert.ok(cc.sprites.some((n) => n.startsWith('pose.' + ID + ':zuhoeren.over.')), 'Bilderblase');
});

test('Spielstand: Unsinn wird gesäubert, Daten überleben hin und zurück und ohne das Pack', () => {
  const { g, S, def } = spiel();
  assert.deepStrictEqual(plain(def.save.sanitize(null)), { zaehler: {}, beste: [], necken: {}, dreh: 0 });
  assert.deepStrictEqual(plain(def.save.sanitize({ zaehler: { umarmen: 'x', witz: 3.7, boese: 5 }, beste: ['a|b', 5, 'a|b', '<x>|y'],
    necken: { 'a|b': { von: 'a', t: 'q' }, zz: { von: 1 } }, dreh: -4 })),
  { zaehler: { witz: 3 }, beste: ['a|b'], necken: { 'a|b': { von: 'a', t: 0 } }, dreh: 0 });
  assert.deepStrictEqual(plain(def.save.sanitize([1, 2]).beste), []);
  S.ext[ID] = def.save.sanitize({ zaehler: { umarmen: 4 }, beste: ['mama|papa'] });
  g.run(5).check();
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload();
  assert.deepStrictEqual(plain(wieder.S.ext[ID].beste), ['mama|papa']);
});

test('Ohne optionale Packs und mit Geld aus: 10 min Simulation und Fuzz ohne Fehler', () => {
  const { g, PS } = spiel({ seed: 9 });
  assert.strictEqual(PS.Wallet.enabled(g.S), false);
  g.run(600).check();
  g.fuzz(60, { checkEvery: 5 });
  assert.ok(PS.Packs.has(ID));
});
