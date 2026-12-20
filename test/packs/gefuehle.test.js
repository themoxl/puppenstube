// Tests für das Pack „Gefühle“ (src/packs/35-gefuehle.js). Die Logik wird meist direkt geprüft (Dienst,
// Ereignisse über PS.emit, Filter, plan, use.end, tap), die letzten Tests über echtes Kernverhalten (core-v2).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'gefuehle';
const KISSEN = ID + ':kuschelkissen', BILD = ID + ':gefuehlebild';

function spiel(opts) { return H.game(Object.assign({ packs: [ID], seed: 3 }, opts || {})); }
const fig = (g, id) => g.PS.Sim.findChar(g.S, id);
const art = (g, c) => { const x = g.PS.Feelings.current(g.S, c); return x && x.icon ? x.art : null; };
const api = (g) => g.PS.Packs.api(ID);

const dazu = (g, type, level, x) => g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });
function rect(g, o) {
  const r = g.PS.Loc.of(o).objRect(o);
  return Object.assign({ cx: r.x + r.w / 2 }, r);
}

test('Registriert: Dienst feelings, elf Stimmungen mit Gesicht und Symbol, Töne, Dinge (ohne optionale Packs)', () => {
  const g = spiel();
  const P = g.PS.Packs, R = g.PS.R;
  assert.ok(P.has(ID));
  assert.deepStrictEqual(Array.from(P.errors(), (e) => e.id + ': ' + e.msg), []);
  assert.strictEqual(P.provider('feelings').id, ID);
  const moods = Object.keys(R.moods).filter((n) => P.owner('moods', n) === ID);
  assert.strictEqual(moods.length, 11);
  const kernGesichter = ['happy', 'sad', 'sleep', 'wow', 'open', 'neutral'];
  for (const n of moods) {
    const m = R.moods[n];
    assert.ok(R.icons[m.icon], n + ': Symbol ' + m.icon);
    assert.ok(kernGesichter.includes(m.face) || typeof R.faces[m.face] === 'function', n + ': Gesicht ' + m.face);
  }
  for (const s of ['mood_up', 'mood_pout', 'mood_shy', 'mood_wow', 'mood_idea', 'mood_sigh', 'mood_hop', 'pillow_squish']) {
    assert.ok(g.PS.audio.has(ID + ':' + s), s);
  }
  // Geld aus bzw. ohne geld: das Bild hat einen Preis, kostet aber nichts; das Kissen ist gratis
  assert.strictEqual(g.PS.Wallet.price(BILD), 4);
  assert.strictEqual(g.PS.Wallet.price(KISSEN), 0);
  assert.strictEqual(g.PS.Wallet.pay(g.S, 4, { why: 'test' }), true);
  // Belegungsplan: Kissen unter der Treppe bei x 141, die Kellertür von ausbau (ab 155) bleibt frei
  const k = g.S.objects.find((o) => o.type === KISSEN);
  assert.strictEqual(k.x, 141);
  assert.ok(k.x + R.types[KISSEN].w <= 155);
});

test('Stärkster Anlass gewinnt, bei Gleichstand der neueste; höchstens 5 Anlässe; sie laufen ab', () => {
  const g = spiel(), S = g.S, kind = fig(g, 'kind');
  assert.strictEqual(art(g, kind), null);                                   // ohne Anlass: Kern-Stimmung
  assert.strictEqual(g.PS.Feelings.current(S, kind).icon, null);
  g.PS.Feelings.cause(S, kind, 'zufrieden', { staerke: 1, dauer: 30 });
  g.PS.Feelings.cause(S, kind, 'stolz', { staerke: 3, dauer: 20, grund: 'stern' });
  g.PS.Feelings.cause(S, kind, 'verspielt', { staerke: 2 });
  assert.strictEqual(art(g, kind), 'stolz');
  const cur = g.PS.Feelings.current(S, kind);
  assert.strictEqual(cur.art + ' ' + cur.icon, 'stolz ' + ID + ':glanzstern');
  g.PS.Feelings.cause(S, kind, 'glücklich', { staerke: 3 });                 // Umlaut geht auch, neuer gewinnt
  assert.strictEqual(art(g, kind), 'gluecklich');
  for (const a of ['inspiriert', 'aufgeregt', 'muede', 'verlegen']) g.PS.Feelings.cause(S, kind, a, { staerke: 2 });
  assert.ok(kind.ext[ID].a.length <= 5);
  assert.strictEqual(art(g, kind), 'gluecklich');
  g.PS.Feelings.cause(S, kind, 'quatsch', { staerke: 3 });                  // Unbekanntes wird ignoriert
  assert.ok(!kind.ext[ID].a.some((e) => e.art === 'quatsch'));
  S.time += 1000;                                                           // alles abgelaufen
  assert.strictEqual(art(g, kind), null);
  g.PS.Packs.def(ID).tickSlow(S);
  assert.strictEqual(kind.ext[ID].a.length, 0);
});

test('Schwierige Gefühle: höchstens 60 s, weichen positivem Anlass ab Stärke 2, Elternschalter aus', () => {
  const g = spiel(), S = g.S, papa = fig(g, 'papa'), F = g.PS.Feelings;
  F.cause(S, papa, 'grummelig', { staerke: 3, dauer: 500 });
  const e = papa.ext[ID].a.find((x) => x.art === 'grummelig');
  assert.ok(e.bis - S.time <= 60);
  S.time += 50;
  F.cause(S, papa, 'grummelig', { staerke: 3, dauer: 60 });                 // auffrischen verlängert nicht über 60 s
  assert.ok(e.bis - e.t <= 60);
  F.cause(S, papa, 'zufrieden', { staerke: 1 });                            // schwach: grummelig bleibt
  assert.strictEqual(art(g, papa), 'grummelig');
  F.cause(S, papa, 'gluecklich', { staerke: 2, grund: 'umarmung' });       // Umarmung hilft sofort
  assert.strictEqual(art(g, papa), 'gluecklich');
  assert.ok(!papa.ext[ID].a.some((x) => x.art === 'grummelig'));
  g.PS.Settings.set(ID, 'schwierige', false);
  F.cause(S, papa, 'traurig', { staerke: 3 });
  assert.ok(!papa.ext[ID].a.some((x) => x.art === 'traurig'));
  // von selbst (tickSlow): müde bei wenig Energie
  const kind = fig(g, 'kind');
  kind.needs.energy = 10;
  g.PS.Packs.def(ID).tickSlow(S);
  assert.strictEqual(art(g, kind), 'muede');
});

test('Stimmungen: nur das Siegergefühl besteht seinen Test; api aktuell/symbol/liste/beruhigen', () => {
  const g = spiel(), S = g.S, mama = fig(g, 'mama'), R = g.PS.R;
  g.PS.Feelings.cause(S, mama, 'verlegen', { staerke: 2, grund: 'kitzeln' });
  const ok = Object.keys(R.moods).filter((n) => n.indexOf(ID + ':') === 0 && R.moods[n].test(S, mama));
  assert.deepStrictEqual(ok, [ID + ':verlegen']);
  assert.strictEqual(R.moods[ID + ':verlegen'].face, ID + ':shy');
  const a = api(g).aktuell(S, 'mama');
  assert.strictEqual(a.art, 'verlegen');
  assert.strictEqual(a.grund, ID + ':feder');
  assert.strictEqual(api(g).symbol('grummelig'), ID + ':igel');
  assert.strictEqual(api(g).liste(S, mama).length, 1);
  api(g).beruhigen(S, mama);
  assert.strictEqual(api(g).aktuell(S, mama), null);
});

test('Kern-Ereignisse werden zu Anlässen (Benutzen, Aufwecken, Plaudern, Hochheben, Herz, Kitzeln, Geschenk, Abschied)', () => {
  const g = spiel(), S = g.S, PS = g.PS;
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => fig(g, id));
  const obj = (id) => PS.Sim.findObj(S, id);
  PS.emit('objectUseEnd', { S, c: kind, o: obj('spielkiste'), slot: 0, interrupted: false, t: 6 });
  assert.strictEqual(art(g, kind), 'verspielt');
  PS.emit('objectUseEnd', { S, c: papa, o: obj('doppelbett'), slot: 0, interrupted: true, t: 3 });
  assert.strictEqual(art(g, papa), 'grummelig');                            // aufgeweckt: kurz grummelig
  PS.emit('objectUseEnd', { S, c: mama, o: obj('staffelei'), slot: 0, interrupted: false, t: 7 });
  assert.strictEqual(art(g, mama), 'inspiriert');
  PS.emit('chatEnd', { S, a: papa, b: mama });
  assert.strictEqual(art(g, papa), 'gluecklich');                           // Plaudern hilft ein bisschen …
  assert.ok(papa.ext[ID].a.some((x) => x.art === 'grummelig'));            // … vertreibt grummelig aber nicht
  PS.emit('relChanged', { S, a: papa, b: mama, f: 41, prev: 38 });          // ein Herz dazu
  assert.strictEqual(art(g, papa), 'gluecklich');
  assert.ok(!papa.ext[ID].a.some((x) => x.art === 'grummelig'));
  assert.strictEqual(api(g).aktuell(S, papa).staerke, 3);
  PS.emit('charPickedUp', { S, c: kind });
  assert.strictEqual(art(g, kind), 'aufgeregt');
  for (let i = 0; i < 3; i++) { S.time += 0.3; PS.emit('charSelected', { S, c: kind }); }
  assert.strictEqual(art(g, kind), 'verlegen');                             // dreimal getippt = gekitzelt
  api(g).beruhigen(S, kind);
  kind.ext[ID].ruhe = 0;
  PS.emit('itemGiven', { S, to: kind, item: 'x', data: null });
  assert.strictEqual(art(g, kind), 'gluecklich');
  api(g).beruhigen(S, null);
  for (const c of S.chars) c.ext[ID].ruhe = 0;
  PS.emit('charRemoved', { S, c: { id: 'gast', needs: {}, loc: 'zuhause' }, reason: 'besuch-ende' });
  assert.strictEqual(art(g, mama), 'traurig');                              // Besuch geht: kurz traurig
  PS.emit('charRemoved', { S, c: { id: 'gast2', needs: {}, loc: 'zuhause' }, reason: 'arbeit' });
  assert.ok(S.particles.length > 0);
});

test('Wirkung: grummelig umarmt lieber, aufgeregt läuft schneller; Elternschalter „Wirkung“ aus', () => {
  const g = spiel(), S = g.S, PS = g.PS, kind = fig(g, 'kind');
  PS.Feelings.cause(S, kind, 'grummelig', { staerke: 2 });
  assert.strictEqual(PS.filter('actionScore', 30, { S, c: kind, action: 'kern:umarmen' }), 60);
  assert.strictEqual(PS.filter('actionScore', 30, { S, c: kind, action: 'kern:schlendern' }), 30);
  PS.Feelings.cause(S, kind, 'verspielt', { staerke: 3 });
  assert.strictEqual(PS.filter('actionScore', 20, { S, c: kind, action: 'kern:objekt', target: 'spielkiste' }), 30);
  PS.Feelings.cause(S, kind, 'aufgeregt', { staerke: 3 });
  assert.ok(PS.filter('walkSpeed', 34, { S, c: kind }) > 34);
  PS.Settings.set(ID, 'wirkung', false);
  assert.strictEqual(PS.filter('walkSpeed', 34, { S, c: kind }), 34);
  assert.strictEqual(PS.filter('actionScore', 30, { S, c: kind, action: 'kern:umarmen' }), 30);
});

test('Kuschelkissen: Antippen quetscht mit Herzen, Cmd.use bringt die Figur hin, danach glücklich', () => {
  const g = spiel(), S = g.S, PS = g.PS, kind = fig(g, 'kind');
  const o = dazu(g, KISSEN, 0, 380), t = PS.R.types[KISSEN];
  const n0 = S.particles.length;
  t.tap(S, o, rect(g, o));
  assert.ok(o.state.wiggle > 0);
  assert.ok(S.particles.length > n0);
  PS.Feelings.cause(S, kind, 'traurig', { staerke: 2 });
  assert.strictEqual(t.use.appeal(S, kind, o), 4);                          // traurig sucht das Kissen
  assert.ok(PS.Sim.Cmd.use(S, kind, o));
  let benutzt = false;
  for (let i = 0; i < 80 && !benutzt; i++) { g.run(0.5); benutzt = kind.mode === 'use' && kind.use && kind.use.objId === o.id; }
  assert.ok(benutzt, 'Kind kuschelt mit dem Kissen');
  g.run(10);                                                                  // der Kern ruft use.end
  assert.strictEqual(art(g, kind), 'gluecklich');
  g.check();
});

test('Gefühlebild: Antippen wechselt das Gesicht reihum, Anschauen steckt mit diesem Gefühl an', () => {
  const g = spiel(), S = g.S, PS = g.PS, mama = fig(g, 'mama');
  const o = dazu(g, BILD, 1, 272), t = PS.R.types[BILD];
  const gesehen = [];
  for (let i = 0; i < 5; i++) { t.tap(S, o, rect(g, o)); gesehen.push(o.state.bild); }
  assert.deepStrictEqual(gesehen, [1, 2, 3, 4, 0]);
  o.state.bild = 2;
  t.use.end(S, mama, o, false);
  assert.strictEqual(art(g, mama), 'verlegen');
  o.state.bild = 1;
  t.use.end(S, mama, o, false);
  assert.strictEqual(art(g, mama), 'inspiriert');
});

test('Eigene Aktionen planen: trösten, angeben, Freudensprung, kichern, schmollen', () => {
  const g = spiel(), S = g.S, PS = g.PS, A = PS.R.actions;
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => fig(g, id));
  const ctx = { chars: S.chars, objects: S.objects, pets: [] };
  for (const c of S.chars) c.mode = 'idle';
  assert.strictEqual(A[ID + ':troesten'].plan(S, mama, ctx), null);           // niemand braucht Trost
  PS.Feelings.cause(S, kind, 'traurig', { staerke: 2 });
  const p = A[ID + ':troesten'].plan(S, mama, ctx);
  assert.ok(p && p.score > 0 && p.target === 'kind');
  PS.Feelings.cause(S, papa, 'stolz', { staerke: 2 });
  assert.ok(A[ID + ':angeben'].plan(S, papa, ctx).score > 0);
  PS.Feelings.cause(S, mama, 'aufgeregt', { staerke: 2 });
  assert.ok(A[ID + ':freudensprung'].plan(S, mama, ctx));
  PS.Feelings.cause(S, mama, 'verlegen', { staerke: 3 });
  assert.ok(A[ID + ':kichern'].plan(S, mama, ctx));
  PS.Feelings.cause(S, papa, 'grummelig', { staerke: 3 });
  assert.ok(A[ID + ':schmollen'].plan(S, papa, ctx));
  assert.strictEqual(A[ID + ':umarmt'].plan(S, papa, ctx), null);            // nur Etikett
  // done: Trösten macht beide glücklich
  A[ID + ':troesten'].done(S, mama, { who: 'kind' }, false);
  assert.strictEqual(art(g, kind), 'gluecklich');
  assert.ok(api(g).liste(S, mama).some((e) => e.art === 'gluecklich'));
});

test('Spielstand: sanitize mit Unsinn, loaded säubert Figurendaten, hin und zurück', () => {
  const g = spiel(), S = g.S, def = g.PS.Packs.def(ID);
  const leer = def.save.sanitize(undefined, 0, S);
  assert.strictEqual(Object.keys(leer.zaehler).length, 11);
  assert.strictEqual(leer.zaehler.gluecklich, 0);
  for (const junk of [null, 'x', [1, 2], { zaehler: 'viel' }, { zaehler: { gluecklich: 'viel', stolz: -3, fremd: 9, zufrieden: 7.8 } }]) {
    const d = def.save.sanitize(junk, 1, S);
    assert.strictEqual(d.zaehler.gluecklich, 0);
    assert.strictEqual(d.zaehler.stolz, 0);
    assert.ok(!('fremd' in d.zaehler));
  }
  assert.strictEqual(def.save.sanitize({ zaehler: { zufrieden: 7.8 } }, 1, S).zaehler.zufrieden, 7);
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => fig(g, id));
  mama.ext = { [ID]: { a: [{ art: 'stolz', staerke: 9, bis: S.time + 1e9, t: 'x' }, { art: 'nix', bis: 5 }, 7, null], z: 'heute' } };
  papa.ext = { [ID]: 'kaputt' };
  kind.ext = { [ID]: { a: [{ art: 'grummelig', staerke: 2, bis: S.time + 500, t: S.time - 100 }] } };
  def.loaded(S);
  assert.strictEqual(mama.ext[ID].a.length, 1);
  assert.strictEqual(mama.ext[ID].a[0].staerke, 3);
  assert.ok(mama.ext[ID].a[0].bis <= S.time + 180);
  assert.ok(!(ID in papa.ext));
  assert.ok(kind.ext[ID].a[0].bis <= S.time + 60);
  g.roundtrip();
  assert.doesNotThrow(() => JSON.stringify(S));
});

test('Zeichnen ohne Bilder (Rückfall bis H3): Gesichter, Posen-Overlays, Partikel und Anzeige ohne Zufall und NaN, im Budget', () => {
  const g = spiel({ art: false }), S = g.S, PS = g.PS, R = PS.R, kind = fig(g, 'kind');
  const cc = PS.Debug.countingContext();
  PS.Feelings.cause(S, kind, 'stolz', { staerke: 3, grund: 'stern' });     // Partikel: Zufall vor der Messung
  PS.Art.begin(cc, H.VIEW);
  const r0 = PS.U.rngCalls();
  const own = (reg) => Object.keys(R[reg]).filter((n) => PS.Packs.owner(reg, n) === ID);
  for (const n of own('faces')) { cc.reset(); R.faces[n](100, 100, 9, 8, kind); assert.ok(cc.counts.fillRect <= 12, n); }
  const F = { x: 100, y: 150, t: 0.7, bx: 96, bw: 7, bh: 5, bodyTop: 136, headTop: 128, hw: 9, hh: 8, look: kind.look, out: { shirt: '#fffaf2' } };
  for (const n of own('poses')) {
    const p = R.poses[n];
    if (p.overlay) { cc.reset(); p.overlay(S, kind, F); assert.ok(cc.counts.fillRect > 0 && cc.counts.fillRect <= 10, n); }
    if (p.arms) assert.strictEqual(p.arms(0.3, kind).length, 2);
  }
  for (const n of own('particles')) {
    cc.reset();
    R.particles[n](PS.Art, { kind: n, t: 0.4, life: 1, seed: 0.6, color: null }, 50, 50);
    assert.ok(cc.counts.fillRect > 0 && cc.counts.fillRect <= 3, n);
    assert.strictEqual(cc.counts.drawImage, 0, n);
  }
  for (const t of [KISSEN, BILD]) {
    const r = g.draw(t, { state: { wiggle: 1 } });
    assert.ok(r.fillRect > 0 && r.drawImage === 0, t + ': alte draw-Funktion');
  }
  PS.Art.begin(cc, H.VIEW);                                                  // g.draw nimmt einen eigenen Kontext
  cc.reset();
  R.ui.selHud.find((h) => h.id === ID + ':anlass').draw(PS.Art, S, kind, 40, 6);
  assert.ok(cc.counts.fillRect > 0);
  assert.strictEqual(PS.U.rngCalls() - r0, 0);
  assert.strictEqual(cc.counts.nan, 0);
});

// --- HD-Sprites (plan/04 §5, H2 Teil 2): Bilder aus src/packs/35-gefuehle/art/*.json, Schein-Bilder im Harness ---
const SP = (g) => g.PS.Sprites;
const BILDER = ['gluecklich', 'inspiriert', 'verlegen', 'muede', 'stolz'];

test('HD: jeder Typ zeichnet über sprite, alle Zustände bei Tag und Nacht, ohne fehlende Frames und ohne Rechtecke', () => {
  const g = spiel(), PS = g.PS, T = PS.R.types;
  const faelle = [[KISSEN, {}, [KISSEN]], [KISSEN, { wiggle: 1.2 }, [KISSEN + '.gedrueckt']]];
  for (let k = 0; k < 5; k++) {
    faelle.push([BILD, { bild: k }, [BILD + '.' + BILDER[k]]]);
    faelle.push([BILD, { bild: k, wiggle: 1 }, [BILD + '.' + BILDER[k], BILD + '.funkeln']]);
  }
  faelle.push([BILD, { bild: 7 }, [BILD + '.' + BILDER[2]]]);                // Unsinn wird reihum gefaltet
  const eigene = Object.keys(T).filter((n) => PS.Packs.owner('types', n) === ID);
  assert.deepStrictEqual(eigene.filter((n) => !T[n].sprite), [], 'Typen ohne sprite');
  for (const [typ, state, want] of faelle) {
    for (const night of [false, true]) {
      const r = g.draw(typ, { state, night });
      const what = typ + ' ' + JSON.stringify(state) + (night ? ' Nacht' : '');
      assert.deepStrictEqual(r.missing, [], what + ': fehlende Frames');
      assert.deepStrictEqual(r.sprites, want, what);
      assert.strictEqual(r.drawImage, want.length, what);
      assert.strictEqual(r.fillRect, 0, what + ': Rechtecke trotz Bild');
      assert.strictEqual(r.nan + r.rngCalls, 0, what);
    }
  }
  // spriteStates: jeder genannte Zustand hat sein Bild in 2w×2h oder mit Anker-Slice
  for (const n of eigene) {
    for (const st of T[n].spriteStates || []) {
      const f = SP(g).frame(n + '.' + st);
      assert.ok(f, n + '.' + st + ' fehlt');
      assert.ok((f.sw === 2 * T[n].w && f.sh === 2 * T[n].h) || f.pivot, n + '.' + st + ': Größe/Anker');
    }
  }
  // Funken: Pivot = linke untere Ecke des Rahmens, ragen je 1 px links und rechts hinaus
  const cc = PS.Debug.countingContext({ log: true });
  PS.Art.begin(cc, H.VIEW);
  T[BILD].overlay(20, 30, 16, 13, { wiggle: 1 });
  assert.deepStrictEqual([...cc.log], ['I ' + BILD + '.funkeln 19 30 18 13 1 ']);   // Arrays aus dem vm-Kontext
  cc.reset();
  T[BILD].overlay(20, 30, 16, 13, { wiggle: 0.2 });
  assert.strictEqual(cc.counts.drawImage + cc.counts.fillRect, 0);
});

test('HD: Posen-Overlays je Kopf-/Rumpfklasse als ein umgefärbtes Bild, Kichern gespiegelt; Baby-Rumpf zeichnet Code', () => {
  const g = spiel(), S = g.S, PS = g.PS, R = PS.R, kind = fig(g, 'kind');
  const cc = PS.Debug.countingContext({ log: true });
  PS.Art.begin(cc, H.VIEW);
  const KOPF = { k8: [8, 7], k9: [9, 8], k10: [10, 9] }, RUMPF = { b6x4: [6, 4], b7x5: [7, 5], b8x7: [8, 7], b8x8: [8, 8] };
  const m0 = H.missingNow(PS);
  // Protokoll 'I <frame> <dx> <dy> <dw> <dh> <alpha> <pal>'; Spiegeln über PS.Sprites.draw mitgeschrieben
  const flips = [];
  const zeichne = (pose, F) => {
    cc.reset(); flips.length = 0;
    const sd = PS.Sprites.draw;
    PS.Sprites.draw = function (gg, n, x, y, o) { flips.push(!!(o && o.flip)); return sd.apply(this, arguments); };
    try { R.poses[pose].overlay(S, kind, F); } finally { PS.Sprites.draw = sd; }
    return cc;
  };
  const lage = (l) => l.split(' ').slice(2, 7).join(' ');
  for (const k of Object.keys(KOPF)) {
    for (const dir of [1, -1]) {
      for (const t of [0.1, 0.7]) {
        const [hw, hh] = KOPF[k];
        const F = { x: 100, y: 150, t, dir, bx: 96, bw: 7, bh: 5, bodyTop: 136, headTop: 128, hw, hh, look: kind.look, out: { shirt: '#5b9bd5' } };
        const c = zeichne(ID + ':haende_vors_gesicht', F);
        assert.strictEqual(c.counts.fillRect, 0, k);
        assert.strictEqual(c.counts.drawImage, 1, k);
        const frame = 'pose.' + ID + ':haende_vors_gesicht.over.' + k + '.' + (Math.floor(t * 2) & 1);
        assert.ok(SP(g).has(frame), frame);
        assert.strictEqual(c.log[0].split(' ')[1], frame, c.log[0]);
        assert.ok(c.log[0].includes(' pose.' + ID + ':haende_vors_gesicht.over.' + k + '|'), c.log[0]);   // umgefärbt
        assert.deepStrictEqual(flips.slice(), [dir < 0], c.log[0]);
        // linke obere Ecke = Kopfecke mit Umriss, Größe (hw+2)×(hh+2)
        assert.strictEqual(lage(c.log[0]), (100 - (hw >> 1) - 1) + ' 127 ' + (hw + 2) + ' ' + (hh + 2) + ' 1', c.log[0]);
      }
    }
  }
  for (const b of Object.keys(RUMPF)) {
    const [bw, bh] = RUMPF[b];
    const F = { x: 100, y: 150, t: 0.3, dir: 1, bx: 96, bw, bh, bodyTop: 136, headTop: 128, hw: 9, hh: 8, look: kind.look, out: { shirt: '#5b9bd5' } };
    let c = zeichne(ID + ':haende_in_die_huefte', F);
    assert.strictEqual(c.counts.fillRect + ' ' + c.counts.drawImage, '0 1', b);
    assert.ok(c.log[0].includes('pose.' + ID + ':haende_in_die_huefte.over.' + b + '|'), c.log[0]);
    assert.strictEqual(lage(c.log[0]), '91 135 ' + (bw + 10) + ' ' + (bh + 2) + ' 1', c.log[0]);
    c = zeichne(ID + ':arme_verschraenkt', F);
    assert.strictEqual(c.counts.fillRect + ' ' + c.counts.drawImage, '0 1', b);
    assert.strictEqual(lage(c.log[0]), '95 135 ' + (bw + 2) + ' ' + (bh + 2) + ' 1', c.log[0]);
  }
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
  // dieselbe Figurenfarbe: ein Umfärbe-Schlüssel (Cache), andere Hemdfarbe: ein neuer
  const F = { x: 100, y: 150, t: 0.3, dir: 1, bx: 96, bw: 8, bh: 8, bodyTop: 136, headTop: 128, hw: 10, hh: 9, look: kind.look, out: { shirt: '#5b9bd5' } };
  const key = (shirt) => { F.out = { shirt }; return zeichne(ID + ':arme_verschraenkt', F).log[0].split('|')[1].split('@')[0]; };
  assert.strictEqual(key('#5b9bd5'), key('#5b9bd5'));
  assert.notStrictEqual(key('#5b9bd5'), key('#e5534b'));
  // Satz der Figur aus 41-figuren.js (hd/figuren: F.pal { sig, map }) wird übernommen
  const ohneSatz = key('#5b9bd5');
  F.pal = { sig: 'fig|test', map: { '#c040b8': '#e5534b' }, keys: {} };
  const mitSatz = zeichne(ID + ':arme_verschraenkt', F).log[0];
  assert.ok(mitSatz.includes('over.b8x8|') && !mitSatz.includes(ohneSatz), mitSatz);
  delete F.pal;
  // Baby (Rumpf 6×3) hat kein Bild: Code wie bisher
  const baby = { x: 100, y: 150, t: 0.3, dir: 1, bx: 97, bw: 6, bh: 3, bodyTop: 140, headTop: 133, hw: 8, hh: 7, look: kind.look, out: { shirt: '#5b9bd5' } };
  const c = zeichne(ID + ':haende_in_die_huefte', baby);
  assert.ok(c.counts.fillRect > 0 && c.counts.drawImage === 0);
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
});

test('HD: Partikel als Bild (Konfetti je Farbe und Lage, Funke, Idee, Blütenblatt), fremde Farbe als Rechteck', () => {
  const g = spiel(), PS = g.PS, R = PS.R;
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, H.VIEW);
  const one = (kind, p) => {
    cc.reset();
    R.particles[kind](PS.Art, Object.assign({ kind, t: 0, life: 1, seed: 0, color: null }, p), 50, 50);
    return { counts: cc.counts, sprites: [...cc.sprites] };
  };
  const KONF = [PS.C.pink, PS.C.blue, PS.C.yellow, PS.C.green, PS.C.purple];
  for (let i = 0; i < 5; i++) {
    const seed = i / 5 + 0.01;
    for (const [t, n] of [[0, 1], [0.25, 0]]) {
      const c = one(ID + ':konfetti', { seed, t: t - seed });              // Purzeln: floor(t·4 + seed·4) % 2
      assert.deepStrictEqual(c.sprites, ['p.' + ID + ':konfetti.v' + i + '.' + n], 'Konfetti ' + i + ' t ' + t);
      assert.strictEqual(c.counts.fillRect, 0);
      assert.strictEqual(one(ID + ':konfetti', { color: KONF[i], t }).sprites[0].slice(0, -2), 'p.' + ID + ':konfetti.v' + i);
    }
  }
  assert.deepStrictEqual(one(ID + ':funke').sprites, ['p.' + ID + ':funke']);
  assert.deepStrictEqual(one(ID + ':idee').sprites, ['p.' + ID + ':idee']);
  assert.deepStrictEqual(one(ID + ':blatt', { t: 0.2 }).sprites, ['p.' + ID + ':blatt.0']);
  assert.deepStrictEqual(one(ID + ':blatt', { t: 0.7 }).sprites, ['p.' + ID + ':blatt.1']);
  const fremd = one(ID + ':konfetti', { color: '#123456' });
  assert.ok(fremd.counts.fillRect === 1 && fremd.counts.drawImage === 0);
  // über den Kern (drawParticles): ein drawImage je Partikel
  const S = { particles: [{ kind: ID + ':funke', x: 100, y: 100, vx: 0, vy: 0, t: 0.1, life: 1, color: null, g: 0, floor: null, seed: 0.5, loc: 'zuhause' }] };
  cc.reset();
  PS.Art.drawParticles(S, Object.assign({ loc: 'zuhause' }, H.VIEW));
  assert.strictEqual(cc.counts.drawImage + ' ' + cc.counts.fillRect, '1 0');
});

test('HD: Symbole als icon.gefuehle:* (14×14), Anzeige oben links zeichnet das Bild des Anlasses', () => {
  const g = spiel(), PS = g.PS, R = PS.R, kind = fig(g, 'kind');
  const eigene = Object.keys(R.icons).filter((n) => PS.Packs.owner('icons', n) === ID);
  assert.strictEqual(eigene.length, 24);
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, H.VIEW);
  for (const n of eigene) {
    assert.deepStrictEqual({ ...SP(g).size('icon.' + n) }, { w: 14, h: 14 }, n);
    cc.reset();
    PS.Art.icon(n, 10, 10);
    PS.Art.uiIcon(n, 10, 10);
    assert.deepStrictEqual([...cc.sprites], ['icon.' + n, 'icon.' + n], n);
    assert.strictEqual(cc.counts.fillRect, 0, n);
  }
  PS.Feelings.cause(g.S, kind, 'verlegen', { staerke: 2, grund: 'kitzeln' });
  cc.reset();
  R.ui.selHud.find((h) => h.id === ID + ':anlass').draw(PS.Art, g.S, kind, 40, 6);
  assert.deepStrictEqual([...cc.sprites], ['icon.' + ID + ':feder']);
  assert.strictEqual(cc.counts.fillRect, 2);                                // Stärke-Punkte bleiben Code
});

test('HD vorbereitet: Gesichter fig.gesicht.<k8|k9|k10>.<name> mit Anker Mitte oben (für 41-figuren.js aus hd/figuren)', () => {
  const g = spiel(), PS = g.PS, R = PS.R;
  const eigene = Object.keys(R.faces).filter((n) => PS.Packs.owner('faces', n) === ID);
  assert.strictEqual(eigene.length, 7);
  for (const n of eigene) {
    assert.strictEqual(typeof R.faces[n], 'function', n + ': Mischbetrieb, Funktion bleibt');
    for (const [k, hw, hh] of [['k8', 8, 7], ['k9', 9, 8], ['k10', 10, 9]]) {
      for (const name of ['fig.gesicht.' + k + '.' + n].concat(n === ID + ':muede' ? ['fig.gesicht.' + k + '.' + n + '.gaehnen'] : [])) {
        const f = SP(g).frame(name);
        assert.ok(f, name);
        assert.deepStrictEqual([f.sw, f.sh, f.px, f.py, f.pivot], [2 * hw, 2 * hh, hw, 0, true], name);
      }
    }
  }
});

// --- über echtes Kernverhalten (core-v2) ---
test('HD: Gesichter und Posen-Overlays nur in KEY-Farben aus tools/pixel/lib.mjs (alle Töne vom Kern umgefärbt)', async () => {
  const path = require('path'), { pathToFileURL } = require('url');
  const lib = await import(pathToFileURL(path.join(H.ROOT, 'tools', 'pixel', 'lib.mjs')).href);
  const K = lib.KEY, P = lib.PAL;
  // Feste Töne: Umriss, Augenglanz, weiche Linie (Gähn-/Schmoll-Striche); alles andere muss eine Schlüsselfarbe sein
  const erlaubt = new Set([].concat(K.skin, K.hair, K.cloth1, K.cloth2, K.cheek, [K.eye, K.mouth, P.ink, P.eyeHi, P.inkSoft]));
  const img = lib.readPNG(path.join(H.ROOT, 'src', 'packs', '35-gefuehle', 'art', 'gefuehle-figur.png'));
  const fremd = new Set();
  for (const p of img.px) if (p && !erlaubt.has(p)) fremd.add(p);
  assert.deepStrictEqual([...fremd], [], 'Farben außerhalb von KEY');
});

test('Cmd.tapObj ruft die Tipp-Funktionen von Kissen und Bild', () => {
  const g = spiel();
  const b = dazu(g, BILD, 1, 272);
  g.PS.Sim.Cmd.tapObj(g.S, b);
  assert.strictEqual(b.state.bild, 1);
});
test('Hochheben sendet charPickedUp → aufgeregt; g.rank zeigt troesten für eine traurige Figur', () => {
  const g = spiel(), kind = fig(g, 'kind'), mama = fig(g, 'mama');
  g.PS.Sim.Cmd.pickUp(g.S, kind);
  assert.strictEqual(art(g, kind), 'aufgeregt');
  g.PS.Sim.Cmd.drop(g.S, kind, kind.x, kind.y);
  g.run(3);
  g.PS.Sim.cancel(g.S, kind);                                               // steht wieder frei (ansprechbar)
  g.PS.Feelings.cause(g.S, kind, 'traurig', { staerke: 3 });
  for (const n in mama.needs) mama.needs[n] = 90;
  assert.ok(g.rank(mama).some((p) => p.id === ID + ':troesten'));
});
test('Anlässe überstehen Speichern und Laden, auch ohne das Pack dazwischen', () => {
  const g = spiel();
  g.PS.Feelings.cause(g.S, fig(g, 'kind'), 'stolz', { staerke: 3, dauer: 100 });
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload();
  assert.strictEqual(art(wieder, fig(wieder, 'kind')), 'stolz');
});

test('Spielstand rundet gameTime auf 3 Stellen: Anlässe von eben (t, z, bis, ruhe) bleiben nach Hin und Zurück gleich', () => {
  const g = spiel(), S = g.S, F = g.PS.Feelings;
  g.run(1);
  S.gameTime = 100.0004;                                                    // gespeichert als 100
  F.cause(S, fig(g, 'kind'), 'stolz', { staerke: 2, dauer: 180 });          // bis = jetzt + Höchstdauer
  F.cause(S, fig(g, 'papa'), 'grummelig', { staerke: 2, dauer: 60 });       // schwer: jetzt + 60
  F.cause(S, fig(g, 'mama'), 'zufrieden', { staerke: 1 });
  api(g).beruhigen(S, fig(g, 'mama'));                                      // ruhe = jetzt + 150
  fig(g, 'papa').ext[ID].a.push({ art: 'stolz', staerke: 1, bis: 1e9, t: 1e9 });   // Unsinn: genau auf die Grenze
  g.PS.Packs.def(ID).loaded(S);
  g.roundtrip();
  assert.strictEqual(fig(g, 'kind').ext[ID].a[0].bis, 280.0004);
  assert.deepStrictEqual([fig(g, 'papa').ext[ID].a[1].bis, fig(g, 'papa').ext[ID].a[1].t], [280.0004, 100.0004]);
});
