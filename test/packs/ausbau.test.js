// Tests für Pack ausbau (Dachboden, Keller & Anbau). Schlank nach Elternwunsch „Gas geben“.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'ausbau';

function spiel(seed) {
  const g = H.game({ packs: [ID], seed: seed || 1 });
  const def = g.PS.Packs.def(ID);
  return { g, PS: g.PS, S: g.S, def, api: def.api, I: def.api._intern };
}
const put = (t, type, x, loc, id) => t.PS.World.addObject(t.S, { type, loc: loc || 'zuhause', level: 0, x, id });
// Objekte aus dem vm-Kontext haben eigene Prototypen: über JSON vergleichen
const json = (v) => JSON.parse(JSON.stringify(v));
// laufen lassen, bis die Figur angekommen ist (höchstens 40 s); danach geht sie von selbst bald zurück
function bisDa(g, c, loc) {
  for (let i = 0; i < 80 && (g.PS.Sim.locOf(c) !== loc || c.mode === 'travel'); i++) g.run(0.5);
}
const meine = (PS) => Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === ID);

test('Pack aktiviert: vier Unterräume der Gruppe zuhause, Portale führen in bekannte Orte, Klänge da', () => {
  const { PS, def } = spiel();
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(json(PS.Packs.errors()), []);
  const orte = json(def.locations.map((l) => l.id));
  assert.deepStrictEqual(orte, ['ausbau:dachboden', 'ausbau:keller', 'ausbau:anbau', 'ausbau:kinderzimmer']);
  for (const l of def.locations) assert.strictEqual(l.group, 'zuhause');
  for (const n of meine(PS)) {
    const t = PS.R.types[n];
    if (t.portal) assert.ok(t.portal.to === 'zuhause' || orte.indexOf(t.portal.to) >= 0, n + ' → ' + t.portal.to);
    if (t.use && t.use.sfx) assert.ok(PS.audio.has(t.use.sfx), n + ': ' + t.use.sfx);
    assert.ok(t.tap, n + ': tap fehlt');
  }
  for (const id of orte) assert.ok(PS.Loc.get(id), id);
});

test('Antippen: jedes Ding reagiert sofort mit sichtbarer Änderung', () => {
  const t = spiel();
  const { PS, S } = t;
  let x = 10;
  for (const n of meine(PS)) {
    const T = PS.R.types[n];
    const o = put(t, n, x);
    x = (x + 30) % 460;
    const vorher = JSON.stringify(o.state) + JSON.stringify(S.ext || {});
    if (typeof T.tap === 'function') T.tap(S, o, PS.Loc.of(o).objRect(o));
    else PS.Sim.Cmd.tapObj(S, o);
    const nachher = JSON.stringify(o.state) + JSON.stringify(S.ext || {});
    assert.notStrictEqual(nachher, vorher, n + ': Antippen ändert nichts');
  }
});

test('Baustelle: Antippen baut in 5 s, das Schild wird zur Glastür, im Anbau stehen Möbel', () => {
  const t = spiel();
  const { PS, S, def, api } = t;
  const o = put(t, 'ausbau:baustelle', 380, 'zuhause', 'ausbau:schild');
  const gebaut = [];
  PS.on('ausbau:gebaut', (e) => gebaut.push(e.stufe));
  assert.strictEqual(api.bauen(S, 0, o), true);
  assert.strictEqual(api.bauen(S, 0, o), false, 'zweimal tippen baut nicht doppelt');
  for (let i = 0; i < 30; i++) def.tick(S, 0.1, 0.1);
  assert.ok(o.state.bau > 0.5 && !api.gebaut(S, 1), 'mitten im Bau');
  for (let i = 0; i < 30; i++) def.tick(S, 0.1, 0.1);
  assert.ok(api.gebaut(S, 1));
  assert.deepStrictEqual(gebaut, [1]);
  const tuer = PS.Sim.findObj(S, 'ausbau:schild');
  assert.strictEqual(tuer.type, 'ausbau:anbautuer');
  assert.strictEqual(tuer.loc, 'zuhause');
  for (const id of ['ausbau:anbau-sessel', 'ausbau:anbau-sack']) assert.strictEqual(PS.Sim.findObj(S, id).loc, 'ausbau:anbau', id);
  assert.strictEqual(api.naechsteStufe(S), 2);
  assert.ok(api.fertigBauen(S, 2));
  assert.ok(PS.Sim.findObj(S, 'ausbau:kinder-hochbett'));
  assert.strictEqual(api.naechsteStufe(S), 0);
});

test('Geld: reicht es nicht, kommt der Anbau auf den Wunschzettel; ohne Geld (neutral) ist er gratis', () => {
  const t = spiel();
  const { PS, S, api } = t;
  const o = put(t, 'ausbau:baustelle', 380);
  const wuensche = [];
  const echt = { canPay: PS.Wallet.canPay, wish: PS.Wallet.wish };
  PS.Wallet.canPay = () => false;
  PS.Wallet.wish = (s, w) => wuensche.push(w);
  assert.strictEqual(api.bauen(S, 0, o), 'wunsch');
  assert.deepStrictEqual(json(wuensche), [{ type: 'ausbau:baustelle' }]);
  assert.strictEqual(S.ext.ausbau.bau.length, 0);
  PS.Wallet.canPay = echt.canPay;
  PS.Wallet.wish = echt.wish;
  assert.strictEqual(api.bauen(S, 0, o), true, 'Geld aus / ohne geld: gratis');
});

test('Gerümpelkiste und Werkbank: Überraschung, höchstens 3 Fundmünzen am Tag, Vogelhaus mit Wert', () => {
  const t = spiel();
  const { PS, S, def, api } = t;
  const kiste = put(t, 'ausbau:geruempelkiste', 60);
  const kind = PS.Sim.findChar(S, 'kind');
  let verdient = 0;
  PS.Wallet.enabled = () => true;
  PS.Wallet.earn = (s, n) => { verdient += n; };
  for (let i = 0; i < 40; i++) PS.R.types['ausbau:geruempelkiste'].use.end(S, kind, kiste, false);
  assert.strictEqual(S.ext.ausbau.funde, 40);
  assert.ok(verdient >= 1 && verdient <= 3, 'Münzen: ' + verdient);
  def.on.dayStart({ S });
  assert.strictEqual(S.ext.ausbau.muenzen, 0);
  const bank = put(t, 'ausbau:werkbank', 200);
  for (let i = 0; i < 5; i++) PS.R.types['ausbau:werkbank'].use.end(S, kind, bank, false);
  assert.strictEqual(S.ext.ausbau.voegel, 5);
  assert.strictEqual(S.objects.filter((o) => o.type === 'ausbau:vogelhaus').length, 3);
  assert.strictEqual(PS.R.items['ausbau:vogelhaus'].wert, 3);
  PS.R.types['ausbau:werkbank'].use.end(S, kind, bank, true);
  assert.strictEqual(S.ext.ausbau.voegel, 5, 'unterbrochen: kein Vogelhaus');
  assert.strictEqual(api.bereich('waschkueche').loc, 'ausbau:keller');
});

test('Autonomie: zurück aus dem Keller bei Hunger; hinauf zur Gerümpelkiste; Kern-Schalter Ausflüge', () => {
  const t = spiel();
  const { PS, S, def } = t;
  const ctx = { dl: 1, phase: 'tag', urgency: (c, n) => Math.pow((100 - c.needs[n]) / 100, 2) * 100 };
  const mama = PS.Sim.findChar(S, 'mama'), kind = PS.Sim.findChar(S, 'kind');
  const zurueck = def.actions['ausbau:zurueck'], hinauf = def.actions['ausbau:hinauf'];
  mama.loc = 'ausbau:keller';
  for (const n in mama.needs) mama.needs[n] = 90;
  assert.strictEqual(zurueck.plan(S, mama, ctx), null);
  mama.needs.hunger = 10;
  assert.ok(zurueck.plan(S, mama, ctx).score >= 80);
  const kiste = put(t, 'ausbau:geruempelkiste', 118, 'ausbau:dachboden', 'probe-kiste');
  kind.needs.fun = 20;
  const p = hinauf.plan(S, kind, ctx);
  assert.ok(p && p.target === kiste.id && p.score > 10);
  assert.strictEqual(hinauf.plan(S, kind, { dl: 0.2, phase: 'nacht', urgency: ctx.urgency }), null, 'nachts nicht');
  PS.Settings.set('kern', 'ausfluege', false);
  assert.strictEqual(hinauf.plan(S, kind, ctx), null, 'Kern-Schalter aus');
});

test('Reisen in den Anbau erst nach dem Bau (travelAllowed), Keller und Dachboden immer', () => {
  const { PS, S, api } = spiel();
  const kind = PS.Sim.findChar(S, 'kind');
  const darf = (to) => PS.filter('travelAllowed', true, { S, e: kind, to });
  assert.strictEqual(darf('ausbau:anbau'), false);
  assert.strictEqual(darf('ausbau:keller'), true);
  assert.strictEqual(darf('ausbau:dachboden'), true);
  api.fertigBauen(S, 1);
  assert.strictEqual(darf('ausbau:anbau'), true);
  assert.strictEqual(darf('ausbau:kinderzimmer'), false);
});

test('Spielstand: sanitize säubert Unsinn und ist Initialisierer', () => {
  const { def } = spiel();
  const leer = { gebaut: [false, false], muenzen: 0, funde: 0, voegel: 0, bau: [] };
  assert.deepStrictEqual(json(def.save.sanitize(undefined)), leer);
  assert.deepStrictEqual(json(def.save.sanitize('kaputt')), leer);
  assert.deepStrictEqual(json(def.save.sanitize({ gebaut: 'ja', muenzen: -5, funde: 'x', voegel: Infinity,
    bau: [{ stufe: 7 }, null, { stufe: 1, rest: 'NaN', obj: 5 }, { stufe: 1, rest: 2 }] })),
  { gebaut: [false, false], muenzen: 0, funde: 0, voegel: 0, bau: [{ obj: null, stufe: 1, rest: 0, fx: 0 }] });
  const d = def.save.sanitize({ gebaut: [true, false], funde: 12.7, bau: [{ stufe: 1, rest: 3 }, { stufe: 2, rest: 2, obj: 'x' }] });
  assert.deepStrictEqual(json(d.gebaut), [true, false]);
  assert.strictEqual(d.funde, 12);
  assert.deepStrictEqual(json(d.bau), [{ obj: 'x', stufe: 2, rest: 2, fx: 0 }], 'fertige Stufe wird nicht weitergebaut');
});

test('Zeichnen: Orte (Hintergrund-Rückfall und Gerüst-Bild) ohne NaN und ohne Zufall', () => {
  const { PS, S, def, api } = spiel();
  const gerueste = { 'ausbau:anbau': 'ort.ausbau:anbau.geruest', 'ausbau:kinderzimmer': 'ort.ausbau:kinderzimmer.geruest' };
  for (const fertig of [false, true]) {
    if (fertig) { api.fertigBauen(S, 1); api.fertigBauen(S, 2); }
    for (const L of def.locations) {
      const cc = PS.Debug.countingContext({ sprites: true });
      const view = { camX: 0, viewW: 400, H: 216, extra: 48, loc: L.id };
      PS.Art.begin(cc, view);
      const r0 = PS.U.rngCalls();
      L.backdrop(PS.Art, S, view);   // Rückfall bis H3 (solange das Ortsbild fehlt oder lädt)
      assert.ok(cc.counts.fillRect > 50, L.id + ': zu leer');
      cc.reset();
      // Gerüst: ein Bild statt Rechtecken, nach dem Bau nichts
      if (L.backdropDyn) L.backdropDyn(PS.Art, S, view);
      const soll = !fertig && gerueste[L.id] ? [gerueste[L.id]] : [];
      assert.deepStrictEqual(json(cc.sprites), soll, L.id + ': Gerüst');
      assert.strictEqual(cc.counts.fillRect, 0, L.id + ': Gerüst zeichnet Rechtecke');
      assert.strictEqual(cc.counts.nan, 0, L.id);
      assert.strictEqual(PS.U.rngCalls(), r0, L.id + ': Zufall beim Zeichnen');
    }
  }
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §9): Frames aus art/*.json über den Prüfstand (Schein-Bilder, drawImage-Protokoll)
const ART = JSON.parse(require('fs').readFileSync(require('path').join(H.ROOT, 'src/packs/41-ausbau/art/ausbau.json'), 'utf8'));
const TYP_FRAMES = Object.keys(ART.frames).filter((n) => n.indexOf(ID + ':') === 0);
// Zustandsraster: alles, was die alten draw-Funktionen unterscheiden
const ZUSTAENDE = [{}, { on: true }, { open: 1 }, { open: 0.5 }, { bau: 0.2 }, { bau: 0.5 }, { bau: 1 }, { v: 0 }, { v: 0.2 }, { v: 1 },
  { wiggle: 1 }, { wiggle: 0.5 }, { wiggle: 1.2 }, { variant: 1 }, { variant: 2 }, { variant: 3 }, { variant: 7 }];
const ZEITEN = [0, 0.05, 0.1, 0.2, 0.37, 0.5, 1.1, 2.9];

test('HD: jeder Typ zeichnet genau ein Bild, ohne fehlende Frames, ohne Rechtecke (Tag und Nacht, alle Zustände)', () => {
  const { g, PS, S } = spiel();
  const typen = meine(PS);
  assert.strictEqual(typen.length, 21);
  for (const n of typen) {
    assert.ok(PS.R.types[n].sprite, n + ': sprite fehlt');
    assert.strictEqual(typeof PS.R.types[n].draw, 'function', n + ': draw bleibt bis H3 als Rückfall');
    for (const st of ZUSTAENDE) {
      for (const night of [false, true]) {
        for (const t of ZEITEN) {
          S.time = t;
          const r = g.draw(n, { state: st, night });
          const wo = n + ' ' + JSON.stringify(st) + (night ? ' nachts' : '') + ' t=' + t;
          assert.deepStrictEqual(r.missing, [], wo + ': fehlende Frames');
          // Hängesessel: dazu das Seil zur Decke (ausbau:haengesessel.seil, overlay)
          assert.strictEqual(r.drawImage, n === 'ausbau:haengesessel' ? 2 : 1, wo + ': drawImage');
          assert.strictEqual(r.rngCalls, 0, wo + ': Zufall');
          assert.strictEqual(r.nan, 0, wo + ': NaN');
          // einziges Code-Teil: Nachtglas der Baggerkabine beim Bauen
          assert.strictEqual(r.fillRect, n === 'ausbau:baustelle' && night && st.bau > 0 ? 1 : 0, wo + ': fillRect');
          for (const f of r.sprites) assert.ok(f === n || f.indexOf(n + '.') === 0, wo + ': fremder Frame ' + f);
        }
      }
    }
  }
});

test('HD: jeder Typ-Frame im Blatt ist über sprite erreichbar (Zustände, Belegung, Zeit), Tags gleich lang wie früher', () => {
  const { PS, S } = spiel();
  const erreicht = new Set();
  for (const n of meine(PS)) {
    const tp = PS.R.types[n];
    for (const st of ZUSTAENDE) {
      for (const occ of [undefined, ['kind']]) {
        for (const night of [false, true]) {
          for (let i = 0; i < 300; i++) {
            const o = { id: 'p', type: n, loc: 'zuhause', level: 0, x: 100, occ,
              state: Object.assign({ on: false, open: 0, wiggle: 0, v: 0 }, tp.state || {}, st) };
            const name = typeof tp.sprite === 'function' ? tp.sprite(o, Object.assign({}, S, { time: i * 0.01 }), night) : tp.sprite;
            assert.strictEqual(typeof name, 'string', n);
            assert.ok(PS.Sprites.has(name), n + ': ' + name + ' fehlt');
            erreicht.add(name);
          }
        }
      }
    }
  }
  // Die Animations-Frames .0 und .2 (Ruhe) gleichen dem Grundbild; das Wackeln nimmt dafür den Ruhe-Frame
  const ruhe = /^ausbau:(dachluke\.offen|kellerfenster\.wackeln|vorratsregal\.offen)\.2$|^ausbau:haengesessel\.schaukeln\.[347]$/;
  erreicht.add('ausbau:haengesessel.seil');   // zeichnet overlay (eigener Test unten)
  const offen = TYP_FRAMES.filter((f) => !erreicht.has(f) && !ruhe.test(f));
  assert.deepStrictEqual(offen, [], 'Frames ohne Zustand');
});

test('HD: Hängesessel klingt mit s.v aus, Baustelle zeigt Ziegelreihen und Baggerarm, Kellerfenster wippt', () => {
  const { PS, S } = spiel();
  const T = (n) => PS.R.types['ausbau:' + n];
  const bild = (n, st, t, night, occ) => T(n).sprite({ type: 'ausbau:' + n, occ, state: Object.assign({ open: 0, wiggle: 0, v: 0 }, st) },
    Object.assign({}, S, { time: t }), !!night);
  const spitze = Math.PI / 6;   // sin(3t) = 1
  assert.strictEqual(bild('haengesessel', { v: 1 }, spitze), 'ausbau:haengesessel.schaukeln.2');
  assert.strictEqual(bild('haengesessel', { v: 0.5 }, spitze), 'ausbau:haengesessel.schaukeln.1');
  assert.strictEqual(bild('haengesessel', { v: 0.2 }, spitze), 'ausbau:haengesessel.schaukeln.0', 'kaum noch Schwung: Mitte');
  assert.strictEqual(bild('haengesessel', { v: 1 }, 3 * spitze), 'ausbau:haengesessel.schaukeln.6');
  assert.strictEqual(bild('haengesessel', { v: 0 }, spitze), 'ausbau:haengesessel');
  assert.strictEqual(bild('baustelle', { bau: 0.1 }, 0), 'ausbau:baustelle.bau1.0');
  assert.strictEqual(bild('baustelle', { bau: 0.9 }, 0.4), 'ausbau:baustelle.bau3.1');
  assert.strictEqual(bild('baustelle', {}, 0, true), 'ausbau:baustelle.nacht');
  assert.strictEqual(bild('kellerfenster', { wiggle: 1 }, Math.PI / 40), 'ausbau:kellerfenster.wackeln.1');
  assert.strictEqual(bild('kellerfenster', { wiggle: 1 }, 3 * Math.PI / 40), 'ausbau:kellerfenster.wackeln.3');
  assert.strictEqual(bild('kellerfenster', { wiggle: 1 }, Math.PI / 40, true), 'ausbau:kellerfenster.nacht');
  assert.strictEqual(bild('werkbank', { open: 1 }, 0.2, false, ['kind']), 'ausbau:werkbank.benutzt');
  assert.strictEqual(bild('werkbank', { open: 1 }, 0.2), 'ausbau:werkbank.offen.1');
  assert.strictEqual(bild('sitzsack', { variant: 6, wiggle: 1 }, 0), 'ausbau:sitzsack.v2.benutzt');
  assert.strictEqual(bild('dachleiter', { on: true }, 0), 'ausbau:dachleiter.offen');
});

test('HD: Hängesessel hängt an einem Seil bis zur Decke (Dachboden: Kehlbalken), getragen und im Kontaktbogen ohne', () => {
  const { PS, S } = spiel();
  const o = PS.Sim.findObj(S, 'ausbau:dach-sessel');
  const L = PS.Loc.of(o), r = L.objRect(o);
  assert.strictEqual(L.id, 'ausbau:dachboden');
  assert.strictEqual(L.ceilY(0), 118, 'Unterkante des Kehlbalkens');
  const sz = PS.Sprites.size('ausbau:haengesessel.seil');
  assert.deepStrictEqual(json(sz), { w: 8, h: 160 });
  const teile = [], echt = PS.Sprites.part;
  PS.Sprites.part = function (g, name, sx, sy, sw, sh, dx, dy, dw, dh) {
    teile.push({ name, sx, sy, sw, sh, dx, dy, dw, dh });
    return echt.apply(this, arguments);
  };
  const cc = PS.Debug.countingContext({ sprites: true });
  const zeichne = (obj) => { teile.length = 0; cc.reset(); PS.Art.begin(cc, H.VIEW); PS.Art.drawObject(S, obj, false); return json(cc.sprites); };
  try {
    for (const v of [0, 1]) {
      o.state.v = v;
      const bilder = zeichne(o);
      assert.strictEqual(bilder[1], 'ausbau:haengesessel.seil', 'v=' + v);
      assert.strictEqual(cc.counts.fillRect, 0);
      assert.deepStrictEqual(json(teile), [{ name: 'ausbau:haengesessel.seil', sx: 0, sy: 0, sw: 8, sh: 2 * (r.y - 118),
        dx: r.x + 5, dy: 118, dw: 4, dh: r.y - 118 }], 'Decke bis Drehring, Seilspalte = Sesselspalte 19');
    }
    o.state.v = 0;
    // höherer Raum als das Bild: das Seil wiederholt sich ab Zeile 7 (Drall alle 3 px), oben bleibt die Öse
    const ceil = L.ceilY;
    L.ceilY = () => r.y - 100;
    try { zeichne(o); } finally { L.ceilY = ceil; }
    assert.deepStrictEqual(json(teile.map((t) => [t.sy, t.sh, t.dy, t.dh])), [[0, 160, r.y - 100, 80], [7, 40, r.y - 20, 20]]);
    assert.strictEqual((160 - 7) % 3, 0, 'Drall läuft über die Naht weiter');
    // getragen, fallend, ohne Ort (Kontaktbogen): frei
    o.held = true; o.heldY = r.y + 26;
    try { assert.deepStrictEqual(zeichne(o), ['ausbau:haengesessel']); } finally { delete o.held; delete o.heldY; }
    o.fallY = -3;
    try { assert.deepStrictEqual(zeichne(o), ['ausbau:haengesessel']); } finally { delete o.fallY; }
    const probe = { id: 'katalog_x', type: o.type, level: 0, x: 0, state: { v: 0 } };
    assert.deepStrictEqual(zeichne(probe), ['ausbau:haengesessel']);
    // auch im Anbau (Wintergarten, Decke 121) hängt er an der Decke
    const a = PS.World.addObject(S, { type: o.type, loc: 'ausbau:anbau', level: 0, x: 230, id: 'probe-sessel' });
    assert.ok(a, 'Platz im Anbau');
    zeichne(a);
    assert.strictEqual(teile.length, 1);
    assert.strictEqual(teile[0].dy, PS.Loc.of(a).ceilY(0));
    assert.strictEqual(teile[0].dy + teile[0].dh, PS.Loc.of(a).objRect(a).y);
  } finally { PS.Sprites.part = echt; }
});

test('Keller: Himmel oben ist draußen, der Boden (ground) bleibt unter der Erde – keine Glühwürmchen über der Erdschicht', () => {
  const { PS } = spiel();
  const L = PS.Loc.get('ausbau:keller');
  assert.ok(L.isOutdoor(100, 40), 'Himmel über der Grasnarbe: Regen und Schnee');
  for (let x = 0; x <= L.width; x += 10) {
    assert.strictEqual(L.ground(x), L.floorY(0), 'x ' + x);
    // sternenhimmel setzt Glühwürmchen auf ground() − 4 … − 37 und zeichnet sie nur draußen
    for (let dy = 4; dy <= 37; dy++) assert.ok(!L.isOutdoor(x, L.ground(x) - dy), 'x ' + x + ' dy ' + dy);
  }
});

test('HD: Kellerfenster färbt sein Gras nach der Themenfarbe (spriteTheme)', () => {
  const { PS, S } = spiel();
  const o = PS.Sim.findObj(S, 'ausbau:kfenster-werk');
  assert.strictEqual(PS.R.types[o.type].spriteTheme, true);
  const pals = [], echt = PS.Sprites.draw;
  PS.Sprites.draw = function (g, name, x, y, opt) { pals.push(opt && opt.pal); return echt.apply(this, arguments); };
  try {
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, H.VIEW);
    PS.Art.drawObject(S, o, false);
    assert.strictEqual(pals[0], null, 'Grundfarben: wie gemalt');
    assert.strictEqual(PS.Theme.set(ID, { gras: '#e8a33c' }), true);
    pals.length = 0;
    PS.Art.drawObject(S, o, false);
    PS.Art.drawObject(S, o, true);
    assert.ok(pals.length === 2 && pals.every((p) => typeof p === 'string' && p), 'Herbstgras: ' + JSON.stringify(pals));
  } finally { PS.Sprites.draw = echt; PS.Theme.clear(ID); }
});

test('HD: Klappleiter reicht im Treppenhaus mit dem Bild bis zum Boden, sonst verlängert der Code die Holme', () => {
  const { g, PS, S } = spiel();
  const leiter = PS.Sim.findObj(S, 'ausbau:dachleiter');
  const r = PS.Loc.of(leiter).objRect(leiter);
  assert.strictEqual(PS.Packs.def(ID).api._intern.floorOf(leiter) - r.y, 64, 'Bildlänge 64 logisch');
  leiter.state.on = true;
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, H.VIEW);
  PS.Art.drawObject(S, leiter, false);
  assert.deepStrictEqual(json(cc.sprites), ['ausbau:dachleiter.offen']);
  assert.strictEqual(cc.counts.fillRect, 0);
  // tiefer liegender Boden (andere Hausform): Holme und Sprossen aus Code, höchstens 8 Rechtecke
  const I = PS.Packs.def(ID).api._intern, echt = I.floorOf;
  I.floorOf = () => r.y + 100;
  try {
    cc.reset();
    PS.R.types['ausbau:dachleiter'].overlay(r.x, r.y, 12, 20, leiter.state, S, leiter);
    assert.ok(cc.counts.fillRect >= 2 && cc.counts.fillRect <= 8, 'Holme: ' + cc.counts.fillRect);
  } finally { I.floorOf = echt; }
  void g;
});

test('HD: Ortsbilder, Partikel, Hammer, Vogelhaus in der Hand und Symbole kommen aus dem Blatt', () => {
  const { g, PS, S, def } = spiel();
  // Ortsbilder: backdropSprite, Größe 2·L.width × 528, Render zeichnet das Bild (kein fehlender Frame)
  for (const L of def.locations) {
    assert.strictEqual(L.backdropSprite, 'ort.' + L.id);
    const sz = PS.Sprites.size(L.backdropSprite);
    assert.deepStrictEqual(json(sz), { w: 2 * L.width, h: 2 * PS.MAX_H }, L.id);
    const m0 = H.missingNow(PS);
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Render.frame(cc, S, Object.assign({}, H.VIEW, { loc: L.id }), { maxZ: PS.Z.BACKDROP_DYN });
    assert.ok(cc.sprites.includes(L.backdropSprite), L.id + ': ' + cc.sprites.join(' '));
    assert.deepStrictEqual(H.missingSince(PS, m0), [], L.id);
  }
  // Partikel: Bildnamen, je ein drawImage, keine Rechtecke
  const view = Object.assign({ loc: 'zuhause' }, H.VIEW);
  for (const n of ['staub', 'span', 'teddy', 'hut', 'ball', 'feder', 'muenze']) {
    const kind = ID + ':' + n;
    assert.strictEqual(PS.R.particles[kind], 'p.' + kind);
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, view);
    PS.Art.drawParticles({ particles: [{ kind, x: 100, y: 100, vx: 0, vy: 0, t: 0.1, life: 1, color: null, g: 0, floor: null, seed: 0.5, loc: 'zuhause' }] }, view);
    assert.deepStrictEqual(json(cc.sprites), ['p.' + kind], kind);
    assert.strictEqual(cc.counts.fillRect, 0, kind);
  }
  // Hammer beim Hämmern: Bild an der Hand statt zwei Rechtecken
  const cc = PS.Debug.countingContext({ sprites: true, log: true });
  PS.Art.begin(cc, view);
  PS.R.poses['ausbau:haemmern'].overlay(S, PS.Sim.findChar(S, 'kind'), { handR: { x: 100, y: 150 } });
  assert.deepStrictEqual(json(cc.sprites), ['pose.ausbau:haemmern.over']);
  assert.strictEqual(cc.counts.fillRect, 0);
  // Vogelhaus in der Hand: Bild mit Pivot (Handpunkt) für hd/figuren; draw bleibt (Vertragstest, Rückfall)
  const it = PS.R.items['ausbau:vogelhaus'];
  assert.strictEqual(it.sprite, 'item.ausbau:vogelhaus');
  assert.ok(PS.Sprites.frame(it.sprite).pivot, 'Pivot = Handpunkt');
  assert.strictEqual(typeof it.draw, 'function');
  // Ortssymbole gibt es als icon.ausbau:* (14×14); die Orte behalten ihre 7×7-Karte (Kern-Wunsch)
  for (const L of def.locations) assert.deepStrictEqual(json(PS.Sprites.size('icon.' + L.id)), { w: 14, h: 14 }, L.id);
  void g;
});

test('Figur steigt über die Klappleiter auf den Dachboden und kommt zurück', () => {
  const { g, PS, S } = spiel();
  const kind = PS.Sim.findChar(S, 'kind');
  assert.ok(PS.Sim.findObj(S, 'ausbau:dachleiter'), 'Klappleiter platziert');
  assert.ok(PS.Sim.Cmd.travel(S, kind, 'ausbau:dachboden', { via: 'ausbau:dachleiter', arriveAt: 'ausbau:dachluke' }));
  bisDa(g, kind, 'ausbau:dachboden');
  assert.strictEqual(kind.loc, 'ausbau:dachboden');
  PS.Settings.set('kern', 'ausfluege', false);   // sonst klettert es gleich wieder hinauf
  assert.ok(PS.Sim.Cmd.travel(S, kind, 'zuhause', { via: 'ausbau:dachluke', arriveAt: 'ausbau:dachleiter' }));
  bisDa(g, kind, 'zuhause');
  assert.strictEqual(kind.loc, 'zuhause');
  g.check();
});

test('Gerümpelkiste benutzen (Cmd.use) bringt Spaß und eine Überraschung; Spielstand hin und zurück', () => {
  const { g, PS, S, api } = spiel();
  const kind = PS.Sim.findChar(S, 'kind');
  const kiste = PS.Sim.findObj(S, 'ausbau:geruempelkiste');
  kind.needs.fun = 30;
  PS.Sim.Cmd.travel(S, kind, 'ausbau:dachboden');
  bisDa(g, kind, 'ausbau:dachboden');
  assert.ok(PS.Sim.Cmd.use(S, kind, kiste));
  g.run(40);
  assert.ok(kind.needs.fun > 30);
  assert.ok(S.ext.ausbau.funde >= 1);
  api.fertigBauen(S, 1);
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload({});
  assert.ok(wieder.PS.Packs.api(ID).gebaut(wieder.S, 1));
  assert.ok(wieder.PS.Sim.findObj(wieder.S, 'ausbau:anbau-sessel'));
});

test('Autonomie über g.rank – wer im Keller Hunger hat, geht zurück ins Haus', () => {
  const { g, PS, S } = spiel();
  const mama = PS.Sim.findChar(S, 'mama');
  PS.Sim.Cmd.travel(S, mama, 'ausbau:keller');
  bisDa(g, mama, 'ausbau:keller');
  assert.strictEqual(mama.loc, 'ausbau:keller');
  mama.needs.hunger = 15;
  assert.strictEqual(g.rank(mama)[0].id, 'ausbau:zurueck');
});

test('Kellertür und Klappleiter fehlen nie (Platz belegt, alter Spielstand), Garten ohne festen Platz', () => {
  const { g, PS, S } = spiel();
  assert.ok(!S.objects.some((o) => o.type === 'ausbau:baustelle' && o.loc === 'zuhause'), 'kein Schild im Garten');
  assert.strictEqual(PS.Sim.findObj(S, 'ausbau:vorratsregal').x, 298);
  PS.World.removeObject(S, 'ausbau:kellertuer');
  PS.World.removeObject(S, 'ausbau:dachleiter');
  const S2 = g.reload({}).S;
  const tuer = S2.objects.find((o) => o.type === 'ausbau:kellertuer'), leiter = S2.objects.find((o) => o.type === 'ausbau:dachleiter');
  assert.deepStrictEqual([tuer.loc, tuer.level, tuer.x, leiter.loc, leiter.level, leiter.x], ['zuhause', 0, 155, 'zuhause', 1, 174]);
});
