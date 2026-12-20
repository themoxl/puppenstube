// Tests für das Pack „Traumreisen“ (traeume). Schlank nach Elternwunsch: Registrierung, Nickerchen über Cmd.use mit
// Traum und frohem Aufwachen, Traumbild vom Tag, Traumlampe, Traumwolke antippen und Szene, Traum erzählen,
// Zeichnen (Hooks, Szenen) ohne Zufall/NaN, sanitize, Spielstand, ohne optionale Packs.
// HD (plan/04 §9): jeder Typ über sprite ohne fehlende Bilder (drawImage-Protokoll des Prüfstands), Hooks, Szenen,
// Decke, Partikel, Sticker, api.miniBild und Symbol aus Bildern; ohne Bilddaten (art: false) zeichnet der alte Code.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'traeume';
const T = (k) => ID + ':' + k;

function spiel(seed) { return H.game({ packs: [ID], seed: seed || 1 }); }
function def(g) { return g.PS.Packs.def(ID); }
function api(g) { return g.PS.Packs.api(ID); }
function stelle(g, type, level, x, st) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });
  assert.ok(o, type);
  Object.assign(o.state, st || {});
  return o;
}
function tippen(g, o) { const r = g.PS.Loc.of(o).objRect(o); r.cx = r.x + r.w / 2; g.PS.R.types[o.type].tap(g.S, o, r); }
function sek(g, n) { g.run(n); }
function schlafen(g, c, x) {
  const kissen = stelle(g, T('wolkenkissen'), c.level, x);
  assert.ok(g.PS.Sim.Cmd.use(g.S, c, kissen));
  for (let i = 0; i < 40 && !api(g).traeumt(c); i++) sek(g, 1);
  return kissen;
}

test('Pack aktiviert: Typen, Posen, Klänge, Traum-Modus, Rad-Eintrag mit Symbol, Elternschalter', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.strictEqual(PS.Packs.errors().length, 0, JSON.stringify(PS.Packs.errors()));
  for (const k of ['wolke', 'wolkenkissen', 'traumlampe']) assert.ok(PS.R.types[T(k)], k);
  for (const k of ['dream_chime', 'dream_open', 'dream_close', 'dream_wake', 'cloud_squish', 'lamp_twinkle', 'dream_tell']) assert.ok(PS.audio.has(T(k)), k);
  assert.ok(PS.R.ui.modes[T('traum')]);
  const ring = PS.R.actions[T('erzaehlen')].ring;
  assert.ok(ring && PS.R.icons[ring.icon]);
  assert.strictEqual(PS.Settings.get(ID, 'wolken'), true);
  assert.strictEqual(api(g).MOTIVE.length, 7);
  assert.ok(!PS.R.types[T('wolke')].catalog, 'die Wolke kommt nicht in die Kiste');
  assert.strictEqual(PS.Wallet.price(T('wolkenkissen')), 5);   // ohne geld: gratis, Preis nur als Angabe
});

test('Wolkenkissen (Cmd.use): Nickerchen mit Traum, froh aufwachen, will erzählen', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const kind = PS.Sim.findChar(S, 'kind');
  const wach = [];
  PS.on(T('aufgewacht'), (e) => wach.push(e));
  kind.needs.fun = 30;                             // Platz nach oben für den Spaß beim Aufwachen
  schlafen(g, kind, 250);
  assert.ok(api(g).traeumt(kind) && api(g).traeumt(S, kind), 'träumt auf dem Kissen (auch so fragt sternenhimmel)');
  assert.ok(api(g).MOTIVE.includes(api(g).traumVon(kind)));
  assert.strictEqual(S.ext[ID].traeume, 1);
  let sprung = 0;
  for (let i = 0; i < 40 && !wach.length; i++) {
    const f = kind.needs.fun;
    sek(g, 1);
    if (wach.length) sprung = kind.needs.fun - f;
  }
  assert.strictEqual(wach.length, 1, 'nach dem Nickerchen aufgewacht');
  assert.ok(sprung >= 7, 'froh aufgewacht (Spaß +8), war ' + sprung);
  assert.ok(!api(g).traeumt(kind));
  assert.strictEqual(api(g).erzaehlbar(kind), wach[0] && def(g).api.MOTIVE[wach[0].motiv]);
  g.check();
});

test('Traumbild vom Tag: nach dem Zoo Tierparade, nach dem Strand Wal; neuer Tag vergisst', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, on = def(g).on;
  const kind = PS.Sim.findChar(S, 'kind'), mama = PS.Sim.findChar(S, 'mama');
  on['zoo:gefuettert']({ S, c: kind });
  on.locationEnter({ S, e: kind, from: 'zuhause', to: 'zoo' });
  on.objectUseEnd({ S, c: kind, o: { type: 'zoo:giraffengehege' }, interrupted: false });
  on['strand:muschel']({ S, c: mama });
  on.actionChosen({ S, c: mama, action: 'strand:schwimmen' });
  schlafen(g, kind, 250);
  assert.strictEqual(api(g).traumVon(kind), 'tiere');
  mama.level = 1;
  mama.x = 120;
  schlafen(g, mama, 112);
  assert.strictEqual(api(g).traumVon(mama), 'wal');
  on.dayStart({ S, day: 1 });
  assert.strictEqual(JSON.stringify(kind.ext[ID].tag), '[0,0,0,0,0,0,0]');
});

test('Traumlampe: Antippen wechselt das Bild, Schläfer im Zimmer träumen es sofort mit', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const kind = PS.Sim.findChar(S, 'kind');
  def(g).on['zoo:show']({ S, c: kind });                      // Tiere vom Tag: die Lampe geht vor
  const lampe = stelle(g, T('traumlampe'), 1, 230);
  tippen(g, lampe);
  assert.strictEqual(lampe.state.motiv, 1);
  assert.ok(lampe.state.wiggle > 0 && S.particles.length > 0);
  schlafen(g, kind, 250);
  assert.strictEqual(api(g).traumVon(kind), 'meer');
  tippen(g, lampe);
  assert.strictEqual(api(g).traumVon(kind), 'einhorn');
});

test('Traumwolke antippen: Szene öffnet sich; alle sieben Szenen zeichnen ohne Zufall und NaN', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const wolke = stelle(g, T('wolke'), 1, 205, { wer: 'kind', motiv: 5, seit: 0 });
  tippen(g, wolke);
  assert.ok(wolke.state.wiggle > 0);
  assert.strictEqual(PS.UI.mode(), T('traum'));
  assert.strictEqual(S._traeume.szene.m, 5);
  assert.strictEqual(S.ext[ID].angeschaut, 1);
  assert.strictEqual(S.ext[ID].gesehen[5], 1);
  assert.ok(!PS.UI.pushMode(T('traum')), 'zweimal geht nicht');
  const modus = PS.R.ui.modes[T('traum')];
  // HD: Kacheln und Figuren sind Bilder (traeume:szene.*), Code bleibt für Himmel, Boden, Funkeln und den Träumer.
  // Ohne Bilddaten (art: false) zeichnet der alte Code wie bisher.
  const alt = H.game({ packs: [ID], seed: 1, art: false });
  const altModus = alt.PS.R.ui.modes[T('traum')];
  for (const [w, h] of [[352, 264], [288, 216], [400, 216]]) {
    for (let m = 0; m < 7; m++) {
      for (const [P2, S2, md, hd] of [[PS, S, modus, true], [alt.PS, alt.S, altModus, false]]) {
        S2._traeume = { ein: {}, erz: {}, szene: { m, wer: 'kind', t0: S2.time - 3.3, zu: -1 } };
        const m0 = H.missingNow(P2);
        const cc = P2.Debug.countingContext(), r0 = P2.U.rngCalls();
        P2.Art.begin(cc, { camX: 0, viewW: w, H: h, extra: 0 });
        md.draw(cc, S2, { viewW: w, H: h });
        const was = 'Szene ' + m + (hd ? ' (HD)' : ' (Code)');
        assert.strictEqual(P2.U.rngCalls(), r0, was + ' ruft den Zufall auf');
        assert.strictEqual(cc.counts.nan, 0, was + ': NaN');
        assert.strictEqual(cc.globalAlpha, 1);
        if (hd) {
          assert.deepStrictEqual(H.missingSince(P2, m0), [], was + ': fehlende Bilder');
          assert.ok(cc.counts.drawImage >= 8 && cc.counts.drawImage <= 80, was + ': ' + cc.counts.drawImage + ' Bilder');
          assert.ok(cc.counts.fillRect > 20 && cc.counts.fillRect < 150, was + ': ' + cc.counts.fillRect + ' Rechtecke');
        } else {
          assert.strictEqual(cc.counts.drawImage, 0, was + ': ohne Bilddaten keine Bilder');
          assert.ok(cc.counts.fillRect > 80 && cc.counts.fillRect < 1200, was + ': ' + cc.counts.fillRect + ' Rechtecke');
        }
      }
    }
  }
  // Tippen in der Szene: fünf kleine motivbezogene Reaktionen, der Traum bleibt offen.
  PS.state = S;
  S._traeume.szene.t0 = S.time - 2;
  assert.strictEqual(modus.down({ sx: 10, sy: 10 }), true);
  assert.strictEqual(S._traeume.szene.zu, -1);
  assert.strictEqual(S._traeume.szene.effekte.length, 1);
  assert.strictEqual(PS.UI.mode(), T('traum'));
  assert.strictEqual(modus.down({ sx: 12, sy: 12 }), true);
  assert.strictEqual(S._traeume.szene.effekte.length, 1, 'schnelle Folgetipps begrenzt');
  modus.enter(S);
  assert.strictEqual(S.ext[ID].angeschaut, 2);
  assert.strictEqual(S.ext[ID].gesehen[6], 1);
  PS.UI.popMode();
  assert.strictEqual(S._traeume.szene, null, 'Zurück-Pfeil beendet den Traum');
});

test('Traumwolke als Wandobjekt: erscheint beim Schlafen, verschwindet beim Aufwachen, öffnet die Szene', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const kind = PS.Sim.findChar(S, 'kind');
  schlafen(g, kind, 250);
  const w = S.objects.find((o) => o.type === T('wolke'));
  assert.ok(w && w.state.wer === 'kind');
  tippen(g, w);
  assert.strictEqual(PS.UI.mode(), T('traum'));
  for (let i = 0; i < 40 && api(g).traeumt(kind); i++) sek(g, 1);
  assert.ok(!S.objects.some((o) => o.type === T('wolke')));
});

test('Traumwolke rückt nach (moveObject): wacht der Nachbar auf, bleibt es dieselbe Wolke und wächst nicht neu', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const kind = PS.Sim.findChar(S, 'kind'), mama = PS.Sim.findChar(S, 'mama');
  mama.level = kind.level;
  mama.x = 270;
  const kissen = schlafen(g, kind, 250);
  schlafen(g, mama, 262);
  const w = S.objects.find((o) => o.type === T('wolke') && o.state.wer === 'mama');
  assert.ok(w, 'Mama träumt neben dem Kind');
  const x0 = w.x, seit = w.state.seit;
  PS.Sim.Cmd.pickObj(S, kissen, true);             // Kissen hochgenommen: das Kind wacht auf, Mamas Wolke rückt an ihren Kopf
  sek(g, 3);
  assert.ok(!api(g).traeumt(kind) && api(g).traeumt(mama));
  assert.ok(S.objects.includes(w), 'dieselbe Wolke, nicht entfernt und neu angelegt');
  assert.ok(w.x !== x0 && w.state.seit === seit, 'gerückt, ohne neu zu wachsen');
});

test('Traum erzählen: Plan am Tag, Herzen und Spaß für beide, Rad-Eintrag nur mit Traum', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const a = def(g).actions[T('erzaehlen')];
  const mama = PS.Sim.findChar(S, 'mama'), kind = PS.Sim.findChar(S, 'kind');
  S.clock = 0.2;
  const ctx = { dl: 1, phase: 'tag', chars: S.chars, objects: S.objects, pets: [] };
  assert.strictEqual(a.plan(S, mama, ctx), null, 'ohne Traum nichts zu erzählen');
  mama.ext = { [ID]: { tag: [0, 0, 0, 0, 0, 0, 0], traum: -1, seit: 0, ein: 0, erzaehlen: 3, n: 1 } };
  assert.ok(a.ring.when(S, mama, kind));
  const plan = a.plan(S, mama, ctx);
  assert.ok(plan && plan.score > 0 && plan.target);
  assert.strictEqual(a.plan(S, mama, Object.assign({}, ctx, { dl: 0.1 })), null, 'nachts nicht');
  const erz = [];
  PS.on(T('erzaehlt'), (e) => erz.push(e));
  assert.ok(a.run(S, mama, plan, ctx), 'geht zum Zuhörer');
  for (let i = 0; i < 30 && !erz.length; i++) g.run(1);
  assert.strictEqual(erz.length, 1);
  assert.ok(erz[0].a === mama && erz[0].b && erz[0].motiv === 3);
  assert.strictEqual(api(g).erzaehlbar(mama), null);
  assert.ok(!a.ring.when(S, mama, kind));
});

test('Autonomie: wer geträumt hat, erzählt es morgens von selbst', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const mama = PS.Sim.findChar(S, 'mama');
  S.clock = 0.2;
  for (const n in mama.needs) mama.needs[n] = 90;
  mama.ext = mama.ext || {};
  mama.ext[ID] = { tag: [0, 0, 0, 0, 0, 0, 0], traum: -1, seit: 0, ein: 0, erzaehlen: 2, n: 1 };
  assert.ok(g.rank(mama).some((p) => p.id === T('erzaehlen')));
});

test('Render-Hook der Wolken und Nachtlicht (glow) im Budget, ohne Zufall; Typen zeichnen', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  S.clock = 0.85;
  for (const [id, x] of [['papa', 54], ['mama', 70], ['kind', 205]]) stelle(g, T('wolke'), 1, x, { wer: id, motiv: x % 7, seit: 0 });
  stelle(g, T('traumlampe'), 1, 230, { motiv: 4 });
  S._traeume = { ein: {}, erz: { mama: { m: 2, bis: S.time + 3 } }, szene: null };
  for (const h of def(g).render) {
    const m0 = H.missingNow(PS);
    const cc = PS.Debug.countingContext({ sprites: true }), r0 = PS.U.rngCalls();
    PS.Art.begin(cc, { camX: 0, viewW: 400, H: 216, extra: 0 });
    h.draw(PS.Art, S, { loc: 'zuhause', camX: 0, viewW: 400, H: 216, extra: 0, dl: 0, night: true });
    assert.strictEqual(PS.U.rngCalls(), r0, h.id);
    assert.strictEqual(cc.counts.nan, 0, h.id);
    assert.deepStrictEqual(H.missingSince(PS, m0), [], h.id + ': fehlende Bilder');
    assert.ok(cc.counts.drawImage > 0 && cc.counts.fillRect <= 4, h.id + ': ' + cc.counts.drawImage + ' Bilder, ' + cc.counts.fillRect + ' Rechtecke');
  }
  const view = { loc: 'zuhause', camX: 0, viewW: 400, H: 216, extra: 0, night: true };
  const cc = PS.Debug.countingContext(), r0 = PS.U.rngCalls();
  PS.Art.begin(cc, view);
  assert.strictEqual(PS.Render.glow(S, view), 1, 'die Traumlampe leuchtet nachts über den Kern-Durchgang');
  assert.strictEqual(PS.U.rngCalls(), r0);
  assert.ok(cc.counts.nan === 0 && cc.counts.fillRect > 0 && cc.counts.fillRect <= 60, 'glow: ' + cc.counts.fillRect);
  assert.strictEqual(PS.Render.glow(S, Object.assign({}, view, { night: false })), 0, 'tagsüber nicht');
  for (const t of ['wolke', 'wolkenkissen', 'traumlampe']) assert.ok(g.draw(T(t)).fillRect <= 60, t);
});

test('HD: jeder Typ zeichnet über sprite in allen Zuständen, ohne fehlende Bilder, Traumbild im Fenster', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  S.time = 50;
  const motiv = api(g).MOTIVE;
  const faelle = [];
  for (let m = 0; m < 7; m++) {
    faelle.push(['wolke', { seit: -99, motiv: m }, T('wolke'), T('bild.' + motiv[m]) + '.']);
    faelle.push(['traumlampe', { motiv: m }, T('traumlampe'), T('bild.' + motiv[m]) + '.']);
  }
  faelle.push(['wolke', { seit: 49.95 }, T('wolke.klein'), null], ['wolke', { seit: 49.8 }, T('wolke.halb'), null]);
  const schloss = T('bild.schloss') + '.';
  faelle.push(['traumlampe', { zeigT: 49.9 }, T('traumlampe.zeigen.0'), schloss], ['traumlampe', { zeigT: 49.5 }, T('traumlampe.zeigen.1'), schloss]);
  faelle.push(['traumlampe', { zeigT: 47 }, T('traumlampe'), schloss]);
  ['weiss', 'rosa', 'mint', 'blau'].forEach((f, i) => {
    faelle.push(['wolkenkissen', { farbe: i }, T('wolkenkissen.' + f), null]);
    faelle.push(['wolkenkissen', { farbe: i, wiggle: 1 }, T('wolkenkissen.' + f + '.gedrueckt'), null]);
  });
  for (const [typ, st, bild, fenster] of faelle) {
    for (const night of [false, true]) {
      const r = g.draw(T(typ), { state: st, night });
      const was = typ + ' ' + JSON.stringify(st) + (night ? ' nachts' : '');
      assert.deepStrictEqual(r.missing, [], was + ': fehlende Bilder');
      assert.strictEqual(r.fillRect, 0, was + ': zeichnet noch Rechtecke');
      assert.strictEqual(r.sprites[0], bild, was);
      assert.ok(r.drawImage + r.fillRect <= 12, was + ': Budget');
      if (fenster) assert.ok(r.sprites.length === 2 && r.sprites[1].startsWith(fenster), was + ': Traumbild ' + r.sprites[1]);
      else assert.strictEqual(r.sprites.length, 1, was + ': ohne Fenster');
    }
  }
  // Vertrag 11 im Kleinen: jeder Name aus sprite gibt es als Bild, spriteStates vollständig
  for (const typ of ['wolke', 'wolkenkissen', 'traumlampe']) {
    const tp = PS.R.types[T(typ)];
    assert.strictEqual(typeof tp.sprite, 'function', typ);
    assert.ok(typeof tp.draw === 'function', typ + ': draw bleibt als Rückfall bis H3');
    for (const s of tp.spriteStates) assert.ok(PS.Sprites.has(T(typ) + '.' + s) || PS.Sprites.tag(T(typ) + '.' + s), typ + '.' + s);
  }
});

test('HD: Hook-Wolke, Erzähl-Wolke, Dösen-Decke, Partikel, Sticker und api.miniBild aus Bildern', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const zaehle = (fn) => {
    const m0 = H.missingNow(PS);
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, { camX: 0, viewW: 352, H: 264, extra: 0, loc: 'zuhause' });
    fn(cc);
    return { cc, miss: H.missingSince(PS, m0), namen: [...cc.sprites] };
  };
  // Wolke im Hook: wippt (Code-Versatz), der Typ zeichnet sie dann nicht noch einmal (sprite → false: kein draw)
  S.time = 20;
  const kind = PS.Sim.findChar(S, 'kind');
  const w = stelle(g, T('wolke'), 1, 205, { wer: 'kind', motiv: 1, seit: 0 });
  const hook = def(g).render.find((h) => h.id === T('wolken'));
  let z = zaehle(() => hook.draw(PS.Art, S, { loc: 'zuhause', camX: 0, viewW: 352, H: 264, extra: 0 }));
  assert.deepStrictEqual(z.miss, []);
  assert.deepStrictEqual(z.namen.slice(0, 2).map((n) => n.replace(/\.\d+$/, '')), [T('wolke'), T('bild.meer')]);
  assert.strictEqual(PS.R.types[T('wolke')].sprite(w, S), false, 'Hook hat sie gezeichnet');
  z = zaehle(() => PS.Art.drawObject(S, w, false));
  assert.strictEqual(z.cc.counts.drawImage + z.cc.counts.fillRect, 0, 'nicht doppelt');
  // Ohne Bilddaten (art: false) genauso: der Hook zeichnet die alte Wolke, der Typ nichts (keine graue Kiste)
  const alt = H.game({ packs: [ID], seed: 1, art: false });
  alt.S.time = 20;
  const aw = stelle(alt, T('wolke'), 1, 205, { wer: 'kind', motiv: 1, seit: 0 });
  const ahook = alt.PS.Packs.def(ID).render.find((h) => h.id === T('wolken'));
  const altZaehle = (fn) => {
    const cc = alt.PS.Debug.countingContext();
    alt.PS.Art.begin(cc, { camX: 0, viewW: 352, H: 264, extra: 0, loc: 'zuhause' });
    fn();
    return cc.counts;
  };
  let zk = altZaehle(() => ahook.draw(alt.PS.Art, alt.S, { loc: 'zuhause', camX: 0, viewW: 352, H: 264, extra: 0 }));
  assert.ok(zk.fillRect > 0 && zk.drawImage === 0, 'Hook zeichnet die alte Wolke: ' + zk.fillRect);
  assert.strictEqual(alt.PS.R.types[T('wolke')].sprite(aw, alt.S), false);
  zk = altZaehle(() => alt.PS.Art.drawObject(alt.S, aw, false));
  assert.strictEqual(zk.drawImage + zk.fillRect, 0, 'ohne Bilddaten nicht doppelt, keine graue Kiste');
  // Erzähl-Wolke über der Figur
  S._traeume = { ein: {}, erz: { kind: { m: 6, bis: S.time + 3 } }, szene: null };
  PS.World.removeObject(S, w.id, 'test');
  z = zaehle(() => hook.draw(PS.Art, S, { loc: 'zuhause', camX: 0, viewW: 352, H: 264, extra: 0 }));
  assert.ok(z.cc.sprites.includes(T('wolke')) && z.cc.sprites.some((n) => n.startsWith(T('bild.tiere.'))), z.cc.sprites.join());
  // Dösen: Decke je Kopfklasse neben dem Kern-Kopf
  schlafen(g, kind, 250);
  assert.strictEqual(PS.Sim.poseName(kind), T('doesen'));
  z = zaehle(() => PS.Art.drawChar(S, kind));
  assert.deepStrictEqual(z.miss, []);
  const k = 'k' + PS.Sim.metricsOf(kind).hw;
  assert.ok(z.cc.sprites.includes('pose.' + T('doesen') + '.' + k), z.cc.sprites.join());
  const pose = PS.R.poses[T('doesen')];
  assert.strictEqual(pose.sprite(kind, S, { k: 'k10', hw: 10 }), 'pose.' + T('doesen') + '.k10', 'für hd/figuren vorbereitet');
  assert.ok(PS.Sprites.has(pose.sprite(kind, S, { k: '', hw: 8 })));
  // Partikel: Bild mittig im Halbpixel-Raster; mit eigener Farbe Code
  for (const [art, bild] of [['sternchen', 'p.' + T('sternchen')], ['woelkchen', 'p.' + T('woelkchen')]]) {
    z = zaehle(() => PS.R.particles[T(art)](PS.Art, { x: 40.3, y: 50.6, t: 0.2 }, 40, 51));
    assert.deepStrictEqual([z.namen, z.cc.counts.fillRect], [[bild], 0], art);
  }
  z = zaehle(() => PS.R.particles[T('sternchen')](PS.Art, { x: 40, y: 50, t: 0, color: '#ff0000' }, 40, 50));
  assert.ok(z.cc.counts.fillRect === 3 && z.cc.counts.drawImage === 0, 'farbiges Sternchen bleibt Code');
  // Album-Sticker (weich) und api.miniBild
  const reg = [];
  const api0 = PS.Packs.api;
  PS.Packs.api = (id) => (id === 'album' ? { registriere(e) { reg.push(e); } } : api0(id));
  try { def(g).on.activated(); } finally { PS.Packs.api = api0; }
  assert.strictEqual(reg.length, 7);
  z = zaehle(() => { reg[2].draw(10, 10, false); reg[2].draw(30, 10, true); });
  assert.deepStrictEqual([z.namen, z.cc.counts.fillRect, z.miss], [[T('sticker.einhorn'), T('sticker.grau')], 0, []]);
  z = zaehle(() => api(g).miniBild(5, 5, 'meer', 0.3));
  assert.deepStrictEqual(z.namen, [T('bild.meer.1')]);
  // Symbol des Rad-Eintrags
  z = zaehle(() => PS.Art.icon(T('wolke'), 3, 3));
  assert.deepStrictEqual(z.namen, ['icon.' + T('wolke')]);
});

test('sanitize mit Unsinn, Spielstand hin und zurück, Fuzz ohne optionale Packs und mit Elternschalter aus', () => {
  const g = spiel(3);
  const sz = def(g).save.sanitize;
  const json = (v) => JSON.stringify(v);
  assert.strictEqual(json(sz(null)), json({ traeume: 0, angeschaut: 0, zuletzt: [], gesehen: [0, 0, 0, 0, 0, 0, 0] }));
  assert.strictEqual(json(sz({ traeume: 'viel', angeschaut: -3, zuletzt: [9, 2, 'x', 2.5, 0], gesehen: [1, 'ja', 1] })),
    json({ traeume: 0, angeschaut: 0, zuletzt: [2, 0], gesehen: [1, 0, 1, 0, 0, 0, 0] }));
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  kind.ext = { [ID]: { tag: 'kaputt', traum: 'x' } };
  sek(g, 3);                                       // kaputte Figurendaten stören nicht
  (g.S.ext || (g.S.ext = {}))[ID] = sz({ traeume: 4, zuletzt: [1, 5] });
  g.roundtrip();
  g.run(300).check();
  g.fuzz(60, { checkEvery: 5 });
  g.PS.Settings.set(ID, 'wolken', false);
  schlafen(g, kind, 250);
  assert.ok(!api(g).traeumt(kind), 'Elternschalter aus: keine Traumwolken');
  g.check();
});
