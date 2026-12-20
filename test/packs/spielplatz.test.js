// Tests des Packs „Spielplatz im Park“ (02 §8 Pack-eigene Tests), Kern-API 2.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'spielplatz';
const N = (k) => ID + ':' + k;
const spiel = (opts) => H.game(Object.assign({ packs: [ID], seed: 1 }, opts || {}));

const USE_TYPEN = [['rutsche', 'fun'], ['wippe', 'fun'], ['karussell', 'fun'], ['klettergeruest', 'fun'], ['trampolin', 'fun'],
  ['ententeich', 'fun'], ['eiswagen', 'hunger'], ['parkbank', 'energy']];

// Objekt in den Garten von zuhause stellen
function stelle(g, kurz, x) {
  const type = N(kurz);
  x = Math.min(x, g.PS.Loc.get('zuhause').width - g.PS.R.types[type].w);
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level: 0, x });
  assert.ok(o, type);
  return o;
}
function rechteck(g, o) { const r = g.PS.Loc.of(o).objRect(o); r.cx = r.x + r.w / 2; return r; }
function antippen(g, o) {
  const t = g.PS.R.types[o.type];
  if (typeof t.tap === 'function') t.tap(g.S, o, rechteck(g, o));
  else g.PS.Sim.Cmd.tapObj(g.S, o);
}
function benutzeBis(g, c, o, max) {
  assert.ok(g.PS.Sim.Cmd.use(g.S, c, o), 'Cmd.use ' + o.type);
  for (let t = 0; t < (max || 40) && !(c.mode === 'use' && c.use && c.use.objId === o.id); t += 0.5) g.run(0.5);
  assert.strictEqual(c.mode, 'use', c.id + ' benutzt ' + o.type);
}
const api = (g) => g.PS.Packs.api(ID);

test('Pack aktiviert: Ort, Geräte für Garten und Park, Eis-Sorten, Aufstellung ohne Überlappung', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.id + ': ' + e.msg), []);
  const L = PS.R.locations[ID];
  assert.ok(L && L.outdoor && L.sky && L.width >= 480 && L.icon.rows.length === 7);
  for (const name of Object.keys(PS.R.types)) {
    if (PS.Packs.owner('types', name) !== ID) continue;
    const t = PS.R.types[name];
    assert.strictEqual(t.place, 'aussen', name);
    if (name !== N('ententeich') && name !== N('parktor')) assert.ok(t.catalog && t.catalog.group === 'draussen', name + ' im Katalog');
    assert.ok(t.tap, name + ': Antippen');
  }
  assert.strictEqual(api(g).EIS.length, 5);
  for (const e of api(g).EIS) assert.ok(PS.R.items[e.item] && PS.R.items[e.item].wert === 1, e.item);
  // Aufstellung im Park: alles im Ort, nichts überlappt
  const pl = PS.Packs.def(ID).placements.slice().sort((a, b) => a.x - b.x);
  let ende = 0;
  for (const p of pl) {
    const t = PS.R.types[p.type];
    assert.strictEqual(p.loc, ID);
    assert.ok(p.x >= ende, p.id + ' überlappt');
    ende = p.x + t.w;
  }
  assert.ok(ende <= L.width);
  assert.ok(PS.R.icons[PS.R.actions[N('fangen')].ring.icon], 'Rad-Symbol');
});

test('Jedes Spielgerät über Cmd.use: das passende Bedürfnis steigt, Invarianten halten', () => {
  for (const [kurz, need] of USE_TYPEN) {
    const g = spiel();
    const o = stelle(g, kurz, 440);
    const kind = g.PS.Sim.findChar(g.S, 'kind');
    kind.needs[need] = 25;
    assert.ok(g.PS.Sim.Cmd.use(g.S, kind, o), kurz);
    let best = 25;
    for (let i = 0; i < 90; i++) { g.run(0.5); best = Math.max(best, kind.needs[need]); }
    assert.ok(best > 35, kurz + ': ' + need + ' ' + best.toFixed(1));
    g.check();
  }
});

test('Antippen ohne Figur: jedes Ding reagiert sichtbar und hörbar', () => {
  const g = spiel();
  const PS = g.PS;
  const toene = [];
  const sfx = PS.Sim.sfx;
  PS.Sim.sfx = (name, opts) => { toene.push(name); return sfx(name, opts); };
  const typen = ['rutsche', 'wippe', 'karussell', 'klettergeruest', 'trampolin', 'ententeich', 'eiswagen', 'parktor', 'gartentor'];
  const obj = {};
  typen.forEach((k, i) => { obj[k] = stelle(g, k, 10 + i * 40); });
  for (const k of typen) {
    const vorher = toene.length;
    antippen(g, obj[k]);
    assert.ok(toene.length > vorher, k + ': Ton');
  }
  assert.ok(obj.rutsche.state.open > 0, 'Ball rollt');
  assert.ok(obj.wippe.state.wiggle > 0, 'Wippe wippt');
  assert.ok(Math.abs(obj.karussell.state.v - 0.34) < 1e-9);
  antippen(g, obj.karussell);
  assert.ok(obj.karussell.state.v > 0.6, 'dreht schneller');
  assert.ok(obj.klettergeruest.state.open > 0, 'Fahne flattert');
  assert.ok(obj.trampolin.state.open > 0, 'Tuch federt');
  assert.ok(obj.ententeich.state.open > 0 && obj.ententeich.state._ft === g.S.time, 'Wellen und Futter');
  assert.strictEqual(g.S.ext[ID].gefuettert, 1);
  assert.ok(g.S.particles.some((p) => p.kind === N('krume')), 'Futterkrümel');
  assert.ok(obj.eiswagen.state.open > 0 && obj.parktor.state.open > 0 && obj.gartentor.state.open > 0);
  // Bibliotheks-Tipps: Bank wackelt, Laterne geht an
  const bank = stelle(g, 'parkbank', 400), lat = stelle(g, 'laterne', 430);
  antippen(g, bank);
  antippen(g, lat);
  assert.ok(bank.state.wiggle > 0 && lat.state.on === true);
});

test('Trampolin: jedes Antippen höher, beim vierten ein Salto in 4 Phasen, danach wieder hüpfen', () => {
  const g = spiel();
  const PS = g.PS;
  const o = stelle(g, 'trampolin', 430);
  const kind = PS.Sim.findChar(g.S, 'kind');
  benutzeBis(g, kind, o);
  const salti = [];
  PS.on(N('salto'), (e) => salti.push(e.c.id));
  for (let i = 1; i <= 3; i++) { antippen(g, o); assert.strictEqual(o.state.hoch, i); }
  assert.strictEqual(kind.use.pose, N('huepfen'));
  antippen(g, o);
  assert.deepStrictEqual(salti, ['kind']);
  assert.strictEqual(g.S.ext[ID].salti, 1);
  assert.strictEqual(kind.use.pose, N('salto'));
  // die vier Phasen zeichnen: ohne Zufall und NaN, im Figuren-Budget
  const pose = PS.R.poses[N('salto')];
  const t0 = o.state.saltoT;
  for (let ph = 0; ph < 4; ph++) {
    g.S.time = t0 + (ph + 0.5) * 0.3;
    const cc = PS.Debug.countingContext();
    PS.Art.begin(cc, H.VIEW);
    const r0 = PS.U.rngCalls();
    const an = pose.anchor(g.S, kind, o);
    pose.draw(g.S, kind, { x: an.x, y: an.y, look: kind.look });
    assert.strictEqual(PS.U.rngCalls(), r0);
    assert.strictEqual(cc.counts.nan, 0);
    assert.ok(cc.counts.fillRect > 0 && cc.counts.fillRect <= 60, 'Phase ' + ph + ': ' + cc.counts.fillRect);
  }
  g.S.time = t0 + 1.3;
  PS.R.types[o.type].tick(g.S, o, 0.1);
  assert.strictEqual(kind.use.pose, N('huepfen'), 'zurück zum Hüpfen');
});

test('Eiswagen mit Geld aus: jedes Mal eine andere Sorte, gratis, nichts geht verloren', () => {
  const g = spiel();
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  const sorten = [];
  for (let i = 0; i < 6; i++) {
    kind.item = null;
    kind.needs.hunger = 20;
    const r = api(g).eisGeben(g.S, kind);
    sorten.push(r.item);
    assert.strictEqual(r.bezahlt, false);
    assert.ok(r.inHand ? kind.item === r.item : kind.needs.hunger > 20, 'Eis in der Hand oder gegessen');
  }
  assert.strictEqual(new Set(sorten.slice(0, 5)).size, 5, 'fünf verschiedene Sorten');
  assert.strictEqual(sorten[5], sorten[0], 'dann wieder von vorn');
});

test('Eiswagen mit Geld: 1 Münze, fehlt sie, schenkt er das Eis; der Stand wird nie negativ', () => {
  const PS = H.load({ packs: [ID], activate: false });
  PS.Packs.register({ id: 'testgeld', version: 1, coreApi: 2, provides: { wallet: {
    enabled: () => true, balance: (S) => S._muenzen, canPay: (S, n) => S._muenzen >= n,
    pay(S, n) { if (S._muenzen < n) return false; S._muenzen -= n; return true; }, earn(S, n) { S._muenzen += n; },
  } } });
  PS.Packs.activate({ strict: true });
  PS.U.seed(1);
  const S = PS.Sim.newState();
  PS.state = S;
  S._muenzen = 2;
  const kind = PS.Sim.findChar(S, 'kind');
  const bezahlt = [];
  for (let i = 0; i < 4; i++) { kind.item = null; bezahlt.push(PS.Packs.api(ID).eisGeben(S, kind).bezahlt); }
  assert.deepStrictEqual(bezahlt, [true, true, false, false]);
  assert.strictEqual(S._muenzen, 0);
});

test('Laternen gehen abends an und morgens aus', () => {
  const g = spiel();
  const a = stelle(g, 'laterne', 420), b = stelle(g, 'laterne', 460);
  g.PS.emit('nightStart', { S: g.S, day: 0 });
  assert.ok(a.state.on && b.state.on);
  g.PS.emit('dayStart', { S: g.S, day: 1, weekday: 1, workday: true });
  assert.ok(!a.state.on && !b.state.on);
});

test('Ausflug: Kinder nie allein, niemand Kleines bleibt ohne Erwachsenen zurück', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => PS.Sim.findChar(S, id));
  for (const c of S.chars) { c.mode = 'idle'; c.cmdT = 99; }
  const grp = api(g).ausflugGruppe(S, kind);
  assert.ok(grp && grp[0] === 'kind' && (grp.includes('mama') || grp.includes('papa')), 'Kind nur mit Erwachsenem');
  papa.loc = 'woanders';                       // Papa ist nicht da: Mama nimmt das Kind mit
  assert.ok(api(g).ausflugGruppe(S, mama).includes('kind'));
  kind.mode = 'use';                           // Kind ist beschäftigt: Mama bleibt
  assert.strictEqual(api(g).ausflugGruppe(S, mama), null);
  kind.mode = 'idle';
  kind.stage = 'baby';                         // ein Baby bleibt nie ohne Erwachsenen
  assert.strictEqual(api(g).ausflugGruppe(S, mama), null);
  assert.strictEqual(api(g).ausflugGruppe(S, kind), null);
  // Begleitung nur aus dem eigenen Zuhause: ein Gast ginge sonst allein heim und das Kind bliebe im Park
  kind.stage = 'kind';
  const gast = PS.Life.spawn(S, { stage: 'senior', look: mama.look, home: null }, { loc: 'zuhause', level: 0, x: 120 });
  gast.mode = 'idle'; gast.cmdT = 99;
  mama.mode = 'use';
  assert.strictEqual(api(g).ausflugGruppe(S, kind), null, 'nicht mit dem Gast');
  assert.strictEqual(api(g).ausflugGruppe(S, gast), null, 'der Gast nimmt das Kind nicht mit');
  mama.mode = 'idle';
  assert.deepStrictEqual(Array.from(api(g).ausflugGruppe(S, kind)), ['kind', 'mama']);
});

test('Autonom: Ausflug in den Park und Fangen im Park', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  S.clock = 0.3;
  const mama = PS.Sim.findChar(S, 'mama');
  for (const n of Object.keys(mama.needs)) mama.needs[n] = 90;
  mama.needs.fun = 40;
  assert.ok(g.rank(mama).some((p) => p.id === N('hingehen')), 'Ausflug geplant');
  const kind = PS.Sim.findChar(S, 'kind');
  const freund = PS.Life.spawn(S, { stage: 'kind', look: kind.look, home: null }, { loc: ID, level: 0, x: 200 });
  assert.ok(freund);
  kind.loc = ID; kind.level = 0; kind.x = 150;
  kind.needs.fun = 40;
  assert.ok(g.rank(kind).some((p) => p.id === N('fangen')), 'Fangen geplant');
});

test('Heimweg: nach der Parkzeit geht die Familie zusammen heim, kein Kleines bleibt allein im Park', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  S.clock = 0.3;
  const [mama, kind] = ['mama', 'kind'].map((id) => PS.Sim.findChar(S, id));
  assert.ok(PS.Sim.travelGroup(S, ['mama', 'kind'], ID, {}));
  for (let t = 0; t < 60 && !(api(g).imPark(mama) && api(g).imPark(kind) && mama.mode !== 'travel'); t += 0.5) g.run(0.5);
  assert.ok(api(g).imPark(mama) && api(g).imPark(kind), 'beide im Park');
  assert.ok(!g.rank(mama).some((p) => p.id === N('heimgehen')), 'gerade angekommen: bleiben');
  kind.cmdT = 0;                               // das Kind schickt gerade die Kind-Figur: Mama wartet
  assert.strictEqual(api(g).heimGruppe(S, mama), null);
  kind.cmdT = 99;
  assert.deepStrictEqual(Array.from(api(g).heimGruppe(S, mama)), ['mama', 'kind']);
  let allein = 0;
  for (let t = 0; t < 400 && (api(g).imPark(mama) || api(g).imPark(kind)); t += 0.5) {
    g.run(0.5);
    if (api(g).imPark(kind) && !api(g).imPark(mama) && kind.mode !== 'travel') allein++;
  }
  assert.ok(!api(g).imPark(mama) && !api(g).imPark(kind), 'beide wieder zu Hause');
  assert.strictEqual(allein, 0, 'Kind nie allein im Park');
  g.check();
});

// heimgehen ist seit dem Kern-Heimweg kein Behelf mehr: nachts bringt kern:heimweg die Startfamilie heim
test('Heimweg nachts: kern:heimweg bringt die Startfamilie heim, heimgehen nur früher (hungrig, Parkzeit, abends)', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  S.clock = 0.3;
  const [mama, kind] = ['mama', 'kind'].map((id) => PS.Sim.findChar(S, id));
  assert.ok(PS.Sim.travelGroup(S, ['mama', 'kind'], ID, {}));
  for (let t = 0; t < 60 && !(api(g).imPark(mama) && api(g).imPark(kind) && mama.mode !== 'travel'); t += 0.5) g.run(0.5);
  for (const c of [mama, kind]) { c.cmdT = 99; for (const n of Object.keys(c.needs)) c.needs[n] = 90; }
  const plant = (id) => g.rank(mama).find((p) => p.id === id);
  assert.ok(!plant(N('heimgehen')) && !plant('kern:heimweg'), 'tagsüber satt: bleiben');
  mama.needs.hunger = 40;
  assert.ok(plant(N('heimgehen')) && !plant('kern:heimweg'), 'hungrig: zum Essen heim, der Eiswagen reicht nicht');
  mama.needs.hunger = 90;
  S.clock = PS.Cal.at(S, 22, 0);
  const k = plant('kern:heimweg');
  assert.ok(!plant(N('heimgehen')) && k && k.plan.ids.includes('kind'), 'nachts: kern:heimweg mit dem Kind');
  const wer = [];
  PS.on('actionChosen', (e) => { if (e.c === mama || e.c === kind) wer.push(e.action); });
  let allein = 0;
  for (let t = 0; t < 120 && (api(g).imPark(mama) || api(g).imPark(kind)); t += 0.5) {
    g.run(0.5);
    if (api(g).imPark(kind) && !api(g).imPark(mama) && kind.mode !== 'travel') allein++;
  }
  assert.ok(!api(g).imPark(mama) && !api(g).imPark(kind), 'beide wieder zu Hause');
  assert.ok(wer.includes('kern:heimweg') && !wer.includes(N('heimgehen')), wer.join());
  assert.strictEqual(allein, 0, 'Kind nie allein im Park');
  g.check();
});

test('Spielstand: Park-Objekte und Pack-Daten hin und zurück, ohne Pack und wieder mit', () => {
  const g = spiel();
  const o = stelle(g, 'karussell', 440);
  o.state.v = 0.5;
  api(g).daten(g.S).salti = 3;
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  assert.ok(ohne.S.orphans.objects.some((x) => x.type === N('karussell')));
  const wieder = ohne.reload({ packs: [ID] });
  assert.strictEqual(wieder.S.ext[ID].salti, 3);
  assert.ok(wieder.PS.Sim.findObj(wieder.S, o.id));
});

test('sanitize säubert Unsinn und ist der Initialisierer', () => {
  const g = spiel();
  const san = g.PS.Packs.def(ID).save.sanitize;
  const leer = { eisSorte: 0, eis: 0, salti: 0, gefuettert: 0 };
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san(undefined, 0, g.S))), leer);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san(null))), leer);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san([1, 2]))), leer);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san({ eisSorte: 99, eis: -4, salti: 'viele', gefuettert: Infinity }))),
    { eisSorte: 4, eis: 0, salti: 0, gefuettert: 0 });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(san({ eisSorte: 2.7, eis: 5, salti: 1, gefuettert: 9 }))),
    { eisSorte: 2, eis: 5, salti: 1, gefuettert: 9 });
});

test('Zeichnen: Park-Hintergrund, Schmetterlinge, Laternenlicht und Posen ohne Zufall und NaN, im Budget', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const L = PS.R.locations[ID];
  const view = { camX: 0, viewW: 500, H: 216, extra: 0, loc: ID };
  // Zeichenaufrufe (fillRect + drawImage): HD-Teile kommen als Bild, der Rückfall als Rechtecke
  let bilder = 0;
  const zaehle = (fn) => {
    const cc = PS.Debug.countingContext();
    PS.Art.begin(cc, view);
    const r0 = PS.U.rngCalls();
    fn();
    assert.strictEqual(PS.U.rngCalls(), r0, 'Zufall beim Zeichnen');
    assert.strictEqual(cc.counts.nan, 0, 'NaN');
    bilder = cc.counts.drawImage || 0;
    return cc.counts.fillRect + bilder;
  };
  S.clock = 0.3;
  assert.ok(zaehle(() => L.backdrop(PS.Art, S, view)) <= 300);
  assert.ok(zaehle(() => L.backdropDyn(PS.Art, S, view)) > 0);
  assert.strictEqual(bilder, 2, 'zwei Schmetterlinge als Bild');
  // Nacht: Laternen im Park leuchten (Scheiben aus dem HD-Frame), Glühwürmchen
  S.clock = 0.85;
  S.time = 50;
  const lat = stelle(g, 'laterne', 100);
  lat.loc = ID; lat.state.on = true;
  const licht = PS.Packs.def(ID).render[0];
  const n = zaehle(() => licht.draw(PS.Art, S, view));
  assert.ok(n >= 4 && n <= 300, 'Licht ' + n);
  assert.strictEqual(bilder, 1, 'Laternenscheibe als Bild');
  lat.loc = 'zuhause';
  // Posen: Anker und Arme liefern ganze Zahlen
  const o = stelle(g, 'wippe', 300);
  const c = { id: 'probe', x: 0, y: 0, use: { objId: o.id, slot: 1, t: 1.7 }, mode: 'use', look: {} };
  for (const name of Object.keys(PS.R.poses)) {
    if (PS.Packs.owner('poses', name) !== ID) continue;
    const p = PS.R.poses[name];
    if (p.anchor) {
      const a = p.anchor(S, c, o);
      assert.ok(Number.isInteger(a.x) && Number.isInteger(a.y), name + ': Anker ' + a.x + ',' + a.y);
    }
    if (p.arms) assert.strictEqual(p.arms(1.3, c).length, 2, name);
  }
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §9): jeder Typ über sprite, ohne fehlende Frames, im Budget (≤ 12 Zeichenaufrufe)

// Ein Objekt zeichnen und zählen: { fill, img, sprites, missing }
function zeichneObjekt(g, o, night) {
  const PS = g.PS;
  const m0 = H.missingNow(PS);
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, H.VIEW);
  const r0 = PS.U.rngCalls();
  PS.Art.drawObject(g.S, o, !!night);
  assert.strictEqual(PS.U.rngCalls(), r0, o.type + ': Zufall beim Zeichnen');
  assert.strictEqual(cc.counts.nan, 0, o.type + ': NaN');
  return { fill: cc.counts.fillRect, img: cc.counts.drawImage || 0, sprites: cc.sprites.slice(), missing: H.missingSince(PS, m0) };
}

test('HD: jeder Typ zeichnet über sprite (Tag/Nacht, aus/an/offen/wackeln), keine fehlenden Frames, ≤ 12 Aufrufe', () => {
  const g = spiel({ strict: true });
  const PS = g.PS;
  const typen = Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === ID);
  assert.strictEqual(typen.length, 11);
  for (const type of typen) {
    const t = PS.R.types[type];
    assert.ok(t.sprite != null, type + ': sprite fehlt');
    assert.strictEqual(typeof t.draw, 'function', type + ': draw bleibt als Rückfall (bis H3)');
    for (const state of [{}, { on: true }, { open: 1 }, { open: 0.5 }, { wiggle: 1 }]) {
      for (const night of [false, true]) {
        const r = g.draw(type, { state, night });
        const was = type + ' ' + JSON.stringify(state) + (night ? ' nachts' : '');
        assert.deepStrictEqual(r.missing, [], was + ': fehlende Frames');
        assert.ok(r.drawImage >= 1, was + ': kein Bild');
        assert.ok(r.sprites[0].indexOf(type) === 0, was + ': erstes Bild ' + r.sprites[0]);
        assert.ok(r.fillRect + r.drawImage <= 12, was + ': ' + (r.fillRect + r.drawImage) + ' Zeichenaufrufe');
        assert.strictEqual(r.rngCalls, 0, was + ': Zufall');
        assert.strictEqual(r.nan, 0, was + ': NaN');
      }
    }
  }
  // Zustände, die man sehen muss
  const name = (type, state, night) => g.draw(N(type), { state, night }).sprites[0];
  assert.strictEqual(name('laterne', { on: true }), N('laterne.an'));
  assert.strictEqual(name('laterne', {}, true), N('laterne.nacht'));
  assert.strictEqual(name('laterne', {}), N('laterne'));
  assert.strictEqual(name('parktor', { open: 1 }), N('parktor.offen'));
  assert.strictEqual(name('gartentor', {}), N('gartentor'));
  assert.deepStrictEqual(g.draw(N('eiswagen'), { state: {} }).sprites,
    [N('eiswagen.leer'), N('eiswagen.glocke.1'), N('eiswagen.sorte.erdbeere')]);
  g.S.ext[ID].eisSorte = 3;
  assert.ok(g.draw(N('eiswagen'), { state: {} }).sprites.includes(N('eiswagen.sorte.minze')), 'Schild zeigt die nächste Sorte');
  assert.ok(g.draw(N('rutsche'), { state: { open: 1 } }).sprites.some((n) => n.indexOf(N('rutsche.ball.')) === 0), 'Ball rollt');
  assert.deepStrictEqual(g.draw(N('rutsche'), { state: { open: 0 } }).sprites, [N('rutsche')]);
  assert.ok(/^spielplatz:karussell\.dreh\.[0-5]$/.test(name('karussell', {})));
  assert.deepStrictEqual(Object.keys(PS.Sprites.stats().missing), []);
});

test('HD: Wippe mit Vogel, Trampolin gibt nach, Teich im Winter, Enten als Teil-Frames', () => {
  const g = spiel({ strict: true });
  const PS = g.PS, S = g.S;
  const kind = PS.Sim.findChar(S, 'kind');
  const wippe = stelle(g, 'wippe', 200), tramp = stelle(g, 'trampolin', 300), teich = stelle(g, 'ententeich', 20);
  // allein auf der Wippe: Vogel auf der freien Seite (Neigung in den 4 Stufen der Frames)
  kind.mode = 'use'; kind.use = { objId: wippe.id, slot: 0, t: 0 };
  for (const time of [0, 0.3, 0.7, 1.1, 1.9]) {
    S.time = time;
    const r = zeichneObjekt(g, wippe, false);
    assert.deepStrictEqual(r.missing, []);
    assert.ok(/^spielplatz:wippe\.neigung\.[0-3]$/.test(r.sprites[0]), r.sprites[0]);
    assert.strictEqual(r.img, 2, 'Wippe + Vogel');
    assert.strictEqual(r.fill, 0);
  }
  // Trampolin mit Springer: unten gibt das Tuch nach
  kind.use = { objId: tramp.id, slot: 0, t: 0 };
  const tuecher = new Set();
  for (let i = 0; i < 9; i++) {
    S.time = i * 0.1;
    const r = zeichneObjekt(g, tramp, false);
    assert.deepStrictEqual(r.missing, []);
    tuecher.add(r.sprites[0]);
  }
  assert.ok(tuecher.has(N('trampolin.tief')) && tuecher.has(N('trampolin')), [...tuecher].join(', '));
  kind.mode = 'idle'; kind.use = null;
  // Teich: Bild + Mama-Ente + 3 Küken (gespiegelt nach Blickrichtung), Glitzern und Ringe als R2
  teich.state.open = 1;
  const r = zeichneObjekt(g, teich, false);
  assert.deepStrictEqual(r.missing, []);
  assert.strictEqual(r.img, 5);
  assert.ok(r.fill + r.img <= 12, 'Teich ' + (r.fill + r.img));
  assert.strictEqual(r.sprites[0], N('ententeich'));
  const cal = PS.Cal.season;
  PS.Cal.season = () => 'winter';
  try { assert.strictEqual(PS.R.types[N('ententeich')].sprite(teich, S, false), N('ententeich.winter')); } finally { PS.Cal.season = cal; }
});

test('HD: Ortsbild, Schmetterlinge, Laternen, Hand-Dinge, Partikel und Salto-Frames', () => {
  const g = spiel({ strict: true });
  const PS = g.PS, S = g.S;
  const L = PS.Loc.get(ID);
  const groesse = (n) => { const z = PS.Sprites.size(n); return z && { w: z.w, h: z.h }; };   // Objekt aus dem vm-Kontext
  assert.strictEqual(L.backdropSprite, 'ort.' + ID);
  assert.deepStrictEqual(groesse(L.backdropSprite), { w: 2 * L.width, h: 2 * PS.MAX_H });
  // ganzes Bild im Park, Tag und Nacht: Ortsbild statt Rechteck-Hintergrund, nichts fehlt
  const view = Object.assign({}, H.VIEW, { loc: ID, camX: 0, viewW: 500 });
  for (const [clock, time] of [[0.3, 12.3], [0.9, 50]]) {
    S.clock = clock; S.time = time;
    for (const o of S.objects) if (o.type === N('laterne')) o.state.on = clock > 0.5;
    const m0 = H.missingNow(PS);
    const cc = PS.Debug.countingContext({ log: true });
    PS.Render.frame(cc, S, view, { maxZ: PS.Z.UI - 1 });
    assert.deepStrictEqual(H.missingSince(PS, m0), [], 'fehlende Frames um ' + clock);
    const bilder = cc.log.filter((l) => l.indexOf('I ') === 0).map((l) => l.split(' ')[1]);
    assert.ok(bilder.includes('ort.' + ID), 'Ortsbild');
    for (const t of ['parktor', 'parkbank', 'rutsche', 'klettergeruest', 'ententeich', 'trampolin']) {
      assert.ok(bilder.some((b) => b.indexOf(N(t)) === 0), t + ' als Bild');
    }
    if (clock < 0.5) assert.strictEqual(bilder.filter((b) => b.indexOf('ort.' + ID + '.falter.') === 0).length, 2, 'Schmetterlinge');
    // zwei Laternen, dazu ihre zwei Leuchtköpfe aus dem Licht-Haken (PS.Sprites.part meldet denselben Frame)
    else assert.strictEqual(bilder.filter((b) => b === N('laterne.an')).length, 4, 'Laternen an');
  }
  // Hand-Dinge: Frame item.<Sorte> mit Anker (Handpunkt), draw nimmt ihn (ein Bild, kein Rechteck)
  for (const e of api(g).EIS) {
    const it = PS.R.items[e.item];
    assert.strictEqual(it.sprite, 'item.' + e.item);
    assert.ok(PS.Sprites.frame(it.sprite).pivot, it.sprite + ': Anker');
    for (const dir of [-1, 1]) {
      const cc = PS.Debug.countingContext();
      PS.Art.begin(cc, H.VIEW);
      it.draw(100, 150, dir);
      assert.strictEqual(cc.counts.drawImage, 1, e.item);
      assert.strictEqual(cc.counts.fillRect, 0, e.item);
    }
  }
  // Partikel: Bildnamen, die es gibt (≤ 8×8 Sprite-px)
  for (const k of [N('krume'), N('tropfen')]) {
    const f = PS.R.particles[k];
    assert.strictEqual(f, 'p.' + k);
    const sz = PS.Sprites.size(f);
    assert.ok(sz && sz.w <= 8 && sz.h <= 8, f);
  }
  // Symbole: A.icon nimmt icon.<name> aus dem Pack-Blatt
  for (const k of [N('fangen'), N('eis')]) assert.deepStrictEqual(groesse('icon.' + k), { w: 14, h: 14 });
  // Salto: vier Phasen als Ganzkörper-Frames (für den Figuren-Kern, hd/figuren)
  const kind = PS.Sim.findChar(S, 'kind');
  const tramp = stelle(g, 'trampolin', 300);
  kind.use = { objId: tramp.id, slot: 0, t: 0 };
  tramp.state.saltoT = S.time;
  const pose = PS.R.poses[N('salto')];
  const phasen = new Set();
  for (let ph = 0; ph < 4; ph++) {
    const S2 = Object.assign({}, S, { time: tramp.state.saltoT + (ph + 0.5) * 0.3 });
    const n = pose.sprite(kind, S2, null);
    assert.ok(PS.Sprites.has(n), n);
    phasen.add(n);
  }
  assert.strictEqual(phasen.size, 4);
  kind.use = null;
});
