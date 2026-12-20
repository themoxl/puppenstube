// Tests für das Pack „Uhr & Zeittempo“ (src/packs/54-uhr.js).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const WANDUHR = 'uhr:wanduhr', STANDUHR = 'uhr:standuhr';

function spiel(seed) { return H.game({ packs: ['uhr'], seed: seed || 1 }); }
const neu = (g, type, level, x) => g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });

test('registriert: Typen, Anzeige oben Mitte ≤ 60 px, Töne, Elternmenü, Einstellungen', () => {
  const g = spiel();
  const P = g.PS.Packs;
  assert.ok(P.has('uhr'));
  assert.deepStrictEqual(Array.from(P.errors(), (e) => e.id + ': ' + e.msg), []);
  assert.ok(g.PS.R.types[WANDUHR].wall === 36 && g.PS.R.types[STANDUHR].h === 34);
  const hud = g.PS.R.ui.hud.filter((h) => P.owner('hud', h.id) === 'uhr');
  assert.strictEqual(hud.length, 1);
  assert.ok(hud[0].w <= 32 && hud[0].area === 'mitte');
  for (const s of ['clock_tick', 'clock_chime', 'clock_fast', 'clock_pause', 'clock_gong']) assert.ok(g.PS.audio.has('uhr:' + s), s);
  assert.ok(g.PS.R.ui.parentMenu.some((m) => m.id === 'uhr:heute'));
  assert.strictEqual(g.PS.Settings.get('uhr', 'kindTempo'), true);
  assert.strictEqual(g.PS.Settings.get('uhr', 'schnell'), '3');
});

test('Anzeige: Tag und Nacht, jedes Tempo, jeder Wochentag – ohne Zufall, ohne NaN, im Budget, S bleibt gleich', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, hud = PS.R.ui.hud[0];
  const view = { camX: 0, viewW: 352, H: 216, extra: 0 };
  const m0 = H.missingNow(PS);
  for (const clock of [0, 0.3, 0.72, 0.85, 0.97]) {
    for (let day = 0; day < 7; day++) {
      for (const sp of [0, 1, 3]) {
        S.clock = clock; S.day = day; S.speed = sp; S.time = 5 + day;
        const vorher = H.dump(S);
        const cc = PS.Debug.countingContext();
        const r0 = PS.U.rngCalls();
        PS.Art.begin(cc, view);
        hud.draw(PS.Art, S, view, 160, 4);
        assert.strictEqual(PS.U.rngCalls(), r0, 'Zufall beim Zeichnen');
        assert.strictEqual(cc.counts.nan, 0);
        assert.ok(cc.counts.fillRect <= PS.LIMITS.rectsPerHook, cc.counts.fillRect + ' Rechtecke');
        // HD (plan/04): Bilder statt Rechtecke – Zifferblatt, 2 Zeiger, Sonne/Mond, Tempo, Band, 7 Perlen, Ring
        assert.strictEqual(cc.counts.fillRect, 0, 'Anzeige mit Bildern zeichnet keine Rechtecke');
        assert.ok(cc.counts.drawImage >= 13 && cc.counts.drawImage <= 18, cc.counts.drawImage + ' drawImage');
        assert.strictEqual(H.dump(S), vorher, 'Zeichnen ändert den Zustand');
      }
    }
  }
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
});

test('Uhr antippen gibt immer Rückmeldung (Wackeln), auch wenn das Kind das Tempo nicht wechseln darf', () => {
  const g = spiel();
  const S = g.S, hud = g.PS.R.ui.hud[0];
  S.time = 12.5;
  hud.tap(S, g.PS.view);
  assert.strictEqual(S._uhr.tippT, 12.5);
  g.PS.Settings.set('uhr', 'kindTempo', false);
  const sp = g.PS.Time.speed(S);
  S.time = 20;
  hud.tap(S, g.PS.view);
  assert.strictEqual(S._uhr.tippT, 20);
  assert.strictEqual(g.PS.Time.speed(S), sp, 'Tempo bleibt, wenn die Eltern es abgeschaltet haben');
});

test('Tempo: normal → schnell (×3) → angehalten → normal; Eltern „×2“; speedChanged lässt die Uhr wackeln', () => {
  const g = spiel();
  const S = g.S, hud = g.PS.R.ui.hud[0], api = g.PS.Packs.api('uhr');
  const folge = [];
  for (let i = 0; i < 3; i++) { hud.tap(S, g.PS.view); folge.push(g.PS.Time.speed(S)); }
  assert.deepStrictEqual(folge, [3, 0, 1]);
  g.PS.Settings.set('uhr', 'schnell', '2');
  assert.strictEqual(api.tempoWeiter(S), 2);
  S.time = 99;
  g.PS.Time.set(S, 1);                               // z. B. aus dem Elternmenü
  assert.strictEqual(S._uhr.wechselT, 99);
  g.PS.Time.set(S, 0);                               // Pause: Uhr steht, Antippen reagiert
  const c0 = S.clock;
  g.run(20);
  assert.strictEqual(S.clock, c0);
  const o = neu(g, WANDUHR, 0, 70);
  g.PS.R.types[WANDUHR].tap(S, o);
  assert.strictEqual(o._stoss, S.time);
});

test('Wanduhr antippen: Pendel, Schallwellen, Noten, jedes Mal ein Ton höher, oben funkelt es', () => {
  const g = spiel();
  const S = g.S, T = g.PS.R.types[WANDUHR];
  const o = neu(g, WANDUHR, 0, 70);
  const toene = [];
  for (let i = 0; i < 5; i++) {
    S.particles.length = 0;
    S.time = 3 + i;
    T.tap(S, o);
    toene.push(o._ton);
    assert.strictEqual(o._stoss, S.time);
    const arten = S.particles.map((p) => p.kind);
    assert.ok(arten.includes('uhr:klang') && arten.includes('note'), arten.join());
    assert.strictEqual(arten.includes('sparkle'), o._ton === 4);
  }
  assert.deepStrictEqual(toene, [1, 2, 3, 4, 0]);
  o._ton = 'quatsch'; o.state.aufgezogen = 'nie';     // Unsinn bricht nichts
  T.tap(S, o);
  assert.strictEqual(o._ton, 1);
  for (const night of [false, true]) assert.strictEqual(g.draw(WANDUHR, { night }).nan, 0);
  g.check();
});

test('Standuhr: Kind-Figur versteckt sich (Cmd.use); Antippen während des Versteckens: Tür auf, Kichern', () => {
  const g = spiel();
  const S = g.S, PS = g.PS;
  const kind = PS.Sim.findChar(S, 'kind');
  const o = neu(g, STANDUHR, kind.level, Math.round(kind.x) + 20);
  assert.ok(PS.Sim.Cmd.use(S, kind, o));
  let drin = false;
  for (let i = 0; i < 300 && !drin; i++) {
    g.run(0.1);
    drin = kind.mode === 'use' && kind.use && kind.use.objId === o.id;
  }
  assert.ok(drin, 'Kind ist nicht in der Standuhr angekommen');
  assert.strictEqual(PS.R.types[STANDUHR].use.pose, 'hidden');
  S.particles.length = 0;
  PS.R.types[STANDUHR].tap(S, o);
  assert.strictEqual(o.state.open, 1.5);
  assert.ok(S.particles.some((p) => p.kind === 'sparkle'));
  g.run(10).check();
});

test('Aufziehen: morgens plant ein Erwachsener die Uhr, einmal je Spieltag; danach schlägt sie', () => {
  const g = spiel();
  const S = g.S, PS = g.PS, a = PS.R.actions['uhr:aufziehen'];
  const mama = PS.Sim.findChar(S, 'mama');
  const o = neu(g, WANDUHR, 0, 70);
  // die Küchenuhr hängt seit core/pflege auch (Wand gegen Wand): die Testuhr zuerst anbieten
  const ctx = (phase) => ({ phase, dl: 1, nearest(c, pred) { return pred(o) ? o : S.objects.find(pred) || null; } });
  S.day = 3;
  for (const x of S.objects) if (x !== o && x.state && 'aufgezogen' in x.state) x.state.aufgezogen = 3;   // andere Uhren schon aufgezogen
  assert.deepStrictEqual(JSON.parse(JSON.stringify(a.plan(S, mama, ctx('morgen')))), { score: 22, target: o.id });
  assert.strictEqual(a.plan(S, mama, ctx('abend')), null);
  S.time = 50;
  a.done(S, mama, { obj: o.id }, false);
  assert.strictEqual(o.state.aufgezogen, 3);
  assert.strictEqual(o._stoss, 50);
  assert.strictEqual(a.plan(S, mama, ctx('morgen')), null, 'heute schon aufgezogen');
  assert.ok(a.stages.indexOf('kind') < 0, 'Kind-Figuren ziehen keine Uhren auf');
});

test('Aufziehen erscheint in der Rangliste der Autonomie (g.rank)', () => {
  const g = spiel();
  const S = g.S, PS = g.PS;
  neu(g, WANDUHR, 0, 70);
  S.clock = PS.Cal.at(S, 7, 30);
  const mama = PS.Sim.findChar(S, 'mama');
  for (const n in mama.needs) mama.needs[n] = 95;
  assert.ok(g.rank(mama).some((p) => p.id === 'uhr:aufziehen'));
});

test('Morgens und abends schlagen sichtbare Uhren; Eltern-Schalter aus: still', () => {
  const g = spiel();
  const S = g.S, PS = g.PS;
  const o = neu(g, WANDUHR, 0, 70), s = neu(g, STANDUHR, 0, 300);
  S.time = 7;
  PS.emit('dayStart', { S, day: 1, weekday: 1, workday: true });
  assert.strictEqual(S._uhr.neuT, 7);
  assert.strictEqual(o._stoss, 7);
  assert.strictEqual(s._stoss, 7);
  PS.Settings.set('uhr', 'schlagen', false);
  S.time = 9;
  PS.emit('nightStart', { S, day: 1 });
  assert.strictEqual(o._stoss, 7);
});

test('Elternmenü-Text und API: Wochentag, Uhrzeit, Jahreszeit; uhrzeit = PS.Cal.time', () => {
  const g = spiel();
  const S = g.S, PS = g.PS, api = PS.Packs.api('uhr');
  S.day = 5;
  S.clock = PS.Cal.at(S, 14, 35);
  const zeit = PS.Cal.time(S);
  assert.deepStrictEqual(api.uhrzeit(S), zeit);
  assert.strictEqual(api.wochentag(S), PS.Cal.weekday(S));
  const text = PS.R.ui.parentMenu.find((m) => m.id === 'uhr:heute').run(S);
  assert.match(text, /Spieltag \d+, \w+/);
  assert.ok(text.indexOf(zeit.h + ':') >= 0 && text.indexOf('Uhr') > 0, text);
  if (PS.Cal.weekday(S) === 5) assert.ok(text.indexOf('Samstag (Wochenende)') >= 0, text);
});

test('ohne geld und ohne wetter: gratis, Perlen statt Bildchen; Spielstand hin und zurück', () => {
  const g = spiel();
  const PS = g.PS;
  assert.strictEqual(PS.Packs.api('wetter'), null);
  assert.strictEqual(PS.Wallet.enabled(g.S), false);
  assert.strictEqual(PS.Wallet.price(WANDUHR), 4);
  assert.ok(PS.Wallet.pay(g.S, PS.Wallet.price(STANDUHR), { why: 'uhr' }));
  g.run(5).check();
  g.roundtrip();
});

test('Spielstand v2: der Aufzieh-Tag bleibt, ohne das Pack verwaist die Uhr, mit Pack ist sie wieder da', () => {
  const g = spiel();
  const o = neu(g, WANDUHR, 0, 70);
  o.state.aufgezogen = 4;
  g.roundtrip();
  const ohne = g.reload({ exclude: ['uhr'] });
  assert.ok(ohne.S.orphans.objects.some((x) => x.type === WANDUHR));
  const wieder = ohne.reload({});
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, o.id).state.aufgezogen, 4);
});

test('Kalenderbildchen: wetter.bildchen(S, tag) wird für die 7 Tage der Woche gefragt und ersetzt die Perle', () => {
  const PS = H.load({ packs: ['uhr'], activate: false });
  const gefragt = [];
  PS.Packs.register({ id: 'wetter', version: 1, coreApi: 2, title: 'Wetter (Attrappe)',
    api: { bildchen(S, tag) { gefragt.push(tag); return tag === 9 ? 'party:torte' : tag === 8 ? 'feste:stern' : tag === 10 ? { rows: ['kk', 'kk'], pal: { k: '#123456' } } : null; } } });
  PS.Packs.activate({ strict: true });
  const S = PS.Sim.newState();
  S.day = 9;                                            // Mittwoch der zweiten Woche: Montag ist Tag 7
  const cc = PS.Debug.countingContext({ log: true });
  PS.Art.begin(cc, { camX: 0, viewW: 352, H: 216, extra: 0 });
  PS.R.ui.hud[0].draw(PS.Art, S, PS.view, 160, 4);
  const w = PS.Cal.weekday(S);
  assert.deepStrictEqual(gefragt, [0, 1, 2, 3, 4, 5, 6].map((i) => 9 - w + i));
  assert.ok(cc.log.join('\n').indexOf('#123456') >= 0, 'eigenes Bildchen gezeichnet');
  assert.strictEqual(cc.counts.nan, 0);
});

for (const art of [false, true]) test('Wochenleiste bleibt unter dem Zifferblatt: Band, Ring, Hüpfen, Funkeln und Bildchen lassen 1 px Luft' + (art ? ' (HD)' : ''), () => {
  const PS = H.load({ packs: ['uhr'], activate: false, art });
  let bild = null;
  PS.Packs.register({ id: 'wetter', version: 1, coreApi: 2, title: 'Wetter (Attrappe)',
    api: { bildchen() { return bild; } } });
  PS.Packs.activate({ strict: true });
  const S = PS.Sim.newState(), hud = PS.R.ui.hud[0], Y = 4, X = 160;
  const cc = PS.Debug.countingContext({ log: true });
  const view = { camX: 0, viewW: 352, H: 216, extra: 0 };
  const gross = { rows: Array(9).fill('kkkkkkkkk'), pal: { k: '#123456' } };   // zu groß: wird auf 5×5 beschnitten
  for (const b of [null, 'party:torte', 'feste:stern', 'quatsch', gross]) {
    bild = b;
    for (let day = 0; day < 7; day++) {
      for (const t of [0.1, 0.3, 0.45, 0.6, 1.1, 1.3, 1.45, 1.6]) {   // neuer Tag (Funkeln an/aus) und sonst (hüpft/hüpft nicht)
        S.day = day; S.time = 100 + t;
        S._uhr = { tippT: -99, wechselT: -99, neuT: t < 1 ? S.time - 1 : -99 };
        cc.reset();
        PS.Art.begin(cc, view);
        hud.draw(PS.Art, S, view, X, Y);
        // Rechtecke 'x,y,w,h,…'; HD-Bilder 'I <frame> x y w h …' (Band = Frame mit 'band' im Namen)
        const log = cc.log.map((l) => (l[0] === 'I' ? l.split(' ').slice(2, 6) : l.split(',')).map(Number));
        const start = art ? cc.log.findIndex((l) => l[0] === 'I' && / [^ ]*band[^ ]* /.test(l))
          : log.findIndex((r) => r[2] === 32);     // Band über die ganze Breite: ab hier die Wochenleiste
        assert.ok(start > 0, 'Band fehlt');
        for (const [x, y, w, h] of log.slice(start)) {
          assert.ok(y >= Y + 16, 'Wochenleiste ragt ins Zifferblatt: y ' + y + ' (Tag ' + day + ', ' + JSON.stringify(b) + ')');
          assert.ok(y + h <= Y + 23, 'Wochenleiste zu tief: ' + (y + h));
          assert.ok(x >= X - 1 && x + w <= X + 33, 'Wochenleiste zu breit: ' + x + '+' + w);
        }
      }
    }
  }
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §9): Bilder aus src/packs/54-uhr/art/uhr.json, Prüfstand mit Schein-Bildern

const VIEW_HD = { camX: 0, viewW: 352, H: 216, extra: 0, loc: 'zuhause' };

test('HD: Wanduhr und Standuhr zeichnen nur Bilder – jedes Pendel, Tür zu/offen, Äuglein, alle Zeiger; kein Frame fehlt', () => {
  const g = spiel();
  const { PS, S } = g;
  const m0 = H.missingNow(PS);
  const gezeichnet = new Set();
  const zeichne = (o, night) => {
    const cc = PS.Debug.countingContext({ sprites: true });
    const r0 = PS.U.rngCalls();
    PS.Art.begin(cc, VIEW_HD);
    PS.Art.drawObject(S, o, night);
    assert.strictEqual(PS.U.rngCalls(), r0, 'Zufall beim Zeichnen');
    assert.strictEqual(cc.counts.nan, 0);
    assert.strictEqual(cc.counts.fillRect, 0, o.type + ': Rechtecke trotz sprite');
    assert.ok(cc.counts.drawImage >= 3 && cc.counts.drawImage <= 4, o.type + ': ' + cc.counts.drawImage + ' drawImage');
    for (const n of cc.sprites) gezeichnet.add(n);
  };
  for (const type of [WANDUHR, STANDUHR]) {
    const T = PS.R.types[type];
    assert.strictEqual(typeof T.sprite, 'function', type + ': sprite');
    assert.strictEqual(typeof T.overlay, 'function', type + ': overlay (Zeiger)');
    assert.strictEqual(typeof T.draw, 'function', type + ': draw bleibt als Rückfall bis H3');
    const o = { id: 'probe_' + type, type, loc: 'zuhause', level: 0, x: 100, ext: {}, state: Object.assign({ wiggle: 0, open: 0 }, T.state) };
    // Pendel, Tür und Äuglein: Tempo × Zeit (Ausschlag −2…2, Blinzeln) × Tür × versteckt × Tag/Nacht
    for (const sp of [0, 1, 3]) {
      PS.Time.set(S, sp);
      for (let t = 0; t <= 2.1; t += 0.05) {
        S.time = 100 + t;
        for (const open of [0, 1.5]) {
          for (const occ of [null, ['kind']]) {
            o.state.open = open;
            if (occ) o.occ = occ; else delete o.occ;
            for (const night of [false, true]) zeichne(o, night);
          }
        }
      }
    }
    // angestoßen schwingt es auch in der Pause
    PS.Time.set(S, 0);
    o.state.open = 0; delete o.occ;
    o._stoss = S.time = 200;
    const namen = new Set();
    for (let t = 0; t < 1.1; t += 0.05) { S.time = 200 + t; namen.add(T.sprite(o, S, false)); }
    assert.ok(namen.size >= 3, type + ': angestoßenes Pendel bewegt sich nicht: ' + [...namen]);
    delete o._stoss;
    // alle Zeigerstellungen: 24 Stunden × 12 Minuten-Schritte (Mitte des Schritts: clock ↔ Uhrzeit rundet)
    for (let h = 0; h < 24; h++) for (let m = 0; m < 60; m += 5) { S.clock = PS.Cal.at(S, h, m + 2); zeichne(o, false); }
  }
  assert.deepStrictEqual(H.missingSince(PS, m0), [], 'fehlende Frames');
  // Ruhe (Ausschlag 0) zeichnet das Grundbild; .pendel.2 und .zu.2 sind dasselbe Bild (Animation des frameTags)
  for (const n of [WANDUHR + '.pendel.2', STANDUHR + '.zu.2']) gezeichnet.add(n);
  const offen = Array.from(PS.Sprites.names('uhr:')).filter((n) => !gezeichnet.has(n));   // Liste aus dem vm-Kontext
  assert.deepStrictEqual(offen, [], 'Frames des Blatts, die keine Uhr zeichnet');
  PS.Time.set(S, 1);
});

test('HD: Zeiger und Äuglein sitzen wie im alten Bild (Nabe auf Wanduhr x+4/y+4, Standuhr x+5/y+6)', () => {
  const g = spiel();
  const { PS, S } = g;
  S.clock = PS.Cal.at(S, 3, 0.5);                    // 3:00 (eine halbe Minute weiter: clock ↔ Uhrzeit rundet)
  PS.Time.set(S, 0);
  const lage = (o) => {
    const cc = PS.Debug.countingContext({ log: true });
    PS.Art.begin(cc, VIEW_HD);
    PS.Art.drawObject(S, o, false);
    return cc.log.map((l) => l.split(' ').slice(0, 4).join(' '));
  };
  const w = neu(g, WANDUHR, 0, 70), r = PS.Loc.of(w).objRect(w);
  const lw = lage(w);
  assert.strictEqual(lw[0], 'I ' + WANDUHR + ' ' + r.x + ' ' + r.y, 'Grundbild deckt objRect (2w×2h, unten links)');
  // Pivot (5,5) bzw. (7,7) in Bild-px = Nabe: linke obere Ecke = Nabe − Pivot/2
  assert.strictEqual(lw[1], 'I ' + WANDUHR + '.zeiger.std.3 ' + (r.x + 4 - 2.5) + ' ' + (r.y + 4 - 2.5));
  assert.strictEqual(lw[2], 'I ' + WANDUHR + '.zeiger.min.0 ' + (r.x + 4 - 3.5) + ' ' + (r.y + 4 - 3.5));
  const s = neu(g, STANDUHR, 0, 300), q = PS.Loc.of(s).objRect(s);
  s.occ = ['kind'];
  S.time = 1;                                         // floor(1,5) % 4 = 1: Äuglein offen
  const ls = lage(s);
  assert.strictEqual(ls[0], 'I ' + STANDUHR + ' ' + q.x + ' ' + (q.y - 2), 'Krone ragt 2 px über objRect (Pivot 0,72)');
  assert.strictEqual(ls[1], 'I ' + STANDUHR + '.zeiger.std.3 ' + (q.x + 5 - 3) + ' ' + (q.y + 6 - 3));
  assert.strictEqual(ls[2], 'I ' + STANDUHR + '.zeiger.min.0 ' + (q.x + 5 - 4) + ' ' + (q.y + 6 - 4));
  assert.strictEqual(ls[3], 'I ' + STANDUHR + '.augen ' + q.x + ' ' + (q.y - 2));
  S.time = 0;                                         // Blinzeln
  assert.strictEqual(lage(s)[3], 'I ' + STANDUHR + '.augen.zu ' + q.x + ' ' + (q.y - 2));
  PS.Time.set(S, 1);
});

test('HD-Anzeige: alle ui.uhr-Bilder erreichbar (Tempi, Tag/Nacht, Wochentage, Bildchen, Funkeln), kein Frame fehlt', () => {
  const PS = H.load({ packs: ['uhr'], activate: false });
  const namen = { 7: 'party:torte', 8: 'feste:stern', 9: 'geschenk', 10: 'ballon', 11: 'quatsch', 12: 'fest' };
  PS.Packs.register({ id: 'wetter', version: 1, coreApi: 2, title: 'Wetter (Attrappe)',
    api: { bildchen(S, tag) { return namen[tag] || null; } } });
  PS.Packs.activate({ strict: true });
  const S = PS.Sim.newState(), hud = PS.R.ui.hud[0];
  const m0 = H.missingNow(PS);
  const gezeichnet = new Set();
  for (const day of [0, 3, 5, 6, 7, 9, 10, 11, 12, 13, 14]) {
    for (const sp of [0, 1, 3]) {
      for (let h = 0; h < 24; h++) {
        for (let m = 2; m < 60; m += 5) {
          S.day = day; S.speed = sp; S.clock = PS.Cal.at(S, h, m);
          for (const t of [0.1, 0.3]) {                 // Funkeln ≤ 2 Hz: einmal an, einmal aus
            S.time = 50 + t;
            S._uhr = { tippT: -99, wechselT: -99, neuT: 50 };
            const cc = PS.Debug.countingContext({ sprites: true });
            PS.Art.begin(cc, VIEW_HD);
            hud.draw(PS.Art, S, VIEW_HD, 160, 4);
            assert.strictEqual(cc.counts.fillRect, 0, 'Rechtecke in der HD-Anzeige');
            assert.strictEqual(cc.counts.nan, 0);
            for (const n of cc.sprites) gezeichnet.add(n);
          }
        }
      }
    }
  }
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
  const soll = Array.from(PS.Sprites.names('ui.uhr:')).concat(['icon.uhr:sonne', 'icon.uhr:mond']);
  assert.deepStrictEqual(soll.filter((n) => !gezeichnet.has(n)), [], 'nie gezeichnet');
});

test('HD-Bildchen: hat jeder Tag eins (Torten, Ballons, Stern), bleibt zwischen allen Luft und keins klebt am Rand', () => {
  // QA: 10×10-Torten waren breiter als der Platz je Tag (4 px) und verschmolzen zu einem rosa Balken
  const PS = H.load({ packs: ['uhr'], activate: false });
  let woche = [];
  PS.Packs.register({ id: 'wetter', version: 1, coreApi: 2, title: 'Wetter (Attrappe)',
    api: { bildchen(S, tag) { return woche[((tag % 7) + 7) % 7] || null; } } });
  PS.Packs.activate({ strict: true });
  const S = PS.Sim.newState(), hud = PS.R.ui.hud[0], X = 160, Y = 4;
  const wochen = [['party:torte', 'party:torte', 'party:torte', 'fest', 'fest', 'fest', 'feste:stern'],
    ['geschenk', 'party:torte', 'ballon', 'party:torte', 'party:torte', 'party:torte', 'party:torte']];
  for (const w of wochen) {
    woche = w;
    for (let day = 0; day < 7; day++) {
      for (const t of [0.1, 0.3]) {                       // heute hüpft / hüpft nicht
        S.day = day; S.time = 100 + t;
        S._uhr = { tippT: -99, wechselT: -99, neuT: -99 };
        const cc = PS.Debug.countingContext({ log: true });
        PS.Art.begin(cc, VIEW_HD);
        hud.draw(PS.Art, S, VIEW_HD, X, Y);
        const bilder = cc.log.filter((l) => l.indexOf('I ui.uhr:bild.') === 0).map((l) => l.split(' ').slice(2, 6).map(Number));
        assert.strictEqual(bilder.length, 7, 'je Tag ein Bildchen');
        const band = cc.log.find((l) => l.indexOf('I ui.uhr:band ') === 0).split(' ').slice(2, 6).map(Number);
        bilder.sort((a, b) => a[0] - b[0]);
        assert.ok(bilder[0][0] >= band[0] + 1, 'erstes Bildchen klebt am Rand: ' + bilder[0][0] + ' / Band ' + band[0]);
        const r = bilder[6];
        assert.ok(r[0] + r[2] <= band[0] + band[2] - 1, 'letztes Bildchen klebt am Rand: ' + (r[0] + r[2]));
        for (let i = 1; i < 7; i++) {
          const a = bilder[i - 1], b = bilder[i];
          assert.ok(b[0] - (a[0] + a[2]) >= 0.5, 'Bildchen ' + (i - 1) + ' und ' + i + ' ohne Luft: ' + JSON.stringify([a, b]));
        }
      }
    }
  }
});

test('HD-Partikel uhr:klang: Bild p.uhr:klang.0–1 nach Lebenszeit, nach links gespiegelt, keine Rechtecke', () => {
  const g = spiel();
  const { PS, S } = g;
  const o = neu(g, WANDUHR, 0, 70);
  S.particles.length = 0;
  PS.R.types[WANDUHR].tap(S, o);
  const klang = S.particles.filter((p) => p.kind === 'uhr:klang');
  assert.strictEqual(klang.length, 2);
  S.particles.length = 0;
  S.particles.push(...klang);
  const Sp = PS.Sprites, orig = Sp.draw;
  const seen = [];
  Sp.draw = function (gg, name, x, y, opts) { seen.push([name, !!(opts && opts.flip)]); return orig.apply(this, arguments); };
  try {
    for (const t of [0, 0.25]) {
      for (const p of klang) p.t = t;
      const cc = PS.Debug.countingContext({ sprites: true });
      PS.Art.begin(cc, VIEW_HD);
      PS.Art.drawParticles(S, VIEW_HD);
      assert.strictEqual(cc.counts.fillRect, 0);
      assert.strictEqual(cc.counts.drawImage, 2);
    }
  } finally { Sp.draw = orig; }
  const links = klang[0].vx < 0 ? 0 : 1;
  assert.deepStrictEqual(seen.map((s) => s[0]), ['p.uhr:klang.0', 'p.uhr:klang.0', 'p.uhr:klang.1', 'p.uhr:klang.1']);
  assert.deepStrictEqual(seen.map((s) => s[1]), [links === 0, links === 1, links === 0, links === 1], 'gespiegelt nur nach links');
});

test('Rückfall ohne Bilddaten (Mischbetrieb): Uhren, Anzeige und Schallwellen zeichnen wie bisher, nichts fehlt', () => {
  const g = H.game({ packs: ['uhr'], seed: 1, art: false });
  const { PS, S } = g;
  assert.ok(!PS.Sprites.has('uhr:wanduhr'));
  const m0 = H.missingNow(PS);
  for (const type of [WANDUHR, STANDUHR]) {
    const r = g.draw(type);
    assert.ok(r.fillRect > 10 && r.drawImage === 0, type + ': ' + r.fillRect + '/' + r.drawImage);
    assert.deepStrictEqual(r.missing, []);
  }
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, VIEW_HD);
  PS.R.ui.hud[0].draw(PS.Art, S, VIEW_HD, 160, 4);
  assert.ok(cc.counts.fillRect > 20 && !cc.counts.drawImage, 'alte Anzeige: ' + cc.counts.fillRect);
  const o = neu(g, WANDUHR, 0, 70);
  S.particles.length = 0;
  PS.R.types[WANDUHR].tap(S, o);
  const klang = S.particles.filter((p) => p.kind === 'uhr:klang');
  S.particles.length = 0;
  S.particles.push(...klang);
  const c2 = PS.Debug.countingContext();
  PS.Art.begin(c2, VIEW_HD);
  PS.Art.drawParticles(S, VIEW_HD);
  assert.strictEqual(c2.counts.fillRect, 6, 'je Schallwelle 3 Rechtecke');
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
});
