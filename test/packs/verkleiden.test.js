// Tests für das Pack „verkleiden“ (Verkleidekiste & Frisiersalon). Schlank nach Elternwunsch „Gas geben“.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'verkleiden';
const T = (s) => ID + ':' + s;

function spiel(opts) {
  return H.game(Object.assign({ packs: [ID], seed: 3 }, opts || {}));
}
function neu(g, type, x, level) {
  return g.PS.World.addObject(g.S, { type, loc: 'zuhause', level: level == null ? 1 : level, x: x == null ? 151 : x });
}
const tippen = (g, o) => g.PS.Sim.Cmd.tapObj(g.S, o);
const vk = (c) => (c.ext && c.ext[ID]) || {};

test('Pack aktiviert: Typen, Posen, Klänge, Partikel, Symbole, Schichten, Frisuren', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.strictEqual(PS.Packs.errors().length, 0);
  for (const t of ['kostuemkiste', 'frisierstuhl', 'salonspiegel', 'schminktisch', 'kostuemstaender']) assert.ok(PS.R.types[T(t)], t);
  for (const p of ['anprobieren', 'frisieren', 'schminken', 'drehen', 'rolle', 'malen']) assert.ok(PS.R.poses[T(p)], p);
  for (const s of ['dress_poof', 'dress_fanfare', 'hair_snip', 'hair_dryer', 'dino_roar_cute']) assert.ok(PS.audio.has(T(s)), s);
  assert.strictEqual(PS.R.charLayers.filter((l) => l.id.indexOf(ID + ':') === 0).length, 5);
  assert.ok(Object.keys(PS.R.looks.hairStyle).filter((n) => n.indexOf(ID + ':') === 0).length >= 8);
  assert.strictEqual(PS.Packs.api(ID).kostueme().length, 11);
});

test('Antippen: Kiste purzelt und wechselt durch, Stuhl dreht, Spiegel leuchtet, Töpfchen klimpern, Ständer schwingt', () => {
  const g = spiel();
  const S = g.S;
  S.time = 5;
  const kiste = neu(g, T('kostuemkiste'));
  const z0 = kiste.state.zeigt;
  let p0 = S.particles.length;
  tippen(g, kiste);
  assert.ok(kiste.state.open > 0 && kiste.state.zeigt !== z0 && S.particles.length > p0);
  const stuhl = neu(g, T('frisierstuhl'), 300);
  tippen(g, stuhl);
  assert.strictEqual(stuhl.state._dreh, S.time);
  const spiegel = neu(g, T('salonspiegel'), 320);
  tippen(g, spiegel);
  assert.strictEqual(spiegel.state.on, true);
  tippen(g, spiegel);
  assert.strictEqual(spiegel.state.on, false);
  const tisch = neu(g, T('schminktisch'), 340);
  p0 = S.particles.length;
  tippen(g, tisch);
  assert.ok(tisch.state._klimper === S.time && S.particles.length > p0);
  const st = neu(g, T('kostuemstaender'), 360);
  tippen(g, st);
  assert.strictEqual(st.state._schwing, S.time);
  g.check();
  // Zähler in eigenen persist-Feldern (nicht in v, das der Kern bei Grundhaus-Typen auf 0–1 kappt)
  tippen(g, kiste); tippen(g, kiste); tippen(g, tisch);
  assert.deepStrictEqual([kiste.state.zeigt, tisch.state.topf, kiste.state.v, tisch.state.v], [3, 2, 0, 0]);
  const g2 = g.reload(), von = (t) => g2.S.objects.find((o) => o.type === T(t)).state;
  assert.strictEqual(von('kostuemkiste').zeigt, 3);
  assert.strictEqual(von('schminktisch').topf, 2);
});

test('Kind wählt: Durchwechseln an Kiste, Stuhl und Schminktisch (use.end), ohne Auswahl zufällig und „von selbst“', () => {
  const g = spiel();
  const { PS, S } = g;
  const kind = PS.Sim.findChar(S, 'kind'), mama = PS.Sim.findChar(S, 'mama');
  const kiste = neu(g, T('kostuemkiste')), stuhl = neu(g, T('frisierstuhl'), 300), tisch = neu(g, T('schminktisch'), 330);
  S.selectedId = 'kind';
  const ende = (o, c) => PS.R.types[o.type].use.end(S, c, o, false);
  ende(kiste, kind);
  assert.strictEqual(vk(kind).k, 'krone');
  ende(kiste, kind);
  assert.strictEqual(vk(kind).k, 'fee');
  assert.strictEqual(vk(kind).a, undefined);
  const stil = kind.look.hairStyle;
  ende(stuhl, kind);
  assert.notStrictEqual(kind.look.hairStyle, stil);
  ende(tisch, kind);
  assert.strictEqual(vk(kind).s, 'schnurrhaare');
  // Mama ist nicht ausgewählt: zufälliges Kostüm „von selbst“, nur Föhn-Wuschel statt neuer Frisur
  const mamaStil = mama.look.hairStyle;
  ende(kiste, mama);
  ende(stuhl, mama);
  assert.ok(vk(mama).k && vk(mama).a === 1);
  assert.strictEqual(mama.look.hairStyle, mamaStil);
  assert.ok(vk(mama).w > 0);
  // Unterbrochen: nichts passiert
  const vorher = vk(kind).k;
  PS.R.types[kiste.type].use.end(S, kind, kiste, true);
  assert.strictEqual(vk(kind).k, vorher);
  g.check();
});

test('Benutzen über Cmd.use: Kind läuft zur Kiste und ist danach verkleidet', () => {
  const g = spiel();
  const { PS, S } = g;
  const kind = PS.Sim.findChar(S, 'kind');
  const kiste = neu(g, T('kostuemkiste'), 260, kind.level);
  S.selectedId = 'kind';
  kind.needs.fun = 30;
  assert.ok(PS.Sim.Cmd.use(S, kind, kiste));
  g.run(25);
  assert.ok(vk(kind).k, 'kein Kostüm');
  assert.ok(kind.needs.fun > 30);
  g.check();
});

test('Bildtafel: Figur auf die Kiste ziehen öffnet die Kostüme, Antippen zieht an, Ständer hängt wieder auf', () => {
  const g = spiel();
  const { PS, S } = g;
  const papa = PS.Sim.findChar(S, 'papa');
  const offen = [];
  PS.UI.panel.open = (spec) => { offen.push(spec); return true; };
  const kiste = neu(g, T('kostuemkiste'));
  assert.strictEqual(PS.R.types[kiste.type].receive(S, kiste, papa), false);   // Kern macht weiter (landen, benutzen)
  assert.strictEqual(offen.length, 1);
  const items = offen[0].tabs[0].items;
  assert.strictEqual(items.length, 12);                                      // 11 Kostüme + ausziehen
  items.find((it) => it.id === T('k-dino')).tap(S);
  assert.strictEqual(vk(papa).k, 'dino');
  // nach Tafelwahl wechselt das Benutzen nicht noch einmal durch
  PS.R.types[kiste.type].use.end(S, papa, kiste, false);
  assert.strictEqual(vk(papa).k, 'dino');
  // Frisiersalon: drei Reiter (Frisur, Farbe, Extras); Rosa wählen
  PS.R.types[T('frisierstuhl')].receive(S, kiste, papa);
  assert.strictEqual(offen[1].tabs.length, 3);
  offen[1].tabs[1].items.find((it) => it.id === T('h-f49ac1')).tap(S);
  assert.strictEqual(papa.look.hair, '#f49ac1');
  // Figur auf den Ständer: Kostüm hängt wieder dort
  const st = neu(g, T('kostuemstaender'), 360);
  PS.R.types[st.type].receive(S, st, papa);
  assert.strictEqual(vk(papa).k, undefined);
  // Ohne Tafel (Stub): kein Fehler, Benutzen wechselt durch
  const kind = PS.Sim.findChar(S, 'kind');
  PS.UI.panel.open = () => false;
  PS.R.types[kiste.type].receive(S, kiste, kind);
  PS.R.types[kiste.type].use.end(S, kind, kiste, false);
  assert.strictEqual(vk(kind).k, 'krone');
  g.check();
});

test('Rolle: Tempo je Kostüm (walkSpeed), Aktion nur verkleidet, Fee schwebt, Waschen und Zubettgehen', () => {
  const g = spiel();
  const { PS, S } = g;
  const api = PS.Packs.api(ID);
  const kind = PS.Sim.findChar(S, 'kind');
  assert.strictEqual(PS.filter('walkSpeed', 30, { S, c: kind }), 30);
  const rolle = PS.R.actions[T('rolle')];
  const ctx = { urgency: () => 50 };
  assert.strictEqual(rolle.plan(S, kind, ctx), null);
  api.anziehen(S, kind, 'raumanzug');
  assert.strictEqual(PS.filter('walkSpeed', 30, { S, c: kind }), 22.5);
  assert.ok(rolle.plan(S, kind, ctx).score > 0);
  // Fee schwebt (Pack-Tick), nur stehend oder gehend
  api.anziehen(S, kind, 'fee');
  kind.mode = 'idle';
  const boden = PS.Loc.of(kind).floorY(kind.level);
  kind.y = boden;
  PS.Packs.def(ID).tick(S, 0.1, 0.1);
  assert.ok(kind.y < boden && kind.y >= boden - 4);
  // Waschen (Tag 'waschen') wäscht Schminke ab, Bett zieht Kostüme „von selbst“ aus, das vom Kind bleibt
  api.schminken(S, kind, 'tiger');
  const mama = PS.Sim.findChar(S, 'mama');
  api.anziehen(S, mama, 'pirat', { auto: true });
  const typMit = (tag) => Object.keys(PS.R.types).find((n) => (PS.R.types[n].tags || []).indexOf(tag) >= 0);
  const wasch = typMit('waschen'), bett = typMit('bett');
  if (wasch) {
    PS.emit('objectUseEnd', { S, c: kind, o: { id: 'w', type: wasch, state: {} }, slot: 0, interrupted: false, t: 3 });
    assert.strictEqual(vk(kind).s, undefined);
  } else assert.ok(api.abwaschen(S, kind));
  if (bett) {
    PS.emit('objectUseStart', { S, c: mama, o: { id: 'b', type: bett, state: {} }, slot: 0 });
    PS.emit('objectUseStart', { S, c: kind, o: { id: 'b', type: bett, state: {} }, slot: 0 });
    assert.strictEqual(vk(mama).k, undefined);
    assert.strictEqual(vk(kind).k, 'fee');
  }
  g.check();
});

test('Autonomie: verkleidete Figuren spielen ihre Rolle (rank)', () => {
  const g = spiel();
  const { PS, S } = g;
  const kind = PS.Sim.findChar(S, 'kind');
  for (const n in kind.needs) kind.needs[n] = 95;
  S.clock = 0.3;
  PS.Packs.api(ID).anziehen(S, kind, 'dino');
  assert.ok(g.rank(kind).some((p) => p.id === T('rolle')));
});

test('Zeichnen der Figuren-Schichten: jedes Kostüm und jede Schminke ohne NaN und Zufall, im Budget', () => {
  const g = spiel();
  const { PS, S } = g;
  const api = PS.Packs.api(ID);
  const c = PS.Sim.findChar(S, 'kind');
  const F = { x: 100, y: 120, hw: 9, hh: 8, bw: 7, bh: 5, lh: 4, bx: 97, legTop: 116, bodyTop: 111, headTop: 104,
    t: 1.3, pose: 'walk', sitting: false, handL: { x: 95, y: 115 }, handR: { x: 105, y: 115 } };
  const layers = PS.R.charLayers.filter((l) => l.id.indexOf(ID + ':') === 0);
  for (const k of api.kostueme()) {
    api.anziehen(S, c, k, { still: true });
    api.schminken(S, c, 'tiger', { still: true });
    api.frisieren(S, c, { schleife: 2, wuschel: true }, { still: true });
    const cc = PS.Debug.countingContext();
    const r0 = PS.U.rngCalls();
    PS.Art.begin(cc, H.VIEW);
    for (const l of layers) if (l.when(c)) l.draw(S, c, F);
    assert.strictEqual(cc.counts.nan, 0, k);
    assert.strictEqual(PS.U.rngCalls() - r0, 0, k + ': Zufall beim Zeichnen');
    assert.ok(cc.counts.fillRect <= 26, k + ': ' + cc.counts.fillRect + ' Rechtecke');
  }
  // Schlafpose: keine Kostümteile im Bett
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, H.VIEW);
  F.pose = 'lie';
  for (const l of layers) if (l.when(c)) l.draw(S, c, F);
  assert.strictEqual(cc.counts.fillRect, 0);
});

test('Spielstand: Unsinnsdaten werden gesäubert, hin und zurück, Geld neutral (alles frei)', () => {
  const g = spiel();
  const { PS, S } = g;
  const def = PS.Packs.def(ID);
  const json = (v) => JSON.stringify(v);   // eigener vm-Kontext: Objekte über JSON vergleichen
  assert.strictEqual(json(def.save.sanitize(null)), json({ frei: [], anzahl: 0 }));
  assert.strictEqual(json(def.save.sanitize({ frei: ['baer', 'krone', 7, 'baer', 'quatsch'], anzahl: 'viel' })), json({ frei: ['baer'], anzahl: 0 }));
  assert.strictEqual(json(def.save.sanitize({ frei: 'x', anzahl: -5 })), json({ frei: [], anzahl: 0 }));
  const c = PS.Sim.findChar(S, 'kind');
  c.ext = c.ext || {};
  c.ext[ID] = { k: 'gibtsnicht', s: 'tiger', b: 99, w: NaN, a: 1 };
  def.loaded(S);
  assert.strictEqual(json(c.ext[ID]), json({ s: 'tiger' }));
  c.ext[ID] = 'kaputt';
  def.loaded(S);
  assert.strictEqual(c.ext[ID], undefined);
  // ohne geld (oder Geld „aus“): alle Kostüme frei, auch die mit Preis
  for (const k of PS.Packs.api(ID).kostueme()) assert.ok(PS.Packs.api(ID).istFrei(S, k), k);
  PS.Packs.api(ID).anziehen(S, c, 'flosse');
  S.ext[ID].anzahl = 4;
  g.run(5).check();
  g.roundtrip();
  const g2 = g.reload();
  assert.strictEqual(g2.S.ext[ID].anzahl, 4);
  assert.strictEqual(g2.PS.Sim.findChar(g2.S, 'kind').ext[ID].k, 'flosse');
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §9): Typen über sprite, Glanz, Partikel, Symbole, Kacheln; Figuren-Frames vorbereitet
function zeichne(g, fn) {
  const cc = g.PS.Debug.countingContext({ sprites: true });
  g.PS.Art.begin(cc, H.VIEW);
  fn(cc);
  return cc;
}

test('HD: jeder Typ zeichnet je Zustand genau ein Bild, ohne fehlende Frames und ohne Rechtecke', () => {
  const g = spiel();
  const { PS, S } = g;
  S.time = 20;
  const typen = Object.keys(PS.R.types).filter((n) => n.indexOf(ID + ':') === 0);
  assert.strictEqual(typen.length, 5);
  // Zustand → Frame (null = Grundbild <typ>); Zeiten relativ zu S.time = 20
  const erwartet = {
    kostuemkiste: [[{}, 'zu'], [{ open: 1, v: 0 }, 'offen.krone'], [{ open: 1, zeigt: null, v: 7 }, 'offen.dino'], [{ open: 1, zeigt: 5 }, 'offen.katze']],
    frisierstuhl: [[{}, null], [{ _dreh: 19.7 }, 'dreh'], [{ _dreh: 19.9 }, null], [{ _dreh: 18 }, null]],
    salonspiegel: [[{}, 'aus'], [{ on: true }, 'an']],
    schminktisch: [[{}, 'topf0'], [{ topf: null, v: 1 }, 'topf1'], [{ topf: 2, _klimper: 19.85 }, 'topf2.hops'], [{ topf: 2, _klimper: 19 }, 'topf2']],
    kostuemstaender: [[{}, null], [{ _schwing: 19.88 }, 'schwingt.1'], [{ _schwing: 17 }, null]],
  };
  const m0 = H.missingNow(PS);
  for (const typ of typen) {
    const kurz = typ.slice(ID.length + 1), t = PS.R.types[typ];
    assert.ok(t.sprite && t.draw, typ + ': sprite und (bis H3) draw als Rückfall');
    for (const [st, z] of erwartet[kurz]) {
      for (const night of [false, true]) {
        const r = g.draw(typ, { state: st, night });
        assert.deepStrictEqual([r.fillRect, r.drawImage, r.sprites.join(',')], [0, 1, z ? typ + '.' + z : typ], typ + ' ' + JSON.stringify(st));
      }
    }
    for (const z of t.spriteStates) assert.ok(PS.Sprites.has(typ + '.' + z), typ + '.' + z);
  }
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
});

test('HD: ohne Bild zeichnet draw wie bisher (Mischbetrieb); Wackeln versetzt nur das Bild', () => {
  const g = spiel();
  g.PS.ArtData.clear(ID);
  const r = g.draw(T('kostuemkiste'), { state: { open: 1 } });
  assert.strictEqual(r.drawImage, 0);
  assert.ok(r.fillRect > 10 && r.fillRect <= 60, r.fillRect + ' Rechtecke');
  const g2 = spiel();
  const o = neu(g2, T('frisierstuhl'), 200);
  o.state.wiggle = 1;
  g2.S.time = 0.05;
  const cc = zeichne(g2, () => g2.PS.Art.drawObject(g2.S, o, false));
  assert.deepStrictEqual([cc.sprites.join(','), cc.counts.fillRect, cc.counts.nan], [T('frisierstuhl'), 0, 0]);
});

test('HD: Spiegel-Lichter nachts als glowSprite, der alte Render-Haken bleibt dann still', () => {
  const g = spiel();
  const { PS, S } = g;
  const sp = neu(g, T('salonspiegel'), 320);
  const t = PS.R.types[T('salonspiegel')];
  assert.strictEqual(t.glowSprite(sp, S), '');
  sp.state.on = true;
  assert.strictEqual(t.glowSprite(sp, S), T('salonspiegel.licht'));
  assert.ok(PS.Sprites.has(T('salonspiegel.licht')));
  const view = { loc: PS.Loc.locId(sp), camX: 0, viewW: 4000, night: true };
  const cc = zeichne(g, () => PS.Render.glow(S, view));
  assert.ok(cc.sprites.includes(T('salonspiegel.licht')), cc.sprites.join(','));
  const haken = PS.R.render.find((r) => r.id === T('spiegellicht'));
  assert.strictEqual(zeichne(g, () => haken.draw(PS.Art, S, view)).counts.fillRect, 0);
  // ohne Bild: der Haken zeichnet die 7 Birnen wie bisher
  PS.ArtData.clear(ID);
  assert.strictEqual(zeichne(g, () => haken.draw(PS.Art, S, view)).counts.fillRect, 7);
});

test('HD: Partikel als Bild je Farbe (Haar umgefärbt), Symbole und Salon-Kacheln aus dem Blatt', () => {
  const g = spiel();
  const { PS, S } = g;
  const api = PS.Packs.api(ID);
  const m0 = H.missingNow(PS);
  const teil = (kind, seed, color) => ({ kind, x: 40.3, y: 30.6, t: 0.2, life: 1, seed, color: color || null });
  const malen = (p) => zeichne(g, () => PS.R.particles[p.kind](PS.Art, p, Math.round(p.x), Math.round(p.y)));
  for (const [p, name] of [
    [teil(T('stoff'), 0.1), 'p.verkleiden:stoff.0'], [teil(T('stoff'), 0.99), 'p.verkleiden:stoff.5'],
    [teil(T('puder'), 0.5), 'p.verkleiden:puder.2'],
    [teil(T('wirbel'), 0.5), 'p.verkleiden:wirbel'], [teil(T('wirbel'), 0.5, '#f2c14e'), 'p.verkleiden:wirbel'],
  ]) {
    const cc = malen(p);
    assert.deepStrictEqual([cc.counts.fillRect, cc.counts.drawImage, cc.sprites[0]], [0, 1, name], p.kind);
  }
  // Wirbel beim Anziehen in der Kostümfarbe: für jedes Kostüm ein eigenes Bild, kein Rechteck
  const kind = PS.Sim.findChar(S, 'kind');
  const gesehen = new Set();
  for (const k of api.kostueme()) {
    S.particles.length = 0;
    api.anziehen(S, kind, k);
    const w = S.particles.filter((p) => p.kind === T('wirbel'));
    assert.ok(w.length > 0, k + ': kein Wirbel');
    const cc = malen(w[0]);
    assert.deepStrictEqual([cc.counts.fillRect, cc.counts.drawImage], [0, 1], 'Wirbel ' + k);
    gesehen.add(cc.sprites[0]);
  }
  assert.strictEqual(gesehen.size, 11);
  // Haar: ein Bild, umgefärbt auf die Haarfarbe
  const ch = malen(teil(T('haar'), 0.3, '#f49ac1'));
  assert.deepStrictEqual([ch.counts.fillRect, ch.counts.drawImage], [0, 1]);
  // Symbole: icon.<name> aus dem Pack-Blatt
  for (const ic of ['krone', 'schere', 'farbe', 'schleife', 'pinsel']) {
    const cc = zeichne(g, () => PS.Art.icon(T(ic), 10, 10));
    assert.deepStrictEqual([cc.counts.fillRect, cc.sprites[0]], [0, 'icon.' + T(ic)], ic);
  }
  // Salon-Kacheln (Reiter Extras): 6 Schleifen, Föhn, Kamm als Bild über dem Klecks (3 Rechtecke)
  const offen = [];
  PS.UI.panel.open = (spec) => { offen.push(spec); return true; };
  PS.R.types[T('frisierstuhl')].receive(S, neu(g, T('frisierstuhl'), 300), kind);
  const extra = offen[0].tabs[2].items;
  assert.strictEqual(extra.length, 8);
  for (const it of extra) {
    const cc = zeichne(g, () => it.draw(PS.Art, 0, 0, 40, 40));
    assert.deepStrictEqual([cc.counts.fillRect, cc.counts.drawImage], [3, 1], it.id);
    assert.ok(/^ui\.verkleiden:(schleife-|foehn|kamm)/.test(cc.sprites[0]), it.id + ': ' + cc.sprites[0]);
  }
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
});

test('HD-Vorbereitung: Frames der Figuren-Schichten für jedes Kostüm, jede Klasse, Schminke, Schleife, Föhn', () => {
  const g = spiel();
  const { PS, S } = g;
  const api = PS.Packs.api(ID);
  const c = PS.Sim.findChar(S, 'kind');
  const fehlt = new Set();
  let n = 0;
  const pruefe = (F) => { for (const name of api.figurBilder(c, F, S)) { n++; if (!PS.Sprites.has(name)) fehlt.add(name); } };
  const KLASSEN = [[6, 3, 8], [6, 4, 8], [7, 5, 9], [8, 7, 9], [8, 8, 10]];   // Rumpf bw×bh, Kopf hw (plan/04 §6.1)
  for (const k of api.kostueme()) {
    api.anziehen(S, c, k, { still: true });
    for (const [bw, bh, hw] of KLASSEN) {
      for (const [pose, sitting, t] of [['walk', false, 0.1], ['walk', false, 0.3], ['idle', true, 1.1]]) pruefe({ bw, bh, hw, t, pose, sitting });
    }
  }
  api.ausziehen(S, c, { still: true });
  for (const s of api.schminken_arten()) {
    api.schminken(S, c, s, { still: true });
    for (let b = 0; b < 6; b++) {
      api.frisieren(S, c, { schleife: b, wuschel: true }, { still: true });
      for (const hw of [8, 9, 10]) pruefe({ bw: 7, bh: 5, hw, t: 0, pose: 'idle' });
    }
  }
  // Frisuren des Packs: fig.haar.<k>.<stil>.vorn für alle Kopfklassen (die Figuren-Pipeline nimmt sie selbst)
  for (const st of Object.keys(PS.R.looks.hairStyle).filter((s) => s.indexOf(ID + ':') === 0)) {
    for (const k of ['k8', 'k9', 'k10']) { n++; if (!PS.Sprites.has('fig.haar.' + k + '.' + st + '.vorn')) fehlt.add('fig.haar.' + k + '.' + st + '.vorn'); }
  }
  assert.deepStrictEqual([...fehlt], []);
  assert.ok(n > 400, n + ' Namen');
  // Rumpf-Anzug: charLayers.sprite nennt den Frame (Anker F.bx/F.bodyTop), in Schlafposen nichts
  const anzug = PS.R.charLayers.find((l) => l.id === T('anzug'));
  api.anziehen(S, c, 'ritter', { still: true });
  assert.strictEqual(anzug.sprite(c, S, { bw: 8, bh: 8, pose: 'idle' }), 'fig.rumpf.b8x8.verkleiden:ritter');
  assert.strictEqual(anzug.sprite(c, S, { bw: 8, bh: 8, pose: 'lie' }), null);
});

test('HD: Schminke als Bild über charLayers.sprite; Herz und Blume klein auf der Wange, frei von Mund, Auge und Haarrand', async () => {
  const g = spiel();
  const { PS, S } = g;
  const api = PS.Packs.api(ID);
  const c = PS.Sim.findChar(S, 'kind');
  const schm = PS.R.charLayers.find((l) => l.id === T('schminke'));
  assert.strictEqual(schm.sprite(c, S, { hw: 9, pose: 'idle' }), null, 'ohne Schminke kein Bild');
  api.schminken(S, c, 'herz', { still: true });
  assert.strictEqual(schm.sprite(c, S, { hw: 9, pose: 'idle' }), 'fig.schminke.k9.verkleiden:herz');
  assert.strictEqual(schm.sprite(c, S, { hw: 10, pose: 'lie' }), null, 'Schlafpose: nichts');
  // Blatt: Pivot Kopfmitte oben (partAt 'schminke'); Pixel relativ zur linken oberen Kopfecke (HD), nach rechts schauend
  const { readSheet } = await import('../../tools/pixel/sheet.mjs');
  const path = require('node:path');
  const sh = readSheet(path.join(H.ROOT, 'src/packs/13-verkleiden/art/figur.png'));
  // Kern-Gesichter (src/core-art/art-src/figuren.mjs faceGeo): Mundwinkel rechts, ^-Auge außen, sichtbare Wange bis x
  const GEO = { k8: { hw: 8, mund: [10, 10], auge: [13, 7], bis: 15 }, k9: { hw: 9, mund: [12, 10], auge: [14, 8], bis: 17 },
    k10: { hw: 10, mund: [13, 11], auge: [15, 9], bis: 17 } };
  for (const [k, G] of Object.entries(GEO)) {
    for (const m of ['herz', 'blume']) {
      const f = sh.frames.get('fig.schminke.' + k + '.verkleiden:' + m);
      assert.ok(f, k + ' ' + m);
      assert.strictEqual(f.pivot.x - G.hw, 10, k + ' ' + m + ': Pivot Kopfmitte');
      const px = [];
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.sprite.get(x, y) != null) px.push([x - (f.pivot.x - G.hw), y - f.pivot.y]);
      assert.ok(px.length >= 6 && px.length <= 12, k + ' ' + m + ': klein (' + px.length + ' px)');
      for (const [x, y] of px) {
        assert.ok(x > G.mund[0] + 1 || y > G.mund[1] + 2, k + ' ' + m + ': Luft zum Mundwinkel bei ' + x + ',' + y);
        assert.ok(y > G.auge[1] + 1, k + ' ' + m + ': Luft zum Auge bei ' + x + ',' + y);
        assert.ok(x <= G.bis, k + ' ' + m + ': nicht auf dem Haarrand bei ' + x + ',' + y);
      }
    }
  }
});
