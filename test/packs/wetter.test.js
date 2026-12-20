// Tests für das Pack „wetter“ (Sonne, Regen, Schnee).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'wetter';

function spiel(seed) {
  const g = H.game({ packs: [ID], seed: seed || 1 });
  return { g, PS: g.PS, S: g.S, def: g.PS.Packs.def(ID), api: g.PS.Packs.api(ID) };
}
const stelle = (g, type, x) => g.PS.World.addObject(g.S, { type, loc: 'zuhause', level: 0, x });
function tippe(g, o) {
  const r = g.PS.Loc.of(o).objRect(o);
  g.PS.R.types[o.type].tap(g.S, o, Object.assign({ cx: r.x + r.w / 2 }, r));
}

test('Pack aktiviert ohne Fehler, auch ohne optionale Packs und mit Geld „aus“', () => {
  const { g, PS, S, api } = spiel();
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.id + ': ' + e.msg), []);
  assert.strictEqual(PS.Wallet.enabled(S), false);
  assert.strictEqual(PS.Wallet.canPay(S, 8), true);
  for (const n of Object.keys(PS.R.types)) {
    if (PS.Packs.owner('types', n) !== ID) continue;
    const t = PS.R.types[n];
    assert.ok(typeof t.tap === 'function', n + ': tap');
    if (t.catalog && t.catalog.price != null) assert.ok(Number.isInteger(t.catalog.price) && t.catalog.price >= 0, n);
  }
  assert.ok(api.KINDS.indexOf('gewitter') < 0, 'nie Gewitter');
  assert.strictEqual(api.wetter(S), 'klar');
  g.run(30).check();
});

test('Wetterhäuschen: Antippen bringt das nächste Wetter (klar → wolkig → regen → schnee → wind → klar)', () => {
  const { g, S, api } = spiel();
  const o = stelle(g, 'wetter:wetterhaeuschen', 306);
  const seen = [];
  for (let i = 0; i < 5; i++) { tippe(g, o); seen.push(api.wetter(S)); }
  assert.deepStrictEqual(seen, ['wolkig', 'regen', 'schnee', 'wind', 'klar']);
  assert.ok(o.state.open > 0);
});

test('Wolke: Antippen macht Regen, noch einmal Sonne; im Winter schneit es', () => {
  const { g, S, PS, api } = spiel();
  const o = stelle(g, 'wetter:wolke', 414);
  tippe(g, o);
  assert.strictEqual(api.wetter(S), 'regen');
  assert.strictEqual(PS.Env.weather(S), 'regen');
  tippe(g, o);
  assert.strictEqual(api.wetter(S), 'klar');
  S.day = 24;                                  // Winter (8 Tage je Jahreszeit)
  assert.strictEqual(PS.Cal.season(S), 'winter');
  tippe(g, o);
  assert.strictEqual(api.wetter(S), 'schnee');
});

test('Schneemann: dreimal antippen macht ihn fertig (Ereignis für album), danach hüpft die Mütze', () => {
  const { g, PS } = spiel();
  const o = stelle(g, 'wetter:schneemann', 440);
  const fertig = [];
  PS.on('wetter:schneemann', (e) => fertig.push(e.o));
  assert.ok(PS.World.hasTag(o, 'schneemann'), 'Wunsch „schneemann“ von charakter');
  assert.strictEqual(o.state.stufe, 0);
  for (let i = 1; i <= 3; i++) { tippe(g, o); assert.strictEqual(o.state.stufe, i); }
  assert.deepStrictEqual(fertig, [o]);
  tippe(g, o);
  assert.strictEqual(fertig.length, 1, 'nur einmal');
  assert.strictEqual(o.state.stufe, 3);
  assert.ok(o.state.open > 0, 'Mütze hüpft');
  const r = g.draw('wetter:schneemann', { state: { stufe: 3, open: 1 } });   // HD: ein Bild, keine Rechtecke
  assert.deepStrictEqual([r.drawImage, r.fillRect, r.missing], [1, 0, []]);
  assert.ok(r.sprites[0].startsWith('wetter:schneemann.stufe3.huepf.'), r.sprites[0]);
});

test('Schlechtes Wetter endet nach höchstens einem halben Tag, Regen hinterlässt Pfützen und einen Regenbogen', () => {
  const { PS, S, def, api } = spiel();
  api.setzen(S, 'regen', { staerke: 1 });
  const t0 = S.gameTime;
  let nass = 0, ende = null, pfuetze = null;
  for (let i = 0; i < 300; i++) {
    S.gameTime = t0 + i;
    def.tickSlow(S);
    nass = Math.max(nass, api.pfuetzen(S));
    pfuetze = pfuetze || S.objects.find((o) => o.type === 'wetter:pfuetze');
    if (ende == null && api.wetter(S) !== 'regen') ende = i;
  }
  assert.ok(ende != null && ende <= 241, 'Regen endet nach ' + ende + ' s');
  assert.ok(nass > 0.5, 'Pfützen ' + nass);
  assert.ok(pfuetze && PS.World.hasTag(S.objects.find((o) => o.id === 'schaukel'), 'schaukel'), 'Pfütze im vollen Garten');
  assert.strictEqual(pfuetze.x, 403, 'mittig unter der Schaukel');
  assert.ok(S.ext[ID].bogen > t0 + ende, 'Regenbogen nach dem Regen');
  assert.ok(['klar', 'wolkig'].indexOf(api.wetter(S)) >= 0);
});

test('Kleidung: draußen bei Regen Regenjacke, bei Schnee Wintersachen, drinnen nichts', () => {
  const { PS, S, def, api } = spiel();
  const mama = PS.Sim.findChar(S, 'mama'), kind = PS.Sim.findChar(S, 'kind');
  mama.level = 0; mama.x = 450; mama.y = PS.Loc.get('zuhause').floorY(0);
  api.setzen(S, 'regen');
  assert.strictEqual(api.kleidung(S, mama), 'regen');
  assert.strictEqual(api.kleidung(S, kind), null, 'Kind ist im Haus');
  api.setzen(S, 'schnee');
  assert.strictEqual(api.kleidung(S, mama), 'winter');
  S.gameTime = 10; def.tickSlow(S);              // zieht alle 2 s um
  assert.strictEqual(mama.ext[ID].k, 'winter');
  PS.Settings.set(ID, 'kleidung', false);
  assert.strictEqual(api.kleidung(S, mama), null, 'Elternschalter');
});

test('Render-Hooks: jedes Wetter, Tag und Nacht, ohne Zufall und NaN, unter 300 Rechtecken', () => {
  const { PS, S, def } = spiel();
  const d = S.ext[ID];
  d.schnee = 1; d.pfuetze = 1; d.bogen = 1e9;
  assert.strictEqual(def.render.length, 4);
  for (const art of ['klar', 'wolkig', 'regen', 'schnee', 'wind']) {
    for (const day of [0, 8, 16, 24]) {
      for (const clock of [0.3, 0.85]) {
        S.env = { weather: art, intensity: 1, temp: 5 }; S.day = day; S.clock = clock; S.time = 12.3 + day; S._wetter = null;
        for (const h of def.render) {
          const cc = PS.Debug.countingContext();
          const view = { loc: 'zuhause', L: PS.Loc.get('zuhause'), camX: 104, viewW: 400, H: 216, extra: 24, dl: PS.Cal.daylight(S) };
          PS.Art.begin(cc, view);
          const r0 = PS.U.rngCalls();
          h.draw(PS.Art, S, view);
          const tag = h.id + ' ' + art + ' Tag ' + day;
          assert.strictEqual(PS.U.rngCalls(), r0, tag + ': Zufall');
          assert.strictEqual(cc.counts.nan, 0, tag + ': NaN');
          assert.ok(cc.counts.fillRect <= 300, tag + ': ' + cc.counts.fillRect);
        }
      }
    }
  }
});

test('Wandkalender: Woche mit Wetterbildern, Bildchen anderer Packs, Antippen blättert', () => {
  const { g, S, api } = spiel();
  const w = api.woche(S);
  assert.strictEqual(w.length, 7);
  assert.ok(w.every((x) => api.KINDS.indexOf(x.wetter) >= 0));
  assert.ok(api.markiere(S, 3, 'party:torte'));
  assert.strictEqual(api.bildchen(S, 3), 'party:torte');
  assert.strictEqual(api.woche(S)[3].bild, 'party:torte');
  assert.ok(!api.markiere(S, -1, 'x') && !api.markiere(S, 2, 42));
  api.markiere(S, 3, null);
  assert.strictEqual(api.bildchen(S, 3), null);
  const o = stelle(g, 'wetter:wandkalender', 276);
  tippe(g, o);
  assert.strictEqual(o.state.blatt, 1);
  assert.ok(o.state.open > 0);
});

test('Wandkalender: Blatt im eigenen Feld übersteht den Spielstand, state.v bleibt in 0–1', () => {
  const { g, PS } = spiel();
  const o = stelle(g, 'wetter:wandkalender', 276);
  for (let i = 0; i < 4; i++) tippe(g, o);
  assert.strictEqual(o.state.blatt, 4);
  assert.strictEqual(o.state.v, 0, 'v ist kein Zähler');
  g.roundtrip();
  const data = JSON.parse(JSON.stringify(PS.Save.serialize(g.S)));
  const rec = data.objects.find((r) => r.id === o.id);
  assert.strictEqual(rec.state.blatt, 4);
  // alter Stand mit v als Zähler und Unsinn im Blatt: v bleibt in 0–1, das Blatt landet in der Woche
  rec.state = { on: false, v: 5, blatt: -2 };
  const g2 = H.game({ packs: [ID], seed: 1, save: data });
  const o2 = g2.S.objects.find((x) => x.id === o.id);
  assert.ok(o2.state.v >= 0 && o2.state.v <= 1, 'v ' + o2.state.v);
  tippe(g2, o2);
  assert.strictEqual(o2.state.blatt, 6, '-2 ist Blatt 5, Antippen blättert auf 6');
  assert.strictEqual(g2.draw('wetter:wandkalender', { state: { open: 1, blatt: 9.5 } }).nan, 0);
});

test('sanitize: Unsinn wird gesäubert, gültige Daten bleiben', () => {
  const { def, S } = spiel();
  const z = def.save.sanitize({ art: 'gewitter', staerke: 'viel', pfuetze: 7, schnee: NaN, bogen: -3,
    woche: { start: 'x', plan: [] }, marken: { 3: 'party:torte', abc: 'x', 4: 5 } }, 1, S);
  assert.strictEqual(z.art, 'klar');
  assert.strictEqual(z.staerke, 0);
  assert.strictEqual(z.pfuetze, 1);
  assert.strictEqual(z.schnee, 0);
  assert.strictEqual(z.bogen, 0);
  assert.strictEqual(z.woche, null);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(z.marken)), { 3: 'party:torte' });
  for (const junk of [null, undefined, 5, 'x', []]) assert.strictEqual(def.save.sanitize(junk, 0, S).art, 'klar');
  const ok = def.save.sanitize({ art: 'schnee', staerke: 0.5, woche: { start: 7, plan: ['klar', 'regen', 'schnee', 'wind', 'wolkig', 'klar', 'klar'] } }, 1, S);
  assert.strictEqual(ok.art, 'schnee');
  assert.strictEqual(ok.woche.plan[2], 'schnee');
});

test('Benutzen: Kind baut den Schneemann fertig und springt in die Pfütze', () => {
  const { g, PS, S } = spiel();
  const kind = PS.Sim.findChar(S, 'kind');
  const sm = stelle(g, 'wetter:schneemann', 440);
  sm.state.stufe = 2;
  kind.needs.fun = 30;
  assert.ok(PS.Sim.Cmd.use(S, kind, sm));
  g.run(40);
  assert.strictEqual(sm.state.stufe, 3);
  assert.ok(kind.needs.fun > 30);
  S.ext[ID].pfuetze = 1;
  const pf = stelle(g, 'wetter:pfuetze', 420);
  kind.needs.fun = 30;
  assert.ok(PS.Sim.Cmd.use(S, kind, pf));
  g.run(30).check();
  assert.ok(kind.needs.fun > 30);
});

test('Eigene Aktion: Kinder machen bei Schnee einen Schneeengel', () => {
  const { g, PS, S, api } = spiel();
  api.setzen(S, 'schnee'); S.ext[ID].schnee = 1; S.clock = 0.3;
  const kind = PS.Sim.findChar(S, 'kind');
  for (const n in kind.needs) kind.needs[n] = 90;
  assert.ok(g.rank(kind).some((p) => p.id === 'wetter:schneeengel'));
});

test('Spielstand: Wetter hin und zurück, ohne Pack geladen und wieder mit Pack', () => {
  const { g, S, api } = spiel();
  api.setzen(S, 'schnee', { staerke: 0.9 });
  api.markiere(S, 5, 'wetter:torte');
  S.ext[ID].schnee = 0.7;
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload({});
  assert.strictEqual(wieder.S.ext[ID].art, 'schnee');
  assert.strictEqual(wieder.S.ext[ID].marken[5], 'wetter:torte');
  assert.strictEqual(wieder.PS.Env.weather(wieder.S), 'schnee');
});

test('Jahreszeit: Themenfarben blenden über 3 s zum Herbstlaub über', () => {
  const { PS, S, def, api } = spiel();
  S.day = 16;                                  // Herbst
  def.tickSlow(S);
  for (let i = 0; i < 40; i++) def.tick(S, 0.1, 0.1);
  assert.strictEqual(PS.Theme.get('laub', '#000000'), api.farben('herbst').laub);
});

test('Jahreszeit springt mitten in der Woche: Plan und Wetter passen danach zur neuen Jahreszeit', () => {
  const { PS, S, def, api } = spiel();
  const d = S.ext[ID];
  const ARTEN = { fruehling: ['klar', 'wolkig', 'regen', 'wind'], winter: ['klar', 'wolkig', 'schnee'] };
  S.day = 3; S.seasonOffset = 0;                 // Frühling, mitten in der Woche
  PS.Time.sync(S);
  def.tickSlow(S);
  api.setzen(S, 'regen');
  const heute = PS.Cal.weekday(S), vorher = d.woche.plan.slice(), start = d.woche.start;
  d.woche.plan[6] = 'regen';
  S.seasonOffset = 21;                           // jetzt Winter (wie „Jahreszeiten wie draußen“ oder Debug)
  assert.strictEqual(PS.Cal.season(S), 'winter');
  PS.Time.sync(S);
  def.tickSlow(S);
  assert.strictEqual(d.woche.start, start, 'dieselbe Woche');
  for (let i = 0; i < heute; i++) assert.strictEqual(d.woche.plan[i], vorher[i], 'vergangener Tag ' + i);
  for (let i = heute; i < 7; i++) assert.ok(ARTEN.winter.includes(d.woche.plan[i]), 'Tag ' + i + ': ' + d.woche.plan[i]);
  assert.ok(ARTEN.winter.includes(api.wetter(S)), 'kein Regen auf Schnee: ' + api.wetter(S));
  assert.strictEqual(d.saison, 'winter');
  // zurück in den Frühling: Schnee hört auf
  api.setzen(S, 'schnee');
  S.seasonOffset = 0;
  PS.Time.sync(S);
  def.tickSlow(S);
  assert.ok(ARTEN.fruehling.includes(api.wetter(S)), 'kein Schnee im Frühling: ' + api.wetter(S));
  for (let i = heute; i < 7; i++) assert.ok(ARTEN.fruehling.includes(d.woche.plan[i]), 'Frühling Tag ' + i);
});

// ---------------------------------------------------------------------------
// HD-Bilder (plan/04 §5, §9.2): jeder Typ, jedes Hand-Ding, jeder Pose-Zusatz, jedes Partikel, die Kleidung und der
// Schmuck der Render-Hooks zeichnen Frames aus art/*.json, ohne fehlende Frames.

function zeichne(PS, fn, view) {
  const cc = PS.Debug.countingContext({ sprites: true });
  const m0 = H.missingNow(PS);
  PS.Art.begin(cc, view || H.VIEW);
  fn();
  return { cc, missing: H.missingSince(PS, m0) };
}

test('HD: jeder Typ zeichnet sein Bild in allen Zuständen, ohne fehlende Frames, alle Typ-Frames erreichbar', () => {
  const { g, PS, S, api } = spiel();
  const d = S.ext[ID];
  const typen = Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === ID).sort();
  assert.strictEqual(typen.length, 11);
  assert.deepStrictEqual(typen.filter((n) => !PS.R.types[n].sprite), [], 'jeder Typ hat sprite');
  assert.deepStrictEqual(typen.filter((n) => PS.R.types[n].spriteOpts).sort(), ['wetter:schlitten', 'wetter:wolke'],
    'Wolke (schwebt) und Schlitten (schaukelt) versetzen ihr Bild über spriteOpts');
  const zustaende = [{}, { open: 1 }, { wiggle: 1 }, { stufe: 1 }, { stufe: 2 }, { stufe: 3 }, { stufe: 3, open: 1 }, { leer: 1 },
    { open: 1, v: 6, blatt: 6 }];
  const gesehen = new Set();
  for (const art of ['klar', 'regen', 'schnee']) {
    api.setzen(S, art);
    d.woche.plan = ['klar', 'wolkig', 'regen', 'schnee', 'wind', 'klar', 'klar'];
    d.marken = { [d.woche.start + 5]: 'feste:fest', [d.woche.start + 6]: 'party:torte' };
    for (const nass of [0.1, 0.4, 0.6, 1]) {
      d.pfuetze = nass; d.schnee = nass;
      for (const n of typen) {
        for (const st of zustaende) {
          for (const time of [0, 0.1, 0.15, 0.2, 0.37, 0.6, 0.8, 1.1]) {
            S.time = time;
            const r = g.draw(n, { state: st });
            const tag = n + ' ' + art + ' ' + nass + ' ' + JSON.stringify(st) + ' t=' + time;
            assert.deepStrictEqual(r.missing, [], tag);
            assert.ok(r.drawImage >= 1, tag + ': kein Bild');
            assert.ok(r.fillRect <= 3, tag + ': ' + r.fillRect + ' Rechtecke');   // nur die Spritzer der Pfütze
            assert.ok(r.fillRect + r.drawImage <= 12, tag + ': ' + (r.fillRect + r.drawImage) + ' Zeichenaufrufe');
            assert.strictEqual(r.rngCalls, 0, tag + ': Zufall');
            assert.strictEqual(r.nan, 0, tag + ': NaN');
            for (const sp of r.sprites) gesehen.add(sp);
          }
        }
      }
    }
  }
  const alle = Array.from(PS.Sprites.names(ID + ':')).filter((n) => typen.some((t) => n === t || n.startsWith(t + '.')));
  assert.ok(alle.length >= 50, alle.length + ' Typ-Frames');
  assert.deepStrictEqual(alle.filter((n) => !gesehen.has(n)), [], 'nie gezeichnete Typ-Frames');
});

test('HD: Hand-Dinge, Pose-Zusätze und Partikel zeichnen je ein Bild statt Rechtecken', () => {
  const { PS, S } = spiel();
  for (const k of ['wetter:drachen', 'wetter:kakao', 'wetter:schirm']) {
    const it = PS.R.items[k];
    assert.strictEqual(it.sprite, 'item.' + k);
    assert.ok(PS.Sprites.frame(it.sprite).pivot, k + ': Pivot = Handpunkt');
    for (const dir of [1, -1]) {
      const { cc, missing } = zeichne(PS, () => it.draw(100, 120, dir));
      assert.deepStrictEqual([cc.counts.drawImage, cc.counts.fillRect, missing], [1, 0, []], k + ' dir ' + dir);
      if (dir > 0) assert.deepStrictEqual(Array.from(cc.sprites), ['item.' + k]);   // gespiegelt benennt der Zähl-Kontext die Seite
    }
  }
  const F = { handR: { x: 100, y: 110 }, handL: { x: 90, y: 110 } };
  const over = new Set();
  for (const time of [0, 0.2, 0.4, 0.6, 0.8, 0.95, 1.5]) {
    S.time = time;
    for (const [pose, item, n] of [['wetter:drachen', null, 1], ['wetter:schirm', null, 1], ['wetter:schirm', 'wetter:schirm', 0]]) {
      const { cc, missing } = zeichne(PS, () => PS.R.poses[pose].overlay(S, { item }, F));
      assert.deepStrictEqual([cc.counts.drawImage, cc.counts.fillRect, missing], [n, 0, []], pose + ' ' + item);
      for (const sp of cc.sprites) over.add(sp);
    }
  }
  const alleOver = Array.from(PS.Sprites.names('pose.wetter:drachen.over')).concat(Array.from(PS.Sprites.names('pose.wetter:schirm.over')));
  assert.deepStrictEqual(alleOver.filter((n) => !over.has(n)), []);
  for (const [kind, seed, want] of [['wetter:tropfen', 0.3, 'p.wetter:tropfen'], ['wetter:flocke', 0.2, 'p.wetter:flocke.0'],
    ['wetter:flocke', 0.8, 'p.wetter:flocke.1'], ['wetter:blatt', 0.1, 'p.wetter:blatt.0'], ['wetter:blatt', 0.9, 'p.wetter:blatt.3']]) {
    const p = { kind, seed, x: 50.3, y: 60.7, t: 0.1, life: 1 };
    const { cc, missing } = zeichne(PS, () => PS.R.particles[kind](PS.Art, p, 50, 61));
    assert.deepStrictEqual([cc.counts.drawImage, cc.counts.fillRect, missing, Array.from(cc.sprites)], [1, 0, [], [want]], kind);
  }
});

test('HD: Kleidung aus figur.json für alle Lebensstufen, Schneeengel als Frame mit Kopfpunkt für hd/figuren', () => {
  const { PS, S } = spiel();
  const mama = PS.Sim.findChar(S, 'mama');
  const layers = {};
  for (const l of PS.R.charLayers) if (l.id.indexOf(ID + ':') === 0) layers[l.id.slice(ID.length + 1)] = l;
  for (const stage of Object.keys(PS.R.stages)) {
    const m = PS.R.stages[stage], b = 'b' + m.bw + 'x' + m.bh, k = 'k' + m.hw;
    const faelle = [
      ['regen', 1, ['fig.bein.' + b + '.wetter:gummistiefel', 'fig.rumpf.' + b + '.wetter:regenjacke', 'fig.kopf.' + k + '.wetter:kapuze']],
      ['winter', 2, ['fig.bein.' + b + '.wetter:winterstiefel', 'fig.rumpf.' + b + '.wetter:winterjacke.v2', 'fig.hand.wetter:handschuh.v2',
        'fig.hand.wetter:handschuh.v2', 'fig.kopf.' + k + '.wetter:bommelmuetze.v2']],
      ['sonne', 3, ['fig.kopf.' + k + '.wetter:sonnenhut']],
    ];
    for (const [art, f, want] of faelle) {
      const c = Object.assign(JSON.parse(JSON.stringify(mama)), { stage, ext: { [ID]: { k: art, f } } });
      const { cc, missing } = zeichne(PS, () => PS.Art.drawChar(S, c));
      const tag = stage + ' ' + art;
      assert.deepStrictEqual(missing, [], tag);
      assert.deepStrictEqual(Array.from(cc.sprites).filter((n) => n.indexOf(ID + ':') >= 0), want, tag);
      // hd/figuren: charLayers.sprite liefert dieselben Rumpf- und Kopf-Frames (Platz aus F über den Namen)
      const F = { bw: m.bw, bh: m.bh, hw: m.hw, pose: 'stand' };
      if (art !== 'sonne') assert.strictEqual(layers.jacke.sprite(c, S, F), want[1], tag);
      assert.strictEqual(layers.muetze.sprite(c, S, F), want[want.length - 1], tag);
      assert.ok(PS.Sprites.frame(want[want.length - 1]).pivot, tag + ': Kopfteil mit Pivot');
    }
  }
  const engel = PS.R.poses['wetter:schneeengel'];
  for (const stage of ['kleinkind', 'kind', 'teen']) {
    const m = PS.R.stages[stage], F = { hw: m.hw, x: 100, y: 120 };
    for (const time of [0, 0.6]) {
      const name = engel.sprite({ stage }, Object.assign({}, S, { time }), F);
      assert.ok(PS.Sprites.has(name), stage + ': ' + name);
    }
    const h = engel.head({ stage }, F);
    assert.ok(Number.isFinite(h.x) && Number.isFinite(h.y) && h.x < 100 && h.y < 120, stage);
  }
});

test('HD: Regenbogen und Schmuck der Jahreszeiten (Blüten, Nest, Äpfel, Herbstkrone, Schneehaube, Falter) als Bilder', () => {
  const { PS, S, def } = spiel();
  const d = S.ext[ID];
  d.schnee = 1; d.bogen = 1e9;
  const hook = (id) => def.render.find((h) => h.id === ID + ':' + id);
  const gesehen = new Set();
  for (const day of [0, 8, 16, 24]) {
    for (const time of [0.1, 0.6, 1.3]) {
      S.env = { weather: 'klar', intensity: 0, temp: 5 }; S.day = day; S.clock = 0.4; S.time = time; S._wetter = null;
      const view = { loc: 'zuhause', L: PS.Loc.get('zuhause'), camX: 300, viewW: 400, H: 216, extra: 24, dl: PS.Cal.daylight(S) };
      for (const id of ['himmel', 'schmuck']) {
        const { cc, missing } = zeichne(PS, () => hook(id).draw(PS.Art, S, view), view);
        assert.deepStrictEqual(missing, [], id + ' Tag ' + day);
        assert.strictEqual(cc.counts.nan, 0, id + ' Tag ' + day);
        if (id === 'schmuck') assert.strictEqual(cc.counts.fillRect, 0, 'Schmuck Tag ' + day + ': nur Bilder');
        for (const n of cc.sprites) gesehen.add(n);
      }
    }
  }
  for (const n of ['wetter:regenbogen', 'wetter:schmuck.bluete.0', 'wetter:schmuck.bluete.1', 'wetter:schmuck.nest.0', 'wetter:schmuck.nest.1',
    'wetter:schmuck.apfel', 'wetter:schmuck.herbstlaub', 'wetter:schmuck.schneehaube', 'p.wetter:blatt.1', 'p.wetter:blatt.2',
    ]) assert.ok(gesehen.has(n), n + ' nicht gezeichnet');
  assert.ok([...gesehen].some((n) => n.startsWith('wetter:schmetterling.v')), 'Schmetterlinge');
});

test('HD: Wolkendecke (hell, grau, nacht) und Blätter im Wind als Bilder, nur die Tönung bleibt ein Rechteck', () => {
  const { PS, S, def } = spiel();
  const hook = (id) => def.render.find((h) => h.id === ID + ':' + id);
  const gesehen = new Set();
  for (const [art, clock] of [['wolkig', 0.4], ['regen', 0.4], ['regen', 0.85], ['schnee', 0.4], ['wind', 0.4]]) {
    for (const day of [0, 8, 16, 24]) {
      for (const time of [0.5, 37.3]) {
        S.env = { weather: art, intensity: 1, temp: 5 }; S.day = day; S.clock = clock; S.time = time; S._wetter = null;
        for (const camX of [0, 300]) {
          const view = { loc: 'zuhause', L: PS.Loc.get('zuhause'), camX, viewW: 400, H: 216, extra: 24, dl: PS.Cal.daylight(S) };
          const tag = art + ' ' + clock + ' Tag ' + day;
          const h = zeichne(PS, () => hook('himmel').draw(PS.Art, S, view), view);
          assert.deepStrictEqual(h.missing, [], tag);
          assert.strictEqual(h.cc.counts.nan, 0, tag);
          assert.ok(h.cc.counts.fillRect <= 1, tag + ': ' + h.cc.counts.fillRect + ' Rechtecke (nur die Tönung)');
          for (const n of h.cc.sprites) gesehen.add(n);
          if (art !== 'wind') continue;
          const w = zeichne(PS, () => hook('niederschlag').draw(PS.Art, S, view), view);
          assert.deepStrictEqual(w.missing, [], tag);
          assert.strictEqual(w.cc.counts.fillRect, 0, tag + ': Wind ohne Rechtecke');
          for (const n of w.cc.sprites) gesehen.add(n);
        }
      }
    }
  }
  for (const ton of ['hell', 'grau', 'nacht']) {
    for (let n = 0; n < 5; n++) assert.ok(gesehen.has('wetter:decke.' + ton + '.w' + n), 'wetter:decke.' + ton + '.w' + n + ' nicht gezeichnet');
  }
  for (const n of ['wetter:wind.blatt.v0', 'wetter:wind.blatt.v1']) assert.ok(gesehen.has(n), n + ' nicht gezeichnet');
});

test('HD: Bäume mit eigenem Bild je Jahreszeit (Wald) bekommen keinen Schmuck, der Gartenbaum weiterhin', () => {
  const g = H.game({ packs: [ID, 'wald'], seed: 1 });
  const PS = g.PS, S = g.S, def = PS.Packs.def(ID), d = S.ext[ID];
  const hook = def.render.find((h) => h.id === ID + ':schmuck');
  const L = PS.Loc.get('wald');
  const baeume = S.objects.filter((o) => o.loc === 'wald' && PS.World.hasTag(o, 'baum'));
  assert.ok(baeume.length >= 4, 'Waldbäume: ' + baeume.map((o) => o.type));
  for (const season of ['fruehling', 'sommer', 'herbst', 'winter']) {
    let day = 0;
    while (PS.Cal.season({ day, seasonOffset: 0 }) !== season) day++;
    S.env = { weather: 'klar', intensity: 0, temp: 5 }; S.day = day; S.seasonOffset = 0; S.clock = 0.4; S._wetter = null;
    d.schnee = 1;
    for (const o of baeume) assert.ok(PS.Sprites.drawable(o.type + '.' + season), o.type + '.' + season);
    for (const time of [0.1, 0.6, 1.3]) {
      S.time = time;
      const view = { loc: 'wald', L, camX: 0, viewW: L.width, H: 216, extra: 24, dl: PS.Cal.daylight(S) };
      const { cc, missing } = zeichne(PS, () => hook.draw(PS.Art, S, view), view);
      assert.deepStrictEqual(missing, [], season);
      const schmuck = [...cc.sprites].filter((n) => n.startsWith(ID + ':schmuck') || n.startsWith('p.' + ID + ':blatt'));
      assert.deepStrictEqual(schmuck, [], season + ' t=' + time + ': Schmuck an Waldbäumen');
      assert.strictEqual(cc.counts.fillRect, 0, season + ': keine Rechtecke');
    }
    // derselbe Hook schmückt den Gartenbaum (ohne Saison-Bilder) zu Hause weiter
    const zv = { loc: 'zuhause', L: PS.Loc.get('zuhause'), camX: 300, viewW: 400, H: 216, extra: 24, dl: PS.Cal.daylight(S) };
    const { cc } = zeichne(PS, () => hook.draw(PS.Art, S, zv), zv);
    assert.ok([...cc.sprites].some((n) => n.startsWith(ID + ':schmuck')), season + ': Gartenbaum ohne Schmuck');
  }
});
