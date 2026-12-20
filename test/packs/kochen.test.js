// Tests für das Pack „Kochmütze“ (kochen). Tipp-Reaktionen und Ticks werden direkt am Typ aufgerufen.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

function spiel(opts) { return H.game(Object.assign({ packs: ['kochen'], seed: 1 }, opts || {})); }

function stelle(g, type, level, x) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });
  assert.ok(o, type);
  return o;
}
function rect(g, o) { const r = g.PS.Loc.of(o).objRect(o); r.cx = r.x + r.w / 2; return r; }
const tap = (g, o) => g.PS.R.types[o.type].tap(g.S, o, rect(g, o));
const tick = (g, o, sek) => { for (let i = 0; i < sek * 10; i++) g.PS.R.types[o.type].tick(g.S, o, 0.1); };
// Werte aus dem vm-Kontext haben eigene Prototypen: über JSON vergleichen
const gleich = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
function merke(g, name) { const list = []; g.PS.on(name, (e) => list.push(e)); return list; }

test('Pack aktiviert ohne Fehler, auch ohne geld/gefuehle/charakter (Geld aus: alles gratis)', () => {
  const g = spiel();
  const P = g.PS.Packs;
  assert.ok(P.has('kochen'));
  gleich(P.errors().map((e) => e.id + ': ' + e.msg), []);
  for (const z of ['apfel', 'ei', 'milch', 'mehl', 'moehre', 'tomate', 'kaese', 'beeren']) {
    assert.ok(g.PS.R.types['kochen:' + z] && g.PS.R.items['kochen:' + z], z);
  }
  assert.strictEqual(g.PS.Wallet.enabled(g.S), false);
  assert.strictEqual(g.PS.Wallet.canPay(g.S, 99), true);
  assert.strictEqual(g.PS.Wallet.value(g.S, 'kochen:kuchen'), 4);
  assert.strictEqual(g.PS.Wallet.price('kochen:arbeitsplatte'), 4);
  g.run(60).check();
});

test('Rezepte: Bildrezepte passen genau, alles andere wird Regenbogenkuchen', () => {
  const api = spiel().PS.Packs.api('kochen');
  gleich(api.rezept(['milch', 'mehl', 'ei'], 'ofen'), { id: 'kuchen', genau: true });
  gleich(api.rezept(['ei', 'milch', 'mehl'], 'herd'), { id: 'pfannkuchen', genau: true });
  assert.strictEqual(api.rezept(['tomate', 'moehre'], 'herd').id, 'suppe');
  assert.strictEqual(api.rezept(['apfel', 'milch'], 'mixer').id, 'smoothie');
  assert.strictEqual(api.rezept(['ei', 'kaese'], 'ofen').id, 'regenbogenkuchen');
  assert.strictEqual(api.rezept([], 'toaster').id, 'toast');
  assert.ok(api.GERICHTE.includes(api.rezept([1, null, 'quatsch'], 'nirgends').id));
});

test('Schüssel, Rühren, Ofen: Teig nimmt die Mischfarbe an, der Kuchen geht auf und ist fertig', () => {
  const g = spiel();
  const api = g.PS.Packs.api('kochen');
  const platte = stelle(g, 'kochen:arbeitsplatte', 0, 140);
  const ofen = stelle(g, 'kochen:backofen', 0, 162);
  const gekocht = merke(g, 'kochen:gekocht');
  for (const z of ['mehl', 'ei', 'milch']) assert.ok(api.inDieSchuessel(g.S, platte, z));
  assert.strictEqual(api.inDieSchuessel(g.S, platte, 'apfel'), false);   // voll: wackelt nur
  tap(g, platte);
  assert.strictEqual(platte.state.teig, 1);
  assert.match(platte.state.farbe, /^#[0-9a-f]{6}$/);
  tap(g, ofen);
  assert.ok(ofen.state.backen > 0);
  gleich(platte.state.zutaten, []);
  tick(g, ofen, 5);
  assert.strictEqual(ofen.state.backen, 0);
  assert.strictEqual(gekocht.length, 1);
  assert.strictEqual(gekocht[0].gericht, 'kuchen');
  assert.strictEqual(gekocht[0].ding.state.q, 2);   // genau nach Rezept: glänzt
  // ohne Teig macht der Ofen nur Licht
  tap(g, ofen);
  assert.strictEqual(ofen.state.on, true);
  assert.strictEqual(ofen.state.backen, 0);
});

test('Herd: an, dreimal wenden → Pfannkuchen; Toaster springt; Mixer macht Smoothie aus Obst', () => {
  const g = spiel();
  const api = g.PS.Packs.api('kochen');
  const gekocht = merke(g, 'kochen:gekocht');
  const herd = stelle(g, 'kochen:herd', 0, 300);
  tap(g, herd);
  assert.strictEqual(herd.state.on, true);
  for (let i = 0; i < 3; i++) { tap(g, herd); assert.ok(herd.state.flip > 0); tick(g, herd, 1); }
  assert.strictEqual(herd.state.on, false);
  assert.strictEqual(gekocht.pop().gericht, 'pfannkuchen');

  const toaster = stelle(g, 'kochen:toaster', 0, 330);
  tap(g, toaster);
  assert.ok(toaster.state.toast > 0);
  tick(g, toaster, 3);
  assert.strictEqual(toaster.state.toast, 0);
  assert.strictEqual(gekocht.pop().gericht, 'toast');

  const platte = stelle(g, 'kochen:arbeitsplatte', 0, 345);
  const mixer = stelle(g, 'kochen:mixer', 0, 360);
  api.inDieSchuessel(g.S, platte, 'beeren');
  api.inDieSchuessel(g.S, platte, 'milch');
  tap(g, mixer);
  assert.strictEqual(gekocht.pop().gericht, 'smoothie');
  assert.match(mixer.state.farbe, /^#[0-9a-f]{6}$/);
  g.check();
});

test('Essensglocke: antippen → alle kommen an den Tisch (Tischplätze), Ereignis kochen:glocke', () => {
  const g = spiel();
  const glocke = stelle(g, 'kochen:essensglocke', 0, 118);
  const glocken = merke(g, 'kochen:glocke');
  tap(g, glocke);
  assert.strictEqual(glocken.length, 1);
  assert.strictEqual(glocken[0].kommen, 2);   // der Esstisch hat zwei Plätze
  const amTisch = g.S.chars.filter((c) => c.goal && c.goal.objId === 'esstisch');
  assert.strictEqual(amTisch.length, 2);
  g.run(30).check();
  assert.ok(g.S.chars.some((c) => c.needs.hunger > 90 || (c.use && c.use.objId === 'esstisch')));
});

test('Kühlschrank antippen: Zutaten rollen heraus, morgens ist der Vorrat wieder voll', () => {
  const g = spiel();
  const api = g.PS.Packs.api('kochen');
  const fridge = g.PS.Sim.findObj(g.S, 'kuehlschrank');
  const vorher = api.vorrat(g.S, 'apfel') + api.vorrat(g.S, 'ei');
  g.PS.emit('objectTapped', { S: g.S, o: fridge });
  assert.strictEqual(api.vorrat(g.S, 'apfel') + api.vorrat(g.S, 'ei'), vorher - 2);
  assert.strictEqual(g.S.objects.filter((o) => api.istZutat(o.type)).length, 2);
  for (let i = 0; i < 8; i++) g.PS.emit('objectTapped', { S: g.S, o: fridge });
  g.PS.emit('dayStart', { S: g.S, day: 1, weekday: 1, workday: true });
  for (const z of api.ZUTATEN) assert.ok(api.vorrat(g.S, z) >= 2, z);
  assert.ok(api.vorratDazu(g.S, 'tomate', 3));
  assert.strictEqual(api.vorratDazu(g.S, 'gummibaer', 1), false);
});

test('Zutaten anderer Packs (Tag zutat:<z>, Hand-Ding mit Feld zutat) kommen in die Schüssel', () => {
  const g = spiel();
  const api = g.PS.Packs.api('kochen');
  // Ersatz für garten und bauernhof: ein Ernte-Ding mit Tag und ein Hand-Ding mit Feld zutat
  g.PS.R.types['probe:moehre'] = Object.assign({}, g.PS.R.types['kochen:moehre'], { tags: ['ding', 'zutat:moehre'] });
  g.PS.R.items['probe:eier'] = { draw() {}, zutat: 'ei' };
  g.PS.R.items['probe:brot'] = { draw() {} };
  assert.strictEqual(api.zutatVon('kochen:mehl'), 'mehl');
  assert.strictEqual(api.zutatVon('probe:moehre'), 'moehre');
  assert.strictEqual(api.zutatVon('probe:eier'), 'ei');
  assert.strictEqual(api.zutatVon('probe:brot'), null);
  assert.strictEqual(api.zutatVon('kochen:kuchen'), null);
  const platte = stelle(g, 'kochen:arbeitsplatte', 0, 300);
  const moehre = stelle(g, 'probe:moehre', 0, 305);
  g.PS.emit('objectMoved', { S: g.S, o: moehre });
  assert.ok(!g.PS.Sim.findObj(g.S, moehre.id));
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  assert.ok(g.PS.Sim.give(g.S, kind, 'probe:eier'));
  g.PS.R.types['kochen:arbeitsplatte'].receive(g.S, platte, kind);
  assert.strictEqual(kind.item, null);
  gleich(platte.state.zutaten, ['moehre', 'ei']);
});

test('Kind-Figur rührt an der Arbeitsplatte (Spaß), statt an den heißen Ofen zu gehen', () => {
  const g = spiel();
  const platte = stelle(g, 'kochen:arbeitsplatte', 0, 300);
  const ofen = stelle(g, 'kochen:backofen', 0, 322);
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  assert.strictEqual(g.PS.R.types['kochen:backofen'].receive(g.S, ofen, mama), false);   // Große backen
  assert.strictEqual(g.PS.R.types['kochen:backofen'].receive(g.S, ofen, kind), true);
  assert.strictEqual(kind.goal && kind.goal.objId, platte.id);
  kind.needs.fun = 30;
  g.run(30);
  assert.ok(kind.needs.fun > 30);
  g.check();
});

test('Gericht-Ding essen: Hunger steigt, das Gericht ist weg, kochen:gegessen', () => {
  const g = spiel();
  const api = g.PS.Packs.api('kochen');
  const herd = g.PS.Sim.findObj(g.S, 'herd');
  const kuchen = api.kochen(g.S, herd, 'kuchen', null, 1);
  const gegessen = merke(g, 'kochen:gegessen');
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  mama.needs.hunger = 20;
  assert.ok(g.PS.Sim.Cmd.use(g.S, mama, kuchen));
  g.run(25);
  assert.ok(mama.needs.hunger > 20);
  assert.ok(!g.PS.Sim.findObj(g.S, kuchen.id));
  // danach darf Mama von selbst noch etwas kochen und essen (Suppe): nur der Kuchen zählt hier
  assert.strictEqual(gegessen.filter((e) => e.gericht === 'kuchen').length, 1);
  g.check();
});

test('Große kochen bei Hunger von selbst (Aktion kochen:kochen am Herd)', () => {
  const g = spiel();
  g.S.clock = 0.3;
  const papa = g.PS.Sim.findChar(g.S, 'papa');
  for (const c of g.S.chars) for (const n in c.needs) c.needs[n] = 90;
  for (const c of g.S.chars) if (c !== papa) c.needs.hunger = 30;
  assert.ok(g.rank(papa).some((p) => p.id === 'kochen:kochen'));
});

test('Unsinnsdaten werden gesäubert', () => {
  const def = spiel().PS.Packs.def('kochen');
  const d = def.save.sanitize({ vorrat: { apfel: 'viel', ei: -5, mehl: 99, gift: 3 }, gekocht: 'x', naechste: 77 });
  assert.strictEqual(d.vorrat.apfel, 2);
  assert.strictEqual(d.vorrat.ei, 0);
  assert.strictEqual(d.vorrat.mehl, 9);
  assert.strictEqual(d.vorrat.gift, undefined);
  assert.strictEqual(d.gekocht, 0);
  assert.strictEqual(d.naechste, 7);
  for (const junk of [null, undefined, [], 'x', 5]) assert.strictEqual(def.save.sanitize(junk).vorrat.milch, 2);
});

test('Spielstand: hin und zurück, ohne Pack, wieder mit Pack', () => {
  const g = spiel();
  const platte = stelle(g, 'kochen:arbeitsplatte', 0, 300);
  g.PS.Packs.api('kochen').inDieSchuessel(g.S, platte, 'tomate');
  g.S.ext.kochen.gekocht = 5;
  g.roundtrip();
  const ohne = g.reload({ exclude: ['kochen'] });
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext.kochen.gekocht, 5);
  gleich(wieder.PS.Sim.findObj(wieder.S, platte.id).state.zutaten, ['tomate']);
});

// Rückfall ohne Bilddaten (art: false, wie heute im Browser bis hd/bau): die alten Zeichnungen im Rechteck-Budget;
// mit Bilddaten dieselben Aufrufe über Sprites (fillRect-Grenzen gelten dann erst recht)
for (const art of [false, true]) test('Hand-Dinge, Partikel, Kochmütze und Nachtglanz zeichnen im Budget, ohne Zufall' + (art ? ' (HD)' : ' (ohne Bilder)'), () => {
  const g = spiel({ art });
  const PS = g.PS;
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, H.VIEW);
  const r0 = PS.U.rngCalls();
  for (const id of Object.keys(PS.R.items)) {
    if (!id.startsWith('kochen:')) continue;
    cc.reset();
    PS.R.items[id].draw(100, 100, 1);
    assert.ok(cc.counts.fillRect <= 12, id + ': ' + cc.counts.fillRect);
  }
  for (const id of Object.keys(PS.R.particles)) {
    if (!id.startsWith('kochen:')) continue;
    cc.reset();
    PS.R.particles[id](PS.Art, { t: 0.3, color: null, seed: 0.5 }, 50, 50);
    assert.ok(cc.counts.fillRect <= 3, id);
  }
  const ofen = stelle(g, 'kochen:backofen', 0, 300);
  ofen.state.on = true;
  cc.reset();
  for (const h of PS.R.render) if (h.id.startsWith('kochen:')) h.draw(PS.Art, g.S, Object.assign({ night: 0.4, loc: 'zuhause' }, H.VIEW));
  assert.ok(cc.counts.fillRect > 0 && cc.counts.fillRect <= 300);
  const lay = PS.R.charLayers.find((l) => l.id === 'kochen:muetze');
  const mama = PS.Sim.findChar(g.S, 'mama');
  assert.strictEqual(lay.when(mama), false);
  cc.reset();
  lay.draw(g.S, mama, { x: 90, y: 190, headTop: 168 });
  assert.ok(cc.counts.fillRect <= 6 && cc.counts.nan === 0);
  assert.strictEqual(PS.U.rngCalls(), r0);
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §10 H2 Teil 2): Frames aus src/packs/10-kochen/art/kochen.json über den Prüfstand
// (Schein-Bilder, drawImage-Protokoll mit Frame-Namen)

const TYPEN = (g) => Object.keys(g.PS.R.types).filter((n) => n.startsWith('kochen:')).sort();
const MIT_FARBE = ['kochen:arbeitsplatte', 'kochen:mixer', 'kochen:smoothie'];   // overlay mit R2 (Mischfarbe)
// Zustandsraster: deckt jeden Zustand, jede Teig-Stufe im Ofen und jeden Rezept-Frame ab
const ZUSTAENDE = [{}, { on: true }, { open: 1 }, { open: 0.4 }, { wiggle: 1 }, { teig: 1 }, { teig: 1, farbe: '#aa6633' },
  { teig: 1, farbe: '#aa6633', wiggle: 1 }, { zutaten: ['ei', 'mehl', 'tomate'] }, { zutaten: ['apfel', 'milch', 'moehre'] },
  { zutaten: ['kaese', 'beeren'] }, { flip: 0.9, on: true }, { flip: 0.6 }, { wende: 1 }, { wende: 2 }, { toast: 0.5 },
  { voll: 1 }, { voll: 1, farbe: '#3388cc' }, { open: 1, farbe: '#3388cc' }, { q: 2 }, { farbe: '#cc4488' }, { seite: -3 }]
  .concat([0, 1, 2, 3, 4, 5, 6].map((seite) => ({ seite })))
  .concat([].concat(...[0, 1, 2, 3, 4, 5, 6, 7].map((rezept) => [0.1, 0.5, 0.9].map((backen) => ({ backen, rezept })))));
const ZEITEN = [0, 0.15, 0.3, 0.45, 0.6, 1.1];

test('HD: jeder Typ zeichnet über sein Bild, ohne fehlende Frames, ≤ 12 Zeichenaufrufe, alle Typ-Frames erreichbar', () => {
  const g = spiel({ strict: true });
  const { PS } = g;
  const gezeichnet = new Set();
  const typen = TYPEN(g);
  assert.strictEqual(typen.length, 23);
  for (const t of typen) {
    const tp = PS.R.types[t];
    assert.ok(tp.sprite, t + ': sprite fehlt');
    assert.strictEqual(typeof tp.draw, 'function', t + ': draw bleibt bis H3 (Rückfall)');
    for (const night of [false, true]) {
      for (const time of ZEITEN) {
        g.S.time = time;
        for (const state of ZUSTAENDE) {
          const r = g.draw(t, { night, state });
          const was = t + ' ' + JSON.stringify(state) + (night ? ' Nacht' : '') + ' t=' + time;
          gleich(r.missing, [], was + ': fehlende Frames');
          assert.ok(r.sprites.some((n) => n === t || n.startsWith(t + '.')), was + ': nicht über das Bild gezeichnet (' + r.sprites + ')');
          assert.ok(r.drawImage >= 1 && r.fillRect + r.drawImage <= 12, was + ': ' + r.fillRect + ' + ' + r.drawImage + ' Aufrufe');
          if (!MIT_FARBE.includes(t)) assert.strictEqual(r.fillRect, 0, was + ': Rechtecke ohne Mischfarbe');
          assert.strictEqual(r.nan + r.rngCalls, 0, was + ': NaN oder Zufall');
          for (const n of r.sprites) gezeichnet.add(n);
        }
      }
    }
  }
  // jeder Typ-Frame des Blatts kommt im Raster vor; Doppel laut art-src/kochen.mjs: kochen:rezepttafel = Seite 0
  // (gleich .kuchen), kochen:suppe = Phase 0 von kochen:suppe.dampf
  const DOPPEL = ['kochen:rezepttafel', 'kochen:suppe'];
  const blatt = require('../../src/packs/10-kochen/art/kochen.json');
  const offen = Object.keys(blatt.frames).filter((n) => n.startsWith('kochen:') && !DOPPEL.includes(n) && !gezeichnet.has(n));
  gleich(offen, [], 'nie gezeichnete Typ-Frames');
});

test('HD: Mischfarbe, Zutaten, Teig im Ofen und Pfannkuchen liegen als overlay an der richtigen Stelle', () => {
  const g = spiel();
  const { PS } = g;
  const zeichne = (type, st, night) => {
    const o = { id: 'p', type, loc: 'zuhause', level: 0, x: 100, ext: {},
      state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0 }, PS.R.types[type].state || {}, st) };
    const r = PS.Loc.of(o).objRect(o);
    const cc = PS.Debug.countingContext({ log: true, sprites: true });
    PS.Art.begin(cc, H.VIEW);
    PS.Art.drawObject(g.S, o, !!night);
    return { r, log: cc.log.map((e) => e.trim()) };
  };
  g.S.time = 0;
  // Schüssel: Teig-Frame, darüber der Hügel in der Mischfarbe (Zeilen y−0,5 … y+1,5)
  let d = zeichne('kochen:arbeitsplatte', { teig: 1, farbe: '#aa6633' });
  assert.strictEqual(d.log[0], `I kochen:arbeitsplatte.teig ${d.r.x} ${d.r.y - 2} 20 19 1`);
  assert.ok(d.log.includes(`${d.r.x + 3},${d.r.y + 0.5},8,1,#aa6633,1`), d.log.join(' | '));
  // drei Zutaten-Brocken nebeneinander in der Schüssel
  d = zeichne('kochen:arbeitsplatte', { zutaten: ['ei', 'mehl', 'tomate'] });
  gleich(d.log.slice(1), ['ei', 'mehl', 'tomate'].map((z, i) => `I p.kochen:teig.${z} ${d.r.x + 3.5 + 3 * i} ${d.r.y + 0.5} 2 2 1`));
  // Ofen: Stufe 3 der Pizza auf dem Blech (unten links bei x+6, y+13,5)
  d = zeichne('kochen:backofen', { backen: 0.9, rezept: 3 });
  gleich(d.log, [`I kochen:backofen.backen ${d.r.x} ${d.r.y} 18 18 1`, `I kochen:backofen.inhalt.pizza.3 ${d.r.x + 6} ${d.r.y + 10.5} 6 3 1`]);
  // Herd: brauner Pfannkuchen nach zweimal Wenden (Nacht), im Flug höher und hochkant
  d = zeichne('kochen:herd', { on: true, wende: 2 }, true);
  gleich(d.log, [`I kochen:herd.an.nacht.0 ${d.r.x} ${d.r.y - 3} 18 21 1`, `I kochen:herd.pfannkuchen.braun ${d.r.x + 10} ${d.r.y + 0.5} 6 2.5 1`]);
  d = zeichne('kochen:herd', { on: true, flip: 0.6 });
  assert.match(d.log[1], /^I kochen:herd\.pfannkuchen\.kante /);
  assert.ok(Number(d.log[1].split(' ')[3]) < d.r.y - 5, 'fliegt hoch: ' + d.log[1]);
  // Mixer: Smoothie in der Mischfarbe über dem rosa Inhalt; ohne Mischfarbe nur das Bild
  d = zeichne('kochen:mixer', { voll: 1, farbe: '#3388cc' });
  assert.ok(d.log.includes(`${d.r.x + 2},${d.r.y + 4},6,5,#3388cc,1`), d.log.join(' | '));
  assert.strictEqual(zeichne('kochen:mixer', { voll: 1 }).log.length, 1);
  // Rezepttafel blättert; Unsinn (negativ) bleibt auf einer gültigen Seite
  assert.match(zeichne('kochen:rezepttafel', { seite: 3 }).log[0], /^I kochen:rezepttafel\.smoothie /);
  assert.match(zeichne('kochen:rezepttafel', { seite: -3 }).log[0], /^I kochen:rezepttafel\.toast /);
  // Funkeln bei q 2 im Takt 1 Hz
  g.S.time = 0.6;
  assert.match(zeichne('kochen:kuchen', { q: 2 }).log[0], /^I kochen:kuchen\.glanz /);
  assert.match(zeichne('kochen:kuchen', { q: 1 }).log[0], /^I kochen:kuchen /);
});

test('HD: Hand-Dinge, Posen-Overlays, Kochmütze und Partikel nehmen ihre Bilder', () => {
  const g = spiel();
  const { PS, S } = g;
  const r0 = PS.U.rngCalls();
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, H.VIEW);
  const neu = () => { cc.reset(); cc.sprites.length = 0; };
  // Hand-Dinge: sprite = item.<name> (für hd/figuren), draw zeichnet dasselbe Bild an den Handpunkt
  for (const id of Object.keys(PS.R.items).filter((n) => n.startsWith('kochen:'))) {
    const it = PS.R.items[id];
    assert.strictEqual(it.sprite, 'item.' + id);
    assert.ok(PS.Sprites.has(it.sprite), it.sprite);
    for (const dir of [1, -1]) {
      neu();
      it.draw(100.5, 150, dir);
      assert.strictEqual(cc.counts.fillRect, 0, id);
      assert.strictEqual(cc.counts.drawImage, 1, id);
    }
    neu();
    it.draw(100, 150, 1);
    gleich(cc.sprites, ['item.' + id]);
  }
  // Posen: Holzlöffel in der rechten Hand, Topfhandschuhe in beiden (links gespiegelt)
  const F = { x: 100, y: 190, headTop: 168, hw: 9, handR: { x: 104, y: 180 }, handL: { x: 94, y: 180 } };
  const mama = PS.Sim.findChar(S, 'mama');
  neu();
  PS.R.poses['kochen:ruehren'].overlay(S, mama, F);
  gleich(cc.sprites, ['pose.kochen:ruehren.over']);
  assert.strictEqual(cc.counts.fillRect, 0);
  neu();
  PS.R.poses['kochen:backen'].overlay(S, mama, F);
  assert.strictEqual(cc.counts.drawImage, 2);
  assert.strictEqual(cc.sprites[0], 'pose.kochen:backen.over');
  assert.strictEqual(cc.counts.fillRect, 0);
  // Kochmütze: Frame je Kopfklasse (sprite für hd/figuren, draw zeichnet es heute selbst)
  const lay = PS.R.charLayers.find((l) => l.id === 'kochen:muetze');
  for (const [hw, k] of [[8, 'k8'], [9, 'k9'], [10, 'k10'], [12, 'k10'], [undefined, 'k10']]) {
    const name = lay.sprite(mama, S, Object.assign({}, F, { hw }));
    assert.strictEqual(name, 'fig.kopf.' + k + '.kochen:muetze');
    assert.ok(PS.Sprites.has(name), name);
  }
  neu();
  lay.draw(S, mama, F);
  gleich(cc.sprites, ['fig.kopf.k9.kochen:muetze']);
  assert.strictEqual(cc.counts.fillRect, 0);
  // Partikel: Bild, wenn die Farbe zu einem Frame passt, sonst Rechteck (Mischfarben, Gerichtfarben, weiß = ei/milch)
  const P = PS.R.particles;
  const teil = (kind, color, t) => {
    neu();
    P[kind](PS.Art, { t: t || 0.1, color, seed: 0.5 }, 50, 50);
    return { img: cc.sprites.slice(), rect: cc.counts.fillRect };
  };
  gleich(teil('kochen:teig', null), { img: ['p.kochen:teig'], rect: 0 });
  gleich(teil('kochen:teig', '#f6ecd8'), { img: ['p.kochen:teig'], rect: 0 });
  gleich(teil('kochen:teig', '#aa6633'), { img: [], rect: 1 });
  gleich(teil('kochen:duft', null, 0.1), { img: ['p.kochen:duft.0'], rect: 0 });
  gleich(teil('kochen:duft', null, 0.4), { img: ['p.kochen:duft.1'], rect: 0 });
  assert.strictEqual(teil('kochen:duft', '#d9a066').rect, 3);
  gleich(teil('kochen:krume', null), { img: ['p.kochen:krume'], rect: 0 });
  gleich(teil('kochen:zutat', PS.C.red), { img: ['p.kochen:zutat.apfel'], rect: 0 });
  gleich(teil('kochen:zutat', PS.C.white), { img: [], rect: 2 });
  assert.strictEqual(PS.U.rngCalls(), r0, 'Zeichnen ruft den Zufall nicht auf');
});

test('HD: ohne Bilddaten zeichnet jeder Typ wie bisher (Rückfall draw, keine Bilder, keine fehlenden Frames)', () => {
  const g = spiel({ art: false });
  for (const t of TYPEN(g)) {
    for (const night of [false, true]) {
      const r = g.draw(t, { night });
      assert.strictEqual(r.drawImage, 0, t);
      assert.ok(r.fillRect > 0, t + ': nichts gezeichnet');
      gleich(r.missing, [], t);
    }
  }
});

test('Kochmütze: api muetze/muetzeAb, ohne wasserspass kein Fehler, unterwegs ab (nur ein Hut, QA)', () => {
  const g = spiel({ packs: ['kochen', 'spielplatz'] }), S = g.S, PS = g.PS;
  gleich(PS.Packs.errors().map((e) => e.id + ': ' + e.msg), []);
  const api = PS.Packs.api('kochen'), papa = PS.Sim.findChar(S, 'papa');
  const herd = S.objects.find((o) => o.type === 'kochen:herd');
  const lay = PS.R.charLayers.find((l) => l.id === 'kochen:muetze');
  assert.strictEqual(api.muetze(papa), false);
  assert.strictEqual(api.muetzeAb(papa), false);
  PS.R.types[herd.type].use.start(S, papa, herd);          // ohne wasserspass: nur die Mütze
  assert.strictEqual(api.muetze(papa), true);
  assert.strictEqual(lay.when(papa), true);
  assert.strictEqual(api.muetzeAb(papa), true);
  assert.strictEqual(lay.when(papa), false);
  // Innerhalb des Zuhauses bleibt sie auf, beim Aufbruch an einen anderen Ort kommt sie ab
  PS.R.types[herd.type].use.start(S, papa, herd);
  PS.emit('travelStart', { S, e: papa, from: 'zuhause', to: 'zuhause', via: null, fromUser: false, group: null });
  assert.strictEqual(lay.when(papa), true);
  assert.ok(PS.Loc.travel(S, papa, 'spielplatz', {}));
  assert.strictEqual(lay.when(papa), false);
  g.run(2).check();
});
